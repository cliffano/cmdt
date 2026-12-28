---
title: Home
kind: index
description: Cmdt is a command-line tool for testing command-line tools.
---

![Avatar](/cmdt/doc/jsdoc/_assets/avatar.674f2041.jpg)

[![Build Status](https://github.com/cliffano/cmdt/workflows/CI/badge.svg)](https://github.com/cliffano/cmdt/actions?query=workflow%3ACI) [![Code Scanning Status](https://github.com/cliffano/cmdt/workflows/CodeQL/badge.svg)](https://github.com/cliffano/cmdt/actions?query=workflow%3ACodeQL) [![Coverage Status](https://coveralls.io/repos/github/cliffano/cmdt/badge.svg?branch=main)](https://coveralls.io/r/cliffano/cmdt?branch=main) [![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/cliffano/cmdt/badge)](https://scorecard.dev/viewer/?uri=github.com/cliffano/cmdt) [![Published Version](https://img.shields.io/npm/v/cmdt.svg)](https://www.npmjs.com/package/cmdt) [![Dependencies Status](https://img.shields.io/badge/dependencies-npmgraph-blue)](https://npmgraph.js.org/?q=cmdt#color=outdated) [![Security Status](https://snyk.io/test/github/cliffano/cmdt/badge.svg)](https://snyk.io/test/github/cliffano/cmdt)

# Cmdt

Cmdt is a command-line tool for testing command-line tools.

Write test files in YAML, each listing commands with their expected exit code and output. Cmdt runs each command and checks the result. Commands run in a temporary directory, `/tmp/cmdt-<millis>-<pid>/<filepath>`, which is removed after all tests are completed unless the `-d/--debug` flag is specified.

## Installation

```bash
npm install -g cmdt
```

## Usage

Create example test files in the current directory, to get started:

```bash
cmdt init
```

This copies the [examples](examples) into the current directory. Existing files with the same names are not overwritten. All examples pass, apart from `failure.yml`, which fails on purpose to show what a failure looks like.

Run tests on specified test files:

```bash
cmdt run <file1>.yml <file2>.yaml
```

Run all test files contained in a directory, including its subdirectories. Only files ending in `.yml` or `.yaml` are run:

```bash
cmdt run <dir>
```

Display the exit code and output of failing tests. The temporary directory will be logged and won't be removed at the end of the execution:

```bash
cmdt run --debug <file>.yml <dir>
```

Run commands in a different base directory instead of the operating system's temporary directory:

```bash
cmdt run --base-dir <base_dir> <file>.yml
```

Fail any test which runs longer than a timeout, in seconds. A test's own `timeout` field takes precedence over this default:

```bash
cmdt run --timeout 30 <file>.yml <dir>
```

Write an HTML report of the test results, in addition to the console output. The report is a single self-contained file, and its parent directory is created when it doesn't exist:

```bash
cmdt run --html-report <report_file>.html <file>.yml <dir>
```

The report shows a summary of the run, and each test grouped by test file, with its command, expected and actual exit code and output, and the errors of failed tests. Failed tests are expanded, passed tests are collapsed.

Show help guide:

```bash
cmdt --help
```

The exit code of `cmdt run` is the number of failed tests, capped at 255, so `0` means that all tests passed. If a test file can't be loaded, for example because it is not valid YAML or a test has no `command`, Cmdt displays the error and exits with code `1`.

## Test File

A test file is a YAML list of tests. Each test has a command, and optionally the exit code and output that it is expected to produce:

```yaml
- description: should display user name
  command: whoami
  exitcode: 0

- description: should write greeting to stdout only
  command: echo "Hello"
  exitcode: 0
  stdout: ^Hello
  stderr: ^$

- description: should fail on unknown command
  command: unknowncommand
  exitcode: 127
  stderr: not found
```

### Test Fields

| Name          | Description                                                                                                      | Mandatory |
| ------------- | ---------------------------------------------------------------------------------------------------------------- | --------- |
| `description` | description of the test, displayed when the test fails                                                           | No        |
| `command`     | command line to be executed                                                                                      | Yes       |
| `exitcode`    | expected exit code                                                                                               | No        |
| `output`      | stdout + stderr output, regexp matching                                                                          | No        |
| `stdout`      | stdout only output, regexp matching                                                                              | No        |
| `stderr`      | stderr only output, regexp matching                                                                              | No        |
| `files`       | list of file checks, run after the command, see [Files](#files)                                                  | No        |
| `idempotent`  | if `true`, run the command a second time, which must also meet the expectations, see [Idempotence](#idempotence) | No        |
| `stdin`       | text written to the command's stdin, which is then closed                                                        | No        |
| `timeout`     | maximum duration in seconds, e.g. `10` or `0.5`, the test fails when the command runs longer                     | No        |

A field which is not specified is not checked.

### Output Matching

`output`, `stdout`, and `stderr` are JavaScript regular expressions, matched anywhere in the output unless anchored with `^` and `$`.

Output is not trimmed, so commands such as `echo` leave a trailing newline. Either leave out the `$`, or match the newline explicitly:

```yaml
- command: echo hello
  stdout: ^hello\n$
```

An invalid regular expression is reported as a test failure.

### Stdin

Input can be written to the command's stdin. Use a YAML block scalar for multiple lines:

```yaml
- command: tr a-z A-Z
  stdin: hello
  output: ^HELLO$

- command: wc -l
  stdin: |
    line one
    line two
  output: ^\s*2\s*$
```

### Parameters

Parameters can be specified, and used in test commands as `{name}`:

```yaml
- params:
    first_name: Theodore
    last_name: Twombly
    url: http://localhost

- command: echo "Hey {first_name} {last_name}!"
  exitcode: 0
  output: ^Hey Theodore Twombly!

- command: curl {url}
  exitcode: 0
```

Environment variables are available as the `_env` parameter:

```bash
NAME="Theodore Twombly" cmdt run <file>.yml
```

```yaml
- command: echo "Hello {_env.NAME}!"
  exitcode: 0
  output: ^Hello Theodore Twombly!
```

Parameter substitution rules:

- Only `command` is substituted. `output`, `stdout`, and `stderr` are used as they are.
- Nested values can be used with dots, for example `{_env.NAME}` or `{server.port}`.
- A placeholder is replaced only when there is a parameter with that name, whose value is a string, number, or boolean. Anything else is left as it is, so shell syntax such as `awk '{print $1}'` works. An unset environment variable such as `{_env.UNSET}` is left as it is, rather than replaced with a blank.
- A shell variable written as `${name}` is substituted if there is also a parameter called `name`. Use `$name` in the command to refer to the shell variable instead.

### Files

Files and directories can be checked after the command runs, to test a command's side effects:

```yaml
- command: echo "secret" > token.txt; chmod 600 token.txt; rm -f scratch.tmp
  files:
    - path: token.txt
      content: ^secret\n$
      mode: "0600"
    - path: scratch.tmp
      exists: false
```

| Name      | Description                                                                   | Mandatory |
| --------- | ----------------------------------------------------------------------------- | --------- |
| `path`    | file or directory path, relative to the test execution directory, or absolute | Yes       |
| `exists`  | whether the path is expected to exist, default: `true`                        | No        |
| `content` | file content, regexp matching, like `output`                                  | No        |
| `mode`    | permissions as a quoted octal string, e.g. `"0644"` or `"755"`                | No        |

`mode` must be quoted, because YAML reads an unquoted `0644` as the decimal number 420. `content` and `mode` can't be used with `exists: false`.

### Idempotence

Commands such as `init`, `install`, or `migrate` should be safe to run again. An idempotent test runs its command twice, in the same directory, and the second run must also meet all of the test's expectations, including its file checks:

```yaml
- command: mkdir -p build/output
  idempotent: true
  exitcode: 0
  files:
    - path: build/output
```

The output of the two runs doesn't have to be identical, only to match the expectations, so a command can report "created" first and "already exists" on the second run. Errors from the second run are prefixed with `Second run:`, and the HTML report shows the second run's exit code and output.

### Fixtures

Fixture files and directories can be specified in a `fixtures` list. They will then be copied to the test execution directory before the tests run:

```yaml
# assuming path/to/data_dir/foobar.txt and path/to/another_dir/barfoo.txt exist
- fixtures:
    - path/to/data_dir
    - path/to/another_dir/barfoo.txt

- command: file foobar.txt
  exitcode: 0

- command: file barfoo.txt
  exitcode: 0
```

Fixture paths are relative to the directory where Cmdt is run, not to the test file. A directory fixture copies the directory's contents, while a file fixture copies the file itself.

### Execution

- There is no timeout unless one is set, either with the `timeout` field or the `--timeout` option. A command which never exits otherwise keeps the run waiting.
- A command's stdin is always closed after the test's `stdin` text, if any, is written. A command which reads from stdin gets end of input rather than waiting for input that never comes. Like `output`, `stdin` is not parameter-substituted.
- A command which times out is terminated together with any processes it started, and its test fails with a `Timed out after <timeout> seconds` error, whatever its other expectations. Its output up to that point is still checked.
- Tests in a file run in order and share one execution directory, so a test can use files created by an earlier test. Each test file has its own directory.
- Commands are run by `/bin/sh`. On Debian and Ubuntu, this is `dash` rather than `bash`, so bash-only features such as the `time` keyword are not available. Use `bash -c '...'` when a test needs bash.

## Examples

| Example                                     | Shows                                                                  |
| ------------------------------------------- | ---------------------------------------------------------------------- |
| [success-nix.yml](examples/success-nix.yml) | exit code and output checks                                            |
| [failure.yml](examples/failure.yml)         | what a failing test looks like                                         |
| [streams.yml](examples/streams.yml)         | checking stdout and stderr separately, and trailing newlines           |
| [params.yml](examples/params.yml)           | parameters and environment variables                                   |
| [fixtures.yml](examples/fixtures.yml)       | copying fixture files and directories                                  |
| [sequence.yml](examples/sequence.yml)       | tests sharing a directory, in order                                    |
| [timeout.yml](examples/timeout.yml)         | test timeouts                                                          |
| [stdin.yml](examples/stdin.yml)             | writing to a command's stdin, including multi-line input               |
| [files.yml](examples/files.yml)             | checking files created, changed, or removed by a command               |
| [idempotent.yml](examples/idempotent.yml)   | checking that a command can be safely repeated                         |
| [html-report.sh](examples/html-report.sh)   | running tests with an HTML report, `bash html-report.sh [report_file]` |

## Screenshots

![Success with directory arg screenshot](screenshots/success-dir.jpg?raw=true) ![Failure with file arg on debug mode screenshot](screenshots/failure-file-debug.jpg?raw=true)

## Colophon

[Developer's Guide](https://cliffano.github.io/developers-guide-nodejs.html)

Build reports:

- [Code complexity report](https://cliffano.github.io/cmdt/complexity/eslint.txt)
- [Unit tests report](https://cliffano.github.io/cmdt/test/mocha.txt)
- [Test coverage report](https://cliffano.github.io/cmdt/coverage/c8/index.html)
- [Integration tests report](https://cliffano.github.io/cmdt/test-integration/cmdt.txt)
- [API Documentation](https://cliffano.github.io/cmdt/doc/jsdoc/index.html)
