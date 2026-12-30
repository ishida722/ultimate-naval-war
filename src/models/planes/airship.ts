import * as T from 'three';
import { PI, V } from '../../core/util';
import { skin, glassM } from '../../render/materials';
import { Kit } from '../kit';
import type { PlaneSpec } from '../../types';

export function buildAirship(stat: PlaneSpec) {
  const o = new T.Group(), hull = new Kit(), windows = new Kit();
  const blue = stat.color, gold = '#ffbd44', navy = '#16354b', cream = '#fff2cc';
  const rotors: [T.Group, string, number][] = [];
  // 気球の両端を前後に向け、縫い目に沿って色を切り替える。
  for (let i = 0; i < 16; i++) {
    const panel = new T.SphereGeometry(4, 4, 32, i * PI / 8, PI / 8).scale(1, 3.2, 1);
    hull.add(panel, [blue, cream, cream, blue][i % 4], 0, 5.6, 0, PI / 2);
  }
  for (const z of [-11, -8, 0, 8, 11]) {
    const r = 4 * Math.sqrt(1 - (z / 12.8) ** 2);
    hull.add(new T.TorusGeometry(r, 0.105, 6, 48), gold, 0, 5.6, z);
  }
  // 尾翼と金色の先端
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2 + PI / 4;
    for (const [r, width, depth, color] of [[3.6, 3.4, 4.6, blue], [5.45, 0.35, 4.6, gold]] as const)
      hull.box(Math.sin(a) * r, 5.6 + Math.cos(a) * r, 10.3, 0.25, width, depth, color, 0, 0, -a);
  }
  hull.cyl(0, 5.6, 12.7, 0.32, 1.15, 1.2, gold, PI / 2);
  hull.box(0, 0, 0, 2.7, 1.9, 10, navy);
  hull.box(0, 1, 0, 3, 0.25, 10.3, gold);
  windows.box(0, 0.35, -5, 2.4, 0.8, 0.15, '#68deff');
  for (const side of [-1, 1]) {
    for (const z of [-4, -2, 0, 2, 4])
      windows.box(side * 1.36, 0.3, z, 0.1, 0.8, 1.45, '#68deff');
    for (const z of [-4, 4])
      hull.box(side * 1.7, 2, z, 0.16, 3.5, 0.16, navy, 0, 0, -side * 0.54);
    hull.box(side * 3, 0, 1, 6, 0.35, 1.5, blue);
    hull.cyl(side * 6, 0, 1, 0.65, 0.85, 3, gold, PI / 2);
    const prop = new T.Group(), blades = new Kit();
    for (let i = 0; i < 3; i++) {
      const a = i * PI * 2 / 3;
      blades.box(Math.sin(a), Math.cos(a), 0, 0.32, 2, 0.14, navy, 0, 0, -a);
    }
    blades.cyl(0, 0, 0, 0.25, 0.35, 0.65, gold, PI / 2);
    prop.add(blades.mesh(skin));
    prop.position.set(side * 6, 0, 2.7);
    o.add(prop);
    rotors.push([prop, 'z', side * 16]);
  }
  o.add(hull.mesh(skin), windows.mesh(glassM));
  return { o, flames: [], rotors, eye: V(0, 0.4, -5.3), gun: V(0, -0.6, -5.3), stat };
}
