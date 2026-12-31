const L=require('./lib.js'),assert=require('node:assert/strict');
(async()=>{
 const {b,p,errs}=await L.open({viewport:{width:844,height:390}},{game:'armor',tank:'16式機動戦闘車',kaiju:'off'});
 try{
  await p.evaluate(async()=>{
   const {hud}=await import('/src/ui/hud.ts');
   const btn=document.querySelector('#cargo');
   document.querySelector('#go').click();
   for(const tank of ['16式機動戦闘車','10式戦車','九七式中戦車 チハ','九五式軽戦車 ハ号']){
    if(G.get.land.name!==tank){G.cfg.tank=tank;G.launch()}
    const {land,key,shots}=G.get, bullets=new Set(),shells=new Set();
    function step(n){
     for(let i=0;i<n;i++){
      G.step(1/30);
      for(const s of shots)if(s.by===land)(s.gun?shells:bullets).add(s);
     }
     G.camera(1/30,1);hud();
    }
    step(4);
    if(land.name!==tank||btn.hidden||btn.textContent!=='機銃')throw Error(tank+' button');
    const trigger=down=>tank==='10式戦車'
     ? window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:'KeyG'}))
     : btn.dispatchEvent(new PointerEvent(down?'pointerdown':'pointerup',{pointerId:42}));
    key.fire=1;trigger(true);step(25);
    const n=bullets.size;
    if(n<5||shells.size!==1)throw Error(tank+' shots '+n+' shells '+shells.size);
    key.fire=0;trigger(false);step(10);
    if(bullets.size!==n)throw Error(tank+' release');
   }
  });
  await p.screenshot({path:L.S+'/mg.png',timeout:120000});
  assert.deepEqual(errs,[]);
  console.log('tank-mg OK');
 }finally{await b.close()}
})();
