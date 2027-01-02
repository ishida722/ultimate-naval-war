// PeerServer を 127.0.0.1:9031 で起動し、VITE_LOCAL_PEER=1 で実行。
const L=require('./lib'), assert=require('node:assert/strict');
(async()=>{
 if(!process.env.VITE_LOCAL_PEER)throw Error('Use local PeerServer');
 const {b,p,errs}=await L.open({viewport:{width:640,height:360}},{game:'armor',kaiju:'off'});
 try{
  const q=await b.newPage({viewport:{width:720,height:400}});
  q.on('pageerror',e=>errs.push(e.message));
  await q.route('https://fonts.*/**',r=>r.abort());
  if(process.env.RECONNECT)await require('./reconnect').watch(q);
  if(process.env.MATCH_TEST)await require('./matching').stallFirstAnswer(q);
  await q.goto(p.url());
  for(const t of [p,q])await t.click('#crew',{timeout:90000});
  await p.click('#host');
  await p.waitForFunction(()=>/\d{8}/.test(document.querySelector('#connection')?.textContent));
  await p.waitForFunction(()=>document.querySelector('#connection')?.textContent.includes('準備完了'));
  await p.evaluate(()=>window.prepared=G.get.P);
  const start=Date.now();
  if(process.env.MATCH_TEST)await require('./matching').wrongRoom(q);
  await q.fill('#code',(await p.innerText('#connection')).match(/\d{8}/)[0]);await q.click('#join');
  await q.waitForFunction(()=>document.querySelector('#battleFeed')?.naturalWidth>0,null,{timeout:90000});
  if(process.env.MATCH_TEST)assert.equal(await q.evaluate(()=>window.answers),2);
  console.log('first image ms',Date.now()-start);
  assert.ok(await p.evaluate(()=>window.prepared===G.get.P));
  if(process.env.SEPARATE){
    await q.locator('#vehicleList button',{hasText:'16式'}).click();
    await q.waitForSelector('#pilotKeys',{timeout:60000});
    if(process.env.RECONNECT){
      await p.evaluate(()=>window.vehicle=G.get.partner);
      await require('./reconnect').interrupt(q);
      assert.ok(await p.evaluate(()=>G.get.partner===window.vehicle&&window.prepared===G.get.P));
    }
    await q.keyboard.down('w');await q.keyboard.down('Space');
    await p.waitForFunction(()=>G.get.partner?.pos.z<89&&G.get.partner.cd>0,null,{timeout:60000});
    await q.keyboard.up('w');await q.keyboard.up('Space');
    assert.ok(await p.evaluate(()=>G.get.partner!==G.get.land&&G.get.land.pos.z===90));
    await q.screenshot({path:L.S+'/separate.png'});
    await q.click('#quit');await p.waitForFunction(()=>!G.get.partner);
    assert.deepEqual(errs,[]);console.log('separate OK');return;
  }
  await q.click('#vehicleList button:first-child');
  await q.screenshot({path:L.S+'/crew.png'});
  for(const mode of ['armor','dogfight','base']){
   if(mode!=='armor')await p.evaluate(mode=>{G.cfg.game=mode;G.launch()},mode);
   const yaw=await p.evaluate(()=>G.get.lookYaw);
   await q.mouse.move(355,195);await q.mouse.down();await q.mouse.move(415,196);await q.mouse.up();
   await p.waitForFunction(a=>Math.abs(G.get.lookYaw-a)>.1,yaw);
   await q.keyboard.down('Space');
   await p.waitForFunction(()=>G.get.fireReq>0||G.get.cd>0||G.get.shots.some(s=>s.own));
   await q.keyboard.up('Space');console.log(mode,'OK');
  }
  await q.click('#quit');await p.waitForFunction(async()=>!(await import('/src/game/loop.ts')).crewView.capture);
  assert.deepEqual(errs,[]);
 }finally{await b.close()}
})();
