import { $ } from './core/util';
import { cfg } from './data/config';
import { initAudio } from './audio/sound';
import { game } from './game/state';
import { launch } from './game/launch';
import { frame, size } from './game/loop';
import { release } from './ui/input';
import { changed, menu } from './ui/menu';

$('go').onclick = () => {
  initAudio();
  launch();
};
$('again').onclick = () => {
  if (game.front) return menu();
  initAudio();
  launch();
};
$('re').onclick = menu;
$('open').onclick = () => {
  if (game.tEnd) return;
  release();
  game.state = 'pause';
  $('menu').hidden = false;
  $('back').hidden = false;
  $('game').hidden = true;
  changed();
};
$('back').onclick = () => {
  const s = { ...cfg };
  $('menu').hidden = true;
  $('back').hidden = true;
  $('game').hidden = false;
  game.state = 'play';
  game.last = performance.now();
};
size();
menu();
$('load').remove();
requestAnimationFrame(frame);
