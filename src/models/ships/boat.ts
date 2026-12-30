import * as T from 'three';
import { PI, V, cos, lerp, max, min, sin } from '../../core/util';
import { boatSpec } from '../../data/specs';
import { paint } from '../../render/textures';
import { glassM, steel } from '../../render/materials';
import { Kit, lines, shade } from '../kit';
import { game } from '../../game/state';

// 小型の高速艇。前に速射砲、後ろにミサイル発射筒を備える

export function buildBoat(name, foe) {
  const s = boatSpec(name),
    L = 19,
    B = 5,
    f = s.L / 19,
    gk = s.gun,
    o = new T.Group(),
    k = new Kit(6),
    g = new Kit(),
    col = foe ? '#8d3a35' : s.color,
    dk = shade(col, 0.6),
    lt = shade(col, 1.2),
    black = '#1c2225';
  const bm = t => (B / 2) * (t < 0.5 ? max(0.02, sin(((t / 0.5) * PI) / 2) ** 0.8) : 1 - 0.12 * ((t - 0.5) / 0.5)),
    dy = t => 1.35 + 1.05 * (1 - t) ** 2,
    Z = (t, l) => -L / 2 + t * L + l * 2.2 * max(0, 1 - t / 0.2),
    st = Array.from({ length: 25 }, (_, i) => i / 24);
  for (const q of [-1, 1]) {
    k.loft(
      st.map(t => [
        [q * bm(t), dy(t), Z(t, 0)],
        [q * bm(t) * 0.93, lerp(0.5, dy(t), 0.45), Z(t, 0.5)],
        [q * bm(t) * 0.8, 0.32 + 0.7 * max(0, 1 - t / 0.4) ** 2, Z(t, 0.8)],
      ]),
      col,
    );
    k.loft(
      st.map(t => [
        [q * bm(t) * 0.8, 0.32 + 0.7 * max(0, 1 - t / 0.4) ** 2, Z(t, 0.8)],
        [0, -0.95 + 0.8 * max(0, 1 - t / 0.22) ** 2, Z(t, 1)],
      ]),
      '#4d2320',
    );
    k.loft(
      st.map(t => [
        [q * bm(t) * 1.02, dy(t) - 0.02, Z(t, 0)],
        [q * bm(t) * 1.02, dy(t) - 0.22, Z(t, 0.1)],
      ]),
      black,
    );
  }
  k.loft(
    st.map(t => [
      [-bm(t), dy(t), Z(t, 0)],
      [bm(t), dy(t), Z(t, 0)],
    ]),
    '#5e676b',
  );
  k.prism(
    [
      [-bm(1), L / 2 - 0.05],
      [bm(1), L / 2 - 0.05],
      [bm(1) * 0.95, L / 2 + 0.12],
      [-bm(1) * 0.95, L / 2 + 0.12],
    ],
    -0.2,
    1.35,
    col,
  );
  // 操舵室
  k.prism(
    [
      [-1.5, -2.6],
      [1.5, -2.6],
      [1.75, -1.4],
      [1.75, 3.4],
      [-1.75, 3.4],
      [-1.75, -1.4],
    ],
    1.4,
    2.6,
    col,
    0.97,
  );
  k.prism(
    [
      [-1.45, -1.9],
      [1.45, -1.9],
      [1.6, 2.4],
      [-1.6, 2.4],
    ],
    2.6,
    4.1,
    lt,
    0.86,
    0,
    0,
    0.3,
  );
  g.loft(
    [
      [-1.33, 2.95, -1.83],
      [-1.2, 3.75, -1.42],
    ].map(([x, y, z]) => [
      [x, y, z - 0.02],
      [-x, y, z - 0.02],
    ]),
    '#fff',
  );
  for (const q of [-1, 1])
    for (const z of [-0.95, 0.1, 1.15])
      g.add(new T.BoxGeometry(0.06, 0.7, 0.8), '#fff', q * 1.44, 3.4, z + 0.1, 0, 0, q * 0.13);
  for (const x of [-0.42, 0.42]) k.box(x, 3.35, -1.68, 0.09, 0.95, 0.07, lt, 0.46);
  k.prism(
    [
      [-1.5, -1.9],
      [1.5, -1.9],
      [1.5, 2.4],
      [-1.5, 2.4],
    ],
    4.08,
    4.2,
    dk,
    1,
  );
  // マストとレーダー、救命いかだ
  for (const q of [-1, 1]) k.cyl(q * 0.55, 5, 1.4, 0.06, 0.09, 1.9, dk, 0.12, 0, q * 0.22);
  k.box(0, 5.9, 1.55, 1.5, 0.1, 0.5, dk);
  k.box(0, 6.12, 1.55, 1.9, 0.2, 0.16, '#e4e8e8');
  k.cyl(0, 6.9, 1.7, 0.03, 0.05, 1.7, dk);
  k.cyl(-0.9, 7, 1.7, 0.02, 0.03, 2, dk);
  k.add(new T.SphereGeometry(0.34, 12, 8), '#e9ecec', 0, 4.5, 0.3);
  for (const q of [-1, 1]) {
    k.cyl(q * 2, 1.95, 2.4, 0.32, 0.32, 1.2, '#e6e7e1', PI / 2);
    for (const [x, y, i] of [
      [0.55, 2.05, 0],
      [1.35, 2.05, 1],
      [0.55, 2.75, 2],
      [1.35, 2.75, 3],
    ]) {
      if (s.own && i * 2 + (q > 0 ? 1 : 0) >= s.mis) continue;
      k.box(q * x, y, 6.1, 0.62, 0.6, 3.2, '#6c767b', 0.17);
      k.box(q * x, y + 0.3, 4.55, 0.5, 0.48, 0.06, '#b43b32', 0.17);
    }
    k.cyl(q * 0.9, 0.6, L / 2 + 0.25, 0.3, 0.36, 0.5, black, PI / 2);
    k.cyl(q * 0.55, 1.75 + 0.35, -L * 0.41, 0.04, 0.05, 0.7, dk);
  }
  k.box(0, 1.75, 6.2, 2.9, 0.5, 2.2, dk);
  k.cyl(0, 2.4, L / 2 - 0.3, 0.03, 0.04, 2.2, dk, 0.2);
  const ln = [];
  for (const q of [-1, 1])
    for (let i = 0; i < 24; i++) {
      const a = st[i],
        b = st[i + 1];
      for (const h of [0.35, 0.7]) ln.push(q * bm(a) * 0.97, dy(a) + h, Z(a, 0), q * bm(b) * 0.97, dy(b) + h, Z(b, 0));
      ln.push(q * bm(a) * 0.97, dy(a), Z(a, 0), q * bm(a) * 0.97, dy(a) + 0.7, Z(a, 0));
    }
  o.add(k.mesh(steel), g.mesh(glassM), lines(ln));
  o.children[2].castShadow = false;
  if (s.own) {
    game.boatTex?.dispose();
    game.boatTex = paint(256, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.font = '900 118px "Saira Condensed","Arial Narrow",sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 14;
      c.strokeStyle = '#10181d';
      c.strokeText(s.num, w / 2, h / 2 + 6);
      c.fillStyle = '#fff';
      c.fillText(s.num, w / 2, h / 2 + 6);
    });
    const mat = new T.MeshStandardMaterial({
      map: game.boatTex,
      transparent: true,
      roughness: 0.6,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    for (const q of [-1, 1]) {
      const p = [],
        uv = [],
        ix = [];
      for (let i = 0; i <= 8; i++) {
        const t = 0.3 + i * 0.018;
        for (const v of [0, 1]) {
          const y = lerp(0.72, dy(t) - 0.3, v),
            e = (dy(t) - y) / (dy(t) - lerp(0.5, dy(t), 0.45)),
            l = min(1.6, e),
            x = l < 1 ? bm(t) * lerp(1, 0.93, l) : bm(t) * 0.93;
          p.push(q * (x + 0.035), y, Z(t, 0.5 * l));
          uv.push(q > 0 ? 1 - i / 8 : i / 8, v);
        }
        if (i < 8) {
          const a = i * 2;
          ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
      const n = new T.BufferGeometry();
      n.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      n.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      n.setIndex(ix);
      n.computeVertexNormals();
      o.add(new T.Mesh(n, mat));
    }
  }
  const t = new T.Group(),
    a = new Kit(),
    b = new Kit();
  a.cyl(0, 0.12, 0, 0.95, 1, 0.3, dk);
  a.add(new T.SphereGeometry(0.88, 16, 10, 0, 2 * PI, 0, PI / 2).scale(1, 1.15, 1.15), lt, 0, 0.25, 0.1);
  if (gk === 'laser') {
    b.cyl(0, 0, -1.5, 0.3, 0.3, 2.2, lt, -PI / 2);
    b.cyl(0, 0, -2.5, 0.4, 0.32, 0.4, dk, -PI / 2);
    b.add(new T.SphereGeometry(0.3, 12, 8), '#7ff0ff', 0, 0, -2.65);
  } else if (gk === 'cannon') {
    b.cyl(0, 0, -1.95, 0.15, 0.23, 3.2, dk, -PI / 2);
    b.cyl(0, 0, -3.5, 0.21, 0.21, 0.5, black, -PI / 2);
  } else if (gk === 'mg')
    for (let i = 0; i < 6; i++)
      b.cyl(cos((i * PI) / 3) * 0.14, sin((i * PI) / 3) * 0.14, -1.6, 0.045, 0.045, 2.4, black, -PI / 2);
  else b.cyl(0, 0, -1.75, 0.07, 0.11, 2.6, black, -PI / 2);
  b.cyl(0, 0, -0.7, gk === 'rapid' ? 0.17 : 0.3, gk === 'rapid' ? 0.17 : 0.3, 0.7, dk, -PI / 2);
  const gm = b.mesh(steel);
  gm.position.set(0, 0.75, 0);
  t.add(a.mesh(steel), gm);
  t.position.set(0, 1.75, -L * 0.25);
  o.add(t);
  o.scale.setScalar(f);
  return {
    o,
    turrets: [
      {
        g: t,
        bm: gm,
        rest: 0,
        rel: 0,
        xs: [0],
        len: 3,
        ok: false,
        fast: 3,
        kf: gk === 'cannon' ? 0.5 : gk === 'mg' ? 0.08 : 0.25,
        mz: gk === 'cannon' ? 0.8 : gk === 'mg' ? 0.25 : 0.42,
        snd: gk === 'cannon' ? 'gun' : 'mg',
      },
    ],
    L: s.L,
    B: s.B,
    funnel: null,
    eye: V(0, 3.7, -1.9),
    stat: s,
  };
}
