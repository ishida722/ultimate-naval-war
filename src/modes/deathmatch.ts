import * as T from 'three';
import { PI, V, max, min, rnd } from '../core/util';
import { SHIPS } from '../data/ships';
import { PLANES } from '../data/planes';
import { cfg } from '../data/config';
import { cur, game } from '../game/state';
import { say } from '../ui/message';
import { mkCarrier, mkPlane, mkShip, mkTank } from '../game/spawn';
import { finish } from '../game/damage';
import { hid } from '../game/submarine';
import { poseTank } from '../game/tanks';
import { flag, view } from '../game/player';

/* ---------- チームデスマッチ ---------- */
export const DMK = 4,
  PALD = 4,
  DMGOAL = 20,
  DMTIME = 240,
  NONE = { pos: new T.Vector3(), vel: new T.Vector3(), hp: 0, ship: true };
// 船、飛行機、戦車を1つ出す。n は同じ種類の中での番号
function spawnDM(pal, kind, n, start?) {
  if (kind === 'tank') {
    const e = mkTank('T-34', true, ...(n as [number, number, number]));
    e.home = n;
    game.tanks.push(e);
    return poseTank(e);
  }
  const z = pal ? (start ? 430 : rnd(520, 600)) : start ? -90 : rnd(-270, -210),
    x = (n - (pal ? 0.5 : 1)) * (pal ? 330 : 240) + rnd(-40, 40),
    yaw = pal ? 0 : PI;
  let e;
  if (kind === 'ship') {
    const nm = pal ? ['武蔵', 'アイオワ'][n % 2] : ['ビスマルク', 'パトロールボート', '長門', 'ドレッドノート'][n % 4],
      boat = SHIPS[nm].boat;
    e = mkShip(nm, !pal, x, z + (start ? (n % 2) * 60 : 0), yaw);
    e.max = e.hp = boat ? 90 : pal ? 200 : 250;
  } else {
    e = mkPlane(
      PLANES[cfg.plane].prop ? (pal ? '零戦' : 'P-51') : pal ? 'F-15' : 'F-16',
      !pal,
      V(x, 75 + n * 14, z + (pal ? 120 : -120)),
      yaw,
    );
    e.foe = !pal;
    e.max = e.hp = pal ? 36 : 48;
  }
  e.n0 = n;
  e.tgT = 0;
  if (pal) {
    e.pal = true;
    game.pals.push(e);
  } else (e.ship ? game.foes : game.airs).push(e);
}
export function setDM(d) {
  game.base.hp = 0;
  game.DM = { s: [0, 0], me: 0, lost: 0, t: DMTIME, wait: [], dead: 0, cv: 14 };
  for (let i = 0; i < 2; i++) {
    spawnDM(true, 'ship', i, 1);
    spawnDM(true, 'air', i, 1);
  }
  for (let i = 0; i < d.ships; i++) spawnDM(false, 'ship', i, 1);
  for (let i = 0; i < d.planes; i++) spawnDM(false, 'air', i, 1);
  for (const e of game.tanks) e.home = [e.pos.x, e.pos.z, e.yaw];
}
// 自動で動く船と飛行機の標的。近い相手を優先し、ときどき選び直す
export function tgt(e, dt) {
  if (!game.ops && !game.DM && !game.FT && !game.ES && !e.pal) return cur();
  if (game.FT && e.tg?.hp > 0 && (e.tgT -= dt) > 0) return e.tg;
  const L = (
    e.pal
      ? [...game.foes, ...game.airs]
      : game.ops || game.FT || game.ES
        ? [...new Set([cur(), game.P, game.CV, ...game.pals])].filter(Boolean)
        : [cur(), ...game.pals]
  ).filter(t => t.hp > 0);
  if (!L.includes(e.tg) || (e.tgT -= dt) <= 0) {
    e.tgT = rnd(3, 6);
    let b = 1e9;
    e.tg = null;
    for (const t of L) {
      const q =
        t.pos.distanceTo(e.pos) *
        (e.ship && !t.ship ? (game.FT ? 5 : 2) : 1) *
        (game.FT && t === cur() ? 1.35 : 1) *
        (game.ES && t === game.ES.tt ? 0.62 : 1) *
        (hid(t) ? 3 : 1) *
        rnd(0.8, 1.2);
      if (q < b) {
        b = q;
        e.tg = t;
      }
    }
  }
  return e.tg || NONE;
}
export function scoreDM(e, ally) {
  if (!game.DM || game.tEnd) return;
  const i = e.foe ? 0 : 1;
  game.DM.s[i]++;
  if (!i && !ally) game.DM.me++;
  if (e.foe || e.pal)
    game.DM.wait.push([
      e.tank ? 24 : e.ship ? 9 : 7,
      !!e.pal,
      e.tank ? 'tank' : e.ship ? 'ship' : 'air',
      e.tank ? e.home : e.n0,
    ]);
  else if (!e.ally) game.DM.lost++;
  if (game.DM.s[i] >= DMGOAL) finish(!i, 1);
}
export function stepDM(dt) {
  if (!game.DM || game.tEnd) return;
  for (let i = game.DM.wait.length - 1; i >= 0; i--)
    if ((game.DM.wait[i][0] -= dt) <= 0) {
      const [, p, k, n] = game.DM.wait.splice(i, 1)[0];
      spawnDM(p, k, n);
    }
  if (!game.CV && (game.DM.cv -= dt) <= 0) {
    game.DM.cv = 14;
    game.CV = mkCarrier(game.P.pos.x + 105, min(game.P.pos.z + 60, 740), game.P.yaw);
    say('新しい空母が到着');
  }
  const t = game.DM.t;
  game.DM.t = max(0, t - dt);
  if (t > 30 && game.DM.t <= 30) say('残り30秒！', 2);
  if (!game.DM.t) finish(game.DM.s[0] > game.DM.s[1], 1);
}
export function reviveDM() {
  const own = cur() === game.P;
  game.P = mkShip(cfg.ship, false, rnd(-60, 60), 560, 0);
  if (own) {
    game.lookYaw = 0;
    game.pitch = -0.05;
    game.cd = 0.4;
    game.camU = 1;
  }
  game.lastHud = '';
  view();
  if (own) say(`${flag()}が復活！`, 1.8);
}
