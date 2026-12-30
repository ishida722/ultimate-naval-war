import * as T from 'three';
import { PI, V, abs, cos, max, min, random, rnd, sin } from '../../core/util';
import { paint } from '../../render/textures';

/* ---------- 怪獣 ---------- */
export const hideTex = paint(256, 256, (c, w) => {
  c.fillStyle = '#b9b9b9';
  c.fillRect(0, 0, w, w);
  for (let i = 0; i < 620; i++) {
    const x = random() * w,
      y = random() * w,
      q = rnd(5, 13),
      g = c.createRadialGradient(x - q * 0.3, y - q * 0.3, 0, x, y, q);
    g.addColorStop(0, '#f2f2f2');
    g.addColorStop(0.75, '#a8a8a8');
    g.addColorStop(1, '#5a5a5a');
    for (const a of [0, w])
      for (const b of [0, w]) {
        c.setTransform(1, 0, 0, 1, x + q > w ? -a : a * 0, y + q > w ? -b : b * 0);
        c.fillStyle = g;
        c.beginPath();
        c.arc(x, y, q, 0, 7);
        c.fill();
      }
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
});
export const hide = new T.MeshStandardMaterial({
  map: hideTex,
  bumpMap: hideTex,
  bumpScale: 3,
  vertexColors: true,
  roughness: 0.72,
  metalness: 0.08,
  side: T.DoubleSide,
});
export function tube(k, pts, c, m = 14) {
  const n = pts.length;
  k.loft(
    pts.map((p, i) => {
      const a = pts[max(0, i - 1)],
        b = pts[min(n - 1, i + 1)],
        t = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(),
        u = abs(t.x) > 0.8 ? V(0, 0, 1) : V(1, 0, 0);
      u.addScaledVector(t, -u.dot(t)).normalize();
      const v = t.clone().cross(u);
      return Array.from({ length: m + 1 }, (_, j) => {
        const w = (j / m) * 2 * PI,
          x = cos(w) * p[3],
          y = sin(w) * p[3];
        return [p[0] + u.x * x + v.x * y, p[1] + u.y * x + v.y * y, p[2] + u.z * x + v.z * y];
      });
    }),
    c,
  );
}
