import { Battle, fleet, missions, skills } from './battle';
import { background, draw } from './draw';
import { cfg } from '../data/config';
import { ac, master } from '../audio/sound';
import './space.css';
import { broadcast, command, lobby } from './link';
import type { DataConnection } from 'peerjs';

let mode = 0,
  kind = 0,
  hard = false;
export function openSpace() {
  if (document.querySelector('#space')) return;
  const root = document.createElement('section');
  root.id = 'space';
  document.body.append(root);
  document.body.classList.add('inOrbit');
  const bg = background();
  const abort = new AbortController();
  const keys = new Set<string>();
  let b: Battle | null = null,
    last = 0,
    pointer = -1;
  const get = (id: string) => root.querySelector<HTMLElement>('#' + id)!;
  const design = cfg.designs[cfg.designSlot];
  let stop: (() => void) | undefined,
    link: DataConnection | undefined,
    local = false,
    sent = 0;
  function menu() {
    stop?.();
    stop = undefined;
    link = undefined;
    local = false;
    b = null;
    keys.clear();
    pointer = -1;
    root.innerHTML = `<article>
      <button id="leave">← 海に戻る</button><h2>銀河防衛艦隊</h2>
      <div id="missions"></div><p id="brief"></p>
      <div id="fleet"></div><p id="ability"></p>
      <button id="hard" aria-pressed="${hard}">超激ムズ　${hard ? 'ON' : 'OFF'}</button>
      <small>敵の耐久力と攻撃力が上がり、3秒ごとに隕石が落ちる！</small>
      <p>行きたい場所を押して移動。近くの敵を自動攻撃！<br>小惑星で修理、敵戦艦のそばで乗り込み。工房で作った船も選べるよ。</p>
      <button id="sortie">宇宙へ出撃 ▶</button>
      <div id="duo"><button id="online">2人で通信</button><button id="local">同じPCで2人</button></div>
      <small>同じPCでは 1P は WASD、2P は矢印キーで移動、Enter で援護。</small></article>`;
    const list = (id: string, data: string[][], value: number, select: (i: number) => void) => {
      data.forEach(([name], i) => {
        const btn = document.createElement('button');
        btn.textContent = name + (id === 'fleet' && i === 13 ? '・' + design.name : '');
        btn.setAttribute('aria-pressed', String(i === value));
        btn.onclick = () => {
          select(i);
          menu();
        };
        get(id).append(btn);
      });
    };
    list('missions', missions, mode, i => (mode = i));
    list('fleet', fleet, kind, i => (kind = i));
    get('brief').textContent = missions[mode][1];
    get('ability').textContent = fleet[kind][0] + '　／　' + fleet[kind][1];
    get('hard').onclick = () => {
      hard = !hard;
      menu();
    };
    get('sortie').onclick = start;
    get('online').onclick = () => {
      stop = lobby(
        root,
        bg,
        menu,
        c => {
          link = c;
          start();
        },
        v => {
          if (b) command(b, v);
        },
      );
    };
    get('local').onclick = () => {
      local = true;
      start();
    };
    get('leave').onclick = () => {
      abort.abort();
      root.remove();
      document.body.classList.remove('inOrbit');
    };
  }
  function start() {
    b = new Battle(mode, kind, design, hard);
    if (local || link) b.join();
    sent = 0;
    last = performance.now();
    root.innerHTML = `<header><button id="hangar">編成</button><strong id="mission"></strong><span id="health"></span></header>
      <main><canvas id="arena"></canvas></main>
      <footer><button id="land">着陸 / 乗込</button><button id="drop">降下</button><button id="warp">ワープ</button><button id="skill"></button></footer>`;
    get('hangar').onclick = menu;
    const arena = get('arena') as HTMLCanvasElement;
    arena.width = 1200;
    arena.height = 720;
    const aim = (e: PointerEvent) => {
      const r = arena.getBoundingClientRect();
      if (b) b.aim = { x: ((e.clientX - r.left) * 1000) / r.width, y: ((e.clientY - r.top) * 600) / r.height };
    };
    arena.onpointerdown = e => {
      pointer = e.pointerId;
      arena.setPointerCapture(pointer);
      aim(e);
    };
    arena.onpointermove = e => {
      if (pointer === e.pointerId) aim(e);
    };
    arena.onlostpointercapture = () => (pointer = -1);
    for (const a of ['land', 'drop', 'warp', 'skill']) get(a).onclick = () => b?.act(a);
    render();
  }
  function render() {
    if (!b) return;
    draw((get('arena') as HTMLCanvasElement).getContext('2d')!, b, bg);
    get('mission').textContent = (hard ? '超激ムズ ・ ' : '') + b.objective;
    get('health').textContent = 'HP ' + Math.ceil(Math.max(0, b.player.hp)) + '　盾 ' + Math.ceil(b.shield);
    const btn = (id: string, name: string, cd: number) => {
      const a = get(id) as HTMLButtonElement;
      a.textContent = name + (cd > 0 ? ' ' + Math.ceil(cd) : '');
      a.disabled = cd > 0;
    };
    btn('skill', kind === 1 ? '発艦 ' + b.ammo : kind === 9 && b.robot ? '戻る' : skills[kind], b.skill);
    btn('drop', '降下', b.drop);
    btn('warp', 'ワープ', b.warp);
    btn('land', b.docked ? '離陸' : '着陸 / 乗込', 0);
    if (b.wing) {
      get('health').textContent =
        '1P ' +
        Math.ceil(Math.max(0, b.player.hp)) +
        ' 盾' +
        Math.ceil(b.shield) +
        ' / 2P ' +
        (b.wing.hp > 0 ? Math.ceil(b.wing.hp) : '復帰中') +
        (local ? ' 援護' + Math.ceil(b.nova) : '');
    }
    if (b.result) {
      const result = b.result;
      b = null;
      keys.clear();
      pointer = -1;
      root.insertAdjacentHTML(
        'beforeend',
        '<aside><h2>' +
          result +
          '</h2><button id="retry">もう一度</button> <button id="choose">編成へ</button></aside>',
      );
      get('retry').onclick = start;
      get('choose').onclick = menu;
    }
  }
  const actions = { Space: 'skill', KeyE: 'warp', KeyG: 'drop', KeyR: 'land' };
  for (const type of ['keydown', 'keyup'] as const)
    window.addEventListener(
      type,
      e => {
        if (b && local && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.code)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (type === 'keyup') keys.delete(e.code);
          else {
            keys.add(e.code);
            if (e.code === 'Enter' && !e.repeat) b.assist();
          }
          return;
        }
        if (!b || (!actions[e.code] && !['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Escape'].includes(e.code))) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        if (type === 'keyup') {
          keys.delete(e.code);
          return;
        }
        if (e.code === 'Escape') return menu();
        keys.add(e.code);
        if (!e.repeat && actions[e.code]) b.act(actions[e.code]);
      },
      { capture: true, signal: abort.signal },
    );
  window.addEventListener('blur', () => keys.clear(), { signal: abort.signal });
  function tick(now: number) {
    if (!root.isConnected) return;
    if (b && !document.hidden && (!link || link.open)) {
      if (local && b.wing) {
        const x = +keys.has('ArrowRight') - +keys.has('ArrowLeft'),
          y = +keys.has('ArrowDown') - +keys.has('ArrowUp');
        if (x || y) b.destination = { x: b.wing.x + x * 18, y: b.wing.y + y * 18 };
      }
      const dx = +keys.has('KeyD') - +keys.has('KeyA'),
        dy = +keys.has('KeyS') - +keys.has('KeyW');
      if (dx || dy) b.aim = { x: b.player.x + dx * 14, y: b.player.y + dy * 14 };
      const cd = b.player.cd;
      b.step(Math.min(0.06, Math.max(0, (now - last) / 1000)));
      if (link && (now - sent >= 65 || b.result)) {
        broadcast(link, b);
        sent = now;
      }
      if (ac && master && b.player.cd > cd) {
        const osc = ac.createOscillator(),
          g = ac.createGain(),
          t = ac.currentTime;
        osc.frequency.value = 780;
        osc.frequency.exponentialRampToValueAtTime(110, t + 0.08);
        g.gain.value = 0.045;
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        osc.connect(g).connect(master);
        osc.start();
        osc.stop(t + 0.09);
      }
      render();
    }
    last = now;
    requestAnimationFrame(tick);
  }
  menu();
  requestAnimationFrame(tick);
}
