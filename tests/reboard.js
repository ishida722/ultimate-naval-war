const L = require('./lib.js'), assert = require('node:assert/strict');
(async () => {
  const { b, p, errs } = await L.open({ viewport: { width: 844, height: 390 } }, { game: 'world', tank: '10式戦車', kaiju: 'off' });
  try {
    await p.evaluate(() => {
      const check = (v, msg) => { if (!v) throw Error(msg); };
      document.querySelector('#go').click();
      const button = document.querySelector('#modes [data-m=land]');
      button.click();
      const boat = G.get.land;
      check(boat?.lander, 'launch');
      for (const i of [1, 1, 2]) {
        const s = G.get.ops.sites[i];
        boat.pos.set(s.x, 0, s.z + 87);
        boat.yaw = 0;
        G.step(1/30);
        check(G.get.land.tank && button.textContent === '上陸船に戻る', 'land');
        G.get.land.hp = 23;
        if (i === 2) document.querySelector('#modes [data-m=ship]').click();
        button.click();
        for (let j = 0; j < 10; j++) G.step(1/30);
        check(G.get.land === boat && G.get.riding && boat.pos.z > s.z + 100, 'reboard');
      }
      const s = G.get.ops.sites[2];
      boat.pos.set(s.x, 0, s.z + 87);
      boat.yaw = 0;
      G.step(1/30);
      check(G.get.land.hp === 23, 'tank HP');
    });
    await p.screenshot({ path: L.S + '/reboard.png', timeout: 120000 });
    assert.deepEqual(errs, []);
    console.log('reboard OK');
  } finally { await b.close(); }
})();
