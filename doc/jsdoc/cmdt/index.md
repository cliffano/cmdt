---
title: Cmdt
kind: class
longname: Cmdt
description: class Cmdt
---

# Cmdt

<SourceLink href="/cmdt/doc/jsdoc/source/cmdt-js/#L22" label="cmdt.js:22" />

class Cmdt

---

## Constructor

<Signature code="new Cmdt(opts:: Object): Cmdt" />

Initialise Cmdt.

**Parameters**

- `opts:` (Object) — optional

---

## Instance Methods

<MemberHeading id="init" depth="3" name="init" sig="init(cb:: function)" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/cmdt-js/#L47" sourceLabel="cmdt.js:47" />

Create example cmdt test files in the current directory. Existing files with the same names are not overwritten.

**Parameters**

- `cb:` (function) — standard cb(err, result) callback

<MemberHeading id="run" depth="3" name="run" sig="run(files:: Array, cb:: function)" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/cmdt-js/#L57" sourceLabel="cmdt.js:57" />

Parse .cmdt test files and run all tests.

**Parameters**

- `files:` (Array) — test files to run
- `cb:` (function) — standard cb(err, result) callback

<MemberHeading id="writehtmlreport" depth="3" name="_writeHtmlReport" sig="_writeHtmlReport(duration: Number, cb: function)" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/cmdt-js/#L131" sourceLabel="cmdt.js:131" />

Write the HTML report of this run's test results to the htmlReport file, creating its parent directory when it doesn't exist.

**Parameters**

- `duration` (Number) — run duration in milliseconds
- `cb` (function) — standard cb(err, result) callback

<MemberHeading id="exec" depth="3" name="_exec" sig="_exec(tests:: Array, testDir:: String, cb:: function)" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/cmdt-js/#L158" sourceLabel="cmdt.js:158" />

Execute test command and validate output of each test. Commands will be executed in a sandbox directory. An idempotent test's command is run twice in the same directory.

**Parameters**

- `tests:` (Array) — test settings
- `testDir:` (String) — test execution directory
- `cb:` (function) — standard cb(err, result) callback

<MemberHeading id="abort" depth="3" name="abort" sig="abort()" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/cmdt-js/#L312" sourceLabel="cmdt.js:312" />

Terminate the currently running test command, together with any processes it started. Used when Cmdt itself is interrupted.

<MemberHeading id="testcb" depth="3" name="_testCb" sig="_testCb(test:: Object, cb:: function)" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/cmdt-js/#L339" sourceLabel="cmdt.js:339" />

Create a callback function for processing each test. This callback emits event to reporter depending on the existence of check error(s) .

**Parameters**

- `test:` (Object) — test setting
- `cb:` (function) — standard cb(err, result) callback
