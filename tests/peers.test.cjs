const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const model = require("../docs/gminy-model.js");

const def = { key: "x_test", label: "Test", unit: "%", category: "Ludność", digits: 1 };
const gminy = [
  { k: "1", x_test: 5, x_test_rok: 2023 },
  { k: "2", x_test: 7 },
  { k: "3" },
  { k: "4", _gus: { x_test: { value: 9, year: 2024, history: [{ value: 9, year: 2024 }, { value: 8, year: 2023 }] } } },
];

test("peers dają te same wartości co metric, dla roku i bez roku", () => {
  model.touch();
  for (const year of [null, 2023, 2024]) {
    const want = gminy.map(g => model.metric({ ...g, _selectedYear: year }, def));
    const got = model.peers(gminy, def, year);
    assert.deepEqual(got.map(p => p.value), want.map(p => p.value));
    assert.deepEqual(got.map(p => p.year), want.map(p => p.year));
  }
});

test("peers: szybka ścieżka pliku krajowego i odświeżenie danych pobranych na żywo", () => {
  const ext = () => ({ value: 1, year: 2024, history: [{ value: 1, year: 2024 }] });
  ext.peer = k => k === "3" ? undefined : { value: 1, year: 2024 };
  model.setExternal(ext);
  const list = [{ k: "1" }, { k: "2" }];
  assert.deepEqual(model.peers(list, def, null).map(p => p.value), [1, 1]);
  list[0]._gus = { x_test: { value: 3, year: 2025, history: [{ value: 3, year: 2025 }] } };
  assert.deepEqual(model.peers(list, def, null).map(p => p.value), [3, 1]);
  model.setExternal(null);
});

test("okno gminy ma jeden pasek przewijania: wiersz siatki nie rośnie z listą działów", () => {
  const css = fs.readFileSync(path.join(__dirname, "../docs/design.css"), "utf8");
  assert.match(css, /\.data-shell\{height:100%;display:grid;[^}]*grid-template-rows:minmax\(0,1fr\)/);
});

test("prezentacja: Czym się wyróżnia zostaje w widoku całej Polski", () => {
  const js = fs.readFileSync(path.join(__dirname, "../docs/prezentacja.js"), "utf8");
  const scene = js.slice(js.indexOf("S.wyroznia ="), js.indexOf("S.fakty ="));
  assert.ok(scene.length > 500);
  assert.equal((scene.match(/ease\(camFor\(/g) || []).length, 1);
  assert.match(scene, /ease\(camFor\(bnds\(POLSKA\)/);
});
