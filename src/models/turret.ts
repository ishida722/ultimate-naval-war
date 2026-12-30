import * as T from 'three';
import { PI } from '../core/util';
import { steel } from '../render/materials';
import { Kit, shade } from './kit';

/* ---------- 戦艦 ---------- */
export function buildTurrets(o, lay, n0, free, L, col, dk, x0 = 0) {
  return lay.map(([f, up, aft, wx = 0, barrels = n0, gs = 1]) => {
    const sc = barrels === 3 ? 1 : barrels === 4 ? 1.12 : barrels === 1 ? 0.62 : 0.86;
    const g = new T.Group(),
      a = new Kit(),
      b = new Kit(),
      y = free + 0.1 + up * 1.35,
      w = 3.5 * sc,
      h = 1.15;
    a.cyl(0, -0.4 - up * 0.67, 0, 1.6 * sc, 1.65 * sc, 1 + up * 1.35, dk);
    a.prism(
      [
        [-w * 0.36, -2.1 * sc],
        [w * 0.36, -2.1 * sc],
        [w * 0.5, -0.6],
        [w * 0.5, 1.7 * sc],
        [w * 0.36, 2.5 * sc],
        [-w * 0.36, 2.5 * sc],
        [-w * 0.5, 1.7 * sc],
        [-w * 0.5, -0.6],
      ],
      0.12,
      0.12 + h,
      col,
      0.86,
      0,
      0,
      0.12,
    );
    a.box(0, 0.95, 1.75 * sc, w * 1.22, 0.4, 0.55, dk);
    a.box(w * 0.25, h + 0.25, 0.6, 0.4, 0.25, 0.5, dk);
    a.box(-w * 0.25, h + 0.25, 0.6, 0.4, 0.25, 0.5, dk);
    const xs =
      barrels === 4 ? [-1.4, -0.62, 0.62, 1.4] : barrels === 3 ? [-0.95, 0, 0.95] : barrels === 1 ? [0] : [-0.65, 0.65];
    for (const x of xs) {
      b.cyl(x, 0, -3.1 * sc, 0.14, 0.23, 5.6 * sc, shade(col, 0.85), -PI / 2);
      b.cyl(x, 0, -1, 0.3, 0.34, 1.3, '#b9b6a8', -PI / 2);
      b.cyl(x, 0, -5.9 * sc, 0.17, 0.17, 0.35, dk, -PI / 2);
    }
    const bm = b.mesh(steel);
    bm.position.set(0, 0.72, -1.2 * sc);
    g.add(a.mesh(steel), bm);
    g.position.set(x0 + wx, y, f * L);
    g.rotation.y = aft ? PI : 0;
    if (gs !== 1) g.scale.setScalar(gs);
    o.add(g);
    return {
      g,
      bm,
      rest: aft ? PI : 0,
      rel: 0,
      xs,
      len: 6 * sc,
      ok: false,
      wing: gs === 1 ? Math.sign(wx) : 0,
      mz: gs < 1 ? 0.6 : undefined,
    };
  });
}
