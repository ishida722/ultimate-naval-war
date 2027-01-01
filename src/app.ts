import { briefing } from './modes/story';
import { $ } from './core/util';
import { cfg } from './data/config';
import { initAudio } from './audio/sound';
import { game } from './game/state';
import { launch } from './game/launch';
import { frame, size } from './game/loop';
import { release } from './ui/input';
import { changed, menu } from './ui/menu';

$('go').onclick = () => {
  if (cfg.game === 'front' && !cfg.frontShip) {
    $('tabs').querySelector('[data-t=game]').click();
    $('navalChoice').scrollIntoView({ block: 'center' });
    $('pNaval').querySelector('button').focus({ preventScroll: true });
    return;
  }
  initAudio();
  if (cfg.game === 'story' && !document.body.classList.contains('inOrbit')) return briefing(launch);
  launch();
};
$('again').onclick = () => {
  if (game.front || game.ops?.mode==='world') return menu();
  initAudio();
  if (cfg.game === 'story' && !document.body.classList.contains('inOrbit')) return briefing(launch);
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

$('orbit').onclick = async () => {
  release();
  initAudio();
  const { openSpace } = await import('./space/screen');
  openSpace();
};

$('crew').onclick = async () => {
  release();
  initAudio();
  const { openCrew } = await import('./ui/crew');
  openCrew();
};
