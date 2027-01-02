/* 만나는 곳 공용 — 성당과 같은 실시간 만남·채팅을 다른 곳에도 붙인다 (카타콤 홀, 마이룸).
   서버는 성당과 같은 church:list / church:pos / church:say / church:leave 를 쓰고, place 로 장소를 나눈다.
     place: "cata" = 카타콤 홀, "room:<방 주인 번호>" = 그 사람의 마이룸 (주인과 놀러 온 사람이 함께 보인다)
   - 아래 채팅 칸에 쓰면 내 도트 머리 위에 말풍선 (5초 뒤 스르르 사라짐), ㅋㅋ ㅠㅠ ♥ 같은 감정 표현은 도트 표정이 바뀐다
   - 다른 사람 도트를 누르면: 이름 · 거래 · 선물 · 1:1 대화 · 흡혈(뱀파이어→성직자) · 기도(성직자→성직자) · 정화(성직자→뱀파이어)
   쓰는 법: var M = LibidoMeet.attach({ cv, ov, g, W, H, place, pos: function () { return [x, y]; }, say: function (html, ms) {}, form, active })
     M.list() → 그릴 사람들 [{ y, f }] (그림 순서 정렬용) · M.face() → 내 감정 표정 번호(없으면 null) · M.busy() → 창이 떠 있으면 true · M.close()
   성당(room/church.js)은 예전처럼 따로 돌아간다 (place 없이 = "church"). */
(function () {
  "use strict";
  /* (2026-12-15) 머리 위 닉네임을 더 잘 보이게 (성당·카타콤·광장·주점가·마이룸 공통) */
  (function () { if (document.getElementById("meet-name-css")) return; var s = document.createElement("style"); s.id = "meet-name-css";
    s.textContent = ".ch-name{font-size:11px!important;line-height:1.15!important;padding:0 3px 1px;-webkit-font-smoothing:none;background:rgba(12,5,9,.66);border-radius:3px;z-index:4}.ch-name.ft{transform:translate(-50%,0)!important}.ch-name.me{box-shadow:0 0 0 1px rgba(255,226,160,.45)}" +
    ".ch-chn{position:absolute;top:4px;left:4px;z-index:6;display:flex;gap:3px;align-items:center;pointer-events:auto;font:11px/1.2 sans-serif}.ch-chn button{font:inherit;color:#efe3d6;background:rgba(20,10,16,.82);border:1px solid #6a4a52;border-radius:3px;padding:3px 8px;cursor:pointer}.ch-chn button:hover{border-color:#d6b36a}.ch-chn button.on{border-color:#d6b36a;color:#ffe2a0;background:rgba(58,18,32,.92)}.ch-chn span{color:#d9cbb8;background:rgba(12,5,9,.66);border-radius:3px;padding:3px 6px}";
    document.head.appendChild(s); })();
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var EMO = [
    [/ㅋ{2,}|하하|크크|낄낄|ㅋㅎ|lol/i, 3, "😆"], [/ㅎ{2,}|\^\^|히히|헤헤/, 2, "😊"], [/ㅠ|ㅜ|흑흑|엉엉|슬퍼/, 4, "😢"],
    [/💢|ㅡㅡ|화나|빡|짜증/, 6, "💢"], [/♥|❤|♡|<3|사랑|좋아/, 12, "♥"], [/\?\?|헐|뭐지|어리둥절/, 13, "?"],
    [/!!|헉|깜짝|으악/, 8, "!"], [/zz|졸려|하암|피곤/i, 10, "z"], [/부끄|\/\/|수줍/, 15, "*"], [/;;|무서|덜덜/, 9, "💧"], [/찡긋|윙크|;\)/, 11, "~"], [/후훗|훗|흥/, 14, "♪"]
  ];
  function emotion(t) { for (var i = 0; i < EMO.length; i++) if (EMO[i][0].test(t)) return EMO[i]; return null; }
  var FCACHE = {};
  function frames(raw, face) {
    var A = window.LibidoAvatar; if (!A) return null;
    var key = (face == null ? "-" : face) + "|" + (typeof raw === "string" ? raw : JSON.stringify(raw || {}));
    if (FCACHE[key] !== undefined) return FCACHE[key];
    var out = null;
    try {
      var c = A.clean(raw);
      if (false && c.mode === "png" && c.png) { var im = new Image(); im.src = c.png; out = { png: im }; }   /* (2026-12-31) 운영자 요청: PNG 프로필이어도 지도에서는 도트로 걷는다 */
      else { var v = face == null ? raw : { v: 2, mode: "pixel", pixel: Object.assign({}, c.pixel, { face: face }), png: "" }; out = { f: A.frames(v) }; }
    } catch (e) { out = null; }
    if (Object.keys(FCACHE).length > 300) FCACHE = {};
    return FCACHE[key] = out;
  }
  var SHOWN_OFFERS = {}, AVRAW = {};
  /* (2026-12-22) 채널 단추 — 장소 화면 위 왼쪽에 [채널 1][채널 2] + 이 채널에 보이는 인원. 누르면 서버에 그 채널로 옮겨 달라고 한다 (한 채널은 최대 60명, 가득 찼으면 거절).
     대신 자동 배정으로 예비 채널에 들어온 경우도 이 단추가 알려 준다. 쓰는 법: var C = LibidoMeet.chanBar({ ov, place, pos: function () { return [x, y]; }, say: function (html, ms) {}, onSwitch: function (n) {} })
     → C.onList(L) 를 church:list 결과마다 불러 주고, C.el 은 단추 상자 */
  function chanBar(o) {
    var b = window.__LIBIDO_BOOT || {}, cur = 1, busy = false;
    var el = document.createElement("div"); el.className = "ch-chn"; el.setAttribute("role", "group"); el.setAttribute("aria-label", "채널 고르기");
    el.innerHTML = "<button type='button' data-c='1'>채널 1</button><button type='button' data-c='2'>채널 2</button><span></span>";
    o.ov.appendChild(el);
    function paint(n) { cur = n; [].forEach.call(el.querySelectorAll("button"), function (bt) { var on = +bt.getAttribute("data-c") === n; bt.classList.toggle("on", on); bt.setAttribute("aria-pressed", on ? "true" : "false"); }); }
    paint(1);
    el.addEventListener("click", function (e) {
      var bt = e.target.closest && e.target.closest("button"); if (!bt || busy || !b.naru) return;
      var n = +bt.getAttribute("data-c"); if (n === cur) return;
      busy = true; var p = o.pos();
      b.naru.mutate("church:pos", { token: b.token, x: Math.round(p[0]), y: Math.round(p[1]), place: o.place, ch: n }).then(function (r) {
        paint(r && r.ch ? r.ch : n); if (o.onSwitch) o.onSwitch(cur);
        o.say("📍 <b>채널 " + cur + "</b>로 옮겼어요. 같은 채널에 있는 사람끼리 만나요.", 6000);
      }).catch(function (x) { o.say("⚠ " + esc(x && x.message || "채널을 옮기지 못했어요")); }).then(function () { busy = false; });
    });
    return {
      el: el,
      onList: function (L) {
        if (!L) return;
        if (L.ch && L.ch !== cur) { paint(L.ch); if (L.ch > 1) o.say("📍 사람이 많아서 <b>예비 채널(채널 2)</b>에 들어왔어요. 위의 채널 단추로 채널 1에 가 볼 수 있어요.", 9000); }
        var s = el.querySelector("span"); if (s) s.textContent = (L.rows || []).length + "명";
      }
    };
  }

  function attach(o) {
    var b = window.__LIBIDO_BOOT || {}, cv = o.cv, ov = o.ov, g = o.g, W = o.W, H = o.H, place = o.place;
    var say = o.say || function () {}, form = o.form, input = form ? form.querySelector("input") : null;
    var active0 = o.active || function () { return cv.isConnected && cv.offsetParent !== null; };
    /* (2026-12-14) 남의 방 구경 창(.lr-ov)이 떠 있으면 뒤에 깔린 장소(주점가·광장·카타콤 홀)는 잠깐 쉰다 — 한 사람은 한 곳에만 있어서, 둘이 번갈아 자리를 알리면 방 주인 화면에서 깜빡이며 사라졌다 */
    var active = function () { if (!cv.closest(".lr-ov") && document.querySelector(".lr-ov .lroom canvas")) return false; return active0(); };
    var OTH = {}, MYID = b.player && b.player.member, OFFSET = 0, live = null, pollT = null, AVQ = {}, ME = {}, myEmo = null, myEmoUntil = 0, on = false, gone = false;
    function srvNow() { return Date.now() + OFFSET; }
    /* ---------- (2027-01-01) 실시간 (game/live.js) — 켜져 있으면 위치·말풍선을 바로 주고받는다. 꺼지면 아래 나루 방식 그대로 ---------- */
    var CHN = 0, GONE = {}, LV = window.LibidoLive ? window.LibidoLive.attach({
      "in": function (r) {
        var id = r.member; if (id === String(MYID)) return; delete GONE[id];
        var p = OTH[id]; if (!p) { p = OTH[id] = { id: id, x: r.x, y: r.y, fi: 0, ft: 0 }; if (o.onJoin) try { o.onJoin(r); } catch (e) {} }
        p.lv = 1; p.miss = 0; p.tx = r.x; p.ty = r.y; p.nick = r.nick; p.job = r.job;
        if (p.avl === undefined) { p.avl = r.avl; AVQ[id] = 1; fetchAv(); }
      },
      out: function (id) { if (OTH[id]) { GONE[id] = Date.now(); drop(id); } },
      pos: function (id, x, y) { var p = OTH[id]; if (p) { p.lv = 1; p.tx = x; p.ty = y; } },
      bub: function (id, t) { var p = OTH[id]; if (!p || sameBub(p, t, 1)) return; bubble(p, t, 5000); if (SL) SL.soon(1500); p.emo = emotion(t); p.emoUntil = Date.now() + 5000; },
      reset: function () { Object.keys(OTH).forEach(function (id) { OTH[id].lv = 0; OTH[id].miss = 0; }); }
    }) : null;
    /* 같은 말이 실시간(1)과 나루(0)로 두 번 오면 한 번만 — 다른 쪽에서 온 짝이 있으면 건너뛴다 */
    function sameBub(p, t, src) {
      var q = p.bq || (p.bq = []), now = Date.now(), i; p.bq = q = q.filter(function (x) { return now - x.at < 8000; });
      for (i = 0; i < q.length; i++) if (q[i].t === t && q[i].src !== src) { q.splice(i, 1); return true; }
      q.push({ t: t, src: src, at: now }); return false;
    }
    function onList(L) {
      if (!L || !on) return;
      CHN = Number(L.ch) || 1;
      OFFSET = Number(L.now) - Date.now(); if (L.me) MYID = L.me;
      if (CB) CB.onList(L);
      var seen = {};
      (L.rows || []).forEach(function (r) {
        var id = String(r.member);
        /* (2026-12-24) 서버가 내 머리 위에 띄운 말풍선(\u0001 — 건배·주사위·하이파이브·딸꾹)은 내 화면에도 띄운다 (game/fun.js) */
        if (id === String(MYID)) { if (r.mts && r.msg && r.mts !== ME.mts && String(r.msg).charAt(0) === "\u0001") { var a0 = srvNow() - r.mts, L0 = String(r.msg).charAt(1) === "♪" ? 10000 : 5000; if (ME.mts !== undefined && a0 < L0) bubble(ME, r.msg, L0 - a0); } if (r.mts) ME.mts = r.mts; else if (ME.mts === undefined) ME.mts = 0; return; }   /* (2026-12-24) 한 번도 말한 적 없는 사람도 서버 말풍선이 뜨게 */
        if (GONE[id] && Date.now() - GONE[id] < 3000) return;
        seen[id] = 1;
        var p = OTH[id];
        if (!p) { p = OTH[id] = { id: id, x: r.x, y: r.y, fi: 0, ft: 0 }; if (o.onJoin) try { o.onJoin(r); } catch (e) {} }
        if (!p.lv) { p.tx = r.x; p.ty = r.y; } p.nick = r.nick; p.job = r.job; p.ts = r.ts;
        if (p.avl !== r.avl) { p.avl = r.avl; AVQ[id] = 1; }
        if (r.mts && r.msg && r.mts !== p.mts && String(r.msg).charAt(0) !== "\u0007") {   /* (2026-12-23) \u0007 = 성당 오르간 연주 묶음, 말풍선 아님 */  p.mts = r.mts; var age = srvNow() - r.mts, LN = String(r.msg).slice(0, 2) === "\u0001♪" ? 10000 : 5000;   /* (2026-12-24) 기도실 흥얼거림(♪)은 10초 */ if (age < LN && !sameBub(p, r.msg, 0)) { bubble(p, r.msg, LN - age); p.emo = emotion(r.msg); p.emoUntil = Date.now() + LN - age; } }
      });
      Object.keys(OTH).forEach(function (id) { if (seen[id] || OTH[id].lv) OTH[id].miss = 0; else if ((OTH[id].miss = (OTH[id].miss || 0) + 1) >= 3) drop(id); }); /* (2026-12-15) 목록에서 한 번 빠졌다고 바로 지우면 깜빡이며 사라져서, 3번 연속 빠질 때만 지운다 */
      (L.offers || []).forEach(function (t) { if (!SHOWN_OFFERS[t.id]) { SHOWN_OFFERS[t.id] = 1; offerDlg(t); } });
      fetchAv();
    }
    function drop(id) { var p = OTH[id]; if (!p) return; if (p.tag) p.tag.remove(); if (p.bub) p.bub.remove(); delete OTH[id]; }
    var avBusy = false, avFail = 0;
    function fetchAv() {
      var ids = Object.keys(AVQ).slice(0, 12); if (!ids.length || avBusy || !b.naru) return; avBusy = true;
      b.naru.query("church:avatars", { token: b.token, members: ids }).then(function (m) { avFail = 0; ids.forEach(function (id) { if (m && m[id] != null) { delete AVQ[id]; AVRAW[id] = m[id]; } }); })   /* (2026-12-23) 서버가 크기 때문에 빼고 보낸 사람은 다음에 다시 묻는다 */
        .catch(function () { avFail = Math.min(avFail * 2 || 3000, 60000); }).then(function () { avBusy = false; if (Object.keys(AVQ).length) setTimeout(fetchAv, avFail || 1500); });   /* 실패하면 점점 천천히 (최대 1분) */
    }
    var CB = /^(church|prayer|cata|tavern|plaza)$/.test(place) ? chanBar({ ov: ov, place: place, pos: function () { return o.pos(); }, say: say,
      onSwitch: function () { Object.keys(OTH).forEach(drop); sent = { x: -1, y: -1, t: 0 }; } }) : null;
    function listen() {
      if (!b.naru || !b.token) return;
      if (typeof b.naru.subscribe === "function") {
        try { live = b.naru.subscribe("church:list", { token: b.token, place: place }, onList, { onError: function () { startPoll(); } }); return; } catch (e) {}
      }
      startPoll();
    }
    function startPoll() { if (pollT || !on) return; if (live) { try { live.close(); } catch (e) {} live = null; } pollT = setInterval(function () { if (!on) return; b.naru.query("church:list", { token: b.token, place: place }).then(onList).catch(function () {}); }, 3000); }
    function stopListen() { clearInterval(pollT); pollT = null; if (live) { try { live.close(); } catch (e) {} live = null; } Object.keys(OTH).forEach(drop); }

    /* 내 자리 알리기: 멈추면 바로(최소 3초 간격), 계속 걸으면 4초마다, 가만히 있어도 40초마다 */
    var sent = { x: -1, y: -1, t: 0 }, lastMove = 0, lastPos = [-1, -1], posBusy = false, posFail = 0, posWait = 0;
    function cur() { var p = o.pos(); return [Math.round(p[0]), Math.round(p[1])]; }
    function sendPos(force) {
      if (!b.naru || posBusy || !on) return; var now = Date.now(), p = cur();
      var moved = Math.abs(p[0] - sent.x) + Math.abs(p[1] - sent.y) > 1;
      if (now < posWait) return;   /* (2027-01-01) 저장이 막히면 5초 → 10초 → 20초 → 30초로 점점 천천히 다시 보낸다 (예전에는 0.5초마다 다시 보내 더 막혔다) */
      var eco = LV && LV.ok() && window.LibidoLive.all;   /* 모두 실시간이면 나루에는 멈춘 자리만 가끔 적는다 (거래·흡혈 등이 같은 장소인지 볼 때 쓴다) */
      if (eco ? (!force && !(moved && now - lastMove > 3000 && now - sent.t > 15000) && now - sent.t < 75000) : (!force && !(moved && now - sent.t > 8000) && now - sent.t < 75000)) return;   /* (2027-01-01) 동접 150명 대비: 멈추면 최소 8초, 걸으면 12초, 가만히 75초 */   /* (2026-12-23) 동접 쓰기 한도 때문에 간격을 늘림: 멈추면 최소 6초, 걸으면 8초, 가만히 45초 */
      posBusy = true; sent = { x: p[0], y: p[1], t: now };
      b.naru.mutate("church:pos", { token: b.token, x: p[0], y: p[1], place: place }).then(function () { posFail = 0; }, function (x) { sent.t = 0; posFail++; posWait = Date.now() + Math.min(30000, 2500 * Math.pow(2, posFail)) + Math.random() * 3000; if (x && x.code === "RATE_LIMITED" && Date.now() - (sendPos.w || 0) > 15000) { sendPos.w = Date.now(); say("⚠ " + esc(x.message || "지금은 이 장소가 가득 찼어요.")); } }).then(function () { posBusy = false; });
    }
    var posT = setInterval(function () {
      if (gone) return;
      if (!cv.isConnected) { close(); return; }
      var a = !!active(); if (CB) CB.el.style.display = a ? "" : "none";
      if (a && !on) { on = true; listen(); sendPos(true); }
      else if (!a && on) { on = false; stopListen(); if (b.naru) b.naru.mutate("church:leave", { token: b.token, place: place }).catch(function () {}); sent = { x: -1, y: -1, t: 0 }; }
      if (!on) return;
      var p = cur(); if (p[0] !== lastPos[0] || p[1] !== lastPos[1]) { lastPos = p; lastMove = Date.now(); }
      if (Date.now() - lastMove > 400 || Date.now() - sent.t > 12000) sendPos(false);
    }, 500);
    var lvT = LV ? setInterval(function () { if (!gone && on && CHN && active()) { var p = cur(); LV.tick(place + (CHN === 2 ? "#2" : ""), p[0], p[1]); } }, 200) : null;
    function close() {
      if (gone) return; gone = true; clearInterval(lvT); if (LV) LV.leave(); clearInterval(posT); stopListen(); closeMenu();
      if (on && b.naru) b.naru.mutate("church:leave", { token: b.token, place: place }).catch(function () {});
      on = false; if (CB) CB.el.remove(); if (ME.bub) ME.bub.remove(); if (ME.tag) { ME.tag.remove(); ME.tag = null; }
    }

    /* ---------- 말풍선 ---------- */
    function bubble(p, text, ms) {
      if (p.bub) p.bub.remove(); clearTimeout(p.bubT1); clearTimeout(p.bubT2);
      var el = document.createElement("div"); el.className = "ch-bub"; if (window.LibidoFun) window.LibidoFun.paint(el, text); else el.textContent = text; ov.appendChild(el); p.bub = el;   /* (2026-12-24) 생각 풍선·붉은 번짐·송곳니·하트 (game/fun.js) */
      p.bubT1 = setTimeout(function () { el.classList.add("out"); }, Math.max(0, ms - 800));
      p.bubT2 = setTimeout(function () { el.remove(); if (p.bub === el) p.bub = null; }, ms);
    }
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault(); var t = input.value.trim(); if (!t) { input.blur(); return; } input.value = "";
        var t2 = window.LibidoFun ? window.LibidoFun.out(t, place) : t;   /* (2026-12-24) 갈증·감염 표시 (game/fun.js) */
        if (t.charAt(0) !== "/") bubble(ME, t2, 5000); myEmo = emotion(t); myEmoUntil = Date.now() + 5000;
        var p = cur(); if (LV && t.charAt(0) !== "/") LV.say(t2);
        if (b.naru) b.naru.mutate("church:say", { token: b.token, text: t2, x: p[0], y: p[1], place: place }).then(function (r) { sent = { x: p[0], y: p[1], t: Date.now() }; if (r && r.msg && r.msg !== t2) bubble(ME, r.msg, 5000); else if (t.charAt(0) === "/") bubble(ME, t2, 5000); if (window.LibidoFun) window.LibidoFun.after(place, p); if (SL) SL.soon(300); })
          .catch(function (x) { say("⚠ " + esc(x && x.message || "말하지 못했어요")); });
      });
      input.addEventListener("keydown", function (e) { if (e.key === "Escape") { input.blur(); } });
    }
    var SL = form ? sayLog({ form: form, place: function () { return place; }, ok: function () { return on && !gone; } }) : null;

    /* ---------- 다른 사람 누르기 → 메뉴 ---------- */
    function myJob() { var j = document.querySelector("#job .jline"), t = j ? j.textContent : ""; return /뱀파이어/.test(t) ? "뱀파이어" : /성직자/.test(t) ? "성직자" : (b.player && b.player.job) || ""; }
    function pt(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }
    function hitOther(x, y) { var best = null; Object.keys(OTH).forEach(function (id) { var p = OTH[id]; if (x >= p.x - 9 && x <= p.x + 9 && y >= p.y - 30 && y <= p.y + 2 && (!best || p.y > best.y)) best = p; }); return best; }
    function closeMenu() { var m = ov.querySelector(".ch-menu"); if (m) m.remove(); }
    function pdown(e) {
      if (o.clickable && !o.clickable()) return;
      var p = pt(e), t = hitOther(p[0], p[1]); closeMenu(); if (!t) return;
      e.preventDefault(); e.stopImmediatePropagation(); openMenu(t);
    }
    function pmove(e) { if (o.clickable && !o.clickable()) return; var p = pt(e), h = !!hitOther(p[0], p[1]); if (h) cv.style.cursor = "pointer"; else if (cv.style.cursor === "pointer") cv.style.cursor = ""; }
    function docdown(e) { if (!cv.isConnected) { document.removeEventListener("pointerdown", docdown, true); return; } if (!ov.contains(e.target) && e.target !== cv) closeMenu(); }
    cv.addEventListener("pointerdown", pdown, true); cv.addEventListener("pointermove", pmove);
    document.addEventListener("pointerdown", docdown, true);
    function openMenu(t) {
      var mj = myJob(), it = [["🤝 거래", function () { tradeDlg(t); }], ["🎁 선물", function () { giftDlg(t); }], ["💬 1:1 대화", function () { dm(t); }]];
      if (mj === "뱀파이어" && t.job === "성직자") it.push(["🩸 흡혈", function () { act(t, "suck", "🩸 " + t.nick + "님의 피를 마셨어요."); }]);
      if (mj === "뱀파이어" && t.job === "뱀파이어") it.push(["🩸 흡혈", function () { act(t, "suckv", "🩸 " + t.nick + "님의 피를 마셨어요."); }]);
      if (mj === "성직자" && t.job === "성직자") it.push(["🙏 함께 기도", function () { act(t, "pray", "🙏 " + t.nick + "님과 함께 기도했어요."); }]);
      if (mj === "성직자" && t.job === "뱀파이어") it.push(["✝ 정화", function () { act(t, "purify", "✝ " + t.nick + "님을 정화했어요."); }]);
      if (window.LibidoFun) try { window.LibidoFun.menu(t, place, say, function () { return o.pos(); }).forEach(function (x) { it.push(x); }); } catch (e) {}   /* (2026-12-24) 하이파이브·포옹·술 내기 */
      var m = document.createElement("div"); m.className = "ch-menu"; m.setAttribute("role", "menu");
      m.innerHTML = "<b>" + esc(t.nick) + "<small>" + esc(t.job || "") + "</small></b>";
      it.forEach(function (x) { var bt = document.createElement("button"); bt.type = "button"; bt.setAttribute("role", "menuitem"); bt.textContent = x[0]; bt.onclick = function () { closeMenu(); x[1](); }; m.appendChild(bt); });
      m.style.left = Math.max(12, Math.min(88, t.x / W * 100)) + "%"; m.style.top = (t.y / H * 100) + "%";
      ov.appendChild(m);
      var r = m.getBoundingClientRect(), sr = ov.getBoundingClientRect(); if (r.bottom > sr.bottom) { m.style.top = ((t.y - 34) / H * 100) + "%"; m.style.transform = "translate(-50%,calc(-100% - 8px))"; }
      var f = m.querySelector("button"); if (f) f.focus();
      m.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
    }
    function act(t, kind, okText) {
      b.naru.mutate("game:act", { token: b.token, target: t.id, kind: kind }).then(function () { say(okText); bubble(ME, okText.slice(0, 2), 2500); })
        .catch(function (x) { say("⚠ " + esc(x && x.message || "할 수 없어요")); });
    }
    function dm(t) {
      var mini = document.getElementById("cw-mini"); if (mini && !mini.hidden) mini.click();
      var row = [].slice.call(document.querySelectorAll("#mlist .mi")).filter(function (r) { var s = r.querySelector("span"); return s && s.textContent === t.nick; })[0];
      if (!row) { say("⚠ " + esc(t.nick) + "님이 접속 중인 멤버 목록에 아직 없어요. 잠시 뒤 다시 눌러 주세요."); return; }
      row.click();
      setTimeout(function () { var bt = [].slice.call(document.querySelectorAll("#ctx button")).filter(function (x) { return x.textContent.indexOf("1:1") >= 0; })[0]; if (bt) bt.click(); var cx = document.getElementById("ctx"); if (cx) cx.style.display = "none"; say("💬 " + esc(t.nick) + "님과 1:1 대화를 열었어요. 오른쪽 채팅창에서 이야기해요."); }, 30);
    }

    /* ---------- 선물·거래 창 ---------- */
    function dlg(html) { var d = document.createElement("div"); d.className = "ch-dlg"; d.innerHTML = "<div role='dialog' aria-modal='true'>" + html + "</div>"; ov.appendChild(d); d.addEventListener("keydown", function (e) { if (e.key === "Escape") d.remove(); }); d.addEventListener("pointerdown", function (e) { if (e.target === d) d.remove(); }); return d; }
    function bagOpts() { return b.naru.query("game:bag", { token: b.token }).then(function (rows) { return "<option value=''>— 물건 없음 —</option>" + (rows || []).map(function (r) { return "<option value='" + esc(r.item) + "' data-max='" + r.qty + "'>" + esc(r.item) + " (" + r.qty + "개)</option>"; }).join(""); }).catch(function () { return "<option value=''>— 가방을 불러오지 못했어요 —</option>"; }); }
    function setGold(n) { if (n == null) return; n = Number(n); if (b.player) b.player.gold = n; var gv = document.getElementById("goldv"); if (gv) gv.textContent = n.toLocaleString("ko-KR"); }
    function giftDlg(t) {
      bagOpts().then(function (opts) {
        var d = dlg("<h4>🎁 " + esc(t.nick) + "님에게 선물</h4><p>가방의 물건이나 골드를 보낼 수 있어요. 받는 사람에게 알림이 가요.</p>" +
          "<label>물건<select data-i>" + opts + "</select></label><label>개수<input type='number' data-q min='1' max='99' value='1'></label><label>골드<input type='number' data-g min='0' step='10' value='0'></label>" +
          "<p class='err' data-e></p><div class='row'><button type='button' data-x>그만두기</button><button type='button' class='go' data-ok>보내기</button></div>");
        d.querySelector("select").focus();
        d.querySelector("[data-x]").onclick = function () { d.remove(); };
        d.querySelector("[data-ok]").onclick = function () {
          var bt = this, item = d.querySelector("[data-i]").value, q = +d.querySelector("[data-q]").value || 1, gd = +d.querySelector("[data-g]").value || 0;
          if (!item && !gd) { d.querySelector("[data-e]").textContent = "보낼 물건이나 골드를 골라 주세요."; return; }
          bt.disabled = true;
          b.naru.mutate("church:gift", { token: b.token, to: t.id, item: item, qty: q, gold: gd }).then(function (r) { d.remove(); setGold(r.gold); say("🎁 " + esc(t.nick) + "님에게 " + esc(r.what) + " 을(를) 선물했어요."); })
            .catch(function (x) { bt.disabled = false; d.querySelector("[data-e]").textContent = "⚠ " + (x && x.message || "보내지 못했어요"); });
        };
      });
    }
    function tradeDlg(t) {
      if (window.LibidoTrade) { window.LibidoTrade.invite(t.id, t.nick); return; }
      bagOpts().then(function (opts) {
        var d = dlg("<h4>🤝 " + esc(t.nick) + "님에게 거래 제안</h4><p>내가 줄 것과 받을 골드를 정해요. 상대가 수락하면 한 번에 바뀌어요. (10분 안에 답이 없으면 사라져요)</p>" +
          "<label>줄 물건<select data-i>" + opts + "</select></label><label>개수<input type='number' data-q min='1' max='99' value='1'></label><label>줄 골드<input type='number' data-g min='0' step='10' value='0'></label><label>받을 골드<input type='number' data-a min='0' step='10' value='0'></label>" +
          "<p class='err' data-e></p><div class='row'><button type='button' data-x>그만두기</button><button type='button' class='go' data-ok>제안하기</button></div>");
        d.querySelector("select").focus();
        d.querySelector("[data-x]").onclick = function () { d.remove(); };
        d.querySelector("[data-ok]").onclick = function () {
          var bt = this, item = d.querySelector("[data-i]").value, q = +d.querySelector("[data-q]").value || 1, gd = +d.querySelector("[data-g]").value || 0, ask = +d.querySelector("[data-a]").value || 0;
          if (!item && !gd) { d.querySelector("[data-e]").textContent = "내가 줄 물건이나 골드를 골라 주세요."; return; }
          bt.disabled = true;
          b.naru.mutate("church:offer", { token: b.token, to: t.id, item: item, qty: q, gold: gd, ask: ask }).then(function () { d.remove(); say("🤝 " + esc(t.nick) + "님에게 거래를 제안했어요. 답을 기다려요."); })
            .catch(function (x) { bt.disabled = false; d.querySelector("[data-e]").textContent = "⚠ " + (x && x.message || "제안하지 못했어요"); });
        };
      });
    }
    function offerDlg(t) {
      var give = [t.qty ? esc(t.item) + " " + t.qty + "개" : "", t.gold ? Number(t.gold).toLocaleString("ko-KR") + " 골드" : ""].filter(Boolean).join(" · ") || "없음";
      var d = dlg("<h4>🤝 " + esc(t.nick || "누군가") + "님의 거래 제안</h4><p>받는 것: <b style='color:#ffe2a0;font-weight:400'>" + give + "</b><br>내가 줄 골드: <b style='color:#ffe2a0;font-weight:400'>" + Number(t.ask || 0).toLocaleString("ko-KR") + " 골드</b></p>" +
        "<p class='err' data-e></p><div class='row'><button type='button' data-no>거절</button><button type='button' class='go' data-ok>수락</button></div>");
      function ans(ok, bt) {
        bt.disabled = true;
        b.naru.mutate("church:answer", { token: b.token, id: t.id, ok: ok }).then(function (r) { d.remove(); setGold(r.gold); say(ok ? (r.done ? "🤝 거래했어요. 가방을 확인해 보세요." : "거래가 끝났어요.") : "거래를 거절했어요."); })
          .catch(function (x) { bt.disabled = false; d.querySelector("[data-e]").textContent = "⚠ " + (x && x.message || "처리하지 못했어요"); });
      }
      d.querySelector("[data-ok]").onclick = function () { ans(true, this); }; d.querySelector("[data-no]").onclick = function () { ans(false, this); };
    }

    /* ---------- 그리기 ---------- */
    function drawChar(raw, face, x0, y0, fi) {
      var x = Math.round(x0 - 16), y = Math.round(y0 - 31), F = frames(raw, face);
      g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x + 10, y + 30, 12, 2);
      if (F && F.f) g.drawImage(F.f[fi % 4], x, y);
      else if (F && F.png && F.png.complete && F.png.naturalWidth) { var im = F.png, s = Math.min(32 / im.naturalWidth, 32 / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; g.drawImage(im, x + (32 - w) / 2, y + 32 - h, w, h); }
      else { g.fillStyle = "#d6b36a"; g.fillRect(x + 12, y + 10, 8, 20); }
    }
    function emoMark(em, x0, y0, raw) { var F = frames(raw, null); if (!em || (F && F.f)) return; g.font = "9px sans-serif"; g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText(em[2], Math.round(x0 + 11), Math.round(y0 - 26)); }
    function putAt(el, x, y) { if (!el) return; el.style.left = (x / W * 100) + "%"; el.style.top = (y / H * 100) + "%"; }
    var lastT = 0;
    /* 한 장면마다 부른다: 다른 사람들을 움직이고, 이름표·말풍선 자리를 맞추고, 그릴 것 목록을 준다 */
    function list() {
      var nowT = performance.now(), dt = Math.min(.05, (nowT - lastT) / 1000 || 0); lastT = nowT;
      var now = Date.now(), out = [];
      Object.keys(OTH).forEach(function (id) {
        var p = OTH[id], ddx = p.tx - p.x, ddy = p.ty - p.y, dist = Math.hypot(ddx, ddy), mv = dist > .5;
        /* (2026-12-23) 멀면 순간이동 대신 빠르게 걸어가 따라잡는다 (위치가 8초마다 오므로) */
        if (dist > 400) { p.x = p.tx; p.y = p.ty; } else if (mv) { var st = Math.min(dist, Math.max(p.lv ? 70 : 64, dist * (p.lv ? 5 : 1.5)) * dt); p.x += ddx / dist * st; p.y += ddy / dist * st; }
        p.ft += dt; if (p.ft > (mv ? .12 : .23)) { p.ft = 0; p.fi++; }
        out.push({ y: p.y, f: function () { var em = p.emoUntil > now ? p.emo : null; drawChar(AVRAW[id], em ? em[1] : null, p.x, p.y, p.fi); emoMark(em, p.x, p.y, AVRAW[id]); } });
        if (!p.tag) { p.tag = document.createElement("div"); p.tag.className = "ch-name ft " + (p.job === "뱀파이어" ? "v" : "p"); ov.appendChild(p.tag); }
        if (p.tag.textContent !== p.nick) p.tag.textContent = p.nick || "";
        putAt(p.tag, p.x, p.y + 2); if (p.bub) putAt(p.bub, p.x, p.y - 41);
      });
      var me = cur(); if (ME.bub) putAt(ME.bub, me[0], me[1] - 41);
      /* (2026-12-15) 내 머리 위에도 닉네임 */
      if (!ME.tag) { var bb = window.__LIBIDO_BOOT || {}, pl = bb.player || {}; if (pl.nick) { ME.tag = document.createElement("div"); ME.tag.className = "ch-name ft me " + (pl.job === "뱀파이어" ? "v" : "p"); ME.tag.textContent = pl.nick; ov.appendChild(ME.tag); } }
      if (ME.tag) { if (ME.tag.parentNode !== ov) ov.appendChild(ME.tag); ME.tag.style.display = active() ? "" : "none"; putAt(ME.tag, me[0], me[1] + 2); }
      return out;
    }
    function face() { return myEmoUntil > Date.now() && myEmo ? myEmo[1] : null; }
    function myMark(x, y) { var em = myEmoUntil > Date.now() ? myEmo : null; emoMark(em, x, y, b.player && b.player.avatar); }
    function busy() { return !!ov.querySelector(".ch-dlg"); }
    function bubbleMe(t, ms) { bubble(ME, t, ms || 5000); }
    try { window.dispatchEvent(new CustomEvent("libido:meet", { detail: { place: place, ov: ov, cv: cv, W: W, H: H, say: say, bubble: bubbleMe, pos: cur, oth: function () { return OTH; } } }));   /* (2026-12-27) oth: 다른 사람 자리 (fun.js 검은 고양이 따라오기) */ } catch (e) {}   /* (2026-12-24) game/fun.js 가 장소에 소품을 붙인다 */
    return { list: list, face: face, myMark: myMark, busy: busy, close: close, bubble: bubbleMe, count: function () { return Object.keys(OTH).length; } };
  }

  /* ---------- 마이룸에 붙이기 (room/myroom.js 가 방을 열 때 LibidoMeet.room(R) 을 부른다) ---------- */
  var CHAT = "<form class='ch-chat lr-chat' autocomplete='off'><input type='text' maxlength='60' placeholder='말하기 (Enter) — ㅋㅋ ㅠㅠ ♥ 같은 감정 표현은 표정이 바뀌어요' aria-label='방에서 말하기'><button type='submit'>말하기</button></form>";
  var css = document.createElement("style");
  css.textContent = ".lr-mov{position:absolute;pointer-events:none;overflow:hidden;z-index:2}.lr-mov .ch-menu,.lr-mov .ch-dlg{pointer-events:auto}.lroom .lr-chat{margin:2px 0}";
  document.head.appendChild(css);
  /* ---------- (2027-01-02) 오늘의 대화 기록 — 말하기 칸 아래. 서버 church:sayLog (장소마다 따로 · 한국 시간 자정에 비워짐)
     이 장소에 있는 동안만 15초마다 새 줄만 받고, 누가 말하면(실시간 말풍선·내 말) 곧바로 한 번 더 받는다.
     쓰는 곳: 아래 attach (광장·주점가·카타콤 홀·종탑·마이룸) · room/church.js (성당)
     sayLog({ form, place: function () { return "plaza"; }, ok: function () { return 지금 이 장소에 있는지; } }) → { soon(ms), stop() } ---------- */
  function sayLog(o) {
    var b = window.__LIBIDO_BOOT || {}, form = o.form; if (!form || !form.parentNode) return { soon: function () {}, stop: function () {} };
    if (!document.getElementById("mt-log-css")) { var lc = document.createElement("style"); lc.id = "mt-log-css";
      lc.textContent = ".mt-log{margin:6px 0 0;max-height:170px;overflow-y:auto;background:#0c0a0fcc;border:1px solid #3a2a30;padding:6px 9px;font:12px/1.55 sans-serif;color:#d8c6cf;text-align:left;box-sizing:border-box}" +
        ".mt-log .h{font-size:11px;color:#817583;margin-bottom:3px}.mt-log .l{word-break:break-word}.mt-log .l small{color:#6f6470;margin-right:5px}.mt-log .l b{margin-right:5px;font-weight:700}" +
        ".mt-log .l b.v{color:#e07a8a}.mt-log .l b.c{color:#e8c77a}.mt-log .l.sys{color:#a99bb5;font-style:italic}.mt-log .e{color:#6f6470}";
      document.head.appendChild(lc); }
    var LOG = document.createElement("div"); LOG.className = "mt-log"; LOG.setAttribute("aria-label", "오늘의 대화 기록");
    LOG.innerHTML = "<div class='h'>💬 오늘 여기서 오간 말 · 매일 자정에 비워져요</div><div class='e'>아직 오간 말이 없어요.</div>";
    form.parentNode.insertBefore(LOG, form.nextSibling);
    var last = 0, busy = false, t = 0, d0 = 0, key = "", dead = false;
    function hm(x) { var d = new Date(x); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
    function clear() { Array.prototype.forEach.call(LOG.querySelectorAll(".l"), function (x) { x.remove(); }); last = 0; if (!LOG.querySelector(".e")) { var e = document.createElement("div"); e.className = "e"; e.textContent = "아직 오간 말이 없어요."; LOG.appendChild(e); } }
    function pull() {
      if (dead || busy || !b.naru || !LOG.isConnected || !o.ok()) return;
      var pl = String(o.place() || "").split("#")[0]; if (!pl) return;
      if (pl !== key) { key = pl; clear(); }   /* 마이룸처럼 같은 창에서 장소가 바뀌면 새로 */
      busy = true;
      b.naru.query("church:sayLog", { token: b.token, place: pl, after: last }).then(function (r) {
        if (!r || pl !== key) return;
        if (r.d0 && d0 && r.d0 !== d0) clear();   /* 자정이 지나면 비우기 */
        if (r.d0) d0 = r.d0;
        var rows = r.rows || []; if (!rows.length) return;
        var atEnd = LOG.scrollHeight - LOG.scrollTop - LOG.clientHeight < 24, e = LOG.querySelector(".e"); if (e) e.remove();
        rows.forEach(function (x) {
          if (x.id <= last) return; last = x.id;
          var s = String(x.text || ""), sys = s.charAt(0) === "\u0001"; s = s.replace(/^\u0001/, "").replace(/\u0002[TR]$/, "");   /* (2027-01-02) 갈증 표시는 말풍선에만 · 송곳니(\uE0F1)는 아래에서 🦷 로 (전에는 ☒ 로 보였다) */
          var d = document.createElement("div"); d.className = "l" + (sys ? " sys" : "");
          d.innerHTML = "<small>" + hm(x.ts) + "</small>" + (sys ? "" : "<b class='" + (x.job === "뱀파이어" ? "v" : "c") + "'>" + esc(x.nick) + "</b>") + esc(s).replace(/\uE0F1/g, "🦷");
          LOG.appendChild(d);
        });
        var all = LOG.querySelectorAll(".l"); for (var i = 0; i < all.length - 200; i++) all[i].remove();
        if (atEnd) LOG.scrollTop = LOG.scrollHeight;
      }, function () {}).then(function () { busy = false; });
    }
    var iv = setInterval(function () { if (!LOG.isConnected) { dead = true; clearInterval(iv); return; } if (!document.hidden) pull(); }, 15000);
    setTimeout(pull, 1500);
    return { soon: function (ms) { clearTimeout(t); t = setTimeout(pull, ms || 1200); }, stop: function () { dead = true; clearInterval(iv); } };
  }
  function room(R) {
    if (!R || !R.cv || !R.owner || R.meet) return;
    var cv = R.cv, host = R.host || cv.parentNode;
    var f = document.createElement("div"); f.innerHTML = CHAT; var form = f.firstChild;
    cv.parentNode.insertBefore(form, cv.nextSibling);
    var ov = document.createElement("div"); ov.className = "lr-mov"; ov.setAttribute("data-box", ""); host.appendChild(ov); /* data-box: 방 창 크기 맞추기(church.js fit)에서 빼고 센다 */
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    function fitOv() {
      if (!cv.isConnected) return;
      var hr = host.getBoundingClientRect(), cr = cv.getBoundingClientRect();
      ov.style.left = (cr.left - hr.left + host.scrollLeft) + "px"; ov.style.top = (cr.top - hr.top + host.scrollTop) + "px"; ov.style.width = cr.width + "px"; ov.style.height = cr.height + "px";
    }
    var hintEl = host.querySelector("[data-hint]");
    function say(t, ms) { if (!hintEl) return; hintEl.innerHTML = t; clearTimeout(say.t); say.t = setTimeout(function () { if (hintEl.innerHTML === t) hintEl.textContent = ""; }, ms || 6000); }
    var M = attach({
      cv: cv, ov: ov, g: R.g, W: cv.width, H: cv.height, place: "room:" + (R.place || R.owner), form: form, say: say,
      pos: function () { return [(R.OX != null ? R.OX : R.OFF) + R.P.x, (R.OY != null ? R.OY : R.OFF) + R.P.y]; },   /* (2026-12-30) R.OX·R.OY: 연인 방과 이어지면 내 방이 아래쪽에 있을 수 있다 */
      clickable: function () { return !R.mode || R.mode() !== "edit"; },
      /* (2026-12-14) 같은 방에 누가 있는지 알려 주기 — 주인에겐 "놀러 왔어요", 구경 온 사람에겐 "방 주인이 있어요" */
      onJoin: function (r) {
        var n = "<b>" + esc(r.nick || "누군가") + "</b>";
        if (R.mate && String(r.member) === String(R.mate) && String(r.member) !== String(R.owner)) say("💞 " + n + "님이 이어진 방에 있어요.", 7000);
        else if (String(r.member) === String(R.owner)) say("방 주인 " + n + "님이 방에 있어요. 눌러서 말을 걸어 보세요.", 7000);
        else if (R.close) say(n + "님도 이 방을 구경하고 있어요.", 6000);
        else say("🏠 " + n + "님이 내 방에 놀러 왔어요!", 7000);
      }
    });
    R.meet = M;
    R.extra = function () { fitOv(); return M.list().map(function (e) { return { k: e.y - R.OFF + .25, f: e.f }; }); };
    R.face = function () { return M.face(); };
    R.busy = function () { return M.busy(); };
    /* Enter → 말하기 칸 */
    function enter(e) {
      if (!cv.isConnected) { document.removeEventListener("keydown", enter); return; }
      if (e.key !== "Enter" || cv.offsetParent === null || /INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName) || e.target.isContentEditable || M.busy()) return;
      if (document.querySelector(".lav-ov") || (document.querySelector(".lr-ov") && !cv.closest(".lr-ov"))) return;
      e.preventDefault(); form.querySelector("input").focus();
    }
    document.addEventListener("keydown", enter);
  }
  window.LibidoMeet = { attach: attach, room: room, emotion: emotion, frames: frames, chanBar: chanBar, sayLog: sayLog };
})();
