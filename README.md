<!-- BEGIN:AVATAR -->
![Avatar](avatar.jpg)
<!-- END:AVATAR -->

<!-- BEGIN:BADGES -->
[![Build Status](https://github.com/cliffano/cmdt/workflows/CI/badge.svg)](https://github.com/cliffano/cmdt/actions?query=workflow%3ACI)
[![Code Scanning Status](https://github.com/cliffano/cmdt/workflows/CodeQL/badge.svg)](https://github.com/cliffano/cmdt/actions?query=workflow%3ACodeQL)
[![Coverage Status](https://coveralls.io/repos/github/cliffano/cmdt/badge.svg?branch=main)](https://coveralls.io/r/cliffano/cmdt?branch=main)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/cliffano/cmdt/badge)](https://scorecard.dev/viewer/?uri=github.com/cliffano/cmdt)
[![Published Version](https://img.shields.io/npm/v/cmdt.svg)](https://www.npmjs.com/package/cmdt)
[![Dependencies Status](https://img.shields.io/badge/dependencies-npmgraph-blue)](https://npmgraph.js.org/?q=cmdt#color=outdated)
[![Security Status](https://snyk.io/test/github/cliffano/cmdt/badge.svg)](https://snyk.io/test/github/cliffano/cmdt)
<!-- END:BADGES -->

# Cmdt

Cmdt is a command-line tool for testing command-line tools.

This is handy for testing a command line execution result by checking its exit code and output. Commands will be executed in a temporary directory `/tmp/cmdt-<millis>-<pid>/<filepath>`, this directory will be removed after all tests are completed unless -d/--debug flag is specified.

## Installation

```bash
npm install -g cmdt
```

## Usage

Run tests on specified test files:

```bash
cmdt run <file1>.yml <file2>.yml
```

Run all test files contained in a directory:

```bash
cmdt run <dir>
```

Debug exit code and output of failing tests, temporary directory will be logged and won't be removed at the end of the execution:

```bash
cmdt run --debug <file>.yml <dir>
```

Show help guide:

```bash
cmdt --help
```

## Test File

Set test command, expected exit code and/or output regular expression in a .yml file:

```yaml
- description: should display user name
  command: whoami
  exitcode: 0
  output: someuser

- command: time
  exitcode: 0
  output: real.+(\r\n?|\n)user.+
  stdout: real.+(\r\n?|\n)user.+

- command: unknowncommand
  exitcode: 1
  stderr: ^some error$
```

Parameters can also be specified, and used in test command:

```yaml
- params:
    first_name: 'Theodore'
    last_name: 'Twombly'
    url: 'http://localhost'

- command: 'echo "Hey {first_name} {last_name}!"'
  exitcode: 0
  output: 'echo "Hey Theodore Twombly!"'

- command: 'wget {url}'
  exitcode: 0
```

Environment variables are available as _env parameter in test commands:

```bash
NAME="Theodore Twombly" cmdt run <file>.yml <dir>
```

```yaml
- command: 'echo "Hello {_env.NAME}!"'
  exitcode: 0
  output: 'echo "Hello Theodore Twombly!"'
```

Test fixtures files and directories can be specified in fixtures array, which will then be copied to test execution directory:

```yaml
# assuming path/to/data_dir/foobar.txt and path/to/another_dir/barfoo.txt exist
- fixtures:
  - path/to/data_dir
  - path/to/another_dir/barfoo.txt

- command: 'file foobar.txt'
  exitcode: 0

- command: 'file barfoo.txt'
  exitcode: 0
```

## Test Fields

| Name | Description | Mandatory |
|------|-------------|-----------|
| `description` | description of the test | No |
| `command` | command line to be executed | Yes |
| `exitcode` | expected exit code | No |
| `output` | stdout + stderr output, regexp matching | No |
| `stdout` | stdout only output, regexp matching | No |
| `stderr` | stderr only output, regexp matching | No |

## Screenshots

![Success with directory arg screenshot](screenshots/success-dir.jpg?raw=true)
![Failure with file arg on debug mode screenshot](screenshots/failure-file-debug.jpg?raw=true)

## Colophon

<!-- BEGIN:DEVELOPERS_GUIDE -->
[Developer's Guide](https://cliffano.github.io/developers-guide-nodejs.html)
<!-- END:DEVELOPERS_GUIDE -->

<!-- BEGIN:BUILD_REPORTS -->
Build reports:

* [Code complexity report](https://cliffano.github.io/cmdt/complexity/plato/index.html)
* [Unit tests report](https://cliffano.github.io/cmdt/test/mocha.txt)
* [Test coverage report](https://cliffano.github.io/cmdt/coverage/c8/index.html)
* [Integration tests report](https://cliffano.github.io/cmdt/test-integration/cmdt.txt)
* [API Documentation](https://cliffano.github.io/cmdt/doc/jsdoc/index.html)

<!-- END:BUILD_REPORTS -->
