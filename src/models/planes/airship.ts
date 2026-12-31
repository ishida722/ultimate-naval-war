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

export function buildSkyboat(stat: PlaneSpec) {
  const o = new T.Group(), hull = new Kit(), windows = new Kit();
  const rotors: [T.Group, string, number][] = [];
  const brass = '#efac45', dark = '#183046', ivory = '#fff2cf';
  // 船首に向かって細くなる船体と木の甲板
  for (const [y, width, depth, height, color] of [
    [-1.5, 1.7, 8, 1, dark], [-0.5, 2.5, 9, 1.5, stat.color],
    [0.28, 2.65, 9.3, 0.2, brass], [0.43, 2.55, 9.2, 0.15, '#bb7943'],
  ] as const) {
    hull.add(new T.CylinderGeometry(1, 0.82, height, 12).scale(width, 1, depth), color, 0, y, 0);
  }
  hull.box(0, 1.1, 1, 3.5, 1.3, 5, ivory);
  windows.box(0, 2.2, 1, 3.7, 1, 4.8, '#62dcff');
  hull.box(0, 2.8, 1, 4, 0.3, 5.2, dark);
  hull.cyl(0, 4, 2, 0.09, 0.14, 2.5, brass);
  hull.box(0, 4.8, 3, 0.12, 0.8, 2, '#e74431');
  hull.cyl(0, 0.9, -5, 0.75, 1, 0.8, dark);
  for (const s of [-1, 1]) {
    hull.cyl(s * 0.34, 1, -6.6, 0.15, 0.18, 3.3, brass, PI / 2);
    hull.cyl(s, 1.5, 5, 0.48, 0.6, 2, dark);
    hull.cyl(s, 2.4, 5, 0.53, 0.53, 0.3, brass);
    for (const z of [-4, 4]) {
      const x = s * 5.4;
      hull.box(x / 2, 0, z, 5.4, 0.5, 1.2, dark);
      hull.add(new T.TorusGeometry(2.65, 0.22, 8, 32), brass, x, 0.45, z, PI / 2);
      const prop = new T.Group(), blades = new Kit();
      for (let i = 0; i < 3; i++) blades.box(0, 0, 0, 4.8, 0.14, 0.32, ivory, 0, i * PI / 3);
      blades.cyl(0, 0, 0, 0.36, 0.54, 1, stat.color);
      prop.add(blades.mesh(skin));
      prop.position.set(x, 0.45, z);
      o.add(prop);
      rotors.push([prop, 'y', s * Math.sign(z) * 18]);
    }
  }
  o.add(hull.mesh(skin), windows.mesh(glassM));
  return { o, flames: [], rotors, eye: V(0, 2.2, -1.6), gun: V(0, 1, -8.3), stat };
}
