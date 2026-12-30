import type { Entity } from '../types';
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
  toward,
  wrap,
} from '../core/util';
import { pw } from '../data/config';
import { sea } from '../render/sea';
import { boom } from '../audio/sound';
import { floorAt, solid } from '../world/base';
import { WHITE, blast, fire, smoke, splash, tmp, tv } from '../render/particles';
import { game, key } from './state';
import { dust } from './kaiju';
import { inShip, shoot, spark } from './shots';
import { hurt } from './damage';
import { missiles } from './enemies';
import { aimPoint } from './aim';

// 二足歩行のロボット: 陸では歩き、海の上では足の推進器で滑走する。推進器でジャンプもできる
export function moveRobot(l, thr, turn, jump, dt) {
  const x0 = l.pos.x,
    z0 = l.pos.z,
    h0 = floorAt(x0, z0),
    wet = h0 < 0.3,
    air = l.alt > 0.4;
  l.v = toward(
    l.v,
    thr * (thr < 0 ? 0.6 : 1) * (wet || air ? 37 : l.stat.speed * 1.2) * pw('spd'),
    dt * (thr ? 46 : 60),
  );
  l.turn = lerp(l.turn, turn, 1 - exp(-dt * 8));
  l.yaw += l.turn * dt * 1.55;
  dirOf(l.yaw, 0, l.vel).multiplyScalar(l.v);
  const ok = (x, z) =>
      !solid(x, z, 3) &&
      floorAt(x, z) - h0 < 2.6 + l.alt &&
      ![game.P, game.CV, ...game.foes].some(
        s => s && s.hp > 0 && inShip(s, V(x, 1, z), 4) && !inShip(s, V(x0, 1, z0), 4),
      ),
    n = x0 + l.vel.x * dt,
    m = z0 + l.vel.z * dt;
  if (ok(n, m)) {
    l.pos.x = n;
    l.pos.z = m;
  } else if (ok(n, z0)) l.pos.x = n;
  else if (ok(x0, m)) l.pos.z = m;
  else l.v *= 0.6;
  l.pos.x = clamp(l.pos.x, -1050, 1050);
  l.pos.z = clamp(l.pos.z, -1000, 800);
  const x = l.pos.x,
    z = l.pos.z,
    g = max(floorAt(x, z), sea(x, z) * 0.7 + 0.9),
    fy = l.fy === undefined ? g : lerp(l.fy, g, min(1, dt * 12));
  if (l.fy !== undefined && l.alt > 0) l.alt = max(0, l.alt - (fy - l.fy));
  l.fy = fy;
  const th = jump && l.fuel > 0 && l.hp > 0;
  if (th) {
    l.fuel -= dt / 1.15;
    l.vy = min(24, max(l.vy, 7) + 62 * dt);
  } else {
    l.vy -= 36 * dt;
    if (!jump && l.alt <= 0) l.fuel = min(1, l.fuel + dt * 1.6);
  }
  l.alt += l.vy * dt;
  if (l.alt <= 0) {
    if (l.vy < -13) {
      boom(l.pos, 0.8, 'gun');
      if (game.riding) game.shake = max(game.shake, 0.35);
      wet
        ? splash(V(x, 1, z), 1.6)
        : [...Array(12)].forEach(() => dust(x + rnd(-4, 4), g + 0.5, z + rnd(-4, 4), 9, 0.7));
    }
    l.alt = 0;
    l.vy = max(0, l.vy);
  }
  l.pos.y = l.fy + l.alt + 8.5;
  l.y = l.fy + l.alt + 5;
  const E = 1 - exp(-dt * 10),
    sk = wet || air,
    mv = clamp(abs(l.v) / (l.stat.speed * 1.2), 0, 1),
    p0 = sin(l.ph);
  if (!sk) l.ph += l.v * dt * 0.36;
  const p = sin(l.ph);
  if (!sk && mv > 0.3 && p0 * p < 0) {
    boom(l.pos, 0.35, 'gun');
    for (let i = 0; i < 4; i++) dust(x + rnd(-2, 2), l.fy + 0.4, z + rnd(-2, 2), 5, 0.5);
  }
  l.o.position.set(x, l.fy + l.alt, z);
  l.lean = lerp(l.lean || 0, -(sk ? 0.3 : 0.12) * clamp(l.v / 30, -0.6, 1.1), E);
  l.o.rotation.set(l.lean, l.yaw, -l.turn * (sk ? 0.16 : 0.04));
  l.bd.position.y = 7.7 - (sk ? 0.55 : abs(p) * -0.25 * mv + 0.12) - (l.punch > 0 ? 0.2 : 0);
  l.legs.forEach((g, i) => {
    const s = i ? 1 : -1,
      q = sin(l.ph + (i ? 0 : PI)),
      c = cos(l.ph + (i ? 0 : PI)),
      A = sk
        ? air
          ? [0.75 - i * 0.5, -1.15 + i * 0.3, 0.35]
          : [0.42 + s * 0.16, -0.62, 0.3]
        : [q * 0.55 * mv + 0.08, -(max(0, c) * 0.95 * mv + 0.14), 0],
      T3 = sk ? A[2] : -(A[0] + A[1]) * 0.85;
    g.a.rotation.x = lerp(g.a.rotation.x, A[0], E * 1.2 > 1 ? 1 : E * 1.2);
    g.s.rotation.x = lerp(g.s.rotation.x, A[1], E);
    g.t.rotation.x = lerp(g.t.rotation.x, T3, E);
    g.a.rotation.z = s * (sk ? 0.12 : 0.04);
  });
  if (sk || th)
    for (let i = 0; i < dt * (th ? 130 : 70) * (l.hp > 0 ? 1 : 0); i++) {
      const q = random() < 0.5 ? -1 : 1,
        a = l.o.localToWorld(V(q * 1.75, 0.2, rnd(-0.5, 1)));
      fire.put(
        a,
        tv.set(rnd(-3, 3) + l.vel.x * 0.5, th ? -26 : -9, rnd(-3, 3) + l.vel.z * 0.5),
        rnd(0.14, 0.26),
        th ? 1.5 : 0.8,
        0.3,
        [0.7, 2.4, 4.2],
        0.9,
      );
      if (wet && l.alt < 9)
        smoke.put(
          tmp.set(x + q * 2 + rnd(-2, 2), 0.6, z + rnd(-2, 2)),
          tv.set(-l.vel.x * 0.25 + rnd(-8, 8), rnd(3, 8), -l.vel.z * 0.25 + rnd(-8, 8)),
          rnd(0.6, 1.1),
          1.2,
          5,
          WHITE,
          0.45,
          9,
        );
    }
  l.punch = max(0, (l.punch || 0) - dt);
  l.kick = max(0, (l.kick || 0) - dt * 5);
  const R = game.riding && l === game.land && l.hp > 0,
    tw = R ? clamp(wrap(game.lookYaw - l.yaw), -1.25, 1.25) : 0,
    u = l.punch > 0 ? 1 - l.punch / 0.55 : 0,
    pn = u ? sin(min(1, u * 1.25) * PI) : 0;
  l.top.rotation.y = lerp(l.top.rotation.y, tw - (pn ? 0.65 * pn : 0), E);
  l.head.rotation.y = lerp(l.head.rotation.y, R ? clamp(wrap(game.lookYaw - l.yaw) - tw, -0.5, 0.5) : 0, E);
  const sw = sk ? 0 : p * 0.4 * mv;
  l.arms[0].a.rotation.x = lerp(l.arms[0].a.rotation.x, pn ? (u < 0.25 ? -0.7 : 1.65) : -sw + 0.1, 1 - exp(-dt * 26));
  l.arms[0].f.rotation.x = lerp(l.arms[0].f.rotation.x, pn ? (u < 0.25 ? 1.7 : 0.1) : 0.75, 1 - exp(-dt * 26));
  l.arms[0].a.rotation.z = -0.14;
  l.arms[1].a.rotation.z = 0.12;
  const up = R ? PI / 2 + (l.aim || 0) - l.lean : 0.1 + sw;
  l.arms[1].a.rotation.x = lerp(l.arms[1].a.rotation.x, (R ? up - 0.5 : up) - l.kick * 0.16, E);
  l.arms[1].f.rotation.x = lerp(l.arms[1].f.rotation.x, R ? 0.5 : 0.6, E);
  if (l.hit > 0) l.hit -= dt;
  if (l.hp < l.max * 0.5 && random() < dt * 12) smoke.put(l.pos, V(0, 5, 0), 2, 1.4, 6, [0.07, 0.07, 0.07], 0.5, -1);
}
// 攻撃: 近くの敵は左の拳で殴り、離れた敵は右腕の砲で撃つ。Eで肩のミサイル
export function driveRobot(l, want, dt) {
  const at = aimPoint(),
    muz = l.arms[1].f.localToWorld(V(0, -6.2, 0)),
    q = l.arms[1].a.getWorldPosition(V());
  l.aim = clamp(atan2(at.y - q.y, hypot(at.x - q.x, at.z - q.z)), -0.7, 0.9);
  if ((key.launch || game.launchReq > 0) && game.launchCd <= 0) {
    game.launchReq = 0;
    game.launchCd = 3.4;
    missiles(l, l.stat.mis, 2, 15, 26);
  }
  if (!want || game.cd > 0 || l.punch > 0) return;
  game.fireReq = 0;
  let t = null,
    bd = 1e9;
  for (const [L, R] of [
    [game.kj && game.kj.hp > 0 && game.kj.rise > 0.6 ? [game.kj] : [], game.kj?.ten ? 44 : 42],
    [game.foes, 27],
    [game.tanks, 13],
    [game.men, 10],
    [game.base.hp > 0 ? game.parts : [], 25],
  ] as [Entity[], number][])
    for (const e of L) {
      const a = hypot(e.pos.x - l.pos.x, e.pos.z - l.pos.z);
      if (
        a < R &&
        a - R < bd &&
        abs(wrap(atan2(-(e.pos.x - l.pos.x), -(e.pos.z - l.pos.z)) - game.lookYaw)) < 1.1 &&
        (!e.ten || e.alt < l.alt + 22)
      ) {
        bd = a - R;
        t = e;
      }
    }
  if (t) {
    game.cd = 0.62;
    l.punch = 0.55;
    game.queue.push([
      0.2,
      () => {
        if (l.hp <= 0 || t.hp <= 0) return;
        const p = l.arms[0].f.localToWorld(V(0, -4.4, -1));
        hurt(t.part ? game.base : t, t.part ? 22 : t.kaiju ? 44 : 60);
        blast(p, 0.8);
        for (let i = 0; i < 3; i++) spark(p);
        game.shake = max(game.shake, 0.55);
        boom(p, 1.1, 'gun');
      },
    ]);
    return;
  }
  game.cd = l.stat.load;
  l.kick = 1;
  shoot(muz, at, true, l.stat.damage, true, 0.002, l);
  fire.put(muz, l.vel.clone(), 0.12, 3.2, 4.5, [0.8, 3, 4.6], 1);
  boom(muz, 0.75, 'gun');
  game.shake = max(game.shake, 0.12);
}
