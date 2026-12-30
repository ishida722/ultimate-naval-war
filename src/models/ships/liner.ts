import * as T from 'three';
import { PI, V, lerp, max, min, sin, smooth } from '../../core/util';
import { steel, wood } from '../../render/materials';
import { Kit, lines, oval } from '../kit';

// 帆船と客船の船体。bands=[下端, 上端, 色]。高さは水面を0、甲板を1とする
export function oldHull(k, { L, B, H, sheer, bow, stern, tum = 0, rake = 2, bands, red }) {
  const beam = t =>
      (B / 2) * (t < bow ? max(0.02, sin(((t / bow) * PI) / 2) ** 0.75) : 1 - stern * ((t - bow) / (1 - bow)) ** 3),
    top = t => H + sheer * (max(0, 1 - t / 0.4) ** 2 + max(0, (t - 0.6) / 0.4) ** 2),
    Z = (t, v) =>
      -L / 2 + t * L + (1 - v) * rake * max(0, 1 - t / 0.12) - (1 - v) * rake * 0.6 * max(0, (t - 0.9) / 0.1),
    st = Array.from({ length: 45 }, (_, i) => (i / 44) ** 1.1),
    X = (t, v) => {
      const f = lerp(0.5, 1, smooth(0, 0.28, t)) * lerp(1, 0.75, smooth(0.86, 1, t));
      return beam(t) * lerp(f, 1, min(1, v * 1.5)) * (1 - tum * max(0, v - 0.35));
    },
    P = (q, t, v, out = 1) => [q * X(t, v) * out, lerp(0.1, top(t), v), Z(t, v)];
  for (const q of [-1, 1]) {
    for (const [a, b, c, out] of bands)
      k.loft(
        st.map(t => [P(q, t, b, out), P(q, t, (a + b) / 2, out), P(q, t, a, out)]),
        c,
      );
    k.loft(
      st.map(t => [P(q, t, 0), [q * X(t, 0) * 0.9, -1.2, Z(t, -0.1)], [0, -2.8, Z(t, -0.2)]]),
      red,
    );
  }
  const tr = bands.at(-1)[2];
  k.loft(
    [0, 0.25, 0.5, 0.75, 1].map(v => [P(-1, 1, v), P(1, 1, v)]),
    bands.find(b => b[1] > 0.4)?.[2] || tr,
  );
  return { beam, top, Z, X, P, st };
}
// タイタニック: 4本の煙突を持つ客船。武器はない
export function buildLiner(s) {
  const { L, B } = s,
    o = new T.Group(),
    k = new Kit(),
    wd = new Kit(5),
    ln = [],
    w = '#f1eee4',
    bk = '#17191c',
    buff = '#d59a4c',
    brown = '#7a5a3c',
    H = 4.5;
  const h = oldHull(k, {
    L,
    B,
    H,
    sheer: 0.75,
    bow: 0.3,
    stern: 0.62,
    rake: 0.9,
    red: '#7a2a22',
    bands: [
      [0, 0.8, bk],
      [0.8, 0.83, '#d9b04a', 1.004],
      [0.83, 1, w],
    ],
  });
  wd.loft(
    h.st.map(t => [h.P(-1, t, 0.965), [0, h.top(t) * 0.975, h.Z(t, 1)], h.P(1, t, 0.965)]),
    '#fff',
  );
  // 明かりのついた丸窓の列
  const lit = '#ffe7ae';
  for (const q of [-1, 1])
    for (const [v, n] of [
      [0.42, 46],
      [0.56, 50],
      [0.7, 50],
    ])
      for (let i = 0; i < n; i++) {
        const t = 0.07 + (i / n) * 0.86,
          p = h.P(q, t, v);
        k.box(p[0] * 1.004, p[1], p[2], 0.07, 0.13, 0.13, (i * 7 + n) % 5 ? lit : '#5b6468');
      }
  // 白い上部構造を3段で重ねる
  let y = H - 0.02;
  for (const [z0, z1, u, c] of [
    [-0.235, 0.33, 0.97, 1],
    [-0.225, 0.3, 0.93, 1],
    [-0.215, 0.27, 0.9, 1],
  ]) {
    const d = (z1 - z0) * L,
      z = ((z0 + z1) / 2) * L,
      x = B * u;
    k.prism(oval(x, d, 22, 0.35), y, y + 1.12, w, 1, 0, z);
    k.prism(oval(x * 1.02, d * 1.004, 22, 0.35), y + 1.08, y + 1.2, brown, 1, 0, z);
    for (const q of [-1, 1])
      for (let i = 0, n = (d / 0.72) | 0; i < n; i++)
        k.box(
          q * x * 0.5,
          y + 0.62,
          z - d * 0.46 + (i * d * 0.92) / n,
          0.06,
          0.34,
          0.4,
          (i * 5 + 7) % 9 ? lit : '#4a5458',
        );
    y += 1.12;
  }
  for (let i = 0; i < 9; i++) k.box((i - 4) * 0.55, y - 0.5, -0.216 * L - 0.0, 0.36, 0.32, 0.1, lit);
  const bd = y + 0.05; // 操舵室、煙突の根元の部屋、救命ボート
  k.prism(oval(B * 0.62, 2.4, 14, 0.5), bd, bd + 1.1, w, 1, 0, -0.195 * L);
  k.box(0, bd + 0.7, -0.195 * L - 1.2, B * 0.5, 0.36, 0.1, '#39464d');
  k.box(0, bd + 1.15, -0.195 * L, B * 0.95, 0.12, 1.7, brown);
  const F = [-0.142, -0.04, 0.062, 0.164];
  for (const f of F) {
    k.box(0, bd + 0.5, f * L, B * 0.5, 1, 5, w);
    k.box(0, bd + 1.05, f * L, B * 0.54, 0.1, 5.3, brown);
  }
  k.box(0, bd + 0.35, 0.0 * L + 0.7, B * 0.4, 0.7, 2, w);
  k.prism(oval(2.2, 2.2), bd + 0.1, bd + 0.8, '#cfe3e6', 0.6, 0, -0.09 * L);
  for (const q of [-1, 1])
    for (let i = 0; i < 10; i++) {
      const z = (i < 4 ? -0.168 + i * 0.036 : 0.07 + (i - 4) * 0.032) * L;
      k.loft(
        [
          [-1, 0.15],
          [-0.7, 0.75],
          [0, 1],
          [0.7, 0.75],
          [1, 0.15],
        ].map(([d, m]) =>
          [
            [-m * 0.36, 0.42, 0],
            [-m * 0.24, 0.05, 0],
            [0, -0.06, 0],
            [m * 0.24, 0.05, 0],
            [m * 0.36, 0.42, 0],
          ].map(p => [p[0] + q * B * 0.425, p[1] + bd + 0.42, d * 0.98 + z]),
        ),
        w,
      );
      k.box(q * B * 0.425, bd + 0.85, z, 0.6, 0.06, 1.8, '#c9b995');
      for (const e of [-0.8, 0.8]) k.cyl(q * B * 0.37, bd + 0.6, z + e, 0.04, 0.05, 1.1, w, 0, 0, -q * 0.25);
    }
  // 煙突
  const til = 0.13;
  F.forEach((f, i) => {
    const R = (yy, m) => {
      const p = oval(1.75 * m, 2.45 * m, 20, 1);
      return p.concat([p[0]]).map(([u, v]) => [u, yy, v + f * L + (yy - bd) * til]);
    };
    k.loft([R(bd + 0.9, 1.03), R(bd + 5.4, 1)], buff);
    k.loft([R(bd + 5.4, 1.002), R(bd + 6.9, 1.005), R(bd + 6.9, 0.86), R(bd + 5.8, 0.82)], bk);
    k.prism(oval(1.5, 2.1, 16, 1), bd + 6.2, bd + 6.3, '#0b0d0e', 1, 0, f * L + 6 * til);
    for (const yy of [2.4, 3.9]) k.loft([R(bd + yy, 1.02), R(bd + yy + 0.08, 1.02)], '#b98440');
    for (const q of [-1, 1]) {
      k.cyl(q * 0.55, bd + 4, f * L - 1.2 + 4 * til, 0.05, 0.05, 6, '#c8a05a', til);
      for (const e of [-3.2, 3.2]) ln.push(q * 0.8, bd + 6.2, f * L + 6 * til, q * B * 0.42, bd + 0.2, f * L + e);
    }
  });
  // マストと張り線
  for (const [f, m] of [
    [-0.355, 1],
    [0.365, 1],
  ]) {
    k.cyl(0, H + 7.2, f * L, 0.09, 0.2, 14.6, '#a97c48', 0.1);
    if (f < 0) {
      k.cyl(0, H + 5, f * L + 0.02 * L * 0 - 0.0, 0.42, 0.36, 0.7, w);
    }
    for (const q of [-1, 1])
      for (const e of [-1.4, 0, 1.4]) ln.push(0, H + 11.5, f * L + 1.1, q * B * 0.4, H + 0.4, f * L + e);
  }
  ln.push(
    0,
    H + 14,
    -0.355 * L + 1.4,
    0,
    H + 14,
    0.365 * L + 1.4,
    0.5,
    H + 13.6,
    -0.355 * L + 1.4,
    0.5,
    H + 13.6,
    0.365 * L + 1.4,
    0,
    H + 13.5,
    -0.355 * L + 1.4,
    0,
    h.top(0) + 0.5,
    -L * 0.49,
    0,
    H + 13.5,
    0.365 * L + 1.4,
    0,
    h.top(1) + 0.5,
    L * 0.49,
  );
  // 前後の甲板: 船首楼、荷役用のクレーン、船尾の建物
  for (const f of [-0.3, -0.27, 0.35, 0.385]) k.box(0, H + 0.25, f * L, 1.7, 0.5, 1.4, brown);
  for (const q of [-1, 1])
    for (const f of [-0.255, 0.345, 0.4]) {
      k.cyl(q * 1.9, H + 0.7, f * L, 0.16, 0.2, 1.2, w);
      k.cyl(q * 1.9, H + 1.7, f * L - 0.6, 0.05, 0.07, 2.2, w, 0.7);
    }
  k.prism(oval(B * 0.7, 5.4, 14, 0.5), H, H + 1.1, w, 1, 0, 0.43 * L);
  k.prism(oval(B * 0.74, 5.7, 14, 0.5), H + 1.06, H + 1.16, brown, 1, 0, 0.43 * L);
  for (const q of [-1, 1]) {
    k.box(q * h.X(0.05, 0.7) * 1.05, 3.2, -L * 0.44, 0.2, 0.8, 0.7, '#30363a');
    for (let i = 0; i < 44; i++) {
      const a = 0.0 + i / 44,
        b = (i + 1) / 44,
        A = h.P(q, a, 1),
        C = h.P(q, b, 1);
      if (a > 0.27 && a < 0.82) continue;
      for (const e of [0.3, 0.55]) ln.push(A[0] * 0.98, A[1] + e, A[2], C[0] * 0.98, C[1] + e, C[2]);
    }
  }
  k.cyl(0, h.top(1) + 1, L * 0.492, 0.04, 0.05, 2.4, '#a97c48', 0.25);
  o.add(k.mesh(steel), wd.mesh(wood), lines(ln));
  o.children[2].castShadow = false;
  return { o, turrets: [], L, B, funnel: V(0, bd + 7.4, F[0] * L + 0.9), eye: V(0, bd + 2, -0.23 * L), stat: s };
}
