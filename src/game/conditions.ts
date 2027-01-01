import { $, calm, V } from '../core/util';
import { cfg } from '../data/config';
import { game, cur } from './state';
import { clock, scene, sun } from '../render/scene';
import { swell, haze } from '../render/sea';
import { say } from '../ui/message';
import { hurt } from './damage';
import { smoke } from '../render/particles';
import { boom } from '../audio/sound';

let sky = 'clear', lastThunder = 0;
export function weather(active: boolean) {
  sky = active ? cfg.weather : 'clear';
  lastThunder = clock.value;
  swell.value = sky === 'waves' ? 3.5 : sky === 'storm' ? 2 : 1;
  haze.value = sky === 'storm' ? 0.00135 : sky === 'snow' ? 0.0011 : sky === 'night' ? 0.00085 : 0.00055;
  if (scene.fog && 'density' in scene.fog) scene.fog.density = haze.value;
  sun.intensity = scene.userData.sunlight = sky==='storm' ? 1.15 : sky==='snow' ? 1.8 : sky==='night' ? 0.72 : 3.4;
  applyWeather();
}
export function applyWeather() {
  $('view').style.filter = sky === 'night' ? 'brightness(.52) saturate(.64) sepia(.3) hue-rotate(165deg)' :
    sky === 'storm' ? 'brightness(.7) saturate(.5)' : sky === 'snow' ? 'saturate(.48) brightness(1.12)' : '';
}

export function drawWeather(ctx: CanvasRenderingContext2D) {
  if (sky !== 'snow' && sky !== 'storm') return;
  const snow = sky === 'snow', time = clock.value, w = game.W, h = game.H;
  ctx.save();
  if (!snow && time-lastThunder>9) {
    lastThunder = time;
    boom(cur().pos,0.45,'gun');
  }
  if (!snow && time-lastThunder<0.45 && !calm) {
    ctx.fillStyle = 'rgba(185,212,255,' + (0.23*(1-(time-lastThunder)/0.45)) + ')';
    ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#cceeff';
    ctx.lineWidth=2;
    ctx.beginPath();
    const x = w*(0.5+0.32*Math.sin(lastThunder));
    ctx.moveTo(x,0);
    ctx.lineTo(x-42,h*0.16); ctx.lineTo(x-21,h*0.14); ctx.lineTo(x-70,h*0.32);
    ctx.stroke();
  }
  ctx.strokeStyle=snow?'#ffffffcc':'#d2ebff80';
  ctx.beginPath();
  for(let i=0;i<(calm?60:250);i++){
    const x=(i*271.71+time*(snow?20:170))%w;
    const y=(i*123.17+time*(snow?35+i%55:620+i%140))%h;
    if(snow) { ctx.fillStyle='#fff9'; ctx.fillRect(x,y,1+i%3,1+i%3); }
    else {ctx.moveTo(x,y); ctx.lineTo(x+4,y+17);}
  }
  ctx.stroke();
  ctx.restore();
}

export function damagePart(e, before:number) {
  if (e.hp<=0 || game.tEnd) return;
  if (e.belt && before>e.max*0.45 && e.hp<=e.max*0.45) {
    e.trackTime=5;
    e.belt.position.set(0.75,-0.15,0.6);
    e.belt.rotation.y=0.26;
    if(e===cur()) say('キャタピラが外れた！ 5秒で修理');
  }
  if(!e.ship || e.sub || e.stat.liner || e.stat.boat || e.carrier) return;
  if(before>e.max*0.6 && e.hp<=e.max*0.6 && e.turrets?.length>1) {
    const t=e.turrets.at(-1);
    t.broken=true;
    t.bm.rotation.x=-0.38;
    t.ok=false;
    if(e===cur()) say('砲塔が1基壊れた！');
  }
  if(before>e.max*0.25 && e.hp<=e.max*0.25 && !e.leak) {
    e.leak=0.01;
    if(e===cur()) say('浸水！ 「応急修理」を押そう',4);
  }
}

function repair(s) {
  s.leak=0;
  for(const t of s.turrets || []) t.broken=false;
}
function prize() {
  if (cur()!==game.P || game.P.pos.y>5 || game.P.depth>1 || game.ops?.boss || game.DM || game.FT || game.ES || game.FL || game.front || game.tankCount || game.airCount) return;
  return game.foes.find(e=>!e.raid && !e.sub && !e.boss && e.hp>0 && e.hp<=e.max*0.35 && e.pos.distanceTo(game.P.pos)<85);
}
export function initRepairs() {
  $('fixHull').hidden=$('boardShip').hidden=true;
  $('fixHull').onclick=()=>{
    if(game.state!=='play'||game.tEnd) return;
    const s=cur();
    if(!s.ship || s.repairWait>0) return;
    repair(s);
    s.repairWait=24;
    say('応急修理が終わったよ！');
  };
  $('boardShip').onclick=()=>{
    const target=prize();
    if(!target || game.tEnd || game.state!=='play') return;
    const old=game.P;
    game.foes.splice(game.foes.indexOf(target),1);
    target.foe=false;
    target.hp=target.max*0.55;
    repair(target);
    target.tg=null;
    target.captured=true;
    if(game.ops) {game.ops.coins+=90; game.ops.sunk++;}
    game.P=target;
    old.pal=true;
    old.captured=false;
    if(game.ops?.bases && !game.ops.airfield) document.querySelector<HTMLElement>('#modes [data-m=air]').hidden=true;
    old.cd=2;
    game.pals.push(old);
    game.lock=null;
    game.lookYaw=target.yaw;
    game.lastHud='';
    $('boardShip').hidden=true;
    document.querySelector('#modes [data-m=ship]').textContent='戦艦';
    say(target.name+'に乗り込んだ！ 元の船も味方として戦うよ',3);
  };
}
export function stepRepairs(dt:number) {
  for(const s of [game.P,...game.foes,...game.pals]){
    if (!s.ship || s.hp<=0) continue;
    if (s.repairWait>0) s.repairWait-=dt;
    if (s.hp>s.max*0.65) repair(s);
    if (s.leak) {
      s.leak+=dt;
      hurt(s,s.max*dt/120,true);
      if(game.tEnd) return;
    }
    for (const t of s.turrets || []) if(t.broken && Math.random()<dt*3)
      smoke.put(t.g.localToWorld(V(0,1,0)),V(0,3,0),2,1,4,[0.1,0.1,0.1],0.55);
  }
  const me=cur();
  const fix=$('fixHull');
  fix.hidden=!(me.ship && (me.leak || me.turrets?.some(t=>t.broken)));
  if(!fix.hidden) {
    fix.disabled=me.repairWait>0;
    fix.textContent=fix.disabled?'修理 '+Math.ceil(me.repairWait)+'秒':'応急修理';
  }
  $('boardShip').hidden=!prize();
}
