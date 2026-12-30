// water.js - open water as marks: every wave, ripple and foam line is a run of level strokes, coloured by the bed below it and by the light.
//
// Two pictures hold everything (kit/pvsea.py writes them). bits: the bytes of its red, green and blue values, one after the other:
//   length of the head (4 bytes), the head as JSON, then for all strokes: rows down, x (low bytes, high bytes), length, mark; strokes per picture;
//   and for all places: x, y, picture, start, period (each low bytes, high bytes). bed: red = tone + 1 (0 = dry), green = one bit of shade for every light.

const mod = (a, n) => ((a % n) + n) % n;
const pixels = async (url) => {
  const b = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const c = new OffscreenCanvas(b.width, b.height), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(b, 0, 0);
  return g.getImageData(0, 0, b.width, b.height);
};

export class Water {
  static async open(bits, bed) {
    const w = new Water(), a = (await pixels(bits)).data, n = a.length / 4 * 3, raw = new Uint8Array(n);
    for (let i = 0, j = 0; j < n; i += 4) { raw[j++] = a[i]; raw[j++] = a[i + 1]; raw[j++] = a[i + 2]; }
    let p = 4 + new DataView(raw.buffer).getUint32(0, true);
    const H = w.head = JSON.parse(new TextDecoder().decode(raw.subarray(4, p)));
    const one = (k) => raw.subarray(p, p += k);
    const two = (k, T) => { const lo = one(k), hi = one(k); return T.from({ length: k }, (_, i) => lo[i] | hi[i] << 8); };
    w.down = one(H.runs); w.x = two(H.runs, Uint16Array); w.len = one(H.runs); w.mark = one(H.runs);
    const count = two(H.frames, Uint16Array);
    w.start = new Uint32Array(H.frames + 1);
    count.forEach((c, i) => { w.start[i + 1] = w.start[i] + c; });
    w.at = Array.from({ length: 5 }, () => two(H.at, Int16Array));
    // the bed: which row of colours every pixel uses, for every light
    const q = (await pixels(bed)).data, N = H.w * H.h;
    w.rows = {}; w.wet = new Uint8Array(N);
    H.looks.forEach((l, i) => {
      const r = w.rows[l] = new Uint16Array(N);
      for (let k = 0; k < N; k++) { const t = q[k * 4]; if (t) { w.wet[k] = 1; r[k] = (t - 1 + 8 * (q[k * 4 + 1] >> i & 1)) * H.marks; } }
    });
    const rgb = (h, i) => 0xff000000 | parseInt(h.substr(i + 4, 2), 16) << 16 | parseInt(h.substr(i + 2, 2), 16) << 8 | parseInt(h.substr(i, 2), 16);
    w.pal = Object.fromEntries(H.looks.map((l) => [l, Uint32Array.from({ length: 16 * H.marks }, (_, i) => rgb(H.tab[l], i * 6))]));
    w.lamp = new Map(H.lit.map(([m, c]) => [m, rgb(c, 0)]));
    w.buf = new Uint8Array(N); w.canvas = new OffscreenCanvas(H.w, H.h); w.g = w.canvas.getContext('2d');
    w.out = new ImageData(H.w, H.h); w.px = new Uint32Array(w.out.data.buffer);
    return w;
  }

  // the strokes of picture f, its corner at (X, Y)
  frame(f, X, Y, add = 0) {
    const { w, h } = this.head, b = this.buf;
    let y = Y;
    for (let i = this.start[f], e = this.start[f + 1]; i < e; i++) {
      y += this.down[i];
      if (y < 0 || y >= h) continue;
      const a = Math.max(0, X + this.x[i]), z = Math.min(w, X + this.x[i] + this.len[i]);
      if (z > a) b.fill(this.mark[i] + add, y * w + a, y * w + z);
    }
  }

  draw(g, T, look, lamps) {
    const H = this.head, tick = Math.floor(T * H.fps), key = `${tick} ${look} ${lamps}`;
    if (key !== this.key) { this.key = key; this.paint(T, tick, look, lamps); }
    g.drawImage(this.canvas, H.x, H.y);
  }

  paint(T, tick, look, lamps) {
    const H = this.head, [ax, ay, kind, from, period] = this.at;
    this.buf.fill(0);
    for (const d of H.draw) {
      if (d.f !== undefined) {                                                  // a large run that closes: foam at the shore, a mirror image, a fall
        if (d.lit && !lamps) continue;
        this.frame(d.f + mod(d.fast ? Math.floor(T * H.fps * d.fast) : Math.floor(tick / d.every), d.n), d.x, d.y, d.lit ? 128 : 0);
      } else if (d.swim) {                                                      // round and round on an ellipse, always nose first
        for (const [cx, cy, rx, ry, turn, phase, first] of d.swim) {
          const a = turn * T + phase, way = Math.atan2(2 * ry * Math.cos(a) * Math.sign(turn), -rx * Math.sin(a) * Math.sign(turn));
          const [f, , hw, hh] = H.sets[d.k][first + mod(Math.round(way / Math.PI / 2 * d.dirs), d.dirs) * d.tail + mod(Math.floor(tick / d.every), d.tail)];
          this.frame(f, Math.round(cx + rx * Math.cos(a)) - hw, Math.round(cy + ry * Math.sin(a)) - hh);
        }
      } else {                                                                  // many small runs, each at its place: it plays once, then rests until its period is over
        for (let i = d.a; i < d.a + d.n; i++) {
          const t = tick + from[i], round = Math.floor(t / period[i]), step = Math.floor((t - round * period[i]) / d.every);
          const base = kind[i] - kind[i] % d.change, [f, n, hw, hh] = H.sets[d.k][base + (kind[i] - base + round) % d.change];
          if (step >= n) continue;
          const r = mod(Math.sin(i * 12.99 + round * 78.23) * 43758.5, 1) * 2 - 1, back = Math.round(r * d.back);
          this.frame(f + step, ax[i] - hw + Math.round(d.go[0] * step) + back, ay[i] - hh + Math.round(d.go[1] * step));
        }
      }
    }
    const { buf, wet, px } = this, row = this.rows[look] ?? Object.values(this.rows)[0], pal = this.pal[look] ?? Object.values(this.pal)[0];
    for (let k = 0; k < px.length; k++) px[k] = wet[k] ? (buf[k] < 128 ? pal[row[k] + buf[k]] : this.lamp.get(buf[k] - 128) ?? 0) : 0;
    this.g.putImageData(this.out, 0, 0);
  }
}
