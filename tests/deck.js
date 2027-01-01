const L=require('./lib'),assert=require('node:assert/strict');
(async()=>{
 const {b,p,errs}=await L.open({viewport:{width:900,height:520}},{game:'base',ship:'十隻合体戦艦 てんごう',kaiju:'off'});
 try{
  await p.evaluate(async()=>{
   const {hud}=await import('/src/ui/hud.ts');
   const {salvo,aimGuns}=await import('/src/game/ship-motion.ts');
   const {spawnPartner,removePartner,stepPartner}=await import('/src/game/partner.ts');
   const check=(ok,m)=>{if(!ok)throw Error(m)};
   const step=n=>{for(let i=0;i<n;i++)G.step(1/30);G.camera(1/30,1);hud()};
   document.querySelector('#go').click();step(5);
   const s=G.get.P;
   check(s.flagship&&s.modules.length===10&&s.merge<1,'modules');
   step(81);
   check(s.merge===1&&s.modules.every(m=>m.body.position.x===m.x&&m.body.position.z===m.z&&m.guns.length===30),'join');
   const {inShip}=await import('/src/game/shots.ts');
   const split=document.querySelector('#disperse');
   check(!split.hidden,'scatter button');
   split.click();step(95);
   check(s.spacing===1&&s.modules.every(m=>Math.abs(m.body.position.z)>55&&m.body.position.y===0),'scatter');
   const point=(x,z)=>s.pos.clone().add(s.pos.clone().set(x,0,z).applyAxisAngle(s.pos.clone().set(0,1,0),s.yaw));
   check(!inShip(s,point(0,35))&&inShip(s,point(0,87))&&inShip(s,point(0,0)),'scattered hitboxes');
   const at=s.pos.clone();at.x+=500;aimGuns(s,at,3);
   const start=G.get.queue.length;
   check(salvo(s,at,true,14,0)===300,'salvo');
   const before=G.get.shots.length;
   for(const [,fire] of G.get.queue.splice(start))fire();
   check(G.get.shots.length-before===900,'900 shells');
   for(const name of ['ビスマルク','F-15']){
    spawnPartner(name);check(G.get.partner?.name===name,'partner '+name);
    stepPartner(.03);removePartner();
   }
  });
  await p.screenshot({path:L.S+'/scatter.png',timeout:90000});
  await p.evaluate(()=>{
   const s=G.get.P;
   document.querySelector('#disperse').click();
   for(let i=0;i<95;i++)G.step(1/30);
   if(s.spacing!==0||s.modules.some(m=>m.body.position.z!==m.z))throw Error('rejoin');
   G.camera(.03,1);
  });
  await p.screenshot({path:L.S+'/union.png',timeout:90000});
  await p.evaluate(async()=>{
   const {hud}=await import('/src/ui/hud.ts');
   const {inside}=await import('/src/ui/inside.ts');
   const click=id=>document.getElementById(id).click();
   const check=(ok,m)=>{if(!ok)throw Error(m)};
   const step=n=>{for(let i=0;i<n;i++)G.step(1/30);G.camera(1/30,1);hud()};
   for(const ship of ['大和','ビスマルク','十隻合体戦艦 てんごう']){
    G.cfg.ship=ship;G.launch();step(80);
    const n=G.get.troops.length;
    click('deckWalk');step(2);
    const t=G.get.land;
    check(t?.deck&&t.me,'deck '+ship);
    const p=t.deck.clone();G.get.key.up=1;step(8);G.get.key.up=0;
    check(p.distanceTo(t.deck)>.1,'walk '+ship);
    click('deckWalk');step(2);check(!G.get.riding&&G.get.troops.length===n,'return');
   }
   G.cfg.ship='大和';G.launch();step(4);
   G.get.P.pos.copy(G.get.beach[0]);click('ashore');step(2);
   check(G.get.land?.sailor&&!G.get.land.deck,'shore');
   click('deckWalk');step(2);click('deckWalk');step(2);
   click('inside');inside(.05);check(document.querySelector('#cabin').open,'room');
  });
  await p.screenshot({path:L.S+'/cabin.png',timeout:90000});
  await p.click('#exitCabin');
  await p.screenshot({path:L.S+'/deck.png',timeout:90000});
  assert.deepEqual(errs,[]);console.log('deck OK');
 }finally{await b.close()}
})();
