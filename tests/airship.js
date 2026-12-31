const L = require('./lib.js');
const assert = require('node:assert/strict');

(async () => {
  const { b, p, errs } = await L.open({ viewport: { width: 960, height: 540 } }, { map: 'island', kaiju: 'off' });
  try {
    await p.locator('#tabs button').getByText('航空機', { exact: true }).click();
    await p.locator('#pHeli button').getByText(process.argv[2] === 'skyboat' ? /空中船 はやて/ : /そらくじら/).click();
    await p.click('#go');
    await p.click('#modes [data-m=air]');
    const result = await p.evaluate(() => {
      const { craft, key } = G.get;
      const step = n => { for (let i = 0; i < n; i++) G.step(1 / 30); };
      const start = craft.pos.y;
      key.rise = 1;
      step(90);
      key.rise = 0;
      step(30);
      const high = craft.pos.y;
      key.sink = 1;
      step(30);
      key.sink = 0;
      step(30);
      const low = craft.pos.y;
      step(30);
      const hover = craft.pos.y;
      key.up = 1;
      const from = craft.pos.clone();
      step(45);
      key.up = 0;
      return { kind: craft.stat.kind, start, high, low, hover, distance: from.distanceTo(craft.pos) };
    });
    console.log(result);
    await p.screenshot({ path: L.S + '/' + result.kind + '.png', timeout: 90000 });
    assert.equal(result.kind, process.argv[2] || 'airship');
    assert.ok(result.high > result.start && result.high > result.low && result.low === result.hover);
    assert.ok(result.distance > 1);
    assert.deepEqual(errs, []);
  } finally {
    await b.close();
  }
})();
