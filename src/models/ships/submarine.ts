import { buildTurrets } from '../turret';
import * as T from 'three';
import { PI, V, cos, lerp, max, sin } from '../../core/util';
import { SHIPS } from '../../data/ships';
import { steel } from '../../render/materials';
import { Kit, lines, oval, shade } from '../kit';

// 潜水艦。fat=現代の丸い船体、それ以外は甲板のある昔の船体
export function buildSub(name, foe, own) {
  const s = { ...SHIPS[name], ...own },
    { L, B } = s,
    o = new T.Group(),
    k = new Kit(5),
    col = foe ? '#5b4038' : s.color,
    dk = shade(col, 0.66),
    lt = shade(col, 1.3),
    low = foe ? '#4a1c18' : s.low || dk,
    black = '#14181a',
    R = B / 2,
    H = s.hh || 1,
    c = s.kind,
    old = !s.fat,
    yc = old ? -1 : -0.9,
    ln = [];
  const rad = t =>
      t < 0.17
        ? Math.sqrt(max(0, 1 - ((0.17 - t) / 0.17) ** 2))
        : t > 0.58
          ? max(0.05, 1 - ((t - 0.58) / 0.42) ** (old ? 1.7 : 2) * 0.95)
          : 1,
    st = Array.from({ length: 45 }, (_, i) => i / 44),
    Z = t => -L / 2 + t * L;
  const arc = (a, b, f = 1) =>
    st.map(t =>
      Array.from({ length: 13 }, (_, i) => {
        const q = lerp(a, b, i / 12),
          r = max(0.03, rad(t) * f);
        return [cos(q) * R * r, sin(q) * R * H * r + yc + (old ? 0 : -(1 - rad(t)) * R * 0.12), Z(t)];
      }),
    );
  k.loft(arc(-0.12, PI + 0.12), col);
  k.loft(arc(PI + 0.12, 2 * PI - 0.12), low);
  let top = yc + R * H;
  if (old) {
    // 甲板のある上部構造。艦首は上に反る
    const w = t =>
        R * 0.62 * (t < 0.3 ? max(0.02, sin(((t / 0.3) * PI) / 2) ** 0.9) : 1 - 0.8 * max(0, (t - 0.6) / 0.4) ** 1.6),
      y = t => top + 0.75 + 1.1 * max(0, 1 - t / 0.3) ** 2;
    for (const q of [-1, 1])
      k.loft(
        st.map(t => [
          [q * w(t), y(t), Z(t) - 0.6 * (1 - t)],
          [q * w(t) * 1.06, top - 0.5 - (t < 0.1 ? 1.6 * (1 - t / 0.1) : 0) - (t > 0.8 ? (t - 0.8) * 5 : 0), Z(t)],
        ]),
        col,
      );
    k.loft(
      st.map(t => [
        [-w(t), y(t), Z(t) - 0.6 * (1 - t)],
        [w(t), y(t), Z(t) - 0.6 * (1 - t)],
      ]),
      '#4a4a42',
    );
    top += 0.75;
    for (const q of [-1, 1])
      for (let i = 2; i < 42; i++) {
        const a = st[i],
          b = st[i + 1],
          x = q * w(a) * 0.96;
        ln.push(x, y(a) + 0.85, Z(a), q * w(b) * 0.96, y(b) + 0.85, Z(b), x, y(a), Z(a), x, y(a) + 0.85, Z(a));
        if (i % 2) k.box(q * w(a) * 1.05, y(a) - 0.45, Z(a), 0.06, 0.16, 0.6, black);
      }
  } else for (let i = 0; i < 7; i++) k.cyl(0, top - 0.02, -L * 0.3 + i * L * 0.09, 0.42, 0.42, 0.06, dk);
  // 艦橋の塔（セイル）
  const sz = s.sz * L,
    sh = s.sh,
    sl = s.sl,
    sw = s.sw,
    pl = (a, b) =>
      Array.from({ length: 18 }, (_, i) => {
        const q = (i / 18) * 2 * PI,
          x = sin(q),
          z = -cos(q);
        return [x * a * (z < 0 ? 1 : 1 - 0.45 * z), z * b * (z > 0 ? 1.15 : 1)];
      });
  if (old) {
    k.prism(oval(sw, sl * 0.8, 14, 0.7), top - 0.2, top + sh * 0.62, lt, 0.94, 0, sz);
    k.prism(oval(sw * 1.12, sl * 0.9), top + sh * 0.6, top + sh * 0.68, dk, 1, 0, sz);
    k.prism(oval(sw * 0.9, sl * 0.55, 14, 0.7), top + sh * 0.66, top + sh, lt, 0.96, 0, sz - sl * 0.12);
    k.cyl(0, top + sh * 0.75, sz + sl * 0.75, sw * 0.62, sw * 0.62, 0.12, dk);
    for (const e of [-0.14, 0.14]) k.cyl(e, top + sh * 0.75 + 0.75, sz + sl * 0.75 - 0.7, 0.05, 0.06, 2, black, -1.2);
    k.cyl(0, top + sh * 0.75 + 0.35, sz + sl * 0.75, 0.2, 0.3, 0.7, dk);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * PI,
        x = cos(a) * sw * 0.6,
        z = sz + sl * 0.75 + sin(a) * sw * 0.6;
      ln.push(x, top + sh * 0.75, z, x, top + sh * 0.75 + 0.8, z);
    }
    ln.push(0, top + sh, sz, 0, top + 1, -L * 0.46, 0, top + sh, sz + 1, 0, top + 0.6, L * 0.46);
  } else {
    k.prism(pl(sw / 2, sl / 2), top - 0.7, top + sh, col, 0.93, 0, sz);
    k.prism(pl((sw / 2) * 0.9, (sl / 2) * 0.92), top + sh - 0.02, top + sh + 0.06, dk, 1, 0, sz);
    for (const q of [-1, 1]) k.box(q * sw * 0.42, top + sh * 0.72, sz - sl * 0.3, 0.12, 0.32, 0.8, black);
    if (c !== 'virginia')
      for (const q of [-1, 1]) k.box(q * (sw / 2 + R * 0.42), top + sh * 0.55, sz - sl * 0.12, R * 0.95, 0.16, 1.5, dk);
    else for (const q of [-1, 1]) k.box(q * R * 1.25, yc + R * 0.35, -L * 0.3, R * 0.9, 0.16, 1.5, dk);
  }
  const ex = { sz, top, sh };
  if (c === 'i400') {
    k.cyl(0.0, top + 1.35, sz + 0.4, 1.55, 1.55, L * 0.3, col, PI / 2);
    k.add(new T.SphereGeometry(1.55, 16, 10), lt, 0, top + 1.35, sz - L * 0.15 + 0.4);
    k.box(0, top + 0.1, -L * 0.27, 1.5, 0.12, L * 0.28, '#6a7274');
    for (const q of [-1, 1]) k.box(q * 0.5, top + 0.2, -L * 0.27, 0.12, 0.14, L * 0.28, black);
    for (const z of [-3, 1, 5.6])
      for (const e of [-0.3, 0, 0.3]) k.cyl(e, top + 3.3, sz + z - 0.8, 0.04, 0.05, 1.5, black, -1.1);
  }
  if (c === 'typhoon') {
    for (const z of [-0.34, -0.28, -0.22, -0.16, -0.1])
      for (const q of [-1, 1]) k.cyl(q * 1.25, top + 0.02, L * z, 0.95, 0.95, 0.1, dk);
    k.prism(pl(sw * 0.8, sl * 0.72), top - 0.4, top + 0.7, dk, 0.85, 0, sz);
    k.cyl(0, top + sh + 0.5, sz - 0.6, 0.2, 0.3, 1, dk);
  }
  if (c === 'virginia')
    for (let i = 0; i < 6; i++)
      for (const q of [-1, 1])
        k.cyl(q * 0.62, top - 0.04, -L * 0.4 + i * 1.35 + (q > 0 ? 0 : 0.6), 0.42, 0.42, 0.1, dk);
  // 舵とスクリュー
  const tz = L * 0.43;
  if (c === 'soryu' || c === 'taigei')
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + (i * PI) / 2;
      k.box(cos(a) * R * 0.72, yc + sin(a) * R * 0.72, tz, R * 1.15, 0.18, 1.9, dk, 0, 0, a);
    }
  else {
    k.box(0, yc + R * 0.75, tz, 0.18, R * (old ? 0.9 : 1.5), 2, dk);
    k.box(0, yc - R * 0.55, tz, 0.18, R * 0.9, 2, dk);
    for (const q of [-1, 1]) k.box(q * R * 0.75, yc, tz, R * 1.2, 0.16, 1.8, dk);
    if (old) for (const q of [-1, 1]) k.box(q * R * 0.95, yc - 0.1, -L * 0.36, R * 0.8, 0.14, 1.5, dk);
  }
  for (const x of c === 'typhoon' || old ? [-R * 0.45, R * 0.45] : [0]) {
    const r = old ? 0.75 : 1.15;
    k.cyl(x, yc - (old ? 0.4 : 0), L * 0.49, 0.16, 0.24, 1.4, black, PI / 2);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 2 * PI;
      k.box(
        x + cos(a) * r * 0.55,
        yc - (old ? 0.4 : 0) + sin(a) * r * 0.55,
        L * 0.5 + 0.3,
        r,
        0.34,
        0.09,
        '#9a7b3e',
        0.5,
        0,
        a,
      );
    }
  }
  // 潜望鏡とアンテナ
  const mast = new Kit();
  mast.cyl(0.12, top + sh + 1.5, sz - 0.5, 0.1, 0.12, 3.4, '#7d878b');
  mast.box(0.12, top + sh + 3.1, sz - 0.55, 0.24, 0.42, 0.3, black);
  mast.cyl(-0.25, top + sh + 1, sz + 0.35, 0.07, 0.08, 2.4, dk);
  if (s.wing) {
    k.box(0, top+2.5,-17,5,0.4,25,dk);
    for(let i=-28;i<-5;i+=4) k.box(0,top+2.74,i,0.3,0.05,2,'#ffcb52');
  }
  const ms = mast.mesh(steel);
  o.add(k.mesh(steel), ms);
  if (ln.length) o.add(lines(ln));
  let turrets = [];
  if (s.guns === 3) {
    turrets = buildTurrets(o,[[-0.31,0],[-0.19,1.2],[0.26,0,1]],3,top,L,col,dk);
  } else if (s.dg) {
    const t = new T.Group(),
      a = new Kit(),
      b = new Kit(),
      gz = c === 'i400' ? L * 0.24 : -L * 0.17;
    a.cyl(0, 0.35, 0, 0.5, 0.7, 0.8, dk);
    a.box(0, 0.95, 0.1, 0.9, 0.6, 1.2, col);
    b.cyl(0, 0, -1.7, 0.1, 0.16, 3.4, black, -PI / 2);
    b.cyl(0, 0, -3.4, 0.15, 0.15, 0.3, dk, -PI / 2);
    const bm = b.mesh(steel);
    bm.position.set(0, 1.05, -0.4);
    t.add(a.mesh(steel), bm);
    t.position.set(0, top + 0.05 + (c === 'i400' ? 0 : 0.05), gz);
    o.add(t);
    const r = c === 'i400' ? PI : 0;
    t.rotation.y = r;
    turrets = [{ g: t, bm, rest: r, rel: 0, xs: [0], len: 3.5, ok: false, fast: 2.4, kf: 0.3, mz: 0.55 }];
  }
  return {
    o,
    turrets,
    L,
    B,
    funnel: null,
    eye: V(0, top + sh + 1.2, sz - 1),
    stat: s,
    sub: true,
    runs: s.wing ? [0,1].map(()=>({a:V(0,top+2.8,-6),b:V(0,top+2.8,-29),yaw:0})) : null,
    vls: s.mis
      ? Array.from({ length: s.mis }, (_, i) => [
          (i % 2 ? 0.6 : -0.6) * (c === 'typhoon' ? 2 : 1),
          top + 0.4,
          c === 'typhoon' ? -L * 0.34 + i * 2 : -L * 0.36 + i,
        ])
      : undefined,
  };
}
