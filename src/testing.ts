/** 確認用スクリプト（tests/）が使う、ゲーム内の状態と関数。開発サーバーだけで読み込む */
import type { GameState } from './types';
import { V, dirOf } from './core/util';
import { CARRIERS, OWN } from './data/carriers';
import { cfg } from './data/config';
import { PLANES } from './data/planes';
import { DIFF, MAPS } from './data/rules';
import { SHIPS } from './data/ships';
import { LCS, TANKS } from './data/vehicles';
import { bombTarget, inShip } from './game/shots';
import { hurt } from './game/damage';
import { MANC, setCls } from './game/infantry';
import { launch } from './game/launch';
import { step } from './game/loop';
import { pickLock } from './game/aim';
import { go, swap } from './game/player';
import { game, key } from './game/state';
import { camera } from './render/camera';
import { R, cam } from './render/scene';
import { sea } from './render/sea';
import { NATS, TABS, natOf } from './ui/menu';
import { landH, solid } from './world/base';

// 呼び出した時点の値を返す。次の項目だけは、受け取った後も最新の値を参照する
const LIVE = ['kj', 'FL', 'DM', 'FT', 'RD', 'ES', 'IB', 'pals', 'troops', 'men', 'atanks', 'fallen'];
const snapshot = () => {
  const o: any = { ...game, cam, key, MANC, setCls };
  for (const k of LIVE) Object.defineProperty(o, k, { get: () => (game as any)[k] });
  return o;
};

(window as any).G = {
  data: { SHIPS, PLANES, TANKS, CARRIERS, OWN, LCS, DIFF, MAPS, MANC, TABS, NATS, natOf },
  get get() {
    return snapshot();
  },
  go,
  landH,
  solid,
  step,
  launch,
  swap,
  cfg,
  V,
  dirOf,
  hurt,
  sea,
  inShip,
  pickLock,
  camera,
  R,
  set look(v: number) {
    game.lookYaw = v;
  },
  set pit(v: number) {
    game.pitch = v;
  },
  set st(v: GameState['state']) {
    game.state = v;
  },
  setLock() {
    game.lock = game.flying && game.craft.stat.bombs ? bombTarget() : pickLock();
  },
};
