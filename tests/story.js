const L=require('./lib'),assert=require('node:assert/strict');
(async()=>{
 const {b,p,errs}=await L.open({viewport:{width:740,height:380}},{game:'base'});
 try {
  await p.click('[data-v=story]');
  await p.click('#go');
  await p.waitForSelector('#storyBrief[open]');
  await p.screenshot({path:L.S+'/story.png'});
  await p.evaluate(()=>{
   const click=id=>document.getElementById(id).click();
   const check=(v,m)=>{if(!v) throw Error(m)};
   const step=n=>{for(let i=0;i<n;i++)G.step(1/30)};
   for(const mode of ['city','giant','duel']){
    check(document.getElementById('storyBrief').open,mode);
    click('storyStart');step(3);
    const g=G.get;
    check(g.ops.mode===mode&&g.ops.story,'mode '+mode);
    check(g.P.name.includes(mode==='city'?'大和':'てんごう'),'ship');
    G.hurt(g.ops.boss||g.kj,1e6);step(110);
    check(G.get.state==='over'&&document.getElementById('endT').textContent.includes(mode==='duel'?'完':'クリア'),'ending '+mode);
    click('again');
   }
   check(document.getElementById('storyNumber').textContent.includes('第1章'),'restart');
  });
  assert.deepEqual(errs,[]);console.log('story OK');
 }finally{await b.close()}
})();
