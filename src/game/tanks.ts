import { Kit } from '../models/kit';
import { steel } from '../render/materials';
import { V, abs, atan2, clamp, cos, dirOf, exp, hypot, lerp, max, random, rnd, sin, toward, wrap } from '../core/util';
import { GRAV, SHELL } from '../data/rules';
import { boom } from '../audio/sound';
import { gH } from '../models/vehicles/lander';
import { floorAt, landH, solid } from '../world/base';
import { WHITE, fire, jit, muzzle, smoke, tmp, tv } from '../render/particles';
import { game } from './state';
import { inShip, lead, shoot } from './shots';

// 戦車: 地面の傾きに合わせて姿勢を決める
export function poseTank(t) {
  const f = dirOf(t.yaw),
    x = t.pos.x,
    z = t.pos.z,
    rx = cos(t.yaw),
    rz = -sin(t.yaw),
    h = (a, b) => gH(t, x + f.x * a + rx * b, z + f.z * a + rz * b),
    A = h(3, 0),
    B = h(-3, 0),
    L = h(0, -1.7),
    Q = h(0, 1.7),
    y = max((A + B) / 2, (L + Q) / 2);
  t.y = t.y === undefined ? y : lerp(t.y, y, 0.35);
  t.pos.y = t.y + 1.5;
  t.o.position.set(x, t.y, z);
  t.tp = lerp(t.tp || 0, clamp(atan2(A - B, 6), -0.7, 0.7), 0.2);
  t.o.rotation.set(t.tp, t.yaw, clamp(atan2(Q - L, 3.4), -0.5, 0.5));
}
export function moveTank(t, thr, turn, mx, dt) {
  if(t.trackTime>0) {
    t.trackTime-=dt;
    t.v=0; thr=turn=0;
    if(t.trackTime<=0) { t.belt.position.set(0,0,0); t.belt.rotation.y=0; }
  }
  if (t.rail && t === game.land) {
    turn = 0;
    if (!t.track) {
      const k = new Kit(), f = dirOf(t.yaw);
      for (let i=-300; i<=300; i+=2) {
        const x = t.pos.x+f.x*i, z=t.pos.z+f.z*i, h=landH(x,z);
        if (h < 0.35) continue;
        k.box(0,h+0.08,-i,5,0.15,0.5,'#704938');
        const pitch = atan2(landH(x+f.x,z+f.z)-landH(x-f.x,z-f.z),2);
        for (const side of [-2.1,2.1]) k.box(side,h+0.21,-i,0.2,0.2,2.12,'#a3acaf',pitch);
      }
      t.track = k.mesh(steel);
      t.track.position.set(t.pos.x,0,t.pos.z);
      t.track.rotation.y = t.yaw;
      game.world.add(t.track);
    }
  }
  const am = t.stat?.amph,
    h = gH(t, t.pos.x, t.pos.z),
    wet = am && h < 0.4 && floorAt(t.pos.x, t.pos.z) < h,
    f = dirOf(t.yaw),
    up = ((gH(t, t.pos.x + f.x * 4, t.pos.z + f.z * 4) - h) / 4) * Math.sign(t.v || 1);
  if (wet) mx *= 1.35;
  t.v = toward(t.v, thr * mx * (thr < 0 ? 0.55 : 1) * clamp(1 - max(0, up) * 0.9, 0.25, 1), dt * (thr ? 14 : 22));
  t.turn = lerp(t.turn, turn, 1 - exp(-dt * 7));
  t.yaw += t.turn * dt * 1.15;
  dirOf(t.yaw, 0, t.vel).multiplyScalar(t.v);
  const ok = (x, z) =>
      (!game.tankCount || hypot(x,z) < 145) &&
      (am
        ? ![game.P, game.CV, ...game.foes].some(
            s => s && s.hp > 0 && inShip(s, V(x, 1, z), 3) && !inShip(s, V(t.pos.x, 1, t.pos.z), 3),
          )
        : landH(x, z) > (abs(x - game.base.o.position.x) < 78 ? 2.6 : 0.35)) &&
      gH(t, x, z) - h < 1.6 &&
      !solid(x, z, 2.4) &&
      ![...game.tanks, game.land, ...game.atanks].some(
        o =>
          o &&
          o !== t &&
          hypot(o.pos.x - x, o.pos.z - z) < (o.lander ? 9 : 5.5) &&
          hypot(o.pos.x - x, o.pos.z - z) < hypot(o.pos.x - t.pos.x, o.pos.z - t.pos.z),
      ),
    n = t.pos.x + t.vel.x * dt,
    m = t.pos.z + t.vel.z * dt;
  if (ok(n, m)) {
    t.pos.x = n;
    t.pos.z = m;
  } else if (t.track) t.v = 0;
  else if (ok(n, t.pos.z)) t.pos.x = n;
  else if (ok(t.pos.x, m)) t.pos.z = m;
  else t.v *= 0.5;
  poseTank(t);
  if (am) {
    t.pos.x = clamp(t.pos.x, -1050, 1050);
    t.pos.z = clamp(t.pos.z, -1000, 800);
  }
  if (wet && abs(t.v) > 3) {
    for (let i = 0; i < 3; i++)
      if (random() < dt * 26) {
        const q = random() < 0.5 ? -1 : 1;
        smoke.put(
          tmp.set(t.pos.x - f.x * rnd(-4, 5) - f.z * q * 2.2, 0.5, t.pos.z - f.z * rnd(-4, 5) + f.x * q * 2.2),
          tv.set(-f.z * q * 4 + t.vel.x * 0.3, rnd(1.5, 4), f.x * q * 4 + t.vel.z * 0.3),
          rnd(0.7, 1.3),
          1.1,
          4.4,
          WHITE,
          0.42,
          8,
        );
      }
  } else if (abs(t.v) > 4 && random() < dt * 16)
    smoke.put(
      tmp.set(t.pos.x - f.x * 3.4 + rnd(-1.5, 1.5), t.y + 0.4, t.pos.z - f.z * 3.4 + rnd(-1.5, 1.5)),
      tv.set(rnd(-1, 1), 2, rnd(-1, 1)),
      rnd(0.9, 1.6),
      1.2,
      4.5,
      [0.52, 0.45, 0.33],
      0.3,
      0,
      1.5,
    );
  if (t.hit > 0) t.hit -= dt;
  if (t.hp < t.max * 0.5 && random() < dt * 10) smoke.put(t.pos, V(0, 4, 0), 2, 1, 5, [0.07, 0.07, 0.07], 0.5, -1);
  if (t.kick > 0) {
    t.kick = max(0, t.kick - dt * 2.4);
  }
  t.gun.position.z = (t.gz ??= t.gun.position.z) + (t.kick || 0);
}
export function aimTank(t, at, dt) {
  const dx = at.x - t.pos.x,
    dz = at.z - t.pos.z,
    w = wrap(atan2(-dx, -dz) - t.yaw),
    e = wrap(w - t.rel);
  t.rel = wrap(t.rel + clamp(e, -2.4 * dt, 2.4 * dt));
  t.tur.rotation.y = t.rel;
  for (const turret of t.extra || []) {
    turret.rotation.y = t.rel;
    turret.children[1].rotation.x = t.gun.rotation.x;
  }
  const d = hypot(dx, dz);
  t.gun.rotation.x =
    (t.el || 0) +
    clamp(
      atan2(at.y - t.pos.y - 1, d) + (d * GRAV) / (2 * SHELL * SHELL) - t.tp * cos(t.rel),
      t.el ? -0.08 : -0.2,
      t.stat.kind === 'aa87' || t.stat.kind === 'rcv87' ? 1.1 : 0.5,
    );
  return abs(e) < 0.07;
}
export function fireTank(t, at, own, dmg, spread) {
  const p = t.gun.localToWorld(V(0, 0, -t.gl));
  for (const turret of t.extra || []) {
    const from = turret.children[1].localToWorld(V(0,0,-t.gl));
    shoot(from,at,own,dmg,true,spread,t);
    muzzle(from,at.clone().sub(from).normalize(),0.32);
  }
  const near = hypot(at.x - t.pos.x, at.z - t.pos.z) < 15;
  shoot(near ? t.pos.clone().setY(t.y + 2) : p, at, own, dmg, true, spread, t);
  const f = at.clone().sub(p).normalize();
  muzzle(p, f, 0.42);
  boom(p, 0.45, 'gun');
  t.kick = 0.75;
  for (let i = 0; i < 5; i++)
    smoke.put(
      tmp.set(p.x + rnd(-1.5, 1.5), t.y + 0.4, p.z + rnd(-1.5, 1.5)),
      tv.set(rnd(-5, 5), 1.5, rnd(-5, 5)),
      1.1,
      1.5,
      5,
      [0.55, 0.48, 0.36],
      0.35,
      0,
      2,
    );
}
export function enemyTanks(dt, d, original, alive) {
  for (const e of game.tanks) {
    let me=original;
    const buddy=game.partner;
    if(buddy?.tank&&buddy.hp>0&&buddy.pos.distanceTo(e.pos)<me.pos.distanceTo(e.pos))me=buddy;
    if (game.front) {
      const targets = [...game.atanks,...game.troops,...(buddy?.tank&&buddy.hp>0?[buddy]:[]),...(game.land?.tank ? [game.land] : [])];
      me = targets.sort((a,b)=>a.pos.distanceTo(e.pos)*(a.tank?0.65:1)-b.pos.distanceTo(e.pos)*(b.tank?0.65:1))[0];
      if (!me) continue;
    }
    const r = hypot(me.pos.x - e.pos.x, me.pos.z - e.pos.z),
      hot = (game.front || game.riding) && alive && (game.tankCount || r < 250);
    let ft = null;
    if (!hot) {
      let q = 135;
      for (const t of [...game.troops, ...game.atanks])
        if (t.how === 'walk' || t.st === 'go') {
          const w = t.pos.distanceTo(e.pos) * (t.tank ? 0.6 : 1);
          if (w < q) {
            q = w;
            ft = t;
          }
        }
    }
    e.wp += dt;
    let thr = 0,
      turn = 0;
    if (hot) {
      const w = wrap(atan2(-(me.pos.x - e.pos.x), -(me.pos.z - e.pos.z)) - e.yaw);
      turn = clamp(w * 2, -1, 1);
      thr = r > 85 && abs(w) < 0.7 ? 1 : 0;
      if (r < 95) {
        turn = clamp((abs(w) - 1.1) * Math.sign(w) * 2, -1, 1);
        thr = sin(e.wp * 0.7) > 0.1 ? 0.6 : 0;
      }
    } else if (!ft && sin(e.wp * 0.25) > 0.4) {
      thr = 0.35;
      turn = sin(e.wp * 0.17) * 0.6;
    }
    moveTank(e, thr, turn, 7.5 * d.speed, dt);
    const at = hot
        ? lead(e.pos, me, SHELL)
        : ft
          ? ft.pos.clone().setY(ft.pos.y + 0.8)
          : tmp.copy(e.pos).addScaledVector(dirOf(e.yaw), 90).clone(),
      ok = aimTank(e, at, dt);
    e.cd -= dt;
    if (((hot && r < 210) || (ft && !game.tEnd)) && ok && e.cd < 0) {
      e.cd = d.gap * rnd(0.75, 1.2);
      fireTank(e, at, false, d.dmg * 7, d.spread * 0.7);
    }
  }
  for (let i = game.burnt.length - 1; i >= 0; i--) {
    const b = game.burnt[i];
    b.t += dt;
    if (b.t < 30 && random() < dt * 7) {
      smoke.put(jit(b.pos, 0.8), tv.set(0, 7, 0), rnd(2.5, 4), 2, 10, [0.05, 0.05, 0.05], 0.6, -1);
      if (b.t < 14) fire.put(jit(b.pos, 0.8), tv.set(0, 4, 0), 0.7, 2.4, 4, [3.4, 1.3, 0.3], 0.8);
    }
  }
}
