"""範例場景：鐵匠鋪。用法：python3 smithy.py in|out [day|dusk|night]（其餘用環境變數，見 iso.py 開頭；LAMP=1 會多一盞提著走的燈）。
in＝室內（前牆切開）；out＝門口整棟建築＋街道＋河道。要做新建築時複製這個檔當起點：
地面貼圖 → ground()／water() → 用 box、south、east、slope、sprite 把東西擺上去 → 列出燈 → render()。
這裡不畫人。要放人時，把人物小圖（整數陣列，-1＝透明）用 sprite(a, c, r, 0, dy=1) 放上去，再 blob_shadow(c, r, 12, 5) 讓他有影子。"""
import sys
sys.dont_write_bytecode = True      # 不要在 repo 裡留下 __pycache__
from iso import *
from kit import *

SCENE = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] in ('in', 'out') else sys.exit('用法：python3 smithy.py in|out [day|dusk|night]')
LAMP = os.environ.get('LAMP') == '1'; RA, RB, WZ = 17.4, 20.4, 14      # RA～RB＝河道，WZ＝水面比地面低幾 px
camera(*((372, 136) if SCENE == 'in' else (590, 30)))

# ---------- 這個場景的地面貼圖 ----------
def floor_tex(c, r):
    idx, slab, row, off = slabs(c, r)
    sc = (slab * 128 + 64 - off) / 64.0; sr = row + 0.5
    soot = ((sc - 2.0) ** 2 + (sr - 2.2) ** 2) < 2.3 ** 2
    rgb = np.where(soot[..., None], SO[idx], ST[idx])
    mc, mr = c - R(5.55), r - R(8.5); mw, mh = R(1.5), R(1.1)
    mat = (mc >= 0) & (mc < mw) & (mr >= 0) & (mr < mh)
    edge = mat & ((mc < 8) | (mc >= mw - 8) | (mr < 8) | (mr >= mh - 8)); inner = mat & ~edge
    rgb = np.where(mat[..., None], hx('#8f2a20'), rgb); rgb = np.where((inner & ((mc // 6) % 2 == 0))[..., None], hx('#a8382c'), rgb)
    dia = inner & ((np.abs(mc - mw // 2) + np.abs(mr - mh // 2)) < 14); rgb = np.where(dia[..., None], hx('#e6c15a'), rgb)
    rgb = np.where((inner & ((np.abs(mc - mw // 2) + np.abs(mr - mh // 2)) < 9))[..., None], hx('#8f2a20'), rgb)
    rgb = np.where(edge[..., None], hx('#b8892e'), rgb); rgb = np.where((mat & ((mc < 3) | (mr < 3)))[..., None], hx('#e6c15a'), rgb)
    rgb = np.where((edge & ((mc + mr) // 4 % 3 == 0) & (mc >= 3) & (mr >= 3))[..., None], hx('#7a5a1e'), rgb)
    sun = (c >= R(5.5)) & (c < R(7.0)) & (r >= R(8.0) + (c - R(5.5)) // 3)
    rgb = np.where(sun[..., None], np.minimum(255, rgb * 1.14 + 6), rgb)
    return rgb
def ground_tex(c, r):
    k = hsh(c // 16, r // 4) % 31; idx = np.zeros((H, W), np.int64); idx[k == 0] = 1; idx[k == 1] = 2; idx[(hsh(c // 5, r // 3) % 211 == 0)] = 4
    rgb = GR[idx]
    if SCENE == 'out':   # 門前的石板街
        road = (r >= R(11.6) + ((hsh(c // 64, c * 0) % 3) - 1) * 6) & (r < R(15.2))
        road = road | ((c >= R(6.9)) & (c < R(8.6)) & (r >= R(15.0)) & (r < R(17.2)))
        ri, _, _, _ = slabs(c, r, 96, 64); rgb = np.where(road[..., None], RD[ri], rgb)
        cf = c / float(U); rf = r / float(U); curb = ((r >= R(17.1)) & (r < R(RA))) | ((r >= R(RB)) & (r < R(RB + 0.3)))
        gp = ~road & ~curb & (vnoise(cf * 1.1, rf * 1.1, 21) + 0.3 * vnoise(cf * 4, rf * 4, 22) > 0.74)
        rgb = np.where(gp[..., None], rgb * 0.60 + hx('#6f7a48') * 0.40, rgb)
        rgb = np.where((gp & (hsh(c // 3, r // 5) % 9 == 0))[..., None], hx('#8a9a5c'), rgb); rgb = np.where((gp & (hsh(c // 3 + 7, r // 5) % 11 == 0))[..., None], hx('#566638'), rgb)
        rut = road & (rf < 15.0) & ((np.abs(rf - 12.75 - 0.05 * np.sin(cf * 1.1)) < 0.032) | (np.abs(rf - 13.5 - 0.05 * np.sin(cf * 1.1 + 1)) < 0.032))
        rgb = np.where(rut[..., None], rgb * 0.80, rgb)
        wear = road & (np.sqrt((cf - 6.25) ** 2 + ((rf - 11.7) * 1.4) ** 2) < 1.5) & (hsh(c // 2, r // 2) % 3 != 0); rgb = np.where(wear[..., None], rgb * 0.93, rgb)
        cs_ = ST[hsh(c // 44, r * 0) % 3]; cs_ = np.where((c % 44 < 2)[..., None], ST[3], cs_); rgb = np.where(curb[..., None], cs_, rgb)
        LF = np.array([hx(x) for x in ['#c8a040', '#b07030', '#8a6a30', '#a8a050']]); lh = hsh(c // 5, r // 5)
        for tc_, tr_ in ((-2.6, 12.9), (5.0, 21.3)):
            d_ = np.sqrt((cf - tc_) ** 2 + (rf - tr_) ** 2); n_ = np.where(d_ < 1.3, 6, np.where(d_ < 2.4, 15, np.where(d_ < 3.4, 44, 0)))
            lf = (n_ > 0) & (lh % np.maximum(n_, 1) == 0) & (c % 5 < 3) & (r % 5 < 3) & ~curb; rgb = np.where(lf[..., None], LF[(lh // 64) % 4], rgb)
    else:
        pc = c - R(5.4); pr = r - R(10.6); inp = (pc >= 0) & (pc < R(1.7)) & (pr >= 0)
        ri, _, _, _ = slabs(pc, pr, 54, 44); rgb = np.where(inp[..., None], RD[ri], rgb)
    return rgb

AXE = spr(['..hHHHw...', '.hHHHHWmm.', 'hHHHHHWhhm', 'hHHHHHWhhm', 'mhHHHHWhm.', '.mhhHHWm..', '..mmhhW...', '......W...', '......w...', '......W...', '......w...', '......W...', '......w...', '......W...', '......w...', '......W...', '......k...'], SW, True)
HAMR = spr(['mhHHHHhd', 'mhhhhhmd', 'mmmmmmdd', '...W....', '...w....', '...W....', '...w....', '...W....', '...w....', '...W....', '...w....', '...W....', '...k....'], SW, True)
TONG = spr(['m..m', 'm..m', 'm..m', '.mm.', '.hh.', '.mm.', 'm..m', 'm..m', 'm..m', 'm..m', 'h..h'], SW, True)
GRIND = spr(['...hhhhh...', '..hHHHHmh..', '.hHHhhHHmm.', '.hHhkkhHmm.', '.hHhkkhmmm.', '.hHHhhmmmm.', 'w.hmmmmmm.w', 'W..mmmmm..W', 'WWWWWWWWWWW', 'W.........w', 'W.........w', 'k.........k'], SW, True)

ground(ground_tex)
if SCENE == 'out': water(RA, RB, WZ)

if SCENE == 'in':
    # --- 牆 ---
    wN = wall_img(416, '#c4b79c', '#a89c84', '#d6cab0', ['#6b4a30', '#8a5e3c', '#3a2619'], 3)
    bx = 16 + 131; rect(wN, bx - 2, 18, bx + 108, 68, '#33211a'); wN[20:66, bx:bx + 106] = planks(106, 46, WOOD_D, 12, False, None, 2)
    rect(wN, bx, 22, bx + 106, 25, '#8a5e3c'); rect(wN, bx, 25, bx + 106, 26, '#2c1c14')
    for i in range(8): rect(wN, bx + 7 + i * 13, 21, bx + 9 + i * 13, 27, '#b4b4be')
    hang_blade(wN, bx + 5, 26, 28, 1); hang_blade(wN, bx + 19, 26, 30, 0, 5, '#3a5066'); stamp(wN, bx + 27, 27, AXE); hang_blade(wN, bx + 45, 26, 26, 1, 6)
    stamp(wN, bx + 55, 28, HAMR); hang_blade(wN, bx + 72, 26, 30, 0, 4, '#2f5a45'); hang_blade(wN, bx + 84, 26, 16, 0, 4); stamp(wN, bx + 93, 28, TONG)
    stamp(wN, 16 + 112, 30, SCONCE); stamp(wN, 16 + 368, 30, SCONCE)
    paper(wN, 16 + 344, 24, '百煉')
    wW = wall_img(336, '#9f947d', '#877d6a', '#b0a58e', ['#523621', '#6b4a30', '#2c1c14'], 7)
    lattice(wW, 250, 26, 48, 32)
    rect(wW, 140, 30, 224, 33, '#6b4a30'); rect(wW, 140, 33, 224, 34, '#2c1c14')
    stamp(wW, 146, 32, HAMR); stamp(wW, 166, 32, TONG); stamp(wW, 180, 31, AXE); stamp(wW, 204, 32, TONG)
    stamp(wW, 12, 28, spr(['.kk.kk.', 'k.bbb.k', '.bBBBb.', '.bBBBb.', '.bBBBb.', '.bBBBb.', '.bBBbb.', '.bbbbb.', '..bbb..'], {'k': '#33211a', 'b': '#7c5335', 'B': '#a67a50'}, True))
    paper(wW, 108, 24, '成器')
    KWR = room(12, 10, ('s', 5.4, 7.1), wN, wW, floor_tex)
    # --- 爐 ---
    fS = bricks(90, 28, BR, '#3e2a22', 14, 6, 1)
    stamp(fS, 30, 5, spr(['...kkkkkkkkk...', '.kkkoofffookkk.', 'kkkofFFFFFfokkk', 'kkoffFFFFFffokk', 'kkoofFFFFFfookk', 'kkkooofffoookkk', 'kkkkkkoookkkkkk', 'kkkkkkkkkkkkkkk'], {'k': '#241a16', 'o': '#c2443a', 'f': '#f6b03a', 'F': '#fff0a0'}, True, False))
    def forge_top(c, r):
        a = c - R(0.5); b = r - R(0.1); w = R(2.8); d = R(1.8); rim = (a < 10) | (a >= w - 10) | (b >= d - 10) | (b < 10)
        k = hsh(a // 6, b // 6) % 9; dist = np.abs(a - w / 2) / (w / 2.0) + np.abs(b - R(1.15)) / 56.0
        rgb = np.zeros((H, W, 3), np.float32); rgb[:] = hx('#2a2220'); rgb[k == 8] = hx('#3c3230'); rgb[k == 7] = hx('#1c1614')
        rgb[(k < 5) & (dist < 1.15)] = hx('#a8332a'); rgb[(k < 4) & (dist < 1.0)] = hx('#e0621e'); rgb[(k < 2) & (dist < 0.85)] = hx('#f6b03a'); rgb[(k == 0) & (dist < 0.6)] = hx('#fff0a0')
        rgb[rim] = hx('#8a8378'); rgb[rim & (((a // 20) + (b // 20)) % 2 == 0)] = hx('#7d776b'); rgb[rim & ((a < 3) | (b < 3))] = hx('#a59a84'); rgb[((a == w - 11) | (b == d - 11)) & ~rim] = hx('#1c1614')
        return rgb
    box(0.5, 3.3, 0.1, 1.9, 0, 28, forge_top, fS, bricks(58, 28, BR_D, '#2e201a', 14, 6, 2))
    chS = bricks(64, 80, BR_D, '#2e201a', 14, 6, 4); chS[52:80] *= 0.72; chS[40:52] *= 0.86
    box(0.9, 2.9, 0.1, 0.8, 28, 108, hx('#6e4a3e'), chS, bricks(22, 80, ['#3f2c26', '#382722'], '#231813', 14, 6, 5), shadow=False)
    hS = bricks(84, 18, ['#5e4038', '#553a32', '#684840'], '#2e201a', 14, 6, 6); rect(hS, 0, 15, 84, 18, '#241a16'); rect(hS, 0, 0, 84, 2, '#7a584c')
    box(0.6, 3.2, 0.1, 1.35, 60, 78, hx('#7a584c'), hS, bricks(40, 18, ['#402c26', '#392721'], '#231813', 14, 6, 7), shadow=False)
    FL = {'y': '#e0621e', 'Y': '#f6b03a', 'W': '#fff0a0', 'o': '#a8332a'}
    sprite(spr(['....y....', '...yy....', '...yYy...', '..yYYy.y.', '..yYWYyy.', '.oyYWWYy.', '.oYWWWYyo', 'ooYWWWYYo', '.oyYWWYyo', '..oyYYyo.'], FL, True, False), 1.9, 1.35, 28)
    sprite(spr(['..y..', '.yYy.', 'oYWYo', '.oYo.'], FL, True, False), 1.3, 1.5, 28); sprite(spr(['.y.', 'yYy', 'oYo'], FL, True, False), 2.55, 1.45, 28)
    # 風箱
    bS = img(26, 20, '#5c3d28')
    for x in range(0, 26, 4): rect(bS, x, 2, x + 2, 18, '#8a5e3c'); rect(bS, x, 2, x + 1, 18, '#a67a50')
    rect(bS, 0, 0, 26, 2, '#b98a5a'); rect(bS, 0, 18, 26, 20, '#33211a')
    box(3.45, 4.25, 0.3, 1.5, 0, 20, plank_top(3.45, 0.3, False, pw=12), bS, planks(38, 20, WOOD_E, 8, True, '#6b4a30'))
    sprite(spr(['hm', 'hm', 'hm', 'hm', 'hm', 'hm', 'kk'], SW, True), 3.85, 1.55, 12, outline=True)
    # 煤箱
    def coal_top(c, r):
        a = c - R(0.15); b = r - R(2.15); rim = (a < 6) | (b < 6) | (a >= R(0.9) - 6) | (b >= R(0.8) - 6)
        k = hsh(a // 5, b // 5) % 6; rgb = np.zeros((H, W, 3), np.float32); rgb[:] = hx('#26232a'); rgb[k == 0] = hx('#4c4c56'); rgb[k == 1] = hx('#1a181c'); rgb[k == 2] = hx('#33303a'); rgb[rim] = hx('#a67a50'); rgb[rim & ((a < 2) | (b < 2))] = hx('#d2a878'); return rgb
    box(0.15, 1.05, 2.15, 2.95, 0, 14, coal_top, planks(29, 14, WOOD, 7, False, '#b98a5a'), planks(26, 14, WOOD_E, 7, False, '#6b4a30'))
    sprite(icon('pickaxe'), 1.15, 3.0, 0, dy=2)
    # 淬火桶、砧
    cyl(1.75, 3.3, 28, 18, BARREL[0], WATER, hoops=[4, 14])
    cyl(2.95, 3.6, 24, 10, ['#b08458', '#946845', '#7c5335', '#5c3d28', '#4b311f'], ['#c79a68', '#e0b888', '#8a5e3c'], staves=False)
    STEEL = dict(SW)
    sprite(spr(['...hhhhhhhhhhhhhhh..', '.hHHHHHHHHHHHHHHHHh.', 'hHHHHHHHHHHHHHHHHmmd', '.mmmmmmmmmmmmmmmddd.', '...ddmmmmmmmmdddd...', '......mmmmmddd......', '......hmmmmddd......', '.....hmmmmmmddd.....', '....hmmmmmmmmdddd...', '....mmmmmmmmmdddd...'], STEEL, True), 2.95, 3.6, 12, outline=True, dy=4, bias=8)
    sprite(spr(['HHHHHHH', 'ohhhhho'], {'H': '#fff0a0', 'h': '#f6b03a', 'o': '#e0621e'}, True, False), 2.9, 3.6, 32, dy=6, dx=-2, bias=12)
    # 工作檯
    box(0.1, 1.15, 3.5, 6.1, 0, 24, plank_top(0.1, 3.5, False), planks(34, 24, WOOD, 9, True, '#b98a5a'), planks(83, 24, WOOD_E, 10, True, '#6b4a30'))
    for i, (n, rr) in enumerate((('w_hammer', 4.0), ('pig_iron', 4.6), ('bog_iron', 5.1), ('w_blade', 5.7))): sprite(icon(n), 0.62, rr, 24, dy=5)
    # 貨架
    GA = ['h_helm', 'c_mail', 'o_ironshield', 'g_iron', 'b_ironboots', 'h_cap', 'c_leather', 'o_shield', 'belt_wide', 'b_boots', 'w_bow', 'o_dagger', 'trap', 'belt', 'g_cloth']
    GB = ['ore_fe', 'ore_cu', 'pig_iron', 'bog_iron', 'wood_hard', 'hide', 'sinew', 'veg_oil', 'tinder', 'ore_xs', 'silver_sand', 'wood', 'meteor', 'hide_fine', 'salt']
    shelf(7.7, 10.5, 0.08, 0.72, GA, slats=True); shelf(0.08, 0.72, 6.55, 9.35, GB, 'e', slats=True)
    # 長槍架
    box(4.3, 6.9, 0.12, 0.5, 0, 10, WT, planks(83, 10, WOOD, 9, True, '#b98a5a'), hx('#523621'))
    SPEAR = spr(['.H.', 'hHm', 'hHm', '.h.', 'rRr', '.r.'] + ['.w.', '.W.'] * 13, SW, True, False); HALB = spr(['.H..', 'hHHm', 'hHm.', '.h..', '.g..'] + ['.w..', '.W..'] * 12, SW, True, False)
    for i, cx in enumerate((4.6, 5.1, 5.6, 6.1, 6.6)): sprite(SPEAR if i % 2 == 0 else HALB, cx, 0.32, 10)
    # 展示檯
    cloth_table(4.4, 6.7, 3.1, 4.3)
    for n, cc, rr in (('w_saber', 4.85, 3.7), ('w_blade', 5.4, 3.7), ('w_axe', 5.95, 3.7), ('h_helm', 6.4, 3.7)): sprite(icon(n), cc, rr, 16, dy=6)
    # 櫃檯
    counter(7.4, 10.9, 5.8, 6.7, h=24)
    sprite(CANDLE, 7.75, 6.25, 24, dy=2); sprite(ABACUS, 8.6, 6.3, 24, dy=3)
    sprite(icon('scroll'), 9.5, 6.3, 24, dy=5); sprite(icon('o_dagger'), 10.1, 6.3, 24, dy=5); sprite(icon('bag'), 10.6, 6.2, 24, dy=5)
    # 東南角
    crate(10.9, 8.9, 0.9, 22, 0, 1); crate(10.0, 9.1, 0.75, 16, 0, 2); crate(11.0, 9.0, 0.6, 14, 22, 3)
    cyl(11.3, 8.3, 28, 22, *BARREL, hoops=[4, 17])
    for cc, rr in ((11.35, 7.3), (10.75, 7.55)): sprite(SACK, cc, rr, 0, outline=True); blob_shadow(cc, rr, 12, 4)
    sprite(GRIND, 3.9, 8.55, 0, outline=True); blob_shadow(3.9, 8.55, 14, 6)
    box(8.6, 9.15, 4.75, 5.3, 0, 10, hx('#b98a5a'), planks(18, 10, WOOD, 6), hx('#523621'))
    cyl(1.9, 9.35, 20, 12, BARREL[0], WATER, hoops=[2, 10])
    sprite(spr(['.w', '.W', '.w', '.W', '.w', '.W', '.w', '.W', '.w', '.W', '.w', 'yY', 'yY', 'yYy', 'yYy'], {'w': '#7c5335', 'W': '#a67a50', 'y': '#b8892e', 'Y': '#e6c15a'}, True), 1.2, 9.75, 0, outline=True)
    sprite(spr(['...hHHh...', '..hHHHHm..', '..hHggHm..', '...mwwm...', '.uUUwwUUu.', 'uUUUUUUUuu', 'uUgUUUUguu', '.uUUUUUuu.', '.uUgGgGuu.', '.uUUUUUuu.', '..uuuuuu..', '....ww....', '....ww....', '...wWWw...', '..kkkkkk..'], dict(SW, u='#3a5066', U='#6c8aa6'), True), 11.3, 0.75, 0, outline=True); blob_shadow(11.3, 0.75, 12, 4)
    walk_check((6.25, 10.9), {'櫃檯': (9.0, 7.15), '展示檯': (5.5, 4.75), '鐵砧': (3.3, 4.4), '工作檯': (1.6, 4.8), '北牆貨架': (9.0, 1.15), '西牆貨架': (1.15, 8.0), '爐前': (2.0, 2.5)})
    # 人
    if LAMP: hand_lantern(*mover(HPATH or [(6.3, 9.75), (6.3, 8.75), (6.3, 7.75), (6.3, 7.75), (6.3, 8.75), (6.3, 9.75)], (6.45, 7.75)))
    sprite(DOG, 7.9, 8.9, 0); blob_shadow(7.9, 8.9, 12, 4)
    # 屋外
    box(9.75, 9.95, 11.3, 11.5, 0, 60, hx('#523621'), hx('#523621'), hx('#33211a')); EMIS.add(sprite(LANTERN, 9.5, 11.4, 30, outline=True))
    tufts([(1.0, 12.2), (9.6, 11.9), (10.8, 12.6), (-1.5, 6.0), (13.6, 4.2), (13.2, 9.4), (-1.2, 11.0), (3.0, 12.6)])
    NL = [(1.9, 1.7, 46, (1.0, 0.6, 0.26), 11.0, 2.6, 'day'), (3.6, 0.4, 62, (1.0, 0.75, 0.4), 4.6, 1.5), (11.6, 0.4, 62, (1.0, 0.75, 0.4), 4.6, 1.5), (7.75, 6.3, 38, (1.0, 0.8, 0.45), 4.2, 1.5), (9.5, 11.5, 40, (1.0, 0.42, 0.25), 3.6, 1.1)]

    KW = dict(KWR, fire_box=(-1, 3.6, -1, 2.2))
# =====================================================================
else:
    # 屋頂（藍瓦）：十格深的屋子不蓋一整片，拆成前後兩進（勾連搭），山牆是 M 形。RF＝前進、RH2＝後進；ZR＝屋脊高
    WH = 108; RH2 = gable_roof(-0.5, 12.5, -0.5, 5.0, WH, 'blue', moss=23); RF = gable_roof(-0.5, 12.5, 5.0, 10.5, WH, 'blue', moss=23); ZR = RF['zr']; roofz = lambda r: np.maximum(RF['z'](r), RH2['z'](r))
    # --- 正面（南牆） ---
    fw = 416; F = wall_img(fw, '#cbbfa5', '#ab9f87', '#dbd0b7', ['#6b4a30', '#8a5e3c', '#3a2619'], 9, WH)
    F[26:38] *= 0.78; F[38:44] *= 0.9                                       # 簷下的影
    dx0 = int((5.4 + 0.5) * 32); dw = 54; DT = 50                           # 門（DT＝門楣那一列）
    doorway(F, dx0, dw, DT)
    rect(F, dx0 + 14, WH - 24, dx0 + 40, WH - 6, '#7a3a1c'); rect(F, dx0 + 19, WH - 20, dx0 + 35, WH - 6, '#c2443a'); rect(F, dx0 + 23, WH - 15, dx0 + 31, WH - 6, '#f6b03a'); rect(F, dx0 + 25, WH - 11, dx0 + 29, WH - 6, '#fff0a0')      # 門裡看得到的爐火
    plaque(F, dx0 - 10, 27, '石記鐵鋪')
    paper(F, dx0 - 34, 31, '千錘成器'); paper(F, dx0 + dw + 14, 31, '百煉為鋼')
    lattice(F, 46, 48, 62, 32); lattice(F, 306, 48, 62, 32)
    # --- 東牆（山牆） ---
    ew = 352; E = img(ew, int(ZR), '#9f947d'); eh = int(ZR)
    plaster(E, 0, 0, ew, eh - 18, '#9f947d', '#877d6a', '#b0a58e', 4); E[eh - 18:eh] = bricks(ew, 18, ['#5e584f', '#565048', '#666056'], '#36322e', 16, 6, 3)
    for x in (0, 110, 172, 234, 343): rect(E, x, 0, x + 9, eh - 18, '#523621'); rect(E, x, 0, x + 2, eh - 18, '#6b4a30')
    rect(E, 0, eh - WH, ew, eh - WH + 8, '#523621'); rect(E, 0, eh - WH, ew, eh - WH + 2, '#6b4a30'); lattice(E, 40, eh - 60, 44, 28, '#6f8794', '#9db2bc'); lattice(E, 262, eh - 60, 44, 28, '#6f8794', '#9db2bc')
    rect(E, 163, eh - 150, 189, eh - 126, '#33211a'); rect(E, 166, eh - 147, 186, eh - 129, '#17110d'); rect(E, 175, eh - 147, 177, eh - 129, '#33211a')
    bid = newid(False)
    top(-0.5, 12.5, -0.5, 10.5, WH, hx('#3a302a'), bid); south(-0.5, 12.5, 10.5, 0, WH, F, bid)
    east(12.5, -0.5, 10.5, 0, int(ZR), E, bid, clip=lambda r, z: z <= roofz(r) - 1)
    # 氣樓：後進屋脊上架高的一小段屋頂，打鐵的熱氣從兩側的百葉出去
    GZ = int(RH2['zr']); gs = img(128, 22, '#3a2619')
    for y in (4, 9, 14, 19): rect(gs, 3, y, 125, y + 2, '#17110d')
    for x in (0, 62, 125): rect(gs, x, 0, x + 3, 22, '#6b4a30')
    go = box(5.0, 9.0, 1.65, 2.85, GZ - 6, GZ + 16, hx('#3a302a'), gs, hx('#33211a'), outline=False, shadow=False); RG = gable_roof(5.0, 9.0, 1.65, 2.85, GZ + 16, 'blue', moss=23)
    east(9.0, 1.65, 2.85, GZ + 16, int(RG['zr']) + 1, hx('#33211a'), go, clip=lambda r, z: z <= RG['z'](r) - 1)
    # 東側的煤棚：靠著山牆搭出去的單坡頂，底下堆煤和炭簍
    cid = newid(False); cz = lambda c: 70 - 12 * (c - 12.5)
    slope(0.6, 4.9, 12.5, 14.7, 70, 12, roof_tiles('grey', 12.5, True, 17), cid, True, ns=True); east(14.7, 0.6, 4.9, int(cz(14.7)) - 6, int(cz(14.7)), eave_img('grey', 142), cid)
    south(12.5, 14.7, 4.9, 0, 72, hx('#3a2619'), cid, clip=lambda c, z: (z <= cz(c)) & (z > cz(c) - 5))
    for rr in (0.75, 4.55): box(14.25, 14.43, rr, rr + 0.18, 0, 44, hx('#8a5e3c'), hx('#7c5335'), hx('#523621'))
    for i, (a, b, h) in enumerate(((0.9, 2.6, 16), (1.3, 2.3, 24), (2.7, 3.4, 10))): box(12.75, 14.0 - 0.2 * i, a, b, 0, h, hx('#2a2622'), hx('#221e1a'), hx('#17110d'), outline=False)
    cyl(13.5, 4.0, 22, 14, ['#8a7a52', '#74663f', '#6a5c40', '#4a3f2a', '#3a3020'], ['#17110d', '#2a2622', '#221e1a'], None, 0, False)
    # 煙囪與煙
    ch = bricks(64, 60, BR_D, '#2e201a', 14, 6, 4); ch[:8] *= 0.7
    box(0.9, 2.9, 0.1, 0.8, 116, 176, hx('#3a2a26'), ch, bricks(22, 60, ['#3f2c26', '#382722'], '#231813', 14, 6, 5), shadow=False, outline=False)
    smoke(1.9, 0.45, 180)
    # --- 門前 ---
    top(5.2, 7.4, 10.5, 11.1, 4, hx('#a39b88'), fid); south(5.2, 7.4, 11.1, 0, 4, hx('#7d7565'), fid); east(7.4, 10.5, 11.1, 0, 4, hx('#5e574a'), fid)
    for cc in (4.75, 7.85): hang_lantern(cc, 10.95)
    banner(9.3, 10.8, 66, '鐵器')      # 簷下掛的幌子
    # 兵器架、長凳、水桶、柴堆
    box(10.2, 12.0, 10.7, 11.0, 0, 10, WT, planks(58, 10, WOOD, 9, True, '#b98a5a'), hx('#523621'))
    SPEAR = spr(['.H.', 'hHm', 'hHm', '.h.', 'rRr', '.r.'] + ['.w.', '.W.'] * 13, SW, True, False)
    for cx in (10.45, 10.85, 11.25, 11.65): sprite(SPEAR, cx, 10.85, 10)
    bench(1.0, 2.6, 10.75, 11.15)
    sprite(icon('h_straw'), 1.5, 10.95, 12, dy=5); sprite(icon('waterskin'), 2.15, 10.95, 12, dy=5)
    cyl(3.4, 11.0, 28, 22, *BARREL, hoops=[4, 17]); cyl(4.05, 11.25, 20, 12, BARREL[0], WATER, hoops=[2, 10])
    woodpile(-0.3, 1.3, 10.75, 11.25)
    sprite(GRIND, 8.6, 11.3, 0, outline=True); blob_shadow(8.6, 11.3, 14, 6)
    # --- 對街的小攤 ---
    sc0, sr0 = 2.6, 15.5
    stS = planks(64, 16, WOOD, 9, True, '#b98a5a'); box(sc0, sc0 + 2.0, sr0, sr0 + 0.9, 0, 16, plank_top(sc0, sr0, True, pw=10), stS, planks(29, 16, WOOD_E, 8, True, '#6b4a30'))
    for n, cc in (('bread', 0.3), ('meat', 0.75), ('tea', 1.2), ('wine', 1.65)): sprite(icon(n), sc0 + cc, sr0 + 0.45, 16, dy=5)
    for cc, rr in ((sc0, sr0), (sc0 + 1.9, sr0), (sc0, sr0 + 0.8), (sc0 + 1.9, sr0 + 0.8)): box(cc, cc + 0.1, rr, rr + 0.1, 16, 50, hx('#8a5e3c'), hx('#7c5335'), hx('#523621'), shadow=False)
    def awn(c, r): a = (c - R(sc0 - 0.15)) // 12 % 2 == 0; return np.where(a[..., None], hx('#c2443a'), hx('#e8dcc0'))
    aw = img(74, 6, '#a8382c')
    for x in range(0, 74, 12): rect(aw, x + 6, 0, x + 12, 6, '#cfc2a4')
    for x in range(0, 74, 6): rect(aw, x + 2, 4, x + 4, 6, '#3a2619')
    box(sc0 - 0.15, sc0 + 2.15, sr0 - 0.15, sr0 + 1.05, 50, 56, awn, aw, hx('#7a2e24'), shadow=False)
    # --- 樹（畫面左側）、草 ---
    tree(-2.6, 12.9)
    tufts([(-1.0, 11.6), (0.2, 16.4), (6.2, 16.6), (9.8, 15.9), (13.6, 12.0), (14.6, 9.0), (-3.4, 15.6), (11.8, 16.6)])
    # 石拱橋
    bo = newid(True); zt_ = lambda r: np.where(np.abs(r - 18.9) < 0.6, 9, np.where(np.abs(r - 18.9) < 1.2, 7, 4)); za_ = lambda r: -15 + 15 * np.sqrt(np.clip(1 - ((r - 18.9) / 1.25) ** 2, 0, 1))
    def deck(c, r): return np.where(((c % 22 < 2) | (r % 14 < 2))[..., None], ST[3], ST[hsh(c // 22, r // 14) % 3])
    for r0, r1, z in ((17.1, 17.7, 4), (17.7, 18.3, 7), (18.3, 19.5, 9), (19.5, 20.1, 7), (20.1, 20.7, 4)): top(7.0, 8.5, r0, r1, z, deck, bo)
    for r1, z0, z1 in ((19.5, 7, 9), (20.1, 4, 7), (20.7, 0, 4)): south(7.0, 8.5, r1, z0, z1, hx('#6a645a'), bo)
    east(8.5, 17.1, 20.7, -15, 11, bricks(116, 26, ['#7d776b', '#878073', '#726c61'], '#4c4740', 12, 5, 7), bo, clip=lambda r, z: (z <= zt_(r)) & (z >= za_(r)))
    BOXES.append((7.0, 8.5, 17.1, 20.7, 8))
    for cc, rr in ((7.0, 17.1), (8.38, 17.1), (7.0, 20.58), (8.38, 20.58)): box(cc, cc + 0.12, rr, rr + 0.12, 4, 13, hx('#a39b88'), hx('#7d776b'), hx('#5b5650'))
    # 洗衣的石階、洗衣婦、木盆
    for r0, z1 in ((17.4, -4), (17.8, -9), (18.2, -13)): box(2.6, 4.2, r0, r0 + 0.4, -15, z1, hx('#8f887b'), hx('#6a645a'), hx('#514c45'))
    sprite(spr(['.bBBBBb.', 'bWWwWWwb', 'bBBBBBBd', '.bbbbdd.'], {'b': '#8a5e3c', 'B': '#b98a5a', 'd': '#523621', 'W': '#e8e0cc', 'w': '#b8c4cc'}, True), 3.75, 18.05, -9)
    # 小船（會隨水起伏）
    bz = int(round(np.sin(PH) * 1.3)) if ANIM else 0
    def boat_top(c, r):
        ins = (c > R(4.86)) & (c < R(6.54)) & (r > R(18.52)) & (r < R(19.18)); return np.where(ins[..., None], np.where((c % 12 < 2)[..., None], hx('#2a1c12'), hx('#4a3220')), hx('#a67a50'))
    box(4.7, 6.7, 18.4, 19.3, -15, -6 + bz, boat_top, hx('#7c5335'), hx('#523621'))
    box(5.35, 6.2, 18.4, 19.3, -6 + bz, 7 + bz, lambda c, r: np.where(((c // 4) % 2 == 0)[..., None], hx('#8a7a52'), hx('#74663f')), hx('#5f5236'), hx('#463c2a'), shadow=False)
    box(5.6, 5.72, 17.2, 17.32, 0, 12, hx('#8a5e3c'), hx('#7c5335'), hx('#523621'))
    # 對岸的柳樹、岸邊雜草
    tree(5.0, 21.3, 'willow', 1.8, 1.3)
    tufts([(-0.3, 10.62), (0.55, 10.62), (2.95, 10.62), (8.3, 10.62), (9.1, 10.62), (12.3, 10.62), (12.62, 0.8), (12.62, 2.6), (12.62, 4.4), (12.62, 6.1), (12.62, 8.0), (12.62, 9.7),
           (-1.5, 17.0), (0.3, 17.05), (1.9, 17.0), (5.0, 17.05), (6.4, 17.0), (9.3, 17.05), (11.0, 17.0), (12.8, 17.05), (3.4, 20.6), (4.6, 20.55), (6.3, 20.6), (9.0, 20.55)])
    flag(-0.75, 11.45)      # 旗（隨風飄）
    # 攤子旁的蒸籠和熱氣
    box(sc0 + 2.35, sc0 + 2.95, sr0 + 0.05, sr0 + 0.65, 0, 13, hx('#8f887b'), hx('#6a645a'), hx('#514c45'))
    sprite(spr(['.cCCCCc.', 'cBBBBBBc', 'bCCCCCCb', 'cBBBBBBc', 'bCCCCCCb', '.bbbbbb.'], {'c': '#c4a860', 'C': '#e0c888', 'B': '#d2b670', 'b': '#8a7038'}, True), sc0 + 2.65, sr0 + 0.35, 13, dy=4)
    steam(sc0 + 2.65, sr0 + 0.35, 30, 4, 30)
    # 晾衣竿
    for cc in (9.6, 12.0): box(cc - 0.04, cc + 0.04, 16.26, 16.34, 0, 46, hx('#8a5e3c'), hx('#7c5335'), hx('#523621'))
    box(9.6, 12.0, 16.28, 16.32, 43, 44, hx('#3a2619'), hx('#3a2619'), hx('#3a2619'), outline=False, shadow=False)
    def cloth(shape, cs):
        a = np.full((len(shape), max(len(x) for x in shape)), -1, np.int64)
        for j, rw in enumerate(shape):
            for i, ch in enumerate(rw):
                if ch != '.': a[j, i] = pk(cs[1] if i < 2 or ch == 'L' else (cs[2] if (ch == 'D' or i >= len(rw.rstrip('.')) - 2) else cs[0]))
        return a
    CL = [(['XXXXXXXXXXXXXXXXXXXX'] * 5 + ['....XXXXXXXXXXXX....'] * 15 + ['....DDDDDDDDDDDD....'], ('#5a7a9c', '#7ea2be', '#3a5270')),
          (['XXXXXXXXXXXXXXXX'] * 21 + ['DDDDDDDDDDDDDDDD'], ('#e0d8c4', '#f4eee0', '#b8ae98')),
          (['XXXXXXXXXXXXXX'] * 5 + ['XXXXXX..XXXXXX'] * 15 + ['DDDDDD..DDDDDD'], ('#8a6a4a', '#a88660', '#644a32')),
          (['XXXXXXXXXXXX'] * 12 + ['DDDDDDDDDDDD'], ('#c4788c', '#e0a0b0', '#96546a'))]
    for i, (cc, (shp, cs)) in enumerate(zip((9.95, 10.55, 11.1, 11.62), CL)): a = sway(cloth(shp, cs), 1.6, i * 1.9, 2, True); sprite(a, cc, 16.3, 42 - a.shape[0], outline=True, bias=1.0)
    # 水井、木桶、麻袋、木箱、桌凳
    cyl(0.6, 16.3, 30, 12, ['#a39b88', '#878073', '#7d776b', '#625c53', '#4c4740'], ['#1f2a35', '#33485c', '#4c4740'], None, 0, False)
    for cc in (0.1, 1.02): box(cc, cc + 0.08, 16.26, 16.34, 0, 40, hx('#8a5e3c'), hx('#7c5335'), hx('#523621'))
    box(0.1, 1.1, 16.27, 16.33, 38, 42, hx('#8a5e3c'), hx('#7c5335'), hx('#523621'), shadow=False)
    cyl(1.45, 16.6, 12, 8, BARREL[0], WATER, hoops=[2])
    sprite(SACK, 5.05, 16.75, 0); sprite(SACK, 5.5, 16.9, 0); crate(8.95, 15.45, 0.55, 14, 0, 3); crate(9.1, 15.55, 0.4, 10, 14, 5); cyl(9.75, 15.75, 20, 16, *BARREL, hoops=[3, 12])
    box(5.5, 6.1, 15.55, 16.15, 8, 12, plank_top(5.5, 15.55, True, pw=8), hx('#7c5335'), hx('#523621')); box(5.72, 5.88, 15.77, 15.93, 0, 8, hx('#7c5335'), hx('#6b4a30'), hx('#3a2619'), outline=False)
    sprite(icon('tea'), 5.8, 15.85, 12, dy=5)
    for cc, rr in ((5.12, 15.75), (6.3, 15.8)): box(cc, cc + 0.24, rr, rr + 0.24, 0, 7, hx('#a67a50'), hx('#7c5335'), hx('#523621'))
    # 雞（會低頭啄地）
    CK = {'W': '#f0e9d6', 'w': '#c9c0aa', 'r': '#c2443a', 'o': '#e09030', 'y': '#b8892e', 'e': '#1d1a16', 'B': '#8a5e3c', 'b': '#6b4a30'}
    CA = ['......rr.', '......WWo', 'w.....We.', 'ww...WWW.', 'wWWWWWWW.', '.wWWWWW..', '..wWWW...', '...y.y...']
    CB = ['.........', '.........', 'w........', 'ww..WWWr.', 'wWWWWWWWr', '.wWWWWWeW', '..wWWW.Wo', '...y.y...']
    for i, (cc, rr, fl, br) in enumerate(((1.75, 16.95, False, False), (2.35, 16.7, True, True), (-0.35, 16.9, False, True), (6.75, 16.6, True, False))):
        rows = CB if ((FR + i * 5) // 3) % 4 == 0 else CA
        if br: rows = [x.replace('W', 'B').replace('w', 'b') for x in rows]
        sprite(spr(rows, CK, True), cc, rr, 0, flip=fl); blob_shadow(cc, rr, 9, 3, 8)
    walk_check((6.3, 12.5), {'大門': (6.3, 11.45), '小攤': (3.6, 15.05), '橋對岸': (7.75, 21.4), '水井': (0.6, 15.2)}, block=[(-0.5, 12.5, -0.5, 10.5), (-99, 99, RA, RB)], free=[(7.05, 8.45, 16.7, 21.0)])
    # --- 提燈的人走的路線、狗 ---
    if LAMP: hand_lantern(*mover(HPATH or ([(1.25 + k, 12.0) for k in range(7)] + [(6.25 - k, 12.0) for k in range(5)]), (6.35, 11.75)))
    KP = [(4.2, 14.2), (5.2, 14.2), (6.2, 14.2), (6.2, 14.2), (5.2, 14.2), (4.2, 14.2)]
    kc, kr, kz, kf = mover([(KP[k - 1][0] + 0.25, 14.75) for k in range(6)], (5.5, 14.5)); sprite(DOG, kc, kr, kz, flip=not kf); blob_shadow(kc, kr, 12, 4)
    if NIGHT: EMIS.add(sprite(LANTERN, sc0 + 2.3, sr0 + 1.12, 30, outline=True))
    NL = [(4.75, 11.0, 56, (1.0, 0.45, 0.25), 4.2, 1.2), (7.85, 11.0, 56, (1.0, 0.45, 0.25), 4.2, 1.2), (6.25, 11.3, 26, (1.0, 0.62, 0.28), 6.5, 2.2), (1.7, 11.0, 50, (1.0, 0.8, 0.45), 3.2, 0.8), (9.9, 11.0, 50, (1.0, 0.8, 0.45), 3.2, 0.8), (sc0 + 2.4, sr0 + 1.25, 40, (1.0, 0.7, 0.36), 5.2, 2.0), (13.0, 2.5, 50, (1.0, 0.8, 0.45), 2.6, 0.6), (13.0, 9.0, 50, (1.0, 0.8, 0.45), 2.6, 0.6)]
    KW = dict(roofs=[RF['roofs'], RH2['roofs']], eaves=[(-0.5, 12.5, 10.5, RF['eave'], RF['ez'])], mask=(-0.5, 12.5, -0.5, 10.5, RF['eave'], RF['ez']), aged=[('s', 10.5, -0.5, 12.5, WH), ('e', 12.5, -0.5, 10.5, roofz)])

render(NL, **KW)
