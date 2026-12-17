"use strict";
import _ from "lodash";
import async from "async";
import fs from "fs";
import jazz from "jazz";
import yamljs from "yaml-js";

/**
 * Load a test YAML file.
 *
 * @param {String} file: test file
 * @param {Function} cb: standard cb(err, result) callback
 */
function load(file, cb) {
  let params = { _env: process.env };
  let fixtures = [];
  const tests = [];

  const data = yamljs.load(fs.readFileSync(file).toString()) || [];
  data.forEach(function (item) {
    if (item.params) {
      params = _.extend(params, item.params);
    } else if (item.fixtures) {
      fixtures = fixtures.concat(item.fixtures);
    } else {
      tests.push(item);
    }
  });

  function iter(test, cb) {
    test.file = file;

    jazz.compile(test.command).process(params, function (data) {
      test.command = data;
      cb();
    });
  }

  async.each(tests, iter, function (err) {
    cb(err, tests, fixtures);
  });
}

const exports = {
  load: load,
};

export { exports as default };
