import * as T from 'three';
import { blast } from '../render/particles';
import { V } from '../core/util';

// 組み立て済みの船体を中央付近で分け、砲塔も対応する側へ移す。
function split(w){
  const halves=[new T.Group(),new T.Group()];
  for(const part of [...w.o.children]){
    if(!part.isMesh || part.position.lengthSq()>0 || part.geometry.index){
      halves[Number(part.position.z>0)].add(part);
      continue;
    }
    const pos=part.geometry.attributes.position;
    const indices=[[],[]];
    for(let i=0;i<pos.count;i+=3){
      const side=Number(pos.getZ(i)+pos.getZ(i+1)+pos.getZ(i+2)>0);
      indices[side].push(i,i+1,i+2);
    }
    w.o.remove(part);
    for(let i=0;i<2;i++){
      if(!indices[i].length) continue;
      const mesh=i?part.clone():part;
      if(i) mesh.geometry=part.geometry.clone();
      mesh.geometry.setIndex(indices[i]);
      halves[i].add(mesh);
    }
  }
  w.o.add(...halves);
  w.halves=halves;
  blast(w.o.localToWorld(V(0,2,0)),1.6);
}
export function sinkShip(w,dt){
  if(w.t>1.4 && !w.halves && !w.sub && w.L>=45 && !w.station) split(w);
  w.o.position.y-=dt*(0.25+w.t*0.22+Math.max(w.o.position.y,0)*0.65);
  w.o.rotation.z+=dt*0.06*(w.side||1);
  w.o.rotation.x+=dt*0.022;
  if(!w.halves) return;
  const f=Math.min(1,(w.t-1.4)/7);
  w.halves.forEach((half,i)=>{
    const dir=i?1:-1;
    half.rotation.x=-dir*f*0.68;
    half.rotation.z=dir*f*0.31;
    half.position.z=dir*f*5;
    half.position.y=-f*f*w.L*0.42;
  });
}
