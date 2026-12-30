import * as T from 'three';
import { PI, V, abs, hypot, max, min, toward, wrap } from '../core/util';
import { Kit } from '../models/kit';
import { steel } from '../render/materials';
import { game, key, cur } from '../game/state';
import { say } from '../ui/message';

const X = 96, Y = 5.6;
export function buildLandingPad(base, island) {
  const k = new Kit(), marks = new Kit();
  const z = base.o.position.z;
  base.pad = V(X, Y, z);
  // 地形メッシュを作る前に整地して、建物の横に着陸場を設ける。
  const height = island.h;
  island.h = (x, pz) => {
    const d = max(abs(x - X), abs(pz - z));
    const blend = min(1, max(0, (d - 50) / 20));
    return 5 + (height(x, pz) - 5) * blend;
  };
  k.box(X, Y - 1, 0, 90, 2, 90, '#455566');
  k.box(47, 5.25, 0, 22, 0.6, 10, '#637283');
  const white = '#f1fffa', amber = '#ffd452';
  marks.add(new T.RingGeometry(30, 32, 64), white, X, Y+0.06, 0, -PI/2);
  for (const sign of [-1,1]) {
    marks.box(X + sign * 10, Y+0.06, 0, 5, 0.1, 34, white);
    for (let i = -36; i <= 36; i += 9) {
      marks.box(X + i, Y+0.1, sign*42, 6, 0.2, 1.6, amber);
      marks.box(X + sign*42, Y+0.1, i, 1.6, 0.2, 6, amber);
    }
  }
  marks.box(X, Y+0.06, 0, 20, 0.1, 5, white);
  base.o.add(k.mesh(steel), marks.mesh(new T.MeshBasicMaterial({ vertexColors: true })));
}

export function nearBase(s) {
  const b = game.base;
  return !!b?.pad && b.hp > 0 && s.stat.tower === 'sky' && s.pos.y > 0 &&
    hypot(s.pos.x - b.o.position.x, s.pos.z - b.o.position.z) < 175;
}

// 着陸中は水平移動と下降を分け、格納庫や管制塔の上を通過する。
export function landAtBase(s, dt: number) {
  if (s !== game.P || !game.base?.pad || game.state !== 'play') return false;
  const active = cur() === s;
  if (active && key.rise) {
    if (s.landing) {
      if (s.landing === 'down') s.departing = true;
      s.landing = false;
      say(s.departing ? '離陸！' : '着陸を中止しました');
    }
  }
  if (s.departing) {
    s.pos.y = min(24, s.pos.y + 18 * dt);
    s.departing = s.pos.y < 24;
    s.vel.set(0, s.departing ? 18 : 0, 0);
    s.o.position.copy(s.pos);
    return true;
  }
  if (!s.landing && !key.rise && active && key.sink && nearBase(s)) {
    s.landing = true;
    s.departing = false;
    say('敵基地に着陸します。「上昇」で中止', 3);
  }
  if (!s.landing) return false;
  const pad = game.base.pad;
  const dx = pad.x - s.pos.x, dz = pad.z - s.pos.z;
  const distance = hypot(dx, dz);
  const contact = pad.y + (s.stat.kind === 'workshop' ? 1.2 : 2.9);
  const old = s.pos.clone();
  s.v = s.turn = s.climb = 0;
  if (s.landing !== 'down') {
    const angle = wrap(PI/2 - s.yaw);
    s.yaw += Math.sign(angle) * min(abs(angle), dt * 1.1);
    if (distance > 0.01) {
      if (s.pos.y < 45) s.pos.y = min(45, s.pos.y + 25 * dt);
      else {
        const fraction = min(1, dt * min(56, 6 + distance * 2) / distance);
        s.pos.x += fraction * dx;
        s.pos.z += fraction * dz;
      }
    } else {
      s.pos.y = toward(s.pos.y, contact, dt * min(36, 4 + abs(s.pos.y - contact) * 1.6));
      if (s.pos.y === contact) {
        s.landing = 'down';
        say('敵基地に着陸！「離陸」でまた飛べるよ', 3);
      }
    }
  }
  s.vel.subVectors(s.pos, old).multiplyScalar(1 / max(dt, 0.001));
  s.o.position.copy(s.pos);
  s.o.rotation.set(0, s.yaw, 0);
  return true;
}
