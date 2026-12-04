"""範例場景二：天星商會分號（兩層樓）。用法：python3 guild.py in|out [day|dusk|night]；DRAFT=1 只擺大塊，拿來先確認構圖。
in＝一樓大堂（前牆切開）；out＝整棟外觀＋門前街道。和 smithy.py 不同的地方：兩層樓、二樓迴廊與欄杆、廊柱、樓梯、櫃檯柵欄。"""
import sys
sys.dont_write_bytecode = True      # 不要在 repo 裡留下 __pycache__
from iso import *
from kit import *

SCENE = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] in ('in', 'out') else sys.exit('用法：python3 guild.py in|out [day|dusk|night]')
DRAFT = os.environ.get('DRAFT') == '1'
camera(*((326, 150) if SCENE == 'in' else (385, 200)))
G1, WH, K, RM = 92, 160, 16, 3.5; ZR = WH + 4 * K; EAVE = 7.95      # 一樓高、牆總高、屋頂每格降幾 px、屋脊的 r
PIL_C = (-0.45, 1.9, 4.15, 6.65, 8.9, 11.25)                          # 廊柱的 c

def floor_tex(c, r):      # 大堂：方磚地＋從門口鋪到櫃檯的地毯
    q = hsh(c // 32, r // 32) % 5; rgb = np.where((((c // 32) + (r // 32)) % 2 == 0)[..., None], ST[4], ST[1]); rgb = np.where((q == 0)[..., None], ST[6], rgb)
    rgb = np.where(((c % 32 < 1) | (r % 32 < 1))[..., None], ST[5], rgb)
    mc, mr = c - R(4.5), r - R(3.1); mw, mh = R(2.0), R(3.65)
    mat = (mc >= 0) & (mc < mw) & (mr >= 0) & (mr < mh); edge = mat & ((mc < 9) | (mc >= mw - 9) | (mr < 9) | (mr >= mh - 9)); inner = mat & ~edge
    rgb = np.where(mat[..., None], hx('#8f2a20'), rgb); rgb = np.where((inner & (((mc + mr) // 8) % 2 == 0))[..., None], hx('#a8382c'), rgb)
    for k in range(3):
        dd = np.abs(mc - mw // 2) + np.abs(mr - R(0.75 + 1.15 * k)); rgb = np.where((inner & (dd < 22))[..., None], hx('#e6c15a'), rgb); rgb = np.where((inner & (dd < 16))[..., None], hx('#8f2a20'), rgb); rgb = np.where((inner & (dd < 7))[..., None], hx('#b8892e'), rgb)
    rgb = np.where(edge[..., None], hx('#b8892e'), rgb); rgb = np.where((edge & (((mc + mr) // 5) % 3 == 0))[..., None], hx('#7a5a1e'), rgb); rgb = np.where((mat & ((mc < 3) | (mr < 3)))[..., None], hx('#e6c15a'), rgb)
    sun = (c >= R(4.6)) & (c < R(6.4)) & (r >= R(5.6) + (c - R(4.6)) // 3)
    return np.where(sun[..., None], np.minimum(255, rgb * 1.12 + 6), rgb)
def porch_tex(c, r):
    rgb = ST[hsh(c // 40, r // 30) % 3]; return np.where(((c % 40 < 2) | (r % 30 < 2))[..., None], ST[3], rgb)
def ground_tex(c, r):
    k = hsh(c // 16, r // 4) % 31; idx = np.zeros((H, W), np.int64); idx[k == 0] = 1; idx[k == 1] = 2; idx[(hsh(c // 5, r // 3) % 211 == 0)] = 4
    rgb = GR[idx]; cf = c / float(U); rf = r / float(U)
    road = (r >= R(8.45)) & (r < R(12.4) + ((hsh(c // 64, c * 0) % 3) - 1) * 6)
    ri, _, _, _ = slabs(c, r, 96, 64); rgb = np.where(road[..., None], RD[ri], rgb)
    porch = (r >= R(7.5)) & (r < R(8.45)) & (c >= R(-0.6)) & (c < R(11.6)); rgb = np.where(porch[..., None], porch_tex(c, r), rgb)
    gp = ~road & ~porch & (vnoise(cf * 1.1, rf * 1.1, 21) + 0.3 * vnoise(cf * 4, rf * 4, 22) > 0.74)
    rgb = np.where(gp[..., None], rgb * 0.60 + hx('#6f7a48') * 0.40, rgb); rgb = np.where((gp & (hsh(c // 3, r // 5) % 9 == 0))[..., None], hx('#8a9a5c'), rgb)
    rut = road & ((np.abs(rf - 10.3 - 0.05 * np.sin(cf * 1.1)) < 0.032) | (np.abs(rf - 11.05 - 0.05 * np.sin(cf * 1.1 + 1)) < 0.032)); rgb = np.where(rut[..., None], rgb * 0.80, rgb)
    wear = road & (np.sqrt((cf - 5.5) ** 2 + ((rf - 8.7) * 1.4) ** 2) < 1.6) & (hsh(c // 2, r // 2) % 3 != 0); rgb = np.where(wear[..., None], rgb * 0.93, rgb)
    yard = (cf > 11.6) & (rf < 7.4) & (rf > -0.4) & (hsh(c // 4, r // 3) % 7 == 0); rgb = np.where(yard[..., None], rgb * 0.9, rgb)      # 卸貨的空地踩得比較實
    return rgb
def pillar(cc, z0, z1):      # 朱紅廊柱＋石柱礎
    ps = img(6, z1 - z0, RED[0]); rect(ps, 0, 0, 2, z1 - z0, RED[1]); rect(ps, 0, 0, 6, 3, GOLD[0])
    box(cc - 0.06, cc + 0.26, 7.99, 8.31, z0 - 6, z0, ST[4], ST[0], ST[3]); return box(cc, cc + 0.2, 8.05, 8.25, z0, z1, hx(RED[0]), ps, hx(RED[2]))
STAR = icon('f_star')

ground(ground_tex)

if SCENE == 'in':
    # --- 牆 ---
    wN = wall_img(384, '#cfc3a8', '#b0a48a', '#dfd4bb', ['#6b4a30', '#8a5e3c', '#3a2619'], 3)
    paper(wN, 208, 15, '貨通天下', False)
    rect(wN, 208, 39, 281, 73, '#33211a'); rect(wN, 210, 41, 279, 71, '#7c5335'); rect(wN, 210, 41, 279, 43, '#a67a50')      # 委託板
    for i, (x, y, w, h) in enumerate(((213, 46, 12, 15), (228, 45, 10, 12), (241, 47, 13, 16), (257, 45, 9, 13), (268, 48, 9, 14), (229, 59, 9, 10), (257, 60, 9, 9))):
        rect(wN, x, y, x + w, y + h, '#e8dcc0' if i % 3 else '#d8c8a0'); rect(wN, x + w - 1, y, x + w, y + h, '#b8ae98')
        for yy in range(y + 3, y + h - 2, 3): rect(wN, x + 2, yy, x + w - 2, yy + 1, '#6a5c40')
        rect(wN, x + w // 2 - 1, y, x + w // 2 + 1, y + 2, '#c2443a')
    stamp(wN, 300, 30, SCONCE)
    wW = wall_img(256, '#a79b84', '#8d836f', '#b8ad96', ['#523621', '#6b4a30', '#2c1c14'], 7)
    lattice(wW, 160, 26, 44, 30, *{'day': ('#8fa9b8', '#c5d6dc'), 'dusk': ('#b07030', '#c8a040'), 'night': ('#1f2a35', '#33485c')}[TIME]); paper(wW, 222, 22, '誠信'); stamp(wW, 142, 30, SCONCE)
    KW = room(11, 7, ('s', 4.5, 6.5), wN, wW, floor_tex)
    cabinet(0.6, 5.6, 0.05, 0.6)      # 百子櫃（櫃檯後面整面的小抽屜）
    counter(0.6, 6.3, 2.1, 2.8)       # 櫃檯：西半邊是有柵欄的匯兌窗口，東半邊是買賣的檯面
    stairs(9.7, 10.9, 3.9)            # 樓梯（往北上二樓）
    if not DRAFT:
        for i, n in enumerate(('wine', 'honey', 'tea', 'incense', 'veg_oil', 'salt', 'wine')): sprite(icon(n), 1.0 + i * 0.7, 0.33, 72, dy=5)
        cg = newid(False)      # 柵欄
        for cc in np.arange(0.62, 3.25, 0.22):
            if not 1.7 < cc < 2.25: box(cc, cc + 0.05, 2.7, 2.76, 26, 60, hx('#523621'), hx('#8a5e3c'), hx('#3a2619'), o=cg, shadow=False)
        box(0.6, 3.3, 2.66, 2.8, 60, 65, hx('#b98a5a'), hx('#7c5335'), hx('#523621'), shadow=False); box(1.72, 2.3, 2.7, 2.76, 50, 60, hx('#523621'), hx('#6b4a30'), hx('#3a2619'), o=cg, shadow=False)
        sprite(CANDLE, 3.55, 2.45, 26, dy=2); sprite(ABACUS, 4.15, 2.5, 26, dy=3); sprite(SCALE, 4.85, 2.5, 26, dy=3)
        sprite(spr(['.gGg.', 'gGGGg', 'gGgGg', 'ggGgg'], SW, True), 5.3, 2.6, 26, dy=2); sprite(icon('scroll'), 5.65, 2.4, 26, dy=5); sprite(icon('parcel'), 6.0, 2.5, 26, dy=5); sprite(icon('ui_coin'), 2.0, 2.4, 26, dy=5)
        sprite(CHEST, 5.2, 0.92, 0, outline=True); blob_shadow(5.2, 0.92, 12, 4); sprite(CHEST, 4.35, 0.9, 0, outline=True); sprite(CHEST, 4.4, 0.86, 16, outline=True); blob_shadow(4.35, 0.9, 12, 4)
        # 貨架、展示檯
        GB = ['bag', 'bedroll', 'tarp', 'waterskin', 'tinder', 'ration', 'salt', 'tea', 'wine', 'honey', 'basket', 'scroll', 'h_straw', 'belt', 'trap']
        shelf(0.08, 0.72, 3.3, 6.7, GB, 'e'); cloth_table(1.7, 3.9, 3.8, 4.9, NAVY_CLOTH)
        for n, cc in (('r_jade', 2.1), ('a_jade', 2.6), ('dan_hc', 3.05), ('meteor', 3.5)): sprite(icon(n), cc, 4.35, 16, dy=6)
        # 洽談的茶桌、凳子
        table(7.4, 8.7, 4.6, 5.4); sprite(icon('tea'), 8.05, 5.0, 16, dy=5); sprite(CANDLE, 7.6, 4.85, 16, dy=2)
        for cc, rr in ((6.95, 4.85), (8.85, 4.85), (7.9, 5.6)): stool(cc, rr)
        # 落地燈、盆栽、貨物角
        floor_lamp(5.85, 0.8)
        cyl(6.95, 6.6, 16, 10, ['#6c8aa6', '#5a7a9c', '#3a5066', '#2c3c4c', '#1f2a35'], ['#3a2619', '#523621', '#3a5066'], None, 0, False)
        sprite(spr(['..l.L..', '.lLlLl.', 'lLlLLlL', '.lLlLl.', '..lTl..', '...T...'], {'l': '#3f6044', 'L': '#7ea070', 'T': '#5c3d28'}, True), 6.95, 6.6, 10, dy=2)
        crate(10.0, 5.95, 0.95, 22, 0, 1); crate(10.1, 6.05, 0.7, 14, 22, 3); crate(9.2, 6.2, 0.7, 16, 0, 2); cyl(10.55, 5.5, 28, 22, *BARREL, hoops=[4, 17])
        for cc, rr in ((8.8, 6.6), (8.35, 6.7)): sprite(SACK, cc, rr, 0, outline=True); blob_shadow(cc, rr, 12, 4)
        sprite(icon('parcel'), 9.55, 6.5, 16, dy=5)
        # 門外：廊下的柱礎（柱子切掉）、石獅
        for cc in PIL_C: box(cc - 0.06, cc + 0.26, 7.99, 8.31, 0, 6, ST[4], ST[0], ST[3]); box(cc, cc + 0.2, 8.05, 8.25, 6, 9, cut_top, hx(RED[2]), hx('#3e120e'), outline=False, shadow=False)
        for cc in (3.75, 7.25): lion(cc, 9.05, cc > 5)
    walk_check((5.5, 7.9), {'買賣櫃檯': (4.8, 3.25), '匯兌窗口': (2.0, 3.25), '櫃檯後面': (2.0, 1.65), '委託板': (7.1, 0.5), '貨架': (1.15, 5.0), '展示檯': (2.8, 5.35), '茶桌': (7.9, 4.2), '樓梯口': (10.3, 4.4)})
    NL = [(3.55, 2.95, 40, (1.0, 0.8, 0.45), 5.0, 1.6), (6.0, 1.15, 46, (1.0, 0.75, 0.4), 5.0, 1.6), (9.3, 0.4, 62, (1.0, 0.75, 0.4), 4.2, 1.3), (1.3, 3.0, 62, (1.0, 0.75, 0.4), 4.6, 1.4), (7.6, 5.0, 28, (1.0, 0.8, 0.45), 3.6, 1.2), (2.6, 1.2, 50, (1.0, 0.8, 0.45), 3.4, 1.0)]
# =====================================================================
else:
    RF = gable_roof(-0.5, 11.5, -0.5, 7.5, WH, 'green', caps=2); roofz = RF['z']; rf = RF['id']      # 屋頂（墨綠瓦、金脊）
    # --- 正面（南牆）：上半是二樓木板牆和一排格子窗，下半是一樓灰泥牆和大門 ---
    fw = 384; F = img(fw, WH, '#523621'); F[0:68] = planks(fw, 68, WOOD_D, 8, True, None, 3)
    rect(F, 0, 0, fw, 8, '#3a2619'); rect(F, 0, 0, fw, 2, '#6b4a30')
    for x in range(-4, fw, 64): rect(F, x, 8, x + 9, 68, RED[0]); rect(F, x, 8, x + 2, 68, RED[1]); rect(F, x + 7, 8, x + 9, 68, RED[2])
    for i in range(6): lattice(F, i * 64 + 14, 18, 41, 32)
    F[68:160] = wall_img(fw, '#d6cab0', '#b5a98f', '#e4dac2', ['#6b4a30', '#8a5e3c', '#3a2619'], 5, 92)
    dx0, dw, DT = 160, 64, 102
    doorway(F, dx0, dw, DT, RED, ('#2a1c12', '#3e2a18', '#5a4022'), True)      # 朱紅門扇、銅釘
    rect(F, dx0 + 14, WH - 32, dx0 + 50, WH - 20, '#6b4a30'); rect(F, dx0 + 14, WH - 32, dx0 + 50, WH - 30, '#b98a5a')      # 門裡看得到的櫃檯
    lattice(F, 30, 104, 56, 30); lattice(F, 304, 104, 56, 30)
    # --- 東牆（山牆） ---
    ew = 256; eh = int(ZR); E = img(ew, eh, '#523621'); E[0:eh - G1] = planks(ew, eh - G1, WOOD_E, 8, True, None, 6)
    E[eh - G1:eh] = wall_img(ew, '#a79b84', '#8d836f', '#b8ad96', ['#523621', '#6b4a30', '#2c1c14'], 8, 92)
    for x in (0, 64, 128, 192, 247): rect(E, x, 0, x + 9, eh - G1, '#6a2018'); rect(E, x, 0, x + 2, eh - G1, RED[0])
    rect(E, 0, eh - WH, ew, eh - WH + 7, '#3a2619'); rect(E, 0, eh - WH, ew, eh - WH + 2, '#6b4a30')
    lattice(E, 18, eh - WH + 20, 34, 30, '#6f8794', '#9db2bc'); lattice(E, 208, eh - WH + 20, 30, 30, '#6f8794', '#9db2bc'); lattice(E, 36, eh - 62, 44, 28, '#6f8794', '#9db2bc')
    rect(E, 112, 20, 144, 52, '#1d1a16'); rect(E, 114, 22, 142, 50, GOLD[2]); rect(E, 116, 24, 140, 48, '#24303c'); stamp(E, 120, 28, STAR)      # 山牆上的星徽
    gx = 152; rect(E, gx - 4, eh - 58, gx + 50, eh, '#2c1c14'); E[eh - 54:eh, gx:gx + 46] = planks(46, 54, WOOD_E, 9, True, None, 2)      # 卸貨的側門
    for y in (eh - 44, eh - 16): rect(E, gx, y, gx + 46, y + 3, '#4c4c56'); rect(E, gx, y, gx + 46, y + 1, '#7c7c88')
    bid = newid(False)
    top(-0.5, 11.5, -0.5, 7.5, WH, hx('#3a302a'), bid); south(-0.5, 11.5, 7.5, 0, WH, F, bid)
    east(11.5, -0.5, 7.5, 0, int(ZR), E, bid, clip=lambda r, z: z <= roofz(r) - 1)
    CM, CH = 5.5, 2.0; ZC = RF['ez'] + CH * K; rg = ridge_img('green', 420)      # CM、CH＝抱廈屋脊的 c 和半寬，ZC＝它的屋脊高
    def crossz(c): return ZC - K * np.abs(c - CM)
    # 抱廈：從主屋頂往街上伸出來的一小段人字頂，山牆朝南，上面掛星徽
    slope(5.8, EAVE, CM, CM + CH, ZC, K, roof_tiles('green', CM, True), rf, True, ns=True); slope(5.8, EAVE, CM, CM - CH, ZC, K, roof_tiles('green', CM, True), rf, False, ns=True)
    PD = planks(128, 34, WOOD_D, 8, True, None, 4); rect(PD, 50, 8, 78, 34, '#1d1a16'); rect(PD, 52, 10, 76, 34, GOLD[2]); rect(PD, 54, 12, 74, 34, '#24303c'); stamp(PD, 56, 14, STAR)
    south(CM - CH, CM + CH, EAVE - 0.05, int(ZC) - 33, int(ZC) + 1, PD, bid, clip=lambda c, z: z <= crossz(c) - 2)
    south(CM - CH, CM + CH, EAVE, 0, int(ZC) + 2, hx('#3a2619'), rf, clip=lambda c, z: (z <= crossz(c)) & (z > crossz(c) - 6))
    south(CM - CH, CM + CH, EAVE, 0, int(ZC) + 2, hx(GOLD[0]), rf, clip=lambda c, z: (z <= crossz(c)) & (z > crossz(c) - 2))
    box(CM - 0.14, CM + 0.14, 5.8, EAVE + 0.05, int(ZC) - 2, int(ZC) + 7, hx(GOLD[1]), hx(GOLD[0]), rg, o=rf)
    box(CM - 0.2, CM + 0.2, EAVE - 0.25, EAVE + 0.1, int(ZC) + 7, int(ZC) + 16, hx('#fff0c0'), hx(GOLD[1]), hx(GOLD[2]), o=rf)
    # --- 台基、門階、廊柱、二樓迴廊 ---
    top(-0.6, 11.6, 7.5, 8.45, 4, porch_tex, fid); south(-0.6, 11.6, 8.45, 0, 4, hx('#6a645a'), fid); east(11.6, 7.5, 8.45, 0, 4, hx('#514c45'), fid)
    box(4.2, 6.8, 8.45, 8.75, 0, 2, hx('#a39b88'), hx('#7d7565'), hx('#5e574a'), shadow=False)
    for cc in PIL_C: pillar(cc, 10, 88)
    bs = img(390, 4, '#3a2619'); rect(bs, 0, 0, 390, 1, '#8a5e3c')
    box(-0.6, 11.6, 7.5, 8.3, 88, 92, plank_top(-0.6, 7.5, True, pw=9), bs, hx('#2c1c14'), shadow=False)
    rl = newid(False); rs_ = img(390, 3, RED[0]); rect(rs_, 0, 0, 390, 1, RED[1])
    for cc in np.arange(-0.58, 11.6, 0.4): box(cc, cc + 0.07, 8.23, 8.3, 92, 105, hx(RED[1]), hx(RED[0]), hx(RED[2]), o=rl)
    box(-0.6, 11.6, 8.22, 8.3, 104, 107, hx(RED[1]), rs_, hx(RED[2]), o=rl); box(-0.6, 11.6, 8.24, 8.3, 95, 97, hx(RED[1]), hx(RED[0]), hx(RED[2]), o=rl)
    box(11.52, 11.6, 7.5, 8.3, 104, 107, hx(RED[1]), hx(RED[0]), hx(RED[2]), o=rl); box(11.52, 11.6, 7.5, 8.3, 95, 97, hx(RED[1]), hx(RED[0]), hx(RED[2]), o=rl)
    # 匾（掛在迴廊欄杆外）
    P = img(72, 25, '#1d1a16'); rect(P, 1, 1, 71, 24, '#24303c'); rect(P, 0, 0, 72, 2, GOLD[1]); rect(P, 0, 23, 72, 25, GOLD[2]); rect(P, 0, 0, 2, 25, GOLD[0]); rect(P, 70, 0, 72, 25, GOLD[2]); glyphs(P, 3, 5, '天星商會', GOLD[1], False, 1)
    box(4.375, 6.625, 8.3, 8.37, 88, 113, hx(GOLD[1]), P, hx(GOLD[2]), shadow=False)
    if not DRAFT:
        # 燈籠、幌子
        for cc in (3.1, 7.85): hang_lantern(cc, 8.33, 66)
        for c0, t in ((0.62, '匯兌'), (9.8, '貨運')): banner(c0, 8.33, 86, t)
        # 石獅
        for cc in (3.75, 7.25): lion(cc, 9.1, cc > 5)
        # 門前停著的板車
        cart(0.4, 10.35)
        crate(0.5, 10.45, 0.6, 14, 13, 2); sprite(SACK, 1.5, 10.8, 13); sprite(SACK, 1.75, 10.9, 13, dx=-3)
        # 東側卸貨的空地
        crate(12.85, 2.2, 0.9, 22, 0, 1); crate(12.95, 2.3, 0.7, 14, 22, 3); crate(12.8, 3.3, 0.7, 16, 0, 4); crate(13.75, 2.7, 0.7, 16, 0, 5)
        cyl(13.15, 4.5, 28, 22, *BARREL, hoops=[4, 17]); cyl(13.8, 4.2, 28, 22, *BARREL, hoops=[4, 17]); cyl(11.95, 0.2, 20, 12, BARREL[0], WATER, hoops=[2, 10])
        for cc, rr in ((12.95, 5.5), (13.5, 5.7), (13.15, 6.1)): sprite(SACK, cc, rr, 0, outline=True); blob_shadow(cc, rr, 12, 4)
        # 旗（星徽）、樹、草、狗
        flag(-1.3, 8.9, 96, (0x3a5066, 0x24303c, 0x1a222a), (32, 20), STAR)
        tree(-2.4, 6.6)
        tufts([(-1.0, 7.9), (-0.9, 3.0), (-1.2, 12.6), (2.5, 12.7), (5.8, 12.6), (12.0, 7.9), (13.9, 1.2), (14.2, 5.6), (11.9, -0.3), (8.4, 12.7)])
        sprite(DOG, 8.6, 9.6, 0, flip=True); blob_shadow(8.6, 9.6, 12, 4)
    walk_check((5.5, 10.5), {'大門': (5.5, 8.0), '卸貨側門': (12.05, 2.0), '板車': (1.2, 9.9)}, block=[(-0.5, 11.5, -0.5, 7.5)])
    WARM = (1.0, 0.8, 0.45)
    NL = [(3.1, 8.5, 70, (1.0, 0.45, 0.25), 4.2, 1.2), (7.85, 8.5, 70, (1.0, 0.45, 0.25), 4.2, 1.2), (5.5, 8.5, 26, (1.0, 0.75, 0.4), 6.0, 1.8), (1.3, 8.0, 46, WARM, 3.2, 0.8), (9.9, 8.0, 46, WARM, 3.2, 0.8),
          (2.5, 7.95, 122, WARM, 3.2, 0.9), (8.5, 7.95, 122, WARM, 3.2, 0.9), (5.5, 7.95, 122, WARM, 3.2, 0.9), (12.0, 5.8, 46, WARM, 2.6, 0.6), (12.0, 1.0, 110, WARM, 2.4, 0.5)]
    EZ = ZR - K * abs(EAVE - RM)
    KW = dict(roofs=[RF['roofs'], (CM - CH, CM + CH, 5.8, EAVE, CM, ZC, K, 'ns')], eaves=[(-0.5, 11.5, 7.5, EAVE, EZ), (-0.6, 11.6, 7.5, 8.3, 88)], mask=(-0.5, 11.5, -0.5, 7.5, EAVE, EZ),
              aged=[('e', 11.5, -0.5, 7.5, G1)])

render(NL, **KW)
