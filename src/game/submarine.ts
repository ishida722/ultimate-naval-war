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
import { DIFF, GRAV } from '../data/rules';
import { cfg } from '../data/config';
import { clock } from '../render/scene';
import { sea } from '../render/sea';
import { skin } from '../render/materials';
import { Kit } from '../models/kit';
import { ac, boom, burst, master } from '../audio/sound';
import { ground } from '../world/base';
import { WHITE, fire, jit, smoke, splash, tmp, tv } from '../render/particles';
import { cur, game, key } from './state';
import { say } from '../ui/message';
import { hurt } from './damage';
import { tgt } from '../modes/deathmatch';
import { FWEAK } from '../modes/fleet';
import { peris } from '../render/underwater';
import { moveShip, salvo } from './ship-motion';
import { missiles } from './enemies';
import { aimPoint } from './aim';
import { torpG } from './torpedo';

/* ---------- 潜水艦 ---------- */
// 深さは3段階: 水上、潜望鏡で海面を見る深さ、深く潜った状態
export const DEPTH = [0, 8.5, 27],
  DEPN = ['水上', '潜望鏡の深さ', '深く潜航中'],
  hid = s => s.sub && s.depth > 3,
  SONAR = 300;
let ping = 0;
const dcG = (() => {
  const k = new Kit();
  k.cyl(0, 0, 0, 0.7, 0.7, 1.7, '#59646a', 0, 0, PI / 2);
  return k.mesh(skin).geometry;
})();
function toDepth(s, q) {
  q = clamp(q, 0, 2);
  if (q === s.lv) return;
  const up = q < s.lv;
  s.lv = q;
  if (s === cur()) {
    say(q === 2 ? '深く潜航！' : q === 1 ? (up ? '潜望鏡の深さまで浮上' : '潜航！ 潜望鏡で狙おう') : '浮上！', 1.5);
    if (ac) {
      burst(ac.white, 900, 160, 1.6, 0.35);
    }
  }
}
export function floatSub(s, dt) {
  const d0 = s.depth,
    t = DEPTH[s.lv];
  s.depth = toward(d0, t, dt * (s.pal || s.foe ? 4 : 7.5));
  const m = clamp(((s.depth - d0) / max(dt, 0.001)) * 0.022, -0.17, 0.17);
  s.tilt = lerp(s.tilt || 0, m, 1 - exp(-dt * 3));
  const w = max(0, 1 - s.depth / 9),
    h = sea(s.pos.x, s.pos.z);
  s.o.position.set(s.pos.x, h * 0.5 * w - s.depth - 0.1, s.pos.z);
  s.o.rotation.set(-s.tilt + sin(clock.value * 0.8 + s.side) * 0.008 * w, s.yaw, -s.turn * 0.09);
  if (s.depth > 3 && s.v > 5 && s.depth < 14 && !s.far && !(s === cur() && peris()) && random() < dt * 16) {
    const f = dirOf(s.yaw);
    smoke.put(
      tmp.set(s.pos.x - f.x * s.L * -0.06, 0.2, s.pos.z - f.z * s.L * -0.06),
      tv.set(0, 0.6, 0),
      1.6,
      0.5,
      2.6,
      WHITE,
      0.4,
    );
  }
  if (s.depth > 13 && abs(s.v) > 4 && !s.far && random() < dt * 26)
    smoke.put(
      s.o.localToWorld(V(rnd(-1, 1), rnd(-1, 1) - 1, s.L * 0.52)),
      tv.set(rnd(-0.6, 0.6), rnd(1.5, 3), rnd(-0.6, 0.6)),
      1.8,
      0.25,
      1.1,
      [0.7, 0.9, 0.95],
      0.45,
      -1,
    );
  if (abs(s.depth - d0) > dt && s.depth < 7 && !s.far && !(s === cur() && peris()) && random() < dt * 50) {
    const q = s.o.localToWorld(V(rnd(-s.B, s.B) * 0.6, 1, rnd(-0.45, 0.45) * s.L));
    smoke.put(q.setY(0.4), tv.set(rnd(-1, 1), rnd(2, 6), rnd(-1, 1)), rnd(0.8, 1.5), 1, 3.8, WHITE, 0.6, 8);
  }
}
// 魚雷を艦首から撃つ。相手が潜航中なら、その深さへ向かう
export function subTorps(c, n, d, want, tg, by?) {
  for (let i = 0; i < n; i++)
    game.queue.push([
      i * 0.32,
      () => {
        if (c.hp <= 0 || game.tEnd) return;
        const yaw = c.yaw + clamp(wrap(want - c.yaw), -1.2, 1.2) + (n > 1 ? (i - (n - 1) / 2) * 0.05 : 0),
          f = dirOf(c.yaw),
          m = new T.Mesh(torpG, skin),
          r = (i % 2 ? 1 : -1) * c.B * 0.16;
        m.position.set(
          c.pos.x + f.x * c.L * 0.52 - f.z * r,
          -max(1, c.depth || 0),
          c.pos.z + f.z * c.L * 0.52 + f.x * r,
        );
        m.rotation.order = 'YXZ';
        m.rotation.y = yaw;
        game.world.add(m);
        game.torps.push({ m, p: m.position, yaw, run: true, sp: 34, t: 0, d, foe: !!c.foe, ally: !by, by, tg });
        boom(c.pos, 0.5, 'drop');
      },
    ]);
}
export const inBox = (s, x, z, m) => {
  const dx = x - s.pos.x,
    dz = z - s.pos.z,
    f = -sin(s.yaw) * dx - cos(s.yaw) * dz,
    r = cos(s.yaw) * dx - sin(s.yaw) * dz;
  return abs(f) < s.L / 2 + m && abs(r) < s.B / 2 + 0.5 + m;
};
// 爆雷: 相手の近くに投げ、決めた深さで爆発する
export function depthCharge(c, tg, d, n = 3) {
  for (let i = 0; i < n; i++)
    game.queue.push([
      i * 0.28,
      () => {
        if (c.hp <= 0 || game.tEnd) return;
        const m = new T.Mesh(dcG, skin),
          p = m.position.set(c.pos.x, 4, c.pos.z),
          far = tg ? min(1, 75 / max(1, hypot(tg.pos.x - p.x, tg.pos.z - p.z))) : 1,
          er = c === game.P ? 9 : 17,
          x = tg ? (tg.pos.x + tg.vel.x * 2.4 - p.x) * far + rnd(-er, er) : -dirOf(c.yaw).x * 30 + rnd(-20, 20),
          z = tg ? (tg.pos.z + tg.vel.z * 2.4 - p.z) * far + rnd(-er, er) : -dirOf(c.yaw).z * 30 + rnd(-20, 20);
        game.world.add(m);
        game.dcs.push({
          m,
          p,
          v: V(x / 1.25, 16, z / 1.25),
          own: !c.foe,
          d,
          by: c,
          fuse: tg ? clamp(tg.depth + rnd(-6, 6), 4, 32) : 12,
        });
        boom(c.pos, 0.4, 'drop');
      },
    ]);
}
export function stepSubs(dt) {
  for (let i = game.dcs.length - 1; i >= 0; i--) {
    const q = game.dcs[i],
      p = q.p;
    if (!q.wet) {
      q.v.y -= GRAV * 0.85 * dt;
      if (p.y < sea(p.x, p.z)) {
        q.wet = true;
        q.v.multiplyScalar(0.12).setY(-15);
        splash(p, 0.8);
      }
    }
    p.addScaledVector(q.v, dt);
    q.m.rotation.x += dt * 3;
    const g = ground(p.x, p.z) > -1;
    if (!q.wet || (p.y > -q.fuse && !g)) continue;
    game.world.remove(q.m);
    game.dcs.splice(i, 1);
    const a = V(p.x, 0.5, p.z);
    splash(a, 3.2);
    for (let j = 0; j < 16; j++)
      smoke.put(jit(a, 2.5), tv.set(rnd(-6, 6), rnd(18, 40), rnd(-6, 6)), rnd(1.2, 2), 2, 8, WHITE, 0.7, 22);
    if (game.wasUnder) {
      fire.put(p, V(), 0.22, 8, 20, [1.4, 2.4, 2.6], 0.9);
      for (let j = 0; j < 34; j++)
        smoke.put(
          jit(p, 3),
          tv.set(rnd(-12, 12), rnd(-6, 14), rnd(-12, 12)),
          rnd(1, 2.6),
          1,
          5,
          [0.65, 0.88, 0.95],
          0.6,
          -4,
          1.5,
        );
    }
    boom(a, 0.9, 'gun');
    game.shake = max(game.shake, clamp(1.1 - cur().pos.distanceTo(a) / 70, 0, 0.8));
    for (const e of q.own ? game.foes : [game.P, ...game.pals])
      if (e.sub && e.hp > 0) {
        const r = hypot(e.pos.x - p.x, (e.depth + p.y) * 0.8, max(0, hypot(e.pos.z - p.z, 0))) - e.L * 0.18;
        if (r < 17) {
          hurt(e, q.d * (1 - (max(0, r) / 17) * 0.65), q.by !== game.P);
          if (e.hp > 0 && q.by === game.P) say('爆雷が命中！', 1.4);
        }
      }
  }
  const c = cur();
  if (game.state === 'play' && ac && hid(c) && (ping -= dt) <= 0) {
    ping = 4.5;
    const o = ac.createOscillator(),
      g = ac.createGain(),
      t = ac.currentTime;
    o.frequency.value = 1320;
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
    o.connect(g).connect(master);
    o.start();
    o.stop(t + 1.5);
  }
}
// 自動で動く潜水艦。潜って近づいて魚雷を撃ち、ときどき浮上する
export function subAI(e, dt) {
  const d = DIFF[cfg.diff];
  let me = null;
  if (game.FT) {
    if (!e.tg || e.tg.hp <= 0 || (e.tgT -= dt) <= 0) {
      e.tgT = rnd(7, 12);
      let b = 1e9;
      e.tg = null;
      for (const t of game.FT.all)
        if (t.foe !== e.foe && !!t.foe !== !!e.foe && t.hp > 0) {
          const q = t.pos.distanceTo(e.pos) * rnd(0.8, 1.2);
          if (q < b) {
            b = q;
            e.tg = t;
          }
        }
    }
    me = e.tg;
  } else if (game.ES)
    me = e.pal
      ? game.foes.filter(t => !hid(t)).sort((a, b) => a.pos.distanceTo(e.pos) - b.pos.distanceTo(e.pos))[0]
      : tgt(e, dt).ship
        ? e.tg
        : game.ES.tt;
  else me = cur().ship && !cur().stat?.lander ? cur() : game.P;
  if (!me || me.hp <= 0) {
    moveShip(e, 0.5, 0.2, 8, dt);
    return;
  }
  const dx = me.pos.x - e.pos.x,
    dz = me.pos.z - e.pos.z,
    r = hypot(dx, dz);
  e.st = (e.st ?? rnd(10, 16)) - dt;
  if (e.st <= 0) {
    const up = e.lv === 0;
    e.lv = up ? 1 : 0;
    e.st = up ? rnd(15, 22) : rnd(7, 10);
  }
  if (e.lv === 0 && r < 150 && e.st > 1) e.st = 1;
  let want = atan2(-dx, -dz);
  if (r < 150) want += e.side * 2.2;
  for (const i of game.isles) {
    const ix = i.x - e.pos.x,
      iz = i.z - e.pos.z,
      q = hypot(ix, iz) - i.r;
    if (q < 110) {
      const a = wrap(atan2(-ix, -iz) - want);
      if (abs(a) < 1.3) want -= Math.sign(a || 1) * (1.4 - abs(a)) * smooth(110, 20, q) * 1.3;
    }
  }
  for (const o of game.FT ? game.FT.all : game.foes)
    if (o !== e) {
      const q = hypot(e.pos.x - o.pos.x, e.pos.z - o.pos.z);
      if (q < 60) e.pos.addScaledVector(tmp.copy(e.pos).sub(o.pos).setY(0).normalize(), dt * (60 - q) * 0.12);
    }
  moveShip(e, 1, clamp(wrap(want - e.yaw) * 1.6, -1, 1), e.lv ? 14 : 18, dt);
  e.cd -= dt;
  const off = abs(wrap(atan2(-dx, -dz) - e.yaw));
  if (!game.tEnd && e.cd <= 0 && r > 90 && r < 520 && off < 0.9 && (!hid(me) || r < SONAR)) {
    e.cd = rnd(9, 13) * (game.FT ? 1 : d.gap / 5) ** 0.5;
    const kk = game.FT && (e.foe ? game.FT.fB : game.FT.fA).hp <= 0 ? FWEAK : 1;
    subTorps(e, game.FT ? 2 : 1, (game.FT ? 30 : 21 * d.dmg) * kk, atan2(-dx, -dz), me);
    if (me === cur() && !e.pal) game.queue.push([0.8, () => say('魚雷が接近！ 進路を変えてよけよう', 1.8)]);
  }
}
// 潜っている潜水艦を見つけた船は、近づいて爆雷を投げる
export function hunt(e, me, r, dt) {
  if (!hid(me) || game.tEnd) return;
  if (r < SONAR) (e.lk = e.lk || V()).copy(me.pos);
  e.dcT = (e.dcT ?? 1.5) - dt;
  if (r < 100 && e.dcT <= 0) {
    e.dcT = e.stat.boat || e.stat.modern ? 4 : me.lv === 2 ? 8 : 6;
    depthCharge(e, me, (game.FT ? 26 : 7 * DIFF[cfg.diff].dmg) * (me.lv === 2 ? 0.75 : 1));
    if (me === cur() && game.msgT <= 0) say('爆雷が来る！ 深く潜って離れよう', 1.6);
  }
}
// 自分の潜水艦の操作
export function driveSub(c, want) {
  if (key.sink && !c.k1) toDepth(c, c.lv + 1);
  if (key.rise && !c.k2) toDepth(c, c.lv - 1);
  c.k1 = key.sink;
  c.k2 = key.rise;
  const tg = game.lock && game.lock.ship ? game.lock : null;
  if (want && game.cd <= 0) {
    game.fireReq = 0;
    game.cd = c.stat.tcd || 3.2;
    const y = tg ? atan2(-(tg.pos.x - c.pos.x), -(tg.pos.z - c.pos.z)) : game.lookYaw;
    subTorps(c, c.stat.tn || 2, c.stat.td || 42, y, tg, 1);
  }
  if ((key.launch || game.launchReq > 0) && game.launchCd <= 0) {
    game.launchReq = 0;
    if (c.stat.mis) {
      if (c.lv === 2 || c.depth > 11) {
        game.launchCd = 0.6;
        say('潜望鏡の深さまで浮上すると撃てる', 1.5);
      } else {
        game.launchCd = c.stat.mcd || 4;
        const v = c.vls;
        c.vls = v.map(q => () => {
          const p = c.o.localToWorld(V(...q));
          if (p.y < 0.6) {
            p.y = 0.6;
            splash(p, 1);
          }
          return p;
        });
        missiles(c, c.stat.mis, 1, 3, c.stat.misd);
        const w = c.vls;
        game.queue.push([
          c.stat.mis * 0.16 + 0.3,
          () => {
            if (c.vls === w) c.vls = v;
          },
        ]);
      }
    } else if (c.stat.dg) {
      if (c.depth > 1.5) {
        game.launchCd = 0.6;
        say('浮上すると甲板の大砲を撃てる', 1.5);
      } else game.launchCd = salvo(c, aimPoint(), true, c.stat.dg, 0.004) ? 1.15 : 0.2;
    }
  }
}
