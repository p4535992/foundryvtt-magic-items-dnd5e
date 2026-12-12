/**
 * Define the package identity, namespaced localization keys and domain constants.
 * @module
 */

/** Stable Foundry package identifier. */
export const MODULE_ID = "magicitems";
/** Display name used in application windows. */
export const MODULE_TITLE = "Magic Items";
/** Source version validated against the manifest. */
export const MODULE_VERSION = "4.1.6";
/** Base path for resources served by this module. */
export const MODULE_PATH = `modules/${MODULE_ID}`;

/**
 * Read the installed version, falling back to the authored module version.
 * @returns {string}
 */
export function getModuleVersion() {
  return globalThis.game?.modules?.get(MODULE_ID)?.version ?? MODULE_VERSION;
}

/**
 * Qualify a localization key with the module identifier.
 * @param {string} key
 * @returns {string}
 */
export function translationKey(key) {
  return `${MODULE_ID}.${key}`;
}

/** Domain constants shared by the Magic Items runtime. */
const CONSTANTS = {
  MODULE_ID,
  MODULE_TITLE,
  MODULE_VERSION,
  PATH: `${MODULE_PATH}/`,
  PREFIX_LABEL: "MAGICITEMS",
  FLAGS: {
    DEFAULT: "default",
    SPELLS: "spells",
  },
  HTML: {
    MAGIC_ITEM_ICON: '<i class="fas fa-magic" style="margin-left: 5px;" title="Magic Item"></i>',
  },
  QUANTITY_PROPERTY_PATH: "system.quantity",
  WEIGHT_PROPERTY_PATH: "system.weight",
  PRICE_PROPERTY_PATH: "system.price",
  SPELL_LEVEL_PROPERTY_PATH: "system.level",
  CURRENT_CHARGES_PATH: "system.uses.value",
  DISPLAY_OPTIONS: {
    BOTTOM: 0,
    TOP: 1,
  },
};

export default CONSTANTS;
