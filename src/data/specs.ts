import { WORKSHOP, workshopSpec } from './workshop';
import { SHIPS } from './ships';
import { CARRIERS } from './carriers';
import { DIFF } from './rules';
import { cfg } from './config';
import { MODK } from './custom';

export const foeHp = () => DIFF[cfg.diff].hp || 1; // クズネツォフの艦首の傾き
export const cvSpec = n => {
  const u = cfg.own[n];
  if (!u) return CARRIERS[n];
  const q = { hp: u.hp, speed: u.speed, wing: u.wing, L: u.L, color: u.color, jet: u.jet, num: u.num, own: n };
  if (u.guns)
    return {
      ...q,
      guns: u.guns,
      W: u.L * 0.27,
      B: u.L * 0.158,
      H: 6.6,
      lane: [-0.2, 0.2, -0.5],
      kind: 'hybrid',
      wood: u.deck === 'wood',
    };
  const b = Object.values(CARRIERS).find(c => c.kind === u.deck),
    k = u.L / b.L;
  return { ...b, ...q, W: b.W * k, B: b.B * k };
};
const modSpec = () => {
  const { name, kind, ...u } = cfg.mod,
    b = SHIPS[MODK[kind][0]],
    q = { ...b, ...u, num: String(u.num), own: 1 };
  if (kind !== 'tenyoku') {
    delete q.wing;
    delete q.jet;
    q.guns = 1;
  }
  return q;
};
export const boatSpec = n => {
    const b = SHIPS[n];
    if (!b.own) return { ...b, mis: 2, gun: 'rapid' };
    const u = cfg.boat;
    return { ...b, ...u, B: (u.L * 5) / 19 };
  },
  shipName = () => cfg.ship === WORKSHOP ? cfg.designs[cfg.designSlot].name || '自作機' : cfg.ship === '空飛ぶ戦艦' ? cfg.sky.name || cfg.ship : (SHIPS[cfg.ship].own && (SHIPS[cfg.ship].boat ? cfg.boat : cfg.mod).name) || cfg.ship;
export const ownSpec = () =>
  cfg.ship === WORKSHOP ? workshopSpec(cfg.designs[cfg.designSlot]) :
  cfg.ship === '空飛ぶ戦艦'
    ? { color: cfg.sky.color, guns: cfg.sky.guns, hp: cfg.sky.armor, speed: cfg.sky.speed }
    : cfg.ship === 'オリジナル現代艦'
    ? modSpec()
    : cfg.ship === 'オリジナル戦艦'
      ? { color: cfg.color, guns: cfg.guns, hp: cfg.armor, speed: cfg.speed }
      : {};
