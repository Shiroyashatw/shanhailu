"""範例場景三：回春藥鋪（單層）。用法：python3 apoth.py in|out [day|dusk|night]；DRAFT=1 只擺大塊，拿來先確認構圖。
和另外兩個範例不同的地方：建築轉了九十度——屋脊南北向、大門開在東牆、街道在東側、朝南的是山牆；屋後有一小塊藥圃。"""
import sys
sys.dont_write_bytecode = True      # 不要在 repo 裡留下 __pycache__
from iso import *

SCENE = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] in ('in', 'out') else sys.exit('用法：python3 apoth.py in|out [day|dusk|night]')
DRAFT = os.environ.get('DRAFT') == '1'
camera(*((438, 150) if SCENE == 'in' else (374, 165)))
WH, K, CM = 108, 16, 3.5; ZR = WH + 4 * K; EAVE = 7.95      # 外牆高、屋頂每格降幾 px、屋脊的 c、屋脊高、東簷口的 c
D0, D1 = 4.2, 6.0                                             # 大門在東牆上的 r 範圍
GREEN = ('#3f6044', '#5a8058', '#2a4030'); GOLD = ('#b8892e', '#e6c15a', '#7a5a1e')
BRZ = ['#8cc4a2', '#5a9a7c', '#36705c', '#1f4a3e', '#0e1e1a']      # 青綠藥爐

def floor_tex(c, r):      # 深色木地板（木板沿 r 方向），診間鋪一張草蓆，門內一塊踏墊
    t = c - R(0); k = (t // 16) % 3; rgb = np.array([hx(x) for x in ('#553823', '#5e3f28', '#4b311f')])[k]
    rgb = np.where(((t % 16 == 0) | ((r + (t // 16) * 37) % 90 == 0))[..., None], hx('#2c1c14'), rgb); rgb = np.where((t % 16 == 2)[..., None], np.minimum(255, rgb * 1.12), rgb)
    mc, mr = c - R(2.3), r - R(7.4); mw, mh = R(3.3), R(2.3); mat = (mc >= 0) & (mc < mw) & (mr >= 0) & (mr < mh); edge = mat & ((mc < 5) | (mc >= mw - 5) | (mr < 5) | (mr >= mh - 5))
    rgb = np.where(mat[..., None], np.where((((mc // 6) + (mr // 6)) % 2 == 0)[..., None], hx('#c4b48c'), hx('#b0a078')), rgb); rgb = np.where(edge[..., None], hx('#6a5c40'), rgb)
    dc, dr = c - R(6.1), r - R(4.5); dm = (dc >= 0) & (dc < R(0.8)) & (dr >= 0) & (dr < R(1.2)); rgb = np.where(dm[..., None], np.where(((dr // 5) % 2 == 0)[..., None], hx(GREEN[0]), hx(GREEN[2])), rgb)
    sun = (r >= R(D0 + 0.1)) & (r < R(D1 - 0.1)) & (c >= R(5.0) + (r - R(D0)) // 3)
    return np.where(sun[..., None], np.minimum(255, rgb * 1.14 + 6), rgb)
def ground_tex(c, r):
    k = hsh(c // 16, r // 4) % 31; idx = np.zeros((H, W), np.int64); idx[k == 0] = 1; idx[k == 1] = 2; idx[(hsh(c // 5, r // 3) % 211 == 0)] = 4
    rgb = GR[idx]; cf = c / float(U); rf = r / float(U)
    road = (c >= R(8.45)) & (c < R(12.3) + ((hsh(r // 64, r * 0) % 3) - 1) * 6)      # 街道在東側，南北走向
    ri, _, _, _ = slabs(r, c, 96, 64); rgb = np.where(road[..., None], RD[ri], rgb)
    apron = (c >= R(7.5)) & (c < R(8.45)) & (r >= R(-0.6)) & (r < R(10.6))
    ap = ST[hsh(c // 30, r // 40) % 3]; ap = np.where(((c % 30 < 2) | (r % 40 < 2))[..., None], ST[3], ap); rgb = np.where(apron[..., None], ap, rgb)
    soil = (SCENE == 'out') & (c >= R(1.9)) & (c < R(6.5)) & (r >= R(11.85)) & (r < R(13.45))                # 屋後的藥圃
    so = np.where(((r // 13) % 2 == 0)[..., None], hx('#553823'), hx('#4b311f')); so = np.where((hsh(c // 3, r // 3) % 9 == 0)[..., None], hx('#6b4a30'), so); rgb = np.where(soil[..., None], so, rgb)
    gp = ~road & ~apron & ~soil & (vnoise(cf * 1.1, rf * 1.1, 21) + 0.3 * vnoise(cf * 4, rf * 4, 22) > 0.72)
    rgb = np.where(gp[..., None], rgb * 0.60 + hx('#6f7a48') * 0.40, rgb); rgb = np.where((gp & (hsh(c // 3, r // 5) % 9 == 0))[..., None], hx('#8a9a5c'), rgb)
    rut = road & ((np.abs(cf - 10.0 - 0.05 * np.sin(rf * 1.1)) < 0.032) | (np.abs(cf - 10.75 - 0.05 * np.sin(rf * 1.1 + 1)) < 0.032)); rgb = np.where(rut[..., None], rgb * 0.80, rgb)
    wear = (road | apron) & (np.sqrt(((cf - 8.3) * 1.4) ** 2 + (rf - 5.1) ** 2) < 1.5) & (hsh(c // 2, r // 2) % 3 != 0); rgb = np.where(wear[..., None], rgb * 0.93, rgb)
    return rgb
def shelf_img(w, h, items):
    a = img(w, h, '#2a1f18'); rect(a, 0, 0, w, 3, '#b98a5a'); rect(a, 0, 3, w, 4, '#6b4a30'); rect(a, 0, 0, 3, h, '#946845'); rect(a, 2, 0, 3, h, '#6b4a30'); rect(a, w - 3, 0, w, h, '#523621')
    n = 0
    for l in range((h - 4) // 21):
        y = h - 1 - l * 21; rect(a, 3, y - 2, w - 3, y + 1, '#8a5e3c'); rect(a, 3, y - 3, w - 3, y - 2, '#d2a878'); x = 5
        if l: rect(a, 3, y + 1, w - 3, y + 3, '#17110d')
        while x + 16 <= w - 4 and n < len(items): stamp(a, x, y - 3 - 16, icon(items[n])); x += 17; n += 1
    return a
def cut_top(c, r): return np.where((((c + r) // 6) % 3 == 0)[..., None], hx('#4a3f37'), hx('#3a302a'))
def stool(c, r): box(c, c + 0.3, r, r + 0.3, 0, 9, hx('#a67a50'), hx('#7c5335'), hx('#523621'))
CANDLE = spr(['.o.', 'oFo', '.f.', 'gGg', 'ggg'], SW, True, False)
LAMP_ = spr(['.gGg.', 'gFFFg', 'gFFFg', 'gFFFg', '.gGg.'] + ['..k..'] * 12 + ['.kkk.'], SW, True)
HERB = [spr(['.L%sL.' % f, 'LlLlL', '.lLl.', '..l..'], {'l': '#5a8058', 'L': '#a0ba74', 'r': '#c2443a', 'y': '#e6c15a'}, True, False) for f in 'rLyL']
GOURD = spr(['..k..', '.gGg.', '.gGg.', '..g..', '.gGg.', 'gGGGg', 'gGGGg', '.ggg.', '..r..', '..r..'], dict(SW, r='#c2443a'), True)
def tray(c, r, z, fill, hi): cyl(c, r, 22, 2, ['#c4b48c', '#b0a078', '#9a8a66', '#6a5c40', '#6a5c40'], [fill, hi, '#9a8a66'], None, z, False)      # 曬藥的竹匾
def steam(c, r, z):      # 藥爐上的熱氣（動圖時會往上飄）
    for i in range(3):
        tt = ((FR / float(NF)) * 2 + i / 3.0) % 1.0; rows = (['.aAa.', 'aAAAa', 'aAAad', '.add.'] if tt < 0.4 else (['.aAAa.', 'aA.AAd', '.aAad.'] if tt < 0.7 else ['.a.A.', 'a.A.a', '.a.d.']))
        sprite(spr(rows, {'a': '#dcd8cc', 'A': '#f4f0e6', 'd': '#bdb8aa'}, True, False), c, r, z, dx=int(round(3 * np.sin(tt * 5 + i * 2))), dy=-int(tt * 26), bias=2.0)

ground(ground_tex)

if SCENE == 'in':
    # --- 牆：北牆、西牆完整，南牆和東牆（有門）切開 ---
    wN = wall_img(256, '#cfc3a8', '#b0a48a', '#dfd4bb', ['#6b4a30', '#8a5e3c', '#3a2619'], 3)
    for i, x in enumerate(range(116, 226, 12)):      # 樑上掛著晾的藥草
        rect(wN, x + 2, 12, x + 3, 15, '#6a5c40'); rect(wN, x, 15, x + 5, 23, ('#5a8058', '#8a9a5c', '#b07030')[i % 3]); rect(wN, x + 1, 16, x + 3, 22, ('#7ea070', '#a8a050', '#c8a040')[i % 3])
    SCONCE = spr(['.o.', 'ofo', 'fFf', '.f.', 'kkk', '.k.', '.k.'], SW, True, False); stamp(wN, 100, 30, SCONCE)
    wW = wall_img(336, '#a79b84', '#8d836f', '#b8ad96', ['#523621', '#6b4a30', '#2c1c14'], 7)
    paper(wW, 24, 22, '濟世'); rect(wW, 58, 20, 92, 70, '#6a5c40'); rect(wW, 60, 22, 90, 68, '#e8dcc0'); rect(wW, 58, 20, 92, 22, '#8a5e3c'); rect(wW, 58, 68, 92, 70, '#8a5e3c')      # 經絡圖
    for x0, y0, x1, y1 in ((73, 26, 77, 31), (71, 31, 79, 46), (67, 33, 71, 44), (79, 33, 83, 44), (71, 46, 74, 62), (76, 46, 79, 62)): rect(wW, x0, y0, x1, y1, '#b8ae98')
    for x, y in ((75, 28), (72, 35), (78, 39), (68, 40), (81, 37), (72, 52), (77, 57), (75, 43)): rect(wW, x, y, x + 1, y + 1, '#c2443a')
    lattice(wW, 296, 26, 30, 28, *{'day': ('#8fa9b8', '#c5d6dc'), 'dusk': ('#b07030', '#c8a040'), 'night': ('#1f2a35', '#33485c')}[TIME])
    box(-0.5, 7.5, -0.5, 0, 0, 92, cut_top, wN, bricks(16, 92, ['#6e675d', '#655f55'], '#3f3a34', 16, 6, 2), outline=False, shadow=False)
    box(-0.5, 0, 0, 10.5, 0, 92, cut_top, bricks(16, 92, ['#8a8378', '#7d776b'], '#4c4740', 16, 6, 1), wW, outline=False, shadow=False)
    stub = bricks(440, 12, ['#8a8378', '#7d776b', '#948c80'], '#4c4740', 16, 6, 5); stubE = bricks(360, 12, ['#6e675d', '#655f55'], '#3f3a34', 16, 6, 6)
    box(0, 7.5, 10, 10.5, 0, 12, cut_top, stub, stubE, outline=False, shadow=False); box(7, 7.5, 0, D0, 0, 12, cut_top, stub, stubE, outline=False, shadow=False); box(7, 7.5, D1, 10, 0, 12, cut_top, stub, stubE, outline=False, shadow=False)
    for r0 in (D0 - 0.25, D1): box(6.95, 7.55, r0, r0 + 0.25, 0, 32, hx('#8a5e3c'), planks(19, 32, WOOD, 6), planks(8, 32, WOOD_E, 4), shadow=False)
    top(7, 7.5, D0, D1, 2, hx('#9a9285'), fid); top(0, 7, 0, 10, 0, floor_tex, fid, 0.25)
    # --- 藥櫃（靠西牆的一整面小抽屜）、櫃檯 ---
    dr = img(166, 76, '#523621'); rect(dr, 0, 0, 166, 3, '#b98a5a'); rect(dr, 0, 3, 166, 4, '#33211a')
    for y in range(6, 70, 12):
        for x in range(3, 154, 13):
            rect(dr, x, y, x + 12, y + 11, '#33211a'); rect(dr, x + 1, y + 1, x + 11, y + 10, '#8a5e3c'); rect(dr, x + 1, y + 1, x + 11, y + 2, '#a67a50'); rect(dr, x + 3, y + 3, x + 9, y + 6, '#d8c8a0'); rect(dr, x + 5, y + 7, x + 7, y + 9, GOLD[1])
    box(0.05, 0.65, 1.6, 6.8, 0, 76, plank_top(0.05, 1.6, False, pw=10), planks(19, 76, WOOD, 7, True, '#b98a5a'), dr)
    cS = planks(128, 26, WOOD_E, 14, True, '#6b4a30'); rect(cS, 0, 0, 128, 3, '#8a5e3c'); rect(cS, 0, 3, 128, 5, '#2c1c14')
    for x in range(6, 116, 25): rect(cS, x, 8, x + 19, 23, '#3a2619'); rect(cS, x + 1, 9, x + 18, 22, '#6b4a30'); rect(cS, x + 1, 9, x + 18, 10, '#8a5e3c'); rect(cS, x + 8, 14, x + 11, 17, GOLD[1])
    box(1.9, 2.6, 2.6, 6.6, 0, 26, plank_top(1.9, 2.6, False, pw=14), planks(22, 26, WOOD, 8, True, '#b98a5a'), cS)
    # --- 藥爐：磚灶＋青綠藥鍋＋煙道 ---
    fS = bricks(67, 24, BR, '#3e2a22', 14, 6, 1)
    stamp(fS, 28, 5, spr(['..kkkkkkkkk..', '.kkoofffookk.', 'kkofFFFFFfokk', 'kkoofFFFfookk', 'kkkooofoookkk', 'kkkkkkkkkkkkk'], {'k': '#241a16', 'o': '#c2443a', 'f': '#f6b03a', 'F': '#fff0a0'}, True, False))
    def stove_top(c, r):
        a = c - R(0.3); b = r - R(0.1); rim = (a < 5) | (b < 5) | (a >= R(2.1) - 5) | (b >= R(1.2) - 5); rgb = np.zeros((H, W, 3), np.float32); rgb[:] = hx('#5b5650'); rgb[rim] = hx('#8a8378'); rgb[rim & ((a < 2) | (b < 2))] = hx('#a59a84'); return rgb
    box(0.3, 2.4, 0.1, 1.3, 0, 24, stove_top, fS, bricks(38, 24, BR_D, '#2e201a', 14, 6, 2))
    box(0.35, 0.95, 0.1, 0.9, 24, 104, hx('#6e4a3e'), bricks(19, 80, BR_D, '#2e201a', 14, 6, 4), bricks(26, 80, ['#3f2c26', '#382722'], '#231813', 14, 6, 5), shadow=False)
    cyl(1.65, 0.72, 28, 14, BRZ, ['#2a4030', '#5a8058', '#8cc4a2'], None, 24, False)
    # --- 成藥架（北牆）、診榻、診桌、候診長凳 ---
    POT = ['pot_hp', 'antidote', 'pot_zx', 'pot_ft', 'pot_walk', 'poison_oil', 'yao_wan', 'yao_san', 'yao_tang', 'yao_you', 'yao_jiu', 'dan_hc', 'herb_zx', 'mint', 'ginger', 'red_zhi', 'huangzhi', 'snow_herb']
    box(3.0, 6.6, 0.08, 0.7, 0, 68, plank_top(3.0, 0.08, True, pw=10), shelf_img(115, 68, POT), planks(20, 68, WOOD_E, 7, True, '#6b4a30'))
    def bed_top(c, r):
        a = c - R(0.15); b = r - R(7.3); rgb = np.where((((a // 6) + (b // 6)) % 2 == 0)[..., None], hx('#c4b48c'), hx('#b0a078')); rgb = np.where((b >= R(1.3))[..., None], np.where(((b // 8) % 2 == 0)[..., None], hx('#5a7a9c'), hx('#3a5270')), rgb)
        return np.where(((a < 3) | (b < 3))[..., None], hx('#b98a5a'), rgb)
    box(0.15, 1.2, 7.3, 9.7, 0, 14, bed_top, planks(34, 14, WOOD, 9, True, '#b98a5a'), planks(77, 14, WOOD_E, 10, True, '#6b4a30'))
    box(3.2, 4.6, 8.0, 8.8, 0, 16, plank_top(3.2, 8.0, True, pw=9), planks(45, 16, WOOD, 9, True, '#b98a5a'), planks(26, 16, WOOD_E, 8, True, '#6b4a30'))
    box(6.3, 6.8, 1.5, 3.6, 8, 12, plank_top(6.3, 1.5, False, pw=8), hx('#7c5335'), hx('#523621'))
    for r0 in (1.55, 3.4): box(6.35, 6.75, r0, r0 + 0.15, 0, 8, hx('#7c5335'), hx('#6b4a30'), hx('#3a2619'))
    if not DRAFT:
        for i, n in enumerate(('honey', 'wine', 'zhusha', 'yao_jiu', 'salt', 'veg_oil')): sprite(icon(n), 0.35, 2.1 + i * 0.85, 76, dy=5)
        steam(1.65, 0.72, 44)
        wp = img(16, 12, '#3a2619')
        for y in (0, 6):
            for x in range(0 if y else 3, 16, 7): rect(wp, x, y, x + 6, y + 5, '#8a5e3c'); rect(wp, x + 1, y + 1, x + 5, y + 4, '#d2a878')
        box(2.45, 2.95, 0.1, 0.9, 0, 12, plank_top(2.45, 0.1, True, pw=7), wp, hx('#523621'))
        # 櫃檯上：藥臼、戥子、包好的藥、算盤、燭台
        sprite(spr(['..w....', '..W....', '.sSSSs.', 'sSSSSSs', 'smSSSms', '.smmms.', '..sss..'], {'s': '#625c53', 'S': '#9a9285', 'm': '#7d776b', 'w': '#7c5335', 'W': '#a67a50'}, True), 2.25, 3.05, 26, dy=3)
        sprite(spr(['....g....', '.ggggggg.', '.g..g..g.', 'gGg.k.gGg', 'ggg.k.ggg', '....k....', '..kkkkk..'], SW, True), 2.25, 3.7, 26, dy=3)
        PK = spr(['.cCCc.', 'cCrCCc', 'cCCCCc', '.cccc.'], {'c': '#b8ae98', 'C': '#e8dcc0', 'r': '#c2443a'}, True)
        sprite(PK, 2.2, 4.3, 26, dy=3); sprite(PK, 2.35, 4.55, 26, dy=3); sprite(icon('herb_zx'), 2.25, 5.1, 26, dy=5)
        sprite(spr(['wWWWWWWWWw', 'w.o.o.o.ow', 'wWWWWWWWWw', 'wo.o.o.o.w', 'wWWWWWWWWw'], {'w': '#523621', 'W': '#8a5e3c', 'o': '#e6c15a'}, True, False), 2.25, 5.7, 26, dy=3); sprite(CANDLE, 2.25, 6.3, 26, dy=2)
        # 診間：脈枕、筆硯、凳子、落地燈、藥碾、麻袋、大甕
        sprite(spr(['.rRRr.', 'rRRRRr', '.rrrr.'], SW, True), 4.2, 8.45, 16, dy=3); sprite(icon('scroll'), 3.6, 8.4, 16, dy=5); sprite(CANDLE, 3.35, 8.15, 16, dy=2)
        stool(2.6, 8.25); stool(4.9, 8.25)
        sprite(spr(['wWWWWWw', 'WWWWWWW', '.wwwww.'], {'w': '#b8ae98', 'W': '#e8e0cc'}, True), 0.65, 7.75, 14, dy=3)      # 枕頭
        EMIS.add(sprite(LAMP_, 5.6, 9.35, 0, outline=True)); blob_shadow(5.6, 9.35, 6, 3, 30)
        sprite(spr(['.....ww.....', '....wWWw....', 'k..kWmmWk..k', 'kssssmmssssk', 'kSSSSSSSSSSk', '.kssssssssk.', '..kk....kk..'], {'s': '#625c53', 'S': '#9a9285', 'm': '#4c4740', 'k': '#36322e', 'w': '#7c5335', 'W': '#a67a50'}, True), 6.2, 7.2, 0, outline=True); blob_shadow(6.2, 7.2, 12, 4)
        cyl(6.4, 9.3, 26, 20, ['#878073', '#7d776b', '#625c53', '#4c4740', '#36322e'], ['#2a2622', '#4c4740', '#7d776b'], None, 0, False)
        for cc, rr in ((6.45, 8.3), (5.95, 8.55)): sprite(SACK, cc, rr, 0, outline=True); blob_shadow(cc, rr, 12, 4)
        sprite(icon('basket'), 1.8, 9.55, 0, dy=2); sprite(icon('basket'), 2.3, 9.65, 0, dy=2)
        sprite(icon('tea'), 6.55, 2.0, 12, dy=5)
        # 門外：門階、燈籠、曬藥的竹匾
        box(7.5, 8.0, D0 - 0.2, D1 + 0.2, 0, 3, hx('#a39b88'), hx('#7d7565'), hx('#5e574a'), shadow=False)
        box(7.8, 8.35, 0.7, 3.3, 10, 13, plank_top(7.8, 0.7, False, pw=8), hx('#7c5335'), hx('#523621'))
        for r0 in (0.75, 3.15): box(7.85, 8.3, r0, r0 + 0.1, 0, 10, hx('#7c5335'), hx('#6b4a30'), hx('#3a2619'))
        tray(8.08, 1.15, 13, '#5a8058', '#7ea070'); tray(8.08, 2.0, 13, '#a8382c', '#c2443a'); tray(8.08, 2.85, 13, '#c8a040', '#e6c15a')
    walk_check((8.6, 5.1), {'櫃檯前': (3.1, 4.6), '櫃檯後面': (1.25, 4.6), '藥爐': (1.6, 1.95), '成藥架': (4.8, 1.2), '候診長凳': (5.8, 2.6), '診桌': (3.9, 9.3), '診榻': (1.7, 8.5)})
    NL = [(1.65, 1.7, 30, (1.0, 0.6, 0.26), 7.0, 2.2, 'day'), (2.95, 6.3, 40, (1.0, 0.8, 0.45), 5.0, 1.6), (5.2, 9.0, 46, (1.0, 0.75, 0.4), 5.0, 1.6), (2.6, 0.5, 62, (1.0, 0.75, 0.4), 4.2, 0.8), (3.35, 8.6, 28, (1.0, 0.8, 0.45), 3.4, 1.1)]
    KW = dict(inside=(0, 7, 0, 10), blockers=[(0, 7.5, 10, 10.5, 92), (7, 7.5, 0, D0, 92), (7, 7.5, D1, 10.5, 92)], fire_box=(0.2, 2.5, 0, 1.5))
# =====================================================================
else:
    def roofz(c): return ZR - K * np.abs(c - CM)
    # --- 正面（東牆）：x＝0 在南端；門、匾、對聯、窗 ---
    E = wall_img(352, '#cbbfa5', '#ab9f87', '#dbd0b7', ['#6b4a30', '#8a5e3c', '#3a2619'], 9, WH)
    dx0 = int((10.5 - D1) * 32); dw = int((D1 - D0) * 32) - 1; DT = 50
    rect(E, dx0 - 6, DT - 4, dx0 + dw + 6, WH, '#3a2619'); rect(E, dx0 - 6, DT - 4, dx0 + dw + 6, DT - 2, '#8a5e3c'); rect(E, dx0, DT, dx0 + dw, WH, '#17110d')
    for y0, cc in ((WH - 34, '#2a1c12'), (WH - 22, '#3e2a18'), (WH - 10, '#5a4022')): rect(E, dx0, y0, dx0 + dw, WH, cc)
    rect(E, dx0 + 12, WH - 30, dx0 + 44, WH - 18, '#553823'); rect(E, dx0 + 12, WH - 30, dx0 + 44, WH - 28, '#8a5e3c')      # 門裡看得到的櫃檯
    for lx in (dx0 - 1, dx0 + dw - 9):      # 打開的綠門扇
        rect(E, lx, DT, lx + 10, WH, GREEN[0]); rect(E, lx, DT, lx + 2, WH, GREEN[1]); rect(E, lx + 8, DT, lx + 10, WH, GREEN[2]); rect(E, lx + 3, DT + 28, lx + 6, DT + 32, GOLD[0])
    rect(E, dx0 - 8, WH - 4, dx0 + dw + 8, WH, '#9a9285')
    px0 = dx0 - 8; py = 24; rect(E, px0, py, px0 + 72, py + 22, '#1d1a16'); rect(E, px0 + 1, py + 1, px0 + 71, py + 21, GREEN[2]); rect(E, px0, py, px0 + 72, py + 1, GOLD[1]); rect(E, px0, py + 21, px0 + 72, py + 22, GOLD[2]); glyphs(E, px0 + 3, py + 3, '回春藥鋪', GOLD[1], False, 1)
    paper(E, dx0 - 34, 30, '妙手回春'); paper(E, dx0 + dw + 14, 30, '懸壺濟世')
    lattice(E, 26, 48, 58, 32); lattice(E, 302, 48, 40, 32)
    # --- 南牆（山牆） ---
    sh_ = int(ZR); S = img(256, sh_, '#cbbfa5'); plaster(S, 0, 0, 256, sh_ - 18, '#cbbfa5', '#ab9f87', '#dbd0b7', 4); S[sh_ - 18:sh_] = bricks(256, 18, ['#6e675d', '#655f55', '#777065'], '#3f3a34', 16, 6, 3)
    for x in (0, 123, 247): rect(S, x, 0, x + 9, sh_ - 18, '#6b4a30'); rect(S, x, 0, x + 2, sh_ - 18, '#8a5e3c')
    rect(S, 0, sh_ - WH, 256, sh_ - WH + 8, '#6b4a30'); rect(S, 0, sh_ - WH, 256, sh_ - WH + 2, '#8a5e3c'); lattice(S, 162, sh_ - 64, 50, 30)
    rect(S, 114, 26, 142, 46, '#33211a'); rect(S, 117, 29, 139, 43, '#17110d'); rect(S, 127, 29, 129, 43, '#33211a')
    bid = newid(False)
    top(-0.5, 7.5, -0.5, 10.5, WH, hx('#3a302a'), bid); east(7.5, -0.5, 10.5, 0, WH, E, bid); south(-0.5, 7.5, 10.5, 0, sh_, S, bid, clip=lambda c, z: z <= roofz(c) - 1)
    # --- 屋頂：屋脊南北向，灰瓦 ---
    TS = np.array([hx(x) for x in ['#36322e', '#46423d', '#5b5650', '#716b63', '#5b5650', '#534f49', '#46423d', '#36322e']])
    def tiles(c, r):
        cu = np.floor(r * 32).astype(np.int64); s = np.floor(np.abs(c - CM) * 45).astype(np.int64); rgb = TS[cu % 8].copy()
        v = (hsh(cu // 8, s // 9) % 9); rgb = np.where((v == 0)[..., None], rgb * 0.86, rgb); rgb = np.where((v == 1)[..., None], np.minimum(255, rgb * 1.08), rgb)
        rgb = np.where((s % 9 == 0)[..., None], rgb * 0.62, rgb); rgb = np.where(((s % 9 == 1) & (cu % 8 > 1) & (cu % 8 < 6))[..., None], np.minimum(255, rgb * 1.2 + 6), rgb)
        moss = (hsh(cu // 8, s // 9) % 19 == 0) & (s % 9 > 4) & (cu % 8 > 0) & (cu % 8 < 7); return np.where(moss[..., None], hx('#4a6a4a'), rgb)
    rf = newid(False); ez = int(ZR - K * (EAVE - CM))
    slope(-0.95, 10.9, CM, EAVE, ZR, K, tiles, rf, True, ns=True); slope(-0.95, 10.9, CM, -0.95, ZR, K, tiles, rf, False, ns=True)
    ev = img(380, 7, '#36322e')
    for x in range(0, 380, 8): rect(ev, x + 1, 1, x + 7, 6, '#5b5650'); rect(ev, x + 2, 1, x + 6, 2, '#8a8378'); rect(ev, x + 3, 3, x + 5, 5, '#36322e')
    east(EAVE, -0.95, 10.9, ez - 7, ez, ev, rf)
    south(-0.95, EAVE, 10.9, 0, sh_ + 2, hx('#3a2619'), rf, clip=lambda c, z: (z <= roofz(c)) & (z > roofz(c) - 8))      # 博風板
    south(-0.95, EAVE, 10.9, 0, sh_ + 2, hx('#6b4a30'), rf, clip=lambda c, z: (z <= roofz(c)) & (z > roofz(c) - 2))
    rg = img(384, 9, '#46423d'); rect(rg, 0, 0, 384, 2, '#8a8378'); rect(rg, 0, 7, 384, 9, '#2a2622')
    for x in range(0, 384, 12): rect(rg, x, 2, x + 1, 7, '#2a2622')
    box(CM - 0.14, CM + 0.14, -1.0, 10.95, sh_ - 2, sh_ + 7, hx('#716b63'), hx('#46423d'), rg, o=rf)
    box(CM - 0.2, CM + 0.2, 10.65, 11.0, sh_ + 7, sh_ + 15, hx('#8a8378'), hx('#5b5650'), hx('#36322e'), o=rf)
    ch = bricks(19, 46, BR_D, '#2e201a', 14, 6, 4); ch[:6] *= 0.7      # 藥爐的煙道
    box(0.35, 0.95, 0.1, 0.9, 112, 158, hx('#3a2a26'), ch, bricks(26, 46, ['#3f2c26', '#382722'], '#231813', 14, 6, 5), shadow=False, outline=False)
    box(7.5, 8.0, D0 - 0.2, D1 + 0.2, 0, 3, hx('#a39b88'), hx('#7d7565'), hx('#5e574a'), shadow=False)      # 門階
    if not DRAFT:
        for i, (dx, dy, rows) in enumerate(((0, 0, ['.aAAa.', 'aAAAAa', 'aAAAad', '.aadd.']), (9, -13, ['..aAAa..', '.aAAAAa.', 'aAAAAAad', '.aaddd..']), (22, -28, ['.aAa.', 'aAAad', '.add.']))):
            sprite(spr(rows, {'a': '#b9b2a4', 'A': '#d8d2c4', 'd': '#8f887b'}, True, False), 0.65, 0.5, 162, dx=dx + (int(round(2 * np.sin(PH + i))) if ANIM else 0), dy=dy)
        # 門口：燈籠、葫蘆招牌、「藥」字幌子
        for rr in (D0 + 0.12, D1 - 0.12): EMIS.add(sprite(LANTERN, 8.03, rr, 50, outline=True, dx=(int(round(1.3 * np.sin(PH * 2 + rr))) if ANIM else 0)))
        sprite(GOURD, 8.05, D1 + 1.45, 50, outline=True, dx=(int(round(1.2 * np.sin(PH * 2 + 1))) if ANIM else 0))
        bn = img(22, 34, GREEN[2]); rect(bn, 0, 0, 22, 3, '#6b4a30'); rect(bn, 0, 0, 1, 34, GREEN[0]); rect(bn, 20, 0, 22, 34, '#1f2a24'); glyphs(bn, 3, 8, '藥', GOLD[1])
        for x in range(0, 22, 4): rect(bn, x, 31, x + 2, 34, GOLD[1])
        box(7.98, 8.04, 2.0, 2.68, 50, 84, hx(GREEN[2]), hx('#1f2a24'), bn, shadow=False)
        # 曬藥架（門的北邊）、候診長凳和水缸（門的南邊）
        box(7.8, 8.35, 0.7, 3.0, 10, 13, plank_top(7.8, 0.7, False, pw=8), hx('#7c5335'), hx('#523621'))
        for r0 in (0.75, 2.85): box(7.85, 8.3, r0, r0 + 0.1, 0, 10, hx('#7c5335'), hx('#6b4a30'), hx('#3a2619'))
        tray(8.08, 1.1, 13, '#5a8058', '#7ea070'); tray(8.08, 1.85, 13, '#a8382c', '#c2443a'); tray(8.08, 2.6, 13, '#c8a040', '#e6c15a')
        box(7.75, 8.15, 6.9, 8.4, 8, 12, plank_top(7.75, 6.9, False, pw=8), hx('#7c5335'), hx('#523621'))
        for r0 in (6.95, 8.25): box(7.8, 8.1, r0, r0 + 0.1, 0, 8, hx('#7c5335'), hx('#6b4a30'), hx('#3a2619'))
        cyl(7.95, 9.5, 26, 20, ['#878073', '#7d776b', '#625c53', '#4c4740', '#36322e'], WATER, None, 0, False)
        # 山牆下：柴堆、掛著晾的藥草
        wp = img(64, 18, '#3a2619')
        for y in (0, 6, 12):
            for x in range(0 if y != 6 else 3, 64, 7): rect(wp, x, y, x + 6, y + 5, '#8a5e3c'); rect(wp, x + 1, y + 1, x + 5, y + 4, '#d2a878'); rect(wp, x + 2, y + 2, x + 4, y + 3, '#a67a50')
        box(0.2, 2.2, 10.55, 11.0, 0, 18, plank_top(0.2, 10.55, True, pw=7), wp, hx('#523621'))
        for i, cc in enumerate((2.9, 3.25, 3.6, 3.95)): sprite(sway(spr(['.k.', 'lLl', 'lLl', 'lLl', '.l.'], {'k': '#6a5c40', 'l': ('#5a8058', '#b07030')[i % 2], 'L': ('#7ea070', '#c8a040')[i % 2]}, True, False), 0.8, i, 2, True), cc, 10.56, 44)
        # 藥圃：矮籬笆（北邊留一個口）、一畦一畦的藥草
        fn = img(160, 10, '#7c5335')
        for x in range(0, 160, 6): rect(fn, x, 0, x + 1, 10, '#3a2619'); rect(fn, x + 1, 0, x + 2, 10, '#a67a50')
        rect(fn, 0, 3, 160, 4, '#523621')
        for c0, c1 in ((1.7, 3.5), (4.7, 6.7)): box(c0, c1, 11.6, 11.66, 0, 10, hx('#a67a50'), fn, hx('#523621'))
        box(6.64, 6.7, 11.66, 13.6, 0, 10, hx('#a67a50'), hx('#7c5335'), fn)
        for j, rr in enumerate((12.05, 12.45, 12.85, 13.25)):
            for i, cc in enumerate(np.arange(2.2, 6.4, 0.5)): sprite(HERB[(j + (i // 3)) % 4], cc + 0.1 * ((i + j) % 2), rr, 0)
        # 街上：挑擔的兩個籮筐、樹、草、狗
        for rr in (7.9, 8.7): sprite(epx(icon('basket')), 10.9, rr, 0, dy=3); blob_shadow(10.9, rr, 12, 4)
        box(10.87, 10.93, 7.8, 8.8, 20, 22, hx('#a67a50'), hx('#7c5335'), hx('#523621'), shadow=False)
        TR = {'t': '#3a2619', 'T': '#5c3d28', 'd': '#2a4030', 'm': '#3f6044', 'l': '#5a8058', 'L': '#7ea070'}
        TREE = ['.......dddd.......', '.....ddmmmmdd.....', '...ddmmllllmmd....', '..dmmlllLLllmmdd..', '.dmmllLLLLLllmmd..', '.dmllLLLlLLLllmmd.', 'dmmllLLllllLllmmd.', 'dmmlllllmmlllmmmdd', 'dmmmllmmmmmllmmmdd', '.dmmmmmmddmmmmmdd.', '.ddmmmdddddmmmddd.', '..ddddd.TT.ddddd..', '........Tt........', '........Tt........', '.......TTt........', '.......Ttt........', '......TTttt.......']
        sprite(sway(epx(spr(TREE, TR, True, False)), 1.6), 12.9, 1.6, 0, outline=True, dy=3); blob_shadow(12.9, 1.6, 40, 16)
        for c, r in ((7.7, -0.9), (8.0, 10.9), (12.5, 5.0), (12.6, 8.4), (12.4, 10.6), (7.2, 11.2), (-0.2, 11.4), (1.2, 12.6), (7.4, 12.8), (9.2, 12.4), (12.7, -0.6)): sprite(TUFT, c, r, 0)
    walk_check((10.0, 5.1), {'大門': (8.4, 5.1), '曬藥架': (8.9, 1.9), '候診長凳': (8.7, 7.6), '藥圃': (4.2, 12.6), '柴堆': (2.8, 11.05)}, block=[(-0.5, 7.5, -0.5, 10.5)])
    if not DRAFT: sprite(DOG, 9.4, 3.2, 0); blob_shadow(9.4, 3.2, 12, 4)
    WARM = (1.0, 0.8, 0.45)
    NL = [(8.2, D0 - 0.2, 56, (1.0, 0.45, 0.25), 4.2, 1.2), (8.2, D1 + 0.2, 56, (1.0, 0.45, 0.25), 4.2, 1.2), (8.1, 5.1, 26, (1.0, 0.75, 0.4), 6.0, 1.8), (8.0, 9.0, 50, WARM, 3.2, 0.8), (8.0, 0.4, 50, WARM, 3.0, 0.8), (5.3, 11.0, 50, WARM, 3.0, 0.7)]
    KW = dict(roofs=[(-0.5, 7.5, -0.5, 10.5, CM, ZR, K, 'ns')], aged=[('e', 7.5, -0.5, 10.5, WH), ('s', 10.5, -0.5, 7.5, WH)])

render(NL, **KW)
