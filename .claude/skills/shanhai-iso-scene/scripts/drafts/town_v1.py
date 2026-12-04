"""灰窯鎮白模（草稿第二步）：只有大塊，高度和屋頂形狀是對的。用法：[VIEW=all|kiln|plaza|west|gate] [WALK=1] python3 town.py
跟配置圖 plan.py 同一套格子座標（c 往東、r 往南）。北坡窯場比鎮上高 TZ px。"""
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
VIEWS = {'all': None, 'kiln': (33.5, 17.0), 'plaza': (39.0, 29.0), 'west': (11.0, 24.0), 'gate': (29.0, 34.0)}
V = os.environ.get('VIEW', 'all'); V in VIEWS or sys.exit('VIEW 只能是：' + '、'.join(VIEWS))
if V == 'all': os.environ.setdefault('SIZE', '3100x1790')
os.environ.setdefault('WORLD', '-4,-4,62,48'); OUT = os.environ.setdefault('OUT', 'wb_%s.png' % V)
from iso import *
from kit import *
camera(*((1330, 230) if V == 'all' else (398 - int((VIEWS[V][0] - VIEWS[V][1]) * 32), 280 - int((VIEWS[V][0] + VIEWS[V][1]) * 16))))
TZ = 48; CW, RH = 54, 40; LABELS = []; ROOFL = []; DOORS = {}
WS, WE = '#cfc8b8', '#a39c8c'      # 白模的牆：朝南亮、朝東暗
_box = box
def box(*a, **k):      # 引擎只把腳在 30 px 以下的方塊算成障礙和擋光；北坡上的東西腳在 TZ，這裡補登記
    o = _box(*a, **k); 30 < a[4] <= TZ and BOXES.append((a[0], a[1], a[2], a[3], a[5])); return o

def flat(base, rects):      # 地面：一塊底色＋幾個色塊＋每格一條淡線（看比例用）
    def f(c, r):
        cf = c / 64.0; rf = r / 64.0; rgb = np.zeros(c.shape + (3,), np.float32) + hx(base)
        for c0, c1, r0, r1, k in rects: rgb[(cf >= c0) & (cf < c1) & (rf >= r0) & (rf < r1)] = hx(k)
        rgb[((c % 64) < 2) | ((r % 64) < 2)] *= 0.94; return rgb
    return f
ROAD, PLAZA, LIME, GREEN, WATER = '#b79f72', '#a5a196', '#c4beb0', '#6f7f4a', '#4f7a88'
ground(flat('#7d7361', [(-4, 58, 23, 25.5, ROAD), (32, 34.5, 13, 44, ROAD), (14, 16, 25.5, 39.8, ROAD), (34.5, 58, 37.2, 38.7, ROAD), (13.2, 14.8, 13, 23, ROAD), (27, 41.3, 13, 23, LIME), (32, 34.5, 13, 23, ROAD),
                        (36, 46.5, 26.5, 35, PLAZA), (17, 31, 26.5, 30.3, PLAZA), (1, 5, 30, 38, GREEN), (36, 47, 39.0, 39.6, GREEN)]))
# ---------- 北坡（高一階）：頂面、擋土牆 ----------
tid = newid(False)
top(0, CW, -1, 12.5, TZ, flat('#9c9686', [(0, 6, 0, 5, WATER), (26, 41.5, 0, 12.5, LIME), (50.5, 54, 0, 10, '#b8b2a4')]), tid); south(0, CW, 12.5, 0, TZ, hx('#6f675a'), tid); east(CW, -1, 12.5, 0, TZ, hx('#5a5348'), tid)
def _terrace(hm, C0, R0, HS): gr, gc = np.mgrid[0:hm.shape[0], 0:hm.shape[1]]; cc = (gc + 0.5) / HS + C0; rr = (gr + 0.5) / HS + R0; m = (cc >= 0) & (cc < CW) & (rr >= -1) & (rr < 12.5); hm[m] = np.maximum(hm[m], TZ / 32.0)
HMAPS.append(_terrace)
def steps(c0, c1):      # 從街面上北坡的階梯（四階）
    for i in range(5): box(c0, c1, 12.5 + 0.4 * i, 12.9 + 0.4 * i, 0, 40 - 8 * i, hx('#b8b2a4'), hx('#8f897c'), hx('#7a7468'))
steps(13.2, 14.8); steps(40.3, 41.6)

def bld(name, c0, c1, r0, r1, wh, pal='grey', ns=False, door=None, z0=0, k=16, caps=1, floors=1, roof='gable', sk=None):
    """一棟白模建築：牆＋人字屋頂。door＝('s', c 起, c 迄)｜('e', r 起, r 迄)。"""
    s = img(int((c1 - c0) * 32), wh, WS); e = img(int((r1 - r0) * 32), wh, WE)
    for a in (s, e):
        for f in range(1, floors): rect(a, 0, wh - f * wh // floors - 2, a.shape[1], wh - f * wh // floors, '#6f675a')
    if door:
        side, a, b = door
        if side == 's': x0, x1, f = int((a - c0) * 32), int((b - c0) * 32), s; DOORS[name] = ((a + b) / 2.0, r1 + 0.55)
        else: x0, x1, f = int((r1 - b) * 32), int((r1 - a) * 32), e; DOORS[name] = (c1 + 0.55, (a + b) / 2.0)
        rect(f, x0, wh - 54, x1, wh, '#3a2619'); rect(f, x0, wh - 58, x1, wh - 54, '#ffe14a')
    o = box(c0, c1, r0, r1, z0, z0 + wh, hx('#888276'), s, e)
    if sk: skirt(c0, c1, r0, r1, z0 + wh // floors + 8, sk)      # 腰簷
    if roof != 'gable': RF = hip_roof(c0, c1, r0, r1, z0 + wh, pal, k=k, gable=1.0 if roof == 'hip' else 0.5); ROOFL.append(RF['roofs']); LABELS.append((name, (c0 + c1) / 2.0, (r0 + r1) / 2.0, RF['zr'] + 14)); return RF
    RF = gable_roof(c0, c1, r0, r1, z0 + wh, pal, k=k, ns=ns, caps=caps)
    if ns: south(c0, c1, r1, z0 + wh, int(RF['zr']) + 1, hx(WS), o, clip=lambda c, zz: zz <= RF['z'](c))
    else: east(c1, r0, r1, z0 + wh, int(RF['zr']) + 1, hx(WE), o, clip=lambda r, zz: zz <= RF['z'](r)); ROOFL.append(RF['roofs'])
    LABELS.append((name, (c0 + c1) / 2.0, (r0 + r1) / 2.0, RF['zr'] + 14)); return RF
def shed(name, c0, c1, r0, r1, h, z0=0, colr='#8a7a5c'):      # 四根柱子＋平頂
    for cc, rr in ((c0, r0), (c1 - 0.2, r0), (c0, r1 - 0.2), (c1 - 0.2, r1 - 0.2)): box(cc, cc + 0.2, rr, rr + 0.2, z0, z0 + h, hx('#6a5c40'), hx('#6a5c40'), hx('#4f4430'))
    box(c0 - 0.2, c1 + 0.2, r0 - 0.2, r1 + 0.2, z0 + h, z0 + h + 6, hx(colr), hx('#6a5c40'), hx('#4f4430')); LABELS.append((name, (c0 + c1) / 2.0, (r0 + r1) / 2.0, z0 + h + 18))
def pile(name, c0, c1, r0, r1, h, colr, z0=0): box(c0, c1, r0, r1, z0, z0 + h, hx(colr), hx(colr) * 0.8, hx(colr) * 0.62); name and LABELS.append((name, (c0 + c1) / 2.0, (r0 + r1) / 2.0, z0 + h + 12))
def mouth(w, h, x0, x1, mh):      # 窯口：黑洞裡一塊火色
    a = img(w, h, '#b9a58c'); rect(a, x0, h - mh, x1, h, '#2a1a12'); rect(a, x0 + 6, h - mh + 8, x1 - 6, h, '#d9822b'); rect(a, x0 + 12, h - mh + 16, x1 - 12, h, '#f0b050'); return a

# ---------- 北坡窯場 ----------
for i, (a, b, c, d2) in enumerate(((0.5, 3.0, 7.3, 9.3), (3.8, 6.3, 7.3, 9.3), (6.8, 9.0, 7.6, 9.6), (0.8, 3.3, 10.3, 12.1), (4.2, 6.8, 10.3, 12.1))):      # 窯工棚戶：矮屋＋高煙囪
    bld('', a, b, c, d2, 38, 'thatch', z0=TZ, k=20); box(b - 0.7, b - 0.3, c + 0.2, c + 0.6, TZ, TZ + 104, hx('#6a5c50'), hx('#5c5046'), hx('#463e36'))
LABELS = [l for l in LABELS if l[0]]; LABELS.append(('窯工棚戶', 4.5, 9.8, TZ + 110))
bld('窯神廟', 10.5, 16.5, 5.5, 10.5, 84, 'red', door=('s', 12.6, 14.4), z0=TZ, k=20, roof='xie')
shed('晾坯棚', 20, 25, 3, 8, 54, TZ)
for i in range(4): pile('', 20.6 + i * 1.1, 21.3 + i * 1.1, 4, 7.2, 12, '#a8785a', TZ)      # 棚下一排排的坯
for name, c0 in (('立窯', 27.0), ('立窯', 36.0)):      # 立窯：嵌在擋土牆裡，出灰口朝南，上料口在坡上
    box(c0, c0 + 4, 8.5, 13.2, 0, 112, hx('#b9a58c'), mouth(128, 112, 42, 86, 46), hx('#8f7e68')); box(c0 + 0.8, c0 + 3.2, 9.5, 12.2, 112, 128, hx('#2a1a12'), hx('#8f7e68'), hx('#6f6252')); LABELS.append((name, c0 + 2, 10.8, 144))
box(32.1, 34.9, 12.5, 13.9, 0, 62, hx('#b9a58c'), mouth(89, 62, 24, 65, 40), hx('#8f7e68'))      # 龍窯：火口在街的盡頭，窯身一節一節往北爬高
for i in range(6): r1 = 12.5 - 2 * i; box(32.0, 35.0, max(0.6, r1 - 2), r1, TZ, TZ + 30 + 13 * i, hx('#b9a58c'), hx('#a8947c'), hx('#8f7e68'))
box(33.0, 34.0, 0.0, 0.6, TZ, TZ + 190, hx('#6a5c50'), hx('#5c5046'), hx('#463e36')); LABELS.append(('龍窯', 33.5, 6.0, TZ + 100))
pile('石料堆', 26.5, 30.5, 3.5, 6.5, 18, '#c9c6bc', TZ); pile('煤堆', 36.5, 40.5, 3.5, 6.5, 16, '#34302c', TZ)
for i, k in enumerate(('#a8553a', '#a8553a', '#77736a', '#8a6a4a', '#e0dccf', '#e0dccf')): pile('', 43.2 + (i % 3) * 2.3, 44.9 + (i % 3) * 2.3, 3.4 + (i // 3) * 2.4, 5.0 + (i // 3) * 2.4, 16 + (i % 2) * 6, k, TZ)
LABELS.append(('成品場', 46.5, 5.6, TZ + 34)); pile('廢品坡', 50.8, 53.6, 1, 9.5, 10, '#aaa498', TZ); pile('', 51.2, 53.4, 12.5, 13.6, 12, '#aaa498')
LABELS.append(('取土坑', 3.0, 2.5, TZ + 8))
# ---------- 大街北側 ----------
bld('石記鐵鋪', 1, 13, 13, 22.5, 108, 'grey', door=('s', 6.4, 8.1), sk='thatch'); box(10.6, 11.6, 14.2, 15.2, 108, 236, hx('#6a5c50'), hx('#5c5046'), hx('#463e36'))      # 打鐵爐的大煙囪、門前一圈草披
bld('天星分號', 15, 26, 15.5, 22.5, 176, 'green', door=('s', 19.5, 21.5), floors=2, roof='xie', sk='green')
pile('石灰袋', 28.2, 30.2, 15.5, 17, 14, '#e0dccf'); pile('灰車', 35.6, 36.8, 16.2, 17.0, 14, '#6a5c40'); LABELS.append(('窯前場', 30.5, 19.5, 8))
bld('鎮衙', 45, 52.5, 14, 19.5, 124, 'blue', door=('s', 48.0, 49.5), roof='hip')
e_ = img(192, 62, WE); rect(e_, 61, 8, 93, 62, '#3a2619'); rect(e_, 61, 4, 93, 8, '#ffe14a'); o_ = box(41.8, 45, 16.5, 22.5, 0, 62, hx('#888276'), hx(WS), e_); DOORS['班房、牢'] = (45.55, 20.1)      # 班房：單坡頂，北高南低
L_ = lean_roof(41.8, 45, 16.5, 22.5, 86, 'grey', k=4); east(45, 16.5, 22.5, 62, 90, hx(WE), o_, clip=lambda r, zz: zz <= L_['z'](r)); LABELS.append(('班房、牢', 43.4, 19.5, 100))
for a, b in ((45, 46.5), (48.5, 52.5)): box(a, b, 22.3, 22.5, 0, 50, hx('#cfc8b8'), hx('#cfc8b8'), hx('#a39c8c'))      # 衙門前院的牆
box(52.3, 52.5, 19.5, 22.3, 0, 50, hx('#cfc8b8'), hx('#cfc8b8'), hx('#a39c8c')); box(46.3, 48.7, 22.2, 22.6, 50, 62, hx('#5a6a86'), hx('#8a3f3a'), hx('#6a302c'))
pile('委託板', 45.3, 46.0, 22.8, 23.0, 40, '#8a5e3c')
# ---------- 大街南側：靠街這一帶只放矮的，高的往南退 ----------
bld('回春藥鋪', 6, 13, 29.5, 39.5, 100, 'grey', ns=True, door=('e', 33.5, 35.5))
bld('老窯客棧', 21, 31, 31, 39, 176, 'blue', door=('e', 34.0, 36.0), floors=2, sk='grey')
shed('馬棚', 17.3, 20.3, 32.5, 38, 56)
bld('皮匠鋪', 47.5, 53.5, 31.5, 36.5, 80, 'thatch', door=('s', 49.6, 51.2), k=20, roof='hip')
for i in range(3): pile('', 47.6 + i * 1.9, 49.2 + i * 1.9, 28.8, 29.0, 44, '#a8947c')
LABELS.append(('晾皮架', 50.0, 28.9, 58))
pile('井', 38.0, 39.0, 29.0, 30.0, 14, '#8a8378'); tree(43.6, 29.6); LABELS.append(('說書人（老樹下）', 43.6, 30.4, 84))
for c0 in (37.0, 41.2): pile('', c0, c0 + 3, 33.2, 34.2, 18, '#8a6a4a'); box(c0 - 0.2, c0 + 3.2, 32.9, 34.5, 46, 50, hx('#8f2a20'), hx('#6a1f18'), hx('#521812'))
LABELS.append(('攤子', 40.6, 33.6, 62)); LABELS.append(('廣場', 41.5, 31.6, 6)); LABELS.append(('空地：騾馬樁、露天桌', 24.0, 28.4, 6))
for c0 in (18.5, 22.5, 26.5): pile('', c0, c0 + 1.6, 27.6, 28.5, 14, '#8a6a4a')
# ---------- 土牆、出入口 ----------
MW = (hx('#9c917c'), hx('#8a7f6c'), hx('#6f6658'))
for a, b in ((0, 31.6), (34.9, CW)): box(a, b, 39.8, 40.1, 0, 26, *MW)
for a, b in ((12.5, 22.8), (25.7, 40.1)): box(CW - 0.3, CW, a, b, 0, 26, *MW)
for cc, rr in ((31.3, 39.7), (34.6, 39.7), (CW - 0.5, 22.4), (CW - 0.5, 25.6)): box(cc, cc + 0.6, rr, rr + 0.6, 0, 58, *MW)
LABELS += [('鎮口', 33.2, 40.4, 70), ('東口', 54.2, 24.2, 70), ('往官道驛站', 1.2, 24.2, 10), ('大街', 22.0, 24.2, 6)]

# ---------- 動線：從西邊官道進來，每個門口、北坡上每一區都要走得到 ----------
T = dict({k + '門口': v for k, v in DOORS.items()}, 立窯西=(29.0, 13.9), 龍窯火口=(33.5, 14.6), 立窯東=(38.0, 13.9), 井=(38.5, 30.6), 棚戶=(5.0, 9.8), 成品場=(46.5, 8.6), 取土坑邊=(3.0, 5.6), 晾坯棚=(22.5, 9.0), 鎮口=(33.2, 39.6), 東口=(53.2, 24.2), 委託板=(45.6, 23.5))
walk_check((0.5, 24.2), T, block=[(-4, 13.2, 12.3, 12.7), (14.8, 40.3, 12.3, 12.7), (41.6, 58, 12.3, 12.7), (0, 6, 0, 5)], free=[(13.2, 14.8, 12.0, 14.9), (40.3, 41.6, 12.0, 14.9)])
render([], roofs=ROOFL, bounds=(-1, CW + 1, -1, RH + 1.5))

from PIL import Image, ImageDraw, ImageFont      # 名牌：直接寫在算好的圖上
im = Image.open(OUT).convert('RGB'); d = ImageDraw.Draw(im); F = ImageFont.truetype('/usr/share/fonts/opentype/unifont/unifont.otf', 16)
for t, c, r, z in LABELS:
    x, y = scr(c, r, z); w = int(d.textlength(t, font=F))
    if -w < x < W + w and 0 < y < H: d.rectangle([x - w // 2 - 3, y - 10, x + w // 2 + 3, y + 9], fill='#1d1a16'); d.text((x - w // 2, y - 8), t, font=F, fill='#ffe14a')
im.save(OUT)
