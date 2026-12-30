import * as T from 'three';
import { abs, cos, dirOf, hypot, min, random, sin } from '../core/util';
import { clock } from './scene';
import { noise } from './textures';
import { sea } from './sea';
import { Particles } from './particles';
import { game } from '../game/state';

export const wakeMat = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  uniforms: { nt: { value: noise }, amb: Particles.amb, t: clock },
  vertexShader:
    'attribute vec2 q;varying vec2 u;varying vec3 w;void main(){u=q;w=position;vec4 p=viewMatrix*vec4(position,1.);p.xyz*=.985;gl_Position=projectionMatrix*p;}',
  fragmentShader: `uniform sampler2D nt;uniform vec3 amb;uniform float t;varying vec2 u;varying vec3 w;void main(){float v=abs(u.x),n=texture2D(nt,w.xz*.045).a*.6+texture2D(nt,w.zx*.013+t*.004).a*.5;
float arm=smoothstep(.62,.88,v)*smoothstep(1.,.9,v)*1.1,core=smoothstep(.42,.1,v)*.95;float a=(arm*(1.-u.y*.6)+core)*smoothstep(.35,.95,n+.45*(1.-u.y))*(1.-u.y)*(1.-u.y*.4);gl_FragColor=vec4(vec3(.86,.92,.94)*amb,clamp(a,0.,.85));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
});
export class Wake {
  B: number;
  /** 船が通った位置の記録 */
  h: any[];
  sp: number;
  skip: number;
  f: number;
  n: number;
  m: T.Mesh;
  constructor(B: number, n = 56, sp = 4) {
    this.B = B;
    this.h = [];
    this.sp = sp;
    this.skip = 1;
    this.f = (random() * 6) | 0;
    this.n = n;
    const g = new T.BufferGeometry(),
      ix = [];
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 15), 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('q', new T.BufferAttribute(new Float32Array(n * 10), 2).setUsage(T.DynamicDrawUsage));
    for (let i = 0; i < n - 1; i++)
      for (let j = 0; j < 4; j++) {
        const a = i * 5 + j;
        ix.push(a, a + 1, a + 5, a + 1, a + 6, a + 5);
      }
    g.setIndex(ix);
    this.m = new T.Mesh(g, wakeMat);
    this.m.frustumCulled = false;
    this.m.renderOrder = 2;
    game.world.add(this.m);
  }
  step(p, yaw, v, dt, L) {
    const h = this.h,
      f = dirOf(yaw),
      bx = p.x + f.x * L * 0.46,
      bz = p.z + f.z * L * 0.46;
    for (const q of h) q.a += dt;
    if (!h[1] || hypot(h[1].x - bx, h[1].z - bz) > this.sp) h.unshift({ x: bx, z: bz, yaw, a: 0, s: abs(v) });
    h[0] = { x: bx, z: bz, yaw, a: 0, s: abs(v) };
    if (h.length > this.n) h.pop();
    if (this.skip > 1 && ++this.f % this.skip) return;
    const P = this.m.geometry.attributes.position,
      Q = this.m.geometry.attributes.q;
    for (let i = 0; i < this.n; i++) {
      const q = h[min(i, h.length - 1)],
        w = this.B * 0.12 + q.a * this.B * 0.42 * min(1, q.s / 20) ** 0.5,
        rx = cos(q.yaw),
        rz = -sin(q.yaw),
        age = min(1, q.a / 11 + (i / this.n) * 0.3 + (1 - min(1, q.s / 14)) * 0.8);
      for (let j = 0; j < 5; j++) {
        const e = (j - 2) / 2,
          x = q.x + rx * e * w,
          z = q.z + rz * e * w;
        P.setXYZ(i * 5 + j, x, sea(x, z) + 0.12, z);
        Q.setXY(i * 5 + j, e, i >= h.length - 1 ? 1 : age);
      }
    }
    P.needsUpdate = Q.needsUpdate = true;
  }
}
