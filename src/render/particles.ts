import * as T from 'three';
import { V, cos, exp, lerp, max, min, random, rnd, sin } from '../core/util';
import { cam, scene } from './scene';
import { paint } from './textures';
import { boom } from '../audio/sound';
import { game } from '../game/state';

/* ---------- 粒子、航跡 ---------- */
const puff = paint(128, 128, (c, w) => {
  for (let i = 0; i < 60; i++) {
    const a = random() * 6.28,
      r = random() ** 0.6 * 34,
      x = 64 + cos(a) * r,
      y = 64 + sin(a) * r,
      q = rnd(10, 27),
      g = c.createRadialGradient(x, y, 0, x, y, q);
    g.addColorStop(0, 'rgba(255,255,255,.17)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  }
});
export class Particles {
  /** 画面の高さと明るさ。すべての粒子で共有する */
  static hh: { value: number };
  static amb: { value: T.Color };
  n: number;
  i: number;
  l: any[];
  g: T.BufferGeometry;
  m: T.Points;
  constructor(n: number, add?: boolean) {
    this.n = n;
    this.i = 0;
    this.l = Array.from({ length: n }, () => ({ life: 0 }));
    const g = (this.g = new T.BufferGeometry());
    for (const [a, s] of [
      ['position', 3],
      ['col', 4],
      ['sz', 2],
    ] as [string, number][])
      g.setAttribute(a, new T.BufferAttribute(new Float32Array(n * s), s).setUsage(T.DynamicDrawUsage));
    this.m = new T.Points(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: add ? T.AdditiveBlending : T.NormalBlending,
        uniforms: { m: { value: puff }, hh: Particles.hh, amb: Particles.amb },
        vertexShader:
          'attribute vec4 col;attribute vec2 sz;uniform float hh;varying vec4 c;varying float r;void main(){c=col;r=sz.y;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(sz.x*hh/max(-p.z,.1),900.);}',
        fragmentShader: `uniform sampler2D m;uniform vec3 amb;varying vec4 c;varying float r;void main(){vec2 p=gl_PointCoord-.5;float s=sin(r),q=cos(r);float a=texture2D(m,mat2(q,s,-s,q)*p*.95+.5).a*smoothstep(.5,.35,length(p));if(a*c.a<.004)discard;gl_FragColor=vec4(c.rgb${add ? '' : '*amb*(1.05-p.y*.7)'},a*c.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
      }),
    );
    this.m.frustumCulled = false;
    this.m.renderOrder = add ? 6 : 5;
    scene.add(this.m);
  }
  put(p, v, life, s0, s1, c, a = 1, grav = 0, drag = 0.6) {
    const q = this.l[(this.i = (this.i + 1) % this.n)];
    Object.assign(q, {
      x: p.x,
      y: p.y,
      z: p.z,
      vx: v.x,
      vy: v.y,
      vz: v.z,
      life,
      max: life,
      s0,
      s1,
      c,
      a,
      grav,
      drag,
      r: random() * 6.28,
      w: rnd(-0.5, 0.5),
    });
  }
  step(dt) {
    const { position: P, col: C, sz: S } = this.g.attributes;
    for (let i = 0; i < this.n; i++) {
      const q = this.l[i];
      if (q.life > 0) {
        q.life -= dt;
        const e = exp(-q.drag * dt);
        q.vx *= e;
        q.vy = q.vy * e - q.grav * dt;
        q.vz *= e;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.z += q.vz * dt;
        q.r += q.w * dt;
        const k = 1 - max(q.life, 0) / q.max;
        P.setXYZ(i, q.x, q.y, q.z);
        C.setXYZW(i, q.c[0], q.c[1], q.c[2], q.a * min(1, k * 12) * (1 - k) ** 1.3);
        S.setXY(i, lerp(q.s0, q.s1, Math.sqrt(k)), q.r);
      } else (S.setXY(i, 0, 0), C.setW(i, 0));
    }
    P.needsUpdate = C.needsUpdate = S.needsUpdate = true;
  }
  clear() {
    this.l.forEach(q => (q.life = 0));
  }
}
Particles.hh = { value: 500 };
Particles.amb = { value: new T.Color(1, 1, 1) };
export const smoke = new Particles(1500),
  fire = new Particles(600, true),
  WHITE = [0.92, 0.96, 0.98],
  tmp = V(),
  tv = V();
export const jit = (p, r) => tmp.set(p.x + rnd(-r, r), p.y + rnd(-r, r), p.z + rnd(-r, r));
export const farP = p => (game.FT && cam.position.distanceTo(p) > 260 ? 0.22 : 1);
export function splash(p, k = 1) {
  const fq = k * farP(p);
  for (let i = 0; i < 20 * fq; i++)
    smoke.put(
      jit(p, 0.7 * k),
      tv.set(rnd(-3, 3) * k, rnd(8, 30) * k ** 0.6, rnd(-3, 3) * k),
      rnd(1, 2),
      1.4 * k,
      5.5 * k,
      WHITE,
      0.8,
      17,
      0.4,
    );
  for (let i = 0; i < 8 * fq; i++) {
    const a = random() * 6.28;
    smoke.put(p, tv.set(cos(a) * 9 * k, 1.5, sin(a) * 9 * k), 1.4, 2 * k, 6 * k, WHITE, 0.45, 1, 1.6);
  }
  if (k > 0.5) boom(p, 0.25, 'splash');
}
export function blast(p, k = 1) {
  const fq = k * farP(p);
  for (let i = 0; i < 14 * fq; i++)
    fire.put(
      jit(p, 1.4 * k),
      tv.set(rnd(-9, 9), rnd(0, 14), rnd(-9, 9)).multiplyScalar(k ** 0.5),
      rnd(0.3, 0.8),
      2.4 * k,
      7 * k,
      [2.6, rnd(0.7, 1.3), 0.2],
      0.6,
      0,
      2.5,
    );
  fire.put(p, V(), 0.16, 9 * k, 17 * k, [3, 2, 0.9], 0.8);
  for (let i = 0; i < 12 * fq; i++) {
    const g = rnd(0.05, 0.16);
    smoke.put(
      jit(p, 2 * k),
      tv.set(rnd(-5, 5), rnd(3, 13), rnd(-5, 5)),
      rnd(1.8, 4),
      3 * k,
      14 * k,
      [g, g, g],
      0.75,
      -1.2,
      0.9,
    );
  }
  for (let i = 0; i < 14 * fq; i++)
    fire.put(p, tv.set(rnd(-26, 26), rnd(5, 34), rnd(-26, 26)), rnd(0.6, 1.4), 0.7, 0.3, [5, 2.4, 0.7], 1, 22, 0.3);
  boom(p, min(1, 0.45 * k), 'blast');
}
export function muzzle(p, d, k) {
  fire.put(tmp.copy(p).addScaledVector(d, 1.5 * k), V(), 0.13, 9 * k, 14 * k, [5, 3.2, 1.4], 1);
  if (farP(p) < 1) return;
  for (let i = 0; i < 4; i++)
    fire.put(
      tmp.copy(p).addScaledVector(d, i * 1.3 * k),
      tv.copy(d).multiplyScalar(26 * k),
      0.2,
      3 * k,
      5 * k,
      [4, 1.8, 0.5],
      0.9,
      0,
      4,
    );
  for (let i = 0; i < 5; i++)
    smoke.put(
      jit(p, 0.5),
      tv
        .copy(d)
        .multiplyScalar(rnd(7, 30) * k)
        .add(V(rnd(-2, 2), rnd(0, 3), rnd(-2, 2))),
      rnd(1, 2.4),
      2 * k,
      9 * k,
      [0.5, 0.46, 0.4],
      0.42,
      -0.5,
      2,
    );
}
