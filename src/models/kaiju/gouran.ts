import * as T from 'three';
import { PI, abs, cos, lerp, min, sin } from '../../core/util';
import { Kit, shade } from '../kit';
import { hide, tube } from './parts';
import { vn } from '../../world/terrain';

// 深海怪獣ゴウラン（オリジナル）。原点は海面の高さ。4つの目、前に曲がる大きな角、背中の光る結晶が特徴
export function buildKaiju() {
  const o = new T.Group(),
    k = new Kit(11),
    c = '#3d5358',
    dk = '#26363b',
    belly = '#8f8a6c',
    bone = '#d8cfb2',
    cr = new Kit(),
    cm = new T.MeshStandardMaterial({
      color: 0x3a1030,
      emissive: new T.Color(1, 0.12, 0.5),
      emissiveIntensity: 1.2,
      roughness: 0.25,
      flatShading: true,
    });
  const S = [
      [-22, 5, 10, 9],
      [-10, 5, 12.5, 11.5],
      [0, 4, 13.4, 12.6],
      [10, 2, 12.8, 12.2],
      [20, -0.5, 12.2, 11],
      [29, -2.5, 12.6, 10.4],
      [36, -3.5, 10.6, 8.8],
      [42, -5.5, 8.6, 7.8],
      [48, -8, 7.2, 6.8],
      [52, -9.5, 6, 5.6],
    ],
    M = 28;
  const body = (t, a) => {
    const i = min(S.length - 2, Math.floor(t)),
      f = t - i,
      q = S[i].map((v, j) => lerp(v, S[i + 1][j], f * f * (3 - 2 * f))),
      n = 1 + (vn(a * 2.2 + 9, t * 3.2) - 0.5) * 0.16;
    return [cos(a) * q[2] * n, q[0], q[1] + sin(a) * q[3] * n];
  };
  k.loft(
    Array.from({ length: 46 }, (_, i) =>
      Array.from({ length: M + 1 }, (_, j) => body((i / 45) * 9, j === M ? 0 : (j / M) * 2 * PI)),
    ),
    c,
  );
  for (let i = 0; i < 17; i++) {
    const t0 = 1.6 + i * 0.38,
      row = (t, e) =>
        Array.from({ length: 9 }, (_, j) => {
          const a = -PI / 2 + (j / 8 - 0.5) * 1.25 * (1 - i * 0.02),
            p = body(t, a),
            q = body(t, -PI / 2);
          const g = 1.02 + e;
          return [p[0] * g, p[1], (p[2] - S[3][1]) * g + S[3][1]];
        });
    k.loft([row(t0, 0), row(t0 + 0.08, 0.05), row(t0 + 0.3, 0.045), row(t0 + 0.38, 0)], i % 2 ? belly : '#7f7b60');
  }
  const spike = (K, x, y, z, h, w, rx, rz) => {
    K.add(new T.ConeGeometry(w, h, 5).scale(0.5, 1, 1.15), '#fff', x, y, z, rx, 0, rz);
  };
  for (let i = 0; i < 13; i++) {
    const t = 0.9 + i * 0.62,
      p = body(t, PI / 2),
      h = [5, 7, 9, 11, 13, 14.5, 15, 14, 12, 9.5, 7, 5.5, 4][i];
    spike(cr, 0, p[1] + h * 0.24, p[2] + h * 0.36, h * 1.15, h * 0.3, 0.95, 0);
    if (i < 11)
      for (const q of [-1, 1]) {
        const u = body(t + 0.3, PI / 2 - q * 0.55);
        spike(cr, u[0] * 1.02, u[1] + h * 0.12, u[2] + h * 0.2, h * 0.7, h * 0.19, 0.95, -q * 0.45);
      }
  }
  // 太もも
  for (const q of [-1, 1]) k.add(new T.SphereGeometry(1, 18, 14).scale(8.6, 13, 10.5), c, q * 9.5, -7, 2);
  o.add(k.mesh(hide), cr.mesh(cm));
  // 頭
  const head = new T.Group(),
    h = new Kit(9),
    hc = new Kit(),
    eye = new Kit(),
    ring = (z, a, b, y, p = 0.85) =>
      Array.from({ length: 19 }, (_, i) => {
        const t = (i / 18) * 2 * PI,
          u = cos(t),
          v = sin(t);
        return [Math.sign(u) * abs(u) ** p * a, y + Math.sign(v) * abs(v) ** p * b, z];
      });
  h.loft(
    [
      ring(5, 4.4, 4.4, -1.5),
      ring(2, 6, 5.2, 0),
      ring(-2, 6.6, 5.2, 1),
      ring(-5, 6.1, 4.3, 1.1),
      ring(-8, 5.2, 3.2, 0.5),
      ring(-11, 4.5, 2.6, 0.2),
      ring(-13.2, 3.3, 2, 0),
      ring(-14.2, 0.8, 0.7, -0.2),
    ],
    c,
  );
  for (const q of [-1, 1]) {
    for (const [z, x, y, w] of [
      [-7.7, 4.2, 2.35, 0.66],
      [-5, 5.3, 2.9, 0.48],
    ]) {
      eye.add(new T.SphereGeometry(w, 12, 10), '#fff', q * x, y, z);
      h.box(q * (x + 0.05), y + w * 0.95, z - 0.1, 2.5, 0.9, w * 4.2, dk, 0.22, 0, q * 0.5);
    }
    tube(
      h,
      [
        [q * 4.6, 3, 0.5, 1.5],
        [q * 7.4, 5, 3, 1.25],
        [q * 9.4, 8.4, 5.4, 0.85],
        [q * 9.8, 12, 6.2, 0.1],
      ],
      bone,
      9,
    );
    tube(
      h,
      [
        [q * 5.4, -0.6, -1, 1.1],
        [q * 8, -0.6, 1.4, 0.8],
        [q * 9.6, 0.6, 4, 0.08],
      ],
      bone,
      8,
    );
    h.cyl(q * 1.3, 1.3, -13.3, 0.35, 0.35, 0.5, '#141b1d', PI / 2);
    for (let i = 0; i < 8; i++) {
      const z = -13.2 + i * 1.3,
        x = lerp(2.5, 5, (i / 7) ** 0.7);
      h.add(new T.ConeGeometry(0.36, i % 3 ? 1.5 : 2.3, 6), bone, q * x, -1.9, z, PI);
    }
  }
  tube(
    h,
    [
      [0, 4.6, -4, 2],
      [0, 8.4, -5.4, 1.7],
      [0, 12, -8.4, 1.15],
      [0, 14.4, -12.6, 0.55],
      [0, 15.2, -15.5, 0.06],
    ],
    bone,
    11,
  );
  const jaw = new T.Group(),
    j = new Kit(9);
  j.loft(
    [
      ring(2, 4.9, 1.9, -0.6),
      ring(-3, 5.2, 2, -0.9),
      ring(-8, 4.4, 1.7, -0.6),
      ring(-11.4, 3, 1.3, -0.2),
      ring(-12.6, 0.5, 0.4, 0.1),
    ],
    shade(c, 0.88),
  );
  for (const q of [-1, 1])
    for (let i = 0; i < 7; i++)
      j.add(new T.ConeGeometry(0.32, 1.5, 6), bone, q * lerp(1.9, 4.3, (i / 6) ** 0.7), 1.1, -10.9 + i * 1.4);
  j.box(0, 0.45, -5.5, 3.6, 0.5, 9, '#7b2f3a');
  jaw.add(j.mesh(hide));
  jaw.position.set(0, -2.6, -1);
  const mouth = new T.Mesh(
    new T.SphereGeometry(2.6, 12, 10),
    new T.MeshBasicMaterial({
      color: new T.Color(5, 0.8, 3.4),
      transparent: true,
      opacity: 0,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  mouth.position.set(0, -2.2, -9);
  for (let i = 0; i < 3; i++) spike(hc, 0, 4.4 - i * 1.2, 3 + i * 2.2, 5 - i * 0.4, 1.2, 1.2, 0);
  head.add(
    h.mesh(hide),
    hc.mesh(cm),
    eye.mesh(new T.MeshBasicMaterial({ color: new T.Color(4.5, 3, 0.5) })),
    jaw,
    mouth,
  );
  head.position.set(0, 53.5, -11);
  head.scale.setScalar(1.16);
  o.add(head);
  // 腕
  const arms = [-1, 1].map(q => {
    const g = new T.Group(),
      a = new Kit(9);
    a.add(new T.SphereGeometry(5.4, 16, 12), c, 0, 0, 0);
    tube(
      a,
      [
        [0, 0, 0, 5],
        [q * 3.4, -5, -1.5, 4.3],
        [q * 4.4, -11, -4, 3.4],
        [q * 3.6, -14, -9, 3.5],
        [q * 2.6, -15, -14, 2.7],
        [q * 2.4, -15.4, -16.5, 2.6],
      ],
      c,
    );
    for (let i = 0; i < 4; i++) {
      const x = q * 2.4 + (i - 1.5) * 1.5;
      tube(
        a,
        [
          [x, -15.4, -16, 1.05],
          [x * 1.05, -15.4, -19, 0.9],
          [x * 1.08, -17, -21.4, 0.62],
          [x * 1.08, -19.4, -22.4, 0.05],
        ],
        i % 2 ? bone : '#c6bd9f',
        8,
      );
    }
    tube(
      a,
      [
        [q * 3.5, -11, -2, 1.3],
        [q * 5.4, -11, 1.5, 0.8],
        [q * 6.2, -9.4, 4.5, 0.05],
      ],
      bone,
      8,
    );
    g.add(a.mesh(hide));
    g.position.set(q * 11.6, 33.5, -4);
    o.add(g);
    return g;
  });
  // 尾。節ごとに回して波打たせる
  const tail = [];
  let par = o,
    R1 = 8.6;
  for (let i = 0; i < 10; i++) {
    const g = new T.Group(),
      a = new Kit(11),
      b = new Kit(),
      R2 = lerp(8.6, 0.9, ((i + 1) / 10) ** 0.85),
      l = 8.4;
    tube(
      a,
      [
        [0, 0, -1.5, R1 * 0.98],
        [0, 0, l * 0.5, ((R1 + R2) / 2) * 1.03],
        [0, 0, l + 0.8, R2],
      ],
      c,
      14,
    );
    spike(b, 0, R1 + 2.1, l * 0.5, R1 * 1.1 + 3.4, R1 * 0.3 + 0.8, 0.75, 0);
    g.add(a.mesh(hide), b.mesh(cm));
    g.position.set(0, i ? 0 : -3, i ? l : 11);
    g.rotation.x = [-0.05, -0.12, -0.16, -0.14, -0.08, 0.0, 0.1, 0.14, 0.1, 0.05][i];
    par.add(g);
    par = g;
    tail.push(g);
    R1 = R2;
  }
  const beam = new T.Mesh(
      new T.CylinderGeometry(1, 1, 1, 14, 1, true).rotateX(PI / 2).translate(0, 0, 0.5),
      new T.MeshBasicMaterial({
        color: new T.Color(1.9, 0.08, 0.85),
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        side: T.DoubleSide,
        fog: false,
      }),
    ),
    core = new T.Mesh(
      beam.geometry,
      new T.MeshBasicMaterial({
        color: new T.Color(4, 2.2, 3.6),
        transparent: true,
        opacity: 0.9,
        blending: T.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
  beam.visible = core.visible = false;
  return { o, head, jaw, mouth, arms, tail, beam, core, cm };
}
