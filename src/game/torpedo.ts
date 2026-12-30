import * as T from 'three';
import { PI, V, abs, atan2, clamp, dirOf, exp, hypot, lerp, max, min, random, rnd, toward, wrap } from '../core/util';
import { GRAV } from '../data/rules';
import { sea } from '../render/sea';
import { skin } from '../render/materials';
import { Kit } from '../models/kit';
import { boom } from '../audio/sound';
import { ground } from '../world/base';
import { WHITE, blast, farP, jit, smoke, splash, tmp, tv } from '../render/particles';
import { cur, game } from './state';
import { say } from '../ui/message';
import { hurt } from './damage';
import { hid, inBox } from './submarine';

// 魚雷: 投下すると海面を走り、近くの敵艦へ少しずつ向きを変える
export const torpG = (() => {
  const k = new Kit();
  k.cyl(0, 0, 0, 0.42, 0.42, 5, '#8b9296', PI / 2);
  k.add(new T.SphereGeometry(0.42, 12, 8).scale(1, 1, 1.5), '#b0452f', 0, 0, -2.5);
  k.cyl(0, 0, 2.8, 0.1, 0.42, 0.8, '#8b9296', PI / 2);
  return k.mesh(skin).geometry;
})();
export const torpFoe = (x, z, yaw, m = 620, w = 0.8) => {
  let b = null,
    bd = 1e9;
  for (const e of [
    ...game.foes,
    ...(game.kj && !game.kj.ten && game.kj.hp > 0 && game.kj.rise > 0.6 ? [game.kj] : []),
  ]) {
    const X = e.pos.x - x,
      Z = e.pos.z - z,
      d = hypot(X, Z),
      a = abs(wrap(atan2(-X, -Z) - yaw));
    if (d < m && a < w && d * (1 + a) < bd) {
      bd = d * (1 + a);
      b = e;
    }
  }
  return b;
};
export function dropTorp() {
  const c = game.craft,
    f = dirOf(c.yaw);
  if (c.pos.y > 46) {
    say('もっと低く飛んで、海面の近くで投下しよう', 1.6);
    return 0.6;
  }
  if (ground(c.pos.x + f.x * 25, c.pos.z + f.z * 25) > -1) {
    say('海の上で投下しよう', 1.4);
    return 0.6;
  }
  const m = new T.Mesh(torpG, skin);
  m.position.copy(c.pos).add(V(0, -1.6, 0));
  m.rotation.order = 'YXZ';
  m.rotation.y = c.yaw;
  game.world.add(m);
  game.torps.push({
    m,
    p: m.position,
    yaw: c.yaw,
    v: c.vel.clone().setY(min(0, c.vel.y)),
    run: false,
    t: 0,
    d: c.stat.torp,
    tg: torpFoe(c.pos.x, c.pos.z, c.yaw),
  });
  boom(c.pos, 0.4, 'drop');
  say('魚雷を投下！', 1.3);
  return 4.2;
}
export function stepTorps(dt) {
  for (let i = game.torps.length - 1; i >= 0; i--) {
    const q = game.torps[i],
      p = q.p;
    q.t += dt;
    let hit = null,
      end = q.t > 13;
    const TL = q.foe
      ? game.FT
        ? [game.P, ...(game.CV ? [game.CV] : []), ...game.pals.filter(e => e.ship)]
        : [cur().ship ? cur() : game.P, ...game.pals.filter(e => e.ship)]
      : game.foes;
    if (!q.run) {
      q.v.y -= GRAV * dt;
      p.addScaledVector(q.v, dt);
      q.m.rotation.x = -0.35;
      if (p.y < sea(p.x, p.z)) {
        q.run = true;
        q.m.rotation.x = 0;
        q.sp = max(48, hypot(q.v.x, q.v.z) * 0.8);
        splash(p, 1.3);
      }
    } else {
      if (!q.foe && !q.ally && (!q.tg || q.tg.hp <= 0)) q.tg = torpFoe(p.x, p.z, q.yaw, 420, 0.9);
      if (q.foe && q.tg && q.t > 5) q.tg = null;
      q.sp = lerp(q.sp, 72, 1 - exp(-dt));
      if (q.tg) {
        const k = hypot(q.tg.pos.x - p.x, q.tg.pos.z - p.z) / q.sp,
          e = wrap(atan2(-(q.tg.pos.x + q.tg.vel.x * k - p.x), -(q.tg.pos.z + q.tg.vel.z * k - p.z)) - q.yaw);
        q.yaw += clamp(e, -(q.foe ? 0.2 : q.by ? 1 : 0.55) * dt, (q.foe ? 0.2 : q.by ? 1 : 0.55) * dt);
      }
      const f = dirOf(q.yaw);
      p.addScaledVector(f, q.sp * dt);
      p.y = toward(p.y, q.tg && hid(q.tg) ? -q.tg.depth : sea(p.x, p.z) - 0.25, dt * (p.y < -1 ? 9 : 60));
      q.m.rotation.y = q.yaw;
      if (p.y < -2 && random() < dt * 40)
        smoke.put(
          tmp.set(p.x - f.x * 3, p.y, p.z - f.z * 3),
          tv.set(0, 2, 0),
          1.2,
          0.3,
          1.3,
          [0.7, 0.9, 0.95],
          0.5,
          -1,
        );
      if (p.y > -2)
        for (let j = 0; j < dt * (farP(p) < 1 ? 18 : 70); j++)
          smoke.put(
            tmp.set(p.x - f.x * rnd(2, 5) + rnd(-0.5, 0.5), 0.5, p.z - f.z * rnd(2, 5) + rnd(-0.5, 0.5)),
            tv.set(rnd(-1.5, 1.5), rnd(0.5, 1.8), rnd(-1.5, 1.5)),
            rnd(1.3, 2.4),
            0.9,
            3.4,
            WHITE,
            0.55,
            1,
          );
      for (const e of TL)
        if (e.hp > 0 && inBox(e, p.x, p.z, 1.4) && abs((e.depth || 0) + p.y) < 7) {
          hit = e;
          break;
        }
      if (
        !q.foe &&
        !hit &&
        game.kj &&
        !game.kj.ten &&
        game.kj.hp > 0 &&
        game.kj.rise > 0.6 &&
        hypot(game.kj.pos.x - p.x, game.kj.pos.z - p.z) < 17
      )
        hit = game.kj;
      if (!hit && ground(p.x, p.z) > -0.6) end = true;
    }
    if (hit) {
      hurt(hit, q.d, !!q.ally);
      const a = V(p.x, 2, p.z);
      splash(a, 4);
      blast(a, 1.8);
      for (let j = 0; j < 26; j++)
        smoke.put(jit(a, 3), tv.set(rnd(-7, 7), rnd(22, 52), rnd(-7, 7)), rnd(1.3, 2.3), 2.4, 9, WHITE, 0.75, 22);
      boom(a, 1.5, 'gun');
      if (hit === cur() || !q.ally) game.shake = max(game.shake, 0.6);
      end = true;
      if (hit.hp > 0 && (hit === cur() || (!q.foe && !q.ally))) say(q.foe ? '魚雷を受けた！' : '魚雷が命中！', 1.6);
    } else if (end) splash(p, 1.6);
    if (end) {
      game.world.remove(q.m);
      game.torps.splice(i, 1);
    }
  }
}
