import {stepPartner} from './partner';
import { inside } from "../ui/inside";
import { secondaryFire } from './ship-defense';
import { $, PI, V, abs, max, min, random, rnd, sin } from '../core/util';
import { stepOps } from '../modes/operations';
import { stepRepairs } from './conditions';
import { stepSupply } from './supply';
import { checkFront, stepSupport } from '../modes/front';
import { ocean } from '../render/sea';
import { R, cam, clock, scene, sun, sunDir } from '../render/scene';
import { dome } from '../render/sky';
import { eng } from '../audio/sound';
import { Particles, fire, smoke } from '../render/particles';
import { cur, game } from './state';
import { stepKaiju } from './kaiju';
import { bombTarget, stepShots } from './shots';
import { say } from '../ui/message';
import { setMap } from './launch';
import { stepLost } from './damage';
import { stepFlags } from '../modes/flag';
import { stepDM } from '../modes/deathmatch';
import { stepFleet } from '../modes/fleet';
import { stepSubs } from './submarine';
import { sceneUnder } from '../render/underwater';
import { O, hud } from '../ui/hud';
import { stepRadio } from './radio';
import { stepBeams } from './laser';
import { stepEscort } from '../modes/escort';
import { stepTroops } from './infantry-ai';
import { stepAT, stepCarrierDrop } from './transport';
import { aimGuns, moveShip } from './ship-motion';
import { poseHeli, posePlane } from './flight';
import { enemies } from './enemies';
import { moveRobot } from './robot';
import { moveLander } from './lander';
import { pickLock } from './aim';
import { stepTorps } from './torpedo';
import { stepWings } from './carrier-ops';
import { player } from './player';
import { camera } from '../render/camera';

/* ---------- 進行 ---------- */
let slow = 0,
  frames = 0;
export function step(dt) {
  clock.value += dt;
  if (game.state === 'menu') {
    if (game.land?.robot) moveRobot(game.land, 0, 0, false, dt);
    moveShip(game.P, 0.55, 0, 24, dt);
    game.P.pos.set(0, 0, 0);
    game.P.wake.h.forEach(q => {
      q.x -= game.P.vel.x * dt;
      q.z -= game.P.vel.z * dt;
    });
    if (game.CV) {
      moveShip(game.CV, 0.55, 0, 24, dt);
      game.CV.pos.set(-190, 0, -120);
      game.CV.wake.h.forEach(q => {
        q.x -= game.CV.vel.x * dt;
        q.z -= game.CV.vel.z * dt;
      });
    }
    if (game.craft) {
      game.craft.v = 0;
      game.craft.stat.heli ? poseHeli(game.craft, 0.5, 0, 0, dt) : posePlane(game.craft, 0.5, 0, 1, dt);
      game.craft.pos.set(0, 60, 0);
      game.craft.roll = sin(clock.value) * 0.25;
    }
    if (game.land) {
      if (game.land.lander) moveLander(game.land, 0.4, 0, dt);
      if (!game.land.tank) {
        game.land.pos.x = 55;
        game.land.pos.z = -30;
      }
    }
    aimGuns(game.P, V(500 * sin(clock.value * 0.12 + 0.5), 20, -900), dt);
    if (game.kj) stepKaiju(dt);
  }
  if (game.state === 'play') {
    if (!game.tEnd) {player(dt);stepPartner(dt)}
    else {
      if (game.P.hp > 0) moveShip(game.P, 0, 0, 1, dt);
      if (game.flying && game.craft.hp <= 0) stepLost(game.craft, dt);
      else if (game.flying)
        game.craft.stat.heli
          ? poseHeli(game.craft, game.craft.yaw, 0, 0, dt)
          : posePlane(game.craft, game.craft.yaw, 0.1, 1, dt);
      if ((game.tEnd -= dt) <= 0) {
        game.tEnd = 0;
        game.state = 'over';
        $('end').hidden = false;
        $('game').hidden = true;
      }
    }
    if (!game.tEnd) stepRepairs(dt);
    if (!game.tEnd) stepSupply(dt);
    if (!game.tEnd) secondaryFire(dt);
    enemies(dt);
    stepFleet(dt);
    stepEscort(dt);
    stepSubs(dt);
    stepRadio(dt);
    stepBeams(dt);
    stepTorps(dt);
    stepKaiju(dt);
    stepFlags(dt);
    stepDM(dt);
    stepTroops(dt);
    stepCarrierDrop(dt);
    stepAT(dt);
    if (game.front && !game.tEnd) stepSupport(dt);
    if (game.front && !game.tEnd) game.strikes = game.strikes.filter(step => step(dt));
    stepWings(dt);
    stepShots(dt);
    for (let i = game.queue.length - 1; i >= 0; i--) if ((game.queue[i][0] -= dt) <= 0) game.queue.splice(i, 1)[0][1]();
    if (game.front) checkFront(dt);
    if (game.ops) stepOps(dt);
    game.base.dish.rotation.y += dt * 0.8;
    const h = game.base.hp / game.base.max;
    if (!game.ops && !game.airCount && !game.tankCount && !game.FL && !game.DM && !game.IB && !game.FT && !game.ES && h < 0.85 && random() < dt * 22 * (1 - h))
      smoke.put(
        V(game.base.pos.x + [-20, 14, 30][(random() * 3) | 0] + rnd(-3, 3), 9, game.base.pos.z - 15 + rnd(-9, 9)),
        V(0, 9, 0),
        rnd(3, 5),
        5,
        24,
        [0.06, 0.06, 0.06],
        0.6,
        -1,
      );
    if (
      !game.FL &&
      !game.DM &&
      !game.IB &&
      !game.FT &&
      !game.ES &&
      !game.clearSaid &&
      !game.foes.length &&
      !game.airs.length &&
      !game.tanks.length &&
      game.base.hp > 0
    ) {
      game.clearSaid = true;
      say('敵部隊を全滅！ 残りは敵基地だけだ', 2.6);
    }
    if (game.msgT > 0 && (game.msgT -= dt) <= 0) $('msg').classList.remove('on');
  }
  smoke.step(dt);
  fire.step(dt);
}
export const crewView: { capture?: (now: number) => void } = {};
export function frame(now) {
  requestAnimationFrame(frame);
  if (document.body.classList.contains('inOrbit')) return;
  const raw = (now - game.last) / 1000;
  game.last = now;
  const dt = min(raw, 0.05),
    run = !lostGL && (game.state === 'menu' || game.state === 'play');
  if (lostGL) return;
  if (inside(dt)) return;
  if (run && !document.hidden) step(dt);
  else if (game.state === 'over') {
    clock.value += dt;
    smoke.step(dt);
    fire.step(dt);
  }
  if (game.state !== 'pause') camera(dt, now);
  if (game.state === 'play')
    game.lock = game.tEnd ? null : game.flying && game.craft.stat.bombs ? bombTarget() : pickLock();
  const c =
    game.state === 'menu'
      ? (game.focus === 'plane'
          ? game.craft
          : game.focus === 'tank' || game.focus === 'lc'
            ? game.land
            : game.focus === 'cv'
              ? game.CV
              : game.focus === 'kaiju' && game.kj
                ? game.kj
                : game.P
        ).pos
      : cur().pos;
  sun.target.position.copy(c);
  sun.position.copy(c).addScaledVector(sunDir, 220);
  dome.position.copy(cam.position);
  ocean.position.set(cam.position.x, 0, cam.position.z);
  if (eng) {
    const hl = game.state === 'play' && game.flying && game.craft?.stat.heli,
      pr = game.state === 'play' && game.flying && game.craft?.props?.length;
    eng.e2.gain.value = hl ? 0.34 : pr ? 0.13 : 0;
    eng.q.frequency.value = hl
      ? 17 * (game.craft.spin || 1) + (game.craft.thr || 1) * 3
      : 66 + (game.craft?.thr || 1) * 24;
    eng.v.gain.value = game.state === 'play' && !game.IB ? (game.flying || game.riding ? 0.32 : 0.2) : 0;
    eng.f.frequency.value = game.flying
      ? hl
        ? 330
        : pr
          ? 160 + (game.craft?.thr || 1) * 110
          : 500 + (game.craft?.thr || 1) * 380
      : game.riding
        ? game.land.lander
          ? 420 + abs(game.land.v) * 9
          : 140 + abs(game.land.v) * 14
        : 90 + abs(cur().v) * 4;
  }
  sceneUnder();
  const space=game.ops?.mode==='space';
  if(space) ocean.visible=dome.visible=false;
  if(game.partner)crewView.capture?.(now);
  R.render(scene, cam);
  if(space) ocean.visible=dome.visible=true;
  hud();
  if(!game.partner)crewView.capture?.(now);
  // 動作が重い端末では、描画の細かさを自動で下げる
  frames++;
  slow += raw;
  if (frames >= 50) {
    if (slow / 50 > 1 / 36 && game.ratio > 0.8 && !document.hidden) {
      game.ratio = max(0.8, game.ratio * 0.82);
      if (game.ratio < 1.2 && sun.shadow.mapSize.x > 1024) {
        sun.shadow.mapSize.set(1024, 1024);
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
      }
      size();
    }
    frames = slow = 0;
  }
}
export function size() {
  game.W = innerWidth;
  game.H = innerHeight;
  const ratio = crewView.capture ? min(game.ratio, 1, 1280 / max(game.W, game.H)) : game.ratio;
  R.setPixelRatio(ratio);
  R.setSize(game.W, game.H, false);
  cam.aspect = game.W / game.H;
  cam.updateProjectionMatrix();
  game.dpr = min(devicePixelRatio, 2);
  const o = $('over');
  o.width = game.W * game.dpr;
  o.height = game.H * game.dpr;
  O.setTransform(game.dpr, 0, 0, game.dpr, 0, 0);
  game.toolsY = $('game').hidden ? game.toolsY : $('tools').getBoundingClientRect().bottom;
  Particles.hh.value = (game.H * ratio) / (2 * Math.tan((29 * PI) / 180));
}
addEventListener('resize', size);
let lostGL = false;
$('view').addEventListener('webglcontextlost', e => {
  e.preventDefault();
  lostGL = true;
  $('msg').textContent = '画面を復旧しています…';
  $('msg').classList.add('on');
});
$('view').addEventListener('webglcontextrestored', () => {
  lostGL = false;
  game.ratio = max(0.8, game.ratio * 0.75);
  sun.shadow.map = null;
  setTimeout(() => {
    setMap();
    size();
    game.last = performance.now();
    if (game.state === 'play') say('画面を復旧しました', 1.5);
    else $('msg').classList.remove('on');
  }, 50);
});
