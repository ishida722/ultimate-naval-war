import { Raycaster } from 'three';
import { V } from '../core/util';

// 甲板の位置は船からの相対座標。波で傾いても足元が船と一緒に動く。
const ray = new Raycaster();
function floor(ship, x: number, z: number) {
  if (Math.abs(z) > ship.L * 0.46 || Math.abs(x) > ship.B * 0.47) return;
  const top = ship.o.localToWorld(V(x, 55, z));
  const down = ship.o
    .localToWorld(V(x, 0, z))
    .sub(top)
    .normalize();
  ray.set(top, down);
  for (const hit of ray.intersectObject(ship.o, true)) {
    if (!hit.object.visible) continue;
    const local = ship.o.worldToLocal(hit.point);
    if (local.y > 0.45) return local;
    break;
  }
}
export function boardingSpot(ship) {
  ship.o.updateWorldMatrix(true, true);
  for (const z of [0.21, 0.15, -0.21, 0.33, -0.32, 0]) {
    for (const x of [0.34, -0.34, 0.25, -0.25, 0]) {
      const p = floor(ship, x * ship.B, z * ship.L);
      if (p && p.y < Math.max(16, (ship.H || 0) + 2)) return p;
    }
  }
}
export function walkDeck(ship, t, dt: number) {
  const a = t.yaw - ship.yaw,
    p = t.deck;
  if (Math.abs(t.v) > 0.3) {
    const q = floor(ship, p.x - Math.sin(a) * t.v * dt, p.z - Math.cos(a) * t.v * dt);
    if (q && Math.abs(q.y - p.y) < 1.25) p.copy(q);
    else t.v = 0;
  }
  t.pos.copy(ship.o.localToWorld(p.clone()));
}
