/* 화면 배치 손보기
   1) 채팅창(#chat): 위 손잡이를 끌면 안의 내용·테두리까지 한 덩어리로 옮겨지고, 아래 가장자리는 세로, 왼쪽 위 모서리는 가로·세로로 늘린다 (글자 크기는 그대로).
      채팅창은 늘 맨 위 레이어. [최소화]를 누르면 브로치 도트(game/ui/chat_brooch.png)로 바뀌고, 브로치는 끌어서 옮길 수 있으며 누르면 창이 다시 열린다. [제자리]를 누르면 원래 자리로 돌아간다. 위치·크기는 이 브라우저에 기억.
   2) 날씨칸(#weather): 메인 화면(게시판)과 상점에서만 보이고, 다른 메뉴(지도·가방·의뢰소·우편함 등)에서는 숨긴다. */
(function () {
  "use strict";
  var KEY = "libido_chat_win", MKEY = "libido_chat_min", ZTOP = 2147480000;
  var css = document.createElement("style");
  css.textContent =
    "#chat .cw-bar{display:flex;align-items:center;gap:6px;margin:-4px -4px 6px;padding:3px 6px;background:#1f070c;border-bottom:1px solid #4e4548;cursor:move;user-select:none;touch-action:none;font-size:12px;color:#cbac95}" +
    "#chat .cw-bar span{flex:1 1 0;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#chat .cw-bar button{font:inherit;font-size:11px;color:#fbebcf;background:#23191c;border:1px solid #665d5f;padding:1px 7px;cursor:pointer;flex:none;white-space:nowrap}" +
    /* (2026-12-31) 창이 좁을 때 제목·단추 글자가 세로로 한 글자씩 꺾이지 않게 — 제목은 …로 줄이고, 아주 좁으면 단추는 줄을 바꿔 내려간다 */
    "#chat .cw-bar{flex-wrap:wrap;row-gap:4px}#chat .cw-bar button *{white-space:nowrap}" +
    "#chat .cw-bar button:hover{border-color:#f8b74c}#chat .cw-bar button[hidden]{display:none}" +
    "#chat .cw-rs{position:absolute;left:0;right:0;bottom:0;height:8px;cursor:ns-resize;touch-action:none;z-index:5}" +
    "#chat .cw-rs::after{content:'';position:absolute;left:50%;bottom:2px;width:36px;height:3px;margin-left:-18px;border-top:1px solid #a88a76;border-bottom:1px solid #a88a76;opacity:.6}" +
    "#chat .cw-rc{position:absolute;left:0;top:0;width:22px;height:22px;cursor:nwse-resize;touch-action:none;z-index:6;" +
    "background:linear-gradient(315deg,transparent 0 45%,#a88a76 45% 52%,transparent 52% 64%,#a88a76 64% 71%,transparent 71% 83%,#a88a76 83% 90%,transparent 90%)}" +
    "#chat .cw-bar{padding-left:22px!important}" +
    "#chat .cw-rc:hover{filter:brightness(1.5)}" +
    "#chat{position:relative;z-index:" + ZTOP + "}" +
    "#chat.cw-float{position:fixed!important;margin:0!important;box-sizing:border-box!important;max-height:none!important;max-width:none!important;box-shadow:0 10px 30px #000c;z-index:" + ZTOP + "!important}" +
    "#chat.cw-min{display:none!important}" +
    "#cw-mini{position:fixed;z-index:" + ZTOP + ";width:52px;height:64px;padding:0;margin:0;border:0;background:url(/game/ui/chat_brooch.png) center/100% 100% no-repeat;image-rendering:pixelated;cursor:grab;touch-action:none;filter:drop-shadow(0 3px 4px #000c)}" +
    "#cw-mini:hover{filter:drop-shadow(0 0 6px #f8b74c99) drop-shadow(0 3px 4px #000c)}#cw-mini.drag{cursor:grabbing}#cw-mini[hidden]{display:none}" +
    "#cw-mini:focus-visible{outline:2px solid #ffe2a0;outline-offset:3px}" +
    "html.lw-noweather #weather{display:none!important}" +
    /* 최소화 아이콘은 오른쪽 아래 모서리에 고정 */
    "#cw-mini{left:auto!important;top:auto!important;right:14px!important;bottom:14px!important;cursor:pointer}" +
    /* 메인 화면이 아닐 때(기록·제작 등 다른 창이 열려 있을 때)는 다른 UI 뒤로 */
    "html.cw-low #chat,html.cw-low #chat.cw-float,html.cw-low #cw-mini{z-index:90!important}html.cw-low #panel:not([hidden]){position:relative;z-index:95}";
  document.head.appendChild(css);

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function save(v) { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch (e) {} }
  function clampBox(v) {
    var W = window.innerWidth, H = window.innerHeight;
    v.w = Math.max(220, Math.min(W - 8, v.w)); v.h = Math.max(160, Math.min(H - 8, v.h));
    v.x = Math.max(0, Math.min(W - 60, v.x)); v.y = Math.max(0, Math.min(H - 40, v.y));
    return v;
  }
  function float(el, v) {
    v = clampBox(v);
    if (!el.classList.contains("cw-float")) delete el.dataset.lfrSig;
    el.classList.add("cw-float");
    el.style.left = v.x + "px"; el.style.top = v.y + "px"; el.style.width = v.w + "px"; el.style.height = v.h + "px";
    var d = el.querySelector("[data-cw=dock]"); if (d) d.hidden = false;
  }
  function dock(el) {
    el.classList.remove("cw-float"); ["left", "top", "width", "height"].forEach(function (k) { el.style[k] = ""; });
    var d = el.querySelector("[data-cw=dock]"); if (d) d.hidden = true; save(null);
    delete el.dataset.lfrSig;  /* 테두리 편집 값(크기)을 다시 입히게 */
  }
  function cur(el) { var r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }

  function setup() {
    var el = document.getElementById("chat"); if (!el || el.querySelector(".cw-bar")) return;
    var bar = document.createElement("div"); bar.className = "cw-bar";
    bar.innerHTML = "<span>⠿ 채팅 · 끌어서 옮기기</span><button type='button' data-cw='dock' hidden>제자리</button><button type='button' data-cw='min' title='작은 브로치로 접기'>최소화</button>";
    el.insertBefore(bar, el.firstChild);
    var rs = document.createElement("div"); rs.className = "cw-rs"; rs.title = "끌어서 세로 길이 바꾸기"; el.appendChild(rs);
    var rc = document.createElement("div"); rc.className = "cw-rc"; rc.title = "왼쪽 위 모서리를 끌어서 가로·세로 크기 바꾸기"; el.appendChild(rc);
    bar.querySelector("[data-cw=dock]").addEventListener("click", function (e) { e.stopPropagation(); dock(el); });
    bar.querySelector("[data-cw=min]").addEventListener("click", function (e) { e.stopPropagation(); minimize(el, true); });
    /* 옮기기 */
    bar.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button")) return; e.preventDefault();
      var s = cur(el), sx = e.clientX, sy = e.clientY; float(el, s); bar.setPointerCapture(e.pointerId);
      function mv(ev) { float(el, { x: s.x + ev.clientX - sx, y: s.y + ev.clientY - sy, w: s.w, h: s.h }); }
      function up() { bar.removeEventListener("pointermove", mv); bar.removeEventListener("pointerup", up); save(cur(el)); }
      bar.addEventListener("pointermove", mv); bar.addEventListener("pointerup", up);
    });
    /* 세로로 늘리기 (늘리면 떠 있는 창이 되어 맨 위로) */
    rs.addEventListener("pointerdown", function (e) {
      e.preventDefault(); e.stopPropagation();
      var s = cur(el), sy = e.clientY; float(el, s); rs.setPointerCapture(e.pointerId);
      function mv(ev) { float(el, { x: s.x, y: s.y, w: s.w, h: s.h + ev.clientY - sy }); }
      function up() { rs.removeEventListener("pointermove", mv); rs.removeEventListener("pointerup", up); save(cur(el)); }
      rs.addEventListener("pointermove", mv); rs.addEventListener("pointerup", up);
    });
    /* 왼쪽 위 모서리로 가로·세로 함께 늘리기 (오른쪽 아래 끝은 그대로) */
    rc.addEventListener("pointerdown", function (e) {
      e.preventDefault(); e.stopPropagation();
      var s = cur(el), sx = e.clientX, sy = e.clientY; float(el, s); s = cur(el); rc.setPointerCapture(e.pointerId);
      function mv(ev) {
        var w = Math.max(220, Math.min(s.x + s.w, s.w - (ev.clientX - sx))), h = Math.max(160, Math.min(s.y + s.h, s.h - (ev.clientY - sy)));
        float(el, { x: s.x + s.w - w, y: s.y + s.h - h, w: w, h: h });
      }
      function up() { rc.removeEventListener("pointermove", mv); rc.removeEventListener("pointerup", up); save(cur(el)); }
      rc.addEventListener("pointermove", mv); rc.addEventListener("pointerup", up);
    });
    var v = load(); if (v) float(el, v);
    var m = loadMin(); if (m && m.on) minimize(el, false, m);
  }
  /* ---- 최소화: 창을 숨기고 브로치 도트만 남긴다 (끌어서 옮기기 · 누르면 다시 열기) ---- */
  function loadMin() { try { return JSON.parse(localStorage.getItem(MKEY) || "null"); } catch (e) { return null; } }
  function saveMin(v) { try { localStorage.setItem(MKEY, JSON.stringify(v)); } catch (e) {} }
  function clampMini(x, y) { return { x: Math.max(0, Math.min(window.innerWidth - 52, x)), y: Math.max(0, Math.min(window.innerHeight - 64, y)) }; }
  function miniEl(el) {
    var b = document.getElementById("cw-mini"); if (b) return b;
    b = document.createElement("button"); b.type = "button"; b.id = "cw-mini"; b.hidden = true;
    b.title = "채팅창 열기"; b.setAttribute("aria-label", "채팅창 열기");
    document.body.appendChild(b);
    b.addEventListener("pointerdown", function (e) {
      e.preventDefault(); var sx = e.clientX, sy = e.clientY, ox = b.offsetLeft, oy = b.offsetTop, moved = false;
      b.setPointerCapture(e.pointerId);
      function mv(ev) {
        return; b.classList.add("drag"); var q = clampMini(ox + ev.clientX - sx, oy + ev.clientY - sy); b.style.left = q.x + "px"; b.style.top = q.y + "px";
      }
      function up() {
        b.removeEventListener("pointermove", mv); b.removeEventListener("pointerup", up); b.classList.remove("drag");
        if (moved) saveMin({ on: 1, x: b.offsetLeft, y: b.offsetTop }); else restore(document.getElementById("chat"));
      }
      b.addEventListener("pointermove", mv); b.addEventListener("pointerup", up);
    });
    b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); restore(document.getElementById("chat")); } });
    return b;
  }
  function minimize(el, focus, pos) {
    if (!el) return; var b = miniEl(el), old = loadMin();
    var at = pos && pos.x != null ? pos : (old && old.x != null ? old : null);
    at = { x: window.innerWidth - 66, y: window.innerHeight - 78 };
    at = clampMini(at.x, at.y);
    el.classList.add("cw-min"); b.style.left = at.x + "px"; b.style.top = at.y + "px"; b.hidden = false;
    saveMin({ on: 1, x: at.x, y: at.y }); if (focus) b.focus();
  }
  function restore(el) {
    var b = document.getElementById("cw-mini"); if (b) b.hidden = true;
    if (el) el.classList.remove("cw-min");
    var m = loadMin() || {}; m.on = 0; saveMin(m);
    var inp = el && el.querySelector("#cin"); if (inp) inp.focus();
  }
  window.addEventListener("resize", function () { var b = document.getElementById("cw-mini"); if (b && !b.hidden) { var q = clampMini(b.offsetLeft, b.offsetTop); b.style.left = q.x + "px"; b.style.top = q.y + "px"; } });
  window.addEventListener("resize", function () { var el = document.getElementById("chat"); if (el && el.classList.contains("cw-float")) { float(el, cur(el)); save(cur(el)); } });

  /* 날씨칸: 메인 화면(#panel 이 숨겨진 게시판)과 상점에서만 */
  function weather() {
    var panel = document.getElementById("panel"), on = document.querySelector("#menu .mbtn.on");
    var main = !panel || panel.hidden || getComputedStyle(panel).display === "none";
    var shop = on && on.getAttribute("data-m") === "상점";
    document.documentElement.classList.toggle("lw-noweather", !(main || shop));
    /* 레이어: 메인 화면이고 떠 있는 창(제작·기록·관계도 등)이 없을 때만 맨 위 */
    var over = false, kids = document.body.children;
    for (var i = 0; i < kids.length && !over; i++) {
      var k = kids[i]; if (k.id === "chat" || k.id === "cw-mini" || k.id === "tm-err" || k.tagName === "SCRIPT" || k.tagName === "STYLE") continue;
      var cs = getComputedStyle(k); if (cs.display === "none" || cs.visibility === "hidden" || (cs.position !== "fixed" && cs.position !== "absolute")) continue;
      if ((parseInt(cs.zIndex, 10) || 0) >= 100 && k.offsetWidth > 200 && k.offsetHeight > 150) over = true;
    }
    document.documentElement.classList.toggle("cw-low", !main || over);
  }
  function boot() {
    if (!document.body) return setTimeout(boot, 200);
    setup(); weather();
    new MutationObserver(function () { setup(); weather(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class"] });
  }
  boot();
})();
