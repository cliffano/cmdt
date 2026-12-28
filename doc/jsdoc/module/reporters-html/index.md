---
title: reporters/html
kind: module
longname: module:reporters/html
description: HTML reporter, renders test results as a self-contained HTML report.
---

# reporters/html

<SourceLink href="/cmdt/doc/jsdoc/source/reporters/html-js/#L7" label="html.js:7" />

HTML reporter, renders test results as a self-contained HTML report.

---

## Instance Methods

<MemberHeading id="render" depth="3" name="render" sig="render(report: Object): String" />

<MemberMeta sourceHref="/cmdt/doc/jsdoc/source/reporters/html-js/#L250" sourceLabel="html.js:250" />

Render test results as a self-contained HTML report.

**Parameters**

- `report` (Object) — report data
  - `report.results` (Array) — test entries in execution order, each with status ("success" or "failure"), test, result, and errors
  - `report.duration` (Number, optional) — run duration in milliseconds
  - `report.date` (Date, optional) — when the run finished

**Returns**

- `String` — HTML document
