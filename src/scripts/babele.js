/**
 * Register the Babele translation directories shipped with the module.
 * @module
 */

import { MODULE_ID } from "./constants.js";
import { logger } from "./logger.js";

/** Languages that ship Babele compendium translations. */
const BABELE_LANGUAGES = ["en", "it", "pl"];

/**
 * Register every bundled Babele directory when the translator module is active.
 * @returns {void}
 */
export function registerBabele() {
  if (typeof globalThis.Babele === "undefined") return;
  for (const lang of BABELE_LANGUAGES) {
    game.babele.register({ module: MODULE_ID, lang, dir: `assets/babele/${lang}` });
  }
  logger.debug("Registered Babele translations for", BABELE_LANGUAGES.join(", "));
}
