/* 종 알림 (2026-12-10)
   - 「메인화면으로 돌아가기」 띠 오른쪽에 종 도트. 누르면 알림 창이 열린다.
     · 나를 언급(@내닉네임)한 댓글, 내 글·내 댓글에 달린 답글 (본문은 앞 40자 + ...)
     · 나를 흡혈한 뱀파이어 / 나를 정화한 성직자
     · 기록 보상(보상·칭호·골드) · 의뢰 완료 보상(골드·경험치·아이템) · 숲 탐사 보상
     · (2026-12-11) 받은 의뢰의 조건을 다 채움 → [보상 받으러 가기] (의뢰소) · 도감 칸 완성(보상 안 받음) → [보상 받으러 가기] (도감)
       이 둘은 서버에 시각이 없어서, 처음 본 시각을 이 브라우저에 기억한다 (libido_bell_first)
     · 오른쪽 위 쪽지(grave.js 의 #gv-toasts)가 종·알림 창을 가리지 않게 그 아래로 내린다
   - 새 알림이 있으면 종에 빨간 숫자 (창을 열면 읽음 · 이 브라우저에 기억). 1분마다 새로 확인.
   - (2026-12-12) 창 위 분류 칸: 전체 · 댓글 · 흡혈·정화 · 의뢰 · 탐사 · 활동(2026-12-15 성경 공부·관 속 잠 완료) · 도감 · 기록 — 누르면 그 분류만 (고른 칸은 이 브라우저에 기억: libido_bell_tab)
   - 서버: queries/notice.js (notice:list) · 알림 줄을 누르면 그 글로 이동 (피드 쪽 나누기: feedpage.js) */
(function () {
  "use strict";
  var ICON = "data:image/webp;base64,UklGRvYAAABXRUJQVlA4TOoAAAAvH8AHEMegoI0k5Z6Z2f7bJB2KGklSjpnhe+tf0WnhqJEkKTnB3TKK//NCiK5q/gPT3IGhK+BekB9RB2QHZRAWhHLeZ0Xkz/FfBSubKCjLEuask9jCV7HUEchGaaO5tedlcBBJkiLt8d0zg3+px7MGqiL6PwH/xWnWzSMcqMmrtSAf+Khvj0IO8PbLg5tXehPR4MqTtzdHAzWJvBryuaK9lfFO/oCjerKzIRZ8Zu+TF3pbE1Hgxcfr5HnhQGciAty80ltMVmopQE0nJCKoFrO9OgU1Mf6ysOCmlqaFfyMshQZIuPl+CuCuWwA=";
  var KEY = "libido_bell_seen", FK = "libido_bell_first", srv = [], ready = [], cdx = [], cdxAt = 0, items = [], seen = 0, btn = null, pnl = null, badge = null, SZ = 44;
  try { seen = Number(localStorage.getItem(KEY)) || 0; } catch (e) {}
  /* (2026-12-23) 확인한 알림은 24시간 뒤 사라진다 — 분류 칸(댓글·흡혈·정화·의뢰·탐사·활동·도감·기록)을 눌러 본 뒤
     다른 칸으로 옮기거나 창을 닫으면, 그 칸의 알림이 「확인함」이 된다 → 흐리게 보이고 종 숫자에서 빠지며, 확인하고 GONE(24시간) 뒤 목록에서 빠진다.
     (2026-12-31) [전체] 칸에서 본 것도 확인함이 된다. 공지와 [보상 받으러 가기] 알림(의뢰 완료 · 도감 완성)은 사라지지 않는다
     확인한 시각 = 이 브라우저에 기억 (libido_bell_read = {"알림 열쇠":시각,...}, 15일 지난 것은 정리)
     (예전 libido_bell_hide = 칸마다 지운 시각 — 그 전에 지운 알림은 계속 안 보이게 읽기만 한다) */
  var GONE = 24 * 3600000, RK = "libido_bell_read", RD = {}, H = {}, all = [], VIEW = null;
  try { var hv = JSON.parse(localStorage.getItem("libido_bell_hide") || "{}"); H = typeof hv === "number" ? { __all: hv } : (hv && typeof hv === "object" ? hv : {}); } catch (e) { H = {}; }
  try { RD = JSON.parse(localStorage.getItem(RK) || "{}") || {}; } catch (e) { RD = {}; }
  function stay(i) { return i.k === "notice" || i.k === "qready" || i.k === "codex"; }
  function tabOf(i) { for (var x = 1; x < TABS.length; x++) if ((TABS[x][2] || []).indexOf(i.k) >= 0) return TABS[x][0]; return "etc"; }
  function ikey(i) { return [i.k, i.ts, i.nick || "", i.post || "", i.id || "", i.title || ""].join("|"); }
  function readAt(i) { return Number(RD[ikey(i)]) || 0; }
  /* (2027-01-02) 버그문의: 알림 하나만 눌러 봤는데 창을 닫으면 나머지 댓글 알림까지 모두 「확인함」이 됐다 → 어느 글에 답글이 달렸는지 놓침
     댓글·언급(ment·reply)은 그 알림을 직접 누르거나 [댓글 모두 확인]을 눌러야만 확인함이 된다. 다른 알림은 예전처럼 칸을 보고 떠나면 확인함 */
  function one(i) { return i.k === "ment" || i.k === "reply"; }
  function mark(list) { var now = Date.now(); list.forEach(function (i) { if (!readAt(i)) RD[ikey(i)] = now; }); try { localStorage.setItem(RK, JSON.stringify(RD)); } catch (e) {} }
  function keep(i) {
    if (stay(i)) return true;
    var t = tabOf(i); if (i.ts <= Math.max(Number(H[t]) || 0, Number(H.__all) || 0)) return false;
    var r = readAt(i); return !r || Date.now() - r < GONE;
  }
  /* 보고 있던 분류 칸을 떠날 때: 그 칸의 알림을 「확인함」으로 */
  function leave() {
    if (!VIEW) return;
    var t = VIEW.t, now = Date.now(); VIEW = null;
    /* (2026-12-31) [전체] 칸에서 봐도 보이던 알림을 모두 「확인함」으로 (예전에는 분류 칸에서만) */
    all.forEach(function (i) { if (!stay(i) && !one(i) && (t === "all" || tabOf(i) === t) && !readAt(i)) RD[ikey(i)] = now; });
    for (var k in RD) if (now - RD[k] > 15 * 86400000) delete RD[k];
    try { localStorage.setItem(RK, JSON.stringify(RD)); } catch (e) {}
    items = all.filter(keep); paint();
  }
  var TABS = [["all", "전체"], ["notice", "공지", ["notice"]], ["cmt", "댓글", ["ment", "reply"]], ["act", "흡혈·정화", ["suck", "purify", "bite", "bitten"]], ["explore", "탐사", ["explore"]], ["rest", "활동", ["rest"]], ["codex", "도감", ["codex"]], ["story", "기록", ["sreward", "stitle", "sgold"]]], TK = "libido_bell_tab", TAB = "all";
  try { TAB = localStorage.getItem(TK) || "all"; } catch (e) {}
  /* (2026-12-30) [의뢰] 칸은 뺐다 — 진행 중인 의뢰는 왼쪽 「의뢰 진행」 상자(game/plus.js)에 있다. 의뢰 완료 알림은 [전체]에 그대로 (Claude) */
  if (!TABS.some(function (t) { return t[0] === TAB; })) TAB = "all";
  function inTab(i, t) { if (t === "all") return true; for (var x = 0; x < TABS.length; x++) if (TABS[x][0] === t) return (TABS[x][2] || []).indexOf(i.k) >= 0; return true; }

  var st = document.createElement("style");
  st.textContent = "#lbell{position:fixed;z-index:2147480400;width:" + SZ + "px;height:" + SZ + "px;padding:0;border:0;background:url(" + ICON + ") center/contain no-repeat;image-rendering:pixelated;cursor:pointer;filter:drop-shadow(0 2px 3px #000a)}" +
    "#lbell:hover{filter:brightness(1.25) drop-shadow(0 2px 3px #000a)}#lbell.ring{animation:lbring 1.4s ease-in-out infinite;transform-origin:50% 8%}" +
    "@keyframes lbring{0%,60%,100%{transform:rotate(0)}10%{transform:rotate(14deg)}20%{transform:rotate(-12deg)}30%{transform:rotate(9deg)}40%{transform:rotate(-6deg)}50%{transform:rotate(3deg)}}" +
    "#lbell b{position:absolute;right:-6px;top:-4px;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:9px;background:#c0344a;color:#fff;border:1px solid #2a0a10;font:700 11px/16px 'Nanum Myeongjo',sans-serif;text-align:center}" +
    "#lbpnl{position:fixed;z-index:2147480500;width:min(350px,calc(100vw - 16px));max-height:min(480px,70vh);overflow:auto;background:#110d17;border:1px solid #b58a55;box-shadow:inset 0 0 0 3px #0a0710,0 8px 24px #000c;color:#e8dde6;font:13px/1.5 'Nanum Myeongjo',serif}" +
    "#lbpnl .hd{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-bottom:1px solid #493044;color:#d9b86a;font-weight:700;font-size:14px}" +
    "#lbpnl .hd button{background:none;border:0;color:#c5a9b6;cursor:pointer;font:inherit}" +
    "#lbpnl .it .go{display:inline-block;margin-top:6px;padding:4px 10px;background:#7a1f2c;color:#fff3d6;border:1px solid #2a1410;box-shadow:inset 0 0 0 1px #c4604a;font:700 12px 'Nanum Myeongjo',serif;cursor:pointer}#lbpnl .it .go:hover{filter:brightness(1.2)}" +
    "#lbpnl .it{display:block;box-sizing:border-box;width:100%;text-align:left;padding:9px 12px;background:transparent;border:0;border-bottom:1px solid #2a1d2d;color:inherit;font:inherit;cursor:pointer}" +
    "#lbpnl .it:hover{background:#211321}#lbpnl .it.new{background:#1d1020}#lbpnl .it.new b:before{content:'● ';color:#c35a70;font-size:9px}" +
    "#lbpnl .it b{color:#e6c9a0}#lbpnl .it q{display:block;margin-top:3px;color:#b7a5b3;quotes:none;overflow-wrap:anywhere}#lbpnl .it small{display:block;margin-top:2px;color:#8d7b8a;font-size:11px}" +
    "#lbpnl .tb{display:flex;flex-wrap:wrap;gap:4px;padding:8px 10px;border-bottom:1px solid #2a1d2d;position:sticky;top:0;background:#110d17;z-index:1}" +
    "#lbpnl .tb button{padding:3px 8px;background:#1d1020;border:1px solid #493044;color:#c5a9b6;font:12px 'Nanum Myeongjo',serif;cursor:pointer}#lbpnl .tb button:hover{filter:brightness(1.25)}" +
    "#lbpnl .tb button.on{background:#7a1f2c;border-color:#c4604a;color:#fff3d6;font-weight:700}#lbpnl .tb button i{font-style:normal;margin-left:3px;color:#e6c9a0;font-size:11px}#lbpnl .tb button.on i{color:#fff3d6}" +
    "#lbpnl .em{padding:26px 12px;text-align:center;color:#8d7b8a}#lbpnl .it.rd{opacity:.5}#lbpnl .it.rd:hover{opacity:.8}";
  (document.head || document.documentElement).appendChild(st);

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function ago(ts) {
    var d = Math.max(0, Date.now() - ts), m = Math.floor(d / 60000);
    if (m < 1) return "방금"; if (m < 60) return m + "분 전";
    var h = Math.floor(m / 60); if (h < 24) return h + "시간 전";
    return Math.floor(h / 24) + "일 전";
  }
  /* 종의 숫자 = 아직 분류 칸에서 확인하지 않은 알림 + 새 공지·보상 알림 */
  function left(r) { var m = Math.max(1, Math.ceil((r + GONE - Date.now()) / 60000)); return m >= 60 ? Math.ceil(m / 60) + "시간 뒤 사라져요" : m + "분 뒤 사라져요"; }
  function unread() { return items.filter(function (i) { return stay(i) ? i.ts > seen : !readAt(i); }).length; }

  function paint() {
    if (!btn) return;
    var n = unread();
    badge.textContent = n > 9 ? "9+" : String(n); badge.style.display = n ? "" : "none";
    btn.classList.toggle("ring", n > 0);
    btn.title = n ? "새 알림 " + n + "개" : "알림";
  }

  function place() {
    var band = document.getElementById("band");
    if (!btn || !band) return;
    var r = band.getBoundingClientRect(), vis = r.width > 0 && r.height > 0 && getComputedStyle(band).visibility !== "hidden";
    btn.style.display = vis ? "" : "none";
    var tb = document.getElementById("gv-toasts");
    if (!vis) { if (tb) tb.style.top = ""; close(); return; }
    var top = r.top + (r.height - SZ) / 2, left = r.right + 14;
    if (left + SZ > innerWidth - 4) left = r.right - SZ - 8;   /* 오른쪽 여백이 없으면 띠 안쪽 오른쪽 끝에 */
    var bo = window.__LIBIDO_BELL_OFF; if (bo) { left = Math.max(4, Math.min(innerWidth - SZ - 4, left + (Number(bo.x) || 0))); top = Math.max(4, top + (Number(bo.y) || 0)); }   /* (2026-12-15) 운영진이 옮긴 위치 (homelogo.js) */
    btn.style.top = Math.round(top) + "px"; btn.style.left = Math.round(left) + "px";
    if (pnl) {
      var w = pnl.offsetWidth || 350;
      pnl.style.top = Math.round(top + SZ + 6) + "px";
      pnl.style.left = Math.max(8, Math.min(innerWidth - w - 8, Math.round(left + SZ - w))) + "px";
    }
    /* 오른쪽 위 쪽지 묶음을 종(열려 있으면 알림 창) 아래로 */
    if (tb) { var yb = pnl ? pnl.getBoundingClientRect().bottom : top + SZ; tb.style.top = Math.max(70, Math.round(yb + 8)) + "px"; }
  }

  function text(i) {
    if (i.k === "notice") return (i.kind === "patch" ? "🛠 <b>[패치]</b> " : "📢 <b>[공지]</b> ") + "<b>" + esc(i.title) + "</b>" + (i.body ? "<q style='white-space:pre-wrap'>" + esc(i.body) + "</q>" : "") + (ADM() ? "<button type='button' class='go' data-ndel='" + esc(i.nid) + "'>삭제</button>" : "");
    if (i.k === "ment") return "<b>" + esc(i.nick) + "</b>님이 나를 언급했어요<q>" + esc(i.text) + "</q>";
    if (i.k === "reply") return "<b>" + esc(i.nick) + "</b>님이 답글을 남겼어요<q>" + esc(i.text) + "</q>";
    if (i.k === "sreward") return "📜 기록을 끝까지 읽어 <b>보상</b>을 받았어요<q>칭호 「" + esc(i.title) + "」 · " + esc(i.gold) + " 골드</q>";
    if (i.k === "stitle") return "🏅 칭호 <b>「" + esc(i.title) + "」</b>을(를) 받았어요";
    if (i.k === "sgold") return "💰 <b>" + esc(i.gold) + " 골드</b>를 받았어요";
    if (i.k === "quest") { var rw = []; if (i.gold) rw.push(i.gold + " 골드"); if (i.exp) rw.push("경험치 " + i.exp); (i.items || []).forEach(function (x) { rw.push(x[0] + " ×" + x[1]); }); return "📋 의뢰 <b>「" + esc(i.title) + "」</b> 완료 보상을 받았어요" + (rw.length ? "<q>" + esc(rw.join(" · ")) + "</q>" : ""); }
    if (i.k === "explore") { var ex = []; (i.items || []).forEach(function (x) { ex.push(x[0] + " ×" + x[1]); }); if (i.exp) ex.push("경험치 " + i.exp); return "🌲 숲 탐사" + (i.title ? " <b>「" + esc(i.title) + "」</b>" : "") + " 보상을 받았어요" + (ex.length ? "<q>" + esc(ex.join(" · ")) + "</q>" : ""); }
    if (i.k === "rest") { var st = i.kind === "coffin" ? "⚰" : "📖", g = [], gt = i.got || {}; for (var gk in gt) if (gt[gk]) g.push(gk + " " + (gt[gk] > 0 ? "+" : "") + gt[gk]); return st + " <b>" + esc(i.title || (i.kind === "coffin" ? "관 속 잠" : "성경 공부")) + "</b>" + (i.kind === "coffin" ? "을" : "를") + " 완료했어요" + (g.length ? "<q>" + esc(g.join(" · ")) + "</q>" : ""); }
    if (i.k === "qready") return "📋 의뢰소에 의뢰를 완료했어요!<q>「" + esc(i.title) + "」 — 완료 보고를 하면 보상을 받아요</q><button type='button' class='go' data-go='quest'>보상 받으러 가기</button>";
    if (i.k === "codex") return "📖 도감 칸 하나가 완성됐어요!<q>「" + esc(i.title) + "」</q><button type='button' class='go' data-go='codex' data-id='" + esc(i.cid) + "'>보상 받으러 가기</button>";
    if (i.k === "bite") return "🩸 흡혈을 참지 못하고 <b>" + esc(i.nick) + "</b>님을 흡혈했어요" + (i.dmg ? "<q>상대 혈액 −" + esc(i.dmg) + "</q>" : "");
    if (i.k === "bitten") return "🩸 뱀파이어 <b>" + esc(i.nick) + "</b>님이 흡혈을 참지 못하고 나를 흡혈했어요" + (i.dmg ? "<q>혈액 −" + esc(i.dmg) + "</q>" : "");
    if (i.k === "suck") return "🩸 <b>" + esc(i.nick) + "</b>님이 나를 흡혈했어요";
    return "✝ <b>" + esc(i.nick) + "</b>님이 나를 정화했어요";
  }
  function icon(i) { return i.k === "ment" ? "💬 " : i.k === "reply" ? "↩ " : ""; }

  /* (2026-12-23) 알림 [의뢰] 칸 맨 위: 지금 받은(진행 중인) 의뢰와 완료 조건을 얼마나 채웠는지 (서버 quest:list 의 conds) */
  var QST = null, qAt = 0;
  (function () {
    var s = document.createElement("style");
    s.textContent = "#lbpnl .qs{padding:10px 12px;border-bottom:1px solid #493044;background:#150f1c}#lbpnl .qh{color:#d9b86a;font-weight:700;margin-bottom:6px}" +
      "#lbpnl .qe{color:#8d7b8a;font-size:12px}#lbpnl .qc{margin:8px 0 2px;padding:8px 10px;border:1px solid #3a2738;background:#1b1222}#lbpnl .qc.ok{border-color:#b58a55;box-shadow:inset 0 0 0 1px #5c3f20}" +
      "#lbpnl .qt b{color:#e6c9a0}#lbpnl .qt small{margin-left:6px;color:#8d7b8a;font-size:11px}" +
      "#lbpnl .qb{height:6px;margin:6px 0 3px;background:#2a1d2d;border:1px solid #3a2738}#lbpnl .qb span{display:block;height:100%;background:linear-gradient(90deg,#7a1f2c,#c4604a)}#lbpnl .qc.ok .qb span{background:linear-gradient(90deg,#8a6a2a,#e0b45a)}" +
      "#lbpnl .qn{font-size:12px;color:#c5a9b6}#lbpnl .qc.ok .qn{color:#ffe2a0;font-weight:700}" +
      "#lbpnl .qc ul{margin:5px 0 0;padding:0;list-style:none;font-size:12px}#lbpnl .qc li{padding:1px 0;color:#b7a5b3}#lbpnl .qc li.y{color:#9fd08a}#lbpnl .qc li.n{color:#d08a8a}#lbpnl .qc li i{color:#8d7b8a;font-style:normal}" +
      "#lbpnl .qs .go{display:inline-block;margin-top:6px;padding:4px 10px;background:#7a1f2c;color:#fff3d6;border:1px solid #2a1410;box-shadow:inset 0 0 0 1px #c4604a;font:700 12px 'Nanum Myeongjo',serif;cursor:pointer}";
    document.head.appendChild(s);
  })();
  function qkey(L) { return JSON.stringify((L || []).map(function (q) { return [q.id, q.ok, (q.conds || []).map(function (c) { return [c.ok, c.now]; })]; })); }
  function loadQ() {
    var b = window.__LIBIDO_BOOT; if (!b || !b.naru || !b.token) return;
    if (Date.now() - qAt < 5000) return; qAt = Date.now();
    b.naru.query("quest:list", { token: b.token }).then(function (r) {
      var nq = ((r && r.quests) || []).filter(function (q) { return q.st === "on"; }), ch = QST === null || qkey(nq) !== qkey(QST);
      QST = nq; if (pnl && TAB === "quest" && ch) open();
    }).catch(function () { if (QST === null) { QST = []; if (pnl && TAB === "quest") open(); } });
  }
  function qsec() {
    if (QST === null) return "<div class='qs'><div class='qh'>📋 진행 중인 의뢰</div><div class='qe'>불러오는 중…</div></div>";
    if (!QST.length) return "<div class='qs'><div class='qh'>📋 진행 중인 의뢰</div><div class='qe'>지금 받은 의뢰가 없어요. 의뢰소에서 의뢰를 받아 보세요.</div><button type='button' class='go' data-go='quest'>의뢰소로 가기</button></div>";
    return "<div class='qs'><div class='qh'>📋 진행 중인 의뢰 " + QST.length + "개</div>" + QST.map(function (q) {
      var cs = q.conds || [], n = cs.filter(function (c) { return c.ok; }).length, t = cs.length, pct = t ? Math.round(n / t * 100) : 100;
      return "<div class='qc" + (q.ok ? " ok" : "") + "'><div class='qt'><b>「" + esc(q.title) + "」</b><small>" + esc(q.kind || "") + (q.tname && String(q.kind || "").indexOf(q.tname) < 0 ? " · " + esc(q.tname) : "") + "</small></div>" +
        "<div class='qb'><span style='width:" + pct + "%'></span></div><div class='qn'>조건 " + n + " / " + t + " 달성 (" + pct + "%)" + (q.ok ? " — 완료 보고를 할 수 있어요!" : "") + "</div>" +
        "<ul>" + cs.map(function (c) { return "<li class='" + (c.ok ? "y" : "n") + "'>" + (c.ok ? "✓ " : "✕ ") + esc(c.t) + (c.now != null && c.now !== "" ? " <i>(지금 " + esc(c.now) + ")</i>" : "") + "</li>"; }).join("") + "</ul>" +
        (q.ok ? "<button type='button' class='go' data-go='quest'>보상 받으러 가기</button>" : "") + "</div>";
    }).join("") + "</div>";
  }

  /* (2026-12-15) 공지 칸 — 운영진(관리자 모드: #libido-owner-banner)은 여기서 공지를 쓰고 지운다 (서버 notice:post · notice:del, 나루 관리자 로그인) */
  var ND = { kind: "notice", title: "", body: "" }, NP = null;
  function ADM() { return !!document.getElementById("libido-owner-banner"); }
  function adminNaru() { if (!NP) NP = import("https://sdk.naru.pub/sdk/1.2.0/naru.js").then(function (m) { return m.createNaru({ site: "444" }); }); return NP; }
  function adminDo(name, args, ok) {
    adminNaru().then(function (n) { return n.auth.session().then(function (S) { if (!S) { alert("관리자 로그인 화면으로 이동해요. (로그인 뒤 다시 해 주세요)"); return n.auth.signIn({ collections: ["site", "maplayout"] }); } return S.mutate(name, args).then(function () { ok(); load(); }); }); })
      .catch(function (x) { alert("⚠ " + ((x && x.message) || "하지 못했어요")); });
  }
  function nform() {
    return "<div class='nf' style='padding:10px 12px;border-bottom:1px solid #493044;display:grid;gap:6px;background:#1a1020'><b style='color:#ffe2a0'>📢 공지 쓰기 (운영진)</b>" +
      "<select data-nk style='font:inherit;background:#241823;color:#efe3d6;border:1px solid #4a3442;padding:4px'><option value='notice'" + (ND.kind === "notice" ? " selected" : "") + ">공지</option><option value='patch'" + (ND.kind === "patch" ? " selected" : "") + ">패치</option></select>" +
      "<input data-nt maxlength='60' placeholder='제목' value='" + esc(ND.title) + "' style='font:inherit;background:#241823;color:#efe3d6;border:1px solid #4a3442;padding:5px'>" +
      "<textarea data-nb maxlength='2000' rows='5' placeholder='내용 (줄바꿈 가능)' style='font:inherit;background:#241823;color:#efe3d6;border:1px solid #4a3442;padding:5px;resize:vertical'>" + esc(ND.body) + "</textarea>" +
      "<button type='button' data-npost style='justify-self:end;padding:4px 12px;background:#7a1f2c;color:#fff3d6;border:1px solid #2a1410;cursor:pointer;font:700 12px serif'>모두에게 올리기</button></div>";
  }
  function shut() { if (pnl) { pnl.remove(); pnl = null; } }
  function close() {
    if (!pnl) return;
    shut(); leave();
  }
  /* (2026-12-30) 도트 아이콘 칸 (ui/pxi.png · game/pxi.js) */
  function pxi(n) { var P = window.LibidoPxi, src = P && P.src || "ui/pxi.png?v=3"; return "<span class='px' aria-hidden='true' style='background-image:url(" + src + ");background-position:" + (n / 69 * 100) + "% 0'></span>"; }
  var CXBUSY = false;
  function claimAll() {
    var C = window.LibidoCraft; if (CXBUSY || !C || !C.claimAll) return;
    CXBUSY = true; if (pnl) open();
    C.claimAll().then(function (r) { CXBUSY = false; cdx = []; merge(); loadCodex(true); bnote(r && r.n ? "📖 도감 보상 " + r.n + "개를 받았어요! 골드 +" + (r.gold || 0) : "받을 도감 보상이 없어요."); },
      function (x) { CXBUSY = false; if (pnl) open(); bnote("⚠ " + ((x && x.message) || "보상을 받지 못했어요.")); });
  }
  function bnote(t) { var e = document.createElement("div"); e.className = "lb-note"; e.textContent = t; document.body.appendChild(e); setTimeout(function () { e.remove(); }, 3600); }
  (function () {
    if (!document.querySelector("link[href*='galmuri']")) { var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://cdn.jsdelivr.net/npm/galmuri@2.40.3/dist/galmuri.css"; document.head.appendChild(l); }
    var s = document.createElement("style"), G = "'Galmuri11','Nanum Myeongjo',monospace";
    s.textContent = "#lbpnl{width:min(390px,calc(100vw - 16px));max-height:min(600px,78vh);overflow:hidden;display:flex;flex-direction:column;background:#140a0e;border:4px solid #3a2228;box-shadow:inset 0 0 0 2px #6b4e3a,0 8px 24px #000c;font:12px/1.55 " + G + ";color:#efe3d6}" +
      "#lbpnl .px{display:inline-block;flex:none;width:32px;height:32px;background-repeat:no-repeat;background-size:7000% 100%;image-rendering:pixelated;vertical-align:middle}" +
      "#lbpnl .hd{border:0;padding:10px 12px 8px;font:700 14px " + G + ";color:#ffe2a0}#lbpnl .hd span{display:flex;align-items:center;gap:6px}#lbpnl .hd .px{width:16px;height:16px}" +
      "#lbpnl .hd button{width:auto;height:28px;padding:0 8px;background:#24141a;border:2px solid #6b4e3a;color:#efe3d6;font:12px " + G + "}" +
      "#lbpnl .bx{flex:1;min-height:0;display:flex;padding:0 10px 10px}" +
      "#lbpnl .tb{position:static;flex:none;display:flex;flex-direction:column;flex-wrap:nowrap;gap:4px;padding:8px 0 0;border:0;background:none;overflow:auto;width:66px}" +
      "#lbpnl .tb button{position:relative;width:64px;display:flex;flex-direction:column;align-items:center;gap:1px;padding:6px 0 5px;background:#3a2228;border:2px solid #6b4e3a;border-right:0;color:#e0cfc6;font:10px/1.3 " + G + "}" +
      "#lbpnl .tb button.on{width:66px;background:#e7d6b0;color:#2a1418;font-weight:700;border-color:#6b4e3a}#lbpnl .tb button:hover{filter:brightness(1.15)}" +
      "#lbpnl .tb button i{position:absolute;top:2px;left:2px;margin:0;padding:0 3px;background:#b8324a;color:#fff;font:10px/1.4 " + G + "}#lbpnl .tb button.on i{color:#fff}" +
      "#lbpnl .pp{flex:1;min-width:0;overflow:auto;background:#e7d6b0;border:2px solid #6b4e3a;box-shadow:inset 0 0 0 3px #cdb589;padding:10px 12px 8px;color:#2a1418}" +
      "#lbpnl .ph .cmtall{float:right;font:12px 'Nanum Myeongjo',serif;padding:1px 8px;background:#3b1a22;color:#ffe2a0;border:1px solid #6b3a44;cursor:pointer}#lbpnl .ph .cmtall:hover{border-color:#d6b36a}#lbpnl .ph{padding-bottom:7px;margin-bottom:4px;border-bottom:2px solid #2a1418;font-size:13px}" +
      "#lbpnl .it{display:flex;align-items:center;gap:8px;padding:9px 2px;background:none;border:0;border-bottom:2px dashed #b89c70;color:#2a1418;font:12px/1.55 " + G + "}#lbpnl .it .tx{flex:1;min-width:0}" +
      "#lbpnl .it:hover{background:#dcc898}#lbpnl .it.new{background:none}#lbpnl .it.new b:before{content:none}#lbpnl .it.new:hover{background:#dcc898}" +
      "#lbpnl .it b{color:#2a1418}#lbpnl .it q{color:#5a3a2c}#lbpnl .it small{color:#6a4a3a;font-size:11px}#lbpnl .it .rt{color:#7a1f33;font-weight:400}#lbpnl .it.rd{opacity:.62}" +
      "#lbpnl .seal{flex:none;width:14px;height:14px;background:#8e1830;border:2px solid #5a0c18;box-shadow:inset 2px 2px 0 #c8344c}" +
      "#lbpnl .it .go,#lbpnl .qs .go{margin-top:6px;padding:5px 10px;background:#8e1830;color:#fff;border:2px solid #5a0c18;box-shadow:none;font:700 11px " + G + "}" +
      "#lbpnl .cxc{margin:8px 0 4px;padding:9px;background:#2a1418;border:2px solid #7a1f33;display:grid;gap:6px;color:#e0cfc6}#lbpnl .cxc .h{display:flex;align-items:center;gap:6px;color:#ffe2a0;font-size:12px}#lbpnl .cxc p{margin:0;font-size:11px}" +
      "#lbpnl .cxc [data-cxall]{min-height:36px;background:#8e1830;color:#fff;border:2px solid #ff9aa8;box-shadow:0 3px 0 #3a0810;font:700 12px " + G + ";cursor:pointer}#lbpnl .cxc [data-cxall]:disabled{opacity:.6;cursor:wait}" +
      "#lbpnl .cxc .cxo{justify-self:end;background:none;border:0;color:#d9b86a;font:11px " + G + ";cursor:pointer;padding:2px 0}" +
      "#lbpnl .em{color:#5a3a2c;padding:24px 8px}#lbpnl .ft{margin:8px 0 0;font-size:10px;color:#5a3a2c}#lbpnl .nf{background:#2a1418!important}" +
      ".lb-note{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:2147480600;padding:9px 14px;background:#2a1418;border:2px solid #d9b86a;color:#ffe2a0;font:12px " + G + "}";
    document.head.appendChild(s);
  })();
  function open() {
    shut();
    pnl = document.createElement("div"); pnl.id = "lbpnl";
    /* (2026-12-30) 「알림 편지함」 모양 (시안 B) — 왼쪽 책갈피 분류 칸 · 오른쪽 양피지 · 안 읽은 알림 = 빨간 봉인 · 도감 보상은 한 장으로 묶고 [모두 받기] (Claude) */
    var TIC = { all: 21, notice: 41, cmt: 7, act: 0, explore: 2, rest: 64, codex: 19, story: 3 };
    var tabs = TABS.map(function (t) { var c = items.filter(function (i) { return inTab(i, t[0]) && (stay(i) ? i.ts > seen : !readAt(i)); }).length;   /* (2027-01-02) 공지·보상 알림은 「확인함」이 없어서 칸 숫자가 안 사라졌다 → 종 숫자와 같은 규칙 (열어 본 뒤 온 것만) */ return "<button type='button' data-tab='" + t[0] + "' class='" + (t[0] === TAB ? "on" : "") + "'" + (t[0] === TAB ? " aria-pressed='true'" : "") + ">" + pxi(TIC[t[0]]) + "<span>" + t[1] + "</span>" + (c ? "<i>" + c + "</i>" : "") + "</button>"; }).join("");
    var cxs = items.filter(function (i) { return i.k === "codex"; }), fold = TAB === "all" && cxs.length > 1, shown = 0;
    var rows = items.map(function (i, n) { if (!inTab(i, TAB) || (fold && i.k === "codex")) return ""; shown++; var nw = stay(i) ? i.ts > seen : !readAt(i);
      return "<div role='button' tabindex='0' class='it" + (nw ? " new" : "") + (readAt(i) ? " rd" : "") + "' data-n='" + n + "'><div class='tx'>" + icon(i) + text(i) + "<small>" + ago(i.ts) + (readAt(i) ? " · 확인함 · " + left(readAt(i)) : "") + (RTXT[ROUTE[i.k]] && !/data-go=/.test(text(i)) ? " · <b class='rt'>" + RTXT[ROUTE[i.k]] + " ▸</b>" : "") + "</small></div>" + (nw ? "<span class='seal' aria-label='안 읽음'></span>" : "") + "</div>"; }).join("");
    var cxCard = cxs.length && (TAB === "all" || TAB === "codex") ? "<div class='cxc'><div class='h'>" + pxi(6) + "<b>도감 칸 " + cxs.length + "개 완성!</b></div><p>" + esc(cxs.slice(0, 3).map(function (i) { return i.title; }).join(" · ")) + (cxs.length > 3 ? " 외 " + (cxs.length - 3) : "") + "</p><button type='button' data-cxall" + (CXBUSY ? " disabled" : "") + ">" + (CXBUSY ? "받는 중…" : "보상 " + cxs.length + "개 모두 받기") + "</button>" + (fold ? "<button type='button' class='cxo' data-tab='codex'>하나씩 보기 ▸</button>" : "") + "</div>" : "";
    var tname = (TABS.filter(function (t) { return t[0] === TAB; })[0] || ["", "전체"])[1], cnt = items.filter(function (i) { return inTab(i, TAB); }).length;
    pnl.innerHTML = "<div class='hd'><span>" + pxi(21) + "알림 편지함</span><button type='button' data-x>닫기</button></div><div class='bx'><div class='tb'>" + tabs + "</div><div class='pp'><div class='ph'><b>" + esc(tname) + " · " + cnt + "통</b>" + ((TAB === "all" || TAB === "cmt") && items.some(function (i) { return one(i) && inTab(i, TAB) && !readAt(i); }) ? "<button type='button' class='cmtall' data-cmtall>✓ 댓글 모두 확인</button>" : "") + "</div>" + (TAB === "notice" && ADM() ? nform() : "") + (TAB === "quest" ? qsec() : "") + cxCard +
      (rows || (cxCard ? "" : "<div class='em'>" + (TAB === "all" ? "새 알림이 없어요." : TAB === "notice" ? "아직 공지가 없어요." : "이 분류의 새 알림이 없어요.") + "<br>(최근 " + (TAB === "notice" ? 30 : 14) + "일)</div>")) +
      "<p class='ft'>빨간 봉인 = 아직 안 읽은 편지 · 댓글 알림은 눌러 봐야 확인함이 돼요 · 확인한 알림은 24시간 뒤 사라져요. 공지는 남아요.</p></div></div>";
    void shown;
    document.body.appendChild(pnl); place();
    if (TAB !== "notice") VIEW = { t: TAB, at: Date.now() };
    if (TAB === "quest") loadQ();
    /* 읽음 처리 — 열어 본 시각까지 */
    var newest = items.reduce(function (m, i) { return Math.max(m, i.ts); }, seen);
    var was = seen; seen = Math.max(seen, newest, Date.now() - 1);
    try { localStorage.setItem(KEY, String(seen)); } catch (e) {}
    paint();
    pnl.addEventListener("click", function (e) {
      if (e.target.closest("[data-x]")) { close(); return; }
      if (e.target.closest(".nf")) { e.stopPropagation(); if (e.target.closest("[data-npost]")) { if (!ND.title.trim()) { alert("제목을 적어 주세요."); return; } adminDo("notice:post", { kind: ND.kind, title: ND.title, body: ND.body }, function () { ND.title = ""; ND.body = ""; }); } return; }
      var nd = e.target.closest("[data-ndel]");
      if (nd) { e.stopPropagation(); if (confirm("이 공지를 지울까요?")) adminDo("notice:del", { id: Number(nd.getAttribute("data-ndel")) }, function () {}); return; }
      if (e.target.closest("[data-cxall]")) { e.stopPropagation(); claimAll(); return; }
      if (e.target.closest("[data-cmtall]")) { e.stopPropagation(); mark(items.filter(function (i) { return one(i) && inTab(i, TAB); })); VIEW = null; open(); return; }
      var tb = e.target.closest("[data-tab]");
      if (tb) { e.stopPropagation(); if (tb.getAttribute("data-tab") === TAB) return; leave(); TAB = tb.getAttribute("data-tab"); try { localStorage.setItem(TK, TAB); } catch (x) {} open(); return; }
      var g = e.target.closest("[data-go]");
      if (g) { close(); go(g.getAttribute("data-go"), g.getAttribute("data-id")); return; }
      var b = e.target.closest("[data-n]"); if (!b) return;
      var it = items[Number(b.dataset.n)]; if (it && one(it)) mark([it]); close();
      if (it && it.post) jump(it.post); else if (it) route(it);
    });
    pnl.addEventListener("input", function (e) { var t = e.target; if (t.matches("[data-nt]")) ND.title = t.value; else if (t.matches("[data-nb]")) ND.body = t.value; else if (t.matches("[data-nk]")) ND.kind = t.value; });
    pnl.addEventListener("change", function (e) { if (e.target.matches("[data-nk]")) ND.kind = e.target.value; });
    void was;
  }

  /* [보상 받으러 가기] — 의뢰소(오른쪽 메뉴) 또는 도감 */
  /* (2026-12-30) 알림을 누르면 관련 창으로 바로 (칭호 · 의뢰소 · 가방 · 휴식 · 관계도) (Claude) */
  var ROUTE = { sreward: "title", stitle: "title", sgold: "bag", quest: "quest", qready: "quest", explore: "bag", rest: "rest", codex: "codex", bite: "rel", bitten: "rel", suck: "rel", purify: "rel" };
  var RTXT = { title: "칭호", bag: "가방", quest: "의뢰소", rest: "휴식", codex: "도감", rel: "관계도" };
  function route(i) {
    var r = ROUTE[i.k]; if (!r) return;
    if (r === "title") { if (window.LibidoCraft && window.LibidoCraft.titles) window.LibidoCraft.titles(); return; }
    if (r === "codex") { go("codex", i.cid); return; }
    if (r === "quest") { go("quest"); return; }
    if (r === "rest" && window.LibidoRest && window.LibidoRest.open) { window.LibidoRest.open(document.body, true); return; }
    var M = { bag: "가방", rel: "관계도", rest: "가방" }[r]; if (!M) return;
    var mb = document.querySelector("[data-m='" + M + "']"); if (mb && !mb.classList.contains("on")) mb.click();
  }
  function go(where, id) {
    if (where === "codex") { if (window.LibidoCraft && window.LibidoCraft.codex) window.LibidoCraft.codex(id); return; }
    var m = document.querySelector("[data-m='의뢰소']"); if (m) m.click();
  }
  /* 처음 본 시각 (서버에 시각이 없는 알림) */
  function stamp(list) {
    var F = {}; try { F = JSON.parse(localStorage.getItem(FK) || "{}") || {}; } catch (e) { F = {}; }
    var now = Date.now(), keep = {};
    list.forEach(function (i) { i.ts = Number(F[i.id]) || now; keep[i.id] = i.ts; });
    try { localStorage.setItem(FK, JSON.stringify(keep)); } catch (e) {}
    return list;
  }
  function merge() {
    var extra = stamp(ready.concat(cdx));
    /* 할 일이 남은 알림(보상 받으러 가기)은 늘 맨 위에 */
    all = extra.sort(function (a, b) { return b.ts - a.ts; }).concat(srv.slice().sort(function (a, b) { return b.ts - a.ts; }));
    items = all.filter(keep);
    paint();
    if (pnl) { var y = pnl.scrollTop; open(); pnl.scrollTop = y; }
  }
  function loadCodex(force) {
    var C = window.LibidoCraft; if (!C || !C.pending) return;
    if (!force && Date.now() - cdxAt < 300000) return; cdxAt = Date.now();
    C.pending().then(function (L) { cdx = (L || []).map(function (x) { return { k: "codex", id: "cx-" + x.id, cid: x.id, title: x.n }; }); merge(); }).catch(function () {});
  }

  function jump(postId) {
    var band = document.getElementById("band");
    var feed = document.getElementById("feed");
    if (feed && feed.hidden && band) band.click();   /* 메인(게시판)으로 */
    setTimeout(function () {
      var el = window.LibidoFeedPage ? window.LibidoFeedPage.show(postId) : null;
      if (!el) el = (document.querySelector(".ctoggle[data-post='" + postId + "']") || {}).closest ? document.querySelector(".ctoggle[data-post='" + postId + "']").closest(".post") : null;
      if (!el) return;
      var t = el.querySelector(".ctoggle");
      /* (2027-01-02) 버그문의: 댓글이 이미 펼쳐져 있으면 예전 목록 그대로라 새 답글이 안 보였다 → 접었다가 다시 펼쳐 새로 불러온다 */
      if (t && /댓글 접기/.test(t.textContent)) { t.click(); setTimeout(function () { var t2 = document.querySelector(".ctoggle[data-post='" + postId + "']"); if (t2 && /댓글 보기/.test(t2.textContent)) t2.click(); }, 60); }
      else if (t && /댓글 보기/.test(t.textContent)) t.click();
      setTimeout(function () { var e2 = document.querySelector(".ctoggle[data-post='" + postId + "']"); e2 = e2 && e2.closest(".post"); if (e2 && e2.scrollIntoView) e2.scrollIntoView({ block: "start", behavior: "smooth" }); }, 500);
    }, 150);
  }

  function load() {
    var b = window.__LIBIDO_BOOT;
    if (!b || !b.naru || !b.token) return;
    b.naru.query("notice:list", { token: b.token }).then(function (r) {
      srv = (r && r.items) || []; ready = (r && r.ready) || []; merge();
    }).catch(function () {});
    loadCodex(false);
  }

  function build() {
    btn = document.createElement("button"); btn.type = "button"; btn.id = "lbell"; btn.setAttribute("aria-label", "알림");
    badge = document.createElement("b"); badge.style.display = "none"; btn.appendChild(badge);
    btn.addEventListener("click", function (e) { e.stopPropagation(); if (pnl) close(); else { open(); cdxAt = 0; load(); } });
    document.body.appendChild(btn);
    document.addEventListener("click", function (e) { if (pnl && !pnl.contains(e.target) && !btn.contains(e.target)) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    window.addEventListener("resize", place); window.addEventListener("scroll", place, true);
    setInterval(place, 500); place(); paint();
    load(); setInterval(function () { if (!document.hidden) load(); }, 60000);
  }

  /* 로그인해서 게임 화면이 준비된 뒤에만 보인다 */
  function wait(n) {
    if (window.__LIBIDO_BOOT && window.__LIBIDO_BOOT.token && document.getElementById("band") && document.body) return build();
    if (n > 600) return;
    setTimeout(function () { wait(n + 1); }, 500);
  }
  wait(0);
})();
