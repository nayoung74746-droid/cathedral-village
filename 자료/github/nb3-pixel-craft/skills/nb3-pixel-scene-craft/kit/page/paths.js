// paths.js - where one can stand, how one slides along a wall, and the way from here to there. Works in the browser and in node.
//
// The ground is a grid of cells on one or more floors (a bridge over a path has two). Every cell holds its height; 0 = nobody can stand there.
// One can go to a neighbouring cell when it is not more than nav.maxStepDeltaM higher or lower. That is the only rule: stairs need nothing special.

const near4 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1]], near8 = [...near4, [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];

class Heap {                                                     // the cheapest entry comes out first
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(c, v) {
    const a = this.a;
    let i = a.push([c, v]) - 1;
    for (let p; i && a[p = (i - 1) >> 1][0] > a[i][0]; i = p) [a[p], a[i]] = [a[i], a[p]];
  }
  pop() {
    const a = this.a, top = a[0], last = a.pop();
    if (!a.length) return top;
    a[0] = last;
    for (let i = 0; ;) {
      let k = i;
      for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && a[c][0] < a[k][0]) k = c;
      if (k === i) return top;
      [a[k], a[i]] = [a[i], a[k]]; i = k;
    }
  }
}

export class Ground {
  // nav: the part "nav" of walk_meta.json; raw: the unpacked nav.bin as Uint16Array; links: ways the grid does not know (a ladder, a door), [{a: [x, y, z], b: [x, y, z]}]
  constructor(nav, raw, links = []) {
    Object.assign(this, { nav, w: nav.gw, h: nav.gh, floors: nav.layers, n: nav.gw * nav.gh });
    this.z = Float32Array.from(raw, (v) => (v === nav.blockedValue ? NaN : v / nav.zScale - nav.zOffsetM));
    // how close the next edge is, in cells (up to 5): ways keep a little distance from walls and water
    this.room = new Uint8Array(this.z.length).fill(5);
    let rim = [];
    this.z.forEach((z, c) => { if (z === z && near4.some(([i, j]) => this.next(c, i, j) < 0)) { this.room[c] = 0; rim.push(c); } });
    for (let d = 1; d < 5; d++) {
      const more = [];
      for (const c of rim) for (const [i, j] of near4) { const q = this.next(c, i, j); if (q >= 0 && this.room[q] > d) { this.room[q] = d; more.push(q); } }
      rim = more;
    }
    this.links = new Map();
    for (const l of links) {
      const a = this.cell(l.a), b = this.cell(l.b);
      if (a >= 0 && b >= 0) { this.links.set(a, [...(this.links.get(a) ?? []), b]); this.links.set(b, [...(this.links.get(b) ?? []), a]); }
    }
  }

  pos(c) { const k = c % this.n; return [this.nav.xMin + (k % this.w) * this.nav.cellM, this.nav.yMin + Math.floor(k / this.w) * this.nav.cellM, this.z[c]]; }

  // the cell one reaches from c by one step of (i, j), or -1
  next(c, i, j) {
    const k = c % this.n, x = k % this.w + i, y = Math.floor(k / this.w) + j;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return -1;
    let best = -1, d = this.nav.maxStepDeltaM + .015;
    for (let l = 0, q = y * this.w + x; l < this.floors; l++, q += this.n) {
      const e = Math.abs(this.z[q] - this.z[c]) + (l === Math.floor(c / this.n) ? 0 : .01);
      if (e <= d) { d = e; best = q; }
    }
    return best;
  }

  // the free cell nearest to a point, no further than reach metres; z may be left out: then the highest floor there counts
  cell([x, y, z = null], reach = .6) {
    const g = this.nav.cellM, i = (x - this.nav.xMin) / g, j = (y - this.nav.yMin) / g, r = Math.ceil(reach / g);
    let best = -1, d = 1e9;
    for (let b = Math.max(0, Math.round(j) - r); b <= Math.min(this.h - 1, Math.round(j) + r); b++) for (let a = Math.max(0, Math.round(i) - r); a <= Math.min(this.w - 1, Math.round(i) + r); a++) for (let l = 0; l < this.floors; l++) {
      const c = l * this.n + b * this.w + a, h = this.z[c];
      if (h !== h) continue;
      const e = Math.hypot(a - i, b - j) * g + (z === null ? -h * .001 : Math.abs(h - z) * 1.5);
      if (e < d && Math.hypot(a - i, b - j) * g <= reach) { d = e; best = c; }
    }
    return best;
  }

  // one small step on foot from p = [x, y, z]: straight on, else along whatever is in the way, else nothing
  step(p, dx, dy) {
    const c = this.cell(p, .15);
    for (const [a, b] of [[dx, dy], [dx, 0], [0, dy]]) {
      if (!a && !b) continue;
      const q = this.cell([p[0] + a, p[1] + b, p[2]], .08);
      if (q >= 0 && (q === c || Math.abs(this.z[q] - p[2]) <= this.nav.maxStepDeltaM + .015)) return [p[0] + a, p[1] + b, this.z[q]];
    }
    return p;
  }

  // can one walk from a to b in a straight line?
  straight(a, b) {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (this.nav.cellM * .5));
    let p = a;
    for (let k = 1; k <= n; k++) {
      const q = this.cell([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, p[2]], .08);
      if (q < 0 || Math.abs(this.z[q] - p[2]) > this.nav.maxStepDeltaM + .015 || (this.room[q] < 1 && k < n - 2 && k > 2)) return false;
      p = [0, 0, this.z[q]];
    }
    return Math.abs(p[2] - b[2]) < .4;
  }

  // corner points of the way from a to b, both included; null when there is none
  path(a, b, reach = .8) {
    const from = this.cell(a, reach), to = this.cell(b, reach);
    if (from < 0 || to < 0) return null;
    const goal = this.pos(to), g = this.nav.cellM, far = (c) => { const p = this.pos(c); return Math.hypot(p[0] - goal[0], p[1] - goal[1]) / g; };
    const cost = new Map([[from, 0]]), came = new Map(), heap = new Heap();
    heap.push(far(from), from);
    while (heap.size) {
      const [f, c] = heap.pop(), at = cost.get(c);
      if (c === to) break;
      if (f > at + far(c) + 1e-6) continue;
      const go = (q, d) => { const e = at + d * (1 + Math.max(0, 3 - this.room[q]) * .55); if (e < (cost.get(q) ?? 1e9)) { cost.set(q, e); came.set(q, c); heap.push(e + far(q), q); } };
      for (const [i, j, d] of near8) {
        const q = this.next(c, i, j);
        if (q < 0 || (i && j && (this.next(c, i, 0) < 0 || this.next(c, 0, j) < 0))) continue;        // never through a corner
        go(q, d);
      }
      for (const q of this.links.get(c) ?? []) go(q, 4);
    }
    if (!cost.has(to)) return null;
    const line = [to];
    while (line[0] !== from) line.unshift(came.get(line[0]));
    // pull the string tight: leave out every point that one does not need
    const P = line.map((c) => this.pos(c)), out = [P[0]];
    for (let i = 0; i < P.length - 1;) {
      let k = i + 1;
      for (const s of [160, 80, 40, 20, 10, 5, 3, 2]) if (i + s < P.length && this.straight(P[i], P[i + s])) { k = i + s; break; }
      out.push(P[i = k]);
    }
    return out;
  }
}

export const unpack = async (buffer) => new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
