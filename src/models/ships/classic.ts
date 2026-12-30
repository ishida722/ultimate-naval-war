import * as T from 'three';
import { PI, V, lerp, min } from '../../core/util';
import { steel, wood } from '../../render/materials';
import { lines, oval } from '../kit';
import { buildTurrets } from '../turret';

// 世界の有名な軍艦。船ごとの配置を SHIPS の cl で指定する
// tur=主砲塔 [前後の位置, 高さ, 後ろ向き, 左右, 砲の数, 大きさ]、sup=上部構造 [位置, 幅, 長さ, 高さ]、tw=艦橋 [種類, 位置]、fun=煙突 [位置, 横の半径, 前後の半径, 高さ, 傾き]
export function buildClassic({ s, o, k, wd, ln, free, beam, deckY, Z, col, dk, lt, black }) {
  const { L, B, cl } = s,
    y = free,
    g = cl.s || 1;
  let y0 = y,
    eye,
    top;
  for (const [f, w, l, h] of cl.sup) {
    k.prism(oval(w, l, 18, 0.7), y0, y0 + h, col, 0.97, 0, f * L);
    k.prism(oval(w * 1.05, l * 1.02, 18, 0.7), y0 + h - 0.06, y0 + h + 0.06, dk, 1, 0, f * L);
    y0 += h;
  }
  const [kind, tf] = cl.tw,
    tz = tf * L,
    dir = (yy, z, w = 4) => {
      k.cyl(0, yy + 0.4, z, 0.7 * g, 0.8 * g, 0.8, lt);
      k.box(0, yy + 0.75, z, w, 0.36, 0.42, col);
      for (const q of [-1, 1]) k.box(q * w * 0.5, yy + 0.75, z, 0.4, 0.5, 0.56, dk);
    },
    plat = (yy, z, w, d = w) => k.prism(oval(w, d), yy, yy + 0.13, dk, 1, 0, z),
    glass = (yy, z, w) => k.box(0, yy, z, w, 0.3, 0.12, black),
    yard = (yy, z, w) => k.box(0, yy, z, w, 0.09, 0.09, dk);
  const mast = (z, h, r = 0.1, lean = 0.03) => {
    k.cyl(0, y0 + h / 2, z, r * 0.55, r, h, dk, lean);
    yard(y0 + h * 0.72, z, h * 0.34);
    yard(y0 + h * 0.86, z, h * 0.22);
  };
  if (kind === 'spot') {
    // 司令塔、箱形の艦橋、三脚マストの上の大きな見張り台
    k.cyl(0, y0 + 1, tz - 3.6, 1.1, 1.25, 2.2, lt);
    k.box(0, y0 + 1.7, tz - 4.7, 1.3, 0.2, 0.12, black);
    dir(y0 + 2.1, tz - 3.6, 3.6);
    k.prism(oval(4.2, 4.4, 14, 0.6), y0, y0 + 2.6, col, 0.94, 0, tz);
    plat(y0 + 2.55, tz, 4.8, 4.6);
    k.prism(oval(3.4, 3.4, 14, 0.6), y0 + 2.6, y0 + 4.6, lt, 0.92, 0, tz);
    glass(y0 + 3.8, tz - 1.68, 2.4);
    plat(y0 + 4.55, tz, 3.9, 3.6);
    k.cyl(0, y0 + 7.2, tz + 0.2, 0.2, 0.3, 5.4, dk);
    for (const q of [-1, 1]) k.cyl(q * 0.85, y0 + 6.6, tz + 1.4, 0.14, 0.2, 6.8, dk, -0.16, 0, q * 0.13);
    k.prism(oval(2.9, 2.6, 12, 0.7), y0 + 9.4, y0 + 11, col, 0.95, 0, tz + 0.2);
    glass(y0 + 10.4, tz - 1.05, 1.9);
    plat(y0 + 11, tz + 0.2, 3.1, 2.8);
    k.cyl(0, y0 + 11.5, tz + 0.2, 0.5, 0.6, 0.8, lt);
    k.box(0, y0 + 11.7, tz + 0.2, 2.4, 0.24, 0.3, col);
    k.cyl(0, y0 + 14.4, tz + 0.6, 0.05, 0.1, 5.2, dk);
    yard(y0 + 13.4, tz + 0.6, 4);
    top = y0 + 16;
    eye = V(0, y0 + 5.2, tz - 2.4);
  } else if (kind === 'block') {
    // 平らな壁の、塔のような艦橋
    const w = cl.tw[2] || 4.4,
      d = cl.tw[3] || 5,
      h = cl.tw[4] || 6;
    k.prism(
      [
        [-w * 0.36, -d / 2],
        [w * 0.36, -d / 2],
        [w / 2, -d * 0.3],
        [w / 2, d / 2],
        [-w / 2, d / 2],
        [-w / 2, -d * 0.3],
      ],
      y0,
      y0 + h,
      col,
      0.9,
      0,
      tz,
    );
    for (let i = 1; i < 4; i++) {
      glass(y0 + (h * i) / 4, tz - d * 0.47 + i * 0.05, w * 0.6);
      for (const q of [-1, 1]) k.box(q * w * 0.475, y0 + (h * i) / 4, tz, 0.12, 0.26, d * 0.6, black);
    }
    k.box(0, y0 + h + 0.05, tz, w * 1.12, 0.14, d * 0.95, dk);
    k.box(0, y0 + h + 0.8, tz - d * 0.08, w * 0.78, 1.5, d * 0.62, lt);
    glass(y0 + h + 1.05, tz - d * 0.4, w * 0.66);
    k.box(0, y0 + h + 1.6, tz - d * 0.08, w * 0.9, 0.12, d * 0.7, dk);
    dir(y0 + h + 1.6, tz - d * 0.12, 3.4);
    for (const q of [-1, 1]) {
      k.cyl(q * w * 0.42, y0 + h + 0.6, tz + d * 0.3, 0.42, 0.5, 1, lt);
      k.box(q * w * 0.42, y0 + h + 1.2, tz + d * 0.3, 0.9, 0.4, 0.4, col);
    }
    k.cyl(0, y0 + h + 4, tz + d * 0.62, 0.14, 0.24, 8.4, dk);
    for (const q of [-1, 1]) k.cyl(q * 0.75, y0 + h + 2.4, tz + d * 0.8, 0.1, 0.15, 5.6, dk, -0.1, 0, q * 0.13);
    k.box(0, y0 + h + 6, tz + d * 0.6, 2.2, 0.8, 0.12, black);
    yard(y0 + h + 7.2, tz + d * 0.62, 3.6);
    top = y0 + h + 8;
    eye = V(0, y0 + h + 1.4, tz - d * 0.6);
  } else if (kind === 'cyl') {
    // 円筒を重ねた塔に、測距儀を2段で載せる
    k.prism(oval(4.4, 5.2, 16, 0.7), y0, y0 + 2.4, col, 0.94, 0, tz);
    plat(y0 + 2.4, tz, 5, 5);
    k.cyl(0, y0 + 4.4, tz, 1.55, 1.85, 4, col);
    glass(y0 + 3.6, tz - 1.75, 2);
    for (const [h, w] of [
      [4.2, 4.4],
      [6.2, 3.8],
    ])
      plat(y0 + h, tz, w, w * 0.92);
    k.cyl(0, y0 + 7.4, tz, 1.2, 1.4, 2.2, lt);
    glass(y0 + 7.4, tz - 1.3, 1.5);
    plat(y0 + 8.4, tz, 3.2);
    dir(y0 + 8.5, tz, 4.4);
    k.cyl(0, y0 + 9.7, tz, 0.9, 0.95, 0.7, col);
    dir(y0 + 10, tz, 3);
    k.cyl(0, y0 + 12.6, tz + 0.6, 0.05, 0.1, 4, dk);
    yard(y0 + 12.6, tz + 0.6, 2.6);
    for (const q of [-1, 1]) k.box(q * 1.9, y0 + 4.7, tz - 0.4, 0.5, 0.6, 0.7, dk);
    top = y0 + 14;
    eye = V(0, y0 + 8.2, tz - 2.2);
  } else if (kind === 'pagoda') {
    // 何段も重なった艦橋
    const n = 7;
    for (let i = 0; i < n; i++) {
      const w = 2.9 * (1 - i * 0.07),
        yy = y0 + i * 1.3,
        z = tz + i * 0.08;
      k.prism(oval(w, w * 1.15, 12, 0.7), yy, yy + 1.3, i % 2 ? lt : col, 0.93, 0, z);
      k.prism(oval(w * (i % 2 ? 1.55 : 1.25), w * (i % 2 ? 1.5 : 1.3)), yy + 1.2, yy + 1.32, dk, 1, 0, z);
      k.box(0, yy + 0.8, z - w * 0.56, w * 0.62, 0.26, 0.12, black);
      for (const q of [-1, 1]) k.box(q * w * 0.6, yy + 1.55, z, 0.28, 0.34, 0.45, dk);
    }
    for (const q of [-1, 1]) k.cyl(q * 1.25, y0 + 4.4, tz + 1.7, 0.13, 0.17, 9.4, dk, -0.12, 0, q * 0.11);
    dir(y0 + 9.1, tz + 0.5, 4.2);
    k.cyl(0, y0 + 12, tz + 1, 0.05, 0.1, 4.4, dk);
    yard(y0 + 12.2, tz + 1, 3);
    top = y0 + 13.5;
    eye = V(0, y0 + 8, tz - 2.2);
  } else if (kind === 'german') {
    k.prism(oval(3.4, 4.4, 14, 0.6), y0, y0 + 2.3, col, 0.94, 0, tz);
    plat(y0 + 2.25, tz - 0.2, 4.8, 3.6);
    k.prism(oval(2.3, 2.7), y0 + 2.3, y0 + 5.8, col, 0.88, 0, tz);
    glass(y0 + 4.9, tz - 1.3, 1.6);
    plat(y0 + 4, tz, 3.6, 3);
    plat(y0 + 5.8, tz, 3.4, 2.8);
    k.prism(oval(1.8, 2), y0 + 5.9, y0 + 7.2, lt, 0.92, 0, tz);
    dir(y0 + 7.2, tz, 4);
    k.box(0, y0 + 8.6, tz - 0.35, 1.7, 0.9, 0.12, black);
    k.cyl(0, y0 + 10, tz + 0.9, 0.06, 0.11, 5.4, dk);
    yard(y0 + 10.6, tz + 0.9, 2.8);
    top = y0 + 12;
    eye = V(0, y0 + 7, tz - 2.2);
  } else {
    // 小さな艦橋と1本のマスト
    const w = 2.7 * g;
    k.prism(oval(w, 3 * g, 12, 0.6), y0, y0 + 1.7 * g, col, 0.96, 0, tz);
    k.box(0, y0 + 1.72 * g, tz, w * 1.9, 0.12, 2 * g, dk);
    k.prism(oval(w * 0.86, 2 * g, 12, 0.6), y0 + 1.7 * g, y0 + 3 * g, lt, 0.95, 0, tz - 0.2);
    glass(y0 + 2.5 * g, tz - 1.2 * g, w * 0.62);
    k.box(0, y0 + 3.05 * g, tz - 0.2, w * 1.02, 0.1, 2.2 * g, dk);
    if (cl.dir) dir(y0 + 3.1 * g, tz - 0.2, 2.4 * g);
    for (const q of [-1, 1]) k.box(q * w * 0.9, y0 + 1.98 * g, tz, 0.24, 0.5, 0.5, dk);
    const h = cl.mh || 11;
    for (const f of cl.poles || [tf + 0.05]) {
      k.cyl(0, y0 + h / 2, f * L, 0.12 * g, 0.24 * g, h, cl.buff || dk, 0.03);
      if (cl.tops)
        for (const q of [0.45, 0.66]) {
          k.cyl(0, y0 + h * q, f * L, 0.75, 0.6, 0.5, lt);
          k.cyl(0, y0 + h * q + 0.32, f * L, 0.82, 0.82, 0.1, dk);
        }
      yard(y0 + h * 0.8, f * L, 4.4 * g);
      yard(y0 + h * 0.93, f * L, 2.8 * g);
    }
    top = y0 + h;
    eye = V(0, y0 + 3.6 * g, tz - 1.8 * g);
  }
  // 煙突
  let fun;
  cl.fun.forEach(([f, a, b, h, t = 0, cap = 1], i) => {
    const R = (yy, m) => {
      const p = oval(a * 2 * m, b * 2 * m, 18, 1);
      return p.concat([p[0]]).map(([u, v]) => [u, yy, v + f * L + (yy - y0) * t]);
    };
    const c = cl.fc || col;
    k.loft([R(y0 - 0.3, 1.14), R(y0 + 0.7, 1), R(y0 + h, 0.96)], c);
    k.loft(
      [R(y0 + h - 0.9, 0.985), R(y0 + h + 0.08, 1.02), R(y0 + h + 0.08, 0.86), R(y0 + h - 1.3, 0.82)],
      cap ? black : c,
    );
    k.prism(oval(a * 1.7, b * 1.7, 16, 1), y0 + h - 0.75, y0 + h - 0.65, '#0b0d0e', 1, 0, f * L + h * t);
    for (const q of [-1, 1])
      k.cyl(q * (a * 0.6 + 0.1), y0 + h * 0.46, f * L + b * 0.9 + h * t * 0.5, 0.07, 0.07, h * 0.9, dk, t);
    if (!i) fun = V(0, y0 + h + 0.4, f * L + h * t);
  });
  // 後部の艦橋とマスト
  if (cl.aft) {
    const az = cl.aft * L;
    k.prism(oval(2.8 * g, 3.2 * g), y0, y0 + 2.2 * g, col, 0.92, 0, az);
    plat(y0 + 2.2 * g, az, 3.2 * g);
    dir(y0 + 2.3 * g, az, 2.8 * g);
  }
  if (cl.mast) mast(cl.mast[0] * L, cl.mast[1]);
  if (cl.mast)
    ln.push(
      0,
      y0 + cl.mast[1] * 0.9,
      cl.mast[0] * L,
      0,
      top - 1.6,
      tz + 1,
      0,
      y0 + cl.mast[1] * 0.9,
      cl.mast[0] * L,
      0,
      free + 0.7,
      L * 0.48,
    );
  ln.push(0, top - 1.4, tz, 0, deckY(0) + 1.4, -L * 0.48);
  // 両舷の副砲、対空砲、小艇
  const [a0, a1] = cl.side || [-0.12, 0.16];
  for (const q of [-1, 1]) {
    const n = cl.sec ?? 5;
    for (let i = 0; i < n; i++) {
      const z = lerp(a0, a1, n > 1 ? i / (n - 1) : 0.5) * L,
        x = q * min(beam(z / L + 0.5) * 0.8, B * 0.4);
      if (cl.cas) {
        k.cyl(q * (beam(z / L + 0.5) * 0.985), 1.45, z, 0.42, 0.42, 0.6, dk, 0, 0, PI / 2);
        k.cyl(q * (beam(z / L + 0.5) + 0.65), 1.5, z, 0.07, 0.1, 1.7, black, 0, 0, -q * 1.45);
      } else {
        k.cyl(x, free + 0.25, z, 0.6, 0.66, 0.5, dk);
        k.prism(oval(1.2, 1.4, 8, 0.6), free + 0.45, free + 1.25, col, 0.8, x, z);
        for (const e of [-0.18, 0.18]) k.cyl(x + q * 1.05, free + 1.25, z + e, 0.055, 0.07, 1.6, black, 0, 0, -q * 1.2);
      }
      if (!cl.few) {
        const u = q * B * 0.2;
        k.cyl(u, y0 + 0.35, z + 1.1, 0.3, 0.34, 0.5, lt);
        for (const e of [-0.1, 0.1]) k.cyl(u + q * 0.4, y0 + 0.8, z + 1.1 + e, 0.03, 0.03, 1, black, 0, 0, -q * 0.8);
      }
    }
    for (const f of cl.boats || [0.1])
      k.loft(
        [
          [-1.5, 0.5],
          [-1, 0.95],
          [1, 1],
          [1.6, 0.75],
        ].map(([d, w]) =>
          [
            [-w * 0.5, 0.6, 0],
            [-w * 0.32, 0, 0],
            [w * 0.32, 0, 0],
            [w * 0.5, 0.6, 0],
          ].map(p => [p[0] + q * B * 0.31, p[1] + (cl.by ?? y0) + 0.12, d * 1.1 + f * L]),
        ),
        '#c9c6b6',
      );
  }
  // 魚雷発射管
  if (s.tor)
    for (const f of cl.tt) {
      k.cyl(0, free + 0.35, f * L, 0.8, 0.9, 0.6, dk);
      k.box(0, free + 1, f * L, 1.9, 0.7, 1.5, col);
      for (let i = 0; i < 4; i++) k.cyl((i - 1.5) * 0.42, free + 0.95, f * L - 0.4, 0.19, 0.19, 4, '#59646a', PI / 2);
    }
  if (cl.crest)
    k.add(new T.SphereGeometry(0.42, 12, 8).scale(1, 1, 0.3), '#e0b43c', 0, deckY(0) - 0.9, Z(0, 0.35) - 0.15);
  k.cyl(0, free + 2, L * 0.46, 0.05, 0.08, 3.4, dk, 0.2);
  o.add(k.mesh(steel), wd.mesh(cl.steel ? steel : wood), lines(ln));
  o.children[2].castShadow = false;
  return { o, turrets: buildTurrets(o, cl.tur, 2, free, L, col, dk), L, B, funnel: fun, eye, stat: s };
}
