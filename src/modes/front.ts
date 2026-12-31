import * as T from 'three';
import { $, PI, V } from '../core/util';
import { cfg } from '../data/config';
import { game, cur } from '../game/state';
import { mkPlane, mkShip } from '../game/spawn';
import { mkTroop, setCls } from '../game/infantry';
import { control } from '../game/infantry-ai';
import { newCargo } from '../game/transport';
import { poseTank } from '../game/tanks';
import { landH } from '../world/base';
import { aimGuns, moveShip, recoil } from '../game/ship-motion';
import { boom } from '../audio/sound';
import { blast, muzzle } from '../render/particles';
import { skin } from '../render/materials';
import { bombG } from '../game/shots';
import { finish, hurt } from '../game/damage';
import { say } from '../ui/message';

export function startFront() {
  game.front = true;
  game.beach = [];
  game.CV = null;
  game.P.o.visible = true;
  game.P.pos.set(-375,0,100);
  game.P.yaw = -1.28;
  game.P.cd = 0;
  $('support').disabled = false;
  $('support').textContent = '援護砲撃';
  const role = cfg.frontRole;
  for (const foe of [false,true]) {
    const side = foe ? -1 : 1;
    for (let i=0; i<10; i++) {
      const x = (i-4.5)*10, z = side*(i%2 ? 44 : 54);
      const t = mkTroop(V(x,landH(x,z),z),'walk',foe ? PI : 0,foe);
      if (t.cls === 'radio') t.sup = foe ? 6 : 4;
    }
    for (let i=0; i<5; i++) {
      if (!foe && role === 'air' && i===4) continue;
      const bomber = i<2;
      const a = mkPlane(bomber ? 'B-29' : 'F-16',foe,V((i-2)*64,72+i*9,side*(185+i*26)),foe ? PI : 0);
      a.pal = !foe;
      if (bomber) a.run = { phase: i*PI + (foe ? 1 : 0), side, cooldown: 1+i*2 };
      (foe ? game.airs : game.pals).push(a);
    }
  }
  for (const x of [-54,-25,0,25,54]) {
    if (!x && role==='tank') continue;
    const t = newCargo('go',V(x,6, x ? 72 : 90),0,'T-34');
    t.hp = t.max = 95;
    poseTank(t);
  }
  if (role==='inf') {
    game.IB = {me:0,lost:0,sw:0};
    setCls(game.troops[5],cfg.sol);
    control(game.troops[5]);
  } else if (role==='air') {
    game.flying = true;
    game.craft = mkPlane(cfg.plane,false,V(0,80,235),0);
    if (game.craft.stat.heli) game.craft.v = 0;
    game.pitch = -0.23;
  } else if (role==='ship') {
    game.P.pos.set(-320,0,115);
    game.P.yaw = game.lookYaw = -1.22;
    game.foes.push(mkShip(cfg.frontShip==='大和' ? 'ビスマルク' : '大和',true,-305,-285,PI));
  }
}

const warnings = [0x00dfff,0xff3527].map(color=>new T.MeshBasicMaterial({
  color,side:T.DoubleSide,transparent:true,opacity:0.86,depthWrite:false
}));

// 空襲と砲撃は狙った場所を固定する。輪の外へ走れば回避できる。
export function strike(foe:boolean, from:T.Vector3, target:T.Vector3, bomb:boolean) {
  const to = target.clone();
  to.y = landH(to.x,to.z);
  const radius = bomb ? 13 : 10;
  const geo = new T.RingGeometry(radius-1,radius,48).rotateX(-PI/2);
  const points = geo.attributes.position;
  for(let i=0;i<points.count;i++)
    points.setY(i,landH(to.x+points.getX(i),to.z+points.getZ(i))-to.y+0.4);
  const ring = new T.Mesh(geo,warnings[+foe]);
  ring.position.copy(to);
  const shell = new T.Mesh(bombG,bomb ? skin : warnings[+foe]);
  shell.position.copy(from);
  game.world.add(ring,shell);
  if (foe && cur().pos.distanceTo(to)<radius+8) say('赤い輪から離れて！',1.7);
  const duration = bomb ? 2 : 2.6;
  let elapsed = 0;
  return (dt:number) => {
    elapsed += dt;
    const u = Math.min(1,elapsed/duration);
    shell.position.lerpVectors(from,to,u);
    shell.position.y += (bomb ? from.y-to.y : 260)*u*(1-u);
    shell.lookAt(to);
    ring.visible = u<0.6 || Math.sin(u*45)>-0.5;
    if (u<1) return true;
    game.world.remove(ring,shell);
    geo.dispose();
    blast(to,1.15);
    const units = foe ? [...game.atanks,...game.troops,...(game.land?.tank ? [game.land] : [])]
      : [...game.tanks,...game.men];
    for (const e of units) {
      const d = Math.hypot(to.x-e.pos.x,to.z-e.pos.z);
      if (d<radius && !game.tEnd) hurt(e,(bomb ? 24 : 16)*(1-d/radius),!foe);
    }
    return false;
  };
}

// 爆撃機は地上部隊を横切る楕円を飛び、旋回して次の攻撃に戻る。
export function flyBomber(a,dt:number) {
  const r = a.run;
  r.phase += dt*0.36;
  const x = Math.sin(r.phase), z = Math.cos(r.phase);
  a.pos.set(180*x,68+12*x*x+(a.foe?14:0),r.side*74*z);
  a.vel.set(180*z,24*x*z,-r.side*74*x).multiplyScalar(0.36);
  a.yaw = Math.atan2(-a.vel.x,-a.vel.z);
  a.o.position.copy(a.pos);
  a.o.rotation.set(0,a.yaw,r.side*x*0.45);
  for (const p of a.props || []) p.rotation.z -= dt*34;
  r.cooldown -= dt;
  if (game.tEnd || r.cooldown>0 || z>-0.55) return;
  const ahead = a.pos.clone().addScaledVector(a.vel,1.65);
  const targets = a.foe ? [...game.atanks,...game.troops,...(game.land?.tank?[game.land]:[])] : [...game.tanks,...game.men];
  const t = targets.sort((a,b)=>a.pos.distanceToSquared(ahead)-b.pos.distanceToSquared(ahead))[0];
  if (!t || Math.hypot(t.pos.x-ahead.x,t.pos.z-ahead.z)>62) return;
  r.cooldown = 10;
  game.strikes.push(strike(a.foe,a.pos.clone(),t.pos,true));
}

export const HOLD_SECONDS = 30;
export function checkFront(dt: number) {
  if (game.tEnd || game.state !== 'play') return;
  if (game.IB && !game.troops.length) return finish(false);
  if (game.tanks.length || game.men.length || game.foes.length) return;
  if (!game.airs.length) return finish(true);
  if (!game.frontHold) say('あと30秒守ろう！ 敵機を全部落としても勝ち！', 3);
  game.frontHold += dt;
  if (game.frontHold >= HOLD_SECONDS) finish(true);
}

export function frontTarget(a) {
  // 空の敵がいなくなっても、地上部隊を航空機の一覧に加えない。
  const air = a.foe ? [...game.pals, ...(game.flying ? [game.craft] : [])] : game.airs;
  const targets = air.length ? air : a.foe
    ? [...game.atanks, ...game.troops, ...(game.land?.tank ? [game.land] : [])]
    : [...game.tanks, ...game.men];
  let nearest = null, distance = Infinity;
  for (const target of targets) {
    const d = target.pos.distanceToSquared(a.pos);
    if (target.hp > 0 && d < distance) {
      nearest = target;
      distance = d;
    }
  }
  return nearest;
}

export function requestSupport() {
  const s = game.P;
  if (!game.front || game.state !== 'play' || game.tEnd || cur()===s || s.cd>0) return;
  const me = cur();
  const t = game.lock?.hp>0 && (game.lock.tank || game.lock.troop) ? game.lock :
    [...(game.tanks.length ? game.tanks : game.men)].sort((a,b)=>a.pos.distanceTo(me.pos)-b.pos.distanceTo(me.pos))[0];
  if (!t) return say('地上の敵はもういないよ！', 1.5);
  s.support = t.pos.clone();
  s.cd = 12;
  $('support').disabled = true;
  say(s.name+'に砲撃をお願いしたよ！',1.6);
}

export function stepSupport(dt:number) {
  const s = game.P;
  if (cur()===s) return;
  moveShip(s,s.pos.x < -302 ? 1 : 0,0,12,dt);
  recoil(s,dt);
  s.cd = Math.max(0,s.cd-dt);
  const button = $('support');
  const label = s.cd>0 ? '砲撃まで '+Math.ceil(s.cd)+'秒' : '援護砲撃';
  if (button.textContent!==label) button.textContent=label;
  button.disabled = s.cd>0;
  const at = s.support;
  if (!at) return;
  aimGuns(s,at,dt);
  const turret=s.turrets.find(t=>t.ok);
  if (!turret) return;
  s.support = null;
  const from = turret.bm.localToWorld(V(0,0,-turret.len));
  muzzle(from,at.clone().sub(from).normalize(),1.5);
  boom(from,0.8,'gun');
  turret.bm.z0 = turret.bm.z0 ?? turret.bm.position.z;
  turret.kick = 1;
  for (const x of [-6,0,6]) game.strikes.push(strike(false,from,at.clone().add(V(x,0,0)),false));
}
