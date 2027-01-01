import { workshopSpec, type Design } from '../data/workshop';

export const missions = [
  ['銀河大戦', '両軍に戦艦10隻と戦闘機30機。敵を全滅させよう！'],
  ['地球防衛戦', '地球を守って、3波の侵攻を食い止めよう！'],
  ['宇宙征服', '月・火星・木星のそばで「降下」。部隊が3つの星を占領すれば勝ち！'],
  ['巨大要塞攻略', 'シールド塔を2つ壊し、中央の門に近づいて突入。動力炉を狙え！'],
  ['宇宙怪獣討伐', '宇宙ドラゴンと星食いを倒せ！ 赤い予告線から逃げよう。'],
];
export const fleet = [
  ['アマテラス', '貫通する極太ビーム'],
  ['オリオン', '艦載機30機を5機ずつ発艦'],
  ['ハヤブサ', '追尾ミサイルの一斉射撃'],
  ['バベル', '全方向レーザー'],
  ['ラグナロク', '全長3,000mの重装甲艦・衝撃波'],
  ['カゲロウ', '姿を消して奇襲'],
  ['宇宙仕様の大和', '三連装砲を一斉射撃'],
  ['宇宙仕様のビスマルク', '装甲を緊急修理'],
  ['雷神', '高速連射レーザー'],
  ['風神', 'ロボットに変形・戻る'],
  ['ブラックホーク', 'ステルス飛行'],
  ['フェニックス', '炎の波・一度だけ復活'],
  ['ギガント', '対艦爆弾'],
  ['工房の自作艦', '工房の装甲・エンジン・砲を使う'],
];
export const skills = [
  '光線砲',
  '発艦',
  'ミサイル',
  '全方位',
  '衝撃波',
  '潜航',
  '一斉射',
  '修理',
  '速射',
  '変形',
  '隠れる',
  '火炎波',
  '爆弾',
  '全砲撃',
];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (n, max) => Math.min(max - 22, Math.max(22, n));
type Point = { x: number; y: number };
function unit(kind: number, x: number, y: number, red: boolean, hp: number, power: number) {
  return { kind, x, y, red, hp, max: hp, power, cd: Math.random(), angle: red ? Math.PI : 0 };
}
export type Unit = ReturnType<typeof unit>;
type Effect = Point & { end: Point; life: number; max: number; color: string; size: number; style: string };
export class Battle {
  ink = '';
  wingInk = '';
  units: Unit[] = [];
  fx: Effect[] = [];
  missiles: { pos: Point; target: Unit }[] = [];
  player: Unit;
  design: ReturnType<typeof workshopSpec>;
  planets = ['月', '火星', '木星'].map((name, i) => ({
    name,
    x: 300 + i * 265,
    y: i === 1 ? 425 : 155,
    progress: 0,
  }));
  rock = { x: 175, y: 460 };
  time = 0;
  wave = 1;
  inside = false;
  robot = false;
  revived = false;
  docked = false;
  shield = 100;
  warp = 0;
  skill = 0;
  drop = 0;
  stealth = 0;
  ammo = 30;
  boost = 0;
  aim: Point | null = null;
  result = '';
  note = '';
  notice = 0;
  warning: Point | null = null;
  pulse = 5;
  meteor: Point | null = null;
  impact = 3;
  constructor(
    public mode: number,
    kind: number,
    design: Design,
    public hard = false,
  ) {
    this.design = workshopSpec(design);
    const hp = kind === 13 ? this.design.hp * 2 : kind === 4 ? 650 : kind >= 8 ? 185 : 350;
    this.player = this.add(kind, 135, 300, false, hp, kind === 13 ? 6 + this.design.guns * 2 : kind >= 8 ? 7 : 14);
    if (mode === 5) {
      this.hard = false;
      this.shield = 0;
      this.player.hp = this.player.max = 300;
      this.player.cd = 0.45;
      this.wing = this.add(kind, 865, 300, true, 300, 14);
      this.wing.cd = 0.45;
      return;
    }
    if (mode === 0) {
      for (const red of [false, true]) {
        const ship = kind < 8 || kind === 13;
        for (let i = 0; i < 40; i++) {
          const fighter = i >= 10;
          if (!red && i === (ship ? 0 : 10)) continue;
          this.add(
            fighter ? 8 + (i % 5) : i % 8,
            (red ? 930 : 70) + (red ? -1 : 1) * (fighter ? 165 + Math.floor((i - 10) / 10) * 56 : 0),
            57 + (i % 10) * 54,
            red,
            fighter ? 23 : 110,
            fighter ? 3 : 8,
          );
        }
      }
    } else if (mode === 1) {
      this.add(14, 65, 300, false, 650, 0);
      this.invade();
    } else if (mode === 2) this.invade();
    else if (mode === 3) {
      for (const y of [160, 440]) this.add(15, 690, y, true, 185, 7);
      this.invade();
    } else {
      this.add(17, 745, 182, true, 520, 10);
      this.add(18, 820, 420, true, 700, 12);
    }
  }
  add(...args: Parameters<typeof unit>) {
    const u = unit(...args);
    if (this.hard && u.red) {
      u.hp = u.max = Math.round(u.max * 1.55);
      u.power *= 1.7;
    }
    this.units.push(u);
    return u;
  }
  invade() {
    for (let i = 0; i < 4 + this.wave; i++)
      this.add(i % 2 ? 2 : 8, 910 - (i % 2) * 70, 65 + i * 77, true, i % 2 ? 82 : 37, 5);
  }
  say(s: string) {
    this.note = s;
    this.notice = 1.8;
  }
  effect(a: Point, b: Point, color: string, size: number, style = 'line', life = 0.15) {
    this.fx.push({ x: a.x, y: a.y, end: { x: b.x, y: b.y }, color, size, style, life, max: life });
  }
  hurt(t: Unit, d: number) {
    if (t.hp <= 0) return;
    if (t === this.player) {
      if (this.stealth > 0 || this.docked) return;
      const block = Math.min(d, this.shield);
      this.shield -= block;
      d -= block;
    }
    t.hp -= d;
    if (t.hp > 0) return;
    if (this.mode !== 5 && t === this.player && t.kind === 11 && !this.revived) {
      this.revived = true;
      t.hp = t.max;
      this.shield = 100;
      this.say('フェニックス復活！');
      return;
    }
    this.effect(t, t, '#ffad49', t.kind >= 8 && t.kind <= 12 ? 19 : 55, 'burst', 0.65);
  }
  nearest(u: Unit) {
    let target: Unit | undefined,
      best = Infinity;
    for (const t of this.units) {
      if (t.red === u.red || t.hp <= 0 || (t === this.player && (this.stealth > 0 || this.docked))) continue;
      const d = dist(t, u);
      if (d < best) {
        best = d;
        target = t;
      }
    }
    return target;
  }
  act(action: string) {
    if (this.mode === 5) {
      if (action === 'skill') this.volley(false);
      return;
    }
    if (this.result) return;
    const p = this.player,
      t = this.nearest(p),
      k = p.kind;
    if (action === 'land') {
      if (this.docked) {
        this.aim = null;
        this.docked = false;
        this.say('離陸！');
        return;
      }
      if (dist(p, this.rock) < 85 && !this.inside) {
        Object.assign(p, this.rock);
        this.docked = true;
        this.say('小惑星で修理中');
        return;
      }
      if (t && t.kind < 8 && dist(p, t) < 100) {
        t.red = false;
        t.hp = t.max;
        this.say('乗り込み成功！ 味方になった');
        return;
      }
      this.say('小惑星か敵の戦艦に近づこう');
      return;
    }
    if (this.docked) return;
    if (action === 'warp' && this.warp <= 0) {
      const a = this.aim && dist(this.aim, p) > 5 ? this.aim : t || this.rock,
        scale = Math.min(1, 300 / (dist(a, p) || 1));
      const from = { ...p };
      p.x = clamp(p.x + (a.x - p.x) * scale, 1000);
      p.y = clamp(p.y + (a.y - p.y) * scale, 600);
      this.effect(from, p, '#74edff', 18, 'line', 0.4);
      this.warp = 4;
      this.stealth = Math.max(this.stealth, 0.65);
      return;
    }
    if (action === 'drop' && this.drop <= 0) {
      this.drop = 6;
      for (let i = -1; i <= 1; i++) this.add(i ? 20 : 19, p.x, p.y + i * 18, false, i ? 28 : 75, i ? 4 : 8);
      this.say('宇宙戦車と歩兵が降下！');
      return;
    }
    if (action !== 'skill' || this.skill > 0) return;
    const enemies = this.units.filter(e => e.red && e.hp > 0);
    this.skill = 5;
    if (k === 1) {
      if (!this.ammo) {
        this.say('全機発艦済み');
        return;
      }
      for (let i = -2; i <= 2; i++) this.add(8, p.x, p.y + i * 20, false, 27, 4);
      this.ammo -= 5;
      this.skill = 2;
    } else if (k === 5 || k === 10) {
      this.stealth = 4;
      this.skill = 8;
    } else if (k === 7) {
      p.hp = Math.min(p.max, p.hp + 100);
      this.shield = 100;
      this.skill = 9;
    } else if (k === 8) this.boost = 3;
    else if (k === 9) {
      this.robot = !this.robot;
      this.skill = 0.6;
    } else if (t) {
      if (k === 2) {
        for (let i = 0; i < 10; i++)
          this.missiles.push({ pos: { x: p.x, y: p.y + i * 6 - 27 }, target: enemies[i % enemies.length] });
      } else if (k === 0) {
        const a = Math.atan2(t.y - p.y, t.x - p.x),
          x = Math.cos(a),
          y = Math.sin(a);
        this.effect(p, { x: p.x + 1200 * x, y: p.y + 1200 * y }, '#84faff', 38, 'line', 0.65);
        for (const e of enemies)
          if ((e.x - p.x) * x + (e.y - p.y) * y >= 0 && Math.abs((e.x - p.x) * y - (e.y - p.y) * x) < 45)
            this.hurt(e, 180);
      } else if (k === 3) {
        for (const e of enemies) {
          this.effect(p, e, '#91eaff', 3, 'line', 0.4);
          this.hurt(e, 38);
        }
      } else if (k === 6 || k === 13) {
        for (let i = 0; i < (k === 6 ? 9 : this.design.guns); i++) {
          this.effect({ x: p.x, y: p.y + i * 6 - 24 }, t, '#ffdc87', 4, 'line', 0.45);
          this.hurt(t, k === 6 ? 20 : 40);
        }
      } else {
        const center = k === 12 ? t : p,
          r = k === 12 ? 155 : 330;
        this.effect(center, center, '#ff9d47', r, 'ring', 0.55);
        for (const e of enemies) if (dist(center, e) < r) this.hurt(e, k === 12 ? 185 : 120);
      }
    } else this.skill = 0;
  }
  wing?: Unit;
  destination?: Point;
  nova = 0;
  respawn = 0;
  join() {
    if (this.wing) return;
    // 銀河大戦では味方の戦闘機1機を2Pに交代する。
    const i = this.units.findIndex(u => u !== this.player && !u.red && u.kind === 8);
    if (this.mode === 0 && i >= 0) this.units.splice(i, 1);
    this.wing = this.add(8, 130, 375, false, 210, 10);
    this.wing.cd = 0;
  }
  bolts: { x: number; y: number; vx: number; vy: number; red: boolean; damage: number }[] = [];
  private volley(red: boolean, auto = false) {
    if (this.result || this.time < 3) return;
    const u = red ? this.wing! : this.player,
      t = red ? this.player : this.wing!;
    if (!auto) {
      if (red ? this.nova : this.skill) return;
      if (red) this.nova = 3;
      else this.skill = 3;
    }
    const a = Math.atan2(t.y - u.y, t.x - u.x);
    for (let i = auto ? 0 : -3; i <= (auto ? 0 : 3); i++) {
      const speed = auto ? 390 : 470;
      this.bolts.push({
        x: u.x,
        y: u.y,
        vx: speed * Math.cos(a + i * 0.14),
        vy: speed * Math.sin(a + i * 0.14),
        red,
        damage: auto ? 14 : 32,
      });
    }
  }
  private duelStep(dt: number) {
    this.time += dt;
    if (this.time < 3) return;
    this.skill = Math.max(0, this.skill - dt);
    this.nova = Math.max(0, this.nova - dt);
    this.fx = this.fx.filter(f => (f.life -= dt) > 0);
    for (const u of this.units) {
      const goal = u.red ? this.destination : this.aim;
      if (!goal) continue;
      const f = Math.min(1, (dt * 235) / (dist(u, goal) || 1));
      u.x = clamp(u.x + (goal.x - u.x) * f, 1000);
      u.y = clamp(u.y + (goal.y - u.y) * f, 600);
    }
    const w = this.wing!,
      p = this.player;
    if (dist(w, p) < 80) {
      const a = Math.atan2(w.y - p.y, w.x - p.x),
        d = (80 - dist(w, p)) / 2;
      for (const u of this.units) {
        u.x = clamp(u.x + (u.red ? d : -d) * Math.cos(a), 1000);
        u.y = clamp(u.y + (u.red ? d : -d) * Math.sin(a), 600);
      }
    }
    for (const u of this.units) {
      const t = u.red ? p : w;
      u.angle = Math.atan2(t.y - u.y, t.x - u.x);
      u.cd -= dt;
      if (u.cd <= 0) {
        this.volley(u.red, true);
        u.cd = 0.48;
      }
    }
    this.bolts = this.bolts.filter(v => {
      v.x += dt * v.vx;
      v.y += dt * v.vy;
      const t = v.red ? p : w;
      if (dist(v, t) < 30) {
        this.hurt(t, v.damage);
        this.effect(v, v, '#ffcd73', 24, 'burst', 0.22);
        return false;
      }
      return v.x > 0 && v.x < 1000 && v.y > 0 && v.y < 600;
    });
    if (p.hp <= 0 || w.hp <= 0)
      this.result = p.hp <= 0 && w.hp <= 0 ? '引き分け！' : p.hp <= 0 ? '2P の勝ち！' : '1P の勝ち！';
  }
  assist() {
    if (this.mode === 5) {
      this.volley(true);
      return;
    }
    const w = this.wing;
    if (!w || w.hp <= 0 || this.nova > 0 || this.result) return;
    this.nova = 5;
    this.shield = Math.min(100, this.shield + 45);
    this.effect(w, w, '#56ffad', 230, 'ring', 0.55);
    for (const e of this.units) if (e.red && dist(w, e) < 230) this.hurt(e, 85);
  }
  get objective() {
    if (this.mode === 5) return this.time < 3 ? '開始まで ' + Math.ceil(3 - this.time) : '1 対 1';
    const n = this.units.filter(u => u.red && u.hp > 0).length;
    if (this.mode === 1)
      return '第' + this.wave + '波 / 3　地球 ' + Math.ceil(this.units.find(u => u.kind === 14)?.hp || 0);
    if (this.mode === 2) return '星に近づき降下　' + this.planets.filter(a => a.progress >= 1).length + ' / 3';
    if (this.mode === 3)
      return this.inside
        ? '動力炉を破壊'
        : this.units.some(u => u.kind === 15)
          ? 'シールド塔を壊せ'
          : '門に近づけ！';
    return '敵 残り ' + n;
  }
  step(dt: number) {
    if (this.result) return;
    if (this.mode === 5) return this.duelStep(dt);
    this.time += dt;
    this.nova = Math.max(0, this.nova - dt);
    if (this.wing && this.wing.hp <= 0) {
      if (!this.respawn) this.respawn = 5;
      this.respawn = Math.max(0, this.respawn - dt);
      if (!this.respawn) {
        Object.assign(this.wing, { x: this.player.x, y: clamp(this.player.y + 60, 600), hp: this.wing.max });
        this.destination = undefined;
        this.units.push(this.wing);
      }
    }
    if (this.hard) {
      this.impact -= dt;
      if (this.impact < 1.2 && !this.meteor) this.meteor = { x: this.player.x, y: this.player.y };
      if (this.impact <= 0) {
        const a = this.meteor!;
        this.effect(a, a, '#ff583b', 90, 'ring', 0.5);
        if (dist(a, this.player) < 90) {
          this.docked = false;
          this.hurt(this.player, 125);
        }
        this.meteor = null;
        this.impact = 3;
      }
    }
    for (const key of ['skill', 'warp', 'drop', 'stealth', 'boost', 'notice'] as const)
      this[key] = Math.max(0, this[key] - dt);
    this.fx = this.fx.filter(f => (f.life -= dt) > 0);
    const p = this.player;
    this.shield = Math.min(100, this.shield + dt * (this.docked ? 45 : 3));
    if (this.docked) p.hp = Math.min(p.max, p.hp + dt * 45);
    for (const m of this.missiles) {
      const d = dist(m.pos, m.target),
        f = Math.min(1, (dt * 560) / (d || 1));
      m.pos.x += (m.target.x - m.pos.x) * f;
      m.pos.y += (m.target.y - m.pos.y) * f;
      if (f === 1) this.hurt(m.target, 22);
    }
    this.missiles = this.missiles.filter(m => m.target.hp > 0 && dist(m.pos, m.target) > 1);
    for (const u of this.units) {
      if (u.hp <= 0 || u.kind === 14) continue;
      const second = u === this.wing;
      const human = u === p || second,
        ground = u.kind >= 19;
      if (u === p && this.docked) continue;
      const t = this.nearest(u),
        k = u.kind;
      const fighter = k >= 8 && k <= 12;
      const range = human ? 470 : ground ? 225 : k >= 15 ? 800 : fighter ? 180 : 320;
      let goal: Point | undefined = second ? this.destination : human ? this.aim : t;
      if (ground && this.mode === 2) goal = this.planets.find(a => a.progress < 1 && dist(a, u) < 140) || t;
      if (goal && (human || k < 14 || ground)) {
        const d = dist(u, goal),
          speed = second
            ? 300
            : human
              ? this.robot
                ? 105
                : k === 13
                  ? this.design.speed * 10
                  : k === 4
                    ? 100
                    : k === 2 || fighter
                      ? 285
                      : 180
              : ground
                ? 62
                : fighter
                  ? 99
                  : 43;
        const stop = human ? 2 : goal !== t ? 24 : range * 0.68;
        const f = Math.min(1, (dt * speed) / (d || 1));
        if (d > stop) {
          u.x = clamp(u.x + (goal.x - u.x) * f, 1000);
          u.y = clamp(u.y + (goal.y - u.y) * f, 600);
        }
      }
      if (!t) continue;
      u.angle = Math.atan2(t.y - u.y, t.x - u.x);
      u.cd -= dt;
      if (u.cd <= 0 && dist(t, u) <= range) {
        u.cd = second
          ? 0.18
          : human
            ? this.boost
              ? 0.055
              : this.robot
                ? 0.24
                : fighter
                  ? 0.14
                  : 0.29
            : k >= 17 && !ground
              ? 0.5
              : 0.85;
        this.effect(u, t, u.red ? '#ff6a72' : human ? '#9dffff' : '#58beff', human ? 4 : 1.6);
        this.hurt(t, u.power * (u === p ? (this.robot ? 3 : this.stealth ? 2 : 1) : 1));
      }
    }
    if (this.mode === 4) {
      this.pulse -= dt;
      if (this.pulse <= 1.4 && !this.warning) this.warning = { x: p.x, y: p.y };
      if (this.pulse <= 0) {
        for (const e of this.units.filter(u => u.red && u.hp > 0)) {
          const a = this.warning!;
          this.effect(e, a, '#ff502e', 40, 'line', 0.45);
          const f = Math.max(
            0,
            Math.min(1, ((p.x - e.x) * (a.x - e.x) + (p.y - e.y) * (a.y - e.y)) / (dist(a, e) ** 2 || 1)),
          );
          if (dist(p, { x: e.x + f * (a.x - e.x), y: e.y + f * (a.y - e.y) }) < 40) this.hurt(p, 92);
        }
        this.warning = null;
        this.pulse = 5;
      }
    }
    const earthLost = this.units.some(u => u.kind === 14 && u.hp <= 0);
    this.units = this.units.filter(u => u.hp > 0);
    if (p.hp <= 0 || earthLost) {
      this.result = earthLost ? '地球が陥落…' : '撃破された…';
      return;
    }
    const clear = !this.units.some(u => u.red);
    if (this.mode === 2) {
      for (const a of this.planets) {
        if (a.progress >= 1) continue;
        if (this.units.some(u => u.kind >= 19 && dist(a, u) < 84)) {
          a.progress = Math.min(1, a.progress + dt / 3);
          if (a.progress === 1) {
            this.say(a.name + 'を占領！');
            this.drop = 0;
            this.add(2, a.x, a.y, false, 100, 9);
          }
        }
      }
      if (this.planets.every(a => a.progress >= 1)) this.result = '宇宙征服成功！';
    } else if (this.mode === 3 && !this.inside) {
      if (!this.units.some(u => u.kind === 15) && dist(p, { x: 850, y: 300 }) < 95) {
        this.inside = true;
        this.units = [p];
        if (this.wing && this.wing.hp > 0) {
          this.wing.x = 130;
          this.wing.y = 375;
          this.destination = undefined;
          this.units.push(this.wing);
        }
        this.missiles = [];
        this.fx = [];
        p.x = 120;
        this.add(16, 820, 300, true, 640, 16);
        this.say('要塞内部に突入！');
      }
    } else if (clear) {
      if (this.mode === 1 && this.wave < 3) {
        this.wave++;
        this.invade();
        this.say('次の敵が来た！');
      } else this.result = '作戦成功！';
    }
  }
}
