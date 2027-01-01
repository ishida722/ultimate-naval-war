import * as T from 'three';
import { V } from '../../core/util';
import { steel } from '../../render/materials';
import { Kit, oval } from '../kit';
import { buildTurrets } from '../turret';
import type { ShipSpec } from '../../types';

// 1隻分を作り、同じ形の船体と浮き袋を10隻で共用する。
export function unionShip(stat: ShipSpec, rival = false) {
  const o = new T.Group(),
    k = new Kit(),
    dk = rival ? '#100f17' : '#263645',
    gold = rival ? '#ff3326' : '#efaf39',
    c = rival ? '#27222f' : stat.color;
  const glow = rival ? '#ff4934' : '#79eaff';
  k.prism(
    [
      [-2, -31],
      [2, -31],
      [5.7, -22],
      [5.7, 26],
      [4, 30],
      [-4, 30],
      [-5.7, 26],
      [-5.7, -22],
    ],
    1.35,
    3.8,
    c,
    1.04,
  );
  k.box(0, 3.82, 1, 10.8, 0.22, 52, rival ? '#62343a' : '#899995');
  const bags = [];
  for (const side of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const z = 12 * j - 24;
      bags.push({x:side*3.48,z});
      k.add(new T.SphereGeometry(1, 12, 8).scale(3.28, 1.95, 6.42), '#16232c', side * 3.04, 1.16, z);
      k.box(side * 5.65, 2.68, z, 0.34, 0.38, 10, dk);
      k.box(side * 5.85, 2.75, z, 0.12, 0.19, 6, glow);
    }
    k.box(side * 4.9, 3.98, 0, 0.24, 0.08, 46, gold);

    k.cyl(side * 2.6, 3, 29, 1.6, 1.6, 3, dk, Math.PI / 2);
    k.cyl(side * 2.6, 3, 30.56, 1.18, 1.18, 0.18, glow, Math.PI / 2);
  }
  k.box(0, 5, 1, 4, 2.2, 11, dk);
  for (let i = 0; i < 4; i++) {
    k.box(0, 6.7 + i * 1.16, 0, 4 - i * 0.5, 0.94, 5 - i * 0.4, c);
    k.box(0, 7.22 + i * 1.16, 0, 4.1 - i * 0.5, 0.22, 5.1 - i * 0.4, glow);
  }
  k.cyl(0, 12.4, 0, 0.13, 0.33, 4.4, dk);
  k.box(0, 13.2, 0, 4, 0.33, 0.6, gold);
  const hull = k.mesh(steel),
    modules = [],
    turrets = [];
  // 砲の形状を共有し、旋回・仰角・反動だけを各砲で動かす。
  const [template] = buildTurrets(new T.Group(), [[0,0,false,0,3,0.49]], 3, 3.92, 60, c, dk);
  for (const row of [-1, 1])
    for (let col = -2; col <= 2; col++) {
      const x = col * 13,
        z = row * 39,
        body = hull.clone();
      o.add(body);
      const guns = [];
      for (const bag of bags) {
        for (const offset of [-3.6, 0, 3.6]) {
          const g = template.g.clone();
          const aft = bag.z + offset > 0;
          g.position.set(x + bag.x, 4.05, z + bag.z + offset);
          g.rotation.y = aft ? Math.PI : 0;
          o.add(g);
          const gun = { ...template, g, bm: g.children[1], rest: g.rotation.y, fast: 2, mz: 0.28 };
          guns.push(gun);
          turrets.push(gun);
        }
      }
      modules.push({ body, x, z, guns });
    }
  const core = new Kit();
  core.prism(oval(65, 17, 16, 0.33), -1, 3.9, dk, 0.97);
  core.box(0, 4, 0, 61, 0.25, 14, c);
  core.box(0, 5, 0, 16, 2, 9, dk);
  for (let i = 0; i < 5; i++) {
    core.box(0, 6.7 + i * 1.6, 0, 13 - i * 1.6, 1.4, 7 - i * 0.55, c);
    core.box(0, 7.4 + i * 1.6, 0, 13.2 - i * 1.6, 0.26, 7.2 - i * 0.55, glow);
  }
  core.cyl(0, 16, 0, 0.25, 0.5, 6, dk);
  core.box(0, 18, 0, 9, 0.42, 0.76, gold);
  for (const m of modules) {
    core.box(m.x, 3.8, Math.sign(m.z) * 8.5, 7, 0.65, 8, dk);
    core.box(m.x, 4.18, Math.sign(m.z) * 7, 6, 0.12, 0.9, gold);
  }
  if (rival) {
    for (const side of [-1, 1]) {
      core.box(side * 5, 15, 0, 1.5, 12, 2, c, 0, 0, -side * 0.38);
      core.box(side * 7, 20, 0, 1, 3, 1.4, glow, 0, 0, -side * 0.38);
    }
  }
  const flagship = core.mesh(steel);
  o.add(flagship);
  const links = new Kit();
  for (const z of [-46, -16, 16, 46]) links.box(0, 3.65, z, 60, 0.6, 4, c);
  for (const x of [-26, -13, 0, 13, 26]) links.box(x, 3.65, 0, 6, 0.6, 14, c);
  const bridge = links.mesh(steel);
  o.add(bridge);
  function assemble(progress: number, spread = 0) {
    const gap = (1 - progress) ** 2;
    bridge.visible = progress >= 0.96 && spread < 0.02;
    for (const m of modules) {
      const dx = m.x * (gap * 0.85 + spread * 1.65),
        dz = m.z * gap * 0.67 + Math.sign(m.z) * spread * (48 - Math.abs(m.x)),
        dy = -14 * gap;
      m.body.position.set(m.x + dx, dy, m.z + dz);
      for (const g of m.guns) {
        g.home ??= g.g.position.clone();
        g.g.position.set(g.home.x + dx, g.home.y + dy, g.home.z + dz);
      }
    }
  }
  assemble(1);
  return { o, flagship, stat, L: stat.L, B: stat.B, turrets, modules, assemble, eye: V(0, 15, -4) };
}
