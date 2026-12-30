export const WORKSHOP = '乗り物工房';
export const parts = {
  A: ['装甲', '盾', 'じょうぶになる'],
  E: ['エンジン', '炎', '速くなる'],
  W: ['つばさ', '翼', '2つで空を飛べる'],
  T: ['タイヤ', '輪', '小回りがきく'],
  B: ['キャタピラ', '帯', '前後につなぐと長くなるよ'],
  G: ['大砲', '砲', 'いっしょに発射！ 追加は6つまで'],
  '.': ['消す', '×', 'マスを押して外す'],
} as const;
export const layers = ['grid', 'middle', 'top'] as const;
const empty = '.'.repeat(49);
export type Design = { name: string; color: string } & Record<typeof layers[number], string>;
export const samples: Design[] = [
  { middle: empty, top: empty, name: 'ツバメ号', color: '#187bb8', grid: '...A.../..GAG../..AAA../WWACAWW/.WEAEW./..E.E../.......'.replaceAll('/', '') },
  { middle: empty, top: empty, name: 'バギー号', color: '#ee6137', grid: '......./..AGA../.TAAAT./..ACA../.TAAAT./..E.E../.......'.replaceAll('/', '') },
  { middle: empty, top: empty, name: '新しい乗り物', color: '#159a87', grid: '.'.repeat(24) + 'C' + '.'.repeat(24) },
];
export function loadDesigns(input: unknown): Design[] {
  return samples.map((sample, i) => {
    const d = Array.isArray(input) && input[i];
    if (!d || typeof d.grid !== 'string' || !/^[AEWTGB.]{24}C[AEWTGB.]{24}$/.test(d.grid) ||
        d.grid.split('G').length > 7) return { ...sample };
    const upper = (grid: unknown) => typeof grid === 'string' && /^[AEWTGB.]{49}$/.test(grid) ? grid : empty;
    const middle = upper(d.middle), top = upper(d.top);
    const valid = (d.grid + middle + top).split('G').length <= 7;
    return {
      grid: d.grid, middle: valid ? middle : empty, top: valid ? top : empty,
      name: typeof d.name === 'string' ? d.name.slice(0, 10) : sample.name,
      color: /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : sample.color,
    };
  });
}
export function workshopSpec(d: Design) {
  const cells = layers.map(k => d[k]).join('');
  const count = (part: string) => cells.split(part).length - 1;
  return {
    ...d, kind: 'workshop', tower: count('W') >= 2 ? 'sky' : 'ground',
    speed: Math.min(32, 12 + 3 * count('E')),
    hp: 100 + 10 * count('A') + 5 * count('B'), guns: 1 + count('G'), barrels: 2,
    handling: 1 + Math.min(6, count('T') + count('B')) * 0.22,
    L: 46, B: 18, fl: '自作機',
  };
}
