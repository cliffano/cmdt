#!/usr/bin/env bash
# Run the passing example test files and write an HTML report of the results.
#
# Usage: bash html-report.sh [report_file]
# The report file defaults to ../stage/test-examples/cmdt-report.html,
# its parent directory is created when it doesn't exist.
set -o errexit
set -o nounset

report_file="${1:-../stage/test-examples/cmdt-report.html}"

cmdt run \
  --html-report "${report_file}" \
  success-nix.yml streams.yml params.yml fixtures.yml sequence.yml timeout.yml stdin.yml files.yml idempotent.yml

echo "HTML report written to ${report_file}"
