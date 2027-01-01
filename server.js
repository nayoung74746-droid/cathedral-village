// 실시간 도트 맵 서버: 페이지 파일과 WebSocket을 함께 제공
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');
const W = require('./public/world.js');
const { createMeter } = require('./traffic.js');
const { createLibido } = require('./libido.js');

const PORT = Number(process.env.PORT) || 8080;
const MAX_PLAYERS = Number(process.env.MAX_PLAYERS) || 200;
// 트래픽 한도: iwinv 기본 제공량(하루 20GB, 한 달 600GB)보다 조금 낮게 잡아 추가 요금이 안 나오게 함
const DAY_GB = Number(process.env.DAY_GB) || 19;
const MONTH_GB = Number(process.env.MONTH_GB) || 560;
// 위치를 내보내는 간격(ms). 한도에 가까워지면 늦춰서 트래픽을 아낌
const TICK_BY_LEVEL = { normal: 200, save: 333, saveMore: 500 };
const PUBLIC = path.join(__dirname, 'public');
// 배포된 커밋을 /version으로 알려 줌 (배포 확인용)
let VERSION = 'dev';
try { VERSION = fs.readFileSync(path.join(__dirname, 'VERSION'), 'utf8').trim(); } catch {}
const STARTED = new Date().toISOString();
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png' };

let bytesOut = 0, msgsIn = 0, bytesOutTotal = 0;
const meter = createMeter({
  dayGB: DAY_GB, monthGB: MONTH_GB,
  stateFile: path.join(process.env.STATE_DIRECTORY || __dirname, 'traffic.json'),
  appBytes: () => bytesOutTotal,
});
function level() {
  const r = meter.ratio();
  return r >= 1 ? 'closed' : r >= 0.9 ? 'saveMore' : r >= 0.7 ? 'save' : 'normal';
}
let lastCpu = process.cpuUsage(), lastTime = Date.now();

function stats() {
  const now = Date.now(), cpu = process.cpuUsage(lastCpu);
  const secs = (now - lastTime) / 1000;
  const s = {
    players: players.size,
    libido: libido.stats(),
    rooms: Object.fromEntries(Object.keys(W.MAPS).map((r) => [r, roomCount(r)])),
    cpuPercent: +(((cpu.user + cpu.system) / 1e6 / secs) * 100).toFixed(1),
    memoryMB: +(process.memoryUsage().rss / 1048576).toFixed(1),
    kbOutPerSec: +(bytesOut / 1024 / secs).toFixed(1),
    msgsInPerSec: +(msgsIn / secs).toFixed(0),
    level: level(),
    traffic: meter.report(),
  };
  lastCpu = process.cpuUsage(); lastTime = now; bytesOut = 0; msgsIn = 0;
  return s;
}

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/stats') {
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify(stats()));
  }
  if (url === '/version') {
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ version: VERSION, started: STARTED, players: players.size, libido: libido.stats().users }));
  }
  const file = path.join(PUBLIC, path.normalize(url === '/' ? '/index.html' : url));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

const wss = new WebSocketServer({
  noServer: true, maxPayload: 2048,
  // 위치 데이터를 압축해서 보냄 (트래픽 절약)
  perMessageDeflate: { threshold: 128, serverNoContextTakeover: true, clientNoContextTakeover: true, zlibDeflateOptions: { level: 3 } },
});
// 리비도 실시간 통로(/libido)와 성당 마을(그 밖의 주소)을 나눠요
const libido = createLibido({ level, closedReason: () => meter.closedReason(), count: (n) => { bytesOut += n; bytesOutTotal += n; } });
server.on('upgrade', (req, socket, head) => {
  if ((req.url || '').split('?')[0] === '/libido') return libido.upgrade(req, socket, head);
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
});
const players = new Map(); // id -> player
let nextId = 1;

function roomCount(room) { let n = 0; for (const p of players.values()) if (p.room === room) n++; return n; }
function send(p, obj) { sendRaw(p, JSON.stringify(obj)); }
function sendRaw(p, str) {
  if (p.ws.readyState !== 1) return;
  p.ws.send(str);
  const n = Buffer.byteLength(str);
  bytesOut += n; bytesOutTotal += n;
}
function toRoom(room, obj, except) {
  const str = JSON.stringify(obj);
  for (const p of players.values()) if (p.room === room && p !== except) sendRaw(p, str);
}
function info(p) { return { id: p.id, name: p.name, look: p.look, x: Math.round(p.x), y: Math.round(p.y), d: p.dir }; }

function enterRoom(p, room, tx, ty) {
  if (p.room) toRoom(p.room, { t: 'leave', id: p.id }, p);
  // 같은 자리에 몰리지 않게 조금 흩뜨림
  let x = tx * W.TILE, y = ty * W.TILE;
  for (let i = 0; i < 20; i++) {
    const nx = x + (Math.random() - 0.5) * 20, ny = y + (Math.random() - 0.5) * 10;
    if (W.canStand(room, nx, ny) && !W.doorAt(room, nx, ny)) { x = nx; y = ny; break; }
  }
  Object.assign(p, { room, x, y, moving: 0, lastMove: Date.now(), dirty: false });
  const list = [];
  for (const o of players.values()) if (o.room === room) list.push(info(o));
  send(p, { t: 'room', room, x: Math.round(x), y: Math.round(y), players: list });
  toRoom(room, { t: 'join', p: info(p) }, p);
}

function int(v, max) { v = Math.floor(Number(v)); return v >= 0 && v <= max ? v : 0; }

wss.on('connection', (ws) => {
  let p = null;
  ws.on('message', (raw) => {
    msgsIn++;
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!p) {
      if (m.t !== 'hello') return;
      const closed = meter.closedReason();
      if (closed) { ws.send(JSON.stringify({ t: 'closed', reason: closed })); return ws.close(); }
      if (players.size >= MAX_PLAYERS) { ws.send(JSON.stringify({ t: 'full' })); return ws.close(); }
      const name = String(m.name || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 12) || '순례자';
      const look = { hair: int(m.look?.hair, 5), shirt: int(m.look?.shirt, 7), skin: int(m.look?.skin, 2) };
      p = { ws, id: nextId++, name, look, room: null, dir: 0, lastChat: 0 };
      players.set(p.id, p);
      send(p, { t: 'welcome', id: p.id });
      const s = W.MAPS.plaza.spawn;
      return enterRoom(p, 'plaza', s[0], s[1]);
    }
    if (m.t === 'm') {
      const x = Number(m.x), y = Number(m.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      const now = Date.now();
      const dt = Math.max(now - p.lastMove, 50);
      const maxDist = (W.SPEED * dt) / 1000 * 1.5 + 6;
      if (Math.hypot(x - p.x, y - p.y) > maxDist || !W.canStand(p.room, x, y)) {
        return send(p, { t: 'fix', x: Math.round(p.x), y: Math.round(p.y) });
      }
      p.x = x; p.y = y; p.dir = int(m.d, 3); p.moving = m.mv ? 1 : 0;
      p.lastMove = now; p.dirty = true;
      const door = W.doorAt(p.room, x, y);
      if (door) enterRoom(p, door.to, door.spawn[0], door.spawn[1]);
    } else if (m.t === 'c') {
      const now = Date.now();
      const text = String(m.text || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 60);
      if (!text || now - p.lastChat < 700) return;
      p.lastChat = now;
      toRoom(p.room, { t: 'c', id: p.id, text });
    } else if (m.t === 'ping') {
      send(p, { t: 'pong', c: m.c });
    }
  });
  ws.on('close', () => {
    if (!p) return;
    players.delete(p.id);
    toRoom(p.room, { t: 'leave', id: p.id });
  });
});

// 방마다 움직인 사람만 모아서 한 번에 보냄
// 형식: [id, x, y, 방향+걷는중*4, id, x, y, ...] (짧게 보내려고 한 줄로 붙임)
function broadcastPositions() {
  const byRoom = {};
  for (const p of players.values()) {
    if (!p.dirty) continue;
    p.dirty = false;
    (byRoom[p.room] ||= []).push(p.id, Math.round(p.x), Math.round(p.y), p.dir + p.moving * 4);
  }
  for (const room in byRoom) {
    const str = JSON.stringify({ t: 's', p: byRoom[room] });
    for (const p of players.values()) if (p.room === room) sendRaw(p, str);
  }
}
(function loop() {
  const lv = level();
  if (lv !== 'closed') broadcastPositions();
  setTimeout(loop, TICK_BY_LEVEL[lv] || 1000);
})();

// 한도를 다 쓰면 모두에게 알리고 연결을 닫음
setInterval(() => {
  const reason = meter.closedReason();
  if (!reason || !players.size) return;
  console.log('트래픽 한도 도달:', JSON.stringify(meter.report()));
  for (const p of players.values()) { send(p, { t: 'closed', reason }); p.ws.close(); }
}, 10000);

if (process.env.LOG_STATS) setInterval(() => console.log(JSON.stringify(stats())), 5000);

const HOST = process.env.HOST || '0.0.0.0';
server.listen(PORT, HOST, () => console.log(`서버 실행 중: http://${HOST}:${PORT}`));
