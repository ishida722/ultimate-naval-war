import type { DataConnection } from 'peerjs';
import { $, clamp } from '../core/util';
import { game } from '../game/state';
import { cfg } from '../data/config';
import { crewView } from '../game/loop';
import { lobby } from '../space/link';
import '../space/space.css';

export function openCrew() {
  if ($('space')) return;
  const panel = document.createElement('section');
  panel.id = 'space';
  document.body.append(panel);
  document.body.classList.add('inOrbit');
  let stop: () => void,
    hosting = false;
  function exit() {
    stop?.();
    crewView.capture = undefined;
    panel.remove();
    document.body.classList.remove('inOrbit');
  }
  function failed(message: string) {
    exit();
    if (hosting) return;
    panel.innerHTML = '<article><p></p><button>編成へ</button></article>';
    panel.querySelector('p')!.textContent = message;
    panel.querySelector('button')!.onclick = exit;
    document.body.append(panel);
  }
  function input(v: unknown) {
    if (!hosting || game.state !== 'play' || game.tEnd) return;
    if (v === 'fire') game.fireReq = 0.22;
    else if (Array.isArray(v) && v.length === 2 && v.every(Number.isFinite)) {
      game.lookYaw -= clamp(v[0], -300, 300) * 0.005;
      game.pitch = clamp(
        game.pitch - clamp(v[1], -300, 300) * 0.00375,
        game.flying ? -0.75 : -0.3,
        game.flying ? 0.75 : 0.42,
      );
    }
  }
  function host(link: DataConnection) {
    hosting = true;
    panel.remove();
    document.body.classList.remove('inOrbit');
    $('go').click();
    const canvas = document.createElement('canvas'),
      ctx = canvas.getContext('2d')!;
    let last = 0,
      busy = false,
      finished = false;
    // ゲームと照準だけを合成する。端末の画面やカメラは共有しない。
    crewView.capture = now => {
      if (!link.open) return;
      if (game.state === 'menu' || game.state === 'pause' || (finished && game.state === 'play')) return exit();
      if (game.state === 'over') {
        if (!finished) link.send(JSON.stringify({ end: $('endT').textContent }));
        finished = true;
        return;
      }
      if (busy || now - last < 80 || link.dataChannel.bufferedAmount > 96000) return;
      const view = $('view') as HTMLCanvasElement;
      const scale = Math.min(1, 800 / Math.max(view.width, view.height));
      const w = Math.max(1, Math.round(view.width * scale)),
        h = Math.max(1, Math.round(view.height * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.drawImage(view, 0, 0, w, h);
      ctx.drawImage($('over'), 0, 0, w, h);
      last = now;
      busy = true;
      canvas.toBlob(
        blob => {
          if (!blob || !link.open || blob.size > 180000) {
            busy = false;
            return;
          }
          const reader = new FileReader();
          reader.onloadend = () => {
            busy = false;
            if (reader.result && link.open && !finished)
              link.send(
                JSON.stringify({
                  frame: reader.result,
                  hp: $('hpN').textContent,
                  weapon: $('fire').textContent,
                }),
              );
          };
          reader.readAsDataURL(blob);
        },
        'image/jpeg',
        0.62,
      );
    };
  }
  function guest(link: DataConnection, signal: AbortSignal) {
    panel.innerHTML = `<header><button id="quit">退出</button><strong id="gunner">2P ・ 映像を待っています</strong></header>
      <main><img id="battleFeed" alt="1Pの戦闘画面"></main>
      <footer><button id="trigger">攻撃</button></footer>`;
    const image = $('battleFeed') as HTMLImageElement,
      trigger = $('trigger');
    $('quit').onclick = exit;
    const send = (v: unknown) => {
      if (link.open) link.send(JSON.stringify(v));
    };
    let x = 0,
      y = 0,
      timer = 0;
    image.ondragstart = () => false;
    image.onpointerdown = e => {
      image.setPointerCapture(e.pointerId);
      x = e.clientX;
      y = e.clientY;
    };
    image.onpointermove = e => {
      if (!image.hasPointerCapture(e.pointerId)) return;
      send([e.clientX - x, e.clientY - y]);
      x = e.clientX;
      y = e.clientY;
    };
    const release = () => {
      clearInterval(timer);
      timer = 0;
    };
    const shoot = () => {
      if (!timer) {
        send('fire');
        timer = window.setInterval(() => send('fire'), 100);
      }
    };
    trigger.onpointerdown = e => {
      trigger.setPointerCapture(e.pointerId);
      shoot();
    };
    trigger.onlostpointercapture = release;
    window.addEventListener(
      'keydown',
      e => {
        if (e.code === 'Space') {
          e.preventDefault();
          shoot();
        }
      },
      { signal },
    );
    window.addEventListener(
      'keyup',
      e => {
        if (e.code === 'Space') release();
      },
      { signal },
    );
    window.addEventListener('blur', release, { signal });
    signal.addEventListener('abort', release);
    return (msg: any) => {
      if (typeof msg?.end === 'string') {
        release();
        trigger.disabled = true;
        $('gunner').textContent = msg.end.slice(0, 80);
        return;
      }
      if (typeof msg?.frame !== 'string' || !msg.frame.startsWith('data:image/jpeg;base64,')) throw Error();
      image.src = msg.frame;
      $('gunner').textContent = '2P ・ ドラッグでねらう　HP ' + String(msg.hp).slice(0, 20);
      trigger.textContent = String(msg.weapon).slice(0, 18) + '（長押し）';
    };
  }
  stop = lobby(panel, false, null, exit, host, input, {
    guest,
    failed,
    ready: cfg.game !== 'front' || !!cfg.frontShip,
  });
}
