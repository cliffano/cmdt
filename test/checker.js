"use strict";
import referee from "@sinonjs/referee";
import checker from "../lib/checker.js";
const assert = referee.assert;

describe("checker - _checkExitCode", function () {
  it("should return error when test result exit code does not match expected exit code", function () {
    const result = { exitcode: 1 };
    const test = { exitcode: 0 };
    const errors = checker.check(result, test);
    assert.equals(errors.length, 1);
    assert.equals(errors[0], "Exit code 1 does not match expected 0");
  });

  it("should return no error when there is no expectation", function () {
    const result = { exitcode: 1 };
    const test = {};
    const errors = checker.check(result, test);
    assert.equals(errors.length, 0);
  });

  it("should return no error when test result exit code matches expected exit code", function () {
    const result = { exitcode: 1 };
    const test = { exitcode: "1" };
    const errors = checker.check(result, test);
    assert.equals(errors.length, 0);
  });
});

describe("checker - _checkOutput", function () {
  it("should return error when test result output does not match expected output", function () {
    const result = { output: "Hello world" };
    const test = { output: "Foo Bar" };
    const errors = checker.check(result, test);
    assert.equals(errors.length, 1);
    assert.equals(
      errors[0],
      "Output: 'Hello world' does not match expected regexp 'Foo Bar'",
    );
  });

  it("should return no error when there is no expectation", function () {
    const result = { output: "Hello world" };
    const test = {};
    const errors = checker.check(result, test);
    assert.equals(errors.length, 0);
  });

  it("should return no error when test result output exactly matches expected output", function () {
    const result = { output: "Hello world" };
    const test = { output: "Hello world" };
    const errors = checker.check(result, test);
    assert.equals(errors.length, 0);
  });

  it("should return no error when test result output matches expected output regular expression", function () {
    const result = { output: "Hello world" };
    const test = { output: "^Hello w.+" };
    const errors = checker.check(result, test);
    assert.equals(errors.length, 0);
  });
});

describe("checker - _checkExitCode without exit code", function () {
  it("should return signal error when process is terminated by a signal", function () {
    const result = { exitcode: null, signal: "SIGTERM" };
    const test = { exitcode: 0 };
    const errors = checker.check(result, test);
    assert.equals(errors, [
      "Process terminated by signal SIGTERM, expected exit code 0",
    ]);
  });

  it("should return no exit code error when process has no exit code and no signal", function () {
    const result = { exitcode: undefined };
    const test = { exitcode: "2" };
    const errors = checker.check(result, test);
    assert.equals(errors, ["No exit code, expected exit code 2"]);
  });
});

describe("checker - __checkRegExp", function () {
  it("should return error instead of throwing when expected regexp is invalid", function () {
    const result = { output: "Hello world", stderr: "" };
    const test = { output: "(", stderr: "[" };
    const errors = checker.check(result, test);
    assert.equals(errors.length, 2);
    assert.isTrue(
      errors[0].startsWith("Output: invalid expected regexp '(' - "),
    );
    assert.isTrue(errors[1].startsWith("Stderr: invalid expected regexp '['"));
  });

  it("should treat missing actual value as empty string when expectation is set", function () {
    const result = {};
    const test = { stdout: "^$", stderr: "something" };
    const errors = checker.check(result, test);
    assert.equals(errors, [
      "Stderr: '' does not match expected regexp 'something'",
    ]);
  });
});

describe("checker - _checkTimeout", function () {
  it("should return only timeout error instead of exit code error when command timed out", function () {
    const result = {
      exitcode: null,
      signal: "SIGKILL",
      timedout: true,
      timeout: 2,
      output: "partial",
    };
    const test = { exitcode: 0 };
    assert.equals(checker.check(result, test), ["Timed out after 2 seconds"]);
  });

  it("should return timeout error even when test has no expectation", function () {
    const result = { exitcode: null, timedout: true, timeout: 1 };
    assert.equals(checker.check(result, {}), ["Timed out after 1 second"]);
  });

  it("should still check output when command timed out", function () {
    const result = { timedout: true, timeout: 0.5, output: "partial" };
    const test = { output: "^complete$" };
    assert.equals(checker.check(result, test), [
      "Timed out after 0.5 seconds",
      "Output: 'partial' does not match expected regexp '^complete$'",
    ]);
  });
});

describe("checker - _checkFiles", function () {
  it("should return no error when files match their expectations", function () {
    const result = {
      files: [
        { exists: true, directory: false, content: "hi\n", mode: "600" },
        { exists: true, directory: true, mode: "755" },
        { exists: false },
      ],
    };
    const test = {
      files: [
        { path: "out.txt", content: "^hi", mode: "600" },
        { path: "sub", exists: true },
        { path: "gone.txt", exists: false },
      ],
    };
    assert.equals(checker.check(result, test), []);
  });

  it("should return error for each file which does not match its expectation", function () {
    const result = {
      files: [
        { exists: false },
        { exists: true, directory: false, mode: "644" },
        { exists: true, directory: true, mode: "755" },
        { exists: true, directory: false, content: "bye\n", mode: "644" },
      ],
    };
    const test = {
      files: [
        { path: "missing.txt" },
        { path: "leftover.tmp", exists: false },
        { path: "sub", content: "x" },
        { path: "b.txt", content: "^hi", mode: "600" },
      ],
    };
    assert.equals(checker.check(result, test), [
      "File 'missing.txt' does not exist",
      "File 'leftover.tmp' exists but is expected not to",
      "File 'sub' is a directory, its content can't be checked",
      "File 'b.txt' content: 'bye\n' does not match expected regexp '^hi'",
      "File 'b.txt' mode 644 does not match expected 600",
    ]);
  });

  it("should return error when file content expected regexp is invalid", function () {
    const result = { files: [{ exists: true, directory: false, content: "" }] };
    const test = { files: [{ path: "a.txt", content: "(" }] };
    const errors = checker.check(result, test);
    assert.equals(errors.length, 1);
    assert.isTrue(
      errors[0].startsWith("File 'a.txt' content: invalid expected regexp '('"),
    );
  });

  it("should return error when file state can't be read", function () {
    const result = { files: [{ error: "EACCES: permission denied" }] };
    const test = { files: [{ path: "secret/a.txt", exists: false }] };
    assert.equals(checker.check(result, test), [
      "File 'secret/a.txt' can't be read - EACCES: permission denied",
    ]);
  });

  it("should treat missing file state as not existing when result has no files", function () {
    const test = { files: [{ path: "a.txt" }] };
    assert.equals(checker.check({}, test), ["File 'a.txt' does not exist"]);
  });

  it("should treat missing content as empty when file content is checked", function () {
    const result = { files: [{ exists: true, directory: false }] };
    const test = { files: [{ path: "a.txt", content: "^$" }] };
    assert.equals(checker.check(result, test), []);
  });
});
