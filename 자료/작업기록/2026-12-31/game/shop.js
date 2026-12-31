/* 주점가 상점 · 거래소 — 오른쪽 메뉴 [상점] 을 누르면 가운데 칸에, 주점가 상인의 [상점 보기] 는 창으로 뜬다 (LibidoShop.open)
   위 단추: [🍷 상점] (사기 · 팔기, 분류: 와인 · 술 · 음식 · 뒷선반(뱀파이어)) / [⚖ 거래소] (구매 · 판매 등록 · 내 거래·정산 · 시세)
   서버: market:state · market:buy · market:sell · market:ex · market:exList · market:exBuy · market:exCancel · market:exClaim
   운영진: [⚙ 편집 콘솔] → 상인 이름·인사말, 판매 목록(순서·보이기·분류·파는 값·사 주는 값·하루 재고·직업), 거래소 규칙 → [모두에게 저장] (market:saveCfg, 나루 관리자 로그인)
   상점이 열려 있는 동안 위쪽 날씨 칸(#weather)은 숨긴다
   아이템 효과·아이콘은 제작 책과 같은 것 (밸런스 도구 · items.webp) */
(function () {
  "use strict";
  var ICON = {"축복받은 빵":341,"쓴 약초술":342,"광석":0,"동괴":1,"철괴":2,"검은 철괴":3,"금괴":4,"약초":5,"고급 약초":6,"찻잎":7,"얼음":8,"손수건":9,"주머니":10,"향초":11,"책":12,"스크롤":13,"편지":14,"책갈피":15,"작은 붉은 물약":16,"큰 붉은 물약":17,"작은 푸른 물약":18,"큰 푸른 물약":19,"작은 노란 물약":20,"큰 노란 물약":21,"가루약":22,"붕대":23,"성수 비약":24,"달빛 물약":25,"망각의 물약":26,"독초 진액":27,"장미 향수":28,"잿빛 비약":29,"황혼의 비약":30,"심연의 잉크":31,"영혼 단지":32,"거미줄 약병":33,"꿀 물약":34,"핏빛 정수":35,"혈액 팩":36,"진한 혈액 팩":37,"하트 혈액 팩":38,"성수 혈액 팩":39,"황금 혈액 팩":40,"푸른 혈액 팩":41,"빨간 사과":42,"초록 사과":43,"파란 사과":44,"오렌지":45,"파란 오렌지":46,"핏빛 오렌지":46,"귤":47,"레몬":48,"라임":49,"핏빛 라임":49,"바나나":50,"블러드 바나나":50,"딸기":51,"체리":52,"복숭아":53,"당근":54,"감자":55,"가지":56,"피 머금은 가지":56,"양파":57,"마늘":58,"토마토":59,"피망":60,"브로콜리":61,"피의 샐러드":61,"옥수수":62,"버섯":63,"양송이 버섯":64,"핏빛 버섯":64,"갈색 버섯":65,"빨간 버섯":66,"초록 버섯":67,"야광 버섯":68,"계란":69,"우유":70,"치즈":71,"날고기":72,"빵":340,"검은 빵":73,"초콜릿":74,"피의 구이":75,"핏빛 알 후라이":76,"황금 사과":77,"녹슨 열쇠":78,"강철 열쇠":79,"청동 보석 열쇠":80,"비취 열쇠":81,"낡은 구리 열쇠":82,"은 홍옥 열쇠":83,"푸른 보석 열쇠":84,"하늘 열쇠":85,"녹슨 고리 열쇠":86,"은 고리 열쇠":87,"청옥 열쇠":88,"자수정 열쇠":89,"붉은 구리 열쇠":90,"핏빛 은 열쇠":91,"황금 청옥 열쇠":92,"진홍 열쇠":93,"초록 보석 반지":94,"금 왕관 반지":95,"철 반지":96,"푸른 십자 반지":97,"풀잎 팔찌":98,"홍옥 철 반지":99,"구리 홍옥 반지":100,"장미 철 반지":101,"붉은 팔찌":102,"이끼 구슬 팔찌":103,"분홍 팔찌":104,"비취 팔찌":105,"황금 팔찌":106,"하늘 팔찌":107,"진홍 팔찌":108,"자수정 팔찌":109,"드림캐쳐":110,"오르골":111,"선물상자":112,"핏빛 과일 케이크":113,"피의 수프":114,"블러드 스튜":115,"핏빛 미트볼":116,"블러드 오믈렛":117,"피의 잼":118,"레몬 파이":119,"옥수수 빵":120,"블러드 초콜릿 케이크":121,"핏빛 스테이크":122,"블러드 리소토":123,"복숭아 타르트":124,"마늘빵":125,"핏빛 팬케이크":126,"블러드 감자튀김":127,"피의 샌드위치":128,"애플파이":129,"피의 치즈케이크":130,"블러드 셔벗":131,"핏빛 젤리":132,"피의 허브 통구이":133,"블러드 버거":134,"블러드 피자":135,"핏빛 타코":136,"블러드 베리 케이크":137,"블러드 와플":138,"와인":139,"맥주":140,"위스키":141,"블러드 소시지":142,"핏빛 곰 젤리":143,"피의 포도주":144,"핏빛 잼 토스트":145,"화이트 와인":146,"로제 와인":147,"뱅쇼":148,"스파클링 와인":149,"수도원 와인":150,"아이스 와인":151,"빈티지 와인":152,"흑맥주":153,"동방 청주":154,"밀주":155,"롤빵":156,"프레첼":157,"올리브":158,"피클":159,"육포":160,"정어리 통조림":161,"감자칩":162,"팝콘":163,"나초":164,"서약의 반지":192};
  var U = "/game/ui/craft/", SDK = "https://sdk.naru.pub/sdk/1.1.0/naru.js";
  function B() { return window.__LIBIDO_BOOT || {}; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt(n) { return Number(n || 0).toLocaleString("ko-KR"); }
  var NP = null; function naru() { if (!NP) NP = import(SDK).then(function (m) { return m.createNaru({ site: "444" }); }); return NP; }
  var ADMIN = false; naru().then(function (n) { return n.auth.session(); }).then(function (S) { if (S) ADMIN = true; }).catch(function () {});
  function isAdmin() { return ADMIN || !!document.getElementById("libido-owner-banner"); }
  /* (2026-12-23) 새 요리 18개 · 직업 의복 8벌 아이콘 (items_r347.webp 200~225) */
  Object.assign(ICON, {"핏빛 버섯 꼬치":200,"피 머금은 가지 구이":201,"핏빛 라임 에이드":202,"핏빛 과일 샐러드":203,"피의 채소 그라탱":204,"블러드 바나나 파르페":205,"수도원 보리죽":206,"순례자의 빵 수프":207,"구운 사과":208,"정어리 빵":209,"성찬 포도빵":210,"수녀원 치즈 파이":211,"기도실 버섯 파이":212,"백합 크림 수프":213,"축일 로스트":214,"천사의 케이크":215,"대성당 만찬":216,"성배 푸딩":217,"사제의 영대":218,"순례자의 두건":219,"은사슬 제의":220,"수녀의 베일":221,"핏빛 망토":222,"밤의 연미복":223,"박쥐 깃 코트":224,"관 속 수의":225});
  /* (2026-12-23 5차) 성직자 요리 16개 아이콘 (226~241) */
  Object.assign(ICON, {"수도사의 당근 수프":226,"순례자의 버섯 구이":227,"우유 롤빵":228,"올리브 빵":229,"수녀원 토마토 수프":230,"화덕 감자 구이":231,"복숭아 콤포트":232,"성가대 오믈렛":233,"사제관 미트 파이":234,"기도의 과일 타르트":235,"순례자의 옥수수 수프":236,"수도원 치즈 퐁듀":237,"성탄 스튜":238,"성녀의 레몬 케이크":239,"빛의 버섯 크림수프":240,"천상의 사과 케이크":241});
  /* (2026-12-23) 뱀파이어 전용 무기 4개 (_naru/modules/gear.js WEAP2) · 아이콘 242~245 */
  Object.assign(ICON, {"흡혈 송곳니":242,"핏빛 낫":243,"흡혈의 잔":244,"피의 성배":244,"금단의 마도서":245});
  /* (2026-12-23 6차) 도감 새 아이템 16개 아이콘 (items_r347.webp 246~261) */
  Object.assign(ICON, {"진주":246,"자수정 정동":247,"은괴":248,"밀랍":249,"염색 천":250,"사프란 암술":251,"유리 나침반":252,"조사 의뢰서":253,"우산버섯":254,"배":255,"꿀 병":256,"핏빛 버찌":343,"밤이슬 병":344,"들짐승의 피":345,"생선 파이":257,"별가루 약병":258,"해독제":259,"기억 잉크":260,"허브차":261});
  Object.assign(ICON, {"시금치": 262, "무": 263, "호박": 264, "리크": 265, "방울양배추": 266, "아스파라거스": 267, "오이": 268, "셀러리": 269, "완두콩": 270, "죽순": 271, "자두": 272, "포도": 273, "무화과": 274, "석류": 275, "감": 276, "수박": 277, "구아바": 278, "닭고기": 279, "밀": 280, "귀리": 281, "로즈메리": 282, "쐐기풀": 283, "카모마일": 284, "홉": 285, "생강": 286, "호두": 287, "아몬드": 288, "소금": 289, "설탕": 290, "당밀": 291, "정향": 292, "커피콩": 293, "밀가루": 294, "버터": 295, "크림": 296, "다진 고기": 297, "베이컨": 298, "라드": 299, "캐러멜": 300, "파스타 면": 301, "감자채": 302, "말린 사과": 303, "말린 복숭아": 304, "크래커": 305, "고기 꼬치": 306, "바게트": 307, "정원 샐러드": 308, "감자 조림": 309, "자두 콤포트": 310, "커스터드 푸딩": 311, "롤케이크": 312, "크루아상": 313, "도넛": 314, "호박 속채움 구이": 315, "사냥꾼의 냄비 스튜": 316, "갈레트": 317, "스카치 에그": 318, "견과 빵": 319, "스콘": 320, "슈크림": 321, "베이컨 말이": 322, "채소 캐서롤": 323, "잎사귀 쿠키": 324, "딸기 크림 케이크": 325, "라자냐": 326, "고기 테린": 327, "시나몬롤": 328, "파운드 케이크": 329, "몽블랑": 330, "마들렌": 331, "젤라토": 332, "빵 바구니": 333, "홍차": 334, "레모네이드": 335, "사과주": 336, "밀크티": 337, "약초주": 338, "검은 장미 칵테일": 339});   /* (2026-12-29) 도감 새 음식·재료 78개 */
  /* (2026-12-31) 빠져 있던 아이콘 34개 — 치료 물약(숲지기의 비상약 등) · 높은 열쇠 · 무기 · 의복 (trade.js 와 같은 칸, items_r347.webp 165~199) */
  Object.assign(ICON, {"지혈 연고": 165, "냉찜질 습포": 166, "생강 탕약": 167, "해독 연고": 168, "진정 향유": 169, "각성 차": 170, "잿빛 연고": 171, "진홍 진정제": 172, "숲지기의 비상약": 173, "해골 열쇠": 174, "흑요석 초승달 열쇠": 175, "왕관 열쇠": 176, "숲의 심장 열쇠": 177, "작은 칼": 178, "투척용 단도": 179, "단검": 180, "짧은 검": 181, "가죽 채찍": 182, "대검": 183, "가죽 모자": 184, "가죽 갑옷": 185, "가죽 장화": 186, "가죽 허리띠": 187, "가죽 팔보호대": 188, "에메랄드 목걸이": 189, "철 왕관": 190, "물빛 은반지": 191, "수단": 193, "망토": 194, "셔츠": 195, "묵주": 196, "십자가": 197, "성수": 198, "성경": 199});
  function ico(n) {
    var F = window.__FUNIC && window.__FUNIC[n]; if (F) return "<i class='sp-ico' style=\"background:url('" + F + "') center/contain no-repeat;image-rendering:pixelated\"></i>";   /* (2026-12-27) 장미 씨앗 등 bagui.js 그림 */
    var i = ICON[n]; if (i == null) return "<i class='sp-ico sp-none'></i>";
    var c = i % 16, r = Math.floor(i / 16);
    return "<i class='sp-ico' style='background-image:url(" + U + "items_r347.webp);background-size:1600% auto;background-position:" + (c / 15 * 100).toFixed(3) + "% " + (r / 31 * 100).toFixed(3) + "%'></i>";
  }
  function fxText(fx) { if (!fx) return ""; if (typeof fx === "string") return fx; return Object.keys(fx).filter(function (k) { return fx[k]; }).map(function (k) { return k + " " + (fx[k] > 0 ? "+" : "") + fx[k]; }).join(" · "); }
  function left(ms) { var h = Math.round((ms - Date.now()) / 3600000); return h >= 1 ? h + "시간" : "1시간 미만"; }

  var css = document.createElement("style");
  css.textContent =
    "html.sp-on #weather{display:none!important}" +
    "#panel.shop-panel[hidden]{display:none!important}" +   /* (2026-12-31) 로고(메인으로)를 누르면 #panel 이 hidden 이 되는데 아래 display:block!important 때문에 상점이 게시판 밑에 그대로 보이던 것 */
    "#panel.shop-panel{display:block!important;place-items:unset!important;padding:0!important;overflow:auto!important;background:#2a0a10!important;color:#efe3d6}" +
    "#shop-root{min-height:100%;display:grid;grid-template-rows:auto 1fr;font:14px/1.45 'Nanum Myeongjo','HeirofLight',serif;color:#efe3d6;background:#2a0a10;text-align:left}" +
    "#shop-root *{box-sizing:border-box}#shop-root button{font:inherit;color:inherit;cursor:pointer}#shop-root input,#shop-root select{font:inherit;color:#efe3d6;background:#1d070c;border:1px solid #6b3a44;padding:5px 8px;border-radius:0}" +
    ".sp-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 14px;background:linear-gradient(#4a141e,#2a0a10);border-bottom:2px solid #5a2a30}" +
    ".sp-tab{padding:9px 20px;border:2px solid #1a0a0e;background:#3b1a22;font-weight:700;letter-spacing:.05em;box-shadow:inset 0 0 0 1px #8a5a4a}.sp-tab.on{background:#a8352a;color:#fff3d6;box-shadow:inset 0 0 0 1px #f0a070}.sp-tab.ex.on{background:#2c5a7d;box-shadow:inset 0 0 0 1px #8ac0e8}" +
    ".sp-sp{flex:1}.sp-gold{display:flex;align-items:center;gap:6px;color:#ffe2a0;font-weight:700}.sp-gold img{width:18px;height:18px;image-rendering:pixelated}" +
    ".sp-adm{padding:7px 12px;background:#24303a;border:1px solid #5a7a9a;color:#cfe6ff!important;font-size:13px}.sp-x{padding:6px 10px;background:#3b1a22;border:1px solid #8a5a4a}" +
    ".sp-body{padding:14px;overflow:auto;min-height:0}" +
    ".sp-mc{display:flex;gap:14px;align-items:center;padding:10px 12px;background:#1d070c;border:1px solid #5a2a30;margin-bottom:12px}" +
    ".sp-por{width:76px;height:92px;flex:none;background:url(/game/room/tavern_merchant.png) center/cover;image-rendering:pixelated;border:3px solid #6b3a44;box-shadow:0 0 0 2px #1a0a0e}" +
    ".sp-bub{position:relative;background:#f3e6cc;color:#3a1a10;padding:10px 14px;border-radius:6px;flex:1}.sp-bub b{display:block;color:#7a1626;font-size:13px;margin-bottom:2px}.sp-bub:before{content:'';position:absolute;left:-10px;top:22px;border:6px solid transparent;border-right:8px solid #f3e6cc}" +
    ".sp-mode{display:flex;margin:0 0 10px}.sp-mode button{flex:1;max-width:160px;padding:8px;background:#1d070c;border:1px solid #6b3a44;color:#c9a0a8!important;font-weight:700}.sp-mode button.on{background:#5a1a24;color:#ffe2a0!important;border-color:#c0606a}" +
    ".sp-cats{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}.sp-cat{padding:6px 14px;background:#3b1a22;border:1px solid #6b3a44;font-size:13px}.sp-cat.on{background:#7a1626;color:#ffe2a0;border-color:#c0606a}" +
    ".sp-list{display:grid;gap:6px}.sp-row{display:grid;grid-template-columns:52px minmax(0,1fr) auto auto auto;gap:12px;align-items:center;padding:6px 10px;background:linear-gradient(90deg,#3a1018,#2a0a10);border:1px solid #4a1a22}.sp-row:hover{border-color:#a8604a}" +
    ".sp-vamp .sp-row{background:linear-gradient(90deg,#2a0610,#1a0408);border-color:#6a1020}" +
    ".sp-slot{width:48px;height:48px;display:grid;place-items:center;background:url(" + U + "slot_sq.png) 0 0/100% 100% no-repeat;image-rendering:pixelated;flex:none}.sp-ico{display:block;width:71.43%;height:71.43%;image-rendering:pixelated;background-repeat:no-repeat}" +
    ".sp-nm{min-width:0}.sp-nm h4{margin:0;font-size:15px;color:#ffe2a0;font-weight:700}.sp-nm small{display:block;color:#f0d4a5;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cb-j{font-size:9px;font-weight:700;padding:0 4px;border:1px solid;border-radius:2px;line-height:13px;white-space:nowrap;vertical-align:middle;margin-left:6px}.cb-j.jv{color:#fff;background:#7a1622;border-color:#4a0c12}.cb-j.jp{color:#3a2a08;background:#f2e2a8;border-color:#9a7a2a}.cb-j.jc{color:#5a4030;background:#ead2a8;border-color:#a8865e}.cb-fxl{display:block;padding-left:6px;margin-top:2px}.sp-tag{font-size:11px;color:#c9a0a8;margin-left:6px;font-weight:400}" +
    ".sp-stk{font-size:12px;color:#a8979f;text-align:right;min-width:70px}.sp-pr{color:#d6b36a;font-weight:700;text-align:right}" +
    ".sp-qty{display:flex;align-items:center;gap:4px}.sp-qty button{width:24px;height:24px;padding:0;background:#3b1a22;border:1px solid #6b3a44}.sp-qty b{min-width:26px;text-align:center;color:#ffe2a0}.sp-qty .all{width:auto;padding:0 6px;font-size:12px}" +
    ".sp-btn{padding:7px 14px;background:#5d7d2c;border:2px solid #1a0a0e;color:#f2ffd8!important;font-weight:700;box-shadow:inset 0 0 0 1px #a7c86a}.sp-btn.sell{background:#a8352a;color:#fff3d6!important;box-shadow:inset 0 0 0 1px #f0a070}.sp-btn:disabled{background:#4a3a40!important;color:#9a8a90!important;box-shadow:none;cursor:not-allowed!important}" +
    ".sp-note{font-size:12px;color:#a8979f;margin:10px 2px 0}" +
    ".sp-sub{display:flex;gap:4px;margin-bottom:12px;border-bottom:2px solid #24405a;flex-wrap:wrap}.sp-sub button{padding:8px 16px;background:#16222c;border:1px solid #2c4a62;border-bottom:0;color:#a8c4dc!important}.sp-sub button.on{background:#2c5a7d;color:#fff!important}" +
    ".sp-flt{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}.sp-flt input{flex:1;min-width:160px}" +
    "#shop-root table{width:100%;border-collapse:collapse;font-size:13px}#shop-root th{text-align:left;color:#a8c4dc;font-weight:400;font-size:12px;padding:6px;border-bottom:1px solid #2c4a62}#shop-root td{padding:6px;border-bottom:1px solid #2a1a20;vertical-align:middle}" +
    "#shop-root td .sp-slot{width:36px;height:36px}.sp-it{display:flex;align-items:center;gap:8px}.sp-it b{color:#ffe2a0;font-weight:400}.sp-num{text-align:right;font-variant-numeric:tabular-nums}.sp-low{color:#8fe08f;font-size:11px;display:block}" +
    ".sp-xb{padding:5px 12px;background:#2c5a7d;border:1px solid #0a1a26;color:#fff!important;font-weight:700}.sp-xb.red{background:#a8352a}.sp-xb:disabled{background:#4a3a40;cursor:not-allowed}" +
    ".sp-two{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:14px}" +
    ".sp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:4px;padding:8px;background:#1d070c;border:1px solid #5a2a30}" +
    ".sp-grid .sp-slot{all:unset;box-sizing:border-box;width:100%;aspect-ratio:1;position:relative;display:grid;place-items:center;cursor:pointer;background:url(" + U + "slot_sq.png) 0 0/100% 100% no-repeat;image-rendering:pixelated}.sp-grid .sp-slot.on{outline:2px solid #8ac0e8}.sp-grid em{position:absolute;right:3px;bottom:1px;font-style:normal;font-size:11px;color:#fff;text-shadow:0 1px 0 #000,1px 0 0 #000}" +
    ".sp-form{background:#141d25;border:1px solid #2c4a62;padding:14px;display:grid;gap:10px;align-content:start}.sp-form h4{margin:0;color:#cfe6ff}.sp-form label{display:grid;gap:4px;font-size:12px;color:#a8c4dc}" +
    ".sp-hint{font-size:12px;color:#8fb0c8}.sp-hint b{color:#fff}.sp-chips{display:flex;gap:4px;flex-wrap:wrap}.sp-chips button{padding:3px 8px;font-size:12px;background:#1d2c38;border:1px solid #2c4a62}.sp-chips button.on{background:#2c5a7d;color:#fff}" +
    ".sp-sum{display:grid;grid-template-columns:1fr auto;gap:2px 10px;font-size:13px;padding:8px;background:#0e151b}.sp-sum b{text-align:right;color:#ffe2a0}" +
    ".sp-box{background:#141d25;border:1px solid #2c4a62;padding:12px;margin-bottom:12px}.sp-box h4{margin:0 0 8px;color:#cfe6ff}.sp-chart{background:#0e151b;border:1px solid #2c4a62;width:100%}" +
    ".sp-msg{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1d070c;border:2px solid #d6b36a;color:#ffe2a0;padding:10px 18px;z-index:2147483300;font:14px 'Nanum Myeongjo',serif}" +
    "#shop-ov{position:fixed;inset:0;z-index:100600;background:#000b;display:grid;place-items:center;padding:16px}#shop-ov>#shop-root{width:min(960px,100%);height:min(86vh,760px);border:3px solid #1a0a0e;box-shadow:0 0 0 2px #7a4a3a,0 12px 40px #000c}" +
    /* 편집 콘솔 */
    "#sp-con{position:fixed;inset:0;background:#000a;display:grid;place-items:center;padding:16px;z-index:2147483200}" +
    "#sp-con .cw{width:min(1100px,100%);max-height:92vh;overflow:auto;background:#1b232b;border:2px solid #5a7a9a;color:#dfeaf5;font:13px/1.4 system-ui,sans-serif}" +
    "#sp-con header{position:sticky;top:0;display:flex;gap:8px;align-items:center;padding:10px 14px;background:#24303a;border-bottom:1px solid #3a4a5a;z-index:1;flex-wrap:wrap}#sp-con header h3{margin:0;font-size:15px;flex:1}" +
    "#sp-con .pad{padding:12px 14px}#sp-con table{width:100%;border-collapse:collapse}#sp-con td,#sp-con th{border-bottom:1px solid #2e3a46;padding:4px;text-align:left;font-weight:400;color:#dfeaf5}#sp-con th{color:#9cc4ea;font-size:12px}" +
    "#sp-con input,#sp-con select{background:#0f151b;border:1px solid #3a4a5a;color:#dfeaf5;padding:4px 6px;width:100%;font:inherit}#sp-con .w60{width:64px}#sp-con .w80{width:84px}" +
    "#sp-con button{font:inherit;cursor:pointer;padding:4px 8px;background:#2e3a46;border:1px solid #4a5a6a;color:#dfeaf5;white-space:nowrap}#sp-con button.p{padding:7px 14px;background:#2c7d4a;border-color:#0a2614;color:#fff;font-weight:700}#sp-con button.d{background:#7d2c2c}" +
    "#sp-con .ic{width:36px;height:36px;display:grid;place-items:center}#sp-con .ic .sp-ico{width:32px;height:32px}#sp-con .g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}#sp-con label{display:grid;gap:3px;font-size:12px;color:#9cc4ea}" +
    "#sp-con fieldset{border:1px solid #3a4a5a;padding:10px;margin:0 0 12px}#sp-con legend{color:#9cc4ea}#sp-con tr.hid td{opacity:.45}#sp-con .fx{font-size:11px;color:#b8c8d8;max-width:260px}#sp-con .msg{color:#ffe2a0;flex-basis:100%}" +
    "@media (max-width:720px){.sp-two{grid-template-columns:1fr}.sp-row{grid-template-columns:44px minmax(0,1fr) auto}.sp-row .sp-stk{display:none}.sp-row .sp-qty{grid-column:2}}";
  document.head.appendChild(css);

  var XC = "all", S = null, X = null, TAB = "shop", MODE = "buy", CAT = "전체", SUB = "buy", Q = {}, SQ = "", SORT = "p", HN = null, SEL = null, SF = { n: null, q: 1, p: 1, d: 24 }, BUSY = false;
  var ROOT = null;
  function root() { return ROOT && ROOT.isConnected ? ROOT : null; }
  function toast(t) { var e = document.createElement("div"); e.className = "sp-msg"; e.textContent = t; document.body.appendChild(e); setTimeout(function () { e.remove(); }, 2200); }
  function setGold(g) { if (S) S.gold = g; if (X) X.gold = g; var b = B(); if (b.player) b.player.gold = g; var gv = document.getElementById("goldv"); if (gv) gv.textContent = fmt(g); }
  function job() { return (S && S.job) || (B().player || {}).job || ""; }
  function call(kind, name, args) { var b = B(); if (!b.naru) return Promise.reject(new Error("게임 정보가 아직 준비되지 않았어요.")); return b.naru[kind](name, Object.assign({ token: b.token }, args || {})); }
  function loadShop() { return call("query", "market:state").then(function (r) { S = r; setGold(r.gold); draw(); }); }
  function loadEx() { return call("query", "market:ex").then(function (r) { X = r; setGold(r.gold); draw(); }); }
  function fail(e) { toast("⚠ " + ((e && e.message) || "처리하지 못했어요.")); }

  function draw() {
    var r = root(); if (!r) return;
    var f = document.activeElement, fk = f && r.contains(f) && f.dataset ? Object.keys(f.dataset)[0] : null;
    r.innerHTML = "<div class='sp-top'><button type='button' class='sp-tab" + (TAB === "shop" ? " on" : "") + "' data-tab='shop'>🍷 상점</button><button type='button' class='sp-tab ex" + (TAB === "ex" ? " on" : "") + "' data-tab='ex'>⚖ 거래소</button><span class='sp-sp'></span>" +
      "<span class='sp-gold'><img src='/game/ui/icon_coin_24.png' alt=''>" + fmt(S ? S.gold : (X ? X.gold : (B().player || {}).gold)) + " G</span>" +
      (isAdmin() ? "<button type='button' class='sp-adm' data-con>⚙ 편집 콘솔</button>" : "") + (r.parentNode && r.parentNode.id === "shop-ov" ? "<button type='button' class='sp-x' data-close aria-label='닫기'>✕</button>" : "") + "</div>" +
      "<div class='sp-body'>" + (TAB === "shop" ? shopHTML() : exHTML()) + "</div>";
    if (TAB === "ex" && SUB === "hist" && X) chart();
    if (fk) { var n = r.querySelector("[data-" + fk.replace(/[A-Z]/g, function (m) { return "-" + m.toLowerCase(); }) + "]"); if (n && n.focus) { n.focus(); if (n.setSelectionRange && n.type === "text") n.setSelectionRange(n.value.length, n.value.length); } }
  }
  function merchantHead(t) {
    var c = S.cfg, name = c.merchant.name, lines = String(c.merchant.line || "").split("|"), line = t || lines[Math.floor(Date.now() / 6000) % lines.length];
    return "<div class='sp-mc'><div class='sp-por'></div><div class='sp-bub'><b>" + esc(name) + "</b>" + esc(line) + "</div></div>" +
      "<div class='sp-mode'><button type='button' data-mode='buy' class='" + (MODE === "buy" ? "on" : "") + "'>사기</button><button type='button' data-mode='sell' class='" + (MODE === "sell" ? "on" : "") + "'>팔기</button></div>";
  }
  /* (2026-12-23) 직업 표시 (제작 책과 같은 모양) — 아이템 정보의 job (먹기·쓰기 제한) */
  function jobTag(j) { j = j || ""; return "<span class='cb-j " + (j === "뱀파이어" ? "jv" : j === "성직자" ? "jp" : "jc") + "' title='" + (j ? j + "만 먹거나 쓸 수 있어요 · 재료·거래는 누구나" : "누구나 먹거나 쓸 수 있어요") + "'>" + (j ? j + " 전용" : "공통") + "</span>"; }
  /* (2026-12-23) 공통 아이템 효과를 직업별로 — 성직자: 정신력·포만감·신앙심 · 뱀파이어: 이성·갈증·배덕감 · 나머지(혈액·취기·두려움 등)는 둘 다 받는다
     fxA: 직업별로 한 줄씩 (상세 창) · fxB: 한 줄에 나눠서 (좁은 목록) · 직업 능력치가 없으면 그대로 */
  var FXP = ["정신력", "포만감", "신앙심"], FXV = ["이성", "갈증", "배덕감"];
  function fxParts(s) { var o = { c: [], p: [], v: [] }; String(s || "").split(" · ").forEach(function (t) { var k = t.split(" ")[0]; (FXP.indexOf(k) >= 0 ? o.p : FXV.indexOf(k) >= 0 ? o.v : o.c).push(t); }); return (o.p.length && o.v.length) ? o : null; }
  function fxChip(j) { return "<span class='cb-j " + (j === "뱀파이어" ? "jv" : "jp") + "'>" + j + "</span> "; }
  function fxA(s) { var o = fxParts(s); if (!o) return esc(s); return "<span class='cb-fxl'>" + fxChip("성직자") + esc(o.c.concat(o.p).join(" · ")) + "</span><span class='cb-fxl'>" + fxChip("뱀파이어") + esc(o.c.concat(o.v).join(" · ")) + "</span>"; }
  function fxB(s) { var o = fxParts(s); if (!o) return esc(s); return (o.c.length ? esc(o.c.join(" · ")) + " · " : "") + fxChip("성직자") + esc(o.p.join(" · ")) + " " + fxChip("뱀파이어") + esc(o.v.join(" · ")); }
  function ijob(n) { return jobTag(((S && S.info && S.info[n]) || (X && X.info && X.info[n]) || {}).job); }
  function shopHTML() {
    if (!S) return "<p class='sp-note'>상점을 여는 중…</p>";
    var V = job() === "뱀파이어", items = S.cfg.items.filter(function (x) { return x.on && (!x.job || x.job === job()); });
    if (MODE === "sell") {
      var own = items.filter(function (x) { return S.bag[x.n] > 0; });
      var h = merchantHead(own.length ? "우리 가게 물건이면 다시 사 줄게요. 값은… 산 값보다는 조금 덜 쳐줘요." : "팔 만한 게 없네요. 술이나 음식을 가져와요.");
      h += "<div class='sp-list'>" + (own.length ? own.map(function (x) {
        var have = S.bag[x.n], q = Math.min(Q["s:" + x.n] || 1, have);
        return "<div class='sp-row'><span class='sp-slot'>" + ico(x.n) + "</span><div class='sp-nm'><h4>" + esc(x.n) + ijob(x.n) + "<span class='sp-tag'>가진 수 " + have + "개</span></h4><small>상점에서 " + fmt(x.p) + " G → 상인이 사는 값 <b style='color:#ffe2a0'>" + fmt(x.buy) + " G</b></small></div>" +
          "<span class='sp-stk'>개당 " + fmt(x.buy) + " G</span><span class='sp-qty'><button type='button' data-sq2='-1' data-n='" + esc(x.n) + "'>−</button><b>" + q + "</b><button type='button' data-sq2='1' data-n='" + esc(x.n) + "'>＋</button><button type='button' class='all' data-sall='" + esc(x.n) + "'>전부</button></span>" +
          "<span style='display:grid;gap:4px;justify-items:end'><span class='sp-pr'>+" + fmt(q * x.buy) + " G</span><button type='button' class='sp-btn sell' data-sell='" + esc(x.n) + "'" + (BUSY ? " disabled" : "") + ">팔기</button></span></div>";
      }).join("") : "<p class='sp-note'>가방에 이 상점에서 파는 술·음식이 없어요.</p>") + "</div>";
      return h + "<p class='sp-note'>상인은 이 가게에서 파는 물건만 사요 (파는 값의 약 " + S.cfg.buyPct + "%). 제값을 받고 싶으면 [⚖ 거래소]에 올려 보세요.</p>";
    }
    var cats = ["전체", "와인", "술", "음식"].concat(items.some(function (x) { return x.c === "기타"; }) ? ["기타"] : [], V && items.some(function (x) { return x.c === "뒷선반"; }) ? ["뒷선반"] : []);
    if (cats.indexOf(CAT) < 0) CAT = "전체";
    var list = items.filter(function (x) { return CAT === "전체" ? x.c !== "뒷선반" : x.c === CAT; });
    var h2 = merchantHead(CAT === "뒷선반" ? "…쉿. 이건 아는 손님한테만 꺼내는 거예요." : null);
    h2 += "<div class='sp-cats'>" + cats.map(function (c) { return "<button type='button' class='sp-cat" + (c === CAT ? " on" : "") + "' data-cat='" + c + "'>" + (c === "뒷선반" ? "🩸 뒷선반 (뱀파이어)" : c) + "</button>"; }).join("") + "</div>";
    h2 += "<div class='sp-list" + (CAT === "뒷선반" ? " sp-vamp" : "") + "'>" + (list.length ? list.map(function (x) {
      var q = Q[x.n] || 1, tot = q * x.p, i = S.info[x.n] || {}, lf = x.left, over = !!(x.fill && S.fill && S.fill.used + x.fill * q > S.fill.cap);
      return "<div class='sp-row'><span class='sp-slot'>" + ico(x.n) + "</span><div class='sp-nm'><h4>" + esc(x.n) + ijob(x.n) + (S.bag[x.n] ? "<span class='sp-tag'>가진 수 " + S.bag[x.n] + (S.lock && S.lock[x.n] ? " (🔒" + S.lock[x.n] + ")" : "") + "</span>" : "") + "</h4><small>＊" + fxA(fxText(i.fx) || (x.n === "서약의 반지" ? "연인 신청에 필요 · 착용하면 드롭 확률 +5%" : "효과 없음")) + (i.vf ? " (뱀파이어가 먹으면)" : "") + "</small></div>" +
        "<span class='sp-stk'>" + (lf == null ? "늘 있음" : lf > 0 ? "오늘 " + lf + "개 남음" : "오늘 다 팔림") + (x.fill && S.fill ? "<br>" + S.fill.stat + " " + x.fill : "") + (over && x.mat ? "<br><span style='color:#e0b070'>요리 재료로만</span>" : "") + "</span>" +
        "<span class='sp-qty'><button type='button' data-q='-1' data-n='" + esc(x.n) + "'>−</button><b>" + q + "</b><button type='button' data-q='1' data-n='" + esc(x.n) + "'>＋</button></span>" +
        "<span style='display:grid;gap:4px;justify-items:end'><span class='sp-pr'>" + fmt(tot) + " G</span><button type='button' class='sp-btn' data-buy='" + esc(x.n) + "'" + (BUSY || tot > S.gold || (lf != null && q > lf) || (over && !x.mat) ? " disabled" : "") + (over && x.mat ? " title='오늘 상점 음식 한도를 넘어서, 이번에 사는 것은 요리 재료로만 쓸 수 있어요 (먹기·선물 불가)'>재료로 사기" : ">사기") + "</button></span></div>";
    }).join("") : "<p class='sp-note'>이 분류에는 지금 파는 물건이 없어요.</p>") + "</div>";
    return h2 + "<p class='sp-note'>산 물건은 가방으로 들어가요 · 가방에서 [사용] · 사람끼리 사고팔려면 위의 [⚖ 거래소].</p>";
  }
  function exHTML() {
    if (!X) return "<p class='sp-note'>거래소를 여는 중…</p>";
    var R = X.rules, h = "<div class='sp-sub'>" + [["buy", "구매"], ["sell", "판매 등록"], ["mine", "내 거래 · 정산" + (X.claims.length ? " (" + X.claims.length + ")" : "")], ["hist", "시세"]].map(function (s) { return "<button type='button' data-sub='" + s[0] + "' class='" + (SUB === s[0] ? "on" : "") + "'>" + s[1] + "</button>"; }).join("") + "</div>";
    if (SUB === "buy") {
      var L = X.list.filter(function (x) { return !SQ || x.item.indexOf(SQ) >= 0; }).slice();
      L.sort(SORT === "p" ? function (a, b) { return a.price - b.price; } : SORT === "new" ? function (a, b) { return b.ts - a.ts; } : function (a, b) { return a.ends - b.ends; });
      var low = {}; X.list.forEach(function (x) { if (low[x.item] == null || x.price < low[x.item]) low[x.item] = x.price; });
      h += "<div class='sp-flt'><input type='text' data-sq placeholder='찾을 아이템 이름 (예: 와인)' value='" + esc(SQ) + "'><select data-sort><option value='p'" + (SORT === "p" ? " selected" : "") + ">개당 가격 낮은 순</option><option value='new'" + (SORT === "new" ? " selected" : "") + ">최근 등록 순</option><option value='end'" + (SORT === "end" ? " selected" : "") + ">마감 임박 순</option></select><button type='button' class='sp-xb' data-reload>새로 보기</button></div>";
      h += L.length ? "<table><thead><tr><th>아이템</th><th class='sp-num'>수량</th><th class='sp-num'>개당</th><th class='sp-num'>합계</th><th>판매자</th><th>남은 시간</th><th></th></tr></thead><tbody>" + L.map(function (x) {
        return "<tr><td><span class='sp-it'><span class='sp-slot'>" + ico(x.item) + "</span><b>" + esc(x.item) + "</b>" + ijob(x.item) + "</span></td><td class='sp-num'>" + x.qty + "</td><td class='sp-num'>" + fmt(x.price) + " G" + (x.price === low[x.item] ? "<span class='sp-low'>최저가</span>" : "") + "</td><td class='sp-num'>" + fmt(x.price * x.qty) + " G</td><td>" + esc(x.nick) + "</td><td>" + left(x.ends) + "</td><td>" +
          (x.mine ? "<small style='color:#a8979f'>내 물건</small>" : "<button type='button' class='sp-xb' data-xbuy='" + x.id + "'" + (BUSY ? " disabled" : "") + ">구매</button>") + "</td></tr>";
      }).join("") + "</tbody></table>" : "<p class='sp-note'>" + (SQ ? "찾는 물건이 거래소에 없어요." : "아직 거래소에 올라온 물건이 없어요. [판매 등록]에서 첫 물건을 올려 보세요.") + "</p>";
      h += "<p class='sp-note'>묶음은 원하는 수량만 살 수 있어요 · 판매자가 접속하지 않아도 바로 거래 · 돈은 판매자의 정산함으로 (수수료 " + R.fee + "%).</p>";
    } else if (SUB === "sell") {
      /* (2026-12-31) 판매 등록 분류 — 도감과 같은 분류 (열쇠는 거래소에 올릴 수 없어 뺀다) */
      var ECATS = [["all", "전체"], ["potion", "물약"], ["food", "음식"], ["weapon", "무기"], ["wear", "의복"], ["mat", "재료"], ["acc", "장신구"]];
      var cOf = function (n) { return (X.info[n] && X.info[n].c) || ""; };
      var all = Object.keys(X.bag).filter(function (n) { return cOf(n) !== "key"; }).sort(function (a, b) { return a.localeCompare(b, "ko"); });
      var cnt = { all: all.length }; all.forEach(function (n) { var c = cOf(n); cnt[c] = (cnt[c] || 0) + 1; });
      var names = XC === "all" ? all : all.filter(function (n) { return cOf(n) === XC; });
      if (!SEL || !X.bag[SEL] || names.indexOf(SEL) < 0) SEL = names[0] || null;
      h += "<div class='sp-cats'>" + ECATS.map(function (c) { return "<button type='button' class='sp-cat" + (c[0] === XC ? " on" : "") + "' data-xc='" + c[0] + "'" + (cnt[c[0]] ? "" : " style='opacity:.45'") + ">" + c[1] + " " + (cnt[c[0]] || 0) + "</button>"; }).join("") + "</div>";
      if (!SEL) return h + "<p class='sp-note'>" + (all.length ? "이 분류에는 올릴 물건이 없어요." : "가방이 비어 있어요. 올릴 물건이 없어요.") + "</p>";
      var lo = null, hs = X.hist[SEL] || [], avg = hs.length ? Math.round(hs.reduce(function (s, v) { return s + v; }, 0) / hs.length) : (X.base[SEL] || 10);
      X.list.forEach(function (x) { if (x.item === SEL && !x.mine && (lo == null || x.price < lo)) lo = x.price; });
      if (SF.n !== SEL) { SF.n = SEL; SF.q = 1; SF.p = lo != null ? Math.max(1, lo - 1) : avg; }
      if (R.dur.indexOf(SF.d) < 0) SF.d = R.dur[Math.min(1, R.dur.length - 1)];
      var cap = (X.base[SEL] || 10) * R.cap, q = Math.min(SF.q, X.bag[SEL]), pr = Math.min(SF.p, cap), fee = Math.ceil(pr * q * R.fee / 100);
      h += "<div class='sp-two'><div><p style='margin:0 0 6px;color:#a8c4dc;font-size:12px'>가방 — 올릴 물건을 고르세요</p><div class='sp-grid'>" + names.map(function (n) { return "<button type='button' class='sp-slot" + (n === SEL ? " on" : "") + "' data-pick='" + esc(n) + "' title='" + esc(n) + "'>" + ico(n) + "<em>" + X.bag[n] + "</em></button>"; }).join("") + "</div>" +
        "<p class='sp-note'>등록하면 물건은 거래소가 맡아둬요. 기간이 끝나도 안 팔리면 [내 거래 · 정산]으로 돌아와요. (지금 " + X.mine.length + " / " + R.max + "개 등록 중)</p></div>" +
        "<div class='sp-form'><h4><span class='sp-it'><span class='sp-slot'>" + ico(SEL) + "</span>" + esc(SEL) + "</span></h4>" +
        "<div class='sp-hint'>지금 최저가 <b>" + (lo != null ? fmt(lo) + " G" : "없음") + "</b> · 최근 평균 <b>" + fmt(avg) + " G</b> · 상한 " + fmt(cap) + " G</div>" +
        "<label>수량 (가진 수 " + X.bag[SEL] + ")<input type='number' min='1' max='" + X.bag[SEL] + "' value='" + q + "' data-fq></label>" +
        "<label>개당 가격 (G)<input type='number' min='1' max='" + cap + "' value='" + pr + "' data-fp></label>" +
        "<div class='sp-chips'>" + (lo != null ? "<button type='button' data-setp='" + Math.max(1, lo - 1) + "'>최저가 −1</button>" : "") + "<button type='button' data-setp='" + Math.min(cap, avg) + "'>평균가</button><button type='button' data-setq='" + X.bag[SEL] + "'>전부</button></div>" +
        "<label>등록 기간<span class='sp-chips'>" + R.dur.map(function (d) { return "<button type='button' data-dur='" + d + "' class='" + (SF.d === d ? "on" : "") + "'>" + d + "시간</button>"; }).join("") + "</span></label>" +
        "<div class='sp-sum'><span>판매 금액</span><b>" + fmt(pr * q) + " G</b><span>수수료 " + R.fee + "%</span><b>−" + fmt(fee) + " G</b><span>다 팔리면 받는 돈</span><b>" + fmt(pr * q - fee) + " G</b></div>" +
        "<button type='button' class='sp-xb' data-reg" + (BUSY || X.mine.length >= R.max ? " disabled" : "") + ">거래소에 등록</button></div></div>";
    } else if (SUB === "mine") {
      h += "<div class='sp-box'><h4>정산함</h4>" + (X.claims.length ? "<table><tbody>" + X.claims.map(function (c) { return "<tr><td><span class='sp-it'><span class='sp-slot'>" + ico(c.item) + "</span><b>" + esc(c.item) + " ×" + c.qty + "</b></span></td><td>" + (c.k === "sold" ? "팔렸어요 · 수수료 뺀 금액" : "기간이 끝나 돌아온 물건") + "</td><td class='sp-num'>" + (c.k === "sold" ? "+" + fmt(c.gold) + " G" : "가방으로") + "</td></tr>"; }).join("") + "</tbody></table><p style='margin:8px 0 0'><button type='button' class='sp-xb' data-claim" + (BUSY ? " disabled" : "") + ">모두 받기</button></p>" : "<p class='sp-note'>받을 것이 없어요.</p>") + "</div>";
      h += "<div class='sp-box'><h4>판매 중 (" + X.mine.length + " / " + R.max + ")</h4>" + (X.mine.length ? "<table><thead><tr><th>아이템</th><th class='sp-num'>남은 수량</th><th class='sp-num'>개당</th><th>남은 시간</th><th></th></tr></thead><tbody>" + X.mine.map(function (m) { return "<tr><td><span class='sp-it'><span class='sp-slot'>" + ico(m.item) + "</span><b>" + esc(m.item) + "</b></span></td><td class='sp-num'>" + m.qty + "</td><td class='sp-num'>" + fmt(m.price) + " G</td><td>" + left(m.ends) + "</td><td><button type='button' class='sp-xb red' data-cancel='" + m.id + "'" + (BUSY ? " disabled" : "") + ">등록 취소</button></td></tr>"; }).join("") + "</tbody></table>" : "<p class='sp-note'>등록한 물건이 없어요.</p>") + "</div>" +
        "<p class='sp-note'>등록을 취소하면 남은 물건은 바로 가방으로 돌아와요.</p>";
    } else {
      var keys = Object.keys(X.hist); if (!HN || !X.hist[HN]) HN = keys[0] || null;
      h += keys.length ? "<div class='sp-flt'><select data-hn>" + keys.map(function (n) { return "<option" + (n === HN ? " selected" : "") + ">" + esc(n) + "</option>"; }).join("") + "</select><span class='sp-hint' id='sp-hs'></span></div><svg class='sp-chart' id='sp-ch' viewBox='0 0 640 220'></svg><p class='sp-note'>최근 거래된 개당 가격이에요 (최대 14번). 등록할 때 이 평균가를 참고해요.</p>" : "<p class='sp-note'>아직 거래된 기록이 없어요.</p>";
    }
    return h;
  }
  function chart() {
    var a = X.hist[HN], ch = document.getElementById("sp-ch"); if (!a || !ch) return;
    var mn = Math.min.apply(0, a), mx = Math.max.apply(0, a), av = Math.round(a.reduce(function (s, v) { return s + v; }, 0) / a.length);
    document.getElementById("sp-hs").innerHTML = "최저 <b>" + fmt(mn) + "</b> · 평균 <b>" + fmt(av) + "</b> · 최고 <b>" + fmt(mx) + "</b> G";
    var W = 640, H = 220, P = 30, lo = mn * 0.9, hi = Math.max(mx * 1.1, lo + 1), x = function (i) { return a.length > 1 ? P + i * (W - 2 * P) / (a.length - 1) : W / 2; }, y = function (v) { return H - P - (v - lo) / (hi - lo) * (H - 2 * P); };
    ch.innerHTML = "<line x1='" + P + "' x2='" + (W - P) + "' y1='" + y(av) + "' y2='" + y(av) + "' stroke='#d6b36a' stroke-dasharray='4 4' opacity='.6'/><text x='" + (W - P) + "' y='" + (y(av) - 6) + "' fill='#d6b36a' font-size='12' text-anchor='end'>평균 " + av + " G</text>" +
      "<polyline fill='none' stroke='#8ac0e8' stroke-width='2' points='" + a.map(function (v, i) { return x(i) + "," + y(v); }).join(" ") + "'/>" + a.map(function (v, i) { return "<circle cx='" + x(i) + "' cy='" + y(v) + "' r='3.5' fill='#cfe6ff'><title>" + v + " G</title></circle>"; }).join("");
  }

  /* ---------- 누르기 ---------- */
  function act(p, done) { BUSY = true; draw(); p.then(done).catch(fail).then(function () { BUSY = false; draw(); }); }
  document.addEventListener("click", function (e) {
    var r = root(); if (!r || !r.contains(e.target)) return;
    var t = e.target.closest("button"); if (!t) return; var d = t.dataset;
    if (d.tab) { TAB = d.tab; if (TAB === "ex") loadEx().catch(fail); else loadShop().catch(fail); draw(); }
    else if (d.close != null) closeOv();
    else if (d.con != null) openCon();
    else if (d.mode) { MODE = d.mode; loadShop().catch(fail); draw(); }
    else if (d.cat) { CAT = d.cat; draw(); }
    else if (d.xc) { XC = d.xc; SEL = null; draw(); }
    else if (d.q) { Q[d.n] = Math.max(1, Math.min(99, (Q[d.n] || 1) + Number(d.q))); draw(); }
    else if (d.sq2) { var k = "s:" + d.n; Q[k] = Math.max(1, Math.min(S.bag[d.n] || 1, (Q[k] || 1) + Number(d.sq2))); draw(); }
    else if (d.sall) { Q["s:" + d.sall] = S.bag[d.sall]; draw(); }
    else if (d.buy) { var q = Q[d.buy] || 1; act(call("mutate", "market:buy", { item: d.buy, qty: q }), function (res) { setGold(res.gold); S.bag[res.item] = res.have; var it = S.cfg.items.filter(function (x) { return x.n === res.item; })[0]; if (it && res.left != null) it.left = res.left; if (res.fill) S.fill = res.fill; if (res.locked) { S.lock = S.lock || {}; S.lock[res.item] = (S.lock[res.item] || 0) + res.locked; } Q[d.buy] = 1; toast(res.item + " " + res.qty + "개를 샀어요 · 가방에 넣었어요" + (res.locked ? " (🔒 요리 재료로만 — 먹거나 선물할 수 없어요)" : "")); }); }
    else if (d.sell) { var q2 = Math.min(Q["s:" + d.sell] || 1, S.bag[d.sell] || 0); act(call("mutate", "market:sell", { item: d.sell, qty: q2 }), function (res) { setGold(res.gold); S.bag[res.item] = res.have; Q["s:" + d.sell] = 1; toast(res.item + " " + res.qty + "개를 " + fmt(res.got) + " G에 팔았어요"); }); }
    else if (d.sub) { SUB = d.sub; loadEx().catch(fail); draw(); }
    else if (d.reload != null) loadEx().catch(fail);
    else if (d.xbuy) {
      var l = X.list.filter(function (x) { return x.id === Number(d.xbuy); })[0]; if (!l) return;
      var n = l.qty > 1 ? parseInt(prompt(l.item + " 몇 개 살까요? (최대 " + l.qty + "개, 개당 " + l.price + " G)", l.qty), 10) : 1;
      if (!n || n < 1) return; n = Math.min(n, l.qty);
      if (n * l.price > X.gold) { toast("골드가 모자라요"); return; }
      act(call("mutate", "market:exBuy", { id: l.id, qty: n }), function (res) { setGold(res.gold); toast(res.item + " " + res.qty + "개 구매 · 가방으로"); return loadEx(); });
    }
    else if (d.pick) { SEL = d.pick; draw(); }
    else if (d.setp) { SF.p = Number(d.setp); draw(); }
    else if (d.setq) { SF.q = Number(d.setq); draw(); }
    else if (d.dur) { SF.d = Number(d.dur); draw(); }
    else if (d.reg != null) { var item = SEL, qq = Math.min(SF.q, X.bag[SEL] || 0); act(call("mutate", "market:exList", { item: item, qty: qq, price: SF.p, dur: SF.d }), function (res) { SF.n = null; toast(res.item + " " + res.qty + "개를 개당 " + fmt(res.price) + " G로 등록했어요 (" + res.dur + "시간)"); SUB = "mine"; return loadEx(); }); }
    else if (d.cancel) { act(call("mutate", "market:exCancel", { id: Number(d.cancel) }), function (res) { toast(res.item + " " + res.qty + "개가 가방으로 돌아왔어요"); return loadEx(); }); }
    else if (d.claim != null) { act(call("mutate", "market:exClaim"), function (res) { setGold(res.gold); toast("정산함을 받았어요" + (res.got ? " · +" + fmt(res.got) + " G" : "")); return loadEx(); }); }
  });
  var comp = false;
  document.addEventListener("compositionstart", function (e) { if (root() && root().contains(e.target)) comp = true; });
  document.addEventListener("compositionend", function (e) { if (!root() || !root().contains(e.target)) return; comp = false; e.target.dispatchEvent(new Event("input", { bubbles: true })); });
  var qT = null;
  document.addEventListener("input", function (e) {
    var r = root(); if (!r || !r.contains(e.target)) return; var t = e.target;
    if (t.hasAttribute("data-sq")) { if (comp) return; SQ = t.value.trim(); clearTimeout(qT); qT = setTimeout(draw, 400); }
    else if (t.hasAttribute("data-fq")) { SF.q = Math.max(1, Number(t.value) || 1); clearTimeout(qT); qT = setTimeout(draw, 600); }
    else if (t.hasAttribute("data-fp")) { SF.p = Math.max(1, Number(t.value) || 1); clearTimeout(qT); qT = setTimeout(draw, 600); }
  });
  document.addEventListener("change", function (e) {
    var r = root(); if (!r || !r.contains(e.target)) return; var t = e.target;
    if (t.hasAttribute("data-sort")) { SORT = t.value; draw(); } else if (t.hasAttribute("data-hn")) { HN = t.value; draw(); }
  });

  /* ---------- 편집 콘솔 (운영진) ---------- */
  function openCon() {
    if (!S) return; var C = JSON.parse(JSON.stringify(S.cfg)); C.items.forEach(function (x) { delete x.buy; delete x.left; });
    var all = Object.keys(ICON).sort(function (a, b) { return a.localeCompare(b, "ko"); });
    var el = document.createElement("div"); el.id = "sp-con";
    el.innerHTML = "<div class='cw' role='dialog' aria-label='상점 편집 콘솔'><header><h3>상점 · 거래소 편집 콘솔</h3><input list='sp-all' placeholder='추가할 아이템 이름' data-addn style='width:180px'><datalist id='sp-all'>" + all.map(function (n) { return "<option value='" + esc(n) + "'>"; }).join("") + "</datalist><button type='button' data-add>＋ 판매 목록에 추가</button><button type='button' class='p' data-save>모두에게 저장</button><button type='button' data-x>닫기</button><span class='msg'></span></header><div class='pad'></div></div>";
    document.body.appendChild(el);
    var pad = el.querySelector(".pad"), msg = el.querySelector(".msg");
    function say(t) { msg.textContent = t; }
    function render() {
      pad.innerHTML = "<fieldset><legend>상인</legend><div class='g2'><label>상인 이름<input data-k='mname' value='" + esc(C.merchant.name) + "'></label><label>인사말 ( | 로 나누면 번갈아 말해요)<input data-k='mline' value='" + esc(C.merchant.line) + "'></label></div></fieldset>" +
        "<p style='margin:0 0 6px;color:#9cc4ea'>판매 목록 — ↑↓ 순서 · 체크를 끄면 숨김 · 사 주는 값을 비우면 자동(파는 값의 " + C.buyPct + "%) · 하루 재고를 비우면 무제한(사람마다 하루에 살 수 있는 수) · 효과·아이콘은 제작 책(밸런스 도구)과 같아요</p>" +
        "<table><thead><tr><th>순서</th><th>보임</th><th></th><th>이름</th><th>분류</th><th>파는 값</th><th>사 주는 값</th><th>하루 재고</th><th>직업</th><th>효과</th><th></th></tr></thead><tbody>" + C.items.map(function (x, i) {
          var inf = S.info[x.n] || {};
          return "<tr class='" + (x.on ? "" : "hid") + "'><td><button type='button' data-mv='-1' data-i='" + i + "'>↑</button><button type='button' data-mv='1' data-i='" + i + "'>↓</button></td>" +
            "<td><input type='checkbox' data-f='on' data-i='" + i + "'" + (x.on ? " checked" : "") + " style='width:auto'></td><td><span class='ic'>" + ico(x.n) + "</span></td><td>" + esc(x.n) + "</td>" +
            "<td><select data-f='c' data-i='" + i + "'>" + ["와인", "술", "음식", "기타", "뒷선반"].map(function (c) { return "<option" + (c === x.c ? " selected" : "") + ">" + c + "</option>"; }).join("") + "</select></td>" +
            "<td><input class='w80' type='number' min='0' data-f='p' data-i='" + i + "' value='" + x.p + "'></td>" +
            "<td><input class='w60' type='number' min='0' data-f='bp' data-i='" + i + "' value='" + esc(x.bp) + "' placeholder='" + Math.max(1, Math.floor(x.p * C.buyPct / 100)) + "'></td>" +
            "<td><input class='w60' type='number' min='0' data-f='st' data-i='" + i + "' value='" + esc(x.st) + "' placeholder='무제한'></td>" +
            "<td><select data-f='job' data-i='" + i + "'><option value=''>모두</option><option" + (x.job === "성직자" ? " selected" : "") + ">성직자</option><option" + (x.job === "뱀파이어" ? " selected" : "") + ">뱀파이어</option></select></td>" +
            "<td class='fx'>" + esc(fxText(inf.fx) || "—") + "</td><td><button type='button' class='d' data-del='" + i + "'>빼기</button></td></tr>";
        }).join("") + "</tbody></table>" +
        "<fieldset style='margin-top:12px'><legend>되팔기 · 거래소 규칙</legend><div class='g2'>" +
        "<label>상인이 사 주는 값 (파는 값의 %)<input type='number' min='0' max='100' data-k='buyPct' value='" + C.buyPct + "'></label>" +
        "<label>거래소 수수료 (%)<input type='number' min='0' max='50' data-k='fee' value='" + C.ex.fee + "'></label>" +
        "<label>한 사람 최대 등록 수<input type='number' min='1' max='50' data-k='max' value='" + C.ex.max + "'></label>" +
        "<label>등록 기간 (시간, 쉼표)<input data-k='dur' value='" + esc(C.ex.dur.join(",")) + "'></label>" +
        "<label>가격 상한 (기준 값 × 배)<input type='number' min='1' max='100' data-k='cap' value='" + C.ex.cap + "'></label></div></fieldset>";
    }
    render();
    el.addEventListener("input", function (e) {
      var t = e.target, i = t.dataset.i, f = t.dataset.f, k = t.dataset.k;
      if (f != null && i != null) { var x = C.items[+i]; x[f] = f === "on" ? (t.checked ? 1 : 0) : f === "p" ? Math.max(0, Number(t.value) || 0) : t.value; if (f === "on") t.closest("tr").className = x.on ? "" : "hid"; }
      else if (k === "mname") C.merchant.name = t.value; else if (k === "mline") C.merchant.line = t.value;
      else if (k === "buyPct") C.buyPct = Math.max(0, Math.min(100, Number(t.value) || 0));
      else if (k === "fee") C.ex.fee = Number(t.value) || 0; else if (k === "max") C.ex.max = Number(t.value) || 1; else if (k === "cap") C.ex.cap = Number(t.value) || 1;
      else if (k === "dur") C.ex.dur = t.value.split(",").map(Number).filter(function (v) { return v > 0; });
    });
    el.addEventListener("change", function (e) { if (e.target.dataset.f === "c" || e.target.dataset.f === "job") { var x = C.items[+e.target.dataset.i]; x[e.target.dataset.f] = e.target.value; } });
    el.addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (!t) { if (e.target === el) el.remove(); return; } var d = t.dataset;
      if (d.x != null) el.remove();
      else if (d.mv) { var i = +d.i, j = i + Number(d.mv); if (j < 0 || j >= C.items.length) return; var a = C.items[i]; C.items[i] = C.items[j]; C.items[j] = a; render(); }
      else if (d.del) { if (confirm(C.items[+d.del].n + " 을(를) 판매 목록에서 뺄까요?")) { C.items.splice(+d.del, 1); render(); } }
      else if (d.add != null) {
        var n = el.querySelector("[data-addn]").value.trim(); if (!n) return say("추가할 아이템 이름을 적어 주세요.");
        if (ICON[n] == null) return say("‘" + n + "’ 은(는) 아이템 목록에 없어요. 새 아이템은 밸런스 도구로 먼저 만들어요.");
        if (C.items.some(function (x) { return x.n === n; })) return say("이미 판매 목록에 있어요.");
        C.items.push({ n: n, c: "음식", p: 10, bp: "", st: "", job: "", on: 1 }); el.querySelector("[data-addn]").value = ""; render(); say("‘" + n + "’ 을(를) 맨 아래에 추가했어요. 값·분류를 정하고 [모두에게 저장]을 눌러 주세요.");
        pad.scrollTop = pad.scrollHeight;
      }
      else if (d.save != null) {
        say("저장하는 중…");
        naru().then(function (nn) { return nn.auth.session().then(function (A) { if (!A) { say("관리자 로그인 화면으로 이동해요… (로그인 뒤 다시 저장해 주세요)"); return nn.auth.signIn({ collections: ["site", "maplayout"] }); } return A.mutate("market:saveCfg", { cfg: C }).then(function () { say("모두에게 저장했어요 ✔"); return loadShop(); }); }); })
          .catch(function (x) { say("⚠ " + ((x && x.message) || "저장하지 못했어요")); });
      }
    });
  }

  /* ---------- 붙이기: 메뉴 [상점] = 가운데 칸 / LibidoShop.open = 창 ---------- */
  function mountPanel(p) {
    p.classList.add("shop-panel");
    p.innerHTML = "<div id='shop-root'></div>"; ROOT = p.firstChild; TAB = "shop"; MODE = "buy";
    draw(); loadShop().catch(function (e) { var r = root(); if (r) r.innerHTML = "<p class='sp-note' style='padding:16px'>⚠ " + esc((e && e.message) || "상점을 열지 못했어요.") + "</p>"; });
  }
  function closeOv() { var o = document.getElementById("shop-ov"); if (o) o.remove(); ROOT = null; var p = document.getElementById("panel"); var pr = p && p.querySelector("#shop-root"); if (pr) ROOT = pr; }
  function openOv(tab) {
    closeOv(); var o = document.createElement("div"); o.id = "shop-ov"; o.innerHTML = "<div id='shop-root'></div>"; document.body.appendChild(o);
    ROOT = o.firstChild; TAB = tab === "ex" ? "ex" : "shop"; MODE = "buy";
    o.addEventListener("click", function (e) { if (e.target === o) closeOv(); });
    document.addEventListener("keydown", function k(e) { if (e.key === "Escape" && document.getElementById("shop-ov") && !document.getElementById("sp-con")) { closeOv(); document.removeEventListener("keydown", k); } });
    draw(); (TAB === "ex" ? Promise.all([loadShop(), loadEx()]) : loadShop()).catch(fail);
  }
  function watch() {
    var p = document.getElementById("panel"); if (!p) return setTimeout(watch, 500);
    function check() {
      var txt = (p.textContent || "").trim();
      if (/^상점 · 준비 중/.test(txt) && !p.querySelector("#shop-root")) mountPanel(p);
      else if (!p.querySelector("#shop-root")) { p.classList.remove("shop-panel"); if (ROOT && !ROOT.isConnected && !document.getElementById("shop-ov")) ROOT = null; }
      document.documentElement.classList.toggle("sp-on", !!p.querySelector("#shop-root") && !p.hidden);   /* 상점에서는 위 날씨 칸 숨기기 */
    }
    new MutationObserver(check).observe(p, { childList: true, characterData: true, subtree: false, attributes: true, attributeFilter: ["hidden"] });
    check();
  }
  watch();
  window.LibidoShop = { open: openOv, close: closeOv, reload: function () { return loadShop(); }, ico: ico };   /* ico: 퀵 거래소(quickex.js)도 같은 그림 */
})();
