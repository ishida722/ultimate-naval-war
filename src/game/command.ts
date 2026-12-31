import { $, V } from '../core/util';
import { game, cur } from './state';
import { cfg, tkN } from '../data/config';
import { mkTroop, setCls } from './infantry';
import { control, dryLand } from './infantry-ai';
import { newCargo, tankSpot } from './transport';
import { poseTank } from './tanks';
import { landH } from '../world/base';
import { view } from './player';
import { say } from '../ui/message';

export function leaveSquad() {
  const t=game.land;
  if(!t?.me || game.IB) return;
  t.me=false;
  t.o.visible=true;
  game.land=t.storedVehicle;
  t.storedVehicle=null;
  game.riding=game.first=false;
  game.lookYaw=game.P.yaw;
  game.lastHud='';
  view();
}
function infantry(){
  if(game.tEnd || game.state!=='play' || cur().hp<=0) return;
  if(cur().troop) return leaveSquad();
  const t=game.troops.filter(t=>t.hp>0 && t.how==='walk')
    .sort((a,b)=>a.pos.distanceTo(cur().pos)-b.pos.distanceTo(cur().pos))[0];
  if(!t) return say('歩兵が着地するまで待とう');
  t.storedVehicle=game.land;
  const fraction=t.hp/t.max;
  setCls(t,cfg.sol);
  control(t);
  t.hp=t.max*fraction;
  view();
  say(t.name+'で出撃！ 「船へ」で戻れるよ');
}
function landArmy(){
  const c=game.P;
  if(game.tEnd || game.state!=='play' || c.hp<=0) return;
  if(c.unloaded || c.stat.kind!=='assault' || cur()!==c) return;
  const targets=game.ops?.bases ? game.ops.sites.map(s=>V(s.x,5,s.z)) : game.beach;
  const b=[...(targets||[])].sort((a,b)=>a.distanceTo(c.pos)-b.distanceTo(c.pos))[0];
  if(!b || b.distanceTo(c.pos)>245) return say('島の砂浜にもっと近づこう');
  const center=game.ops?.bases? b : game.base.o.position;
  const zone=b.clone().lerp(center,0.36);
  const yaw=Math.atan2(c.pos.x-center.x,c.pos.z-center.z);
  let n=0,m=0;
  for(let i=0;i<10;i++){
    const pos=tankSpot(zone,null,45);
    if (!pos) break;
    poseTank(newCargo('go',pos,yaw,tkN()));
    n++;
  }
  for(let i=0;i<500 && m<30;i++){
    const x=zone.x+Math.random()*80-40,z=zone.z+Math.random()*70-35;
    if(!dryLand(x,z)) continue;
    mkTroop(V(x,landH(x,z),z),'walk',yaw);
    m++;
  }
  c.unloaded=!!(n+m);
  if(c.unloaded && c.convoy) c.convoy.visible=false;
  say(c.unloaded?'上陸！ 車両'+n+'両・歩兵'+m+'人':'別の浜へ移動しよう',3);
}
export function commandHud(){
  const s=cur(), units=game.troops.length+game.atanks.length;
  $('landArmy').hidden=s!==game.P || s.stat.kind!=='assault' || s.unloaded || !(game.ops?.bases || cfg.game==='base');
  $('infantry').hidden=!!game.IB || !(game.ops?.bases || cfg.game==='base') ||
    !(s===game.P || game.riding) || !game.troops.length;
  const label=s.troop?'船へ':'歩兵操作';
  if($('infantry').textContent!==label) $('infantry').textContent=label;
  $('orders').hidden=!units;
  $('inside').hidden=s!==game.P || !s.ship || s.stat.boat || s.sub || s.hp<=0;
}
$('landArmy').onclick=landArmy;
$('infantry').onclick=infantry;
$('orders').onchange=()=>{
  game.order=$('orders').value;
  for(const t of [...game.troops,...game.atanks]) t.dt=0;
  say('部隊に命令！ '+(game.order||'自由行動'));
};
