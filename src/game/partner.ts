import { PerspectiveCamera } from 'three';
import { V, clamp, dirOf, wrap } from '../core/util';
import { BULLET, SHELL } from '../data/rules';
import { R, scene } from '../render/scene';
import { game } from './state';
import { mkShip, mkPlane, mkTank } from './spawn';
import { aimTank, fireTank, moveTank, poseTank } from './tanks';
import { moveShip, aimGuns, recoil, salvo } from './ship-motion';
import { posePlane } from './flight';
import { lead, shoot } from './shots';
import { tankSpot } from './transport';
import { say } from '../ui/message';

const tanks = ['16式機動戦闘車', '10式戦車', 'ティーガーI'],
  planes = ['零戦', 'F-15'],
  ships = ['大和', 'ビスマルク'];
export function choices() {
  if (game.front) return [...tanks, ...planes, ...ships];
  if (game.tankCount || game.IB) return tanks;
  if (game.airCount) return planes;
  return [...ships, ...planes];
}

export function removePartner() {
  const u = game.partner;
  if (!u) return;
  u.hp = 0;
  game.world.remove(u.o);
  if (u.wake) game.world.remove(u.wake.m);
  game.partner = null;
}

export function spawnPartner(name: string) {
  if (game.partner || !choices().includes(name)) return;
  const p = game.P;
  if (tanks.includes(name)) {
    const at = game.tankCount ? V(14, 6, 90) : tankSpot(game.land?.pos || game.base.pos, null, 32);
    if (!at) return;
    game.partner = mkTank(name, false, at.x, at.z, game.land?.yaw || 0);
    poseTank(game.partner);
  } else if (planes.includes(name)) {
    const at = (game.flying ? game.craft.pos : p.pos).clone().add(V(52, 0, 18));
    at.y = 100;
    game.partner = mkPlane(name, false, at, game.flying ? game.craft.yaw : p.yaw);
  } else {
    game.partner = mkShip(name, false, p.pos.x + (game.front ? -105 : 125), p.pos.z, p.yaw);
  }
  const u = game.partner;
  u.cd = 0;
  u.heading = u.yaw;
  u.elevation = 0;
  u.fireUntil = 0;
  u.keys = 0;
  u.until = 0;
  say('2P が' + name + 'で合流！');
}

export function steer(msg: unknown) {
  const u = game.partner;
  if (!u || u.hp <= 0) return;
  if (msg === 'fire') u.fireUntil = performance.now() + 400;
  else if (typeof msg === 'number' && Number.isInteger(msg) && msg >= 0 && msg <= 63) {
    u.keys = msg;
    u.until = performance.now() + 800;
  } else if (Array.isArray(msg) && msg.length === 2 && msg.every(Number.isFinite)) {
    u.heading -= clamp(msg[0], -300, 300) * 0.006;
    u.elevation = clamp(u.elevation - clamp(msg[1], -300, 300) * 0.004, -0.48, 0.65);
  }
}

export function stepPartner(dt: number) {
  const u = game.partner;
  if (!u) return;
  if (u.hp <= 0) {
    u.o.visible = false;
    if ((u.wait = (u.wait ?? 5) - dt) <= 0) {
      const name = u.name;
      removePartner();
      spawnPartner(name);
    }
    return;
  }
  const now = performance.now(),
    keys = u.until > now ? u.keys : 0;
  const thr = +!!(keys & 1) - +!!(keys & 2),
    turn = +!!(keys & 4) - +!!(keys & 8);
  const old = u.yaw;
  if (u.tank) moveTank(u, thr, turn, u.stat.speed * 1.25, dt);
  else if (u.ship) {
    moveShip(u, thr, turn, u.stat.speed, dt);
    recoil(u, dt);
  } else {
    u.heading += turn * dt * 1.45;
    u.v = 70 + thr * 40;
    const lift = +!!(keys & 16) - +!!(keys & 32);
    posePlane(u, u.heading, lift * 0.45 || u.elevation, 1.65, dt);
    if (Math.hypot(u.pos.x, u.pos.z) > 1400) u.heading = Math.atan2(u.pos.x, u.pos.z);
  }
  if (u.tank || u.ship) u.heading += wrap(u.yaw - old);
  const f = dirOf(u.heading, u.elevation);
  let score = 0.78,
    target = null;
  for (const e of [...game.tanks, ...game.foes, ...game.airs, ...game.men, game.kj, game.base]) {
    if (!e || e.hp <= 0 || !e.pos) continue;
    const v = e.pos.clone().sub(u.pos),
      d = v.length();
    const s = v.normalize().dot(f) - d * 0.000055;
    if (s > score) {
      score = s;
      target = e;
    }
  }
  const at = target?.vel
    ? lead(u.pos, target, u.ship || u.tank ? SHELL : BULLET)
    : target?.pos.clone() || u.pos.clone().addScaledVector(f, 480);
  if (target?.troop) at.y = target.pos.y + 1.6;
  u.mark = target ? at : null;
  const ok = u.tank ? aimTank(u, at, dt) : true;
  if (u.ship) aimGuns(u, at, dt);
  u.cd -= dt;
  if (u.fireUntil < now || u.cd > 0 || !ok) return;
  if (u.ship) {
    if (salvo(u, at, true, 7, 0.0035)) u.cd = 3;
  } else if (u.tank) {
    fireTank(u, at, true, u.stat.damage, 0.002);
    u.cd = u.stat.load;
  } else {
    shoot(u.pos.clone().addScaledVector(f, 6), at, true, 6, false, 0.003, u);
    u.cd = 0.09;
  }
}

const camera = new PerspectiveCamera(55, 1, 0.5, 9000);
export function partnerView(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const u = game.partner;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const back = u.ship ? u.L * 0.93 : u.tank ? 13 : 32;
  camera.position.copy(u.pos).addScaledVector(dirOf(u.heading), -back);
  camera.position.y += u.ship ? back * 0.34 : u.tank ? 5 : 9;
  camera.lookAt(u.pos.clone().addScaledVector(dirOf(u.heading, u.elevation), back * 1.8));
  R.render(scene, camera);
  ctx.drawImage(R.domElement, 0, 0, w, h);
  const p = u.mark?.clone().project(camera);
  ctx.strokeStyle = p ? '#ffcb53' : 'white';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p ? ((p.x + 1) * w) / 2 : w / 2, p ? ((1 - p.y) * h) / 2 : h / 2, 13, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.font = 'bold 16px sans-serif';
  ctx.fillStyle = '#04223ddd';
  ctx.fillRect(5, 5, 230, 31);
  ctx.fillStyle = 'white';
  ctx.fillText(
    u.hp <= 0 ? '復帰まで ' + Math.ceil(u.wait || 5) + '秒' : u.name + '　HP ' + Math.ceil(u.hp),
    12,
    26,
  );
}
