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

  it("should replace parameter with blank when there is no associated parameter", function (done) {
    const data = [{ command: 'echo "{message}"', description: "somedesc" }];
    this.mockYamljs.expects("load").withExactArgs("sometext").returns(data);
    test.load("somefile", function (err, tests, fixtures) {
      assert.isNull(err);
      assert.equals(tests.length, 1);
      assert.equals(tests[0].command, 'echo ""');
      assert.equals(fixtures, []);
      done();
    });
  });
});
