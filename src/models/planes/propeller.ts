import * as T from 'three';
import { PI, abs, cos, lerp, min, sin } from '../../core/util';
import { PLANES } from '../../data/planes';
import { discM, glassM, skin } from '../../render/materials';
import { Kit, shade } from '../kit';

// プロペラ機: 胴体、翼、国籍マーク、機首の形を性能表の指定で切り替える
export function buildProp(name, foe) {
  const s = PLANES[name],
    k = new Kit(4),
    g = new Kit(),
    o = new T.Group(),
    c = foe ? '#7d5148' : s.color,
    dk = shade(c, 0.7),
    F = s.fat || 1,
    cowl = foe ? '#4e322d' : s.cowl,
    black = '#1d2123',
    n = s.blades || 3;
  const ring = (z, a, b, y = 0) =>
    Array.from({ length: 19 }, (_, i) => {
      const t = (i / 18) * 2 * PI;
      return [cos(t) * a, y + sin(t) * b, z];
    });
  let nose;
  if (s.radial) {
    nose = -4.05;
    k.loft([ring(-4, 0.5 * F, 0.5 * F), ring(-3.75, 0.68 * F, 0.68 * F), ring(-2.7, 0.7 * F, 0.72 * F)], cowl);
    k.cyl(0, 0, -3.7, 0.5 * F, 0.5 * F, 0.1, black, PI / 2);
    k.loft(
      [
        ring(-2.7, 0.67 * F, 0.7 * F),
        ring(-0.5, 0.6 * F, 0.75 * F),
        ring(2.4, 0.3, 0.42, 0.1),
        ring(4.4, 0.06, 0.12, 0.2),
      ],
      c,
    );
    k.box(0, 0.66 * F, -3.3, 0.3, 0.18, 1, cowl);
    for (const q of [-1, 1])
      for (let i = 0; i < 3; i++) k.cyl(q * 0.6 * F, -0.2 - i * 0.14, -2.55, 0.05, 0.05, 0.4, black, PI / 2);
  } else {
    nose = -4.85;
    k.loft([ring(-4.75, 0.3, 0.32), ring(-4.3, 0.36, 0.42), ring(-4, 0.4, 0.48)], cowl);
    k.loft(
      [
        ring(-4, 0.4, 0.48),
        ring(-2.2, 0.5, 0.62),
        ring(-0.4, 0.54, 0.74),
        ring(1.4, 0.42, 0.6, 0.05),
        ring(3.2, 0.2, 0.3, 0.15),
        ring(4.5, 0.05, 0.1, 0.22),
      ],
      c,
    );
    for (const q of [-1, 1])
      for (let i = 0; i < 6; i++) k.box(q * 0.44, 0.16, -3.75 + i * 0.27, 0.16, 0.09, 0.14, black);
    if (s.scoop) {
      k.loft([ring(-0.7, 0.3, 0.26, -0.86), ring(0.5, 0.36, 0.34, -0.82), ring(2.1, 0.16, 0.12, -0.5)], c);
      k.cyl(0, -0.86, -0.7, 0.26, 0.26, 0.04, black, PI / 2);
    }
  }
  k.add(
    new T.ConeGeometry(s.radial ? 0.24 : 0.31, 0.75, 14),
    foe ? dk : s.spin ? s.spin : s.mark === 'star' ? cowl : s.mark === 'sun' ? '#6a5140' : '#22282a',
    0,
    0,
    nose - 0.42,
    -PI / 2,
  );
  const L = s.long ? 0.5 : 0;
  g.loft(
    [
      ring(-1.75, 0.05, 0.05, 0.66),
      ring(-1.15, 0.33, 0.42, 0.75),
      ring(0.45 + L, 0.32, 0.42, 0.75),
      ring(1.5 + L * 2, 0.05, 0.08, 0.58),
    ],
    '#fff',
  );
  for (const z of s.scoop ? [-1.05] : [-1.15, -0.6, -0.05, 0.5])
    k.loft([ring(z - 0.03, 0.345, 0.435, 0.75), ring(z + 0.03, 0.345, 0.435, 0.75)], dk);
  // 主翼。前縁と後縁の位置を翼の中心からの距離 x で求める
  const lead = x =>
      s.oval ? -1.45 - 1.05 * Math.sqrt(1 - min(1, (x / 4.9) ** 2)) : lerp(-2.4, -1.75, (x - 0.4) / 4.3),
    trail = x => (s.oval ? -1.45 + 1.35 * Math.sqrt(1 - min(1, (x / 4.9) ** 2)) : lerp(-0.05, -0.75, (x - 0.4) / 4.3)),
    wing = (q, a, b, y0, y1, col, m = 8) => {
      const p = [];
      for (let i = 0; i <= m; i++) {
        const x = lerp(a, b, i / m);
        p.push([q * x, lead(x)]);
      }
      for (let i = m; i >= 0; i--) {
        const x = lerp(a, b, i / m);
        p.push([q * x, trail(x)]);
      }
      k.prism(p, y0, y1, col);
    };
  const tip = s.oval ? 4.86 : 4.7,
    disc = (x, z, r, col, y) => k.cyl(x, y, z, r, r, 0.02, col);
  for (const q of [-1, 1]) {
    wing(q, 0.2, tip, -0.3, -0.14, c, s.oval ? 16 : 4);
    if (!s.oval)
      k.prism(
        [
          [q * 4.7, -1.75],
          [q * 4.95, -1.5],
          [q * 4.95, -1],
          [q * 4.7, -0.75],
        ],
        -0.29,
        -0.15,
        c,
      );
    k.box(q * 3.4, -0.215, trail(3.4) - 0.32, 2.1, 0.17, 0.04, dk);
    k.prism(
      [
        [q * 0.1, 3],
        [q * 1.6, 3.3],
        [q * 1.85, 3.6],
        [q * 1.75, 4],
        [q * 0.1, 4.2],
      ],
      0.18,
      0.27,
      c,
    );
    if (s.stripes && !foe)
      for (let i = 0; i < 5; i++)
        wing(q, 1.25 + i * 0.24, 1.49 + i * 0.24, -0.31, -0.13, i % 2 ? '#22272a' : '#eef0ee', 1);
    for (const x of [1.9, 2.25]) k.cyl(q * x, -0.22, lead(x) - 0.18, 0.035, 0.045, 0.6, black, PI / 2);
    if (!foe) {
      const x = q * 3.55,
        z = (lead(3.55) + trail(3.55)) / 2;
      for (const [y, d] of [
        [-0.13, 1],
        [-0.31, -1],
      ]) {
        if (s.mark === 'cross') {
          for (const [w, l] of [
            [1.25, 0.42],
            [0.42, 1.25],
          ])
            k.box(x, y + d * 0.006, z, w, 0.02, l, '#e6e7e2');
          for (const [w, l] of [
            [1.2, 0.24],
            [0.24, 1.2],
          ])
            k.box(x, y + d * 0.02, z, w, 0.02, l, '#16191a');
        } else if (s.mark === 'sun') {
          disc(x, z, 0.56, '#eceadf', y);
          disc(x, z, 0.48, '#b3202b', y + d * 0.012);
        } else if (s.mark === 'raf') {
          disc(x, z, 0.6, '#23345c', y);
          if (d < 0) disc(x, z, 0.42, '#e8e8e0', y - 0.012);
          disc(x, z, 0.22, '#a92a2a', y + d * 0.024);
        } else {
          disc(x, z, 0.52, '#22335a', y);
          for (let i = 0; i < 5; i++) {
            const a = (i * 2 * PI) / 5,
              P = (r, t) => [x + sin(t) * r, z - cos(t) * r];
            k.prism([[x, z], P(0.2, a - 0.63), P(0.5, a), P(0.2, a + 0.63)], y + d * 0.012, y + d * 0.024, '#f0f1ee');
          }
        }
      }
      const bx = q * (s.radial ? 0.47 : 0.43);
      if (s.mark === 'cross') {
        for (const [h, l] of [
          [0.8, 0.26],
          [0.26, 0.8],
        ])
          k.box(bx * 0.95, 0.12, 1.7, 0.03, h, l, '#e6e7e2');
        for (const [h, l] of [
          [0.76, 0.15],
          [0.15, 0.76],
        ])
          k.box(bx * 0.95 + q * 0.012, 0.12, 1.7, 0.03, h, l, '#16191a');
      } else if (s.mark === 'sun') k.cyl(bx, 0.12, 1.7, 0.33, 0.33, 0.04, '#b3202b', 0, 0, PI / 2);
      else {
        k.cyl(bx, 0.1, 1.7, 0.3, 0.3, 0.04, s.mark === 'raf' ? '#23345c' : '#22335a', 0, 0, PI / 2);
        k.cyl(bx + q * 0.02, 0.1, 1.7, 0.16, 0.16, 0.04, s.mark === 'raf' ? '#a92a2a' : '#f0f1ee', 0, 0, PI / 2);
      }
    }
    if (s.gear) {
      k.box(q * 1.5, -0.75, -1.75, 0.14, 0.95, 0.5, c);
      k.cyl(q * 1.5, -1.2, -1.75, 0.36, 0.36, 0.2, black, 0, 0, PI / 2);
      k.box(q * 1.5, -1.1, -1.7, 0.28, 0.42, 1.05, c);
    }
  }
  k.prism(
    s.oval
      ? [
          [0, 2.9],
          [0.8, 3.3],
          [1.25, 3.8],
          [1.2, 4.25],
          [0, 4.5],
        ]
      : [
          [0, 2.9],
          [1.3, 3.75],
          [1.35, 4.2],
          [0, 4.5],
        ],
    -0.05,
    0.05,
    foe ? dk : c,
    1,
    0,
    0,
    0,
    0,
    0,
    PI / 2,
  )
    .g.at(-1)[0]
    .translate(0, 0.25, 0);
  if (s.bombs > 1) for (const q of [-1, 1]) k.cyl(q * 0.95, -0.55, -1.2, 0.17, 0.17, 1.3, '#3f4a35', PI / 2);
  if (s.bi)
    for (const q of [-1, 1]) {
      wing(q, 0, tip, 1.42, 1.56, c, 4);
      k.prism(
        [
          [q * 4.7, -1.75],
          [q * 4.95, -1.5],
          [q * 4.95, -1],
          [q * 4.7, -0.75],
        ],
        1.43,
        1.55,
        c,
      );
      for (const x of [1.25, 3.7]) for (const z of [-2, -0.85]) k.cyl(q * x, 0.62, z, 0.045, 0.045, 1.72, dk);
      for (const z of [-2, -1.1]) k.cyl(q * 0.45, 1.05, z, 0.04, 0.04, 0.9, dk, 0, 0, -q * 0.18);
      disc(q * 3.4, -1.25, 0.62, '#23345c', 1.575);
      disc(q * 3.4, -1.25, 0.24, '#a92a2a', 1.6);
    }
  if (s.torp) {
    k.cyl(0, -0.62 - 0.4 * F, -0.7, 0.24, 0.24, 3.4, '#8b9296', PI / 2);
    k.add(new T.SphereGeometry(0.24, 12, 8).scale(1, 1, 1.4), '#b0452f', 0, -0.62 - 0.4 * F, -2.4);
    k.cyl(0, -0.62 - 0.4 * F, 1.2, 0.06, 0.24, 0.5, '#8b9296', PI / 2);
    k.box(0, -0.62 - 0.4 * F, 1.3, 0.7, 0.04, 0.3, '#5a6165');
    k.box(0, -0.62 - 0.4 * F, 1.3, 0.04, 0.7, 0.3, '#5a6165');
    for (const z of [-1.6, 0.2]) k.box(0, -0.4 - 0.32 * F, z, 0.16, 0.3, 0.12, dk);
  }
  if (s.crew) {
    k.cyl(0, 1.12, 1.6, 0.04, 0.05, 1.1, black, PI / 2 - 0.45);
    k.cyl(0, 1.3, 0.1, 0.02, 0.03, 0.9, dk);
  }
  if (s.ord) {
    const bomb = (x, y, z, q, l) => {
      k.cyl(x, y, z, q, q, l, '#39422f', PI / 2);
      k.add(new T.SphereGeometry(q, 10, 8).scale(1, 1, 1.6), '#39422f', x, y, z - l / 2);
      k.cyl(x, y, z + l * 0.68, q * 0.3, q, l * 0.4, '#39422f', PI / 2);
      k.box(x, y + q + 0.08, z, 0.08, 0.24, l * 0.6, dk);
    };
    const big = s.ord.n > 2;
    if (big) bomb(0, -1.2, -0.9, 0.28, 1.6);
    for (const q of [-1, 1]) {
      bomb(q * 1.55, -0.78, -1.3, 0.22, 1.2);
      if (big) bomb(q * 2.25, -0.7, -1.2, 0.17, 1);
      for (let i = 0; i < s.rk / 2; i++) {
        const x = q * (2.8 + i * 0.42);
        k.cyl(x, -0.52, -1.35, 0.065, 0.065, 1.5, '#6b7174', PI / 2);
        k.add(new T.ConeGeometry(0.09, 0.3, 8), '#c9b23a', x, -0.52, -2.22, -PI / 2);
        k.box(x, -0.52, -0.7, 0.3, 0.02, 0.22, '#6b7174');
        k.box(x, -0.38, -1.3, 0.04, 0.2, 0.5, dk);
      }
    }
  }
  if (s.dive) {
    k.cyl(0, -1, -1, 0.25, 0.25, 1.5, '#39422f', PI / 2);
    k.add(new T.SphereGeometry(0.25, 12, 8).scale(1, 1, 1.5), '#39422f', 0, -1, -1.75);
    k.cyl(0, -1, -0.02, 0.05, 0.25, 0.5, '#39422f', PI / 2);
    for (const a of [0, PI / 2]) k.box(0, -1, 0.12, 0.62, 0.04, 0.3, '#c7a53a', 0, 0, a + PI / 4);
    k.box(0, -0.8, -1, 0.1, 0.3, 0.7, dk);
    // 急降下用のブレーキ板
    for (const q of [-1, 1])
      for (let i = 0; i < 2; i++) {
        k.box(q * 2.5, -0.42 - i * 0.13, -1.15 + i * 0.12 - (s.gull ? 0.2 : 0), 1.7, 0.05, 0.13, dk);
        if (!i) for (const x of [1.9, 3.1]) k.box(q * x, -0.38, -1.1 - (s.gull ? 0.2 : 0), 0.05, 0.24, 0.1, dk);
      }
  }
  if (s.siren)
    for (const q of [-1, 1]) {
      k.cyl(q * 1.5, -0.62, -2.15, 0.09, 0.12, 0.3, black, PI / 2);
      k.box(q * 1.5, -0.62, -2.33, 0.62, 0.07, 0.04, '#c9c4b2', 0, 0, 0.5);
    }
  // 逆ガル翼: 翼を途中で下げてから上げる
  if (s.gull)
    for (const [g] of k.g) {
      const p = g.attributes.position;
      let ok = false;
      for (let i = 0; i < p.count; i++) if (abs(p.getX(i)) > 1.2) ok = true;
      for (let i = 0; i < p.count; i++) {
        const x = abs(p.getX(i));
        if (ok && p.getZ(i) < 2.2 && x > 0.45)
          p.setY(i, p.getY(i) - (x < 1.7 ? (x - 0.45) * 0.42 : 0.525 - (x - 1.7) * 0.3));
      }
      g.computeVertexNormals();
    }
  const p = new T.Group(),
    b = new Kit();
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * PI) / n;
    b.box(sin(a) * 0.72, cos(a) * 0.72, 0, 0.17, 1.44, 0.05, '#2b2f31', 0, 0, -a);
    b.box(sin(a) * 1.38, cos(a) * 1.38, 0, 0.17, 0.14, 0.055, '#d9b23a', 0, 0, -a);
  }
  p.add(b.mesh(skin), new T.Mesh(new T.CircleGeometry(1.45, 22), discM));
  p.position.set(0, 0, nose - 0.2);
  {
    const w = new T.Group();
    w.add(k.mesh(skin), g.mesh(glassM), p);
    w.scale.setScalar(s.sc || 1);
    o.add(w);
  }
  return { o, flames: [], props: [p], stat: s };
}
