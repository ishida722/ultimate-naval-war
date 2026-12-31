const L=require('./lib.js'),assert=require('node:assert/strict');
(async()=>{
 const {b,p,errs}=await L.open({viewport:{width:844,height:390}},{kaiju:'off',game:'base'});
 try{
  await p.evaluate(()=>{
   const click=q=>document.querySelector(q).click();
   const check=(ok,msg)=>{if(!ok)throw Error(msg)};
   const groups={
    ship:['ウォースパイト','ベルファスト','キング・ジョージ5世','ロドニー','アスチュート級','プリンス・オブ・ウェールズ（空母）','陸奥','ミズーリ','ティルピッツ'],
    plane:['ホーカー ハリケーン','シーフューリー','タイフーン FGR4','JAS 39 グリペン','ミラージュ2000','MiG-31 フォックスハウンド'],
    tank:['チャレンジャー2','チャーチル VII','クロムウェル','センチュリオン','レオパルト2A6','ルクレール','メルカバ Mk.4','M4 シャーマン']
   };
   let uk=0;
   for(const [tab,names] of Object.entries(groups)){
    click('#tabs [data-t='+tab+']');
    for(const name of names){
     const nation=G.data.natOf(name);
     check(nation!=='etc',name);
     if(nation==='gb')uk++;
     click('#tabs [data-t='+nation+']');
     const btn=document.querySelector('.pick [data-v="'+name+'"]');
     check(btn?.getClientRects().length,name);
     btn.click();G.step(1/30);G.camera(1/30,1);
     const h=G.get;
     const unit=tab==='tank'?h.land:tab==='plane'?h.craft:name.includes('空母')?h.CV:h.P;
     check(unit?.stat && Object.values(unit.pos).every(Number.isFinite),name);
    }
   }
   check(uk===13,'British selection');
   for(const [tab,name] of [['tank','チャレンジャー2'],['plane','タイフーン FGR4'],['ship','ウォースパイト']]){
    click('#tabs [data-t='+tab+']');click('#tabs [data-t=gb]');click('.pick [data-v="'+name+'"]');
   }
   click('#go');
   const h=G.get;
   check(h.P.turrets.length===4 && h.CV.stat.num==='R09','fleet');
   G.go('air');G.step(1/30);check(G.get.craft.name==='タイフーン FGR4','jet');
   G.cfg.game='armor';G.launch();G.step(1/30);check(G.get.land.name==='チャレンジャー2','tank');
  });
  console.log('23 models OK');
  await p.screenshot({path:L.S+'/challenger.png',timeout:120000});
  assert.deepEqual(errs,[]);
 } finally {await b.close()}
})();
