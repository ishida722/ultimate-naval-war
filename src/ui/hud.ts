import { commandHud } from '../game/command';
import { shipStatus } from './ship-status';
import { drawWeather } from '../game/conditions';
import { SUPPLY_RANGE } from '../game/supply';
import { HOLD_SECONDS } from '../modes/front';
import type { Entity } from '../types';
import { $, PI, abs, atan2, clamp, cos, dirOf, hypot, max, min, random, rnd, sin, wrap } from '../core/util';
import { nearBase } from '../world/landing';
import { heavy } from '../data/planes';
import { shipName } from '../data/specs';
import { cfg } from '../data/config';
import { GUNS } from '../data/custom';
import { cam, clock } from '../render/scene';
import { tmp, tv } from '../render/particles';
import { cur, game } from '../game/state';
import { bombSight, bombTarget } from '../game/shots';
import { GOAL, atHome } from '../modes/flag';
import { DMGOAL } from '../modes/deathmatch';
import { DEPN, SONAR, hid } from '../game/submarine';
import { peris } from '../render/underwater';
import { escP } from '../modes/escort';
import { MEN, overIsle } from '../game/infantry-ai';
import { aimY } from '../game/aim';
import { torpFoe } from '../game/torpedo';
import { mode } from '../game/player';

// 潜望鏡の丸い視野と目盛り
function scopeHud() {
  const r = min(game.W * 0.49, game.H * 0.56),
    x = game.W / 2,
    y = game.H * 0.47;
  O.save();
  O.fillStyle = '#050a0dee';
  O.beginPath();
  O.rect(0, 0, game.W, game.H);
  O.arc(x, y, r, 0, 2 * PI, true);
  O.fill();
  O.strokeStyle = '#000';
  O.lineWidth = 6;
  O.beginPath();
  O.arc(x, y, r, 0, 2 * PI);
  O.stroke();
  O.strokeStyle = '#e8fff255';
  O.lineWidth = 1.5;
  O.beginPath();
  const b = ((1 - aimY) / 2) * game.H;
  O.moveTo(x - r, b);
  O.lineTo(x - 34, b);
  O.moveTo(x + 34, b);
  O.lineTo(x + r, b);
  for (let i = -8; i <= 8; i++)
    if (abs(i) > 1) {
      O.moveTo(x + (i * r) / 9, b - (i % 2 ? 5 : 9));
      O.lineTo(x + (i * r) / 9, b + (i % 2 ? 5 : 9));
    }
  O.moveTo(x, b + 34);
  O.lineTo(x, y + r);
  O.stroke();
  O.restore();
}

/* ---------- 画面表示 ---------- */
// 遠隔操作の画面。枠、速度、高度、船との距離を表示する
function droneHud(me) {
  const n = clock.value,
    lo = me.hp < me.max * 0.4,
    c = lo ? '#ff9a7a' : '#9ff5c0',
    a = game.W > game.H ? 0.13 : 0.05,
    b = game.H > game.W ? 0.24 : 0.16,
    x0 = game.W > game.H ? max(game.W * 0.27, 258) : game.W * a + 6,
    x1 = game.W - x0,
    y0 = game.H * b,
    y1 = game.H * (game.H > game.W ? 0.56 : 0.7),
    q = 26;
  O.save();
  O.strokeStyle = O.fillStyle = c;
  O.lineWidth = 2;
  O.globalAlpha = 0.85;
  O.beginPath();
  for (const [x, y, u, v] of [
    [x0, y0, 1, 1],
    [x1, y0, -1, 1],
    [x0, y1, 1, -1],
    [x1, y1, -1, -1],
  ]) {
    O.moveTo(x + u * q, y);
    O.lineTo(x, y);
    O.lineTo(x, y + v * q);
  }
  O.stroke();
  O.font = '600 12px "Saira Condensed","Zen Kaku Gothic New",sans-serif';
  O.textAlign = 'left';
  O.shadowColor = '#000';
  O.shadowBlur = 3;
  O.fillText(`${n % 1 < 0.6 ? '●' : '　'} 遠隔操作中`, x0 + 8, y0 + 18);
  O.fillText(`高度 ${Math.round(me.pos.y * 3)}m　速度 ${Math.round(me.v * 8)}km/h`, x0 + 8, y1 - 9);
  O.textAlign = 'right';
  O.fillText(`船まで ${Math.round(me.pos.distanceTo(game.P.pos) * 10)}m`, x1 - 8, y1 - 9);
  O.shadowBlur = 0;
  if (game.first || lo) {
    O.globalAlpha = lo ? 0.16 : 0.07;
    for (let y = (n * 60) % 4; y < game.H; y += 4) O.fillRect(0, y, game.W, 1);
    if (lo && random() < 0.25) {
      O.globalAlpha = 0.3;
      O.fillRect(0, random() * game.H, game.W, rnd(2, 14));
    }
  }
  O.restore();
}
// 魚雷の進む向き
function torpHud() {
  const c = game.craft,
    f = dirOf(c.yaw),
    low = c.pos.y <= 46,
    t = torpFoe(c.pos.x, c.pos.z, c.yaw);
  O.save();
  O.strokeStyle = O.fillStyle = !low ? '#ffffffaa' : t ? '#ffb347' : '#9fe3ff';
  O.lineWidth = 2.5;
  O.setLineDash([10, 8]);
  O.beginPath();
  let on = false,
    lx,
    ly;
  for (let d = 60; d <= 380; d += 20) {
    tmp.set(c.pos.x + f.x * d, 0.5, c.pos.z + f.z * d);
    if (tv.copy(tmp).sub(cam.position).dot(dirOf(game.lookYaw, game.pitch)) < 2) {
      on = false;
      continue;
    }
    tmp.project(cam);
    const x = ((tmp.x + 1) / 2) * game.W,
      y = ((1 - tmp.y) / 2) * game.H;
    on ? O.lineTo(x, y) : O.moveTo(x, y);
    on = true;
    if (lx === undefined && y < game.H * 0.62) {
      lx = x;
      ly = y;
    }
  }
  O.stroke();
  O.setLineDash([]);
  if (lx !== undefined) {
    O.font = '600 13px "Zen Kaku Gothic New",sans-serif';
    O.textAlign = 'left';
    O.shadowColor = '#000';
    O.shadowBlur = 4;
    O.fillText(
      !low ? 'もっと低く' : game.launchCd > 0 ? '魚雷を準備中' : t ? '投下できます' : '魚雷の進路',
      lx + 14,
      ly + 4,
    );
  }
  O.restore();
}
export const O = $('over').getContext('2d');
export function hud() {
  O.clearRect(0, 0, game.W, game.H);
  if(game.state==='play') drawWeather(O);
  if (game.state !== 'play') return;
  commandHud();
  shipStatus(cur());
  const drop = game.ops?.mode!=='space' && cur() === game.P && game.P.stat.airdrop && !game.tEnd && game.P.hp > 0;
  $('airdrop').hidden = !drop;
  if (drop) {
    for (const [id, label, wait] of [
      ['dropSquad', '部隊投下', game.P.squadWait],
      ['dropTank', '戦車投下', game.P.vehicleWait],
    ] as const) {
      const btn = $(id);
      btn.disabled = wait > 0;
      const text = wait > 0 ? label.slice(0, 2) + ' ' + Math.ceil(wait) + '秒' : label;
      if (btn.textContent !== text) btn.textContent = text;
    }
  }
  const me = cur(),
    altitude = mode() === 'ship' && me.stat.tower === 'sky' ? Math.round(me.pos.y * 3) : null,
    landing = altitude !== null && (me.landing || nearBase(me)),
    nm = game.flying
      ? cfg.plane
      : game.riding
        ? game.land.name
        : game.onCV
          ? game.CV.name
          : game.P.captured || game.ES || game.front
            ? game.P.name
            : game.FT
              ? game.P.pal === false
                ? game.P.name
                : shipName()
              : game.ops?.flagship || shipName(),
    hs = [
      game.FT && [game.FT.s, game.FT.me, Math.ceil(game.FT.t)],
      game.ES && [Math.ceil(game.ES.tt.hp), Math.round(escP() * 300)],
      nm, altitude, landing, me.landing,
      Math.ceil(me.hp),
      Math.ceil((game.base.hp / game.base.max) * 100),
      game.foes.length,
      game.airs.length,
      game.tanks.length,
      mode(),
      game.P.sub && [game.P.lv, game.P.depth > 13],
      game.foes.some(e => e.sub),
      cfg.power,
      game.FL?.s,
      game.DM && [game.DM.s, game.DM.me, Math.ceil(game.DM.t)],
      game.troops.length,
      game.men.length,
      game.IB?.me, Math.floor(game.frontHold),
      game.atanks.length,
      !!game.craft?.sling,
    ].join();
  if (hs !== game.lastHud) {
    game.lastHud = hs;
    $('fire').textContent =
      game.flying && game.craft.stat.tr && !game.craft.stat.heli
        ? '降下'
        : game.flying && game.craft.stat.bombs
          ? '投下'
          : game.onCV && !game.CV.turrets
            ? '発艦'
            : '攻撃';
    const sky = altitude !== null,
      hv = game.flying && game.craft.stat.heli,
      mg = game.riding && !!game.land.mg,
      rb = game.riding && !!game.land.robot,
      dv = game.flying && !!game.craft.stat.dive,
      od = game.flying && !!game.craft.stat.ord,
      tp = game.flying && !!game.craft.stat.torp,
      vm = game.riding && !!game.land.stat?.mis && !rb,
      sb = mode() === 'ship' && !!game.P.sub,
      dcb = mode() === 'ship' && !game.P.sub && !game.P.runs && game.foes.some(e => e.sub),
      hl =
        hv ||
        rb ||
        dv ||
        od ||
        tp ||
        vm ||
        !!me.troop ||
        (mode() === 'ship' && (game.P.stat.mis > 0 || game.P.stat.tor > 0 || sb)),
      dl = (game.onCV && game.CV.turrets) || (mode() === 'ship' && game.P.catapult),
      rw = mode() === 'ship' && !!game.P.runs;
    $('launch').hidden = !(dl || hl);
    if (sb) $('fire').textContent = '魚雷';
    if (cur().stat.liner) $('fire').textContent = '汽笛';
    const lt =
      mode() === 'ship' && game.P.stat.tor
        ? '魚雷'
        : sb
          ? game.P.stat.mis
            ? 'ミサイル'
            : '甲板砲'
          : dv
            ? '急降下'
            : tp
              ? '魚雷'
              : od
                ? game.craft.stat.prop
                  ? 'ロケット'
                  : 'ミサイル'
                : me.troop
                  ? game.land.k?.e || '手榴弾'
                  : hv && game.craft.stat.tr
                    ? '歩兵'
                    : 'ミサイル';
    $('launch').textContent = hl ? lt : '発艦';
    $('launch').classList.toggle('sm', !!hl);
    {
      const tr = game.flying && game.craft.stat.tr;
      const rf = !!me.troop && game.land.cls === 'radio';
      $('cargo').hidden = !tr && !rw && !od && !dcb && !rf && !mg;
      if (mg) $('cargo').textContent = '機銃';
      else if (rf) $('cargo').textContent = '増援';
      else if (dcb) $('cargo').textContent = '爆雷';
      else if (rw) $('cargo').textContent = '発艦';
      else if (od) $('cargo').textContent = '爆弾';
      else if (tr) $('cargo').textContent = game.craft.sling ? '降ろす' : '戦車';
      else $('cargo').release();
    }
    $('sink').hidden = !sky && !hv && !sb;
    $('rise').hidden = !sky && !hv && !rb && !sb;
    if (sky && landing === 'down') $('sink').hidden = true;
    $('rise').textContent = landing === 'down' ? '離陸' : rb ? 'ジャンプ' : sb ? '浮上' : '上昇';
    $('sink').textContent = sb ? '潜航' : landing ? '着陸' : '下降';
    $('rise').style.cssText = rb ? 'font-size:13px;white-space:nowrap;padding:0' : '';
    if (!sky && !hv && !sb) {
      $('sink').release();
      if (!rb) $('rise').release();
    }
    $('keys').textContent =
      `WASD：移動　ドラッグ：照準　Space：${$('fire').textContent}${sky ? landing === 'down' ? '　R：離陸' : landing ? '　R：上昇　F：着陸' : '　R：上昇　F：下降' : dl ? '　E：発艦' : hl ? `　E：${lt}${hv ? '　R：上昇　F：下降' : rb ? '　R：ジャンプ' : sb ? '　R：浮上　F：潜航' : ''}` : ''}　${mg ? 'G：機銃　' : game.IB && game.land.cls === 'radio' ? 'G：増援　' : dcb ? 'G：爆雷　' : rw ? 'G：発艦　' : od ? 'G：爆弾　' : game.flying && game.craft.stat.tr ? `G：${$('cargo').textContent === '戦車' ? '戦車' : '戦車を降ろす'}　` : ''}${game.IB || game.airCount || game.tankCount ? '' : (game.FT ? '1 2 3' : '1 2 3 4') + '：乗り換え　'}V：視点`;
    $('who').textContent = nm + (landing === 'down' ? '　着陸中' : altitude === null ? '' : '　高度 ' + altitude + 'm') + (sb ? `　${DEPN[game.P.lv]}` : '') + (cfg.power === 'on' ? ' ★強化中' : '');
    $('hpN').textContent = Math.ceil(me.hp);
    $('hpB').style.width = (me.hp / me.max) * 100 + '%';
    const g = game.FL || game.DM || game.FT || game.ES;
    $('baseL').textContent = game.ES
      ? '目的地まで'
      : game.IB
        ? '敵の歩兵'
        : game.FT
          ? '残りの船'
          : g
            ? '得点'
            : '敵基地';
    $('baseB').parentElement.classList.toggle('foe', !g);
    $('baseN').textContent = game.ES
      ? `${Math.round(max(0, game.ES.tt.pos.z - game.ES.goal.z) * 4)}m`
      : game.IB
        ? `${game.men.length}人`
        : game.FT
          ? `味方 ${game.FT.s[0]} 対 敵 ${game.FT.s[1]}`
          : g
            ? `${g.s[0]} 対 ${g.s[1]}`
            : Math.ceil((game.base.hp / game.base.max) * 100) + '%';
    $('baseB').style.width =
      (game.ES
        ? escP()
        : game.IB
          ? game.men.length / MEN
          : game.FT
            ? game.FT.s[0] / max(1, game.FT.s[0] + game.FT.s[1])
            : game.FL
              ? game.FL.s[0] / GOAL
              : game.DM
                ? game.DM.s[0] / DMGOAL
                : game.base.hp / game.base.max) *
        100 +
      '%';
    $('foes').textContent = game.ES
      ? `タイタニック ${Math.ceil((game.ES.tt.hp / game.ES.tt.max) * 100)}%　敵艦 ${game.foes.length}　敵機 ${game.airs.length}`
      : game.IB
        ? `味方の歩兵 ${game.troops.length}人　倒した敵 ${game.IB.me}人`
        : game.FT
          ? `あなたの撃沈 ${game.FT.me}　残り ${(Math.ceil(game.FT.t) / 60) | 0}:${String(Math.ceil(game.FT.t) % 60).padStart(2, '0')}`
          : game.DM
            ? `あなたの撃破 ${game.DM.me}　残り ${(Math.ceil(game.DM.t) / 60) | 0}:${String(Math.ceil(game.DM.t) % 60).padStart(2, '0')}`
            : `敵艦 ${game.foes.length}　敵機 ${game.airs.length}　戦車 ${game.tanks.length}${game.men.length ? `　歩兵 ${game.men.length}` : ''}`;
    if (game.airCount) {
      $('baseL').textContent = '敵機';
      $('baseN').textContent = game.airs.length + '機';
      $('baseB').style.width = (100 * game.airs.length / game.airCount) + '%';
      $('foes').textContent = '撃墜 ' + (game.airCount - game.airs.length) + '機';
    } else if (game.front) {
      const left = game.tanks.length + game.men.length + game.foes.length;
      const hold = game.frontHold > 0;
      $('baseL').textContent = hold ? '守りきろう' : '地上と海の敵';
      $('baseN').textContent = hold ? Math.max(0, Math.ceil(HOLD_SECONDS - game.frontHold)) + '秒' : String(left);
      $('baseB').style.width = 100 * (hold ? Math.max(0, 1 - game.frontHold / HOLD_SECONDS) : left / (me === game.P ? 16 : 15)) + '%';
      $('foes').textContent = `敵　戦車${game.tanks.length}　歩兵${game.men.length}　飛行機${game.airs.length}` +
        (game.foes.length ? '　戦艦1' : '');
    } else if (game.tankCount) {
      $('baseL').textContent = '敵の戦車';
      $('baseN').textContent = game.tanks.length + '台';
      $('baseB').style.width = (100 * game.tanks.length / game.tankCount) + '%';
      $('foes').textContent = '撃破 ' + (game.tankCount - game.tanks.length) + '台';
    }
    if ((!game.IB || game.front) && (game.troops.length || game.atanks.length))
      $('foes').textContent +=
        '\n味方' +
        (game.troops.length ? `　歩兵 ${game.troops.length}` : '') +
        (game.atanks.length ? `　戦車 ${game.atanks.length}` : '');
  }
  $('launch').style.opacity = game.launchCd > 0 ? 0.5 : 1;
  $('cargo').style.opacity = game.cargoCd > 1.6 ? 0.5 : 1;
  if (game.ops) {
    const p=game.ops;
    const owned=p.sites.filter(s=>s.own).length;
    const built=Math.max(0,...p.sites.map(s=>s.buildings.length));
    const build=p.mode==='build';
    $('baseL').textContent=p.boss?p.boss.name:p.bases?(build?'基地建設':'味方の島'):'第'+p.wave+'波';
    $('baseN').textContent=p.boss?Math.ceil(p.boss.hp)+'':p.bases?(build?built+'/4':owned+'/3'):Math.floor(p.time)+'秒';
    $('baseB').style.width=100*(p.boss?p.boss.hp/p.boss.max:p.bases?(build?built/4:owned/3):Math.max(0,(p.next-p.time)/42))+'%';
    if(p.scenario && !p.boss) {
      const left=p.blocks?.length ?? game.foes.length+game.airs.length;
      $('baseL').textContent=p.blocks?'街の残り':'敵部隊';
      $('baseN').textContent=left+'/'+p.total;
      $('baseB').style.width=100*left/p.total+'%';
    }
    const danger=p.sites.find(s=>s.lost>0);
    $('foes').textContent=danger?'島'+(p.sites.indexOf(danger)+1)+'が奪われるまで '+Math.ceil(10-danger.lost)+'秒':(p.bases?Math.floor(p.coins)+'コイン　':'')+'敵艦 '+game.foes.length+'　敵機 '+game.airs.length;
  }
  if(game.ops?.mode==='lab'){
    $('baseL').textContent='実験場';
    $('baseN').textContent='敵 0';
    $('baseB').style.width='100%';
    $('foes').textContent=cur().troop?'Z：伏せる・立つ':'自由に練習しよう';
  }
  if (game.tEnd) return;
  O.lineWidth = 2;
  O.textAlign = 'center';
  O.font = '600 14px "Saira Condensed","Zen Kaku Gothic New",sans-serif';
  if (peris() || (game.first && game.riding && game.land.sc)) scopeHud();
  for (const t of [
    ...game.foes,
    ...game.airs,
    ...game.tanks,
    game.base,
    ...(game.kj && game.kj.hp > 0 && game.kj.rise > 0.5 ? [game.kj] : []),
  ]) {
    if (
      t.hp <= 0 ||
      (t.sub && hid(t) && t.pos.distanceTo(me.pos) > SONAR) ||
      (t.tank && t.pos.distanceTo(me.pos) > 450) ||
      (game.FT && !t.flag && t !== game.lock && t.pos.distanceTo(me.pos) > (t.ship ? 340 : 300))
    )
      continue;
    tmp.copy(t.pos);
    tmp.y = t.sub
      ? 9 - t.depth * (game.wasUnder ? 1 : 0)
      : t.ship
        ? 17
        : t.base
          ? 34
          : t.kaiju
            ? t.ten
              ? t.alt + 84
              : 76
            : t.pos.y + 5;
    const ahead = tv.copy(tmp).sub(cam.position).dot(dirOf(cam.rotation.y, cam.rotation.x)) > 0;
    tmp.project(cam);
    let x = ((tmp.x + 1) / 2) * game.W,
      y = ((1 - tmp.y) / 2) * game.H;
    const off = !ahead || x < 14 || x > game.W - 14 || y < 14 || y > game.H - 14;
    if (off) {
      if ((game.FT && !t.flag) || (t.base && game.foes.length && !game.riding)) continue;
      const a = wrap(atan2(-(t.pos.x - cam.position.x), -(t.pos.z - cam.position.z)) - game.lookYaw);
      x = a > 0 ? 18 : game.W - 18;
      y = game.H * 0.44;
      O.fillStyle = t.base ? '#ffd2d6' : '#ff4b5c';
      O.beginPath();
      const s = a > 0 ? -1 : 1;
      O.moveTo(x + s * 9, y);
      O.lineTo(x - s * 5, y - 9);
      O.lineTo(x - s * 5, y + 9);
      O.fill();
      continue;
    }
    const w = t.kaiju ? 84 : t.base ? 58 : 36;
    O.fillStyle = '#0007';
    O.fillRect(x - w / 2, y, w, 5);
    O.fillStyle = '#ff4b5c';
    O.fillRect(x - w / 2, y, (w * t.hp) / t.max, 5);
    O.fillStyle = '#fff';
    O.shadowColor = '#000';
    O.shadowBlur = 4;
    O.fillText(
      (t.flag ? '敵の旗艦 ' : t.sub ? '潜水艦 ' : t.base ? '敵基地 ' : t.kaiju ? t.name + ' ' : '') +
        Math.round(t.pos.distanceTo(me.pos) * 4) +
        'm',
      x,
      y - 5,
    );
    O.shadowBlur = 0;
  }
  if (!game.tankCount && game.riding && (game.land.lander || (game.land.stat?.amph && game.land.pos.y < 1.5)) && game.beach)
    for (const p of game.beach) {
      tmp.copy(p).setY(9);
      if (tv.copy(tmp).sub(cam.position).dot(dirOf(game.lookYaw)) < 0) continue;
      tmp.project(cam);
      const x = ((tmp.x + 1) / 2) * game.W,
        y = ((1 - tmp.y) / 2) * game.H;
      O.fillStyle = '#4be08a';
      O.beginPath();
      O.moveTo(x, y + 12);
      O.lineTo(x - 10, y - 4);
      O.lineTo(x + 10, y - 4);
      O.fill();
      O.fillStyle = '#fff';
      O.shadowColor = '#000';
      O.shadowBlur = 4;
      O.fillText('上陸地点 ' + Math.round(p.distanceTo(me.pos) * 4) + 'm', x, y - 10);
      O.shadowBlur = 0;
    }
  if (game.CV && game.flying && !heavy(game.craft.stat) && game.craft.hp < game.craft.max * 0.7) {
    tmp.copy(game.CV.pos).setY(24);
    if (tv.copy(tmp).sub(cam.position).dot(dirOf(cam.rotation.y, cam.rotation.x)) > 0) {
      tmp.project(cam);
      const x = ((tmp.x + 1) / 2) * game.W,
        y = ((1 - tmp.y) / 2) * game.H;
      O.fillStyle = '#fff';
      O.shadowColor = '#000';
      O.shadowBlur = 4;
      O.fillText('空母で修理 ' + Math.round(game.CV.pos.distanceTo(me.pos) * 4) + 'm', x, y);
      O.shadowBlur = 0;
    }
  }
  if (game.FL || game.ES) {
    const L = [];
    if (game.ES) {
      L.push([game.ES.goal, '目的地', '#4be08a', 26]);
      if (me !== game.ES.tt)
        L.push([game.ES.tt.pos, `タイタニック ${Math.ceil((game.ES.tt.hp / game.ES.tt.max) * 100)}%`, '#ffd34d', 24]);
      const T0 = game.ES.tt,
        fw = dirOf(T0.yaw);
      for (const b of game.ES.bergs) {
        const dx = b.pos.x - T0.pos.x,
          dz = b.pos.z - T0.pos.z,
          a = dx * fw.x + dz * fw.z;
        if (a > 0 && a < 230 && abs(dz * fw.x - dx * fw.z) < b.r + 16) {
          tmp.set(b.pos.x, b.r * 1.3 + 2, b.pos.z);
          if (tv.copy(tmp).sub(cam.position).dot(dirOf(cam.rotation.y, cam.rotation.x)) < 0) continue;
          tmp.project(cam);
          O.fillStyle = '#bfeaff';
          O.shadowColor = '#000';
          O.shadowBlur = 4;
          O.fillText('氷山', ((tmp.x + 1) / 2) * game.W, ((1 - tmp.y) / 2) * game.H - 4);
          O.shadowBlur = 0;
        }
      }
    } else {
      const { own, foe } = game.FL;
      if (foe.by) L.push([own.home, 'ゴール', '#4be08a', 22]);
      else L.push([foe.pos, foe.drop > 0 ? `落ちた旗 ${Math.ceil(foe.drop)}秒` : '敵の旗', '#ffd34d', 22]);
      if (!atHome(own))
        L.push([own.pos, own.by ? '取られた旗' : `自分の旗 ${Math.ceil(own.drop)}秒`, '#6db8ff', own.by ? 25 : 22]);
    }
    O.shadowColor = '#000';
    O.shadowBlur = 4;
    for (const [p, n, c, h] of L) {
      tmp.copy(p).setY(h);
      const ah = tv.copy(tmp).sub(cam.position).dot(dirOf(cam.rotation.y, cam.rotation.x)) > 0;
      tmp.project(cam);
      let x = ((tmp.x + 1) / 2) * game.W,
        y = ((1 - tmp.y) / 2) * game.H;
      const t = `${n} ${Math.round(hypot(p.x - me.pos.x, p.z - me.pos.z) * 4)}m`,
        w = O.measureText(t).width / 2 + 8;
      O.fillStyle = c;
      if (!ah || x < 14 || x > game.W - 14) {
        const a = wrap(atan2(-(p.x - cam.position.x), -(p.z - cam.position.z)) - game.lookYaw),
          q = a > 0 ? 1 : -1;
        x = q > 0 ? 16 : game.W - 16;
        y = game.H * (c === '#6db8ff' ? 0.56 : 0.5);
        O.beginPath();
        O.moveTo(x - q * 12, y);
        O.lineTo(x + q * 6, y - 11);
        O.lineTo(x + q * 6, y + 11);
        O.fill();
        O.fillStyle = '#fff';
        O.fillText(t, x + q * (w + 6), y + 5);
      } else {
        y = clamp(y, game.H * 0.16, game.H * 0.8);
        O.beginPath();
        O.moveTo(x, y + 13);
        O.lineTo(x - 11, y - 3);
        O.lineTo(x + 11, y - 3);
        O.fill();
        O.fillStyle = '#fff';
        O.fillText(t, clamp(x, w, game.W - w), y - 10);
      }
    }
    O.shadowBlur = 0;
  }
  for (const t of [...game.pals, ...game.atanks]) {
    if (
      (game.FT && !t.flag && t.pos.distanceTo(me.pos) > 300) ||
      t.st === 'sling' ||
      (t.ally && t.pos.distanceTo(me.pos) > 450)
    )
      continue;
    tmp.copy(t.pos);
    tmp.y = t.ship ? 17 : t.pos.y + 5;
    if (tv.copy(tmp).sub(cam.position).dot(dirOf(cam.rotation.y, cam.rotation.x)) < 0) continue;
    tmp.project(cam);
    const x = ((tmp.x + 1) / 2) * game.W,
      y = ((1 - tmp.y) / 2) * game.H;
    O.fillStyle = '#0007';
    O.fillRect(x - 18, y, 36, 5);
    O.fillStyle = '#6db8ff';
    O.fillRect(x - 18, y, (36 * t.hp) / t.max, 5);
    O.fillStyle = '#cfe6ff';
    O.shadowColor = '#000';
    O.shadowBlur = 4;
    if ((!game.FT || t.flag) && !(game.ES && t === game.ES.tt)) O.fillText(t.flag ? '味方の旗艦' : '味方', x, y - 5);
    O.shadowBlur = 0;
  }
  if (game.front || game.riding || (game.flying && game.craft.stat.heli))
    for (const [L, c] of [
      [game.men, '#ff4b5c'],
      [game.troops, '#6db8ff'],
    ] as [Entity[], string][])
      for (const t of L) {
        if (t.me || t.pos.distanceTo(me.pos) > (game.front && t.foe ? 600 : 260)) continue;
        tmp.copy(t.pos);
        tmp.y += t.how === 'para' ? 14 : 4;
        if (tv.copy(tmp).sub(cam.position).dot(dirOf(cam.rotation.y, cam.rotation.x)) < 0) continue;
        tmp.project(cam);
        const x = ((tmp.x + 1) / 2) * game.W,
          y = ((1 - tmp.y) / 2) * game.H;
        O.fillStyle = c;
        if (t.cls === 'medic' && !t.foe) {
          O.fillStyle = '#6dffb0';
          O.fillRect(x - 2, y - 7, 4, 12);
          O.fillRect(x - 6, y - 3, 12, 4);
          continue;
        }
        O.beginPath();
        O.moveTo(x, y + 5);
        O.lineTo(x - 5, y - 4);
        O.lineTo(x + 5, y - 4);
        O.fill();
      }
  if ((game.IB || (game.front && !game.tanks.length)) && game.men.length) {
    let n = null,
      b = 1e9;
    for (const t of game.men) {
      const q = t.pos.distanceTo(me.pos);
      if (q < b) {
        b = q;
        n = t;
      }
    }
    const a = wrap(atan2(-(n.pos.x - me.pos.x), -(n.pos.z - me.pos.z)) - game.lookYaw);
    if (abs(a) > 0.5) {
      const x = a > 0 ? 20 : game.W - 20,
        q = a > 0 ? -1 : 1,
        y = game.H * 0.47;
      O.fillStyle = '#ff4b5c';
      O.beginPath();
      O.moveTo(x + q * 10, y);
      O.lineTo(x - q * 5, y - 10);
      O.lineTo(x - q * 5, y + 10);
      O.fill();
    }
  }
  if (game.IB && game.land.hp <= 0) return;
  if (game.DM && me === game.P && game.P.hp <= 0) {
    O.fillStyle = '#fff';
    O.shadowColor = '#000';
    O.shadowBlur = 6;
    O.font = '600 24px "Zen Kaku Gothic New",sans-serif';
    O.fillStyle = '#10242ecc';
    O.fillRect(game.W / 2 - 92, game.H * 0.42 - 28, 184, 42);
    O.fillStyle = '#fff';
    O.fillText(`復活まで ${Math.ceil(game.DM.dead)}秒`, game.W / 2, game.H * 0.42);
    O.shadowBlur = 0;
    return;
  }
  // 照準
  let x = game.W / 2,
    y = ((1 - aimY) / 2) * game.H;
  if (game.lock) {
    tmp.copy(game.lock.pos);
    tmp.y = game.lock.ship ? 4 : game.lock.pos.y + (game.lock.troop ? 1.7 : 0);
    tmp.project(cam);
    const a = ((tmp.x + 1) / 2) * game.W,
      b = ((1 - tmp.y) / 2) * game.H,
      r = game.lock.kaiju ? 46 : game.lock.base ? 38 : game.lock.troop ? 17 : 26;
    O.strokeStyle = '#ff4b5c';
    O.lineWidth = 2.5;
    O.beginPath();
    for (const [p, q] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      O.moveTo(a + p * r, b + q * (r - 9));
      O.lineTo(a + p * r, b + q * r);
      O.lineTo(a + p * (r - 9), b + q * r);
    }
    O.stroke();
  }
  const para = game.flying && game.craft.stat.tr && !game.craft.stat.heli;
  if (para) {
    const ok = overIsle(game.craft);
    O.fillStyle = ok ? '#4be08a' : '#fff';
    O.shadowColor = '#000';
    O.shadowBlur = 4;
    O.fillText(
      game.cd > 0
        ? '次の部隊を準備中'
        : ok
          ? '降下できます'
          : game.ops?.dropZone ? "港町の島の上で降下しよう" : `敵基地の島まで ${Math.round(max(0, hypot(game.craft.pos.x - game.base.o.position.x, game.craft.pos.z - game.base.o.position.z) - 185) * 4)}m`,
      x,
      y + 46,
    );
    O.shadowBlur = 0;
  }
  const bomber = game.flying && game.craft.stat.bombs;
  if (game.flying && game.craft.stat.drone) droneHud(me);
  if (game.flying && game.craft.stat.torp && game.craft.deck === undefined) torpHud();
  if (game.flying && game.craft.stat.ord && game.craft.deck === undefined) {
    const q = bombSight(),
      t = bombTarget();
    q.y += 1;
    const d =
      tmp
        .copy(q)
        .sub(cam.position)
        .dot(dirOf(game.lookYaw, game.pitch, tv)) > 0;
    q.project(cam);
    if (d && q.y > -0.98) {
      const a = ((q.x + 1) / 2) * game.W,
        b = ((1 - q.y) / 2) * game.H;
      O.save();
      O.strokeStyle = t ? '#ffb347' : '#ffffffaa';
      O.beginPath();
      O.ellipse(a, b, 20, 9, 0, 0, 2 * PI);
      O.stroke();
      O.fillStyle = O.strokeStyle;
      O.font = '600 12px "Zen Kaku Gothic New",sans-serif';
      O.textAlign = 'center';
      O.fillText('爆弾', a, b + 24);
      O.restore();
    }
  }
  if (bomber) {
    const q = bombSight().project(cam);
    x = ((q.x + 1) / 2) * game.W;
    y = clamp(((1 - q.y) / 2) * game.H, 0, game.H * 0.95);
    O.strokeStyle = game.lock ? '#ff4b5c' : '#fffd';
    O.lineWidth = 2.5;
    O.beginPath();
    O.ellipse(x, y, 34, 17, 0, 0, 2 * PI);
    O.moveTo(x - 44, y);
    O.lineTo(x - 12, y);
    O.moveTo(x + 12, y);
    O.lineTo(x + 44, y);
    O.moveTo(x, y - 25);
    O.lineTo(x, y - 6);
    O.moveTo(x, y + 6);
    O.lineTo(x, y + 25);
    O.stroke();
    O.fillStyle = '#fff';
    O.shadowColor = '#000';
    O.shadowBlur = 4;
    O.fillText(game.cd > 0 ? '爆弾を準備中' : game.lock ? '投下できます' : '着弾点', x, y + 44);
    O.shadowBlur = 0;
  } else {
    O.strokeStyle = '#fffd';
    O.lineWidth = 2;
    O.beginPath();
    O.arc(x, y, game.flying ? 13 : 17, 0, 2 * PI);
    O.moveTo(x - 28, y);
    O.lineTo(x - 9, y);
    O.moveTo(x + 9, y);
    O.lineTo(x + 28, y);
    O.moveTo(x, y + 9);
    O.lineTo(x, y + 24);
    O.stroke();
  }
  if (((!game.flying && !me.lander && !me.robot) || bomber || para) && game.cd > 0) {
    const full =
      bomber || para
        ? game.craft.stat.load
        : me.tank
          ? me.stat.load
          : game.onCV
            ? game.CV.turrets
              ? 1.6
              : 1.8
            : GUNS[game.P.stat.gun]?.cd || 1.5;
    O.strokeStyle = '#ffd3a0';
    O.lineWidth = 4;
    O.beginPath();
    O.arc(x, y, 23, -PI / 2, -PI / 2 + 2 * PI * max(0, 1 - game.cd / full));
    O.stroke();
  }
  if (me.heat > 0) {
    O.strokeStyle = me.hot ? '#ff4b5c' : '#7ff0ff';
    O.lineWidth = 4;
    O.beginPath();
    O.arc(x, y, 23, -PI / 2, -PI / 2 + 2 * PI * me.heat);
    O.stroke();
  }
  // レーダー（上が視線の向き）
  const r = game.W < 600 || game.H < 480 ? 42 : 58,
    cx = game.W - r - 14,
    cy = game.toolsY + 8 + r,
    sc = r / (me.troop ? 190 : 760);
  O.fillStyle = '#10242e8c';
  O.beginPath();
  O.arc(cx, cy, r, 0, 2 * PI);
  O.fill();
  O.strokeStyle = '#fff6';
  O.lineWidth = 1.5;
  O.stroke();
  const dot = (p, c, s, q?) => {
    const dx = (p.x - me.pos.x) * sc,
      dz = (p.z - me.pos.z) * sc;
    let u = cos(game.lookYaw) * dx - sin(game.lookYaw) * dz,
      v = sin(game.lookYaw) * dx + cos(game.lookYaw) * dz;
    const l = hypot(u, v),
      m = q ? 1e9 : r - 4;
    if (l > m) {
      u *= m / l;
      v *= m / l;
    }
    O.fillStyle = c;
    O.beginPath();
    O.arc(cx + u, cy + v, s, 0, 2 * PI);
    O.fill();
  };
  O.save();
  O.beginPath();
  O.arc(cx, cy, r - 1, 0, 2 * PI);
  O.clip();
  for (const i of game.isles) dot(i, '#8fa77a99', i.r * sc, 1);
  O.restore();
  if (me.stat.kind === 'supply') {
    O.save();
    O.strokeStyle = '#6effbb';
    O.beginPath();
    O.arc(cx, cy, SUPPLY_RANGE * sc, 0, 2 * PI);
    O.stroke();
    const label = me.supplied ? `補給中 ${me.supplied}隻` : '補給 600m';
    O.fillStyle = '#082b36eb';
    O.fillRect(cx-44, cy+r+3, 88, 21);
    O.fillStyle = '#8affca';
    O.textAlign = 'center';
    O.font = 'bold 13px sans-serif';
    O.fillText(label, cx, cy+r+18);
    O.restore();
  }
  if (game.ops) {
    for(const s of game.ops.sites) dot(s,s.own?'#39dafc':'#ff5949',6);
  } else if (game.FL) {
    dot(game.FL.own.home, '#4be08a', 4.5);
    dot(game.FL.foe.pos, '#ffd34d', 5);
    if (!atHome(game.FL.own)) dot(game.FL.own.pos, '#6db8ff', 5);
  } else if (!game.airCount && !game.tankCount && !game.DM && !game.IB && !game.FT && !game.ES) dot(game.base.pos, '#ff8b95', 6);
  game.atanks.forEach(f => dot(f.pos, '#7dff9a', 3));
  game.pals.forEach(f => dot(f.pos, '#6db8ff', f.ship ? 4 : 2.5));
  if (!game.IB) game.troops.forEach(f => dot(f.pos, '#7dff9a', 1.6));
  else game.troops.forEach(f => f.me || dot(f.pos, '#6db8ff', 2.5));
  if (game.front || game.riding || game.flying) game.men.forEach(f => dot(f.pos, '#ff4b5c', game.IB ? 2.5 : 1.4));
  game.foes.forEach(f => {
    if (!(f.sub && hid(f) && f.pos.distanceTo(me.pos) > SONAR)) dot(f.pos, f.sub ? '#ff9d3c' : '#ff4b5c', 4);
  });
  game.airs.forEach(f => dot(f.pos, '#ffb0b6', 2.5));
  if (game.kj && game.kj.hp > 0) dot(game.kj.pos, '#ff5fc4', 7);
  game.tanks.forEach(f => dot(f.pos, '#ffb347', 2.5));
  if (!game.tankCount && game.riding && (game.land.lander || game.land.stat?.amph)) game.beach.forEach(p => dot(p, '#4be08a', 4));
  game.wings.forEach(f => dot(f.pos, '#8fe0ff', 2.5));
  if (game.ES) {
    for (const b of game.ES.bergs) dot(b.pos, '#dff4ff', b.r > 18 ? 3 : 2);
    dot(game.ES.goal, '#4be08a', 5);
    if (me !== game.ES.tt) dot(game.ES.tt.pos, '#ffd34d', 5.5);
  }
  if (game.FT)
    for (const f of [game.FT.fA, game.FT.fB])
      if (f.hp > 0) {
        dot(f.pos, '#ffd34d', 5.5);
        dot(f.pos, f.foe ? '#ff4b5c' : '#6db8ff', 3.2);
      }
  if ((game.front || (!game.tankCount && !game.IB)) && me !== game.P && game.P.hp > 0) dot(game.P.pos, '#fff', 3.5);
  if (game.ops?.dropZone) dot(game.ops.dropZone, '#55ffbd', 4);
  if (game.partner && game.partner.hp > 0) dot(game.partner.pos, '#55ffbd', 4);
  if (!game.tankCount && game.CV && me !== game.CV && !game.IB) dot(game.CV.pos, '#8fe0ff', 4);
  O.fillStyle = '#fff';
  O.beginPath();
  O.moveTo(cx, cy - 6);
  O.lineTo(cx - 4, cy + 5);
  O.lineTo(cx + 4, cy + 5);
  O.fill();
}
