import { valid, saved } from './spray';
import { session, type GameLink } from './session';
import { Battle } from './battle';
import { draw } from './draw';

// 1Pだけが戦況を計算する。2Pから受け取るのは移動先と援護の合図だけ。
export function command(b: Battle, msg: unknown) {
  if (typeof msg === 'string' && msg.startsWith('ink:') && valid(msg.slice(4)) && !b.wingInk)
    b.wingInk = msg.slice(4);
  else if (msg === 'pulse') b.assist();
  else if (Array.isArray(msg) && msg.length === 2 && msg.every(Number.isFinite)) {
    const [x, y] = msg;
    if (x >= 0 && x <= 1000 && y >= 0 && y <= 600) b.destination = { x, y };
  }
}

export function broadcast(link: GameLink, b: Battle) {
  if (!link.open || (!b.result && link.buffered > 64000)) return;
  // 工房で付けた名前や端末の保存データは送らない。
  const { grid, middle, top, color } = b.design;
  link.send(
    JSON.stringify({
      ...b,
      design: { grid, middle, top, color },
      player: b.units.indexOf(b.player),
      wing: b.units.indexOf(b.wing!),
    }),
  );
}

function copilot(
  root: HTMLElement,
  link: GameLink,
  bg: HTMLCanvasElement,
  exit: () => void,
  signal: AbortSignal,
) {
  root.innerHTML =
    '<header><button id="quit">退出</button><strong id="task">合流中…</strong><span id="life"></span></header><main><canvas id="arena" width="1200" height="720"></canvas></main><footer><button id="pulse">援護</button></footer>';
  const arena = root.querySelector('canvas')!,
    ctx = arena.getContext('2d')!;
  const pulse = root.querySelector<HTMLButtonElement>('#pulse')!;
  root.querySelector<HTMLButtonElement>('#quit')!.onclick = exit;
  const send = (v: unknown) => {
    if (link.open) link.send(JSON.stringify(v));
  };
  pulse.onclick = () => send('pulse');
  const aim = (e: PointerEvent) => {
    const r = arena.getBoundingClientRect();
    send([
      Math.round((1000 * (e.clientX - r.left)) / r.width),
      Math.round((600 * (e.clientY - r.top)) / r.height),
    ]);
  };
  arena.onpointerdown = aim;
  arena.onpointermove = e => {
    if (e.buttons) aim(e);
  };
  window.addEventListener(
    'keydown',
    e => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) pulse.click();
      }
    },
    { signal },
  );
  let sent = false;
  return (s: any) => {
    if (
      !s ||
      !Array.isArray(s.units) ||
      s.units.length > 1000 ||
      !s.design ||
      !Array.isArray(s.fx) ||
      s.fx.length > 3000
    )
      throw Error();
    if (s.result) {
      root.querySelector('#task')!.textContent = String(s.result).slice(0, 40);
      pulse.disabled = true;
      return;
    }
    const b = Object.setPrototypeOf(s, Battle.prototype) as Battle;
    b.player = s.units[s.player];
    b.wing = s.units[s.wing];
    if (!sent && b.wing && Number.isInteger(b.wing.kind) && b.wing.kind >= 0 && b.wing.kind <= 13) {
      sent = true;
      send('ink:' + saved(b.wing.kind));
    }
    draw(ctx, b, bg);
    root.querySelector('#task')!.textContent = '2P ・ ' + b.objective;
    root.querySelector('#life')!.textContent = b.wing
      ? 'HP ' + Math.ceil(b.wing.hp)
      : '復帰 ' + Math.ceil(b.respawn);
    if (b.mode === 5) root.querySelector('#life')!.textContent = '1P ' + b.player.hp + '　2P ' + b.wing.hp;
    pulse.disabled = !b.wing || b.nova > 0;
    pulse.textContent =
      (b.mode === 5 ? '2P 拡散弾' : '援護 ・ 衝撃波と旗艦の盾回復') + (b.nova ? ' ' + Math.ceil(b.nova) : '');
  };
}

export function lobby(
  root: HTMLElement,
  duel: boolean,
  bg: HTMLCanvasElement,
  exit: () => void,
  launch: (link: GameLink) => void,
  input: (v: unknown) => void,
  crew?: {
    guest: (link: GameLink, signal: AbortSignal) => (msg: unknown) => void;
    failed: (message: string) => void;
    ready: boolean;
    prepare: () => void;
  },
) {
  let attempt: AbortController | undefined;
  root.innerHTML = `<article><button id="cancel">← 編成</button><h2>2人で宇宙戦</h2>
  <p>${duel ? '友だちと対戦！ 同じ機体で1対1。赤い輪が2P、青い輪が1P。タップで移動して拡散弾を撃とう！' : '1P が作戦と旗艦を選んで部屋を作り、2P が合言葉を入れると出撃！ 2P は緑の輪の護衛機を動かし、援護で敵を攻撃して旗艦の盾を回復できます。'}</p>
  <p>接続に PeerJS のサービスを使います。機体の塗装は相手にも見えます。直接通信で相手に IP アドレスが伝わることがあります。合言葉は知っている友だちだけに教えてね。</p>
  <button id="host">部屋を作る</button> <input id="code" placeholder="数字8けた" aria-label="合言葉" maxlength="8" inputmode="numeric"> <button id="join">参加</button>
  <p id="connection" role="status"></p></article>`;
  const button = (id: string) => root.querySelector<HTMLButtonElement>('#' + id)!;
  const status = root.querySelector<HTMLElement>('#connection')!;
  if (crew) {
    root.querySelector('h2')!.textContent = '海・空・陸　2人で出撃';
    const notes = root.querySelectorAll('p');
    notes[0].textContent =
      '1P が遊び方を選んで部屋を作り、2P が合言葉を入れると出撃！ 2P は合流後に別の乗り物を選べます。「同乗」なら1Pの乗り物で攻撃を担当します。';
    notes[1].textContent =
      'PeerJS で接続し、ゲームの映像を送ります。相手に IP アドレスが伝わることがあります。合言葉は知っている友だちだけに教えてね。';
    if (!crew.ready) {
      button('host').disabled = true;
      status.textContent = '部屋を作るには、編成で大和かビスマルクを選んでね。';
    }
  }
  // 通信ライブラリだけ先に読み込み、接続はボタンを押してから。
  void import('peerjs').catch(() => {});
  let busy = false;
  button('cancel').onclick = exit;
  async function connect(host: boolean) {
    if (busy) return;
    const code = host
      ? String((crypto.getRandomValues(new Uint32Array(1))[0] % 90000000) + 10000000)
      : root.querySelector<HTMLInputElement>('#code')!.value.trim();
    if (!/^\d{8}$/.test(code)) {
      status.textContent = '数字8けたの合言葉を入れてね';
      return;
    }
    busy = true;
    const controller = attempt = new AbortController();
    const {signal} = controller;
    let playing = false;
    const field = root.querySelector<HTMLInputElement>('#code')!;
    field.disabled = true;
    function fail(message = 'つながりませんでした。もう一度試してね。') {
      if (signal.aborted) return;
      controller.abort();
      if (!playing && !host) {
        busy = field.disabled = button('join').disabled = false;
        button('host').disabled = !!crew && !crew.ready;
        status.textContent = message;
        return;
      }
      if (crew) return crew.failed(message);
      exit();
      root.innerHTML = '<article><p></p><button id="cancel">編成へ</button></article>';
      root.querySelector('p')!.textContent = message;
      button('cancel').onclick = exit;
    }
    status.textContent = host ? '部屋を作っています…' : '部屋を探しています…';
    button('join').disabled = button('host').disabled = true;
    let timer = window.setTimeout(() => fail('部屋のサーバーに接続できません。回線を確認してね。'), 20000);
    signal.addEventListener('abort', () => clearTimeout(timer));
    try {
      const { Peer, util } = await import('peerjs');
      if (signal.aborted) return;
      const room = (crew ? 'unw-crew-v1-' : 'unw-space-v1-') + code;
      const options =
        import.meta.env.DEV && import.meta.env.VITE_LOCAL_PEER
          ? { host: '127.0.0.1', port: 9031, secure: false, config: { iceServers: [] } }
          : { config: {
              // PeerJS標準の中継先にTCPでも接続を試し、UDPが使えない回線に対応する。
              iceServers: util.defaultConfig.iceServers.map(server => {
                const urls = [server.urls].flat();
                return { ...server, urls: [...urls, ...urls.filter(url => url.startsWith('turn:') && !url.includes('?'))
                  .map(url => url + '?transport=tcp')] };
              }),
            } };
      const id = Array.from(crypto.getRandomValues(new Uint32Array(4)), x => x.toString(16).padStart(8,'0')).join('');
      const peer = new Peer(host ? room : 'unw-wing-' + id, options);
      let joining = false;
      session(peer, room, host, signal, link => {
        clearTimeout(timer);
        playing = true;
        if (!host) return crew ? crew.guest(link, signal) : copilot(root, link, bg, exit, signal);
        launch(link);
        return input;
      }, fail, () => {
        joining = false;
        status.textContent = '合言葉　' + code + '　／　2Pを待っています';
        clearTimeout(timer);
        timer = window.setTimeout(() => fail('部屋の待ち時間が過ぎました。'), 300000);
        if (crew) requestAnimationFrame(() => setTimeout(() => {
          if (signal.aborted || playing || joining || !root.isConnected) return;
          try {
            crew.prepare();
            status.textContent = '合言葉　' + code + '　／　準備完了！ 2Pを待っています';
          } catch {
            fail('戦場を準備できませんでした。編成に戻ってね。');
          }
        }, 0));
      }, count => {
        status.textContent = host ? '合言葉　' + code + '　／　2Pと接続中…' :
          '友だちの端末と接続中…（' + count + '/3）';
        if (!joining) {
          clearTimeout(timer);
          if (!host) timer = window.setTimeout(() => fail('通信が止まりました。回線を確認して「参加」を押してね。'), 45000);
        }
        joining = true;
      });
    } catch {
      fail();
    }
  }
  button('host').onclick = () => connect(true);
  button('join').onclick = () => connect(false);
  return () => attempt?.abort();
}
