const L=require('./lib'),assert=require('node:assert/strict');
(async()=>{
 const {b,p,errs}=await L.open({viewport:{width:760,height:420}},{game:'base',ship:'大和',power:'off'});
 try{
  console.log(await p.evaluate(async()=>{
   const {scene,cam,R}=await import('/src/render/scene.ts');
   const check=(ok,m)=>{if(!ok)throw Error(m)};
   document.querySelector('[data-v=duel]').click();
   document.querySelector('#go').click();
   const g=G.get,r=g.ops.boss;
   check(r.name.includes('こくりゅう')&&g.P.name.includes('てんごう'),'duel ships');
   check(r.hp===15000&&r.hp===g.P.hp&&r.turrets.length===300,'rival stats');
   let peak=0;
   for(let i=0;i<320;i++){
    G.step(1/30);
    peak=Math.max(peak,g.shots.filter(s=>s.by===r).length);
   }
   check(peak>100&&g.P.hp<15000&&g.P.hp>0&&!g.tEnd,'enemy hits '+peak+' '+g.P.hp);
   cam.position.copy(r.pos);cam.position.x+=115;cam.position.y+=80;cam.position.z+=130;
   cam.lookAt(r.pos);R.render(scene,cam);R.render=()=>{};
   G.hurt(r,20000);G.step(1/30);check(G.get.tEnd,'win');
   return [peak,g.P.hp];
  }));
  await p.screenshot({path:L.S+'/duel.png',timeout:90000});
  assert.deepEqual(errs,[]);console.log('duel OK');
 }finally{await b.close()}
})();
