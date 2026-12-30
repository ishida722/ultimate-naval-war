import { random, rnd } from '../core/util';
import { cfg } from '../data/config';
import { cam } from '../render/scene';
import { game } from '../game/state';
import { speak } from '../game/radio';

// 客船の汽笛
export function horn(p) {
  if (!ac || game.state !== 'play') return;
  const t = ac.currentTime,
    g = ac.createGain(),
    f = ac.createBiquadFilter(),
    v = 0.2 / (1 + cam.position.distanceTo(p) / 260);
  f.type = 'lowpass';
  f.frequency.value = 900;
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(v, t + 0.12);
  g.gain.setValueAtTime(v, t + 1.7);
  g.gain.exponentialRampToValueAtTime(0.001, t + 2.5);
  f.connect(g).connect(master);
  for (const a of [110, 138.6, 165, 220]) {
    const o = ac.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = a;
    o.detune.value = rnd(-6, 6);
    o.connect(f);
    o.start();
    o.stop(t + 2.6);
  }
}

/* ---------- 音: すべてその場で合成する ---------- */
export let ac, master, eng;
let speechReady = false;
export function initAudio() {
  if (cfg.radio === 'voice' && !speechReady) {
    speechReady = true;
    speak(' ');
  }
  if (ac) {
    ac.resume();
    return;
  }
  try {
    ac = new (window.AudioContext || (window as any).webkitAudioContext)();
    master = ac.createDynamicsCompressor();
    const g = ac.createGain();
    g.gain.value = game.muted ? 0 : 0.8;
    master.connect(g).connect(ac.destination);
    master.vol = g;
    const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
      d = b.getChannelData(0);
    let l = 0;
    for (let i = 0; i < d.length; i++) {
      l = (l + 0.02 * (random() * 2 - 1)) / 1.02;
      d[i] = l * 3.2;
    }
    ac.brown = b;
    const w = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
      e = w.getChannelData(0);
    for (let i = 0; i < e.length; i++) e[i] = random() * 2 - 1;
    ac.white = w;
    const s = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      v = ac.createGain();
    s.buffer = b;
    s.loop = true;
    f.type = 'lowpass';
    v.gain.value = 0;
    s.connect(f).connect(v).connect(master);
    s.start();
    const q = ac.createOscillator(),
      h = ac.createBiquadFilter(),
      e2 = ac.createGain();
    q.type = 'sawtooth';
    q.frequency.value = 80;
    h.type = 'lowpass';
    h.frequency.value = 420;
    e2.gain.value = 0;
    q.connect(h).connect(e2).connect(master);
    q.start();
    eng = { f, v, q, e2 };
  } catch {
    ac = null;
  }
}
export function burst(buf, f0, f1, len, vol) {
  const s = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain(),
    t = ac.currentTime;
  s.buffer = buf;
  f.type = 'lowpass';
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  s.connect(f).connect(g).connect(master);
  s.start(t, random());
  s.stop(t + len);
}
function thump(f, len, vol) {
  const o = ac.createOscillator(),
    g = ac.createGain(),
    t = ac.currentTime;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(22, t + len);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(master);
  o.start();
  o.stop(t + len);
}
let lastS = {};
export function boom(p, v, kind) {
  if (!ac || game.state !== 'play') return;
  const n = performance.now();
  if (n - (lastS[kind] || 0) < 45) return;
  lastS[kind] = n;
  v *= 1 / (1 + cam.position.distanceTo(p) / 220);
  if (v < 0.015) return;
  if (kind === 'gun') {
    burst(ac.brown, 1800, 90, 1.3, v * 1.5);
    burst(ac.white, 2600, 300, 0.16, v * 0.5);
    thump(95, 0.5, v);
  } else if (kind === 'drop') burst(ac.white, 900, 200, 0.18, v * 0.4);
  else if (kind === 'mg') burst(ac.white, 3200, 500, 0.09, v * 0.5);
  else if (kind === 'splash') burst(ac.white, 1500, 300, 0.7, v * 0.6);
  else {
    burst(ac.brown, 900, 60, 2, v * 2);
    thump(70, 0.8, v);
  }
}
