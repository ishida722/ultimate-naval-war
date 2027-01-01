import { V, abs, atan2, clamp, cos, dirOf, exp, hypot, lerp, max, min, rnd, sin, toward, wrap } from '../core/util';
import { GRAV, SHELL } from '../data/rules';
import { clock } from '../render/scene';
import { sea } from '../render/sea';
import { broadside } from './weapons';
import { boom } from '../audio/sound';
import { WHITE, fire, jit, muzzle, smoke, tmp, tv } from '../render/particles';
import { game, key, cur } from './state';
import { landAtBase } from '../world/landing';
import { floorAt } from '../world/base';
import { shoot } from './shots';
import { floatSub } from './submarine';

/* ---------- 船と飛行機の動き ---------- */
function floatShip(s, dt) {
  if (s.stat.tower === 'sky' && s.pos.y > 0) {
    s.o.position.copy(s.pos);
    s.o.rotation.set(s.vel.y * 0.004, s.yaw, s.turn * 0.12);
    return;
  }
  if (s.sub) return floatSub(s, dt);
  const f = dirOf(s.yaw),
    L = s.L * 0.36,
    a = sea(s.pos.x + f.x * L, s.pos.z + f.z * L),
    b = sea(s.pos.x - f.x * L, s.pos.z - f.z * L),
    r = cos(s.yaw) * 4,
    q = -sin(s.yaw) * 4,
    c = sea(s.pos.x + r, s.pos.z + q) - sea(s.pos.x - r, s.pos.z - q);
  if (s.stat.boat) {
    const k = min(1, abs(s.v) / 68);
    s.o.position.set(s.pos.x, (a + b) * 0.42 + 0.1 + k * 0.35, s.pos.z);
    s.o.rotation.set(
      ((a - b) / (2 * L)) * 0.8 + k * 0.075 + sin(clock.value * 7) * 0.012 * k,
      s.yaw,
      -c * 0.1 + s.turn * 0.26 * k,
    );
    return;
  }
  s.o.position.set(s.pos.x, (a + b) * 0.2 - 0.55, s.pos.z);
  s.o.rotation.set(((a - b) / (2 * L)) * 0.6, s.yaw, -c * 0.05 + s.turn * 0.05 * min(1, abs(s.v) / 15));
}
export function moveShip(s, thr, turn, mx, dt) {
  if ((game.DM || game.FT || game.ES) && s.hp <= 0) return;
  if (s.station) {
    s.o.position.copy(s.pos);
    s.o.rotation.y = s.yaw;
    return;
  }
  if (landAtBase(s, dt)) return;
  if (s.assemble && game.state==='play' && (s.merge??0)<1) {
    s.merge=min(1,(s.merge||0)+dt/2.5);
    s.assemble(s.merge);
  } else if (s.assemble && game.state === 'play' && (s.spacing || 0) !== Number(!!s.dispersed)) {
    s.spacing = toward(s.spacing || 0, s.dispersed ? 1 : 0, dt / 3);
    s.assemble(1, s.spacing * s.spacing * (3 - 2 * s.spacing));
  }
  s.v = toward(s.v, thr * mx * (thr < 0 ? 0.4 : 1), dt * (abs(thr) > 0.1 ? 7 : 4) * (s.stat.boat ? 3.4 : 1));
  s.turn = lerp(s.turn, turn, 1 - exp(-dt * 2.5));
  s.yaw += s.turn * dt * (s.stat.boat ? 1.05 : 0.42 * (s.stat.handling || 1)) * (0.35 + 0.65 * min(1, abs(s.v) / 14));
  dirOf(s.yaw, 0, s.vel).multiplyScalar(s.v);
  const sky = s.stat.tower === 'sky';
  if (sky) {
    const lift = game.state === 'play' && s === game.P && cur() === s ? key.rise - key.sink : 0;
    s.climb = toward(s.climb || 0, lift * 22, 44 * dt);
    s.vel.y = s.climb;
  }
  s.pos.addScaledVector(s.vel, dt);
  if (sky && (s.pos.y !== 0 || s.vel.y !== 0) && game.state === 'play') {
    // 船首から船尾まで地面を調べ、島の上では着水させない。
    let floor = 0;
    const f = dirOf(s.yaw);
    for (let z = -32; z <= 32; z += 8) {
      const h = floorAt(s.pos.x + f.x * z, s.pos.z + f.z * z);
      if (h > 0) floor = max(floor, h + 10);
    }
    s.pos.y = clamp(s.pos.y, floor, 180);
    if (s.pos.y === floor || s.pos.y === 180) s.vel.y = s.climb = 0;
  }
  if(s.assemble){
    // 浮き袋で船首・中央・船尾を支え、陸にも乗り上げる。
    let height=0;
    const f=dirOf(s.yaw);
    for(const z of [-54,-27,0,27,54])for(const x of [-25,0,25])
      height=max(height,floorAt(s.pos.x+f.x*z-f.z*x,s.pos.z+f.z*z+f.x*x));
    s.pos.y=max(height+.5,toward(s.pos.y,height+.5,dt*12));
    s.pos.x=clamp(s.pos.x,-1050,1050);s.pos.z=clamp(s.pos.z,-1000,800);
    s.o.position.copy(s.pos);s.o.position.y+=sin(clock.value*2)*.14;
    s.o.rotation.set(0,s.yaw,0);
    s.wake.step(s.pos,s.yaw,height>1?0:s.v,dt,s.L);
    return;
  }
  for (const i of game.isles) {
    if (sky && s.pos.y > 0) break;
    const dx = s.pos.x - i.x,
      dz = s.pos.z - i.z,
      d = hypot(dx, dz),
      m = i.r * 0.93 + s.B;
    if (d < m) {
      s.pos.x = i.x + (dx / d) * m;
      s.pos.z = i.z + (dz / d) * m;
      s.v *= exp(-dt * 1.5);
    }
  }
  s.pos.x = clamp(s.pos.x, -1050, 1050);
  s.pos.z = clamp(s.pos.z, -1000, 800);
  floatShip(s, dt);
  if(s.leak) {
    s.o.position.y -= min(2.7,s.leak*0.11);
    s.o.rotation.z += min(0.32,s.leak*0.012);
  }
  if (s.tracks && s.v) for (const roll of s.tracks) roll(s.v * dt);
  s.wake.step(s.pos, s.yaw, sky && s.pos.y > 0 ? 0 : s.sub ? s.v * (s.depth > 12 ? 0 : s.depth > 3 ? 0.3 : 0.8) : s.v, dt, s.L);
  s.puff -= dt;
  if (s.puff < 0) {
    s.puff = s.far ? 0.7 : game.FT ? 0.2 : 0.13;
    if (s.funnel) {
      const p = s.o.localToWorld(s.funnel.clone());
      smoke.put(
        jit(p, 0.4),
        tv.set(rnd(-0.5, 0.5), 4, rnd(-0.5, 0.5)),
        rnd(2, 3.4),
        1.6,
        8,
        [0.13, 0.13, 0.14],
        0.26,
        -0.6,
      );
    }
    if (s.pos.y <= 0 && abs(s.v) > 9 && !s.far && !(s.depth > 2)) {
      const f = dirOf(s.yaw),
        bx = s.pos.x + f.x * s.L * 0.47,
        bz = s.pos.z + f.z * s.L * 0.47;
      for (const e of [-1, 1])
        smoke.put(
          tmp.set(bx + cos(s.yaw) * e, 0.8, bz - sin(s.yaw) * e),
          tv.set(cos(s.yaw) * e * 6 + f.x * s.v * 0.5, rnd(3, 6), -sin(s.yaw) * e * 6 + f.z * s.v * 0.5),
          rnd(0.7, 1.1),
          1,
          3.6,
          WHITE,
          0.5,
          11,
        );
    }
    const h = s.hp / s.max;
    if (h < 0.6 && !(s.depth > 3)) {
      const q = s.o.localToWorld(V(rnd(-1.5, 1.5), 5, rnd(-6, 9)));
      smoke.put(q, tv.set(rnd(-1, 1), 7, rnd(-1, 1)), rnd(2.5, 4), 2.4, 13, [0.06, 0.06, 0.06], 0.65 * (1 - h), -1);
      if (h < 0.35) fire.put(q, tv.set(0, 5, 0), 0.7, 2.5, 4, [4, 1.5, 0.3], 0.8);
    }
  }
  if (s.hit > 0) s.hit -= dt;
}
export function aimGuns(s, at, dt) {
  for (const t of s.turrets) {
    if (t.broken) { t.ok = false; continue; }
    const p = s.o.localToWorld(t.g.position.clone()),
      dx = at.x - p.x,
      dz = at.z - p.z,
      rel = wrap(atan2(-dx, -dz) - s.yaw - t.rest),
      c = t.wing ? clamp(rel, t.wing > 0 ? -2.6 : -0.1, t.wing > 0 ? 0.1 : 2.6) : clamp(rel, -2.45, 2.45);
    t.rel = toward(t.rel, c, dt * 1.7 * (t.fast || 1));
    t.g.rotation.y = t.rest + t.rel;
    t.ok = abs(t.rel - rel) < 0.06;
    const d = hypot(dx, dz);
    t.bm.rotation.x = clamp(atan2(at.y - p.y, d) + ((d * GRAV) / (2 * SHELL * SHELL)) * 1.6, s.stat.tower === 'sky' ? -0.8 : -0.05, 0.75);
  }
}
export function salvo(s, at, own, dmg, spread) {
  if(s.assemble&&s.merge<1)return 0;
  if (s.stat.broad) return broadside(s, at, own, dmg);
  let n = 0;
  s.turrets.forEach(t => {
    if (t.broken || !t.ok) return;
    const k = n++;
    game.queue.push([
      k * (s.assemble ? .009 : .09),
      () => {
        if (s.hp <= 0) return;
        const fw = V();
        t.xs.forEach(x => {
          const p = t.bm.localToWorld(V(x, 0, -t.len)),
            q = t.bm.localToWorld(V(x, 0, -t.len - 1));
          fw.copy(q).sub(p).normalize();
          const c = cos(t.g.rotation.y + s.yaw),
            sn = -sin(t.g.rotation.y + s.yaw);
          shoot(p, at.clone().add(V(x * c * 1.1, 0, x * sn * 1.1)), own, dmg, true, spread, s);
        });
        muzzle(t.bm.localToWorld(V(0, 0, -t.len)), fw, t.mz || 0.9);
        if (!s.assemble || k % 10 === 0) boom(s.pos, own ? 0.6 : 0.5, t.snd || 'gun');
        t.bm.position.z = t.bm.z0 = t.bm.z0 ?? t.bm.position.z;
        t.kick = 1.1 * (t.kf || 1);
      },
    ]);
  });
  return n;
}
export const recoil = (s, dt) => {
  for (const t of s.turrets)
    if (t.kick) {
      t.kick = max(0, t.kick - dt * 1.6);
      t.bm.position.z = t.bm.z0 + t.kick;
    }
};
