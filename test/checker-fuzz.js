"use strict";
import * as fc from "fast-check";
import referee from "@sinonjs/referee";
import checker from "../lib/checker.js";
const assert = referee.assert;

/**
 * Escape regular expression special characters so that the text is matched
 * literally.
 *
 * @private
 * @param {String} text - text to escape
 * @return {String} escaped text
 */
function _escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const resultArb = fc.record({
  exitcode: fc.integer(),
  output: fc.string(),
  stdout: fc.string(),
  stderr: fc.string(),
});

describe("checker - check", function () {
  it("should return no error for any result when test has no expectation", function () {
    fc.assert(
      fc.property(resultArb, function (result) {
        assert.equals(checker.check(result, {}), []);
      }),
    );
  });

  it("should return no error when expected exit code equals actual exit code", function () {
    fc.assert(
      fc.property(fc.integer(), fc.boolean(), function (code, asString) {
        const test = { exitcode: asString ? String(code) : code };
        assert.equals(checker.check({ exitcode: code }, test), []);
      }),
    );
  });

  it("should return exactly one error when exit codes differ", function () {
    fc.assert(
      fc.property(fc.integer(), fc.integer(), function (actual, expect) {
        fc.pre(actual !== expect);
        const errors = checker.check(
          { exitcode: actual },
          { exitcode: expect },
        );
        assert.equals(errors.length, 1);
      }),
    );
  });

  it("should return no error when expectations are the escaped actual values", function () {
    fc.assert(
      fc.property(resultArb, function (result) {
        const test = {
          exitcode: result.exitcode,
          output: "^" + _escapeRegExp(result.output) + "$",
          stdout: "^" + _escapeRegExp(result.stdout) + "$",
          stderr: "^" + _escapeRegExp(result.stderr) + "$",
        };
        assert.equals(checker.check(result, test), []);
      }),
    );
  });

  it("should return at most one error per checked field for any expectation", function () {
    fc.assert(
      fc.property(resultArb, resultArb, function (result, other) {
        // other's strings are used as raw, possibly invalid, regexp patterns
        const test = {
          exitcode: other.exitcode,
          output: other.output,
          stdout: other.stdout,
          stderr: other.stderr,
        };
        const errors = checker.check(result, test);
        assert.isTrue(errors.length <= 4);
        errors.forEach(function (error) {
          assert.isString(error);
        });
      }),
    );
  });

  it("should report timeout first and no exit code error when command timed out", function () {
    fc.assert(
      fc.property(
        resultArb,
        fc.integer({ min: 1, max: 3600 }),
        fc.option(fc.integer(), { nil: undefined }),
        function (result, timeout, exitcode) {
          const timedOut = Object.assign({}, result, {
            exitcode: null,
            timedout: true,
            timeout: timeout,
          });
          const errors = checker.check(timedOut, { exitcode: exitcode });
          assert.equals(errors.length, 1);
          assert.isTrue(errors[0].startsWith("Timed out after " + timeout));
        },
      ),
    );
  });

  it("should return no error when file expectations are built from the actual file states", function () {
    const fileStateArb = fc.oneof(
      fc.record({ exists: fc.constant(false) }),
      fc.record({
        exists: fc.constant(true),
        directory: fc.constant(false),
        content: fc.string(),
        mode: fc.integer({ min: 0, max: 0o7777 }).map(function (mode) {
          return mode.toString(8).padStart(3, "0");
        }),
      }),
    );
    fc.assert(
      fc.property(fc.array(fileStateArb), function (states) {
        const files = states.map(function (state, index) {
          const path = "file" + index;
          return state.exists
            ? {
                path: path,
                content: "^" + _escapeRegExp(state.content) + "$",
                mode: state.mode,
              }
            : { path: path, exists: false };
        });
        assert.equals(checker.check({ files: states }, { files: files }), []);
      }),
    );
  });
});
