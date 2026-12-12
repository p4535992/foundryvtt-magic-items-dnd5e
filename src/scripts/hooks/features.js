/**
 * Bind the Magic Items runtime to actors, sheets and item documents.
 * @module
 */

import CONSTANTS, { MODULE_ID, MODULE_PATH } from "../constants.js";
import { MagicItem } from "../magic-item/magic-item.js";
import { MagicItemActor } from "../magic-item-actor.js";
import { MagicItemSheet } from "../magic-item-sheet.js";
import { MagicItemTab } from "../magic-item-tab.js";
import { migration } from "../migration.js";

/** Tidy 5e Sheets API captured when the module announces readiness. */
let tidyApi;

/**
 * Register the Tidy 5e Sheets tab and the character/NPC content injections.
 * @returns {void}
 */
function registerTidyHooks() {
  Hooks.once("tidy5e-sheet.ready", (api) => {
    tidyApi = api;

    const magicItemsTab = new api.models.HandlebarsTab({
      title: "Magic Item",
      tabId: MODULE_ID,
      path: `${MODULE_PATH}/templates/magic-item-tab.hbs`,
      enabled: (data) => MagicItemTab.isAcceptedItemType(data.item) && MagicItemTab.isAllowedToShow(),
      getData(data) {
        const flagsData = foundry.utils.getProperty(data.item, `flags.${MODULE_ID}`);
        return new MagicItem(flagsData);
      },
      onRender(params) {
        const html = $(params.element);

        if (params.data.editable) {
          const flagsData = foundry.utils.getProperty(params.data.item, `flags.${MODULE_ID}`);
          const magicItem = new MagicItem(flagsData);
          MagicItemTab.activateTabContentsListeners({
            html: html,
            item: params.data.item,
            magicItem: magicItem,
          });
          params.element.querySelector(`.magicitems-content`).addEventListener("drop", (event) => {
            MagicItemTab.onDrop({ event, item: params.data.item, magicItem: magicItem });
          });
        } else {
          MagicItemTab.disableMagicItemTabInputs(html);
        }
      },
    });
    api.registerItemTab(magicItemsTab);

    api.registerActorContent(
      new api.models.HandlebarsContent({
        path: `${MODULE_PATH}/templates/magic-item-spell-sheet.html`,
        injectParams: {
          position: "afterbegin",
          selector: `[data-tab-contents-for="${api.constants.TAB_ID_CHARACTER_SPELLBOOK}"] .scroll-container`,
        },
        enabled(data) {
          const magicItemActor = MagicItemActor.get(data.actor.id);
          if (!magicItemActor) return false;
          // Required for Tidy to have accurate item data
          magicItemActor.buildItems();
          return ["character", "npc"].includes(data.actor.type) && magicItemActor.hasItemsSpells();
        },
        getData(data) {
          return MagicItemActor.get(data.actor.id);
        },
      }),
    );

    const npcAbilitiesTabContainerSelector = `[data-tidy-sheet-part="${api.constants.SHEET_PARTS.NPC_ABILITIES_CONTAINER}"]`;
    const characterFeaturesContainerSelector = `[data-tab-contents-for="${api.constants.TAB_ID_CHARACTER_FEATURES}"] [data-tidy-sheet-part="${api.constants.SHEET_PARTS.ITEMS_CONTAINER}"]`;
    const magicItemFeatureTargetSelector = [npcAbilitiesTabContainerSelector, characterFeaturesContainerSelector].join(
      ", ",
    );
    api.registerActorContent(
      new api.models.HandlebarsContent({
        path: `${MODULE_PATH}/templates/magic-item-feat-sheet.html`,
        injectParams: {
          position: "afterbegin",
          selector: magicItemFeatureTargetSelector,
        },
        enabled(data) {
          const magicItemActor = MagicItemActor.get(data.actor.id);
          if (!magicItemActor) return false;
          // Required for Tidy to have accurate item data
          magicItemActor.buildItems();
          return ["character", "npc"].includes(data.actor.type) && magicItemActor.hasItemsFeats();
        },
        getData(data) {
          return MagicItemActor.get(data.actor.id);
        },
      }),
    );
  });

  // Wire Tidy events and register iterated, data-dependent content
  Hooks.on("tidy5e-sheet.renderActorSheet", (app, element, data) => {
    const magicItemActor = MagicItemActor.get(data.actor.id);
    const html = $(element);
    if (!magicItemActor) return;

    magicItemActor.items
      .filter((item) => item.visible)
      .forEach((item) => {
        const itemEl = html.find(
          `[data-tidy-sheet-part="${tidyApi.constants.SHEET_PARTS.ITEM_TABLE_ROW}"][data-item-id="${item.id}"]`,
        );
        const itemNameContainer = itemEl.find(`[data-tidy-sheet-part=${tidyApi.constants.SHEET_PARTS.ITEM_NAME}]`);
        const iconHtml = tidyApi.useHandlebarsRendering(CONSTANTS.HTML.MAGIC_ITEM_ICON);
        itemNameContainer.append(iconHtml);
      });

    MagicItemSheet.handleEvents(html, magicItemActor);
  });
}

/**
 * Register the default dnd5e sheet bindings.
 * @returns {void}
 */
function registerSheetHooks() {
  Hooks.on(`renderItemSheet5e`, (app, html, data) => {
    if (tidyApi?.isTidy5eItemSheet(app)) return;
    if (!MagicItemTab.isAllowedToShow()) return;
    MagicItemTab.bind(app, html, data);
  });

  Hooks.on(`renderActorSheet5eCharacter`, (app, html, data) => {
    if (tidyApi?.isTidy5eCharacterSheet(app)) return;
    MagicItemSheet.bind(app, html, data);
  });

  Hooks.on(`renderActorSheet5eNPC`, (app, html, data) => {
    if (tidyApi?.isTidy5eNpcSheet(app)) return;
    MagicItemSheet.bind(app, html, data);
  });
}

/**
 * Register the hotbar macro created by dragging a magic item entry.
 * @returns {void}
 */
function registerHotbarHook() {
  Hooks.on("hotbarDrop", async (bar, data, slot) => {
    if (data.type !== "MagicItem") return;
    const command = `MagicItems.roll("${data.magicItemName}","${data.itemName}");`;
    let macro = game.macros.find((m) => m.name === data.name && m.command === command);
    if (!macro) {
      macro = await Macro.create(
        {
          name: data.name,
          type: "script",
          img: data.img,
          command: command,
          flags: { "dnd5e.itemMacro": true },
        },
        { displaySheet: false },
      );
    }
    game.user.assignHotbarMacro(macro, slot);

    return false;
  });
}

/**
 * Register the item document hooks that keep the runtime in sync.
 * @returns {void}
 */
function registerItemHooks() {
  Hooks.on("createItem", async (item) => {
    if (!item.actor) return;
    const actor = item.actor;
    const miActor = MagicItemActor.get(actor.id);
    if (miActor && miActor.listening && miActor.actor.id === actor.id) {
      await migration.updateFlagScopeMagicItem(item);
      await miActor.buildItems();
    }
  });

  Hooks.on("updateItem", async (item) => {
    if (!item.actor) return;
    const actor = item.actor;
    const miActor = MagicItemActor.get(actor.id);
    if (miActor && item.flags[MODULE_ID]?.internal) {
      const miItem = miActor.magicItem(item.id);
      if (miItem) {
        await miItem.updateInternalCharges(item.flags[MODULE_ID]?.internal, item);
        miItem.rechargeableLabel = miItem.getRechargeableLabel();
        miItem.update();
      }
    }
    if (miActor && miActor.listening && miActor.actor.id === actor.id) {
      setTimeout(miActor.buildItems.bind(miActor), 500);
    }
  });

  Hooks.on("deleteItem", async (item) => {
    if (!item.actor) return;
    const actor = item.actor;
    const miActor = MagicItemActor.get(actor.id);
    if (miActor && miActor.listening && miActor.actor.id === actor.id) {
      await miActor.buildItems();
    }
  });
}

/**
 * Register the hooks that bind newly created actors and tokens.
 * @returns {void}
 */
function registerActorHooks() {
  Hooks.once("createActor", (actor) => {
    if (actor.permission >= 2) MagicItemActor.bind(actor);
  });

  Hooks.once("createToken", (token) => {
    const actor = token.actor;
    if (actor.permission >= 2) MagicItemActor.bind(actor);
  });
}

/**
 * Register every Magic Items feature hook once.
 * @returns {void}
 */
export function registerFeatureHooks() {
  registerActorHooks();
  registerTidyHooks();
  registerSheetHooks();
  registerHotbarHook();
  registerItemHooks();
}
