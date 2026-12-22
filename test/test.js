"use strict";
import fs from "fs";
import referee from "@sinonjs/referee";
import sinon from "sinon";
import yamljs from "yaml-js";
import test from "../lib/test.js";
const assert = referee.assert;

describe("test - load", function () {
  beforeEach(function () {
    this.mockFs = sinon.mock(fs);
    this.mockYamljs = sinon.mock(yamljs);

    this.mockFs
      .expects("readFileSync")
      .withExactArgs("somefile")
      .returns("sometext");
  });

  afterEach(function () {
    this.mockFs.verify();
    this.mockYamljs.verify();
    sinon.restore();
  });

  it("should add file info to test", function (done) {
    const data = [{ command: "whoami", description: "somedesc" }];
    this.mockYamljs.expects("load").withExactArgs("sometext").returns(data);
    test.load("somefile", function (err, tests, fixtures) {
      assert.isNull(err);
      assert.equals(tests.length, 1);
      assert.equals(tests[0].file, "somefile");
      assert.equals(fixtures, []);
      done();
    });
  });

  it("should pass fixtures to callback if specified in test file", function (done) {
    const data = [
      { fixtures: ["somefixturedir1", "somefixturedir2"] },
      { command: "whoami", description: "somedesc" },
    ];
    this.mockYamljs.expects("load").withExactArgs("sometext").returns(data);
    test.load("somefile", function (err, tests, fixtures) {
      assert.isNull(err);
      assert.equals(tests.length, 1);
      assert.equals(tests[0].file, "somefile");
      assert.equals(fixtures, ["somefixturedir1", "somefixturedir2"]);
      done();
    });
  });

  it("should pass empty tests array when test file is empty", function (done) {
    this.mockYamljs.expects("load").withExactArgs("sometext").returns(null);
    test.load("somefile", function (err, tests, fixtures) {
      assert.isNull(err);
      assert.equals(tests.length, 0);
      assert.equals(fixtures, []);
      done();
    });
  });

  it("should merge parameters into command", function (done) {
    const data = [
      { params: { message: "some message" } },
      { command: 'echo "{message}"', description: "somedesc" },
    ];
    this.mockYamljs.expects("load").withExactArgs("sometext").returns(data);
    test.load("somefile", function (err, tests, fixtures) {
      assert.isNull(err);
      assert.equals(tests.length, 1);
      assert.equals(tests[0].command, 'echo "some message"');
      assert.equals(fixtures, []);
      done();
    });
  });

  it("should merge environment variable parameters into command", function (done) {
    const data = [
      { params: { message: "some message" } },
      { command: 'echo "{_env.foo}"', description: "somedesc" },
    ];
    sinon.stub(process, "env").value({ foo: "bar" });
    this.mockYamljs.expects("load").withExactArgs("sometext").returns(data);
    test.load("somefile", function (err, tests, fixtures) {
      assert.isNull(err);
      assert.equals(tests.length, 1);
      assert.equals(tests[0].command, 'echo "bar"');
      assert.equals(fixtures, []);
      done();
    });
  });

  it("should leave placeholder untouched when there is no associated parameter", function (done) {
    const data = [{ command: 'echo "{message}"', description: "somedesc" }];
    this.mockYamljs.expects("load").withExactArgs("sometext").returns(data);
    test.load("somefile", function (err, tests, fixtures) {
      assert.isNull(err);
      assert.equals(tests.length, 1);
      assert.equals(tests[0].command, 'echo "{message}"');
      assert.equals(fixtures, []);
      done();
    });
  });

  it("should preserve shell braces syntax when command contains them", function (done) {
    const data = [
      { params: { HOME: "someparam" } },
      { command: "echo ${HOME} && awk '{print $1}' somefile" },
      { command: "echo ${USER} {} { message } {1abc}" },
    ];
    sinon.stub(process, "env").value({});
    this.mockYamljs.expects("load").withExactArgs("sometext").returns(data);
    test.load("somefile", function (err, tests) {
      assert.isNull(err);
      assert.equals(
        tests[0].command,
        "echo $someparam && awk '{print $1}' somefile",
      );
      assert.equals(tests[1].command, "echo ${USER} {} { message } {1abc}");
      done();
    });
  });

  it("should substitute number and boolean parameters when command uses them", function (done) {
    const data = [
      { params: { count: 3, verbose: false, nested: { level: 2 } } },
      { command: "echo {count} {verbose} {nested.level} {nested}" },
    ];
    this.mockYamljs.expects("load").withExactArgs("sometext").returns(data);
    test.load("somefile", function (err, tests) {
      assert.isNull(err);
      assert.equals(tests[0].command, "echo 3 false 2 {nested}");
      done();
    });
  });

  it("should pass error to callback when test file is invalid yaml", function (done) {
    this.mockYamljs
      .expects("load")
      .withExactArgs("sometext")
      .throws(new Error("some yaml error"));
    test.load("somefile", function (err, tests) {
      assert.equals(err.message, "some yaml error");
      assert.isUndefined(tests);
      done();
    });
  });

  it("should pass error to callback when test file is not a list", function (done) {
    this.mockYamljs
      .expects("load")
      .withExactArgs("sometext")
      .returns({ command: "whoami" });
    test.load("somefile", function (err, tests) {
      assert.equals(err.message, "somefile: test file must contain a list");
      assert.isUndefined(tests);
      done();
    });
  });

  it("should pass error to callback when a test has no command", function (done) {
    this.mockYamljs
      .expects("load")
      .withExactArgs("sometext")
      .returns([{ command: "whoami" }, { description: "nocommand" }]);
    test.load("somefile", function (err, tests) {
      assert.equals(err.message, "somefile: each test must have a command");
      assert.isUndefined(tests);
      done();
    });
  });

  it("should pass error to callback when a test item is null", function (done) {
    this.mockYamljs.expects("load").withExactArgs("sometext").returns([null]);
    test.load("somefile", function (err, tests) {
      assert.equals(err.message, "somefile: each test must have a command");
      assert.isUndefined(tests);
      done();
    });
  });

  it("should convert timeout to number when test has a valid timeout", function (done) {
    this.mockYamljs
      .expects("load")
      .withExactArgs("sometext")
      .returns([
        { command: "a", timeout: 5 },
        { command: "b", timeout: "0.5" },
        { command: "c" },
      ]);
    test.load("somefile", function (err, tests) {
      assert.isNull(err);
      assert.equals(tests[0].timeout, 5);
      assert.equals(tests[1].timeout, 0.5);
      assert.isUndefined(tests[2].timeout);
      done();
    });
  });

  it("should pass error to callback when test has an invalid timeout", function (done) {
    this.mockYamljs
      .expects("load")
      .withExactArgs("sometext")
      .returns([{ command: "a", timeout: "abc" }]);
    test.load("somefile", function (err, tests) {
      assert.equals(
        err.message,
        "somefile: timeout 'abc' must be a positive number of seconds",
      );
      assert.isUndefined(tests);
      done();
    });
  });

  it("should accept text stdin when test has stdin", function (done) {
    this.mockYamljs
      .expects("load")
      .withExactArgs("sometext")
      .returns([
        { command: "a", stdin: "line1\nline2\n" },
        { command: "b", stdin: 42 },
        { command: "c", stdin: "" },
      ]);
    test.load("somefile", function (err, tests) {
      assert.isNull(err);
      assert.equals(tests[0].stdin, "line1\nline2\n");
      assert.equals(tests[1].stdin, 42);
      assert.equals(tests[2].stdin, "");
      done();
    });
  });

  it("should pass error to callback when test stdin is not text", function (done) {
    this.mockYamljs
      .expects("load")
      .withExactArgs("sometext")
      .returns([{ command: "a", stdin: { key: "value" } }]);
    test.load("somefile", function (err, tests) {
      assert.equals(err.message, "somefile: stdin must be text");
      assert.isUndefined(tests);
      done();
    });
  });
});

describe("test - parseTimeout", function () {
  it("should return number of seconds when value is a positive number or numeric string", function () {
    assert.equals(test.parseTimeout(5), 5);
    assert.equals(test.parseTimeout(0.25), 0.25);
    assert.equals(test.parseTimeout("10"), 10);
    assert.equals(test.parseTimeout(" 1.5 "), 1.5);
  });

  it("should return undefined when value is not a positive finite number", function () {
    [0, -1, "", " ", "abc", "5s", NaN, Infinity, "Infinity", true, null]
      .concat([undefined, {}, []])
      .forEach(function (value) {
        assert.isUndefined(test.parseTimeout(value));
      });
  });
});
