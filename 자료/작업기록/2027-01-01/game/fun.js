/* 소소한 재미 (2026-12-24) — 서버: _naru/mutations/fun.js · _naru/queries/fun.js · 말풍선 고리: room/meet.js (LibidoFun.paint · out · after · menu)
   광장   · 지붕 위 까마귀 쓰다듬기 (오늘 쓰다듬은 사람 수) · 검은 고양이가 흘리는 익명 소문 (진짜 기록에서)
          · 묘비 유령 메모 (묘비를 누르면 쪽지 읽기/붙이기) · 한국 시간 밤 12시 자정의 종 (뎅— 3번, 광장에 있을 때만)
   주점가 · 빛나는 술잔 건배 (하루 1번, 주변 사람들과 「짠!」, 취기) — 운영진은 [🍷 잔 옮기기]로 자리 바꾸기
          · 다른 사람을 눌러 🍺 술 내기 (번갈아 잔 비우기 · 내기 취기 100이면 짐 · 말은 자동으로 안 나감)
   어디서나(만나는 곳) · /주사위 · /주사위 20 · /동전 (서버가 굴림) · 가까이 있는 사람과 🖐 하이파이브 · 🤗 포옹 (하트, 관계도)
          · 술에 취하면 말풍선 뒤에 「*딸꾹*」
   갈증   · 뱀파이어 갈증 50% 이상이면 마이룸·광장·기도실·카타콤에서 가끔 「…목말라」 생각 풍선 또는 붉게 번진 말풍선 (전체 채팅은 그대로)
   감염   · 흡혈당한 성직자 말풍선에 가끔 송곳니 · 성수(가방)·함께 기도·성경 공부로 낫는다 · 3일 그대로면 「반쯤 물든 자」
   성당   · 파이프오르간 창 [🎼 성가 따라 치기] — 빛나는 건반을 순서대로 (하루 3번 보상)
   초상화 · (2026-12-28) 다른 사람을 눌러 🖼 초상화 → 받아 주면 두 사람 모두 마이룸 벽 가구 (LibidoPortrait · room/myroom.js)
   글     · 취기·두려움이 50% 이상일 때 쓴 글·답글은 몇 글자가 번져 보인다 (쓸 때 한 번 정해짐 · 움직이는 효과 없음) */
(function () {
  "use strict";
  if (window.LibidoFun) return;
  var SDK = "https://sdk.naru.pub/sdk/1.1.0/naru.js";
  function B() { return window.__LIBIDO_BOOT || {}; }
  function P() { return B().player || {}; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function mu(n, a) { var b = B(); if (!b.naru) return Promise.reject(new Error("로그인이 필요해요.")); return b.naru.mutate(n, Object.assign({ token: b.token }, a || {})); }
  function qu(n, a) { var b = B(); if (!b.naru) return Promise.reject(new Error("로그인이 필요해요.")); return b.naru.query(n, Object.assign({ token: b.token }, a || {})); }
  function maxOf(p, k) { var m = p.statmax; if (typeof m === "string") { try { m = JSON.parse(m || "{}"); } catch (e) { m = {}; } } return 100 + Math.max(0, Number(m && m[k]) || 0) + (window.LibidoGear && window.LibidoGear.maxBonus ? (window.LibidoGear.maxBonus(p, k) || 0) : 0); }
  function ratio(k) { var p = P(); return (Number(p[k]) || 0) / maxOf(p, k); }
  function kstDay() { return Math.floor((Date.now() + 9 * 3600000) / 86400000); }
  function pct(v, W) { return (v / W * 100) + "%"; }

  /* ---------- 소리 (짧은 합성음) ---------- */
  var AC = null;
  function ac() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); } catch (e) { AC = null; } return AC; }
  function tone(f, t0, dur, vol, type) {
    var a = ac(); if (!a) return; var o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (t0 || 0);
    o.type = type || "sine"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || .2, t + .01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .05);
  }
  function clink() { tone(1318, 0, .5, .12); tone(1975, .02, .4, .07); tone(2637, .07, .35, .05); }
  function toll(t0) { [[110, .5, 6], [220, .3, 4.5], [264, .14, 3.5], [330, .1, 3], [440, .06, 2]].forEach(function (x) { tone(x[0], t0, x[2], x[1]); }); }
  function caw() { tone(520, 0, .12, .08, "sawtooth"); tone(460, .14, .16, .08, "sawtooth"); }
  function meow() { var a = ac(); if (!a) return; var o = a.createOscillator(), g = a.createGain(), t = a.currentTime; o.type = "triangle"; o.frequency.setValueAtTime(700, t); o.frequency.linearRampToValueAtTime(950, t + .15); o.frequency.linearRampToValueAtTime(600, t + .45); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.08, t + .05); g.gain.exponentialRampToValueAtTime(.0001, t + .5); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + .55); }

  /* ---------- 그림 (작은 픽셀 SVG) ---------- */
  var SV = function (vb, body) { return "<svg viewBox='" + vb + "' width='100%' style='display:block;image-rendering:pixelated' shape-rendering='crispEdges' aria-hidden='true'>" + body + "</svg>"; };
  var CROW = SV("0 0 16 12", "<path fill='#0d0a12' d='M5 3h4v1h2v1h1v1h2v1h-3v1h-1v1H5V8H3V7H1V6h3V5h1z'/><path fill='#2a2438' d='M6 4h3v1H6zM5 7h4v1H5z'/><path fill='#e8c872' d='M11 4h2v1h-2z'/><path fill='#c02030' d='M10 4h1v1h-1z'/><path fill='#0d0a12' d='M6 10h1v1H6zM8 10h1v1H8z'/>");
  var CAT = SV("0 0 14 12", "<path fill='#120d16' d='M2 1h1v1h1v1h4V2h1V1h1v4h1v6H9v-1H5v1H3V7H2z'/><path fill='#120d16' d='M11 8h1V7h1v3h-1v1h-1z'/><path fill='#e6d35a' d='M4 4h1v1H4zM7 4h1v1H7z'/><path fill='#2b2230' d='M4 7h4v2H4z'/><path fill='#d77a92' d='M6 5h1v1H6z'/>");
  /* (2026-12-30) 빛나는 술잔 — 주신 도트 아이콘(ui/pxi.png 🍷 칸 5)으로 바꾼다. 예전 SVG 는 GLASS0 에 남겨 둠 (Claude) */
  var GLASS = "<span aria-hidden='true' style='display:block;width:100%;aspect-ratio:1;image-rendering:pixelated;background:url(" + ((window.LibidoPxi && window.LibidoPxi.src) || "/game/ui/pxi.png?v=3") + ") no-repeat;background-size:7000% 100%;background-position:" + (5 / 69 * 100) + "% 0'></span>";
  var GLASS0 = SV("0 0 10 16", "<path fill='#e8dcd0' d='M1 1h8v1H8v3H7v1H6v1H5v4h1v1h2v1H2v-1h2v-1h1V7H4V6H3V5H2V2H1z' opacity='.85'/><path fill='#8e1830' d='M2 3h6v2H7v1H3V5H2z'/><path fill='#c8344c' d='M3 3h2v1H3z'/><path fill='#fff' d='M7 2h1v1H7z'/>");
  var FANG = "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' shape-rendering='crispEdges'><path fill='#7a0a18' d='M0 1h8v2H0z'/><path fill='#fff' d='M1 3h2v2H2v2H1zM5 3h2v4H6V5H5z'/><path fill='#b8263a' d='M2 7h1v1H2z'/></svg>");

  var css = document.createElement("style");
  css.textContent =
    ".ch-bub.fn-sys{background:#2a1a28;color:#ffe2a0;border-color:#d6b36a}" +
    ".ch-bub.fn-dice{background:#1d2a28;color:#cfeee0;border-color:#7fc4a8}" +
    ".ch-bub.fn-bleed{background:#f6dcd8;color:#6a0a18;border-color:#7a0a18;text-shadow:0 0 3px #e0405888}" +
    ".ch-bub.fn-bleed::before{content:'';position:absolute;left:24%;bottom:-11px;width:3px;height:8px;background:#9a1024;border-radius:0 0 3px 3px;box-shadow:14px -2px 0 #9a1024,28px 1px 0 #7a0a18}" +
    ".ch-bub img.fn-fang{width:12px;height:12px;vertical-align:-2px;image-rendering:pixelated;margin:0 1px}" +
    ".ch-bub .fn-think{position:absolute;left:62%;bottom:calc(100% + 8px);white-space:nowrap;padding:2px 8px;background:#f6e6f0;color:#6a2a48;font-style:italic;border:2px solid #6a2a48;border-radius:12px;font-size:11px}" +
    ".ch-bub .fn-think::after{content:'';position:absolute;left:8px;bottom:-8px;width:5px;height:5px;border-radius:50%;background:#f6e6f0;border:2px solid #6a2a48}" +
    ".ch-bub .fn-heart{position:absolute;left:50%;top:0;color:#ff6f9a;font-size:12px;pointer-events:none;animation:fn-up 1.3s ease-out forwards;text-shadow:0 0 3px #fff8}" +
    "@keyframes fn-up{from{transform:translate(-50%,0) scale(.6);opacity:1}to{transform:translate(calc(-50% + var(--dx)),-34px) scale(1.2);opacity:0}}" +
    ".fn-die{display:inline-grid;place-items:center;min-width:18px;height:18px;padding:0 2px;margin:0 5px 0 1px;vertical-align:middle;background:#fbf6ea;color:#2a1418;border:2px solid #2a1418;border-radius:4px;font:700 11px/1 monospace;box-shadow:inset -2px -2px 0 #d9ccb0}.fn-die.big{background:#d6b36a;box-shadow:inset -2px -2px 0 #a8843a}.fn-die.roll{animation:fnRoll .9s cubic-bezier(.3,.6,.4,1)}" +
    "@keyframes fnRoll{0%{transform:translateY(-14px) rotate(0)}25%{transform:translateY(0) rotate(200deg)}45%{transform:translateY(-7px) rotate(330deg)}65%{transform:translateY(0) rotate(400deg)}80%{transform:translateY(-3px) rotate(420deg)}100%{transform:translateY(0) rotate(360deg)}}" +
    ".fn-coin{display:inline-grid;place-items:center;width:18px;height:18px;margin:0 5px 0 1px;vertical-align:middle;border-radius:50%;border:2px solid #5a3a10;background:radial-gradient(circle at 35% 35%,#fff0b0,#d6a838 55%,#8a6018);color:#5a3a10;font:700 9px/1 sans-serif}.fn-coin.back{background:radial-gradient(circle at 35% 35%,#fff,#b8b8c8 55%,#606078);border-color:#3a3a4a;color:#2a2a3a}.fn-coin.flip{animation:fnFlip 1s ease-out}" +
    "@keyframes fnFlip{0%{transform:translateY(0) scaleX(1)}10%{transform:translateY(-8px) scaleX(.1)}20%{transform:translateY(-15px) scaleX(1)}30%{transform:translateY(-20px) scaleX(.1)}40%{transform:translateY(-22px) scaleX(1)}50%{transform:translateY(-20px) scaleX(.1)}60%{transform:translateY(-15px) scaleX(1)}70%{transform:translateY(-8px) scaleX(.1)}85%{transform:translateY(0) scaleX(1)}92%{transform:translateY(-3px)}100%{transform:translateY(0)}}" +
    ".fn-res{transition:opacity .25s}.fn-res.wait{opacity:0}.fn-pop{animation:fnPop .35s ease-out}@keyframes fnPop{50%{transform:scale(1.3)}}" +
    ".ch-bub.fn-hum{background:#2a2238;color:#f3e6c0;border-color:#b9a0e0;overflow:visible}.fn-nt{position:absolute;left:50%;top:0;font:700 14px/1 serif;color:#f6e4a8;text-shadow:0 0 4px #d6b36a,0 1px 0 #000;pointer-events:none;animation:fnNote 2.6s ease-out forwards}" +
    "@keyframes fnNote{0%{transform:translate(-50%,0) scale(.6);opacity:0}15%{opacity:1}100%{transform:translate(calc(-50% + var(--dx)),-40px) scale(1.1) rotate(var(--r));opacity:0}}" +
    ".fn-pile.rattle{animation:fnRattle .5s}@keyframes fnRattle{0%,100%{transform:translate(-50%,-100%)}20%{transform:translate(-54%,-100%) rotate(-3deg)}40%{transform:translate(-46%,-100%) rotate(3deg)}60%{transform:translate(-53%,-100%) rotate(-2deg)}80%{transform:translate(-48%,-100%) rotate(1deg)}}" +
    ".fn-bone{position:absolute;width:2%;height:.9%;background:#e8dcc0;border-radius:2px;pointer-events:none;animation:fnBone .7s ease-out forwards}@keyframes fnBone{60%{transform:translate(var(--dx),-22px) rotate(220deg);opacity:1}100%{transform:translate(calc(var(--dx)*1.3),2px) rotate(320deg);opacity:0}}" +
    ".fn-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(.9);opacity:0;pointer-events:auto;width:min(86%,300px);padding:14px 16px 12px;background:#1c1014f2;border:2px solid #d6b36a;box-shadow:0 8px 30px #000a;text-align:center;color:#f0dcc0;font:13px/1.5 'Galmuri11','HeirofLight',monospace;transition:opacity .3s,transform .3s;z-index:6}.fn-card.show{opacity:1;transform:translate(-50%,-50%) scale(1)}.fn-card svg{width:48px;margin:0 auto 6px}.fn-card b{display:block;font-size:15px;color:#fbebcf}.fn-card small{display:block;color:#b89a80;margin:2px 0 8px}" +
    ".fn-card .fn-paper{background:#e9dcbc;color:#3a2418;padding:9px 11px;line-height:1.55;border:1px solid #a88a60;box-shadow:inset 0 0 14px #b0905a66;text-align:left;margin:4px 0 10px;transform:rotate(-1deg)}.fn-card .fn-paper i{display:block;text-align:right;font-size:11px;color:#7a5a3a;margin-top:4px;font-style:normal}.fn-card button{min-height:34px;padding:0 14px;cursor:pointer}" +
    "@media (prefers-reduced-motion:reduce){.fn-die.roll,.fn-coin.flip,.fn-pile.rattle,.fn-bone,.fn-nt,.fn-pop{animation:none}}" +
    ".fn-obj{position:absolute;pointer-events:auto;cursor:pointer;transform:translate(-50%,-100%);z-index:1}" +
    ".fn-cattag{position:absolute;transform:translate(-50%,-100%);pointer-events:none;white-space:nowrap;font:10px/1 'Galmuri11',monospace;color:#f4e6c0;text-shadow:1px 0 #000,-1px 0 #000,0 1px #000,0 -1px #000;z-index:2}" +
    ".fn-catf{pointer-events:none!important;cursor:default;z-index:2}.fn-catf.walk svg{animation:fn-catw .24s steps(2) infinite}@keyframes fn-catw{50%{margin-top:-1px}}" +
    ".fn-can{z-index:3;animation:fn-canb 1s steps(2) infinite}@keyframes fn-canb{50%{margin-top:-1px}}" +
    ".fn-zz{display:none;position:absolute;right:-60%;top:-70%;font:9px/1 Galmuri11,monospace;color:#c8b8d8;animation:fn-zz 2s ease-in-out infinite;pointer-events:none}.fn-nap .fn-zz{display:block}.fn-nap svg{transform:scaleY(.8);transform-origin:bottom}@keyframes fn-zz{0%{opacity:0;transform:translateY(4px)}50%{opacity:1}100%{opacity:0;transform:translateY(-6px)}}" +
    ".fn-catm{position:absolute;transform:translate(-50%,-100%);z-index:5;display:grid;gap:4px;padding:6px 8px;background:#fbebcf;color:#2a1418;border:2px solid #2a1418;box-shadow:0 2px 0 #00000088;font:12px/1.4 Galmuri11,HeirofLight,monospace;pointer-events:auto;min-width:150px;text-align:center}" +
    ".fn-catm b{font-weight:400;color:#7a1f33}.fn-catm small{font-size:10px;color:#6a5048}.fn-catm button{font:inherit;color:#2a1418;background:#f3dcb4;border:1px solid #2a1418;padding:4px 8px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px}.fn-catm button:hover{background:#ffe9c4}.fn-catm button[disabled]{opacity:.5;cursor:default}" +
    ".fn-ic{display:inline-block;width:16px;height:16px;background:center/contain no-repeat;image-rendering:pixelated}" +
    ".fn-obj:focus-visible{outline:2px solid #ffe2a0;outline-offset:2px}" +
    ".fn-glow{animation:fn-glow 1.8s ease-in-out infinite}@keyframes fn-glow{0%,100%{filter:drop-shadow(0 0 1px #ffd98a88)}50%{filter:drop-shadow(0 0 5px #ffd98a)}}" +
    ".fn-obj.done{filter:grayscale(.6) brightness(.7);animation:none;cursor:default}" +
    ".fn-crow.fly{transition:transform 1.4s ease-in,opacity 1.4s;opacity:0}" +
    ".fn-say{position:absolute;transform:translate(-50%,-100%);max-width:min(60%,250px);padding:5px 10px;background:#fbebcf;color:#2a1418;border:2px solid #2a1418;box-shadow:0 2px 0 #00000088;font:12px/1.45 'Galmuri11','HeirofLight',monospace;word-break:keep-all;overflow-wrap:anywhere;pointer-events:none;z-index:4;text-align:center;transition:opacity .6s}.fn-say::after{content:'';position:absolute;left:calc(50% + var(--tail,0px));bottom:-7px;margin-left:-4px;border:4px solid transparent;border-top:5px solid #2a1418}.fn-say.down{transform:translate(-50%,0)}.fn-say.down::after{bottom:auto;top:-9px;border:4px solid transparent;border-bottom:5px solid #2a1418}.fn-say b{color:#7a1d2a}.fn-say .fn-who{display:block;font-size:10px;color:#7a5a3a;margin-bottom:1px}.fn-dz{display:inline-flex;gap:4px;margin-left:4px}.fn-dz button{min-width:34px;padding:0 6px;font-size:16px;line-height:1;cursor:pointer}" +
    ".fn-grave{position:absolute;pointer-events:auto;cursor:pointer;border-radius:3px}.fn-grave:hover{box-shadow:0 0 0 1px #b9c8ff88,0 0 10px #9fb4ff66;background:#b9c8ff14}" +
    ".fn-adm{position:absolute;right:6px;top:6px;z-index:4;pointer-events:auto;font:12px Galmuri11,sans-serif;padding:4px 8px;background:#2a1a28;color:#ffe2a0;border:1px solid #d6b36a;cursor:pointer}.fn-adm[aria-pressed=true]{background:#d6b36a;color:#2a1418}" +
    ".fn-duel{position:absolute;left:50%;top:6px;transform:translateX(-50%);z-index:4;pointer-events:auto;min-width:240px;max-width:92%;padding:8px 10px;background:#140a0ef0;border:1px solid #d6b36a;color:#f0d4a5;font:12px/1.5 Galmuri11,sans-serif}" +
    ".fn-duel b{color:#ffd98a;font-weight:400}.fn-duel .bar{height:8px;background:#3a2430;margin:2px 0 6px;position:relative}.fn-duel .bar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#c8344c,#ff9a6a)}" +
    ".fn-duel .row{display:flex;gap:6px;justify-content:center;margin-top:4px}.fn-duel button{font:12px Galmuri11,sans-serif;padding:5px 10px;min-height:32px;background:#2a1a28;color:#ffe2a0;border:1px solid #d6b36a;cursor:pointer}.fn-duel button:disabled{opacity:.45;cursor:default}" +
    ".fn-chip{position:fixed;left:10px;bottom:10px;z-index:60;font:12px Galmuri11,sans-serif;padding:6px 10px;background:#2a0e16;color:#ffd0d8;border:1px solid #b8263a;cursor:pointer}" +
    ".og-k.fn-next{box-shadow:inset 0 0 0 3px #ffd98a,0 0 10px #ffd98a!important}.fn-hy{margin:6px 0;display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:12px}.fn-hy button{font:12px Galmuri11,sans-serif;padding:4px 8px;cursor:pointer}" +
    ".fn-hy .fn-prog{color:#ffd98a}.fn-ink{filter:blur(.7px);text-shadow:0 0 2px currentColor;opacity:.85}";
  (document.head || document.documentElement).appendChild(css);

  /* ---------- 서버 상태 (감염·칭호) ---------- */
  var ST = { infected: false };
  function sync() { if (!B().naru) return; mu("church:funSync").then(function (s) { ST = s || ST; chip(); if (s && s.titles && s.titles.indexOf("t_halfbit") >= 0) toast("🦷 송곳니 자국이 검게 번졌어요… 칭호 「반쯤 물든 자」가 붙었어요."); }, function () {}); }
  setTimeout(sync, 4000); setInterval(sync, 5 * 60000);
  var chipEl = null;
  function chip() {
    if (!ST.infected) { if (chipEl) { chipEl.remove(); chipEl = null; } return; }
    if (chipEl) return;
    chipEl = document.createElement("button"); chipEl.type = "button"; chipEl.className = "fn-chip"; chipEl.textContent = "🦷 흡혈 감염" + (ST.half ? " · 반쯤 물든 자" : "");
    chipEl.onclick = function () {
      if (!confirm("뱀파이어에게 물린 자국이 아물지 않았어요. 말풍선에 가끔 송곳니가 섞여요.\n\n· 가방의 성수 1개로 씻어낼 수 있어요.\n· 다른 성직자와 함께 기도하거나 기도실에서 성경 공부를 해도 나아요.\n· 3일 동안 그대로 두면 「반쯤 물든 자」가 돼요.\n\n지금 성수 1개로 씻어낼까요?")) return;
      mu("church:funCure").then(function (r) { toast(r && r.used ? "✝ 성수로 상처를 씻어냈어요. 이제 괜찮아요." : "이미 나았어요."); sync(); }, function (e) { toast("⚠ " + (e && e.message || "씻어내지 못했어요")); });
    };
    document.body.appendChild(chipEl);
  }
  function toast(t) {
    var d = document.createElement("div"); d.className = "fn-say"; d.style.cssText = "position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:70;max-width:90vw"; d.textContent = t;
    document.body.appendChild(d); setTimeout(function () { d.style.opacity = 0; }, 3800); setTimeout(function () { d.remove(); }, 4500);
  }

  /* ---------- 말풍선 (room/meet.js 가 부른다) ----------
     \u0001 앞 = 서버가 띄운 말풍선 · 끝의 \u0002T = 「…목말라」 생각 풍선 · \u0002R = 붉게 번짐 · \uE0F1 = 송곳니 */
  function clean(t) { return String(t == null ? "" : t).replace(/^\u0001/, "").replace(/\u0002[TR]$/, "").replace(/\uE0F1/g, "🦷"); }
  function paint(el, text) {
    var s = String(text == null ? "" : text), sys = s.charAt(0) === "\u0001", m = /\u0002([TR])$/.exec(s);
    if (sys) s = s.slice(1); if (m) s = s.slice(0, -2);
    el.textContent = "";
    /* (2026-12-24) 주사위·동전은 말풍선 안에서 굴러간 뒤 결과가 나온다 · 흥얼거림(♪)은 10초 동안 음표가 떠오른다 */
    var dm = sys && /^🎲 (.*): (\d+) \(1~(\d+)\)$/.exec(s), cm = sys && /^🪙 (.*): (앞면|뒷면)$/.exec(s);
    if (dm || cm) { el.classList.add("fn-dice"); if (dm) dieInto(el, dm[1], +dm[2], +dm[3]); else coinInto(el, cm[1], cm[2] === "앞면"); return; }
    if (sys && s.charAt(0) === "♪") { el.classList.add("fn-hum"); el.textContent = s; humNotes(el); return; }
    s.split("\uE0F1").forEach(function (part, i) { if (i) { var im = document.createElement("img"); im.className = "fn-fang"; im.src = FANG; im.alt = "송곳니"; el.appendChild(im); } if (part) el.appendChild(document.createTextNode(part)); });
    if (sys) el.classList.add(/^[🎲🪙]/u.test(s) ? "fn-dice" : "fn-sys");
    if (m && m[1] === "R") el.classList.add("fn-bleed");
    if (m && m[1] === "T") { var th = document.createElement("span"); th.className = "fn-think"; th.textContent = "…목말라"; el.appendChild(th); }
    if (sys && /♥$/.test(s)) for (var k = 0; k < 6; k++) { var h = document.createElement("span"); h.className = "fn-heart"; h.textContent = "♥"; h.style.setProperty("--dx", (Math.random() * 40 - 20) + "px"); h.style.animationDelay = (k * .12) + "s"; el.appendChild(h); }
    if (sys && /짠!/.test(s)) clink();
  }
  function dieInto(el, who, n, max) {
    var d = document.createElement("span"), res = document.createElement("span"), k = 0;
    d.className = "fn-die roll" + (max > 6 ? " big" : ""); res.className = "fn-res wait"; res.textContent = who + ": " + n + " (1~" + max + ")";
    el.appendChild(d); el.appendChild(res); d.textContent = 1 + Math.floor(Math.random() * max);
    var iv = setInterval(function () { d.textContent = 1 + Math.floor(Math.random() * max); if (k++ % 2 === 0) tone(900 + Math.random() * 500, 0, .03, .015, "square"); }, 70);
    setTimeout(function () { clearInterval(iv); d.textContent = n; d.classList.add("fn-pop"); res.classList.remove("wait"); tone(1320, 0, .35, .03, "triangle"); }, 900);
  }
  function coinInto(el, who, front) {
    var c = document.createElement("span"), res = document.createElement("span"), k = 0;
    c.className = "fn-coin flip"; c.textContent = "앞"; res.className = "fn-res wait"; res.textContent = who + ": " + (front ? "앞면" : "뒷면");
    el.appendChild(c); el.appendChild(res); tone(1500, 0, .15, .03, "triangle");
    var iv = setInterval(function () { k++; c.classList.toggle("back", k % 2 === 1); c.textContent = k % 2 ? "뒤" : "앞"; }, 100);
    setTimeout(function () { clearInterval(iv); c.classList.toggle("back", !front); c.textContent = front ? "앞" : "뒤"; c.classList.add("fn-pop"); res.classList.remove("wait"); tone(1100, 0, .25, .03, "triangle"); }, 1000);
  }
  function humNotes(el) {
    var t0 = Date.now(), iv = setInterval(function () {
      if (!el.isConnected || Date.now() - t0 > 9500) { clearInterval(iv); return; }
      var n = document.createElement("span"); n.className = "fn-nt"; n.textContent = ["♪", "♫", "♩", "♬"][Math.floor(Math.random() * 4)];
      n.style.setProperty("--dx", (Math.random() * 30 - 15) + "px"); n.style.setProperty("--r", (Math.random() * 40 - 20) + "deg"); n.style.marginLeft = (Math.random() * 40 - 20) + "px";
      el.appendChild(n); setTimeout(function () { n.remove(); }, 2700);
    }, 800);
  }
  /* 보내기 전에 말을 바꾼다 (갈증·감염) — 명령어(/…)는 그대로 */
  var THIRST_AT = /^(plaza|cata|prayer|room:)/;
  function out(t, place) {
    t = String(t || ""); if (t.charAt(0) === "/") return t;
    var p = P(), s = t.slice(0, 56);
    if (p.job === "성직자" && ST.infected && Math.random() < .3) {
      var cut = s.split(" "), i = Math.floor(Math.random() * (cut.length + 1)); cut.splice(i, 0, "\uE0F1"); s = cut.join(" ").slice(0, 57);
    }
    if (p.job === "뱀파이어" && THIRST_AT.test(String(place || ""))) {
      var r = ratio("thirst");
      if (r >= .5 && Math.random() < .2 + Math.min(1, (r - .5) / .5) * .4) s += Math.random() < .55 ? "\u0002T" : "\u0002R";
    }
    return s;
  }
  /* 말한 뒤: 취했으면 딸꾹 (drunk.js 와 같은 확률) */
  var HIC = ["*딸꾹*", "*딸꾹…*", "*딸꾹!*"];
  function after(place, xy) {
    var ch = window.LibidoDrunk && window.LibidoDrunk.chance ? window.LibidoDrunk.chance() : 0;
    if (!ch || Math.random() >= ch) return;
    setTimeout(function () { mu("church:say", { text: "\u0001" + HIC[Math.floor(Math.random() * HIC.length)], x: xy[0], y: xy[1], place: place }).catch(function () {}); }, 1200);
  }
  /* 다른 사람을 누르면 나오는 메뉴에 더할 것 */
  /* (2027-01-01) mine: 지금 내 자리 [x,y] 를 돌려주는 함수 — 실시간 서버로 옮긴 뒤 나루에 적힌 자리가 늦어서, 지금 자리를 같이 보낸다 */
  function menu(t, place, say, mine) {
    var it = [
      ["🖐 하이파이브", function () { touch(t, "five", say, mine); }],
      ["🤗 포옹", function () { touch(t, "hug", say, mine); }],
      ["🖼 초상화", function () { ptAsk(t, say); }]   /* (2026-12-28) */
    ];
    if (place === "tavern") it.push(["🍺 술 내기", function () {
      mu("church:funDuelAsk", { to: t.id }).then(function () { say("🍺 " + esc(t.nick) + "님에게 술 내기를 걸었어요. 받아 주길 기다려요.", 6000); duelPoke(); }, function (e) { say("⚠ " + esc(e && e.message || "걸지 못했어요")); });
    }]);
    return it;
  }
  function touch(t, kind, say, mine) {
    var a = { to: t.id, kind: kind };
    try { var m = mine && mine(); if (m && isFinite(m[0]) && isFinite(m[1])) { a.mx = Math.round(m[0]); a.my = Math.round(m[1]); } } catch (e) {}
    if (isFinite(t.x) && isFinite(t.y)) { a.tx = Math.round(t.x); a.ty = Math.round(t.y); }
    mu("church:funTouch", a).then(function (r) { say((kind === "hug" ? "🤗 " : "🖐 ") + esc(t.nick) + "님과 " + (kind === "hug" ? "포옹했어요." : "하이파이브!") + (r && r.rel ? " 관계도가 조금 올랐어요 ♥" : ""), 5000); },
      function (e) { say("⚠ " + esc(e && e.message || "할 수 없어요")); });
  }

  /* ---------- 장소에 붙이기 (room/meet.js attach 가 libido:meet 를 알린다) ---------- */
  var NP = null; function naruAnon() { if (!NP) NP = import(SDK).then(function (m) { return m.createNaru({ site: "444" }); }); return NP; }
  window.addEventListener("libido:meet", function (e) {
    var d = e.detail || {}; if (!d.ov) return;
    if (d.place === "plaza") setTimeout(function () { plaza(d); }, 50);
    setTimeout(function () { catFollow(d); }, 60);   /* (2026-12-27) 사료 먹은 검은 고양이는 어느 장소든 따라온다 */
    setTimeout(function () { ptListen(d); }, 70);   /* (2026-12-28) 초상화 부탁 듣기 (어느 장소든) */
    if (d.place === "tavern") setTimeout(function () { tavern(d); }, 50);
    if (d.place === "cata") setTimeout(function () { cata(d); }, 50);
    if (d.place === "prayer") setTimeout(function () { prayer(d); }, 50);
  });
  /* ---------- (2026-12-27) 검은 고양이 따라오기 (서버 church:funCat) ----------
     CS = { owner, nick, until, nap, now, food } · 20초마다(장소에 있을 때만) 새로 받는다
     따라가는 고양이(.fn-catf)는 누를 수 없다 — 누르면 그 자리로 걸어간다 */
  var CS = null, CSAT = 0, CSP = null, CSPT = 0;
  var FOODIC = "<i class='fn-ic' style=\"background-image:url('" + FOODURL() + "')\"></i>";
  function FOODURL() { return (window.__FUNIC && window.__FUNIC["고양이 사료"]) || "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' shape-rendering='crispEdges'><path fill='#5a3a20' d='M3 4h10v11H3z'/><path fill='#c89a58' d='M4 5h8v9H4z'/><path fill='#141016' d='M6 7h4v3H6zM6 6h1v1H6zM9 6h1v1H9z'/><path fill='#e8d060' d='M7 8h1v1H7z'/><path fill='#8ab0d0' d='M5 11h6v2H5z'/></svg>").replace(/'/g, "%27"); }
  function catNow() { return CS ? CS.now + (Date.now() - CSAT) : Date.now(); }
  function catSet(r) { if (r && r.now) { CS = r; CSAT = Date.now(); } }
  function catHungry() { var c = (CS && CS.cyc) || 1200000, h = (CS && CS.hung) || 300000; return catMode() === "home" && (catNow() % c) < h; }
  var CANSV = SV("0 0 10 11", "<path fill='#f0d4a5' d='M0 0h10v9H0z'/><path fill='#140a0e' d='M1 1h8v7H1z'/><path fill='#f0d4a5' d='M4 9h2v2H4z'/><path fill='#8a9aa8' d='M2 2h6v5H2z'/><path fill='#c8d4dc' d='M2 2h6v1H2z'/><path fill='#d05040' d='M2 4h6v2H2z'/><path fill='#f0e0a0' d='M4 4h2v1H4z'/>");
  function catMode() { if (!CS || !CS.owner) return "home"; var t = catNow(); return CS.until > t ? "away" : CS.nap > t ? "nap" : "home"; }
  function catPoll(force) {
    if (CSP && !force) return CSP;
    CSPT = Date.now();
    CSP = mu("church:funCat", { act: "state" }).then(function (r) { catSet(r); }, function () {}).then(function () { CSP = null; });
    return CSP;
  }
  var catT0 = null;
  var CAT_EAT = {};
  function catFollow(d) {
    var ov = d.ov, W = d.W, H = d.H; if (!ov || ov.querySelector(".fn-catf")) return;
    var f = document.createElement("div"); f.className = "fn-obj fn-catf"; f.innerHTML = CAT; f.style.width = pct(16, W); f.style.display = "none"; f.setAttribute("aria-hidden", "true"); ov.appendChild(f);
    /* (2026-12-29) 은방울 목걸이로 데려간 고양이 — 머리 위에 「○○의 고양이 🔔」 · 가끔 딸랑 */
    var tag = document.createElement("span"); tag.className = "fn-cattag"; tag.style.display = "none"; ov.appendChild(tag); var ring = 0;
    var cx = null, cy = 0, dir = -1, trail = [], still = 0, last = null;
    catPoll(true);
    if (!catT0) catT0 = setInterval(function () { if (document.querySelector(".fn-catf")) catPoll(); }, 20000);
    var t = setInterval(function () {
      if (!ov.isConnected) { clearInterval(t); return; }
      if (catMode() !== "away") { f.style.display = "none"; tag.style.display = "none"; cx = null; trail = []; return; }
      var me = String(P().member || ""), tp = null;
      if (CS.owner === me && d.pos) { var p = d.pos(); tp = { x: p[0], y: p[1] }; }
      else if (d.oth) { var o = d.oth()[CS.owner]; if (o) tp = { x: o.x, y: o.y }; }
      if (!tp) { f.style.display = "none"; tag.style.display = "none"; cx = null; trail = []; return; }
      var moved = !last || Math.abs(tp.x - last.x) + Math.abs(tp.y - last.y) > .3; last = tp;
      if (moved) { trail.push(tp); still = 0; } else still++;
      if (trail.length > 60) trail.shift();
      var lag = trail.length > 10 ? trail[trail.length - 10] : trail[0] || tp, side = lag.x <= tp.x ? -1 : 1;
      var gx = lag.x + side * 10, gy = lag.y + 1;
      if (cx === null) { cx = gx; cy = gy; }
      var dx = gx - cx, dy = gy - cy, dist = Math.hypot(dx, dy), walk = dist > 1.2;
      if (walk) { var sp = Math.min(dist, 2.6); cx += dx / dist * sp; cy += dy / dist * sp; if (Math.abs(dx) > .4) dir = dx > 0 ? 1 : -1; }
      else dir = tp.x > cx ? 1 : -1;
      f.style.display = ""; f.style.left = pct(cx, W); f.style.top = pct(cy, H);
      if (CS.bell) { tag.textContent = (CS.nick || "누군가") + "의 고양이 🔔"; tag.style.display = ""; tag.style.left = pct(cx, W); tag.style.top = pct(cy - 13, H);
        if (++ring % 360 === 200 && walk) { var rb = sayAt(ov, W, H, cx, cy - 20, "딸랑~", 1600); rb.style.zIndex = 3; } } else tag.style.display = "none";
      /* (2026-12-28) 사료를 먹은 직후엔 고양이 머리 위에 "냠냠… 야옹!" (예전엔 사료를 준 사람 머리 위에 떴다) */
      var ek = CS.owner + ":" + CS.until;
      if (!CAT_EAT[ek] && CS.go && catNow() - (CS.until - CS.go) < 30000) { CAT_EAT[ek] = 1; var eb = sayAt(ov, W, H, cx, cy - 14, "🐈‍⬛ 냠냠… 야옹!", 3500, "검은 고양이"); eb.style.zIndex = 3; }
      f.classList.toggle("walk", walk); f.classList.toggle("fn-nap", !walk && still > 400);
      f.firstChild.style.transform = dir > 0 ? "scaleX(-1)" : "";
      if (!walk && still === 160 && Math.random() < .5) { var b = sayAt(ov, W, H, cx, cy - 14, Math.random() < .5 ? "그르릉…" : "냐앙~", 2500); b.style.zIndex = 3; }
    }, 50);
  }
  function sayAt(ov, W, H, x, y, text, ms, who) {
    var s = document.createElement("div"); s.className = "fn-say"; s.textContent = text;
    if (who) { var w = document.createElement("span"); w.className = "fn-who"; w.textContent = who; s.insertBefore(w, s.firstChild); } s.style.left = pct(x, W); s.style.top = pct(y, H); ov.appendChild(s);
    setTimeout(function () { s.style.opacity = 0; }, (ms || 5000) - 600); setTimeout(function () { s.remove(); }, ms || 5000);
    /* 화면 위·옆으로 잘리면 아래로 뒤집거나 안쪽으로 민다 */
    try {
      var ow = ov.clientWidth, bw = s.offsetWidth, bh = s.offsetHeight, top = s.offsetTop, lf = s.offsetLeft;
      if (top - bh < 2) { s.classList.add("down"); s.style.top = pct(y + 26, H); }
      var dx = 0; if (lf - bw / 2 < 2) dx = 2 - (lf - bw / 2); else if (lf + bw / 2 > ow - 2) dx = (ow - 2) - (lf + bw / 2);
      if (dx) { s.style.marginLeft = dx + "px"; s.style.setProperty("--tail", (-dx) + "px"); }
    } catch (e) {}
    return s;
  }
  function obj(ov, W, H, x, y, w, html, label) {
    var o = document.createElement("div"); o.className = "fn-obj"; o.innerHTML = html; o.style.left = pct(x, W); o.style.top = pct(y, H); o.style.width = pct(w, W);
    o.setAttribute("role", "button"); o.tabIndex = 0; o.setAttribute("aria-label", label); o.title = label; ov.appendChild(o);
    o.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); o.click(); } });
    return o;
  }

  /* ----- (2026-12-24) 카타콤 홀: 해골 더미 뒤지기 (하루 1번, 서버 church:funSkull) ----- */
  /* (2026-12-29) 해골 더미를 더 진짜같이: 손으로 찍은 13×15 해골 세 개(눈구멍·콧구멍·윗니) + 뼈 + 바닥 그림자, 40×26 (skull/hand.py) */
  var SKULL = SV("0 0 40 26", [[17,2,5,1,"#221412"],[15,3,2,1,"#221412"],[17,3,4,1,"#ece0c4"],[21,3,1,1,"#d0c09e"],[22,3,2,1,"#221412"],[14,4,1,1,"#221412"],[15,4,4,1,"#ece0c4"],[19,4,4,1,"#d0c09e"],[23,4,1,4,"#a2906e"],[24,4,1,1,"#221412"],[13,5,1,4,"#221412"],[14,5,3,1,"#ece0c4"],[17,5,6,1,"#d0c09e"],[24,5,1,4,"#76644c"],[25,5,1,6,"#221412"],[14,6,2,1,"#ece0c4"],[16,6,7,1,"#d0c09e"],[14,7,1,1,"#ece0c4"],[15,7,1,1,"#d0c09e"],[16,7,1,1,"#a2906e"],[17,7,2,1,"#76644c"],[19,7,2,2,"#d0c09e"],[21,7,2,1,"#76644c"],[14,8,1,1,"#d0c09e"],[15,8,1,1,"#76644c"],[16,8,3,1,"#100808"],[21,8,3,1,"#100808"],[8,9,6,1,"#221412"],[14,9,1,1,"#a2906e"],[15,9,4,1,"#100808"],[19,9,1,1,"#a2906e"],[20,9,1,1,"#d0c09e"],[21,9,4,1,"#100808"],[6,10,2,1,"#221412"],[8,10,4,1,"#fcf6e4"],[12,10,1,1,"#ece0c4"],[13,10,2,1,"#221412"],[15,10,1,1,"#76644c"],[16,10,2,1,"#100808"],[18,10,1,1,"#76644c"],[19,10,2,1,"#a2906e"],[21,10,1,1,"#76644c"],[22,10,2,1,"#100808"],[24,10,1,1,"#76644c"],[27,10,5,1,"#221412"],[5,11,1,1,"#221412"],[6,11,4,1,"#fcf6e4"],[10,11,4,1,"#ece0c4"],[14,11,1,4,"#d0c09e"],[15,11,1,1,"#221412"],[16,11,1,1,"#76644c"],[17,11,2,1,"#d0c09e"],[19,11,1,1,"#281814"],[20,11,2,1,"#d0c09e"],[22,11,1,2,"#a2906e"],[23,11,1,2,"#76644c"],[24,11,3,1,"#221412"],[27,11,1,1,"#ece0c4"],[28,11,4,1,"#fcf6e4"],[32,11,2,1,"#221412"],[4,12,1,6,"#221412"],[5,12,3,1,"#fcf6e4"],[8,12,6,1,"#ece0c4"],[15,12,1,3,"#a2906e"],[16,12,1,4,"#221412"],[17,12,1,1,"#d0c09e"],[18,12,3,1,"#281814"],[21,12,1,1,"#d0c09e"],[24,12,1,1,"#221412"],[25,12,1,4,"#d0c09e"],[26,12,4,1,"#ece0c4"],[30,12,4,1,"#fcf6e4"],[34,12,1,1,"#221412"],[5,13,2,1,"#fcf6e4"],[7,13,7,1,"#ece0c4"],[17,13,1,1,"#a2906e"],[18,13,3,1,"#d0c09e"],[21,13,1,1,"#a2906e"],[22,13,1,1,"#76644c"],[23,13,1,2,"#221412"],[24,13,1,3,"#a2906e"],[26,13,6,1,"#ece0c4"],[32,13,3,1,"#fcf6e4"],[35,13,1,6,"#221412"],[5,14,1,1,"#fcf6e4"],[6,14,1,1,"#ece0c4"],[7,14,1,1,"#d0c09e"],[8,14,2,1,"#76644c"],[10,14,2,2,"#ece0c4"],[12,14,2,1,"#76644c"],[17,14,1,1,"#786850"],[18,14,1,1,"#d0c09e"],[19,14,1,1,"#786850"],[20,14,1,1,"#d0c09e"],[21,14,1,1,"#786850"],[22,14,1,1,"#d0c09e"],[26,14,7,1,"#ece0c4"],[33,14,2,1,"#fcf6e4"],[5,15,1,1,"#ece0c4"],[6,15,1,1,"#76644c"],[7,15,3,2,"#100808"],[12,15,3,1,"#100808"],[15,15,1,1,"#76644c"],[17,15,1,1,"#d0c09e"],[18,15,1,1,"#221412"],[19,15,1,1,"#d0c09e"],[20,15,1,1,"#221412"],[21,15,1,1,"#d0c09e"],[22,15,2,1,"#221412"],[26,15,2,1,"#76644c"],[28,15,2,2,"#ece0c4"],[30,15,2,1,"#76644c"],[32,15,1,1,"#d0c09e"],[33,15,1,1,"#ece0c4"],[34,15,1,1,"#fcf6e4"],[5,16,1,2,"#d0c09e"],[6,16,1,1,"#78181e"],[10,16,1,1,"#d0c09e"],[11,16,1,1,"#ece0c4"],[12,16,4,1,"#100808"],[16,16,2,1,"#221412"],[19,16,1,1,"#221412"],[21,16,1,1,"#221412"],[23,16,1,3,"#221412"],[24,16,1,1,"#76644c"],[25,16,3,1,"#100808"],[30,16,3,1,"#100808"],[33,16,1,1,"#76644c"],[34,16,1,1,"#ece0c4"],[6,17,1,1,"#76644c"],[7,17,2,1,"#100808"],[9,17,1,1,"#76644c"],[10,17,2,1,"#d0c09e"],[12,17,1,1,"#76644c"],[13,17,2,1,"#100808"],[15,17,1,1,"#76644c"],[16,17,1,1,"#221412"],[24,17,4,1,"#100808"],[28,17,1,1,"#ece0c4"],[29,17,1,1,"#d0c09e"],[30,17,4,1,"#100808"],[34,17,1,2,"#d0c09e"],[5,18,1,2,"#221412"],[6,18,1,1,"#d0c09e"],[7,18,1,1,"#a2906e"],[8,18,2,1,"#ece0c4"],[10,18,1,1,"#281814"],[11,18,2,1,"#ece0c4"],[13,18,1,2,"#d0c09e"],[14,18,1,2,"#a2906e"],[15,18,2,1,"#221412"],[24,18,1,1,"#76644c"],[25,18,2,1,"#100808"],[27,18,1,1,"#76644c"],[28,18,2,1,"#d0c09e"],[30,18,1,1,"#76644c"],[31,18,2,1,"#100808"],[33,18,1,1,"#76644c"],[6,19,1,1,"#a2906e"],[7,19,1,1,"#d0c09e"],[8,19,1,1,"#ece0c4"],[9,19,3,1,"#281814"],[12,19,1,1,"#ece0c4"],[15,19,1,1,"#221412"],[16,19,2,1,"#d0c09e"],[18,19,1,2,"#221412"],[24,19,1,2,"#221412"],[25,19,1,2,"#a2906e"],[26,19,1,2,"#d0c09e"],[27,19,2,1,"#ece0c4"],[29,19,1,1,"#281814"],[30,19,2,1,"#ece0c4"],[32,19,1,1,"#a2906e"],[33,19,1,1,"#d0c09e"],[34,19,1,2,"#221412"],[4,20,3,1,"#221412"],[7,20,1,1,"#a2906e"],[8,20,1,1,"#d0c09e"],[9,20,3,1,"#ece0c4"],[12,20,1,1,"#d0c09e"],[13,20,1,1,"#a2906e"],[14,20,1,1,"#221412"],[15,20,2,1,"#76644c"],[17,20,1,1,"#a2906e"],[22,20,1,2,"#221412"],[23,20,1,1,"#d0c09e"],[27,20,1,1,"#ece0c4"],[28,20,3,1,"#281814"],[31,20,1,1,"#ece0c4"],[32,20,1,1,"#d0c09e"],[33,20,1,1,"#a2906e"],[2,21,1,2,"#221412"],[3,21,3,1,"#d0c09e"],[6,21,1,1,"#221412"],[7,21,1,1,"#f4ecd4"],[8,21,1,1,"#786850"],[9,21,1,1,"#f4ecd4"],[10,21,1,1,"#786850"],[11,21,1,1,"#f4ecd4"],[12,21,1,1,"#786850"],[13,21,1,1,"#f4ecd4"],[14,21,6,1,"#221412"],[23,21,1,1,"#a2906e"],[24,21,1,1,"#76644c"],[25,21,1,1,"#221412"],[26,21,1,1,"#a2906e"],[27,21,1,1,"#d0c09e"],[28,21,3,1,"#ece0c4"],[31,21,1,1,"#d0c09e"],[32,21,1,1,"#a2906e"],[33,21,1,2,"#221412"],[35,21,2,1,"#221412"],[3,22,1,1,"#a2906e"],[4,22,3,1,"#76644c"],[7,22,1,1,"#221412"],[8,22,1,1,"#f4ecd4"],[9,22,1,1,"#221412"],[10,22,1,1,"#f4ecd4"],[11,22,1,1,"#221412"],[12,22,1,1,"#f4ecd4"],[13,22,1,1,"#221412"],[14,22,7,1,"#ece0c4"],[21,22,1,1,"#221412"],[23,22,3,1,"#221412"],[26,22,1,1,"#f4ecd4"],[27,22,1,1,"#786850"],[28,22,1,1,"#f4ecd4"],[29,22,1,1,"#786850"],[30,22,1,1,"#f4ecd4"],[31,22,1,1,"#786850"],[32,22,1,1,"#f4ecd4"],[34,22,4,1,"#d0c09e"],[38,22,1,2,"#221412"],[3,23,1,2,"#2e1e1c",0.09],[4,23,1,2,"#2e1e1c",0.14],[5,23,1,2,"#2e1e1c",0.19],[6,23,1,2,"#2e1e1c",0.23],[7,23,1,2,"#2e1e1c",0.27],[8,23,1,1,"#221412"],[9,23,5,1,"#ece0c4"],[14,23,6,1,"#a2906e"],[20,23,1,2,"#2e1e1c",0.67],[21,23,1,2,"#2e1e1c",0.64],[22,23,1,2,"#2e1e1c",0.61],[23,23,1,2,"#2e1e1c",0.58],[24,23,1,2,"#2e1e1c",0.56],[25,23,1,2,"#2e1e1c",0.53],[26,23,1,1,"#221412"],[27,23,1,1,"#f4ecd4"],[28,23,1,1,"#221412"],[29,23,1,1,"#f4ecd4"],[30,23,1,1,"#221412"],[31,23,1,1,"#f4ecd4"],[32,23,1,1,"#221412"],[33,23,4,1,"#76644c"],[37,23,1,1,"#a2906e"],[8,24,1,1,"#2e1e1c",0.31],[9,24,6,1,"#a2906e"],[15,24,1,1,"#2e1e1c",0.53],[16,24,1,1,"#2e1e1c",0.56],[17,24,1,1,"#2e1e1c",0.58],[18,24,1,1,"#2e1e1c",0.61],[19,24,1,1,"#2e1e1c",0.64],[26,24,1,1,"#2e1e1c",0.5],[27,24,1,1,"#221412"],[28,24,1,1,"#2e1e1c",0.44],[29,24,1,1,"#221412"],[30,24,1,1,"#2e1e1c",0.38],[31,24,1,1,"#221412"],[32,24,1,1,"#2e1e1c",0.31],[33,24,1,1,"#2e1e1c",0.27],[34,24,1,1,"#2e1e1c",0.23],[35,24,1,1,"#2e1e1c",0.19],[36,24,1,1,"#2e1e1c",0.14],[37,24,1,1,"#221412"],[8,25,7,1,"#221412"]].map(function (r) { return "<rect x='" + r[0] + "' y='" + r[1] + "' width='" + r[2] + "' height='" + r[3] + "' fill='" + r[4] + "'" + (r[5] != null ? " fill-opacity='" + r[5] + "'" : "") + "/>"; }).join(""));
  var LOOT_IC = {
    "녹슨 단추": SV("0 0 12 12", "<rect x='3' y='2' width='6' height='8' fill='#8a4a24'/><rect x='2' y='3' width='8' height='6' fill='#8a4a24'/><rect x='3' y='3' width='6' height='6' fill='#b86a34'/><rect x='4' y='5' width='1' height='1' fill='#3a1a0a'/><rect x='7' y='5' width='1' height='1' fill='#3a1a0a'/><rect x='4' y='7' width='1' height='1' fill='#3a1a0a'/><rect x='7' y='7' width='1' height='1' fill='#3a1a0a'/><rect x='8' y='3' width='1' height='2' fill='#5a7a5a'/>"),
    "이빨": SV("0 0 12 12", "<rect x='3' y='2' width='6' height='4' fill='#f6eed6'/><rect x='3' y='6' width='2' height='4' fill='#e8dcc0'/><rect x='7' y='6' width='2' height='4' fill='#e8dcc0'/><rect x='4' y='2' width='4' height='1' fill='#fffaf0'/>"),
    "일기 쪽지": SV("0 0 12 12", "<rect x='2' y='2' width='8' height='9' fill='#e9dcbc'/><rect x='3' y='4' width='6' height='1' fill='#7a5a3a'/><rect x='3' y='6' width='5' height='1' fill='#7a5a3a'/><rect x='3' y='8' width='6' height='1' fill='#7a5a3a'/><rect x='9' y='2' width='1' height='2' fill='#b09868'/>")
  };
  var LOOT_TX = { "녹슨 단추": ["녹슨 단추를 주웠어요", "누군가의 외투에서 떨어진 단추. 초록 녹이 슬었다."], "이빨": ["이빨을 주웠어요", "작고 뾰족하다… 사람의 것일까?"], "일기 쪽지": ["일기 쪽지를 주웠어요", "바스러질 듯한 종이에 한 줄이 적혀 있다."] };
  var PILE_AT = [356, 336];
  function cata(d) {
    var ov = d.ov, W = d.W, H = d.H; if (ov.querySelector(".fn-pile")) return;
    var pile = obj(ov, W, H, PILE_AT[0], PILE_AT[1], 40, SKULL, "해골 더미 (하루 1번 뒤지기)"), busy = false, card = null, bub = null;
    pile.classList.add("fn-pile", "fn-glow");
    function close() { if (card) { card.remove(); card = null; } }
    function talk(t, ms) { if (bub) bub.remove(); bub = sayAt(ov, W, H, PILE_AT[0] - 10, PILE_AT[1] - 22, t, ms, "해골 더미"); }
    pile.addEventListener("click", function (e) {
      e.stopPropagation(); if (busy) return; busy = true; ac();
      if (pile.classList.contains("done")) { talk("…오늘은 더 나올 게 없다.", 2500); busy = false; return; }
      pile.classList.remove("rattle"); void pile.offsetWidth; pile.classList.add("rattle");
      for (var i = 0; i < 5; i++) tone(180 + Math.random() * 220, i * .07, .06, .025, "square");
      for (var j = 0; j < 4; j++) (function (j) { var b = document.createElement("span"); b.className = "fn-bone"; b.style.left = pct(PILE_AT[0] - 4, W); b.style.top = pct(PILE_AT[1] - 12, H); b.style.setProperty("--dx", (Math.random() * 50 - 25) + "px"); b.style.animationDelay = (j * .06) + "s"; ov.appendChild(b); setTimeout(function () { b.remove(); }, 1000); })(j);
      talk("덜그럭… 덜그럭…", 1400);
      var t0 = Date.now();
      mu("church:funSkull").then(function (r) {
        setTimeout(function () {
          busy = false; pile.classList.add("done");
          if (!r || r.done || !r.item) { talk("…오늘은 더 나올 게 없다.", 2500); return; }
          close(); var tx = LOOT_TX[r.item] || [r.item + "을(를) 주웠어요", ""];
          card = document.createElement("div"); card.className = "fn-card"; card.setAttribute("role", "dialog"); card.setAttribute("aria-label", tx[0]);
          card.innerHTML = (LOOT_IC[r.item] || "") + "<b></b><small></small>" + (r.diary ? "<div class='fn-paper'><span></span><i></i></div>" : "") + "<button type='button'>가방에 넣기</button>";
          card.querySelector("b").textContent = tx[0]; card.querySelector("small").textContent = tx[1];
          if (r.diary) { card.querySelector(".fn-paper span").textContent = "“" + r.diary[0] + "”"; card.querySelector(".fn-paper i").textContent = "— " + r.diary[1]; }
          card.querySelector("button").addEventListener("click", function (ev) { ev.stopPropagation(); close(); });
          card.addEventListener("pointerdown", function (ev) { ev.stopPropagation(); });
          ov.appendChild(card); requestAnimationFrame(function () { card.classList.add("show"); }); tone(1320, 0, .4, .04, "triangle");
        }, Math.max(0, 1100 - (Date.now() - t0)));
      }, function (err) { busy = false; talk((err && err.message) || "…손이 닿지 않는다.", 3000); });
    });
    document.addEventListener("pointerdown", function (e) { if (card && !card.contains(e.target)) close(); });
  }

  /* ----- (2026-12-24) 기도실: 30초 동안 가만히 서 있으면 흥얼거림 (소리 없이, 말풍선 10초 + 음표 · 서버 church:funHum) ----- */
  var HUM_STILL = 30000;
  function prayer(d) {
    if (!d.pos || d.ov.__fnHum) return; d.ov.__fnHum = 1;
    var last = null, since = Date.now(), sent = false;
    var iv = setInterval(function () {
      if (!d.cv || !d.cv.isConnected) { clearInterval(iv); d.ov.__fnHum = 0; return; }
      if (d.cv.offsetParent === null || document.hidden) { since = Date.now(); return; }
      var p = d.pos() || [0, 0], k = Math.round(p[0]) + "," + Math.round(p[1]);
      if (k !== last) { last = k; since = Date.now(); sent = false; return; }
      if (!sent && Date.now() - since >= HUM_STILL) { sent = true; mu("church:funHum").catch(function () {}); }
    }, 1000);
  }

  /* ----- 광장: 까마귀 · 고양이 · 묘비 · 자정의 종 ----- */
  var PERCH = [[240, 28], [186, 60], [296, 62]], CATAT = [70, 252];
  var GV = { gv5: [16, 22], gv6: [16, 22], gv7: [16, 22], gv8: [16, 22], gv9: [16, 22], gv10: [16, 22], gv12: [16, 22], gv13: [16, 20], gv14: [16, 24], gv15: [22, 37], gv16: [22, 31], gv20: [22, 37], gv21: [22, 31] };
  function idOf(x, y) { return ((Math.round(x) + 256) & 1023) * 1024 + ((Math.round(y) + 256) & 1023); }
  function plaza(d) {
    var ov = d.ov, W = d.W, H = d.H, say = d.say || function () {};
    if (ov.querySelector(".fn-crow")) return;
    /* 까마귀 */
    var crowBub = null, at = Math.floor(Math.random() * 3), away = false, crow = obj(ov, W, H, 0, 0, 22, CROW, "지붕 위 까마귀 (눌러서 쓰다듬기)");
    crow.classList.add("fn-crow", "fn-glow");
    function perch() { crow.classList.remove("fly"); crow.style.transition = "none"; crow.style.transform = ""; crow.style.left = pct(PERCH[at][0], W); crow.style.top = pct(PERCH[at][1], H); }
    perch();
    crow.addEventListener("click", function (e) {
      e.stopPropagation(); if (away) return; away = true; caw();
      var cx = PERCH[at][0], cy = PERCH[at][1] - 12;
      if (crowBub) crowBub.remove(); crowBub = sayAt(ov, W, H, cx, cy, "까악!", 1800, "까마귀");
      mu("church:funCrow").then(function (r) { if (crowBub) crowBub.remove(); crowBub = sayAt(ov, W, H, cx, cy + 4, "까악… 오늘 날 쓰다듬은 사람은 " + (r.today || 1) + "명. 너는 " + (r.mine || 1) + "번째다, 까악.", 6000, "까마귀"); }, function () {});
      setTimeout(function () { crow.style.transition = ""; crow.classList.add("fly"); crow.style.transform = "translate(140%,-300%) scaleX(-1)"; }, 700);
      setTimeout(function () { at = (at + 1 + Math.floor(Math.random() * 2)) % 3; perch(); away = false; }, 6000);
    });
    /* 검은 고양이 — 누르면 바로 소문 · (2026-12-27) 서버에 한 마리, 선착순 5분 길들이기 (2026-12-29 · 은방울 목걸이를 끼면 30분) (서버 church:funCat · 아래 catFollow)
       배고픈 시간(20분마다 5분)에는 머리 위에 통조림이 뜨고, 통조림을 누르면 고양이 사료 1개를 준다
       누가 데려가면 제자리가 비고(빈자리를 누르면 "○○님을 따라갔어요"), 따라다닌 뒤 돌아와 10분 낮잠(누르면 zzz…) */
    var cat = obj(ov, W, H, CATAT[0], CATAT[1], 16, CAT, "검은 고양이 (눌러서 소문 듣기)"), catT = 0;
    cat.classList.add("fn-glow");
    var zz = document.createElement("span"); zz.className = "fn-zz"; zz.textContent = "z z"; cat.appendChild(zz);
    var can = obj(ov, W, H, CATAT[0] + 1, CATAT[1] - 12, 10, CANSV, "통조림 (눌러서 고양이 사료 주기)"); can.classList.add("fn-can"); can.style.display = "none";
    var gone = obj(ov, W, H, CATAT[0], CATAT[1], 16, "<div style='aspect-ratio:14/12'></div>", "검은 고양이가 없는 자리"); gone.style.display = "none"; gone.style.cursor = "default";
    function homeTick() {
      if (!ov.isConnected) return clearInterval(homeT);
      var m = catMode();
      cat.style.display = m === "away" ? "none" : ""; gone.style.display = m === "away" ? "" : "none";
      can.style.display = catHungry() ? "" : "none";
      cat.classList.toggle("fn-nap", m === "nap"); cat.classList.toggle("fn-glow", m === "home");
    }
    var homeT = setInterval(homeTick, 500); homeTick();
    function bubY() { return CATAT[1] - (can.style.display === "none" ? 14 : 25); }
    function catSay(t, ms) { if (catBub) catBub.remove(); catBub = sayAt(ov, W, H, CATAT[0], bubY(), t, ms || 3500, "검은 고양이"); }
    cat.addEventListener("click", function (e) {
      e.stopPropagation(); if (Date.now() - catT < 700) return; catT = Date.now();
      var m = catMode(); if (m === "away") return;
      if (m === "nap") return catSay("zzz… (" + Math.max(1, Math.ceil((CS.nap - catNow()) / 60000)) + "분 뒤 깨어나요)");
      meow(); if (catBub) { catBub.remove(); catBub = null; }
      qu("church:funRumor").then(function (r) { catBub = sayAt(ov, W, H, CATAT[0] + 4, bubY(), ((r && r.text) || "냐아…"), 7500, "검은 고양이"); }, function () { catSay("냐아…", 3000); });
    });
    gone.addEventListener("click", function (e) { e.stopPropagation(); if (CS && CS.nick) catSay("고양이는 " + CS.nick + "님을 따라갔어요", 3000); });
    can.addEventListener("click", function (e) {
      e.stopPropagation(); if (Date.now() - (can._t || 0) < 1500) return; can._t = Date.now();
      mu("church:funCat", { act: "feed" }).then(function (r) { if (r && r.fail) { catSet(r); homeTick(); return catSay(r.fail, 3500); } catSet(r); homeTick(); meow(); say("🐈‍⬛ 고양이에게 사료를 줬어요. " + (r && r.bell ? "🔔 은방울 목걸이 소리에 30분" : Math.round(((r && r.go) || 300000) / 60000) + "분") + " 동안 졸졸 따라와요!", 6000); },
        function (er) { catPoll(true).then(homeTick); catSay((er && er.message) || "냐아…", 3500); });
    });
    /* (2026-12-24) 고양이·까마귀 말풍선은 허공(그 동물 말고 다른 곳)을 누르면 닫힌다 */
    var catBub = null;
    document.addEventListener("pointerdown", function (e) {
      if (!ov.isConnected) { catBub = crowBub = null; return; }
      if (catBub && !cat.contains(e.target)) { catBub.remove(); catBub = null; }
      if (crowBub && !crow.contains(e.target)) { crowBub.remove(); crowBub = null; }
    }, true);
    /* 묘비 — 유령 메모 */
    var gb = document.createElement("div"); gb.style.cssText = "position:absolute;inset:0;pointer-events:none"; ov.appendChild(gb);
    naruAnon().then(function (n) { return n.collection("maplayout").get("plaza"); }).then(function (doc) {
      ((doc && doc.data && doc.data.items) || []).forEach(function (x) {
        if (!Array.isArray(x) || !GV[x[0]]) return; var s = GV[x[0]], g = idOf(+x[1], +x[2]);
        var h = document.createElement("div"); h.className = "fn-grave"; h.title = "묘비 (눌러서 유령 메모)";
        h.style.left = pct(+x[1], W); h.style.top = pct(+x[2], H); h.style.width = pct(s[0], W); h.style.height = pct(s[1], H);
        h.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); grave(ov, g, say); }, true);
        gb.appendChild(h);
      });
    }, function () {});
    var hideT = setInterval(function () { if (!ov.isConnected) return clearInterval(hideT); var ed = !!document.getElementById("pz-ed"); gb.hidden = ed; crow.hidden = ed; cat.hidden = ed; }, 1000);
    /* 자정의 종: 한국 시간 0시 0분에 광장에 있으면 뎅— 3번 */
    var bellT = setInterval(function () {
      if (!ov.isConnected) return clearInterval(bellT);
      var k = new Date(Date.now() + 9 * 3600000), key = "libido_bell_" + kstDay();
      if (k.getUTCHours() !== 0 || k.getUTCMinutes() !== 0 || k.getUTCSeconds() > 20 || ov.offsetParent === null) return;
      try { if (localStorage.getItem(key)) return; localStorage.setItem(key, "1"); } catch (x) {}
      for (var i = 0; i < 3; i++) (function (i) { setTimeout(function () { toll(0); say("🔔 " + ["뎅—", "뎅— 뎅—", "뎅— 뎅— 뎅…"][i] + " <b>자정의 종</b>이 울려요.", 4000); }, i * 3200); })(i);
    }, 1000);
  }
  function dlg(ov, html) {
    var d = document.createElement("div"); d.className = "ch-dlg"; d.innerHTML = "<div role='dialog' aria-modal='true'>" + html + "</div>"; ov.appendChild(d);
    d.addEventListener("keydown", function (e) { if (e.key === "Escape") d.remove(); e.stopPropagation(); }); d.addEventListener("pointerdown", function (e) { if (e.target === d) d.remove(); });
    return d;
  }
  function grave(ov, g, say) {
    if (ov.querySelector(".ch-dlg")) return;
    mu("church:funMemoRead", { grave: g }).then(function (r) {
      if (r && r.memo) {
        var d = dlg(ov, "<h4>👻 묘비에 붙은 쪽지</h4><p style='font-size:15px;color:#ffe2a0'>「" + esc(r.memo) + "」</p><p class='hint'>쪽지를 읽자 바람에 날아가 버렸어요. 누가 붙였는지는 아무도 몰라요.</p><button type='button' data-x>닫기</button>");
        d.querySelector("[data-x]").onclick = function () { d.remove(); }; d.querySelector("[data-x]").focus(); return;
      }
      if (r && r.mine) { say("👻 내가 붙인 쪽지 「" + esc(r.text) + "」가 아직 그대로 있어요. 누군가 이 묘비를 누르면 읽게 돼요.", 6000); return; }
      var d2 = dlg(ov, "<h4>👻 유령 메모</h4><p>비어 있는 묘비예요. 쪽지를 붙이면 <b>다음에 이 묘비를 누른 한 사람</b>만 읽고, 이름은 남지 않아요. (30자 · 오늘 " + (r ? r.left : 0) + "장 남음 · 3일 뒤 사라짐)</p>" +
        "<input type='text' maxlength='30' placeholder='남길 말 (30자)' aria-label='유령 메모' style='width:100%'><p class='hint' data-e></p><div style='display:flex;gap:6px'><button type='button' data-ok>붙이기</button><button type='button' data-x>그만두기</button></div>");
      var inp = d2.querySelector("input"); inp.focus();
      d2.querySelector("[data-x]").onclick = function () { d2.remove(); };
      function send() { var t = inp.value.trim(); if (!t) return; mu("church:funMemoWrite", { grave: g, text: t }).then(function () { d2.remove(); say("👻 묘비에 쪽지를 살짝 붙였어요.", 4000); }, function (e) { d2.querySelector("[data-e]").textContent = "⚠ " + (e && e.message || "붙이지 못했어요"); }); }
      d2.querySelector("[data-ok]").onclick = send; inp.addEventListener("keydown", function (e) { if (e.key === "Enter") send(); });
    }, function (e) { say("⚠ " + esc(e && e.message || "묘비를 볼 수 없어요")); });
  }

  /* ----- 주점가: 건배 잔 · 술 내기 ----- */
  var GLASS_AT = { x: 104, y: 100 };
  function tavern(d) {
    var ov = d.ov, cv = d.cv, W = d.W, H = d.H, say = d.say || function () {};
    if (ov.querySelector(".fn-glass")) return;
    var me = P().member || "", doneKey = "libido_cheers_" + me + "_" + kstDay();
    var gl = obj(ov, W, H, GLASS_AT.x, GLASS_AT.y, 13, GLASS, "빛나는 술잔 (눌러서 건배, 하루 1번)"); gl.classList.add("fn-glass", "fn-glow");
    function place(p) { gl.style.left = pct(p.x, W); gl.style.top = pct(p.y, H); }
    function done() { try { return !!localStorage.getItem(doneKey); } catch (e) { return false; } }
    if (done()) gl.classList.add("done");
    gl.addEventListener("click", function (e) {
      e.stopPropagation(); if (moving) return;
      if (done()) { say("🍷 오늘은 이미 건배했어요. 밤 12시가 지나면 다시 잔을 들 수 있어요.", 4000); return; }
      clink();
      mu("church:funCheers").then(function (r) {
        try { localStorage.setItem(doneKey, "1"); } catch (x) {} gl.classList.add("done");
        if (B().player && r && r.drunk != null) B().player.drunk = r.drunk;
        if (d.bubble) d.bubble("🍷 짠!", 5000);   /* 내 머리 위 말풍선 (바로) */
        say("🍷 짠! 잔을 비웠어요." + (r && r.near ? " 주변 " + r.near + "명과 함께 짠!" : "") + (r && r.duo && r.duo.length ? " <b>" + r.duo.map(esc).join(", ") + "</b>님도 방금 잔을 들어서 취기가 조금 더 올랐어요." : ""), 6500);
      }, function (x) { var m = x && x.message || "건배하지 못했어요"; if (/이미/.test(m)) { try { localStorage.setItem(doneKey, "1"); } catch (y) {} gl.classList.add("done"); } say("⚠ " + esc(m), 4500); });
    });
    var moving = false;
    qu("church:funConf").then(function (c) {
      if (c && c.glass) { GLASS_AT = c.glass; place(c.glass); }
      if (!c || !c.admin) return;
      var bt = document.createElement("button"); bt.type = "button"; bt.className = "fn-adm"; bt.textContent = "🍷 잔 옮기기"; bt.setAttribute("aria-pressed", "false"); ov.appendChild(bt);
      bt.addEventListener("click", function (e) { e.stopPropagation(); moving = !moving; bt.setAttribute("aria-pressed", String(moving)); bt.textContent = moving ? "🍷 놓을 곳을 누르세요 (취소)" : "🍷 잔 옮기기"; });
      cv.addEventListener("pointerdown", function (e) {
        if (!moving) return; e.preventDefault(); e.stopImmediatePropagation();
        var r = cv.getBoundingClientRect(), x = Math.round((e.clientX - r.left) / r.width * W), y = Math.round((e.clientY - r.top) / r.height * H);
        place({ x: x, y: y }); moving = false; bt.setAttribute("aria-pressed", "false"); bt.textContent = "🍷 잔 옮기기";
        mu("church:funGlass", { x: x, y: y }).then(function () { say("🍷 잔 자리를 저장했어요 (" + x + ", " + y + "). 모두에게 이 자리로 보여요.", 5000); }, function (er) { say("⚠ " + esc(er && er.message || "저장하지 못했어요")); });
      }, true);
    }, function () {});
    duel(ov, say);
  }
  /* 술 내기 창 — 내 내기를 실시간으로 듣는다 (주점가에 있는 동안만) */
  var DUEL = null;
  function duelPoke() { if (DUEL) DUEL.poke(); }
  function duel(ov, say) {
    var box = document.createElement("div"); box.className = "fn-duel"; box.hidden = true; box.setAttribute("role", "status"); ov.appendChild(box);
    var live = null, pollT = null, cur = null, sig = "", busy = false, endShown = {};
    function onState(s) {
      if (!ov.isConnected) return stop();
      var dd = s && s.duel, me = s && s.me;
      if (!dd || dd.status === "no" || (dd.status === "end" && endShown[dd.id] && Date.now() - endShown[dd.id] > 9000)) { box.hidden = true; cur = null; return; }
      cur = dd; var k = JSON.stringify(dd); if (k === sig) return; sig = k;
      var isA = dd.a === me, mine = isA ? dd.ma : dd.mb, theirs = isA ? dd.mb : dd.ma, other = isA ? dd.bnick : dd.anick, last = {}; try { last = JSON.parse(dd.last || "{}"); } catch (e) {}
      box.hidden = false;
      if (dd.status === "ask") {
        if (isA) box.innerHTML = "🍺 <b>" + esc(other) + "</b>님에게 술 내기를 걸었어요. 답을 기다리는 중…<div class='row'><button type='button' data-q>취소</button></div>";
        else box.innerHTML = "🍺 <b>" + esc(other) + "</b>님이 술 내기를 걸었어요! 번갈아 잔을 비우다 먼저 내기 취기 100이 되면 져요. 진 사람은 하루 동안 「술고래 패배자」.<div class='row'><button type='button' data-y>받아들이기</button><button type='button' data-n>거절</button></div>";
      } else if (dd.status === "on") {
        var my = dd.turn === me;
        box.innerHTML = "🍺 술 내기 · " + (my ? "<b>내 차례</b>예요" : "<b>" + esc(other) + "</b>님 차례") + (last.add ? " · 방금 " + (last.who === me ? "내가" : esc(other) + "님이") + " +" + last.add : "") +
          "<div>나 " + mine + "</div><div class='bar'><i style='width:" + mine + "%'></i></div><div>" + esc(other) + " " + theirs + "</div><div class='bar'><i style='width:" + theirs + "%'></i></div>" +
          "<div class='row'><button type='button' data-d" + (my ? "" : " disabled") + ">🍺 잔 비우기</button><button type='button' data-q>포기</button></div>";
      } else if (dd.status === "end") {
        endShown[dd.id] = endShown[dd.id] || Date.now();
        var lost = dd.loser === me;
        box.innerHTML = lost ? "🍺 털썩… 내가 먼저 취해 버렸어요. 하루 동안 「술고래 패배자」 칭호가 붙어요." : "🍺 <b>" + esc(other) + "</b>님이 먼저 쓰러졌어요! 내가 이겼어요.";
        setTimeout(function () { onState({ me: me, duel: cur }); }, 9500);
      }
      var q = box.querySelector("[data-q]"), y = box.querySelector("[data-y]"), n = box.querySelector("[data-n]"), dr = box.querySelector("[data-d]");
      function act(name, a, then) { if (busy) return; busy = true; mu(name, Object.assign({ id: dd.id }, a || {})).then(function (r) { busy = false; if (then) then(r); poll(); }, function (e) { busy = false; say("⚠ " + esc(e && e.message || "할 수 없어요")); poll(); }); }
      if (q) q.onclick = function () { if (dd.status === "on" && !confirm("포기하면 지는 거예요. 정말 포기할까요?")) return; act("church:funDuelQuit"); };
      if (y) y.onclick = function () { act("church:funDuelAnswer", { ok: true }); };
      if (n) n.onclick = function () { act("church:funDuelAnswer", { ok: false }); };
      if (dr) dr.onclick = function () { clink(); act("church:funDuelDrink", {}, function (r) { if (r && B().player) { /* 실제 취기는 다음 갱신 때 맞춰진다 */ } }); };
    }
    function poll() { qu("church:funDuel").then(onState, function () {}); }
    function stop() { if (live) { try { live.close(); } catch (e) {} live = null; } clearInterval(pollT); pollT = null; if (DUEL && DUEL.box === box) DUEL = null; }
    var b = B();
    try { live = b.naru.subscribe("church:funDuel", { token: b.token }, onState, { onError: function () { if (!pollT) pollT = setInterval(poll, 4000); } }); } catch (e) { pollT = setInterval(poll, 4000); }
    var chk = setInterval(function () { if (!ov.isConnected) { clearInterval(chk); stop(); } }, 2000);
    DUEL = { box: box, poke: poll };
  }

  /* ----- 성당: 성가 따라 치기 (파이프오르간 창에 붙인다) ----- */
  var SONGS = [
    { id: "amazing", n: "어메이징 그레이스", m: [67, 72, 76, 72, 76, 74, 72, 69, 67] },
    { id: "funeral", n: "쇼팽 장송 행진곡", m: [72, 72, 72, 72, 75, 74, 74, 72, 72, 71, 72] },
    { id: "star", n: "작은 별", m: [60, 60, 67, 67, 69, 69, 67, 65, 65, 64, 64, 62, 62, 60] }
  ];
  function hymnUI(d) {
    if (d.querySelector(".fn-hy")) return;
    var kb = d.querySelector(".og-kb"); if (!kb) return;
    var bar = document.createElement("div"); bar.className = "fn-hy";
    bar.innerHTML = "<span>🎼 성가 따라 치기:</span>" + SONGS.map(function (s) { return "<button type='button' data-s='" + s.id + "'>" + s.n + "</button>"; }).join("") + "<span class='fn-prog' aria-live='polite'></span>";
    kb.parentNode.insertBefore(bar, kb);
    var song = null, at = 0, miss = 0, prog = bar.querySelector(".fn-prog");
    function base() { var em = d.querySelector(".og-oct em"), m = /(\d)/.exec(em ? em.textContent : ""); return m ? (Number(m[1]) + 1) * 12 : 60; }
    function mark() {
      [].forEach.call(d.querySelectorAll(".og-k.fn-next"), function (k) { k.classList.remove("fn-next"); });
      if (!song) return;
      var i = song.m[at] - base(), k = d.querySelector(".og-k[data-i='" + i + "']");
      if (k) k.classList.add("fn-next");
      prog.textContent = song.n + " " + at + "/" + song.m.length + (k ? "" : " · 옥타브(◀ ▶)를 맞춰 주세요") + (miss ? " · 틀림 " + miss : "");
    }
    [].forEach.call(bar.querySelectorAll("[data-s]"), function (bt) {
      bt.onclick = function () { song = SONGS.filter(function (s) { return s.id === bt.dataset.s; })[0]; at = 0; miss = 0; var pb = d.querySelector("[data-k='piano']"); if (pb) pb.click(); mark(); };
    });
    [].forEach.call(d.querySelectorAll("[data-o]"), function (b) { b.addEventListener("click", function () { setTimeout(mark, 0); }); });
    new MutationObserver(function (ms) {
      if (!song) return;
      ms.forEach(function (m) {
        var k = m.target; if (!k.classList || !k.classList.contains("og-k") || !k.classList.contains("on") || (m.oldValue || "").indexOf(" on") >= 0) return;
        var midi = base() + Number(k.dataset.i);
        if (midi % 12 === song.m[at] % 12) at++; else miss++;
        if (at >= song.m.length) {
          var s = song; song = null; mark(); prog.textContent = "🎼 " + s.n + " 완주!";
          mu("church:funHymn", { song: s.id }).then(function (r) {
            if (!r || !r.reward) { prog.textContent = "🎼 " + s.n + " 완주! (오늘 보상은 다 받았어요 · 하루 3번)"; return; }
            if (r.gold != null && B().player) { B().player.gold = r.gold; var gv = document.getElementById("goldv"); if (gv) gv.textContent = Number(r.gold).toLocaleString("ko-KR"); }
            prog.textContent = "🎼 " + s.n + " 완주! 보상: " + (r.reward.gold ? r.reward.gold + " 골드" : r.reward.item + " " + r.reward.qty + "개") + " (오늘 " + r.left + "번 남음)";
          }, function (e) { prog.textContent = "⚠ " + (e && e.message || "보상을 받지 못했어요"); });
          return;
        }
        mark();
      });
    }).observe(kb, { attributes: true, attributeFilter: ["class"], attributeOldValue: true, subtree: true });
  }
  new MutationObserver(function () { var d = document.querySelector(".ch-org"); if (d) hymnUI(d); }).observe(document.documentElement, { childList: true, subtree: true });

  /* ----- 글 잉크 번짐: 쓸 때 몇 글자 앞에 \u2063 을 넣고, 그릴 때 그 글자만 흐리게 ----- */
  function inkify(t) {
    t = String(t || ""); var r = Math.max(ratio("drunk"), ratio("fear")); if (r < .5 || t.indexOf("\u2063") >= 0) return t;
    var f = .03 + Math.min(1, (r - .5) / .5) * .09, out = "", n = 0, room = 1000 - t.length;
    for (var i = 0; i < t.length; i++) { var c = t.charAt(i); if (room > 0 && n < 40 && /\S/.test(c) && Math.random() < f) { out += "\u2063"; room--; n++; } out += c; }
    return out;
  }
  function hookInk() {
    var b = B(); if (!b.naru || !b.naru.mutate) return setTimeout(hookInk, 500);
    if (b.naru.__funInk) return; var m0 = b.naru.mutate.bind(b.naru);
    try { b.naru.mutate = function (name, a) { if ((name === "game:post" || name === "game:comment") && a && a.text) a = Object.assign({}, a, { text: inkify(a.text) }); return m0(name, a); }; b.naru.__funInk = 1; } catch (e) {}
  }
  setTimeout(hookInk, 1500);
  function blur(root) {
    if (!root || !root.querySelectorAll || (root.textContent || "").indexOf("\u2063") < 0) return;
    var els = root.matches && root.matches(".pt,.ctext") ? [root] : root.querySelectorAll(".pt,.ctext");
    [].forEach.call(els, function (el) {
      if (el.dataset.ink || el.textContent.indexOf("\u2063") < 0) return; el.dataset.ink = 1;
      var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = []; while (w.nextNode()) if (w.currentNode.nodeValue.indexOf("\u2063") >= 0) nodes.push(w.currentNode);
      nodes.forEach(function (tn) {
        var parts = tn.nodeValue.split("\u2063"), fr = document.createDocumentFragment();
        parts.forEach(function (p, i) { if (!i) { if (p) fr.appendChild(document.createTextNode(p)); return; } var ch = Array.from(p)[0] || ""; if (ch) { var s = document.createElement("span"); s.className = "fn-ink"; s.textContent = ch; fr.appendChild(s); } var rest = p.slice(ch.length); if (rest) fr.appendChild(document.createTextNode(rest)); });
        tn.parentNode.replaceChild(fr, tn);
      });
    });
  }
  new MutationObserver(function (ms) { ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) blur(n); }); }); }).observe(document.documentElement, { childList: true, subtree: true });

  /* (2026-12-24) 말하기 칸 옆 🎲 · 🪙 단추 — /주사위 · /동전 을 몰라도 누르기만 하면 굴러간다 (숫자를 정하려면 /주사위 20 처럼 직접 쳐도 됨) */
  function diceBtns() {
    [].forEach.call(document.querySelectorAll("form.ch-chat:not([data-fn-dz])"), function (f) {
      var inp = f.querySelector("input[type=text],input:not([type])"), sb = f.querySelector("button[type=submit],button"); if (!inp) return;
      f.setAttribute("data-fn-dz", "1");
      inp.placeholder = "말하기 (Enter) — ㅋㅋ ㅠㅠ ♥ 는 표정이 바뀌어요 · /주사위 20 처럼 숫자도 돼요";
      var z = document.createElement("span"); z.className = "fn-dz";
      [["🎲", "/주사위", "주사위 굴리기 (1~6) — 숫자를 정하려면 /주사위 20"], ["🪙", "/동전", "동전 던지기 (앞면·뒷면)"]].forEach(function (d) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = d[0]; b.title = d[2]; b.setAttribute("aria-label", d[2]);
        if (sb) b.className = sb.className;
        b.addEventListener("click", function (e) {
          e.preventDefault(); var keep = inp.value; inp.value = d[1];
          if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
          setTimeout(function () { if (!inp.value) inp.value = keep; }, 0);
        });
        z.appendChild(b);
      });
      if (sb && sb.parentNode === f) f.insertBefore(z, sb.nextSibling); else f.appendChild(z);
    });
  }
  setInterval(diceBtns, 1000); diceBtns();

  /* ---------- (2026-12-28) 초상화 — 서버 church:funPt… (mutations/church.js) · 마이룸 벽 가구 (room/myroom.js)
     만나는 곳에서 다른 사람을 눌러 [🖼 초상화] → 배경·자세·액자·물감을 골라 청한다 → 상대 화면 위쪽에 [함께 그리기]
     완성된 초상화는 두 사람 모두 마이룸 [방 꾸미기] › 🖼 초상화 칸에 들어가고, 위쪽 벽 3줄에 3×2칸 벽 가구로 건다
     그림은 46×30 도트: 그때 외형(서버가 저장) · 큰 PNG 외형이면 지금 외형을 받아 그린다
     LibidoPortrait.draw(q) → 캔버스 · zoom(q) 크게 보기 · solo(cb) 혼자 그리기 창 */
  var PT_PLACE = { church: "성당", tavern: "주점가", grave: "무덤가", forest: "숲" }, PT_FRAME = { gold: "금박", ebony: "흑단", rose: "장미 덩굴" }, PT_FX = { oil: "유화", sepia: "빛바랜", blood: "핏빛" }, PT_POSE = { side: "나란히", close: "가까이" };
  var PT_AVC = {}, PT_AVQ = {};
  function ptRng(s) { return function () { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
  function ptCv(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  /* 외형 → 32×32 그림 (준비되면 cb) */
  function ptAvatar(w, cb) {
    var A = window.LibidoAvatar; if (!A) return;
    function from(raw) {
      try {
        var c = A.clean(raw);
        if (c.mode === "png" && c.png) { var im = new Image(); im.onload = function () { var cv = ptCv(32, 32), x = cv.getContext("2d"), s = Math.min(32 / im.naturalWidth, 32 / im.naturalHeight), ww = im.naturalWidth * s, hh = im.naturalHeight * s; x.drawImage(im, (32 - ww) / 2, 32 - hh, ww, hh); cb(cv); }; im.src = c.png; return; }
        var f = A.frames(raw); if (f && f[0]) cb(f[0]);
      } catch (e) {}
    }
    if (w.a) { from(w.a); return; }
    var m = w.m; if (!m) return;
    if (PT_AVC[m] !== undefined) { from(PT_AVC[m]); return; }
    (PT_AVQ[m] = PT_AVQ[m] || []).push(from);
    if (PT_AVQ[m].length > 1) return;
    qu("church:avatars", { members: [m] }).then(function (r) { PT_AVC[m] = (r && r[m]) || ""; var L = PT_AVQ[m] || []; delete PT_AVQ[m]; L.forEach(function (f) { f(PT_AVC[m]); }); }, function () { delete PT_AVQ[m]; });
  }
  function ptPaint(c, q, ims) {
    var o = q.o || {}, W = 46, H = 30, g = c.getContext("2d"), IW = 40, IH = 24, inn = ptCv(IW, IH), p = inn.getContext("2d"), R = ptRng(7);
    g.imageSmoothingEnabled = false; p.imageSmoothingEnabled = false;
    function px(x, y, col, w, h) { p.fillStyle = col; p.fillRect(x, y, w || 1, h || 1); }
    var BG = { church: ["#1c1030", "#2e1a40", "#3a2450"], tavern: ["#2a160c", "#3e2212", "#54301a"], grave: ["#0a1020", "#121c30", "#1c2a40"], forest: ["#08140c", "#10241a", "#183424"] }[o.bg] || ["#1c1030", "#2e1a40", "#3a2450"];
    for (var y = 0; y < IH; y++) for (var x = 0; x < IW; x++) { var t = y / IH + (((x + y) & 1) ? .04 : 0); px(x, y, BG[t < .34 ? 2 : t < .67 ? 1 : 0]); }
    if (o.bg === "tavern") { px(0, 7, "#1a0c06", IW, 1); px(0, 8, "#6a3a18", IW, 1); [[3, "#7a1424"], [6, "#2a5a3a"], [9, "#8a6a20"], [29, "#5a2a6a"], [33, "#7a1424"], [36, "#2a5a3a"]].forEach(function (b) { px(b[0], 3, b[1], 2, 4); px(b[0], 2, "#1a0c06", 2, 1); px(b[0], 4, "#ffffff40"); }); [16, 23].forEach(function (x) { px(x, 5, "#e8d8b0", 1, 3); px(x, 3, "#ffcf6a", 1, 2); px(x, 2, "#fff0a0"); p.fillStyle = "#ffb04a22"; p.fillRect(x - 3, 0, 7, 8); }); }
    else if (o.bg === "grave") { px(31, 2, "#e8e0c8", 4, 4); px(32, 1, "#e8e0c8", 2, 1); px(32, 6, "#e8e0c8", 2, 1); px(30, 3, "#e8e0c8", 1, 2); px(35, 3, "#e8e0c8", 1, 2); px(32, 3, "#c8c0a8"); for (var i = 0; i < 12; i++) px(Math.floor(R() * IW), Math.floor(R() * 9), "#c8d0e8"); [[2, 9], [11, 10], [26, 10], [36, 9]].forEach(function (a) { px(a[0] + 1, a[1], "#2a3440", 1, 5); px(a[0], a[1] + 1, "#2a3440", 3, 1); }); }
    else if (o.bg === "forest") { for (var k = 0; k < 7; k++) { var x0 = k * 6 - 1, hh = 8 + ((k * 5) % 4) * 2; for (var j = 0; j < hh; j++) { var w = Math.max(1, Math.floor(j / 2.4)); px(x0 + 3 - w, 16 - hh + j, "#06100a", w * 2 + 1, 1); } } for (var f = 0; f < 6; f++) px(Math.floor(R() * IW), 3 + Math.floor(R() * 10), "#d8f080"); }
    else { [[4, "#7a2a3a", "#c84a5a"], [17, "#2a4a7a", "#5a8ac8"], [30, "#8a6a20", "#e8c060"]].forEach(function (a) { var x = a[0]; px(x + 1, 2, "#120a18", 4, 1); px(x, 3, "#120a18", 6, 8); px(x + 1, 3, a[1], 4, 7); px(x + 2, 4, a[2], 2, 2); px(x + 1, 8, a[2]); px(x + 4, 6, a[2]); px(x + 2, 2, a[1], 2, 1); }); }
    px(0, IH - 4, "#00000055", IW, 4);
    var who = q.who || [], two = who.length > 1, dx = two ? (o.pose === "close" ? [-6, 10] : [-8, 12]) : [4];
    who.forEach(function (w, i) { var a = ims[i]; if (a) p.drawImage(a, 0, 3, 32, 24, dx[i], o.pose === "close" && i === 1 ? 1 : 0, 32, 24); });
    var d = p.getImageData(0, 0, IW, IH), A = d.data;
    for (var n = 0; n < A.length; n += 4) { var l = .3 * A[n] + .59 * A[n + 1] + .11 * A[n + 2];
      if (o.fx === "sepia") { A[n] = Math.min(255, l * 1.05 + 38); A[n + 1] = Math.min(255, l * .88 + 24); A[n + 2] = l * .62 + 8; }
      else if (o.fx === "blood") { A[n] = Math.min(255, l * 1.25 + 34); A[n + 1] = l * .3; A[n + 2] = l * .36; }
      else { var z = (R() - .5) * 10; A[n] = Math.max(0, Math.min(255, A[n] + z)); A[n + 1] = Math.max(0, Math.min(255, A[n + 1] + z)); A[n + 2] = Math.max(0, Math.min(255, A[n + 2] + z)); } }
    p.putImageData(d, 0, 0);
    var F = { gold: ["#2a1806", "#8a6020", "#e8c872", "#5a3a10"], ebony: ["#050306", "#2a2230", "#6a5a70", "#140e18"], rose: ["#1a0408", "#6a1222", "#c84050", "#3a0a14"] }[o.frame] || ["#2a1806", "#8a6020", "#e8c872", "#5a3a10"];
    g.clearRect(0, 0, W, H);
    g.fillStyle = F[0]; g.fillRect(0, 0, W, H); g.fillStyle = F[1]; g.fillRect(1, 1, W - 2, H - 2); g.fillStyle = F[2]; g.fillRect(1, 1, W - 2, 1); g.fillRect(1, 1, 1, H - 2); g.fillStyle = F[3]; g.fillRect(1, H - 2, W - 2, 1); g.fillRect(W - 2, 1, 1, H - 2);
    g.fillStyle = F[0]; g.fillRect(2, 2, W - 4, H - 4);
    for (var bx = 4; bx < W - 4; bx += 4) { g.fillStyle = F[2]; g.fillRect(bx, 1, 1, 1); g.fillRect(bx, H - 2, 1, 1); }
    g.fillStyle = F[2]; [[1, 1], [W - 3, 1], [1, H - 3], [W - 3, H - 3]].forEach(function (a) { g.fillRect(a[0], a[1], 2, 2); });
    g.drawImage(inn, 3, 3); g.fillStyle = "#00000040"; g.fillRect(3, 3, IW, 1); g.fillRect(3, 3, 1, IH);
    if (o.frame === "rose") [[0, 0], [W - 4, 0], [0, H - 4], [W - 4, H - 4], [21, 0]].forEach(function (a) { g.fillStyle = "#2a5a2a"; g.fillRect(a[0], a[1] + 1, 4, 2); g.fillStyle = "#e05a6a"; g.fillRect(a[0] + 1, a[1], 2, 3); g.fillStyle = "#ff8a9a"; g.fillRect(a[0] + 1, a[1], 1, 1); });
    g.fillStyle = F[0]; g.fillRect(18, H - 3, 10, 3); g.fillStyle = "#d6b36a"; g.fillRect(19, H - 2, 8, 1);
  }
  /* 초상화 그림 (46×30). 외형이 늦게 오면 같은 캔버스에 다시 그린다 */
  function ptDraw(q, c) {
    c = c || ptCv(46, 30); var who = (q && q.who) || [], ims = who.map(function () { return null; });
    ptPaint(c, q || {}, ims);
    who.forEach(function (w, i) { ptAvatar(w || {}, function (im) { ims[i] = im; ptPaint(c, q, ims); }); });
    return c;
  }
  function ptNames(q) { return ((q && q.who) || []).map(function (w) { return w.n || "누군가"; }).join(" · "); }
  function ptWhen(ts) { var d = new Date(Number(ts) + 9 * 3600000), h = d.getUTCHours(); return (d.getUTCMonth() + 1) + "월 " + d.getUTCDate() + "일 " + (h >= 18 || h < 5 ? "밤" : h < 12 ? "아침" : "낮"); }
  function ptDesc(q) { var o = (q && q.o) || {}; return ptWhen(q.ts) + " · " + (PT_PLACE[o.bg] || "") + " · " + (PT_FRAME[o.frame] || "") + " 액자 · " + (PT_FX[o.fx] || ""); }
  function ptCss() {
    if (document.getElementById("fn-pt-css")) return; var s = document.createElement("style"); s.id = "fn-pt-css";
    s.textContent = ".fn-ptov{position:fixed;inset:0;z-index:2147483200;background:#000b;display:grid;place-items:center;padding:12px}" +
      ".fn-ptd{max-width:min(94vw,440px);max-height:92vh;overflow:auto;background:#1a1016;border:1px solid #d6b36a;box-shadow:0 0 0 2px #000,0 14px 40px #000;color:#efe3d6;padding:14px 16px;font:12px/1.55 Galmuri11,sans-serif;text-align:center}" +
      ".fn-ptd h4{margin:0 0 6px;color:#ffd98a;font:400 17px/1.3 HeirofLight,serif;letter-spacing:.06em}.fn-ptd canvas{image-rendering:pixelated;display:block;margin:6px auto}" +
      ".fn-ptd .pl{display:inline-block;margin:4px auto 0;padding:1px 12px;background:#9a7428;color:#2a1806;font:400 13px/1.5 HeirofLight,serif;box-shadow:0 0 0 2px #3a2406,inset 0 2px 0 #e8c870}" +
      ".fn-ptd .sg{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;margin:3px 0 6px}.fn-ptd .lb{color:#b89a80;margin-top:4px}" +
      ".fn-ptd button{font:inherit;color:#efe3d6;background:#211723;border:1px solid #6a4a52;border-radius:3px;padding:4px 10px;cursor:pointer}.fn-ptd button:hover{border-color:#d6b36a}.fn-ptd button[aria-pressed=true]{background:#7a1f33;border-color:#b8566c;color:#fff}.fn-ptd button.go{background:#5a3a10;border-color:#c89a40;color:#ffe2a0}" +
      ".fn-ptd .row{display:flex;gap:6px;justify-content:center;margin-top:10px;flex-wrap:wrap}.fn-ptd .err{color:#ff9aa8;min-height:1em;margin:4px 0 0}.fn-ptd .hint{color:#b89a80;font-size:11px}" +
      ".fn-ptbox{position:absolute;left:50%;top:44px;transform:translateX(-50%);z-index:5;pointer-events:auto;min-width:240px;max-width:92%;padding:8px 10px;background:#140a0ef0;border:1px solid #d6b36a;color:#f0d4a5;font:12px/1.5 Galmuri11,sans-serif;text-align:center}" +
      ".fn-ptbox .row{display:flex;gap:6px;justify-content:center;margin-top:6px}.fn-ptbox button{font:inherit;color:#efe3d6;background:#211723;border:1px solid #6a4a52;border-radius:3px;padding:3px 10px;cursor:pointer}.fn-ptbox button.go{background:#5a3a10;border-color:#c89a40;color:#ffe2a0}.fn-ptbox canvas{width:92px;height:60px;image-rendering:pixelated;display:block;margin:4px auto 0}";
    document.head.appendChild(s);
  }
  function ptOverlay(html) {
    ptCss(); var ov = document.createElement("div"); ov.className = "fn-ptov"; ov.innerHTML = "<div class='fn-ptd' role='dialog' aria-modal='true'>" + html + "</div>"; document.body.appendChild(ov);
    ov.addEventListener("pointerdown", function (e) { if (e.target === ov) ov.remove(); }); ov.addEventListener("keydown", function (e) { if (e.key === "Escape") ov.remove(); e.stopPropagation(); });
    return ov;
  }
  function ptZoom(q) {
    var ov = ptOverlay("<h4>🖼 초상화</h4><canvas width='46' height='30' style='width:368px;max-width:80vw;height:auto;aspect-ratio:46/30'></canvas><span class='pl'>" + esc(ptNames(q)) + "</span><p class='hint'>" + esc(ptDesc(q)) + "</p><div class='row'><button type='button' data-x>닫기</button></div>");
    ptDraw(q, ov.querySelector("canvas")); var x = ov.querySelector("[data-x]"); x.onclick = function () { ov.remove(); }; x.focus();
  }
  /* 꾸미기 창: t = 함께 그릴 사람 {id,nick} 또는 null(혼자) · send(o) → Promise */
  function ptPicker(t, send) {
    var o = { bg: "church", pose: "side", frame: "gold", fx: "oil" }, me = P();
    function seg(k, L) { return "<div class='lb'>" + { bg: "배경", pose: "자세", frame: "액자", fx: "물감" }[k] + "</div><div class='sg' data-k='" + k + "'>" + Object.keys(L).map(function (v) { return "<button type='button' data-v='" + v + "' aria-pressed='" + (o[k] === v) + "'>" + L[v] + "</button>"; }).join("") + "</div>"; }
    var ov = ptOverlay("<h4>🖼 " + (t ? esc(t.nick) + "님과 초상화" : "혼자 초상화 그리기") + "</h4><canvas width='46' height='30' style='width:230px;height:150px'></canvas>" +
      seg("bg", PT_PLACE) + (t ? seg("pose", PT_POSE) : "") + seg("frame", PT_FRAME) + seg("fx", PT_FX) +
      "<p class='hint'>" + (t ? "상대가 [함께 그리기]를 누르면 완성돼요 (3분 안에). 두 사람 모두 마이룸 [방 꾸미기] › 🖼 초상화에 들어가요." : "완성하면 마이룸 [방 꾸미기] › 🖼 초상화에 들어가요.") + " 하루 3장 · 같은 사람과는 하루 1장.</p>" +
      "<p class='err' data-e></p><div class='row'><button type='button' class='go' data-ok>" + (t ? "청하기" : "그리기") + "</button><button type='button' data-x>그만두기</button></div>");
    var c = ov.querySelector("canvas"), who = [{ m: me.member, n: me.nick, a: me.avatar ? (typeof me.avatar === "string" ? me.avatar : JSON.stringify(me.avatar)) : null }];
    if (t) who.push({ m: t.id, n: t.nick, a: null });
    function redraw() { ptDraw({ o: o, who: who, ts: Date.now() }, c); }
    redraw();
    [].forEach.call(ov.querySelectorAll(".sg"), function (sg) { sg.addEventListener("click", function (e) { var bt = e.target.closest("button"); if (!bt) return; o[sg.dataset.k] = bt.dataset.v; [].forEach.call(sg.querySelectorAll("button"), function (x) { x.setAttribute("aria-pressed", String(x === bt)); }); redraw(); }); });
    ov.querySelector("[data-x]").onclick = function () { ov.remove(); };
    var ok = ov.querySelector("[data-ok]"); ok.focus();
    ok.onclick = function () { ok.disabled = true; send(o).then(function () { ov.remove(); }, function (e) { ok.disabled = false; ov.querySelector("[data-e]").textContent = "⚠ " + (e && e.message || "하지 못했어요"); }); };
  }
  function ptAsk(t, say) {
    ptPicker(t, function (o) { return mu("church:funPtAsk", { to: t.id, o: o }).then(function () { say("🖼 " + esc(t.nick) + "님에게 초상화를 청했어요. 받아 주길 기다려요.", 6000); if (PTL) PTL.poke(); }); });
  }
  function ptSolo(cb) {
    ptPicker(null, function (o) { return mu("church:funPtSolo", { o: o }).then(function (r) { if (r && r.pt) { ptFire(r.pt); if (cb) cb(r.pt); } }); });
  }
  function ptFire(pt) { try { window.dispatchEvent(new CustomEvent("libido:pt", { detail: pt })); } catch (e) {} }
  /* 만나는 곳에 있는 동안: 나에게 온 부탁 · 내가 한 부탁의 결과 */
  var PTL = null, PT_SEEN = {};
  function ptListen(d) {
    var ov = d.ov, say = d.say || function () {}; if (!ov || ov.querySelector(".fn-ptbox")) return;
    ptCss(); var box = document.createElement("div"); box.className = "fn-ptbox"; box.hidden = true; box.setAttribute("role", "status"); ov.appendChild(box);
    var live = null, pollT = null, sig = "", busy = false, hideT = null;
    function show(html) { clearTimeout(hideT); box.innerHTML = html; box.hidden = false; }
    function onState(s) {
      if (!ov.isConnected) return stop();
      var me = s && s.me, L = (s && s.list) || [], inc = null, out = null;
      L.forEach(function (r) { if (r.b === me && r.status === "ask" && !inc) inc = r; if (r.a === me && !out) out = r; });
      var k = JSON.stringify([inc && inc.id, out && [out.id, out.status]]); if (k === sig) return; sig = k;
      if (inc) {
        var o = inc.o || {};
        show("🖼 <b>" + esc(inc.anick) + "</b>님이 함께 초상화를 그리자고 해요.<br><small>" + esc((PT_PLACE[o.bg] || "") + " · " + (PT_POSE[o.pose] || "") + " · " + (PT_FRAME[o.frame] || "") + " 액자 · " + (PT_FX[o.fx] || "")) + "</small><div class='row'><button type='button' class='go' data-y>함께 그리기</button><button type='button' data-n>다음에요</button></div>");
        box.querySelector("[data-y]").onclick = function () { ans(inc, true); }; box.querySelector("[data-n]").onclick = function () { ans(inc, false); };
        return;
      }
      if (out && out.status === "ask") { show("🖼 <b>" + esc(out.bnick) + "</b>님에게 초상화를 청했어요. 기다리는 중…<div class='row'><button type='button' data-q>취소</button></div>"); box.querySelector("[data-q]").onclick = function () { act("church:funPtCancel", { id: out.id }); }; return; }
      if (out && !PT_SEEN[out.id] && s.now - out.ts < 60000) {
        PT_SEEN[out.id] = 1;
        if (out.status === "done") { show("🖼 <b>" + esc(out.bnick) + "</b>님이 받아 줬어요. 찰칵! 마이룸 [방 꾸미기] › 🖼 초상화에서 벽에 걸 수 있어요."); hideT = setTimeout(function () { hideT = null; box.hidden = true; }, 9000); qu("room:get", {}).then(function (r) { var L2 = r && r.owned && r.owned.pt; if (Array.isArray(L2)) L2.forEach(function (q) { if (q.k === out.k) ptFire(q); }); }, function () {}); return; }
        if (out.status === "no") { show("🖼 <b>" + esc(out.bnick) + "</b>님이 다음에 그리재요."); hideT = setTimeout(function () { hideT = null; box.hidden = true; }, 6000); return; }
      }
      if (!hideT) box.hidden = true;
    }
    function act(name, a, then) { if (busy) return; busy = true; mu(name, a).then(function (r) { busy = false; if (then) then(r); poll(); }, function (e) { busy = false; say("⚠ " + esc(e && e.message || "할 수 없어요")); poll(); }); }
    function ans(r, ok) {
      act("church:funPtAnswer", { id: r.id, ok: ok }, function (x) {
        if (!ok || !x || !x.pt) return;
        PT_SEEN[r.id] = 1; ptFire(x.pt);
        show("🖼 찰칵! <b>" + esc(r.anick) + "</b>님과 초상화를 그렸어요.<canvas width='46' height='30'></canvas><small>마이룸 [방 꾸미기] › 🖼 초상화에서 벽에 걸 수 있어요.</small>");
        ptDraw(x.pt, box.querySelector("canvas")); hideT = setTimeout(function () { hideT = null; box.hidden = true; }, 9000);
      });
    }
    function poll() { qu("church:funPt").then(onState, function () {}); }
    function stop() { if (live) { try { live.close(); } catch (e) {} live = null; } clearInterval(pollT); pollT = null; if (PTL && PTL.box === box) PTL = null; }
    var b = B();
    try { live = b.naru.subscribe("church:funPt", { token: b.token }, onState, { onError: function () { if (!pollT) pollT = setInterval(poll, 5000); } }); } catch (e) { pollT = setInterval(poll, 5000); }
    var chk = setInterval(function () { if (!ov.isConnected) { clearInterval(chk); stop(); } }, 2000);
    PTL = { box: box, poke: poll };
  }
  window.LibidoPortrait = { draw: ptDraw, zoom: ptZoom, solo: ptSolo, names: ptNames, desc: ptDesc, drop: function (k) { return mu("church:funPtDrop", { k: k }); } };
  window.LibidoFun = { paint: paint, out: out, after: after, menu: menu, clean: clean, state: function () { return ST; } };
})();

/* ===== 가구 쓰다듬기 (2026-12-24) — 마이룸에서 촛대를 누르면 불이 켜지고/꺼지고, 축음기를 누르면 짧은 곡 + 음표
   - 서버에 아무것도 보내지 않는다 (켠 불은 이 브라우저에만 기억: localStorage "lb_candle")
   - myroom.js 가 걷기 모드에서 window.__furnTouch / __furnCan / __furnDraw 를 부른다 */
(function () {
  "use strict";
  var TIPS = { 213: [[5, 0]], 270: [[5, 0]], 287: [[5, 0]], 327: [[5, 0]], 384: [[5, 0]], 397: [[5, 0]], 605: [[10, 0], [3, 3], [17, 3]], 606: [[4, 7], [11, 0], [19, 5]],
    684: [[1, 2], [6, 0], [11, 2]], 740: [[5.5, 0]], 741: [[3.5, 0]], 742: [[2.5, 0], [9.5, 0], [16.5, 0]], 1590: [[2, 1], [6, 0], [10, 1]] };
  var GRAM = { 673: 1, 963: 1, 964: 1, 1017: 1, 1018: 1, 1392: 1, 1427: 1, 1443: 1, 1475: 1 };
  var LIT = {}; try { LIT = JSON.parse(localStorage.getItem("lb_candle") || "{}") || {}; } catch (e) {}
  function saveLit() { try { localStorage.setItem("lb_candle", JSON.stringify(LIT)); } catch (e) {} }
  var smoke = [], notes = [], play = {}, AC = null;
  function ac() { return AC || (AC = new (window.AudioContext || window.webkitAudioContext)()); }
  function blip() { try { var a = ac(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.04, a.currentTime); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + .15); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + .16); } catch (e) {} }
  function tune() {
    try {
      var a = ac(), t0 = a.currentTime + .05, lp = a.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1800; var m = a.createGain(); m.gain.value = .5; lp.connect(m).connect(a.destination);
      var SONGS = [[[67, 1], [72, 1], [76, 1], [79, 2], [77, 1], [76, 1], [74, 2], [72, 1], [74, 1], [76, 1], [72, 3]], [[64, 1], [67, 1], [71, 2], [69, 1], [67, 1], [64, 2], [62, 1], [64, 1], [67, 1], [64, 3]], [[69, 2], [72, 1], [76, 2], [74, 1], [72, 1], [71, 1], [69, 3], [64, 1], [69, 3]]];
      var N = SONGS[Math.floor(Math.random() * SONGS.length)], t = t0, q = .3;
      N.forEach(function (x) { var o = a.createOscillator(), g = a.createGain(); o.type = "triangle"; o.frequency.value = 440 * Math.pow(2, (x[0] - 69) / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + x[1] * q + .25); o.connect(g).connect(lp); o.start(t); o.stop(t + x[1] * q + .3); t += x[1] * q; });
      [N[0][0] - 24, N[0][0] - 17, N[0][0] - 19, N[0][0] - 24].forEach(function (n, i) { var o = a.createOscillator(), g = a.createGain(); o.type = "sine"; o.frequency.value = 440 * Math.pow(2, (n - 69) / 12); var s = t0 + i * 1.05; g.gain.setValueAtTime(.14, s); g.gain.exponentialRampToValueAtTime(.001, s + 1); o.connect(g).connect(lp); o.start(s); o.stop(s + 1.05); });
      var len = a.sampleRate * 4.2, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() < .0008 ? Math.random() * 1.2 - .6 : Math.random() * .03 - .015;
      var ns = a.createBufferSource(); ns.buffer = buf; ns.connect(m); ns.start(t0);
    } catch (e) {}
  }
  function key(room, p) { return room + ":" + p.u; }
  window.__furnCan = function (it) { return !!(it && (TIPS[it.id] || GRAM[it.id])); };
  window.__furnTouch = function (p, it, d, room) {
    if (!it) return false; var now = performance.now();
    if (TIPS[it.id]) {
      var k = key(room, p);
      if (LIT[k]) { delete LIT[k]; TIPS[it.id].forEach(function (t) { for (var j = 0; j < 4; j++) smoke.push({ k: k, x: t[0] + Math.random() - .5, y: t[1] - 2, t0: now + j * 130 }); }); }
      else { LIT[k] = 1; blip(); }
      saveLit(); return true;
    }
    if (GRAM[it.id]) { var g = key(room, p); if (play[g] && play[g] > now) return true; play[g] = now + 4000; tune(); return true; }
    return false;
  };
  window.__furnDraw = function (g, items, BY, drawPos, room) {
    var now = performance.now(), fr = Math.floor(now / 70), pos = {};
    items.forEach(function (p) {
      var it = BY[p.id]; if (!it) return; var k = key(room, p), d = drawPos(p); pos[k] = d;
      if (TIPS[it.id] && LIT[k]) TIPS[it.id].forEach(function (t, n) {
        var x = Math.round(d[0] + t[0] - (t[0] % 1 ? .5 : 0)), y = d[1] + t[1], wd = t[0] % 1 ? 2 : 1, f = (fr + n * 3) % 6, h = f === 0 ? 4 : 3;
        g.save(); g.globalCompositeOperation = "lighter"; var gr = g.createRadialGradient(x + .5, y - 2, 1, x + .5, y - 2, 12); gr.addColorStop(0, "rgba(255,170,70,.28)"); gr.addColorStop(1, "rgba(255,170,70,0)"); g.fillStyle = gr; g.fillRect(x - 12, y - 14, 25, 25); g.restore();
        g.fillStyle = "#ff8a20"; g.fillRect(x, y - h, wd, h); g.fillStyle = "#ffe48a"; g.fillRect(x, y - h + 1, wd, h - 2 || 1); g.fillStyle = "#fff6d0"; g.fillRect(x + (f % 2 && wd > 1 ? 1 : 0), y - h + 1, 1, 1);
        if (f === 3) { g.fillStyle = "#ff8a20"; g.fillRect(x + (wd > 1 ? 1 : 0), y - h - 1, 1, 1); }
      });
      if (GRAM[it.id] && play[k] > now && Math.floor(now / 500) !== (play[k + "n"] || 0)) { play[k + "n"] = Math.floor(now / 500); notes.push({ k: k, x: it.w * .35 + Math.random() * 4 - 2, y: 2, t0: now, c: Math.random() < .5 ? "♪" : "♫" }); }
    });
    smoke = smoke.filter(function (s) { var d = pos[s.k]; if (!d) return false; var t = now - s.t0; if (t < 0) return true; if (t > 1200) return false; g.fillStyle = "rgba(190,180,175," + (.7 * (1 - t / 1200)).toFixed(2) + ")"; g.fillRect(Math.round(d[0] + s.x + Math.sin(t / 180)), Math.round(d[1] + s.y - t / 90), 1, 1); return true; });
    notes = notes.filter(function (n) { var d = pos[n.k]; if (!d) return false; var t = now - n.t0; if (t > 1600) return false; g.save(); g.globalAlpha = 1 - t / 1600; g.fillStyle = "#ffe296"; g.font = "bold 9px serif"; g.fillText(n.c, Math.round(d[0] + n.x + Math.sin(t / 220) * 2), Math.round(d[1] + n.y - t / 60)); g.restore(); return true; });
  };
})();

/* ===== (2026-12-24) 주점가 다트 — 슬롯머신 오른쪽 다트판 (운영진은 [🎯 다트판 옮기기]로 자리 바꾸기)
   다트가 좌우로 움직이다가 꾹 누르면 멈추고 힘 막대가 찬다 → 떼는 순간 힘으로 높이가 정해져 꽂힌다
   서버: church:funDartOpen(순위·남은 판) · funDartStart · funDartEnd(꽂힌 자리 → 서버가 점수 계산) · funDartPos · funConf.dart */
(function () {
  "use strict";
  function B() { return window.__LIBIDO_BOOT || {}; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function mu(n, a) { var b = B(); if (!b.naru) return Promise.reject(new Error("로그인이 필요해요.")); return b.naru.mutate(n, Object.assign({ token: b.token }, a || {})); }
  function qu(n, a) { var b = B(); if (!b.naru) return Promise.reject(new Error("로그인이 필요해요.")); return b.naru.query(n, Object.assign({ token: b.token }, a || {})); }
  function pct(v, W) { return (v / W * 100) + "%"; }
  var WALL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAkCAYAAADhAJiYAAADoElEQVR4nNVXz2sTQRh9+bXb0BjTQMNCvQg9+Qf0UPAghB4FcyoBtZQcPIpevPoPePYQRCqEerEgCCIBkUAOuVo8efMHoSlpTKJxN5vGw3Qms9/M7G7rRR+Emcl+M/P2zftmZ4B/DInzdrjilOa87noebMsSZSEzBQDkMxkAQGZ5jg8fe+eaI3awTESG63miblsWLvkjpLJLglhmmXWLSywyiBKRCeigI8UxnE5x+OUkdM7Qh5wMJbF679pikmefRT2ZSiF39ypKRQ9WIYvvjw+144aRMj4wkWnt7QTa5Voj0G7Wq6wy/sGe33+DZCqFZXcAAPhpF3A6m+Fr90g7dzIOmQOnhAOnBNuyANthQbw0IXeZTZBK4d23Ixwcezg+tTGZTAAAq8WC1pMKIZ0y2/0BtvvsDcu3n7A/3W44IQBbD9+ycq2ErbWS+J+PrSMVIKQjY1uWfjaTQpKCp7NZ4Nfa21GWnJLSLhlHa29n4QkJ5VoDcLuotDvI765jv1jAfrGA/O46Ku9fsxiu5Bl04+ggCJlMDNvRD2Y7eLW5gVc3bool5W0tJOXCVDIqJDqdeYWSMnrJ7eozj8dFeC8JqOrYlrUYVHozk1Khbfq/7aBcayje5Col5IboS4IVdSQFmvWqaNM6BVWO2qPXHyTS+tfRD9SsV4VSioKc4IsHbFlsR5TU4GGIpRAFf3uqhqltglEhfoQAgNbLR5FvqJ1IUspEhCssj3/9zvNATFphSrPB7Rr3ED5xpd1RJzYhItvUtKffqqjShAv2V02tUQhQd15Ao8TmBovVLJmIjVBIMXWUocXgxAu6Mk52yXbp9QeJcxGK8pJpHwrLNkpI8ZDuiNqsV9n+Aoi1L9cabCKDF+R9KtA/AgkAWMnn5gCQTjNLcZXiKBLWNo3Bn+v2oSQAnAzHCQDwfV8EUkWM2RG3Tb6JOjJA2HlIk23lWkMYVckaqV/AP/RUEOdrD6gqiR1U8kwAtoNKu4NKuyMOaLxNIfwmjSeDqwOQWwf1EsDORcabhYZoVHbpkkYmFFgyqhIA5VsjEOPcE4bhaIzhaBwgoxAykeJLAoR4h0PzDeT9uTrD0ZiFTH3lbqY9D50Mx4mVfG7u+z7S6TRudY8WD+mOTEGeu54X6B9GBoi4SueyS3MAyJ7d0zlMV2kAyO+ui3rv6SftuHSZYhOSSWUyTEzZ8BdBGJlYhCgxGVS5vyFybkIclBgnxZPg1+R3IN7klf8GfwB8nRh1yr5gDgAAAABJRU5ErkJggg==", BOARD = "data:image/png;base64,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";
  var AT = { x: 346, y: 62 }, SZ = 36;   /* 다트판 아래 가운데 (주점 403×256 좌표) */
  var css = document.createElement("style");
  css.textContent = ".fn-dart{position:absolute;transform:translate(-50%,-100%);pointer-events:auto;cursor:pointer;z-index:1;filter:drop-shadow(2px 3px 0 #0006)}" +
    ".fn-dart img{display:block;width:100%;image-rendering:pixelated;transition:filter .2s}" +
    ".fn-dart:hover img,.fn-dart:focus-visible img{filter:brightness(1.25) drop-shadow(0 0 4px #ffe9a8)}" +
    ".fn-dart b{position:absolute;left:50%;bottom:100%;transform:translate(-50%,-4px);white-space:nowrap;font:12px Galmuri11,sans-serif;font-weight:400;padding:2px 7px;background:#1e1218ee;border:1px solid #8a5a4a;color:#ffe9b8;opacity:0;transition:opacity .15s;pointer-events:none}" +
    ".fn-dart:hover b,.fn-dart:focus-visible b{opacity:1}.fn-dart:focus-visible{outline:2px solid #ffe2a0;outline-offset:2px}" +
    ".fn-adm.fn-adm2{top:34px}" +
    ".fn-dov{position:fixed;inset:0;z-index:99990;background:#000b;display:grid;place-items:center;font:13px/1.5 Galmuri11,'HeirofLight',sans-serif;color:#f0dcc0}" +
    ".fn-dbox{background:#1e1218;border:2px solid #8a5a4a;box-shadow:0 10px 40px #000;padding:12px;display:flex;gap:12px;max-width:96vw;max-height:96vh;overflow:auto;user-select:none;-webkit-user-select:none}" +
    ".fn-dbox h4{margin:0 0 6px;color:#ffd98a;font-weight:400;font-size:15px}.fn-dst{display:flex;justify-content:space-between;color:#b89a80}" +
    ".fn-dplay{display:flex;gap:6px;margin:6px 0}.fn-dplay canvas{width:min(352px,62vw);height:auto;aspect-ratio:384/432;image-rendering:pixelated;cursor:pointer;touch-action:none;display:block}" +
    ".fn-dg{width:14px;background:#120a0e;border:1px solid #5a3a40;position:relative;overflow:hidden}.fn-dg i{position:absolute;left:0;right:0;bottom:0;height:0;background:linear-gradient(#ffe08a,#ff7a2a)}.fn-dg b{position:absolute;left:0;right:0;height:2px;bottom:60%;background:#fff;opacity:.85}" +
    ".fn-dmsg{min-height:22px;text-align:center}.fn-drow{display:flex;gap:6px;justify-content:center;margin-top:6px}.fn-dbox button{font:12px Galmuri11,sans-serif;padding:6px 12px;min-height:34px;background:#3a1f28;color:#f6e4c8;border:1px solid #8a5a4a;cursor:pointer}.fn-dbox button:disabled{opacity:.45;cursor:default}" +
    ".fn-drk{width:200px;flex:none}.fn-drk table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.fn-drk td{padding:3px 4px;border-bottom:1px solid #3a2430}.fn-drk td.n{text-align:right}.fn-drk tr.me td{color:#ffe9a8}.fn-drk .p{color:#b89a80;font-size:12px;margin-top:6px}" +
    "@media (max-width:620px){.fn-dbox{flex-direction:column;align-items:center}.fn-drk{width:100%}}";
  document.head.appendChild(css);

  window.addEventListener("libido:meet", function (e) {
    var d = e.detail || {}; if (d.place !== "tavern" || !d.ov) return;
    setTimeout(function () { setup(d); }, 0);
  });
  function setup(d) {
    var ov = d.ov, cv = d.cv, W = d.W || 403, H = d.H || 256, say = d.say || function () {};
    if (ov.querySelector(".fn-dart")) return;
    var o = document.createElement("div"); o.className = "fn-dart"; o.setAttribute("role", "button"); o.tabIndex = 0; o.setAttribute("aria-label", "다트판 (눌러서 다트 던지기)");
    o.innerHTML = "<img src='" + WALL + "' alt=''>"; o.style.width = pct(SZ, W); ov.appendChild(o);
    function place(p) { o.style.left = pct(p.x, W); o.style.top = pct(p.y, H); }
    place(AT);
    var moving = false;
    o.addEventListener("click", function (ev) { ev.stopPropagation(); if (moving) return; game(say); });
    o.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); o.click(); } });
    var hideT = setInterval(function () { if (!ov.isConnected) return clearInterval(hideT); }, 3000);
    qu("church:funConf").then(function (c) {
      if (c && c.dart) { AT = c.dart; place(c.dart); }
      if (!c || !c.admin || !cv) return;
      var bt = document.createElement("button"); bt.type = "button"; bt.className = "fn-adm fn-adm2"; bt.textContent = "🎯 다트판 옮기기"; bt.setAttribute("aria-pressed", "false"); ov.appendChild(bt);
      bt.addEventListener("click", function (ev) { ev.stopPropagation(); moving = !moving; bt.setAttribute("aria-pressed", String(moving)); bt.textContent = moving ? "🎯 다트판 놓을 곳을 누르세요 (취소)" : "🎯 다트판 옮기기"; });
      cv.addEventListener("pointerdown", function (ev) {
        if (!moving) return; ev.preventDefault(); ev.stopImmediatePropagation();
        var r = cv.getBoundingClientRect(), x = Math.round((ev.clientX - r.left) / r.width * W), y = Math.round((ev.clientY - r.top) / r.height * H + SZ / 2);
        AT = { x: x, y: y }; place(AT); moving = false; bt.setAttribute("aria-pressed", "false"); bt.textContent = "🎯 다트판 옮기기";
        mu("church:funDartPos", { x: x, y: y }).then(function () { say("🎯 다트판 자리를 저장했어요. 모두에게 이 자리로 보여요.", 5000); }, function (er) { say("⚠ " + esc(er && er.message || "저장하지 못했어요")); });
      }, true);
    }, function () {});
  }

  /* ---------- 다트 창 ---------- */
  var ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], SWEET = 60, K = 3, CX = 192, CY = 192, R = 0.40 * 128 * K;
  var COL = ["#c42a26", "#2a7a3a", "#3050a0"], OPEN = null, AC = null;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function thunk() { try { var a = AC || (AC = new (window.AudioContext || window.webkitAudioContext)()), o = a.createOscillator(), g = a.createGain(); o.type = "square"; o.frequency.setValueAtTime(180, a.currentTime); o.frequency.exponentialRampToValueAtTime(60, a.currentTime + .08); g.gain.setValueAtTime(.08, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + .1); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + .12); } catch (x) {} }
  function scoreAt(x, y) {
    var dx = (x - CX) / R, dy = (y - CY) / R, d = Math.hypot(dx, dy);
    if (d <= 6.35 / 170) return [50, "정중앙! 불스아이"]; if (d <= 15.9 / 170) return [25, "가운데 초록"]; if (d > 1) return [0, "빗나갔어요…"];
    var a = ((Math.atan2(dx, -dy) * 180 / Math.PI) + 369) % 360, num = ORDER[Math.floor(a / 18) % 20];
    if (d >= 162 / 170) return [num * 2, "더블 " + num]; if (d >= 99 / 170 && d <= 107 / 170) return [num * 3, "트리플 " + num]; return [num, String(num)];
  }
  function game(say) {
    if (OPEN) return;
    var ov = document.createElement("div"); ov.className = "fn-dov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "다트");
    ov.innerHTML = "<div class='fn-dbox'><div><h4>🎯 다트</h4><div class='fn-dst'><span data-n>다트 1 / 3</span><span data-s>점수 0</span></div>" +
      "<div class='fn-dplay'><canvas width='384' height='432'></canvas><div class='fn-dg' aria-hidden='true'><b></b><i></i></div></div>" +
      "<div class='fn-dmsg' data-m>불러오는 중…</div><div class='fn-drow'><button type='button' data-go hidden>한 판 시작</button><button type='button' data-x>닫기</button></div></div>" +
      "<div class='fn-drk'><h4>오늘의 순위</h4><table><tbody data-rk><tr><td>불러오는 중…</td></tr></tbody></table><div class='p' data-p></div></div></div>";
    document.body.appendChild(ov); OPEN = ov;
    var cv = ov.querySelector("canvas"), g = cv.getContext("2d"), gi = ov.querySelector(".fn-dg i"), msg = ov.querySelector("[data-m]"), go = ov.querySelector("[data-go]"), dn = ov.querySelector("[data-n]"), ds = ov.querySelector("[data-s]");
    var BIG = new Image(); BIG.src = BOARD; var G = null, S = null, alive = true, busy = false;
    function rank(st) {
      S = st || S; if (!S) return; var tb = ov.querySelector("[data-rk]"), pz = S.prize || {};
      tb.innerHTML = (S.top && S.top.length ? S.top.map(function (r) { return "<tr" + (r.me ? " class='me'" : "") + "><td>" + r.r + "등" + (pz[r.r] ? " <small>" + pz[r.r] + "G</small>" : "") + "</td><td>" + esc(r.nick) + "</td><td class='n'>" + r.s + "</td></tr>"; }).join("") : "<tr><td>아직 아무도 안 던졌어요. 첫 기록을 남겨 보세요!</td></tr>");
      ov.querySelector("[data-p]").innerHTML = (S.mine ? "내 오늘 최고 <b>" + S.mine.s + "점</b> · " + S.mine.r + "등<br>" : "") + "남은 판 " + S.left + " / 5<br>밤 12시에 순위를 닫고 1등 1,500G · 2등 800G · 3등 400G를 우편함으로 보내요. 공동 순위는 모두 같은 금액이에요.";
      go.hidden = !(S.left > 0) || (G && G.st !== "done");
    }
    function upd() { dn.textContent = "다트 " + Math.min(3, G.n + 1) + " / 3"; ds.textContent = "점수 " + G.score; }
    function close() { alive = false; ov.remove(); OPEN = null; window.removeEventListener("keydown", key, true); window.removeEventListener("keyup", key, true); }
    mu("church:funDartOpen").then(function (st) { rank(st); msg.textContent = st.left > 0 ? "[한 판 시작]을 누르세요. 다트가 좌우로 움직이면, 원하는 자리에서 꾹 눌러 힘을 모았다가 떼세요." : "오늘 판을 다 썼어요. 밤 12시가 지나면 다시 던질 수 있어요."; }, function (er) { msg.textContent = "⚠ " + (er && er.message || "불러오지 못했어요"); });
    go.onclick = function () {
      if (busy) return; busy = true; go.disabled = true;
      mu("church:funDartStart").then(function (r) { busy = false; go.disabled = false; go.hidden = true; if (S) S.left = r.left; rank(); G = { n: 0, score: 0, st: "aim", t: rnd(0, 6), x: CX, pw: 0, pt: 0, hits: [], fly: null }; upd(); msg.textContent = "원하는 자리에서 꾹 눌러 힘을 모으세요"; },
        function (er) { busy = false; go.disabled = false; msg.textContent = "⚠ " + (er && er.message || "시작하지 못했어요"); });
    };
    function down(ev) { if (ev) ev.preventDefault(); if (!G || G.st !== "aim") return; G.st = "charge"; G.pt = 0; msg.textContent = "힘을 모으는 중… 원하는 높이에서 떼세요"; }
    function up() {
      if (!G || G.st !== "charge") return;
      var off = (SWEET - G.pw) / 40 * R, tx = G.x + rnd(-1.2, 1.2) * K, ty = CY + off + rnd(-1.2, 1.2) * K;
      G.st = "fly"; G.fly = { x0: G.x, y0: 410, x: tx, y: ty, t: 0, sc: scoreAt(tx, ty) }; gi.style.height = "0";
    }
    function finish() {
      G.st = "done"; msg.textContent = "점수를 적는 중…";
      mu("church:funDartEnd", { hits: G.hits.map(function (h) { return [(h.x - CX) / R, (h.y - CY) / R]; }) }).then(function (r) {
        msg.innerHTML = "이번 판 <b>" + r.score + "점</b>" + (r.newBest ? " · 오늘 최고 기록!" : " · 오늘 최고 " + r.best + "점"); rank(r);
      }, function (er) { msg.textContent = "⚠ " + (er && er.message || "점수를 적지 못했어요"); go.hidden = false; });
    }
    cv.addEventListener("pointerdown", function (ev) { try { cv.setPointerCapture(ev.pointerId); } catch (x) {} down(ev); });
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    function key(ev) {
      if (!alive) return; if (ev.target && /INPUT|TEXTAREA/.test(ev.target.tagName) && !ov.contains(ev.target)) return;
      if (ev.type === "keydown" && ev.key === "Escape") { close(); ev.stopPropagation(); return; }
      if (ev.code === "Space") { ev.preventDefault(); if (ev.type === "keydown") { if (!ev.repeat) down(); } else up(); }
      if (/^(Arrow|Key[WASD]$|Space)/.test(ev.code)) ev.stopPropagation();
    }
    window.addEventListener("keydown", key, true); window.addEventListener("keyup", key, true);
    ov.querySelector("[data-x]").onclick = close;
    ov.addEventListener("pointerdown", function (ev) { if (ev.target === ov) close(); });
    function dart(x, y, s, c) { g.fillStyle = "#cfd4d8"; g.fillRect(x - K / 2, y - 8 * s, K, 6 * s); g.fillStyle = "#3a3030"; g.fillRect(x - K, y - 2 * s, K * 2, 8 * s); g.fillStyle = c; g.fillRect(x - K * 2, y + 6 * s, K * 4, 5 * s); g.fillRect(x - K / 2, y + 6 * s, K, 8 * s); }
    function frame() {
      if (!alive) return;
      g.imageSmoothingEnabled = false; g.fillStyle = "#2a1810"; g.fillRect(0, 0, 384, 432); if (BIG.complete) g.drawImage(BIG, 0, 0, 384, 384);
      g.fillStyle = "#e8d8a8"; g.font = "bold 13px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      ORDER.forEach(function (n, i) { var a = i * 18 * Math.PI / 180, rr = R * 1.11; g.fillText(n, CX + Math.sin(a) * rr, CY - Math.cos(a) * rr); });
      if (G) {
        G.hits.forEach(function (h) { g.fillStyle = "#222"; g.fillRect(h.x - 1, h.y - 1, 3, 3); g.fillStyle = "#cfd4d8"; g.fillRect(h.x, h.y + 2, 2, 8); g.fillStyle = h.c; g.fillRect(h.x - 3, h.y + 10, 8, 6); });
        if (G.st === "aim") { G.t += 0.022 + G.n * 0.006; G.x = CX + Math.sin(G.t) * R * 1.05; }
        if (G.st === "charge") { G.pt += 0.035; G.pw = (1 - Math.cos(G.pt)) / 2 * 100; gi.style.height = G.pw + "%"; }
        if (G.st === "aim" || G.st === "charge") { g.fillStyle = "rgba(255,240,190,.25)"; g.fillRect(G.x - .5, 20, 1, 370); dart(G.x, 410, K, COL[G.n]); }
        if (G.fly) {
          var f = G.fly; f.t++; var k = Math.min(1, f.t / 16), e = 1 - (1 - k) * (1 - k);
          dart(f.x0 + (f.x - f.x0) * e, f.y0 + (f.y - f.y0) * e, K * (1 - .6 * k), COL[G.n]);
          if (k >= 1) { thunk(); G.hits.push({ x: f.x, y: f.y, c: COL[G.n] }); G.score += f.sc[0]; G.n++; G.fly = null; msg.textContent = f.sc[0] ? f.sc[1] + "  +" + f.sc[0] : f.sc[1]; upd();
            if (G.n >= 3) setTimeout(finish, 500); else { G.st = "wait"; setTimeout(function () { if (G && G.st === "wait") { G.st = "aim"; msg.textContent = "원하는 자리에서 꾹 눌러 힘을 모으세요"; } }, 900); } }
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    setTimeout(function () { ov.querySelector("[data-x]").focus(); }, 0);
  }
})();

/* (2026-12-29) 전설 장비 보이기 — 서버 craft:legendWear { wear: { member: ['crown'|'relic'|'collar'] } } (1분마다)
   밤의 왕관: 머리 위 붉은 보석 왕관 · 채팅 이름 앞 👑 (chatav.js 가 window.__LGWEAR 를 본다)
   성 세라핀의 유골함: 몸 둘레 은빛 후광 */
(function () {
  "use strict";
  function B() { return window.__LIBIDO_BOOT || {}; }
  var WEAR = window.__LGWEAR = window.__LGWEAR || {}, at = 0, busy = null;
  function load() {
    var b = B(); if (!b.naru || busy || Date.now() - at < 60000) return busy || Promise.resolve();
    busy = b.naru.query("craft:legendWear", {}).then(function (r) { at = Date.now(); var w = (r && r.wear) || {}; Object.keys(WEAR).forEach(function (k) { delete WEAR[k]; }); Object.keys(w).forEach(function (k) { WEAR[k] = w[k]; }); }, function () { at = Date.now(); }).then(function () { busy = null; });
    return busy;
  }
  window.LibidoLegend = { wear: WEAR, load: load, has: function (m, k) { return (WEAR[m] || []).indexOf(k) >= 0; } };
  var CROWN = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8' shape-rendering='crispEdges'><path fill='#3a1a08' d='M0 2h1v1h1v1h1V2h1v1h1V0h2v3h1V2h1v2h1V3h1V2h1v6H0z'/><path fill='#e8b040' d='M1 4h1v1h1V3h1v1h1V1h2v3h1V3h1v2h1V4h1v3H1z'/><path fill='#fff0a0' d='M6 1h1v1H6zM2 6h8v1H2z'/><path fill='#c01828' d='M5 5h2v1H5zM2 5h1v1H2zM9 5h1v1H9z'/></svg>";
  var css = document.createElement("style");
  css.textContent = ".lg-crown{position:absolute;transform:translate(-50%,-100%);width:3.2%;max-width:26px;aspect-ratio:12/8;pointer-events:none;z-index:2;image-rendering:pixelated;filter:drop-shadow(0 0 2px #ffcf60)}.lg-crown svg{display:block;width:100%;height:100%}" +
    ".lg-halo{position:absolute;transform:translate(-50%,-50%);width:5.6%;max-width:44px;aspect-ratio:1/1.25;border-radius:50%;pointer-events:none;z-index:1;box-shadow:0 0 0 1px #e8f0ff99,0 0 10px 3px #d8e4ffaa,inset 0 0 10px #ffffff66;animation:lghalo 2.4s ease-in-out infinite}@keyframes lghalo{50%{box-shadow:0 0 0 1px #ffffffcc,0 0 16px 5px #e8f0ffcc,inset 0 0 14px #ffffff88}}";
  document.head.appendChild(css);
  window.addEventListener("libido:meet", function (e) {
    var d = e.detail || {}, ov = d.ov, W = d.W, H = d.H; if (!ov || !d.pos) return;
    load(); var EL = {};
    function el(id, k) { var key = id + ":" + k; if (!EL[key]) { var x = document.createElement("div"); x.className = k === "crown" ? "lg-crown" : "lg-halo"; if (k === "crown") x.innerHTML = CROWN; ov.appendChild(x); EL[key] = x; } EL[key]._u = 1; return EL[key]; }
    var t = setInterval(function () {
      if (!ov.isConnected) { clearInterval(t); return; }
      load(); Object.keys(EL).forEach(function (k) { EL[k]._u = 0; });
      var me = String((B().player || {}).member || ""), L = [];
      try { var p = d.pos(); L.push([me, p[0], p[1]]); } catch (x) {}
      try { var o = d.oth ? d.oth() : {}; Object.keys(o).forEach(function (id) { if (o[id] && o[id].x != null) L.push([id, o[id].x, o[id].y]); }); } catch (x) {}
      L.forEach(function (q) {
        var w = WEAR[q[0]]; if (!w) return;
        if (w.indexOf("crown") >= 0) { var c = el(q[0], "crown"); c.style.left = (q[1] / W * 100) + "%"; c.style.top = ((q[2] - 29) / H * 100) + "%"; }
        if (w.indexOf("relic") >= 0) { var h = el(q[0], "relic"); h.style.left = (q[1] / W * 100) + "%"; h.style.top = ((q[2] - 15) / H * 100) + "%"; }
      });
      Object.keys(EL).forEach(function (k) { if (!EL[k]._u) { EL[k].remove(); delete EL[k]; } });
    }, 80);
  });
  /* 장비를 바꾸면 바로 다시 불러온다 */
  window.addEventListener("libido:gear", function () { at = 0; load(); });
})();
