/* 리비도 마이룸 — 지도에서 성당·카타콤에 들어가면 열린다.
   성당: [기도실(준비 중)] / [사제관(내 거처)] 중에 고른다. 카타콤: 바로 내 거처.
   그림: 관리 콘솔 [마이룸 그림] 칸에서 올린 4장 (maplayout/roomassets 문서에 주소 저장). 없으면 game/room/*.png 를 찾는다.
   가구 목록·가격: room/roomdata.js (서버 가격표 _naru/modules/roomcat.js 와 같은 값)
   저장: room:save / 사기: room:buy / 불러오기: room:get
   놀러 가기: 내 방의 [놀러 가기] 또는 다른 사람 프로필 메뉴의 [방 구경하기] → 그 사람 방을 창으로 띄워 걸어 다니며 구경 (고칠 수는 없음)
   실시간 만남·채팅: room/meet.js — 방 주인과 놀러 온 사람이 서로 보이고, 아래 칸에 쓰면 말풍선 · 감정 표현은 표정 · 누르면 거래·선물·1:1·흡혈·기도·정화
   걷는 속도: 초당 67.2px (예전 64px에서 5% 빠르게)
   미리 배치·한꺼번에 사기 (2026-11-27): 꾸미기 중 [🛒 미리 배치]를 켜면 안 산 가구·벽지·바닥도 먼저 놓아 볼 수 있다 (반투명·서버엔 저장 안 됨)
     → [🛒 결제 (n)] 장바구니에서 사기 싫은 것은 체크 해제 → [선택한 것 사기] (room:buy 를 하나씩) · 체크 해제한 것은 방에서 빠진다
   (2026-12-28) 초상화 벽 가구: [방 꾸미기] › 🖼 초상화 칸 — id 'pt:<k>' · 3×2칸 · 위쪽 벽 3줄에만 · 꾸미기가 아닐 때 누르면 크게 보기
     그림·혼자 그리기·버리기는 game/fun.js LibidoPortrait, 가진 초상화는 room:get owned.pt (놀러 간 방은 data.pt)
   방 그림 배율 고정: 들어가서 처음 맞춘 크기로 잠근다 (church.js 의 fit 이 계속 다시 재면서 줄었다 커졌다 하던 것) — 창 크기를 바꿀 때만 다시 맞춘다 */
(function () {
  "use strict";
  var D = window.LIBIDO_ROOMDATA; if (!D) return;
  var T = 16, COLS = 14, ROWS = 11, WR = 3, OFF = 16, CW = (COLS + 2) * T, CH = (ROWS + 2) * T;
  var SDK = "https://sdk.naru.pub/sdk/1.1.0/naru.js";
  var ITEMS = D.items.map(function (r, i) { return { id: i, name: r[0], set: D.sets[r[1]], cat: D.cats[r[2]], x: r[3], y: r[4], w: r[5], h: r[6], tw: r[7], th: r[8], bw: r[9], bh: r[10], price: r[11], basic: !!(r[12] & 1), small: !!(r[12] & 2), surface: !!(r[12] & 4), light: !!(r[12] & 8) }; });
  var BYID = {}; ITEMS.forEach(function (it) { BYID[it.id] = it; });
  var BED = {}; Object.keys(D.bed).forEach(function (k) { BED[k] = D.bed[k].map(function (a) { return { n: a[0], ko: a[1], s: a.slice(2, 6), d: a.length > 6 ? a.slice(6, 10) : null }; }); });
  var IMG = {}, assetsP = null;
  function B() { return window.__LIBIDO_BOOT; }
  function load(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { no(new Error("그림을 불러오지 못했어요: " + src.split("/").pop())); }; i.src = src; }); }
  /* (2026-11-26) roomdata.js 의 art 주소가 있으면 그것을 먼저 쓴다. "a|b|c" 는 세로로 이어 붙인다 (가구 그림 4장) */
  function artSrc(k, fb) { var A = window.LIBIDO_ROOMDATA && window.LIBIDO_ROOMDATA.art; return (A && A[k]) || fb; }
  function loadArt(src) {
    if (src.indexOf("|") < 0) return load(src);
    return Promise.all(src.split("|").map(function (s) { return load(s); })).then(function (a) {
      if (a.some(function (x) { return !x; })) return null;
      var w = 0, h = 0; a.forEach(function (x) { w = Math.max(w, x.width); h += x.height; });
      var c = document.createElement("canvas"); c.width = w; c.height = h; var g = c.getContext("2d"), y = 0;
      a.forEach(function (x) { g.drawImage(x, 0, y); y += x.height; });
      c.naturalWidth = w; c.naturalHeight = h; c.complete = true; try { c.src = c.toDataURL(); } catch (e) { c.src = ""; } return c;
    });
  }
  function assets() {
    if (assetsP) return assetsP;
    assetsP = import(SDK).then(function (m) { return m.createNaru({ site: "444" }).collection("maplayout").get("roomassets"); })
      .then(function (d) { return (d && d.data) || {}; }).catch(function () { return {}; })
      .then(function (u) {
        var names = ["furniture", "walls", "floors", "bedparts"];
        return Promise.all(names.map(function (n) { return loadArt(artSrc(n, u[n] || ("room/" + n + ".png"))); })).then(function (a) { names.forEach(function (n, i) { IMG[n] = a[i]; }); return IMG; });
      });
    assetsP.catch(function () { assetsP = null; });
    return assetsP;
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* ---------- 모양 ---------- */
  var css = document.createElement("style");
  css.textContent =
    ".room-shell.lroom-on .room-scene,.room-shell.lroom-on .room-note,.room-shell.lroom-on .room-title,.room-shell.lroom-on [data-room-profile]{display:none!important}" +
    "html.lr-in #weather{display:none!important}" +
    ".lroom{display:grid;gap:10px;color:#efe3d6;font-size:13px;line-height:1.5}.lroom [hidden]{display:none!important}" +
    ".lroom button{font:inherit;color:#efe3d6;background:#211623;border:1px solid #3b2a3a;border-radius:4px;padding:6px 11px;cursor:pointer}.lroom button:hover{border-color:#d6b36a}" +
    ".lroom button:focus-visible{outline:2px solid #d6b36a;outline-offset:2px}.lroom button[aria-pressed=true],.lroom .go{background:#7a1f33;border-color:#b8566c}" +
    ".lr-choice{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;padding:6px 0}" +
    ".lr-choice button{display:grid;gap:6px;text-align:left;padding:18px;background:linear-gradient(145deg,#241923,#100c13);border:3px double #a27a4d;border-radius:6px}" +
    ".lr-choice b{font-size:18px;color:#f0d4a5}.lr-choice span{color:#bfae9c;font-size:13px}.lr-choice .soon{opacity:.75}" +
    ".lr-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.lr-seg{display:inline-flex;border:1px solid #3b2a3a;border-radius:5px;overflow:hidden}.lr-seg button{border:0;border-radius:0}" +
    ".lr-cv{display:block;width:100%;height:auto;image-rendering:pixelated;touch-action:none;background:#07050a;border-radius:3px}" +
    ".lr-hint{font-size:12px;color:#a8979f;margin:0;min-height:1.5em}.lr-gold{margin-left:auto;color:#d6b36a;font-variant-numeric:tabular-nums}" +
    ".lr-sel{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#211623;border:1px solid #d6b36a;border-radius:5px;padding:6px 10px}.lr-sel b{color:#d6b36a}" +
    /* (2026-11-27) 사기 확인은 화면 가운데 팝업 — 방 창 아래로 밀리거나 채팅창에 가려 [사기]가 안 눌리던 것 */
    ".lr-sel[data-buy]{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2147483300;max-width:min(92vw,420px);padding:14px 18px;font-size:14px;box-shadow:0 12px 36px #000d;justify-content:center;text-align:center}.lr-sel[data-buy] button{font-size:14px;padding:6px 16px}" +
    ".lr-sel[data-cpl]{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2147483300;max-width:min(92vw,460px);padding:14px 18px;font-size:14px;box-shadow:0 12px 36px #000d;justify-content:center;text-align:center}.lr-sel[data-cpl] button{font-size:13px;padding:6px 12px}" +
    ".lr-pv[aria-pressed=true]{background:#5d7d2c!important;border-color:#a7c86a!important;color:#f2ffd8!important}.lr-cartbtn{background:#7a1f33!important;border-color:#d6b36a!important}" +
    ".lr-cart{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2147483300;width:min(92vw,440px);max-height:80vh;display:grid;grid-template-rows:auto 1fr auto auto;gap:8px;background:#181019;border:1px solid #d6b36a;border-radius:6px;padding:14px;box-shadow:0 12px 36px #000d;font-size:13px}" +
    ".lr-cart h4{margin:0;color:#ffe2a0;font-size:15px}.lr-cart ul{list-style:none;margin:0;padding:0;overflow:auto;display:grid;gap:4px}.lr-cart li label{display:grid;grid-template-columns:auto 40px 1fr auto;gap:8px;align-items:center;padding:4px 6px;background:#211623;border:1px solid #3b2a3a;cursor:pointer}" +
    ".lr-cart li canvas{width:40px;height:40px;image-rendering:pixelated}.lr-cart .pr{color:#d6b36a;white-space:nowrap}.lr-cart .tot{display:flex;justify-content:space-between;color:#efe3d6}.lr-cart .tot b{color:#ffe2a0}.lr-cart .tot .no{color:#e06a6a}.lr-cart .lr-bar{justify-content:flex-end}" +
    ".lr-pad{display:none;grid-template-columns:repeat(3,48px);gap:4px;justify-content:center}.lr-pad button{height:44px;font-size:18px;padding:0;touch-action:none;user-select:none;-webkit-user-select:none}" +
    "@media (pointer:coarse){.lr-pad{display:grid}}" +
    ".lr-box{background:#181019;border:1px solid #3b2a3a;border-radius:6px;padding:10px;display:grid;gap:10px;min-width:0}" +
    ".lr-tabs{display:flex;flex-wrap:wrap;gap:4px}.lr-tabs button{padding:5px 9px}" +
    ".lr-fl{display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-size:12px;color:#a8979f}.lr-fl label{display:flex;gap:4px;align-items:center;cursor:pointer}" +
    ".lr-fl select{font:inherit;color:#efe3d6;background:#211623;border:1px solid #3b2a3a;border-radius:4px;padding:3px 6px}" +
    ".lr-pthd{grid-column:1/-1;display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12px;color:#d9cbb8}.lr-ptw{display:grid;gap:2px}.lr-ptw .lr-ptdel{font-size:10px;padding:1px 4px;opacity:.8}" +
    ".lr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:6px;max-height:340px;overflow:auto}" +
    ".lr-card{display:grid;gap:3px;justify-items:center;padding:6px 4px;text-align:center;font-size:11px;line-height:1.3}.lr-card canvas{width:56px;height:56px;image-rendering:pixelated}" +
    ".lr-card .nm{overflow-wrap:anywhere}.lr-card .pr{color:#d6b36a}.lr-card .own{color:#6fcf8a}" +
    ".lr-bed{display:grid;gap:8px;background:#211623;border:1px solid #d6b36a;border-radius:6px;padding:10px}.lr-btop{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start}" +
    ".lr-bprev{width:96px;height:128px;image-rendering:pixelated;background:#0d0911;border:1px solid #3b2a3a}.lr-bside{display:grid;gap:6px;align-content:start}.lr-bside b{color:#d6b36a;font-size:15px}" +
    ".lr-prow{display:grid;gap:3px}.lr-prow .lb{font-size:12px;color:#a8979f}.lr-prow .opts{display:flex;gap:4px;overflow-x:auto;padding-bottom:4px}" +
    ".lr-prow .opts button{padding:2px;flex:0 0 auto;display:grid;justify-items:center;gap:1px;font-size:10px;min-width:44px}.lr-prow canvas{width:40px;height:30px;image-rendering:pixelated}";
  document.head.appendChild(css);

  /* ---------- 방 하나 (열 때마다 새로 만든다) ---------- */
  var ROOMS = []; /* 열린 방들 (마지막 것이 키보드를 받는다) */
  function cur() { ROOMS = ROOMS.filter(function (x) { return x.cv.isConnected; }); return ROOMS[ROOMS.length - 1] || null; }
  var keys = {};
  var KM = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", a: "left", d: "right", w: "up", s: "down", A: "left", D: "right", W: "up", S: "down" };
  document.addEventListener("keydown", function (e) {
    var R = cur();
    if (!R || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.target.isContentEditable) return;
    if (document.querySelector(".lav-ov")) return;
    if (KM[e.key]) { keys[KM[e.key]] = true; e.preventDefault(); }
    if (e.key === "Escape") { if (R.close) R.close(); else R.cancel(); }
    if ((e.key === "Delete" || e.key === "Backspace") && R.sel) { R.removeSel(); e.preventDefault(); }
  });
  document.addEventListener("keyup", function (e) { if (KM[e.key]) keys[KM[e.key]] = false; });
  window.addEventListener("blur", function () { keys = {}; });

  function openRoom(host, place, visit) {
    host.innerHTML = "<p class='lr-hint'>방을 불러오는 중…</p>";
    var b = B(); if (!b) { host.innerHTML = "<p class='lr-hint'>게임 정보가 아직 준비되지 않았어요. 잠시 뒤 다시 들어와 주세요.</p>"; return; }
    var q = { token: b.token }; if (visit) q.member = visit.member;
    Promise.all([assets(), b.naru.query("room:get", q)]).then(function (r) { build(host, place, r[1] || {}, visit); })
      .catch(function (e) { host.innerHTML = "<p class='lr-hint'>⚠ " + esc(e && e.message || e) + "<br>관리자라면 관리 콘솔의 [마이룸 그림] 칸에서 그림 4장을 올려 주세요.</p>"; });
  }

  function build(host, place, info, visit) {
    var b = B(), FURN = IMG.furniture, WALLS = IMG.walls, FLOORS = IMG.floors, BP = IMG.bedparts;
    var S = info.data && Array.isArray(info.data.items) ? info.data : { wall: D.wall0, floor: D.floor0, items: [], next: 1 };
    if (!(S.wall >= 0 && S.wall < D.walls.length)) S.wall = D.wall0;
    if (!(S.floor >= 0 && S.floor < D.floors.length)) S.floor = D.floor0;
    S.next = Math.max(S.next || 1, S.items.reduce(function (m, p) { return Math.max(m, p.u + 1); }, 1));
    if (visit) S.items = S.items.slice();
    var OWN = info.owned || {}; OWN.i = OWN.i || {}; OWN.w = OWN.w || []; OWN.f = OWN.f || [];
    var gold = Number(info.gold || 0);
    var BY = {}; Object.keys(BYID).forEach(function (k) { BY[k] = BYID[k]; });
    /* (2026-12-28) 초상화 벽 가구 */
    var PTS = {}, PTOWN = {};
    (Array.isArray(OWN.pt) ? OWN.pt : []).forEach(function (q) { if (q && q.k) { PTS[q.k] = q; PTOWN[q.k] = 1; } });
    if (info.data && info.data.pt && typeof info.data.pt === "object") Object.keys(info.data.pt).forEach(function (k) { var q = info.data.pt[k]; if (q && q.k && !PTS[q.k]) PTS[q.k] = q; });
    function ptItem(q) {
      var id = "pt:" + q.k, L = window.LibidoPortrait, c = L ? L.draw(q) : document.createElement("canvas"); if (!L) { c.width = 46; c.height = 30; }
      BY[id] = { id: id, name: "초상화 · " + (L ? L.names(q) : ""), set: "초상화", cat: "wall", img: c, w: 46, h: 30, tw: 3, th: 2, bw: 3, bh: 2, price: 0, basic: false, small: false, surface: false, light: false, pt: q };
      return BY[id];
    }
    Object.keys(PTS).forEach(function (k) { ptItem(PTS[k]); });
    /* (2026-12-29) 전설 가구 — id 'lg:<k>' · 가방에 가진 개수만큼 놓는다 (가방에서는 안 빠짐 · 서버 room:save 가 확인) · 꾸미기가 아닐 때 누르면 쓰기 (room:lgUse)
       chalice 피눈물의 성배(붉게 맥박) · music 달을 삼킨 오르골(연주 + 달빛 방) · rose 영원히 피는 장미(반짝임) */
    var LGN = { chalice: "피눈물의 성배", music: "달을 삼킨 오르골", rose: "영원히 피는 장미" }, LGHAVE = {};
    /* (2026-12-29) 탁자 위에도 올리는 작은 소품 크기 (약 10px 도트 · small) */
    var LGPAL = { k: "#1a0c10", G: "#d8a840", Y: "#f8e0a0", g: "#8a5a20", R: "#a81828", r: "#e04858", P: "#3e2460", p: "#7a5aa8", M: "#f2e4a8", v: "#3f9a46", d: "#1e5a2a", s: "#ffc0dc" };
    var LGSPR = {
      chalice: ["kkkkkkkkkk", "kRrRRrRRRk", "kYGGRGGGgk", "kYGRRRGGgk", ".kGGRGGgk.", "..kGGGgk..", "...kGgk...", "...kGgk...", "..kGGGgk..", ".kYGGGGgk.", ".kkkkkkkk."],
      music: ["........kk.", ".......kMMk", "........kk.", ".kkkkkkkkk.", "kpppppppppk", "kPPPPPPPPPk", "kGGGGGGGGGk", "kPPPPYPPPPk", "kPPPPPPPPPk", ".kkkkkkkkk.", ".k.......k."],
      rose: ["...kkk...", "..kRrRk..", ".kRRrRRk.", ".kRrRRRk.", "..kRRRk..", "...kvk...", ".kk.vk...", "kvvkvk...", ".kk.vk...", "....vk...", "...kvk...", "....k...."]
    };
    Object.keys(LGN).forEach(function (k) {
      var SP = LGSPR[k], sw = SP[0].length, sh = SP.length, c = document.createElement("canvas"); c.width = 14; c.height = 14; var cg = c.getContext("2d"), ox = Math.floor((14 - sw) / 2), oy = 14 - sh;
      (function tick() {
        if (!document.body.contains(host)) return;
        cg.clearRect(0, 0, 14, 14); var t = Date.now() / 1000, a = k === "chalice" ? .28 + .22 * Math.sin(t * 3.4) : k === "music" ? .14 + .08 * Math.sin(t * 2) : .12 + .08 * Math.sin(t * 2.6);
        var gr = cg.createRadialGradient(7, 8, 1, 7, 8, 7); gr.addColorStop(0, k === "chalice" ? "rgba(255,40,64," + a + ")" : k === "music" ? "rgba(200,220,255," + a + ")" : "rgba(255,180,210," + a + ")"); gr.addColorStop(1, "rgba(0,0,0,0)");
        cg.fillStyle = gr; cg.fillRect(0, 0, 14, 14);
        SP.forEach(function (row, y) { for (var x = 0; x < row.length; x++) { var col = LGPAL[row[x]]; if (col) { cg.fillStyle = col; cg.fillRect(ox + x, oy + y, 1, 1); } } });
        if (k === "rose") { var f = Math.floor(t * 2) % 4; cg.fillStyle = "#ffc0dc"; if (f === 0) { cg.fillRect(11, 3, 1, 1); } else if (f === 2) { cg.fillRect(1, 4, 1, 1); } else { cg.fillStyle = "#fff6d0"; cg.fillRect(f === 1 ? 10 : 2, f === 1 ? 7 : 1, 1, 1); } }
        setTimeout(tick, 80);
      })();
      BY["lg:" + k] = { id: "lg:" + k, name: LGN[k], set: "전설", cat: "lg", img: c, w: 14, h: 14, tw: 1, th: 1, bw: 1, bh: 1, price: 0, basic: false, small: true, surface: false, light: false, lg: k };
    });
    if (!visit) b.naru.query("craft:bag", { token: b.token }).then(function (r) { LGHAVE = {}; ((r && r.items) || []).forEach(function (x) { Object.keys(LGN).forEach(function (k) { if (LGN[k] === x.n) LGHAVE[k] = Number(x.q) || 0; }); }); try { renderGrid(); } catch (e) {} }, function () {});
    var lgPlay = null;
    function lgTouch(it) {
      var k = it.lg, who = visit ? visit.member : undefined;
      if (k === "rose") { hint("🌹 영원히 피는 장미 — 누군가 영원을 맹세하며 바친 장미예요. 결코 시들지 않아요."); return; }
      if (k === "chalice") {
        if (!confirm("🩸 피눈물의 성배를 마실까요?\n혈액·정신력·이성·포만감이 가득 차고, 갈증·두려움이 사라져요. (하루 한 번)")) return;
        b.naru.mutate("room:lgUse", { token: b.token, host: who, kind: "chalice" }).then(function (r) {
          var p = b.player || {}; Object.keys((r && r.stats) || {}).forEach(function (c) { p[c] = r.stats[c]; });
          hint("🩸 성배를 한 모금 마셨어요… 온몸에 힘이 차올라요. (능력치 가득)"); try { window.dispatchEvent(new CustomEvent("libido:stats")); } catch (e) {}
        }, function (e) { hint("⚠ " + (e && e.message || e)); });
        return;
      }
      if (k === "music") {
        if (lgPlay) return; hint("🌙 오르골이 달빛 노래를 연주해요…");
        var MEL = [[76, .4], [79, .4], [83, .8], [81, .4], [79, .4], [76, .8], [74, .4], [76, .4], [79, .8], [72, 1.2], [76, .4], [79, .4], [84, .8], [83, .4], [81, .4], [79, 1.6]];
        try { var ac = new (window.AudioContext || window.webkitAudioContext)(), tt = ac.currentTime + .05;
          MEL.forEach(function (m) { var o = ac.createOscillator(), gn = ac.createGain(); o.type = "triangle"; o.frequency.value = 440 * Math.pow(2, (m[0] - 69) / 12);
            gn.gain.setValueAtTime(.0001, tt); gn.gain.exponentialRampToValueAtTime(.16, tt + .02); gn.gain.exponentialRampToValueAtTime(.0001, tt + m[1] * .95); o.connect(gn); gn.connect(ac.destination); o.start(tt); o.stop(tt + m[1]); tt += m[1] * .55; });
          setTimeout(function () { try { ac.close(); } catch (e) {} }, 9000); } catch (e) {}
        /* 달빛: 색은 그대로 두고 푸른 달빛만 덧씌운다 (screen) */
        var op = cv.offsetParent || document.body, mo = document.createElement("div");
        mo.style.cssText = "position:absolute;pointer-events:none;mix-blend-mode:screen;opacity:0;transition:opacity 1.2s;z-index:1;background:radial-gradient(ellipse at 50% 38%,rgba(190,210,255,.42),rgba(90,120,200,.22) 55%,rgba(40,60,140,.12))";
        mo.style.left = cv.offsetLeft + "px"; mo.style.top = cv.offsetTop + "px"; mo.style.width = cv.offsetWidth + "px"; mo.style.height = cv.offsetHeight + "px";
        if (getComputedStyle(op).position === "static" && op !== document.body) op.style.position = "relative";
        op.appendChild(mo); requestAnimationFrame(function () { mo.style.opacity = 1; });
        lgPlay = setTimeout(function () { mo.style.opacity = 0; setTimeout(function () { mo.remove(); lgPlay = null; }, 1300); }, 6500);
        b.naru.mutate("room:lgUse", { token: b.token, host: who, kind: "music" }).then(function (r) {
          var p = b.player || {}; Object.keys((r && r.stats) || {}).forEach(function (c) { p[c] = r.stats[c]; });
          hint("🌙 달빛 노래가 마음을 어루만져요. (오늘의 기운: " + (Object.keys((r && r.stats) || {})[0] === "reason" ? "이성" : "정신력") + " +20)"); try { window.dispatchEvent(new CustomEvent("libido:stats")); } catch (e) {}
        }, function () {});
      }
    }
    /* (2026-12-30) 💞 이어진 연인 방 전용 가구 — id 'cp:sofa' (2인 소파 · 그림은 767번 「진홍 장식 소파」) · 방이 이어져 있을 때만 한 방에 하나 · 끊기면 서버(mutations/plus.js)가 치운다 (Claude) */
    var CPON = !!(info.couple && info.couple.status === "on");
    if (CPON && BYID[767]) BY["cp:sofa"] = Object.assign({}, BYID[767], { id: "cp:sofa", name: "💞 2인 소파", set: "연인", basic: false, price: 0, cp: 1 });
    S.items.forEach(function (p) { if (typeof p.id === "string" && p.id.indexOf("bed:") === 0) ensureBed(p.id); });
    S.items = S.items.filter(function (p) { return BY[p.id]; });
    /* (2026-12-30) 연인 마이룸 잇기 — room:get 의 couple. 이어졌으면(status 'on') 두 방을 위아래로 붙여 그리고, 사이 벽(한 칸)과 아래 방 뒷벽(WR 줄)의 GX0~GX1 칸을 뚫어 통로를 낸다.
       (처음엔 좌우로 붙였는데 가운데 칸에서 그림이 절반으로 작아져서 위아래로 바꿈 · couple_rooms.lft = 위 방 주인)
       내 방(놀러 온 방이면 그 주인 방)만 꾸밀 수 있고, 연인 방은 보이기·걸어 다니기만. 내 자리(P)는 내 방 기준 좌표라 연인 방에 가면 P.y 가 0 보다 작거나 ROWS*T 보다 크다.
       실시간 만남 장소는 두 사람이 같도록 위 방 주인의 'room:<위>' (meet.js 가 R.place 를 쓴다) */
    var CP = info.couple || null, OWNER = visit ? visit.member : b.player.member, PS = null, OX = OFF, OY = OFF, PX = OFF, PY = 0, CWX = CW, CHX = CH, METOP = true, GX0 = 11, GX1 = 13, POCC = {};
    if (CP && CP.status === "on" && CP.partner && CP.lover) {
      PS = CP.partner.data && Array.isArray(CP.partner.data.items) ? CP.partner.data : { wall: D.wall0, floor: D.floor0, items: [] };
      if (!(PS.wall >= 0 && PS.wall < D.walls.length)) PS.wall = D.wall0;
      if (!(PS.floor >= 0 && PS.floor < D.floors.length)) PS.floor = D.floor0;
      if (PS.pt && typeof PS.pt === "object") Object.keys(PS.pt).forEach(function (k) { var q = PS.pt[k]; if (q && q.k && !BY["pt:" + q.k]) ptItem(q); });
      PS.items = PS.items.filter(function (p) { if (typeof p.id === "string" && p.id.indexOf("bed:") === 0) ensureBed(p.id); return p && BY[p.id]; });
      METOP = String(CP.left) === String(OWNER); CHX = CH * 2 - T;
      OY = METOP ? OFF : OFF + ROWS * T + T; PY = METOP ? OFF + ROWS * T + T : OFF;
      PS.items.forEach(function (p) { foot(BY[p.id], p.x, p.y).forEach(function (t) { POCC[t[0] + "," + t[1]] = 1; }); });
    }

    host.innerHTML =
      (visit
        ? "<div class='lr-bar'><b class='lr-who'>" + esc(visit.nick) + (PS ? " ♥ " + esc(CP.lover.nick) : "") + " 님의 방</b><button type='button' data-night aria-pressed='true'>밤 분위기</button><button type='button' data-close>나가기</button></div>"
        : "<div class='lr-bar'><button type='button' data-edit aria-pressed='false'>방 꾸미기</button>" +
          "<button type='button' data-night aria-pressed='true'>밤 분위기</button><button type='button' data-visit>놀러 가기</button><button type='button' data-couple hidden>💞 방 잇기</button>" +
          "<button type='button' class='lr-pv' data-pv aria-pressed='false' hidden title='안 산 가구도 먼저 놓아 보고, 마음에 드는 것만 한꺼번에 사요'>🛒 미리 배치</button><button type='button' class='lr-cartbtn' data-cart hidden>🛒 결제 (0)</button></div>") +
      "<canvas class='lr-cv' width='" + CWX + "' height='" + CHX + "' aria-label='" + (PS ? "이어진 두 방" : "내 방") + "'></canvas>" +
      "<div class='lr-sel' data-cpl hidden></div>" +
      "<div class='lr-sel' data-sel hidden><span data-sel-name></span><button type='button' data-sel-color hidden>색 바꾸기</button><button type='button' data-sel-del>가방에 넣기</button><button type='button' data-sel-done>다 됐어요</button></div>" +
      "<div class='lr-cart' data-cartbox hidden></div>" +
      "<div class='lr-sel' data-buy hidden><span data-buy-txt></span><button type='button' class='go' data-buy-ok>사기</button><button type='button' data-buy-no>그만두기</button></div>" +
      "<p class='lr-hint' data-hint></p>" +
      "<div class='lr-pad'><span></span><button type='button' data-d='up' aria-label='위'>▲</button><span></span><button type='button' data-d='left' aria-label='왼쪽'>◀</button><button type='button' data-d='down' aria-label='아래'>▼</button><button type='button' data-d='right' aria-label='오른쪽'>▶</button></div>" +
      "<section class='lr-box' data-box hidden><div class='lr-tabs' data-tabs></div>" +
      "<div class='lr-fl' data-fl><label><input type='checkbox' data-fown> 가진 것만</label><label>세트 <select data-fset><option value=''>전체</option></select></label><span data-count></span></div>" +
      "<div class='lr-bed' data-bed hidden><div class='lr-btop'><canvas class='lr-bprev' width='48' height='64'></canvas><div class='lr-bside'><b data-btitle>기본 침대 색 고르기</b>" +
      "<div class='lr-seg'><button type='button' data-bs='s'>1인</button><button type='button' data-bs='d'>2인</button></div>" +
      "<div class='lr-bar'><button type='button' class='go' data-bgo>이 침대 놓기</button><button type='button' data-brand>무작위</button><button type='button' data-bclose>닫기</button></div><p class='lr-hint' data-bmsg></p></div></div><div data-brows></div></div>" +
      "<div class='lr-grid' data-grid></div></section>";
    var $ = function (s) { return host.querySelector(s); };
    var cv = $(".lr-cv"), g = cv.getContext("2d"); g.imageSmoothingEnabled = false;
    var mode = "walk", night = true, tab = "bed", ghost = null, drag = null, sel = null, place = null, pendingBuy = null;
    var P = { x: COLS * 8, y: (ROWS - 1) * T + 12, moving: false, fi: 0, ft: 0 };
    /* (2026-11-27) 잠자기: 걷기 중 침대를 누르면 시트 위·이불 아래로 들어가 머리만 베개 위에 보인다. 움직이거나 다시 누르면 일어난다 */
    var sleep = null, SLEEPF = null;
    function sleepFace() {
      if (SLEEPF) return SLEEPF;
      var src = AV ? AV[0] : (AVP && AVP.complete && AVP.naturalWidth ? AVP : null);
      if (!src) return null;
      var c = document.createElement("canvas"); c.width = 32; c.height = 32; var x = c.getContext("2d"); x.imageSmoothingEnabled = false;
      if (src === AVP) { var s2 = Math.min(32 / AVP.naturalWidth, 32 / AVP.naturalHeight); x.drawImage(AVP, (32 - AVP.naturalWidth * s2) / 2, 32 - AVP.naturalHeight * s2, AVP.naturalWidth * s2, AVP.naturalHeight * s2); SLEEPF = c; return c; }
      x.drawImage(src, 0, 0);
      try { /* 눈 감기: 밝은 피부 사이의 어두운 점(눈)을 피부색으로 지우고 맨 아랫줄만 옆으로 한 칸 늘인다 */
        var d = x.getImageData(0, 0, 32, 32), D = d.data;
        var L = function (X, Y) { if (X < 0 || X > 31 || Y < 0 || Y > 31) return -1; var i = (Y * 32 + X) * 4; return D[i + 3] < 100 ? -1 : .3 * D[i] + .59 * D[i + 1] + .11 * D[i + 2]; };
        var cols = {}, dark = null;
        for (var Y = 6; Y < 24; Y++) for (var X = 1; X < 31; X++) { var l = L(X, Y); if (l >= 0 && l < 90 && L(X - 1, Y) > 170 && L(X + 1, Y) > 170) { (cols[X] = cols[X] || []).push(Y); if (!dark) { var k = (Y * 32 + X) * 4; dark = [D[k], D[k + 1], D[k + 2]]; } } }
        var put = function (X, Y, c3) { var i = (Y * 32 + X) * 4; D[i] = c3[0]; D[i + 1] = c3[1]; D[i + 2] = c3[2]; D[i + 3] = 255; };
        Object.keys(cols).forEach(function (k2) { var X2 = +k2, ys = cols[k2].sort(function (a, c2) { return a - c2; }), ym = ys[ys.length - 1], j = (ys[0] * 32 + X2 - 1) * 4, sk = [D[j], D[j + 1], D[j + 2]];
          ys.forEach(function (Y2) { if (Y2 !== ym) put(X2, Y2, sk); }); var out = X2 < 16 ? X2 - 1 : X2 + 1; if (L(out, ym) > 170) put(out, ym, dark); });
        x.putImageData(d, 0, 0);
      } catch (e) {}
      SLEEPF = c; return c;
    }
    /* 잠든 침대 그림: 기본 침대는 부품을 겹쳐서(시트 → 베개 → 틀 → 머리 → 이불 → 발치 틀), 가구 침대는 머리를 올린 뒤 아래쪽을 다시 그린다 */
    function sleepBed(p) {
      var it = BY[p.id], face = sleepFace(), c = document.createElement("canvas"); c.width = it.w; c.height = it.h; var x = c.getContext("2d"); x.imageSmoothingEnabled = false;
      if (typeof p.id === "string" && p.id.indexOf("bed:") === 0) {
        var o = bedOpt(p.id), dd = o.size === "d";
        var pp = function (cat, n, dx, dy, cut) { var q = part(cat, n), rr = cat === "pillow" ? q.s : (dd ? q.d : q.s); cut = cut || 0; x.drawImage(BP, rr[0], rr[1] + cut, rr[2], rr[3] - cut, dx, dy + 9 + cut, rr[2], rr[3] - cut); };
        if (dd) { pp("sheet", o.sheet, 0, 14); pp("pillow", o.pl, 6, 10); pp("pillow", o.pr, 28, 10); } else { pp("sheet", o.sheet, 1, 14); pp("pillow", o.pl, 9, 10); }
        pp("frame", o.frame, 0, 0);
        if (face) x.drawImage(face, 0, 0, 32, 22, (dd ? 13 : 16) - 16, 8, 32, 22);
        if (dd) pp("blanket", o.blanket, 0, 17); else pp("blanket", o.blanket, 1, 18);
        pp("frame", o.frame, 0, 0, 44);
      } else {
        drawItemTo(x, it, 0, 0);
        var top = Math.round(it.h * .1), cut = Math.round(it.h * .42);
        if (face) x.drawImage(face, 0, 0, 32, 22, Math.round(it.w / 2 - 16), top, 32, 22);
        var tmp = document.createElement("canvas"); tmp.width = it.w; tmp.height = it.h; drawItemTo(tmp.getContext("2d"), it, 0, 0);
        x.drawImage(tmp, 0, cut, it.w, it.h - cut, 0, cut, it.w, it.h - cut);
      }
      return c;
    }
    function drawItemTo(x, it, dx, dy) { if (it.img) x.drawImage(it.img, dx, dy); else x.drawImage(FURN, it.x, it.y, it.w, it.h, dx, dy, it.w, it.h); }
    function wake() {
      if (!sleep) return; var p = byU(sleep.u), it = p && BY[p.id];
      if (p) { P.x = Math.min(COLS * T - 6, Math.max(6, (p.x + it.tw / 2) * T)); P.y = Math.min(ROWS * T - 1, (p.y + it.th) * T + 6); }
      sleep = null; hint("잘 잤어요. 다시 걸을 수 있어요.");
    }
    var AV = null, AVP = null;
    try { var av = window.LibidoAvatar; AV = av && av.frames(b.player.avatar); if (!AV && av) { var cl = av.clean(b.player.avatar); if (cl.png) { AVP = new Image(); AVP.src = cl.png; } } } catch (e) {}
    var R = { cv: cv, sel: null, cancel: cancel, removeSel: removeSel, close: visit ? visit.close : null }; ROOMS.push(R);
    /* 실시간 만남·채팅 (room/meet.js): 이 방에 있는 사람(주인·놀러 온 사람)이 보이고 말풍선으로 이야기한다 */
    R.P = P; R.g = g; R.host = host; R.OFF = OFF; R.OX = OX; R.OY = OY; R.owner = visit ? visit.member : b.player.member; R.place = PS ? String(CP.left) : R.owner; R.mate = PS ? CP.lover.member : null; R.mode = function () { return mode; };

    function showGold() { if (!$(".lr-gold")) return; $(".lr-gold").textContent = "가진 골드 " + gold.toLocaleString("ko-KR") + " G"; }
    function setGold(n) { gold = n; b.player.gold = n; var gv = document.getElementById("goldv"); if (gv) gv.textContent = n.toLocaleString("ko-KR"); try { localStorage.setItem("gold", String(n)); } catch (e) {} showGold(); }
    showGold();

    /* 저장 (바꾼 뒤 잠깐 기다렸다가 서버에) */
    var saveT = null;
    /* 미리 배치: 안 산 것은 서버에 저장하지 않는다 (벽지·바닥은 가진 것 중 마지막 값으로) */
    var PV = false, REAL = { wall: S.wall, floor: S.floor }, PVW = null, PVF = null;
    function clean() { var o = {}; Object.keys(S).forEach(function (k) { o[k] = S[k]; }); o.items = S.items.filter(function (p) { return !p.pv; }); if (PVW != null) o.wall = REAL.wall; if (PVF != null) o.floor = REAL.floor; return o; }
    function save() { cartBtn(); clearTimeout(saveT); saveT = setTimeout(function () { b.naru.mutate("room:save", { token: b.token, data: clean() }).catch(function (e) { hint("⚠ 저장하지 못했어요: " + (e && e.message || e)); }); }, 700); }

    /* ---------- 기본 침대 ---------- */
    var BOPT = { size: "d", frame: "Black", sheet: "White", blanket: "Red", pl: "White", pr: "White" }, bedEdit = null;
    function bedKey(o) { return "bed:" + [o.size, o.frame, o.sheet, o.blanket, o.pl, o.pr].join("."); }
    function bedOpt(id) { var a = id.slice(4).split("."); return { size: a[0] === "s" ? "s" : "d", frame: a[1], sheet: a[2], blanket: a[3], pl: a[4], pr: a[5] || a[4] }; }
    function part(cat, n) { var L = BED[cat]; for (var i = 0; i < L.length; i++) if (L[i].n === n) return L[i]; return L[0]; }
    function composeBed(o) {
      var d = o.size === "d", W = d ? 48 : 32, c = document.createElement("canvas"); c.width = W; c.height = 64; var x = c.getContext("2d"); x.imageSmoothingEnabled = false;
      function pp(cat, n, dx, dy) { var q = part(cat, n), rr = cat === "pillow" ? q.s : (d ? q.d : q.s); x.drawImage(BP, rr[0], rr[1], rr[2], rr[3], dx, dy + 9, rr[2], rr[3]); }
      if (d) { pp("sheet", o.sheet, 0, 14); pp("blanket", o.blanket, 0, 17); pp("pillow", o.pl, 6, 10); pp("pillow", o.pr, 28, 10); pp("frame", o.frame, 0, 0); }
      else { pp("sheet", o.sheet, 1, 14); pp("blanket", o.blanket, 1, 18); pp("pillow", o.pl, 9, 10); pp("frame", o.frame, 0, 0); }
      return c;
    }
    function ensureBed(id) {
      if (BY[id]) return BY[id]; var o = bedOpt(id), d = o.size === "d", c = composeBed(o);
      BY[id] = { id: id, name: (d ? "2인" : "1인") + " 기본 침대", set: "기본 침대", cat: "bed", img: c, w: c.width, h: 64, tw: d ? 3 : 2, th: 4, bw: d ? 3 : 2, bh: 3, price: 0, basic: true, small: false, surface: false, light: false };
      return BY[id];
    }

    /* ---------- 칸 계산 ---------- */
    function blocks(it) { return it.cat !== "wall" && it.cat !== "rug" && !it.small; }
    function foot(it, x, y) { var a = []; if (!blocks(it)) return a; var fy = y + it.th - it.bh; for (var j = 0; j < it.bh; j++) for (var i = 0; i < it.bw; i++) a.push([x + i, fy + j]); return a; }
    function occ(ignore) { var m = {}; S.items.forEach(function (p) { if (p.u === ignore) return; foot(BY[p.id], p.x, p.y).forEach(function (t) { m[t[0] + "," + t[1]] = p.u; }); }); return m; }
    function rectHit(ax, ay, aw, ah, bx, by, bw, bh) { return ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah; }
    function byU(u) { for (var i = 0; i < S.items.length; i++) if (S.items[i].u === u) return S.items[i]; return null; }
    function ptile() { return [Math.floor(P.x / T), Math.floor((P.y - 1) / T)]; }
    function check(it, x, y, ignore) {
      if (x < 0 || x + it.tw > COLS) return { ok: false };
      var others = S.items.filter(function (p) { return p.u !== ignore && p.on !== ignore; }), i, o;
      if (it.cat === "wall") {
        if (y < 0 || y + it.th > WR) return { ok: false };
        for (i = 0; i < others.length; i++) { o = BY[others[i].id]; if (o.cat === "wall" && rectHit(x, y, it.tw, it.th, others[i].x, others[i].y, o.tw, o.th)) return { ok: false }; }
        return { ok: true };
      }
      if (it.cat === "rug") {
        if (y < WR || y + it.th > ROWS) return { ok: false };
        for (i = 0; i < others.length; i++) { o = BY[others[i].id]; if (o.cat === "rug" && rectHit(x, y, it.tw, it.th, others[i].x, others[i].y, o.tw, o.th)) return { ok: false }; }
        return { ok: true };
      }
      var m = occ(ignore);
      if (it.small) {
        if (y < 0 || y >= ROWS) return { ok: false };
        var host = m[x + "," + y];
        /* (2026-11-28) 탁자·서랍장 그림의 윗부분(바닥 칸보다 위)을 눌러도 그 위에 올린다 */
        for (var k = 1; k <= 3 && !host; k++) { var h0 = m[x + "," + (y + k)]; if (!h0) continue; var hp = byU(h0); if (hp && BY[hp.id].surface && y >= hp.y) host = h0; break; }
        if (host) { if (!BY[byU(host).id].surface) return { ok: false }; if (others.some(function (p) { return p.on === host && p.x === x && p.y === y; })) return { ok: false }; return { ok: true, on: host }; }
        if (y < WR) return { ok: false };   /* 벽 줄은 탁자 위가 아니면 놓을 수 없다 */
        if (others.some(function (p) { return BY[p.id].small && !p.on && p.x === x && p.y === y; })) return { ok: false };
        return { ok: true };
      }
      if (y < 0 || y + it.th - it.bh < WR || y + it.th > ROWS) return { ok: false };
      var pt = ptile(), f = foot(it, x, y);
      for (i = 0; i < f.length; i++) { if (m[f[i][0] + "," + f[i][1]]) return { ok: false }; if (f[i][0] === pt[0] && f[i][1] === pt[1]) return { ok: false, why: "캐릭터가 서 있는 자리예요. 조금 비켜서 놓아 주세요." }; }
      return { ok: true };
    }
    function anchor(it, tx, ty) {
      var x = tx - Math.floor((it.tw - 1) / 2), y;
      if (it.cat === "wall" || it.cat === "rug") y = ty - Math.floor((it.th - 1) / 2); else if (it.small) y = ty; else y = ty - it.th + 1;
      return [x, y];
    }
    function tileAt(e) { var r = cv.getBoundingClientRect(); return [Math.floor(((e.clientX - r.left) / r.width * CWX - OX) / T), Math.floor(((e.clientY - r.top) / r.height * CHX - OY) / T)]; }
    function pxAt(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * CWX, (e.clientY - r.top) / r.height * CHX]; }
    function drawPos(p) { return [OX + p.x * T, OY + p.y * T - (p.on ? 10 : 0)]; }
    function sortKey(p) { if (p.on) { var h = byU(p.on); return h ? sortKey(h) + .01 : 0; } return (p.y + BY[p.id].th) * T; }
    function order() {
      var wall = [], rug = [], rest = [];
      S.items.forEach(function (p) { var it = BY[p.id]; if (it.cat === "wall") wall.push(p); else if (it.cat === "rug") rug.push(p); else rest.push(p); });
      rug.sort(function (a, c) { return (a.y + BY[a.id].th) - (c.y + BY[c.id].th); });
      rest.sort(function (a, c) { return sortKey(a) - sortKey(c); });
      return { wall: wall, rug: rug, rest: rest };
    }
    /* 누른 자리의 가구 (그림 네모 안, 위에 그려진 것부터) */
    function hitTest(px, py) {
      var o = order(), list = o.wall.concat(o.rug, o.rest);
      for (var i = list.length - 1; i >= 0; i--) { var p = list[i], it = BY[p.id], d = drawPos(p); if (px >= d[0] && py >= d[1] && px < d[0] + it.w && py < d[1] + it.h) return p; }
      return null;
    }

    /* ---------- 그리기 ---------- */
    function drawItem(it, x, y, a) { g.globalAlpha = a == null ? 1 : a; if (it.img) g.drawImage(it.img, x, y); else g.drawImage(FURN, it.x, it.y, it.w, it.h, x, y, it.w, it.h); g.globalAlpha = 1; }
    function glow(x, y, r, c) { var gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    var tick = 0;
    function render() {
      g.fillStyle = "#120c0e"; g.fillRect(0, 0, CWX, CHX);
      function base(SS, ox, oy) {
        g.fillStyle = "#2b1a1d"; g.fillRect(ox - 6, oy - 6, COLS * T + 12, ROWS * T + 12); g.fillStyle = "#4a2e2a"; g.fillRect(ox - 6, oy - 6, COLS * T + 12, 2); g.fillStyle = "#1a0f12"; g.fillRect(ox - 6, oy + ROWS * T + 4, COLS * T + 12, 2);
        for (var y = WR * T; y < ROWS * T; y += 32) for (var x = 0; x < COLS * T; x += 32) { var hh = Math.min(32, ROWS * T - y); g.drawImage(FLOORS, SS.floor * 32, 0, 32, hh, ox + x, oy + y, 32, hh); }
        g.fillStyle = "#2a2026"; g.fillRect(ox, oy, COLS * T, WR * T);
        for (x = 0; x < COLS * T; x += 16) g.drawImage(WALLS, SS.wall * 16, 0, 16, 48, ox + x, oy, 16, 48);
        g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(ox, oy + WR * T, COLS * T, 2); g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(ox, oy + WR * T + 2, COLS * T, 3); g.fillStyle = "#1a1014"; g.fillRect(ox, oy, COLS * T, 2);
      }
      /* 통로: 위 방 바닥 끝 → 사이 벽 → 아래 방 뒷벽(WR 줄)을 GX0~GX1 칸 너비로 뚫고 아래 방 바닥을 이어 깐다 (벽 장식 위에 덮어 그림) */
      function passage() {
        var x0 = OFF + GX0 * T, w = (GX1 - GX0) * T, y0 = OFF + ROWS * T - 2, lowY = OFF + ROWS * T + T, y1 = lowY + WR * T, LS = METOP ? PS : S;
        g.save(); g.beginPath(); g.rect(x0, y0, w, y1 - y0); g.clip();
        for (var y = lowY + WR * T - 64; y < y1; y += 32) for (var x = 0; x < COLS * T; x += 32) g.drawImage(FLOORS, LS.floor * 32, 0, 32, 32, OFF + x, y, 32, 32);
        g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(x0, y0, w, y1 - y0);   /* 통로 안은 조금 어둡게 */
        g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(x0, y1 - 10, w, 10);
        g.restore();
        g.fillStyle = "#1a0f12"; g.fillRect(x0 - 2, y0, 2, y1 - y0); g.fillRect(x0 + w, y0, 2, y1 - y0);   /* 뚫린 벽 단면 */
        g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x0, y0, 3, y1 - y0); g.fillRect(x0 + w - 3, y0, 3, y1 - y0);
      }
      if (PS) { base(PS, PX, PY); base(S, OX, OY); } else base(S, OX, OY);
      var o = order(), lights = [], lift = drag && drag.moved;
      function put(p) { var it = BY[p.id], d = drawPos(p); if (sleep && sleep.u === p.u) { if (!sleep.img) sleep.img = sleepBed(p); g.drawImage(sleep.img, d[0], d[1]); } else drawItem(it, d[0], d[1], p.pv ? .72 : 1); if (p.pv) { g.save(); g.setLineDash([2, 2]); g.strokeStyle = "#a7c86a"; g.lineWidth = 1; g.strokeRect(d[0] + .5, d[1] + .5, it.w - 1, it.h - 1); g.restore(); } if (it.light) lights.push([d[0] + it.w / 2, d[1] + Math.min(it.h * .35, 20), Math.max(26, it.w * .9)]);
        if (sel && sel.u === p.u) { g.strokeStyle = "#d6b36a"; g.lineWidth = 1; g.strokeRect(d[0] + .5, d[1] + .5, it.w - 1, it.h - 1); } }
      function hid(p) { return lift && (drag.p.u === p.u || p.on === drag.p.u); }
      var prest = [];
      if (PS) {   /* 연인 방 가구 (보이기만) */
        var pby = function (u) { for (var i = 0; i < PS.items.length; i++) if (PS.items[i].u === u) return PS.items[i]; return null; };
        var pkey = function (p) { if (p.on) { var h = pby(p.on); return h ? pkey(h) + .01 : 0; } return (p.y + BY[p.id].th) * T + PY - OFF; };
        var pput = function (p) { var it = BY[p.id], dx = PX + p.x * T, dy = PY + p.y * T - (p.on ? 10 : 0); drawItem(it, dx, dy); if (it.light) lights.push([dx + it.w / 2, dy + Math.min(it.h * .35, 20), Math.max(26, it.w * .9)]); };
        PS.items.forEach(function (p) { var c2 = BY[p.id].cat; if (c2 === "wall") pput(p); });
        PS.items.forEach(function (p) { var c2 = BY[p.id].cat; if (c2 === "rug") pput(p); });
        PS.items.forEach(function (p) { var c2 = BY[p.id].cat; if (c2 !== "wall" && c2 !== "rug") prest.push({ k: pkey(p), f: function () { pput(p); } }); });
      }
      o.wall.forEach(function (p) { if (!hid(p)) put(p); });
      o.rug.forEach(function (p) { if (!hid(p)) put(p); });
      if (PS) passage();
      var rest = o.rest.filter(function (p) { return !hid(p); }).map(function (p) { return { k: sortKey(p) + OY - OFF, f: function () { put(p); } }; }).concat(prest);
      if (!sleep) rest.push({ k: P.y + OY - OFF + .5, f: drawPlayer });
      if (R.extra) R.extra().forEach(function (e) { rest.push(e); });
      rest.sort(function (a, c) { return a.k - c.k; }).forEach(function (r) { r.f(); });
      if (night) { g.fillStyle = "rgba(14,8,30,.42)"; if (PS) g.fillRect(OFF - 6, OFF - 6, CWX - OFF * 2 + 12, CHX - OFF * 2 + 12); else g.fillRect(OFF, OFF, COLS * T, ROWS * T);
        g.globalCompositeOperation = "lighter"; var fl = .85 + .15 * Math.sin(tick / 9); lights.forEach(function (l) { glow(l[0], l[1], l[2], "rgba(255,160,70," + (.2 * fl) + ")"); }); g.globalCompositeOperation = "source-over"; }
      if (window.__furnDraw) try { window.__furnDraw(g, S.items, BY, drawPos, visit ? visit.member : "me"); } catch (fe) {}   /* (2026-12-24) 가구 쓰다듬기 */
      if (sleep) { var sp = byU(sleep.u); if (!sp) sleep = null; else { var sd = drawPos(sp), sw = BY[sp.id].w;
        g.fillStyle = "rgba(10,6,28,.28)"; g.fillRect(OFF - 6, OFF - 6, CWX - OFF * 2 + 12, CHX - OFF * 2 + 12);
        g.font = "bold 8px monospace"; g.fillStyle = "#cfd8ff"; for (var zi = 0; zi < 3; zi++) { var ph = ((tick / 70) + zi / 3) % 1; g.globalAlpha = Math.sin(ph * Math.PI); g.fillText("z", sd[0] + sw * .55 + ph * 10 + zi * 2, sd[1] + 8 - ph * 16); } g.globalAlpha = 1; } }
      if (ghost) {
        var it = BY[ghost.id], c = check(it, ghost.x, ghost.y, drag ? drag.p.u : null), gx = OX + ghost.x * T, gy = OY + ghost.y * T - (c.on ? 10 : 0);
        drawItem(it, gx, gy, .78);
        g.fillStyle = c.ok ? "rgba(111,207,138,.35)" : "rgba(226,86,107,.4)";
        if (blocks(it)) foot(it, ghost.x, ghost.y).forEach(function (t) { g.fillRect(OX + t[0] * T, OY + t[1] * T, T, T); }); else g.fillRect(gx, gy + (it.small ? 10 : 0), it.w, it.small ? 6 : it.h);
        if (drag && drag.attached) drag.attached.forEach(function (a) { drawItem(BY[a.id], OX + (ghost.x + a.dx) * T, OY + (ghost.y + a.dy) * T - 10, .78); });
      }
    }
    function drawPlayer() {
      var x = Math.round(OX + P.x - 16), y = Math.round(OY + P.y - 31);
      g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x + 10, y + 30, 12, 2);
      var fc = R.face ? R.face() : null, FF = fc != null && window.LibidoMeet ? window.LibidoMeet.frames(b.player.avatar, fc) : null;
      if (FF && FF.f) g.drawImage(FF.f[P.fi % 4], x, y);
      else if (AV) g.drawImage(AV[P.fi % 4], x, y);
      else if (AVP && AVP.complete && AVP.naturalWidth) { var s = Math.min(32 / AVP.naturalWidth, 32 / AVP.naturalHeight), w = AVP.naturalWidth * s, h = AVP.naturalHeight * s; g.drawImage(AVP, x + (32 - w) / 2, y + 32 - h, w, h); }
      else { g.fillStyle = "#d6b36a"; g.fillRect(x + 12, y + 10, 8, 20); }
    }

    /* ---------- 걷기 ---------- */
    function blocked(nx, ny) {
      if (!PS && (nx < 5 || nx > COLS * T - 5 || ny < WR * T + 4 || ny > ROWS * T - 1)) return true;
      var m = occ(null), pts = [[nx - 4, ny - 3], [nx + 4, ny - 3], [nx - 4, ny], [nx + 4, ny]];
      /* 한 점이 그 방 바닥 안이면 막혔는지(true/false), 바닥 밖이면 null */
      function floorAt(cx, cy, ox, oy, mm) { var lx = cx - ox, ly = cy - oy; if (lx < 1 || lx > COLS * T - 1 || ly < WR * T + 1 || ly > ROWS * T - 1) return null; return !!mm[Math.floor(lx / T) + "," + Math.floor((ly - .01) / T)]; }
      for (var i = 0; i < pts.length; i++) {
        var cx = OX + pts[i][0], cy = OY + pts[i][1], f = floorAt(cx, cy, OX, OY, m);
        if (f === null && PS) f = floorAt(cx, cy, PX, PY, POCC);
        if (f === true) return true; if (f === false) continue;
        if (!PS) return true;
        /* 통로 (위 방 바닥 끝 ~ 아래 방 바닥 시작, GX0~GX1 칸) */
        if (cx < OFF + GX0 * T + 1 || cx > OFF + GX1 * T - 1 || cy < OFF + ROWS * T - 2 || cy > OFF + ROWS * T + T + WR * T + 2) return true;
      }
      return false;
    }
    var last = 0;
    function loop(t) {
      if (!cv.isConnected) return;
      var dt = Math.min(.05, (t - last) / 1000 || 0); last = t; tick++;
      var dx = 0, dy = 0; if (R.busy && R.busy()) keys = {}; if (keys.left) dx -= 1; if (keys.right) dx += 1; if (keys.up) dy -= 1; if (keys.down) dy += 1;
      if ((dx || dy) && sleep) wake();
      if (dx || dy) { var sp = 67.2 * dt, l = Math.hypot(dx, dy); dx = dx / l * sp; dy = dy / l * sp; if (!blocked(P.x + dx, P.y)) P.x += dx; if (!blocked(P.x, P.y + dy)) P.y += dy; P.moving = true; } else P.moving = false;
      P.ft += dt; if (P.ft > (P.moving ? .12 : .23)) { P.ft = 0; P.fi++; }
      render(); requestAnimationFrame(loop);
    }
    host.querySelectorAll(".lr-pad [data-d]").forEach(function (bt) {
      var d = bt.dataset.d;
      bt.addEventListener("pointerdown", function (e) { e.preventDefault(); keys[d] = true; try { bt.setPointerCapture(e.pointerId); } catch (x) {} });
      ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) { bt.addEventListener(ev, function () { keys[d] = false; }); });
    });

    /* ---------- 꾸미기 ---------- */
    function hint(t) { $("[data-hint]").textContent = t; }
    function setMode(m) {
      if (sleep) { sleep = null; } mode = m; cv.style.cursor = ""; var eb = $("[data-edit]"); if (eb) { eb.setAttribute("aria-pressed", String(m === "edit")); eb.textContent = m === "edit" ? "꾸미기 끝내기" : "방 꾸미기"; }
      $("[data-box]").hidden = m !== "edit"; cancel(); cartBtn();
      hint(visit ? (S.items.length ? "WASD나 방향키로 걸어 다니며 구경해요. 휴대폰은 아래 방향 버튼을 눌러요." : "아직 아무것도 놓지 않은 방이에요.") : m === "walk" ? "WASD나 방향키로 걸어요. 휴대폰은 아래 방향 버튼을 눌러요. 침대를 누르면 잠들고, 촛대·축음기를 누르면 불이 켜지거나 음악이 나와요." : "아래에서 가구를 골라 방에 끌어다 놓아요. 놓은 가구는 끌어서 옮기고, 누르면 가방에 넣을 수 있어요. 바꾼 모습은 바로 저장돼요. 다 꾸몄으면 [꾸미기 끝내기]를 눌러요.");
      if (m === "edit") renderGrid();
    }
    if ($("[data-edit]")) $("[data-edit]").onclick = function () { setMode(mode === "edit" ? "walk" : "edit"); };
    if ($("[data-visit]")) $("[data-visit]").onclick = function () { pickVisit(); };
    if ($("[data-close]")) $("[data-close]").onclick = function () { visit.close(); };
    $("[data-night]").onclick = function () { night = !night; this.setAttribute("aria-pressed", String(night)); };
    function cancel() { place = null; ghost = null; drag = null; setSel(null); hideBuy(); markCards(); }
    function setSel(p) { sel = p; R.sel = p; var box = $("[data-sel]"); box.hidden = !p; $("[data-sel-color]").hidden = !(p && typeof p.id === "string" && p.id.indexOf("pt:") !== 0); if (p) $("[data-sel-name]").innerHTML = "<b>" + esc(BY[p.id].name) + "</b> 을(를) 골랐어요"; }
    function removeSel() { if (!sel) return; var u = sel.u, nm = BY[sel.id].name, gone = S.items.filter(function (p) { return p.u === u || p.on === u; }); S.items = S.items.filter(function (p) { return p.u !== u && p.on !== u; }); save(); hint(nm + " 을(를) 가방에 넣었어요."); setSel(null); renderGrid();
      /* (2026-12-30) 5초 동안 [되돌리기] (game/plus.js) */
      if (window.LibidoPlus) window.LibidoPlus.toast(nm + " 을(를) 가방에 넣었어요.", function () { if (!document.body.contains(host)) return; gone.forEach(function (p) { if (!S.items.some(function (x) { return x.u === p.u; })) S.items.push(p); }); save(); renderGrid(); hint(nm + " 을(를) 다시 놓았어요."); }); }
    $("[data-sel-del]").onclick = removeSel;
    $("[data-sel-done]").onclick = function () { setSel(null); };
    $("[data-sel-color]").onclick = function () { if (sel && typeof sel.id === "string") { tab = "bed"; renderGrid(); openBed(sel); } };

    /* ---------- 미리 배치 · 장바구니 ---------- */
    function cartLines() {
      var by = {}, L = [];
      S.items.forEach(function (p) { if (!p.pv) return; var it = BY[p.id]; if (!by[p.id]) { by[p.id] = { kind: "item", id: p.id, it: it, name: it.name, price: it.price, n: 0 }; L.push(by[p.id]); } by[p.id].n++; });
      if (PVW != null) L.push({ kind: "wall", id: PVW, name: "벽지 " + D.walls[PVW] + " " + (PVW + 1), price: D.wallPrice[PVW], n: 1 });
      if (PVF != null) L.push({ kind: "floor", id: PVF, name: "바닥 " + D.floors[PVF] + " " + (PVF + 1), price: D.floorPrice[PVF], n: 1 });
      return L;
    }
    function cartBtn() {
      var pv = $("[data-pv]"), cb = $("[data-cart]"); if (!pv || !cb) return;
      var ed = mode === "edit", L = cartLines(), n = L.reduce(function (a, l) { return a + l.n; }, 0);
      pv.hidden = !ed; pv.setAttribute("aria-pressed", String(PV));
      cb.hidden = !(n || (ed && PV)); cb.textContent = "🛒 결제 (" + n + ")";
    }
    if ($("[data-pv]")) $("[data-pv]").onclick = function () {
      PV = !PV; cartBtn(); renderGrid();
      hint(PV ? "미리 배치 중 — 안 산 가구·벽지·바닥도 놓아 볼 수 있어요 (반투명·초록 점선). 다 꾸민 뒤 [🛒 결제]에서 원하는 것만 사요." : "미리 배치를 껐어요. 놓아 본 것은 [🛒 결제]에서 사거나 빼 주세요.");
    };
    function dropPreview(line) {
      if (line.kind === "wall") { PVW = null; S.wall = REAL.wall; return; }
      if (line.kind === "floor") { PVF = null; S.floor = REAL.floor; return; }
      var gone = S.items.filter(function (p) { return p.pv && p.id === line.id; }).map(function (p) { return p.u; });
      S.items = S.items.filter(function (p) { return gone.indexOf(p.u) < 0 && gone.indexOf(p.on) < 0; });
    }
    /* (2026-11-28) 결제하지 않은 미리 배치는 방을 나가면(방 화면이 사라지거나 숨겨지면) 모두 빼고, 가진 것만 남긴다 */
    function dropAllPreview() {
      var gone = S.items.filter(function (p) { return p.pv; }).map(function (p) { return p.u; });
      if (!gone.length && PVW == null && PVF == null && !PV) return;
      S.items = S.items.filter(function (p) { return gone.indexOf(p.u) < 0 && gone.indexOf(p.on) < 0; });
      PVW = null; PVF = null; S.wall = REAL.wall; S.floor = REAL.floor; PV = false;
      var box = $("[data-cartbox]"); if (box) box.hidden = true;
      cartBtn(); renderGrid();
    }
    var pvWatch = setInterval(function () {
      if (!cv.isConnected) { clearInterval(pvWatch); return; }
      if (!cv.getClientRects().length) dropAllPreview();
    }, 400);
    window.addEventListener("pagehide", dropAllPreview);
    function openCart() {
      var box = $("[data-cartbox]"), L = cartLines();
      if (!L.length) { box.hidden = true; hint("미리 놓아 본 것이 없어요. [🛒 미리 배치]를 켜고 안 산 가구를 놓아 보세요."); return; }
      box.innerHTML = "<h4>🛒 미리 배치한 것 사기</h4><ul></ul><div class='tot'><span>가진 골드 <b data-cg></b> G</span><span>합계 <b data-ct></b> G</span></div>" +
        "<div class='lr-bar'><button type='button' data-call>모두 선택</button><button type='button' class='go' data-cbuy>선택한 것 사기</button><button type='button' data-cx>닫기</button></div>";
      var ul = box.querySelector("ul");
      L.forEach(function (l, i) {
        var li = document.createElement("li"), lb = document.createElement("label"), ck = document.createElement("input"); ck.type = "checkbox"; ck.checked = true; ck.dataset.i = i;
        var c = document.createElement("canvas"); c.width = 56; c.height = 56;
        if (l.it) thumb(l.it, c); else { var x2 = c.getContext("2d"); x2.imageSmoothingEnabled = false; if (l.kind === "wall") x2.drawImage(WALLS, l.id * 16, 0, 16, 48, 20, 4, 16, 48); else x2.drawImage(FLOORS, l.id * 32, 0, 32, 32, 12, 12, 32, 32); }
        var nm = document.createElement("span"); nm.textContent = l.name + (l.n > 1 ? " × " + l.n : "");
        var pr = document.createElement("span"); pr.className = "pr"; pr.textContent = (l.price * l.n).toLocaleString("ko-KR") + " G";
        lb.append(ck, c, nm, pr); li.appendChild(lb); ul.appendChild(li);
      });
      function sum() {
        var t = 0; box.querySelectorAll("input[type=checkbox]").forEach(function (ck) { if (ck.checked) { var l = L[+ck.dataset.i]; t += l.price * l.n; } });
        box.querySelector("[data-cg]").textContent = gold.toLocaleString("ko-KR"); var ct = box.querySelector("[data-ct]"); ct.textContent = t.toLocaleString("ko-KR"); ct.className = t > gold ? "no" : "";
        box.querySelector("[data-cbuy]").disabled = t > gold; return t;
      }
      box.addEventListener("change", sum); sum();
      box.querySelector("[data-call]").onclick = function () { var all = [].every.call(box.querySelectorAll("input[type=checkbox]"), function (c) { return c.checked; }); box.querySelectorAll("input[type=checkbox]").forEach(function (c) { c.checked = !all; }); sum(); };
      box.querySelector("[data-cx]").onclick = function () { box.hidden = true; };
      box.querySelector("[data-cbuy]").onclick = async function () {
        var btn = this, picks = [], skips = [];
        box.querySelectorAll("input[type=checkbox]").forEach(function (ck) { (ck.checked ? picks : skips).push(L[+ck.dataset.i]); });
        var t = picks.reduce(function (a, l) { return a + l.price * l.n; }, 0);
        if (!picks.length && !confirm("아무것도 고르지 않았어요. 미리 놓아 본 것을 모두 방에서 뺄까요?")) return;
        if (picks.length && !confirm(picks.length + "가지를 " + t.toLocaleString("ko-KR") + " G에 살까요?" + (skips.length ? "\n체크 해제한 " + skips.length + "가지는 방에서 빠져요." : ""))) return;
        btn.disabled = true; var bought = 0, fail = null;
        for (var a = 0; a < picks.length && !fail; a++) {
          var l = picks[a];
          for (var k = 0; k < l.n; k++) {
            try {
              var r = await b.naru.mutate("room:buy", { token: b.token, kind: l.kind, id: l.id });
              OWN = r.owned || OWN; OWN.i = OWN.i || {}; OWN.w = OWN.w || []; OWN.f = OWN.f || []; setGold(Number(r.gold)); bought++;
              if (l.kind === "wall") { PVW = null; REAL.wall = l.id; } else if (l.kind === "floor") { PVF = null; REAL.floor = l.id; }
              else { var one = S.items.filter(function (p) { return p.pv && p.id === l.id; })[0]; if (one) delete one.pv; }
            } catch (e) { fail = (e && e.message) || "사지 못했어요."; break; }
          }
        }
        if (!fail) skips.forEach(dropPreview);
        save(); renderGrid(); box.hidden = true;
        hint(fail ? "⚠ " + bought + "개를 산 뒤 멈췄어요: " + fail + " (남은 것은 장바구니에 그대로 있어요)" : (bought ? bought + "개를 샀어요 ✔" : "") + (skips.length ? (bought ? " · " : "") + "체크 해제한 것은 방에서 뺐어요." : ""));
      };
      box.hidden = false;
    }
    if ($("[data-cart]")) $("[data-cart]").onclick = openCart;

    /* 사기 */
    function hideBuy() { pendingBuy = null; $("[data-buy]").hidden = true; }
    function askBuy(kind, id, name, price, then) {
      pendingBuy = { kind: kind, id: id, then: then };
      $("[data-buy-txt]").innerHTML = "<b>" + esc(name) + "</b> 을(를) <b>" + price.toLocaleString("ko-KR") + " G</b>에 살까요? (가진 골드 " + gold.toLocaleString("ko-KR") + " G)";
      $("[data-buy]").hidden = false; $("[data-buy-ok]").disabled = false;
    }
    $("[data-buy-no]").onclick = hideBuy;
    $("[data-buy-ok]").onclick = function () {
      var pb = pendingBuy; if (!pb) return; this.disabled = true;
      b.naru.mutate("room:buy", { token: b.token, kind: pb.kind, id: pb.id }).then(function (r) {
        OWN = r.owned || OWN; OWN.i = OWN.i || {}; OWN.w = OWN.w || []; OWN.f = OWN.f || []; setGold(Number(r.gold)); hideBuy(); renderGrid(); if (pb.then) pb.then();
      }, function (e) { $("[data-buy-ok]").disabled = false; hint("⚠ " + (e && e.message || "사지 못했어요.")); });
    };
    function owned(id) { if (typeof id === "string" && id.indexOf("cp:") === 0) return CPON ? 1 : 0; if (typeof id === "string" && id.indexOf("pt:") === 0) return PTOWN[id.slice(3)] ? 1 : 0; if (typeof id === "string" && id.indexOf("lg:") === 0) return LGHAVE[id.slice(3)] || 0; return Number(OWN.i[id]) || 0; }
    function placed(id) { return S.items.filter(function (p) { return p.id === id && !p.pv; }).length; }
    function canPlace(it) { return it.basic || placed(it.id) < owned(it.id); }

    cv.addEventListener("pointermove", function (e) {
      if (mode !== "edit") { var hp = pxAt(e), hh = hitTest(hp[0], hp[1]); cv.style.cursor = hh && (BY[hh.id].pt || BY[hh.id].lg || (window.__furnCan && window.__furnCan(BY[hh.id]))) ? "pointer" : ""; return; }
      if (visit) return; var t = tileAt(e);
      if (place != null) { var a = anchor(BY[place], t[0], t[1]); ghost = { id: place, x: a[0], y: a[1] }; }
      else if (drag) { var nx = t[0] - drag.ox, ny = t[1] - drag.oy; if (!drag.moved && nx === drag.p.x && ny === drag.p.y) return; ghost = { id: drag.p.id, x: nx, y: ny }; drag.moved = true; }
    });
    cv.addEventListener("pointerleave", function () { if (place != null && !drag) ghost = null; });
    cv.addEventListener("pointerdown", function (e) {
      if (mode !== "edit") {
        if (sleep) { wake(); return; }
        var sp0 = pxAt(e), sh = hitTest(sp0[0], sp0[1]);
        if (sh && BY[sh.id].pt && window.LibidoPortrait) { window.LibidoPortrait.zoom(BY[sh.id].pt); return; }
        if (sh && BY[sh.id].lg) { lgTouch(BY[sh.id]); return; }   /* (2026-12-29) 전설 가구 */   /* (2026-12-28) 초상화 크게 보기 */
        if (sh && window.__furnTouch && window.__furnTouch(sh, BY[sh.id], drawPos(sh), visit ? visit.member : "me")) return;   /* (2026-12-24) 가구 쓰다듬기 — fun.js */
        if (sh && BY[sh.id].cat === "bed" && !sh.on) { sleep = { u: sh.u }; keys = {}; hint("쿨쿨… 잠들었어요. 방향키를 누르거나 방을 누르면 일어나요."); }
        return;
      }
      if (visit) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      var t = tileAt(e);
      if (place != null) { var a = anchor(BY[place], t[0], t[1]); ghost = { id: place, x: a[0], y: a[1] }; return; }
      var px = pxAt(e), hit = hitTest(px[0], px[1]);
      if (!hit) { setSel(null); return; }
      var att = S.items.filter(function (p) { return p.on === hit.u; }).map(function (p) { return { id: p.id, u: p.u, dx: p.x - hit.x, dy: p.y - hit.y }; });
      drag = { p: hit, ox: t[0] - hit.x, oy: t[1] - hit.y, attached: att, moved: false }; ghost = null; setSel(hit);
    });
    cv.addEventListener("pointerup", function () {
      if (mode !== "edit") return;
      if (ghost) { var c = check(BY[ghost.id], ghost.x, ghost.y, drag ? drag.p.u : null); ghost.ok = c.ok; ghost.on = c.on; ghost.why = c.why; }
      if (place != null && ghost) {
        if (ghost.ok) { var it = BY[place], pv0 = !canPlace(it); if (pv0 && !PV) { hint("이 가구를 더 가지고 있지 않아요. 상점에서 하나 더 사 주세요. ([🛒 미리 배치]를 켜면 먼저 놓아 볼 수 있어요)"); cancel(); return; }
          var p = { u: S.next++, id: place, x: ghost.x, y: ghost.y }; if (pv0) p.pv = 1; if (ghost.on) p.on = ghost.on; S.items.push(p); save(); hint(it.name + " 을(를) 놓았어요."); place = null; ghost = null; markCards(); renderGrid(); }
        else hint(ghost.why || "여기에는 놓을 수 없어요. 초록색이 되는 자리를 찾아 주세요.");
        return;
      }
      if (drag) {
        if (drag.moved && ghost) {
          if (ghost.ok) { var dxm = ghost.x - drag.p.x, dym = ghost.y - drag.p.y; drag.p.x = ghost.x; drag.p.y = ghost.y; if (ghost.on) drag.p.on = ghost.on; else delete drag.p.on;
            var u = drag.p.u; S.items.forEach(function (q) { if (q.on === u) { q.x += dxm; q.y += dym; } }); save(); hint("옮겼어요."); }
          else hint(ghost.why || "그 자리에는 놓을 수 없어서 원래 자리로 돌려놓았어요.");
        }
        drag = null; ghost = null;
      }
    });
    cv.addEventListener("pointercancel", function () { drag = null; ghost = null; });
    cv.addEventListener("contextmenu", function (e) { if (mode === "edit") { e.preventDefault(); cancel(); } });

    /* ---------- 가구 상자 ---------- */
    var TABS = [["bed", "침대"], ["seat", "의자·소파"], ["table", "탁자·수납"], ["light", "조명"], ["decor", "장식"], ["wall", "벽 장식"], ["pt", "🖼 초상화"], ["lg", "✨ 전설"], ["rug", "깔개"], ["wallpaper", "벽지"], ["floor", "바닥"]];
    if (CPON) TABS.splice(8, 0, ["cp", "💞 연인"]);
    var tabsEl = $("[data-tabs]");
    TABS.forEach(function (t) { var x = document.createElement("button"); x.type = "button"; x.textContent = t[1]; x.dataset.t = t[0]; x.onclick = function () { tab = t[0]; renderGrid(); }; tabsEl.appendChild(x); });
    var setsSeen = {}; ITEMS.forEach(function (it) { if (!setsSeen[it.set]) { setsSeen[it.set] = 1; var op = document.createElement("option"); op.value = it.set; op.textContent = it.set; $("[data-fset]").appendChild(op); } });
    $("[data-fown]").onchange = renderGrid; $("[data-fset]").onchange = renderGrid;
    function thumb(it, c) { var x = c.getContext("2d"); x.imageSmoothingEnabled = false; var s = Math.min(56 / it.w, 56 / it.h); s = s >= 1 ? Math.floor(s) : s; var w = it.w * s, h = it.h * s; x.clearRect(0, 0, 56, 56);
      if (it.img) x.drawImage(it.img, 0, 0, it.w, it.h, Math.round((56 - w) / 2), Math.round((56 - h) / 2), w, h); else x.drawImage(FURN, it.x, it.y, it.w, it.h, Math.round((56 - w) / 2), Math.round((56 - h) / 2), w, h); }
    function markCards() { host.querySelectorAll(".lr-grid [data-id]").forEach(function (x) { x.setAttribute("aria-pressed", String(+x.dataset.id === place)); }); }
    function startPlace(it) {
      if (mode !== "edit") setMode("edit");
      setSel(null); drag = null; hideBuy(); place = it.id; ghost = null; markCards();
      hint(it.name + " 을(를) 골랐어요. 방에서 놓을 자리를 누르거나 끌어요. 초록색이면 놓을 수 있어요." + (it.small ? " 작은 소품은 탁자 위에도 올릴 수 있어요." : "") + " (Esc·오른쪽 클릭: 그만두기)");
    }
    function renderGrid() {
      if (!$("[data-box]") || $("[data-box]").hidden) return;
      host.querySelectorAll("[data-tabs] button").forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.t === tab)); });
      var grid = $("[data-grid]"); grid.innerHTML = ""; var wf = tab === "wallpaper" || tab === "floor";
      $("[data-fl]").hidden = wf; if (tab !== "bed") $("[data-bed]").hidden = true;
      if (tab === "pt") { ptGrid(grid); return; }
      if (tab === "lg") { lgGrid(grid); return; }
      if (tab === "cp") { cpGrid(grid); return; }
      if (wf) {
        var isW = tab === "wallpaper", n = isW ? D.walls.length : D.floors.length;
        for (var i = 0; i < n; i++) (function (i) {
          var x = document.createElement("button"); x.type = "button"; x.className = "lr-card"; var c = document.createElement("canvas"); c.width = 48; c.height = 36; var cg = c.getContext("2d"); cg.imageSmoothingEnabled = false;
          if (isW) { for (var k = 0; k < 3; k++) cg.drawImage(WALLS, i * 16, 0, 16, 48, k * 16, 0, 16, 48); } else { cg.drawImage(FLOORS, i * 32, 0, 32, 32, 0, 0, 32, 32); cg.drawImage(FLOORS, i * 32, 0, 16, 32, 32, 0, 16, 32); cg.drawImage(FLOORS, i * 32, 0, 32, 4, 0, 32, 32, 4); cg.drawImage(FLOORS, i * 32, 0, 16, 4, 32, 32, 16, 4); }
          c.style.width = "64px"; c.style.height = "48px";
          var nm0 = isW ? D.walls[i] : D.floors[i], base = (isW ? D.wall0 : D.floor0) === i, have = base || (isW ? OWN.w : OWN.f).indexOf(i) >= 0, price = (isW ? D.wallPrice : D.floorPrice)[i];
          var s = document.createElement("span"); s.className = "nm"; s.textContent = nm0 + " " + (i + 1);
          var pr = document.createElement("span"); if (base) { pr.className = "own"; pr.textContent = "기본"; } else if (have) { pr.className = "own"; pr.textContent = "가짐"; } else { pr.className = "pr"; pr.textContent = price + " G"; }
          x.append(c, s, pr); x.setAttribute("aria-pressed", String((isW ? S.wall : S.floor) === i));
          x.onclick = function () {
            function apply() { if (isW) S.wall = i; else S.floor = i; save(); renderGrid(); hint((isW ? "벽지" : "바닥") + "를 바꿨어요."); }
            if (have || base || (isW ? OWN.w : OWN.f).indexOf(i) >= 0) { if (isW) { PVW = null; REAL.wall = i; } else { PVF = null; REAL.floor = i; } apply(); }
            else if (PV) { if (isW) { PVW = i; S.wall = i; } else { PVF = i; S.floor = i; } save(); renderGrid(); hint((isW ? "벽지" : "바닥") + "를 미리 깔아 봤어요. [🛒 결제]에서 살 수 있어요."); }
            else askBuy(isW ? "wall" : "floor", i, (isW ? "벽지 " : "바닥 ") + nm0 + " " + (i + 1), price, apply);
          };
          grid.appendChild(x);
        })(i);
        $("[data-count]").textContent = ""; return;
      }
      var onlyOwn = $("[data-fown]").checked, set = $("[data-fset]").value;
      var list = ITEMS.filter(function (it) { return it.cat === tab && (!set || it.set === set) && (!onlyOwn || it.basic || owned(it.id) > 0); });
      if (tab === "bed" && !set) {
        var bb = document.createElement("button"); bb.type = "button"; bb.className = "lr-card"; var bc = document.createElement("canvas"); bc.width = 56; bc.height = 56; thumb(ensureBed(bedKey(BOPT)), bc);
        var bn = document.createElement("span"); bn.className = "nm"; bn.textContent = "기본 침대 (색 고르기)"; var bp = document.createElement("span"); bp.className = "own"; bp.textContent = "기본";
        bb.append(bc, bn, bp); bb.onclick = function () { if (mode !== "edit") setMode("edit"); cancel(); openBed(null); }; grid.appendChild(bb);
      }
      $("[data-count]").textContent = list.length + "개";
      list.forEach(function (it) {
        var x = document.createElement("button"); x.type = "button"; x.className = "lr-card"; x.dataset.id = it.id;
        var c = document.createElement("canvas"); c.width = 56; c.height = 56; thumb(it, c);
        var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = it.name;
        var pr = document.createElement("span"), have = owned(it.id), use = placed(it.id);
        if (it.basic) { pr.className = "own"; pr.textContent = "기본"; } else if (have) { pr.className = "own"; pr.textContent = "가짐 " + have + (use ? " · 놓음 " + use : ""); } else { pr.className = "pr"; pr.textContent = it.price.toLocaleString("ko-KR") + " G"; }
        x.append(c, nm, pr); x.title = it.set + " 세트 · " + it.tw + "×" + it.th + "칸" + (it.basic ? "" : " · " + it.price + " G");
        x.onclick = function () {
          if (place === it.id) { cancel(); hint("고르기를 그만뒀어요."); return; }
          if (canPlace(it) || PV) startPlace(it);
          else askBuy("item", it.id, it.name, it.price, function () { startPlace(it); });
        };
        grid.appendChild(x);
      });
      markCards();
    }

    /* (2026-12-30) 💞 연인 칸 — 이어진 방에서만 놓는 가구 (공짜 · 한 방에 하나) */
    function cpGrid(grid) {
      $("[data-fl]").hidden = true; $("[data-count]").textContent = "";
      var top = document.createElement("div"); top.className = "lr-pthd";
      var st = window.LibidoPlus && window.LibidoPlus.state(), c0 = st && st.couple;
      var tx = document.createElement("span"); tx.textContent = "두 방이 이어져 있을 때만 놓는 가구예요. 방 잇기를 끊으면 방에서 치워져요." + (c0 ? " · 💞 함께한 시간 " + window.LibidoPlus.hm(c0.together) : "");
      top.append(tx); grid.appendChild(top);
      ["cp:sofa"].forEach(function (id) {
        var it = BY[id]; if (!it) return; var use = placed(id);
        var x = document.createElement("button"); x.type = "button"; x.className = "lr-card"; x.dataset.id = id; x.setAttribute("aria-pressed", String(place === id));
        var c = document.createElement("canvas"); c.width = 56; c.height = 56; thumb(it, c);
        var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = it.name;
        var pr = document.createElement("span"); pr.className = "own"; pr.textContent = use ? "놓음" : "공짜 · 하나";
        x.append(c, nm, pr); x.title = it.name + " · 이어진 방 전용";
        x.onclick = function () {
          if (place === id) { cancel(); hint("고르기를 그만뛰어요."); renderGrid(); return; }
          if (!canPlace(it)) { hint("이미 방에 놓았어요. 한 방에 하나예요."); return; }
          startPlace(it); renderGrid();
        };
        grid.appendChild(x);
      });
    }
    /* (2026-12-29) ✨ 전설 칸 — 가방에 가진 전설 가구 (제작 책 [9. 전설] · 선물받은 장미) */
    function lgGrid(grid) {
      $("[data-fl]").hidden = true; $("[data-count]").textContent = "";
      var ks = Object.keys(LGN).filter(function (k) { return LGHAVE[k] > 0; });
      var top = document.createElement("div"); top.className = "lr-pthd";
      var tx = document.createElement("span"); tx.textContent = ks.length ? "전설 가구 — 고른 뒤 바닥이나 탁자 위를 누르면 놓여요. 꾸미기가 아닐 때 누르면 써요." : "아직 전설 가구가 없어요. 제작 책 [9. 전설]에서 「피눈물의 성배」·「달을 삼킨 오르골」을 만들거나, 누군가에게 「시들지 않는 장미」를 받으면 생겨요.";
      top.append(tx); grid.appendChild(top);
      ks.forEach(function (k) {
        var it = BY["lg:" + k], have = LGHAVE[k], use = placed(it.id);
        var x = document.createElement("button"); x.type = "button"; x.className = "lr-card"; x.dataset.id = it.id; x.setAttribute("aria-pressed", String(place === it.id));
        var c = document.createElement("canvas"); c.width = 56; c.height = 56; thumb(it, c);
        var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = it.name;
        var pr = document.createElement("span"); pr.className = "own"; pr.textContent = "가짐 " + have + (use ? " · 놓음 " + use : "");
        x.append(c, nm, pr); x.title = it.name + " · 작은 소품 (탁자 위에도 올려요)";
        x.onclick = function () {
          if (place === it.id) { cancel(); hint("고르기를 그만뒀어요."); renderGrid(); return; }
          if (!canPlace(it)) { hint("가진 만큼 모두 놓았어요."); return; }
          startPlace(it); renderGrid();
        };
        grid.appendChild(x);
      });
    }
    /* (2026-12-28) 🖼 초상화 칸 — 가진 초상화 (새것부터) · 고르면 벽에 걸기 · 버리기 · 혼자 그리기 */
    function ptGrid(grid) {
      $("[data-fl]").hidden = true; $("[data-count]").textContent = "";
      var L = window.LibidoPortrait, ks = Object.keys(PTOWN).filter(function (k) { return PTS[k]; }).sort(function (a, c) { return (Number(PTS[c].ts) || 0) - (Number(PTS[a].ts) || 0); });
      var top = document.createElement("div"); top.className = "lr-pthd";
      var tx = document.createElement("span"); tx.textContent = ks.length ? "초상화 " + ks.length + "장 · 고른 뒤 위쪽 벽(3줄)을 누르면 걸려요" : "아직 초상화가 없어요. 성당 밖 만나는 곳(광장·주점가·카타콤 등)에서 다른 사람을 눌러 [🖼 초상화]를 청하거나, 혼자 그려 보세요.";
      var sb = document.createElement("button"); sb.type = "button"; sb.textContent = "🎨 혼자 그리기"; sb.onclick = function () { if (L) L.solo(); else hint("잠시 뒤 다시 눌러 주세요."); };
      top.append(tx, sb); grid.appendChild(top);
      ks.forEach(function (k) {
        var it = BY["pt:" + k] || ptItem(PTS[k]), on = placed(it.id) > 0;
        var w = document.createElement("div"); w.className = "lr-ptw";
        var x = document.createElement("button"); x.type = "button"; x.className = "lr-card"; x.setAttribute("aria-pressed", String(place === it.id));
        var c = document.createElement("canvas"); c.width = 56; c.height = 56; thumb(it, c);
        var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = L ? L.names(it.pt) : "초상화";
        var pr = document.createElement("span"); pr.className = "own"; pr.textContent = on ? "걸림" : "가짐";
        x.append(c, nm, pr); x.title = it.name + " · 3×2칸" + (L ? " · " + L.desc(it.pt) : "");
        x.onclick = function () {
          if (place === it.id) { cancel(); hint("고르기를 그만뒀어요."); renderGrid(); return; }
          if (on) { hint("벌써 벽에 걸려 있어요. 방에서 끌어서 옮기거나, 눌러서 [가방에 넣기]로 내릴 수 있어요."); return; }
          startPlace(it); hint("초상화를 골랐어요. 위쪽 벽(3줄)에서 걸 자리를 누르세요. 초록색이면 걸 수 있어요. (Esc·오른쪽 클릭: 그만두기)"); renderGrid();
        };
        var d = document.createElement("button"); d.type = "button"; d.className = "lr-ptdel"; d.textContent = "버리기";
        d.onclick = function () {
          if (!L || !confirm("이 초상화를 버릴까요? 다시 되찾을 수 없어요. (함께 그린 사람의 초상화는 그대로예요)")) return;
          L.drop(k).then(function () {
            delete PTOWN[k]; OWN.pt = (OWN.pt || []).filter(function (q) { return q.k !== k; });
            S.items = S.items.filter(function (p) { return p.id !== it.id; }); if (sel && sel.id === it.id) setSel(null); if (place === it.id) cancel();
            hint("초상화를 버렸어요."); renderGrid();
          }, function (e) { hint("⚠ " + (e && e.message || e)); });
        };
        w.append(x, d); grid.appendChild(w);
      });
    }
    if (!visit) window.addEventListener("libido:pt", function (e) {
      var q = e.detail; if (!q || !q.k || !cv.isConnected) return;
      if (!PTOWN[q.k]) OWN.pt = (OWN.pt || []).concat([q]);
      PTS[q.k] = q; PTOWN[q.k] = 1; ptItem(q); renderGrid();
      if (tab !== "pt") hint("🖼 새 초상화가 생겼어요. [방 꾸미기] › 🖼 초상화에서 벽에 걸 수 있어요.");
    });

    /* 침대 색 고르기 */
    function bedPrev() { var c = $(".lr-bprev"), x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.clearRect(0, 0, 48, 64); var bd = composeBed(BOPT); x.drawImage(bd, Math.round((48 - bd.width) / 2), 0); }
    function partThumb(cat, q) { var c = document.createElement("canvas"); c.width = 40; c.height = 30; var x = c.getContext("2d"); x.imageSmoothingEnabled = false; var rr = cat === "pillow" ? q.s : q.d;
      var sc = Math.min(40 / rr[2], 30 / rr[3]); sc = sc >= 1 ? Math.floor(sc) : sc; var w = rr[2] * sc, h = rr[3] * sc; x.drawImage(BP, rr[0], rr[1], rr[2], rr[3], Math.round((40 - w) / 2), Math.round((30 - h) / 2), w, h); return c; }
    var BROWS = [["frame", "침대 틀", "frame"], ["sheet", "시트", "sheet"], ["blanket", "이불", "blanket"], ["pillow", "베개 (왼쪽)", "pl"], ["pillow", "베개 (오른쪽)", "pr"]];
    function bedRows() {
      var box = $("[data-brows]"); box.innerHTML = "";
      BROWS.forEach(function (row) {
        if (row[2] === "pr" && BOPT.size !== "d") return;
        var wrap = document.createElement("div"); wrap.className = "lr-prow"; var lb = document.createElement("span"); lb.className = "lb"; lb.textContent = (row[2] === "pl" && BOPT.size !== "d") ? "베개" : row[1];
        var opts = document.createElement("div"); opts.className = "opts";
        BED[row[0]].forEach(function (q) { var x = document.createElement("button"); x.type = "button"; x.append(partThumb(row[0], q)); var t = document.createElement("span"); t.textContent = q.ko; x.append(t);
          x.setAttribute("aria-pressed", String(BOPT[row[2]] === q.n)); x.setAttribute("aria-label", row[1] + " " + q.ko);
          x.onclick = function () { BOPT[row[2]] = q.n; if (row[2] === "pl" && BOPT.size !== "d") BOPT.pr = q.n; bedPrev(); opts.querySelectorAll("button").forEach(function (o) { o.setAttribute("aria-pressed", String(o === x)); }); };
          opts.append(x); });
        wrap.append(lb, opts); box.append(wrap);
      });
      host.querySelectorAll("[data-bs]").forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.bs === BOPT.size)); });
    }
    function openBed(edit) {
      bedEdit = edit || null; if (edit) BOPT = bedOpt(edit.id);
      $("[data-bed]").hidden = false; $("[data-btitle]").textContent = edit ? "놓인 침대 색 바꾸기" : "기본 침대 색 고르기";
      $("[data-bgo]").textContent = edit ? "바꾼 색 적용" : "이 침대 놓기"; $("[data-bmsg]").textContent = ""; bedPrev(); bedRows();
    }
    host.querySelectorAll("[data-bs]").forEach(function (x) { x.onclick = function () { BOPT.size = x.dataset.bs; bedPrev(); bedRows(); }; });
    $("[data-bclose]").onclick = function () { $("[data-bed]").hidden = true; bedEdit = null; };
    $("[data-brand]").onclick = function () { function pk(c) { return BED[c][Math.floor(Math.random() * BED[c].length)].n; } BOPT.frame = pk("frame"); BOPT.sheet = pk("sheet"); BOPT.blanket = pk("blanket"); BOPT.pl = pk("pillow"); BOPT.pr = Math.random() < .6 ? BOPT.pl : pk("pillow"); bedPrev(); bedRows(); };
    $("[data-bgo]").onclick = function () {
      var id = bedKey(BOPT), it = ensureBed(id), msg = $("[data-bmsg]");
      if (bedEdit) { var c = check(it, bedEdit.x, bedEdit.y, bedEdit.u); if (!c.ok) { msg.textContent = "크기가 바뀌어 그 자리에 들어가지 않아요. 침대를 조금 옮긴 뒤 다시 해 보세요."; return; }
        bedEdit.id = id; save(); setSel(bedEdit); msg.textContent = "색을 바꿨어요."; return; }
      startPlace(it); msg.textContent = "방에서 놓을 자리를 골라 주세요.";
    };

    /* ---------- (2026-12-30) 연인 마이룸 잇기: 신청·수락·좌우 바꾸기 ---------- */
    (function couple() {
      var bt = $("[data-couple]"), box = $("[data-cpl]"); if (!bt || !box || visit || !CP || !CP.lover) return;
      var me = b.player.member, lv = CP.lover, ln = esc(lv.nick || "연인"), mn = esc(b.player.nick || "나");
      function pic(leftMe) { var A = "<span style='display:inline-block;padding:6px 10px;border:1px solid #d6b36a;background:#2a1830'>", Z = "</span>";
        return "<div style='display:flex;flex-direction:column;align-items:center;gap:0;margin:6px 0;font-size:13px'>" + A + (leftMe ? "🏠 " + mn + " (나)" : "💞 " + ln) + Z + "<span style='padding:0 4px;color:#a8979f;line-height:1.2'>♥</span>" + A + (leftMe ? "💞 " + ln : "🏠 " + mn + " (나)") + Z + "</div>"; }
      function close() { box.hidden = true; box.innerHTML = ""; }
      function reopen(msg) {
        close();
        /* [← 성당으로]·[← 홀로] 처럼 밖에서 붙인 단추는 다시 그린 뒤에도 남긴다 */
        var keep = [].slice.call(host.querySelectorAll(".lr-bar > button")).filter(function (x) { return /^←/.test(x.textContent.trim()); });
        openRoom(host, place, visit);
        var n = 0, iv = setInterval(function () { var bar = host.querySelector(".lr-bar"); n++;
          if (bar) { keep.slice().reverse().forEach(function (x) { if (!bar.contains(x)) bar.insertBefore(x, bar.firstChild); }); var h = host.querySelector("[data-hint]"); if (msg && h) h.textContent = msg; clearInterval(iv); }
          if (n > 100) clearInterval(iv); }, 100);
      }
      function go(name, args, msg) { args.token = b.token; b.naru.mutate("couple:" + name, args).then(function () { reopen(msg); }, function (e) { hint("⚠ " + (e && e.message || e)); close(); }); }
      function show(html, btns) {
        box.innerHTML = "<div style='display:grid;gap:8px;justify-items:center'><b>💞 연인 마이룸 잇기</b><div style='color:#efe3d6;line-height:1.5'>" + html + "</div><div class='lr-bar' style='justify-content:center'></div></div>";
        var bar = box.querySelector(".lr-bar"); btns.forEach(function (x) { var e2 = document.createElement("button"); e2.type = "button"; e2.textContent = x[0]; if (x[2]) e2.className = "go"; e2.onclick = x[1]; bar.appendChild(e2); });
        box.hidden = false;
      }
      var st = CP.status, inAsk = st === "ask" && String(CP.asker) !== String(me), outAsk = st === "ask" && !inAsk;
      var inSwap = st === "on" && CP.swapBy && String(CP.swapBy) !== String(me), outSwap = st === "on" && CP.swapBy && !inSwap;
      bt.hidden = false;
      bt.textContent = st === "on" ? (inSwap ? "💞 바꾸기 신청 왔어요" : "🔁 위아래 바꾸기") : inAsk ? "💞 잇기 신청 왔어요!" : outAsk ? "💞 신청 보냄" : "💞 방 잇기";
      function askDlg() { var leftMe = true;
        function draw() { show(ln + "님과 마이룸을 위아래로 이어 붙여요. 두 방 사이 벽에 통로가 뚫려 서로 지나다닐 수 있어요.<br>내 방을 어느 쪽에 둘까요?" + pic(leftMe), [
          [leftMe ? "● ▲ 내 방 위" : "▲ 내 방 위", function () { leftMe = true; draw(); }], [!leftMe ? "● ▼ 내 방 아래" : "▼ 내 방 아래", function () { leftMe = false; draw(); }],
          [ln + "님에게 신청 보내기", function () { go("ask", { left: leftMe ? "me" : "them" }, "💞 신청을 보냈어요. " + lv.nick + "님이 수락하면 방이 이어져요."); }, 1], ["그만두기", close]]); }
        draw(); }
      function inDlg() { var leftMe = String(CP.left) === String(me);
        show(ln + "님이 마이룸을 이어 붙이자고 해요." + pic(leftMe), [
          ["이대로 수락", function () { go("reply", { accept: true }, "💞 방이 이어졌어요! 통로로 " + lv.nick + "님 방에 가 볼 수 있어요."); }, 1],
          ["🔁 위아래 바꿔서 수락", function () { go("reply", { accept: true, swap: true }, "💞 방이 이어졌어요! 통로로 " + lv.nick + "님 방에 가 볼 수 있어요."); }],
          ["나중에", function () { go("reply", { accept: false }, "신청을 다음으로 미뤘어요."); }], ["닫기", close]]); }
      function swapDlg() { var leftMe = String(CP.left) === String(me);
        if (inSwap) return show(ln + "님이 위·아래를 바꾸자고 해요. 바꾸면 이렇게 돼요." + pic(!leftMe), [
          ["바꾸기", function () { go("swapReply", { accept: true }, "🔁 방의 위·아래를 바꿨어요."); }, 1], ["그대로 두기", function () { go("swapReply", { accept: false }, "지금 그대로 두었어요."); }], ["닫기", close]]);
        if (outSwap) return show(ln + "님의 답을 기다리고 있어요.", [["바꾸기 신청 거두기", function () { go("swapReply", {}, "바꾸기 신청을 거뒀어요."); }], ["닫기", close]]);
        var st0 = window.LibidoPlus && window.LibidoPlus.state(), tg = st0 && st0.couple ? "<br><small style='color:#c9a8b4'>💞 함께한 시간 " + window.LibidoPlus.hm(st0.couple.together) + " · 둘 다 이어진 방 안에 있을 때만 쌓여요</small>" : "";
        show("지금은 이렇게 이어져 있어요." + pic(leftMe) + "위·아래를 바꾸자고 " + ln + "님에게 물어볼까요?" + tg, [["🔁 바꾸자고 하기", function () { go("swapAsk", {}, "🔁 " + lv.nick + "님에게 바꾸자고 했어요."); }, 1],
          ["✂ 방 잇기 끊기", function () { show("방 잇기를 끊을까요? 두 방이 다시 따로 보여요. 연인 사이는 그대로고, 각자 방의 가구도 그대로예요.<br>💞 2인 소파는 방에서 치워져요 (다시 잇면 또 놓을 수 있어요).", [["끊기", function () { b.naru.mutate("plus:unlink", { token: b.token }).then(function () { reopen("✂ 방 잇기를 끊었어요. " + lv.nick + "님에게 알림이 갔어요."); }, function (e) { hint("⚠ " + (e && e.message || e)); close(); }); }, 1], ["그만두기", close]]); }],
          ["닫기", close]]); }
      bt.onclick = function () { if (st === "on") swapDlg(); else if (inAsk) inDlg(); else if (outAsk) show(ln + "님의 답을 기다리고 있어요." + pic(String(CP.left) === String(me)), [["신청 거두기", function () { go("cancel", {}, "신청을 거뒀어요."); }], ["닫기", close]]); else askDlg(); };
      if (inAsk) inDlg(); else if (inSwap) swapDlg();   /* 받은 신청은 방에 들어오면 바로 띄운다 */
    })();
    if (PS) setTimeout(function () { var h = $("[data-hint]"); if (h) h.textContent = (visit ? "💞 두 사람의 방이 이어져 있어요. " : "💞 " + CP.lover.nick + "님 방과 이어져 있어요. ") + "가운데 통로로 지나다닐 수 있어요" + (visit ? "." : " (꾸미기는 내 방만)."); }, 50);

    setMode("walk");
    if (window.LibidoMeet) window.LibidoMeet.room(R);
    requestAnimationFrame(loop);
  }

  /* ---------- 놀러 가기 ---------- */
  css.textContent +=
    ".lr-ov{position:fixed;inset:0;z-index:99990;background:#050409e6;overflow:auto;display:flex;justify-content:center;align-items:flex-start;padding:max(12px,env(safe-area-inset-top)) 12px 24px}" +
    ".lr-win{width:min(720px,100%);background:#150f1c;border:1px solid #a8823c;box-shadow:0 12px 40px #000;padding:14px;display:grid;gap:10px}" +
    ".lr-win h3{margin:0;color:#d9b86a;font-size:18px}.lr-who{color:#f0d4a5;font-size:15px;margin-right:auto}" +
    ".lr-list{display:grid;gap:6px;max-height:50vh;overflow:auto}.lr-list button{display:flex;gap:8px;align-items:center;text-align:left}.lr-list small{color:#a8979f}" +
    ".lr-win input{font:inherit;color:#efe3d6;background:#0d0911;border:1px solid #3b2a3a;border-radius:4px;padding:7px 9px;width:100%;box-sizing:border-box}";
  function overlay() { var ov = document.createElement("div"); ov.className = "lr-ov"; var w = document.createElement("section"); w.className = "lr-win lroom"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); ov.appendChild(w); document.body.appendChild(ov); return { ov: ov, w: w }; }
  function visitRoom(member, nick) {
    var b = B(); if (!b) return;
    if (String(member) === String(b.player.member)) { alertMsg("내 방은 성당 사제관이나 카타콤 거처에서 볼 수 있어요."); return; }
    var o = overlay(), host = document.createElement("div"); host.className = "lroom"; o.w.setAttribute("aria-label", nick + " 님의 방"); o.w.appendChild(host);
    function close() { o.ov.remove(); }
    o.ov.addEventListener("click", function (e) { if (e.target === o.ov) close(); });
    openRoom(host, "visit", { member: member, nick: nick, close: close });
  }
  function alertMsg(t) { var o = overlay(); o.w.innerHTML = "<p class='lr-hint' style='font-size:14px;color:#efe3d6'>" + esc(t) + "</p><div class='lr-bar'><button type='button'>닫기</button></div>"; o.w.querySelector("button").onclick = function () { o.ov.remove(); }; }
  function pickVisit() {
    var b = B(); if (!b) return;
    var o = overlay();
    o.w.innerHTML = "<h3>누구의 방에 놀러 갈까요?</h3><input type='search' placeholder='닉네임으로 찾기' aria-label='닉네임으로 찾기' maxlength='12'><p class='lr-hint' data-st>지금 접속 중인 사람이에요. 닉네임으로 다른 사람도 찾을 수 있어요.</p><div class='lr-list'></div><div class='lr-bar'><button type='button' data-x>닫기</button></div>";
    var list = o.w.querySelector(".lr-list"), st = o.w.querySelector("[data-st]"), inp = o.w.querySelector("input");
    function show(rows) {
      list.innerHTML = ""; rows = rows.filter(function (x) { return String(x.member) !== String(b.player.member); });
      if (!rows.length) { list.innerHTML = "<p class='lr-hint'>찾은 사람이 없어요.</p>"; return; }
      rows.forEach(function (x) { var bt = document.createElement("button"); bt.type = "button"; bt.innerHTML = "🏠 <b>" + esc(x.nick) + "</b> <small>" + esc(x.job || "") + "</small>"; bt.onclick = function () { o.ov.remove(); visitRoom(x.member, x.nick); }; list.appendChild(bt); });
    }
    show((b.members || []).map(function (m) { return { member: m.member, nick: m.nick, job: m.job }; }));
    var t = null;
    inp.oninput = function () { clearTimeout(t); var q = inp.value.trim(); if (!q) { show(b.members || []); return; }
      t = setTimeout(function () { st.textContent = "찾는 중…"; b.naru.query("game:mailSearch", { token: b.token, q: q }).then(function (rows) { st.textContent = "‘" + q + "’ 로 찾은 사람이에요."; show(rows || []); }, function (e) { st.textContent = "⚠ " + (e && e.message || e); }); }, 300); };
    o.w.querySelector("[data-x]").onclick = function () { o.ov.remove(); };
    o.ov.addEventListener("click", function (e) { if (e.target === o.ov) o.ov.remove(); });
    setTimeout(function () { inp.focus(); }, 0);
  }
  /* 다른 사람 프로필을 눌렀을 때 나오는 메뉴에 [방 구경하기] 더하기 */
  function findMember(nick) {
    var b = B(); if (!b) return Promise.resolve(null);
    var m = (b.members || []).filter(function (x) { return x.nick === nick; })[0]; if (m) return Promise.resolve(m.member);
    var p = (b.posts || []).filter(function (x) { return x.name === nick && x.uid; })[0]; if (p) return Promise.resolve(p.uid);
    return b.naru.query("game:mailSearch", { token: b.token, q: nick }).then(function (rows) { var r = (rows || []).filter(function (x) { return x.nick === nick; })[0]; return r ? r.member : null; });
  }
  function hookCtx() {
    var cx = document.getElementById("ctx"); if (!cx) return setTimeout(hookCtx, 500);
    new MutationObserver(function () {
      if (cx.querySelector("[data-lr-visit]")) return;
      var btns = [].slice.call(cx.querySelectorAll("button")); if (!btns.some(function (x) { return x.textContent.indexOf("편지 보내기") >= 0; })) return;
      var head = cx.firstChild, nick = head ? head.textContent.split(" · ")[0] : ""; if (!nick) return;
      var bt = document.createElement("button"); bt.type = "button"; bt.textContent = "🏠 방 구경하기"; bt.setAttribute("data-lr-visit", "");
      bt.onclick = function () { cx.style.display = "none"; findMember(nick).then(function (id) { if (id) visitRoom(id, nick); else alertMsg(nick + " 님을 찾지 못했어요."); }); };
      var after = btns[1] || btns[0]; after.parentNode.insertBefore(bt, after.nextSibling);
    }).observe(cx, { childList: true });
    /* (2026-12-04) 메뉴가 화면 아래·오른쪽으로 잘리지 않게: 실제 크기를 재서 화면 안으로 옮기고, 다른 창보다 위에 */
    new MutationObserver(function () {
      if (cx.style.display === "none" || !cx.childNodes.length) return;
      if (cx.style.zIndex !== "2147483200") cx.style.zIndex = "2147483200";
      var r = cx.getBoundingClientRect(), t = r.top, l = r.left;
      if (r.bottom > innerHeight - 6) t = Math.max(6, innerHeight - r.height - 6);
      if (r.right > innerWidth - 6) l = Math.max(6, innerWidth - r.width - 6);
      if (t !== r.top) cx.style.top = t + "px"; if (l !== r.left) cx.style.left = l + "px";
    }).observe(cx, { childList: true, attributes: true, attributeFilter: ["style"] });
  }
  hookCtx();
  window.LibidoRoom = { visit: visitRoom, pick: pickVisit };

  /* ---------- 성당·카타콤 들어갈 때 ---------- */
  function mount(shell) {
    shell.setAttribute("data-lroom", "1");
    var title = shell.querySelector(".room-title"), txt = title ? title.textContent : "";
    var chapel = txt.indexOf("성당") >= 0;
    shell.classList.add("lroom-on");
    var host = document.createElement("div"); host.className = "lroom";
    if (title && title.nextSibling) shell.insertBefore(host, title.nextSibling); else shell.appendChild(host);
    var pb = shell.querySelector("[data-room-profile]"); if (pb) pb.textContent = "외형 꾸미기";
    if (!chapel) { if (title) title.textContent = "카타콤 · 나의 거처"; openRoom(host, "catacomb"); return; }
    function choose() {
      if (title) title.textContent = "성당";
      host.innerHTML = "<div class='lr-choice'><button type='button' data-go='prayer' class='soon'><b>기도실</b><span>조용히 기도를 올리는 곳이에요. (준비 중)</span></button><button type='button' data-go='room'><b>사제관</b><span>나의 거처. 가구를 놓고 방을 꾸밀 수 있어요.</span></button></div><p class='lr-hint' data-ch></p>";
      host.querySelector("[data-go='prayer']").onclick = function () { host.querySelector("[data-ch]").textContent = "기도실은 아직 준비 중이에요. 곧 열릴 거예요."; };
      host.querySelector("[data-go='room']").onclick = function () {
        if (title) title.textContent = "성당 · 사제관";
        var back = document.createElement("button"); back.type = "button"; back.textContent = "← 성당으로"; back.style.cssText = "justify-self:start";
        openRoom(host, "chapel");
        setTimeout(function () { var bar = host.querySelector(".lr-bar"); if (bar) { back.onclick = choose; bar.insertBefore(back, bar.firstChild); } }, 0);
        var iv = setInterval(function () { var bar = host.querySelector(".lr-bar"); if (bar && !bar.contains(back)) { back.onclick = choose; bar.insertBefore(back, bar.firstChild); } if (bar || !host.isConnected) clearInterval(iv); }, 200);
      };
    }
    choose();
  }
  function scan() { document.querySelectorAll(".room-shell:not([data-lroom])").forEach(mount); inRoom(); }
  /* 마이룸이 보이는 동안 위쪽 날씨 칸을 숨긴다 */
  function inRoom() { var sh = document.querySelector(".room-shell.lroom-on"), on = !!(sh && sh.isConnected && !sh.closest("[hidden]")); document.documentElement.classList.toggle("lr-in", on); }
  setInterval(inRoom, 400);

  /* ---------- 방 그림 배율 고정 ----------
     church.js 의 fit 이 0.25초마다 남은 자리를 다시 재서 그림 크기를 바꾸는데, 아래 글·채팅 칸·칸 확대(UI 위치) 때문에
     들어갈 때 그림이 점점 줄었다 커졌다 했다 → 처음 맞춘 크기로 잠그고, 창 크기를 바꿀 때만 다시 맞춘다 */
  css.textContent += ".room-shell.lroom-on>.lroom{align-content:start}";   /* (2026-12-23) 줄이 늘어나 안내 글 칸이 커지던 것 */
  css.textContent += ".lr-cv.lr-lock{width:var(--lrw)!important;max-width:var(--lrw)!important;height:auto!important;image-rendering:pixelated}";
  /* (2027-01-02) 대화 기록 상자(.mt-log)는 아래 칸으로 세지 않는다 — 기록 줄이 언제 차느냐에 따라 광장 크기가 달라졌다 (room/church.js fit 도 같음) */
  setInterval(function () {
    var cv = document.querySelector(".room-shell.lroom-on .lr-cv"); if (!cv) return;
    var k = innerWidth + "x" + innerHeight;
    if (cv.classList.contains("lr-lock")) {
      if (cv.dataset.lk === k) return;
      cv.classList.remove("lr-lock"); cv.dataset.lt = String(Date.now()); return; /* 창 크기가 바뀜 → 잠깐 풀어서 다시 맞추게 */
    }
    var w = cv.style.maxWidth; if (!w) return; /* 아직 fit 이 크기를 안 정함 */
    if (cv.dataset.lt && Date.now() - Number(cv.dataset.lt) < 600) return;
    /* (2026-11-27) 배율을 정수(2배·3배…)로 맞춘다 — 들어갈 때 아래 안내 글이 있느냐에 따라 566px(2.2배)·470px(1.8배)처럼 매번 달라지던 것 */
    var px = parseFloat(w), pw = cv.parentElement ? cv.parentElement.clientWidth : px;
    /* (2026-11-27 저녁) 정수 배율을 그만두고 남는 자리(가로 = 방 칸 너비, 세로 = 화면 아래까지)를 꽉 채운다 */
    /* (2026-12-23) 꽉 채우기: 아래 안내 글 몫으로 50px 을 늘 비워 두던 것을 → 실제로 보이는 아래 칸 높이만 빼고 방 틀(room-shell) 끝까지.
       스크롤 위치와 상관없게 페이지 맨 위 기준(문서 좌표)으로 잰다 */
    var fitOn = document.documentElement.classList.contains("lr-fit"), sh = fitOn ? cv.closest(".room-shell") : null, cs = sh ? getComputedStyle(sh) : null;
    var wy = window.scrollY || 0, sy = wy + (sh ? sh.scrollTop : 0);   /* lr-fit 이면 방 틀이 화면에 고정(inset:0)이라 그 틀 끝까지, 아니면 화면 아래까지 */
    /* 캔버스부터 방 틀까지 올라가며, 각 층에서 캔버스 뒤에 오는 보이는 칸(안내 글·말하기 칸 등)의 높이를 더한다.
       .lroom 은 세로로 늘어나는 grid 라 줄이 늘어나지 않게(align-content:start) 해 두어야 빈 자리를 아래 칸으로 세지 않는다 */
    var top = cv.getBoundingClientRect().top + sy, below = 0;
    for (var el = cv; el && el.parentElement && el !== sh; el = el.parentElement) {
      var after = false, gap = parseFloat(getComputedStyle(el.parentElement).rowGap) || 0;
      [].forEach.call(el.parentElement.children, function (c) {
        if (c === el) { after = true; return; }
        if (!after || c.hidden || c.matches("[data-box],[data-sel],[data-buy],[data-cartbox],.mt-log,style,script")) return;
        var st = getComputedStyle(c); if (st.display === "none" || st.position === "fixed" || st.position === "absolute") return;
        if (c.offsetHeight) below += c.offsetHeight + gap + (parseFloat(st.marginTop) || 0) + (parseFloat(st.marginBottom) || 0);
      });
      if (!sh) break;   /* lr-fit 이 아니면 예전처럼 바로 아래 칸만 */
    }
    var bottom = innerHeight - 12 + wy;
    if (sh) bottom = Math.min(bottom, sh.getBoundingClientRect().bottom + wy - parseFloat(cs.borderBottomWidth) - parseFloat(cs.paddingBottom) - 6);
    var wFit = Math.floor(Math.min(pw, (bottom - top - below) * cv.width / cv.height));
    cv.style.setProperty("--lrw", Math.max(cv.width, wFit) + "px"); cv.dataset.lk = k; cv.classList.add("lr-lock");
  }, 100);

  function boot() { if (!document.body) return setTimeout(boot, 200); scan(); new MutationObserver(scan).observe(document.body, { childList: true, subtree: true }); }
  boot();
})();
