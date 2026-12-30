import * as T from 'three';
import { PI, V, clamp, hypot, max, random, rnd } from '../core/util';
import { pw } from '../data/config';
import { ac, master } from '../audio/sound';
import { landH } from '../world/base';
import { fire, smoke, tv } from '../render/particles';
import { game } from './state';
import { say } from '../ui/message';
import { hurt } from './damage';
import { hid } from './submarine';

/* ---------- レーザー ---------- */
// 撃ち続けると熱がたまり、熱くなりすぎると冷えるまで撃てない
const beamG = new T.CylinderGeometry(1, 1, 1, 8, 1, true).rotateX(PI / 2),
  beamM = [
    new T.MeshBasicMaterial({
      color: new T.Color(5, 8, 8),
      transparent: true,
      opacity: 0.95,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    new T.MeshBasicMaterial({
      color: new T.Color(0.1, 1.5, 2.2),
      transparent: true,
      opacity: 0.4,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  ];
function beam(key, a, b, w = 1) {
  let q = game.beams.find(q => q.key === key);
  if (!q) {
    q = { key, o: new T.Group() };
    q.o.add(
      ...beamM.map(m => {
        const x = new T.Mesh(beamG, m);
        x.renderOrder = 7;
        return x;
      }),
    );
    game.world.add(q.o);
    game.beams.push(q);
  }
  q.t = 0.05;
  q.o.visible = true;
  const d = a.distanceTo(b),
    r = (0.13 + random() * 0.04) * w;
  q.o.position.copy(a).lerp(b, 0.5);
  q.o.lookAt(b);
  q.o.children[0].scale.set(r, r, d);
  q.o.children[1].scale.set(r * 3.4, r * 3.4, d);
}
export function zap(c, i, from, at, dps, dt, ally?) {
  const f = at.clone().sub(from).normalize(),
    R = c.troop ? 200 : 660;
  let u = R,
    hit = null;
  const test = (e, x, y, z, r, k) => {
    const dx = x - from.x,
      dy = y - from.y,
      dz = z - from.z,
      s = dx * f.x + dy * f.y + dz * f.z;
    if (s < 2 || s >= u) return;
    if (hypot(dx - f.x * s, dy - f.y * s, dz - f.z * s) < r) {
      u = s;
      hit = [e, k];
    }
  };
  for (const e of game.foes) if (!hid(e)) test(e, e.pos.x, 3.2, e.pos.z, e.L * 0.3, 1);
  if (game.ES) for (const b of game.ES.bergs) test(b, b.pos.x, b.pos.y, b.pos.z, b.r * 0.85, 1);
  for (const e of game.airs) test(e, e.pos.x, e.pos.y, e.pos.z, 8, 1.3);
  for (const e of game.tanks) test(e, e.pos.x, e.pos.y + 1.6, e.pos.z, 3.6, 1);
  for (const e of game.men) test(e, e.pos.x, e.pos.y + 1.5, e.pos.z, 2, 0.8);
  if (game.kj && game.kj.hp > 0 && game.kj.rise > 0.6)
    test(game.kj, game.kj.pos.x, (game.kj.alt || 0) + 34, game.kj.pos.z, 24, 0.9);
  if (game.base.hp > 0)
    if (game.lock && (game.lock.base || game.lock.part))
      test(game.base, game.lock.pos.x, game.lock.pos.y, game.lock.pos.z, 14, 0.7);
    else test(game.base, game.base.pos.x, 7, game.base.pos.z, 40, 0.7);
  for (let q = 14; q < u - 10; q += 8) {
    const x = from.x + f.x * q,
      y = from.y + f.y * q,
      z = from.z + f.z * q;
    if (y < max(-0.2, y < 70 ? landH(x, z) : -1)) {
      u = q;
      hit = null;
      break;
    }
  }
  const p = from.clone().addScaledVector(f, u);
  beam((c === game.P ? 'P' : c === game.craft ? 'C' : 'L') + i, from, p, c.ship ? 1.5 : 1);
  if (hit) hurt(hit[0], dps * hit[1] * dt, ally);
  if (u < R) {
    if (random() < dt * 40)
      fire.put(p, tv.set(rnd(-12, 12), rnd(2, 14), rnd(-12, 12)), 0.35, 1.4, 0.3, [2, 5, 6], 1, 14);
    if (random() < dt * 14) smoke.put(p, tv.set(0, 5, 0), 1.2, 1.2, 5, [0.3, 0.32, 0.34], 0.5, -0.5);
  }
  fire.put(from, V(), 0.05, 1.6 * (c.ship ? 1.5 : 1), 1.2, [1.2, 4, 5], 0.8);
  if (ac && (c.lz = (c.lz || 0) - dt) <= 0) {
    c.lz = 0.13;
    const o = ac.createOscillator(),
      g = ac.createGain(),
      l = ac.createBiquadFilter(),
      t = ac.currentTime;
    o.type = 'sawtooth';
    l.type = 'lowpass';
    l.frequency.value = 1500;
    o.frequency.setValueAtTime(620 + random() * 50, t);
    o.frequency.linearRampToValueAtTime(560, t + 0.16);
    g.gain.setValueAtTime(0.07, t);
    g.gain.linearRampToValueAtTime(0.001, t + 0.17);
    o.connect(l).connect(g).connect(master);
    o.start();
    o.stop(t + 0.18);
  }
}
export function laser(c, want, dt, dps, at, pts) {
  c.heat = c.heat || 0;
  if (c.hot && c.heat < 0.2) c.hot = false;
  const on = want && !c.hot && pts.length > 0;
  c.heat = clamp(c.heat + dt * (on ? 0.27 / pw('rate') : -0.5 * pw('rate')), 0, 1);
  if (!on) return;
  game.fireReq = 0;
  pts.forEach((p, i) => zap(c, i, p, at, (dps * (1 + 0.35 * (pts.length - 1))) / pts.length, dt));
  if (c.heat >= 1) {
    c.hot = true;
    say('レーザーが熱くなった。冷えるまで待とう', 1.5);
  }
}
export const lzPts = c => c.turrets.filter(t => t.ok).map(t => t.bm.localToWorld(V(0, 0, -t.len)));
export function stepBeams(dt) {
  for (const q of game.beams) if ((q.t -= dt) < 0) q.o.visible = false;
}
