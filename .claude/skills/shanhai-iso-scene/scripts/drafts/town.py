"""灰窯鎮草稿第二版：建築改成「小佔地、往上疊、多個量體、屋頂各不相同」。牆面是自動排的（門、窗、柱），還不是細修。
用法：[VIEW=all|kiln|plaza|west] [WALK=1] python3 town.py [day|dusk|night]。座標：c 往東、r 往南；北坡窯場比鎮上高 TZ px，坡腳在 r=TE。"""
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
VIEWS = {'all': None, 'kiln': (30.0, 13.0), 'plaza': (31.5, 30.0), 'west': (9.0, 23.0), 'inn': (44.0, 20.5), 'yard': (41.5, 8.5), 'smithy': (5.2, 20.0), 'clay': (13.0, 8.5), 'apoth': (9.5, 31.3), 'tanner': (44.7, 31.8), 'yamen': (23.5, 30.2), 'guild': (17.2, 19.2), 'south': (30.0, 34.5), 'morning': (36.2, 31.4)}
V = os.environ.get('VIEW', 'all'); V in VIEWS or sys.exit('VIEW 只能是：' + '、'.join(VIEWS))
EXP = os.environ.get('EXPORT'); OPEN = os.environ.get('OPEN', ''); INKEYS = ('smithy', 'inn', 'apoth', 'tanner', 'yamen', 'guild', 'morning'); INW, INH = 1088, 768
if V == 'all': os.environ.setdefault('SIZE', '2920x1600')
elif EXP: os.environ.setdefault('SIZE', '%dx%d' % (INW, INH))      # 輸出室內小圖：畫布放大到裝得下整棟的屋頂（淡掉的範圍），鏡頭中心往下放
os.environ.setdefault('WORLD', '-4,-4,60,46'); OUT = os.environ.setdefault('OUT', 'town_%s.png' % V)
from iso import *
from kit import *
def cam_of(v, cx=398, cy=300): return (1266 + round((cx - (v[0] - v[1]) * 32 - 1266) / 64) * 64, 130 + round((cy - (v[0] + v[1]) * 16 - 130) / 64) * 64)      # 局部鏡頭跟整張圖差 64 px 的整數倍：點陣過渡的花紋才對得上，室內小圖可以直接疊在整張底圖上
def cam_in(k): x, y = cam_of(VIEWS[k], INW // 2, 480); return (max(x, 1266 - (2920 - INW) // 64 * 64), max(y, 130 - (1600 - INH) // 64 * 64))      # 小圖不超出底圖（2920×1600）
CAM = (1266, 130) if V == 'all' else cam_in(V) if EXP else cam_of(VIEWS[V])
camera(*CAM)
TZ, TE = 48, 14; CW, RH = 50, 38; LABELS = []; ROOFL = []; DOORS = {}
POST = ['#6b4a30', '#8a5e3c', '#3a2619']; POSTD = ['#523621', '#6b4a30', '#2c1c14']; SB = ['#6e675d', '#655f55', '#777065', '#6a645a']
_box = box
def box(*a, **k):      # 引擎只把腳在 30 px 以下的方塊算成障礙和擋光；北坡上的東西腳在 TZ，這裡補登記
    o = _box(*a, **k); 30 < a[4] <= TZ + 5 and BOXES.append((a[0], a[1], a[2], a[3], a[5])); return o

# ---------- 地面 ----------
ROAD, PLAZA, LIME, WATER = '#b79f72', '#a5a196', '#c4beb0', '#4f7a88'
def flat(base, rects, grass=True):
    def f(c, r):
        cf = c / 64.0; rf = r / 64.0; rgb = np.zeros(c.shape + (3,), np.float32) + hx(base); rgb *= (0.93 + 0.14 * vnoise(cf * 0.8, rf * 0.8, 31))[..., None]
        if grass: gp = vnoise(cf * 1.1, rf * 1.1, 21) + 0.3 * vnoise(cf * 4, rf * 4, 22) > 0.7; rgb = np.where(gp[..., None], rgb * 0.6 + hx('#6f7a48') * 0.4, rgb)
        for c0, c1, r0, r1, k in rects: m = (cf >= c0) & (cf < c1) & (rf >= r0) & (rf < r1); rgb[m] = (hx(k) * (0.94 + 0.12 * vnoise(cf * 2.3, rf * 2.3, 33))[..., None])[m]
        bed = (cf > 6) & (cf < 10.2) & (rf > 35.4) & (rf < 37.2); row = bed & ((r // 14) % 2 == 0); rgb = np.where(bed[..., None], hx('#5c4a36'), rgb); return np.where((row & (hsh(c // 4, r // 14) % 3 > 0))[..., None], hx('#6f8f4a'), rgb)
    return f
def blend(rgb, m, col, a=1.0): m = (np.clip(m, 0, 1) * a)[..., None]; return rgb * (1 - m) + hx(col) * m
def spot(cf, rf, c0, r0, rc, rr, seed): return (1.15 - np.hypot((cf - c0) / rc, (rf - r0) / rr) - 0.5 * vnoise(cf * 1.7, rf * 1.7, seed)) * 3      # 邊緣不整齊的一灘（灰、煤屑、泥）
def ruts(rgb, cf, rf, pts):      # 車轍：沿折線的兩條深色細線
    d = np.full(cf.shape, 9.0, np.float32)
    for i, ((a0, b0), (a1, b1)) in enumerate(zip(pts, pts[1:])):
        L = (a1 - a0) ** 2 + (b1 - b0) ** 2; u = ((cf - a0) * (a1 - a0) + (rf - b0) * (b1 - b0)) / L; t = np.clip(u, 0, 1); end = ((u < 0) & (i == 0)) | ((u > 1) & (i == len(pts) - 2))      # 兩頭不要畫成迴紋針
        d = np.minimum(d, np.where(end, 9.0, np.hypot(cf - a0 - t * (a1 - a0), rf - b0 - t * (b1 - b0))))
    return rgb * np.where(np.abs(d - 0.2) < 0.045, 0.8, 1.0)[..., None]
G0 = flat('#857a66', [(-4, 58, 22.5, 25, ROAD), (23, 37, 14.7, 22.5, LIME), (28.7, 31.3, 14.7, 44, ROAD), (10, 11.6, 14, 22.5, ROAD), (14, 15.6, 25, 37.4, ROAD), (31.3, 58, 34.8, 36, ROAD), (32.5, 41, 26.5, 33, PLAZA), (20, 27.8, 32.3, 36, PLAZA)])
def fore(c, r):      # 窯前場：出灰口前一灘白石灰、火口前一灘柴灰，車轍通到大街
    cf = c / 64.0; rf = r / 64.0; rgb = G0(c, r)
    for cc in (25.5, 34.5): rgb = blend(rgb, spot(cf, rf, cc, 16.0, 2.0, 1.4, 48), '#f0ece0', 0.85)
    rgb = blend(rgb, spot(cf, rf, 30.0, 16.3, 1.7, 1.1, 49), '#4a443e', 0.7)
    for p in ([(25.5, 16.4), (26.6, 20.5), (29.4, 23.0)], [(34.5, 16.4), (33.4, 20.5), (30.6, 23.0)], [(-4, 23.6), (12, 23.95), (28, 23.6), (44, 23.95), (58, 23.7)], [(30.0, 24.5), (29.8, 30), (30.15, 37), (30, 44)]): rgb = ruts(rgb, cf, rf, p)
    pv = ((cf > 32.5) & (cf < 41) & (rf > 26.5) & (rf < 33)) | ((cf > 20) & (cf < 27.6) & (rf > 32.9) & (rf < 35.8)); return np.where((pv & ((c // 48 + r // 48) % 2 == 0))[..., None], rgb * 1.07, rgb)
def yard(c, r):      # 北坡：陶土、石灰、煤屑各一灘，窯邊的土燒紅，成品場鋪石板，廢品坡滿地碎片，取土坑積水
    cf = c / 64.0; rf = r / 64.0; rgb = flat('#9c9686', [], False)(c, r)
    pv = (cf > 39.4) & (cf < 46.4) & (rf > 5.4) & (rf < 11.6); rgb = np.where((pv & ((c // 40 + r // 40) % 2 == 0))[..., None], rgb * 1.07, rgb)
    rgb = blend(rgb, spot(cf, rf, 17.5, 10.0, 5.2, 3.8, 44), '#b89a6a', 0.55)
    for a in ((21.6, 4.6, 3.2, 2.6), (25.5, 8.4, 1.8, 2.0), (34.5, 8.4, 1.8, 2.0)): rgb = blend(rgb, spot(cf, rf, *a, 45), '#e2ded2', 0.8)
    for a in ((35.9, 4.9, 3.4, 2.8), (33.2, 6.4, 1.6, 1.0)): rgb = blend(rgb, spot(cf, rf, *a, 46), '#34302c', 0.85)
    rgb = blend(rgb, (1 - np.abs(cf - 32.3) / 1.0) * (rf > 1.5) * (rf < 13.6) * (0.5 + 0.5 * vnoise(cf * 2, rf * 2, 47)), '#9a5e44', 0.6)
    for p in ([(10.8, 13.45), (22.6, 13.45), (24.1, 8.0), (23.9, 5.6)], [(37.8, 13.4), (41.0, 12.3), (46.0, 12.3)], [(37.9, 13.0), (38.6, 7.0), (37.6, 5.4)]): rgb = ruts(rgb, cf, rf, p)
    wm = (cf > 46.4) & (rf > 1.2) & (rf < 12.8); q = hsh(c // 4, r // 3) % 23
    for k, col in ((0, '#a8553a'), (1, '#5a4a3c'), (2, '#e0dccf'), (3, '#77736a')): rgb = np.where((wm & (q == k))[..., None], hx(col), rgb)
    pd = lambda a, b: np.hypot((a - 3.0) / 2.7, (b - 3.3) / 2.0) + 0.3 * (vnoise(a * 1.3, b * 1.3, 42) - 0.5); d = pd(cf, rf)
    rgb = blend(rgb, (1.4 - d) * 3, '#a8845a', 0.9); rgb = np.where((d < 0.98)[..., None], hx('#6a5238') * (0.85 + 0.3 * vnoise(cf * 6, rf * 2, 43))[..., None], rgb)
    return np.where((pd(cf - 0.3, rf - 0.3) < 0.84)[..., None] & (d < 0.98)[..., None], hx(WATER) * (0.88 + 0.24 * vnoise(cf * 2, rf * 6, 43))[..., None], rgb)
ground(fore)
tid = newid(False)
top(0, CW, -1, TE, TZ, yard, tid); south(0, CW, TE, 0, TZ, bricks(CW * 32, TZ, ['#6f675a', '#665e52', '#787062'], '#3f3a34', 22, 8, 3), tid); east(CW, -1, TE, 0, TZ, hx('#5a5348'), tid)
def _terrace(hm, C0, R0, HS): gr, gc = np.mgrid[0:hm.shape[0], 0:hm.shape[1]]; cc = (gc + 0.5) / HS + C0; rr = (gr + 0.5) / HS + R0; m = (cc >= 0) & (cc < CW) & (rr >= -1) & (rr < TE); hm[m] = np.maximum(hm[m], TZ / 32.0)
HMAPS.append(_terrace)
def steps(c0, c1):
    for i in range(5): box(c0, c1, TE + 0.4 * i, TE + 0.4 + 0.4 * i, 0, 40 - 8 * i, hx('#b8b2a4'), hx('#8f897c'), hx('#7a7468'))
steps(10, 11.6); steps(37.2, 38.5)

# ---------- 蓋房子 ----------
WALLC = {'plaster': (('#d6cab0', '#b5a98f', '#e4dac2'), ('#a79b84', '#8d836f', '#b8ad96')), 'red': (('#a8553a', '#8f3a2a', '#b86a4a'), ('#7a3024', '#6a2a20', '#8f3a2a')), 'wood': (('#5c3d28',) * 3, ('#553823',) * 3)}
def facade(w, h, style, seed, door=None, upper=False, dark=False):
    """自動排一面牆：柱子、窗、門。door＝(x0, x1) 貼圖上的像素；upper＝二樓以上（沒有磚牆腳）；dark＝朝東那一面。"""
    P = POSTD if dark else POST; base, shade, light = WALLC[style][dark]; xs = list(range(0, w - 7, 62)) + [w - 7]
    if style == 'wood':
        a = planks(w, h, WOOD_E if dark else WOOD_D, 8, True, None, seed)
        for x in xs: rect(a, x, 0, x + 7, h, '#6a2018' if dark else RED[0]); rect(a, x, 0, x + 2, h, RED[0] if dark else RED[1])
        rect(a, 0, h - 4, w, h, '#3a2619')
    elif upper:
        a = img(w, h, base); rect(a, 0, h - 4, w, h, P[2])
        for x in xs: rect(a, x, 0, x + 7, h, P[0]); rect(a, x, 0, x + 2, h, P[1])
    else: a = wall_img(w, base, shade, light, P, seed, h)
    if h >= 56:
        wy = min(30, h - 36) if upper else min(34, h - 40); n = max(1, w // 60)
        for i in range(n):
            cx = int((i + 0.5) * w / n)
            if not door or abs(cx - (door[0] + door[1]) / 2.0) > (door[1] - door[0]) / 2.0 + 20: lattice(a, cx - 15, wy, 30, 22 if h >= 64 else 16, *(('#6f8794', '#9db2bc') if dark else ()))
    if door: doorway(a, int(door[0]), int(door[1] - door[0]), h - 46, BROWN if style == 'red' else RED)
    return a
AGED = []
def house(name, c0, c1, r0, r1, floors, pal='grey', roof='gable', ns=False, k=20, door=None, z0=5, sk=None, inset=0.0, seed=1, plq=None):
    """一棟房子：石台基＋一層一層疊（floors＝[(高, 牆的樣子), …]，層與層之間一圈腰簷；inset>0 最上面一層往裡收）＋屋頂。
    roof＝gable 人字｜hip 四面坡｜xie 歇山；door＝('s', c 起, c 迄)｜('e', r 起, r 迄)。回傳屋頂。"""
    zb_ = z0 - 5; box(c0 - 0.4, c1 + 0.4, r0 - 0.4, r1 + 0.6, zb_, z0, hx('#8a8378'), bricks(int((c1 - c0 + 0.8) * 32), 5, SB, '#3f3a34', 16, 5, 1), hx('#5e584f'))
    if door: DOORS[name] = ((door[1] + door[2]) / 2.0, r1 + 0.95) if door[0] == 's' else (c1 + 0.75, (door[1] + door[2]) / 2.0)
    z = z0; n = len(floors)
    for i, (h, st) in enumerate(floors):
        if i == n - 1 and inset: c0 += inset; c1 -= inset; r0 += inset * 0.8; r1 -= inset * 0.8
        ds = ((door[1] - c0) * 32, (door[2] - c0) * 32) if door and i == 0 and door[0] == 's' else None; de = ((r1 - door[2]) * 32, (r1 - door[1]) * 32) if door and i == 0 and door[0] == 'e' else None
        S = facade(int((c1 - c0) * 32), h, st, seed + i, ds, i > 0); E = facade(int((r1 - r0) * 32), h, st, seed + i + 5, de, i > 0, True)
        if name and ((door and ((n == 1 and h >= 96) or i == 1)) or plq == i):      # 匾：一層的掛門上，兩層以上掛二樓正中；plq＝指定掛在第幾層
            f_ = S if not door or door[0] == 's' else E; pw = len(name) * 17 + 6; md = i == 1 or plq == i; cx = f_.shape[1] // 2 if md else int(((ds or de)[0] + (ds or de)[1]) / 2); plaque(f_, cx - pw // 2, 27 if md else h - 46 - 23, name)
        o = box(c0, c1, r0, r1, z, z + h, hx('#3a302a'), S, E); z += h
        if i == 0 and st == 'plaster' and z0 == 5: AGED.extend([('s', r1, c0, c1, z), ('e', c1, r0, r1, z)])
        if i < n - 1:
            if i == n - 2 and inset: skirt(c0 + inset, c1 - inset, r0 + inset * 0.8, r1 - inset * 0.8, z + 14, sk or pal, d=inset + 0.35, k=12, moss=19)
            else: skirt(c0, c1, r0, r1, z + 3, sk or pal, d=0.55, k=14, moss=19)
    st = floors[-1][1]
    if roof == 'gable':
        RF = gable_roof(c0, c1, r0, r1, z, pal, k=k, ns=ns, moss=17)
        if ns: south(c0, c1, r1, z, int(RF['zr']) + 1, hx(WALLC[st][0][0]), o, clip=lambda c, zz: zz <= RF['z'](c) - 1)
        else: east(c1, r0, r1, z, int(RF['zr']) + 1, hx(WALLC[st][1][0]), o, clip=lambda r, zz: zz <= RF['z'](r) - 1); ROOFL.append(RF['roofs'])
    else: RF = hip_roof(c0, c1, r0, r1, z, pal, k=k, gable=1.0 if roof == 'hip' else 0.5, moss=17); ROOFL.append(RF['roofs'])
    if name: LABELS.append((name, (c0 + c1) / 2.0, (r0 + r1) / 2.0, RF['zr'] + 22))
    return RF
def shed(name, c0, c1, r0, r1, h, z0=0):      # 四根柱子＋茅草單坡頂（h＝南邊簷口高）
    for cc, rr in ((c0, r0), (c1 - 0.2, r0), (c0, r1 - 0.2), (c1 - 0.2, r1 - 0.2)): box(cc, cc + 0.2, rr, rr + 0.2, z0, z0 + h, hx('#6a5c40'), hx('#6a5c40'), hx('#4f4430'))
    lean_roof(c0 - 0.2, c1 + 0.2, r0 - 0.2, r1 + 0.2, z0 + h + 8 * (r1 - r0 + 0.4), 'thatch', k=8, moss=int(c0)); name and LABELS.append((name, (c0 + c1) / 2.0, (r0 + r1) / 2.0, z0 + h + 40))
def pile(name, c0, c1, r0, r1, h, colr, z0=0, heap=0):
    box(c0, c1, r0, r1, z0, z0 + h, hx(colr), hx(colr) * 0.8, hx(colr) * 0.62)
    for i in range(heap): d = 0.22 * (i + 1) * min(c1 - c0, r1 - r0) / 2.0; box(c0 + d, c1 - d * 1.3, r0 + d, r1 - d * 1.3, int(z0 + h + i * h * 0.7), int(z0 + h + (i + 1) * h * 0.7), hx(colr) * (1.0 + 0.04 * (i + 1)), hx(colr) * 0.8, hx(colr) * 0.62, outline=False)
    name and LABELS.append((name, (c0 + c1) / 2.0, (r0 + r1) / 2.0, z0 + h + 12))
KB, KBD = ['#b9a58c', '#ae9a82', '#c2ae95', '#a8947c'], ['#8f7e68', '#857460', '#99876f']
def mouth(w, h, x0, x1, mh, seed=1, lime=False, cs=KB, bw=18, bh=7):      # 窯口：拱形的洞，裡面是火，洞口上方一道煙燻；lime＝洞口淌出白灰
    a = bricks(w, h, cs, '#7a6a58', bw, bh, seed); cx = (x0 + x1) // 2
    for i in range(40):
        y = h - mh - 8 - i
        if y >= 0: a[y, max(0, x0 - 4 + i // 3):x1 + 4 - i // 3] *= 0.5 + 0.5 * i / 40.0
    for i in range(mh + 6): n = max(0, 10 - i) ** 2 // 10; rect(a, x0 - 6 + n, h - mh - 6 + i, x1 + 6 - n, h - mh - 5 + i, '#5a4a3c')
    for i in range(mh):
        n = max(0, 8 - i) ** 2 // 8; y = h - mh + i; t = i / float(mh); rect(a, x0 + n, y, x1 - n, y + 1, '#2a1a12'); fw = int((x1 - x0) * 0.42 * min(1.0, max(0.0, t - 0.25) / 0.3))
        for k, col in ((1.0, '#b8501e'), (0.7, '#e8902e'), (0.4, '#f6b84a'), (0.18, '#ffe08a')): fw * k >= 1 and t > 0.25 + 0.5 * (1 - k) * 0.6 and rect(a, cx - int(fw * k), y, cx + int(fw * k), y + 1, col)
    if lime: rect(a, x0 - 16, h - 4, x1 + 16, h, '#ece8dc'); rect(a, x0 - 6, h - 7, x1 + 6, h - 4, '#ece8dc')
    return a
def mound(cc, rr, w, h, cols, seed=0, z=0, lump=4, name=None):
    """一堆散料（石頭、煤、石灰、陶土、碎片）：中心 (cc, rr)，畫面上寬 w px、高 h px。cols＝[暗, 中, 亮, 點綴]；lump＝一顆多大（px）。"""
    b = w // 4; yc = int((b * 0.5 + h) * 1.15) + 1; yy, xx = np.mgrid[0:yc + b + 1, 0:w]; x = (xx - w / 2.0 + 0.5) / (w / 2.0); pr = np.clip(1 - x * x, 0, 1) ** 0.5
    ty = yc - (b * 0.5 + h) * pr ** 1.2 * (0.85 + 0.3 * vnoise(xx / 14.0 + seed, xx * 0.0 + seed, 60 + seed)); by = yc + b * pr; m = (yy >= ty) & (yy <= by) & (pr > 0)
    q = hsh(xx // lump + seed * 7, (yy + (xx // lump % 2) * (lump // 2)) // lump); L = 0.95 - 0.5 * (yy - ty) / np.maximum(by - ty, 1) - 0.25 * x + 0.4 * (vnoise(xx / 9.0, yy / 6.0, 61 + seed) - 0.5) + 0.5 * (vnoise(xx / (lump * 1.6), yy / (lump * 1.2), 62 + seed) - 0.5) + ((q % 5) - 2) * 0.025
    P = [pk(k) for k in cols]; a = np.where(L > 0.72, P[2], np.where(L > 0.42, P[1], P[0])); a = np.where(m, np.where(q % 13 == 0, P[3], a), -1).astype(np.int64)
    R_ = w / 90.0; sprite(a, cc + R_ * 0.707, rr + R_ * 0.707, z, outline=True); blob_shadow(cc, rr, w / 2.0, 6, z + h); name and LABELS.append((name, cc, rr, z + h + 18))
STONE, COAL, LIMEP, CLAY, SHARD = ['#8f8b80', '#b9b5aa', '#dcd9cf', '#f2efe6'], ['#1a1816', '#2a2724', '#3d3935', '#6a6660'], ['#b8b2a2', '#dedace', '#f2efe6', '#ffffff'], ['#7a5a3a', '#9a744a', '#b89060', '#c9a474'], ['#6e6458', '#948a7c', '#b4aa9a', '#a8553a']
POT, POTL = ['#9a7a58', '#c4a27a', '#b08e68', '#8a6a4a', '#6a5038'], ['#5a4430', '#8a6a4a', '#c4a27a']      # 還沒燒的坯
JAR, JARL = ['#4a2e1e', '#8a5a36', '#6a4228', '#4a2e1e', '#33201a'], ['#1d1210', '#3a2619', '#8a5a36']      # 燒好上了釉的缸
def sacks(c, r, z=0, n=(3, 2)):      # 一疊石灰袋：底層 n[0]×n[1] 袋，上面再疊一層少一排的
    for k in range(2):
        for i in range(n[0] - k):
            for j in range(n[1] - k): box(c + (i + k * 0.5) * 0.58, c + (i + k * 0.5) * 0.58 + 0.54, r + (j + k * 0.5) * 0.42, r + (j + k * 0.5) * 0.42 + 0.38, z + k * 8, z + k * 8 + 8, hx('#e4decc'), hx('#c9c2ae'), hx('#aaa390'), shadow=k == 0)
def chimney(c0, c1, r0, r1, z0, z1): w = int((c1 - c0) * 32); box(c0, c1, r0, r1, z0, z1, hx('#3a2a26'), bricks(w, z1 - z0, BR_D, '#2e201a', 14, 6, 4), bricks(int((r1 - r0) * 32), z1 - z0, ['#3f2c26', '#382722'], '#231813', 14, 6, 5), outline=False); smoke((c0 + c1) / 2.0, (r0 + r1) / 2.0, z1 + 4)

# ---------- 走進屋裡：OPEN=smithy｜inn｜apoth｜tanner｜yamen｜guild 把那一棟畫成「人走進去、屋頂和樓上淡掉」的樣子，外面的街照舊 ----------
IN = {}; ROOMS = []      # ROOMS＝這一棟裡人走得到的範圍（每個 openhouse 的地板，加上大房間每道門的門洞；正門往外多留一格，走到門外就出去）
STAFF = {'smithy': [(1.4, 6.4, 17, 18.5)], 'inn': [(39.5, 46.5, 16.2, 17.5)], 'apoth': [(6, 10.5, 29, 30.5), (10.5, 13.5, 29, 31.6)], 'tanner': [(42.5, 47, 30, 31.3)], 'yamen': [(20, 27, 27.8, 29.4)], 'guild': [(12.5, 19.5, 16.5, 18.0)]}      # 櫃台（公案）後面、藥庫：掌櫃的地方，主角走不進去
MAN = ['......hhh......', '.....hhhhh.....', '.....hsssh.....', '.....sssss.....', '......sss......', '....rrrrrrr....', '...rrrrrrrrr...', '...rRrrrrrRr...', '..srRrrrrrRrs..', '..s.rrrrrrr.s..', '....rrbbbrr....',
       '....rrrrrrr....', '....rrrrrrr....', '....RrrrrrR....', '....RrrrrrR....', '....RrrrrrR....', '....RrrrrrR....', '.....pp.pp.....', '.....pp.pp.....', '.....pp.pp.....', '.....kk.kk.....', '....kkk.kkk....']
def dummy(c, r, robe, flip=False):      # 比例用的假人（30×44 px），不是正式人物；輸出遊戲用的圖時不放（人由遊戲畫）
    if EXP: return
    sprite(spr(MAN, {'h': '#2a1a12', 's': '#e0b088', 'r': robe, 'R': '#%02x%02x%02x' % tuple(int(v * 0.72) for v in hx(robe)), 'b': '#33211a', 'p': '#3a3a44', 'k': '#1d1210'}, True), c, r, 0, dy=1, flip=flip); blob_shadow(c, r, 12, 5)
def openhouse(c0, c1, r0, r1, h, doors, floor=None, seed=1, west=True):
    """走進去以後的房子：北牆、西牆留著（看到的是室內那一面），南牆、東牆切成矮牆，門口留空。doors＝[('s', c 起, c 迄)｜('e', r 起, r 迄), …]；west=False 不立西牆（和隔壁共用矮牆）。"""
    box(c0 - 0.3, c1, r0 - 0.3, r0, 0, h, cut_top, wall_img(int((c1 - c0 + 0.3) * 32), '#d6cab0', '#b5a98f', '#e4dac2', POST, seed, h), hx('#5e584f'), outline=False)
    if west: box(c0 - 0.3, c0, r0, r1 + 0.3, 0, h, cut_top, hx('#6e675d'), wall_img(int((r1 - r0 + 0.3) * 32), '#a79b84', '#8d836f', '#b8ad96', POSTD, seed + 1, h), outline=False)
    def stub(a0, a1, gaps, mk):
        xs = [a0] + [v for g in sorted(gaps) for v in g] + [a1]
        for a, b in zip(xs[::2], xs[1::2]): b > a and mk(a, b)
    stub(c0, c1 + 0.3, [d[1:] for d in doors if d[0] == 's'], lambda a, b: box(a, b, r1, r1 + 0.3, 0, 12, cut_top, bricks(int((b - a) * 32), 12, SB, '#3f3a34', 16, 6, 1), hx('#5e584f'), outline=False))
    stub(r0, r1, [d[1:] for d in doors if d[0] == 'e'], lambda a, b: box(c1, c1 + 0.3, a, b, 0, 12, cut_top, hx('#6e675d'), bricks(int((b - a) * 32), 12, ['#5e584f', '#565048'], '#33302b', 16, 6, 2), outline=False))
    top(c0, c1, r0, r1, 0, floor or plank_top(c0, r0, True), newid(False), bias=0.25)
    if not ROOMS: ROOMS.extend([(a, b, r1, r1 + (1.3 if i == 0 else 0.3)) if s == 's' else (c1, c1 + (1.3 if i == 0 else 0.3), a, b) for i, (s, a, b) in enumerate(doors)])
    ROOMS.append((c0, c1, r0, r1))
    IN.setdefault('inside', (c0, c1, r0, r1)); IN.setdefault('blockers', []).extend([(c0, c1 + 0.3, r1, r1 + 0.3, h), (c1, c1 + 0.3, r0, r1, h)])
def smithy_inside():      # 鐵鋪店面 5×4.5 格：貨架靠北牆、櫃檯橫在前面，東牆開一道門通打鐵場
    openhouse(1.4, 6.4, 17, 21.5, 100, [('s', 3.2, 4.6), ('e', 19.6, 20.6)]); DOORS['石記鐵鋪'] = (3.9, 22.45)
    shelf(1.6, 4.3, 17.0, 17.4, ['w_saber', 'w_blade', 'w_axe', 'h_helm', 'w_hammer', 'pickaxe', 'pig_iron', 'bog_iron', 'w_blade', 'w_axe', 'w_saber', 'h_helm', 'pig_iron', 'pickaxe', 'w_hammer', 'bog_iron']); cabinet(4.6, 6.2, 17.0, 17.45)
    counter(1.7, 4.4, 18.5, 19.0); crate(5.5, 18.0, 0.8, 20, 0, 2); crate(5.6, 20.7, 0.7, 16, 0, 4); cyl(1.9, 21.0, 22, 20, ['#6b4a30', '#a67a50', '#8a5e3c', '#6b4a30', '#523621'], ['#33485c', '#5a7a8c', '#8a5e3c'], [6, 15])
    for a in ((3.0, 18.1, '#5a4a3c'), (3.6, 20.3, '#3a5a7a', True), (2.3, 19.8, '#7a3a2a'), (8.0, 20.95, '#4a4038', True)): dummy(*a)
    LABELS.extend([('掌櫃', 3.0, 18.1, 52), ('你', 3.6, 20.3, 52), ('客人', 2.3, 19.8, 52), ('鐵匠', 8.0, 20.95, 52)])
def inn_inside():      # 客棧一樓 7×5.3 格：酒櫃和櫃檯靠北、樓梯靠西牆、三張桌子；東牆開門通灶房
    openhouse(39.5, 46.5, 16.2, 21.5, 84, [('s', 42.4, 43.6), ('e', 19.2, 20.2)], seed=4); openhouse(46.8, 49.0, 18.1, 21.5, 60, [('s', 47.3, 48.2)], flat('#8a8378', [], False), 6, False); DOORS['老窯客棧'] = (43.0, 22.45); DOORS[''] = (47.75, 22.45)
    shelf(42.4, 45.9, 16.2, 16.6, ['wine', 'wine', 'tea', 'wine', 'pot_hp', 'wine', 'tea', 'wine', 'wine', 'food_kao', 'meat', 'tea', 'wine', 'food_tang', 'wine', 'tea', 'wine', 'wine']); counter(42.6, 45.6, 17.5, 18.0, dark=True); stairs(39.6, 40.6, 19.0, 8)
    for a, b, c, d2 in ((40.3, 41.7, 20.0, 21.0), (44.2, 45.6, 19.9, 20.9), (41.0, 42.2, 17.5, 18.5)):
        table(a, b, c, d2); sprite(icon('wine'), a + 0.45, c + 0.6, 16, dy=4); sprite(icon('food_kao'), b - 0.4, d2 - 0.3, 16, dy=4)
        for cc, rr in ((a + 0.2, c - 0.45), (b - 0.5, c - 0.45), (a + 0.2, d2 + 0.15), (b - 0.5, d2 + 0.15)): stool(cc, rr)
    box(47.0, 48.5, 18.15, 18.9, 0, 22, hx('#6e675d'), bricks(48, 22, BR, '#3a241c', 14, 6, 7), bricks(24, 22, BR_D, '#2e201a', 14, 6, 3)); cyl(47.4, 18.5, 20, 6, ['#2a2a32', '#5a5a66', '#3e3e48', '#2a2a32', '#1d1d24'], ['#c9c2ae', '#e4decc', '#3e3e48'], None, 22, False); steam(47.4, 18.5, 34)
    cyl(48.6, 21.0, 22, 20, JAR, ['#33485c', '#5a7a8c', '#8a5a36'], None, 0, False)
    for a in ((44.0, 17.05, '#7a3a2a'), (43.5, 19.1, '#5a6a4a', True), (40.0, 20.6, '#3a4a6a'), (42.1, 20.6, '#6a5a3a', True), (44.9, 19.5, '#4a4038'), (44.9, 21.3, '#7a6a8a', True), (40.7, 18.1, '#8a6a4a'), (43.0, 20.9, '#3a5a7a'), (47.9, 19.9, '#c9c2ae', True)): dummy(*a)
    LABELS.extend([('掌櫃', 44.0, 17.05, 52), ('小二', 43.5, 19.1, 52), ('你', 43.0, 20.9, 52), ('廚子', 47.9, 19.9, 52), ('上樓', 40.1, 16.6, 84)])
# ---------- 北坡窯場 ----------
for a, b, c, d2 in ((0.5, 3.0, 7.3, 9.3), (3.8, 6.3, 7.3, 9.3), (0.8, 3.3, 11.3, 13.2), (4.2, 6.8, 11.3, 13.2)):      # 窯工棚戶：矮屋＋比屋頂高的煙囪
    house('', a, b, c, d2, [(40, 'plaster')], 'thatch', k=20, z0=TZ + 5); box(b - 0.7, b - 0.3, c + 0.2, c + 0.6, TZ, TZ + 110, hx('#6a5c50'), hx('#5c5046'), hx('#463e36'))
LABELS.append(('窯工棚戶', 3.7, 10.0, TZ + 120))
house('窯神廟', 9.0, 13.0, 8.6, 12.2, [(84, 'red')], 'blue', 'xie', k=24, door=('s', 10.4, 11.6), z0=TZ + 5)
shed('晾坯棚', 15, 20, 6, 11, 54, TZ)
for i in range(4): pile('', 15.6 + i * 1.1, 16.3 + i * 1.1, 7, 10.2, 12, '#a8785a', TZ)
for j, rr in enumerate((11.3, 11.9, 12.5)):      # 露天晾坯架：三排長板，上面一排排還沒燒的罐子
    box(14.4, 21.0, rr, rr + 0.32, TZ + 7, TZ + 10, plank_top(14.4, rr, True, pw=9), hx('#7c5335'), hx('#523621'), shadow=False)
    for cc in (14.5, 17.6, 20.8): box(cc, cc + 0.12, rr + 0.1, rr + 0.22, TZ, TZ + 7, hx('#523621'), hx('#6b4a30'), hx('#3a2619'), outline=False)
    for i in range(12): cyl(14.75 + i * 0.52, rr + 0.16, 10 + 2 * ((i + j) % 2), 6 + 3 * ((i * 3 + j) % 3), POT, POTL, None, TZ + 10, False)
mound(13.9, 6.4, 70, 16, CLAY, 2, TZ, 5); mound(7.8, 3.3, 96, 22, CLAY, 3, TZ, 5, '陶土')
GREY = flat('#8a8378', [], False)
def people(*a):      # (名牌, c, r, 衣色[, 朝左])：放假人＋名牌
    for n, c, r, *k in a: dummy(c, r, *k); n and LABELS.append((n, c, r, 52))
def apoth_inside():      # 藥鋪 4.5×5.2 格：百子櫃靠北牆、櫃檯在前、診榻靠西牆、角落煎藥；東牆北段通藥庫
    openhouse(6, 10.5, 29, 34.2, 100, [('e', 31.9, 33.2), ('e', 29.9, 30.8)], seed=3); openhouse(10.8, 13.2, 29, 31.6, 65, [], GREY, 8, False); DOORS['回春藥鋪'] = (11.25, 32.55)
    cabinet(6.2, 9.6, 29.0, 29.45); counter(6.3, 9.0, 30.5, 31.0); bed(6.2, 7.15, 32.1, 33.9)
    for i, k in enumerate(('yao_tang', 'yao_wan', 'yao_san')): sprite(icon(k), 6.9 + i * 0.75, 30.75, 26, dy=4)
    box(9.5, 10.2, 33.4, 34.0, 0, 14, hx('#6e675d'), bricks(22, 14, BR, '#3a241c', 14, 6, 7), bricks(19, 14, BR_D, '#2e201a', 14, 6, 3)); cyl(9.85, 33.7, 14, 8, ['#4a3a30', '#8a6a50', '#6a5040', '#4a3a30', '#33261e'], ['#3a2a20', '#5a4030', '#6a5040'], None, 14, False); steam(9.85, 33.7, 24)
    shelf(10.9, 13.0, 29.0, 29.4, ['herb_zx', 'mint', 'ginger', 'red_zhi', 'snow_herb', 'ghost_mush', 'mist_orchid', 'huangzhi', 'leaf_qx', 'zhusha', 'honey', 'blood_moss']); crate(12.3, 30.6, 0.7, 18, 0, 3); cyl(11.3, 31.0, 18, 16, JAR, JARL, None, 0, False)
    people(('大夫', 7.7, 30.1, '#5a6a4a'), ('你', 8.7, 32.4, '#3a5a7a', True), ('病人', 7.6, 33.0, '#8a6a4a'), ('', 11.8, 30.2, '#6a5a3a', True))
def tanner_inside():      # 皮匠鋪 4.5×4 格：貨架靠北牆、櫃檯、東邊工作檯、角落鞣皮桶
    openhouse(42.5, 47, 30, 34, 74, [('s', 44.2, 45.4)], seed=7); DOORS['皮匠鋪'] = (44.8, 34.95)
    shelf(42.7, 45.2, 30.0, 30.4, ['c_leather', 'b_boots', 'belt', 'h_cap', 'bag', 'hide', 'belt_wide', 'waterskin', 'hide_fine', 'b_boots', 'c_leather', 'bag', 'sinew', 'snake_skin', 'belt', 'h_cap']); counter(42.8, 44.7, 31.3, 31.8)
    table(45.5, 46.8, 30.3, 31.5); sprite(icon('hide'), 46.1, 30.9, 16, dy=4); crate(46.0, 33.0, 0.8, 18, 0, 6); sprite(icon('hide_fine'), 46.4, 33.4, 18, dy=4); cyl(43.0, 33.3, 22, 18, ['#6b4a30', '#a67a50', '#8a5e3c', '#6b4a30', '#523621'], ['#4a3a2a', '#6a5a3a', '#8a5e3c'], [5, 13])
    people(('皮匠', 43.7, 30.9, '#7a5a3a'), ('你', 44.8, 32.7, '#3a5a7a', True))
def yamen_inside():      # 鎮衙正堂 7×4.5 格：屏風和公案在北、差役站兩邊、西邊書吏的桌子、東北角卷宗櫃
    openhouse(20, 27, 27.8, 32.3, 110, [('s', 22.6, 23.9)], GREY, 5); DOORS['鎮衙'] = (23.25, 33.25)
    sc = img(96, 70, '#33485c'); rect(sc, 0, 0, 96, 3, '#b8892e'); rect(sc, 0, 67, 96, 70, '#b8892e'); rect(sc, 0, 46, 96, 67, '#24303c'); rect(sc, 38, 14, 58, 34, '#c2443a'); rect(sc, 42, 10, 54, 38, '#c2443a'); box(22.0, 25.0, 27.8, 27.95, 0, 70, hx('#523621'), sc, hx('#523621'))
    cloth_table(22.4, 24.6, 28.8, 29.4); sprite(icon('scroll'), 23.0, 29.1, 16, dy=4); sprite(icon('incense'), 24.1, 29.1, 16, dy=4)
    shelf(20.2, 21.7, 27.8, 28.2, ['w_spear', 'w_saber', 'w_blade', 'o_shield', 'w_spear', 'w_saber', 'h_helm', 'o_ironshield', 'w_bow']); cabinet(25.3, 26.8, 27.8, 28.25)
    table(20.4, 21.6, 30.3, 31.1); sprite(icon('scroll'), 21.0, 30.7, 16, dy=4); stool(20.8, 29.8); bench(25.6, 26.8, 31.0, 31.35)
    qb = planks(45, 34, WOOD, 8)      # 委託榜：掛在西牆上（遊戲裡點它看委託）
    for x0, y0, x1, y1, k in ((3, 4, 13, 16, '#e8dfc8'), (16, 5, 27, 15, '#e0d4b8'), (30, 4, 42, 16, '#efe6d0'), (5, 19, 17, 31, '#efe6d0'), (20, 18, 30, 30, '#d8ccb0'), (33, 19, 42, 31, '#e0d4b8')): rect(qb, x0, y0, x1, y1, k); rect(qb, x0 + 2, y0 + 2, x1 - 2, y0 + 3, '#5a4a3c'); rect(qb, x0 + 2, y0 + 5, x1 - 3, y0 + 6, '#5a4a3c'); rect(qb, x1 - 4, y1 - 4, x1 - 2, y1 - 2, '#c2443a')
    box(20.0, 20.06, 28.45, 29.85, 20, 54, hx('#8a5e3c'), hx('#7c5335'), qb)
    people(('鎮令', 23.5, 28.45, '#7a3a2a'), ('書吏', 21.0, 29.95, '#5a5a66'), ('差役', 22.1, 30.4, '#3a3a44'), ('差役', 24.9, 30.4, '#3a3a44', True), ('你', 23.3, 31.5, '#3a5a7a'))
def guild_inside():      # 天星分號一樓 7×5 格：貨架帳櫃靠北、長櫃檯、樓梯靠西牆、一張談事的桌子；東牆開門通貨倉
    openhouse(12.5, 19.5, 16.5, 21.5, 84, [('s', 15.3, 16.7), ('e', 19.4, 20.4)], seed=2); openhouse(19.8, 22.3, 18.0, 21.5, 64, [('s', 20.4, 21.4)], GREY, 4, False); DOORS['天星分號'] = (16.0, 22.45)
    shelf(14.3, 17.3, 16.5, 16.9, ['parcel', 'salt', 'tea', 'wine', 'silver_sand', 'pig_iron', 'hide_fine', 'r_jade', 'veg_oil', 'parcel', 'ore_cu', 'tea', 'salt', 'r_copper', 'bag', 'scroll']); cabinet(17.5, 19.3, 16.5, 16.95); counter(14.4, 18.6, 18.0, 18.5, dark=True); stairs(12.6, 13.6, 19.3, 8)
    sprite(icon('ui_coin'), 15.2, 18.25, 26, dy=4); sprite(icon('scroll'), 17.6, 18.25, 26, dy=4)
    table(17.3, 18.7, 19.7, 20.6); [stool(cc, rr) for cc, rr in ((17.5, 19.25), (18.2, 19.25), (17.5, 20.75), (18.2, 20.75))]
    crate(19.9, 18.2, 0.9, 22, 0, 2); crate(20.9, 18.2, 0.9, 22, 0, 5); crate(20.4, 18.25, 0.8, 18, 22, 3); crate(21.5, 19.4, 0.7, 18, 0, 4); sacks(19.95, 20.6, 0, (2, 1))
    people(('管事', 16.8, 17.5, '#3a6a5a'), ('帳房', 15.1, 17.5, '#5a5a66'), ('你', 16.0, 19.9, '#3a5a7a'), ('護衛', 14.6, 21.0, '#4a4038'), ('客商', 18.9, 19.3, '#7a6a8a', True), ('夥計', 21.1, 20.2, '#6a5a3a', True))
    LABELS.append(('上樓', 13.1, 16.9, 84))
def band(a, ys):      # 鐵箍
    for y in ys: rect(a, 0, y, a.shape[1], y + 3, '#4a4038')
    return a
def glow(cx, cy):      # 窯頂的上料口：往下看是燒紅的石頭
    def f(c, r): cf = c / 64.0; rf = r / 64.0; d = np.hypot((cf - cx) / 0.8, (rf - cy) / 1.05) + 0.5 * (vnoise(cf * 5, rf * 5, 51) - 0.5); rgb = np.where((d < 0.45)[..., None], hx('#ffd060'), np.where((d < 0.85)[..., None], hx('#e8802a'), hx('#b8461e'))); return np.where((hsh(c // 5, r // 4) % 11 == 0)[..., None], hx('#4a2a1c'), rgb)
    return f
for i, c0 in enumerate((23.5, 32.5)):      # 立窯：石砌的底、磚砌的身，下寬上窄；出灰口朝南，上料口在頂上，從北坡搭木橋上去
    box(c0, c0 + 4, 10.0, 14.7, 0, 64, hx('#b0a892'), mouth(128, 64, 44, 84, 42, i, True, ['#9a9486', '#8f897c', '#a39d90', '#868074'], 26, 11), bricks(150, 64, ['#77716a', '#6e6860', '#807a70'], '#4a453d', 26, 11, 5))
    for j, (d, za, zb_) in enumerate(((0.35, 64, 100), (0.7, 100, 132))): box(c0 + d, c0 + 4 - d, 10.0 + d, 14.7 - d, za, zb_, hx('#b9a58c'), band(bricks(int((4 - 2 * d) * 32), zb_ - za, KB, '#7a6a58', 18, 7, i + j), (6, 24)), band(bricks(int((4.7 - 2 * d) * 32), zb_ - za, KBD, '#5e5042', 18, 7, 6 + j), (6, 24)), outline=j == 0)
    box(c0 + 1.0, c0 + 3.0, 11.1, 13.6, 132, 136, hx('#4a4038'), hx('#5e5042'), hx('#3a322c'), outline=False); EMIS.add(box(c0 + 1.2, c0 + 2.8, 11.3, 13.4, 136, 137, glow(c0 + 2, 12.35), hx('#2a1a12'), hx('#2a1a12'), outline=False))
    smoke(c0 + 2, 12.3, 144); smoke(c0 + 2.5, 12.0, 178)
    for j in range(4): box(c0 + 1.3, c0 + 2.7, 6.9 + j * 0.75, 7.65 + j * 0.75, TZ, TZ + 20 + j * 20, hx('#9c9686'), hx('#857f70'), hx('#6f695c'), outline=False)      # 上料坡
    box(c0 + 1.45, c0 + 2.55, 9.9, 10.8, 128, 132, plank_top(c0, 9.9, False, pw=9), hx('#7c5335'), hx('#523621'), outline=False)      # 木橋＋欄杆
    for cc in (c0 + 1.45, c0 + 2.47): box(cc, cc + 0.08, 9.2, 10.8, 144, 147, hx('#8a5e3c'), hx('#6b4a30'), hx('#523621'), outline=False); [box(cc, cc + 0.08, rr, rr + 0.08, 128, 144, hx('#6b4a30'), hx('#6b4a30'), hx('#523621'), outline=False) for rr in (9.2, 10.0, 10.72)]
    mound(c0 + 3.3, 15.9, 46, 12, LIMEP, i, 0, 6); LABELS.append(('立窯', c0 + 2, 12.3, 160))
box(28.6, 31.4, TE, 15.4, 0, 62, hx('#b9a58c'), mouth(89, 62, 26, 63, 40, 3), bricks(45, 62, KBD, '#5e5042', 18, 7, 3))      # 龍窯：火膛在主街盡頭，窯身一節一節往北爬高
for i in range(6):
    r1 = TE - 2 * i; r0 = max(2.1, r1 - 2); h = 22 + 13 * i; ef = bricks(int((r1 - r0) * 32), h, KBD, '#5e5042', 18, 7, i)
    rect(ef, 22, h - 22, 40, h - 6, '#4a3a30'); rect(ef, 24, h - 20, 38, h - 8, '#2a1a12'); rect(ef, 27, h - 16, 35, h - 8, '#d9822b'); rect(ef, 29, h - 13, 33, h - 8, '#f6b84a')      # 投柴孔
    box(28.5, 31.5, r0, r1, TZ, TZ + h, hx('#b9a58c'), bricks(96, h, ['#a8947c', '#9e8a72', '#b29e86'], '#6f6252', 18, 7, i), ef)
    for j, d in enumerate((0.3, 0.7)): box(28.5 + d, 31.5 - d, r0, r1, TZ + h + j * 7, TZ + h + 7 + j * 7, hx('#c2ae95'), hx('#a8947c'), hx('#8f7e68') * (1 - 0.08 * j), outline=False)      # 拱背
for j in range(3):      # 窯棚：三段瓦頂跟著窯身一段一段升高，四面透空只有柱子
    r1 = TE - 4 * j; r0 = max(2.0, r1 - 4); wh = TZ + 83 + 26 * j; RF = gable_roof(28.15, 31.85, r0 + 0.3, r1 - 0.25, wh, 'grey', k=12, ns=True, moss=31 + j)
    south(28.15, 31.85, r1 - 0.25, wh, int(RF['zr']) + 1, planks(118, int(RF['zr']) + 1 - wh, WOOD_D, 8), RF['id'], clip=lambda c, zz, RF=RF: zz <= RF['z'](c) - 1)
    box(28.15, 31.85, r1 - 0.37, r1 - 0.25, wh - 5, wh, hx(POST[1]), hx(POST[0]), hx(POST[2]), outline=False)
    for rr in (r0 + 0.35, (r0 + r1) / 2.0, r1 - 0.45): box(31.7, 31.85, rr, rr + 0.15, TZ, wh, hx(POST[0]), hx(POST[1]), hx(POST[0]), outline=False)
chimney(29.5, 30.5, 1.3, 1.9, TZ, TZ + 250); LABELS.append(('龍窯', 30.0, 8.0, TZ + 170))
box(31.9, 33.5, 0.3, 1.1, TZ, TZ + 24, plank_top(31.9, 0.3, True, pw=7), woodpile_img(51, 24), hx('#523621')); woodpile(26.6, 28.3, 15.0, 15.6, 24)      # 龍窯燒柴
mound(21.6, 4.6, 180, 42, STONE, 1, TZ, 5, '石料堆'); mound(35.9, 4.9, 196, 38, COAL, 4, TZ, 3, '煤堆')
for i in range(10): cyl(40.3 + (i % 5) * 0.85, 6.3 + (i // 5) * 0.9, 22, 20, JAR, JARL, None, TZ, False)      # 成品場：大缸、罐子、一疊疊的瓦和磚、裝袋的石灰
for i in range(7): cyl(40.3 + i * 0.6, 8.4, 14, 11 + 3 * (i % 2), ['#5a4a2a', '#a88a4a', '#8a6e38', '#5a4a2a', '#3e3220'], JARL, None, TZ, False)
for i in range(4): hh = 14 + 6 * (i % 3); box(44.9, 45.8, 5.9 + i * 0.8, 6.5 + i * 0.8, TZ, TZ + hh, hx('#77736a'), bricks(29, hh, ['#6e6a62', '#7d7970', '#66625a'], '#3f3c36', 29, 3, i), bricks(19, hh, ['#5a564e', '#66625a'], '#33302b', 4, hh, i))
for i in range(3): hh = 16 + 6 * (i % 2); box(43.2 + i * 1.0, 44.0 + i * 1.0, 9.9, 10.6, TZ, TZ + hh, hx('#a8553a'), bricks(26, hh, ['#a8553a', '#9c4a32', '#b86a4a'], '#5a2a1c', 9, 5, i), bricks(22, hh, ['#7a3024', '#6a2a20'], '#3a1810', 9, 5, i))
sacks(40.2, 9.6, TZ); crate(45.0, 9.3, 0.8, 20, TZ, 3)
for a in ((48.1, 3.6, 120, 22, 5), (48.3, 6.9, 110, 18, 6), (48.0, 10.2, 124, 24, 7)): mound(*a[:4], SHARD, a[4], TZ, 3)
mound(48.4, 15.1, 84, 14, SHARD, 8, 0, 3)
LABELS += [('成品場', 43.2, 8.0, TZ + 44), ('廢品坡', 48.2, 7.0, TZ + 44)]; LABELS.append(('取土坑', 3.0, 3.2, TZ + 8))
# ---------- 大街北側 ----------
if OPEN == 'smithy': smithy_inside()
else:
    RS = house('石記鐵鋪', 1.4, 6.4, 17, 21.5, [(100, 'plaster')], 'grey', k=22, door=('s', 3.2, 4.6))      # 一層：陡屋頂＋氣樓，旁邊露天的打鐵場
    GZ = int(RS['zr']); go = box(2.9, 4.9, 18.75, 19.75, GZ - 6, GZ + 14, hx('#3a302a'), hx('#3a2619'), hx('#33211a'), outline=False); RG = gable_roof(2.9, 4.9, 18.75, 19.75, GZ + 14, 'grey', k=18); east(4.9, 18.75, 19.75, GZ + 14, int(RG['zr']) + 1, hx('#33211a'), go, clip=lambda r, zz: zz <= RG['z'](r) - 1)
box(6.0, 10.0, 16.6, 22.1, 0, 5, hx('#8a8378'), hx('#6e675d'), hx('#5e584f')); box(6.4, 9.6, 17.6, 17.85, 5, 122, hx('#3a2a26'), bricks(102, 117, BR_D, '#2e201a', 14, 6, 2), hx('#3f2c26'))
fm = bricks(58, 45, BR, '#3a241c', 14, 6, 7); rect(fm, 16, 17, 42, 45, '#1d1210'); rect(fm, 20, 23, 38, 45, '#7a3a1c'); rect(fm, 23, 29, 35, 45, '#c2443a'); rect(fm, 26, 35, 32, 45, '#f6b03a')
box(6.7, 8.5, 17.85, 19.0, 5, 50, hx('#4f332c'), fm, bricks(37, 45, BR_D, '#2e201a', 14, 6, 3)); chimney(7.0, 8.0, 17.9, 18.7, 50, 176)
LR = lean_roof(6.45, 9.6, 17.85, 19.2, 124, 'grey', k=10, moss=13)
for cc in (9.35, 6.5): box(cc, cc + 0.16, 19.05, 19.21, 5, int(LR['z'](19.1)) - 2, hx(POST[0]), hx(POST[1]), hx(POST[2]))
box(7.75, 8.15, 20.0, 20.3, 5, 13, hx('#8a5e3c'), hx('#7c5335'), hx('#523621')); box(7.6, 8.35, 19.98, 20.32, 13, 20, hx('#5a5a66'), hx('#3e3e48'), hx('#2a2a32')); box(8.7, 9.4, 20.2, 20.8, 5, 14, hx('#33485c'), hx('#7c5335'), hx('#523621')); pile('', 8.7, 9.4, 18.1, 19.0, 14, '#2a2622', 5)
if OPEN == 'guild': guild_inside()
else:
    house('天星分號', 12.5, 19.5, 16.5, 21.5, [(84, 'plaster'), (66, 'wood')], 'green', 'xie', k=22, door=('s', 15.3, 16.7))      # 兩層：腰簷＋歇山；旁邊矮一截的貨倉
    house('', 19.5, 22.3, 18.0, 21.5, [(64, 'plaster')], 'grey', ns=True, k=20, door=('s', 20.4, 21.4), seed=4)
sacks(23.6, 17.4, 0, (4, 2)); LABELS.append(('石灰袋', 24.8, 17.8, 30)); cart(32.6, 17.5); sacks(32.7, 17.52, 13, (2, 1)); LABELS.append(('灰車', 33.5, 17.9, 40)); LABELS.append(('窯前場', 26.5, 20.5, 8))
if OPEN == 'inn': inn_inside()      # 老窯客棧：一樓 7×5.3 格的大堂，自己一圈四坡簷；樓上兩層小一圈，從屋頂中間冒出來；東邊是灶房
else:
    box(39.1, 46.9, 15.8, 22.1, 0, 5, hx('#8a8378'), bricks(250, 5, SB, '#3f3a34', 16, 5, 1), hx('#5e584f')); DOORS['老窯客棧'] = (43.0, 22.45)
    box(39.5, 46.5, 16.2, 21.5, 5, 89, hx('#3a302a'), facade(224, 84, 'plaster', 2, (93, 131)), facade(169, 84, 'plaster', 7, None, False, True)); ROOFL.append(hip_roof(39.5, 46.5, 16.2, 21.5, 89, 'red', k=14, moss=19)['roofs'])
    house('老窯客棧', 41.7, 45.5, 16.9, 20.3, [(66, 'wood'), (66, 'plaster')], 'red', 'xie', k=24, z0=96, inset=0.6, seed=2, plq=0)
    RK = house('', 46.5, 49.0, 18.1, 21.5, [(60, 'plaster')], 'grey', ns=True, k=22, door=('s', 47.1, 48.0), seed=6); chimney(48.1, 48.8, 18.4, 19.1, 70, 150)
# ---------- 大街南側：靠街只放矮的；一層的店和官府在南邊那一排 ----------
if OPEN == 'apoth': apoth_inside()
else:
    house('回春藥鋪', 6, 10.5, 29, 34.2, [(100, 'plaster')], 'grey', ns=True, k=20, door=('e', 31.9, 33.2), seed=3)      # 一層：屋脊轉向、門朝東；北邊平頂的藥庫，頂上是曬藥台
    box(10.5, 13.2, 29, 31.6, 5, 70, plank_top(10.5, 29, True, pw=9), facade(86, 65, 'plaster', 8), facade(83, 65, 'plaster', 9, None, False, True)); box(10.5, 13.2, 31.52, 31.6, 70, 80, hx('#8a5e3c'), hx('#6b4a30'), hx('#523621')); box(13.12, 13.2, 29, 31.6, 70, 80, hx('#8a5e3c'), hx('#6b4a30'), hx('#523621'))
    for (cc, rr), (fill, hi) in zip(((11.1, 29.7), (11.9, 29.6), (12.6, 29.9), (11.3, 30.6), (12.2, 30.7)), (('#6f8f4a', '#8aaa5c'), ('#b0503a', '#d0705a'), ('#c8a84a', '#e6c86a'), ('#7a5a3a', '#9a7a52'), ('#6f8f4a', '#8aaa5c'))): tray(cc, rr, 70, fill, hi)
if OPEN == 'yamen': yamen_inside()
else: house('鎮衙', 20, 27, 27.8, 32.3, [(110, 'red')], 'blue', 'hip', k=18, door=('s', 22.6, 23.9), seed=5)      # 官府：四面坡的正堂＋院牆＋東邊的門樓＋班房
YW = (hx('#cfc8b8'), bricks(250, 44, ['#cfc8b8', '#c4bdad', '#d6cfc0'], '#a39c8c', 30, 11, 2), hx('#a39c8c'))
box(19.6, 27.8, 35.8, 36.0, 0, 44, *YW); box(27.6, 27.8, 32.9, 33.4, 0, 44, *YW); box(27.6, 27.8, 34.8, 35.8, 0, 44, *YW); box(19.6, 19.8, 32.9, 35.8, 0, 44, *YW)
for rr in (33.25, 34.8): box(27.5, 27.9, rr, rr + 0.25, 0, 66, hx(RED[0]), hx(RED[1]), hx(RED[2]))
gable_roof(27.3, 28.1, 33.2, 35.1, 66, 'blue', k=18, ns=True)
bo = box(20.2, 22.8, 33.4, 35.8, 0, 56, hx('#888276'), facade(83, 56, 'plaster', 7), facade(76, 56, 'plaster', 8, (20, 50), False, True)); LB = lean_roof(20.2, 22.8, 33.4, 35.8, 76, 'grey', k=8); east(22.8, 33.4, 35.8, 56, 80, hx('#a79b84'), bo, clip=lambda r, zz: zz <= LB['z'](r)); DOORS['班房、牢'] = (23.4, 34.7); LABELS.append(('班房、牢', 21.5, 34.6, 92))
if OPEN == 'tanner': tanner_inside()
else: house('皮匠鋪', 42.5, 47, 30, 34, [(74, 'plaster')], 'thatch', 'hip', k=20, door=('s', 44.2, 45.4), seed=7)
LABELS.append(('晾皮架', 44.8, 27.7, 56))
tree(38.6, 28.8); LABELS.append(('井', 34.5, 28.8, 56)); LABELS.append(('說書人（老樹下）', 38.6, 29.6, 84))
LABELS += [('廣場', 33.4, 27.2, 6)]      # 廣場南側空著：早上擺早市（原本兩個紅頂的空攤子拿掉了）
# ---------- 早市：OPEN=morning（清晨到上午才有）。廣場南側一排三攤：肉攤（案板、肉架）、菜攤（草蓆、擔子）、魚攤（木案、水桶）。遊戲裡疊在底圖上，人由遊戲畫；三攤都是可以買賣的店 ----------
HAM = spr(['..kk..', '..kk..', '.rRRr.', 'rRRRRr', 'rRwwRr', 'rRRRRr', 'rRRRRr', '.rRRr.', '.rRRr.', '..rr..'], {'k': '#4a4038', 'r': '#8a3028', 'R': '#c2554a', 'w': '#ecd8c8'}, True)
RIBS = spr(['.kk.', '.kk.', 'rwrw', 'wrwr', 'rwrw', 'wrwr', 'rwrw', 'wrwr', '.rr.'], {'k': '#4a4038', 'r': '#a8322a', 'w': '#ecd8c8'}, True)
def morning():
    table(32.75, 34.15, 31.4, 31.95, 16); box(33.7, 34.05, 31.52, 31.85, 16, 21, hx('#c9a878'), hx('#a67a50'), hx('#7c5335'))      # 肉攤：案板上一塊砧板
    for i, k in enumerate(('meat', 'beast_meat', 'meat')): sprite(icon(k), 33.0 + i * 0.3, 31.75, 16, dy=4)
    for cc in (34.4, 35.2): box(cc, cc + 0.08, 31.6, 31.68, 0, 48, *WD)      # 肉架：兩根柱子一根橫桿，掛三塊肉
    box(34.4, 35.28, 31.61, 31.67, 46, 49, *WD, shadow=False)
    for i, a in enumerate((HAM, RIBS, HAM)): sprite(a, 34.6 + i * 0.25, 31.66, 24 if i != 1 else 27, outline=True)
    top(35.65, 37.1, 31.3, 32.0, 1, lambda c, r: np.where((((c + r) // 5) % 2 == 0)[..., None], hx('#c4b48c'), hx('#b0a078')), newid(False), bias=0.25)      # 菜攤：草蓆上五盤菜
    for (cc, rr), (fill, hi) in zip(((35.9, 31.55), (36.4, 31.5), (36.85, 31.55), (36.15, 31.83), (36.65, 31.83)), (('#6f8f4a', '#8aaa5c'), ('#e2dcc8', '#f4efe0'), ('#c8703a', '#e0905a'), ('#7a9a5a', '#9aba6c'), ('#8a5a8a', '#a878a8'))): tray(cc, rr, 1, fill, hi)
    for rr in (31.4, 31.9): cyl(37.4, rr, 14, 9, ['#a08a5a', '#c4b48c', '#b0a078', '#8a7648', '#6a5c40'], ['#6f8f4a', '#8aaa5c', '#9a8a66'], None, 0, False)      # 擔子：兩個筐一根扁擔
    box(37.38, 37.42, 31.35, 31.95, 14, 16, hx('#a67a50'), hx('#8a5e3c'), hx('#6b4a30'), shadow=False, outline=False)
    table(38.35, 39.65, 31.4, 31.95, 12); cyl(37.95, 31.75, 18, 7, *BARREL, hoops=[2])      # 魚攤：木案上三條魚，旁邊一桶活水
    for i in range(3): sprite(icon('river_fish'), 38.65 + i * 0.35, 31.75, 12, dy=4)
    people(('屠戶', 33.45, 31.1, '#7a3a2a'), ('賣菜的', 36.35, 31.05, '#5a6a4a', True), ('賣魚的', 39.0, 31.1, '#3a5a7a'), ('', 32.95, 32.55, '#8a6a4a'), ('', 39.45, 32.55, '#7a6a8a', True)); LABELS.append(('早市', 36.2, 31.6, 80))
for cc, rr, p in ((16.8, 27.2, 'green'), (18.0, 36.6, 'willow'), (3.2, 27.5, 'green'), (48.4, 27.0, 'willow'), (25.5, 26.6, 'green'), (1.0, 35.5, 'green'), (41.5, 36.9, 'green')): tree(cc, rr, p)
# ---------- 街上的東西：民居、燈籠幌子、井、鼓、石獅、告示、晾的東西、樹和草 ----------
WD = (hx('#8a5e3c'), hx('#7c5335'), hx('#523621')); BARREL = (['#6b4a30', '#a67a50', '#8a5e3c', '#6b4a30', '#523621'], ['#33485c', '#5a7a8c', '#8a5e3c'])
def lanterns(key, pts, z=44): (not key or OPEN != key) and [hang_lantern(c, r, z) for c, r in pts]      # 那一棟打開時，掛在牆上的東西跟著收掉
house('民居甲', 1.2, 4.8, 29.8, 33.2, [(56, 'plaster')], 'grey', k=18, door=('s', 2.6, 3.6), seed=11); house('民居乙', 16.3, 19.3, 28.8, 32.0, [(56, 'plaster')], 'thatch', k=18, door=('s', 17.3, 18.3), seed=12)
shed('茶棚', 32.4, 34.6, 36.2, 37.2, 34); table(33.0, 34.0, 36.5, 37.0, 14); sprite(icon('tea'), 33.5, 36.8, 14, dy=4); [stool(cc, 37.05) for cc in (32.9, 33.8)]
lanterns('smithy', [(2.8, 21.62), (5.0, 21.62)]); lanterns('guild', [(14.9, 21.62), (17.1, 21.62)]); lanterns('inn', [(42.0, 21.62), (44.0, 21.62)]); lanterns('yamen', [(22.2, 32.42), (24.3, 32.42)]); lanterns('tanner', [(43.9, 34.12), (45.7, 34.12)])
lanterns('apoth', [(10.62, 31.75), (10.62, 33.4)]); lanterns('', [(10.1, 12.32), (11.9, 12.32)], TZ + 44); lanterns('', [(28.75, 38.0), (31.25, 38.0)], 30)
OPEN != 'smithy' and banner(5.55, 21.52, 78, '鐵'); OPEN != 'inn' and banner(45.4, 21.52, 66, '酒'); OPEN != 'apoth' and banner(10.52, 33.8, 60, '藥', face='e')
cyl(34.5, 28.8, 30, 12, ['#a39b88', '#878073', '#7d776b', '#625c53', '#4c4740'], ['#1f2a35', '#33485c', '#4c4740'], None, 0, False)      # 井：石井欄＋木架＋水桶
for cc in (34.0, 34.92): box(cc, cc + 0.08, 28.76, 28.84, 0, 40, *WD)
box(34.0, 35.0, 28.77, 28.83, 38, 42, *WD, shadow=False); cyl(35.5, 29.3, 12, 8, *BARREL, hoops=[2]); bench(37.8, 39.3, 29.55, 29.85); table(39.5, 40.1, 29.3, 29.8, 14); sprite(icon('tea'), 39.8, 29.6, 14, dy=4)
LAMPS = ((32.8, 26.8), (40.7, 26.8), (40.7, 32.7), (29.0, 25.6), (14.0, 25.4), (31.6, 36.0))      # 街燈：廣場三盞、十字街口、西巷口、南鎮口
for cc, rr in LAMPS: floor_lamp(cc, rr)
if OPEN == 'morning': morning()
lion(28.35, 33.05); lion(28.35, 35.2, True); flag(27.1, 33.2, 100)      # 鎮衙：門口石獅、院裡旗杆、堂前鳴冤鼓、街邊告示板
if OPEN != 'yamen': box(24.5, 24.9, 32.6, 32.9, 0, 16, *WD); cyl(24.7, 32.78, 18, 10, ['#7a221c', '#c2443a', '#a8322a', '#7a221c', '#5c1a14'], ['#d8cfb8', '#f0e9d6', '#b8892e'], None, 16, False)
nb = planks(51, 38, WOOD, 8)      # 委託板：立在鎮衙門樓外的街邊（接委託不用進正堂），兩根柱子頂一道壓頂
for x0, y0, x1, y1, k in ((3, 4, 13, 18, '#e8dfc8'), (16, 6, 28, 16, '#e0d4b8'), (6, 21, 18, 34, '#efe6d0'), (21, 19, 29, 32, '#d8ccb0'), (32, 5, 47, 17, '#efe6d0'), (33, 20, 44, 34, '#e0d4b8')): rect(nb, x0, y0, x1, y1, k); rect(nb, x0 + 2, y0 + 2, x1 - 2, y0 + 3, '#5a4a3c'); rect(nb, x0 + 2, y0 + 5, x1 - 3, y0 + 6, '#5a4a3c'); rect(nb, x1 - 4, y1 - 4, x1 - 2, y1 - 2, '#c2443a')
box(28.25, 28.35, 30.9, 32.5, 12, 50, *WD[:2], nb); [box(28.22, 28.38, rr, rr + 0.1, 0, 56, *WD, outline=False) for rr in (30.82, 32.48)]; box(28.15, 28.45, 30.74, 32.66, 56, 61, hx('#5a554e'), hx('#4a4640'), hx('#3a3632')); LABELS.append(('委託板', 28.3, 31.7, 84))
box(12.0, 12.5, 12.9, 13.3, TZ, TZ + 10, hx('#6a6252'), hx('#5a5244'), hx('#463f34')); smoke(12.25, 13.1, TZ + 14); flag(9.2, 12.9, TZ + 78); flag(13.3, 12.9, TZ + 78)      # 窯神廟：香爐、兩面旗
def hide(c, r, col, seed):      # 晾皮架：兩根柱子一根橫桿，上面繃一張皮
    a = np.full((30, 26), -1, np.int64); yy, xx = np.mgrid[0:30, 0:26]; m = (np.abs(xx - 12.5) < 11.5 - 3 * np.abs(np.sin(yy / 4.5 + seed))) & (yy > 0) & (yy < 29); a[m] = pk(col); a[m & ((xx * 3 + yy * 2 + seed * 5) % 11 == 0)] = pk('#5a4030'); a[m & (xx < 6 + (yy % 5))] = pk('#c9b08a')
    for cc in (c - 0.55, c + 0.5): box(cc, cc + 0.08, r, r + 0.08, 0, 44, *WD)
    box(c - 0.55, c + 0.58, r + 0.02, r + 0.06, 42, 45, *WD, shadow=False); sprite(a, c, r + 0.05, 10, outline=True, bias=1.0)
for i, k in enumerate(('#a8845a', '#8a6a4a', '#b89a6a')): hide(43.2 + i * 1.5, 27.7, k, i)
def wash(c0, c1, r, z=0):      # 晾衣繩
    for cc in (c0, c1): box(cc, cc + 0.08, r, r + 0.08, z, z + 40, *WD)
    box(c0, c1, r + 0.02, r + 0.06, z + 38, z + 40, *WD, shadow=False)
    for i, col in enumerate((0xd8cfb8, 0x6a86a0, 0xb8553a, 0xc9b458)): a = np.full((13 + 5 * (i % 2), 10), col, np.int64); a[:, -2:] = col - 0x181818; sprite(sway(a, 1.2, i * 1.7, 2, True), c0 + 0.4 + i * (c1 - c0 - 0.5) / 4.0, r + 0.04, z + 38 - a.shape[0], outline=True, bias=1.0)
wash(0.3, 2.3, 6.6, TZ); wash(3.8, 5.8, 6.6, TZ); wash(0.4, 2.2, 34.4); wash(16.3, 18.5, 34.3)
for cc, rr in ((6.95, 8.2), (7.4, 12.2), (7.5, 12.9), (7.2, 7.6)): cyl(cc, rr, 14, 12, JAR, JARL, None, TZ, False)      # 棚戶門口的水缸、柴
box(7.0, 8.2, 9.0, 9.35, TZ, TZ + 14, plank_top(7.0, 9.0, True, pw=7), woodpile_img(38, 14), hx('#523621')); woodpile(48.2, 49.3, 21.75, 22.1, 16); cyl(49.3, 20.4, 22, 20, *BARREL, hoops=[4, 15]); crate(22.5, 20.6, 0.7, 18, 0, 6); crate(22.4, 19.7, 0.6, 14, 0, 7); cyl(23.3, 21.2, 20, 18, *BARREL, hoops=[4, 13])
for cc, rr, p in ((5.6, 27.0, 'green'), (12.2, 27.2, 'willow'), (22.6, 26.6, 'willow'), (46.5, 36.3, 'green'), (14.2, 35.2, 'willow')): tree(cc, rr, p)
for cc, rr, zz in ((0.9, 27.9, 0), (36.8, 36.9, 0), (48.6, 31.0, 0), (20.6, 36.9, 0), (8.6, 5.6, TZ), (13.6, 2.6, TZ), (43.5, 2.4, TZ), (20.9, 12.9, TZ)): dead_tree(cc, rr, z=zz, leaf=0.9, h=62)
_rg = np.random.RandomState(7); tufts([(_rg.uniform(0.5, 49.5), 37.45) for _ in range(16)] + [(49.6, _rg.uniform(26, 37)) for _ in range(6)] + [(0.15, _rg.uniform(26, 37)) for _ in range(6)] + [(_rg.uniform(0.5, 49), 14.5 + 0.2 * _rg.rand()) for _ in range(14)])
# ---------- 土牆、出入口 ----------
MW = (hx('#9c917c'), hx('#8a7f6c'), hx('#6f6658')); mw = lambda n, sd: bricks(int(n * 32), 26, ['#8a7f6c', '#857a67', '#8f8471'], '#766c5b', 56, 7, sd); mwe = lambda n, sd: bricks(int(n * 32), 26, ['#6f6658', '#6a6154', '#74695b'], '#5e5548', 56, 7, sd)
for a, b in ((-0.3, 28.4), (31.6, CW)): box(a, b, 37.6, 37.9, 0, 26, MW[0], mw(b - a, 3), MW[2])
for a, b in ((TE, 22.3), (25.2, 37.9)): box(CW - 0.3, CW, a, b, 0, 26, MW[0], MW[1], mwe(b - a, 4))
for a, b in ((TE + 2.2, 22.3), (25.2, 37.6)): box(-0.3, 0, a, b, 0, 26, MW[0], MW[1], mwe(b - a, 5))
for cc, rr in ((28.1, 37.5), (31.3, 37.5), (CW - 0.5, 21.9), (CW - 0.5, 25.1), (-0.4, 21.9), (-0.4, 25.1)): box(cc, cc + 0.6, rr, rr + 0.6, 0, 58, *MW)
gs = img(121, 26, '#5c3d28'); rect(gs, 0, 0, 121, 2, '#8a5e3c'); rect(gs, 0, 24, 121, 26, '#3a2619'); plaque(gs, 32, 3, '灰窯鎮'); ge = img(121, 26, '#523621'); rect(ge, 0, 24, 121, 26, '#33211a'); plaque(ge, 32, 3, '灰窯鎮')      # 鎮口、東口：門柱上架一根橫額，蓋個小瓦頂
box(28.1, 31.9, 37.55, 37.9, 58, 84, hx('#3a2619'), gs, hx('#523621')); gable_roof(28.0, 32.0, 37.4, 38.05, 84, 'grey', k=18)
box(CW - 0.5, CW + 0.1, 21.9, 25.7, 58, 84, hx('#3a2619'), hx('#5c3d28'), ge); gable_roof(CW - 0.65, CW + 0.25, 21.75, 25.85, 84, 'grey', k=18, ns=True)
LABELS += [('鎮口', 30.0, 38.4, 70), ('東口', 50.3, 23.7, 70), ('往官道驛站', 1.2, 23.7, 10), ('大街', 16.0, 23.7, 6)]

# ---------- 動線：從西邊官道進來，每個門口、北坡上每一區都要走得到 ----------
T = dict({(k or '側屋') + '門口': v for k, v in DOORS.items()}, 立窯西=(25.5, 15.5), 龍窯火口=(30.0, 16.2), 立窯東=(34.5, 15.5), 井=(34.5, 29.9), 棚戶=(3.5, 10.4), 成品場=(43.0, 12.0), 取土坑邊=(3.0, 6.2), 晾坯棚=(21.9, 12.3), 鎮口=(30.0, 37.2), 東口=(49.5, 23.7), 委託板=(29.0, 31.7), 肉攤前=(33.75, 32.55), 菜攤前=(36.35, 32.6), 魚攤前=(38.75, 32.55), 打鐵爐前=(7.6, 19.6))
walk_check((0.5, 23.7), T, block=[(-4, 10, TE - 0.2, TE + 0.2), (11.6, 37.2, TE - 0.2, TE + 0.2), (38.5, 58, TE - 0.2, TE + 0.2), (0, 6, 1, 5.5)], free=[(10, 11.6, TE - 0.5, TE + 2.4), (37.2, 38.5, TE - 0.5, TE + 2.4)])
WARM = (1.0, 0.8, 0.45); FIRE = (1.0, 0.6, 0.26)
NL = [v + ('day',) for v in dict(inn=[(43.0, 19.0, 70, WARM, 7.0, 1.3), (47.8, 19.8, 50, WARM, 4.0, 1.2)], smithy=[(3.9, 19.6, 70, WARM, 6.0, 1.3)], apoth=[(8.2, 31.6, 70, WARM, 6.0, 1.3), (12.0, 30.3, 50, WARM, 3.5, 1.1)], tanner=[(44.7, 32.0, 60, WARM, 6.0, 1.3)], yamen=[(23.5, 30.2, 80, WARM, 7.5, 1.3)], guild=[(16.0, 19.2, 70, WARM, 7.0, 1.3), (21.0, 19.8, 50, WARM, 4.0, 1.2)]).get(OPEN, [])] + [(25.5, 12.3, 156, FIRE, 4.5, 1.5, 'day'), (34.5, 12.3, 156, FIRE, 4.5, 1.5, 'day'), (7.6, 19.6, 30, FIRE, 7.0, 2.4, 'day'), (25.5, 15.6, 30, FIRE, 6.0, 2.0, 'day'), (30.0, 16.2, 26, FIRE, 6.0, 2.0, 'day'), (34.5, 15.6, 30, FIRE, 6.0, 2.0, 'day')] + [(c, r, 40, WARM, 4.0, 1.2) for c, r in DOORS.values()] + [(c + 0.3, r + 0.3, 34, WARM, 4.5, 1.3) for c, r in LAMPS]
render(NL, roofs=ROOFL, bounds=(-1, CW + 1, -1, RH + 1.5), fire_box=(6.6, 8.6, 17.8, 19.1), aged=AGED, **IN)

# EXPORT=<repo 根目錄>：輸出遊戲用的圖（SPEC-ART4）。
#   VIEW=all：底圖 img/iso/huiyao_<時段>.png；白天那次另外輸出深度圖和 js/iso_huiyao.js（原點、可走格、門口、室內小圖疊在哪）。
#   VIEW=<棟> OPEN=<棟>：那一棟走進去的樣子 img/iso/huiyao_in_<棟>_<時段>.png——只留跟底圖不一樣的像素（其餘透明），疊在底圖上就是「屋頂淡掉」；白天那次另外輸出深度 …_depth.png（B＝255 的像素才算數）。底圖要先輸出好。
if EXP:
    import base64, json
    from PIL import Image
    os.environ['LABEL'] = '0'; os.makedirs(EXP + '/img/iso', exist_ok=True)
    dep = lambda: np.where(zb < -1e8, 0, np.clip((zb + 512) * 16, 1, 65535)).astype(np.uint16)      # 深度＝(c+r)×16＋z（px），加 512 再乘 16 存成 16 位元：R 高位、G 低位
    JS = EXP + '/js/iso_huiyao.js'; bits = lambda g: base64.b64encode(np.packbits(g).tobytes()).decode()
    def js_in(): return json.loads(open(JS).read().split('.huiyao = ', 1)[1].rsplit(';', 1)[0]) if os.path.exists(JS) else {}
    def js_out(J): open(JS, 'w').write("/* 產生檔，不要手改：EXPORT=<repo 根目錄> VIEW=all python3 .claude/skills/shanhai-iso-scene/scripts/drafts/town.py day（SPEC-ART4）；室內的可走格（inwalk）是 VIEW=<棟> OPEN=<棟> 輸出白天那次補進來的。\n * 灰窯鎮斜視角場景的原點、可走格（每格 1/%d 格，bits 是逐列打包的位元）、門口與站位（格座標 [c, r]）、室內小圖疊在底圖的哪裡（inside：[x, y, 寬, 高]）、每間室內的可走格（inwalk：格式同 walk，只包那一棟）。 */\n'use strict';\n(window.SHL_ISO_DATA = window.SHL_ISO_DATA || {}).huiyao = %s;\n" % (WALK[1], json.dumps(J, ensure_ascii=False)))
    if OPEN:
        assert V == OPEN and OPEN in INKEYS, 'EXPORT 室內：VIEW 和 OPEN 要是同一棟'
        dx, dy = 1266 - CAM[0], 130 - CAM[1]; cut = lambda a: a[dy:dy + H, dx:dx + W]
        def edge(m): m[:3] = m[-3:] = False; m[:, :3] = m[:, -3:] = False; return m      # 畫布最外圈的描邊和整張圖不一樣，不要
        v = np.asarray(Image.open(OUT).convert('RGB')).astype(int); b = cut(np.asarray(Image.open('%s/img/iso/huiyao_%s.png' % (EXP, TIME)).convert('RGB')).astype(int))
        assert b.shape == v.shape, '小圖超出底圖'; m = edge(np.abs(v - b).sum(2) > 0)
        Image.fromarray(np.dstack([v * m[..., None], m * 255]).astype(np.uint8), 'RGBA').save('%s/img/iso/huiyao_in_%s_%s.png' % (EXP, OPEN, TIME), optimize=True)
        ring = m[3:7].sum() + m[-7:-3].sum() + m[:, 3:7].sum() + m[:, -7:-3].sum(); print('in', OPEN, TIME, '不一樣的像素', int(m.sum()), '貼著畫布邊的', int(ring))
        if TIME == 'day':
            d = dep(); bd = cut(np.asarray(Image.open(EXP + '/img/iso/huiyao_depth.png').convert('RGB')).astype(np.uint16)); md = edge(d != (bd[..., 0] << 8 | bd[..., 1]))
            Image.fromarray(np.dstack([d >> 8, d & 255, md * 255]).astype(np.uint8)).save('%s/img/iso/huiyao_in_%s_depth.png' % (EXP, OPEN), optimize=True)
            if OPEN != 'morning':      # 這一棟的可走格：從街上走得到、在 ROOMS 裡、不在櫃台後面；裁到只包這一棟，補進 js/iso_huiyao.js 的 inwalk
                g, HS_, C0_, R0_ = WALK; gr, gc = np.mgrid[0:g.shape[0], 0:g.shape[1]]; cc = (gc + 0.5) / HS_ + C0_; rr = (gr + 0.5) / HS_ + R0_
                inr = lambda q: (cc >= q[0]) & (cc < q[1]) & (rr >= q[2]) & (rr < q[3])
                m = g & np.logical_or.reduce([inr(q) for q in ROOMS]) & ~np.logical_or.reduce([inr(q) for q in STAFF[OPEN]]); ys, xs = np.nonzero(m); y0, x0 = ys.min(), xs.min(); m = m[y0:ys.max() + 1, x0:xs.max() + 1]
                J = js_in(); assert J, '先輸出 VIEW=all'; J.setdefault('inwalk', {})[OPEN] = dict(c0=C0_ + x0 / HS_, r0=R0_ + y0 / HS_, hs=HS_, w=m.shape[1], h=m.shape[0], bits=bits(m)); js_out(J); print('inwalk', OPEN, m.shape, int(m.sum()))
    else:
        assert V == 'all', 'EXPORT 只能配 VIEW=all，或 VIEW＝OPEN＝同一棟'
        x0, y0 = max(0, scr(-2.5, 40.5)[0]), max(0, scr(-2.5, -2.5)[1] - 330); x1, y1 = min(W, scr(52.5, -2.5)[0]), min(H, scr(52.5, 40.5)[1] + 8); assert (x0, y0) == (0, 0)
        Image.open(OUT).convert('RGB').crop((x0, y0, x1, y1)).save('%s/img/iso/huiyao_%s.png' % (EXP, TIME), optimize=True)
        if TIME == 'day':
            d = dep()[y0:y1, x0:x1]
            Image.fromarray(np.dstack([d >> 8, d & 255, np.zeros_like(d)]).astype(np.uint8)).save(EXP + '/img/iso/huiyao_depth.png', optimize=True)
            g = WALK[0]; J = dict(w=x1 - x0, h=y1 - y0, ox=scr(0, 0)[0] - x0, oy=scr(0, 0)[1] - y0, tz=TZ, te=TE, steps=[[10, 11.6], [37.2, 38.5]], doors=DOORS, pts=T, lamps=[list(p) for p in LAMPS],
                                  inside={k: [1266 - cam_in(k)[0], 130 - cam_in(k)[1], INW, INH] for k in INKEYS},
                                  walk=dict(c0=WORLD[0], r0=WORLD[1], hs=WALK[1], w=g.shape[1], h=g.shape[0], bits=bits(g)))
            old = js_in().get('inwalk'); old and J.update(inwalk=old); js_out(J)      # 室內的可走格是各棟那次補的：留著
    print('exported', OPEN or 'all', TIME)
from PIL import Image, ImageDraw, ImageFont      # 名牌：直接寫在算好的圖上（LABEL=0 不寫）
if os.environ.get('LABEL', '1') == '1':
    im = Image.open(OUT).convert('RGB'); d = ImageDraw.Draw(im); F = ImageFont.truetype('/usr/share/fonts/opentype/unifont/unifont.otf', 16)
    for t, c, r, z in LABELS:
        x, y = scr(c, r, z); w = int(d.textlength(t, font=F))
        if -w < x < W + w and 0 < y < H: d.rectangle([x - w // 2 - 3, y - 10, x + w // 2 + 3, y + 9], fill='#1d1a16'); d.text((x - w // 2, y - 8), t, font=F, fill='#ffe14a')
    im.save(OUT)
