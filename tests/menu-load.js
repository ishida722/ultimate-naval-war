const L=require('./lib.js'),assert=require('node:assert/strict');
(async()=>{
 const {b,p,errs}=await L.open({viewport:{width:844,height:390}},{});
 try{
  await p.evaluate(async()=>{
   const {scene}=await import('/src/render/scene.ts');
   const first=scene.environment;
   if(!first || G.get.CV || G.get.land || G.get.craft)throw Error('initial menu');
   for(const [selector,unit] of [
    ['#pCv button','CV'],['#pPlane button','craft'],['#pLc button','land'],
    ['#tabs [data-t=tank]','land'],['#pKj button','kj'],['#tabs [data-t=ship]','P'],
   ]){
    document.querySelector(selector).click();
    G.step(1/30);
    G.camera(1/30,1);
    if(!G.get[unit])throw Error(selector);
   }
   document.querySelector('#go').click();
   if(first!==scene.environment || !G.get.CV)throw Error('launch');
  });
  await p.screenshot({path:L.S+'/fastload.png',timeout:90000});
  assert.deepEqual(errs,[]);
  console.log('menu OK');
 }finally{await b.close()}
})();
