// main.js - the page around the scene. Address: ?scene=1_heron_mill&mood=night&zoom=2&x=320&y=180&auto=1&walk=1
// walk=all puts somebody on every seat, at every named place and at 24 more points: for looking at a new walk map.
// Drag to look around, wheel or button to zoom, 1 2 3 for the light, w to walk (click or arrow keys, click a bench to sit down).
// For tests and films: PAGE.frame(T) paints the picture of second T and stops the clock; PAGE.canvas holds the scene 1:1.
import { Scene, LAMPS } from './scene.js';
import { Walker } from './walk.js';

const $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search), view = $('view'), out = view.getContext('2d');
const S = { mood: Q.get('mood') ?? 'morning', from: null, since: 0, zoom: +(Q.get('zoom') ?? 0), x: +(Q.get('x') ?? NaN), y: +(Q.get('y') ?? NaN), auto: Q.get('auto') === '1', walk: false, stop: false };
const FADE = 3.2, STAY = 14, keys = new Set();
let scene = null, walker = null, crowd = null, canvas = null, g = null, second = null, clock = 0, last = 0, T = 0;

const names = await fetch('scenes.json').then((r) => r.json()).catch(() => ({}));
for (const [id, name] of Object.entries(names)) $('scene').add(new Option(name, id));

async function open(id) {
  $('say').textContent = 'loading';
  scene = null; walker = null; crowd = null; S.walk = false;
  const s = await Scene.load(id + '/');
  if (!s.meta.moods.includes(S.mood)) S.mood = s.meta.moods[0];
  await s.light(S.mood);
  canvas = new OffscreenCanvas(s.w, s.h); g = canvas.getContext('2d'); second = new OffscreenCanvas(s.w, s.h).getContext('2d');
  if (!(S.x >= 0)) [S.x, S.y] = s.meta.focus;
  scene = s; $('scene').value = id; document.title = s.meta.name; $('say').textContent = s.meta.name;
  $('lights').replaceChildren(...s.meta.moods.map((m) => { const b = document.createElement('button'); b.textContent = m; b.dataset.mood = m; b.onclick = () => { S.auto = false; light(m); }; return b; }));
  show();
  Walker.load(id + '/walk/', { walk: 'figure_walk.png', sit: 'figure_sit.png' }).then((w) => { walker = w; $('walk').hidden = false; if (Q.get('walk') === 'all') crowd = w.crowd(); if (Q.has('walk')) walk(true); }).catch(() => { $('walk').hidden = true; });
  for (const m of s.meta.moods) s.light(m);                                      // the other lights in the background
}

async function light(m) {
  if (m === S.mood || S.from) return;
  await scene.light(m);
  S.from = S.mood; S.mood = m; S.since = T; show();
}

function walk(on) { S.walk = on && !!walker; view.classList.toggle('walk', S.walk); show(); }

function show() {
  for (const b of $('lights').children) b.setAttribute('aria-pressed', b.dataset.mood === S.mood);
  $('auto').setAttribute('aria-pressed', S.auto); $('walk').setAttribute('aria-pressed', S.walk);
}

// the scene at second T, 1:1 on its own canvas
function paint() {
  const u = S.from ? Math.min(1, (T - S.since) / FADE) : 1, who = S.walk ? (m) => (crowd ?? [walker]).map((w) => [w.near, (q) => w.paint(q, m)]) : () => [];
  const lamps = (LAMPS[S.from ?? S.mood] ?? 0) * (1 - u) + (LAMPS[S.mood] ?? 0) * u;
  scene.draw(g, T, S.from ?? S.mood, { lamps, between: who(S.from ?? S.mood) });
  if (S.from) {
    scene.draw(second, T, S.mood, { lamps, between: who(S.mood) });
    g.globalAlpha = Math.round(u * 24) / 24; g.drawImage(second.canvas, 0, 0); g.globalAlpha = 1;
    if (u >= 1) S.from = null;
  }
}

function zoom() { return S.zoom || Math.max(1, Math.ceil(Math.max(view.width / scene.w, view.height / scene.h) - .2)); }

function put() {
  const z = zoom(), w = view.width / z, h = view.height / z, fit = (c, n, s) => (n >= s ? (s - n) / 2 : Math.min(s - n, Math.max(0, c - n / 2)));
  const x = Math.round(fit(S.x, w, scene.w)), y = Math.round(fit(S.y, h, scene.h));
  out.imageSmoothingEnabled = false; out.fillStyle = '#171222'; out.fillRect(0, 0, view.width, view.height);
  out.drawImage(canvas, -x * z, -y * z, scene.w * z, scene.h * z);
  view.at = (u, v) => [u * view.width / view.clientWidth / z + x, v * view.height / view.clientHeight / z + y];
}

function tick(now) {
  const dt = Math.min(.1, (now - last) / 1000);
  last = now;
  if (scene && !S.stop && (clock += dt) >= 1 / 30) {                              // 30 pictures a second are enough for pixels
    T += clock;
    if (walker && S.walk && !crowd) {
      walker.step(clock, [keys.has('ArrowRight') - keys.has('ArrowLeft'), keys.has('ArrowUp') - keys.has('ArrowDown')]);
      const [u, v] = walker.px(walker.p); S.x += (u - S.x) * .08; S.y += (v - 20 - S.y) * .08;
    }
    clock = 0;
    if (S.auto && !S.from && T - S.since > STAY) { const m = scene.meta.moods; light(m[(m.indexOf(S.mood) + 1) % m.length]); }
    paint(); put();
  }
  requestAnimationFrame(tick);
}

const size = () => { const d = window.devicePixelRatio || 1; view.width = Math.round(innerWidth * d); view.height = Math.round(innerHeight * d); if (scene && S.stop) put(); };
addEventListener('resize', size); size();
$('scene').onchange = (e) => { S.x = NaN; open(e.target.value); };
$('auto').onclick = () => { S.auto = !S.auto; S.since = T - STAY; show(); };
$('walk').onclick = () => { walk(!S.walk); view.focus(); };
$('zoom').onclick = () => { S.zoom = zoom() % 4 + 1; };
view.addEventListener('wheel', (e) => { e.preventDefault(); S.zoom = Math.min(6, Math.max(1, zoom() - Math.sign(e.deltaY))); }, { passive: false });
let drag = null;
view.addEventListener('pointerdown', (e) => { view.setPointerCapture(e.pointerId); drag = { u: e.clientX, v: e.clientY, x: S.x, y: S.y, far: 0 }; });
view.addEventListener('pointermove', (e) => { if (!drag || !scene) return; const k = view.width / view.clientWidth / zoom(), a = e.clientX - drag.u, b = e.clientY - drag.v; drag.far = Math.max(drag.far, Math.hypot(a, b)); if (!S.walk) { S.x = drag.x - a * k; S.y = drag.y - b * k; } });
view.addEventListener('pointerup', (e) => { if (drag && drag.far < 5 && S.walk) { const p = view.at(e.clientX, e.clientY), to = walker.seatAt(...p) ?? walker.under(...p); if (to) walker.go(to); } drag = null; });
addEventListener('keydown', (e) => { if (e.key.startsWith('Arrow')) { keys.add(e.key); e.preventDefault(); } const m = scene?.meta.moods['123456'.indexOf(e.key)]; if (m) { S.auto = false; light(m); } if (e.key === 'w') $('walk').click(); });
addEventListener('keyup', (e) => keys.delete(e.key));

window.PAGE = {
  S, light, walk, open,
  get scene() { return scene; }, get walker() { return walker; }, get crowd() { return crowd; }, set crowd(c) { crowd = c; }, get canvas() { return canvas; },
  // picture of second t in one light, without fading; with the walker where he stands. Returns when it is painted
  async frame(t, mood = S.mood) { S.stop = true; S.from = null; await scene.light(mood); S.mood = mood; T = t; paint(); put(); return true; },
  async png() { const b = await canvas.convertToBlob({ type: 'image/png' }), a = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); },
};
await open(Q.get('scene') ?? Object.keys(names)[0]);
window.PAGE.ready = true;
requestAnimationFrame((t) => { last = t; tick(t); });
