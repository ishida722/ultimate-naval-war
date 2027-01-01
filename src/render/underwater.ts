import * as T from 'three';
import { ocean, haze } from './sea';
import { PI, cos, rnd, sin } from '../core/util';
import { cam, clock, scene, sun } from './scene';
import { noise } from './textures';
import { dome } from './sky';
import { landMat } from './materials';
import { Kit } from '../models/kit';
import { wakeMat } from './wake';
import { cur, game } from '../game/state';

// 水中の景色: 色の付いた霧、下から見た海面、海底
export const peris = () => {
    const c = cur();
    return (
      game.state === 'play' &&
      !!c.sub &&
      c.depth > 5 &&
      c.depth <= 13 &&
      !game.first &&
      !game.flying &&
      !game.riding &&
      !game.onCV
    );
  },
  under = () => game.state === 'play' && !!cur().sub && cur().depth > 13;
export function sceneUnder() {
  const u = under();
  if (u && !game.seaU?.parent) {
    game.seaU = new T.Group();
    const m = new T.Mesh(
      new T.CircleGeometry(5000, 64).rotateX(PI / 2),
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { t: clock, n: { value: noise } },
        vertexShader:
          'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader: `varying vec3 w;uniform float t;uniform sampler2D n;void main(){vec3 v=w-cameraPosition;float d=length(v),up=v.y/d;vec2 q=w.xz*.02;float a=texture2D(n,q+t*.012).a,b=texture2D(n,q.yx*1.4-t*.015).a,c=pow(1.-abs(a-b),9.);vec3 base=mix(vec3(.02,.17,.23),vec3(.2,.62,.68),smoothstep(.05,.75,up));base+=vec3(.35,.6,.55)*c*smoothstep(.04,.5,up)*.55;gl_FragColor=vec4(mix(base,vec3(.016,.13,.18),1.-exp(-d*.0065)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
      }),
    );
    m.frustumCulled = false;
    game.seaU.top = m;
    game.seaU.add(m);
    const bed = new T.Mesh(new T.PlaneGeometry(2600, 2400, 90, 80).rotateX(-PI / 2), landMat),
      p = bed.geometry.attributes.position,
      c = new Float32Array(p.count * 3).fill(0.42);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i);
      p.setY(i, -64 + sin(x * 0.021) * 5 + cos(z * 0.027 + x * 0.008) * 6 + rnd(-1, 1));
      c[i * 3] = 0.5;
      c[i * 3 + 2] = 0.32;
    }
    bed.geometry.setAttribute('color', new T.BufferAttribute(c, 3));
    bed.geometry.computeVertexNormals();
    bed.position.z = -100;
    game.seaU.add(bed);
    const k = new Kit();
    for (const i of game.isles) k.cyl(i.x, -35, i.z, i.r * 0.97, i.r * 1.5, 60, '#6f6a58');
    if (game.isles.length) {
      const q = k.mesh(landMat);
      q.castShadow = false;
      game.seaU.add(q);
    }
    game.world.add(game.seaU);
  }
  if (u) game.seaU.top.position.set(cam.position.x, -0.4, cam.position.z);
  if (u === game.wasUnder) return;
  game.wasUnder = u;
  if (game.seaU) game.seaU.visible = u;
  ocean.visible = dome.visible = wakeMat.visible = !u;
  scene.background = u ? new T.Color(0.012, 0.1, 0.14) : null;
  sun.intensity = u ? 1.5 : scene.userData.sunlight ?? 3.4;
  scene.environmentIntensity = u ? 0.62 : 1.05;
  if (u) {
    scene.userData.f = scene.fog.color.clone();
    scene.fog.color.setRGB(0.016, 0.13, 0.18);
    if (scene.fog instanceof T.FogExp2) scene.fog.density = 0.0065;
  } else {
    scene.fog.color.copy(scene.userData.f);
    if (scene.fog instanceof T.FogExp2) scene.fog.density = haze.value;
  }
}
