import { V, clamp, dirOf, hypot, min } from '../core/util';
import { BULLET, SHELL } from '../data/rules';
import { cam } from '../render/scene';
import { boom } from '../audio/sound';
import { landH } from '../world/base';
import { tmp } from '../render/particles';
import { cur, game } from './state';
import { lead, shoot } from './shots';
import { SONAR, hid } from './submarine';

export function pickLock() {
  let best = null,
    bd = 0.2;
  if (game.IB && game.land.hp <= 0) return null;
  const f = dirOf(game.lookYaw, game.pitch);
  for (const t of [
    ...(game.kj && game.kj.hp > 0 && game.kj.rise > 0.6 ? [game.kj] : []),
    ...game.foes,
    ...game.airs,
    ...game.tanks,
    ...(game.ES && !cur().stat.liner ? game.ES.bergs.filter(b => b.pos.distanceTo(cur().pos) < 340) : []),
    ...(game.front || game.riding || game.flying ? game.men : []),
    ...(game.base.hp <= 0 ? [] : game.riding && (game.land.tank || game.land.robot) ? game.parts : [game.base]),
  ]) {
    if (t.sub && hid(t) && t.pos.distanceTo(cur().pos) > SONAR) continue;
    const p = tmp.copy(t.pos).sub(cam.position);
    if (
      p.dot(f) < 0 ||
      t.pos.distanceTo(cur().pos) >
        (t.troop
          ? game.front && cur().ship ? 600 : game.flying
            ? 260
            : cur().cls === 'sniper'
              ? 340
              : 210
          : game.flying
            ? 620
            : game.riding
              ? game.land.tank
                ? 380
                : game.land.robot
                  ? 600
                  : 420
              : t.tank
                ? 600
                : 760)
    )
      continue;
    p.copy(t.pos);
    if (t.ship) p.y = t.sub ? 1.5 - t.depth : t.stat?.tower === 'sky' ? t.pos.y + 4 : 4;
    if (t.troop) p.y += 1.7 - (t.low||0)*1.1;
    p.project(cam);
    const d =
      hypot(p.x * cam.aspect, p.y - aimY) *
      (t.troop && !me0() ? 1.6 : 1) *
      (t.base ? 1.35 : t.ice ? 1.7 : t.kaiju ? 0.8 : 1) *
      (t === game.lock ? 0.8 : 1) *
      (game.riding && (game.land.tank || game.land.robot)
        ? t.tank
          ? clamp(t.pos.distanceTo(game.land.pos) / 90, 0.25, 0.75)
          : t.part
            ? 0.8
            : 1.7
        : 1);
    if (d < bd) {
      bd = d;
      best = t;
    }
  }
  return best;
}
export const me0 = () => !!cur().troop,
  aimY = 0.12; // 照準の高さ。画面の中央より少し上
export function aimPoint() {
  const d = V(0, aimY, 0.5).unproject(cam).sub(cam.position).normalize(),
    me = cur();
  if (game.lock) return lead(me.pos, game.lock, game.flying || me.lander || me.troop ? BULLET : SHELL);
  let t = 700;
  if (me.tank || me.troop || me.robot) {
    t = 400;
    for (let q = me.robot ? 44 : me.tank ? 22 : 12; q < 400; q += 5) {
      const p = tmp.copy(cam.position).addScaledVector(d, q);
      if (p.y < landH(p.x, p.z)) {
        t = q;
        break;
      }
    }
  }
  if (d.y < -0.001) t = min(t, -cam.position.y / d.y);
  return cam.position.clone().addScaledVector(d, t);
}
let guardCd = 0; // 大型の爆撃機は、近くの敵機を機銃で自動的に撃つ
export function guard(dt) {
  if (!game.craft.stat.guard || (guardCd -= dt) > 0) return;
  let e = null,
    d = 300;
  for (const a of game.airs) {
    const q = a.pos.distanceTo(game.craft.pos);
    if (q < d) {
      d = q;
      e = a;
    }
  }
  if (!e) return;
  guardCd = 0.2;
  const p = game.craft.pos.clone().add(V(0, 1.5, 0));
  shoot(p, lead(p, e, BULLET), true, 3.5, false, 0.02);
  boom(p, 0.35, 'mg');
}
