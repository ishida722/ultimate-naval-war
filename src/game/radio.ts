import { $, random } from '../core/util';
import { cfg } from '../data/config';
import { clock } from '../render/scene';
import { ac, burst } from '../audio/sound';
import { cur, game } from './state';
import { SONAR, hid } from './submarine';

/* ---------- 味方の無線 ---------- */
// 味方がやられそうなときなどに、文字と音声で知らせる。cfg.radio: voice=音声と文字、text=文字だけ、off=なし
export const LINES = {
  low: {
    ship: [
      '被弾が多い！ 沈みそうだ、援護を頼む！',
      '浸水が止まらない！ 助けてくれ！',
      'もう長くはもたない！ 近くの船、来てくれ！',
    ],
    sub: ['水が入ってきた！ 援護を頼む！', '船体がもたない！ 浮上するしかない！'],
    air: [
      '後ろにつかれた！ 誰か追い払ってくれ！',
      'エンジンから煙が出ている！ もたない！',
      '翼をやられた！ 援護を頼む！',
    ],
    tank: ['装甲がもたない！ 援護を頼む！', '囲まれている！ このままだとやられる！'],
    man: ['衛生兵を頼む！', '撃たれた！ 衛生兵、来てくれ！', 'もう動けない！ 衛生兵！'],
  },
  flag: ['旗艦が危ない！ 全艦、旗艦を守れ！'],
  me: {
    ship: ['そちらの船が危ない！ 一度下がれ！'],
    sub: ['船体の損傷が大きい！ 敵から離れろ！'],
    air: ['機体が限界だ！ 空母に戻って修理しろ！'],
    tank: ['その車両は危ない！ 物陰に下がれ！'],
    man: ['傷が深いぞ！ 衛生兵の近くへ行け！'],
  },
  dead: {
    ship: ['総員、船から離れろ！', 'だめだ、沈む…！'],
    sub: ['緊急浮上！ 総員、脱出しろ！'],
    air: ['脱出する！', 'だめだ、落ちる…！'],
    tank: ['車両を捨てて脱出する！'],
    man: ['1人やられた！ 気をつけろ！', '仲間がやられた！ 伏せろ！'],
  },
  kill: {
    ship: ['敵の船を沈めたぞ！', '命中！ 敵の船が沈んでいく！'],
    sub: ['敵の潜水艦を仕留めた！'],
    air: ['敵機を落とした！', '1機撃墜！'],
    tank: ['敵の戦車を止めたぞ！'],
    man: ['1人倒した！', '敵が減ってきた。前に出よう！'],
  },
  ice: ['前方に氷山！ 進路を変えろ！', '氷山が流れてくる！ 気をつけろ！', '目の前に氷山だ！'],
  sonar: ['ソナーに反応！ 近くに潜水艦がいる！'],
  medic: ['衛生兵だ。今行く、待ってろ！', 'こちら衛生兵。すぐに向かう！'],
  heal: ['助かった。まだ戦える！', 'ありがとう。もう大丈夫だ！'],
  fire: ['座標を確認。支援砲撃を開始する！'],
  men: ['増援が降下する！ もう少しだ！'],
};
const kindOf = e =>
  e.troop ? 'man' : e.sub ? 'sub' : e.ship || e.lander ? 'ship' : e.tank || e.robot ? 'tank' : 'air';
export const callName = e => (e.troop || e.ship || e.tank ? e.name : e.name?.includes('ホバー') ? e.name : '味方機');
export function radio(who, list, key, pri = 1, gap = 12) {
  if (cfg.radio === 'off' || game.state !== 'play' || game.tEnd) return;
  const n = clock.value,
    since = n - game.RD.last;
  if (n < (game.RD.key[key] || 0) || since < (pri > game.RD.pri ? 2.4 : 5.5)) return;
  game.RD.key[key] = n + gap;
  game.RD.last = n;
  game.RD.pri = pri;
  const t = list[(random() * list.length) | 0],
    el = $('radio');
  el.firstElementChild.textContent = who;
  el.lastElementChild.textContent = t;
  el.style.top = Math.ceil($('hud').getBoundingClientRect().bottom + 8) + 'px';
  el.classList.add('on');
  game.RD.hide = n + 3.8;
  if (ac && !game.muted) burst(ac.white, 2800, 1500, 0.14, 0.16);
  if (cfg.radio === 'voice' && !game.muted) speak(t, who);
}
export function speak(t, who = '') {
  const S = window.speechSynthesis;
  if (!S || !window.SpeechSynthesisUtterance) return;
  try {
    const v = S.getVoices().filter(v => /^ja/i.test(v.lang));
    if (S.getVoices().length && !v.length) return;
    if (S.speaking) S.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'ja-JP';
    if (v.length) u.voice = v[who.length % v.length];
    u.rate = 1.2;
    u.pitch = 0.7 + ([...who].reduce((a, c) => a + c.charCodeAt(0), 0) % 5) * 0.12;
    u.volume = t.trim() ? 0.9 : 0;
    S.speak(u);
  } catch {}
}
export const hush = () => {
  try {
    window.speechSynthesis?.cancel();
  } catch {}
};
export function radioLow(e) {
  const k = kindOf(e);
  if (e === cur()) return radio('司令部', LINES.me[k], 'me', 3, 20);
  if (e.flag) return radio(e.name, LINES.flag, 'flag', 3, 30);
  e.call = clock.value;
  radio(callName(e), LINES.low[k], 'low' + k, 2, 9);
}
export function radioDead(e, ally) {
  if (e.kaiju || e.base || e === cur()) return;
  const k = kindOf(e);
  if (!e.foe) radio(k === 'man' ? '歩兵部隊' : callName(e), LINES.dead[k], 'dead' + k, 1, k === 'man' ? 16 : 12);
  else if (ally && random() < 0.5)
    radio(k === 'man' ? '歩兵部隊' : game.FT ? '味方の艦隊' : '味方部隊', LINES.kill[k], 'kill' + k, 0, 18);
}
export function stepRadio(dt) {
  if (game.RD.hide && clock.value > game.RD.hide) {
    game.RD.hide = 0;
    $('radio').classList.remove('on');
  }
  if ((game.RD.scan -= dt) > 0) return;
  game.RD.scan = 0.4;
  if (game.RD.hide) $('radio').style.top = Math.ceil($('hud').getBoundingClientRect().bottom + 8) + 'px';
  const c = cur();
  if (c.rl && c.hp > c.max * 0.6) c.rl = 0;
  const s = game.foes.find(
    e =>
      e.sub &&
      !e.rs &&
      hid(e) &&
      [game.P, ...game.pals].some(a => a.ship && a.hp > 0 && a.pos.distanceTo(e.pos) < SONAR),
  );
  if (s) {
    s.rs = 1;
    radio('ソナー担当', LINES.sonar, 'sonar', 2, 25);
  }
}
