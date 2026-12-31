const L=require('./lib.js'),assert=require('node:assert/strict');
(async()=>{
 const {b,p,errs}=await L.open({viewport:{width:844,height:390}},{game:'base',ship:'大和',plane:'零戦',kaiju:'off'});
 try{
  await p.evaluate(async()=>{
   const {hud}=await import('/src/ui/hud.ts');
   const check=(v,msg)=>{if(!v)throw Error(msg)};
   const step=n=>{for(let i=0;i<n;i++)G.step(1/30);G.camera(1/30,1);hud()};
   const launch=document.querySelector('#launch');
   const fire=()=>{for(const name of ['pointerdown','pointerup'])launch.dispatchEvent(new PointerEvent(name,{pointerId:42}))};
   document.querySelector('#go').click();step(3);
   const {P,wings,key}=G.get;
   check(!launch.hidden&&launch.textContent==='発艦'&&P.catapult.ready.visible,'button');
   fire();step(1);
   const a=wings[0],start=a.pos.clone();
   check(a.hb===P && !P.catapult.ready.visible,'ready');
   step(17);check(a.deck>0 && a.pos.distanceTo(start)>2,'rail');
   key.fire=1;step(18);key.fire=0;
   check(a.deck===undefined && a.pos.y>start.y && G.get.shots.some(s=>s.by===P),'flight and guns');
   step(30);fire();step(65);fire();step(2);check(wings.length===2,'limit');
   a.life=-1;a.pos.copy(P.pos);step(50);check(wings.length===1 && P.catapult.ready.visible,'return');
   G.cfg.ship='ウォースパイト';G.cfg.plane='タイフーン FGR4';G.launch();step(3);
   check(G.get.P.catapult.jet===G.cfg.plane,'UK');
   fire();step(35);check(G.get.wings[0].pos.y>5,'jet');
  });
  console.log('catapult OK');
  await p.screenshot({path:L.S+'/catapult.png',timeout:120000});
  assert.deepEqual(errs,[]);
 } finally {await b.close()}
})();
