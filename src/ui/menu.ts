import { setupWorkshop } from './workshop';
import { WORKSHOP } from '../data/workshop';
import { $, clamp } from '../core/util';
import { SHIPS } from '../data/ships';
import { catapultPlane } from '../models/ships/catapult';
import { PLANES, planeCat } from '../data/planes';
import { LCS, TANKS } from '../data/vehicles';
import { CARRIERS, DECKS, JETS, LIM, OWN } from '../data/carriers';
import { DIFF, MAPS } from '../data/rules';
import { boatSpec, cvSpec, ownSpec, shipName } from '../data/specs';
import { RB, RBNAME, ROBO, UP, cfg, rbName } from '../data/config';
import { BLIM, BOATGUN, GUNS, MLIM, MODGUN, MODK } from '../data/custom';
import { operations, regions, rules } from '../modes/operations';
import { game } from '../game/state';
import { OCTO_NAME } from '../models/kaiju/shiomaru';
import { gouranHP, octopusHP, KJHP, KJNAME, iwaName, tenName } from '../game/kaiju';
import { setMap, showcase } from '../game/launch';
import { DMGOAL } from '../modes/deathmatch';
import { TT } from '../modes/escort';
import { MANC } from '../game/infantry';
import { release } from './input';

// 国と種類の分類。どこにも入らないものは「その他」
const NAT = {
  jp: '陸奥 金剛 雪風 三笠 こんごう あたご かが そうりゅう型 たいげい型 伊400型 大和 武蔵 長門 まや もがみ いずも 赤城 F-2 零戦 紫電改 彗星 九九式艦爆 九七式艦攻 C-2 CH-47J 10式戦車'.split(
    ' ',
  ),
  us: [
    'ミズーリ',
    'タイコンデロガ級',
    'ジェラルド・R・フォード',
    'エンタープライズ',
    'バージニア級',
    'アイオワ',
    'パトロールボート',
    'アーレイ・バーク級',
    'ズムウォルト級',
    'ニミッツ',
    'F-15',
    'F-22 ラプター',
    'F-35',
    'F-16',
    'F/A-18 ホーネット',
    'F-14 トムキャット',
    'P-51',
    'SBD ドーントレス',
    'TBF アヴェンジャー',
    'A-1 スカイレイダー',
    'F4U コルセア',
    'MQ-9 リーパー',
    'X-47B',
    'AH-64 アパッチ',
    'AH-1 コブラ',
    'UH-60 ブラックホーク',
    'B-29',
    'B-52',
    'B-2',
    'A-10',
    'AC-130 ガンシップ',
    'M1 エイブラムス',
  ],
  ru: ['オーロラ', 'タイフーン級', 'キーロフ級', 'アドミラル・クズネツォフ', 'T-34'],
  se: ['JAS 39 グリペン'],
  gb: [
    'ウォースパイト', 'キング・ジョージ5世', 'ロドニー', 'ベルファスト', 'アスチュート級',
    'プリンス・オブ・ウェールズ（空母）', 'ホーカー ハリケーン', 'シーフューリー', 'タイフーン FGR4', 'ソードフィッシュ',
    'ドレッドノート',
    'フッド',
    'プリンス・オブ・ウェールズ',
    'ネルソン',
    'ヴィクトリー',
    'タイタニック',
    'デアリング級',
    'クイーン・エリザベス',
    'スピットファイア',
  ],
  de: ['ティルピッツ', 'ビスマルク', 'シャルンホルスト', 'Uボート VII型', 'Ju 87 スツーカ', 'ティーガーI'],
  fr: ['ミラージュ2000', 'リシュリュー', 'シャルル・ド・ゴール', 'ラファール'],
  it: ['ヴィットリオ・ヴェネト'],
};
export const natOf = n =>
    TANKS[n]?.g === 'sf'
      ? 'etc'
      : TANKS[n]?.g || (PLANES[n]?.ru ? 'ru' : Object.keys(NAT).find(k => NAT[k].includes(n)) || 'etc'),
  tkG = n => ['de','fr','il'].includes(TANKS[n].g) ? 'world' : TANKS[n].g || { '10式戦車': 'jp', 'M1 エイブラムス': 'us' }[n] || 'old';
export const TABS = { game: '遊び方', ship: '船', workshop: '工房', plane: '航空機', tank: '車両', more: '難易度' },
  NATS = {
    all: 'すべて',
    jp: '日本',
    us: '米国',
    ru: 'ロシア',
    gb: '英国',
    de: 'ドイツ',
    fr: 'フランス',
    it: 'イタリア',
    se: 'スウェーデン',
    il: 'イスラエル',
    etc: 'その他',
  },
  TABH = {
    遊び方: 'game',
    戦艦: 'ship',
    現代の船: 'ship',
    潜水艦: 'ship',
    '巡洋艦、駆逐艦': 'ship',
    歴史的な船: 'ship',
    小型艇: 'ship',
    空母: 'ship',
    上陸船: 'tank',
    ロボット: 'tank',
    昔の戦車: 'tank',
    強化: 'more',
    怪獣イベント: 'more',
    怪獣の種類: 'more',
    難易度: 'more',
    天気: 'more',
    海域: 'more',
    無線: 'more',
    兵士の種類: 'game',
  };
let tab = 'game',
  nat = 'all';
function tabs() {
  const el: HTMLElement = $('tabs');
  if (!el.firstChild) {
    for (const [o, set] of [
      [
        TABS,
        v => {
          tab = v;
          if (v === 'workshop') {
            cfg.ship = WORKSHOP;
            game.focus = 'ship';
            changed('ship');
          } else if (v === 'ship' || v === 'plane' || v === 'tank') {
            game.focus = v;
            changed();
          }
          $('opts').scrollTop = 0;
        },
      ],
      [
        NATS,
        v => {
          nat = v;
        },
      ],
    ] as [Record<string, string>, (v: string) => void][]) {
      const d = document.createElement('div');
      for (const k in o) {
        const b = document.createElement('button');
        b.textContent = o[k];
        b.dataset.t = k;
        b.onclick = () => {
          set(k);
          tabs();
        };
        d.append(b);
      }
      el.append(d);
    }
  }
  const unit = tab === 'ship' || tab === 'plane' || tab === 'tank';
  el.children[1].classList.toggle('off', !unit);
  el.children[0]
    .querySelectorAll<HTMLElement>('button')
    .forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === tab)));
  el.children[1]
    .querySelectorAll<HTMLElement>('button')
    .forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === nat)));
  let cat = 'game',
    show = true;
  for (const e of $('opts').children) {
    if (e.tagName === 'H1' || e === el) continue;
    if (e.id === 'workshop') {
      e.hidden = tab !== 'workshop';
      continue;
    }
    if (e.id === 'spec') {
      e.classList.toggle('off', !unit);
      continue;
    }
    if (e.tagName === 'H2') {
      const t = e.textContent;
      cat = TABH[t] || (t.includes('車両') ? 'tank' : 'plane');
      const p = e.nextElementSibling;
      let n = 0;
      if (cat === tab && unit)
        for (const b of p.children) {
          const on = nat === 'all' || !!LCS[b.dataset.v] || natOf(b.dataset.v) === nat;
          b.classList.toggle('off', !on);
          n += +on;
        }
      show = cat === tab && (!unit || n > 0);
    }
    e.classList.toggle('off', !show);
  }
}
const save = () => {
  try {
    localStorage.setItem('unw', JSON.stringify(cfg));
  } catch {}
};
let dirty = false;
function pick(id, list, k) {
  $(id).innerHTML = '';
  for (const [v, n] of list) {
    const b = document.createElement('button');
    b.textContent = n;
    b.onclick = () => {
      if (k === 'ship' && v === WORKSHOP) {
        $('tabs').querySelector('[data-t=workshop]').click();
        return;
      }
      if (k === 'game' && cfg.game !== v) cfg.frontShip = '';
      cfg[k] = v;
      if (k === 'ship' && v === TT) cfg.game = 'escort';
      game.focus =
        k === 'plane' || k === 'tank' || k === 'lc' || k === 'cv' || (k === 'kaiju' && v !== 'off')
          ? k
          : k === 'kj'
            ? 'kaiju'
            : 'ship';
      changed(k);
    };
    b.dataset.v = v;
    $(id).append(b);
  }
}
for (const [id, b] of [
  ['pShip', 0],
  ['pBoat', 1],
  ['pMod', 2],
  ['pSub', 3],
  ['pCr', 4],
  ['pHist', 5],
])
  pick(
    id,
    Object.keys(SHIPS)
      .filter(n => (SHIPS[n].subm ? 3 : SHIPS[n].modern ? 2 : SHIPS[n].cat || SHIPS[n].boat || 0) === b)
      .map(n => [n, n]),
    'ship',
  );
pick(
  'pCv',
  [...Object.keys(CARRIERS), ...Object.keys(OWN)].map(n => [n, n]),
  'cv',
);
for (const [id, b] of [
  ['pPlane', 0],
  ['pProp', 1],
  ['pDive', 5],
  ['pAtk', 6],
  ['pTorp', 8],
  ['pDrone', 7],
  ['pHeli', 3],
  ['pBomb', 2],
  ['pTr', 4],
])
  pick(
    id,
    Object.keys(PLANES)
      .filter(n => planeCat(PLANES[n]) === b)
      .map(n => [n, n]),
    'plane',
  );
for (const g of ['jp', 'us', 'ru', 'gb', 'world', 'old', 'sf'])
  pick(
    'pT' + g,
    Object.keys(TANKS)
      .filter(n => tkG(n) === g)
      .map(n => [n, n]),
    'tank',
  );
pick(
  'pLc',
  Object.keys(LCS).map(n => [n, n]),
  'lc',
);
pick('pRobot', [[ROBO, RBNAME]], 'tank');
pick(
  'pDiff',
  Object.entries(DIFF).map(([k, d]) => [k, d.name]),
  'diff',
);
pick(
  'pRadio',
  [
    ['voice', '音声と文字'],
    ['text', '文字だけ'],
    ['off', 'なし'],
  ],
  'radio',
);
pick(
  'pSol',
  Object.entries(MANC).map(([k, v]) => [k, v.n]),
  'sol',
);
pick('pWeather',[['clear','晴れ'],['night','夜戦'],['storm','雷雨'],['waves','大波'],['snow','雪']],'weather');
pick('pRole',[['inf','歩兵'],['tank','戦車'],['air','航空機'],['ship','戦艦']],'frontRole');
pick('pNaval',[['大和','大和'],['ビスマルク','ビスマルク']],'frontShip');
pick(
  'pGame',
  [
    ['base', '基地攻略'],
    ...Object.entries(operations),
    ['flag', '旗取り合戦'],
    ['dm', 'チームデスマッチ'],
    ['dogfight', '空中戦'],
    ['front', '陸上大決戦'],
    ['armor', '戦車戦'],
    ['inf', '歩兵戦'],
    ['fleet', '艦隊決戦'],
    ['escort', '護衛ミッション'],
  ],
  'game',
);
pick(
  'pKaiju',
  [
    ['off', 'なし'],
    ['on', '途中で出現'],
    ['now', 'すぐに出現'],
  ],
  'kaiju',
);
pick(
  'pKj',
  [
    ['gou', KJNAME],
    ['ten', '空の怪獣'],
    ['iwa', '岩の怪獣'],
    ['octo', '大ダコ・シオマル'],
    ['both', 'すべて'],
  ],
  'kj',
);
$('kjName').oninput = e => {
  cfg.kjName = e.target.value.trim().slice(0, 12);
  save();
  if (game.focus === 'kaiju') kjSpec();
  if (game.kj?.ten) game.kj.name = tenName();
};
pick(
  'pPower',
  [
    ['off', 'なし'],
    ['on', '強化モード'],
  ],
  'power',
);
pick(
  'pMap',
  Object.entries(MAPS).map(([k, d]) => [k, d.name]),
  'map',
);
const OWNIN = [
  ['vName', 'name'],
  ['vNum', 'num'],
  ['vColor', 'color'],
  ['vDeck', 'deck'],
  ['vJet', 'jet'],
  ['vWing', 'wing'],
  ['vGuns', 'guns'],
  ['vL', 'L'],
  ['vHp', 'hp'],
  ['vSpeed', 'speed'],
];
const BTIN = [
  ['bName', 'name'],
  ['bNum', 'num'],
  ['bColor', 'color'],
  ['bGun', 'gun'],
  ['bMis', 'mis'],
  ['bL', 'L'],
  ['bHp', 'hp'],
  ['bSpeed', 'speed'],
];
$('bGun').replaceChildren(...Object.entries(BOATGUN).map(([k, v]) => new Option(v.name, k)));
for (const [i, k] of BTIN)
  $(i).oninput = e => {
    const u = cfg.boat;
    u[k] = BLIM[k] ? clamp(Math.round(+e.target.value) || 0, ...BLIM[k]) : e.target.value;
    game.focus = 'ship';
    if (k === 'name') {
      save();
      $('spec').textContent = $('spec').textContent.replace(/^[^　]*/, u.name.replace(/　/g, ' ') || cfg.ship);
    } else changed('ship');
  };
$('bNum').onblur = () => changed('ship');
$('iwaName').oninput = e => {
  cfg.iwaName = e.target.value.trim().slice(0, 12);
  game.focus = 'kaiju';
  save();
  kjSpec();
};
$('rbName').oninput = e => {
  cfg.rbName = e.target.value.trim().slice(0, 12);
  game.focus = 'tank';
  changed('tank');
};
$('rbColor').oninput = e => {
  cfg.rbColor = e.target.value;
  game.focus = 'tank';
  changed('tank');
};
const MDIN = [
  ['mName', 'name'],
  ['mKind', 'kind'],
  ['mNum', 'num'],
  ['mColor', 'color'],
  ['mGun', 'gun'],
  ['mMis', 'mis'],
  ['mJet', 'jet'],
  ['mWing', 'wing'],
  ['mLen', 'len'],
  ['mHp', 'hp'],
  ['mSpeed', 'speed'],
];
$('mKind').replaceChildren(...Object.entries(MODK).map(([k, v]) => new Option(v[1], k)));
$('mGun').replaceChildren(...MODGUN.map(k => new Option(GUNS[k].name, k)));
$('mJet').replaceChildren(...JETS.map(n => new Option(n, n)));
for (const [i, k] of MDIN)
  $(i).oninput = e => {
    const u = cfg.mod;
    u[k] = MLIM[k] ? clamp(Math.round(+e.target.value) || 0, ...MLIM[k]) : e.target.value;
    game.focus = 'ship';
    if (k === 'name') {
      save();
      $('spec').textContent = $('spec').textContent.replace(/^[^　]*/, u.name.replace(/　/g, ' ') || cfg.ship);
    } else changed('ship');
  };
$('mNum').onblur = () => changed('ship');
const UPIN = [
  ['uAtk', 'atk'],
  ['uHp', 'hp'],
  ['uSpd', 'spd'],
  ['uRate', 'rate'],
];
for (const [i, q] of UPIN)
  $(i).oninput = e => {
    cfg.up[q] = +e.target.value;
    changed('up');
  };
$('uMax').onclick = () => {
  for (const q in UP) cfg.up[q] = 5;
  changed('up');
};
const kjSpec = () =>
  ($('spec').textContent =
    cfg.kj === 'both'
      ? `${KJNAME}、${tenName()}、${iwaName()}、${OCTO_NAME}が順番に出現`
      : cfg.kj === 'octo'
        ? `${OCTO_NAME}　耐久力 ${octopusHP()}　スミと8本の腕で攻撃`
      : cfg.kj === 'iwa'
        ? `${iwaName()}　耐久力 ${KJHP[cfg.diff]}　岩投げ、衝撃波、突進で攻撃`
        : cfg.kj === 'gou'
          ? `${KJNAME}　耐久力 ${gouranHP()}　光線と爪で攻撃。体力が半分になると激怒！`
          : `${tenName()}　耐久力 ${Math.round(KJHP[cfg.diff] * 0.75)}　パンチ、キック、ビーム、突風で攻撃`);
setupWorkshop(() => changed('ship'), () => { save(); showTeam(); });
function showTeam() {
  if (cfg.game === 'front') {
    const role = cfg.frontRole === 'air' ? cfg.plane : cfg.frontRole === 'inf' ? MANC[cfg.sol].n :
      cfg.frontRole === 'tank' ? (cfg.tank === ROBO ? '10式戦車' : cfg.tank) : '戦艦';
    const ship = cfg.frontShip || 'まだ選んでいません';
    $('team').textContent = cfg.frontRole === 'ship' ? '乗る戦艦：' + ship : role + '　援護する戦艦：' + ship;
    return;
  }
  $('team').textContent =
    `編成：${shipName()}、${cfg.own[cfg.cv]?.name || cfg.cv}、${cfg.plane}、${cfg.tank === ROBO ? rbName() : cfg.tank}`;
}
$('skyName').oninput = e => {
  cfg.sky.name = e.target.value;
  save();
  showTeam();
};
export function changed(k?) {
  showTeam();
  if (k === 'kj' && cfg.kaiju === 'off') cfg.kaiju = 'on';
  save();
  $('buildKj').hidden = cfg.kaiju === 'off' || cfg.kj === 'gou' || cfg.kj === 'octo';
  for (const n of ['kjName', 'iwaName', 'rbName']) if ($(n) !== document.activeElement) $(n).value = cfg[n];
  $('rbColor').value = cfg.rbColor;
  $('kjName').parentElement.hidden = cfg.kj === 'iwa';
  $('iwaName').parentElement.hidden = cfg.kj === 'ten';
  $('buildRb').hidden = cfg.tank !== ROBO;
  for (const [id, q] of [
    ['pShip', 'ship'],
    ['pBoat', 'ship'],
    ['pMod', 'ship'],
    ['pSub', 'ship'],
    ['pCr', 'ship'],
    ['pHist', 'ship'],
    ['pCv', 'cv'],
    ['pPlane', 'plane'],
    ['pProp', 'plane'],
    ['pDive', 'plane'],
    ['pAtk', 'plane'],
    ['pTorp', 'plane'],
    ['pDrone', 'plane'],
    ['pHeli', 'plane'],
    ['pBomb', 'plane'],
    ['pTr', 'plane'],
    ['pTjp', 'tank'],
    ['pTus', 'tank'],
    ['pTru', 'tank'],
    ['pTgb', 'tank'],
    ['pTworld', 'tank'],
    ['pTold', 'tank'],
    ['pLc', 'lc'],
    ['pRobot', 'tank'],
    ['pDiff', 'diff'],
    ['pPower', 'power'],
    ['pKaiju', 'kaiju'],
    ['pKj', 'kj'],
    ['pGame', 'game'], ['pRole','frontRole'], ['pNaval','frontShip'],
    ['pRadio', 'radio'],
    ['pSol', 'sol'],
    ['pTsf', 'tank'],
    ['pWeather','weather'],
    ['pMap', 'map'],
  ])
    $(id)
      .querySelectorAll('button')
      .forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === cfg[q])));
  $('chart').hidden = cfg.game !== 'world';
  if(cfg.game==='world') {
    $('pRegion').replaceChildren();
    regions.forEach((name,i)=>{
      const b=document.createElement('button');
      b.textContent=(cfg.territory & (1<<i) ? '★ ' : '')+name;
      b.setAttribute('aria-pressed',String(cfg.region===i));
      b.onclick=()=>{cfg.region=i;changed();};
      $('pRegion').append(b);
    });
  }
  const front = cfg.game === 'front';
  $('frontOptions').hidden = !front;
  $('navalLabel').textContent = cfg.frontRole === 'ship' ? '乗る戦艦を選んでね' : '援護してくれる戦艦を選んでね';
  $('go').textContent = front && !cfg.frontShip ? '大和かビスマルクを選ぶ' : '1人で出撃';
  for (const n of ['hSol', 'pSol', 'solT']) $(n).hidden = !['lab','inf','base','islands','world','build'].includes(cfg.game) && !(front && cfg.frontRole === 'inf');
  $('solT').textContent = MANC[cfg.sol].t;
  $('rule').textContent =
    rules[cfg.game] || (front ? '歩兵20人、戦車10台、航空機10機の大決戦！ 敵の戦車・歩兵・戦艦を全部倒し、残った敵機から30秒守ろう。敵機も全部倒せばすぐ勝ち！戦艦に乗らないときは「援護砲撃」で助けを呼べるよ。'
      : cfg.game === 'dogfight'
      ? '「航空機」で好きな機体を選んで空からスタート！ 敵機を全部落とせば勝ち。戦闘機や空中船がおすすめ。'
      : cfg.game === 'armor'
      ? '「車両」で戦車を選んで、草原で戦おう！ 敵の戦車を全部倒したら勝ち。ロボットを選んだときは10式戦車で出発します。'
      : cfg.game === 'flag'
      ? '敵の旗を取り、自分の陣地へ持ち帰ると1点です。先に3点取ると勝ちです。敵のボートも、こちらの旗を取りに来ます。'
      : cfg.game === 'dm'
        ? `味方チームと敵チームの対戦です。1つ撃破すると1点で、先に${DMGOAL}点取るか、4分後に得点が多いチームの勝ちです。撃破されても復活できます。`
        : cfg.game === 'inf'
          ? '味方の歩兵20人と敵の歩兵20人の勝負です。あなたも歩兵の1人になり、兵士の種類を選べます。倒されると別の味方に交代し、相手を全員倒したチームの勝ちです。'
          : cfg.game === 'fleet'
            ? '味方の艦隊20隻と敵の艦隊20隻の勝負です。あなたは1隻を操縦し、沈むと近くの味方の船に交代します。先に相手を全部沈めるか、10分後に残りの隻数が多いチームの勝ちです。旗艦が沈むと、そのチームの攻撃力が下がります。'
            : cfg.game === 'escort'
              ? '客船タイタニックを、敵の攻撃と氷山から守り、目的地の港まで送り届けます。氷山は大砲で壊せます。「客船」のボタンを押すと、自分で操縦できます。タイタニックに武器はありません。'
              : '敵基地を攻略すると作戦成功です。');
  $('buildBt').hidden = !SHIPS[cfg.ship].boat || !SHIPS[cfg.ship].own;
  $('buildMd').hidden = cfg.ship !== 'オリジナル現代艦';
  for (const [i, k] of MDIN) {
    const e = $(i);
    if (e !== document.activeElement) e.value = cfg.mod[k];
    if (e.type === 'range') e.previousElementSibling.textContent = cfg.mod[k];
  }
  document.querySelectorAll<HTMLElement>('#buildMd .run').forEach(e => (e.hidden = cfg.mod.kind !== 'tenyoku'));
  for (const [i, k] of BTIN) {
    const e = $(i);
    if (e !== document.activeElement) e.value = cfg.boat[k];
    if (e.type === 'range') e.previousElementSibling.textContent = cfg.boat[k];
  }
  $('buildUp').hidden = cfg.power !== 'on';
  for (const [i, q] of UPIN) {
    $(i).value = cfg.up[q];
    $(i).previousElementSibling.textContent = '×' + (1 + UP[q] * cfg.up[q]).toFixed(1);
  }
  const sky = cfg.ship === '空飛ぶ戦艦';
  const design = sky ? cfg.sky : cfg;
  $('build').hidden = !sky && cfg.ship !== 'オリジナル戦艦';
  $('skyLabel').hidden = !sky;
  if (document.activeElement !== $('skyName')) $('skyName').value = cfg.sky.name;
  $('cColor').value = design.color;
  $('cGuns').value = design.guns;
  $('cArmor').value = design.armor;
  $('cSpeed').value = design.speed;
  $('gN').textContent = design.guns;
  $('aN').textContent = design.armor;
  $('sN').textContent = design.speed;
  const u = cfg.own[cfg.cv];
  $('buildCv').hidden = !u;
  if (u) {
    const opt = (e, l, v) => {
      if (e.dataset.k !== cfg.cv) {
        e.dataset.k = cfg.cv;
        e.replaceChildren(...l.map(([a, b]) => new Option(b, a)));
      }
      e.value = v;
    };
    opt($('vDeck'), Object.entries(DECKS[cfg.cv]), u.deck);
    opt(
      $('vJet'),
      JETS.map(n => [n, n]),
      u.jet,
    );
    $('vGunsL').hidden = !u.guns;
    for (const [i, k] of OWNIN) {
      const e = $(i);
      if (k in u && e !== document.activeElement) e.value = u[k];
      if (e.type === 'range') e.previousElementSibling.textContent = u[k] ?? '';
    }
  }
  if (game.focus === 'kaiju') return void (kjSpec(), game.state === 'menu' && showcase());
  const cs = cvSpec(cfg.cv),
    s = SHIPS[cfg.ship].boat ? boatSpec(cfg.ship) : { ...SHIPS[cfg.ship], ...ownSpec() },
    p = PLANES[cfg.plane],
    tk = TANKS[cfg.tank];
  $('spec').textContent =
    game.focus === 'cv'
      ? `${u?.name || cfg.cv}　速力 ${cs.speed}　耐久力 ${cs.hp}　艦載機 ${cs.jet} ${cs.wing}機${cs.guns ? `　主砲 ${cs.guns}基${cs.guns * 3}門` : ''}`
      : game.focus === 'tank' && !tk
        ? `${rbName()}　速力 ${RB.speed}　耐久力 ${RB.hp}　砲、拳、ミサイル ${RB.mis}発　海の上も移動`
        : game.focus === 'lc'
          ? `${cfg.lc}　速力 ${LCS[cfg.lc].speed}　耐久力 ${LCS[cfg.lc].hp}　車両 ${LCS[cfg.lc].cars}両と歩兵 ${LCS[cfg.lc].men}人を輸送${LCS[cfg.lc].mis ? `　ロケット ${LCS[cfg.lc].mis}発` : ''}`
          : game.focus === 'tank'
            ? `${cfg.tank}　速力 ${tk.speed}　${tk.wn || '戦車砲'}　攻撃力 ${tk.damage}${tk.mis ? `　ミサイル ${tk.mis}発` : ''}　耐久力 ${tk.hp}${tk.amph ? '　海の上も移動' : ''}`
            : game.focus === 'plane'
              ? `${cfg.plane}　速力 ${p.speed}　${p.bombs ? `爆弾 ${p.bombs}発` : p.tr ? `歩兵 ${p.troops}人と戦車を輸送` : `${p.laser ? 'レーザー　' : ''}攻撃力 ${p.damage}`}${p.torp ? `　魚雷 ${p.torp}` : ''}${p.ord && !p.heli ? `　${p.prop ? 'ロケット' : 'ミサイル'} ${p.rk}発　爆弾 ${p.ord.n}発` : ''}${p.heli && !p.tr ? `　ミサイル ${p.rocket}×${p.pair}発${p.ord ? `　爆弾 ${p.ord.n}発` : ''}` : ''}　耐久力 ${p.hp}`
              : `${shipName()}　速力 ${s.speed}　耐久力 ${s.hp}　${s.kind === 'union' ? '10隻合体・浮き袋100個×大和級三連装砲3基＝300基（900門）' : s.kind === 'assault' ? '砂浜の近くで「一斉上陸」 戦車10両と歩兵30人' : s.kind === 'hangar' ? '「ロボット」で出動！' : s.wing && s.subm ? '浮上して「発艦」 最大3機' : s.kind === 'cloud' ? `上昇・下降　主砲${s.guns*s.barrels}門　「発艦」最大${s.wing}機${s.airdrop ? "　部隊・戦車投下" : ""}` : s.kind === 'supply' ? '600m以内の味方の船を自動修理。次の砲撃も早くなるよ！' : s.liner ? '武器なしの客船　遊び方は「護衛ミッション」になります' : s.broad ? '左右の大砲 104門　横にいる敵を撃つ' : s.tor ? `${GUNS[s.gun].name}　魚雷 ${s.tor}発` : s.gun === 'cr' ? `${GUNS.cr.name} ${s.guns}門` : s.cl ? `主砲 ${s.cl.tur.reduce((n, t) => n + ((t[5] || 1) < 0.8 ? 0 : t[4] || s.barrels), 0)}門` : s.subm ? `魚雷 ${s.tn}発　${s.mis ? `ミサイル ${s.mis}発` : '甲板の大砲'}　潜航できる` : s.gun ? `${GUNS[s.gun].name}　ミサイル ${s.mis}発${s.wing ? `　艦載機 ${s.jet} ${s.wing}機　滑走路 2本` : ''}` : `主砲 ${s.guns}基${s.guns * s.barrels}門${s.mis ? `　ミサイル ${s.mis}発` : ''}${s.wing ? `　艦載機 ${s.jet} ${s.wing}機　滑走路 2本` : ''}`}`;
  const jet = game.focus === 'ship' && catapultPlane(s, cfg.plane);
  if (jet) $('spec').textContent += '　カタパルトで「発艦」 '+jet+' 最大2機';
  if (game.state === 'menu') {
    if (k === 'map') setMap();
    showcase();
  }
}
for (const [i, k] of [
  ['cColor', 'color'],
  ['cGuns', 'guns'],
  ['cArmor', 'armor'],
  ['cSpeed', 'speed'],
])
  $(i).oninput = e => {
    const design = cfg.ship === '空飛ぶ戦艦' ? cfg.sky : cfg;
    design[k] = k === 'color' ? e.target.value : +e.target.value;
    game.focus = 'ship';
    changed(k);
  };
for (const [i, k] of OWNIN)
  $(i).oninput = e => {
    const u = cfg.own[cfg.cv];
    if (!u || !(k in u)) return;
    u[k] = LIM[k] ? clamp(Math.round(+e.target.value) || 0, ...LIM[k]) : e.target.value;
    game.focus = 'cv';
    if (k === 'name') {
      save();
      $('spec').textContent = $('spec').textContent.replace(/^[^　]*/, u.name.replace(/　/g, ' ') || cfg.cv);
    } else changed('cv');
  };
$('vNum').onblur = () => changed('cv');
export function menu() {
  cfg.frontShip = '';
  release();
  game.state = 'menu';
  game.flying = false;
  $('menu').hidden = false;
  $('back').hidden = $('game').hidden = $('end').hidden = true;
  $('game').hidden = true;
  $('end').hidden = true;
  $('msg').classList.remove('on');
  setMap();
  changed();
  tabs();
}
