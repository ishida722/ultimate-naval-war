import * as T from 'three';
import { PI, abs, clamp, hypot, lerp, max, min, rnd, sin, smooth } from '../core/util';
import { landMat } from '../render/materials';

/* ---------- 地形と敵基地 ---------- */
export const hash = (x, y) => {
  const s = sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const vn = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = smooth(0, 1, x - i),
    g = smooth(0, 1, y - j);
  return lerp(lerp(hash(i, j), hash(i + 1, j), f), lerp(hash(i, j + 1), hash(i + 1, j + 1), f), g);
};
export const fbm = (x, y) =>
  vn(x, y) * 0.5 + vn(x * 2.1 + 5, y * 2.1) * 0.27 + vn(x * 4.3, y * 4.3 + 9) * 0.15 + vn(x * 9, y * 9) * 0.08;
export function island(x, z, r, H, flat?) {
  const sd = rnd(0, 90);
  return {
    x,
    z,
    r,
    H,
    flat,
    h(px, pz) {
      const dx = px - x,
        dz = pz - z,
        d = hypot(dx, dz) / r,
        q = fbm((dx / r) * 2 + sd, (dz / r) * 2 + sd),
        e = d + (q - 0.5) * 0.35;
      let h = (1 - smooth(0.25, 1, e)) * (q * 1.25 + 0.12) * H + (1 - smooth(0.7, 1.02, e)) * 4 - 3;
      if (flat) {
        const b = hypot(px, pz - flat);
        h = lerp(h, 5, 1 - smooth(66, 112, b));
        if (abs(px) < 75) h = min(h, lerp(h, -8, smooth(56, 68, pz - flat)));
      }
      return h;
    },
  };
}
export function islandMesh(i) {
  const n = (i.n = i.flat ? 104 : 72),
    g = new T.PlaneGeometry(i.r * 2.3, i.r * 2.3, n, n).rotateX(-PI / 2),
    p = g.attributes.position,
    c = new Float32Array(p.count * 3),
    q = new T.Color();
  for (let k = 0; k < p.count; k++) p.setY(k, max(-6, i.h(p.getX(k) + i.x, p.getZ(k) + i.z)));
  i.hs = Float32Array.from({ length: p.count }, (_, k) => p.getY(k));
  g.computeVertexNormals();
  const N = g.attributes.normal;
  const dry = new T.Color('#998755'), moss = new T.Color('#32452a');
  for (let k = 0; k < p.count; k++) {
    const y = p.getY(k),
      m = hash(k, 3) * 0.14;
    if (y < 1.1) q.set(y < 0.1 ? '#8d7f5c' : '#cdb98b');
    else if (N.getY(k) < 0.74) q.set('#6d6558');
    else {
      const x=p.getX(k), z=p.getZ(k);
      const cover=vn(x*.044,z*.044)*.68+vn(x*.14,z*.14)*.32;
      q.set('#647441').lerp(moss, smooth(.25,.77,cover)+m*.4);
      q.lerp(dry, .7*(1-smooth(.18,.45,cover)));
      q.multiplyScalar(.85+.22*N.getY(k));
    }
    q.multiplyScalar(0.92 + m);
    c.set([q.r, q.g, q.b], k * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  const u = g.attributes.uv;
  for (let k = 0; k < u.count; k++) u.setXY(k, (u.getX(k) * i.r) / 14, (u.getY(k) * i.r) / 14);
  const m = new T.Mesh(g, landMat);
  m.position.set(i.x, 0, i.z);
  m.receiveShadow = true;
  return m;
}
export const meshH = (i, x, z) => {
  const w = i.r * 2.3,
    u = clamp((x - i.x) / w + 0.5, 0, 0.9999) * i.n,
    v = clamp((z - i.z) / w + 0.5, 0, 0.9999) * i.n,
    a = u | 0,
    b = v | 0,
    f = u - a,
    g = v - b,
    q = (c, d) => i.hs[d * (i.n + 1) + c],
    B = q(a, b + 1),
    D = q(a + 1, b);
  if (f + g < 1) {
    const A = q(a, b);
    return A + f * (D - A) + g * (B - A);
  }
  const C = q(a + 1, b + 1);
  return C + (1 - f) * (B - C) + (1 - g) * (D - C);
};
