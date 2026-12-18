"use strict";
/* eslint no-unused-vars: 0 */
import bag from "bagofcli";
import referee from "@sinonjs/referee";
import sinon from "sinon";
import cli from "../lib/cli.js";
import Cmdt from "../lib/cmdt.js";
const assert = referee.assert;

describe("cli - exec", function () {
  afterEach(function () {
    sinon.restore();
  });

  it("should contain commands with actions", function (done) {
    sinon.stub(bag, "command").value(function (base, actions) {
      assert.isString(base);
      assert.isFunction(actions.commands.init.action);
      assert.isFunction(actions.commands.run.action);
      done();
    });
    cli.exec();
  });
});

describe("cli - init", function () {
  beforeEach(function () {
    this.mockConsole = sinon.mock(console);
  });

  afterEach(function () {
    this.mockConsole.verify();
    sinon.restore();
  });

  it("should contain init command and delegate to Cmdt init when exec is called", function (done) {
    this.mockConsole
      .expects("log")
      .once()
      .withExactArgs("Creating sample test files");
    sinon.stub(bag, "command").value(function (base, actions) {
      actions.commands.init.action();
    });
    sinon.stub(Cmdt.prototype, "init").callsFake(function (cb) {
      assert.equals(typeof cb, "function");
      done();
    });
    cli.exec();
  });
});

describe("cli - run", function () {
  beforeEach(function () {
    this.mockBag = sinon.mock(bag);
    this.mockProcess = sinon.mock(process);
  });

  afterEach(function () {
    this.mockBag.verify();
    this.mockProcess.verify();
    sinon.restore();
  });

  it("should execute test files and use number of failures as exit code", function () {
    // _run exit with test failures as exit code
    this.mockProcess.expects("exit").once().withExactArgs(1);
    // bagofcli exit because _run exit is mocked in this test and hence it doesn't exit immediately and fallback to bagofcli exit
    this.mockProcess.expects("exit").once().withExactArgs(0);
    sinon.stub(bag, "command").value(function (base, actions) {
      actions.commands.run.action({ args: ["sometest.yml", "somedir"] });
    });
    this.mockBag
      .expects("files")
      .withArgs(["sometest.yml", "somedir"])
      .returns(["sometest.yml", "somedir/someothertest.yml"]);
    sinon.stub(Cmdt.prototype, "run").callsFake(function (files, cb) {
      assert.equals(files.length, 2);
      assert.equals(files[0], "sometest.yml");
      assert.equals(files[1], "somedir/someothertest.yml");
      cb(null, { failures: [{ foo: "somefakefailure" }] });
    });
    cli.exec();
  });
});
