// scene.js - plays a living scene: one still picture for every light, and tracks of small pictures that lie over it.
//
//   const s = await Scene.load('1_heron_mill/');      reads scene.json
//   await s.light('morning');                         the pictures of one light
//   s.draw(g, T, 'morning', {lamps: 0});              paints the whole scene as it looks T seconds after the start: the same T gives the same picture
//
// A frame is a flat list [box, x, y, box, x, y, ...]; box k lies in sheet rects[5k] at rects[5k+1..2] and is rects[5k+3..4] large.
// Tracks are painted in the order of z. m = only in these lights, b = the part of the picture it can reach.
import { Water } from './water.js';

const TAU = Math.PI * 2, mod = (a, n) => ((a % n) + n) % n;
const chance = (a, b = 0) => mod(Math.sin(a * 127.1 + b * 311.7) * 43758.5453, 1);           // always the same number for the same place
export const LAMPS = { morning: 0, sunset: .45, twilight: .95, night: 1 };                  // how many lamps burn: all whose order number is below this

const picture = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + ': ' + r.status);
  return createImageBitmap(await r.blob());
};

export class Scene {
  static async load(dir) {
    const r = await fetch(dir + 'scene.json');
    if (!r.ok) throw new Error('no scene in ' + dir);
    const s = new Scene();
    Object.assign(s, { dir, meta: await r.json(), lights: {} });
    s.w = s.meta.w; s.h = s.meta.h; s.rects = s.meta.rects;
    for (const t of s.meta.tracks) if (t.t === 'sea') t.water = await Water.open(t.bits, t.bed);
    return s;
  }

  light(mood) {
    if (!this.meta.moods.includes(mood)) return Promise.reject(new Error('no such light: ' + mood));
    return this.lights[mood] ??= (async () => {
      const sheets = Array.from({ length: this.meta.sheets }, (_, i) => picture(`${this.dir}move_${mood}_${i}.webp`));
      return (this.lights[mood] = { mood, still: await picture(`${this.dir}still_${mood}.webp`), sheets: await Promise.all(sheets) });
    })();
  }

  put(f, dx = 0, dy = 0) {
    const { g, L } = this, R = this.rects;
    for (let i = 0; i < f.length; i += 3) {
      const r = f[i] * 5, w = R[r + 3], h = R[r + 4], x = f[i + 1] + dx, y = f[i + 2] + dy, v = this.view;
      if (x < v[2] && y < v[3] && x + w > v[0] && y + h > v[1]) g.drawImage(L.sheets[R[r]], R[r + 1], R[r + 2], w, h, x, y, w, h);
    }
  }

  // between: [[z, function]] things that do not belong to the scene (somebody who walks), painted at their own depth
  draw(g, T, mood, { lamps = LAMPS[mood] ?? 0, view = null, between = [] } = {}) {
    const L = this.lights[mood];
    if (!L?.still) return false;
    this.g = g; this.L = L; this.T = T; this.lamps = lamps; this.view = view ?? [0, 0, this.w, this.h];
    g.imageSmoothingEnabled = false;
    g.globalAlpha = 1;
    g.drawImage(L.still, 0, 0);
    const rest = [...between].sort((a, b) => a[0] - b[0]), v = this.view;
    for (const t of this.meta.tracks) {
      while (rest.length && rest[0][0] < t.z) rest.shift()[1](g);
      if (t.m && !t.m.includes(mood)) continue;
      if (t.b && (t.b[0] > v[2] || t.b[1] > v[3] || t.b[2] < v[0] || t.b[3] < v[1])) continue;
      KIND[t.t]?.(this, t, T);
    }
    for (const r of rest) r[1](g);
    g.globalAlpha = 1;
    return true;
  }
}

// ---------------------------------------------------------------- how every kind of track moves. s.put(frame, dx, dy) lays a frame down
const KIND = {
  // a run of pictures; q = the order in which they come, for rests and repeats; ph = seconds it is ahead
  loop(s, t, T) {
    const q = t.q ?? null, n = q ? q.length : t.f.length, i = mod(Math.floor((T + (t.ph ?? 0)) * t.fps), n);
    s.put(t.f[q ? q[i] : i]);
  },
  // everything that moves on open water, see water.js
  sea(s, t, T) { t.water.draw(s.g, T, s.L.mood, s.lamps > .5); },
  // a plant: a = leaning with the wind, c = swinging back. A gust runs over the picture every 8.5 seconds, from left to right
  leaf(s, t, T) {
    const u = mod(T - (t.x * .9 + t.y * .4) / 260 + chance(t.x, t.y) * .24, 8.5);
    const f = u < .34 ? t.a : u < .50 ? null : u < .84 ? t.c : u < 1.04 ? null : u < 1.24 ? t.a : null;
    if (f) s.put(f);
  },
  // something that floats or sways by whole pixels. a.. = a quick small swing, v.. = a slow wide one; under = its picture in the water, front = what stands before it
  move(s, t, T) {
    const p = t.p, sway = (a, n, h) => Math.round((a ?? 0) * Math.sin(TAU * (T / n + (h ?? 0))));
    const dx = sway(p.ax, p.tx ?? 9, p.px) + sway(p.vx, p.vt ?? 40, p.vp), slow = sway(p.vy, p.vt ?? 40, p.vp);
    if (t.under) s.put(t.under[Math.floor(T * 2.5) % t.under.length], dx, slow);
    s.put(t.f[mod(Math.floor(T * t.fps), t.f.length)], dx, slow + sway(p.ay, p.ty ?? 7, p.py));
    if (t.front) s.put(t.front);
  },
  // puffs that rise from (x, y), drift by (dx, -dy) in their life and grow from the first picture to the last
  smoke(s, t, T) {
    for (let k = Math.floor(T / t.every), age; (age = (T - k * t.every) / t.life) < 1; k--) {
      const f = t.f[Math.floor(age * t.f.length)], w = Math.sin(age * 5 + chance(k) * TAU) * 2 * age;
      s.put(f, Math.round(t.x + t.dx * age ** 1.4 + w), Math.round(t.y - t.dy * age));
    }
  },
  // a bird on a wide round. Pictures: dirs directions (0 = to the right, clockwise on the screen) times wings
  bird(s, t, T) {
    const a = TAU * (T / t.per + t.ph) * t.dir, x = t.cx + t.rx * Math.cos(a), y = t.cy + t.ry * Math.sin(a);
    const way = Math.atan2(t.ry * Math.cos(a) * t.dir, -t.rx * Math.sin(a) * t.dir), d = mod(Math.round(way / TAU * t.dirs), t.dirs);
    const beat = mod(T + t.ph * 7, 1.1 + t.glide), wing = beat < 1.1 ? [0, 1, 2, 1][Math.floor(beat * 9) % 4] : 1;
    s.put(t.f[d * t.wings + wing], Math.round(x), Math.round(y));
  },
  // n petals or leaves on their way down from a crown of w x h around (x, y)
  petals(s, t, T) {
    for (let i = 0; i < t.n; i++) {
      const life = 5 + 3 * chance(i, 1), k = Math.floor(T / life + chance(i, 2)), u = mod(T / life + chance(i, 2), 1), r = chance(i, k + 3);
      if (r > .72) continue;                                                                 // now and then nothing falls
      s.put(t.f[Math.floor(T * 4 + i) % t.f.length], Math.round(t.x + (chance(i, k) - .5) * t.w + 26 * u + 5 * Math.sin(u * 14 + i)), Math.round(t.y + (chance(i, k + 9) - .5) * t.h + 130 * u));
    }
  },
  // burning lamps: f = the bright glass, halo = the light around it, o = its place in the row when they are lit
  lamp(s, t) { if (s.lamps > t.o * .9 + .04) { s.put(t.f[0]); if (t.halo) s.put(t.halo); } },
  // butterflies and dragonflies: from place to place in quick bows, then a rest. fly, rest = which pictures belong to which (all, and the first two)
  flutter(s, t, T) {
    const n = t.at.length, step = t.stay ?? 4, k = Math.floor(T / step), u = Math.min(1, mod(T / step, 1) * 2.2), a = t.at[mod(k, n)], b = t.at[mod(k + 1, n)];
    const e = u * u * (3 - 2 * u), x = a[0] + (b[0] - a[0]) * e, y = a[1] + (b[1] - a[1]) * e - Math.sin(Math.PI * u) * 16 + (u < 1 ? 3 * Math.sin(T * 9) : 0);
    const q = u < 1 ? t.fly ?? t.f.map((_, i) => i) : t.rest ?? [0, 1];
    s.put(t.f[q[Math.floor(T * (u < 1 ? 11 : 1.2)) % q.length]], Math.round(x), Math.round(y));
  },
  // small lights that go on and off around their places
  firefly(s, t, T) {
    t.at.forEach(([x, y], i) => {
      const u = mod(T / (3 + 2 * chance(i)) + chance(i, 1), 1);
      if (u < .42) s.put(t.f[u < .08 || u > .34 ? 0 : 1], Math.round(x + 9 * Math.sin(T * .5 + i)), Math.round(y + 6 * Math.sin(T * .7 + i * 2)));
    });
  },
  // open fire: pictures and a light that trembles
  fire(s, t, T) { s.put(t.f[Math.floor(T * (t.fps ?? 9)) % t.f.length]); if (t.halo && s.lamps > .3) s.put(t.halo, 0, Math.floor(T * 7) % 3 === 0 ? 1 : 0); },
  // something that crosses the picture on a straight line and comes again: a leaf on a brook, a paper lantern, a cloud
  drift(s, t, T) {
    const u = mod(T / t.per + (t.ph ?? 0), 1);
    s.put(t.f[mod(Math.floor(T * (t.fps ?? 2)), t.f.length)], Math.round(t.x0 + (t.x1 - t.x0) * u), Math.round(t.y0 + (t.y1 - t.y0) * u));
  },
};
