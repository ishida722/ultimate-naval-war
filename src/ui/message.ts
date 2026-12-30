import { $ } from '../core/util';
import { game } from '../game/state';

export function say(t, s = 1.7) {
  $('msg').textContent = t;
  $('msg').classList.add('on');
  game.msgT = s;
}
