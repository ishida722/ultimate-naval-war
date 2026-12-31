import { cur, game } from './state';

export const SUPPLY_RANGE = 150; // 画面の距離表示で600m

export function stepSupply(dt: number) {
  const ship = game.P;
  if (ship.stat.kind !== 'supply') return;
  ship.supplied = 0;
  if (game.tEnd || ship.hp <= 0 || cur() !== ship) return;
  for (const ally of [game.CV, ...game.pals]) {
    if (!ally?.ship || ally === ship || ally.hp <= 0 || ally.pos.distanceTo(ship.pos) > SUPPLY_RANGE) continue;
    ally.hp = Math.min(ally.max, ally.hp + 4 * dt);
    // 主砲、空母の自動砲、対空砲の再装填を50%速める。
    for (const timer of ['cd', 'auto', 'gcd']) {
      if (ally[timer] > 0) ally[timer] = Math.max(0, ally[timer] - dt * 0.5);
    }
    ship.supplied++;
  }
}
