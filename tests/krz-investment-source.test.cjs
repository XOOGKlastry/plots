const test = require("node:test");
const assert = require("node:assert/strict");
const krz = require("../docs/krz-investment-source.js");
test("KRZ is a source card, not zero coverage or an enabled map layer", () => {
  assert.equal(krz.source.status, "reuse_pending");
  assert.equal(krz.source.coverage, null);
  const html = krz.cardHtml();
  assert.match(html, /Nie oznacza to braku ofert/);
  assert.match(html, /nie jest ogłoszeniem sprzedaży/);
  assert.match(html, /Wyszukaj grunty/);
  assert.match(html, /Tablica obwieszczeń/);
  assert.doesNotMatch(html, /0 ofert|0 działek|<input|<script/);
  assert.match(html, /rel="noopener noreferrer"/);
});
test("KRZ card is rendered once and retains official source fallback", () => {
  let content = "";
  const target = { querySelector: () => content || null, insertAdjacentHTML: (where, html) => { assert.equal(where, "beforeend"); content += html; } };
  assert.equal(krz.mount(null), false);
  assert.equal(krz.mount(target), true);
  assert.equal(krz.mount(target), false);
  assert.equal((content.match(/class="atlas-invest-source krz-invest-source"/g) || []).length, 1);
  assert.match(content, /https:\/\/prs\.ms\.gov\.pl\/krz/);
});
