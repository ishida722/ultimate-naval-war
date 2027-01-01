/** ゲーム全体で使う型。兵器のデータに項目を追加したら、ここにも追加する */
import type * as T from 'three';

type Flag = number;
type Range = number[];

/** 船（SHIPS）。項目の意味は docs/architecture.md を参照 */
export interface ShipSpec {
  hp: number;
  speed: number;
  /** 砲塔の数 */
  guns: number;
  /** 1基の砲の数 */
  barrels: number;
  color: string;
  /** 長さ */
  L: number;
  /** 幅 */
  B: number;
  low?: string;
  kind?: string;
  /** 画面での呼び名 */
  fl?: string;
  /** 分類。4=巡洋艦、駆逐艦、5=歴史的な船 */
  cat?: number;
  gun?: string;
  mis?: number;
  misd?: number;
  mcd?: number;
  own?: Flag;
  num?: string;
  /** 第二次世界大戦までの軍艦の、砲塔、艦橋、煙突の配置 */
  cl?: Record<string, any>;
  /** 潜水艦 */
  subm?: Flag;
  /** 潜水艦の丸い船体 */
  fat?: Flag;
  /** 1回に撃つ魚雷の数 */
  tn?: number;
  /** 魚雷の威力 */
  td?: number;
  tcd?: number;
  /** 潜水艦の甲板の大砲の威力 */
  dg?: number;
  sz?: number;
  sh?: number;
  sl?: number;
  sw?: number;
  sd?: number;
  hh?: number;
  tower?: string;
  bow?: number;
  rake?: number;
  tur0?: number;
  tum?: number;
  stern?: number;
  tor?: number;
  len?: number;
  sail?: Flag;
  broad?: Flag;
  liner?: Flag;
  boat?: Flag;
  rocket?: number;
  modern?: string;
  airdrop?: boolean;
  wing?: number;
  jet?: string;
  nohel?: Flag;
}

/** 航空機（PLANES） */
export interface PlaneSpec {
  speed: number;
  hp: number;
  color: string;
  alt?: string;
  damage?: number;
  laser?: number;
  /** ミサイルの数と威力 */
  rk?: number;
  rocket?: number;
  /** 爆弾 */
  ord?: Record<string, any>;
  bombs?: number;
  bombw?: number;
  load?: number;
  torp?: number;
  /** 急降下爆撃 */
  dive?: Flag;
  siren?: Flag;
  cat?: number;
  size?: number;
  turn?: number;
  /** ロシア軍の機体 */
  ru?: Flag;
  /** ジェット機の形 */
  j?: Record<string, any>;
  tails?: number;
  delta?: boolean;
  canard?: boolean;
  cant?: number;
  eng?: number;
  wing?: any[];
  tail?: number;
  nose?: string;
  /** プロペラ機 */
  prop?: Flag;
  radial?: Flag;
  mark?: string;
  cowl?: string;
  blades?: number;
  fat?: number;
  scoop?: number;
  stripes?: Flag;
  oval?: Flag;
  gull?: number;
  gear?: number;
  long?: number;
  crew?: number;
  sc?: number;
  bi?: Flag;
  drone?: number;
  spin?: string;
  /** ヘリコプター */
  heli?: Flag;
  pair?: Flag;
  kind?: string;
  guard?: number;
  /** 戦車を運べる */
  tr?: number;
  troops?: number;
  /** 大型機 */
  big?: Flag;
  b2?: Flag;
  nodeck?: Flag;
}

/** 車両（TANKS） */
export interface TankSpec {
  big?: Flag;
  speed: number;
  hp: number;
  damage: number;
  load: number;
  color: string;
  alt: string;
  kind: string;
  /** 画面での分類 */
  g?: string;
  turret?: "box" | "skirt" | "wedge" | "basket";
  barrel?: number;
  v?: Flag;
  /** 武器の種類 */
  wp?: string;
  wn?: string;
  laser?: number;
  mis?: number;
  misd?: number;
  cam?: number;
  n?: number;
  amph?: Flag;
}

/** 上陸船（LCS） */
export interface LanderSpec {
  L: number;
  B: number;
  h: number;
  hp: number;
  speed: number;
  cars: number;
  men: number;
  big?: Flag;
  mis?: number;
  misd?: number;
}

/** 空母（CARRIERS） */
export interface CarrierSpec {
  hp: number;
  speed: number;
  /** 艦載機の数 */
  wing: number;
  jet: string;
  L: number;
  W: number;
  B: number;
  H: number;
  color: string;
  lane: any[];
  kind: string;
  num?: string | number;
  own?: string;
  guns?: number;
  wood?: boolean;
}

export interface GunSpec {
  name: string;
  /** 次に撃てるまでの秒数 */
  cd: number;
  dmg?: number;
  laser?: Flag;
  dps?: number;
}

/** 難易度（DIFF） */
export interface DiffSpec {
  name: string;
  ships: number;
  planes: number;
  tanks: number;
  dmg: number;
  gap: number;
  spread: number;
  speed: number;
  hp?: number;
  man?: number;
}

/** 自分で設計する兵器 */
export interface OwnCarrier {
  name: string;
  num: number;
  color: string;
  deck: string;
  L: number;
  hp: number;
  speed: number;
  wing: number;
  jet: string;
  guns?: number;
}
export interface OwnBoat {
  name: string;
  num: number;
  color: string;
  gun: string;
  mis: number;
  L: number;
  hp: number;
  speed: number;
}
export interface OwnModern {
  name: string;
  num: number;
  color: string;
  kind: string;
  gun: string;
  mis: number;
  wing: number;
  jet: string;
  len: number;
  hp: number;
  speed: number;
}
export type Limits = Record<string, [number, number]>;

/**
 * プレイヤーの設定。localStorage の `unw` に保存する。
 * 項目の名前と形式を変えると、保存済みの設定（自分で設計した船など）が消えるため、変更しない。
 */
export interface Config {
  game: string;
  region: number; territory: number; record: number;
  weather: string;
  frontRole: string;
  frontShip: string;
  kaiju: string;
  kj: string;
  kjName: string;
  iwaName?: string;
  rbName?: string;
  rbColor?: string;
  power: string;
  up: Record<string, number>;
  ship: string;
  cv: string;
  plane: string;
  tank: string;
  lc?: string;
  sol?: string;
  radio?: string;
  diff: string;
  map: string;
  designs: import('./data/workshop').Design[];
  designSlot: number;
  sky: { name: string; color: string; guns: number; armor: number; speed: number };
  /** オリジナル戦艦の設定 */
  color: string;
  guns: number;
  armor: number;
  speed: number;
  /** オリジナル空母、オリジナル空母戦艦、オリジナルボート、オリジナル現代艦 */
  own?: Record<string, OwnCarrier>;
  boat?: OwnBoat;
  mod?: OwnModern;
}

/** 船、航空機、車両、歩兵、怪獣など、試合に出る物。種類ごとの項目は生成する関数を参照 */
export interface Entity {
  name?: string;
  foe?: boolean;
  pos: T.Vector3;
  vel: T.Vector3;
  yaw: number;
  hp?: number;
  max?: number;
  [key: string]: any;
}

/** 攻撃の残り時間などの処理。[残り秒数, 処理] */
export type Queued = [number, () => void];

/** 複数のファイルから書き換える状態。1つのファイルだけで使う変数は、そのファイルに置く */
export interface GameState {
  partner?: Entity | null;
  state: 'menu' | 'play' | 'pause' | 'over';
  world: T.Group;
  /** 自分の船、空母、航空機、上陸部隊 */
  P: Entity | null;
  CV: Entity | null;
  craft: Entity | null;
  land: Entity | null;
  /** 敵の船、航空機、戦車、歩兵 */
  foes: Entity[];
  airs: Entity[];
  tanks: Entity[];
  men: Entity[];
  /** 味方の船と航空機、艦載機、送り込んだ戦車、歩兵 */
  pals: Entity[];
  wings: Entity[];
  atanks: Entity[];
  troops: Entity[];
  /** 出現中の怪獣 */
  kj: Entity | null;
  kjT: number;
  kjNext: string[] | null;
  /** 遊び方ごとの状態。使わないときは null */
  FL: any;
  DM: any;
  airCount: number;
  tankCount: number;
  front: boolean;
  frontHold: number;
  strikes: ((dt:number)=>boolean)[];
  IB: any;
  ops: any;
  order?: string;
  FT: any;
  ES: any;
  /** 無線 */
  RD: any;
  base: any;
  beach: any;
  isles: any[];
  shots: any[];
  parts: any[];
  wrecks: any[];
  burnt: any[];
  fallen: any[];
  ropes: any[];
  torps: any[];
  dcs: any[];
  beams: any[];
  queue: Queued[];
  /** 操作している乗り物の種類 */
  flying: boolean;
  riding: boolean;
  onCV: boolean;
  /** 照準で捕捉している敵 */
  lock: any;
  first: boolean;
  lookYaw: number;
  pitch: number;
  shake: number;
  focus: string;
  cd: number;
  fireReq: number;
  launchReq: number;
  launchCd: number;
  cargoReq: number;
  cargoCd: number;
  planeWait: number;
  landWait: number;
  runN: number;
  mixN: Range;
  msgT: number;
  clearSaid: boolean;
  tEnd: number;
  /** 水中の表示 */
  seaU: any;
  wasUnder: boolean;
  boatTex: any;
  /** 描画の細かさ */
  ratio: number;
  dpr: number;
  W: number;
  H: number;
  camU: any;
  lastHud: any;
  toolsY: number;
  last: number;
  muted: boolean;
}
