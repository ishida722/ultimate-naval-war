import * as T from 'three';
import { PI, V, atan2, cos, hypot, lerp, min, sin, smooth } from '../../core/util';
import { paint } from '../../render/textures';
import { glassM, steel } from '../../render/materials';
import { Kit, lines, oval } from '../kit';
import { buildTurrets } from '../turret';
import { buildHeli } from '../planes/helicopter';
import { buildPlane } from '../planes/index';
import { game } from '../../game/state';

// 現代の艦。maya=イージス護衛艦、mogami=多機能護衛艦、tenyoku=V字の滑走路を持つ架空の戦艦
export function buildModern({ s, o, k, wd, ln, free, beam, deckY, Z, col, dk, lt, black }) {
  const { L, B } = s,
    y = free,
    g = new Kit(),
    deck = '#3d464b',
    white = '#e8ecec',
    m = s.modern;
  // 角を落とした、上に向かって細くなる箱
  const blk = (z0, z1, w, y0, y1, c, top = 0.86, cut = 0.22, sh = 0) => {
    const d = z1 - z0,
      a = w / 2,
      e = min(w, d) * cut;
    k.prism(
      [
        [-a + e, -d / 2],
        [a - e, -d / 2],
        [a, -d / 2 + e],
        [a, d / 2 - e * 0.5],
        [a - e * 0.5, d / 2],
        [-a + e * 0.5, d / 2],
        [-a, d / 2 - e * 0.5],
        [-a, -d / 2 + e],
      ],
      y0,
      y1,
      c,
      top,
      0,
      (z0 + z1) / 2,
      sh,
    );
  };
  const vls = (z, nx, nz, q = 0.78) => {
    k.box(0, y + 0.2, z, nx * q + 0.4, 0.24, nz * q + 0.4, dk);
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++)
        k.box(
          (i - (nx - 1) / 2) * q,
          y + 0.34,
          z + (j - (nz - 1) / 2) * q,
          q * 0.8,
          0.08,
          q * 0.8,
          (i + j) % 2 ? lt : col,
        );
  };
  const win = (z, yy, w, d, n) => {
    for (let i = 0; i < n; i++)
      g.add(new T.BoxGeometry((w / n) * 0.8, 0.42, 0.08), '#fff', ((i - (n - 1) / 2) * w) / n, yy, z, -0.12);
    for (const q of [-1, 1]) g.add(new T.BoxGeometry(0.08, 0.42, d), '#fff', q * (w / 2 + 0.12), yy, z + d / 2 + 0.6);
  };
  const ciws = (x, yy, z, a = 0) => {
    k.cyl(x, yy + 0.3, z, 0.5, 0.55, 0.6, dk);
    k.cyl(x, yy + 1.15, z, 0.38, 0.38, 1.1, white);
    k.add(new T.SphereGeometry(0.38, 12, 8), white, x, yy + 1.7, z);
    k.cyl(x + sin(a) * 0.8, yy + 0.85, z - cos(a) * 0.8, 0.1, 0.1, 1.3, black, -PI / 2, -a);
  };
  const pan = (x, yy, z, ry, q = 1.7) => {
    const u = ry;
    k.cyl(
      x + Math.sign(x) * 0.28,
      yy,
      z + (cos(ry) > 0 ? -0.28 : 0.28),
      q / 2,
      q / 2,
      0.16,
      '#c3cacc',
      PI / 2 - 0.12,
      u,
    );
  };
  const heli = z => {
    const h = buildHeli();
    h.position.set(0, y + 0.05, z);
    h.scale.setScalar(0.72);
    o.add(h);
  };
  const pad = (z, r) => {
    k.box(0, y + 0.13, z, r * 2.35, 0.06, r * 2.9, deck);
    const ring = [];
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * 2 * PI;
      ring.push(
        [
          [cos(a) * r, y + 0.19, z + sin(a) * r],
          [cos(a) * (r - 0.18), y + 0.19, z + sin(a) * (r - 0.18)],
        ].reverse(),
      );
    }
    k.loft(ring, white);
    k.box(0, y + 0.19, z, 0.16, 0.03, r * 2.8, white);
    for (const q of [-1, 1]) k.box(0, y + 0.19, z + q * r * 1.35, r * 2.1, 0.03, 0.14, white);
  };
  let turrets, eye, fun, cells, runs;
  // 127mm砲
  const gun = (f, sc = 1) => {
      const q = new T.Group(),
        a = new Kit(),
        b = new Kit();
      a.cyl(0, -0.05, 0, 1.25, 1.35, 0.5, dk);
      a.prism(
        [
          [-0.5, -1.5],
          [0.5, -1.5],
          [1.15, -0.3],
          [1.15, 1.5],
          [-1.15, 1.5],
          [-1.15, -0.3],
        ],
        0.15,
        1.85,
        col,
        0.68,
        0,
        0,
        0.2,
      );
      const G = s.gun;
      if (G === 'laser') {
        b.cyl(0, 0, -2.2, 0.42, 0.5, 3.4, lt, -PI / 2);
        for (const z of [-1.2, -2.2, -3.2]) b.cyl(0, 0, z, 0.62, 0.62, 0.2, dk, -PI / 2);
        b.cyl(0, 0, -4, 0.66, 0.5, 0.6, dk, -PI / 2);
        b.add(new T.SphereGeometry(0.5, 14, 10), '#7ff0ff', 0, 0, -4.2);
      } else if (G === 'mg') {
        for (let i = 0; i < 6; i++)
          b.cyl(cos((i * PI) / 3) * 0.24, sin((i * PI) / 3) * 0.24, -2.4, 0.08, 0.08, 3.6, black, -PI / 2);
        for (const z of [-1, -2.6, -4]) b.cyl(0, 0, z, 0.36, 0.36, 0.18, dk, -PI / 2);
      } else {
        const w = G === 'cannon' ? 2 : 1;
        b.cyl(0, 0, -2.6, 0.12 * w, 0.17 * w, 4.2, dk, -PI / 2);
        b.cyl(0, 0, -0.9, 0.24 * w, 0.27 * w, 1.1, lt, -PI / 2);
        b.cyl(0, 0, -4.6, 0.16 * w, 0.16 * w, 0.35 * w, black, -PI / 2);
      }
      const bm = b.mesh(steel);
      bm.position.set(0, 0.95, -0.3);
      q.add(a.mesh(steel), bm);
      q.position.set(0, deckY(f + 0.5) + 0.2, f * L);
      q.scale.setScalar(sc);
      o.add(q);
      return {
        g: q,
        bm,
        rest: 0,
        rel: 0,
        xs: [0],
        len: 4.8 * sc,
        ok: false,
        fast: 2.6,
        kf: G === 'mg' ? 0.1 : G === 'cannon' ? 0.8 : 0.4,
        mz: G === 'mg' ? 0.35 : G === 'cannon' ? 1.1 : 0.6,
        snd: G === 'mg' ? 'mg' : 'gun',
      };
    },
    main = (f, sc) => {
      if (s.gun !== 'big') return [gun(f, sc)];
      const t = buildTurrets(o, [[f, (deckY(f + 0.5) - free) / 1.35]], 3, free, L, col, dk);
      t[0].g.scale.setScalar(0.74);
      t[0].len *= 0.74;
      return t;
    };
  if (m === 'zumwalt') {
    // ズムウォルト級: 上に向かって細くなる船体と、1つにまとめた上部構造
    turrets = [gun(-0.27, 1.15), gun(-0.175, 1.15)];
    turrets[1].g.position.y = y + 0.9;
    k.prism(oval(4.6, 5.4, 18, 0.6), y - 0.1, y + 0.8, col, 0.92, 0, -L * 0.175);
    const w = B * 0.72;
    blk(-L * 0.115, L * 0.215, w * 0.98, y, y + 4.4, col, 0.86, 0.2);
    blk(-L * 0.105, L * 0.12, w * 0.84, y + 4.3, y + 9.4, col, 0.7, 0.24);
    blk(-L * 0.07, L * 0.05, w * 0.5, y + 9.4, y + 10.7, lt, 0.8, 0.24);
    win(-L * 0.098, y + 6.4, 4.4, 5, 8);
    for (const [x, z, a] of [
      [-1.9, -6.5, 0.78],
      [1.9, -6.5, -0.78],
      [-1.95, 6.4, 2.36],
      [1.95, 6.4, -2.36],
    ])
      k.box(x, y + 7.7, z, 1.7, 1.7, 0.14, '#9aa5aa', 0, a);
    for (const q of [-1, 1]) {
      k.box(q * 2.42, y + 7.4, 0.6, 0.14, 1.9, 3.4, '#5b666d', 0, 0, q * 0.24);
      for (let i = 0; i < 7; i++) {
        k.box(q * w * 0.445, y + 0.2, -L * 0.36 + i * 1.05, 0.9, 0.22, 0.8, dk);
        k.box(q * w * 0.45, y + 0.2, L * 0.24 + i * 1.5, 0.8, 0.22, 1.1, dk);
      }
    }
    k.box(0, y + 10.8, 0.4, 1.8, 0.3, 3.4, black);
    k.cyl(0, y + 11.7, -2.6, 0.05, 0.14, 2, dk);
    k.box(0, y + 1.9, L * 0.215 + 0.04, 4.4, 3.2, 0.12, dk);
    pad(L * 0.345, 2.5);
    heli(L * 0.345);
    eye = V(0, y + 7, -L * 0.12);
    fun = V(0, y + 11, 0.4);
    cells = [-2, -1, 1, 2].map((x, i) => [x * 1.5, y + 1, -L * 0.33 + (i % 2) * 3]);
  } else if (m === 'kirov') {
    // キーロフ級: 前部に大きなミサイルの発射口が並ぶ大型の巡洋艦
    turrets = [gun(-0.12, 1.15), gun(0.27, 1.25)];
    turrets[0].g.position.y = y + 3.5;
    k.cyl(0, y + 1.7, -L * 0.12, 2, 2.4, 3.3, dk);
    turrets[1].g.rotation.y = turrets[1].rest = PI;
    k.box(0, y + 0.22, -L * 0.285, 7, 0.3, 12.4, dk);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 5; j++) {
        k.cyl((i - 1.5) * 1.62, y + 0.46, -L * 0.285 + (j - 2) * 2.35, 0.7, 0.76, 0.26, (i + j) % 2 ? lt : col);
        k.box((i - 1.5) * 1.62, y + 0.62, -L * 0.285 + (j - 2) * 2.35, 0.9, 0.07, 0.16, dk);
      }
    vls(-L * 0.4, 3, 4, 0.86);
    blk(-L * 0.085, L * 0.2, B * 0.86, y, y + 3, col, 0.97, 0.1);
    blk(-L * 0.08, L * 0.0, B * 0.78, y + 3, y + 6.2, col, 0.86, 0.22);
    win(-L * 0.078, y + 5.3, 5.6, 4, 9);
    blk(-L * 0.06, -L * 0.0, B * 0.56, y + 6.2, y + 9.4, col, 0.8, 0.24);
    blk(-L * 0.055, -L * 0.015, 3.6, y + 9.4, y + 12.8, lt, 0.72, 0.24);
    k.cyl(0, y + 15.2, -2.8, 0.16, 0.7, 5, col);
    for (const h of [13.2, 14.7, 16.2]) k.cyl(0, y + h, -2.8, 1.1 - (h - 13) * 0.12, 1.1 - (h - 13) * 0.12, 0.12, dk);
    k.box(0, y + 18, -2.8, 4.4, 2.2, 0.3, dk, -0.18);
    k.box(0, y + 18, -2.97, 4, 1.9, 0.06, '#3a4246', -0.18);
    k.cyl(0, y + 20, -2.6, 0.04, 0.08, 2.2, dk);
    blk(L * 0.02, L * 0.1, 4.8, y + 3, y + 8.6, col, 0.72, 0.2, 0.4);
    k.box(0, y + 8.8, L * 0.062, 2.8, 0.4, 3.4, black);
    for (const q of [-1, 1]) k.cyl(q * 0.7, y + 9.2, L * 0.064, 0.5, 0.56, 0.8, black);
    blk(L * 0.105, L * 0.185, B * 0.56, y + 3, y + 7, col, 0.84, 0.22);
    k.cyl(0, y + 9.2, L * 0.145, 0.2, 0.6, 4.6, col);
    k.box(0, y + 10.8, L * 0.145, 3.4, 1.9, 0.24, dk, 0.1);
    for (const [x, yy, z] of [
      [-2.1, 10, -5.2],
      [2.1, 10, -5.2],
      [0, 7.6, L * 0.115],
    ]) {
      k.cyl(x * 0.7, y + yy - 0.5, z, 0.9, 1, 1, dk);
      k.add(new T.SphereGeometry(1, 16, 10), white, x * 0.7, y + yy + 0.3, z);
    }
    for (const q of [-1, 1]) {
      ciws(q * 3.9, y + 3, -L * 0.06, -q * 0.6);
      ciws(q * 3.7, y + 3, L * 0.17, -q * 2.4);
      k.add(new T.SphereGeometry(0.6, 12, 8), white, q * 2.6, y + 6.9, L * 0.125);
      for (let i = 0; i < 5; i++) k.box(q * B * 0.43, y + 1.9, -L * 0.05 + i * 3.6, 0.1, 1, 2, dk);
      k.box(q * 3.6, y + 3.7, L * 0.05, 1, 1, 4.4, '#9a4a38');
    }
    blk(L * 0.2, L * 0.24, B * 0.6, y, y + 2.4, col, 0.94, 0.14);
    pad(L * 0.405, 2.9);
    heli(L * 0.405);
    eye = V(0, y + 6.5, -L * 0.088);
    fun = V(0, y + 9.8, L * 0.064);
    cells = [...Array(8)].map((_, i) => [((i % 4) - 1.5) * 1.62, y + 1, -L * 0.285 + (i > 3 ? 2.35 : -2.35)]);
  } else if (m === 'maya' || m === 'burke') {
    turrets = main(-0.335, 1);
    if (s.mis) vls(-L * 0.245, 8, 6, 0.66);
    // 艦橋。四方に八角形のレーダーを備える
    blk(-L * 0.19, L * 0.2, B * 0.95, y, y + 2.1, col, 0.97, 0.12);
    blk(-L * 0.175, -L * 0.01, B * 0.9, y + 2.1, y + 5.6, col, 0.84, 0.3, 0.1);
    blk(-L * 0.155, -L * 0.03, B * 0.66, y + 5.6, y + 7.4, lt, 0.86, 0.28, 0.1);
    win(-L * 0.151, y + 6.7, 4.1, 3.2, 7);
    k.box(0, y + 7.5, -L * 0.09, B * 0.62, 0.12, 5.6, dk);
    for (const [x, z, a] of [
      [-2.55, -9.35, 0.78],
      [2.55, -9.35, -0.78],
      [-2.7, -2.2, 2.36],
      [2.7, -2.2, -2.36],
    ])
      pan(x, y + 4.1, z, a, 2.1);
    ciws(0, y + 2.1, -L * 0.185);
    // マスト
    for (const q of [-1, 1]) k.cyl(q * 0.75, y + 10, -4, 0.1, 0.17, 5.6, dk, 0.1, 0, q * 0.12);
    k.cyl(0, y + 11, -3.4, 0.12, 0.2, 8, dk, 0.16);
    k.box(0, y + 10, -3.6, 5.2, 0.14, 0.3, dk);
    k.box(0, y + 11.6, -3.3, 3.6, 0.12, 0.24, dk);
    k.box(0, y + 9, -4.6, 2.4, 0.7, 0.2, black);
    k.add(new T.SphereGeometry(0.6, 14, 10), white, 0, y + 8.3, -6);
    for (const q of [-1, 1]) {
      k.add(new T.SphereGeometry(0.42, 12, 8), white, q * 2.3, y + 7.9, -4.4);
      k.cyl(q * 2.5, y + 11, -3.6, 0.03, 0.03, 2.2, dk);
    }
    // 煙突2本
    for (const z of [L * 0.035, L * 0.15]) {
      blk(z - 2.6, z + 2.6, 4.4, y + 2.1, y + 5.9, col, 0.72, 0.22, 0.3);
      k.box(0, y + 5.95, z + 0.3, 2.6, 0.3, 3, black);
      for (const q of [-1, 1]) k.cyl(q * 0.65, y + 6.2, z + 0.3, 0.42, 0.46, 0.8, black);
    }
    for (const q of [-1, 1])
      for (const j of [0, 1])
        k.cyl(q * 0.55, y + 3.3 + j * 0.75, L * 0.092 + (j - 0.5) * 0.2, 0.32, 0.32, 3.4, '#6a757a', PI / 2, q * 1.15);
    blk(L * 0.2, L * 0.3, B * 0.8, y, y + 3.5, col, 0.93, 0.14);
    vls(L * 0.2 + 0.1, 1, 1, 0.01);
    k.box(0, y + 1.6, L * 0.3 - 0.02, 3.6, 2.9, 0.12, dk);
    ciws(0, y + 3.5, L * 0.275, PI);
    k.cyl(0, y + 4.3, L * 0.225, 0.7, 0.7, 0.16, lt, PI / 2 - 0.5);
    pad(L * 0.395, 2.75);
    if (!s.nohel) heli(L * 0.395);
    eye = V(0, y + 7.3, -L * 0.165);
    fun = V(0, y + 6.6, L * 0.035);
    cells = [-2, -1, 0, 1, 2].map((x, i) => [x * 0.9, y + 1, -L * 0.245 + (i % 2 ? 1 : -1)]);
  } else if (m === 'tico') {
    // タイコンデロガ級: 前後に分かれた大きな箱形の上部構造
    turrets = [gun(-0.35, 1), gun(0.375, 1)];
    turrets[1].g.rotation.y = turrets[1].rest = PI;
    vls(-L * 0.265, 8, 6, 0.62);
    vls(L * 0.285, 8, 6, 0.62);
    blk(-L * 0.205, L * 0.235, B * 0.96, y, y + 2.3, col, 0.97, 0.1);
    blk(-L * 0.195, -L * 0.05, B * 0.94, y + 2.3, y + 7, col, 0.93, 0.12);
    blk(-L * 0.185, -L * 0.1, B * 0.7, y + 7, y + 8.6, lt, 0.9, 0.16);
    win(-L * 0.183, y + 7.9, 4.3, 3.6, 8);
    k.box(0, y + 8.7, -L * 0.14, B * 0.72, 0.14, 6, dk);
    blk(L * 0.075, L * 0.205, B * 0.9, y + 2.3, y + 6.4, col, 0.93, 0.12);
    k.box(0, y + 6.5, L * 0.14, B * 0.84, 0.12, 7.6, dk);
    pan(1.2, y + 5, -L * 0.195 - 0.02, 0, 2.5);
    k.cyl(B * 0.455, y + 5, -L * 0.13, 1.25, 1.25, 0.16, '#c3cacc', 0, 0, PI / 2 - 0.04);
    pan(-1.2, y + 5, L * 0.205 + 0.02, PI, 2.3);
    k.cyl(-B * 0.435, y + 4.8, L * 0.14, 1.15, 1.15, 0.16, '#c3cacc', 0, 0, PI / 2 + 0.04);
    for (const z of [-L * 0.012, L * 0.05]) {
      blk(z - 1.9, z + 1.9, 4.6, y + 2.3, y + 6.6, col, 0.8, 0.2);
      k.box(0, y + 6.7, z, 2.9, 0.3, 2.4, black);
      for (const q of [-1, 1]) k.cyl(q * 0.7, y + 7, z, 0.42, 0.48, 0.8, black);
    }
    for (const [z, h] of [
      [-L * 0.075, 9],
      [L * 0.092, 10],
    ]) {
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [0, 1.2],
      ])
        k.cyl(a * 0.6, y + 6.4 + h / 2 - 1, z + b * 0.6, 0.08, 0.13, h, dk, -b * 0.05, 0, a * 0.05);
      for (const q of [0.3, 0.55, 0.8]) k.box(0, y + 5.6 + h * q, z, 3.6 - q * 2, 0.12, 0.2, dk);
      k.cyl(0, y + 6 + h, z, 0.04, 0.07, 2.4, dk);
    }
    k.box(0, y + 11.6, -L * 0.075 - 0.6, 2.6, 1, 0.2, black, -0.12);
    k.box(0, y + 13, L * 0.092, 3.4, 1.5, 0.2, dk, -0.1);
    for (const [x, yy, z] of [
      [-1.6, 9.3, -L * 0.16],
      [1.6, 9.3, -L * 0.16],
      [0, 7.2, L * 0.18],
    ])
      k.add(new T.SphereGeometry(0.55, 14, 10), white, x, y + yy, z);
    for (const q of [-1, 1]) ciws(q * 3, y + 2.3, L * 0.03, -q * 1.5);
    k.box(0, y + 1.6, L * 0.235 + 0.03, 3.4, 2, 0.12, dk);
    pad(L * 0.445 - 2.6, 1.9);
    k.box(0, y + 0.1, L * 0.33, 0.1, 0.1, 0.1, dk);
    for (const q of [-1, 1])
      for (let i = 0; i < 4; i++)
        k.cyl(
          q * 0.5 + q * i * 0.0,
          y + 0.7 + i * 0.0,
          L * 0.472 - i * 0.55,
          0.2,
          0.2,
          2.4,
          '#6a757a',
          PI / 2 - 0.3,
          q * 1.2,
        );
    eye = V(0, y + 8.4, -L * 0.2);
    fun = V(0, y + 7.4, -L * 0.012);
    cells = [-2, -1, 0, 1, 2, 0].map((x, i) => [
      x * 0.85,
      y + 1,
      i < 3 ? -L * 0.265 + (i % 2 ? 1 : -1) : L * 0.285 + (i % 2 ? 1 : -1),
    ]);
  } else if (m === 'daring') {
    // デアリング級: 高い塔の上に丸いレーダーを載せる
    turrets = main(-0.33, 0.95);
    vls(-L * 0.235, 6, 8, 0.62);
    blk(-L * 0.175, L * 0.235, B * 1, y - 0.1, y + 3, col, 0.9, 0.16);
    blk(-L * 0.165, -L * 0.055, B * 0.88, y + 3, y + 6, col, 0.86, 0.22, 0.1);
    blk(-L * 0.155, -L * 0.075, B * 0.66, y + 6, y + 7.4, lt, 0.88, 0.24, 0.1);
    win(-L * 0.152, y + 6.9, 4, 3, 7);
    k.prism(
      [
        [-1.9, -2.1],
        [1.9, -2.1],
        [1.9, 2.1],
        [-1.9, 2.1],
      ],
      y + 6,
      y + 13.2,
      col,
      0.52,
      0,
      -L * 0.075,
    );
    k.cyl(0, y + 13.3, -L * 0.075, 1.35, 1.2, 0.3, dk);
    k.add(new T.SphereGeometry(1.45, 20, 14), '#e7ebea', 0, y + 14.4, -L * 0.075);
    for (const q of [-1, 1]) {
      k.box(q * 1.5, y + 10.4, -L * 0.075, 1.4, 0.12, 0.2, dk);
      k.cyl(q * 2.1, y + 11.2, -L * 0.075, 0.04, 0.05, 1.6, dk);
    }
    blk(-L * 0.012, L * 0.045, 4.2, y + 3, y + 7.2, col, 0.74, 0.22);
    k.box(0, y + 7.3, L * 0.016, 2.4, 0.3, 2, black);
    k.prism(
      [
        [-0.55, -0.55],
        [0.55, -0.55],
        [0.55, 0.55],
        [-0.55, 0.55],
      ],
      y + 3,
      y + 13,
      col,
      0.5,
      0,
      L * 0.075,
    );
    for (const h of [8.6, 10.4, 12]) k.box(0, y + h, L * 0.075, 3.6 - (h - 8) * 0.4, 0.12, 0.2, dk);
    blk(L * 0.105, L * 0.165, 3.4, y + 3, y + 6, col, 0.86, 0.16);
    k.box(0, y + 6.9, L * 0.135, 6.2, 1.7, 1.1, dk, -0.12);
    k.box(0, y + 6.9, L * 0.135 - 0.6, 5.8, 1.4, 0.08, '#3b464b', -0.12);
    blk(L * 0.17, L * 0.25, B * 0.82, y, y + 4, col, 0.94, 0.14);
    k.box(0, y + 1.7, L * 0.25 + 0.02, 4, 3, 0.12, dk);
    for (const q of [-1, 1]) {
      ciws(q * 3, y + 3, L * 0.035, -q * 1.5);
      k.box(q * B * 0.47, y + 1.4, L * 0.02, 0.1, 1.5, 5, dk);
      k.add(new T.SphereGeometry(0.5, 12, 8), white, q * 1.7, y + 7.8, -L * 0.1);
    }
    pad(L * 0.375, 2.7);
    heli(L * 0.375);
    eye = V(0, y + 7.2, -L * 0.17);
    fun = V(0, y + 7.9, L * 0.016);
    cells = [-2, -1, 0, 1, 2].map((x, i) => [x * 0.8, y + 1, -L * 0.235 + (i % 2 ? 1.4 : -1.4)]);
  } else if (m === 'mogami') {
    turrets = main(-0.32, 0.9);
    if (s.mis) vls(-L * 0.235, 4, 4, 0.72);
    // 平らな面でまとめた船体上部
    blk(-L * 0.19, L * 0.2, B * 1.0, y - 0.1, y + 3.2, col, 0.86, 0.24);
    blk(-L * 0.155, L * 0.03, B * 0.8, y + 3.2, y + 5.9, col, 0.8, 0.3, 0.2);
    win(-L * 0.145, y + 4.9, 3.6, 2.6, 5);
    blk(-L * 0.09, L * 0.02, B * 0.5, y + 5.9, y + 7.5, lt, 0.74, 0.24);
    for (const [x, z, a] of [
      [-1.25, -3.7, 0.6],
      [1.25, -3.7, -0.6],
      [-1.3, -0.4, 2.5],
      [1.3, -0.4, -2.5],
    ])
      pan(x, y + 6.75, z, a, 1.1);
    // 1本にまとめた塔の形のアンテナ
    k.cyl(0, y + 8.4, -1.7, 0.62, 0.95, 1.8, col);
    k.cyl(0, y + 11, -1.7, 0.3, 0.6, 3.6, lt);
    for (const h of [9.7, 10.8, 11.9]) k.cyl(0, y + h, -1.7, 0.72, 0.72, 0.12, dk);
    k.cyl(0, y + 13.6, -1.7, 0.08, 0.28, 1.8, white);
    blk(L * 0.06, L * 0.17, 3.6, y + 3.1, y + 5.4, col, 0.7, 0.2, 0.2);
    k.box(0, y + 5.5, L * 0.118, 2, 0.3, 2.6, black);
    k.box(0, y + 3.6, L * 0.185, 2.2, 0.9, 1.5, dk);
    for (let i = 0; i < 9; i++)
      k.box(((i % 3) - 1) * 0.6, y + 4.2, L * 0.185 + (((i / 3) | 0) - 1) * 0.42, 0.45, 0.3, 0.32, black);
    k.box(0, y + 1.55, L * 0.2 + 0.02, 3.2, 2.7, 0.12, dk);
    pad(L * 0.335, 2.55);
    heli(L * 0.335);
    for (const q of [-1, 1]) k.box(q * B * 0.46, y + 1.4, L * 0.05, 0.1, 1.4, 4.4, dk);
    eye = V(0, y + 5.9, -L * 0.155);
    fun = V(0, y + 6, L * 0.118);
    cells = [-1, 0, 1].map(x => [x * 0.9, y + 1, -L * 0.235]);
  } else {
    const H = 6,
      W = 7.4,
      A = V(3.9, H, L * 0.485),
      E = V(14, H, 0),
      dx = E.x - A.x,
      dz = E.z - A.z,
      n = hypot(dx, dz),
      px = ((-dz / n) * W) / 2,
      pz = ((dx / n) * W) / 2;
    if (s.gun && s.gun !== 'big') {
      turrets = [gun(-0.335, 1.2), gun(-0.225, 1.2)];
      turrets[1].g.position.y = y + 3.4;
    } else
      turrets = buildTurrets(
        o,
        [
          [-0.335, 0.35],
          [-0.225, 1.75],
        ],
        3,
        free,
        L,
        col,
        dk,
      );
    k.cyl(0, y + 1.7, -L * 0.225, 2.2, 2.6, 3.2, dk);
    cells = [];
    if (s.mis)
      for (const t of turrets) {
        const a = new Kit(4),
          b = new T.Group();
        a.cyl(0, 1.5, 0.55, 0.75, 0.9, 0.5, dk);
        for (const q of [-1, 1]) a.box(q * 1.5, 1.75, 0.6, 0.22, 0.8, 1.3, dk);
        t.g.add(a.mesh(steel));
        const u = new Kit(4);
        u.box(0, 0, 0, 2.7, 1.15, 3, lt);
        u.box(0, -0.62, 0.2, 1.6, 0.2, 2, dk);
        u.box(0, 0.6, -0.9, 2.8, 0.1, 0.3, '#d9a321');
        u.box(0, 0, -1.52, 2.5, 1, 0.1, black);
        for (let i = 0; i < 8; i++) {
          const x = ((i % 4) - 1.5) * 0.62,
            h = ((i / 4) | 0) * 0.5 - 0.25;
          u.cyl(x, h, -1.56, 0.23, 0.23, 0.1, '#c9d0d2', PI / 2);
          u.cyl(x, h, -1.62, 0.1, 0.17, 0.16, '#c23b2e', -PI / 2);
        }
        for (let i = 0; i < 4; i++) u.cyl((i - 1.5) * 0.62, 0, 1.55, 0.2, 0.24, 0.2, black, PI / 2);
        b.add(u.mesh(steel));
        b.position.set(0, 2.45, 0.5);
        b.rotation.x = 0.3;
        t.g.add(b);
        t.pod = b;
        for (let i = 0; i < 4; i++) cells.push(() => b.localToWorld(V((i - 1.5) * 0.62, i % 2 ? 0.25 : -0.25, -2)));
      }
    if (s.mis) cells = [0, 4, 1, 5, 2, 6, 3, 7].map(i => cells[i]);
    // 艦橋と煙突
    blk(-L * 0.165, L * 0.13, B * 0.9, y, y + 3.8, col, 0.97, 0.16);
    blk(-L * 0.155, -L * 0.015, 7.6, y + 3.8, y + 8, col, 0.82, 0.28, 0.15);
    blk(-L * 0.14, -L * 0.03, 5.4, y + 8, y + 10, lt, 0.86, 0.28, 0.1);
    win(-L * 0.139, y + 9.2, 4, 3.4, 7);
    k.box(0, y + 10.1, -L * 0.085, 5.2, 0.14, 6.4, dk);
    for (const [x, z, a] of [
      [-2.6, -10.35, 0.78],
      [2.6, -10.35, -0.78],
      [-2.7, -2.6, 2.36],
      [2.7, -2.6, -2.36],
    ])
      pan(x, y + 6.2, z, a, 2.4);
    k.cyl(0, y + 13, -5.4, 0.55, 1.05, 6, col);
    for (const h of [12, 13.7, 15.2]) k.cyl(0, y + h, -5.4, 1.15, 1.15, 0.14, dk);
    k.cyl(0, y + 17.6, -5.4, 0.07, 0.2, 3.4, dk);
    k.box(0, y + 14.5, -5.4, 5.6, 0.14, 0.3, dk);
    k.add(new T.SphereGeometry(0.7, 14, 10), white, 0, y + 10.8, -8.3);
    for (const q of [-1, 1]) k.add(new T.SphereGeometry(0.5, 12, 8), white, q * 1.8, y + 10.6, -3.6);
    blk(1.2, 8, 4.6, y + 3.8, y + 8.6, col, 0.74, 0.22, 0.5);
    k.box(0, y + 8.7, 5.1, 2.7, 0.3, 4, black);
    for (const q of [-1, 1]) k.cyl(q * 0.7, y + 9, 5.1, 0.5, 0.55, 0.9, black);
    for (const q of [-1, 1]) {
      ciws(q * 3.6, y + 3.8, -L * 0.15, -q * 0.5);
      ciws(q * 3.4, y + 3.8, L * 0.02, -q * 1.5);
    }
    // 格納庫と、船体から滑走路を支える張り出し
    k.prism(
      [
        [-B * 0.47, L * 0.02],
        [B * 0.47, L * 0.02],
        [B * 0.44, L * 0.49],
        [-B * 0.44, L * 0.49],
      ],
      y - 0.2,
      H - 0.3,
      col,
    );
    k.box(0, y + 1.7, L * 0.49 + 0.05, 6, 2.4, 0.14, black);
    const zz = [0, 0.12, 0.25, 0.4, 0.6, 0.8, 1];
    for (const q of [-1, 1]) {
      const ring = (i, u, top) => {
        const cx = lerp(A.x, E.x, u),
          cz = lerp(A.z, E.z, u);
        return top
          ? [q * (cx + px * 0.94), H - 0.4, cz + pz * 0.94]
          : [q * B * 0.46, lerp(1.1, 2.6, u), lerp(A.z - 0.4, L * 0.035, u)];
      };
      k.loft(
        zz.map((u, i) => [ring(i, u, 0), ring(i, u, 1)]),
        col,
      );
      const e = [
        [A.x - px, A.z - pz],
        [A.x + px, A.z + pz],
        [E.x + px, E.z + pz],
        [E.x - px, E.z - pz],
      ].map(([x, z]) => [q * x, z]);
      k.prism(q > 0 ? e : e.reverse(), H - 0.45, H, deck);
      k.loft(
        [
          [
            [q * B * 0.46, 2.6, L * 0.035],
            [q * (E.x - px), H - 0.44, E.z - pz],
            [q * (E.x + px), H - 0.44, E.z + pz],
          ],
          [
            [q * B * 0.46, 2.5, L * 0.036],
            [q * B * 0.46, H - 0.44, L * 0.036],
            [q * B * 0.46, H - 0.44, L * 0.036],
          ],
        ],
        dk,
      );
      // 滑走路の白線、縁の線、番号、甲板の端の灯
      const at = (u, v, up = 0.03) => [q * (lerp(A.x, E.x, u) + px * v), H + up, lerp(A.z, E.z, u) + pz * v],
        strip = (u0, u1, v0, v1, c, up) => {
          const a = [at(u0, v0, up), at(u0, v1, up)],
            b = [at(u1, v0, up), at(u1, v1, up)];
          k.loft(q < 0 ? [a, b] : [b, a], c);
        };
      for (let i = 0; i < 9; i++) strip(0.07 + i * 0.1, 0.125 + i * 0.1, -0.04, 0.04, white, 0.04);
      for (const v of [-0.86, 0.8]) strip(0.02, 0.98, v, v + 0.06, white, 0.04);
      strip(0.955, 0.985, -0.8, 0.8, '#d9a321', 0.045);
      strip(0.015, 0.04, -0.8, 0.8, white, 0.045);
      for (let i = 0; i < 5; i++) strip(0.05, 0.12, -0.62 + i * 0.27, -0.5 + i * 0.27, white, 0.045);
      strip(0.36, 0.385, -0.6, 0.6, '#8b9499', 0.04);
      for (let i = 0; i < 14; i++) {
        const p = at(i / 13, 0.97);
        k.box(p[0], H + 0.08, p[2], 0.14, 0.14, 0.14, i % 2 ? '#ffd98a' : '#9fe3ff');
      }
      for (let i = 0; i < 13; i++) {
        const a = at(i / 13, 1),
          b = at((i + 1) / 13, 1);
        ln.push(
          a[0],
          H - 0.1,
          a[2],
          a[0] + q * 0.8,
          H - 0.5,
          a[2],
          a[0] + q * 0.8,
          H - 0.5,
          a[2],
          b[0] + q * 0.8,
          H - 0.5,
          b[2],
        );
      }
    }
    k.prism(
      [
        [-3.9, L * 0.47],
        [-9.4, L * 0.075],
        [9.4, L * 0.075],
        [3.9, L * 0.47],
      ].reverse(),
      H - 0.46,
      H - 0.01,
      '#465056',
    );
    k.box(0, H + 0.02, L * 0.13, 8, 0.04, 0.16, '#d9a321');
    // 駐機中の機体と作業車
    const jet = (x, z, a) => {
      const p = buildPlane(s.jet, false);
      p.flames.forEach(f => (f.visible = false));
      p.o.position.set(x, H + 0.72, z);
      p.o.scale.setScalar(0.56);
      p.o.rotation.y = a;
      o.add(p.o);
    };
    jet(-2.7, L * 0.175, 0.32);
    jet(2.7, L * 0.175, -0.32);
    jet(0, L * 0.255, 0);
    k.box(0.9, H + 0.35, L * 0.315, 0.8, 0.5, 1.4, '#d9a321');
    k.box(-1, H + 0.35, L * 0.32, 0.8, 0.5, 1.4, white);
    runs = [1, -1].map(q => {
      const a = V(q * lerp(A.x, E.x, 0.1), H, lerp(A.z, E.z, 0.1)),
        b = V(q * lerp(A.x, E.x, 0.97), H, lerp(A.z, E.z, 0.97));
      return { a, b, yaw: atan2(-(b.x - a.x), -(b.z - a.z)) };
    });
    eye = V(0, y + 9.9, -L * 0.15);
    fun = V(0, y + 9.6, 5.1);
  }
  const num = s.num ?? { maya: '179', mogami: '1', tenyoku: '88', burke: '51', zumwalt: '1000', kirov: '099' }[m];
  if (num !== '') {
    game.boatTex?.dispose();
    game.boatTex = paint(256, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.font = '900 112px "Saira Condensed","Arial Narrow",sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#0009';
      c.fillText(num, w / 2 + 5, h / 2 + 10);
      c.fillStyle = '#f4f6f6';
      c.fillText(num, w / 2, h / 2 + 6);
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
        ix = [],
        W = 4.6 / L;
      for (let i = 0; i <= 8; i++) {
        const t = 0.11 + (i / 8) * W,
          b = beam(t),
          f = lerp(0.42, 0.97, smooth(0, 0.3, t)),
          Y = deckY(t),
          y2 = lerp(0.45, Y, 0.25);
        for (const v of [0, 1]) {
          const e = lerp(0.92, 0.12, v),
            y = lerp(Y, y2, e);
          const z6 = lerp(0.45, Y, 0.6),
            x =
              y > z6
                ? lerp(b * lerp(f, 1, 0.72), b, (y - z6) / (Y - z6))
                : lerp(b * lerp(f, 1, 0.3), b * lerp(f, 1, 0.72), (y - y2) / (z6 - y2));
          p.push(q * (x + 0.05), y, Z(t, 0.75 * e));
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
  k.cyl(0, deckY(0) + 1, -L * 0.485, 0.04, 0.05, 2.2, dk);
  if (m !== 'tenyoku') k.cyl(0, y + 1.3, L * 0.49, 0.04, 0.05, 2.6, dk, 0.2);
  o.add(k.mesh(steel), wd.mesh(steel), lines(ln), g.mesh(glassM));
  o.children.find(c => c.isLineSegments).castShadow = false;
  const sz = s.len ? s.len / L : 1;
  o.scale.setScalar(sz);
  return { o, turrets, L: L * sz, B: B * sz, funnel: fun, eye, vls: cells, runs, stat: s };
}
