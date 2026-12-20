"use strict";
import bag from "bagofcli";
import p from "path";
import { fileURLToPath } from "url";
import Cmdt from "./cmdt.js";

const DIRNAME = p.dirname(fileURLToPath(import.meta.url));
const TEST_FILE_PATTERN = "\\.ya?ml$";
const MAX_EXIT_CODE = 255;

function _init() {
  console.log("Creating sample test files");
  new Cmdt().init(bag.exit);
}

function _run(args) {
  const cmdt = new Cmdt({
    debug: args.debug,
    baseDir: args.baseDir,
    htmlReport: args.htmlReport,
  });
  let files;

  try {
    files = bag.files(args.args, { match: TEST_FILE_PATTERN });
  } catch (err) {
    bag.exit(err);
    return;
  }

  cmdt.run(
    files,
    bag.exitCb(null, function (results) {
      process.exit(Math.min(results.failures.length, MAX_EXIT_CODE));
    }),
  );
}

/**
 * Execute Cmdt CLI.
 */
function exec() {
  const actions = {
    commands: {
      init: { action: _init },
      run: { action: _run },
    },
  };

  bag.command(DIRNAME, actions);
}

const exports = {
  exec: exec,
};

export { exports as default };
