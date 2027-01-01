import { walkDeck } from './deck';
import { stride } from '../models/soldier';
import * as T from 'three';
import {
  PI,
  V,
  abs,
  atan2,
  clamp,
  cos,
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
import { DIFF, SHELL } from '../data/rules';
import { cfg, pw } from '../data/config';
import { cam } from '../render/scene';
import { steel } from '../render/materials';
import { boom } from '../audio/sound';
import { landH, solid } from '../world/base';
import { fire, smoke, splash, tmp, tv } from '../render/particles';
import { cur, game, key } from './state';
import { lead } from './shots';
import { say } from '../ui/message';
import { finish } from './damage';
import {
  TROOPMAX,
  clearShot,
  manKit,
  manFire,
  manShot,
  medicTo,
  mkTroop,
  reinforce,
  setCls,
  signaller,
  special,
} from './infantry';
import { aimPoint } from './aim';

function spotIn(x0, x1, z0, z1) {
  const b = game.base.o.position;
  for (let i = 0; i < 300; i++) {
    const x = b.x + rnd(x0, x1),
      z = b.z + rnd(z0, z1),
      h = landH(x, z);
    if (
      dryLand(x, z) &&
      h < 16 &&
      abs(landH(x + 3, z) - landH(x - 3, z)) < 4 &&
      [...game.men, ...game.troops].every(t => hypot(t.pos.x - x, t.pos.z - z) > 3)
    )
      return V(x, h, z);
  }
  return V(b.x + (x0 + x1) / 2, 5.5, b.z + 20);
}
export const MEN = 20,
  MANHIT = 3,
  al2 = s => !!(s.by?.pal || s.by?.ally || (s.by?.troop && !s.by.me));
export function garrison() {
  for (let i = 0; i < MEN; i++) mkTroop(spotIn(-115, 115, -40, 72), 'walk', rnd(0, 6.28), true).hp = 18;
}
export function control(t) {
  t.me = true;
  t.o.children[0].geometry = manKit(false,t.cls).crawl();
  t.o.children[0].updateMorphTargets();
  t.max = 60 * t.k.hp;
  t.hp = t.max;
  t.sc = false;
  game.first = false;
  t.rl = 0;
  game.land = t;
  game.cargoCd = 0;
  game.riding = true;
  game.lookYaw = t.yaw;
  game.pitch = -0.04;
  game.cd = 0.3;
  game.launchCd = 0;
  game.camU = 1;
  game.lastHud = '';
}
export function setIB() {
  game.base.hp = 0;
  game.IB = { me: 0, lost: 0, sw: 0 };
  for (let i = 0; i < MEN; i++) {
    mkTroop(spotIn(-128, -78, -30, 62), 'walk', -PI / 2 + rnd(-0.2, 0.2));
    mkTroop(spotIn(78, 128, -30, 62), 'walk', PI / 2 + rnd(-0.2, 0.2), true);
  }
  const b = game.base.o.position;
  control(
    [...game.troops].sort(
      (p, q) => abs(p.pos.z - b.z - 18) - p.pos.x * 0.3 - abs(q.pos.z - b.z - 18) + q.pos.x * 0.3,
    )[0],
  );
  setCls(game.land, cfg.sol);
  control(game.land);
}
export function takeover() {
  const p = game.land.pos,
    t = [...game.troops].sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p))[0];
  if (!t) return;
  control(t);
  say(`${t.name}に交代！`, 1.6);
}
// 自分が操作する歩兵。左右で向きを変え、前後に走る
export function driveMan(dt, turn, thr, want) {
  const t = game.land,
    p = t.pos,
    h = landH(p.x, p.z);
  game.lookYaw += turn * dt * 1.9;
  t.yaw = game.lookYaw;
  t.v = toward(t.v, thr * (thr < 0 ? 6 : 10.5) * t.k.sp * pw('spd') * (t.prone ? 0.27 : 1), dt * 50);
  let run = 0;
  if(t.deck){walkDeck(game.P,t,dt);run=+(abs(t.v)>.3)}
  else if (abs(t.v) > 0.3) {
    for (const q of [0, 0.8, -0.8, 1.3, -1.3]) {
      const w = t.yaw + q,
        k = t.v * cos(q),
        e = Math.sign(t.v) * 1.3,
        fx = p.x - sin(w) * e,
        fz = p.z - cos(w) * e;
      if (landH(fx, fz) > 0.3 && !solid(fx, fz, 0.9) && landH(fx, fz) - h < 2.4) {
        p.x -= sin(w) * k * dt;
        p.z -= cos(w) * k * dt;
        run = 1;
        break;
      }
    }
  }
  if(!t.deck)p.y = lerp(p.y, landH(p.x, p.z), min(1, dt * 14));
  t.step += dt * t.v * (t.prone ? 2.1 : 1.15);
  stride(t, run, dt);
  t.vel.copy(dirOf(t.yaw)).multiplyScalar(run ? t.v : 0);
  t.o.position.copy(p);
  if (run && !t.low) t.o.position.y += 0.05 * cos(t.step*2) - 0.055;
  t.o.rotation.y = t.yaw;
  t.o.visible = !game.first;
  if (t.hit > 0) t.hit -= dt;
  const from = game.first ? p.clone().add(V(0, 2.2-1.5*t.low, 0)) : t.o.localToWorld(V(0.04, 1.32-0.99*t.low, -1.1-0.54*t.low));
  game.cargoCd -= dt;
  game.cargoReq -= dt;
  if (want && game.cd <= 0) {
    const w = t.k.p;
    game.cd = w.cd;
    game.fireReq = 0;
    const at = w.gun && game.lock ? lead(p, game.lock, SHELL) : aimPoint();
    for (let i = 0; i < (w.pel || 1); i++)
      manShot(t, from, at, w.d, w.gun ? 0 : w.d, w.s, true, w.gun, w.life, w.gun ? 7 : 0);
    fire.put(from, V(), 0.05, w.pel || w.gun ? 1.2 : 0.6, w.pel ? 2 : 1, [5, 3, 1], 1);
    boom(from, w.pel || w.cd > 1 ? 0.7 : 0.4, w.gun ? 'splash' : w.pel || w.cd > 1 ? 'gun' : 'mg');
    if (w.pel || w.cd > 1) game.shake = max(game.shake, 0.16);
  }
  if (t.cls === 'radio' && (key.cargo || game.cargoReq > 0) && game.cargoCd <= 0) {
    game.cargoReq = 0;
    game.cargoCd = reinforce(t);
  }
  if ((key.launch || game.launchReq > 0) && game.launchCd <= 0) {
    game.launchReq = 0;
    special(t, from);
  }
}
export const dryLand = (x, z) => landH(x, z) > 0.8 && !solid(x, z, 2);
// 降下先: 島の中で、降下を始めた場所に近い平らな陸地
export function dropSpot(p) {
  if (game.ops?.dropZone) return game.ops.dropZone.clone().add(V(rnd(-32,32),0,rnd(2,12)));
  let b = null,
    bd = 1e9;
  for (let i = 0; i < 40; i++) {
    const x = game.base.o.position.x + rnd(-125, 125),
      z = game.base.o.position.z + rnd(-60, 85);
    if (!dryLand(x, z) || abs(landH(x + 3, z) - landH(x - 3, z)) > 4 || landH(x, z) > 24) continue;
    const d = hypot(x - p.x, z - p.z) * rnd(0.7, 1.3);
    if (d < bd) {
      bd = d;
      b = V(x, 0, z);
    }
  }
  return b || V(game.base.o.position.x, 0, game.base.o.position.z + 45);
}
export const overIsle = c => game.ops?.dropZone ? landH(c.pos.x,c.pos.z)>0.8 :
  hypot(c.pos.x - game.base.o.position.x, (c.pos.z - game.base.o.position.z - 10) * 1.15) < 185;
const roomFor = n => {
  const k = min(n, TROOPMAX - game.troops.length);
  if (k <= 0) say(`歩兵は${TROOPMAX}人まで`, 1.6);
  return max(0, k);
};
export function paradrop() {
  const c = game.craft;
  if (!overIsle(c)) {
    say('島の上で降下させよう', 1.8);
    return 1;
  }
  const n = roomFor(c.stat.troops);
  if (!n) return 1;
  say(`歩兵${n}人が降下！`, 2);
  for (let i = 0; i < n; i++)
    game.queue.push([
      i * 0.2,
      () => {
        if (game.craft !== c || c.hp <= 0) return;
        const p = c.o.localToWorld(V(rnd(-0.5, 0.5), -1.2, 9));
        mkTroop(p, 'para', c.yaw).vel.copy(c.vel).multiplyScalar(0.45);
        boom(p, 0.2, 'drop');
      },
    ]);
  return c.stat.load;
}
export function unload() {
  const c = game.craft,
    h = landH(c.pos.x, c.pos.z);
  if (h < 0.6) return (say('島に着陸するか、低く飛んで歩兵を降ろそう', 2.2), 1);
  const up = c.pos.y - c.stat.gear - h;
  if (up > 22) return (say('もっと低く飛ぶと歩兵を降ろせる', 1.8), 1);
  const n = roomFor(c.stat.troops);
  if (!n) return 1;
  const land = up < 2.5;
  say(`歩兵${n}人が${land ? '出撃' : 'ロープで降下'}！`, 2);
  if (!land) {
    const m = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 1, 6).translate(0, -0.5, 0), steel);
    game.world.add(m);
    game.ropes.push({ m, c, t: n * 0.45 + 2.4 });
  }
  for (let i = 0; i < n; i++)
    game.queue.push([
      i * 0.45,
      () => {
        if (game.craft !== c || c.hp <= 0 || !game.flying) return;
        const p = c.o.localToWorld(V(land ? rnd(-0.7, 0.7) : 0, -1.5, land ? 8.6 : 7.6));
        if (landH(p.x, p.z) < 0.5 || solid(p.x, p.z, 1)) p.copy(c.pos);
        const t = mkTroop(p, land ? 'walk' : 'rope', c.yaw + PI);
        if (land) t.out = 1.6;
      },
    ]);
  return c.stat.load;
}
export function stepTroops(dt) {
  for (let i = game.ropes.length - 1; i >= 0; i--) {
    const q = game.ropes[i];
    if ((q.t -= dt) < 0 || q.c !== game.craft || q.c.hp <= 0 || !game.flying) {
      game.world.remove(q.m);
      game.ropes.splice(i, 1);
      continue;
    }
    q.c.o.localToWorld(q.m.position.set(0, -1.1, 7.6));
    q.m.scale.y = max(0.5, q.m.position.y - max(0, landH(q.m.position.x, q.m.position.z)));
  }
  for (let i = game.fallen.length - 1; i >= 0; i--) {
    const t = game.fallen[i];
    t.f += dt;
    t.o.rotation.x = (-PI / 2) * 0.96 * smooth(0, 0.45, t.f);
    const g = max(landH(t.pos.x, t.pos.z), -1);
    t.pos.y = t.pos.y > g + 0.3 ? t.pos.y - 14 * dt : g;
    t.o.position.copy(t.pos);
    t.o.position.y += 0.25 * smooth(0.2, 0.45, t.f) - max(0, t.f - 5) * 0.5;
    if (t.f > 7) {
      game.world.remove(t.o);
      game.fallen.splice(i, 1);
    }
  }
  if (game.IB && !game.tEnd && ((!game.front && !game.men.length) || !game.troops.length)) finish(!game.front && !game.men.length, 1);
  for (const t of [...game.troops, ...game.men]) {
    if (t.me) continue;
    t.t += dt;
    if (t.hit > 0) t.hit -= dt;
    t.o.visible = t.pos.distanceTo(cam.position) < 480;
    const p = t.pos,
      h = landH(p.x, p.z);
    let run = 0;
    if (t.how === 'para') {
      const y = landH(t.to.x, t.to.z),
        left = max(0.3, (p.y - y) / 9),
        k = 1 - exp(-dt * (t.t < 0.9 ? 0.6 : 2.2));
      t.vel.x = lerp(t.vel.x, clamp((t.to.x - p.x) / left, -26, 26), k);
      t.vel.z = lerp(t.vel.z, clamp((t.to.z - p.z) / left, -26, 26), k);
      t.vel.y = toward(t.vel.y, -9, dt * 26);
      p.addScaledVector(t.vel, dt);
      const s = smooth(0.35, 1.5, t.t);
      t.chute.scale.set(max(0.05, s), 0.35 + s * 0.65, max(0.05, s));
      t.o.rotation.z = sin(t.t * 1.7 + t.step) * 0.13;
      t.legs.forEach((l, i) => (l.rotation.x = -0.25 + i * 0.15));
      if (p.y <= max(h, -1) + 0.05) {
        if (h < 0.3) {
          game.world.remove(t.o);
          game.troops.splice(game.troops.indexOf(t), 1);
          splash(p, 0.5);
          continue;
        }
        t.how = 'walk';
        t.o.remove(t.chute);
        t.chute = null;
        t.o.rotation.z = 0;
        t.vel.set(0, 0, 0);
        smoke.put(p, tv.set(0, 1, 0), 1, 1, 4, [0.55, 0.48, 0.36], 0.4);
      }
    } else if (t.how === 'rope') {
      p.y -= 8 * dt;
      const c = game.craft;
      if (c?.stat.tr && c.hp > 0) {
        const q = c.o.localToWorld(tmp.set(0, -1.5, 7.6));
        p.x = q.x;
        p.z = q.z;
      }
      if (p.y <= max(landH(p.x, p.z), 0)) {
        if (!dryLand(p.x, p.z)) {
          const q = dropSpot(p);
          if (hypot(q.x - p.x, q.z - p.z) < 30) p.copy(q);
          else {
            game.world.remove(t.o);
            game.troops.splice(game.troops.indexOf(t), 1);
            splash(p, 0.5);
            continue;
          }
        }
        t.how = 'walk';
        t.yaw += rnd(-1, 1);
        t.out = 0.8;
      }
    } else {
      t.home ||= p.clone();
      if ((t.think -= dt) <= 0) {
        t.think = rnd(0.9, 1.9);
        const L = t.foe
          ? [
              ...game.troops.filter(o => o.how === 'walk'),
              ...game.atanks.filter(o => o.st === 'go'),
              ...(cur().troop || cur().ship || cur().hp <= 0 ? [] : [cur()]),
            ]
          : [...game.tanks, ...game.men];
        let d = game.IB || game.front ? 1e9 : t.foe ? 95 : 150;
        t.tg = null;
        for (const e of L) {
          const q = e.pos.distanceTo(p);
          if (q < d) {
            d = q;
            t.tg = e;
          }
        }
        if (!t.foe && !t.tg && game.kj?.hp > 0 && game.kj.rise > 0.6 && game.kj.pos.distanceTo(p)<540) t.tg=game.kj;
        t.see = !t.tg || !t.tg.troop || clearShot(p, t.tg.pos);
        if (!t.tg && !t.foe && game.base.hp > 0) {
          d = 1e9;
          for (const e of game.parts) {
            const q = hypot(e.pos.x - p.x, e.pos.z - p.z) * rnd(0.75, 1.25);
            if (q < d) {
              d = q;
              t.tg = e;
            }
          }
        }
      }
      const g = t.tg && t.tg.hp > 0 ? t.tg : null;
      let a = t.yaw,
        go: any = 0,
        hm = null;
      if (t.cls === 'radio') signaller(t, dt);
      if (t.out > 0) {
        t.out -= dt;
        go = 1;
      } else if (t.cls === 'medic' && (hm = medicTo(t, dt))) {
        a = hm.a;
        go = hm.go;
      } else if (g) {
        a = atan2(-(g.pos.x - p.x), -(g.pos.z - p.z));
        go =
          hypot(g.pos.x - p.x, g.pos.z - p.z) > (g.troop ? t.k.stop : g.foe === false ? 95 : g.tank ? 62 : 36) + t.wide
            ? 1
            : !t.see;
      }
      if(g && g===game.kj) go=0;
      if(!t.foe && game.order){
        if(game.order==='防衛') go=0;
        if(game.order==='突撃' && g) go=g.pos.distanceTo(p)>10;
        if(game.order==='撤退'){
          const home=t.home ||= p.clone();
          go=home.distanceTo(p)>3;
          a=atan2(p.x-home.x,p.z-home.z);
        }
      }
      let yaw = a;
      if (go) {
        if (!t.side) t.side = random() < 0.5 ? 1 : -1;
        if ((t.chk = (t.chk || 0) - dt) <= 0) {
          t.chk = 1.6;
          if (t.px !== undefined && hypot(p.x - t.px, p.z - t.pz) < 3) {
            t.side *= -1;
            t.dt = rnd(1, 3);
            t.dir = a + t.side * rnd(1, 2.2);
          }
          t.px = p.x;
          t.pz = p.z;
        }
        t.dt = (t.dt || 0) - dt;
        const a0 = t.dt > 0 ? t.dir : a,
          z1 = t.side;
        for (const q of [0, 0.5 * z1, 1 * z1, 1.5 * z1, 2.1 * z1, 2.7 * z1, -0.7 * z1, -1.4 * z1]) {
          const w = a0 + q,
            x = p.x - sin(w) * 7 * t.k.sp * dt,
            z = p.z - cos(w) * 7 * t.k.sp * dt,
            fx = p.x - sin(w) * 1.6,
            fz = p.z - cos(w) * 1.6;
          if (landH(fx, fz) > 0.5 && !solid(fx, fz, 1) && landH(fx, fz) - h < 2.4) {
            p.x = x;
            p.z = z;
            yaw = w;
            run = 1;
            if (q) {
              t.dir = w;
              t.dt = rnd(0.6, 1.3);
            }
            break;
          }
        }
        for (const o of t.foe ? game.men : game.troops)
          if (o !== t && o.how === 'walk') {
            const d = hypot(o.pos.x - p.x, o.pos.z - p.z);
            if (d < 2.2 && d > 0.01) {
              const x = p.x + ((p.x - o.pos.x) / d) * dt * 2,
                z = p.z + ((p.z - o.pos.z) / d) * dt * 2;
              if (dryLand(x, z)) {
                p.x = x;
                p.z = z;
              }
            }
          }
      }
      t.yaw += clamp(wrap(yaw - t.yaw), -6 * dt, 6 * dt);
      p.y = lerp(p.y, landH(p.x, p.z), min(1, dt * 14));
      t.cd -= dt;
      t.rk -= dt;
      if (g && !hm && !go && !game.tEnd && abs(wrap(a - t.yaw)) < 0.25) {
        const from = t.o.localToWorld(V(0.04, 1.32, -1.1)),
          at = g.pos.clone(),
          own = !t.foe,
          ds = t.foe ? DIFF[cfg.diff].spread * (game.IB ? 0.94 : 1.5) : 0.036;
        if (g===game.kj) at.y=22;
        else if (g.troop) at.y += 1.7 - (g.low||0)*1.1;
        else if (g.tank || t.foe) at.y += 0.6;
        else at.y = landH(g.pos.x, g.pos.z) + 4;
        manFire(t, g, from, at, ds);
      }
      t.step += dt * (run ? 10 : 0);
      stride(t, run, dt);
    }
    t.o.position.copy(p);
    if (run && !t.low) t.o.position.y += 0.05 * cos(t.step*2) - 0.055;
    t.o.rotation.y = t.yaw;
  }
}
