/**
 * Activate the query service, bind actors and publish the ready hook.
 * @module
 */

import { markModuleReady, moduleApi } from "../api.js";
import { MODULE_ID, MODULE_PATH } from "../constants.js";
import { MagicItemActor } from "../magic-item-actor.js";
import { registerModuleSocket } from "../module-registry.js";
import { moduleSocket } from "../socket/module-socket.js";
import { showWelcomeMessage } from "../welcome.js";

/**
 * Bind the magic item runtime to every actor this user can observe.
 * @returns {void}
 */
function bindActors() {
  for (const actor of game.actors) {
    if (actor.permission >= 1) MagicItemActor.bind(actor);
  }
}

/**
 * Activate services, bind actors and announce API readiness.
 * @returns {Promise<void>}
 */
export async function onReady() {
  await foundry.applications.handlebars.loadTemplates([`${MODULE_PATH}/templates/module-settings.hbs`]);
  moduleSocket.activate();
  try {
    registerModuleSocket(moduleSocket);
  } catch (error) {
    moduleSocket.deactivate();
    throw error;
  }
  bindActors();
  showWelcomeMessage();
  markModuleReady();
  Hooks.callAll(`${MODULE_ID}.ready`, moduleApi);
}
