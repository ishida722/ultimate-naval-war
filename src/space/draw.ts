import { Battle, type Unit } from './battle';
import { layers } from '../data/workshop';
type C = CanvasRenderingContext2D;
const tau = Math.PI * 2;
function circle(c: C, x: number, y: number, r: number, fill: string, line = '') {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fillStyle = fill;
  c.fill();
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = 2;
    c.stroke();
  }
}
function poly(c: C, color: string, ...xy: number[]) {
  c.beginPath();
  for (let i = 0; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
function beam(c: C, a, b, color: string, w: number) {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(a.x, a.y);
  c.lineTo(b.x, b.y);
  c.stroke();
}
function label(c: C, x: number, y: number, s: string) {
  c.font = 'bold 19px sans-serif';
  c.textAlign = 'center';
  c.fillStyle = '#ffffff';
  c.fillText(s, x, y);
}
function planet(c: C, x: number, y: number, r: number, col: string, earth = false) {
  c.save();
  c.translate(x, y);
  circle(c, 0, 0, r, col, '#a9edff');
  c.clip();
  for (let i = 0; i < 12; i++) {
    if (earth) circle(c, Math.sin(i * 5) * r * 0.8, Math.cos(i) * r * 0.72, r * 0.24, '#70c29d');
    else circle(c, Math.sin(i * 4) * r, Math.cos(i * 7) * r, r * 0.17, '#331b4538');
  }
  const g = c.createRadialGradient(-r * 0.4, -r * 0.5, 0, 0, 0, r);
  g.addColorStop(0, '#ffffff77');
  g.addColorStop(0.6, '#10275410');
  g.addColorStop(1, '#040b34bb');
  c.fillStyle = g;
  c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
}
export function background() {
  const el = document.createElement('canvas');
  el.width = 1200;
  el.height = 720;
  const c = el.getContext('2d')!;
  c.fillStyle = '#03091d';
  c.fillRect(0, 0, 1200, 720);
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * 1200,
      y = 650 - x * 0.48 + Math.random() * 200 - 100;
    const g = c.createRadialGradient(x, y, 0, x, y, 260);
    g.addColorStop(0, i % 2 ? '#7635d122' : '#047fc122');
    g.addColorStop(1, '#05102a00');
    c.fillStyle = g;
    c.fillRect(x - 260, y - 260, 520, 520);
  }
  for (let i = 0; i < 1450; i++) {
    const x = Math.random() * 1200,
      y = Math.random() * 720;
    circle(c, x, y, i % 35 ? Math.random() * 1.15 : 1.65, i % 3 ? '#bed9ff99' : '#fff');
    if (i % 35 === 0) {
      c.fillStyle = '#adfaff99';
      c.fillRect(x - 5, y, 10, 0.7);
      c.fillRect(x, y - 5, 0.7, 10);
    }
  }
  return el;
}
function sprite(c: C, u: Unit, b: Battle) {
  const k = u.kind,
    h = u === b.player,
    color = u.red ? '#ff6757' : h ? '#ffce53' : '#49dfff';
  c.save();
  c.translate(u.x, u.y);
  if (h) circle(c, 0, 0, 35, '#62eaff14', b.shield > 2 ? '#6beaff' : '#ffe687');
  if (k === 14) planet(c, 0, 0, 50, '#187dc6', true);
  else if (k === 15 || k === 16 || k === 18) {
    const r = k === 15 ? 26 : 54;
    circle(c, 0, 0, r, '#321533', '#ee576b');
    c.rotate(b.time);
    for (let j = 0; j < 12; j++) {
      c.rotate(tau / 12);
      poly(c, k === 18 ? '#a866e1' : '#9a516b', r, -10, r + 12, 0, r * 0.55, 9);
    }
    circle(c, 0, 0, r * 0.53, k === 18 ? '#050316' : '#ff713f', '#ffdb91');
  } else {
    c.rotate(u.angle);
    if (h && b.stealth) c.globalAlpha = 0.45;
    const scale = h ? (k === 4 ? 1.5 : 1.1) : k >= 8 && k <= 12 ? 0.47 : k === 4 ? 1.12 : 0.77;
    c.scale(scale, scale);
    if (k === 17) {
      for (let j = 12; j >= 0; j--)
        circle(c, -j * 9, Math.sin(j * 0.6 + b.time * 4) * 14, 17 - j * 0.8, '#8041bb', '#ffa6ed');
      for (const q of [-1, 1]) poly(c, '#de598f', 15, 0, -10, 80 * q, -27, 48 * q, -60, 52 * q, -32, 0);
      poly(c, '#ffad52', 36, 0, -6, -18, -6, 18);
      circle(c, 10, 0, 6, '#541232');
    } else if (k === 13) {
      for (const l of layers)
        Array.from(b.design[l]).forEach((a, i) => {
          if (a === '.') return;
          c.fillStyle = a === 'G' ? '#ffe449' : a === 'E' ? '#7affff' : a === 'C' ? 'white' : b.design.color;
          c.fillRect(20 - Math.floor(i / 7) * 8, ((i % 7) - 3) * 8 - 4, 7.8, 7.8);
        });
    } else if (k === 20) {
      circle(c, 0, 0, 7, 'white', color);
      c.fillStyle = color;
      c.fillRect(3, -2, 12, 4);
    } else if (k === 19) {
      c.fillStyle = '#74ad66';
      c.fillRect(-13, -10, 26, 20);
      circle(c, 0, 0, 7, '#1f3948');
      c.fillStyle = 'white';
      c.fillRect(2, -2, 19, 4);
    } else if (k === 9 && h && b.robot) {
      c.fillStyle = 'white';
      for (const q of [-1, 1]) {
        c.fillRect(-17, q * 7 - 3, 16, 6);
        c.fillRect(0, q * 16 - 4, 23, 8);
      }
      circle(c, 0, 0, 12, color);
      c.fillStyle = '#152753';
      c.fillRect(5, -7, 5, 14);
    } else {
      poly(c, color, -20, -6, -33 - Math.sin(b.time * 23) * 4, 0, -20, 6);
      const wing = k >= 8 ? 25 : k === 3 ? 23 : k === 1 ? 16 : 11;
      for (const q of [-1, 1]) {
        poly(c, color, 14, 0, -17, wing * q, -10, 4 * q, -23, 10 * q, -18, 0);
        if (k === 1 || k === 4 || k === 0) poly(c, '#8899b1', 18, q * 9, -22, q * 17, -22, q * 7);
      }
      poly(c, k === 10 ? '#556583' : '#dce7fa', 29, 0, 10, -8, -22, -6, -19, 0, -22, 6, 10, 8);
      poly(c, '#526484', 29, 0, -19, 0, -22, 6, 10, 8);
      poly(c, color, 20, 0, -14, -4, -14, 4);
      if (k === 6 || k === 7) for (const x of [-13, 1, 14]) circle(c, x, 0, 4, '#29384b');
      else circle(c, 4, 0, 4, '#172842', '#ffffff');
    }
  }
  c.restore();
  if (u.hp < u.max || h || k >= 14) {
    const w = k >= 14 ? 68 : h ? 54 : 25,
      y = u.y - (h ? 41 : k >= 14 ? 60 : 17);
    c.fillStyle = '#142139';
    c.fillRect(u.x - w / 2, y, w, 5);
    c.fillStyle = color;
    c.fillRect(u.x - w / 2, y, (w * u.hp) / u.max, 5);
  }
}
export function draw(c: C, b: Battle, bg: HTMLCanvasElement) {
  const w = c.canvas.width,
    h = c.canvas.height;
  c.setTransform(w / 1000, 0, 0, h / 600, 0, 0);
  c.drawImage(bg, 0, 0, 1000, 600);
  if (b.inside) {
    c.fillStyle = '#101c33ee';
    c.fillRect(0, 0, 1000, 600);
    for (let x = 0; x <= 1000; x += 100) {
      c.strokeStyle = '#496082';
      c.strokeRect(x, 56, 100, 488);
    }
    for (const y of [50, 550]) beam(c, { x: 0, y }, { x: 1000, y }, '#ff6655', 6);
    label(c, 820, 205, '動力炉');
  } else {
    planet(c, 175, 460, 31, '#a69388');
    label(c, 175, 518, '修理');
    if (b.mode === 2)
      b.planets.forEach((a, i) => {
        planet(c, a.x, a.y, 47, ['#a7b3c4', '#ee693a', '#dda55d'][i]);
        label(c, a.x, a.y + 77, a.name + (a.progress === 1 ? ' ✓' : ' ' + Math.floor(a.progress * 100) + '%'));
      });
    if (b.mode === 3) {
      const locked = b.units.some(e => e.kind === 15);
      for (let r = 115; r > 40; r -= 17) circle(c, 850, 300, r, '#091537', locked ? '#bb526c' : '#58e6ff');
      label(c, 850, 305, locked ? '封鎖' : '突入');
    }
  }
  if (b.meteor) {
    const a = b.meteor;
    circle(c, a.x, a.y, 90, '#ff30194d', '#ff503b');
    circle(c, a.x, a.y, 75 * b.impact, '#ff340b30', '#ffbe61');
    label(c, a.x, a.y - 46, '隕石！');
  }
  if (b.warning) for (const e of b.units) if (e.red) beam(c, e, b.warning, '#ff3d54', 4);
  for (const u of b.units) if (u !== b.player) sprite(c, u, b);
  if (b.player.hp > 0) sprite(c, b.player, b);
  if (b.wing) {
    const w = b.wing;
    label(c, b.player.x, b.player.y + 52, '1P');
    if (w.hp > 0) {
      circle(c, w.x, w.y, 26, '#66ffad22', '#6fffb1');
      label(c, w.x, w.y + 46, '2P');
    }
  }
  for (const m of b.missiles) circle(c, m.pos.x, m.pos.y, 5, '#ffff8a');
  for (const f of b.fx) {
    c.globalAlpha = f.life / f.max;
    const d = (1 - c.globalAlpha) * f.size;
    if (f.style === 'burst') {
      for (const q of [-1, 1])
        poly(c, '#afbbce', f.x + q * d, f.y - 6, f.x + q * (d + 18), f.y, f.x + q * d, f.y + 7);
      circle(c, f.x, f.y, d * 0.75, '#ff762f99', '#ffda97');
      for (let j = 0; j < 10; j++) circle(c, f.x + d * Math.cos(j * 7), f.y + d * Math.sin(j * 7), 3, '#ffca83');
    } else if (f.style === 'ring') circle(c, f.x, f.y, d, '#ff912b44', f.color);
    else beam(c, f, f.end, f.color, f.size);
  }
  c.globalAlpha = 1;
  if (b.notice) label(c, 500, 50, b.note);
}
