"use strict";
import async from "async";
import child from "child_process";
import fs from "fs";
import fsx from "fs-extra";
import { mkdirp } from "mkdirp";
import ncp from "ncp";
import os from "os";
import p from "path";
import { fileURLToPath } from "url";
import util from "util";
import checker from "./checker.js";
import reporter from "./reporters/console.js";
import test from "./test.js";

const DIRNAME = p.dirname(fileURLToPath(import.meta.url));

/**
 * class Cmdt
 */
class Cmdt {
  /**
   * Initialise Cmdt.
   *
   * @param {Object} opts: optional
   * - baseDir: base directory where commands will be executed, default: os.tmpdir()
   * - debug: display debug info on failing tests and keep execution directory, default: false
   */
  constructor(opts) {
    this.opts = opts || {};
    this.opts.baseDir = this.opts.baseDir || os.tmpdir();
    this.opts.debug = this.opts.debug || false;
    this.runId = "cmdt-" + new Date().getTime() + "-" + process.pid;
    this._execData = {};
  }

  /**
   * Create example cmdt test files in the current directory.
   * Existing files with the same names are not overwritten.
   *
   * @param {Function} cb: standard cb(err, result) callback
   */
  init(cb) {
    ncp.ncp(p.join(DIRNAME, "../examples"), ".", { clobber: false }, cb);
  }

  /**
   * Parse .cmdt test files and run all tests.
   *
   * @param {Array} files: test files to run
   * @param {Function} cb: standard cb(err, result) callback
   */
  run(files, cb) {
    const runDir = p.join(this.opts.baseDir, this.runId);
    const self = this;

    reporter.emit("dir", this.opts.debug, runDir);
    mkdirp.sync(runDir);

    function copyFixture(testDir) {
      return function (fixturePath, cb) {
        const destPath = fs.lstatSync(fixturePath).isDirectory()
          ? testDir
          : p.join(testDir, p.basename(fixturePath));
        fsx.copy(fixturePath, destPath, cb);
      };
    }

    function execTests(tests, testDir, cb) {
      return function (err) {
        if (err) {
          cb(err);
        } else {
          self._exec(tests, testDir, cb);
        }
      };
    }

    function iter(file, cb) {
      reporter.emit("segment", file);

      test.load(file, function (err, tests, fixtures) {
        if (err) {
          cb(err);
        } else {
          const testDir = p.join(self.opts.baseDir, self.runId, file);
          mkdirp.sync(testDir);
          async.each(
            fixtures,
            copyFixture(testDir),
            execTests(tests, testDir, cb),
          );
        }
      });
    }

    async.eachSeries(files, iter, function (err) {
      if (!err) {
        reporter.emit("end", self.opts.debug);
      }
      if (!self.opts.debug) {
        fs.rmSync(runDir, { recursive: true, force: true });
      }
      cb(err, { successes: reporter.successes, failures: reporter.failures });
    });
  }

  /**
   * Execute test command and validate output of each test.
   * Commands will be executed in a sandbox directory.
   *
   * @param {Array} tests: test settings
   * @param {String} testDir: test execution directory
   * @param {Function} cb: standard cb(err, result) callback
   */
  _exec(tests, testDir, cb) {
    this._execData = {};

    const self = this;
    let testId = 0; // unique ID for each test within the file

    function processTest(test, cb) {
      test.dir = testDir;
      test.execId = util.format("%d-%s", testId++, test.file);

      self._execData[test.execId] = {
        exitcode: undefined,
        signal: undefined,
        output: "",
        stdout: "",
        stderr: "",
      };

      const _exec = child.exec(
        test.command,
        { cwd: test.dir, maxBuffer: Infinity },
        self._testCb(test, cb),
      );

      _exec.on("exit", function (code, signal) {
        self._execData[test.execId].exitcode = code;
        self._execData[test.execId].signal = signal;
      });
      _exec.stdout.on("data", function (data) {
        self._execData[test.execId].output += data;
        self._execData[test.execId].stdout += data;
      });
      _exec.stderr.on("data", function (data) {
        self._execData[test.execId].output += data;
        self._execData[test.execId].stderr += data;
      });
    }

    async.eachSeries(tests, processTest, cb);
  }

  /**
   * Create a callback function for processing each test.
   * This callback emits event to reporter depending on the existence of check error(s) .
   *
   * @param {Object} test: test setting
   * @param {Function} cb: standard cb(err, result) callback
   */
  _testCb(test, cb) {
    const self = this;

    return function (err) {
      const result = self._execData[test.execId];
      const errors = checker.check(result, test);

      if (errors.length === 0) {
        reporter.emit("success", test, result);
      } else {
        reporter.emit("failure", errors, test, result);
      }
      cb();
    };
  }
}

export { Cmdt as default };
