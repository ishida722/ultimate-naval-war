import { colors, saved, dot } from './spray';
import { paint, refreshCustom, hit } from './models';
import { Battle, fleet, missions, skills } from './battle';
import { background, draw } from './draw';
import { cfg } from '../data/config';
import { ac, master } from '../audio/sound';
import './space.css';
import { broadcast, command, lobby } from './link';
import type { DataConnection } from 'peerjs';

let duel = false,
  mode = 0,
  kind = 0,
  hard = false;
export function openSpace() {
  if (document.querySelector('#space')) return;
  const root = document.createElement('section');
  root.id = 'space';
  document.body.append(root);
  document.body.classList.add('inOrbit');
  const bg = background();
  refreshCustom();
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
      <div id="fleet"></div><div id="showcase"><canvas id="shipView" width="680" height="340"></canvas><div><small>指で回転 ・ 3D</small><h3 id="shipName"></h3><p id="ability"></p><small id="stats"></small></div></div>
      <div id="toolsPaint"><button id="spray">スプレー塗装</button><div id="swatches" hidden></div></div>
      <button id="hard" aria-pressed="${hard}">超激ムズ　${hard ? 'ON' : 'OFF'}</button>
      <small>敵の耐久力と攻撃力が上がり、3秒ごとに隕石が落ちる！</small>
      <p>行きたい場所を押して移動。近くの敵を自動攻撃！<br>小惑星で修理、敵戦艦のそばで乗り込み。工房で作った船も選べるよ。</p>
      <button id="sortie">宇宙へ出撃 ▶</button>
      <button id="versus" aria-pressed="${duel}">友だちと1対1　${duel ? 'ON' : 'OFF'}</button>
      <p id="duelInfo">${duel ? '同じ機体でHPは300ずつ。弾をよけて、7発の拡散弾で反撃！ 先に相手を倒すと勝ち。' : '2人で同じ作戦に挑戦しよう！'}</p>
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
    get('shipName').textContent = kind === 13 ? design.name : fleet[kind][0];
    get('ability').textContent = fleet[kind][1];
    const sample = new Battle(4, kind, design);
    get('stats').textContent = 'HP ' + sample.player.hp + '　／　' + skills[kind];
    const view = get('shipView') as HTMLCanvasElement;
    const ctx = view.getContext('2d')!;
    let angle = -0.44,
      drag = 0,
      ink = saved(kind),
      painting = false,
      index = 0,
      wide = false;
    const history: string[] = [];
    const swatches = get('swatches'),
      toggle = get('spray');
    toggle.onclick = () => {
      painting = !painting;
      swatches.hidden = !painting;
      toggle.textContent = painting ? '回転に戻る' : 'スプレー塗装';
      get('showcase').classList.toggle('painting', painting);
      get('showcase').querySelector('small')!.textContent = painting ? 'なぞって塗装' : '指で回転 ・ 3D';
      if (painting) get('showcase').scrollIntoView({ block: 'center' });
    };
    const tool = (name: string, click: () => void) => {
      const el = document.createElement('button');
      el.textContent = name;
      el.onclick = click;
      swatches.append(el);
      return el;
    };
    const labels = ['赤', 'オレンジ', '黄', '緑', '水色', '青', '紫', 'ピンク', '白', '黒'];
    const choices = colors.map((color, i) => {
      const btn = tool('', () => {
        choices[index].setAttribute('aria-pressed', 'false');
        index = i;
        btn.setAttribute('aria-pressed', 'true');
      });
      btn.style.background = color;
      btn.setAttribute('aria-label', labels[i]);
      btn.setAttribute('aria-pressed', String(i === 0));
      return btn;
    });
    const size = tool('細い', () => {
      wide = !wide;
      size.textContent = wide ? '太い' : '細い';
    });
    function saveInk() {
      try {
        localStorage.setItem('unw-paint-' + kind, ink);
      } catch {
        toggle.textContent = '保存できません';
      }
    }
    function remember() {
      history.push(ink);
      if (history.length > 30) history.shift();
    }
    tool('戻す', () => {
      ink = history.pop() ?? ink;
      saveInk();
      preview();
    });
    tool('塗装を消す', () => {
      remember();
      ink = '';
      saveInk();
      preview();
    });
    function spray(e: PointerEvent) {
      const r = view.getBoundingClientRect(),
        uv = hit(kind, (e.clientX - r.x) / r.width, (e.clientY - r.y) / r.height);
      if (!uv) return;
      const point = dot(uv, index + (wide ? 10 : 0));
      if (ink.endsWith(point)) return;
      if (ink.length >= 3000) {
        toggle.textContent = '塗装がいっぱい';
        return;
      }
      ink += point;
      preview();
    }
    function preview() {
      ctx.drawImage(bg, 0, 0, 680, 340);
      ctx.drawImage(paint(kind, design, angle, false, ink), 0, 0, 680, 340);
    }
    preview();
    view.onpointerdown = e => {
      view.setPointerCapture(e.pointerId);
      drag = e.clientX;
      if (painting) {
        remember();
        spray(e);
      }
    };
    view.onlostpointercapture = () => saveInk();
    view.onpointermove = e => {
      if (view.hasPointerCapture(e.pointerId)) {
        if (painting) return spray(e);
        angle += (e.clientX - drag) * 0.02;
        drag = e.clientX;
        preview();
      }
    };

    get('hard').onclick = () => {
      hard = !hard;
      menu();
    };
    get('versus').onclick = () => {
      duel = !duel;
      menu();
    };
    for (const id of ['missions', 'brief', 'hard', 'sortie']) get(id).hidden = duel;
    get('hard').nextElementSibling.toggleAttribute('hidden', duel);
    if (duel) {
      get('stats').textContent = 'HP 300 ・ 拡散弾';
      get('ability').textContent = '1P は青、2P は赤。Space と Enter で拡散弾。';
    }
    get('sortie').onclick = start;
    get('online').onclick = () => {
      stop = lobby(
        root,
        duel,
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
    b = new Battle(duel ? 5 : mode, kind, design, hard);
    b.ink = saved(kind);
    if (local || link) b.join();
    if (local && b.wing) b.wingInk = saved(b.wing.kind);
    sent = 0;
    last = performance.now();
    root.innerHTML = `<header><button id="hangar">編成</button><strong id="mission"></strong><span id="health"></span></header>
      <main><canvas id="arena"></canvas></main>
      <footer><button id="land">着陸 / 乗込</button><button id="drop">降下</button><button id="warp">ワープ</button><button id="skill"></button></footer>`;
    get('hangar').onclick = menu;
    if (duel) for (const id of ['land', 'drop', 'warp']) get(id).hidden = true;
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
    if (b.mode === 5) {
      get('mission').textContent = b.objective;
      get('health').textContent = '1P ' + Math.max(0, b.player.hp) + '　2P ' + Math.max(0, b.wing.hp);
      btn('skill', '1P 拡散弾' + (local ? '　／　2P Enter ' + Math.ceil(b.nova) : ''), b.skill);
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
