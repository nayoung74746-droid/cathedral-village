/* (2026-12-31) 운영자 요청: 1:1 이 온 걸 알기 쉽게 (Claude) — 미리보기 ①③④ (② 탭 제목 깜빡임은 뺌)
   ① 빨간 숫자: 채팅창 「1:1」 탭 · 대화 목록의 그 사람 줄 · 채팅창을 접었을 때 브로치(#cw-mini)에 안 읽은 개수
   ③ 알림 소리: 짧은 「띵」 — 채팅창 탭 옆 🔔 단추로 켜고 끈다 (이 브라우저에 기억)
   ④ 화면 아래 작은 알림: 「누구님의 1:1 · 메시지 앞부분」 4초 — 누르면 그 대화가 열린다
   읽음 기록은 이 브라우저(localStorage 'pmread:내번호')에 사람마다 마지막으로 본 메시지 번호. 처음 켜질 때는 지금까지 온 것을 모두 읽은 것으로 친다
   서버는 그대로 — game:chatList(대화마다 마지막 메시지 번호)를 15초마다 묻고, 번호가 바뀐 사람만 game:chat 으로 안 읽은 수를 센다
   끄기: 주소 뒤 ?pn=0 */
(function () {
  "use strict";
  if (/[?&]pn=0/.test(location.search)) return;
  var B = function () { return window.__LIBIDO_BOOT || {}; };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var me = "", KEY = "", READ = null, UN = {}, LAST = {}, NICK = {}, busy = false, first = true;
  var SKEY = "pmnote_sound";
  function soundOn() { try { return localStorage.getItem(SKEY) !== "0"; } catch (e) { return true; } }

  var st = document.createElement("style");
  st.textContent =
    ".pn-b{position:absolute;top:-7px;right:-7px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#e0283e;color:#fff;font:700 11px/18px system-ui,sans-serif;text-align:center;box-shadow:0 0 0 2px #1a0b11;pointer-events:none;z-index:3;animation:pnpop .3s}" +
    "@keyframes pnpop{0%{transform:scale(.3)}70%{transform:scale(1.2)}100%{transform:scale(1)}}" +
    "#t1{position:relative}#cw-mini .pn-b{top:-2px;right:-4px}" +
    ".pmrow .pn-d{flex:none;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#e0283e;color:#fff;font:700 11px/18px system-ui,sans-serif;text-align:center;margin-left:6px}" +
    ".pmrow.pn-new>span{font-weight:700;color:#ffe4ea}" +
    /* pmlist.js 의 두 줄 칸(.pmx): 숫자는 오른쪽 아래(시간 밑), 미리보기 글은 그만큼 짧게 */
    "#pm-list .pmrow.pmx>span.pn-d{grid-column:3!important;grid-row:2!important;justify-self:end;margin-left:0}#pm-list .pmrow.pmx.pn-new>.pmp{grid-column:2!important;color:#f3b0bc;opacity:1}" +
    "#pn-toasts{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:2147483000;display:flex;flex-direction:column-reverse;gap:8px;width:min(340px,92vw);pointer-events:none}" +
    ".pn-t{pointer-events:auto;display:flex;gap:10px;align-items:center;background:#2a1520f2;border:1px solid #c9a45c;border-radius:8px;padding:10px 12px;box-shadow:0 6px 18px #000a;cursor:pointer;color:#e7d9c4;font:13px/1.4 system-ui,sans-serif;animation:pnin .35s ease;transition:opacity .3s,transform .3s}" +
    ".pn-t b{display:block;color:#f1d8a8;font-size:13px}.pn-t i{font-style:normal;font-size:18px}" +
    ".pn-t.out{opacity:0;transform:translateY(8px)}" +
    "@keyframes pnin{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}" +
    /* (2026-12-31) 운영자 요청: 소리 단추는 탭 옆이 아니라 채팅창 오른쪽 아래 구석 */
    "#pn-snd{position:absolute;right:-32px;bottom:2px;top:auto;z-index:6;width:26px;height:26px;transition:none;margin:0;padding:0;border:1px solid #6a4a3a;border-radius:50%;background:#1a0b11e6;color:#e7d9c4;cursor:pointer;font-size:13px;line-height:1;box-shadow:0 2px 6px #0008}#chat.cw-min #pn-snd{display:none}#pn-snd:hover{border-color:#c9a45c}#pn-snd.pn-in{top:auto;bottom:-3px;right:34px;width:22px;height:22px;font-size:11px}" +
    "#pn-snd.off{opacity:.55}" +
    /* (2026-12-31) 운영자 요청: 채팅창 스크롤 막대는 안 보이게 (휠·터치로는 그대로 올리고 내릴 수 있다) */
    "#log,#pm-list{scrollbar-width:none!important;-ms-overflow-style:none}#log::-webkit-scrollbar,#pm-list::-webkit-scrollbar{display:none!important;width:0!important;height:0!important}" +
    "@media(prefers-reduced-motion:reduce){.pn-b,.pn-t{animation:none}}";
  document.head.appendChild(st);

  function load() { try { READ = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { READ = null; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(READ || {})); } catch (e) {} }
  function viewing() {
    var t1 = document.getElementById("t1"), on = $("#pm-list .pmrow.on"), chat = document.getElementById("chat");
    if (!t1 || !t1.classList.contains("on") || !on || document.hidden) return null;
    if (chat && chat.classList.contains("cw-min")) return null;
    return on.getAttribute("data-peer");
  }
  function total() { var n = 0; for (var k in UN) n += UN[k] || 0; return n; }
  function badge(el, n) {
    if (!el) return; var b = el.querySelector(":scope > .pn-b");
    if (!n) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("span"); b.className = "pn-b"; el.appendChild(b); }
    var s = n > 99 ? "99+" : String(n); if (b.textContent !== s) b.textContent = s;
  }
  function paint() {
    var n = total();
    badge(document.getElementById("t1"), n);
    badge(document.getElementById("cw-mini"), n);
    document.querySelectorAll("#pm-list .pmrow[data-peer]").forEach(function (r) {
      var p = r.getAttribute("data-peer"), u = UN[p] || 0, d = r.querySelector(".pn-d");
      if (r.classList.contains("pn-new") !== !!u) r.classList.toggle("pn-new", !!u);
      if (!u) { if (d) d.remove(); return; }
      if (!d) { d = document.createElement("span"); d.className = "pn-d"; r.appendChild(d); }
      var s = u > 99 ? "99+" : String(u); if (d.textContent !== s) d.textContent = s;   /* 같은 글을 다시 넣으면 목록이 바뀐 것으로 보여 끝없이 돈다 */
    });
  }
  function markRead(p) {
    if (!p || !READ) return;
    if (LAST[p] && READ[p] !== LAST[p]) { READ[p] = LAST[p]; save(); }
    if (UN[p]) { UN[p] = 0; paint(); }
  }

  var ac = null;
  function ding() {
    if (!soundOn()) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      var t = ac.currentTime;
      [[880, 0], [1320, .09]].forEach(function (x) {
        var o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.value = x[0];
        g.gain.setValueAtTime(0, t + x[1]); g.gain.linearRampToValueAtTime(.16, t + x[1] + .01); g.gain.exponentialRampToValueAtTime(.001, t + x[1] + .35);
        o.connect(g); g.connect(ac.destination); o.start(t + x[1]); o.stop(t + x[1] + .4);
      });
    } catch (e) {}
  }
  /* 브라우저는 사람이 한 번 누르기 전에는 소리를 막는다 — 첫 클릭 때 소리 준비 */
  document.addEventListener("pointerdown", function once() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch (e) {} document.removeEventListener("pointerdown", once, true); }, true);

  function openPeer(p) {
    var mini = document.getElementById("cw-mini"), chat = document.getElementById("chat");
    if (chat && chat.classList.contains("cw-min") && mini && !mini.hidden) mini.click();
    var t1 = document.getElementById("t1"); if (!t1) return;
    if (!t1.classList.contains("on") || !$("#pm-list .pmrow[data-peer]")) t1.click();
    var tries = 0;
    (function go() {
      var r = document.querySelector('#pm-list .pmrow[data-peer="' + (window.CSS && CSS.escape ? CSS.escape(p) : p) + '"]');
      if (r) { r.click(); return; }
      if (++tries < 25) setTimeout(go, 200);
    })();
  }
  function toast(p, text) {
    var box = document.getElementById("pn-toasts");
    if (!box) { box = document.createElement("div"); box.id = "pn-toasts"; document.body.appendChild(box); }
    var el = document.createElement("div"); el.className = "pn-t"; el.setAttribute("role", "status");
    var i = document.createElement("i"); i.textContent = "💌";
    var d = document.createElement("div"), b = document.createElement("b"), s = document.createElement("span");
    b.textContent = (NICK[p] || "누군가") + "님의 1:1";
    var t = String(text || "").replace(/^⟦act:[^⟧]*⟧$/, "행동을 남겼어요"); s.textContent = t.length > 26 ? t.slice(0, 26) + "…" : t;
    d.appendChild(b); d.appendChild(s); el.appendChild(i); el.appendChild(d);
    el.onclick = function () { el.remove(); openPeer(p); };
    box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(function () { el.classList.add("out"); setTimeout(function () { el.remove(); }, 320); }, 4000);
  }
  function sndBtn() {
    if (document.getElementById("pn-snd")) return;
    var t1 = document.getElementById("t1"); if (!t1 || !t1.parentNode) return;
    var b = document.createElement("button"); b.type = "button"; b.id = "pn-snd";
    var set = function () { var on = soundOn(); b.textContent = on ? "🔔" : "🔕"; b.classList.toggle("off", !on); b.title = on ? "1:1 알림 소리 켜짐 (누르면 끄기)" : "1:1 알림 소리 꺼짐 (누르면 켜기)"; b.setAttribute("aria-label", b.title); };
    b.onclick = function (e) { e.stopPropagation(); try { localStorage.setItem(SKEY, soundOn() ? "0" : "1"); } catch (x) {} set(); if (soundOn()) ding(); };
    set();
    /* 채팅창(UI 칸) 바로 밑 오른쪽. (2026-12-31) 채팅창 안에 붙여서 채팅창과 한 덩어리로 움직인다 — 예전에는 0.4초마다 자리를 재서 따라가서 드르륵 흔들렸다.
       채팅창 밑에 자리가 없으면(화면 맨 아래까지 닿으면) 채팅창 오른쪽 아래 테두리 위 */
    var chat = document.getElementById("chat"); if (!chat) return;
    chat.appendChild(b);
    var room = function () {
      if (b.parentNode !== chat) chat.appendChild(b);
      /* (2026-12-31) 운영자 요청: 채팅창 오른쪽 아래 모서리 바로 옆(바깥). 오른쪽에 자리가 없으면 채팅창 오른쪽 아래 테두리 위 */
      var r = chat.getBoundingClientRect(), inside = r.right + 34 > innerWidth;
      if (b.classList.contains("pn-in") !== inside) b.classList.toggle("pn-in", inside);
    };
    room(); setInterval(room, 1000); addEventListener("resize", room);
  }

  function check() {
    var b = B(); if (!b.naru || !b.token || busy) return;
    busy = true;
    b.naru.query("game:chatList", { token: b.token }).then(function (list) {
      list = list || [];
      if (!READ) { READ = {}; list.forEach(function (x) { READ[x.peer] = x.id; }); save(); }
      var v = viewing(), need = [];
      list.forEach(function (x) {
        var p = String(x.peer); NICK[p] = x.nick || NICK[p]; LAST[p] = x.id;
        if (READ[p] == null) READ[p] = first ? x.id : 0;
        if (p === v) { READ[p] = x.id; UN[p] = 0; return; }
        if (x.id > READ[p]) need.push(x); else UN[p] = 0;
      });
      save();
      return need.reduce(function (pr, x) {
        return pr.then(function () {
          return b.naru.query("game:chat", { token: b.token, to: x.peer }).then(function (rows) {
            var p = String(x.peer), r = READ[p] || 0, n = 0, newest = null;
            (rows || []).forEach(function (m) { if (String(m.a) === p && m.id > r) { n++; if (!newest || m.id > newest.id) newest = m; } });
            var before = UN[p] || 0; UN[p] = n;
            if (!n) { READ[p] = x.id; save(); }
            if (n > before && !first && newest) { toast(p, newest.text); ding(); }
          });
        });
      }, Promise.resolve());
    }).catch(function () {}).then(function () { busy = false; first = false; paint(); });
  }

  (function wait() {
    var b = B();
    if (!b.naru || !b.token || !b.player || !b.player.member || !document.getElementById("t1")) return setTimeout(wait, 500);
    me = String(b.player.member); KEY = "pmread:" + me; load();
    sndBtn();
    var pl = document.getElementById("pm-list");
    if (pl) {
      new MutationObserver(function () { paint(); var v = viewing(); if (v) markRead(v); }).observe(pl, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
      pl.addEventListener("click", function (e) { var r = e.target.closest("[data-peer]"); if (r) setTimeout(function () { markRead(r.getAttribute("data-peer")); }, 50); });
    }
    var mo = new MutationObserver(function () { paint(); });
    var mini = document.getElementById("cw-mini"); if (mini) mo.observe(mini, { childList: true });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) { var v = viewing(); if (v) markRead(v); check(); } });
    check();
    setInterval(function () { var v = viewing(); if (v) markRead(v); }, 2000);
    setInterval(check, 15000);
    /* (2026-12-31) 운영자 요청: 채팅을 보내면 맨 아래(최근)로 고정 — 보낸 뒤 프로필 그림·말풍선 꾸미기가 늦게 들어와 길이가 늘면 아래가 잘렸다.
       맨 아래를 보고 있었거나 방금 보냈으면(2.5초) 내용이 바뀔 때마다 맨 아래로. 위로 올려 옛 글을 보는 중이면 건드리지 않는다 */
    var lg = document.getElementById("log"), atB = true, mutT = 0, stick = 0;
    if (lg) {
      var keep = function () { if (Date.now() < stick || atB) lg.scrollTop = lg.scrollHeight; };
      lg.addEventListener("scroll", function () { if (Date.now() - mutT > 350 && Date.now() > stick) atB = lg.scrollHeight - lg.scrollTop - lg.clientHeight < 40; }, { passive: true });
      new MutationObserver(function () { mutT = Date.now(); keep(); }).observe(lg, { childList: true, subtree: true });
      lg.addEventListener("load", function () { mutT = Date.now(); keep(); }, true);
    }
    /* 내가 1:1 을 보내면 그 대화는 읽은 것 */
    var of = window.fetch;
    window.fetch = function (input) {
      var pr = of.apply(this, arguments);
      try { var u = typeof input === "string" ? input : input && input.url; if (/_mutate\/game(%3A|:)say/.test(u || "")) { stick = Date.now() + 2500; atB = true; } if (/_mutate\/game(%3A|:)say/.test(u || "")) pr.then(function () { stick = Date.now() + 2500; if (lg) lg.scrollTop = lg.scrollHeight; }, function () {}), pr.then(function () { setTimeout(function () { var v = viewing(); if (v) markRead(v); check(); }, 700); }, function () {}); } catch (e) {}
      return pr;
    };
  })();
  window.LibidoPmNote = { check: check, unread: function () { return Object.assign({}, UN); } };
})();
