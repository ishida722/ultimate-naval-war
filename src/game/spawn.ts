import { V, random, rnd } from '../core/util';
import { LCS } from '../data/vehicles';
import { foeHp, ownSpec } from '../data/specs';
import { RB, cfg, pw, rbName, tkN } from '../data/config';
import { catapultPlane, mountCatapult } from '../models/ships/catapult';
import { buildShip } from '../models/ships/battleship';
import { buildPlane } from '../models/planes/index';
import { buildRobot } from '../models/robot';
import { buildCarrier } from '../models/ships/carrier';
import { buildTank } from '../models/vehicles/tank';
import { buildBigLander, buildLander } from '../models/vehicles/lander';
import { Wake } from '../render/wake';
import { game } from './state';

export function mkShip(name, foe, x, z, yaw, own?) {
  const m: any = buildShip(name, foe, foe ? { color: '#96807a' } : own || (name === cfg.ship ? ownSpec() : {}));
  const jet = !foe && catapultPlane(m.stat,cfg.plane);
  if (jet && !m.runs) mountCatapult(m,jet);
  if (m.stat.airdrop) {
    m.deckTank = buildTank(tkN(), false).o;
    m.deckTank.position.set(0, 2.6, 36);
    m.o.add(m.deckTank);
  }
  game.world.add(m.o);
  m.o.rotation.order = 'YXZ';
  const s: any = {
    ...m,
    name,
    foe,
    pos: V(x, 0, z),
    yaw,
    v: 0,
    vel: V(),
    turn: 0,
    max: foe ? 290 * foeHp() : m.stat.hp * pw('hp'),
    cd: rnd(2, 5),
    puff: 0,
    side: random() < 0.5 ? 1 : -1,
    ship: true,
    depth: 0,
    lv: 0,
  };
  if (m.sub && foe) {
    s.max = 150 * foeHp();
    s.cd = 9;
  }
  s.hp = s.max;
  s.wake = new Wake(m.B * (m.sub ? 0.8 : 1));
  return s;
}
export function mkCarrier(x, z, yaw) {
  const m = buildCarrier(cfg.cv);
  game.world.add(m.o);
  m.o.rotation.order = 'YXZ';
  const s: any = {
    ...m,
    name: cfg.own[cfg.cv]?.name || cfg.cv,
    carrier: true,
    pos: V(x, 0, z),
    yaw,
    v: 0,
    vel: V(),
    turn: 0,
    max: m.stat.hp * pw('hp'),
    hp: m.stat.hp * pw('hp'),
    puff: 0,
    side: -1,
    ship: true,
    gcd: 0,
  };
  s.wake = new Wake(m.B);
  return s;
}
export function mkPlane(name, foe, pos, yaw) {
  const m = buildPlane(name, foe);
  game.world.add(m.o);
  m.o.rotation.order = 'YXZ';
  const s: any = {
    ...m,
    name,
    foe,
    pos,
    yaw,
    pitch: 0,
    roll: 0,
    v: 75,
    vel: V(),
    max: foe ? 45 * foeHp() : m.stat.hp * pw('hp'),
    cd: rnd(2, 4),
    away: 0,
    thr: 1,
  };
  s.hp = s.max;
  return s;
}
export function mkTank(name, foe, x, z, yaw) {
  const m = buildTank(name, foe);
  m.o.rotation.order = 'YXZ';
  m.o.scale.setScalar(1.15);
  game.world.add(m.o);
  const s: any = {
    ...m,
    name,
    foe,
    tank: true,
    pos: V(x, 0, z),
    vel: V(),
    yaw,
    v: 0,
    turn: 0,
    rel: 0,
    max: foe ? 90 * foeHp() : m.stat.hp * pw('hp'),
    cd: rnd(1.5, 4),
    wp: rnd(0, 9),
  };
  s.hp = s.max;
  return s;
}
export function mkRobot(x, z, yaw) {
  const m = buildRobot();
  m.o.rotation.order = 'YXZ';
  game.world.add(m.o);
  const s: any = {
    ...m,
    name: rbName(),
    robot: true,
    pos: V(x, 8, z),
    vel: V(),
    yaw,
    v: 0,
    turn: 0,
    max: RB.hp * pw('hp'),
    hp: RB.hp * pw('hp'),
    stat: { ...RB },
    L: 7,
    B: 7,
    alt: 0,
    vy: 0,
    fuel: 1,
    ph: 0,
    eye: V(0, 14.6, -1.6),
    vls: [-1, 1, -1, 1].map((q, i) => [q * 2.35, 15.6, i < 2 ? -0.6 : 0.6]),
  };
  return s;
}
export function mkLander(x, z, yaw, wake = true) {
  const lc = LCS[cfg.lc],
    big = !!lc.big,
    m = big ? buildBigLander() : buildLander();
  m.o.rotation.order = 'YXZ';
  game.world.add(m.o);
  const c = buildTank(tkN(), false);
  c.o.position.set(0, big ? 2.68 : 1.95, big ? -9 : -0.6);
  m.o.add(c.o);
  const cars = [c.o];
  if (big)
    ['ハンビー', tkN()].forEach((n, i) => {
      const q = buildTank(n, false);
      q.o.position.set(0, 2.68, i * 8.5 - 0.4);
      m.o.add(q.o);
      cars.push(q.o);
    });
  const s: any = {
    ...m,
    lc,
    big,
    cargo: {
      set visible(v) {
        for (const q of cars) q.visible = v;
      },
    },
    name: big ? '大型ホバークラフト' : '上陸用ホバークラフト',
    lander: true,
    pos: V(x, 1, z),
    vel: V(),
    yaw,
    v: 0,
    turn: 0,
    max: lc.hp * pw('hp'),
    hp: lc.hp * pw('hp'),
    stat: { size: lc.L, mis: lc.mis, misd: lc.misd },
  };
  if (wake) s.wake = new Wake(big ? 15 : 8);
  return s;
}
