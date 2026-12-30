import * as T from 'three';
import { PI, V, abs, cos, sin } from '../core/util';
import { wire } from '../render/materials';

export const oval = (w, d, n = 14, p = 0.75) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) / n) * 2 * PI,
      c = cos(a),
      s = sin(a);
    return [(Math.sign(c) * abs(c) ** p * w) / 2, (Math.sign(s) * abs(s) ** p * d) / 2];
  });
export class Kit {
  /** 追加した部品の形と色 */
  g: any[];
  uv: number;
  constructor(uv = 9) {
    this.g = [];
    this.uv = uv;
  }
  add(g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    if (g.index) g = g.toNonIndexed();
    g.applyMatrix4(
      new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1)),
    );
    this.g.push([g, new T.Color(c)]);
    return this;
  }
  box(x, y, z, w, h, d, c, ...r) {
    return this.add(new T.BoxGeometry(w, h, d), c, x, y, z, ...r);
  }
  cyl(x, y, z, a, b, h, c, ...r) {
    return this.add(new T.CylinderGeometry(a, b, h, 12), c, x, y, z, ...r);
  }
  prism(pl, y0, y1, c, top = 1, x = 0, z = 0, sh = 0, ...r) {
    const p = [],
      n = pl.length,
      a = pl.map(([u, v]) => [u, y0, v]),
      b = pl.map(([u, v]) => [u * top, y1, v * top + sh]);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      p.push(...a[i], ...b[i], ...a[j], ...a[j], ...b[i], ...b[j]);
      if (i > 1) p.push(...b[0], ...b[i], ...b[i - 1], ...a[0], ...a[i - 1], ...a[i]);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    return this.add(g, c, x, 0, z, ...r);
  }
  loft(rings, c, ...at) {
    const p = [],
      ix = [],
      m = rings[0].length;
    rings.forEach(r => r.forEach(v => p.push(...v)));
    for (let i = 0; i < rings.length - 1; i++)
      for (let j = 0; j < m - 1; j++) {
        const a = i * m + j;
        ix.push(a, a + 1, a + m, a + 1, a + m + 1, a + m);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    return this.add(g, c, ...at);
  }
  mesh(mat) {
    let n = 0;
    for (const [g] of this.g) n += g.attributes.position.count;
    const P = new Float32Array(n * 3),
      N = new Float32Array(n * 3),
      C = new Float32Array(n * 3),
      U = new Float32Array(n * 2);
    let o = 0;
    for (const [g, c] of this.g) {
      const p = g.attributes.position.array,
        q = g.attributes.normal.array;
      P.set(p, o * 3);
      N.set(q, o * 3);
      for (let i = 0; i < p.length / 3; i++) {
        const k = o + i,
          x = p[i * 3],
          y = p[i * 3 + 1],
          z = p[i * 3 + 2],
          f = i - (i % 3),
          ax = abs(q[f * 3]),
          ay = abs(q[f * 3 + 1]),
          az = abs(q[f * 3 + 2]);
        C.set([c.r, c.g, c.b], k * 3);
        U.set(
          ay > ax && ay > az
            ? [x / this.uv, z / this.uv]
            : ax > az
              ? [z / this.uv, y / this.uv]
              : [x / this.uv, y / this.uv],
          k * 2,
        );
      }
      o += p.length / 3;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('normal', new T.BufferAttribute(N, 3));
    g.setAttribute('color', new T.BufferAttribute(C, 3));
    g.setAttribute('uv', new T.BufferAttribute(U, 2));
    const m = new T.Mesh(g, mat);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}
export const lines = a => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(a, 3));
  return new T.LineSegments(g, wire);
};
export const shade = (c, k) => '#' + new T.Color(c).multiplyScalar(k).getHexString();
