"use strict";
import referee from "@sinonjs/referee";
import html from "../../lib/reporters/html.js";
const assert = referee.assert;

const DATE = new Date("2026-01-02T03:04:05.000Z");

function _success(file, command, extra) {
  return {
    status: "success",
    test: Object.assign({ file: file, command: command }, extra),
    result: { exitcode: 0, output: "someoutput", stdout: "", stderr: "" },
    errors: [],
  };
}

function _failure(file, command, errors, result) {
  return {
    status: "failure",
    test: { file: file, command: command, exitcode: 0, output: "^expected$" },
    result: result || { exitcode: 1, output: "actual", stdout: "", stderr: "" },
    errors: errors,
  };
}

describe("html - render", function () {
  it("should render a complete html document with summary when there are results", function () {
    const report = html.render({
      results: [
        _success("a.yml", "cmd1"),
        _failure("a.yml", "cmd2", ["someerror"]),
        _success("b.yml", "cmd3"),
      ],
      duration: 1234,
      date: DATE,
    });
    assert.isTrue(report.startsWith("<!DOCTYPE html>\n"));
    assert.isTrue(report.endsWith("</html>\n"));
    assert.isTrue(report.includes("<title>Cmdt Test Report</title>"));
    assert.isTrue(report.includes("2026-01-02T03:04:05.000Z"));
    assert.isTrue(report.includes("some tests failed"));
    assert.isTrue(report.includes('<span class="value">3</span>'));
    assert.isTrue(report.includes('<span class="value">2</span>'));
    assert.isTrue(report.includes('<span class="value">1</span>'));
    assert.isTrue(report.includes('<span class="value">1.23s</span>'));
  });

  it("should group tests by file in execution order with per file pass count", function () {
    const report = html.render({
      results: [
        _success("b.yml", "cmd1"),
        _failure("a.yml", "cmd2", ["someerror"]),
        _success("b.yml", "cmd3"),
      ],
      date: DATE,
    });
    const bIndex = report.indexOf("<h2>b.yml <small>(2/2 passed)</small>");
    const aIndex = report.indexOf("<h2>a.yml <small>(0/1 passed)</small>");
    assert.isTrue(bIndex > 0);
    assert.isTrue(aIndex > bIndex);
    assert.equals(report.split("<section>").length - 1, 2);
  });

  it("should expand failed tests and list their errors when test fails", function () {
    const report = html.render({
      results: [_failure("a.yml", "cmd", ["error one", "error two"])],
      date: DATE,
    });
    assert.isTrue(report.includes('<details class="fail" open>'));
    assert.isTrue(report.includes('<span class="badge">FAIL</span>'));
    assert.isTrue(
      report.includes(
        '<ul class="errors"><li>error one</li><li>error two</li></ul>',
      ),
    );
  });

  it("should collapse passed tests without error list when test passes", function () {
    const report = html.render({
      results: [_success("a.yml", "cmd", { description: "somedesc" })],
      date: DATE,
    });
    assert.isTrue(report.includes('<details class="pass">'));
    assert.isTrue(report.includes('<span class="badge">PASS</span>'));
    assert.isTrue(report.includes('<span class="name">somedesc</span>'));
    assert.isFalse(report.includes('<ul class="errors">'));
    assert.isTrue(report.includes("all tests passed"));
  });

  it("should show stdin row only when test has stdin", function () {
    const withStdin = html.render({
      results: [_success("a.yml", "cat", { stdin: "<some input>" })],
      date: DATE,
    });
    assert.isTrue(
      withStdin.includes(
        '<tr><th>stdin</th><td colspan="2"><pre>&lt;some input&gt;</pre></td></tr>',
      ),
    );
    const withoutStdin = html.render({
      results: [_success("a.yml", "cat")],
      date: DATE,
    });
    assert.isFalse(withoutStdin.includes("<th>stdin</th>"));
  });

  it("should show second run exit code and output when test ran twice", function () {
    const entry = _failure("a.yml", "mkdir dist", ["Second run: someerror"], {
      exitcode: 0,
      output: "",
      secondRun: { exitcode: 1, output: "<File exists>" },
    });
    const report = html.render({ results: [entry], date: DATE });
    assert.isTrue(
      report.includes(
        "<tr><th>second run exit code</th><td><pre>0</pre></td><td><pre>1</pre></td></tr>",
      ),
    );
    assert.isTrue(
      report.includes(
        "<tr><th>second run output</th><td><pre>&lt;File exists&gt;</pre></td></tr>",
      ),
    );
    const once = html.render({
      results: [_success("a.yml", "cmd")],
      date: DATE,
    });
    assert.isFalse(once.includes("second run"));

    const noExpectedExitCode = html.render({
      results: [
        {
          status: "success",
          test: { file: "a.yml", command: "cmd", idempotent: true },
          result: { exitcode: 0, secondRun: { exitcode: 0 } },
          errors: [],
        },
      ],
      date: DATE,
    });
    assert.isTrue(
      noExpectedExitCode.includes(
        '<tr><th>second run exit code</th><td><span class="empty">(none)</span></td><td><pre>0</pre></td></tr>',
      ),
    );
  });

  it("should use command as name when test has no description", function () {
    const report = html.render({
      results: [_success("a.yml", "somecommand")],
      date: DATE,
    });
    assert.isTrue(report.includes('<span class="name">somecommand</span>'));
  });

  it("should escape html special characters when values contain markup", function () {
    const report = html.render({
      results: [
        _failure(
          "<b>.yml",
          "echo '<img src=x onerror=alert(1)>'",
          ['<script>alert("x")</script>'],
          { exitcode: 1, output: "a & b" },
        ),
      ],
      date: DATE,
    });
    assert.isFalse(report.includes("<script>"));
    assert.isFalse(report.includes("<img"));
    assert.isTrue(report.includes("&lt;b&gt;.yml"));
    assert.isTrue(
      report.includes("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;"),
    );
    assert.isTrue(
      report.includes("echo &#39;&lt;img src=x onerror=alert(1)&gt;&#39;"),
    );
    assert.isTrue(report.includes("a &amp; b"));
  });

  it("should only show expected output fields which are set when rendering rows", function () {
    const report = html.render({
      results: [_success("a.yml", "cmd", { stderr: "^err" })],
      date: DATE,
    });
    assert.isTrue(report.includes("<tr><th>stderr</th>"));
    assert.isFalse(report.includes("<tr><th>stdout</th>"));
    // exit code row is always shown, expected is marked as none when unset
    assert.isTrue(
      report.includes(
        '<tr><th>exit code</th><td><span class="empty">(none)</span></td>' +
          "<td><pre>0</pre></td></tr>",
      ),
    );
  });

  it("should show signal as actual exit code when process is terminated by a signal", function () {
    const report = html.render({
      results: [
        _failure("a.yml", "cmd", ["someerror"], {
          exitcode: null,
          signal: "SIGTERM",
        }),
      ],
      date: DATE,
    });
    assert.isTrue(report.includes("<pre>signal SIGTERM</pre>"));
  });

  it("should show none as actual exit code when there is no exit code nor signal", function () {
    const report = html.render({
      results: [_failure("a.yml", "cmd", ["someerror"], {})],
      date: DATE,
    });
    assert.isTrue(
      report.includes(
        '<tr><th>exit code</th><td><pre>0</pre></td><td><span class="empty">(none)</span></td></tr>',
      ),
    );
  });

  it("should render failure without result and errors when they are missing", function () {
    const report = html.render({
      results: [{ status: "failure", test: { file: "a.yml", command: "cmd" } }],
      date: DATE,
    });
    assert.isTrue(report.includes('<ul class="errors"></ul>'));
    assert.isTrue(
      report.includes(
        '<tr><th>output</th><td><span class="empty">(none)</span></td></tr>',
      ),
    );
  });

  it("should truncate output when it is longer than 65536 characters", function () {
    const longOutput = "x".repeat(70000);
    const report = html.render({
      results: [
        _failure("a.yml", "cmd", ["someerror"], {
          exitcode: 1,
          output: longOutput,
        }),
      ],
      date: DATE,
    });
    assert.isFalse(report.includes("x".repeat(65537)));
    assert.isTrue(report.includes("x".repeat(65536)));
    assert.isTrue(report.includes("truncated, 70000 characters in total"));
  });

  it("should show no tests message and zero duration when there are no results", function () {
    const report = html.render({ date: DATE });
    assert.isTrue(report.includes("No tests were run."));
    assert.isTrue(report.includes('<span class="value">0.00s</span>'));
    assert.isTrue(report.includes("all tests passed"));
  });

  it("should default date to now when date is not specified", function () {
    const report = html.render({ results: [] });
    assert.isTrue(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(report));
  });
});
