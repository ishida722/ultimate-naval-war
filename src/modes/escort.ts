import * as T from 'three';
import { PI, V, abs, atan2, clamp, cos, dirOf, exp, hypot, lerp, max, min, random, rnd, sin, wrap } from '../core/util';
import { PLANES } from '../data/planes';
import { DIFF } from '../data/rules';
import { foeHp, shipName } from '../data/specs';
import { cfg, pw } from '../data/config';
import { clock } from '../render/scene';
import { sea } from '../render/sea';
import { skin } from '../render/materials';
import { Kit } from '../models/kit';
import { boom } from '../audio/sound';
import { fbm } from '../world/terrain';
import { jit, smoke, splash, tv } from '../render/particles';
import { cur, game } from '../game/state';
import { say } from '../ui/message';
import { mkPlane, mkShip } from '../game/spawn';
import { setMap } from '../game/launch';
import { finish, hurt } from '../game/damage';
import { LINES, radio } from '../game/radio';
import { moveShip } from '../game/ship-motion';
import { flag, view } from '../game/player';

/* ---------- 護衛ミッション ---------- */
// タイタニックを、敵と氷山から守って目的地まで送り届ける。ES.tt=タイタニック、ES.mine=自分の護衛艦
export const TT = 'タイタニック',
  ESUN = [0.62, 0.5, 0.6];
const ESHP = { easy: 640, normal: 560, hard: 520, max: 500, god: 500 },
  ICE = new T.MeshStandardMaterial({
    color: '#e9f5fb',
    roughness: 0.34,
    metalness: 0.02,
    flatShading: true,
    emissive: '#4d8aa8',
    emissiveIntensity: 0.16,
  });
let iceG = null;
function iceShapes() {
  return (
    iceG ||
    (iceG = [0, 1, 2, 3].map(n => {
      const g = new T.IcosahedronGeometry(1, 3),
        p = g.attributes.position,
        sd = n * 17.3 + 4;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          a = atan2(z, x),
          q = fbm(x * 1.3 + sd, z * 1.3 + y + sd),
          e = 0.72 + q * 0.6,
          pk = n % 2 ? 1 + 0.7 * max(0, sin(a * 1.5 + sd)) : 1,
          fl = n === 2 ? min(y, 0.42) : y;
        p.setXYZ(i, x * e, y > 0 ? fl * e * pk * 1.15 : y * 0.55, z * e);
      }
      g.computeVertexNormals();
      return g;
    }))
  );
}
function mkBerg(x, z, r, vx = 0, vz = 0) {
  const m = new T.Mesh(iceShapes()[(random() * 4) | 0], ICE);
  m.scale.setScalar(r);
  m.rotation.y = rnd(0, 6.28);
  m.castShadow = m.receiveShadow = true;
  game.world.add(m);
  const b = { ice: true, o: m, r, pos: V(x, r * 0.35, z), vel: V(vx, 0, vz), hp: r * 5.5, max: r * 5.5, foe: true };
  game.ES.bergs.push(b);
  return b;
}
function mkEscShip(name, x, z) {
  const e = mkShip(name, false, x, z, 0, {});
  e.pal = true;
  e.tgT = 0;
  e.max = e.hp = 260;
  game.pals.push(e);
  return e;
}
export function setEscort(d) {
  setMap(ESUN);
  game.base.hp = 0;
  game.base.o.visible = false;
  const sd = random() < 0.5 ? 1 : -1,
    route = [
      [0, 430],
      [170 * sd, 130],
      [-150 * sd, -210],
      [60 * sd, -540],
      [0, -850],
    ].map(([x, z]) => V(x, 0, z));
  game.ES = { route, goal: route.at(-1), i: 0, z0: 600, bergs: [], w: 0, next: 9, sw: 0, say: 0 };
  const own = cfg.ship === TT;
  if (own) {
    game.P.pos.set(0, 0, 600);
    game.ES.tt = game.P;
    game.ES.mine = mkEscShip('雪風', 85, 560);
    mkEscShip('デアリング級', -85, 560);
    game.ES.mine.pal = true;
  } else {
    game.P.pos.set(80, 0, 560);
    game.P.name = shipName();
    game.ES.mine = game.P;
    game.ES.tt = mkEscShip(TT, 0, 600);
    mkEscShip(cfg.ship === '雪風' ? 'もがみ' : '雪風', -85, 560);
  }
  game.ES.tt.max = game.ES.tt.hp = ESHP[cfg.diff] * (own ? pw('hp') : 1);
  game.P.wake.h = [];
  game.CV.pos.set(-170, 0, 700);
  game.CV.wake.h = [];
  for (let n = 0, t = 0; n < 26 && t < 300; t++) {
    const a = route[(random() * 4) | 0],
      b = route[route.indexOf(a) + 1],
      u = random(),
      r = rnd(8, 24),
      q = random() < 0.5 ? -1 : 1,
      x = lerp(a.x, b.x, u) + q * (r + 30 + random() ** 2 * 260),
      z = lerp(a.z, b.z, u);
    if (z < -770 || z > 440 || game.ES.bergs.some(q => hypot(q.pos.x - x, q.pos.z - z) < q.r + r + 34)) continue;
    mkBerg(x, z, r, rnd(-1, 1), rnd(-1, 1));
    n++;
  }
  for (let i = 0; i < 16; i++) mkBerg((i % 2 ? -1 : 1) * rnd(330, 850), rnd(-800, 500), rnd(14, 36));
  // 目的地の港: 灯台と緑の浮標
  const o = new T.Group(),
    k = new Kit();
  for (const q of [-1, 1]) {
    for (const z of [-850, -790]) {
      k.cyl(q * 70, 0.6, z, 3.4, 4, 1.8, '#2f8f5a');
      k.cyl(q * 70, 4.6, z, 0.5, 1.4, 7, '#2f8f5a');
      k.add(new T.SphereGeometry(1, 12, 8), '#b8ffcf', q * 70, 8.8, z);
    }
  }
  k.cyl(150, 1, -900, 30, 40, 7, '#7d7768');
  k.cyl(150, 15, -900, 3.4, 5, 22, '#f3f0e6');
  for (const y of [10, 18]) k.cyl(150, y, -900, 4.25 - (y - 10) * 0.06, 4.5 - (y - 10) * 0.06, 3.6, '#c8353b');
  k.cyl(150, 27, -900, 4.6, 4.6, 0.6, '#3a4348');
  k.cyl(150, 28.8, -900, 2.4, 2.4, 3.4, '#ffe9a8');
  k.cyl(150, 31.4, -900, 0.4, 3.2, 2, '#c8353b');
  for (let i = 0; i < 6; i++)
    k.box(180 + i * 9, 6, -930 - i * 3, 7, rnd(8, 17), 9, ['#c9b493', '#a5674b', '#d8d2c2'][i % 3]);
  k.box(200, 1.4, -915, 90, 4, 34, '#8f8a7d');
  o.add(k.mesh(skin));
  game.world.add(o);
}
export const escP = () => (game.ES ? clamp((game.ES.z0 - game.ES.tt.pos.z) / (game.ES.z0 - game.ES.goal.z), 0, 1) : 0);
// 時間差で現れる敵。進んだ割合に応じて出す
const WAVES2: [number, string, number][] = [
  [0.06, 'air', 1],
  [0.17, 'bt', 2],
  [0.3, 'ss', 1],
  [0.43, 'bb', 1],
  [0.55, 'air', 2],
  [0.66, 'bt', 2],
  [0.76, 'ss', 1],
  [0.84, 'bb', 1],
];
function escSpawn(k, n) {
  const d = DIFF[cfg.diff],
    t = game.ES.tt.pos,
    q = random() < 0.5 ? -1 : 1;
  if (k === 'air') n = min(n + (d.planes > 2 ? 1 : 0) + (d.planes > 4 ? 1 : 0), 4);
  else if (d.ships > 3) n += k === 'bb' ? (d.ships > 4 ? 1 : 0) : 1;
  if (cfg.diff === 'easy') n = 1;
  for (let i = 0; i < n; i++) {
    const x = clamp(t.x + q * (i % 2 ? -1 : 1) * rnd(210, 330), -900, 900),
      z = max(-960, t.z - rnd(330, 430) - i * 30);
    if (k === 'air') {
      game.airs.push(
        Object.assign(mkPlane(PLANES[cfg.plane].prop ? 'P-51' : 'F-16', true, V(x, 80 + i * 12, z - 120), PI), {
          tgT: 0,
        }),
      );
      continue;
    }
    const e = mkShip(
      { bt: 'パトロールボート', ss: 'Uボート VII型', bb: i % 2 ? '長門' : 'シャルンホルスト' }[k],
      true,
      x,
      z,
      PI,
    );
    e.max = e.hp = { bt: 75, ss: 120, bb: 210 }[k] * foeHp();
    e.tgT = 0;
    if (k === 'ss') e.cd = 6;
    game.foes.push(e);
  }
  say(
    {
      air: '敵機が接近！ タイタニックを守ろう',
      bt: '敵のボートが接近！ 近づく前に沈めよう',
      ss: '敵の潜水艦がいる！ 爆雷で追い払おう',
      bb: '敵の戦艦が現れた！',
    }[k],
    2.4,
  );
}
// 船の自動操縦: 航路の点を順に目指し、前にある氷山をよける
export function driveLiner(e, dt) {
  const R = game.ES.route;
  while (game.ES.i < R.length - 1 && (e.pos.distanceTo(R[game.ES.i]) < 75 || e.pos.z < R[game.ES.i].z)) game.ES.i++;
  const g = R[game.ES.i],
    f = dirOf(e.yaw);
  let want = atan2(-(g.x - e.pos.x), -(g.z - e.pos.z)),
    sl = 1,
    near = 1e9;
  for (const b of game.ES.bergs) {
    const dx = b.pos.x - e.pos.x,
      dz = b.pos.z - e.pos.z,
      a = dx * f.x + dz * f.z,
      s = dz * f.x - dx * f.z,
      m = b.r + e.B / 2 + 11;
    if (a < -10 || a > 150 + b.r || abs(s) > m || a > near) continue;
    near = a;
    want = e.yaw + Math.sign(s || 1) * lerp(1.1, 0.35, clamp(a / 150, 0, 1));
    sl = a < 85 ? 0.6 : 1;
  }
  for (const i of game.isles) {
    const a = wrap(atan2(-(i.x - e.pos.x), -(i.z - e.pos.z)) - want),
      q = hypot(i.x - e.pos.x, i.z - e.pos.z) - i.r;
    if (q < 90 && abs(a) < 1.2) want -= Math.sign(a || 1) * (1.2 - abs(a));
  }
  moveShip(e, sl, clamp(wrap(want - e.yaw) * 2, -1, 1), 13, dt);
}
// 護衛艦とタイタニックの操縦を入れ替える
function escSwap(to) {
  const a = game.P,
    b = to;
  if (a === b) return;
  if (a.hp > 0) {
    a.pal = true;
    a.tgT = 0;
    game.pals.push(a);
  }
  game.pals.splice(game.pals.indexOf(b), 1);
  b.pal = false;
  game.P = b;
  game.P.auto = 0;
  game.lastHud = '';
}
export function escGo(m) {
  if (m === 'land') {
    if (game.ES.tt.hp <= 0) return true;
    if (game.craft) game.craft.o.visible = false;
    game.flying = game.riding = game.onCV = false;
    escSwap(game.ES.tt);
    game.lookYaw = game.P.yaw;
    game.pitch = -0.05;
    game.cd = 0.3;
    game.camU = 1;
    say('タイタニックを操縦！ 氷山をよけて進もう', 2.2);
    view();
    return true;
  }
  if (game.P === game.ES.tt) {
    const n = game.pals.includes(game.ES.mine) ? game.ES.mine : game.pals.find(e => e.ship && e !== game.ES.tt);
    if (!n) {
      if (m === 'ship') say('護衛艦は残っていません', 1.6);
      return m === 'ship';
    }
    game.ES.mine = n;
    escSwap(n);
  }
  return false;
}
// 自分の護衛艦が沈んだら、別の護衛艦、なければタイタニックに移る
export function escTake() {
  if (game.P === game.ES.tt) return;
  const n = game.pals.find(e => e.ship && e !== game.ES.tt) || game.ES.tt,
    here = cur() === game.P;
  game.pals.splice(game.pals.indexOf(n), 1);
  n.pal = false;
  game.P = n;
  game.P.auto = 0;
  if (n !== game.ES.tt) game.ES.mine = n;
  if (here) {
    game.lookYaw = game.P.yaw;
    game.pitch = -0.05;
    game.cd = 0.4;
    game.camU = 1;
    say(`${game.P.name}に交代！`, 1.8);
  }
  game.lastHud = '';
  document.querySelector('#modes [data-m=ship]').textContent = n === game.ES.tt ? '護衛艦' : flag();
  view();
}
export function iceHit(b, d) {
  if (b.hp <= 0) return;
  b.hp -= d;
  const p = V(b.pos.x, b.r * 0.7, b.pos.z);
  for (let i = 0; i < 7; i++)
    smoke.put(
      jit(p, b.r * 0.4),
      tv.set(rnd(-12, 12), rnd(4, 16), rnd(-12, 12)),
      rnd(0.6, 1.2),
      0.7,
      2.4,
      [0.9, 0.97, 1],
      0.8,
      16,
    );
  if (b.hp > 0) return;
  b.hp = 0;
  game.world.remove(b.o);
  game.ES.bergs.splice(game.ES.bergs.indexOf(b), 1);
  for (let i = 0; i < 30; i++)
    smoke.put(
      jit(p, b.r * 0.7),
      tv.set(rnd(-18, 18), rnd(6, 28), rnd(-18, 18)),
      rnd(1, 2),
      1.4,
      5,
      [0.88, 0.96, 1],
      0.85,
      18,
    );
  splash(p.setY(1), 2.6);
  boom(p, 1, 'gun');
  if (b.r > 14)
    for (const q of [-1, 1]) mkBerg(b.pos.x + q * b.r * 0.6, b.pos.z + rnd(-4, 4), b.r * 0.38, q * 3, rnd(-1, 1));
  if (game.msgT <= 0) say('氷山を壊した！', 1.2);
}
export function stepEscort(dt) {
  if (!game.ES) return;
  const t = game.ES.tt,
    c = clock.value;
  for (const b of game.ES.bergs) {
    b.pos.addScaledVector(b.vel, dt);
    b.o.position.set(b.pos.x, sea(b.pos.x, b.pos.z) * 0.25 - b.r * 0.06, b.pos.z);
    b.o.rotation.z = sin(c * 0.5 + b.r) * 0.02;
    for (const e of [game.P, game.CV, ...game.pals, ...game.foes]) {
      if (!e || !e.ship || e.hp <= 0 || e.depth > 13) continue;
      const dx = b.pos.x - e.pos.x,
        dz = b.pos.z - e.pos.z;
      if (abs(dx) + abs(dz) > e.L + b.r) continue;
      const f = -sin(e.yaw) * dx - cos(e.yaw) * dz,
        r = cos(e.yaw) * dx - sin(e.yaw) * dz,
        m = b.r * 0.82,
        oz = e.L / 2 + m - abs(f),
        ox = e.B / 2 + m - abs(r);
      if (oz < 0 || ox < 0) continue;
      const q = Math.sign(r || 1),
        u = min(ox, oz) * 0.5;
      e.pos.x -= cos(e.yaw) * q * u * 0.5;
      e.pos.z += sin(e.yaw) * q * u * 0.5;
      b.pos.x += cos(e.yaw) * q * u;
      b.pos.z -= sin(e.yaw) * q * u;
      e.v *= exp(-dt * 1.2);
      if ((e.ice || 0) < c) {
        e.ice = c + 3.5;
        const p = V(
          e.pos.x + cos(e.yaw) * q * e.B * 0.5 - sin(e.yaw) * f * 0.8,
          2,
          e.pos.z - sin(e.yaw) * q * e.B * 0.5 - cos(e.yaw) * f * 0.8,
        );
        splash(p, 2);
        for (let i = 0; i < 16; i++)
          smoke.put(jit(p, 2), tv.set(rnd(-9, 9), rnd(3, 14), rnd(-9, 9)), 1.2, 0.9, 3, [0.9, 0.97, 1], 0.8, 14);
        boom(p, 1.1, 'gun');
        iceHit(b, 14);
        if (e === cur()) game.shake = max(game.shake, 0.8);
        if (e === t) say('タイタニックが氷山に接触！', 2);
        else if (e === cur()) say('氷山に接触！', 1.6);
        hurt(e, e === t ? min(75, e.max * 0.13) : e.carrier ? 20 : 16, true);
      }
    }
  }
  if (game.tEnd) return;
  if (t.hp <= 0) return finish(false);
  const p = escP();
  if (t.pos.z < game.ES.goal.z + 50 && abs(t.pos.x) < 150) return finish(true);
  while (game.ES.w < WAVES2.length && p >= WAVES2[game.ES.w][0]) {
    const [, k, n] = WAVES2[game.ES.w++];
    escSpawn(k, n);
  }
  // ときどき、進む先へ流れてくる氷山
  if ((game.ES.next -= dt) <= 0 && p < 0.86) {
    game.ES.next = rnd(11, 17) * (cfg.diff === 'easy' ? 1.5 : cfg.diff === 'god' || cfg.diff === 'max' ? 0.7 : 1);
    const f = dirOf(t.yaw),
      q = random() < 0.5 ? -1 : 1,
      a = rnd(200, 260),
      x = t.pos.x + f.x * a - f.z * q * 75,
      z = t.pos.z + f.z * a + f.x * q * 75;
    if (z > -760 && !game.isles.some(i => hypot(i.x - x, i.z - z) < i.r + 30))
      mkBerg(x, z, rnd(9, 17), f.z * q * 4, -f.x * q * 4);
  }
  if ((game.ES.say -= dt) <= 0) {
    game.ES.say = 1;
    const f = dirOf(t.yaw);
    for (const b of game.ES.bergs) {
      const dx = b.pos.x - t.pos.x,
        dz = b.pos.z - t.pos.z,
        a = dx * f.x + dz * f.z;
      if (a > 30 && a < 170 && abs(dz * f.x - dx * f.z) < b.r + 8) {
        radio('見張り', LINES.ice, 'ice', 2, 16);
        break;
      }
    }
  }
}
