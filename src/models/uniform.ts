import * as T from 'three';
import { Kit } from './kit';

// 迷彩の地図を全兵種で共有。右端の白い帯は、肌や装備の色をそのまま使う部分。
let fabric: T.MeshStandardMaterial;
function material() {
  if (fabric) return fabric;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  let seed = 327;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  ctx.fillStyle = '#707749';
  ctx.fillRect(0, 0, 512, 512);
  for (const [color, count, radius] of [
    ['#394a35', 650, 10], ['#65533b', 700, 7], ['#252d24', 650, 5],
    ['#90915e', 460, 4], ['#475d39', 800, 4],
  ] as const) {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      let x = rand() * 512, y = rand() * 512;
      for (let j = 0; j < 10; j++) {
        x += (rand() - 0.5) * radius;
        y += (rand() - 0.5) * radius;
        ctx.beginPath();
        ctx.ellipse(x, y, radius * (0.15 + rand()), radius * (0.1 + rand() * 0.6), rand() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.fillStyle = '#fff';
  ctx.fillRect(448, 0, 64, 512);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  fabric = new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.88, side: T.DoubleSide });
  return fabric;
}

export function uniformMesh(kit: Kit, cloth: string, foe = false) {
  kit.uv = 2.65;
  const mesh = kit.mesh(material());
  const { color, uv } = mesh.geometry.attributes;
  const base = new T.Color(cloth);
  let start = 0;
  for (const [geometry, tint] of kit.g) {
    const end = start + geometry.attributes.position.count;
    const patterned = !foe && tint.equals(base);
    for (let i = start; i < end; i++) {
      if (patterned) {
        color.setXYZ(i, 1, 1, 1);
        uv.setXY(i, 0.42 + uv.getX(i), 0.21 + uv.getY(i));
      } else uv.setXY(i, 0.94, 0.5);
    }
    start = end;
  }
  return mesh;
}
