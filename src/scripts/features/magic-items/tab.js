/**
 * Integrate the Magic Item tab into the ApplicationV2 item sheets shipped by dnd5e 6.
 * @module
 */

import { MODULE_ID, MODULE_PATH, translationKey } from "../../constants.js";
import { MagicItem } from "../../magic-item/magic-item.js";

/** Item types that can carry magic item configuration. */
const ACCEPTED_ITEM_TYPES = Object.freeze(["weapon", "equipment", "consumable", "tool", "backpack", "feat"]);

/** Identifier shared by the sheet part and its tab. */
const PART_ID = MODULE_ID;

/** Template rendered by the sheet part. */
const TEMPLATE = `${MODULE_PATH}/templates/magic-item-tab.hbs`;

/**
 * Register and manage the Magic Item tab of the dnd5e item sheets.
 */
export class MagicItemTab {
  /**
   * Identifier of the injected sheet part.
   * @returns {string}
   */
  static get PART_ID() {
    return PART_ID;
  }

  /**
   * Register the sheet part, its tab entry and the part context hook.
   * @returns {void}
   */
  static register() {
    const sheets = [
      globalThis.dnd5e?.applications?.item?.ItemSheet5e,
      globalThis.dnd5e?.applications?.item?.ContainerSheet,
    ].filter((SheetClass) => typeof SheetClass === "function" && SheetClass.PARTS && Array.isArray(SheetClass.TABS));

    for (const SheetClass of sheets) {
      SheetClass.PARTS[PART_ID] = { template: TEMPLATE, scrollable: [""] };
      if (SheetClass.TABS.some((tab) => tab.tab === PART_ID)) continue;
      SheetClass.TABS.push({
        tab: PART_ID,
        label: translationKey("TabLabel"),
        condition: (document) => MagicItemTab.isAcceptedItemType(document) && MagicItemTab.isAllowedToShow(),
      });
    }

    Hooks.on("dnd5e.prepareSheetContext", MagicItemTab.prepareContext);
  }

  /**
   * Add the magic item configuration to the context of the injected part.
   * @param {object} sheet The primary sheet being rendered.
   * @param {string} partId The identifier of the part being prepared.
   * @param {object} context The part context, mutated in place.
   * @returns {void}
   */
  static prepareContext(sheet, partId, context) {
    if (partId !== PART_ID) return;
    const flagsData = foundry.utils.getProperty(sheet.document, `flags.${MODULE_ID}`);
    context.magicItem = new MagicItem(flagsData);
  }

  /**
   * Wire the tab controls of a rendered item sheet.
   * @param {object} app The ApplicationV2 item sheet instance.
   * @param {HTMLElement|jQuery} element The rendered sheet element.
   * @returns {void}
   */
  static onRender(app, element) {
    const root = element instanceof HTMLElement ? element : element?.[0];
    const section = root?.querySelector(`section[data-application-part="${PART_ID}"]`);
    if (!section) return;

    const item = app.document ?? app.item;
    if (!MagicItemTab.isAcceptedItemType(item)) return;

    if (app.isEditable === false) {
      MagicItemTab.disableInputs(section);
      return;
    }

    const magicItem = new MagicItem(foundry.utils.getProperty(item, `flags.${MODULE_ID}`));
    MagicItemTab.activateListeners({ item, section, magicItem });
  }

  /**
   * Wire the tab controls to the item flags.
   * @param {object} params The listener parameters.
   * @param {object} params.item The item document being edited.
   * @param {HTMLElement} params.section The tab section element.
   * @param {MagicItem} params.magicItem The magic item configuration.
   * @returns {void}
   */
  static activateListeners({ item, section, magicItem }) {
    const persist = () => item.update({ flags: { [MODULE_ID]: magicItem.serializeData() } });

    for (const [selector, remove] of [
      [".item-delete.item-spell", (index) => magicItem.removeSpell(index)],
      [".item-delete.item-feat", (index) => magicItem.removeFeat(index)],
      [".item-delete.item-table", (index) => magicItem.removeTable(index)],
    ]) {
      for (const button of section.querySelectorAll(selector)) {
        button.addEventListener("click", (event) => {
          event.preventDefault();
          remove(
            event.currentTarget.dataset.spellIdx ??
              event.currentTarget.dataset.featIdx ??
              event.currentTarget.dataset.tableIdx,
          );
          void persist();
        });
      }
    }

    section.querySelector("input[name='flags.magicitems.internal']")?.addEventListener("click", async (event) => {
      await magicItem.updateInternalCharges(event.currentTarget.checked, item);
      await persist();
    });

    for (const [selector, entries] of [
      ["a[data-spell-idx]", magicItem.spells],
      ["a[data-feat-idx]", magicItem.feats],
      ["a[data-table-idx]", magicItem.tables],
    ]) {
      for (const anchor of section.querySelectorAll(selector)) {
        anchor.addEventListener("click", (event) => {
          event.preventDefault();
          const index = Number(
            event.currentTarget.dataset.spellIdx ??
              event.currentTarget.dataset.featIdx ??
              event.currentTarget.dataset.tableIdx,
          );
          entries[index]?.renderSheet();
        });
      }
    }

    section.addEventListener("dragover", (event) => event.preventDefault());
    section.addEventListener("drop", (event) => {
      void MagicItemTab.onDrop({ event, item, magicItem });
    });
  }

  /**
   * Disable every control of a read-only tab.
   * @param {HTMLElement} section The tab section element.
   * @returns {void}
   */
  static disableInputs(section) {
    for (const control of section.querySelectorAll("input, select, textarea")) {
      control.disabled = true;
    }
  }

  /**
   * Add a dropped spell, feat or table to the magic item.
   * @param {object} params The drop parameters.
   * @param {DragEvent} params.event The drop event.
   * @param {object} params.item The target item.
   * @param {MagicItem} params.magicItem The magic item configuration.
   * @returns {Promise<void>}
   */
  static async onDrop({ event, item, magicItem }) {
    event.preventDefault();

    let data;
    try {
      data = JSON.parse(event.dataTransfer.getData("text/plain"));
      if (!magicItem.support(data.type)) return;
    } catch {
      return;
    }

    const entity = await fromUuid(data.uuid);
    if (!entity || !magicItem.compatible(entity)) return;

    magicItem.addEntity(entity, entity.pack ? entity.pack : "world");
    await item.update({ flags: { [MODULE_ID]: magicItem.serializeData() } });
  }

  /**
   * Test whether an item type can carry magic item configuration.
   * @param {object} document The item document.
   * @returns {boolean}
   */
  static isAcceptedItemType(document) {
    return ACCEPTED_ITEM_TYPES.includes(document?.type);
  }

  /**
   * Test whether the current user may see the tab.
   * @returns {boolean}
   */
  static isAllowedToShow() {
    return game.user.isGM || !game.settings.get(MODULE_ID, "hideFromPlayers");
  }
}
