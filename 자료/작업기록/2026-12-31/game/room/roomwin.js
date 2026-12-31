/* 마이룸 창 위치 — 성당(성당 안·사제관·기도실)과 카타콤 방 창의 위치·너비를 따로 정한다.
   - 정한 값은 나루 컬렉션 maplayout 의 roomwin 문서 { chapel:{x,y,w}, catacomb:{x,y,w}, ext:{성당 겉 배경}, cext:{카타콤 겉 배경} } (겉 배경 = s,x,y,o,b,r) 에 저장되어 모든 접속자에게 적용된다.
   - x·y: 원래 자리에서 옮긴 거리(px, +는 오른쪽·아래), w: 창 너비(px, 0이면 원래대로).
   - 넓은 화면(가로 900px 이상)에서만 적용된다. 휴대폰에서는 언제나 원래대로.
   - 주소 끝에 ?roomwin=1 을 붙이면(예: app.html?roomwin=1) 위치를 바꾸는 창이 열린다. */
(function () {
  "use strict";
  var SDK = "https://sdk.naru.pub/sdk/1.1.0/naru.js", naruP = null;
  function naru() { return naruP || (naruP = import(SDK).then(function (m) { return m.createNaru({ site: "444" }); })); }
  var KINDS = { chapel: "성당", catacomb: "카타콤" };
  var EXT0 = { s: 0, x: 50, y: 50, o: 30, b: 4, r: 0 };
  var SAVED = { chapel: { x: 0, y: 0, w: 0 }, catacomb: { x: 0, y: 0, w: 0 }, ext: EXT0, cext: EXT0 }, CUR = JSON.parse(JSON.stringify(SAVED));
  var EXTKEY = { chapel: "ext", catacomb: "cext" }, CAURL = "";
  function num(v, lo, hi) { v = Math.round(Number(v) || 0); return Math.max(lo, Math.min(hi, v)); }
  function clean(o) { o = o || {}; return { x: num(o.x, -800, 800), y: num(o.y, -600, 600), w: num(o.w, 0, 1600) }; }
  /* 성당 겉 배경: s 그림 너비(px, 0=꽉 채우기) · x/y 위치(%) · o 불투명도(%) · b 흐림(px) · r 반복(1/0) */
  function cleanExt(o) { o = o || {}; return { s: num(o.s, 0, 3000), x: num(o.x == null ? 50 : o.x, 0, 100), y: num(o.y == null ? 50 : o.y, 0, 100), o: num(o.o == null ? 30 : o.o, 0, 100), b: num(o.b == null ? 4 : o.b, 0, 30), r: o.r ? 1 : 0 }; }
  /* 겉 배경 값 → CSS 변수 (성당: --ext-*, church.js 가 씀 / 카타콤: --cext-*, 아래 CSS 가 씀) */
  function applyExt() {
    var h = document.documentElement.style;
    [["ext", "--ext-"], ["cext", "--cext-"]].forEach(function (k) {
      var e = CUR[k[0]], p = k[1];
      h.setProperty(p + "size", e.s ? e.s + "px auto" : "cover"); h.setProperty(p + "pos", e.x + "% " + e.y + "%");
      h.setProperty(p + "rep", e.r ? "repeat" : "no-repeat"); h.setProperty(p + "op", String(e.o / 100)); h.setProperty(p + "blur", e.b + "px");
    });
  }

  var st = document.createElement("style");
  st.textContent = "@media (min-width:900px){.lr-ov>.lr-win.lroom{width:min(var(--rw-vw,720px),100%)!important;max-width:100%!important}}" +
    "@media (min-width:900px){html.rw-on .room-shell.lroom-on{transform:translate(var(--rw-x,0px),var(--rw-y,0px))}" +
    "html.rw-w .room-shell.lroom-on{width:min(var(--rw-w),100%)!important;max-width:min(var(--rw-w),100%)!important}}" +
    ".rw-noscroll{scrollbar-width:none!important;-ms-overflow-style:none!important}.rw-noscroll::-webkit-scrollbar{display:none!important;width:0!important;height:0!important}" +
    /* 카타콤 방에 있는 동안 방 창 바깥에 카타콤 겉 배경 (관리 콘솔 [마이룸 그림] → 카타콤 겉 배경) */
    "html.ca-out #panel{position:relative;overflow:hidden;isolation:isolate}" +
    "html.ca-out #panel::before{content:'';position:absolute;inset:-24px;z-index:-1;pointer-events:none;background-image:var(--ca-ext);background-size:var(--cext-size,cover);background-position:var(--cext-pos,50% 50%);background-repeat:var(--cext-rep,no-repeat);opacity:var(--cext-op,.3);filter:blur(var(--cext-blur,4px))}";
  document.head.appendChild(st);

  /* 지금 보이는 방 창이 성당 쪽인지 카타콤 쪽인지 */
  function kindNow() {
    var sh = document.querySelector(".room-shell.lroom-on"); if (!sh || !sh.isConnected || sh.closest("[hidden]")) return null;
    /* (2026-12-31) 남의 방(pvplus.js 가 가운데 칸에 여는 「○○님의 방」)은 제목 줄이 없어서 카타콤으로 잡혀 작아졌다 — 두 방 중 더 넓게 정한 쪽 크기로 */
    if (sh.hasAttribute("data-pv-room")) return (CUR.chapel.w || 0) >= (CUR.catacomb.w || 0) ? "chapel" : "catacomb";
    var t = sh.querySelector(".room-title"); return t && t.textContent.indexOf("성당") >= 0 ? "chapel" : "catacomb";
  }
  /* 방 창이 보이는 동안 그 바깥(창을 담은 칸들)에 생기는 스크롤 막대를 숨긴다 */
  var NOSCROLL = [];
  function noScroll(sh) {
    var want = [];
    for (var el = sh; el && el !== document.body; el = el.parentElement) { if (el !== sh) want.push(el); }
    NOSCROLL.forEach(function (el) { if (want.indexOf(el) < 0) el.classList.remove("rw-noscroll"); });
    want.forEach(function (el) { el.classList.add("rw-noscroll"); });
    NOSCROLL = want;
  }
  function apply() {
    applyExt();
    var k = kindNow(), h = document.documentElement;
    /* (2026-12-31) 운영자 요청: 남의 방(놀러 가기 창 .lr-win)도 내 마이룸과 같은 너비로 — 예전에는 720px 로 고정돼서 작아 보였다 */
    var vw = Math.max(CUR.chapel.w || 0, CUR.catacomb.w || 0);
    if (vw) { if (h.style.getPropertyValue("--rw-vw") !== vw + "px") h.style.setProperty("--rw-vw", vw + "px"); } else h.style.removeProperty("--rw-vw");
    noScroll(k ? document.querySelector(".room-shell.lroom-on") : null);
    h.classList.toggle("ca-out", k === "catacomb" && !!CAURL);
    if (!k) { h.classList.remove("rw-on", "rw-w"); return; }
    var v = CUR[k];
    h.style.setProperty("--rw-x", v.x + "px"); h.style.setProperty("--rw-y", v.y + "px");
    h.classList.toggle("rw-on", !!(v.x || v.y));
    if (v.w) h.style.setProperty("--rw-w", v.w + "px");
    h.classList.toggle("rw-w", !!v.w);
    if (ui) ui.now(k);
  }
  setInterval(apply, 300);
  naru().then(function (n) { return n.collection("maplayout").get("roomassets"); }).then(function (d) {
    CAURL = (d && d.data && d.data.catacombbg) || "";
    if (CAURL) document.documentElement.style.setProperty("--ca-ext", "url(\"" + CAURL.replace(/"/g, "%22") + "\")");
    apply(); if (ui) ui.draw();
  }).catch(function () {});
  naru().then(function (n) { return n.collection("maplayout").get("roomwin"); }).then(function (d) {
    var o = (d && d.data) || {}; SAVED = { chapel: clean(o.chapel), catacomb: clean(o.catacomb), ext: cleanExt(o.ext), cext: cleanExt(o.cext) };
    if (!ui || !ui.dirty) CUR = JSON.parse(JSON.stringify(SAVED));
    apply(); if (ui) ui.draw();
  }).catch(function () {});

  /* ---------- 위치 바꾸는 창 (?roomwin=1) ---------- */
  var ui = null;
  function build() {
    if (!document.body) return setTimeout(build, 200);
    var css = document.createElement("style");
    css.textContent =
      "#rw-box{position:fixed;right:12px;top:12px;z-index:100000;width:310px;max-height:94vh;overflow:auto;background:#120a10f4;color:#f3e4c8;border:2px solid #d6b36a;border-radius:10px;padding:12px;font:13px/1.5 sans-serif;box-shadow:0 8px 24px #000d}" +
      "#rw-box h4{margin:-12px -12px 8px;padding:8px 12px;font-size:15px;color:#ffd98c;background:#2a1520;border-bottom:1px solid #6a4a2a;border-radius:8px 8px 0 0;cursor:move;user-select:none;touch-action:none;display:flex;align-items:center;gap:8px}#rw-box h4 span{flex:1}#rw-box h4 button{font-size:11px;padding:2px 7px}#rw-box.fold>*:not(h4){display:none!important}#rw-box.fold h4{margin-bottom:-12px;border-radius:8px}#rw-box .tip{margin:0 0 8px;color:#cdbfa6;font-size:12px}" +
      "#rw-box .tabs{display:flex;gap:6px;margin-bottom:8px}#rw-box .tabs button{flex:1}" +
      "#rw-box button{padding:4px 8px;border:1px solid #d6b36a;background:#3a1d28;color:#fff1d2;border-radius:4px;cursor:pointer;font:12px sans-serif}" +
      "#rw-box .tabs button[aria-pressed=true]{background:#7a1f33;border-color:#ffd98c}" +
      "#rw-box label{display:grid;grid-template-columns:62px 1fr 58px;gap:6px;align-items:center;margin:6px 0}" +
      "#rw-box input[type=range]{width:100%}#rw-box input[type=number]{width:58px;background:#07040a;color:#f3e4c8;border:1px solid #6a5a3a;border-radius:4px;padding:2px 3px;font:12px monospace}" +
      "#rw-box .pad{display:grid;grid-template-columns:repeat(3,36px);gap:3px;justify-content:center;margin:8px 0}#rw-box .pad button{padding:5px 0;font-size:14px}" +
      "#rw-box .acts button{margin:4px 4px 0 0}#rw-box .save{background:#1f4a2c;border-color:#8fe0a0}" +
      "#rw-box .msg{display:block;margin-top:6px;color:#9fe3a0;min-height:1.5em}#rw-box .now{font-size:12px;color:#7fe3ff}" +
      "#rw-box h5{margin:12px 0 2px;padding-top:10px;border-top:1px solid #4a3a2a;font-size:14px;color:#ffd98c}#rw-box .chk{display:flex;gap:6px;grid-template-columns:none}#rw-box .acts{margin-top:10px}" +
      "@media (min-width:900px){html.rw-edit .room-shell.lroom-on{outline:3px dashed #7fe3ff!important;outline-offset:4px}}";
    document.head.appendChild(css);
    document.documentElement.classList.add("rw-edit");
    var box = document.createElement("div"); box.id = "rw-box";
    box.innerHTML = "<h4 data-drag title='끌어서 옮기기'><span>⠿ 마이룸 창 위치</span><button type='button' data-a='fold'>접기</button></h4>" +
      "<p class='tip'>성당과 카타콤 창을 따로 정해요. 지도에서 성당이나 카타콤에 들어가면 그 창이 파란 점선으로 보이고, 여기서 바꾸는 대로 바로 움직여요. 넓은 화면(가로 900px 이상)에만 적용돼요.</p>" +
      "<div class='tabs'><button type='button' data-k='chapel'>성당</button><button type='button' data-k='catacomb'>카타콤</button></div>" +
      "<span class='now' data-now></span>" +
      "<label>가로<input type='range' min='-600' max='600' step='1' data-f='x'><input type='number' data-n='x'></label>" +
      "<label>세로<input type='range' min='-400' max='400' step='1' data-f='y'><input type='number' data-n='y'></label>" +
      "<label>너비<input type='range' min='0' max='1400' step='10' data-f='w'><input type='number' data-n='w'></label>" +
      "<p class='tip' style='margin:0'>너비 0 = 원래 너비. 화살표 버튼은 10px씩. 키보드는 Alt+방향키 10px, Shift+방향키 50px (그냥 방향키는 캐릭터가 걸어요).</p>" +
      "<div class='pad'><span></span><button type='button' data-d='0,-10'>▲</button><span></span><button type='button' data-d='-10,0'>◀</button><button type='button' data-a='zero' title='이 창을 원래 자리로'>↺</button><button type='button' data-d='10,0'>▶</button><span></span><button type='button' data-d='0,10'>▼</button><span></span></div>" +
      "<h5 data-exth>성당 겉 배경</h5><p class='tip' style='margin:0 0 4px' data-extp></p>" +
      "<label>크기<input type='range' min='0' max='2000' step='10' data-e='s'><input type='number' data-en='s'></label>" +
      "<p class='tip' style='margin:-2px 0 4px'>크기 = 그림 너비(px). 0이면 화면을 꽉 채워요(그림보다 크게 늘어나면 흐릿해져요). 성당 외벽 그림은 576px이에요.</p>" +
      "<label>가로 위치<input type='range' min='0' max='100' data-e='x'><input type='number' data-en='x'></label>" +
      "<label>세로 위치<input type='range' min='0' max='100' data-e='y'><input type='number' data-en='y'></label>" +
      "<label>불투명도<input type='range' min='0' max='100' data-e='o'><input type='number' data-en='o'></label>" +
      "<label>흐림<input type='range' min='0' max='30' data-e='b'><input type='number' data-en='b'></label>" +
      "<label class='chk'><input type='checkbox' data-e='r'> 작으면 반복해서 채우기</label>" +
      "<div class='acts'><button type='button' class='save' data-a='save'>모두에게 저장</button><button type='button' data-a='undo'>저장된 값으로</button><button type='button' data-a='close'>닫기</button></div>" +
      "<span class='msg' data-msg></span><span data-who style='color:#9a8f7c;font-size:11px'></span>";
    document.body.appendChild(box);
    var sel = "chapel", lastK = null, msg = box.querySelector("[data-msg]");
    /* 제목 줄을 끌어 창을 옮긴다 (위치는 이 브라우저에 기억) */
    function place(x, y) {
      var w = box.offsetWidth, h = box.querySelector("h4").offsetHeight;
      x = Math.max(0, Math.min(innerWidth - Math.min(w, 80), x)); y = Math.max(0, Math.min(innerHeight - h, y));
      box.style.left = x + "px"; box.style.top = y + "px"; box.style.right = "auto"; box.style.maxHeight = Math.max(120, innerHeight - y - 8) + "px";
      return [x, y];
    }
    try { var saved = JSON.parse(localStorage.getItem("rw_box_pos") || "null"); if (saved) { place(saved[0], saved[1]); if (saved[2]) box.classList.add("fold"); } } catch (e) {}
    function remember() { try { var r = box.getBoundingClientRect(); localStorage.setItem("rw_box_pos", JSON.stringify([r.left, r.top, box.classList.contains("fold") ? 1 : 0])); } catch (e) {} }
    var head = box.querySelector("[data-drag]"), dr = null;
    head.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button")) return;
      var r = box.getBoundingClientRect(); dr = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      try { head.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault();
    });
    head.addEventListener("pointermove", function (e) { if (dr) place(e.clientX - dr.dx, e.clientY - dr.dy); });
    function stop() { if (dr) { dr = null; remember(); } }
    head.addEventListener("pointerup", stop); head.addEventListener("pointercancel", stop);
    window.addEventListener("resize", function () { var r = box.getBoundingClientRect(); place(r.left, r.top); });
    function say(t) { msg.textContent = t; }
    ui = {
      dirty: false,
      draw: function () {
        box.querySelectorAll(".tabs button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.k === sel)); });
        var v = CUR[sel];
        ["x", "y", "w"].forEach(function (f) { var r = box.querySelector("[data-f='" + f + "']"), n = box.querySelector("[data-n='" + f + "']"); if (document.activeElement !== n) n.value = v[f]; r.value = v[f]; });
        var e = CUR[EXTKEY[sel]]; box.querySelector("[data-exth]").textContent = KINDS[sel] + " 겉 배경";
        box.querySelector("[data-extp]").textContent = sel === "chapel" ? "성당 안·사제관·기도실에서 방 창 바깥에 깔리는 그림이에요. 성당에 들어가 있으면 바꾸는 대로 바로 보여요." : "카타콤 방에서 방 창 바깥에 깔리는 그림이에요. 관리 콘솔 [마이룸 그림] → 카타콤 겉 배경에 그림을 올려야 보여요." + (CAURL ? "" : " (아직 그림이 없어요)");
        ["s", "x", "y", "o", "b"].forEach(function (f) { var r = box.querySelector("[data-e='" + f + "']"), n = box.querySelector("[data-en='" + f + "']"); if (document.activeElement !== n) n.value = e[f]; r.value = e[f]; }); box.querySelector("[data-e='r']").checked = !!e.r;
      },
      now: function (k) { if (k && k !== lastK) { lastK = k; sel = k; ui.draw(); } var el = box.querySelector("[data-now]"); el.textContent = k ? "지금 보이는 창: " + KINDS[k] + (k !== sel ? " (위에서 " + KINDS[k] + "을 골라야 이 창이 움직여요)" : "") : "지금은 방 창이 안 보여요. 지도에서 성당이나 카타콤에 들어가 주세요."; }
    };
    function set(f, val) { var v = CUR[sel]; v[f] = f === "w" ? num(val, 0, 1600) : num(val, f === "x" ? -800 : -600, f === "x" ? 800 : 600); ui.dirty = true; ui.draw(); apply(); say(KINDS[sel] + " 창 · 가로 " + v.x + " · 세로 " + v.y + " · 너비 " + (v.w || "원래대로")); }
    function setExt(f, val) { var key = EXTKEY[sel], e = CUR[key]; if (f === "r") e.r = val ? 1 : 0; else { e[f] = val; CUR[key] = cleanExt(e); } ui.dirty = true; ui.draw(); apply(); e = CUR[key];
      say(KINDS[sel] + " 겉 배경 · 크기 " + (e.s ? e.s + "px" : "꽉 채우기") + " · 위치 " + e.x + "%/" + e.y + "% · 불투명도 " + e.o + "% · 흐림 " + e.b + "px" + (e.r ? " · 반복" : "")); }
    box.addEventListener("input", function (e) { var t = e.target; if (t.dataset.f) set(t.dataset.f, t.value); if (t.dataset.e) setExt(t.dataset.e, t.type === "checkbox" ? t.checked : t.value); });
    box.addEventListener("change", function (e) { var t = e.target; if (t.dataset.n) { set(t.dataset.n, t.value); t.blur(); } if (t.dataset.en) { setExt(t.dataset.en, t.value); t.blur(); } });
    box.addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (!t) return;
      if (t.dataset.k) { sel = t.dataset.k; ui.draw(); apply(); return; }
      if (t.dataset.d) { var p = t.dataset.d.split(","); var v = CUR[sel]; set("x", v.x + +p[0]); set("y", v.y + +p[1]); return; }
      var a = t.dataset.a;
      if (a === "zero") { CUR[sel] = { x: 0, y: 0, w: 0 }; ui.dirty = true; ui.draw(); apply(); say(KINDS[sel] + " 창을 원래 자리로 돌렸어요 (저장해야 모두에게 적용돼요)"); }
      if (a === "undo") { CUR = JSON.parse(JSON.stringify(SAVED)); ui.dirty = false; ui.draw(); apply(); say("모두에게 저장된 값으로 되돌렸어요"); }
      if (a === "close") { if (/[?&]roomwin=1(&|$)/.test(location.search)) { location.href = location.href.replace(/([?&])roomwin=1&?/, "$1").replace(/[?&]$/, ""); return; } box.remove(); css.remove(); document.documentElement.classList.remove("rw-edit"); ui = null; return; }
      if (a === "save") save();
      if (a === "fold") { box.classList.toggle("fold"); t.textContent = box.classList.contains("fold") ? "펴기" : "접기"; remember(); }
    });
    document.addEventListener("keydown", function (e) {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      var k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k || !e.altKey && !e.shiftKey) return;
      e.preventDefault(); e.stopImmediatePropagation(); var n = e.shiftKey ? 50 : 10, v = CUR[sel]; set("x", v.x + k[0] * n); set("y", v.y + k[1] * n);
    }, true);
    async function save() {
      say("저장하는 중…");
      try {
        var n = await naru(), A = await n.auth.session();
        if (!A) { say("관리자 로그인 화면으로 이동해요… (로그인 뒤 다시 [모두에게 저장]을 눌러 주세요)"); await n.auth.signIn({ collections: ["site", "maplayout"] }); return; }
        var data = { chapel: clean(CUR.chapel), catacomb: clean(CUR.catacomb), ext: cleanExt(CUR.ext), cext: cleanExt(CUR.cext) };
        await A.collection("maplayout").set("roomwin", data);
        SAVED = JSON.parse(JSON.stringify(data)); ui.dirty = false; say("모두에게 저장했어요 ✔ 다른 사람도 새로고침하면 보여요");
      } catch (e) { say("⚠ " + (e && e.message ? e.message : e) + " — 관리자 로그아웃 후 다시 로그인하면 될 수 있어요."); }
    }
    naru().then(function (n) { return n.auth.session(); }).then(function (A) { box.querySelector("[data-who]").textContent = A ? "관리자로 로그인되어 있어요." : "[모두에게 저장]을 누르면 관리자 로그인을 먼저 해요."; }).catch(function () {});
    var k0 = kindNow(); if (k0) sel = k0;
    if (box.classList.contains("fold")) box.querySelector("[data-a='fold']").textContent = "펴기";
    ui.draw(); apply();
  }
  /* ?roomwin=1 로 들어오면 바로 열고, 관리자 배너의 [실시간 홈페이지 편집]을 눌러도 이 창이 열린다.
     예전 [실시간 홈페이지 편집](나루 사이트 관리 /admin/)은 배너에 [나루 사이트 관리]로 따로 남긴다. */
  if (/[?&]roomwin=1(&|$)/.test(location.search)) build();
  function openConsole() { var b = document.getElementById("rw-box"); if (!b) build(); else { b.classList.remove("fold"); var f = b.querySelector("[data-a='fold']"); if (f) f.textContent = "접기"; } }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("#libido-owner-banner a[href='/admin/']:not([data-rw-keep])"); if (!a) return;
    e.preventDefault(); e.stopPropagation(); openConsole();
  }, true);
  function fixBanner() {
    var bar = document.getElementById("libido-owner-banner"); if (!bar) return;
    var a = bar.querySelector("a[href='/admin/']:not([data-rw-keep])"); if (!a || bar.querySelector("[data-rw-keep]")) return;
    a.title = "마이룸 창 위치·겉 배경을 바꾸는 편집 콘솔을 열어요";
    var k = document.createElement("a"); k.href = "https://naru.pub/"; k.target = "_blank"; k.textContent = "나루 사이트 관리"; k.setAttribute("data-rw-keep", "");
    k.style.cssText = a.style.cssText; a.parentNode.insertBefore(k, a.nextSibling);
  }
  var fb = setInterval(function () { fixBanner(); if (document.querySelector("#libido-owner-banner [data-rw-keep]")) clearInterval(fb); }, 500);
  setTimeout(function () { clearInterval(fb); }, 20000);
})();
