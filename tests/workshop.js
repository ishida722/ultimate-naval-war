const L = require('./lib.js');
const assert = require('node:assert/strict');
(async () => {
  const { b,p,errs } = await L.open({ viewport: {width: 1000,height: 720} });
  try {
    p.setDefaultTimeout(90000);
    await p.evaluate(() => { G.R.render = () => {}; });
    await p.click('[data-t="workshop"]');
    if (process.env.CAPTURE) await p.screenshot({path:L.S+'/workshop.png'});
    await p.selectOption('#garage',{index:2});
    await p.fill('#machineName','ほし号');
    await p.click('#toolsBox [data-part=W]');
    await p.locator('#blueprint button').nth(23).click();
    await p.locator('#blueprint button').nth(25).click();
    await p.click('#undoPart');
    assert.match(await p.innerText('#machineStats'),/水上/);
    await p.locator('#blueprint button').nth(25).click();
    assert.match(await p.innerText('#machineStats'),/飛べる/);
    await p.evaluate(() => {
      const cells = document.querySelectorAll('#blueprint button');
      for (const [k, indexes] of Object.entries({A:[17,31],E:[30,32],G:[10],T:[22,26]})) {
        document.querySelector('#toolsBox [data-part='+k+']').click();
        for (const i of indexes) cells[i].click();
      }
    });
    const saved = await p.evaluate(() => JSON.parse(localStorage.unw));
    assert.equal(saved.designs[2].name,'ほし号');
    assert.equal(saved.designs[0].name,'ツバメ号');
    await p.reload();
    await p.waitForFunction(() => window.G);
    await p.click('[data-t="workshop"]');
    assert.equal(await p.inputValue('#machineName'),'ほし号');
    await p.click('#go');
    await p.waitForSelector('#rise');
    const result = await p.evaluate(() => {
      const {P,key} = G.get;
      key.rise = key.up = key.fire = 1;
      for (let i=0;i<95;i++) G.step(1/30);
      key.rise = key.up = key.fire = 0;
      return [P.stat.speed,P.hp,P.turrets.length,P.pos.y,P.stat.handling,G.get.shots.some(s=>s.own)];
    });
    console.log(result);
    assert.ok(result[0] === 18 && result[1]>0 && result[2] === 2 && result[3]>40 && result[4]>1 && result[5]);
    await p.screenshot({path:L.S+'/workshop-play.png'});
    assert.deepEqual(errs,[]);
  } finally { await b.close(); }
})();
