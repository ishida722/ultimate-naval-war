const L = require('./lib.js');
const assert = require('node:assert/strict');
(async () => {
  const {b,p,errs} = await L.open({viewport:{width:960,height:540}}, {diff:'normal',plane:process.argv[2] || '空中船 はやて'});
  try {
    p.setDefaultTimeout(90000);
    await p.click('#pGame [data-v=dogfight]');
    await p.click('#go');
    await p.waitForSelector('#hud');
    await p.screenshot({path:L.S+'/dogfight.png'});
    const result = await p.evaluate(() => {
      G.R.render=()=>{};
      G.launch();
      const h=G.get, player=h.craft;
      G.go('ship');
      const start=player.pos.clone();
      h.key.launch=h.key.cargo=1;
      for(let i=0;i<12;i++) G.step(1/30);
      h.key.launch=h.key.cargo=0;
      const bombs=h.shots.filter(s=>s.bomb).length;
      const missiles=h.shots.filter(s=>s.own && s.tg).length;
      const flying=G.get.flying;
      for(const t of [...G.get.airs]) G.hurt(t,10000);
      const win=document.getElementById('endT').textContent;
      G.launch();
      G.hurt(G.get.craft,10000);
      for(let i=0;i<100;i++) G.step(1/30);
      return {name:player.name,bombs,missiles,initial:h.airCount,win,loss:document.getElementById('endT').textContent,flying,height:start.y};
    });
    console.log(result);
    assert.ok(result.height>50 && result.flying && result.initial===2);
    assert.ok(result.bombs>=2 && result.missiles>=2);
    assert.equal(result.win,'勝利');
    assert.equal(result.loss,'敗北');
    assert.deepEqual(errs,[]);
  } finally {await b.close();}
})();
