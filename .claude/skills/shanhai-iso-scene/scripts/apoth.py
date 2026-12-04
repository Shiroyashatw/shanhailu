"""範例場景三：回春藥鋪（單層）。用法：python3 apoth.py in|out [day|dusk|night]；DRAFT=1 只擺大塊，拿來先確認構圖。
和另外兩個範例不同的地方：建築轉了九十度——屋脊南北向、大門開在東牆、街道在東側、朝南的是山牆；屋後有一小塊藥圃。"""
import sys
sys.dont_write_bytecode = True      # 不要在 repo 裡留下 __pycache__
from iso import *
from kit import *

SCENE = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] in ('in', 'out') else sys.exit('用法：python3 apoth.py in|out [day|dusk|night]')
DRAFT = os.environ.get('DRAFT') == '1'
camera(*((438, 150) if SCENE == 'in' else (374, 165)))
WH, K, CM = 108, 16, 3.5; ZR = WH + 4 * K; EAVE = 7.95      # 外牆高、屋頂每格降幾 px、屋脊的 c、屋脊高、東簷口的 c
D0, D1 = 4.2, 6.0                                             # 大門在東牆上的 r 範圍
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
HERB = [spr(['.L%sL.' % f, 'LlLlL', '.lLl.', '..l..'], {'l': '#5a8058', 'L': '#a0ba74', 'r': '#c2443a', 'y': '#e6c15a'}, True, False) for f in 'rLyL']

ground(ground_tex)

if SCENE == 'in':
    # --- 牆：北牆、西牆完整，南牆和東牆（有門）切開 ---
    wN = wall_img(256, '#cfc3a8', '#b0a48a', '#dfd4bb', ['#6b4a30', '#8a5e3c', '#3a2619'], 3)
    for i, x in enumerate(range(116, 226, 12)):      # 樑上掛著晾的藥草
        rect(wN, x + 2, 12, x + 3, 15, '#6a5c40'); rect(wN, x, 15, x + 5, 23, ('#5a8058', '#8a9a5c', '#b07030')[i % 3]); rect(wN, x + 1, 16, x + 3, 22, ('#7ea070', '#a8a050', '#c8a040')[i % 3])
    stamp(wN, 100, 30, SCONCE)
    wW = wall_img(336, '#a79b84', '#8d836f', '#b8ad96', ['#523621', '#6b4a30', '#2c1c14'], 7)
    paper(wW, 24, 22, '濟世'); rect(wW, 58, 20, 92, 70, '#6a5c40'); rect(wW, 60, 22, 90, 68, '#e8dcc0'); rect(wW, 58, 20, 92, 22, '#8a5e3c'); rect(wW, 58, 68, 92, 70, '#8a5e3c')      # 經絡圖
    for x0, y0, x1, y1 in ((73, 26, 77, 31), (71, 31, 79, 46), (67, 33, 71, 44), (79, 33, 83, 44), (71, 46, 74, 62), (76, 46, 79, 62)): rect(wW, x0, y0, x1, y1, '#b8ae98')
    for x, y in ((75, 28), (72, 35), (78, 39), (68, 40), (81, 37), (72, 52), (77, 57), (75, 43)): rect(wW, x, y, x + 1, y + 1, '#c2443a')
    lattice(wW, 296, 26, 30, 28, *{'day': ('#8fa9b8', '#c5d6dc'), 'dusk': ('#b07030', '#c8a040'), 'night': ('#1f2a35', '#33485c')}[TIME])
    KWR = room(7, 10, ('e', D0, D1), wN, wW, floor_tex)
    cabinet(0.05, 0.65, 1.6, 6.8, 'e', 76)             # 藥櫃（靠西牆的一整面小抽屜）
    counter(1.9, 2.6, 2.6, 6.6, 'e', dark=True)        # 櫃檯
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
    shelf(3.0, 6.6, 0.08, 0.7, POT); bed(0.15, 1.2, 7.3, 9.7); table(3.2, 4.6, 8.0, 8.8); bench(6.3, 6.8, 1.5, 3.6)
    if not DRAFT:
        for i, n in enumerate(('honey', 'wine', 'zhusha', 'yao_jiu', 'salt', 'veg_oil')): sprite(icon(n), 0.35, 2.1 + i * 0.85, 76, dy=5)
        steam(1.65, 0.72, 44)
        woodpile(2.45, 2.95, 0.1, 0.9, 12)
        # 櫃檯上：藥臼、戥子、包好的藥、算盤、燭台
        sprite(spr(['..w....', '..W....', '.sSSSs.', 'sSSSSSs', 'smSSSms', '.smmms.', '..sss..'], {'s': '#625c53', 'S': '#9a9285', 'm': '#7d776b', 'w': '#7c5335', 'W': '#a67a50'}, True), 2.25, 3.05, 26, dy=3)
        sprite(SCALE, 2.25, 3.7, 26, dy=3)
        PK = spr(['.cCCc.', 'cCrCCc', 'cCCCCc', '.cccc.'], {'c': '#b8ae98', 'C': '#e8dcc0', 'r': '#c2443a'}, True)
        sprite(PK, 2.2, 4.3, 26, dy=3); sprite(PK, 2.35, 4.55, 26, dy=3); sprite(icon('herb_zx'), 2.25, 5.1, 26, dy=5)
        sprite(ABACUS, 2.25, 5.7, 26, dy=3); sprite(CANDLE, 2.25, 6.3, 26, dy=2)
        # 診間：脈枕、筆硯、凳子、落地燈、藥碾、麻袋、大甕
        sprite(spr(['.rRRr.', 'rRRRRr', '.rrrr.'], SW, True), 4.2, 8.45, 16, dy=3); sprite(icon('scroll'), 3.6, 8.4, 16, dy=5); sprite(CANDLE, 3.35, 8.15, 16, dy=2)
        stool(2.6, 8.25); stool(4.9, 8.25)
        sprite(spr(['wWWWWWw', 'WWWWWWW', '.wwwww.'], {'w': '#b8ae98', 'W': '#e8e0cc'}, True), 0.65, 7.75, 14, dy=3)      # 枕頭
        floor_lamp(5.6, 9.35)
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
    KW = dict(KWR, fire_box=(0.2, 2.5, 0, 1.5))
# =====================================================================
else:
    RF = gable_roof(-0.5, 7.5, -0.5, 10.5, WH, 'grey', ns=True, moss=19); roofz = RF['z']      # 屋頂：屋脊南北向，灰瓦
    # --- 正面（東牆）：x＝0 在南端；門、匾、對聯、窗 ---
    E = wall_img(352, '#cbbfa5', '#ab9f87', '#dbd0b7', ['#6b4a30', '#8a5e3c', '#3a2619'], 9, WH)
    dx0 = int((10.5 - D1) * 32); dw = int((D1 - D0) * 32) - 1; DT = 50
    doorway(E, dx0, dw, DT, GREEN, ('#2a1c12', '#3e2a18', '#5a4022'))      # 綠門扇
    rect(E, dx0 + 12, WH - 30, dx0 + 44, WH - 18, '#553823'); rect(E, dx0 + 12, WH - 30, dx0 + 44, WH - 28, '#8a5e3c')      # 門裡看得到的櫃檯
    plaque(E, dx0 - 8, 24, '回春藥鋪', GREEN[2])
    paper(E, dx0 - 34, 30, '妙手回春'); paper(E, dx0 + dw + 14, 30, '懸壺濟世')
    lattice(E, 26, 48, 58, 32); lattice(E, 302, 48, 40, 32)
    # --- 南牆（山牆） ---
    sh_ = int(ZR); S = img(256, sh_, '#cbbfa5'); plaster(S, 0, 0, 256, sh_ - 18, '#cbbfa5', '#ab9f87', '#dbd0b7', 4); S[sh_ - 18:sh_] = bricks(256, 18, ['#6e675d', '#655f55', '#777065'], '#3f3a34', 16, 6, 3)
    for x in (0, 123, 247): rect(S, x, 0, x + 9, sh_ - 18, '#6b4a30'); rect(S, x, 0, x + 2, sh_ - 18, '#8a5e3c')
    rect(S, 0, sh_ - WH, 256, sh_ - WH + 8, '#6b4a30'); rect(S, 0, sh_ - WH, 256, sh_ - WH + 2, '#8a5e3c'); lattice(S, 162, sh_ - 64, 50, 30)
    rect(S, 114, 26, 142, 46, '#33211a'); rect(S, 117, 29, 139, 43, '#17110d'); rect(S, 127, 29, 129, 43, '#33211a')
    bid = newid(False)
    top(-0.5, 7.5, -0.5, 10.5, WH, hx('#3a302a'), bid); east(7.5, -0.5, 10.5, 0, WH, E, bid); south(-0.5, 7.5, 10.5, 0, sh_, S, bid, clip=lambda c, z: z <= roofz(c) - 1)
    ch = bricks(19, 46, BR_D, '#2e201a', 14, 6, 4); ch[:6] *= 0.7      # 藥爐的煙道
    box(0.35, 0.95, 0.1, 0.9, 112, 158, hx('#3a2a26'), ch, bricks(26, 46, ['#3f2c26', '#382722'], '#231813', 14, 6, 5), shadow=False, outline=False)
    box(7.5, 8.0, D0 - 0.2, D1 + 0.2, 0, 3, hx('#a39b88'), hx('#7d7565'), hx('#5e574a'), shadow=False)      # 門階
    if not DRAFT:
        smoke(0.65, 0.5, 162)
        # 門口：燈籠、葫蘆招牌、「藥」字幌子
        for rr in (D0 + 0.12, D1 - 0.12): hang_lantern(8.03, rr, 50)
        sprite(GOURD, 8.05, D1 + 1.45, 50, outline=True, dx=(int(round(1.2 * np.sin(PH * 2 + 1))) if ANIM else 0))
        banner(7.98, 2.0, 84, '藥', 'e', bg=GREEN[2], hi=GREEN[0], sh='#1f2a24')
        # 曬藥架（門的北邊）、候診長凳和水缸（門的南邊）
        box(7.8, 8.35, 0.7, 3.0, 10, 13, plank_top(7.8, 0.7, False, pw=8), hx('#7c5335'), hx('#523621'))
        for r0 in (0.75, 2.85): box(7.85, 8.3, r0, r0 + 0.1, 0, 10, hx('#7c5335'), hx('#6b4a30'), hx('#3a2619'))
        tray(8.08, 1.1, 13, '#5a8058', '#7ea070'); tray(8.08, 1.85, 13, '#a8382c', '#c2443a'); tray(8.08, 2.6, 13, '#c8a040', '#e6c15a')
        bench(7.75, 8.15, 6.9, 8.4)
        cyl(7.95, 9.5, 26, 20, ['#878073', '#7d776b', '#625c53', '#4c4740', '#36322e'], WATER, None, 0, False)
        # 山牆下：柴堆、掛著晾的藥草
        woodpile(0.2, 2.2, 10.55, 11.0)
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
        tree(12.9, 1.6)
        tufts([(7.7, -0.9), (8.0, 10.9), (12.5, 5.0), (12.6, 8.4), (12.4, 10.6), (7.2, 11.2), (-0.2, 11.4), (1.2, 12.6), (7.4, 12.8), (9.2, 12.4), (12.7, -0.6)])
    walk_check((10.0, 5.1), {'大門': (8.4, 5.1), '曬藥架': (8.9, 1.9), '候診長凳': (8.7, 7.6), '藥圃': (4.2, 12.6), '柴堆': (2.8, 11.05)}, block=[(-0.5, 7.5, -0.5, 10.5)])
    if not DRAFT: sprite(DOG, 9.4, 3.2, 0); blob_shadow(9.4, 3.2, 12, 4)
    WARM = (1.0, 0.8, 0.45)
    NL = [(8.2, D0 - 0.2, 56, (1.0, 0.45, 0.25), 4.2, 1.2), (8.2, D1 + 0.2, 56, (1.0, 0.45, 0.25), 4.2, 1.2), (8.1, 5.1, 26, (1.0, 0.75, 0.4), 6.0, 1.8), (8.0, 9.0, 50, WARM, 3.2, 0.8), (8.0, 0.4, 50, WARM, 3.0, 0.8), (5.3, 11.0, 50, WARM, 3.0, 0.7)]
    KW = dict(roofs=[RF['roofs']], aged=[('e', 7.5, -0.5, 10.5, WH), ('s', 10.5, -0.5, 7.5, WH)])

render(NL, **KW)
