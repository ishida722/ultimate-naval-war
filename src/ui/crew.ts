import { choices, spawnPartner, steer, removePartner, partnerView } from '../game/partner';
import type { DataConnection } from 'peerjs';
import { $, clamp } from '../core/util';
import { game } from '../game/state';
import { cfg } from '../data/config';
import { menu } from './menu';
import { crewView, size } from '../game/loop';
import { lobby } from '../space/link';
import '../space/space.css';

export function openCrew() {
  if ($('space')) return;
  const panel = document.createElement('section');
  panel.id = 'space';
  document.body.append(panel);
  document.body.classList.add('inOrbit');
  let stop: () => void,
    hosting = false,
    prepared = false;
  function prepare() {
    if (prepared) return;
    // 部屋を表示している間は inOrbit によって戦闘の時計が止まる。
    prepared = true;
    $('go').click();
  }
  function exit() {
    stop?.();
    crewView.capture = undefined;
    if (hosting) {
      removePartner();
      size();
    } else if (prepared) {
      prepared = false;
      menu();
    }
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
    if (typeof v === 'string' && v.startsWith('vehicle:')) return spawnPartner(v.slice(8));
    if (game.partner) return steer(v);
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
    prepare();
    hosting = true;
    game.last = performance.now();
    panel.remove();
    document.body.classList.remove('inOrbit');
    link.send(JSON.stringify({ options: choices() }));
    const canvas = document.createElement('canvas'),
      ctx = canvas.getContext('2d')!;
    let sent = 0,
      last = -Infinity,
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
      const light = sent < 3 || link.dataChannel.bufferedAmount > 24000;
      const scale = Math.min(1, (light ? 400 : 720) / Math.max(view.width, view.height));
      const w = Math.max(1, Math.round(view.width * scale)),
        h = Math.max(1, Math.round(view.height * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (game.partner) partnerView(ctx, w, h);
      else {
        ctx.drawImage(view, 0, 0, w, h);
        ctx.drawImage($('over'), 0, 0, w, h);
      }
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
            if (reader.result && link.open && !finished) {
              sent++;
              link.send(
                JSON.stringify({
                  frame: reader.result,
                  independent: !!game.partner,
                  hp: game.partner ? Math.ceil(game.partner.hp) : $('hpN').textContent,
                  weapon: game.partner ? '攻撃' : $('fire').textContent,
                }),
              );
            }
          };
          reader.readAsDataURL(blob);
        },
        'image/jpeg',
        light ? 0.42 : 0.57,
      );
    };
    size();
  }
  function guest(link: DataConnection, signal: AbortSignal) {
    panel.innerHTML = `<header><button id="quit">退出</button><strong id="gunner">2P ・ 映像を待っています</strong></header>
      <div id="vehicleList"></div><main><img id="battleFeed" alt="1Pの戦闘画面"></main>
      <footer><span id="pilotKeys" hidden></span><button id="trigger">攻撃</button></footer>`;
    const image = $('battleFeed') as HTMLImageElement,
      trigger = $('trigger');
    $('quit').onclick = exit;
    const wait = window.setTimeout(() => {
      if (!image.naturalWidth && link.open)
        $('gunner').textContent = '1Pのゲーム画面を開いたままにしてね';
    }, 6000);
    signal.addEventListener('abort', () => clearTimeout(wait));
    image.onload = () => clearTimeout(wait);
    const send = (v: unknown) => {
      if (link.open) link.send(JSON.stringify(v));
    };
    const pad = $('pilotKeys');
    const codes = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyR', 'KeyF'];
    let mask = 0;
    function press(i: number, down: boolean) {
      if (pad.hidden) return;
      mask = down ? mask | (1 << i) : mask & ~(1 << i);
      send(mask);
    }
    const hold = window.setInterval(() => {
      if (mask) send(mask);
    }, 250);
    signal.addEventListener('abort', () => clearInterval(hold));
    window.addEventListener(
      'blur',
      () => {
        mask = 0;
        send(0);
      },
      { signal },
    );
    for (const type of ['keydown', 'keyup'] as const)
      window.addEventListener(
        type,
        e => {
          const i = codes.indexOf(e.code);
          if (i >= 0 && !e.repeat) press(i, type === 'keydown');
        },
        { signal },
      );
    ['前', '後', '左', '右', '上', '下'].forEach((label, i) => {
      const btn = document.createElement('button');
      btn.textContent = label;
      btn.onpointerdown = e => {
        btn.setPointerCapture(e.pointerId);
        press(i, true);
      };
      btn.onlostpointercapture = () => press(i, false);
      pad.append(btn);
    });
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
      if (Array.isArray(msg?.options)) {
        const list = $('vehicleList');
        list.replaceChildren();
        for (const name of ['同乗', ...msg.options.slice(0, 8)]) {
          if (typeof name !== 'string' || name.length > 24) continue;
          const btn = document.createElement('button');
          btn.textContent = name;
          btn.onclick = () => {
            if (name === '同乗') list.hidden = true;
            else send('vehicle:' + name);
          };
          list.append(btn);
        }
        return;
      }
      if (typeof msg?.end === 'string') {
        release();
        trigger.disabled = true;
        $('gunner').textContent = msg.end.slice(0, 80);
        return;
      }
      if (typeof msg?.frame !== 'string' || !msg.frame.startsWith('data:image/jpeg;base64,')) throw Error();
      image.src = msg.frame;
      if (msg.independent) {
        pad.hidden = false;
        $('vehicleList').hidden = true;
      }
      $('gunner').textContent = '2P ・ ドラッグでねらう　HP ' + String(msg.hp).slice(0, 20);
      trigger.textContent = String(msg.weapon).slice(0, 18) + '（長押し）';
    };
  }
  stop = lobby(panel, false, null, exit, host, input, {
    guest,
    prepare: () => { if (game.state === 'menu') prepare(); },
    failed,
    ready: cfg.game !== 'front' || !!cfg.frontShip,
  });
}
