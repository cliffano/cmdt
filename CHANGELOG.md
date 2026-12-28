# Changelog
All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Unreleased
### Added
- Add test timeout, via `timeout` test field and `run --timeout <seconds>` default option
- Add timeout example
- Add `stdin` test field, written to the command's stdin
- Add stdin example
- Add `files` test field, checking the existence, content, and mode of files after the command runs
- Add files example
- Add `idempotent` test field, running the command a second time which must also meet the test's expectations
- Add idempotent example

### Changed
- Run each test command in its own process group, so that a timed out command is terminated together with any processes it started
- Terminate the running test command when cmdt is interrupted with SIGINT or SIGTERM
- Upgrade Suntory to 1.16.0

### Fixed
- Fix command reading from stdin waiting forever, stdin is now closed after the test's stdin is written

## 3.0.0 - 2026-12-20
### Added
- Add Suntory as build Makefile
- Add AGENTS.md with Node.js project conventions
- Add fast-check property-based tests for checker
- Add streams, params, fixtures, and sequence examples
- Add support for .yaml test files
- Add HTML reporter, enabled via `run --html-report <file>` option

### Changed
- Change module type to ESM
- Replace test framework from buster-node to Mocha + Sinon + @sinonjs/referee + esmock
- Replace lint type from jshint to eslint, add Prettier style checking
- Replace coverage from buster-istanbul to c8
- Replace doc type from dox-foundation to jsdoc
- Replace Travis CI with GH Actions (CI, CodeQL, publish, release-major/minor/patch, upgrade-deps)
- Upgrade jazz, mkdirp, rimraf, yaml-js to latest majors
- Upgrade bagofcli to 3.x, read the `run` command's positional file/dir args via `args.args` instead of the old variadic-arguments convention
- Replace rimraf with fs.rmSync
- Set min node engine to >= 22.0.0
- Replace jazz with built-in parameter substitution, unknown placeholders are now left untouched instead of being replaced with blank
- Cap run exit code at 255
- Change init to not overwrite existing files

### Fixed
- Fix shell braces syntax in commands being mangled or crashing the run
- Fix invalid expected regexp crashing the run, it's now reported as a test failure
- Fix process terminated by a signal being reported as exit code 0
- Fix debug output not displaying exit code when expected exit code is 0
- Fix invalid test file or missing test path crashing the run
- Fix run directory not being removed when the run fails
- Fix command output being limited to 1 MB

## 1.0.1 - 2025-08-09
### Changed
- Set min node engine to >= 20.0.0

## 1.0.0 - 2016-08-09
### Changed
- Set min node engine to >= 4.0.0

## 0.1.4 - 2015-06-21
### Added
- Add build reports to readme

## 0.1.3 - 2014-11-10
### Added
- Add fixture file support

## 0.1.2 - 2014-11-10
### Fixed
- Fix undefined message on error logging

## 0.1.1 - 2014-03-22
### Fixed
- Fix fixtures directories should be copied once per test file
- Fix test result checking, test execution data is now stored per file per command

## 0.1.0 - 2014-03-18
### Added
- Add parameter support for test commands
- Add test execution directory to debug info
- Add stdout and stderr test fields
- Add environment variables to test commands parameters
- Add test fixtures support

### Changed
- Change min node engine to >= 0.10.0

### Fixed
- Cmdt no longer breaks when YAML file is empty
- Fix test command execution error propagation
- Fix failure debug should show up before summary

## 0.0.5 - 2013-10-15
### Fixed
- Fix sample test file on README.

## 0.0.4 - 2013-10-15
### Added
- Add init command

### Changed
- Change test file format to YAML
- Use the number of test failures as cmdt exit code

### Fixed
- Command execution error no longer results in cmdt error
- Log temporary directory on debug

## 0.0.3 - 2013-10-15
### Added
- Sandbox test executions to a temporary directory
- Add description field

## 0.0.2 - 2013-10-14
### Fixed
- Fix undefined command due to incorrect command field

## 0.0.1 - 2013-10-14
### Added
- Initial version
