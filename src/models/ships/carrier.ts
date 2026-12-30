import * as T from 'three';
import { PI, V, abs, atan2, hypot, lerp, max, random, rnd, sin, smooth } from '../../core/util';
import { RAMP } from '../../data/carriers';
import { cvSpec } from '../../data/specs';
import { paint } from '../../render/textures';
import { steel } from '../../render/materials';
import { Kit, lines, oval, shade } from '../kit';
import { buildTurrets } from '../turret';
import { buildCopter2, buildHeli } from '../planes/helicopter';
import { buildPlane } from '../planes/index';
import { FFOE } from '../../modes/fleet';

const deckTex: Record<string, any> = {};
// 飛行甲板の模様。上が艦首
function deckMap(kind, num, wood) {
  const id = [kind, num, wood].join();
  if (num !== undefined && deckTex.own && deckTex.own !== id) {
    deckTex[deckTex.own]?.dispose();
    delete deckTex[deckTex.own];
  }
  if (num !== undefined) deckTex.own = id;
  return (deckTex[id] ??= (() => {
    const t = paint(512, 2048, (c, w, h) => {
      const X = x => (x + 0.5) * w,
        Y = z => (z + 0.5) * h,
        ln = (x, z, a, b, l, col, d = []) => {
          c.strokeStyle = col;
          c.lineWidth = l;
          c.setLineDash(d);
          c.beginPath();
          c.moveTo(X(x), Y(z));
          c.lineTo(X(a), Y(b));
          c.stroke();
          c.setLineDash([]);
        },
        box = (x, z, a, b, col = '#e9e6dacc') => {
          c.strokeStyle = col;
          c.lineWidth = 4;
          c.strokeRect(X(x), Y(z), a * w, b * h);
        },
        word = (q, x, z, p, col = '#eeeadd') => {
          c.fillStyle = col;
          c.font = `800 ${p}px "Saira Condensed","Zen Kaku Gothic New",sans-serif`;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(q, X(x), Y(z));
        };
      const planks = () => {
        for (let x = 0; x < w; x += 9) {
          const v = rnd(-12, 12);
          c.fillStyle = `rgb(${158 + v},${132 + v},${96 + v})`;
          c.fillRect(x, 0, 9, h);
          c.fillStyle = '#0004';
          c.fillRect(x, 0, 1.5, h);
          for (let i = 0; i < 14; i++) c.fillRect(x, random() * h, 9, 2);
        }
      };
      const K0 = kind;
      kind = { ford: 'nimitz', cdg: 'nimitz', qe: 'kuz', enter: 'akagi' }[kind] || kind;
      if (kind === 'akagi') {
        planks();
        for (let z = -0.5; z < 0.5; z += 0.045) {
          c.fillStyle = '#0003';
          c.fillRect(0, Y(z), w, 3);
        }
        for (const x of [-0.34, 0.02, 0.38]) ln(x, -0.4, x, 0.42, 7, '#f2efe4cc', x === 0.02 ? [60, 30] : []);
        for (const z of [-0.24, 0.02, 0.29]) box(-0.2, z, 0.44, 0.085, '#3a3024aa');
        if (K0 === 'akagi')
          for (let i = 0; i < 9; i++) {
            c.fillStyle = i % 2 ? '#e9e6da' : '#a52a2a';
            c.fillRect(X(-0.42 + i * 0.094), Y(0.455), w * 0.094, h * 0.03);
          }
        word(num ?? 'ア', 0.02, 0.405, 150);
      } else {
        if (wood) planks();
        else {
          c.fillStyle = '#4a5054';
          c.fillRect(0, 0, w, h);
          for (let i = 0; i < 5200; i++) {
            c.fillStyle = random() < 0.5 ? '#0000000f' : '#ffffff0c';
            c.fillRect(random() * w, random() * h, rnd(3, 30), rnd(3, 26));
          }
          for (let i = 0; i < 60; i++) {
            c.fillStyle = '#0000001c';
            c.fillRect(X(rnd(-0.3, 0.15)), Y(rnd(-0.3, 0.4)), rnd(2, 6), rnd(60, 300));
          }
        }
        if (kind === 'nimitz') {
          const a = [0.2, 0.5],
            b = [-0.36, -0.17];
          for (const q of [-0.14, 0.14]) ln(a[0] + q - 0.12, a[1], b[0] + q + 0.02, b[1], 7, '#f2efe4');
          ln(0.08, 0.5, -0.35, -0.17, 8, '#e2b93b', [46, 30]);
          for (let i = 0; i < 4; i++)
            ln(-0.22 - i * -0.03, 0.24 + i * 0.035, 0.2 + i * 0.02, 0.27 + i * 0.035, 3, '#15181a');
          for (const [x, z, p, q] of [
            [0, 0.06, 0, -0.49],
            [-0.13, -0.1, -0.13, -0.49],
          ]) {
            ln(x - 0.012, z, p - 0.012, q, 3, '#15181a');
            ln(x + 0.012, z, p + 0.012, q, 3, '#15181a');
            ln(x + 0.075, z, p + 0.075, q, 3, '#e2b93b');
          }
          for (const z of [-0.13, -0.03, 0.2]) box(0.3, z, 0.19, 0.075);
          box(-0.48, 0.1, 0.16, 0.075);
          word(num ?? '68', 0.05, -0.44, 120);
        } else if (kind === 'hybrid') {
          ln(-0.2, 0.42, -0.2, -0.38, 8, '#e2b93b', [46, 30]);
          for (const x of [-0.42, 0.02]) ln(x, 0.46, x, -0.47, 7, '#f2efe4');
          ln(0.09, 0.47, 0.09, -0.47, 6, '#e2b93b');
          for (let z = -0.46; z < 0.46; z += 0.02) ln(0.09, z, 0.115, z + 0.008, 4, '#e2b93b');
          box(-0.4, -0.02, 0.18, 0.08);
          box(-0.4, 0.24, 0.18, 0.08);
          for (const x of [-0.212, -0.188]) ln(x, 0.2, x, -0.38, 3, '#15181a');
          word(num, -0.2, -0.43, 130);
        } else {
          ln(-0.14, 0.42, -0.14, -0.48, 8, '#e2b93b');
          ln(-0.36, 0.45, -0.36, -0.47, 6, '#f2efe4');
          ln(0.09, 0.45, 0.09, -0.47, 6, '#f2efe4');
          for (const z of [-0.3, -0.17, 0.05, 0.3, 0.4]) {
            c.strokeStyle = '#f2efe4';
            c.lineWidth = 5;
            c.beginPath();
            c.ellipse(X(-0.14), Y(z), 52, 72 * 0.84, 0, 0, 2 * PI);
            c.stroke();
          }
          box(-0.36, -0.08, 0.3, 0.09);
          box(0.16, 0.24, 0.3, 0.09);
          word(num ?? (kind === 'kuz' ? '063' : '83'), -0.14, -0.42, 120);
        }
      }
    });
    t.colorSpace = T.SRGBColorSpace;
    return t;
  })());
}
export function buildCarrier(name, foe?) {
  const s = foe ? { ...cvSpec(name), color: FFOE } : cvSpec(name),
    { L, W, B, H, kind } = s,
    o = new T.Group(),
    k = new Kit(),
    c = s.color,
    dk = shade(c, 0.62),
    lt = shade(c, 1.15),
    black = '#1d2326',
    ak = kind === 'akagi' || kind === 'enter',
    nm = kind === 'nimitz' || kind === 'ford' || kind === 'cdg',
    top = ak ? 3.7 : H - 0.9,
    ln = [];
  const beam = t =>
      (B / 2) * (t < 0.36 ? max(0.03, sin(((t / 0.36) * PI) / 2) ** 0.8) : 1 - 0.35 * ((t - 0.36) / 0.64) ** 4),
    up = t => (ak ? beam(t) : max(beam(t), (B / 2) * lerp(0.46, 1, smooth(0, 0.3, t)))),
    st = Array.from({ length: 37 }, (_, i) => (i / 36) ** 1.1),
    Z = (t, q) => -L / 2 + t * L + q * (ak ? 3 : 6) * max(0, 1 - t / 0.14);
  const row = (q, t) => {
    const b = beam(t),
      u = up(t),
      f = lerp(0.45, 0.97, smooth(0, 0.3, t));
    return [
      [q * u, top + (ak ? 1.1 * max(0, 1 - t / 0.3) ** 2 : 0), Z(t, 0)],
      [q * lerp(b, u, 0.6), lerp(0.45, top, 0.72), Z(t, 0.25)],
      [q * lerp(b * f, b, 0.6), lerp(0.45, top, 0.34), Z(t, 0.66)],
      [q * b * f, 0.45, Z(t, 1)],
    ];
  };
  for (const q of [-1, 1]) {
    k.loft(
      st.map(t => row(q, t)),
      c,
    );
    k.loft(
      st.map(t => {
        const b = beam(t) * lerp(0.45, 0.97, smooth(0, 0.3, t));
        return [
          [q * b * 1.005, 0.45, Z(t, 1)],
          [q * b * 0.95, -1, Z(t, 1.1)],
          [0, -2.8, Z(t, 1.2)],
        ];
      }),
      '#5a2018',
    );
  }
  k.loft([row(-1, 0), row(1, 0)], c);
  k.loft([row(-1, 1), row(1, 1)], c);
  k.loft(
    st.map(t => [row(-1, t)[0], row(1, t)[0]]),
    dk,
  );
  // 飛行甲板の輪郭 [幅に対する割合, 長さに対する割合]
  const out = (
    nm
      ? [
          [0.22, -0.5],
          [0.27, -0.38],
          [0.36, -0.2],
          [0.5, -0.13],
          [0.5, 0.3],
          [0.36, 0.42],
          [0.34, 0.5],
          [-0.3, 0.5],
          [-0.36, 0.36],
          [-0.5, 0.14],
          [-0.5, -0.12],
          [-0.38, -0.18],
          [-0.25, -0.34],
          [-0.22, -0.5],
        ]
      : kind === 'qe'
        ? [
            [0.36, -0.5],
            [0.44, -0.44],
            [0.5, -0.36],
            [0.5, 0.44],
            [0.42, 0.5],
            [-0.42, 0.5],
            [-0.5, 0.44],
            [-0.5, -0.3],
            [-0.44, -0.42],
            [-0.4, -0.5],
          ]
        : kind === 'kuz'
          ? [
              [0.3, -0.5],
              [0.32, -0.36],
              [0.44, -0.24],
              [0.5, -0.14],
              [0.5, 0.36],
              [0.42, 0.5],
              [-0.36, 0.5],
              [-0.42, 0.34],
              [-0.5, 0.14],
              [-0.5, -0.12],
              [-0.4, -0.24],
              [-0.3, -0.36],
              [-0.3, -0.5],
            ]
          : kind === 'hybrid'
            ? [
                [0.26, -0.5],
                [0.4, -0.42],
                [0.5, -0.32],
                [0.5, 0.45],
                [0.42, 0.5],
                [-0.44, 0.5],
                [-0.5, 0.45],
                [-0.5, -0.36],
                [-0.4, -0.5],
              ]
            : kind === 'izumo'
              ? [
                  [0.3, -0.5],
                  [0.44, -0.4],
                  [0.5, -0.3],
                  [0.5, 0.46],
                  [0.44, 0.5],
                  [-0.44, 0.5],
                  [-0.5, 0.46],
                  [-0.5, -0.3],
                  [-0.44, -0.4],
                  [-0.3, -0.5],
                ]
              : [
                  [0.3, -0.42],
                  [0.44, -0.34],
                  [0.5, -0.24],
                  [0.5, 0.36],
                  [0.4, 0.49],
                  [-0.4, 0.49],
                  [-0.5, 0.36],
                  [-0.5, -0.24],
                  [-0.44, -0.34],
                  [-0.3, -0.42],
                ]
  ).map(([x, z]) => [x * W, z * L]);
  const shape = (a, b) => new T.Shape(out.map(([x, z]) => new T.Vector2(x * a, -z * b))),
    slab = (a, b, y, h, col) =>
      k.add(new T.ExtrudeGeometry(shape(a, b), { depth: h, bevelEnabled: false }).rotateX(-PI / 2), col, 0, y, 0);
  slab(1, 1, H - 0.75, 0.7, c);
  slab(0.9, 0.985, H - 1.5, 0.8, dk);
  if (!ak) slab(0.8, 0.96, H - 2.4, 1, c);
  const dg = new T.ShapeGeometry(shape(1, 1)).rotateX(-PI / 2),
    dp = dg.attributes.position,
    uv = dg.attributes.uv;
  for (let i = 0; i < dp.count; i++) uv.setXY(i, dp.getX(i) / W + 0.5, 0.5 - dp.getZ(i) / L);
  const dm = new T.Mesh(
    dg,
    new T.MeshStandardMaterial({ map: deckMap(kind, s.num, s.wood), roughness: 0.88, metalness: 0.05 }),
  );
  dm.position.y = H;
  dm.receiveShadow = true;
  // 甲板の縁の通路と手すり
  for (let i = 0; i < out.length; i++) {
    const a = out[i],
      b = out[(i + 1) % out.length],
      d = hypot(b[0] - a[0], b[1] - a[1]);
    if (abs(b[1] - a[1]) < d * 0.5) continue;
    const an = atan2(b[0] - a[0], b[1] - a[1]),
      m = max(1, Math.round(d / 7));
    for (let j = 0; j < m; j++) {
      const u = (j + 0.5) / m,
        x = lerp(a[0], b[0], u),
        z = lerp(a[1], b[1], u),
        q = Math.sign(x);
      k.box(x + q * 0.45, H - 0.7, z, 0.9, 0.14, (d / m) * 0.86, dk, 0, an);
      ln.push(x + q * 0.85, H - 0.1, z - (d / m) * 0.4, x + q * 0.85, H - 0.1, z + (d / m) * 0.4);
    }
  }
  const side = q => (q * B) / 2;
  for (const q of [-1, 1])
    for (let i = 0; i < (ak ? 22 : 12); i++) {
      const t = 0.2 + i * (ak ? 0.032 : 0.058);
      k.box(side(q) * 1.0, top * 0.62, -L / 2 + t * L, 0.16, ak ? 0.3 : 1, ak ? 0.3 : 2.4, ak ? black : dk);
    }
  let eye,
    fun = null,
    turrets = null;
  const win = (x, y, z, w, h, d) => {
    k.box(x, y, z, w + 0.08, h, d + 0.08, black);
  };
  if (kind === 'kuz') {
    const x = W * 0.395,
      z = L * 0.06; // スキージャンプの甲板と、大きな艦橋
    const N = 12,
      zr = u => lerp(-L * 0.31, -L * 0.5, u),
      yr = u => H + 0.02 + RAMP * u * u,
      wr = u => W * lerp(0.33, 0.3, u);
    k.loft(
      Array.from({ length: N + 1 }, (_, i) => {
        const u = i / N;
        return [
          [-wr(u), yr(u), zr(u)],
          [wr(u), yr(u), zr(u)],
        ];
      }),
      '#50575b',
    );
    for (const q of [-1, 1])
      k.loft(
        Array.from({ length: N + 1 }, (_, i) => {
          const u = i / N;
          return [
            [q * wr(u), H - 0.4, zr(u)],
            [q * wr(u), yr(u), zr(u)],
          ];
        }),
        c,
      );
    k.loft(
      [
        [
          [-wr(1), H - 0.7, -L * 0.5],
          [wr(1), H - 0.7, -L * 0.5],
        ],
        [
          [-wr(1), yr(1), -L * 0.5],
          [wr(1), yr(1), -L * 0.5],
        ],
      ],
      c,
    );
    for (let i = 0; i < N; i += 1) {
      const u = (i + 0.5) / N;
      k.box(-0.02 * W, yr(u) + 0.05, zr(u), 0.3, 0.05, L * 0.0095, '#e2b93b', Math.atan2(RAMP * 2 * u, L * 0.19));
      for (const q of [-1, 1])
        k.box(
          q * wr(u) * 0.9,
          yr(u) + 0.05,
          zr(u),
          0.14,
          0.05,
          L * 0.016,
          '#e9e6da',
          Math.atan2(RAMP * 2 * u, L * 0.19),
        );
    }
    k.box(x, H + 1.9, z, 3.4, 3.8, 17, c);
    k.box(x, H + 4.7, z - 2, 3.6, 1.9, 11.5, lt);
    win(x, H + 5, z - 2, 3.6, 0.55, 11.5);
    k.box(x, H + 6.4, z - 3.4, 3.2, 1.6, 7.4, c);
    win(x, H + 6.7, z - 3.4, 3.2, 0.5, 7.4);
    k.box(x, H + 7.3, z - 3.4, 3.6, 0.18, 7.8, dk);
    k.cyl(x, H + 8.6, z - 3.6, 1.05, 1.35, 2.6, col2());
    for (const q of [-1, 1]) k.box(x, H + 8.5, z - 3.6 + q * 1.2, 1.5, 1.5, 0.1, '#a7b0b3');
    k.cyl(x, H + 12, z - 1.4, 0.16, 0.34, 6.4, dk);
    k.box(x, H + 13, z - 1.4, 3.6, 1.8, 0.2, dk, -0.15);
    for (const y of [10.6, 15]) k.box(x, H + y, z - 1.4, 2.8, 0.12, 0.14, dk);
    k.loft(
      [0, 1].map(u =>
        oval(2.4 * (1 - u * 0.12), 4.2 * (1 - u * 0.1), 16, 0.7)
          .concat([oval(2.4 * (1 - u * 0.12), 4.2 * (1 - u * 0.1), 16, 0.7)[0]])
          .map(([a, b]) => [x + a, H + 3.6 + u * 5, z + 5.4 + b + u * 0.5]),
      ),
      c,
    );
    k.box(x, H + 8.7, z + 5.9, 1.9, 0.3, 3.4, black);
    for (const [a, b] of [
      [-6, 3],
      [8, 2.6],
    ]) {
      k.cyl(x, H + 4.4, z + a + 2, 0.5, 0.6, 1, dk);
      k.add(new T.SphereGeometry(0.75, 14, 8), '#e4e7e6', x, H + 5.5 + (a < 0 ? 3 : 0), z + a + (a < 0 ? 0 : 0.4));
    }
    for (const q of [-1, 1]) {
      k.cyl(q * W * 0.4, H - 0.5, L * 0.42, 0.7, 0.8, 1.2, lt);
      k.cyl(q * W * 0.4, H + 0.4, L * 0.42, 0.45, 0.45, 0.9, '#dfe3e4');
      k.cyl(q * W * 0.37, H - 0.9, -L * 0.33, 0.7, 0.8, 1.1, lt);
      k.cyl(q * W * 0.37, H, -L * 0.33, 0.42, 0.42, 0.8, '#dfe3e4');
    }
    eye = V(x, H + 7.6, z - 7.6);
    fun = V(x, H + 9.4, z + 6);
    function col2() {
      return lt;
    }
  } else if (kind === 'qe') {
    // 2つの艦橋と、左側に寄せたスキージャンプの甲板
    const N = 10,
      xc = -0.13 * W,
      w = 0.2 * W,
      zr = u => lerp(-L * 0.31, -L * 0.5, u),
      yr = u => H + 0.02 + RAMP * u * u;
    k.loft(
      Array.from({ length: N + 1 }, (_, i) => {
        const u = i / N;
        return [
          [xc - w, yr(u), zr(u)],
          [xc + w, yr(u), zr(u)],
        ];
      }),
      '#50575b',
    );
    for (const q of [-1, 1])
      k.loft(
        Array.from({ length: N + 1 }, (_, i) => {
          const u = i / N;
          return [
            [xc + q * w, H - 0.4, zr(u)],
            [xc + q * w, yr(u), zr(u)],
          ];
        }),
        c,
      );
    k.loft(
      [
        [
          [xc - w, H - 0.7, -L * 0.5],
          [xc + w, H - 0.7, -L * 0.5],
        ],
        [
          [xc - w, yr(1), -L * 0.5],
          [xc + w, yr(1), -L * 0.5],
        ],
      ],
      c,
    );
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N;
      k.box(xc, yr(u) + 0.05, zr(u), 0.3, 0.05, L * 0.0095, '#e2b93b', Math.atan2(RAMP * 2 * u, L * 0.19));
      for (const q of [-1, 1])
        k.box(
          xc + q * w * 0.92,
          yr(u) + 0.05,
          zr(u),
          0.14,
          0.05,
          L * 0.016,
          '#e9e6da',
          Math.atan2(RAMP * 2 * u, L * 0.19),
        );
    }
    const x = W * 0.41;
    for (const [z, l, h] of [
      [-L * 0.09, 10, 4.4],
      [L * 0.13, 10, 4],
    ]) {
      k.prism(
        [
          [-1.5, -l / 2],
          [1.5, -l / 2],
          [1.7, -l * 0.3],
          [1.7, l / 2],
          [-1.7, l / 2],
          [-1.7, -l * 0.3],
        ],
        H,
        H + h,
        c,
        0.94,
        x,
        z,
      );
      k.box(x, H + h + 0.7, z - 1.4, 2.9, 1.5, l * 0.52, lt);
      win(x, H + h + 0.95, z - 1.4, 2.9, 0.5, l * 0.52);
      k.box(x, H + h + 1.55, z - 1.4, 3.3, 0.14, l * 0.56, dk);
      k.box(x, H + h + 0.9, z + l * 0.3, 2.1, 2, 2.4, c);
      k.box(x, H + h + 1.95, z + l * 0.3, 1.5, 0.3, 1.8, black);
      k.cyl(x, H + h + 4, z - 0.4, 0.14, 0.36, 5, dk);
      for (const y of [3.4, 4.8]) k.box(x, H + h + y, z - 0.4, 2.6, 0.12, 0.14, dk);
    }
    k.cyl(x, H + 7.4, -L * 0.09 - 3.6, 0.95, 1.1, 1.5, '#dfe4e5');
    k.box(x, H + 8.2, L * 0.13 - 2.6, 2.8, 1.5, 0.6, black, -0.1);
    k.cyl(x, H + 7.2, L * 0.13 - 2.6, 0.4, 0.5, 1, dk);
    for (const z of [-L * 0.09, L * 0.13]) k.add(new T.SphereGeometry(0.6, 12, 8), '#e4e7e6', x, H + 7.4, z + 1.6);
    for (const [q, z] of [
      [0.4, -0.46],
      [-0.42, 0.47],
      [0.42, 0.47],
    ]) {
      k.cyl(q * W, H + 0.3, z * L, 0.42, 0.5, 0.7, lt);
      k.cyl(q * W, H + 1, z * L, 0.36, 0.36, 0.9, '#dfe3e4');
    }
    eye = V(x, H + 5.8, -L * 0.09 - 5.6);
    fun = V(x, H + 7.2, L * 0.13 + 3);
  } else if (kind === 'enter') {
    // 右側の艦橋と、大きな1本の煙突
    k.box(0, (top + H) / 2 - 0.4, L * 0.02, B * 0.9, H - top, L * 0.74, c);
    for (const q of [-1, 1]) {
      for (let i = 0; i < 13; i++)
        k.box(q * B * 0.455, (top + H) / 2 - 0.3, -L * 0.31 + i * L * 0.052, 0.14, 1.2, 2.4, dk);
      for (const z of [-0.4, -0.375]) k.cyl(q * W * 0.27, (top + H) / 2, z * L, 0.16, 0.16, H - top, dk);
      for (const z of [-0.27, -0.23, 0.28, 0.32]) {
        const x = q * W * 0.53;
        k.cyl(x, H - 0.6, z * L, 0.8, 0.8, 0.3, dk);
        k.cyl(x, H - 0.1, z * L, 0.36, 0.42, 0.7, lt);
        k.cyl(x + q * 0.7, H + 0.45, z * L, 0.06, 0.09, 2, black, 0, 0, -q * 1);
      }
      for (let i = 0; i < 9; i++)
        k.cyl(q * W * 0.53, H - 0.05, (-0.16 + i * 0.045) * L, 0.05, 0.06, 1.2, black, 0, 0, -q * 0.8);
    }
    const x = W * 0.45,
      z = -L * 0.03;
    k.box(x, H + 1.4, z + 1.6, 2, 2.8, 11, c);
    k.box(x, H + 3.6, z - 1.8, 2.2, 1.7, 3.8, lt);
    win(x, H + 3.9, z - 1.8, 2.2, 0.45, 3.8);
    k.box(x, H + 4.55, z - 1.8, 2.6, 0.14, 4.2, dk);
    for (const e of [-1, 1]) k.cyl(x + e * 0.6, H + 7, z - 0.6, 0.09, 0.13, 5, dk, -0.08, 0, e * 0.09);
    k.cyl(x, H + 7.4, z - 1.2, 0.12, 0.18, 6, dk);
    k.box(x, H + 8.4, z - 1.1, 1.9, 0.12, 1.7, dk);
    k.box(x, H + 9.2, z - 1.1, 1.4, 1.3, 1.1, lt);
    k.box(x, H + 11, z - 1.1, 2.8, 1.5, 0.14, black, -0.12);
    k.cyl(x, H + 12.6, z - 1.1, 0.04, 0.06, 2.4, dk);
    k.loft(
      [0, 1].map(u => {
        const p = oval(2.1, 6.6, 16, 0.8);
        return p.concat([p[0]]).map(([a, b]) => [x + a, H + 2.6 + u * 4.4, z + 4 + b]);
      }),
      c,
    );
    k.prism(oval(2.2, 6.7, 16, 0.8), H + 6.4, H + 7.1, black, 1, x, z + 4);
    for (const q of [-1.7, 0, 1.7]) k.box(x, H + 7.15, z + 4 + q, 1.3, 0.12, 1.2, '#0b0d0e');
    k.cyl(x, H + 3.3, z - 4.3, 0.4, 0.45, 0.8, lt);
    k.cyl(x, H + 3.3, z + 8.2, 0.4, 0.45, 0.8, lt);
    eye = V(x, H + 4.8, z - 4.4);
    fun = V(x, H + 7.8, z + 4);
  } else if (kind === 'ford') {
    // 後ろに寄せた、小さくて背の高い艦橋
    const x = W * 0.43,
      z = L * 0.2;
    k.prism(
      [
        [-1.5, -3.6],
        [1.5, -3.6],
        [1.5, 3.6],
        [-1.5, 3.6],
      ],
      H,
      H + 4,
      c,
      0.94,
      x,
      z,
    );
    k.prism(
      [
        [-1.55, -3.2],
        [1.55, -3.2],
        [1.55, 2.6],
        [-1.55, 2.6],
      ],
      H + 4,
      H + 5.8,
      lt,
      0.95,
      x,
      z - 0.2,
    );
    win(x, H + 5, z - 0.5, 3.1, 0.55, 5.4);
    k.box(x, H + 5.9, z - 0.4, 3.4, 0.16, 6, dk);
    k.prism(
      [
        [-1.4, -2.2],
        [1.4, -2.2],
        [1.4, 2],
        [-1.4, 2],
      ],
      H + 6,
      H + 10,
      c,
      0.66,
      x,
      z,
    );
    for (const [a, b, ry] of [
      [0, -1.95, 0],
      [1.18, 0, PI / 2],
      [-1.18, 0, PI / 2],
    ])
      k.box(x + a, H + 7.9, z + b, 1.7, 1.9, 0.14, '#aab4b8', 0, ry);
    k.cyl(x, H + 12.4, z, 0.14, 0.4, 5, dk);
    for (const y of [11.2, 12.8, 14]) k.box(x, H + y, z, 3 - (y - 11) * 0.4, 0.12, 0.14, dk);
    k.add(new T.SphereGeometry(0.6, 12, 8), '#e4e7e6', x, H + 6.6, z + 2.8);
    k.cyl(x, H + 15.6, z, 0.03, 0.05, 2, dk);
    for (const q of [-1, 1]) {
      k.cyl(q * W * 0.4, H - 0.3, L * 0.42, 0.7, 0.8, 1.2, lt);
      k.add(new T.SphereGeometry(0.7, 12, 8), '#e4e7e6', q * W * 0.4, H + 0.8, L * 0.42);
    }
    eye = V(x, H + 7, z - 4.4);
  } else if (kind === 'cdg') {
    // 前に寄せた艦橋
    const x = W * 0.42,
      z = -L * 0.02;
    k.prism(
      [
        [-1.5, -5.6],
        [1.5, -5.6],
        [1.7, -4],
        [1.7, 5],
        [-1.7, 5],
        [-1.7, -4],
      ],
      H,
      H + 3.6,
      c,
      0.95,
      x,
      z,
    );
    k.prism(
      [
        [-1.6, -4.6],
        [1.6, -4.6],
        [1.7, 2.6],
        [-1.7, 2.6],
      ],
      H + 3.6,
      H + 6,
      c,
      0.93,
      x,
      z - 0.4,
    );
    win(x, H + 5, z - 1.4, 3, 0.5, 6.2);
    k.box(x, H + 6.1, z - 1.2, 3.4, 0.16, 7, dk);
    k.box(x, H + 6.9, z - 2, 2.6, 1.4, 3.4, lt);
    win(x, H + 7.2, z - 2, 2.6, 0.45, 3.4);
    k.cyl(x, H + 10, z + 0.4, 0.2, 0.55, 6.4, c);
    for (const y of [8.8, 10.4, 12]) k.box(x, H + y, z + 0.4, 3.2 - (y - 9) * 0.3, 0.12, 0.14, dk);
    k.add(new T.SphereGeometry(1.05, 16, 10), '#e7ebea', x, H + 8, z + 3);
    k.box(x, H + 6.9, z + 3, 1.4, 1.4, 1.4, c);
    k.add(new T.SphereGeometry(0.6, 12, 8), '#e7ebea', x, H + 13.6, z + 0.4);
    for (const q of [-1, 1]) k.cyl(q * W * 0.38, H - 0.3, L * 0.4, 0.7, 0.8, 1.2, lt);
    eye = V(x, H + 7.6, z - 6.6);
  } else if (kind === 'nimitz') {
    const x = W * 0.41,
      z = L * 0.1;
    k.box(x, H + 1.7, z, 3.2, 3.4, 9, c);
    k.box(x, H + 4.4, z - 0.4, 3.6, 2.2, 7.4, lt);
    win(x, H + 4.8, z - 0.4, 3.6, 0.6, 7.4);
    k.box(x, H + 6.2, z - 0.8, 3.1, 1.5, 5.4, c);
    win(x, H + 6.5, z - 0.8, 3.1, 0.55, 5.4);
    k.box(x, H + 7.1, z - 0.8, 3.5, 0.18, 5.8, dk);
    k.cyl(x, H + 10, z + 0.6, 0.16, 0.32, 6, dk);
    for (const y of [9, 10.6, 12]) k.box(x, H + y, z + 0.6, 3.4 - y * 0.13, 0.12, 0.14, dk);
    k.box(x, H + 8.4, z - 2.2, 2.4, 1.5, 0.2, black, -0.15);
    k.cyl(x, H + 13, z + 0.6, 0.03, 0.05, 2, dk);
    k.cyl(x, H + 4, z + 7.5, 0.35, 0.5, 8, c);
    k.box(x, H + 8.3, z + 7.5, 2.8, 1, 0.2, dk);
    for (const q of [-1, 1]) {
      k.cyl(q * W * 0.4, H - 0.3, L * 0.4, 0.7, 0.8, 1.2, lt);
      k.add(new T.SphereGeometry(0.7, 12, 8), '#e4e7e6', q * W * 0.4, H + 0.8, L * 0.4);
      k.cyl(q * W * 0.4, H + 0.5, L * 0.4 - 1.2, 0.1, 0.1, 1.4, black, PI / 2);
    }
    eye = V(x, H + 7.6, z - 3.6);
  } else if (kind === 'izumo') {
    const x = W * 0.4;
    for (const [z, l] of [
      [-L * 0.05, 11],
      [L * 0.12, 10],
    ]) {
      k.box(x, H + 1.5, z, 2.7, 3, l, c);
      k.box(x, H + 3.8, z - 0.4, 2.4, 1.7, l * 0.66, lt);
      k.loft(
        [
          [-1.6, 1],
          [-1.6, 0.6],
        ].map(([a, b], i) =>
          [
            [-1, -1.6],
            [1, -1.6],
            [1, 1.6],
            [-1, 1.6],
            [-1, -1.6],
          ].map(([p, q]) => [x + p * (1 - i * 0.2), H + (i ? 6.6 : 4.6), z + 2 + q * (1 - i * 0.15) + i * 0.5]),
        ),
        dk,
      );
      k.box(x, H + 6.4, z + 2.5, 1.5, 0.3, 2.6, black);
    }
    k.box(x, H + 1.4, L * 0.035, 2.3, 2.8, 8, c);
    win(x, H + 4.1, -L * 0.05 - 0.4, 2.4, 0.55, 7.2);
    k.box(x, H + 5, -L * 0.05 - 2.4, 2.1, 1.1, 2.6, c);
    win(x, H + 5.1, -L * 0.05 - 2.4, 2.1, 0.45, 2.6);
    k.cyl(x, H + 8, -L * 0.05 - 0.6, 0.12, 0.26, 6.4, dk);
    for (const y of [8, 9.6]) k.box(x, H + y, -L * 0.05 - 0.6, 2.4, 0.12, 0.12, dk);
    k.add(new T.SphereGeometry(0.65, 12, 8), '#e4e7e6', x, H + 6.1, -L * 0.05 - 3);
    k.add(new T.SphereGeometry(0.65, 12, 8), '#e4e7e6', x, H + 5.2, L * 0.12 - 3.5);
    for (const [q, z] of [
      [-0.3, -0.47],
      [0.42, 0.46],
    ]) {
      k.cyl(q * W, H + 0.4, z * L, 0.45, 0.55, 0.8, lt);
      k.add(new T.SphereGeometry(0.5, 10, 8), '#e4e7e6', q * W, H + 1.1, z * L);
    }
    eye = V(x, H + 6, -L * 0.05 - 4);
    fun = V(x, H + 6.8, L * 0.12 + 2.5);
  } else if (kind === 'hybrid') {
    // 右舷に主砲と艦橋、左舷に飛行甲板を置く
    const x = W * 0.3,
      z = L * 0.02,
      az = L * 0.17,
      fz = L * 0.1;
    k.prism(oval(6, L * 0.21, 20, 0.6), H - 0.1, H + 1.5, c, 0.97, x, L * 0.085);
    k.prism(oval(4.6, L * 0.17, 20, 0.6), H + 1.5, H + 2.7, lt, 0.96, x, L * 0.085);
    const y0 = H + 2.6;
    for (let i = 0; i < 5; i++) {
      const w = 3.3 * (1 - i * 0.08),
        y = y0 + i * 1.45;
      k.prism(oval(w, w * 1.2, 12, 0.7), y, y + 1.45, i % 2 ? lt : c, 0.93, x, z + i * 0.1);
      k.prism(oval(w * 1.25, w * 1.32), y + 1.34, y + 1.47, dk, 1, x, z + i * 0.1);
      k.box(x, y + 0.85, z + i * 0.1 - w * 0.57, w * 0.62, 0.28, 0.12, black);
    }
    const yt = y0 + 7.25;
    k.cyl(x, yt + 0.45, z + 0.4, 0.7, 0.8, 0.9, lt);
    k.cyl(x, yt + 0.75, z + 0.4, 0.2, 0.2, 4.4, c, 0, 0, PI / 2);
    for (const q of [-1, 1]) k.box(x + q * 0.75, yt + 1.5, z + 0.3, 0.7, 0.55, 0.1, dk);
    k.cyl(x, yt + 2.6, z + 0.9, 0.05, 0.1, 3.4, dk);
    const fr = (y, m) => {
      const a = oval(2.2 * m, 3.3 * m, 16, 0.9).map(([u, v]) => [x + u, y, v + fz + (y - y0) * 0.3]);
      a.push(a[0]);
      return a;
    };
    k.loft([fr(y0 - 0.2, 1.1), fr(y0 + 4.4, 0.95)], c);
    k.loft([fr(y0 + 4.4, 0.97), fr(y0 + 5.4, 0.98), fr(y0 + 5.4, 0.84), fr(y0 + 4, 0.8)], black);
    k.prism(oval(2.4, 3), y0, y0 + 2.2, c, 0.9, x, az);
    k.cyl(x, y0 + 2.7, az, 0.5, 0.55, 0.8, lt);
    k.box(x, y0 + 2.9, az, 2.8, 0.26, 0.33, c);
    k.cyl(x, y0 + 4.4, az + 1.2, 0.09, 0.17, 6.5, dk);
    k.box(x, y0 + 6, az + 1.2, 3.4, 0.1, 0.1, dk);
    for (let i = 0; i < 7; i++) {
      const q = i < 4 ? -1 : 1,
        u = q < 0 ? -W * 0.5 - 0.3 : W * 0.5 + 0.2,
        v = q < 0 ? -L * 0.26 + i * L * 0.19 : -L * 0.02 + (i - 4) * L * 0.1;
      k.cyl(u, H - 0.5, v, 0.75, 0.75, 0.3, dk);
      k.cyl(u, H, v, 0.42, 0.46, 0.8, lt);
      for (const e of [-0.18, 0.18]) k.cyl(u + q * 0.7, H + 0.65, v + e, 0.05, 0.07, 1.7, black, 0, 0, -q);
    }
    turrets = buildTurrets(
      o,
      {
        2: [
          [-0.36, 0],
          [0.4, 0, 1],
        ],
        3: [
          [-0.38, 0],
          [-0.265, 1],
          [0.4, 0, 1],
        ],
        4: [
          [-0.38, 0],
          [-0.265, 1],
          [0.29, 1, 1],
          [0.4, 0, 1],
        ],
        5: [
          [-0.4, 0],
          [-0.295, 1],
          [-0.19, 2],
          [0.29, 1, 1],
          [0.4, 0, 1],
        ],
      }[s.guns],
      3,
      H,
      L,
      c,
      dk,
      x,
    );
    eye = V(x, yt + 1.6, z - 2.6);
    fun = V(x, y0 + 5.6, fz + 1.7);
  } else {
    k.box(0, (top + H) / 2 - 0.4, L * 0.02, B * 0.9, H - top, L * 0.74, c);
    for (const q of [-1, 1]) {
      for (let i = 0; i < 13; i++)
        k.box(q * B * 0.455, (top + H) / 2 - 0.3, -L * 0.31 + i * L * 0.052, 0.14, 1.1, 1.9, dk);
      for (const z of [-0.4, -0.375]) k.cyl(q * W * 0.27, (top + H) / 2, z * L, 0.16, 0.16, H - top, dk);
      for (let i = 0; i < 6; i++) {
        const z = -L * 0.2 + i * L * 0.085,
          x = q * W * 0.53;
        k.cyl(x, H - 0.9, z, 0.8, 0.8, 0.3, dk);
        k.cyl(x, H - 0.4, z, 0.4, 0.45, 0.7, lt);
        for (const e of [-0.18, 0.18]) k.cyl(x + q * 0.8, H + 0.2, z + e, 0.05, 0.07, 1.7, black, 0, 0, -q * 1);
      }
    }
    const x = -W * 0.45,
      z = -L * 0.06;
    k.box(x, H + 1.3, z, 1.9, 2.6, 4.2, c);
    k.box(x, H + 3.2, z - 0.3, 2.1, 1.3, 3.4, lt);
    win(x, H + 3.4, z - 0.3, 2.1, 0.45, 3.4);
    k.box(x, H + 3.95, z - 0.3, 2.4, 0.12, 3.8, dk);
    k.cyl(x, H + 6, z + 0.6, 0.06, 0.12, 4.2, dk);
    k.box(x, H + 6.6, z + 0.6, 2, 0.08, 0.08, dk);
    k.cyl(x, H + 4.4, z - 0.8, 0.4, 0.45, 0.8, lt);
    k.cyl(W * 0.56, H - 1.4, L * 0.0, 1.25, 1.4, 4.2, c, 0, 0, PI / 2 + 0.75);
    k.cyl(W * 0.56 + 1.75, H - 3, 0, 1.15, 1.15, 0.5, black, 0, 0, PI / 2 + 0.75);
    eye = V(x, H + 4.4, z - 2.2);
    fun = V(W * 0.56 + 2, H - 3.2, 0);
  }
  o.add(k.mesh(steel), dm, lines(ln));
  // 甲板に並べた機体
  const park = (m, x, z, a, q = 0.6, y = 0.72) => {
      m.position.set(x * W, H + y, z * L);
      m.scale.setScalar(q);
      m.rotation.y = a;
      o.add(m);
    },
    jet = () => {
      const p = buildPlane(s.jet, false);
      p.flames.forEach(f => (f.visible = false));
      return p.o;
    };
  if (kind === 'kuz') {
    park(jet(), 0.36, -0.13, 0.6);
    park(jet(), 0.34, 0.27, 0.7);
    park(jet(), 0.3, 0.34, 0.7);
    park(jet(), -0.4, 0.06, -0.5);
    park(buildCopter2('Ka-52 アリゲーター').o, 0.16, 0.42, 0, 0.42, 0.9);
  } else if (kind === 'ford') {
    park(jet(), 0.38, -0.1, 0.6);
    park(jet(), 0.38, -0.035, 0.6);
    park(jet(), 0.38, 0.03, 0.6);
    park(jet(), 0.37, 0.3, 0.7);
    park(jet(), 0.31, 0.37, 0.7);
    park(jet(), -0.36, 0.02, -0.5);
    park(buildHeli(), 0.2, 0.43, 0, 0.75, 0.05);
  } else if (kind === 'cdg') {
    park(jet(), 0.37, 0.12, 0.6);
    park(jet(), 0.37, 0.2, 0.6);
    park(jet(), 0.34, 0.28, 0.7);
    park(jet(), 0.29, 0.36, 0.7);
    park(buildHeli(), 0.1, 0.43, 0, 0.75, 0.05);
  } else if (kind === 'qe') {
    park(jet(), 0.24, -0.4, 0.3);
    park(jet(), 0.24, -0.32, 0.3);
    park(jet(), 0.36, 0.02, 0.6);
    park(jet(), 0.34, 0.27, 0.7);
    park(jet(), 0.3, 0.35, 0.7);
    park(buildHeli(), -0.2, 0.42, -0.1, 0.75, 0.05);
  } else if (kind === 'nimitz') {
    park(jet(), 0.37, -0.085, 0.6);
    park(jet(), 0.37, -0.02, 0.6);
    park(jet(), 0.36, 0.235, 0.7);
    park(jet(), 0.3, 0.31, 0.7);
    park(jet(), -0.36, 0.02, -0.5);
    park(buildHeli(), 0.2, 0.41, 0, 0.75, 0.05);
  } else if (kind === 'izumo') {
    park(buildHeli(), 0.1, 0.36, 0.2, 0.72, 0.05);
    park(buildHeli(), -0.2, 0.43, -0.1, 0.72, 0.05);
    park(jet(), 0.29, 0.24, 0.3);
  } else if (kind === 'hybrid') {
    park(jet(), -0.34, 0.31, -0.4);
    park(jet(), -0.1, 0.36, -0.4);
    park(jet(), -0.34, 0.42, -0.4);
  } else
    for (const [x, z] of [
      [-0.2, 0.28],
      [0.24, 0.31],
      [-0.2, 0.37],
      [0.24, 0.4],
    ])
      park(jet(), x, z, 0, 0.58, 0.75);
  return { o, L, B, funnel: fun, eye, stat: s, H, turrets };
}
