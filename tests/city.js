const L=require('./lib'),assert=require('node:assert/strict');
(async()=>{
 const {b,p,errs}=await L.open({viewport:{width:840,height:500}},{game:'city',plane:'C-2'});
 try {
  console.log(await p.evaluate(async()=>{
   const {cargo,stepAT}=await import('/src/game/transport.ts');
   const {paradrop,unload}=await import('/src/game/infantry-ai.ts');
   const check=(v,m)=>{if(!v)throw Error(m)};
   document.querySelector('#go').click();
   const results=[];
   for(const plane of ['C-2','CH-47J']){
    G.cfg.plane=plane;G.launch();G.go('air');
    const g=G.get,c=g.craft,heli=plane==='CH-47J';
    check(c?.name===plane,'craft '+c?.name);
    if(heli){c.on=false;c.pos.copy(g.CV.pos);c.pos.y=20;cargo();check(c.sling,'sling')}
    c.pos.set(0,heli?19:60,-128);c.o.position.copy(c.pos);c.vel.set(0,0,0);
    if(heli){stepAT(3);unload()}else paradrop();
    cargo();
    const tank=g.atanks.find(t=>!t.guardPost);
    check(tank,'tank');
    let infantry=false,armor=false;
    for(let i=0;i<510;i++){
     G.step(1/30);
     for(const s of g.shots){
      if(s.by===tank)armor=true;
      if(g.troops.includes(s.by))infantry=true;
     }
    }
    results.push([plane,tank.st,g.troops.length,armor,infantry,g.kj?.hp]);
    check(armor&&infantry,JSON.stringify(results));
   }
   return results;
  }));
  assert.deepEqual(errs,[]);
 }finally{await b.close()}
})();
