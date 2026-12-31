/* (2026-12-31) 1:1 메시지 수정 (Claude)
   - 1:1 대화 화면에서 내가 보낸 말풍선 왼쪽에 작은 글씨 「수정」 (마우스를 올리면 보이고, 휴대폰은 늘 흐리게 보인다)
   - 내 말풍선을 우클릭해도 「수정」이 뜬다
   - 누르면 말풍선이 입력칸으로 바뀐다 · Enter 저장 · Shift+Enter 줄바꿈 · Esc 취소
   - 고친 메시지는 시각 옆에 (수정됨) · 상대 화면도 5초 안에 고친 글로 바뀐다 (서버 pmedit:state)
   - 서버: mutations/pmedit.js edit (내가 보낸 1:1 메시지만) · queries/pmedit.js state · migrations/0147 (chat.edited)
   모두에게 켜져 있다 (끄기: 주소에 ?pe=0) */
(function () {
  "use strict";
  /* (2026-12-31) 운영자 요청으로 모두에게 켬다 · 주소에 ?pe=0 을 붙이면 꺼진다 */
  var on = true; try { on = !/[?&]pe=0/.test(location.search); } catch (e) {}
  if (!on || window.__pmedit) return; window.__pmedit = 1;
  function B() { return window.__LIBIDO_BOOT || {}; }
  function $(s, r) { return (r || document).querySelector(s); }
  function toast(m) { var t = document.getElementById("toast"); if (!t) return; t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove("show"); }, 2400); }
  var css = document.createElement("style");
  css.textContent =
    "#log .pmb.mine .pmline{position:relative}" +
    "#log .pe-ed{position:absolute;right:100%;bottom:0;margin-right:4px;white-space:nowrap;background:none;border:0;padding:0 2px;margin:0;font-family:inherit;font-size:11px;line-height:1.2;color:var(--dim,#998);cursor:pointer;opacity:0;transition:opacity .12s}" +
    "#log .pmb.mine:hover .pe-ed,#log .pe-ed:focus-visible{opacity:.85}#log .pe-ed:hover{color:#fbebcf;text-decoration:underline}" +
    "@media (hover:none){#log .pe-ed{opacity:.55}}" +
    "#log .pe-mk{display:block;text-align:right;color:var(--dim,#998);font-size:10px}" +
    "#log .pe-box{display:flex;flex-direction:column;align-items:flex-end;gap:3px;min-width:12em;max-width:100%}" +
    "#log .pe-box textarea{box-sizing:border-box;width:100%;min-width:12em;resize:none;overflow:hidden;padding:7px 10px;border-radius:14px 3px 14px 14px;border:1px solid #c9a45c;background:#4a1a27;color:#f1e6d6;font:inherit;line-height:1.45;outline:none}" +
    "#log .pe-act{font-size:11px;color:var(--dim,#998)}#log .pe-act button{background:none;border:0;padding:0 3px;font-family:inherit;font-size:inherit;color:#e9c98c;cursor:pointer}#log .pe-act button:hover{text-decoration:underline}#log .pe-act button[disabled]{opacity:.5}" +
    ".pe-menu{position:fixed;z-index:2147483000;min-width:84px;padding:3px;background:#1d1219;border:1px solid #6b4450;box-shadow:0 6px 18px #000a}" +
    ".pe-menu button{display:block;width:100%;text-align:left;background:none;border:0;padding:6px 12px;font-family:inherit;font-size:13px;color:#f1e6d6;cursor:pointer}.pe-menu button:hover{background:#3a2230}";
  document.head.appendChild(css);

  var log = null, ST = { peer: null, rows: null, t: 0 }, editing = null, busy = false;
  function peer() { var r = $("#pm-list .pmrow.on"); return r ? r.getAttribute("data-peer") : null; }
  function inPM() { var c = document.getElementById("chat"); return !!(c && c.classList.contains("pmC") && peer()); }
  function msgs() { return log ? [].slice.call(log.querySelectorAll(".pmmsg")) : []; }

  /* 서버의 메시지 번호를 화면 말풍선에 붙인다 (뒤에서부터 맞춘다 — 둘 다 최근 100개) */
  function load(force) {
    var p = peer(); if (!p || busy) return Promise.resolve();
    /* (2026-12-31) 새 말풍선이 생기면(말풍선 수·마지막 글이 바뀜) 기억한 번호를 버리고 다시 묻는다 — 예전에는 4초 안에 보낸 새 메시지가 윗 메시지 번호·고친 글로 바뀌었다 */
    if (!force && ST.peer === p && Date.now() - ST.t < 4000 && ST.sig === sig()) { apply(); return Promise.resolve(); }
    var b = B(); if (!b.naru) return Promise.resolve();
    busy = true;
    return b.naru.query("pmedit:state", { token: b.token, to: p }).then(function (rows) {
      busy = false; if (peer() !== p) return;
      ST = { peer: p, rows: (rows || []).slice().reverse(), t: Date.now(), sig: sig() }; apply();
    }, function () { busy = false; });
  }
  function sig() { var ms = msgs(), l = ms[ms.length - 1], bb = l && $(".pmbub", l); return ms.length + "|" + (bb ? bb.textContent : ""); }
  function apply() {
    var rows = ST.rows; if (!rows || ST.peer !== peer()) return;
    var ms = msgs(), me = String((B().player || {}).member || ""), n = Math.min(ms.length, rows.length);
    for (var i = 1; i <= n; i++) {
      var m = ms[ms.length - i], r = rows[rows.length - i];
      if ((String(r.a) === me) !== m.classList.contains("mine")) break;   /* 순서가 어긋나면 멈춘다 (다음에 다시) */
      var bb0 = $(".pmbub", m);
      if (!r.e && r.t != null && bb0 && m !== editing && bb0.textContent.trim() !== String(r.t).trim()) { ST.t = 0; break; }   /* 글이 다르면 어긋난 것 — 번호를 붙이지 않고 다음에 다시 */
      m.setAttribute("data-pe-id", r.id);
      if (r.e && m !== editing) {
        var bub = $(".pmbub", m), tm = $(".pmtm", m);
        if (bub && bub.textContent !== r.t) bub.textContent = r.t;
        if (tm && !$(".pe-mk", tm)) { var k = document.createElement("span"); k.className = "pe-mk"; k.textContent = "(수정됨)"; tm.appendChild(k); }
      }
    }
  }
  function deco() {
    if (!inPM()) return;
    log.querySelectorAll(".pmb.mine:not(.pe-on)").forEach(function (m) {
      var line = $(".pmline", m); if (!line) return;
      var b = document.createElement("button"); b.type = "button"; b.className = "pe-ed"; b.textContent = "수정"; b.title = "이 메시지 고치기";
      line.appendChild(b); m.classList.add("pe-on");
    });
  }

  function start(m) {
    if (!m || editing) return;
    var go = function () {
      var id = m.getAttribute("data-pe-id"); if (!id) { toast("잠시 후 다시 눌러 주세요."); return; }
      var bub = $(".pmbub", m); if (!bub) return;
      editing = m; var old = bub.textContent;
      var box = document.createElement("div"); box.className = "pe-box";
      box.innerHTML = "<textarea rows='1' maxlength='300'></textarea><div class='pe-act'><button type='button' data-s>저장</button>·<button type='button' data-c>취소</button></div>";
      var ta = $("textarea", box); ta.value = old;
      bub.style.display = "none"; bub.parentNode.insertBefore(box, bub);
      var ed = $(".pe-ed", m); if (ed) ed.style.display = "none";
      var fit = function () { ta.style.height = "auto"; ta.style.height = Math.min(160, ta.scrollHeight + 2) + "px"; };
      fit(); ta.addEventListener("input", fit); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
      var done = function () { box.remove(); bub.style.display = ""; if (ed) ed.style.display = ""; editing = null; };
      var save = function () {
        var v = ta.value.trim(); if (!v) { toast("내용을 입력해 주세요."); return; }
        if (v === old) { done(); return; }
        var sb = $("[data-s]", box); sb.disabled = true; sb.textContent = "저장 중…";
        var b = B(); b.naru.mutate("pmedit:edit", { token: b.token, id: Number(id), text: v }).then(function (r) {
          bub.textContent = (r && r.text) || v; done();
          var tm = $(".pmtm", m); if (tm && !$(".pe-mk", tm)) { var k = document.createElement("span"); k.className = "pe-mk"; k.textContent = "(수정됨)"; tm.appendChild(k); }
          if (ST.rows) ST.rows.forEach(function (x) { if (String(x.id) === String(id)) { x.e = 1; x.t = bub.textContent; } });
        }, function (e) { sb.disabled = false; sb.textContent = "저장"; toast((e && e.message) || "고치지 못했어요."); });
      };
      $("[data-s]", box).onclick = save; $("[data-c]", box).onclick = done;
      ta.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); save(); }
        else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); done(); }
      });
    };
    if (m.getAttribute("data-pe-id")) go(); else load(true).then(go);
  }

  /* (2026-12-31) 운영자 요청: 1:1 대화를 처음 열면 「우클릭하면 수정」 안내 카드를 계정마다 한 번만 (plus.js guide "pmedit" · 서버 pm_tip)
     다른 안내 카드가 떠 있어 못 띄운 때는 본 것으로 치지 않고 다음에 다시 해 본다 */
  var tipDone = false, tipBusy = false;
  function tip() {
    if (tipDone || tipBusy || !inPM() || editing || !window.LibidoPlus || !window.LibidoPlus.guide) return;
    var b = B(); if (!b.naru) return; tipBusy = true;
    b.naru.query("pmedit:tip", { token: b.token }).then(function (r) {
      if (r && r.seen) { tipDone = true; return; }
      if (!inPM()) return;
      window.LibidoPlus.guide("pmedit", true);
      var shown = [].some.call(document.querySelectorAll("h4"), function (h) { return h.textContent.indexOf("1:1 메시지 고치기") >= 0 && h.offsetParent; });
      if (!shown) return;
      tipDone = true;
      return b.naru.mutate("pmedit:tipSeen", { token: b.token });
    }).catch(function () {}).then(function () { tipBusy = false; });
  }

  var menu = null;
  function closeMenu() { if (menu) { menu.remove(); menu = null; } }
  function openMenu(m, x, y) {
    closeMenu(); menu = document.createElement("div"); menu.className = "pe-menu";
    menu.innerHTML = "<button type='button' data-ed>수정</button><button type='button' data-cp>복사</button>";
    document.body.appendChild(menu);
    var w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = Math.min(x, innerWidth - w - 6) + "px"; menu.style.top = Math.min(y, innerHeight - h - 6) + "px";
    menu.onclick = function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-ed")) start(m);
      else { var t = ($(".pmbub", m) || {}).textContent || ""; try { navigator.clipboard.writeText(t); toast("복사했어요."); } catch (x2) {} }
      closeMenu();
    };
  }
  document.addEventListener("pointerdown", function (e) { if (menu && !menu.contains(e.target)) closeMenu(); }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });

  (function wait() {
    log = document.getElementById("log"); if (!log || !B().naru) return setTimeout(wait, 400);
    log.addEventListener("click", function (e) { var b = e.target.closest(".pe-ed"); if (b) { e.stopPropagation(); start(b.closest(".pmmsg")); } });
    log.addEventListener("contextmenu", function (e) {
      if (!inPM()) return; var m = e.target.closest(".pmb.mine"); if (!m || !e.target.closest(".pmbub")) return;
      e.preventDefault(); openMenu(m, e.clientX, e.clientY);
    });
    var tmo = 0;
    new MutationObserver(function () { clearTimeout(tmo); tmo = setTimeout(function () { deco(); if (inPM()) load(false); }, 120); }).observe(log, { childList: true, subtree: true });
    setInterval(function () { if (inPM() && !document.hidden && !editing) load(true); }, 5000);
    setInterval(tip, 1500);
  })();
})();
