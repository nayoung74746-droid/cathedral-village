// 맵과 충돌 규칙: 서버와 브라우저가 함께 쓰는 파일
(function (root) {
  const TILE = 16, COLS = 20, ROWS = 15;
  const SPEED = 64; // 초당 픽셀

  // # 벽  w 창문  . 돌바닥  , 잔디  = 길  ~ 분수  T 나무  f 꽃
  // r 붉은 카펫  b 장의자  A 제단  c 촛대  k 기도대  D 문
  const MAPS = {
    plaza: {
      name: '광장',
      rows: [
        '####################',
        '#########DD#########',
        ',,,,,,,,,==,,,,,,,,,',
        ',T,,f,,,,==,,,,f,,T,',
        ',,,,,,,,,==,,,,,,,,,',
        ',,,,,,,======,,,,,,,',
        '=======~~~~~~=======',
        '=======~~~~~~=======',
        ',,,,,,,======,,,,,,,',
        ',,f,,,,,,==,,,,,,f,,',
        ',T,,,,,,,==,,,,,,,T,',
        ',,,,,,,,,==,,,,,,,,,',
        ',,,f,,,,,==,,,,,f,,,',
        ',T,,,,,,,==,,,,,,,T,',
        'TTTTTTTTTTTTTTTTTTTT',
      ],
      doors: [{ tiles: [[9, 1], [10, 1]], to: 'cathedral', spawn: [10, 12.6] }],
      spawn: [10, 10.5],
    },
    cathedral: {
      name: '성당',
      rows: [
        '##w####w####w####w##',
        '#c......AAAA......c#',
        '#.......rrrr.......#',
        '#.bbbbb.rrrr.bbbbb.#',
        '#.......rrrr.......#',
        '#.bbbbb.rrrr.bbbbb.#',
        '#.......rrrr.......#',
        '#.bbbbb.rrrr.bbbbb.D',
        '#.......rrrr.......D',
        '#.bbbbb.rrrr.bbbbb.#',
        '#.......rrrr.......#',
        '#.bbbbb.rrrr.bbbbb.#',
        '#.......rrrr.......#',
        '#c.......rr.......c#',
        '#########DD#########',
      ],
      doors: [
        { tiles: [[9, 14], [10, 14]], to: 'plaza', spawn: [10, 2.8] },
        { tiles: [[19, 7], [19, 8]], to: 'chapel', spawn: [5.2, 8.2] },
      ],
      spawn: [10, 12.6],
    },
    chapel: {
      name: '기도실',
      rows: [
        '####################',
        '####################',
        '####w###cAAc###w####',
        '####..c......c..####',
        '####............####',
        '####..kk.kk.kk..####',
        '####............####',
        '###D............####',
        '###D............####',
        '####..kk.kk.kk..####',
        '####............####',
        '####.f........f.####',
        '####################',
        '####################',
        '####################',
      ],
      doors: [{ tiles: [[3, 7], [3, 8]], to: 'cathedral', spawn: [18, 8.2] }],
      spawn: [10, 10.5],
    },
  };

  const SOLID = new Set(['#', 'w', '~', 'T', 'b', 'A', 'c', 'k']);

  function tileAt(map, px, py) {
    const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return '#';
    return MAPS[map].rows[ty][tx];
  }

  // 발밑 상자(가로 10, 세로 5)가 막힌 칸에 닿지 않으면 설 수 있음
  function canStand(map, x, y) {
    if (!MAPS[map]) return false;
    const pts = [[x - 5, y - 5], [x + 5, y - 5], [x - 5, y], [x + 5, y]];
    return pts.every(([px, py]) => !SOLID.has(tileAt(map, px, py)));
  }

  function doorAt(map, x, y) {
    const tx = Math.floor(x / TILE), ty = Math.floor((y - 2) / TILE);
    for (const d of MAPS[map].doors)
      if (d.tiles.some(([a, b]) => a === tx && b === ty)) return d;
    return null;
  }

  const api = { TILE, COLS, ROWS, SPEED, MAPS, SOLID, tileAt, canStand, doorAt };
  if (typeof module !== 'undefined') module.exports = api;
  else root.WORLD = api;
})(this);
