import * as T from 'three';
export const colors = [
  '#fa3656',
  '#ff9633',
  '#ffe032',
  '#41fa83',
  '#13c7ff',
  '#3855ff',
  '#be55ff',
  '#ff87cf',
  '#ffffff',
  '#172336',
];
const marks = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function valid(s: unknown): s is string {
  return typeof s === 'string' && s.length <= 3000 && s.length % 3 === 0 && /^[A-Za-z0-9_-]*$/.test(s);
}
export function saved(id: number) {
  try {
    const s = localStorage.getItem('unw-paint-' + id);
    if (valid(s)) return s;
  } catch {}
  return '';
}
export function dot(uv: T.Vector2, index: number) {
  const at = (x: number) => marks[Math.min(63, Math.max(0, Math.round(x * 63)))];
  return at(uv.x) + at(1 - uv.y) + marks[index];
}
export function coat(geometry: T.BufferGeometry, base: T.MeshStandardMaterial) {
  const pos = geometry.getAttribute('position'),
    uv = geometry.getAttribute('uv');
  for (let i = 0; i < pos.count; i++)
    uv.setXY(i, pos.getX(i) / 34 + 0.5, 0.5 - (pos.getZ(i) - pos.getY(i) * 0.28) / 34);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d')!;
  const paint = new T.CanvasTexture(canvas);
  paint.colorSpace = T.SRGBColorSpace;
  const material = base.clone();
  material.onBeforeCompile = shader => {
    shader.uniforms.spray = { value: paint };
    shader.vertexShader =
      'varying vec2 brush;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n brush=uv;');
    shader.fragmentShader =
      'uniform sampler2D spray; varying vec2 brush;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      vec4 ink = texture2D(spray,brush);
      diffuseColor.rgb=mix(diffuseColor.rgb,ink.rgb,ink.a);`,
      );
  };
  let prev = '';
  function apply(s: string) {
    if (!valid(s)) s = '';
    if (s === prev) return;
    if (!s.startsWith(prev)) {
      c.clearRect(0, 0, 256, 256);
      prev = '';
    }
    for (let i = prev.length; i < s.length; i += 3) {
      const x = marks.indexOf(s[i]) * 4 + 2,
        y = marks.indexOf(s[i + 1]) * 4 + 2,
        k = marks.indexOf(s[i + 2]);
      const r = k >= 10 ? 32 : 13,
        col = colors[k % 10];
      const g = c.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(0.42, col + 'df');
      g.addColorStop(1, col + '00');
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    prev = s;
    paint.needsUpdate = true;
  }
  return {
    material,
    apply,
    dispose() {
      paint.dispose();
      material.dispose();
    },
  };
}
