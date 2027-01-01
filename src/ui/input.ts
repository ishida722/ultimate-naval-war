import { $, clamp } from '../core/util';
import { ac, master } from '../audio/sound';
import { game, key } from '../game/state';
import { say } from './message';
import { hush } from '../game/radio';
import { go, swap, view } from '../game/player';

import { carrierDrop } from '../game/transport';
$('dropSquad').onclick = () => carrierDrop(false);
$('dropTank').onclick = () => carrierDrop(true);
import { requestSupport } from '../modes/front';
$('support').onclick = requestSupport;

/* ---------- 操作 ---------- */
// ボタンごとに指を記録するため、前進しながら攻撃できる
function hold(b, k) {
  const ids = new Set(),
    set = () => {
      key[k] = ids.size ? 1 : 0;
      b.classList.toggle('on', !!ids.size);
    };
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    try {
      b.setPointerCapture(e.pointerId);
    } catch {}
    ids.add(e.pointerId);
    if (k === 'fire') game.fireReq = 0.7;
    set();
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
    b.addEventListener(n, e => {
      ids.delete(e.pointerId);
      set();
    });
  b.release = () => {
    ids.clear();
    set();
  };
}
document.querySelectorAll<HTMLElement>('#pad button').forEach(b => hold(b, b.dataset.k));
hold($('fire'), 'fire');
hold($('launch'), 'launch');
hold($('cargo'), 'cargo');
$('cargo').addEventListener('pointerdown', () => (game.cargoReq = 0.7));
hold($('rise'), 'rise');
hold($('sink'), 'sink');
$('launch').addEventListener('pointerdown', () => (game.launchReq = 0.7));
export const release = () => {
  for (const k in key) key[k] = 0;
  document
    .querySelectorAll<HTMLElement>('#pad button,#fire,#launch,#cargo,#rise,#sink')
    .forEach(b => (b as any).release());
};
const MAP = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'fire',
  KeyE: 'launch',
  KeyR: 'rise',
  KeyF: 'sink',
  KeyG: 'cargo',
};
addEventListener('keydown', e => {
  if (game.state !== 'play' || document.body.classList.contains('inOrbit')) return;
  if (!e.repeat && !e.ctrlKey && !e.metaKey && (e.code === 'KeyT' || e.code === 'KeyY'))
    carrierDrop(e.code === 'KeyY');
  if (e.code === 'KeyB' && !e.repeat && !e.ctrlKey && !e.metaKey) requestSupport();
  if (e.code === 'KeyZ' && !e.repeat && !e.ctrlKey && !e.metaKey) $('crawl').click();
  const k = MAP[e.code];
  if (k && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    key[k] = 1;
    if (k === 'fire' && !e.repeat) game.fireReq = 0.7;
    if (k === 'launch' && !e.repeat) game.launchReq = 0.7;
    if (k === 'cargo' && !e.repeat) game.cargoReq = 0.7;
  } else if (!e.repeat && e.code === 'KeyQ') swap();
  else if (!e.repeat && /^Digit[1234]$/.test(e.code)) go(['ship', 'cv', 'air', 'land'][+e.code[5] - 1]);
  else if (!e.repeat && e.code === 'KeyV') $('cam').click();
});
addEventListener('keyup', e => {
  const k = MAP[e.code];
  if (k) {
    key[k] = 0;
    if (game.state === 'play') e.preventDefault();
  }
});
addEventListener('blur', release);
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    release();
    ac?.suspend();
  } else ac?.resume();
});
let drag = null;
const vw = $('view');
vw.addEventListener('pointerdown', e => {
  if (drag) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  vw.setPointerCapture(e.pointerId);
});
vw.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id || game.state !== 'play') return;
  const s = e.pointerType === 'touch' ? 0.0052 : 0.0038;
  game.lookYaw -= (e.clientX - drag.x) * s;
  game.pitch = clamp(
    game.pitch - (e.clientY - drag.y) * s * 0.75,
    game.flying ? -0.75 : -0.3,
    game.flying ? 0.75 : 0.42,
  );
  drag.x = e.clientX;
  drag.y = e.clientY;
});
for (const n of ['pointerup', 'pointercancel'])
  vw.addEventListener(n, e => {
    if (drag?.id === e.pointerId) drag = null;
  });
document.querySelectorAll<HTMLElement>('#modes button').forEach(b => (b.onclick = () => go(b.dataset.m)));
$('cam').onclick = () => {
  game.first = !game.first;
  if (game.land) game.land.sc = false;
  view();
  say(game.first ? '一人称視点' : '三人称視点', 1);
};
$('snd').onclick = () => {
  game.muted = !game.muted;
  if (game.muted) hush();
  $('snd').textContent = game.muted ? '音 OFF' : '音 ON';
  if (ac) master.vol.gain.value = game.muted ? 0 : 0.8;
};
document.querySelectorAll<HTMLElement>('#tools button').forEach(b => b.addEventListener('click', () => b.blur()));
