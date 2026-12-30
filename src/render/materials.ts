import * as T from 'three';
import { noise, steelTex, woodTex } from './textures';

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
  landMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, bumpMap: noise, bumpScale: 0.7 }),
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
