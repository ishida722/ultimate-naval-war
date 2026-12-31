const L=require('./lib.js'), assert=require('node:assert/strict');
(async()=>{
 const {b,p,errs}=await L.open({viewport:{width:820,height:480}},{game:'base',kaiju:'off'});
 try {
  const result=await p.evaluate(async()=>{
   const {fireTank}=await import('/src/game/tanks.ts');
   const results=[];
   function run(n){for(let i=0;i<n;i++) G.step(1/30)}
   for (const ship of ['空中空母 あまかぜ','潜水空母 しんかい','ロボット母艦 いぶき']) {
    G.cfg.ship=ship; G.launch();
    const h=G.get;
    h.key.rise=1;run(45);h.key.rise=0;
    if(h.P.stat.kind==='hangar') { G.go('land');run(5); results.push(G.get.land.robot); }
    else { h.key.cargo=1;run(10);h.key.cargo=0;run(75);results.push(h.wings.length>0 && (h.P.sub||h.P.pos.y>5)); }
   }
   G.cfg.game='armor';
   for(const tank of ['五連砲戦車 ごうらい','装甲列車 てつはや']){
    G.cfg.tank=tank;G.launch();const h=G.get;
    h.key.up=1;run(12);
    if(!h.land.rail) fireTank(h.land,h.tanks[0].pos,true,15,0);
    results.push(h.land.rail ? !!h.land.track && h.land.pos.z<90 : h.shots.filter(s=>s.own).length===5);
    h.key.up=h.key.fire=0;
   }
   return results;
  });
  console.log(result);
  await p.screenshot({path:L.S+'/rail.png',timeout:120000});
  assert.ok(result.every(Boolean));assert.deepEqual(errs,[]);
 }finally{await b.close()}
})();
