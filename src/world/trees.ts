import * as T from 'three';
import { V } from '../core/util';
import { skin } from '../render/materials';
import { Kit } from '../models/kit';
import { hash } from './terrain';

export const treeG = (() => {
  const k = new Kit();
  k.cyl(0, 0.9, 0, 0.12, 0.2, 1.8, '#5a4630');
  for (const [x, y, z, r, c] of [
    [0, 2.6, 0, 1.35, '#35512b'],
    [0.7, 2.1, 0.4, 0.95, '#2c4624'],
    [-0.6, 2.2, -0.4, 1, '#40602f'],
  ] as [number, number, number, number, string][]) {
    const g = new T.IcosahedronGeometry(r, 1),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = V().fromBufferAttribute(p, i),
        q = 0.82 + hash(Math.round(v.x * 9), Math.round(v.y * 9 + v.z * 7)) * 0.35;
      p.setXYZ(i, v.x * q, v.y * q * 0.85, v.z * q);
    }
    g.computeVertexNormals();
    k.add(g, c, x, y, z);
  }
  return k.mesh(skin).geometry;
})();
export const treeM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
