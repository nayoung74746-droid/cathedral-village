/* 메인 게시판 더하기 (2026-12-29) — app.html 은 건드리지 않고, 글쓰기 상자와 그려진 글만 고친다.
   ① @이름 자동완성 (game:mailSearch)            ② 임시 저장 (이 기기의 localStorage — 글·댓글 따로)
   ③ 글자 수 표시                                 ④ 함께한 캐릭터 5명까지 (game:post with → 글에 "○○와 함께", 그 사람 종 알림)
   ⑤ 글 모아보기: 전체 · 내 글 · 댓글 단 글 · 나를 부른 글 (game:feedMeta)
   ⑥ 해시태그 누르기: 글의 #장소 · 본문 #태그 → 그 태그 글만      ⑦ 신고 (bug:report → 버그문의 비밀글, 운영진만 봄)
   ⑧ 사진 3장까지 + 붙여넣기 (Ctrl+V) — 두·세 번째 사진은 game:postImg {n:2|3} 로 따로 받는다 (댓글은 1장, 붙여넣기만)
   ⑨ 내용 가리기: ||내용|| → 눌러야 보이는 칸, [가리기] 단추
   쪽 나누기(feedpage.js)는 걸러진 글(.fx-out)을 빼고 센다. */
(function () {
  "use strict";
  var MAXIMG = 3, MAXWITH = 5;
  var meta = null, metaAt = 0, metaBusy = false;
  var filter = "all", tag = null;
  var imgs = [], withSel = [];          /* 글쓰기 상자의 사진 · 함께한 캐릭터 [{member,nick}] */
  var IMG = {};                          /* 'id|n' → 사진 주소 */
  var NICKS = {};                        /* 아는 이름들 (@이름 꾸미기) */
  var reported = {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  function B() { return window.__LIBIDO_BOOT; }
  function myId() { var b = B(); return (meta && meta.me) || (b && b.player && b.player.member) || null; }
  function myNick() { var b = B(); return (b && b.player && b.player.nick) || (function () { try { return localStorage.getItem("nick"); } catch (e) { return ""; } })() || ""; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function josa(n) { var c = String(n || "").charCodeAt(String(n || "").length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? "과" : "와"; }
  function toast(m) {
    var t = document.getElementById("toast");
    if (!t) { t = document.createElement("div"); t.id = "fx-toast"; t.style.cssText = "position:fixed;left:50%;bottom:30px;transform:translateX(-50%);background:#2a1018;border:1px solid #a8823c;color:#f0d9b0;padding:8px 16px;z-index:9999;font-size:13px"; document.body.appendChild(t); t.textContent = m; setTimeout(function () { t.remove(); }, 2200); return; }
    t.textContent = m; t.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove("show"); }, 2800);
  }
  var LS = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  function dkey(k) { return "libido-draft:" + (myId() || "x") + ":" + k; }

  /* ── 모양 ── */
  var st = document.createElement("style");
  st.textContent = [
    ".comp,.cwrite{position:relative}",
    ".fx-tools{display:flex;gap:6px;flex-wrap:wrap;align-items:center}",
    ".fx-tools .btn.fx-sm{padding:6px 10px}",
    ".fx-meta{display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--dim,#8a7f8f);margin-top:4px;min-height:15px}",
    ".fx-cnt.warn{color:#e0a060}.fx-cnt.full{color:#ff6b6b;font-weight:700}.fx-saved{color:#8fb08a}",
    ".fx-restore{display:flex;justify-content:space-between;align-items:center;gap:8px;background:#1a1420;border:1px dashed #6b5a3a;padding:6px 10px;margin-bottom:8px;font-size:12px;color:#d9c9a0}",
    ".fx-restore button{background:none;border:0;color:#d79bb0;cursor:pointer;font:inherit;font-size:12px;text-decoration:underline}",
    ".fx-ac{position:absolute;z-index:60;min-width:200px;background:#1a1220;border:1px solid #8a5a65;box-shadow:0 6px 18px #000a;max-height:220px;overflow:auto}",
    ".fx-ac div{display:flex;gap:8px;align-items:center;padding:6px 10px;cursor:pointer;font-size:13px;color:#eadde1}",
    ".fx-ac div small{color:#8a7f8f;font-size:11px;margin-left:auto}.fx-ac div.on,.fx-ac div:hover{background:#3a1822}",
    ".fx-ac .fx-none{color:#8a7f8f;cursor:default}.fx-ac .fx-none:hover{background:none}",
    ".fx-thumbs{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.fx-thumbs:empty{display:none}",
    ".fx-th{position:relative;width:84px;height:84px;border:1px solid var(--line,#4a2630);background:#07050b}",
    ".fx-th img{width:100%;height:100%;object-fit:cover;border:0;max-height:none;margin:0}",
    ".fx-th button{position:absolute;top:2px;right:2px;width:20px;height:20px;border:0;background:#000b;color:#fff;cursor:pointer;font-size:12px;line-height:20px;padding:0}",
    ".fx-th em{position:absolute;left:2px;bottom:2px;background:#000b;color:#ccc;font-style:normal;font-size:10px;padding:0 4px}",
    ".fx-withrow{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px;font-size:12px;color:var(--gold,#a8823c)}",
    ".fx-wchip{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;border:1px solid #6b4a55;background:#1d1219;color:#e8d5dc;padding:2px 8px;font-size:12px}",
    ".fx-wchip button{border:0;background:none;color:#c98;cursor:pointer;padding:0;font-size:12px}",
    ".fx-wpick{position:relative;display:inline-block}.fx-wpick input{width:160px;background:#07050b;color:var(--ink,#d9d0c4);border:1px solid var(--line,#4a2630);padding:3px 6px;font:inherit;font-size:12px}",
    ".fx-wpick .fx-ac{left:0;top:100%}",
    ".fx-hint{font-size:11px;color:var(--dim,#8a7f8f);margin-top:6px}",
    "#fxbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 12px;border-bottom:1px solid var(--line,#4a2630)}",
    "#fxbar button{border:1px solid #4a3340;background:#120d17;color:#bfa9b4;padding:4px 10px;cursor:pointer;font:inherit;font-size:12px}",
    "#fxbar button.on{background:#3a1018;color:#f0d9b0;border-color:var(--blood,#8c1d2c)}#fxbar button b{font-weight:400;color:#d79bb0;margin-left:3px}",
    "#fxtag{display:flex;align-items:center;gap:8px;padding:6px 12px;background:#1a1220;border-bottom:1px solid var(--line,#4a2630);font-size:12px;color:#d9b86a}",
    "#fxtag:empty{display:none}#fxtag button{margin-left:auto;background:none;border:1px solid #5a4220;color:#d9b86a;cursor:pointer;font:inherit;font-size:11px;padding:1px 8px}",
    ".post.fx-out{display:none!important}",
    ".fx-empty{color:var(--dim,#8a7f8f);text-align:center;margin:30px 0}",
    ".fx-with{font-size:12px;color:#c9a8b6;margin-top:2px}.fx-with b{color:#e8c9d4;font-weight:400;border-bottom:1px dotted #8a5967}",
    ".fx-tag,.ploc.fx-tag{cursor:pointer}.fx-tag{color:#d9b86a}.fx-tag:hover{text-decoration:underline;filter:brightness(1.2)}",
    ".fx-ment{color:#d79bb0;font-weight:700}.fx-ment.me{background:#4a1626;padding:0 3px}",
    ".fx-spoil{background:#2b2230;color:transparent;border:1px dashed #6b5a6b;padding:0 4px;cursor:pointer;user-select:none;border-radius:2px}",
    ".fx-spoil::before{content:'🔒 ';color:#9c8aa0;font-size:11px}.fx-spoil:hover{background:#3a2d40}",
    ".fx-spoil.open{background:#1d1620;color:inherit;border-style:solid;cursor:text;user-select:auto}.fx-spoil.open::before{content:''}",
    ".fx-spoil *{visibility:hidden}.fx-spoil.open *{visibility:visible}",
    ".fx-grid{display:grid;gap:4px;margin-top:6px;max-width:560px}",
    ".fx-grid.n2{grid-template-columns:1fr 1fr}.fx-grid.n3{grid-template-columns:2fr 1fr;grid-template-rows:1fr 1fr}",
    ".fx-grid img.pimg{width:100%;height:100%;object-fit:cover;max-height:none;display:block;margin:0;aspect-ratio:1}",
    ".fx-grid.n3 img.pimg:first-child{grid-row:1/3;aspect-ratio:auto}.fx-grid.n3 img.pimg:not(:first-child){aspect-ratio:4/3}",
    ".fx-grid .fx-wait{display:grid;place-items:center;background:#120d17;border:1px solid var(--line,#4a2630);color:#8a7f8f;font-size:11px;aspect-ratio:1}",
    ".fx-rep{margin-left:auto;align-self:flex-start;background:none;border:1px solid #4a3340;color:#a8929f;cursor:pointer;font:inherit;font-size:11px;padding:2px 8px}.fx-rep:hover{color:#f0d9b0;border-color:#8a5a65}.fx-rep.done{opacity:.5;cursor:default}",
    ".fx-menu{position:fixed;z-index:9000;background:#1a1220;border:1px solid #8a5a65;box-shadow:0 6px 18px #000a;min-width:140px}",
    ".fx-menu div{padding:8px 14px;cursor:pointer;font-size:13px;color:#eadde1}.fx-menu div:hover{background:#3a1822}",
    ".fx-menu .tt{font-size:11px;color:#8a7f8f;cursor:default;border-bottom:1px solid #3a2a34}.fx-menu .tt:hover{background:none}",
    ".fx-rpbg{position:fixed;inset:0;background:#000a;z-index:9001;display:grid;place-items:center}",
    ".fx-rpm{width:min(380px,92vw);background:linear-gradient(#1a121f,#0f0b14);border:1px solid #8a5a65;box-shadow:0 0 24px #000;padding:16px;color:#eadde1}",
    ".fx-rpm h4{margin:0 0 10px;color:var(--gold,#a8823c);font-size:15px}.fx-rpm label{display:block;padding:5px 0;font-size:13px;cursor:pointer}",
    ".fx-rpm textarea{width:100%;height:70px;margin-top:6px;background:#07050b;color:var(--ink,#d9d0c4);border:1px solid var(--line,#4a2630);padding:6px;font:inherit;font-size:12px;resize:none;box-sizing:border-box}",
    ".fx-rpm .q{font-size:12px;color:#8a7f8f;border-left:2px solid #674052;padding:4px 8px;margin-bottom:10px;background:#120d17;max-height:60px;overflow:hidden}",
    "#fx-guide{position:fixed;z-index:9500;width:min(300px,86vw);background:#e9d7b0 linear-gradient(#efe0bd,#dcc497);color:#3a2014;border:2px solid #6b3f22;box-shadow:0 0 0 2px #2a140b,0 8px 24px #000a;font-size:12px;line-height:1.55}",
    "#fx-guide header{display:flex;align-items:center;gap:6px;padding:4px 10px;background:#6b1d24;color:#ffe2a0}#fx-guide header b{flex:1;font-size:13px}#fx-guide header small{font-size:10px;opacity:.85}",
    "#fx-guide p{margin:0;padding:8px 10px 4px}#fx-guide p b{color:#6b1d24}",
    "#fx-guide .bt{display:flex;justify-content:space-between;padding:4px 10px 8px}",
    "#fx-guide .bt button{font:inherit;font-size:12px;cursor:pointer;padding:3px 10px;border:1px solid #6b3f22}#fx-guide .sk{background:none;color:#7a5030}#fx-guide .nx{background:#6b1d24;color:#ffe2a0}",
    "#fx-guide .tip{position:absolute;top:-9px;width:14px;height:14px;background:#6b1d24;transform:rotate(45deg);border-left:2px solid #6b3f22;border-top:2px solid #6b3f22}",
    "#fx-guide.up .tip{top:auto;bottom:-9px;background:#dcc497;border:0;border-right:2px solid #6b3f22;border-bottom:2px solid #6b3f22}",
    ".fx-glow{animation:fxglow 1.1s ease-in-out infinite!important;position:relative;z-index:2}@keyframes fxglow{50%{box-shadow:0 0 0 3px #ffe2a0,0 0 18px 4px #ffcc66}}",
    "#fx-guide-again{color:#b8a2b0}",
    ".fx-rpm .row{display:flex;justify-content:space-between;margin-top:10px}"
  ].join("\n");
  (document.head || document.documentElement).appendChild(st);

  /* ── 서버 ── */
  function loadMeta(force) {
    var b = B(); if (!b || !b.naru || metaBusy) return;
    if (!force && meta && Date.now() - metaAt < 60000) return;
    metaBusy = true;
    b.naru.query("game:feedMeta", { token: b.token }).then(function (m) {
      meta = m || null; metaAt = Date.now();
      if (meta) for (var id in meta.p) (meta.p[id].w || []).forEach(function (o) { NICKS[o.nick] = 1; });
      decorate();
    }).catch(function () {}).then(function () { metaBusy = false; });
  }
  function hook() {
    var b = B();
    if (!b || !b.naru) return setTimeout(hook, 300);
    if (b.naru.__fx) return;
    var mut = b.naru.mutate.bind(b.naru);
    b.naru.mutate = function (name, args) {
      if (name === "game:post" && args) {
        args = Object.assign({}, args);
        args.img = imgs[0] || null; args.img2 = imgs[1] || null; args.img3 = imgs[2] || null;
        args.with = withSel.map(function (o) { return o.member; });
        if (!String(args.text || "").trim() && !args.img) return Promise.reject(new Error("내용이나 사진을 넣어 주세요."));
        /* (2027-01-02) 나루가 한 번에 받는 요청은 64KB 까지 — 사진 여러 장이면 합쳐서 그 안으로 다시 줄인다 (예전에는 2~3장이면 올라가지 않았다) */
        var room = 58000 - new Blob([JSON.stringify(String(args.text || "")) + JSON.stringify(args.with)]).size;
        var keep = imgs.slice();
        return fitAll(keep, room).then(function (fit) {
          keep = fit; args.img = fit[0] || null; args.img2 = fit[1] || null; args.img3 = fit[2] || null;
          return mut(name, args);
        }).then(function (r) {
          if (r && r.id != null) {
            if (keep[1]) IMG[r.id + "|2"] = keep[1];
            if (keep[2]) IMG[r.id + "|3"] = keep[2];
            if (meta) meta.p[r.id] = { a: myId(), w: r.with || [], n: r.n || 0 };
            var who = (r.with || []).map(function (o) { return o.nick; });
            if (who.length) setTimeout(function () { toast(who.join(", ") + "님에게 함께한 캐릭터 알림이 가요."); }, 600);
          }
          imgs = []; withSel = []; LS.del(dkey("post")); drawThumbs(); drawWith(false);
          var ta = $("#ftext"); if (ta) setTimeout(function () { ta.dispatchEvent(new Event("fx-reset")); }, 0);
          loadMeta(true);
          return r;
        });
      }
      if (name === "game:comment" && args) {
        var pid = args.postId;
        return mut(name, args).then(function (r) { LS.del(dkey("c" + pid)); loadMeta(true); return r; });
      }
      if (name === "game:delPost") return mut(name, args).then(function (r) { loadMeta(true); return r; });
      return mut(name, args);
    };
    b.naru.__fx = 1;
    (b.members || []).forEach(function (m) { if (m && m.nick) NICKS[m.nick] = 1; });
    loadMeta(true);
  }

  /* (2027-01-02) 사진들의 글자 수 합이 room 을 넘으면 한 장씩 같은 몫으로 다시 줄인다 */
  function shrinkTo(u, max) {
    return new Promise(function (ok) {
      if (!u || u.length <= max) return ok(u);
      var im = new Image();
      im.onload = function () {
        var k = 1, c = document.createElement("canvas"), x = c.getContext("2d"), out = u;
        for (var pass = 0; pass < 10 && out.length > max; pass++) {
          c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
          x.fillStyle = "#17101f"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
          out = c.toDataURL("image/jpeg", Math.max(.4, .72 - pass * .05)); k *= .85;
        }
        ok(out);
      };
      im.onerror = function () { ok(u); };
      im.src = u;
    });
  }
  function fitAll(list, room) {
    var n = list.filter(Boolean).length, tot = list.reduce(function (a, u) { return a + (u ? u.length : 0); }, 0);
    if (!n || tot <= room) return Promise.resolve(list);
    var each = Math.floor(room / n);
    return Promise.all(list.map(function (u) { return shrinkTo(u, each); }));
  }
  /* ── 사진 줄이기 (app.html readImg 와 같은 규칙: 900px · 60,000자 안) ── */
  function readImg(f, cb) {
    if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      var im = new Image();
      im.onload = function () {
        var k = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement("canvas"), x = c.getContext("2d"), u = "";
        for (var pass = 0; pass < 4; pass++) {
          c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
          x.fillStyle = "#17101f"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
          u = c.toDataURL("image/jpeg", [.78, .68, .58, .48][pass]); if (u.length < 48000) break; k *= .82;
        }
        if (u.length >= 60000) { toast("사진 용량이 큽니다. 더 작은 사진을 선택해 주세요."); return; }
        cb(u);
      };
      im.onerror = function () { toast("사진을 읽을 수 없습니다."); };
      im.src = r.result;
    };
    r.readAsDataURL(f);
  }
  function imageFiles(list) { return [].slice.call(list || []).filter(function (f) { return /^image\/(png|jpeg|webp|gif)$/.test(f.type); }); }
  function addImgs(files) {
    var fs = imageFiles(files), room = MAXIMG - imgs.length;
    if (!fs.length) return;
    if (room <= 0) { toast("사진은 " + MAXIMG + "장까지예요."); return; }
    if (fs.length > room) toast("사진은 " + MAXIMG + "장까지예요. " + room + "장만 넣었어요.");
    fs.slice(0, room).forEach(function (f) { readImg(f, function (u) { if (imgs.length < MAXIMG) { imgs.push(u); drawThumbs(); } }); });
  }
  /* 첫 사진은 원래 화면(app.html)의 #fimg 에도 넣어 둔다 — 사진만 있는 글도 [게시]가 눌리게 */
  function mirrorFirst() {
    var fi = $("#fimg"); if (!fi || !imgs[0]) return;
    try {
      var bin = atob(imgs[0].split(",")[1]), a = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
      var dt = new DataTransfer(); dt.items.add(new File([a], "photo.jpg", { type: "image/jpeg" }));
      fi.files = dt.files; fi.dispatchEvent(new Event("change"));
    } catch (e) {}
  }
  function drawThumbs() {
    var box = $("#fx-thumbs"); if (!box) return;
    box.innerHTML = imgs.map(function (u, i) { return "<div class='fx-th'><img src='" + u + "' alt=''><button type='button' data-fxrm='" + i + "' title='빼기'>✕</button><em>" + (i + 1) + "</em></div>"; }).join("");
    var n = $("#fx-imgn"); if (n) n.textContent = imgs.length + "/" + MAXIMG;
    var fp = $("#fprev"); if (fp) fp.style.display = "none";
    mirrorFirst();
  }

  /* ── 글자 수 · 임시 저장 ── */
  function counter(ta, el) {
    var n = ta.value.length, max = Number(ta.maxLength) > 0 ? Number(ta.maxLength) : 1000;
    el.textContent = n + " / " + max;
    el.className = "fx-cnt" + (n >= max ? " full" : n >= max * 0.9 ? " warn" : "");
  }
  function bindDraft(ta, key, cntEl, savedEl, restoreEl, label) {
    var saved = LS.get(dkey(key));
    if (saved && !ta.value) {
      ta.value = saved;
      if (restoreEl) {
        restoreEl.innerHTML = "<div class='fx-restore'>✎ 쓰다 만 " + label + "을 불러왔어요. <button type='button'>지우고 새로 쓰기</button></div>";
        restoreEl.querySelector("button").onclick = function () { ta.value = ""; LS.del(dkey(key)); restoreEl.innerHTML = ""; counter(ta, cntEl); savedEl.textContent = ""; };
      }
    }
    counter(ta, cntEl);
    ta.addEventListener("input", function () {
      counter(ta, cntEl);
      if (ta.value.trim()) { LS.set(dkey(key), ta.value); savedEl.textContent = "✓ 임시 저장됨"; }
      else { LS.del(dkey(key)); savedEl.textContent = ""; }
    });
    ta.addEventListener("fx-reset", function () { counter(ta, cntEl); savedEl.textContent = ""; if (restoreEl) restoreEl.innerHTML = ""; });
  }

  /* ── 이름 찾기 (game:mailSearch — 나를 뺀 10명) ── */
  var SQ = {};
  function search(q, cb) {
    var b = B(); q = String(q || "").trim();
    if (!q || !b) return cb([]);
    if (SQ[q]) return cb(SQ[q]);
    b.naru.query("game:mailSearch", { token: b.token, q: q }).then(function (r) { SQ[q] = r || []; (r || []).forEach(function (m) { NICKS[m.nick] = 1; }); cb(SQ[q]); }).catch(function () { cb([]); });
  }
  function rowHtml(list, sel) {
    if (!list.length) return "<div class='fx-none'>맞는 이름이 없어요</div>";
    return list.map(function (m, i) { return "<div class='" + (i === sel ? "on" : "") + "' data-i='" + i + "'>" + esc(m.nick) + "<small>" + esc(m.job || "") + "</small></div>"; }).join("");
  }

  /* ── ① @이름 자동완성 ── */
  function bindMention(ta) {
    if (ta.__fxm) return; ta.__fxm = 1;
    var box = document.createElement("div"); box.className = "fx-ac"; box.hidden = true; ta.parentNode.appendChild(box);
    var list = [], sel = 0, start = -1, t = null, seq = 0;
    function close() { box.hidden = true; start = -1; }
    function pick(m) {
      var v = ta.value, c = ta.selectionStart;
      ta.value = v.slice(0, start) + "@" + m.nick + " " + v.slice(c);
      var p = start + m.nick.length + 2; ta.setSelectionRange(p, p); close();
      ta.dispatchEvent(new Event("input")); ta.focus();
    }
    function show() {
      box.innerHTML = rowHtml(list, sel); box.hidden = false;
      var lines = ta.value.slice(0, ta.selectionStart).split("\n").length;
      box.style.left = (ta.offsetLeft + 10) + "px";
      box.style.top = (ta.offsetTop + Math.min(ta.offsetHeight, 14 + lines * 20)) + "px";
    }
    box.addEventListener("mousedown", function (e) { var d = e.target.closest("[data-i]"); if (d) { e.preventDefault(); pick(list[Number(d.dataset.i)]); } });
    ta.addEventListener("input", function () {
      var c = ta.selectionStart, m = /(^|\s)@([0-9A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ_]{0,12})$/.exec(ta.value.slice(0, c));
      if (!m) return close();
      start = c - m[2].length - 1;
      if (!m[2]) { list = []; box.innerHTML = "<div class='fx-none'>이름을 이어서 쳐 주세요</div>"; box.hidden = false; show(); box.innerHTML = "<div class='fx-none'>이름을 이어서 쳐 주세요</div>"; return; }
      clearTimeout(t); var my = ++seq;
      t = setTimeout(function () { search(m[2], function (r) { if (my !== seq || start < 0) return; list = r.slice(0, 8); sel = 0; show(); }); }, 180);
    });
    ta.addEventListener("keydown", function (e) {
      if (box.hidden || !list.length) { if (e.key === "Escape") close(); return; }
      if (e.key === "ArrowDown") { e.preventDefault(); sel = (sel + 1) % list.length; show(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); sel = (sel + list.length - 1) % list.length; show(); }
      else if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); e.stopPropagation(); pick(list[sel]); }
      else if (e.key === "Escape") close();
    });
    ta.addEventListener("blur", function () { setTimeout(close, 150); });
  }

  /* ── ⑨ 가리기 단추 ── */
  function wrapSpoil(ta) {
    var a = ta.selectionStart, b = ta.selectionEnd, v = ta.value;
    if (a === b) { ta.value = v.slice(0, a) + "||가릴 내용||" + v.slice(b); ta.focus(); ta.setSelectionRange(a + 2, a + 7); }
    else { ta.value = v.slice(0, a) + "||" + v.slice(a, b) + "||" + v.slice(b); ta.focus(); ta.setSelectionRange(a, b + 4); }
    ta.dispatchEvent(new Event("input"));
  }

  /* ── ④ 함께한 캐릭터 ── */
  function drawWith(picking) {
    var w = $("#fx-with"); if (!w) return;
    w.hidden = !withSel.length && !picking;
    w.innerHTML = "🕯 함께: " + withSel.map(function (o, i) { return "<span class='fx-wchip'>" + esc(o.nick) + "<button type='button' data-wx='" + i + "' title='빼기'>✕</button></span>"; }).join("") +
      (withSel.length < MAXWITH ? "<span class='fx-wpick'><input id='fx-wq' placeholder='이름 검색 (" + MAXWITH + "명까지)' autocomplete='off' maxlength='12'><div class='fx-ac' id='fx-wac' hidden></div></span>" : "");
    $$("[data-wx]", w).forEach(function (b) { b.onclick = function () { withSel.splice(Number(b.dataset.wx), 1); drawWith(true); }; });
    var q = $("#fx-wq"); if (!q) return;
    var ac = $("#fx-wac"), list = [], t = null;
    function upd() {
      clearTimeout(t);
      var v = q.value.trim();
      if (!v) { ac.innerHTML = "<div class='fx-none'>이름을 쳐 주세요</div>"; ac.hidden = false; list = []; return; }
      t = setTimeout(function () { search(v, function (r) { list = r.filter(function (m) { return !withSel.some(function (o) { return o.member === m.member; }); }).slice(0, 8); ac.innerHTML = rowHtml(list, 0); ac.hidden = false; }); }, 180);
    }
    q.onfocus = upd; q.oninput = upd; q.onblur = function () { setTimeout(function () { ac.hidden = true; }, 160); };
    q.onkeydown = function (e) { if (e.key === "Enter") { e.preventDefault(); if (list[0]) { withSel.push({ member: list[0].member, nick: list[0].nick }); drawWith(true); } } };
    ac.onmousedown = function (e) { var d = e.target.closest("[data-i]"); if (d) { e.preventDefault(); var m = list[Number(d.dataset.i)]; withSel.push({ member: m.member, nick: m.nick }); NICKS[m.nick] = 1; drawWith(true); } };
    if (picking) q.focus();
  }


  /* ── 처음 설명 (2026-12-29) — 글상자를 처음 누르면 [사진첨부] → [함께한 캐릭터] → [가리기] 를 한 번씩 가리킨다
     계정마다 한 번 (이 기기 localStorage) · 안내 줄의 [설명 다시 보기] 로 언제든 다시 */
  var GUIDE = [
    ["#fimgb", "📷 사진첨부", "한 글에 사진을 <b>3장</b>까지 올릴 수 있어요.<br>복사한 그림은 입력칸에 바로 <b>붙여넣기(Ctrl+V)</b>해도 돼요. 올린 사진은 ✕로 뺄 수 있어요."],
    ["#fx-wb", "🕯 함께한 캐릭터", "같이 역할극한 캐릭터를 <b>5명</b>까지 골라요.<br>글에 「○○와 함께」가 붙고, 고른 사람에게 <b>종 알림</b>이 가요."],
    ["#fx-sb", "🔒 가리기", "숨길 부분을 마우스로 고르고 누르면 <b>||내용||</b>으로 감싸져요.<br>읽는 사람이 <b>눌러야</b> 보여요. 스포일러나 속마음에 써 보세요."]
  ];
  var gi = -1, gEl = null;
  function gKey() { return "libido-guide-compose:" + (myId() || "x"); }
  function guideEnd() {
    gi = -1; LS.set(gKey(), "1");
    if (gEl) gEl.classList.remove("qol-glow", "fx-glow"); gEl = null;
    var g = $("#fx-guide"); if (g) g.remove();
    removeEventListener("scroll", guidePlace, true); removeEventListener("resize", guidePlace);
  }
  function guidePlace() {
    var g = $("#fx-guide"); if (!g || !gEl) return;
    var r = gEl.getBoundingClientRect(), w = g.offsetWidth, h = g.offsetHeight;
    var left = Math.max(8, Math.min(r.left + r.width / 2 - 28, innerWidth - w - 8)), top = r.bottom + 12;
    var up = top + h > innerHeight - 8;
    if (up) top = Math.max(8, r.top - h - 12);
    g.style.left = left + "px"; g.style.top = top + "px";
    g.classList.toggle("up", up);
    var tip = g.querySelector(".tip"); if (tip) tip.style.left = Math.max(12, Math.min(w - 24, r.left + r.width / 2 - left - 7)) + "px";
  }
  function guideShow(i) {
    if (gEl) gEl.classList.remove("qol-glow", "fx-glow");
    var s = GUIDE[i], el = s && $(s[0]);
    if (!el) return guideEnd();
    gi = i; gEl = el; el.classList.add("fx-glow");
    var g = $("#fx-guide");
    if (!g) {
      g = document.createElement("div"); g.id = "fx-guide"; document.body.appendChild(g);
      g.addEventListener("click", function (e) {
        if (e.target.closest(".nx")) { if (gi < GUIDE.length - 1) guideShow(gi + 1); else guideEnd(); }
        else if (e.target.closest(".sk")) guideEnd();
      });
      addEventListener("scroll", guidePlace, true); addEventListener("resize", guidePlace);
    }
    g.innerHTML = "<i class='tip'></i><header><b>" + s[1] + "</b><small>로제타의 팁 · " + (i + 1) + "/" + GUIDE.length + "</small></header>" +
      "<p>" + s[2] + "</p><div class='bt'><button type='button' class='sk'>건너뛰기</button><button type='button' class='nx'>" + (i < GUIDE.length - 1 ? "다음 ▶" : "알겠어요") + "</button></div>";
    if (el.scrollIntoView) { var r = el.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight - 140) el.scrollIntoView({ block: "center" }); }
    guidePlace(); setTimeout(guidePlace, 50);
  }
  function guideStart(force) {
    if (gi >= 0) return;
    if (!force && LS.get(gKey())) return;
    if (!myId()) return;
    guideShow(0);
  }

  /* ── 글쓰기 상자 꾸미기 ── */
  function setupComposer() {
    var ta = $("#ftext"), fimgb = $("#fimgb"), comp = ta && ta.closest(".comp");
    if (!ta || !fimgb || !comp) return setTimeout(setupComposer, 300);
    if (comp.__fx) return; comp.__fx = 1;
    var rs = document.createElement("div"); rs.id = "fx-frestore"; ta.parentNode.insertBefore(rs, ta);
    var meta1 = document.createElement("div"); meta1.className = "fx-meta"; meta1.innerHTML = "<span class='fx-saved'></span><span class='fx-cnt'></span>";
    var fprev = $("#fprev"), after = fprev || ta;
    after.parentNode.insertBefore(meta1, after.nextSibling);
    var wrow = document.createElement("div"); wrow.className = "fx-withrow"; wrow.id = "fx-with"; wrow.hidden = true;
    meta1.parentNode.insertBefore(wrow, meta1.nextSibling);
    var th = document.createElement("div"); th.className = "fx-thumbs"; th.id = "fx-thumbs";
    wrow.parentNode.insertBefore(th, wrow.nextSibling);
    /* 단추: [사진첨부 0/3] [함께한 캐릭터] [가리기] */
    var tools = document.createElement("span"); tools.className = "fx-tools";
    fimgb.parentNode.insertBefore(tools, fimgb); tools.appendChild(fimgb);
    fimgb.innerHTML = "사진첨부 <span id='fx-imgn'>0/" + MAXIMG + "</span>";
    var wb = document.createElement("button"); wb.type = "button"; wb.id = "fx-wb"; wb.className = "btn fx-sm"; wb.textContent = "함께한 캐릭터"; tools.appendChild(wb);
    var sb = document.createElement("button"); sb.type = "button"; sb.id = "fx-sb"; sb.className = "btn fx-sm"; sb.textContent = "가리기"; sb.title = "고른 부분을 ||…|| 로 감싸서, 누르기 전엔 안 보이게"; tools.appendChild(sb);
    var hint = document.createElement("div"); hint.className = "fx-hint"; hint.innerHTML = "사진은 " + MAXIMG + "장까지 · 복사한 그림은 입력칸에 붙여넣기(Ctrl+V) · @이름 · #태그 · ||가릴 내용|| · <a href='#' id='fx-guide-again'>설명 다시 보기</a>";
    hint.querySelector("#fx-guide-again").onclick = function (e) { e.preventDefault(); guideEnd(); LS.del(gKey()); guideStart(true); };
    tools.parentNode.parentNode.insertBefore(hint, tools.parentNode.nextSibling);
    ta.placeholder = "새로운 소식을 남겨보세요. (@이름 · #태그 · ||가릴 내용||)";
    var fin = document.createElement("input"); fin.type = "file"; fin.accept = "image/png,image/jpeg,image/webp"; fin.multiple = true; fin.hidden = true; comp.appendChild(fin);
    fin.onchange = function () { addImgs(fin.files); fin.value = ""; };
    /* 원래 사진첨부(#fimg 한 장)를 가로채서 여러 장 고르기로 */
    document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("#fimgb")) { e.preventDefault(); e.stopPropagation(); if (imgs.length >= MAXIMG) toast("사진은 " + MAXIMG + "장까지예요."); else fin.click(); } }, true);
    wb.onclick = function () { drawWith(true); };
    sb.onclick = function () { wrapSpoil(ta); };
    th.addEventListener("click", function (e) { var b = e.target.closest("[data-fxrm]"); if (b) { imgs.splice(Number(b.dataset.fxrm), 1); drawThumbs(); } });
    ta.addEventListener("paste", function (e) { var f = imageFiles(e.clipboardData && e.clipboardData.files); if (f.length) { e.preventDefault(); addImgs(f); toast("붙여넣은 사진을 넣었어요."); } });
    ta.addEventListener("focus", function () { setTimeout(function () { guideStart(false); }, 250); });
    bindDraft(ta, "post", meta1.querySelector(".fx-cnt"), meta1.querySelector(".fx-saved"), rs, "글");
    bindMention(ta);
    /* 글 모아보기 줄 · 태그 줄 (정렬 줄 위) */
    var sbar = $(".sbar", comp.parentNode);
    var bar = document.createElement("div"); bar.id = "fxbar";
    var tg = document.createElement("div"); tg.id = "fxtag";
    if (sbar) { sbar.parentNode.insertBefore(bar, sbar); sbar.parentNode.insertBefore(tg, sbar); }
    drawBar();
  }

  /* ── ⑤ 글 모아보기 · ⑥ 태그 ── */
  var FILTERS = [["all", "전체"], ["mine", "내 글"], ["cm", "댓글 단 글"], ["call", "나를 부른 글"]];
  function postId(el) { var t = el.querySelector(".ctoggle[data-post]"); return t ? Number(t.dataset.post) : null; }
  function author(id) { return meta && meta.p[id] ? meta.p[id].a : null; }
  function match(id, f) {
    if (f === "all" || !meta) return true;
    if (f === "mine") return author(id) === meta.me;
    if (f === "cm") return author(id) !== meta.me && meta.cm.indexOf(id) >= 0;
    if (f === "call") return meta.call.indexOf(id) >= 0;
    return true;
  }
  function tagsOf(el) {
    var o = {}, l = el.querySelector(".ploc");
    if (l) o[l.textContent.replace(/^#/, "").trim()] = 1;
    var pt = el.querySelector(".pt");
    if (pt) String(pt.textContent).replace(/#([0-9A-Za-z가-힣_]{1,20})/g, function (m, t) { o[t] = 1; });
    return o;
  }
  function drawBar() {
    var bar = $("#fxbar"); if (!bar) return;
    var ids = $$("#plist > .post").map(postId).filter(function (x) { return x != null; });
    bar.innerHTML = FILTERS.map(function (f) {
      var n = f[0] === "all" || !meta ? "" : "<b>" + ids.filter(function (id) { return match(id, f[0]); }).length + "</b>";
      return "<button type='button' class='" + (filter === f[0] ? "on" : "") + "' data-fxf='" + f[0] + "'>" + f[1] + n + "</button>";
    }).join("");
    var tg = $("#fxtag");
    if (tg) tg.innerHTML = tag ? "🏷 <b>#" + esc(tag) + "</b> 태그가 붙은 글만 보는 중<button type='button' id='fx-tagx'>✕ 태그 풀기</button>" : "";
  }
  function applyFilter() {
    var list = $("#plist"); if (!list) return;
    var shown = 0;
    $$("#plist > .post").forEach(function (el) {
      var id = postId(el), ok = id == null || (match(id, filter) && (!tag || tagsOf(el)[tag]));
      el.classList.toggle("fx-out", !ok); if (ok) shown++;
    });
    var em = $("#fx-empty", list);
    if (!shown && (filter !== "all" || tag) && $$("#plist > .post").length) { if (!em) { em = document.createElement("p"); em.id = "fx-empty"; em.className = "fx-empty"; list.appendChild(em); } em.textContent = "여기에 해당하는 글이 없어요."; }
    else if (em) em.remove();
    drawBar();
    if (window.LibidoFeedPage && window.LibidoFeedPage.apply) window.LibidoFeedPage.apply();
  }

  /* ── 본문 꾸미기: ||가리기|| · #태그 · @이름 ── */
  function deco(s) {
    s = s.replace(/(^|[^&\w])#([0-9A-Za-z가-힣_]{1,20})/g, function (m, pre, t) { return pre + "<span class='fx-tag' data-fxtag='" + t + "'>#" + t + "</span>"; });
    var me = myNick();
    return s.replace(/@([0-9A-Za-z가-힣_]{1,12})/g, function (m, n) {
      var hit = "";
      for (var k = n.length; k > 0; k--) { var c = n.slice(0, k); if (NICKS[c] || c === me) { hit = c; break; } }
      if (!hit) return m;
      return "<span class='fx-ment" + (hit === me ? " me" : "") + "'>@" + esc(hit) + "</span>" + n.slice(hit.length);
    });
  }
  function fmt(text) {
    return esc(text).split(/(\|\|[\s\S]+?\|\|)/g).map(function (part) {
      if (/^\|\|[\s\S]+\|\|$/.test(part)) return "<span class='fx-spoil' title='눌러서 보기'>" + deco(part.slice(2, -2)) + "</span>";
      return deco(part);
    }).join("");
  }
  function fmtBox(el) {
    if (!el || el.__fx) return; el.__fx = 1;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    /* 가리기 ||…|| 가 한 덩어리 글자 안에 있을 때만 (이름 꾸미기 같은 것이 사이에 끼면 그대로) */
    nodes.forEach(function (t) {
      var s = t.nodeValue;
      if (!/\|\||#|@/.test(s)) return;
      var h = fmt(s); if (h === esc(s)) return;
      var span = document.createElement("span"); span.innerHTML = h;
      var frag = document.createDocumentFragment(); while (span.firstChild) frag.appendChild(span.firstChild);
      t.parentNode.replaceChild(frag, t);
    });
  }

  /* ── 사진 2·3 ── */
  function getImg(id, n, cb) {
    var k = id + "|" + n; if (IMG[k] !== undefined) return cb(IMG[k]);
    var b = B(); if (!b) return;
    b.naru.query("game:postImg", { token: b.token, id: id, n: n }).then(function (r) { IMG[k] = (r && r.img) || null; cb(IMG[k]); }).catch(function () {});
  }
  function photos(el, id) {
    var m = meta && meta.p[id]; if (!m || !m.n || el.querySelector(".fx-grid") || el.querySelector(".etext")) return;
    var first = el.querySelector("img.pimg"), anchor = first || el.querySelector(".pt");
    if (!anchor) return;
    var g = document.createElement("div"); g.className = "fx-grid n" + (m.n + (first ? 1 : 0));
    anchor.parentNode.insertBefore(g, anchor.nextSibling);
    if (first) g.appendChild(first);
    for (var k = 2; k <= m.n + 1; k++) (function (k) {
      var ph = document.createElement("div"); ph.className = "fx-wait"; ph.textContent = "사진 불러오는 중…"; g.appendChild(ph);
      getImg(id, k, function (u) { if (!u) { ph.remove(); return; } var im = document.createElement("img"); im.className = "pimg"; im.alt = ""; im.src = u; if (ph.parentNode) ph.parentNode.replaceChild(im, ph); });
    })(k);
  }

  /* ── 댓글 상자 ── */
  function setupComment(box) {
    if (box.__fx) return; box.__fx = 1;
    var ta = box.querySelector(".cinput"), pid = Number(box.dataset.post);
    if (!ta || !pid) return;
    var m = document.createElement("div"); m.className = "fx-meta"; m.innerHTML = "<span class='fx-saved'></span><span class='fx-cnt'></span>";
    ta.parentNode.insertBefore(m, ta.nextSibling);
    bindDraft(ta, "c" + pid, m.querySelector(".fx-cnt"), m.querySelector(".fx-saved"), null, "답글");
    bindMention(ta);
    var tools = box.querySelector(".crow > span");
    if (tools) { var sb = document.createElement("button"); sb.type = "button"; sb.className = "btn"; sb.textContent = "가리기"; sb.title = "고른 부분을 ||…|| 로 감싸기"; sb.onclick = function () { wrapSpoil(ta); }; var pic = tools.querySelector(".cimgbtn"); tools.insertBefore(sb, pic ? pic.nextSibling : null); tools.insertBefore(document.createTextNode(" "), sb); }
    /* 붙여넣기 — 원래 [사진 첨부] 단추로 이 글을 고르고 #cimg 에 그 사진을 넣는다 (파일 창은 열지 않음) */
    ta.addEventListener("paste", function (e) {
      var f = imageFiles(e.clipboardData && e.clipboardData.files); if (!f.length) return;
      e.preventDefault();
      var pic = box.querySelector(".cimgbtn"), ci = document.getElementById("cimg"); if (!pic || !ci) return;
      var keep = ci.click; ci.click = function () {}; try { pic.click(); } finally { ci.click = keep; }
      try { var dt = new DataTransfer(); dt.items.add(f[0]); ci.files = dt.files; ci.dispatchEvent(new Event("change")); toast("붙여넣은 사진을 넣었어요."); } catch (x) {}
    });
  }

  /* ── ⑦ 신고 ── */
  function report(id, el) {
    var who = (el.querySelector(".ph b") || {}).textContent || "", txt = ((el.querySelector(".pt") || {}).textContent || "").slice(0, 80);
    var bg = document.createElement("div"); bg.className = "fx-rpbg";
    bg.innerHTML = "<div class='fx-rpm'><h4>🚩 글 신고</h4><div class='q'><b>" + esc(who) + "</b> · " + esc(txt) + "</div>" +
      ["욕설·비방", "도배·광고", "불쾌한 내용 (수위)", "개인정보 노출", "기타"].map(function (r, i) { return "<label><input type='radio' name='fxrr' value='" + r + "'" + (i ? "" : " checked") + "> " + r + "</label>"; }).join("") +
      "<textarea maxlength='300' placeholder='운영진에게 남길 말 (선택)'></textarea><p class='fx-hint'>신고는 운영진에게만 전달되고, 글쓴이에게는 알려지지 않아요.</p>" +
      "<div class='row'><button type='button' class='btn' data-x>취소</button><button type='button' class='btn' data-ok>신고하기</button></div></div>";
    document.body.appendChild(bg);
    bg.onclick = function (e) {
      if (e.target === bg || e.target.closest("[data-x]")) { bg.remove(); return; }
      var ok = e.target.closest("[data-ok]"); if (!ok) return;
      var b = B(); ok.disabled = true;
      b.naru.mutate("bug:report", { token: b.token, postId: id, reason: (bg.querySelector("input[name=fxrr]:checked") || {}).value, memo: bg.querySelector("textarea").value })
        .then(function () { reported[id] = 1; bg.remove(); markRep(id); toast("운영진에게 신고했어요."); })
        .catch(function (x) { ok.disabled = false; if (x && x.code === "CONFLICT") { reported[id] = 1; bg.remove(); markRep(id); } toast((x && x.message) || "신고하지 못했어요."); });
    };
  }
  function markRep(id) { $$(".post[data-fxid='" + id + "'] .fx-rep").forEach(function (b) { b.textContent = "신고함"; b.classList.add("done"); }); }
  function menu(e, id, el) {
    var old = $(".fx-menu"); if (old) old.remove();
    var m = document.createElement("div"); m.className = "fx-menu";
    m.innerHTML = "<div class='tt'>이 글</div><div data-r>" + (reported[id] ? "🚩 이미 신고했어요" : "🚩 신고") + "</div>";
    var r = e.target.getBoundingClientRect();
    m.style.left = Math.max(8, Math.min(r.left - 110, innerWidth - 160)) + "px"; m.style.top = (r.bottom + 4) + "px";
    document.body.appendChild(m);
    m.onclick = function (ev) { if (ev.target.closest("[data-r]")) { m.remove(); if (!reported[id]) report(id, el); } };
    setTimeout(function () { document.addEventListener("click", function () { m.remove(); }, { once: true }); }, 0);
  }

  /* ── 글 꾸미기 (그려질 때마다) ── */
  var busy = false;
  function decorate() {
    var list = $("#plist"); if (!list || busy) return;
    busy = true;
    try {
      $$("#plist > .post").forEach(function (el) {
        var id = postId(el); if (id == null) return;
        el.dataset.fxid = id;
        var lo = el.querySelector(".ploc"); if (lo && !lo.dataset.fxtag) { lo.classList.add("fx-tag"); lo.dataset.fxtag = lo.textContent.replace(/^#/, "").trim(); }
        $$(".ph b, .chead b", el).forEach(function (b) { if (b.textContent) NICKS[b.textContent.trim()] = 1; });
        fmtBox(el.querySelector(".pt"));
        $$(".ctext", el).forEach(fmtBox);
        var m = meta && meta.p[id];
        if (m && m.w && m.w.length && !el.querySelector(".fx-with")) {
          var pd = el.querySelector(".ph .pd");
          if (pd) { var w = document.createElement("div"); w.className = "fx-with"; w.innerHTML = "🕯 " + m.w.map(function (o) { return "<b>" + esc(o.nick) + "</b>"; }).join(", ") + josa(m.w[m.w.length - 1].nick) + " 함께"; pd.parentNode.insertBefore(w, pd); }
        }
        photos(el, id);
        if (meta && m && m.a !== meta.me && !el.querySelector(".fx-rep") && !el.querySelector(".pdel")) {
          var ph = el.querySelector(".ph");
          if (ph) { var b = document.createElement("button"); b.type = "button"; b.className = "fx-rep" + (reported[id] ? " done" : ""); b.title = "운영진에게 이 글 신고"; b.textContent = reported[id] ? "신고함" : "신고"; ph.appendChild(b); }
        }
        $$(".cwrite", el).forEach(setupComment);
      });
      applyFilter();
    } finally { busy = false; }
    loadMeta(false);
  }

  /* ── 누르기 ── */
  document.addEventListener("click", function (e) {
    var t = e.target; if (!t.closest) return;
    var sp = t.closest(".fx-spoil"); if (sp && !sp.classList.contains("open")) { sp.classList.add("open"); e.stopPropagation(); return; }
    var tg = t.closest("[data-fxtag]"); if (tg && t.closest("#plist")) { tag = tg.dataset.fxtag; applyFilter(); if (window.LibidoFeedPage && window.LibidoFeedPage.apply) window.LibidoFeedPage.apply(true); var bar = $("#fxbar"); if (bar && bar.scrollIntoView) bar.scrollIntoView({ block: "start", behavior: "smooth" }); return; }
    if (t.closest("#fx-tagx")) { tag = null; applyFilter(); if (window.LibidoFeedPage && window.LibidoFeedPage.apply) window.LibidoFeedPage.apply(true); return; }
    var f = t.closest("[data-fxf]"); if (f) { filter = f.dataset.fxf; if (filter !== "all") loadMeta(true); applyFilter(); if (window.LibidoFeedPage && window.LibidoFeedPage.apply) window.LibidoFeedPage.apply(true); return; }
    var rp = t.closest(".fx-rep"); if (rp) { e.stopPropagation(); var el = rp.closest(".post"), pid = Number(el.dataset.fxid); if (reported[pid]) toast("이미 신고한 글이에요."); else report(pid, el); return; }
  }, true);

  window.LibidoFeedPlus = { reset: function () { filter = "all"; tag = null; applyFilter(); }, refresh: function () { loadMeta(true); } };

  function init() {
    var list = $("#plist");
    if (!list) return setTimeout(init, 300);
    new MutationObserver(function () { decorate(); }).observe(list, { childList: true });
    setupComposer(); hook(); decorate();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
