/* (2026-12-31) 메뉴를 누를 때 빈 창(「불러오는 중…」)이 0.6초쯤 보였다가 내용이 찰나에 뜨던 것 (Claude)
   원인: 가방·관계도·우편함·상점 등을 열 때마다 서버에 다시 물어보고(한 번에 약 0.57초) 답이 올 때까지 빈 창.
   고침: 그 메뉴들이 읽는 몇 가지 조회만, 마지막 답을 기억해 두었다가 다음에 열 때 바로 보여 주고 뒤에서 새로 받아 둔다.
     · 무엇이든 바뀌는 행동(사기·팔기·쓰기·보내기 등 모든 mutate, 문서 저장)을 하면 기억을 다 지운다 → 내 행동 뒤에 옛 내용이 보이지 않는다
     · 3분이 지난 기억은 쓰지 않는다 · 1분마다 가는 접속 신호만은 기억을 지우지 않는다
     · 처음 들어온 뒤 잠깐 쉬었다가 상점·가방·관계도·우편함 내용을 미리 받아 둔다 (첫 클릭도 바로 뜨게)
   서버 도구(naru SDK)가 쓰는 fetch 에서 sdk.naru.pub 요청만 본다.
   끄기: 주소에 ?fq=0 · 되돌리기: avatar.js 목록에서 fastq.js 를 빼면 된다 */
(function () {
  "use strict";
  if (/[?&]fq=0/.test(location.search) || window.__fq) return; window.__fq = 1;
  var LIST = { "craft:bag": 1, "market:state": 1, "quest:list": 1, "quest:wanted": 1, "rel:chart": 1, "rel:profile": 1, "plus:state": 1, "game:bag": 1, "mail:gifts": 1, "grave:state": 1, "craft:state": 1, "church:avatars": 1, "story:nodes": 1, "game:mailList": 1 };
  var DOCS = /\/api\/data\/v1\/444\/maplayout\/(npcs)$/;   /* 운영진이 가끔 고치는 설정 문서 */
  /* 위 내용을 바꾸지 않는 자동 신호 (접속 신호 · 들어올 때 이름/동기화 정리 · 쉬기 회복) — 이것들은 기억을 지우지 않는다 */
  var KEEP = { "vitals:beat": 1, "vitals:rest": 1, "church:funSync": 1, "gear:namefix": 1 };
  var TTL = 180000, C = {}, gen = 0, F = window.fetch.bind(window), BCT = "application/x-ndjson";
  var BASE = "https://sdk.naru.pub/api/data/v1/444/";
  function args(a) { var r = {}; for (var k in (a || {})) if (k !== "token") r[k] = a[k]; return r; }
  function hit(k) { var c = C[k]; return c && Date.now() - c.t < TTL ? c.b : null; }
  function put(k, g, body) { if (g !== gen || !body || body.indexOf('"error"') >= 0) return false; var old = C[k]; C[k] = { b: body, t: Date.now() }; return !!old && old.b !== body; }
  /* 기억해 둔 내용을 보여 준 뒤 새로 받은 답이 달라졌으면 (다른 사람이 보낸 편지·친구 신청 등) 그 창을 조용히 다시 그린다.
     우편함·관계도만 — 글을 쓰는 중이면 건드리지 않는다. 다시 그릴 때는 방금 받은 새 기억이 쓰이므로 빈 창이 보이지 않는다 */
  function redraw(names) {
    setTimeout(function () {
      var pn = document.getElementById("panel"); if (!pn || pn.hidden) return;
      var ae = document.activeElement; if (ae && pn.contains(ae) && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) return;
      if (names.indexOf("game:mailList") >= 0 && pn.classList.contains("mail-panel")) {
        var mb = document.querySelector('.mbtn[data-m="우편함"]'); if (mb && mb.classList.contains("on")) { mb.classList.remove("on"); mb.click(); }
      } else if (names.indexOf("rel:chart") >= 0 && pn.classList.contains("rel-panel") && !document.querySelector(".rl-ov") && window.LibidoRel) window.LibidoRel.open();
    }, 0);
  }
  window.fetch = function (input, init) {
    try {
      var url = typeof input === "string" ? input : (input && input.url) || "", meth = ((init && init.method) || (input && input.method) || "GET").toUpperCase();
      if (url.indexOf(BASE) !== 0) return F(input, init);
      var path = url.slice(BASE.length).split("?")[0], g = gen;
      if (meth === "GET") {
        if (!DOCS.test(url.split("?")[0])) return F(input, init);
        var dk = "G|" + path, dc = hit(dk), df = F(input, init).then(function (r) { if (r.ok) r.clone().text().then(function (t) { put(dk, g, t); }); return r; });
        if (dc) { df.catch(function () {}); return Promise.resolve(new Response(dc, { status: 200, headers: { "content-type": "application/json" } })); }
        return df;
      }
      if (!/^_quer/.test(path)) { var nm = decodeURIComponent(path.replace(/^_mutate\//, "")); if (!KEEP[nm]) { gen++; C = {}; } return F(input, init); }   /* mutate·문서 저장 → 기억 지우기 */
      if (!init || typeof init.body !== "string") return F(input, init);
      var o = JSON.parse(init.body), calls = o.calls ? o.calls : [{ name: decodeURIComponent(path.replace(/^_query\//, "")), args: o.args }];
      if (!calls.every(function (c) { return LIST[c.name]; })) return F(input, init);
      var keys = calls.map(function (c) { return c.name + "|" + JSON.stringify(args(c.args)); }), got = keys.map(hit), served = got.every(Boolean);
      var fresh = F(input, init).then(function (r) {
        if (r.ok) { if (o.calls) BCT = r.headers.get("content-type") || BCT; r.clone().text().then(function (t) {
          var ch = false;
          if (!o.calls) ch = put(keys[0], g, t);
          else t.split("\n").forEach(function (ln) { if (!ln.trim()) return; try { var x = JSON.parse(ln); if (x.status === 200 && put(keys[x.i], g, JSON.stringify(x.body))) ch = true; } catch (e) {} });
          if (ch && served) redraw(calls.map(function (c) { return c.name; }));
        }); }
        return r;
      });
      if (served) {
        fresh.catch(function () {});
        var text = o.calls ? got.map(function (b, i) { return '{"i":' + i + ',"status":200,"body":' + b + "}"; }).join("\n") + "\n" : got[0];
        return Promise.resolve(new Response(text, { status: 200, headers: { "content-type": o.calls ? BCT : "application/json" } }));
      }
      return fresh;
    } catch (e) { return F(input, init); }
  };
  /* 미리 받아 두기 — 게임 화면이 준비되고 잠깐 뒤 (서버 도구로 물어서 위 기억에 들어가게) */
  (function wait() { var b = window.__LIBIDO_BOOT; if (b && b.naru && b.token) setTimeout(function () { warm(b); }, 8000); else setTimeout(wait, 300); })();
  function warm(b) {
    var q = [["market:state", {}], ["craft:bag", {}], ["rel:chart", {}], ["plus:state", { people: 1 }], ["game:bag", {}], ["game:mailList", { folder: "received" }], ["mail:gifts", {}], ["story:nodes", {}]];
    setTimeout(function () { window.fetch(BASE + "maplayout/npcs").catch(function () {}); }, 2500);
    q.forEach(function (x, i) { setTimeout(function () { var a = x[0] === "story:nodes" ? {} : Object.assign({ token: b.token }, x[1]); try { b.naru.query(x[0], a).catch(function () {}); } catch (e) {} }, i * 350); });
  }
})();
