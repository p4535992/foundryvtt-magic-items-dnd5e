/**
 * Install the minimal Foundry globals required to import the module sources in Node.
 * @module
 */

/** Minimal `Dialog` stand-in: the legacy upcast dialog extends it at import time. */
class DialogStub {
  constructor(options = {}) {
    this.options = options;
  }

  render() {
    return this;
  }

  close() {
    return this;
  }
}

if (typeof globalThis.Dialog === "undefined") globalThis.Dialog = DialogStub;

export { DialogStub };
