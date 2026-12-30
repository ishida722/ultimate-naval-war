import * as T from 'three';
import { PI, cos, sin, V } from '../../core/util';
import { Kit } from '../kit';
import { hide } from './parts';

export const OCTO_NAME = '深海の大ダコ・シオマル';
const amber = new T.MeshBasicMaterial({vertexColors: true});
const inkMaterial = new T.MeshStandardMaterial({color: '#291449', roughness: 0.24});
const plum = '#873279', coral = '#db527b', dark = '#381644';

export function buildOctopus() {
  const o = new T.Group(), body = new Kit(), glow = new Kit();
  const ball = (k: Kit, x, y, z, w, h, d, color, tilt = 0) =>
    k.add(new T.SphereGeometry(1, 24, 16).scale(w,h,d), color, x,y,z,0,0,tilt);
  ball(body, 0, 33, 5, 22, 27, 21, plum);
  ball(body, 0, 19, -4, 22, 17, 19, coral);
  ball(body, 0, 10, 0, 26, 12, 24, plum);
  // 外套膜の発光斑と、横長の瞳。
  for (let i = 0; i < 16; i++) {
    const a = i * PI / 8, y = 45 + 4 * sin(a * 4);
    const r = Math.sqrt(1 - ((y-33)/27)**2);
    ball(glow, sin(a)*22*r, y, 5+cos(a)*21*r, 1.15, 1.6, 1.15, '#59ffe2');
  }
  for (const q of [-1,1]) {
    ball(body, q*13, 28, -16, 9, 9, 7, dark);
    ball(glow, q*13, 28, -19, 6.8, 6.4, 5, '#ffbb32');
    ball(glow, q*13, 28, -23.6, 5.2, 1.65, 1, '#150c31', q*0.22);
    ball(glow, q*11, 30, -23.7, 1.3, 1.3, 0.8, '#fffceb');
    ball(body, q*13, 34, -19, 10, 2.4, 5, plum, q*0.34);
  }
  body.add(new T.TorusGeometry(5, 2.3, 10, 24), '#f48285', 0, 16, -23);
  ball(body, 0, 16, -23, 4.9, 4.9, 1.5, '#230c36');
  o.add(body.mesh(hide), glow.mesh(amber));

  // 各節の先に次の節をつなぎ、曲げても腕の長さを保つ。
  const segments = Array.from({length: 11}, (_, j) => {
    const k = new Kit(), r = 6.1 - j * 0.49;
    k.cyl(0, 0, -3, r, r-0.49, 6, j < 4 ? plum : coral, PI/2);
    k.add(new T.SphereGeometry(r, 12, 8), j < 4 ? plum : coral);
    if (j === 10) k.add(new T.SphereGeometry(r-0.49, 10, 8), coral, 0, 0, -6);
    for (const side of [-1,1]) {
      k.cyl(side*r*0.4, -r*0.87, -2, r*0.25, r*0.36, r*0.42, '#ffbe99');
      k.cyl(side*r*0.4, -r*1.09, -2, r*0.18, r*0.2, 0.12, '#923560');
    }
    return k.mesh(hide);
  });
  const arms = Array.from({length: 8}, (_, i) => {
    const root = new T.Group();
    o.add(root);
    let parent: T.Object3D = root;
    const joints = segments.map((piece, j) => {
      const part = piece.clone();
      part.position.set(0, j ? 0 : 11, j ? -6 : -14);
      parent.add(part);
      parent = part;
      return part;
    });
    return { root, joints, points: joints.map(() => V()), angle: (i+0.5)*PI/4 };
  });
  const ink = new T.Mesh(new T.SphereGeometry(4, 16, 12), inkMaterial);
  ink.visible = false;
  return { o, arms, ink, octopus: true };
}

export function poseOctopus(k) {
  const t = k.t;
  k.o.position.set(k.pos.x, (k.rise-1)*80 + sin(t*1.6)*1.5, k.pos.z);
  k.o.rotation.y = k.yaw;
  k.pos.y = k.o.position.y + 26;
  for (const [i, arm] of k.arms.entries()) {
    const front = i === 0 || i === 7;
    const side = i < 4 ? 1 : -1;
    const swing = front ? k.swing || 0 : 0;
    arm.root.rotation.y = arm.angle + (front ? side * (0.3 - swing*0.62) : 0) + 0.09*sin(t+i);
    let previous = 0;
    for (const [j, part] of arm.joints.entries()) {
      const u = j/10;
      const wave = 0.46*sin(2.2*t + i*1.7 - u*5) + (front ? 0.58 : 0.22)*u;
      const curl = j < 3 ? -0.34 : wave + u*u*1.4;
      const angle = curl*(1-swing) + (k.lift || 0)*Number(front)*0.76 - swing*0.12;
      part.rotation.x = angle - previous;
      part.rotation.y = side * sin(t*1.3 + u*4 + i) * 0.11 * (1-swing);
      previous = angle;
    }
    arm.root.updateWorldMatrix(true, true);
    arm.joints.forEach((part, j) => arm.points[j].setFromMatrixPosition(part.matrixWorld));
  }
}
