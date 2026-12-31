const L = require('./lib.js');
const assert = require('node:assert/strict');
(async () => {
  const {b,p,errs} = await L.open({viewport:{width:960,height:540}}, {diff:'normal',tank:'10式戦車'});
  try {
    p.setDefaultTimeout(90000);
    await p.click('#pGame [data-v=armor]');
    await p.click('#go');
    await p.waitForSelector('#hud');
    await p.screenshot({path:L.S+'/armor.png'});
    const result = await p.evaluate(() => {
      G.R.render=()=>{};
      G.launch();
      const h=G.get, player=h.land;
      G.go('air');
      const start=player.pos.clone();
      h.key.up=1;
      for(let i=0;i<40;i++) G.step(1/30);
      h.key.up=0;
      const distance=start.distanceTo(player.pos);
      const riding=G.get.riding;
      h.key.fire=1;
      for(let i=0;i<1800 && !G.get.tEnd;i++) {
        const e=G.get.tanks[0];
        if (!e) break;
        const q=e.pos.clone().sub(player.pos);
        G.look=Math.atan2(-q.x,-q.z);
        G.pit=-0.01;
        G.camera(1/30,0);
        G.setLock();
        G.step(1/30);
      }
      h.key.fire=0;
      const count=G.get.tanks.length;
      for(const t of [...G.get.tanks]) G.hurt(t,10000);
      const win=document.getElementById('endT').textContent;
      G.launch();
      G.hurt(G.get.land,10000);
      return {count,initial:h.tankCount,win,loss:document.getElementById('endT').textContent,riding,distance};
    });
    console.log(result);
    assert.ok(result.distance>2 && result.riding && result.initial===3 && result.count<3);
    assert.equal(result.win,'勝利');
    assert.equal(result.loss,'敗北');
    assert.deepEqual(errs,[]);
  } finally {await b.close();}
})();
