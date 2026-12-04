"""青霧藥林（地點 qingwu）：戶外、整個地點一張大地圖 30×24 格。北邊一面山壁（鐵脈）、山腳一道霧、山壁下松林；一條溪從北往西南流，
溪西是藥農棚（收草的敞棚、借宿的竹屋、一排蓑衣）；中間一塊林間空地；東緣紅莖的止血草；南邊一片葉背泛銀的清心葉。
用法：[VIEW=all|shed|ford|glade|iron|east|slope] [WALK=1] [GSTYLE=glint|near] python3 qingwu.py [day|dusk|night]。座標：c 往東、r 往南。
EXPORT=<repo 根目錄> VIEW=all：輸出遊戲用的 img/iso/qingwu_<時段>.png；白天那次另外輸出 qingwu_depth.png 和 js/iso_qingwu.js（格式比照灰窯鎮，SPEC-ART4 第 1 節）。
畫的東西對照 js/data.js 的 WILDS.qingwu、EXPLORE.qingwu、小地點 yj11／yj12／yj13／yj15（docs/design/scene-boards-huiyao-v0.1.md 4.4）。圖裡不放人。"""
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
VIEWS = {'all': None, 'shed': (5.0, 10.6), 'ford': (9.0, 14.5), 'glade': (16.5, 12.6), 'iron': (18.5, 6.2), 'east': (24.6, 10.6), 'slope': (16.5, 19.6)}
V = os.environ.get('VIEW', 'all'); V in VIEWS or sys.exit('VIEW 只能是：' + '、'.join(VIEWS))
EXP = os.environ.get('EXPORT'); CW, RH = 30, 24; FW, FH = 1984, 1200; FCAM = (896, 264)      # 整張圖的畫布與原點：地圖四周各留兩格，上面留岩壁和樹的高度
if EXP: os.environ['GSTYLE'] = 'bare'      # 遊戲用的底圖不畫星和名牌（哪個能採、剩多少由遊戲標）
if V == 'all': os.environ.setdefault('SIZE', '%dx%d' % (FW, FH))
os.environ.setdefault('WORLD', '-4,-4,38,32'); OUT = os.environ.setdefault('OUT', 'qingwu_%s.png' % V)
from iso import *
from kit import *
import kit.terrain as _T
from PIL import Image
camera(*(FCAM if V == 'all' else (FCAM[0] + round((398 - (VIEWS[V][0] - VIEWS[V][1]) * 32 - FCAM[0]) / 64) * 64, FCAM[1] + round((280 - (VIEWS[V][0] + VIEWS[V][1]) * 16 - FCAM[1]) / 64) * 64)))      # 局部鏡頭跟整張圖差 64 px 的整數倍，點陣花紋才對得上
WZ = 6

def pdist(c, r, pts):      # 到折線的距離（格）
    d = np.full(np.shape(c), 99.0, np.float32)
    for (a0, b0), (a1, b1) in zip(pts, pts[1:]):
        t = np.clip(((c - a0) * (a1 - a0) + (r - b0) * (b1 - b0)) / ((a1 - a0) ** 2 + (b1 - b0) ** 2), 0, 1); d = np.minimum(d, np.hypot(c - a0 - t * (a1 - a0), r - b0 - t * (b1 - b0)))
    return d
def spot(cf, rf, c0, r0, rc, rr, seed): return np.clip((1.1 - np.hypot((cf - c0) / rc, (rf - r0) / rr) - 0.5 * vnoise(cf * 1.7, rf * 1.7, seed)) * 3, 0, 1)      # 邊緣不整齊的一塊

# ---------- 地形：溪（從岩壁下的泉眼往西南流；中段一處淺灘踏石可以過）、路、林地 ----------
STREAM = [(10.6, 2.4), (10.2, 5.0), (9.0, 7.5), (8.4, 10.0), (7.6, 12.6), (6.6, 15.5), (5.6, 19.0), (4.6, 22.0), (3.4, 28.0)]; FORD = (7.6, 12.6)
def F(c, r):      # > 0.5 地｜-0.5～0.5 淺水（走得過）｜≤ -0.5 深水（走不過）；跟 kit.terrain.tilemap 回傳的場同一種用法
    c = np.asarray(c, np.float32); r = np.asarray(r, np.float32); d = pdist(c, r, STREAM)
    v = np.clip((d - 0.85 - 0.35 * vnoise(c * 0.9, r * 0.9, 71)) * 2.2 + 0.5, -1, 1.2) + 0.25 * (vnoise(c * 3.1, r * 3.1, 72) - 0.5)
    return np.where(np.hypot(c - FORD[0], (r - FORD[1]) * 1.5) < 1.7, np.maximum(v, -0.2), v)
ROADS = [[(31, 12.4), (25, 12.9), (20, 12.3), (16.5, 12.6), (12, 12.9), (9.2, 12.7), (6.0, 12.4), (5.3, 11.9)], [(6.0, 12.4), (3, 13.3), (-1, 13.6)], [(16.5, 12.6), (15.0, 15.5), (12.8, 19), (11.5, 22), (11.0, 25)]]      # 東口—空地—踏石—藥農棚；往西口；往西南口
TRAILS = [[(16.5, 12.6), (17.0, 9.0), (17.1, 4.4), (21.2, 4.6)], [(12.2, 12.9), (12.2, 10.2)], [(22, 12.5), (25.0, 11.4)], [(15.2, 15.2), (17.0, 20.6)], [(15.5, 14.5), (20.4, 16.4)], [(12.6, 19.2), (8.8, 17.9)], [(24.2, 12.0), (26.3, 9.2), (26.2, 7.3)]]      # 採藥人踩出來的小徑：通到每個採集點
EARTH = np.array([hx(x) for x in ['#4f4a3a', '#474234', '#55503e', '#3f3b30']])
def gtex(c, r):
    cf = c / float(U); rf = r / float(U); v = F(cf, rf); k = hsh(c // 9, r // 5) % 9; rgb = EARTH[np.where(k < 4, 0, np.where(k < 6, 1, np.where(k < 8, 2, 3)))]
    moss = vnoise(cf * 0.9, rf * 0.9, 21) + 0.3 * vnoise(cf * 3.7, rf * 3.7, 22); m = moss > 0.56      # 苔：大片的青綠
    rgb = np.where(m[..., None], rgb * 0.35 + hx('#44593c') * 0.65, rgb); rgb = np.where((m & (hsh(c // 3, r // 5) % 9 == 0))[..., None], hx('#5f7a4c'), rgb); rgb = np.where((m & (hsh(c // 3 + 7, r // 5) % 8 == 0))[..., None], hx('#35482f'), rgb)
    q = hsh(c // 3, r // 2) % 61; rgb = np.where((q == 0)[..., None], hx('#8a7a52'), np.where((q == 1)[..., None], hx('#a8783a') * 0.8, rgb))      # 落葉
    g = spot(cf, rf, 16.5, 12.7, 2.9, 2.0, 31)[..., None]; rgb = rgb * (1 - 0.45 * g) + hx('#6f7a48') * 0.45 * g      # 林間空地：短草，中間一塊生過火的灰
    g = spot(cf, rf, 16.6, 13.05, 0.42, 0.3, 32)[..., None]; rgb = rgb * (1 - 0.7 * g) + hx('#3a3632') * 0.7 * g
    g = spot(cf, rf, 25.3, 10.5, 2.7, 1.9, 33); rgb = rgb * (1 - 0.3 * g[..., None]) + hx('#5a1e1a') * 0.3 * g[..., None]      # 東緣的紅莖草（止血草叢 yj11）：貼地一片暗紅
    rgb = np.where(((g > 0.4) & (hsh(c // 2, r // 5) % 6 == 0))[..., None], hx('#7a2a22'), rgb); rgb = np.where(((g > 0.4) & (hsh(c // 2 + 3, r // 5) % 7 == 0))[..., None], hx('#3f6044'), rgb)
    g = spot(cf, rf, 17.0, 20.3, 5.2, 2.5, 34); rgb = rgb * (1 - 0.5 * g[..., None]) + hx('#3e5a3e') * (1.0 + 0.34 * np.clip((20.3 - rf) / 2.5, -1, 1))[..., None] * 0.5 * g[..., None]      # 南邊的清心葉坡（yj12）：靠北亮、靠南暗，葉背零星翻銀
    rgb = np.where(((g > 0.4) & (hsh(c // 3, r // 3) % 5 == 0))[..., None], hx('#56745a'), rgb); rgb = np.where(((g > 0.4) & (hsh(c // 2, r // 3 + 9) % 29 == 0))[..., None], hx('#a8c4b0'), rgb)
    for lines, wd, a in ((ROADS, 0.46, 0.85), (TRAILS, 0.2, 0.5)):      # 路：踩實的土，邊上不整齊
        d = np.minimum.reduce([pdist(cf, rf, p) for p in lines]); p = (np.clip((wd + 0.22 * vnoise(cf * 1.3, rf * 1.3, 35) - d) / 0.18, 0, 1) * a)[..., None]
        rd = hx('#7a6e58') * (0.9 + 0.2 * vnoise(cf * 2.3, rf * 2.3, 36))[..., None]; rd = np.where((hsh(c // 4, r // 3) % 41 == 0)[..., None], hx('#9a927f'), rd); rgb = rgb * (1 - p) + rd * p
    wet = np.clip((0.95 - v) / 0.45, 0, 1); rgb = rgb * (1 - 0.3 * wet[..., None])      # 越靠水越濕
    rgb = np.where(((v < 0.75) & (hsh(c // 3, r // 2) % 7 == 0))[..., None], hx('#8a8378'), rgb)      # 溪邊的卵石
    return rgb * (0.93 + 0.14 * vnoise(cf * 0.6, rf * 0.6, 37))[..., None]
_T.WCOL = np.array([hx(x) for x in ['#5a7a70', '#44685f', '#33564f', '#284840', '#1c3430']])      # 山溪的水色（kit 預設的是沼澤的黑綠）
ground(gtex); marsh(F, WZ)

# ---------- 北邊的山壁：不是用方塊疊的，是一張連續的高度場（山腳一面陡壁、往北一層一層不規則的岩階、幾道往下切的溝），每個像素沿視線找它看到山的哪一點 ----------
# 鐵脈那兩段（藥林鐵脈 yj13、礦脈 m1）岩面往下淌鏽痕；泉眼那道溝掛一道水；崖腳幾顆崩下來的大石
RK = np.array([hx(x) for x in ['#5e584f', '#655f55', '#6e675d', '#777065']]); GS = 32; GC0, GR0 = -4.0, -4.0; GCN, GRN = 38 * GS, int(9.6 * GS); ZMAX = 200
_gr, _gc = np.mgrid[0:GRN, 0:GCN]; _c = ((_gc + 0.5) / GS + GC0).astype(np.float32); _r = ((_gr + 0.5) / GS + GR0).astype(np.float32)
def foot(c): return 2.6 + 0.4 * np.sin(c * 0.9) + 0.2 * np.sin(c * 2.3 + 1) + 0.5 * (vnoise(c * 1.7, c * 0 + 3.0, 94) - 0.5) - 0.9 * np.exp(-((c - 10.6) / 0.9) ** 2)      # 山腳線在哪個 r；泉眼那裡凹進去
_d = foot(_c) - _r + 0.4 * (vnoise(_c * 2.1, _r * 2.1, 95) - 0.5)      # 往山裡走了幾格
CH = (46 + 50 * vnoise(_c * 0.42, _c * 0 + 7.0, 96) + 18 * vnoise(_c * 1.9, _r * 0.6, 97)) * np.clip(_d / 0.35, 0, 1) ** 0.6 + 17 * np.clip(_d - 0.35, 0, None) + 38 * (vnoise(_c * 0.9, _r * 0.9, 98) - 0.4) * np.clip(_d / 1.2, 0, 1)
CH = CH * (1 - 0.5 * np.clip(1 - np.abs(vnoise(_c * 0.8, _r * 0.25, 99) - 0.5) * 9, 0, 1) * np.clip(_d / 0.8, 0, 1))      # 溝
_q = np.floor(CH / 13.0) * 13; CH = np.where(_d > 0, np.clip(_q + 13 * np.clip(((CH - _q) / 13.0 - 0.55) / 0.45, 0, 1), 0, ZMAX - 4), 0)      # 岩階：每 13 px 一層，階面平、階邊陡，邊線跟著雜訊走所以不整齊
for a, b, hgt, rc in ((1.2, 3.3, 22, 0.55), (6.8, 3.4, 28, 0.6), (13.3, 3.6, 24, 0.55), (24.1, 3.5, 30, 0.65), (28.7, 3.6, 20, 0.5), (3.6, 3.5, 12, 0.35), (19.6, 3.9, 11, 0.3), (26.4, 3.7, 13, 0.35)):      # 崩下來的大石：圓頂的小丘
    CH = np.maximum(CH, hgt * np.clip(1 - ((_c - a) / rc) ** 2 - ((_r - b) / (rc * 0.7)) ** 2 - 0.25 * (vnoise(_c * 5, _r * 5, 100) - 0.5), 0, 1) ** 0.5)
def cliff_h(c, r): c = np.asarray(c, np.float32); r = np.asarray(r, np.float32); return np.where(r < GR0 + GRN / float(GS), CH[np.clip(((r - GR0) * GS).astype(np.int64), 0, GRN - 1), np.clip(((c - GC0) * GS).astype(np.int64), 0, GCN - 1)], 0)
def _cliff():
    ys, xs = np.nonzero((2 * YP - XP) / float(U) < 4.6 + ZMAX / 32.0); xp = XP[ys, xs].astype(np.float32); yp = YP[ys, xs].astype(np.float32); zh = np.zeros(len(ys), np.int32)
    for z in range(ZMAX, 0, -1):      # 從靠鏡頭的那一頭往裡找：第一個「山比視線高」的點就是看到的那一點
        m = (zh == 0) & (cliff_h((xp + 2 * (yp + z)) / U, (2 * (yp + z) - xp) / U) >= z); zh[m] = z
    k = zh > 0; ys, xs, xp, yp, z = ys[k], xs[k], xp[k], yp[k], zh[k].astype(np.float32); c = (xp + 2 * (yp + z)) / U; r = (2 * (yp + z) - xp) / U; e = 2.0 / GS
    over = cliff_h(c, r) - z; ds = z - cliff_h(c, r + e); de = z - cliff_h(c + e, r); wall = over > 2.5      # wall＝視線撞在岩階的側面上
    gs = cliff_h(c, r - 2 * e) - cliff_h(c, r + 2 * e); ge = cliff_h(c - 2 * e, r) - cliff_h(c + 2 * e, r)      # 階面上的緩坡往哪邊低
    kind = np.where(wall, np.where(ds >= de, 2, 3), np.where((np.abs(gs) < 5) & (np.abs(ge) < 5), 1, np.where(np.abs(gs) >= np.abs(ge), np.where(gs > 0, 5, 1), np.where(ge > 0, 6, 7)))).astype(np.int8)
    zi = z.astype(np.int64); bnd = (zi + (vnoise(c * 0.8, r * 0.8, 101) * 9).astype(np.int64)) // 5; rgb = RK[hsh(bnd, (c * 1.5).astype(np.int64)) % 4].copy()
    rgb = np.where((wall & (zi % 13 == 12))[..., None], rgb * 1.16, rgb); rgb = np.where((wall & (vnoise(c * 7 + r * 7, z / 24.0, 102) > 0.76) & (hsh((c * 32).astype(np.int64) // 2, zi // 3) % 4 > 0))[..., None], hx('#3f3a34'), rgb)      # 階邊的亮稜、直的裂隙
    n = vnoise(c * 1.6, r * 1.6, 103) + 0.3 * vnoise(c * 6, r * 6, 104); tp = np.where((n > 0.62)[..., None], hx('#4a5e40'), np.where((n > 0.46)[..., None], hx('#566638') * 0.5 + hx('#7d776b') * 0.5, hx('#827b6f'))); rgb = np.where(wall[..., None], rgb, tp)      # 階面：石頭上一塊一塊的苔
    rgb = np.where((wall & (z < 16) & (vnoise(c * 4, r * 4, 105) > 0.5) & ((xs + ys) % 2 == 0))[..., None], hx('#566638'), rgb)      # 崖腳的濕苔
    rust = wall & (((c > 15.0) & (c < 19.2)) | ((c > 20.2) & (c < 22.4))) & (foot(c) - r < 1.3) & (vnoise(c * 6.0, c * 0 + 0.3, 106) > 0.58); a = (np.clip(z / 55.0, 0.2, 1) * 0.75)[..., None]; rgb = np.where(rust[..., None], rgb * (1 - a) + hx('#8a4a2a') * a, rgb)
    fall = (np.abs(c - 10.62 - 0.07 * np.sin(z / 6.0)) < 0.1) & (foot(c) - r < 1.7) & (z > 3); rgb = np.where(fall[..., None], np.where(((xs + zi // 2) % 3 == 0)[..., None], hx('#b8d0d0'), hx('#86aaa8')), rgb)      # 不能用窗格的顏色：引擎會在黃昏和夜裡把它當成亮著的窗
    rgb = rgb * (0.86 + 0.28 * vnoise(c * 1.1, r * 1.1 + z / 50.0, 107))[..., None]; D = yp + 2 * z; m = D > zb[ys, xs]; ys, xs = ys[m], xs[m]
    col[ys, xs] = rgb[m]; zb[ys, xs] = D[m]; oid[ys, xs] = CID; fk[ys, xs] = kind[m]
    cm = oid == CID; jump = np.zeros((H, W), bool)      # 岩階之間的交界描一條深線（同一個物件，引擎不會自己描）
    for dy, dx in ((1, 0), (0, 1), (0, -1)): jump |= cm & (np.roll(np.roll(zb, dy, 0), dx, 1) < zb - 9)
    col[jump] = col[jump] * 0.5
CID = newid(False); _cliff()
def _cliffshade(hm, C0, R0, HS): gr, gc = np.mgrid[0:hm.shape[0], 0:hm.shape[1]]; hm[...] = np.maximum(hm, cliff_h((gc + 0.5) / HS + C0, (gr + 0.5) / HS + R0) / 32.0)
HMAPS.append(_cliffshade)

# ---------- 樹：松為主（一叢一叢的平頂松針），夾幾棵闊葉；每棵的高矮、歪斜、左右都不一樣 ----------
PIN = [0x5a8058, 0x3f6044, 0x2a4030, 0x1f2a24]; TRK = [0x8a5e3c, 0x5c3d28, 0x3a2619]; _PINE = {}
def pine_img(seed, h):
    """用程式長一棵松（原生解析度）：一根微彎的幹，左右交錯幾層平頂的松針，越上面越小；受光面在左上。"""
    if (seed, h) in _PINE: return _PINE[(seed, h)]
    rng = np.random.RandomState(seed * 17 + 3); Wd, Hd = 100, h + 8; a = np.full((Hd, Wd), -1, np.int64); lean = rng.uniform(-0.14, 0.14); wob = rng.uniform(0, 6.28)
    tx = lambda y: Wd // 2 + lean * (Hd - 1 - y) + 2.2 * np.sin((Hd - 1 - y) / float(h) * 4 + wob)
    for y in range(Hd - 1, Hd - 1 - int(h * 0.93), -1):
        t = (Hd - 1 - y) / float(h); wd = max(1, int(round(4.2 * (1 - t * 0.8) + (2 if t < 0.04 else 0)))); x0 = int(round(tx(y) - wd / 2.0))
        for i in range(wd): a[y, x0 + i] = TRK[0 if i == 0 and wd > 2 else (2 if i == wd - 1 and wd > 1 else 1)]
    n = rng.randint(5, 8); side = 1 if rng.rand() < 0.5 else -1
    for k in range(n):
        t = 0.3 + 0.67 * k / (n - 1.0) + rng.uniform(-0.03, 0.03); y = Hd - 1 - t * h; rx = (25 - 14 * k / (n - 1.0)) * rng.uniform(0.85, 1.15) * (h / 90.0) ** 0.5; ry = rx * rng.uniform(0.5, 0.62)
        x = tx(int(y)) + (side * rx * rng.uniform(0.1, 0.35) if k < n - 1 else 0); side = -side; nz = rng.uniform(-0.2, 0.2, (Hd, Wd))
        for j in range(max(0, int(y - ry - 1)), min(Hd, int(y + ry * 0.6) + 2)):
            for i in range(max(0, int(x - rx - 1)), min(Wd, int(x + rx) + 2)):
                u = (i - x) / rx; vv = (j - y) / ry; e = u * u + (vv * vv if vv < 0 else (vv / 0.55) ** 2)
                if e < 1 and not (e > 0.66 and (i * 7 + j * 13 + seed) % 3 == 0): s = -vv * 0.75 - u * 0.5 + nz[j, i]; a[j, i] = PIN[3] if vv > 0.22 else PIN[0 if s > 0.6 else (1 if s > -0.05 else 2)]
    xs = np.nonzero((a >= 0).any(0))[0]; lo = max(0, xs.min() - 1); _PINE[(seed, h)] = (a[:, lo:xs.max() + 2], Wd // 2 - lo - (xs.max() + 2 - lo) // 2); return _PINE[(seed, h)]
CANOPY = []      # [(c, r, 高px)]：樹冠底下照不到太陽（只影響光影，不擋路；擋路的只有樹幹）
def pine(c, r, h, seed, z=0):
    a, dx = pine_img(seed, h); fl = seed % 2 == 0; sprite(sway(a, 0.8, seed), c, r, z, outline=True, dx=-dx if fl else dx, dy=2, flip=fl)
    if z == 0: blob_shadow(c, r, 12, 5, int(h * 0.8)); CANOPY.append((c, r, h * 0.7))
def _canopy(hm, C0, R0, HS):
    gr, gc = np.mgrid[0:hm.shape[0], 0:hm.shape[1]]; cc = (gc + 0.5) / HS + C0; rr = (gr + 0.5) / HS + R0
    for c, r, h in CANOPY: m = np.hypot(cc - c, rr - r) < 0.5; hm[m] = np.maximum(hm[m], h / 32.0)
HMAPS.append(_canopy)

# ---------- 站位：出入口、空地、採集點、藥農棚（名字給 js/iso_qingwu.js 的 pts；ids＝對到遊戲資料的哪一筆） ----------
# 採集點＝(名字, 種類, 位置, 人站哪, 幾份, 遊戲裡的 id)。份數照 js/data.js：WILDS.qingwu.points（h1、h2、m1、t1）、EXPLORE.qingwu 的毒藤 x1、小地點 YJ-11／12／13（js/sites_data.js）
GATHER = [('藥叢', 'zx', (12.2, 9.3), (12.2, 10.1), 3, 'h1'), ('清心叢', 'qx', (20.6, 15.6), (20.6, 16.4), 3, 'h2'), ('礦脈', 'iron', (21.2, 3.85), (21.2, 4.65), 1, 'm1'), ('獸跡', 'track', (8.1, 17.4), (8.7, 17.9), 1, 't1'),
          ('毒藤', 'vine', (26.2, 6.4), (26.2, 7.2), 2, 'x1'), ('止血草叢', 'zx', (25.4, 10.4), (25.0, 11.3), 2, 'yj11'), ('清心葉坡', 'qx', (17.4, 20.0), (17.0, 20.8), 2, 'yj12'), ('藥林鐵脈', 'iron', (17.0, 3.7), (17.0, 4.5), 2, 'yj13')]
T = dict({'東口': (29.4, 12.5), '西口': (0.5, 13.5), '西南口': (11.1, 23.2), '林間空地': (16.5, 12.6), '藥農棚收草': (5.25, 11.8), '藥農棚借宿': (2.4, 9.85), '倒木': (19.7, 13.9), '破簍': (13.5, 11.7), '溪邊取水': (9.7, 10.9), '踏石東岸': (9.2, 12.7), '踏石西岸': (6.1, 12.4),
          '野採一': (14.0, 15.9), '野採二': (22.0, 9.4), '野採三': (10.4, 20.6), '野採四': (22.4, 18.4)}, **{g[0]: g[3] for g in GATHER})
IDS = dict({'東口': 'chakou', '西口': 'guyao', '西南口': 'kugu', '林間空地': 'fire', '藥農棚收草': 'yj15_0', '藥農棚借宿': 'yj15_1', '倒木': 'wood', '破簍': 'look', '溪邊取水': 'water'}, **{g[0]: g[5] for g in GATHER})
KEEP = list(T.values()) + [g[2] for g in GATHER]      # 這些點的正前方（畫面上的下方）不種樹，免得被擋住
def clear_of(c, r, wide=1.25, deep=3.6):      # 種在 (c, r) 的樹會不會擋到重要的點、壓到路或水
    if F(c, r) < 0.9 or cliff_h(c, r + 0.3) > 0 or min(pdist(c, r, p) for p in ROADS) < 1.0 or min(pdist(c, r, p) for p in TRAILS) < 0.85: return False
    if np.hypot(c - 16.5, (r - 12.7) * 1.3) < 2.8 or (c < 7.6 and 6.6 < r < 12.6) or np.hypot((c - 17.0) / 5.6, (r - 20.4) / 2.6) < 1 or np.hypot((c - 25.3) / 2.6, (r - 10.5) / 1.8) < 1: return False      # 空地、藥農棚的院子、清心葉坡、紅莖草
    return all(not (-0.9 < ((c - a) + (r - b)) / 2.0 < deep and abs((c - a) - (r - b)) < wide) for a, b in KEEP)
_rg = np.random.RandomState(11); TREES = []
for c0, c1, r0, r1, n in ((0, 30, 3.0, 6.6, 44), (21, 30, 3.4, 9.6, 20), (24.5, 30, 13.8, 24, 30), (0, 5.2, 14.2, 24, 20), (9.8, 14.5, 5.5, 11, 9), (9, 14, 14.2, 19, 7), (18.5, 24, 6.4, 11, 9), (19, 24.5, 13.6, 17.6, 7), (6.5, 12, 20.5, 24, 6), (21, 25, 21.6, 24, 4), (0, 8, 6.6, 7.6, 3)):
    for _ in range(n * 6):
        if sum(1 for t in TREES if c0 <= t[0] < c1 and r0 <= t[1] < r1) >= n: break
        c, r = _rg.uniform(c0, c1), _rg.uniform(r0, r1)
        if clear_of(c, r) and all(np.hypot(c - t[0], r - t[1]) > 1.25 for t in TREES): TREES.append((c, r))
for i, (c, r) in enumerate(TREES):
    if i % 7 == 3: dead_tree(c, r, i % 2 == 0, seed=i, h=54 + (i * 29) % 26, leaf=0.9, moss=0.3)      # 闊葉
    else: pine(c, r, 60 + (i * 37) % 48, i)
_n = 0      # 山壁上的矮松：長在平的岩階上，一叢一叢，疏密不一
for i in range(900):
    c, r = _rg.uniform(-2, 32), _rg.uniform(-2.6, 3.2); z = float(cliff_h(c, r))
    if z > 30 and foot(np.float32(c)) - r > 0.5 and abs(float(cliff_h(c, r + 0.25)) - z) < 4 and abs(float(cliff_h(c + 0.25, r)) - z) < 4 and vnoise(np.float32(c * 0.45), np.float32(r * 0.6), 108) > 0.47 and all(np.hypot(c - t[0], r - t[1]) > 0.75 for t in TREES[-_n:] if _n):
        TREES.append((c, r)); _n += 1; pine(c, r, 38 + (i * 11) % 26, 200 + i, z)

# ---------- 藥農棚（yj15）：借宿的竹屋、收草的敞棚（四柱一片草頂、北面一道竹牆、前面一張櫃檯）、一排蓑衣、曬藥的竹匾 ----------
RF1 = stilt_house(1.2, 3.6, 7.7, 9.2, z=0, wh=38, door=0.5)
SC0, SC1, SR0, SR1 = 4.2, 6.3, 8.7, 10.0; PST = (hx('#9a8a66'), hx('#6a5c40'), hx('#3a3020'))
wl = planks(int((SC1 - SC0) * 32), 30, BAM, 5, True, None, 3); rect(wl, 0, 6, wl.shape[1], 8, '#5c4a30'); rect(wl, 0, 20, wl.shape[1], 22, '#5c4a30'); box(SC0, SC1, SR0, SR0 + 0.08, 0, 30, hx('#6a5c40'), wl, hx('#4a3f2a'))
for cc, rr in ((SC0, SR0), (SC1 - 0.12, SR0), (SC0, SR1 - 0.12), (SC1 - 0.12, SR1 - 0.12)): box(cc, cc + 0.12, rr, rr + 0.12, 0, 32, *PST)
lean_roof(SC0 - 0.1, SC1 + 0.1, SR0 - 0.1, SR1 + 0.1, 32 + 8 * (SR1 - SR0 + 0.65), 'thatch', k=8, moss=5)
box(SC0 + 0.3, SC1 - 0.3, 10.75, 11.1, 0, 16, plank_top(SC0, 10.75, True, pw=7), planks(int((SC1 - SC0 - 0.6) * 32), 16, WOOD, 8, True, '#b98a5a', 2), hx('#523621'))      # 櫃檯擺在簷外（擺在棚裡會被草頂整個蓋住）：上面一簍草、一把戥子
sprite(icon('basket'), 4.9, 10.93, 16, dy=4); sprite(icon('herb_zx'), 5.45, 10.93, 16, dy=4); sprite(SCALE, 5.85, 10.93, 16, dy=2)
CAPE = spr(['...kk...', '..cCCc..', '.cCCCCc.', '.cCcCCc.', 'cCCCcCCc', 'cCcCCCcd', 'cCCCcCCd', 'cdCdcdCd', 'd.d.d.dd'], {'k': '#3a2619', 'C': '#c9a474', 'c': '#a8783a', 'd': '#7a5a3a'}, True)
for cc in (0.7, 3.1): box(cc, cc + 0.08, 11.3, 11.38, 0, 36, *PST)
box(0.7, 3.18, 11.32, 11.36, 34, 36, *PST, shadow=False)
for i in range(4): sprite(sway(CAPE, 0.8, i * 1.3, 2, True), 1.05 + i * 0.6, 11.36, 34 - CAPE.shape[0] - (i % 2), outline=True, bias=1.0, flip=i % 2 == 1)      # 一排蓑衣（暖色，在一片青綠裡）
JARC = (['#4a2e1e', '#8a5a36', '#6a4228', '#4a2e1e', '#33201a'], ['#1d1210', '#3a2619', '#8a5a36'])
cyl(3.95, 9.75, 14, 12, *JARC, None, 0, False); sprite(icon('basket'), 1.5, 9.7, 0, dy=2); sprite(icon('basket'), 3.3, 10.3, 0, dy=2, flip=True)
tray(6.9, 10.3, 0, '#7a2a22', '#a8553a'); tray(7.0, 10.95, 0, '#3f6044', '#7ea070'); woodpile(0.7, 1.05, 8.0, 9.0, 16)
EMIS.add(sprite(MARSH_LAMP, 6.24, 10.0, 22, bias=2.0))      # 棚柱上一盞油燈（夜裡整片林子只有這一盞）

# ---------- 採集點：止血草（紅莖）、清心葉（葉背銀白）、鐵（鏽橘）、毒藤（紫）、獸跡（泥地上的爪印）。規矩見 kit/gather.py ----------
NAME['iron'] = '礦脈'      # kit 裡叫沼鐵，這裡是岩壁下的鏽色露頭
HERB = {'zx': spr(['.g...g.', 'gGg.gGg', '.gR.Rg.', '..RgR..', '.gR.Rg.', '..R.R..', '..RRR..', '...R...'], {'g': '#3f6044', 'G': '#7ea070', 'R': '#c2443a'}, True),      # 識別色：朱紅的莖
        'qx': spr(['.S...S.', 'SsS.SsS', '.SsSsS.', '.sSgSs.', 'SsSgsS.', '.S.g.S.', '..ggg..', '...g...'], {'S': '#e4f0e6', 's': '#9cc4a8', 'g': '#3f6044'}, True)}      # 識別色：泛銀的葉背
STUB = spr(['.g.g.g.', 'gdgdgdg', '.ddddd.'], {'g': '#3f6044', 'd': '#2a4030'}, True, False)      # 採過以後剩下的草根
PAW = spr(['.k.k.k.', 'k.....k', '..kkk..', '.kkkkk.', '..kkk..'], {'k': '#1d1a16'}, False)
HNAME = {'zx': '止血草', 'qx': '清心葉', 'track': '獸跡'}
for name, kind, (c, r), st, left, gid in GATHER:
    if kind in ('iron', 'vine'): node(kind, c, r, left, st); NODES[-1] = (name,) + NODES[-1][1:]; continue
    NODES.append((name, kind, (c, r), st, left)); near = STYLE == 'near'; res = lambda a, dx, dy, **k: sprite(lit_edge(a) if near else a, c, r, 0, dx=dx, dy=dy + near, o=MID, **k)
    if kind == 'track':
        for i, (dx, dy) in enumerate(((-16, -6), (-6, 0), (5, -7), (15, -1))): res(np.where(PAW >= 0, 0xc4b48c, -1), dx + 1, dy + 1, bias=0.1); res(PAW, dx, dy, bias=0.2)      # 爪印：深色的印子，邊上一圈翻起來的淺色濕泥（夜裡靠這一圈才看得到）
    else:
        offs = ((-10, -1), (9, -3), (0, 4))
        for dx, dy in offs[left:]: sprite(STUB, c, r, 0, dx=dx, dy=dy)
        for i, (dx, dy) in enumerate(offs[:left]): res(sway(HERB[kind], 0.7, i * 2.0, 2), dx, dy, bias=1.0 + i, flip=i == 1)
    if left and STYLE == 'glint': sprite(STAR[0], c, r, 0, dx=7, dy=-18 if kind != 'track' else -8, bias=6.0, o=MID)
    if left and near: sprite(label(HNAME[kind]), c, r, 0, dy=-34, bias=9.0, o=MID)

# ---------- 林子裡的東西：倒木（柴）、藥農丟的破簍（翻找處）、踏石、石頭、蕨、蘆葦、螢火 ----------
log(19.7, 13.35); log(20.5, 13.1, 0, True); sprite(icon('basket'), 13.5, 11.2, 0, dy=2, flip=True); rock(13.95, 11.05, 1)
for i, (cc, rr) in enumerate(((6.6, 12.45), (7.1, 12.75), (7.6, 12.5), (8.1, 12.8), (8.6, 12.6))): sprite(ROCK[1 + i % 2], cc, rr, -WZ + 1, flip=i % 2 == 0)      # 踏石：不擋路，所以不登記成障礙
for i, (cc, rr) in enumerate(((10.3, 4.6), (9.4, 6.7), (8.9, 8.9), (7.2, 14.6), (6.3, 17.2), (5.5, 20.3), (4.4, 22.9))): sprite(ROCK[i % 3], cc, rr, -WZ, flip=i % 2 == 1)      # 溪裡露出水面的石頭
for i, (cc, rr) in enumerate(((11.6, 6.2), (18.3, 8.2), (23.4, 13.5), (14.6, 18.2), (3.4, 15.2), (27.6, 9.2), (9.8, 15.8), (20.2, 22.9), (15.6, 4.6))): rock(cc, rr, i, flip=i % 2 == 0)
for i, t in enumerate(np.linspace(0.04, 0.9, 16)):      # 溪兩岸的蘆葦（踏石附近不長）
    j = t * (len(STREAM) - 1); a = STREAM[int(j)]; b = STREAM[int(j) + 1]; cc = a[0] + (b[0] - a[0]) * (j % 1) + (1.25 if i % 2 else -1.2); rr = a[1] + (b[1] - a[1]) * (j % 1)
    if abs(rr - FORD[1]) > 2.2 and not (cc < 7.6 and 7.2 < rr < 12.6): reeds(cc, rr, 4 + i % 3, 0.4, i, 0 if F(cc, rr) > 0.5 else -WZ)
FERN = spr(['..l...L..', 'l.lL.Ll.l', '.llLlLl..', '..lLLl...'], {'l': '#3f6044', 'L': '#5a8058'}, True, False)
for i in range(170):      # 樹下的蕨和草
    c, r = _rg.uniform(0, 30), _rg.uniform(3.4, 24)
    if F(c, r) > 0.8 and min(pdist(c, r, p) for p in ROADS) > 0.7 and np.hypot(c - 16.5, r - 12.7) > 1.6: sprite(FERN if i % 3 else TUFT, c, r, 0, flip=i % 2 == 0)
fireflies([(9.4, 9.2), (8.9, 11.6), (6.2, 13.9), (7.6, 16.4), (5.0, 18.6), (11.2, 12.2), (13.0, 8.6), (16.0, 19.4), (19.2, 20.6)])

# ---------- 動線：從東口（野徑岔口那一邊）進來，每個站位都要走得到；地圖外面、岩壁、深水走不過（淺灘踏石可以） ----------
walk_check(T['東口'], T, block=[(-4, 0.1, -4, 28), (29.9, 34, -4, 28), (-4, 34, 23.9, 28)], blockf=lambda c, r: (F(c, r) <= -0.5) | (cliff_h(c, r) > 5))
WARM = (1.0, 0.8, 0.45); LAMPS = [(6.2, 10.3)]
render([(6.2, 10.35, 28, WARM, 5.0, 1.6), (2.4, 9.5, 22, WARM, 3.0, 0.9)], roofs=[RF1['roofs']], bounds=(-1, CW + 1, -1, RH + 1))

# ---------- 青霧（這個地點的主角）：山腳一道厚的霧帶、漫到岩壁腰上；林子裡一縷一縷橫著飄的霧氣；溪上一層薄霧；白天有幾道從樹縫斜下來的光。
# 白天青白、黃昏粉橘、夜裡發藍。路上、站位和採集點附近霧變薄（看得清腳下），採集點和燈不蓋。算好的圖上再疊 ----------
z_ = (zb - YP) / 2.0; cw = (XP + 2 * (YP + z_)) / float(U); rw = (2 * (YP + z_) - XP) / float(U); bay = np.array([[0, 2], [3, 1]], np.float32)[YY % 2, XX % 2] / 4.0
near = np.minimum(np.minimum.reduce([pdist(cw, rw, p) for p in ROADS]), np.minimum.reduce([np.hypot(cw - a, rw - b) for a, b in KEEP])); thin = 0.25 + 0.75 * np.clip((near - 0.5) / 1.6, 0, 1)
ff = 0.85 * np.exp(-((rw - foot(cw) - 1.0) / 1.7) ** 2) * (0.5 + 0.5 * thin) + (0.6 * np.clip((vnoise(cw * 0.2 + 5.0, rw * 0.7, 91) - 0.4) * 3.2, 0, 1) + 0.34 * np.exp(-(pdist(cw, rw, STREAM) / 1.5) ** 2) + 0.07) * thin
ff = ff * (0.6 + 0.6 * vnoise(cw * 0.5, rw * 1.1, 92)) * (1 - 0.92 * np.clip(z_ / 85.0, 0, 1)) * np.where(np.isin(oid, list(MARK)), 0.12, 1.0) * np.where(np.isin(oid, list(EMIS)), 0.3, 1.0) * (1 - 0.6 * np.clip(1 - np.hypot(cw - 6.2, rw - 10.3) / 3.0, 0, 1) * NIGHT)
ff = np.clip(ff, 0, 0.84) * np.clip(np.minimum(np.minimum(cw + 1, CW + 1 - cw), np.minimum(rw + 1, RH + 1 - rw)) / 1.5, 0, 1); fq = (np.floor(ff * 9 + bay * 0.999) / 9.0)[..., None]
im = np.asarray(Image.open(OUT).convert('RGB')).astype(np.float32)
if TIME == 'dusk': im = im * np.array([0.94, 1.03, 1.07], np.float32)      # 引擎的黃昏整片偏紅褐，這裡把青綠拉回來一點
im = im * (1 - fq) + np.array({'day': (190, 214, 206), 'dusk': (216, 176, 152), 'night': (50, 70, 106)}[TIME], np.float32) * fq
if TIME != 'night':      # 光柱：只有霧裡看得到
    sh = np.clip((vnoise((XX - 0.6 * YY) / 20.0, YY * 0.0 + 2.0, 93) - 0.7) * 6, 0, 1) * np.clip(ff * 2.2 - 0.25, 0, 1) * (rw > 3.2) * (rw < 12) * (0.5 + 0.5 * vnoise(cw * 0.3, rw * 0.3, 109) > 0.74); im = im + (np.floor(sh * 3 + bay * 0.999) / 3.0)[..., None] * np.array([26, 25, 14], np.float32)
Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).save(OUT)

# ---------- 自我檢查：每個站位站一個人（24×44 px）至少露出六成；每個採集點的資源在圖上看得到 ----------
def seen(c, r):
    x, y = scr(c, r); n = v = 0
    for j in range(44):
        for i in range(-12, 12):
            if 0 <= y - j < H and 0 <= x + i < W: n += 1; v += zb[y - j, x + i] <= (c + r) * 16 + j + 2
    return v / float(n) if n > 400 else None      # 不在這個鏡頭裡的不算
BAD = ['%s 只露出 %d%%' % (k, seen(*p) * 100) for k, p in T.items() if seen(*p) is not None and seen(*p) < 0.6]
for name, kind, (c, r), st, left in NODES:
    x, y = scr(c, r)
    if 40 < x < W - 40 and 100 < y < H - 10 and left and (oid[y - 96:y + 8, x - 30:x + 30] == MID).sum() < 12: BAD.append(name + ' 的資源被擋住')
assert not BAD, '被擋住：' + '、'.join(BAD)
print('checked', V, TIME, '站位 %d 個都走得到、看得到' % len(T))

if EXP:      # 輸出遊戲用的檔（格式比照 town.py：底圖三個時段、深度圖、js 資料）
    import base64, json
    assert V == 'all' and (W, H) == (FW, FH), 'EXPORT 只能配 VIEW=all'; os.makedirs(EXP + '/img/iso', exist_ok=True)
    Image.open(OUT).convert('RGB').save('%s/img/iso/qingwu_%s.png' % (EXP, TIME), optimize=True)
    if TIME == 'day':
        d = np.where(zb < -1e8, 0, np.clip((zb + 512) * 16, 1, 65535)).astype(np.uint16)      # 深度＝(c+r)×16＋z（px），加 512 再乘 16：R 高位、G 低位
        Image.fromarray(np.dstack([d >> 8, d & 255, np.zeros_like(d)]).astype(np.uint8)).save(EXP + '/img/iso/qingwu_depth.png', optimize=True)
        g = WALK[0]; J = dict(w=W, h=H, ox=FCAM[0], oy=FCAM[1], tz=0, te=0, steps=[], doors={k: T[k] for k in ('藥農棚收草', '藥農棚借宿')}, pts=T, ids=IDS, lamps=[list(p) for p in LAMPS], inside={},
                              gather=[dict(name=n, id=i, kind=k, at=p, max=m) for n, k, p, s, m, i in GATHER], walk=dict(c0=WORLD[0], r0=WORLD[1], hs=WALK[1], w=g.shape[1], h=g.shape[0], bits=base64.b64encode(np.packbits(g).tobytes()).decode()))
        open(EXP + '/js/iso_qingwu.js', 'w').write("/* 產生檔，不要手改：EXPORT=<repo 根目錄> VIEW=all python3 .claude/skills/shanhai-iso-scene/scripts/drafts/qingwu.py day（格式比照 js/iso_huiyao.js，SPEC-ART4 第 1 節）。\n * 青霧藥林斜視角場景的原點、可走格（每格 1/%d 格，bits 是逐列打包的位元）、站位 pts（格座標 [c, r]）、ids（站位對到遊戲資料的哪一筆）、gather（採集點畫在哪、畫了幾份）。 */\n'use strict';\n(window.SHL_ISO_DATA = window.SHL_ISO_DATA || {}).qingwu = %s;\n" % (WALK[1], json.dumps(J, ensure_ascii=False)))
    print('exported', TIME)
