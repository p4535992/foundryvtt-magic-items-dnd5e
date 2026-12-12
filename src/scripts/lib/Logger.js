/**
 * Keep the legacy static logger API on top of the shared module logger.
 * @module
 */

import { MODULE_ID } from "../constants.js";
import { logger } from "../logger.js";
import { getDebugEnabled } from "../settings.js";

/**
 * Compatibility facade for the historical `Logger` helper used by the domain modules.
 */
export default class Logger {
  /**
   * Whether debug output is enabled for this client or by the _dev-mode module.
   * @returns {boolean}
   */
  static get DEBUG() {
    try {
      return (
        getDebugEnabled() || Boolean(game.modules.get("_dev-mode")?.api?.getPackageDebugValue(MODULE_ID, "boolean"))
      );
    } catch {
      return false;
    }
  }

  /**
   * Write a debug message through the shared logger.
   * @param {string} msg
   * @param {unknown[]} args
   * @returns {string}
   */
  static debug(msg, ...args) {
    logger.debug(msg, ...args);
    return msg;
  }

  /**
   * Log an object without a message.
   * @param {unknown[]} args
   * @returns {string}
   */
  static logObject(...args) {
    return this.log("", args);
  }

  /**
   * Write an informational message.
   * @param {string} message
   * @param {unknown[]} args
   * @returns {string}
   */
  static log(message, ...args) {
    logger.info(message, ...args);
    return message;
  }

  /**
   * Show a notification and write an informational message.
   * @param {string} message
   * @param {unknown[]} args
   * @returns {string}
   */
  static notify(message, ...args) {
    ui.notifications?.notify(`${MODULE_ID} | ${message}`);
    logger.info(message, ...args);
    return message;
  }

  /**
   * Write an informational message and optionally notify the user.
   * @param {string} info
   * @param {boolean} [notify]
   * @param {unknown[]} args
   * @returns {string}
   */
  static info(info, notify = false, ...args) {
    if (notify) ui.notifications?.info(`${MODULE_ID} | ${info}`);
    logger.info(info, ...args);
    return info;
  }

  /**
   * Write a warning and optionally notify the user.
   * @param {string} warning
   * @param {boolean} [notify]
   * @param {unknown[]} args
   * @returns {string}
   */
  static warn(warning, notify = false, ...args) {
    if (notify) ui.notifications?.warn(`${MODULE_ID} | ${warning}`);
    logger.warn(warning, ...args);
    return warning;
  }

  /**
   * Report an error object without a message.
   * @param {unknown[]} args
   * @returns {Error}
   */
  static errorObject(...args) {
    return this.error("", false, args);
  }

  /**
   * Write an error and optionally notify the user.
   * @param {string} error
   * @param {boolean} [notify]
   * @param {unknown[]} args
   * @returns {Error}
   */
  static error(error, notify = true, ...args) {
    const message = String(error).replace("<br>", "\n");
    if (notify) ui.notifications?.error(`${MODULE_ID} | ${message}`);
    logger.error(message, ...args);
    return new Error(message);
  }

  /**
   * Write a timestamped warning.
   * @param {string} message
   * @returns {void}
   */
  static timelog(message) {
    this.warn(Date.now(), message);
  }

  /**
   * Localize a key for the current language.
   * @param {string} key
   * @returns {string}
   */
  static i18n = (key) => {
    return game.i18n.localize(key)?.trim();
  };

  /**
   * Format a localized key with the supplied data.
   * @param {string} key
   * @param {Record<string, unknown>} [data]
   * @returns {string}
   */
  static i18nFormat = (key, data = {}) => {
    return game.i18n.format(key, data)?.trim();
  };

  /**
   * Render a warning block for a dialog.
   * @param {string} message
   * @param {string} [icon]
   * @returns {string}
   */
  static dialogWarning(message, icon = "fas fa-exclamation-triangle") {
    return `<p class="${MODULE_ID}-dialog">
        <i style="font-size:3rem;" class="${icon}"></i><br><br>
        <strong style="font-size:1.2rem;">${MODULE_ID}</strong>
        <br><br>${message}
    </p>`;
  }
}
