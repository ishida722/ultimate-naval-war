import { uniformMesh } from '../models/uniform';
import { strike } from '../modes/front';
import { soldier, crawlMesh } from '../models/soldier';
import * as T from 'three';
import { PI, V, abs, atan2, cos, hypot, lerp, max, min, random, rnd, sin } from '../core/util';
import { GRAV, SHELL } from '../data/rules';
import { clock } from '../render/scene';
import { wire } from '../render/materials';
import { Kit } from '../models/kit';
import { boom } from '../audio/sound';
import { landH, solid } from '../world/base';
import { WHITE, fire, smoke, tmp, tv } from '../render/particles';
import { game } from './state';
import { lead, shoot } from './shots';
import { say } from '../ui/message';
import { LINES, callName, radio } from './radio';
import { MEN, dropSpot } from './infantry-ai';
import { aimPoint } from './aim';

/* ---------- 歩兵部隊 ---------- */
const MANHP = 38;
export const TROOPMAX = 20;
export const canopyM = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.85 });
let manG = {};
/* ---------- 兵士の種類 ---------- */
// hp、sp=耐久力と速さの倍率。stop=相手に近づく距離。ai=[連射の数, 間隔, 休み, 1発の威力, 1回の弾の数, ばらつき]。p=自分が操作するときの武器
export const MANC = {
  rifle: {
    n: 'ライフル兵',
    hp: 1,
    sp: 1,
    stop: 46,
    ai: [4, 0.13, [2.6, 5.4], 3, 1, 1],
    p: { cd: 0.12, d: 5, s: 0.006 },
    e: '手榴弾',
    ecd: 6,
    t: '連射できる銃と手榴弾を使う、扱いやすい兵士です。',
  },
  rocket: {
    n: 'ロケット兵',
    hp: 1.05,
    sp: 0.9,
    stop: 60,
    ai: [3, 0.16, [4, 7], 2.4, 1, 1.2],
    p: { cd: 1.7, d: 20, s: 0.003, gun: 1 },
    e: '連続発射',
    ecd: 10,
    t: '爆発するロケットを撃ちます。戦車や、集まっている敵に強い兵士です。',
  },
  shot: {
    n: 'ショットガン兵',
    hp: 1.3,
    sp: 1.18,
    stop: 17,
    ai: [1, 1.2, [1.1, 1.8], 2.6, 6, 1.6],
    p: { cd: 0.72, d: 5.5, s: 0.045, pel: 8, life: 0.15 },
    e: '手榴弾',
    ecd: 6,
    t: '足が速く、近くの敵に強い兵士です。遠くの敵には弾が届きません。',
  },
  mg: {
    n: '機関銃兵',
    hp: 1.25,
    sp: 0.8,
    stop: 52,
    ai: [11, 0.09, [3.4, 6], 2.1, 1, 1.5],
    p: { cd: 0.062, d: 3.7, s: 0.013 },
    e: '手榴弾',
    ecd: 7,
    t: '大量の弾を連射します。動きは少し遅めです。',
  },
  sniper: {
    n: '狙撃兵',
    hp: 0.85,
    sp: 0.95,
    stop: 92,
    ai: [1, 1, [4.4, 7], 15, 1, 0.28],
    p: { cd: 1.35, d: 46, s: 0 },
    e: 'スコープ',
    ecd: 0.4,
    t: '遠くの敵を1発で倒せます。「スコープ」で拡大します。',
  },
  medic: {
    n: '衛生兵',
    hp: 1.1,
    sp: 1.12,
    stop: 44,
    ai: [3, 0.15, [3.6, 6], 2.2, 1, 1.3],
    p: { cd: 0.15, d: 3.6, s: 0.012 },
    e: '回復',
    ecd: 8,
    t: '「回復」で自分と近くの味方を治療します。',
  },
  radio: {
    n: '通信兵',
    hp: 1,
    sp: 1,
    stop: 50,
    ai: [3, 0.14, [3.2, 6], 2.5, 1, 1.2],
    p: { cd: 0.14, d: 4.2, s: 0.009 },
    e: '砲撃支援',
    ecd: 18,
    t: '無線で「砲撃支援」と「増援」を呼びます。',
  },
};
const MIX =
  'rifle rocket medic rifle shot mg radio rifle sniper rifle rocket shot medic rifle mg rifle sniper rocket shot rifle'.split(
    ' ',
  );
// 種類ごとの装備。体の形に武器と荷物を加える
function gear(b, l, c, foe, dk, sk, bk) {
  const st = '#3b4044',
    wd = '#6a4c30';
  if (c === 'rocket') {
    b.cyl(0.24, 1.62, -0.1, 0.085, 0.085, 1.5, foe ? '#6b4a34' : '#5d6640', PI / 2);
    b.cyl(0.24, 1.62, -0.92, 0.11, 0.085, 0.2, st, PI / 2);
    b.cyl(0.24, 1.62, 0.7, 0.085, 0.13, 0.22, st, PI / 2);
    b.cyl(0.24, 1.62, -1.08, 0.01, 0.08, 0.26, '#a33d2c', PI / 2);
    b.box(0.2, 1.47, -0.3, 0.06, 0.2, 0.08, bk);
    for (const q of [-0.12, 0.02, 0.14]) b.cyl(q, 1.45, 0.42, 0.055, 0.055, 0.7, '#7b8357', 0.12);
    return;
  }
  if (c === 'shot') {
    b.box(0.04, 1.3, -0.5, 0.075, 0.11, 0.5, wd);
    b.cyl(0.04, 1.34, -0.95, 0.035, 0.035, 0.62, st, PI / 2);
    b.cyl(0.04, 1.27, -0.88, 0.03, 0.03, 0.45, wd, PI / 2);
    b.box(0, 1.22, -0.2, 0.56, 0.09, 0.06, wd, 0, 0, 0.6);
    for (let i = -3; i < 4; i++) b.cyl(i * 0.065, 1.22 + i * 0.045, -0.24, 0.02, 0.02, 0.09, '#b23a2c');
    return;
  }
  if (c === 'mg') {
    b.box(0.04, 1.3, -0.55, 0.1, 0.16, 0.8, st);
    b.cyl(0.04, 1.34, -1.2, 0.03, 0.03, 0.62, bk, PI / 2);
    for (let i = 0; i < 4; i++) b.cyl(0.04, 1.34, -1 + i * -0.1, 0.05, 0.05, 0.03, st, PI / 2);
    b.box(-0.1, 1.14, -0.55, 0.2, 0.2, 0.22, foe ? '#5b3a2c' : '#4d5638');
    for (const q of [-1, 1]) b.cyl(0.04 + q * 0.09, 1.16, -1.32, 0.012, 0.012, 0.36, bk, 0, 0, q * 0.45);
    b.box(0, 1.26, 0.26, 0.44, 0.6, 0.3, dk);
    return;
  }
  if (c === 'sniper') {
    b.box(0.04, 1.3, -0.5, 0.06, 0.12, 0.66, wd);
    b.cyl(0.04, 1.33, -1.2, 0.018, 0.02, 0.95, bk, PI / 2);
    b.cyl(0.04, 1.33, -1.7, 0.03, 0.03, 0.14, bk, PI / 2);
    b.cyl(0.04, 1.44, -0.55, 0.035, 0.035, 0.36, bk, PI / 2);
    b.cyl(0, 1.73, 0, 0.33, 0.36, 0.03, foe ? '#74503c' : '#5b6440');
    for (let i = 0; i < 9; i++)
      b.box(
        cos(i * 0.7) * 0.24,
        1.45 - (i % 3) * 0.14,
        sin(i * 0.7) * 0.2 + 0.05,
        0.05,
        0.2,
        0.05,
        i % 2 ? '#59633a' : '#7a7a4a',
        i,
        i,
      );
    return;
  }
  b.box(0.04, 1.3, -0.47, 0.064, 0.102, 0.42, bk);
  b.box(0.04, 1.27, -0.21, 0.069, 0.133, 0.15, st, -0.15);
  b.cyl(0.04, 1.32, -0.765, 0.043, 0.043, 0.23, st, PI / 2);
  for (let j=0; j<5; j++) b.box(0.04,1.32,-0.7-j*0.035,0.09,0.032,0.015,bk);
  b.box(0.04,1.36,-0.47,0.04,0.03,0.18,st);
  b.cyl(0.04,1.391,-0.46,0.03,0.03,0.11,bk,PI/2);
  b.cyl(0.04,1.391,-0.517,0.022,0.022,0.006,'#37556a',PI/2);
  b.box(0.04,1.36,-0.853,0.02,0.095,0.016,bk);
  b.cyl(0.04, 1.32, -1.02, 0.018, 0.018, 0.3, bk, PI / 2);
  b.box(0.04, 1.2, -0.5, 0.05, 0.2, 0.08, bk);
  if (c === 'medic') {
    const g = '#1f9c62',
      w = '#f1f3ee';
    b.cyl(0, 1.75, 0, 0.213, 0.213, 0.075, w);
    b.box(0, 1.76, -0.215, 0.05, 0.09, 0.02, g);
    b.box(0, 1.76, -0.215, 0.09, 0.045, 0.02, g);
    b.box(0, 1.26, 0.32, 0.48, 0.5, 0.22, w);
    b.box(0, 1.26, 0.44, 0.1, 0.32, 0.02, g);
    b.box(0, 1.26, 0.44, 0.32, 0.1, 0.02, g);
    for (const q of [-1, 1]) b.box(q * 0.305, 1.42, -0.08, 0.165, 0.1, 0.2, w, 0.5);
  }
  if (c === 'radio') {
    b.box(0, 1.3, 0.34, 0.42, 0.56, 0.26, '#4a5149');
    b.box(0, 1.46, 0.48, 0.3, 0.14, 0.02, '#aeb6a8');
    for (const q of [-0.09, 0.05]) b.cyl(q, 1.32, 0.48, 0.03, 0.03, 0.03, bk, PI / 2);
    b.cyl(0.17, 2.2, 0.36, 0.008, 0.014, 1.5, bk, 0.1);
    b.box(-0.2, 1.68, -0.03, 0.06, 0.14, 0.1, bk);
    b.cyl(-0.24, 1.5, 0.14, 0.012, 0.012, 0.36, bk, 0.5);
  }
}
export function setCls(t, c) {
  t.cls = c;
  t.k = MANC[c];
  t.name = t.k.n;
  t.hp = t.max = MANHP * t.k.hp;
  const kit = manKit(t.foe, c);
  t.o.children[0].geometry = t.me ? kit.crawl() : kit.b;
  t.o.children[0].updateMorphTargets();
  t.sup = rnd(9, 16);
}
// 銃を撃つ。mh=歩兵に当たったときの威力
export function manShot(t, from, at, d, mh, spr, own, gun?, life?, rad?) {
  shoot(from, at, own, d, !!gun, spr, t);
  const s = game.shots.at(-1);
  s.mh = mh;
  if (life) s.life = life;
  if (rad) s.rad = rad;
}
export function manFire(t, g, from, at, ds) {
  const k = t.k,
    [n, gap, rest, mh, pel, sp] = k.ai,
    own = !t.foe,
    ds0 = hypot(g.pos.x - from.x, g.pos.z - from.z);
  if (t.rk < 0 && (!g.troop || t.cls === 'rocket')) {
    t.rk = t.cls === 'rocket' ? (g.troop ? rnd(8, 13) : rnd(3.4, 4.8)) : rnd(6, 9);
    manShot(t, from, at, t.foe ? 4 : t.cls === 'rocket' ? 11 : 8.5, 0, g.troop ? 0.03 : 0.008, own, 1);
    boom(from, 0.35, 'splash');
    for (let i = 0; i < 3; i++) smoke.put(from, tv.set(rnd(-1, 1), 1.5, rnd(-1, 1)), 0.7, 1, 3.5, WHITE, 0.45);
    return;
  }
  if (t.cd >= 0 || (t.cls === 'shot' && g.troop && ds0 > 46)) return;
  t.n = (t.n || 0) + 1;
  t.cd = t.n % n ? gap : g.troop ? rnd(rest[0], rest[1]) : rnd(rest[0] * 0.42, rest[1] * 0.42);
  for (let i = 0; i < pel; i++)
    manShot(t, from, at, t.cls === 'sniper' ? 4 : pel > 1 ? 0.5 : 0.9, mh, (g.troop ? ds * 1.6 : 0.02) * sp, own);
  fire.put(from, V(), 0.05, 0.5, 0.8, [5, 3, 1], 1);
  boom(from, t.cls === 'sniper' ? 0.35 : 0.16, 'mg');
}
function heal(t, n) {
  t.hp = min(t.max, t.hp + n);
  if (t.hp > t.max * 0.6) t.rl = 0;
  for (let i = 0; i < 2; i++)
    fire.put(
      tmp.set(t.pos.x + rnd(-0.8, 0.8), t.pos.y + rnd(0.5, 2.6), t.pos.z + rnd(-0.8, 0.8)),
      tv.set(0, 2.4, 0),
      0.7,
      0.7,
      0.2,
      [0.4, 3, 1.2],
      0.8,
      -1,
    );
}
// 自動の衛生兵: けがをした味方に近づいて治療する
export function medicTo(t, dt): any {
  const L = t.foe ? game.men : game.troops;
  if ((t.mt = (t.mt || 0) - dt) <= 0) {
    t.mt = rnd(0.8, 1.4);
    const o = t.pt;
    t.pt = null;
    let b = 1e9;
    for (const e of L)
      if (e !== t && e.how === 'walk' && e.hp > 0 && e.hp < e.max * (e === o ? 0.95 : 0.7)) {
        const d = e.pos.distanceTo(t.pos) * (e.me ? 0.6 : 1) * (e.call > clock.value - 12 ? 0.6 : 1);
        if (d < 90 && d < b) {
          b = d;
          t.pt = e;
        }
      }
    if (t.pt && t.pt !== o && !t.foe) radio(t.name, LINES.medic, 'medic', 1, 16);
  }
  const e = t.pt;
  if (!e || e.hp <= 0) {
    t.pt = null;
    return null;
  }
  const d = hypot(e.pos.x - t.pos.x, e.pos.z - t.pos.z);
  if (d < 4.6) {
    if ((t.ht = (t.ht || 0) - dt) <= 0) {
      t.ht = 0.3;
      heal(e, 4.2);
      if (e.hp >= e.max * 0.95) {
        t.pt = null;
        if (!t.foe)
          radio(e.me ? '衛生兵' : callName(e), e.me ? ['治療が終わった。気をつけて進め！'] : LINES.heal, 'heal', 1, 18);
      }
    }
  }
  return { a: atan2(-(e.pos.x - t.pos.x), -(e.pos.z - t.pos.z)), go: d > 3.6 };
}
// 通信兵が呼ぶ砲撃。上空から砲弾が落ちる
function barrage(t, at, n, d) {
  if (game.front) {
    for (const x of [-8,8]) game.strikes.push(strike(t.foe,t.pos.clone(),at.clone().add(V(x,0,0)),false));
    return;
  }
  const own = !t.foe;
  if (own) radio(t.me ? '砲撃部隊' : t.name, LINES.fire, 'fire', 2, 12);
  for (let i = 0; i < n; i++)
    game.queue.push([
      1.1 + i * 0.32,
      () => {
        if (game.tEnd) return;
        const x = at.x + rnd(-11, 11),
          z = at.z + rnd(-11, 11),
          y = max(0, landH(x, z)),
          to = V(x, y, z);
        manShot(t, V(x + rnd(-20, 20), y + 150, z + (own ? 70 : -70)), to, d, d * 1.2, 0, own, 1, 3, 9.5);
        if (!i) boom(to, 0.5, 'splash');
      },
    ]);
}
export function signaller(t, dt) {
  if ((t.sup -= dt) > 0 || game.tEnd) return;
  t.sup = rnd(24, 34);
  const L = (t.foe ? game.troops : [...game.men, ...game.tanks]).filter(e => e.hp > 0 && e.pos.distanceTo(t.pos) > 30);
  if (L.length) barrage(t, L[(random() * L.length) | 0].pos.clone(), 4, 8);
}
function grenade(t, from, at) {
  const d = at.clone().sub(from),
    n = hypot(d.x, d.z);
  if (n > 62) d.multiplyScalar(62 / n);
  const q = 1.15,
    v = d.divideScalar(q);
  v.y += 0.5 * GRAV * q;
  const m = new T.Mesh(new T.SphereGeometry(0.24, 8, 6), skin2);
  m.position.copy(from);
  game.world.add(m);
  game.shots.push({ m, v, own: !t.foe, dmg: 17, gun: true, life: 4, by: t, rad: 10 });
}
const skin2 = new T.MeshStandardMaterial({ color: '#3f4a35', roughness: 0.6 });
// 自分の兵士の特別な行動
export function special(t, from) {
  const k = t.k,
    at = game.lock ? game.lock.pos.clone() : aimPoint();
  game.launchCd = k.ecd;
  if (t.cls === 'sniper') {
    game.first = !t.sc;
    t.sc = !t.sc;
    return;
  }
  if (t.cls === 'medic') {
    let n = 0;
    for (const e of game.troops)
      if (e.pos.distanceTo(t.pos) < 20) {
        if (e.hp < e.max - 1 && e !== t) n++;
        heal(e, e === t ? 26 : 34);
        for (let i = 0; i < 4; i++) heal(e, 0);
      }
    say(n ? `${n}人の味方を回復！` : '自分を回復！', 1.4);
    return;
  }
  if (t.cls === 'radio') {
    barrage(t, at, 8, 13);
    say('砲撃支援を要請！', 1.5);
    return;
  }
  if (t.cls === 'rocket') {
    for (let i = 0; i < 3; i++)
      game.queue.push([
        i * 0.28,
        () => {
          if (t.hp <= 0) return;
          const f = t.o.localToWorld(V(0.24, 1.62 - (t.low||0), -1.1 - (t.low||0)*0.54));
          manShot(t, f, game.lock ? lead(t.pos, game.lock, SHELL) : aimPoint(), 15, 0, 0.012, true, 1, 0, 7);
          boom(f, 0.6, 'splash');
        },
      ]);
    return;
  }
  grenade(t, from, at);
  say('手榴弾！', 0.9);
}
export function reinforce(t) {
  const n = min(4, MEN - game.troops.length);
  if (n <= 0) {
    say(`味方が${MEN}人いるので、増援は呼べない`, 1.6);
    return 2;
  }
  radio('司令部', LINES.men, 'men', 2, 5);
  say(`増援${n}人が降下！`, 1.8);
  for (let i = 0; i < n; i++)
    game.queue.push([
      0.8 + i * 0.4,
      () => {
        if (!game.tEnd) mkTroop(V(t.pos.x + rnd(-26, 26), 62 + i * 4, t.pos.z + rnd(-26, 26)), 'para', t.yaw);
      },
    ]);
  return 40;
}

export function manKit(foe, cls = 'rifle') {
  const key = cls + foe;
  if (manG[key]) return manG[key];
  const c = foe ? '#8a4a3c' : '#626b45',
    dk = foe ? '#5a2c26' : '#454c33',
    sk = '#c4946f',
    bk = '#20231f',
    b = new Kit(3),
    l = new Kit(3),
    shin = new Kit(3);
  const parts = soldier(b, l, shin, c, dk, sk, bk, foe);
  gear(b, l, cls, foe, dk, sk, bk);
  const p = [],
    col = [],
    ix = [],
    n = 20,
    m = 6,
    A = new T.Color('#7d8662'),
    B = new T.Color('#a9ae8d');
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 2 * PI,
        t = (j / m) * 1.45,
        q = 1 + 0.045 * abs(cos((a * n) / 4));
      p.push(cos(a) * sin(t) * 3.1 * q, cos(t) * 2.1, sin(a) * sin(t) * 3.1 * q);
      const u = (i >> 1) % 2 ? A : B;
      col.push(u.r, u.g, u.b);
    }
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i;
      ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
    }
  const cp = new T.BufferGeometry();
  cp.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  cp.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  cp.setIndex(ix);
  cp.computeVertexNormals();
  const w = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 2 * PI;
    w.push(cos(a) * 3.05, 0.25, sin(a) * 3.05, 0, -4.1, 0);
  }
  const ln = new T.BufferGeometry();
  ln.setAttribute('position', new T.Float32BufferAttribute(w, 3));
  const body = uniformMesh(b, c, foe);
  let prone;
  return (manG[key] = { b: body.geometry, crawl: foe ? null : () => prone ??= crawlMesh(body.geometry,b,parts), material: body.material,
    l: uniformMesh(l, c, foe).geometry, shin: uniformMesh(shin, c, foe).geometry, cp, ln });
}
export function mkTroop(p, how, yaw, foe = false, landingSpot = null) {
  const cls = MIX[game.mixN[+foe]++ % 20],
    G = manKit(foe, cls),
    o = new T.Group(),
    m = g => {
      const q = new T.Mesh(g, G.material);
      q.castShadow = true;
      return q;
    },
    legs = [-1, 1].map(q => {
      const l = m(G.l);
      const lower = m(G.shin);
      lower.position.y = -0.42;
      l.add(lower);
      l.position.set(q * 0.116, 0.86, 0);
      return l;
    });
  o.add(m(G.b), ...legs);
  o.scale.setScalar(1.5);
  o.rotation.order = 'YXZ';
  let chute = null;
  if (how === 'para') {
    chute = new T.Group();
    const c = new T.Mesh(G.cp, canopyM);
    c.castShadow = true;
    chute.add(c, new T.LineSegments(G.ln, wire));
    chute.position.y = 5.6;
    chute.scale.setScalar(0.05);
    o.add(chute);
  }
  game.world.add(o);
  const t: any = {
    o,
    legs,
    chute,
    how,
    foe,
    troop: true,
    name: '歩兵',
    stat: { size: 3 },
    v: 0,
    pos: p.clone(),
    vel: V(),
    yaw,
    hp: MANHP,
    max: MANHP,
    cd: rnd(0.5, 2),
    rk: rnd(2, 6),
    wide: rnd(0, 18),
    step: rnd(0, 6),
    think: 0,
    tg: null,
    t: 0,
  };
  if (how === 'para') t.to = landingSpot ?? dropSpot(p);
  setCls(t, cls);
  (foe ? game.men : game.troops).push(t);
  return t;
}
// 倒れた歩兵は、しばらくその場に残してから消す
export function dropMan(t) {
  const L = t.foe ? game.men : game.troops,
    i = L.indexOf(t);
  if (i >= 0) L.splice(i, 1);
  if (t.chute) {
    t.o.remove(t.chute);
    t.chute = null;
  }
  t.f = 0;
  t.side = random() < 0.5 ? 1 : -1;
  t.o.visible = true;
  game.fallen.push(t);
  smoke.put(tmp.copy(t.pos).setY(t.pos.y + 1), V(0, 1.5, 0), 0.7, 1, 3, [0.4, 0.36, 0.28], 0.45);
}
// 建物や地面に遮られずに狙えるか
export function clearShot(a, b) {
  const d = hypot(b.x - a.x, b.z - a.z),
    n = Math.ceil(d / 4);
  for (let i = 1; i < n; i++) {
    const u = i / n,
      x = lerp(a.x, b.x, u),
      z = lerp(a.z, b.z, u);
    if (solid(x, z, 0.3) || landH(x, z) > lerp(a.y, b.y, u) + 1.7) return false;
  }
  return true;
}
