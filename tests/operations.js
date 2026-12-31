const L=require('./lib.js'),assert=require('node:assert/strict');
(async()=>{
 const {b,p,errs}=await L.open({viewport:{width:900,height:510}},{kaiju:'off',game:'world'});
 try{
  const summary=await p.evaluate(async()=>{
   const {hud}=await import('/src/ui/hud.ts');
   const click=q=>document.querySelector(q).click();
   const check=(v,m)=>{if(!v)throw Error(m)};
   function step(n){for(let i=0;i<n;i++){G.step(1/30);if(i%15===0){G.camera(1/30,i);G.setLock();hud()}}}
   function play(mode){G.cfg.game=mode;G.launch();step(5);return G.get}
   click('#pRegion button:nth-child(3)');click('#go');step(10);
   const h=G.get;
   check(h.ops.region===2,'region');
   for(const t of [...h.tanks,...h.men]) G.hurt(t,9999);
   for(const s of h.ops.sites.slice(1)) {
    h.P.pos.set(s.x,0,s.z+135);step(3);
    if(document.querySelector('#yard').hidden) click('#baseBtn');
    click('[data-buy=歩兵]');step(95);
    check(s.own,'capture');
   }
   check(G.get.tEnd && G.cfg.territory===4,'world win');
   G.cfg.weather='storm';
   const a=play('build');
   click('#baseBtn');
   for(const e of [...a.foes]) G.hurt(e,10000);
   for(const k of ['港','滑走路','格納庫','砲台','戦車','戦闘機','戦艦']) {
     if(k==='戦闘機')a.ops.coins+=250;
     click('[data-buy='+k+']');
   }
   step(2);
   check(a.pals.length===2 && a.atanks.length===1 && G.get.tEnd,'build');
   const g=play('giant');step(150);
   check(g.ops.boss.L===125 && g.pals.length===2,'boss');
   G.hurt(g.ops.boss,10000);step(1);check(G.get.tEnd,'boss win');
   G.cfg.weather='waves';
   const v=play('survive');
   for(const e of [...v.foes]) G.hurt(e,10000);
   step(40);check(v.ops.wave===2,'waves');
   G.hurt(v.P,10000);check(G.get.tEnd && G.cfg.record>=1,'survival');
   const f=play('base');
   G.hurt(f.P,f.P.max*0.8);step(8);
   check(f.P.leak && f.P.turrets.some(t=>t.broken),'damage');
   click('#fixHull');check(!f.P.leak && !f.P.turrets.some(t=>t.broken),'repair');
   const enemy=f.foes[0];enemy.pos.copy(f.P.pos).x+=55;
   G.hurt(enemy,enemy.hp*0.7);step(2);click('#boardShip');
   check(G.get.P===enemy,'board');step(60);
   G.cfg.weather='snow';
   const t=play('armor');G.hurt(t.land,t.land.max*0.6);check(t.land.trackTime>0,'belt');
   step(156);check(t.land.trackTime<=0,'belt repair');
   G.cfg.weather='clear';play('islands');click('#baseBtn');
   return 'world, build, giant, survival, damage, boarding, track OK';
  });
  console.log(summary);
  if(process.env.SCREENSHOT)await p.screenshot({path:L.S+'/ops.png',timeout:150000});
  assert.deepEqual(errs,[]);
 }finally{await b.close()}
})();
