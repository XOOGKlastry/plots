const assert = require("node:assert/strict");
const test = require("node:test");
const m = require("../docs/ortofoto-rocznik.js");
const t = {z:17,col:72373,row:44281,i:150,j:236};
test("uses the current WMTS tile and pixel at Zabrze", () => {
  assert.deepEqual(m.tile({lng:18.78,lat:50.30,z:17}),t);
  const url = new URL(m.wmts(t,true));
  assert.equal(url.searchParams.get("REQUEST"),"GetFeatureInfo");
  assert.equal(url.searchParams.get("LAYER"),"ORTOFOTOMAPA");
  assert.equal(url.searchParams.get("I"),"150");
  assert.equal(url.searchParams.get("J"),"236");
  assert.equal(m.tile({lng:18.78,lat:50.30,z:9}),null);
});
test("only explicit, valid, filled, date-aligned frames are candidates", () => {
  const block=(name,year,date,fill)=>`<h3>warstwa: <b>Ramki</b></h3><table>
  <tr><th>Godło</th><td>${name}</td></tr><tr><th>Rok</th><td>${year}</td></tr>
  <tr><th>Aktualność</th><td>${date}</td></tr><tr><th>Czy wypełniony</th><td>${fill}</td></tr></table>`;
  const html = [block("ABC",2023,"2023-10-24",1),block("ABC",2021,"2021-10-22","TAK"),
    block("ABC",2023,"2023-09-11","TAK"),block("ABC",2025,"2025-02-31","TAK"),
    block("ABC",2024,"2023-01-01","TAK"),block("ABC",2024,"2024-01-01","NIE")].join("\n");
  assert.deepEqual(m.parseYears(html),[2021,2023]);
  assert.deepEqual(m.parseDates(html),["2021-10-22","2023-09-11","2023-10-24"]);
});
test("uses explicit TIME and transparent PNG, not a JPEG blank", () => {
  const q = new URL(m.archive(t,2023)).searchParams;
  assert.equal(q.get("TIME"),"2023-01-01/2023-12-31");
  assert.equal(q.get("TRANSPARENT"),"TRUE");
  assert.equal(q.get("FORMAT"),"image/png");
  const [l,b,r,u] = q.get("BBOX").split(",").map(Number);
  assert.ok(l<r && b<u);
});
test("probable is strictly distinct, never a close tie", () => {
  const scores = (...errors)=>errors.map((error,year)=>({error,year}));
  assert.equal(m.matchStatus(scores(2.71,23,33)),"probable");
  assert.equal(m.matchStatus(scores(2.71,2.71,33)),"ambiguous");
  assert.equal(m.matchStatus(scores(2.71,9.99,33)),"ambiguous");
  assert.equal(m.matchStatus(scores(2.71,23,Infinity)),"ambiguous");
  assert.equal(m.matchStatus(scores(2.01,23,33)),"confirmed");
});

test("gęste archiwum: ograniczona próba obejmuje ostatnich pięć roczników i najstarszy jako kontrolę",()=>{
 assert.deepEqual(m.budgetYears([1996,2003,2009,2012,2015,2018,2019,2021,2022,2023,2024,2025]),[1996,2021,2022,2023,2024,2025]);
 assert.deepEqual(m.budgetYears([2009,2012,2019]),[2009,2012,2019]);
});
