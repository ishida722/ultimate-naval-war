import { $ } from '../core/util';
import { cfg } from '../data/config';
import { layers, parts, workshopSpec } from '../data/workshop';

export function setupWorkshop(update: () => void, rename: () => void) {
  const current = () => cfg.designs[cfg.designSlot];
  type Layer = typeof layers[number];
  let level: Layer = 'grid';
  const history = cfg.designs.map(() => [] as { level: Layer; grid: string }[]);
  let tool: keyof typeof parts = 'A';
  const panel = $('workshop');
  panel.innerHTML = `
    <div class="benchRow"><strong>乗り物工房</strong>
      <select id="garage" aria-label="作る場所"><option>1号機</option><option>2号機</option><option>3号機</option></select>
      <input id="machineName" maxlength="10" aria-label="乗り物の名前" placeholder="名前">
      <input id="paint" type="color" aria-label="色">
    </div>
    <div id="levels" class="benchRow" aria-label="積む高さ">
      <span>高さ</span><button>1段目</button><button>2段目</button><button>3段目</button>
    </div>
    <div class="benchRow"><div id="toolsBox"></div><div id="blueprint"></div></div>
    <div class="benchRow"><span id="partHint" role="status"></span><button id="undoPart">↶ 戻す</button></div>
    <p id="machineStats"></p>`;
  const levels = document.querySelectorAll<HTMLButtonElement>('#levels button');
  levels.forEach((button, n) => {
    button.onclick = () => { level = layers[n]; render(); };
  });
  function render() {
    levels.forEach((button, n) => button.setAttribute('aria-pressed', String(level === layers[n])));
    const d = current(), s = workshopSpec(d);
    $('garage').selectedIndex = cfg.designSlot;
    $('machineName').value = d.name;
    $('paint').value = d.color;
    for (const b of $('toolsBox').children) b.setAttribute('aria-pressed', String(b.dataset.part === tool));
    for (const [i, b] of Array.from<HTMLButtonElement>($('blueprint').children).entries()) {
      const k = d[level][i];
      b.disabled = k === 'C';
      const below = layers.slice(0, layers.indexOf(level)).reverse().find(l => d[l][i] !== '.');
      const above = layers.slice(layers.indexOf(level)+1).some(l => d[l][i] !== '.');
      b.classList.toggle('above', above);
      b.classList.toggle('ghost', !!below && k === '.');
      b.dataset.part = k;
      const part = parts[k];
      b.textContent = k === 'C' ? '▲' : k === '.' ? '' : part[1];
      if (below && k === '.') b.textContent = d[below][i] === 'C' ? '▲' : parts[d[below][i]][1];
      b.setAttribute('aria-label', (layers.indexOf(level)+1) + '段目 ' + (Math.floor(i / 7)+1) + '行' + (i%7+1) + '列 ' +
        (k === 'C' ? '操縦席・前向き' : k === '.' ? '空き' : part[0]));
    }
    $('partHint').textContent = parts[tool][2];
    $('undoPart').disabled = !history[cfg.designSlot].length;
    $('machineStats').textContent = [s.tower === 'sky' ? '飛べる！' : '水上走行', '速さ ' + s.speed,
      '耐久力 ' + s.hp, '大砲 ' + s.guns].join('　');
  }
  function apply() {
    render();
    update();
  }
  for (const k of Object.keys(parts) as (keyof typeof parts)[]) {
    const b = document.createElement('button');
    b.dataset.part = k;
    b.textContent = parts[k][0];
    b.onclick = () => { tool = k; render(); };
    $('toolsBox').append(b);
  }
  for (let i = 0; i < 49; i++) {
    const b = document.createElement('button');

    b.onclick = () => {
      const d = current();
      if (d[level][i] === tool) return;
      if (tool === 'G' && workshopSpec(d).guns >= 7) {
        $('partHint').textContent = '大砲はいっぱいだよ';
        return;
      }
      const past = history[cfg.designSlot];
      past.push({ level, grid: d[level] });
      if (past.length > 50) past.shift();
      d[level] = d[level].slice(0, i) + tool + d[level].slice(i + 1);
      apply();
    };
    $('blueprint').append(b);
  }
  $('undoPart').onclick = () => {
    const last = history[cfg.designSlot].pop();
    if (last) { level = last.level; current()[level] = last.grid; apply(); }
  };
  $('garage').onchange = () => { level = 'grid'; cfg.designSlot = $('garage').selectedIndex; apply(); };
  $('machineName').oninput = () => { current().name = $('machineName').value; rename(); };
  $('paint').onchange = () => { current().color = $('paint').value; apply(); };
  render();
}
