const L = require('./lib.js');
const assert = require('node:assert/strict');

(async () => {
  const { b, p, errs } = await L.open({ viewport: { width: 960, height: 540 } },
    { map: 'island', kaiju: 'off', color: '#994411', guns: 2 });
  try {
    await p.click('#tabs [data-t=ship]');
    await p.click('#pShip [data-v="空飛ぶ戦艦"]');
    await p.fill('#skyName', 'あおぞら');
    await p.fill('#cColor', '#3853aa');
    await p.locator('#cGuns').press('End');
    const saved = await p.evaluate(() => JSON.parse(localStorage.unw));
    assert.equal(saved.sky.name, 'あおぞら');
    assert.equal(saved.sky.color, '#3853aa');
    assert.equal(saved.sky.guns, 5);
    assert.equal(saved.guns, 2);
    assert.equal(saved.color, '#994411');
    await p.click('#go');
    await p.waitForSelector('#rise');
    const result = await p.evaluate(() => {
      const { P, key } = G.get;
      const step = n => { for (let i = 0; i < n; i++) G.step(1 / 30); };
      key.rise = 1;
      step(100);
      key.rise = 0;
      step(20);
      const high = P.pos.y;
      key.up = key.fire = 1;
      step(35);
      key.up = key.fire = 0;
      const hit = G.inShip(P, P.pos);
      const miss = G.inShip(P, P.pos.clone().setY(0));
      return { high, hover: P.pos.y, turrets: P.turrets.length, hit, miss, shots: G.get.shots.some(s => s.own) };
    });
    console.log(result);
    await p.screenshot({ path: L.S + '/skyship.png', timeout: 90000 });
    assert.ok(result.high > 50 && result.hover === result.high && result.hit && !result.miss && result.shots);
    assert.equal(result.turrets, 5);
    assert.equal(await p.evaluate(() => {
      G.get.key.sink = 1;
      for (let i = 0; i < 150; i++) G.step(1 / 30);
      return G.get.P.pos.y;
    }), 0);
    assert.deepEqual(errs, []);
  } finally {
    await b.close();
  }
})();
