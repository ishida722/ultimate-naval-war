import type { GunSpec, Limits, OwnBoat, OwnModern } from '../types';
// 自分で設計するボート。gun=武器の種類、mis=1回に撃つミサイルの数
export const BOATGUN: Record<string, GunSpec> = {
    laser: { name: 'レーザー砲', cd: 1, dmg: 12, laser: 1, dps: 44 },
    rapid: { name: '速射砲', cd: 0.42, dmg: 13 },
    mg: { name: '機関砲（連射）', cd: 0.15, dmg: 4.6 },
    cannon: { name: '大砲（強力）', cd: 1.5, dmg: 48 },
  },
  GUNS: Record<string, GunSpec> = {
    big: { name: '三連装砲', cd: 1.5 },
    mk45: { name: '127mm速射砲', cd: 0.5, dmg: 17 },
  },
  MYBOAT: OwnBoat = { name: '', num: 12, color: '#2f6f9f', gun: 'rapid', mis: 2, L: 19, hp: 90, speed: 28 },
  BLIM: Limits = { num: [0, 99], mis: [0, 6], L: [14, 30], hp: [50, 180], speed: [18, 40] };
Object.assign(GUNS, BOATGUN, {
  ak130: { name: '130mm速射砲', cd: 0.5, dmg: 17 },
  ags: { name: '155mm砲', cd: 1.5, dmg: 48 },
  mk8: { name: '114mm砲', cd: 0.62, dmg: 20 },
  dd: { name: '12.7cm連装砲', cd: 1, dmg: 9 },
  cr: { name: '152mm砲', cd: 0.95, dmg: 15 },
  broad: { name: '左右の大砲', cd: 3.4, dmg: 6.5 },
});
// オリジナルの現代の船。kind=形、len=長さ
export const MODK = {
    maya: ['まや', 'イージス艦型'],
    mogami: ['もがみ', 'ステルス艦型'],
    tenyoku: ['天翼（架空）', '滑走路付き'],
  },
  MODGUN = ['mk45', 'laser', 'mg', 'cannon', 'big'],
  MYMOD: OwnModern = {
    name: '',
    num: 77,
    color: '#4d7f95',
    kind: 'maya',
    gun: 'mk45',
    mis: 6,
    wing: 4,
    jet: 'F-35',
    len: 64,
    hp: 140,
    speed: 17,
  },
  MLIM: Limits = { num: [0, 999], mis: [0, 12], wing: [1, 8], len: [40, 110], hp: [60, 300], speed: [8, 30] };
