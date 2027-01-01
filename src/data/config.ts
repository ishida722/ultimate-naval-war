import { loadDesigns } from './workshop';
import type { Config } from '../types';
import { clamp } from '../core/util';
import { SHIPS } from './ships';
import { PLANES } from './planes';
import { LCS, TANKS } from './vehicles';
import { CARRIERS, DECKS, JETS, LIM, OWN } from './carriers';
import { DIFF, MAPS } from './rules';
import { BLIM, BOATGUN, MLIM, MODGUN, MODK, MYBOAT, MYMOD } from './custom';

export const ROBO = 'ロボット',
  RBNAME = '機巧兵ハガネ',
  rbName = () => cfg.rbName || RBNAME,
  tkN = () => (cfg.tank === ROBO ? '10式戦車' : cfg.tank),
  RB = { speed: 21, hp: 190, load: 0.42, damage: 13, size: 10, mis: 4 };
// 強化モード: 自分の兵器だけに掛ける倍率。1段階ごとの増加量を定める
export const UP = { atk: 0.4, hp: 0.4, spd: 0.12, rate: 0.2 },
  pw = k => (cfg.power === 'on' ? 1 + UP[k] * cfg.up[k] : 1);
const sky = SHIPS.空飛ぶ戦艦;
const skyDefaults = { name: '星つばさ', color: sky.color, guns: sky.guns, armor: sky.hp, speed: sky.speed };
export const cfg: Config = {
  designs: loadDesigns(null), designSlot: 0,
  sky: { ...skyDefaults },
  region:0, territory:0, record:0,
  game: 'base', weather:'clear',
  frontRole: 'tank', frontShip: '',
  kaiju: 'on',
  kj: 'both',
  kjName: '',
  power: 'off',
  up: {},
  ship: '大和',
  cv: 'ニミッツ',
  plane: 'F-15',
  tank: '10式戦車',
  diff: 'normal',
  map: 'island',
  color: '#456575',
  guns: 3,
  armor: 110,
  speed: 12,
};
try {
  Object.assign(cfg, JSON.parse(localStorage.getItem('unw') || '{}'));
} catch {}
cfg.designs = loadDesigns(cfg.designs);
if (!['clear','night','storm','waves','snow'].includes(cfg.weather)) cfg.weather='clear';
cfg.frontShip = '';
if (!['tank','air','inf','ship'].includes(cfg.frontRole)) cfg.frontRole = 'tank';
if (![0, 1, 2].includes(cfg.designSlot)) cfg.designSlot = 0;
{
  const u = { ...skyDefaults, ...cfg.sky };
  u.name = typeof u.name === 'string' ? u.name.slice(0, 10) : skyDefaults.name;
  if (!/^#[0-9a-f]{6}$/i.test(u.color)) u.color = skyDefaults.color;
  for (const [key, lo, hi] of [['guns', 2, 5], ['armor', 70, 160], ['speed', 7, 20]] as const)
    u[key] = Number.isFinite(u[key]) ? clamp(Math.round(u[key]), lo, hi) : skyDefaults[key];
  cfg.sky = u;
}
{
  const old: any = cfg.own || {};
  cfg.own = {};
  for (const n in OWN) {
    const d = OWN[n],
      u: any = { ...d, ...(typeof old[n] === 'object' ? old[n] : {}) };
    for (const k in LIM) if (k in d) u[k] = clamp(Number.isFinite(+u[k]) ? Math.round(+u[k]) : d[k], ...LIM[k]);
    if (!/^#[0-9a-f]{6}$/i.test(u.color)) u.color = d.color;
    if (!DECKS[n][u.deck]) u.deck = d.deck;
    if (!JETS.includes(u.jet)) u.jet = d.jet;
    u.name = String(u.name || '').slice(0, 10);
    for (const k in u) if (!(k in d)) delete u[k];
    cfg.own[n] = u;
  }
}
{
  const o: any = cfg.boat && typeof cfg.boat === 'object' ? cfg.boat : {};
  const u: any = {};
  for (const k in MYBOAT) u[k] = o[k] ?? MYBOAT[k];
  for (const k in BLIM) u[k] = clamp(Number.isFinite(+u[k]) ? Math.round(+u[k]) : MYBOAT[k], ...BLIM[k]);
  if (!/^#[0-9a-f]{6}$/i.test(u.color)) u.color = MYBOAT.color;
  if (!Object.hasOwn(BOATGUN, u.gun)) u.gun = 'rapid';
  u.name = String(u.name).slice(0, 10);
  cfg.boat = u;
}
for (const [key,cap] of [['region',5],['territory',63],['record',1e9]] as const)
  if (!Number.isInteger(cfg[key]) || cfg[key]<0 || cfg[key]>cap) cfg[key]=0;
if (!['lab','story','duel','ww1','ww2','city','space','islands','build','world','survive','giant','flag', 'dm', 'dogfight', 'front', 'armor', 'inf', 'fleet', 'escort'].includes(cfg.game)) cfg.game = 'base';
if (!['gou', 'ten', 'iwa', 'octo', 'both'].includes(cfg.kj)) cfg.kj = 'both';
for (const k of ['iwaName', 'rbName']) cfg[k] = String(cfg[k] || '').slice(0, 12);
if (!/^#[0-9a-f]{6}$/i.test(cfg.rbColor)) cfg.rbColor = '#2f7f86';
if (typeof cfg.kjName !== 'string') cfg.kjName = '';
if (!['voice', 'text', 'off'].includes(cfg.radio)) cfg.radio = 'voice';
if (!['rifle', 'rocket', 'shot', 'mg', 'sniper', 'medic', 'radio'].includes(cfg.sol)) cfg.sol = 'rifle';
if (!['off', 'on', 'now'].includes(cfg.kaiju)) cfg.kaiju = 'on';
if (cfg.power !== 'on') cfg.power = 'off';
{
  const o: any = cfg.up || {};
  cfg.up = {};
  for (const k in UP) cfg.up[k] = clamp(Number.isFinite(+(o[k] ?? NaN)) ? Math.round(+o[k]) : 3, 0, 5);
}
{
  const o: any = cfg.mod && typeof cfg.mod === 'object' ? cfg.mod : {},
    u: any = {};
  for (const k in MYMOD) u[k] = o[k] ?? MYMOD[k];
  for (const k in MLIM) u[k] = clamp(Number.isFinite(+u[k]) ? Math.round(+u[k]) : MYMOD[k], ...MLIM[k]);
  if (!/^#[0-9a-f]{6}$/i.test(u.color)) u.color = MYMOD.color;
  if (!Object.hasOwn(MODK, u.kind)) u.kind = 'maya';
  if (!MODGUN.includes(u.gun)) u.gun = 'mk45';
  if (!JETS.includes(u.jet)) u.jet = 'F-35';
  u.name = String(u.name).slice(0, 10);
  cfg.mod = u;
}
if (!SHIPS[cfg.ship]) cfg.ship = '大和';
if (!CARRIERS[cfg.cv] && !OWN[cfg.cv]) cfg.cv = 'ニミッツ';
if (!PLANES[cfg.plane]) cfg.plane = 'F-15';
if (!TANKS[cfg.tank] && cfg.tank !== ROBO) cfg.tank = '10式戦車';
if (!LCS[cfg.lc]) cfg.lc = 'ホバークラフト';
if (!DIFF[cfg.diff]) cfg.diff = 'normal';
if (!MAPS[cfg.map]) cfg.map = 'island';
