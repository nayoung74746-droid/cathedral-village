/* 카타콤 홀 — 지도에서 카타콤에 들어가면 나오는 도트 홀 (핏빛 납골당, ㅗ 모양).
   - 방향키(WASD)로 걷는다. 가운데 붉은 관 앞에서 위로 걸어 들어가면 [관에 들어가 잠들기] (뱀파이어) → 관 뚜껑이 닫히고 30분 잠듦 → 혈액 회복·능력치 전체 (서버 vitals:coffin, 6시간에 한 번, 잠든 동안 탐험 불가 — game/restfx.js)
   - 왼쪽 벽의 뚫린 계단 통로(← 반짝임) → 카타콤 거처(내 마이룸). 거처의 [← 홀로] 를 누르면 통로 앞으로 돌아온다
   - 아래 가운데 열린 곳 → 지도로
   - 성당처럼 실시간으로 만나는 곳 (room/meet.js): 홀에 있는 사람이 보이고, 아래 칸에 쓰면 말풍선 · 감정 표현은 표정 · 다른 사람을 누르면 거래·선물·1:1·흡혈·기도·정화
   (2026-12-29) 화로·금 촛대·핏빛 불 철 촛대의 불꽃이 움직인다 (FIRE · drawFire)
   그림: catacomb_hall.png (벽·바닥·창·카펫·관·통로가 그려진 고정 배경), catacomb_props.png (옮길 수 있는 소품 묶음)
         관리 콘솔 [마이룸 그림] 칸의 '카타콤 홀 배경' · '카타콤 홀 소품' 으로 바꿀 수 있다.
   ★ 가구 배치 콘솔 (운영진): 홀 위 [🕯 가구 배치] 단추, 편집 콘솔의 [카타콤 가구 배치], 또는 app.html?cata=1
     소품·마이룸 가구를 눌러 놓고, 끌어서 옮기고, 뒤집기·바닥에 깔기·못 지나가게·복제·지우기 → [모두에게 저장]
     저장 위치: 나루 컬렉션 maplayout 의 catacomb 문서 { v:1, items:[[이름, x, y, 표시], ...] }
       이름: 소품 이름(카타콤 소품 묶음) 또는 "f:번호"(마이룸 가구 번호) / 표시: 1 좌우 뒤집기, 2 바닥에 깔기(늘 사람 아래), 4 못 지나가게 */
(function () {
  "use strict";
  var W = 384, H = 352, CX = 192;
  var PROPS = [["gargoyle","가고일 석상","카타콤",181,311,33,57],["gargoyle_r","가고일 석상 (반대)","카타콤",215,311,33,57],["candelabra","금 촛대","카타콤",331,376,21,37],["skull_s","작은 해골 더미","카타콤",354,424,35,25],["skull_s_r","작은 해골 더미 (반대)","카타콤",390,424,35,25],["skull","해골 더미","카타콤",375,376,47,34],["blood","핏자국","카타콤",327,457,23,7],["candle","초 한 자루","카타콤",288,457,2,13],["candles","초 무더기","카타콤",291,457,11,13],["organ","파이프오르간","고딕 저택",168,0,129,110],["chandelier","샹들리에","고딕 저택",394,237,70,67],["banner1","장미 깃발","고딕 저택",157,145,34,83],["banner2","장미 깃발 2","고딕 저택",192,145,34,83],["banner3","붉은 깃발","고딕 저택",227,145,34,83],["portrait","여인 초상화","고딕 저택",296,376,34,39],["painting","붉은 달 그림","고딕 저택",423,376,32,32],["rtable","붉은 둥근 탁자","고딕 저택",129,376,39,45],["wine","와인병","고딕 저택",84,457,12,20],["sconce","벽 촛대","고딕 저택",183,376,41,42],["rchair","붉은 의자","고딕 저택",97,376,31,46],["bcandle1","검은 촛대","고딕 저택",353,376,21,37],["bcandle2","검은 촛대 2","고딕 저택",274,376,21,40],["glass_g","스테인드글라스 (초록)","고딕 저택",301,145,47,82],["glass_p","스테인드글라스 (보라)","고딕 저택",349,145,47,82],["glass_r","스테인드글라스 (빨강)","고딕 저택",397,145,47,82],["rwindow","붉은 커튼 창","고딕 저택",0,145,89,91],["clock","괘종시계","고딕 저택",71,0,40,126],["gargoyle2","검은 가고일","고딕 저택",112,0,55,118],["cabinet","검은 장식장","고딕 저택",283,237,79,70],["vanity","검은 화장대","고딕 저택",90,145,66,86],["mirror","타원 거울","고딕 저택",131,237,46,72],["lamp","붉은 스탠드","고딕 저택",363,237,30,69],["dresser","검은 서랍장","고딕 저택",429,311,66,47],["roses","장미 화분","고딕 저택",0,237,52,73],["ankh","앙크 거울","고딕 저택",262,145,38,83],["madonna","핏빛 불 철 촛대","중세·저택",265,479,23,45],["cage","수정 진열장","중세·저택",313,479,27,40],["fflamp1","금 촛대","중세·저택",223,561,10,23],["fflamp2","붉은 불 철 촛대","중세·저택",289,479,23,45],["ffcouch1","진홍 소파","중세·저택",234,561,42,22],["ffcouch2","진홍 긴 소파","중세·저택",277,561,42,22],["ffarm","빨간 안락의자","중세·저택",196,561,26,24],["ffchair","짙은 높은 등받이 의자","중세·저택",121,561,12,26],["fftable1","짙은 원탁","중세·저택",0,561,37,28],["fftable2","차려진 붉은 원탁","중세·저택",38,561,37,28],["fftable4","낡은 탁자","중세·저택",134,561,37,26],["rug1","진홍 격자 양탄자","중세·저택",0,479,80,81],["rug2","진홍 타원 깔개","중세·저택",404,479,47,31],["rug3","진홍 지그재그 양탄자","중세·저택",159,479,66,50],["rug4","흑회 마름모 양탄자","중세·저택",81,479,77,73],["cross","푸른 벽 횃불","중세·저택",172,561,7,26],["ffwin1","진홍 긴 창","중세·저택",76,561,15,28],["ffwin2","좁은 격자 창","중세·저택",180,561,15,25],["ffshelf1","약재 서랍장","중세·저택",341,479,62,39],["ffshelf2","원목 책장","중세·저택",452,479,30,30],["ffbed","원목 2인 침대","중세·저택",226,479,38,46],["ffarch","큰 격자 창 (노을)","중세·저택",92,561,28,27],["angel","천사상","석상·뼈",53,237,38,73],["angel_g","천사상 (회색)","석상·뼈",92,237,38,73],["dragon","용 석상 (푸른)","석상·뼈",178,237,42,72],["wdragon","흰 날개 석상","석상·뼈",221,237,61,72],["wdragon2","흰 날개 석상 2","석상·뼈",110,311,70,63],["bone1","뼈 1","석상·뼈",148,424,35,32],["bone2","뼈 2","석상·뼈",249,424,40,29],["bone3","뼈 3","석상·뼈",97,457,31,17],["bone4","뼈 4","석상·뼈",129,457,31,17],["bone5","뼈 5","석상·뼈",316,457,10,10],["bone6","뼈 6","석상·뼈",465,424,31,21],["bone7","뼈 7","석상·뼈",0,457,31,21],["bone8","뼈 8","석상·뼈",426,424,38,22],["bone9","뼈 9","석상·뼈",32,457,25,21],["bone10","뼈 10","석상·뼈",58,457,25,21],["bone11","뼈 11","석상·뼈",161,457,22,17],["bone12","뼈 12","석상·뼈",269,457,18,14],["bone13","뼈 13","석상·뼈",208,457,19,15],["bone14","뼈 14","석상·뼈",228,457,20,15],["bone15","뼈 15","석상·뼈",184,457,23,16],["bone16","뼈 16","석상·뼈",249,457,19,15],["shelf_a","아치 책장","석상·뼈",427,0,57,96],["bust","흉상 기둥","석상·뼈",445,145,32,81],["grate","쇠창살 창","석상·뼈",184,424,64,31],["hanged","매달린 해골","석상·뼈",0,311,60,64]];
  var DEF = [["gargoyle",110,73,0],["gargoyle_r",241,73,0],["candelabra",130,168,0],["candelabra",233,168,0],["skull_s",106,193,0],["skull_s_r",243,193,0],["skull",44,226,0],["skull",54,296,0],["skull",308,238,0],["skull",324,280,0],["blood",70,264,0],["blood",294,254,0],["blood",132,322,0]];
  var PM = {}; PROPS.forEach(function (p) { PM[p[0]] = p; });
  /* (2026-12-29) 움직이는 불꽃: 화로(f:640) · 금 촛대(candelabra) · 핏빛 불 철 촛대(madonna)
     그림 속 멈춘 불꽃 픽셀(m: 두 글자씩 x,y · 48을 더한 문자)을 지우고, 그 자리(fl: [가운데 x, 밑 y, 너비, 높이])에 흔들리는 도트 불꽃을 그린다 */
  var FIRE = {
    "f:640": { pal: "fire", m: "90:0;08191:1;1<18292:2;2<28393:3;3<394:4;4<4758595:5;5<5=5>566768696:6;6<6=6>6?667778797:7;7<7=7>7?768788898:8;8<8=8>8?869798999:9;9<9=9>95:6:7:8:9:::;:<:=:>:5;6;7;8;9;:;;;<;=;>;5<6<7<8<;<<<=<><6=7=<===<>;?", fl: [[10.1, 16, 11, 16]] },
    "candelabra": { pal: "candle", m: ":021:1B12292:2;2B213233393:3;3A3B3C3142434:4A4B4C42595:5;5B5", fl: [[10.0, 6, 3, 6], [2.0, 6, 3, 5], [18.0, 6, 3, 5]] },
    "madonna": { pal: "blood", m: ";0<0=0:1;1<1=192:2;2<293:3;3<3=38494:4;4<4=4>48595:5;5<5=5>596:6;6<6=6>6475797:7;7<7=7A7B7C7182838485898:8;8<8=8>8@8A8B8C8D8E819293949596999:9;9<9=9A9B9C9D9E92:3:4:5:6:8:::;:<:>:A:B:C:D:E:2;3;4;5;6;@;A;B;C;D;E;1<2<3<4<5<6<@<A<B<C<D<E<1=2=3=4=5=6=@=A=B=C=D=E=2>3>4>5>6>@>A>B>C>D>1?2?3?4?5?6???A?B?C?E?2@3@4@5@6@", fl: [[11.2, 11, 7, 11], [3.7, 17, 6, 10], [18.5, 16, 7, 9]] }
  };
  var FPAL = { fire: ["#6a0c0c", "#b8221a", "#e8561c", "#ffa030", "#ffe090", "#fff8e0"], candle: ["#9a3410", "#e8701c", "#ffb438", "#ffe8a0", "#fffbe8"],
    blood: ["#2e030a", "#5a0814", "#8a1024", "#b81e36", "#e84860", "#ffa8b4"] };
  var FGA = { fire: .24, candle: .18, blood: .11 }, FBIAS = { fire: 0, candle: 0, blood: -.08 };
  var FGLOW = { fire: "255,120,50", candle: "255,190,90", blood: "255,40,70" };
  var NOFL = {};
  function noFlame(im, f, key) {
    var c = NOFL[key]; if (c && c.im === im) return c;
    c = document.createElement("canvas"); c.width = f.w; c.height = f.h; c.im = im;
    var x = c.getContext("2d"); x.drawImage(im, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
    var m = FIRE[key].m; for (var i = 0; i < m.length; i += 2) x.clearRect(m.charCodeAt(i) - 48, m.charCodeAt(i + 1) - 48, 1, 1);
    NOFL[key] = c; return c;
  }
  function fN(a, b) { var s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); }
  /* 한 불꽃: 아래가 넓고 위로 갈수록 좁아지며, 0.09초마다 모양이 바뀐다. 가운데·아래일수록 밝다 */
  function flame(g, cx, by, w, h, P, t, seed, bias) {
    var fr = Math.floor(t / 90), half = Math.max(1, w / 2), sway = Math.sin(t / 260 + seed * 1.7) * .9;
    var hh = h * (.82 + .26 * fN(fr, seed));
    for (var dx = -Math.ceil(half); dx <= Math.ceil(half); dx++) {
      var u = Math.abs(dx) / (half + .5); if (u > 1) continue;
      var colH = Math.round(hh * Math.pow(1 - u * u, .8) * (.8 + .35 * fN(fr + dx * 3.1, seed + 7)));
      for (var k = 0; k < colH; k++) {
        var yf = k / Math.max(1, hh), sx = Math.round(sway * yf * yf * 2);
        var v = (1 - u) * (1 - yf * .85) + (k < 2 ? .1 : 0) + (bias || 0), idx = Math.min(P.length - 1, Math.max(0, Math.floor(v * P.length + .3 * fN(fr + k, dx + seed))));
        if (k === colH - 1 && P.length > 2) idx = Math.min(idx, 1);
        g.fillStyle = P[idx]; g.fillRect(Math.round(cx + dx + sx - .5), by - 1 - k, 1, 1);
      }
    }
  }
  function drawFire(g, key, ox, oy, fw, flip) {
    var F = FIRE[key], P = FPAL[F.pal], t = performance.now();
    F.fl.forEach(function (q, i) {
      var cx = flip ? ox + fw - q[0] : ox + q[0], by = oy + q[1], seed = i * 3.3 + ox * .13;
      var gl = FGA[F.pal] * (1 + .35 * Math.sin(t / 170 + seed) + .2 * fN(Math.floor(t / 90), seed));
      var r = q[3] * 1.8 + 6, gr = g.createRadialGradient(cx, by - q[3] / 2, 1, cx, by - q[3] / 2, r);
      gr.addColorStop(0, "rgba(" + FGLOW[F.pal] + "," + gl.toFixed(3) + ")"); gr.addColorStop(1, "rgba(" + FGLOW[F.pal] + ",0)");
      g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = gr; g.fillRect(cx - r, by - q[3] / 2 - r, r * 2, r * 2); g.restore();
      flame(g, cx, by, q[2], q[3], P, t, seed, FBIAS[F.pal]);
      if (F.pal === "fire") for (var s = 0; s < 4; s++) {                       /* 화로: 불티가 날아오른다 */
        var u = ((t / 1400) + s * .27 + fN(s, seed) ) % 1, ex = cx + Math.round(Math.sin(u * 7 + s * 2) * 3 + (fN(s, 3) - .5) * 6), ey = by - q[3] - Math.round(u * 14);
        g.fillStyle = "rgba(255," + (180 - Math.round(u * 120)) + ",60," + (1 - u).toFixed(3) + ")"; g.fillRect(ex, ey, 1, 1);
      }
    });
  }
  var GROUPS = ["카타콤", "고딕 저택", "중세·저택", "석상·뼈", "마이룸 가구"];
  /* 걸을 수 있는 곳 (발 위치 기준) [x1,y1,x2,y2] */
  var FLOOR = [[108, 112, 276, 236], [10, 230, 374, 340], [0, 270, 14, 306], [CX - 26, 330, CX + 26, 352]];
  var BLOCK = [[176, 96, 208, 198]];
  var PASS = [0, 272, 5, 304], EXIT = [CX - 26, 347, CX + 26, 352], COFFIN = [CX - 13, 199, CX + 13, 206];
  var START = { x: CX, y: 334 }, BACK = { x: 26, y: 288 }, CBACK = { x: CX, y: 222 };
  var SDK = "https://sdk.naru.pub/sdk/1.1.0/naru.js";
  function inR(r, x, y) { return x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var NP = null; function naru() { if (!NP) NP = import(SDK).then(function (m) { return m.createNaru({ site: "444" }); }); return NP; }
  function getDoc(id) { return naru().then(function (n) { return n.collection("maplayout").get(id); }).then(function (d) { return (d && d.data) || null; }).catch(function () { return null; }); }
  function load(src, plain) { return new Promise(function (ok) { var i = new Image(); if (!plain) i.crossOrigin = "anonymous"; /* (2026-12-04) r2 로 넘어가는 그림이라 이게 없으면 캔버스가 오염돼 가구 미리보기가 비었다. 실패하면 예전 방식으로 한 번 더 */ i.onload = function () { ok(i); }; i.onerror = function () { if (plain) ok(null); else load(src, true).then(ok); }; i.src = src; }); }
  /* (2026-11-26) roomdata.js 의 art 주소가 있으면 그것을 먼저 쓴다. "a|b|c" 는 세로로 이어 붙인다 (가구 그림 4장) */
  function artSrc(k, fb) { var A = window.LIBIDO_ROOMDATA && window.LIBIDO_ROOMDATA.art; return (A && A[k]) || fb; }
  function loadArt(src) {
    if (src.indexOf("|") < 0) return load(src);
    return Promise.all(src.split("|").map(function (s) { return load(s); })).then(function (a) {
      if (a.some(function (x) { return !x; })) return null;
      var w = 0, h = 0; a.forEach(function (x) { w = Math.max(w, x.width); h += x.height; });
      var c = document.createElement("canvas"); c.width = w; c.height = h; var g = c.getContext("2d"), y = 0;
      a.forEach(function (x) { g.drawImage(x, 0, y); y += x.height; });
      c.naturalWidth = w; c.naturalHeight = h; c.complete = true; c.src = "";
      /* (2026-12-03) 미리보기용 주소는 blob: 짧은 주소로 — dataURL(수 MB)을 버튼마다 넣으면 가구 배치 목록이 멈춰서 미리보기가 안 나왔다 */
      return new Promise(function (ok) { try { c.toBlob(function (b) { try { if (b) c.src = URL.createObjectURL(b); } catch (e) {} ok(c); }); } catch (e) { ok(c); } });
    });
  }
  var ARTP = null;
  function art() {
    if (ARTP) return ARTP;
    ARTP = getDoc("roomassets").then(function (u) {
      u = u || {};
      return Promise.all([load(u.catahall || "room/catacomb_hall_b94.png"), loadArt(artSrc("cataprops", u.cataprops || "room/catacomb_props.png")), loadArt(artSrc("furniture", u.furniture || "room/furniture.png"))]);
    }).then(function (a) { if (!a[0]) { ARTP = null; throw new Error("카타콤 홀 그림이 아직 없어요. 관리자라면 관리 콘솔 [마이룸 그림] 칸에서 catacomb_hall.png 를 올려 주세요."); } return { bg: a[0], props: a[1], furn: a[2] }; });
    return ARTP;
  }
  var LAY = null; /* 지금 배치 [[이름,x,y,표시]...] */
  function layout() { return getDoc("catacomb").then(function (d) { LAY = d && Array.isArray(d.items) ? d.items.filter(okItem) : DEF.map(function (x) { return x.slice(); }); return LAY; }); }
  function RD() { return window.LIBIDO_ROOMDATA || { items: [] }; }
  function info(key) { /* → {n:이름, src:'p'|'f', x,y,w,h, g:묶음, flat} */
    if (typeof key === "string" && key.indexOf("f:") === 0) {
      var it = RD().items[+key.slice(2)]; if (!it) return null;
      return { n: it[0], src: "f", x: it[3], y: it[4], w: it[5], h: it[6], g: "마이룸 가구", flat: it[2] === 6 };
    }
    var p = PM[key]; if (!p) return null;
    return { n: p[1], src: "p", x: p[3], y: p[4], w: p[5], h: p[6], g: p[2], flat: /^(rug|blood)/.test(key) };
  }
  function okItem(x) { return Array.isArray(x) && x.length >= 3 && isFinite(x[1]) && isFinite(x[2]) && !!info(x[0]); }
  function isAdmin() { return ADMIN || !!document.getElementById("libido-owner-banner"); }
  var ADMIN = false;
  naru().then(function (n) { return n.auth.session(); }).then(function (A) { if (A) ADMIN = true; }).catch(function () {});

  var DOT = '"Galmuri11","HeirofLight",monospace';
  var css = document.createElement("style");
  css.textContent =
    "body .room-shell.lroom-on>.ca-scene{flex:1 1 auto;min-height:0}" +
    ".ca-scene{position:relative}.ca-top{position:absolute;top:0;right:0;z-index:5;display:flex;gap:6px;justify-content:flex-end;align-items:center}.ca-top[hidden]{display:none!important}.ca-top button{font:inherit;font-size:12px;color:#efe3d6;background:#2a1018;border:1px solid #a27a4d;border-radius:3px;padding:4px 10px;cursor:pointer}.ca-top button:hover{border-color:#ffe2a0}" +
    ".ca-res{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);pointer-events:none;font:14px/1.5 " + DOT + ";color:#ffe2a0;text-shadow:0 1px 0 #000,1px 0 0 #000,-1px 0 0 #000,0 -1px 0 #000;text-align:center;white-space:nowrap;transition:opacity 1s}" +
    /* 가구 배치 콘솔 */
    "#ca-ed{position:fixed;z-index:2147483100;right:16px;top:70px;width:330px;max-height:calc(100vh - 90px);display:flex;flex-direction:column;background:#140d16f2;color:#efe3d6;border:1px solid #d6b36a;box-shadow:0 12px 34px #000c;font:12px/1.45 system-ui,sans-serif;border-radius:4px}" +
    "#ca-ed .hd{display:flex;align-items:center;gap:6px;padding:7px 9px;background:#2a1018;cursor:move;user-select:none;border-bottom:1px solid #5a3a3a}#ca-ed .hd b{flex:1;font-weight:600;color:#ffe2a0}" +
    "#ca-ed button{font:inherit;color:#efe3d6;background:#241823;border:1px solid #4a3442;border-radius:3px;padding:4px 8px;cursor:pointer}#ca-ed button:hover{border-color:#d6b36a}#ca-ed button.on{background:#6a1a2a;border-color:#e0a0a8}#ca-ed .go{background:#7a1f33;border-color:#b8566c}" +
    "#ca-ed .tabs{display:flex;flex-wrap:wrap;gap:4px;padding:7px 9px 4px}#ca-ed .tabs button{padding:3px 7px}" +
    "#ca-ed .fl{display:flex;gap:4px;padding:0 9px 5px}#ca-ed .fl input,#ca-ed .fl select{flex:1;min-width:0;font:inherit;color:#efe3d6;background:#0d0911;border:1px solid #3b2a3a;border-radius:3px;padding:3px 6px}" +
    "#ca-ed .pal{flex:1 1 auto;min-height:120px;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(48px,1fr));gap:3px;padding:4px 9px;border-top:1px solid #3b2a3a;border-bottom:1px solid #3b2a3a;background:#0b070d}" +
    "#ca-ed .pal button{height:48px;padding:2px;display:grid;place-items:center;background:#1a121c;overflow:hidden}#ca-ed .pal i{display:block;image-rendering:pixelated;background-repeat:no-repeat}" +
    "#ca-ed .sel{padding:7px 9px;display:grid;gap:5px;border-bottom:1px solid #3b2a3a}#ca-ed .sel .r{display:flex;flex-wrap:wrap;gap:4px}#ca-ed .sel em{font-style:normal;color:#ffe2a0}" +
    "#ca-ed .ft{padding:7px 9px;display:flex;flex-wrap:wrap;gap:4px;align-items:center}#ca-ed .msg{flex-basis:100%;color:#c8b8a8;min-height:1.4em}#ca-ed small{color:#a8979f}" +
    "#ca-ed.min .tabs,#ca-ed.min .fl,#ca-ed.min .pal,#ca-ed.min .sel,#ca-ed.min .ft>button{display:none}";
  document.head.appendChild(css);

  /* ---------- 캐릭터 도트 ---------- */
  var FC = {};
  function framesFor(raw) {
    var A = window.LibidoAvatar; if (!A) return null;
    var key = typeof raw === "string" ? raw : JSON.stringify(raw || {});
    if (FC[key] !== undefined) return FC[key];
    var out = null;
    try { var c = A.clean(raw); if (false && c.mode === "png" && c.png) {   /* (2026-12-31) PNG 프로필이어도 지도에서는 도트 */ var im = new Image(); im.src = c.png; out = { png: im }; } else out = { f: A.frames(raw) }; } catch (e) { out = null; }
    return FC[key] = out;
  }

  var keys = {}, KM = { ArrowLeft: "l", ArrowRight: "r", ArrowUp: "u", ArrowDown: "d", a: "l", d: "r", w: "u", s: "d", A: "l", D: "r", W: "u", S: "d" }, CUR = null;
  function blocked() { return !CUR || !CUR.cv.isConnected || document.querySelector(".lav-ov,.st-ov,.st-play,.lr-ov") || CUR.box.querySelector(".ch-dlg"); }
  document.addEventListener("keydown", function (e) {
    if (!CUR || !CUR.cv.isConnected || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.target.isContentEditable) return;
    if (ED && ED.sel != null && ED.key(e)) return;
    if (ED && ED.sel == null && e.key === "Escape") { closeEditor(); return; }   /* (2026-12-29) 고른 물건이 없으면 Esc 로 배치 창 닫기 */
    if (blocked()) return;
    if (KM[e.key]) { keys[KM[e.key]] = true; e.preventDefault(); }
    if (e.key === "Enter" && CUR.input) { e.preventDefault(); CUR.input.focus(); }
  });
  document.addEventListener("keyup", function (e) { if (KM[e.key]) keys[KM[e.key]] = false; });
  window.addEventListener("blur", function () { keys = {}; });

  /* ---------- 홀 ---------- */
  function hall(shell, from) {
    var host = shell.querySelector(".lroom"); if (!host || shell.querySelector(".ca-scene")) return;
    var title = shell.querySelector(".room-title");
    if (title) title.textContent = "카타콤";
    host.style.display = "none";
    var box = document.createElement("div"); box.className = "ch-scene ca-scene";
    box.innerHTML = "<div class='ca-top' hidden><button type='button' data-ed>🕯 가구 배치</button></div>" +
      "<div class='ch-stage'><canvas class='ch-cv' width='" + W + "' height='" + H + "' aria-label='카타콤 홀. 방향키로 걷고, 가운데 관으로 들어가면 쉴 수 있어요'></canvas><div class='ch-ov'></div></div>" +
      "<p class='ch-hint' aria-live='polite'></p>" +
      "<form class='ch-chat' autocomplete='off'><input type='text' maxlength='60' placeholder='말하기 (Enter) — ㅋㅋ ㅠㅠ ♥ 같은 감정 표현은 표정이 바뀌어요' aria-label='카타콤 홀에서 말하기'><button type='submit'>말하기</button></form>" +
      "<div class='lr-pad'><span></span><button type='button' data-d='u' aria-label='위'>▲</button><span></span><button type='button' data-d='l' aria-label='왼쪽'>◀</button><button type='button' data-d='d' aria-label='아래'>▼</button><button type='button' data-d='r' aria-label='오른쪽'>▶</button></div>";
    if (host.nextSibling) shell.insertBefore(box, host.nextSibling); else shell.appendChild(box);
    var cv = box.querySelector("canvas"), g = cv.getContext("2d"), hint = box.querySelector(".ch-hint"), ov = box.querySelector(".ch-ov"), top = box.querySelector(".ca-top");
    g.imageSmoothingEnabled = false;
    var P = from === "room" ? { x: BACK.x, y: BACK.y } : { x: START.x, y: START.y }; P.fi = 0; P.ft = 0;
    var form = box.querySelector(".ch-chat"), input = form.querySelector("input");
    var me = { cv: cv, box: box, g: g, ov: ov, input: input }; CUR = me; keys = {};
    var b = window.__LIBIDO_BOOT || {}, myRaw = b.player && b.player.avatar;
    var baseHint = "방향키(WASD)로 걸어요. 다른 사람을 누르면 할 수 있는 일이 나와요. 가운데 <b>붉은 관</b>으로 들어가면 쉬며 능력치를 회복하고, 왼쪽 <b>← 계단 통로</b>는 <b>카타콤 거처(내 방)</b>, 아래로 나가면 <b>지도</b>예요.";
    hint.innerHTML = baseHint; var hintT = null;
    function say(t, ms) { hint.innerHTML = t; clearTimeout(hintT); hintT = setTimeout(function () { hint.innerHTML = baseHint; }, ms || 5000); }
    me.say = say;
    /* 실시간 만남·채팅 (room/meet.js, 장소 'cata') */
    var MEET = window.LibidoMeet ? window.LibidoMeet.attach({ cv: cv, ov: ov, g: g, W: W, H: H, place: "cata", form: form, say: say,
      pos: function () { return [P.x, P.y]; }, clickable: function () { return !ED; },
      /* (2026-12-22) 관에서 잠드는 동안은 내 화면(휴식 창)에서 이어지고, 홀에서는 내 도트가 사라진다 (다른 사람에게 안 보임 · 관은 선착순이 아니라 각자) */
      active: function () { return cv.isConnected && cv.offsetParent !== null; } }) : null;
    box.querySelectorAll("[data-d]").forEach(function (bt) {
      var d = bt.dataset.d;
      bt.addEventListener("pointerdown", function (e) { e.preventDefault(); keys[d] = true; try { bt.setPointerCapture(e.pointerId); } catch (x) {} });
      ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) { bt.addEventListener(ev, function () { keys[d] = false; }); });
    });
    var showTop = setInterval(function () { if (!box.isConnected) return clearInterval(showTop); if (isAdmin()) { top.hidden = false; clearInterval(showTop); } }, 500);
    top.querySelector("[data-ed]").onclick = function () { openEditor(); };

    function solid() { var r = []; (LAY || []).forEach(function (it) { if (!(it[3] & 4)) return; var f = info(it[0]); if (f) r.push([it[1], it[2] + f.h - Math.min(10, f.h / 2), it[1] + f.w, it[2] + f.h]); }); return r; }
    var SOL = [];
    function walk(x, y) { return FLOOR.some(function (r) { return inR(r, x, y); }) && !BLOCK.some(function (r) { return inR(r, x, y); }) && !SOL.some(function (r) { return inR(r, x, y); }); }
    function free(x, y) { return walk(x - 4, y - 2) && walk(x + 4, y - 2) && walk(x - 4, y) && walk(x + 4, y); }
    me.refreshSolid = function () { SOL = solid(); };

    function drawItem(A, it, sel) {
      var f = info(it[0]); if (!f) return;
      var im = f.src === "f" ? A.furn : A.props; if (!im) { if (sel || ED) { g.strokeStyle = "#ff9aa8"; g.strokeRect(it[1] + .5, it[2] + .5, f.w - 1, f.h - 1); } return; }
      if (FIRE[it[0]]) {   /* (2026-12-29) 불꽃 소품: 멈춘 불꽃을 지운 그림 + 움직이는 불꽃 */
        var nf = noFlame(im, f, it[0]);
        if (it[3] & 1) { g.save(); g.translate(it[1] + f.w, it[2]); g.scale(-1, 1); g.drawImage(nf, 0, 0); g.restore(); } else g.drawImage(nf, it[1], it[2]);
        drawFire(g, it[0], it[1], it[2], f.w, !!(it[3] & 1)); return;
      }
      if (it[3] & 1) { g.save(); g.translate(it[1] + f.w, it[2]); g.scale(-1, 1); g.drawImage(im, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h); g.restore(); }
      else g.drawImage(im, f.x, f.y, f.w, f.h, it[1], it[2], f.w, f.h);
    }
    me.drawItem = drawItem;
    function drawChar(x0, y0, fi) {
      var fc = MEET ? MEET.face() : null, x = Math.round(x0 - 16), y = Math.round(y0 - 31), F = fc != null ? window.LibidoMeet.frames(myRaw, fc) : framesFor(myRaw);
      g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x + 10, y + 30, 12, 2);
      if (F && F.f) g.drawImage(F.f[fi % 4], x, y);
      else if (F && F.png && F.png.complete && F.png.naturalWidth) { var im = F.png, s = Math.min(32 / im.naturalWidth, 32 / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; g.drawImage(im, x + (32 - w) / 2, y + 32 - h, w, h); }
      else { g.fillStyle = "#d6b36a"; g.fillRect(x + 12, y + 10, 8, 20); }
    }
    function glow(x, y, r, rgb, a) { var gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, "rgba(" + rgb + "," + a + ")"); gr.addColorStop(1, "rgba(" + rgb + ",0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    function arrowUp(x, y, c) { g.fillStyle = c; g.fillRect(x - 1, y, 3, 8); g.fillRect(x - 4, y, 9, 1); g.fillRect(x - 3, y - 1, 7, 1); g.fillRect(x - 2, y - 2, 5, 1); g.fillRect(x - 1, y - 3, 3, 1); g.fillRect(x, y - 4, 1, 1); }
    function arrowLeft(x, y, c) { g.fillStyle = c; g.fillRect(x, y - 1, 9, 3); g.fillRect(x, y - 4, 1, 9); g.fillRect(x - 1, y - 3, 1, 7); g.fillRect(x - 2, y - 2, 1, 5); g.fillRect(x - 3, y - 1, 1, 3); g.fillRect(x - 4, y, 1, 1); }

    var A = null, last = 0, tick = 0, leaving = 0, going = "", coffinAsk = false, sleeping = 0, waiting = false, restUI = null, hallSeen = false;
    Promise.all([art(), layout()]).then(function (r) { A = r[0]; me.A = A; SOL = solid(); requestAnimationFrame(loop); if (WANT_ED) { WANT_ED = false; openEditor(); } })
      .catch(function (e) { hint.innerHTML = "⚠ " + esc(e && e.message || e); });

    function loop(t) {
      if (!cv.isConnected) { if (CUR === me) CUR = null; return; }
      var dt = Math.min(.05, (t - last) / 1000 || 0); last = t; tick++;
      var dx = 0, dy = 0, RS = window.LibidoRest ? window.LibidoRest.resting("coffin") : null;
      if (RS && !sleeping) { sleeping = 1; P.x = CBACK.x; P.y = CBACK.y; if (!restUI) { restUI = window.LibidoRest.open(ov, false, function () { restUI = null; }); if (restUI) { restUI.el.classList.add("lrs-float"); restUI.el.querySelector("[data-close]").hidden = true; } } }
      if (!RS && sleeping && !waiting) { sleeping = 0; if (restUI) { restUI.close(); restUI = null; } }
      if (!leaving && CUR === me && !blocked()) {   /* (2026-12-23) 관 속에서 잠든 중에도 WASD로 걸을 수 있게 (잠은 계속) */ if (keys.l) dx -= 1; if (keys.r) dx += 1; if (keys.u) dy -= 1; if (keys.d) dy += 1; }
      var moving = !!(dx || dy);
      if (moving) { var sp = 60 * dt, l = Math.hypot(dx, dy); dx = dx / l * sp; dy = dy / l * sp; if (free(P.x + dx, P.y)) P.x += dx; if (free(P.x, P.y + dy)) P.y += dy; }
      P.ft += dt; if (P.ft > (moving ? .12 : .23)) { P.ft = 0; P.fi++; }
      g.drawImage(A.bg, 0, 0);
      /* 잠든 동안 관 뚜껑을 닫는다: 서 있던 뚜껑 자리는 붉은 융단, 관 위에 뚜껑 */
      /* (2026-12-29) 16비트 새 관 (restfx.js LibidoRest.hall): 기본 홀 그림이면 옛 관을 덮고 새 관을 그리며, 잠들 때 뚜껑이 닫히고 깰 때 밀려 열린다 */
      var LRH = window.LibidoRest && window.LibidoRest.hall;
      if (LRH && LRH.ready(A.bg)) { LRH.draw(g, sleeping, !hallSeen); hallSeen = true; }
      else if (sleeping) { g.drawImage(A.bg, 176, 212, 33, 51, 176, 101, 33, 51); g.drawImage(A.bg, 176, 101, 33, 51, 176, 150, 33, 53); }
      /* 바닥에 까는 것 먼저 */
      var list = [];
      (LAY || []).forEach(function (it) { var f = info(it[0]); if (!f) return; if ((it[3] & 2) || f.flat) drawItem(A, it); else list.push({ y: it[2] + f.h, f: function () { drawItem(A, it); } }); });
      /* 반짝이는 표시: 관(↑) · 거처 통로(←) */
      var a = .3 + .2 * Math.sin(tick / 12), bob = Math.round(Math.sin(tick / 10) * 2);
      glow(CX, 184, 30, "255,80,100", (a * .6).toFixed(3)); glow(CX, 212, 12, "255,214,120", a.toFixed(3));
      arrowUp(CX, 208 + bob, "rgba(255,236,180," + Math.min(1, a + .45).toFixed(3) + ")");
      glow(12, 288, 22, "255,214,120", a.toFixed(3)); arrowLeft(24 - bob, 288, "rgba(255,236,180," + Math.min(1, a + .45).toFixed(3) + ")");
      if (MEET) MEET.list().forEach(function (e) { list.push(e); });
      list.push({ y: P.y + .01, f: function () { drawChar(P.x, P.y, P.fi); if (MEET) MEET.myMark(P.x, P.y); } });
      list.sort(function (p, q) { return p.y - q.y; }).forEach(function (c) { c.f(); });
      if (ED && ED.cur === me) ED.draw(g);
      if (sleeping) sleeping++;
      if (leaving) {
        g.fillStyle = "rgba(0,0,0," + Math.min(1, leaving / 24) + ")"; g.fillRect(0, 0, W, H); leaving++;
        if (leaving === 26) { if (going === "room") { toRoom(shell); return; } toMap(shell); return; }
      } else if (!ED && inR(PASS, P.x, P.y)) { leaving = 1; going = "room"; hint.innerHTML = "<b>카타콤 거처</b>로 내려가는 중…"; }
      else if (!ED && inR(EXIT, P.x, P.y)) { leaving = 1; going = "map"; hint.innerHTML = "<b>지도</b>로 나가는 중…"; }
      else if (!ED && !coffinAsk && !sleeping && inR(COFFIN, P.x, P.y) && keys.u) { coffinAsk = true; keys = {}; askCoffin(); }
      requestAnimationFrame(loop);
    }
    function askCoffin() {
      var d = document.createElement("div"), R = window.LibidoRest, job = ((window.__LIBIDO_BOOT || {}).player || {}).job;
      d.className = "ch-dlg";
      var gain = R ? Object.keys(R.gain.coffin).map(function (k) { return k + " " + (R.gain.coffin[k] > 0 ? "+" : "") + R.gain.coffin[k]; }).join(" · ") : "";
      var can = job === "뱀파이어";
      d.innerHTML = "<div role='dialog' aria-label='관'><h4>⚰ 붉은 관</h4><p>관 뚜껑을 닫고 <b>" + (R ? R.mins : 30) + "분</b> 동안 잠들어요.<br>깨어나면 <b>" + esc(gain) + "</b><br>잠든 동안은 숲 탐험을 떠날 수 없어요. (6시간에 한 번)</p>" +
        (can ? "" : "<p style='color:#ff9a9a'>관에 들어가 잠들 수 있는 건 뱀파이어뿐이에요.</p>") +
        "<div class='row'><button type='button' data-no>그만두기</button><button type='button' class='go' data-ok" + (can && R ? "" : " disabled") + ">관에 들어가 잠들기</button></div></div>";
      ov.appendChild(d);
      function close() { d.remove(); coffinAsk = false; P.x = CBACK.x; P.y = CBACK.y; }
      d.querySelector("[data-no]").onclick = close;
      d.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
      d.querySelector("[data-ok]").onclick = function () {
        d.remove(); sleeping = 1; waiting = true; say("관 뚜껑을 닫고 잠드는 중…", 6000);
        R.start("coffin").then(function (r) {
          waiting = false;
          if (!r.started) wake(r.msg || "지금은 잠들 수 없어요.");
          else coffinAsk = false;
        }).catch(function (x) { waiting = false; wake("⚠ " + esc(x && x.message || "잠들지 못했어요")); });
      };
      setTimeout(function () { var o = d.querySelector("[data-ok]"); if (o && !o.disabled) o.focus(); }, 0);
    }
    function wake(msg) {
      sleeping = 0; coffinAsk = false; P.x = CBACK.x; P.y = CBACK.y; say(msg, 7000);
      var r = document.createElement("div"); r.className = "ca-res"; r.textContent = msg.replace(/<[^>]+>/g, ""); ov.appendChild(r);
      setTimeout(function () { r.style.opacity = "0"; }, 2600); setTimeout(function () { r.remove(); }, 3800);
    }
  }
  function toRoom(shell) {
    var box = shell.querySelector(".ca-scene"), host = shell.querySelector(".lroom"); if (box) box.remove(); if (ED) closeEditor();
    host.style.display = "";
    var title = shell.querySelector(".room-title"); if (title) title.textContent = "카타콤 · 나의 거처";
    var back = document.createElement("button"); back.type = "button"; back.textContent = "← 홀로"; back.setAttribute("data-ca-back", "");
    back.onclick = function () { back.remove(); hall(shell, "room"); };
    var t = 0, iv = setInterval(function () {
      var bar = host.querySelector(".lr-bar"); t++;
      if (bar && !bar.querySelector("[data-ca-back]") && !bar.querySelector(".lr-who")) bar.insertBefore(back, bar.firstChild);
      if (!shell.isConnected || shell.querySelector(".ca-scene") || t > 600) clearInterval(iv);
    }, 200);
  }
  function toMap(shell) {
    var btn = [].slice.call(shell.querySelectorAll(".room-actions button, .room-actions a")).filter(function (x) { return /지도/.test(x.textContent); })[0];
    if (btn) btn.click(); else { var box = shell.querySelector(".ca-scene"); if (box) box.remove(); shell.querySelector(".lroom").style.display = ""; }
  }

  /* ---------- 가구 배치 콘솔 (운영진) ---------- */
  var ED = null, WANT_ED = /[?&]cata=1(&|$)/.test(location.search);
  /* (2026-12-29) 주소의 ?cata=1 은 한 번만 쓰고 지운다 — 남아 있으면 새로고침·카타콤에 다시 들어올 때마다 배치 창이 또 열렸다 */
  function dropCataParam() { try { var u = new URL(location.href); if (u.searchParams.has("cata")) { u.searchParams.delete("cata"); history.replaceState(history.state, "", u.toString()); } } catch (e) {} }
  if (WANT_ED) dropCataParam();
  function openEditor() {
    if (!CUR || !CUR.cv.isConnected || !CUR.A) { WANT_ED = true; alert("지도에서 카타콤에 들어가면 가구 배치 콘솔이 열려요."); return; }
    if (ED) return;
    var me = CUR, A = me.A, cv = me.cv;
    var tab = "카타콤", q = "", fcat = "-1", hist = [];
    var el = document.createElement("div"); el.id = "ca-ed";
    el.innerHTML = "<div class='hd'><b>🕯 카타콤 가구 배치</b><button type='button' data-min title='접기'>–</button><button type='button' data-x title='닫기'>✕</button></div>" +
      "<div class='tabs'></div><div class='fl'><input type='search' placeholder='이름으로 찾기' data-q><select data-cat hidden></select></div><div class='pal'></div>" +
      "<div class='sel'></div>" +
      "<div class='ft'><button type='button' class='go' data-save>모두에게 저장</button><button type='button' data-undo>한 단계 되돌리기</button><button type='button' data-reload>저장된 배치로</button><button type='button' data-def>기본 배치로</button><span class='msg'></span>" +
      "<small>물건을 누르면 홀 가운데에 놓여요. 홀 위 물건을 끌어서 옮기고, 고른 물건은 방향키로 1칸(Shift 8칸), Delete 로 지울 수 있어요.</small></div>";
    document.body.appendChild(el);
    var $ = function (s) { return el.querySelector(s); }, pal = $(".pal"), selBox = $(".sel"), msg = $(".msg");
    function say(t) { msg.textContent = t; }
    var CATN = ["침대", "의자", "탁자", "조명", "장식", "벽", "깔개"];
    var catSel = $("[data-cat]"); catSel.innerHTML = "<option value='-1'>모든 종류</option>" + CATN.map(function (n, i) { return "<option value='" + i + "'>" + n + "</option>"; }).join("");
    function tabs() { $(".tabs").innerHTML = GROUPS.map(function (gname) { return "<button type='button' data-tab='" + esc(gname) + "' class='" + (gname === tab ? "on" : "") + "'>" + esc(gname) + "</button>"; }).join(""); catSel.hidden = tab !== "마이룸 가구"; }
    function thumb(f) {
      var im = f.src === "f" ? A.furn : A.props; if (!im) return "<i style='width:30px;height:30px;background:#3a1a22'></i>";
      var s = Math.min(44 / f.w, 44 / f.h, 2), src = im.src.replace(/'/g, "%27");
      return "<i style=\"width:" + Math.round(f.w * s) + "px;height:" + Math.round(f.h * s) + "px;background-image:url('" + src + "');background-size:" + Math.round(im.naturalWidth * s) + "px " + Math.round(im.naturalHeight * s) + "px;background-position:" + (-f.x * s) + "px " + (-f.y * s) + "px\"></i>";
    }
    function palette() {
      var keysL = [];
      if (tab === "마이룸 가구") RD().items.forEach(function (it, i) { if ((fcat === "-1" || it[2] === +fcat) && (!q || it[0].indexOf(q) >= 0 || String(RD().sets[it[1]] || "").indexOf(q) >= 0)) keysL.push("f:" + i); });
      else PROPS.forEach(function (p) { if (p[2] === tab && (!q || p[1].indexOf(q) >= 0)) keysL.push(p[0]); });
      pal.innerHTML = keysL.length ? keysL.map(function (k) { var f = info(k); return "<button type='button' data-add='" + esc(k) + "' title='" + esc(f.n) + "' aria-label='" + esc(f.n) + " 놓기'>" + thumb(f) + "</button>"; }).join("") : "<small style='grid-column:1/-1'>찾는 물건이 없어요.</small>";
    }
    function push() { hist.push(JSON.stringify(LAY)); if (hist.length > 60) hist.shift(); }
    function changed() { me.refreshSolid(); selPanel(); }
    function selPanel() {
      var it = ED.sel != null ? LAY[ED.sel] : null;
      if (!it) { selBox.innerHTML = "<small>홀 위의 물건을 누르면 여기서 고칠 수 있어요. 놓인 물건 " + LAY.length + "개</small>"; return; }
      var f = info(it[0]);
      selBox.innerHTML = "<div><em>" + esc(f.n) + "</em> <small>x " + Math.round(it[1]) + " · y " + Math.round(it[2]) + "</small></div><div class='r'>" +
        "<button type='button' data-fx='1' class='" + (it[3] & 1 ? "on" : "") + "'>좌우 뒤집기</button>" +
        "<button type='button' data-fx='2' class='" + (it[3] & 2 ? "on" : "") + "'>바닥에 깔기</button>" +
        "<button type='button' data-fx='4' class='" + (it[3] & 4 ? "on" : "") + "'>못 지나가게</button>" +
        "<button type='button' data-ord='1'>맨 앞으로</button><button type='button' data-dup>복제</button><button type='button' data-del>지우기</button><button type='button' data-done>다 됐어요</button></div>";
    }
    function add(k) {
      var f = info(k); if (!f) return; push();
      LAY.push([k, Math.round(CX - f.w / 2), Math.round(Math.max(4, 250 - f.h)), 0]); ED.sel = LAY.length - 1; changed();
      say("‘" + f.n + "’ 을(를) 놓았어요. 끌어서 옮겨 주세요.");
    }
    el.addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (!t) return;
      if (t.dataset.tab) { tab = t.dataset.tab; tabs(); palette(); return; }
      if (t.dataset.add) { add(t.dataset.add); return; }
      if (t.hasAttribute("data-x")) { closeEditor(); return; }
      if (t.hasAttribute("data-min")) { el.classList.toggle("min"); return; }
      var it = ED.sel != null ? LAY[ED.sel] : null;
      if (t.dataset.fx && it) { push(); it[3] = (it[3] || 0) ^ +t.dataset.fx; changed(); return; }
      if (t.dataset.ord && it) { push(); LAY.splice(ED.sel, 1); LAY.push(it); ED.sel = LAY.length - 1; changed(); return; }
      if (t.hasAttribute("data-dup") && it) { push(); var c = it.slice(); c[1] += 8; c[2] += 8; LAY.push(c); ED.sel = LAY.length - 1; changed(); return; }
      if (t.hasAttribute("data-del") && it) { push(); LAY.splice(ED.sel, 1); ED.sel = null; changed(); return; }
      if (t.hasAttribute("data-done")) { ED.sel = null; changed(); return; }
      if (t.hasAttribute("data-undo")) { if (!hist.length) { say("되돌릴 것이 없어요."); return; } LAY = JSON.parse(hist.pop()); ED.sel = null; changed(); return; }
      if (t.hasAttribute("data-def")) { if (!confirm("처음 기본 배치로 바꿀까요? (저장하기 전까지는 나만 보여요)")) return; push(); LAY = DEF.map(function (x) { return x.slice(); }); ED.sel = null; changed(); say("기본 배치로 바꿨어요. [모두에게 저장]을 눌러야 모두에게 보여요."); return; }
      if (t.hasAttribute("data-reload")) { push(); layout().then(function () { ED.sel = null; changed(); say("저장된 배치를 불러왔어요."); }); return; }
      if (t.hasAttribute("data-save")) { save(); return; }
    });
    $("[data-q]").addEventListener("input", function (e) { q = e.target.value.trim(); palette(); });
    catSel.addEventListener("change", function () { fcat = catSel.value; palette(); });
    async function save() {
      say("저장하는 중…");
      try {
        var n = await naru(), S = await n.auth.session();
        if (!S) { say("관리자 로그인 화면으로 이동해요… (로그인 뒤 다시 [모두에게 저장]을 눌러 주세요)"); await n.auth.signIn({ collections: ["site", "maplayout"] }); return; }
        var items = LAY.filter(okItem).map(function (x) { return [x[0], Math.round(x[1]), Math.round(x[2]), (x[3] || 0) & 7]; });
        await S.collection("maplayout").set("catacomb", { v: 1, items: items, at: Date.now() });
        say("모두에게 저장했어요 ✔ (" + items.length + "개) 다른 사람은 카타콤에 다시 들어오면 보여요.");
      } catch (x) { say("⚠ " + (x && x.message || "저장하지 못했어요")); }
    }
    /* 콘솔 끌어서 옮기기 */
    var hd = $(".hd");
    hd.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button")) return; e.preventDefault();
      var r = el.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top;
      function mv(ev) { el.style.left = Math.max(0, Math.min(innerWidth - 60, ev.clientX - ox)) + "px"; el.style.top = Math.max(0, Math.min(innerHeight - 30, ev.clientY - oy)) + "px"; el.style.right = "auto"; }
      function up() { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); }
      addEventListener("pointermove", mv); addEventListener("pointerup", up);
    });
    /* 홀 위에서 고르기·끌기 */
    function pt(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }
    function hit(x, y) {
      var order = LAY.map(function (it, i) { var f = info(it[0]); return { i: i, f: f, z: f ? (((it[3] & 2) || f.flat) ? -1e4 + i : it[2] + f.h) : -1e9 }; }).filter(function (o) { return o.f; });
      order.sort(function (a, b) { return b.z - a.z; });
      for (var k = 0; k < order.length; k++) { var it = LAY[order[k].i], f = order[k].f; if (x >= it[1] && x <= it[1] + f.w && y >= it[2] && y <= it[2] + f.h) return order[k].i; }
      return null;
    }
    var drag = null;
    function down(e) {
      var p = pt(e), i = hit(p[0], p[1]);
      ED.sel = i; changed(); if (i == null) return;
      e.preventDefault(); e.stopPropagation(); push();
      drag = { i: i, dx: p[0] - LAY[i][1], dy: p[1] - LAY[i][2], moved: false }; try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    }
    function move(e) {
      var p = pt(e);
      if (!drag) { cv.style.cursor = hit(p[0], p[1]) != null ? "grab" : ""; return; }
      var it = LAY[drag.i]; it[1] = Math.round(p[0] - drag.dx); it[2] = Math.round(p[1] - drag.dy); drag.moved = true; cv.style.cursor = "grabbing";
    }
    function up() { if (drag) { if (!drag.moved) hist.pop(); drag = null; cv.style.cursor = ""; changed(); } }
    cv.addEventListener("pointerdown", down, true); cv.addEventListener("pointermove", move); cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    ED = {
      cur: me, sel: null, el: el,
      draw: function (g) {
        g.save(); g.setLineDash([2, 2]); g.lineWidth = 1;
        LAY.forEach(function (it, i) { var f = info(it[0]); if (!f) return; g.strokeStyle = i === ED.sel ? "#ffe27a" : "rgba(255,180,200,.28)"; g.strokeRect(Math.round(it[1]) + .5, Math.round(it[2]) + .5, f.w - 1, f.h - 1); });
        g.restore();
      },
      key: function (e) {
        var it = LAY[ED.sel]; if (!it) return false;
        var s = e.shiftKey ? 8 : 1, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
        if (m) { e.preventDefault(); push(); it[1] += m[0]; it[2] += m[1]; selPanel(); return true; }
        if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); push(); LAY.splice(ED.sel, 1); ED.sel = null; changed(); return true; }
        if (e.key === "Escape") { ED.sel = null; changed(); return true; }
        return false;
      },
      off: function () { cv.removeEventListener("pointerdown", down, true); cv.removeEventListener("pointermove", move); cv.removeEventListener("pointerup", up); cv.removeEventListener("pointercancel", up); cv.style.cursor = ""; }
    };
    if (me.say) me.say("<b>가구 배치 중</b> — 통로·관·출구는 배치가 끝날 때까지 잠겨 있어요.", 6000);
    tabs(); palette(); selPanel();
    if (!A.props) say("⚠ 소품 그림(catacomb_props.png)이 아직 없어요. 관리 콘솔 [마이룸 그림]의 '카타콤 홀 소품' 칸에서 올려 주세요.");
  }
  function closeEditor() { WANT_ED = false; dropCataParam(); if (!ED) return; ED.off(); ED.el.remove(); ED = null; layout().then(function () { if (CUR && CUR.refreshSolid) CUR.refreshSolid(); }); }

  /* ---------- 카타콤에 들어가면 홀부터 ---------- */
  function scan() {
    document.querySelectorAll(".room-shell.lroom-on:not([data-ca])").forEach(function (sh) {
      var t = sh.querySelector(".room-title"); if (!t || t.textContent.indexOf("카타콤") < 0 || !sh.querySelector(".lroom")) return;
      sh.setAttribute("data-ca", "1");
      if (window.__caGoRoom) { window.__caGoRoom = 0; toRoom(sh); return; }   /* (2027-01-02) [🏠 내 방으로] → 카타콤 홀 없이 거처 */
      hall(sh, "map");
    });
  }
  function boot() { if (!document.body) return setTimeout(boot, 200); scan(); new MutationObserver(scan).observe(document.body, { childList: true, subtree: true }); }
  boot();
  window.LibidoCatacomb = { edit: openEditor, hall: hall };
})();
