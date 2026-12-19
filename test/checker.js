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
