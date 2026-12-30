import type { DiffSpec } from '../types';
export const DIFF: Record<string, DiffSpec> = {
  easy: { name: 'やさしい', ships: 2, planes: 2, tanks: 2, dmg: 0.9, gap: 7, spread: 0.05, speed: 0.7 },
  normal: { name: 'ふつう', ships: 3, planes: 2, tanks: 3, dmg: 1.25, gap: 5, spread: 0.034, speed: 1 },
  hard: { name: 'つよい', ships: 4, planes: 3, tanks: 5, dmg: 1.05, gap: 3.8, spread: 0.022, speed: 1.35 },
  max: { name: 'さいきょう', ships: 5, planes: 4, tanks: 6, dmg: 1.1, gap: 3.4, spread: 0.019, speed: 1.5 },
  god: {
    name: 'めっちゃ強い',
    ships: 6,
    planes: 5,
    tanks: 8,
    dmg: 1.45,
    gap: 2.8,
    spread: 0.016,
    speed: 1.65,
    hp: 2.4,
    man: 3.4,
  },
}; // 最も難しい難易度では、敵の耐久力も上げる
export const MAPS = {
  island: { name: '南洋の島', isles: 5, base: -480, sun: [-0.55, 0.52, -0.62] },
  open: { name: '広い外洋', isles: 0, base: -640, sun: [-0.62, 0.2, -0.76] },
  archipelago: { name: '島々の海域', isles: 11, base: -480, sun: [0.6, 0.7, -0.35] },
};
export const K = 2.6,
  SHELL = 340,
  GRAV = 30,
  BULLET = 520,
  BASEHP = 420;
