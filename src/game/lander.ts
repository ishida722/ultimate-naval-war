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
  toward,
} from '../core/util';
import { pw, tkN } from '../data/config';
import { sea } from '../render/sea';
import { landH, solid } from '../world/base';
import { WHITE, smoke, tmp, tv } from '../render/particles';
import { game } from './state';
import { say } from '../ui/message';
import { mkTank } from './spawn';
import { TROOPMAX, mkTroop } from './infantry';
import { dryLand } from './infantry-ai';
import { ATMAX, newCargo, tankSpot } from './transport';
import { poseTank } from './tanks';
import { nearest } from '../modes/operations';
import { view } from './player';

// 上陸用ホバークラフト: 海面を走り、敵基地の島の砂浜に着くと戦車を降ろす
export function moveLander(l, thr, turn, dt) {
  const lc = l.lc,
    X = l.big ? 1 : 0;
  l.v = toward(l.v, thr * (thr < 0 ? 12 : lc.speed) * pw('spd'), dt * (thr ? 17 : 11));
  l.turn = lerp(l.turn, turn, 1 - exp(-dt * 4));
  l.yaw += l.turn * dt * (X ? 0.7 : 0.95);
  const f = dirOf(l.yaw);
  dirOf(l.yaw, 0, tv).multiplyScalar(l.v);
  l.vel.lerp(tv, 1 - exp(-dt * 3));
  l.pos.addScaledVector(l.vel, dt);
  for (const i of game.ops ? [] : game.isles.slice(1)) {
    const dx = l.pos.x - i.x,
      dz = l.pos.z - i.z,
      d = hypot(dx, dz),
      m = i.r * 0.95 + 6 + X * 9;
    if (d < m) {
      l.pos.x = i.x + (dx / d) * m;
      l.pos.z = i.z + (dz / d) * m;
      l.v *= 0.96;
    }
  }
  if (game.base) {
    const dx = l.pos.x - game.base.o.position.x,
      dz = l.pos.z - game.base.o.position.z;
    const bw = 56 + X * 4,
      bl = 108 + X * 8;
    if (abs(dx) < bw && dz < bl && dz > 0) {
      if (bl - dz < bw - abs(dx)) l.pos.z = game.base.o.position.z + bl;
      else l.pos.x = game.base.o.position.x + Math.sign(dx) * bw;
      l.v *= 0.9;
    }
  }
  l.pos.x = clamp(l.pos.x, -1050, 1050);
  l.pos.z = clamp(l.pos.z, -1000, 800);
  const x = l.pos.x,
    z = l.pos.z,
    hh = (a, b) =>
      max(sea(x + f.x * a - f.z * b, z + f.z * a + f.x * b) * 0.6, landH(x + f.x * a - f.z * b, z + f.z * a + f.x * b)),
    A = hh(lc.h, 0),
    B = hh(-lc.h, 0),
    y = (A + B) / 2 + 0.15;
  l.y = l.y === undefined ? y : lerp(l.y, y, 0.2);
  l.pos.y = l.y + 2.4 + X * 2;
  l.o.position.set(x, l.y, z);
  l.o.rotation.set(lerp(l.o.rotation.x, atan2(A - B, lc.h * 2), 0.15), l.yaw, l.turn * 0.07);
  for (const p of l.fans) p.rotation.z -= dt * (14 + abs(l.v));
  l.wake?.step(l.pos, l.yaw, l.v, dt, X ? 30 : 14);
  if (abs(l.v) > 6 && landH(x, z) < 0)
    for (let i = 0; i < 2 + X * 2; i++)
      if (random() < dt * 30) {
        const q = random() < 0.5 ? -1 : 1,
          a = rnd(-8, 8) * (1 + X),
          e = 4.6 + X * 4;
        smoke.put(
          tmp.set(x + f.x * a - f.z * q * e, 0.5, z + f.z * a + f.x * q * e),
          tv.set(-f.z * q * 7 + l.vel.x * 0.4, rnd(2, 5), f.x * q * 7 + l.vel.z * 0.4),
          rnd(0.7, 1.2),
          1.3,
          5,
          WHITE,
          0.4,
          8,
        );
      }
  if (l.hp < l.max * 0.5 && random() < dt * 12) smoke.put(l.pos, V(0, 5, 0), 2, 1.5, 7, [0.07, 0.07, 0.07], 0.5, -1);
}
export function reboard(t) {
  const l = t.landingBoat;
  game.world.remove(t.o);
  if (t.track) game.world.remove(t.track);
  l.tankHp = t.hp;
  l.cargo.visible = true;
  // 浜から少し離し、次のフレームですぐ再上陸しないよう沖へ向ける。
  const s = nearest(l.pos);
  l.yaw = atan2(s.x - l.pos.x, s.z - l.pos.z);
  l.pos.set(s.x, 0, s.z).addScaledVector(dirOf(l.yaw), 112);
  l.turn = 0;
  l.y = undefined;
  if (l.wake) {
    l.wake.h.length = 0;
    game.world.add(l.wake.m);
  }
  moveLander(l, 0, 0, 0);
  game.land = l;
}

export function tryLanding() {
  const l = game.land,
    f = dirOf(l.yaw);
  const X = l.big ? 1 : 0,
    fw = 6 + X * 9;
  if (landH(l.pos.x + f.x * fw, l.pos.z + f.z * fw) < 0.9 || l.v < -1) return;
  let q = null;
  for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) {
    dirOf(l.yaw + a, 0, tv);
    const x = l.pos.x + tv.x * (17 + X * 10),
      z = l.pos.z + tv.z * (17 + X * 10);
    if (landH(x, z) > 0.6 && !solid(x, z, 3)) {
      q = [x, z, l.yaw + a];
      break;
    }
  }
  if (!q) return;
  l.cargo.visible = false;
  l.v = 0;
  l.vel.set(0, 0, 0);
  const site = game.ops?.bases ? nearest(l.pos) : null;
  const target = site || game.base.o.position;
  const t = mkTank(tkN(), false, q[0], q[1], atan2(q[0] - target.x, q[1] - target.z - (site ? 0 : 24)));
  if (site) {
    t.landingBoat = l;
    t.hp = l.tankHp ?? t.hp;
  }
  poseTank(t);
  if (l.wake) game.world.remove(l.wake.m);
  game.land = t;
  game.lookYaw = t.yaw;
  game.pitch = -0.06;
  game.cd = 0.5;
  view();
  if (site?.deployed) return say('再上陸！ 「上陸船に戻る」で海へ出られるよ');
  if (site) site.deployed = true;
  const n = min(l.lc.men, TROOPMAX - game.troops.length);
  for (let i = 0; i < n; i++) {
    const a = t.yaw + PI / 2,
      k = (i - (n - 1) / 2) * (X ? 2.4 : 3.2),
      x = q[0] + sin(a) * k + sin(t.yaw) * 7,
      z = q[1] + cos(a) * k + cos(t.yaw) * 7;
    if (dryLand(x, z)) mkTroop(V(x, landH(x, z), z), 'walk', t.yaw);
  }
  if (X)
    for (const nm of ['ハンビー', tkN()]) {
      if (game.atanks.length >= ATMAX) break;
      const c = tankSpot(t.pos, null, 24) || tankSpot(t.pos, null, 60);
      if (!c) break;
      const e = newCargo('go', c, t.yaw, nm);
      e.o.rotation.set(0, t.yaw, 0);
      poseTank(e);
    }
  if (site) return say('上陸成功！ 「上陸船に戻る」で次の島へ行こう', 3);
  say(X ? '上陸成功！ 車両3両と歩兵で敵基地へ進もう' : '上陸成功！ 歩兵と一緒に敵基地へ進もう', 2.4);
}
