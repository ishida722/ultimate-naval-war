const L = require('./lib.js');
const assert = require('node:assert/strict');
(async () => {
  const { b, p, errs } = await L.open({ viewport: { width: 1120, height: 640 } },
    { game:'base', map:'open', diff:'normal', kaiju:'off' });
  try {
    p.setDefaultTimeout(90000);
    await p.click('#tabs [data-t=more]');
    await p.click('#pKaiju [data-v=now]');
    await p.click('#pKj [data-v=octo]');
    await p.waitForFunction(() => window.G.get.kj?.octopus);
    await p.screenshot({path:L.S+'/octopus.png'});
    await p.click('#go');
    const stats = await p.evaluate(() => {
      const step = n => { for(let i=0;i<n;i++) G.step(1/30); };
      const { P } = G.get;
      P.hp = P.max = 10000;
      for (let i=0; i<360 && !G.get.kj; i++) step(1);
      const k = G.get.kj;
      step(115);
      const before = k.arms[0].points[9].clone();
      let ink = false;
      for (let i=0; i<280; i++) { step(1); ink ||= k.ink.visible; }
      const moving = before.distanceTo(k.arms[0].points[9]);
      k.pos.set(P.pos.x,26,P.pos.z-61);
      k.yaw = Math.PI;
      k.cd = 0;
      step(46);
      const slam = k.slammed;
      const finite = k.arms.every(a=>a.points.every(pt=>Number.isFinite(pt.length())));
      G.hurt(k, 100000, true);
      step(200);
      return { arms:k.arms.length, moving, ink, slam, finite, gone:!G.get.kj };
    });
    console.log(stats);
    assert.ok(stats.arms===8 && stats.moving>0 && stats.ink && stats.slam && stats.finite && stats.gone);
    assert.deepEqual(errs,[]);
  } finally { await b.close(); }
})();
