/**
 * Model the magic item configuration of a dnd5e item.
 *
 * Entries are native activities flagged as magic item entries, charges live in
 * `system.uses` and only the settings without a native equivalent are stored in
 * `flags.magicitems`.
 * @module
 */

import { MODULE_ID, translationKey } from "../constants.js";
import { buildCastActivity, buildFeatActivities } from "./activity-builder.js";

/** Item types that can carry magic item configuration. */
export const ACCEPTED_ITEM_TYPES = Object.freeze(["weapon", "equipment", "consumable", "tool", "backpack", "feat"]);

/** Defaults of the module flag, merged over the stored value. */
const DEFAULT_FLAGS = Object.freeze({
  enabled: false,
  equipped: false,
  attuned: false,
  sorting: "l",
  destroy: false,
  destroyCheck: "d1",
  destroyDC: 0,
  destroyFlavorText: "",
  tables: {},
});

/** Localization keys of the available entry sortings. */
const SORTING_KEYS = Object.freeze({
  l: "SheetSortByLevel",
  a: "SheetSortAlphabetically",
});

/** Localization keys of the available destruction checks. */
const DESTROY_CHECK_KEYS = Object.freeze({
  d1: "DestroyCheckAlways",
  d2: "DestroyCheck1D20",
  d3: "DestroyCheckCustomDC",
});

/** Localization keys of the available roll table usages. */
const TABLE_USAGE_KEYS = Object.freeze({
  u1: "TableUsageAsSpell",
  u2: "TableUsageAsFeat",
  u3: "TableUsageTriggerOnUsage",
});

/**
 * Localize a key map.
 * @param {Record<string, string>} keys
 * @returns {Record<string, string>}
 */
function localize(keys) {
  return Object.fromEntries(
    Object.entries(keys).map(([key, value]) => [key, game.i18n.localize(translationKey(value))]),
  );
}

/**
 * Read the magic item configuration of an item document.
 */
export class MagicItem {
  /**
   * @param {object} item The item document owning the configuration.
   */
  constructor(item) {
    this.item = item;
  }

  /**
   * Test whether an item type can carry magic item configuration.
   * @param {object} document The candidate document.
   * @returns {boolean}
   */
  static supports(document) {
    return ACCEPTED_ITEM_TYPES.includes(document?.type);
  }

  /**
   * Test whether the current user may see the tab.
   * @returns {boolean}
   */
  static isAllowed() {
    return game.user.isGM || !game.settings.get(MODULE_ID, "hideFromPlayers");
  }

  /**
   * Stored configuration merged over the defaults.
   * @returns {object}
   */
  get flags() {
    return foundry.utils.mergeObject({ ...DEFAULT_FLAGS }, this.item.getFlag(MODULE_ID) ?? {}, { inplace: false });
  }

  /**
   * Whether the item behaves as a magic item.
   * @returns {boolean}
   */
  get enabled() {
    return Boolean(this.flags.enabled);
  }

  /**
   * Current charges and recovery profile, read from the native item uses.
   * @returns {object}
   */
  get uses() {
    const uses = this.item.system?.uses ?? {};
    const recovery = uses.recovery?.[0] ?? { period: "lr", type: "recoverAll", formula: "" };
    return {
      value: Number(uses.value ?? 0),
      max: uses.max ?? "",
      period: recovery.period,
      type: recovery.type,
      formula: recovery.formula ?? "",
    };
  }

  /**
   * Localized entry sorting options.
   * @returns {Record<string, string>}
   */
  get sortingOptions() {
    return localize(SORTING_KEYS);
  }

  /**
   * Localized destruction check options.
   * @returns {Record<string, string>}
   */
  get destroyChecks() {
    return localize(DESTROY_CHECK_KEYS);
  }

  /**
   * Localized roll table usage options.
   * @returns {Record<string, string>}
   */
  get tableUsages() {
    return localize(TABLE_USAGE_KEYS);
  }

  /**
   * Activities flagged as magic item entries.
   * @returns {object[]}
   */
  get activities() {
    return Array.from(this.item.system?.activities ?? []).filter(
      (activity) => activity.flags?.[MODULE_ID]?.entry === true,
    );
  }

  /**
   * Entries displayed in the tab: flagged activities followed by the roll tables.
   * @returns {object[]}
   */
  get entries() {
    const activities = this.activities
      .map((activity) => ({
        id: activity.id,
        kind: "activity",
        name: activity.name,
        img: activity.img,
        level: activity.type === "cast" ? Number(activity.spell?.level ?? 0) : null,
        cost: String(activity.consumption?.targets?.[0]?.value ?? "1"),
        isSpell: activity.type === "cast",
        spellbook: Boolean(activity.spell?.spellbook),
      }))
      .sort((a, b) => (a.level ?? 0) - (b.level ?? 0) || a.name.localeCompare(b.name, game.i18n.lang));

    const tables = Object.entries(this.flags.tables ?? {}).map(([uuid, table]) => ({
      id: uuid,
      kind: "table",
      name: table.name ?? uuid,
      img: table.img ?? "icons/svg/d20-black.svg",
      level: null,
      cost: String(table.cost ?? "1"),
      isSpell: false,
      spellbook: false,
      usage: table.usage ?? "u3",
    }));

    return [...activities, ...tables];
  }

  /**
   * Test whether a document is already an entry of this item.
   * @param {string} uuid
   * @returns {boolean}
   */
  hasSource(uuid) {
    if (Object.hasOwn(this.flags.tables ?? {}, uuid)) return true;
    return this.activities.some((activity) => activity.flags?.[MODULE_ID]?.sourceUuid === uuid);
  }

  /**
   * Add a dropped document as an entry.
   * @param {object} document The spell, feat or roll table to add.
   * @returns {Promise<boolean>} Whether the document was added.
   */
  async addEntity(document) {
    if (!document) return false;
    if (document.type === "spell") return this.addSpell(document);
    if (document.type === "feat") return this.addFeat(document);
    if (document.documentName === "RollTable") return this.addTable(document);
    return false;
  }

  /**
   * Add a spell as a Cast activity.
   * @param {object} spell The spell item.
   * @returns {Promise<boolean>}
   */
  async addSpell(spell) {
    if (this.hasSource(spell.uuid)) return false;
    await this.item.createActivity("cast", buildCastActivity(spell), { renderSheet: false });
    return true;
  }

  /**
   * Add a feat by cloning its activities.
   * @param {object} feat The feat item.
   * @returns {Promise<boolean>}
   */
  async addFeat(feat) {
    if (this.hasSource(feat.uuid)) return false;
    for (const data of buildFeatActivities(feat)) {
      await this.item.createActivity(data.type, data, { renderSheet: false });
    }
    return true;
  }

  /**
   * Add a roll table entry, stored in the module flag.
   * @param {object} table The roll table document.
   * @returns {Promise<boolean>}
   */
  async addTable(table) {
    if (this.hasSource(table.uuid)) return false;
    const tables = { ...(this.flags.tables ?? {}) };
    tables[table.uuid] = { name: table.name, img: table.img, usage: "u3", cost: "1" };
    await this.item.update({ [`flags.${MODULE_ID}.tables`]: tables });
    return true;
  }

  /**
   * Remove an entry from the item.
   * @param {object} entry The entry returned by {@link MagicItem#entries}.
   * @returns {Promise<void>}
   */
  async removeEntry(entry) {
    if (entry.kind === "activity") {
      await this.item.deleteActivity(entry.id);
      return;
    }
    const tables = { ...(this.flags.tables ?? {}) };
    delete tables[entry.id];
    await this.item.update({ [`flags.${MODULE_ID}.tables`]: tables });
  }

  /**
   * Store the charge cost of an entry.
   * @param {object} entry The entry returned by {@link MagicItem#entries}.
   * @param {string} cost Charges consumed by a single use.
   * @returns {Promise<void>}
   */
  async setEntryCost(entry, cost) {
    if (entry.kind === "table") {
      const tables = { ...(this.flags.tables ?? {}) };
      if (!tables[entry.id]) return;
      tables[entry.id] = { ...tables[entry.id], cost: String(cost) };
      await this.item.update({ [`flags.${MODULE_ID}.tables`]: tables });
      return;
    }

    const activity = this.item.system.activities.get(entry.id);
    if (!activity) return;
    const consumption = foundry.utils.deepClone(activity.toObject().consumption ?? { targets: [] });
    consumption.targets ??= [];
    if (consumption.targets.length) consumption.targets[0].value = String(cost);
    else
      consumption.targets.push({
        type: "itemUses",
        target: "",
        value: String(cost),
        scaling: { mode: "", formula: "" },
      });
    await this.item.updateActivity(entry.id, { consumption });
  }

  /**
   * Store the usage mode of a roll table entry.
   * @param {object} entry The entry returned by {@link MagicItem#entries}.
   * @param {string} usage Usage key (`u1` as spell, `u2` as feat, `u3` at use).
   * @returns {Promise<void>}
   */
  async setTableUsage(entry, usage) {
    if (entry.kind !== "table") return;
    const tables = { ...(this.flags.tables ?? {}) };
    if (!tables[entry.id]) return;
    tables[entry.id] = { ...tables[entry.id], usage };
    await this.item.update({ [`flags.${MODULE_ID}.tables`]: tables });
  }

  /**
   * Toggle whether a Cast activity is listed in the actor spellbook.
   * @param {object} entry The entry returned by {@link MagicItem#entries}.
   * @returns {Promise<void>}
   */
  async toggleSpellbook(entry) {
    if (entry.kind !== "activity" || !entry.isSpell) return;
    const activity = this.item.system.activities.get(entry.id);
    if (!activity) return;
    await this.item.updateActivity(entry.id, { spell: { spellbook: !activity.spell.spellbook } });
  }

  /**
   * Use an entry activity.
   * @param {object} entry The entry returned by {@link MagicItem#entries}.
   * @returns {Promise<void>}
   */
  async use(entry) {
    if (entry.kind !== "activity") return;
    await this.item.system.activities.get(entry.id)?.use();
  }

  /**
   * Change the current charges.
   * @param {number} amount Signed amount applied to the current value.
   * @returns {Promise<void>}
   */
  async changeCharges(amount) {
    const uses = this.item.system?.uses;
    if (!uses) return;
    const max = Number(uses.max) || 0;
    const value = Math.clamp(Number(uses.value ?? 0) + amount, 0, max);
    await this.item.update({ "system.uses.spent": max - value });
  }

  /**
   * Store the maximum number of charges.
   * @param {string} max Formula or number of charges.
   * @returns {Promise<void>}
   */
  async setUsesMax(max) {
    await this.item.update({ "system.uses.max": String(max) });
  }

  /**
   * Store the recovery profile of the charges.
   * @param {object} recovery Partial recovery data (`period`, `type`, `formula`).
   * @returns {Promise<void>}
   */
  async setRecovery(recovery) {
    const current = this.item.system?.uses?.recovery?.[0];
    const period = recovery.period ?? current?.period ?? "lr";
    const data = {
      period,
      type: recovery.type ?? current?.type ?? "recoverAll",
      formula: recovery.formula ?? current?.formula ?? "",
    };
    if (period === "recharge" && !data.formula) data.formula = "6";
    await this.item.update({ "system.uses.recovery": [data] });
  }
}
