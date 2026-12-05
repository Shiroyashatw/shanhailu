"""概念：一層樓的店也可以不單調。用法：python3 shops.py smithy|apoth [day|dusk|night]"""
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
WHICH = sys.argv.pop(1); os.environ.setdefault('SIZE', '700x560')
from iso import *
from kit import *
camera(290, 190)
PATH = (lambda cf, rf: (cf > 1.6) & (cf < 3.5) & (rf > 5.2) | (rf > 7.6) & (rf < 9.2)) if WHICH == 'smithy' else (lambda cf, rf: (cf > 7.4) & (rf > 2.8) & (rf < 4.5) | (cf > 9.4) & (cf < 11.0))
def ground_tex(c, r):
    cf = c / float(U); rf = r / float(U); k = hsh(c // 16, r // 4) % 31; idx = np.zeros(c.shape, np.int64); idx[k == 0] = 1; idx[k == 1] = 2; rgb = GR[idx]
    gp = vnoise(cf * 1.1, rf * 1.1, 21) + 0.3 * vnoise(cf * 4, rf * 4, 22) > 0.62; rgb = np.where(gp[..., None], rgb * 0.55 + hx('#6f7a48') * 0.45, rgb); rgb = np.where((gp & (hsh(c // 3, r // 5) % 9 == 0))[..., None], hx('#8a9a5c'), rgb)
    if WHICH == 'apoth':      # 屋前的藥圃：一畦一畦
        bed = (cf > 0.2) & (cf < 4.3) & (rf > 6.3) & (rf < 8.4); row = bed & ((r // 14) % 2 == 0); rgb = np.where(bed[..., None], hx('#5c4a36'), rgb); rgb = np.where((row & (hsh(c // 4, r // 14) % 3 > 0))[..., None], np.where((hsh(c // 4, r // 14) % 5 == 0)[..., None], hx('#b0503a'), hx('#6f8f4a')), rgb)
    ri, _, _, _ = slabs(c, r, 96, 64); return np.where(PATH(cf, rf)[..., None], np.array([hx(x) for x in ['#a39b88', '#978f7d', '#8a8378', '#7d776b', '#b0a894']])[ri % 5], rgb)
ground(ground_tex)
POST = ['#6b4a30', '#8a5e3c', '#3a2619']; POSTD = ['#523621', '#6b4a30', '#2c1c14']; SB = ['#6e675d', '#655f55', '#777065', '#6a645a']; WARM = (1.0, 0.8, 0.45); KW = {}
def plinth(c1, r1): box(-0.4, c1, -0.4, r1, 0, 6, hx('#8a8378'), bricks(int((c1 + 0.4) * 32), 6, SB, '#3f3a34', 16, 6, 1), bricks(int((r1 + 0.4) * 32), 6, ['#5e584f', '#565048', '#666056'], '#36322e', 16, 6, 2))
def post(c, r, z1, cs=POST): ps = img(5, z1 - 6, cs[0]); rect(ps, 0, 0, 2, z1 - 6, cs[1]); return box(c, c + 0.16, r, r + 0.16, 6, z1, hx(cs[0]), ps, hx(cs[2]))
if WHICH == 'smithy':
    # 主屋一層，但屋頂陡、屋脊上有氣樓；旁邊是敞開的打鐵棚（單坡頂），磚爐和大煙囪在棚裡
    plinth(8.6, 5.2)
    F = wall_img(160, '#cbbfa5', '#ab9f87', '#dbd0b7', POST, 9, 100); doorway(F, 58, 44, 56); rect(F, 70, 82, 90, 100, '#7a3a1c'); rect(F, 74, 86, 86, 100, '#c2443a'); rect(F, 77, 91, 83, 100, '#f6b03a')
    plaque(F, 43, 33, '石記鐵鋪'); lattice(F, 10, 60, 34, 22); lattice(F, 116, 60, 34, 22)
    E = wall_img(144, '#9f947d', '#877d6a', '#b0a58e', POSTD, 4, 100)
    mo = box(0, 5, 0, 4.5, 6, 106, hx('#3a302a'), F, E); RF = gable_roof(0, 5, 0, 4.5, 106, 'blue', k=22, moss=21)
    ge = img(144, 60, '#9f947d'); rect(ge, 62, 26, 82, 44, '#33211a'); rect(ge, 65, 29, 79, 41, '#17110d'); east(5, 0, 4.5, 106, int(RF['zr']) + 1, ge, mo, clip=lambda r, zz: zz <= RF['z'](r) - 1)
    GZ = int(RF['zr']); gs = img(64, 20, '#3a2619')
    for y in (4, 9, 14): rect(gs, 3, y, 61, y + 2, '#17110d')
    go = box(1.5, 3.5, 1.75, 2.75, GZ - 6, GZ + 14, hx('#3a302a'), gs, hx('#33211a'), outline=False, shadow=False); RG = gable_roof(1.5, 3.5, 1.75, 2.75, GZ + 14, 'blue', k=18); east(3.5, 1.75, 2.75, GZ + 14, int(RG['zr']) + 1, hx('#33211a'), go, clip=lambda r, zz: zz <= RG['z'](r) - 1)
    box(5, 8.2, 0.6, 0.85, 6, 122, hx('#3a2a26'), bricks(102, 116, BR_D, '#2e201a', 14, 6, 2), hx('#3f2c26'))      # 打鐵棚的磚後牆
    fm = bricks(58, 44, BR, '#3a241c', 14, 6, 7); rect(fm, 16, 16, 42, 44, '#1d1210'); rect(fm, 20, 22, 38, 44, '#7a3a1c'); rect(fm, 23, 28, 35, 44, '#c2443a'); rect(fm, 26, 34, 32, 44, '#f6b03a'); rect(fm, 28, 38, 30, 44, '#fff0a0')
    box(5.3, 7.1, 0.85, 2.0, 6, 50, hx('#4f332c'), fm, bricks(37, 44, BR_D, '#2e201a', 14, 6, 3))      # 磚爐：爐口朝南
    box(5.6, 6.6, 0.9, 1.7, 50, 176, hx('#3a2a26'), bricks(32, 126, BR_D, '#2e201a', 14, 6, 4), bricks(26, 126, ['#3f2c26', '#382722'], '#231813', 14, 6, 5), outline=False, shadow=False); smoke(6.1, 1.3, 180)
    LR = lean_roof(5.05, 8.2, 0.85, 2.2, 124, 'grey', k=10, moss=13)      # 爐子上面一片高高的單坡棚：夠高才看得到底下的爐火
    for cc in (7.95, 5.1): post(cc, 2.05, int(LR['z'](2.1)) - 2)
    box(6.35, 6.75, 3.0, 3.3, 6, 14, hx('#8a5e3c'), hx('#7c5335'), hx('#523621')); box(6.2, 6.95, 2.98, 3.32, 14, 21, hx('#5a5a66'), hx('#3e3e48'), hx('#2a2a32'))      # 鐵砧
    box(7.2, 7.9, 3.1, 3.7, 6, 15, hx('#33485c'), planks(22, 9, WOOD, 6, True), hx('#523621')); box(7.3, 7.95, 1.1, 2.2, 6, 18, hx('#2a2622'), hx('#221e1a'), hx('#17110d'), outline=False); box(7.5, 7.95, 1.3, 2.0, 18, 26, hx('#2a2622'), hx('#221e1a'), hx('#17110d'), outline=False)
    for cc in (1.55, 3.4): hang_lantern(cc, 4.6, 30)
    banner(4.1, 4.56, 66, '鐵器'); woodpile(-0.2, 1.2, 4.6, 5.0); cyl(0.5, 5.6, 26, 20, ['#8a5e3c', '#7c5335', '#6b4a30', '#523621', '#3a2619'], ['#33485c', '#4a6a80', '#523621'], hoops=[4, 15])
    tree(-2.2, 2.0); tufts([(-0.9, 5.6), (4.6, 5.7), (8.9, 4.4), (9.3, 2.0), (6.2, 5.6)])
    NL = [(6.2, 2.6, 30, (1.0, 0.6, 0.26), 8.0, 2.4, 'day'), (2.5, 5.0, 48, (1.0, 0.45, 0.25), 4.2, 1.3)]; KW = dict(roofs=[RF['roofs']], fire_box=(5.2, 7.2, 0.8, 2.2))
else:
    # 主屋一層，屋脊南北向、門開在東面；北邊接一間平頂的藥庫，屋頂是曬藥台
    plinth(7.6, 5.6)
    S = wall_img(144, '#d6cab0', '#b5a98f', '#e4dac2', POST, 6, 100); lattice(S, 16, 58, 44, 24); lattice(S, 84, 58, 44, 24)
    E = wall_img(166, '#a79b84', '#8d836f', '#b8ad96', POSTD, 8, 100); doorway(E, 30, 42, 56, GREEN, ('#1c2a22', '#2a3e30', '#40583e')); plaque(E, 14, 33, '回春藥鋪', '#1f2a24')
    mo = box(0, 4.5, 0, 5.2, 6, 106, hx('#3a302a'), S, E); RF = gable_roof(0, 4.5, 0, 5.2, 106, 'grey', k=20, ns=True, moss=11)
    gs = img(144, 50, '#d6cab0'); rect(gs, 64, 20, 80, 36, '#33211a'); rect(gs, 67, 23, 77, 33, '#8fa9b8'); south(0, 4.5, 5.2, 106, int(RF['zr']) + 1, gs, mo, clip=lambda c, zz: zz <= RF['z'](c) - 1)
    WS = wall_img(86, '#cbbfa5', '#ab9f87', '#dbd0b7', POST, 3, 64); lattice(WS, 26, 20, 34, 20); WE = wall_img(83, '#9f947d', '#877d6a', '#b0a58e', POSTD, 4, 64); lattice(WE, 24, 20, 34, 20, '#6f8794', '#9db2bc')
    box(4.5, 7.2, 0, 2.6, 6, 70, plank_top(4.5, 0, True, pw=9), WS, WE)      # 藥庫；頂上是曬台
    rl = img(86, 10, '#523621'); rect(rl, 0, 0, 86, 2, '#8a5e3c'); [rect(rl, x, 2, x + 6, 10, '#2c1c14') for x in range(4, 86, 12)]
    box(4.5, 7.2, 2.52, 2.6, 70, 80, hx('#8a5e3c'), rl, hx('#523621'), shadow=False); box(7.12, 7.2, 0, 2.6, 70, 80, hx('#8a5e3c'), hx('#6b4a30'), rl[:, :83], shadow=False)
    for (cc, rr), (fill, hi) in zip(((5.1, 0.7), (5.9, 0.6), (6.6, 0.9), (5.3, 1.6), (6.2, 1.7)), (('#6f8f4a', '#8aaa5c'), ('#b0503a', '#d0705a'), ('#c8a84a', '#e6c86a'), ('#7a5a3a', '#9a7a52'), ('#6f8f4a', '#8aaa5c'))): tray(cc, rr, 70, fill, hi)
    for i in range(6): sprite(spr(['.g.', 'gGg', 'gGg', '.g.', '.y.'], {'g': ('#566638', '#7a5a3a', '#8f2a20')[i % 3], 'G': ('#8a9a5c', '#9a7a52', '#c2443a')[i % 3], 'y': '#c4b48c'}, True, False), 4.75 + i * 0.4, 2.66, 46, bias=2.0)      # 簷下掛的一束束藥草
    banner(4.52, 4.4, 70, '藥', face='e', bg='#2a4030', hi='#3f6044', sh='#1f2a24')
    for rr in (2.8, 4.5): hang_lantern(4.62, rr, 30)
    box(5.4, 6.0, 4.3, 4.9, 6, 20, hx('#4f332c'), bricks(19, 14, BR, '#3a241c', 10, 5, 2), bricks(19, 14, BR_D, '#2e201a', 10, 5, 3)); cyl(5.7, 4.6, 16, 8, ['#3a3a44', '#33333c', '#2a2a32', '#222228', '#1a1a20'], ['#5a4a3a', '#7a6a52', '#2a2a32'], None, 20, False); steam(5.7, 4.6, 34)      # 熬藥的小爐
    box(0.6, 3.2, 5.9, 6.0, 6, 10, hx('#8a5e3c'), hx('#7c5335'), hx('#523621'), shadow=False)
    tree(-2.2, 2.6, 'willow'); tufts([(-0.9, 5.9), (4.8, 6.2), (7.9, 5.0), (8.2, 1.4), (-0.6, 8.6), (4.6, 8.4)])
    NL = [(5.2, 3.6, 48, (1.0, 0.45, 0.25), 4.4, 1.4), (5.7, 4.6, 26, (1.0, 0.6, 0.26), 3.0, 1.2)]; KW = dict()
render(NL, **KW)
