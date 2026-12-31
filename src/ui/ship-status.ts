// 上から見た船。左が艦首。実際の砲塔の位置と修理状態から描く。
const panel = document.querySelector<HTMLCanvasElement>('#shipStatus');
const c = panel.getContext('2d');
let previous, lastState = '';

export function shipStatus(s) {
  panel.hidden = !s.ship || s.sub || !s.turrets?.length || s.stat.boat || s.stat.liner;
  if (panel.hidden) return;
  const broken = s.turrets.filter(t => t.broken);
  const state = Boolean(s.leak) + '/' + broken.length;
  if (previous === s && lastState === state) return;
  previous = s;
  lastState = state;
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.clearRect(0, 0, 180, 40);
  c.fillStyle = s.leak ? '#ff6860' : '#88decf';
  c.fill(new Path2D('M5 20 Q22 7 53 8 L108 9 Q123 10 123 14 L123 26 Q123 31 108 31 L53 32 Q22 33 5 20Z'));
  c.fillStyle = '#345065';
  c.fillRect(51, 14, 28, 12);
  c.fillRect(55, 11, 8, 18);
  for (const t of s.turrets) {
    const x = 64 + 110 * t.g.position.z / s.L;
    const y = 20 + Math.max(-8, Math.min(8, 18 * t.g.position.x / s.B));
    c.fillStyle = '#132d41';
    c.fillRect(x, y - 1, x < 64 ? -8 : 8, 2);
    c.beginPath();
    c.arc(x, y, t.broken ? 6 : 4, 0, 2 * Math.PI);
    c.fillStyle = t.broken ? '#d52329' : '#18344a';
    c.fill();
    c.fillStyle = 'white';
    c.textAlign = 'center';
    c.font = 'bold 12px sans-serif';
    if (t.broken) c.fillText('×', x, y + 4);
  }
  const labels = [broken.length && '砲塔故障', s.leak && '浸水'].filter(Boolean);
  panel.setAttribute('aria-label', labels.join('、') || '船体正常');
  c.fillStyle = labels.length ? '#ffaaa0' : '#a5ffe7';
  c.textAlign = 'center';
  c.font = 'bold 11px sans-serif';
  if (!labels.length) c.fillText('正常', 151, 24);
  labels.forEach((label, i) => c.fillText(label, 151, labels.length === 1 ? 24 : 16 + 15*i));
}
