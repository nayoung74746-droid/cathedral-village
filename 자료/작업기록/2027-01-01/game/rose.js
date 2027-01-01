/* 무덤가 장미 화단 (2026-12-27) — 지도에서 「무덤가」를 누르면 쓰러진 사람 창(grave.js, 왼쪽 아래)과 따로 화면 가운데에 뜬다
   성직자 백장미 · 뱀파이어 흑장미 · 화분 3개 · 씨앗 심기 → 물 한 번 → 20분마다 한 단계(씨앗 → 새싹 → 봉오리 → 꽃) → 1시간 뒤 꽃
   꽃 따기: 백장미 성수 비약 1개 / 흑장미 혈액 팩 1개 + 꽃잎 1~3개 (꽃잎은 가방에서 개당 40골드에 되팔기) · 씨앗은 주점가 상점 150골드
   서버: grave:rose { act: get · plant · water · pick, i } (_naru/mutations/grave.js) · 그림: 녹슨 철 십자가를 감는 덩굴 장미(시안 F) + 떨어지는 꽃잎(시안 E) */
(function () {
  if (window.LibidoRose) return;
  function B() { return window.__LIBIDO_BOOT || {}; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var css = document.createElement("style");
  css.textContent =
    "#rs-win{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:100440;width:min(560px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;background:#140a0e;border:2px solid #b8566c;box-shadow:0 0 0 4px #0a0507,0 18px 50px #000;color:#f0d4a5;font:13px/1.5 'Nanum Myeongjo',serif;scrollbar-width:none}" +
    "#rs-win::-webkit-scrollbar{display:none}" +
    "#lui .card .jb+.rs-bqs{display:block;margin:1px 0 2px;line-height:0}#lui .card .jb+.rs-bqs .rs-bq{width:26px;height:26px;margin:0 2px}" +
    "#rs-win .hd{display:flex;align-items:center;gap:8px;padding:9px 12px;background:linear-gradient(#2a1018,#180a0e);border-bottom:2px solid #b8566c;cursor:move;user-select:none}" +
    "#rs-win .hd h2{margin:0;flex:1;font-size:16px;font-weight:400;color:#f0d4a5}" +
    "#rs-win button{font:inherit;font-size:13px;color:#f0d4a5;background:#2a1018;border:1px solid #b8566c;padding:6px 10px;min-height:32px;cursor:pointer}" +
    "#rs-win button:hover{background:#3a1622}#rs-win button[disabled]{opacity:.45;cursor:default}#rs-win button.go{background:#5a1a2a;border-color:#e0c080}" +
    "#rs-win .bd{padding:12px}#rs-win .intro{font-size:12px;color:#bfae9c;margin:0 0 10px;line-height:1.7}#rs-win .intro b{color:#f0d4a5;font-weight:400}" +
    "#rs-win .bed{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}" +
    "#rs-win .pot{background:#1a0c12;border:1px solid #3a1c26;padding:10px 8px 8px;text-align:center}" +
    "#rs-win .pot.bloom{border-color:#e0c080;box-shadow:0 0 14px #e0c08033 inset}" +
    "#rs-win canvas{width:112px;height:112px;image-rendering:pixelated;display:block;margin:0 auto}" +
    "#rs-win .pot h4{margin:4px 0 2px;font-size:13px;font-weight:400;color:#f0d4a5}" +
    "#rs-win .st{font-size:11px;color:#a8979f;min-height:34px;line-height:1.5}#rs-win .st.need{color:#f0b0a0}" +
    "#rs-win .bar{height:6px;background:#2a1018;border:1px solid #3a1c26;margin:4px 6px 6px}#rs-win .bar i{display:block;height:100%;background:linear-gradient(90deg,#6a8a5a,#a8d8a0)}" +
    "#rs-win .pot button{width:100%}" +
    "#rs-win .bag{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px;padding-top:10px;border-top:1px dashed #3a1c26;font-size:12px;align-items:center}" +
    "#rs-win .it{display:inline-flex;align-items:center;gap:4px;background:#0e070a;border:1px solid #3a1c26;padding:2px 8px 2px 2px}#rs-win .it em{font-style:normal;color:#ffd98a}" +
    "#rs-win .ic{width:24px;height:24px;display:inline-block;image-rendering:pixelated;background-repeat:no-repeat}" +
    "#rs-win .ft{display:flex;gap:8px;align-items:center;margin-top:10px;font-size:11px;color:#a8979f}#rs-win .ft span{flex:1}" +
    "#rs-win .msg{min-height:20px;margin-top:8px;font-size:12px;color:#ffd98a;text-align:center}" +
    "#rs-win .bq{margin-top:12px;background:#1a0c12;border:1px solid #3a1c26;padding:10px}#rs-win .bq h3{margin:0 0 4px;font-size:14px;font-weight:400;color:#f0d4a5;display:flex;align-items:center;gap:6px}#rs-win .bq p{margin:0 0 8px;font-size:11px;color:#a8979f}" +
    "#rs-win .bq .row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#rs-win .bq select,#rs-win .bq input{font:inherit;font-size:13px;color:#f0d4a5;background:#0e070a;border:1px solid #3a1c26;padding:5px 6px;min-height:32px}#rs-win .bq select{flex:1 1 140px}#rs-win .bq input{flex:2 1 180px}" +
    ".rs-bq{display:inline-block;width:18px;height:18px;margin-left:3px;vertical-align:-3px;background:center/contain no-repeat;image-rendering:pixelated;cursor:help}" +
    "@media(max-width:520px){#rs-win .bed{grid-template-columns:1fr 1fr}#rs-win canvas{width:88px;height:88px}}";
  document.head.appendChild(css);

  var ST = null, AT = 0, TK = 0, win = null, busy = false, msgT = 0;
  var STAGES = ["씨앗", "새싹", "봉오리", "꽃"];
  /* (2026-12-27) 장미 꽃다발 선물 — 꽃잎 5장 · 받은 사람 이름 옆에 3일 동안 꽃다발 (서버 grave:rose act bouquet · bqlist) */
  var BQI = {"1": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAA7ElEQVR4nGNgGAWjYKQDRkoNuHFmx38GBgYGdT0LBgYGBoabl04wMDAwMFw4d4GBgYGBISKtAq8dTJQ6gFLAQkgBIR/CAEycVDD4QwAGcPkQPSRIBYM/BAj5ED2Vo6cZAyOD/8jmoKsfvCEQNcvjPwMD6T6EAWJzxeANAUKA2FyxieEAAwMDA4MfgwNW9QMeAiTXBStmdfzHJ4+eZmBpaVnaDqx2DZ0QOLGgAK/P0YFFwgSizB7wECA6F3zY9ocmDhjwECA5Fzw4MAFvWlBwKCDJzAEPgVEHkN0qXlARgJIWEjo2kGXWgIfAKAAAofpSZ6ylF3MAAAAASUVORK5CYII=", "2": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAA7klEQVR4nGNgGAWjYKQDRkoNqFJx+M/AwMAQxsPHwMDAwLDqyycGBgYGhgNvHjAwMDAwHPvwAK8dTJQ6gFLAQkgBIR/CAEycVDD4QwAGcPkQPSRIBQMeAgRzgZWAwn988uipnNRcMeAhgDMNRM3y+M/AwMCwLG0HAR9CQojcXDF4Q4AQIDZXKHRpQBhl2M0ZvCGAHvcwQCjfo6dyBQaN/9jEYWDAQ4Do2vDEggK85QE6sEiYQJTZAx4CROeCD9v+0MQBAx4CJLeIHhyYgDctKDgUkGTmgIfAqAPIbhUvqAhASQsJHRvIMmvAQ2AUAADjnVU/lVCShQAAAABJRU5ErkJggg=="};
  var BQ = { list: [], people: [], cost: 5, days: 3 }, BQTO = "", BQMSG = "";
  function now() { return ST ? ST.now + (Date.now() - AT) : Date.now(); }
  function stageOf(p) {
    if (!p || !p.t) return -1;
    if (!p.w) return 0;
    return Math.max(0, Math.min(3, Math.floor((now() - p.w) / ST.step)));
  }
  function fmt(ms) { ms = Math.max(0, ms); var m = Math.ceil(ms / 60000), h = Math.floor(m / 60); return (h ? h + "시간 " : "") + (m % 60 ? m % 60 + "분" : (h ? "" : "1분 미만")); }

  /* ---------- 도트 (32×32) ---------- */
  function px(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w || 1, h || 1); }
  function drawPot(g, stage, white, wet) {
    g.clearRect(0, 0, 32, 32);
    var st = "#3e6a34", st2 = "#2a4a24", lf = "#5a9a48", lf2 = "#3e7a34", hl = "#a8d890";
    var Pc = white ? { a: "#fffaf0", b: "#ece4d6", c: "#c8bca8", d: "#a89a88", acc: "" } : { a: "#7a2440", b: "#5a1a30", c: "#3a1020", d: "#24080f", acc: "#d0304e" };
    px(g, wet ? "#2a1810" : "#4a3020", 6, 26, 20, 3); px(g, wet ? "#3a2418" : "#5e3e28", 8, 25, 16, 1); if (wet) { px(g, "#7a9ac0", 10, 26); px(g, "#7a9ac0", 21, 27); }
    px(g, "#2a2a32", 15, 4, 2, 22); px(g, "#2a2a32", 10, 9, 12, 2); px(g, "#4a4a56", 15, 4, 1, 22); px(g, "#4a4a56", 10, 9, 12, 1); px(g, "#2a2a32", 14, 3, 4, 1); px(g, "#2a2a32", 9, 8, 1, 4); px(g, "#2a2a32", 22, 8, 1, 4);
    px(g, "#6a3a2a", 16, 14, 1, 2); px(g, "#6a3a2a", 12, 10, 1, 1);
    if (stage < 0) return;
    if (stage === 0) { px(g, "#8a6a40", 12, 24, 2, 1); px(g, "#b08a50", 12, 23, 2, 1); return; }
    function leaf(x, y, d) { if (d < 0) { px(g, lf, x - 3, y, 4, 2); px(g, lf2, x - 3, y + 1, 2, 1); px(g, hl, x - 2, y); } else { px(g, lf, x, y, 4, 2); px(g, lf2, x + 2, y + 1, 2, 1); px(g, hl, x + 1, y); } }
    if (stage === 1) { px(g, st, 12, 19, 1, 6); leaf(12, 19, -1); return; }
    px(g, st, 12, 7, 1, 18); px(g, st2, 12, 15, 1, 10);
    [[12, 19], [13, 15], [17, 12], [19, 10], [14, 8], [11, 10]].forEach(function (q, i) { if (stage === 2 && i > 3) return; px(g, st, q[0], q[1], 2, 1); });
    leaf(12, 20, -1); leaf(19, 11, 1); leaf(10, 11, -1);
    function bud(x, y) { px(g, st, x - 1, y + 3, 4, 2); px(g, Pc.b, x, y, 2, 3); px(g, Pc.a, x, y, 1, 2); px(g, Pc.c, x + 1, y + 2, 1, 1); if (Pc.acc) px(g, Pc.acc, x, y); }
    if (stage === 2) { bud(19, 6); bud(10, 14); return; }
    var sw = (TK >> 4) % 4 === 1 ? 1 : (TK >> 4) % 4 === 3 ? -1 : 0;
    function mini(x, y) { px(g, Pc.c, x - 1, y, 4, 3); px(g, Pc.b, x, y, 2, 2); px(g, Pc.a, x, y, 1, 1); px(g, Pc.d, x - 1, y + 2, 4, 1); if (Pc.acc) px(g, Pc.acc, x + 2, y); else px(g, "#ffffff", x + 1, y); }
    mini(19 + sw, 6); mini(9, 12); mini(14, 3); mini(20, 15);
    var f = (TK >> 1) % 48;
    if (f < 40) { var y = 8 + f * 0.45, x = 20 + Math.round(Math.sin(f / 5) * 2) - (f >> 4); px(g, Pc.b, x | 0, y | 0, 2, 1); px(g, Pc.a, x | 0, y | 0, 1, 1); }
    else px(g, Pc.b, 17, 25, 2, 1);
  }
  /* (2026-12-28) 꽃 따기 확률 — picked = { give(없으면 ''), q, rare, pet, n } */
  function pickMsg(pk) {
    var pq = pk.q != null ? pk.q : (pk.give ? 1 : 0);
    if (pk.rare) return "✨ 행운! 꽃을 땄더니 " + esc(name(pk.give)) + " " + pq + "개 · " + esc(name(pk.pet)) + " " + pk.n + "장이 나왔어요!";
    if (pk.give && pq) return "✂ 꽃을 땄어요! " + esc(name(pk.give)) + " " + pq + "개 · " + esc(name(pk.pet)) + " " + pk.n + "장을 가방에 넣었어요.";
    return "✂ 꽃을 땄어요. 이번엔 " + esc(name(pk.pet)) + " " + pk.n + "장만 나왔어요.";
  }
  function icon(n) {
    var F = window.__FUNIC && window.__FUNIC[n];
    if (F) return "<i class='ic' style=\"background:url('" + F + "') center/contain no-repeat\"></i>";
    var K = { "성수 비약": 24, "혈액 팩": 36, "하트 혈액 팩": 38 }[n];
    if (K == null) return "";
    return "<i class='ic' style='background-image:url(/game/ui/craft/items_r347.webp);background-size:1600% auto;background-position:" + ((K % 16) / 15 * 100).toFixed(3) + "% " + (Math.floor(K / 16) / 31 * 100).toFixed(3) + "%'></i>";
  }
  function name(n) { try { return window.LibidoCraft && window.LibidoCraft.name ? window.LibidoCraft.name(n) : n; } catch (e) { return n; } }

  /* ---------- 창 ---------- */
  function potHTML(p, i) {
    var s = stageOf(p), h = "<div class='pot" + (s === 3 ? " bloom" : "") + "'><canvas width='32' height='32' data-i='" + i + "'></canvas>";
    if (s < 0) {
      var have = (ST.bag && ST.bag[ST.seed]) || 0;
      h += "<h4>빈 화분</h4><div class='st'>" + esc(name(ST.seed)) + "을 심어 보세요.</div>";
      h += "<button type='button' data-a='plant' data-i='" + i + "'" + (have ? "" : " disabled") + ">" + (have ? "🌱 씨앗 심기" : "씨앗이 없어요") + "</button>";
    } else {
      var white = p.t === 1, pct = s === 3 ? 100 : p.w ? Math.round(Math.max(0, Math.min(1, (now() - p.w) / (3 * ST.step))) * 100) : 0;
      h += "<h4>" + (white ? "백장미" : "흑장미") + " · " + STAGES[s] + "</h4><div class='bar' aria-hidden='true'><i style='width:" + pct + "%'></i></div>";
      if (s === 3) h += "<div class='st'>활짝 피었어요!</div><button type='button' class='go' data-a='pick' data-i='" + i + "'>✂ 꽃 따기</button>";
      else if (p.w) h += "<div class='st'>💧 자라는 중<br><span data-left='" + i + "'>" + fmt(p.w + 3 * ST.step - now()) + "</span> 뒤 꽃이 펴요</div><button type='button' disabled>자라는 중…</button>";
      else h += "<div class='st need'>흙이 말랐어요.<br>물을 주면 1시간 뒤 꽃이 펴요.</div><button type='button' data-a='water' data-i='" + i + "'>💧 물 주기</button>";
    }
    return h + "</div>";
  }
  function bodyHTML() {
    if (!ST) return "<p class='intro'>불러오는 중…</p>";
    var W = ST.t === 1, b = ST.bag || {};
    var h = "<p class='intro'>무덤가 한쪽, 묘비 사이 작은 화단. " + (W ? "성직자는 <b>백장미</b>를" : "뱀파이어는 <b>흑장미</b>를") + " 키울 수 있어요. 씨앗을 심고 물을 한 번 주면 <b>1시간 뒤</b> 꽃이 펴요. 꽃을 따면 꽃잎 1~3장은 항상, <b>" + esc(name(ST.give)) + " 1개</b>는 " + Math.round((ST.pGive != null ? ST.pGive : 0.5) * 100) + "% 확률로 주고, " + Math.round((ST.pRare != null ? ST.pRare : 0.1) * 100) + "%는 행운으로 <b>" + esc(name(ST.rare || ST.give)) + " " + (ST.rareN || 1) + "개</b>예요.</p>";
    h += "<div class='bed'>" + ST.pots.map(potHTML).join("") + "</div>";
    h += "<div class='bag'>가방: " + [ST.seed, ST.give].concat(ST.rare && ST.rare !== ST.give ? [ST.rare] : [], [ST.pet]).map(function (n) { return "<span class='it'>" + icon(n) + esc(name(n)) + " <em>×" + (b[n] || 0) + "</em></span>"; }).join("") + "</div>";
    var pets = b[ST.pet] || 0, ppl = BQ.people || [];
    h += "<div class='bq'><h3><i class='rs-bq' style=\"background-image:url('" + BQI[ST.t] + "')\"></i>" + (W ? "백장미" : "흑장미") + " 꽃다발 보내기</h3><p>꽃잎 " + BQ.cost + "장을 묶어 보내면, 받은 사람 이름 옆에 " + BQ.days + "일 동안 꽃다발이 피어요. (지금 꽃잎 " + pets + "장)</p>" +
      "<div class='row'><select data-bqto aria-label='받을 사람'><option value=''>받을 사람 고르기</option>" + ppl.map(function (x) { return "<option value='" + esc(x.member) + "'" + (x.member === BQTO ? " selected" : "") + ">" + esc(x.nick) + " · " + esc(x.job || "") + "</option>"; }).join("") + "</select>" +
      "<input data-bqmsg maxlength='40' placeholder='짧은 한마디 (선택, 40자)' value='" + esc(BQMSG) + "'><button type='button' data-a='bouquet'" + (pets >= BQ.cost ? "" : " disabled") + ">💐 보내기</button></div></div>";
    h += "<div class='ft'><span>씨앗은 주점가 상점(기타)에서 150골드 · 꽃잎은 가방에서 개당 40골드에 팔 수 있어요.</span><button type='button' data-a='shop'>🛒 상점</button></div>";
    return h + "<div class='msg' role='status' aria-live='polite'></div>";
  }
  function paint() {
    if (!win || !ST) return;
    [].forEach.call(win.querySelectorAll("canvas[data-i]"), function (c) { var p = ST.pots[+c.getAttribute("data-i")], g = c.getContext("2d"); drawPot(g, stageOf(p), p && p.t === 1, p && !!p.w && stageOf(p) < 3); });
  }
  var lastSig = "";
  function sig() { return ST ? ST.pots.map(stageOf).join(",") : ""; }
  function render() {
    if (!win) return;
    var bd = win.querySelector(".bd"), m = bd.querySelector(".msg"), keep = m ? m.innerHTML : "", st = bd.querySelector("[data-bqto]"), mi = bd.querySelector("[data-bqmsg]");
    if (st) BQTO = st.value; if (mi) BQMSG = mi.value;
    var foc = document.activeElement === mi;
    bd.innerHTML = bodyHTML(); lastSig = sig();
    if (keep && Date.now() < msgT) bd.querySelector(".msg").innerHTML = keep;
    if (foc) { var mi2 = bd.querySelector("[data-bqmsg]"); if (mi2) { mi2.focus(); mi2.setSelectionRange(mi2.value.length, mi2.value.length); } }
    paint();
  }
  function say(t) { if (!win) return; var m = win.querySelector(".msg"); if (m) m.innerHTML = t; msgT = Date.now() + 6000; }
  function load() {
    var b = B(); if (!b.naru || !b.token) return;
    b.naru.mutate("grave:rose", { token: b.token, act: "get" }).then(function (s) { ST = s; AT = Date.now(); render(); })
      .catch(function (e) { if (win) win.querySelector(".bd").innerHTML = "<p class='intro'>⚠ " + esc((e && e.message) || "불러오지 못했어요.") + "</p>"; });
  }
  function after() {
    var b = B();
    try { if (window.LibidoBag && window.LibidoBag.reload) window.LibidoBag.reload(); } catch (e) {}
    try { b.naru.query("game:me", { token: b.token }).then(function (p) { if (p && b.player) Object.assign(b.player, p); var gv = document.getElementById("goldv"); if (gv && p && p.gold != null) gv.textContent = Number(p.gold).toLocaleString("ko-KR"); }); } catch (e) {}
  }
  function act(a, i, msg) {
    var b = B(); if (busy || !b.naru) return; busy = true;
    var args = { token: b.token, act: a };   /* undefined·NaN 값은 보내지 않는다 (SDK: JSON 값만) */
    if (typeof i === "number" ? isFinite(i) : i != null && i !== "") args.i = i;
    if (msg != null) args.msg = String(msg);
    b.naru.mutate("grave:rose", args).then(function (s) {
      if (s.list) { BQ.list = s.list; decorate(true); }
      if (s.sent && win) { BQTO = ""; BQMSG = ""; var e1 = win.querySelector("[data-bqto]"), e2 = win.querySelector("[data-bqmsg]"); if (e1) e1.value = ""; if (e2) e2.value = ""; }
      ST = s; AT = Date.now(); render();
      if (s.planted) say("🌱 " + esc(s.planted) + " 씨앗을 심었어요. 물을 주세요.");
      if (s.watered) say("💧 물을 줬어요. 1시간 뒤에 꽃이 펴요.");
      if (s.sent) say("💐 " + esc(s.sent.to) + "님에게 " + esc(s.sent.rose) + " 꽃다발을 보냈어요.");
      if (s.picked) say(pickMsg(s.picked)); if (0) say("✂ 꽃을 땄어요! " + esc(name(s.picked.give)) + " 1개 · " + esc(name(s.picked.pet)) + " " + s.picked.n + "장을 가방에 넣었어요.");
      after();
    }).catch(function (e) { say("⚠ " + esc((e && e.message) || "하지 못했어요.")); })
      .then(function () { busy = false; });
  }
  function close() { if (win) { win.remove(); win = null; } }
  function open() {
    if (!win) {
      win = document.createElement("div"); win.id = "rs-win"; win.setAttribute("role", "dialog"); win.setAttribute("aria-label", "무덤가 장미 화단");
      win.innerHTML = "<div class='hd'><h2>🌹 무덤가 장미 화단</h2><button type='button' data-x aria-label='닫기'>✕</button></div><div class='bd'></div>";
      document.body.appendChild(win);
      win.addEventListener("click", function (e) {
        e.stopPropagation();
        var t = e.target.closest("button"); if (!t || t.disabled) return;
        if (t.hasAttribute("data-x")) return close();
        var a = t.getAttribute("data-a");
        if (a === "shop") { close(); try { window.LibidoShop && window.LibidoShop.open(); } catch (er) {} return; }
        if (a === "bouquet") { var to = win.querySelector("[data-bqto]").value; if (!to) return say("받을 사람을 골라 주세요."); BQMSG = win.querySelector("[data-bqmsg]").value; return act("bouquet", to, BQMSG); }
        if (a) act(a, Number(t.getAttribute("data-i")));
      });
      /* 머리띠를 끌어서 옮기기 */
      var hd = win.querySelector(".hd");
      hd.addEventListener("pointerdown", function (e) {
        if (e.target.closest("button")) return;
        var r = win.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
        function mv(ev) { win.style.transform = "none"; win.style.left = Math.max(0, Math.min(innerWidth - 60, ev.clientX - dx)) + "px"; win.style.top = Math.max(0, Math.min(innerHeight - 40, ev.clientY - dy)) + "px"; }
        function up() { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); }
        addEventListener("pointermove", mv); addEventListener("pointerup", up);
      });
    }
    render(); load(); loadBq();
  }
  function loadBq() {
    var b = B(); if (!b.naru || !b.token) return;
    b.naru.mutate("grave:rose", { token: b.token, act: "bqlist" }).then(function (r) { BQ = r; decorate(true); if (win) render(); }).catch(function () {});
  }
  /* 이름 옆 꽃다발: 내 프로필 이름(#pnick) · 접속중 멤버 목록 · 관계도 프로필 창 */
  var BQSIG = "";
  function decorate(force) {
    var by = {}; (BQ.list || []).forEach(function (x) { if (!x.nick) return; var o = by[x.nick] || (by[x.nick] = { 1: [], 2: [] }); o[x.c === 2 ? 2 : 1].push(x.from || "누군가"); });
    var sg = JSON.stringify(by);
    function mark(el, nick) {
      var nx = el.nextElementSibling, has = nx && nx.classList && nx.classList.contains("rs-bqs") ? nx : null, o = by[nick];
      var html = o ? [1, 2].filter(function (c) { return o[c].length; }).map(function (c) { return "<i class='rs-bq' style=\"background-image:url('" + BQI[c] + "')\" title='" + esc((c === 1 ? "백장미" : "흑장미") + " 꽃다발 · 보낸 사람: " + o[c].join(", ")) + "'></i>"; }).join("") : "";
      if (!html) { if (has) has.remove(); return; }
      if (has && has.getAttribute("data-s") === html.length + sg) return;
      if (!has) { has = document.createElement("span"); has.className = "rs-bqs"; el.insertAdjacentElement("afterend", has); }
      has.innerHTML = html; has.setAttribute("data-s", html.length + sg);
    }
    var pn = document.getElementById("pnick"); if (pn) mark(pn, pn.textContent.trim());
    /* (2027-01-02) 왼쪽 위 내 카드(#lui)에는 이름이 없고 #pnick 은 숨어 있어서 내 꽃다발이 안 보였다 → 카드의 직업 줄 옆에 */
    var jb = document.querySelector("#lui .card .jb"), me = (B().player || {}).nick; if (jb && me) mark(jb, me);
    [].forEach.call(document.querySelectorAll("#mlist .mi > span:not(.av):not(.rs-bqs), .rl-name"), function (el) { mark(el, el.textContent.trim()); });
    BQSIG = sg;
  }
  setInterval(function () { decorate(); }, 2000);
  (function first() { var b = B(); if (b.naru && b.token) { loadBq(); setInterval(loadBq, 180000); } else setTimeout(first, 1500); })();
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && win) close(); });
  /* 지도에서 「무덤가」를 누르면 (grave.js 의 쓰러진 사람 창과 같은 자리) */
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest(".slot-cemetery .map-district,.slot-cemetery,.map-cemetery,[data-map-place='cemetery']"); if (!t) return;
    setTimeout(open, 0);
  }, true);
  setInterval(function () {
    TK++;
    if (!win || !ST) return;
    if (sig() !== lastSig) return render();
    paint();
    if (TK % 16 === 0) [].forEach.call(win.querySelectorAll("[data-left]"), function (s) { var p = ST.pots[+s.getAttribute("data-left")]; if (p && p.w) s.textContent = fmt(p.w + 3 * ST.step - now()); });
  }, 60);
  window.LibidoRose = { open: open, close: close, reload: load };
})();
