import * as T from 'three';
import { PI, V, abs, cos, lerp, max, sin } from '../../core/util';
import { PLANES } from '../../data/planes';
import { discM, skin } from '../../render/materials';
import { Kit, shade } from '../kit';

// 無人攻撃機。操縦席がなく、機首の下のカメラで見る
export function buildDrone(name) {
  const s = PLANES[name],
    k = new Kit(4),
    b = new Kit(4),
    g = new Kit(),
    o = new T.Group(),
    c = s.color,
    dk = shade(c, 0.7),
    lt = shade(c, 1.15),
    black = '#1b1f21',
    props = [],
    ring = (z, a, b, y = 0, p = 1) =>
      Array.from({ length: 21 }, (_, i) => {
        const t = (i / 20) * 2 * PI,
          u = cos(t),
          v = sin(t);
        return [Math.sign(u) * abs(u) ** p * a, y + Math.sign(v) * abs(v) ** p * b, z];
      });
  const msl = (x, y, z, l = 1.5) => {
      k.cyl(x, y, z, 0.09, 0.09, l, '#4a5148', PI / 2);
      k.add(new T.SphereGeometry(0.09, 8, 6), '#1b1f21', x, y, z - l / 2);
      k.box(x, y, z + l * 0.38, 0.4, 0.02, 0.22, '#4a5148');
      k.box(x, y, z + l * 0.38, 0.02, 0.4, 0.22, '#4a5148');
      k.box(x, y + 0.16, z, 0.05, 0.2, 0.6, dk);
    },
    bomb = (x, y, z) => {
      k.cyl(x, y, z, 0.16, 0.16, 1.3, '#3f4a35', PI / 2);
      k.add(new T.SphereGeometry(0.16, 8, 6).scale(1, 1, 1.7), '#3f4a35', x, y, z - 0.65);
      k.box(x, y, z + 0.62, 0.46, 0.03, 0.26, '#3f4a35');
      k.box(x, y, z + 0.62, 0.03, 0.46, 0.26, '#3f4a35');
      k.box(x, y + 0.24, z, 0.06, 0.24, 0.7, dk);
    };
  let eye;
  if (name === 'X-47B') {
    const top = [],
      bot = []; // 尾翼のない全翼機
    const pl = [
        [0, -4.4],
        [1.35, -2.3],
        [2.4, -0.5],
        [5.6, 1.7],
        [5.35, 2.5],
        [2.5, 1.75],
        [1.5, 3.1],
        [0, 3.4],
      ],
      full = pl.concat(
        pl
          .slice(1, -1)
          .reverse()
          .map(([x, z]) => [-x, z]),
      );
    const n = full.length,
      mid = [0, -0.2];
    for (let i = 0; i < n; i++) {
      const [a, b0] = full[i],
        [p, q] = full[(i + 1) % n],
        h = x => 0.1 + 0.62 * max(0, 1 - abs(x) / 2.6) ** 1.4;
      for (const d of [1, -1]) {
        const L = 5,
          R = [];
        for (let u = 0; u <= L; u++) {
          const f = u / L;
          R.push([
            [lerp(a, mid[0], f), d * h(lerp(a, mid[0], f) * 1) * Math.sqrt(f) * (d > 0 ? 1 : 0.7), lerp(b0, mid[1], f)],
            [lerp(p, mid[0], f), d * h(lerp(p, mid[0], f)) * Math.sqrt(f) * (d > 0 ? 1 : 0.7), lerp(q, mid[1], f)],
          ]);
        }
        k.loft(d > 0 ? R : R.map(v => v.reverse()), i % 2 ? c : shade(c, 1.05));
      }
    }
    k.loft(
      [
        ring(-2.2, 0.85, 0.16, 0.42),
        ring(-1.4, 0.95, 0.34, 0.5),
        ring(0.6, 0.8, 0.3, 0.5),
        ring(2.4, 0.55, 0.16, 0.32),
      ],
      c,
    );
    k.box(0, 0.5, -2.18, 1.4, 0.24, 0.08, black);
    k.box(0, 0.18, 3.2, 1.1, 0.2, 0.3, black);
    for (const q of [-1, 1]) {
      k.box(q * 3.7, 0.13, 1.75, 1.7, 0.03, 0.3, dk, 0, -q * 0.24);
      msl(q * 1.55, -0.55, -0.2);
      for (const z of [-0.6, 1]) bomb(q * 0.62, -0.68, z);
    }
    k.add(new T.SphereGeometry(0.24, 12, 8), black, 0, -0.42, -2.9);
    for (const q of [-1, 1]) k.cyl(q * 3.6, 0.16, 1.05, 0.36, 0.36, 0.03, '#8f989d');
    eye = V(0, -0.55, -4.2);
  } else {
    k.loft(
      [
        ring(-4.9, 0.08, 0.08, 0.1),
        ring(-4.7, 0.4, 0.42, 0.16),
        ring(-4, 0.6, 0.7, 0.24),
        ring(-3.1, 0.62, 0.72, 0.22),
        ring(-1.6, 0.48, 0.52, 0.05),
        ring(1.8, 0.46, 0.5, 0.05),
        ring(3.7, 0.32, 0.36, 0.1),
        ring(4.2, 0.2, 0.22, 0.1),
      ],
      c,
    );
    k.loft(
      [ring(1, 0.02, 0.02, 0.5), ring(1.4, 0.26, 0.24, 0.62), ring(3, 0.24, 0.22, 0.55), ring(3.9, 0.1, 0.1, 0.36)],
      dk,
    );
    k.cyl(0, 0.68, 1.35, 0.2, 0.2, 0.1, black, PI / 2);
    k.add(new T.SphereGeometry(0.34, 14, 10), lt, 0, -0.62, -3.7);
    k.add(new T.SphereGeometry(0.14, 10, 8), black, 0, -0.68, -3.98);
    for (const q of [-1, 1]) {
      k.prism(
        [
          [q * 0.3, -0.55],
          [q * 7.4, 0.05],
          [q * 7.4, 0.55],
          [q * 0.3, 0.95],
        ],
        -0.03,
        0.1,
        c,
      );
      k.box(q * 7.42, 0.2, 0.3, 0.04, 0.34, 0.55, dk);
      k.box(q * 4.6, 0.1, 0.72, 3.4, 0.03, 0.16, dk);
      k.prism(
        [
          [0.2, 2.9],
          [2.6, 3.7],
          [2.6, 4.15],
          [0.2, 4.2],
        ],
        -0.04,
        0.05,
        c,
        1,
        0,
        0,
        0,
        0,
        0,
        q > 0 ? 0.62 : PI - 0.62,
      );
      for (const x of [2, 2.7]) msl(q * x, -0.3, -0.1);
      bomb(q * 1.15, -0.42, -0.05);
      k.box(q * 0.95, -1, 0.6, 0.08, 0.9, 0.1, dk, 0, 0, q * 0.25);
      k.cyl(q * 1.08, -1.42, 0.6, 0.2, 0.2, 0.12, black, 0, 0, PI / 2);
    }
    k.prism(
      [
        [0, 3],
        [-1.3, 3.9],
        [-1.3, 4.2],
        [0, 4.1],
      ],
      -0.03,
      0.03,
      dk,
      1,
      0,
      0,
      0,
      0,
      0,
      PI / 2,
    );
    k.cyl(0, -0.95, -3, 0.05, 0.05, 0.9, dk);
    k.cyl(0, -1.4, -3, 0.18, 0.18, 0.12, black, 0, 0, PI / 2);
    const p = new T.Group();
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2;
      b.box(sin(a) * 0.62, cos(a) * 0.62, 0, 0.14, 1.24, 0.05, '#2b2f31', 0, 0, -a);
    }
    b.add(new T.ConeGeometry(0.2, 0.4, 12), dk, 0, 0, 0.15, PI / 2);
    p.add(b.mesh(skin), new T.Mesh(new T.CircleGeometry(1.25, 22), discM));
    p.position.set(0, 0.1, 4.4);
    o.add(p);
    props.push(p);
    eye = V(0, -0.9, -4.6);
  }
  o.add(k.mesh(skin));
  return { o, flames: [], props, eye, stat: s };
}
