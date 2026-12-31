const L = require('./lib.js'), assert = require('node:assert/strict');
(async () => {
  const {b,p,errs} = await L.open({viewport:{width:900,height:480}}, {game:'base',kaiju:'off'});
  try {
    await p.evaluate(() => {
      document.querySelector('#tabs [data-t=ship]').click();
      document.querySelector('#pMod [data-v="空飛ぶ戦艦空母 てんらい"]').click();
      document.querySelector('#go').click();
      const {P,key,wings} = G.get;
      key.rise = key.fire = key.cargo = 1;
      for(let i=0;i<65;i++) G.step(1/30);
      key.rise = key.fire = key.cargo = 0;
      if(P.pos.y<5 || !wings.some(w=>w.hb===P) || P.turrets.length!==4 || !G.get.shots.some(s=>s.own))
        throw Error([P.pos.y,wings.length,P.turrets.length,G.get.shots.length].join('/'));
      G.camera(1/30,1);
    });
    await p.screenshot({path:L.S+'/tenrai.png',timeout:120000});
    await p.evaluate(async()=>{
      const {hud}=await import('/src/ui/hud.ts');
      const {secondaryFire}=await import('/src/game/ship-defense.ts');
      G.cfg.ship='大和'; G.launch();
      const {P,foes,shots}=G.get;
      const e=foes[0];
      for(const side of [1,-1]){
        e.pos.copy(P.pos); e.pos.x+=side*90;
        secondaryFire(3);
        if(shots.filter(q=>q.by===P && q.v.x*side>0).length!==2) throw Error('secondary '+side);
      }
      const status=()=>{hud();return document.querySelector('#shipStatus').getAttribute('aria-label')};
      G.hurt(P,P.max*0.8);
      G.step(1/30);
      if(status()!=='砲塔故障、浸水') throw Error(status());
      document.querySelector('#fixHull').click();
      if(status()!=='船体正常') throw Error('repair');

      P.hp=P.max;
      G.hurt(P,P.max*0.8);
      G.camera(1/30,1);
    });
    await p.screenshot({path:L.S+'/damage.png',timeout:120000});
    assert.deepEqual(errs,[]);
    console.log('OK');
  } finally {await b.close()}
})();
