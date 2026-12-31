import * as T from 'three';
import { PI, V, sin, cos, max, toward } from '../core/util';
import { Kit, oval, shade } from './kit';

export function soldier(b: Kit, thigh: Kit, shin: Kit, cloth: string, vest: string, face: string, boot: string) {
  const web = shade(cloth, 1.32), shadow = shade(vest, 0.68);
  function round(k: Kit, x,y,z,w,h,d,color) {
    k.add(new T.SphereGeometry(1,10,7).scale(w,h,d),color,x,y,z);
  }
  function link(a: T.Vector3, z: T.Vector3, r: number, color: string) {
    const dir = z.clone().sub(a);
    const mid = a.clone().lerp(z,0.5);
    const g = new T.CylinderGeometry(r*0.86,r,dir.length(),9);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0), dir.normalize()));
    b.add(g,color,mid.x,mid.y,mid.z);
  }
  // 胴体、ベルト、背負い袋
  b.prism(oval(0.41,0.31),0.82,1.44,cloth,1.18);
  b.prism(oval(0.51,0.4,12,0.55),1.02,1.47,vest,0.94);
  b.prism(oval(0.49,0.36),0.93,1.01,shadow);
  b.box(0,0.97,-0.186,0.095,0.055,0.025,'#968468');
  b.box(0,1.24,0.25,0.37,0.46,0.2,cloth);
  b.box(0,1.38,0.31,0.39,0.13,0.12,web,0.1);
  b.box(0,1.15,0.34,0.29,0.17,0.09,vest);
  b.cyl(0,1.49,0,0.093,0.105,0.16,face);
  // 鼻、耳、眉、目、ヘルメットの縁
  round(b,0,1.66,-0.02,0.134,0.171,0.15,face);
  round(b,0,1.626,-0.087,0.106,0.115,0.086,face);
  round(b,0,1.627,-0.172,0.026,0.036,0.026,shade(face,0.92));
  b.box(0,1.574,-0.165,0.059,0.009,0.01,'#814f3e');
  b.add(new T.SphereGeometry(1,16,9,0,2*PI,0,1.72).scale(0.182,0.164,0.205),cloth,0,1.73,0);
  b.add(new T.CylinderGeometry(0.183,0.19,0.039,16).scale(1,1,1.14),vest,0,1.724,0);
  b.add(new T.CylinderGeometry(0.194,0.196,0.014,16).scale(1,1,1.15),shadow,0,1.701,0);
  b.box(0,1.764,-0.203,0.078,0.087,0.024,vest);
  for(const q of [-1,1]) {
    round(b,q*0.133,1.644,-0.009,0.032,0.046,0.028,face);
    round(b,q*0.053,1.654,-0.164,0.02,0.012,0.009,'#312923');
    b.box(q*0.054,1.679,-0.159,0.058,0.012,0.014,'#493327',0,-q*0.26,q*0.1);
    link(V(q*0.146,1.71,-0.04),V(q*0.078,1.52,-0.117),0.014,shadow);
    link(V(q*0.078,1.52,-0.117),V(0,1.511,-0.113),0.014,shadow);
    b.box(q*0.15,1.301,-0.18,0.06,0.39,0.042,web);
    b.box(q*0.115,1.23,0.362,0.037,0.46,0.031,shadow);
    b.box(q*0.115,1.29,0.384,0.05,0.045,0.021,web);
    b.box(q*0.235,0.988,0,0.106,0.142,0.17,vest);
    const shoulder = V(q*0.249,1.403,0);
    const elbow = V(q*0.32,1.165,q>0?-0.235:-0.15);
    const hand = V(q>0?0.035:0.065,1.25,q>0?-0.54:-0.315);
    round(b,shoulder.x,shoulder.y,0,0.109,0.114,0.119,cloth);
    link(shoulder,elbow,0.105,cloth);
    round(b,elbow.x,elbow.y,elbow.z,0.086,0.09,0.091,vest);
    link(elbow,hand,0.086,cloth);
    round(b,hand.x,hand.y,hand.z,0.067,0.07,0.09,shadow);
    b.box(q*0.345,1.34,-0.045,0.028,0.079,0.088,web,0.44);
  }
  for(let i=-1;i<=1;i++){
    b.box(i*0.117,1.115,-0.21,0.104,0.17,0.08,cloth);
    b.box(i*0.117,1.16,-0.256,0.106,0.055,0.021,web);
  }
  // ひざを原点にして、すねと靴をまとめて動かす。
  thigh.cyl(0,-0.18,0,0.119,0.092,0.433,cloth);
  thigh.box(0,-0.197,0,0.244,0.14,0.176,vest);
  round(shin,0,0,0,0.099,0.111,0.104,cloth);
  round(shin,0,-0.012,-0.076,0.095,0.096,0.05,shadow);
  shin.cyl(0,-0.17,0,0.097,0.076,0.303,cloth);
  shin.cyl(0,-0.303,0,0.088,0.077,0.18,boot);
  round(shin,0,-0.375,-0.058,0.092,0.067,0.162,boot);
  shin.box(0,-0.419,-0.058,0.184,0.04,0.298,'#15191a');
}

export function stride(t, run, dt) {
  t.legs.forEach((leg,i) => {
    const phase = t.step + i*PI;
    const bend = run ? 0.18 + max(0, -cos(phase))*0.96 : 0.1;
    const swing = run ? sin(phase)*0.57 : i ? -0.12 : 0.12;
    leg.rotation.x = toward(leg.rotation.x, swing + bend*0.5, dt*12);
    leg.children[0].rotation.x = toward(leg.children[0].rotation.x, -bend, dt*15);
  });
  const body = t.o.children[0];
  body.rotation.x = toward(body.rotation.x, run ? -0.08 : 0, dt*1.4);
  body.rotation.y = run ? sin(t.step)*0.075 : 0;
  body.position.y = run ? 0.025*cos(t.step*2) : 0;
}
