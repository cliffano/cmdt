"use strict";
/**
 * HTML reporter, renders test results as a self-contained HTML report.
 *
 * @module reporters/html
 */
import util from "util";

const MAX_TEXT_LENGTH = 65536;
const OUTPUT_FIELDS = ["output", "stdout", "stderr"];
const ENTITIES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const STYLE = `
:root {
  --bg: #f7f7f5; --panel: #ffffff; --text: #1f2328; --muted: #656d76;
  --border: #d8dee4; --code: #f1f3f5;
  --pass: #1a7f37; --pass-bg: #dafbe1; --fail: #cf222e; --fail-bg: #ffebe9;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #0d1117; --panel: #161b22; --text: #e6edf3; --muted: #8d96a0;
    --border: #30363d; --code: #1f242c;
    --pass: #3fb950; --pass-bg: #12261e; --fail: #f85149; --fail-bg: #2d1517;
  }
}
* { box-sizing: border-box; }
body {
  margin: 0; padding: 2rem; background: var(--bg); color: var(--text);
  font: 15px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif;
}
main { max-width: 64rem; margin: 0 auto; }
h1 { margin: 0 0 0.25rem; font-size: 1.6rem; }
h2 { margin: 2rem 0 0.75rem; font-size: 1.1rem; word-break: break-all; }
.meta { color: var(--muted); margin: 0 0 1.5rem; }
.summary { display: flex; gap: 0.75rem; flex-wrap: wrap; }
.stat {
  background: var(--panel); border: 1px solid var(--border);
  border-radius: 8px; padding: 0.75rem 1.25rem; min-width: 8rem;
}
.stat .value { display: block; font-size: 1.6rem; font-weight: 600; }
.stat .label { color: var(--muted); font-size: 0.85rem; }
.stat.pass .value { color: var(--pass); }
.stat.fail .value { color: var(--fail); }
details {
  background: var(--panel); border: 1px solid var(--border);
  border-left: 4px solid var(--pass); border-radius: 6px; margin: 0 0 0.5rem;
}
details.fail { border-left-color: var(--fail); }
summary {
  cursor: pointer; padding: 0.6rem 0.9rem; display: flex; gap: 0.75rem;
  align-items: baseline;
}
summary .name { word-break: break-word; }
.badge {
  flex: none; font-size: 0.75rem; font-weight: 600; padding: 0.1rem 0.5rem;
  border-radius: 999px; color: var(--pass); background: var(--pass-bg);
}
.fail .badge { color: var(--fail); background: var(--fail-bg); }
.body { padding: 0 0.9rem 0.9rem; }
.errors { margin: 0 0 0.75rem; padding-left: 1.25rem; color: var(--fail); }
table { width: 100%; border-collapse: collapse; margin: 0 0 0.75rem; }
th, td {
  text-align: left; vertical-align: top; padding: 0.4rem 0.5rem;
  border-top: 1px solid var(--border);
}
th { color: var(--muted); font-weight: 500; width: 7rem; }
thead th { border-top: none; }
pre {
  margin: 0; padding: 0.4rem 0.5rem; background: var(--code);
  border-radius: 4px; white-space: pre-wrap; word-break: break-all;
  font: 13px/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
.empty { color: var(--muted); font-style: italic; }
`;

/**
 * Escape text for safe inclusion in HTML content and attribute values.
 *
 * @private
 * @param {*} text - value to escape, converted to string
 * @return {String} escaped text
 */
function _escape(text) {
  return String(text).replace(/[&<>"']/g, function (char) {
    return ENTITIES[char];
  });
}

/**
 * Render a value as a preformatted block, truncating very long text and
 * marking empty or missing values.
 *
 * @private
 * @param {*} value - value to render
 * @return {String} HTML fragment
 */
function _pre(value) {
  if (value === undefined || value === null || value === "") {
    return '<span class="empty">(none)</span>';
  }
  let text = String(value);
  let note = "";
  if (text.length > MAX_TEXT_LENGTH) {
    note = util.format(
      '\n<span class="empty">… truncated, %d characters in total</span>',
      text.length,
    );
    text = text.slice(0, MAX_TEXT_LENGTH);
  }
  return "<pre>" + _escape(text) + note + "</pre>";
}

/**
 * Render the actual exit code, or the signal when the process was terminated
 * by one.
 *
 * @private
 * @param {Object} result - command execution result
 * @return {String} HTML fragment
 */
function _actualExitCode(result) {
  if (typeof result.exitcode === "number") {
    return _pre(result.exitcode);
  }
  return result.signal ? _pre("signal " + result.signal) : _pre();
}

/**
 * Render a single test as a collapsible section. Failed tests are expanded.
 *
 * @private
 * @param {Object} entry - test entry with status, test, result, and errors
 * @return {String} HTML fragment
 */
function _renderTest(entry) {
  const failed = entry.status === "failure";
  const test = entry.test;
  const result = entry.result || {};
  const name = test.description || test.command;

  const rows = [
    util.format(
      "<tr><th>exit code</th><td>%s</td><td>%s</td></tr>",
      test.exitcode === undefined ? _pre() : _pre(test.exitcode),
      _actualExitCode(result),
    ),
  ];
  OUTPUT_FIELDS.forEach(function (field) {
    if (test[field] !== undefined) {
      rows.push(
        util.format(
          "<tr><th>%s</th><td>%s</td><td>%s</td></tr>",
          field,
          _pre(test[field]),
          _pre(result[field]),
        ),
      );
    }
  });
  if (result.secondRun) {
    rows.push(
      util.format(
        "<tr><th>second run exit code</th><td>%s</td><td>%s</td></tr>",
        test.exitcode === undefined ? _pre() : _pre(test.exitcode),
        _actualExitCode(result.secondRun),
      ),
    );
  }

  const errors = failed
    ? '<ul class="errors">' +
      (entry.errors || [])
        .map(function (error) {
          return "<li>" + _escape(error) + "</li>";
        })
        .join("") +
      "</ul>"
    : "";

  return (
    util.format(
      '<details class="%s"%s><summary><span class="badge">%s</span>' +
        '<span class="name">%s</span></summary><div class="body">',
      failed ? "fail" : "pass",
      failed ? " open" : "",
      failed ? "FAIL" : "PASS",
      _escape(name),
    ) +
    errors +
    "<table><tbody>" +
    '<tr><th>command</th><td colspan="2">' +
    _pre(test.command) +
    "</td></tr>" +
    (test.stdin !== undefined
      ? '<tr><th>stdin</th><td colspan="2">' + _pre(test.stdin) + "</td></tr>"
      : "") +
    "</tbody></table>" +
    "<table><thead><tr><th></th><th>expected</th><th>actual</th></tr>" +
    "</thead><tbody>" +
    rows.join("") +
    "</tbody></table>" +
    "<table><tbody><tr><th>output</th><td>" +
    _pre(result.output) +
    "</td></tr>" +
    (result.secondRun
      ? "<tr><th>second run output</th><td>" +
        _pre(result.secondRun.output) +
        "</td></tr>"
      : "") +
    "</tbody></table>" +
    "</div></details>"
  );
}

/**
 * Render a summary statistic card.
 *
 * @private
 * @param {String} className - CSS class name of the card
 * @param {*} value - statistic value
 * @param {String} label - statistic label
 * @return {String} HTML fragment
 */
function _stat(className, value, label) {
  return util.format(
    '<div class="stat %s"><span class="value">%s</span>' +
      '<span class="label">%s</span></div>',
    className,
    _escape(value),
    label,
  );
}

/**
 * Render test results as a self-contained HTML report.
 *
 * @param {Object} report - report data
 * @param {Array} report.results - test entries in execution order, each with
 * status ("success" or "failure"), test, result, and errors
 * @param {Number} [report.duration] - run duration in milliseconds
 * @param {Date} [report.date] - when the run finished
 * @return {String} HTML document
 */
function render(report) {
  const results = report.results || [];
  const failures = results.filter(function (entry) {
    return entry.status === "failure";
  }).length;
  const date = report.date || new Date();

  const files = new Map();
  results.forEach(function (entry) {
    const file = entry.test.file;
    if (!files.has(file)) {
      files.set(file, []);
    }
    files.get(file).push(entry);
  });

  const sections = [];
  files.forEach(function (entries, file) {
    const fileFailures = entries.filter(function (entry) {
      return entry.status === "failure";
    }).length;
    sections.push(
      util.format(
        "<section><h2>%s <small>(%d/%d passed)</small></h2>%s</section>",
        _escape(file),
        entries.length - fileFailures,
        entries.length,
        entries.map(_renderTest).join(""),
      ),
    );
  });

  return (
    "<!DOCTYPE html>\n" +
    '<html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    "<title>Cmdt Test Report</title><style>" +
    STYLE +
    "</style></head><body><main>" +
    "<h1>Cmdt Test Report</h1>" +
    util.format(
      '<p class="meta">%s · %s</p>',
      _escape(date.toISOString()),
      failures === 0 ? "all tests passed" : "some tests failed",
    ) +
    '<div class="summary">' +
    _stat("", results.length, "tests") +
    _stat("pass", results.length - failures, "passed") +
    _stat("fail", failures, "failed") +
    _stat("", ((report.duration || 0) / 1000).toFixed(2) + "s", "duration") +
    "</div>" +
    (sections.length > 0
      ? sections.join("")
      : '<p class="empty">No tests were run.</p>') +
    "</main></body></html>\n"
  );
}

const exports = {
  render: render,
};

export { exports as default };
