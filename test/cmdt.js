"use strict";
import child from "child_process";
import fs from "fs";
import fsx from "fs-extra";
import { mkdirp } from "mkdirp";
import ncp from "ncp";
import referee from "@sinonjs/referee";
import sinon from "sinon";
import Cmdt from "../lib/cmdt.js";
import reporter from "../lib/reporters/console.js";
import test from "../lib/test.js";
const assert = referee.assert;

describe("cmdt - init", function () {
  afterEach(function () {
    sinon.restore();
  });

  it("should delegate to ncp ncp when initialising the project", function (done) {
    sinon.stub(ncp, "ncp").callsFake(function (source, dest, opts, cb) {
      assert.isTrue(source.match(/.+\/examples$/).length === 1);
      assert.equals(dest, ".");
      assert.equals(opts, { clobber: false });
      cb();
    });
    const cmdt = new Cmdt();
    cmdt.init(function () {
      done();
    });
  });
});

describe("cmdt - run", function () {
  beforeEach(function () {
    this.mockFs = sinon.mock(fs);
    this.mockFsx = sinon.mock(fsx);
    this.mockMkdirp = sinon.mock(mkdirp);
    this.mockNcp = sinon.mock(ncp);
    this.mockReporter = sinon.mock(reporter);
    this.mockTest = sinon.mock(test);
    this.mockTimer = sinon.useFakeTimers();
  });

  afterEach(function () {
    this.mockFs.verify();
    this.mockFsx.verify();
    this.mockMkdirp.verify();
    this.mockNcp.verify();
    this.mockReporter.verify();
    this.mockTest.verify();
    this.mockTimer.restore();
    sinon.restore();
  });

  it("should create run directory, test directory with fixtures, emit to reporter, and clean up run directory", function (done) {
    this.mockReporter
      .expects("emit")
      .withArgs("dir", false, "somebasedir/cmdt-0-" + process.pid);
    this.mockReporter.expects("emit").withExactArgs("segment", "x.yml");
    this.mockReporter.expects("emit").withExactArgs("segment", "y.yml");
    this.mockReporter.expects("emit").withExactArgs("end", false);

    this.mockMkdirp
      .expects("sync")
      .withExactArgs("somebasedir/cmdt-0-" + process.pid);
    this.mockMkdirp
      .expects("sync")
      .withExactArgs("somebasedir/cmdt-0-" + process.pid + "/x.yml");
    this.mockMkdirp
      .expects("sync")
      .withExactArgs("somebasedir/cmdt-0-" + process.pid + "/y.yml");

    this.mockTest
      .expects("load")
      .withArgs("x.yml")
      .callsArgWith(
        1,
        null,
        [],
        ["fixturedir1", "fixturedir2", "fixturefile1"],
      );
    this.mockTest
      .expects("load")
      .withArgs("y.yml")
      .callsArgWith(1, null, [], []);

    const mockStatIsDir = {
      isDirectory: function () {
        return true;
      },
    };
    const mockStatIsFile = {
      isDirectory: function () {
        return false;
      },
    };
    this.mockFs
      .expects("lstatSync")
      .withExactArgs("fixturedir1")
      .returns(mockStatIsDir);
    this.mockFs
      .expects("lstatSync")
      .withExactArgs("fixturedir2")
      .returns(mockStatIsDir);
    this.mockFs
      .expects("lstatSync")
      .withExactArgs("fixturefile1")
      .returns(mockStatIsFile);
    this.mockFsx
      .expects("copy")
      .withArgs("fixturedir1", "somebasedir/cmdt-0-" + process.pid + "/x.yml")
      .callsArgWith(2);
    this.mockFsx
      .expects("copy")
      .withArgs("fixturedir2", "somebasedir/cmdt-0-" + process.pid + "/x.yml")
      .callsArgWith(2);
    this.mockFsx
      .expects("copy")
      .withArgs(
        "fixturefile1",
        "somebasedir/cmdt-0-" + process.pid + "/x.yml/fixturefile1",
      )
      .callsArgWith(2);
    this.mockFs
      .expects("rmSync")
      .once()
      .withExactArgs("somebasedir/cmdt-0-" + process.pid, {
        recursive: true,
        force: true,
      });

    const cmdt = new Cmdt({
      baseDir: "somebasedir",
      debug: false,
    });

    cmdt.run(["x.yml", "y.yml"], function (err, result) {
      assert.isNull(err);
      assert.isObject(result.successes);
      assert.isObject(result.failures);
      done();
    });
  });

  it("should pass test loading error to callback", function (done) {
    this.mockReporter
      .expects("emit")
      .withArgs("dir", false, "somebasedir/cmdt-0-" + process.pid);
    this.mockReporter.expects("emit").withExactArgs("segment", "x.yml");
    this.mockReporter.expects("emit").withExactArgs("segment", "y.yml");

    this.mockMkdirp
      .expects("sync")
      .withExactArgs("somebasedir/cmdt-0-" + process.pid);

    this.mockTest
      .expects("load")
      .withArgs("x.yml")
      .callsArgWith(1, null, [], []);
    this.mockMkdirp
      .expects("sync")
      .withExactArgs("somebasedir/cmdt-0-" + process.pid + "/x.yml");
    this.mockTest
      .expects("load")
      .withArgs("y.yml")
      .callsArgWith(1, new Error("some error"));

    this.mockFs
      .expects("rmSync")
      .once()
      .withExactArgs("somebasedir/cmdt-0-" + process.pid, {
        recursive: true,
        force: true,
      });

    const cmdt = new Cmdt({
      baseDir: "somebasedir",
      debug: false,
    });

    cmdt.run(["x.yml", "y.yml"], function (err) {
      assert.equals(err.message, "some error");
      done();
    });
  });

  it("should pass error to callback on fixtures dir copying", function (done) {
    this.mockReporter
      .expects("emit")
      .withArgs("dir", false, "somebasedir/cmdt-0-" + process.pid);
    this.mockReporter.expects("emit").withExactArgs("segment", "x.yml");

    this.mockMkdirp
      .expects("sync")
      .withExactArgs("somebasedir/cmdt-0-" + process.pid);
    this.mockMkdirp
      .expects("sync")
      .withExactArgs("somebasedir/cmdt-0-" + process.pid + "/x.yml");

    this.mockTest
      .expects("load")
      .withArgs("x.yml")
      .callsArgWith(1, null, [], ["fixturedir1", "fixturedir2"]);

    const mockStat = {
      isDirectory: function () {
        return true;
      },
    };
    this.mockFs
      .expects("lstatSync")
      .withExactArgs("fixturedir1")
      .returns(mockStat);
    this.mockFs
      .expects("lstatSync")
      .withExactArgs("fixturedir2")
      .returns(mockStat);
    this.mockFsx
      .expects("copy")
      .withArgs("fixturedir1", "somebasedir/cmdt-0-" + process.pid + "/x.yml")
      .callsArgWith(2);
    this.mockFsx
      .expects("copy")
      .withArgs("fixturedir2", "somebasedir/cmdt-0-" + process.pid + "/x.yml")
      .callsArgWith(2, new Error("some error"));

    this.mockFs
      .expects("rmSync")
      .once()
      .withExactArgs("somebasedir/cmdt-0-" + process.pid, {
        recursive: true,
        force: true,
      });

    const cmdt = new Cmdt({
      baseDir: "somebasedir",
      debug: false,
    });

    cmdt.run(["x.yml", "y.yml"], function (err) {
      assert.equals(err.message, "some error");
      done();
    });
  });

  it("should not clean up run directory when debug is true", function (done) {
    this.mockReporter
      .expects("emit")
      .withArgs("dir", true, "somebasedir/cmdt-0-" + process.pid);
    this.mockReporter.expects("emit").withExactArgs("segment", "x.yml");
    this.mockReporter.expects("emit").withExactArgs("segment", "y.yml");
    this.mockReporter.expects("emit").withExactArgs("end", true);

    this.mockMkdirp
      .expects("sync")
      .withExactArgs("somebasedir/cmdt-0-" + process.pid);
    this.mockMkdirp
      .expects("sync")
      .withExactArgs("somebasedir/cmdt-0-" + process.pid + "/x.yml");
    this.mockMkdirp
      .expects("sync")
      .withExactArgs("somebasedir/cmdt-0-" + process.pid + "/y.yml");

    this.mockTest
      .expects("load")
      .withArgs("x.yml")
      .callsArgWith(1, null, [], []);
    this.mockTest
      .expects("load")
      .withArgs("y.yml")
      .callsArgWith(1, null, [], []);

    const cmdt = new Cmdt({
      baseDir: "somebasedir",
      debug: true,
    });

    cmdt.run(["x.yml", "y.yml"], function (err, result) {
      assert.isNull(err);
      assert.isObject(result.successes);
      assert.isObject(result.failures);
      done();
    });
  });

  function expectRunWithoutTests(self) {
    self.mockReporter
      .expects("emit")
      .withArgs("dir", false, "somebasedir/cmdt-0-" + process.pid);
    self.mockReporter.expects("emit").withExactArgs("segment", "x.yml");
    self.mockReporter.expects("emit").withExactArgs("end", false);
    self.mockMkdirp
      .expects("sync")
      .withExactArgs("somebasedir/cmdt-0-" + process.pid);
    self.mockMkdirp
      .expects("sync")
      .withExactArgs("somebasedir/cmdt-0-" + process.pid + "/x.yml");
    self.mockTest
      .expects("load")
      .withArgs("x.yml")
      .callsArgWith(1, null, [], []);
    self.mockFs
      .expects("rmSync")
      .once()
      .withExactArgs("somebasedir/cmdt-0-" + process.pid, {
        recursive: true,
        force: true,
      });
  }

  it("should write html report to file when html report is specified", function (done) {
    expectRunWithoutTests(this);
    this.mockMkdirp.expects("sync").withExactArgs("some/reports");
    this.mockFs
      .expects("writeFile")
      .once()
      .withArgs(
        "some/reports/cmdt.html",
        sinon.match(/^<!DOCTYPE html>[\s\S]*No tests were run\./),
      )
      .callsArgWith(2, null);

    const cmdt = new Cmdt({
      baseDir: "somebasedir",
      debug: false,
      htmlReport: "some/reports/cmdt.html",
    });

    cmdt.run(["x.yml"], function (err, result) {
      assert.isNull(err);
      assert.isObject(result.successes);
      assert.isObject(result.failures);
      done();
    });
  });

  it("should pass error to callback when html report cannot be written", function (done) {
    expectRunWithoutTests(this);
    this.mockMkdirp.expects("sync").withExactArgs("some/reports");
    this.mockFs
      .expects("writeFile")
      .once()
      .callsArgWith(2, new Error("some write error"));

    const cmdt = new Cmdt({
      baseDir: "somebasedir",
      debug: false,
      htmlReport: "some/reports/cmdt.html",
    });

    cmdt.run(["x.yml"], function (err) {
      assert.equals(err.message, "some write error");
      done();
    });
  });

  it("should pass error to callback when html report directory cannot be created", function (done) {
    expectRunWithoutTests(this);
    this.mockMkdirp
      .expects("sync")
      .withExactArgs("some/reports")
      .throws(new Error("some mkdir error"));

    const cmdt = new Cmdt({
      baseDir: "somebasedir",
      debug: false,
      htmlReport: "some/reports/cmdt.html",
    });

    cmdt.run(["x.yml"], function (err) {
      assert.equals(err.message, "some mkdir error");
      done();
    });
  });
});

describe("cmdt - _exec", function () {
  beforeEach(function () {
    this.mockChild = sinon.mock(child);
  });

  afterEach(function () {
    this.mockChild.verify();
    sinon.restore();
  });

  it("should register exit and stdout+stderr data event listeners", function () {
    const mockExec = {
      on: function (event, cb) {
        assert.equals(event, "exit");
        cb(null, "SIGTERM");
      },
      stdout: {
        on: function (event, cb) {
          assert.equals(event, "data");
          cb("somestdoutdata");
        },
      },
      stderr: {
        on: function (event, cb) {
          assert.equals(event, "data");
          cb("somestderrdata");
        },
      },
    };

    this.mockChild
      .expects("exec")
      .withArgs("whoami", { cwd: "sometestdir", maxBuffer: Infinity })
      .returns(mockExec);

    const cmdt = new Cmdt({
      baseDir: "somebasedir",
      runId: "somerunid",
    });

    const tests = [{ command: "whoami", file: "file1.yml", exitcode: 111 }];
    cmdt._exec(tests, "sometestdir", function () {});
    assert.equals(
      cmdt._execData["0-file1.yml"].output,
      "somestdoutdatasomestderrdata",
    );
    assert.equals(cmdt._execData["0-file1.yml"].stdout, "somestdoutdata");
    assert.equals(cmdt._execData["0-file1.yml"].stderr, "somestderrdata");
    assert.isNull(cmdt._execData["0-file1.yml"].exitcode);
    assert.equals(cmdt._execData["0-file1.yml"].signal, "SIGTERM");
  });
});

describe("cmdt - _testCb", function () {
  beforeEach(function () {
    this.mockReporter = sinon.mock(reporter);
  });

  afterEach(function () {
    this.mockReporter.verify();
    sinon.restore();
  });

  it("should emit success to reporter when there is no error", function (done) {
    this.mockReporter.expects("emit").withExactArgs(
      "success",
      {
        execId: "222-somefile1.yml",
        exitcode: 0,
        file: "somefile1.yml",
        output: "someoutput",
      },
      { exitcode: 0, output: "someoutput" },
    );

    const test = {
      execId: "222-somefile1.yml",
      file: "somefile1.yml",
      exitcode: 0,
      output: "someoutput",
    };

    const cmdt = new Cmdt();
    cmdt._execData["222-somefile1.yml"] = {
      exitcode: 0,
      output: "someoutput",
    };
    cmdt._testCb(test, function () {
      assert.equals(cmdt._results.length, 1);
      assert.equals(cmdt._results[0].status, "success");
      assert.equals(cmdt._results[0].test, test);
      assert.equals(cmdt._results[0].errors, []);
      done();
    })();
  });

  it("should emit failure to reporter when there is an error", function (done) {
    this.mockReporter.expects("emit").withExactArgs(
      "failure",
      ["Output: 'someoutput' does not match expected regexp 'someotheroutput'"],
      {
        execId: "333-somefile2.yml",
        exitcode: 0,
        file: "somefile2.yml",
        output: "someotheroutput",
      },
      { exitcode: 0, output: "someoutput" },
    );

    const test = {
      execId: "333-somefile2.yml",
      file: "somefile2.yml",
      exitcode: 0,
      output: "someotheroutput",
    };

    const cmdt = new Cmdt();
    cmdt._execData["333-somefile2.yml"] = {
      exitcode: 0,
      output: "someoutput",
    };
    cmdt._testCb(test, function () {
      assert.equals(cmdt._results.length, 1);
      assert.equals(cmdt._results[0].status, "failure");
      assert.equals(cmdt._results[0].errors, [
        "Output: 'someoutput' does not match expected regexp 'someotheroutput'",
      ]);
      done();
    })();
  });
});
