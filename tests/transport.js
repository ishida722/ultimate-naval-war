// 輸送機と歩兵。m: menu2 menuh drop(撮影) rope land / simc simh（攻略の確認）
const L=require('./lib.js');const [,,m]=process.argv,c2=['menu2','drop','simc','air'].includes(m);(async()=>{const sim=m.startsWith('sim');const{b,p}=await L.open({viewport:sim?{width:320,height:200}:{width:1000,height:600}},{map:'island',plane:c2?'C-2':'CH-47J',kaiju:'off'});
if(m.startsWith('menu')){await p.click(`#pTr button[data-v="${c2?'C-2':'CH-47J'}"]`);await p.waitForTimeout(2500)}
else{await p.click('#go',{force:true});const o=await p.evaluate(m=>{const R=G.R.render;G.R.render=()=>{};const g=()=>G.get;let mxT=0;const st=(t,f)=>{for(let i=0;i<t*30&&G.get.state==='play';i++){f&&f(i/30);G.camera(.033,0);G.setLock();G.step(1/30);mxT=Math.max(mxT,G.get.troops.length)}};const calm=()=>{if(!m.startsWith('sim')){g().foes.concat(g().airs,g().tanks).forEach(e=>e.cd=99)}};const cam=(x,y,z,tx,ty,tz)=>{};
const bz=g().base.o.position.z,o={};G.go('air');
if(m==='simc'||m==='drop'||m==='air'){const c=g().craft;if(m==='air'){st(2,calm);G.look=.5}else{c.pos.set(0,70,bz+(m==='drop'?100:320));c.yaw=0;G.look=0;G.pit=0;g().key.fire=m==='drop'?0:1;
if(m==='drop'){st(.3,calm);g().key.fire=1;st(3.4,calm);o.n=g().troops.length}
else{let t=0;while(g().state==='play'&&t<240&&!(g().base.hp<=0)){st(1,()=>{const c=g().craft;if(!g().flying)return;G.look=Math.atan2(c.pos.x,c.pos.z-bz-10)+(Math.hypot(c.pos.x,c.pos.z-bz)<120?1.2:0);G.pit=(70-c.pos.y)*.01;g().key.fire=1});t++;if(t%30===0)o['t'+t]=[g().base.hp|0,g().troops.length,g().tanks.length,g().craft?.hp|0]}o.t=t;o.mxT=mxT}}}
else{const c=g().craft;c.auto=0;c.pos.set(20,m==='land'?14:24,bz+58+(m==='land'?0:0));c.yaw=0;G.look=0;c.on=false;c.v=0;c.spin=1;
if(m==='rope'){g().key.launch=1;st(3.2,calm);o.n=g().troops.length}
else if(m==='land'){g().key.sink=1;st(3,calm);o.on=c.on;o.y=c.pos.y;g().key.launch=1;st(4.2,calm);g().key.launch=0;o.n=g().troops.length}
else{g().key.launch=1;let t=0;while(g().state==='play'&&t<240&&!(g().base.hp<=0)){st(1,()=>{const c=g().craft;if(g().flying){c.hp=c.max;g().key.rise=c.pos.y<20?1:0;g().key.sink=c.pos.y>25?1:0}});t++;if(t%30===0)o['t'+t]=[g().base.hp|0,g().troops.length,g().tanks.length]}o.t=t;o.mxT=mxT}}
o.title=document.getElementById('endT').textContent;G.R.render=R;document.getElementById('msg').style.visibility='hidden';return o},m);console.log(m,JSON.stringify(o));await p.waitForTimeout(500)}
if(!sim)await p.screenshot({path:`${L.S}/tr_${m}.png`});await b.close()})()
