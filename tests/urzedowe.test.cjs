const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), vm = require("node:vm");
const rd = f => fs.readFileSync("docs/" + f, "utf8");
const c = { window: {}, URLSearchParams, AbortSignal, Date, Math, console }; vm.runInNewContext(rd("urzedowe.js"), c);
const XW = {}, L = c.window.URZEDOWE.warstwy({ legendRow: q => q.map(r => r[1]).join(" "), note: t => t, link: (a, b) => b, esc: String, map: {}, fmt: v => String(v), wybor: () => "", XW });

test("Każda warstwa urzędowa ma opis, legendę ze źródłem i miejsce w panelu", () => {
  const grupy = rd("layer-regroup.js"), op = rd("opowiesci-miejsca.js"), ikony = rd("icons/phosphor.svg") + rd("icons/phosphor-duo.svg");
  assert.equal(new Set(L.map(q => q.id)).size, L.length);
  for (const q of L) {
    assert.ok(q.label && q.desc && q.kw && q.attr, q.id); assert.match(q.legend(), /[Źź]ród/, q.id + ": legenda bez źródła");
    assert.ok(grupy.includes(`"x-${q.id}"`), q.id + ": brak w grupach panelu"); assert.ok(op.includes(`"x-${q.id}":`), q.id + ": brak opowieści");
    assert.ok(ikony.includes(`id="${q.icon[0]}"`), q.id + ": brak ikony " + q.icon[0]);
    assert.ok(q.tiles ? /^https:\/\//.test(q.tiles()) : typeof q.fetch === "function", q.id); assert.ok(!q.pytaj || q.src, q.id + ": karta bez źródła");
    for (const s of q.layers("s")) assert.ok(s.id.startsWith("x-" + q.id), s.id);
  }
});

test("Adresy usług nie zawierają nazw naszych tabel ani słowa o działkach w opisach", () => {
  for (const q of L) assert.doesNotMatch(q.label + q.desc + q.legend(), /dział[ek]|gisss|bazamocy/i, q.id);
});

test("Karty z danymi IMGW podają godzinę pomiaru i progi", () => {
  const k = id => L.find(q => q.id === id).card;
  const r = k("rzeki-teraz")({ n: "Płock", r: "Wisła", s: 260, o: 210, a: 250, k: "a", kt: "15:20" }); assert.equal(r.title, "Wisła, Płock"); assert.match(r.body, /ponad stanem alarmowym/); assert.match(r.body, /15:20/);
  const p = k("pogoda-teraz")({ n: "Hel", t: -3.2, w: 12, wk: 270, kt: "8:10" }); assert.match(p.body, /-3.2°C/); assert.match(p.body, /zachodni 12 m\/s/);
  assert.equal(k("ostrzezenia")({ T: "[]" }), null);
});
