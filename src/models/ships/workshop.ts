import * as T from 'three';
import { PI, V } from '../../core/util';
import { skin } from '../../render/materials';
import { Kit, shade } from '../kit';
import { buildTurrets } from '../turret';
import type { workshopSpec } from '../../data/workshop';

export function buildWorkshop(stat: ReturnType<typeof workshopSpec>) {
  const o = new T.Group(), k = new Kit(), lights = new Kit();
  const color = stat.color, dark = '#182e42', edge = shade(color, 0.6), gold = '#ffbd48';
  const layout: number[][] = [[0, 2.4, 0]];
  for (let i = 0; i < 49; i++) {
    const part = stat.grid[i];
    if (part === '.') continue;
    const x = (i % 7 - 3) * 6, z = (Math.floor(i / 7) - 3) * 6;
    // 離れたパーツにも操縦席から支柱を伸ばす。
    if (x || z) k.box(x / 2, 0.9, z / 2, 1.35, 0.9, Math.hypot(x, z), dark, 0, Math.atan2(x, z));
    if (part === 'T') {
      k.cyl(x, 1.7, z, 2.86, 2.86, 3.6, '#17212d', 0, 0, PI / 2);
      k.cyl(x, 1.7, z, 1.8, 1.8, 3.85, gold, 0, 0, PI / 2);
      k.cyl(x, 1.7, z, 1, 1, 4, edge, 0, 0, PI / 2);
      for (let j = 0; j < 8; j++) k.box(x, 1.7, z, 3.8, 5.85, 0.5, '#334455', j * PI / 8);
    } else if (part === 'E') {
      k.cyl(x, 2, z, 2.65, 1.95, 5.8, color, PI / 2);
      k.cyl(x, 2, z+2.3, 2.78, 2.78, 0.55, gold, PI / 2);
      k.cyl(x, 2, z+3, 2.5, 2.5, 0.4, dark, PI / 2);
      lights.cyl(x, 2, z+3.3, 1.87, 1.87, 0.28, '#50efff', PI / 2);
      lights.cyl(x, 2, z+3.5, 1.12, 1.12, 0.28, '#ffffff', PI / 2);
    } else if (part === 'W') {
      const side = x < 0 ? -1 : 1;
      k.prism([[-3*side,-3],[3*side,0],[3*side,3],[-3*side,2]], 1, 2.1, color, 1, x, z);
      k.box(x + 2.7*side, 2.5, z + 1.5, 0.45, 1.8, 3, gold);
      k.box(x, 2.2, z + 0.55, 5, 0.18, 0.52, '#ddeeff', 0, -side * 0.36);
    } else {
      k.box(x, 0.65, z, 6, 2.5, 6, edge);
      k.box(x, 2, z, 5.82, 1.2, 5.82, color);
      if (part === 'A') {
        k.box(x, 2.8, z, 4.95, 0.55, 4.95, shade(color, 1.24));
        k.box(x, 3.1, z, 0.55, 0.12, 4.95, gold);
      } else if (part === 'G') layout.push([z / stat.L, 0, 0, x, 2, 0.94]);
      else {
        k.box(0, 3.9, 0, 5.3, 2.6, 5.3, dark);
        lights.box(0, 4.2, 0, 5.45, 0.85, 5.45, '#83eaff');
        k.box(0, 5.3, 0, 5.6, 0.45, 5.6, gold);
      }
    }
  }
  o.add(k.mesh(skin), lights.mesh(new T.MeshBasicMaterial({ vertexColors: true })));
  const turrets = buildTurrets(o, layout, 2, 2.65, stat.L, color, edge);
  return { o, turrets, L: stat.L, B: stat.B, eye: V(0, 5.4, -3), stat };
}
