const L=require('./lib.js'),assert=require('node:assert/strict');
(async()=>{
 const {b,p,errs}=await L.open({viewport:{width:390,height:844},isMobile:true,hasTouch:true},{game:'world',kaiju:'off'});
 try{
  const values=await p.evaluate(async()=>{
    const {hud}=await import('/src/ui/hud.ts');
    G.R.render=()=>{};
    const step=n=>{for(let i=0;i<n;i++){G.step(1/30); if(i%10===0){G.camera(1/30,i*33);G.setLock();hud()}}};
    function hit(id){
      const btn=document.querySelector(id);
      btn.scrollIntoView({block:'center'});
      const rect=btn.getBoundingClientRect();
      if(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)!==btn) throw Error('hidden '+id);
      btn.click();
    }
    hit('#pRegion button:nth-child(4)');hit('#go');step(5);hit('#baseBtn');hit('[data-buy=港]');hit('[data-buy=滑走路]');
    const built=G.get.ops.sites[0].buildings;
    G.go("air");step(84);if(!G.get.flying || G.get.craft.pos.y<5) throw Error("runway");
    const results=[];
    for(const mode of ['base','armor','front','inf','flag','dogfight','fleet','escort','dm','islands','giant','survive']){
      G.cfg.game=mode;G.cfg.frontShip='大和';G.cfg.weather='night';G.launch();
      G.get.key.fire=1;
      step(550);
      G.get.key.fire=0;
      if(![G.get.P,...G.get.foes,...G.get.pals,...G.get.airs].every(e=>Number.isFinite(e.pos.length())))throw Error(mode);
      results.push(mode);
    }
    return {built,results};
  });
  console.log(values);assert.deepEqual(errs,[]);
 }finally{await b.close()}
})();
