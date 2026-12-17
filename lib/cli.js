"use strict";
import bag from "bagofcli";
import p from "path";
import { fileURLToPath } from "url";
import Cmdt from "./cmdt.js";

const DIRNAME = p.dirname(fileURLToPath(import.meta.url));

function _init() {
  console.log("Creating sample test files");
  new Cmdt().init(bag.exit);
}

function _run(args) {
  const cmdt = new Cmdt({ debug: args.debug, baseDir: args.baseDir });
  const files = bag.files(args.args, { match: ".+.yml$" });

  cmdt.run(
    files,
    bag.exitCb(null, function (results) {
      process.exit(results.failures.length);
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
