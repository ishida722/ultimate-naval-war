import * as T from 'three';
import { PI, V, sin, cos, max, toward } from '../core/util';
import { Kit, oval, shade } from './kit';

export function soldier(b: Kit, thigh: Kit, shin: Kit, cloth: string, vest: string, face: string, boot: string, foe = false) {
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
  const head = new Set<any>(), arms = new Map<any,number>();
  const markHead = (start:number) => b.g.slice(start).forEach(([g])=>head.add(g));
  const helmet = b.g.length;
  // 鼻、耳、眉、目、ヘルメットの縁
  round(b,0,1.66,-0.02,0.125,0.169,0.15,face);
  round(b,0,1.664,0.045,0.129,0.126,0.104,'#282522');
  round(b,0,1.626,-0.087,0.101,0.115,0.086,face);
  round(b,0,1.627,-0.172,0.021,0.036,0.022,shade(face,0.92));
  b.box(0,1.574,-0.165,0.059,0.009,0.01,'#814f3e');
  b.add(new T.SphereGeometry(1,16,9,0,2*PI,0,1.72).scale(0.167,0.149,0.192),cloth,0,1.73,0);
  b.add(new T.CylinderGeometry(0.168,0.174,0.039,16).scale(1,1,1.14),vest,0,1.724,0);
  b.add(new T.CylinderGeometry(0.177,0.18,0.014,16).scale(1,1,1.15),shadow,0,1.701,0);
  // 覆い付きの鉄帽、保護ゴーグル、耳当てと通話マイク。
  b.box(0,1.764,-0.183,0.067,0.067,0.021,shadow);
  b.box(0,1.764,-0.197,0.036,0.039,0.012,web);
  b.box(0,1.652,-0.18,0.05,0.012,0.014,boot);
  link(V(-0.158,1.62,-0.03),V(-0.061,1.568,-0.18),0.005,boot);
  round(b,-0.057,1.568,-0.18,0.022,0.013,0.014,boot);
  markHead(helmet);
  b.cyl(0,1.489,0,0.143,0.17,0.065,cloth);
  for(let i=0;i<4;i++) {
    b.box(0,1.22+i*0.053,-0.201,0.31,0.026,0.014,shadow);
    b.box(0,1.1+i*0.036,0.393,0.239,0.016,0.01,web);
  }
  // 背のうの雨ぶた、持ち手と左右のポケット。
  round(b,0,1.421,0.263,0.205,0.078,0.119,cloth);
  b.box(0,1.487,0.26,0.126,0.032,0.029,shadow);
  b.box(0,1.333,0.378,0.138,0.042,0.012,shadow);
  b.box(0,1.333,0.385,0.105,0.013,0.004,'#aeac89');
  for(const q of [-1,1]) {
    const ear = b.g.length;
    round(b,q*0.133,1.644,-0.009,0.032,0.046,0.028,face);
    round(b,q*0.145,1.644,-0.009,0.029,0.06,0.053,shadow);
    round(b,q*0.164,1.644,-0.009,0.018,0.046,0.039,vest);
    round(b,q*0.057,1.652,-0.156,0.062,0.032,0.027,boot);
    round(b,q*0.057,1.652,-0.162,0.056,0.026,0.025,'#263941');
    b.box(q*0.055,1.666,-0.183,0.051,0.004,0.003,'#91a6a0',0,-q*0.15);
    markHead(ear);
    round(b,q*0.204,1.17,0.26,0.054,0.128,0.083,cloth);
    b.box(q*0.218,1.21,0.284,0.062,0.027,0.12,web);
    const strap = b.g.length;
    b.box(q*0.054,1.679,-0.159,0.058,0.012,0.014,'#493327',0,-q*0.26,q*0.1);
    link(V(q*0.146,1.71,-0.04),V(q*0.078,1.52,-0.117),0.014,shadow);
    link(V(q*0.078,1.52,-0.117),V(0,1.511,-0.113),0.014,shadow);
    markHead(strap);
    b.box(q*0.15,1.301,-0.18,0.06,0.39,0.042,web);
    b.box(q*0.115,1.23,0.362,0.037,0.46,0.031,shadow);
    b.box(q*0.115,1.29,0.384,0.05,0.045,0.021,web);
    b.box(q*0.235,0.988,0,0.106,0.142,0.17,vest);
    const shoulder = V(q*0.249,1.403,0);
    const elbow = V(q*0.32,1.165,q>0?-0.235:-0.15);
    const hand = V(q>0?0.035:0.065,1.25,q>0?-0.54:-0.315);
    round(b,shoulder.x,shoulder.y,0,0.109,0.114,0.119,cloth);
    const sleeve = b.g.length;
    link(shoulder,elbow,0.105,cloth);
    round(b,elbow.x,elbow.y,elbow.z,0.086,0.09,0.091,vest);
    link(elbow,hand,0.086,cloth);
    round(b,hand.x,hand.y,hand.z,0.059,0.061,0.078,shadow);
    for(let j=0;j<4;j++) round(b,hand.x+q*0.052,hand.y-0.012,hand.z+j*0.027-0.04,0.023,0.039,0.016,vest);
    b.g.slice(sleeve).forEach(([g])=>arms.set(g,q));
    b.box(q*0.365,1.34,-0.045,0.025,0.113,0.127,vest,0.44);
    if (!foe) {
      b.box(q*0.38,1.34,-0.045,0.006,0.066,0.1,'#dddccd',0.44);
      b.cyl(q*0.385,1.34,-0.045,0.021,0.021,0.006,'#ad2833',0,0,PI/2);
    }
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
  round(shin,0,-0.012,-0.103,0.077,0.079,0.035,vest);
  for(let j=0;j<3;j++) {
    shin.box(0,-0.045+j*0.032,-0.137,0.091,0.008,0.006,shadow);
    shin.box(0,-0.255-j*0.026,-0.084,0.094,0.009,0.012,'#44423a',0,0,j%2?0.12:-0.12);
  }
  shin.cyl(0,-0.303,0,0.088,0.077,0.18,boot);
  round(shin,0,-0.375,-0.058,0.092,0.067,0.162,boot);
  shin.box(0,-0.419,-0.058,0.184,0.04,0.298,'#15191a');
  return {head, arms, gearStart:b.g.length};

}

// 操作中の兵士だけに伏せ姿勢を作る。腰を軸に上体を倒し、顔と銃は前に向ける。
export function crawlMesh(geometry:T.BufferGeometry, kit:Kit, parts:ReturnType<typeof soldier>) {
  const mesh = geometry.clone();
  const low = mesh.attributes.position.clone();
  const normals = mesh.attributes.normal.clone();
  const reach = low.clone(), opposite = low.clone();
  const v = V(), n = V(), axis = V(1,0,0);
  let i = 0;
  kit.g.forEach(([g], index) => {
    const head = parts.head.has(g), arm = parts.arms.get(g);
    if (index >= parts.gearStart) g.computeBoundingBox();
    const gear = index >= parts.gearStart && g.boundingBox.getCenter(v).z < -0.1;
    for (let j=0;j<g.attributes.position.count;j++,i++) {
      v.fromBufferAttribute(low,i);
      n.fromBufferAttribute(normals,i);
      const {x,y,z} = v;
      let pull = 0;
      if (head) v.set(x,y-1.13,z-0.71);
      else if (gear) v.set(x,y-0.99,z-0.54);
      else if (arm) {
        const elbow = Math.min(1,Math.abs(x)/0.29);
        v.set(x*1.18,0.27+(y-1.25)*0.88-0.07*elbow,z-0.54+0.19*elbow);
        pull = arm*elbow*0.14;
      } else {
        v.y -= 0.86;
        v.applyAxisAngle(axis,-1.38);
        n.applyAxisAngle(axis,-1.38);
        v.y += 0.255;
      }
      low.setXYZ(i,v.x,v.y,v.z);
      normals.setXYZ(i,n.x,n.y,n.z);
      reach.setXYZ(i,v.x,v.y,v.z+pull);
      opposite.setXYZ(i,v.x,v.y,v.z-pull);
    }
  });
  mesh.morphAttributes.position=[low,reach,opposite];
  mesh.morphAttributes.normal=[normals,normals,normals];
  return mesh;
}

export function stride(t, run, dt) {
  const low = t.low = toward(t.low || 0, t.prone ? 1 : 0, dt*3);
  const pull = run ? sin(t.step) : 0;

  t.legs.forEach((leg,i) => {
    const phase = t.step + i*PI;
    const bend = run ? 0.18 + max(0, -cos(phase))*0.96 : 0.1;
    const swing = run ? sin(phase)*0.57 : i ? -0.12 : 0.12;
    leg.position.y = 0.86 - 0.605*low;
    leg.rotation.z = (i ? 1 : -1)*low*(0.18+0.12*(run ? sin(phase):0));
    leg.rotation.y = (i ? 1 : -1)*low*(0.28+0.24*(run ? sin(phase):0));
    leg.rotation.x = toward(leg.rotation.x, (swing + bend*0.5)*(1-low) - 1.23*low, dt*12);
    leg.children[0].rotation.x = toward(leg.children[0].rotation.x, -bend*(1-low)-low*(0.62+0.25*(run ? sin(phase):0)), dt*15);
  });
  const body = t.o.children[0];
  if (body.morphTargetInfluences) {
    body.morphTargetInfluences[0]=low*(1-Math.abs(pull));
    body.morphTargetInfluences[1]=low*max(0,pull);
    body.morphTargetInfluences[2]=low*max(0,-pull);
  }
  body.rotation.x = toward(body.rotation.x, run ? -0.08 : 0, dt*1.4);
  body.rotation.y = run ? sin(t.step)*0.075 : 0;
  t.breath = (t.breath || 0) + dt * 2.5;
  body.position.y = run ? 0.025*cos(t.step*2) : 0.006*sin(t.breath);
  body.rotation.z = run ? 0.024*cos(t.step) : 0;
}
