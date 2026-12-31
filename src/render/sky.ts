import * as T from 'three';
import { lerp, smooth } from '../core/util';
import { R, cam, scene, sun, sunDir } from './scene';

/* 空: 起動時に1枚の全天画像に描き、背景、海の反射、機体への映り込みで共有する */
export const skyRT = new T.WebGLRenderTarget(1024, 512, {
  type: T.HalfFloatType,
  minFilter: T.LinearFilter,
  magFilter: T.LinearFilter,
  depthBuffer: false,
});
skyRT.texture.mapping = T.EquirectangularReflectionMapping;
skyRT.texture.wrapS = T.RepeatWrapping;
const skyMat = new T.ShaderMaterial({
  uniforms: { sun: { value: sunDir } },
  depthTest: false,
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `
varying vec2 u;uniform vec3 sun;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
void main(){float a=(u.x-.5)*6.28318,e=(u.y-.5)*3.14159;vec3 d=vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e));
float y=max(d.y,0.),low=1.-smoothstep(.12,.5,sun.y),s=max(dot(d,sun),0.);
vec3 zen=mix(vec3(.07,.19,.46),vec3(.09,.15,.33),low),hor=mix(vec3(.52,.68,.82),vec3(.86,.62,.44),low);
vec3 c=mix(hor,zen,pow(smoothstep(0.,.75,y),.55));
vec3 warm=mix(vec3(1.,.93,.8),vec3(1.,.6,.28),low);
c+=warm*(pow(s,6.)*.22+pow(s,40.)*.4+pow(s,400.)*1.6);
if(d.y>0.){vec2 p=d.xz/(d.y+.13)*1.15+3.;float q=fbm(p*1.1+fbm(p*.7)*.7),cv=smoothstep(.47,.74,q);
 float lit=clamp((q-fbm(p*1.1+normalize(sun.xz+.001)*.16+fbm(p*.7)*.7))*3.2+.62,0.,1.);
 vec3 cl=mix(vec3(.42,.48,.56),vec3(1.12,1.08,1.02),lit)*mix(vec3(1.),warm*1.05,low*.8)+warm*pow(s,10.)*.35;
 c=mix(c,cl,cv*smoothstep(.015,.16,d.y)*.93);}
c+=warm*smoothstep(.99955,.9998,dot(d,sun))*26.;
if(d.y<0.)c=mix(c,hor*.35,smoothstep(0.,-.25,d.y));
gl_FragColor=vec4(c,1.);}`,
});
const quad = new T.Mesh(new T.PlaneGeometry(2, 2), skyMat);
quad.frustumCulled = false;
const quadScene = new T.Scene();
quadScene.add(quad);
const pm = new T.PMREMGenerator(R);
let envRT: T.WebGLCubeRenderTarget;
const renderedSun = new T.Vector3();
let valid = false;
R.domElement.addEventListener('webglcontextlost', () => { valid = false; });
export const EQ = 'vec2 eq(vec3 d){return vec2(atan(d.z,d.x)*.1591549+.5,asin(clamp(d.y,-1.,1.))*.3183099+.5);}';
export const dome = new T.Mesh(
  new T.SphereGeometry(8000, 32, 16),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { sky: { value: skyRT.texture } },
    vertexShader:
      'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      EQ +
      'varying vec3 d;uniform sampler2D sky;void main(){gl_FragColor=vec4(texture2D(sky,eq(normalize(d))).rgb,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  }),
);
dome.renderOrder = -10;
dome.frustumCulled = false;
scene.add(dome);
export function setSky(s) {
  sunDir.fromArray(s).normalize();
  // 同じ海域での出撃や再戦では、全天画像と反射用のマップを再利用する。
  if (!valid || !renderedSun.equals(sunDir)) {
    R.setRenderTarget(skyRT);
    R.render(quadScene, cam);
    R.setRenderTarget(null);
    envRT?.dispose();
    envRT = pm.fromEquirectangular(skyRT.texture);
    scene.environment = envRT.texture;
    renderedSun.copy(sunDir);
    valid = true;
  }
  scene.environmentIntensity = 1.05;
  const low = 1 - smooth(0.12, 0.5, sunDir.y);
  scene.fog.color.setRGB(lerp(0.52, 0.8, low), lerp(0.68, 0.62, low), lerp(0.82, 0.5, low));
  sun.color.setRGB(1, lerp(0.94, 0.7, low), lerp(0.84, 0.42, low));
}
