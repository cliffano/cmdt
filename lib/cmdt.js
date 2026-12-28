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
import htmlReporter from "./reporters/html.js";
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
   * - htmlReport: path of the HTML report file to write, default: no HTML report
   * - timeout: default timeout in seconds for each test, default: no timeout
   */
  constructor(opts) {
    this.opts = opts || {};
    this.opts.baseDir = this.opts.baseDir || os.tmpdir();
    this.opts.debug = this.opts.debug || false;
    this.runId = "cmdt-" + new Date().getTime() + "-" + process.pid;
    this._execData = {};
    this._results = [];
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
    const startTime = Date.now();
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

      const results = {
        successes: reporter.successes,
        failures: reporter.failures,
      };
      if (err || !self.opts.htmlReport) {
        cb(err, results);
      } else {
        self._writeHtmlReport(Date.now() - startTime, function (reportErr) {
          cb(reportErr || null, results);
        });
      }
    });
  }

  /**
   * Write the HTML report of this run's test results to the htmlReport file,
   * creating its parent directory when it doesn't exist.
   *
   * @param {Number} duration - run duration in milliseconds
   * @param {Function} cb - standard cb(err, result) callback
   */
  _writeHtmlReport(duration, cb) {
    const file = this.opts.htmlReport;
    let html;

    try {
      mkdirp.sync(p.dirname(file));
      html = htmlReporter.render({
        results: this._results,
        duration: duration,
        date: new Date(),
      });
    } catch (err) {
      cb(err);
      return;
    }
    fs.writeFile(file, html, cb);
  }

  /**
   * Execute test command and validate output of each test.
   * Commands will be executed in a sandbox directory.
   * An idempotent test's command is run twice in the same directory.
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

      self._runCommand(test, function (data) {
        self._execData[test.execId] = data;
        if (!test.idempotent) {
          self._testCb(test, cb)();
          return;
        }
        // run the command again in the same directory, the second run must
        // also meet the test's expectations
        self._runCommand(test, function (secondData) {
          data.secondRun = secondData;
          self._testCb(test, cb)();
        });
      });
    }

    async.eachSeries(tests, processTest, cb);
  }

  /**
   * Run a test's command once, in its own process group, and collect its
   * result: exit code, signal, output, and the states of the files which the
   * test checks. The test's stdin, if any, is written to the command, then
   * stdin is closed.
   *
   * @private
   * @param {Object} test: test setting, with its execution directory
   * @param {Function} cb: callback, called with the command result once the
   * command finishes
   */
  _runCommand(test, cb) {
    const self = this;
    const data = {
      exitcode: undefined,
      signal: undefined,
      timedout: false,
      output: "",
      stdout: "",
      stderr: "",
    };

    const timeout =
      test.timeout !== undefined ? test.timeout : this.opts.timeout;
    let timer;
    let finished = false;

    const proc = child.spawn(test.command, {
      cwd: test.dir,
      shell: true,
      detached: true,
    });
    this._running = proc;

    function finish() {
      if (!finished) {
        finished = true;
        clearTimeout(timer);
        self._running = undefined;
        data.files = self._readFiles(test);
        cb(data);
      }
    }

    if (timeout !== undefined) {
      timer = setTimeout(function () {
        data.timedout = true;
        data.timeout = timeout;
        self._kill(proc);
      }, timeout * 1000);
    }

    proc.on("close", function (code, signal) {
      // ignore close after the command already finished on spawn error
      if (!finished) {
        data.exitcode = code;
        data.signal = signal;
        finish();
      }
    });
    // spawn failure, e.g. when the execution directory doesn't exist
    proc.on("error", finish);

    // write the test's stdin, if any, then close stdin so that a command
    // reading from it gets end of input instead of waiting forever
    proc.stdin.on("error", function () {
      // command exited before reading all of its stdin
    });
    if (test.stdin !== undefined) {
      proc.stdin.end(String(test.stdin));
    } else {
      proc.stdin.end();
    }

    proc.stdout.setEncoding("utf8");
    proc.stdout.on("data", function (chunk) {
      data.output += chunk;
      data.stdout += chunk;
    });
    proc.stderr.setEncoding("utf8");
    proc.stderr.on("data", function (chunk) {
      data.output += chunk;
      data.stderr += chunk;
    });
  }

  /**
   * Read the actual states of the files which the test has expectations for,
   * relative to the test execution directory. File content is only read when
   * the test checks it.
   *
   * @private
   * @param {Object} test: test setting
   * @return {Array} file states, in the same order as the test's files, or
   * undefined when the test has no files expectations
   */
  _readFiles(test) {
    if (!test.files) {
      return undefined;
    }
    return test.files.map(function (expect) {
      const filePath = p.resolve(test.dir, expect.path);
      try {
        const stat = fs.statSync(filePath, { throwIfNoEntry: false });
        if (!stat) {
          return { exists: false };
        }
        const state = {
          exists: true,
          directory: stat.isDirectory(),
          mode: (stat.mode & 0o7777).toString(8).padStart(3, "0"),
        };
        if (expect.content !== undefined && !state.directory) {
          state.content = fs.readFileSync(filePath, "utf8");
        }
        return state;
      } catch (err) {
        return { exists: undefined, error: err.message };
      }
    });
  }

  /**
   * Terminate the currently running test command, together with any
   * processes it started. Used when Cmdt itself is interrupted.
   */
  abort() {
    if (this._running) {
      this._kill(this._running);
    }
  }

  /**
   * Kill a test command's process group.
   *
   * @private
   * @param {Object} proc: child process of the test command
   */
  _kill(proc) {
    try {
      process.kill(-proc.pid, "SIGKILL");
    } catch {
      // process group has already exited
    }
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
      let errors = checker.check(result, test);
      if (result.secondRun) {
        errors = errors.concat(
          checker.check(result.secondRun, test).map(function (error) {
            return "Second run: " + error;
          }),
        );
      }

      self._results.push({
        status: errors.length === 0 ? "success" : "failure",
        test: test,
        result: result,
        errors: errors,
      });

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
