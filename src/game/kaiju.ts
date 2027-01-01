import {
  PI,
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
import { DIFF, GRAV } from '../data/rules';
import { cfg } from '../data/config';
import { ac, boom, burst, master } from '../audio/sound';
import { buildKaiju } from '../models/kaiju/gouran';
import { buildOctopus, OCTO_NAME, poseOctopus } from '../models/kaiju/shiomaru';
import { buildTen } from '../models/kaiju/tengarou';
import { buildIwa } from '../models/kaiju/bardgan';
import { floorAt, ground } from '../world/base';
import { WHITE, blast, fire, jit, smoke, splash, tmp, tv } from '../render/particles';
import { cur, game } from './state';
import { inShip } from './shots';
import { say } from '../ui/message';
import { hurt } from './damage';

export const KJHP = { easy: 550, normal: 780, hard: 1200, max: 1700, god: 2600 },
  KJNAME = '怪獣ゴウラン',
  tenName = () => cfg.kjName || '嵐獣テンガロウ',
  iwaName = () => cfg.iwaName || '岩獣バルドガン';
export const gouranHP = () => Math.round(KJHP[cfg.diff] * 1.4);
export const octopusHP = () => Math.round(KJHP[cfg.diff] * 1.2);
const hardUp = () => ['hard', 'max', 'god'].includes(cfg.diff);
export function roar(v) {
  if (!ac || game.state !== 'play') return;
  const t = ac.currentTime,
    f = ac.createBiquadFilter(),
    g = ac.createGain();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(300, t);
  f.frequency.linearRampToValueAtTime(1500, t + 0.5);
  f.frequency.exponentialRampToValueAtTime(180, t + 2.8);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(v, t + 0.25);
  g.gain.setValueAtTime(v, t + 1.2);
  g.gain.exponentialRampToValueAtTime(0.001, t + 2.9);
  f.connect(g).connect(master);
  for (const [a, b, e] of [
    [74, 128, 44],
    [111, 187, 63],
    [37, 61, 24],
  ]) {
    const o = ac.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(a, t);
    o.frequency.linearRampToValueAtTime(b, t + 0.55);
    o.frequency.exponentialRampToValueAtTime(e, t + 2.8);
    o.connect(f);
    o.start(t);
    o.stop(t + 3);
  }
  burst(ac.brown, 1200, 120, 2.6, v * 1.6);
}
export function mkKaiju(x, z, yaw, kind = 'gou') {
  const ten = kind === 'ten',
    iw = kind === 'iwa',
    octopus = kind === 'octo',
    m = octopus ? buildOctopus() : ten ? buildTen() : iw ? buildIwa() : buildKaiju();
  m.o.rotation.order = 'YXZ';
  game.world.add(m.o);
  if ('ink' in m) game.world.add(m.ink);
  else game.world.add(m.beam, m.core);
  const s: any = {
    ...m,
    kaiju: true,
    foe: true,
    name: octopus ? OCTO_NAME : ten ? tenName() : iw ? iwaName() : KJNAME,
    gy: -11,
    pos: V(x, 24, z),
    vel: V(),
    yaw,
    rise: 0,
    cd: octopus ? 4 : 5,
    sw: 2,
    t: 0,
    hy: 0,
    open: 0,
    glow: 0.5,
    gouran: kind === 'gou',
    max: kind === 'gou' ? gouranHP() : octopus ? octopusHP() : KJHP[cfg.diff] * (ten ? 0.75 : 1),
    fc: ten ? [0.8, 3, 4] : [4, 0.8, 2.8],
  };
  s.hp = s.max;
  return s;
}
const KINDS = ['gou', 'ten', 'iwa', 'octo'],
  nextKind = () => {
    if (!game.kjNext)
      game.kjNext =
        cfg.kj === 'both'
          ? KINDS.map((k): [number, string] => [random(), k])
              .sort((a, b) => a[0] - b[0])
              .map(a => a[1])
          : [cfg.kj];
    return game.kjNext[0];
  };
function kjSpawn() {
  const me = cur(),
    b = game.base.pos;
  if (nextKind() === 'iwa') {
    const q = game.isles
      .slice(1)
      .map(i => ({
        i,
        d: hypot(i.x - me.pos.x, i.z - me.pos.z),
        w: abs(wrap(atan2(-(i.x - me.pos.x), -(i.z - me.pos.z)) - game.lookYaw)),
      }))
      .filter(
        ({ i, d }) =>
          d > 170 &&
          d < 560 &&
          !(game.FL && [game.FL.own, game.FL.foe].some(f => hypot(f.home.x - i.x, f.home.z - i.z) < 110)),
      )
      .sort((a, b) => a.w * 160 + a.d - b.w * 160 - b.d)[0];
    if (q) {
      game.kjNext.shift();
      const { x, z } = q.i;
      game.kj = mkKaiju(x, z, atan2(-(me.pos.x - x), -(me.pos.z - z)), 'iwa');
      game.kj.alt = 0;
      game.kj.gy = floorAt(x, z);
      game.kj.more = game.kjNext.length > 0;
      roar(0.5);
      say(`警報！ 島の地面を割って${game.kj.name}が出現！`, 3);
      return;
    }
  }
  for (let i = 0; i < 60; i++) {
    const a = game.lookYaw + rnd(-0.55, 0.55) * (1 + i * 0.06),
      d = rnd(230, 300),
      x = clamp(me.pos.x - sin(a) * d, -950, 950),
      z = clamp(me.pos.z - cos(a) * d, -900, 720);
    if (
      game.isles.some(q => hypot(q.x - x, q.z - z) < q.r + 38) ||
      hypot(x - b.x, z - b.z) < 230 ||
      hypot(x - me.pos.x, z - me.pos.z) < 150 ||
      hypot(x - game.P.pos.x, z - game.P.pos.z) < 110 ||
      (game.FL && [game.FL.own, game.FL.foe].some(f => hypot(f.home.x - x, f.home.z - z) < 110))
    )
      continue;
    const kd = game.kjNext.shift();
    game.kj = mkKaiju(x, z, atan2(-(me.pos.x - x), -(me.pos.z - z)), kd);
    game.kj.alt = game.kj.ten ? 210 : 0;
    game.kj.more = game.kjNext.length > 0;
    roar(0.5);
    say(
      game.kj.iwa
        ? `警報！ ${game.kj.name}が出現！`
        : game.kj.ten
          ? `警報！ 空から${game.kj.name}が襲来！`
          : `警報！ 海の中から${game.kj.name}が出現！`,
      3,
    );
    return;
  }
  game.kjT = 3;
}
export const hitK = (p, m = 0) => {
  if (!game.kj || game.kj.hp <= 0 || game.kj.rise < 0.6) return false;
  const d = hypot(p.x - game.kj.pos.x, p.z - game.kj.pos.z);
  if (game.kj.octopus) {
    const k = game.kj;
    const y = p.y - k.o.position.y;
    if (y < -8-m || y > 65+m || d > 90+m) return false;
    if (d < 23+m && y < 56+m) return true;
    for (const arm of k.arms)
      for (let i = 0; i < arm.points.length; i++)
        if (p.distanceToSquared(arm.points[i]) < (7 - i*0.38 + m)**2) return true;
    return false;
  }
  if (game.kj.iwa) {
    const y = p.y - game.kj.gy;
    return (
      (y > -4 - m && y < 50 + m && d < 17 + m) ||
      (y >= 44 &&
        y < 74 + m &&
        hypot(p.x - game.kj.pos.x + sin(game.kj.yaw) * 10, p.z - game.kj.pos.z + cos(game.kj.yaw) * 10) < 8 + m)
    );
  }
  if (game.kj.ten) {
    const y = p.y - game.kj.alt;
    return (
      (y > -2 - m && y < 70 + m && d < 15 + m) ||
      (y > 38 &&
        y < 64 &&
        d < 40 &&
        abs((p.x - game.kj.pos.x) * -sin(game.kj.yaw) - (p.z - game.kj.pos.z) * cos(game.kj.yaw)) < 5 + m)
    );
  }
  return (
    (p.y < 44 && d < 12.5 + m) ||
    (p.y >= 44 &&
      p.y < 64 &&
      hypot(p.x - game.kj.pos.x + sin(game.kj.yaw) * 13, p.z - game.kj.pos.z + cos(game.kj.yaw) * 13) < 9 + m)
  );
};
// 動き: 近づいて爪で攻撃し、離れていると力をためて光線を撃つ
export function stepKaiju(dt) {
  const k = game.kj;
  if (!k) {
    if (game.state === 'play' && game.kjT > 0 && !game.tEnd && (game.kjT -= dt) <= 0) kjSpawn();
    return;
  }
  k.t += dt;
  const me = cur(),
    d = DIFF[cfg.diff],
    dead = k.hp <= 0,
    live = !dead && me.hp > 0 && !game.tEnd,
    dx = (game.ops?.blocks?.at(-1)?.position.x ?? me.pos.x) - k.pos.x,
    dz = (game.ops?.blocks?.at(-1)?.position.z ?? me.pos.z) - k.pos.z,
    r = hypot(dx, dz),
    up = k.rise >= 1 && !dead;
  if (dead) {
    k.rise -= dt * 0.16;
    if (random() < dt * 5) blast(k.o.localToWorld(V(rnd(-10, 10), rnd(12, 50), rnd(-9, 9))), 1.3);
    if (k.rise <= 0) {
      game.world.remove(k.o);
      if (k.octopus) game.world.remove(k.ink);
      else game.world.remove(k.beam, k.core);
      game.kj = null;
      if (k.more && !game.tEnd) game.kjT = 9;
      return;
    }
  } else if (k.rise < 1) {
    k.rise = min(1, k.rise + dt * 0.28);
    if (!k.ten) game.shake = max(game.shake, 0.35);
  }
  if (k.gouran && up && live && !k.enraged && k.hp <= k.max / 2) {
    k.enraged = true;
    k.cd = min(k.cd, 2);
    k.cm.emissive.set('#ff451c');
    k.fc = [5, 1.2, 0.2];
    roar(0.55);
    say('ゴウランが激怒！ 光線が来たら横によけよう！', 2.5);
  }
  const w = clamp(hypot(k.vel.x, k.vel.z) / 9, 0, 1);
  k.vel.set(0, 0, 0);
  if (k.octopus && game.state === 'menu') return poseOctopus(k);
  if (k.iwa) moveIwa(k, dt, me, d, dx, dz, r, up, live);
  else if (k.ten) moveTen(k, dt, me, d, dx, dz, r, up, live);
  else if (up && !k.fire) {
    const e = wrap(atan2(-dx, -dz) - k.yaw);
    k.yaw += clamp(e, -0.5 * dt, 0.5 * dt);
    // 爪が届く距離まで近づく。
    const stop = k.octopus ? 60 : game.flying ? 40 : 64;
    if (r > stop && !k.chg) dirOf(k.yaw, 0, k.vel).multiplyScalar((k.enraged ? 17 : 12) * d.speed);
    k.pos.addScaledVector(k.vel, dt);
    for (const i of game.isles) {
      const x = k.pos.x - i.x,
        z = k.pos.z - i.z,
        q = hypot(x, z),
        m = i.r * 0.95 + 18;
      if (q < m) {
        k.pos.x = i.x + (x / q) * m;
        k.pos.z = i.z + (z / q) * m;
      }
    }
  }
  if (!k.ten || k.alt < 9)
    for (const e of [game.P, game.CV, game.land && !game.land.tank ? game.land : null, ...game.foes])
      if (e && e.hp > 0) {
        const x = e.pos.x - k.pos.x,
          z = e.pos.z - k.pos.z,
          q = hypot(x, z) || 1,
          m = 24 + (e.B || 8) * 0.8;
        if (q < m && !dead) {
          e.pos.x = k.pos.x + (x / q) * m;
          e.pos.z = k.pos.z + (z / q) * m;
        }
      }
  if (k.octopus) return stepOctopus(k, dt, me, d, r, live && up);
  // 光線
  const M = () => k.head.localToWorld(V(0, -2.4, -13));
  if (
    live &&
    up &&
    !k.iwa &&
    !k.fire &&
    !k.chg &&
    !k.act &&
    (k.cd -= dt) < 0 &&
    r < 470 &&
    abs(wrap(atan2(-dx, -dz) - k.yaw)) < 0.7
  ) {
    k.chg = 1.7;
    roar(0.3);
  }
  if (k.chg) {
    k.chg -= dt;
    k.glow = toward(k.glow, 7, dt * 5);
    k.open = toward(k.open, 1, dt * 1.4);
    const p = M();
    if (random() < dt * 50) {
      const q = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize();
      fire.put(p.clone().addScaledVector(q, 9), q.multiplyScalar(-22), 0.4, 1.2, 2.6, k.fc, 0.9, 0, 0);
    }
    if (!live) k.chg = 0;
    else if (k.chg <= 0) {
      k.chg = 0;
      k.fire = 2.1;
      k.side = random() < 0.5 ? 1 : -1;
      k.hitN = 0;
      k.at = game.ops?.blocks?.at(-1)?.position.clone() ?? me.pos.clone().addScaledVector(me.vel, 1);
      boom(k.pos, 1.2, 'gun');
    }
  }
  if (k.fire) {
    k.fire = max(0, k.fire - dt);
    const u = 1 - k.fire / 2.1,
      p = M(),
      q = k.at,
      ax = q.x - p.x,
      az = q.z - p.z,
      l = hypot(ax, az) || 1,
      o = k.side * lerp(-62, 62, u) * (game.flying ? 0.7 : 1),
      e = V(q.x - (az / l) * o, game.flying ? q.y : me.tank ? q.y + 1 : 1, q.z + (ax / l) * o);
    if (game.flying) e.sub(p).multiplyScalar(1.7).add(p);
    const v = e.clone().sub(p),
      L = v.length();
    for (const [m, x] of [
      [k.beam, 2.1],
      [k.core, 0.6],
    ]) {
      m.visible = true;
      m.position.copy(p);
      m.lookAt(e);
      m.scale.set(x * rnd(0.85, 1.15), x * rnd(0.85, 1.15), L);
    }
    v.divideScalar(L);
    if (!game.flying) {
      if (random() < dt * 60) splash(e, 0.7);
      fire.put(jit(e, 2), tv.set(rnd(-6, 6), rnd(8, 22), rnd(-6, 6)), 0.5, 4, 9, k.fc, 0.9, 8);
    }
    k.glow = 7;
    k.open = 1;
    game.shake = max(game.shake, 0.3);
    const c = me.pos.clone().sub(p),
      s = clamp(c.dot(v), 0, L),
      z = p.clone().addScaledVector(v, s);
    if (
      live &&
      (game.flying
        ? z.distanceTo(me.pos) < 7
        : me.tank
          ? e.distanceTo(me.pos) < 9
          : me.lander
            ? hypot(e.x - me.pos.x, e.z - me.pos.z) < 11
            : inShip(me, V(e.x, 1, e.z), 4))
    )
      hurt(me, (game.flying ? 42 : 21) * (k.gouran ? 1.25 : 1) * d.dmg * dt);
    for (const f of [...game.foes]) if (inShip(f, V(e.x, 1, e.z), 3)) hurt(f, 60 * dt);
    if (!k.fire) {
      k.cd = (k.enraged ? rnd(3.5, 5) : rnd(6, 8.5)) * (hardUp() ? 0.75 : 1);
      k.beam.visible = k.core.visible = false;
    }
  }
  if (dead || game.tEnd) {
    k.fire = k.chg = 0;
    k.beam.visible = k.core.visible = false;
  }
  if (!k.fire && !k.chg) {
    k.glow = toward(k.glow, dead ? 0 : 0.9 + sin(k.t * 2) * 0.35, dt * 4);
    k.open = toward(k.open, dead || k.rise < 1 ? 1 : 0.12 + 0.1 * sin(k.t * 1.1), dt);
  }
  // 爪
  k.sw -= dt;
  if (k.iwa) return poseIwa(k, dt, dx, dz, dead, up, w);
  if (k.ten) return poseTen(k, dt, dx, dz, dead, up, w);
  if (live && up && k.sw < 0 && r < (game.flying ? 46 : 72) && !k.fire) {
    k.sw = k.enraged ? 2.3 : 3.4;
    k.claw = 1;
    game.queue.push([
      0.45,
      () => {
        if (game.kj !== k || k.hp <= 0) return;
        const m = cur(),
          q = hypot(m.pos.x - k.pos.x, m.pos.z - k.pos.z);
        if (q < (game.flying ? 50 : 80) && (!game.flying || m.pos.y < 72)) {
          hurt(m, (k.enraged ? 22 : 16) * d.dmg);
          game.shake = max(game.shake, 0.9);
          const f = V(k.pos.x - sin(k.yaw) * 30, 1, k.pos.z - cos(k.yaw) * 30);
          splash(f, 2.2);
          boom(f, 1, 'gun');
        }
      },
    ]);
  }
  k.claw = max(0, (k.claw || 0) - dt * 1.1);
  // 姿勢
  const st = sin(k.t * 2.1),
    y = lerp(-92, 0, smooth(0, 1, k.rise)) + abs(st) * w * 1.3;
  k.o.position.set(k.pos.x, y, k.pos.z);
  k.o.rotation.set(
    (dead ? -0.35 * (1 - k.rise) : 0) - 0.03,
    k.yaw,
    st * 0.035 * (0.4 + w) + (dead ? (1 - k.rise) * 0.35 : 0),
  );
  k.hy = lerp(k.hy, clamp(wrap(atan2(-dx, -dz) - k.yaw), -0.75, 0.75), 1 - exp(-dt * 2.5));
  k.head.rotation.set(
    (k.rise < 1 && !dead ? 0.5 : 0) - 0.1 + sin(k.t * 0.9) * 0.05 - (k.fire || k.chg ? 0.12 : 0),
    k.hy,
    sin(k.t * 0.7) * 0.05,
    'YXZ',
  );
  k.jaw.rotation.x = -k.open * 0.5;
  k.mouth.material.opacity = k.chg ? 0.9 * (1 - k.chg / 1.7) : k.fire ? 0.95 : 0;
  k.cm.emissiveIntensity = k.glow * (k.hit > 0 ? 1.6 : 1);
  if (k.hit > 0) k.hit -= dt;
  k.arms.forEach((a, i) => {
    const c = sin(min(1, k.claw) * PI) * +(i === ((k.sw * 10) | 0) % 2 || 1);
    a.rotation.set(0.12 * sin(k.t * 1.7 + i * 2) + c * 1.25, 0, (i ? 1 : -1) * (0.08 + 0.05 * sin(k.t * 1.3)));
  });
  k.tail.forEach((g, i) => (g.rotation.y = sin(k.t * 1.25 - i * 0.55) * 0.13));
  if (k.rise > 0.05) {
    const n = (up ? 18 : 70) * dt;
    for (let q = random() < n % 1 ? Math.floor(n) + 1 : Math.floor(n); q > 0; q--) {
      const a = random() * 6.28,
        x = rnd(13, 19);
      smoke.put(
        tmp.set(k.pos.x + cos(a) * x, 0.6, k.pos.z + sin(a) * x),
        tv.set(cos(a) * 7, rnd(2, up ? 5 : 20), sin(a) * 7),
        rnd(0.9, 1.7),
        2,
        8,
        WHITE,
        0.6,
        7,
      );
    }
    if (!up && random() < dt * 6) splash(V(k.pos.x + rnd(-17, 17), 1, k.pos.z + rnd(-17, 17)), 2);
    if (w > 0.5 && (k.step = (k.step || 0) - dt) < 0) {
      k.step = 1.5;
      boom(k.pos, 0.7, 'gun');
      if (r < 160) game.shake = max(game.shake, 0.28);
    }
  }
  if (k.hp < k.max * 0.4 && random() < dt * 8)
    smoke.put(
      k.o.localToWorld(V(rnd(-9, 9), rnd(20, 45), rnd(-9, 9))),
      V(0, 6, 0),
      2,
      3,
      10,
      [0.07, 0.07, 0.07],
      0.5,
      -0.6,
    );
}
// 空の怪獣。act: dash=急接近、punch=パンチ、kick=キック、gust=突風。alt=足元の高さ
function shove(e, x, z, v, t) {
  e.push = { x: x * v, z: z * v, t, n: t };
}
function stepPush(dt) {
  for (const e of [game.P, game.CV, game.craft, game.land, ...game.foes, ...game.airs])
    if (e?.push) {
      const q = e.push,
        u = q.t / q.n;
      e.pos.x += q.x * u * dt;
      e.pos.z += q.z * u * dt;
      if ((q.t -= dt) <= 0) e.push = null;
      if (e.tank) e.push = null;
    }
}
function moveTen(k, dt, me, d, dx, dz, r, up, live) {
  const g = max(0, ground(k.pos.x, k.pos.z)),
    low = game.flying ? clamp(me.pos.y - 34, g + 1, 130) : max(g, me.tank || me.robot ? me.pos.y - 3 : -3),
    e = wrap(atan2(-dx, -dz) - k.yaw);
  let al = max(26, g + 14) + sin(k.t * 1.1) * 5;
  stepPush(dt);
  if (!up) {
    if (k.hp > 0) k.alt = lerp(210, 30, smooth(0, 1, k.rise));
    else k.alt = max(k.alt - (14 + 34 * (1 - k.rise)) * dt, -86);
    k.pos.y = k.alt + 36;
    return;
  }
  if (!live) {
    k.act = null;
  } else if (!k.act && !k.fire && !k.chg && k.sw < 0 && k.cd > 0.6) {
    const L = r > 95 && r < 270 ? ['gust', 'punch', 'kick'] : ['punch', 'kick', 'gust'];
    let n = L[random() < 0.45 ? 0 : random() < 0.6 ? 1 : 2];
    if (n === k.last) n = L[(L.indexOf(n) + 1) % 3];
    if (r < 340) {
      k.last = n;
      k.act = { n, ph: n === 'gust' ? 'go' : 'dash', t: 0 };
      if (n === 'gust') say(`${k.name}の突風！`, 1.4);
      roar(0.18);
    }
  }
  const a = k.act;
  let sp = 0,
    dir = k.yaw;
  if (!k.fire) k.yaw += clamp(e, -1, 1) * min(1, dt * (a ? 2.8 : 1.3));
  if (a) {
    a.t += dt;
    if (a.ph === 'dash') {
      al = low;
      sp = 78 * d.speed ** 0.4;
      if (r < (game.flying ? 44 : me.tank ? 26 : 38)) {
        a.ph = 'hit';
        a.t = 0;
      } else if (a.t > 4.5) {
        k.act = null;
        k.sw = 2;
      }
    } else if (a.ph === 'hit') {
      al = low;
      sp = r > 30 ? 26 : 0;
      if (a.t > 0.34 && !a.ok) {
        a.ok = 1;
        const kick = a.n === 'kick',
          c = V(me.pos.x, 0, me.pos.z);
        if (r < (game.flying ? 62 : 58) && abs(k.alt - low) < 30 && abs(e) < 1.1) {
          hurt(me, (kick ? 11 : 9) * d.dmg);
          game.shake = max(game.shake, 1);
          const q = max(r, 1);
          shove(me, dx / q, dz / q, kick ? 95 : 45, kick ? 1.1 : 0.7);
          if (game.flying) blast(me.pos, 0.8);
          else if (!me.tank) {
            splash(c, kick ? 3 : 2);
            for (let i = 0; i < 14; i++)
              smoke.put(
                jit(V(c.x, 2, c.z), 7),
                tv.set(rnd(-16, 16), rnd(10, 26), rnd(-16, 16)),
                rnd(1, 2),
                1.6,
                6,
                WHITE,
                0.6,
                16,
              );
          }
          boom(me.pos, 1.2, 'gun');
        }
      }
      if (a.t > 0.95) {
        k.act = null;
        k.sw = rnd(2.4, 4.2) * (hardUp() ? 0.7 : 1);
        k.away = 1.6;
      }
    } else {
      al = max(24, g + 12);
      const f = dirOf(k.yaw),
        on = a.t > 0.35 && a.t < 2.9;
      if (on) {
        k.gust = 1;
        for (let i = 0; i < dt * 260; i++) {
          const w = rnd(-0.55, 0.55),
            q = rnd(14, 120),
            v = dirOf(k.yaw + w);
          smoke.put(
            tmp.set(k.pos.x + v.x * q, max(1, k.alt + rnd(4, 52) - q * 0.4), k.pos.z + v.z * q),
            tv.set(v.x * 150, -12, v.z * 150),
            rnd(1.1, 2.2),
            2.4,
            13,
            WHITE,
            0.5,
            0,
            0.3,
          );
        }
        for (const o of [me, game.P, game.CV, ...game.foes, ...game.airs])
          if (o && o.hp > 0 && !o.blown) {
            const x = o.pos.x - k.pos.x,
              z = o.pos.z - k.pos.z,
              q = hypot(x, z) || 1;
            if (q < 300 && abs(wrap(atan2(-x, -z) - k.yaw)) < 0.62) {
              const v = (o.tank ? 5 : o.ship ? (o.stat.boat ? 34 : o.carrier ? 12 : 21) : 46) * (1 - q / 420);
              o.pos.x += (x / q) * v * dt;
              o.pos.z += (z / q) * v * dt;
              if (o === me && live) {
                hurt(me, 1.4 * d.dmg * dt);
                game.shake = max(game.shake, 0.32);
                if (!game.flying && random() < dt * 8)
                  splash(V(me.pos.x + rnd(-20, 20), 1, me.pos.z + rnd(-20, 20)), 1.2);
              }
            }
          }
      }
      if (a.t > 3.2) {
        k.act = null;
        k.sw = rnd(2.5, 4.5);
        k.gust = 0;
      }
    }
  } else if (k.away > 0) {
    k.away -= dt;
    sp = -34;
  } else if (!k.fire && !k.chg) sp = r > 165 ? 30 * d.speed : r < 110 ? -22 : 0;
  k.spd = toward(k.spd || 0, sp, dt * (a ? 150 : 45));
  dirOf(dir, 0, k.vel).multiplyScalar(k.spd);
  if (!a && !k.fire) {
    const c = cos(k.yaw) * 7 * sin(k.t * 0.4),
      q = -sin(k.yaw) * 7 * sin(k.t * 0.4);
    k.vel.x += c;
    k.vel.z += q;
  }
  k.pos.addScaledVector(k.vel, dt);
  k.pos.x = clamp(k.pos.x, -1050, 1050);
  k.pos.z = clamp(k.pos.z, -1000, 800);
  k.alt = lerp(k.alt, al, 1 - exp(-dt * (a ? 3.4 : 1.5)));
  k.pos.y = k.alt + 36;
}
// 岩の怪獣。act: throw=岩投げ、slam=地面をたたいて衝撃波、charge=突進。gy=足元の高さ
export const dust = (x, y, z, v, q = 1) =>
  smoke.put(
    tmp.set(x, y, z),
    tv.set(rnd(-1, 1) * v, rnd(0.3, 1) * v, rnd(-1, 1) * v),
    rnd(1, 2) * q,
    2,
    9 * q,
    [0.42, 0.32, 0.24],
    0.65,
    5,
  );
function throwRock(k, me, d) {
  const p = k.held.getWorldPosition(V()),
    m = k.rock.clone(),
    q = p.distanceTo(me.pos),
    t = clamp(q / 115, 1.1, 4.2),
    at = me.pos.clone().addScaledVector(me.vel, t * 0.85);
  if (me.ship) at.y = 3;
  at.x += rnd(-1, 1) * q * 0.03;
  at.z += rnd(-1, 1) * q * 0.03;
  const v = at.sub(p).divideScalar(t);
  v.y += 0.5 * GRAV * t;
  m.position.copy(p);
  game.world.add(m);
  game.shots.push({ m, v, own: false, dmg: 13 * d.dmg, gun: true, life: 7, rock: 1 });
  boom(p, 0.7, 'drop');
}
export function rockHit(p) {
  const wet = floorAt(p.x, p.z) < 0;
  wet ? splash(p, 3) : blast(p, 1.6);
  for (let i = 0; i < 14; i++) dust(p.x, max(p.y, 1), p.z, 16);
  boom(p, 1.1, 'gun');
  const m = cur(),
    q = hypot(m.pos.x - p.x, m.pos.z - p.z);
  if (q < 24 && abs(m.pos.y - p.y) < 18 && m.hp > 0 && !game.tEnd) hurt(m, 4 * DIFF[cfg.diff].dmg);
  if (q < 120) game.shake = max(game.shake, 0.7);
}
function moveIwa(k, dt, me, d, dx, dz, r, up, live) {
  stepPush(dt);
  const b = k.beam,
    W = k.wave;
  if (W) {
    const o = W.r;
    W.r += 125 * dt;
    const u = W.r / 190;
    b.visible = u < 1;
    b.position.set(W.x, 1.2, W.z);
    b.scale.set(W.r, 1 + W.r * 0.12, W.r);
    b.material.opacity = 0.85 * (1 - u);
    for (let i = 0; i < dt * 150; i++) {
      const a = random() * 6.28,
        x = W.x + cos(a) * W.r,
        z = W.z + sin(a) * W.r,
        g = floorAt(x, z);
      g < 0
        ? smoke.put(
            tmp.set(x, 1, z),
            tv.set(cos(a) * 20, rnd(8, 22), sin(a) * 20),
            rnd(0.6, 1.1),
            1.6,
            7,
            WHITE,
            0.6,
            16,
          )
        : dust(x, g + 1, z, 12);
    }
    if (!W.hit && live && r >= o - 6 && r < W.r + 8) {
      W.hit = 1;
      if (!game.flying && (me.alt || 0) < 5) {
        hurt(me, 10 * d.dmg);
        shove(me, dx / max(r, 1), dz / max(r, 1), 36, 0.8);
        game.shake = max(game.shake, 1);
        boom(me.pos, 1, 'gun');
      } else if (me.robot) say('ジャンプで衝撃波をよけた！', 1.3);
    }
    if (u >= 1) k.wave = null;
  }
  if (!up) return;
  const e = wrap(atan2(-dx, -dz) - k.yaw),
    a = k.act;
  let sp = 0;
  if (!live) k.act = null;
  else if (!a && k.sw < 0 && r < 460 && abs(e) < 0.9) {
    const L = game.flying
      ? ['throw']
      : r < 135
        ? ['slam', 'slam', 'charge', 'throw']
        : r < 290
          ? ['throw', 'charge', 'throw']
          : ['throw'];
    let n = L[(random() * L.length) | 0];
    if (n === k.last && L.length > 2) n = L[(random() * L.length) | 0];
    k.last = n;
    k.act = { n, t: 0, ph: n === 'charge' ? 'aim' : n };
    roar(n === 'charge' ? 0.4 : 0.2);
    if (n === 'charge') say(`${k.name}の突進！`, 1.3);
  }
  const end = q => {
    k.act = null;
    k.sw = q * (hardUp() ? 0.7 : 1);
  };
  if (a) a.t += dt;
  if (!a || a.ph === 'aim' || (a.n === 'throw' && a.t < 1.2)) k.yaw += clamp(e, -1, 1) * min(1, dt * (a ? 2.4 : 1.2));
  if (a?.n === 'throw') {
    k.held.visible = a.t > 0.3 && a.t < 1.3;
    if (a.t < 0.6 && random() < dt * 60) dust(k.pos.x - sin(k.yaw) * 16, k.gy + 4, k.pos.z - cos(k.yaw) * 16, 14);
    if (a.t >= 1.3 && !a.ok) {
      a.ok = 1;
      throwRock(k, me, d);
    }
    if (a.t > 2) end(rnd(1.6, 3));
  } else if (a?.n === 'slam') {
    if (a.t >= 0.95 && !a.ok) {
      a.ok = 1;
      const x = k.pos.x - sin(k.yaw) * 20,
        z = k.pos.z - cos(k.yaw) * 20;
      k.wave = { x: k.pos.x, z: k.pos.z, r: 16 };
      floorAt(x, z) < 0 ? splash(V(x, 1, z), 3.4) : blast(V(x, k.gy + 2, z), 1.8);
      for (let i = 0; i < 20; i++) dust(x, k.gy + 3, z, 24);
      boom(V(x, 1, z), 1.5, 'gun');
      game.shake = max(game.shake, 1.1);
    }
    if (a.t > 1.9) end(rnd(2, 3.6));
  } else if (a?.n === 'charge') {
    if (a.ph === 'aim') {
      if (a.t > 0.85) {
        a.ph = 'run';
        a.t = 0;
      }
    } else if (a.ph === 'run') {
      sp = 74 * d.speed ** 0.4;
      k.yaw += clamp(e, -1, 1) * min(1, dt * 0.5);
      if (r < 36 && (!me.robot || me.alt < 16)) {
        a.ph = 'hit';
        a.t = 0;
        hurt(me, 13 * d.dmg);
        shove(me, dx / max(r, 1), dz / max(r, 1), 85, 1);
        game.shake = max(game.shake, 1.2);
        boom(me.pos, 1.4, 'gun');
        if (!game.flying) splash(V(me.pos.x, 1, me.pos.z), 2.6);
      } else if (a.t > 4.2) end(2);
    } else if (a.t > 0.9) end(rnd(2.4, 4));
  } else sp = r > 95 ? 14 * d.speed : r < 60 ? -9 : 0;
  if (!a) k.held.visible = false;
  k.spd = toward(k.spd || 0, sp, dt * (a ? 90 : 24));
  dirOf(k.yaw, 0, k.vel).multiplyScalar(k.spd);
  k.pos.addScaledVector(k.vel, dt);
  k.pos.x = clamp(k.pos.x, -1050, 1050);
  k.pos.z = clamp(k.pos.z, -1000, 800);
  const i = game.isles[0];
  if (i) {
    const x = k.pos.x - i.x,
      z = k.pos.z - i.z,
      q = hypot(x, z) || 1,
      m = i.r * 0.95 + 20;
    if (q < m) {
      k.pos.x = i.x + (x / q) * m;
      k.pos.z = i.z + (z / q) * m;
      if (a?.ph === 'run') end(2);
    }
  }
  k.gy = lerp(k.gy, clamp(floorAt(k.pos.x, k.pos.z), -11, 60), 1 - exp(-dt * 3));
  k.pos.y = k.gy + 31;
}
function poseIwa(k, dt, dx, dz, dead, up, w) {
  const a = k.act,
    E = 1 - exp(-dt * 9),
    F = 1 - exp(-dt * 22),
    run = a?.ph === 'run';
  k.ph = (k.ph || 0) + dt * (run ? 9.5 : 1.2 + abs(k.spd || 0) * 0.2);
  const mv = min(1, abs(k.spd || 0) / 9),
    st = sin(k.ph) * mv,
    off = dead ? -70 * (1 - k.rise) : -64 * (1 - smooth(0, 1, k.rise));
  if (game.state === 'menu') k.gy = -9;
  const lift =
      a?.n === 'throw'
        ? smooth(0.25, 0.95, a.t) * (1 - smooth(1.25, 1.45, a.t))
        : a?.n === 'slam'
          ? smooth(0, 0.7, a.t) * (1 - smooth(0.82, 0.97, a.t))
          : 0,
    down =
      a?.n === 'throw'
        ? smooth(1.25, 1.45, a.t) * (1 - smooth(1.6, 2, a.t))
        : a?.n === 'slam'
          ? smooth(0.82, 0.97, a.t) * (1 - smooth(1.4, 1.9, a.t))
          : 0,
    low = a?.n === 'charge' && a.ph !== 'hit' ? 1 : 0;
  k.lean = lerp(k.lean || 0, dead ? -0.5 * (1 - k.rise) : lift * 0.22 - down * 0.55 - low * 0.62 - 0.07 - mv * 0.06, F);
  k.pos.y = k.gy + 31;
  k.o.position.set(k.pos.x, k.gy + off + abs(st) * 1.4, k.pos.z);
  k.o.rotation.set(0, k.yaw, dead ? (1 - k.rise) * 0.4 : st * 0.03);
  k.bd.rotation.set(k.lean, st * 0.1, 0);
  k.bd.position.y = 22 - down * 4 - low * 2.5 + sin(k.t * 1.6) * 0.25;
  k.legs.forEach(
    (m, i) => (m.rotation.x = lerp(m.rotation.x, (i ? 1 : -1) * st * (run ? 0.75 : 0.5) + down * 0.12, F)),
  );
  k.arms.forEach((m, i) => {
    const s = i % 2 ? 1 : -1,
      big = i < 2,
      idle = 0.16 + s * st * (run ? 0.8 : 0.35) * (big ? 1 : -1) + 0.05 * sin(k.t * 1.5 + i),
      x = big ? idle + lift * 2.75 + down * 0.95 : idle + 0.35 + lift * 0.5 + low * 0.5;
    m.rotation.x = lerp(m.rotation.x, x, F);
    m.rotation.z = lerp(
      m.rotation.z,
      s * (big ? 0.12 + low * 0.3 - lift * 0.22 : 0.2 + 0.06 * sin(k.t * 1.2 + i) + lift * 0.35),
      E,
    );
  });
  k.held.position.set(
    0,
    lerp(6, 50, smooth(0.3, 0.95, a?.n === 'throw' ? a.t : 0)),
    lerp(-24, -8, smooth(0.3, 0.95, a?.n === 'throw' ? a.t : 0)),
  );
  k.hy = lerp(k.hy, clamp(wrap(atan2(-dx, -dz) - k.yaw), -0.6, 0.6), 1 - exp(-dt * 3));
  k.head.rotation.set(-k.lean * 0.75 - low * 0.35 + sin(k.t * 0.9) * 0.04, k.hy * (1 - low), 0, 'YXZ');
  k.jaw.rotation.x = -(a ? 0.55 : 0.1 + 0.08 * sin(k.t * 1.3));
  k.cm.emissiveIntensity = (a ? 2.1 : 0.9 + 0.25 * sin(k.t * 2)) * (dead ? 0.2 : 1) * (k.hit > 0 ? 1.6 : 1);
  if (k.hit > 0) k.hit -= dt;
  if (!up) {
    if (!dead || k.rise > 0.1)
      for (let i = 0; i < dt * 60; i++) {
        const b = random() * 6.28,
          x = rnd(10, 22);
        dust(k.pos.x + cos(b) * x, max(k.gy, 0) + 1, k.pos.z + sin(b) * x, 14, 1.2);
      }
  } else if (mv > 0.3) {
    const s = Math.sign(st);
    if (s !== k.sd) {
      k.sd = s;
      boom(k.pos, run ? 0.9 : 0.5, 'gun');
      const x = rnd(-8, 8),
        wet = k.gy < -1;
      for (let i = 0; i < (run ? 14 : 7); i++)
        wet
          ? smoke.put(
              tmp.set(k.pos.x + rnd(-14, 14), 1, k.pos.z + rnd(-14, 14)),
              tv.set(rnd(-9, 9), rnd(6, 20), rnd(-9, 9)),
              1,
              1.6,
              7,
              WHITE,
              0.6,
              12,
            )
          : dust(k.pos.x + rnd(-10, 10), k.gy + 1, k.pos.z + rnd(-10, 10), 9);
      if (hypot(dx, dz) < 170) game.shake = max(game.shake, run ? 0.4 : 0.2);
    }
  }
  if (up && k.gy < -1 && random() < dt * 14) {
    const b = random() * 6.28;
    smoke.put(
      tmp.set(k.pos.x + cos(b) * 14, 0.6, k.pos.z + sin(b) * 14),
      tv.set(cos(b) * 6, rnd(1, 4), sin(b) * 6),
      1.2,
      2,
      6,
      WHITE,
      0.5,
      5,
    );
  }
  if (k.hp < k.max * 0.4 && random() < dt * 8)
    smoke.put(
      k.o.localToWorld(V(rnd(-9, 9), rnd(20, 50), rnd(-9, 9))),
      V(0, 6, 0),
      2,
      3,
      10,
      [0.07, 0.07, 0.07],
      0.5,
      -0.6,
    );
}
function poseTen(k, dt, dx, dz, dead, up, w) {
  {
    const on = k.act?.n === 'gust' && k.act.t > 0.35 && k.act.t < 3.1;
    k.wt = (k.wt || 0) + dt * 0.85;
    k.wind.forEach((m, i) => {
      const u = (k.wt + i / 9) % 1;
      m.visible = on;
      if (!on) return;
      m.position.set(sin(i * 2.4) * (6 + u * 26), lerp(40, Math.max(6, 30 - k.alt), u) + sin(i * 4) * 8, -18 - u * 250);
      const z = 9 + u * (26 + (i % 3) * 9);
      m.scale.set(z * 1.25, z * 0.7, z);
      m.rotation.z = i * 1.9 + k.wt * 5;
      m.material.opacity = 0.62 * smooth(0, 0.12, u) * (1 - smooth(0.7, 1, u));
    });
  }
  const a = k.act,
    ht = a?.ph === 'hit' ? sin(min(1, a.t / 0.75) * PI) : 0,
    g = a?.n === 'gust' && a.t < 3.1,
    wa = k.alt < 4 && up;
  k.ph = (k.ph || 0) + dt * (dead ? 1 : g ? 13 : a ? 8.5 : 5.2);
  const f = sin(k.ph),
    side = (k.t * 1) | 0,
    E = 1 - exp(-dt * 9);
  k.lean = lerp(
    k.lean || 0,
    dead
      ? 0.9 * (1 - k.rise) * -1
      : a?.ph === 'dash'
        ? -0.5
        : a?.n === 'kick' && ht
          ? 0.32 * ht
          : a?.n === 'punch' && ht
            ? -0.3 * ht
            : g
              ? 0.12
              : -clamp((k.spd || 0) / 90, -0.25, 0.3),
    E,
  );
  k.o.position.set(k.pos.x, k.alt - f * (g ? 1.2 : 2), k.pos.z);
  k.o.rotation.set(0, k.yaw, dead ? (1 - k.rise) * 1.1 : sin(k.t * 0.8) * 0.04);
  k.bd.position.y = 30;
  k.pv || ((k.pv = 1), k.bd.children.forEach(c => (c.position.y -= 30)));
  k.bd.rotation.x = k.lean;
  k.fly.forEach(([q, t], i) => {
    const s = i ? 1 : -1;
    q.rotation.z = s * (g ? 0.2 + f * 0.35 : 0.12 + f * 0.5);
    q.rotation.y = s * (g ? 0.35 - cos(k.ph) * 0.75 : -0.12 + (a?.ph === 'dash' ? -0.45 : 0));
    t.rotation.z = s * (Math.sin(k.ph - 0.9) * 0.45 - 0.05);
    t.rotation.y = s * (g ? -cos(k.ph - 0.5) * 0.4 : -0.1);
  });
  k.arms.forEach((m, i) => {
    const s = i ? 1 : -1,
      p = a?.n === 'punch' && i === (a.arm ?? (a.arm = random() < 0.5 ? 0 : 1)),
      c =
        a?.ph === 'hit' && p
          ? a.t < 0.16
            ? -a.t * 4
            : min(1, (a.t - 0.16) / 0.16) * 2.05 * (a.t > 0.6 ? max(0, 1 - (a.t - 0.6) / 0.35) : 1)
          : a?.n === 'punch' && a.ph === 'dash' && p
            ? -0.55
            : g
              ? -0.35
              : 0.32 + 0.1 * sin(k.t * 1.4 + i * 2);
    m.rotation.x = lerp(m.rotation.x, c, a?.ph === 'hit' ? 1 - exp(-dt * 26) : E);
    m.rotation.z = lerp(m.rotation.z, s * (g ? 0.55 : p && ht ? -0.25 : 0.16), E);
  });
  k.legs.forEach((m, i) => {
    const p = a?.n === 'kick' && i === 1,
      c =
        a?.ph === 'hit' && p
          ? a.t < 0.16
            ? -a.t * 3.5
            : min(1, (a.t - 0.16) / 0.16) * 1.75 * (a.t > 0.6 ? max(0, 1 - (a.t - 0.6) / 0.35) : 1)
          : a?.n === 'kick' && a.ph === 'dash' && p
            ? -0.5
            : up
              ? -0.28 + 0.08 * sin(k.t * 1.7 + i)
              : -0.1;
    m.rotation.x = lerp(m.rotation.x, c, a?.ph === 'hit' ? 1 - exp(-dt * 26) : E);
  });
  k.tg.rotation.x = 0.1 * sin(k.t * 1.9);
  k.hy = lerp(k.hy, clamp(wrap(atan2(-dx, -dz) - k.yaw), -0.75, 0.75), 1 - exp(-dt * 3));
  k.head.rotation.set(-k.lean * 0.8 - 0.14 + sin(k.t * 0.9) * 0.05, k.hy, sin(k.t * 0.7) * 0.05, 'YXZ');
  k.jaw.rotation.x = -(a ? max(k.open, 0.5) : k.open) * 0.45;
  k.mouth.material.opacity = k.chg ? 0.9 * (1 - k.chg / 1.7) : k.fire ? 0.95 : 0;
  k.cm.emissiveIntensity = k.glow * (k.hit > 0 ? 1.6 : 1);
  if (k.hit > 0) k.hit -= dt;
  if (k.alt < 40 && k.alt > -20 && ground(k.pos.x, k.pos.z) < 0)
    for (let q = 0; q < (dead ? 60 : 22) * dt + random() - 0.5; q++) {
      const b = random() * 6.28,
        x = rnd(16, 30);
      smoke.put(
        tmp.set(k.pos.x + cos(b) * x, 0.6, k.pos.z + sin(b) * x),
        tv.set(cos(b) * 16, rnd(2, 5), sin(b) * 16),
        rnd(0.9, 1.7),
        2,
        7,
        WHITE,
        0.4 * (1 - k.alt / 42),
        4,
      );
    }
  if ((k.wf = (k.wf || 0) + dt) > (g ? 0.48 : 1.2) && up) {
    k.wf = 0;
    boom(k.pos, g ? 0.6 : 0.3, 'drop');
  }
  if (k.hp < k.max * 0.4 && random() < dt * 8)
    smoke.put(
      V(k.pos.x + rnd(-9, 9), k.alt + rnd(20, 50), k.pos.z + rnd(-9, 9)),
      V(0, 6, 0),
      2,
      3,
      10,
      [0.07, 0.07, 0.07],
      0.5,
      -0.6,
    );
}


// スミは発射時の位置を狙う。着弾までに動けば避けられる。
function stepOctopus(k, dt, me, difficulty, distance, live) {
  if (!live) {
    k.ink.visible = false;
    k.lift = k.swing = 0;
    poseOctopus(k);
    return;
  }
  if (!k.strike && (k.cd -= dt) < 0 && distance < 430 && !k.ink.visible) {
    k.strike = distance < 78 && abs(me.pos.y) < 20 ? 'arm' : 'ink';
    k.timer = 0;
    say(k.strike === 'arm' ? '腕を振り下ろすぞ！ 離れよう' : 'スミが来るぞ！ 横によけよう', 1.6);
  }
  if (k.strike) k.timer += dt;
  if (k.strike === 'arm') {
    k.lift = smooth(0, 0.9, k.timer) * (1 - smooth(1, 1.4, k.timer));
    k.swing = smooth(1, 1.45, k.timer) * (1 - smooth(1.6, 2.2, k.timer));
  }
  poseOctopus(k);
  if (k.strike === 'arm' && k.timer >= 1.45 && !k.slammed) {
    k.slammed = true;
    let hit = false;
    for (const arm of [k.arms[0], k.arms[7]]) {
      const tip = arm.points[10];
      splash(V(tip.x, 1, tip.z), 2.4);
      for (const point of arm.points) if (point.distanceTo(me.pos) < 19) hit = true;
    }
    if (hit) {
      hurt(me, 14 * difficulty.dmg);
      game.shake = max(game.shake, 0.85);
    }
  }
  if (k.strike === 'arm' && k.timer >= 2.2) {
    k.slammed = false;
    k.strike = null;
    k.cd = 3.6;
  }
  if (k.strike === 'ink' && k.timer >= 1) {
    k.inkStart = k.o.localToWorld(V(0, 16, -25));
    k.inkTarget = me.pos.clone();
    k.inkTime = 0;
    k.inkDuration = clamp(distance / 125, 1.1, 3);
    k.ink.visible = true;
    k.strike = null;
    k.cd = 6;
  }
  if (k.ink.visible) {
    const u = min(1, (k.inkTime += dt) / k.inkDuration);
    const p = k.ink.position.lerpVectors(k.inkStart, k.inkTarget, u);
    p.y += 112 * u * (1-u);
    smoke.put(p, V(), 0.62, 6, 10, [0.08,0.01,0.15], 0.8);
    if (u === 1) {
      k.ink.visible = false;
      for (let i = 0; i < 22; i++)
        smoke.put(p, V(rnd(-15,15),rnd(3,18),rnd(-15,15)), 2.4, 11, 26, [0.045,0.012,0.085], 0.85);
      if (p.distanceTo(me.pos) < 22) hurt(me, 9 * difficulty.dmg);
    }
  }
}
