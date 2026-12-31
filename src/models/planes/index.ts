import { buildAirship, buildSkyboat } from './airship';
import * as T from 'three';
import { PI, abs, cos, sin } from '../../core/util';
import { PLANES } from '../../data/planes';
import { glassM, glow, skin } from '../../render/materials';
import { Kit, shade } from '../kit';
import { buildBig, buildBig2 } from './bomber';
import { buildProp } from './propeller';
import { buildChinook, buildCopter, buildCopter2 } from './helicopter';
import { buildJet2 } from './jet';
import { buildDrone } from './drone';

export function buildPlane(name, foe) {
  if (PLANES[name].kind === 'skyboat') return buildSkyboat(PLANES[name]);
  if (PLANES[name].kind === 'airship') return buildAirship(PLANES[name]);
  if (name === 'CH-47J') return buildChinook(name);
  if (PLANES[name].kind === 'hind' || PLANES[name].kind === 'alli') return buildCopter2(name);
  if (PLANES[name].heli) return buildCopter(name);
  if (PLANES[name].drone) return buildDrone(name);
  if (PLANES[name].prop) return buildProp(name, foe);
  if (PLANES[name].b2) return buildBig2(name);
  if (PLANES[name].j) return buildJet2(name);
  if (PLANES[name].big) return buildBig(name);
  const s = PLANES[name],
    k = new Kit(),
    o = new T.Group(),
    c = foe ? '#7d5148' : s.color,
    dk = shade(c, 0.72),
    tw = s.eng === 2,
    blade = s.cant > 0,
    w = tw ? 1 : 0.68;
  const ring = (z, rx, ry, y, p = 1) =>
    Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * 2 * PI,
        x = cos(a),
        q = sin(a);
      return [Math.sign(x) * abs(x) ** p * rx, y + Math.sign(q) * abs(q) ** p * ry, z];
    });
  const e = blade ? 0.72 : 0.95;
  k.loft(
    [
      ring(-5.7, 0.02, 0.02, -0.08),
      ring(-5, 0.2, 0.18, -0.05, e),
      ring(-4, 0.42, 0.37, 0, e),
      ring(-2.6, 0.58, 0.52, 0.05, e),
      ring(-1.2, w * 0.98, 0.56, 0, e * 0.85),
      ring(1, w * 1.08, 0.56, 0, e * 0.8),
      ring(2.8, w * 0.98, 0.48, 0, e * 0.85),
      ring(4, w * 0.8, 0.36, 0, e),
    ],
    c,
  );
  k.cyl(0, -0.08, -5.95, 0.012, 0.03, 0.7, dk, -PI / 2);
  const gl = new Kit();
  gl.loft(
    [
      ring(-4.1, 0.03, 0.03, 0.32),
      ring(-3.5, 0.26, 0.32, 0.36),
      ring(-2.7, 0.34, 0.46, 0.4),
      ring(-1.9, 0.3, 0.36, 0.4),
      ring(-0.9, 0.06, 0.06, 0.42),
    ],
    '#fff',
  );
  for (const q of [-1, 1]) {
    k.prism(
      s.wing.map(([x, z]) => [q * x, z]),
      -0.06,
      0.06,
      c,
      1,
    );
    if (s.mark==='raf' && !foe) {
      k.cyl(q*3.1,0.075,2.05,0.34,0.34,0.02,'#294477');
      k.cyl(q*3.1,0.09,2.05,0.17,0.17,0.02,'#b63639');
    }
    if (s.canard) {
      k.prism([[q*0.38,-3.15],[q*2.02,-1.98],[q*1.94,-1.51],[q*0.38,-2.1]],0.12,0.21,c);
    } else if (!s.delta) k.prism(
      [
        [q * w * 0.8, 2.7],
        [q * 2.5, 4],
        [q * 2.4, 4.7],
        [q * w * 0.7, 4.5],
      ],
      -0.05,
      0.05,
      c,
    );
    k.prism(
      [
        [q * 0.35, -3.2],
        [q * w * 1.15, -1],
        [q * w * 1.15, 1],
        [q * 0.3, 1],
      ],
      0.02,
      0.1,
      dk,
    );
    if (tw || blade) {
      k.prism(
        [
          [q * 0.5, -2],
          [q * (w + 0.18), -1.7],
          [q * (w + 0.2), 1.4],
          [q * 0.5, 1.4],
        ],
        -0.55,
        0.28,
        c,
      );
      k.prism(
        [
          [q * 0.58, -2.04],
          [q * (w + 0.1), -1.76],
          [q * (w + 0.1), -1.6],
          [q * 0.58, -1.85],
        ],
        -0.47,
        0.2,
        '#111618',
      );
    }
    for (const x of [2.1, 3.1]) {
      k.cyl(q * x, -0.42, 1, 0.09, 0.09, 2.1, '#dfe3e4', -PI / 2);
      k.add(new T.ConeGeometry(0.09, 0.35, 8), '#4b5257', q * x, -0.42, -0.2, -PI / 2);
      k.box(q * x, -0.22, 1.1, 0.05, 0.3, 0.8, dk);
      k.box(q * x, -0.42, 1.9, 0.42, 0.02, 0.25, dk);
      k.box(q * x, -0.42, 1.9, 0.02, 0.42, 0.25, dk);
    }
    k.cyl(q * s.wing[1][0], 0, s.wing[1][1] + 0.3, 0.05, 0.05, 1.6, dk, -PI / 2);
    if (s.tails === 2)
      k.prism(
        [
          [0, 2.1],
          [s.tail, 3.5],
          [s.tail, 4.2],
          [0, 4],
        ],
        -0.05,
        0.05,
        c,
        1,
        0,
        0,
        0,
        0,
        0,
        PI / 2 - q * s.cant,
      )
        .g.at(-1)[0]
        .translate(q * w * 0.85, 0.3, 0);
    k.cyl(
      q * w * 1.12,
      0.13,
      -0.3,
      0.13,
      0.13,
      0.03,
      foe ? '#8d1b20' : name === 'F-2' || name === 'F-15' ? '#b5202e' : '#4c565d',
    );
  }
  if (!tw && !blade) {
    k.prism(
      [
        [-0.42, -1.9],
        [0.42, -1.9],
        [0.4, 1.4],
        [-0.4, 1.4],
      ],
      -0.95,
      -0.4,
      c,
    );
    k.prism(
      [
        [-0.33, -1.95],
        [0.33, -1.95],
        [0.33, -1.8],
        [-0.33, -1.8],
      ],
      -0.86,
      -0.48,
      '#111618',
    );
  }
  if (s.tails === 1) {
    k.prism(
      [
        [0, 1.7],
        [s.tail, 3.6],
        [s.tail, 4.5],
        [0, 4.3],
      ],
      -0.06,
      0.06,
      c,
      1,
      0,
      0,
      0,
      0,
      0,
      PI / 2,
    )
      .g.at(-1)[0]
      .translate(0, 0.35, 0);
  }
  const fl = [];
  for (const x of tw ? [-0.48, 0.48] : [0]) {
    k.cyl(x, 0, 4.3, 0.36, 0.42, 0.9, '#2c3134', -PI / 2);
    const f = new T.Mesh(new T.ConeGeometry(0.27, 2.2, 12, 1, true).rotateX(PI / 2).translate(0, 0, 1.1), glow);
    f.position.set(x, 0, 4.7);
    o.add(f);
    fl.push(f);
  }
  const gm = gl.mesh(glassM);
  o.add(k.mesh(skin), gm);
  return { o, flames: fl, stat: s };
}
