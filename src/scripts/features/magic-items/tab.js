/**
 * Render the Magic Item tab inside the ApplicationV2 item sheet shipped by dnd5e 6.
 * @module
 */

import { MODULE_ID, MODULE_PATH } from "../../constants.js";
import { MagicItem } from "../../magic-item/magic-item.js";

const { renderTemplate } = foundry.applications.handlebars;

/** Item types that can carry magic item configuration. */
const ACCEPTED_ITEM_TYPES = Object.freeze(["weapon", "equipment", "consumable", "tool", "backpack", "feat"]);

/**
 * Inject and manage the Magic Item tab of an item sheet.
 */
export class MagicItemTab {
  /**
   * Add the tab to a rendered item sheet.
   * @param {object} app The ApplicationV2 item sheet instance.
   * @param {HTMLElement|jQuery} element The rendered sheet element.
   * @returns {void}
   */
  static bind(app, element) {
    const item = app.document ?? app.item;
    if (!MagicItemTab.isAcceptedItemType(item)) return;
    if (!MagicItemTab.isAllowedToShow()) return;

    const root = element instanceof HTMLElement ? element : element?.[0];
    const nav = root?.querySelector("nav.sheet-tabs.tabs");
    const form = root?.matches("form") ? root : root?.querySelector("form");
    if (!nav || !form) return;
    const content = root.querySelector(".window-content") ?? form;
    if (nav.querySelector(`a[data-tab="${MODULE_ID}"]`)) return;
    if (content.querySelector(`section.tab[data-tab="${MODULE_ID}"]`)) return;

    const anchor = document.createElement("a");
    anchor.dataset.action = "tab";
    anchor.dataset.group = "primary";
    anchor.dataset.tab = MODULE_ID;
    anchor.classList.add("item");
    anchor.textContent = "Magic Item";

    const section = document.createElement("section");
    section.className = "tab magicitems";
    section.dataset.group = "primary";
    section.dataset.tab = MODULE_ID;

    nav.append(anchor);
    content.append(section);

    const magicItem = new MagicItem(foundry.utils.getProperty(item, `flags.${MODULE_ID}`));
    void MagicItemTab.render({ app, item, section, magicItem });
  }

  /**
   * Render the tab contents and wire their listeners.
   * @param {object} params The render parameters.
   * @param {object} params.app The ApplicationV2 item sheet instance.
   * @param {object} params.item The item document being edited.
   * @param {HTMLElement} params.section The tab section element.
   * @param {MagicItem} params.magicItem The magic item configuration.
   * @returns {Promise<void>}
   */
  static async render({ app, item, section, magicItem }) {
    const content = await renderTemplate(`${MODULE_PATH}/templates/magic-item-tab.hbs`, magicItem);
    section.innerHTML = content;

    if (app.isEditable === false) {
      MagicItemTab.disableInputs(section);
      return;
    }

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
