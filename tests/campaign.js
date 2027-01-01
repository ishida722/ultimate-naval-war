const L=require('./lib.js'),assert=require('node:assert/strict');
(async()=>{
 const {b,p,errs}=await L.open({viewport:{width:900,height:510}},{kaiju:'off',game:'world'});
 try{
  await p.evaluate(async()=>{
   const {hud}=await import('/src/ui/hud.ts');
   const {inside}=await import('/src/ui/inside.ts');
   const click=q=>document.querySelector(q).click();
   const check=(v,m)=>{if(!v)throw Error(m)};
   function step(n){for(let i=0;i<n;i++)G.step(1/30);G.camera(1/30,1);G.setLock();hud()}
   function play(mode,ship='大和'){G.cfg.game=mode;G.cfg.ship=ship;G.launch();step(3);return G.get}
   click('#go');
   const h=play('world','巨大揚陸艦 おおなみ');
   click('#baseBtn');click('[data-buy=主砲研究]');check(h.ops.主砲研究,'research');click('#baseBtn');
   click('#landArmy');step(5);
   check(h.troops.length===30&&h.atanks.length===10,'landing '+h.troops.length+'/'+h.atanks.length);
   click('#infantry');h.key.up=1;step(10);h.key.up=0;
   check(G.get.land.me,'soldier');click('#infantry');step(2);
   check(!G.get.riding,'return');
   for(const order of ['突撃','防衛','撤退']){
    const el=document.querySelector('#orders');el.value=order;el.onchange();step(2);check(G.get.order===order,'command');
   }
   h.ops.time=51;step(1);check(h.ops.raid,'raid');
   h.ops.raid.pos.z=h.ops.sites[0].z-100;step(2);check(h.men.length>=11,'enemy landed');
   click('#inside');inside(0.1);check(document.querySelector('#cabin').open,'inside');click('#exitCabin');
   const sub=play('base','潜水戦艦 くろしお');check(sub.P.sub&&sub.P.turrets.length===3,'sub');
   G.cfg.plane='攻撃ヘリ はやて';G.go('air');step(10);check(G.get.craft.stat.rocket,'heli');
   for(const mode of ['ww1','ww2']){
    const g=play(mode);check(g.foes.length===3,'fleet');
    const first=g.foes[0];G.hurt(first,9999);step(47);check(first.halves,'break');
    for(const e of [...g.foes,...g.airs]) G.hurt(e,9999);
    step(1);check(G.get.tEnd,mode);
   }
   const city=play('city');check(city.ops.blocks.length===24,'city size');step(420);
   check(city.ops.blocks.length<24,'city beam');G.hurt(city.kj,1e6);step(1);check(G.get.tEnd,'city win');
   const space=play('space');step(30);
   check(space.P.runs.length===4&&space.P.turrets.length===5&&space.ops.boss.station,'space');
   G.hurt(space.ops.boss,1e6);step(1);check(G.get.tEnd,'space win');
   const lost=play('world');lost.ops.time=52;step(1);lost.ops.raid.pos.z=395;step(320);check(G.get.tEnd,'lost island');
   play('space');
  });
  console.log('campaign OK');
  if(process.env.SCREENSHOT)await p.screenshot({path:L.S+'/space.png',timeout:120000});
  assert.deepEqual(errs,[]);
 }finally{await b.close()}
})();
