const L=require('./lib'),assert=require('node:assert/strict');
(async()=>{
 const {b,p,errs}=await L.open({viewport:{width:800,height:520}},{game:'inf',sol:'rifle'});
 try {
  const result=await p.evaluate(async()=>{
   const {scene,cam,R}=await import('/src/render/scene.ts');
   const {stride}=await import('/src/models/soldier.ts');
   const {manKit}=await import('/src/game/infantry.ts');
   G.launch();
   const t=G.get.land;
   const cloth=t.o.children[0].material;
   if(!cloth.map||cloth!==manKit(false).material)throw Error('uniform');
   const studio=new scene.constructor();
   studio.environment=scene.environment;
   for(const obj of scene.children)if(obj.isDirectionalLight){const light=obj.clone();light.position.set(4,5,5);light.castShadow=false;studio.add(light);const fill=light.clone();fill.position.set(-5,1,2);fill.intensity=1.4;studio.add(fill)}
   if(!studio.children.length)throw Error('lighting');
   studio.background=cloth.color.clone().set('#899497');
   for(const [i,yaw] of [2.55,-0.65].entries()){
    const o=t.o.clone();
    o.position.set(i?0.85:-0.85,0,0);
    o.rotation.set(0,yaw,0);
    studio.add(o);
   }
   const actor={legs:t.legs,o:t.o,step:1};
   stride(actor,true,.08);
   cam.position.set(0,1.75,5.7);
   cam.clearViewOffset();cam.fov=34;cam.updateProjectionMatrix();cam.lookAt(0,1.42,0);
   R.render(studio,cam);R.render=()=>{};
   document.querySelector('#msg').style.display='none';document.querySelector('#game').hidden=true;document.querySelector('#over').style.display='none';
   return t.legs[0].rotation.x;
  });
  assert.ok(result>0);
  await p.screenshot({path:L.S+'/uniform.png',timeout:90000});
  assert.deepEqual(errs,[]);console.log('uniform OK');
 }finally{await b.close()}
})();
