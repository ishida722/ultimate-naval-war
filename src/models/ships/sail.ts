import * as T from 'three';
import { PI, V, lerp, sin } from '../../core/util';
import { steel, wood } from '../../render/materials';
import { Kit, lines } from '../kit';
import { oldHull } from './liner';

// ヴィクトリー: 3本マストの帆船。左右の舷側に大砲が並ぶ
let sailM = null;
export function buildSail(s) {
  const { L, B } = s,
    o = new T.Group(),
    k = new Kit(),
    wd = new Kit(5),
    ln = [],
    oc = '#c99a45',
    bk = '#1c1c1e',
    H = 6.4,
    pole = '#a9753c';
  const h = oldHull(k, {
    L,
    B,
    H,
    sheer: 1.5,
    bow: 0.2,
    stern: 0.42,
    tum: 0.22,
    rake: 1.4,
    red: '#8a5a34',
    bands: [
      [0, 0.16, bk],
      [0.16, 0.32, oc],
      [0.32, 0.42, bk],
      [0.42, 0.57, oc],
      [0.57, 0.67, bk],
      [0.67, 0.82, oc],
      [0.82, 1, bk],
    ],
  });
  wd.loft(
    h.st.map(t => [h.P(-1, t, 0.86), [0, h.top(t) * 0.875, h.Z(t, 1)], h.P(1, t, 0.86)]),
    '#fff',
  );
  // 3段の砲門と砲身
  for (const q of [-1, 1])
    [0.24, 0.495, 0.745].forEach((v, j) => {
      const n = [15, 14, 13][j];
      for (let i = 0; i < n; i++) {
        const t = 0.16 + (i + 0.5 * (j % 2)) * 0.049,
          p = h.P(q, t, v);
        k.box(p[0] * 1.01, p[1], p[2], 0.16, 0.62, 0.72, '#2a1d14');
        k.box(p[0] * 1.02 + q * 0.32, p[1] + 0.42, p[2], 0.6, 0.07, 0.74, bk, 0, 0, q * 0.25);
        k.cyl(p[0] * 1.02 + q * 0.4, p[1], p[2], 0.1, 0.14, 1.1, '#111', 0, 0, (-q * PI) / 2);
      }
    });
  // 船尾の窓と灯
  for (const [v, n] of [
    [0.45, 7],
    [0.66, 7],
    [0.86, 6],
  ])
    for (let i = 0; i < n; i++) {
      const p = h.P(1, 1, v);
      k.box(((i - (n - 1) / 2) * p[0] * 1.7) / n, p[1], p[2] + 0.12, (p[0] * 1.15) / n, 0.72, 0.1, '#ffe0a0');
    }
  for (const v of [0.36, 0.56, 0.77, 0.98]) {
    const p = h.P(1, 1, v);
    k.box(0, p[1], p[2] + 0.16, p[0] * 1.96, 0.14, 0.26, oc);
  }
  for (const x of [-1, 0, 1]) k.box(x * 1.6, h.top(1) + 0.6, L / 2 + 0.3, 0.4, 0.6, 0.4, '#ffd98a');
  // 船首像と、前に突き出した帆柱
  k.cyl(0, H + 2.9, -L * 0.5 - 4.6, 0.12, 0.32, 12.4, pole, -PI / 2 + 0.42);
  k.add(new T.SphereGeometry(0.75, 12, 8).scale(0.7, 1.3, 0.8), '#e0b43c', 0, H + 0.1, -L * 0.5 - 0.5);
  // マスト、帆桁、帆
  sailM ??= new T.MeshStandardMaterial({
    color: '#efe6cd',
    roughness: 0.95,
    side: T.DoubleSide,
    emissive: '#6b6250',
    emissiveIntensity: 0.25,
  });
  const sl = [],
    six = [];
  const sail = (z, y0, y1, w0, w1) => {
    const b = sl.length / 3,
      n = 8,
      m = 5;
    for (let i = 0; i <= m; i++)
      for (let j = 0; j <= n; j++) {
        const v = i / m,
          u = (j / n) * 2 - 1,
          x = (u * lerp(w0, w1, v)) / 2,
          bl = (1 - u * u * 0.8) * sin(PI * (0.12 + v * 0.8)) * lerp(w0, w1, v) * 0.17;
        sl.push(x, lerp(y0, y1, v) + (i ? 0 : 0.09 * w0 * (1 - u * u)), z - 0.25 - bl);
      }
    for (let i = 0; i < m; i++)
      for (let j = 0; j < n; j++) {
        const a = b + i * (n + 1) + j;
        six.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
      }
  };
  for (const [f, q] of [
    [-0.29, 0.94],
    [0.02, 1.06],
    [0.3, 0.76],
  ]) {
    const z = f * L,
      y = H - 0.4,
      T0 = 27 * q;
    k.cyl(0, y + T0 * 0.26, z, 0.3 * q, 0.42 * q, T0 * 0.52, oc);
    k.cyl(0, y + T0 * 0.72, z - 0.1, 0.13 * q, 0.24 * q, T0 * 0.46, pole);
    k.cyl(0, y + T0 * 0.98, z - 0.12, 0.05, 0.12 * q, T0 * 0.22, pole);
    k.box(0, y + T0 * 0.45, z, 2.6 * q, 0.16, 1.7 * q, bk);
    k.box(0, y + T0 * 0.75, z, 1.4 * q, 0.12, 1 * q, bk);
    const lv = [
      [0.17, 0.43, 15],
      [0.46, 0.7, 12],
      [0.72, 0.88, 8.6],
      [0.895, 1.0, 6],
    ];
    lv.forEach(([a, b, w], i) => {
      const wn = (lv[i + 1]?.[2] ?? 5) * q;
      k.cyl(0, y + T0 * b, z - 0.4, 0.1 * q, 0.1 * q, w * q * 1.02, bk, 0, 0, PI / 2);
      if (!(f > 0.2 && !i)) sail(z - 0.4, y + T0 * a, y + T0 * b - 0.1, w * q * 1.04, w * q * 0.92);
    });
    for (const e of [-1, 1])
      for (const d of [0.4, 1.3, 2.2, 3.1]) {
        ln.push(
          e * 0.2,
          y + T0 * 0.45,
          z + 0.2,
          e * B * 0.46,
          y + 0.7,
          z + d,
          e * 0.15,
          y + T0 * 0.76,
          z + 0.2,
          e * 1.2 * q,
          y + T0 * 0.45,
          z + d * 0.25,
        );
      }
    ln.push(0, y + T0 * 0.98, z, 0, y + T0 * 0.3, z - L * 0.24);
  }
  {
    const b = sl.length / 3,
      z = 0.31 * L;
    sl.push(0, H + 2, z, 0, H + 10.5, z, 0, H + 12.5, z + 7.5, 0, H + 2.4, z + 9.4);
    six.push(b, b + 1, b + 2, b, b + 2, b + 3);
    k.cyl(0, H + 2.1, z + 4.7, 0.12, 0.16, 9.6, pole, PI / 2 + 0.04);
    k.cyl(0, H + 11.5, z + 3.7, 0.09, 0.12, 8, pole, PI / 2 - 0.26);
  }
  for (const [a, b] of [
    [24, -10],
    [19, -7.2],
    [14, -4.2],
  ]) {
    const i = sl.length / 3,
      z = -0.29 * L;
    sl.push(0, H + a - 3, z - 1.6, 0, H + 4.5 + -b * 0.28, -L * 0.5 + b, 0, H + 4, z - 3.2 + b * 0.25);
    six.push(i, i + 1, i + 2);
    ln.push(0, H + a - 1, z - 1, 0, H + 4.4 + -b * 0.28, -L * 0.5 + b - 0.4);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(sl, 3));
  g.setIndex(six);
  g.computeVertexNormals();
  const sm = new T.Mesh(g, sailM);
  sm.castShadow = true;
  k.box(0, h.top(0.9) * 0.93, L * 0.4, B * 0.62, 0.9, L * 0.12, '#6d4a2a');
  k.box(0, H + 0.1, -L * 0.12, 1.7, 0.7, 4.4, '#c9c6b6');
  o.add(k.mesh(steel), wd.mesh(wood), lines(ln), sm);
  o.children[2].castShadow = false;
  return { o, turrets: [], L, B, eye: V(0, H + 3.4, L * 0.36), stat: s };
}
