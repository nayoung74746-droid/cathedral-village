# 리비도 숲 탐험 지도 다시 그리기 (448x352, 게임에서 2배로 그림)
# nb3-pixel-craft 장면 규칙: 한 그림 칸 = 한 픽셀, 외곽선 1px 짙은 색(검정 아님), 재질마다 3~4 톤, 글씨·사람 없음
import math, random, sys
import numpy as np
from PIL import Image

W, H = 448, 352
rng = random.Random(7)
np.random.seed(7)

FP = {"gate": [96, 636], "s1": [200, 564], "s2": [320, 624], "mire": [444, 524], "s3": [332, 444], "quarantine": [488, 392], "s4": [196, 412], "s5": [100, 304], "s6": [232, 248],
      "chapel": [376, 200], "s7": [256, 104], "ossuary": [110, 150], "s8": [424, 80], "s9": [540, 176], "s10": [660, 88], "s11": [792, 192], "s12": [652, 308], "catacomb": [700, 452], "s13": [792, 412], "heart": [600, 572]}
ORDER = "gate,s1,s2,mire,s3,quarantine,s4,s5,s6,chapel,s7,ossuary,s8,s9,s10,s11,s12,catacomb,s13,heart".split(",")
P = {k: (v[0] / 2, v[1] / 2) for k, v in FP.items()}

def hx(s): s = s.lstrip('#'); return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))
img = np.zeros((H, W, 3), np.uint8)
yy, xx = np.mgrid[0:H, 0:W]

# ---------- 지역 (부드러운 경계 + 잡음) ----------
def noise(scale, seed):
    r = np.random.RandomState(seed)
    g = r.rand(H // scale + 3, W // scale + 3)
    from scipy.ndimage import zoom
    z = zoom(g, scale, order=3)[:H, :W]
    return (z - z.min()) / (z.max() - z.min())
n1 = noise(24, 1); n2 = noise(9, 2); n3 = noise(4, 3)
def blob(cx, cy, rx, ry):
    return 1 - np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)

grave = np.maximum(blob(120, 70, 150, 90), blob(200, 110, 70, 55)) + (n1 - .5) * .5
crim = np.maximum(blob(320, 300, 120, 80), blob(360, 250, 50, 40)) + (n1 - .5) * .45
mist = np.maximum(np.maximum(blob(205, 245, 75, 45), blob(165, 222, 40, 30)), blob(150, 172, 62, 26)) + (n2 - .5) * .4
fen = blob(400, 210, 34, 22) + (n2 - .5) * .4

# 풀숲 바닥: 짙은 초록 3톤 + 디더
G = [hx('#0f2219'), hx('#152c20'), hx('#1b3626'), hx('#22412d')]
S = [hx('#1d1b22'), hx('#25222b'), hx('#2e2a35'), hx('#38333f')]   # 묘역 돌바닥
C = [hx('#1f0a10'), hx('#2c0e17'), hx('#3a121e'), hx('#481726')]  # 붉은 숲
M = [hx('#1c2b2e'), hx('#24373a'), hx('#2d4447')]                 # 늪 땅
bayer = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
B = bayer[yy % 4, xx % 4]
def tone(pal, v):
    k = np.clip((v * (len(pal) - 1) + B - .5).round().astype(int), 0, len(pal) - 1)
    return np.array(pal, np.uint8)[k]
base = .35 * n2 + .45 * n3 + .2 * n1
img[:] = tone(G, base)
for mask, pal in [(mist > 0, M), (fen > 0, M), (grave > 0, S), (crim > 0, C)]:
    img[mask] = tone(pal, base)[mask]
# 경계에 한 칸 짙은 테
def edge(mask, col):
    m = mask.copy(); e = m & ~(np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1))
    img[e] = col
edge(grave > 0, hx('#201b26')); edge(crim > 0, hx('#1e0810'))

# 풀 포기 · 돌 부스러기 (바닥 질감)
for _ in range(2600):
    x, y = rng.randrange(1, W - 2), rng.randrange(1, H - 1)
    if crim[y, x] > 0: c1 = hx('#5a1a2a')
    elif grave[y, x] > 0: c1 = hx('#403a48')
    else: c1 = hx('#2c5236') if rng.random() < .7 else hx('#36603e')
    img[y, x] = c1; img[y - 1, x - 1] = c1; img[y - 1, x + 1] = c1
# ---------- 강 ----------
def catmull(pts, n=24):
    out = []
    pts = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[i + 1], pts[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False):
            t2, t3 = t * t, t * t * t
            out.append(tuple(.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    out.append(pts[-2]); return out
river = catmull([(298, -6), (292, 40), (268, 80), (238, 130), (214, 180), (196, 230), (172, 272), (146, 306), (128, 360)], 30)
def dist_to(path):
    d = np.full((H, W), 1e9)
    for (x0, y0), (x1, y1) in zip(path, path[1:]):
        dx, dy = x1 - x0, y1 - y0; L = dx * dx + dy * dy or 1
        t = np.clip(((xx - x0) * dx + (yy - y0) * dy) / L, 0, 1)
        d = np.minimum(d, np.hypot(xx - (x0 + t * dx), yy - (y0 + t * dy)))
    return d
dr = dist_to(river)
rw = 4.5 + 1.5 * n2
img[(dr < rw + 1.6)] = hx('#2b2a22')                       # 흙 둑
img[(dr < rw + .8)] = hx('#132433')                         # 외곽선
wat = dr < rw
wv = tone([hx('#1d4466'), hx('#245580'), hx('#2d6896')], np.clip(1 - dr / rw * .9 + (n3 - .5) * .4, 0, 1))
img[wat] = wv[wat]
# 물결 반짝임 (짧은 가로줄)
for _ in range(120):
    i = rng.randrange(len(river)); x, y = river[i]
    x += rng.uniform(-2.5, 2.5); y += rng.uniform(-3, 3); x, y = int(x), int(y)
    if 0 <= y < H and 0 <= x < W - 2 and wat[y, x] and wat[y, x + 1]:
        img[y, x:x + 2] = hx('#6fa6c8') if rng.random() < .7 else hx('#a8d2e8')

# ---------- 길 ----------
def qroad(keys):
    out=[]
    for a,b in zip(keys,keys[1:]):
        (x0,y0),(x1,y1)=P[a],P[b]; mx,my=(x0+x1)/2,(y0+y1)/2; dx,dy=x1-x0,y1-y0; L=math.hypot(dx,dy) or 1
        o=rng.uniform(-.18,.18)*L; cx,cy=mx-dy/L*o,my+dx/L*o
        for t in np.linspace(0,1,40):
            out.append(((1-t)**2*x0+2*(1-t)*t*cx+t*t*x1,(1-t)**2*y0+2*(1-t)*t*cy+t*t*y1))
    return out
# 길: 가까운 구역끼리 잇는 갈래길 (최소 신장 트리) — 레벨 순서는 게임이 점선 화살표로 그린다
keys=list(P); inT={keys[0]}; edges=[]
while len(inT)<len(keys):
    best=None
    for a in inT:
        for b in keys:
            if b in inT: continue
            d=math.hypot(P[a][0]-P[b][0],P[a][1]-P[b][1])
            if best is None or d<best[0]: best=(d,a,b)
    edges.append((best[1],best[2])); inT.add(best[2])
road=[]
roads=[]
for a,b in edges:
    seg=qroad([a,b]); roads.append(seg); road+=seg
drd = np.min([dist_to(r) for r in roads], axis=0)
onriver = wat | (dr < rw + 1.6)
rr = 2.4
roadm = (drd < rr) & ~onriver
img[(drd < rr + 1) & ~onriver] = hx('#2a1c14')
rt = tone([hx('#5a3d26'), hx('#6e4b2f'), hx('#82603c')], np.clip(.55 + (n3 - .5) * .8 - drd / rr * .35, 0, 1))
img[roadm] = rt[roadm]
# 바퀴 자국 / 돌멩이
for i in range(0, len(road), 3):
    x, y = road[i]; x += rng.uniform(-1.8, 1.8); y += rng.uniform(-1.8, 1.8); x, y = int(x), int(y)
    if 0 <= x < W and 0 <= y < H and roadm[y, x] and rng.random() < .35: img[y, x] = hx('#9a7a52')
# 다리 (길이 강을 건너는 곳)
cross = (drd < rr + 1.5) & (dr < rw + 2.5)
ys, xs = np.nonzero(cross)
from scipy.ndimage import label
lab, n = label(cross)
for k in range(1, n + 1):
    py, px = np.nonzero(lab == k)
    cx, cy = px.mean(), py.mean()
    # 길 방향
    j = int(np.argmin([(x - cx) ** 2 + (y - cy) ** 2 for x, y in road])); a = road[max(0, j - 3)]; b = road[min(len(road) - 1, j + 3)]
    ang = math.atan2(b[1] - a[1], b[0] - a[0]); ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux
    for t in np.arange(-12, 12.5, .5):
        for s in np.arange(-4.5, 5, .5):
            x, y = int(round(cx + ux * t + vx * s)), int(round(cy + uy * t + vy * s))
            if not (0 <= x < W and 0 <= y < H): continue
            edgep = abs(s) > 3.6
            plank = int((t + 12) // 2) % 2
            img[y, x] = hx('#2a1810') if edgep else (hx('#7a5434') if plank else hx('#8e6640'))
    for t in (-12, -6, 0, 6, 12):  # 난간 기둥
        for s in (-4.5, 4.5):
            x, y = int(round(cx + ux * t + vx * s)), int(round(cy + uy * t + vy * s))
            if 0 <= x < W and 0 <= y - 1 < H: img[y - 1:y + 1, x] = hx('#3a2416')

# ---------- 막힘 칸 (나무를 안 심을 곳) ----------
block = (drd < rr + 3) | (dr < rw + 3)
for k, (x, y) in P.items(): block |= np.hypot(xx - x, yy - y) < 17

# ---------- 스프라이트 ----------
def put(sprite, pal, x0, y0):
    for j, row in enumerate(sprite):
        for i, ch in enumerate(row):
            if ch == '.' : continue
            x, y = x0 + i, y0 + j
            if 0 <= x < W and 0 <= y < H: img[y, x] = pal[ch]
PINE = ["....o....", "...oao...", "...oabo..", "..oaabbo.", "...oabo..", "..oaaabo.", ".oaaabbbo", "..oaabbo.", ".oaaabbbo", "oaaaabbbbo"[:9], ".ooooooo.", "....t....", "....t...."]
PINE_L = ["......o......", ".....oao.....", ".....oabo....", "....oaabbo...", ".....oabo....", "....oaaabo...", "...oaaabbbo..", "....oaabbo...", "...oaaabbbbo.", "..oaaaabbbbo.", "...oaaabbbo..", "..oaaaabbbbo.", ".oaaaaabbbbbo", "..ooooooooo..", "......t......", "......t......"]
ROUND = ["...ooooo...", "..oaaaabo..", ".oaaaaabbo.", "oaaaaaabbbo", "oaaaaabbbbo", "oaaaabbbbbo", ".oaabbbbbo.", "..ooobooo..", "....oto....", "....oto...."]
DEAD = ["..o...o..", "...o.o...", "o..oto..o", ".o..t..o.", "..o.t.o..", "...ttt...", "....t....", "....t....", "...ttt..."]
STONE = [".ooo.", "oaaao", "oabao", "oaaao", "oaaao", "ooooo"]
CROSS = ["..o..", ".oao.", "oaaao", ".oao.", ".oao.", ".ooo."]
ROCK = [".ooo..", "oaabo.", "oaabbo", "obbbbo", ".oooo."]
BUSH = [".ooo.", "oabbo", "oaabo", ".ooo."]
MUSH = [".ooo.", "oaaao", ".oto."]
REED = ["a.a", "a.a", "aaa", ".a."]
dpine = {'o': hx('#0b1a12'), 'a': hx('#2f5a3a'), 'b': hx('#1f4029'), 't': hx('#3a2616')}
dpine2 = {'o': hx('#0a1610'), 'a': hx('#3c6e45'), 'b': hx('#285433'), 't': hx('#3a2616')}
cpine = {'o': hx('#16040a'), 'a': hx('#8e1e34'), 'b': hx('#5e1224'), 't': hx('#2a1010')}
cpine2 = {'o': hx('#16040a'), 'a': hx('#9a2440'), 'b': hx('#68162a'), 't': hx('#2a1010')}
ddead = {'o': hx('#2a2230'), 't': hx('#3b3040')}
cdead = {'o': hx('#3a1018'), 't': hx('#4a1a22')}
dstone = {'o': hx('#18141c'), 'a': hx('#6e6878'), 'b': hx('#4c4656')}
drock = {'o': hx('#141a18'), 'a': hx('#7c8a84'), 'b': hx('#566260')}
dround = {'o': hx('#0a1810'), 'a': hx('#2f6a3c'), 'b': hx('#1e4a2a'), 't': hx('#3a2616')}
dround2 = {'o': hx('#0a1810'), 'a': hx('#3d6a2e'), 'b': hx('#28501f'), 't': hx('#3a2616')}
dbush = {'o': hx('#0b1a12'), 'a': hx('#3f7a4a'), 'b': hx('#2a5534')}
dmush = {'o': hx('#1a0e0c'), 'a': hx('#b0485a'), 't': hx('#d8c8b0')}
dreed = {'a': hx('#6a7a44')}

def free(x, y, w, h):
    if x < 0 or y < 0 or x + w >= W or y + h >= H: return False
    return not block[y:y + h, x:x + w].any()
def scatter(sprite, pal, n, cond, tries=40000):
    h, w = len(sprite), len(sprite[0]); placed = []
    for _ in range(tries):
        if len(placed) >= n: break
        x, y = rng.randrange(-2, W - w + 2), rng.randrange(-4, H - h + 2)
        cx, cy = min(W - 1, max(0, x + w // 2)), min(H - 1, max(0, y + h - 1))
        if not cond(cx, cy) or not free(max(0, x), max(0, y), w, h): continue
        placed.append((y + h, x))
        block[max(0, y + h - 4):y + h, max(0, x + 2):x + w - 2] = True
    for _, x in sorted(placed): pass
    return [(x, y - h) for y, x in sorted(placed)]
isG = lambda x, y: grave[y, x] > 0 and crim[y, x] <= 0
isC = lambda x, y: crim[y, x] > 0
clear = (n1 * .6 + n2 * .4)
isF = lambda x, y: clear[y, x] < .66 and grave[y, x] <= 0 and crim[y, x] <= 0 and mist[y, x] <= .05 and fen[y, x] <= 0
isM = lambda x, y: mist[y, x] > 0 or fen[y, x] > 0

draws = []
for x, y in scatter(PINE_L, None, 330, isF): draws.append((y + 16, PINE_L, rng.choice([dpine, dpine2]), x, y))
for x, y in scatter(ROUND, None, 90, isF): draws.append((y + 10, ROUND, rng.choice([dround, dround2]), x, y))
for x, y in scatter(PINE, None, 520, isF): draws.append((y + 13, PINE, rng.choice([dpine, dpine2]), x, y))
for x, y in scatter(DEAD, None, 70, isG): draws.append((y + 9, DEAD, ddead, x, y))
for x, y in scatter(STONE, None, 30, isG): draws.append((y + 6, STONE, dstone, x, y))
for x, y in scatter(CROSS, None, 18, isG): draws.append((y + 6, CROSS, dstone, x, y))
for x, y in scatter(ROUND, None, 40, isC): draws.append((y + 10, ROUND, rng.choice([cpine, cpine2]), x, y))
for x, y in scatter(PINE, None, 200, isC): draws.append((y + 13, PINE, rng.choice([cpine, cpine2]), x, y))
for x, y in scatter(DEAD, None, 30, isC): draws.append((y + 9, DEAD, cdead, x, y))
for x, y in scatter(ROCK, None, 22, lambda x, y: not isC(x, y)): draws.append((y + 5, ROCK, drock, x, y))
for x, y in scatter(BUSH, None, 120, isF): draws.append((y + 4, BUSH, dbush, x, y))
for x, y in scatter(MUSH, None, 14, lambda x, y: isF(x, y) or isC(x, y)): draws.append((y + 3, MUSH, dmush, x, y))
for x, y in scatter(REED, None, 40, isM): draws.append((y + 4, REED, dreed, x, y))
for _, s, pal, x, y in sorted(draws, key=lambda d: d[0]): put(s, pal, x, y)

# 늪 웅덩이 (연잎)
for cx, cy, r in [(214, 250, 7), (236, 272, 5), (190, 236, 4), (402, 214, 8), (392, 202, 4), (176, 288, 4)]:
    m = (((xx - cx) / r) ** 2 + ((yy - cy) / (r * .6)) ** 2) < 1
    m &= ~block | True
    img[m] = hx('#1e3a3a'); inner = (((xx - cx) / (r - 1)) ** 2 + ((yy - cy) / ((r - 1) * .6)) ** 2) < 1
    img[inner] = hx('#24494a')
    for _ in range(3):
        lx, ly = cx + rng.randint(-r + 2, r - 2), cy + rng.randint(-1, 1)
        if 0 <= lx < W - 1: img[ly, lx:lx + 2] = hx('#4f7a3a')

# ---------- 랜드마크 (구역 동그라미 뒤 · 팝업 확대 그림에 보임) ----------
L = {
 "gate": (["oooooooo", "oaabbaao", "oa....ao", "oa....ao", "oa....ao", "oa....ao", "ob....bo"], {'o': hx('#1a1620'), 'a': hx('#8a8494'), 'b': hx('#5c5666')}),
 "chapel": (["....o....", "...oao...", "...oao...", "..oaaao..", ".ooooooo.", ".oabdbao.", ".oabdbao.", ".oaabaao.", ".oaa.aao.", "ooooooooo"], {'o': hx('#18141e'), 'a': hx('#7a7286'), 'b': hx('#54506a'), 'd': hx('#d8b860')}),
 "s8": ([".ooooo.", "oabbbao", "ob...bo", "oabbbao", ".ooooo."], {'o': hx('#18141e'), 'a': hx('#7a7286'), 'b': hx('#4a4458')}),
 "catacomb": (["..ooooo..", ".oaaaaao.", "oaa...aao", "oa.....ao", "oa.....ao", "ooooooooo"], {'o': hx('#1a0810'), 'a': hx('#6a5a62')}),
 "s11": (["...o...", "..oao..", ".oaaao.", "oaaaaao", "obbcbbo", "obbcbbo", "ooooooo"], {'o': hx('#1a0e08'), 'a': hx('#8a3a22'), 'b': hx('#6a4426'), 'c': hx('#2a1810')}),
 "heart": (["...ooooo...", ".ooaaaaaoo.", "oaaabbbaaao", "oaabbbbbaao", "oaabbcbbaao", ".oaabbbaao.", "..ooaaaoo..", "....oto....", "....oto....", "...oottoo.."], {'o': hx('#22050c'), 'a': hx('#c0304a'), 'b': hx('#8a1a30'), 'c': hx('#f07080'), 't': hx('#3a1414')}),
}
for k, (s, pal) in L.items():
    x, y = P[k]; put(s, pal, int(x - len(s[0]) / 2), int(y - len(s) / 2))

# ---------- 빛·안개 ----------
f = img.astype(float)
fog = np.clip(mist, 0, 1) ** .7 * .35
fogc = np.array(hx('#9ab0b4'), float)
fm = (fog > 0) & (np.random.RandomState(5).rand(H, W) < .45)   # 흩뿌린 안개
f[fm] = f[fm] * (1 - fog[fm, None]) + fogc * fog[fm, None]
# 붉은 빛 번짐 (심장)
hx0, hy0 = P['heart']; glow = np.clip(1 - np.hypot(xx - hx0, yy - hy0) / 70, 0, 1) ** 2 * .25
f = f * (1 - glow[..., None]) + np.array(hx('#ff3050'), float) * glow[..., None]
# 달빛 (위 오른쪽) + 가장자리 어둡게
vig = np.clip(1 - (np.hypot((xx - W / 2) / (W * .62), (yy - H / 2) / (H * .62))) ** 2 * .55, .55, 1)
moon = 1 + np.clip(1 - np.hypot(xx - 360, yy + 40) / 260, 0, 1) * .12
f = f * vig[..., None] * moon[..., None]
img = np.clip(f, 0, 255).astype(np.uint8)
# 반딧불 (반딧불 늪 · 안개늪)
for cx, cy, n in [(396, 206, 16), (222, 262, 8)]:
    for _ in range(n):
        x, y = cx + rng.randint(-22, 22), cy + rng.randint(-14, 14)
        if 0 <= x < W and 0 <= y < H: img[y, x] = hx('#e8f08a')

out = Image.fromarray(img)
out.save(sys.argv[1] + '/new448.png')
for i in range(4): out.crop((0, i * 88, 448, (i + 1) * 88)).save(sys.argv[1] + '/fmap_%d.png' % i)
out.resize((896, 704), Image.NEAREST).save(sys.argv[1] + '/new896.png')
print('ok')
