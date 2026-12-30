import * as T from 'three';
import { PI, V, cos, hypot, max, random, sin } from '../core/util';
import { cfg } from '../data/config';
import { clock } from '../render/scene';
import { paint } from '../render/textures';
import { sea } from '../render/sea';
import { skin } from '../render/materials';
import { Kit } from '../models/kit';
import { boom } from '../audio/sound';
import { cur, game } from '../game/state';
import { say } from '../ui/message';
import { mkShip } from '../game/spawn';
import { finish } from '../game/damage';

/* ---------- 旗取り合戦 ---------- */
export const GOAL = 3;
function mkFlag(x, z, own) {
  const o = new T.Group(),
    k = new Kit(),
    c = own ? '#2f7fd0' : '#d0343c',
    ln = [];
  k.cyl(0, 0.5, 0, 9, 9.6, 1.5, '#59636a');
  k.cyl(0, 1.35, 0, 8.4, 8.4, 0.25, c);
  k.cyl(0, 1.55, 0, 6.4, 6.4, 0.12, '#e8ece9');
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    k.cyl(cos(a) * 9.3, 0.6, sin(a) * 9.3, 1, 1, 1.9, i % 2 ? '#e9ebe6' : c);
  }
  k.cyl(0, 2.1, 0, 0.9, 1.3, 1.4, '#3c454a');
  o.add(k.mesh(skin));
  o.position.set(x, 0, z);
  game.world.add(o);
  const g = new T.Group(),
    q = new Kit();
  q.cyl(0, 8.5, 0, 0.2, 0.28, 17, '#e4e6e2');
  q.add(new T.SphereGeometry(0.55, 12, 8), '#e2b93b', 0, 17.3, 0);
  const t = paint(256, 160, (x, w, h) => {
    x.fillStyle = c;
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff';
    x.fillRect(0, 0, w, 12);
    x.fillRect(0, h - 12, w, 12);
    x.beginPath();
    if (own) {
      for (let i = 0; i < 10; i++) {
        const a = (i * PI) / 5 - PI / 2,
          e = i % 2 ? 21 : 50;
        x.lineTo(w / 2 + cos(a) * e, h / 2 + sin(a) * e);
      }
    } else {
      x.moveTo(w / 2, h / 2 - 50);
      x.lineTo(w / 2 + 52, h / 2);
      x.lineTo(w / 2, h / 2 + 50);
      x.lineTo(w / 2 - 52, h / 2);
    }
    x.fill();
  });
  const cg = new T.PlaneGeometry(10.5, 6.6, 14, 4).translate(5.4, 13.2, 0),
    cloth = new T.Mesh(
      cg,
      new T.MeshStandardMaterial({
        map: t,
        side: T.DoubleSide,
        roughness: 0.8,
        emissive: new T.Color(c).multiplyScalar(0.22),
      }),
    );
  cloth.castShadow = true;
  cloth.frustumCulled = false;
  g.add(q.mesh(skin), cloth);
  game.world.add(g);
  return {
    own,
    home: V(x, 0, z),
    pos: V(x, 0, z),
    by: null,
    drop: 0,
    o,
    g,
    cloth,
    tex: t,
    x0: cg.attributes.position.array.slice(),
  };
}
const near = (u, p, d = 26) =>
  hypot(u.pos.x - p.x, u.pos.z - p.z) < (u.ship ? max(d, u.L * 0.45 + 9) : d) && (!(u === game.craft) || u.pos.y < 50);
export const flagHome = f => {
    f.by = null;
    f.drop = 0;
    f.pos.copy(f.home);
  },
  atHome = f => !f.by && f.pos.distanceTo(f.home) < 1;
function dropFlag(f) {
  f.by = null;
  f.drop = 15;
  f.pos.y = 0;
}
function mkThief(i) {
  const z = game.FL.foe.home.z,
    e = mkShip('パトロールボート', true, i ? 70 : -70, z + 30, PI);
  e.thief = true;
  e.max = e.hp = 70;
  game.foes.push(e);
}
export function setFlags(d) {
  game.base.hp = 0;
  game.FL = {
    own: mkFlag(0, 615, true),
    foe: mkFlag(0, -250, false),
    s: [0, 0],
    n: cfg.diff === 'god' ? 4 : cfg.diff === 'max' ? 3 : cfg.diff === 'hard' ? 2 : 1,
    wait: [],
  };
  for (let i = 0; i < game.FL.n; i++) game.FL.wait.push(cfg.diff === 'easy' ? 16 : 8 + i * 9);
}
// 敵のボートの行き先: 旗を取り、自分の陣地へ持ち帰る
export function thiefTo(e) {
  const f = game.FL.own;
  return f.by === e ? game.FL.foe.home : f.pos;
}
function point(i) {
  if (game.tEnd || game.state !== 'play') return;
  game.FL.s[i]++;
  flagHome(i ? game.FL.own : game.FL.foe);
  game.lastHud = '';
  if (game.FL.s[i] >= GOAL) finish(!i, 1);
  else say(i ? `旗を持ち帰られた。${game.FL.s[0]}対${game.FL.s[1]}` : `得点！ ${game.FL.s[0]}対${game.FL.s[1]}`, 2.6);
}
export function stepFlags(dt) {
  if (!game.FL) return;
  const me = cur(),
    { own, foe } = game.FL,
    alive = me.hp > 0 && !game.tEnd;
  for (const f of [own, foe])
    if (f.by && (f.by.hp <= 0 || (f === foe && f.by !== me))) {
      f.by.hp <= 0 && f === own
        ? say('敵のボートを撃破！ 旗に触れると取り戻せる', 2.4)
        : say('旗を海に落とした。もう一度取りに行こう', 2.4);
      dropFlag(f);
    } else if (!f.by && f.drop > 0 && (f.drop -= dt) <= 0) {
      flagHome(f);
      say(f === own ? '自分の旗が陣地に戻った' : '敵の旗が敵の陣地に戻った');
    }
  if (alive) {
    if (!foe.by && near(me, foe.pos)) {
      foe.by = me;
      say('敵の旗を取った！ 自分の陣地へ戻ろう', 2.6);
      boom(me.pos, 0.5, 'splash');
    } else if (foe.by === me && near(me, own.home, 34)) point(0);
    if (!own.by && !atHome(own) && near(me, own.pos)) {
      flagHome(own);
      say('自分の旗を取り戻した！', 2.2);
    }
  }
  if (!game.tEnd) {
    const th = game.foes.filter(e => e.thief && e.hp > 0);
    while (game.FL.wait.length < game.FL.n - th.length) game.FL.wait.push(cfg.diff === 'easy' ? 18 : 11);
    for (let i = game.FL.wait.length - 1; i >= 0; i--)
      if ((game.FL.wait[i] -= dt) <= 0) {
        game.FL.wait.splice(i, 1);
        mkThief(th.length ? 1 : random() < 0.5 ? 0 : 1);
      }
    for (const e of th) {
      if (!own.by && near(e, own.pos, 17)) {
        own.by = e;
        say('旗を取られた！ 敵のボートを止めよう', 2.8);
      } else if (own.by === e && near(e, foe.home, 24)) {
        point(1);
        break;
      }
    }
  }
  for (const f of [own, foe]) {
    const u = f.by;
    f.o.position.y = sea(f.home.x, f.home.z) * 0.6;
    if (u) {
      f.pos.copy(u.pos);
      const y = u === game.craft ? 1 : u.carrier ? u.H + 1 : u.ship ? (u.stat.boat ? 3 : 9) : u.tank ? 2 : 4,
        z = u === game.craft ? 2 : u.ship && !u.stat.boat ? u.L * 0.3 : u.stat.boat ? u.L * 0.2 : 0;
      f.g.position.copy(u.o.localToWorld(V(0, y / u.o.scale.x, z)));
      f.g.scale.setScalar(u === game.craft ? 0.42 : u.stat.boat ? 0.6 : u.tank ? 0.5 : 1);
      f.g.rotation.y = u.yaw - PI / 2;
      f.pos.y = 0;
    } else {
      f.g.position.set(f.pos.x, sea(f.pos.x, f.pos.z) * 0.6 + (atHome(f) ? 1.6 : -3), f.pos.z);
      f.g.scale.setScalar(1);
      f.g.rotation.y = 0.3;
    }
    const p = f.cloth.geometry.attributes.position,
      t = clock.value * (u ? 9 : 4.5);
    for (let i = 0; i < p.count; i++) {
      const x = f.x0[i * 3],
        k = x / 10.6;
      p.setXYZ(i, x * (1 - 0.03 * k), f.x0[i * 3 + 1] + sin(t - x * 0.5) * 0.18 * k, sin(t - x * 0.62) * 1.05 * k);
    }
    p.needsUpdate = true;
    f.cloth.geometry.computeVertexNormals();
  }
}
