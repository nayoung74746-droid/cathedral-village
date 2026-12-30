// trips.mjs - sends somebody on many random ways through the finished walk map and looks at every step:   node trips.mjs live/1_heron_mill/walk/walk_meta.json [300]
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { inflateSync } from 'node:zlib';
import { Ground } from './paths.js';

const [file, count = '300'] = process.argv.slice(2), M = JSON.parse(readFileSync(file, 'utf8')), b = inflateSync(readFileSync(join(dirname(file), M.nav.file)));
const G = new Ground(M.nav, new Uint16Array(b.buffer, b.byteOffset, b.byteLength / 2), M.links), free = [...G.z.keys()].filter((c) => G.z[c] === G.z[c]);
let seed = 7, bad = 0, metres = 0, slow = 0;
const dice = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); };
const spawn = [M.spawn.x, M.spawn.y, M.spawn.z], say = (t, ...p) => { bad++; console.log('PROBLEM', t, ...p.map((q) => q.map((v) => +v.toFixed(2)).join(','))); };
for (let k = 0; k < +count; k++) {
  const a = k % 5 ? G.pos(free[dice(free.length)]) : spawn, z = G.pos(free[dice(free.length)]), t = performance.now(), way = G.path(a, z);
  slow = Math.max(slow, performance.now() - t);
  if (!way) { say('no way', a, z); continue; }
  let p = way[0];
  for (const q of way.slice(1)) {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    metres += d;
    if (d < 3 && M.links.length && !G.straight(p, q)) { p = q; continue; }       // a link: a ladder or a door
    for (let i = 1, n = Math.ceil(d / .05), h = p[2]; i <= n; i++) {
      const c = G.cell([p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n, h], .12);
      if (c < 0 || Math.abs(G.z[c] - h) > M.nav.maxStepDeltaM + .02) { say('a step into nothing', p, q); break; }
      h = G.z[c];
    }
    p = q;
  }
}
for (const s of M.sitAnchors) if (!G.path(spawn, [s.approach_x, s.approach_y, s.z])) say('nobody can reach the seat ' + s.id, [s.x, s.y, s.z]);
console.log(`${count} ways, ${Math.round(metres)} m, ${M.sitAnchors.length} seats, ${free.length} cells, slowest answer ${slow.toFixed(0)} ms, ${bad} problems`);
process.exit(bad ? 1 : 0);
