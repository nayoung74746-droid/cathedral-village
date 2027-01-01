/* 실시간 연결 (2027-01-01) — iwinv 서버(성당 마을, GitHub cathedral-village 의 libido.js)로 위치·말풍선·전체 채팅을 바로 주고받는다.
   골드·거래·기록은 모두 나루 그대로. 여기가 끊기면 예전 방식(나루)으로 저절로 돌아간다.
   (2027-01-01 20시) 모두에게 켰다. 한 사람만 끄려면 app.html?live=0 (이 탭에서만). 모두 끄려면 아래 ALL 을 false 로 바꾸고 avatar.js 의 V 를 올린다.
   쓰는 곳: room/meet.js · room/church.js (attach) · chatav.js (onChat) · app.html (chat) */
(function () {
  "use strict";
  if (window.LibidoLive) return;
  var ALL = true, URL_ = "wss://49-247-137-212.sslip.io/libido", on = ALL;
  try { var q = /[?&]live=([01])/.exec(location.search); if (q) sessionStorage.setItem("libido-live", q[1]); var s = sessionStorage.getItem("libido-live"); if (s === "1") on = true; if (s === "0") on = false; } catch (e) {}
  if (!on || typeof WebSocket !== "function") return;
  var rt = 0, hold = 0, ws = null, ready = false, stop = false, fails = 0, room = null, cur = null, last = [-1, -1], IDS = {}, chatFns = [], badge = null, me = null, presFns = [], pres = null;
  function send(o) { if (ready && ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
  function call(h, k) { if (h && h[k]) try { h[k].apply(null, [].slice.call(arguments, 2)); } catch (e) { console.warn("[live]", e); } }
  function show() {
    if (ALL || !document.body) return;
    if (!badge) { badge = document.createElement("div"); badge.style.cssText = "position:fixed;left:6px;bottom:6px;z-index:2147483000;padding:3px 8px;border-radius:10px;font:12px sans-serif;background:#0b0b0bcc;pointer-events:none"; document.body.appendChild(badge); }
    badge.textContent = ready ? "⚡ 실시간 켜짐 (시험)" : stop ? "실시간 꺼짐 — 예전 방식" : "실시간 연결 중…"; badge.style.color = ready ? "#8ff0a8" : "#ffc48a";
  }
  /* (2027-01-01) 접속 중인 멤버 — 서버가 welcome 에 목록(on)을, 그 뒤로 on/off 를 보낸다. 예전 서버면 목록이 안 와서 아무 일도 없다 */
  function pe(o) { presFns.forEach(function (f) { try { f(o); } catch (e) { console.warn("[live]", e); } }); }
  function lost() { ready = false; room = null; IDS = {}; call(cur, "reset"); show(); if (pres) { pres = null; pe({ t: "lost" }); } }
  function card(c) { return { member: String(c[1]), x: c[2], y: c[3], nick: c[4], job: c[5], avl: c[6] }; }
  function connect() {
    var b = window.__LIBIDO_BOOT; if (stop) return;
    if (!b || !b.token || !b.player) return setTimeout(connect, 500);
    var w, wait = 0; try { w = ws = new WebSocket(URL_); } catch (e) { stop = true; return show(); }
    show();
    w.onopen = function () { w.send(JSON.stringify({ t: "hello", token: b.token })); };
    w.onmessage = function (ev) {
      if (w !== ws) return; var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === "welcome") { ready = true; fails = 0; me = m.id; show(); if (Array.isArray(m.on)) { pres = {}; m.on.forEach(function (p) { pres[String(p[0])] = p; }); pe({ t: "all", list: m.on }); } }
      else if (m.t === "on") { if (pres) { pres[String(m.p[0])] = m.p; pe({ t: "on", p: m.p }); } }
      else if (m.t === "off") { if (pres) { delete pres[String(m.id)]; pe({ t: "off", id: String(m.id) }); } }
      else if (m.t === "room") { if (m.r !== room) return; IDS = {}; call(cur, "reset"); m.p.forEach(function (c) { IDS[c[0]] = String(c[1]); call(cur, "in", card(c)); }); }
      else if (m.t === "in") { IDS[m.p[0]] = String(m.p[1]); call(cur, "in", card(m.p)); }
      else if (m.t === "out") { var g = IDS[m.n]; delete IDS[m.n]; if (g) call(cur, "out", g); }
      else if (m.t === "s") { for (var i = 0; i + 2 < m.p.length; i += 3) { var id = IDS[m.p[i]]; if (id) call(cur, "pos", id, m.p[i + 1], m.p[i + 2]); } }
      else if (m.t === "b") { if (IDS[m.n]) call(cur, "bub", IDS[m.n], m.text); }
      else if (m.t === "c") chatFns.forEach(function (f) { try { f({ a: String(m.id), nick: m.nick, job: m.job, text: m.text, ts: m.ts }); } catch (e) {} });
      else if (m.t === "denied" || m.t === "dup") stop = true;   /* 로그인 만료 · 다른 창에서 접속 → 이 창은 예전 방식으로 */
      else if (m.t === "closed" || m.t === "full") wait = 60000 + Math.random() * 60000;
    };
    w.onclose = function () {
      if (w !== ws) return; lost(); if (stop) return;
      fails++; hold = wait ? Date.now() + wait : 0; clearTimeout(rt); rt = setTimeout(connect, wait || Math.min(30000, 1000 * Math.pow(2, Math.min(fails, 5))) * (0.5 + Math.random()));
    };
  }
  /* 장소마다 하나씩 붙인다. 그 장소가 화면에 살아 있는 동안 tick(방, x, y) 을 자주 부르면 된다 — 3초 넘게 안 부르면 나간 것으로 본다 */
  function attach(h) {
    h.seen = 0;
    return {
      ok: function () { return ready; },
      tick: function (r, x, y) {
        h.seen = Date.now(); if (!ready) return;
        if (cur && cur !== h && Date.now() - cur.seen < 1000) return;
        x = Math.round(x); y = Math.round(y);
        if (cur !== h || room !== r) { if (cur && cur !== h) call(cur, "reset"); cur = h; room = r; IDS = {}; last = [x, y]; return send({ t: "join", r: r, x: x, y: y }); }
        if (x !== last[0] || y !== last[1]) { last = [x, y]; send({ t: "m", x: x, y: y }); }
      },
      say: function (t) { if (cur === h && ready && !/[\u0000-\u001f]/.test(t)) send({ t: "b", text: t }); },
      leave: function () { if (cur === h) { cur = null; room = null; IDS = {}; send({ t: "leave" }); call(h, "reset"); } }
    };
  }
  setInterval(function () { if (cur && !document.hidden && Date.now() - cur.seen > 3000) { var h = cur; cur = null; room = null; IDS = {}; send({ t: "leave" }); call(h, "reset"); } }, 1000);
  /* (2027-01-01) 알트탭·다른 창을 보다 돌아오면: ① 「3초 넘게 안 불렀으니 나갔다」로 잘못 보고 모두 사라졌다 다시 나타나던 것 막기
     ② 뒤에 있는 동안 연결이 끊겼으면 브라우저가 늦춘 재접속 타이머(1분 넘게)를 기다리지 않고 바로 다시 잇기 */
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) return;
    if (cur) cur.seen = Date.now();
    if (!stop && Date.now() >= hold && (!ws || ws.readyState > 1)) {   /* 서버가 「가득 참·닫힘」으로 기다리라고 한 동안은 그대로 기다린다 */ clearTimeout(rt); fails = 0; connect(); }
  });
  window.LibidoLive = { all: ALL, ok: function () { return ready; }, attach: attach, chat: function (t) { send({ t: "c", text: String(t || "") }); }, onChat: function (f) { chatFns.push(f); }, onPresence: function (f) { presFns.push(f); if (pres) try { f({ t: "all", list: Object.keys(pres).map(function (k) { return pres[k]; }) }); } catch (e) {} } };
  connect();
})();
