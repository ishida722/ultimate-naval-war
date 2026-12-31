import { V, dirOf } from '../../core/util';
import { Kit } from '../kit';
import { steel } from '../../render/materials';
import { buildPlane } from '../planes/index';
import { PLANES, planeCat } from '../../data/planes';

// 通常の戦艦用。空母の滑走路とは別に、艦尾から右舷後方へ射出する。
export function catapultPlane(s, selected: string) {
  if (s.cat || s.modern || s.subm || s.boat || s.liner || s.sail || s.wing ||
      s.kind==='workshop' || s.tower==='sky' || s.tower==='dread' || s.mis || s.tor || !s.guns) return null;
  return [0,1].includes(planeCat(PLANES[selected])) ? selected : '零戦';
}

export function mountCatapult(ship, jet: string) {
  const yaw = -1.97, length = 10;
  const a = V(1.25, 3.65, ship.L*0.425);
  const b = a.clone().addScaledVector(dirOf(yaw),length);
  const k = new Kit();
  k.cyl(0,-0.82,0,1.12,1.4,1.5,'#40515b');
  k.cyl(0,-0.17,0,1.35,1.35,0.2,'#e0ad42');
  for (const side of [-1,1]) {
    k.box(side*0.53,-0.28,-4.5,0.2,0.45,11,'#374450');
    k.box(side*0.53,0,-4.5,0.18,0.12,11,'#c4d2d6');
    k.box(side*0.53,0.08,-9.35,0.21,0.06,1.3,'#ffb726');
  }
  for(let i=0;i<=10;i++) k.box(0,-0.3,-i,1.15,0.15,0.18,'#70848b');
  const rail=k.mesh(steel);
  rail.position.copy(a);
  rail.rotation.y=yaw;
  const ready=buildPlane(jet,false).o;
  ready.position.y=0.75;
  ready.scale.setScalar(0.62);
  rail.add(ready);
  ship.o.add(rail);
  ship.catapult={a,b,yaw,ready,jet};
}
