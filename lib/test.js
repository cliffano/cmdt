"use strict";
import _ from "lodash";
import fs from "fs";
import util from "util";
import yamljs from "yaml-js";

const PARAM_PATTERN = /\{([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\}/g;
const SUBSTITUTABLE_TYPES = ["string", "number", "boolean"];
const STDIN_TYPES = ["string", "number", "boolean"];

/**
 * Substitute {name} and {name.subname} placeholders in a command with
 * parameter values. Placeholders which don't resolve to a string, number, or
 * boolean parameter are left untouched, so that shell syntax such as
 * ${HOME} or awk '{print $1}' is preserved.
 *
 * @private
 * @param {String} command - test command
 * @param {Object} params - parameters to substitute
 * @return {String} command with parameters substituted
 */
function _substitute(command, params) {
  return command.replace(PARAM_PATTERN, function (placeholder, path) {
    const value = _.get(params, path);
    return SUBSTITUTABLE_TYPES.includes(typeof value)
      ? String(value)
      : placeholder;
  });
}

/**
 * Parse a timeout value in seconds.
 *
 * @param {Number|String} value - timeout in seconds, e.g. 5, 0.5, or "5"
 * @return {Number} timeout in seconds, or undefined when the value is not a
 * positive finite number
 */
function parseTimeout(value) {
  if (typeof value !== "number" && typeof value !== "string") {
    return undefined;
  }
  const timeout = typeof value === "string" ? Number(value.trim()) : value;
  return Number.isFinite(timeout) && timeout > 0 ? timeout : undefined;
}

/**
 * Load a test YAML file.
 *
 * @param {String} file - test file
 * @param {Function} cb - standard cb(err, result) callback
 */
function load(file, cb) {
  let params = { _env: process.env };
  let fixtures = [];
  const tests = [];
  let data;

  try {
    data = yamljs.load(fs.readFileSync(file).toString()) || [];
  } catch (err) {
    cb(err);
    return;
  }

  if (!Array.isArray(data)) {
    cb(new Error(util.format("%s: test file must contain a list", file)));
    return;
  }

  for (const item of data) {
    if (item && item.params) {
      params = _.extend(params, item.params);
    } else if (item && item.fixtures) {
      fixtures = fixtures.concat(item.fixtures);
    } else if (item && typeof item.command === "string") {
      if (item.timeout !== undefined) {
        const timeout = parseTimeout(item.timeout);
        if (timeout === undefined) {
          cb(
            new Error(
              util.format(
                "%s: timeout '%s' must be a positive number of seconds",
                file,
                item.timeout,
              ),
            ),
          );
          return;
        }
        item.timeout = timeout;
      }
      if (
        item.stdin !== undefined &&
        !STDIN_TYPES.includes(typeof item.stdin)
      ) {
        cb(new Error(util.format("%s: stdin must be text", file)));
        return;
      }
      tests.push(item);
    } else {
      cb(new Error(util.format("%s: each test must have a command", file)));
      return;
    }
  }

  tests.forEach(function (test) {
    test.file = file;
    test.command = _substitute(test.command, params);
  });

  cb(null, tests, fixtures);
}

const exports = {
  load: load,
  parseTimeout: parseTimeout,
};

export { exports as default };
