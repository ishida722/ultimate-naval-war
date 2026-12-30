import * as T from 'three';
import { PI, V, abs, cos, lerp, sin } from '../../core/util';
import { PLANES } from '../../data/planes';
import { glassM, glow, skin } from '../../render/materials';
import { Kit, shade } from '../kit';

// 米軍とロシア軍の戦闘機と攻撃機。s.j の数値で機体の形を決める
export function starMark(k, x, y, z, r, col, rot = [0, 0, 0], h = 0.02) {
  const P = (a, q) => [sin(a) * q, -cos(a) * q];
  const add = pl =>
    k
      .prism(pl, -h, h, col)
      .g.at(-1)[0]
      .applyMatrix4(
        new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...rot)), V(1, 1, 1)),
      );
  const inn = [];
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * PI) / 5;
    inn.push(P(a + PI / 5, r * 0.4));
    add([P(a, r), P(a + PI / 5, r * 0.4), P(a - PI / 5, r * 0.4)]);
  }
  add(inn);
}
export const roundel = (k, ru, x, y, z, r, rot) => {
  if (ru) starMark(k, x, y, z, r, '#c2242c', rot, 0.03);
  else {
    const g = new T.CylinderGeometry(r, r, 0.04, 20);
    g.applyMatrix4(
      new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...rot)), V(1, 1, 1)),
    );
    k.add(g, '#31475f');
    starMark(k, x, y, z, r * 0.94, '#e6eaeb', rot, 0.03);
  }
};
export function buildJet2(name) {
  const s = PLANES[name],
    j = s.j,
    k = new Kit(),
    gl = new Kit(),
    o = new T.Group(),
    c = s.color,
    a = s.alt || shade(c, 0.86),
    dk = shade(c, 0.66),
    black = '#14181a',
    fl = [],
    wy = j.wy || 0,
    ru = s.ru;
  const ring = (z, rx, ry, y = 0, p = 0.9, x = 0) =>
    Array.from({ length: 19 }, (_, i) => {
      const t = (i / 18) * 2 * PI,
        u = cos(t),
        v = sin(t);
      return [x + Math.sign(u) * abs(u) ** p * rx, y + Math.sign(v) * abs(v) ** p * ry, z];
    });
  k.loft(
    j.f.map(q => ring(...(q as [number, number, number]))),
    c,
  );
  {
    const q = j.f[1],
      q0 = j.f[0];
    k.loft([ring(q0[0], q0[1] * 1.02, q0[2] * 1.02, q0[3]), ring(q[0], q[1] * 1.02, q[2] * 1.02, q[3])], s.nose || dk);
    k.cyl(0, q0[3], q0[0] - 0.35, 0.012, 0.03, 0.8, dk, -PI / 2);
  }
  {
    const [z0, z1, h, y, w = 0.36] = j.c,
      L = t => lerp(z0, z1, t);
    gl.loft(
      [
        ring(z0, 0.03, 0.03, y - 0.08),
        ring(L(0.2), w * 0.75, h * 0.6, y),
        ring(L(0.45), w, h, y + 0.02),
        ring(L(0.75), w * 0.9, h * 0.8, y + 0.03),
        ring(z1, 0.06, 0.06, y + 0.08),
      ],
      '#fff',
    );
    for (const t of j.two ? [0.24, 0.52] : [0.26])
      k.loft(
        [
          ring(L(t) - 0.03, w * (t < 0.3 ? 0.84 : 1.02), h * (t < 0.3 ? 0.74 : 1.03), y + 0.01),
          ring(L(t) + 0.03, w * (t < 0.3 ? 0.86 : 1.02), h * (t < 0.3 ? 0.76 : 1.03), y + 0.01),
        ],
        c,
      );
  }
  const msl = (x, y, z, l = 2.1, r = 0.09, col = '#dfe3e4') => {
      k.cyl(x, y, z, r, r, l, col, -PI / 2);
      k.add(new T.ConeGeometry(r, 0.32, 8), '#4b5257', x, y, z - l / 2 - 0.15, -PI / 2);
      for (const e of [-0.32, 0.42]) {
        k.box(x, y, z + l * e, r * 4.4, 0.02, 0.24, dk);
        k.box(x, y, z + l * e, 0.02, r * 4.4, 0.24, dk);
      }
    },
    bomb = (x, y, z) => {
      k.loft(
        [
          ring(z - 0.75, 0.02, 0.02, y, 1, x),
          ring(z - 0.4, 0.15, 0.15, y, 1, x),
          ring(z + 0.3, 0.15, 0.15, y, 1, x),
          ring(z + 0.7, 0.04, 0.04, y, 1, x),
        ],
        '#4c5a3c',
      );
      k.box(x, y, z + 0.6, 0.4, 0.02, 0.22, '#4c5a3c');
      k.box(x, y, z + 0.6, 0.02, 0.4, 0.22, '#4c5a3c');
    };
  const surf = (q, p, y, t, col) =>
    k.prism(
      p.map(([x, z]) => [q * x, z]),
      y - t,
      y + t,
      col,
      1,
    );
  for (const q of [-1, 1]) {
    if (j.x) surf(q, j.x, wy + 0.02, 0.07, c);
    surf(q, j.w, wy, 0.065, c);
    {
      const w = j.w,
        m = (A, B, t) => [lerp(A[0], B[0], t), lerp(A[1], B[1], t)],
        [r0, t0, t1, r1] = w;
      surf(q, [m(r0, t0, 0.45), m(r0, t0, 0.72), m(r1, t1, 0.72), m(r1, t1, 0.45)], wy + 0.012, 0.066, a);
      surf(
        q,
        [
          m(r1, t1, 0.08),
          m(r1, t1, 0.6),
          [...m(r1, t1, 0.6)].map((v, i) => (i ? v - 0.32 : v)),
          [...m(r1, t1, 0.08)].map((v, i) => (i ? v - 0.36 : v)),
        ],
        wy + 0.02,
        0.064,
        dk,
      );
      const cx = lerp(r0[0], t0[0], 0.8),
        cz = (m(r0, t0, 0.8)[1] + m(r1, t1, 0.8)[1]) / 2;
      roundel(k, ru, q * cx, wy + 0.1, cz, 0.42, [0, 0, 0]);
    }
    if (j.s) {
      surf(q, j.s, wy - 0.05 + (j.sy || 0), 0.05, c);
    }
    if (j.k) surf(q, j.k, wy + 0.12, 0.04, c);
    if (j.fin && j.fin.x)
      k.prism(j.fin.p, -0.055, 0.055, c, 1, 0, 0, 0, 0, 0, PI / 2 - q * (j.fin.cant || 0))
        .g.at(-1)[0]
        .translate(q * j.fin.x, j.fin.y, 0);
    if (j.fin && j.fin.x) {
      const h = j.fin.p[1][0] * 0.5,
        zz = (j.fin.p[0][1] + j.fin.p[2][1]) / 2 + 0.35;
      roundel(
        k,
        ru,
        q * (j.fin.x + 0.07 + h * Math.sin(j.fin.cant || 0)),
        j.fin.y + h * Math.cos(j.fin.cant || 0),
        zz,
        0.3,
        [0, 0, PI / 2 - q * (j.fin.cant || 0)],
      );
    }
    if (j.v)
      k.prism(j.v.p.map(([h, z]) => [-h, z]).reverse(), -0.04, 0.04, c, 1, 0, 0, 0, 0, 0, PI / 2)
        .g.at(-1)[0]
        .translate(q * j.v.x, j.v.y, 0);
    if (j.n) {
      const n = j.n,
        e = n.ex ?? n.x;
      k.loft(
        [
          ring(n.z0, n.w, n.h, n.y, 0.32, q * n.x),
          ring(lerp(n.z0, n.z1, 0.45), n.w * 1.02, n.h, n.y, 0.4, q * lerp(n.x, e, 0.45)),
          ring(lerp(n.z0, n.z1, 0.8), n.r * 1.08, n.r * 1.05, n.y * 0.7, 0.8, q * lerp(n.x, e, 0.8)),
          ring(n.z1, n.r, n.r, n.ey ?? n.y * 0.6, 1, q * e),
        ],
        c,
      );
      k.box(q * n.x, n.y, n.z0 + 0.01, n.w * 1.7, n.h * 1.7, 0.06, black);
      const y = n.ey ?? n.y * 0.6;
      k.cyl(q * e, y, n.z1 + 0.25, n.r * 0.82, n.r * 0.98, 0.6, '#3a3f42', -PI / 2);
      k.cyl(q * e, y, n.z1 + 0.56, n.r * 0.7, n.r * 0.7, 0.04, black, -PI / 2);
      if (!j.dry) {
        const f = new T.Mesh(
          new T.ConeGeometry(n.r * 0.66, 2.2, 12, 1, true).rotateX(PI / 2).translate(0, 0, 1.1),
          glow,
        );
        f.position.set(q * e, y, n.z1 + 0.5);
        o.add(f);
        fl.push(f);
      }
    }
    (j.m || []).forEach((x, i) => {
      const z = lerp(j.w[0][1], j.w[1][1], (x - j.w[0][0]) / (j.w[1][0] - j.w[0][0])) + 1;
      k.box(q * x, wy - 0.22, z + 0.1, 0.06, 0.36, 0.9, dk);
      if (s.bombw && i % 2 === 0) {
        bomb(q * x - 0.2, wy - 0.52, z);
        bomb(q * x + 0.2, wy - 0.52, z);
      } else msl(q * x, wy - 0.46, z - 0.1);
    });
    if (j.tip) msl(q * j.tip[0], wy, j.tip[1], 1.8, 0.075);
  }
  if (j.fin && !j.fin.x) {
    k.prism(j.fin.p, -0.06, 0.06, c, 1, 0, 0, 0, 0, 0, PI / 2)
      .g.at(-1)[0]
      .translate(0, j.fin.y, 0);
    const h = j.fin.p[1][0] * 0.5,
      zz = (j.fin.p[0][1] + j.fin.p[2][1]) / 2 + 0.4;
    for (const q of [-1, 1]) roundel(k, ru, q * 0.08, j.fin.y + h, zz, 0.34, [0, 0, (q * PI) / 2]);
  }
  if (j.st) {
    const [z0, z1, r, y = 0] = j.st;
    k.loft([ring(z0, r * 1.2, r * 1.1, y), ring(lerp(z0, z1, 0.7), r, r, y), ring(z1, r * 0.45, r * 0.45, y)], c);
  }
  o.add(k.mesh(skin), gl.mesh(glassM));
  return { o, flames: fl, stat: s };
}
