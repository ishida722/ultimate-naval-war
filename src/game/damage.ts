import { $, V, exp, max, min, random, rnd, toward } from '../core/util';
import { award, opsResult } from '../modes/operations';
import { damagePart } from './conditions';
import { shipName } from '../data/specs';
import { pw } from '../data/config';
import { sea } from '../render/sea';
import { ground, landH } from '../world/base';
import { blast, fire, smoke, splash, tv } from '../render/particles';
import { cur, game } from './state';
import { roar } from './kaiju';
import { say } from '../ui/message';
import { scoreDM } from '../modes/deathmatch';
import { scoreFT } from '../modes/fleet';
import { radioDead, radioLow } from './radio';
import { iceHit } from '../modes/escort';
import { dropMan } from './infantry';
import { rmTank } from './transport';
import { flag, view } from './player';

export function hurt(e, d, ally?) {
  if (e.ice) return iceHit(e, d);
  if (e.hp <= 0) return;
  if ((e.foe || e.base) && !ally) d *= pw('atk');
  e.hp -= d;
  damagePart(e,e.hp+d);
  e.hit = 0.18;
  if (e.hp > 0) {
    if (!e.foe && !e.base && !e.kaiju && !e.rl && e.hp < e.max * 0.38) {
      e.rl = 1;
      radioLow(e);
    }
    return;
  }
  e.hp = 0;
  if(game.ops) award(e);
  radioDead(e, ally);
  if (e.troop) {
    dropMan(e);
    if (game.IB) {
      if (e.foe && !ally) game.IB.me++;
      if (e === game.land) {
        game.IB.lost++;
        game.IB.sw = 1.5;
        game.shake = 0.4;
        if (game.troops.length && !game.tEnd) say('やられた…', 1.4);
      }
    }
    if (e.foe && !ally && !game.tEnd && (game.IB || game.msgT <= 0)) say('敵の歩兵を倒した！', 1);
    return;
  }
  if (!e.kaiju && !e.base) {
    scoreDM(e, ally);
    scoreFT(e, ally);
  }
  if (e.kaiju) {
    roar(0.5);
    blast(V(e.pos.x, 34, e.pos.z), 2.6);
    for (const a of [game.P, game.CV, game.craft, game.land]) if (a && a.hp > 0) a.hp = a.max;
    return say('怪獣を撃退！ 味方の耐久力が全回復', 3.2);
  }
  if (e.base) {
    blast(e.pos, 3);
    for (let i = 0; i < 9; i++)
      game.queue.push([i * 0.32, () => blast(V(e.pos.x + rnd(-38, 38), 9, e.pos.z + rnd(-36, 40)), rnd(1.2, 2.4))]);
    finish(true);
  } else if (e.tank && e.foe) {
    game.tanks.splice(game.tanks.indexOf(e), 1);
    blast(e.pos, 1.1);
    e.t = 0;
    e.tur.rotation.z = 0.3;
    e.tur.position.y += 0.35;
    e.gun.rotation.x = -0.25;
    game.burnt.push(e);
    if (!game.front && game.tankCount && !game.tanks.length) return finish(true);
    say('敵戦車を撃破！');
  } else if (e.pal) {
    game.pals.splice(game.pals.indexOf(e), 1);
    e.t = 0;
    game.wrecks.push(e);
    blast(e.pos, e.ship ? 1.8 : 1);
    if (game.ES && e === game.ES.tt) finish(false);
    else if (game.msgT <= 0) say(e.ship ? '味方の船が沈没…' : '味方の飛行機が撃墜された…');
  } else if (e.ally) {
    rmTank(e);
    if (game.craft?.sling === e) game.craft.sling = null;
    blast(e.pos, 1.1);
    if (e.st === 'go') {
      e.t = 0;
      e.tur.rotation.z = 0.3;
      e.gun.rotation.x = -0.25;
      game.burnt.push(e);
    } else {
      e.t = 0;
      e.vel.set(0, -2, 0);
      game.wrecks.push(e);
    }
    say('味方の戦車が撃破された…');
  } else if (e === game.land) {
    blast(e.pos, 1.2);
    if (game.tankCount) return finish(false);
    e.lost = 2.2;
    say(e.robot ? `${e.name}が大破…` : e.lander ? 'ホバークラフトが沈没…' : `${e.name}が撃破された…`, 2);
    if (!game.riding) lose(e);
  } else if (e === game.CV) {
    blast(e.pos, 2);
    e.t = 0;
    game.wrecks.push(e);
    if (game.onCV) {
      e.lost = 2.6;
      say('空母が沈没…', 2.4);
    } else {
      game.CV = null;
      say('空母が沈没…');
    }
  } else if (e.foe) {
    (e.ship ? game.foes : game.airs).splice((e.ship ? game.foes : game.airs).indexOf(e), 1);
    e.t = 0;
    game.wrecks.push(e);
    blast(e.pos, e.ship ? 1.8 : 1);
    if (game.airCount && !game.airs.length) return finish(true);
    if (!game.tEnd && (!ally || game.msgT <= 0))
      say((ally ? '味方が' : '') + (e.ship ? '敵艦を撃沈！' : '敵機を撃墜！'));
  } else if (e === game.craft) {
    blast(e.pos, 1.2);
    e.lost = 3;
    if (game.airCount || game.front) return finish(false);
    e.deck = undefined;
    say(e.stat.drone ? '無人機との通信が途切れた！' : '撃墜された！', 2.4);
  } else {
    blast(e.pos, 2);
    e.t = 0;
    game.wrecks.push(e);
    if (game.DM) {
      game.DM.dead = 5;
      if (!game.tEnd) say(`${flag()}が沈没…`, 2.4);
    } else if (game.FT) {
      game.FT.sw = 2.4;
      if (!game.tEnd && cur() === game.P)
        say(`${e.pal === false ? e.name : shipName()}が沈没… 味方の船に交代します`, 2.4);
    } else if (game.ES && e !== game.ES.tt) {
      game.ES.sw = 2.4;
      if (!game.tEnd && cur() === game.P) say(`${e.name}が沈没… 味方の船に交代します`, 2.4);
    } else finish(false);
  }
}
function lose(e) {
  if (e === game.craft) {
    e.o.visible = false;
    game.flying = false;
    game.planeWait = e.stat.drone ? 4 : 10;
  } else if (e === game.land) {
    game.world.remove(e.o);
    if (e.wake) game.world.remove(e.wake.m);
    game.land = null;
    game.riding = false;
    game.landWait = 10;
  } else {
    game.CV = null;
    game.onCV = false;
  }
  if (cur() === game.P) {
    game.lookYaw = game.P.yaw;
    game.pitch = -0.05;
    game.cd = 0.3;
    view();
    if (!game.tEnd) say(`${flag()}に戻ります`);
  }
}
export function stepLost(e, dt) {
  e.lost -= dt;
  const p = e.pos;
  if (e === game.craft) {
    e.vel.y -= 20 * dt;
    e.vel.multiplyScalar(exp(-dt * 0.25));
    p.addScaledVector(e.vel, dt);
    e.spinV = min(6, (e.spinV || 0.5) + dt * 3);
    if (e.stat.heli) e.o.rotation.y += e.spinV * dt;
    else {
      e.o.rotation.z += e.spinV * dt;
      e.o.rotation.x = toward(e.o.rotation.x, -0.7, dt * 0.5);
    }
    e.o.position.copy(p);
    smoke.put(p, V(0, 2, 0), 1.8, 2, 7, [0.06, 0.06, 0.06], 0.7);
    fire.put(p, V(), 0.4, 2.5, 1.5, [4, 1.6, 0.4], 0.9);
    const g = max(ground(p.x, p.z), landH(p.x, p.z)),
      w = sea(p.x, p.z);
    if (p.y < max(g, w) + 1 && !e.crash) {
      e.crash = 1;
      e.lost = min(e.lost, 1.1);
      g > w ? blast(p, 1.6) : splash(p, 2);
      e.o.visible = false;
      e.vel.set(0, 0, 0);
    }
    if (e.crash) p.y = max(g, w) + 1;
  } else if (e === game.land) {
    const q = V(p.x + rnd(-2, 2), (e.y || p.y) + 2, p.z + rnd(-2, 2));
    if (random() < dt * 22) {
      smoke.put(q, tv.set(0, 8, 0), 2.4, 3, 11, [0.05, 0.05, 0.05], 0.7, -1);
      fire.put(q, tv.set(0, 6, 0), 0.7, 3, 5, [4, 1.6, 0.4], 0.8);
    }
    if (e.lander) e.o.position.y -= dt * 1.3;
  }
  if (e.lost <= 0 && !game.airCount && !game.front) lose(e);
}
export function finish(win, pt?) {
  if (game.tEnd || game.state !== 'play') return;
  game.tEnd = win ? 3.4 : 3;
  if (game.ops) return opsResult(win);
  if (game.airCount) {
    say(win ? '敵機を全部落とした！' : '撃墜された！', 3);
    $('endT').textContent = win ? '勝利' : '敗北';
    $('endS').textContent = `${game.craft.name}で敵機を${game.airCount - game.airs.length}機落としました。`;
    return;
  }
  if (game.front) {
    say(win ? (game.airs.length ? '空襲をしのいだ！' : '敵部隊をすべて倒した！') : '作戦失敗…', 3);
    $("endT").textContent = win ? "勝利" : "敗北";
    $('endS').textContent = `味方の戦果　戦車${5-game.tanks.length}台　歩兵${10-game.men.length}人　航空機${5-game.airs.length}機` +
      (cur() === game.P ? `　戦艦${1-game.foes.length}隻` : '');
    return;
  }
  if (game.tankCount) {
    say(win ? '敵の戦車を全部倒した！' : '自分の車両が大破した…', 3);
    $('endT').textContent = win ? '勝利' : '敗北';
    $('endS').textContent = `${game.land.name}で敵の戦車を${game.tankCount - game.tanks.length}台倒しました。`;
    return;
  }
  const fl = game.FL && pt,
    g = game.DM || game.FT || (fl && game.FL),
    draw = (game.DM || game.FT) && g.s[0] === g.s[1],
    sc = game.FT ? `残りは味方${game.FT.s[0]}隻、敵${game.FT.s[1]}隻で、` : g ? `${g.s[0]}対${g.s[1]}で` : '';
  if (game.ES) $('radio').classList.remove('on');
  say(
    game.ES
      ? win
        ? 'タイタニックが目的地に到着！'
        : 'タイタニックが沈没…'
      : game.IB
        ? win
          ? '敵の歩兵を全員倒した！'
          : '味方の歩兵が全滅…'
        : draw
          ? '引き分け！'
          : game.FT
            ? win
              ? '艦隊決戦に勝利！'
              : '敵の艦隊の勝利…'
            : game.DM
              ? win
                ? '味方チームの勝利！'
                : '敵チームの勝利…'
              : win
                ? fl
                  ? '3点を取って勝利！'
                  : '敵基地を攻略！'
                : fl
                  ? '敵に3点を取られた…'
                  : `${flag()}が沈没…`,
    3,
  );
  $('endT').textContent = game.IB
    ? win
      ? '勝利'
      : '敗北'
    : game.DM || game.FT
      ? draw
        ? '引き分け'
        : win
          ? '勝利'
          : '敗北'
      : win
        ? '作戦成功'
        : '作戦失敗';
  $('endS').textContent = game.ES
    ? win
      ? `タイタニックを無事に送り届けました。残りの耐久力は${Math.ceil((game.ES.tt.hp / game.ES.tt.max) * 100)}%です。`
      : `目的地まであと${Math.round(max(0, game.ES.tt.pos.z - game.ES.goal.z) * 4)}mでした。もう一度挑戦しましょう。`
    : g
      ? sc +
        (draw ? '引き分けです。' : win ? '勝ちました。' : '負けました。もう一度挑戦しましょう。') +
        (game.FT
          ? `あなたが沈めた敵艦は${game.FT.me}隻です。`
          : game.DM
            ? `あなたの撃破数は${game.DM.me}、撃破された回数は${game.DM.lost}です。`
            : '')
      : game.IB
        ? `${win ? `味方が${game.troops.length}人残りました。` : `敵が${game.men.length}人残りました。もう一度挑戦しましょう。`}あなたが倒した敵は${game.IB.me}人です。`
        : win
          ? '敵基地を攻略しました。'
          : 'もう一度挑戦しましょう。';
}
