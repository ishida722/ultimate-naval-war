const L=require('./lib'),assert=require('node:assert/strict');
(async()=>{
 const {b,p,errs}=await L.open({viewport:{width:844,height:390},hasTouch:true,isMobile:true},{game:'base',kaiju:'now',tank:'10式戦車',ship:'大和',plane:'F-15',sol:'rifle'});
 try{
  await p.evaluate(async()=>{
   const {hud}=await import('/src/ui/hud.ts');
   window.sim=n=>{for(let i=0;i<n;i++)G.step(1/30);G.camera(1/30,1);hud()};
   document.querySelector('[data-v=lab]').click();document.querySelector('#go').click();sim(10);
  });
  await p.tap('#crawl',{timeout:15000});
  await p.evaluate(()=>{
   const t=G.get.land,p=t.pos.clone();G.get.key.up=1;sim(28);G.get.key.up=0;
   if(!t.prone||t.low!==1||p.distanceTo(t.pos)<1||p.distanceTo(t.pos)>4)throw Error('crawl');
   G.get.key.fire=1;sim(1);G.get.key.fire=0;
   if(!G.get.shots.some(s=>s.by===t))throw Error('shot');
  });
  await p.screenshot({path:L.S+'/crawl.png',timeout:60000});
  await p.keyboard.press('z');
  await p.evaluate(()=>{
   sim(20);
   if(G.get.land.low!==0)throw Error('stand');
   for(const mode of ['land','air','ship']){
    G.go(mode);sim(10);
    if(mode==='land'&&!G.get.land?.tank||mode==='air'&&!G.get.flying||mode==='ship'&&G.get.flying)throw Error(mode);
   }
   document.querySelector('#infantry').click();sim(1100);
   const g=G.get;
   if(!g.land?.troop||g.foes.length||g.airs.length||g.tanks.length||g.men.length||g.kj||g.tEnd||g.state!=='play')throw Error('lab');
  });
  assert.deepEqual(errs,[]);console.log('lab OK');
 }finally{await b.close()}
})();
