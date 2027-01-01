const L=require('./lib.js'),assert=require('node:assert/strict');
(async()=>{
 const {b,p,errs}=await L.open({viewport:{width:844,height:390}});
 try{
  await p.click('#orbit');await p.click('#spray');
  await p.click('#swatches [aria-label="赤"]');
  await p.getByRole('button',{name:'細い'}).click();
  const box=await p.locator('#shipView').boundingBox();
  await p.mouse.move(box.x+box.width*.38,box.y+box.height*.5);
  await p.mouse.down();await p.mouse.move(box.x+box.width*.62,box.y+box.height*.5,{steps:8});await p.mouse.up();
  const ink=()=>p.evaluate(()=>localStorage.getItem('unw-paint-0'));
  const painted=await ink();assert.ok(painted?.length>=3);
  await p.getByRole('button',{name:'塗装を消す'}).click();assert.equal(await ink(),'');
  await p.getByRole('button',{name:'戻す',exact:true}).click();assert.equal(await ink(),painted);
  await p.locator('#showcase').screenshot({path:L.S+'/hangar.png',timeout:90000});await p.click('#hard');await p.click('#sortie');
  await p.waitForSelector('#arena');await p.click('#skill');
  await p.screenshot({path:L.S+'/orbit.png'});
  await p.click('#hangar');await p.click('#leave');
  await p.evaluate(async()=>{
   const {Battle,fleet}=await import('/src/space/battle.ts');
   const {command}=await import('/src/space/link.ts');
   const check=(v,s)=>{if(!v)throw Error(s)};
   const make=(m,k=0,h=false)=>new Battle(m,k,G.cfg.designs[0],h);
   for(let k=0;k<fleet.length;k++){
    const b=make(0,k,true);check(b.units.length===80,'fleet');
    b.act('skill');b.act('warp');b.act('drop');
    for(let i=0;i<100;i++)b.step(.04);
    check(b.units.every(u=>Number.isFinite(u.hp+u.x+u.y)),'finite');
   }
   for(let mode=0;mode<5;mode++){
    const duo=make(mode);duo.join();duo.shield=20;command(duo,"pulse");check(duo.shield===65,"shield");
    command(duo,[350,375]);duo.step(.04);check(duo.wing.x>130,"move");
    duo.hurt(duo.wing,999);for(let j=0;j<132;j++)duo.step(.04);
    check(duo.units.includes(duo.wing)&&duo.wing.hp>0,"return");
   }
   for(const second of [true,false]){
    const d=make(5);d.join();check(d.units.length===2,'duel');
    for(let j=0;j<850&&!d.result;j++){d.step(.04);if(second)d.assist();else d.act('skill')}
    check(d.result.includes(second?'2P':'1P'),'duel winner');
   }
   const carrier=make(1,1);for(let i=0;i<7;i++){carrier.skill=0;carrier.act("skill")}check(carrier.ammo===0&&carrier.units.filter(u=>!u.red&&u.kind===8).length===30,"launch");
   const dock=make(1);Object.assign(dock.player,dock.rock);dock.act("land");check(dock.docked,"dock");dock.act("land");check(!dock.docked,"leave");
   const enemy=dock.units.find(u=>u.red&&u.kind===2);dock.player.x=enemy.x;dock.player.y=enemy.y;dock.act("land");check(!enemy.red,"board");
   const h=make(1,0,true);h.step(2);check(h.meteor,'warning');h.step(1.1);check(h.player.hp<h.player.max,'impact');
   for(let i=0;i<5;i++){
    const b=make(i);
    const clear=()=>{for(const e of b.units)if(e.red)b.hurt(e,9999);b.step(.03)};
    clear();
    if(i===1){clear();clear()}
    if(i===2)for(const a of b.planets){
     b.player.x=a.x;b.player.y=a.y;b.act('drop');
     for(let j=0;j<100;j++)b.step(.04);
    }
    if(i===3){b.player.x=840;b.step(.03);check(b.inside,'gate');clear()}
    check(b.result.includes('成功'),'mission '+i);
    const loss=make(i);loss.hurt(loss.player,9999);loss.step(.03);check(loss.result.includes('撃破'),'loss');
   }
  });
  assert.deepEqual(errs,[]);console.log('space OK');
 }finally{await b.close()}
})();
