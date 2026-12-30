"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const pilot = require("../docs/syndyk-investment-source.js");
test("pilot links only; no fabricated coverage or availability", () => {
  const html = pilot.cardHtml(new Date("2026-12-30T12:00:00Z"));
  assert.equal(pilot.source.status, "notice_only");
  assert.equal(pilot.source.coverage, null);
  assert.match(html, /niezależne od KRZ/);
  assert.match(html, /Nie potwierdzono bieżącej dostępności/);
  assert.match(html, /25\.01\.2027/);
  assert.ok(html.includes(pilot.source.notice));
  assert.ok(html.includes(pilot.source.notices));
  assert.equal((html.match(/rel="noopener noreferrer"/g)||[]).length,2);
  assert.doesNotMatch(html, /<iframe|data-lat|data-lon|<script/);
});
test("deadline elapsed state and idempotent card mounting", () => {
  const html = pilot.cardHtml(new Date("2027-01-25T14:00:00Z"));
  assert.match(html, /Termin wskazany w ogłoszeniu upłynął/);
  const target = { html: "", querySelector: function() { return this.html ? {} : null; }, insertAdjacentHTML: function(pos, html) { assert.equal(pos,"beforeend"); this.html += html; } };
  assert.equal(pilot.mount(target),true);
  assert.equal(pilot.mount(target),false);
  assert.equal(pilot.mount(null),false);
});
