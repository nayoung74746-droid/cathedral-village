/* 가방 — 오른쪽 메뉴 [가방]을 누르면 가운데 칸에 열린다 (app.html 의 「(가방 화면 – 추후 구현…)」 자리를 이 화면으로 바꾼다)
   ① 위: 고른 물건 (그림 · 이름 · 분류 · 효과 · 가진 수 · 되팔기 값) + [사용] [판매] (판매는 개수 고르기)
   ② 아래: 분류 탭 (전체 · 물약 · 음식 · 무기 · 열쇠 · 재료 · 장신구 · 상점) · 정렬 (분류순 · 이름순 · 많은 순 · 비싼 순) · 이름 찾기 · 칸 그리드 · 장 넘기기
   서버: craft:bag (가진 물건·분류·값·효과) · craft:use (물약·음식 쓰기, 효과 칭호 반영) · craft:sell (되팔기 → 골드)
   아이콘은 제작 책 그림 묶음(game/ui/craft/items.webp) · 운영진이 제작 책에서 바꾼 이름·아이콘(maplayout 의 craftedit)도 같이 쓴다 */
(function () {
  "use strict";
  var U = "/game/ui/craft/";
  var ICON = {"축복받은 빵":[341,"food"],"쓴 약초술":[342,"food"],"광석":[0,"mat"],"동괴":[1,"mat"],"철괴":[2,"mat"],"검은 철괴":[3,"mat"],"금괴":[4,"mat"],"약초":[5,"mat"],"고급 약초":[6,"mat"],"찻잎":[7,"mat"],"얼음":[8,"mat"],"손수건":[9,"mat"],"주머니":[10,"mat"],"향초":[11,"mat"],"책":[12,"mat"],"스크롤":[13,"mat"],"편지":[14,"mat"],"책갈피":[15,"mat"],"작은 붉은 물약":[16,"potion"],"큰 붉은 물약":[17,"potion"],"작은 푸른 물약":[18,"potion"],"큰 푸른 물약":[19,"potion"],"작은 노란 물약":[20,"potion"],"큰 노란 물약":[21,"potion"],"가루약":[22,"potion"],"붕대":[23,"potion"],"성수 비약":[24,"potion"],"달빛 물약":[25,"potion"],"망각의 물약":[26,"potion"],"독초 진액":[27,"potion"],"장미 향수":[28,"potion"],"잿빛 비약":[29,"potion"],"황혼의 비약":[30,"potion"],"심연의 잉크":[31,"potion"],"영혼 단지":[32,"potion"],"거미줄 약병":[33,"potion"],"꿀 물약":[34,"potion"],"핏빛 정수":[35,"potion"],"혈액 팩":[36,"potion"],"진한 혈액 팩":[37,"potion"],"하트 혈액 팩":[38,"potion"],"성수 혈액 팩":[39,"potion"],"황금 혈액 팩":[40,"potion"],"푸른 혈액 팩":[41,"potion"],"빨간 사과":[42,"food"],"초록 사과":[43,"food"],"파란 사과":[44,"food"],"오렌지":[45,"food"],"파란 오렌지":[46,"food"],"핏빛 오렌지":[46,"food"],"귤":[47,"food"],"레몬":[48,"food"],"라임":[49,"food"],"핏빛 라임":[49,"food"],"바나나":[50,"food"],"블러드 바나나":[50,"food"],"딸기":[51,"food"],"체리":[52,"food"],"복숭아":[53,"food"],"당근":[54,"food"],"감자":[55,"food"],"가지":[56,"food"],"피 머금은 가지":[56,"food"],"양파":[57,"food"],"마늘":[58,"food"],"토마토":[59,"food"],"피망":[60,"food"],"브로콜리":[61,"food"],"피의 샐러드":[61,"food"],"옥수수":[62,"food"],"버섯":[63,"food"],"양송이 버섯":[64,"food"],"핏빛 버섯":[64,"food"],"갈색 버섯":[65,"food"],"빨간 버섯":[66,"food"],"초록 버섯":[67,"food"],"야광 버섯":[68,"food"],"계란":[69,"food"],"우유":[70,"food"],"치즈":[71,"food"],"날고기":[72,"food"],"빵":[340,"food"],"검은 빵":[73,"food"],"초콜릿":[74,"food"],"피의 구이":[75,"food"],"핏빛 알 후라이":[76,"food"],"황금 사과":[77,"food"],"녹슨 열쇠":[78,"key"],"강철 열쇠":[79,"key"],"청동 보석 열쇠":[80,"key"],"비취 열쇠":[81,"key"],"낡은 구리 열쇠":[82,"key"],"은 홍옥 열쇠":[83,"key"],"푸른 보석 열쇠":[84,"key"],"하늘 열쇠":[85,"key"],"녹슨 고리 열쇠":[86,"key"],"은 고리 열쇠":[87,"key"],"청옥 열쇠":[88,"key"],"자수정 열쇠":[89,"key"],"붉은 구리 열쇠":[90,"key"],"핏빛 은 열쇠":[91,"key"],"황금 청옥 열쇠":[92,"key"],"진홍 열쇠":[93,"key"],"초록 보석 반지":[94,"acc"],"금 왕관 반지":[95,"acc"],"철 반지":[96,"acc"],"푸른 십자 반지":[97,"acc"],"풀잎 팔찌":[98,"acc"],"홍옥 철 반지":[99,"acc"],"구리 홍옥 반지":[100,"acc"],"장미 철 반지":[101,"acc"],"붉은 팔찌":[102,"acc"],"이끼 구슬 팔찌":[103,"acc"],"분홍 팔찌":[104,"acc"],"비취 팔찌":[105,"acc"],"황금 팔찌":[106,"acc"],"하늘 팔찌":[107,"acc"],"진홍 팔찌":[108,"acc"],"자수정 팔찌":[109,"acc"],"드림캐쳐":[110,"acc"],"오르골":[111,"acc"],"선물상자":[112,"acc"],"핏빛 과일 케이크":[113,"food"],"피의 수프":[114,"food"],"블러드 스튜":[115,"food"],"핏빛 미트볼":[116,"food"],"블러드 오믈렛":[117,"food"],"피의 잼":[118,"food"],"레몬 파이":[119,"food"],"옥수수 빵":[120,"food"],"블러드 초콜릿 케이크":[121,"food"],"핏빛 스테이크":[122,"food"],"블러드 리소토":[123,"food"],"복숭아 타르트":[124,"food"],"마늘빵":[125,"food"],"핏빛 팬케이크":[126,"food"],"블러드 감자튀김":[127,"food"],"피의 샌드위치":[128,"food"],"애플파이":[129,"food"],"피의 치즈케이크":[130,"food"],"블러드 셔벗":[131,"food"],"핏빛 젤리":[132,"food"],"피의 허브 통구이":[133,"food"],"블러드 버거":[134,"food"],"블러드 피자":[135,"food"],"핏빛 타코":[136,"food"],"블러드 베리 케이크":[137,"food"],"블러드 와플":[138,"food"],"와인":[139,"food"],"맥주":[140,"food"],"위스키":[141,"food"],"블러드 소시지":[142,"food"],"핏빛 곰 젤리":[143,"food"],"피의 포도주":[144,"food"],"핏빛 잼 토스트":[145,"food"],"화이트 와인":[146,"food"],"로제 와인":[147,"food"],"뱅쇼":[148,"food"],"스파클링 와인":[149,"food"],"수도원 와인":[150,"food"],"아이스 와인":[151,"food"],"빈티지 와인":[152,"food"],"흑맥주":[153,"food"],"동방 청주":[154,"food"],"밀주":[155,"food"],"롤빵":[156,"food"],"프레첼":[157,"food"],"올리브":[158,"food"],"피클":[159,"food"],"육포":[160,"food"],"정어리 통조림":[161,"food"],"감자칩":[162,"food"],"팝콘":[163,"food"],"나초":[164,"food"],"지혈 연고":[165,"potion"],"냉찜질 습포":[166,"potion"],"생강 탕약":[167,"potion"],"해독 연고":[168,"potion"],"진정 향유":[169,"potion"],"각성 차":[170,"potion"],"잿빛 연고":[171,"potion"],"진홍 진정제":[172,"potion"],"숲지기의 비상약":[173,"potion"],"해골 열쇠":[174,"key"],"흑요석 초승달 열쇠":[175,"key"],"왕관 열쇠":[176,"key"],"숲의 심장 열쇠":[177,"key"],"작은 칼":[178,"weapon"],"투척용 단도":[179,"weapon"],"단검":[180,"weapon"],"짧은 검":[181,"weapon"],"가죽 채찍":[182,"weapon"],"대검":[183,"weapon"],"가죽 모자":[184,"wear"],"가죽 갑옷":[185,"wear"],"가죽 장화":[186,"wear"],"가죽 허리띠":[187,"wear"],"가죽 팔보호대":[188,"wear"],"에메랄드 목걸이":[189,"acc"],"철 왕관":[190,"wear"],"물빛 은반지":[191,"acc"],"서약의 반지":[192,"acc"],"수단":[193,"wear"],"망토":[194,"wear"],"셔츠":[195,"wear"],"묵주":[196,"weapon"],"십자가":[197,"weapon"],"성수":[198,"weapon"],"성경":[199,"weapon"]};
  var CATS = [["all", "전체"], ["potion", "물약"], ["food", "음식"], ["weapon", "무기"], ["wear", "의복"], ["key", "열쇠"], ["mat", "재료"], ["acc", "장신구"], ["shop", "상점"]];
  var CATNM = { potion: "물약", food: "음식", weapon: "무기", wear: "의복", key: "열쇠", mat: "재료", acc: "장신구", shop: "상점 물건" };
  var ORDER = { potion: 0, food: 1, weapon: 2, wear: 2.5, key: 3, mat: 4, acc: 5, shop: 6 };
  var SORTS = [["cat", "분류순"], ["new", "새로 생긴 순"], ["name", "이름순"], ["qty", "많은 순"], ["price", "비싼 순"]];
  /* (2026-12-30) 「새」 표시 — 지난번에 가방을 열었을 때보다 새로 생기거나 늘어난 물건 (이 브라우저에 기억 · 누르면 지워짐) (Claude) */
  var NEWK = "libido_bag_seen", NEW = {};
  try { NEW = JSON.parse(localStorage.getItem("libido_bag_new") || "{}") || {}; } catch (e) { NEW = {}; }
  function saveNew() { try { localStorage.setItem("libido_bag_new", JSON.stringify(NEW)); } catch (e) {} }
  function markNew(items) {
    var prev = null; try { prev = JSON.parse(localStorage.getItem(NEWK) || "null"); } catch (e) { prev = null; }
    var snap = {}, now = Date.now(); items.forEach(function (x) { snap[x.n] = x.q; if (prev && x.q > (Number(prev[x.n]) || 0) && !NEW[x.n]) NEW[x.n] = now; });
    Object.keys(NEW).forEach(function (k) { if (!snap[k]) delete NEW[k]; });
    try { localStorage.setItem(NEWK, JSON.stringify(snap)); } catch (e) {}
    saveNew();
  }
  var PER = 200;
  var S = { items: [], info: {}, gold: 0 }, CAT = "all", JOB = "all", SORT = "cat", Q = "", PAGE = 0, SEL = null, N = 1, ED = {};
  function B() { return window.__LIBIDO_BOOT || {}; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function toast(m) { var t = document.getElementById("toast"); if (!t) return; t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove("show"); }, 2600); }
  /* 운영진이 제작 책에서 고친 이름·아이콘 (보이는 것만) */
  import("https://sdk.naru.pub/sdk/1.1.0/naru.js").then(function (m) { return m.createNaru({ site: "444" }).collection("maplayout").get("craftedit"); })
    .then(function (d) { var it = d && d.data && d.data.items; if (!it) return; Object.keys(it).forEach(function (id) { ED[id] = it[id]; }); draw(); }).catch(function () {});
  var IDOF = {"광석":"ore","동괴":"copper","철괴":"iron","검은 철괴":"blackiron","금괴":"goldbar","약초":"herb","고급 약초":"herb2","찻잎":"tea","얼음":"ice","손수건":"cloth","주머니":"pouch","향초":"candle","책":"book","스크롤":"scroll","편지":"letter","책갈피":"mark","작은 붉은 물약":"pot_rs","큰 붉은 물약":"pot_rl","작은 푸른 물약":"pot_bs","큰 푸른 물약":"pot_bl","작은 노란 물약":"pot_ys","큰 노란 물약":"pot_yl","가루약":"powder","붕대":"bandage","성수 비약":"sp0","달빛 물약":"sp1","망각의 물약":"sp2","독초 진액":"sp3","장미 향수":"sp4","잿빛 비약":"sp5","황혼의 비약":"sp6","심연의 잉크":"sp7","영혼 단지":"sp8","거미줄 약병":"sp9","꿀 물약":"sp10","핏빛 정수":"sp11","혈액 팩":"blood0","진한 혈액 팩":"blood1","하트 혈액 팩":"blood2","성수 혈액 팩":"blood3","황금 혈액 팩":"blood4","푸른 혈액 팩":"blood5","빨간 사과":"f_0","초록 사과":"f_1","파란 사과":"f_2","오렌지":"f_3","파란 오렌지":"f_4","핏빛 오렌지":"f_4","귤":"f_5","레몬":"f_6","라임":"f_7","핏빛 라임":"f_7","바나나":"f_8","블러드 바나나":"f_8","딸기":"f_9","체리":"f_10","복숭아":"f_11","당근":"f_12","감자":"f_13","가지":"f_14","피 머금은 가지":"f_14","양파":"f_15","마늘":"f_16","토마토":"f_17","피망":"f_18","브로콜리":"f_19","피의 샐러드":"f_19","옥수수":"f_20","버섯":"f_21","양송이 버섯":"f_22","핏빛 버섯":"f_22","갈색 버섯":"f_23","빨간 버섯":"f_24","초록 버섯":"f_25","야광 버섯":"f_26","계란":"f_27","우유":"f_28","치즈":"f_29","날고기":"f_30","빵":"f_31","검은 빵":"shop_blackbread","초콜릿":"f_32","피의 구이":"meat","핏빛 알 후라이":"egg","황금 사과":"gapple","녹슨 열쇠":"k0","강철 열쇠":"k1","청동 보석 열쇠":"k2","비취 열쇠":"k3","낡은 구리 열쇠":"k4","은 홍옥 열쇠":"k5","푸른 보석 열쇠":"k6","하늘 열쇠":"k7","녹슨 고리 열쇠":"k8","은 고리 열쇠":"k9","청옥 열쇠":"k10","자수정 열쇠":"k11","붉은 구리 열쇠":"k12","핏빛 은 열쇠":"k13","황금 청옥 열쇠":"k14","진홍 열쇠":"k15","초록 보석 반지":"r0","금 왕관 반지":"r1","철 반지":"r2","푸른 십자 반지":"r3","풀잎 팔찌":"r4","홍옥 철 반지":"r5","구리 홍옥 반지":"r6","장미 철 반지":"r7","붉은 팔찌":"r8","이끼 구슬 팔찌":"r9","분홍 팔찌":"r10","비취 팔찌":"r11","황금 팔찌":"r12","하늘 팔찌":"r13","진홍 팔찌":"r14","자수정 팔찌":"r15","드림캐쳐":"dream","오르골":"music","선물상자":"gift","핏빛 과일 케이크":"d_salad","피의 수프":"d_mushsoup","블러드 스튜":"d_stew","핏빛 미트볼":"d_tomsoup","블러드 오믈렛":"d_omelet","피의 잼":"d_jam","레몬 파이":"d_lemonade","옥수수 빵":"d_cornbread","블러드 초콜릿 케이크":"d_chocobanana","핏빛 스테이크":"d_bloodstew","블러드 리소토":"d_risotto","복숭아 타르트":"d_tart","마늘빵":"d_garlicbread","핏빛 팬케이크":"d_pancake","블러드 감자튀김":"d_fries","피의 샌드위치":"d_sandwich","애플파이":"d_applepie","피의 치즈케이크":"d_cheesecake","블러드 셔벗":"d_icecream","핏빛 젤리":"d_jelly","피의 허브 통구이":"d_roast","블러드 버거":"d_burger","블러드 피자":"d_pizza","핏빛 타코":"d_taco","블러드 베리 케이크":"d_strawcake","블러드 와플":"d_waffle","와인":"dr_wine","맥주":"dr_beer","위스키":"dr_whiskey","블러드 소시지":"v_sausage","핏빛 곰 젤리":"v_gummy","피의 포도주":"v_wine","핏빛 잼 토스트":"v_toast","화이트 와인":"wine_white","로제 와인":"wine_rose","뱅쇼":"wine_mulled","스파클링 와인":"wine_spark","수도원 와인":"wine_abbey","아이스 와인":"wine_ice","빈티지 와인":"wine_vint","흑맥주":"dr_stout","동방 청주":"dr_sake","밀주":"dr_moon","롤빵":"sn_roll","프레첼":"sn_pretzel","올리브":"sn_olive","피클":"sn_pickle","육포":"sn_jerky","정어리 통조림":"sn_sardine","감자칩":"sn_chips","팝콘":"sn_popcorn","나초":"sn_nacho","지혈 연고":"cu_stanch","냉찜질 습포":"cu_cold","생강 탕약":"cu_ginger","해독 연고":"cu_detox","진정 향유":"cu_calm","각성 차":"cu_wake","잿빛 연고":"cu_ash","진홍 진정제":"cu_crim","숲지기의 비상약":"cu_all","해골 열쇠":"k16","흑요석 초승달 열쇠":"k17","왕관 열쇠":"k18","숲의 심장 열쇠":"k19","작은 칼":"w0","투척용 단도":"w1","단검":"w2","짧은 검":"w3","가죽 채찍":"w4","대검":"w5","가죽 모자":"c0","가죽 갑옷":"c1","가죽 장화":"c2","가죽 허리띠":"c3","가죽 팔보호대":"c4","에메랄드 목걸이":"c5","철 왕관":"c6","물빛 은반지":"c7","수단":"p_cassock","망토":"p_cloak","셔츠":"p_shirt","묵주":"p_rosary","십자가":"p_cross","성수":"p_holy","성경":"p_bible"};
  /* (2026-12-23) 새 요리 18개 · 직업 의복 8벌 아이콘 (items_r347.webp 200~225) */
  Object.assign(ICON, {"핏빛 버섯 꼬치":[200,"food"],"피 머금은 가지 구이":[201,"food"],"핏빛 라임 에이드":[202,"food"],"핏빛 과일 샐러드":[203,"food"],"피의 채소 그라탱":[204,"food"],"블러드 바나나 파르페":[205,"food"],"수도원 보리죽":[206,"food"],"순례자의 빵 수프":[207,"food"],"구운 사과":[208,"food"],"정어리 빵":[209,"food"],"성찬 포도빵":[210,"food"],"수녀원 치즈 파이":[211,"food"],"기도실 버섯 파이":[212,"food"],"백합 크림 수프":[213,"food"],"축일 로스트":[214,"food"],"천사의 케이크":[215,"food"],"대성당 만찬":[216,"food"],"성배 푸딩":[217,"food"],"사제의 영대":[218,"wear"],"순례자의 두건":[219,"wear"],"은사슬 제의":[220,"wear"],"수녀의 베일":[221,"wear"],"핏빛 망토":[222,"wear"],"밤의 연미복":[223,"wear"],"박쥐 깃 코트":[224,"wear"],"관 속 수의":[225,"wear"]}); Object.assign(IDOF, {"핏빛 버섯 꼬치":"v_mushkebab","피 머금은 가지 구이":"v_eggplant","핏빛 라임 에이드":"v_limeade","핏빛 과일 샐러드":"v_fruitsalad","피의 채소 그라탱":"v_gratin","블러드 바나나 파르페":"v_parfait","수도원 보리죽":"c_porridge","순례자의 빵 수프":"c_breadsoup","구운 사과":"c_bakedapple","정어리 빵":"c_sardinebread","성찬 포도빵":"c_grapebread","수녀원 치즈 파이":"c_cheesepie","기도실 버섯 파이":"c_mushpie","백합 크림 수프":"c_lilysoup","축일 로스트":"c_roast","천사의 케이크":"c_angelcake","대성당 만찬":"c_feast","성배 푸딩":"c_grail","사제의 영대":"w_stole","순례자의 두건":"w_hood","은사슬 제의":"w_chasuble","수녀의 베일":"w_veil","핏빛 망토":"w_bloodcloak","밤의 연미복":"w_tailcoat","박쥐 깃 코트":"w_batcoat","관 속 수의":"w_shroud"});
  /* (2026-12-23 5차) 성직자 요리 16개 아이콘 (226~241) */
  Object.assign(ICON, {"수도사의 당근 수프":[226,"food"],"순례자의 버섯 구이":[227,"food"],"우유 롤빵":[228,"food"],"올리브 빵":[229,"food"],"수녀원 토마토 수프":[230,"food"],"화덕 감자 구이":[231,"food"],"복숭아 콤포트":[232,"food"],"성가대 오믈렛":[233,"food"],"사제관 미트 파이":[234,"food"],"기도의 과일 타르트":[235,"food"],"순례자의 옥수수 수프":[236,"food"],"수도원 치즈 퐁듀":[237,"food"],"성탄 스튜":[238,"food"],"성녀의 레몬 케이크":[239,"food"],"빛의 버섯 크림수프":[240,"food"],"천상의 사과 케이크":[241,"food"]}); Object.assign(IDOF, {"수도사의 당근 수프":"c2_carrotsoup","순례자의 버섯 구이":"c2_mushgrill","우유 롤빵":"c2_milkroll","올리브 빵":"c2_olivebread","수녀원 토마토 수프":"c2_tomatosoup","화덕 감자 구이":"c2_potato","복숭아 콤포트":"c2_compote","성가대 오믈렛":"c2_omelet","사제관 미트 파이":"c2_meatpie","기도의 과일 타르트":"c2_fruittart","순례자의 옥수수 수프":"c2_cornsoup","수도원 치즈 퐁듀":"c2_fondue","성탄 스튜":"c2_stew","성녀의 레몬 케이크":"c2_lemoncake","빛의 버섯 크림수프":"c2_glowsoup","천상의 사과 케이크":"c2_heavencake"});
  /* (2026-12-23) 뱀파이어 전용 무기 4개 (_naru/modules/gear.js WEAP2) · 아이콘 242~245 */
  Object.assign(ICON, {"흡혈 송곳니":[242,"weapon"],"핏빛 낫":[243,"weapon"],"흡혈의 잔":[244,"weapon"],"피의 성배":[244,"weapon"],"금단의 마도서":[245,"weapon"]}); Object.assign(IDOF, {"흡혈 송곳니":"v_fang","핏빛 낫":"v_scythe","흡혈의 잔":"v_chalice","피의 성배":"v_chalice","금단의 마도서":"v_grimoire"});
  /* (2026-12-23 6차) 도감 새 아이템 16개 아이콘 (items_r347.webp 246~261) */
  Object.assign(ICON, {"진주":[246,"mat"],"자수정 정동":[247,"mat"],"은괴":[248,"mat"],"밀랍":[249,"mat"],"염색 천":[250,"mat"],"사프란 암술":[251,"mat"],"유리 나침반":[252,"mat"],"조사 의뢰서":[253,"mat"],"우산버섯":[254,"food"],"배":[255,"food"],"꿀 병":[256,"food"],"핏빛 버찌":[343,"food"],"밤이슬 병":[344,"food"],"들짐승의 피":[345,"food"],"생선 파이":[257,"food"],"별가루 약병":[258,"potion"],"해독제":[259,"potion"],"기억 잉크":[260,"potion"],"허브차":[261,"potion"]}); Object.assign(IDOF, {"진주":"x_pearl","자수정 정동":"x_geode","은괴":"x_silver","밀랍":"x_wax","염색 천":"x_cloth","사프란 암술":"x_saffron","유리 나침반":"x_compass","조사 의뢰서":"x_writ","우산버섯":"x_parasol","배":"x_pear","꿀 병":"x_honey","핏빛 버찌":"v_berry","밤이슬 병":"v_dew","들짐승의 피":"v_wildblood","생선 파이":"x_fishpie","별가루 약병":"x_stardust","해독제":"x_antidote","기억 잉크":"x_memink","허브차":"x_tisane"});
  Object.assign(ICON, {"시금치": [262, "food"], "무": [263, "food"], "호박": [264, "food"], "리크": [265, "food"], "방울양배추": [266, "food"], "아스파라거스": [267, "food"], "오이": [268, "food"], "셀러리": [269, "food"], "완두콩": [270, "food"], "죽순": [271, "food"], "자두": [272, "food"], "포도": [273, "food"], "무화과": [274, "food"], "석류": [275, "food"], "감": [276, "food"], "수박": [277, "food"], "구아바": [278, "food"], "닭고기": [279, "food"], "밀": [280, "mat"], "귀리": [281, "mat"], "로즈메리": [282, "mat"], "쐐기풀": [283, "mat"], "카모마일": [284, "mat"], "홉": [285, "mat"], "생강": [286, "mat"], "호두": [287, "food"], "아몬드": [288, "food"], "소금": [289, "mat"], "설탕": [290, "mat"], "당밀": [291, "mat"], "정향": [292, "mat"], "커피콩": [293, "mat"], "밀가루": [294, "mat"], "버터": [295, "mat"], "크림": [296, "mat"], "다진 고기": [297, "mat"], "베이컨": [298, "mat"], "라드": [299, "mat"], "캐러멜": [300, "mat"], "파스타 면": [301, "mat"], "감자채": [302, "mat"], "말린 사과": [303, "food"], "말린 복숭아": [304, "food"], "크래커": [305, "food"], "고기 꼬치": [306, "food"], "바게트": [307, "food"], "정원 샐러드": [308, "food"], "감자 조림": [309, "food"], "자두 콤포트": [310, "food"], "커스터드 푸딩": [311, "food"], "롤케이크": [312, "food"], "크루아상": [313, "food"], "도넛": [314, "food"], "호박 속채움 구이": [315, "food"], "사냥꾼의 냄비 스튜": [316, "food"], "갈레트": [317, "food"], "스카치 에그": [318, "food"], "견과 빵": [319, "food"], "스콘": [320, "food"], "슈크림": [321, "food"], "베이컨 말이": [322, "food"], "채소 캐서롤": [323, "food"], "잎사귀 쿠키": [324, "food"], "딸기 크림 케이크": [325, "food"], "라자냐": [326, "food"], "고기 테린": [327, "food"], "시나몬롤": [328, "food"], "파운드 케이크": [329, "food"], "몽블랑": [330, "food"], "마들렌": [331, "food"], "젤라토": [332, "food"], "빵 바구니": [333, "food"], "홍차": [334, "food"], "레모네이드": [335, "food"], "사과주": [336, "food"], "밀크티": [337, "food"], "약초주": [338, "food"], "검은 장미 칵테일": [339, "food"]}); Object.assign(IDOF, {"시금치": "y_spinach", "무": "y_radish", "호박": "y_pumpkin", "리크": "y_leek", "방울양배추": "y_sprout", "아스파라거스": "y_asparagus", "오이": "y_cucumber", "셀러리": "y_celery", "완두콩": "y_pea", "죽순": "y_bamboo", "자두": "y_plum", "포도": "y_grape", "무화과": "y_fig", "석류": "y_pomegranate", "감": "y_persimmon", "수박": "y_melon", "구아바": "y_guava", "닭고기": "y_chicken", "밀": "y_wheat", "귀리": "y_oat", "로즈메리": "y_rosemary", "쐐기풀": "y_nettle", "카모마일": "y_chamomile", "홉": "y_hop", "생강": "y_ginger", "호두": "y_walnut", "아몬드": "y_almond", "소금": "y_salt", "설탕": "y_sugar", "당밀": "y_molasses", "정향": "y_clove", "커피콩": "y_coffee", "밀가루": "y_flour", "버터": "y_butter", "크림": "y_cream", "다진 고기": "y_mince", "베이컨": "y_bacon", "라드": "y_lard", "캐러멜": "y_caramel", "파스타 면": "y_pasta", "감자채": "y_shred", "말린 사과": "y_dryapple", "말린 복숭아": "y_drypeach", "크래커": "y_cracker", "고기 꼬치": "y_skewer", "바게트": "y_baguette", "정원 샐러드": "y_salad", "감자 조림": "y_braise", "자두 콤포트": "y_compote", "커스터드 푸딩": "y_custard", "롤케이크": "y_rollcake", "크루아상": "y_croissant", "도넛": "y_donut", "호박 속채움 구이": "y_stuffpump", "사냥꾼의 냄비 스튜": "y_hunterstew", "갈레트": "y_galette", "스카치 에그": "y_scotchegg", "견과 빵": "y_nutbread", "스콘": "y_scone", "슈크림": "y_choux", "베이컨 말이": "y_baconroll", "채소 캐서롤": "y_casserole", "잎사귀 쿠키": "y_leafcookie", "딸기 크림 케이크": "y_strawcake", "라자냐": "y_lasagna", "고기 테린": "y_terrine", "시나몬롤": "y_cinnamon", "파운드 케이크": "y_pound", "몽블랑": "y_montblanc", "마들렌": "y_madeleine", "젤라토": "y_gelato", "빵 바구니": "y_breadbasket", "홍차": "y_blacktea", "레모네이드": "y_lemonade", "사과주": "y_cider", "밀크티": "y_milktea", "약초주": "y_herbliq", "검은 장미 칵테일": "y_blackrose"});   /* (2026-12-29) 도감 새 음식·재료 78개 */
  function eo(n) { return ED[IDOF[n]] || {}; }
  function shown(n) { var o = eo(n); return o.n != null && o.n !== "" ? o.n : n; }
  /* (2026-12-24) 카타콤 해골 더미에서 줍는 것 (game/fun.js) — 그림 묶음에 없어서 32×32 도트를 직접 넣는다 */
  var FUNIC = {"녹슨 단추":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAACKklEQVR42u1Wv2siQRh9K0GuCFvIslwVRCTIEkIKC7nCQg5JESwOi8PqCIeVf8AhQQ4JKVIGKwkpRY4Uh6QI4bCwEIsjyBKCiARJEWQYrrAKaUyR22F/uDOzxiIQX7XOfPje9+ab+T5ghfcOJUiwoUdmMnG35J+ydAGGHpldHuc86/fDO89a8fRGWoQim7UsuV2EjBtK0Kx/nlxxBe/vxmEOCftd6xCuCCUoeW5H5wpo9QmSMRXdVBafeldCEWsy52RlLSK3Ylp9gs1vCXQBJsIPIV72Zao6/tiN3pD6ihhXDhl5Ka373iBFZL2M7aLj4NVDSGS9m7x6MUL1YjQ33r43epjC0D/g7900+BGI8OvyDBuJqGPt49ci+3bv8bAWlLyyF8f0TwPq5wIwOGLkk2Ydlb04NhJRtNvm6wXwHpn7wRgYHGGrVAalFJNmHb0hhbYexujBDJRQKCi5vfoppdA0DQCgrYcXKtSFaiC1qTHbb2ovTvjhqZBfvgAAmDTrrNp/l3/4xoUb58sV4L5qdjSuCRrXZHlHsL8bx7mRhvml6NnjXbVMZvt/J3x0PETSzcjQI7P69y3W1bqpLPK3HQe531XLZLbRbpsecr+GxO2GpfTLK2i9Zrkd3WP7/InoEQCYAF43lKqBZExFMqai1SdS5E+FvNB66YHEcsGC+22PVg8wrhw6xNqx8EDiHsncQix0U1lgTt+vdcjrRzKRG34QZf2mxvIVVngGx6EFmkcVbOkAAAAASUVORK5CYII=","이빨":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABHElEQVR42mNgGOmAkViFWmJC/0kx+Nqrd4xUc4CWmND/NatacMq/ePYMQyynYBpRjmAa6ChgotT3uMCUCVlERRtVQuDRoxe0CwFC4NSJcwxychJkhwITLYKfriFgZmFEUVoY/LlgQEtCLTGh/w01UVSxqKFlGdaCiYWQxqC0GqzizOwCDO+fX0ERu3fjHB6TllEeBczsAnA2uuVDNg0Mbgdce/WOUU9Oi2JL4iIqcNaMgz8KqBUKA5YG8AU/0Q6gZSgwDaTvSXLAtVfvGLXFpQY+BJBLQ0p9T7IDiA0FYi0nKwQIJUhSLKdKInyS0MIwIEBLTOj/Kjmd//t0LP6/e3bm/7tnZ/6T2nui2AFNIgoUW85IqSNI7QsOOgAAyUt9UejXAusAAAAASUVORK5CYII=","일기 쪽지":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABiklEQVR42mNgGAWjYIABIy4JLTGh/9devWPUEhP6jyxOrti1V+8YiXaAlpjQ//3HVjE4WoUxbNo2jYFXQAQu52gVxrD/2CoGBgYGhs8f3jDwCoigiGFTB+NjcwReB8AswAYIyb14cgfOV9WxwOkAJmwGXHv1jtHRKowsy68e2cTAKyDCoKpjQVQaYMIXAuT4XNvGD8XnhAALMa5sLarAEKvu6yAoXt3XgTf4CaYBUnxOSI6kNECOBaTKEZUIaW05zjSAng1biyqIinN0cbJLQi0xof/oBRAlPseXCHGmAWoG+/5jqxjQi2qSEiE1EiNJaQCaCOFZETmOSUkL1X0dBBMjUeUANXIC2eUALS0n6ABqlQH4EiELMZYTU+Yj69sQ1MAgwsXF4Lmli7IWEbYakRif91skMRSemEdUWUCwOr56ZBPJwY5uOb5sSDARatv4MVw9somi9ODnlYUzEeIM/pd39vzXEhP6ryUm9P/OmRX/0cVgbJgcshg2dSQ3l5E1wdiUiI2CUYALAADS2WTpCAJ0aQAAAABJRU5ErkJggg=="};
  Object.assign(ICON, {"녹슨 단추":[900,"mat"],"이빨":[901,"mat"],"일기 쪽지":[902,"mat"]});
  /* (2026-12-27) 무덤가 장미 화단 (rose.js) — 씨앗(상점)·꽃잎(되팔기) */
  Object.assign(FUNIC, {"백장미 씨앗": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAA4klEQVR4nGNgGAWjYKQDRlwSVUEG/5H5ehYGJBl86cQFFH7bugtY7WIiyVQaABZcEg9efEDlbzhAEwcM3hCAgbq2BoosaKrCr3/whwAuoG4VgFW8uwAi7heWQJQ5QzcEYODkoR0MDAwMDOZ2HgwMDMT7HAaGbgjcPLaBgYGBgWHSvRUMDAwMDHUsP8gyZ+iFQNOtFVR1wNALgTq1CBQ+LETQQwZdHS4wdEJg06oFDAwMmPmcWJ/iAoM/BB48eMDAwMDAoGfmgMKnFhj8IbBo1gKaOmDwhsCDN1/o4oABD4FRAAAttzKziC9J1QAAAABJRU5ErkJggg==", "흑장미 씨앗": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAA30lEQVR4nGNgGAWjYKQDRlwSVUEG/5H5ehYGJBl86cQFFH7bugtY7WIiyVQaABZcEg9efEDlbzhAEwcM3hCAgbq2BoosaKrCr3/whwAu0BQ1Aau4QYAAAwMDA4NfWAJR5gzdEICBMjE5BgYGBoauV48YGBiI9zkMDN0QqFtWwMDAwMDQdGsFhK9WQJY5Qy8EYD6mFhh6IVCnFoHCh4UIesigq8MFhk4IbFq1gIGBATOfE+tTXGDwh8CDBw8YGBgYGPTMHFD41AKDPwQWzVpAUwcM3hB48OYLXRww4CEwCgDD8DF+XV6i1wAAAABJRU5ErkJggg==", "백장미 꽃잎": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAq0lEQVR4nGNgGAWjYBSMdMCIS+LJrdP/GRgYGKQVVPEa8PTBbQYGBgYGGTVTnGbhA0zkaKImIOwAVn4IHjAH0BiwoAvA4h4Ofn+kqQMGXwigA1gqJwT+//rwH588rtwy4CFAtgOuXDrLcOXSWYQAmbllwEMAIw3A4ggjNxACZOaWAQ8BsspvZEBqSA26XECwHKAUoOQULGDohwAuH+roGROlf8BDYBSMglEAAKhjKtY74UnzAAAAAElFTkSuQmCC", "흑장미 꽃잎": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAArUlEQVR4nGNgGAWjYBSMdMCISyJKyuA/AwMDgwKXAF4DHnz7wMDAwMCw7NkFnGbhA0zkaKImIOiAMB4+hjAevoFzAK0BC7oALO5hYNWXTzR1wICHAEbKRQ8BYgG5uWXAQ4BsB1x494DhwrsHcD65uWXAQwAjF8DiiNS0QG5uGXwhAAPElu0GDAz/GRgQqZxUMHhDgFoAOadgA0M/BHD50EBIgSj9Ax4Co2AUjAIAUuIr3MQOhwIAAAAASUVORK5CYII="});
  FUNIC["고양이 사료"] = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAyklEQVR4nGNgGAUjHTASq3BFV8J/UgyOKFtAlNlMpBhKC4DTlVVBBiT5mBBoW3cBq10DHgIsuCQevPhAFwcM3hCAgbwEC4osmLTgBF75AQ8Bkh3gU7aPwadsH9HiVHcAtQHBNIALkONbbGDAQ4BsB1w54MVw5YDXwDmAWoDsNKDjsI0qDhh6IbCly4mqDhg6IXBIrIIodRdOnWJgYGBgyFMgrpwY8BAYdQDRacDuVQdx6hRIc8DgDwFCLRpKweANgQdvvtDFAQMeAgCrLyenEwm+qgAAAABJRU5ErkJggg==";   /* (2026-12-27) 광장 검은 고양이 (fun.js) */
  ICON["고양이 사료"] = [907, "mat"];
  Object.assign(ICON, {"백장미 씨앗":[903,"mat"],"흑장미 씨앗":[904,"mat"],"백장미 꽃잎":[905,"mat"],"흑장미 꽃잎":[906,"mat"]});
  window.__FUNIC = FUNIC;
  /* (2026-12-29) 전설 제작 아이템 그림 · 설명 (서버 _naru/modules/gear.js LEGEND) */
  Object.assign(FUNIC, {"피눈물의 성배": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABRklEQVR42mNkwAGEeYT+M1ARvP3yjhGbOBPDAANGXD5f7eJKVYtC9+zGGhKDJwRgPj+1IwlFwb8dEDfG9s+nyCI9Y34GBgYGhrXn3qGExICHAAsuic6qDQwMDAwMAWwaKD6gNhh8IQDzeXlbAAMDAwPDzYYbKPLxEToofC3TAgYGBgaG45U9DAwMDAwbft1AUbdwxZXBHQI4y4FNXXYMDAwMDB/X/cHqMxiAyc+7fJ2BgYGBQUgda4GHkfoHbxpAB7h8ji6Py+eDPhcwEqoNYWmBEMCV2nHF/eAPAfSQCDYSIslgQj4fOiGAHhJ37qyDlJRhKRT5fOiUA+gA5nP0coFQmT/00wCulhOs9iQ17odeOYAO0EtIv7JDJPUHBn8uwNVKhoEXl+6g8GElJawlBQNmHvP+D826gNw6YPjWhtTuFQ+aEAAAymyI3TmH+UoAAAAASUVORK5CYII=", "밤의 왕관": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABlElEQVR42u2WvUsDQRDFf6cGQVLF1sKIMSBiQAuFtMZKBJGAnWAh2FpIDJhgBImN/4C9jYiNiJBgIaQRjRBERdQokWDjgRAEG8/isuCtl0+Uu0Onup3dmeW9ebcz8NdNaTaw0+3Rvq5fSmpTuVocw4CM+ORwDoDn3C0Ak0vHNMOI5Qy01Yt8ZywEQDidMiCXLd7VB8Dq041WDxP2YaCWqi+uHwHwaa2mNRfItwt3puqqlN96BuQaC6SihsLW1aLOQGBUd+QyhkSnwyMAPJTP8VYy1VA0daTvl/3WMyBqEU6nTGskEIyHpgDI5+8buuBbfsVuGpAd/YNBAC5zGa1aoDjn9fYY/L7egIg3aGAlsQnAWmzR5i+hjEheVzJZG64ONwCRSAKAZDLm0F5QCWEtv9BC9uzc4d2w0f++0Xj7MRBfcJW//FUDPe0TAKjv+3VdtBG9AmA36xQNiIlnPvkKQLC7AMDszAAAH8UDAJa39nRG/IphX46z/1Qs3uzpIc+vXribVe3VDZVa8/9PmzxrWs7Av30C1sabJdIkeP8AAAAASUVORK5CYII=", "성 세라핀의 유골함": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABYUlEQVR42mNgIBEI8wj9F+YR+s9AJcDEMMCAkRSfMzAwMJzakcTAwMDAYOYxD0X+7Zd3jMMzBNB9/uLSHRT5hSuuMDAwMDCsPfeOrBAZemlgU5cdis/jI3RQ1EnoqaCkEUIhMeAhwEKsz+/cWcfAwMDAUB6Wglc9LI0g5Zb/+EJi8KUB9FIO5vNr6yYwMDAwMIg9U2NgYGBg6D60DquB6GkCPZegh8TgCQH0/A4DnVUbqGLRoA0BnLmAWj6HpYm15w4NkXIA5nOYy83iphBl0KlFOSipfsjUhhghUN4WwMDAwMAgZ1AASbXPbjMwMDAwnPlhwsDAwMBw9Mw9FPXcZ9uhLI6h2SJiIVYhus+JBYTSxNAJgXwbSEnmmLAcRTzacIi3inGGQLaXAyQ36JoQ5eNHl89gL1FXzYHQUL6KShBK+2Dga0P0WpBadQCxteLgSQPo7X1a+3zwtohoBQZtqxgAUw+J66O6V7cAAAAASUVORK5CYII=", "시들지 않는 장미": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABZElEQVR42uWWoUsEQRSHv1Obi+JdtRoM2oTToJhsYjNZxGQyiHBYrh2IwT9ALIJgOdQgmA4u6IJgUPDCrUlNni6C5jUcD5xhd3bHNIO/tjtvHvy+997MwH9XyXZDJSgnv7/fvz5KReKz4gacJ6A7Drc2lPXqwSFpRGTfxd48AMs77VRi7hIQB1GrCUDv/BKAbvhoTLgWXqeScLYHhmydRy89Jb4dvwGwPjUJwEQy2F/Ice5eDxStuU7g5PkJgPFgRPkvRPSecL8HdOezjW0Abmr7Ss1FunNbuUdAr7kQOXroGBNJzSUuL97dk1Cm4bg6Z5VId9z6jvHrHMi6/USLw2PGROK46DvBvSkQ57XTFQDuOq9K4FX9FoDR6T6Jz/vY+A7w5hzI7IGl+oxxoxDRJQQbq2eeTkHeNEgPiDZ3F1J7JmxGSq/4+yrOIqOTEGVNhz+3oa1sHTtH4M+qBOXE9tRzksAPdb+podovdj8AAAAASUVORK5CYII=", "달을 삼킨 오르골": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABN0lEQVR42mNkIBII8wj9R+a//fKOkYEKgIlhgAEjsT4/tSOJgYGBgeHFpTsMDAwMDH5lh6gSEgMeAqMOYCE17oddCBCdCzZ12aGIL1xxhYGBgYFh7bl3FOWGoRsC6ABWLqADQiEz+HMBepzHR+hgVR9sJIQij0gjDHjrkMGTBtB9HOZZiVXDoZPbGBgYGBg6t2xiYGBgYNiUY8jAwMDAcPSBLFEWvnh3ESUkBj4EYD5vLl9Iksaps/tIUm+t8BhruTF4QkBCSJ8uFg66NAAvB7JTixgYGBgYLl+6QZGBsFwy9NsDuECM41EGBgYGhrSOjwwMDAwMduZew7RFhMvn5IJZFfzQWnOwhwCuVHzoJHmpHpbvGRjsBmmLCFeLB1cLhxCAtQvQy3yYPUOnPUBuKxeXTwdtOQAAcBR/OA7kGYkAAAAASUVORK5CYII=", "검은 고양이의 은방울 목걸이": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABkUlEQVR42tWWLUzDUBSFv5JJMCAwTEJSsYVMwSQkEBQJAodBLASGQiIQYDFk/GRuQeBAIxZQLYqQIZqAAUsYhj8FRbC7rC/t+hJI9t5x9/W1zTn351wHTQz1D4YAzbcXpzMWqOcSp6GPHsPRZe7dBgAUcy4ANe8RgNGBj8i5ei9NiZ4rkElj/vzaBGBqZhGAyvEpALsby5H7cr5SKkfi8tJC15owrwaEeWnvAoCrkx0ASqtrwqjrB4W5CnlPVcIcBdRql1w2/Dpx/Z5WO/nJ6cj5UbUS2x3mdYEwb+e8pYDuZJN7Db8exnWH+XNAcnV9E/zLDwrjrtlekFFzV8y5YVw/67qc6pKCRkItmesF6mSrHuzTWd1JEO8QiIfYtw9ILkWB4dohANvv35FuUXE+Nw/AWTbbNff2bURbI2MArAc+AHcPTwBsThR/GeYLAHx6lwDcO1+Wb0QqJKezLebt2d5iLt5RlRcUF7VfAWEoHiHxX2GPAjIJVUWSnlujgKN7MWnX03U9+xVI83vdrdk4BX4AkOm3d3sHI8cAAAAASUVORK5CYII=", "성화된 은괴": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAqUlEQVR42mNgGAWjYBSQCD48mPD/w4MJ/6mlnmmgPcRIik8YGBgY+MUcGBgYGBg+vjrAwMDAwCCgUMBIiXqm0TQw6NOAFBfbf0osePbtF147Bm8IwHy+7tgtBgYGBgZztQ8o8idvCeA1eMeOHQwMDAwMs5ry8IbE4AsBdJ+TC2AhAAO4QmLAQ4AF3edpdZOw+oBWYPCkAUrzO7nlwtCrC0bBKBgFo2DYAQCsLUzZJLEcrQAAAABJRU5ErkJggg==", "응고된 달빛": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAjklEQVR42mNgGOmAkVyNUlxs/5H5z779IssspiEXAjCfP31zioGBgYFh5SUFBgYGBoYiJzGyQmLohAAun6MDUkNiwEOAhVoGHTpwgWF45gJi4x49JDY0uRGVFkbTwNAJAUJxTy4YeiVh375XeOOe2NQ/9HMBual++LQHAup2URT3QzcEhl2bcBSMglEwCgDwkT+/ia7j+QAAAABJRU5ErkJggg==", "핏빛 진주": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAmUlEQVR42mNgGAWjYBSMdMBIrEIpLrb/xKh79u0XIykOYBroEGAh1ufr5EwYGBgYGMzPTWNgYGBgOGmUxcDAwMBw7M0rFPU9DI/+kxISgzcESPU5DBgw8EEYXJ+IConBnwZggJDPyQWDPwSI9fGebx+GaQjQyueDJgQIllaw8qCES44oH19g+ERSnTD4Q2DY14ajYBSMglEAAKsANudpFYaDAAAAAElFTkSuQmCC", "불멸의 꽃심": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAhUlEQVR42mNgGAWjYKQDRlI1SHGx/ccn/+zbL5LMZBroEGAh1ee3Hl1CETfTC0JTeec/KSHBNOjTAC6fq8npofAFBFRQ+B8+3CEqTQydNIDu82vXulDEtbTKsIbEoE8Dow4gOQ3AcgOhXDBkQoDocpvYkpDY/D/0QmDY1oajYBSMglEwCgCJ+Sw8UCZu9gAAAABJRU5ErkJggg==", "영원히 피는 장미": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABfElEQVR42uWXsS9DURSHv4pNQ7Srf8BALJIySEwWEZvJgu4GJF2ksTTBYCcWk6XBIDE16aBPJI2Q6KBjTUpDapQa6iTuybuvrwzui992c885eee759xzH/x3xX7qmIwnWt/Xz82XWBh7bdfjHAHbl+qMvdUVwy+1d4AfEfE7254CYG6jaOy7Q0C+9GZnH4Cx9bRhWC3kAaifngPw4N37Bjy8qwBQeG/4kohODXTKvFqrG37FxhMASyPDAGyVrtr2sY/ALvlzAr22Dcm8lNkNFajWfDNqYCjeD8DmF5FF79LNGrASkDMXTeTWAEjPLvvaS8bdyt0uOEpNBva5TdIF2k7fC+4SCEvCJlvmtqnpPgGt6b7BwIA6Y5GeMe5NQ5155ngegHLl0di/yF4DMDDaJvF62wh8B0RvGmoSM9nxwABCREsI5hZO3J6GHV/FQkKfuV7basbLVw276NRAp3tBakMy1LJ1R/RqoNvaCPun5AyBXysZT7RscyMSBD4B0JPBT2iOgpEAAAAASUVORK5CYII="});
  var LGD = { "피눈물의 성배": "마이룸 가구 — 방 꾸미기 [✨ 전설] 칸에서 놓고, 눌러서 하루 한 번 마셔요 (혈액·정신력·이성·포만감 가득)", "달을 삼킨 오르골": "마이룸 가구 — 방 꾸미기 [✨ 전설] 칸에서 놓고, 누르면 연주돼요 (하루 한 번 정신력/이성 +20)",
    "영원히 피는 장미": "마이룸 가구 — 방 꾸미기 [✨ 전설] 칸에서 놓아요", "시들지 않는 장미": "선물 전용 — [🌹 바치기]로 다른 사람에게 주면 그 사람 방에 「영원히 피는 장미」가 피고, 두 사람 모두 칭호 「영원을 맹세한 자」를 받아요",
    "성화된 은괴": "전설 제작 재료", "응고된 달빛": "전설 제작 재료", "핏빛 진주": "전설 제작 재료", "불멸의 꽃심": "전설 제작 재료" };
  function icon(n) {
    if (FUNIC[n]) return "<i class='bg-i' style=\"background:url('" + FUNIC[n] + "') center/contain no-repeat;image-rendering:pixelated\"></i>";
    var o = eo(n); if (o.img) return "<i class='bg-i' style=\"background:url('" + o.img + "') center/contain no-repeat\"></i>";
    var k = ICON[n]; if (!k) return "<i class='bg-i bg-none'>" + esc(String(n).slice(0, 1)) + "</i>";
    var c = k[0] % 16, r = Math.floor(k[0] / 16);
    return "<i class='bg-i' style='background-image:url(" + U + "items_r347.webp);background-size:1600% auto;background-position:" + (c / 15 * 100).toFixed(3) + "% " + (r / 31 * 100).toFixed(3) + "%'></i>";
  }
  function cat(n) { var i = S.info[n]; return (i && i.c) || (ICON[n] && ICON[n][1]) || "shop"; }
  function fxText(fx) { if (!fx) return ""; return Object.keys(fx).filter(function (k) { return fx[k]; }).map(function (k) { return k + " " + (fx[k] > 0 ? "+" : "") + fx[k]; }).join(" · "); }
  /* (2027-01-02) 버그문의 요청: 직업별로 나눠 보기 (속성 이름은 data-bjob — data-job 단추가 보이면 prologue.js 가 첫 편지를 띄운다) — 성직자 전용 · 뱀파이어 전용 · 공용 (S.info[이름].job) */
  var JOBS = [["all", "모두"], ["성직자", "✝ 성직자 전용"], ["뱀파이어", "🩸 뱀파이어 전용"], ["none", "공용"]];
  function jobOf(n) { return (S.info[n] && S.info[n].job) || ""; }
  function jobOk(n) { var j = jobOf(n); return JOB === "all" || (JOB === "none" ? !j : j === JOB); }
  function list() {
    var L = S.items.filter(function (x) { return (CAT === "all" || cat(x.n) === CAT) && jobOk(x.n) && (!Q || shown(x.n).indexOf(Q) >= 0 || x.n.indexOf(Q) >= 0); });
    var price = function (x) { return (S.info[x.n] && S.info[x.n].p) || 0; };
    L.sort(function (a, b) {
      if (SORT === "new" && (NEW[a.n] || NEW[b.n])) return (NEW[b.n] || 0) - (NEW[a.n] || 0);
      if (SORT === "name") return shown(a.n).localeCompare(shown(b.n), "ko");
      if (SORT === "qty") return b.q - a.q || shown(a.n).localeCompare(shown(b.n), "ko");
      if (SORT === "price") return price(b) - price(a) || shown(a.n).localeCompare(shown(b.n), "ko");
      var ca = ORDER[cat(a.n)] == null ? 9 : ORDER[cat(a.n)], cb = ORDER[cat(b.n)] == null ? 9 : ORDER[cat(b.n)];
      return ca - cb || ((ICON[a.n] || [999])[0] - (ICON[b.n] || [999])[0]) || a.n.localeCompare(b.n, "ko");
    });
    return L;
  }

  var css = document.createElement("style");
  css.textContent =
    "#panel.bag-panel{display:block!important;place-items:unset!important;padding:0!important;overflow:auto!important;background:#2a0a10!important;color:#efe3d6}" +
    "#bag-root{display:grid;grid-template-rows:auto 1fr;min-height:100%;font:14px/1.45 'Nanum Myeongjo','HeirofLight',serif}" +
    "#bag-root button{font:inherit;color:inherit;cursor:pointer}" +
    /* ① 위: 고른 물건 · 사용/판매 */
    ".bg-top{display:flex;gap:16px;align-items:center;flex-wrap:wrap;padding:16px 18px;border-bottom:2px solid #5a2a30;background:linear-gradient(#3a1018,#2a0a10);min-height:132px}" +
    ".bg-big{flex:none;width:92px;height:92px;display:grid;place-items:center;background:url(" + U + "slot_sq.png) 0 0/100% 100% no-repeat;image-rendering:pixelated}" +
    ".bg-big .bg-i{width:71.43%;height:71.43%}" +
    ".bg-info{flex:1;min-width:200px;display:grid;gap:3px}.bg-info h3{margin:0;font-size:19px;color:#ffe2a0;font-weight:700}.bg-info .k{font-size:12px;color:#c9a0a8}" +
    ".bg-info .fx{color:#f0d4a5}.bg-info .pr{color:#d6b36a;font-size:13px}.bg-info .no{color:#a8979f;font-size:13px}" +
    ".bg-act{display:grid;gap:8px;justify-items:stretch;min-width:170px}" +
    ".bg-btn{padding:9px 18px;border:2px solid #1a0a0e;font-weight:700!important;letter-spacing:.06em;box-shadow:inset 0 0 0 1px #f0a07088}" +
    ".bg-btn.use{background:#5d7d2c;color:#f2ffd8!important;box-shadow:inset 0 0 0 1px #a7c86a}.bg-btn.sell{background:#a8352a;color:#fff3d6!important}" +
    ".bg-btn:disabled{background:#4a3a40!important;color:#9a8a90!important;box-shadow:none;cursor:not-allowed!important}" +
    ".bg-n{display:flex;gap:4px;align-items:center;justify-content:center;font-size:13px;color:#c9a0a8}.bg-n button{width:26px;height:24px;padding:0;background:#3b1a22;border:1px solid #6b3a44}.bg-n b{min-width:34px;text-align:center;color:#ffe2a0}.bg-n .all{width:auto;padding:0 8px}" +
    ".bg-hint{color:#a8979f;font-size:13px}" +
    /* ② 아래: 보유 아이템 */
    ".bg-bot{display:grid;grid-template-rows:auto auto auto 1fr auto;gap:10px;padding:12px 18px 14px;min-height:0}" +
    ".bg-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.bg-head h2{margin:0;font-size:18px;color:#ffe2a0;letter-spacing:.2em}.bg-gold{margin-left:auto;color:#d6b36a;font-variant-numeric:tabular-nums}" +
    ".bg-head select,.bg-head input{font:13px 'Nanum Myeongjo',serif;color:#efe3d6;background:#1a0a0e;border:1px solid #6b3a44;padding:4px 8px}.bg-head input{width:120px}" +
    ".bg-tabs{display:flex;gap:4px;flex-wrap:wrap}.bg-tabs button{padding:5px 12px;background:#3b1a22;border:1px solid #6b3a44;font-size:13px}.bg-tabs button.on{background:#7a1f33;border-color:#d6b36a;color:#ffe2a0}.bg-tabs small{color:#c9a0a8;margin-left:3px}" +
    /* 칸 줄 맞춤: 게임 화면의 button 모양이 섞이지 않게 모든 칸을 같은 크기로 고정 */
    ".bg-grid{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(58px,1fr))!important;grid-auto-rows:min-content!important;align-content:start!important;align-items:start!important;gap:6px!important}" +
    "#bag-root .bg-cell{all:unset;box-sizing:border-box!important;position:relative!important;display:grid!important;place-items:center!important;width:100%!important;height:auto!important;min-width:0!important;min-height:0!important;aspect-ratio:1/1!important;margin:0!important;padding:0!important;border:0!important;cursor:pointer;background:url(" + U + "slot_sq.png) 0 0/100% 100% no-repeat!important;image-rendering:pixelated}" +
    ".bg-cell .bg-i{width:71.43%;height:71.43%}.bg-cell:hover{filter:brightness(1.12)}.bg-cell.on{outline:2px solid #ffe2a0;outline-offset:1px}" +
    "#bag-root .bg-cell.empty{cursor:default!important;opacity:.55}.bg-cell.empty:hover{filter:none}" +
    ".bg-cell .nw{position:absolute;left:5%;top:4%;font:700 10px/1.3 'Nanum Myeongjo',serif;color:#fff;background:#b8324a;border-radius:3px;padding:0 3px}" +
    ".bg-cell .q{position:absolute;right:6%;bottom:4%;font:700 11px/1 'Nanum Myeongjo',serif;color:#fff;text-shadow:0 1px 0 #000,1px 0 0 #000,-1px 0 0 #000,0 -1px 0 #000}" +
    ".bg-i{display:block;background-repeat:no-repeat;image-rendering:pixelated}.bg-none{display:grid;place-items:center;font:700 16px 'Nanum Myeongjo',serif;color:#ffe2a0;background:#5a2a30}" +
    ".bg-pager{display:flex;align-items:center;justify-content:center;gap:12px;color:#c9a0a8;font-size:13px}.bg-pager button{padding:4px 12px;background:#3b1a22;border:1px solid #6b3a44}.bg-pager button:disabled{opacity:.35;cursor:default}" +
    ".bg-empty{grid-column:1/-1;padding:24px 0;text-align:center;color:#a8979f}" +
    "@media(max-width:700px){.bg-top{padding:12px}.bg-act{min-width:0;width:100%;grid-template-columns:1fr 1fr}.bg-n{grid-column:1/-1}.bg-bot{padding:10px 12px}.bg-grid{grid-template-columns:repeat(auto-fill,minmax(50px,1fr))}}";
  css.textContent += ".cb-j{font-size:9px;font-weight:700;padding:0 4px;border:1px solid;border-radius:2px;line-height:13px;white-space:nowrap;vertical-align:middle;margin-left:5px}.cb-j.jv{color:#fff;background:#7a1622;border-color:#4a0c12}.cb-j.jp{color:#3a2a08;background:#f2e2a8;border-color:#9a7a2a}.cb-j.jc{color:#5a4030;background:#ead2a8;border-color:#a8865e}";
  document.head.appendChild(css);

  /* (2026-12-23) 직업 표시 (제작 책과 같은 모양) */
  function jobTag(j) { j = j || ""; return "<span class='cb-j " + (j === "뱀파이어" ? "jv" : j === "성직자" ? "jp" : "jc") + "' title='" + (j ? j + "만 먹거나 쓸 수 있어요 · 재료·거래는 누구나" : "누구나 먹거나 쓸 수 있어요") + "'>" + (j ? j + " 전용" : "공통") + "</span>"; }
  function top() {
    var x = S.items.filter(function (y) { return y.n === SEL; })[0];
    if (!x) return "<section class='bg-top'><div class='bg-big'></div><div class='bg-info'><h3>가방</h3><span class='bg-hint'>아래 칸에서 물건을 고르면 여기서 쓰거나 팔 수 있어요.</span></div></section>";
    var i = S.info[x.n] || {}, fx = fxText(i.fx), can = !!fx, job = i.job && i.job !== (B().player || {}).job;
    if (N > x.q) N = x.q; if (N < 1) N = 1;
    return "<section class='bg-top'><div class='bg-big'>" + icon(x.n) + "</div><div class='bg-info'><h3>" + esc(shown(x.n)) + jobTag(i.job) + "</h3>" +
      "<span class='k'>" + esc(CATNM[cat(x.n)] || "") + " · 가진 수 " + x.q + "개</span>" +
      (LGD[x.n] ? "<span class='fx'>✨ " + esc(LGD[x.n]) + "</span>" : "") +
      (fx ? "<span class='fx'>＊효과: " + esc(fx) + (i.vf ? " (뱀파이어에겐 맞지 않는 음식 · 포만감 없음)" : "") + "</span>" : (window.LibidoGear && window.LibidoGear.text(x.n) ? "<span class='fx'>＊장비: " + esc(window.LibidoGear.text(x.n)) + "</span><span class='no'>프로필 창의 장비 칸을 눌러 낄 수 있어요.</span>" : "<span class='no'>쓸 수 없는 물건이에요. (제작 재료·열쇠 등)</span>")) +
      "<span class='pr'>" + (i.p ? "되팔기 1개 " + i.p.toLocaleString("ko-KR") + " G" : "팔 수 없는 물건이에요.") + "</span></div>" +
      "<div class='bg-act'>" + (x.n === "시들지 않는 장미" ? "<button type='button' class='bg-btn use' data-lgrose>🌹 바치기</button>" : "<button type='button' class='bg-btn use' data-use" + (can && !job ? "" : " disabled") + ">" + (job ? esc(i.job) + " 전용" : "사용") + "</button>") +
      (i.p ? "<div class='bg-n'><button type='button' data-n='-1'>−</button><b>" + N + "</b><button type='button' data-n='1'>＋</button><button type='button' class='all' data-n='all'>전부</button></div>" : "") +
      "<button type='button' class='bg-btn sell' data-sell" + (i.p ? "" : " disabled") + ">판매" + (i.p ? " (" + (i.p * N).toLocaleString("ko-KR") + " G)" : "") + "</button></div></section>";
  }
  function bottom() {
    var L = list(), pages = Math.max(1, Math.ceil(L.length / PER)); if (PAGE > pages - 1) PAGE = pages - 1;
    var cnt = {}, JL = S.items.filter(function (x) { return jobOk(x.n); }); JL.forEach(function (x) { var c = cat(x.n); cnt[c] = (cnt[c] || 0) + 1; });
    var cells = L.slice(PAGE * PER, PAGE * PER + PER).map(function (x) {
      return "<button type='button' class='bg-cell" + (SEL === x.n ? " on" : "") + "' data-it='" + esc(x.n) + "' title='" + esc(shown(x.n)) + " ×" + x.q + "'>" + icon(x.n) + "<span class='q'>" + x.q + "</span>" + (NEW[x.n] ? "<span class='nw'>새</span>" : "") + "</button>";
    });
    while (cells.length && cells.length < PER) cells.push("<button type='button' class='bg-cell empty' disabled aria-hidden='true' tabindex='-1'></button>");
    return "<section class='bg-bot'><div class='bg-head'><h2>가방</h2>" +
      "<select data-sort aria-label='정렬'>" + SORTS.map(function (s) { return "<option value='" + s[0] + "'" + (s[0] === SORT ? " selected" : "") + ">" + s[1] + "</option>"; }).join("") + "</select>" +
      "<input type='search' data-q placeholder='이름 찾기' value='" + esc(Q) + "' aria-label='이름 찾기'>" +
      "<span class='bg-gold'>가진 골드 " + (S.gold || 0).toLocaleString("ko-KR") + " G</span></div>" +
      "<div class='bg-tabs bg-jobs'>" + JOBS.map(function (c) { var n = S.items.filter(function (x) { var j = jobOf(x.n); return c[0] === "all" || (c[0] === "none" ? !j : j === c[0]); }).length; return "<button type='button' data-bjob='" + c[0] + "' class='" + (JOB === c[0] ? "on" : "") + "'>" + c[1] + "<small>" + n + "</small></button>"; }).join("") + "</div>" +
      "<div class='bg-tabs'>" + CATS.map(function (c) { var n = c[0] === "all" ? JL.length : (cnt[c[0]] || 0); return "<button type='button' data-cat='" + c[0] + "' class='" + (CAT === c[0] ? "on" : "") + "'>" + c[1] + "<small>" + n + "</small></button>"; }).join("") + "</div>" +
      "<div class='bg-grid'>" + (cells.length ? cells.join("") : "<p class='bg-empty'>" + (S.items.length ? (JOB !== "all" ? "이 직업·분류에는 가진 물건이 없어요." : "이 분류에는 가진 물건이 없어요.") : "가방이 비어 있어요. 지도 → 숲에서 탐험하거나 상점에서 사 보세요.") + "</p>") + "</div>" +
      "<div class='bg-pager'><button type='button' data-pg='-1'" + (PAGE ? "" : " disabled") + ">◀ 앞</button><span>" + (PAGE + 1) + " / " + pages + "</span><button type='button' data-pg='1'" + (PAGE < pages - 1 ? "" : " disabled") + ">다음 ▶</button></div></section>";
  }
  function root() { return document.getElementById("bag-root"); }
  function draw() {
    var r = root(); if (!r) return;
    var f = document.activeElement && document.activeElement.matches && document.activeElement.matches("[data-q]");
    r.innerHTML = top() + bottom();
    if (f) { var q = r.querySelector("[data-q]"); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  }
  function load() {
    var b = B(); if (!b.naru) return;
    b.naru.query("craft:bag", { token: b.token }).then(function (r) { S = r || S; markNew(S.items || []); if (SEL && !S.items.some(function (x) { return x.n === SEL; })) SEL = null; draw(); })
      .catch(function (e) { var r = root(); if (r) r.innerHTML = "<p class='bg-empty'>⚠ " + esc((e && e.message) || "가방을 불러오지 못했어요.") + "</p>"; });
  }
  function setGold(g) { S.gold = g; var b = B(); if (b.player) b.player.gold = g; var gv = document.getElementById("goldv"); if (gv) gv.textContent = Number(g).toLocaleString("ko-KR"); }
  function mount(panel) {
    panel.classList.add("bag-panel");
    panel.innerHTML = "<div id='bag-root'><p class='bg-empty'>가방을 여는 중…</p></div>";
    PAGE = 0; N = 1; load();
  }
  /* 가운데 칸에 「(가방 화면 …)」이 쓰이면 가방으로 바꾸고, 다른 화면으로 바뀌면 가방 모양을 뗀다 */
  function watch() {
    var p = document.getElementById("panel"); if (!p) return setTimeout(watch, 500);
    new MutationObserver(function () {
      if (/^\(가방 화면/.test((p.textContent || "").trim()) && !root()) mount(p);
      else if (!root()) p.classList.remove("bag-panel");
    }).observe(p, { childList: true, characterData: true, subtree: true });
    if (/^\(가방 화면/.test((p.textContent || "").trim())) mount(p);
  }
  watch();
  document.addEventListener("click", function (e) {
    var r = root(); if (!r || !e.target.closest || !r.contains(e.target)) return;
    var t = e.target.closest("button"); if (!t) return;
    var b = B();
    if (t.dataset.cat) { CAT = t.dataset.cat; PAGE = 0; draw(); return; }
    if (t.dataset.bjob) { JOB = t.dataset.bjob; PAGE = 0; draw(); return; }
    if (t.dataset.pg) { PAGE = Math.max(0, PAGE + Number(t.dataset.pg)); draw(); return; }
    if (t.dataset.it != null) { SEL = t.dataset.it; N = 1; delete NEW[SEL]; saveNew(); draw(); return; }
    var x = S.items.filter(function (y) { return y.n === SEL; })[0]; if (!x) return;
    if (t.dataset.n) { N = t.dataset.n === "all" ? x.q : Math.max(1, Math.min(x.q, N + Number(t.dataset.n))); draw(); return; }
    if (t.hasAttribute("data-lgrose")) {   /* (2026-12-29) 시들지 않는 장미 바치기 (서버 craftx:legendGift) */
      var who = prompt("시들지 않는 장미를 바칠 사람의 닉네임을 써 주세요.\n(한 번 주면 되돌릴 수 없어요)");
      if (!who || !who.trim()) return;
      t.disabled = true;
      b.naru.mutate("craftx:legendGift", { token: b.token, to: who.trim() }).then(function (res) {
        toast("🌹 " + (res.nick || who) + "님에게 시들지 않는 장미를 바쳤어요. 두 사람 모두 칭호 「영원을 맹세한 자」!");
        S.items = Object.keys(res.bag || {}).map(function (k) { return { n: k, q: res.bag[k] }; }); if (!S.items.some(function (y) { return y.n === SEL; })) SEL = null; draw();
      }).catch(function (er) { toast((er && er.message) || "바치지 못했어요."); draw(); });
      return;
    }
    if (t.hasAttribute("data-use")) {
      t.disabled = true;
      b.naru.mutate("craft:use", { token: b.token, item: x.n }).then(function (res) {
        var p = b.player || {}; Object.keys(res.stats || {}).forEach(function (k) { p[k] = res.stats[k]; });
        var got = Object.keys(res.got || {}).filter(function (k) { return res.got[k]; }).map(function (k) { return k + " " + (res.got[k] > 0 ? "+" : "") + res.got[k]; }).join(" · ");
        toast("「" + shown(x.n) + "」을(를) 썼어요." + (res.cured && res.cured.length ? " [" + res.cured.join("] [") + "] 해제!" : "") + (got ? " " + got : res.cured && res.cured.length ? "" : " (이미 최대치라 바뀐 게 없어요)") + (res.mad ? " (광기: 이성이 0이라 효과가 절반이에요)" : ""));
        S.items = Object.keys(res.bag || {}).map(function (n) { return { n: n, q: res.bag[n] }; }); if (!S.items.some(function (y) { return y.n === SEL; })) SEL = null; draw();
      }).catch(function (er) { toast((er && er.message) || "쓰지 못했어요."); draw(); });
      return;
    }
    if (t.hasAttribute("data-sell")) {
      var i = S.info[x.n] || {}, n = Math.min(N, x.q);
      if (!confirm("「" + shown(x.n) + "」 " + n + "개를 " + (i.p * n).toLocaleString("ko-KR") + " G에 팔까요?")) return;
      t.disabled = true;
      b.naru.mutate("craft:sell", { token: b.token, item: x.n, qty: n }).then(function (res) {
        setGold(res.gold); toast("「" + shown(x.n) + "」 " + res.n + "개를 팔아 " + res.gain.toLocaleString("ko-KR") + " G를 받았어요.");
        S.items = Object.keys(res.bag || {}).map(function (k) { return { n: k, q: res.bag[k] }; }); if (!S.items.some(function (y) { return y.n === SEL; })) SEL = null; N = 1; draw();
      }).catch(function (er) { toast((er && er.message) || "팔지 못했어요."); draw(); });
    }
  });
  document.addEventListener("change", function (e) { var r = root(); if (r && e.target.matches && e.target.matches("#bag-root [data-sort]")) { SORT = e.target.value; PAGE = 0; draw(); } });
  /* 이름 찾기: 한글 조합 중에 다시 그리면 ㅁㅜㄹ 로 쪼개져서, 조합이 끝나고 0.4초 쉬면 그린다 */
  var QT = null, COMP = false;
  function qSoon() {
    clearTimeout(QT);
    QT = setTimeout(function () {
      if (COMP) return qSoon();
      var r = root(), q = r && r.querySelector("[data-q]"); if (!q) return;
      var v = q.value.trim(); if (v === Q) return;
      Q = v; PAGE = 0; draw();
    }, 400);
  }
  function isQ(e) { return root() && e.target.matches && e.target.matches("#bag-root [data-q]"); }
  document.addEventListener("compositionstart", function (e) { if (isQ(e)) COMP = true; });
  document.addEventListener("compositionend", function (e) { if (isQ(e)) { COMP = false; qSoon(); } });
  document.addEventListener("input", function (e) { if (isQ(e) && !e.isComposing) qSoon(); });
  window.LibidoBag = { reload: load, icon: icon, shown: shown };
})();
