"""灰窯鎮草稿第二版：建築改成「小佔地、往上疊、多個量體、屋頂各不相同」。牆面是自動排的（門、窗、柱），還不是細修。
用法：[VIEW=all|kiln|plaza|west] [WALK=1] python3 town.py [day|dusk|night]。座標：c 往東、r 往南；北坡窯場比鎮上高 TZ px，坡腳在 r=TE。"""
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
VIEWS = {'all': None, 'kiln': (30.0, 13.0), 'plaza': (31.5, 30.0), 'west': (9.0, 23.0), 'inn': (44.5, 21.0)}
V = os.environ.get('VIEW', 'all'); V in VIEWS or sys.exit('VIEW 只能是：' + '、'.join(VIEWS))
if V == 'all': os.environ.setdefault('SIZE', '2920x1600')
os.environ.setdefault('WORLD', '-4,-4,60,46'); OUT = os.environ.setdefault('OUT', 'town_%s.png' % V)
from iso import *
from kit import *
camera(*((1266, 130) if V == 'all' else (398 - int((VIEWS[V][0] - VIEWS[V][1]) * 32), 300 - int((VIEWS[V][0] + VIEWS[V][1]) * 16))))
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
ground(flat('#857a66', [(-4, 58, 22.5, 25, ROAD), (23, 37, 14.7, 22.5, LIME), (28.7, 31.3, 14.7, 44, ROAD), (10, 11.6, 14, 22.5, ROAD), (14, 15.6, 25, 37.4, ROAD), (31.3, 58, 34.8, 36, ROAD), (32.5, 41, 26.5, 33, PLAZA), (20, 27.8, 32.3, 36, PLAZA)]))
tid = newid(False)
top(0, CW, -1, TE, TZ, flat('#9c9686', [(0, 6, 1, 5.5, WATER), (22, 38.5, 0, TE, LIME), (46.8, 50, 2, 12, '#b8b2a4')], False), tid); south(0, CW, TE, 0, TZ, bricks(CW * 32, TZ, ['#6f675a', '#665e52', '#787062'], '#3f3a34', 22, 8, 3), tid); east(CW, -1, TE, 0, TZ, hx('#5a5348'), tid)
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
def house(name, c0, c1, r0, r1, floors, pal='grey', roof='gable', ns=False, k=20, door=None, z0=5, sk=None, inset=0.0, seed=1):
    """一棟房子：石台基＋一層一層疊（floors＝[(高, 牆的樣子), …]，層與層之間一圈腰簷；inset>0 最上面一層往裡收）＋屋頂。
    roof＝gable 人字｜hip 四面坡｜xie 歇山；door＝('s', c 起, c 迄)｜('e', r 起, r 迄)。回傳屋頂。"""
    zb_ = z0 - 5; box(c0 - 0.4, c1 + 0.4, r0 - 0.4, r1 + 0.6, zb_, z0, hx('#8a8378'), bricks(int((c1 - c0 + 0.8) * 32), 5, SB, '#3f3a34', 16, 5, 1), hx('#5e584f'))
    if door: DOORS[name] = ((door[1] + door[2]) / 2.0, r1 + 0.95) if door[0] == 's' else (c1 + 0.75, (door[1] + door[2]) / 2.0)
    z = z0; n = len(floors)
    for i, (h, st) in enumerate(floors):
        if i == n - 1 and inset: c0 += inset; c1 -= inset; r0 += inset * 0.8; r1 -= inset * 0.8
        ds = ((door[1] - c0) * 32, (door[2] - c0) * 32) if door and i == 0 and door[0] == 's' else None; de = ((r1 - door[2]) * 32, (r1 - door[1]) * 32) if door and i == 0 and door[0] == 'e' else None
        S = facade(int((c1 - c0) * 32), h, st, seed + i, ds, i > 0); E = facade(int((r1 - r0) * 32), h, st, seed + i + 5, de, i > 0, True)
        if name and door and ((n == 1 and h >= 96) or (i == 1)):      # 匾：一層的掛門上，兩層以上掛二樓正中
            f_ = S if door[0] == 's' else E; pw = len(name) * 17 + 6; cx = f_.shape[1] // 2 if i == 1 else int(((ds or de)[0] + (ds or de)[1]) / 2); plaque(f_, cx - pw // 2, 27 if i == 1 else h - 46 - 23, name)
        o = box(c0, c1, r0, r1, z, z + h, hx('#3a302a'), S, E); z += h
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
def mouth(w, h, x0, x1, mh, seed=1):      # 窯口：磚牆上一個黑洞，裡面是火
    a = bricks(w, h, ['#b9a58c', '#ae9a82', '#c2ae95', '#a8947c'], '#7a6a58', 18, 7, seed); rect(a, x0 - 4, h - mh - 4, x1 + 4, h, '#5a4a3c'); rect(a, x0, h - mh, x1, h, '#2a1a12'); rect(a, x0 + 6, h - mh + 8, x1 - 6, h, '#d9822b'); rect(a, x0 + 12, h - mh + 16, x1 - 12, h, '#f0b050'); return a
def chimney(c0, c1, r0, r1, z0, z1): w = int((c1 - c0) * 32); box(c0, c1, r0, r1, z0, z1, hx('#3a2a26'), bricks(w, z1 - z0, BR_D, '#2e201a', 14, 6, 4), bricks(int((r1 - r0) * 32), z1 - z0, ['#3f2c26', '#382722'], '#231813', 14, 6, 5), outline=False); smoke((c0 + c1) / 2.0, (r0 + r1) / 2.0, z1 + 4)

# ---------- 北坡窯場 ----------
for a, b, c, d2 in ((0.5, 3.0, 7.3, 9.3), (3.8, 6.3, 7.3, 9.3), (0.8, 3.3, 11.3, 13.2), (4.2, 6.8, 11.3, 13.2)):      # 窯工棚戶：矮屋＋比屋頂高的煙囪
    house('', a, b, c, d2, [(40, 'plaster')], 'thatch', k=20, z0=TZ + 5); box(b - 0.7, b - 0.3, c + 0.2, c + 0.6, TZ, TZ + 110, hx('#6a5c50'), hx('#5c5046'), hx('#463e36'))
LABELS.append(('窯工棚戶', 3.7, 10.0, TZ + 120))
house('窯神廟', 9.0, 13.0, 8.6, 12.2, [(84, 'red')], 'blue', 'xie', k=24, door=('s', 10.4, 11.6), z0=TZ + 5)
shed('晾坯棚', 15, 20, 6, 11, 54, TZ)
for i in range(4): pile('', 15.6 + i * 1.1, 16.3 + i * 1.1, 7, 10.2, 12, '#a8785a', TZ)
KB, KBD = ['#b9a58c', '#ae9a82', '#c2ae95', '#a8947c'], ['#8f7e68', '#857460', '#99876f']
def band(a, ys):      # 鐵箍
    for y in ys: rect(a, 0, y, a.shape[1], y + 3, '#4a4038')
    return a
for i, c0 in enumerate((23.5, 32.5)):      # 立窯：嵌在擋土牆裡，出灰口朝南，上料口在坡上
    box(c0, c0 + 4, 10.0, 14.7, 0, 64, hx('#b9a58c'), mouth(128, 64, 42, 86, 44, i), bricks(150, 64, KBD, '#5e5042', 18, 7, 5))
    for j, (d, za, zb_) in enumerate(((0.35, 64, 100), (0.7, 100, 132))): box(c0 + d, c0 + 4 - d, 10.0 + d, 14.7 - d, za, zb_, hx('#b9a58c'), band(bricks(int((4 - 2 * d) * 32), zb_ - za, KB, '#7a6a58', 18, 7, i + j), (6, 24)), band(bricks(int((4.7 - 2 * d) * 32), zb_ - za, KBD, '#5e5042', 18, 7, 6 + j), (6, 24)), outline=j == 0)
    g = box(c0 + 1.1, c0 + 2.9, 11.2, 13.5, 132, 134, hx('#e8902e'), hx('#2a1a12'), hx('#2a1a12'), outline=False); EMIS.add(g); smoke(c0 + 2, 12.3, 140)
    for j in range(3): box(c0 + 1.2, c0 + 2.8, 7.6 + j * 0.8, 8.4 + j * 0.8 + (j == 2) * 0.2, TZ, TZ + 18 + j * 17, hx('#9c9686'), hx('#857f70'), hx('#6f695c'), outline=False)      # 上料坡
    LABELS.append(('立窯', c0 + 2, 12.3, 156))
box(28.6, 31.4, TE, 15.4, 0, 62, hx('#b9a58c'), mouth(89, 62, 24, 65, 40, 3), hx('#8f7e68'))      # 龍窯：火口在主街盡頭，窯身一節一節往北爬高
for i in range(6):
    r1 = TE - 2 * i; r0 = max(2.1, r1 - 2); h = 22 + 13 * i; ef = bricks(int((r1 - r0) * 32), h, KBD, '#5e5042', 18, 7, i)
    rect(ef, 24, h - 20, 38, h - 8, '#2a1a12'); rect(ef, 27, h - 16, 35, h - 8, '#d9822b')      # 投柴孔
    box(28.5, 31.5, r0, r1, TZ, TZ + h, hx('#b9a58c'), bricks(96, h, ['#a8947c', '#9e8a72', '#b29e86'], '#6f6252', 18, 7, i), ef)
    for j, d in enumerate((0.3, 0.7)): box(28.5 + d, 31.5 - d, r0, r1, TZ + h + j * 7, TZ + h + 7 + j * 7, hx('#c2ae95'), hx('#a8947c'), hx('#8f7e68') * (1 - 0.08 * j), outline=False)      # 拱背
chimney(29.5, 30.5, 1.5, 2.1, TZ, TZ + 190); LABELS.append(('龍窯', 30.0, 8.0, TZ + 100))
pile('石料堆', 22.3, 26.3, 3.6, 6.6, 16, '#c9c6bc', TZ, 3); pile('煤堆', 33.7, 37.7, 3.6, 6.6, 14, '#34302c', TZ, 3)
for i, k in enumerate(('#a8553a', '#a8553a', '#77736a', '#8a6a4a', '#e0dccf', '#e0dccf')): pile('', 40.2 + (i % 3) * 2.1, 41.8 + (i % 3) * 2.1, 6.4 + (i // 3) * 2.4, 8.0 + (i // 3) * 2.4, 16 + (i % 2) * 6, k, TZ)
LABELS.append(('成品場', 43.2, 8.6, TZ + 34)); pile('廢品坡', 47.0, 49.8, 2.5, 11.5, 10, '#aaa498', TZ); pile('', 47.3, 49.6, TE, 15.1, 12, '#aaa498'); LABELS.append(('取土坑', 3.0, 3.2, TZ + 8))
# ---------- 大街北側 ----------
RS = house('石記鐵鋪', 1.4, 6.4, 17, 21.5, [(100, 'plaster')], 'grey', k=22, door=('s', 3.2, 4.6))      # 一層：陡屋頂＋氣樓，旁邊露天的打鐵場
GZ = int(RS['zr']); go = box(2.9, 4.9, 18.75, 19.75, GZ - 6, GZ + 14, hx('#3a302a'), hx('#3a2619'), hx('#33211a'), outline=False); RG = gable_roof(2.9, 4.9, 18.75, 19.75, GZ + 14, 'grey', k=18); east(4.9, 18.75, 19.75, GZ + 14, int(RG['zr']) + 1, hx('#33211a'), go, clip=lambda r, zz: zz <= RG['z'](r) - 1)
box(6.0, 10.0, 16.6, 22.1, 0, 5, hx('#8a8378'), hx('#6e675d'), hx('#5e584f')); box(6.4, 9.6, 17.6, 17.85, 5, 122, hx('#3a2a26'), bricks(102, 117, BR_D, '#2e201a', 14, 6, 2), hx('#3f2c26'))
fm = bricks(58, 45, BR, '#3a241c', 14, 6, 7); rect(fm, 16, 17, 42, 45, '#1d1210'); rect(fm, 20, 23, 38, 45, '#7a3a1c'); rect(fm, 23, 29, 35, 45, '#c2443a'); rect(fm, 26, 35, 32, 45, '#f6b03a')
box(6.7, 8.5, 17.85, 19.0, 5, 50, hx('#4f332c'), fm, bricks(37, 45, BR_D, '#2e201a', 14, 6, 3)); chimney(7.0, 8.0, 17.9, 18.7, 50, 176)
LR = lean_roof(6.45, 9.6, 17.85, 19.2, 124, 'grey', k=10, moss=13)
for cc in (9.35, 6.5): box(cc, cc + 0.16, 19.05, 19.21, 5, int(LR['z'](19.1)) - 2, hx(POST[0]), hx(POST[1]), hx(POST[2]))
box(7.75, 8.15, 20.0, 20.3, 5, 13, hx('#8a5e3c'), hx('#7c5335'), hx('#523621')); box(7.6, 8.35, 19.98, 20.32, 13, 20, hx('#5a5a66'), hx('#3e3e48'), hx('#2a2a32')); box(8.7, 9.4, 20.2, 20.8, 5, 14, hx('#33485c'), hx('#7c5335'), hx('#523621')); pile('', 8.7, 9.4, 18.1, 19.0, 14, '#2a2622', 5)
house('天星分號', 12.5, 19.5, 16.5, 21.5, [(84, 'plaster'), (66, 'wood')], 'green', 'xie', k=22, door=('s', 15.3, 16.7))      # 兩層：腰簷＋歇山；旁邊矮一截的貨倉
house('', 19.5, 22.3, 18.0, 21.5, [(64, 'plaster')], 'grey', ns=True, k=20, door=('s', 20.4, 21.4), seed=4)
pile('石灰袋', 24.0, 26.0, 17.5, 19, 14, '#e0dccf'); pile('灰車', 33.2, 34.4, 17.2, 18.0, 14, '#6a5c40'); LABELS.append(('窯前場', 26.5, 20.5, 8))
house('老窯客棧', 41.5, 46.5, 17.0, 21.5, [(84, 'plaster'), (66, 'wood'), (66, 'plaster')], 'red', 'xie', k=24, door=('s', 43.4, 44.6), inset=0.8, seed=2)      # 三層：每層收一圈簷
RK = house('', 46.5, 49.0, 18.1, 21.5, [(60, 'plaster')], 'grey', ns=True, k=22, door=('s', 47.1, 48.0), seed=6); chimney(48.1, 48.8, 18.4, 19.1, 70, 150)
# ---------- 大街南側：靠街只放矮的；一層的店和官府在南邊那一排 ----------
house('回春藥鋪', 6, 10.5, 29, 34.2, [(100, 'plaster')], 'grey', ns=True, k=20, door=('e', 31.9, 33.2), seed=3)      # 一層：屋脊轉向、門朝東；北邊平頂的藥庫，頂上是曬藥台
box(10.5, 13.2, 29, 31.6, 5, 70, plank_top(10.5, 29, True, pw=9), facade(86, 65, 'plaster', 8), facade(83, 65, 'plaster', 9, None, False, True)); box(10.5, 13.2, 31.52, 31.6, 70, 80, hx('#8a5e3c'), hx('#6b4a30'), hx('#523621')); box(13.12, 13.2, 29, 31.6, 70, 80, hx('#8a5e3c'), hx('#6b4a30'), hx('#523621'))
for (cc, rr), (fill, hi) in zip(((11.1, 29.7), (11.9, 29.6), (12.6, 29.9), (11.3, 30.6), (12.2, 30.7)), (('#6f8f4a', '#8aaa5c'), ('#b0503a', '#d0705a'), ('#c8a84a', '#e6c86a'), ('#7a5a3a', '#9a7a52'), ('#6f8f4a', '#8aaa5c'))): tray(cc, rr, 70, fill, hi)
house('鎮衙', 20, 26.5, 28.5, 32.3, [(110, 'red')], 'blue', 'hip', k=18, door=('s', 22.6, 23.9), seed=5)      # 官府：四面坡的正堂＋院牆＋東邊的門樓＋班房
YW = (hx('#cfc8b8'), bricks(250, 44, ['#cfc8b8', '#c4bdad', '#d6cfc0'], '#a39c8c', 30, 11, 2), hx('#a39c8c'))
box(19.6, 27.8, 35.8, 36.0, 0, 44, *YW); box(27.6, 27.8, 32.9, 33.4, 0, 44, *YW); box(27.6, 27.8, 34.8, 35.8, 0, 44, *YW); box(19.6, 19.8, 32.9, 35.8, 0, 44, *YW)
for rr in (33.25, 34.8): box(27.5, 27.9, rr, rr + 0.25, 0, 66, hx(RED[0]), hx(RED[1]), hx(RED[2]))
gable_roof(27.3, 28.1, 33.2, 35.1, 66, 'blue', k=18, ns=True)
bo = box(20.2, 22.8, 33.4, 35.8, 0, 56, hx('#888276'), facade(83, 56, 'plaster', 7), facade(76, 56, 'plaster', 8, (20, 50), False, True)); LB = lean_roof(20.2, 22.8, 33.4, 35.8, 76, 'grey', k=8); east(22.8, 33.4, 35.8, 56, 80, hx('#a79b84'), bo, clip=lambda r, zz: zz <= LB['z'](r)); DOORS['班房、牢'] = (23.4, 34.7); LABELS.append(('班房、牢', 21.5, 34.6, 92))
pile('委託板', 28.25, 28.35, 35.0, 35.9, 44, '#8a5e3c')
house('皮匠鋪', 42.5, 47, 30, 34, [(74, 'plaster')], 'thatch', 'hip', k=20, door=('s', 44.2, 45.4), seed=7)
for i in range(3): pile('', 42.6 + i * 1.6, 43.9 + i * 1.6, 27.6, 27.8, 42, '#a8947c')
LABELS.append(('晾皮架', 44.8, 27.7, 56))
pile('井', 34.0, 35.0, 28.3, 29.3, 14, '#8a8378'); tree(38.6, 28.8); LABELS.append(('說書人（老樹下）', 38.6, 29.6, 84))
for c0 in (33.0, 37.0): pile('', c0, c0 + 3, 31.4, 32.4, 18, '#8a6a4a'); lean_roof(c0, c0 + 3, 31.0, 32.5, 68, 'red', k=10, ov=0.3); [box(cc, cc + 0.12, rr, rr + 0.12, 0, zz, hx('#6b4a30'), hx('#6b4a30'), hx('#523621'), outline=False) for cc in (c0, c0 + 2.88) for rr, zz in ((31.0, 66), (32.5, 52))]; [pile('', c0 + 0.3 + j * 0.9, c0 + 0.9 + j * 0.9, 31.6, 32.2, 6, k, 18) for j, k in enumerate(('#c9b458', '#7a9a5a', '#b8553a'))]
LABELS += [('攤子', 36.5, 31.9, 62), ('廣場', 33.4, 27.2, 6)]
for cc, rr, p in ((16.8, 27.2, 'green'), (18.0, 36.6, 'willow'), (3.2, 27.5, 'green'), (48.4, 27.0, 'willow'), (25.5, 26.6, 'green'), (1.0, 35.5, 'green'), (41.5, 36.9, 'green')): tree(cc, rr, p)
# ---------- 土牆、出入口 ----------
MW = (hx('#9c917c'), hx('#8a7f6c'), hx('#6f6658'))
for a, b in ((0, 28.4), (31.6, CW)): box(a, b, 37.6, 37.9, 0, 26, *MW)
for a, b in ((TE, 22.3), (25.2, 37.9)): box(CW - 0.3, CW, a, b, 0, 26, *MW)
for cc, rr in ((28.1, 37.5), (31.3, 37.5), (CW - 0.5, 21.9), (CW - 0.5, 25.1)): box(cc, cc + 0.6, rr, rr + 0.6, 0, 58, *MW)
LABELS += [('鎮口', 30.0, 38.4, 70), ('東口', 50.3, 23.7, 70), ('往官道驛站', 1.2, 23.7, 10), ('大街', 16.0, 23.7, 6)]

# ---------- 動線：從西邊官道進來，每個門口、北坡上每一區都要走得到 ----------
T = dict({(k or '側屋') + '門口': v for k, v in DOORS.items()}, 立窯西=(25.5, 15.5), 龍窯火口=(30.0, 16.2), 立窯東=(34.5, 15.5), 井=(34.5, 29.9), 棚戶=(3.5, 10.4), 成品場=(43.0, 12.0), 取土坑邊=(3.0, 6.2), 晾坯棚=(17.5, 12.0), 鎮口=(30.0, 37.2), 東口=(49.5, 23.7), 委託板=(28.9, 35.5), 打鐵爐前=(7.6, 19.6))
walk_check((0.5, 23.7), T, block=[(-4, 10, TE - 0.2, TE + 0.2), (11.6, 37.2, TE - 0.2, TE + 0.2), (38.5, 58, TE - 0.2, TE + 0.2), (0, 6, 1, 5.5)], free=[(10, 11.6, TE - 0.5, TE + 2.4), (37.2, 38.5, TE - 0.5, TE + 2.4)])
WARM = (1.0, 0.8, 0.45); FIRE = (1.0, 0.6, 0.26)
NL = [(7.6, 19.6, 30, FIRE, 7.0, 2.4, 'day'), (25.5, 15.6, 30, FIRE, 6.0, 2.0, 'day'), (30.0, 16.2, 26, FIRE, 6.0, 2.0, 'day'), (34.5, 15.6, 30, FIRE, 6.0, 2.0, 'day')] + [(c, r, 40, WARM, 4.0, 1.2) for c, r in DOORS.values()]
render(NL, roofs=ROOFL, bounds=(-1, CW + 1, -1, RH + 1.5), fire_box=(6.6, 8.6, 17.8, 19.1))

from PIL import Image, ImageDraw, ImageFont      # 名牌：直接寫在算好的圖上（LABEL=0 不寫）
if os.environ.get('LABEL', '1') == '1':
    im = Image.open(OUT).convert('RGB'); d = ImageDraw.Draw(im); F = ImageFont.truetype('/usr/share/fonts/opentype/unifont/unifont.otf', 16)
    for t, c, r, z in LABELS:
        x, y = scr(c, r, z); w = int(d.textlength(t, font=F))
        if -w < x < W + w and 0 < y < H: d.rectangle([x - w // 2 - 3, y - 10, x + w // 2 + 3, y + 9], fill='#1d1a16'); d.text((x - w // 2, y - 8), t, font=F, fill='#ffe14a')
    im.save(OUT)
