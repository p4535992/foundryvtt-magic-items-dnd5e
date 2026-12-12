/**
 * Install wrappers, expose the legacy API and initialize client diagnostics.
 * @module
 */

import { moduleApi } from "../api.js";
import { migration } from "../migration.js";
import { registerModuleMigration } from "../module-registry.js";
import { initializeSettings } from "../settings.js";
import { registerConfiguredWrappers } from "../wrappers.js";

/**
 * Register configured wrappers, the migration helpers and the legacy global alias.
 * @returns {void}
 */
export function onSetup() {
  initializeSettings();
  registerConfiguredWrappers();
  registerModuleMigration(migration);
  // Retained for macros written against the original Magic Items API.
  globalThis.MagicItems = moduleApi;
}
