// 부하 시험: 가짜 접속자 N명이 광장을 돌아다니며 가끔 말함
// 사용법: node bots.js [인원=100] [시간초=30] [주소=ws://localhost:8080]
const WebSocket = require('ws');
const W = require('./public/world.js');

const N = Number(process.argv[2]) || 100;
const SECONDS = Number(process.argv[3]) || 30;
const URL = process.argv[4] || 'ws://localhost:8080';
const LINES = ['안녕하세요', '평화를 빕니다', '날씨 좋네요', '성당 가실 분?', '반가워요', '아멘'];

const rtts = [];
let bytesIn = 0, connected = 0, wireIn = 0;

function bot(i) {
  const ws = new WebSocket(URL);
  const b = { x: 0, y: 0, room: null, tx: 0, ty: 0, dir: 0, pause: 0 };
  ws.on('open', () => {
    connected++;
    ws.send(JSON.stringify({ t: 'hello', name: `봇${i + 1}`, look: { hair: i % 6, shirt: i % 8, skin: i % 3 } }));
  });
  ws.on('message', (raw) => {
    bytesIn += raw.length;
    const m = JSON.parse(raw);
    if (m.t === 'room') { Object.assign(b, { room: m.room, x: m.x, y: m.y }); pick(); }
    else if (m.t === 'fix') { b.x = m.x; b.y = m.y; pick(); }
    else if (m.t === 'pong') rtts.push(Date.now() - m.c);
  });
  function pick() {
    for (let k = 0; k < 30; k++) {
      const x = 8 + Math.random() * 304, y = 40 + Math.random() * 180;
      if (W.canStand(b.room, x, y) && !W.doorAt(b.room, x, y)) { b.tx = x; b.ty = y; return; }
    }
  }
  const timer = setInterval(() => {
    if (!b.room || ws.readyState !== 1) return;
    if (b.pause > 0) { b.pause--; return; }
    const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy);
    const step = W.SPEED * 0.1;
    if (d < step) { pick(); b.pause = Math.floor(Math.random() * 15); ws.send(JSON.stringify({ t: 'm', x: b.x, y: b.y, d: b.dir, mv: 0 })); return; }
    const nx = b.x + (dx / d) * step, ny = b.y + (dy / d) * step;
    if (!W.canStand(b.room, nx, ny) || W.doorAt(b.room, nx, ny)) { pick(); return; }
    b.x = nx; b.y = ny;
    b.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 0);
    ws.send(JSON.stringify({ t: 'm', x: +b.x.toFixed(1), y: +b.y.toFixed(1), d: b.dir, mv: 1 }));
    if (Math.random() < 0.004) ws.send(JSON.stringify({ t: 'c', text: LINES[Math.floor(Math.random() * LINES.length)] }));
  }, 100);
  const pinger = setInterval(() => ws.readyState === 1 && ws.send(JSON.stringify({ t: 'ping', c: Date.now() })), 2000);
  return () => { clearInterval(timer); clearInterval(pinger); if (ws._socket) wireIn += ws._socket.bytesRead; ws.close(); };
}

const stops = [];
for (let i = 0; i < N; i++) setTimeout(() => stops.push(bot(i)), i * 20);

setTimeout(() => {
  stops.forEach((s) => s());
  rtts.sort((a, b) => a - b);
  const q = (p) => rtts[Math.min(rtts.length - 1, Math.floor(rtts.length * p))];
  console.log(JSON.stringify({
    bots: N, connected, seconds: SECONDS,
    rttMs: { p50: q(0.5), p95: q(0.95), max: rtts[rtts.length - 1] },
    kbInPerBotPerSec: +(bytesIn / 1024 / N / SECONDS).toFixed(1),
    wireKbPerBotPerSec: +(wireIn / 1024 / N / SECONDS).toFixed(1),
    serverOutMBps: +(wireIn / 1048576 / SECONDS).toFixed(2),
  }));
  setTimeout(() => process.exit(0), 300);
}, SECONDS * 1000);
