// film.mjs - photos and films of a finished scene, pixel for pixel. Needs node 22 or newer and Chrome or Chromium (CHROME=/path/to/chrome), nothing else.
//
//   node _kit/tools/film.mjs live photo.png --scene 1_heron_mill --mood night --t 12            one picture
//   node _kit/tools/film.mjs live film.gif  --scene 1_heron_mill --seconds 6 --fps 12           a film (.gif or .webp, made by gif.py: PY=python3)
//   more: --box x,y,w,h  a part of the picture    --zoom 2  larger squares    --day  all lights one after the other, --seconds each
//         --walk x,y,z  somebody walks there from the arrival point; also the name of a place or a seat (--walk jetty, --walk bench_1: sits down there); --from jetty  starts somewhere else
//         --keep  leaves the single pictures in OUT_frames/
//         --crowd  somebody on every seat, at every named place and at 24 more points of the ground: for looking at a new walk map
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const [root, out, ...rest] = process.argv.slice(2), A = { t: 0, seconds: 6, fps: 12, zoom: 1, mood: 'morning' };
for (let i = 0; i < rest.length; i++) { const k = rest[i].slice(2); A[k] = rest[i + 1] === undefined || rest[i + 1].startsWith('--') ? true : rest[++i]; }
if (!out || !A.scene) { console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).join('\n')); process.exit(2); }
const base = resolve(root), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };
const server = createServer((q, r) => {
  const p = resolve(base, '.' + decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if ((p !== base && !p.startsWith(base + sep)) || !existsSync(p) || !statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPE[extname(p)] ?? 'application/octet-stream' }); r.end(readFileSync(p));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));

const found = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => p && existsSync(p));
if (!found) { console.error('no Chrome found: CHROME=/path/to/chrome'); process.exit(1); }
const home = mkdtempSync(join(tmpdir(), 'film-')), chrome = spawn(found, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${home}`, '--no-first-run', '--disable-extensions', '--mute-audio', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
let ws, code = 0;
try {
  const port = join(home, 'DevToolsActivePort');
  for (let i = 0; !existsSync(port) || readFileSync(port, 'utf8').split('\n').length < 2; i++) { if (i > 300) throw new Error('Chrome did not start'); await wait(100); }
  const [p, path] = readFileSync(port, 'utf8').split('\n');
  ws = new WebSocket(`ws://127.0.0.1:${p}${path}`);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('no answer from Chrome')); });
  let n = 0; const open = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && open.has(m.id)) { const [ok, no] = open.get(m.id); open.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); } };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { open.set(++n, [ok, no]); ws.send(JSON.stringify({ id: n, method, params, sessionId })); });
  const { targetId } = await send('Target.createTarget', { url: `http://127.0.0.1:${server.address().port}/index.html?scene=${encodeURIComponent(A.scene)}&mood=${A.mood}` });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  for (let i = 0; !(await run('window.PAGE?.ready === true')); i++) { if (i > 600) throw new Error('the scene does not open: ' + await run('document.getElementById("say").textContent')); await wait(100); }
  if (A.walk || A.crowd) {
    for (let i = 0; !(await run('!!PAGE.walker')); i++) { if (i > 100) throw new Error('no walk map'); await wait(100); }
    await run('PAGE.S.stop = true; PAGE.walk(true); ' + (A.crowd ? 'PAGE.crowd = PAGE.walker.crowd(); true' : 'true'));
    const names = await run('[...PAGE.walker.meta.sitAnchors.map((s) => s.id), ...Object.keys(PAGE.walker.meta.places)]');
    const spot = (s) => {
      if (/^-?[\d.]+,/.test(s)) return `[${s}]`;
      if (!names.includes(s)) throw new Error(`"${s}" is no place and no seat of this scene. There are: ${names.join(', ')}`);
      return `(PAGE.walker.meta.sitAnchors.find((q) => q.id === ${JSON.stringify(s)}) ?? PAGE.walker.meta.places[${JSON.stringify(s)}])`;
    };
    if (A.from) await run(`{ const w = PAGE.walker, s = ${spot(A.from)}, c = w.ground.cell(s.id ? [s.approach_x, s.approach_y, s.z] : s, .4); if (c >= 0) w.p = w.ground.pos(c); true }`);
    if (A.walk && !(await run(`PAGE.walker.go(${spot(A.walk)})`))) throw new Error('no way to ' + A.walk);
  }
  const film = /\.(gif|webp)$/.test(out), moods = A.day ? await run('PAGE.scene.meta.moods') : [A.mood], dir = out + '_frames';
  if (film) mkdirSync(dir, { recursive: true }); else mkdirSync(dirname(resolve(out)), { recursive: true });
  let k = 0;
  for (const m of moods) for (let i = 0; i < (film ? A.seconds * A.fps : 1); i++, k++) {
    if (A.walk) await run(`PAGE.walker.step(${1 / A.fps})`);
    await run(`PAGE.frame(${+A.t + k / A.fps}, ${JSON.stringify(m)})`);
    writeFileSync(film ? join(dir, String(k).padStart(4, '0') + '.png') : out, Buffer.from(await run('PAGE.png()'), 'base64'));
  }
  const py = process.env.PY ?? 'python3', gif = join(dirname(fileURLToPath(import.meta.url)), 'gif.py');
  const r = spawnSync(py, [gif, film ? dir : out, out, '--fps', String(A.fps), '--zoom', String(A.zoom), ...(A.box ? ['--box', A.box] : [])], { stdio: 'inherit' });
  if (r.status) code = r.status;
  if (film && !A.keep) rmSync(dir, { recursive: true });
} catch (e) { console.error(String(e.message ?? e)); code = 1; }
ws?.close(); chrome.kill(); server.close();
await new Promise((ok) => (chrome.exitCode === null ? chrome.once('exit', ok) : ok()));
for (let i = 0; i < 40; i++) { try { rmSync(home, { recursive: true, force: true }); break; } catch { await wait(250); } }          // Chrome's helpers go on writing for a moment
process.exit(code);
