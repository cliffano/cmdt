"use strict";
import bag from "bagofcli";
import os from "os";
import p from "path";
import { fileURLToPath } from "url";
import Cmdt from "./cmdt.js";
import test from "./test.js";

const DIRNAME = p.dirname(fileURLToPath(import.meta.url));
const TEST_FILE_PATTERN = "\\.ya?ml$";
const MAX_EXIT_CODE = 255;
const INTERRUPT_SIGNALS = ["SIGINT", "SIGTERM"];

function _init() {
  console.log("Creating sample test files");
  new Cmdt().init(bag.exit);
}

function _run(args) {
  let timeout;
  if (args.timeout !== undefined) {
    timeout = test.parseTimeout(args.timeout);
    if (timeout === undefined) {
      bag.exit(
        new Error(
          "Timeout '" + args.timeout + "' must be a positive number of seconds",
        ),
      );
      return;
    }
  }

  const cmdt = new Cmdt({
    debug: args.debug,
    baseDir: args.baseDir,
    htmlReport: args.htmlReport,
    timeout: timeout,
  });
  let files;

  try {
    files = bag.files(args.args, { match: TEST_FILE_PATTERN });
  } catch (err) {
    bag.exit(err);
    return;
  }

  // test commands run in their own process groups, which don't receive the
  // terminal's interrupt, so terminate the running command before exiting
  INTERRUPT_SIGNALS.forEach(function (signal) {
    process.once(signal, function () {
      cmdt.abort();
      process.exit(128 + os.constants.signals[signal]);
    });
  });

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
