import * as T from 'three';
import { V, abs, atan2, clamp, dirOf, exp, hypot, lerp, min, random, rnd, smooth, toward, wrap } from '../core/util';
import { rampY } from '../data/carriers';
import { BULLET, K, SHELL } from '../data/rules';
import { pw } from '../data/config';
import { boom } from '../audio/sound';
import { buildPlane } from '../models/planes/index';
import { WHITE, smoke, tmp, tv } from '../render/particles';
import { game } from './state';
import { lead, shoot, shotG, shotM } from './shots';
import { say } from '../ui/message';
import { aimGuns, moveShip, recoil, salvo } from './ship-motion';
import { posePlane } from './flight';

// 発艦: 甲板を滑走して艦首から飛び立つ。滑走中は true を返す
// 発艦する滑走路。空母は1本、滑走路付きの戦艦は各滑走路を順番に使う

const runOf = (b, i) => {
  if (b.catapult) return b.catapult;
  if (b.runs) return b.runs[i % b.runs.length];
  const [x, z0, z1] = b.stat.lane,
    { W, L } = b.stat;
  return { a: V(x * W, b.H, z0 * L), b: V(x * W, b.H, z1 * L), yaw: 0 };
};
export function deckRun(a, dt) {
  if (a.deck === undefined) return false;
  const h = a.hb || game.CV;
  const rail = h?.catapult;
  const wait = rail ? 0.22 : 0.55, duration = rail ? 0.52 : 1.55;
  if (!h || h.hp <= 0 || (a.deck += dt) > wait + duration) {
    a.deck = undefined;
    a.grow = 0;
    a.v = 70;
    a.pitch = rail ? 0.28 : 0.1;
    return false;
  }
  const q = runOf(h, a.rn || 0),
    u = clamp((a.deck - wait) / duration, 0, 1),
    y = a.yaw;
  a.o.scale.setScalar(0.62);
  a.yaw = h.yaw + q.yaw;
  a.pitch = rail ? 0.22*u*u : u > 0.9 ? 0.08 : 0;
  a.roll = 0;
  tmp.copy(q.a).lerp(q.b, u * u);
  {
    const y = rampY(h, tmp.z);
    if (y > 0) a.pitch = min(0.3, y * 0.16);
    a.o.position.copy(h.o.localToWorld(tmp.setY(q.a.y + 0.75 + y)));
  }
  a.pos.copy(a.o.position);
  dirOf(a.yaw, 0, a.vel).multiplyScalar(u * 70);
  a.o.rotation.set(h.o.rotation.x + a.pitch, a.yaw, h.o.rotation.z);
  if (a.props) for (const p of a.props) p.rotation.z -= dt * 34;
  for (const f of a.flames) f.scale.z = rnd(1.1, 1.7);
  if (a === game.craft) game.lookYaw += wrap(a.yaw - y);
  if (random() < dt * 40)
    smoke.put(
      tmp
        .copy(a.pos)
        .addScaledVector(dirOf(a.yaw), -3)
        .setY(a.pos.y - 0.5),
      tv.set(rnd(-2, 2), 1.5, rnd(-2, 2)),
      rnd(0.8, 1.5),
      1,
      4.5,
      WHITE,
      0.4,
      -0.3,
      1,
    );
  if (u > 0 && !a.snd) {
    a.snd = 1;
    boom(a.pos, 0.35, 'splash');
  }
  return true;
}
export const grow = (a, dt) => {
  if (a.grow !== undefined) {
    a.grow += dt;
    a.o.scale.setScalar(lerp(0.62, 1, smooth(0, 1.1, a.grow)));
    if (a.grow > 1.1) a.grow = undefined;
  }
};
// 空母の艦載機: 指定した敵を自動で攻撃し、時間がたつと帰艦する
export function launchWing(b = game.CV) {
  const rail=b.catapult, jet=rail?.jet ?? b.stat.jet, limit=rail?2:b.stat.wing;
  if (game.wings.filter(w => w.hb === b).length >= limit) {
    say(`艦載機は${limit}機とも出撃中`, 1.2);
    return false;
  }
  const m = buildPlane(jet, false),
    a = {
      ...m,
      hb: b,
      rn: game.runN++,
      pos: b.pos.clone(),
      yaw: b.yaw,
      pitch: 0,
      roll: 0,
      v: 0,
      vel: V(),
      hp: 1,
      max: 1,
      thr: 1,
      cd: 1,
      away: 0,
      deck: 0,
      life: 42,
      tg: game.lock,
    };
  game.world.add(a.o);
  a.o.rotation.order = 'YXZ';
  game.wings.push(a);
  if (rail) rail.ready.visible=false;
  say(`${jet}、発艦！`, 1.2);
  return true;
}
export function stepWings(dt) {
  const rail = game.P.catapult;
  if (rail) {
    const active = game.wings.filter(w=>w.hb===game.P);
    rail.ready.visible = active.length<2 && !active.some(w=>w.deck!==undefined || w.land);
  }
  for (let i = game.wings.length - 1; i >= 0; i--) {
    const a = game.wings[i];
    if (deckRun(a, dt)) continue;
    grow(a, dt);
    a.life -= dt;
    const home = a.life < 0;
    if (!a.tg || a.tg.hp <= 0) {
      let d = 1e9;
      a.tg = null;
      for (const e of [
        ...(game.kj && game.kj.hp > 0 && game.kj.rise > 0.6 ? [game.kj] : []),
        ...game.foes,
        ...game.airs,
        ...game.tanks,
        ...(game.base.hp > 0 ? [game.base] : []),
      ]) {
        const q = e.pos.distanceTo(a.pos) * (e.base ? 1.6 : 1);
        if (q < d) {
          d = q;
          a.tg = e;
        }
      }
    }
    const B = a.hb;
    if (home && (B.hp <= 0 || a.life < -25 || a.land > 1.3)) {
      game.world.remove(a.o);
      game.wings.splice(i, 1);
      continue;
    }
    if (home && (a.land || hypot(a.pos.x - B.pos.x, a.pos.z - B.pos.z) < 60)) {
      a.land = (a.land || 0) + dt;
      const w = min(1, a.land / 1.3),
        R = (B.runs || B.catapult) && runOf(B, a.rn),
        t = B.o.localToWorld(
          R
            ? R.a
                .clone()
                .lerp(R.b, B.catapult ? 0 : lerp(0, 0.7, w))
                .setY(R.a.y + 0.8)
            : V(B.stat.lane[0] * B.stat.W, B.H + 0.8, lerp(0.38, 0.05, w) * B.L),
        ),
        q = 1 - exp(-dt * 5);
      a.pos.lerp(t, q);
      a.yaw += wrap(B.yaw + (R ? R.yaw : 0) - a.yaw) * q;
      a.pitch = a.roll = 0;
      a.o.position.copy(a.pos);
      a.o.rotation.set(0, a.yaw, 0);
      a.o.scale.setScalar(lerp(a.o.scale.x, 0.62, q));
      continue;
    }
    const e = home ? B : a.tg;
    if (!e) {
      posePlane(a, a.yaw + 0.4, 0, 0.6, dt);
      continue;
    }
    const air = !home && !e.ship && !e.tank && !e.base && !e.kaiju,
      at = air ? lead(a.pos, e, BULLET) : tmp.copy(e.pos).clone(),
      dx = at.x - a.pos.x,
      dz = at.z - a.pos.z,
      d = hypot(dx, dz);
    let ty = atan2(-dx, -dz),
      tp = air ? atan2(at.y - a.pos.y, d) : clamp(((home ? 20 : 48) - a.pos.y) / 70, -0.35, 0.35);
    if (a.away > 0) {
      a.away -= dt;
      ty = a.ay;
      if (air) tp = 0.15;
    } else if (!home && d < (air ? 55 : 95)) {
      a.away = rnd(2.6, 3.8);
      a.ay = a.yaw + rnd(-0.8, 0.8);
    }
    a.v = toward(a.v, 82, dt * 30);
    posePlane(a, ty, clamp(tp, -0.6, 0.6), 1.25, dt);
    a.cd -= dt;
    if (home || a.cd > 0 || a.away > 0 || game.tEnd) continue;
    const off = abs(wrap(ty - a.yaw));
    if (air) {
      if (d < 430 && off < 0.14) {
        a.cd = 0.13;
        shoot(a.pos.clone().addScaledVector(a.vel, 0.1), at, true, 4.5, false, 0.008);
        boom(a.pos, 0.3, 'mg');
      }
    } else if (d < 400 && off < 0.45) {
      a.cd = 3.4;
      const p = a.pos.clone().add(V(0, -1, 0)),
        m = new T.Mesh(shotG, shotM.own);
      m.scale.set(0.5, 0.5, 2.6);
      m.position.copy(p);
      game.world.add(m);
      game.shots.push({ m, v: a.vel.clone().setLength(150), own: true, dmg: 36, gun: true, tg: e, life: 6 });
      boom(p, 0.4, 'splash');
    }
  }
}
// 空母は戦艦の横についていく。近づいた敵機は対空砲で自動的に撃つ
export function stepCarrier(dt, drive) {
  if (!game.CV) return;
  const c = game.CV,
    o = game.onCV ? game.P : c,
    m = game.onCV ? c : game.P;
  if (!game.onCV) {
    const f = dirOf(game.P.yaw),
      x = game.P.pos.x - f.z * 105 + f.x * 45 - c.pos.x,
      z = game.P.pos.z + f.x * 105 + f.z * 45 - c.pos.z,
      d = hypot(x, z),
      go = drive && d > 45;
    moveShip(
      c,
      go ? min(1, d / 110) : 0,
      go ? clamp(wrap(atan2(-x, -z) - c.yaw) * 1.5, -1, 1) : 0,
      c.stat.speed * K * 1.15 * pw('spd'),
      dt,
    );
  }
  if (c.turrets) {
    recoil(c, dt);
    if (!game.onCV) {
      let e = null,
        d = 560;
      for (const a of [...(game.kj && game.kj.hp > 0 && game.kj.rise > 0.6 ? [game.kj] : []), ...game.foes]) {
        const r = a.pos.distanceTo(c.pos);
        if (r < d) {
          d = r;
          e = a;
        }
      }
      const at = e ? lead(c.pos, e, SHELL) : V(c.pos.x, 8, c.pos.z).addScaledVector(dirOf(c.yaw), 400);
      aimGuns(c, at, dt);
      if (e && !game.tEnd && (c.auto = (c.auto || 0) - dt) <= 0) c.auto = salvo(c, at, true, 2.5, 0.012) ? 4.5 : 0.4;
    }
  }
  const q = o.pos.distanceTo(m.pos);
  if (q < 80) o.pos.addScaledVector(tmp.copy(o.pos).sub(m.pos).setY(0).normalize(), dt * (80 - q) * 0.9);
  if ((c.gcd -= dt) <= 0) {
    let e = null,
      d = 250;
    for (const a of game.airs) {
      const r = a.pos.distanceTo(c.pos);
      if (r < d) {
        d = r;
        e = a;
      }
    }
    if (e) {
      c.gcd = 0.22;
      const p = c.o.localToWorld(V(c.stat.W * 0.4, c.H + 1.5, c.L * 0.4));
      shoot(p, lead(p, e, BULLET), true, game.DM || game.FT ? 1.6 : 3, false, 0.022, c);
      boom(p, 0.3, 'mg');
    } else c.gcd = 0.4;
  }
}
