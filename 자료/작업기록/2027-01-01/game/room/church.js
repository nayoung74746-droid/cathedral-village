/* 성당 안 — 지도에서 성당을 누르면 도트 성당이 나오고, 걸어 다니다 왼쪽 계단(오르간 옆)으로 가면 사제관(내 마이룸)으로 내려간다.
   (2026-12-29) 촛대 4개를 누르면 불이 켜지고 꺼진다 · 성당에 있는 모두에게 같이 보인다 (church:candle · church:candles)
   그림: church.png (Time Elements 'church expansion' 예시 지도를 1배 크기로 줄인 것), exterior.png (방 창 바깥에 흐리게 까는 성당 외벽) — 관리 콘솔 [마이룸 그림] 칸에서 올린다.
   myroom.js 의 성당 고르기 화면(.lr-choice)이 뜨면 그 자리를 이 성당 화면으로 바꾸고, 계단에 닿으면 숨겨 둔 [사제관] 버튼을 눌러 마이룸을 연다.
   마이룸의 [← 성당으로]를 누르면 다시 성당으로 돌아와 계단 옆에 선다.
   가운데 제단 문(반짝임)으로 들어가면 기도실(준비 중) 화면, [← 성당으로]를 누르면 문 앞으로 돌아온다.

   ★ 성당은 유저끼리 실시간으로 만나는 곳 (서버: _naru/mutations/church.js · _naru/queries/church.js)
   - 지금 성당에 있는 사람이 보이고 걸어 다닌다 (church:list 실시간 쿼리, 내 자리는 church:pos 로 몇 초마다 알림)
   - 아래 채팅 칸에 쓰면 내 도트 머리 위에 말풍선 (5초 뒤 스르르 사라짐). ㅋㅋ ㅠㅠ 같은 감정 표현을 쓰면 도트 표정이 바뀐다
   - 다른 사람 도트를 누르면: 이름 · 거래 · 선물 · 1:1 대화 · 흡혈(뱀파이어→성직자) · 기도(성직자→성직자) · 정화(성직자→뱀파이어)
   ★ 방 창 꽉 채우기: 성당·사제관·카타콤 방이 보이는 동안 방 창이 가운데 칸을 꽉 채우고, 그림은 브라우저 화면 높이 안에서 (아래 채팅 칸까지 함께 보이게) 최대한 커진다. [← 지도] 단추는 위 왼쪽. */
(function () {
  "use strict";
  var W = 281, H = 272;
  /* 걸을 수 있는 바닥 / 막힌 곳(오르간·의자·촛대·독서대) / 사제관 계단 / 기도실 문 — 1배 그림 기준 [x1,y1,x2,y2] */
  var FLOOR = [[76, 118, 204, 170], [58, 163, 222, 186], [12, 180, 267, 248], [58, 165, 76, 186], [204, 166, 267, 186], [124, 246, 156, 272]];
  var BLOCK = [[15, 148, 58, 212], [80, 190, 121, 224], [64, 222, 121, 248], [160, 190, 216, 248], [108, 128, 124, 150], [79, 138, 89, 165], [191, 138, 201, 165], [222, 172, 233, 196], [254, 172, 266, 196], [236, 184, 251, 212]];
  var STAIR = [58, 165, 74, 186], GATE = [128, 118, 152, 126];
  var ORGAN = [17, 140, 54, 212], LECTERN = [106, 126, 126, 152];   /* (2026-12-23) 가운데 독서대 — 누르면 방명록(book) */   /* (2026-12-23) 왼쪽 파이프오르간 — 누르면 건반(organ) */
  var START = { x: 140, y: 266 }, BACK = { x: 86, y: 178 }, GBACK = { x: 140, y: 136 };
  function inR(r, x, y) { return x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]; }
  function walk(x, y) { return FLOOR.some(function (r) { return inR(r, x, y); }) && !BLOCK.some(function (r) { return inR(r, x, y); }); }
  function free(x, y) { return walk(x - 4, y - 3) && walk(x + 4, y - 3) && walk(x - 4, y) && walk(x + 4, y); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* 그림: 관리 콘솔 [마이룸 그림] 칸에서 올린 church.png·exterior.png (maplayout/roomassets 문서). 없으면 room/church.png·room/exterior.png */
  var ART = null, DOC = null;
  function load(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { no(new Error("성당 그림이 아직 없어요. 관리자라면 관리 콘솔 [마이룸 그림] 칸에서 church.png를 올려 주세요.")); }; i.src = src; }); }
  function doc() {
    if (!DOC) DOC = import("https://sdk.naru.pub/sdk/1.1.0/naru.js").then(function (m) { return m.createNaru({ site: "444" }).collection("maplayout").get("roomassets"); })
      .then(function (d) { return (d && d.data) || {}; }).catch(function () { return {}; });
    return DOC;
  }
  function art() {
    if (ART) return ART;
    ART = doc().then(function (d) { return load(d.church || "room/church.png"); });
    ART.catch(function () { ART = null; });
    return ART;
  }
  /* 성당·사제관에 있는 동안 방 창 바깥(#panel) 배경에 성당 외벽 그림을 흐리게 깐다 (크기·위치·불투명도·흐림은 roomwin.js 에서 정함, 기본 꽉 채우기·30%·4px) */
  doc().then(function (d) { document.documentElement.style.setProperty("--ch-ext", "url(\"" + String(d.exterior || "room/exterior.png").replace(/"/g, "%22") + "\")"); });
  function outside() {
    var sh = document.querySelector(".room-shell.lroom-on"), t = sh && sh.querySelector(".room-title");
    var on = !!(sh && sh.isConnected && !sh.closest("[hidden]") && t && t.textContent.indexOf("성당") >= 0);
    document.documentElement.classList.toggle("ch-out", on);
  }
  setInterval(outside, 400);
  var DOT = '"Galmuri11","HeirofLight",monospace';
  var css = document.createElement("style");
  css.textContent = ".ch-scene{display:grid;gap:8px;align-content:start}" +
    ".ch-stage{position:relative;margin:0 auto;width:100%;max-width:843px}.ch-cv{display:block;width:100%;height:auto;image-rendering:pixelated;touch-action:none;background:#000;border-radius:3px}" +
    ".ch-ov{position:absolute;inset:0;pointer-events:none;overflow:hidden}" +
    "/* (2027-01-02) 갈무리11 은 11px 글꼴 — 9px 로 줄이면 한글이 깨져 보였다 */.ch-name{position:absolute;transform:translate(-50%,0);font:11px/1.15 " + DOT + ";-webkit-font-smoothing:none;padding:0 3px 1px;background:rgba(12,5,9,.66);border-radius:3px;z-index:4;color:#fbebcf;text-shadow:0 1px 0 #000,1px 0 0 #000,-1px 0 0 #000,0 -1px 0 #000;white-space:nowrap;pointer-events:none}" +
    ".ch-name.me{box-shadow:0 0 0 1px rgba(255,226,160,.45)}.ch-name.v{color:#ff9aa8}.ch-name.p{color:#ffe2a0}" +
    ".ch-bub{position:absolute;transform:translate(-50%,-100%);max-width:min(46%,220px);padding:4px 8px;background:#fbebcf;color:#2a1418;border:2px solid #2a1418;box-shadow:0 2px 0 #00000088;font:12px/1.4 " + DOT + ";word-break:keep-all;overflow-wrap:anywhere;text-align:center;transition:opacity .8s ease;pointer-events:none;z-index:2}" +
    ".ch-bub::after{content:'';position:absolute;left:50%;bottom:-7px;margin-left:-4px;border:4px solid transparent;border-top:5px solid #2a1418}.ch-bub.out{opacity:0}" +
    ".ch-chat{display:flex;gap:6px;align-items:center}.ch-chat input{flex:1;min-width:0;font:13px " + DOT + ";color:#efe3d6;background:#0d0911;border:1px solid #6b4e3a;border-radius:3px;padding:8px 10px}" +
    ".ch-chat input:focus{outline:2px solid #d6b36a;outline-offset:1px}.ch-chat button{font:inherit;color:#efe3d6;background:#3a1d28;border:1px solid #a27a4d;border-radius:3px;padding:7px 14px;cursor:pointer}.ch-chat button:hover{border-color:#ffe2a0}" +
    ".ch-chat .emo{padding:7px 9px}" +
    ".ch-hint{margin:0;font-size:12px;color:#a8979f;min-height:1.5em;text-align:center}.ch-hint b{color:#e8c872;font-weight:400}" +
    ".ch-menu{position:absolute;z-index:5;pointer-events:auto;min-width:150px;background:#150f1c;border:1px solid #d6b36a;box-shadow:0 8px 20px #000c;padding:4px;transform:translate(-50%,8px)}" +
    ".ch-menu b{display:block;padding:5px 9px 6px;color:#ffe2a0;font-weight:400;border-bottom:1px solid #3b2a3a;margin-bottom:3px;white-space:nowrap}.ch-menu b small{color:#a8979f;margin-left:6px}" +
    ".ch-menu button{display:block;width:100%;text-align:left;font:inherit;font-size:13px;color:#efe3d6;background:none;border:0;padding:6px 10px;cursor:pointer;white-space:nowrap}.ch-menu button:hover,.ch-menu button:focus-visible{background:#3a1018;outline:none}" +
    ".ch-dlg.ch-book>div{width:min(460px,95%);background:#3a2414;border:3px solid #1a0e06;box-shadow:0 0 0 2px #8a6440,0 10px 30px #000;padding:14px 12px 12px;gap:8px}" +
    ".ch-book h4{margin:0;text-align:center;color:#ffe2a0;font-size:16px;font-weight:400;letter-spacing:2px}" +
    ".ch-book .bk-book{display:grid;grid-template-columns:1fr 1fr;background:#f1e3c4;border:2px solid #1a0e06;min-height:230px;position:relative;box-shadow:inset 0 0 18px #b8986866}" +
    ".ch-book .bk-book:before{content:'';position:absolute;left:50%;top:0;bottom:0;width:10px;margin-left:-5px;background:linear-gradient(90deg,#c9b088,#8a6a40 50%,#c9b088)}" +
    ".ch-book .bk-pg{list-style:none;margin:0;padding:10px 14px;color:#3a2414;display:grid;align-content:start;gap:7px}" +
    ".ch-book .bk-pg li{display:grid;gap:2px;border-bottom:1px solid #d2b98e;padding-bottom:5px}.ch-book .bk-t{font-size:13px;line-height:1.45;word-break:break-all}" +
    ".ch-book .bk-m{font-size:10.5px;color:#8a6a4a;display:flex;gap:3px;align-items:center;flex-wrap:wrap}.ch-book .bk-m b{font-weight:400}.ch-book .bk-m b.v{color:#9a2030}.ch-book .bk-m b.p{color:#2a4a7a}" +
    ".ch-book .bk-m button{font:inherit;font-size:10.5px;background:none;border:0;color:#7a3a1a;text-decoration:underline;cursor:pointer;padding:0 1px}" +
    ".ch-book .bk-pg li.bk-empty{border:0;color:#8a6a4a;font-size:12px;text-align:center;padding-top:60px;line-height:1.6}" +
    ".ch-book .bk-nav{display:flex;justify-content:space-between;align-items:center;color:#c9b088;font-size:11px;margin:0 2px}" +
    ".ch-book .bk-nav button{font:inherit;font-size:11px;background:none;border:0;color:#e8cf98;cursor:pointer;padding:2px 4px}.ch-book .bk-nav button:disabled{opacity:.3;cursor:default}" +
    ".ch-book .bk-form{display:flex;gap:6px;align-items:center}.ch-book .bk-form input{flex:1;min-width:0;font:inherit;font-size:13px;background:#f1e3c4;color:#3a2414;border:2px solid #1a0e06;padding:6px 8px}" +
    ".ch-book .bk-n{font-size:11px;color:#c9b088;min-width:34px;text-align:right}.ch-book .bk-form button{font:inherit;font-size:13px;color:#ffe2a0;background:#7a1a20;border:2px solid #1a0e06;padding:6px 14px;cursor:pointer}" +
    ".ch-book .bk-foot{display:flex;justify-content:flex-end;align-items:center;gap:6px}.ch-book .bk-foot small{margin-right:auto;color:#a88a68;font-size:10.5px}" +
    ".ch-book .bk-foot button{font:inherit;font-size:12px;background:#241a10;color:#efe3d6;border:1px solid #8a6440;padding:5px 12px;cursor:pointer}" +
    "@media (max-width:420px){.ch-book .bk-book{grid-template-columns:1fr}.ch-book .bk-book:before{display:none}.ch-book .bk-l{padding-bottom:0}.ch-book .bk-r{padding-top:7px}.ch-book .bk-r:empty{display:none}}" +
    ".ch-org>div{width:min(560px,96%)}.ch-org .og-sel{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.ch-org .og-sel button{font:inherit;font-size:12px;color:#efe3d6;background:#241a2c;border:1px solid #5a4560;padding:4px 10px;cursor:pointer}.ch-org .og-sel button[aria-pressed=true]{background:#5a3a1a;border-color:#d6b36a;color:#ffe2a0}" +
    ".ch-org .og-oct{margin-left:auto;display:flex;gap:4px;align-items:center}.ch-org .og-oct em{font-style:normal;color:#ffe2a0;min-width:34px;text-align:center}" +
    ".ch-org .og-kb{position:relative;display:flex;height:150px;user-select:none;-webkit-user-select:none;touch-action:none;background:#2a1a10;border:3px solid #5a3a1a;border-top-width:8px}" +
    ".ch-org .og-k{font:inherit;cursor:pointer;padding:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:2px;-webkit-tap-highlight-color:transparent}" +
    ".ch-org .og-w{flex:1;background:linear-gradient(#efe6d2,#fffaf0);border:1px solid #3a2a1a;border-radius:0 0 4px 4px;color:#5a4030;padding-bottom:6px}.ch-org .og-w b{font-weight:400;font-size:11px}.ch-org .og-w small{font-size:9px;color:#a08868}" +
    ".ch-org .og-b{position:absolute;top:0;width:6.4%;height:60%;z-index:1;background:linear-gradient(#3a2a2a,#120c0c);border:1px solid #000;border-radius:0 0 3px 3px;color:#8a7868;padding-bottom:4px}.ch-org .og-b small{font-size:9px}" +
    ".ch-org .og-w.on{background:linear-gradient(#e8c880,#f8e0a0)}.ch-org .og-b.on{background:linear-gradient(#7a5a2a,#3a2a10)}.ch-org .og-x{justify-self:end;font:inherit;font-size:12px;color:#efe3d6;background:#241a2c;border:1px solid #5a4560;padding:5px 14px;cursor:pointer}" +
    ".ch-dlg{position:absolute;inset:0;z-index:6;pointer-events:auto;display:grid;place-items:center;background:#000a}" +
    ".ch-dlg>div{width:min(320px,92%);background:#150f1c;border:1px solid #d6b36a;box-shadow:0 10px 30px #000;padding:14px;display:grid;gap:9px;font-size:13px;color:#efe3d6}" +
    ".ch-dlg h4{margin:0;color:#ffe2a0;font-size:16px;font-weight:400}.ch-dlg p{margin:0;color:#a8979f;font-size:12px}.ch-dlg label{display:grid;grid-template-columns:84px 1fr;gap:6px;align-items:center}" +
    ".ch-dlg select,.ch-dlg input{font:inherit;color:#efe3d6;background:#0d0911;border:1px solid #3b2a3a;border-radius:3px;padding:5px 7px;min-width:0}" +
    ".ch-dlg .row{display:flex;gap:6px;justify-content:flex-end}.ch-dlg button{font:inherit;color:#efe3d6;background:#211623;border:1px solid #3b2a3a;border-radius:3px;padding:6px 12px;cursor:pointer}.ch-dlg button:hover{border-color:#d6b36a}.ch-dlg .go{background:#7a1f33;border-color:#b8566c}" +
    ".ch-dlg .err{color:#ff9aa8}" +
    "html.ch-out #panel{position:relative;overflow:hidden;isolation:isolate}" +
    ".ch-prayer{display:grid;place-items:center;min-height:360px;padding:20px 0}.ch-pr-card{width:min(460px,100%);text-align:center;display:grid;gap:10px;padding:28px 24px;background:radial-gradient(ellipse at 50% 0,#3a1a22,#120c12 70%);border:1px solid #a27a4d;box-shadow:inset 0 0 0 3px #0d0a11,inset 0 0 0 4px #4a2e2a,0 0 30px rgba(255,200,120,.08)}" +
    ".ch-pr-card small{color:#b8566c;letter-spacing:.2em;font-size:12px}.ch-pr-card h3{margin:0;color:#f0d4a5;font-size:26px;letter-spacing:.3em}.ch-pr-card p{margin:0;color:#cdbfb3;line-height:1.7;font-size:14px}.ch-pr-card b{color:#e8c872;font-weight:400}.ch-pr-soon{color:#a8979f!important;font-size:13px!important}" +
    ".ch-pr-card button{justify-self:center;margin-top:6px;font:inherit;color:#efe3d6;background:#211623;border:1px solid #3b2a3a;border-radius:4px;padding:7px 14px;cursor:pointer}.ch-pr-card button:hover{border-color:#d6b36a}" +
    "html.ch-out #panel::before{content:'';position:absolute;inset:-24px;z-index:-1;pointer-events:none;background-image:var(--ch-ext);background-size:var(--ext-size,cover);background-position:var(--ext-pos,50% 50%);background-repeat:var(--ext-rep,no-repeat);opacity:var(--ext-op,.3);filter:blur(var(--ext-blur,4px))}" +
    /* 방 창 꽉 채우기 (성당·사제관·카타콤) + [← 지도] 단추는 위 왼쪽 */
    "html.lr-fit #panel.map-room-panel{padding:0!important;position:relative!important;overflow:hidden!important}" +
    "html.lr-fit body .room-shell.lroom-on{position:absolute!important;inset:0!important;max-width:none!important;width:auto!important;height:auto!important;margin:0!important;transform:none!important;box-sizing:border-box!important;min-height:0!important;overflow:auto;scrollbar-width:thin;display:flex;flex-direction:column}" +
    "body .room-shell.lroom-on{display:flex;flex-direction:column}body .room-shell.lroom-on .room-actions{order:-1;margin:0 0 8px;justify-content:flex-start}" +
    "body .room-shell.lroom-on>.lroom{flex:1 1 auto;min-height:0}" +
    "html.lr-fit .lr-cv{margin:0 auto}" +
    /* (2027-01-02) 운영자 요청: 광장 운영진 줄(광장 편집·NPC 부르기…)을 「← 지도로」 줄로 올려 한 줄 아끼기 → 지도·말하기 칸·대화 기록이 그만큼 위로 (넓은 화면만) */
    "@media(min-width:900px){.room-shell[data-pz] .pz-top:not([hidden]){margin-top:-46px;margin-left:130px;min-height:38px;position:relative;z-index:3}}";
  document.head.appendChild(css);

  /* ---------- 방 창 꽉 채우기: 방 창 = 가운데 칸 크기, 그림 = 남는 자리에 맞춰 (가로세로 비율 그대로) ---------- */
  function fit() {
    var sh = document.querySelector(".room-shell.lroom-on"), html = document.documentElement;
    var on = !!(sh && sh.isConnected && !sh.closest("[hidden]") && window.innerWidth >= 700);
    html.classList.toggle("lr-fit", on);
    if (!on) return;
    var stage = sh.querySelector(".ch-stage"), cv = stage ? stage.querySelector("canvas") : sh.querySelector(".lr-cv");
    if (!cv || !cv.isConnected) return;
    var el = stage || cv, parent = el.parentElement, ratio = cv.width / cv.height;
    var sy = 0; for (var pe = sh.parentElement; pe; pe = pe.parentElement) sy += pe.scrollTop || 0; if (!document.documentElement.scrollTop) sy += window.scrollY || 0;
    var cs = getComputedStyle(sh), bottom = sh.getBoundingClientRect().bottom + sy - parseFloat(cs.borderBottomWidth) - parseFloat(cs.paddingBottom);
    var below = 0, after = false;
    [].forEach.call(parent.children, function (c) {
      if (c === el) { after = true; return; }
      if (!after || c.hidden || c.matches("[data-box],.mt-log") || getComputedStyle(c).display === "none") return;   /* (2027-01-02) 대화 기록 상자는 빼고 잰다 — 넣으면 지도가 170px 만큼 작아졌다 (기록은 지도 아래로 스크롤) */
      below += c.offsetHeight + 8;
    });
    /* 방 꾸미기 상자가 열려 있으면 그 아래로 스크롤해서 보게 둔다 */
    /* (2026-12-23) 페이지 맨 위 기준(문서 좌표)으로 잰다 — 화면 좌표로 재면 휠로 스크롤할 때마다 크기가 바뀌었다 */
    if (innerWidth >= 900 && sh.matches("[data-pz]") && sh.querySelector(".pz-top:not([hidden])")) below += 46;   /* 위로 올린 운영진 줄만큼 지도는 그대로 두고 아래 칸이 올라오게 */
    bottom = Math.min(bottom, window.innerHeight - 24); /* 화면(배율 100%)에 지도와 그 아래 채팅 칸이 스크롤 없이 함께 보이게 */
    var top = el.getBoundingClientRect().top + sy, availH = bottom - top - below - 4, availW = parent.clientWidth;
    var w = Math.max(240, Math.min(availW, availH * ratio));
    var px = Math.floor(w) + "px";
    if (el.style.maxWidth !== px) { el.style.maxWidth = px; el.style.width = px; }
  }
  setInterval(fit, 250); window.addEventListener("resize", fit);
  /* (2026-12-29) 지도→카타콤·성당 들어갈 때 창이 1초쯤 원래 크기로 보였다가 바뀌던 것: 방 창이 생기면 그리기 전에(다음 프레임) 바로 맞춘다 */
  (function () { var q = false; function soon() { if (q) return; q = true; requestAnimationFrame(function () { q = false; fit(); }); } function go() { if (!document.body) return setTimeout(go, 100); new MutationObserver(soon).observe(document.body, { childList: true, subtree: true }); } go(); })();

  var keys = {}, KM = { ArrowLeft: "l", ArrowRight: "r", ArrowUp: "u", ArrowDown: "d", a: "l", d: "r", w: "u", s: "d", A: "l", D: "r", W: "u", S: "d" }, CUR = null;
  /* ---------- (2026-12-23) 파이프오르간 건반 — 오르간을 누르면 열린다 (소리는 이 기기에서만, Web Audio 로 만든다)
     건반을 누르거나 컴퓨터 자판: 아래 줄 Z S X D C V G B H N J M = 도~시 · 위 줄 Q 2 W 3 E R 5 T 6 Y 7 U = 높은 도~시 · I = 그 위 도
     음색: 오르간(누르는 동안 이어짐) · 피아노 · 종 (눌렀다 사라짐) ---------- */
  var AC = null, ORG_KEYS = "zsxdcvgbhnjmq2w3er5t6y7ui", ORG_NM = ["도", "", "레", "", "미", "파", "", "솔", "", "라", "", "시"];
  function audio() {
    if (!AC) {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      AC = new C(); var out = AC.createGain(); out.gain.value = 0.5;
      var dl = AC.createDelay(1), fb = AC.createGain(), wet = AC.createGain(), lp = AC.createBiquadFilter();
      dl.delayTime.value = 0.23; fb.gain.value = 0.38; wet.gain.value = 0.32; lp.type = "lowpass"; lp.frequency.value = 2600;   /* 성당 울림 */
      out.connect(AC.destination); out.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); wet.connect(AC.destination);
      AC.out = out;
    }
    if (AC.state === "suspended") AC.resume();
    return AC;
  }
  function voice(midi, kind, when) {
    var a = audio(); if (!a) return null;
    var f = 440 * Math.pow(2, (midi - 69) / 12), t = Math.max(a.currentTime, when || 0), g = a.createGain(), osc = [];
    g.connect(a.out); g.gain.setValueAtTime(0, t);
    var parts = kind === "piano" ? [[1, 0.5, "triangle"], [2, 0.12, "sine"], [3, 0.05, "sine"]]
      : kind === "bell" ? [[1, 0.35, "sine"], [2.76, 0.18, "sine"], [5.4, 0.08, "sine"], [0.5, 0.12, "sine"]]
      : [[0.5, 0.18, "sine"], [1, 0.32, "sine"], [2, 0.2, "sine"], [3, 0.1, "sine"], [4, 0.07, "sine"], [6, 0.03, "sine"]];
    parts.forEach(function (p) { var o = a.createOscillator(), og = a.createGain(); o.type = p[2]; o.frequency.value = f * p[0]; og.gain.value = p[1]; o.connect(og); og.connect(g); o.start(t); osc.push(o); });
    if (kind === "organ") {   /* 살짝 떨리는 파이프 소리 */
      var lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 5.2; lg.gain.value = f * 0.004; lfo.connect(lg); osc.forEach(function (o) { lg.connect(o.frequency); }); lfo.start(t); osc.push(lfo);
      g.gain.linearRampToValueAtTime(0.32, t + 0.06);
    } else {
      g.gain.linearRampToValueAtTime(kind === "bell" ? 0.4 : 0.5, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + (kind === "bell" ? 3.2 : 1.8));
      osc.forEach(function (o) { o.stop(t + (kind === "bell" ? 3.3 : 1.9)); });
    }
    return { stop: function (at) { if (kind !== "organ") return; var n = Math.max(a.currentTime, at || 0, t + 0.05); g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(0.32, n); g.gain.linearRampToValueAtTime(0, n + 0.18); osc.forEach(function (o) { o.stop(n + 0.2); }); } };
  }
  function organ(ov, send) {
    if (ov.querySelector(".ch-org")) return;
    var kind = "organ", base = 60, d = document.createElement("div"); d.className = "ch-dlg ch-org";
    var whites = "", blacks = "", wi = 0;
    for (var i = 0; i < 25; i++) {
      var n = i % 12, blk = [1, 3, 6, 8, 10].indexOf(n) >= 0, k = ORG_KEYS.charAt(i).toUpperCase();
      if (blk) blacks += "<button type='button' class='og-k og-b' data-i='" + i + "' style='left:calc(" + wi + " * 100% / 15 - 3.2%)' aria-label='" + k + "'><small>" + k + "</small></button>";
      else { whites += "<button type='button' class='og-k og-w' data-i='" + i + "' aria-label='" + (ORG_NM[n] || "") + " " + k + "'><b>" + ORG_NM[n] + "</b><small>" + k + "</small></button>"; wi++; }
    }
    d.innerHTML = "<div role='dialog' aria-modal='true' aria-label='파이프오르간'><h4>⛪ 파이프오르간</h4>" +
      "<p>건반을 누르거나 자판으로 쳐요. 아래 줄 <b>Z S X D C V…</b> · 위 줄 <b>Q 2 W 3 E…</b> · 같은 성당(채널)에 있는 사람에게도 들려요.</p>" +
      "<div class='og-sel' role='radiogroup' aria-label='음색'><button type='button' data-k='organ' aria-pressed='true'>오르간</button><button type='button' data-k='piano' aria-pressed='false'>피아노</button><button type='button' data-k='bell' aria-pressed='false'>종</button>" +
      "<span class='og-oct'><button type='button' data-o='-12' aria-label='한 옥타브 낮게'>◀</button><em>도4</em><button type='button' data-o='12' aria-label='한 옥타브 높게'>▶</button></span></div>" +
      "<div class='og-kb'>" + whites + blacks + "</div><button type='button' class='og-x' data-x>닫기</button></div>";
    ov.appendChild(d); keys = {};
    var held = {}, buf = [], bt0 = 0, bkind = kind, flushT = null, busy = false;
    /* (2026-12-23) 친 음을 0.45초씩 모아 서버로 (church:organ) — 같은 성당 사람들이 church:list 로 받아 재생 */
    function rec(midi, down) {
      if (!send) return; var now = Date.now();
      if (buf.length && (bkind !== kind || now - bt0 > 4000 || buf.length >= 90)) flush();
      if (!buf.length) { bt0 = now; bkind = kind; }
      buf.push([now - bt0, midi, down ? 1 : 0]);
      if (!flushT) flushT = setTimeout(flush, 450);
    }
    function flush() {
      clearTimeout(flushT); flushT = null; if (!buf.length) return;
      if (busy) { flushT = setTimeout(flush, 150); return; }
      var pk = { kind: bkind, t0: bt0, ev: buf }; buf = []; busy = true;
      send(pk).then(function () { busy = false; }, function () { busy = false; });
    }
    function on(i) { if (held[i]) return; var v = voice(base + i, kind); held[i] = { v: v, m: base + i }; rec(base + i, 1); var b = d.querySelector("[data-i='" + i + "']"); if (b) b.classList.add("on"); }
    function off(i) { var h = held[i]; if (!h) return; delete held[i]; if (h.v && h.v.stop) h.v.stop(); rec(h.m, 0); var b = d.querySelector("[data-i='" + i + "']"); if (b) b.classList.remove("on"); }
    function allOff() { Object.keys(held).forEach(function (i) { off(+i); }); }
    function close() { allOff(); flush(); d.remove(); document.removeEventListener("keydown", kd, true); document.removeEventListener("keyup", ku, true); }
    var ptr = {};
    d.querySelector(".og-kb").addEventListener("pointerdown", function (e) { var b = e.target.closest(".og-k"); if (!b) return; e.preventDefault(); try { b.releasePointerCapture(e.pointerId); } catch (x) {} ptr[e.pointerId] = +b.dataset.i; on(+b.dataset.i); });
    d.querySelector(".og-kb").addEventListener("pointerover", function (e) { if (!(e.pointerId in ptr)) return; var b = e.target.closest(".og-k"); if (!b || +b.dataset.i === ptr[e.pointerId]) return; off(ptr[e.pointerId]); ptr[e.pointerId] = +b.dataset.i; on(+b.dataset.i); });
    function up(e) { if (!(e.pointerId in ptr)) return; off(ptr[e.pointerId]); delete ptr[e.pointerId]; }
    d.addEventListener("pointerup", up); d.addEventListener("pointercancel", up); d.addEventListener("pointerleave", function (e) { if (e.target === d) up(e); });
    function kd(e) { if (!d.isConnected) return; if (e.key === "Escape") { close(); return; } if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; var i = ORG_KEYS.indexOf(String(e.key).toLowerCase()); if (i < 0) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) on(i); }
    function ku(e) { var i = ORG_KEYS.indexOf(String(e.key).toLowerCase()); if (i >= 0) off(i); }
    document.addEventListener("keydown", kd, true); document.addEventListener("keyup", ku, true);
    window.addEventListener("blur", allOff);
    [].forEach.call(d.querySelectorAll("[data-k]"), function (b) { b.onclick = function () { allOff(); kind = b.dataset.k; [].forEach.call(d.querySelectorAll("[data-k]"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); }; });
    [].forEach.call(d.querySelectorAll("[data-o]"), function (b) { b.onclick = function () { allOff(); base = Math.max(36, Math.min(72, base + Number(b.dataset.o))); d.querySelector(".og-oct em").textContent = "도" + (base / 12 - 1); }; });
    d.querySelector("[data-x]").onclick = close;
    d.addEventListener("pointerdown", function (e) { if (e.target === d) close(); });
    var f = d.querySelector(".og-w"); if (f) f.focus();
    audio();
  }
  /* (2026-12-23) 다른 사람 연주 재생 — church:list 의 msg 가 \u0007 로 시작하면 {k 음색, t 보낸 시각, e [[ms, 음, 누름/뗌]]} */
  var REMOTE = {};
  function playRemote(id, msg) {
    var a = audio(); if (!a) return; var pk; try { pk = JSON.parse(msg.slice(1)); } catch (e) { return; }
    if (!pk || !Array.isArray(pk.e)) return;
    var st = REMOTE[id] || (REMOTE[id] = { off: 0, v: {} }), now = Date.now(), t = Number(pk.t) || 0;
    if (!st.off || t + st.off < now + 60) st.off = now + 350 - t;   /* 처음·늦었을 때만 다시 맞춘다 (박자는 보낸 사람 그대로) */
    pk.e.forEach(function (e) {
      var m = Number(e[1]), at = a.currentTime + Math.max(0, t + Number(e[0]) + st.off - now) / 1000;
      if (e[2]) { if (st.v[m]) st.v[m].stop(at); st.v[m] = voice(m, ["organ", "piano", "bell"].indexOf(pk.k) >= 0 ? pk.k : "organ", at); }
      else if (st.v[m]) { st.v[m].stop(at); delete st.v[m]; }
    });
  }
  function stopRemote(id) { var st = REMOTE[id]; if (!st) return; Object.keys(st.v).forEach(function (m) { if (st.v[m]) st.v[m].stop(); }); delete REMOTE[id]; }
  document.addEventListener("pointerdown", function () { if (AC && AC.state === "suspended") AC.resume(); }, true);
  function blocked() { return !CUR || !CUR.cv.isConnected || document.querySelector(".lav-ov,.st-ov,.st-play,.lr-ov") || CUR.box.querySelector(".ch-dlg"); }
  document.addEventListener("keydown", function (e) {
    if (blocked() || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.target.isContentEditable) return;
    if (KM[e.key]) { keys[KM[e.key]] = true; e.preventDefault(); }
    if (e.key === "Enter" && CUR.input) { e.preventDefault(); CUR.input.focus(); }
  });
  document.addEventListener("keyup", function (e) { if (KM[e.key]) keys[KM[e.key]] = false; });
  window.addEventListener("blur", function () { keys = {}; });

  /* ---------- 감정 표현 → 도트 표정 (avatar-core.js 의 표정 번호) ---------- */
  var EMO = [
    [/ㅋ{2,}|하하|크크|낄낄|ㅋㅎ|lol/i, 3, "😆"], [/ㅎ{2,}|\^\^|히히|헤헤/, 2, "😊"], [/ㅠ|ㅜ|흑흑|엉엉|슬퍼/, 4, "😢"],
    [/💢|ㅡㅡ|화나|빡|짜증/, 6, "💢"], [/♥|❤|♡|<3|사랑|좋아/, 12, "♥"], [/\?\?|헐|뭐지|어리둥절/, 13, "?"],
    [/!!|헉|깜짝|으악/, 8, "!"], [/zz|졸려|하암|피곤/i, 10, "z"], [/부끄|\/\/|수줍/, 15, "*"], [/;;|무서|덜덜/, 9, "💧"], [/찡긋|윙크|;\)/, 11, "~"], [/후훗|훗|흥/, 14, "♪"]
  ];
  function emotion(t) { for (var i = 0; i < EMO.length; i++) if (EMO[i][0].test(t)) return EMO[i]; return null; }
  var FCACHE = {};
  function framesFor(raw, face) {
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

  function scene(choice) {
    var host = choice.parentNode; if (!host || host.querySelector(".ch-scene")) return;
    var goRoom = choice.querySelector("[data-go='room']"); if (!goRoom) return;
    choice.hidden = true; var ch = host.querySelector("[data-ch]"); if (ch) ch.hidden = true;
    var from = host.__chFrom; host.__chFrom = null;
    /* (2026-12-31) 기도실에서 새로고침했으면 성당에 들어오자마자 기도실로 (staymap.js) */
    if (window.__chGoPrayer) { window.__chGoPrayer = 0; prayer(host, choice); return; }
    if (window.__chGoRoom) { window.__chGoRoom = 0; goRoom.click(); return; }   /* (2027-01-02) [🏠 내 방으로] → 성당 홀 없이 사제관 */
    var box = document.createElement("div"); box.className = "ch-scene";
    box.innerHTML = "<div class='ch-stage'><canvas class='ch-cv' width='" + W + "' height='" + H + "' aria-label='성당 안. 방향키로 걷고, 다른 사람을 누르면 할 수 있는 일이 나와요'></canvas><div class='ch-ov'></div></div>" +
      "<p class='ch-hint' aria-live='polite'></p>" +
      "<form class='ch-chat' autocomplete='off'><input type='text' maxlength='60' placeholder='말하기 (Enter) — ㅋㅋ ㅠㅠ ♥ 같은 감정 표현은 표정이 바뀌어요' aria-label='성당에서 말하기'><button type='submit'>말하기</button></form>" +
      "<div class='lr-pad'><span></span><button type='button' data-d='u' aria-label='위'>▲</button><span></span><button type='button' data-d='l' aria-label='왼쪽'>◀</button><button type='button' data-d='d' aria-label='아래'>▼</button><button type='button' data-d='r' aria-label='오른쪽'>▶</button></div>";
    host.appendChild(box);
    var cv = box.querySelector("canvas"), g = cv.getContext("2d"), hint = box.querySelector(".ch-hint"), ov = box.querySelector(".ch-ov"), form = box.querySelector(".ch-chat"), input = form.querySelector("input");
    g.imageSmoothingEnabled = false;
    var P = from === "room" ? { x: BACK.x, y: BACK.y } : from === "prayer" ? { x: GBACK.x, y: GBACK.y } : { x: START.x, y: START.y }; P.fi = 0; P.ft = 0;
    var me = { cv: cv, box: box, input: input }; CUR = me; keys = {};
    var b = window.__LIBIDO_BOOT || {}, myRaw = b.player && b.player.avatar, myEmo = null, myEmoUntil = 0;
    var baseHint = "방향키(WASD)로 걸어요. 다른 사람을 누르면 할 수 있는 일이 나와요. 왼쪽 <b>오르간</b>을 누르면 연주, 가운데 <b>독서대</b>를 누르면 방명록을 쓸 수 있고, 그 옆 <b>반짝이는 계단</b>은 <b>사제관(내 거처)</b>, 가운데 제단 <b>반짝이는 문</b>으로 들어가면 <b>성경 공부</b>(성직자)를 해요.";
    hint.innerHTML = baseHint;
    var hintT = null;
    /* (2026-12-23) 기도실 방을 거치지 않고, 제단 문으로 걸어 들어가면 바로 [성경 공부] 창 (카타콤 관 잠들기처럼) */
    var studyAsk = false, studying = 0, sWait = false, restUI = null, restMin = false;
    function askStudy() {
      var R = window.LibidoRest, d = document.createElement("div"), job = ((window.__LIBIDO_BOOT || {}).player || {}).job, can = job === "성직자" && !!R;
      var gain = R ? Object.keys(R.gain.study).map(function (k) { return k + " " + (R.gain.study[k] > 0 ? "+" : "") + R.gain.study[k]; }).join(" · ") : "";
      d.className = "ch-dlg";
      d.innerHTML = "<div role='dialog' aria-label='성경 공부'><h4>📖 독서대</h4><p>펼쳐진 성경을 <b>" + (R ? R.mins : 30) + "분</b> 동안 공부해요.<br>끝나면 <b>" + esc(gain) + "</b><br>공부하는 동안은 숲 탐험을 떠날 수 없어요. (6시간에 한 번)</p>" +
        (can ? "" : "<p style='color:#ff9a9a'>성경 공부는 성직자만 할 수 있어요.</p>") +
        "<div class='row'><button type='button' data-no>그만두기</button><button type='button' class='go' data-ok" + (can ? "" : " disabled") + ">성경 공부 시작</button></div></div>";
      ov.appendChild(d);
      function close() { d.remove(); studyAsk = false; P.x = GBACK.x; P.y = GBACK.y; }
      d.querySelector("[data-no]").onclick = close;
      d.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
      d.querySelector("[data-ok]").onclick = function () {
        d.remove(); sWait = true; studying = 1; P.x = GBACK.x; P.y = GBACK.y; say("성경을 펼쳐 공부를 시작하는 중…", 6000);
        R.start("study").then(function (r) {
          sWait = false; studyAsk = false;
          if (!r.started) { studying = 0; say(esc(r.msg || "지금은 공부할 수 없어요."), 7000); }
        }).catch(function (x) { sWait = false; studyAsk = false; studying = 0; say("⚠ " + esc(x && x.message || "공부를 시작하지 못했어요"), 7000); });
      };
      setTimeout(function () { var o = d.querySelector("[data-ok]"); if (o && !o.disabled) o.focus(); }, 0);
    }
    function say(t, ms) { hint.innerHTML = t; clearTimeout(hintT); hintT = setTimeout(function () { hint.innerHTML = baseHint; }, ms || 5000); }
    box.querySelectorAll("[data-d]").forEach(function (bt) {
      var d = bt.dataset.d;
      bt.addEventListener("pointerdown", function (e) { e.preventDefault(); keys[d] = true; try { bt.setPointerCapture(e.pointerId); } catch (x) {} });
      ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) { bt.addEventListener(ev, function () { keys[d] = false; }); });
    });

    /* ---------- 다른 사람들 (실시간) ---------- */
    var OTH = {}, MYID = b.player && b.player.member, OFFSET = 0, live = null, pollT = null, AVQ = {}, AVRAW = {}, SHOWN_OFFERS = {}, CB = null;
    function srvNow() { return Date.now() + OFFSET; }
    /* ---------- (2027-01-01) 실시간 (game/live.js) — 켜져 있으면 위치·말풍선을 바로 주고받는다. 꺼지면 아래 나루 방식 그대로 ---------- */
    var CHN = 0, GONE = {}, LV = window.LibidoLive ? window.LibidoLive.attach({
      "in": function (r) {
        var id = r.member; if (id === String(MYID)) return; delete GONE[id];
        var p = OTH[id]; if (!p) { p = OTH[id] = { id: id, x: r.x, y: r.y, fi: 0, ft: 0 }; }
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
      if (!L || !cv.isConnected) return;
      CHN = Number(L.ch) || 1;
      OFFSET = Number(L.now) - Date.now(); if (L.me) MYID = L.me;
      if (CB) CB.onList(L);
      var seen = {};
      (L.rows || []).forEach(function (r) {
        var id = String(r.member); if (id === String(MYID) || (GONE[id] && Date.now() - GONE[id] < 3000)) return; seen[id] = 1;
        var o = OTH[id];
        if (!o) { o = OTH[id] = { id: id, x: r.x, y: r.y, fi: 0, ft: 0 }; }
        if (!o.lv) { o.tx = r.x; o.ty = r.y; } o.nick = r.nick; o.job = r.job; o.ts = r.ts;
        if (o.avl !== r.avl) { o.avl = r.avl; AVQ[id] = 1; }
        if (r.mts && r.msg && r.mts !== o.mts && String(r.msg).charAt(0) === "\u0007") { o.mts = r.mts; if (srvNow() - r.mts < 3000) { playRemote(id, r.msg); if (!o.bub || o.bub.textContent !== "♪") bubble(o, "♪", 1500); } }   /* (2026-12-23) 오르간 연주 */
        else if (r.mts && r.msg && r.mts !== o.mts) { o.mts = r.mts; var age = srvNow() - r.mts; if (age < 5000 && !sameBub(o, r.msg, 0)) { bubble(o, r.msg, 5000 - age); var em = emotion(r.msg); o.emo = em; o.emoUntil = Date.now() + 5000 - age; } }
      });
      Object.keys(OTH).forEach(function (id) { if (seen[id] || OTH[id].lv) OTH[id].miss = 0; else if ((OTH[id].miss = (OTH[id].miss || 0) + 1) >= 3) drop(id); }); /* (2026-12-15) 목록에서 한 번 빠졌다고 바로 지우면 깜빡이며 사라져서, 3번 연속 빠질 때만 지운다 */
      (L.offers || []).forEach(function (t) { if (!SHOWN_OFFERS[t.id]) { SHOWN_OFFERS[t.id] = 1; offerDlg(t); } });
      fetchAv();
    }
    function drop(id) { stopRemote(id); var o = OTH[id]; if (!o) return; if (o.tag) o.tag.remove(); if (o.bub) o.bub.remove(); delete OTH[id]; }
    var avBusy = false, avFail = 0;
    function fetchAv() {
      var ids = Object.keys(AVQ).slice(0, 12); if (!ids.length || avBusy || !b.naru) return; avBusy = true;
      b.naru.query("church:avatars", { token: b.token, members: ids }).then(function (m) { avFail = 0; ids.forEach(function (id) { if (m && m[id] != null) { delete AVQ[id]; AVRAW[id] = m[id]; } }); })   /* (2026-12-23) 서버가 크기 때문에 빼고 보낸 사람은 다음에 다시 묻는다 */
        .catch(function () { avFail = Math.min(avFail * 2 || 3000, 60000); }).then(function () { avBusy = false; if (Object.keys(AVQ).length) setTimeout(fetchAv, avFail || 1500); });   /* 실패하면 점점 천천히 (최대 1분) */
    }
    function listen() {
      if (!b.naru || !b.token) return;
      if (typeof b.naru.subscribe === "function") {
        try { live = b.naru.subscribe("church:list", { token: b.token }, onList, { onError: function () { startPoll(); } }); return; } catch (e) {}
      }
      startPoll();
    }
    function startPoll() { if (pollT) return; if (live) { try { live.close(); } catch (e) {} live = null; } pollT = setInterval(function () { if (!cv.isConnected) return; b.naru.query("church:list", { token: b.token }).then(onList).catch(function () {}); }, 3000); }

    /* 내 자리 알리기: 멈추면 바로(최소 3초 간격), 계속 걸으면 4초마다, 가만히 있어도 40초마다 */
    var sent = { x: -1, y: -1, t: 0 }, lastMove = 0, posBusy = false, gone = false, posFail = 0, posWait = 0;
    function sendPos(force) {
      if (!b.naru || posBusy || gone) return; var now = Date.now(), x = Math.round(P.x), y = Math.round(P.y);
      var moved = Math.abs(x - sent.x) + Math.abs(y - sent.y) > 1;
      if (now < posWait) return;   /* (2027-01-01) 저장이 막히면 5초 → 10초 → 20초 → 30초로 점점 천천히 다시 보낸다 (예전에는 0.5초마다 다시 보내 더 막혔다) */
      var eco = LV && LV.ok() && window.LibidoLive.all;   /* 모두 실시간이면 나루에는 멈춘 자리만 가끔 적는다 (거래·흡혈 등이 같은 장소인지 볼 때 쓴다) */
      if (eco ? (!force && !(moved && now - lastMove > 3000 && now - sent.t > 15000) && now - sent.t < 75000) : (!force && !(moved && now - sent.t > 8000) && now - sent.t < 75000)) return;   /* (2027-01-01) 동접 150명 대비: 멈추면 최소 8초, 걸으면 12초, 가만히 75초 */   /* (2026-12-23) 동접 쓰기 한도 때문에 간격을 늘림: 멈추면 최소 6초, 걸으면 8초, 가만히 45초 */
      posBusy = true; sent = { x: x, y: y, t: now };
      b.naru.mutate("church:pos", { token: b.token, x: x, y: y }).then(function () { posFail = 0; }, function () { sent.t = 0; posFail++; posWait = Date.now() + Math.min(30000, 2500 * Math.pow(2, posFail)) + Math.random() * 3000; }).then(function () { posBusy = false; });
    }
    var posT = setInterval(function () { if (!cv.isConnected) return; if (document.querySelector(".lr-ov .lroom canvas")) { sent.t = 0; return; } /* (2026-12-14) 남의 방 구경 중엔 성당 자리 알림을 쉰다 */ var stillFor = Date.now() - lastMove; if (stillFor > 400 || Date.now() - sent.t > 12000) sendPos(false); }, 500);
    var lvT = LV ? setInterval(function () { if (!gone && CHN && cv.isConnected && !document.querySelector(".lr-ov .lroom canvas")) LV.tick("church" + (CHN === 2 ? "#2" : ""), P.x, P.y); }, 200) : null;
    function cleanup() {
      if (gone) return; gone = true; clearInterval(lvT); if (LV) LV.leave(); clearInterval(posT); clearInterval(pollT); if (live) { try { live.close(); } catch (e) {} }
      if (b.naru) b.naru.mutate("church:leave", { token: b.token }).catch(function () {});
    }
    listen(); sendPos(true);
    /* (2026-12-22) 채널 단추 (room/meet.js 의 공용 단추) */
    if (window.LibidoMeet && window.LibidoMeet.chanBar) CB = window.LibidoMeet.chanBar({ ov: ov, place: "church", pos: function () { return [P.x, P.y]; }, say: say,
      onSwitch: function () { Object.keys(OTH).forEach(drop); sent = { x: -1, y: -1, t: 0 }; } });

    /* ---------- 말풍선 ---------- */
    function bubble(o, text, ms) {
      if (o.bub) o.bub.remove(); clearTimeout(o.bubT1); clearTimeout(o.bubT2);
      var el = document.createElement("div"); el.className = "ch-bub"; if (window.LibidoFun) window.LibidoFun.paint(el, text); else el.textContent = text; ov.appendChild(el); o.bub = el;   /* (2026-12-24) 주사위 결과 등 (game/fun.js) */
      o.bubT1 = setTimeout(function () { el.classList.add("out"); }, Math.max(0, ms - 800));
      o.bubT2 = setTimeout(function () { el.remove(); if (o.bub === el) o.bub = null; }, ms);
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault(); var t = input.value.trim(); if (!t) { input.blur(); return; } input.value = "";
      if (t.charAt(0) !== "/") bubble(P, t, 5000); var em = emotion(t); myEmo = em; myEmoUntil = Date.now() + 5000;
      if (LV && t.charAt(0) !== "/") LV.say(t);
      if (b.naru) b.naru.mutate("church:say", { token: b.token, text: t, x: Math.round(P.x), y: Math.round(P.y) }).then(function (r) { sent = { x: Math.round(P.x), y: Math.round(P.y), t: Date.now() }; if (r && r.msg && r.msg !== t) bubble(P, r.msg, 5000); else if (t.charAt(0) === "/") bubble(P, t, 5000); if (SL) SL.soon(300); })
        .catch(function (x) { say("⚠ " + esc(x && x.message || "말하지 못했어요")); });
    });
    input.addEventListener("keydown", function (e) { if (e.key === "Escape") { input.blur(); } });
    /* (2027-01-02) 오늘의 대화 기록 (room/meet.js sayLog) */
    var SL = window.LibidoMeet && window.LibidoMeet.sayLog ? window.LibidoMeet.sayLog({ form: form, place: function () { return "church"; }, ok: function () { return !gone && cv.isConnected; } }) : null;

    /* ---------- (2026-12-29) 촛대 불 켜고 끄기 — 누르면 켜지고 꺼진다. 성당 사람 모두에게 같이 보인다 (church:candle · church:candles) ---------- */
    var CANDLES = [ { hit: [77, 133, 90, 166], tips: [[83, 139]] }, { hit: [189, 136, 202, 166], tips: [[195, 142]] },
      { hit: [219, 169, 236, 197], tips: [[225, 175], [230, 175]] }, { hit: [251, 169, 268, 197], tips: [[257, 176], [262, 177]] } ];
    var cOn = [1, 1, 1, 1], cOff = [0, 0, 0, 0], cBusy = false, cSeen = 0, cHover = -1;
    function candleAt(x, y) { for (var i = 0; i < CANDLES.length; i++) if (inR(CANDLES[i].hit, x, y)) return i; return -1; }
    function candleSet(st, mine) {
      if (!st || !Array.isArray(st.on)) return;
      for (var i = 0; i < 4; i++) { var v = st.on[i] ? 1 : 0; if (cOn[i] && !v) cOff[i] = performance.now(); cOn[i] = v; }
      if (!mine && st.ts && st.ts > cSeen && cSeen && st.who && st.i >= 0) say("🕯 <b>" + esc(st.who) + "</b>님이 촛불을 " + (st.on[st.i] ? "켰어요" : "껐어요") + ".", 3000);
      if (st.ts) cSeen = Math.max(cSeen, st.ts);
    }
    function candlePull() { if (!b.naru || !b.token || !cv.isConnected || cBusy) return; b.naru.query("church:candles", { token: b.token }).then(function (st) { if (!cBusy) { if (!cSeen) cSeen = st.ts || 1; candleSet(st, false); } }).catch(function () {}); }
    var candT = setInterval(function () { if (!cv.isConnected) { clearInterval(candT); return; } candlePull(); }, 5000);
    candlePull();
    function candleToggle(i) {
      cOn[i] = cOn[i] ? 0 : 1; if (!cOn[i]) cOff[i] = performance.now();
      say(cOn[i] ? "🕯 촛불을 켰어요." : "🕯 촛불을 껐어요. 가느다란 연기가 피어올라요.", 2500);
      if (!b.naru || !b.token) return; cBusy = true;
      b.naru.mutate("church:candle", { token: b.token, i: i }).then(function (st) { cBusy = false; if (st && st.ts) cSeen = Math.max(cSeen, st.ts); candleSet(st, true); })
        .catch(function (x) { cBusy = false; cOn[i] = cOn[i] ? 0 : 1; say("⚠ " + esc(x && x.message || "촛불을 바꾸지 못했어요"), 3000); });
    }
    function drawCandles(t) {
      for (var i = 0; i < CANDLES.length; i++) {
        var c = CANDLES[i];
        c.tips.forEach(function (p, j) {
          var x = p[0], y = p[1], k = i * 3 + j;
          if (cOn[i]) {
            var f = (Math.sin(t / 130 + k * 1.7) + Math.sin(t / 57 + k)) / 4 + .5;
            var gr = g.createRadialGradient(x, y - 3, 0, x, y - 3, 20); gr.addColorStop(0, "rgba(255,190,90," + (.30 + f * .14).toFixed(3) + ")"); gr.addColorStop(1, "rgba(255,190,90,0)");
            g.fillStyle = gr; g.fillRect(x - 20, y - 23, 40, 40);
            var tall = f > .62 ? 1 : 0, lean = Math.sin(t / 300 + k) > .7 ? 1 : 0;
            g.fillStyle = "#ff8a2a"; g.fillRect(x - 1, y - 3, 3, 3);
            g.fillStyle = "#ffc24a"; g.fillRect(x - 1 + lean, y - 5 - tall, 2, 3 + tall);
            g.fillStyle = "#ffe9a0"; g.fillRect(x, y - 3, 1, 2);
            g.fillStyle = "#fff8e0"; g.fillRect(x + lean, y - 6 - tall, 1, 1);
          } else {
            g.fillStyle = "#2a1a12"; g.fillRect(x, y - 1, 1, 1);                                   /* 꺼진 심지 */
            var age = (performance.now() - cOff[i]) / 1000;
            if (cOff[i] && age < 4) for (var s = 0; s < 6; s++) {                                    /* 끄면 연기가 4초 동안 피어오른다 */
              var u = (age * 1.3 + s * .17) % 1, sy = y - 2 - u * 16, sx = x + Math.round(Math.sin(u * 6 + s + k) * 2);
              g.fillStyle = "rgba(200,190,200," + ((1 - u) * .5 * (1 - age / 4)).toFixed(3) + ")"; g.fillRect(sx, Math.round(sy), 1, 1);
            }
          }
        });
        if (cHover === i) { var h = c.hit, ha = .25 + .2 * Math.sin(t / 160); g.fillStyle = "rgba(255,236,180," + ha.toFixed(3) + ")"; g.fillRect(h[0] + 2, h[3] - 1, h[2] - h[0] - 4, 1); }
      }
    }

    /* ---------- 다른 사람 누르기 → 메뉴 ---------- */
    function myJob() { var j = document.querySelector("#job .jline"), t = j ? j.textContent : ""; return /뱀파이어/.test(t) ? "뱀파이어" : /성직자/.test(t) ? "성직자" : (b.player && b.player.job) || ""; }
    function pt(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }
    function hitOther(x, y) { var best = null; Object.keys(OTH).forEach(function (id) { var o = OTH[id]; if (x >= o.x - 9 && x <= o.x + 9 && y >= o.y - 30 && y <= o.y + 2 && (!best || o.y > best.y)) best = o; }); return best; }
    function closeMenu() { var m = ov.querySelector(".ch-menu"); if (m) m.remove(); }
    cv.addEventListener("pointerdown", function (e) {
      var p = pt(e), o = hitOther(p[0], p[1]); closeMenu();
      var ci = o ? -1 : candleAt(p[0], p[1]); if (ci >= 0) { e.preventDefault(); candleToggle(ci); return; }   /* (2026-12-29) 촛대 */
      if (!o && inR(LECTERN, p[0], p[1])) { e.preventDefault(); book(); return; }
      if (!o && inR(ORGAN, p[0], p[1])) { e.preventDefault(); organ(ov, function (pk) { if (!b.naru || !b.token) return Promise.resolve(); pk.token = b.token; return b.naru.mutate("church:organ", pk).catch(function () {}); }); bubble(P, "♪", 1500); return; }   /* (2026-12-23) 오르간을 누르면 건반 · 친 음은 같은 성당 사람에게도 */
      if (!o) return;
      e.preventDefault(); openMenu(o);
    });
    cv.addEventListener("pointermove", function (e) { var p = pt(e); cHover = hitOther(p[0], p[1]) ? -1 : candleAt(p[0], p[1]); cv.style.cursor = cHover >= 0 || hitOther(p[0], p[1]) || inR(ORGAN, p[0], p[1]) || inR(LECTERN, p[0], p[1]) ? "pointer" : ""; });
    document.addEventListener("pointerdown", function (e) { if (cv.isConnected && !ov.contains(e.target) && e.target !== cv) closeMenu(); }, true);
    function openMenu(o) {
      var mj = myJob(), it = [["🤝 거래", function () { tradeDlg(o); }], ["🎁 선물", function () { giftDlg(o); }], ["💬 1:1 대화", function () { dm(o); }]];
      if (mj === "뱀파이어" && o.job === "성직자") it.push(["🩸 흡혈", function () { act(o, "suck", "🩸 " + o.nick + "님의 피를 마셨어요."); }]);
      if (mj === "뱀파이어" && o.job === "뱀파이어") it.push(["🩸 흡혈", function () { act(o, "suckv", "🩸 " + o.nick + "님의 피를 마셨어요."); }]);
      if (mj === "성직자" && o.job === "성직자") it.push(["🙏 함께 기도", function () { act(o, "pray", "🙏 " + o.nick + "님과 함께 기도했어요."); }]);
      if (mj === "성직자" && o.job === "뱀파이어") it.push(["✝ 정화", function () { act(o, "purify", "✝ " + o.nick + "님을 정화했어요."); }]);
      /* (2027-01-01) 다른 장소처럼 하이파이브·포옹도 (fun.js · 서버 church:funTouch — 같은 장소·가까이) · 초상화는 성당에서 부탁을 받는 쪽이 없어서 뺀다 */
      if (window.LibidoFun) try { window.LibidoFun.menu(o, "church", say, function () { return [P.x, P.y]; }).forEach(function (x) { if (String(x[0]).indexOf("🖼") < 0) it.push(x); }); } catch (e) {}
      var m = document.createElement("div"); m.className = "ch-menu"; m.setAttribute("role", "menu");
      m.innerHTML = "<b>" + esc(o.nick) + "<small>" + esc(o.job || "") + "</small></b>";
      it.forEach(function (x) { var bt = document.createElement("button"); bt.type = "button"; bt.setAttribute("role", "menuitem"); bt.textContent = x[0]; bt.onclick = function () { closeMenu(); x[1](); }; m.appendChild(bt); });
      m.style.left = Math.max(12, Math.min(88, o.x / W * 100)) + "%"; m.style.top = (o.y / H * 100) + "%";
      ov.appendChild(m);
      var r = m.getBoundingClientRect(), sr = ov.getBoundingClientRect(); if (r.bottom > sr.bottom) { m.style.top = ((o.y - 34) / H * 100) + "%"; m.style.transform = "translate(-50%,calc(-100% - 8px))"; }
      var f = m.querySelector("button"); if (f) f.focus();
      m.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
    }
    /* ---------- (2026-12-23) 독서대 방명록 — 30자 한 줄, 누구나 쓰고 자기 글은 고치고 지운다 (church:book · bookWrite · bookEdit · bookDel) ---------- */
    function book() {
      if (ov.querySelector(".ch-book")) return;
      var d = dlg("<h4>✦ 성당 방명록 ✦</h4>" +
        "<div class='bk-book'><ol class='bk-pg bk-l' aria-live='polite'><li class='bk-empty'>불러오는 중…</li></ol><ol class='bk-pg bk-r'></ol></div>" +
        "<div class='bk-nav'><button type='button' data-pv>◀ 앞 장</button><span class='bk-no'>1 / 1</span><button type='button' data-nx>다음 장 ▶</button></div>" +
        "<form class='bk-form'><input maxlength='30' placeholder='오늘의 한 줄 (하루 한 번 · 30자)' aria-label='방명록에 남길 말'><span class='bk-n'>0/30</span><button type='submit'>적기</button></form>" +
        "<div class='bk-foot'><small>최근 100개만 남아요</small><button type='button' class='bk-cancel' hidden>고치기 취소</button><button type='button' data-x>닫기</button></div>");
      d.classList.add("ch-book");
      var list = d.querySelector(".bk-book"), pl = d.querySelector(".bk-l"), pr = d.querySelector(".bk-r"), no = d.querySelector(".bk-no"), pv = d.querySelector("[data-pv]"), nx = d.querySelector("[data-nx]"), ROWS = [], pg = 0, PER = 6, fm = d.querySelector(".bk-form"), inp = fm.querySelector("input"), sb = fm.querySelector("button"), cnt = d.querySelector(".bk-n"), cancel = d.querySelector(".bk-cancel"), editing = null, busy = false;
      function len(v) { return Array.from(v).length; }
      function upd() { var n = len(inp.value); cnt.textContent = n + "/30"; cnt.classList.toggle("over", n > 30); }
      inp.addEventListener("input", function () { if (len(inp.value) > 30) inp.value = Array.from(inp.value).slice(0, 30).join(""); upd(); });
      function when(ts) { var t = new Date(Number(ts)); return (t.getMonth() + 1) + "." + t.getDate(); }
      function load() {
        if (!b.naru) return;
        b.naru.query("church:book", { token: b.token }).then(function (r) { ROWS = (r && r.rows) || []; pg = Math.min(pg, Math.max(0, Math.ceil(ROWS.length / PER) - 1)); draw();         }).catch(function (x) { pl.innerHTML = "<li class='bk-empty'>⚠ " + esc(x && x.message || "방명록을 불러오지 못했어요") + "</li>"; pr.innerHTML = ""; });
      }
      /* 펼친 책: 왼쪽 3줄 · 오른쪽 3줄, ◀ ▶ 로 장 넘기기 */
      function item(x) {
        return "<li data-id='" + x.id + "'><span class='bk-t'>" + esc(x.text) + "</span><span class='bk-m'><b class='" + (x.job === "뱀파이어" ? "v" : "p") + "'>" + esc(x.nick) + "</b> · " + when(x.ts) +
          (x.mine ? " <button type='button' data-ed>수정</button>·<button type='button' data-del>삭제</button>" : "") + "</span></li>";
      }
      function draw() {
        var n = Math.max(1, Math.ceil(ROWS.length / PER)), sl = ROWS.slice(pg * PER, pg * PER + PER);
        pl.innerHTML = ROWS.length ? sl.slice(0, 3).map(item).join("") : "<li class='bk-empty'>아직 아무도 남기지 않았어요.<br>첫 줄을 남겨 보세요.</li>";
        pr.innerHTML = sl.slice(3).map(item).join("");
        no.textContent = (pg + 1) + " / " + n; pv.disabled = pg <= 0; nx.disabled = pg >= n - 1;
      }
      pv.onclick = function () { if (pg > 0) { pg--; draw(); } };
      nx.onclick = function () { if ((pg + 1) * PER < ROWS.length) { pg++; draw(); } };
      function stopEdit() { editing = null; inp.value = ""; upd(); sb.textContent = "남기기"; cancel.hidden = true; }
      list.addEventListener("click", function (e) {
        var li = e.target.closest("li[data-id]"); if (!li) return;
        if (e.target.closest("[data-ed]")) { editing = li.dataset.id; inp.value = li.querySelector(".bk-t").textContent; upd(); sb.textContent = "고치기"; cancel.hidden = false; inp.focus(); }
        else if (e.target.closest("[data-del]")) {
          if (!confirm("이 글을 지울까요?")) return;
          b.naru.mutate("church:bookDel", { token: b.token, id: Number(li.dataset.id) }).then(function () { if (editing === li.dataset.id) stopEdit(); load(); })
            .catch(function (x) { alert(x && x.message || "지우지 못했어요"); });
        }
      });
      cancel.onclick = stopEdit;
      fm.addEventListener("submit", function (e) {
        e.preventDefault(); var t = inp.value.trim(); if (!t || busy || !b.naru) return; busy = true; sb.disabled = true;
        var call = editing ? b.naru.mutate("church:bookEdit", { token: b.token, id: Number(editing), text: t }) : b.naru.mutate("church:bookWrite", { token: b.token, text: t });
        call.then(function () { if (!editing) pg = 0; stopEdit(); load(); }).catch(function (x) { alert(x && x.message || "남기지 못했어요"); })
          .then(function () { busy = false; sb.disabled = false; });
      });
      d.querySelector("[data-x]").onclick = function () { d.remove(); };
      load(); setTimeout(function () { inp.focus(); }, 30);
    }
    function act(o, kind, okText) {
      b.naru.mutate("game:act", { token: b.token, target: o.id, kind: kind }).then(function () { say(okText); bubble(P, okText.slice(0, 2), 2500); })
        .catch(function (x) { say("⚠ " + esc(x && x.message || "할 수 없어요")); });
    }
    function dm(o) {
      var mini = document.getElementById("cw-mini"); if (mini && !mini.hidden) mini.click();
      var row = [].slice.call(document.querySelectorAll("#mlist .mi")).filter(function (r) { var s = r.querySelector("span"); return s && s.textContent === o.nick; })[0];
      if (!row) { say("⚠ " + esc(o.nick) + "님이 접속 중인 멤버 목록에 아직 없어요. 잠시 뒤 다시 눌러 주세요."); return; }
      row.click();
      setTimeout(function () { var bt = [].slice.call(document.querySelectorAll("#ctx button")).filter(function (x) { return x.textContent.indexOf("1:1") >= 0; })[0]; if (bt) bt.click(); var cx = document.getElementById("ctx"); if (cx) cx.style.display = "none"; say("💬 " + esc(o.nick) + "님과 1:1 대화를 열었어요. 오른쪽 채팅창에서 이야기해요."); }, 30);
    }

    /* ---------- 선물·거래 창 ---------- */
    function dlg(html) { var d = document.createElement("div"); d.className = "ch-dlg"; d.innerHTML = "<div role='dialog' aria-modal='true'>" + html + "</div>"; ov.appendChild(d); keys = {}; d.addEventListener("keydown", function (e) { if (e.key === "Escape") d.remove(); }); d.addEventListener("pointerdown", function (e) { if (e.target === d) d.remove(); }); return d; }
    function bagOpts() { return b.naru.query("game:bag", { token: b.token }).then(function (rows) { return "<option value=''>— 물건 없음 —</option>" + (rows || []).map(function (r) { return "<option value='" + esc(r.item) + "' data-max='" + r.qty + "'>" + esc(r.item) + " (" + r.qty + "개)</option>"; }).join(""); }).catch(function () { return "<option value=''>— 가방을 불러오지 못했어요 —</option>"; }); }
    function setGold(n) { if (n == null) return; n = Number(n); if (b.player) b.player.gold = n; var gv = document.getElementById("goldv"); if (gv) gv.textContent = n.toLocaleString("ko-KR"); }
    function giftDlg(o) {
      bagOpts().then(function (opts) {
        var d = dlg("<h4>🎁 " + esc(o.nick) + "님에게 선물</h4><p>가방의 물건이나 골드를 보낼 수 있어요. 받는 사람에게 알림이 가요.</p>" +
          "<label>물건<select data-i>" + opts + "</select></label><label>개수<input type='number' data-q min='1' max='99' value='1'></label><label>골드<input type='number' data-g min='0' step='10' value='0'></label>" +
          "<p class='err' data-e></p><div class='row'><button type='button' data-x>그만두기</button><button type='button' class='go' data-ok>보내기</button></div>");
        d.querySelector("select").focus();
        d.querySelector("[data-x]").onclick = function () { d.remove(); };
        d.querySelector("[data-ok]").onclick = function () {
          var bt = this, item = d.querySelector("[data-i]").value, q = +d.querySelector("[data-q]").value || 1, gd = +d.querySelector("[data-g]").value || 0;
          if (!item && !gd) { d.querySelector("[data-e]").textContent = "보낼 물건이나 골드를 골라 주세요."; return; }
          bt.disabled = true;
          b.naru.mutate("church:gift", { token: b.token, to: o.id, item: item, qty: q, gold: gd }).then(function (r) { d.remove(); setGold(r.gold); say("🎁 " + esc(o.nick) + "님에게 " + esc(r.what) + " 을(를) 선물했어요."); })
            .catch(function (x) { bt.disabled = false; d.querySelector("[data-e]").textContent = "⚠ " + (x && x.message || "보내지 못했어요"); });
        };
      });
    }
    function tradeDlg(o) {
      if (window.LibidoTrade) { window.LibidoTrade.invite(o.id, o.nick); return; }
      bagOpts().then(function (opts) {
        var d = dlg("<h4>🤝 " + esc(o.nick) + "님에게 거래 제안</h4><p>내가 줄 것과 받을 골드를 정해요. 상대가 수락하면 한 번에 바뀌어요. (10분 안에 답이 없으면 사라져요)</p>" +
          "<label>줄 물건<select data-i>" + opts + "</select></label><label>개수<input type='number' data-q min='1' max='99' value='1'></label><label>줄 골드<input type='number' data-g min='0' step='10' value='0'></label><label>받을 골드<input type='number' data-a min='0' step='10' value='0'></label>" +
          "<p class='err' data-e></p><div class='row'><button type='button' data-x>그만두기</button><button type='button' class='go' data-ok>제안하기</button></div>");
        d.querySelector("select").focus();
        d.querySelector("[data-x]").onclick = function () { d.remove(); };
        d.querySelector("[data-ok]").onclick = function () {
          var bt = this, item = d.querySelector("[data-i]").value, q = +d.querySelector("[data-q]").value || 1, gd = +d.querySelector("[data-g]").value || 0, ask = +d.querySelector("[data-a]").value || 0;
          if (!item && !gd) { d.querySelector("[data-e]").textContent = "내가 줄 물건이나 골드를 골라 주세요."; return; }
          bt.disabled = true;
          b.naru.mutate("church:offer", { token: b.token, to: o.id, item: item, qty: q, gold: gd, ask: ask }).then(function () { d.remove(); say("🤝 " + esc(o.nick) + "님에게 거래를 제안했어요. 답을 기다려요."); })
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
    var IMG = null, last = 0, tick = 0, leaving = false, going = "";
    art().then(function (i) { IMG = i; requestAnimationFrame(loop); }, function (e) { hint.textContent = "⚠ " + (e.message || e); });
    function drawChar(raw, face, x0, y0, fi) {
      var x = Math.round(x0 - 16), y = Math.round(y0 - 31), F = framesFor(raw, face);
      g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x + 10, y + 30, 12, 2);
      if (F && F.f) g.drawImage(F.f[fi % 4], x, y);
      else if (F && F.png && F.png.complete && F.png.naturalWidth) { var im = F.png, s = Math.min(32 / im.naturalWidth, 32 / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; g.drawImage(im, x + (32 - w) / 2, y + 32 - h, w, h); }
      else { g.fillStyle = "#d6b36a"; g.fillRect(x + 12, y + 10, 8, 20); }
    }
    function emoMark(em, x0, y0, raw) { var F = framesFor(raw, null); if (!em || (F && F.f)) return; /* 도트 외형은 표정이 바뀌니 표시 없음, PNG 외형만 머리 옆에 감정 표시 */ g.font = "9px sans-serif"; g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText(em[2], Math.round(x0 + 11), Math.round(y0 - 26)); }
    function place(el, x, y) { if (!el) return; el.style.left = (x / W * 100) + "%"; el.style.top = (y / H * 100) + "%"; }
    function loop(t) {
      if (!cv.isConnected) { if (CUR === me) CUR = null; cleanup(); return; }
      var dt = Math.min(.05, (t - last) / 1000 || 0); last = t; tick++;
      var dx = 0, dy = 0, RS = window.LibidoRest ? window.LibidoRest.resting("study") : null;
      if (RS) { if (!studying) { studying = 1; P.x = GBACK.x; P.y = GBACK.y; } if (!restUI && !restMin) { restUI = window.LibidoRest.open(ov, false, function (min) { restUI = null; if (min) restMin = true; }); if (restUI) { restUI.el.classList.add("lrs-float"); var rx = restUI.el.querySelector("[data-close]"); if (rx) rx.hidden = true; } } }
      if (!RS && studying && !sWait) { studying = 0; restMin = false; if (restUI) { restUI.close(); restUI = null; } }
      if (!leaving && !studyAsk && CUR === me && !blocked())   /* (2026-12-23) 성경 공부 중에도 WASD로 걸을 수 있게 */ { if (keys.l) dx -= 1; if (keys.r) dx += 1; if (keys.u) dy -= 1; if (keys.d) dy += 1; }
      var moving = !!(dx || dy);
      if (moving) { var sp = 60 * dt, l = Math.hypot(dx, dy); dx = dx / l * sp; dy = dy / l * sp; if (free(P.x + dx, P.y)) P.x += dx; if (free(P.x, P.y + dy)) P.y += dy; lastMove = Date.now(); closeMenu(); }
      P.ft += dt; if (P.ft > (moving ? .12 : .23)) { P.ft = 0; P.fi++; }
      g.drawImage(IMG, 0, 0);
      /* 사제관 계단 반짝임 */
      var a = .25 + .2 * Math.sin(tick / 12), gr = g.createRadialGradient(66, 176, 1, 66, 176, 18);
      gr.addColorStop(0, "rgba(255,214,120," + a + ")"); gr.addColorStop(1, "rgba(255,214,120,0)"); g.fillStyle = gr; g.fillRect(44, 154, 44, 44);
      g.fillStyle = "rgba(255,230,160," + (a + .3) + ")"; var ay = 160 + Math.round(Math.sin(tick / 10) * 2); g.fillRect(65, ay, 3, 5); g.fillRect(63, ay + 5, 7, 1); g.fillRect(64, ay + 6, 5, 1); g.fillRect(65, ay + 7, 3, 1);
      /* 기도실 문 반짝임 */
      var a2 = .22 + .18 * Math.sin(tick / 12 + 1.5), gr2 = g.createRadialGradient(140, 112, 1, 140, 112, 16);
      gr2.addColorStop(0, "rgba(255,230,170," + a2 + ")"); gr2.addColorStop(1, "rgba(255,230,170,0)"); g.fillStyle = gr2; g.fillRect(120, 92, 40, 40);
      g.fillStyle = "rgba(255,236,180," + (a2 + .3) + ")"; var by = 104 - Math.round(Math.sin(tick / 10) * 2); g.fillRect(139, by + 2, 3, 5); g.fillRect(137, by + 2, 7, 1); g.fillRect(138, by + 1, 5, 1); g.fillRect(139, by, 3, 1);
      drawCandles(t);   /* (2026-12-29) 촛불 */
      /* 사람들: 아래(앞)에 있는 사람이 나중에 그려진다 */
      var now = Date.now(), list = [];
      Object.keys(OTH).forEach(function (id) {
        var o = OTH[id], ddx = o.tx - o.x, ddy = o.ty - o.y, dist = Math.hypot(ddx, ddy), mv = dist > .5;
        /* (2026-12-23) 멀면 순간이동 대신 빠르게 걸어가 따라잡는다 (위치가 8초마다 오므로) */
        if (dist > 400) { o.x = o.tx; o.y = o.ty; } else if (mv) { var st = Math.min(dist, Math.max(o.lv ? 70 : 64, dist * (o.lv ? 5 : 1.5)) * dt); o.x += ddx / dist * st; o.y += ddy / dist * st; }
        o.ft += dt; if (o.ft > (mv ? .12 : .23)) { o.ft = 0; o.fi++; }
        list.push({ y: o.y, f: function () { var em = o.emoUntil > now ? o.emo : null; drawChar(AVRAW[id], em ? em[1] : null, o.x, o.y, o.fi); emoMark(em, o.x, o.y, AVRAW[id]); } });
        if (!o.tag) { o.tag = document.createElement("div"); o.tag.className = "ch-name " + (o.job === "뱀파이어" ? "v" : "p"); ov.appendChild(o.tag); }
        if (o.tag.textContent !== o.nick) o.tag.textContent = o.nick || "";
        place(o.tag, o.x, o.y + 2); if (o.bub) place(o.bub, o.x, o.y - 41);
      });
      list.push({ y: P.y + .01, f: function () { var em = myEmoUntil > now ? myEmo : null; drawChar(myRaw, em ? em[1] : null, P.x, P.y, P.fi); emoMark(em, P.x, P.y, myRaw); } });
      if (P.bub) place(P.bub, P.x, P.y - 33);
      /* (2026-12-15) 내 닉네임도 발밑에 */
      if (!P.tag) { var pl = (window.__LIBIDO_BOOT || {}).player || {}; if (pl.nick) { P.tag = document.createElement("div"); P.tag.className = "ch-name me " + (pl.job === "뱀파이어" ? "v" : "p"); P.tag.textContent = pl.nick; ov.appendChild(P.tag); } }
      if (P.tag) place(P.tag, P.x, P.y + 2);
      list.sort(function (p, q) { return p.y - q.y; }).forEach(function (c) { c.f(); });
      if (leaving) { g.fillStyle = "rgba(0,0,0," + Math.min(1, leaving / 24) + ")"; g.fillRect(0, 0, W, H); leaving++;
        if (leaving === 26) { cleanup(); box.remove(); if (going === "prayer") { prayer(host, choice); return; } host.__chFrom = "room"; choice.hidden = false; goRoom.click(); return; } }
      else if (inR(STAIR, P.x, P.y)) { leaving = 1; going = "room"; hint.innerHTML = "<b>사제관</b>으로 내려가는 중…"; }
      else if (inR(GATE, P.x, P.y - 2)) { if (window.LibidoRest) { if (!studying && !studyAsk) { studyAsk = true; keys = {}; askStudy(); } } else { leaving = 1; going = "prayer"; hint.innerHTML = "<b>기도실</b>로 들어가는 중…"; } }
      requestAnimationFrame(loop);
    }
  }
  /* 기도실 — 기도를 올려 능력치를 높이는 곳 (준비 중).
     나중에 window.LibidoPrayer = { open: function (box, back) {…} } 를 만들면 이 자리에 그 화면이 열린다. back() 을 부르면 성당 문 앞으로 돌아간다. */
  function prayer(host, choice) {
    var box = document.createElement("div"); box.className = "ch-prayer";
    function back() { box.remove(); host.__chFrom = "prayer"; scene(choice); }
    host.appendChild(box);
    if (window.LibidoPrayer && typeof window.LibidoPrayer.open === "function") { try { window.LibidoPrayer.open(box, back); return; } catch (e) {} }
    box.innerHTML = "<div class='ch-pr-card'><small>Chapel of Prayer</small><h3>기도실</h3><p>촛불 앞에서 조용히 기도를 올리는 곳이에요.<br>기도를 올리면 <b>능력치를 조금씩 올릴 수 있는</b> 곳이 될 거예요.</p><p class='ch-pr-soon'>🕯 아직 준비 중이에요. 곧 열릴 거예요.</p><button type='button' data-back>← 성당으로</button></div>";
    box.querySelector("[data-back]").onclick = back;
  }
  /* 성당 고르기 화면이 뜨면 성당 안 화면으로 바꾼다 */
  function scan() {
    document.querySelectorAll(".lroom .lr-choice:not([hidden])").forEach(function (c) { if (c.querySelector("[data-go='room']")) scene(c); });
    outside();
  }
  function boot() { if (!document.body) return setTimeout(boot, 200); scan(); new MutationObserver(scan).observe(document.body, { childList: true, subtree: true }); art(); }
  boot();
  window.LibidoChurch = { walkable: walk, prayer: prayer, emotion: emotion };
})();
