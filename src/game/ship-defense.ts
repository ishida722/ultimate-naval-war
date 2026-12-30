import { abs, atan2, wrap } from '../core/util';
import { SHELL } from '../data/rules';
import { GUNS } from '../data/custom';
import { ac, master } from '../audio/sound';
import { game } from './state';
import { lead } from './shots';
import { subTorps } from './submarine';
import { lzPts, zap } from './laser';
import { aimGuns, salvo } from './ship-motion';

// 遠隔操作の間は、自分の船が近くの敵艦を自動で撃つ
export function shipGuard(dt) {
  const c = game.P;
  if (!(c.hp > 0) || game.tEnd) return;
  if (c.sub) {
    let e = null,
      d = 480;
    for (const a of game.foes) {
      const q = a.pos.distanceTo(c.pos);
      if (q < d && abs(wrap(atan2(-(a.pos.x - c.pos.x), -(a.pos.z - c.pos.z)) - c.yaw)) < 1.2) {
        d = q;
        e = a;
      }
    }
    if ((c.auto = (c.auto || 0) - dt) <= 0 && e) {
      c.auto = 9;
      subTorps(c, 1, 34, atan2(-(e.pos.x - c.pos.x), -(e.pos.z - c.pos.z)), e);
    }
    return;
  }
  let e = null,
    d = 600;
  for (const a of game.foes) {
    const q = a.pos.distanceTo(c.pos);
    if (q < d) {
      d = q;
      e = a;
    }
  }
  if (!e) return;
  const at = lead(c.pos, e, SHELL);
  aimGuns(c, at, dt);
  if (GUNS[c.stat.gun]?.laser) {
    if ((c.auto = (c.auto || 0) - dt) < -1.6) c.auto = 2.2;
    if (c.auto < 0) lzPts(c).forEach((p, i) => zap(c, i, p, at, 26, dt, true));
    return;
  }
  if ((c.auto = (c.auto || 0) - dt) <= 0)
    c.auto = salvo(c, at, true, c.turrets.length === 1 && c.turrets[0].xs.length === 1 ? 14 : 5, 0.008)
      ? c.stat.gun === 'mg'
        ? 0.5
        : 2.2
      : 0.3;
}
// 急降下爆撃: 上昇して敵の上に回り、真下に近い角度で突っ込んで投下し、引き起こす
export function siren(v, up) {
  if (!ac) return;
  const t = ac.currentTime,
    o = ac.createOscillator(),
    g = ac.createGain(),
    f = ac.createBiquadFilter();
  o.type = up ? 'sawtooth' : 'triangle';
  f.type = 'lowpass';
  f.frequency.value = 1700;
  o.frequency.setValueAtTime(up ? 260 : 190, t);
  o.frequency.exponentialRampToValueAtTime(up ? 880 : 420, t + 2.1);
  o.frequency.exponentialRampToValueAtTime(up ? 420 : 200, t + 3);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(v, t + 0.5);
  g.gain.setValueAtTime(v, t + 1.9);
  g.gain.exponentialRampToValueAtTime(0.001, t + 3);
  o.connect(f).connect(g).connect(master);
  o.start(t);
  o.stop(t + 3.05);
}
