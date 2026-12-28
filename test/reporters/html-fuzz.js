"use strict";
import * as fc from "fast-check";
import referee from "@sinonjs/referee";
import html from "../../lib/reporters/html.js";
const assert = referee.assert;

const DATE = new Date("2026-01-02T03:04:05.000Z");

const optional = function (arb) {
  return fc.option(arb, { nil: undefined });
};

const runArb = fc.record({
  exitcode: fc.option(fc.integer(), { nil: null }),
  signal: optional(fc.string()),
  output: fc.string(),
  stdout: fc.string(),
  stderr: fc.string(),
});

const entryArb = fc.record({
  status: fc.constantFrom("success", "failure"),
  test: fc.record({
    file: fc.string(),
    command: fc.string(),
    description: optional(fc.string()),
    stdin: optional(fc.string()),
    exitcode: optional(fc.integer()),
    output: optional(fc.string()),
    stdout: optional(fc.string()),
    stderr: optional(fc.string()),
  }),
  result: fc.tuple(runArb, optional(runArb)).map(function ([
    result,
    secondRun,
  ]) {
    return secondRun ? Object.assign(result, { secondRun }) : result;
  }),
  errors: fc.array(fc.string()),
});

/**
 * Replace every string in a value with a placeholder, keeping empty strings
 * empty and equal strings equal, so that only the text content changes.
 *
 * @private
 * @param {*} value - value to replace strings in
 * @param {Map} names - placeholders already assigned to strings
 * @return {*} value with strings replaced
 */
function _placeholders(value, names) {
  if (typeof value === "string") {
    if (value === "") {
      return "";
    }
    if (!names.has(value)) {
      names.set(value, "text" + names.size);
    }
    return names.get(value);
  }
  if (Array.isArray(value)) {
    return value.map(function (item) {
      return _placeholders(item, names);
    });
  }
  if (value && typeof value === "object") {
    const copy = {};
    Object.keys(value).forEach(function (key) {
      copy[key] =
        key === "status" ? value[key] : _placeholders(value[key], names);
    });
    return copy;
  }
  return value;
}

/**
 * Extract the markup tags of an HTML document.
 *
 * @private
 * @param {String} document - HTML document
 * @return {String} all tags, in order
 */
function _tags(document) {
  return (document.match(/<[^>]*>/g) || []).join("");
}

describe("html - render", function () {
  it("should produce the same markup structure whatever text the results contain", function () {
    fc.assert(
      fc.property(fc.array(entryArb), function (results) {
        const actual = html.render({ results: results, date: DATE });
        const placeholder = html.render({
          results: _placeholders(results, new Map()),
          date: DATE,
        });
        assert.equals(_tags(actual), _tags(placeholder));
      }),
    );
  });

  it("should render one collapsible section per test for any results", function () {
    fc.assert(
      fc.property(fc.array(entryArb), function (results) {
        const report = html.render({ results: results, date: DATE });
        assert.equals(report.split("<details").length - 1, results.length);
      }),
    );
  });
});
