---
title: Globals
kind: global
longname: Globals
---

# Globals

---

## Functions

<MemberHeading id="checkexitcode" depth="3" name="_checkExitCode" sig="_checkExitCode(result:: Object, test:: Object): Object" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/checker-js/#L31" sourceLabel="checker.js:31" />

Check result exit code against expectated exit code.

**Parameters**

- `result:` (Object) — command execution result
- `test:` (Object) — test expectation

**Returns**

- `Object` — error if actual exit code doesn't equal expected exit code

<MemberHeading id="checkoutput" depth="3" name="_checkOutput" sig="_checkOutput(result:: Object, test:: Object): Object" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/checker-js/#L71" sourceLabel="checker.js:71" />

Check result output against expectated output.

**Parameters**

- `result:` (Object) — command execution result
- `test:` (Object) — test expectation

**Returns**

- `Object` — error if actual output doesn't match expected regexp pattern

<MemberHeading id="checkstdout" depth="3" name="_checkStdout" sig="_checkStdout(result:: Object, test:: Object): Object" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/checker-js/#L82" sourceLabel="checker.js:82" />

Check result stdout against expectated stdout.

**Parameters**

- `result:` (Object) — command execution result
- `test:` (Object) — test expectation

**Returns**

- `Object` — error if actual stdout doesn't match expected regexp pattern

<MemberHeading id="checkstderr" depth="3" name="_checkStderr" sig="_checkStderr(result:: Object, test:: Object): Object" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/checker-js/#L93" sourceLabel="checker.js:93" />

Check result stderr against expectated stderr.

**Parameters**

- `result:` (Object) — command execution result
- `test:` (Object) — test expectation

**Returns**

- `Object` — error if actual stderr doesn't match expected regexp pattern

<MemberHeading id="check" depth="3" name="check" sig="check(result:: Object, test:: Object): Array" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/checker-js/#L230" sourceLabel="checker.js:230" />

Check command execution result with test expectation against a set of check functions.

**Parameters**

- `result:` (Object) — command execution result
- `test:` (Object) — test expectation

**Returns**

- `Array` — check errors

<MemberHeading id="exec" depth="3" name="exec" sig="exec()" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/cli-js/#L68" sourceLabel="cli.js:68" />

Execute Cmdt CLI.

<MemberHeading id="segment" depth="3" name="_segment" sig="_segment(file:: String)" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/reporters/console-js/#L13" sourceLabel="console.js:13" />

Segment event handler, log a new line and test file name.

**Parameters**

- `file:` (String) — test file name

<MemberHeading id="success" depth="3" name="_success" sig="_success(test:: Object, result:: Object)" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/reporters/console-js/#L24" sourceLabel="console.js:24" />

Success event handler, displays a green dot and register success.

**Parameters**

- `test:` (Object) — test expectation (exitcode, output)
- `result:` (Object) — command execution result (exitcode, output)

<MemberHeading id="failure" depth="3" name="_failure" sig="_failure(errors:: Array, test:: Object, result:: Object)" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/reporters/console-js/#L36" sourceLabel="console.js:36" />

Failure event handler, displays a red dot and register failure.

**Parameters**

- `errors:` (Array) — check errors
- `test:` (Object) — test expectation (exitcode, output)
- `result:` (Object) — command execution result (exitcode, output)

<MemberHeading id="end" depth="3" name="_end" sig="_end(debug:: Boolean)" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/reporters/console-js/#L46" sourceLabel="console.js:46" />

End event handler, displays test summary and optional debug message.

**Parameters**

- `debug:` (Boolean) — if true, displays result output and exit code

<MemberHeading id="dir" depth="3" name="_dir" sig="_dir(debug:: Boolean, dir:: String)" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/reporters/console-js/#L99" sourceLabel="console.js:99" />

Dir event handler, displays directory on debug

**Parameters**

- `debug:` (Boolean) — if true, displays result output and exit code
- `dir:` (String) — directory name to display

<MemberHeading id="parsetimeout" depth="3" name="parseTimeout" sig="parseTimeout(value: Number | String): Number" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/test-js/#L38" sourceLabel="test.js:38" />

Parse a timeout value in seconds.

**Parameters**

- `value` (Number | String) — timeout in seconds, e.g. 5, 0.5, or "5"

**Returns**

- `Number` — timeout in seconds, or undefined when the value is not a positive finite number

<MemberHeading id="load" depth="3" name="load" sig="load(file: String, cb: function)" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/test-js/#L97" sourceLabel="test.js:97" />

Load a test YAML file.

**Parameters**

- `file` (String) — test file
- `cb` (function) — standard cb(err, result) callback
