/* (2027-01-01) 새 버그문의 알림 — 운영진(나루 관리자 로그인)에게만.
   · 1분마다 서버(queries/bug.js alert)에 「마지막으로 목록을 본 뒤 올라온 글」을 묻는다. 운영진이 아니면 처음 한 번 거절당하고 그 뒤로는 묻지 않는다
   · 새 글이 있으면 [버그문의] 버튼에 빨간 숫자, 탭 제목에 (🐞N), 오른쪽 위에 알림 카드 (누르면 글 목록이 열림)
   · 버그문의 창에서 [글 목록]을 열면 다 본 것으로 적는다 (mutations/bug.js seen) */
(function () {
  "use strict";
  if (window.LibidoBugNoti) return;
  var SDK = "https://sdk.naru.pub/sdk/1.2.0/naru.js", EVERY = 60000;
  var adm = null, off = false, shown = 0, timer = 0, title0 = null;
  var css = document.createElement("style");
  css.textContent = ".bg-b{position:relative}.bgn-c{position:absolute;top:-7px;right:-7px;min-width:17px;height:17px;padding:0 4px;box-sizing:border-box;border-radius:9px;background:#d4232b;color:#fff;font:bold 11px/17px sans-serif;text-align:center;pointer-events:none}" +
    "#bgn-t{position:fixed;top:14px;right:14px;z-index:2147482500;max-width:320px;background:#1a1014;border:1px solid #d4232b;box-shadow:0 6px 22px #000c;color:#e8d0b5;font:13px/1.45 'Nanum Myeongjo',serif;padding:10px 12px;cursor:pointer;animation:bgnIn .25s ease-out}" +
    "#bgn-t b{color:#ffb0b0}#bgn-t .l{font:11px/1.4 sans-serif;color:#a08a78;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#bgn-t .x{position:absolute;top:2px;right:6px;background:none;border:0;color:#a08a78;font-size:16px;cursor:pointer}" +
    "@keyframes bgnIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}";
  document.head.appendChild(css);

  function session() {
    if (adm) return Promise.resolve(adm);
    return import(SDK).then(function (m) { return m.createNaru({ site: "444" }).auth.session(); })
      .then(function (a) { if (a && a.query && a.mutate) return (adm = a); off = true; return null; }, function () { off = true; return null; });
  }
  function badge(n) {
    var b = document.querySelector(".bg-b"); if (!b) return;
    var c = b.querySelector(".bgn-c");
    if (!n) { if (c) c.remove(); return; }
    if (!c) { c = document.createElement("span"); c.className = "bgn-c"; b.appendChild(c); }
    c.textContent = n > 99 ? "99+" : String(n);
  }
  function setTitle(n) {
    if (title0 === null) title0 = document.title.replace(/^\(🐞\d+\+?\)\s*/, "");
    document.title = n ? "(🐞" + n + ") " + title0 : title0;
  }
  function openList() {
    var b = document.querySelector(".bg-b"); if (!b) return;
    b.click();
    setTimeout(function () { var t = document.querySelector('#bgm .tabs .b[data-t="l"]'); if (t) t.click(); }, 50);
  }
  function card(r) {
    var old = document.getElementById("bgn-t"); if (old) old.remove();
    var d = document.createElement("div"); d.id = "bgn-t"; d.setAttribute("role", "status");
    var h = document.createElement("div"); h.innerHTML = "🐞 <b>새 버그문의 " + r.n + "개</b> — 눌러서 보기"; d.appendChild(h);
    (r.last || []).slice(0, 3).forEach(function (x) {
      var l = document.createElement("div"); l.className = "l";
      l.textContent = (x.secret ? "🔒 " : "") + (x.nick ? x.nick + ": " : "") + x.head; d.appendChild(l);
    });
    var x = document.createElement("button"); x.className = "x"; x.type = "button"; x.textContent = "×"; x.setAttribute("aria-label", "닫기");
    x.onclick = function (e) { e.stopPropagation(); d.remove(); }; d.appendChild(x);
    d.onclick = function () { d.remove(); openList(); };
    document.body.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.remove(); }, 20000);
  }
  function apply(r) {
    var n = Number(r && r.n) || 0;
    badge(n); setTitle(n);
    if (n > shown) card(r);
    shown = n;
  }
  function check() {
    if (off) return;
    session().then(function (a) {
      if (!a) return;
      return a.query("bug:alert", {}).then(apply, function (e) { if (e && e.code === "ACCESS_DENIED") { off = true; clearInterval(timer); } });
    });
  }
  function seen() {
    if (off || !adm) return;
    adm.mutate("bug:seen", {}).then(function () { apply({ n: 0 }); var t = document.getElementById("bgn-t"); if (t) t.remove(); }, function () {});
  }
  /* 버그문의 창의 [글 목록]을 열면 다 본 것으로 */
  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest && e.target.closest('#bgm .tabs .b[data-t="l"]');
    if (t && shown) seen();
  }, true);
  setTimeout(function () { check(); timer = setInterval(check, EVERY); }, 6000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) check(); });
  window.LibidoBugNoti = { check: check };
})();
