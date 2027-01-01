import { $ } from '../core/util';

const chapters = [
  {
    title: '消えた灯台', mode: 'city', ship: '大和',
    text: '夜明け前、港の灯台がふっと消えた。海の底で青い光が九つ、十こ目だけが赤く光った。\n「船長、あの音、聞こえる？」無線係のミナが耳をすます。ゴーン、ゴーン。海から怪獣が顔を出した！',
    mission: '大和で怪獣を倒して、港町を守ろう。',
    ending: '怪獣が去った。まだ鐘の音がする。ミナが指さした先には、巨大戦艦くろがねがいた。',
  },
  {
    title: '海の底の返事', mode: 'giant', ship: '十隻合体戦艦 てんごう',
    text: '「この鐘、怪獣を呼んでいたんだ！」くろがねの船尾に、灯台から消えた鐘が見えた。\nミナが無線で同じリズムを打つ。すると海底の十隻が浮かび上がり、きみの船に合体した！',
    mission: 'てんごうで巨大戦艦くろがねを沈め、鐘を取り返そう。',
    ending: '救助艇が鐘を引き上げた。十番目の船から声が届く。「赤い光は、ぼくの兄さんからの救難信号だ！」',
  },
  {
    title: '十番目の灯り', mode: 'duel', ship: '十隻合体戦艦 てんごう',
    text: '兄さんの船、こくりゅうが赤い角を光らせて近づいてくる。「自動操縦が止まらない。このままじゃ港にぶつかる！」\n「みんな救助艇へ！」ミナが叫ぶ。最後の一人が飛び移った。今だ、船長！',
    mission: 'こくりゅうを止めよう。船を横に向ければ900門で撃てるよ。',
    ending: '港に鐘の音が戻った。九つの青い光のとなりで、十番目の船が赤く光る。岸から兄さんが赤いランプで返事をした。今度の合図は「おかえり」。',
  },
];
const key = 'unw-story-lights';
function resume() {
  try {
    const n = Number(localStorage.getItem(key));
    if (Number.isInteger(n) && n >= 0 && n < chapters.length) return n;
  } catch {}
  return 0;
}
let index = resume();
export const chapter = () => chapters[index];

export function briefing(start: () => void) {
  const dialog = $('storyBrief') as HTMLDialogElement;
  const draw = () => {
    const c = chapter();
    $('storyNumber').textContent = '十番目の灯り　／　第' + (index + 1) + '章　全3章';
    $('storyTitle').textContent = c.title;
    $('storyText').textContent = c.text;
    $('storyGoal').textContent = c.mission;
  };
  draw();
  $('storyBack').onclick = () => dialog.close();
  $('storyStart').onclick = () => {
    dialog.close();
    start();
  };
  dialog.showModal();
}

export function storyResult(win: boolean) {
  const c = chapter(), last = index === chapters.length - 1;
  $('endT').textContent = win ? (last ? '十番目の灯り　完' : '第' + (index + 1) + '章クリア') : 'もう一度挑戦！';
  $('endS').textContent = win ? c.ending : c.mission;
  $('again').textContent = win ? (last ? '最初から読む' : '次の章へ') : 'この章に挑戦';
  if (win) {
    index = (index + 1) % chapters.length;
    try { localStorage.setItem(key, String(index)); } catch {}
  }
}
