const L = require('./lib.js'), assert = require('node:assert/strict');
(async () => {
  const {b,p,errs} = await L.open({viewport:{width:844,height:390}},
    {game:'world', ship:'空飛ぶ戦艦空母 てんらい',tank:'ハンビー',kaiju:'off'});
  try {
    await p.evaluate(async () => {
      const {hud} = await import('/src/ui/hud.ts');
      const check = (ok,msg) => { if (!ok) throw Error(msg); };
      const click = id => document.getElementById(id).click();
      click('go');
      const {P,ops,atanks,troops} = G.get;
      const step = n => { for(let i=0;i<n;i++) G.step(1/30); hud(); };
      step(1);
      const drop = () => {click('dropSquad');click('dropTank')};
      drop();
      check(!atanks.length && !troops.length && P.deckTank.visible,'sea');
      const s = ops.sites[0];
      P.pos.set(s.x,18,s.z+35);
      step(1);drop();
      check(!atanks.length && !troops.length,'height');
      P.pos.y=54;
      step(1);
      for (const id of ['dropSquad','dropTank']) {
        const btn=document.getElementById(id), r=btn.getBoundingClientRect();
        check(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===btn,id);
      }
      drop();drop();
      check(atanks.length===1 && atanks[0].name==='ハンビー' && atanks[0].ch && !P.deckTank.visible,'vehicle');
      check(troops.length===6 && troops.every(t=>t.how==='para'),'squad');
      step(180);
      check(atanks[0]?.st==='go' && troops.length===6 && troops.every(t=>t.how==='walk'),'landing');
      step(250);
      check(P.deckTank.visible && !document.getElementById('dropTank').disabled,'reload');
      G.camera(1/30,1);
    });
    await p.screenshot({path:L.S+'/airdrop.png',timeout:120000});
    assert.deepEqual(errs,[]);
    console.log('OK');
  }finally{await b.close()}
})();
