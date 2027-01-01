/* 왼쪽 칸 새 디자인 (UI 공방 최종안)
   ① 고딕 창틀 카드: 위 띠에 날짜, 안에 프로필 사진(쇠 테) · 직업 · 있는 곳 · 레벨 + 경험치 바
   ② 골드 판: 금화 + 골드
   ③ 능력치 판: 성직자 혈액·정신력 / 뱀파이어 혈액·이성 (키트 게이지) + 공통 신앙심·취기·두려움 (나무 게이지)
   - 예전 칸(#date #idcard #common #gold)은 숨기고, 프로필 사진(#profile)은 새 카드 안으로 옮겨 기능을 유지한다.
   - 능력치 이름을 누르면 1~2줄 설명. 15초마다 서버에서 다시 읽고, 1분마다 시간 경과 계산(vitals:tick).
     값이 바뀌면 게이지가 움직이고 +N / -N 이 떠오른다.
   - 경험치: 의뢰를 완료하면(의뢰소) 서버(vitals:quest)에서 의뢰마다 한 번 경험치를 받는다. 처음엔 30, 레벨이 오를수록 10씩 더 필요(20 이후 220).
   - 레벨 업 점수: 레벨이 오를 때마다 1점 → 능력치 옆에 금테 [+] (game/ui/plus_gold.png) 가 나타나고, 하나를 누르면 그 능력치 최대치 +5 (vitals:raise). 점수를 쓰면 [+] 는 사라진다.
   - 관리자: 관리자 줄 [왼쪽 칸 편집] · 편집 콘솔의 [왼쪽 칸] · app.html?leftui=1
     → 끌어서 옮기는 편집 콘솔에서 글씨 위치·크기, 도트 굵기, 칸 크기를 바꾸고 [모두에게 저장] (나루 컬렉션 maplayout 의 leftui 문서)
   그림: game/frames/full/*.png (창틀·판), game/ui/*.png (게이지·금화) — 되돌리기: avatar.js 에서 leftui.js 줄을 지우면 예전 왼쪽 칸이 다시 보인다. */
(function () {
  "use strict";
  var SDK = "https://sdk.naru.pub/sdk/1.1.0/naru.js", naruP = null;
  function naru() { return naruP || (naruP = import(SDK).then(function (m) { return m.createNaru({ site: "444" }); })); }
  var F = "/game/frames/full/", U = "/game/ui/";
  var STATS = [
    ["혈액", "blood", "kit", "hp"], ["정신력", "mind", "kit", "mana"], ["이성", "reason", "kit", "xp"],
    ["신앙심", "faith", "px", "health"], ["배덕감", "sin", "px", "sin"], ["갈증", "thirst", "px", "thirst"], ["취기", "drunk", "px", "stamina"], ["두려움", "fear", "px", "mana"], ["포만감", "sated", "px", "sated"]
  ];
  /* 직업별로 보이는 능력치: 성직자 = 혈액·정신력·신앙심·포만감, 뱀파이어 = 혈액·갈증·이성·배덕감 (뱀파이어는 포만감 대신 갈증), 공통 = 취기·두려움 */
  var JOBSTATS = { "성직자": ["blood", "mind", "faith", "sated"], "뱀파이어": ["blood", "thirst", "reason", "sin"] }, COMMON = ["drunk", "fear"];
  /* (2026-12-23) 레벨 업 [+]는 높을수록 좋은 능력치에만 — 갈증·배덕감·취기·두려움은 최대치를 올려도 득이 없다 (mutations/vitals.js RAISABLE 과 같게) */
  var UPOK = ["blood", "mind", "faith", "sated", "thirst", "reason", "sin", "drunk", "fear"];   /* (2026-12-24) 모든 능력치 — 나쁜 게이지는 구간이 최대치에 비례 (FXS) */
  var FXS = { thirst: 1, drunk: 1, fear: 1 };   /* (2026-12-24) 뱀파이어 갈증 추가 — 최대치까지 차야 메마름 */   /* (2026-12-23) 배덕감은 뱀파이어 화면에만 보이고, 뱀파이어는 높을수록 좋다 */
  /* 직업: 화면의 직업 글씨(#job)를 따르고, 서버에서 직업이 바뀌면(관리 콘솔 등) 그걸 따른다 */
  var srvJob = null, srvSeen = null, lastLine = null;
  function curJob() {
    var j = document.querySelector("#job .jline"), t = j ? j.textContent.trim() : "";
    if (t !== lastLine) { lastLine = t; srvJob = null; }
    if (srvJob) return srvJob;
    if (/뱀파이어/.test(t)) return "뱀파이어"; if (/성직자/.test(t)) return "성직자";
    var p = (window.__LIBIDO_BOOT && window.__LIBIDO_BOOT.player) || {}; return p.job === "뱀파이어" ? "뱀파이어" : "성직자";
  }
  function shown() { var J = curJob(), keep = (JOBSTATS[J] || []).concat(COMMON); return STATS.filter(function (s) { return keep.indexOf(s[1]) >= 0; }); }
  var INFO = {
    blood: "몸에 흐르는 피의 양이에요. 뱀파이어에게 물리면 줄고, 성직자는 시간이 지나면 조금씩 차올라요. 다만 0이 된 능력치가 있으면 차오르지 않아요.",
    mind: "버티는 마음의 힘이에요. 숲 탐험의 행동력이라 탐험하는 동안 1시간에 20씩 닳고, 시간이 지나도 그냥은 안 줄어요. 카타콤에 들어가도 줄고, 기도·정화·물약으로 회복돼요.",
    reason: "본능을 누르는 힘이에요. 뱀파이어의 숲 탐험 행동력이라 탐험하는 동안 1시간에 20씩 닳고, 시간이 지나도 그냥은 안 줄어요. 낮아지면 충동을 이기기 어려워요. 뱀파이어는 피를 마시면 차올라요.",
    faith: "신을 향한 믿음이에요. 성직자는 높을수록, 뱀파이어는 낮을수록(최저 -100) 본성에 가까워요.",
    drunk: "술기운이에요. 주점에서 오르고 시간이 지나면 깨요. 높을수록 판단이 흐려져요.",
    fearV: "성직자에 대한 두려움이에요. 성수·기도·사냥에 마주치면 오르고, 시간이 지나면 조금씩 가라앉아요. 위스키나 피의 포도주로 덜어낼 수 있어요.",
    fear: "밤과 어둠에 대한 공포예요. 무서운 일을 겪으면 오르고, 시간이 지나면 조금씩 가라앉아요.",
    sin: "금기를 어긴 무게예요. 심연의 잉크 같은 어둠의 물약을 쓰면 쌓이고, 망각의 물약이나 초콜릿 케이크 같은 요리로 덜어져요. 뱀파이어는 신을 배신한 자라 높을수록(+100) 본성에 가까워요. −100까지 내려갈 수 있어요. 피의 포식·물약은 올리고, 사람 음식은 내려요. 50 이상이면 관 속 잠 회복량 +20%, 50 이상을 3일 지키면 칭호 「피에 익숙한 자」, 100까지 끌어올리면 「인간이었던 것」.",
    thirst: "피를 향한 목마름이에요. 시간이 지나면 차오르고, 피를 마시거나 혈액 팩·피가 든 음식을 먹으면 내려가요. 낮을수록 좋아요.",
    sated: "배부른 정도예요. 시간이 지나면 조금씩 줄고, 가방에서 음식·요리를 먹으면 차올라요. 요리는 재료를 그냥 먹는 것보다 더 배불러요.",
    xp: "의뢰를 완료하면 쌓여요. 모을수록 레벨이 올라가요. 처음엔 조금만 모아도 오르고, 레벨이 높을수록 더 많이 필요해요."
  };
  /* 능력치를 올리고 내리는 법 — u/d: 아이템 이름 (도감 칸처럼 그림과 함께 보여 줌) · ut/dt: 아이템 말고 다른 방법 */
  var HOW = {
    blood: { u: ["큰 붉은 물약", "붕대", "작은 붉은 물약", "황금 사과"], ut: "성직자는 가만히 두어도 조금씩 차올라요. (0이 된 능력치가 있으면 차오르지 않아요)",
             d: [], dt: "뱀파이어에게 물리거나 숲에서 [상처]를 입으면 줄어요." },
    mind: { u: ["큰 노란 물약", "빈티지 와인", "달빛 물약", "큰 푸른 물약"], ut: "함께 기도하거나(+10) 뱀파이어를 정화하면(+30) 올라요. 성당 기도실 성경 공부(휴식)로도 올라요.",
            d: ["심연의 잉크", "독초 진액"], dt: "숲 탐험을 하는 동안 1시간에 20씩 닳고(시간이 지나도 그냥은 안 닳아요), 카타콤·묘지에 들어가면 크게 줄어요. 숲에서 [염좌]가 붙어도 깎여요. 뱀파이어에게 흡혈당하면 −30." },
    reason: { u: ["황금 혈액 팩", "큰 노란 물약", "빈티지 와인", "달빛 물약"], ut: "성직자의 피를 마시면(+30) 이성이 돌아와요. 카타콤 관 속 잠(휴식)으로도 올라요.",
              d: ["심연의 잉크", "독초 진액"], dt: "숲 탐험을 하는 동안 1시간에 20씩 닳아요(시간이 지나도 그냥은 안 닳아요). 뱀파이어가 일반 음식을 먹으면 깎여요. 성직자에게 정화를 받거나(−30) 숲에서 [발진]이 붙어도 떨어져요." },
    faith: { u: ["복숭아 타르트", "애플파이"], ut: "함께 기도·성경 공부·정화로 올라요. 숲에서 기도하거나 묻어 주는 선택지를 골라도 올라요.",
             d: [], dt: "성직자는 시간이 지나면 30분마다 1씩 줄어요. 금기에 닿은 것을 써도 내려가요. 뱀파이어는 낮을수록 본성에 가까워요." },
    drunk: { u: ["밀주", "위스키", "빈티지 와인", "스파클링 와인"], ut: "주점에 오래 있어도 올라요.",
             d: ["장미 향수", "황금 사과", "영혼 단지"], dt: "그냥 두어도 시간이 지나면 깨요." },
    fear: { u: ["거미줄 약병", "심연의 잉크"], ut: "어두운 곳이나 무서운 일을 겪으면 올라요. 숲에서 [불안]이 붙어도 올라요.",
            d: ["잿빛 비약", "빈티지 와인", "위스키", "스파클링 와인"], dt: "그냥 두어도 조금씩 가라앉아요." },
    sin: { u: ["블러드 와플"], ut: "사람의 피를 마시거나 무덤을 뒤지는 등 금기를 어기면 쌓여요.",
           d: ["성수 혈액 팩"], dt: "뱀파이어는 높을수록 본성에 가까워요." },
    thirst: { u: ["독초 진액"], ut: "그냥 두면 30분마다 2씩 차올라요. 제작할 때마다 +2, 성직자에게 정화를 받으면 +30. 숲에서 [흡혈 충동]·[오한]이 붙어도 올라요.",
              d: ["피의 허브 통구이", "꿀 물약", "황금 혈액 팩", "블러드 초콜릿 케이크"], dt: "사람·짐승의 피를 마셔도 내려가요. 낮을수록 좋아요." },
    sated: { u: ["꿀 물약", "핏빛 정수", "빵", "옥수수 빵"], ut: "재료를 그냥 먹는 것보다 요리가 훨씬 배불러요.",
             d: ["독초 진액"], dt: "시간이 지나면 조금씩 줄어요. 숲에서 [오한]이 붙어도 줄어요." }
  };
  var HOWV = {
    blood: { u: ["큰 붉은 물약", "피의 허브 통구이", "블러드 버거", "붕대"], ut: "사람이나 짐승의 피를 마시는 것이 가장 빨라요.",
             d: [], dt: "성수에 닿거나 [성수 화상]을 입으면 크게 줄어요. 숲에서 [상처]를 입어도 줄어요." },
    fear: { u: [], ut: "성수·기도·사냥꾼에 마주치면 올라요. 숲에서 [불안]이 붙어도 올라요.",
            d: ["잿빛 비약", "빈티지 와인", "위스키", "스파클링 와인"], dt: "그냥 두어도 조금씩 가라앉아요." }
  };
  function chips(ns) {
    var C = window.LibidoCraft;
    if (!ns || !ns.length) return "";
    return "<div class='ch'>" + ns.map(function (n) {
      var ic = (C && C.icon) ? C.icon(n, 18) : "";
      return "<span>" + ic + "<i>" + n.replace(/</g, "&lt;") + "</i></span>";
    }).join("") + "</div>";
  }
  /* (2026-12-14) 능력치 구간 효과 — 서버 _naru/modules/statfx.js 의 BANDS 와 같은 숫자 (바꾸면 둘 다) */
  var FXT = {
    thirst: { job: "뱀파이어", b: [[0, "해갈", "탐험 성공 +5% · 제작 성공 +3%"], [30, "보통", "효과 없음"], [60, "목마름", "탐험 성공 −5% · 되팔기 −5%"], [80, "피에 굶주림", "탐험 성공 −12% · 제작 성공 −10% · 근처 사람을 물어 버림"], [100, "메마름", "피에 굶주림과 같음 + 30분마다 혈액 −3"]] },
    mind: { job: "성직자", b: [[0, "탈진", "숲 탐험 출발 불가 · 제작 성공 −10% · 30분마다 혈액 −3"], [1, "보통", "효과 없음"]] },   /* (2027-01-01) 서버 BANDS 정신력은 성직자만 */
    reason: { job: "뱀파이어", b: [[0, "광기", "혈액 팩 효과 절반 · 흡혈해도 갈증이 안 풀림 · 30분마다 혈액 −3"], [1, "보통", "효과 없음"]] },
    drunk: { b: [[0, "맨정신", "효과 없음"], [20, "기분 좋게 취함", "되팔기 +10% · 2분 숲 탐험 재료 +10%"], [50, "취함", "탐험 성공 −8% · 제작 성공 −8%"], [80, "만취", "탐험 성공 −15% · 제작 성공 −20% · 숲 탐험 출발 불가"]] },
    fear: { b: [[0, "담대함", "탐험 성공 +6%"], [30, "보통", "효과 없음"], [60, "겁먹음", "탐험 성공 −6%"], [80, "공포", "탐험 성공 −15% · 2분 숲 탐험 재료 −10%"]] },
    faith: { job: "성직자", b: [[-100, "배교", "탐험 성공 −10% · 제작 성공 −10%"], [0, "흔들림", "탐험 성공 −5%"], [30, "보통", "효과 없음"], [70, "독실", "탐험 성공 +5% · 제작 성공 +5%"]] },
    sated: { job: "성직자", b: [[0, "굶주림", "탐험 성공 −10% · 제작 성공 −10% · 0이면 혈액이 깎임"], [10, "출출함", "탐험 성공 −4% · 제작 성공 −5%"], [30, "보통", "효과 없음"], [70, "든든함", "탐험 성공 +5% · 2분 숲 탐험 재료 +10%"]] }
  };
  var FXNEED = { faith: "30분마다 신앙심 −1 · 0 이하면 30분마다 혈액 −3", thirst: "제작할 때마다 갈증 +2", sated: "숲 탐험·제작할 때마다 포만감이 줄어요" };
  function fxHTML(k, job) {
    var F = FXT[k]; if (!F || (F.job && F.job !== job)) return "";
    var p = (window.__LIBIDO_BOOT && window.__LIBIDO_BOOT.player) || {}, v = Number(p[k]) || 0, cur = 0;
    var mx0 = FXS[k] ? maxOf(p, k) : 100; F = { job: F.job, b: F.b.map(function (r) { return [FXS[k] && r[0] > 0 ? Math.round(r[0] * mx0 / 100) : r[0], r[1], r[2]]; }) };   /* (2026-12-24) 최대치에 비례 (서버 statfx.js SCALE) */
    F.b.forEach(function (r, i) { if (v >= r[0]) cur = i; });
    var h = "<u class='fx'><s>◆ 지금 " + v + " → " + F.b[cur][1] + "</s>";
    F.b.forEach(function (r, i) {
      var to = F.b[i + 1] ? F.b[i + 1][0] - 1 : "";
      h += "<em" + (i === cur ? " class='on'" : "") + ">" + (r[0] < 0 ? "0 미만" : r[0] + "~" + to) + " " + r[1] + " : " + r[2] + "</em>";
    });
    if (FXNEED[k]) h += "<em class='nd'>※ " + FXNEED[k] + "</em>";
    return h + "</u>";
  }
  function howHTML(h) {
    if (!h) return "";
    return "<u class='up'><s>▲ 올리기</s>" + chips(h.u) + (h.ut ? "<em>" + h.ut.replace(/</g, "&lt;") + "</em>" : "") + "</u>" +
           "<u class='dn'><s>▼ 내리기</s>" + chips(h.d) + (h.dt ? "<em>" + h.dt.replace(/</g, "&lt;") + "</em>" : "") + "</u>";
  }
  /* 조절할 수 있는 값 [키, 이름, 최소, 최대, 칸, 묶음] */
  var DEF = { cardX: 0, cardY: 0, s: 2, gap: 10, cardH: 300, dateX: 0, dateY: 56, dateSize: 19, bodyY: 118, bodyL: 38, bodyR: 36, bodyB: 46, photoW: 112,
    infoX: 0, infoY: 0, infoGap: 6, jobSize: 15, locSize: 12, lvSize: 15, xpW: 100, xpH: 14,
    goldH: 66, coinSize: 40, goldX: 0, goldSize: 21, titleSize: 16, labelSize: 11, rowGap: 8, kitH: 30, pxH: 24, barS: 2 };
  var KNOBS = [
    ["프로필 카드 위치 (카드를 끌어도 돼요)", [["cardX", "가로로 옮기기", -900, 900, 1], ["cardY", "세로로 옮기기", -400, 900, 1]]],
    ["카드 (고딕 창틀)", [["s", "창틀 도트 굵기", 1, 4, .25], ["cardH", "카드 높이", 200, 480, 2], ["gap", "칸 사이 간격", 0, 30, 1]]],
    ["날짜 글씨", [["dateX", "가로 위치", -80, 80, 1], ["dateY", "세로 위치", 0, 120, 1], ["dateSize", "글씨 크기", 10, 32, 1]]],
    ["사진·정보 칸", [["bodyY", "위쪽", 60, 220, 1], ["bodyL", "왼쪽", 10, 90, 1], ["bodyR", "오른쪽", 10, 90, 1], ["bodyB", "아래쪽", 10, 120, 1], ["photoW", "사진 너비", 60, 200, 2]]],
    ["직업·위치·레벨 글씨", [["infoX", "가로 위치", -60, 60, 1], ["infoY", "세로 위치", -60, 60, 1], ["infoGap", "줄 간격", 0, 24, 1], ["jobSize", "직업 크기", 9, 28, 1], ["locSize", "위치 크기", 8, 22, 1], ["lvSize", "레벨 크기", 9, 28, 1], ["xpW", "경험치 바 너비 %", 40, 100, 1], ["xpH", "경험치 바 높이", 8, 30, 1]]],
    ["골드 판", [["goldH", "판 높이", 40, 120, 1], ["coinSize", "금화 크기", 16, 80, 2], ["goldX", "글씨 가로 위치", -60, 0, 1], ["goldSize", "글씨 크기", 10, 36, 1]]],
    ["능력치 판", [["titleSize", "제목 크기", 10, 28, 1], ["labelSize", "이름 글씨 크기", 8, 18, 1], ["rowGap", "줄 간격", 0, 24, 1], ["barS", "게이지 도트 굵기", 1, 4, .25], ["kitH", "위 2개 게이지 높이 (직업별)", 16, 48, 1], ["pxH", "아래 3개 게이지 높이", 12, 40, 1]]]
  ];
  var LKEY = "lui_cfg", C = {}, SAVED = {};
  function cleanCfg(v) { var o = {}; Object.keys(DEF).forEach(function (k) { var n = Number(v && v[k]); o[k] = isFinite(n) && v[k] !== "" && v[k] != null ? n : DEF[k]; }); return o; }
  try { C = cleanCfg(JSON.parse(localStorage.getItem(LKEY) || "{}")); } catch (e) { C = cleanCfg({}); }
  SAVED = JSON.parse(JSON.stringify(C));
  var DOT = '"Galmuri11","HeirofLight",monospace', TT = '"HeirofLight","Nanum Myeongjo",serif';
  function nine(url, sl, s) { return "border-style:solid;border-color:transparent;border-width:" + sl.map(function (v) { return v * s + "px"; }).join(" ") + ";border-image:url(" + url + ") " + sl.join(" ") + " fill / " + sl.map(function (v) { return v * s + "px"; }).join(" ") + " stretch;image-rendering:pixelated;box-sizing:border-box;"; }
  function makeCSS() {
    var s = C.s, b = C.barS, kk = C.kitH / 15;
    return "#date,#idcard,#common,#gold{display:none!important}#lui .lui-bad{color:#ff6a6a!important;font-weight:700;animation:luibad 1.6s ease-in-out infinite}@keyframes luibad{50%{opacity:.55}}" +
      "#lui{display:flex;flex-direction:column;gap:" + C.gap + "px;margin-bottom:" + C.gap + "px}" +
      "#lui .card{position:relative;z-index:" + (C.cardX || C.cardY ? 30 : "auto") + ";transform:translate(" + C.cardX + "px," + C.cardY + "px);height:" + C.cardH + "px;" + nine(F + "window_fleur.png", [60, 42, 42, 40], s) + "border-width:0;}" +
      "#lui .dt{position:absolute;left:60px;right:60px;top:" + C.dateY + "px;transform:translateX(" + C.dateX + "px);height:" + Math.round(C.dateSize * 1.6) + "px;display:flex;align-items:baseline;justify-content:center;gap:6px;z-index:1;color:#fbebcf;text-shadow:0 1px 0 #000}" +
      "#lui .dt b{font:400 " + C.dateSize + "px " + TT + ";font-family:" + TT + "!important;letter-spacing:.04em}#lui .dt small{font-size:" + Math.round(C.dateSize * .63) + "px;color:#cbac95;font-family:" + TT + "!important}" +
      "#lui .bd{position:absolute;left:" + C.bodyL + "px;right:" + C.bodyR + "px;top:" + C.bodyY + "px;bottom:" + C.bodyB + "px;display:grid;grid-template-columns:" + C.photoW + "px 1fr;gap:12px;align-items:stretch;z-index:1}" +
      "#lui .ph{position:relative;" + nine(F + "dropdown_list.png", [4, 4, 4, 4], s) + "overflow:hidden}" +
      "#lui .ph #profile{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;margin:0!important;border:0!important;border-radius:0!important;background:transparent!important;display:grid!important;place-items:center!important;color:#e8d0b5!important;font:13px/1.3 " + DOT + "!important;overflow:hidden;cursor:pointer}" +
      "#lui .ph #profile img{width:100%!important;height:100%!important;object-fit:cover}" +
      "#lui .if{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:" + C.infoGap + "px;text-align:center;min-width:0;transform:translate(" + C.infoX + "px," + C.infoY + "px)}" +
      "#lui .if .jb{font:400 " + C.jobSize + "px " + TT + ";font-family:" + TT + "!important;color:#f8b74c}" +
      "#lui .if .lc{font:" + C.locSize + "px " + DOT + ";font-family:" + DOT + "!important;color:#a88a76;word-break:keep-all}" +
      "#lui .if .lv{font:400 " + C.lvSize + "px " + TT + ";font-family:" + TT + "!important;color:#fbebcf;margin-top:4px;cursor:help}" +
      "#lui .xp{position:relative;width:" + C.xpW + "%;height:" + C.xpH + "px;" + nine(U + "wood_thin.png", [2, 2, 2, 2], C.xpH / 7) + "}" +
      "#lui .xp i{position:absolute;inset:" + (-2 * C.xpH / 7) + "px;border-style:solid;border-color:transparent;border-width:" + (2 * C.xpH / 7) + "px;border-image:url(" + U + "px_gold_thin.png) 2 fill / " + (2 * C.xpH / 7) + "px stretch;image-rendering:pixelated;box-sizing:border-box;transition:clip-path .6s ease-out}" +
      "#lui .xpt{font:10px " + DOT + ";font-family:" + DOT + "!important;color:#cbac95;margin-top:-2px}" +
      "#lui .gd{position:relative;height:" + C.goldH + "px;" + nine(F + "panel_clean.png", [12, 12, 12, 12], s) + "display:flex;align-items:center;justify-content:space-between;padding:0 6px}" +
      "#lui .gd img{width:" + C.coinSize + "px;height:" + C.coinSize + "px;image-rendering:pixelated}" +
      "#lui .gd b{font:400 " + C.goldSize + "px " + TT + ";font-family:" + TT + "!important;color:#f8b74c;text-shadow:0 1px 0 #000;transform:translateX(" + C.goldX + "px)}" +
      "#lui .st{" + nine(F + "panel_clean.png", [12, 12, 12, 12], s) + "padding:2px 4px 6px}" +
      "#lui .st h3{margin:0 0 6px;text-align:center;font:400 " + C.titleSize + "px " + TT + ";font-family:" + TT + "!important;color:#fbebcf}" +
      "#lui .rw{position:relative;margin-bottom:" + C.rowGap + "px}#lui .rw:last-child{margin-bottom:0}" +
      "#lui .lb{display:flex;justify-content:space-between;font:" + C.labelSize + "px/1.5 " + DOT + ";font-family:" + DOT + "!important;color:#e8d0b5}" +
      "#lui [data-info]{cursor:help;border-bottom:1px dotted #a88a7699}#lui .lb [data-info]:hover{color:#ffe2a0}" +
      "#lui .kb{position:relative;height:" + C.kitH + "px;" + "border-style:solid;border-color:transparent;border-width:0 " + 16 * b + "px 0 " + 24 * b + "px;border-image:url(" + U + "bar_frame_hp.png) 0 16 0 24 fill / 0 " + 16 * b + "px 0 " + 24 * b + "px stretch;image-rendering:pixelated;box-sizing:border-box}" +
      "#lui .kb i{position:absolute;left:" + (-9 * b) + "px;top:" + (4 * kk) + "px;height:" + (7 * kk) + "px;border-style:solid;border-color:transparent;border-width:0 " + b + "px 0 0;image-rendering:pixelated;box-sizing:border-box;transition:width .6s ease-out}" +
      "#lui .pb{position:relative;height:" + C.pxH + "px;" + nine(F + "wood_bar.png", [4, 4, 4, 4], b) + "}" +
      "#lui .pb i{position:absolute;inset:" + (-4 * b) + "px;border-style:solid;border-color:transparent;border-width:" + 4 * b + "px;image-rendering:pixelated;box-sizing:border-box;transition:clip-path .6s ease-out}" +
      "#lui .rw .pl{position:absolute;right:0;bottom:" + Math.max(0, (C.pxH - 26) / 2) + "px;width:26px;height:26px;padding:0;border:0;background:url(" + U + "plus_gold.png) center/100% 100% no-repeat;image-rendering:pixelated;cursor:pointer;display:none}" +
      "#lui .kb+.pl{bottom:" + (C.kitH - 26) / 2 + "px}#lui .pb+.pl{bottom:" + (C.pxH - 26) / 2 + "px}" +
      "#lui .rw .pl:hover{filter:brightness(1.25)}#lui .rw .pl:active{transform:translateY(1px)}#lui .rw .pl:disabled{opacity:.5;cursor:wait}#lui .rw .pl:focus-visible{outline:2px solid #ffe2a0;outline-offset:1px}" +
      "#lui.lvup .rw .pl{display:block}#lui.lvup .rw .kb,#lui.lvup .rw .pb{margin-right:32px}" +
      "#lui .pts{display:none;text-align:center;font:11px/1.4 " + DOT + ";font-family:" + DOT + "!important;color:#ffe2a0;margin:-2px 0 6px}#lui.lvup .pts{display:block}" +
      "#lui .gh{position:absolute;pointer-events:none;background:#fbebcf;opacity:.55;transition:opacity 1.2s ease-in;z-index:0}" +
      "#lui .fl{position:absolute;right:4px;top:10px;font:700 13px " + DOT + ";font-family:" + DOT + "!important;pointer-events:none;animation:luiUp 1.6s ease-out forwards;text-shadow:0 1px 0 #000;z-index:3}" +
      "#lui .fl.up{color:#7bd88f}#lui .fl.dn{color:#ff6a6a}#lui .fl.xpf{color:#ffe2a0;right:auto;left:50%;top:-6px}" +
      "@keyframes luiUp{0%{opacity:0;transform:translateY(6px)}15%{opacity:1}100%{opacity:0;transform:translateY(-22px)}}" +
      "@media (prefers-reduced-motion:reduce){#lui .fl{animation:none;opacity:0}#lui .kb i,#lui .pb i,#lui .xp i{transition:none}}" +
      "#lui-tip{position:fixed;z-index:100003;max-width:300px;background:#0c0a0f;border:1px solid #f8b74c;color:#e8d0b5;padding:7px 10px;font:12px/1.55 " + DOT + ";font-family:" + DOT + "!important;box-shadow:0 6px 18px #000c}" +
      "#lui-tip b{display:block;color:#ffe2a0;margin-bottom:2px;font-family:" + TT + "!important;font-weight:400;font-size:14px}" +
      "#lui-tip u{display:block;margin-top:6px;padding-top:6px;border-top:1px solid #f8b74c44;text-decoration:none;color:#cdb79c}" +
      "#lui-tip u s{display:block;text-decoration:none;font-size:11px;letter-spacing:.04em}#lui-tip u.up s{color:#bfe2a0}#lui-tip u.dn s{color:#f0b3b3}" +
      "#lui-tip u em{display:block;margin-top:3px;font-style:normal;font-size:11px;color:#b9a68f}" +
      "#lui-tip u.fx s{color:#ffd27a}#lui-tip u.fx em.on{color:#ffe2a0;background:#2a1e10;padding:1px 3px}#lui-tip u.fx em.nd{color:#9fd0e0}" +
      "#lui-tip .ch{display:flex;flex-wrap:wrap;gap:3px;margin-top:4px}" +
      "#lui-tip .ch span{display:inline-flex;align-items:center;gap:3px;padding:1px 5px 1px 2px;background:#17121c;border:1px solid #6b5a3a}" +
      "#lui-tip .ch i{font-style:normal;font-size:11px;color:#e8d0b5}" +
      "#lui-con{position:fixed;z-index:2147483000;width:320px;max-width:calc(100vw - 24px);max-height:calc(100vh - 24px);overflow:auto;background:#0c0a0f;border:1px solid #f8b74c;color:#e8d0b5;font:13px/1.45 sans-serif;box-shadow:0 6px 24px #000c}" +
      "#lui-con h4{margin:0;padding:7px 10px;background:#30050e;color:#ffe2a0;font-size:14px;cursor:move;display:flex;justify-content:space-between;align-items:center;user-select:none;position:sticky;top:0;z-index:1}" +
      "#lui-con .bd2{padding:8px 10px;display:flex;flex-direction:column;gap:6px}#lui-con.fold .bd2{display:none}" +
      "#lui-con details{border:1px solid #23191c;padding:4px 6px}#lui-con summary{cursor:pointer;color:#ffe2a0;font-size:12px}" +
      "#lui-con label{display:grid;grid-template-columns:96px 1fr 38px;gap:6px;align-items:center;font-size:12px;margin-top:4px}#lui-con input[type=range]{width:100%}" +
      "#lui-con button{font:inherit;font-size:12px;color:#fbebcf;background:#23191c;border:1px solid #665d5f;padding:3px 8px;cursor:pointer}#lui-con button:hover{border-color:#f8b74c}" +
      "html.lui-ed #lui .card{cursor:move;outline:2px dashed #f8b74c;outline-offset:2px}" +
      "#lui-con .row{display:flex;flex-wrap:wrap;gap:5px}#lui-con .msg{font-size:12px;color:#cbac95}";
  }
  var css = document.createElement("style"); css.textContent = makeCSS(); document.head.appendChild(css);
  function restyle() { css.textContent = makeCSS(); update(); }

  var root = null;
  function build() {
    var col = document.querySelector(".wrap > .col"), pst = col && col.querySelector(".pst"); if (!pst) return false;
    root = document.createElement("div"); root.id = "lui";
    root.innerHTML = "<div class='card'><div class='dt'><b data-d></b><small data-w></small></div><div class='bd'><div class='ph' data-ph></div><div class='if'><div class='jb' data-job></div><div class='lc' data-loc></div>" +
      "<div class='lv' data-lv data-info='xp' role='button' tabindex='0'></div><div class='xp' data-xpbar><i data-xpf></i></div><div class='xpt' data-xpt></div></div></div></div>" +
      "<div class='gd'><img alt='' src='" + U + "icon_coin_24.png'><b data-gold></b></div>" +
      "<div class='st'><h3>능력치</h3><div class='pts' data-pts></div>" + shown().map(function (s) {
        var bar = s[2] === "kit"
          ? "<div class='kb' style=\"border-image-source:url(" + U + "bar_frame_" + s[3] + ".png)\"><i data-f='" + s[1] + "' style=\"border-image:url(" + U + "bar_fill_" + s[3] + ".png) 0 1 0 0 fill / 0 " + C.barS + "px 0 0 stretch\"></i></div>"
          : "<div class='pb'><i data-f='" + s[1] + "' style=\"border-image:url(" + U + "px_" + s[3] + ".png) 4 fill / " + 4 * C.barS + "px stretch\"></i></div>";
        return "<div class='rw'><div class='lb'><span role='button' tabindex='0' data-info='" + s[1] + "'>" + s[0] + "</span><span data-v='" + s[1] + "'></span></div>" + bar + (UPOK.indexOf(s[1]) >= 0 ? "<button type='button' class='pl' data-up='" + s[1] + "' aria-label='" + s[0] + " 최대치 +5' title='" + s[0] + " 최대치 +5'></button>" : "") + "</div>";
      }).join("") + "</div>";
    col.insertBefore(root, pst);
    return true;
  }
  function txt(sel, v) { var n = root.querySelector(sel); if (n && n.textContent !== v) n.textContent = v; }
  var PREV = { pct: {} }, lastBarS = null, lastJob = null;
  function update() {
    var J = curJob();
    if (!root || !root.isConnected || lastBarS !== C.barS || lastJob !== J) { if (root && root.isConnected) { var pr = document.getElementById("profile"); if (pr) document.body.appendChild(pr); root.remove(); } if (!build()) return; lastBarS = C.barS; lastJob = J; }
    var p = (window.__LIBIDO_BOOT && window.__LIBIDO_BOOT.player) || {};
    var dmd = document.getElementById("dmd"), dwk = document.getElementById("dwk");
    txt("[data-d]", dmd ? dmd.textContent : ""); txt("[data-w]", dwk ? dwk.textContent : "");
    txt("[data-job]", J);
    txt("[data-loc]", (p.loc || "광장") + "에 있음");
    var xp = Number(p.xp) || 0, I = lvInfo(xp), lv = I.lv, inLv = I.cur, need = I.need;
    txt("[data-lv]", "레벨 " + lv + (I.max ? " (최대)" : "")); txt("[data-xpt]", I.max ? "최대 레벨이에요" : "경험치 " + inLv + " / " + need);
    var xf = root.querySelector("[data-xpf]"); if (xf) xf.style.clipPath = "inset(0 " + (100 - Math.min(100, inLv / need * 100)) + "% 0 0)";
    if (PREV.xp != null && PREV.xp !== xp) floatText(root.querySelector("[data-xpbar]"), "경험치 " + (xp > PREV.xp ? "+" : "") + (xp - PREV.xp), "xpf");
    PREV.xp = xp;
    var gv = document.getElementById("goldv"), g = gv ? gv.textContent.trim() : String(p.gold || 0);
    txt("[data-gold]", g + " 골드");
    var pts = points(p); root.classList.toggle("lvup", pts > 0);
    /* (2026-12-23) 레벨 업으로 최대치를 +100 까지 올린 능력치는 [+] 를 숨긴다 (서버 vitals:raise RAISE_MAX) */
    Array.prototype.forEach.call(root.querySelectorAll(".pl[data-up]"), function (b) { var full = raised(p, b.getAttribute("data-up")) >= RAISE_MAX; b.style.display = full ? "none" : ""; b.title = b.getAttribute("aria-label") + (full ? "" : ""); });
    txt("[data-pts]", pts > 0 ? "레벨 업! 하나를 골라 최대치 +5" + (pts > 1 ? " (" + pts + "점)" : "") : "");
    STATS.forEach(function (s) {
      var mx = maxOf(p, s[1]), raw = Math.min(mx, Number(p[s[1]]) || 0), v = (s[1] === "faith" || s[1] === "sin") ? Math.round((Math.max(-100, Math.min(mx, raw)) + 100) / (mx + 100) * 100) : Math.round(Math.max(0, Math.min(mx, raw)) / mx * 100);
      var bad = dangerOf(s[1], raw, J, mx);   /* (2026-12-23) 탈진·광기·메마름 등 혈액이 깎이는 상태는 붉게 */
      txt("[data-v='" + s[1] + "']", raw + " / " + mx + (bad ? " · " + bad : ""));   /* 신앙심·배덕감 막대는 -100 ~ 최대치 */
      var vn = root.querySelector("[data-v='" + s[1] + "']"); if (vn) vn.classList.toggle("lui-bad", !!bad);
      if (PREV[s[1]] != null && PREV[s[1]] !== raw) changed(s, raw - PREV[s[1]], PREV.pct[s[1]], v);
      PREV[s[1]] = raw; PREV.pct[s[1]] = v;
      var f = root.querySelector("[data-f='" + s[1] + "']"); if (!f) return;
      if (s[2] === "kit") { var w = f.parentNode.clientWidth; f.style.width = Math.max(0, (w + 17 * C.barS) * v / 100) + "px"; }   /* 키트 게이지: 채움 칸은 바깥 왼쪽 15칸 ~ 오른쪽 8칸 사이 */
      else f.style.clipPath = "inset(0 " + (100 - v) + "% 0 0)";
    });
    var prof = document.getElementById("profile"), slot = root.querySelector("[data-ph]");
    if (prof && slot && prof.parentNode !== slot) slot.appendChild(prof);   /* 프로필 사진은 원래 것을 옮겨 쓴다 */
  }
  /* 레벨 업 점수와 능력치 최대치 (서버 players.statmax / ptspent) */
  /* 혈액이 깎이는 상태 (서버 modules/grave.js ZERO · zeros 와 같은 규칙) */
  function dangerOf(c, v, job, mx) {
    if (c === "mind" && v <= 0) return "탈진";
    if (job === "뱀파이어") { if (c === "reason" && v <= 0) return "광기"; if (c === "thirst" && v >= Math.max(100, mx || 100)) return "메마름"; }
    if (job === "성직자") { if (c === "sated" && v <= 0) return "굶주림"; if (c === "faith" && v <= 0) return v < 0 ? "배교" : "흔들림"; }
    return "";
  }
  function maxOf(p, c) { var m = p.statmax; if (typeof m === "string") { try { m = JSON.parse(m || "{}"); } catch (e) { m = {}; } } return 100 + Math.max(0, Number(m && m[c]) || 0) + (window.LibidoGear ? window.LibidoGear.maxBonus(p, c) : 0); }   /* + 장비(gear.js) */
  /* 레벨 곡선: L→L+1 필요 경험치 30+10×(L-1), 20 이후 220 고정 (서버 modules/lvl.js 와 같아야 함) */
  /* (2026-12-23) 레벨 상한 30 (서버 modules/lvl.js LV_CAP) */
  var LV_CAP = 30, RAISE_MAX = 100;
  function lvInfo(xp) { xp = Math.max(0, Math.floor(Number(xp) || 0)); var lv = 1, left = xp; for (;;) { var n = 30 + 10 * (Math.min(lv, 20) - 1); if (lv >= LV_CAP) return { lv: LV_CAP, cur: n, need: n, max: true }; if (left < n) return { lv: lv, cur: left, need: n }; left -= n; lv++; } }
  function raised(p, c) { var m = p.statmax; if (typeof m === "string") { try { m = JSON.parse(m || "{}"); } catch (e) { m = {}; } } return Math.max(0, Number(m && m[c]) || 0); }
  function points(p) { var lv = lvInfo(p.xp).lv; return Math.max(0, lv - 1 - (Number(p.ptspent) || 0)); }
  var raising = false;
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("#lui .pl[data-up]"); if (!b || raising) return;
    e.preventDefault(); var bt = window.__LIBIDO_BOOT; if (!bt || !bt.naru || !bt.token) return;
    raising = true; root.querySelectorAll(".pl").forEach(function (x) { x.disabled = true; });
    bt.naru.mutate("vitals:raise", { token: bt.token, stat: b.dataset.up }).then(function (r) {
      merge(r); var row = root.querySelector("[data-v='" + b.dataset.up + "']"); if (row) floatText(row.parentNode.parentNode, "최대치 +5", "up");
    }).catch(function (x) { alert((x && x.message) || "올리지 못했어요."); }).then(function () {
      raising = false; if (root) root.querySelectorAll(".pl").forEach(function (x) { x.disabled = false; });
    });
  });
  function floatText(host, t, cls) { if (!host) return; var e = document.createElement("span"); e.className = "fl " + cls; e.textContent = t; host.appendChild(e); setTimeout(function () { e.remove(); }, 1700); }
  /* 값이 바뀌면: +N / -N 떠오르기 + 줄어든 부분은 흰 그림자로 잠깐 */
  function changed(s, d, oldPct, newPct) {
    var f = root.querySelector("[data-f='" + s[1] + "']"); if (!f) return; var bar = f.parentNode, row = bar.parentNode;
    floatText(row, (d > 0 ? "+" : "") + d, d > 0 ? "up" : "dn");
    if (d < 0 && oldPct > newPct) {
      var b = C.barS, g = document.createElement("span"), W = bar.getBoundingClientRect().width; g.className = "gh";
      var kit = s[2] === "kit", x0 = kit ? 15 * b : 4 * b, inner = kit ? W - 23 * b : W - 8 * b, kk = C.kitH / 15;
      g.style.cssText = "left:" + (x0 + inner * newPct / 100 - (kit ? 24 * b : 4 * b)) + "px;width:" + (inner * (oldPct - newPct) / 100) + "px;top:" + (kit ? 4 * kk : 0) + "px;height:" + (kit ? 7 * kk : C.pxH - 8 * b) + "px";
      bar.appendChild(g); requestAnimationFrame(function () { requestAnimationFrame(function () { g.style.opacity = "0"; }); });
      setTimeout(function () { g.remove(); }, 1400);
    }
  }
  /* 서버에서 능력치 다시 읽기 + 1분마다 시간 경과 계산 + 완료한 의뢰 경험치 받기 */
  function merge(row) { var b = window.__LIBIDO_BOOT; if (!row || !b || !b.player) return; STATS.forEach(function (s) { if (row[s[1]] != null) b.player[s[1]] = row[s[1]]; }); ["thirst", "sin", "sated", "gold", "xp", "statmax", "ptspent", "points", "gear"].forEach(function (k) { if (row[k] != null) b.player[k] = row[k]; });
    if (row.job === "성직자" || row.job === "뱀파이어") { if (srvSeen && srvSeen !== row.job) srvJob = row.job; srvSeen = row.job; b.player.job = row.job; }
    update(); }
  function B() { var b = window.__LIBIDO_BOOT; return b && b.naru && b.token && !document.hidden ? b : null; }
  function pull() { var b = B(); if (b) b.naru.query("game:me", { token: b.token }).then(merge).catch(function () {}); }
  function tick() { var b = B(); if (b) b.naru.mutate("vitals:tick", { token: b.token }).then(merge).catch(function () {}); }
  var SKEY = "libido-xp-sent";
  function questXp() {
    var b = B(); if (!b) return;
    var done = [], sent = [];
    try { done = JSON.parse(localStorage.getItem("libido-done-quests") || "[]"); sent = JSON.parse(localStorage.getItem(SKEY) || "[]"); } catch (e) { return; }
    done.filter(function (id) { return sent.indexOf(id) < 0; }).slice(0, 3).forEach(function (id) {
      b.naru.mutate("vitals:quest", { token: b.token, id: id }).then(function (r) { sent.push(id); try { localStorage.setItem(SKEY, JSON.stringify(sent)); } catch (e) {} merge(r); }).catch(function (e) { if (/알 수 없는/.test(String(e && e.message))) { sent.push(id); try { localStorage.setItem(SKEY, JSON.stringify(sent)); } catch (x) {} } });
    });
  }

  /* 이름 누르면 설명 */
  var tip = null;
  function closeTip() { if (tip) { tip.remove(); tip = null; } }
  function openTip(el) {
    closeTip(); var k = el.dataset.info, s = STATS.filter(function (x) { return x[1] === k; })[0];
    tip = document.createElement("div"); tip.id = "lui-tip"; tip.setAttribute("role", "tooltip"); tip.dataset.k = k;
    var V = curJob() === "뱀파이어", h = (V && HOWV[k]) || HOW[k];
    tip.innerHTML = "<b></b><span></span>" + fxHTML(k, curJob()) + howHTML(h);
    tip.firstChild.textContent = s ? s[0] : "경험치";
    tip.childNodes[1].textContent = (k === "fear" && V) ? INFO.fearV : INFO[k];
    document.body.appendChild(tip);
    var r = el.getBoundingClientRect(), tr = tip.getBoundingClientRect();
    tip.style.left = Math.max(8, Math.min(window.innerWidth - tr.width - 8, r.left)) + "px";
    tip.style.top = (r.bottom + 6 + tr.height > window.innerHeight ? r.top - tr.height - 6 : r.bottom + 6) + "px";
  }
  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("#lui [data-info]");
    if (el) { e.preventDefault(); if (tip && tip.dataset.k === el.dataset.info) return closeTip(); return openTip(el); }
    if (tip && !tip.contains(e.target)) closeTip();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") return closeTip();
    var el = e.target.closest && e.target.closest("#lui [data-info]"); if (el && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openTip(el); }
  });
  window.addEventListener("scroll", closeTip, true);

  /* 모두에게 저장된 배치 불러오기 */
  naru().then(function (n) { return n.collection("maplayout").get("leftui"); }).then(function (d) {
    if (con || !d || !d.data) return; C = cleanCfg(d.data); SAVED = JSON.parse(JSON.stringify(C));
    try { localStorage.setItem(LKEY, JSON.stringify(C)); } catch (e) {} restyle();
  }).catch(function () {});

  /* ---------- 편집 콘솔 (관리자) ---------- */
  var con = null;
  function say(t) { var m = con && con.querySelector(".msg"); if (m) m.textContent = t; }
  function openEdit() {
    if (con) return;
    con = document.createElement("div"); con.id = "lui-con";
    var pos = null; try { pos = JSON.parse(localStorage.getItem("lui_con_pos") || "null"); } catch (e) {}
    con.style.left = (pos ? Math.min(window.innerWidth - 120, Math.max(0, pos.x)) : 340) + "px";
    con.style.top = (pos ? Math.min(window.innerHeight - 40, Math.max(0, pos.y)) : 60) + "px";
    con.innerHTML = "<h4><span>⠿ 왼쪽 칸 편집</span><button type='button' data-a='fold'>접기</button></h4><div class='bd2'>" +
      KNOBS.map(function (g, gi) {
        return "<details" + (gi === 0 ? " open" : "") + "><summary>" + g[0] + "</summary>" + g[1].map(function (k) {
          return "<label>" + k[1] + "<input type='range' data-k='" + k[0] + "' min='" + k[2] + "' max='" + k[3] + "' step='" + k[4] + "' value='" + C[k[0]] + "'><b data-o='" + k[0] + "'>" + C[k[0]] + "</b></label>";
        }).join("") + "</details>";
      }).join("") +
      "<div class='msg'>바꾼 것은 바로 보여요. [모두에게 저장]을 눌러야 다른 사람에게도 보여요.</div>" +
      "<div class='row'><button type='button' data-a='save'>모두에게 저장</button><button type='button' data-a='undo'>저장된 값으로</button><button type='button' data-a='reset'>처음 값으로</button><button type='button' data-a='close'>닫기</button></div></div>";
    document.body.appendChild(con);
    document.documentElement.classList.add("lui-ed");
    con.addEventListener("input", function (e) { var k = e.target.dataset.k; if (!k) return; C[k] = +e.target.value; con.querySelector("[data-o='" + k + "']").textContent = C[k]; restyle(); });
    con.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return; var a = b.dataset.a;
      if (a === "fold") { con.classList.toggle("fold"); b.textContent = con.classList.contains("fold") ? "펴기" : "접기"; }
      if (a === "save") save();
      if (a === "undo") { C = JSON.parse(JSON.stringify(SAVED)); sync(); restyle(); say("모두에게 저장된 값으로 되돌렸어요"); }
      if (a === "reset") { C = cleanCfg({}); sync(); restyle(); say("처음 값으로 돌렸어요 (저장해야 모두에게 적용돼요)"); }
      if (a === "close") { try { localStorage.setItem("lui_con_pos", JSON.stringify({ x: con.offsetLeft, y: con.offsetTop })); } catch (x) {} con.remove(); con = null; document.documentElement.classList.remove("lui-ed"); }
    });
    con.addEventListener("pointerdown", function (e) {
      var h = e.target.closest("h4"); if (!h || e.target.closest("button")) return;
      var sx = e.clientX, sy = e.clientY, ox = con.offsetLeft, oy = con.offsetTop; h.setPointerCapture(e.pointerId);
      function mv(ev) { con.style.left = Math.max(0, Math.min(window.innerWidth - 80, ox + ev.clientX - sx)) + "px"; con.style.top = Math.max(0, Math.min(window.innerHeight - 30, oy + ev.clientY - sy)) + "px"; }
      function up() { h.removeEventListener("pointermove", mv); h.removeEventListener("pointerup", up); try { localStorage.setItem("lui_con_pos", JSON.stringify({ x: con.offsetLeft, y: con.offsetTop })); } catch (x) {} }
      h.addEventListener("pointermove", mv); h.addEventListener("pointerup", up);
    });
  }
  /* 편집 중에는 프로필 카드를 마우스로 끌어서 옮길 수 있다 */
  document.addEventListener("pointerdown", function (e) {
    if (!con) return; var card = e.target.closest && e.target.closest("#lui .card"); if (!card) return;
    e.preventDefault(); e.stopPropagation();
    var sx = e.clientX, sy = e.clientY, ox = C.cardX, oy = C.cardY, moved = false;
    function mv(ev) { moved = true; C.cardX = Math.round(ox + ev.clientX - sx); C.cardY = Math.round(oy + ev.clientY - sy); restyle(); sync(); }
    function up() { document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up); if (moved) { say("프로필 카드를 옮겼어요. [모두에게 저장]을 눌러야 모두에게 보여요."); var k = function (ev) { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener("click", k, true); setTimeout(function () { document.removeEventListener("click", k, true); }, 250); } }
    document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up);
  }, true);
  function sync() { if (!con) return; con.querySelectorAll("[data-k]").forEach(function (i) { i.value = C[i.dataset.k]; con.querySelector("[data-o='" + i.dataset.k + "']").textContent = C[i.dataset.k]; }); }
  async function save() {
    say("저장하는 중…");
    try {
      var n = await naru(), A = await n.auth.session();
      if (!A) { say("관리자 로그인 화면으로 이동해요… (로그인 뒤 다시 [모두에게 저장]을 눌러 주세요)"); await n.auth.signIn({ collections: ["site", "maplayout"] }); return; }
      var data = cleanCfg(C); await A.collection("maplayout").set("leftui", data);
      SAVED = JSON.parse(JSON.stringify(data)); try { localStorage.setItem(LKEY, JSON.stringify(data)); } catch (e) {}
      say("모두에게 저장했어요 ✔");
    } catch (e) { say("⚠ " + (e && e.message ? e.message : e) + " — 관리자 로그아웃 후 다시 로그인하면 될 수 있어요."); }
  }
  function addBtn() {
    var bn = document.getElementById("libido-owner-banner"); if (!bn || bn.querySelector("[data-lui]")) return !!bn;
    var b = document.createElement("a"); b.href = "#"; b.textContent = "왼쪽 칸 편집"; b.setAttribute("data-lui", "1"); b.setAttribute("data-rw-keep", "1");
    var ref = bn.querySelector("a"); b.className = ref ? ref.className : ""; if (ref) b.style.cssText = ref.style.cssText;
    b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); openEdit(); }, true);
    var last = bn.querySelectorAll("a"); last = last[last.length - 1]; if (last && last.parentNode) last.parentNode.insertBefore(b, last.nextSibling); else bn.appendChild(b);
    return true;
  }
  var tries = 0, bt = setInterval(function () { if (addBtn() || ++tries > 40) clearInterval(bt); }, 500);
  function boot() {
    if (!document.body) return setTimeout(boot, 200);
    update(); setInterval(update, 1000); /* (2026-12-23) 시간 경과 계산은 app.html 의 2분 신호(vitals:beat, 2027-01-01 에 1분 → 2분)가 함께 하고 결과를 'libido:vitals' 로 넘긴다.
       그 신호가 200초 넘게 안 오면(예전 화면 등) 여기서 직접 vitals:tick */
    var lastV = Date.now();
    window.addEventListener("libido:vitals", function (e) { lastV = Date.now(); merge(e.detail); });
    setInterval(function () { if (Date.now() - lastV > 200000) { lastV = Date.now(); tick(); } }, 15000); setInterval(pull, 15000); setInterval(questXp, 5000);
    if (/[?&]leftui=1/.test(location.search)) openEdit();
  }
  boot();
  /* (2027-01-01) 흡혈·정화·함께 기도(game:act)를 어디서 하든(광장·성당·채팅 사진·멤버 칸·프로필) 능력치를 바로 다시 읽는다 —
     예전에는 프로필 메뉴에서 한 것만 바로 바뀌고 나머지는 1분 뒤 신호 때까지 예전 값이 보였다 */
  (function () {
    var of = window.fetch; if (!of) return;
    window.fetch = function (input) {
      var pr = of.apply(this, arguments);
      try { var u = typeof input === "string" ? input : input && input.url;
        if (/\/_mutate\/game(%3A|:)(act|move)\b/.test(u || ""))   /* (2027-01-01) move: 지도에서 숲·무덤가로 옮겨도 「○○에 있음」이 바로 바뀌게 */ pr.then(function (r) { if (r && r.ok) setTimeout(function () { try { pull(); } catch (e) {} }, 500); }, function () {}); } catch (e) {}
      return pr;
    };
  })();
  window.LibidoLeftUI = { merge: merge, refresh: function () { update(); pull(); }, edit: openEdit, config: function () { return JSON.parse(JSON.stringify(C)); } };
})();
