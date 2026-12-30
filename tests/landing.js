const L = require('./lib.js');
const assert = require('node:assert/strict');
(async () => {
  const ship = process.argv[2] || '乗り物工房';
  const { b, p, errs } = await L.open({ viewport: { width: 960, height: 540 } },
    { game: 'base', ship, map: 'island', diff: 'easy', kaiju: 'off' });
  try {
    p.setDefaultTimeout(90000);
    await p.click('#go');
    await p.waitForSelector('#rise');
    const result = await p.evaluate(() => {
      const { P, key, base } = G.get;
      function step(n) { for (let i = 0; i < n; i++) G.step(1/30); }
      P.pos.set(0, 75, base.o.position.z + 130);
      P.hp = P.max = 10000;
      key.sink = 1;
      step(1);
      key.sink = 0;
      step(15);
      key.rise = 1;
      step(1);
      key.rise = 0;
      const cancelled = !P.landing;
      key.sink = 1;
      step(1);
      key.sink = 0;
      step(330);
      const pos = P.pos.clone();
      step(30);
      return { cancelled, down: P.landing, stable: pos.equals(P.pos),
        offset: P.pos.clone().sub(base.pad).toArray(), state: G.get.state };
    });
    console.log(result);
    assert.ok(result.cancelled && result.stable && result.down === 'down' && result.state === 'play');
    assert.ok(Math.abs(result.offset[0])+Math.abs(result.offset[2]) < 0.02);
    assert.ok(Math.abs(result.offset[1] - (ship === '乗り物工房' ? 1.2 : 2.9)) < 0.01);
    await p.waitForFunction(() => document.getElementById('rise').textContent === '離陸');
    if (ship === '乗り物工房') await p.screenshot({ path: L.S + '/landing.png' });
    const height = await p.evaluate(() => {
      const { P, key } = G.get;
      key.rise = 1;
      G.step(1/30);
      key.rise = 0;
      for (let i = 0; i < 45; i++) G.step(1/30);
      return P.pos.y;
    });
    assert.ok(height >= 24);
    assert.deepEqual(errs, []);
  } finally { await b.close(); }
})();
