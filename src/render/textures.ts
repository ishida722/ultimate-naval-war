import * as T from 'three';
import { PI, abs, clamp, cos, random, rnd, sin } from '../core/util';

function noiseTex() {
  // 継ぎ目のない波の模様。RG=傾き、B=高さ、A=泡
  const n = 256,
    d = new Uint8Array(n * n * 4),
    w = [],
    f = [];
  for (let i = 0; i < 46; i++) {
    const k = 3 + ((random() * random() * 40) | 0),
      a = random() * PI * 2;
    w.push([Math.round(cos(a) * k), Math.round(sin(a) * k), random() * 6.28, 1 / k ** 1.1]);
  }
  for (let i = 0; i < 46; i++) f.push([Math.round(rnd(-22, 22)), Math.round(rnd(-22, 22)), random() * 6.28]);
  // 波数は整数なので、各波の位相は256通り。周期分だけ三角関数を計算する。
  const height = new Float32Array(n*n), slopeX = new Float32Array(n*n),
    slopeY = new Float32Array(n*n), foam = new Float32Array(n*n);
  const sine = new Float32Array(n), cosine = new Float32Array(n);
  for (const [a,b,phase,weight] of [...w,...f]) {
    for (let j=0; j<n; j++) {
      const angle = 2*PI*j/n + phase;
      sine[j] = sin(angle)*(weight ?? 1);
      cosine[j] = cos(angle);
    }
    for (let y=0; y<n; y++) {
      for (let x=0, i=y*n, q=b*y; x<n; x++,i++,q+=a) {
        const j = q & (n-1);
        if (weight === undefined) foam[i] += sine[j];
        else {
          height[i] += sine[j];
          slopeX[i] += cosine[j]*weight*a;
          slopeY[i] += cosine[j]*weight*b;
        }
      }
    }
  }
  for(let i=0;i<n*n;i++) {
    d[4*i] = clamp(128 + slopeX[i]*8, 0, 255);
    d[4*i+1] = clamp(128 + slopeY[i]*8, 0, 255);
    d[4*i+2] = clamp(128 + height[i]*70, 0, 255);
    d[4*i+3] = clamp(255 - abs(foam[i])*34, 0, 255);
  }
  const t = new T.DataTexture(d, n, n);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
export const noise = noiseTex();

/* ---------- 部品から機体を組み立てる道具 ---------- */
export function paint(w, h, f) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
export const steelTex = paint(512, 512, (c, w) => {
  c.fillStyle = '#e6e6e6';
  c.fillRect(0, 0, w, w);
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = `rgba(${random() < 0.5 ? '0,0,0' : '255,255,255'},.035)`;
    c.fillRect(random() * w, random() * w, rnd(4, 40), rnd(2, 12));
  }
  c.strokeStyle = '#0003';
  for (let y = 0; y < w; y += 64) {
    c.strokeRect(-2, y, w + 4, 64);
    for (let x = ((y / 64) % 2) * 64; x < w; x += 128) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x, y + 64);
      c.stroke();
    }
  }
  for (let i = 0; i < 46; i++) {
    const x = random() * w,
      y = random() * w,
      l = rnd(20, 90),
      g = c.createLinearGradient(0, y, 0, y + l);
    g.addColorStop(0, 'rgba(92,56,34,.3)');
    g.addColorStop(1, 'rgba(92,56,34,0)');
    c.fillStyle = g;
    c.fillRect(x, y, rnd(1, 4), l);
  }
});
export const woodTex = paint(256, 512, (c, w, h) => {
  for (let x = 0; x < w; x += 8) {
    const v = rnd(-13, 13);
    c.fillStyle = `rgb(${168 + v},${142 + v},${108 + v})`;
    c.fillRect(x, 0, 8, h);
    c.fillStyle = '#0004';
    c.fillRect(x, 0, 1, h);
    c.fillRect(x, random() * h, 8, 1);
    c.fillRect(x, random() * h, 8, 1);
  }
});
steelTex.colorSpace = woodTex.colorSpace = T.SRGBColorSpace;
