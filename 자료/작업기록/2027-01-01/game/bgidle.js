/* 뒤에 있을 때 쉬기 (2027-01-01) — 알트탭으로 다른 게임(사이퍼즈 등)을 하는 동안 리비도가 컴퓨터를 덜 쓰게 한다.
   리비도 창이 아닌 곳을 보고 있으면(다른 프로그램을 누름 · 창을 내림 · 다른 탭) 1.5초 뒤부터:
   · 그림을 그리는 반복(requestAnimationFrame — 광장·성당·지도·날씨·커서 등)을 초당 60번 → 5번으로 줄이고,
     3초 뒤부터는 아예 그리지 않는다 (그래픽카드를 전혀 안 쓰게 — 같은 그래픽카드를 쓰는 게임이 멈칫하지 않게). 돌아오면 그 자리부터 다시 그린다
   · CSS 움직임(숨쉬기·반짝임 등)을 멈춘다
   · (2027-01-01) 소리 장치(AudioContext)도 닫아 둔다 — 한 번 누른 뒤로 소리가 없어도 윈도우 소리 통로를 계속 열어 두고 있었다.
     1:1 알림 소리는 그대로 난다(울릴 때 잠깐 열었다가 3초 뒤 다시 닫음). 돌아오면 다시 연다
   실시간 연결·채팅·자리 알림(타이머)은 그대로라서 다른 사람에게는 계속 그 자리에 있는 것으로 보인다.
   리비도 창을 다시 누르면 바로 원래대로. 끄기: 주소에 ?bgidle=0 */
(function () {
  "use strict";
  if (window.__bgidle || /[?&]bgidle=0/.test(location.search) || !window.requestAnimationFrame) return;
  window.__bgidle = true;
  var RAF = window.requestAnimationFrame.bind(window), CAF = window.cancelAnimationFrame.bind(window);
  var FRAME = 200, DELAY = 1500, DEEP = 3000, bgAt = 0, bg = false, offAt = 0, seq = 0, Q = {}, qn = 0, qt = 0, REAL = {};
  function away() {
    if (document.hidden) return true;
    var a = document.activeElement;
    if (a && a.tagName === "IFRAME") return false;   /* 페이지 안의 작은 창(iframe)을 누른 것은 리비도를 보는 중 */
    try { return !document.hasFocus(); } catch (e) { return false; }
  }
  function flush() {
    qt = 0; var q = Q; Q = {}; qn = 0;
    Object.keys(q).forEach(function (id) { var cb = q[id]; REAL[id] = RAF(function (t) { delete REAL[id]; cb(t); }); });
  }
  window.requestAnimationFrame = function (cb) {
    var id = ++seq;
    if (!bg) { REAL[id] = RAF(function (t) { delete REAL[id]; cb(t); }); return id; }
    Q[id] = cb; qn++; if (!qt && Date.now() - bgAt < DEEP) qt = setTimeout(flush, FRAME);   /* 3초가 지나면 타이머 없이 모아 두기만 (돌아올 때 한 번에) */
    return id;
  };
  window.cancelAnimationFrame = function (id) {
    if (Q[id]) { delete Q[id]; return; }
    if (REAL[id] != null) { CAF(REAL[id]); delete REAL[id]; return; }
    CAF(id);
  };
  /* 소리 장치 모아 두기 */
  var ACS = [];
  ["AudioContext", "webkitAudioContext"].forEach(function (k) {
    var O = window[k]; if (!O || O.__bg) return;
    var W = function () { var a = new (Function.prototype.bind.apply(O, [null].concat([].slice.call(arguments))))(); ACS.push({ a: a, on: 0 }); return a; };
    W.prototype = O.prototype; W.__bg = 1; try { Object.setPrototypeOf(W, O); } catch (e) {}
    window[k] = W;
  });
  function audio() {
    var now = Date.now();
    ACS.forEach(function (x) {
      var a = x.a; if (a.state === "closed") return;
      if (!bg) { if (x.mine && a.state === "suspended") { x.mine = 0; a.resume().catch(function () {}); } x.on = 0; return; }
      if (a.state !== "running") { x.on = 0; return; }
      if (!x.on) x.on = now;
      if (now - x.on >= 3000) { x.mine = 1; x.on = 0; a.suspend().catch(function () {}); }
    });
  }
  var css = document.createElement("style");
  css.textContent = "html.bg-idle *,html.bg-idle *::before,html.bg-idle *::after{animation-play-state:paused!important}";
  (document.head || document.documentElement).appendChild(css);
  function set(v) {
    if (v === bg) return; bg = v; bgAt = v ? Date.now() : 0;
    document.documentElement.classList.toggle("bg-idle", v);
    if (!v && (qt || qn)) { clearTimeout(qt); flush(); }   /* 돌아오면 밀린 그림을 바로 */
    audio();
  }
  function check() {
    if (!away()) { offAt = 0; set(false); return; }
    if (!offAt) offAt = Date.now();
    if (Date.now() - offAt >= DELAY) set(true);
  }
  window.addEventListener("blur", function () { offAt = offAt || Date.now(); setTimeout(check, DELAY + 50); });
  window.addEventListener("focus", check);
  document.addEventListener("visibilitychange", check);
  ["pointerdown", "keydown", "mousemove"].forEach(function (e) { window.addEventListener(e, function () { if (bg) check(); }, { passive: true, capture: true }); });
  setInterval(function () { check(); audio(); }, 1000);
  window.LibidoBgIdle = { on: function () { return bg; } };
})();
