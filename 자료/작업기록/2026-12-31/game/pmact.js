/* (2026-12-31) 1:1 대화창 위(#pmbar, 상대 이름 옆)에 흡혈·정화·기도 버튼
   · 뱀파이어 → 성직자 🩸 흡혈하기 · 뱀파이어 → 뱀파이어 🩸 흡혈하기 · 성직자 → 뱀파이어 ✝ 정화하기 · 성직자 → 성직자 🙏 함께 기도
   · game:act 에 pm: true → 전체 채팅·시스템 쪽지 대신 그 1:1 대화에만 한 줄 (app.html pmActHtml) · 하루 한 번·30초 대기 같은 규칙은 그대로(서버)
   · 끄기: 주소 뒤에 ?pa=0 */
(function () {
  if (window.LibidoPmAct) return;
  try { if (/[?&]pa=0/.test(location.search)) return; } catch (e) {}
  var JOB = {}, busy = false;
  var K = {
    "뱀파이어>성직자": ["suck", "🩸 흡혈하기", "v"], "뱀파이어>뱀파이어": ["suckv", "🩸 흡혈하기", "v"],
    "성직자>뱀파이어": ["purify", "✝ 정화하기", "p"], "성직자>성직자": ["pray", "🙏 함께 기도", "p"]
  };
  function B() { return window.__LIBIDO_BOOT || {}; }
  function toast(m) { var t = document.getElementById("toast"); if (!t) return; t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove("show"); }, 2800); }
  var css = document.createElement("style");
  css.textContent = "#pmbar .pa-btn{order:2;margin-left:auto;flex:0 0 auto;padding:3px 9px;border-radius:4px;border:1px solid;background:#1b1117;cursor:pointer;font:700 12px/1.4 'Galmuri11','Nanum Myeongjo',serif;white-space:nowrap}" +
    "#pmbar .pa-btn.v{color:#f0a3ad;border-color:#7b2d3a}#pmbar .pa-btn.v:hover{background:#3a1520}" +
    "#pmbar .pa-btn.p{color:#cfe0f5;border-color:#3e5a7c}#pmbar .pa-btn.p:hover{background:#17263a}" +
    "#pmbar .pa-btn:disabled{opacity:.5;cursor:default}#pmbar b{min-width:0}";
  document.head.appendChild(css);
  function peer() { var r = document.querySelector("#pm-list .pmrow.on[data-peer]"); return r ? r.getAttribute("data-peer") : null; }
  function jobOf(id) {
    if (JOB[id]) return Promise.resolve(JOB[id]);
    var b = B(); if (!b.naru) return Promise.resolve("");
    return b.naru.query("game:chatList", { token: b.token }).then(function (l) {
      (l || []).forEach(function (x) { if (x.job) JOB[String(x.peer)] = x.job; });
      if (JOB[id]) return JOB[id];
      return b.naru.query("game:players", { token: b.token }).then(function (ps) { (ps || []).forEach(function (x) { if (x.job) JOB[String(x.member)] = x.job; }); return JOB[id] || ""; });
    }).catch(function () { return ""; });
  }
  function paint() {
    var bar = document.getElementById("pmbar"); if (!bar) return;
    var chat = document.getElementById("chat"), id = chat && chat.classList.contains("pmC") ? peer() : null;
    var btn = bar.querySelector(".pa-btn");
    if (!id) { if (btn) btn.remove(); return; }
    if (btn && btn.getAttribute("data-peer") === id) return;
    if (btn) btn.remove();
    var me = (B().player || {}).job;
    jobOf(id).then(function (j) {
      if (peer() !== id || bar.querySelector(".pa-btn")) return;
      var k = K[me + ">" + j]; if (!k) return;
      var b = document.createElement("button"); b.type = "button"; b.className = "pa-btn " + k[2]; b.textContent = k[1]; b.setAttribute("data-peer", id);
      b.title = "이 1:1 대화에만 표시돼요";
      b.onclick = function () { go(id, k, b); };
      /* 이름 칸(<b>)이 마지막이어야 한다 — chatav.js 가 bar.lastChild 에 상대 이름을 쓴다. 보이는 자리는 CSS order 로 오른쪽 */
      bar.insertBefore(b, bar.lastChild);
    });
  }
  function go(id, k, btn) {
    if (busy) return; busy = true; btn.disabled = true;
    var b = B();
    b.naru.mutate("game:act", { token: b.token, target: id, kind: k[0], pm: true }).then(function () {
      toast(k[1].replace(/하기$/, "") + " — 1:1 대화에만 남았어요");
      var r = document.querySelector("#pm-list .pmrow.on[data-peer='" + id + "']"); if (r) r.click();
    }, function (e) { toast((e && e.message) || "할 수 없어요."); }).then(function () { busy = false; btn.disabled = false; });
  }
  function start() {
    var chat = document.getElementById("chat");
    if (!chat || !document.getElementById("pmbar")) return setTimeout(start, 800);
    new MutationObserver(paint).observe(chat, { attributes: true, attributeFilter: ["class"] });
    var pl = document.getElementById("pm-list"); if (pl) new MutationObserver(paint).observe(pl, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    paint();
  }
  window.LibidoPmAct = { paint: paint };
  start();
})();
