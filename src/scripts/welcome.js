/**
 * Offer the historical flag migration once to the GM.
 * @module
 */

import { MODULE_ID } from "./constants.js";
import { migration } from "./migration.js";
import { SETTING_KEYS } from "./settings.js";

/** Body of the first-run migration dialog. */
const WELCOME_MESSAGE =
  "Hello everyone!<br><br>This is the first version of Magic Items module that has been transferred from Magic Items 2, therefore it requires a migration of items.<br><br>For manual information about migrations, please consult the latest release changelog.<br><br>Thank you for your continuing support, and I hope you will enjoy this module!<br><br>If you want, please go ahead and check out the discord community created for this module on Foundry Module listing or Github project.";

/**
 * Show the migration prompt once per world for the GM.
 * @returns {void}
 */
export function showWelcomeMessage() {
  if (!game.user.isGM || game.settings.get(MODULE_ID, SETTING_KEYS.welcomeMessage)) return;

  let dialog;
  dialog = new Dialog({
    title: "Magic Items",
    content: `${WELCOME_MESSAGE}<br><br>`,
    buttons: {
      use: {
        icon: '<i class="fas fa-check"></i>',
        label: "Do the automatic migration.",
        callback: () => {
          migration.migrateScopeMagicItem();
          game.settings.set(MODULE_ID, SETTING_KEYS.welcomeMessage, true);
        },
      },
      closeAndChangeSetting: {
        icon: '<i class="fas fa-times"></i>',
        label: "I will do the migration on my own - do not show this window again.",
        callback: () => {
          game.settings.set(MODULE_ID, SETTING_KEYS.welcomeMessage, true);
          dialog.close();
        },
      },
      close: {
        icon: '<i class="fas fa-times"></i>',
        label: game.i18n.localize("magicitems.SheetDialogClose"),
        callback: () => dialog.close(),
      },
    },
    default: "use",
  });
  dialog.render(true);
}
