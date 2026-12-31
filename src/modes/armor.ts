import { PI, abs, cos, hypot, sin, smooth } from '../core/util';
import { tkN } from '../data/config';
import { game } from '../game/state';
import { mkTank } from '../game/spawn';
import { poseTank } from '../game/tanks';
import { island } from '../world/terrain';

// 中央の草原を丘で囲み、左右には車体を隠せる起伏を作る。
export function battlefield(front=false) {
  const field = island(0, 0, 270, 40, 1);
  field.h = (x,z) => {
    const d = hypot(x,z);
    const hill = 6 * Math.exp(-(((abs(x)-69)/21)**2 + (z/32)**2));
    const ridge = (front ? smooth(-180,-80,x) : 1) * smooth(134,220,d) * (32 + 10*sin(x/24)*cos(z/31));
    const trench = front ? 2.5 * (1-smooth(2,10,abs(abs(z)-30-3*sin(x/14)))) * (1-smooth(85,110,abs(x))) : 0;
    return 6 - trench + hill + ridge + 0.42*sin(x/11)*cos(z/19) - 58*smooth(223,266,d);
  };
  return field;
}

export function startArmor(count: number, driver=true) {
  game.tankCount = count;
  game.base.hp = 0;
  game.base.o.visible = false;
  game.P.o.visible = false;
  game.CV.o.visible = false;
  if (driver) {
    game.land = mkTank(tkN(), false, 0, 90, 0);
    game.riding = true;
    poseTank(game.land);
  }
  const names = ['T-34', 'ティーガーI', 'M1 エイブラムス'];
  for (let i = 0; i < count; i++) {
    const x = (i % 2 ? -1 : 1) * Math.ceil(i/2) * 32;
    const enemy = mkTank(names[i%3], true, x, -55 - (i%3)*22, PI);
    enemy.cd = 3.5 + i;
    game.tanks.push(enemy);
    poseTank(enemy);
  }
}
