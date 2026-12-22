"use strict";
import util from "util";

/**
 * Check whether the command was terminated because it ran longer than its
 * timeout. A timed out command is always a failure.
 *
 * @private
 * @param {Object} result - command execution result
 * @return {String} error if the command timed out
 */
function _checkTimeout(result) {
  let error;
  if (result.timedout) {
    error = util.format(
      "Timed out after %s second%s",
      result.timeout,
      result.timeout === 1 ? "" : "s",
    );
  }
  return error;
}

/**
 * Check result exit code against expectated exit code.
 *
 * @param {Object} result: command execution result
 * @param {Object} test: test expectation
 * @return {Object} error if actual exit code doesn't equal expected exit code
 */
function _checkExitCode(result, test) {
  const actual = result.exitcode;
  let expect = test.exitcode;
  let error;

  if (typeof expect === "string") {
    expect = parseInt(expect, 10);
  }

  // a timed out command is reported by _checkTimeout instead
  if (expect === undefined || expect === actual || result.timedout) {
    return error;
  }

  if (typeof actual === "number") {
    error = util.format(
      "Exit code %d does not match expected %d",
      actual,
      expect,
    );
  } else if (result.signal) {
    error = util.format(
      "Process terminated by signal %s, expected exit code %d",
      result.signal,
      expect,
    );
  } else {
    error = util.format("No exit code, expected exit code %d", expect);
  }

  return error;
}

/**
 * Check result output against expectated output.
 *
 * @param {Object} result: command execution result
 * @param {Object} test: test expectation
 * @return {Object} error if actual output doesn't match expected regexp pattern
 */
function _checkOutput(result, test) {
  return __checkRegExp(result, test, "output", "Output");
}

/**
 * Check result stdout against expectated stdout.
 *
 * @param {Object} result: command execution result
 * @param {Object} test: test expectation
 * @return {Object} error if actual stdout doesn't match expected regexp pattern
 */
function _checkStdout(result, test) {
  return __checkRegExp(result, test, "stdout", "Stdout");
}

/**
 * Check result stderr against expectated stderr.
 *
 * @param {Object} result: command execution result
 * @param {Object} test: test expectation
 * @return {Object} error if actual stderr doesn't match expected regexp pattern
 */
function _checkStderr(result, test) {
  return __checkRegExp(result, test, "stderr", "Stderr");
}

/**
 * Check a result field against the test's expected regexp pattern.
 *
 * @private
 * @param {Object} result - command execution result
 * @param {Object} test - test expectation
 * @param {String} field - name of the field to check
 * @param {String} label - field label used in error message
 * @return {String} error if actual value doesn't match expected regexp
 * pattern, or if expected regexp pattern is invalid
 */
function __checkRegExp(result, test, field, label) {
  const actual = result[field] || "";
  const expect = test[field];
  let error;
  let pattern;

  if (expect === undefined) {
    return error;
  }

  try {
    pattern = new RegExp(expect);
  } catch (err) {
    return util.format(
      "%s: invalid expected regexp '%s' - %s",
      label,
      expect,
      err.message,
    );
  }

  if (!actual.match(pattern)) {
    error = util.format(
      "%s: '%s' does not match expected regexp '%s'",
      label,
      actual,
      expect,
    );
  }

  return error;
}

/**
 * Check command execution result with test expectation against a set of check functions.
 *
 * @param {Object} result: command execution result
 * @param {Object} test: test expectation
 * @return {Array} check errors
 */
function check(result, test) {
  const CHECKERS = [
    _checkTimeout,
    _checkExitCode,
    _checkOutput,
    _checkStdout,
    _checkStderr,
  ];
  const errors = [];

  CHECKERS.forEach(function (checker) {
    const error = checker(result, test);
    if (error) {
      errors.push(error);
    }
  });

  return errors;
}

const exports = {
  check: check,
};

export { exports as default };
