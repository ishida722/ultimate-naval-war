import { unionShip } from './union';
import { buildPlane } from '../planes/index';
import { buildRobot } from '../robot';
import { buildWorkshop } from './workshop';
import * as T from 'three';
import { PI, V, lerp, max, sin, smooth } from '../../core/util';
import { SHIPS } from '../../data/ships';
import { steel, wood } from '../../render/materials';
import { Kit, lines, oval, shade } from '../kit';
import { buildTurrets } from '../turret';
import { buildBoat } from './boat';
import { buildSub } from './submarine';
import { buildClassic } from './classic';
import { buildLiner } from './liner';
import { buildSail } from './sail';
import { buildModern } from './modern';
import { buildDread } from './dreadnought';

export function buildShip(name, foe, own) {
  if (SHIPS[name].kind === 'union') return unionShip(SHIPS[name], foe);
  if (SHIPS[name].kind === 'workshop') return buildWorkshop({ ...SHIPS[name], ...own });
  if (SHIPS[name].liner) return buildLiner(SHIPS[name]);
  if (SHIPS[name].sail) return buildSail(SHIPS[name]);
  if (SHIPS[name].subm) return buildSub(name, foe, own);
  if (SHIPS[name].boat) return buildBoat(name, foe);
  const s = { ...SHIPS[name], ...own },
    { L, B } = s,
    o = new T.Group(),
    k = new Kit(),
    wd = new Kit(5),
    col = s.color,
    dk = shade(col, 0.62),
    lt = shade(col, 1.18),
    black = '#20272b',
    free = 2.1;
  const beam = t =>
      (B / 2) *
      (t < 0.42
        ? max(0.03, sin(((t / 0.42) * PI) / 2) ** (s.bow || 0.85))
        : 1 - (s.stern ?? 0.5) * ((t - 0.42) / 0.58) ** 3.2),
    deckY = t => free + 1.35 * max(0, 1 - t / 0.36) ** 2 + 0.25 * max(0, (t - 0.8) / 0.2) ** 2;
  const st = Array.from({ length: 41 }, (_, i) => (i / 40) ** 1.15),
    Z = (t, low) => -L / 2 + t * L + low * (s.rake ?? 3) * max(0, 1 - t / 0.12);
  for (const q of [-1, 1]) {
    k.loft(
      st.map(t => {
        const b = beam(t),
          f = lerp(0.42, 0.97, smooth(0, 0.3, t)),
          y = deckY(t);
        return [
          [q * b * (s.tum || 1), y, Z(t, 0)],
          [q * b * lerp(f, 1, 0.72) * (s.tum ? 0.9 : 1), lerp(0.45, y, 0.6), Z(t, 0.4)],
          [q * b * lerp(f, 1, 0.3), lerp(0.45, y, 0.25), Z(t, 0.75)],
          [q * b * f, 0.45, Z(t, 1)],
        ];
      }),
      col,
    );
    k.loft(
      st.map(t => {
        const b = beam(t) * lerp(0.42, 0.97, smooth(0, 0.3, t));
        return [
          [q * b * 1.005, 0.45, Z(t, 1)],
          [q * b * 0.96, -1, Z(t, 1.1)],
          [q * b * 0.55, -2.4, Z(t, 1.2)],
          [0, -2.8, Z(t, 1.2)],
        ];
      }),
      s.tower === 'sky' ? dk : foe ? '#3a1512' : '#5a2018',
    );
  }
  {
    const b = beam(1),
      y = deckY(1);
    k.prism(
      [
        [-b, L / 2 - 0.02],
        [b, L / 2 - 0.02],
        [b * 0.7, L / 2 + 0.7],
        [-b * 0.7, L / 2 + 0.7],
      ],
      -0.5,
      y,
      col,
      s.tum || 1,
    );
  }
  wd.loft(
    st.map(t => {
      const b = beam(t),
        y = deckY(t);
      const m = s.tum || 1;
      return [
        [-b * m, y, Z(t, 0)],
        [0, y + 0.09, Z(t, 0)],
        [b * m, y, Z(t, 0)],
      ];
    }),
    s.modern || s.cl?.steel ? '#59646a' : '#fff',
  );
  const ln = [];
  if (!s.tum)
    for (const q of [-1, 1])
      for (let i = 0; i < 40; i++) {
        const a = st[i],
          b = st[i + 1],
          A = [q * beam(a) * 0.98, deckY(a), Z(a, 0)],
          C = [q * beam(b) * 0.98, deckY(b), Z(b, 0)];
        for (const h of [0.32, 0.6]) ln.push(A[0], A[1] + h, A[2], C[0], C[1] + h, C[2]);
        ln.push(...A, A[0], A[1] + 0.6, A[2]);
      }
  for (const q of [-1, 1]) {
    k.box(q * beam(0.06) * 1.02, 1.5, -L * 0.44, 0.25, 0.9, 0.7, black);
    if (!s.modern)
      for (let i = 0; i < 26; i++) {
        const t = 0.2 + i * 0.024;
        k.cyl(q * (beam(t) * 0.985 + 0.01), 1.35, Z(t, 0), 0.1, 0.1, 0.06, black, 0, 0, PI / 2);
      }
    if (!s.tum) {
      k.cyl(q * 0.8, free + 0.75, -L * 0.4, 0.3, 0.36, 0.5, dk);
      k.box(q * 0.8, free + 0.8, -L * 0.44, 0.14, 0.12, L * 0.07, black);
    }
  }
  if (s.kind === 'assault') {
    const vehicles=new Kit();
    k.box(0,3,5,15,2,67,dk);
    k.box(0,4,5,16,0.35,68,col);
    for (const q of [-1,1]) {
      k.box(q*7,6,-11,2,5,30,dk);
      k.box(q*7,8,-11,2.1,0.6,30,'#99ddff');
      k.box(q*6,4.3,22,0.3,0.15,32,'#ffbc45');
      for (let j=0;j<5;j++){
        const z=8+j*6;
        vehicles.box(q*3,5,z,3.5,1.5,5,'#273837');
        vehicles.cyl(q*3,6,z,1,1.3,1,'#859260');
        vehicles.box(q*3,6,z-2,0.23,0.25,3,black);
      }
    }
    k.box(0,9,-14,15,3,8,col);
    k.box(0,10,-14,15.3,0.8,8.3,'#9adeee');
    k.box(0,11,-14,16,0.6,9,dk);
    o.add(k.mesh(steel),wd.mesh(steel),lines(ln));
    const convoy=vehicles.mesh(steel);
    o.add(convoy);
    return {o,convoy,stat:s,L,B,eye:V(0,10,-18),turrets:buildTurrets(o,[[-0.38,0.5]],2,free,L,col,dk)};
  }
  if (s.kind === 'cloud' || s.kind === 'hangar') {
    const flying = s.kind === 'cloud', gold = '#ffb436', ice = '#73edff';
    const fortress = s.kind === 'cloud' && s.guns === 5;
    const heavy = fortress || s.kind === 'cloud' && s.guns === 4;
    if (fortress) for (const q of [-1,1]) {
      k.box(q*17,2,3,21,2,44,dk);
      k.box(q*22,4.55,3,10,0.65,68,'#394652');
      for (const side of [-1,1]) k.box(q*22+side*4.6,4.92,3,0.25,0.1,68,ice);
      for (let z=-28;z<36;z+=5) k.box(q*22,4.92,z,0.3,0.1,3,gold);
      for (const z of [-14,17]) {
        k.cyl(q*29,2,z,4,3,2,col);
        k.cyl(q*29,3,z,3.6,3.6,0.4,ice);
      }
    }
    k.box(0, 3.3, 3, 10, 2.3, 55, dk);
    k.box(0, 4.6, 3, 17, 0.5, 56, '#384957');
    for (const q of [-1, 1]) {
      if (heavy) {
        // 左右の張り出し甲板と船尾の推進器
        k.box(q*10, 3.1, -4, 8, 2.4, 12, col);
        k.box(q*10, 4.35, -4, 8, 0.2, 12, gold);
        k.box(q*6, 2.5, 34, 4, 4, 13, dk);
        k.box(q*6, 2.5, 40.6, 3, 2.8, 0.4, ice);
        k.box(q*6, 6, 35, 0.5, 5, 6, col, -0.4);
        k.box(q*6, 8.3, 34, 0.55, 0.5, 6, gold, -0.4);
      }
      k.box(q*8.2, 4.9, 3, 0.25, 0.1, 56, gold);
      for (const z of heavy ? [-18, 12, 25] : [-16, 17]) {
        k.box(q*7, 2.7, z, 7, 1, 3, col);
        if (flying) {
          k.cyl(q*12, 3, z, 4, 3.4, 2, dk);
          k.cyl(q*12, 4, z, 3.6, 3.6, 0.2, ice);
          k.cyl(q*12, 4.3, z, 1.6, 2.7, 0.4, col);
          k.cyl(q*12, 1.8, z, 3, 2.5, 0.6, ice);
        }
      }
      if (flying) {
        for (let z=-22; z<30; z+=5) k.box(q*3, 4.88, z, 0.17, 0.05, 3, '#fff');
        const jet = buildPlane(s.jet,false).o;
        jet.scale.setScalar(0.48);
        jet.position.set(q*4,5.8,23);
        o.add(jet);
      } else {
        k.box(q*6,10,4,2,10,15,col);
        k.box(q*6,15,4,2.4,0.6,16,gold);
        k.box(q*6,9,12,1,7,0.3,ice);
      }
    }
    const x = flying ? 6 : 0, z = flying ? 6 : -13;
    k.box(x, 8, z, 3.8, 6.4, 8, col);
    k.box(x, 11, z, 4.3, 1, 8.4, ice);
    k.box(x, 11.8, z, 4.6, 0.6, 9, dk);
    k.cyl(x,14,z,0.15,0.35,5,dk);
    k.box(x,16,z,4,0.5,1,gold);
    const cargo = flying ? null : buildRobot().o;
    if (cargo) {
      cargo.position.set(0,4.9,5);
      cargo.rotation.y = PI;
      o.add(cargo);
      k.box(0,18,4,14,0.8,14,dk);
    }
    o.add(k.mesh(steel),wd.mesh(steel),lines(ln));
    const lay = heavy ? [[-0.4,0.6],[-0.31,1.9],[-0.04,1.7,0,-11],[-0.04,1.7,0,11]] : [[-0.39,0.5]];
    if (fortress) lay.push([0.39,0.7,1]);
    const turrets = buildTurrets(o,lay,s.barrels,free,L,col,dk);
    const runs = flying ? (fortress ? [-3,2,-22,22] : [-3,2]).map(x=>({a:V(x,5,18),b:V(x,5,-24),yaw:0})) : null;
    return { o, turrets, L, B, eye: V(x,11,z-4.5), stat:s, runs, cargo };
  }
  if (s.kind === 'supply') {
    const white = '#f2f5e8', yellow = '#ffac28', glass = '#153747';
    // 船尾の艦橋と見張り台
    k.box(0, 4.1, 12, 6.2, 4, 6, white);
    k.box(0, 6.25, 11.5, 7.2, 0.55, 4.8, col);
    k.box(0, 7, 11.5, 6.6, 1, 4.1, glass);
    k.box(0, 7.65, 11.5, 7.1, 0.35, 4.6, white);
    k.cyl(0, 9.8, 12, 0.12, 0.22, 4.2, dk);
    k.box(0, 11.4, 12, 3, 0.45, 0.5, white);
    k.cyl(0, 6, 15.6, 1, 1.1, 3.5, yellow);
    k.cyl(0, 7.8, 15.6, 1, 1, 0.65, black);
    // 貨物コンテナと左右に張り出した補給クレーン
    for (const side of [-1, 1]) {
      for (const [z, paint] of [[-10, '#dc552f'], [-2, '#32ada0'], [5.4, yellow]] as const) {
        const x = side * 1.65;
        k.box(x, 3.35, z, 2.7, 2.2, 4.8, paint);
        for (let i=-2; i<=2; i+=0.5)
          k.box(x + side*1.36, 3.35, z+i, 0.08, 1.9, 0.1, shade(paint, 0.7));
      }
      const z = side === 1 ? -6 : 1.8;
      k.cyl(0, 5, z, 0.32, 0.52, 5.8, yellow);
      k.box(side*3, 7.8, z, 7, 0.45, 0.45, yellow, 0, 0, side*0.2);
      k.cyl(side*6, 7.4, z, 0.05, 0.05, 2.4, black);
      k.box(side*6, 6.2, z, 0.45, 0.6, 0.5, yellow);
    }
    // 船尾の荷役区画
    k.box(0, 2.35, 19.5, 5, 0.14, 5, '#247362');
    for (const x of [-1, 1]) k.box(x, 2.45, 19.5, 0.4, 0.06, 3, white);
    k.box(0, 2.45, 19.5, 2, 0.06, 0.4, white);
    o.add(k.mesh(steel), wd.mesh(steel), lines(ln));
    const turrets = buildTurrets(o, [[-0.33, 0.25]], 2, free, L, col, dk);
    return { o, turrets, L, B, eye: V(0, 7, 9), funnel: V(0, 8.2, 15.6), stat: s };
  }
  if (s.modern) return buildModern({ s, o, k, wd, ln, free, beam, deckY, Z, col, dk, lt, black });
  if (s.tower === 'dread') return buildDread({ s, o, k, wd, ln, free, beam, deckY, Z, col, dk, lt, black });
  if (s.cl) return buildClassic({ s, o, k, wd, ln, free, beam, deckY, Z, col, dk, lt, black });
  // 主砲の配置: [位置, 高さ, 後ろ向き]
  const lay = {
    2: [
      [-0.2, 0],
      [0.24, 0, 1],
    ],
    3: [
      [-0.245, 0],
      [-0.145, 1],
      [0.235, 0, 1],
    ],
    4: [
      [-0.3, 0],
      [-0.205, 1],
      [0.205, 1, 1],
      [0.3, 0, 1],
    ],
    5: [
      [-0.31, 0],
      [-0.215, 1],
      [0.12, 2, 1],
      [0.215, 1, 1],
      [0.31, 0, 1],
    ],
  }[s.guns];
  if (s.tower === 'sky') {
    const light = new Kit(), trim = '#ffc15c', ice = '#62edff';
    // 左右の後退翼に双発エンジン。後ろからも噴射口が見えるようにする。
    for (const q of [-1, 1]) {
      k.prism([[3*q,-9],[19*q,14],[19*q,19],[3*q,12]], 0, 1.1, col);
      k.prism([[4*q,-9],[19*q,13],[19*q,15],[4*q,-6]], 1.1, 1.22, trim);
      k.box(18*q, 2.6, 16, 0.55, 6, 5, dk, 0.42, 0, -q * 0.3);
      light.box(19*q, 5.3, 17.3, 0.7, 0.5, 5, ice, 0.42, 0, -q * 0.3);
      for (const [x,z,r] of [[11,14,2.1],[3.2,29,2.45]]) {
        k.cyl(q*x, 1, z, r, r*0.7, 14, dk, PI/2);
        k.cyl(q*x, 1, z-8, r*0.7, 0.2, 2, col, PI/2);
        k.cyl(q*x, 1, z+6.4, r*1.04, r*1.04, 0.7, trim, PI/2);
        light.cyl(q*x, 1, z+7.1, r*0.8, r*0.8, 0.3, ice, PI/2);
        light.cyl(q*x, 1, z+7.3, r*0.5, r*0.5, 0.3, '#ffffff', PI/2);
      }
      k.box(q*4.6, 1.3, -4, 0.35, 0.5, 16, trim);
    }
    const bridge = s.guns === 5 ? -2.5 : 0;
    for (let i = 0; i < 3; i++) {
      k.prism(oval(7-i, 10-i*2), free+i*2, free+i*2+2, col, 0.8, 0, bridge+i*0.65);
      light.box(0, free+i*2+1.6, bridge+i*0.65, 6.3-i, 0.36, 6-i, ice);
    }
    k.box(0, 10, bridge+2, 1.2, 6, 2, dk, 0.35);
    k.box(0, 11, bridge+2.5, 8, 0.45, 1, trim);
    o.add(k.mesh(steel), wd.mesh(steel), lines(ln), light.mesh(new T.MeshBasicMaterial({ vertexColors: true })));
    const turrets = buildTurrets(o, lay, s.barrels, free, L, col, dk);
    return { o, turrets, L, B, eye: V(0, 8.6, bridge-2), stat: s };
  }
  const iowa = s.tower === 'iowa',
    c0 = s.guns === 5 ? -0.06 : s.guns === 4 ? -0.01 : 0.03,
    tz = (c0 - 0.085) * L,
    fz = (c0 + (iowa ? -0.006 : 0.012)) * L,
    az = (c0 + (s.guns === 5 ? 0.075 : iowa ? 0.128 : 0.1)) * L,
    sl = az - tz + 5,
    mid = (az + tz) / 2;
  // 上部構造物
  k.prism(oval(B * 0.62, sl + 3.5), free, free + 1.3, col, 0.98, 0, mid);
  k.prism(oval(B * 0.45, sl), free + 1.3, free + 2.5, col, 0.96, 0, mid);
  k.prism(oval(B * 0.5, sl * 0.8), free + 2.5, free + 2.62, dk, 1, 0, mid);
  const y0 = free + 2.5;
  if (s.tower === 'bismarck') {
    k.prism(oval(3.6, 4.6, 14, 0.6), y0, y0 + 2.4, col, 0.94, 0, tz);
    k.prism(oval(4.8, 3.4), y0 + 2.4, y0 + 2.56, dk, 1, 0, tz - 0.2);
    k.prism(oval(2.5, 2.9), y0 + 2.5, y0 + 5.6, col, 0.9, 0, tz);
    k.prism(oval(3.8, 2.8), y0 + 5.5, y0 + 5.65, dk, 1, 0, tz);
    k.prism(oval(2, 2.2), y0 + 5.6, y0 + 7, col, 0.9, 0, tz);
    k.cyl(0, y0 + 7.5, tz, 0.75, 0.8, 1, lt);
    k.box(0, y0 + 7.5, tz, 4.2, 0.36, 0.42, col);
    k.box(0, y0 + 8.5, tz - 0.3, 1.7, 0.9, 0.12, black);
    k.cyl(0, y0 + 9, tz + 0.9, 0.07, 0.11, 5, dk);
  } else if (iowa) {
    k.prism(oval(4.2, 5.4, 14, 0.6), y0, y0 + 1.9, col, 0.95, 0, tz);
    k.prism(oval(4.8, 5.6), y0 + 1.85, y0 + 2, dk, 1, 0, tz);
    k.cyl(0, y0 + 1.6, tz - 2.7, 0.95, 1, 3.2, col);
    k.box(0, y0 + 2.5, tz - 3.65, 1.3, 0.2, 0.12, black);
    k.prism(oval(3.1, 3.6, 14, 0.6), y0 + 2, y0 + 3.8, lt, 0.92, 0, tz);
    for (const q of [-1, 1]) k.box(q * 1.55, y0 + 3.1, tz - 0.3, 0.1, 0.26, 1.9, black);
    k.box(0, y0 + 3.1, tz - 1.75, 2, 0.26, 0.12, black);
    k.prism(oval(4, 3.8), y0 + 3.75, y0 + 3.9, dk, 1, 0, tz);
    k.cyl(0, y0 + 6.1, tz + 0.1, 0.72, 1.25, 4.7, col);
    for (const [h, w] of [
      [5.1, 3],
      [6.4, 2.6],
      [7.7, 2.5],
    ])
      k.prism(oval(w, w), y0 + h, y0 + h + 0.12, dk, 1, 0, tz + 0.1);
    k.cyl(0, y0 + 8.8, tz + 0.1, 0.8, 0.85, 0.9, lt);
    k.box(0, y0 + 8.85, tz + 0.1, 3.4, 0.42, 0.5, col);
    k.box(0, y0 + 9.7, tz - 0.1, 1.9, 0.75, 0.12, black);
    k.cyl(0, y0 + 11, tz + 0.8, 0.06, 0.1, 5, dk);
    k.box(0, y0 + 11.6, tz + 0.8, 2.4, 0.08, 0.08, dk);
    k.box(0, y0 + 12.9, tz + 0.7, 1.5, 0.9, 0.08, black);
  } else {
    const n = s.tower === 'nagato' ? 6 : 5,
      hh = s.tower === 'nagato' ? 1.38 : 1.5,
      w0 = s.tower === 'nagato' ? 3 : 3.4;
    for (let i = 0; i < n; i++) {
      const w = w0 * (1 - i * 0.075),
        y = y0 + i * hh;
      k.prism(oval(w, w * 1.2, 12, 0.7), y, y + hh, i % 2 ? lt : col, 0.93, 0, tz + i * 0.1);
      k.prism(
        oval(w * (i % 2 ? 1.12 : 1.3), w * (i % 2 ? 1.2 : 1.36)),
        y + hh - 0.1,
        y + hh + 0.02,
        dk,
        1,
        0,
        tz + i * 0.1,
      );
      if (i < 3) k.box(0, y + hh / 2, tz + w * 0.62, w * 0.66, hh, w * 0.7, col);
      k.box(0, y + hh * 0.6, tz + i * 0.1 - w * 0.57, w * 0.62, 0.26, 0.12, black);
      for (const q of [-1, 1]) k.box(q * w * 0.52, y + hh + 0.22, tz, 0.3, 0.35, 0.5, dk);
    }
    const y = y0 + n * hh;
    k.cyl(0, y + 0.45, tz + 0.4, 0.75, 0.85, 0.9, lt);
    k.cyl(0, y + 0.75, tz + 0.4, 0.22, 0.22, 4.6, col, 0, 0, PI / 2);
    for (const q of [-1, 1]) {
      k.box(q * 2.3, y + 0.75, tz + 0.35, 0.4, 0.5, 0.6, dk);
      k.box(q * 0.75, y + 1.5, tz + 0.3, 0.7, 0.55, 0.1, dk);
    }
    if (s.tower === 'nagato')
      for (const q of [-1, 1]) k.cyl(q * 1.3, y0 + 3.4, tz + 1.6, 0.12, 0.16, 8, dk, -0.12, 0, q * 0.13);
  }
  // 煙突。アイオワは2本
  const tilt = s.tower === 'yamato' ? 0.36 : iowa ? 0.06 : 0.1,
    f1 = fz;
  for (const fz of iowa ? [f1, f1 + 0.083 * L] : [f1]) {
    const fr = (y, f = 1) =>
      oval(2.3 * f, 3.5 * f, 16, 0.9)
        .concat([oval(2.3 * f, 3.5 * f, 16, 0.9)[0]])
        .map(([x, z]) => [x, y, z + tilt * (y - y0) + fz]);
    k.loft([fr(y0 - 0.3, 1.1), fr(y0 + 1.2), fr(y0 + 4.6, 0.94)], col);
    k.loft([fr(y0 + 4.6, 0.96), fr(y0 + 5.6, 0.98), fr(y0 + 5.6, 0.84), fr(y0 + 4, 0.8)], black);
    k.prism(oval(2, 3, 16, 0.9), y0 + 4.6, y0 + 4.7, '#0b0d0e', 1, 0, fz + tilt * 4.6);
    for (const q of [-1, 1]) k.cyl(q * 1.2, y0 + 2.4, fz + 1.5 + tilt * 2, 0.09, 0.09, 4.6, dk, tilt);
  }
  // 後部の艦橋とマスト
  k.prism(oval(2.6, 3.2), y0, y0 + 2.4, col, 0.9, 0, az);
  k.prism(oval(3, 3), y0 + 2.35, y0 + 2.5, dk, 1, 0, az);
  k.cyl(0, y0 + 2.9, az + 0.4, 0.55, 0.6, 0.8, lt);
  k.box(0, y0 + 3.1, az + 0.4, 3, 0.28, 0.35, col);
  k.cyl(0, y0 + 5, az - 1.2, 0.09, 0.17, 8.4, dk, 0.2);
  k.box(0, y0 + 6.6, az - 0.9, 4.4, 0.1, 0.1, dk);
  k.box(0, y0 + 7.7, az - 0.7, 2.8, 0.08, 0.08, dk);
  ln.push(
    0,
    y0 + 9,
    az - 0.4,
    0,
    y0 + 8.6,
    tz + 1,
    0,
    y0 + 9,
    az - 0.4,
    0,
    free + 0.7,
    L * 0.48,
    -2.1,
    y0 + 6.6,
    az - 0.9,
    -1,
    y0 + 7.4,
    tz + 1,
    2.1,
    y0 + 6.6,
    az - 0.9,
    1,
    y0 + 7.4,
    tz + 1,
    0,
    y0 + 8.6,
    tz,
    0,
    free + 2,
    -L * 0.47,
  );
  const secondary = [];
  // 副砲と対空砲
  for (const q of [-1, 1]) {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const z = mid - sl * 0.42 + (i * sl * 0.84) / (n - 1),
        x = q * B * 0.36;
      if (i === 1 || i === 4) secondary.push(V(x + q * 1.6, free + 2.6, z));
      k.cyl(x, free + 1.5, z, 0.55, 0.6, 0.5, dk);
      k.prism(oval(1.05, 1.25, 8, 0.6), free + 1.7, free + 2.35, col, 0.8, x, z);
      for (const e of [-0.17, 0.17]) k.cyl(x + q * 0.95, free + 2.35, z + e, 0.055, 0.07, 1.5, black, 0, 0, -q * 1.15);
      const u = q * B * 0.23;
      k.cyl(u, y0 + 0.35, z + 0.9, 0.32, 0.36, 0.5, lt);
      for (const e of [-0.1, 0.1]) k.cyl(u + q * 0.4, y0 + 0.85, z + 0.9 + e, 0.03, 0.03, 1, black, 0, 0, -q * 0.8);
    }
    k.loft(
      [
        [-1, 0.9],
        [-0.6, 1],
        [0.8, 1],
        [1.2, 0.8],
      ].map(([z, w]) =>
        [
          [-w * 0.45, 0.5, 0],
          [-w * 0.3, 0, 0],
          [w * 0.3, 0, 0],
          [w * 0.45, 0.5, 0],
        ].map(p => [p[0] + q * B * 0.33, p[1] + free + 0.45, z * 1.4 + az + 4.2]),
      ),
      '#9a9c94',
    );
    k.box(q * B * 0.27, free + 0.55, L * 0.41, 0.35, 0.22, 5.4, dk);
  }
  k.cyl(0, free + 2, L * 0.46, 0.09, 0.14, 4, dk, 0.3);
  k.cyl(0, free + 3.7, L * 0.455, 0.05, 0.05, 5.4, dk, 1.1);
  k.cyl(0, free + 1.6, L * 0.492, 0.05, 0.05, 3, dk, 0.2);
  o.add(k.mesh(steel), wd.mesh(wood), lines(ln));
  o.children[2].castShadow = false;
  // 主砲塔
  const turrets = buildTurrets(o, lay, s.barrels, free, L, col, dk);
  return { o, turrets, secondary, L, B, funnel: V(0, y0 + 5.8, fz + tilt * 5.5), eye: V(0, y0 + 8.2, tz - 2.4), stat: s };
}
