import * as T from 'three';
import { PI, abs, cos, hypot, max, rnd, sin } from '../core/util';
import { steel } from '../render/materials';
import { Kit, oval } from '../models/kit';
import { meshH } from './terrain';
import { game } from '../game/state';

// 基地の建物 [x, z, 幅の半分, 奥行きの半分]。戦車の衝突と砲撃の目標に使う
export const BLOCKS = [
  [-27, -8, 8, 11],
  [-9, -8, 8, 11],
  [15, -4, 5, 5],
  [15, 8, 10, 4.5],
  [33, -12, 4, 4],
  [33, -1, 4, 4],
  [25, -19, 4, 4],
  [-34, 58, 4.3, 4.3],
  [0, 58, 4.3, 4.3],
  [34, 58, 4.3, 4.3],
];
export const solid = (x, z, m) =>
  game.base &&
  BLOCKS.some(
    ([a, b, w, d]) => abs(x - game.base.o.position.x - a) < w + m && abs(z - game.base.o.position.z - b) < d + m,
  );
export function landH(x, z) {
  if (game.ops) return ground(x,z);
  const i = game.isles[0];
  if (!i?.hs) return -9;
  let h = hypot(x - i.x, z - i.z) < i.r * 1.14 ? meshH(i, x, z) : -9;
  if (game.base) {
    const dx = abs(x - game.base.o.position.x),
      dz = z - game.base.o.position.z;
    if ((dx / 37) ** 2.86 + (abs(dz) / 30) ** 2.86 < 1 || (dx < 43 && abs(dz - 16) < 3.5)) h = max(h, 5.48);
    if (dx < 48 && dz > 52 && dz < 72) h = max(h, 3.55);
  }
  return h;
}
export function buildBase() {
  const k = new Kit(14),
    o = new T.Group(),
    con = '#a3a196',
    dc = '#6f6f68',
    gr = '#5b6453';
  k.box(0, -1, 62, 96, 9, 20, con);
  k.box(0, 3.6, 71.6, 96, 0.7, 0.8, dc);
  for (let x = -44; x <= 44; x += 8) k.cyl(x, 1, 72.4, 0.5, 0.5, 5, '#26292a');
  k.box(-30, -1, 84, 9, 6, 34, con);
  k.box(30, -1, 84, 9, 6, 34, con);
  k.prism(oval(74, 60, 24, 0.7), 0, 5.4, con, 0.98);
  k.box(0, 5.45, 16, 86, 0.1, 7, '#4b4d4c');
  for (const x of [-27, -9]) {
    const p = [];
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * PI;
      p.push([cos(a) * 7.5 + x, 5.4 + sin(a) * 6.4]);
    }
    k.loft([[...p.map(([a, b]) => [a, b, -19])], [...p.map(([a, b]) => [a, b, 3])]], gr);
    k.box(x, 8, 2.6, 12.6, 5.4, 0.4, '#353a39');
    k.box(x, 10.6, -19, 8, 3, 0.3, gr);
  }
  k.prism(oval(9, 9, 8, 0.8), 5.4, 17, con, 0.86, 15, -4);
  k.prism(oval(12.5, 12.5, 8, 0.8), 17, 17.7, dc, 1, 15, -4);
  k.prism(oval(10, 10, 8, 0.8), 17.7, 20.6, '#1c2a30', 1.12, 15, -4);
  k.prism(oval(12.5, 12.5, 8, 0.8), 20.6, 21.4, dc, 0.9, 15, -4);
  k.cyl(15, 25, -4, 0.12, 0.3, 8, dc);
  k.box(15, 9, 8, 20, 7, 9, con);
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 2; j++) k.box(7 + i * 2.7, 7.6 + j * 3, 12.55, 1.5, 1.3, 0.1, '#1c2a30');
  for (const [x, z] of [
    [33, -12],
    [33, -1],
    [25, -19],
  ]) {
    k.cyl(x, 8.8, z, 4, 4, 7, '#c3c3ba');
    k.cyl(x, 12.7, z, 0.4, 4, 0.9, '#aaa99f');
  }
  for (const x of [-34, 0, 34]) {
    k.cyl(x, 5.6, 58, 4, 4.6, 2.6, con);
    k.prism(
      [
        [-2, -2.4],
        [2, -2.4],
        [2.6, 1.6],
        [-2.6, 1.6],
      ],
      6.8,
      8.8,
      gr,
      0.85,
      x,
      58,
      0,
      0,
      PI,
    );
    for (const e of [-0.8, 0.8]) k.cyl(x + e, 8.6, 62.5, 0.22, 0.32, 7, '#3a4140', PI / 2 - 0.16);
  }
  for (const x of [-22, 22]) {
    for (const e of [-2.4, 2.4]) for (const z of [56, 60]) k.box(x + e, 10, z, 0.5, 13, 0.5, '#a4562a');
    k.box(x, 16.6, 65, 1.2, 1.2, 30, '#a4562a');
    k.box(x, 18, 57, 4, 2.2, 4, '#d8d4c8');
    k.cyl(x, 12, 76, 0.06, 0.06, 9, '#222');
  }
  for (let i = 0; i < 22; i++)
    k.box(rnd(-42, 42), 4.6, rnd(55, 68), 2.2, 2.1, 5, ['#8e3b2c', '#35607c', '#77805d', '#b09a4c'][i % 4]);
  o.add(k.mesh(steel));
  const d = new T.Group(),
    e = new Kit();
  e.cyl(0, -2.5, 0, 0.5, 0.9, 5, dc);
  e.add(new T.SphereGeometry(4, 20, 8, 0, PI * 2, 0, 0.95), '#d9ddda', 0, 4.6, 3.2, -1.3);
  e.cyl(0, 1.2, -1.6, 0.08, 0.08, 3.6, dc, -1.3);
  d.add(e.mesh(steel));
  d.position.set(-18, 14.5, -10);
  o.add(d);
  k.g.length = 0;
  o.position.y = 0;
  return { o, dish: d };
}
export const floorAt = (x, z) => max(ground(x, z), landH(x, z));
export const ground = (x, z) => {
  for (const i of game.isles) if (hypot(x - i.x, z - i.z) < i.r * 1.15) return i.h(x, z);
  return -9;
};
