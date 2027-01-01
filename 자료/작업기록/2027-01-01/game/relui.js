/* 관계도 — 메뉴 [관계도]
   - 맨 위 내 카드 + [✎ 내 프로필 등록·수정] → 새 창: 템플릿 4종(기밀 문서철·여권·고딕 캐릭터 시트·수첩과 폴라로이드) 또는 직접 만든 그림(PNG) 한 장
   - 하트가 오르면 관계가 바뀐다: 아는 사이 → 친한 사이(하트 2개) → 편한 사이(3개) → 특별한 사이(4개) → 연인 (친구든 1:1 대화만 한 사이든 하트 %로 묶음 이동)
   - 연인 / 아는 사이 / 대화한 사이(1:1 대화를 한 상대, 친구 신청 없이도) 묶음 ((2026-12-15) 성역의 사람들(NPC) 묶음은 뺐다). 이름 아래 하트 5개 = 두 사람이 함께 쓰는 라포 (아래에서부터 차오름, 하트 1개 = 20%)
     1:1 대화 50번 · 서로의 글에 단 댓글 50개마다 +5%, 선물 1번마다 +5% (서버 _naru/modules/rapport.js)
     (2026-12-23) 화면 아래 안내는 조건 숫자를 숨기고 힌트만 보여 준다 (rl-legend)
   - 사람을 누르면 그 사람이 고른 템플릿으로 프로필 → [친구 신청] [연인 신청(80%부터)] [편지] [1:1]
   - 친구·연인 신청을 받으면 시스템 창 「친구 신청이 도착했습니다」 (실시간) → 수락하면 관계도에 「아는 사이」
   - 접속 멤버를 누르면 나오는 메뉴에도 [📜 프로필 보기] [🤝 친구 신청]
   - 운영진: 관계도의 [NPC 편집] 또는 관리자 띠 [NPC 편집] → NPC 사진·이름·설명·프로필을 넣고 [모두에게 저장] (maplayout 의 npcs 문서)
   서버: _naru/queries/rel.js · _naru/mutations/rel.js */
(function () {
  "use strict";
  var IMG = "/game/ui/rel/", SDK = "https://sdk.naru.pub/sdk/1.1.0/naru.js";
  var DOT = '"Galmuri11","HeirofLight","Noto Sans KR",sans-serif';
  function B() { return window.__LIBIDO_BOOT || {}; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function toast(m) { var t = document.getElementById("toast"); if (!t) { alert(m); return; } t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove("show"); }, 2800); }
  var NP = null; function naru() { if (!NP) NP = import(SDK).then(function (m) { return m.createNaru({ site: "444" }); }); return NP; }
  var ADMIN = false; naru().then(function (n) { return n.auth.session(); }).then(function (a) { if (a) ADMIN = true; }).catch(function () {});
  function isAdmin() { return ADMIN || !!document.getElementById("libido-owner-banner"); }
  /* (2026-12-23) 작은 사진 칸 위치: crop = { z: 확대 %, x·y: 옮긴 정도(칸 크기 %) } — 서버 mutations/rel.js saveProfile 이 범위를 다시 자른다
     crop 이 있으면 그림 전체(contain)를 기준으로 확대·이동 (cover 는 전신 그림의 머리를 잘라 버려서) · 없으면 예전처럼 가운데 꽉 채움 */
  function cropT(c) { return c && Number(c.z) >= 100 ? "translate(" + (Number(c.x) || 0) + "%," + (Number(c.y) || 0) + "%) scale(" + Number(c.z) / 100 + ")" : ""; }
  function picStyle(c) { var t = cropT(c); return t ? " style='object-fit:contain;transform:" + t + "'" : ""; }
  function avUrl(raw) { try { return window.LibidoAvatar ? window.LibidoAvatar.url(raw) : ""; } catch (e) { return ""; } }

  var css = document.createElement("style");
  css.textContent =
    "#panel.rel-panel{display:block;place-items:unset;padding:14px;overflow:auto;color:#efe3d6}" +
    ".rl{max-width:1080px;margin:0 auto;font:13px/1.5 " + DOT + "}.rl h2{margin:0 0 6px;font:700 20px 'Nanum Myeongjo',serif;color:#d9b86a;display:flex;gap:8px;align-items:center}.rl h2 .sp{flex:1}" +
    ".rl-dh{width:12px;height:11px;image-rendering:pixelated;vertical-align:-1px;margin-right:1px}" +
    ".rl-hearts{display:flex;gap:2px;justify-content:center;position:relative}.rl-hearts[data-pct]:hover::after{content:attr(data-pct);position:absolute;left:50%;bottom:calc(100% + 6px);transform:translateX(-50%);white-space:nowrap;padding:3px 8px;border-radius:6px;background:#2a1520f0;border:1px solid #f3a0b480;color:#ffd6e0;font:600 12px/1.3 system-ui,sans-serif;letter-spacing:0;pointer-events:none;z-index:30;box-shadow:0 3px 10px #0008}.rl-h{position:relative;width:22px;height:19px;background:url(" + IMG + "heart_empty.png) 0 0/22px 19px;image-rendering:pixelated}.rl-h i{position:absolute;left:0;right:0;bottom:0;background:url(" + IMG + "heart_full.png) left bottom/22px 19px;image-rendering:pixelated}" +
    ".rl-pct{font-size:10px;color:#a8979f;text-align:center}" +
    ".rl-chart{position:relative;padding:8px 0 4px}.rl-row{display:flex;justify-content:center;gap:20px;flex-wrap:wrap}" +
    ".rl-card{width:116px;display:grid;justify-items:center;gap:5px;cursor:pointer;background:none;border:0;color:inherit;font:inherit;padding:0}" +
    ".rl-pic{width:82px;height:82px;background:#1c1424;border:3px solid #2f2522;outline:1px solid #6b4e3a;overflow:hidden;box-shadow:0 3px 0 #000a}.rl-pic img{width:100%;height:100%;object-fit:cover;image-rendering:pixelated;display:block}" +
    ".rl-card:hover .rl-pic,.rl-card:focus-visible .rl-pic{outline-color:#d9b86a}" +
    ".rl-name{min-width:94px;max-width:116px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:center;padding:4px 8px;background:linear-gradient(#2a1a26,#1a1018);border:2px solid #b58a55;box-shadow:inset 0 0 0 1px #000;color:#f3d8a0;font-weight:700;font-size:12px}" +
    ".rl-name.npc{border-color:#6a7aa8;color:#c8d4f0}.rl-sub{font-size:11px;color:#a8979f;text-align:center;max-width:140px}" +
    ".rl-me .rl-pic{width:102px;height:102px;border-color:#d9b86a}" +
    ".rl button.b,.rl-win button.b{font:inherit;font-size:12px;color:#efe3d6;background:#211623;border:1px solid #6b4e3a;padding:4px 10px;cursor:pointer}.rl button.b:hover,.rl-win button.b:hover{border-color:#d9b86a}" +
    ".rl .go,.rl-win .go{background:#7a1f33!important;border-color:#b8566c!important}.rl .gold,.rl-win .gold{border-color:#d9b86a!important;color:#f3d8a0!important}" +
    ".rl-grp{position:relative;border:1px dashed;padding:22px 14px 14px;margin-top:26px;min-width:150px}.rl-grp>b{position:absolute;top:-11px;left:50%;transform:translateX(-50%);background:#0d0911;padding:0 10px;font:700 15px 'Nanum Myeongjo',serif;white-space:nowrap}" +
    ".rl-grp.tier{border-color:#c98aa6}.rl-grp.tier>b{color:#f3b8d0}.rl-grp.chat{border-color:#6f9c94}.rl-grp.chat>b{color:#bfe3da}.rl-grp.love{border-color:#c8566c}.rl-grp.love>b{color:#ff9aa8}.rl-grp.know{border-color:#b58a55}.rl-grp.know>b{color:#f3d8a0}.rl-grp.npc{border-color:#6a7aa8}.rl-grp.npc>b{color:#c8d4f0}" +
    ".rl-empty{color:#a8979f;font-size:12px;text-align:center;padding:6px 10px}" +
    ".rl svg.w{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}" +
    ".rl-legend{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;color:#a8979f;font-size:11px;margin-top:12px}" +
    /* 창 */
    ".rl-ov{position:fixed;inset:0;z-index:100500;background:#050409dd;overflow:auto}.rl-ov .rl-win{margin-bottom:24px!important}" +
    ".rl-win{width:min(980px,100%);background:#150f1c;border:2px solid #d9b86a;box-shadow:0 0 0 3px #0d0911,0 0 0 4px #6b4e3a,0 14px 40px #000;color:#efe3d6;font:13px/1.5 " + DOT + "}" +
    ".rl-win>h4{margin:0;padding:7px 12px;background:#3a1725;color:#f3d8a0;font-size:14px;border-bottom:1px solid #6b4e3a;display:flex;align-items:center;gap:8px}.rl-win>h4 span{flex:1}" +
    /* 프로필 보기: 창 테두리·제목 줄 없이 템플릿(레이아웃)만 크게 · 닫기 ✕ 는 그림 오른쪽 위 */
    ".rl-win.bare{background:none!important;border:0!important;box-shadow:none!important}.rl-win.bare>.bd{padding:0}" +
    ".rl-win.bare>h4{position:absolute;right:-6px;top:-14px;z-index:5;padding:0;background:none;border:0}.rl-win.bare>h4 span{display:none}.rl-win.bare>h4 button.b{width:32px;height:32px;padding:0;border-radius:50%;font-size:15px;background:#150f1ce6;border-color:#d9b86a}" +
    ".rl-win.bare .rl-acts{justify-content:center;margin-top:10px}" +
    ".rl-win.bare .tp.t-book{max-width:none;width:100%}" +
    ".rl-win .bd{padding:14px}.rl-win.small{width:min(380px,100%);margin-top:12vh}.rl-win.small .bd{display:grid;gap:10px;justify-items:center;text-align:center}" +
    ".rl-acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;justify-content:center}.rl-acts button:disabled{opacity:.5;cursor:not-allowed}" +
    ".rl-tag{font-size:11px;color:#ffb7c3;background:#3a1018;border:1px solid #8a3a4a;padding:1px 6px}.rl-tag.k{color:#f3d8a0;background:#2a1a10;border-color:#8a6a3a}" +
    ".rl-lay{display:grid;grid-template-columns:330px minmax(0,1fr);gap:18px}@media(max-width:820px){.rl-lay{grid-template-columns:minmax(0,1fr)}}" +
    ".rl-tl{display:grid;gap:6px}.rl-tl button{display:flex;gap:8px;align-items:center;text-align:left;font:inherit;color:#efe3d6;background:#1a1220;border:1px solid #493044;padding:5px;cursor:pointer}.rl-tl button.on{border-color:#d9b86a;background:#3a1725}.rl-tl i{width:42px;height:30px;flex:none;border:1px solid #000}" +
    ".rl-form{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.rl-form label{display:grid;gap:3px;font-size:11px;color:#a8979f}.rl-form .w{grid-column:1/-1}" +
    ".rl-form input,.rl-form textarea{font:inherit;color:#efe3d6;background:#07050b;border:1px solid #493044;padding:6px;min-width:0}.rl-form textarea{min-height:64px;resize:vertical}" +
    ".rl-msg{color:#ff9aa8;min-height:1.4em;font-size:12px}.rl-hint{font-size:11px;color:#a8979f}" +
    /* 템플릿 */
    ".tp{width:100%;max-width:560px;min-height:300px;position:relative;color:#2a2228;font-family:'Courier New','Noto Sans KR',monospace;margin:0 auto}" +
    ".tp .ph{background:#cfc7b8;overflow:hidden}.tp .ph img{width:100%;height:100%;object-fit:contain;image-rendering:pixelated;display:block}.tp .rl-hearts{justify-content:flex-start}.tp p{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}" +
    ".t-file{background:#e8e6e1;padding:18px;display:grid;grid-template-columns:180px minmax(0,1fr);gap:16px;box-shadow:inset 0 0 0 1px #bbb,6px 6px 0 #0006}" +
    ".t-file .ph{height:240px;border:8px solid #fff;box-shadow:0 2px 4px #0005;transform:rotate(-2deg)}.t-file .clip{position:absolute;left:92px;top:4px;width:14px;height:40px;border:3px solid #888;border-radius:8px}" +
    ".t-file h5{margin:0 0 6px;font-size:16px;letter-spacing:.1em;border-bottom:2px solid #333}.t-file .bar{background:#333;color:#eee;font-size:10px;line-height:1.5;padding:1px 6px;margin:8px 0 4px;letter-spacing:.1em;height:auto;min-height:0;overflow:visible;border:0;border-radius:0;box-sizing:border-box}" +
    ".t-file .f{display:flex;gap:8px;font-size:12px;border-bottom:1px dashed #999;padding:2px 0}.t-file .f b{width:56px;flex:none;color:#555;font-weight:400}" +
    ".t-file .stamp{position:absolute;right:20px;bottom:16px;border:3px solid #c0283a;color:#c0283a;padding:2px 8px;font-weight:700;transform:rotate(-8deg);letter-spacing:.1em;background:#e8e6e1cc}" +
    ".t-passport{background:#e6dcc4;padding:16px;display:grid;grid-template-columns:170px minmax(0,1fr);gap:14px;border:10px solid #8a7a62;outline:2px solid #3a3228;background-image:radial-gradient(#d8ccb0 1px,transparent 1px);background-size:6px 6px}" +
    ".t-passport .ph{height:210px;filter:grayscale(1) contrast(1.1);border:2px solid #555}.t-passport h5{margin:0;font-size:21px;letter-spacing:.04em}.t-passport .sm{font-size:10px;color:#666;letter-spacing:.06em}" +
    ".t-passport .seal{position:absolute;left:112px;bottom:16px;width:92px;height:92px;border:4px solid #b8323c;border-radius:50%;color:#b8323c;display:grid;place-items:center;text-align:center;font-size:10px;font-weight:700;transform:rotate(-15deg);opacity:.7;pointer-events:none}" +
    ".t-passport .f{font-size:12px;border-bottom:1px solid #8a7a62;padding:3px 0}.t-passport .f small{display:block;font-size:9px;color:#777}" +
    ".t-gothic{background:#5a1018;color:#e8d4b0;padding:20px;border:3px double #c8a060;outline:6px solid #3a0a10;display:grid;grid-template-columns:160px minmax(0,1fr);gap:18px;font-family:'Nanum Myeongjo',serif}" +
    ".t-gothic .ph{height:220px;border:4px double #c8a060;background:#100}.t-gothic h5{margin:0 0 8px;font-size:28px;letter-spacing:.12em;text-align:center;color:#e8c890}" +
    ".t-gothic .s{border-top:1px solid #c8a06088;padding:6px 0}.t-gothic .s b{display:block;font-size:12px;letter-spacing:.2em;color:#c8a060}.t-gothic .rl-hearts{justify-content:center}" +
    ".t-notebook{background:#3a3532;padding:16px;display:grid;grid-template-columns:190px minmax(0,1fr);gap:12px;border-radius:6px;min-height:320px}" +
    ".t-notebook .pol{background:#fff;padding:8px 8px 28px;box-shadow:2px 3px 0 #0006;transform:rotate(-3deg);align-self:start}.t-notebook .ph{height:170px}.t-notebook .pol span{display:block;text-align:center;font-size:13px;margin-top:6px}" +
    ".t-notebook .pg{background:#f4f0e6;padding:10px;background-image:repeating-linear-gradient(transparent 0 19px,#cfd8e6 19px 20px)}.t-notebook .tab{display:inline-block;background:#e8dfc8;border:1px solid #999;font-size:10px;padding:0 6px;letter-spacing:.1em;margin:4px 0 2px}" +
    ".t-notebook .tape{position:absolute;left:66px;top:4px;width:60px;height:18px;background:#d8302c;transform:rotate(-6deg)}" +
    ".t-image{max-width:720px;background:#0d0911;border:2px solid #6b4e3a;padding:6px}.t-image img{display:block;width:100%;height:auto;max-height:80vh;object-fit:contain}.t-image .rl-hearts{justify-content:center;margin-top:6px}" +
    /* 입대증 (ENLISTMENT RECORD) */
    /* 책 템플릿: 1920×1080 그림 위 % 자리 (cqw = 책 너비의 1%) */
    ".t-book{position:relative;width:100%;aspect-ratio:16/9;container-type:inline-size;background:#1c1616 center/100% 100% no-repeat;border-radius:4px;overflow:hidden;box-shadow:0 10px 30px #000a;font-family:'Nanum Myeongjo',serif}" +
    ".t-book.v-dark{background-image:url(" + IMG + "book_dark.webp);--ink:#efe0c6;--lab:#c9a46a;--hd:#f4c8b8}.t-book.v-dim{background-image:url(" + IMG + "book_dim.webp);--ink:#f2e2c8;--lab:#e0a888;--hd:#f8d0c0}.t-book.v-light{background-image:url(" + IMG + "book_light.webp);--ink:#3a2a24;--lab:#7a5070;--hd:#5a2a5a}" +
    ".t-book .bk-l{position:absolute;left:23.5%;top:35%;width:24%;height:51%;display:flex;flex-direction:column;gap:.5cqw;color:var(--ink);overflow:hidden}" +
    ".t-book .ln{display:flex;align-items:baseline;gap:.6cqw;min-width:0;border-bottom:1px solid color-mix(in srgb,var(--ink) 25%,transparent);padding-bottom:.15cqw}.t-book .ln small{flex:none;font-size:.95cqw;letter-spacing:.08em;color:var(--lab)}" +
    ".t-book .ln b{min-width:0;font:400 1.5cqw/1.1 'Nanum Pen Script',cursive;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.t-book .ln2{display:grid;grid-template-columns:1fr 1fr;gap:1.2cqw}.t-book .ln3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:1cqw}" +
    ".t-book .ln.bio{flex:1;min-height:0;flex-direction:column;gap:.2cqw;border:0}.t-book .ln.bio p{margin:0;font:400 1.1cqw/1.3 'Nanum Pen Script',cursive;overflow-y:auto;overflow-x:hidden;min-height:0;flex:1;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere;padding-right:.4cqw;scrollbar-width:thin;scrollbar-color:#8a6a9acc #0000000f}.t-book .ln.bio p::-webkit-scrollbar{width:5px}.t-book .ln.bio p::-webkit-scrollbar-track{background:#0000000f;border-radius:3px}.t-book .ln.bio p::-webkit-scrollbar-thumb{background:#8a6a9acc;border-radius:3px}" +
    ".t-book .bk-ph{position:absolute;left:57.7%;top:27%;width:15%;height:44.5%;border-radius:.6cqw;overflow:hidden;box-shadow:inset 0 0 0 .2cqw #0006}.t-book .bk-ph img{width:100%;height:100%;object-fit:cover!important}.tp img[src^='data:image/webp'],.tp img[src^='data:image/jpeg']{image-rendering:auto!important}" +
    ".t-book .bk-ph.none{display:grid;place-items:center;background:#0004}.t-book .bk-ph.none span{font:700 .9cqw/1 'Nanum Myeongjo',serif;letter-spacing:.3em;color:#fff8}" +
    ".t-book .bk-id{position:absolute;left:75.8%;top:27%;width:15%;height:44.5%;border-radius:.6cqw;background:linear-gradient(#000a,#0008);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.8cqw;text-align:center;padding:1cqw;box-sizing:border-box;color:#f4e6d0}" +
    ".t-book.v-light .bk-id{background:linear-gradient(#fff8e8d8,#f4e8d8c8);color:#3a2a24}" +
    ".t-book .bk-id small{font-size:.75cqw;letter-spacing:.25em;opacity:.8}.t-book .bk-id b{font:400 2cqw/1.05 'Nanum Pen Script',cursive;color:var(--hd);word-break:keep-all}.t-book .bk-id span{font-size:.95cqw;opacity:.9}" +
    ".t-book .bk-id i{font:400 1.4cqw/1 'Nanum Pen Script',cursive;font-style:normal;color:#9ab0e8;border-top:1px solid currentColor;padding-top:.4cqw;margin-top:.6cqw;opacity:.9}.t-book.v-light .bk-id i{color:#2b3a6e}" +
    ".t-book .rl-hearts{transform:scale(.9)}" +
    ".t-enlist{max-width:860px;box-sizing:border-box;container-type:inline-size;position:relative;padding:30px 34px 26px;color:#3b2d24;font-family:'Special Elite','Nanum Gothic Coding',monospace;background:radial-gradient(ellipse at 22% 18%,#d8c9a866 0 9%,transparent 22%),radial-gradient(circle at 86% 64%,#c9b48c55 0 3%,transparent 9%),radial-gradient(circle at 8% 88%,#c4ab8255 0 2%,transparent 6%),radial-gradient(ellipse at center,#efe6cf 30%,#ddd0b2 100%);box-shadow:0 0 0 1px #b7a582,8px 10px 0 #0007,inset 0 0 60px #9c84582e}" +
    ".t-enlist::before,.t-enlist::after{content:'';position:absolute;pointer-events:none}.t-enlist::before{inset:12px;border:2px solid #4a382c}.t-enlist::after{inset:17px;border:1px solid #4a382c}" +
    ".t-enlist .fold{position:absolute;left:50%;top:0;bottom:0;width:3px;margin-left:-1px;background:linear-gradient(90deg,#0000,#a8956f66,#fff8,#0000);pointer-events:none}" +
    ".t-enlist .st{position:absolute;font:13px/1 serif;color:#3b2d24}.t-enlist .st.a{left:8px;top:7px}.t-enlist .st.b{right:8px;top:7px}.t-enlist .st.c{left:8px;bottom:7px}.t-enlist .st.d{right:8px;bottom:7px}" +
    ".t-enlist .hd{display:grid;grid-template-columns:120px minmax(0,1fr) 120px;align-items:start;gap:8px;position:relative;z-index:1}" +
    ".t-enlist .fm{font:700 10px/1 'Nanum Myeongjo',serif;letter-spacing:.14em;color:#5b4a3c;padding-top:12px}.t-enlist .no{text-align:right;color:#9a3232;font-size:14px;padding-top:8px}.t-enlist .no .rl-hearts{justify-content:flex-end;margin-top:8px}" +
    ".t-enlist h5{margin:0;text-align:center;font:700 30px/1.1 Cinzel,'Nanum Myeongjo',serif;letter-spacing:.12em;color:#2e221b}" +
    ".t-enlist .dv{display:flex;align-items:center;gap:6px;margin:6px 8% 4px;color:#3b2d24;font-size:9px}.t-enlist .dv::before,.t-enlist .dv::after{content:'';flex:1;border-top:1px solid #3b2d24}" +
    ".t-enlist .sb{text-align:center;font:700 15px/1.3 'Nanum Myeongjo',serif;letter-spacing:.42em;color:#9a3232;padding-left:.42em}" +
    ".t-enlist .bd2{display:grid;grid-template-columns:190px minmax(0,1fr);gap:26px;margin-top:20px;position:relative;z-index:1}" +
    ".t-enlist .ph{aspect-ratio:4/5;height:auto;border:2px solid #5a4838;background:#c8bca2;position:relative;overflow:hidden}.t-enlist .ph img{object-fit:cover;filter:sepia(.55) contrast(1.05) saturate(.8)}" +
    ".t-enlist .ph.none::before{content:'';position:absolute;left:30%;top:24%;width:40%;aspect-ratio:1;border-radius:50%;background:#a99b80}.t-enlist .ph.none::after{content:'PHOTOGRAPH';position:absolute;left:8%;right:8%;bottom:0;height:34%;border-radius:50% 50% 0 0;background:#a99b80;color:#7a6c55;font:700 9px/1 'Nanum Myeongjo',serif;letter-spacing:.2em;display:grid;place-items:end center;padding-bottom:12px}" +
    ".t-enlist .tb{margin-top:18px;border:2px dashed #7a6a58;height:128px;display:grid;place-items:center;align-content:center;gap:8px}.t-enlist .tb svg{width:52px;height:56px}.t-enlist .tb small{font:700 9px/1 'Nanum Myeongjo',serif;letter-spacing:.12em;color:#5b4a3c}" +
    ".t-enlist .rw{display:grid;gap:22px;grid-template-columns:minmax(0,1fr)}.t-enlist .rw.c2{grid-template-columns:1fr 1fr}.t-enlist .rw.c3{grid-template-columns:1fr 1fr 1fr}" +
    ".t-enlist .ef{margin-bottom:12px;min-width:0}.t-enlist .ef small{display:block;font:700 9px/1.4 'Nanum Myeongjo',serif;letter-spacing:.14em;color:#6a5848}.t-enlist .ef div{font-size:17px;line-height:1.35;min-height:1.4em;border-bottom:2px dotted #7a6a58;padding:2px 0 3px;overflow-wrap:anywhere}" +
    ".t-enlist .ef p{font-size:14.5px;line-height:1.65;margin-top:4px;min-height:3.2em}" +
    ".t-enlist .sg{display:grid;grid-template-columns:1fr 1fr;gap:60px;margin:18px 0 4px 216px;position:relative;z-index:1}.t-enlist .sg b{display:block;font:400 32px/1.1 'Nanum Pen Script',cursive;color:#2b3a6e;border-bottom:1px solid #3b2d24;padding:0 8px 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.t-enlist .sg small{display:block;margin-top:5px;font:700 9px/1 'Nanum Myeongjo',serif;letter-spacing:.14em;color:#5b4a3c}" +
    "@container (max-width:780px){.t-enlist h5{font-size:23px;letter-spacing:.08em}.t-enlist .sb{font-size:12px;letter-spacing:.24em}.t-enlist .hd{grid-template-columns:96px minmax(0,1fr) 96px}.t-enlist .bd2{grid-template-columns:150px minmax(0,1fr);gap:18px}.t-enlist .tb{height:110px}.t-enlist .rw{gap:14px}.t-enlist .ef div{font-size:15px}.t-enlist .sg{margin-left:168px;gap:22px}.t-enlist .sg b{font-size:26px}.t-enlist .sg small{font-size:8px;letter-spacing:.06em}}" +
    "@media(max-width:700px){.t-enlist{padding:24px 20px}.t-enlist .hd{grid-template-columns:minmax(0,1fr)}.t-enlist .fm,.t-enlist .no{text-align:center;padding:0}.t-enlist .no .rl-hearts{justify-content:center}.t-enlist h5{font-size:22px}.t-enlist .bd2{grid-template-columns:minmax(0,1fr)}.t-enlist .ph{max-width:190px}.t-enlist .rw.c3,.t-enlist .rw.c2{grid-template-columns:1fr 1fr;gap:14px}.t-enlist .sg{margin-left:0;gap:20px}.t-enlist .fold{display:none}}" +
    "@media(max-width:600px){.t-file,.t-passport,.t-gothic,.t-notebook{grid-template-columns:minmax(0,1fr)}.t-file .ph,.t-passport .ph,.t-gothic .ph{height:200px;max-width:200px}}" +
    /* NPC 콘솔 */
    ".rl-npcs{display:grid;gap:8px}.rl-npc{display:grid;grid-template-columns:64px minmax(0,1fr) auto;gap:10px;align-items:center;background:#1a1220;border:1px solid #493044;padding:6px}.rl-npc img{width:64px;height:64px;object-fit:cover;image-rendering:pixelated;background:#0d0911}" +
    ".mbtn .rl-new{margin-left:auto;font:700 10px/1 " + DOT + ";color:#ffd8de;background:#7a1f33;border:1px solid #d8aab0;padding:2px 4px}";
  document.head.appendChild(css);
  if (!document.getElementById("rl-fonts")) { var fl = document.createElement("link"); fl.id = "rl-fonts"; fl.rel = "stylesheet"; fl.href = "https://fonts.googleapis.com/css2?family=Special+Elite&family=Nanum+Gothic+Coding&family=Nanum+Pen+Script&family=Cinzel:wght@700&display=swap"; document.head.appendChild(fl); }

  function dh(n) { var o = ""; while (n-- > 0) o += "<img class='rl-dh' src='" + IMG + "heart_full.png' alt=''>"; return o; }
  function hearts(p, lover) {
    p = Math.max(0, Math.min(100, Number(p) || 0)); var h = "";
    for (var i = 0; i < 5; i++) { var f = Math.max(0, Math.min(1, (p - i * 20) / 20)); h += "<span class='rl-h'><i style='height:" + Math.round(f * 100) + "%'></i></span>"; }
    var t = lover ? "연인" : relTier(p);
    /* (2026-12-31) 운영자 요청: 하트에 커서를 올리면 몇 % 인지 말풍선로 */
    var pl = "하트 " + Math.round(p) + "%" + (t ? " · " + t : "");
    return "<div class='rl-hearts' role='img' aria-label='" + pl + "' data-pct='" + pl + "'>" + h + "</div>" + (t ? "<div class='rl-tier' style='text-align:center;font-size:12px;color:#f3a0b4;margin-top:3px;letter-spacing:.04em'>" + dh(lover ? 5 : p >= 80 ? 4 : p >= 60 ? 3 : 2) + " " + t + "</div>" : "");
  }
  /* 하트가 오르면 관계가 바뀐다: 하트 0~1개(0~39%) 아는 사이 → 2개(40%) 친한 사이 → 3개(60%) 편한 사이 → 4개(80%) 특별한 사이 → 연인(연인 신청을 받아들이면)
     아는 사이는 라벨 없이(묶음 이름이 곧 라벨), 그 위부터 하트 아래에 관계 이름을 보여 준다 */
  var TIERS = [[80, "특별한 사이"], [60, "편한 사이"], [40, "친한 사이"]];
  function relTier(p) { p = Number(p) || 0; for (var i = 0; i < TIERS.length; i++) if (p >= TIERS[i][0]) return TIERS[i][1]; return ""; }
  window.__relTier = relTier;

  /* ---------- 사진 고르기 (작게 줄인 data 주소) ---------- */
  var PHOTO_MAX = 56000;
  /* (2027-01-02) 프로필 사진은 선명하게: 긴 변 side px 로 줄여 나루 미디어에 올리고 주소만 저장한다 (data 주소는 64KB 한도 때문에 360px·낮은 화질이라 깨져 보였다)
     올리기에 실패하면(한 시간에 10장 등) 예전처럼 작은 data 주소로 */
  var SDKU = "https://sdk.naru.pub/sdk/1.2.0/naru.js", naruU = null;
  function mediaNaru() { var b = window.__LIBIDO_BOOT; if (b && b.naru && b.naru.media && b.naru.media.upload) return Promise.resolve(b.naru); return import(SDKU).then(function (m) { return naruU || (naruU = m.createNaru({ site: "444" })); }); }
  function sharpBlob(f, side) {
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(f), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(u); no(new Error("그림을 열지 못했어요.")); };
      im.onload = function () {
        URL.revokeObjectURL(u);
        var w = im.naturalWidth, h = im.naturalHeight, s = Math.min(1, side / Math.max(w, h)), c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
        var g = c.getContext("2d"); g.imageSmoothingEnabled = s < 1 && Math.max(w, h) > 128; g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, c.width, c.height);
        c.toBlob(function (bl) {
          if (bl && bl.type === "image/webp") return ok(bl);
          c.toBlob(function (b2) { b2 ? ok(b2) : no(new Error("그림을 만들지 못했어요.")); }, "image/jpeg", .9);
        }, "image/webp", .9);
      };
      im.src = u;
    });
  }
  function upPhoto(f, img) {
    if (!/^image\//.test(f.type)) return Promise.reject(new Error("그림 파일(PNG·JPG·WEBP)만 쓸 수 있어요."));
    if (f.size > 12 * 1024 * 1024) return Promise.reject(new Error("12MB보다 작은 그림을 골라 주세요."));
    return sharpBlob(f, img ? 1600 : 1200).then(function (bl) {
      return mediaNaru().then(function (n) { return n.media.upload(bl, { keepOriginal: true }); }).then(function (r) { return r.url; });
    }).catch(function () { return readImg(f, img ? 900 : 360, PHOTO_MAX); });
  }
  function readImg(f, maxSide, maxLen) {
    return new Promise(function (ok, no) {
      if (!/^image\//.test(f.type)) return no(new Error("그림 파일(PNG·JPG·WEBP)만 쓸 수 있어요."));
      if (f.size > 12 * 1024 * 1024) return no(new Error("12MB보다 작은 그림을 골라 주세요."));
      var r = new FileReader(); r.onerror = function () { no(new Error("파일을 읽지 못했어요.")); };
      r.onload = function () {
        var im = new Image(); im.onerror = function () { no(new Error("그림을 열지 못했어요.")); };
        im.onload = function () {
          /* (2027-01-02) 나루가 한 번에 받는 요청이 64KB 까지라 사진은 PHOTO_MAX 안으로 — 더 작게·더 낮은 화질까지 줄이고, webp 를 못 만드는 브라우저(사파리)는 jpeg 로 */
          var sizes = [maxSide, Math.round(maxSide * .8), Math.round(maxSide * .65), Math.round(maxSide * .5), Math.round(maxSide * .38), Math.round(maxSide * .28)];
          for (var i = 0; i < sizes.length; i++) {
            var w = im.naturalWidth, h = im.naturalHeight, s = Math.min(1, sizes[i] / Math.max(w, h)), c = document.createElement("canvas");
            c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
            var g = c.getContext("2d"); g.imageSmoothingEnabled = s < 1 && Math.max(w, h) > 128; g.drawImage(im, 0, 0, c.width, c.height);
            var out = c.toDataURL("image/png"); if (out.length <= maxLen) return ok(out);
            var wb = c.toDataURL("image/webp", .9); if (wb.indexOf("data:image/webp") === 0 && wb.length <= maxLen) return ok(wb);
            var qs = [.78, .62, .48], ty = ["image/webp", "image/jpeg"];
            for (var t = 0; t < ty.length; t++) for (var q = 0; q < qs.length; q++) { wb = c.toDataURL(ty[t], qs[q]); if (wb.indexOf("data:" + ty[t]) === 0 && wb.length <= maxLen) return ok(wb); }
          }
          no(new Error("그림이 너무 커서 줄여도 저장할 수 없어요. 더 작은 그림을 골라 주세요."));
        };
        im.src = r.result;
      };
      r.readAsDataURL(f);
    });
  }

  /* ---------- 템플릿 ---------- */
  var TPLS = [["file", "기밀 문서철", "background:#e8e6e1"], ["passport", "여권", "background:#e6dcc4;outline:3px solid #8a7a62;outline-offset:-3px"], ["gothic", "고딕 캐릭터 시트", "background:#5a1018;outline:2px double #c8a060;outline-offset:-4px"], ["notebook", "수첩과 폴라로이드", "background:#3a3532"], ["enlist", "입대증", "background:#e9dfc6;outline:2px solid #4a382c;outline-offset:-4px"], ["book_dark", "책 · 다크", "background:#1c1616 url(" + IMG + "book_dark.webp) center/cover"], ["book_dim", "책 · 딤", "background:#2a1a12 url(" + IMG + "book_dim.webp) center/cover"], ["book_light", "책 · 라이트", "background:#d8ccb0 url(" + IMG + "book_light.webp) center/cover"], ["image", "내 그림(PNG) 그대로", "background:linear-gradient(135deg,#7a1f33,#2a1a3a)"]];
  /* (2027-01-02) 템플릿 사진 창(책의 사진 칸·문서철·여권 등) 안의 크기·위치 — d.pcrop = { z: 30~400 %, x·y: 칸 크기의 % } (서버 mutations/rel.js saveProfile 이 다시 자른다)
     없으면 예전처럼 꽉 채움. 창 안의 사진 <img alt='… 사진'> 에만 붙인다 */
  function pcropT(c) { return c && Number(c.z) > 0 && (Number(c.z) !== 100 || Number(c.x) || Number(c.y)) ? "translate(" + (Number(c.x) || 0) + "%," + (Number(c.y) || 0) + "%) scale(" + Number(c.z) / 100 + ")" : ""; }
  function tplHTML(tpl, d, photo, opt) {
    var h = tplHTML0(tpl, d, photo, opt), t = tpl !== "image" && d ? pcropT(d.pcrop) : "";
    return t ? h.replace(/(<img src='[^']*' alt='[^']*사진')/g, "$1 data-pimg style='transform:" + t + ";transform-origin:50% 50%'") : h.replace(/(<img src='[^']*' alt='[^']*사진')/g, "$1 data-pimg");
  }
  function tplHTML0(tpl, d, photo, opt) {
    d = d || {}; opt = opt || {};
    var nm = esc(d.name || opt.nick || ""), job = esc(opt.job || ""), hh = opt.heart != null ? hearts(opt.heart) : "";
    var ph = "<div class='ph'>" + (photo ? "<img src='" + esc(photo) + "' alt='" + nm + " 사진'>" : "") + "</div>";
    var age = esc(d.age), per = esc(d.personality), bio = esc(d.bio), oth = esc(d.other);
    /* 책 (Book Overlay By GinyaNokch): 왼쪽 줄 쳐진 장 = 프로필 글 · 오른쪽 첫 창 = 사진 · 둘째 창 = 이름·계급·하트·서명 */
    if (/^book_/.test(tpl)) {
      var ln = function (ko, v) { return "<div class='ln'><small>" + ko + "</small><b>" + (v || "—") + "</b></div>"; };
      var ln2 = function (a, b) { return "<div class='ln2'>" + a + b + "</div>"; };
      return "<div class='tp t-book v-" + tpl.slice(5) + "'><div class='bk-l'>" + ln("이름", nm) + ln("소속 · 계급", esc(d.rank) || job) +
        ln2(ln("생일", esc(d.birth)), ln("출신", esc(d.origin))) + "<div class='ln3'>" + ln("나이", age) + ln("키", esc(d.height)) + ln("체중", esc(d.weight)) + "</div>" +
        ln("성격", per) + ln("특이사항", oth) + "<div class='ln bio'><small>소개</small><p>" + (bio || "—") + "</p></div></div>" +
        "<div class='bk-ph" + (photo ? "" : " none") + "'>" + (photo ? "<img src='" + esc(photo) + "' alt='" + nm + " 사진'>" : "<span>PHOTO</span>") + "</div>" +
        "<div class='bk-id'><small>LIBIDO · CHARACTER</small><b>" + nm + "</b><span>" + (esc(d.rank) || job) + "</span>" + hh + "<i>" + nm + "</i></div></div>";
    }
    if (tpl === "enlist") {
      var no = 0, seed = String(opt.member || d.name || opt.nick || ""); for (var i = 0; i < seed.length; i++) no = (no * 31 + seed.charCodeAt(i)) % 900000; no += 100000;
      var ef = function (ko, en, v, big) { return "<div class='ef'><small>" + ko + " · " + en + "</small>" + (big ? "<p>" + v + "</p>" : "<div>" + v + "</div>") + "</div>"; };
      var fp = "<svg viewBox='0 0 52 56' aria-hidden='true'>" + [6, 10, 14, 18, 22].map(function (r, k) { return "<ellipse cx='26' cy='29' rx='" + r * .9 + "' ry='" + r + "' fill='none' stroke='#2a201a' stroke-width='1.6' stroke-dasharray='" + (k % 2 ? "9 2" : "14 3") + "' transform='rotate(" + (k * 9 - 18) + " 26 29)'/>"; }).join("") + "</svg>";
      return "<div class='tp t-enlist'><span class='fold'></span><span class='st a'>★</span><span class='st b'>★</span><span class='st c'>★</span><span class='st d'>★</span>" +
        "<div class='hd'><div class='fm'>LIBIDO FORM 21</div><div><h5>SANCTUM OF LIBIDO</h5><div class='dv'>•◆•</div><div class='sb'>입 대 증 · ENLISTMENT RECORD</div></div><div class='no'>No. " + no + hh + "</div></div>" +
        "<div class='bd2'><div><div class='ph" + (photo ? "" : " none") + "'>" + (photo ? "<img src='" + esc(photo) + "' alt='" + nm + " 사진'>" : "") + "</div><div class='tb'>" + fp + "<small>RIGHT THUMB PRINT</small></div></div>" +
        "<div>" + ef("이름", "NAME", nm) + ef("소속 · 계급", "GRADE AND ORGANIZATION", esc(d.rank) || job) +
        "<div class='rw c2'>" + ef("생일", "BIRTHDAY", esc(d.birth)) + ef("출신", "ORIGIN", esc(d.origin)) + "</div>" +
        "<div class='rw c3'>" + ef("나이", "AGE", age) + ef("키", "HEIGHT", esc(d.height)) + ef("체중", "WEIGHT", esc(d.weight)) + "</div>" +
        "<div class='rw c2'>" + ef("성격", "PERSONALITY", per) + ef("특이사항", "OTHER", oth) + "</div>" +
        ef("소개", "DESCRIPTION AND REMARKS", bio, 1) + "</div></div>" +
        "<div class='sg'><div><b>" + nm + "</b><small>SIGNATURE OF SOLDIER · 본인 서명</small></div></div></div>";
    }
    if (tpl === "image") return "<div class='tp t-image'>" + (photo ? "<img src='" + esc(photo) + "' alt='" + nm + " 프로필'>" : "<p class='rl-hint'>아직 그림이 없어요.</p>") + hh + "</div>";
    if (tpl === "passport") return "<div class='tp t-passport'>" + ph + "<div><div class='sm'>PASSPORT · 통행증</div><h5>LIBIDO · 성역</h5><div class='sm' style='margin-bottom:8px'>★ " + job + "</div>" +
      "<div class='f'><small>이름 / name</small>" + nm + "</div><div class='f'><small>나이 / age</small>" + age + "</div><div class='f'><small>성격 / personality</small>" + per + "</div><div class='f'><small>소개 / bio</small><p>" + bio + "</p></div><div class='f'><small>기타 / other</small>" + oth + "</div>" +
      (hh ? "<div style='margin-top:8px'>" + hh + "</div>" : "") + "</div><span class='seal'>LIBIDO<br>SANCTUM</span></div>";
    if (tpl === "gothic") return "<div class='tp t-gothic'>" + ph + "<div><h5>CHARACTER</h5><div class='s'><b>NAME · AGE</b>" + nm + (age ? " · " + age : "") + "</div><div class='s'><b>PERSONALITY</b>" + per + "</div><div class='s'><b>BIO</b><p>" + bio + "</p></div><div class='s'><b>OTHER</b>" + oth + "</div>" + (hh ? "<div class='s'>" + hh + "</div>" : "") + "</div></div>";
    if (tpl === "notebook") return "<div class='tp t-notebook'><span class='tape'></span><div><div class='pol'>" + ph + "<span>" + nm + "</span></div></div><div class='pg'><span class='tab'>이름 · 나이</span><div>" + nm + (age ? " · " + age : "") + "</div><span class='tab'>성격</span><div>" + per + "</div><span class='tab'>소개</span><p>" + bio + "</p><span class='tab'>기타</span><div>" + oth + "</div>" + (hh ? "<div style='margin-top:6px'>" + hh + "</div>" : "") + "</div></div>";
    return "<div class='tp t-file'><span class='clip'></span>" + ph + "<div><h5>FILE OF PERSONNEL</h5><div class='rl-hint' style='color:#666'>리비도 성역 · 인물 기록</div>" +
      "<div class='bar'>INFORMATION</div><div class='f'><b>이름</b>" + nm + "</div><div class='f'><b>나이</b>" + age + "</div><div class='f'><b>직업</b>" + job + "</div>" +
      "<div class='bar'>PERSONALITY</div><div class='f'>" + per + "</div><div class='bar'>BIO</div><p style='font-size:12px'>" + bio + "</p><div class='bar'>OTHER</div><div style='font-size:12px'>" + oth + "</div>" +
      (hh ? "<div style='margin-top:6px'>" + hh + "</div>" : "") + "</div><span class='stamp'>CONFIDENTIAL</span></div>";
  }

  /* ---------- 창 ---------- */
  /* 창 위치 (운영진이 [창 위치] 콘솔에서 정함, maplayout 의 relwin 문서): 종류마다 {x: 가운데 가로 %, y: 위 %, w: 너비 px} */
  var WDEF = { sys: { x: 50, y: 18, w: 380 }, prof: { x: 50, y: 4, w: 760 }, edit: { x: 50, y: 3, w: 980 } }, WC = JSON.parse(JSON.stringify(WDEF));
  naru().then(function (n) { return n.collection("maplayout").get("relwin"); }).then(function (d) { if (d && d.data) ["sys", "prof", "edit"].forEach(function (k) { if (d.data[k]) WC[k] = Object.assign({}, WDEF[k], d.data[k]); }); }).catch(function () {});
  function place(sec, kind) {
    var c = WC[kind] || WDEF.prof;
    sec.style.position = "absolute"; sec.style.left = c.x + "%"; sec.style.top = "calc(" + c.y + "vh + 10px)"; sec.style.transform = "translateX(-50%)"; sec.style.margin = "0";
    sec.style.width = "min(" + c.w + "px, calc(100vw - 24px))";
  }
  function win(title, html, small, kind) {
    kind = kind || (small ? "sys" : "prof");
    var ov = document.createElement("div"); ov.className = "rl-ov";
    ov.innerHTML = "<section class='rl-win" + (small ? " small" : "") + "' data-kind='" + kind + "' role='dialog' aria-modal='true' aria-label='" + esc(title) + "'><h4><span>" + esc(title) + "</span><button type='button' class='b' data-x aria-label='닫기'>✕</button></h4><div class='bd'>" + html + "</div></section>";
    document.body.appendChild(ov); place(ov.querySelector(".rl-win"), kind);
    function close() { ov.remove(); document.removeEventListener("keydown", k, true); }
    function k(e) { if (e.key === "Escape") { e.stopPropagation(); close(); } }
    document.addEventListener("keydown", k, true);
    ov.addEventListener("click", function (e) { if (e.target === ov || e.target.closest("[data-x]")) close(); });
    return { ov: ov, el: ov.querySelector(".bd"), close: close };
  }

  /* ---------- NPC ---------- */
  /* NPC 는 maplayout 의 npcs 문서. 아직 저장한 적이 없으면 예시 NPC 3명 (운영진이 눌러서 고치고 [모두에게 저장])
     after = 이 이야기를 읽어야 관계도에 보임 (비우면 처음부터). 정하지 않았으면 「주점가의 소문」 */
  var NPCS = null, AFTER_TITLE = "주점가의 소문";
  var SAMPLE = [
    { name: "마르타", desc: "주점 「붉은 잔」의 주인", img: "", tpl: "file", data: { age: "40대", personality: "수다스럽지만 입이 무겁다", bio: "주점가의 소문은 모두 그녀의 귀를 거쳐 간다.", other: "외상은 사절" } },
    { name: "요한 신부", desc: "성당의 주임 사제", img: "", tpl: "gothic", data: { age: "60", personality: "온화하고 엄격함", bio: "오래도록 성당을 지켜 온 사제. 밤의 일에 대해서는 말을 아낀다.", other: "" } },
    { name: "이름 없는 문지기", desc: "카타콤 입구를 지키는 자", img: "", tpl: "enlist", data: { age: "알 수 없음", rank: "카타콤 · 문지기", personality: "말이 없다", bio: "언제부터 그곳에 서 있었는지 아무도 모른다.", other: "등불을 들고 다닌다" } }
  ];
  function loadNpcs() { return naru().then(function (n) { return n.collection("maplayout").get("npcs"); }).then(function (d) { NPCS = (d && d.data && Array.isArray(d.data.list)) ? d.data.list : JSON.parse(JSON.stringify(SAMPLE)); return NPCS; }).catch(function () { NPCS = NPCS || JSON.parse(JSON.stringify(SAMPLE)); return NPCS; }); }
  /* 이야기 목록 (NPC 가 보이는 때 고르기·확인) */
  var STORY = null;
  function loadStory() { var b = B(); if (STORY || !b.naru) return Promise.resolve(STORY); return b.naru.query("story:nodes", {}).then(function (s) { STORY = s && s.nodes ? s : null; return STORY; }).catch(function () { return null; }); }
  function storyTitle(id) { return STORY && STORY.nodes[id] ? STORY.nodes[id].title : id; }
  function defAfter() { if (!STORY) return ""; for (var k in STORY.nodes) if (STORY.nodes[k].title === AFTER_TITLE) return k; return ""; }
  function afterOf(n) { return n.after != null ? n.after : defAfter(); }
  function myRead() { try { var r = JSON.parse((CH && CH.me && CH.me.story) || "[]"); return Array.isArray(r) ? r : []; } catch (e) { return []; } }
  function npcOpen(n) { var a = afterOf(n); return !a || myRead().indexOf(a) >= 0; }

  /* ---------- 관계도 화면 ---------- */
  var CH = null;
  function render() {
    var panel = document.getElementById("panel"); if (!panel) return;
    panel.classList.add("rel-panel"); panel.classList.remove("mail-panel", "quest-panel", "map-panel");
    panel.innerHTML = "<div class='rl'><h2>관계도<span class='sp'></span>" + (isAdmin() ? "<button type='button' class='b gold' data-pos>창 위치</button>" : "") + "</h2><div class='rl-hint'>불러오는 중…</div></div>";
    var b = B(); if (!b.naru) { panel.querySelector(".rl-hint").textContent = "⚠ 게임 정보가 아직 준비되지 않았어요. 새로고침(Ctrl+Shift+R) 해 주세요."; return; }
    Promise.all([b.naru.query("rel:chart", { token: b.token }), loadNpcs(), loadStory()]).then(function (r) { CH = r[0]; draw(panel); })
      .catch(function (e) { panel.querySelector(".rl-hint").textContent = "⚠ " + (e && e.message || "관계도를 불러오지 못했어요."); });
  }
  function card(o) {
    var pic = o.photo || avUrl(o.avatar) || "";
    return "<button type='button' class='rl-card' data-m='" + esc(o.member) + "'><div class='rl-pic'>" + (pic ? "<img src='" + esc(pic) + "' alt=''" + picStyle(o.crop) + ">" : "") + "</div><div class='rl-name'>" + esc(o.nick) + "</div>" + hearts(o.pct, o.status === "lover") + "</button>";   /* (2026-12-23) 호감 % 글씨는 숨겼다 — 하트만 보인다 */
  }
  function draw(panel) {
    var me = CH.me, pr = me.profile, pic = (pr && pr.tpl !== "image" && pr.photo) || avUrl(me.avatar);
    /* (2027-01-02) 모욕을 준 이 (나를 10번 넘게 흡혈한 뱀파이어 · queries/rel.js insult) — 연인이 아니면 이 묶음에만 */
    var ins = CH.people.filter(function (p) { return p.insult && p.status !== "lover"; });
    var lov = CH.people.filter(function (p) { return p.status === "lover"; }), rest = CH.people.filter(function (p) { return p.status !== "lover" && !p.insult; });
    var kn = rest.filter(function (p) { return p.status !== "chat" && !relTier(p.pct); }), tk = rest.filter(function (p) { return p.status === "chat" && !relTier(p.pct); });
    /* 하트로 오른 관계(친한·편한·특별한 사이): 친구든 1:1 대화만 한 사이든 하트 %로 묶는다 */
    var up = TIERS.map(function (t) { return { name: t[1], list: rest.filter(function (p) { return relTier(p.pct) === t[1]; }) }; });
    var adm = isAdmin(), shown = 0;
    var npc = (NPCS || []).map(function (n, i) {
      var open = npcOpen(n); if (!open && !adm) return ""; shown++;
      return "<button type='button' class='rl-card' data-n='" + i + "'" + (open ? "" : " style='opacity:.6'") + "><div class='rl-pic'>" + (n.img ? "<img src='" + esc(n.img) + "' alt=''>" : "") + "</div><div class='rl-name npc'>" + esc(n.name) + "</div><div class='rl-sub'>" + esc(n.desc) + "</div>" +
        (adm ? "<div class='rl-sub' style='color:#7fe3ff'>" + (open ? "" : "🔒 「" + esc(storyTitle(afterOf(n))) + "」 뒤 · ") + "눌러서 편집</div>" : "") + "</button>";
    }).join("");
    if (!shown) npc = "<div class='rl-empty'>" + ((NPCS || []).length ? "「" + esc(storyTitle(defAfter()) || AFTER_TITLE) + "」 이야기를 끝내면 성역의 사람들을 만날 수 있어요" : "아직 없어요") + "</div>";
    panel.querySelector(".rl").innerHTML = "<h2>관계도<span class='sp'></span>" + (isAdmin() ? "<button type='button' class='b gold' data-pos>창 위치</button>" : "") + "</h2>" +
      "<div class='rl-chart'><svg class='w' aria-hidden='true'></svg>" +
      "<div class='rl-row'><div class='rl-card rl-me' data-self><div class='rl-pic'>" + (pic ? "<img src='" + esc(pic) + "' alt=''" + picStyle(pr && pr.data && pr.data.crop) + ">" : "") + "</div><div class='rl-name'>" + esc(me.nick) + " (나)</div><div class='rl-sub'>" + esc(me.job || "") + (pr ? " · 프로필 등록됨" : " · 아직 프로필이 없어요") + "</div>" +
      "<div class='rl-acts' style='margin-top:2px'><button type='button' class='b gold' data-edit>✎ 내 프로필 " + (pr ? "수정" : "등록") + "</button>" + (pr ? "<button type='button' class='b' data-view>보기</button>" : "") + "</div></div></div>" +
      "<div class='rl-row' style='gap:34px;align-items:flex-start'>" +
      "<div class='rl-grp love' data-g><b>연인</b><div class='rl-row'>" + (lov.length ? lov.map(card).join("") : "<div class='rl-empty'>아직 없어요</div>") + "</div></div>" +
      up.map(function (g) { return g.list.length ? "<div class='rl-grp tier' data-g><b>" + g.name + "</b><div class='rl-row'>" + g.list.map(card).join("") + "</div></div>" : ""; }).join("") +
      "<div class='rl-grp know' data-g><b>아는 사이</b><div class='rl-row'>" + (kn.length ? kn.map(card).join("") : "<div class='rl-empty'>아직 없어요<br>다른 사람 프로필에서 [친구 신청]을 해 보세요</div>") + "</div></div></div>" +
      (ins.length ? "<div class='rl-grp insult' style='margin-left:9%;margin-right:9%'><b style='color:#ff6b7f'>🩸 모욕을 준</b><div class='rl-row'>" + ins.map(card).join("") + "</div></div>" : "") +
      "<div class='rl-grp chat' style='margin-left:9%;margin-right:9%'><b>대화한 사이</b><div class='rl-row'>" + (tk.length ? tk.map(card).join("") : "<div class='rl-empty'>아직 없어요<br>1:1 대화를 하면 여기에 올라와요</div>") + "</div></div>" +
      "<div class='rl-legend'><span>♡ 대화를 많이 나누면 자연스레 하트가 차올라요</span><span>서로의 글에 마음을 남기는 것도 좋아요</span><span>가끔은 작은 선물이 거리를 좁혀 줘요</span><span>하트가 차오를수록 사이도 깊어져요…</span></div></div>";
    wires(panel);
  }
  function wires(panel) {
    var c = panel.querySelector(".rl-chart"), s = c && c.querySelector("svg.w"); if (!s) return;
    var r = c.getBoundingClientRect(), meB = c.querySelector(".rl-me .rl-acts"); if (!meB) return;
    var mb = meB.getBoundingClientRect(), mx = mb.left + mb.width / 2 - r.left, my = mb.bottom - r.top + 2, mid = my + 14, out = "";
    c.querySelectorAll("[data-g]").forEach(function (g, i) {
      var gb = g.getBoundingClientRect(), tx = (g.classList.contains("npc") ? gb.left + 34 : gb.left + gb.width / 2) - r.left, ty = gb.top - r.top;
      var g0 = c.querySelector("[data-g]").getBoundingClientRect().top - r.top, row1 = 0; c.querySelectorAll("[data-g]:not(.npc)").forEach(function (q) { if (q.getBoundingClientRect().top - r.top <= g0 + 20) row1++; });
      if (g.classList.contains("npc")) { if (row1 > 2) return; tx = Math.min(tx, gb.left - r.left + 34); }
      else if (ty > g0 + 20) return; /* 줄이 바뀐 묶음은 화살표 없이 이어서 놓는다 (다른 묶음을 가로지르지 않게) */
      out += "<path d='M" + mx + " " + my + " V" + mid + " H" + tx + " V" + (ty - 12) + "' fill='none' stroke='#8a6a4a' stroke-width='2'/><path d='M" + (tx - 5) + " " + (ty - 18) + " L" + tx + " " + (ty - 11) + " L" + (tx + 5) + " " + (ty - 18) + "' fill='none' stroke='#8a6a4a' stroke-width='2'/>";
    });
    s.innerHTML = out;
  }
  window.addEventListener("resize", function () { var p = document.querySelector("#panel.rel-panel"); if (p && !p.hidden) wires(p); });

  /* ---------- 프로필 보기 ---------- */
  function openProfile(member) {
    var b = B(); if (!b.naru) return;
    var w = win("프로필", "<div class='rl-hint'>불러오는 중…</div>");
    b.naru.query("rel:profile", { token: b.token, member: member }).then(function (p) {
      var pr = p.profile, photo = pr && pr.photo ? pr.photo : avUrl(p.avatar), h = p.heart ? p.heart.pct : null;
      var body = pr ? tplHTML(pr.tpl, pr.data, photo, { nick: p.nick, job: p.job, member: p.member, heart: p.self ? null : h }) :
        "<div class='rl-win small' style='margin:0 auto;box-shadow:none;border:0;background:none'><div class='bd'><div class='rl-pic' style='width:96px;height:96px'><img src='" + esc(photo) + "' alt=''></div><div class='rl-name'>" + esc(p.nick) + "</div><div class='rl-sub'>" + esc(p.job || "") + " · 아직 프로필을 등록하지 않았어요</div>" + (h != null ? hearts(h) : "") + "</div></div>";
      var acts = "";
      if (p.self) acts = "<button type='button' class='b gold' data-edit>✎ 내 프로필 수정</button>";
      else {
        var rel = (p.insult ? "<span class='rl-tag' style='background:#4a0d18;border-color:#ff6b7f;color:#ffb3bd'>🩸 모욕을 준</span>" : "") + (p.rel === "lover" ? "<span class='rl-tag'>" + dh(1) + " 연인</span>" : p.rel ? "<span class='rl-tag k'>" + (relTier(h) || "아는 사이") + "</span>" : relTier(h) ? "<span class='rl-tag k'>" + relTier(h) + "</span>" : "");
        var gotF = (p.got || []).filter(function (x) { return x.kind === "friend"; })[0], gotL = (p.got || []).filter(function (x) { return x.kind === "lover"; })[0];
        acts = rel;
        if (!p.rel) acts += gotF ? "<button type='button' class='b go' data-ans='" + gotF.id + "'>🤝 친구 신청 수락</button>" : (p.sent || []).indexOf("friend") >= 0 ? "<button type='button' class='b' disabled>친구 신청 보냄</button>" : "<button type='button' class='b go' data-req='friend'>🤝 친구 신청하기</button>";
        if (p.rel === "friend") acts += gotL ? "<button type='button' class='b go' data-ans='" + gotL.id + "'>" + dh(1) + " 연인 신청 수락</button>" : (p.sent || []).indexOf("lover") >= 0 ? "<button type='button' class='b' disabled>연인 신청 보냄</button>" : "<button type='button' class='b" + (h >= 80 ? " go" : "") + "' data-req='lover'" + (h >= 80 ? "" : " disabled title='하트가 더 차오르면 마음을 전할 수 있어요'") + ">" + dh(1) + " 연인 신청</button>";
        acts += "<button type='button' class='b' data-mail>✉ 편지</button><button type='button' class='b' data-dm>💬 1:1</button>";
        if (p.rel === "lover" && window.LibidoPlus) acts += "<button type='button' class='b' data-break>💔 연인 관계 끊기</button>";   /* (2026-12-30) 끊기 전 확인 창 (game/plus.js) */
      }
      if (pr && pr.tpl === "enlist") { var sec = w.ov.querySelector(".rl-win"); sec.style.width = "min(" + Math.max(900, (WC.prof || WDEF.prof).w) + "px, calc(100vw - 24px))"; }
      if (pr && /^book_/.test(pr.tpl)) { var sec2 = w.ov.querySelector(".rl-win"); sec2.style.width = "min(1280px, calc(100vw - 24px), calc((100vh - 130px) * 16 / 9))"; sec2.style.top = "max(14px, calc((100vh - min(720px, (100vw - 24px) * 9 / 16, 100vh - 130px) - 90px) / 2))"; }   /* 책 템플릿: 원본 그림 크기(1280×720)로 */
      if (pr) w.ov.querySelector(".rl-win").classList.add("bare");
      w.el.innerHTML = body + "<div class='rl-acts'>" + acts + "</div>" + (p.heart ? "<div class='rl-hint' style='text-align:center;margin-top:6px'>함께한 기록 · 1:1 대화 " + p.heart.dms + "번 · 댓글 " + p.heart.comments + "개 · 선물 " + p.heart.gifts + "번</div>" : "");
      /* (2026-12-31) 운영자 요청: 입대증·책 템플릿처럼 크다란 프로필은 화면 정가운데로 (일반 프로필 창 자리는 위에서 26% 라 아래로 밀렸다). 그림이 늦게 뜨면 다시 맞춘다 */
      if (pr && (pr.tpl === "enlist" || /^book_/.test(pr.tpl))) (function () {
        var sec3 = w.ov.querySelector(".rl-win");
        function mid() { if (!sec3.isConnected) return; var h = sec3.offsetHeight; sec3.style.top = Math.max(10, Math.round((innerHeight - h) / 2)) + "px"; }
        mid(); requestAnimationFrame(mid); [].forEach.call(sec3.querySelectorAll("img"), function (im) { if (!im.complete) im.addEventListener("load", mid); });
        window.addEventListener("resize", mid);
      })();
      w.el.onclick = function (e) {
        var t = e.target.closest("button"); if (!t) return;
        if (t.hasAttribute("data-edit")) { w.close(); openEditor(); return; }
        if (t.dataset.req) { t.disabled = true; b.naru.mutate("rel:request", { token: b.token, to: p.member, kind: t.dataset.req }).then(function (r) { t.textContent = r.kind === "lover" ? "연인 신청 보냄" : "친구 신청 보냄"; sysMsg("✦ 시스템", (r.kind === "lover" ? "♥ " : "🤝 ") + esc(r.to) + "님에게 " + (r.kind === "lover" ? "연인" : "친구") + " 신청을 보냈어요.", "상대가 수락하면 관계도에 기록돼요."); }).catch(function (x) { t.disabled = false; toast(x && x.message || "신청하지 못했어요."); }); return; }
        if (t.dataset.ans) { answer(Number(t.dataset.ans), true, function () { w.close(); openProfile(member); }); return; }
        if (t.hasAttribute("data-mail")) { w.close(); var mb = document.querySelector('.mbtn[data-m="우편함"]'); if (mb && !mb.classList.contains("on")) mb.click(); setTimeout(function () { var to = document.getElementById("mail-to"); if (to) { to.value = p.nick; to.dispatchEvent(new Event("input", { bubbles: true })); } }, 400); return; }
        if (t.hasAttribute("data-dm")) { w.close(); dm(p.nick); return; }
        if (t.hasAttribute("data-break")) { window.LibidoPlus.breakup(p.member, p.nick, function () { w.close(); var rp = document.querySelector("#panel.rel-panel"); if (rp && !rp.hidden) render(rp); }); return; }
      };
    }).catch(function (e) { w.el.innerHTML = "<p class='rl-msg'>⚠ " + esc(e && e.message || "불러오지 못했어요.") + "</p>"; });
  }
  function openNpc(i) {
    var n = (NPCS || [])[i]; if (!n) return;
    if (isAdmin()) { npcConsole(i); return; }
    var w = win("프로필 · " + (n.name || "NPC"), n.tpl ? tplHTML(n.tpl, Object.assign({ name: n.name }, n.data || {}), n.img, { nick: n.name, job: "NPC" }) :
      "<div class='rl-win small' style='margin:0 auto;box-shadow:none;border:0;background:none'><div class='bd'><div class='rl-pic' style='width:110px;height:110px'><img src='" + esc(n.img || "") + "' alt=''></div><div class='rl-name npc'>" + esc(n.name) + "</div><div class='rl-sub'>" + esc(n.desc) + "</div></div></div>");
    return w;
  }
  function dm(nick) {
    var row = [].slice.call(document.querySelectorAll("#mlist .mi")).filter(function (r) { var s = r.querySelector("span"); return s && s.textContent === nick; })[0];
    if (!row) { toast(nick + "님이 지금 접속 중이 아니에요. 편지를 보내 보세요."); return; }
    var mini = document.getElementById("cw-mini"); if (mini && !mini.hidden) mini.click();
    row.click(); setTimeout(function () { var bt = [].slice.call(document.querySelectorAll("#ctx button")).filter(function (x) { return x.textContent.indexOf("1:1") >= 0; })[0]; if (bt) bt.click(); var cx = document.getElementById("ctx"); if (cx) cx.style.display = "none"; }, 30);
  }

  /* ---------- 내 프로필 등록 ---------- */
  function openEditor() {
    var b = B(); if (!b.naru) return;
    var cur = CH && CH.me && CH.me.profile, st = { tpl: cur ? cur.tpl : "file", data: Object.assign({ name: (b.player && b.player.nick) || "" }, cur ? cur.data : {}), photo: cur ? cur.photo : "" };
    var w = win("프로필 등록", "<div class='rl-lay'><div><div class='rl-hint'>템플릿 고르기</div><div class='rl-tl'>" +
      TPLS.map(function (t) { return "<button type='button' data-t='" + t[0] + "'><i style='" + t[2] + "'></i>" + t[1] + "</button>"; }).join("") + "</div>" +
      "<div class='rl-form'><label class='w'><span data-phl>사진</span><span style='display:flex;gap:6px;flex-wrap:wrap'><button type='button' class='b' data-pick>그림 고르기 (PNG·JPG·WEBP)</button><button type='button' class='b' data-drop>그림 빼기</button></span><input type='file' accept='image/png,image/jpeg,image/webp' hidden data-file></label>" +
      "<p class='rl-hint w' data-phh></p>" +
      /* (2026-12-23) 관계도 작은 칸 위치 맞추기 — 전신 그림도 얼굴이 보이게 */
      "<div class='w' style='display:grid;gap:4px'><span>관계도 작은 칸</span><div style='display:flex;gap:12px;align-items:center'><div class='rl-pic' data-cbox title='끌어서 위치 맞추기' style='width:102px;height:102px;flex:none;cursor:grab;touch-action:none;border-color:#d9b86a'></div>" +
      "<div style='display:grid;gap:6px;flex:1'><label style='display:flex;gap:6px;align-items:center'>확대<input type='range' min='100' max='400' step='5' data-cz style='flex:1'></label><span class='rl-hint' style='margin:0'>칸 안의 그림을 끌거나 확대해서 얼굴에 맞춰요. [처음대로]는 가운데 꽉 채우기. 관계도에서 다른 사람에게도 이렇게 보여요.</span><button type='button' class='b' data-creset style='justify-self:start'>처음대로</button></div></div></div>" +
      /* (2027-01-02) 템플릿 사진 창 크기·위치 */
      "<div class='w' data-pcw style='display:grid;gap:4px'><span>프로필 사진 칸 (크기·위치)</span><div style='display:grid;gap:6px'><label style='display:flex;gap:6px;align-items:center'>크기<input type='range' min='30' max='400' step='5' data-pz style='flex:1'><b data-pzv style='min-width:42px;text-align:right'>100%</b></label>" +
      "<span class='rl-hint' style='margin:0'>오른쪽 미리보기의 사진을 끌어서 위치를 옮기고, 막대로 크기를 바꿔요. 다른 사람에게도 이렇게 보여요.</span><button type='button' class='b' data-preset style='justify-self:start'>처음대로 (꽉 채우기)</button></div></div>" +
      "<label data-f>이름<input data-k='name' maxlength='24'></label><label data-f>나이<input data-k='age' maxlength='20'></label>" +
      "<label class='w' data-fe>소속 · 계급 (비우면 직업)<input data-k='rank' maxlength='40'></label><label data-fe>생일<input data-k='birth' maxlength='30'></label><label data-fe>출신<input data-k='origin' maxlength='40'></label><label data-fe>키<input data-k='height' maxlength='20'></label><label data-fe>체중<input data-k='weight' maxlength='20'></label>" +
      "<label class='w' data-f>성격<input data-k='personality' maxlength='80'></label><label class='w' data-f>소개<textarea data-k='bio' maxlength='400'></textarea></label><label class='w' data-f>기타<input data-k='other' maxlength='120'></label></div>" +
      "<p class='rl-msg' data-msg></p><div class='rl-acts' style='justify-content:flex-start'><button type='button' class='b go' data-save>등록하기</button><button type='button' class='b' data-x>닫기</button></div></div>" +
      "<div><div class='rl-hint' style='margin-bottom:6px;text-align:center'>미리보기 — 다른 사람에게 이렇게 보여요</div><div data-pv></div></div></div>", false, "edit");
    var el = w.el, $ = function (s) { return el.querySelector(s); };
    el.querySelectorAll("[data-k]").forEach(function (i) { i.value = st.data[i.dataset.k] || ""; i.addEventListener("input", function () { st.data[i.dataset.k] = i.value; pv(); }); });
    /* 작은 칸 위치 (st.data.crop) */
    function crop() { var c = st.data.crop && typeof st.data.crop === "object" ? st.data.crop : { z: 100, x: 0, y: 0 }; c.z = Math.max(100, Math.min(400, Number(c.z) || 100)); var lim = c.z / 2; c.x = Math.max(-lim, Math.min(lim, Number(c.x) || 0)); c.y = Math.max(-lim, Math.min(lim, Number(c.y) || 0)); st.data.crop = c; return c; }
    function cropDraw() {
      var src = (st.tpl !== "image" && st.photo) || avUrl(b.player && b.player.avatar), c = st.data.crop && typeof st.data.crop === "object" ? st.data.crop : null, bx = $("[data-cbox]");
      bx.innerHTML = src ? "<img src='" + esc(src) + "' alt='' draggable='false'" + picStyle(c) + ">" : ""; $("[data-cz]").value = c ? c.z : 100;
    }
    (function () {
      var bx = $("[data-cbox]"), d = null;
      bx.addEventListener("pointerdown", function (e) { var c = crop(); d = { x: c.x, y: c.y, px: e.clientX, py: e.clientY }; bx.setPointerCapture(e.pointerId); bx.style.cursor = "grabbing"; e.preventDefault(); });
      bx.addEventListener("pointermove", function (e) {
        if (!d) return; var c = crop(), sz = bx.clientWidth || 102;
        c.x = d.x + (e.clientX - d.px) / sz * 100; c.y = d.y + (e.clientY - d.py) / sz * 100; crop();
        var im = bx.querySelector("img"); if (im) { im.style.objectFit = "contain"; im.style.transform = cropT(c); }
      });
      var up = function () { if (!d) return; d = null; bx.style.cursor = "grab"; var c = crop(); c.x = Math.round(c.x); c.y = Math.round(c.y); };
      bx.addEventListener("pointerup", up); bx.addEventListener("pointercancel", up);
      $("[data-cz]").addEventListener("input", function () { var c = crop(); c.z = Number(this.value); crop(); var im = bx.querySelector("img"); if (im) { im.style.objectFit = "contain"; im.style.transform = cropT(c); } });
    })();
    /* 사진 창 크기·위치 (st.data.pcrop) — 미리보기 사진을 끌기 · 크기 막대 */
    function pc() { var c = st.data.pcrop && typeof st.data.pcrop === "object" ? st.data.pcrop : { z: 100, x: 0, y: 0 }; c.z = Math.max(30, Math.min(400, Number(c.z) || 100)); c.x = Math.max(-150, Math.min(150, Number(c.x) || 0)); c.y = Math.max(-150, Math.min(150, Number(c.y) || 0)); st.data.pcrop = c; return c; }
    function pcShow() { var c = st.data.pcrop, z = c ? c.z : 100; $("[data-pz]").value = z; $("[data-pzv]").textContent = z + "%"; }
    function pcApply() { var t = pcropT(st.data.pcrop); $("[data-pv]").querySelectorAll("img[data-pimg]").forEach(function (im) { im.style.transform = t; im.style.transformOrigin = "50% 50%"; }); }
    (function () {
      var box = $("[data-pv]"), d = null;
      box.addEventListener("pointerdown", function (e) {
        var im = e.target && e.target.closest && e.target.closest("img[data-pimg]"); if (!im || st.tpl === "image") return;
        var c = pc(), fr = im.parentNode.getBoundingClientRect(); d = { x: c.x, y: c.y, px: e.clientX, py: e.clientY, w: fr.width || 100, h: fr.height || 100 };
        try { box.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault();
      });
      box.addEventListener("pointermove", function (e) { if (!d) return; var c = pc(); c.x = d.x + (e.clientX - d.px) / d.w * 100; c.y = d.y + (e.clientY - d.py) / d.h * 100; pc(); pcApply(); });
      var up = function () { if (!d) return; d = null; var c = pc(); c.x = Math.round(c.x); c.y = Math.round(c.y); };
      box.addEventListener("pointerup", up); box.addEventListener("pointercancel", up);
      $("[data-pz]").addEventListener("input", function () { var c = pc(); c.z = Number(this.value); pc(); pcShow(); pcApply(); });
      $("[data-preset]").addEventListener("click", function () { delete st.data.pcrop; pv(); });
    })();
    function pv() {
      cropDraw();
      el.querySelectorAll("[data-t]").forEach(function (x) { x.classList.toggle("on", x.dataset.t === st.tpl); });
      var img = st.tpl === "image";
      el.querySelectorAll("[data-f]").forEach(function (x) { x.hidden = img; }); el.querySelectorAll("[data-fe]").forEach(function (x) { x.hidden = !/^(enlist|book_)/.test(st.tpl); });
      $("[data-phl]").textContent = img ? "프로필 그림 (직접 만든 그림 한 장)" : "사진";
      $("[data-phh]").textContent = img ? "직접 만든 프로필 그림을 그대로 보여 줘요. 큰 그림은 가로·세로 900칸 안으로 줄여서 저장해요." : "사진을 안 고르면 도트 외형이 들어가요. 큰 그림은 작게 줄여서 저장해요.";
      $("[data-pv]").innerHTML = tplHTML(st.tpl, st.data, st.photo || (img ? "" : avUrl(b.player && b.player.avatar)), { nick: b.player && b.player.nick, job: b.player && b.player.job, member: b.player && b.player.member });
      pcShow(); $("[data-pcw]").hidden = img; $("[data-pv]").querySelectorAll("img[data-pimg]").forEach(function (im) { im.style.cursor = "grab"; im.style.touchAction = "none"; im.draggable = false; });
    }
    el.addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (!t) return;
      if (t.dataset.t) { var was = st.tpl; st.tpl = t.dataset.t; if ((was === "image") !== (st.tpl === "image")) st.photo = ""; pv(); return; }
      if (t.hasAttribute("data-pick")) { $("[data-file]").click(); return; }
      if (t.hasAttribute("data-creset")) { delete st.data.crop; cropDraw(); return; }
      if (t.hasAttribute("data-drop")) { st.photo = ""; pv(); return; }
      if (t.hasAttribute("data-save")) {
        if (st.tpl === "image" && !st.photo) { $("[data-msg]").textContent = "프로필 그림을 먼저 골라 주세요."; return; }
        t.disabled = true; $("[data-msg]").textContent = "저장하는 중…";
        /* (2027-01-02) 예전에 저장한 큰 사진(64KB 넘음)이면 저장할 때 다시 줄인다 — 안 그러면 글만 고쳐도 요청이 거절됐다 */
        (st.photo && st.photo.length > PHOTO_MAX ? fetch(st.photo).then(function (r) { return r.blob(); }).then(function (bl) { return readImg(bl, st.tpl === "image" ? 900 : 360, PHOTO_MAX); }).then(function (u) { st.photo = u; }) : Promise.resolve())
        .then(function () { return b.naru.mutate("rel:saveProfile", { token: b.token, tpl: st.tpl, data: st.data, photo: st.photo }); }).then(function () {
          w.close(); toast("프로필을 등록했어요. 다른 사람에게 이 모습으로 보여요."); if (document.querySelector("#panel.rel-panel")) render();
        }).catch(function (x) { t.disabled = false; $("[data-msg]").textContent = "⚠ " + (x && x.message || "저장하지 못했어요."); });
      }
    });
    $("[data-file]").addEventListener("change", function (e) {
      var f = e.target.files[0]; e.target.value = ""; if (!f) return; $("[data-msg]").textContent = "그림을 줄이는 중…";
      var img = st.tpl === "image";
      $("[data-msg]").textContent = "사진 올리는 중…";
      upPhoto(f, img).then(function (u) { st.photo = u; $("[data-msg]").textContent = ""; pv(); }).catch(function (x) { $("[data-msg]").textContent = "⚠ " + x.message; });
    });
    pv();
  }

  /* ---------- 신청 받기 (시스템 창) ---------- */
  function sysMsg(title, html, sub) { var w = win(title, "<div style='font-size:15px;color:#f3d8a0'>" + html + "</div>" + (sub ? "<div class='rl-hint'>" + esc(sub) + "</div>" : "") + "<div class='rl-acts'><button type='button' class='b' data-x>확인</button></div>", true); return w; }
  function answer(id, ok, then) {
    var b = B(); b.naru.mutate("rel:answer", { token: b.token, id: id, ok: ok }).then(function (r) {
      if (r.why) toast(r.why);   /* (2027-01-01) 수락할 수 없어 닫힌 연인 신청 */
      if (r.done) sysMsg("✦ 시스템", r.status === "lover" ? "♥ " + esc(r.nick) + "님과 연인이 되었어요" : "🤝 " + esc(r.nick) + "님과 아는 사이가 되었어요", "관계도에 기록됐어요.");
      if (document.querySelector("#panel.rel-panel")) render(); if (then) then();
    }).catch(function (x) { toast(x && x.message || "처리하지 못했어요."); });
  }
  var SHOWN = {}, LATER = {};
  function onPending(r) {
    var rows = (r && r.rows) || [];
    var mb = document.querySelector('#menu .mbtn[data-m="관계도"]');
    if (mb) { var s = mb.querySelector(".rl-new"); if (rows.length && !s) { s = document.createElement("span"); s.className = "rl-new"; s.textContent = "NEW"; mb.appendChild(s); } else if (!rows.length && s) s.remove(); }
    rows.forEach(function (q) {
      if (SHOWN[q.id] || LATER[q.id]) return; SHOWN[q.id] = 1;
      var lover = q.kind === "lover", pic = avUrl(q.avatar);
      var w = win("✦ 시스템", "<div style='font-size:15px;color:" + (lover ? "#ff9aa8" : "#f3d8a0") + "'>" + (lover ? "♥ 연인 신청이 도착했습니다" : "친구 신청이 도착했습니다") + "</div>" +
        "<div class='rl-pic' style='width:64px;height:64px'>" + (pic ? "<img src='" + esc(pic) + "' alt=''>" : "") + "</div><div><b style='color:#f3d8a0'>" + esc(q.nick) + "</b> 님이 " + (lover ? "연인이" : "친구가") + " 되고 싶어 해요.</div>" +
        "<div class='rl-hint'>" + (lover ? "수락하면 관계도에 「연인」으로 기록돼요." : "수락하면 서로의 관계도에 「아는 사이」로 기록돼요.") + "</div>" +
        "<div class='rl-acts'><button type='button' class='b go' data-ok>수락</button><button type='button' class='b' data-no>거절</button><button type='button' class='b' data-later>나중에</button><button type='button' class='b' data-see>프로필 보기</button></div>", true);
      w.el.addEventListener("click", function (e) {
        var t = e.target.closest("button"); if (!t) return;
        if (t.hasAttribute("data-ok")) { w.close(); answer(q.id, true); }
        else if (t.hasAttribute("data-no")) { w.close(); answer(q.id, false); }
        else if (t.hasAttribute("data-later")) { LATER[q.id] = 1; w.close(); toast("나중에 관계도 [NEW] 또는 그 사람 프로필에서 답할 수 있어요."); }
        else if (t.hasAttribute("data-see")) { openProfile(q.a); }
      });
    });
  }
  function listen() {
    var b = B(); if (!b.naru || !b.token) return setTimeout(listen, 1500);
    var live = null;
    function poll() { if (document.hidden) return; b.naru.query("rel:pending", { token: b.token }).then(onPending).catch(function () {}); }
    if (typeof b.naru.subscribe === "function") { try { live = b.naru.subscribe("rel:pending", { token: b.token }, onPending, { onError: function () { live = null; } }); } catch (e) {} }
    setInterval(function () { if (!live) poll(); }, 25000); if (!live) poll();
  }
  /* 관계도 [NEW] 누르면 나중에로 미룬 신청도 다시 */
  document.addEventListener("click", function (e) {
    var mb = e.target.closest && e.target.closest('#menu .mbtn[data-m="관계도"]'); if (!mb) return;
    LATER = {}; SHOWN = {};
    setTimeout(function () { var p = document.getElementById("panel"); if (mb.classList.contains("on") && p && !p.hidden) { render(); var b = B(); if (b.naru) b.naru.query("rel:pending", { token: b.token }).then(onPending).catch(function () {}); } else if (p) p.classList.remove("rel-panel"); }, 0);
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest) return;
    var p = e.target.closest("#panel.rel-panel"); if (!p) { var o = e.target.closest(".mbtn"); if (o && o.dataset.m !== "관계도") { var pn = document.getElementById("panel"); if (pn) pn.classList.remove("rel-panel"); } return; }
    var c = e.target.closest("[data-m]"); if (c && c.classList.contains("rl-card")) { openProfile(c.dataset.m); return; }
    var n = e.target.closest("[data-n]"); if (n) { openNpc(+n.dataset.n); return; }
    if (e.target.closest("[data-edit]")) { openEditor(); return; }
    if (e.target.closest("[data-view]")) { openProfile(CH && CH.me && CH.me.member); return; }
    if (e.target.closest("[data-npcs]")) { npcConsole(); return; }
    if (e.target.closest("[data-npcadd]")) { npcConsole(-1); return; }
    if (e.target.closest("[data-pos]")) { posConsole(); return; }
  });

  /* ---------- 접속 멤버 메뉴에 [프로필 보기] [친구 신청] ---------- */
  function findMember(nick) {
    var b = B(); if (!b.naru) return Promise.resolve(null);
    var m = (b.members || []).filter(function (x) { return x.nick === nick; })[0]; if (m) return Promise.resolve(m.member);
    return b.naru.query("game:mailSearch", { token: b.token, q: nick }).then(function (rows) { var r = (rows || []).filter(function (x) { return x.nick === nick; })[0]; return r ? r.member : null; });
  }
  function hookCtx() {
    var cx = document.getElementById("ctx"); if (!cx) return setTimeout(hookCtx, 600);
    new MutationObserver(function () {
      if (cx.querySelector("[data-rl-prof]")) return;
      var btns = [].slice.call(cx.querySelectorAll("button")); if (!btns.some(function (x) { return x.textContent.indexOf("편지 보내기") >= 0; })) return;
      var head = cx.firstChild, nick = head ? head.textContent.split(" · ")[0] : ""; if (!nick) return;
      var b1 = document.createElement("button"); b1.type = "button"; b1.textContent = "📜 프로필 보기"; b1.setAttribute("data-rl-prof", "");
      var b2 = document.createElement("button"); b2.type = "button"; b2.textContent = "🤝 친구 신청"; b2.setAttribute("data-rl-friend", "");
      b1.onclick = function () { cx.style.display = "none"; findMember(nick).then(function (id) { if (id) openProfile(id); else toast(nick + "님을 찾지 못했어요."); }); };
      b2.onclick = function () { cx.style.display = "none"; findMember(nick).then(function (id) { if (!id) { toast(nick + "님을 찾지 못했어요."); return; } var b = B(); b.naru.mutate("rel:request", { token: b.token, to: id, kind: "friend" }).then(function (r) { sysMsg("✦ 시스템", "🤝 " + esc(r.to) + "님에게 친구 신청을 보냈어요.", "상대가 수락하면 관계도에 「아는 사이」로 기록돼요."); }).catch(function (x) { toast(x && x.message || "신청하지 못했어요."); }); }); };
      var last = btns[btns.length - 1]; last.parentNode.insertBefore(b1, last.nextSibling); b1.parentNode.insertBefore(b2, b1.nextSibling);
    }).observe(cx, { childList: true });
  }

  /* ---------- NPC 편집 콘솔 (운영진) ---------- */
  function npcConsole(start) {
    var list = JSON.parse(JSON.stringify(NPCS || [])), cur = null;
    var w = win("NPC 편집 (운영진)", "<div class='rl-lay'><div><div class='rl-hint'>관계도 아래 「성역의 사람들」에 보여요. 누르면 고른 템플릿으로 프로필이 열려요.</div><div class='rl-npcs' data-list style='margin-top:8px'></div><div class='rl-acts' style='justify-content:flex-start'><button type='button' class='b' data-add>＋ NPC 추가</button></div>" +
      "<p class='rl-msg' data-msg></p><div class='rl-acts' style='justify-content:flex-start'><button type='button' class='b go' data-save>모두에게 저장</button><button type='button' class='b' data-x>닫기</button></div></div>" +
      "<div data-ed><p class='rl-hint'>왼쪽에서 NPC를 고르거나 추가해 주세요.</p></div></div>", false, "edit");
    var el = w.el, $ = function (s) { return el.querySelector(s); };
    function lst() {
      $("[data-list]").innerHTML = list.length ? list.map(function (n, i) { return "<div class='rl-npc'>" + (n.img ? "<img src='" + esc(n.img) + "' alt=''>" : "<span style='width:64px;height:64px;background:#0d0911;border:1px solid #493044'></span>") + "<div><b>" + esc(n.name || "(이름 없음)") + "</b><div class='rl-hint'>" + esc(n.desc || "") + "</div></div><div style='display:grid;gap:3px'><button type='button' class='b' data-e='" + i + "'>고치기</button><button type='button' class='b' data-up='" + i + "'>▲</button><button type='button' class='b' data-del='" + i + "'>지우기</button></div></div>"; }).join("") : "<p class='rl-hint'>아직 NPC가 없어요.</p>";
    }
    function edit(i) {
      cur = i; var n = list[i]; n.data = n.data || {};
      $("[data-ed]").innerHTML = "<div class='rl-form' style='margin-top:0'><label class='w'>사진 <span style='display:flex;gap:6px'><button type='button' class='b' data-pick>그림 고르기</button></span><input type='file' accept='image/png,image/jpeg,image/webp,image/gif' hidden data-file></label>" +
        "<label>이름<input data-nk='name' maxlength='24'></label><label>한 줄 설명 (관계도 카드)<input data-nk='desc' maxlength='40'></label>" +
        "<label class='w'>관계도에 보이는 때<select data-after><option value=''>처음부터 보임</option>" + (STORY ? Object.keys(STORY.nodes).map(function (k) { return "<option value='" + esc(k) + "'>「" + esc(STORY.nodes[k].title) + "」 이야기를 읽은 뒤</option>"; }).join("") : "") + "</select></label>" +
        "<label class='w'>프로필 템플릿<select data-nk='tpl'><option value=''>없음 (사진·설명만)</option>" + TPLS.map(function (t) { return "<option value='" + t[0] + "'>" + t[1] + "</option>"; }).join("") + "</select></label>" +
        "<label>나이<input data-dk='age' maxlength='20'></label><label>성격<input data-dk='personality' maxlength='80'></label><label class='w'>소개<textarea data-dk='bio' maxlength='400'></textarea></label><label class='w'>기타<input data-dk='other' maxlength='120'></label>" +
        "<label class='w'>소속 · 계급 (입대증)<input data-dk='rank' maxlength='40'></label><label>생일<input data-dk='birth' maxlength='30'></label><label>출신<input data-dk='origin' maxlength='40'></label><label>키<input data-dk='height' maxlength='20'></label><label>체중<input data-dk='weight' maxlength='20'></label></div><div data-npv style='margin-top:10px'></div>";
      el.querySelectorAll("[data-nk]").forEach(function (x) { x.value = n[x.dataset.nk] || ""; x.addEventListener("input", function () { n[x.dataset.nk] = x.value; lst(); pv(); }); });
      el.querySelectorAll("[data-dk]").forEach(function (x) { x.value = n.data[x.dataset.dk] || ""; x.addEventListener("input", function () { n.data[x.dataset.dk] = x.value; pv(); }); });
      var af = $("[data-after]"); af.value = afterOf(n); af.addEventListener("change", function () { n.after = af.value; });
      $("[data-pick]").onclick = function () { $("[data-file]").click(); };
      $("[data-file]").onchange = function (e) {
        var f = e.target.files[0]; e.target.value = ""; if (!f) return; $("[data-msg]").textContent = "그림 올리는 중…";
        naru().then(function (nn) { return nn.auth.session(); }).then(function (S) {
          if (S && S.media && S.media.upload) return S.media.upload(f).then(function (r) { return r.url; });
          return readImg(f, 360, PHOTO_MAX);
        }).then(function (u) { n.img = u; $("[data-msg]").textContent = ""; lst(); pv(); }).catch(function (x) { $("[data-msg]").textContent = "⚠ " + (x && x.message || "올리지 못했어요."); });
      };
      pv();
    }
    function pv() { var n = list[cur]; if (!n) return; var p = $("[data-npv]"); if (p) p.innerHTML = n.tpl ? tplHTML(n.tpl, Object.assign({ name: n.name }, n.data || {}), n.img, { nick: n.name, job: "NPC" }) : ""; }
    el.addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (!t) return;
      if (t.hasAttribute("data-add")) { list.push({ name: "새 NPC", desc: "", img: "", tpl: "", data: {} }); lst(); edit(list.length - 1); return; }
      if (t.hasAttribute("data-close")) { w.close(); return; }
      if (t.dataset.e) { edit(+t.dataset.e); return; }
      if (t.dataset.up) { var i = +t.dataset.up; if (i > 0) { var x = list[i]; list[i] = list[i - 1]; list[i - 1] = x; lst(); } return; }
      if (t.dataset.del) { var j = +t.dataset.del; if (!confirm("‘" + (list[j].name || "NPC") + "’ 을(를) 지울까요? (저장해야 반영돼요)")) return; list.splice(j, 1); cur = null; $("[data-ed]").innerHTML = "<p class='rl-hint'>왼쪽에서 NPC를 고르거나 추가해 주세요.</p>"; lst(); return; }
      if (t.hasAttribute("data-save")) {
        $("[data-msg]").textContent = "저장하는 중…";
        naru().then(function (nn) { return nn.auth.session().then(function (S) {
          if (!S) { $("[data-msg]").textContent = "관리자 로그인 화면으로 이동해요… (로그인 뒤 다시 저장해 주세요)"; return nn.auth.signIn({ collections: ["site", "maplayout"] }); }
          return S.collection("maplayout").set("npcs", { list: list, at: Date.now() }).then(function () { NPCS = list; $("[data-msg]").textContent = "모두에게 저장했어요 ✔"; if (document.querySelector("#panel.rel-panel")) render(); });
        }); }).catch(function (x) { $("[data-msg]").textContent = "⚠ " + (x && x.message || "저장하지 못했어요."); });
      }
    });
    lst();
    if (start === -1) { list.push({ name: "새 NPC", desc: "", img: "", tpl: "", data: {} }); lst(); edit(list.length - 1); }
    else if (start != null && list[start]) edit(start);
  }
  /* ---------- 창 위치 콘솔 (운영진) ---------- */
  var PC = null;
  function posConsole() {
    if (PC) return; var kind = "sys", N = { sys: "시스템 알림 창 (친구·연인 신청)", prof: "프로필 보기 창", edit: "프로필 등록·NPC 편집 창" };
    var el = document.createElement("div"); el.id = "rl-pc";
    el.style.cssText = "position:fixed;z-index:2147483200;right:16px;top:70px;width:300px;background:#140d16f2;color:#efe3d6;border:1px solid #d6b36a;box-shadow:0 12px 34px #000c;font:12px/1.5 system-ui,sans-serif;border-radius:4px";
    el.innerHTML = "<div data-hd style='display:flex;gap:6px;align-items:center;padding:7px 9px;background:#2a1018;cursor:move;user-select:none'><b style='flex:1;color:#ffe2a0'>🗔 관계도 창 위치</b><button type='button' class='b' data-px>✕</button></div>" +
      "<div style='padding:8px 10px;display:grid;gap:7px'><div style='display:flex;flex-wrap:wrap;gap:4px' data-tabs></div>" +
      "<label>가로 위치 <b data-vx></b><input type='range' min='5' max='95' data-x style='width:100%'></label><label>위에서부터 <b data-vy></b><input type='range' min='0' max='70' data-y style='width:100%'></label><label>너비 <b data-vw></b><input type='range' min='260' max='1100' step='10' data-w style='width:100%'></label>" +
      "<div style='display:flex;flex-wrap:wrap;gap:4px'><button type='button' class='b' data-try>미리 띄워 보기</button><button type='button' class='b' data-def>기본으로</button><button type='button' class='b go' data-sv>모두에게 저장</button></div>" +
      "<div data-m style='color:#c8b8a8;min-height:1.4em'></div><small style='color:#a8979f'>열려 있는 창의 제목 줄을 끌어도 위치가 바뀌어요.</small></div>";
    el.querySelectorAll("button").forEach(function (b) { b.style.cssText = "font:inherit;color:#efe3d6;background:#241823;border:1px solid #4a3442;border-radius:3px;padding:3px 8px;cursor:pointer"; });
    document.body.appendChild(el); PC = el;
    var $ = function (s) { return el.querySelector(s); };
    function tabs() { $("[data-tabs]").innerHTML = Object.keys(N).map(function (k) { return "<button type='button' data-k='" + k + "' style='font:inherit;color:#efe3d6;background:" + (k === kind ? "#6a1a2a" : "#241823") + ";border:1px solid #4a3442;border-radius:3px;padding:3px 7px;cursor:pointer'>" + N[k] + "</button>"; }).join(""); }
    function sync() { var c = WC[kind]; $("[data-x]").value = c.x; $("[data-y]").value = c.y; $("[data-w]").value = c.w; $("[data-vx]").textContent = c.x + "%"; $("[data-vy]").textContent = c.y + "%"; $("[data-vw]").textContent = c.w + "px"; tabs(); }
    function apply() { document.querySelectorAll(".rl-win[data-kind='" + kind + "']").forEach(function (s) { place(s, kind); }); sync(); }
    ["x", "y", "w"].forEach(function (k) { $("[data-" + k + "]").addEventListener("input", function (e) { WC[kind][k] = +e.target.value; apply(); }); });
    el.addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (!t) return;
      if (t.dataset.k) { kind = t.dataset.k; sync(); return; }
      if (t.hasAttribute("data-px")) { el.remove(); PC = null; return; }
      if (t.hasAttribute("data-def")) { WC[kind] = Object.assign({}, WDEF[kind]); apply(); return; }
      if (t.hasAttribute("data-try")) {
        if (kind === "sys") win("✦ 시스템", "<div style='font-size:15px;color:#f3d8a0'>친구 신청이 도착했습니다</div><div class='rl-hint'>(위치 맞추기용 예시 창)</div><div class='rl-acts'><button type='button' class='b' data-x>닫기</button></div>", true, "sys");
        else if (kind === "edit") openEditor(); else { var b = B(); openProfile(b.player && b.player.member); }
        return;
      }
      if (t.hasAttribute("data-sv")) {
        $("[data-m]").textContent = "저장하는 중…";
        naru().then(function (n) { return n.auth.session().then(function (S) {
          if (!S) { $("[data-m]").textContent = "관리자 로그인 화면으로 이동해요…"; return n.auth.signIn({ collections: ["site", "maplayout"] }); }
          return S.collection("maplayout").set("relwin", WC).then(function () { $("[data-m]").textContent = "모두에게 저장했어요 ✔"; });
        }); }).catch(function (x) { $("[data-m]").textContent = "⚠ " + (x && x.message || "저장하지 못했어요."); });
      }
    });
    $("[data-hd]").addEventListener("pointerdown", function (e) {
      if (e.target.closest("button")) return; var r = el.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top;
      function mv(ev) { el.style.left = Math.max(0, ev.clientX - ox) + "px"; el.style.top = Math.max(0, ev.clientY - oy) + "px"; el.style.right = "auto"; }
      function up() { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); }
      addEventListener("pointermove", mv); addEventListener("pointerup", up);
    });
    el.syncTo = function (k) { kind = k; sync(); };
    sync();
  }
  /* 콘솔이 열려 있으면 창 제목 줄을 끌어서 옮길 수 있다 */
  document.addEventListener("pointerdown", function (e) {
    if (!PC || !e.target.closest) return; var h = e.target.closest(".rl-win>h4"); if (!h || e.target.closest("button")) return;
    var sec = h.parentNode, kind = sec.dataset.kind, sx = e.clientX, sy = e.clientY, c0 = Object.assign({}, WC[kind]);
    function mv(ev) { WC[kind].x = Math.max(5, Math.min(95, Math.round(c0.x + (ev.clientX - sx) / innerWidth * 100))); WC[kind].y = Math.max(0, Math.min(70, Math.round(c0.y + (ev.clientY - sy) / innerHeight * 100))); place(sec, kind); if (PC.syncTo) PC.syncTo(kind); }
    function up() { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); }
    addEventListener("pointermove", mv); addEventListener("pointerup", up); e.preventDefault();
  }, true);

  /* 관리자 띠에 [NPC 편집] */
  function addBtn() {
    var bn = document.getElementById("libido-owner-banner"); if (!bn || bn.querySelector("[data-rl-pos]")) return !!bn;
    var a = document.createElement("a"); a.href = "#"; a.textContent = "NPC 편집"; a.setAttribute("data-rl-npc", "1"); a.setAttribute("data-rw-keep", "1");
    var ref = bn.querySelector("a"); a.className = ref ? ref.className : ""; if (ref) a.style.cssText = ref.style.cssText;
    a.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); Promise.all([loadNpcs(), loadStory()]).then(function () { npcConsole(); }); }, true);
    var a2 = a.cloneNode(false); a2.textContent = "창 위치"; a2.removeAttribute("data-rl-npc"); a2.setAttribute("data-rl-pos", "1");
    a2.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); posConsole(); }, true);
    var last = bn.querySelectorAll("a"); last = last[last.length - 1]; if (last && last.parentNode) last.parentNode.insertBefore(a2, last.nextSibling); else bn.appendChild(a2);   /* (2026-12-15) 관계도에서 NPC 를 뺐다 — [NPC 편집] 은 띠에 안 붙인다 */
    return true;
  }

  /* 앱이 가운데 칸에 「(관계도 화면 – 추후 구현…)」을 쓰면 바로 관계도로 바꾼다 (메뉴 클릭 순서·다른 스크립트와 상관없이) */
  function watchPanel() {
    var p = document.getElementById("panel"); if (!p) return setTimeout(watchPanel, 400);
    function chk() { if (!p.hidden && /^\(관계도 화면/.test(p.textContent || "")) { try { render(); } catch (e) { p.textContent = "⚠ 관계도 오류: " + (e && e.message); } } }
    new MutationObserver(chk).observe(p, { childList: true, attributes: true, attributeFilter: ["hidden"] }); chk();
  }
  function boot() {
    if (!document.body) return setTimeout(boot, 200);
    hookCtx(); listen(); watchPanel();
    var tries = 0, bt = setInterval(function () { if (addBtn() || ++tries > 40) clearInterval(bt); }, 500);
  }
  boot();
  window.LibidoRel = { open: render, profile: openProfile, edit: openEditor, npcs: function () { Promise.all([loadNpcs(), loadStory()]).then(function () { npcConsole(); }); }, pos: posConsole, hearts: hearts };
})();
