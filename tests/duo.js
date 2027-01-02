// VITE_LOCAL_PEER=1 で localhost:9031 の PeerServer を使用。
const L=require('./lib'), assert=require('node:assert/strict');
(async()=>{
 if(!process.env.VITE_LOCAL_PEER)throw Error('Use local PeerServer');
 const duel=!!process.env.DUEL;
 const {b,p,errs}=await L.open({viewport:{width:844,height:390}});
 try{
  const q=await b.newPage({viewport:{width:844,height:390}});
  q.on('pageerror',e=>errs.push(e.message));
  q.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,160))});
  await q.route('https://fonts.*/**',r=>r.abort());
  if(process.env.RECONNECT)await require('./reconnect').watch(q);
  if(process.env.MATCH_TEST)await require('./matching').stallFirstAnswer(q);
  await q.goto(p.url());
  for(const t of [p,q]){await t.click('#orbit');if(duel)await t.click('#versus'); await t.click('#online')}
  await p.click('#host');
  await p.waitForFunction(()=>/\d{8}/.test(document.querySelector('#connection')?.textContent));
  if(process.env.MATCH_TEST)await require('./matching').wrongRoom(q);
  await q.fill('#code',(await p.innerText('#connection')).match(/\d{8}/)[0]);await q.click('#join');
  await q.waitForSelector('#pulse');if(duel)await q.waitForFunction(()=>document.querySelector('#task')?.textContent.includes('1 対 1'));
  if(process.env.RECONNECT)await require('./reconnect').interrupt(q);
  if(process.env.MATCH_TEST)assert.equal(await q.evaluate(()=>window.answers),2);
  await q.click('#pulse');
  await q.waitForFunction(()=>document.querySelector('#pulse')?.disabled);
  if(!duel)await q.click('#arena',{position:{x:200,y:100}});
  await q.waitForTimeout(600);await q.screenshot({path:L.S+(duel?'/duel.png':'/guest.png')});
  assert.match(await q.innerText('#life'),duel?/1P .*2P/:/HP/);
  if(duel){
   for(let i=0;i<5;i++){await q.waitForTimeout(3200);if(await q.isEnabled('#pulse'))await q.click('#pulse')}
   await q.waitForFunction(()=>document.querySelector('#task')?.textContent.includes('2P の勝ち'),null,{timeout:45000});
   assert.match(await p.innerText('#space aside'),/2P の勝ち/);
  }
  await q.click('#quit');await p.waitForSelector('#cancel');await p.click('#cancel');
  if(duel)await p.click('#versus');
  await p.click('#local');await p.keyboard.down('ArrowRight');await p.keyboard.press('Enter');
  await p.waitForFunction(()=>/援護[1-5]/.test(document.querySelector('#health')?.textContent));
  await p.keyboard.up('ArrowRight');await p.click('#hangar');await p.click('#leave');
  assert.deepEqual(errs,[]);console.log('duo OK');
 }finally{await b.close()}
})();
