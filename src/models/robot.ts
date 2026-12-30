import * as T from 'three';
import { PI, abs } from '../core/util';
import { cfg } from '../data/config';
import { glassM, steel } from '../render/materials';
import { Kit, shade } from './kit';

// 操縦できる二足歩行のロボット（オリジナル）。原点は足元。前方は-Z、高さは約16
export function buildRobot() {
  const c = /^#[0-9a-f]{6}$/i.test(cfg.rbColor) ? cfg.rbColor : '#2f7f86',
    lt = shade(c, 1.25),
    dk = shade(c, 0.55),
    or = '#e58a2b',
    cream = '#ded8c6',
    gr = '#474f54',
    black = '#1c2124',
    o = new T.Group(),
    bd = new T.Group(),
    k = new Kit(5),
    g = new Kit(),
    gl = new Kit(),
    glM = new T.MeshBasicMaterial({ color: new T.Color(0.5, 3, 3.6) });
  o.add(bd);
  bd.position.y = 7.7;
  const oct = (w, d, q = 0.3) => [
    [-w / 2 + w * q, -d / 2],
    [w / 2 - w * q, -d / 2],
    [w / 2, -d / 2 + d * q],
    [w / 2, d / 2 - d * q],
    [w / 2 - w * q, d / 2],
    [-w / 2 + w * q, d / 2],
    [-w / 2, d / 2 - d * q],
    [-w / 2, -d / 2 + d * q],
  ];
  // 腰、腹、胸
  const hip = new Kit(5);
  hip.prism(oct(3.4, 2.6), -0.9, 0.7, gr);
  hip.prism(oct(2.2, 3, 0.2), -1.3, 0.2, or, 0.8);
  for (const q of [-1, 1]) hip.cyl(q * 1.7, 0, 0, 0.85, 0.85, 1.1, dk, 0, 0, PI / 2);
  bd.add(hip.mesh(steel));
  const top = new T.Group();
  top.position.y = 0.8;
  bd.add(top);
  k.cyl(0, 0.6, 0, 1.15, 1.3, 1.5, black);
  for (let i = 0; i < 3; i++) k.cyl(0, 0.15 + i * 0.45, 0, 1.4, 1.4, 0.16, gr);
  k.prism(oct(3.8, 3.2), 1.1, 2.3, dk, 1.25);
  k.prism(oct(5.2, 3.9), 2.3, 4.9, c, 0.92);
  k.prism(oct(4.2, 3.2), 4.9, 5.5, lt, 0.85);
  k.prism(oct(2.6, 0.9, 0.25), 2.1, 4.5, cream, 0.9, 0, -2);
  k.cyl(0, 3.4, -2.45, 0.72, 0.72, 0.3, gr, PI / 2);
  gl.add(new T.CylinderGeometry(0.52, 0.52, 0.36, 16), '#fff', 0, 3.4, -2.5, PI / 2);
  for (const q of [-1, 1]) {
    k.box(q * 1.95, 4, -1.98, 0.9, 0.5, 0.3, or, 0.1);
    for (let i = 0; i < 3; i++) k.box(q * 1.95, 2.7 + i * 0.28, -1.95, 0.9, 0.12, 0.2, black);
  }
  // 背中の推進器と、ミサイルの発射筒
  k.prism(oct(3.4, 1.6), 1.9, 4.9, gr, 0.95, 0, 2.4);
  for (const q of [-1, 1]) {
    k.cyl(q * 0.95, 1.6, 2.8, 0.5, 0.75, 1.3, black, -0.3);
    k.box(q * 2.35, 6.4, 0.9, 1.9, 1.6, 2.7, cream, -0.12);
    k.box(q * 2.35, 6.4, -0.52, 1.6, 1.3, 0.12, black, -0.12);
    for (const a of [-0.4, 0.4])
      for (const b of [-0.33, 0.33]) k.cyl(q * 2.35 + a, 6.42 + b, -0.62, 0.25, 0.25, 0.1, or, PI / 2);
    k.box(q * 2.35, 5.5, 1, 0.7, 0.8, 1.2, gr);
  }
  // 肩の丸い装甲
  for (const q of [-1, 1]) k.cyl(q * 2.9, 4, 0, 0.75, 0.75, 1.2, black, 0, 0, PI / 2);
  top.add(k.mesh(steel));
  // 頭: 丸い兜に、横長のガラスと上向きのアンテナ1本
  const head = new T.Group(),
    h = new Kit(5);
  h.cyl(0, 0.1, 0, 0.6, 0.7, 0.5, black);
  h.add(new T.SphereGeometry(1.15, 18, 12, 0, 2 * PI, 0, PI / 2).scale(1, 1.05, 1.1), c, 0, 0.95, 0);
  h.cyl(0, 0.65, 0, 1.16, 0.95, 0.65, cream);
  h.cyl(0, 1, 0, 1.24, 1.24, 0.16, or);
  g.add(new T.CylinderGeometry(1.13, 1.1, 0.55, 18, 1, true, PI * 0.68, PI * 0.64), '#fff', 0, 1.33, -0.1);
  for (let i = -1; i <= 1; i++) gl.add(new T.BoxGeometry(0.32, 0.16, 0.1), '#fff', i * 0.45, 2.13 + 0, 0, 0, 0, 0);
  h.cyl(0.95, 1.9, 0.4, 0.06, 0.1, 1.9, gr, 0.15);
  h.cyl(0.95, 2.85, 0.55, 0.14, 0.14, 0.2, or);
  h.box(0, 2.05, 0.3, 0.3, 0.5, 1.7, or);
  const hv = new Kit();
  for (let i = -1; i <= 1; i++) hv.box(i * 0.48, 1.35, -1.24 + abs(i) * 0.12, 0.32, 0.2, 0.1, '#fff', 0, -i * 0.4);
  head.add(h.mesh(steel), g.mesh(glassM), hv.mesh(glM));
  head.position.set(0, 5.5, -0.2);
  top.add(head);
  gl.g.splice(1);
  top.add(gl.mesh(glM));
  // 腕。右はエネルギー砲、左は大きな拳
  const arms = [-1, 1].map(q => {
    const a = new T.Group(),
      m = new Kit(5),
      f = new T.Group(),
      n = new Kit(5);
    m.add(new T.SphereGeometry(1.55, 18, 12).scale(0.85, 1, 1.05), lt, q * 0.35, 0.2, 0);
    m.cyl(q * 0.95, 0.2, 0, 1, 1, 0.5, or, 0, 0, PI / 2);
    m.cyl(q * 0.3, -1.6, 0, 0.6, 0.65, 2, gr);
    m.add(new T.SphereGeometry(0.78, 12, 10), black, q * 0.3, -2.8, 0);
    if (q > 0) {
      n.prism(oct(1.9, 2), -2.6, 0, c, 0.9);
      n.cyl(0, -3, 0, 0.8, 0.95, 1, gr);
      n.cyl(0, -4.6, 0, 0.5, 0.55, 2.6, dk);
      for (let i = 0; i < 3; i++) n.cyl(0, -3.9 - i * 0.6, 0, 0.72, 0.72, 0.2, or);
      n.cyl(0, -5.95, 0, 0.66, 0.6, 0.4, black);
      n.box(0, -1.3, 1.05, 0.8, 2, 0.5, cream);
    } else {
      n.prism(oct(2.1, 2.2), -2.9, 0, c, 0.8);
      n.cyl(0, -2.9, 0, 1.05, 1.05, 0.35, or);
      n.box(0, -3.9, -0.1, 1.9, 1.6, 1.7, gr);
      for (let i = 0; i < 3; i++) n.box((i - 1) * 0.64, -4.4, -1, 0.54, 1.1, 0.7, cream);
      n.box(0.95, -3.8, -0.8, 0.5, 1, 0.8, cream);
    }
    f.add(n.mesh(steel));
    f.position.set(q * 0.3, -2.8, 0);
    a.add(m.mesh(steel), f);
    a.position.set(q * 3.5, 4, 0);
    top.add(a);
    return { a, f };
  });
  // 脚。股関節、ひざ、足首で動かす
  const legs = [-1, 1].map(q => {
    const a = new T.Group(),
      m = new Kit(5),
      s = new T.Group(),
      n = new Kit(5),
      t = new T.Group(),
      e = new Kit(5);
    m.cyl(0, -1.6, 0, 0.62, 0.6, 3, gr);
    m.prism(oct(1.9, 2.1), -2.8, -0.3, c, 1.05);
    m.add(new T.SphereGeometry(0.85, 12, 10), black, 0, -3.5, 0);
    n.cyl(0, -1.6, 0, 0.55, 0.6, 2.8, gr);
    n.prism(oct(2.3, 2.5), -3.1, -0.6, c, 0.72);
    n.prism(oct(1.3, 0.7), -0.9, 0.6, or, 0.8, 0, -0.95);
    n.box(0, -1.8, 1.35, 0.9, 1.9, 0.5, cream);
    n.cyl(0, -3, 1.25, 0.3, 0.42, 0.6, black, -0.3);
    e.prism(
      [
        [-1.15, -2.5],
        [1.15, -2.5],
        [1.35, -0.6],
        [1.2, 1.7],
        [-1.2, 1.7],
        [-1.35, -0.6],
      ],
      -0.75,
      0.1,
      gr,
      0.82,
    );
    e.prism(
      [
        [-0.9, -2.3],
        [0.9, -2.3],
        [1.05, -0.5],
        [-1.05, -0.5],
      ],
      -0.2,
      0.4,
      or,
      0.8,
    );
    t.add(e.mesh(steel));
    t.position.y = -3.4;
    s.add(n.mesh(steel), t);
    s.position.y = -3.5;
    a.add(m.mesh(steel), s);
    a.position.set(q * 1.75, -0.1, 0);
    bd.add(a);
    return { a, s, t };
  });
  o.scale.setScalar(1.12);
  return { o, bd, top, head, arms, legs };
}
