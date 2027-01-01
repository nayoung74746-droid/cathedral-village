/* (2026-12-31) 퀵 거래소 — 채팅창(#chat) 바로 밑 빈 칸에 붙는 작은 거래소 (운영자 요청 · 미리보기 「퀵 거래소 미리보기」)
   - 거래소(⚖, game/shop.js)에 올라온 물건을 새로 올라온 순서로 4개씩 보여 준다. 새로 올라오면 맨 위에 반짝이며 나타난다
   - [사기] → 몇 개 살지 고르고 확인 → market:exBuy (서버는 큰 거래소와 똑같다)
   - 내가 올린 물건은 [내 물건] → 확인 → market:exCancel (가방으로 돌아온다)
   - 최근 거래값(market:ex 의 hist) 평균과 비교해 「평균보다 싸요 / 비싸요」
   - 종류: 전체 · 물약 · 음식 · 무기 · 의복 · 재료 · 장신구 / [전체 보기] = 큰 거래소 창 (LibidoShop.open("ex"))
   - (2026-12-31 운영자 요청) 자리는 오른쪽 줄 맨 아래 고정 — 아래 끝을 가운데 큰 틀(#main) 아래 끝에 맞춘다. 채팅창을 끌어 옮기거나 접어도 거래소는 움직이지 않는다.
     채팅창(제자리일 때)이 거래소에 닿으면 채팅창 세로만 그만큼 줄인다 (가장 작게 260px). 🔔 소리 단추는 둘 사이
   - (2026-12-31) 휴대폰(폭 700px 아래)에서는 한 줄로 쌓인 화면이라 채팅창 바로 밑에 그냥 이어 붙인다 (고정 자리 계산·채팅창 줄이기 없음)
   - 10초마다(창이 보일 때만) 새로 확인. 주소에 ?qx=0 을 붙이면 끈다 */
(function () {
  "use strict";
  if (/[?&]qx=0\b/.test(location.search)) return;
  var ROWS = 4, ROW_H = 46, POLL = 10000, GAP = 8, CHAT_MIN = 260;   /* (2026-12-31) 🔔 가 채팅창 옆으로 가서 틈을 좁힘 */
  var CATS = [["all", "전체"], ["potion", "물약"], ["food", "음식"], ["weapon", "무기"], ["wear", "의복"], ["mat", "재료"], ["acc", "장신구"]];
  function B() { return window.__LIBIDO_BOOT || {}; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt(n) { return Number(n || 0).toLocaleString("ko-KR"); }
  function call(kind, name, args) { var b = B(); if (!b.naru || !b.token) return Promise.reject(new Error("게임 정보가 아직 준비되지 않았어요.")); return b.naru[kind](name, Object.assign({ token: b.token }, args || {})); }
  function ago(t, now) { var s = Math.max(0, Math.floor((now - t) / 1000)); return s < 30 ? "방금" : s < 60 ? s + "초 전" : s < 3600 ? Math.floor(s / 60) + "분 전" : s < 86400 ? Math.floor(s / 3600) + "시간 전" : Math.floor(s / 86400) + "일 전"; }
  function ico(n) { var S = window.LibidoShop; return S && S.ico ? S.ico(n) : "<i class='qx-noic'>📦</i>"; }

  var css = document.createElement("style");
  css.textContent =
    "#qx{position:absolute;left:0;right:0;margin:0;z-index:6;display:none;flex-direction:column;border:3px solid #3a2a22;outline:1px solid #6a4a3a;outline-offset:-6px;background:#2a0a12;border-radius:4px;box-shadow:0 8px 24px #000a;color:#e7d9c4;font:13px/1.4 system-ui,sans-serif;overflow:hidden}" +
    "#qx.on{display:flex}#qx.qx-mob{position:relative;top:auto!important;left:auto;right:auto;margin:10px 0 0;z-index:1}#qx.qx-mob .it{height:60px}#qx.qx-mob .by{gap:4px}#qx.qx-mob .bb{min-height:28px;min-width:56px}#qx.qx-mob .ft{height:28px;max-width:96px}#qx.qx-mob .mo{min-height:28px}#qx *{box-sizing:border-box;min-width:0}" +
    "#qx .qh{display:flex;align-items:center;gap:5px;padding:5px 8px;height:34px;flex:none;border-bottom:1px solid #4a2a30;background:linear-gradient(#3a1018,#2a0a12)}" +
    "#qx .qh b{font:700 13px 'Nanum Myeongjo',serif;color:#f1d8a8;flex:1;white-space:nowrap}" +
    "#qx .lv{display:flex;align-items:center;gap:4px;font-size:10px;color:#f3a0b4;white-space:nowrap}#qx .lv i{width:6px;height:6px;border-radius:50%;background:#e0283e;box-shadow:0 0 6px #e0283e;animation:qxbl 1.4s infinite}" +
    "@keyframes qxbl{50%{opacity:.25}}" +
    "#qx .mo{background:none;border:1px solid #6a4a3a;color:#c9b08a;font:11px system-ui;padding:3px 7px;border-radius:3px;cursor:pointer;white-space:nowrap}#qx .mo:hover{border-color:#c9a45c}" +
    "#qx .ft{flex:none;max-width:76px;height:22px;background:#120a0e;border:1px solid #4a2e38;color:#e7d9c4;font:11px system-ui;border-radius:3px;padding:0 2px;cursor:pointer}" +
    "#qx .ls{overflow-y:auto;scrollbar-width:none;scroll-snap-type:y proximity;flex:none}#qx .ls::-webkit-scrollbar{display:none}" +
    "#qx .it{display:grid;grid-template-columns:32px minmax(0,1fr) auto;gap:7px;align-items:center;height:" + ROW_H + "px;padding:0 8px;border-bottom:1px solid #2e1a20;scroll-snap-align:start}" +
    "#qx .it.nw{animation:qxin .6s ease;background:#3a1622}@keyframes qxin{from{opacity:0;transform:translateY(-12px);background:#5a1a2a}to{opacity:1;transform:none}}" +
    "#qx .ic{width:32px;height:32px;border-radius:4px;background:#120a0e;border:1px solid #5a3a3a;display:grid;place-items:center;overflow:hidden}#qx .ic .sp-ico{width:28px!important;height:28px!important}#qx .qx-noic{font-style:normal;font-size:16px}" +
    "#qx .nm{font-size:12.5px;font-weight:700;color:#f1e2c8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#qx .nm small{font-weight:400;color:#c9b08a;margin-left:3px}" +
    "#qx .sb{font-size:10.5px;color:#9c8b7c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#qx .sb em{font-style:normal;color:#8fd0a0}#qx .sb em.hi{color:#f3a0a0}" +
    "#qx .by{display:flex;flex-direction:column;align-items:flex-end;gap:2px}#qx .pr{font:700 12px system-ui;color:#f8d878;white-space:nowrap}" +
    "#qx .bb{background:#8a2438;border:1px solid #d07a8a;color:#fff;font:700 11px system-ui;padding:2px 8px;border-radius:4px;cursor:pointer;min-width:50px}#qx .bb:hover{background:#a02c44}" +
    "#qx .bb[disabled]{background:#2a1a20;border-color:#4a3a3a;color:#8a7a6a;cursor:default}#qx .bb.mi{background:#2a1a20;border-color:#6a4a3a;color:#c9b08a}" +
    "#qx .em{margin:0;padding:18px 10px;text-align:center;color:#8a7a6a;font-size:12px}" +
    "#qx .qf{display:flex;justify-content:space-between;align-items:center;gap:6px;height:24px;padding:0 10px;font-size:11px;color:#c9b08a;border-top:1px solid #4a2a30;background:#1f070d;flex:none;margin-top:auto}#qx .qf b{color:#f8d878}" +
    "#qx-dl{position:fixed;inset:0;background:#000a;display:grid;place-items:center;z-index:2147482500}" +
    "#qx-dl .dg{width:min(320px,92vw);background:#2a1018;border:2px solid #c9a45c;border-radius:6px;padding:16px;text-align:center;color:#e7d9c4;font:14px/1.5 system-ui,sans-serif}" +
    "#qx-dl h3{margin:0 0 6px;font:700 16px 'Nanum Myeongjo',serif;color:#f1d8a8}#qx-dl p{margin:0 0 12px}" +
    "#qx-dl .st{display:flex;align-items:center;justify-content:center;gap:8px;margin:0 0 12px}#qx-dl .st button{width:36px;height:36px;border-radius:4px;background:#120a0e;border:1px solid #6a4a3a;color:#e7d9c4;font:700 16px system-ui;cursor:pointer}" +
    "#qx-dl .st input{width:64px;height:36px;text-align:center;background:#120a0e;border:1px solid #6a4a3a;color:#fff;font:700 15px system-ui;border-radius:4px}" +
    "#qx-dl .rw{display:flex;gap:8px;justify-content:center}#qx-dl .rw button{min-height:40px;padding:0 16px;border-radius:4px;font:700 14px system-ui;cursor:pointer}" +
    "#qx-dl .ok{background:#8a2438;border:1px solid #d07a8a;color:#fff}#qx-dl .no{background:#120a0e;border:1px solid #6a4a3a;color:#e7d9c4}" +
    ".qx-msg{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#2a1520f2;border:1px solid #c9a45c;border-radius:8px;padding:10px 14px;font:14px system-ui,sans-serif;color:#f1e2c8;z-index:2147482600}" +
    "@media(prefers-reduced-motion:reduce){#qx .it.nw,#qx .lv i{animation:none}}";
  document.head.appendChild(css);

  var box = document.createElement("section"); box.id = "qx"; box.setAttribute("aria-label", "퀵 거래소");
  box.innerHTML = "<div class='qh'><b>⚖ 퀵 거래소</b><span class='lv'><i></i>실시간</span><select class='ft' aria-label='종류'></select><button type='button' class='mo' data-more='1'>전체 보기</button></div>" +
    "<div class='ls'></div><div class='qf'><span>내 골드 <b class='gd'>0</b> G</span><span class='ct'></span></div>";
  var X = null, CAT = "all", SEEN = null, FRESH = {}, BUSY = false, lastLoad = 0, loading = false;

  function toast(t) { var e = document.createElement("div"); e.className = "qx-msg"; e.textContent = t; document.body.appendChild(e); setTimeout(function () { e.remove(); }, 2400); }
  function avgOf(item) { var a = X && X.hist && X.hist[item]; if (!a || a.length < 2) return 0; return a.reduce(function (s, v) { return s + v; }, 0) / a.length; }
  function tag(l) { var a = avgOf(l.item); if (!a) return ""; var r = l.price / a; return r < 0.9 ? " <em>평균보다 싸요</em>" : r > 1.12 ? " <em class='hi'>평균보다 비싸요</em>" : ""; }
  function catOf(n) { return (X && X.info && X.info[n] && X.info[n].c) || ""; }
  function sorted() { return X ? X.list.slice().sort(function (a, b) { return b.ts - a.ts || b.id - a.id; }) : []; }

  function draw() {
    if (!X) return;
    var all = sorted(), cnt = { all: all.length };
    all.forEach(function (l) { var c = catOf(l.item); cnt[c] = (cnt[c] || 0) + 1; });
    var ft = box.querySelector(".ft"), opts = CATS.map(function (c) { return "<option value='" + c[0] + "'" + (c[0] === CAT ? " selected" : "") + ">" + c[1] + " " + (cnt[c[0]] || 0) + "</option>"; }).join("");
    if (ft.dataset.h !== opts) { ft.innerHTML = opts; ft.dataset.h = opts; }
    var v = CAT === "all" ? all : all.filter(function (l) { return catOf(l.item) === CAT; });
    var ls = box.querySelector(".ls"), keep = ls.scrollTop;
    ls.innerHTML = v.length ? v.map(function (l) {
      return "<div class='it" + (FRESH[l.id] ? " nw" : "") + "'><span class='ic'>" + ico(l.item) + "</span><div><div class='nm'>" + esc(l.item) + "<small>×" + l.qty + "</small></div>" +
        "<div class='sb'>" + esc(l.mine ? "나" : l.nick) + " · " + ago(l.ts, Date.now()) + tag(l) + "</div></div>" +
        "<div class='by'><span class='pr'>개당 " + fmt(l.price) + " G</span>" +
        (l.mine ? "<button type='button' class='bb mi' data-down='" + l.id + "'>내 물건</button>" : "<button type='button' class='bb' data-buy='" + l.id + "'" + (l.price > X.gold ? " disabled title='골드가 모자라요'" : "") + ">사기</button>") + "</div></div>";
    }).join("") : "<p class='em'>" + (CAT === "all" ? "지금 거래소에 올라온 물건이 없어요." : "이 종류는 지금 올라온 게 없어요.") + "</p>";
    ls.scrollTop = keep;
    FRESH = {};
    box.querySelector(".gd").textContent = fmt(X.gold);
    box.querySelector(".ct").textContent = v.length + "개 올라와 있어요";
  }
  function load() {
    if (loading) return Promise.resolve(); loading = true; lastLoad = Date.now();
    return call("query", "market:ex").then(function (r) {
      loading = false; X = r;
      if (SEEN) r.list.forEach(function (l) { if (!SEEN[l.id]) FRESH[l.id] = 1; });
      SEEN = {}; r.list.forEach(function (l) { SEEN[l.id] = 1; });
      draw();
    }, function () { loading = false; });
  }
  function setGold(g) { if (X) X.gold = g; var b = B(); if (b.player) b.player.gold = g; var gv = document.getElementById("goldv"); if (gv) gv.textContent = fmt(g); }

  function dialog(title, body, okText, withQty, max, price, onOk) {
    var o = document.createElement("div"); o.id = "qx-dl";
    o.innerHTML = "<div class='dg' role='dialog' aria-modal='true'><h3></h3><p class='bd'></p>" +
      (withQty ? "<div class='st'><button type='button' data-d='-1' aria-label='하나 빼기'>−</button><input type='number' min='1' max='" + max + "' value='1' aria-label='몇 개'><button type='button' data-d='1' aria-label='하나 더'>＋</button></div>" : "") +
      "<div class='rw'><button type='button' class='no'>그만두기</button><button type='button' class='ok'></button></div></div>";
    o.querySelector("h3").textContent = title; o.querySelector(".ok").textContent = okText;
    var bd = o.querySelector(".bd"), inp = o.querySelector("input");
    function n() { return Math.max(1, Math.min(max, parseInt(inp && inp.value, 10) || 1)); }
    function upd() { bd.textContent = withQty ? body + " · " + n() + "개 = " + fmt(n() * price) + " G" : body; }
    upd();
    if (inp) { inp.addEventListener("input", upd); o.querySelectorAll("[data-d]").forEach(function (b) { b.addEventListener("click", function () { inp.value = n() + Number(b.dataset.d); inp.value = n(); upd(); }); }); }
    function close() { o.remove(); document.removeEventListener("keydown", key); }
    function key(e) { if (e.key === "Escape") close(); }
    o.addEventListener("click", function (e) { if (e.target === o || e.target.classList.contains("no")) close(); });
    o.querySelector(".ok").addEventListener("click", function () { var q = n(); close(); onOk(q); });
    document.addEventListener("keydown", key);
    document.body.appendChild(o); o.querySelector(".ok").focus();
  }
  box.querySelector(".ft").addEventListener("change", function (e) { CAT = e.target.value; box.querySelector(".ls").scrollTop = 0; draw(); });
  box.addEventListener("click", function (e) {
    var t = e.target.closest("button"); if (!t || BUSY) return;
    if (t.dataset.more) { if (window.LibidoShop && window.LibidoShop.open) window.LibidoShop.open("ex"); return; }
    var l;
    if (t.dataset.buy) {
      l = X && X.list.filter(function (x) { return x.id === Number(t.dataset.buy); })[0]; if (!l) return;
      var max = Math.max(1, Math.min(l.qty, Math.floor(X.gold / l.price)));
      dialog(l.item + " 사기", (l.nick || "누군가") + "님 · 개당 " + fmt(l.price) + " G", "사기", true, max, l.price, function (q) {
        BUSY = true;
        call("mutate", "market:exBuy", { id: l.id, qty: q }).then(function (r) { setGold(r.gold); toast("✅ " + r.item + " " + r.qty + "개를 샀어요! 가방을 확인해 보세요."); }, function (er) { toast("⚠ " + ((er && er.message) || "사지 못했어요.")); })
          .then(function () { BUSY = false; return load(); });
      });
    } else if (t.dataset.down) {
      l = X && X.list.filter(function (x) { return x.id === Number(t.dataset.down); })[0]; if (!l) return;
      dialog("내 물건 내리기", l.item + " " + l.qty + "개를 거래소에서 내리고 가방으로 돌려받을까요?", "내리기", false, 1, 0, function () {
        BUSY = true;
        call("mutate", "market:exCancel", { id: l.id }).then(function (r) { toast("📦 " + r.item + " " + r.qty + "개가 가방으로 돌아왔어요."); }, function (er) { toast("⚠ " + ((er && er.message) || "내리지 못했어요.")); })
          .then(function () { BUSY = false; return load(); });
      });
    }
  });

  /* 자리: 오른쪽 줄(채팅창이 들어 있는 .col) 안, 아래 끝 = 가운데 큰 틀(#main) 아래 끝. 줄 안에 붙어 있어서 채팅창과 따로 논다 */
  var shown = false, HQX = 34 + ROWS * ROW_H + 24 + 6, CH = null, LOCK = null, LW = innerWidth + "x" + innerHeight;
  addEventListener("resize", function () { var k = innerWidth + "x" + innerHeight; if (k !== LW) { LW = k; LOCK = null; } });
  function fitChat(chat, qTop) {
    /* 제자리 채팅창만: 거래소 윗줄 - GAP 보다 아래로 내려오면 그만큼 세로를 줄인다 (끌어서 띄운 창은 손대지 않음) */
    if (chat.classList.contains("cw-float") || chat.classList.contains("cw-min")) {
      /* 띄운 창은 채팅창(chatwin.js)이 정한 크기 그대로 — 줄였던 값은 걷는다 */
      if (CH !== null) { CH = null; chat.style.removeProperty("max-height"); if (chat.classList.contains("cw-float")) { var hv = chat.style.getPropertyValue("height"); chat.style.removeProperty("height"); if (hv) chat.style.height = hv; } else chat.style.removeProperty("height"); }
      return;
    }
    /* (2027-01-01) 예전에는 줄이기만 하고 다시 늘리지 않아서, 화면을 열 때 잠깐 짧았던 틀에 맞춰 채팅창이 최소(260)로 줄어든 채 남았다.
       이제 매번 줄이기 전 길이를 다시 재서(같은 프레임 안이라 깜빡임 없음) 거래소 윗줄까지 맞춘다 — 공간이 나면 도로 늘어난다 */
    if (CH !== null) {
      var r0 = chat.getBoundingClientRect();
      var av = Math.round(qTop - GAP - r0.top);
      if (Math.abs(av - CH) <= 1 || (CH <= CHAT_MIN && av <= CHAT_MIN)) return;   /* 그대로면 손대지 않음 (채팅 스크롤을 건드리지 않게) */
      if (av > CH) { chat.style.removeProperty("height"); chat.style.removeProperty("max-height"); }   /* 늘릴 공간이 생겼으면 원래 길이를 다시 잰다 */
    }
    var r = chat.getBoundingClientRect(), over = r.bottom - (qTop - GAP), h = over > 1 ? Math.max(CHAT_MIN, Math.round(r.height - over)) : null;
    CH = h;
    if (h !== null) { chat.style.setProperty("height", h + "px", "important"); chat.style.setProperty("max-height", h + "px", "important"); }
  }
  var CLOCK = null;
  function place() {
    var chat = document.getElementById("chat"), main = document.getElementById("main"), b = B();
    var col = chat && chat.parentElement;
    var ok = chat && col && b.token;
    if (!ok) { if (shown) { box.classList.remove("on"); shown = false; } return; }
    if (innerWidth < 700) {
      if (box.previousElementSibling !== chat) col.insertBefore(box, chat.nextSibling);
      if (!box.classList.contains("qx-mob")) { box.classList.add("qx-mob"); box.style.top = ""; LOCK = null; }
      if (CH !== null) { CH = null; chat.style.removeProperty("height"); chat.style.removeProperty("max-height"); }
      box.querySelector(".ls").style.height = ROWS * 60 + "px";
      if (!shown) { box.classList.add("on"); shown = true; if (!X || Date.now() - lastLoad > POLL) load(); else draw(); }
      return;
    }
    if (box.classList.contains("qx-mob")) box.classList.remove("qx-mob");
    if (!main || !main.getClientRects().length) { if (shown) { box.classList.remove("on"); shown = false; } return; }
    if (box.parentNode !== col) { col.appendChild(box); if (getComputedStyle(col).position === "static") col.style.position = "relative"; }
    box.querySelector(".ls").style.height = ROWS * ROW_H + "px";
    /* (2026-12-31) 운영자 요청: 아래 끝 = 왼쪽 「접속중인 멤버」 칸(#members) 아래 끝 (없으면 가운데 큰 틀) */
    /* (2026-12-31) 왜쪽 「의뢰 진행」을 접으면 멤버 칸이 올라가도 거래소는 그대로 — 멤버 칸을 따라가지 않고,
       가운데 큰 틀 아래 끝에서 멤버 칸 자리(펼친 때)만큼 위 = 틀 아래 장식 줄 (19px) */
    var cr = col.getBoundingClientRect(), mb = main.getBoundingClientRect().bottom - 19;
    /* (2026-12-31) 왜쪽 칸이 가장 길 때는 「의뢰 진행」을 접으면 한 줄 전체가 짧아져 큰 틀도 짧아진다 → 거래소가 올라가고 채팅창도 줄었다.
       줄 안에서 가장 아래로 갔던 자리를 기억해 두고 위로는 안 올라간다 (창 크기가 바뀜 때만 다시 잰다) */
    var want = Math.round(mb - cr.top - HQX);
    /* (2027-01-01) 예전에는 「가장 아래로 갔던 자리」를 계속 기억해서, 화면을 열 때 잠깐 길었던 틀에 맞춰 거래소가 아래로 처져 있었다.
       이제 「의뢰 진행」을 펼쳤을 때는 늘 지금 줄에 맞추고, 접었을 때만 펼친 때의 자리보다 위로 안 올라간다 */
    var folded = false; try { folded = localStorage.getItem("libido_todo_open") === "0"; } catch (e) {}
    if (!folded || LOCK === null) LOCK = want; else if (want > LOCK) LOCK = want;
    /* (2027-01-02) 운영자 요청: 게시판에서 댓글을 펼치면 가운데 틀이 길어져 거래소가 아래로 내려가던 것 —
       댓글이 하나라도 펼쳐져 있으면 펼치기 전 자리(CLOCK)에 그대로 둔다. 모두 접으면 다시 지금 줄에 맞춘다 */
    var openC = false; try { openC = [].some.call(document.querySelectorAll("#main .ctoggle"), function (x) { return /접기/.test(x.textContent); }); } catch (e) {}
    if (openC && CLOCK !== null) LOCK = Math.min(LOCK, CLOCK); else CLOCK = LOCK;
    mb = cr.top + LOCK + HQX;
    var top = Math.round(mb - cr.top - HQX);
    if (box.style.top !== top + "px") box.style.top = top + "px";
    fitChat(chat, cr.top + top);
    if (!shown) { box.classList.add("on"); shown = true; if (!X || Date.now() - lastLoad > POLL) load(); else draw(); }
  }
  setInterval(place, 1000); addEventListener("resize", place);
  setInterval(function () { if (shown && !document.hidden && !BUSY) load(); }, POLL);
  document.addEventListener("visibilitychange", function () { if (!document.hidden && shown) load(); });
  /* 큰 거래소에서 사고팔면 바로 맞춘다 */
  var of = window.fetch;
  window.fetch = function (u) { var pr = of.apply(this, arguments); try { if (/_mutate\/market(%3A|:)ex/.test(String((u && u.url) || u || ""))) pr.then(function () { setTimeout(function () { if (shown) load(); }, 300); }, function () {}); } catch (e) {} return pr; };
  window.LibidoQuickEx = { reload: load };
})();
