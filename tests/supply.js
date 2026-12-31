const L = require('./lib.js');
const assert = require('node:assert/strict');
(async () => {
  const {b,p,errs} = await L.open({viewport:{width:960,height:540}}, {game:'fleet',kaiju:'off'});
  try {
    p.setDefaultTimeout(120000);
    await p.evaluate(()=>{
      document.querySelector('#tabs [data-t=ship]').click();
      const choice = [...document.querySelectorAll('#pMod button')].find(b=>b.textContent==='補給艦 みなと');
      if (!choice?.getClientRects().length) throw Error('ship missing');
      choice.click();
      document.querySelector('#go').click();
    });
    const result = await p.evaluate(()=>{
      const h=G.get, s=h.P, a=h.pals.find(e=>e.ship), c=h.CV;
      a.pos.copy(s.pos).add(G.V(90,0,0));
      c.pos.copy(s.pos).add(G.V(0,0,300));
      a.hp=a.max-10;
      c.hp=c.max-10;
      a.cd=10;
      for(let i=0;i<30;i++) G.step(1/30);
      const res={name:s.name,missing:a.max-a.hp,cd:a.cd,far:c.max-c.hp};
      a.hp=a.max-0.01;
      c.pos.copy(s.pos).add(G.V(-110,0,0));
      G.step(1/30);
      return {...res,full:a.hp===a.max,cv:c.hp>c.max-10,served:s.supplied};
    });
    console.log(result);
    assert.equal(result.name,'補給艦 みなと');
    assert.ok(result.full && result.cv && result.served>=2);
    assert.ok(Math.abs(result.missing-6)<0.01 && Math.abs(result.cd-8.5)<0.01 && result.far===10);
    await p.screenshot({path:L.S+'/supply.png'});
    assert.deepEqual(errs,[]);
  } finally {await b.close();}
})();
