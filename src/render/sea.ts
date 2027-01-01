import * as T from 'three';
import { PI, cos, exp, sin } from '../core/util';
import { clock, scene, sun, sunDir } from './scene';
import { meshH } from '../world/terrain';
import { noise } from './textures';
import { EQ, skyRT } from './sky';

/* 海: 頂点の波と、画素ごとの細かい波を合成する。波の高さはCPU側の sea() と同じ式 */
const WAVES = [
  [0.36, 92, 0.4],
  [0.27, 57, -0.5],
  [0.18, 35, 1.1],
  [0.11, 21, -1.3],
  [0.07, 13, 0.1],
].map(([a, l, g]) => {
  const k = (2 * PI) / l;
  return [a, k * sin(g), k * cos(g), Math.sqrt(9.8 * k) * 0.8];
});
export const swell = {value:1};
export const sea = (x, z, t = clock.value) => {
  let h = 0;
  for (const [a, kx, kz, w] of WAVES) h += a * (2 * exp(sin(kx * x + kz * z + w * t) - 1) - 0.93);
  return h*swell.value;
};
const waveGL = `uniform float t,swell;const vec4 W[5]=vec4[5](${WAVES.map(w => `vec4(${w.map(v => v.toFixed(6))})`)});
vec3 wv(vec2 p){vec3 r=vec3(0.);for(int i=0;i<5;i++){float q=W[i].y*p.x+W[i].z*p.y+W[i].w*t,e=2.*exp(sin(q)-1.)*W[i].x,c=e*cos(q);r+=vec3(e-.93*W[i].x,c*W[i].y,c*W[i].z);}return r*swell;}`;
// 島の三角形から水深を出撃時に一度だけ記録する。1画素はゲーム内座標の4単位。
const coastSize = 768;
const depths = new Uint8Array(coastSize * coastSize);
const coast = new T.DataTexture(depths, coastSize, coastSize, T.RedFormat);
coast.magFilter = coast.minFilter = T.LinearFilter;
export const haze = { value: 0.00055 };
export function mapCoast(islands) {
  depths.fill(0);
  for (const island of islands) {
    const radius = island.r * 1.15;
    const pixel = x => Math.max(0, Math.min(coastSize, Math.floor(x / 4 + coastSize / 2)));
    const right = pixel(island.x+radius), bottom = pixel(island.z+radius);
    for (let j=pixel(island.z-radius); j<bottom; j++) {
      for (let i=pixel(island.x-radius); i<right; i++) {
        const x=(i+0.5-coastSize/2)*4, z=(j+0.5-coastSize/2)*4;
        const h=meshH(island,x,z);
        const fade=Math.min(1,(radius-Math.max(Math.abs(x-island.x),Math.abs(z-island.z)))/18);
        const cell=j*coastSize+i;
        depths[cell]=Math.max(depths[cell],Math.min(255,(h+6)*32)*fade);
      }
    }
  }
  coast.needsUpdate=true;
}
const seaMesh = () => {
  const pos = [0, 0, 0],
    idx = [],
    A = 144,
    N = 120;
  for (let i = 1; i <= N; i++) {
    const r = 2 * (Math.pow(1.0692, i) - 1) + i * 0.9;
    for (let j = 0; j < A; j++) pos.push(cos((j / A) * 2 * PI) * r, 0, sin((j / A) * 2 * PI) * r);
  }
  for (let j = 0; j < A; j++) idx.push(0, 1 + ((j + 1) % A), 1 + j);
  for (let i = 0; i < N - 1; i++)
    for (let j = 0; j < A; j++) {
      const a = 1 + i * A + j,
        b = 1 + i * A + ((j + 1) % A);
      idx.push(a, b, a + A, b, b + A, a + A);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: {
        t: clock, swell, haze, coast: { value: coast },
        sky: { value: skyRT.texture },
        nt: { value: noise },
        sun: { value: sunDir },
        sc: { value: sun.color },
      },
      side: T.DoubleSide,
      vertexShader:
        waveGL +
        'varying vec3 w;varying float ht;void main(){w=(modelMatrix*vec4(position,1.)).xyz;float f=1.-smoothstep(500.,1500.,length(position.xz));ht=wv(w.xz).x*f;w.y+=ht;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      fragmentShader:
        waveGL +
        EQ +
        `varying vec3 w;varying float ht;uniform sampler2D sky,nt,coast;uniform float haze;uniform vec3 sun,sc;
void main(){vec3 E=cameraPosition-w;float d=length(E);E/=d;vec3 q=wv(w.xz);float near=exp(-d*.0011),fine=exp(-d*.006);
vec2 a=texture2D(nt,w.xz*.021+vec2(.012,.017)*t).rg-.5,b=texture2D(nt,w.zx*.0083-vec2(.006,.004)*t).rg-.5,c=texture2D(nt,w.xz*.07+vec2(-.03,.02)*t).rg-.5;
vec2 s=q.yz*(.35+.65*near)+(a*.85+b*.9)*(.25+.75*near)+c*.7*fine;vec3 N=normalize(vec3(-s.x,1.,-s.y));
float nv=max(dot(N,E),0.),F=.02+.98*pow(1.-nv,5.);F*=mix(.62,1.,near);
vec3 r=reflect(-E,N);r.y=abs(r.y)+.015;r=normalize(r);vec3 rf=min(texture2D(sky,eq(r)).rgb,vec3(1.6));
float up=max(sun.y,.15),crest=smoothstep(-.3,1.1,q.x);
vec3 body=vec3(.004,.030,.046)+vec3(.006,.085,.092)*crest*(.45+.9*pow(max(dot(-E,sun),0.),3.))*up*1.6+vec3(.0,.012,.016)*nv;
float bank=texture2D(coast,w.xz/3072.+.5).r;
float shallow=smoothstep(.03,.77,bank);
body=mix(body,vec3(.033,.26,.235)*(.55+.55*up),shallow);
vec3 col=mix(body*sc*1.5,rf,F);
float sp=max(dot(r,sun),0.);col+=sc*(pow(sp,900.)*22.+pow(sp,120.)*.75);
float fm=texture2D(nt,w.xz*.031+a*.05).a*.6+texture2D(nt,w.zx*.011).a*.5;fm=smoothstep(.66,1.05,fm*smoothstep(.55,1.25,q.x))*near;col=mix(col,vec3(.8,.86,.88)*(.45+.6*sc),fm*.75);
float surf=1.-smoothstep(.035,.19,abs(bank-.65-.07*sin(t*1.9+w.x*.14+w.z*.09)-.12*a.x));
col=mix(col,vec3(.78,.89,.91)*sc,surf*near*smoothstep(.24,.84,texture2D(nt,w.xz*.056+a*.1-t*.014).a));
vec3 hz=-E;hz.y=.012;col=mix(col,min(texture2D(sky,eq(normalize(hz))).rgb,vec3(1.5)),1.-exp(-pow(d*haze,2.)));
gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    }),
  );
  m.frustumCulled = false;
  scene.add(m);
  return m;
};
export const ocean = seaMesh();
