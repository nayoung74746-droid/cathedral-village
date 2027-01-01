// 리비도(https://444.naru.pub) 실시간 통로 — wss://주소/libido
// 광장·성당 등의 위치, 말풍선, 전체 채팅을 바로 전달만 해요. 골드·가방·거래 같은 기록은 모두 나루에 있어요.
// 여기가 꺼지면 리비도는 스스로 예전 방식(나루)으로 돌아가요.
//
// 받는 것  hello{token} · join{r,x,y} · leave · m{x,y} · b{text} 말풍선 · c{text} 전체 채팅 · ping
// 보내는 것 welcome{id,users,on:[[회원,이름,직업]]} · on{p:[회원,이름,직업]} 접속 · off{id} 나감 · room{r,p:[[번호,회원,x,y,이름,직업,외형길이]]} · in{p} · out{n} · s{p:[번호,x,y,…]}
//          b{n,text} · c{id,nick,job,text,ts} · pong · closed{reason} · full · denied
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const SITE = process.env.LIBIDO_SITE || 'https://444.naru.pub';
const API = process.env.LIBIDO_API || 'https://sdk.naru.pub/api/data/v1/444/_query/game:me';
const MAX = Number(process.env.LIBIDO_MAX) || 250;
const CACHE_MS = 10 * 60e3;
const TICK = { normal: 200, save: 333, saveMore: 500 };
const ROOM = /^(church|prayer|cata|tavern|plaza|belfry|room:[^#\s]{1,64})(#2)?$/;

// 나루에 로그인 표(token)를 물어봐서 누구인지 확인해요. 표는 기록하지 않아요.
async function askNaru(token) {
  const r = await fetch(API, { method: 'POST', body: JSON.stringify({ args: { token } }), signal: AbortSignal.timeout(10000) });
  if (r.status === 401 || r.status === 403) return null;
  if (!r.ok) throw new Error('naru ' + r.status);
  const me = (await r.json()).result;
  if (!me || !me.member) return null;
  return { id: String(me.member), nick: String(me.nick || '이름없는 자'), job: String(me.job || ''), avl: me.avatar ? [...String(me.avatar)].length : 0 };
}

function createLibido({ level, closedReason, count, verify = askNaru }) {
  const wss = new WebSocketServer({
    noServer: true, maxPayload: 2048,
    perMessageDeflate: { threshold: 128, serverNoContextTakeover: true, clientNoContextTakeover: true, zlibDeflateOptions: { level: 3 } },
  });
  const users = new Set(), rooms = new Map(), cache = new Map();
  let next = 1;

  const raw = (u, s) => { if (u.ws.readyState === 1 && u.ws.bufferedAmount < 262144) { u.ws.send(s); count(Buffer.byteLength(s)); } };
  const send = (u, o) => raw(u, JSON.stringify(o));
  const all = (set, o, except) => { const s = JSON.stringify(o); for (const u of set) if (u !== except) raw(u, s); };
  // (2027-01-01) 접속 중인 멤버 목록을 바로 알려요 — 한 사람이 창 여러 개여도 한 번만
  const online = (id) => { for (const o of users) if (o.me.id === id) return true; return false; };
  const tag = (u) => [u.me.id, u.me.nick, u.me.job];
  const roster = () => { const m = new Map(); for (const o of users) m.set(o.me.id, tag(o)); return [...m.values()]; };
  const card = (u) => [u.n, u.me.id, u.x, u.y, u.me.nick, u.me.job, u.me.avl];
  const pos = (v) => { v = Math.round(Number(v)); return v >= 0 && v <= 1000 ? v : 0; };
  const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, n);

  async function who(token) {
    const key = crypto.createHash('sha256').update(token).digest('hex'), c = cache.get(key);
    if (c && Date.now() - c.at < CACHE_MS) return c.me;
    const me = await verify(token);
    if (me) cache.set(key, { me, at: Date.now() });
    return me;
  }
  function leave(u) {
    const set = rooms.get(u.room); if (!set) return;
    set.delete(u); if (!set.size) rooms.delete(u.room);
    u.room = null; all(set, { t: 'out', n: u.n });
  }
  function join(u, r, x, y) {
    leave(u);
    Object.assign(u, { room: r, x: pos(x), y: pos(y), dirty: false });
    const set = rooms.get(r) || new Set(); rooms.set(r, set);
    send(u, { t: 'room', r, p: [...set].map(card) });
    set.add(u); all(set, { t: 'in', p: card(u) }, u);
  }

  wss.on('connection', (ws) => {
    let u = null, busy = false, tokens = 30, last = Date.now();
    const late = setTimeout(() => { if (!u) ws.close(4000); }, 15000);
    ws.isAlive = true; ws.on('pong', () => { ws.isAlive = true; }); ws.on('error', () => {});
    ws.on('message', async (buf) => {
      // 너무 많이 보내는 사람은 넘치는 만큼 무시 (초당 15개)
      const now = Date.now(); tokens = Math.min(30, tokens + (now - last) * 0.015); last = now;
      if (tokens < 1) return; tokens--;
      let m; try { m = JSON.parse(buf); } catch { return; }
      if (!m || typeof m !== 'object') return;
      if (!u) {
        if (m.t !== 'hello' || busy || typeof m.token !== 'string' || m.token.length < 40 || m.token.length > 128) return;
        const bye = (o, code) => { ws.send(JSON.stringify(o)); ws.close(code); };
        const why = closedReason(); if (why) return bye({ t: 'closed', reason: why }, 4003);
        if (users.size >= MAX) return bye({ t: 'full' }, 4003);
        busy = true;
        let me = null;
        try { me = await who(m.token); } catch { busy = false; return bye({ t: 'retry' }, 4002); }
        if (ws.readyState !== 1) return;
        if (!me) return bye({ t: 'denied' }, 4001);
        const was = online(me.id);
        // 같은 사람이 다른 창에서 또 들어오면 예전 창의 연결을 닫아요 (한 사람은 한 곳에만)
        for (const o of users) if (o.me.id === me.id) { leave(o); users.delete(o); send(o, { t: 'dup' }); o.ws.close(4004); }
        clearTimeout(late);
        u = { ws, me, n: next++, room: null, x: 0, y: 0, dirty: false, said: 0, chat: 0 };
        users.add(u); send(u, { t: 'welcome', id: me.id, users: users.size, on: roster() });
        if (!was) all(users, { t: 'on', p: tag(u) }, u);
        return;
      }
      if (!users.has(u)) return;
      if (m.t === 'join') { const r = String(m.r || ''); if (ROOM.test(r)) join(u, r, m.x, m.y); }
      else if (m.t === 'leave') leave(u);
      else if (m.t === 'm') { if (!u.room) return; const x = pos(m.x), y = pos(m.y); if (x !== u.x || y !== u.y) { u.x = x; u.y = y; u.dirty = true; } }
      else if (m.t === 'b') {
        const s = text(m.text, 60); if (!s || !u.room || now - u.said < 500) return; u.said = now;
        all(rooms.get(u.room), { t: 'b', n: u.n, text: s }, u);
      } else if (m.t === 'c') {
        const s = text(m.text, 300); if (!s || now - u.chat < 700) return; u.chat = now;
        all(users, { t: 'c', id: u.me.id, nick: u.me.nick, job: u.me.job, text: s, ts: now });
      } else if (m.t === 'ping') send(u, { t: 'pong', c: m.c });
    });
    ws.on('close', () => { clearTimeout(late); if (u) { leave(u); if (users.delete(u) && !online(u.me.id)) all(users, { t: 'off', id: u.me.id }); } });
  });

  (function loop() {
    const lv = level();
    if (lv !== 'closed') for (const set of rooms.values()) {
      const p = []; for (const u of set) if (u.dirty) { u.dirty = false; p.push(u.n, u.x, u.y); }
      if (p.length) all(set, { t: 's', p });
    }
    setTimeout(loop, TICK[lv] || 1000).unref();
  })();
  setInterval(() => {
    const why = closedReason();
    for (const ws of wss.clients) { if (!ws.isAlive) { ws.terminate(); continue; } ws.isAlive = false; ws.ping(); }
    if (why) for (const u of users) { send(u, { t: 'closed', reason: why }); u.ws.close(4003); }
    for (const [k, c] of cache) if (Date.now() - c.at > CACHE_MS) cache.delete(k);
  }, 30000).unref();

  return {
    upgrade(req, socket, head) {
      if (req.headers.origin !== SITE) { socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return socket.destroy(); }
      wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
    },
    stats: () => ({ users: users.size, rooms: rooms.size }),
  };
}
module.exports = { createLibido };
