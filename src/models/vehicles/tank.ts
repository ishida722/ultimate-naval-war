import * as T from 'three';
import { PI } from '../../core/util';
import { TANKS } from '../../data/vehicles';
import { steel } from '../../render/materials';
import { Kit, oval, shade } from '../kit';
import { buildVeh, roofGun } from './vehicle';

/* ---------- 戦車と上陸用ホバークラフト ---------- */
export function buildTank(name, foe) {
  if (TANKS[name].v) return buildVeh(name, foe);
  const s = TANKS[name],
    k = new Kit(4),
    u = new Kit(4),
    b = new Kit(4),
    o = new T.Group(),
    c = foe ? '#7a4a3c' : s.color,
    a = foe ? '#5e382e' : s.alt,
    dk = shade(c, 0.6),
    black = '#17191a',
    chiha = s.kind === 'chiha',
    hago = s.kind === 'hago',
    vintageJP = chiha || hago,
    md = s.kind === 'modern',
    tg = s.kind === 'tiger';
  const beltKit = new Kit();
  const side = (p, x0, x1, col) => k.prism(p, x0, x1, col, 1, 0, 0, 0, 0, 0, PI / 2); // 横から見た形を左右に押し出す
  const W = 1.65;
  side(
    md
      ? [
          [0.55, -3.3],
          [1.05, -3.55],
          [1.5, -2.2],
          [1.55, 3.1],
          [0.7, 3.3],
        ]
      : tg
        ? [
            [0.5, -3],
            [1.05, -3.3],
            [1.2, -2.9],
            [1.75, -2.7],
            [1.75, 3],
            [0.6, 3.2],
          ]
        : [
            [0.5, -2.9],
            [0.95, -3.3],
            [1.75, -1.7],
            [1.75, 2.4],
            [1, 3.2],
            [0.5, 2.8],
          ],
    -W + 0.1,
    W - 0.1,
    c,
  );
  for (const q of [-1, 1]) {
    const x0 = q > 0 ? -W - 0.02 : W - 0.52,
      x1 = x0 + 0.54,
      tr = [
        [0.05, -2.3],
        [0.45, -3.3],
        [0.95, -3.4],
        [1.12, -3],
        [1.12, 2.9],
        [0.95, 3.3],
        [0.45, 3.2],
        [0.05, 2.4],
      ];
    if (q>0) beltKit.prism(tr,x0,x1,black,1,0,0,0,0,0,PI/2);
    else side(tr,x0,x1,black);
    const xw = q * (W + 0.03),
      n = hago ? 4 : tg ? 8 : md || chiha ? 6 : 5,
      rw = tg ? 0.44 : md || chiha ? 0.36 : 0.46;
    for (let i = 0; i < n; i++)
      (k.cyl(
        xw - (tg && i % 2 ? q * 0.1 : 0),
        rw + 0.07,
        -2.1 + (i * 4.2) / (n - 1),
        rw,
        rw,
        0.1,
        i % 2 && tg ? dk : c,
        0,
        0,
        PI / 2,
      ),
        k.cyl(xw + q * 0.02, rw + 0.07, -2.1 + (i * 4.2) / (n - 1), rw * 0.45, rw * 0.45, 0.12, dk, 0, 0, PI / 2));
    for (const z of [-2.95, 2.9]) k.cyl(xw, 0.72, z, 0.33, 0.33, 0.1, dk, 0, 0, PI / 2);
    for (let i = 0; i < 30; i++) k.box(q * (W - 0.25), 1.13, -2.9 + i * 0.2, 0.56, 0.05, 0.09, '#2a2c2d');
    if (md) for (let i = 0; i < 6; i++) k.box(q * (W + 0.08), 0.98, -2.45 + i * 1, 0.07, 0.62, 0.95, i % 2 ? a : c);
    else k.box(q * (W - 0.22), 1.24, 0, 0.62, 0.05, 6.1, dk);
    k.box(q * 1.15, md ? 1.42 : 1.6, md ? -2.55 : -2.75, 0.24, 0.18, 0.14, '#e8e2c4');
    k.box(q * 1.1, 1.72, 2.3, 0.7, 0.12, 1.1, dk);
  }
  for (let i = 0; i < 6; i++) k.box(0, 1.62 + (md ? 0 : 0.16), 1.5 + i * 0.24, 1.7, 0.05, 0.1, black);
  k.cyl(tg ? -0.6 : 0.9, 1.1, 3.35, 0.12, 0.12, 0.8, black);
  const ty = md ? 1.55 : 1.75,
    tz = md ? 0.25 : tg ? 0 : -0.55;
  if (vintageJP) {
    const width = chiha ? 2.4 : 1.94;
    u.prism(oval(width, 2.55, 12, 0.9), 0, 1, c, 0.8);
    u.box(0, 0.48, -1.22, 0.86, 0.65, 0.36, dk);
    u.cyl(-0.4, 1.13, 0.2, 0.39, 0.42, 0.32, a);
    for (const q of [-1, 1]) {
      k.cyl(q * 1.45, 1.52, 2.22, 0.16, 0.16, 1.32, '#684935', PI / 2);
      for (let i = 0; i < 6; i++) {
        k.box(q * 1.56, 1.47, i * 0.65 - 1.18, 0.05, 0.42, 0.65, [a, c, '#925e3c'][i % 3]);
        k.box(q * 1.6, 1.57, i * 0.65 - 1.18, 0.065, 0.065, 0.065, dk);
      }
    }
    if (chiha) {
      u.add(new T.TorusGeometry(1.23, 0.035, 5, 24), dk, 0, 1.15, 0, PI / 2);
      for (const x of [-1, 1]) for (const z of [-0.72, 0.72])
        u.cyl(x, 0.82, z, 0.035, 0.035, 0.68, dk);
    }
  } else if (md) {
    u.prism(
      [
        [-0.75, -2],
        [0.75, -2],
        [1.5, -0.9],
        [1.5, 1.5],
        [1.2, 2.1],
        [-1.2, 2.1],
        [-1.5, 1.5],
        [-1.5, -0.9],
      ],
      0,
      0.95,
      c,
      0.88,
    );
    u.prism(
      [
        [-0.6, -2.3],
        [0.6, -2.3],
        [1.35, -1],
        [-1.35, -1],
      ],
      0.12,
      0.8,
      a,
      0.9,
    );
    u.box(0, 0.45, 2.35, 2.3, 0.6, 0.6, dk);
    for (const q of [-1, 1])
      for (let i = 0; i < 4; i++) u.cyl(q * 1.5, 0.62, 0.4 + i * 0.18, 0.06, 0.06, 0.32, black, -0.5, 0, -q * 0.8);
    u.box(-0.55, 1.15, -0.7, 0.36, 0.42, 0.4, a);
    u.box(-0.55, 1.17, -0.91, 0.24, 0.24, 0.03, '#26404c');
  } else if (tg) {
    u.prism(oval(2.7, 3, 18, 0.92), 0, 1, c, 0.97);
    u.box(0, 0.5, 1.7, 1.7, 0.7, 0.7, a);
    u.box(0, 0.5, -1.45, 1.9, 0.82, 0.3, dk);
  } else {
    u.prism(oval(2.15, 2.7, 14, 0.85), 0, 0.95, c, 0.72);
    u.box(0, 0.45, -1.3, 0.8, 0.62, 0.4, dk);
  }
  u.cyl(0.5, 1.05, 0.45, 0.38, 0.42, 0.24, dk);
  u.cyl(-0.5, 1, 0.55, 0.36, 0.36, 0.08, dk);
  const mg = roofGun(u, 0.5, 1.52, 0.45);
  if (!vintageJP) for (const q of [-1, 1]) u.cyl(q * 0.95, 1.9, 1.5, 0.012, 0.025, 2.1, black);
  for (const side of [-1,1]) {
    if (s.turret === 'box') {
      u.box(side*1.28,0.52,0,0.25,0.85,2.7,a);
      for (let i=0;i<5;i++) u.box(side*1.42,0.62,i*0.47-1,0.07,0.09,0.09,dk);
      if (name==='チャーチル VII') k.box(side*1.45,1.52,0,0.76,0.46,7.7,c);
    } else if (s.turret === 'basket') {
      for(let i=0;i<4;i++) u.box(side*0.62,0.12+i*0.21,md?2.7:1.7,1.24,0.09,0.12,dk);
      u.box(side*1.2,0.42,md?2.45:1.45,0.1,0.86,0.6,a);
    } else if (s.turret) {
      for(let i=0;i<7;i++) k.box(side*1.74,1.05,i*0.91-2.72,0.19,0.92,0.86,i%3===0?a:c);
      if(s.turret==='wedge') u.box(side*1.03,0.54,-1.73,1.65,0.85,0.58,a,0,-side*0.56);
      else u.box(side*1.46,0.49,0.08,0.31,0.77,2.38,a);
    }
  }
  const gl = s.barrel ?? (md ? 4.6 : tg ? 4.3 : 3.5);
  b.cyl(0, 0, -gl / 2, 0.1, 0.14, gl, shade(c, 0.85), -PI / 2);
  b.cyl(0, 0, -0.35, 0.26, 0.3, 0.7, dk, -PI / 2);
  if (md) b.cyl(0, 0, -gl * 0.55, 0.18, 0.18, 0.75, c, -PI / 2);
  if (s.laser) {
    b.cyl(0, 0, -gl * 0.6, 0.22, 0.26, gl * 0.8, '#d5e0e4', -PI / 2);
    for (let i = 0; i < 4; i++) b.cyl(0, 0, -gl * 0.3 - i * 0.7, 0.34, 0.34, 0.12, dk, -PI / 2);
    b.cyl(0, 0, -gl, 0.34, 0.26, 0.36, dk, -PI / 2);
    b.add(new T.SphereGeometry(0.27, 12, 8), '#7ff0ff', 0, 0, -gl - 0.12);
  }
  if (tg) {
    b.cyl(0, 0, -gl, 0.2, 0.2, 0.42, dk, -PI / 2);
    b.cyl(0, 0, -gl + 0.22, 0.15, 0.15, 0.1, black, -PI / 2);
  }
  const tur = new T.Group(),
    gun = b.mesh(steel);
  gun.position.set(0, 0.5, md ? -1.9 : tg ? -1.45 : -1.4);
  gun.rotation.order = 'YXZ';
  tur.add(u.mesh(steel), gun);
  tur.position.set(hago ? -0.32 : 0, ty, tz);
  o.add(k.mesh(steel), tur);
  const extra = [];
  if (name === '五連砲戦車 ごうらい') {
    const armor = new Kit();
    armor.box(0,1.45,0,7.4,1.25,9.5,dk);
    for (const x of [-2.6,2.6]) for(const z of [-3,3]) {
      const t = tur.clone();
      t.position.set(x,2.15,z);
      t.scale.setScalar(0.58);
      o.add(t);
      extra.push(t);
    }
    tur.position.y += 1.5;
    o.add(armor.mesh(steel));
  }
  if (name === '装甲列車 てつはや') {
    const train = new Kit();
    for(const z of [0,9]) {
      train.box(0,1.75,z,4.1,1.5,8.6,c);
      train.box(0,1.1,z,4.3,0.28,8.8,a);
      for(const x of [-2,2]) for(const dz of [-3,-1,1,3])
        train.cyl(x,0.65,z+dz,0.69,0.69,0.5,black,0,0,PI/2);
    }
    train.box(0,3.2,9,3.8,2.1,7,dk);
    train.box(0,3.6,9,3.9,0.65,6.7,'#80d4ee');
    train.box(0,4.4,9,4.2,0.25,7.4,a);
    tur.position.y += 0.7;
    o.add(train.mesh(steel));
  }
  const belt=beltKit.mesh(steel);
  o.add(belt);
  return { belt: name.startsWith('装甲列車') ? null : belt, extra, mg, rail: name === '装甲列車 てつはや', o, tur, gun, gl: gl + 0.3, stat: s };
}
