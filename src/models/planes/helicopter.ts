import * as T from 'three';
import { PI, V, abs, cos, sin } from '../../core/util';
import { PLANES } from '../../data/planes';
import { glassM, rotorM, skin } from '../../render/materials';
import { Kit, shade } from '../kit';
import { starMark } from './jet';

// ヘリコプター: 原点は胴体の中心、gear は車輪やそりの底までの距離
export function buildCopter(name) {
  const s = PLANES[name],
    kd = s.kind,
    k = new Kit(5),
    g = new Kit(),
    o = new T.Group(),
    c = s.color,
    dk = shade(c, 0.68),
    lt = shade(c, 1.18),
    black = '#1b1f20',
    rotors = [];
  const ring = (z, a, b, y = 0, x = 0, p = 0.72) =>
    Array.from({ length: 21 }, (_, i) => {
      const t = (i / 20) * 2 * PI,
        u = cos(t),
        v = sin(t);
      return [x + Math.sign(u) * abs(u) ** p * a, y + Math.sign(v) * abs(v) ** p * b, z];
    });
  const fin = (pl, x, y, w, col = c, tilt = 0) =>
    k
      .prism(pl, -w, w, col, 1, 0, 0, 0, 0, 0, PI / 2 + tilt)
      .g.at(-1)[0]
      .translate(x, y, 0);
  const pod = (x, y, z, q, l, col) => {
    k.cyl(x, y, z, q, q, l, col, PI / 2);
    k.cyl(x, y, z - l / 2, q * 0.82, q * 0.82, 0.05, black, PI / 2);
  };
  const missiles = (x, y, z) => {
    for (const a of [-0.2, 0.2])
      for (const b of [-0.2, 0.2]) {
        k.cyl(x + a, y + b, z, 0.1, 0.1, 1.7, '#3f4636', PI / 2);
        k.add(new T.SphereGeometry(0.1, 8, 6), '#8d8468', x + a, y + b, z - 0.85);
      }
    k.box(x, y, z, 0.08, 0.6, 1.2, dk);
    k.box(x, y, z, 0.6, 0.08, 1.2, dk);
  };
  const wheel = (x, y, z, q) => k.cyl(x, y, z, q, q, 0.28, black, 0, 0, PI / 2);
  let hub: T.Vector3Tuple, tr: T.Vector3Tuple, eye, gun, R0;
  if (kd === 'hawk') {
    hub = [0, 2.05, -0.4];
    R0 = 7.4;
    tr = [0.42, 2.75, 8.1];
    eye = V(0, 0.7, -4.2);
    gun = V(1.35, -0.2, -1.9);
    k.loft(
      [
        ring(-6, 0.1, 0.1, -0.5),
        ring(-5.75, 0.62, 0.5, -0.5),
        ring(-4.9, 1.02, 0.86, -0.3),
        ring(-3.9, 1.2, 1.12, -0.05),
        ring(1.7, 1.2, 1.12, -0.05),
        ring(3.1, 0.72, 0.72, 0.35),
        ring(4.2, 0.42, 0.48, 0.6),
        ring(7.4, 0.26, 0.32, 0.75),
        ring(8, 0.05, 0.1, 0.8),
      ],
      c,
    );
    g.loft(
      [
        ring(-5.4, 0.5, 0.04, 0.12),
        ring(-4.75, 0.97, 0.5, 0.36),
        ring(-3.95, 1.16, 0.62, 0.62),
        ring(-3.2, 1.05, 0.3, 0.8),
      ],
      '#fff',
    );
    k.loft(
      [
        ring(-3, 0.3, 0.05, 1.05),
        ring(-2.3, 0.72, 0.42, 1.25),
        ring(0.8, 0.78, 0.48, 1.25),
        ring(2.5, 0.25, 0.2, 1.05),
      ],
      c,
    );
    for (const q of [-1, 1]) {
      k.loft(
        [
          ring(-1.5, 0.34, 0.34, 1.3, q * 0.82),
          ring(1.4, 0.36, 0.36, 1.25, q * 0.82),
          ring(2, 0.26, 0.26, 1.2, q * 0.9),
        ],
        dk,
      );
      k.cyl(q * 0.82, 1.3, -1.52, 0.25, 0.25, 0.05, black, PI / 2);
      k.cyl(q * 0.92, 1.2, 2.02, 0.2, 0.2, 0.08, black, PI / 2);
      g.box(q * 1.2, 0.3, -3.35, 0.05, 0.62, 0.8, '#fff');
      for (const z of [-1.05, -0.1, 0.85]) g.box(q * 1.2, 0.32, z, 0.05, 0.55, 0.62, '#fff');
      k.box(q * 1.205, -0.05, -0.1, 0.05, 1.75, 2.7, dk);
      k.box(q * 1.23, 0.86, 0.4, 0.05, 0.07, 4.2, black);
      k.box(q * 1.22, -0.15, -2, 0.06, 0.75, 0.6, black);
      k.cyl(q * 1.65, -0.15, -2.05, 0.05, 0.05, 1.5, black, PI / 2, q * -0.35);
      k.prism(
        [
          [q * 1.1, -0.4],
          [q * 3.2, -0.2],
          [q * 3.2, 0.5],
          [q * 1.1, 0.7],
        ],
        0.5,
        0.62,
        dk,
      );
      k.box(q * 1.7, 0.1, 0.1, 0.08, 1, 0.12, dk, 0, 0, q * 0.75);
      missiles(q * 3, 0.05, 0.1);
      k.box(q * 1.35, -1.1, -2.5, 0.14, 1, 0.18, dk, 0.2, 0, q * 0.35);
      wheel(q * 1.55, -1.6, -2.4, 0.35);
      k.prism(
        [
          [q * 0.1, 6.9],
          [q * 2.2, 7.2],
          [q * 2.2, 8],
          [q * 0.1, 8.1],
        ],
        0.6,
        0.7,
        c,
      );
      k.cyl(q * 0.5, -1.17, -4.6, 0.05, 0.05, 0.02, black);
    }
    k.box(0, -0.2, 6.6, 0.14, 1.7, 0.16, dk, -0.15);
    wheel(0, -1.1, 6.8, 0.26);
    fin(
      [
        [0, 6.6],
        [2.3, 7.9],
        [2.5, 8.7],
        [0, 8],
      ],
      0,
      0.7,
      0.12,
    );
  } else {
    const ap = kd === 'apache';
    R0 = ap ? 6.9 : 6.8;
    hub = [0, ap ? 2.35 : 2.25, -0.1];
    tr = [ap ? -0.4 : 0.36, ap ? 2.5 : 2.35, ap ? 7.15 : 7.2];
    eye = V(0, ap ? 1.35 : 1.2, -2.2);
    gun = V(0, -1.25, ap ? -4.4 : -4.9);
    if (ap) {
      k.loft(
        [
          ring(-5.6, 0.12, 0.12, -0.3),
          ring(-5.3, 0.42, 0.42, -0.3),
          ring(-4.4, 0.6, 0.66, -0.15),
          ring(-2, 0.72, 0.88),
          ring(1.4, 0.74, 0.92, 0.05),
          ring(2.7, 0.5, 0.62, 0.3),
          ring(4, 0.32, 0.4, 0.5),
          ring(7, 0.2, 0.28, 0.7),
          ring(7.5, 0.04, 0.08, 0.7),
        ],
        c,
      );
      k.cyl(0, -0.35, -5.65, 0.36, 0.36, 0.5, black, 0, 0, PI / 2);
      k.cyl(0, 0.12, -5.5, 0.2, 0.2, 0.4, dk, 0, 0, PI / 2);
      for (const q of [-1, 1]) {
        k.loft(
          [
            ring(-4.1, 0.1, 0.12, -0.45, q * 0.72),
            ring(-3.5, 0.3, 0.34, -0.45, q * 0.72),
            ring(0.6, 0.32, 0.36, -0.4, q * 0.72),
            ring(1.5, 0.08, 0.1, -0.3, q * 0.7),
          ],
          dk,
        );
      }
      g.loft(
        [
          ring(-4.5, 0.3, 0.04, 0.42, 0, 0.5),
          ring(-4, 0.44, 0.3, 0.6, 0, 0.5),
          ring(-3.2, 0.5, 0.45, 0.78, 0, 0.5),
          ring(-2.95, 0.5, 0.72, 0.92, 0, 0.5),
          ring(-1.9, 0.52, 0.82, 1.0, 0, 0.5),
          ring(-1, 0.42, 0.5, 1.0, 0, 0.5),
        ],
        '#fff',
      );
      for (const z of [-3.95, -3.05, -1.9])
        k.loft(
          [
            ring(
              z - 0.04,
              z < -3.5 ? 0.46 : 0.535,
              z < -3.5 ? 0.33 : z < -2.5 ? 0.66 : 0.84,
              z < -3.5 ? 0.6 : z < -2.5 ? 0.9 : 1,
              0,
              0.5,
            ),
            ring(
              z + 0.04,
              z < -3.5 ? 0.46 : 0.535,
              z < -3.5 ? 0.34 : z < -2.5 ? 0.7 : 0.84,
              z < -3.5 ? 0.6 : z < -2.5 ? 0.92 : 1,
              0,
              0.5,
            ),
          ],
          c,
        );
    } else {
      k.loft(
        [
          ring(-6, 0.08, 0.08, -0.25),
          ring(-5.6, 0.32, 0.34, -0.25),
          ring(-4.4, 0.46, 0.56, -0.15),
          ring(-2, 0.52, 0.8),
          ring(1.2, 0.56, 0.85, 0.05),
          ring(2.6, 0.4, 0.55, 0.3),
          ring(4, 0.27, 0.36, 0.45),
          ring(7, 0.17, 0.24, 0.62),
          ring(7.6, 0.04, 0.08, 0.8),
        ],
        c,
      );
      k.cyl(0, -0.2, -6.05, 0.2, 0.24, 0.35, black, PI / 2);
      g.loft(
        [
          ring(-5, 0.14, 0.03, 0.25),
          ring(-4.2, 0.36, 0.4, 0.42),
          ring(-2.8, 0.43, 0.66, 0.66),
          ring(-1.6, 0.42, 0.68, 0.8),
          ring(-0.7, 0.3, 0.3, 1),
        ],
        '#fff',
      );
      for (const [z, h, y] of [
        [-3.7, 0.52, 0.5],
        [-2.6, 0.68, 0.68],
        [-1.5, 0.69, 0.81],
      ])
        k.loft([ring(z - 0.035, 0.45, h, y), ring(z + 0.035, 0.45, h, y)], c);
    }
    k.loft(
      [ring(-1.2, 0.3, 0.1, 0.9), ring(-0.6, 0.5, 0.62, 1.1), ring(1.2, 0.5, 0.6, 1.1), ring(2.7, 0.2, 0.2, 0.8)],
      c,
    );
    for (const q of [-1, 1]) {
      if (ap) {
        k.loft(
          [
            ring(-0.5, 0.36, 0.38, 0.95, q * 0.95),
            ring(1.8, 0.4, 0.42, 0.95, q * 0.95),
            ring(2.7, 0.26, 0.3, 0.95, q * 1),
          ],
          dk,
        );
        k.cyl(q * 0.95, 0.95, -0.52, 0.28, 0.28, 0.05, black, PI / 2);
        k.cyl(q * 1, 0.95, 2.72, 0.2, 0.2, 0.06, black, PI / 2);
      } else {
        k.box(q * 0.5, 1.05, -0.3, 0.12, 0.5, 0.5, black);
      }
      const w = ap ? 2.7 : 2.2,
        y = ap ? 0.1 : -0.05;
      k.prism(
        [
          [q * 0.5, -0.75],
          [q * w, -0.45],
          [q * w, 0.4],
          [q * 0.5, 0.75],
        ],
        y,
        y + 0.13,
        c,
      );
      missiles(q * (w - 0.15), y - 0.42, -0.05);
      pod(q * (w - 1), y - 0.42, -0.05, 0.3, 1.7, lt);
      k.box(q * (w - 1), y - 0.1, 0, 0.1, 0.25, 0.7, dk);
      if (ap) {
        k.box(q * 0.95, -1.05, -1.6, 0.16, 1.3, 0.2, dk, 0.25, 0, q * 0.35);
        wheel(q * 1.2, -1.72, -1.8, 0.42);
        k.prism(
          [
            [q * 0.1, 6.6],
            [q * 1.6, 6.7],
            [q * 1.6, 7.4],
            [q * 0.1, 7.5],
          ],
          0.45,
          0.54,
          c,
        );
      } else {
        k.cyl(q * 1.05, -1.87, -1.1, 0.07, 0.07, 5.2, dk, PI / 2);
        k.box(q * 1.05, -1.72, -3.75, 0.13, 0.13, 0.6, dk, 0.55);
        for (const z of [-2.1, 0.1]) k.box(q * 0.75, -1.3, z, 0.1, 1.35, 0.12, dk, 0, 0, q * 0.55);
        k.prism(
          [
            [q * 0.1, 4.9],
            [q * 1.35, 5],
            [q * 1.35, 5.6],
            [q * 0.1, 5.7],
          ],
          0.45,
          0.53,
          c,
        );
      }
    }
    if (!ap) {
      k.cyl(0, 1.05, 2.8, 0.26, 0.3, 0.6, black, PI / 2);
    } else {
      k.box(0, -0.3, 6.2, 0.12, 1.6, 0.14, dk, -0.3);
      wheel(0, -1.85 + 0.02, 6.45, 0.28);
    }
    fin(
      ap
        ? [
            [0, 5.8],
            [2.1, 7],
            [2.3, 7.8],
            [0, 7.5],
          ]
        : [
            [0, 6],
            [2, 7.1],
            [2.1, 7.8],
            [0, 7.6],
          ],
      0,
      0.6,
      0.1,
    );
    k.add(new T.SphereGeometry(0.3, 12, 8), dk, 0, -1, gun.z + 0.9);
    k.box(0, -1.02, gun.z + 0.7, 0.3, 0.26, 1, dk);
    if (ap) k.cyl(0, -1.2, gun.z - 0.3, 0.055, 0.07, 1.9, black, PI / 2);
    else
      for (let i = 0; i < 3; i++)
        k.cyl(cos(i * 2.1) * 0.07, -1.2 + sin(i * 2.1) * 0.07, gun.z - 0.1, 0.035, 0.035, 1.6, black, PI / 2);
  }
  // 回転翼
  const main = new T.Group(),
    b = new Kit(),
    n = s.blades;
  k.cyl(hub[0], hub[1] - 0.45, hub[2], 0.17, 0.26, 0.9, '#3b4142');
  b.cyl(0, 0, 0, 0.34, 0.4, 0.3, '#4a5051');
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * PI) / n,
      m = (R0 + 0.5) / 2;
    b.box(sin(a) * m, 0.04, cos(a) * m, 0.4, 0.055, R0 - 0.5, '#26292a', 0, a);
    b.box(sin(a) * (R0 - 0.15), 0.045, cos(a) * (R0 - 0.15), 0.41, 0.06, 0.3, '#c9a42f', 0, a);
    b.box(sin(a) * 0.5, 0.03, cos(a) * 0.5, 0.2, 0.14, 0.9, '#4a5051', 0, a);
  }
  if (kd === 'apache')
    b.add(new T.SphereGeometry(0.62, 16, 10).scale(1, 0.55, 1), lt, 0, 0.75, 0).cyl(
      0,
      0.35,
      0,
      0.12,
      0.12,
      0.6,
      '#3b4142',
    );
  main.add(b.mesh(skin), new T.Mesh(new T.CircleGeometry(R0, 40).rotateX(-PI / 2), rotorM));
  main.position.set(...hub);
  o.add(main);
  rotors.push([main, 'y', 27]);
  const tail = new T.Group(),
    t = new Kit(),
    q = kd === 'hawk' ? 1.5 : 1.25,
    m = kd === 'cobra' ? 2 : 4;
  for (let i = 0; i < m; i++) {
    const a = (i * 2 * PI) / m;
    t.box(0, (cos(a) * q) / 2, (sin(a) * q) / 2, 0.04, q, 0.2, '#26292a', -a);
  }
  t.cyl(0, 0, 0, 0.13, 0.13, 0.24, '#4a5051', 0, 0, PI / 2);
  tail.add(t.mesh(skin), new T.Mesh(new T.CircleGeometry(q, 24).rotateY(PI / 2), rotorM));
  tail.position.set(...tr);
  if (kd === 'hawk') tail.rotation.z = 0.3;
  o.add(tail);
  rotors.push([tail, 'x', 41]);
  for (const e of [-1, 1])
    k.cyl(e * { hawk: 0.56, apache: 0.35, cobra: 0.3 }[kd], 0.5, 3.7, 0.2, 0.2, 0.03, '#b3202b', 0, 0, PI / 2);
  o.add(k.mesh(skin), g.mesh(glassM));
  return { o, flames: [], rotors, eye, gun, stat: s };
}
// 大型の輸送ヘリ。前後に2つの回転翼がある
export function buildChinook(name) {
  const s = PLANES[name],
    k = new Kit(5),
    g = new Kit(),
    o = new T.Group(),
    c = s.color,
    dk = shade(c, 0.68),
    lt = shade(c, 1.2),
    brown = '#6d5a40',
    black = '#1b1f20',
    rotors = [];
  const ring = (z, a, b, y = 0, x = 0, p = 0.62) =>
    Array.from({ length: 21 }, (_, i) => {
      const t = (i / 20) * 2 * PI,
        u = cos(t),
        v = sin(t);
      return [x + Math.sign(u) * abs(u) ** p * a, y + Math.sign(v) * abs(v) ** p * b, z];
    });
  k.loft(
    [
      ring(-7.7, 0.1, 0.1, -0.6),
      ring(-7.45, 0.62, 0.55, -0.55),
      ring(-6.8, 1.1, 0.98, -0.28),
      ring(-5.9, 1.28, 1.28),
      ring(-3.4, 1.3, 1.3),
    ],
    c,
  );
  k.loft([ring(-3.4, 1.3, 1.3), ring(-0.6, 1.3, 1.3)], brown);
  k.loft([ring(-0.6, 1.3, 1.3), ring(2.6, 1.3, 1.3)], c);
  k.loft([ring(2.6, 1.3, 1.3), ring(4.6, 1.3, 1.3), ring(6.9, 1.22, 0.82, 0.45), ring(7.3, 0.9, 0.5, 0.6)], brown);
  k.box(0, -0.62, 5.95, 2.1, 0.1, 2.9, dk, -0.36);
  g.loft(
    [
      ring(-7.35, 0.6, 0.04, -0.02),
      ring(-6.85, 1.02, 0.42, 0.22),
      ring(-6.1, 1.2, 0.5, 0.55),
      ring(-5.7, 1.05, 0.2, 1.02),
    ],
    '#fff',
  );
  for (const x of [-0.4, 0.4]) k.box(x, 0.45, -6.86, 0.06, 0.06, 1.15, dk, 0.75);
  g.box(0, -0.75, -7.32, 0.9, 0.34, 0.2, '#fff', 0.5);
  k.loft(
    [
      ring(-7, 0.2, 0.1, 1.05),
      ring(-6.3, 0.72, 0.72, 1.35),
      ring(-4.9, 0.78, 0.86, 1.4),
      ring(-3.5, 0.5, 0.4, 1.25),
      ring(-2.6, 0.3, 0.12, 1.2),
    ],
    c,
  );
  k.box(0, 1.33, 0.6, 0.72, 0.22, 6.6, dk);
  k.loft(
    [
      ring(2.6, 0.3, 0.1, 1.2),
      ring(3.9, 0.62, 0.9, 1.6),
      ring(5.2, 0.66, 1.45, 2.2),
      ring(6.6, 0.56, 1.5, 2.35),
      ring(7.5, 0.16, 1.2, 2.3),
    ],
    c,
  );
  for (const q of [-1, 1]) {
    k.loft(
      [
        ring(-4.7, 0.1, 0.1, -0.85, q * 1.35),
        ring(-4, 0.42, 0.5, -0.85, q * 1.4),
        ring(3.4, 0.42, 0.5, -0.85, q * 1.4),
        ring(4.2, 0.1, 0.1, -0.85, q * 1.35),
      ],
      c,
    );
    k.loft(
      [ring(3.5, 0.4, 0.4, 1.6, q * 1.22), ring(5.5, 0.46, 0.46, 1.6, q * 1.22), ring(6.3, 0.34, 0.34, 1.6, q * 1.26)],
      dk,
    );
    k.add(new T.SphereGeometry(0.4, 14, 10), lt, q * 1.22, 1.6, 3.5);
    k.cyl(q * 1.26, 1.6, 6.32, 0.27, 0.27, 0.06, black, PI / 2);
    for (let i = 0; i < 5; i++) g.cyl(q * 1.29, 0.38, -3.6 + i * 1.45, 0.23, 0.23, 0.06, '#fff', 0, 0, PI / 2);
    g.box(q * 1.25, 0.3, -5.95, 0.08, 0.62, 0.78, '#fff');
    k.cyl(q * 1.31, 0.35, 3.55, 0.36, 0.36, 0.05, '#b3202b', 0, 0, PI / 2);
    for (const [z, w] of [
      [-3.6, 0.3],
      [3.4, 0.22],
    ]) {
      k.cyl(q * 1.45, -1.54, z, 0.36, 0.36, w, black, 0, 0, PI / 2);
      k.box(q * 1.35, -1.25, z, 0.14, 0.6, 0.2, dk);
    }
  }
  k.box(1.34, 0.1, -4.6, 0.05, 1.7, 0.95, dk);
  for (const [y, z, d, ph] of [
    [2.55, -5.2, 1, 0],
    [4.05, 6.1, -1, PI / 3],
  ]) {
    const m = new T.Group(),
      b = new Kit();
    k.cyl(0, y - 0.35, z, 0.2, 0.3, 0.75, '#3b4142');
    b.cyl(0, 0, 0, 0.36, 0.42, 0.32, '#4a5051');
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * PI) / 3 + ph;
      b.box(sin(a) * 3.7, 0.04, cos(a) * 3.7, 0.5, 0.06, 6.3, '#26292a', 0, a);
      b.box(sin(a) * 6.7, 0.045, cos(a) * 6.7, 0.51, 0.065, 0.35, '#c9a42f', 0, a);
      b.box(sin(a) * 0.55, 0.03, cos(a) * 0.55, 0.24, 0.16, 1, '#4a5051', 0, a);
    }
    m.add(b.mesh(skin), new T.Mesh(new T.CircleGeometry(6.85, 40).rotateX(-PI / 2), rotorM));
    m.position.set(0, y, z);
    o.add(m);
    rotors.push([m, 'y', 24 * d]);
  }
  o.add(k.mesh(skin), g.mesh(glassM));
  return { o, flames: [], rotors, eye: V(0, 0.75, -6.6), gun: V(1.6, 0.1, -4.6), stat: s };
}
// ロシア軍のヘリ。hind=Mi-24、alli=Ka-52（回転翼が上下に2つあり、尾部の回転翼がない）
export function buildCopter2(name) {
  const s = PLANES[name],
    hi = s.kind === 'hind',
    k = new Kit(5),
    g = new Kit(),
    o = new T.Group(),
    c = s.color,
    a = s.alt,
    dk = shade(c, 0.66),
    lt = shade(c, 1.15),
    black = '#1b1f20',
    rotors = [];
  const ring = (z, rx, ry, y = 0, x = 0, p = 0.75) =>
    Array.from({ length: 21 }, (_, i) => {
      const t = (i / 20) * 2 * PI,
        u = cos(t),
        v = sin(t);
      return [x + Math.sign(u) * abs(u) ** p * rx, y + Math.sign(v) * abs(v) ** p * ry, z];
    });
  const pod = (x, y, z, q, l) => {
      k.cyl(x, y, z, q, q, l, '#5c6650', PI / 2);
      k.cyl(x, y, z - l / 2 - 0.01, q * 0.84, q * 0.84, 0.05, black, PI / 2);
      k.add(new T.ConeGeometry(q, 0.5, 12), '#5c6650', x, y, z + l / 2 + 0.24, PI / 2);
    },
    wheel = (x, y, z, q) => k.cyl(x, y, z, q, q, 0.28, black, 0, 0, PI / 2),
    tubeM = (x, y, z) => {
      for (const e of [-0.17, 0.17]) {
        k.cyl(x + e, y, z, 0.1, 0.1, 2, '#d2d6d4', PI / 2);
        k.cyl(x + e, y, z - 1.02, 0.075, 0.075, 0.04, black, PI / 2);
      }
    };
  let hub: T.Vector3Tuple, tr: T.Vector3Tuple, eye, gun, R0;
  if (hi) {
    hub = [0, 2.35, -0.5];
    R0 = 7.6;
    tr = [-0.42, 2.7, 8.3];
    eye = V(0, 1.05, -4.2);
    gun = V(0.75, -0.5, -3.4);
    k.loft(
      [
        ring(-6.6, 0.1, 0.1, -0.45),
        ring(-6.3, 0.4, 0.4, -0.4),
        ring(-5.4, 0.62, 0.66, -0.25),
        ring(-3.6, 0.84, 0.95, -0.05),
        ring(-2, 1.02, 1.18),
        ring(2, 1.02, 1.18),
        ring(3.6, 0.62, 0.72, 0.4),
        ring(5, 0.38, 0.44, 0.65),
        ring(8, 0.22, 0.3, 0.85),
        ring(8.5, 0.04, 0.08, 0.9),
      ],
      c,
    );
    k.loft([ring(-1.9, 1.03, 1.19), ring(-0.7, 1.03, 1.19)], a);
    k.loft([ring(3.7, 0.61, 0.7, 0.41), ring(5, 0.39, 0.45, 0.65)], a);
    g.loft(
      [
        ring(-6, 0.12, 0.03, 0.05, 0, 1),
        ring(-5.6, 0.4, 0.4, 0.18, 0, 1),
        ring(-5, 0.46, 0.56, 0.3, 0, 1),
        ring(-4.5, 0.2, 0.2, 0.62, 0, 1),
      ],
      '#fff',
    );
    g.loft(
      [
        ring(-4.5, 0.14, 0.05, 0.6, 0, 1),
        ring(-4.1, 0.44, 0.46, 0.72, 0, 1),
        ring(-3.4, 0.5, 0.56, 0.82, 0, 1),
        ring(-2.7, 0.2, 0.16, 1.2, 0, 1),
      ],
      '#fff',
    );
    for (const z of [-5.2, -3.8])
      k.loft(
        [
          ring(z - 0.03, 0.47, z < -5 ? 0.55 : 0.54, z < -5 ? 0.29 : 0.78, 0, 1),
          ring(z + 0.03, 0.48, z < -5 ? 0.56 : 0.55, z < -5 ? 0.3 : 0.79, 0, 1),
        ],
        c,
      );
    k.loft(
      [ring(-3, 0.3, 0.1, 1.2), ring(-2.3, 0.78, 0.5, 1.55), ring(1.2, 0.78, 0.55, 1.55), ring(3, 0.3, 0.24, 1.2)],
      c,
    );
    for (const q of [-1, 1]) {
      k.cyl(q * 0.42, 1.6, -2.42, 0.27, 0.27, 0.2, black, PI / 2);
      k.add(new T.SphereGeometry(0.3, 12, 8), lt, q * 0.42, 1.6, -2.55);
      k.cyl(q * 0.84, 1.5, 1.5, 0.24, 0.24, 0.4, black, 0, 0, PI / 2);
      k.prism(
        [
          [q * 0.9, -1],
          [q * 3.3, -0.35],
          [q * 3.3, 0.55],
          [q * 0.9, 1],
        ],
        -0.08,
        0.08,
        c,
        1,
        0,
        0,
        0,
        0,
        0,
        -q * 0.24,
      )
        .g.at(-1)[0]
        .translate(0, 0.42, 0);
      pod(q * 1.75, -0.42, -0.05, 0.34, 1.9);
      pod(q * 2.5, -0.6, -0.05, 0.34, 1.9);
      k.box(q * 3.25, -0.55, 0.1, 0.1, 1, 1, dk);
      tubeM(q * 3.25, -1.05, -0.1);
      for (let i = 0; i < 4; i++) g.box(q * 1.03, 0.45, -1.4 + i * 0.85, 0.05, 0.4, 0.5, '#fff');
      k.box(q * 1.02, -0.5, -1.5, 0.05, 1.2, 1.1, dk);
      k.box(q * 1.1, -1.35, 1.1, 0.14, 0.7, 0.2, dk, 0, 0, q * 0.4);
      wheel(q * 1.3, -1.6, 1.1, 0.42);
      k.prism(
        [
          [q * 0.1, 6.6],
          [q * 1.9, 7],
          [q * 1.9, 7.8],
          [q * 0.1, 8],
        ],
        0.75,
        0.86,
        c,
      );
      starMark(k, q * 1.06, 0.1, 2.55, 0.42, '#c2242c', [0, 0, PI / 2], 0.05);
    }
    k.box(0, -1.1, -4.3, 0.14, 0.9, 0.16, dk);
    for (const e of [-0.15, 0.15]) wheel(e, -1.62, -4.3, 0.28);
    k.box(0.82, -0.35, -3.6, 0.3, 0.3, 1.4, dk);
    for (const e of [-0.07, 0.07]) k.cyl(0.82 + e, -0.35, -5, 0.045, 0.05, 2, black, PI / 2);
    k.prism(
      [
        [0, 6.8],
        [2.2, 7.9],
        [2.4, 8.7],
        [0, 8.4],
      ],
      -0.11,
      0.11,
      c,
      1,
      0,
      0,
      0,
      0,
      0,
      PI / 2,
    )
      .g.at(-1)[0]
      .translate(0, 0.7, 0);
  } else {
    hub = [0, 2.05, -0.2];
    R0 = 6.8;
    eye = V(-0.3, 0.85, -3.6);
    gun = V(0.95, -0.35, -2.4);
    k.loft(
      [
        ring(-5.9, 0.12, 0.12, -0.3),
        ring(-5.6, 0.5, 0.42, -0.28),
        ring(-4.6, 0.88, 0.74, -0.12),
        ring(-3.2, 1.05, 1.02),
        ring(1, 1, 1.02),
        ring(2.8, 0.62, 0.72, 0.25),
        ring(4.6, 0.36, 0.42, 0.45),
        ring(6.7, 0.24, 0.28, 0.55),
        ring(7, 0.04, 0.05, 0.55),
      ],
      c,
    );
    k.loft([ring(-0.6, 1.01, 1.03), ring(0.6, 1.01, 1.03)], a);
    g.loft(
      [
        ring(-4.9, 0.4, 0.04, 0.32),
        ring(-4.2, 0.82, 0.46, 0.5),
        ring(-3.2, 0.92, 0.62, 0.66),
        ring(-2.3, 0.6, 0.2, 0.98),
      ],
      '#fff',
    );
    k.box(0, 0.98, -3.55, 0.08, 0.12, 2.3, c, 0.28);
    for (const q of [-1, 1]) k.box(q * 0.5, 1.05, -3.3, 0.06, 0.1, 1.4, c, 0.1);
    k.add(new T.SphereGeometry(0.42, 14, 10), lt, 0, -0.55, -5.4);
    k.add(new T.SphereGeometry(0.3, 12, 8), black, 0, -0.6, -5.6);
    k.loft(
      [ring(-1.6, 0.3, 0.1, 0.95), ring(-1, 0.62, 0.45, 1.15), ring(1.3, 0.6, 0.5, 1.15), ring(2.6, 0.2, 0.2, 0.9)],
      c,
    );
    for (const q of [-1, 1]) {
      k.loft(
        [
          ring(-1.9, 0.34, 0.34, 0.85, q * 1.12),
          ring(0.8, 0.38, 0.38, 0.85, q * 1.12),
          ring(1.7, 0.26, 0.26, 0.85, q * 1.16),
        ],
        dk,
      );
      k.cyl(q * 1.12, 0.85, -1.93, 0.27, 0.27, 0.05, black, PI / 2);
      k.cyl(q * 1.16, 0.85, 1.73, 0.2, 0.2, 0.06, black, PI / 2);
      k.prism(
        [
          [q * 0.8, -0.6],
          [q * 3.5, -0.25],
          [q * 3.5, 0.55],
          [q * 0.8, 0.9],
        ],
        -0.1,
        0.05,
        c,
      );
      pod(q * 1.75, -0.55, 0.05, 0.32, 1.9);
      tubeM(q * 2.6, -0.5, 0.05);
      tubeM(q * 2.6, -0.78, 0.05);
      k.box(q * 3.4, -0.35, 0.15, 0.12, 0.5, 1.3, dk);
      k.prism(
        [
          [q * 0.1, 5.4],
          [q * 2, 5.6],
          [q * 2, 6.4],
          [q * 0.1, 6.6],
        ],
        0.5,
        0.6,
        c,
      );
      k.prism(
        [
          [-0.5, 5.3],
          [0.95, 5.9],
          [0.95, 6.8],
          [-0.5, 6.7],
        ],
        -0.06,
        0.06,
        c,
        1,
        0,
        0,
        0,
        0,
        0,
        PI / 2,
      )
        .g.at(-1)[0]
        .translate(q * 2, 0.55, 0);
      k.box(q * 1.1, -1.2, 0.9, 0.14, 0.8, 0.2, dk, 0, 0, q * 0.35);
      wheel(q * 1.3, -1.55, 0.9, 0.42);
      starMark(k, q * 0.55, 0.42, 3.3, 0.36, '#c2242c', [0, 0, PI / 2], 0.09);
    }
    k.box(0, -1.1, -3.9, 0.14, 0.8, 0.16, dk);
    wheel(0, -1.6, -3.9, 0.3);
    k.prism(
      [
        [0, 4.9],
        [1.5, 6.1],
        [1.5, 6.9],
        [0, 6.8],
      ],
      -0.09,
      0.09,
      c,
      1,
      0,
      0,
      0,
      0,
      0,
      PI / 2,
    )
      .g.at(-1)[0]
      .translate(0, 0.7, 0);
    k.box(1.08, -0.35, -1.9, 0.3, 0.34, 1.4, dk);
    k.cyl(1.08, -0.35, -3.4, 0.06, 0.07, 1.9, black, PI / 2);
  }
  const main = (y, n, d, ph = 0) => {
    const m = new T.Group(),
      b = new Kit();
    b.cyl(0, 0, 0, 0.32, 0.38, 0.3, '#4a5051');
    for (let i = 0; i < n; i++) {
      const t = (i * 2 * PI) / n + ph;
      b.box((sin(t) * (R0 + 0.5)) / 2, 0.04, (cos(t) * (R0 + 0.5)) / 2, 0.42, 0.055, R0 - 0.5, '#26292a', 0, t);
      b.box(sin(t) * (R0 - 0.15), 0.045, cos(t) * (R0 - 0.15), 0.43, 0.06, 0.3, '#c9a42f', 0, t);
      b.box(sin(t) * 0.5, 0.03, cos(t) * 0.5, 0.22, 0.15, 0.9, '#4a5051', 0, t);
    }
    m.add(b.mesh(skin), new T.Mesh(new T.CircleGeometry(R0, 40).rotateX(-PI / 2), rotorM));
    m.position.set(0, y, hub[2]);
    o.add(m);
    rotors.push([m, 'y', 26 * d]);
  };
  k.cyl(0, hub[1] + (hi ? -0.4 : 0.3), hub[2], 0.18, 0.27, hi ? 0.9 : 2.2, '#3b4142');
  if (hi) main(hub[1], 5, 1);
  else {
    main(hub[1] - 0.1, 3, 1);
    main(hub[1] + 1.25, 3, -1, 0.5);
  }
  if (hi) {
    const m = new T.Group(),
      t = new Kit();
    for (let i = 0; i < 3; i++) {
      const q = (i * 2 * PI) / 3;
      t.box(0, cos(q) * 0.78, sin(q) * 0.78, 0.04, 1.5, 0.22, '#26292a', -q);
    }
    t.cyl(0, 0, 0, 0.14, 0.14, 0.26, '#4a5051', 0, 0, PI / 2);
    m.add(t.mesh(skin), new T.Mesh(new T.CircleGeometry(1.5, 24).rotateY(PI / 2), rotorM));
    m.position.set(...tr);
    o.add(m);
    rotors.push([m, 'x', 41]);
  }
  o.add(k.mesh(skin), g.mesh(glassM));
  return { o, flames: [], rotors, eye, gun, stat: s };
}

/* ---------- 空母と艦載機 ---------- */
export function buildHeli() {
  const k = new Kit(),
    c = '#d5dadb',
    ring = (z, a, b, y) =>
      Array.from({ length: 13 }, (_, i) => {
        const t = (i / 12) * 2 * PI;
        return [cos(t) * a, y + sin(t) * b, z];
      });
  k.loft(
    [
      ring(-3.6, 0.1, 0.1, 1.1),
      ring(-2.9, 0.75, 0.7, 1.2),
      ring(-1, 0.95, 0.95, 1.35),
      ring(1.4, 0.85, 0.8, 1.45),
      ring(2.6, 0.3, 0.35, 1.7),
      ring(6, 0.14, 0.2, 1.9),
    ],
    c,
  );
  k.box(0, 1.55, -2.8, 1.15, 0.5, 0.7, '#1c2a30');
  k.box(0, 2.5, -0.2, 1.1, 0.5, 2.4, '#8b9498');
  k.cyl(0, 2.9, -0.2, 0.12, 0.12, 0.6, '#30363a');
  for (const a of [0.5, 0.5 + PI / 2]) k.box(0, 3.15, -0.2, 9, 0.05, 0.34, '#30363a', 0, a);
  k.box(0, 2.6, 6, 0.1, 1.6, 0.7, c);
  k.box(0.15, 3, 6, 0.05, 2, 0.2, '#30363a');
  for (const q of [-1, 1]) {
    k.cyl(q * 0.9, 0.3, -1.4, 0.25, 0.25, 0.2, '#222', 0, 0, PI / 2);
    k.cyl(q * 0.9, 0.3, 0.8, 0.25, 0.25, 0.2, '#222', 0, 0, PI / 2);
  }
  return k.mesh(skin);
}
