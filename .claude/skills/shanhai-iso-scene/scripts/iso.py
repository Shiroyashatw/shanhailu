"""斜視角像素場景引擎（《山海錄》城鎮／室內用）。

座標：c＝往右下、r＝往左下，單位是「格」；z＝高度，單位是 px。一格在畫面上是 64×32 px（2:1 斜視角），畫布原生 796×520、不放大。
畫法：每個面（頂面 top／朝南的面 south／朝東的面 east／斜屋面 slope／小圖 sprite）各自畫進顏色、深度、物件編號三張圖，
      深度大的蓋掉深度小的，所以先畫後畫都可以。全部畫完再呼叫 render()：描邊、算光影、加天氣、存檔。
用法：看同目錄的 smithy.py（範例場景）和 ../SKILL.md。
環境變數：TIME=day|dusk|night（也可寫在命令列）、WX=clear|overcast|rain|fog、OUT=輸出檔、CAM=x,y（改鏡頭）、ICONS=icons.json 路徑、
          SIZE＝畫布寬x高（預設 796x520；大地圖要在 import iso 之前設好）、WORLD＝c起點,r起點,寬,深（擋光與動線涵蓋的格子範圍，預設 -8,-8,32,34）、
          FR／NF＝第幾格／總格數（有給 FR 才會動）、STEP＝走到第幾步（給 mover 用）、HPATH＝c,r:c,r:…（覆蓋 mover 的路線）、MASK＝輸出建築範圍圖。
"""
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont

TIME = ([a for a in sys.argv if a in ('day', 'dusk', 'night')] or [os.environ.get('TIME', 'day')])[0]; NIGHT = TIME != 'day'; EMIS = set(); MARK = set(); BOXES = []; U = 64; W, H = [int(v) for v in os.environ.get('SIZE', '796x520').split('x')]
FR = int(os.environ.get('FR', '0')); NF = int(os.environ.get('NF', '36')); WX = os.environ.get('WX', 'clear'); STEP = float(os.environ.get('STEP', '-1')); OUTF = os.environ.get('OUT'); ANIM = 'FR' in os.environ
PH = 2 * np.pi * FR / NF; HL = []; WATERS = []; HMAPS = []      # HMAPS＝[f(hm, C0, R0, HS)]：零件（例如不規則水面）要改擋光高度圖時掛在這裡
WORLD = [float(v) for v in os.environ.get('WORLD', '-8,-8,32,34').split(',')]      # 擋光和動線檢查涵蓋的世界範圍：c 起點、r 起點、寬幾格、深幾格
HPATH = [tuple(float(v) for v in p.split(',')) for p in os.environ['HPATH'].split(':')] if os.environ.get('HPATH') else None
OX, OY = 398, 140
def vnoise(x, y, seed=0):
    xi = np.floor(x).astype(np.int64); yi = np.floor(y).astype(np.int64); fx = x - xi; fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
    def h(a, b): n = (a * 374761393 + b * 668265263 + seed * 1442695 + 12345) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff) / 65535.0
    return (h(xi, yi) * (1 - fx) + h(xi + 1, yi) * fx) * (1 - fy) + (h(xi, yi + 1) * (1 - fx) + h(xi + 1, yi + 1) * fx) * fy
def sway(a, amp, ph0=0.0, k=1, hang=False):      # 讓小圖隨風擺：樹是上面擺得多，掛著的布是下面擺得多
    if not ANIM: return a
    h, w = a.shape; p = np.pad(a, ((0, 0), (3, 3)), constant_values=-1); o = np.full_like(p, -1)
    for j in range(h):
        f = (j / float(h)) if hang else (1 - j / float(h)) ** 0.7; o[j] = np.roll(p[j], int(round(amp * np.sin(PH * k + j * 0.1 + ph0) * f)))
    return o
col = np.zeros((H, W, 3), np.float32); zb = np.full((H, W), -1e9, np.float32)
oid = np.zeros((H, W), np.int32); fk = np.zeros((H, W), np.int8)
YY, XX = np.mgrid[0:H, 0:W]; XP = XX - OX; YP = YY - OY
OUTL = {}; NEXT = [10]
UNI = next((ImageFont.truetype(p, 16) for p in ('/usr/share/fonts/opentype/unifont/unifont.otf', '/usr/share/fonts/truetype/unifont/unifont.ttf', '/usr/share/fonts/unifont/unifont.otf') if os.path.exists(p)), None)
if UNI is None: print('注意：找不到 Unifont 字型，招牌和對聯上的字會是空的（apt-get install fonts-unifont）', file=sys.stderr)
def camera(ox, oy):      # 世界原點 (c=0, r=0, z=0) 落在畫面的哪一點；要在畫任何東西之前呼叫。環境變數 CAM 會蓋過它
    global OX, OY
    if os.environ.get('CAM'): ox, oy = [int(v) for v in os.environ['CAM'].split(',')]
    OX, OY = ox, oy; XP[...] = XX - ox; YP[...] = YY - oy


def hx(s): return np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
def hsh(a, b):
    v = a.astype(np.int64) * 374761393 + b.astype(np.int64) * 668265263
    return ((v ^ (v >> 13)) * 1274126177 >> 8) & 0xffff
def newid(outline=True):
    NEXT[0] += 1; OUTL[NEXT[0]] = outline; return NEXT[0]
def put(mask, rgb, D, o, kind, bias=0.0):
    m = mask & (D + bias > zb)
    col[m] = rgb[m] if rgb.ndim == 3 else rgb; zb[m] = (D + bias)[m]; oid[m] = o; fk[m] = kind
def R(v): return int(round(v * U))


def top(c0, c1, r0, r1, z, tex, o, bias=0.0):
    c = XP + 2 * (YP + z); r = 2 * (YP + z) - XP
    m = (c >= R(c0)) & (c < R(c1)) & (r >= R(r0)) & (r < R(r1))
    rgb = tex(c, r) if callable(tex) else np.broadcast_to(tex, (H, W, 3))
    put(m, rgb, (YP + 2 * z).astype(np.float32), o, 1, bias)
def face(img, u, v, m):
    if not isinstance(img, np.ndarray) or img.ndim == 1: return np.broadcast_to(img, (H, W, 3)), m
    h, w = img.shape[:2]; ok = m & (u >= 0) & (u < w) & (v >= 0) & (v < h)
    out = np.zeros((H, W, 3), np.float32); out[ok] = img[h - 1 - v[ok], u[ok]]; return out, ok
def south(c0, c1, r1, z0, z1, img, o, clip=None):
    c = 2 * XP + R(r1); z2 = XP + R(r1) - 2 * YP
    m = (c >= R(c0)) & (c < R(c1)) & (z2 > 2 * z0) & (z2 <= 2 * z1)
    if clip: m &= clip(c / float(U), z2 / 2.0)
    rgb, m = face(img, (c - R(c0)) // 2, (z2 - 2 * z0 - 1) // 2, m)
    put(m, rgb, (YP + z2).astype(np.float32), o, 2)
def east(c1, r0, r1, z0, z1, img, o, clip=None):
    r = R(c1) - 2 * XP; z2 = R(c1) - XP - 2 * YP
    m = (r > R(r0)) & (r <= R(r1)) & (z2 > 2 * z0) & (z2 <= 2 * z1)
    if clip: m &= clip(r / float(U), z2 / 2.0)
    rgb, m = face(img, XP - (R(c1) - R(r1)) // 2, (z2 - 2 * z0 - 1) // 2, m)
    put(m, rgb, (YP + z2).astype(np.float32), o, 3)
def box(c0, c1, r0, r1, z0, z1, t, s, e, outline=True, shadow=True, o=None):
    o = o or newid(outline)
    top(c0, c1, r0, r1, z1, t, o); south(c0, c1, r1, z0, z1, s, o); east(c1, r0, r1, z0, z1, e, o)
    if z0 <= 30: BOXES.append((c0, c1, r0, r1, z1))
    return o
def slope(c0, c1, rm, re, zr, k, tex, o, is_south=True, ns=False, clip=None):
    # 預設屋脊東西向：c0～c1 是屋脊的長度範圍，rm、re 是屋脊和簷口的 r，is_south＝朝南那一面。
    # ns=True 屋脊改南北向：c0～c1 改成 r 的範圍，rm、re 改成屋脊和簷口的 c，is_south＝朝東那一面。tex 一律收 (c, r)
    # clip＝f(c, r)→bool：只畫屋面上符合的部分（四面坡的梯形、三角形靠它切）
    cg = (XP + 2 * YP) / float(U); rg = (2 * YP - XP) / float(U); a, b = (cg, rg) if ns else (rg, cg)      # a＝垂直屋脊的方向，b＝沿屋脊的方向
    t = (zr - k * (a - rm)) / (U / 2 + k) if is_south else (zr - k * (rm - a)) / (U / 2 - k)
    a = a + t; b = b + t; z = (U / 2) * t
    m = (b >= c0) & (b < c1) & (z >= 0) & (((a >= rm) & (a <= re)) if is_south else ((a <= rm) & (a >= re)))
    if clip: m &= clip(a, b) if ns else clip(b, a)
    put(m, tex(a, b) if ns else tex(b, a), (YP + 2 * z).astype(np.float32), o, (6 if is_south else 7) if ns else 5)
def scr(c, r, z=0): return int(round((c - r) * U / 2)) + OX, int(round((c + r) * U / 4 - z)) + OY

# ---------- 小圖（精靈） ----------
INKV = 0x1d1a16
def pk(s): return int(s[1:], 16)
def spr(rows, pal, x2=False, thin=True):
    w = max(len(x) for x in rows); a = np.full((len(rows), w), -1, np.int64)
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.': a[j, i] = pk(pal[ch])
    if x2: a = epx(a); a = thin_outline(a) if thin else a
    return a
def epx(a):
    h, w = a.shape; p = np.pad(a, 1, constant_values=-1); o = np.zeros((h * 2, w * 2), np.int64)
    P = p[1:-1, 1:-1]; A = p[:-2, 1:-1]; B = p[1:-1, 2:]; C = p[1:-1, :-2]; D = p[2:, 1:-1]
    o[0::2, 0::2] = np.where((C == A) & (C != D) & (A != B), A, P); o[0::2, 1::2] = np.where((A == B) & (A != C) & (B != D), B, P)
    o[1::2, 0::2] = np.where((D == C) & (D != B) & (C != A), C, P); o[1::2, 1::2] = np.where((B == D) & (B != A) & (D != C), D, P)
    return o
def thin_outline(a):
    h, w = a.shape; p = np.pad(a, 1, constant_values=-1); o = a.copy()
    for y in range(h):
        for x in range(w):
            if a[y, x] != INKV: continue
            nb = p[y:y + 3, x:x + 3]
            if (nb == -1).any(): continue
            for v in (p[y + 1, x], p[y + 1, x + 2], p[y, x + 1], p[y + 2, x + 1]):
                if v != INKV and v != -1:
                    r, g, b = (v >> 16) & 255, (v >> 8) & 255, v & 255; o[y, x] = (int(r * 0.62) << 16) | (int(g * 0.6) << 8) | int(b * 0.6); break
    return o
_ICON = {}
def icon(i):             # 遊戲裡的物品圖示（16×16），拿來當貨架上、攤子上的東西
    if not _ICON:
        p = os.environ.get('ICONS', 'icons.json')
        if not os.path.exists(p): sys.exit('找不到 %s：先在 repo 根目錄跑 node .claude/skills/shanhai-iso-scene/scripts/export_icons.js > icons.json，再用 ICONS=路徑 指過來' % p)
        _ICON.update(json.load(open(p)))
    d = _ICON[i]; return spr(d['rows'], d['palette'])
def sprite(a, c, r, z=0, outline=False, dx=0, dy=0, bias=0.5, o=None, flip=False):
    if flip: a = a[:, ::-1]
    o = o or newid(outline); h, w = a.shape; x0, y0 = scr(c, r, z); x0 += dx - w // 2; y0 += dy - h + 1; base = (c + r) * U / 4 + z
    ys, xs = np.nonzero(a >= 0)
    for j, i in zip(ys, xs):
        x, y = x0 + i, y0 + j
        if 0 <= x < W and 0 <= y < H:
            D = base + (h - 1 - j) + bias
            if D > zb[y, x]: v = a[j, i]; col[y, x] = ((v >> 16) & 255, (v >> 8) & 255, v & 255); zb[y, x] = D; oid[y, x] = o; fk[y, x] = 4
    return o
WALK = []
def walk_check(start, targets, block=(), free=(), rad=0.3, blockf=None):
    """人物走不走得到。從 start＝(c, r) 出發，把所有高過 5 px 的東西（box、桶、blob_shadow 登記過的）當障礙，
    確認 targets＝{名稱: (c, r)} 每一個都到得了；到不了就停下來，說是哪一個。rad＝人物佔的半徑（格）。
    block＝[(c0,c1,r0,r1)] 另外算障礙的範圍（不是用 box 畫的建築、河）；free＝[(c0,c1,r0,r1)] 一定能走的範圍（橋面、棧道）。
    blockf＝f(c, r)→bool：不規則的障礙（深水），傳每個小格中心的座標進去。
    要在擺人和動物之前呼叫，不然他們自己也算障礙。環境變數 WALK=1 時，render() 會把走得到的地面塗綠，方便用眼睛看。"""
    HS = 8; C0, R0 = WORLD[0], WORLD[1]; blk = np.zeros((int(WORLD[3]) * HS, int(WORLD[2]) * HS), bool)
    def cells(c0, c1, r0, r1, pad): return (slice(max(0, int(np.floor((r0 - pad - R0) * HS))), max(0, int(np.ceil((r1 + pad - R0) * HS)))), slice(max(0, int(np.floor((c0 - pad - C0) * HS))), max(0, int(np.ceil((c1 + pad - C0) * HS)))))
    for c0, c1, r0, r1, z in BOXES:
        if z > 5: blk[cells(c0, c1, r0, r1, rad)] = True
    for v in block: blk[cells(*v, rad)] = True
    if blockf: gr, gc = np.mgrid[0:blk.shape[0], 0:blk.shape[1]]; blk |= blockf((gc + 0.5) / HS + C0, (gr + 0.5) / HS + R0)
    for v in free: blk[cells(*v, 0)] = False
    cell = lambda p: (int((p[1] - R0) * HS), int((p[0] - C0) * HS))
    reach = np.zeros_like(blk); reach[cell(start)] = True
    while True:
        g = reach.copy(); g[1:] |= reach[:-1]; g[:-1] |= reach[1:]; g[:, 1:] |= reach[:, :-1]; g[:, :-1] |= reach[:, 1:]; g = (g & ~blk) | reach
        if (g == reach).all(): break
        reach = g
    bad = [k for k, p in targets.items() if not reach[cell(p)]]
    if bad: sys.exit('走不到：%s（從 %s 出發）。把擋路的東西移開，或確認目標點不在障礙物裡' % ('、'.join(bad), start))
    WALK[:] = [reach, HS, C0, R0]
def blob_shadow(c, r, rx=14, ry=6, hgt=None): k = rx / 46.0; BOXES.append((c - k, c + k, r - k, r + k, hgt or (70 if rx >= 30 else (34 if rx == 12 and ry == 5 else 16))))

# ---------- 平面貼圖 ----------
def img(w, h, c): a = np.zeros((h, w, 3), np.float32); a[:] = hx(c); return a
def rect(a, x0, y0, x1, y1, c): a[max(0, y0):max(0, y1), max(0, x0):max(0, x1)] = hx(c) if isinstance(c, str) else c
def stamp(a, x, y, s):
    ys, xs = np.nonzero(s >= 0)
    for j, i in zip(ys, xs):
        if 0 <= y + j < a.shape[0] and 0 <= x + i < a.shape[1]: v = s[j, i]; a[y + j, x + i] = ((v >> 16) & 255, (v >> 8) & 255, v & 255)
def glyphs(a, x, y, text, color, vertical=False, gap=0):
    if UNI is None: return
    for n, ch in enumerate(text):
        g = Image.new('1', (16, 16), 0); ImageDraw.Draw(g).text((0, 0), ch, font=UNI, fill=1); m = np.array(g, bool)
        gx, gy = (x, y + n * (16 + gap)) if vertical else (x + n * (16 + gap), y)
        ys, xs = np.nonzero(m)
        for j, i in zip(ys, xs):
            if 0 <= gy + j < a.shape[0] and 0 <= gx + i < a.shape[1]: a[gy + j, gx + i] = hx(color)
def bricks(w, h, cs, mortar, bw=14, bh=6, seed=0):
    a = img(w, h, mortar)
    for j in range(0, h, bh):
        off = (j // bh % 2) * (bw // 2)
        for i in range(-bw, w, bw):
            c = hx(cs[(i * 7 + j * 13 + seed * 5 + (i * j) % 3) % len(cs)]); x = i + off
            rect(a, x, j, x + bw - 1, j + bh - 1, c); rect(a, x, j, x + bw - 1, j + 1, np.minimum(255, c * 1.13 + 4)); rect(a, x, j + bh - 2, x + bw - 1, j + bh - 1, c * 0.88)
            if x >= 0: rect(a, x, j, x + 1, j + bh - 1, np.minimum(255, c * 1.08))
    return a
def planks(w, h, cs, pw=10, vertical=True, frame=None, seed=0):
    a = img(w, h, cs[0]); n = w if vertical else h; L = h if vertical else w; k = 0
    for i in range(0, n, pw):
        t = hx(cs[(k * 5 + seed) % (len(cs) - 1)]); e = min(n, i + pw)
        if vertical: a[:, i:e] = t; a[:, i] = np.minimum(255, t * 1.13)
        else: a[i:e, :] = t; a[i, :] = np.minimum(255, t * 1.13)
        for g in range(3):
            p = i + 2 + ((k * 7 + g * 3 + seed) % max(1, pw - 4)); s0 = (k * 13 + g * 29 + seed * 7) % max(1, L - 6); ln = 5 + (k * 5 + g * 11) % 12
            if p < n:
                if vertical: a[s0:s0 + ln, p] = t * 0.87
                else: a[p, s0:s0 + ln] = t * 0.87
        if e - 1 < n:
            if vertical: a[:, e - 1] = hx(cs[-1])
            else: a[e - 1, :] = hx(cs[-1])
        k += 1
    if frame:
        rect(a, 0, 0, w, 2, frame); rect(a, 0, h - 2, w, h, cs[-1]); rect(a, 0, 0, 2, h, frame); rect(a, w - 2, 0, w, h, cs[-1])
    return a

INK = '#1d1a16'
WOOD = ['#8a5e3c', '#7c5335', '#946845', '#523621']; WOOD_D = ['#5c3d28', '#523621', '#66452d', '#33211a']; WOOD_E = ['#553823', '#4b311f', '#5e3f28', '#2c1c14']
WT = hx('#a67a50')
BR = ['#8f4a38', '#7e4032', '#9a5440', '#864634']; BR_D = ['#5a3a32', '#4f332c', '#644238', '#553730']
SW = {'0': INK, 'H': '#e4e4ea', 'h': '#b4b4be', 'm': '#7c7c88', 'd': '#4c4c56', 'g': '#b8892e', 'G': '#e6c15a', 'r': '#8f2a20', 'R': '#c2443a', 'w': '#7c5335', 'W': '#a67a50', 'k': '#33211a', 'f': '#f6b03a', 'F': '#fff0a0', 'o': '#e0621e', 'b': '#33211a'}

# ---------- 地面 ----------
ST = np.array([hx(x) for x in ['#7d776b', '#878073', '#726c61', '#4c4740', '#9a9285', '#625c53', '#837c70']])
SO = np.array([hx(x) for x in ['#5b5650', '#635e57', '#534f49', '#36322e', '#716b63', '#46423d', '#5f5a53']])
RD = np.array([hx(x) for x in ['#9a927f', '#a39b88', '#8f8775', '#5e574a', '#b5ad99', '#7d7565', '#a09885']])
GR = np.array([hx(x) for x in ['#8c8069', '#9c9079', '#766b57', '#a59a84', '#6a6050']])
def slabs(c, r, lw=128, lh=64):
    row = r // lh; off = (row % 2) * (lw // 2); cc = c + off; slab = cc // lw; k = hsh(slab, row)
    idx = (k % 3).astype(np.int64); u = cc % lw; v = r % lh
    idx[(hsh(c // 18 + slab, r // 18 + row) % 7 == 0)] = 6
    idx[(hsh(c // 14, r // 5) % 83 == 0)] = 5
    idx[(u >= lw - 3) | (v >= lh - 3)] = 5
    idx[((u >= 3) & (u < 6)) | ((v >= 3) & (v < 6))] = 4
    idx[(u < 3) | (v < 3)] = 3
    return idx, slab, row, off
# ---------- 牆面零件 ----------
def plaster(a, x0, y0, x1, y1, base, shade, light, seed):
    rect(a, x0, y0, x1, y1, base)
    for i in range((x1 - x0) // 22):
        x = x0 + (seed * 37 + i * 53) % max(1, x1 - x0 - 26); y = y0 + 4 + (i * 17 + seed * 5) % max(1, y1 - y0 - 16); w = 10 + (i * 7 + seed) % 14
        rect(a, x, y, x + w, y + 3, light); rect(a, x + 3, y + 3, x + w + 4, y + 6, light); rect(a, x + 1, y + 6, x + w - 2, y + 8, light)
    for i in range((x1 - x0) // 60):
        x = x0 + 9 + (seed * 91 + i * 67) % max(1, x1 - x0 - 20); y = y0 + 8 + (i * 29) % max(1, y1 - y0 - 30)
        for j in range(9): a[min(y1 - 1, y + j), min(x1 - 1, x + (j // 3))] = hx(shade)
    rect(a, x0, y0, x1, y0 + 4, shade); rect(a, x0, y1 - 3, x1, y1, shade)
def wall_img(w, base, shade, light, post, seed, h=92):
    a = img(w, h, base); plaster(a, 0, 12, w, h - 18, base, shade, light, seed)
    rect(a, 0, 0, w, 12, '#523621'); rect(a, 0, 0, w, 2, '#8a5e3c'); rect(a, 0, 2, w, 3, '#6b4a30'); rect(a, 0, 10, w, 12, '#2c1c14')
    a[h - 18:h] = bricks(w, 18, ['#6e675d', '#655f55', '#777065', '#6a645a'], '#3f3a34', 16, 6, seed)
    for i in range(0, w, 96):
        rect(a, i, 12, i + 9, h - 18, post[0]); rect(a, i, 12, i + 2, h - 18, post[1]); rect(a, i + 7, 12, i + 9, h - 18, post[2])
        for j in range(16, h - 22, 7): a[j:j + 3, i + 3 + (j // 7) % 3] = hx(post[2])
    return a
def lattice(a, x, y, w, h, sky='#8fa9b8', hi='#c5d6dc'):
    rect(a, x - 3, y - 3, x + w + 3, y + h + 3, '#33211a'); rect(a, x - 3, y - 3, x + w + 3, y - 2, '#8a5e3c'); rect(a, x, y, x + w, y + h, sky); rect(a, x, y, x + w, y + 2, hi)
    for i in range(x + 6, x + w, 7): rect(a, i, y, i + 1, y + h, '#33211a')
    for j in range(y + 7, y + h, 8): rect(a, x, j, x + w, j + 1, '#33211a')
    rect(a, x - 5, y + h + 3, x + w + 5, y + h + 6, '#7c5335'); rect(a, x - 5, y + h + 3, x + w + 5, y + h + 4, '#b98a5a')
def hang_blade(a, x, y, L, curve=0, w=5, wrap='#8f2a20'):
    for j in range(9): rect(a, x + 1, y + j, x + w - 1, y + j + 1, wrap if j % 3 else '#33211a')
    rect(a, x + 1, y, x + w - 1, y + 2, '#b8892e'); rect(a, x - 2, y + 9, x + w + 2, y + 11, '#b8892e'); rect(a, x - 2, y + 9, x + w + 2, y + 10, '#e6c15a')
    cs = ['#7c7c88', '#b4b4be', '#e4e4ea', '#b4b4be', '#4c4c56', '#4c4c56', '#4c4c56']
    for j in range(L):
        off = int(curve * (j / float(L)) ** 2 * 5); ww = w if j < L - w else max(1, L - j)
        for i in range(ww):
            xx = x + off + (i if curve else i + (w - ww) // 2)
            if 0 <= y + 11 + j < a.shape[0]: a[y + 11 + j, xx] = hx(cs[i if curve else i + (w - ww) // 2])
def paper(a, x, y, text, vertical=True):
    n = len(text); w, h = (20, n * 17 + 5) if vertical else (n * 17 + 5, 20)
    rect(a, x, y, x + w, y + h, '#a8382c'); rect(a, x, y, x + w, y + 1, '#c2443a'); rect(a, x, y + h - 1, x + w, y + h, '#5c1a14'); rect(a, x + w - 1, y, x + w, y + h, '#8f2a20')
    glyphs(a, x + 2, y + 3, text, '#1d1a16', vertical, 1)

# ---------- 桶、常用小物 ----------
def cyl(c, r, w, h, body, lid, hoops=None, z=0, staves=True):
    e = [int(round((w / 4.0) * (max(0.0, 1 - ((x - w / 2 + 0.5) / (w / 2.0)) ** 2)) ** 0.5)) for x in range(w)]
    cy = w // 4; hh = cy * 2 + h + 2; a = np.full((hh, w), -1, np.int64); B = [pk(x) for x in body]; L = [pk(x) for x in lid]
    for x in range(w):
        t = x / float(w); b = B[0] if t < 0.14 else (B[1] if t < 0.34 else (B[2] if t < 0.66 else (B[3] if t < 0.86 else B[4])))
        for y in range(cy, min(hh, cy + h + e[x] + 1)): a[y, x] = b if not (staves and x % 5 == 2) else B[min(4, B.index(b) + 1)]
        for hy in (hoops or []):
            for q in (0, 1):
                yy = cy + hy + e[x] + q
                if yy < hh: a[yy, x] = pk('#b4b4be' if (q == 0 and t < 0.5) else ('#7c7c88' if t < 0.7 else '#4c4c56'))
        for y in range(cy - e[x], cy + e[x] + 1): a[y, x] = L[2]
        for y in range(cy - e[x] + 2, cy + e[x] - 1): a[y, x] = L[0]
        if e[x] > 3: a[cy - e[x] + 2, x] = L[1]
    blob_shadow(c, r, w / 2 + 3, 6)
    return sprite(a, c, r, z, outline=True, dy=e[w // 2] - 1)
def mover(pts, still):
    if STEP < 0: return still + (0, False)
    n = len(pts); s_ = int(np.floor(STEP)); f_ = STEP - s_
    a, b = (pts[s_ % n], pts[(s_ + 1) % n]) if f_ else (pts[(s_ - 1) % n], pts[s_ % n])
    c, r = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) if f_ else b
    return c, r, (5 if f_ and a != b else 0), b[0] > a[0]
def hand_lantern(c, r, z=0, flip=False):      # 提著走的燈：畫一盞小燈，並加一盞跟著位置走的光
    EMIS.add(sprite(spr(['.kk.', 'gGGg', 'RFFR', 'RFFr', 'gGGg', '.rr.'], SW, True), c, r, z + 5, outline=True, dx=(-13 if flip else 13), bias=3.0))
    HL.append(((c + 0.1, r + 0.45) if flip else (c + 0.45, r + 0.1)) + (z + 20, (1.0, 0.72, 0.38), 4.8, 1.8))
DOG = spr(['.00.........', '0DD0....00..', '0DeD0000DD0.', '0DDDDDDDDDD0', '.0dDDDDDDDd0', '.0d0d00d0d0.', '..0.0..0.0..'], {'0': INK, 'D': '#b98a5a', 'd': '#7c5335', 'e': INK}, True)
LANTERN = spr(['..kk..', '.gGGg.', 'rRRRRr', 'RRFRRr', 'RRFRrr', 'rRRRrr', '.gGGg.', '..gg..', '..rr..', '..r...'], SW, True)
SACK = spr(['...bBBb...', '..bBBBBb..', '.bBBBBBbb.', 'bBBBBBBbbd', 'bBBBBBbbbd', 'bbBBbbbbdd', '.bbbbbbdd.'], {'b': '#9a8a66', 'B': '#c4b48c', 'd': '#6a5c40'}, True)
TUFT = spr(['.l..L.', 'l.lL.l', '.lLl..'], {'l': '#5a6a3c', 'L': '#8a9a5c'}, True)
def crate(c0, r0, s=0.8, h=20, z0=0, seed=0):
    wpx = int(round(s * 32)); f = planks(wpx, h, WOOD, 7, True, '#b98a5a', seed); f2 = planks(wpx, h, WOOD_E, 7, True, '#6b4a30', seed)
    for a in (f, f2):
        for i in range(min(wpx, h) - 4): a[2 + i, 2 + int(i * (wpx - 4) / float(h - 4))] *= 0.8
    def t(c, r):
        a = c - R(c0); b = r - R(r0); e = (a < 5) | (b < 5) | (a >= R(s) - 5) | (b >= R(s) - 5)
        return np.where(e[..., None], hx('#b98a5a'), np.where(((a // 12) % 2 == 0)[..., None], hx('#a67a50'), hx('#9a6e45')))
    return box(c0, c0 + s, r0, r0 + s, z0, z0 + h, t, f, f2, shadow=(z0 == 0))
def plank_top(c0, r0, along_c, cs=('#a67a50', '#b08458', '#9a6e45'), gap='#6b4a30', pw=18):
    def f(c, r):
        t = (r - R(r0)) if along_c else (c - R(c0)); q = (c - R(c0)) if along_c else (r - R(r0)); k = (t // pw) % 3; rgb = np.array([hx(x) for x in cs])[k]
        rgb = np.where(((hsh(t // pw, q // 22) % 5 == 0) & (t % pw == pw // 2))[..., None], rgb * 0.88, rgb)
        rgb = np.where((t % pw == 2)[..., None] | (t % pw == 3)[..., None], np.minimum(255, rgb * 1.1), rgb)
        return np.where((t % pw == 0)[..., None] | (t % pw == 1)[..., None], hx(gap), rgb)
    return f
BARREL = (['#b98a5a', '#a67a50', '#8a5e3c', '#6b4a30', '#523621'], ['#946845', '#b98a5a', '#6b4a30'])
WATER = ['#2f4558', '#8fa9b8', '#8a5e3c']

# ---------- 地面、水面 ----------
rid = newid(False); fid = newid(False)      # rid＝整片地面；fid＝貼著地面的東西（室內地板、門階）可以共用的編號
def ground(tex): top(-99, 99, -99, 99, 0, tex, rid)      # tex(c, r) 回傳每個像素的顏色，c、r 的單位是 1/64 格
def water(ra, rb, wz=14):      # 在 r＝ra～rb 之間挖一條東西向的河：水面比地面低 wz px，靠近鏡頭的這一側露出石砌駁岸。要緊接在 ground() 之後呼叫
    # shortcut: 只支援沿 c 方向（東西向）的直河道；要轉彎或南北向時再把 r 換成任意方向的距離
    WATERS.append((ra, rb, wz))
    wid = newid(False); bkid = newid(False)
    cg_ = (XP + 2 * YP) / float(U); rg_ = (2 * YP - XP) / float(U); off_ = wz / 32.0
    can = (rg_ >= ra) & (rg_ < rb); wat = can & (rg_ - off_ >= ra); bnk = can & ~wat
    t_ = (rg_ - off_ - ra) / (rb - ra); ck = ((XX // 2 + YY) % 2 == 0)
    wcol = np.where(((t_ < 0.16) | ((t_ < 0.30) & ck))[..., None], hx('#2f4a4c'), hx('#3f6468'))
    wcol = np.where(((t_ > 0.5) & (t_ < 0.86) & ck)[..., None], hx('#4c777a'), wcol)
    xs = XX + np.round(1.6 * np.sin(PH + YY * 0.37)).astype(np.int64); hh_ = hsh(xs // 10, YY // 3); tw = np.sin(PH * (1 + hh_ % 2) + (hh_ % 16) / 16.0 * 6.283)
    dsh = (YY % 3 == 0) & (xs % 10 < 4 + hh_ % 4)
    wcol = np.where((dsh & (hh_ % 6 == 0) & (tw > -0.3))[..., None], hx('#86aaa8'), wcol); wcol = np.where((dsh & (hh_ % 6 == 1) & (tw > 0.0))[..., None], hx('#2a4244'), wcol)
    col[wat] = wcol[wat]; zb[wat] = (YP - 2 * wz)[wat]; oid[wat] = wid; fk[wat] = 1
    h_ = (rg_ - ra) * 32.0; hi = np.floor(h_).astype(np.int64); x_ = np.floor((cg_ - (rg_ - ra)) * 32).astype(np.int64); row = hi // 5; xo = x_ + (row % 2) * 8
    bcol = ST[hsh(xo // 16, row) % 3]; bcol = np.where(((hi % 5 == 4) | (xo % 16 == 15))[..., None], ST[3], bcol); bcol = np.where((hi < 2)[..., None], hx('#a39b88'), bcol)
    bcol = np.where((hi >= 9)[..., None], bcol * 0.74 + np.array([10, 22, 14], np.float32), bcol); bcol = np.where(((hi > 5) & (hsh(x_ // 2, hi // 2) % 6 == 0))[..., None], hx('#4a6a4a'), bcol)
    col[bnk] = bcol[bnk]; zb[bnk] = (YP - 2 * h_)[bnk].astype(np.float32); oid[bnk] = bkid; fk[bnk] = 2

# ---------- 收尾：描邊、光影、天氣、存檔 ----------
def render(lights, path=None, inside=None, blockers=(), roofs=(), eaves=(), aged=(), fire_box=None, mask=None, bounds=None):
    """lights＝[(c, r, z, (r,g,b), 半徑格數, 強度[, 'day'])]；inside＝(c0,c1,r0,r1) 室內範圍（照不到太陽）；
    blockers＝[(c0,c1,r0,r1,高px)] 額外的擋光牆；roofs＝[(c0,c1,r0,r1,屋脊r,屋脊高px,每格降幾px)]；
    eaves＝[(c0,c1,牆的r,簷口的r,簷口高px)]；aged＝[('s',牆的r,c0,c1,牆高px) 或 ('e',牆的c,r0,r1,牆高px或函式)] 要做舊的灰泥牆；
    fire_box＝(c0,c1,r0,r1) 這範圍內火色的像素一律自己發光；mask＝(c0,c1,r0,r1,簷口的r,簷口高px) 配合環境變數 MASK 輸出建築範圍圖。
    bounds＝(c0,c1,r0,r1) 大地圖的邊界：超出去的地方漸漸沒入霧牆（斜視角的地圖是菱形，畫布四個角會落在地圖外）。"""
    out = col.copy()
    def sh(a, dy, dx): return np.roll(np.roll(a, dy, 0), dx, 1)
    ol = np.vectorize(lambda i: OUTL.get(int(i), False))(oid)
    rim = (sh(oid, -1, 0) == oid) & (fk == 1) & ((sh(fk, -1, 0) == 2) | (sh(fk, -1, 0) == 3)) & ol
    out[rim] = np.minimum(255, out[rim] * 1.18 + 8)
    edge = np.zeros((H, W), bool)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)): edge |= (sh(oid, dy, dx) != oid) & (sh(zb, dy, dx) < zb - 0.01)
    edge &= ol
    out[edge] = out[edge] * 0.34 + hx(INK) * 0.2
    # ================= 光影：高度圖擋光、太陽／月亮、逐盞燈、接地陰影、發光暈 =================
    HS = 16; C0, R0 = WORLD[0], WORLD[1]; CN, RN = int(WORLD[2]) * HS, int(WORLD[3]) * HS; hm = np.zeros((RN, CN), np.float32)
    def hbox(c0, c1, r0, r1, zpx):
        a = slice(max(0, int((r0 - R0) * HS)), int(np.ceil((r1 - R0) * HS))); b = slice(max(0, int((c0 - C0) * HS)), int(np.ceil((c1 - C0) * HS))); hm[a, b] = np.maximum(hm[a, b], zpx / 32.0)
    for ra_, rb_, wz_ in WATERS: hm[int((ra_ - R0) * HS):int((rb_ - R0) * HS), :] = -wz_ / 32.0
    for bx_ in BOXES: hbox(*bx_)
    for v in blockers: hbox(*v)      # 畫面上切開、但擋光時要算整面的牆
    for rf_ in roofs:      # 人字屋頂：照屋脊剖面擋光；第 8 欄有 'ns' 的是屋脊南北向（這時第 5 欄是屋脊的 c）
        c0_, c1_, r0_, r1_, rm_, zr_, kk_ = rf_[:7]; a = slice(int((r0_ - R0) * HS), int((r1_ - R0) * HS)); b = slice(int((c0_ - C0) * HS), int((c1_ - C0) * HS))
        if len(rf_) > 7: hm[a, b] = np.maximum(hm[a, b], ((zr_ - kk_ * np.abs((np.arange(CN) + 0.5) / HS + C0 - rm_)) / 32.0)[None, b])
        else: hm[a, b] = np.maximum(hm[a, b], ((zr_ - kk_ * np.abs((np.arange(RN) + 0.5) / HS + R0 - rm_)) / 32.0)[a, None])
    for f in HMAPS: f(hm, C0, R0, HS)
    def hsample(c, r): return hm[np.clip(((r - R0) * HS).astype(np.int32), 0, RN - 1), np.clip(((c - C0) * HS).astype(np.int32), 0, CN - 1)]
    z = (zb - YP) / 2.0; cw_ = (XP + 2 * (YP + z)) / U; rw_ = (2 * (YP + z) - XP) / U; zt = z / 32.0
    NRM = {0: (0, 0, 1), 1: (0, 0, 1), 2: (0, 1, 0), 3: (1, 0, 0), 4: (0.3, 0.45, 0.84), 5: (0, 0.45, 0.89), 6: (0.45, 0, 0.89), 7: (-0.45, 0, 0.89)}
    nx = np.zeros((H, W), np.float32); ny = nx.copy(); nz = nx.copy()
    for k_, v in NRM.items(): m = fk == k_; nx[m], ny[m], nz[m] = v
    isspr = fk == 4; Pc = cw_ + nx * 0.14 * ~isspr; Pr = rw_ + ny * 0.14 * ~isspr; Pz = zt + nz * 0.06 * ~isspr + 0.03
    if aged:
        bay_ = np.array([[0, 2], [3, 1]], np.float32)[YY % 2, XX % 2] / 4.0; r_, g_, b_ = out[..., 0], out[..., 1], out[..., 2]
        pl = (r_ > 118) & (r_ - b_ > 14) & (r_ - b_ < 62) & (np.abs(r_ - g_) < 26)
        for kind_, pos_, a0_, a1_, top_ in aged:
            if kind_ == 's': wm = (fk == 2) & (np.abs(rw_ - pos_) < 0.1) & (cw_ > a0_) & (cw_ < a1_); ac = cw_
            else: wm = (fk == 3) & (np.abs(cw_ - pos_) < 0.1) & (rw_ > a0_) & (rw_ < a1_); ac = rw_ + 40
            topz = (top_(rw_) if callable(top_) else top_ + 0 * zt) / 32.0
            wm = wm & pl; st = np.clip(vnoise(ac * 4.5, ac * 0 + 1.7, 31) - 0.42, 0, 1) * 2.4; L_ = 0.5 + 1.7 * vnoise(ac * 4.5, ac * 0 + 9.1, 32)
            f1 = np.clip(st, 0, 1) * np.clip(1 - (topz - zt) / L_, 0, 1); f2 = np.clip(1 - zt / 0.55, 0, 1) * (0.45 + 0.55 * vnoise(ac * 8, zt * 8, 33))
            f = np.floor(np.clip(np.maximum(f1 * 0.9, f2), 0, 1) * 4 + bay_ * 0.999) / 4.0
            out = np.where(wm[..., None], out * (1 - 0.30 * f[..., None]) + np.array([-10, 4, -4], np.float32) * f[..., None], out)
            patch = wm & (vnoise(ac * 1.9, zt * 2.4, 34) > 0.80) & (zt > 0.25) & (zt < topz - 0.6)
            zi = np.floor(zt * 32).astype(np.int64); bxr = zi // 5; bxc = np.floor(ac * 32).astype(np.int64) + (bxr % 2) * 6
            bk = np.where(((zi % 5 == 0) | (bxc % 12 == 0))[..., None], hx('#6a5a4c'), np.where((hsh(bxc // 12, bxr) % 2 == 0)[..., None], hx('#a0705a'), hx('#8e6048')))
            out = np.where(patch[..., None], bk, out)
        rfm = (fk >= 5) & (zt > 2.0); fv = vnoise(cw_ * 1.3, rw_ * 2.6, 41)
        out = np.where(rfm[..., None], out * np.where(fv > 0.62, 1.08, np.where(fv < 0.36, 0.88, 1.0))[..., None], out)
        ms = rfm & (vnoise(cw_ * 5, rw_ * 5, 42) > 0.80) & (rw_ > 9.8) & ((XX + YY) % 2 == 0); out = np.where(ms[..., None], out * 0.4 + hx('#4a6a4a') * 0.6, out)
    def visible(dx, dy, dz, steps):
        vis = np.ones((H, W), bool); dh = np.sqrt(dx * dx + dy * dy)
        for i in range(1, steps + 1):
            t = i / (steps + 1.0); blocked = hsample(Pc + dx * t, Pr + dy * t) > Pz + dz * t + 0.02
            vis &= ~(blocked & (~isspr | (dh * t > 0.5)))
        return vis.astype(np.float32)
    bay = np.array([[0, 2], [3, 1]], np.float32)[YY % 2, XX % 2] / 4.0
    indoor = (cw_ > inside[0]) & (cw_ < inside[1]) & (rw_ > inside[2]) & (rw_ < inside[3]) if inside else np.zeros((H, W), bool)
    CFG = {'day': dict(sun=(-0.6, 0.55, 1.0), amb=(0.60, 0.65, 0.80), sc=(0.44, 0.39, 0.24), amb_in=(0.78, 0.78, 0.84), pl=0.45, halo=0.35),
           'dusk': dict(sun=(-1.0, 0.3, 0.36), amb=(0.50, 0.46, 0.62), sc=(0.66, 0.42, 0.20), amb_in=(0.46, 0.44, 0.54), pl=0.85, halo=0.8),
           'night': dict(sun=(0.5, -0.25, 1.0), amb=(0.21, 0.27, 0.46), sc=(0.07, 0.09, 0.15), amb_in=(0.19, 0.23, 0.40), pl=1.0, halo=1.0)}[TIME]
    NL = list(lights) + HL
    WXM = {'clear': ((1, 1, 1), 1.0), 'overcast': ((1.12, 1.10, 1.04), 0.12), 'rain': ((0.96, 0.98, 1.02), 0.05), 'fog': ((1.08, 1.08, 1.08), 0.35)}[WX]
    CFG['amb'] = tuple(a * b for a, b in zip(CFG['amb'], WXM[0])); CFG['sc'] = tuple(a * WXM[1] for a in CFG['sc'])
    def soften(a):   # 影子邊緣：3×3 平均
        b = a.copy()
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dy or dx: b += np.roll(np.roll(a, dy, 0), dx, 1)
        return b / 9.0
    S = np.array(CFG['sun'], np.float32); S /= np.linalg.norm(S); ndl_s = nx * S[0] + ny * S[1] + nz * S[2]
    sv = np.zeros((H, W), np.float32); JS = ((0, 0), (0.06, 0.025), (-0.06, -0.025), (0.025, -0.06), (-0.025, 0.06))
    for jx, jy in JS:   # 太陽不是一個點：往幾個稍微偏的方向各看一次，影子越遠邊越糊
        d_ = np.array((S[0] + jx, S[1] + jy, S[2]), np.float32); d_ /= np.linalg.norm(d_)
        sv += visible(np.full((H, W), d_[0] * 11, np.float32), np.full((H, W), d_[1] * 11, np.float32), np.full((H, W), d_[2] * 11, np.float32), 64) / len(JS)
    for c0_, c1_, rw0_, re_, ze_ in (eaves if S[1] > 0.05 else ()):      # 屋簷在朝南牆面上的影子
        wallS = (np.abs(rw_ - rw0_ - 0.05) < 0.16) & (cw_ > c0_) & (cw_ < c1_) & (fk != 1) & (zt < ze_ / 32.0 + 0.2)
        rise = (re_ - rw0_) / S[1] * S[2]; e_edge = ze_ / 32.0 - 0.12
        sv = np.where(wallS, np.minimum(sv, 1 - np.clip((zt + rise - e_edge) * 5 + 0.5, 0, 1)), sv)
    sv = np.floor(soften(sv) * 4 + bay * 0.999) / 4.0
    sv = np.where(ndl_s > 0.02, sv, 0.45); sv = np.where(indoor, 0.0, sv)
    amb = np.where(indoor[..., None], np.array(CFG['amb_in'], np.float32), np.array(CFG['amb'], np.float32))
    light = amb + sv[..., None] * np.array(CFG['sc'], np.float32)
    win = np.zeros((H, W), bool)
    if TIME != 'day':
        for wc, hot in (('#8fa9b8', '#f6c860'), ('#c5d6dc', '#ffe9a0'), ('#6f8794', '#e8b850'), ('#9db2bc', '#ffe090')):
            m = (np.abs(col - hx(wc)).sum(-1) < 3); out[m] = hx(hot); win |= m
    Lm = np.zeros((H, W, 3), np.float32)
    for li, lt_ in enumerate(NL):
        lc, lr, lz, cc, rad, inten = lt_[:6]
        if TIME == 'day' and len(lt_) < 7: continue      # 白天只留第 7 欄標了 'day' 的光（例如爐火）
        acc = np.zeros((H, W), np.float32)
        if ANIM:   # 火光閃爍：亮度忽大忽小，火源位置也微微晃
            fa = 0.17 if inten >= 2.0 else 0.07
            inten = inten * (1 + fa * (0.6 * np.sin(PH * 3 + li * 1.7) + 0.4 * np.sin(PH * 7 + li * 2.9)) + fa * 0.6 * (((FR * 7919 + li * 104729) % 97) / 97.0 - 0.5))
            if fa > 0.1: lc = lc + 0.07 * np.sin(PH * 5 + li); lr = lr + 0.07 * np.cos(PH * 4 + li * 2)
        JL = ((-0.15, 0.07), (0.15, -0.05), (0.0, 0.14))
        for jx, jy in JL:
            dx = lc + jx - Pc; dy = lr + jy - Pr; dz = lz / 32.0 - Pz; dist = np.sqrt(dx * dx + dy * dy + dz * dz) + 1e-3
            ndl = np.clip((nx * dx + ny * dy + nz * dz) / dist, 0, 1)
            acc += np.clip(1 - dist / rad, 0, 1) ** 2 * (0.25 + 0.75 * ndl) * visible(dx, dy, dz, 34) / len(JL)
        acc = soften(acc)
        Lm += (acc * inten * CFG['pl'])[..., None] * np.array(cc, np.float32)
    lum = Lm.max(-1); ql = np.floor(np.minimum(lum, 1.7) * 7.0 + bay * 0.999) / 7.0; light = light + Lm * (ql / np.maximum(lum, 1e-3))[..., None] * 1.15
    # 接地陰影：地面上靠近高東西的地方壓暗
    ao = np.zeros((H, W), np.float32)
    for ox, oy in ((0.28, 0), (-0.28, 0), (0, 0.28), (0, -0.28), (0.2, 0.2), (-0.2, 0.2), (0.2, -0.2), (-0.2, -0.2)): ao += (hsample(cw_ + ox, rw_ + oy) > zt + 0.25)
    ground = (fk == 1) & (zt < 0.08)
    light = light * np.where(ground, 1 - 0.26 * np.floor(ao / 8.0 * 3 + bay * 0.999) / 3.0, 1.0)[..., None]
    lit = out * light
    fire = np.zeros((H, W), bool); fbox = ((cw_ > fire_box[0]) & (cw_ < fire_box[1]) & (rw_ > fire_box[2]) & (rw_ < fire_box[3])) if fire_box else False
    for fc in ('#f6b03a', '#fff0a0', '#e0621e', '#a8332a'): fire |= (np.abs(col - hx(fc)).sum(-1) < 3)
    em = win | np.isin(oid, list(EMIS)) | (fire & ((Lm.sum(-1) > 0.8) | fbox))
    if TIME == 'day': em &= ~np.isin(oid, list(EMIS))
    lit[em] = out[em]
    mk = np.isin(oid, list(MARK)); lit[mk] = np.maximum(lit[mk], out[mk] * 0.92)      # 標示物（採集點）：再暗也看得到原本的顏色，但不像燈那樣照亮四周
    # 發光暈：發光的像素往外暈開幾格
    e = em.astype(np.float32); cs = np.cumsum(np.cumsum(np.pad(e, 9), 0), 1); rr_ = 8
    blur = (cs[2 * rr_ + 1:, 2 * rr_ + 1:] - cs[:-2 * rr_ - 1, 2 * rr_ + 1:] - cs[2 * rr_ + 1:, :-2 * rr_ - 1] + cs[:-2 * rr_ - 1, :-2 * rr_ - 1])[:H, :W] / float((2 * rr_ + 1) ** 2)
    hl = np.floor(np.clip(blur * 5.0, 0, 1) * 4 + bay * 0.999) / 4.0 * CFG['halo'] * (1 + (0.12 * np.sin(PH * 3) if ANIM else 0)) * (1.7 if WX == 'fog' else 1.0)
    lit = lit + hl[..., None] * np.array([70, 36, 10], np.float32) * (~em)[..., None]
    out = lit
    # ================= 天氣 =================
    gnd = (fk == 1) & (zt < 0.08) & ~indoor; AMBL = float(np.mean(CFG['amb']))
    if WX in ('overcast', 'rain'):
        g_ = out.mean(-1, keepdims=True); out = out * 0.8 + g_ * 0.2
    if WX == 'rain':
        pud = gnd & (vnoise(cw_ * 1.1, rw_ * 1.1, 7) + 0.25 * vnoise(cw_ * 3.3, rw_ * 3.3, 9) > 0.80)
        dash = ((XX // 3 + YY * 7) % 5 == 0)
        wet = out * 0.84 + (Lm * 45 + np.array([8, 12, 20], np.float32) * AMBL)[...] * dash[..., None]
        out = np.where(gnd[..., None], wet, out)
        sky = np.array([120, 136, 160], np.float32) * AMBL
        rip = ((XX * 3 + YY * 5 + FR * 2) % 11 < 2)
        pw = out * 0.66 + sky * 0.34 + Lm * 150 + rip[..., None] * 14.0
        out = np.where(pud[..., None], pw, out)
        edgep = pud & ~(np.roll(pud, 1, 0) & np.roll(pud, -1, 0) & np.roll(pud, 1, 1) & np.roll(pud, -1, 1)); out[edgep] *= 0.82
    if WX == 'fog':
        fogc = np.array({'day': (206, 210, 214), 'dusk': (196, 164, 150), 'night': (52, 64, 96)}[TIME], np.float32)
        ff = 0.20 + 0.34 * vnoise(cw_ * 0.4 + 1.2 * np.cos(PH), rw_ * 0.4 + 1.2 * np.sin(PH), 3) + 0.16 * (1 - YY / float(H))
        ff = ff * (1 - 0.55 * np.clip(zt / 5.0, 0, 1)) * (1 - 0.5 * np.clip(Lm.max(-1), 0, 1)); ff = np.where(em, ff * 0.35, ff); ff = np.where(mk, ff * 0.15, ff)
        ff = np.floor(np.clip(ff, 0, 0.8) * 9 + bay * 0.999) / 9.0
        out = out * (1 - ff[..., None]) + fogc * ff[..., None]
    out = np.clip(out, 0, 255)
    if WX == 'rain':
        rng = np.random.RandomState(5); rc = np.array([196, 210, 230], np.float32) * (0.35 + 0.65 * AMBL)
        for i_ in range(520):
            x0_ = rng.rand() * (W + 180); u0 = rng.rand(); k_ = 2 + (i_ % 2); ln = 7 + int(rng.rand() * 7); al = 0.30 + rng.rand() * 0.30
            u = (u0 + FR * k_ / float(NF)) % 1.0; y_ = u * (H + 40) - 20
            for j_ in range(ln):
                yy_ = int(y_ + j_); xx_ = int(x0_ - 0.3 * (y_ + j_))
                if 0 <= yy_ < H and 0 <= xx_ < W and not indoor[yy_, xx_]: out[yy_, xx_] = out[yy_, xx_] * (1 - al) + rc * al
        ys_, xs_ = np.nonzero(gnd); rs = np.random.RandomState(100 + FR // 2)
        for i_ in rs.randint(0, len(ys_), 150):
            y_, x_ = ys_[i_], xs_[i_]
            for dy_, dx_ in ((0, -1), (0, 1), (-1, 0)):
                if 0 <= y_ + dy_ < H and 0 <= x_ + dx_ < W: out[y_ + dy_, x_ + dx_] = out[y_ + dy_, x_ + dx_] * 0.55 + rc * 0.45
    if os.environ.get('WALK') == '1' and WALK:      # 把走得到的地面塗綠
        wk = WALK[0][np.clip(((rw_ - WALK[3]) * WALK[1]).astype(np.int32), 0, WALK[0].shape[0] - 1), np.clip(((cw_ - WALK[2]) * WALK[1]).astype(np.int32), 0, WALK[0].shape[1] - 1)] & (fk == 1) & (zt < 0.08) & (indoor if inside else True)
        out[wk] = out[wk] * 0.5 + np.array([50, 210, 90], np.float32) * 0.5
    if bounds:      # 地圖邊界外：兩格之內漸漸變成霧牆
        o_ = np.maximum(np.maximum(bounds[0] - cw_, cw_ - bounds[1]), np.maximum(bounds[2] - rw_, rw_ - bounds[3])) / 2.0 + 0.5 * (vnoise(cw_ * 0.7, rw_ * 0.7, 5) - 0.5)
        f_ = (np.floor(np.clip(o_, 0, 1) * 6 + bay * 0.999) / 6.0)[..., None]; out = out * (1 - f_) + np.array({'day': (206, 210, 214), 'dusk': (196, 164, 150), 'night': (40, 50, 78)}[TIME], np.float32) * f_
    im = Image.fromarray(out.astype(np.uint8))
    p_ = path or OUTF or 'iso_%s_%s.png' % (TIME, WX); im.save(p_); print('saved', p_)
    if os.environ.get('MASK') and mask:      # 建築在畫面上佔的範圍（屋頂＋牆），給「進屋時屋頂淡出」合成用
        c0_, c1_, r0_, r1_, re_, ze_ = mask; inc = (cw_ > c0_ - 0.7) & (cw_ < c1_ + 0.6)
        bm = ((cw_ > c0_) & (cw_ < c1_) & (rw_ > r0_) & (rw_ < r1_)) | (inc & (zt > 0.1) & (rw_ > r0_ - 0.8) & (rw_ < r1_ + 0.18)) | (inc & (rw_ < re_ + 0.1) & (zt > ze_ / 32.0 - 0.27))
        Image.fromarray((bm * 255).astype(np.uint8)).save(os.environ['MASK'])
