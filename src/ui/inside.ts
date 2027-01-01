import { uniformMesh } from '../models/uniform';
import * as T from 'three';
import { $, clamp, V } from '../core/util';
import { game, key } from '../game/state';
import { Kit } from '../models/kit';
import { soldier, stride } from '../models/soldier';

const room = $('cabin'),
  map = $('floorplan');
const names = ['艦橋', '作戦室', '機関室'];
let x = 0,
  z = 1,
  tx = x,
  tz = z;
let cabin: ReturnType<typeof createCabin>;
function createCabin() {
  const renderer = new T.WebGLRenderer({ canvas: map, antialias: true });
  renderer.setSize(1344, 588, false);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-6, 6, 2.625, -2.625, 0.1, 60);
  scene.background = new T.Color('#071728');
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.66 });
  const k = new Kit(),
    steel = '#506578',
    trim = '#94afba',
    dark = '#172c39',
    gold = '#efaf36',
    blue = '#54ccdf';
  for (let j = 0; j < 3; j++) {
    const a = j * 10;
    k.box(a, -0.16, 0, 10, 0.3, 5.4, dark);
    for (let i = 0; i < 10; i++)
      for (let q = 0; q < 5; q++)
        k.box(a + i - 4.5, 0, q - 2, 0.98, 0.04, 0.98, (i + q) % 2 ? '#435566' : '#384b5b');
    for (const side of [-1, 1]) k.box(a, 0.03, side * 1.42, 10, 0.02, 0.055, gold);
    k.box(a, 1.6, -2.6, 10, 3.2, 0.18, steel);
    for (let i = -4; i <= 4; i += 2) {
      k.box(a + i, 1.53, -2.47, 1.9, 2.75, 0.16, dark);
      k.box(a + i, 1.55, -2.36, 1.72, 2.54, 0.1, steel);
      k.box(a + i, 2.96, -2.35, 1.42, 0.08, 0.11, '#dbffff');
      if (j === 0) {
        k.box(i, 1.98, -2.26, 1.65, 1, 0.08, '#81cfee');
        k.box(i, 1.65, -2.2, 1.65, 0.36, 0.04, '#246593');
        k.box(i, 2, -2.16, 0.054, 1.1, 0.07, dark);
        k.box(i, 0.55, -1.76, 1.86, 1, 0.82, dark);
        k.box(i, 1.13, -1.76, 1.84, 0.17, 0.92, trim, 0.31);
        k.box(i, 1.27, -1.88, 1.08, 0.06, 0.53, '#116964', 0.31);
        for (let n = -3; n <= 3; n++) k.box(i + n * 0.2, 1.15, -1.42, 0.1, 0.07, 0.12, n % 2 ? gold : blue);
      }
      if (j === 2) {
        const X = a + i;
        k.cyl(X, 1.02, -1.57, 0.75, 0.75, 1.9, dark);
        for (const y of [0.22, 0.9, 1.72]) k.cyl(X, y, -1.57, 0.8, 0.8, 0.17, trim);
        k.cyl(X, 2.29, -1.57, 0.28, 0.29, 0.8, '#ba6833');
        k.box(X, 1.3, -0.8, 0.67, 0.43, 0.09, '#23363f');
        for (let n = 0; n < 4; n++)
          k.box(X - 0.24 + n * 0.16, 1.32, -0.72, 0.085, 0.23, 0.055, n === 0 ? gold : blue);
        k.add(new T.TorusGeometry(0.27, 0.042, 6, 16), '#d54029', X, 0.59, -0.75);
      }
    }
    for (const y of [2.65, 2.94]) k.cyl(a, y, -1.6, 0.11, 0.11, 10, j === 2 ? '#bb6942' : trim, 0, 0, Math.PI / 2);
    for (const q of [-1, 1]) {
      k.box(a + q * 4.94, 1.55, -1.6, 0.13, 3, 2, dark);
      k.box(a + q * 4.94, 0.5, 2, 0.15, 1, 1.2, steel);
      for (let i = 0; i < 6; i++) k.box(a + q * 4.94, 0.22 + i * 0.44, -0.55, 0.16, 0.19, 0.12, gold);
    }
    const lamp = new T.PointLight([0x87eaff, 0x75fcd8, 0xff9144][j], 11, 7);
    lamp.position.set(a, 3, 0.1);
    scene.add(lamp);
  }
  for (const X of [-3, 0, 3]) {
    k.cyl(X, 0.36, -0.65, 0.13, 0.18, 0.7, dark);
    k.box(X, 0.72, -0.65, 0.77, 0.16, 0.76, '#315266');
    k.box(X, 1.04, -0.29, 0.77, 0.85, 0.15, '#284359');
  }
  k.box(10, 1.65, -2.17, 5.6, 2.1, 0.13, dark);
  k.box(10, 1.65, -2.07, 5.35, 1.94, 0.1, '#116574');
  for (let i = -6; i <= 6; i++) k.box(10 + i * 0.4, 1.65, -2, 0.012, 1.9, 0.03, blue);
  for (let i = -2; i <= 2; i++) k.box(10, 1.65 + i * 0.4, -2, 5.32, 0.012, 0.03, blue);
  for (let i = 0; i < 17; i++)
    k.box(8 + i * 0.24, 1.65 + 0.56 * Math.sin(i * 0.42), -1.94, 0.15, 0.1, 0.04, i % 3 ? gold : '#dc543e');
  k.box(10, 0.47, -1, 4.6, 0.92, 1.6, dark);
  k.box(10, 0.98, -1, 4.9, 0.16, 1.8, trim);
  k.box(10, 1.09, -1, 4.5, 0.08, 1.5, '#1e8ba6');
  for (let i = 0; i < 7; i++)
    k.cyl(8.3 + 0.56 * i, 1.2, -1 + Math.sin(i) * 0.38, 0.11, 0.2, 0.17, i < 3 ? gold : blue);
  const light = new T.DirectionalLight('#fff2de', 2.2);
  light.position.set(-3, 7, 4);
  scene.add(light, new T.HemisphereLight(0xe2f7ff, 0x8091ae, 1.6), k.mesh(mat));
  const body = new Kit(),
    thigh = new Kit(),
    shin = new Kit(),
    o = new T.Group();
  soldier(body, thigh, shin, '#657452', '#464d39', '#d59973', '#1c1b21');
  o.add(uniformMesh(body, '#657452'));
  const legs = [-1, 1].map(q => {
    const leg = uniformMesh(thigh, '#657452'),
      lower = uniformMesh(shin, '#657452');
    leg.position.set(q * 0.116, 0.86, 0);
    lower.position.y = -0.42;
    leg.add(lower);
    o.add(leg);
    return leg;
  });
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.43, 24),
    new T.MeshBasicMaterial({ color: 0x020811, transparent: true, opacity: 0.56 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  o.add(shadow);
  scene.add(o);
  return { o, legs, step: 0, renderer, scene, camera };
}
$('inside').onclick = () => {
  if (game.state !== 'play' || game.tEnd) return;
  for (const k in key) key[k] = 0;
  cabin ??= createCabin();
  x = tx = 0;
  z = tz = 1;
  cabin.o.rotation.y = Math.PI;
  room.showModal();
};
$('exitCabin').onclick = () => room.close();
map.onpointerdown = e => {
  const r = map.getBoundingClientRect();
  tx = clamp(x + ((e.clientX - r.left - r.width / 2) * 12) / r.width, -4.45, 24.45);
  tz = clamp(z + (e.clientY - r.top - r.height / 2) * 8, 0.42, 2.14);
};
room.onkeydown = e => {
  const dir = {
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    w: [0, -1],
    s: [0, 1],
    a: [-1, 0],
    d: [1, 0],
  }[e.key];
  if (dir) {
    e.preventDefault();
    tx = clamp(tx + dir[0], -4.45, 24.45);
    tz = clamp(tz + dir[1] * 0.45, 0.42, 2.14);
  }
  e.stopPropagation();
};
for (const [i, btn] of room.querySelectorAll('#rooms button').entries())
  btn.onclick = () => {
    tx = i * 10;
    tz = 1;
  };
export function inside(dt) {
  if (!room.open) return false;
  const dx = tx - x,
    dz = tz - z,
    d = Math.hypot(dx, dz),
    f = Math.min(1, (dt * 4.5) / (d || 1));
  x += f * dx;
  z += f * dz;
  if (Math.abs(((x + 5) % 10) - 10) < 0.5 || (x + 5) % 10 < 0.5) z = Math.min(1, z);
  const { o, camera, scene, renderer } = cabin;
  o.position.set(x, 0.055, z);
  if (d > 0.01) {
    o.rotation.y = Math.atan2(-dx, -dz);
    cabin.step += dt * 10;
  }
  stride(cabin, d > 0.01, dt);
  camera.position.set(x, 7.4, 10);
  camera.lookAt(V(x, 1, 0));
  renderer.render(scene, camera);
  const i = Math.round(x / 10);
  $('roomName').textContent =
    names[i] +
    '　' +
    ['速さ ' + Math.round(game.P.v), '敵の船 ' + game.foes.length + '隻', '耐久力 ' + Math.ceil(game.P.hp)][i];
  return true;
}
