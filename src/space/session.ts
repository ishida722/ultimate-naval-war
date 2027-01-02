import type { DataConnection, Peer } from 'peerjs';

// ゲーム側は同じ通信口を使い続け、切れた経路だけを取り替える。
export interface GameLink {
  readonly open: boolean;
  readonly buffered: number;
  send(data: string): void;
}

export function session(peer: Peer, room: string, host: boolean, signal: AbortSignal,
  ready: (link: GameLink) => (msg: unknown) => void,
  fail: (reason?: string) => void, waiting: () => void, joining: () => void) {
  let current: DataConnection | undefined, remote = '', receive: ReturnType<typeof ready> | undefined;
  let retryUntil = 0, nextDial = 0, nextServer = 0, started = 0, seen = 0, ping = 0;
  const notice = document.createElement('div');
  notice.className = 'connectionNotice';
  notice.role = 'status';
  const channel: GameLink = {
    get open() { return !!current?.open && !signal.aborted; },
    get buffered() { return current?.dataChannel?.bufferedAmount ?? 0; },
    send(data) {
      const link = current;
      if (!link?.open || signal.aborted) return;
      try {
        Promise.resolve(link.send(data)).catch(() => lost(link));
      } catch { lost(link); }
    },
  };

  function lost(link: DataConnection) {
    if (signal.aborted || current !== link) return;
    current = undefined;
    link.close();
    if (!receive) return fail('つながりませんでした。合言葉と通信環境を確認してね。');
    if (!retryUntil) retryUntil = Date.now() + 45000;
    nextDial = Date.now() + 1000;
    notice.textContent = '通信が切れました。自動でつなぎ直しています…';
    document.body.append(notice);
  }

  function attach(link: DataConnection) {
    // 同じ相手の新しい接続だけを受け付ける。古い接続のイベントは無視する。
    if (signal.aborted || (remote && remote !== link.peer) || (current && !receive)) {
      link.close();
      return;
    }
    const old = current;
    current = link;
    old?.close();
    started = Date.now();
    if (!receive) joining();
    link.on('open', () => {
      if (signal.aborted || current !== link) return;
      remote = link.peer;
      seen = Date.now();
      retryUntil = 0;
      notice.remove();
      if (!receive) receive = ready(channel);
    });
    link.on('data', raw => {
      if (signal.aborted || current !== link) return;
      seen = Date.now();
      if (raw === '"@ping"') return;
      if (raw === '"@exit"') return fail('友だちが退出しました。');
      try {
        if (typeof raw !== 'string' || raw.length > (host ? 3100 : 256000)) throw Error();
        receive?.(JSON.parse(raw));
      } catch { fail(); }
    });
    link.on('close', () => lost(link));
    link.on('error', () => lost(link));
  }
  function dial() {
    nextDial = Date.now() + 2500;
    try { attach(peer.connect(room, { serialization: 'binary', reliable: true })); }
    catch { if (!receive) fail(); }
  }
  let opened = false;
  peer.on('connection', link => {
    if (host) attach(link);
    else link.close();
  });
  peer.on('open', () => {
    if (signal.aborted || opened) return;
    opened = true;
    if (host) waiting();
    else dial();
  });
  peer.on('error', err => {
    if (signal.aborted || current?.open || retryUntil || (opened && peer.disconnected)) return;
    fail(err.type === 'peer-unavailable' ? '部屋が見つかりません。合言葉と遊び方を確認してね。' : undefined);
  });
  function check() {
    const now = Date.now();
    if (signal.aborted) return;
    if (retryUntil && now >= retryUntil) return fail('通信が戻りませんでした。もう一度部屋を作ってね。');
    if (peer.disconnected && !peer.destroyed && navigator.onLine && now >= nextServer) {
      nextServer = now + 4000;
      try { peer.reconnect(); } catch { /* サーバー復帰中は次の確認を待つ */ }
    }
    if (current?.open) {
      if (now - seen > 16000) return lost(current);
      if (now - ping > 2500 && channel.buffered < 96000) {
        ping = now;
        channel.send('"@ping"');
      }
    } else if (current && retryUntil && now - started > 9000) lost(current);
    else if (!host && retryUntil && !current && peer.open && navigator.onLine && now >= nextDial) dial();
  }
  const timer = window.setInterval(check, 750);
  window.addEventListener('online', check, { signal });
  signal.addEventListener('abort', () => {
    clearInterval(timer);
    notice.remove();
    // PeerJSの送信処理が終わってから閉じ、通常の退出を通信障害と区別する。
    if (current?.open) {
      try { Promise.resolve(current.send('"@exit"')).catch(() => {}); } catch {}
      setTimeout(() => peer.destroy(), 350);
    } else peer.destroy();
  });
}
