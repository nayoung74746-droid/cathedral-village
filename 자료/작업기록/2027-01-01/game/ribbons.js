/* 왼쪽 프로필 카드 뒤에서 튀어나온 책갈피 리본 2개 (UI books & more.png 의 리본을 눕힌 모양)
   ① 제작 (pixel-atlas-117052-spiral-potion-bottle) → 제작 책 (craft.js)
   ② 칭호 및 도감 (금빛 십자가 icon_codex.png) → 같은 책의 [칭호] 쪽
   (가방은 오른쪽 메뉴 [가방]과 겹쳐서 뺐다)
   - 두 리본 크기 같음 · 커서를 대면 왼쪽으로 조금 길어져 "꺼내지는" 느낌
   - 위치: 운영진 [UI 위치] 콘솔의 「프로필 옆 리본」으로 옮기기·크기 조절 (넓은 화면에서만 보임) */
(function () {
  "use strict";
  var IMG = "/game/ui/rib/", ICO = "/assets/ui/";
  var R = [
    { k: "craft", c: "red", ico: ICO + "pixel-atlas-117052-spiral-potion-bottle.png", label: "제작" },
    { k: "codex", c: "navy", ico: IMG + "icon_codex.png", label: "칭호 및 도감" }
  ];
  var css = document.createElement("style");
  css.textContent =
    ".wrap>.col:first-child{position:relative}.wrap>.col:first-child>:not(#lrib){position:relative;z-index:1}" +
    "#lrib{position:absolute;right:calc(100% - 26px);top:46px;width:0;height:0;z-index:0;pointer-events:none}" +
    "#lrib button{position:absolute;right:0;width:86px;height:40px;padding:0;border:0;cursor:pointer;pointer-events:auto;background:url(" + IMG + "rib_red.png) left center/160px 40px no-repeat;image-rendering:pixelated;transition:width .16s ease-out;filter:drop-shadow(0 3px 0 #0008)}" +
    "#lrib button.navy{background-image:url(" + IMG + "rib_navy.png)}" +
    "#lrib button:hover,#lrib button:focus-visible{width:102px;outline:none;filter:drop-shadow(0 3px 0 #0008) brightness(1.12)}" +
    "#lrib button i{position:absolute;left:30px;top:6px;width:28px;height:28px;background:center/contain no-repeat;image-rendering:pixelated;transition:left .16s ease-out}" +
    "#lrib button:hover i,#lrib button:focus-visible i{left:34px}" +
    "#lrib .r0{top:0}#lrib .r1{top:72px}" +
    "@media(max-width:1000px){#lrib{display:none}}" +
    /* (2027-01-02) 좁은 화면(폭 1340 미만): 리본이 화면 밖(왼쪽)으로 밀려 안 보이던 것 — 카드 왼쪽 테두리 위에 작은 책갈피로 (사진은 안 가림) */
    "#lrib.lrib-in{z-index:3}#lrib.lrib-in button{width:44px;background-position:right center}#lrib.lrib-in button i{left:10px;top:7px;width:26px;height:26px}#lrib.lrib-in button:hover,#lrib.lrib-in button:focus-visible{width:50px}#lrib.lrib-in button:hover i,#lrib.lrib-in button:focus-visible i{left:12px}";
  document.head.appendChild(css);
  function toast(m) { var t = document.getElementById("toast"); if (!t) return; t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove("show"); }, 2400); }
  /* 제작 책(craft.js)이 아직 안 불러와졌으면 (브라우저가 예전 불러오기 파일을 쓰는 경우) 여기서 직접 불러와서 연다 */
  var loading = null;
  function needCraft() {
    if (window.LibidoCraft) return Promise.resolve(window.LibidoCraft);
    if (!loading) loading = new Promise(function (ok, no) { var s = document.createElement("script"); s.src = "/game/craft.js?v=" + Date.now(); s.onload = function () { window.LibidoCraft ? ok(window.LibidoCraft) : no(); }; s.onerror = no; document.head.appendChild(s); });
    loading.catch(function () { loading = null; });
    return loading;
  }
  function act(k) {
    needCraft().then(function (C) { if (k === "craft") C.open(); else C.titles(); })
      .catch(function () { toast("제작 책을 불러오지 못했어요. 새로고침(Ctrl+Shift+R) 뒤 다시 눌러 주세요."); });
  }
  function boot() {
    var col = document.querySelector(".wrap>.col:first-child"); if (!col) return setTimeout(boot, 400);
    if (document.getElementById("lrib")) return;
    var box = document.createElement("div"); box.id = "lrib";
    box.innerHTML = R.map(function (r, i) { return "<button type='button' class='r" + i + (r.c === "navy" ? " navy" : "") + "' data-rib='" + r.k + "' aria-label='" + r.label + "'><i style=\"background-image:url('" + r.ico + "')\"></i></button>"; }).join("");
    col.insertBefore(box, col.firstChild); /* 카드보다 먼저 → 카드 뒤에 그려짐 */
    box.addEventListener("click", function (e) { var b = e.target.closest("[data-rib]"); if (b) act(b.dataset.rib); });
  }
  boot();
  /* (2027-01-02) 리본이 화면 왼쪽 밖으로 나가면 — 넓은 화면은 페이지 왼쪽에 자리를 만들고, 좁은 화면은 카드 위 작은 책갈피 (lrib-in) */
  var padded = 0;
  function room() {
    var box = document.getElementById("lrib"), W = document.querySelector(".wrap"); if (!box || !W) return;
    if (padded) { W.style.paddingLeft = ""; padded = 0; }
    box.classList.remove("lrib-in"); box.style.right = "";
    var b0 = box.querySelector("button"); if (!b0 || getComputedStyle(box).display === "none") return;
    var left = b0.getBoundingClientRect().left; if (left >= 4) return;
    if (innerWidth >= 1340) { W.style.paddingLeft = (parseFloat(getComputedStyle(W).paddingLeft) + 4 - left) + "px"; padded = 1; }
    else { box.classList.add("lrib-in"); box.style.right = (box.parentElement.getBoundingClientRect().width - 40) + "px"; }
  }
  var rT = null; addEventListener("resize", function () { clearTimeout(rT); rT = setTimeout(room, 150); });
  [500, 1500, 3000, 6000, 12000].forEach(function (t) { setTimeout(room, t); });
  /* 왼쪽 칸(leftui)이 나중에 카드를 새로 만들며 칸을 바꿔도 리본이 다시 붙게 */
  var n = 0, iv = setInterval(function () { if (!document.getElementById("lrib")) boot(); if (++n > 30) clearInterval(iv); }, 1000);
})();
