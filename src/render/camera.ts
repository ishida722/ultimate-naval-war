import { PI, V, calm, clamp, cos, dirOf, lerp, max, min, rnd, sin, toward } from '../core/util';
import { cam } from './scene';
import { sea } from './sea';
import { ground, landH, solid } from '../world/base';
import { tmp } from './particles';
import { cur, game, key } from '../game/state';
import { peris, under } from './underwater';

/* ---------- カメラ ---------- */
let camP = V();
export function camera(dt, now) {
  const tall = game.H > game.W;
  if (game.state === 'menu') {
    if (game.focus === 'kaiju' && game.kj) {
      const a = game.kj.yaw + PI + sin(now * 0.00025) * 0.75,
        q = (tall ? 140 : 134) * (game.kj.octopus ? (tall ? 1.28 : 1.42) : game.kj.ten ? 1.28 : 1);
      cam.fov = tall ? 62 : 46;
      cam.position.set(230 + sin(a) * q, game.kj.octopus ? 51 : game.kj.ten ? 30 : 24, 150 + cos(a) * q);
      cam.lookAt(230, game.kj.octopus ? 27 : game.kj.ten ? 46 : 33, 150);
      cam.setViewOffset(
        game.W,
        game.H,
        (tall ? 0 : min(430, game.W * 0.48)) / 2,
        tall ? game.H * 0.3 : 0,
        game.W,
        game.H,
      );
      cam.updateProjectionMatrix();
      return;
    }
    const s = game.focus !== 'plane',
      ld = game.focus === 'tank' || game.focus === 'lc',
      cv = game.focus === 'cv',
      c = ld ? game.land.pos : cv ? game.CV.pos : s ? game.P.pos : game.craft.pos,
      rb = ld && game.land.robot,
      r = rb
        ? tall
          ? 46
          : 35
        : ld
          ? (tall ? 34 : 27) * (game.land.tank ? 0.66 * (game.land.stat.cam || 1) : game.land.big ? 1.9 : 1)
          : cv
            ? ((tall ? 122 : 104) * game.CV.L) / 104
            : s
              ? (tall ? 82 : 66) *
                (game.P.stat.boat ? 0.36 * (game.P.L / 19) ** 0.8 : game.P.stat.len ? (game.P.L / 66) ** 0.8 : 1)
              : ((tall ? 21 : 18) * (game.craft.stat.size || 10)) / 10,
      a = now * 0.00012 + 0.6;
    cam.fov = tall ? 62 : 46;
    cam.position.set(
      c.x + sin(a) * r,
      rb
        ? 13
        : ld
          ? game.land.tank
            ? 7.5
            : game.land.big
              ? 17
              : 9
          : cv
            ? 27
            : s
              ? game.P.stat.kind === 'workshop' ? 37 : game.P.stat.boat
                ? 6
                : 14
              : c.y + 4 + sin(now * 0.0002) * 3,
      c.z + cos(a) * r,
    );
    cam.lookAt(
      c.x,
      rb ? 9.5 : ld ? (game.land.tank ? 3.2 : game.land.big ? 5 : 2.5) : s ? (game.P.stat.boat ? 2.5 : 5) : c.y,
      c.z,
    );
    const h = tall ? 0 : min(430, game.W * 0.48);
    cam.setViewOffset(game.W, game.H, h / 2, tall ? game.H * 0.3 : 0, game.W, game.H);
    cam.updateProjectionMatrix();
    return;
  }
  cam.clearViewOffset();
  cam.fov = lerp(
    cam.fov,
    (peris() ? (tall ? 52 : 36) : game.first && game.riding && game.land.sc ? (tall ? 26 : 17) : tall ? 70 : 56) +
      (game.flying && key.up ? 8 : 0),
    min(1, dt * 4),
  );
  const f = dirOf(game.lookYaw, game.pitch),
    me = cur(),
    pv = peris(),
    uv = under(),
    sz = (me.stat.size || 10) / 10,
    dn = game.flying && me.stat.bombs && !game.first ? 0.2 : 0;
  if (pv) {
    const c = me.stat;
    camP.set(
      me.pos.x - sin(me.yaw) * -c.sz * c.L,
      sea(me.pos.x, me.pos.z) * 0.6 + 2.3,
      me.pos.z - cos(me.yaw) * -c.sz * c.L,
    );
  } else if (uv) {
    const h = dirOf(game.lookYaw),
      q = (me.L / 50) ** 0.7;
    camP
      .copy(me.pos)
      .addScaledVector(h, (tall ? -66 : -50) * q)
      .setY(-me.depth + (13 - game.pitch * 22) * q);
    camP.y = clamp(camP.y, -55, -3);
  } else if (game.first) {
    if (game.flying)
      camP.copy(
        game.craft.eye
          ? game.craft.o.localToWorld(game.craft.eye.clone())
          : game.craft.o.localToWorld(V(0, 0.75 * sz, -3 - (sz - 1) * 7)),
      );
    else if (game.riding)
      camP.copy(
        game.land.troop
          ? tmp.copy(game.land.pos).setY(game.land.pos.y + 2.6 - 1.79*(game.land.low||0))
          : game.land.o.localToWorld(
              game.land.robot
                ? game.land.eye.clone()
                : game.land.tank
                  ? V(0, 4.1, 0.6)
                  : game.land.big
                    ? V(0, 10, -4.6)
                    : V(3.1, 5.4, -5),
            ),
      );
    else camP.copy(me.o.localToWorld(me.eye.clone()));
  } else if (game.riding && game.land.troop) {
    const h = dirOf(game.lookYaw),
      p = game.land.pos,
      m = (tall ? 11 : 9) - 2*(game.land.low||0);
    let u = m;
    for (let q = 1; q <= m; q += 0.5)
      if (solid(p.x - h.x * q, p.z - h.z * q, 0.5)) {
        u = max(1.5, q - 0.6);
        break;
      }
    camP
      .copy(p)
      .addScaledVector(h, -u)
      .add(V(-h.z * 1.5, 4.6 - 2.3*(game.land.low||0) - game.pitch * 5, h.x * 1.5));
  } else if (game.riding) {
    const h = dirOf(game.lookYaw),
      q = game.land.tank ? game.land.stat.cam || 1 : game.land.robot ? 1.9 : game.land.big ? 3 : 1.75;
    camP
      .copy(game.land.pos)
      .addScaledVector(h, (tall ? -23 : -18) * q)
      .add(V(0, (7 - game.pitch * 9) * q, 0));
  } else if (game.flying)
    camP
      .copy(me.pos)
      .addScaledVector(f, (tall ? -27 : -23) * sz)
      .add(V(0, (me.stat.kind === 'airship' || me.stat.kind === 'skyboat' ? 8.5 : me.stat.bombs ? 8 : 5.5) * sz ** 0.6, 0));
  else {
    const h = dirOf(game.lookYaw);
    const q = me.sub
      ? (me.L / 60) ** 0.8
      : me.carrier
        ? me.L / 70
        : me.stat.boat
          ? 0.42 * (me.L / 19) ** 0.7
          : me.stat.len
            ? (me.L / 66) ** 0.75 * (me.assemble ? 1.24 + (me.spacing || 0) * 0.85 : 1)
            : 1;
    camP
      .copy(me.pos)
      .addScaledVector(h, (tall ? -88 : -70) * q * (me.stat.tower === 'sky' ? 1.24 : 1))
      .add(V(0, max(game.pitch > 0 ? 24 - game.pitch * 62 : 24 - game.pitch * 26, 5) * q, 0));
  }
  if (pv || uv) game.camU = 1;
  else if (!game.first) {
    const a = me.pos,
      y0 = (me.tank ? me.y || a.y : a.y) + (me.ship ? 7 : 3);
    let u = 1;
    for (let i = 3; i <= 20; i++) {
      const t = i / 20,
        x = lerp(a.x, camP.x, t),
        z = lerp(a.z, camP.z, t);
      if (ground(x, z) + 1.5 > lerp(y0, camP.y, t)) {
        u = max(0.22, t - 0.08);
        break;
      }
    }
    game.camU = u < game.camU ? lerp(game.camU, u, min(1, dt * 9)) : toward(game.camU, u, dt * 0.7);
    if (game.camU < 0.999) {
      const x = camP.x,
        y = camP.y,
        z = camP.z;
      camP.set(lerp(a.x, x, game.camU), lerp(y0, y, game.camU), lerp(a.z, z, game.camU));
    }
  }
  if (!uv)
    camP.y = max(
      camP.y,
      sea(camP.x, camP.z) + 2,
      ground(camP.x, camP.z) + 3 - (me.low||0)*(game.first ? 2.35 : 0.9),
      game.riding ? landH(camP.x, camP.z) + (game.land.troop ? 1.2 - (me.low||0)*0.55 : 2) : -9,
    );
  cam.position.copy(camP);
  cam.rotation.set(
    game.pitch - (game.flying || game.first || pv ? 0 : uv ? 0.12 : 0.09) - dn,
    game.lookYaw,
    game.first && game.flying ? game.craft.roll * 0.6 : 0,
  );
  if (game.shake > 0 && !calm) {
    game.shake = max(0, game.shake - dt * 1.6);
    cam.position.add(V(rnd(-1, 1), rnd(-1, 1), 0).multiplyScalar(game.shake * game.shake * 1.4));
  }
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
}
