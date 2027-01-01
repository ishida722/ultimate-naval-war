const L=require('./lib'),assert=require('node:assert/strict');
(async()=>{
 const {b,p,errs}=await L.open({viewport:{width:740,height:410}},{game:'lab',plane:'F-15',weather:'clear',ship:'大和'});
 try{
  await p.evaluate(async()=>{
    const {scene,cam,R}=await import('/src/render/scene.ts');
    const {hud}=await import('/src/ui/hud.ts');
    document.querySelector('#go').click();
    const render=R.render.bind(R);
    R.render=()=>{};
    window.photo=mode=>{
      const t=G.get.land;
      if(mode==='crawl'){
        document.querySelector('#crawl').click();
      }else G.go(mode);
      for(let i=0;i<30;i++)G.step(1/30);
      G.camera(.03,1);hud();
      if(mode==='crawl'){
        cam.position.copy(t.pos);cam.position.x+=4;cam.position.y+=1;cam.position.z-=2;
        cam.lookAt(t.pos.x,t.pos.y+.6,t.pos.z);
      }
      if(mode==='ship'){
        const z=G.get.base.o.position.z;
        cam.position.set(140,84,z+179);
        cam.lookAt(20,0,z+30);
      }
      if(mode==='air'){
        for(let i=0;i<100;i++)G.step(1/30);
        G.get.craft.pos.set(0,100,-260);
        G.look=G.get.craft.yaw+0.85;
        for(let i=0;i<15;i++)G.step(1/30);
        G.camera(.03,1);
      }
      render(scene,cam);
    };
  });
  for(const mode of ['crawl','ship','air']){
   await p.evaluate(mode=>photo(mode),mode);
   await p.screenshot({path:L.S+'/scene-'+mode+'.png',timeout:90000});
  }
  assert.deepEqual(errs,[]);console.log('scenery OK');
 }finally{await b.close()}
})();
