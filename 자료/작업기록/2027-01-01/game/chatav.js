(function () {
(function(){var s=document.createElement("style");s.textContent="#log .sys.lgsys{color:#ffd970!important;text-shadow:0 0 6px #ffb84088;font-weight:700}";document.head.appendChild(s);})();
/* 채팅 프로필 사진 (2026-12-04) — app.html 은 그대로 두고 채팅창(#chat)에 덧칠한다.
   - 전체 탭: 서버의 전체 채팅(chatav:feed)을 불러와 [얼굴 · 이름 · 직업 · 시각 / 내용] 줄로 보여 준다 (5초마다 새로 고침)
   - 1:1 탭: 대화 상대 목록과 말풍선마다 얼굴을 붙인다 (chatav:avatars)
   얼굴은 LibidoAvatar.face(아바타) — 아바타가 없으면 이름 첫 글자 */
(function wait() {
  var b = window.__LIBIDO_BOOT;
  if (!b || !b.naru || !b.player || !document.getElementById("log")) return setTimeout(wait, 300);
  start();
})();
function start() {
  "use strict";
  var B = window.__LIBIDO_BOOT, log = document.getElementById("log"), pml = document.getElementById("pm-list");
  var ME = String(B.player && B.player.member), AV = {}, ASK = {}, busy = false, lastKey = "", mine = false;
  function myAv() { return B.player && B.player.avatar; }
  var css = document.createElement("style");
  css.textContent =
    "#chat .cav{width:24px;height:24px;flex:none;border-radius:50%;overflow:hidden;background:#2a1d33;border:1px solid var(--gold,#c9a45c);display:inline-grid;place-items:center;font-size:11px;color:var(--gold,#c9a45c)}" +
    "#chat .cav img{width:100%;height:100%;object-fit:cover;image-rendering:pixelated}" +
    "#log .cmsg{display:flex;gap:7px;align-items:flex-start;margin:0 0 5px}#log .cmsg>div{flex:1;min-width:0;word-break:break-word}" +
    "#log .cmsg .cav,#log .cmsg b,#log .pmb:not(.mine) .cav,#log .pmb:not(.mine) .pmnm{cursor:pointer}#log .cmsg b:hover,#log .pmb .pmnm:hover{text-decoration:underline}#log .cmsg b{color:#fbebcf}#log .cmsg small{color:var(--dim,#998);font-size:10px;margin-left:4px}" +
    /* 1:1 메신저: 목록 화면 / 대화 화면 (‹ 뒤로가기) */
    "#chat.pmL #log,#chat.pmL .inp{display:none!important}#chat.pmL #pm-list{flex:1;max-height:none!important;border-bottom:0}#chat.pmC #pm-list{display:none!important}" +
    "#pmbar{display:none;align-items:center;gap:6px;margin-top:7px;padding:4px 2px 6px;border-bottom:1px solid var(--line,#3a2a3a)}#chat.pmC #pmbar{display:flex}" +
    "#pmbar button{background:none;border:0;color:var(--gold,#c9a45c);font:700 22px/1 sans-serif;padding:0 8px 2px 2px;cursor:pointer}#pmbar b{color:#fbebcf;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#chat.pmC #log .pmhead{display:none}" +
    "#log .pmmsg.pmb{display:flex;gap:8px;align-items:flex-start;background:none;padding:0;margin:0 0 10px;border-radius:0}#log .pmmsg.pmb.mine{justify-content:flex-end;margin-left:0}" +
    "#log .pmb .cav{width:34px;height:34px;font-size:14px}#log .pmb div{margin:0}" +
    "#log .pmcol{min-width:0;max-width:80%;display:flex;flex-direction:column;align-items:flex-start}#log .pmb.mine .pmcol{align-items:flex-end}" +
    "#log .pmnm{font-size:12px;color:#fbebcf;margin:1px 0 3px}#log .pmline{display:flex;align-items:flex-end;gap:5px;max-width:100%}#log .pmb.mine .pmline{flex-direction:row-reverse}" +
    "#log .pmbub{display:inline-block;flex:0 1 auto;min-width:3em;padding:7px 11px;border-radius:3px 14px 14px 14px;background:#2b2131;color:#f1e6d6;word-break:break-word;white-space:pre-wrap;line-height:1.45}" +
    "#log .pmb.mine .pmbub{border-radius:14px 3px 14px 14px;background:#6b2436}#log .pmtm{flex:none;font-size:10px;color:var(--dim,#998);white-space:nowrap}" +
    "#log .pmb:not(.mine) .cav,#log .pmnm,#pmbar b,#pm-list .pmrow .av{cursor:pointer}#log .pmb:not(.mine) .cav:hover,#pm-list .pmrow .av:hover{box-shadow:0 0 0 2px var(--gold,#c9a45c)}#pmbar b:hover,#log .pmnm:hover{text-decoration:underline}";
  document.head.appendChild(css);
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function face(raw) { try { return raw && window.LibidoAvatar ? window.LibidoAvatar.face(raw) : ""; } catch (e) { return ""; } }
  function avHtml(id, nick) {
    var u = face(AV[id]) || (id === ME ? face(myAv()) : "");
    return "<span class='cav' data-cav-id='" + esc(id) + "'>" + (u ? "<img alt='' src='" + u + "'>" : esc(String(nick || "?").charAt(0))) + "</span>";
  }
  function fmt(ts) { var d = new Date(+ts || 0); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
  function q(name, arg) { arg = arg || {}; arg.token = B.token; return B.naru.query(name, arg); }
  /* 모르는 사람 아바타를 한꺼번에 묻고, 받으면 화면의 얼굴만 바꾼다 */
  function need(ids) {
    ids = ids.filter(function (i, n) { return i && !(i in AV) && !ASK[i] && ids.indexOf(i) === n; });
    if (!ids.length) return;
    ids.forEach(function (i) { ASK[i] = 1; });
    q("chatav:avatars", { ids: ids }).then(function (o) {
      /* (2026-12-23) 서버가 응답 크기 때문에 빼고 보낸 사람은 다음에 다시 묻는다 */
      o = o || {}; ids.forEach(function (i) { if (Object.prototype.hasOwnProperty.call(o, i)) AV[i] = o[i] || null; else delete ASK[i]; });
      document.querySelectorAll("#chat [data-cav-id]").forEach(function (el) {
        var id = el.getAttribute("data-cav-id"); if (ids.indexOf(id) < 0) return;
        var u = face(AV[id]); if (u) { el.classList.remove("cav-wait"); el.innerHTML = "<img alt='' src='" + u + "' style='width:100%;height:100%;object-fit:cover;image-rendering:pixelated'>"; }
      });
    }).catch(function () { ids.forEach(function (i) { delete ASK[i]; }); });
  }
  function onAll() { var t = document.getElementById("t2"); return t && t.classList.contains("on"); }
  /* 전체 탭 */
  /* (2027-01-01) 실시간(game/live.js)으로 온 말 — 나루 목록에 같은 말이 들어올 때까지 붙여 보여 준다 */
  var LQ = [], LROWS = [], lqN = 0, lastLoad = 0, JOB = {};
  function merge(rows) {
    LQ = LQ.filter(function (x) { return Date.now() - x.at < 60000 && !rows.some(function (r) { return String(r.a) === x.a && r.text === x.text && Math.abs(Number(r.ts) - x.ts) < 20000; }); });
    return LQ.slice().reverse().concat(rows).sort(function (a, b) { return Number(b.ts) - Number(a.ts); }).slice(0, 50);
  }
  if (window.LibidoLive) window.LibidoLive.onChat(function (x) { x.id = "L" + (++lqN); x.at = Date.now(); LQ.push(x); if (onAll() && lastLoad) renderAll(LROWS); });
  function renderAll(rows) {
    LROWS = rows || []; rows = merge(LROWS).reverse();
    rows.forEach(function (r) { if (r.a && r.a !== "sys" && r.avatar) AV[String(r.a)] = r.avatar; if (r.a && r.a !== "sys" && r.job) JOB[String(r.a)] = r.job; });
    var key = rows.length ? rows[rows.length - 1].id + ":" + rows.length : "0";
    /* (2027-01-01) 채팅에는 그림이 안 온다 — 처음 보는 사람 것만 한 번 받아 새로고침할 때까지 쓴다. 못 받은 그림은 다음 번에 다시 묻는다 */
    if (key === lastKey && log.querySelector("[data-cav-all]")) { need(rows.filter(function (r) { return r.a && r.a !== "sys"; }).map(function (r) { return String(r.a); })); return; }
    lastKey = key;
    var atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
    var h = "<div class='sys' data-cav-all>전체 채팅 – 서버에 가입한 모든 유저가 볼 수 있습니다.</div>";
    rows.forEach(function (r) {
      if (r.a === "sys") { h += "<div class='sys" + (/^[✨🌹]/.test(r.text || "") ? " lgsys" : "") + "'>" + esc(r.text) + "</div>"; return; }   /* (2026-12-29) 전설 알림은 금빛 */
      var id = String(r.a), nick = r.nick || "이름없는 자";
      h += "<div class='cmsg" + (r.a === "sys" ? "" : "") + "'>" + avHtml(id, nick) + "<div><b>" + ((window.__LGWEAR && (window.__LGWEAR[id] || []).indexOf("crown") >= 0) ? "<span title='밤의 왕관'>👑</span>" : "") + esc(id === ME ? nick + " (나)" : nick) + "</b><small>" + esc(r.job || "") + (r.job ? " · " : "") + fmt(r.ts) + "</small><br>" + esc(r.text) + "</div></div>";
    });
    mine = true; log.innerHTML = h; mine = false;
    /* (2026-12-23) 서버는 같은 사람의 아바타를 한 번만 보내고, 너무 크면 빼고 보낸다 — 모르는 얼굴은 따로 물어본다 */
    need(rows.filter(function (r) { return r.a && r.a !== "sys"; }).map(function (r) { return String(r.a); }));
    if (atEnd || !log.dataset.cavSeen) log.scrollTop = 1e9;
    log.dataset.cavSeen = "1";
  }
  function loadAll() {
    if (busy || !onAll()) return; busy = true;
    q("chatav:feed", { lite: 1 }).then(function (rows) { busy = false; lastLoad = Date.now(); if (onAll()) renderAll(rows); }).catch(function () { busy = false; });
  }
  /* 1:1 탭: 메신저 말풍선 (상대: 얼굴·이름·말풍선·시각 / 나: 오른쪽 말풍선) */
  function ampm(t) {
    t = t || ""; var a = /(오전|오후)\s*\d{1,2}:\d{2}/.exec(t); if (a) return a[0];
    var m = /(\d{1,2}):(\d{2})(?::\d{2})?\s*$/.exec(t); if (!m) return t; var h = +m[1]; return (h < 12 ? "오전 " : "오후 ") + (h % 12 || 12) + ":" + m[2];
  }
  function decoPM() {
    var on = pml && pml.querySelector(".pmrow.on"), peer = on ? on.getAttribute("data-peer") : null, ids = [];
    log.querySelectorAll(".pmmsg:not(.cav-on)").forEach(function (m) {
      var my = m.classList.contains("mine"), id = my ? ME : peer; if (!id) return;
      var sm = m.querySelector("small"), sp = m.querySelector("span"), st = sm ? sm.textContent : "", i = st.lastIndexOf(" · ");
      var nick = i >= 0 ? st.slice(0, i) : st, tm = ampm(i >= 0 ? st.slice(i + 3) : "");
      m.innerHTML = (my ? "" : avHtml(id, nick)) + "<div class='pmcol'>" + (my ? "" : "<b class='pmnm'>" + esc(nick) + "</b>") +
        "<div class='pmline'><span class='pmbub'>" + esc(sp ? sp.textContent : "") + "</span><small class='pmtm' title='" + esc(i >= 0 ? st.slice(i + 3) : "") + "'>" + esc(tm) + "</small></div></div>";
      m.classList.add("cav-on", "pmb"); ids.push(id);
    });
    if (pml) pml.querySelectorAll(".pmrow[data-peer]").forEach(function (r) {
      var id = r.getAttribute("data-peer"), av = r.querySelector(".av"); ids.push(id);
      if (av && !av.querySelector("img")) { var u = face(AV[id]); if (u) av.innerHTML = "<img alt='' src='" + u + "' style='width:100%;height:100%;object-fit:cover;image-rendering:pixelated'>"; else av.setAttribute("data-cav-id", id), av.classList.add("cav-wait"); }
    });
    need(ids);
    if (pml) pml.querySelectorAll(".av.cav-wait").forEach(function (av) { var u = face(AV[av.getAttribute("data-cav-id")]); if (u) { av.classList.remove("cav-wait"); av.innerHTML = "<img alt='' src='" + u + "' style='width:100%;height:100%;object-fit:cover;image-rendering:pixelated'>"; } });
  }
  /* 1:1 화면 전환: 상대를 고르면 대화 화면, ‹ 를 누르면 대화했던 상대 목록 */
  var chat = document.getElementById("chat"), bar = document.createElement("div");
  bar.id = "pmbar"; bar.innerHTML = "<button type='button' title='대화 목록'>‹</button><b></b>";
  if (chat && pml) chat.insertBefore(bar, log);
  bar.querySelector("button").onclick = function () { var t = document.getElementById("t1"); if (t) t.click(); };
  function pmMode() {
    if (!chat) return;
    var t = document.getElementById("t1"), pm = t && t.classList.contains("on"), on = pm && pml && pml.querySelector(".pmrow.on");
    chat.classList.toggle("pmL", !!(pm && !on)); chat.classList.toggle("pmC", !!on);
    if (on) { var n = on.querySelector("span:not(.av)"), nm = n ? n.textContent : ""; if (bar.lastChild.textContent !== nm) bar.lastChild.textContent = nm; }
  }
  ["t1", "t2"].forEach(function (k) { var t = document.getElementById(k); if (t) new MutationObserver(pmMode).observe(t, { attributes: true, attributeFilter: ["class"] }); });
  /* 1:1 에서 얼굴·이름을 누르면 접속 멤버와 같은 메뉴(#ctx: 편지 · 1:1 · 거래 + 다른 스크립트가 붙이는 프로필 보기 · 친구 신청 · 방 구경하기) */
  function toast(m) { var t = document.getElementById("toast"); if (!t) return; t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove("show"); }, 2800); }
  function jobOf(id) {
    if (id in JOB) return Promise.resolve(JOB[id]);
    return q("game:chatList").then(function (l) { (l || []).forEach(function (x) { JOB[String(x.peer)] = x.job || ""; }); return JOB[id] || ""; }).catch(function () { return ""; });
  }
  function mailTo(nick) {
    var mb = document.querySelector('.mbtn[data-m="우편함"]'); if (!mb) return;
    if (!mb.classList.contains("on") || !document.getElementById("mail-to")) mb.click();
    var n = 0, k = 0;
    (function step() {
      var to = document.getElementById("mail-to"); if (!to) { if (n++ < 40) setTimeout(step, 100); return; }
      to.value = nick; to.dispatchEvent(new Event("input", { bubbles: true }));
      (function pick() {
        var s = [].filter.call(document.querySelectorAll("#mail-suggest [data-recipient]"), function (x) { return x.getAttribute("data-nick") === nick; })[0];
        if (s) { s.click(); var sj = document.getElementById("mail-subject"); if (sj) sj.focus(); return; }
        if (k++ < 40) setTimeout(pick, 100);
      })();
    })();
  }
  function myJob() { var j = document.querySelector("#job .jline"), t = j ? j.textContent : ""; return /뱀파이어/.test(t) ? "뱀파이어" : /성직자/.test(t) ? "성직자" : (B.player && B.player.job) || ""; }
  function act(id, kind, ok) { B.naru.mutate("game:act", { token: B.token, target: id, kind: kind }).then(function () { toast(ok); }).catch(function (x) { toast("⚠ " + (x && x.message || "할 수 없어요")); }); }
  function peerMenu(e, id, nick) {
    e.preventDefault(); e.stopPropagation();
    var x = e.clientX, y = e.clientY;
    jobOf(id).then(function (job) {
      var cx = document.getElementById("ctx"); if (!cx) return;
      var it = [["✉ 편지 보내기", function () { mailTo(nick); }],
        ["💬 1:1 대화", function () { if (window.__openPM) { window.__openPM(id, nick, job); return; } var r = pml && pml.querySelector('.pmrow[data-peer="' + String(id).replace(/"/g, "") + '"]'); if (r && !r.classList.contains("on")) r.click(); }],
        ["🤝 거래", function () { if (window.LibidoTrade) window.LibidoTrade.invite(id, nick); else toast("거래 기능은 준비 중입니다"); }],
        ["🎁 선물", function () { if (window.LibidoGift) window.LibidoGift.open(id, nick); }]];
      /* 직업에 따라: 뱀파이어→성직자 흡혈 · 성직자→성직자 함께 기도 · 성직자→뱀파이어 정화 (성당과 같은 서버 game:act) */
      var mj = myJob();
      if (mj === "뱀파이어" && job === "성직자") it.push(["🩸 흡혈", function () { act(id, "suck", "🩸 " + nick + "님의 피를 마셨어요."); }]);
      if (mj === "뱀파이어" && job === "뱀파이어") it.push(["🩸 흡혈", function () { act(id, "suckv", "🩸 " + nick + "님의 피를 마셨어요."); }]);   /* (2026-12-23) 뱀파이어끼리 흡혈 (전체 채팅에 알림) */
      if (mj === "성직자" && job === "성직자") it.push(["🙏 함께 기도", function () { act(id, "pray", "🙏 " + nick + "님과 함께 기도했어요."); }]);
      if (mj === "성직자" && job === "뱀파이어") it.push(["✝ 정화", function () { act(id, "purify", "✝ " + nick + "님을 정화했어요."); }]);
      cx.innerHTML = "";
      var h = document.createElement("div"); h.textContent = nick + " · " + (job || "—"); h.style.cssText = "padding:4px 12px;font-size:11px;color:var(--dim)"; cx.appendChild(h);
      it.forEach(function (a) { var b = document.createElement("button"); b.type = "button"; b.textContent = a[0]; b.onclick = function () { cx.style.display = "none"; a[1](); }; cx.appendChild(b); });
      cx.style.display = "block"; cx.style.left = Math.min(x, innerWidth - 170) + "px"; cx.style.top = Math.min(y, innerHeight - 130) + "px";
    });
  }
  /* (2027-01-02) 전체 채팅에서도 그림·이름을 누르면 같은 메뉴 (프로필 보기·친구 신청은 relui.js 가 메뉴에 더한다) */
  log.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest(".cmsg .cav, .cmsg b"); if (!t) return;
    var m = t.closest(".cmsg"), av = m.querySelector("[data-cav-id]"), id = av && av.getAttribute("data-cav-id"), nb = m.querySelector("b");
    if (!id || id === ME || !nb) return;
    peerMenu(e, id, nb.textContent.replace(/^👑/, "").trim());
  });
  log.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest(".pmb:not(.mine) .cav, .pmb:not(.mine) .pmnm"); if (!t) return;
    var on = pml && pml.querySelector(".pmrow.on"); if (!on) return;
    var m = t.closest(".pmb"), nm = m.querySelector(".pmnm");
    peerMenu(e, on.getAttribute("data-peer"), nm ? nm.textContent : bar.lastChild.textContent);
  });
  bar.lastChild.addEventListener("click", function (e) { var on = pml && pml.querySelector(".pmrow.on"); if (on) peerMenu(e, on.getAttribute("data-peer"), bar.lastChild.textContent); });
  if (pml) pml.addEventListener("click", function (e) {
    var av = e.target.closest && e.target.closest(".pmrow .av"); if (!av) return;
    var r = av.closest(".pmrow"), n = r.querySelector("span:not(.av)");
    peerMenu(e, r.getAttribute("data-peer"), n ? n.textContent : "");
  }, true);
  var mo = new MutationObserver(function () {
    pmMode();
    if (mine) return;
    if (onAll()) { if (!log.querySelector("[data-cav-all]")) { lastKey = ""; delete log.dataset.cavSeen; loadAll(); } }
    else decoPM();
  });
  mo.observe(log, { childList: true, subtree: true });
  if (pml) mo.observe(pml, { childList: true, subtree: true });
  setInterval(function () { if (document.hidden) return; var L = window.LibidoLive; if (L && L.all && L.ok() && Date.now() - lastLoad < 30000) return; loadAll(); }, 5000);
  pmMode(); loadAll();
}
})();

/* (2027-01-01) 🎁 선물 창 — 프로필 메뉴(app.html)·채팅 사진 메뉴에서 쓴다 (광장·성당 메뉴의 선물과 같은 서버 church:gift · 같은 장소가 아니어도 됨) */
(function () {
  "use strict";
  if (window.LibidoGift) return;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function toast(m) { var t = document.getElementById("toast"); if (!t) return; t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove("show"); }, 2600); }
  var css = document.createElement("style");
  css.textContent = "#lg-dlg{position:fixed;inset:0;z-index:9000;display:grid;place-items:center;background:#000a}" +
    "#lg-dlg>div{width:min(320px,92vw);background:#150f1c;border:1px solid #d6b36a;box-shadow:0 10px 30px #000;padding:14px;display:grid;gap:9px;font-size:13px;color:#efe3d6}" +
    "#lg-dlg h4{margin:0;color:#ffe2a0;font-size:16px;font-weight:400}#lg-dlg p{margin:0;color:#a8979f;font-size:12px}" +
    "#lg-dlg label{display:grid;grid-template-columns:84px 1fr;gap:6px;align-items:center}#lg-dlg select,#lg-dlg input{font:inherit;color:#efe3d6;background:#0c0810;border:1px solid #5a4a3a;padding:4px 6px;min-width:0}" +
    "#lg-dlg .err{color:#ff8a8a;min-height:1em}#lg-dlg .row{display:flex;gap:8px;justify-content:flex-end}" +
    "#lg-dlg button{font:inherit;color:#efe3d6;background:#2a1d2e;border:1px solid #6a5060;padding:5px 12px;cursor:pointer}#lg-dlg button.go{background:#6e4a18;border-color:#d6b36a}#lg-dlg button:disabled{opacity:.5}";
  document.head.appendChild(css);
  function open(id, nick) {
    var b = window.__LIBIDO_BOOT;
    if (!b || !b.naru || !id) { toast("상대의 계정 정보를 찾을 수 없어요."); return; }
    var old = document.getElementById("lg-dlg"); if (old) old.remove();
    b.naru.query("game:bag", { token: b.token }).then(function (rows) {
      var opts = "<option value=''>— 물건 없음 —</option>" + (rows || []).filter(function (r) { return Number(r.qty) > 0; }).map(function (r) { return "<option value='" + esc(r.item) + "'>" + esc(r.item) + " (" + r.qty + "개)</option>"; }).join("");
      var d = document.createElement("div"); d.id = "lg-dlg";
      d.innerHTML = "<div role='dialog' aria-modal='true'><h4>🎁 " + esc(nick) + "님에게 선물</h4><p>가방의 물건이나 골드를 보낼 수 있어요. 받는 사람에게 알림이 가요.</p>" +
        "<label>물건<select data-i>" + opts + "</select></label><label>개수<input type='number' data-q min='1' max='99' value='1'></label><label>골드<input type='number' data-g min='0' step='10' value='0'></label>" +
        "<p class='err' data-e></p><div class='row'><button type='button' data-x>그만두기</button><button type='button' class='go' data-ok>보내기</button></div></div>";
      document.body.appendChild(d);
      function close() { d.remove(); }
      d.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
      d.addEventListener("pointerdown", function (e) { if (e.target === d) close(); });
      d.querySelector("select").focus();
      d.querySelector("[data-x]").onclick = close;
      d.querySelector("[data-ok]").onclick = function () {
        var bt = this, item = d.querySelector("[data-i]").value, q = +d.querySelector("[data-q]").value || 1, gd = +d.querySelector("[data-g]").value || 0, er = d.querySelector("[data-e]");
        if (!item && !gd) { er.textContent = "보낼 물건이나 골드를 골라 주세요."; return; }
        bt.disabled = true;
        b.naru.mutate("church:gift", { token: b.token, to: id, item: item, qty: q, gold: gd }).then(function (r) {
          close();
          if (r && r.gold != null) { b.player.gold = Number(r.gold); var gv = document.getElementById("goldv"); if (gv) gv.textContent = Number(r.gold).toLocaleString("ko-KR"); }
          toast("🎁 " + nick + "님에게 " + ((r && r.what) || "선물") + " 을(를) 선물했어요.");
          try { if (window.LibidoLeftUI && window.LibidoLeftUI.refresh) window.LibidoLeftUI.refresh(); } catch (e) {}
        }, function (x) { bt.disabled = false; er.textContent = "⚠ " + (x && x.message || "보내지 못했어요"); });
      };
    }, function (x) { toast("⚠ " + (x && x.message || "가방을 불러오지 못했어요")); });
  }
  window.LibidoGift = { open: open };
})();
