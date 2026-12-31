/* (2026-12-31) 1:1 대화 기록 줄 · 방 구경을 가운데 칸에서 — 미리보기(app.html?pv=1)를 거쳐 모두에게 켰다.
   끄기: 주소에 ?pv=0 을 붙이면 그 화면에서만 꺼진다 · 아주 되돌리려면 avatar.js 목록에서 pvplus.js 를 빼면 된다
   ① 1:1 대화: 대화를 열어도 위쪽에 「← 목록」과 지난 대화 상대 닉네임 줄이 남는다 → 누르면 그 사람과의 이전 대화
   ② 방 구경하기: 새 창 대신 메인 화면 가운데 칸에 「○○님의 방」으로 열린다 · 「○○님의 방에 도착했어요.」 알림 */
(function () {
  "use strict";
  var on = true; try { on = !/[?&]pv=0/.test(location.search); } catch (e) {}
  if (!on) return;
  function B() { return window.__LIBIDO_BOOT || {}; }
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var css = document.createElement("style");
  css.textContent =
    "#pv-pmbar{display:flex;gap:6px;align-items:center;overflow-x:auto;padding:6px 4px 8px;border-bottom:1px solid #4a2630;margin-bottom:4px;scrollbar-width:thin}" +
    "#pv-pmbar[hidden]{display:none!important}" +
    /* (2026-12-31) 운영자 요청: 대화창 위 「← 목록 · 닉네임」 줄은 숨김 (목록은 [1:1] 탭으로) · 채팅창 기본 높이 340 → 570px (끌어서 옮긴 창은 그 크기 그대로) */
    "#pv-pmbar{display:none!important}" +
    /* (2026-12-31) 운영자 요청: 1:1 목록 위 「지난 1:1 대화 N명 · 닉네임을 누르면…」 안내 줄도 숨김 */
    "#pv-pmhd{display:none!important}" +
    "@media (min-width:900px){#chat:not(.cw-float){height:570px!important}}" +
    "#pv-pmbar button{flex:none;display:flex;align-items:center;gap:6px;min-height:32px;padding:4px 10px 4px 4px;border-radius:16px;border:1px solid #5a3440;background:#1c1016;color:#e8d8c8;font:inherit;font-size:12px;cursor:pointer;white-space:nowrap}" +
    "#pv-pmbar button.on{background:#5a1a2a;border-color:#d8a860;color:#fff}" +
    "#pv-pmbar button:hover{border-color:#d8a860}" +
    "#pv-pmbar .bk{padding:4px 10px;font-weight:700}" +
    "#pv-pmbar i{display:block;width:24px;height:24px;border-radius:50%;overflow:hidden;background:#2a1820 center/cover no-repeat;image-rendering:pixelated}" +
    "#pv-pmbar .nw{width:7px;height:7px;border-radius:50%;background:#e04a5a;display:inline-block}" +
    "#pv-pmhd{font-size:12px;color:#c8a878;padding:4px 6px 6px;letter-spacing:.5px}" +
    ".pv-toast{position:fixed;left:50%;top:44%;transform:translateX(-50%);z-index:99999;background:#1a0e14f2;color:#f3e2c0;border:1px solid #b88a4a;padding:10px 18px;border-radius:8px;font-size:15px;box-shadow:0 6px 24px #000a;transition:opacity .4s}" +
    /* (2026-12-31) 운영자 요청: 남의 방에 도착하면 방 그림이 작아지던 것 — 이 제목 줄 높이만큼 남는 자리가 줄어서였다.
       방 위 막대(.lr-who)에 「○○ 님의 방」이 있고 「도착했어요」는 알림으로 뜨니 제목 줄은 숨긴다 → 내 마이룸과 같은 크기 */
    "section[data-pv-room] .pv-head{display:none!important}" +
    "section[data-pv-room] .pv-title{margin:0;font:700 22px/1.2 'HeirofLightBold','Nanum Myeongjo',serif;color:#f0dcae;letter-spacing:2px;text-shadow:0 2px 0 #3a0a14}" +
    "section[data-pv-room] .pv-arrive{margin:4px 0 0;font-size:13px;color:#c8a878}" +
    "section[data-pv-room] .lr-who{display:none}" +
    /* 좁은 화면: 방 그림이 가운데 칸 밖으로 샐어 나가지 않게 */
    "@media(max-width:899px){section[data-pv-room],section[data-pv-room] .lroom{max-width:100%;min-width:0;overflow:hidden}section[data-pv-room] .lroom{grid-template-columns:minmax(0,1fr)!important}section[data-pv-room] .lroom *{min-width:0;max-width:100%}section[data-pv-room] .lr-cv,section[data-pv-room] .lr-cv.lr-lock{width:100%!important;max-width:100%!important;height:auto!important}}";
  document.head.appendChild(css);
  function toast(t) { var d = document.createElement("div"); d.className = "pv-toast"; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.style.opacity = "0"; }, 2400); setTimeout(function () { d.remove(); }, 2900); }

  /* ---------- ① 1:1 대화 기록 줄 ---------- */
  var LIST = [], seen = {}, lastQ = 0;
  function loadList() {
    var b = B(); if (!b.naru || Date.now() - lastQ < 4000) return; lastQ = Date.now();
    b.naru.query("game:chatList", { token: b.token }).then(function (r) { LIST = r || []; paint(); }, function () {});
  }
  function avOf(peer) { var r = $("#pm-list [data-peer='" + String(peer).replace(/'/g, "") + "'] .av"); return r ? r.innerHTML : ""; }
  function curPeer() { var h = $("#log .pmhead"); return h ? h.textContent.replace(/ 님과의 대화$/, "") : null; }
  function paint() {
    var log = document.getElementById("log"); if (!log) return;
    var bar = document.getElementById("pv-pmbar");
    if (!bar) { bar = document.createElement("div"); bar.id = "pv-pmbar"; log.parentNode.insertBefore(bar, log); bar.addEventListener("click", click); }
    var pmTab = $("#t1") && $("#t1").classList.contains("on"), nick = curPeer();
    bar.hidden = !(pmTab && nick);
    var hd = document.getElementById("pv-pmhd"), pl = document.getElementById("pm-list");
    if (pl && !hd) { hd = document.createElement("div"); hd.id = "pv-pmhd"; pl.parentNode.insertBefore(hd, pl); }
    if (hd) { hd.hidden = !(pmTab && !nick && LIST.length); hd.textContent = "지난 1:1 대화 " + LIST.length + "명 · 닉네임을 누르면 이전 대화를 볼 수 있어요"; }
    if (bar.hidden) return;
    var key = nick + "|" + LIST.map(function (x) { return x.peer + ":" + x.id; }).join(",");
    if (bar.dataset.k === key) return; bar.dataset.k = key;
    bar.innerHTML = "<button type='button' class='bk' data-pv-back>← 목록</button>" + LIST.map(function (x) {
      var me = x.nick === nick, nw = !me && seen[x.peer] != null && seen[x.peer] !== x.id;
      return "<button type='button' data-pv-peer='" + esc(x.peer) + "' class='" + (me ? "on" : "") + "' title='" + esc(x.nick) + "님과의 이전 대화'><i>" + avOf(x.peer) + "</i>" + esc(x.nick) + (nw ? " <span class='nw'></span>" : "") + "</button>";
    }).join("");
    LIST.forEach(function (x) { if (x.nick === nick || seen[x.peer] == null) seen[x.peer] = x.id; });
    var o = bar.querySelector(".on"); if (o) o.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  function click(e) {
    if (e.target.closest("[data-pv-back]")) { $("#t1").click(); return; }
    var b = e.target.closest("[data-pv-peer]"); if (!b) return;
    var row = $("#pm-list [data-peer='" + b.getAttribute("data-pv-peer").replace(/'/g, "") + "']"); if (row) row.click();
  }
  setInterval(function () { if ($("#t1") && $("#t1").classList.contains("on")) loadList(); paint(); }, 700);

  /* ---------- ② 방 구경하기 → 가운데 칸 ---------- */
  function mountRoom(ov) {
    var win = ov.querySelector(".lr-win"), label = win && win.getAttribute("aria-label") || "";
    if (!/ 님의 방$/.test(label)) return;
    var host = win.querySelector(":scope > .lroom"); if (!host) return;
    var nick = label.replace(/ 님의 방$/, ""), panel = document.getElementById("panel"), feed = document.getElementById("feed");
    if (!panel) return;
    ov.remove();
    var old = panel.querySelector("section[data-pv-room]"); if (old && old.__back) old.__back(true);
    var st = { feed: feed ? feed.hidden : true, panel: panel.hidden, cls: panel.className, kids: [].slice.call(panel.children).map(function (c) { return [c, c.hidden]; }) };
    st.kids.forEach(function (k) { k[0].hidden = true; });
    panel.classList.remove("map-panel", "mail-panel", "quest-panel", "lqb-on"); panel.classList.add("map-room-panel");
    if (feed) feed.hidden = true; panel.hidden = false;
    var sh = document.createElement("section"); sh.className = "room-shell lroom-on"; sh.setAttribute("data-lroom", "1"); sh.setAttribute("data-pv-room", "1");
    sh.innerHTML = "<div class='pv-head'><h2 class='pv-title'>" + esc(nick) + "님의 방</h2><p class='pv-arrive'>" + esc(nick) + "님의 방에 도착했어요.</p></div>";
    sh.appendChild(host); panel.appendChild(sh);
    toast(nick + "님의 방에 도착했어요.");
    /* 휴대폰처럼 좁은 화면에서는 가운데 칸이 왼쪽 칸 아래에 있으니 방까지 내려 준다 */
    if (innerWidth < 900) setTimeout(function () { try { sh.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (e) {} }, 60);
    function back(silent) {
      sh.remove(); panel.className = st.cls;
      st.kids.forEach(function (k) { if (k[0].isConnected) k[0].hidden = k[1]; });
      panel.hidden = st.panel; if (feed) feed.hidden = st.feed;
    }
    sh.__back = back;
    sh.addEventListener("click", function (e) {
      if (e.target.closest("[data-pv-out]") || e.target.closest("[data-close]")) { e.stopPropagation(); e.preventDefault(); back(); }
    }, true);
    /* 다른 메뉴·로고를 누르면 방 칸은 치운다 */
    var mo = new MutationObserver(function () { if (!sh.isConnected) return mo.disconnect(); if (panel.hidden || [].some.call(panel.children, function (c) { return c !== sh && !c.hidden; })) { sh.remove(); mo.disconnect(); } });
    mo.observe(panel, { childList: true, attributes: true, attributeFilter: ["hidden"] });
  }
  new MutationObserver(function (ms) { ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1 && n.classList.contains("lr-ov")) setTimeout(function () { if (n.isConnected) mountRoom(n); }, 0); }); }); })
    .observe(document.body, { childList: true });
})();
