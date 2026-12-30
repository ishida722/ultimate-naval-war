import * as T from 'three';
import { V, abs, atan2, cos, dirOf, hypot, max, rnd, sin, wrap } from '../core/util';
import { boom } from '../audio/sound';
import { WHITE, fire, jit, smoke, tv } from '../render/particles';
import { cur, game } from './state';
import { shoot, shotG, shotM } from './shots';
import { say } from '../ui/message';
import { fireTank } from './tanks';

// 帆船の一斉射撃: 狙った相手のいる側の大砲を、前から順に撃つ
export function broadside(s, at, own, dmg) {
  const w = wrap(atan2(-(at.x - s.pos.x), -(at.z - s.pos.z)) - s.yaw),
    q = w > 0 ? -1 : 1,
    a = abs(w);
  if (a < 0.55 || a > 2.6) {
    if (s === cur() && game.msgT <= 0) say('船を横に向けると、横の大砲で撃てる', 1.4);
    return 0;
  }
  const f = dirOf(s.yaw),
    n = 16;
  for (let i = 0; i < n; i++)
    game.queue.push([
      i * 0.055,
      () => {
        if (s.hp <= 0) return;
        const z = (i / (n - 1) - 0.5) * 0.62,
          p = s.o.localToWorld(V(q * s.B * 0.53, 1.8 + (i % 3) * 1.55, z * s.L)),
          t = at.clone().addScaledVector(f, -z * s.L * 0.3);
        shoot(p, t, own, dmg, true, 0.006, s);
        const v = tv.set(cos(s.yaw) * q, 0, -sin(s.yaw) * q);
        fire.put(p, v.clone().multiplyScalar(12), 0.12, 1.8, 3.2, [5, 2.6, 0.8], 1);
        for (let j = 0; j < 3; j++)
          smoke.put(
            jit(p, 0.5),
            V(v.x * rnd(5, 13), rnd(0.5, 2.5), v.z * rnd(5, 13)),
            rnd(1.6, 2.8),
            1.5,
            6.5,
            [0.82, 0.82, 0.8],
            0.55,
            -0.15,
          );
        if (!(i % 3)) boom(p, 0.6, 'gun');
      },
    ]);
  return n;
}
// 車両の武器: ない場合は戦車砲、mg=機関銃と機関砲、how=りゅう弾砲、rk=ロケット弾
export function rocket(t, tg, at, dmg, i = 0, own = true) {
  const L = t.rkp || t.vls,
    q = L ? L[i % L.length] : [0, 2.4, -1],
    p = (t.rkp ? t.gun : t.o).localToWorld(V(...q)),
    m = new T.Mesh(shotG, own ? shotM.own : shotM.foe),
    v = t.rkp
      ? t.gun
          .localToWorld(V(q[0], q[1], q[2] - 10))
          .sub(p)
          .setLength(190)
      : at.clone().sub(p).setLength(190);
  if (t.rkp && hypot(at.x - p.x, at.z - p.z) > 90) v.y += 45;
  m.scale.set(0.42, 0.42, 2.4);
  m.position.copy(p);
  game.world.add(m);
  game.shots.push({ m, v, own, dmg, gun: true, tg: tg || { hp: 1, pos: at.clone() }, life: 6, by: t });
  boom(p, 0.45, 'splash');
  for (let j = 0; j < 4; j++) smoke.put(jit(p, 0.8), tv.copy(v).multiplyScalar(-0.05), 1.2, 1.4, 5, WHITE, 0.6);
}
export function vehShot(t, at, own, dmg, spread) {
  const w = t.stat.wp;
  if (!w) return fireTank(t, at, own, dmg, spread);
  if (w === 'mg') {
    t.alt2 = !t.alt2;
    const p = t.gun.localToWorld(V(t.tw ? (t.alt2 ? 1 : -1) * t.tw : 0, 0, -t.gl));
    shoot(
      hypot(at.x - t.pos.x, at.z - t.pos.z) < 12 ? t.pos.clone().setY(t.y + 2.2) : p,
      at,
      own,
      dmg,
      false,
      spread * 2,
      t,
    );
    game.shots.at(-1).lt = dmg > 11.5 ? 0.65 : 0.38;
    fire.put(p, V(), 0.06, t.stat.damage > 12 ? 1.8 : 1.1, 2, [5, 3, 1], 1);
    boom(p, t.stat.damage > 12 ? 0.6 : 0.42, 'mg');
    t.kick = 0.12;
  } else if (w === 'rk') {
    const tg = game.lock && t === game.land ? game.lock : null;
    for (let i = 0; i < t.stat.n; i++)
      game.queue.push([
        i * 0.13,
        () => {
          if (t.hp > 0) rocket(t, tg, at.clone().add(tg ? V() : V(rnd(-7, 7), 0, rnd(-7, 7))), dmg, i, own);
        },
      ]);
  } else {
    fireTank(t, at, own, dmg * 0.25, spread);
    const q = game.shots.at(-1);
    if (own) q.he = dmg;
    game.shake = max(game.shake, t === game.land ? 0.5 : 0);
  }
}
