import * as T from 'three';
import { PI, cos, max, sin } from '../../core/util';
import { sea } from '../../render/sea';
import { discM, skin, steel } from '../../render/materials';
import { Kit, oval } from '../kit';
import { floorAt, landH } from '../../world/base';

export const gH = (t, x, z) => (t.stat?.amph ? max(floorAt(x, z), sea(x, z) * 0.5 - 1) : landH(x, z));
// 大型ホバークラフト: 車両3両と歩兵を運ぶ。後ろに3基の大型プロペラ
export function buildBigLander() {
  const k = new Kit(6),
    o = new T.Group(),
    c = '#7f8b92',
    dk = '#4f5a61',
    black = '#191c1e',
    fans = [];
  k.prism(oval(16.5, 36, 34, 0.5), -0.3, 2.1, black, 0.94);
  k.prism(oval(17, 36.4, 34, 0.5), 1.7, 2.1, '#24282a', 1);
  k.prism(oval(15.4, 34.6, 34, 0.5), 2.1, 2.6, c, 1);
  k.box(0, 2.63, -1.5, 7, 0.08, 31, '#4c5355');
  for (let i = 0; i < 15; i++) k.box(0, 2.68, -15 + i * 2, 6.6, 0.03, 0.12, '#c9b458');
  for (const q of [-1, 1]) {
    k.prism(
      [
        [q * 3.7, -11],
        [q * 6.6, -9.2],
        [q * 6.9, 9.5],
        [q * 3.7, 9.5],
      ],
      2.6,
      6.2,
      c,
      1,
    );
    k.prism(
      [
        [q * 3.9, -9],
        [q * 6.1, -7.5],
        [q * 6.3, 8.5],
        [q * 3.9, 8.5],
      ],
      6.2,
      6.5,
      dk,
      1,
    );
    for (let i = 0; i < 7; i++) {
      k.box(q * 6.82, 4.5, -6.5 + i * 2.1, 0.06, 1, 1.2, dk);
      k.cyl(q * 5.1, 6.7, -4 + i * 1.8, 0.6, 0.6, 0.4, dk);
    }
    for (let i = 0; i < 9; i++) k.box(q * 7.4, 3.1, -10 + i * 2.4, 0.06, 1, 0.06, dk);
    k.box(q * 7.4, 3.6, -0.4, 0.05, 0.05, 20, dk);
    k.cyl(q * 5.2, 6.75, -8.2, 0.8, 0.9, 0.6, dk);
    k.add(new T.SphereGeometry(0.75, 14, 8), c, q * 5.2, 7.2, -8.2);
    for (const x of [-0.12, 0.12]) k.cyl(q * 5.2 + x, 7.3, -9.6, 0.07, 0.07, 1.9, black, -PI / 2);
    for (const y of [5.1, 5.7])
      for (let i = 0; i < 4; i++) k.cyl(q * (4.2 + i * 0.55), y, -10.4 + i * 0.32, 0.2, 0.2, 1, black, PI / 2);
  }
  k.box(0, 7.6, -2, 9.4, 2.2, 4.4, c);
  k.box(0, 7.9, -4.24, 8.8, 0.75, 0.06, '#1c2a30');
  for (const q of [-1, 1]) k.box(q * 4.73, 7.9, -2.4, 0.06, 0.75, 3, '#1c2a30');
  k.box(0, 8.85, -2, 9, 0.3, 4, dk);
  k.cyl(0, 10.8, -1.2, 0.12, 0.22, 4, dk);
  k.box(0, 12.2, -1.2, 2.6, 0.3, 0.3, dk);
  k.add(new T.SphereGeometry(0.7, 14, 10), '#c9d0d3', 0, 9.9, -0.2);
  for (const x of [-5, 0, 5]) {
    const pts = [];
    for (let j = 0; j <= 24; j++) {
      const t = (j / 24) * 2 * PI;
      pts.push([cos(t) * 2.45, sin(t) * 2.45]);
    }
    k.loft(
      [0.9, 0.0, -0.9, -0.8].map((z, i) =>
        pts.map(([a, b]) => [a * [0.96, 1.04, 1, 0.93][i], b * [0.96, 1.04, 1, 0.93][i], -z]),
      ),
      dk,
      x,
      8.4,
      14.2,
    );
    k.box(x, 5, 14.2, 0.8, 4.6, 1.6, c);
    k.cyl(x, 8.4, 14.1, 0.42, 0.42, 2.2, black, PI / 2);
    for (const e of [-1, 0, 1]) k.box(x + e, 8.4, 15.8, 0.09, 4.4, 0.9, c);
    const p = new T.Group(),
      b = new Kit();
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3;
      b.box(sin(a) * 1.2, cos(a) * 1.2, 0, 0.36, 2.3, 0.08, black, 0, 0, -a);
    }
    p.add(b.mesh(skin), new T.Mesh(new T.CircleGeometry(2.35, 26), discM));
    p.position.set(x, 8.4, 13.9);
    o.add(p);
    fans.push(p);
  }
  k.box(0, 3.1, -17.2, 6.4, 0.22, 3, dk, 0.42);
  k.box(0, 3.5, 15.2, 7, 1.8, 0.3, dk);
  o.add(k.mesh(steel));
  return { o, fans };
}
export function buildLander() {
  const k = new Kit(6),
    o = new T.Group(),
    c = '#8a959b',
    dk = '#59646a',
    black = '#191c1e',
    fans = [];
  k.prism(oval(9, 17, 28, 0.55), -0.2, 1.5, black, 0.93);
  k.prism(oval(9.3, 17.3, 28, 0.55), 1.15, 1.45, '#24282a', 1);
  k.prism(oval(8.2, 16.2, 28, 0.55), 1.5, 1.85, c, 1);
  k.box(0, 1.9, -0.2, 4.3, 0.08, 15, '#4c5355');
  for (let i = 0; i < 9; i++) k.box(0, 1.95, -6.4 + i * 1.6, 4, 0.03, 0.1, '#c9b458');
  for (const q of [-1, 1]) {
    k.box(q * 3.1, 2.7, 0.6, 1.5, 1.7, 10.5, c);
    k.box(q * 3.1, 3.6, 0.6, 1.3, 0.14, 9.8, dk);
    for (let i = 0; i < 5; i++) k.cyl(q * 3.1, 3.8, -2.8 + i * 1.7, 0.4, 0.4, 0.3, dk);
    for (let i = 0; i < 6; i++) k.box(q * 3.87, 2.8, -3.6 + i * 1.6, 0.05, 0.6, 0.9, dk);
    // 後部の推進用プロペラ
    const pts = [];
    for (let j = 0; j <= 20; j++) {
      const t = (j / 20) * 2 * PI;
      pts.push([cos(t) * 1.95, sin(t) * 1.95]);
    }
    k.loft(
      [
        [...pts.map(([x, y]) => [x, y, -0.7])],
        [...pts.map(([x, y]) => [x * 1.05, y * 1.05, 0])],
        [...pts.map(([x, y]) => [x * 0.97, y * 0.97, 0.8])],
        [...pts.map(([x, y]) => [x * 0.93, y * 0.93, -0.6])],
      ],
      dk,
      q * 2.45,
      4.1,
      6.7,
    );
    k.box(q * 2.45, 2.6, 6.7, 0.4, 1.6, 1, dk);
    k.cyl(q * 2.45, 4.1, 6.6, 0.3, 0.3, 1.6, black, PI / 2);
    for (const e of [-0.8, 0, 0.8]) k.box(q * 2.45 + e, 4.1, 7.9, 0.07, 3.5, 0.7, c);
    const p = new T.Group(),
      b = new Kit();
    for (let i = 0; i < 4; i++)
      b.box(sin((i * PI) / 2) * 0.95, cos((i * PI) / 2) * 0.95, 0, i % 2 ? 1.8 : 0.3, i % 2 ? 0.3 : 1.8, 0.08, black);
    p.add(b.mesh(skin), new T.Mesh(new T.CircleGeometry(1.85, 24), discM));
    p.position.set(q * 2.45, 4.1, 6.55);
    o.add(p);
    fans.push(p);
  }
  k.box(3.1, 4.3, -3.6, 1.8, 1.5, 2.2, c);
  k.box(3.1, 4.55, -4.72, 1.6, 0.65, 0.06, '#1c2a30');
  for (const q of [-1, 1]) k.box(3.1 + q * 0.92, 4.55, -3.7, 0.05, 0.6, 1.6, '#1c2a30');
  k.cyl(3.1, 6, -3.2, 0.05, 0.08, 2, dk);
  k.box(3.1, 6.6, -3.2, 1.2, 0.1, 0.2, dk);
  k.box(-3.1, 3.9, -3.6, 1.1, 0.9, 1.1, dk);
  k.cyl(-3.1, 4.2, -4.6, 0.06, 0.06, 1.6, black, -PI / 2);
  k.box(0, 2.3, -8, 4.2, 0.16, 1.6, dk, 0.5);
  k.box(0, 2.3, 7.7, 4.2, 0.9, 0.2, dk);
  o.add(k.mesh(steel));
  return { o, fans };
}
