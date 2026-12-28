"use strict";
import child from "child_process";
import events from "events";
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

/**
 * Create a fake child process which emits events like a spawned process.
 *
 * @private
 * @return {Object} fake child process
 */
function _fakeProcess() {
  const proc = new events.EventEmitter();
  proc.pid = 12345;
  proc.stdout = new events.EventEmitter();
  proc.stdout.setEncoding = sinon.spy();
  proc.stderr = new events.EventEmitter();
  proc.stderr.setEncoding = sinon.spy();
  proc.stdin = new events.EventEmitter();
  proc.stdin.end = sinon.spy();
  return proc;
}

describe("cmdt - _exec", function () {
  beforeEach(function () {
    this.mockChild = sinon.mock(child);
    this.stubKill = sinon.stub(process, "kill");
    this.clock = sinon.useFakeTimers();
    this.stubTestCb = sinon
      .stub(Cmdt.prototype, "_testCb")
      .callsFake(function (test, cb) {
        return cb;
      });
    this.proc = _fakeProcess();
  });

  afterEach(function () {
    this.mockChild.verify();
    this.clock.restore();
    sinon.restore();
  });

  it("should spawn command in its own process group and collect output when command exits", function (done) {
    const self = this;
    this.mockChild
      .expects("spawn")
      .once()
      .withExactArgs("whoami", {
        cwd: "sometestdir",
        shell: true,
        detached: true,
      })
      .returns(this.proc);

    const cmdt = new Cmdt({ baseDir: "somebasedir" });
    const tests = [{ command: "whoami", file: "file1.yml", exitcode: 111 }];
    cmdt._exec(tests, "sometestdir", function () {
      const data = cmdt._execData["0-file1.yml"];
      assert.equals(data.output, "somestdoutdatasomestderrdata");
      assert.equals(data.stdout, "somestdoutdata");
      assert.equals(data.stderr, "somestderrdata");
      assert.equals(data.exitcode, 0);
      assert.isNull(data.signal);
      assert.isFalse(data.timedout);
      assert.isTrue(self.proc.stdout.setEncoding.calledWith("utf8"));
      assert.isTrue(self.proc.stderr.setEncoding.calledWith("utf8"));
      assert.isUndefined(cmdt._running);
      assert.isFalse(self.stubKill.called);
      // stdin is closed without input when test has no stdin
      assert.isTrue(self.proc.stdin.end.calledOnceWithExactly());
      done();
    });

    assert.equals(cmdt._running, this.proc);
    this.proc.stdout.emit("data", "somestdoutdata");
    this.proc.stderr.emit("data", "somestderrdata");
    this.proc.emit("close", 0, null);
  });

  it("should write stdin to command then close stdin when test has stdin", function (done) {
    const self = this;
    this.mockChild.expects("spawn").once().returns(this.proc);

    const cmdt = new Cmdt({ baseDir: "somebasedir" });
    const tests = [
      { command: "tr a-z A-Z", file: "file1.yml", stdin: "some input\n" },
    ];
    cmdt._exec(tests, "sometestdir", function () {
      assert.isTrue(self.proc.stdin.end.calledOnceWithExactly("some input\n"));
      done();
    });
    this.proc.emit("close", 0, null);
  });

  it("should write stdin as text when test stdin is a number", function (done) {
    const self = this;
    this.mockChild.expects("spawn").once().returns(this.proc);

    const cmdt = new Cmdt({ baseDir: "somebasedir" });
    const tests = [{ command: "cat", file: "file1.yml", stdin: 42 }];
    cmdt._exec(tests, "sometestdir", function () {
      assert.isTrue(self.proc.stdin.end.calledOnceWithExactly("42"));
      done();
    });
    this.proc.emit("close", 0, null);
  });

  it("should ignore stdin write error when command exits without reading its stdin", function (done) {
    this.mockChild.expects("spawn").once().returns(this.proc);

    const cmdt = new Cmdt({ baseDir: "somebasedir" });
    const tests = [{ command: "true", file: "file1.yml", stdin: "unread" }];
    cmdt._exec(tests, "sometestdir", function () {
      assert.equals(cmdt._execData["0-file1.yml"].exitcode, 0);
      done();
    });
    // an unhandled error event would throw here
    this.proc.stdin.emit("error", new Error("write EPIPE"));
    this.proc.emit("close", 0, null);
  });

  it("should run command twice in the same directory when test is idempotent", function (done) {
    const procs = [this.proc, _fakeProcess()];
    this.mockChild
      .expects("spawn")
      .twice()
      .withExactArgs("mkdir -p out", {
        cwd: "sometestdir",
        shell: true,
        detached: true,
      })
      .onFirstCall()
      .returns(procs[0])
      .onSecondCall()
      .returns(procs[1]);

    const cmdt = new Cmdt({ baseDir: "somebasedir" });
    const tests = [
      {
        command: "mkdir -p out",
        file: "file1.yml",
        idempotent: true,
        stdin: "someinput",
      },
    ];
    cmdt._exec(tests, "sometestdir", function () {
      const data = cmdt._execData["0-file1.yml"];
      assert.equals(data.output, "first");
      assert.equals(data.exitcode, 0);
      assert.equals(data.secondRun.output, "second");
      assert.equals(data.secondRun.exitcode, 1);
      assert.isUndefined(data.secondRun.secondRun);
      // stdin is written to each run
      assert.isTrue(procs[0].stdin.end.calledOnceWithExactly("someinput"));
      assert.isTrue(procs[1].stdin.end.calledOnceWithExactly("someinput"));
      done();
    });

    procs[0].stdout.emit("data", "first");
    procs[0].emit("close", 0, null);
    // second run only starts after the first one finishes
    procs[1].stdout.emit("data", "second");
    procs[1].emit("close", 1, null);
  });

  it("should run command once when test is not idempotent", function (done) {
    this.mockChild.expects("spawn").once().returns(this.proc);

    const cmdt = new Cmdt({ baseDir: "somebasedir" });
    const tests = [{ command: "a", file: "file1.yml", idempotent: false }];
    cmdt._exec(tests, "sometestdir", function () {
      assert.isUndefined(cmdt._execData["0-file1.yml"].secondRun);
      done();
    });
    this.proc.emit("close", 0, null);
  });

  it("should record signal when command is terminated by a signal", function (done) {
    this.mockChild.expects("spawn").once().returns(this.proc);

    const cmdt = new Cmdt({ baseDir: "somebasedir" });
    const tests = [{ command: "whoami", file: "file1.yml" }];
    cmdt._exec(tests, "sometestdir", function () {
      assert.isNull(cmdt._execData["0-file1.yml"].exitcode);
      assert.equals(cmdt._execData["0-file1.yml"].signal, "SIGTERM");
      done();
    });
    this.proc.emit("close", null, "SIGTERM");
  });

  it("should kill process group and mark result as timed out when command runs longer than test timeout", function (done) {
    const self = this;
    this.mockChild.expects("spawn").once().returns(this.proc);

    const cmdt = new Cmdt({ baseDir: "somebasedir", timeout: 60 });
    const tests = [{ command: "sleep 30", file: "file1.yml", timeout: 2 }];
    cmdt._exec(tests, "sometestdir", function () {
      const data = cmdt._execData["0-file1.yml"];
      assert.isTrue(data.timedout);
      assert.equals(data.timeout, 2);
      assert.equals(data.signal, "SIGKILL");
      done();
    });

    this.clock.tick(1999);
    assert.isFalse(this.stubKill.called);
    this.clock.tick(1);
    assert.isTrue(self.stubKill.calledOnceWithExactly(-12345, "SIGKILL"));
    this.proc.emit("close", null, "SIGKILL");
  });

  it("should use default timeout when test has no timeout of its own", function (done) {
    this.mockChild.expects("spawn").once().returns(this.proc);

    const cmdt = new Cmdt({ baseDir: "somebasedir", timeout: 0.5 });
    const tests = [{ command: "sleep 30", file: "file1.yml" }];
    cmdt._exec(tests, "sometestdir", function () {
      assert.equals(cmdt._execData["0-file1.yml"].timeout, 0.5);
      done();
    });

    this.clock.tick(500);
    assert.isTrue(this.stubKill.calledOnceWithExactly(-12345, "SIGKILL"));
    this.proc.emit("close", null, "SIGKILL");
  });

  it("should not time out when there is no timeout", function (done) {
    this.mockChild.expects("spawn").once().returns(this.proc);

    const cmdt = new Cmdt({ baseDir: "somebasedir" });
    const tests = [{ command: "sleep 30", file: "file1.yml" }];
    cmdt._exec(tests, "sometestdir", function () {
      assert.isFalse(cmdt._execData["0-file1.yml"].timedout);
      done();
    });

    this.clock.tick(24 * 60 * 60 * 1000);
    assert.isFalse(this.stubKill.called);
    this.proc.emit("close", 0, null);
  });

  it("should cancel timeout when command exits before the timeout", function (done) {
    const self = this;
    this.mockChild.expects("spawn").once().returns(this.proc);

    const cmdt = new Cmdt({ baseDir: "somebasedir" });
    const tests = [{ command: "echo", file: "file1.yml", timeout: 5 }];
    cmdt._exec(tests, "sometestdir", function () {
      self.clock.tick(10000);
      assert.isFalse(self.stubKill.called);
      assert.isFalse(cmdt._execData["0-file1.yml"].timedout);
      done();
    });
    this.proc.emit("close", 0, null);
  });

  it("should finish test only once when spawn fails with error and close", function (done) {
    this.mockChild.expects("spawn").once().returns(this.proc);

    const cmdt = new Cmdt({ baseDir: "somebasedir" });
    const tests = [{ command: "whoami", file: "file1.yml" }];
    const cb = sinon.spy();
    cmdt._exec(tests, "sometestdir", cb);

    this.proc.emit("error", new Error("spawn ENOENT"));
    this.proc.emit("close", -2, null);
    assert.isTrue(cb.calledOnce);
    assert.isUndefined(cmdt._execData["0-file1.yml"].exitcode);
    done();
  });
});

describe("cmdt - _readFiles", function () {
  beforeEach(function () {
    this.mockFs = sinon.mock(fs);
  });

  afterEach(function () {
    this.mockFs.verify();
    sinon.restore();
  });

  it("should return undefined when test has no files expectations", function () {
    const cmdt = new Cmdt({ baseDir: "somebasedir" });
    assert.isUndefined(cmdt._readFiles({ dir: "/somedir" }));
  });

  it("should read file states relative to test directory, and content only when checked", function () {
    this.mockFs
      .expects("statSync")
      .withExactArgs("/somedir/out.txt", { throwIfNoEntry: false })
      .twice()
      .returns({ isDirectory: () => false, mode: 0o100600 });
    this.mockFs
      .expects("readFileSync")
      .once()
      .withExactArgs("/somedir/out.txt", "utf8")
      .returns("hi\n");
    this.mockFs
      .expects("statSync")
      .withExactArgs("/somedir/sub", { throwIfNoEntry: false })
      .returns({ isDirectory: () => true, mode: 0o40755 });
    this.mockFs
      .expects("statSync")
      .withExactArgs("/abs/gone.txt", { throwIfNoEntry: false })
      .returns(undefined);

    const cmdt = new Cmdt({ baseDir: "somebasedir" });
    const states = cmdt._readFiles({
      dir: "/somedir",
      files: [
        { path: "out.txt", content: "^hi" },
        { path: "out.txt", mode: "600" },
        { path: "sub", content: "x" },
        { path: "/abs/gone.txt", exists: false },
      ],
    });
    assert.equals(states, [
      { exists: true, directory: false, mode: "600", content: "hi\n" },
      { exists: true, directory: false, mode: "600" },
      { exists: true, directory: true, mode: "755" },
      { exists: false },
    ]);
  });

  it("should record error when file state can't be read", function () {
    this.mockFs
      .expects("statSync")
      .throws(new Error("EACCES: permission denied"));

    const cmdt = new Cmdt({ baseDir: "somebasedir" });
    const states = cmdt._readFiles({
      dir: "/somedir",
      files: [{ path: "secret/a.txt" }],
    });
    assert.equals(states, [
      { exists: undefined, error: "EACCES: permission denied" },
    ]);
  });
});

describe("cmdt - abort", function () {
  afterEach(function () {
    sinon.restore();
  });

  it("should kill running command's process group when a command is running", function () {
    const stubKill = sinon.stub(process, "kill");
    const cmdt = new Cmdt({ baseDir: "somebasedir" });
    cmdt._running = { pid: 54321 };
    cmdt.abort();
    assert.isTrue(stubKill.calledOnceWithExactly(-54321, "SIGKILL"));
  });

  it("should do nothing when no command is running", function () {
    const stubKill = sinon.stub(process, "kill");
    const cmdt = new Cmdt({ baseDir: "somebasedir" });
    cmdt.abort();
    assert.isFalse(stubKill.called);
  });

  it("should ignore error when process group has already exited", function () {
    sinon.stub(process, "kill").throws(new Error("kill ESRCH"));
    const cmdt = new Cmdt({ baseDir: "somebasedir" });
    cmdt._running = { pid: 54321 };
    cmdt.abort();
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

  it("should add second run errors with prefix when idempotent test's second run fails", function (done) {
    const test = {
      execId: "0-file1.yml",
      file: "file1.yml",
      exitcode: 0,
      output: "^created",
    };
    this.mockReporter
      .expects("emit")
      .once()
      .withArgs("failure", [
        "Second run: Exit code 1 does not match expected 0",
        "Second run: Output: 'already exists' does not match expected regexp '^created'",
      ]);

    const cmdt = new Cmdt();
    cmdt._execData["0-file1.yml"] = {
      exitcode: 0,
      output: "created",
      secondRun: { exitcode: 1, output: "already exists" },
    };
    cmdt._testCb(test, function () {
      assert.equals(cmdt._results[0].status, "failure");
      done();
    })();
  });

  it("should succeed when idempotent test's both runs meet expectations", function (done) {
    const test = { execId: "0-file1.yml", file: "file1.yml", exitcode: 0 };
    this.mockReporter.expects("emit").once().withArgs("success");

    const cmdt = new Cmdt();
    cmdt._execData["0-file1.yml"] = {
      exitcode: 0,
      output: "",
      secondRun: { exitcode: 0, output: "" },
    };
    cmdt._testCb(test, function () {
      assert.equals(cmdt._results[0].status, "success");
      done();
    })();
  });
});
