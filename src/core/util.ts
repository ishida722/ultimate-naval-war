import * as T from 'three';

export const $ = (i: string): any => document.getElementById(i),
  { PI, sin, cos, abs, min, max, hypot, atan2, exp, random } = Math;
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  clamp = T.MathUtils.clamp,
  lerp = T.MathUtils.lerp,
  smooth = (a, b, x) => {
    x = clamp((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
export const wrap = a => atan2(sin(a), cos(a)),
  rnd = (a, b) => a + random() * (b - a),
  toward = (a, b, s) => a + clamp(b - a, -s, s);
// 向きの約束: 機体の前方は常に -Z。yaw が増えると左に旋回する。移動、弾、カメラはすべてこの関数を使う。
export const dirOf = (yaw, pitch = 0, o = V()) => o.set(-sin(yaw) * cos(pitch), sin(pitch), -cos(yaw) * cos(pitch));
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
