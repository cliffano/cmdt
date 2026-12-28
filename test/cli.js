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
    // avoid registering real signal handlers in the test runner's process
    this.stubOnce = sinon.stub(process, "once");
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
      actions.commands.run.action({
        args: ["sometest.yml", "somedir"],
        debug: true,
        baseDir: "somebasedir",
        htmlReport: "somereport.html",
        timeout: "2.5",
      });
    });
    this.mockBag
      .expects("files")
      .withExactArgs(["sometest.yml", "somedir"], { match: "\\.ya?ml$" })
      .returns(["sometest.yml", "somedir/someothertest.yml"]);
    sinon.stub(Cmdt.prototype, "run").callsFake(function (files, cb) {
      assert.equals(this.opts.htmlReport, "somereport.html");
      assert.equals(this.opts.timeout, 2.5);
      assert.equals(this.opts.baseDir, "somebasedir");
      assert.isTrue(this.opts.debug);
      assert.equals(files.length, 2);
      assert.equals(files[0], "sometest.yml");
      assert.equals(files[1], "somedir/someothertest.yml");
      cb(null, { failures: [{ foo: "somefakefailure" }] });
    });
    cli.exec();
  });

  it("should cap exit code at 255 when there are more than 255 failures", function () {
    this.mockProcess.expects("exit").once().withExactArgs(255);
    this.mockProcess.expects("exit").once().withExactArgs(0);
    sinon.stub(bag, "command").value(function (base, actions) {
      actions.commands.run.action({ args: ["sometest.yml"] });
    });
    this.mockBag.expects("files").returns(["sometest.yml"]);
    sinon.stub(Cmdt.prototype, "run").callsFake(function (files, cb) {
      cb(null, { failures: new Array(300).fill({ foo: "somefailure" }) });
    });
    cli.exec();
  });

  it("should exit with error and not run tests when a test path does not exist", function () {
    const err = new Error("ENOENT: no such file or directory");
    this.mockBag.expects("files").throws(err);
    this.mockBag.expects("exit").once().withExactArgs(err);
    sinon.stub(bag, "command").value(function (base, actions) {
      actions.commands.run.action({ args: ["nonexistent.yml"] });
    });
    const stubRun = sinon.stub(Cmdt.prototype, "run");
    cli.exec();
    assert.isFalse(stubRun.called);
  });

  it("should register interrupt handlers which abort running command and exit", function () {
    const self = this;
    this.mockBag.expects("files").returns(["sometest.yml"]);
    sinon.stub(bag, "command").value(function (base, actions) {
      actions.commands.run.action({ args: ["sometest.yml"] });
    });
    sinon.stub(Cmdt.prototype, "run");
    const stubAbort = sinon.stub(Cmdt.prototype, "abort");
    cli.exec();

    assert.equals(
      self.stubOnce.args.map(function (args) {
        return args[0];
      }),
      ["SIGINT", "SIGTERM"],
    );

    this.mockProcess.expects("exit").once().withExactArgs(130);
    this.mockProcess.expects("exit").once().withExactArgs(143);
    self.stubOnce.args[0][1]();
    self.stubOnce.args[1][1]();
    assert.equals(stubAbort.callCount, 2);
  });

  it("should exit with error and not run tests when timeout is invalid", function () {
    this.mockBag
      .expects("exit")
      .once()
      .withExactArgs(
        sinon.match.has(
          "message",
          "Timeout 'abc' must be a positive number of seconds",
        ),
      );
    this.mockBag.expects("files").never();
    sinon.stub(bag, "command").value(function (base, actions) {
      actions.commands.run.action({ args: ["sometest.yml"], timeout: "abc" });
    });
    const stubRun = sinon.stub(Cmdt.prototype, "run");
    cli.exec();
    assert.isFalse(stubRun.called);
  });
});
