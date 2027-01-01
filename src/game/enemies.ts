import { sinkShip } from "./wreck";
import { flyBomber, frontTarget } from '../modes/front';
import * as T from 'three';
import { PI, V, abs, atan2, clamp, hypot, lerp, max, min, random, rnd, smooth, wrap } from '../core/util';
import { BULLET, DIFF, SHELL } from '../data/rules';
import { cfg } from '../data/config';
import { boom } from '../audio/sound';
import { ground } from '../world/base';
import { blast, fire, smoke, splash, tmp, tv } from '../render/particles';
import { cur, game } from './state';
import { lead, shoot, shotG, shotM } from './shots';
import { thiefTo } from '../modes/flag';
import { NONE, PALD, tgt } from '../modes/deathmatch';
import { SONAR, hid, hunt, subAI } from './submarine';
import { driveLiner } from '../modes/escort';
import { aimGuns, moveShip, recoil, salvo } from './ship-motion';
import { posePlane } from './flight';
import { enemyTanks } from './tanks';
import { aimPoint } from './aim';

// 誘導ミサイル。照準で捕捉した敵を追いかける
export function missiles(c, n, x, y, dmg) {
  const tg = game.lock || { hp: 0 },
    at = aimPoint();
  for (let i = 0; i < n; i++)
    game.queue.push([
      i * 0.16,
      () => {
        if (c.hp <= 0 || (c !== game.craft && c !== game.P && c !== game.land) || (c === game.craft && !game.flying))
          return;
        const w = c.vls?.[i % c.vls.length],
          p =
            typeof w === 'function'
              ? w()
              : c.o.localToWorld(w ? V(...w) : V(i % 2 ? x : -x, y, c.stat.boat ? 4 : -1.4)),
          m = new T.Mesh(shotG, shotM.own),
          v = at.clone().sub(p).setLength(190);
        if (c.stat.boat) v.y += 45;
        else if (c.vls) v.y += c.robot ? 50 : c.runs ? 28 : 80;
        m.scale.set(0.42, 0.42, 2.4);
        m.position.copy(p);
        game.world.add(m);
        game.shots.push({ m, v, own: true, dmg, gun: true, tg, life: 5 });
        boom(p, 0.45, 'splash');
      },
    ]);
}
const FTDMG = { easy: 0.7, normal: 1, hard: 1.25, max: 1.5, god: 1.75 };
export function enemies(dt) {
  if (game.FT) game.FT.all = [...game.foes, ...game.pals.filter(a => a.ship), game.P, ...(game.CV ? [game.CV] : [])];
  const d = DIFF[cfg.diff],
    me = cur(),
    alive = me.hp > 0 && !game.tEnd;
  enemyTanks(dt, d, me, alive);
  for (const e of [...game.foes, ...game.pals.filter(a => a.ship)]) {
    if (game.ES && e === game.ES.tt) {
      driveLiner(e, dt);
      recoil(e, dt);
      continue;
    }
    if(e.raid){
      e.pos.z+=dt*10;
      e.o.position.copy(e.pos);
      e.o.rotation.y=PI;
      e.wake.step(e.pos,PI,10,dt,e.L);
      continue;
    }
    if (e.sub) {
      subAI(e, dt);
      continue;
    }
    const me = tgt(e, dt),
      alive = me.hp > 0 && !game.tEnd && !hid(me);
    if (me.sub && me.hp > 0) hunt(e, me, me.pos.distanceTo(e.pos), dt);
    const mp = me.sub && hid(me) && e.lk && me.pos.distanceTo(e.pos) > SONAR ? e.lk : me.pos,
      dx = mp.x - e.pos.x,
      dz = mp.z - e.pos.z,
      r = hypot(dx, dz);
    let want = atan2(-dx, -dz);
    if (e.thief) {
      const q = thiefTo(e);
      want = atan2(-(q.x - e.pos.x), -(q.z - e.pos.z));
    } else if (e.carrier) want += r < 560 ? PI : (PI / 2) * e.side;
    else if (game.ES && e.pal && (me === NONE || e.pos.distanceTo(game.ES.tt.pos) > 230)) {
      const q = e.pos.x >= game.ES.tt.pos.x ? 90 : -90;
      want = atan2(-(game.ES.tt.pos.x + q - e.pos.x), -(game.ES.tt.pos.z - 70 - e.pos.z));
    } else if (e.assemble && r < 550) want += e.side * (r < 240 ? 1.95 : PI / 2);
    else if (r < 330 && !hid(me)) want += e.side * lerp(2, 1.25, smooth(150, 330, r));
    for (const i of game.isles) {
      const ix = i.x - e.pos.x,
        iz = i.z - e.pos.z,
        q = hypot(ix, iz) - i.r;
      if (q < 110) {
        const a = wrap(atan2(-ix, -iz) - want);
        if (abs(a) < 1.3) want -= Math.sign(a || 1) * (1.4 - abs(a)) * smooth(110, 20, q) * 1.3;
      }
    }
    for (const o of game.FT ? game.FT.all : game.DM ? [...game.foes, ...game.pals, game.P] : game.foes)
      if (o !== e && o.ship) {
        const q = hypot(e.pos.x - o.pos.x, e.pos.z - o.pos.z);
        if (q < 85) {
          tmp.copy(e.pos).sub(o.pos).setY(0).normalize();
          e.pos.addScaledVector(tmp, dt * (85 - q) * 0.12);
        }
      }
    if (game.CV && !game.FT && !e.thief) {
      const q = e.pos.distanceTo(game.CV.pos);
      if (q < 105) e.pos.addScaledVector(tmp.copy(e.pos).sub(game.CV.pos).setY(0).normalize(), dt * (105 - q) * 0.4);
    }
    const t = clamp(wrap(want - e.yaw) * 1.6, -1, 1);
    moveShip(
      e,
      1,
      t,
      e.thief
        ? (game.FL.own.by === e ? 27 : 33) * d.speed ** 0.6
        : game.FT
          ? e.spd
          : e.stat.boat
            ? 30
            : game.DM
              ? 20
              : game.ES
                ? e.pal
                  ? me === NONE && e.pos.z < game.ES.tt.pos.z - 90
                    ? 6
                    : 20
                  : 16 * d.speed ** 0.5
                : 15 * d.speed,
      dt,
    );
    const at = lead(e.pos, me, SHELL);
    aimGuns(e, at, dt);
    recoil(e, dt);
    e.cd -= dt;
    if (game.FT) {
      if (alive && e.dmg && e.cd < 0 && r < 560) {
        const L = e.turrets.filter(t => t.ok).slice(0, 2),
          n = L.reduce((q, t) => q + t.xs.length, 0);
        e.cd =
          n && salvo({ ...e, turrets: L }, at, !!e.pal, (e.dmg / n) * (e.pal ? 1 : FTDMG[cfg.diff]), 0.02)
            ? e.gap * rnd(0.85, 1.3)
            : 0.4;
      }
      continue;
    }
    if (e.assemble) {
      if (alive && e.cd <= 0 && r < 620 && salvo(e, at, false, e.stat.sd, 0.0035)) e.cd = 4;
      continue;
    }
    if (alive && !me.tank && e.cd < 0 && r < 620) {
      if (
        salvo(
          { ...e, turrets: e.turrets.filter(t => t.ok).slice(0, 2) },
          at,
          !!e.pal,
          e.pal ? PALD : d.dmg * (e.power || 1),
          e.pal ? 0.034 : d.spread,
        )
      ) {
        e.cd = (e.pal ? 5 / d.gap : 1) * d.gap * rnd(0.85, 1.3) * (game.kj && game.kj.hp > 0 ? 2 : 1);
      } else e.cd = 0.4;
    }
  }
  for (const a of [...game.airs, ...game.pals.filter(a => !a.ship)]) {
    if (a.run) { flyBomber(a,dt); continue; }
    const me = game.front ? frontTarget(a) : tgt(a,dt);
    if (!me) continue;
    const alive = me.hp > 0 && !game.tEnd && !hid(me),
      at = lead(a.pos, me, BULLET),
      x = at.x - a.pos.x,
      y = at.y + ((game.front || game.DM || game.FT || game.ES ? !me.ship : game.flying || me.tank) ? 0 : 4) - a.pos.y,
      z = at.z - a.pos.z,
      r = hypot(x, y, z);
    let ty = atan2(-x, -z),
      tp = atan2(y, hypot(x, z));
    if (a.away > 0) {
      a.away -= dt;
      ty = a.ay;
      tp = a.pos.y < 75 ? 0.35 : 0;
    } else if (r < ((game.front || game.DM || game.FT || game.ES ? !me.ship : game.flying) ? 60 : 120)) {
      a.away = rnd(3, 5);
      a.ay = a.yaw + rnd(-0.9, 0.9);
    }
    a.v = 62 * (0.8 + 0.2 * d.speed);
    posePlane(a, ty, clamp(tp, -0.6, 0.6), 0.95 * d.speed ** 0.5, dt);
    a.cd -= dt;
    if ((alive && a.cd < 0 && !a.away) || a.away < 0) a.away = min(a.away, 0);
    if (alive && a.cd < 0 && a.away <= 0 && r < 430 && abs(wrap(ty - a.yaw)) < 0.13 && abs(tp - a.pitch) < 0.2) {
      a.n = (a.n || 0) + 1;
      a.cd = a.n % 6 ? 0.11 : d.gap * 0.55;
      shoot(
        a.pos.clone().addScaledVector(a.vel, 0.1),
        at,
        !!a.pal,
        a.pal ? 1.8 : d.dmg * 0.45,
        false,
        a.pal ? 0.017 : d.spread * 0.5,
        a,
      );
      boom(a.pos, 0.4, 'mg');
    }
  }
  for (let i = game.wrecks.length - 1; i >= 0; i--) {
    const w = game.wrecks[i];
    w.t += dt;
    if (w.ship) {
      sinkShip(w,dt);
      if (random() < dt * 9 && w.t < 9) {
        const p = w.o.localToWorld(V(rnd(-2, 2), 4, rnd(-14, 14)));
        p.y = max(p.y, 0.5);
        smoke.put(p, tv.set(0, 8, 0), rnd(3, 5), 4, 18, [0.05, 0.05, 0.05], 0.7, -1);
        fire.put(p, tv.set(0, 6, 0), 0.8, 4, 7, [4, 1.6, 0.4], 0.8);
      }
      if (random() < dt * 0.7 && w.t < 6) blast(w.o.localToWorld(V(0, 4, rnd(-18, 18))), 0.9);
      w.wake.step(w.pos, w.yaw, 0, dt, w.L);
      if (w.t > 13) {
        game.world.remove(w.o, w.wake.m);
        game.wrecks.splice(i, 1);
      }
    } else {
      w.vel.y -= 22 * dt;
      w.pos.addScaledVector(w.vel, dt);
      w.o.position.copy(w.pos);
      w.o.rotation.z += dt * 5;
      w.o.rotation.x -= dt * 0.35;
      smoke.put(w.pos, V(), 1.8, 2, 7, [0.06, 0.06, 0.06], 0.7);
      fire.put(w.pos, V(), 0.4, 2.5, 1.5, [4, 1.6, 0.4], 0.9);
      if (w.pos.y < max(0, ground(w.pos.x, w.pos.z))) {
        ground(w.pos.x, w.pos.z) > 0 ? blast(w.pos, 1.3) : splash(w.pos, 1.6);
        game.world.remove(w.o);
        game.wrecks.splice(i, 1);
      }
    }
  }
}
