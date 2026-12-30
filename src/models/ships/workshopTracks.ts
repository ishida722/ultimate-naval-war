import * as T from 'three';
import { PI } from '../../core/util';
import type { Kit } from '../kit';

// 前後につながったマスをまとめ、両端の車輪に沿って履板を一周させる。
export function addTrack(o: T.Group, k: Kit, x: number, y: number, z: number, cells: number) {
  const radius = 1.95, straight = cells * 6 - 4.6, arc = PI * radius;
  const length = 2 * (straight + arc), count = Math.round(length / 0.92);
  const mid = z + (cells - 1) * 3;
  k.box(x, y, mid, 3.3, 3.4, straight, '#162732');
  const wheels = Math.ceil(straight / 3.6);
  for (let i = 0; i <= wheels; i++) {
    const at = mid + straight * (i / wheels - 0.5);
    const r = wheels === 1 ? 0.68 : 1.5;
    k.cyl(x, y, at, 1.85, 1.85, 3.35, '#1b252e', 0, 0, PI / 2);
    k.cyl(x, y, at, r, r, 3.62, '#748a93', 0, 0, PI / 2);
    k.cyl(x, y, at, r * 0.5, r * 0.5, 3.85, '#f7b94c', 0, 0, PI / 2);
  }
  const plates = new T.InstancedMesh(
    new T.BoxGeometry(4.1, 0.42, length / count * 0.92),
    new T.MeshStandardMaterial({ roughness: 0.85 }), count,
  );
  for (let i = 0; i < count; i++) plates.setColorAt(i, new T.Color(i % 5 ? '#35424c' : '#8497a0'));
  plates.position.set(x, y, mid);
  plates.geometry.addEventListener('dispose', () => {
    plates.dispose();
    plates.material.dispose();
  });
  plates.castShadow = true;
  o.add(plates);
  const m = new T.Matrix4();
  let offset = 0;
  function roll(distance: number) {
    offset = (offset + distance % length + length) % length;
    for (let i = 0; i < count; i++) {
      const d = (offset + length * i / count) % length;
      const side = d < straight + arc ? 1 : -1;
      const t = d % (straight + arc);
      const angle = Math.max(0, t - straight) / radius;
      const along = Math.min(t, straight) - straight / 2 + radius * Math.sin(angle);
      m.makeRotationX(-angle).setPosition(0, -side * radius * Math.cos(angle), side * along);
      plates.setMatrixAt(i, m);
    }
    plates.instanceMatrix.needsUpdate = true;
  }
  roll(0);
  return roll;
}
