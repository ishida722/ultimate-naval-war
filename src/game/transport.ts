import * as T from 'three';
import {
  V,
  abs,
  atan2,
  clamp,
  dirOf,
  exp,
  hypot,
  lerp,
  max,
  min,
  random,
  rnd,
  sin,
  smooth,
  toward,
  wrap,
} from '../core/util';
import { tkN } from '../data/config';
import { sea } from '../render/sea';
import { wire } from '../render/materials';
import { vehShot } from './weapons';
import { boom } from '../audio/sound';
import { landH, solid } from '../world/base';
import { jit, smoke, splash, tmp, tv } from '../render/particles';
import { game, cur } from './state';
import { say } from '../ui/message';
import { mkTank } from './spawn';
import { mkTroop, TROOPMAX, canopyM, clearShot, manKit } from './infantry';
import { dryLand, overIsle } from './infantry-ai';
import { aimTank, moveTank, poseTank } from './tanks';

/* ---------- 戦車の輸送 ---------- */
// atanks=送り込んだ味方の戦車。st: sling=ヘリでつり下げ中、para=落下傘、fall=落下中、go=自動で戦闘中
export const ATMAX = 4;
export function newCargo(st, p, yaw, nm = tkN()) {
  const t = mkTank(nm, false, p.x, p.z, yaw);
  t.ally = true;
  t.max *= 1.7;
  t.hp = t.max;
  t.st = st;
  t.pos.copy(p);
  t.o.position.copy(p);
  t.fy = 0;
  game.atanks.push(t);
  return t;
}
const freeAt = (x, z, t) =>
  landH(x, z) > (abs(x - game.base.o.position.x) < 78 ? 2.8 : 0.9) &&
  !solid(x, z, 3.4) &&
  ![...game.tanks, game.land, ...game.atanks].some(o => o && o !== t && hypot(o.pos.x - x, o.pos.z - z) < 9);
export function tankSpot(p, t?, R = 1e9) {
  if(game.ops?.dropZone && R>=99) return tankSpot(game.ops.dropZone,t,28);
  let b = null,
    bd = 1e9;
  for (let i = 0; i < 120; i++) {
    const x = R < 99 ? p.x + rnd(-R, R) : game.base.o.position.x + rnd(-125, 125),
      z = R < 99 ? p.z + rnd(-R, R) : game.base.o.position.z + rnd(-50, 80);
    if (
      !freeAt(x, z, t) ||
      landH(x, z) > 20 ||
      abs(landH(x + 4, z) - landH(x - 4, z)) > 4 ||
      abs(landH(x, z + 4) - landH(x, z - 4)) > 4
    )
      continue;
    const d = hypot(x - p.x, z - p.z);
    if (d < bd) {
      bd = d;
      b = V(x, 0, z);
    }
  }
  return b;
}
function parachuteTank(c, p, to) {
  const t = newCargo('para', p, c.yaw);
  t.to = to;
  t.vel.copy(c.vel).multiplyScalar(0.5);
  t.age = 0;
  const g = (t.ch = new T.Group()),
    G = manKit(false);
  for (const [x, z] of [
    [-4.6, 2],
    [4.6, 2],
    [0, -5],
  ]) {
    const q = new T.Group(),
      m = new T.Mesh(G.cp, canopyM);
    m.castShadow = true;
    q.add(m, new T.LineSegments(G.ln, wire));
    q.position.set(x, 12.5, z);
    q.scale.setScalar(2);
    q.rotation.set(z * 0.03, 0, -x * 0.03);
    g.add(q);
  }
  game.world.add(g);
  say(`${tkN()}を投下！`, 2);
  boom(p, 0.5, 'drop');
}

export function carrierDrop(tank: boolean) {
  const c = game.P;
  if (game.ops?.mode==='space' || game.state !== 'play' || game.tEnd || cur() !== c || !c.stat.airdrop || c.hp <= 0) return;
  if ((tank ? c.vehicleWait : c.squadWait) > 0) return;
  const h = landH(c.pos.x, c.pos.z);
  if (h < 1) return say('島の上まで飛んでから投下しよう');
  if (c.pos.y - h < 25) return say('もう少し上昇してから投下しよう');
  if (tank) {
    if (game.atanks.length >= ATMAX) return say('味方の戦車がいっぱいだよ');
    const to = tankSpot(c.pos, null, 18);
    if (!to) return say('戦車を降ろせる広い場所へ移動しよう');
    parachuteTank(c, c.o.localToWorld(V(0, -7, 3)), to);
    c.vehicleWait = 14;
    c.deckTank.visible = false;
    return;
  }
  if (game.troops.length >= TROOPMAX) return say('味方の歩兵がいっぱいだよ');
  let count = 0;
  for (const z of [-9, 0, 9]) {
    for (const x of [-6, 6]) {
      if (game.troops.length >= TROOPMAX) break;
      const p = c.o.localToWorld(V(x, -7, z));
      if (!dryLand(p.x, p.z) || p.y < landH(p.x,p.z) + 12) continue;
      mkTroop(p, 'para', c.yaw, false, V(p.x, 0, p.z));
      count++;
    }
  }
  if (!count) return say('歩兵を降ろせる広い場所へ移動しよう');
  c.squadWait = 10;
  boom(c.pos, 0.4, 'drop');
  say('歩兵' + count + '人が降下！');
}

export function stepCarrierDrop(dt: number) {
  const c = game.P;
  if (!c.stat.airdrop) return;
  c.vehicleWait = max(0, (c.vehicleWait || 0) - dt);
  c.squadWait = max(0, (c.squadWait || 0) - dt);
  c.deckTank.visible = !c.vehicleWait;
}

export function cargo() {
  const c = game.craft;
  if (!c.stat.heli) {
    if (!overIsle(c)) return (say('島の上で戦車を投下しよう', 1.8), 1);
    if (game.atanks.length >= ATMAX) return (say(`味方の戦車は${ATMAX}両まで`, 1.6), 1);
    const p = c.o.localToWorld(V(0, -1.6, 11)),
      to = tankSpot(p);
    if (!to) return 1;
    parachuteTank(c, p, to);
    return 14;
  }
  if (c.sling) {
    const t = c.sling,
      h = landH(t.pos.x, t.pos.z);
    if (!freeAt(t.pos.x, t.pos.z, t) && !tankSpot(t.pos, t, 14))
      return (say(h > 0.9 ? 'もう少し広い場所で降ろそう' : '島の陸地で戦車を降ろそう', 2), 1);
    if (t.pos.y - h > 16) return (say('もっと低く飛ぶと戦車を降ろせる', 1.8), 1);
    if (!freeAt(t.pos.x, t.pos.z, t)) t.to = tankSpot(t.pos, t, 14);
    t.st = 'fall';
    dropLines(c);
    c.sling = null;
    game.lastHud = '';
    say('戦車を降ろした！', 1.8);
    return 1.5;
  }
  const b = game.CV || game.P;
  if (c.on) return (say('飛び上がってから戦車をつり下げよう', 1.8), 1);
  if (hypot(c.pos.x - b.pos.x, c.pos.z - b.pos.z) > 170)
    return (say(`${game.CV ? '空母' : '味方の船'}の近くで戦車をつり下げよう`, 2), 1);
  if (game.atanks.length >= ATMAX) return (say(`味方の戦車は${ATMAX}両まで`, 1.6), 1);
  const t = newCargo('sling', c.pos.clone().add(V(0, -9, 0)), c.yaw);
  c.sling = t;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(24), 3));
  t.ln = new T.LineSegments(g, slingM);
  t.ln.frustumCulled = false;
  game.world.add(t.ln);
  game.lastHud = '';
  say(`${tkN()}をつり下げた。島へ運ぼう`, 2.6);
  return 1.5;
}
const slingM = new T.LineBasicMaterial({ color: 0x15191a });
function dropLines(c) {
  const t = c.sling;
  if (t?.ln) {
    game.world.remove(t.ln);
    t.ln.geometry.dispose();
    t.ln = null;
  }
}
export const rmTank = t => {
  const i = game.atanks.indexOf(t);
  if (i >= 0) game.atanks.splice(i, 1);
  if (t.ln) game.world.remove(t.ln);
  if (t.ch) game.world.remove(t.ch);
  t.ln = t.ch = null;
};
export function stepAT(dt) {
  for (const t of [...game.atanks]) {
    const p = t.pos;
    if (t.st === 'sling') {
      const c = game.craft;
      if (!c || c.sling !== t || !game.flying || c.hp <= 0) {
        dropLines({ sling: t });
        if (c?.sling === t) c.sling = null;
        t.st = 'fall';
        game.lastHud = '';
        continue;
      }
      const k = 1 - exp(-dt * 5),
        g = max(landH(p.x, p.z), sea(p.x, p.z) * 0.6, 0),
        y = max(c.pos.y - 9.2, g + 0.05);
      p.x = lerp(p.x, c.pos.x, k);
      p.z = lerp(p.z, c.pos.z, k);
      p.y = y;
      t.yaw += wrap(c.yaw - t.yaw) * (1 - exp(-dt * 3));
      t.vel.copy(c.vel);
      t.o.position.copy(p);
      t.o.rotation.set((p.z - c.pos.z) * 0.02, t.yaw, (c.pos.x - p.x) * 0.02);
      t.o.updateMatrixWorld();
      c.o.updateMatrixWorld();
      const a = t.ln.geometry.attributes.position;
      [
        [-1.5, -3],
        [1.5, -3],
        [-1.5, 3],
        [1.5, 3],
      ].forEach(([x, z], i) => {
        c.o.localToWorld(tmp.set(0, -1.1, z * 0.7));
        a.setXYZ(i * 2, tmp.x, tmp.y, tmp.z);
        t.o.localToWorld(tmp.set(x, 1.6, z * 0.8));
        a.setXYZ(i * 2 + 1, tmp.x, tmp.y, tmp.z);
      });
      a.needsUpdate = true;
      continue;
    }
    if (t.st === 'para') {
      t.age += dt;
      const y = landH(t.to.x, t.to.z),
        left = max(0.4, (p.y - y) / 10),
        k = 1 - exp(-dt * (t.age < 1 ? 0.6 : 2));
      t.vel.x = lerp(t.vel.x, clamp((t.to.x - p.x) / left, -26, 26), k);
      t.vel.z = lerp(t.vel.z, clamp((t.to.z - p.z) / left, -26, 26), k);
      t.vel.y = toward(t.vel.y, -10, dt * 24);
      p.addScaledVector(t.vel, dt);
      const s = max(0.05, smooth(0.4, 1.7, t.age));
      t.ch.scale.set(s, 0.4 + s * 0.6, s);
      t.o.rotation.set(sin(t.age * 1.3) * 0.07, t.yaw, sin(t.age * 1.7) * 0.07);
    } else if (t.st === 'fall') {
      t.fy = min(30, t.fy + 30 * dt);
      p.y -= t.fy * dt;
      if (t.to) {
        const k = 1 - exp(-dt * 5);
        p.x = lerp(p.x, t.to.x, k);
        p.z = lerp(p.z, t.to.z, k);
      }
      t.o.rotation.x *= exp(-dt * 5);
      t.o.rotation.z *= exp(-dt * 5);
    }
    if (t.st !== 'go') {
      t.o.position.copy(p);
      if (t.ch) t.ch.position.copy(p);
      const h = landH(p.x, p.z);
      if (p.y <= max(h, -1.5)) {
        if (h < 0.5) {
          rmTank(t);
          game.world.remove(t.o);
          splash(p, 1.6);
          say('戦車が海に落ちた…');
          continue;
        }
        if (t.st === 'para') say('味方の戦車が着地！', 1.6);
        t.st = 'go';
        if (t.ch) {
          game.world.remove(t.ch);
          t.ch = null;
        }
        t.y = undefined;
        t.vel.set(0, 0, 0);
        t.v = 0;
        for (let i = 0; i < 10; i++)
          smoke.put(jit(p, 2.4), tv.set(rnd(-5, 5), 2, rnd(-5, 5)), 1.1, 1.6, 6, [0.55, 0.48, 0.36], 0.4, 0, 2);
        boom(p, 0.5, 'splash');
        poseTank(t);
      }
      continue;
    }
    // 自動操縦
    if ((t.think = (t.think || 0) - dt) <= 0) {
      t.think = rnd(1, 2);
      let d = 1e9;
      t.tg = null;
      for (const e of [...game.tanks, ...game.men]) {
        const q = e.pos.distanceTo(p) * (e.troop ? 1.7 : 1);
        if (q < (e.troop ? 230 : 300) && q < d) {
          d = q;
          t.tg = e;
        }
      }
      if (!t.tg && game.kj?.hp > 0 && game.kj.rise > 0.6 && game.kj.pos.distanceTo(p)<720) t.tg=game.kj;
      if (!t.tg && game.base.hp > 0)
        for (const e of game.parts) {
          const q = hypot(e.pos.x - p.x, e.pos.z - p.z);
          if (q < d) {
            d = q;
            t.tg = e;
          }
        }
      t.see = !t.tg || t.tg===game.kj || t.tg.part || clearShot(p, t.tg.pos);
      if (t.px !== undefined && t.go && hypot(p.x - t.px, p.z - t.pz) < 1.6) {
        t.back = rnd(1, 1.8);
        t.side = random() < 0.5 ? 1 : -1;
      }
      t.px = p.x;
      t.pz = p.z;
    }
    const g = t.tg && t.tg.hp > 0 ? t.tg : null;
    let thr = 0,
      turn = 0;
    if (g) {
      const w = wrap(atan2(-(g.pos.x - p.x), -(g.pos.z - p.z)) - t.yaw),
        r = hypot(g.pos.x - p.x, g.pos.z - p.z);
      t.go = r > (g.part ? 75 : 70) || !t.see;
      if (t.back > 0) {
        t.back -= dt;
        thr = t.back > 0.7 ? -1 : 0.8;
        turn = t.side;
      } else if (t.go) {
        turn = clamp(w * 2, -1, 1);
        thr = abs(w) < 0.9 ? 1 : 0.15;
      }
    } else t.go = false;
    t.home ||= p.clone();
    if(game.order==='防衛') thr=0;
    if(game.order==='撤退'||game.order==='突撃' && g){
      const to=game.order==='撤退'?t.home:g.pos;
      const a=wrap(atan2(p.x-to.x,p.z-to.z)-t.yaw);
      turn=clamp(a*2,-1,1);
      thr=abs(a)<0.85 && p.distanceTo(to)>(game.order==='撤退'?5:24)?1:0;
    }
    if(t.guardPost || (g && g===game.kj)) thr=turn=0;
    moveTank(t, thr, turn, t.stat.speed * 0.8, dt);
    const at = g
        ? g.pos.clone().setY(g===game.kj ? 22 : g.pos.y + (g.troop ? 1.2 : 0))
        : tmp.copy(p).addScaledVector(dirOf(t.yaw), 90).clone(),
      ok = aimTank(t, at, dt);
    t.cd -= dt;
    if (g && ok && t.see && !game.tEnd && t.cd < 0 && hypot(at.x - p.x, at.z - p.z) < (g===game.kj ? 720 : g.part ? 110 : 200)) {
      t.cd = t.stat.load * 1.5;
      vehShot(t, at, true, t.stat.damage * (g.part ? 0.5 : 1), 0.008);
    }
  }
}
