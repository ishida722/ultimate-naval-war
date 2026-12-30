import * as T from 'three';
import type { Entity } from '../types';
import { PI, V, cos, dirOf, max, random, rnd, sin } from '../core/util';
import { PLANES } from '../data/planes';
import { DIFF } from '../data/rules';
import { foeHp } from '../data/specs';
import { cfg } from '../data/config';
import { cam } from '../render/scene';
import { steel } from '../render/materials';
import { Kit, oval, shade } from '../models/kit';
import { buildShip } from '../models/ships/battleship';
import { buildCarrier } from '../models/ships/carrier';
import { Wake } from '../render/wake';
import { cur, game } from '../game/state';
import { say } from '../ui/message';
import { mkPlane } from '../game/spawn';
import { finish } from '../game/damage';
import { view } from '../game/player';

/* ---------- 艦隊決戦: 20隻対20隻 ---------- */
export const FTIME = 600,
  FWEAK = 0.7;
// 役割ごとの耐久力、1回の砲撃の威力、砲撃の間隔、速さ
const FCLS = {
  bb: [520, 23, 5, 17],
  dd: [340, 17, 3.6, 21],
  bt: [170, 9, 2.4, 30],
  cv: [600, 0, 9, 13],
  ss: [230, 0, 9, 14],
};
// 編成: [船の種類, 役割, 横の位置, 前からの距離]。先頭の行が旗艦
const FSET = [
  ['bb', 0, 150],
  ['bb', -190, 120],
  ['bb', 190, 120],
  ['bb', -400, 150],
  ['bb', 400, 150],
  ['dd', -95, 30],
  ['dd', 95, 30],
  ['dd', -290, 40],
  ['dd', 290, 40],
  ['dd', -490, 60],
  ['dd', 490, 60],
  ['bt', -190, -30],
  ['bt', 190, -30],
  ['bt', -390, -20],
  ['bt', 390, -20],
  ['ss', -590, 10],
  ['ss', 590, 10],
  ['bt', 0, -40],
  ['cv', -230, 290],
  ['cv', 230, 290],
];
const FNAME = {
  own: {
    bb: ['大和', 'アイオワ'],
    dd: ['まや', 'もがみ', 'アーレイ・バーク級'],
    bt: ['パトロールボート'],
    ss: ['そうりゅう型'],
    cv: ['いずも'],
  },
  foe: {
    bb: ['ビスマルク', '長門'],
    dd: ['キーロフ級', 'アーレイ・バーク級'],
    bt: ['パトロールボート'],
    ss: ['Uボート VII型'],
    cv: ['アドミラル・クズネツォフ'],
  },
};
export const FFOE = '#96807a',
  fships = () =>
    game.pals.filter(e => e.ship).length + (game.P && game.P.hp > 0 ? 1 : 0) + (game.CV && game.CV.hp > 0 ? 1 : 0);
// 遠くの船に使う簡単な形
function lowShip(m, cv, foe) {
  if (m.sub) {
    const k = new Kit(),
      c = foe ? '#5b4038' : m.stat.color,
      R = m.B / 2,
      st = [0, 0.03, 0.09, 0.17, 0.6, 0.75, 0.9, 1],
      rr = [0.05, 0.45, 0.85, 1, 1, 0.85, 0.5, 0.08],
      q = m.stat;
    k.loft(
      st.map((t, i) =>
        Array.from({ length: 9 }, (_, j) => [
          cos((j / 8) * 2 * PI) * R * rr[i],
          sin((j / 8) * 2 * PI) * R * rr[i] * (q.hh || 1) - 0.9,
          (t - 0.5) * m.L,
        ]),
      ),
      c,
    );
    k.box(0, R * (q.hh || 1) - 0.9 + q.sh / 2, q.sz * m.L, q.sw, q.sh, q.sl, c);
    return k.mesh(steel);
  }
  const { L, B } = m,
    k = new Kit(),
    c = foe ? FFOE : m.stat.color || '#7d888e',
    dk = shade(c, 0.62),
    bt = m.stat.boat,
    fr = cv ? m.H - 0.6 : bt ? 1.6 : 2.3,
    w = t => (B / 2) * (t < 0.4 ? max(0.04, sin(((t / 0.4) * PI) / 2) ** 0.8) : 1 - 0.4 * ((t - 0.4) / 0.6) ** 3),
    st = [0, 0.06, 0.14, 0.25, 0.4, 0.6, 0.8, 1],
    Z = (t, y) => -L / 2 + t * L + (1 - y) * 3 * max(0, 1 - t / 0.14);
  for (const q of [-1, 1])
    k.loft(
      st.map(t => [
        [q * w(t), fr + (cv || bt ? 0 : 1.2 * max(0, 1 - t / 0.36) ** 2), Z(t, 1)],
        [q * w(t) * 0.9, -1, Z(t, 0)],
      ]),
      c,
    );
  k.loft(
    st.map(t => [
      [-w(t), fr + (cv || bt ? 0 : 1.2 * max(0, 1 - t / 0.36) ** 2), Z(t, 1)],
      [w(t), fr + (cv || bt ? 0 : 1.2 * max(0, 1 - t / 0.36) ** 2), Z(t, 1)],
    ]),
    cv ? '#454d52' : bt ? '#5e676b' : m.stat.modern ? '#59646a' : '#8d7a5c',
  );
  k.box(0, 0.8, L / 2, w(1) * 2, fr * 2 - 1.6, 0.1, c);
  if (cv) {
    const W = m.stat.W;
    k.box(0, m.H - 0.35, 0, W, 0.7, L * 0.96, '#454d52');
    k.box(0, m.H + 0.03, 0, 0.4, 0.04, L * 0.86, '#dfe4e4');
    k.box(W * 0.4, m.H + 3, L * 0.04, W * 0.16, 6, L * 0.16, c);
    k.box(W * 0.4, m.H + 7.5, L * 0.03, 0.5, 4, 0.5, dk);
  } else if (bt) {
    k.box(0, 2.4, 0.4, 3, 2, 5.6, c);
    k.box(0, 3.6, 0.2, 2.6, 1.2, 3.6, '#39464d');
    k.cyl(0, 5.4, 1.4, 0.1, 0.14, 2, dk);
  } else if (m.stat.modern) {
    k.prism(oval(B * 0.86, L * 0.36, 8), fr, fr + 3.2, c, 0.9, 0, L * 0.02);
    k.prism(oval(B * 0.7, L * 0.13, 8), fr + 3, fr + 7.6, c, 0.8, 0, -L * 0.09);
    k.box(0, fr + 5.4, L * 0.08, 3.6, 4, 4.4, c);
    k.cyl(0, fr + 11, -L * 0.07, 0.15, 0.7, 7, dk);
    k.box(0, fr + 3.2, L * 0.24, B * 0.7, 3.4, L * 0.08, c);
  } else {
    k.prism(oval(B * 0.55, L * 0.36, 8), fr, fr + 2.6, c, 0.95, 0, 0);
    k.prism(oval(4, 5, 8), fr + 2.4, fr + 10, c, 0.72, 0, -L * 0.05);
    k.cyl(0, fr + 12, -L * 0.045, 0.3, 0.8, 4, dk);
    k.prism(oval(2.4, 3.6, 8), fr + 2.4, fr + 8, dk, 0.9, 0, L * 0.05, 1);
    k.box(0, fr + 4, L * 0.13, 3, 3.4, 3.4, c);
  }
  for (const t of m.turrets || []) {
    const p = t.g.position,
      s = bt ? 0.4 : m.stat.modern ? 0.6 : 1,
      z = t.rest ? 1 : -1;
    k.box(p.x, p.y + 0.8, p.z, 3.2 * s, 1.5 * s, 4 * s, c);
    k.box(p.x, p.y + 0.9, p.z + z * 4.4 * s, 1.6 * s, 0.3 * s, 5 * s, dk);
  }
  return k.mesh(steel);
}
// 同じ種類の船は形を共有し、近くでは細かい形、遠くでは簡単な形に切り替える
function fleetShip(tp, name, cls, foe, x, z, yaw) {
  const cv = cls === 'cv',
    key = name + foe;
  let t = tp[key];
  if (!t) {
    const m = cv ? buildCarrier(name, foe) : buildShip(name, foe, foe ? { color: FFOE } : {}),
      lo = lowShip(m, cv, foe);
    lo.castShadow = false;
    t = tp[key] = { m, lo };
  }
  const src = [],
    dst = [],
    hi = t.m.o.clone(true),
    o = new T.Group();
  t.m.o.traverse(q => src.push(q));
  hi.traverse(q => dst.push(q));
  const of = q => dst[src.indexOf(q)],
    lo = t.lo.clone();
  o.add(hi, lo);
  o.rotation.order = 'YXZ';
  game.world.add(o);
  const [hp, dmg, gap, spd] = FCLS[cls],
    s: any = {
      ...t.m,
      o,
      hi,
      lo,
      name,
      cls,
      foe,
      pos: V(x, 0, z),
      yaw,
      v: 8,
      vel: V(),
      turn: 0,
      cd: rnd(1, gap),
      puff: rnd(0, 0.5),
      side: random() < 0.5 ? 1 : -1,
      ship: true,
      gap,
      dmg,
      spd,
      tgT: 0,
      depth: 0,
      lv: cls === 'ss' ? 1 : 0,
    };
  s.turrets = (t.m.turrets || []).map(q => ({ ...q, g: of(q.g), bm: of(q.bm) }));
  if (cv) {
    s.carrier = true;
    s.gcd = 0;
  }
  s.max = s.hp = hp * (foe ? foeHp() : 1);
  s.wake = new Wake(s.B, 20, 8);
  if (!foe) s.pal = true;
  return s;
}
export function setFleet(d) {
  game.base.hp = 0;
  game.base.o.visible = false;
  const tp = {};
  game.FT = { t: FTIME, s: [20, 20], me: 0, lost: 0, sw: 0, air: [6, 6], lod: 0 };
  let n = {};
  for (const foe of [false, true])
    (FSET as [string, number, number][]).forEach(([c, x, z], i) => {
      if (!foe && ((c === 'cv' && x > 0) || (c === 'bt' && x === 0))) return; // 自分の船と自分の空母の分を空ける
      const k = c + foe,
        L = FNAME[foe ? 'foe' : 'own'][c],
        nm = i === 0 ? L[0] : L[(n[k] = (n[k] ?? 0) + 1) % L.length],
        s = fleetShip(tp, nm, c, foe, x + rnd(-12, 12), foe ? -430 - z : 270 + z, foe ? PI : 0);
      if (i === 0) {
        s.flag = true;
        s.max = s.hp *= 1.7;
        game.FT[foe ? 'fB' : 'fA'] = s;
      }
      (foe ? game.foes : game.pals).push(s);
    });
  game.P.pos.set(0, 0, 225);
  game.P.max = game.P.hp = game.P.max * 1.8;
  game.CV.pos.set(230, 0, 560);
  game.CV.max = game.CV.hp = game.CV.max * 1.2;
  game.P.wake.h = [];
  game.CV.wake.h = [];
}
// 沈んだら、近くの味方の船に交代する。砲のある船がなければ空母に移る
export function fleetTake() {
  const L = game.pals
      .filter(e => e.ship && !e.carrier)
      .sort((a, b) => a.pos.distanceTo(game.P.pos) - b.pos.distanceTo(game.P.pos))[0],
    here = cur() === game.P;
  if (L) {
    game.pals.splice(game.pals.indexOf(L), 1);
    L.pal = false;
    game.P = L;
    game.P.auto = 0;
    if (here) {
      game.lookYaw = game.P.yaw;
      game.pitch = -0.05;
      game.cd = 0.4;
      game.camU = 1;
      say(`${game.P.name}に交代！`, 1.8);
    }
    game.lastHud = '';
    view();
  } else if (here && game.CV && game.CV.hp > 0) {
    game.onCV = true;
    game.lookYaw = game.CV.yaw;
    say(`${game.CV.name}に交代！`, 1.8);
    view();
  }
}
export function scoreFT(e, ally) {
  if (!game.FT || game.tEnd || !e.ship) return;
  if (e.foe && !ally) game.FT.me++;
  if (e === game.P) game.FT.lost++;
  if (e.flag)
    game.queue.push([
      0.1,
      () =>
        !game.tEnd && say(e.foe ? '敵の旗艦を撃沈！ 敵の攻撃力が低下' : '味方の旗艦が沈没… 味方の攻撃力が低下', 3.2),
    ]);
}
export function stepFleet(dt) {
  if (!game.FT) return;
  // 近い船だけを細かい形で描く
  if ((game.FT.lod -= dt) <= 0) {
    game.FT.lod = 0.2;
    const c = cam.position,
      n = game.ratio < 1.2 ? 4 : 7;
    [...game.foes, ...game.pals.filter(e => e.ship), game.P, ...(game.CV ? [game.CV] : [])]
      .filter(e => e.hi)
      .map((e): [number, Entity] => [e === cur() ? 0 : e.pos.distanceTo(c) / (e.L / 60) ** 0.5, e])
      .sort((a, b) => a[0] - b[0])
      .forEach(([d, e], i) => {
        const near = d === 0 || (i < n && d < (e.hi.visible ? 330 : 300));
        e.hi.visible = near;
        e.lo.visible = !near;
        e.far = !near;
        e.wake.skip = d < 160 ? 1 : d < 420 ? 3 : 6;
      });
  }
  if (game.tEnd) return;
  if (!game.CV) {
    const e = game.pals.find(q => q.carrier);
    if (e) {
      game.pals.splice(game.pals.indexOf(e), 1);
      e.pal = false;
      delete e.turrets;
      game.CV = e;
      game.lastHud = '';
    }
  }
  // 空母が残っている側は、飛行機を発艦させる
  for (const i of [0, 1])
    if ((game.FT.air[i] -= dt) <= 0) {
      game.FT.air[i] = rnd(9, 13);
      const L = i ? game.foes.filter(e => e.carrier) : [game.CV, ...game.pals.filter(e => e.carrier)].filter(Boolean),
        n = i ? game.airs.length : game.pals.filter(e => !e.ship).length;
      if (L.length && n < (i ? DIFF[cfg.diff].planes + 1 : 3)) {
        const c = L[(random() * L.length) | 0],
          pr = PLANES[cfg.plane].prop,
          e = mkPlane(
            i ? (pr ? 'P-51' : 'Su-27 フランカー') : pr ? '零戦' : 'F-15',
            !!i,
            V(c.pos.x, 34, c.pos.z).addScaledVector(dirOf(c.yaw), 40),
            c.yaw,
          );
        e.max = e.hp = i ? 48 : 40;
        e.tgT = 0;
        if (i) game.airs.push(e);
        else {
          e.foe = false;
          e.pal = true;
          game.pals.push(e);
        }
      }
    }
  const a = (game.FT.s[0] = fships()),
    b = (game.FT.s[1] = game.foes.length),
    t = game.FT.t;
  game.FT.t = max(0, t - dt);
  if (t > 60 && game.FT.t <= 60) say('残り1分！', 2);
  if (!b) finish(true);
  else if (!a) finish(false);
  else if (!game.FT.t) finish(a > b);
}
