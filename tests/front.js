const L = require('./lib.js');
const assert = require('node:assert/strict');
(async () => {
 const {b,p,errs}=await L.open({viewport:{width:960,height:540}},{diff:'normal',game:'front'});
 try {
   p.setDefaultTimeout(90000);
   await p.waitForSelector('#pRole button');
   const results=await p.evaluate(()=>{
     const click=id=>document.querySelector(id).click();
     const data=[];
     for(const mode of ['tank','inf','air','大和','ビスマルク']){
       const ship=['大和','ビスマルク'].includes(mode);
       click('#pRole [data-v='+(ship?'ship':mode)+']');
       if (mode==='tank') {
         click('#tabs [data-t=tank]');
         click('#go');
         const choice=document.querySelector('#pNaval button');
         const rect=choice.getBoundingClientRect();
         if (document.activeElement!==choice || document.elementFromPoint(rect.x+10,rect.y+10)!==choice)
           throw Error('ship choice not visible');
       }
       click('#pNaval [data-v='+(ship?mode:'大和')+']');
       click('#go');
       const h=G.get;
       const player=h.flying?h.craft:h.riding?h.land:h.P;
       const counts=[h.troops.length+h.men.length,h.tanks.length+h.atanks.length+Number(!!player.tank),h.pals.length+h.airs.length+Number(h.flying)];
       const ships=h.foes.length+Number(h.P.o.visible);
       const support=document.querySelector('#support');
       if (support.hidden!==ship) throw Error('support visibility');
       if (!ship) {
         for(let i=0;i<15;i++) G.step(1/30);
         if(h.P.support || h.P.cd>0 || G.get.strikes.length) throw Error('automatic support');
         support.click();
         if (!support.disabled) throw Error('reload');
         for(let i=0;i<42;i++) G.step(1/30);
         if (G.get.strikes.length<3 || h.P.support) throw Error('salvo');
       }
       let strikes=0;
       h.key.fire=1;
       for(let i=0;i<360 && !G.get.tEnd;i++){
          G.step(1/30);
          strikes=Math.max(strikes,G.get.strikes.length);
       }
       h.key.fire=0;
       data.push({mode,counts,ships,name:player.name,strikes,finite:[player,...h.tanks,...h.pals,...h.airs].every(e=>Number.isFinite(e.pos.length()))});
       click('#open');
     }
     click('#pRole [data-v=tank]');
     click('#go');
     for(const a of [...G.get.airs]) G.hurt(a,10000);
     for(let i=0;i<90;i++){
       G.step(1/30);
       if(G.get.airs.length) throw Error('Ground units added to aircraft list: '+G.get.airs.length);
     }
     if(G.get.tEnd || !G.get.tanks.length) throw Error('Ground battle stopped');
     click('#go');
     for(const t of [...G.get.tanks]) G.hurt(t,10000);
     G.step(1/30);
     if(G.get.tEnd || G.get.frontHold) throw Error('Infantry still fighting');
     for(const t of [...G.get.men]) G.hurt(t,10000);
     G.step(1/30);
     if(G.get.tEnd || !G.get.frontHold) throw Error('Air defence missing');
     for(const t of [...G.get.airs]) G.hurt(t,10000);
     G.step(1/30);
     if(!G.get.tEnd || document.querySelector('#endT').textContent!=='勝利') throw Error('Victory');
     G.launch();
     for(const t of [...G.get.tanks,...G.get.men]) G.hurt(t,10000);
     for(const t of [...G.get.pals]) G.hurt(t,10000);
     G.get.land.hp=100000;
     for(let i=0;i<895;i++) G.step(1/30);
     if(G.get.tEnd) throw Error('Early win');
     for(let i=0;i<10;i++) G.step(1/30);
     if(!G.get.tEnd || !G.get.airs.length || document.querySelector('#endT').textContent!=='勝利') throw Error('Hold');
     G.launch();
     G.hurt(G.get.land,10000);
     if(document.querySelector('#endT').textContent!=='敗北') throw Error('Defeat');
     click('#go');
     for(let i=0;i<135;i++) G.step(1/30);
     return data;
   });
   console.log(results);
   if(process.env.SCREENSHOT) await p.screenshot({path:L.S+'/front.png',timeout:150000});
   for(const r of results){
     assert.deepEqual(r.counts,[20,10,10]);
     const ship=['大和','ビスマルク'].includes(r.mode);
     assert.equal(r.ships,ship?2:1);
     if(ship) assert.equal(r.name,r.mode);
     assert.ok(r.finite && r.strikes>0);
   }
   assert.deepEqual(errs,[]);
 } finally {await b.close();}
})();
