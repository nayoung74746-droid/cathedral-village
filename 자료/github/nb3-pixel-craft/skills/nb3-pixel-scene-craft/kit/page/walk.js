// walk.js - somebody walks through the scene: click or arrow keys, hidden behind whatever stands in front, sits down on benches, stands in the light of the place.
//
//   const w = await Walker.load('1_heron_mill/walk/', {walk: 'figure_walk.png', sit: 'figure_sit.png'});
//   w.go([x, y, z]) or w.go(seat);  w.step(seconds, keys);  scene.draw(g, T, mood, {between: [[w.near, (g) => w.paint(g, mood)]]});
//
// The pictures are sheets of 64 x 64: columns are the eight pictures of a step, rows the directions S SE E NE N NW W SW (towards us first). The foot stands on row 58, the hip of a seated figure
// lies on row 45, the middle is column 32.
// The one who comes with the kit is a doll of nb3-pixel-paperdoll-craft. Every walking sheet of nb3-pixel-character-craft (studio_64, iso8) fits as well.
import { Ground, unpack } from './paths.js';

const S38 = Math.sqrt(3 / 8), S34 = Math.sqrt(.75), FOOT = 58, HIP = 45, SPEED = 2.6, STEP = .285;      // metres per second; metres per picture of the walk
const image = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(url); return createImageBitmap(await r.blob()); };
const bytes = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(url); return unpack(await r.arrayBuffer()); };

export class Walker {
  static async load(dir, figure) {
    const w = new Walker(), r = await fetch(dir + 'walk_meta.json');
    if (!r.ok) throw new Error('no walk map in ' + dir);
    const m = w.meta = await r.json(), D = await bytes(dir + m.depth.file);
    [w.sheet, w.seats] = await Promise.all([image(figure.walk), image(figure.sit)]);
    w.depth = new Uint16Array(D, 0, m.width * m.height);
    w.ground = new Ground(m.nav, new Uint16Array(await bytes(dir + m.nav.file)), m.links);
    w.light = m.light && new Uint8Array(await bytes(dir + m.light.file));
    w.p = [m.spawn.x, m.spawn.y, m.spawn.z]; w.dir = m.spawn.dirIdx; w.way = []; w.seat = null; w.gone = 0;
    w.c = new OffscreenCanvas(64, 64); w.g = w.c.getContext('2d', { willReadFrequently: true });
    return w;
  }

  // the point of the picture that belongs to a point of the world
  px([x, y, z]) { const [a, b, c] = this.meta.camera.target, m = this.meta.orthoPxPerM; return [this.meta.width / 2 + m * Math.SQRT1_2 * (x - a + y - b), this.meta.height / 2 + m * (Math.SQRT1_2 * .5 * (x - a - y + b) - (z - c) * S34)]; }

  // the ground under a pixel, or null
  under(u, v) {
    let best = null;
    for (let z = 12; z > -12; z -= .05) {                                       // down along the line of sight; the first floor it meets
      const [a, b, c] = this.meta.camera.target, m = this.meta.orthoPxPerM, s = (u - this.meta.width / 2) / (m * Math.SQRT1_2), d = ((v - this.meta.height / 2) / m + (z - c) * S34) / (Math.SQRT1_2 * .5);
      const p = [a + (s + d) / 2, b + (s - d) / 2, z], k = this.ground.cell(p, .15);
      if (k >= 0 && Math.abs(this.ground.z[k] - z) < .06) { best = [p[0], p[1], this.ground.z[k]]; break; }
    }
    return best;
  }

  seatAt(u, v) { return this.meta.sitAnchors.find((s) => Math.hypot(s.cushion_u - u, (s.cushion_v - 8 - v) * .8) < 16); }

  go(to) {
    if (this.seat) this.up();
    const seat = to.id ? to : null, goal = seat ? [to.approach_x, to.approach_y, to.z] : to, way = this.ground.path(this.p, goal);
    if (!way) return false;
    this.way = way.slice(1); this.then = seat;
    return true;
  }

  up() { const s = this.seat; this.seat = null; this.p = [s.approach_x, s.approach_y, this.ground.z[this.ground.cell([s.approach_x, s.approach_y, s.z])]]; }

  // dt seconds go by; keys = [right, up] on the screen, each -1, 0 or 1
  step(dt, keys = [0, 0]) {
    if (keys[0] || keys[1]) {
      if (this.seat) this.up();
      this.way = []; this.then = null;
      const l = Math.hypot(keys[0], keys[1]), r = keys[0] / l * SPEED * dt, u = keys[1] / l * SPEED * dt * 1.3;      // up the screen is a longer way on the ground
      this.move((r - u) * Math.SQRT1_2, (r + u) * Math.SQRT1_2);
      return;
    }
    let left = SPEED * dt;
    while (this.way.length && left > 0) {
      const [x, y, z] = this.way[0], dx = x - this.p[0], dy = y - this.p[1], d = Math.hypot(dx, dy);
      if (d <= left) { this.p = [x, y, z]; this.way.shift(); left -= d; this.gone += d; if (this.way.length) continue; } else { this.move(dx / d * left, dy / d * left); left = 0; }
    }
    if (!this.way.length && this.then) { this.seat = this.then; this.then = null; this.dir = this.seat.dirIdx; }
    if (!this.way.length) this.gone = 0;
  }

  move(dx, dy) {
    const q = this.ground.step(this.p, dx, dy), d = Math.hypot(q[0] - this.p[0], q[1] - this.p[1]);
    this.gone = d > 1e-4 ? this.gone + d : 0;
    this.p = q;
    const a = Math.atan2(dx + dy, dx - dy);                                     // which way that is on the screen: 0 towards us, a quarter turn right
    this.dir = Math.round(a / Math.PI * 4 + 8) % 8;
  }

  // how near we are, on the scale of the tracks of the scene
  get near() { const s = this.seat; return s?.near ?? ((s ? s.x - s.y : this.p[0] - this.p[1]) * Math.SQRT1_2 + .05); }

  paint(g, mood) {
    const s = this.seat, [u, v] = s ? [s.cushion_u, s.cushion_v] : this.px(this.p), X = Math.round(u) - 32, root = s ? HIP : FOOT, Y = Math.round(v) - root, { width: W, height: H } = this.meta;
    const step = this.gone ? 1 + Math.floor(this.gone / STEP) % 8 : 0, still = !this.gone, c = this.g;
    c.clearRect(0, 0, 64, 64);
    if (s) c.drawImage(this.seats, 0, this.dir * 64, 64, 64, 0, 0, 64, 64);
    else c.drawImage(this.sheet, (still ? 2 : step - 1) * 64, this.dir * 64, 64, 64, 0, 0, 64, 64);
    const im = c.getImageData(0, 0, 64, 64), a = im.data, [r1, g1, b1] = this.shine(u, v - 10, mood);
    const own = s ? (s.near !== undefined ? s.near * S34 : (s.x - s.y) * S38) + s.seat_z * .5 : (this.p[0] - this.p[1]) * S38 + this.p[2] * .5;
    for (let y = 0; y < 64; y++) for (let x = 0, k = y * 256; x < 64; x++, k += 4) {
      if (!a[k + 3]) continue;
      const q = X + x, r = Y + y, d = q >= 0 && r >= 0 && q < W && r < H ? this.depth[r * W + q] : 0;
      if (d && d / 100 - 64 > own + (root - y) * .5 / (32 * S34) + (s ? .22 : .14)) a[k + 3] = 0;                       // something stands in front of this pixel
      a[k] *= r1; a[k + 1] *= g1; a[k + 2] *= b1;
    }
    c.putImageData(im, 0, 0);
    g.drawImage(this.c, X, Y);
  }

  // for looking at a walk map: somebody on every seat, at every named place and at n points spread over the ground
  crowd(n = 24) {
    const { ground: G, meta: m } = this, free = [...G.z.keys()].filter((c) => G.z[c] === G.z[c]);
    const at = (p, dir, seat = null) => Object.assign(Object.create(Walker.prototype), this, { p, dir, seat, way: [], gone: 0 });
    return [...m.sitAnchors.map((s) => at([s.x, s.y, s.z], s.dirIdx, s)),
      ...Object.values(m.places).map((p) => G.cell(p, .4)).filter((c) => c >= 0).map((c, i) => at(G.pos(c), i % 8)),
      ...Array.from({ length: n }, (_, i) => at(G.pos(free[Math.floor(((i + 1) * .618034) % 1 * free.length)]), (i * 3) % 8))];
  }

  // the light at a place of the picture, 1 = as the figure is drawn
  shine(u, v, mood) {
    const l = this.meta.light, m = l?.moods.indexOf(mood) ?? -1;
    if (m < 0) return [1, 1, 1];
    const i = Math.min(l.w - 1, Math.max(0, Math.floor(u / l.cell))), j = Math.min(l.h - 1, Math.max(0, Math.floor(v / l.cell))), k = ((m * l.h + j) * l.w + i) * 3;
    return [0, 1, 2].map((c) => this.light[k + c] / 128);
  }
}
