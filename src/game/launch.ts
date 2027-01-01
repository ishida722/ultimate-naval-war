import { mapCoast } from '../render/sea';
import { chapter } from '../modes/story';
import { initRepairs, weather } from './conditions';
import { prepareOps, startOps, operations } from '../modes/operations';
import { startFront } from '../modes/front';
import * as T from 'three';
import { $, PI, V, abs, atan2, cos, hypot, lerp, max, min, random, rnd, sin, smooth } from '../core/util';
import { PLANES } from '../data/planes';
import { BASEHP, DIFF, MAPS } from '../data/rules';
import { foeHp } from '../data/specs';
import { ROBO, cfg, tkN } from '../data/config';
import { scene, sunDir } from '../render/scene';
import { setSky } from '../render/sky';
import { steel } from '../render/materials';
import { Kit, oval } from '../models/kit';
import { island, islandMesh } from '../world/terrain';
import { buildLandingPad } from '../world/landing';
import { BLOCKS, buildBase, ground, landH } from '../world/base';
import { treeG, treeM } from '../world/trees';
import { Particles, fire, smoke } from '../render/particles';
import { game } from './state';
import { mkKaiju } from './kaiju';
import { bombG, shotG } from './shots';
import { say } from '../ui/message';
import { mkCarrier, mkLander, mkPlane, mkRobot, mkShip, mkTank } from './spawn';
import { battlefield, startArmor } from '../modes/armor';
import { setFlags } from '../modes/flag';
import { DMGOAL, setDM } from '../modes/deathmatch';
import { setFleet } from '../modes/fleet';
import { hush } from './radio';
import { ESUN, setEscort } from '../modes/escort';
import { mkTroop, setCls } from './infantry';
import { control, garrison, setIB } from './infantry-ai';
import { poseTank } from './tanks';
import { flag, view } from './player';

function wipe() {
  weather(false);
  game.torps = [];
  game.kjNext = null;
  game.atanks = [];
  game.cargoCd = game.cargoReq = 0;
  game.men = [];
  game.fallen = [];
  game.airCount = 0;
  game.tankCount = 0;
  game.front = false;
  game.ops = null;
  game.order = null;
  $('orders').value='';
  game.frontHold = 0;
  game.strikes = [];
  game.IB = null;
  game.troops = [];
  game.ropes = [];
  game.DM = game.FT = game.ES = null;
  game.dcs = [];
  game.beams = [];
  game.RD = { t: 0, last: -9, key: {}, pri: 0, hide: 0, scan: 0 };
  $('radio').classList.remove('on');
  hush();
  game.mixN = [0, 0];
  game.seaU = null;
  game.pals = [];
  if (game.FL) for (const f of [game.FL.own, game.FL.foe]) f.tex.dispose();
  game.FL = null;
  game.kj = null;
  game.kjT = 0;
  game.world.traverse(o => {
    if (!(o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points)) return;
    if (o.geometry && o.geometry !== shotG && o.geometry !== bombG && o.geometry !== treeG) o.geometry.dispose();
  });
  scene.remove(game.world);
  game.world = new T.Group();
  scene.add(game.world);
  game.partner = null;
  game.P = game.craft = game.base = game.lock = null;
  game.foes = [];
  game.airs = [];
  game.isles = [];
  game.shots = [];
  game.queue = [];
  game.wrecks = [];
  game.tanks = [];
  game.parts = [];
  game.burnt = [];
  game.land = game.beach = game.CV = null;
  game.riding = game.onCV = false;
  game.wings = [];
  smoke.clear();
  fire.clear();
}
export function setMap(sv?) {
  const m = MAPS[cfg.map];
  setSky(sv || (game.ES && game.state !== 'menu' ? ESUN : m.sun));
  const low = 1 - smooth(0.12, 0.5, sunDir.y);
  Particles.amb.value.setRGB(1, lerp(1, 0.84, low), lerp(1, 0.7, low)).multiplyScalar(0.95);
}
// 選択画面で車両を載せる台
function showTank() {
  const k = new Kit(5),
    g = new T.Group();
  k.cyl(0, 0.4, 0, 1, 1, 0.1, '#59646a');
  k.prism(oval(17, 17, 40, 1), -1, 1.5, '#4e585d', 0.98);
  k.prism(oval(16.4, 16.4, 40, 1), 1.5, 1.62, '#7b8488', 1);
  for (const q of [-1, 1]) k.box(q * 2.6, 1.64, 0, 0.16, 0.03, 11, '#c9b458');
  const t = mkTank(tkN(), false, 55, -30, 0.5);
  g.add(k.mesh(steel));
  g.position.set(55, 0, -30);
  game.world.add(g);
  t.pos.y = 3;
  t.o.position.set(55, 1.62, -30);
  t.o.rotation.y = 0.5;
  return t;
}
export function showcase() {
  mapCoast([]);
  wipe();
  game.P = mkShip(cfg.ship, false, 0, 0, 0.5);
  game.flying = false;
  if (game.focus === 'plane') game.craft = mkPlane(cfg.plane, false, V(0, 24, 0), 0.5);
  if (game.focus === 'tank') game.land = cfg.tank === ROBO ? mkRobot(55,-30,0.5) : showTank();
  if (game.focus === 'lc') game.land = mkLander(55,-30,0.5,false);
  if (game.focus === 'cv') game.CV = mkCarrier(-190,-120,0.5);
  if (game.focus === 'kaiju') {
    game.kj = mkKaiju(230, 150, 0.9, cfg.kj === 'both' ? 'iwa' : cfg.kj);
    game.kj.rise = 1;
    game.kj.alt = game.kj.ten ? 7 : 0;
  }
}
export function launch() {
  $('again').textContent = 'もう一度出撃';
  const front = cfg.game === 'front';
  const naval = front && cfg.frontRole === 'ship';
  if (front && !['大和','ビスマルク'].includes(cfg.frontShip)) return;
  wipe();
  const m = MAPS[cfg.map],
    d = DIFF[cfg.diff];
  setMap();
  game.P = mkShip(cfg.game === 'story' ? chapter().ship : front ? cfg.frontShip : ({duel:'十隻合体戦艦 てんごう',ww1:'ドレッドノート',ww2:'大和',space:'空飛ぶ要塞 あまぎ'}[cfg.game] || cfg.ship), false, 0, 520, 0);
  game.CV = mkCarrier(105, 440, 0);
  const eS = cfg.game === 'base' ? { easy: 0, normal: 1, hard: 1, max: 2, god: 2 }[cfg.diff] : 0;
  const dogfight = cfg.game === 'dogfight';
  const armor = front || cfg.game === 'armor';
  const bi = armor ? battlefield(front) : island(0, m.base - 135, 195, 62, m.base - 40);
  game.isles.push(bi);
  game.base = buildBase();
  game.base.o.position.set(0, 0, m.base - 40);
  game.base.pos = V(0, 9, m.base - 10);
  game.base.vel = V();
  game.base.hp = game.base.max = BASEHP * foeHp();
  game.base.base = true;
  if (cfg.game === 'base' && game.P.stat.tower === 'sky') buildLandingPad(game.base, bi);
  game.world.add(game.base.o);
  prepareOps();
  const fg = cfg.game === 'flag',
    dm = cfg.game === 'dm',
    ib = cfg.game === 'inf',
    ft = cfg.game === 'fleet',
    es = cfg.game === 'escort',
    nS = game.ops || dogfight || armor || dm || ib || ft || es ? 0 : fg ? min(2, d.ships) : d.ships;
  for (let i = 0; i < nS; i++)
    game.foes.push(
      mkShip(
        i % 2 ? 'ビスマルク' : '長門',
        true,
        (i - (nS - 1) / 2) * (fg ? 380 : 210),
        60 - (i % 2) * 150,
        PI + rnd(-0.5, 0.5),
      ),
    );
  for (let i = 0; i < eS; i++) game.foes.push(mkShip('Uボート VII型', true, (i ? 1 : -1) * 330, 150 - i * 60, PI));
  if (ft) {
    game.isles.length = 0;
    setFleet(d);
  }
  if (es) {
    game.isles.length = 0;
    setEscort(d);
  }
  if (!game.ops && !armor && !dm && !ib && !ft && !es)
    for (let i = 0; i < d.planes; i++)
      game.airs.push(
        mkPlane(PLANES[cfg.plane].prop ? 'P-51' : 'F-16', true, V((i - 1) * 170, 70 + i * 12, -150 - i * 60), PI),
      );
  for (let n = 0, t = 0; n < (game.ops || armor ? 0 : ft || es ? min(5, m.isles) : m.isles) && t < 400; t++) {
    const r = rnd(55, 125),
      x = rnd(-850, 850),
      z = rnd(-800, 560);
    if (
      [game.P, game.CV, ...game.foes, ...game.pals].some(s => hypot(s.pos.x - x, s.pos.z - z) < r + 85) ||
      game.isles.some(s => hypot(s.x - x, s.z - z) < s.r + r + 45) ||
      abs(x) < r + (es ? 230 : 35)
    )
      continue;
    game.isles.push(island(x, z, r, rnd(28, 70)));
    n++;
  }
  game.isles.forEach(i => game.world.add(islandMesh(i)));
  mapCoast(game.isles);
  const mt = [],
    q = new T.Object3D();
  for (const i of game.isles)
    for (let n = 0; n < i.r * 2.4; n++) {
      const a = random() * 6.28,
        r = Math.sqrt(random()) * i.r * 0.95,
        x = i.x + cos(a) * r,
        z = i.z + sin(a) * r,
        h = i.h(x, z);
      if (game.base.pad && max(abs(x - game.base.pad.x), abs(z - game.base.pad.z)) < 50) continue;
      if (game.ops || armor && hypot(x, z) < 122) continue;
      if (h < 1.6 || h > 38 || (!armor && i.flat && (hypot(x, z - i.flat) < 92 || (z > i.flat - 25 && random() < 0.85))))
        continue;
      q.position.set(x, h - 0.3, z);
      q.rotation.y = a * 7;
      q.scale.setScalar(rnd(0.9, 1.9));
      q.updateMatrix();
      mt.push(q.matrix.clone());
    }
  if (mt.length) {
    const t = new T.InstancedMesh(treeG, treeM, mt.length);
    mt.forEach((x, i) => t.setMatrixAt(i, x));
    t.frustumCulled = false;
    game.world.add(t);
  }
  if (!game.ops && !armor && !dogfight) {
    const bz = game.base.o.position.z;
    for (const [a, b] of BLOCKS)
      game.parts.push({
        pos: V(a, 8, bz + b),
        vel: V(),
        base: true,
        part: true,
        get hp() {
          return game.base?.hp || 0;
        },
        get max() {
          return game.base?.max || BASEHP;
        },
      });
    game.beach = [-1, 1].map(q => {
      const x = q * 108;
      let z = bz + 150;
      while (z > bz - 40 && ground(x, z) < 0.5) z -= 2;
      return V(x, 1, z);
    });
    for (let n = 0, t = 0; n < (ib || ft || es ? 0 : d.tanks) && t < 300; t++) {
      const a = rnd(-0.35, PI + 0.35),
        q = rnd(76, 112),
        x = cos(a) * q,
        z = bz + sin(a) * q * 0.75,
        h = landH(x, z);
      if (
        (game.base.pad && max(abs(x - game.base.pad.x), abs(z - game.base.pad.z)) < 49) ||
        h < 2 ||
        (abs(x) < 86 && z > bz + 48) ||
        abs(landH(x + 4, z) - h) > 2 ||
        abs(landH(x, z + 4) - h) > 2 ||
        game.beach.some(b => hypot(b.x - x, b.z - z) < 48) ||
        game.tanks.some(o => hypot(o.pos.x - x, o.pos.z - z) < 22)
      )
        continue;
      const e = mkTank('T-34', true, x, z, atan2(-x, -(z - bz)) + PI);
      game.tanks.push(e);
      poseTank(e);
      n++;
    }
  }
  if (fg) setFlags(d);
  if (dm) setDM(d);
  game.flying = game.onCV = false;
  game.first = false;
  game.lookYaw = 0;
  game.pitch = -0.05;
  game.cd = 0;
  if (cfg.game === 'base') garrison();
  if (ib) setIB();
  if (armor) startArmor(front ? 5 : d.tanks,!front || cfg.frontRole==='tank');
  $('support').hidden = !front || naval;
  if (front) startFront();
  startOps();
  const lab=cfg.game==='lab';
  if(lab) {
    const z=game.base.o.position.z+42;
    const t=mkTroop(V(0,landH(0,z),z),'walk',0);
    setCls(t,cfg.sol);
    control(t);
    if(cfg.tank!==ROBO){
      t.storedVehicle=mkTank(tkN(),false,10,z,0);
      poseTank(t.storedVehicle);
    }
  }
  if (dogfight) {
    game.airCount = game.airs.length;
    game.base.hp = 0;
    game.base.o.visible = false;
    game.flying = true;
    game.craft = mkPlane(cfg.plane, false, V(0, 86, 245), 0);
    if (game.craft.stat.heli) game.craft.v = 0;
    game.pitch = 0;
  }
  document.querySelector<HTMLElement>('#modes [data-m=cv]').hidden=!game.CV;
  document.querySelector<HTMLElement>('#modes [data-m=air]').hidden=!game.CV && !game.P.runs;
  $('modes').hidden = ib || armor || dogfight;
  document.querySelector<HTMLElement>('#modes [data-m=land]').hidden = ft || (!!game.ops && !game.ops.bases && !lab);
  game.launchCd = game.launchReq = 0;
  game.kjT = lab || game.ops?.scenario || dogfight || armor || ib || ft || es || cfg.kaiju === 'off' ? 0 : cfg.kaiju === 'now' ? 4 : rnd(22, 38);
  game.planeWait = 0;
  game.landWait = 0;
  game.clearSaid = false;
  game.tEnd = 0;
  game.lastHud = '';
  weather(true);
  initRepairs();
  game.state = 'play';
  $('menu').hidden = $('end').hidden = true;
  $('game').hidden = false;
  document.querySelector('#modes [data-m=ship]').textContent = flag();
  document.querySelector<HTMLElement>('#modes [data-m=land]').textContent = es
    ? '客船'
    : game.P.stat.kind === 'hangar' || cfg.tank === ROBO
      ? 'ロボット'
      : '上陸';
  if (es && game.P === game.ES.tt) document.querySelector('#modes [data-m=ship]').textContent = '駆逐艦';
  if(lab) document.querySelector('#modes [data-m=land]').textContent=cfg.tank===ROBO?'ロボット':'戦車';
  game.toolsY = $('tools').getBoundingClientRect().bottom;
  view();
  say(
    game.ops ? operations[game.ops.mode]+(game.ops.bases?'！ 「基地」で建設・部隊を配置':'！') :
    front ? '陸上大決戦！ 敵の戦車・歩兵・戦艦を倒そう！' : dogfight ? `空中戦！ 敵機${game.airCount}機を落とそう` : armor ? `戦車戦！ 敵の戦車${game.tankCount}台を倒そう` : es
      ? 'タイタニックを目的地まで守ろう！'
      : ft
        ? '艦隊決戦！ 敵の艦隊を全部沈めよう'
        : ib
          ? '敵の歩兵20人を全員倒そう！'
          : dm
            ? `先に${DMGOAL}点取ろう！`
            : fg
              ? '敵の旗を取って、持ち帰ろう！'
              : '出撃！ 敵基地を攻略しよう',
    2.6,
  );
}
