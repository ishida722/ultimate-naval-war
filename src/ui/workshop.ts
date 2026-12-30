import { $ } from '../core/util';
import { cfg } from '../data/config';
import { parts, workshopSpec } from '../data/workshop';

export function setupWorkshop(update: () => void, rename: () => void) {
  const current = () => cfg.designs[cfg.designSlot];
  const history = cfg.designs.map(() => [] as string[]);
  let tool: keyof typeof parts = 'A';
  const panel = $('workshop');
  panel.innerHTML = `
    <div class="benchRow"><strong>乗り物工房</strong>
      <select id="garage" aria-label="作る場所"><option>1号機</option><option>2号機</option><option>3号機</option></select>
      <input id="machineName" maxlength="10" aria-label="乗り物の名前" placeholder="名前">
      <input id="paint" type="color" aria-label="色">
    </div>
    <p>パーツを選んで、マスを押そう！</p>
    <div class="benchRow"><div id="toolsBox"></div><div id="blueprint"></div></div>
    <div class="benchRow"><span id="partHint" role="status"></span><button id="undoPart">↶ 戻す</button></div>
    <p id="machineStats"></p>`;
  function render() {
    const d = current(), s = workshopSpec(d);
    $('garage').selectedIndex = cfg.designSlot;
    $('machineName').value = d.name;
    $('paint').value = d.color;
    for (const b of $('toolsBox').children) b.setAttribute('aria-pressed', String(b.dataset.part === tool));
    for (const [i, b] of Array.from<HTMLButtonElement>($('blueprint').children).entries()) {
      const k = d.grid[i];
      b.dataset.part = k;
      const part = parts[k];
      b.textContent = k === 'C' ? '▲' : k === '.' ? '' : part[1];
      b.setAttribute('aria-label', (Math.floor(i / 7)+1) + '行' + (i%7+1) + '列 ' +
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
    b.disabled = i === 24;
    b.onclick = () => {
      const d = current();
      if (d.grid[i] === tool) return;
      if (tool === 'G' && workshopSpec(d).guns >= 7) {
        $('partHint').textContent = '大砲はいっぱいだよ';
        return;
      }
      const past = history[cfg.designSlot];
      past.push(d.grid);
      if (past.length > 50) past.shift();
      d.grid = d.grid.slice(0, i) + tool + d.grid.slice(i + 1);
      apply();
    };
    $('blueprint').append(b);
  }
  $('undoPart').onclick = () => {
    const grid = history[cfg.designSlot].pop();
    if (grid) { current().grid = grid; apply(); }
  };
  $('garage').onchange = () => { cfg.designSlot = $('garage').selectedIndex; apply(); };
  $('machineName').oninput = () => { current().name = $('machineName').value; rename(); };
  $('paint').onchange = () => { current().color = $('paint').value; apply(); };
  render();
}
