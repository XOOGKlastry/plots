const test = require("node:test"), assert = require("node:assert/strict"), M = require("../docs/micro.js");

test("pigułka: przód wyprzedza tył, start i koniec są dokładne", () => {
  for (const [a0, a1, b0, b1] of [[0, 80, 160, 250], [160, 250, 0, 80], [10, 50, 50, 90]]) {
    const E = M.edges(a0, a1, b0, b1), n = E.length - 1, fwd = b0 > a0;
    assert.deepEqual(E[0], [a0, a1]);
    assert.ok(Math.abs(E[n][0] - b0) < 1e-9 && Math.abs(E[n][1] - b1) < 1e-9);
    assert.ok(Math.max(...E.map(([l, r]) => r - l)) > Math.max(a1 - a0, b1 - b0), "w drodze się rozciąga");
    E.forEach(([l, r], i) => {
      assert.ok(r > l);
      if (i) assert.ok(fwd ? l >= E[i - 1][0] && r >= E[i - 1][1] : l <= E[i - 1][0] && r <= E[i - 1][1], "bez cofania");
    });
  }
});

test("sprężyna dochodzi do celu także przy długiej klatce", () => {
  for (const dt of [.008, .016, .05]) {
    const s = { x: 0, v: 0 };
    for (let t = 0; t < 3; t += dt) M.spring(s, 10, dt, 190, 13);
    assert.ok(Math.abs(s.x - 10) < .05, String(s.x));
  }
});

test("przechył ma granice i znak prędkości", () => {
  assert.equal(M.tiltFor(50), 16); assert.equal(M.tiltFor(-50), -16);
  assert.ok(M.tiltFor(.4) > 0 && M.tiltFor(.4) < 16);
});
