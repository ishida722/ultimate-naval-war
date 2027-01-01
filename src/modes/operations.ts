import { chapter, storyResult } from './story';
import { mkKaiju } from '../game/kaiju';
import { blast } from '../render/particles';
import * as T from 'three';
import { $, PI, V, smooth } from '../core/util';
import { game } from '../game/state';
import { cfg, tkN } from '../data/config';
import { mkShip, mkPlane, mkTank } from '../game/spawn';
import { mkTroop } from '../game/infantry';
import { newCargo } from '../game/transport';
import { poseTank } from '../game/tanks';
import { shoot } from '../game/shots';
import { finish } from '../game/damage';
import { island } from '../world/terrain';
import { Kit } from '../models/kit';
import { steel } from '../render/materials';
import { say } from '../ui/message';

export const regions=['北アメリカ','南アメリカ','ヨーロッパ','アフリカ','アジア','オセアニア'];
export const operations:Record<string,string>={
  lab:'実験場（敵ゼロ）',
  story:'ストーリー　十番目の灯り',
  duel:'合体戦艦決戦 てんごう VS こくりゅう',
  ww1:'第一次世界大戦',ww2:'第二次世界大戦',city:'怪獣から都市を守れ',space:'宇宙戦争',
  islands:'島取り合戦',build:'基地建設',world:'世界征服',survive:'サバイバル',giant:'巨大戦艦討伐'
};
export const rules:Record<string,string>={
  lab:'敵も時間制限もなし！ 歩兵で伏せたり、戦車、船、航空機に乗り換えたりしてみよう。',
  story:'全3章。大和で港町を守り、てんごうで海底の謎を追おう！ 1人で出撃すると物語が始まるよ。',
  duel:'てんごうで黒い合体戦艦こくりゅうに挑もう！ 横を向けると900門で撃てるよ。',
  ww1:'ドレッドノートの砲撃戦！ 味方と一緒に敵の戦艦を全滅させよう。',
  ww2:'大和で出撃！ 敵の戦艦と戦闘機をすべて倒そう。',
  city:'海岸の基地と港町を守ろう！ C-2やCH-47Jで島に援軍を降ろせるよ。',
  space:'宇宙戦艦あまぎで出撃！ 敵の宇宙ステーションを破壊しよう。',
  islands:'青い島から出発！ 赤い島に近づいて「基地」で部隊を送り、2つの島を味方にしよう。',
  build:'港、砲台、滑走路、格納庫を建てよう。4つそろえて敵の船を全部倒せば勝ち！',
  world:'基地で研究して島を取ろう！ 敵の上陸を防ぎ、6地域を全部集めよう！',
  survive:'次々に来る敵と戦って、何秒生き残れるか挑戦！ 敵を倒すたびに船が少し回復。',
  giant:'味方の船と力を合わせ、全長500mの巨大戦艦「くろがね」を沈めよう！'
};
export function prepareOps() {
  const mode=cfg.game==='story' ? chapter().mode : cfg.game;
  if (!operations[mode]) return;
  const bases=['islands','build','world'].includes(mode);
  const region=mode==='world'?cfg.region:0;
  game.ops={mode,story:cfg.game==='story',bases,region,time:0,wave:0,sunk:0,coins:120,sites:[],next:0};
  game.base.hp=0;
  if(mode==='lab') {
    game.beach=[V(0,1,game.base.o.position.z+82)];
    return;
  }
  game.base.o.visible=false;
  game.base.o.position.z=-1800;
  game.beach=[];
  game.isles=[];
  const p=game.ops;
  p.scenario=['duel','ww1','ww2','city','space'].includes(mode);
  if (p.scenario) {
    if (mode!=='city') p.flagship=game.P.name;
    if (mode==='city') {
      const i=island(0,-245,185,6);
      p.dropZone=V(0,5,-134);
      i.h=(x,z)=>5-12*smooth(150,185,Math.hypot(x,z+245));
      game.isles.push(i);
    }
    if (mode==='duel'||mode==='ww1'||mode==='space') {
      game.world.remove(game.CV.o,game.CV.wake.m);
      game.CV=null;
    }
  }
  if(!bases) return;
  game.world.remove(game.CV.o,game.CV.wake.m);
  game.CV.o.visible=false;
  game.CV=null;
  const layout=[[-155,495],[160+region*13,120],[-245,-180-region*18]];
  for (const [x,z] of layout) {
    const site=island(x,z,98,6);
    site.h=(u,v)=>5-12*smooth(74,98,Math.hypot(u-x,v-z));
    game.isles.push(site);
    game.ops.sites.push({x,z,own:!game.ops.sites.length,buildings:[],cd:0,hold:0});
  }
}
function flag(site) {
  const k=new Kit();
  k.cyl(0,15,0,0.3,0.5,30,'#dbecf3');
  k.box(7,26,0,14,8,0.6,site.own?'#00bfff':'#ff4433');
  k.box(0,3,0,6,6,6,'#41596c');
  const o=k.mesh(steel);
  o.position.set(site.x,5,site.z);
  game.world.add(o);
  if(site.flag){game.world.remove(site.flag); site.flag.geometry.dispose();}
  site.flag=o;
}
function spawnFleet(name,x,z,ally=false) {
  const e=mkShip(name,!ally,x,z,ally?0:PI);
  e.pal=ally;
  (ally?game.pals:game.foes).push(e);
  return e;
}
function wave() {
  const p=game.ops;
  p.wave++;
  const n=Math.min(6,Math.ceil(p.wave/2));
  for(let i=0;i<n;i++) {
    const s=spawnFleet(i%2?'ビスマルク':'長門',(i-(n-1)/2)*165,-100-p.wave%3*100);
    s.hp=s.max=65+p.wave*24;
    s.power=1+0.13*p.wave;
  }
  if(p.wave>2 && game.airs.length<6) game.airs.push(mkPlane('F-16',true,V(0,110,-290),PI));
  p.next=p.time+Math.max(16,42-2*p.wave);
  say('第'+p.wave+'波が来た！',2);
}
export function startOps() {
  const p=game.ops;
  $('baseBtn').hidden=!p?.bases;
  $('yard').hidden=true;
  if(!p) return;
  if(p.mode==='lab') return;
  if(p.scenario) return scenario(p);
  if(p.bases) {
    for(const s of p.sites) {
      flag(s);
      if(s.own) continue;
      const t=mkTank('T-34',true,s.x+16,s.z+15,PI);
      t.hp=t.max=50;
      poseTank(t);
      game.tanks.push(t);
      for(const dx of [-16,0,16]) mkTroop(V(s.x+dx,5,s.z+32),'walk',PI,true);
    }
    game.beach=p.sites.slice(1).map(s=>V(s.x,5,s.z+72));
    spawnFleet('長門',5,-120);
    spawnFleet('ビスマルク',-440,-145);
    if(p.region>1) spawnFleet('長門',450,60);
    if(p.region>3) game.airs.push(mkPlane('F-16',true,V(0,80,-150),PI));
    $('baseBtn').onclick=()=>{ $('yard').hidden=!$('yard').hidden; if(!$('yard').hidden) yard(); };
  } else if(p.mode==='giant') {
    const big=p.boss=spawnFleet('大和',0,-110);
    const scale=125/big.L;
    big.o.scale.setScalar(scale);
    big.L=125;big.B*=scale;big.boss=true;big.name='くろがね';
    big.max=big.hp=2300;
    big.power=2.5;
    for(const x of [-190,190]) spawnFleet('長門',x,435,true);
  } else wave();
}
export function award(e) {
  const p=game.ops;
  if(!p || game.tEnd || !e.foe) return;
  p.coins+=e.ship?90:e.tank?35:e.troop?8:25;
  if(e.ship) p.sunk++;
  if(p.mode==='survive') game.P.hp=Math.min(game.P.max,game.P.hp+game.P.max*0.12);
}
const costs={主砲研究:80,装甲研究:70,港:40,砲台:50,滑走路:60,格納庫:50,戦艦:90,戦車:35,歩兵:15,戦闘機:55};
function build(s,kind) {
  const k=new Kit(), wall='#436278', cream='#e9debc', gold='#ffbd35';
  const o=new T.Group();
  let dx=0,dz=0;
  if(kind==='港'){
    dz=74;
    for(const x of [-12,12]) k.box(x,-1,0,7,4,57,wall);
    k.box(0,1,-24,32,2,8,cream);
    k.box(12,9,5,2,18,2,gold);
    k.box(5,18,5,21,2,2,gold);
  }else if(kind==='滑走路'){
    game.ops.airfield=s;
    document.querySelector<HTMLElement>('#modes [data-m=air]').hidden=false;
    dx=-39;
    k.box(0,0,0,19,0.5,94,'#303c47');
    for(let i=-39;i<=39;i+=8) k.box(0,0.3,i,1,0.1,4,'#ffffff');
    for(const x of [-9,9]) k.box(x,0.3,0,0.5,0.1,94,gold);
  }else if(kind==='格納庫'){
    dx=29;dz=-23;
    k.box(0,6,0,29,12,26,cream);
    k.box(0,12,0,31,1,29,wall);
    k.box(0,5,13,22,10,0.5,'#192839');
    for(const x of [-9,9]) k.box(x,5,13.5,1,10,1,gold);
  }else{
    dx=30;dz=27;
    k.cyl(0,3,0,8,10,6,wall);
    k.cyl(0,7,0,5,6,4,cream);
    for(const x of [-2,2]) k.cyl(x,9,-7,0.7,0.7,16,wall,PI/2+0.22);
    s.gun=o;
  }
  o.add(k.mesh(steel));o.position.set(s.x+dx,5,s.z+dz);
  game.world.add(o);
  if(kind==='滑走路') s.strip={o,hp:1,yaw:0,stat:{},runs:[0,1].map(()=>({a:V(0,0.4,40),b:V(0,0.4,-44),yaw:0}))};
  s.buildings.push(kind);
}
export function nearest(a=game.P.pos) {
  return [...game.ops.sites].sort((s,t)=>Math.hypot(s.x-a.x,s.z-a.z)-Math.hypot(t.x-a.x,t.z-a.z))[0];
}
const near=(s,e,r=91)=>Math.hypot(s.x-e.pos.x,s.z-e.pos.z)<r;
function buy(kind) {
  const p=game.ops;
  if(!p?.bases || game.state!=='play'||game.tEnd) return;
  const s=nearest(), price=costs[kind];
  if(!near(s,game.P,240)) return say('船を島の近くまで進めよう！');
  if(p.coins<price) return say('コインが足りないよ。少し待とう');
  const boats=game.pals.filter(o=>o.ship);
  if(kind==='主砲研究'||kind==='装甲研究'){
    if(!s.own||p.mode!=='world'||p[kind]) return;
    p[kind]=true;
    if(kind==='装甲研究'){
      const extra=game.P.max*0.4;
      game.P.max+=extra;
      game.P.hp+=extra;
    }
    p.coins-=price;
    say(kind==='装甲研究'?'耐久力が40％増えた！':'砲弾の威力が50％増えた！');
    return yard();
  }
  if(kind==='戦艦'){
    if(boats.length>=6) return say('味方の戦艦は6隻まで');
    spawnFleet('長門',s.x+55,s.z+141,true);
  }else if(kind==='戦闘機'){
    if(game.pals.length-boats.length>=6) return say('戦闘機は6機まで');
    game.pals.push(Object.assign(mkPlane('F-16',false,V(s.x-39,18,s.z+30),0),{pal:true}));
  }else if(kind==='戦車'||kind==='歩兵'){
    if(kind==='戦車' && game.atanks.length>=8 || kind==='歩兵' && game.troops.length>=27) return say('部隊がいっぱいだよ');
    const f=game.P.pos.clone().sub(V(s.x,0,s.z)).setY(0).normalize();
    const pos=V(s.x,5,s.z).addScaledVector(f,62);
    const yaw=Math.atan2(f.x,f.z);
    if(kind==='戦車') poseTank(newCargo('go',pos,yaw,tkN()));
    else for(const x of [-5,0,5]) mkTroop(pos.clone().add(V(x,0,0)),'walk',yaw);
  }else build(s,kind);
  p.coins-=price;
  say(kind+'を配置したよ！',1.4);
  yard();
}
function yard() {
  const p=game.ops,s=nearest(), b=s.buildings;
  const el=$('yard');
  el.replaceChildren();
  const title=document.createElement('strong');
  title.id='balance';
  title.textContent='島 '+(p.sites.indexOf(s)+1)+'　'+Math.floor(p.coins)+'コイン';
  el.append(title);
  const items=s.own?['港','砲台','滑走路','格納庫'].filter(n=>!b.includes(n)):[];
  if(s.own && p.mode==='world'){
    for(const k of ['主砲研究','装甲研究']) if(!p[k]) items.push(k);
    if(!b.includes('格納庫')) items.push('歩兵');
  }
  if(s.own && b.includes('港')) items.push('戦艦');
  if(s.own && b.includes('滑走路')) items.push('戦闘機');
  if(!s.own||b.includes('格納庫')) items.push('戦車','歩兵');
  for(const kind of items){
    const btn=document.createElement('button');
    btn.textContent=kind+' '+costs[kind];
    btn.dataset.buy=kind;
    btn.onclick=()=>{if(s===nearest()) buy(kind); else yard();};
    el.append(btn);
  }
  const info=document.createElement('small');
  info.textContent=!near(s,game.P,240)?'船で島に近づこう':s.own?'港で船、滑走路で飛行機、格納庫で陸上部隊を作れるよ':'歩兵か戦車を送り、敵を倒して3秒守ろう';
  el.append(info);
  p.panelKey=p.sites.indexOf(s)+':'+s.own+':'+near(s,game.P,240);
}
export function stepOps(dt:number) {
  const p=game.ops;
  if(!p||game.tEnd||game.state!=='play')return;
  if(p.mode==='lab')return;
  p.time+=dt;
  if(p.mode==='city') {
    p.radar.rotation.y+=dt*1.6;
    if(!game.kj || game.kj.hp<=0) return finish(true);
    if(game.kj.fire && !p.firing) {
      const block=p.blocks.pop();
      blast(block.position,2);
      block.visible=false;
      say('街が攻撃された！ 残り'+p.blocks.length+'区画');
      if(!p.blocks.length) finish(false);
    }
    p.firing=!!game.kj.fire;
    return;
  }
  if(p.scenario && !p.boss) {
    if(!game.foes.length && !game.airs.length) finish(true);
    return;
  }
  if(p.boss) {if(p.boss.hp<=0)finish(true);return;}
  if(!p.bases){
    if(!game.foes.length || (p.time>p.next && game.foes.length<8))wave();
    return;
  }
  if(p.mode==='world') {
    counterattack(p,dt);
    if(game.tEnd)return;
  }
  p.coins+=dt*p.sites.filter(s=>s.own).length*2;
  for(const s of p.sites){
    if(!s.own){
      const clear=![...game.men,...game.tanks].some(e=>near(s,e));
      const troops=[...game.atanks.filter(t=>t.st==='go'),...game.troops,...(game.land?.tank||game.land?.robot?[game.land]:[])];
      s.hold=clear && troops.some(e=>e.hp>0&&near(s,e)&&(!e.how||e.how==='walk')) ? s.hold+dt : 0;
      if(s.hold>=3){s.own=true;s.hold=0;if(s.strip)p.airfield=s;flag(s);p.coins+=100;say('島を取った！ 100コイン獲得！');}
    }
    if(s.own && s.gun && (s.cd-=dt)<=0){
      const at=s.gun.position;
      const t=game.foes.find(e=>e.pos.distanceTo(at)<500);
      if(t){
        const from=at.clone().add(V(0,10,0));
        s.gun.rotation.y=Math.atan2(from.x-t.pos.x,from.z-t.pos.z);
        shoot(from,t.pos.clone().add(V(0,3,0)),true,30,true,0.006);
        s.cd=2.5;
      }
    }
  }
  if(!$('yard').hidden){
    const s=nearest();
    if(p.panelKey!==p.sites.indexOf(s)+':'+s.own+':'+near(s,game.P,240))yard();
    $('balance').textContent='島 '+(p.sites.indexOf(s)+1)+'　'+Math.floor(p.coins)+'コイン';
  }
  const won=p.mode==='build'? p.sites.some(s=>s.buildings.length===4)&&!game.foes.length : p.sites.every(s=>s.own);
  if(won)finish(true);
}
export function opsResult(win:boolean) {
  if (game.ops.story) return storyResult(win);
  const p=game.ops;
  if(p.mode==='world' && win) {
    cfg.territory |= 1<<p.region;
    try {localStorage.setItem('unw',JSON.stringify(cfg));}catch{}
  }
  const survival=p.mode==='survive';
  if(survival) {
    cfg.record=Math.max(cfg.record,Math.floor(p.time));
    try {localStorage.setItem('unw',JSON.stringify(cfg));}catch{}
  }
  $('endT').textContent=survival?'第'+p.wave+'波まで生存':win?(p.mode==='world'&&cfg.territory===63?'世界征服達成！':'勝利'):'敗北';
  $('endS').textContent=survival?`${Math.floor(p.time)}秒　記録 ${cfg.record}秒　撃沈 ${p.sunk}隻`:
    (p.mode==='world'?regions[p.region]+'　':'')+operations[p.mode]+'　撃沈 '+p.sunk+'隻';
}

function scenario(p) {
  if (p.mode==='duel') {
    const rival=p.boss=spawnFleet(game.P.name,0,0);
    rival.name='十隻合体戦艦 こくりゅう';
    rival.boss=true;
    rival.hp=rival.max=game.P.max;
    rival.cd=7;
    return;
  }
  if (p.mode==='city') {
    p.blocks=[];
    const cols=6, rows=4;
    p.total=cols*rows;
    for (let i=0;i<p.total;i++) {
      const cx=i%cols-2.5, cz=Math.floor(i/cols)-1.5;
      const downtown=Math.abs(cx)<1 && Math.abs(cz)<1;
      const k=new Kit();
      k.box(0,0.2,0,36,0.4,37,'#3f4952');
      for(const x of [-8,8]) {
        const h=14+(i*13+x+8)%36+(downtown?42:0);
        k.box(x,h/2,0,13,h,18,downtown?'#31668b':['#496687','#767889','#596f78'][i%3]);
        for(let y=4;y<h;y+=4) k.box(x,y,0,10,1,18.2,'#ffe091');
        k.cyl(x,h+2,0,0.2,0.3,5,'#ffffff');
      }
      const block=k.mesh(steel);
      block.position.set(cx*40,5,-245+cz*41);
      p.blocks.push(block);
      game.world.add(block);
    }
    const base=new Kit();
    base.box(0,0.15,0,142,0.3,32,'#555f60');
    for(const x of [-52,52]){
      base.box(x,5,-4,30,10,18,'#636f50');
      base.box(x,10,-4,32,1,20,'#3b493a');
      base.box(x,4,5.1,22,8,0.4,'#263238');
      for(const side of [-1,1]) base.box(x+side*12,7,5.3,1,1,1,'#ffc94d');
    }
    base.cyl(0,10,-7,3,5,20,'#7d855d');
    base.box(0,21,-7,12,4,10,'#234554');
    base.box(0,24,-7,14,2,12,'#596749');
    base.cyl(0,28,-7,0.5,0.5,7,'#cccccc');
    for(let x=-30;x<=30;x+=6) base.box(x,0.34,0,3,0.05,0.6,'#ffffff');
    const station=base.mesh(steel);
    station.position.copy(p.dropZone);
    game.world.add(station);
    const radar=new Kit();
    radar.box(0,0,0,14,5,1,'#d1d9d2');
    for(let x=-6;x<=6;x+=2) radar.box(x,0,0,0.3,5,1.4,'#485c53');
    p.radar=radar.mesh(steel);
    p.radar.position.copy(p.dropZone).add(V(0,32,-7));
    game.world.add(p.radar);
    for(const x of [-26,26]){
      const tank=newCargo('go',p.dropZone.clone().add(V(x,0,10)),PI,'10式戦車');
      tank.guardPost=true;
      poseTank(tank);
    }
    game.kj=mkKaiju(0,120,0);
    game.P.pos.set(-140,0,320);
    return;
  }
  if(p.mode==='space'){
    const stars=[];
    for(let i=0;i<5500;i++) stars.push(...V().randomDirection().multiplyScalar(2900).toArray());
    game.world.add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),
      new T.PointsMaterial({color:0xc6eeff,size:6,fog:false})));
    const planet=new T.Mesh(new T.SphereGeometry(510,48,32),new T.MeshBasicMaterial({color:0x285386,fog:false}));
    planet.position.set(-810,240,-1750);
    const ring=new T.Mesh(new T.RingGeometry(600,775,72),new T.MeshBasicMaterial({color:0x899ac9,side:T.DoubleSide,fog:false}));
    ring.rotation.x=1.28;
    ring.rotation.z=0.3;
    planet.add(ring);
    game.world.add(planet);
    const station=p.boss=spawnFleet('ビスマルク',0,-110);
    station.name='宇宙ステーション';
    station.hp=station.max=1550;
    station.station=station.boss=true;
    station.o.scale.setScalar(1.8);
    station.L*=1.8; station.B*=1.8;
    const k=new Kit();
    for(const side of [-1,1]) {
      k.box(side*27,3,0,54,2,2,'#a4bed9');
      for(let i=0;i<7;i++) k.box(side*(14+i*6),4,0,5.6,1,24,'#286bdd');
    }
    k.cyl(0,11,0,4,8,20,'#abcdef');
    k.cyl(0,20,0,6,6,2,'#ff4735');
    station.o.add(k.mesh(steel));
    game.P.pos.y=55;
    for(const x of [-175,175]) spawnFleet('空飛ぶ戦艦空母 てんらい',x,20).pos.y=28;
    return;
  }
  const first=p.mode==='ww1';
  for (const x of [-170,0,170]) spawnFleet(first?'ドレッドノート':x?'ビスマルク':'アイオワ',x,x?0:-120);
  for(const x of [-150,150]) spawnFleet(first?'ドレッドノート':'金剛',x,355,true);
  if(!first) for(const x of [-135,135]) game.airs.push(mkPlane('P-51',true,V(x,100,30),PI));
  p.total=game.foes.length+game.airs.length;
}

function counterattack(p,dt){
  if(p.time>=(p.nextRaid??50) && !p.raid){
    p.nextRaid=p.time+65;
    const owned=p.sites.filter(s=>s.own);
    if(!owned.length) return finish(false);
    const s=owned.at(-1);
    const boat=p.raid=spawnFleet('巨大揚陸艦 おおなみ',s.x,s.z-330);
    boat.raid=s;
    boat.hp=boat.max=100;
    say('島'+(p.sites.indexOf(s)+1)+'に敵の揚陸艦！ 上陸前に止めよう',4);
  }
  const boat=p.raid;
  if(boat && (boat.hp<=0 || !game.foes.includes(boat))) p.raid=null;
  else if(boat && boat.pos.z>=boat.raid.z-110){
    const s=boat.raid;
    game.world.remove(boat.o,boat.wake.m);
    game.foes.splice(game.foes.indexOf(boat),1);
    p.raid=null;
    for(let i=-2;i<=2;i++) mkTroop(V(s.x+6*i,5,s.z-51),'walk',PI,true);
    say('敵が上陸した！ 島を守ろう！',3);
  }
  for(const s of p.sites){
    if(!s.own) continue;
    const invaders=game.men.some(t=>near(s,t));
    const guard=game.troops.some(t=>t.how==='walk'&&near(s,t)) ||
      game.atanks.some(t=>t.st==='go'&&near(s,t)) || game.land?.tank && near(s,game.land);
    s.lost=invaders&&!guard?(s.lost||0)+dt:0;
    if(s.lost>=10){
      s.own=false;
      s.lost=s.hold=0;
      flag(s);
      if(p.airfield===s) p.airfield=p.sites.find(t=>t.own&&t.strip);
      say('島を取られた！ 部隊を送って取り返そう',3);
      if(!p.sites.some(t=>t.own)) return finish(false);
    }
  }
}
