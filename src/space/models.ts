import { coat, valid } from './spray';
import * as T from 'three';
import { Kit } from '../models/kit';
import { layers, type Design } from '../data/workshop';

const mat = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.53,
  metalness: 0.24,
  side: T.DoubleSide,
});
function model(id: number, design?: Design) {
  const m = new Kit();
  const hull = [
    '#cad8ee',
    '#5281ad',
    '#84acbf',
    '#847ac7',
    '#777e95',
    '#425275',
    '#859aaa',
    '#a1aaba',
    '#abebff',
    '#f9f3dd',
    '#454669',
    '#ff793a',
    '#718b6a',
  ][id];
  const accent = [
    '#ed9031',
    '#f4d680',
    '#f87141',
    '#7eefff',
    '#eb5048',
    '#a486ff',
    '#ac4332',
    '#333949',
    '#397bfb',
    '#5acbac',
    '#ac62ff',
    '#ffdd5c',
    '#edb937',
  ][id];
  const steel = '#455571',
    dark = '#18253e',
    glass = '#4efaff',
    white = '#e1efff';
  function pod(x: number, z: number, l: number, w: number) {
    m.box(x, 0, z, l, 1.8, w, dark);
    m.box(x, 0.95, z, l * 0.87, 0.65, w * 0.87, hull);
    m.box(x + l * 0.18, 1.31, z, l * 0.12, 0.12, w * 0.91, accent);
    for (let i = 0; i < 3; i++) m.box(x - l * 0.29 + i * 0.52, 1.32, z, 0.25, 0.13, w * 0.68, steel);
    m.cyl(x - l * 0.5, 0, z, w * 0.39, w * 0.46, 1.1, steel, 0, 0, Math.PI / 2);
    m.cyl(x - l * 0.5 - 0.57, 0, z, w * 0.32, w * 0.34, 0.18, glass, 0, 0, Math.PI / 2);
  }
  function gun(x: number, z: number, n: number, y = 1.55) {
    m.cyl(x, y, z, 1.14, 1.36, 0.56, dark);
    m.box(x, y + 0.58, z, 1.96, 0.8, 1.95, hull);
    for (let i = 0; i < n; i++) m.box(x + 1.85, y + 0.62, z + (i - (n - 1) / 2) * 0.55, 3.15, 0.24, 0.23, steel);
  }
  function bridge(x: number, z: number, h: number) {
    for (let i = 0; i < h; i++) {
      m.box(x, 1.8 + i * 0.8, z, 3.8 - i * 0.43, 0.72, 3.2 - i * 0.34, i % 2 ? hull : steel);
      m.box(x + 0.14, 2.2 + i * 0.8, z, 3.5 - i * 0.43, 0.15, 3.3 - i * 0.34, glass);
    }
    m.box(x, 2.2 + h * 0.8, z, 0.24, 2.8, 0.24, dark);
    m.box(x, 2.75 + h * 0.8, z, 0.28, 0.25, 3.6, accent);
  }
  if (id === 13 && design) {
    layers.forEach((l, j) =>
      Array.from(design[l]).forEach((p, i) => {
        if (p === '.') return;
        const x = (3 - Math.floor(i / 7)) * 3.3,
          z = ((i % 7) - 3) * 3.3;
        m.box(x, 2 * j, z, 3.2, 2, 3.2, p === 'G' ? steel : p === 'E' ? glass : p === 'C' ? white : design.color);
        if (p === 'G') m.box(x + 1.5, 2 * j + 1, z, 4, 0.65, 0.65, dark);
      }),
    );
  } else if (id === 3) {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        x = 9 * Math.cos(a),
        z = 9 * Math.sin(a);
      m.box(x, 0, z, 4, 2, 4.7, hull, 0, -a, 0);
      m.box(x, 1.2, z, 3.3, 0.52, 3.2, steel, 0, -a, 0);
      m.box(x, 1.6, z, 2, 0.24, 0.66, glass, 0, -a, 0);
      if (i % 3 === 0) m.box(x * 0.5, 0, z * 0.5, 8, 1.3, 2, hull, 0, -a, 0);
    }
    for (let i = 0; i < 6; i++) m.cyl(0, i * 0.92, 0, 5 - i * 0.62, 5.6 - i * 0.62, 0.9, i % 2 ? steel : hull);
    m.cyl(0, 5.45, 0, 1.46, 1.46, 1, glass);
  } else if (id >= 8) {
    const span = [11, 13, 14, 12, 13][id - 8];
    for (const s of [-1, 1]) {
      const tip = id === 9 ? 3 : id === 10 ? -9 : -6;
      m.prism(
        [
          [7, 0],
          [tip, span * s],
          [-11, span * s * 0.8],
          [-6, 0],
        ],
        -0.42,
        0.2,
        hull,
        0.96,
      );
      m.prism(
        [
          [3, 0],
          [tip, span * s],
          [-10, span * s * 0.78],
          [-4, 0],
        ],
        0.21,
        0.42,
        accent,
        0.8,
      );
      pod(-4, s * 3, id === 12 ? 15 : 11, 2.85);
      if (id === 12) pod(-3, s * 8, 9, 2.5);
      m.box(-6, 1.65, s * 3, 4, 0.22, 4, steel, s * 0.98, 0, 0);
      if (id !== 10) m.cyl(2, 0, span * s * 0.72, 0.31, 0.37, 6, white, 0, 0, Math.PI / 2);
    }
    m.prism(
      [
        [-9, -2.4],
        [6, -1.6],
        [14, 0],
        [6, 1.6],
        [-9, 2.4],
      ],
      -0.9,
      1.6,
      hull,
      0.73,
    );
    m.prism(
      [
        [-2, -1],
        [3, -1.2],
        [6, 0],
        [3, 1.2],
        [-2, 1],
      ],
      1.6,
      2.6,
      id === 11 ? dark : '#3185a9',
      0.53,
    );
  } else {
    const naval = id === 6 || id === 7,
      w = id === 4 ? 5 : id === 5 ? 2.5 : 3.6;
    const outline = [
      [-12, -w],
      [6, -w],
      [12, -w * 0.6],
      [15, 0],
      [12, w * 0.6],
      [6, w],
      [-12, w],
    ];
    m.prism(outline, -2.2, 0.1, naval ? '#a33735' : dark, 1.02);
    m.prism(outline, 0.1, 1.5, hull, 0.92);
    for (const q of [-1, 1]) {
      m.box(-2, 0.18, q * w, 19, 0.4, 0.3, accent);
      for (let i = 0; i < 12; i++)
        m.box(-10 + i * 1.31, 0.74, q * w * 0.982, 0.62, 0.23, 0.18, i % 4 ? glass : accent);
      if (naval) {
        pod(-8, q * 4, 9, 2.05);
        for (let i = 0; i < 3; i++) gun(-4 + i * 2.6, q * 2.6, 2, 1.28);
      } else {
        const outer = id === 1 ? 6 : id === 2 ? 7 : id === 4 ? 8 : 5;
        m.box(-4, 0, q * 4, 8, 0.9, 6, steel);
        pod(-3, q * outer, id === 2 ? 14 : 19, 3.3);
        if (id === 1) {
          m.box(-1, 1.56, q * 5.7, 25, 0.65, 5.1, steel);
          for (const z of [3.6, 7.8]) m.box(-1, 1.95, q * z, 24, 0.1, 0.16, white);
          for (let i = 0; i < 9; i++) m.box(i * 2.6 - 11, 1.95, q * 5.7, 1.2, 0.1, 0.16, accent);
        } else if (id === 0 || id === 4) {
          m.prism(
            [
              [-11, 0],
              [3, 0],
              [-7, q * 10],
              [-12, q * 10],
            ],
            0.48,
            1.06,
            hull,
            0.9,
          );
          gun(-5, q * outer, 2);
          gun(1, q * outer, 2);
        } else if (id === 2) {
          for (let i = 0; i < 5; i++) m.box(-6 + 1.4 * i, 1.48, q * outer, 0.92, 0.48, 2, accent);
        }
      }
    }
    if (naval) {
      m.box(0, 1.5, 0, 20, 0.1, 4.8, '#ad9479');
      gun(-9, 0, 3);
      gun(5, 0, 3);
      gun(9, 0, 3);
      bridge(0, 0, id === 6 ? 6 : 4);
      bridge(-5, 0, 2);
    } else {
      bridge(-5, 0, id === 5 ? 1 : 3);
      if (id === 0 || id === 4) {
        for (const q of [-1, 1]) m.box(7, 1.72, q * 1.5, 13, 0.84, 1.22, steel);
        m.box(8, 1.84, 0, 14, 0.52, 1, glass);
      } else if (id !== 1) gun(4, 0, 2);
      else m.box(6, 1.58, 0, 11, 0.2, 1, accent);
    }
  }
  return m.mesh(mat);
}

// 戦闘用の絵は立体モデルから一度だけ作り、80機分の3D描画を毎フレーム繰り返さない。
let renderer: T.WebGLRenderer;
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-20, 20, 14, -14, 1, 150);
const sun = new T.DirectionalLight(0xfff4db, 3.4),
  rim = new T.DirectionalLight(0x69bbff, 3);
sun.position.set(4, 10, 6);
rim.position.set(-2, 3, -9);
scene.add(sun, rim, new T.HemisphereLight(0xcceaff, 0x7886bd, 1.65));
const fleet = new Map<number, T.Mesh>(),
  icons = new Map<number, HTMLCanvasElement>();
const skins = new Map<number, ReturnType<typeof coat>>();
export function paint(id: number, design: Design, angle: number, icon = false, ink = '') {
  if (!renderer) renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  const size = icon ? 224 : 680;
  if (renderer.domElement.width !== size) renderer.setSize(size, icon ? size : 340, false);
  if (!fleet.has(id)) fleet.set(id, model(id, design));
  const ship = fleet.get(id)!;
  if (!skins.has(id)) skins.set(id, coat(ship.geometry, mat));
  const skin = skins.get(id)!;
  skin.apply(ink);
  ship.material = skin.material;
  scene.add(ship);
  ship.rotation.y = angle;
  camera.top = icon ? 18 : 10;
  camera.bottom = -camera.top;
  camera.right = icon ? 18 : 20;
  camera.left = -camera.right;
  camera.updateProjectionMatrix();
  camera.position.set(0, icon ? 50 : 26, icon ? 17 : 49);
  camera.lookAt(0, 0, 0);
  renderer.render(scene, camera);
  scene.remove(ship);
  return renderer.domElement;
}
const lastPaint = new Map<number, string>();
export function icon(id: number, ink = '', slot = 0, design?: Design) {
  if (!Number.isInteger(id) || id < 0 || id > 13) return null;
  if (!valid(ink)) ink = '';
  const key = id + slot * 20;
  if (!icons.has(key) || lastPaint.get(key) !== ink) {
    const el = document.createElement('canvas');
    el.width = el.height = 224;
    el.getContext('2d')!.drawImage(paint(id, design, 0, true, ink), 0, 0);
    icons.set(key, el);
    lastPaint.set(key, ink);
  }
  return icons.get(key);
}
export function hit(id: number, x: number, y: number) {
  const ray = new T.Raycaster();
  ray.setFromCamera(new T.Vector2(x * 2 - 1, 1 - y * 2), camera);
  return ray.intersectObject(fleet.get(id)!, false)[0]?.uv;
}
export function refreshCustom() {
  fleet.get(13)?.geometry.dispose();
  fleet.delete(13);
  skins.get(13)?.dispose();
  skins.delete(13);
  for (const key of [13, 33, 53]) icons.delete(key);
}
