import * as T from 'three';
import { $, V, min } from '../core/util';

/* ---------- 描画の準備 ---------- */
export const R = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
R.toneMapping = T.ACESFilmicToneMapping;
R.toneMappingExposure = 0.95;
R.shadowMap.enabled = true;
R.shadowMap.type = T.PCFShadowMap;

export const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(55, 1, 0.5, 9000);
cam.rotation.order = 'YXZ';
scene.fog = new T.FogExp2(0xffffff, 0.0005);
export const sun = new T.DirectionalLight(0xfff0d8, 3.4);
sun.castShadow = true;
const shadowSize = Math.min(innerWidth, innerHeight) < 720 ? 1024 : 2048;
sun.shadow.mapSize.set(shadowSize, shadowSize);
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 500 });
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.12;
scene.add(sun, sun.target);
export const sunDir = V(0, 1, 0),
  clock = { value: 0 };
