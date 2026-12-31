/* (2026-12-31) 운영진이 제작 책에서 바꾼 아이템 이름을 거래·상점·거래소·우편·의뢰·알림 같은 다른 화면에도 똑같이 보이게 한다.
   · 이름 목록은 제작 책(game/craft.js)의 LibidoCraft.names() = {원래 이름: 바꾼 이름} (maplayout 의 craftedit 문서)
   · 화면 글자만 바꾼다 — 서버·가방 기록·거래에 보내는 값은 원래 이름 그대로라 안전하다
   · 한 번에 한 번만 바꿔서(정규식 한 번) 「A→B, B→C」 같은 이름이 줄줄이 바뀌지 않게 한다
   · 건드리지 않는 곳: 입력칸·글 상자, 채팅 기록(#log · 사람이 쓴 말), 이미 바꾼 이름을 쓰는 제작 책(#cb-ov)·가방(#bag-root)·숲 탐험(#lx)
   · 끄기: 주소 뒤에 ?in=0 */
(function () {
  if (window.LibidoItemName) return;
  try { if (/[?&]in=0/.test(location.search)) return; } catch (e) {}
  var MAP = {}, RE = null, DONE = new WeakMap();
  var SKIP = "#cb-ov,#bag-root,#lx,#log,input,textarea,select,script,style,[contenteditable],[contenteditable] *";
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function build() {
    var m = {};
    try { m = (window.LibidoCraft && window.LibidoCraft.names && window.LibidoCraft.names()) || {}; } catch (e) { m = {}; }
    var ks = Object.keys(m).filter(function (k) { return k && m[k]; }).sort(function (a, b) { return b.length - a.length; });
    var sig = ks.map(function (k) { return k + "=" + m[k]; }).join("|");
    if (sig === build.sig) return false;
    build.sig = sig; MAP = m; RE = ks.length ? new RegExp(ks.map(esc).join("|"), "g") : null;
    return true;
  }
  function skip(el) { try { return !el || (el.closest && el.closest(SKIP)); } catch (e) { return true; } }
  function fix(t) {
    var v = t.nodeValue;
    if (!v || !RE || DONE.get(t) === v) return;
    RE.lastIndex = 0;
    if (!RE.test(v)) return;
    if (skip(t.parentElement)) return;
    RE.lastIndex = 0;
    var nv = v.replace(RE, function (k) { return MAP[k] || k; });
    DONE.set(t, nv);
    if (nv !== v) t.nodeValue = nv;
  }
  function walk(root) {
    if (!RE || !root) return;
    if (root.nodeType === 3) { fix(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1 && skip(root)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(fix);
  }
  var Q = [], T = 0;
  function flush() { T = 0; var q = Q; Q = []; q.forEach(walk); }
  function push(n) { Q.push(n); if (!T) T = setTimeout(flush, 30); }
  function all() { if (build() || RE) walk(document.body); }
  function start() {
    build(); walk(document.body);
    new MutationObserver(function (ms) {
      if (!RE) return;
      ms.forEach(function (m) {
        if (m.type === "characterData") push(m.target);
        else for (var i = 0; i < m.addedNodes.length; i++) push(m.addedNodes[i]);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    window.addEventListener("libido-craftedit", function () { if (build()) walk(document.body); });
    var k = 0, iv = setInterval(function () { if (build()) walk(document.body); if (++k > 20) clearInterval(iv); }, 1500);
  }
  window.LibidoItemName = { refresh: all, map: function () { return MAP; } };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
