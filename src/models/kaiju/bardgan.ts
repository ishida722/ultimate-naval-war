import * as T from 'three';
import { PI, abs, cos, sin } from '../../core/util';
import { Kit } from '../kit';
import { hideTex, tube } from './parts';

// 岩の怪獣（オリジナル）。原点は足元。赤茶色の岩の装甲、4本の腕、額の1本角、背中の琥珀色の結晶が特徴
const rockM = new T.MeshStandardMaterial({
  map: hideTex,
  bumpMap: hideTex,
  bumpScale: 2.4,
  vertexColors: true,
  roughness: 0.93,
  metalness: 0.02,
  flatShading: true,
  side: T.DoubleSide,
});
const rk = (K, x, y, z, a, b, c, col, ry = 0, rz = 0, rx = 0) => {
  const g = new T.DodecahedronGeometry(1, 0);
  g.rotateY(x * 1.7 + y);
  g.rotateX(z + y * 0.6);
  g.scale(a, b, c);
  return K.add(g, col, x, y, z, rx, ry, rz);
};
export function buildIwa() {
  const o = new T.Group(),
    bd = new T.Group(),
    k = new Kit(9),
    core = '#4a2f27',
    a1 = '#9a5238',
    a2 = '#844430',
    a3 = '#b0684a',
    pale = '#c79a72',
    cr = new Kit(),
    cm = new T.MeshStandardMaterial({
      color: 0x4a2a05,
      emissive: new T.Color(1, 0.36, 0.015),
      emissiveIntensity: 1.2,
      roughness: 0.2,
      flatShading: true,
    }),
    pick = i => [a1, a2, a3, a1, a2][abs(i) % 5];
  o.add(bd);
  bd.position.y = 22;
  // 胴体の芯と、重なった岩の板。座標は腰（高さ22）が原点
  const sec = [
    [-3, 0, 8, 7],
    [3, 0, 9, 7.6],
    [9, -1, 11, 8.6],
    [15, -2, 13.4, 9.6],
    [21, -3, 14.6, 10],
    [26, -3.4, 11, 8.4],
    [30, -4, 6, 6],
  ];
  k.loft(
    sec.map(([y, z, a, b]) =>
      Array.from({ length: 21 }, (_, i) => {
        const t = (i / 20) * 2 * PI;
        return [cos(t) * a, y, z + sin(t) * b];
      }),
    ),
    core,
  );
  for (let j = 0; j < 6; j++) {
    const [y, z, a, b] = sec[j],
      n = [6, 7, 8, 9, 9, 8][j];
    for (let i = 0; i < n; i++) {
      const t = ((i + (j % 2) * 0.5) / n) * 2 * PI,
        f = sin(t) < -0.5;
      rk(
        k,
        cos(t) * a * 0.93,
        y + 1,
        z + sin(t) * b * 0.93,
        3.7 + ((i * j) % 3) * 0.5,
        3.6 + ((i + j) % 2) * 0.8,
        2.7,
        f ? (j < 4 ? pale : a3) : pick(i * 2 + j),
        -t + PI / 2,
      );
    }
  }
  for (const q of [-1, 1]) {
    rk(k, q * 15, 25, -2, 7.6, 5.6, 6.8, a3, 0, -q * 0.35);
    rk(k, q * 17.5, 28.5, -1.5, 4.6, 4, 4.8, a1, 0.6);
    rk(k, q * 11.5, 28, 2.5, 4.4, 4.6, 4.4, a2);
    rk(k, q * 7, 20.5, -11.4, 5.4, 4.6, 3, a1, q * 0.4);
    rk(k, q * 5.5, 13.5, -10, 4, 3.6, 2.6, pale, q * 0.3);
    rk(k, q * 12, 8, -2, 4.4, 4, 5, a2);
  }
  // 背中の結晶
  for (let i = 0; i < 11; i++) {
    const u = i / 10,
      x = [0, -6, 6, 0, -9, 9, -3.5, 4, 0, -6, 6][i],
      y = [27, 25, 24, 19, 18, 17, 13, 11, 7, 5, 4][i],
      h = [17, 13, 14, 15, 10, 11, 12, 10, 9, 6, 7][i],
      g = new T.ConeGeometry(h * 0.17, h, 5);
    g.translate(0, h * 0.36, 0);
    cr.add(g, '#fff', x, y, 6.8 - abs(x) * 0.12, 0.95 - u * 0.1, 0, -x * 0.055);
    const e = new T.ConeGeometry(h * 0.1, h * 0.55, 5);
    e.translate(0, h * 0.2, 0);
    cr.add(e, '#fff', x + 2.4, y - 1.5, 7, 1.05, 0.2, -x * 0.05 - 0.3);
  }
  for (const q of [-1, 1])
    for (let i = 0; i < 3; i++)
      cr.add(
        new T.ConeGeometry(1.1, 6.5 - i, 5),
        '#fff',
        q * (15 + i * 2.4),
        31.5 - i * 1.2,
        -1 + i,
        0.15,
        0,
        -q * (0.25 + i * 0.25),
      );
  bd.add(k.mesh(rockM), cr.mesh(cm));
  // 頭。肩の間の低い位置から前に出る
  const head = new T.Group(),
    h = new Kit(7),
    hc = new Kit(),
    eye = new Kit();
  rk(h, 0, 0, -1, 6.2, 5.2, 6.4, a1);
  rk(h, 0, 2.9, -3, 5.4, 2.6, 5, a3);
  rk(h, 0, -0.6, -6.2, 4.6, 2.9, 4, a2);
  for (const q of [-1, 1]) {
    rk(h, q * 3.4, 2.2, -6.5, 2.7, 1.3, 2.2, a2, 0, -q * 0.35);
    rk(h, q * 5.6, -0.6, -1.5, 2.4, 3.6, 3.4, a2);
    h.add(new T.ConeGeometry(1.3, 5.5, 5), pale, q * 6.6, 2.4, 0.5, 0.5, 0, -q * 1);
    eye.add(new T.SphereGeometry(0.85, 10, 8).scale(1.3, 0.7, 0.8), '#fff', q * 2.6, 0.95, -8.3, 0, q * 0.3, -q * 0.25);
    rk(h, q * 2.6, -2.5, -9, 0.7, 1.3, 0.7, '#e2cfae');
  }
  {
    const p = [
      [0, 3.6, -5.6, 2.5],
      [0, 7, -8.2, 2.1],
      [0, 11, -10.6, 1.55],
      [0, 15.2, -11.6, 0.9],
      [0, 19.4, -11.2, 0.05],
    ];
    tube(h, p, pale, 7);
    for (let i = 0; i < 3; i++)
      rk(h, 0, 4.6 + i * 2.6, -6.8 - i * 1.7, 2.7 - i * 0.4, 0.6, 2.5 - i * 0.4, a2, 0, 0, -0.5);
  }
  const jaw = new T.Group(),
    j = new Kit(7);
  rk(j, 0, -0.6, -4, 4.3, 1.9, 4.6, a2);
  for (const q of [-1, 1]) {
    j.add(new T.ConeGeometry(0.8, 3.2, 5), '#e2cfae', q * 2.8, 1.6, -7);
    j.add(new T.ConeGeometry(0.5, 1.7, 5), '#e2cfae', q * 1.1, 1, -8);
  }
  jaw.add(j.mesh(rockM));
  jaw.position.set(0, -3.2, -1.5);
  const mouth = new T.Mesh(
    new T.SphereGeometry(1.6, 8, 6),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  head.add(h.mesh(rockM), eye.mesh(new T.MeshBasicMaterial({ color: new T.Color(5, 2.6, 0.3) })), jaw, mouth);
  head.position.set(0, 29.5, -9.5);
  head.scale.setScalar(1.22);
  bd.add(head);
  // 腕4本。上の2本は太く、下の2本は細い
  const arms = [
    [-1, 1],
    [1, 1],
    [-1, 0],
    [1, 0],
  ].map(([q, big]) => {
    const g = new T.Group(),
      a = new Kit(8),
      e = big ? 1 : 0.62;
    tube(
      a,
      [
        [0, 0, 0, 3.6 * e],
        [q * 3 * e, -8 * e, 0, 3.4 * e],
        [q * 3.6 * e, -15 * e, -2.5 * e, 3 * e],
        [q * 2.6 * e, -24 * e, -6 * e, 3.4 * e],
      ],
      core,
      10,
    );
    for (const [x, y, z, u, v, w, c] of [
      [1.2, -3, 0, 5, 5.4, 5, a3],
      [3.4, -8.5, 0, 4.6, 4.4, 4.6, a1],
      [3.9, -13.5, -1.8, 3.9, 3.4, 4, a2],
      [3.6, -18.5, -4, 5, 5, 5, a1],
      [5.8, -20, -3, 2.6, 4.2, 3.2, a3],
      [2.6, -26, -7, 5.4, 4.2, 5.4, a2],
    ] as [number, number, number, number, number, number, string][])
      rk(a, q * x * e, y * e, z * e, u * e, v * e, w * e, c);
    for (let i = 0; i < 4; i++)
      rk(a, (q * 2.6 + (i - 1.5) * 2.4) * e, -27.4 * e, -11.4 * e, 1.5 * e, 1.7 * e, 1.8 * e, i % 2 ? pale : a3);
    if (big)
      for (let i = 0; i < 3; i++) {
        const c = new T.ConeGeometry(0.9, 5 - i, 5);
        a.add(c, pale, q * (7.4 - i * 0.3), -15 - i * 2.6, -3 - i * 0.6, 0, 0, -q * 1.2);
      }
    g.add(a.mesh(rockM));
    if (big) g.position.set(q * 16.5, 24, -2.5);
    else g.position.set(q * 11.5, 10.5, -4.5);
    bd.add(g);
    return g;
  });
  const legs = [-1, 1].map(q => {
    const g = new T.Group(),
      a = new Kit(8);
    tube(
      a,
      [
        [0, 2, 0, 5],
        [q * 0.8, -8, -1, 4.6],
        [q * 1, -20, 0, 4.4],
      ],
      core,
      10,
    );
    for (const [x, y, z, u, v, w, c] of [
      [0.4, -1, 0, 6.4, 6, 6.6, a1],
      [1.2, -7, -2, 5.8, 4.6, 5.4, a3],
      [1, -12.5, 0.4, 5, 4.6, 5.2, a2],
      [1, -17, -0.4, 5.8, 4.4, 6, a1],
      [1, -20.6, -2.4, 6.4, 2.4, 7.4, a2],
    ] as [number, number, number, number, number, number, string][])
      rk(a, q * x, y, z, u, v, w, c);
    for (let i = -1; i <= 1; i++) rk(a, q + i * 3.2, -20.8, -9, 1.6, 1.4, 2, pale);
    g.add(a.mesh(rockM));
    g.position.set(q * 7.6, 22, 0);
    o.add(g);
    return g;
  });
  // 投げる岩と、地面をたたいたときの輪
  const held = new T.Group(),
    hk = new Kit(8);
  rk(hk, 0, 0, 0, 6.6, 5.8, 6.2, '#7d6a5c');
  rk(hk, 3, 1.5, -1, 4.4, 4, 4.2, '#8f7a69');
  rk(hk, -2.6, -1.6, 2, 4.2, 3.6, 4.4, '#6c5b4f');
  const hm = hk.mesh(rockM);
  held.add(hm);
  held.visible = false;
  bd.add(held);
  const beam = new T.Mesh(
      new T.TorusGeometry(1, 0.028, 6, 72).rotateX(PI / 2).scale(1, 5, 1),
      new T.MeshBasicMaterial({
        color: new T.Color(2.4, 1.7, 0.9),
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        fog: false,
      }),
    ),
    c0 = new T.Object3D();
  beam.visible = false;
  return { o, bd, head, jaw, mouth, arms, legs, held, rock: hm, tail: [], beam, core: c0, cm, iwa: true };
}
