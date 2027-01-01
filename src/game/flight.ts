import {
  V,
  abs,
  atan2,
  clamp,
  cos,
  dirOf,
  exp,
  hypot,
  lerp,
  max,
  min,
  random,
  rnd,
  sin,
  smooth,
  toward,
  wrap,
} from '../core/util';
import { K } from '../data/rules';
import { pw } from '../data/config';
import { sea } from '../render/sea';
import { boom } from '../audio/sound';
import { ground, landH, solid } from '../world/base';
import { WHITE, fire, smoke, tmp, tv } from '../render/particles';
import { game, key } from './state';
import { dropBomb, inShip, shoot } from './shots';
import { say } from '../ui/message';
import { unload } from './infantry-ai';
import { missiles } from './enemies';
import { aimPoint, guard } from './aim';
import { siren } from './ship-defense';

export function posePlane(a, ty, tp, rate, dt) {
  const dy = wrap(ty - a.yaw);
  a.yaw += clamp(dy, -rate * dt, rate * dt) * min(1, 0.35 + abs(dy) * 3);
  a.pitch = toward(a.pitch, tp, rate * 0.8 * dt);
  a.roll = lerp(a.roll, clamp(dy * 2.6, -1.25, 1.25), 1 - exp(-dt * 5));
  dirOf(a.yaw, a.pitch, a.vel).multiplyScalar(a.v);
  a.pos.addScaledVector(a.vel, dt);
  const g = max(9, ground(a.pos.x, a.pos.z) + 14);
  if (a.pos.y < g) {
    a.pos.y = lerp(a.pos.y, g, min(1, dt * 6));
    a.pitch = max(a.pitch, 0.12);
  }
  a.pos.y = min(a.pos.y, 260);
  a.o.position.copy(a.pos);
  a.o.rotation.set(a.pitch, a.yaw, a.roll);
  // 高速で急旋回したときにだけ、翼の後ろに短い水蒸気の筋が残る。
  if (game.craft===a && !a.props && !a.stat.big && abs(a.roll)>0.75 && a.v>52) {
    for (const side of [-1,1]) {
      const tip=a.o.localToWorld(V(side*4.2,0,1.35));
      smoke.put(tip,tv.set(0,-0.5,0),0.46,0.22,1.25,WHITE,0.2);
    }
  }
  if (a.props) for (const p of a.props) p.rotation.z -= dt * 34;
  for (const f of a.flames) f.scale.z = (a.thr || 1) * rnd(0.75, 1.1);
  if (a.hit > 0) a.hit -= dt;
  if (a.hp < a.max * 0.5 && random() < dt * 18) smoke.put(a.pos, V(0, 1, 0), 1.8, 1, 5, [0.08, 0.08, 0.08], 0.5);
}
// ヘリの飛び方。fwd=前後、up=上下（-1〜1）。甲板や陸地に降りられる
function heliFloor(a): [number, boolean] {
  const p = a.pos,
    g = a.stat.gear;
  let f = max(sea(p.x, p.z) + 1.5, ground(p.x, p.z), landH(p.x, p.z)),
    deck = false;
  if (solid(p.x, p.z, 3)) f = max(f, 24);
  if (game.P && game.P.hp > 0 && inShip(game.P, tmp.set(p.x, 0, p.z), 3)) f = max(f, 24);
  for (const e of game.foes) if (inShip(e, tmp.set(p.x, 0, p.z), 3)) f = max(f, 24);
  if (game.CV && game.state === 'play') {
    const l = game.CV.o.worldToLocal(V(p.x, game.CV.o.position.y + game.CV.H, p.z)),
      { W, L } = game.CV.stat;
    if (abs(l.x) < W / 2 && abs(l.z) < L / 2) {
      const tower = l.x > W * 0.27;
      f = max(f, game.CV.o.localToWorld(l.setY(game.CV.H)).y + (tower ? 18 : 0));
      deck = !tower;
    }
  }
  if (a.sling) {
    f += 9.1;
    deck = false;
  }
  return [f + g * (deck ? 0.68 : 1), deck];
}
export function poseHeli(a, ty, fwd, up, dt) {
  const mx = a.stat.speed * K * pw('spd') * (a.sling ? 0.8 : 1),
    v0 = a.v,
    dy = wrap(ty - a.yaw);
  if (fwd && up >= 0 && (a.h ?? 9) < 5) up = max(up, 0.6);
  if (a.on) fwd = 0;
  a.yaw += a.on ? 0 : clamp(dy, -2.4 * dt, 2.4 * dt) * min(1, 0.3 + abs(dy) * 3);
  a.v = toward(a.v, fwd * mx * (fwd < 0 ? 0.5 : 1), dt * (fwd ? 24 : 30));
  a.vy = toward(a.vy || 0, up * (up < 0 ? 15 : 17), dt * 32);
  dirOf(a.yaw, 0, a.vel).multiplyScalar(a.v);
  a.vel.y = a.vy;
  if (a.on && a.deck2 && game.CV) a.vel.add(game.CV.vel);
  a.pos.addScaledVector(a.vel, dt);
  const [f, deck] = heliFloor(a);
  if (a.pos.y <= f + 0.05) {
    const soft = a.pos.y > f - 1.2;
    a.pos.y = soft ? f : lerp(a.pos.y, f, min(1, dt * 5));
    a.vy = max(a.vy, 0);
    const flat = deck || landH(a.pos.x, a.pos.z) > 0.8 || ground(a.pos.x, a.pos.z) > 0.8;
    a.on = soft && up <= 0 && abs(a.v) < 16 && flat;
    if (a.on) a.v = 0;
  } else if (a.pos.y > f + 0.4 || (!deck && !a.on)) a.on = false;
  a.deck2 = deck;
  a.h = a.pos.y - f;
  a.pos.y = min(a.pos.y, 200);
  const acc = (a.v - v0) / max(dt, 0.001);
  a.tilt = lerp(a.tilt || 0, a.on ? 0 : (-a.v / mx) * 0.2 - acc * 0.006, 1 - exp(-dt * 4));
  a.roll = lerp(a.roll, a.on ? 0 : clamp(dy * 1.1, -0.45, 0.45), 1 - exp(-dt * 4));
  if (a.stat.kind === 'airship' || a.stat.kind === 'skyboat') {
    a.tilt = clamp(a.tilt, -0.07, 0.07);
    a.roll = clamp(a.roll, -0.12, 0.12);
  }
  a.pitch = a.tilt;
  a.o.scale.setScalar(deck ? lerp(0.68, 1, smooth(1, 16, a.pos.y - f)) : lerp(a.o.scale.x, 1, min(1, dt * 3)));
  a.o.position.copy(a.pos);
  a.o.rotation.set(a.tilt, a.yaw, a.roll);
  a.spin = min(1, (a.spin ?? 1) + dt * 0.6);
  for (const [r, x, w] of a.rotors) r.rotation[x] += dt * w * a.spin;
  if (a.hit > 0) a.hit -= dt;
  if (game.state === 'play') {
    const h = a.pos.y - max(0, ground(a.pos.x, a.pos.z));
    if (h < 17 && !deck && random() < dt * 45 * (1 - h / 17)) {
      const q = random() * 6.28;
      smoke.put(
        tmp.set(a.pos.x + cos(q) * 6, max(sea(a.pos.x, a.pos.z), ground(a.pos.x, a.pos.z)) + 0.4, a.pos.z + sin(q) * 6),
        tv.set(cos(q) * 13, 1.5, sin(q) * 13),
        rnd(0.6, 1.1),
        1,
        4,
        WHITE,
        0.35,
        -0.2,
        1,
      );
    }
    if (a.hp < a.max * 0.5 && random() < dt * 18) smoke.put(a.pos, V(0, 1, 0), 1.8, 1, 5, [0.08, 0.08, 0.08], 0.5);
  }
}
export function flyHeli(dt, turn, thr, want) {
  const c = game.craft;
  let up = key.rise - key.sink;
  if (up) c.auto = 0;
  if (c.auto > 0) {
    c.auto -= dt;
    up = c.auto < 2.2 ? 1 : 0;
  }
  game.lookYaw += turn * dt * 1.5;
  const y = c.yaw;
  if (c.on && c.deck2 && game.CV) {
    const d = game.CV.yaw - (c.cy ?? game.CV.yaw);
    c.yaw += d;
    game.lookYaw += d;
  }
  c.cy = game.CV?.yaw;
  c.thr = 1 + abs(c.v) / 60;
  poseHeli(c, game.lookYaw, thr, up, dt);
  guard(dt);
  if (c.on && c.deck2 && c.auto <= 0) {
    if (c.hp < c.max) {
      if (!c.fix) {
        c.fix = 1;
        say('着艦して修理中', 1.6);
      }
      c.hp = min(c.max, c.hp + c.max * 0.3 * dt);
      if (c.hp === c.max) {
        c.fix = 0;
        say('修理完了。「上昇」で発艦！', 2);
      }
    }
  } else {
    c.fix = 0;
    if (game.CV && c.hp < c.max * 0.5 && !c.tip) {
      c.tip = 1;
      say('空母の甲板に降りると修理できる', 2.6);
    }
  }
  if (abs(c.pos.x) > 1250 || abs(c.pos.z) > 1250) {
    c.pos.x = clamp(c.pos.x, -1250, 1250);
    c.pos.z = clamp(c.pos.z, -1250, 1250);
    if (game.msgT <= 0) say('作戦海域の端です。引き返そう');
  }
  if (want && game.cd <= 0) {
    game.cd = 0.12;
    game.fireReq = 0;
    const at = aimPoint(),
      p = c.o.localToWorld(c.gun.clone());
    shoot(p, at, true, c.stat.damage * 0.42, false, 0.004);
    fire.put(p, V(), 0.06, 1.6, 2.4, [5, 3, 1], 1);
    boom(p, 0.5, 'mg');
  }
  if ((key.launch || game.launchReq > 0) && game.launchCd <= 0) {
    game.launchReq = 0;
    if (c.stat.tr) {
      game.launchCd = unload();
      return;
    }
    game.launchCd = c.stat.load;
    missiles(c, c.stat.pair, 2.4, -0.5, c.stat.rocket);
  }
}
export function startDive() {
  const c = game.craft,
    l = [
      ...game.foes,
      ...game.tanks,
      ...(game.kj && !game.kj.ten && game.kj.hp > 0 && game.kj.rise > 0.6 ? [game.kj] : []),
      ...(game.base.hp > 0 ? [game.base] : []),
    ];
  let t = game.lock && l.includes(game.lock) ? game.lock : null,
    bd = 1e9;
  if (!t)
    for (const e of l) {
      const x = e.pos.x - c.pos.x,
        z = e.pos.z - c.pos.z,
        d = hypot(x, z),
        q = abs(wrap(atan2(-x, -z) - game.lookYaw)),
        w = d * (1 + q * 0.8) * (e.base ? 1.3 : 1);
      if (d < 760 && q < 1.25 && w < bd) {
        bd = w;
        t = e;
      }
    }
  if (!t) {
    say('急降下する相手が前方にいない', 1.4);
    return 0.8;
  }
  c.dive = { t, ph: 'up', k: 0 };
  say('敵の上空へ上昇！', 1.4);
  return 1;
}
export function stepDive(c, dt, want) {
  const D = c.dive,
    t = D.t,
    x = t.pos.x + t.vel.x * 0.8 - c.pos.x,
    z = t.pos.z + t.vel.z * 0.8 - c.pos.z,
    d = hypot(x, z),
    y = c.pos.y - (t.base ? 6 : t.kaiju ? 40 : 3),
    w = atan2(-x, -z),
    e = wrap(w - c.yaw);
  D.k += dt;
  c.thr = 1.4;
  if (D.ph === 'up') {
    const hi = c.pos.y > 135;
    c.v = lerp(c.v, 68, 1 - exp(-dt * 2));
    posePlane(c, hi || d > 190 ? w : c.yaw, hi ? clamp((165 - c.pos.y) * 0.01, -0.2, 0.4) : 0.95, 2, dt);
    if (hi && d < y * 0.62 + c.v * 0.35 && abs(e) < 0.5) {
      D.ph = 'down';
      D.k = 0;
      say('急降下！', 1.2);
      siren(c.stat.siren ? 0.16 : 0.07, !!c.stat.siren);
    } else if (D.k > 16) c.dive = null;
  } else if (D.ph === 'down') {
    c.v = lerp(c.v, 112, 1 - exp(-dt * 0.9));
    const q = wrap(w - c.yaw);
    c.yaw += clamp(q, -1, 1) * min(1, dt * (d > 12 ? 3.5 : 0.5));
    posePlane(c, c.yaw, -clamp(atan2(y, d), 0.5, 1.38), 2.6, dt);
    game.shake = max(game.shake, 0.16);
    if (random() < dt * 30) smoke.put(tmp.copy(c.pos).addScaledVector(c.vel, -0.05), V(), 0.5, 0.5, 2, WHITE, 0.25);
    if (y < 68 || want || t.hp <= 0) {
      if (t.hp > 0 || want) {
        c.dmgX = c.stat.dive;
        for (let i = 0; i < c.stat.bombs; i++) game.queue.push([i * 0.08, () => dropBomb(i, c.stat.bombs)]);
        game.cd = c.stat.load;
        game.queue.push([0.4, () => (c.dmgX = 1)]);
      }
      game.fireReq = 0;
      D.ph = 'pull';
      D.k = 0;
      say('投下！ 機首を引き起こす', 1.2);
    }
  } else {
    c.v = lerp(c.v, 78, 1 - exp(-dt * 0.8));
    posePlane(c, c.yaw, 0.5, 3.2, dt);
    if ((c.pitch > 0.4 && c.pos.y > 42) || D.k > 3.5) c.dive = null;
  }
  game.lookYaw += wrap(c.yaw - game.lookYaw) * min(1, dt * 5);
  game.pitch = lerp(game.pitch, c.dive ? clamp(c.pitch, -1.15, 0.5) : 0.08, min(1, dt * 5));
}
