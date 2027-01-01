import * as T from 'three';
import { noise, steelTex, woodTex, paint } from './textures';

// 砂粒や短い草を表現する、全ての島で共有する地表の模様。
const grit = paint(256,256,ctx=>{
  const image=ctx.createImageData(256,256);
  let seed=897;
  for(let i=0;i<image.data.length;i+=4) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const v=173+(seed>>>24)*.32;
    image.data[i]=image.data[i+1]=image.data[i+2]=v;
    image.data[i+3]=255;
  }
  ctx.putImageData(image,0,0);
});
grit.repeat.set(3,3);
export const steel = new T.MeshStandardMaterial({
    map: steelTex,
    bumpMap: steelTex,
    bumpScale: 0.6,
    vertexColors: true,
    roughness: 0.58,
    metalness: 0.35,
    side: T.DoubleSide,
  }),
  skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.45, side: T.DoubleSide }),
  wood = new T.MeshStandardMaterial({ map: woodTex, roughness: 0.85, side: T.DoubleSide }),
  landMat = new T.MeshStandardMaterial({ map:grit, vertexColors: true, roughness: 0.95, bumpMap: noise, bumpScale: 0.7 }),
  wire = new T.LineBasicMaterial({ color: 0x3a4348, transparent: true, opacity: 0.75 }),
  glow = new T.MeshBasicMaterial({
    color: new T.Color(5, 2.1, 0.7),
    transparent: true,
    opacity: 0.8,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
export const glassM = new T.MeshStandardMaterial({
    color: 0x1c2a30,
    metalness: 0.9,
    roughness: 0.08,
    side: T.DoubleSide,
  }),
  rotorM = new T.MeshBasicMaterial({
    color: 0x20262a,
    transparent: true,
    opacity: 0.13,
    side: T.DoubleSide,
    depthWrite: false,
  }),
  discM = new T.MeshBasicMaterial({
    color: 0x20262a,
    transparent: true,
    opacity: 0.16,
    side: T.DoubleSide,
    depthWrite: false,
  });
