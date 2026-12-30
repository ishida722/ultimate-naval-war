import { PI, V, cos, min, sin } from '../../core/util';
import { steel, wood } from '../../render/materials';
import { lines, oval } from '../kit';
import { buildTurrets } from '../turret';

// ドレッドノート: 12インチ連装砲塔5基のうち2基を左右の舷側に置く。艦首は水面下が前に出る形
export function buildDread({ s, o, k, wd, ln, free, beam, deckY, Z, col, dk, lt, black }) {
  const { L, B } = s,
    y = free,
    h = y + 1.5,
    buff = '#a8894e';
  k.prism(oval(4.6, 6.6, 14, 0.6), y, h, col, 0.97, 0, -7.2);
  k.box(0, y + 0.75, 1, 1.7, 1.5, 12, col);
  k.box(0, h + 0.05, 1, 1.9, 0.1, 12, dk);
  k.prism(oval(3.6, 5, 14, 0.6), y, h, col, 0.97, 0, 3.6);
  k.prism(oval(4.8, 6.8), h, h + 0.12, dk, 1, 0, -7.2);
  // 司令塔と艦橋
  k.cyl(0, h + 0.8, -9, 0.95, 1.05, 1.6, lt);
  k.box(0, h + 1.1, -9.98, 1.1, 0.18, 0.1, black);
  k.prism(oval(2.6, 2.6, 12, 0.6), h, h + 2, col, 0.96, 0, -7);
  k.box(0, h + 2.1, -7.4, 6.6, 0.14, 2.4, dk);
  for (const q of [-1, 1]) {
    k.cyl(q * 2.9, h + 1, -7.4, 0.07, 0.07, 2, dk);
    k.box(q * 3.1, h + 2.6, -7.4, 0.35, 0.9, 1.6, col);
  }
  k.prism(oval(2.2, 1.9, 10, 0.6), h + 2.15, h + 3.5, lt, 0.96, 0, -7.2);
  k.box(0, h + 3, -8.2, 1.6, 0.4, 0.12, black);
  k.box(0, h + 3.6, -7.2, 2.8, 0.12, 2.3, dk);
  // 2本の煙突と、その後ろの三脚マスト
  const fun = (z, a, b, t) => {
    const f = (q, m) => {
      const p = oval(a * m, b * m, 18, 1);
      return p.concat([p[0]]).map(([u, v]) => [u, q, v + z]);
    };
    k.loft([f(h - 0.2, 1.12), f(h + 0.5, 1), f(h + t, 1)], col);
    k.loft([f(h + t - 0.8, 1.02), f(h + t + 0.1, 1.03), f(h + t + 0.1, 0.86), f(h + t - 1.2, 0.84)], black);
    k.prism(oval(a * 0.86, b * 0.86, 16, 1), h + t - 0.7, h + t - 0.6, '#0b0d0e', 1, 0, z);
    for (const q of [-1, 1]) k.cyl(q * (a * 0.5 + 0.12), h + t * 0.48, z + 0.5, 0.08, 0.08, t * 0.96, dk);
  };
  fun(-4.8, 1.7, 2, 6);
  fun(3.2, 2, 3, 6);
  const tri = (z, H, top?) => {
    k.cyl(0, h + H / 2, z, 0.13, 0.2, H, dk);
    for (const q of [-1, 1]) {
      const r = q * 0.17;
      k.cyl(q * H * 0.086, h + H / 2, z + H * 0.09, 0.1, 0.15, H * 1.03, dk, -0.18, 0, r);
    }
    if (top) {
      k.cyl(0, h + H + 0.35, z, 1, 0.85, 0.8, lt);
      k.cyl(0, h + H + 1.2, z, 1.1, 1.1, 0.1, dk);
      for (let i = 0; i < 4; i++)
        k.cyl(cos((i * PI) / 2 + 0.7) * 0.85, h + H + 0.9, z + sin((i * PI) / 2 + 0.7) * 0.85, 0.04, 0.04, 0.7, dk);
      k.cyl(0, h + H + 3.6, z + 0.2, 0.05, 0.09, 5, buff);
      k.box(0, h + H + 4.2, z + 0.2, 4.2, 0.08, 0.08, dk);
      k.cyl(0, h + H * 0.68, z - 0.2, 0.55, 0.55, 0.35, lt, PI / 2);
    } else {
      k.cyl(0, h + H + 2, z, 0.05, 0.1, 4, buff);
      k.box(0, h + H + 2.2, z, 2.8, 0.07, 0.07, dk);
    }
  };
  tri(-2.9, 8.6, 1);
  tri(6, 4.4);
  // 小艇、船べりの網を張る棒、小型砲
  for (const q of [-1, 1]) {
    for (const [z, x] of [
      [1.6, 1.55],
      [4.2, 2.45],
    ])
      k.loft(
        [
          [-1.5, 0.5],
          [-1, 0.95],
          [1, 1],
          [1.6, 0.75],
        ].map(([d, w]) =>
          [
            [-w * 0.55, 0.62, 0],
            [-w * 0.35, 0, 0],
            [w * 0.35, 0, 0],
            [w * 0.55, 0.62, 0],
          ].map(p => [p[0] + q * x, p[1] + h + 0.15, d * 1.15 + z]),
        ),
        '#c9c6b6',
      );
    for (let i = 0; i < 13; i++) {
      const t = 0.2 + i * 0.055,
        b = q * beam(t);
      k.box(b * 1.01, 1.25, Z(t, 0), 0.1, 0.1, 2.7, dk, 0.42);
    }
    k.box(q * beam(0.5) * 1.01, 1.95, 0, 0.12, 0.14, L * 0.62, '#c0bda9');
    for (const z of [-10.6, -5.6, 8.4, 11, 18.6]) {
      const x = q * min(beam(z / L + 0.5) * 0.72, 3);
      if (z === -5.6 && 0) continue;
      k.cyl(x, y + 0.45, z, 0.22, 0.3, 0.9, dk);
      k.cyl(x + q * 0.4, y + 1, z, 0.05, 0.07, 1.5, black, 0, 0, -q * 1.35);
      k.box(x, y + 1, z, 0.3, 0.35, 0.5, lt);
    }
    k.box(q * 2.1, y + 0.6, -L * 0.4, 0.2, 0.2, L * 0.05, black);
  }
  k.box(0, y + 0.5, L * 0.38, 1.4, 0.9, 1.6, col);
  k.cyl(0, y + 2.2, L * 0.47, 0.05, 0.08, 4, buff, 0.18);
  k.cyl(0, deckY(0) + 1.2, -L * 0.485, 0.05, 0.07, 2.6, buff);
  const top = h + 8.6 + 5;
  ln.push(
    0,
    top,
    -2.7,
    0,
    h + 7.6,
    6,
    0,
    top,
    -2.7,
    0,
    deckY(0) + 1.5,
    -L * 0.485,
    0,
    h + 7.6,
    6,
    0,
    y + 3.4,
    L * 0.46,
  );
  o.add(k.mesh(steel), wd.mesh(wood), lines(ln));
  o.children[2].castShadow = false;
  const turrets = buildTurrets(
    o,
    [
      [-0.292, 0.45],
      [-0.022, 0, 0, -B * 0.33],
      [-0.022, 0, 0, B * 0.33],
      [0.17, 0.75, 1],
      [0.315, 0, 1],
    ],
    2,
    free,
    L,
    col,
    dk,
  );
  for (const t of turrets) t.g.scale.setScalar(0.86);
  return { o, turrets, L, B, funnel: V(0, h + 6.2, -4.8), eye: V(0, h + 4.6, -8.6), stat: s };
}
