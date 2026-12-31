import { $, clamp } from '../core/util';
import { game,key } from '../game/state';
const room=$('cabin'), map=$('floorplan'), c=map.getContext('2d');
let x=88,y=103,tx=x,ty=y;
$('inside').onclick=()=>{
  if(game.state!=='play'||game.tEnd)return;
  for(const k in key) key[k]=0;
  x=tx=88; y=ty=103;
  room.showModal();
};
$('exitCabin').onclick=()=>room.close();
map.onpointerdown=e=>{
  const r=map.getBoundingClientRect();
  tx=clamp((e.clientX-r.left)*540/r.width,30,510);
  ty=clamp((e.clientY-r.top)*204/r.height,52,168);
};
room.onkeydown=e=>{
  const dir={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],
    w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]}[e.key];
  if(dir){
    e.preventDefault();
    tx=clamp(tx+dir[0]*22,30,510);
    ty=clamp(ty+dir[1]*22,52,168);
  }
  e.stopPropagation();
};
export function inside(dt){
  if(!room.open)return false;
  const dx=tx-x, dy=ty-y;
  const crossing=(x<176?0:x<354?1:2)!==(tx<176?0:tx<354?1:2);
  const a=crossing && Math.abs(y-103)>2?0:dx;
  const b=crossing?103-y:dy;
  const factor=Math.min(1,dt*155/(Math.hypot(a,b)||1));
  x+=a*factor;y+=b*factor;
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  box(0,0,540,204,'#081d2b');
  c.textAlign='center';c.font='bold 15px sans-serif';
  const names=['艦橋','作戦室','機関室'];
  for(let i=0;i<3;i++){
    const left=10+i*178;
    box(left,32,164,154,'#325167');
    for(let j=0;j<8;j++) box(left+j*20,32,1,154,'#405e71');
    box(left+164,86,14,35,'#325167');
    c.fillStyle='#dafaff';c.fillText(names[i],left+82,22);
    for(const v of [40,149]){
      box(left+26,v,112,28,'#112c42');
      for(let j=0;j<5;j++){
        box(left+31+21*j,v+5,17,16,['#7be6ff','#5ab598','#df8e3a'][i]);
        box(left+32+21*j,v+7,14,4,'#e8fcff');
      }
    }
  }
  c.fillStyle='#fff';
  c.fillText('＋',tx,ty+5);
  for(const side of [-1,1])box(x+side*5-3,y+6+side*Math.sin(x*0.18)*3,6,9,'#071725');
  box(x-9,y-5,18,15,'#efae32');
  box(x-7,y-13,14,11,'#fff4cb');
  box(x-8,y-15,16,5,'#153446');
  const i=x<176?0:x<354?1:2;
  $('roomName').textContent=names[i]+'　'+['速さ '+Math.round(game.P.v),'敵の船 '+game.foes.length+'隻','耐久力 '+Math.ceil(game.P.hp)][i];
  return true;
}
