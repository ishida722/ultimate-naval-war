import { boardingSpot } from './deck';
import { $, V } from '../core/util';
import { game, cur } from './state';
import { cfg, tkN } from '../data/config';
import { mkTroop, setCls } from './infantry';
import { control, dryLand } from './infantry-ai';
import { newCargo, tankSpot } from './transport';
import { poseTank } from './tanks';
import { landH } from '../world/base';
import { view } from './player';
import { say } from '../ui/message';

export function leaveSquad() {
  const t = game.land;
  if (!t?.me || game.IB) return;
  if (t.sailor && t.hp > 0) {
    const i = game.troops.indexOf(t);
    if (i >= 0) game.troops.splice(i, 1);
    game.world.remove(t.o);
  }
  t.prone = false;
  t.me = false;
  t.o.visible = true;
  game.land = t.storedVehicle;
  t.storedVehicle = null;
  game.riding = game.first = false;
  game.lookYaw = game.P.yaw;
  game.lastHud = '';
  view();
}
function infantry() {
  if (game.tEnd || game.state !== 'play' || cur().hp <= 0) return;
  if (cur().troop) return leaveSquad();
  const t = game.troops
    .filter(t => t.hp > 0 && t.how === 'walk')
    .sort((a, b) => a.pos.distanceTo(cur().pos) - b.pos.distanceTo(cur().pos))[0];
  if (!t) return say('歩兵が着地するまで待とう');
  t.storedVehicle = game.land;
  const fraction = t.hp / t.max;
  setCls(t, cfg.sol);
  control(t);
  t.hp = t.max * fraction;
  view();
  say(t.name + 'で出撃！ 「船へ」で戻れるよ');
}
function landArmy() {
  const c = game.P;
  if (game.tEnd || game.state !== 'play' || c.hp <= 0) return;
  if (c.unloaded || c.stat.kind !== 'assault' || cur() !== c) return;
  const targets = game.ops?.bases ? game.ops.sites.map(s => V(s.x, 5, s.z)) : game.beach;
  const b = [...(targets || [])].sort((a, b) => a.distanceTo(c.pos) - b.distanceTo(c.pos))[0];
  if (!b || b.distanceTo(c.pos) > 245) return say('島の砂浜にもっと近づこう');
  const center = game.ops?.bases ? b : game.base.o.position;
  const zone = b.clone().lerp(center, 0.36);
  const yaw = Math.atan2(c.pos.x - center.x, c.pos.z - center.z);
  let n = 0,
    m = 0;
  for (let i = 0; i < 10; i++) {
    const pos = tankSpot(zone, null, 45);
    if (!pos) break;
    poseTank(newCargo('go', pos, yaw, tkN()));
    n++;
  }
  for (let i = 0; i < 500 && m < 30; i++) {
    const x = zone.x + Math.random() * 80 - 40,
      z = zone.z + Math.random() * 70 - 35;
    if (!dryLand(x, z)) continue;
    mkTroop(V(x, landH(x, z), z), 'walk', yaw);
    m++;
  }
  c.unloaded = !!(n + m);
  if (c.unloaded && c.convoy) c.convoy.visible = false;
  say(c.unloaded ? '上陸！ 車両' + n + '両・歩兵' + m + '人' : '別の浜へ移動しよう', 3);
}
function disembark(shore: boolean) {
  if (game.state !== 'play' || game.tEnd || cur().hp <= 0) return;
  const ship = game.P;
  if (cur().sailor && !shore) return leaveSquad();
  if (cur() !== ship && !cur().deck) return;
  if (ship.assemble && ship.merge < 1) return say('合体が終わるまで待とう');
  if (!shore && (ship.dispersed || ship.spacing)) return say('「再合体」で船をつなげてから歩こう');
  let spot = null,
    deck = null;
  if (shore) {
    if (ship.pos.y > 12) return say('着水してから降りよう');
    for (let r = 4; !spot && r <= 220; r += 4)
      for (let i = 0; i < 64; i++) {
        const a = (i * Math.PI) / 32,
          x = ship.pos.x + r * Math.sin(a),
          z = ship.pos.z + r * Math.cos(a);
        if (dryLand(x, z) && landH(x, z) < 18) {
          spot = V(x, landH(x, z), z);
          break;
        }
      }
    if (!spot) return say('岸から220m以内に近づこう');
  } else {
    deck = boardingSpot(ship);
    if (!deck) return say('この船には歩ける甲板がありません');
    spot = ship.o.localToWorld(deck.clone());
  }
  let t = cur();
  if (!t.deck) {
    t = mkTroop(spot, 'walk', ship.yaw);
    t.storedVehicle = game.land;
    t.sailor = true;
    setCls(t, cfg.sol);
    control(t);
  }
  t.deck = deck;
  t.pos.copy(spot);
  t.o.position.copy(spot);
  ship.v = ship.turn = 0;
  game.lastHud = '';
  view();
  say(shore ? '上陸！ 「船へ」で戻れるよ' : '甲板を歩こう！ 「艦内」から中にも入れるよ');
}
$('deckWalk').onclick = () => disembark(false);
$('ashore').onclick = () => disembark(true);
$('disperse').onclick = () => {
  const s = game.P;
  if (game.state !== 'play' || game.tEnd || cur() !== s || !s.assemble || s.hp <= 0) return;
  s.dispersed = !s.dispersed;
  say(s.dispersed ? '10隻、散開！ 離れたまま砲撃できるよ' : '親船に集合！ もう一度合体するよ');
};
$('crawl').onclick = () => {
  const t=cur();
  if (game.state !== 'play' || !t.troop || !t.me || game.tEnd || t.hp <= 0) return;
  t.prone = !t.prone;
  say(t.prone ? 'ほふく前進！ 前後のボタンで進もう' : '立ち上がったよ');
};
export function commandHud() {
  const s = cur(),
    units = game.troops.length + game.atanks.length;
  const crawl=$('crawl');
  crawl.hidden = !s.troop || !s.me || s.hp<=0 || !!game.tEnd;
  const posture = s.prone ? '立つ' : '伏せる';
  if(crawl.textContent!==posture) crawl.textContent=posture;
  $('landArmy').hidden =
    s !== game.P || s.stat.kind !== 'assault' || s.unloaded || !(game.ops?.bases || game.ops?.mode === 'lab' || cfg.game === 'base');
  $('infantry').hidden =
    !!game.IB ||
    !(game.ops?.bases || game.ops?.mode === 'lab' || cfg.game === 'base') ||
    !(s === game.P || game.riding) ||
    !game.troops.length;
  const label = s.troop ? '船へ' : '歩兵操作';
  if ($('infantry').textContent !== label) $('infantry').textContent = label;
  $('orders').hidden = !units;
  const aboard = s === game.P && s.ship && !s.stat.boat && !s.sub && s.hp > 0;
  const split = $('disperse');
  split.hidden = !aboard || !s.assemble || !!game.tEnd;
  const action = s.dispersed ? '再合体' : '散開';
  if (split.textContent !== action) split.textContent = action;
  const walkable = aboard && !game.IB && !game.tankCount && !game.airCount && !game.ES;
  $('deckWalk').hidden = !walkable && !s.sailor;
  const deckLabel = s.sailor ? '船へ' : '甲板を歩く';
  if ($('deckWalk').textContent !== deckLabel) $('deckWalk').textContent = deckLabel;
  $('ashore').hidden = !walkable && !s.deck;
  $('inside').hidden = !aboard && !s.deck;
  if (s.sailor) $('infantry').hidden = true;
}
$('landArmy').onclick = landArmy;
$('infantry').onclick = infantry;
$('orders').onchange = () => {
  game.order = $('orders').value;
  for (const t of [...game.troops, ...game.atanks]) t.dt = 0;
  say('部隊に命令！ ' + (game.order || '自由行動'));
};
