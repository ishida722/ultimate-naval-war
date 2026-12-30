import * as T from 'three';
import { PI, abs, cos, lerp, min, sin } from '../../core/util';
import { Kit } from '../kit';
import { hide, tube } from './parts';
import { vn } from '../../world/terrain';

// 空を飛ぶ怪獣（オリジナル）。原点は足元。青緑と白の体、太い腕と脚、羽の生えた大きな翼が特徴
export function buildTen() {
  const o = new T.Group(),
    bd = new T.Group(),
    k = new Kit(11),
    c = '#3b8a86',
    dk = '#1c5257',
    wh = '#e4ebe7',
    cl = '#27353b',
    cr = new Kit(),
    cm = new T.MeshStandardMaterial({
      color: 0x0c3340,
      emissive: new T.Color(0.1, 0.85, 1),
      emissiveIntensity: 1.2,
      roughness: 0.25,
      flatShading: true,
    });
  o.add(bd);
  const S = [
      [17, 1, 7, 6.4],
      [22, 0.5, 10, 8.8],
      [28, 0, 11.4, 9.8],
      [35, -1, 14.6, 11.6],
      [42, -2, 17.4, 12.4],
      [48, -2.4, 15.4, 10.6],
      [53, -3, 9.4, 8],
      [57, -4, 7, 6.6],
    ],
    M = 28,
    body = (t, a) => {
      const i = min(S.length - 2, Math.floor(t)),
        f = t - i,
        q = S[i].map((v, j) => lerp(v, S[i + 1][j], f * f * (3 - 2 * f))),
        n = 1 + (vn(a * 2.2 + 31, t * 3.4) - 0.5) * 0.13;
      return [cos(a) * q[2] * n, q[0], q[1] + sin(a) * q[3] * n];
    };
  k.loft(
    Array.from({ length: 42 }, (_, i) =>
      Array.from({ length: M + 1 }, (_, j) => body((i / 41) * 7, j === M ? 0 : (j / M) * 2 * PI)),
    ),
    c,
  );
  // 白い胸の毛。下向きの短い房を重ねる
  for (let i = 0; i < 9; i++) {
    const t = 5.6 - i * 0.5,
      n = 7 - (i > 5 ? i - 5 : 0);
    for (let j = 0; j < n; j++) {
      const a = -PI / 2 + ((j + (i % 2) * 0.5) / (n - 0.5) - 0.5) * (1.5 - i * 0.05),
        p = body(t, a);
      k.add(
        new T.SphereGeometry(1, 8, 6).scale(2.3, 3.9, 1.1),
        i % 3 === 2 ? '#c9d6d2' : wh,
        p[0] * 1.01,
        p[1] - 1.6,
        p[2] - 0.35,
        -0.2,
        0,
        -cos(a) * 0.35,
      );
    }
  }
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * 2 * PI,
      p = body(6.4, a);
    k.add(
      new T.ConeGeometry(1.7, 7.5, 5),
      i % 2 ? wh : '#cfdad6',
      p[0] * 1.25,
      p[1] - 1.5,
      p[2] * 1.0 - 1,
      sin(a) * -1.9 + (sin(a) < 0 ? 0 : 0.5),
      0,
      PI + cos(a) * 0.75,
    );
  }
  const tl = new Kit();
  for (let i = -3; i <= 3; i++)
    tl.add(
      new T.SphereGeometry(1, 8, 6).scale(1.7, 0.5, 11),
      i % 2 ? c : wh,
      i * 2.1,
      -abs(i) * 0.4,
      9,
      -0.25,
      i * 0.16,
      0,
    );
  const tg = new T.Group();
  tg.add(tl.mesh(hide));
  tg.position.set(0, 21, 7);
  bd.add(tg);
  // 肩の結晶
  for (const q of [-1, 1])
    for (let i = 0; i < 4; i++)
      cr.add(
        new T.ConeGeometry(1.4 - i * 0.15, 8 - i * 1.2, 5),
        '#fff',
        q * (10 + i * 2.6),
        51.5 - i * 1.7,
        1 + i,
        0.35,
        0,
        -q * (0.35 + i * 0.2),
      );
  bd.add(k.mesh(hide), cr.mesh(cm));
  // 頭
  const head = new T.Group(),
    h = new Kit(9),
    hc = new Kit(),
    eye = new Kit(),
    ring = (z, a, b, y, p = 0.9) =>
      Array.from({ length: 19 }, (_, i) => {
        const t = (i / 18) * 2 * PI,
          u = cos(t),
          v = sin(t);
        return [Math.sign(u) * abs(u) ** p * a, y + Math.sign(v) * abs(v) ** p * b, z];
      });
  h.loft(
    [
      ring(5.5, 3, 3, 0.5),
      ring(4, 5.6, 5.4, 0.6),
      ring(0, 6.6, 6.2, 1),
      ring(-4, 6, 5.2, 0.9),
      ring(-7, 4.4, 3.7, 0.3),
    ],
    wh,
  );
  h.loft(
    [
      ring(-6.4, 3.5, 2.7, -0.1),
      ring(-9, 2.7, 2, -0.3),
      ring(-11.6, 1.7, 1.4, -0.9),
      ring(-13.2, 0.7, 1.1, -2.1),
      ring(-13.6, 0.1, 0.3, -3.4),
    ],
    cl,
  );
  for (const q of [-1, 1]) {
    eye.add(new T.SphereGeometry(1, 14, 10).scale(0.7, 0.72, 1.35), '#fff', q * 4.75, 2.2, -4.7, 0, -q * 0.35, 0);
    h.box(q * 4.9, 3.45, -4.7, 2.1, 1, 4.6, dk, 0.12, -q * 0.35, q * 0.5);
    for (let i = 0; i < 3; i++)
      h.add(
        new T.SphereGeometry(1, 8, 6).scale(1.3, 5.2 - i * 0.9, 0.6),
        i % 2 ? wh : c,
        q * (6.2 + i * 0.5),
        4.8 - i * 2.4,
        2.5 + i * 0.6,
        0.8,
        0,
        -q * (0.7 + i * 0.35),
      );
  }
  for (let i = 0; i < 5; i++)
    hc.add(
      new T.SphereGeometry(1, 8, 6).scale(0.75, 7.2 - abs(i - 1.5) * 1.1, 1.6),
      '#fff',
      0,
      8.6 + (i < 2 ? i * 0.6 : 1 - i * 0.6),
      -2.6 + i * 2.5,
      0.35 + i * 0.27,
    );
  const jaw = new T.Group(),
    j = new Kit(9);
  j.loft(
    [ring(1, 4.2, 1.6, -0.5), ring(-4, 3.7, 1.6, -0.7), ring(-8, 2.2, 1.1, -0.5), ring(-10.6, 0.6, 0.4, -0.2)],
    cl,
  );
  j.box(0, 0.5, -4, 2.6, 0.5, 6, '#7b3f52');
  jaw.add(j.mesh(hide));
  jaw.position.set(0, -2.9, -1.2);
  const mouth = new T.Mesh(
    new T.SphereGeometry(2.4, 12, 10),
    new T.MeshBasicMaterial({
      color: new T.Color(0.8, 4.2, 5),
      transparent: true,
      opacity: 0,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  mouth.position.set(0, -2.4, -9);
  head.add(
    h.mesh(hide),
    hc.mesh(cm),
    eye.mesh(new T.MeshBasicMaterial({ color: new T.Color(0.5, 3.4, 4.5) })),
    jaw,
    mouth,
  );
  head.position.set(0, 59.5, -7.5);
  head.scale.setScalar(1.12);
  bd.add(head);
  // 腕と拳
  const arms = [-1, 1].map(q => {
    const g = new T.Group(),
      a = new Kit(9);
    a.add(new T.SphereGeometry(6.6, 16, 12), c);
    tube(
      a,
      [
        [0, 0, 0, 6],
        [q * 3.6, -6, 0, 5.6],
        [q * 4.6, -13, -1.5, 4.5],
        [q * 4.3, -17, -4, 5.2],
        [q * 3.8, -23, -7, 6],
        [q * 3.5, -26, -8.6, 4.6],
      ],
      c,
    );
    for (let i = 0; i < 9; i++) {
      const w = (i / 9) * 2 * PI;
      a.add(
        new T.ConeGeometry(1.7, 6.5, 5),
        i % 2 ? wh : '#cfdad6',
        q * 4.1 + cos(w) * 5.2,
        -18.5,
        -4.6 + sin(w) * 5.2,
        0.35 + sin(w) * 0.25,
        0,
        -cos(w) * 0.25,
      );
    }
    a.add(new T.SphereGeometry(1, 16, 12).scale(5.2, 4.6, 5.4), dk, q * 3.3, -29, -10.4);
    for (let i = 0; i < 4; i++) a.add(new T.SphereGeometry(1.45, 10, 8), cl, q * 3.3 + (i - 1.5) * 2.3, -29.6, -15);
    a.add(new T.SphereGeometry(1, 10, 8).scale(1.5, 1.6, 3), dk, q * 3.3 - q * 4.6, -28.5, -12);
    g.add(a.mesh(hide));
    g.position.set(q * 17, 46, -2);
    bd.add(g);
    return g;
  });
  // 脚。蹴れるように付け根で回す
  const legs = [-1, 1].map(q => {
    const g = new T.Group(),
      a = new Kit(9);
    a.add(new T.SphereGeometry(1, 16, 12).scale(7, 8.5, 7.6), c, 0, -2, 0);
    tube(
      a,
      [
        [0, 0, 0, 6.6],
        [q * 1, -7, -2.4, 6],
        [q * 1.3, -12, -1.6, 4.4],
        [q * 1.3, -17, 1.2, 3.8],
        [q * 1.3, -20, 0.6, 4],
      ],
      c,
    );
    a.add(new T.SphereGeometry(1, 14, 10).scale(4.6, 2.6, 6.6), dk, q * 1.3, -20.6, -2);
    for (let i = -1; i <= 1; i++)
      a.add(new T.ConeGeometry(1.25, 4.6, 7), cl, q * 1.3 + i * 2.7, -21.2, -8.6, -PI / 2 - 0.15, -i * 0.2);
    a.add(new T.ConeGeometry(1.1, 3.6, 7), cl, q * 1.3, -21, 5.4, PI / 2 + 0.2);
    g.add(a.mesh(hide));
    g.position.set(q * 7.4, 22.5, 0);
    bd.add(g);
    return g;
  });
  // 翼。根元と先の2つの部分を動かして羽ばたく
  const wings = [-1, 1].map(q => {
    const g = new T.Group(),
      a = new Kit(9),
      t = new T.Group(),
      b = new Kit(9);
    tube(
      a,
      [
        [0, 0, 0, 3.4],
        [q * 9, 7, 2, 2.7],
        [q * 21, 10, 3, 2.2],
      ],
      c,
    );
    tube(
      b,
      [
        [0, 0, 0, 2.3],
        [q * 10, -0.5, 1, 1.7],
        [q * 22, -5, 2.4, 0.7],
      ],
      c,
    );
    const feather = (K, x, y, z, l, w, rz, col) => {
      K.add(
        new T.SphereGeometry(1, 8, 8).scale(w, l, 0.42),
        col,
        x - sin(rz) * -l * 0.86 * 1,
        y - cos(rz) * l * 0.86,
        z,
        0.1,
        0,
        rz,
      );
    };
    for (let i = 0; i < 7; i++) {
      const x = 2.5 + i * 3;
      feather(
        a,
        q * x,
        lerp(1, 9.5, min(1, x / 16)),
        3.4 + i * 0.12,
        13 + i * 0.7,
        2.1,
        q * (0.02 + i * 0.02),
        i % 2 ? wh : '#d3ded9',
      );
      feather(a, q * x, lerp(1, 9.5, min(1, x / 16)), 2.6, 6.5, 2.2, q * 0.05, c);
    }
    for (let i = 0; i < 9; i++) {
      const x = 1 + i * 2.55;
      feather(
        b,
        q * x,
        lerp(0, -4.6, i / 8),
        3.6 + i * 0.1,
        17 - abs(i - 3) * 0.5,
        1.9,
        q * (0.16 + i * 0.115),
        i > 5 ? dk : i % 2 ? wh : '#d3ded9',
      );
      feather(b, q * x, lerp(0, -4.6, i / 8), 2.7, 7, 1.9, q * (0.16 + i * 0.1), c);
    }
    g.add(a.mesh(hide), t);
    t.add(b.mesh(hide));
    t.position.set(q * 21, 10, 3);
    g.position.set(q * 8, 47, 7);
    bd.add(g);
    return [g, t];
  });
  const beam = new T.Mesh(
      new T.CylinderGeometry(1, 1, 1, 14, 1, true).rotateX(PI / 2).translate(0, 0, 0.5),
      new T.MeshBasicMaterial({
        color: new T.Color(0.1, 1.1, 1.7),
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
        color: new T.Color(2.8, 4.2, 4.4),
        transparent: true,
        opacity: 0.9,
        blending: T.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
  beam.visible = core.visible = false;
  const wm = new T.MeshBasicMaterial({
      color: 0xf4fbff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    wind = Array.from({ length: 9 }, (_, i) => {
      const g = new T.Mesh(new T.TorusGeometry(1, 0.03, 5, 30, PI * (0.7 + (i % 3) * 0.25)), wm.clone());
      g.visible = false;
      bd.parent.add(g);
      return g;
    });
  return { o, wind, bd, head, jaw, mouth, arms, legs, fly: wings, tail: [], tg, beam, core, cm, ten: true, alt: 0 };
}
