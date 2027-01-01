/* 능력치 설명 · 상태(벌칙) 표시 (2026-11-28) — leftui.js 의 능력치 판에 덧붙인다
   - 능력치 이름을 누르면 나오는 설명(#lui-tip) 아래에 「0이 되면」 무슨 일이 생기고 어떤 벌칙을 받는지 덧붙인다 (직업별)
   - 능력치 판(#lui .st) 맨 아래 「상태」 칸: 지금 받고 있는 벌칙만 적는다 → 벗어나면 저절로 사라진다
       · 0이 된 능력치 벌칙 — 능력치마다 한 줄 (정신 붕괴·신앙 상실·굶주림·광기: 30분마다 혈액 −3 · 이성 0 흡혈 해소 안 됨) (2026-12-03) · 무덤가에 쓰러짐(남은 시간) · 갈증 80↑ 자동 흡혈 경고
       · 숲 탐험에서 얻은 상태 이상 (상처·염좌·오한… 남은 시간 · 없애는 물약)
   규칙 숫자는 서버 _naru/modules/grave.js · exploredata.js 와 맞춘다 */
(function () {
  "use strict";
  function B() { return window.__LIBIDO_BOOT || {}; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function job() { var b = B(); return (b.player && b.player.job) || "성직자"; }
  function mins(ms) { ms = Math.max(0, ms); var m = Math.ceil(ms / 60000); return m >= 60 ? Math.floor(m / 60) + "시간 " + (m % 60 ? m % 60 + "분" : "") : m + "분"; }
  var DRAIN = "30분마다 혈액이 3씩 줄어요 (0인 능력치 하나마다). 다시 1 이상으로 올리면 멈춰요.";
  /* 0이 되면 (직업별) */
  var ZERO = {
    blood: { all: "⚰ 무덤가에 쓰러져요. 탐험할 수 없고, 30분 뒤 [일어나기]로 혈액 30%만 채워 일어나요. 다른 사람이 치료 아이템으로 바로 일으켜 줄 수 있어요. 쓰러질 때 골드 10%(최대 200)와 가방 물건 1개를 무덤가에 떨어뜨려요." },
    mind: { 성직자: "🩸 " + DRAIN + " 숲 탐험도 떠날 수 없어요(탈진).", 뱀파이어: "뱀파이어는 정신력 대신 이성을 써요. 0이 되어도 벌칙은 없어요." },   /* (2027-01-01) 서버 grave.js ZERO: 뱀파이어 정신력 빠짐 (2026-12-31) */
    reason: { 뱀파이어: "🩸 " + DRAIN + " 또 흡혈해도 갈증이 풀리지 않아요.", 성직자: "0이 되어도 따로 벌칙은 없어요." },
    faith: { 성직자: "🩸 0 이하가 되면 " + DRAIN, 뱀파이어: "뱀파이어는 낮을수록 본성에 가까워요. 0 이하여도 벌칙은 없어요." },
    sated: { 성직자: "🩸 " + DRAIN, 뱀파이어: "뱀파이어는 0이 되어도 벌칙이 없어요." },
    thirst: { 뱀파이어: "0이면 가장 좋은 상태예요. 대신 80 이상이 되면 1시간에 한 번 접속 중인 사람을 저절로 흡혈해요 (상대 혈액 −15). 최대치(기본 100)까지 차면 메마름: 30분마다 혈액 −3.", 성직자: "성직자에게는 영향이 없어요." },
    drunk: { all: "0이면 맑은 정신이에요. 높을수록 나빠요. 0이 되어도 벌칙은 없어요." },
    fear: { all: "0이면 가장 좋은 상태예요. 높을수록 나빠요. 0이 되어도 벌칙은 없어요." },
    sin: { all: "0이 되어도 벌칙은 없어요." }
  };
  function zeroText(k) { var z = ZERO[k]; if (!z) return ""; return z[job()] || z.all || ""; }

  var css = document.createElement("style");
  css.textContent =
    "#lui-tip .sn-z{display:block;margin-top:6px;padding-top:6px;border-top:1px dashed #6b4e3a;color:#f0b0a0}#lui-tip .sn-z i{font-style:normal;color:#ffe2a0;margin-right:4px}" +
    "#lui .sn-st{margin-top:8px;padding:6px 8px;border-top:1px solid #6b4e3a;display:grid;gap:3px;font-size:12px;line-height:1.45}" +
    "#lui .sn-st h4{margin:0 0 2px;font-size:12px;font-weight:400;color:#ffe2a0}#lui .sn-st p{margin:0;color:#f0b0a0}#lui .sn-st p.ex{color:#e6c38a}#lui .sn-st p small{color:#a8979f}";
  document.head.appendChild(css);

  /* ① 설명 창에 「0이 되면」 덧붙이기 */
  new MutationObserver(function () {
    var t = document.getElementById("lui-tip"); if (!t || t.querySelector(".sn-z")) return;
    var k = t.dataset.k, z = zeroText(k); if (!z) return;
    var d = document.createElement("span"); d.className = "sn-z"; d.innerHTML = "<i>" + (k === "thirst" || k === "drunk" || k === "fear" || k === "sin" ? "0이 되면 / 높으면" : "0이 되면") + "</i>" + esc(z); t.appendChild(d);
    var r = t.getBoundingClientRect(); if (r.bottom > innerHeight - 4) t.style.top = Math.max(4, innerHeight - r.height - 8) + "px";
  }).observe(document.body, { childList: true });

  /* ② 상태 칸 */
  /* (2027-01-01) 탐험 중에 얻은 상태 이상은 서버가 그 탐험(exp_mem.debuffs)에만 들고 있다가 보상을 받을 때 진짜로 붙는다 →
     예전에는 탐험 중에 상처·화상을 입어도 상태 칸에 안 떴다. 이제 「탐험에서 얻음」으로 같이 보여 준다.
     또 탐험 화면이 서버를 부를 때(질문 답·보상 받기)마다 바로 다시 읽는다 (예전 1분마다만) */
  var EXD = [], EXP = [], EXAT = 0, DEF = {};
  function loadEx() {
    var b = B(); if (!b.naru || !b.token) return;
    b.naru.query("explore:state", { token: b.token }).then(function (s) {
      EXD = (s && s.debuffs) || []; EXAT = Date.now();
      EXD.forEach(function (d) { DEF[d.code] = d; });
      var my = s && s.active && s.active.my; EXP = (my && my.debuffs) || [];
      draw();
    }).catch(function () {});
  }
  var ldT = 0; function soon() { clearTimeout(ldT); ldT = setTimeout(loadEx, 900); }
  (function () { var of = window.fetch; if (!of) return; window.fetch = function (input) { var pr = of.apply(this, arguments);
    try { var u = typeof input === "string" ? input : input && input.url; if (/\/_mutate\/explore(%3A|:)/.test(u || "")) pr.then(soon, function () {}); } catch (e) {} return pr; }; })();
  /* 서버 exploredata.js DEBUFFS 와 같은 글 (지금 받고 있는 것이 하나도 없어서 서버 설명을 못 받았을 때) */
  var NOTE = { "상처": "5분마다 혈액 −1 (1시간) · 지혈 연고", "염좌": "10분마다 정신력 −1 · 탐험 판정 −10% (2시간) · 냉찜질 습포", "오한": "10분마다 포만감 −1, 뱀파이어는 갈증 +1 (2시간) · 생강 탕약", "발진": "15분마다 이성 −1 (3시간) · 해독 연고", "불안": "10분마다 두려움 +1 (2시간) · 진정 향유", "피로": "탐험 판정 −15% (1시간) · 각성 차", "성수 화상": "5분마다 혈액 −1 (1시간) · 잿빛 연고", "흡혈 충동": "10분마다 갈증 +2 (1시간) · 진홍 진정제" };
  function lines() {
    var out = [], b = B(), p = b.player || {}, G = window.LibidoGrave && window.LibidoGrave.state && window.LibidoGrave.state(), now = Date.now();
    var me = G && G.me;
    if (me && me.down) { var left = me.until - (G.now + (now - G.at)); out.push(["⚰ 무덤가에 쓰러짐", left > 0 ? "탐험 불가 · " + mins(left) + " 뒤 일어날 수 있어요" : "탐험 불가 · 지금 [일어나기]를 누를 수 있어요"]); }
    /* 0이 되면 벌칙을 받는 능력치마다 따로 한 줄 (서버 무덤가 상태 + 화면의 값, 둘 중 하나라도 0이면) */
    var ZS = { 성직자: [["정신력", "mind", "😵 정신 붕괴"], ["신앙심", "faith", "✝ 신앙 상실"], ["포만감", "sated", "🍞 굶주림"]], 뱀파이어: [["이성", "reason", "🧠 광기"]] }[job()] || [];   /* (2027-01-01) 뱀파이어 정신력 0은 벌칙 없음 (서버 grave.js ZERO) */
    var sz = (me && me.zeros) || [];
    if (!(me && me.down)) ZS.forEach(function (z) {
      if (sz.indexOf(z[0]) < 0 && !(p[z[1]] != null && Number(p[z[1]]) <= 0)) return;
      out.push([z[2] + " (" + z[0] + " 0)", "30분마다 혈액 −3" + (z[1] === "reason" ? " · 흡혈해도 갈증이 풀리지 않아요" : "") + " · 1 이상으로 올리면 풀려요"]);
    });
    if (job() === "뱀파이어" && (sz.indexOf("갈증") >= 0 || Number(p.thirst) >= 100)) out.push(["🩸 메마름 (갈증 " + p.thirst + ")", "30분마다 혈액 −3 · 1시간에 한 번 저절로 흡혈해요 · 피를 마시거나 혈액 팩으로 낮추면 풀려요"]);
    else if (job() === "뱀파이어" && Number(p.thirst) >= 80) out.push(["🩸 갈증 " + p.thirst, "1시간에 한 번 저절로 흡혈해요"]);
    EXD.forEach(function (d) { var left = Number(d.until) - now; if (left <= 0) return; out.push(["🌲 " + d.code, (d.d ? d.d.replace(/\s*\([^)]*\)\s*$/, "") + " · " : "") + mins(left) + " 남음" + (d.cure ? " · 「" + d.cure + "」로 없앨 수 있어요" : ""), 1, d.code, mins(left)]); });
    EXP.forEach(function (c) { var d = DEF[c] || {}; if (EXD.some(function (x) { return x.code === c && Number(x.until) > now; })) return;
      out.push(["🌲 " + c, ((NOTE[c] && (job() === "뱀파이어" ? NOTE[c].replace(/정신력/g, "이성") : NOTE[c])) || (d.d ? d.d.replace(/\s*\([^)]*\)\s*$/, "") : "상태 이상")) + " · 지금 탐험에서 얻음 (보상을 받으면 시간이 흐르기 시작해요)", 1, c, "탐험 중", 1]); });
    return out;
  }
  /* (2027-01-01) 상태는 [상처] 같은 칩으로 — 누르면 설명 창, 숲 탐험 상태 이상은 가방에 있는 치료 물약을 바로 [사용] (mutations/craft.js use 가 exp_debuff 를 지운다)
     어떤 물약이 무엇을 낫게 하는지는 서버 itemfx.js 의 cure 와 같게 */
  var CURE = { "지혈 연고": ["상처"], "냉찜질 습포": ["염좌"], "생강 탕약": ["오한"], "해독 연고": ["발진"], "진정 향유": ["불안"], "각성 차": ["피로"], "잿빛 연고": ["성수 화상"], "진홍 진정제": ["흡혈 충동"],
    "숲지기의 비상약": ["상처", "염좌", "오한", "발진", "불안", "피로"], "해독제": ["발진", "불안"] };
  function curesOf(code) { return Object.keys(CURE).filter(function (n) { return CURE[n].indexOf(code) >= 0; }); }
  var BAG = null, BAGAT = 0, LAST = [];
  function loadBag() { var b = B(); return b.naru.query("craft:bag", { token: b.token }).then(function (r) { BAG = {}; ((r && r.items) || []).forEach(function (x) { BAG[x.n] = x.q; }); BAGAT = Date.now(); return BAG; }); }
  var css2 = document.createElement("style");
  css2.textContent =
    "#lui .sn-st .chips{display:flex;flex-wrap:wrap;gap:4px}" +
    /* (2027-01-01) 상태 칩은 모두 붉게 (나쁜 상태라는 뜻) */
    "#lui .sn-st .chip{font:inherit;font-size:12px;line-height:1.3;color:#ffd9d4;background:#6e0f1a;border:1px solid #c0303f;box-shadow:inset 0 0 0 1px #2a0508;padding:2px 7px;cursor:pointer;text-align:left}" +
    "#lui .sn-st .chip:hover{background:#8a1422;border-color:#ff6a6a;color:#fff}#lui .sn-st .chip small{color:#f0a8a8;margin-left:3px;font-size:10px}" +
    "#sn-pop{position:fixed;z-index:100004;width:250px;background:#0c0a0f;border:1px solid #f8b74c;color:#e8d0b5;padding:8px 10px;font-size:12px;line-height:1.5;box-shadow:0 6px 18px #000c}" +
    "#sn-pop b.t{display:block;color:#ffe2a0;font-size:14px;font-weight:400;margin-bottom:3px}#sn-pop p{margin:0 0 6px}#sn-pop small{color:#a8979f}" +
    "#sn-pop .row{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}#sn-pop button{font:inherit;font-size:12px;color:#fbebcf;background:#30050e;border:1px solid #8a5a3a;padding:3px 8px;cursor:pointer}#sn-pop button:hover{border-color:#ffe2a0}#sn-pop button:disabled{opacity:.5}" +
    "#sn-pop .x{position:absolute;right:4px;top:2px;border:0;background:none;color:#a8979f;padding:0 4px;font-size:14px}";
  document.head.appendChild(css2);
  function draw() {
    var st = document.querySelector("#lui .st"); if (!st) return;
    var box = st.querySelector(".sn-st"), L = lines(); LAST = L;
    if (!L.length) { if (box) box.remove(); closePop(); return; }
    if (!box) { box = document.createElement("div"); box.className = "sn-st"; }
    if (box.parentNode !== st || st.lastElementChild !== box) st.appendChild(box);
    var h = "<div class='chips'>" + L.map(function (l, i) {
      var nm = l[3] ? l[3] : l[0].replace(/^\S+\s/, "");
      return "<button type='button' class='chip" + (l[2] ? " ex" : "") + "' data-sn='" + i + "' data-code='" + esc(l[3] || "") + "' title='" + esc(l[1]) + "'>[" + esc(nm) + "]" + (l[4] ? "<small>" + esc(l[4]) + "</small>" : "") + "</button>";
    }).join("") + "</div>";
    if (box.innerHTML !== h) box.innerHTML = h;
    if (POP && POP.__k) { var still = L.some(function (l) { return (l[3] || l[0]) === POP.__k; }); if (!still) closePop(); }
  }
  var POP = null;
  function closePop() { if (POP) { POP.remove(); POP = null; } }
  function openPop(chip, l) {
    closePop();
    var code = l[3] || "", p = document.createElement("div"); p.id = "sn-pop"; p.__k = l[3] || l[0];
    var cures = code ? curesOf(code) : [];
    function body() {
      var h = "<button type='button' class='x' data-x>×</button><b class='t'>" + esc(l[0]) + "</b><p>" + esc(l[1]) + "</p>";
      if (code) {
        if (l[5]) h += "<p><small>탐험이 끝나고 보상을 받을 때 몸에 남아요. 그 뒤에 물약으로 없앨 수 있어요.</small></p>";
        else if (!BAG) h += "<p><small>가방을 살펴보는 중…</small></p>";
        else {
          var have = cures.filter(function (n) { return BAG[n] > 0; });
          if (have.length) h += "<div class='row'>" + have.map(function (n) { return "<button type='button' data-use='" + esc(n) + "'>🧪 " + esc(n) + " 사용 <small>(" + BAG[n] + "개)</small></button>"; }).join("") + "</div>";
          else h += "<p><small>가방에 치료 물약이 없어요. 필요한 것: " + esc(cures.join(" · ") || "없음") + " (제작 책에서 만들 수 있어요)</small></p><div class='row'><button type='button' data-craft>⚗ 제작 책 열기</button></div>";
        }
      }
      p.innerHTML = h;
    }
    body(); document.body.appendChild(p); POP = p;
    var r = chip.getBoundingClientRect(), pr = p.getBoundingClientRect();
    p.style.left = Math.max(4, Math.min(innerWidth - pr.width - 4, r.left)) + "px";
    p.style.top = (r.bottom + pr.height + 6 > innerHeight ? Math.max(4, r.top - pr.height - 6) : r.bottom + 6) + "px";
    if (code && !l[5] && (!BAG || Date.now() - BAGAT > 15000)) loadBag().then(function () { if (POP === p) body(); }).catch(function () {});
    p.addEventListener("click", function (e) {
      if (e.target.closest("[data-x]")) return closePop();
      if (e.target.closest("[data-craft]")) { closePop(); if (window.LibidoCraft && window.LibidoCraft.open) window.LibidoCraft.open(); return; }
      var u = e.target.closest("[data-use]"); if (!u) return;
      var n = u.getAttribute("data-use"), b = B(); u.disabled = true;
      b.naru.mutate("craft:use", { token: b.token, item: n }).then(function (res) {
        var pl = b.player || {}; Object.keys((res && res.stats) || {}).forEach(function (k) { pl[k] = res.stats[k]; });
        if (res && res.bag) { BAG = res.bag; BAGAT = Date.now(); }
        var ok = res && res.cured && res.cured.length;
        tip(ok ? "🧪 「" + n + "」을(를) 썼어요. " + res.cured.join(" · ") + "이(가) 나았어요." : "🧪 「" + n + "」을(를) 썼어요.");
        if (window.LibidoLeftUI && window.LibidoLeftUI.refresh) window.LibidoLeftUI.refresh();
        EXD = EXD.filter(function (d) { return !(res && res.cured || []).some(function (c) { return c === d.code; }); });
        closePop(); draw(); loadEx();
      }).catch(function (er) { u.disabled = false; tip("⚠ " + ((er && er.message) || "쓰지 못했어요.")); });
    });
  }
  function tip(t) { var d = document.createElement("div"); d.textContent = t; d.style.cssText = "position:fixed;left:50%;bottom:70px;transform:translateX(-50%);z-index:100005;background:#1a0a10;color:#ffe2a0;border:1px solid #f8b74c;padding:7px 12px;font-size:13px;box-shadow:0 4px 14px #000a"; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3500); }
  document.addEventListener("click", function (e) {
    var c = e.target.closest && e.target.closest("#lui .sn-st .chip");
    if (c) { var l = LAST[Number(c.getAttribute("data-sn"))]; if (!l) return; if (POP && POP.__k === (l[3] || l[0])) return closePop(); openPop(c, l); return; }
    if (POP && !e.target.closest("#sn-pop")) closePop();
  });
  addEventListener("keydown", function (e) { if (e.key === "Escape") closePop(); });
  setInterval(draw, 2000);
  setInterval(loadEx, 60000);
  function boot() { if (!B().naru || !B().token) return setTimeout(boot, 1000); loadEx(); draw(); }
  boot();
})();
