import { applyWeather } from './conditions';
import { $, V, abs, atan2, clamp, dirOf, hypot, lerp, max, wrap } from '../core/util';
import { PLANES, heavy } from '../data/planes';
import { TANKS } from '../data/vehicles';
import { K } from '../data/rules';
import { ROBO, cfg, pw, tkN } from '../data/config';
import { GUNS } from '../data/custom';
import { rocket, vehShot } from './weapons';
import { boom, horn } from '../audio/sound';
import { fire, tv } from '../render/particles';
import { cur, game, key } from './state';
import { dropBomb, shoot } from './shots';
import { say } from '../ui/message';
import { mkLander, mkPlane, mkRobot, mkTank } from './spawn';
import { stepLost } from './damage';
import { reviveDM } from '../modes/deathmatch';
import { fleetTake } from '../modes/fleet';
import { depthCharge, driveSub, subTorps } from './submarine';
import { laser, lzPts } from './laser';
import { escGo, escTake } from '../modes/escort';
import { driveMan, paradrop, takeover } from './infantry-ai';
import { cargo, rmTank } from './transport';
import { aimGuns, moveShip, recoil, salvo } from './ship-motion';
import { flyHeli, posePlane, startDive, stepDive } from './flight';
import { missiles } from './enemies';
import { aimTank, moveTank, poseTank } from './tanks';
import { driveRobot, moveRobot } from './robot';
import { moveLander, reboard, tryLanding } from './lander';
import { aimPoint, guard } from './aim';
import { dropTorp } from './torpedo';
import { leaveSquad } from './command';
import { shipGuard } from './ship-defense';
import { deckRun, grow, launchWing, stepCarrier } from './carrier-ops';

export function player(dt) {
  if (!game.IB && cur().troop && game.land.hp<=0) return leaveSquad();
  if (game.IB || cur().troop) {
    if(!game.IB){
      moveShip(game.P,0,0,1,dt);
      stepCarrier(dt,false);
    }
    if (game.land.hp <= 0) {
      if ((game.IB.sw -= dt) <= 0) takeover();
      return;
    }
    game.cd -= dt * pw('rate');
    game.fireReq -= dt;
    game.launchCd -= dt * pw('rate');
    game.launchReq -= dt;
    return driveMan(dt, key.left - key.right, key.up - key.down, key.fire || game.fireReq > 0);
  }
  if (game.FT && game.P.hp <= 0) {
    if ((game.FT.sw -= dt) <= 0 || cur() !== game.P) fleetTake();
    if (cur() === game.P && game.P.hp <= 0) {
      stepCarrier(dt, false);
      return;
    }
  }
  if (game.ES && game.P.hp <= 0) {
    if ((game.ES.sw -= dt) <= 0 || cur() !== game.P) escTake();
    if (cur() === game.P && game.P.hp <= 0) {
      stepCarrier(dt, false);
      return;
    }
  }
  if ((game.FT || game.ES) && cur() !== game.P && !(game.flying && game.craft.stat.drone)) shipGuard(dt);
  if (game.DM && game.P.hp <= 0) {
    if ((game.DM.dead -= dt) <= 0) reviveDM();
    else if (cur() === game.P) {
      stepCarrier(dt, false);
      return;
    }
  }
  {
    const m = cur();
    if (m !== game.P && m.hp <= 0) {
      if (!game.front) moveShip(game.P, 0, 0, 1, dt);
      if (m !== game.CV) stepCarrier(dt, false);
      stepLost(m, dt);
      return;
    }
  }
  if (!game.tankCount) stepCarrier(dt, !game.flying && !game.riding);
  const turn = key.left - key.right,
    thr = key.up - key.down;
  game.cd -= dt * pw('rate');
  game.fireReq -= dt;
  game.launchCd -= dt * pw('rate');
  game.launchReq -= dt;
  game.cargoCd -= dt;
  game.cargoReq -= dt;
  if (
    game.flying &&
    game.craft.stat.tr &&
    (key.cargo || game.cargoReq > 0) &&
    game.cargoCd <= 0 &&
    game.craft.deck === undefined
  ) {
    game.cargoReq = 0;
    game.cargoCd = cargo();
  }
  if (game.planeWait > 0 && (game.planeWait -= dt) <= 0) {
    game.craft?.o && game.world.remove(game.craft.o);
    game.craft = null;
    say('航空機の準備が完了');
  }
  if (game.landWait > 0 && (game.landWait -= dt) <= 0) say('上陸部隊の準備が完了');
  if (!game.riding && game.land) {
    game.land.robot
      ? moveRobot(game.land, 0, 0, false, dt)
      : game.land.lander
        ? moveLander(game.land, 0, 0, dt)
        : moveTank(game.land, 0, 0, 1, dt);
  }
  const ord = game.flying && game.craft.stat.ord;
  if (ord && !game.craft.on && game.craft.deck === undefined &&
      (key.cargo || game.cargoReq > 0) && game.cargoCd <= 0) {
    game.cargoReq = 0;
    game.cargoCd = ord.load;
    for (let i = 0; i < ord.n; i++) game.queue.push([i * 0.11, () => dropBomb(i, ord.n)]);
  }
  const want = key.fire || game.fireReq > 0;
  if (game.flying && game.craft.stat.heli) {
    if (!game.front) moveShip(game.P, 0, 0, 1, dt);
    flyHeli(dt, turn, thr, want);
  } else if (game.flying && deckRun(game.craft, dt)) {
    if (!game.front) moveShip(game.P, 0, 0, 1, dt);
  } else if (game.flying) {
    grow(game.craft, dt);
    game.craft.air = (game.craft.air || 0) + dt;
    const hb =
      game.front || heavy(game.craft.stat) || game.craft.hp >= game.craft.max || game.craft.air <= 5 || game.craft.pos.y >= 55
        ? null
        : [game.P.runs && game.P, game.CV].find(
            b => b && b.hp > 0 && hypot(game.craft.pos.x - b.pos.x, game.craft.pos.z - b.pos.z) < 45,
          );
    if (hb) {
      game.craft.dive = null;
      game.craft.hb = hb;
      game.craft.rn = game.runN++;
      game.craft.hp = game.craft.max;
      game.craft.deck = -0.8;
      game.craft.air = 0;
      game.craft.snd = 0;
      game.lookYaw = game.craft.yaw = hb.yaw;
      game.pitch = 0.1;
      say('着艦して修理完了。もう一度発艦！', 2);
    } else if (
      !game.front && (game.CV || game.P.runs) &&
      !heavy(game.craft.stat) &&
      game.craft.hp < game.craft.max * 0.5 &&
      !game.craft.tip
    ) {
      game.craft.tip = 1;
      say((game.P.runs ? '自分の戦艦か' : '') + '空母の上を低く飛ぶと、着艦して修理できる', 2.6);
    }
    if (game.craft.stat.drone && !game.front) shipGuard(dt);
    if (game.craft.stat.torp && (key.launch || game.launchReq > 0) && game.launchCd <= 0) {
      game.launchReq = 0;
      game.launchCd = dropTorp();
    }
    if (game.craft.stat.ord) {
      if ((key.launch || game.launchReq > 0) && game.launchCd <= 0) {
        game.launchReq = 0;
        game.launchCd = 2.6;
        missiles(game.craft, game.craft.stat.rk, 3, -0.6, game.craft.stat.rocket);
      }
    }
    if (
      game.craft.stat.dive &&
      !game.craft.dive &&
      (key.launch || game.launchReq > 0) &&
      game.launchCd <= 0 &&
      game.cd <= 0
    ) {
      game.launchReq = 0;
      game.launchCd = startDive();
    }
    if (game.craft.dive) {
      stepDive(game.craft, dt, want);
    } else {
      game.lookYaw += turn * dt * 1.25;
      game.craft.thr = lerp(game.craft.thr, thr > 0 ? 1.6 : thr < 0 ? 0.6 : 1, dt * 3);
      game.craft.v =
        game.craft.stat.speed * pw('spd') * K * (thr > 0 ? 1.25 : thr < 0 ? 0.62 : 0.92) * 0.12 + game.craft.v * 0.88;
      posePlane(game.craft, game.lookYaw, game.pitch, game.craft.stat.turn || 1.5, dt);
    }
    guard(dt);
    if (abs(game.craft.pos.x) > 1250 || abs(game.craft.pos.z) > 1250) {
      game.craft.pos.x = clamp(game.craft.pos.x, -1250, 1250);
      game.craft.pos.z = clamp(game.craft.pos.z, -1250, 1250);
      if (game.msgT <= 0) say('作戦海域の端です。引き返そう');
    }
    if (!game.front) moveShip(game.P, 0, 0, 1, dt);
    if (game.craft.stat.tr) {
      if (want && game.cd <= 0) {
        game.fireReq = 0;
        game.cd = paradrop();
      }
    } else if (game.craft.stat.bombs) {
      if (want && game.cd <= 0 && !game.craft.dive) {
        const n = game.craft.stat.bombs;
        game.cd = game.craft.stat.load;
        game.fireReq = 0;
        for (let i = 0; i < n; i++) game.queue.push([i * 0.1, () => dropBomb(i, n)]);
      }
    } else if (game.craft.stat.laser) {
      const at = aimPoint(),
        f = dirOf(game.craft.yaw, game.craft.pitch),
        p = game.craft.pos.clone().addScaledVector(f, 7);
      if (tv.copy(at).sub(p).normalize().dot(f) < 0.9) at.copy(p).addScaledVector(f, 600);
      laser(game.craft, want, dt, game.craft.stat.laser, at, [p]);
    } else if (want && game.cd <= 0) {
      game.cd = 0.12;
      game.fireReq = 0;
      const at = aimPoint(),
        f = dirOf(game.craft.yaw, game.craft.pitch),
        p = game.craft.pos.clone().addScaledVector(f, 6);
      if (tv.copy(at).sub(p).normalize().dot(f) < 0.93) at.copy(p).addScaledVector(f, 500);
      shoot(p, at, true, game.craft.stat.damage * 0.63, false, 0.003);
      fire.put(p, f.multiplyScalar(game.craft.v), 0.07, 2, 3, [5, 3, 1], 1);
      boom(p, 0.5, 'mg');
    }
  } else if (game.riding) {
    if (!game.front) moveShip(game.P, 0, 0, 1, dt);
    const l = game.land,
      y = l.yaw;
    if (l.robot) {
      moveRobot(l, thr, turn, key.rise, dt);
      game.lookYaw += wrap(l.yaw - y);
      driveRobot(l, want, dt);
    } else if (l.lander) {
      moveLander(l, thr, turn, dt);
      game.lookYaw += wrap(l.yaw - y);
      if (want && game.cd <= 0) {
        game.cd = 0.14;
        game.fireReq = 0;
        const p = l.o.localToWorld(l.big ? V((l.sd = -(l.sd || 1)) * 5.2, 7.3, -10.8) : V(-3.1, 4.2, -5.6));
        shoot(p, aimPoint(), true, l.big ? 10 : 5, false, 0.006, l);
        fire.put(p, V(), 0.06, 1.2, 2, [5, 3, 1], 1);
        boom(p, 0.45, 'mg');
      }
      if (l.lc.mis && (key.launch || game.launchReq > 0) && game.launchCd <= 0) {
        game.launchReq = 0;
        game.launchCd = 5;
        const at = aimPoint(),
          tg = game.lock;
        l.vls = [
          [-4.5, 6, -11.5],
          [4.5, 6, -11.5],
          [-5.5, 6, -11],
          [5.5, 6, -11],
        ];
        for (let i = 0; i < l.lc.mis; i++)
          game.queue.push([
            i * 0.14,
            () => {
              if (l.hp > 0) rocket(l, tg, at.clone(), l.lc.misd, i);
            },
          ]);
      }
      tryLanding();
    } else {
      moveTank(l, thr, turn, l.stat.speed * 1.25 * pw('spd'), dt);
      game.lookYaw += wrap(l.yaw - y);
      const at = aimPoint(),
        ok = aimTank(l, at, dt);
      if (l.mg) {
        l.mgCd = max(0, (l.mgCd || 0) - dt);
        const trigger = key.cargo || game.cargoReq > 0;
        game.cargoReq = 0;
        if (trigger && ok && !l.mgCd) {
          l.mgCd = 0.09;
          const p = l.tur.localToWorld(l.mg.clone());
          shoot(p, at, true, 2, false, 0.005, l);
          fire.put(p, V(), 0.06, 0.8, 1.4, [5, 3, 1], 1);
          boom(p, 0.3, 'mg');
        }
      }
      if (l.stat.laser) laser(l, want && ok, dt, l.stat.laser, at, [l.gun.localToWorld(V(0, 0, -l.gl))]);
      else if (want && game.cd <= 0 && ok) {
        game.cd = l.stat.load;
        game.fireReq = 0;
        vehShot(l, at, true, l.stat.damage, 0.002);
        if (!l.stat.wp) game.shake = max(game.shake, 0.35);
      }
      if (l.stat.mis && (key.launch || game.launchReq > 0) && game.launchCd <= 0) {
        game.launchReq = 0;
        game.launchCd = l.stat.mis > 1 ? 4 : 3;
        const tg = game.lock;
        for (let i = 0; i < l.stat.mis; i++)
          game.queue.push([
            i * 0.3,
            () => {
              if (l.hp > 0) rocket(l, tg, at.clone(), l.stat.misd, i);
            },
          ]);
      }
    }
  } else if (game.onCV) {
    if (!game.front) moveShip(game.P, 0, 0, 1, dt);
    const y = game.CV.yaw;
    moveShip(game.CV, thr, turn, game.CV.stat.speed * K * pw('spd'), dt);
    game.lookYaw += wrap(game.CV.yaw - y);
    if (game.CV.turrets) {
      const at = aimPoint();
      aimGuns(game.CV, at, dt);
      if (want && game.cd <= 0 && salvo(game.CV, at, true, 7, 0.0035)) {
        game.cd = 1.6;
        game.fireReq = 0;
        game.shake = max(game.shake, 0.45);
      }
      if ((key.launch || game.launchReq > 0) && game.launchCd <= 0) {
        game.launchReq = 0;
        game.launchCd = launchWing() ? 1.8 : 1;
      }
    } else if (want && game.cd <= 0) {
      game.fireReq = 0;
      game.cd = launchWing() ? 1.8 : 1;
    }
  } else {
    const y = game.P.yaw,
      bg = GUNS[game.P.stat.gun];
    if (
      !game.P.sub &&
      !game.P.runs &&
      (key.cargo || game.cargoReq > 0) &&
      game.cargoCd <= 0 &&
      game.foes.some(e => e.sub)
    ) {
      game.cargoReq = 0;
      game.cargoCd = 4.5;
      let e = null,
        d = 180;
      for (const a of game.foes)
        if (a.sub) {
          const q = a.pos.distanceTo(game.P.pos);
          if (q < d) {
            d = q;
            e = a;
          }
        }
      depthCharge(game.P, e, 46, 4);
      say(e ? '爆雷を投下！' : '爆雷を投下。潜水艦に近づくと当たりやすい', 1.5);
    }
    if (game.P.runs && (key.cargo || game.cargoReq > 0) && game.cargoCd <= 0) {
      game.cargoReq = 0;
      if (game.P.sub && (game.P.depth > 0.6 || game.P.lv)) return say('浮上してから発艦しよう！');
      game.cargoCd = launchWing(game.P) ? 1.8 : 1;
    }
    if (game.P.catapult && (key.launch || game.launchReq > 0) && game.launchCd <= 0) {
      game.launchReq = 0;
      game.launchCd = launchWing(game.P) ? 2 : 1;
    } else if (!game.P.sub && game.P.stat.tor && (key.launch || game.launchReq > 0) && game.launchCd <= 0) {
      game.launchReq = 0;
      game.launchCd = 6.5;
      const t = game.lock && game.lock.ship ? game.lock : null;
      subTorps(
        game.P,
        game.P.stat.tor,
        30,
        t ? atan2(-(t.pos.x - game.P.pos.x), -(t.pos.z - game.P.pos.z)) : game.lookYaw,
        t,
        1,
      );
      say('魚雷を発射！', 1.2);
    } else if (!game.P.sub && game.P.stat.mis && (key.launch || game.launchReq > 0) && game.launchCd <= 0) {
      game.launchReq = 0;
      game.launchCd = 2.6;
      missiles(game.P, game.P.stat.mis, 0.95, 2.8, game.P.stat.misd || (game.P.runs ? 20 : 30));
    }
    moveShip(game.P, thr, turn, game.P.stat.speed * K * pw('spd'), dt);
    game.lookYaw += wrap(game.P.yaw - y);
    const at = aimPoint();
    aimGuns(game.P, at, dt);
    if (game.P.sub) driveSub(game.P, want);
    else if (game.P.stat.liner) {
      if (want && game.cd <= 0) {
        game.cd = 4;
        game.fireReq = 0;
        horn(game.P.pos);
      }
    } else if (bg?.laser) laser(game.P, want, dt, bg.dps, at, lzPts(game.P));
    else if (
      want &&
      game.cd <= 0 &&
      salvo(game.P, at, true, game.P.stat.sd || (bg ? bg.dmg || 60 / (game.P.turrets.length * 3) : 7), 0.0035)
    ) {
      game.cd = game.ops?.mode === 'duel' ? 4 : bg ? bg.cd : 1.5;
      game.fireReq = 0;
      game.shake = max(game.shake, bg?.dmg ? 0.12 : 0.45);
    }
  }
  recoil(game.P, dt);
}
export const flag = () =>
  game.P?.stat.fl
    ? game.P.stat.fl
    : game.P?.sub
      ? '潜水艦'
      : game.P?.stat.boat
        ? 'ボート'
        : game.P?.stat.modern && !game.P.runs
          ? { burke: '駆逐艦', zumwalt: '駆逐艦', kirov: '巡洋艦' }[game.P.stat.modern] || '護衛艦'
          : '戦艦';
// 乗り換え: ship=戦艦、cv=空母、air=航空機、land=上陸部隊
export const mode = () =>
  game.flying ? 'air' : game.riding ? 'land' : game.onCV ? 'cv' : game.ES && game.P === game.ES.tt ? 'land' : 'ship';
export function go(m) {
  if (game.state==='play' && !game.tEnd && !game.IB && cur().troop) {
    leaveSquad();
    if(m==='ship') return;
  }
  const returning = m === 'land' && game.land?.landingBoat && game.land.hp > 0;
  if (
    (game.FT && (m === 'land' || (m === 'ship' && game.P.hp <= 0))) ||
    (game.ops && (m==='land' && !game.ops.bases && game.ops.mode!=='lab' || m==='air' && game.ops.bases && !game.P.runs && !game.ops.airfield)) ||
    game.IB || game.airCount || game.tankCount ||
    game.state !== 'play' ||
    game.tEnd ||
    (m === mode() && !returning) ||
    cur().hp <= 0
  )
    return;
  if (m === 'air' && !game.CV && !game.P.runs && !game.ops?.airfield) return;
  if (m === 'air' && game.P.sub && game.P.runs && (game.P.depth > 0.6 || game.P.lv)) return say('浮上してから発艦しよう！');
  if (game.ES && !(m === 'air' && game.planeWait > 0) && !(m === 'cv' && !game.CV) && escGo(m)) return;
  if (m === 'air' && game.planeWait > 0) return say(`航空機は修理中。あと${Math.ceil(game.planeWait)}秒`);
  if (m === 'land' && !game.land && game.landWait > 0 && !game.atanks.some(t => t.st === 'go'))
    return say(`上陸部隊は準備中。あと${Math.ceil(game.landWait)}秒`);
  if (m === 'cv' && !game.CV) return say('空母は沈没しました');
  const hb = game.P.runs && !game.onCV ? game.P : game.CV || game.ops?.airfield?.strip;
  if (game.craft) game.craft.o.visible = false;
  game.flying = game.riding = game.onCV = false;
  game.pitch = -0.05;
  game.cd = 0.3;
  game.lookYaw = game.P.yaw;
  if (m === 'air') {
    const hp = game.craft?.hp,
      big = heavy(PLANES[cfg.plane]);
    if (game.craft) game.world.remove(game.craft.o);
    game.craft = mkPlane(
      cfg.plane,
      false,
      V(game.P.pos.x, big ? 70 : 26, game.P.pos.z).addScaledVector(dirOf(game.lookYaw), 20),
      game.lookYaw,
    );
    if (hp) game.craft.hp = hp;
    game.flying = true;
    game.pitch = big ? 0 : 0.12;
    if (PLANES[cfg.plane].heli) {
      game.craft.v = 0;
      game.craft.auto = 0;
      game.craft.spin = 0.35;
      game.pitch = -0.12;
      game.launchCd = 0;
      if (game.CV) {
        const [x, z0, z1] = game.CV.stat.lane;
        game.craft.yaw = game.lookYaw = game.CV.yaw;
        game.craft.pos.copy(game.CV.o.localToWorld(V(x * game.CV.stat.W, game.CV.H, lerp(z0, z1, 0.4) * game.CV.L)));
        game.craft.pos.y += game.craft.stat.gear * 0.68;
        game.craft.on = game.craft.deck2 = true;
        game.craft.auto = 3.4;
        game.craft.o.scale.setScalar(0.68);
      }
      say(game.craft.stat.tr ? '「戦車」でつり下げ、「歩兵」で降ろす' : '「上昇」「下降」で高さを変える', 2.8);
      view();
      return;
    }
    if (hb && !big) {
      game.craft.deck = 0;
      game.craft.hb = hb;
      game.craft.rn = game.runN++;
      game.craft.yaw = game.lookYaw = hb.yaw;
      game.pitch = 0.02;
    }
    say(hb && !big ? (hb === game.P ? '船の滑走路から発艦！' : hb === game.CV ? '空母から発艦！' : '島の滑走路から離陸！') : '航空機で発進！');
    if (game.craft.stat.drone) say('無人機の遠隔操作を開始！ 船は自動で戦う', 2.6);
  } else if (m === 'cv') {
    game.onCV = true;
    game.lookYaw = game.CV.yaw;
    say(game.CV.turrets ? '「攻撃」で主砲、「発艦」で艦載機' : '「発艦」で艦載機を出そう', 2.4);
  } else if (m === 'land') {
    if (returning) reboard(game.land);
    const q = game.ops?.bases ? null : game.atanks.filter(t => t.st === 'go').sort((a, b) => b.hp - a.hp)[0];
    if (game.P.stat.kind !== 'hangar' && q && !game.land?.tank && !game.land?.robot && cfg.tank !== ROBO) {
      if (game.land) {
        game.world.remove(game.land.o);
        if (game.land.wake) game.world.remove(game.land.wake.m);
      }
      rmTank(q);
      q.ally = false;
      q.cd = 0;
      game.land = q;
      game.landWait = 0;
    }
    const rb = cfg.tank === ROBO || game.P.stat.kind === 'hangar';
    const am = !rb && !game.land && TANKS[cfg.tank].amph;
    if (am) {
      game.land = mkTank(
        tkN(),
        false,
        game.P.pos.x - dirOf(game.P.yaw).z * 18,
        game.P.pos.z + dirOf(game.P.yaw).x * 18,
        game.P.yaw,
      );
      poseTank(game.land);
    } else if (!game.land)
      game.land = (rb ? mkRobot : mkLander)(
        game.P.pos.x - dirOf(game.P.yaw).z * 18,
        game.P.pos.z + dirOf(game.P.yaw).x * 18,
        game.P.yaw,
      );
    if (game.P.stat.kind === 'hangar') game.P.cargo.visible = false;
    game.riding = true;
    game.lookYaw = game.land.yaw;
    say(
      am
        ? '海の上も走れる。そのまま敵基地の島へ向かおう'
        : game.land.robot
          ? '近くの敵は拳で攻撃する'
          : game.land.lander
            ? game.ops?.bases ? '上陸船で行きたい島の浜へ向かおう' : '緑の印の砂浜に上陸しよう'
            : q && game.land === q
              ? '送り込んだ戦車に乗った！'
              : `${game.land.name}に戻った`,
      2.4,
    );
  } else say(`${flag()}に戻った`);
  view();
}
export const swap = () =>
  go(game.FT && game.flying ? 'ship' : { ship: game.CV ? 'cv' : 'air', cv: 'air', air: 'land', land: 'ship' }[mode()]);
export function view() {
  applyWeather();
  if (game.first && game.flying && game.craft?.stat.drone) $('view').style.filter += ' grayscale(1) contrast(1.2) brightness(1.08)';
  if (game.P) game.P.o.visible = !game.tankCount || game.front;
  if (game.craft) game.craft.o.visible = game.flying && !game.first;
  if (game.ops?.bases && cfg.tank !== ROBO && game.P.stat.kind !== 'hangar') {
    document.querySelector('#modes [data-m=land]').textContent = game.land?.landingBoat ? '上陸船に戻る' : '上陸';
    game.toolsY = $('tools').getBoundingClientRect().bottom;
  }
  document
    .querySelectorAll<HTMLElement>('#modes button')
    .forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === mode() && !(game.riding && game.land?.landingBoat))));
}
