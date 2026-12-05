"""概念：老窯客棧——照「小佔地、往上疊、每層收一圈簷、屋頂陡、多個量體」的做法蓋一棟。用法：python3 inn.py [day|dusk|night]"""
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
os.environ.setdefault('SIZE', '700x640')
from iso import *
from kit import *
camera(300, 250)
def ground_tex(c, r):
    cf = c / float(U); rf = r / float(U); k = hsh(c // 16, r // 4) % 31; idx = np.zeros(c.shape, np.int64); idx[k == 0] = 1; idx[k == 1] = 2; rgb = GR[idx]
    gp = vnoise(cf * 1.1, rf * 1.1, 21) + 0.3 * vnoise(cf * 4, rf * 4, 22) > 0.62; rgb = np.where(gp[..., None], rgb * 0.55 + hx('#6f7a48') * 0.45, rgb)
    rgb = np.where((gp & (hsh(c // 3, r // 5) % 9 == 0))[..., None], hx('#8a9a5c'), rgb)
    road = (cf > 2.0) & (cf < 4.2) & (rf > 6.0) | (rf > 8.6) & (rf < 10.4); ri, _, _, _ = slabs(c, r, 96, 64); return np.where(road[..., None], np.array([hx(x) for x in ['#a39b88', '#978f7d', '#8a8378', '#7d776b', '#b0a894']])[ri % 5], rgb)
ground(ground_tex)
POST = ['#6b4a30', '#8a5e3c', '#3a2619']; SB = ['#6e675d', '#655f55', '#777065', '#6a645a']
# ---------- 石台基、門階 ----------
box(-0.5, 9.2, -0.5, 6.0, 0, 10, hx('#8a8378'), bricks(310, 10, SB, '#3f3a34', 16, 5, 1), bricks(208, 10, ['#5e584f', '#565048', '#666056'], '#36322e', 16, 5, 2))
box(2.1, 4.1, 6.0, 6.5, 0, 5, hx('#a39b88'), hx('#7d7565'), hx('#5e574a'))
# ---------- 一樓：灰泥牆、木柱、大門 ----------
F1 = wall_img(192, '#d6cab0', '#b5a98f', '#e4dac2', POST, 5, 84); doorway(F1, 78, 38, 30, RED, ('#2a1c12', '#3e2a18', '#5a4022'), True); lattice(F1, 18, 34, 40, 24); lattice(F1, 134, 34, 40, 24)
E1 = wall_img(160, '#a79b84', '#8d836f', '#b8ad96', ['#523621', '#6b4a30', '#2c1c14'], 8, 84)
box(0, 6, 0, 5, 10, 94, hx('#3a302a'), F1, E1)
for cc in (-0.05, 2.15, 3.9, 5.9): ps = img(5, 78, RED[0]); rect(ps, 0, 0, 2, 78, RED[1]); box(cc, cc + 0.16, 5.38, 5.54, 10, 88, hx(RED[0]), ps, hx(RED[2]))      # 簷下的紅柱
skirt(0, 6, 0, 5, 97, 'red', d=0.55, k=14, moss=19)      # 第一圈腰簷
# ---------- 二樓：木板牆、一排格子窗、匾 ----------
F2 = planks(192, 66, WOOD_D, 8, True, None, 3); E2 = planks(160, 66, WOOD_E, 8, True, None, 6)
for a, cs in ((F2, RED), (E2, ('#6a2018', RED[0], '#3e120e'))):
    for x in range(0, a.shape[1], 62): rect(a, x, 0, x + 7, 66, cs[0]); rect(a, x, 0, x + 2, 66, cs[1]); rect(a, x + 5, 0, x + 7, 66, cs[2])
    rect(a, 0, 62, a.shape[1], 66, '#3a2619')
lattice(F2, 15, 26, 36, 24); lattice(F2, 141, 26, 36, 24); plaque(F2, 59, 27, '老窯客棧'); lattice(E2, 16, 26, 36, 24, '#6f8794', '#9db2bc'); lattice(E2, 78, 26, 36, 24, '#6f8794', '#9db2bc')
box(0, 6, 0, 5, 94, 160, hx('#3a302a'), F2, E2)
skirt(0.9, 5.1, 0.7, 4.3, 174, 'red', d=1.25, k=12, moss=19)      # 第二圈：從閣樓的牆腳一路蓋到二樓外面
# ---------- 閣樓：往裡收一圈，上面是陡的歇山頂 ----------
A3 = img(134, 66, '#d6cab0'); AE = img(115, 66, '#a79b84')
for a in (A3, AE):
    for x in (0, a.shape[1] // 2 - 3, a.shape[1] - 7): rect(a, x, 0, x + 7, 66, POST[0]); rect(a, x, 0, x + 2, 66, POST[1])
lattice(A3, 22, 35, 26, 13); lattice(A3, 88, 35, 26, 13); lattice(AE, 20, 35, 24, 13, '#6f8794', '#9db2bc'); lattice(AE, 72, 35, 24, 13, '#6f8794', '#9db2bc')
box(0.9, 5.1, 0.7, 4.3, 160, 226, hx('#3a302a'), A3, AE); RF = hip_roof(0.9, 5.1, 0.7, 4.3, 226, 'red', k=24, gable=0.5, moss=19)
# 老虎窗：從大屋頂的南坡上伸出來的小山牆
rz = lambda r: RF['zr'] - 24 * (r - RF['mid']); DZ = int(rz(3.55)); df = img(51, DZ - 222, '#d6cab0'); lattice(df, 14, 5, 23, 12); rect(df, 0, 0, 4, df.shape[0], POST[0]); rect(df, 47, 0, 51, df.shape[0], POST[0])
do = box(2.2, 3.8, 3.55, 4.5, 222, DZ, hx('#3a302a'), df, hx('#a79b84'), outline=False, shadow=False); RD = gable_roof(2.2, 3.8, 3.75, 4.5, DZ, 'red', k=16, ns=True)
south(2.2, 3.8, 4.5, DZ, int(RD['zr']) + 1, hx('#d6cab0'), do, clip=lambda c, zz: zz <= RD['z'](c) - 1)
# ---------- 東側的廚房：矮一截，屋脊轉向，山牆朝南，磚煙囪 ----------
WS = wall_img(90, '#cbbfa5', '#ab9f87', '#dbd0b7', POST, 3, 60); doorway(WS, 10, 28, 12); lattice(WS, 54, 20, 24, 18)
WE = wall_img(109, '#9f947d', '#877d6a', '#b0a58e', ['#523621', '#6b4a30', '#2c1c14'], 4, 60); lattice(WE, 38, 20, 30, 18, '#6f8794', '#9db2bc')
wo = box(6, 8.8, 1.6, 5, 10, 70, hx('#3a302a'), WS, WE); RW = gable_roof(6, 8.8, 1.6, 5, 70, 'grey', k=22, ns=True, moss=13)
gs = img(90, 40, '#cbbfa5'); rect(gs, 39, 14, 51, 26, '#33211a'); rect(gs, 41, 16, 49, 24, '#17110d'); south(6, 8.8, 5, 70, int(RW['zr']) + 1, gs, wo, clip=lambda c, zz: zz <= RW['z'](c) - 1)
box(7.75, 8.45, 1.9, 2.6, 70, 150, hx('#3a2a26'), bricks(22, 80, BR_D, '#2e201a', 14, 6, 4), bricks(22, 80, ['#3f2c26', '#382722'], '#231813', 14, 6, 5), outline=False, shadow=False); smoke(8.1, 2.25, 154)
# ---------- 門口：燈籠、幌子、酒罈、長凳、旗、樹 ----------
for cc in (2.25, 4.0): hang_lantern(cc, 5.62, 58)
banner(4.9, 5.56, 80, '酒'); flag(-1.3, 6.4, 124)
JAR = (['#7a4a30', '#6a3e28', '#5a3422', '#3e2418', '#2c1a12'], ['#8f2a20', '#c2443a', '#5c1a14'])
for cc, rr, w in ((4.75, 5.75, 18), (5.2, 5.8, 16), (5.0, 5.55, 14), (0.5, 5.7, 18)): cyl(cc, rr, w, w - 5, JAR[0], JAR[1], None, 10, False)
bench(0.9, 1.9, 5.62, 5.86) if False else None
cyl(9.5, 4.2, 26, 20, ['#8a5e3c', '#7c5335', '#6b4a30', '#523621', '#3a2619'], ['#946845', '#8a5e3c', '#523621'], hoops=[4, 15]); woodpile(9.1, 10.3, 2.2, 2.7)
tree(-2.0, 2.4); tree(-2.6, 5.2, 'willow', ph=1.3); tufts([(-0.9, 6.3), (1.2, 6.6), (5.2, 6.5), (9.6, 5.6), (10.2, 3.4), (7.4, 6.4), (-1.8, 7.2)])
WARM = (1.0, 0.8, 0.45)
render([(3.1, 6.1, 54, (1.0, 0.45, 0.25), 4.6, 1.5), (3.0, 5.5, 130, WARM, 3.6, 1.0), (7.4, 5.5, 40, WARM, 3.2, 1.0), (6.4, 2.5, 130, WARM, 3.0, 0.8)], roofs=[RF['roofs']])
