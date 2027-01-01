import * as T from 'three';
import { PI, V, abs, clamp, cos, dirOf, exp, hypot, max, min, rnd, sin } from '../core/util';
import { layers } from '../data/workshop';
import { BULLET, DIFF, GRAV, SHELL } from '../data/rules';
import { cfg } from '../data/config';
import { sea } from '../render/sea';
import { skin } from '../render/materials';
import { Kit } from '../models/kit';
import { boom } from '../audio/sound';
import { ground, solid } from '../world/base';
import { WHITE, blast, fire, smoke, splash, tmp, tv } from '../render/particles';
import { cur, game } from './state';
import { hitK, rockHit } from './kaiju';
import { hurt } from './damage';
import { DMK } from '../modes/deathmatch';
import { FWEAK } from '../modes/fleet';
import { iceHit } from '../modes/escort';
import { MANHIT, al2 } from './infantry-ai';

export const shotG = new T.CylinderGeometry(0.5, 0.28, 1, 6).rotateX(PI / 2),
  shotM = {
    own: new T.MeshBasicMaterial({ color: new T.Color(6, 3.4, 1.2) }),
    foe: new T.MeshBasicMaterial({ color: new T.Color(7, 1.1, 0.5) }),
  };

/* ---------- 弾 ---------- */
export function shoot(from, to, own, dmg, gun, spread = 0, by?) {
  if (game.ops?.主砲研究 && by===game.P && gun && own) dmg*=1.5;
  if (game.FT && (own ? game.FT.fA : game.FT.fB).hp <= 0) dmg *= FWEAK;
  const d = to.clone().sub(from),
    len = max(d.length(), 1),
    sp = gun ? SHELL : BULLET,
    t = len / sp;
  const v = d.normalize().multiplyScalar(sp);
  if (gun) v.y += 0.5 * GRAV * t;
  v.x += rnd(-1, 1) * spread * sp;
  v.y += rnd(-0.5, 0.5) * spread * sp;
  v.z += rnd(-1, 1) * spread * sp;
  const m = new T.Mesh(shotG, own ? shotM.own : shotM.foe);
  if (gun) m.scale.set(0.55, 0.55, 5);
  else m.scale.set(0.22, 0.22, 7);
  m.position.copy(from);
  m.lookAt(from.clone().add(v));
  game.world.add(m);
  game.shots.push({ m, v, own, dmg, gun, life: gun ? 3.4 : 1.5, by });
}
export const bombG = (() => {
  const k = new Kit(),
    q = (z, a) => Array.from({ length: 11 }, (_, i) => [cos((i / 10) * 2 * PI) * a, sin((i / 10) * 2 * PI) * a, z]);
  k.loft([q(1.3, 0.03), q(1, 0.22), q(0.4, 0.32), q(-0.5, 0.3), q(-1.2, 0.1)], '#3f4a35');
  k.box(0, 0, -1.15, 0.75, 0.04, 0.5, '#2b3326');
  k.box(0, 0, -1.15, 0.04, 0.75, 0.5, '#2b3326');
  return k.mesh(skin).geometry;
})();
const fallTime = (y, vy) => (vy + Math.sqrt(max(0, vy * vy + 2 * GRAV * max(y, 0.1)))) / GRAV;
export function bombSight() {
  const p = game.craft.pos,
    vy = min(0, game.craft.vel.y),
    t = fallTime(p.y - 1.5, vy),
    q = V(p.x + game.craft.vel.x * t, 0, p.z + game.craft.vel.z * t),
    g = ground(q.x, q.z);
  if (g > 0) q.y = g;
  return q;
}
// 着弾点の近くに敵がいれば、その敵に向けて少し軌道を補正する
export function bombTarget() {
  const q = bombSight();
  let b = null,
    bd = 1;
  for (const t of [
    ...(game.kj && game.kj.hp > 0 && game.kj.rise > 0.6 ? [game.kj] : []),
    ...game.foes,
    ...game.tanks,
    ...(game.base.hp > 0 ? [game.base] : []),
  ]) {
    const d = hypot(q.x - t.pos.x, q.z - t.pos.z) / (t.base ? 95 : 60);
    if (d < bd) {
      bd = d;
      b = t;
    }
  }
  return b;
}
export function dropBomb(i, n) {
  if (!game.flying || !game.craft || game.craft.hp <= 0) return;
  const p = game.craft.pos.clone().add(V(0, -1.4, 0)),
    v = game.craft.vel.clone();
  v.y = min(0, v.y);
  const t = fallTime(p.y, v.y),
    e = bombTarget(),
    sp = e ? (e.base ? 30 : 13) : 16;
  if (e) {
    const m = 50 / max(t, 0.5);
    v.x += clamp((e.pos.x + e.vel.x * t - p.x) / t - v.x, -m, m);
    v.z += clamp((e.pos.z + e.vel.z * t - p.z) / t - v.z, -m, m);
  }
  const f = dirOf(e?.yaw ?? game.craft.yaw),
    k = ((i + 0.5) / n - 0.5) * 2 * sp;
  v.x += (f.x * k + rnd(-3, 3)) / t;
  v.z += (f.z * k + rnd(-3, 3)) / t;
  const m = new T.Mesh(bombG, skin);
  m.castShadow = true;
  m.position.copy(p);
  game.world.add(m);
  game.shots.push({
    m,
    v,
    own: true,
    dmg: game.craft.stat.ord?.dmg || game.craft.stat.damage * (game.craft.dmgX || 1),
    gun: true,
    bomb: true,
    life: 14,
  });
  boom(p, 0.25, 'drop');
}
function bombHit(p, d) {
  for (const t of [...game.men]) if (t.pos.distanceTo(p) < 15) hurt(t, d);
  if (hitK(p, 14)) hurt(game.kj, d);
  for (const e of [...game.tanks]) {
    const q = p.distanceTo(e.pos);
    if (q < 20) hurt(e, q < 11 ? d : d * 0.5);
  }
  for (const e of [...game.foes])
    if (inShip(e, p, 2)) hurt(e, d);
    else if (inShip(e, p, 11)) hurt(e, d * 0.35);
  if (game.base.hp > 0 && hypot(p.x - game.base.pos.x, p.z - game.base.pos.z) < 66) hurt(game.base, d * 0.33);
}
export const lead = (from, t, sp) => {
  const p = t.pos.clone();
  if (t.troop) p.y += 1.7 - (t.low||0)*1.1;
  if (t.ship) p.y = (t.assemble || t.stat?.tower === 'sky' ? t.pos.y : 0) + 2.6;
  for (let i = 0; i < 2; i++) {
    const k = from.distanceTo(p) / sp;
    p.copy(t.pos).addScaledVector(t.vel, k);
    if (t.ship) p.y = (t.assemble || t.stat?.tower === 'sky' ? t.pos.y : 0) + 2.6;
  }
  return p;
};
export const inShip = (s, p, m = 0) => {
  const y = p.y - (s.assemble || s.stat?.tower === 'sky' ? s.pos.y : 0);
  const workshop = s.stat?.kind === 'workshop';
  if (y > (workshop ? 21 : 9) + m || y < -3 || (s.sub && (s.depth > 3 || p.y > 4.6 + m))) return false;
  const dx = p.x - s.pos.x,
    dz = p.z - s.pos.z,
    f = -sin(s.yaw) * dx - cos(s.yaw) * dz,
    r = cos(s.yaw) * dx - sin(s.yaw) * dz;
  if (s.assemble && s.spacing > 0) {
    if (abs(r) <= 32.5 + m && abs(f) <= 8.5 + m) return true;
    return s.modules.some(({body}) =>
      abs(r - body.position.x) <= 6.3 + m && abs(f + body.position.z) <= 31 + m);
  }
  if (workshop) {
    // 高い段や左右に張り出した翼も、実際にパーツがある場所で判定。
    for (let level = 0; level < layers.length; level++) {
      if (abs(y - 6 * level - 2) > 4 + m) continue;
      const grid = s.stat[layers[level]];
      for (let i = 0; i < 49; i++) {
        if (grid[i] !== '.' && abs(r - (i % 7 - 3) * 6) <= 3 + m &&
            abs(f + (Math.floor(i / 7) - 3) * 6) <= 3 + m) return true;
      }
    }
    return false;
  }
  return abs(f) < s.L / 2 + m && abs(r) < s.B / 2 + 0.5 + m;
};
export function stepShots(dt) {
  for (let i = game.shots.length - 1; i >= 0; i--) {
    const s = game.shots[i],
      p = s.m.position;
    let done = false;
    s.life -= dt;
    if (s.tg) {
      if (s.tg.hp > 0) {
        tmp.copy(s.tg.pos);
        if (s.tg.ship) tmp.y = (s.tg.stat?.tower === 'sky' ? s.tg.pos.y : 0) + 3;
        s.v.lerp(tmp.sub(p).normalize().multiplyScalar(190), 1 - exp(-dt * 5)).setLength(190);
      }
      for (let q = 0; q < 2; q++)
        smoke.put(
          tmp.copy(p).addScaledVector(s.v, -dt * q * 0.5),
          tv.set(0, 0.6, 0),
          rnd(0.7, 1.2),
          0.7,
          2.6,
          WHITE,
          0.45,
        );
    } else if (s.gun) s.v.y -= GRAV * dt;
    for (let k = 0; k < 4 && !done; k++) {
      p.addScaledVector(s.v, dt / 4);
      if (s.bomb) {
        const g = ground(p.x, p.z),
          near = hitK(p, 2) || game.foes.some(e => inShip(e, p, 1.2)) || game.tanks.some(e => p.distanceTo(e.pos) < 4),
          bs = game.base.hp > 0 && hypot(p.x - game.base.pos.x, p.z - game.base.pos.z) < 48 && p.y < 10;
        if (near || bs || p.y < max(g, sea(p.x, p.z))) {
          const wet = !near && !bs && g < 0;
          bombHit(p, s.dmg);
          wet ? splash(p, 1.9) : blast(p, 1.25);
          game.shake = max(game.shake, 0.3);
          done = true;
        }
        continue;
      }
      if (game.ES)
        for (const b of game.ES.bergs)
          if (p.y < b.r * 1.05 && hypot(p.x - b.pos.x, p.z - b.pos.z) < b.r * 0.88) {
            iceHit(b, s.gun ? s.dmg : s.dmg * 0.4);
            s.gun ? blast(p, 0.4) : spark(p);
            done = true;
            break;
          }
      if (done) break;
      const partner=game.partner;
      if(!s.own&&partner?.hp>0&&(partner.ship?inShip(partner,p):p.distanceTo(partner.pos)<(partner.tank?3.6:6))){
        partner.hp=Math.max(0,partner.hp-s.dmg);
        blast(p,.45);done=true;break;
      }
      const al = !!s.by?.pal || !!s.by?.ally || (!!s.by?.carrier && !game.onCV);
      if (s.own) {
        for (const e of game.foes)
          if (inShip(e, p, 1.2)) {
            hurt(e, s.gun ? s.dmg : s.dmg * (s.lt || 0.5), al);
            s.gun ? blast(p, 0.6) : spark(p);
            done = true;
            break;
          }
        if (!done)
          for (const e of game.airs)
            if (p.distanceTo(e.pos) < (s.gun ? 13 : 6)) {
              hurt(e, s.gun ? s.dmg * 4 : s.dmg, al);
              s.gun ? blast(p, 0.6) : spark(p);
              done = true;
              break;
            }
        if (!done && hitK(p)) {
          hurt(game.kj, s.gun ? s.dmg : s.dmg * 0.6);
          s.gun ? blast(p, 0.9) : spark(p);
          done = true;
        }
        if (!done)
          for (const e of game.tanks)
            if (p.distanceTo(e.pos) < (s.gun ? 4.6 : 4)) {
              hurt(e, s.dmg * (s.lt || 1));
              s.gun ? blast(p, 0.6) : spark(p);
              done = true;
              break;
            }
        if (
          !done &&
          game.base.hp > 0 &&
          (s.by?.troop || s.by?.ally || (s.by === game.land && game.land)
            ? solid(p.x, p.z, 0.6) && p.y < 15
            : hypot(p.x - game.base.pos.x, p.z - game.base.pos.z) < 62 && p.y < 11)
        ) {
          hurt(game.base, s.dmg * (s.lt || 1) * (s.by?.troop ? 0.24 : 0.7));
          s.gun ? blast(p, 0.8) : spark(p);
          done = true;
        }
      } else if (
        cur().troop
          ? false
          : game.flying
            ? p.distanceTo(game.craft.pos) < max(5, (game.craft.stat.size || 10) * 0.42)
            : game.riding
              ? p.distanceTo(game.land.pos) < (game.land.tank ? 3.6 : game.land.big ? 13 : 7.5)
              : inShip(cur(), p)
      ) {
        hurt(cur(), s.dmg * (game.DM ? 1.7 : 1) * (s.by?.troop && !s.gun && (cur().tank || cur().robot) ? 0.25 : 1));
        s.gun ? blast(p, 0.55) : spark(p);
        game.shake = max(game.shake, s.gun ? 0.7 : 0.25);
        done = true;
      } else
        for (const e of game.FT || game.ES ? [game.P, ...(game.CV ? [game.CV] : []), ...game.pals] : game.pals)
          if (e.hp > 0 && e !== cur() && (e.ship ? inShip(e, p, 1.2) : p.distanceTo(e.pos) < (s.gun ? 11 : 6))) {
            hurt(e, s.dmg * (game.FT ? 1 : game.ES ? 1.5 : DMK) * (e.ship ? 1 : 1.6));
            s.gun ? blast(p, 0.6) : spark(p);
            done = true;
            break;
          }
      if (!done && !s.own)
        for (const e of game.atanks)
          if (p.distanceTo(e.pos) < 3.8) {
            hurt(e, s.dmg * (s.by?.troop && !s.gun ? 0.25 : 1));
            s.gun ? blast(p, 0.55) : spark(p);
            done = true;
            break;
          }
      if (!done) {
        for (const e of s.own ? game.men : game.troops) {
          const u = clamp(
              -((e.pos.x - p.x) * s.v.x + (e.pos.y + 1.6 - (e.low||0) - p.y) * s.v.y + (e.pos.z - p.z) * s.v.z) / s.v.lengthSq(),
              0,
              dt / 4,
            ),
            x = p.x - s.v.x * u - e.pos.x,
            y = p.y - s.v.y * u - e.pos.y,
            z = p.z - s.v.z * u - e.pos.z;
          if (x * x + z * z > 1.7 || y < -0.5 || y > 3.4 - 2.2*(e.low||0)) continue;
          hurt(
            e,
            s.gun
              ? s.dmg * 0.5
              : s.by?.troop
                ? s.by.me
                  ? s.mh || 5
                  : (s.mh || MANHIT) * (s.by.foe && game.IB ? DIFF[cfg.diff].man || 1 : 1)
                : max(4, s.dmg),
            al || (s.by?.troop && !s.by.me),
          );
          s.gun ? blast(p, 0.45) : spark(p);
          done = true;
          break;
        }
        if (!done && s.by?.troop && p.y < 13 && solid(p.x, p.z, 0) && (!s.own || game.base.hp <= 0)) {
          s.gun ? blast(p, 0.45) : spark(p);
          done = true;
        }
      }
      if (!done && p.y < sea(p.x, p.z) && ground(p.x, p.z) < 0) {
        splash(p, s.gun ? 1 : 0.3);
        done = true;
      }
      if (!done && p.y < 60 && p.y < ground(p.x, p.z)) {
        s.gun ? blast(p, 0.5) : spark(p);
        done = true;
      }
    }
    if (done && s.he) {
      bombHit(p, s.he * 0.75);
      blast(p, 1.4);
    }
    if (done && s.gun)
      for (const t of [...(s.own ? game.men : game.troops)])
        if (t.how === 'walk' && t.pos.distanceTo(p) < (s.rad || 6)) hurt(t, s.dmg * 1.8, al2(s));
    if (done && s.rock) rockHit(p);
    if (done || s.life < 0) {
      game.world.remove(s.m);
      game.shots.splice(i, 1);
    } else s.m.lookAt(tmp.copy(p).add(s.v));
  }
}
export function spark(p) {
  for (let i = 0; i < 4; i++)
    fire.put(p, tv.set(rnd(-14, 14), rnd(2, 16), rnd(-14, 14)), 0.35, 1.2, 0.4, [5, 3, 1], 1, 12);
  smoke.put(p, tv.set(0, 3, 0), 0.9, 1, 4, [0.35, 0.35, 0.35], 0.5);
}
