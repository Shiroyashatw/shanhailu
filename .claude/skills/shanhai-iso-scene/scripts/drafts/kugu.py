"""枯骨獸徑（kugu）：走在山脊上的獸徑，整個地點一張大地圖（36×21 格）。山脊東西向（畫面上從左上到右下），兩邊往下掉 WZ px；人只走在脊頂（z=0）。
用法：[VIEW=all|west|shed|camp|pass|east] [WALK=1] python3 kugu.py [day|dusk|night]。VIEW=all 是整張（1920×1120），其餘是遊戲畫面大小（796×520）的鏡頭。
EXPORT=<repo 根目錄>（只能配 VIEW=all）：輸出遊戲用的 img/iso/kugu_<時段>.png；白天那次另外輸出 kugu_depth.png 和 js/iso_kugu.js，格式比照灰窯鎮（SPEC-ART4 第 1 節）。
對得上的資料：js/data.js WILDS.kugu（狼跡×2、豬跡、清心叢、可生火、柴多、high、exposed）、js/craft_data.js 與 craft_cook.js 的條件採集（石菇、麻沸、霧蘭、野菜）、
D.WX.REDMIST.MOSS（血苔）、D.EXPLORE.kugu（鹿徑、翻找）、docs/design/scene-boards-huiyao-v0.1.md 5.1（獵棚、獸潮道口、獸群東逃路、馴獸棚〔隱〕、西邊的紅霧）。
圖裡不放人、不放野獸；條件採集點、馴獸棚只給站位，底圖上不畫（出不出現由遊戲決定）。"""
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
VIEWS = {'all': None, 'west': (6.0, 9.0), 'shed': (14.0, 7.0), 'camp': (17.0, 12.5), 'pass': (28.0, 14.5), 'east': (31.0, 9.5)}
V = os.environ.get('VIEW', 'all'); V in VIEWS or sys.exit('VIEW 只能是：' + '、'.join(VIEWS))
EXP = os.environ.get('EXPORT'); assert not EXP or V == 'all', 'EXPORT 只能配 VIEW=all'
if V == 'all': os.environ.setdefault('SIZE', '1920x1120')
os.environ.setdefault('WORLD', '-5,-5,46,31'); OUT = os.environ.setdefault('OUT', 'kugu_%s.png' % V)
from iso import *
from kit import *
camera(*((720, 120) if V == 'all' else (398 - int((VIEWS[V][0] - VIEWS[V][1]) * 32), 280 - int((VIEWS[V][0] + VIEWS[V][1]) * 16))))
WZ = 64; CW, RH = 36, 21      # WZ＝山脊兩邊往下掉幾 px

# 一個字一格，ROWS[r][c]：# 脊頂（能走）｜. 脊下（走不到）。上面是北，左邊是西
ROWS = ['....................................',      # 0
        '..........#########.................',      #    北邊突出去的一塊：山獵盟獵棚
        '.........###########................',
        '........############................',
        '.......##############...............',      # 4
        '....###################......####...',
        '..########################..#######.',      #    西北角岩後：馴獸棚（隱）
        '####################################',
        '####################################',      # 8
        '####################################',      #    獸徑沿著脊頂走，西口往撿骨師營地、東口往青霧藥林
        '####################################',
        '####################################',
        '.###################################',      # 12
        '...######..#########################',
        '.....##.....########################',      #    南邊突出去的一塊：可以生火露宿的空地
        '.............#######....############',
        '..............#####.......##########',      # 16 東南的支脊：獸潮道口（兩塊爪痕岩夾一條溝），東南口往赤石廢礦
        '...........................########.',
        '............................######..',
        '.............................####...',
        '....................................']      # 20
F = tilemap(ROWS, {'#': 1, '.': -1})
MAIN = [(-3, 10.2), (5, 9.4), (10, 10.3), (15, 9.2), (20, 9.9), (25, 10.6), (30, 9.6), (39, 9.0)]; SE = [(21, 10.0), (24.5, 12.6), (27.5, 15.6), (30.2, 18.4), (32.5, 21.5)]; SIDE = [(13.2, 9.4), (13.5, 6.6)]
def pdist(cf, rf, pts):      # 到折線的距離（格）
    d = np.full(np.shape(cf), 99.0, np.float32)
    for (a0, b0), (a1, b1) in zip(pts, pts[1:]): t = np.clip(((cf - a0) * (a1 - a0) + (rf - b0) * (b1 - b0)) / ((a1 - a0) ** 2 + (b1 - b0) ** 2), 0, 1); d = np.minimum(d, np.hypot(cf - a0 - t * (a1 - a0), rf - b0 - t * (b1 - b0)))
    return d
SOIL = np.array([hx(x) for x in ['#a39074', '#9a886c', '#8c7b62', '#b09c7e']])      # 乾土黃
def ridge_tex(c, r):      # 脊頂：乾土、一塊一塊的枯草、靠邊露出岩盤；獸徑被蹄子踩得發白，蹄印密密麻麻
    cf = c / float(U); rf = r / float(U); v = F(cf, rf); k = hsh(c // 9, r // 5) % 9; rgb = SOIL[np.where(k < 4, 0, np.where(k < 6, 1, np.where(k < 8, 2, 3)))] * (0.94 + 0.12 * vnoise(cf * 0.8, rf * 0.8, 31))[..., None]
    gp = vnoise(cf * 1.2, rf * 1.2, 21) + 0.3 * vnoise(cf * 4, rf * 4, 22) > 0.72; q = hsh(c // 2, r // 5)
    rgb = np.where(gp[..., None], rgb * 0.8 + hx('#8a8a5c') * 0.2, rgb); rgb = np.where((gp & (q % 5 == 0))[..., None], hx('#b0a078'), rgb); rgb = np.where((gp & (q % 7 == 1))[..., None], hx('#74663f'), rgb)
    rk = np.clip((0.95 - v) / 0.4 + 0.8 * (vnoise(cf * 2.1, rf * 2.1, 23) - 0.5), 0, 1) > 0.5; rgb = np.where(rk[..., None], ST[hsh(c // 14, r // 9) % 7] * (0.95 + 0.1 * vnoise(cf * 5, rf * 5, 24))[..., None], rgb)
    dm = np.minimum(pdist(cf, rf, MAIN), pdist(cf, rf, SE)); d = np.minimum(dm, pdist(cf, rf, SIDE) + 0.45) + 0.35 * (vnoise(cf * 1.5, rf * 1.5, 25) - 0.5)
    t = np.clip((0.95 - d) / 0.35, 0, 1)[..., None]; rgb = rgb * (1 - t) + hx('#c4b48c') * (0.93 + 0.1 * vnoise(cf * 3, rf * 3, 26))[..., None] * t
    hp = hsh(c // 7, r // 5); pr = (c % 7 < 3) & (r % 5 < 2) & (hp % np.where(dm < 0.9, 3, np.where(dm < 2.2, 9, 41)) == 0) & ~rk      # 蹄印：路上最密，路邊兩格內零星
    rgb = np.where(pr[..., None], rgb * 0.62, rgb)
    ash = np.hypot((cf - 16.1) / 0.75, (rf - 13.5) / 0.55) + 0.5 * (vnoise(cf * 4, rf * 4, 27) - 0.5)      # 露宿空地：前人生過火留下的一圈灰（不是營火，火由玩家自己生）
    return np.where((ash < 0.5)[..., None], hx('#4a443e'), np.where((ash < 0.95)[..., None], rgb * 0.7 + hx('#6e675d') * 0.3, rgb))
def drop(F, wz):
    """照場 F 把脊頂以外的地方往下挖 wz px：露出朝南、朝東的岩壁，底下是碎石坡。做法同 kit.terrain.marsh（那個是挖水面）。要緊接在 ground() 之後呼叫。"""
    fid = newid(False); wid = newid(False)
    def dn(a, i): b = np.roll(a, i, 0); b[:i] = a[0]; return b
    cg = (XP + 2 * YP) / float(U); rg = (2 * YP - XP) / float(U); land = F(cg, rg) > 0.5; h = np.zeros((H, W), np.int32)
    for i in range(wz, 0, -1): h = np.where(dn(land, i), i, h)
    wall = ~land & (h > 0); flr = ~land & (h == 0); cw = cg - wz / 32.0; rw = rg - wz / 32.0; Fw = F(cw, rw)
    q = hsh(XX // 5, YY // 4); fcol = ST[np.where(q % 9 < 5, 3, np.where(q % 9 < 8, 5, 0))] * (0.8 + 0.25 * vnoise(cw * 0.9, rw * 0.9, 41))[..., None]      # 脊下：暗的碎石坡，離岩壁越遠越沒進霧裡
    fcol = np.where(((vnoise(cw * 1.3, rw * 1.3, 42) > 0.66) & (q % 4 == 0))[..., None], hx('#74663f'), fcol); far = np.clip((-Fw - 0.2) / 1.0 + 0.5 * (vnoise(cw * 0.6, rw * 0.6, 44) - 0.5), 0, 0.8)[..., None]; fcol = fcol * (1 - far) + hx('#9a9285') * far
    col[flr] = fcol[flr]; zb[flr] = (YP - 2 * wz)[flr]; oid[flr] = fid; fk[flr] = 1
    ce = cg - h / 32.0; re = rg - h / 32.0; ef = np.abs(F(ce + 0.25, re) - F(ce - 0.25, re)) > np.abs(F(ce, re + 0.25) - F(ce, re - 0.25))      # 這一段岩壁朝東還是朝南
    lay = (h + (6 * vnoise(XX / 40.0, XX * 0.0, 43)).astype(np.int32)) // 7; wcol = ST[hsh(lay, XX // 23) % 7] * (1.0 - 0.3 * h / float(wz))[..., None]      # 一層一層的岩
    wcol = np.where(((hsh(XX // 2, lay) % 13 == 0) | ((h + XX // 2) % 7 == 0) & (hsh(XX // 9, h // 11) % 3 == 0))[..., None], wcol * 0.7, wcol); wcol = np.where((h <= 2)[..., None], hx('#b09c7e'), wcol); wcol = np.where(ef[..., None], wcol * 0.74, wcol)
    col[wall] = wcol[wall]; zb[wall] = (YP - 2 * h)[wall].astype(np.float32); oid[wall] = wid; fk[wall] = np.where(ef, 3, 2)[wall]
    def hook(hm, C0, R0, HS): gr, gc = np.mgrid[0:hm.shape[0], 0:hm.shape[1]]; hm[(F((gc + 0.5) / HS + C0, (gr + 0.5) / HS + R0) <= 0.5) & (hm <= 0)] = -wz / 32.0
    HMAPS.append(hook)
ground(ridge_tex); drop(F, WZ)

# ---------- 岩、骨、草：這個地點自己的零件 ----------
RKC = [0x2a2622, 0x46423d, 0x625c53, 0x8a8378, 0xa39b88]
def crag(c, r, w, h, seed=0, claw=False, z=0):
    """一塊豎著的大岩：腳在 (c, r)，畫面上寬 w px、高 h px，兩三個尖峰。claw＝岩面上幾道獸爪刮出的深溝。會擋路。"""
    rng = np.random.RandomState(seed * 17 + 3); b = w // 8; Hh = h + 2 * b + 2; yy, xx = np.mgrid[0:Hh, 0:w]; x = (xx - w / 2.0 + 0.5) / (w / 2.0); pr = np.clip(1 - x * x, 0, 1) ** 0.5
    pk_ = np.zeros(xx.shape, np.float32)
    for i in range(3): xk = rng.uniform(-0.5, 0.5); pk_ = np.maximum(pk_, rng.uniform(0.55, 1.0) * (1.0 if i == 0 else 0.8) * np.clip(1 - np.abs(x - xk) / rng.uniform(0.35, 0.7), 0, 1) ** 0.7)
    ty = Hh - b - 1 - h * pk_ * pr ** 0.5 - 3 * (hsh(xx // 4 + seed, xx * 0) % 3); by = Hh - b - 1 + b * pr; m = (yy >= ty) & (yy <= by) & (pr > 0.05)
    L = 0.8 - 0.5 * (yy - ty) / np.maximum(by - ty, 1) - 0.42 * x + 0.5 * (vnoise(xx / 11.0 + seed, yy / 15.0, 71 + seed) - 0.5) + ((hsh((xx + yy // 3) // 7 + seed, yy // 10) % 5) - 2) * 0.05
    a = np.array(RKC, np.int64)[np.clip((L * 5).astype(np.int64), 0, 4)]; a = np.where((hsh(xx // 2 + seed, yy // 6) % 17 == 0) & (L > 0.25), RKC[1], a); a = np.where(m, a, -1)
    if claw:      # 四道平行的斜溝，溝的右緣一線亮
        x0 = int(w * 0.36); y0 = int(Hh - b - h * 0.55)
        for k in range(4):
            for s_ in range(int(h * 0.38)):
                px, py = x0 + k * 6 - s_ // 3, y0 + s_ + (k % 2) * 3
                if 0 <= py < Hh and 1 <= px < w - 2 and a[py, px] >= 0: a[py, px] = a[py, px - 1] = RKC[0]; a[py, px + 1] = RKC[4] if a[py, px + 1] >= 0 else -1
    o = sprite(a, c + b / 32.0, r + b / 32.0, z, outline=True); blob_shadow(c, r, w * 0.36, 6, h); return o
_BL = {0xc4bcaa: 0xf2efe6, 0xa39b88: 0xdcd9cf, 0x7d776b: 0xb9b5aa}      # 曬白的骨：比沼裡泡舊的亮（kit 的 bones 是髒灰白）
def bleach(a): return np.vectorize(lambda v: _BL.get(int(v), int(v)))(a)
WBONE = {k: bleach(v) for k, v in BONES.items()}
DRY = spr(['.l..L.', 'l.lL.l', '.lLl..'], {'l': '#74663f', 'L': '#b0a078'}, True)      # 枯草
PAW = spr(['.k.k.', 'k...k', '.kkk.', '.kkk.'], {'k': '#3a3020'}, True, False); HOOF = spr(['kk.kk', 'kk.kk', 'k...k'], {'k': '#3a3020'}, True, False)
def trail(kind, c, r, dc, dr, n=6):      # 一串腳印（貼在地上）：狼是掌印、豬是分瓣的蹄印，從 (c, r) 往 (dc, dr) 的方向離開獸徑
    for i in range(n): j = (i % 2) * 2 - 1; sprite(kind, c + dc * i * 0.5 + dr * j * 0.13, r + dr * i * 0.5 - dc * j * 0.13, 0, bias=0.05, flip=i % 2 == 1)
def bush(c, r, n=2):      # 清心叢：矮叢上幾片清心葉（遊戲的物品圖示）
    sprite(spr(['..gGg.gG..', '.gGGgGGGg.', 'gGgGGGgGGg', 'gGGgGgGGgd', '.dgGGgGgd.', '..ddtddd..'], {'g': '#3f6044', 'G': '#5a8058', 'd': '#2a4030', 't': '#5c3d28'}, True), c, r, 0)
    for dx, dy in ((-6, -8), (5, -11), (0, -3))[:n]: sprite(icon('leaf_qx'), c, r, 0, dx=dx, dy=dy, bias=3.0)

# ---------- 山獵盟獵棚（北邊突出去的那一塊）：四根柱子撐一片皮頂、北面一道原木牆，三面敞開；棚前一堆火、一排皮架 ----------
HIDE = ['#8a5e3c', '#a67a50', '#7c5335', '#b98a5a']
def hide_top(c, r):      # 一塊一塊縫起來的皮：錯開排、大小不一，縫線是一針一針的淺色
    j = r // 44; cc = c + (hsh(j, j * 0 + 3) % 5) * 17; i = cc // (58 + (j % 3) * 14); rgb = np.array([hx(x) for x in HIDE])[hsh(i, j) % 3] * (0.9 + 0.16 * vnoise(c / 22.0, r / 22.0, 81))[..., None]
    seam = (cc % (58 + (j % 3) * 14) < 2) | (r % 44 < 2); rgb = np.where((hsh(c // 3, r // 2) % 9 == 0)[..., None], rgb * 0.86, rgb); return np.where(seam[..., None], np.where(((c + r) // 4 % 2 == 0)[..., None], hx('#c4b48c'), hx('#523621')), rgb)
SC0, SC1, SR0, SR1 = 11.6, 15.4, 2.6, 4.6
box(SC0, SC1, SR0, SR0 + 0.16, 0, 40, hx('#6b4a30'), planks(int((SC1 - SC0) * 32), 40, WOOD_D, 8, False, None, 5), hx('#3a2619'))
for cc, rr in ((SC0, SR0), (SC1 - 0.16, SR0), (SC0, SR1 - 0.16), (SC1 - 0.16, SR1 - 0.16)): box(cc, cc + 0.16, rr, rr + 0.16, 0, 46, hx('#8a5e3c'), hx('#6b4a30'), hx('#3a2619'))
fr = img(int((SC1 - SC0 + 0.6) * 32), 7, '#7c5335'); rect(fr, 0, 0, fr.shape[1], 1, '#b98a5a')
for x in range(0, fr.shape[1], 5): rect(fr, x, 4 + (x // 5) % 3, x + 2, 7, '#33211a')      # 皮頂邊緣垂下來的毛邊
box(SC0 - 0.3, SC1 + 0.3, SR0 - 0.25, SR1 + 0.3, 46, 53, hide_top, fr, fr[:, :int((SR1 - SR0 + 0.55) * 32)] * 0.72, shadow=False)
for i, k in enumerate(('hide', 'hide_fine', 'sinew', 'w_bow', 'hide')): sprite(sway(icon(k), 0.6, i, 2, True), SC0 + 0.5 + i * 0.7, SR1 + 0.05, 24, dy=4, bias=1.0)      # 棚口橫樑上掛的皮、筋、弓
crate(SC0 + 0.3, SR0 + 0.4, 0.7, 16, 0, 3); crate(SC0 + 1.2, SR0 + 0.35, 0.6, 12, 0, 5); cyl(SC1 - 0.6, SR0 + 0.7, 20, 16, *BARREL, hoops=[4, 12])
PELT = [spr(rows, p, True) for rows, p in ((['.aAAa.', 'aAAAAa', '.AAAA.', '.AaAA.', 'aAAAAa', 'a.aa.a'], {'a': '#6b4a30', 'A': '#b98a5a'}), (['.aAAa.', 'aAAAAa', '.AAaA.', '.AAAA.', 'aAAAAa', 'a.aa.a'], {'a': '#625c53', 'A': '#9a9285'}))]
RC0, RC1, RR = 16.6, 19.2, 5.3      # 皮架：兩根柱子一根橫竿，掛著狼皮和豬皮
for cc in (RC0, RC1): box(cc, cc + 0.1, RR, RR + 0.1, 0, 34, hx('#8a5e3c'), hx('#6b4a30'), hx('#3a2619'))
box(RC0, RC1 + 0.1, RR + 0.02, RR + 0.08, 34, 36, hx('#8a5e3c'), hx('#6b4a30'), hx('#3a2619'), outline=False, shadow=False)
for i in range(5): sprite(sway(PELT[i % 2], 0.7, i * 1.3, 2, True), RC0 + 0.35 + i * 0.5, RR + 0.1, 20, bias=1.0, flip=i % 3 == 0)
FC, FRW = 13.6, 6.0      # 棚前的火（別人的營地，所以畫出來）
for i, (dx, dy) in enumerate(((-0.28, 0.0), (0.28, 0.02), (0.0, -0.2), (0.0, 0.22), (-0.2, -0.15), (0.2, 0.17))): sprite(ROCK[1], FC + dx, FRW + dy, 0, flip=i % 2 == 0)      # 不登記影子：石頭就在火旁邊，會把火光整圈擋掉
EMIS.add(sprite(spr(['..f..', '.fF..', '.oFf.', 'ofFFo', 'oFFfo', '.ooo.'], SW, True), FC, FRW, 3, bias=2.0)); smoke(FC, FRW, 20)

# ---------- 大岩：獸潮道口兩塊爪痕岩夾著東南那條支路；西北角一堆岩擋著後面的馴獸棚（隱）；其餘散在脊邊 ----------
crag(26.2, 16.4, 104, 78, 1, True); crag(29.9, 14.5, 96, 70, 2, True)
crag(6.2, 7.3, 120, 84, 3); crag(4.6, 7.9, 70, 52, 4); crag(7.9, 6.9, 60, 44, 5)
for a in ((10.6, 5.6, 76, 58, 6), (24.8, 6.5, 66, 62, 7, True), (1.3, 7.7, 54, 40, 8), (12.6, 12.7, 58, 36, 9), (34.4, 11.9, 70, 50, 10), (20.4, 14.3, 50, 34, 11), (33.6, 6.3, 60, 46, 12), (1.6, 11.6, 48, 30, 13), (22.6, 5.6, 44, 30, 14)): crag(*a)
for a in ((3.0, 3.0, 90, 60, 21), (24.5, 2.5, 70, 44, 22), (30.0, 3.4, 110, 70, 23), (8.0, 16.5, 100, 66, 24), (22.5, 18.2, 80, 50, 25), (3.0, 15.0, 60, 40, 26), (34.5, 2.0, 60, 40, 27), (19.0, 19.0, 60, 36, 28)): crag(*a, z=-WZ)      # 脊下的亂石
# ---------- 採集點（常駐的四個）：腳印貼在地上；清心叢是矮叢。會閃的星、名牌、剩幾份由遊戲畫 ----------
trail(PAW, 7.0, 11.2, -0.5, 0.85, 5); trail(HOOF, 18.6, 7.4, 0.3, -0.95, 7); trail(PAW, 30.6, 11.4, 0.55, 0.85, 6); bush(22.4, 12.6)
# ---------- 路邊的白骨：沿著獸徑兩邊，被獸群沖歪的一行；幾副大獸的肋架當地標 ----------
_rg = np.random.RandomState(11); KINDS = ('ribs', 'skull', 'long', 'spine', 'long', 'skull')
def along(pts, step):      # 沿折線每隔 step 格取一點，回傳 (c, r, 法線方向)
    out = []
    for (a0, b0), (a1, b1) in zip(pts, pts[1:]):
        L = np.hypot(a1 - a0, b1 - b0)
        for t in np.arange(0, L, step): out.append((a0 + (a1 - a0) * t / L, b0 + (b1 - b0) * t / L, -(b1 - b0) / L, (a1 - a0) / L))
    return out
for i, (cc, rr, nx, ny) in enumerate(along(MAIN, 0.8) + along(SE, 0.9)):
    sd = (i % 2) * 2 - 1; o = 1.25 + 0.5 * _rg.rand(); cc += nx * o * sd + 0.3 * _rg.randn(); rr += ny * o * sd + 0.2 * _rg.randn()
    if F(cc, rr) > 0.8 and _rg.rand() < 0.85: sprite(WBONE[KINDS[i % 6]], cc, rr, 0, flip=_rg.rand() < 0.5)
for cc, rr, fl in ((9.0, 8.6, False), (22.4, 8.3, True), (31.6, 8.0, False), (15.2, 11.2, True), (25.6, 13.6, False)): sprite(WBONE['big'], cc, rr, 0, flip=fl)
for k, cc, rr in (('skull', 25.5, 8.5), ('long', 25.9, 8.3), ('ribs', 3.2, 8.0), ('skull', 28.3, 16.3), ('long', 27.2, 14.6), ('spine', 29.0, 17.2)): sprite(WBONE[k], cc, rr, 0)
rock(25.3, 8.1, 0); rock(25.9, 8.6, 2); rock(25.6, 7.9, 1)      # 翻找處：一小堆疊起來的石頭，壓著骨頭
# ---------- 枯樹、倒木（柴）、枯草 ----------
dead_tree(21.2, 6.2, h=70, moss=0); dead_tree(3.6, 12.2, True, h=60, moss=0); dead_tree(33.2, 12.6, h=56, moss=0); dead_tree(19.2, 13.2, True, h=66, moss=0)
for a in ((26.0, 3.0), (6.0, 17.0, True), (14.0, 18.6), (1.0, 2.6, True), (32.0, 21.4)): dead_tree(*a, z=-WZ, h=60, moss=0)
log(18.4, 14.8); log(19.0, 15.2, 0, True); log(17.9, 15.4)
_rg = np.random.RandomState(5)
for _ in range(90):
    cc, rr = _rg.uniform(0, CW), _rg.uniform(1, RH - 1)
    if F(cc, rr) > 0.75 and pdist(cc, rr, MAIN) > 1.0 and pdist(cc, rr, SE) > 1.0: sprite(DRY, cc, rr, 0)

# ---------- 動線：從東口（青霧藥林那邊）進來，每個站位都要走得到；脊下走不到 ----------
T = {'東口': (35.0, 9.2), '西口': (0.8, 9.9), '東南口': (30.9, 18.8), '露宿空地': (16.1, 14.2), '狼跡（西）': (7.4, 10.6), '豬跡': (18.2, 8.1), '狼跡（東）': (30.2, 10.8), '清心叢': (22.4, 13.4),
     '撿柴處': (18.3, 14.1), '翻找處': (25.7, 9.2), '鹿徑': (23.4, 7.6), '石菇處': (11.2, 6.8), '麻沸處': (14.6, 15.0), '霧蘭處': (2.8, 10.9), '野菜處': (33.0, 7.3), '血苔處': (3.4, 9.0),
     '獵棚前': (13.6, 7.0), '皮架前': (17.9, 6.2), '獸潮道口': (28.0, 15.9), '獸群東逃路': (31.5, 9.5), '馴獸棚（隱）': (4.8, 6.2)}
walk_check(T['東口'], T, blockf=lambda c, r: (F(c, r) <= 0.62) | (c < -0.5) | (c > CW + 0.5))
assert not WALK[0][int((17.5 + 5) * 8), int((8.0 + 5) * 8)], '脊下不該走得到'
VIS = {}
for k, (c, r) in T.items():      # 每個站位：站一個人（寬 16、高 44 px）在那裡，至少看得到六成，不能被岩、樹、棚整個擋住
    x, y = scr(c, r)
    if 8 <= x < W - 8 and 44 <= y < H: VIS[k] = np.mean([zb[y - j, x + i] <= (c + r) * 16 + j + 1.5 for j in range(44) for i in range(-8, 8)]); assert VIS[k] >= 0.6, '%s 被擋住（只看得到 %d%%）' % (k, VIS[k] * 100)
print('站位 %d 個都走得到；畫面內 %d 個，最少看得到 %d%%' % (len(T), len(VIS), min(VIS.values()) * 100))

FIRE = (1.0, 0.6, 0.26)
render([(FC, FRW + 0.3, 22, FIRE, 8.0, 2.4), (-3.0, 9.5, 40, (1.0, 0.22, 0.16), 9.0, 1.2)], bounds=(-1, CW + 1, -1, RH + 1))      # 夜裡：獵棚一堆火；西邊紅霧一點暗光

from PIL import Image
# 西邊（往酉神裂口的方向）的遠景是紅霧：把地圖西緣外的霧牆染成暗紅；黃昏最重
_cw = (XP + 2 * YP) / float(U); _rw = (2 * YP - XP) / float(U); _a = np.clip((0.5 - _cw) / 4.0 + 0.7 * (vnoise(_cw * 0.5, _rw * 0.5, 7) - 0.5), 0, 1) * {'day': 0.45, 'dusk': 0.7, 'night': 0.5}[TIME]
_bay = np.array([[0, 2], [3, 1]], np.float32)[YY % 2, XX % 2] / 4.0; _a = (np.floor(_a * 6 + _bay * 0.999) / 6.0)[..., None]
_im = np.asarray(Image.open(OUT).convert('RGB')).astype(np.float32); Image.fromarray((_im * (1 - _a) + np.array({'day': (150, 70, 62), 'dusk': (170, 52, 40), 'night': (70, 22, 26)}[TIME], np.float32) * _a).astype(np.uint8)).save(OUT)

if EXP:      # 輸出遊戲用的圖與資料，格式同 town.py（SPEC-ART4 第 1 節）；沒有北坡、石階、門口、室內，所以 tz=0、te 設在地圖外、其餘留空
    import base64, json
    os.makedirs(EXP + '/img/iso', exist_ok=True); Image.open(OUT).convert('RGB').save('%s/img/iso/kugu_%s.png' % (EXP, TIME), optimize=True)
    if TIME == 'day':
        d = np.where(zb < -1e8, 0, np.clip((zb + 512) * 16, 1, 65535)).astype(np.uint16); Image.fromarray(np.dstack([d >> 8, d & 255, np.zeros_like(d)]).astype(np.uint8)).save(EXP + '/img/iso/kugu_depth.png', optimize=True)
        g = WALK[0]; J = dict(w=W, h=H, ox=scr(0, 0)[0], oy=scr(0, 0)[1], tz=0, te=-99, steps=[], doors={}, pts=T, lamps=[], inside={},
                              walk=dict(c0=WORLD[0], r0=WORLD[1], hs=WALK[1], w=g.shape[1], h=g.shape[0], bits=base64.b64encode(np.packbits(g).tobytes()).decode()))
        open(EXP + '/js/iso_kugu.js', 'w').write("/* 產生檔，不要手改：EXPORT=<repo 根目錄> VIEW=all python3 .claude/skills/shanhai-iso-scene/scripts/drafts/kugu.py day（格式同 js/iso_huiyao.js，SPEC-ART4 第 1 節）。\n * 枯骨獸徑斜視角場景的原點、可走格（每格 1/%d 格，bits 是逐列打包的位元）、站位（pts，格座標 [c, r]）。整張都在同一個高度（tz=0），沒有門口與室內。 */\n'use strict';\n(window.SHL_ISO_DATA = window.SHL_ISO_DATA || {}).kugu = %s;\n" % (WALK[1], json.dumps(J, ensure_ascii=False)))
    print('exported', TIME)
