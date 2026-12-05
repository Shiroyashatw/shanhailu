"""建築的殼：切開的室內牆、人字屋頂、門面上的門／匾／幌子布。只放「每棟建築都會用到」的東西。"""
from iso import *

RED = ('#8f2a20', '#c2443a', '#5c1a14'); GOLD = ('#b8892e', '#e6c15a', '#7a5a1e'); GREEN = ('#3f6044', '#5a8058', '#2a4030'); BROWN = ('#6b4a30', '#8a5e3c', '#33211a')      # 每組＝(本色, 亮, 暗)

def cut_top(c, r): return np.where((((c + r) // 6) % 3 == 0)[..., None], hx('#4a3f37'), hx('#3a302a'))      # 被切開的牆頂（斜線紋）

def room(C, Rr, door, wN, wW, floor_tex):
    """室內的殼：室內範圍 c＝0～C、r＝0～Rr。北牆、西牆完整（貼圖 wN 寬 (C+1)×32、wW 寬 (Rr+0.5)×32，高 92），南牆和東牆切成矮牆，門口留空、立門柱、鋪門檻，最後鋪地板。
    door＝('s', c0, c1) 門在南牆｜('e', r0, r1) 門在東牆。回傳 dict(inside=…, blockers=…)，直接展開給 render()。"""
    box(-0.5, C + 0.5, -0.5, 0, 0, 92, cut_top, wN, bricks(16, 92, ['#6e675d', '#655f55'], '#3f3a34', 16, 6, 2), outline=False, shadow=False)
    box(-0.5, 0, 0, Rr + 0.5, 0, 92, cut_top, bricks(16, 92, ['#8a8378', '#7d776b'], '#4c4740', 16, 6, 1), wW, outline=False, shadow=False)
    stub = bricks(440, 12, ['#8a8378', '#7d776b', '#948c80'], '#4c4740', 16, 6, 5); stubE = bricks(360, 12, ['#6e675d', '#655f55'], '#3f3a34', 16, 6, 6)
    side, a, b = door
    segs = [(0, a, Rr, Rr + 0.5), (b, C, Rr, Rr + 0.5), (C, C + 0.5, 0, Rr + 0.5)] if side == 's' else [(0, C + 0.5, Rr, Rr + 0.5), (C, C + 0.5, 0, a), (C, C + 0.5, b, Rr)]
    for g in segs: box(*g, 0, 12, cut_top, stub, stubE, outline=False, shadow=False)
    if side == 's':
        for c0 in (a - 0.25, b): box(c0, c0 + 0.25, Rr - 0.05, Rr + 0.55, 0, 32, hx('#8a5e3c'), planks(8, 32, WOOD, 4), planks(19, 32, WOOD_E, 6), shadow=False)
        top(a, b, Rr, Rr + 0.5, 2, hx('#9a9285'), fid)
    else:
        for r0 in (a - 0.25, b): box(C - 0.05, C + 0.55, r0, r0 + 0.25, 0, 32, hx('#8a5e3c'), planks(19, 32, WOOD, 6), planks(8, 32, WOOD_E, 4), shadow=False)
        top(C, C + 0.5, a, b, 2, hx('#9a9285'), fid)
    top(0, C, 0, Rr, 0, floor_tex, fid, 0.25)
    return dict(inside=(0, C, 0, Rr), blockers=[g + (92,) for g in segs])

# ---------- 屋頂 ----------
# 每套＝t 瓦的八個顏色（一壟瓦由暗到亮再到暗）、ev 簷口瓦當（底, 瓦, 亮, 點）、ridge 屋脊（側面底, 亮, 暗, 頂面, 端面）、cap 脊端的鴟吻（頂, 南, 東）、barge 博風板（板, 邊）
ROOFS = {
    'blue': dict(t=['#1f2a35', '#33485c', '#46607a', '#5d7c98', '#46607a', '#3b526a', '#33485c', '#1f2a35'], ev=('#1f2a35', '#46607a', '#7d9ab4', '#1f2a35'), ridge=('#33485c', '#7d9ab4', '#1f2a35', '#5d7c98', '#1f2a35'), cap=('#7d9ab4', '#46607a', '#1f2a35'), barge=('#3a2619', '#6b4a30')),
    'green': dict(t=['#1f2a24', '#2a4030', '#3f6044', '#5a8058', '#3f6044', '#35523a', '#2a4030', '#1f2a24'], ev=('#1f2a24', '#3f6044', '#7ea070', GOLD[0]), ridge=(GOLD[0], GOLD[1], GOLD[2], GOLD[1], GOLD[2]), cap=('#fff0c0', GOLD[1], GOLD[2]), barge=('#3a2619', GOLD[0])),
    'grey': dict(t=['#36322e', '#46423d', '#5b5650', '#716b63', '#5b5650', '#534f49', '#46423d', '#36322e'], ev=('#36322e', '#5b5650', '#8a8378', '#36322e'), ridge=('#46423d', '#8a8378', '#2a2622', '#716b63', '#46423d'), cap=('#8a8378', '#5b5650', '#36322e'), barge=('#3a2619', '#6b4a30')),
    'red': dict(t=['#4a1f18', '#6a2a20', '#8f3a2a', '#a8553a', '#8f3a2a', '#7a3024', '#6a2a20', '#4a1f18'], ev=('#4a1f18', '#8f3a2a', '#c8742e', '#4a1f18'), ridge=('#6a2a20', '#c8742e', '#33150f', '#a8553a', '#6a2a20'), cap=('#c8742e', '#8f3a2a', '#4a1f18'), barge=('#3a2619', '#8f3a2a')),
    'thatch': dict(t=['#6a5c40', '#8a7a52', '#9a8a66', '#b0a078', '#9a8a66', '#8a7a52', '#74663f', '#6a5c40'], ev=('#4a3f2a', '#8a7a52', '#b0a078', '#4a3f2a'), ridge=('#6b4a30', '#8a5e3c', '#33211a', '#7c5335', '#523621'), cap=('#8a5e3c', '#6b4a30', '#33211a'), barge=('#33211a', '#6b4a30')),
}
def roof_tiles(pal, mid, ns=False, moss=0, dark=False):
    """瓦面貼圖。mid＝屋脊的位置（東西向屋脊給 r，南北向給 c）；moss＝大約每幾片瓦長一塊青苔（0＝不長）；dark＝背光那一面壓暗。"""
    TS = np.array([hx(x) for x in ROOFS[pal]['t']])
    def f(c, r):
        cu = np.floor((r if ns else c) * 32).astype(np.int64); s = np.floor(np.abs((c if ns else r) - mid) * 45).astype(np.int64); rgb = TS[cu % 8].copy()
        v = hsh(cu // 8, s // 9) % 9; rgb = np.where((v == 0)[..., None], rgb * 0.86, rgb); rgb = np.where((v == 1)[..., None], np.minimum(255, rgb * 1.08), rgb)
        rgb = np.where((s % 9 == 0)[..., None], rgb * 0.62, rgb); rgb = np.where(((s % 9 == 1) & (cu % 8 > 1) & (cu % 8 < 6))[..., None], np.minimum(255, rgb * 1.2 + 6), rgb)
        rgb = rgb * (0.9 + 0.2 * vnoise(c * 0.9, r * 0.9, 77))[..., None]      # 整片屋面深深淺淺（日曬、煤灰），不是一塊平的顏色
        new = (vnoise(c * 0.55 + 9, r * 0.55, 78) > 0.8) & (hsh(cu // 8, s // 9) % 3 > 0); rgb = np.where(new[..., None], np.minimum(255, rgb * 1.13 + 6), rgb)      # 補過的新瓦：幾塊比較亮
        if moss: rgb = np.where(((hsh(cu // 8, s // 9) % moss == 0) & (s % 9 > 4) & (cu % 8 > 0) & (cu % 8 < 7))[..., None], hx('#4a6a4a'), rgb)
        return rgb * (0.7 if dark else 1.0)
    return f
def ridge_img(pal, w):
    base, hi, sh = ROOFS[pal]['ridge'][:3]; a = img(w, 9, base); rect(a, 0, 0, w, 2, hi); rect(a, 0, 7, w, 9, sh)
    for x in range(0, w, 12): rect(a, x, 2, x + 1, 7, sh)
    return a
def eave_img(pal, w):
    bg, tile, hi, dot = ROOFS[pal]['ev']; a = img(w, 7, bg)
    for x in range(0, w, 8): rect(a, x + 1, 1, x + 7, 6, tile); rect(a, x + 2, 1, x + 6, 2, hi); rect(a, x + 3, 3, x + 5, 5, dot)
    return a
def gable_roof(c0, c1, r0, r1, wh, pal='blue', k=16, ns=False, moss=0, caps=1):
    """人字屋頂，蓋在牆的範圍 c0～c1、r0～r1 上（牆高 wh px，每格降 k px）。ns=False 屋脊東西向、前簷朝南；ns=True 屋脊南北向、前簷朝東。caps＝脊端的鴟吻幾個（1＝只有看得到的那一端）。
    回傳 dict：zr 屋脊高｜mid 屋脊位置｜eave 前簷口位置｜ez 前簷口高｜z(x) 屋面在 x 的高度（切山牆用）｜id 屋頂的物件編號｜roofs 給 render(roofs=[…]) 的那一筆。"""
    P = ROOFS[pal]; rf = newid(False); rd = P['ridge']
    if not ns:
        mid = (r0 + r1) / 2.0; zr = wh + (r1 - mid) * k; eave = r1 + 0.45; back = r0 - 0.45; a0, a1 = c0 - 0.6, c1 + 0.5; ez = int(zr - k * (eave - mid)); w = int((a1 - a0) * 32) + 4
        z = lambda x: zr - k * np.abs(x - mid)
        slope(a0, a1, mid, eave, zr, k, roof_tiles(pal, mid, False, moss), rf, True); slope(a0, a1, mid, back, zr, k, roof_tiles(pal, mid, False, moss, True), rf, False)
        south(a0, a1, eave, ez - 7, ez, eave_img(pal, w), rf)
        east(a1, back, eave, 0, int(zr) + 2, hx(P['barge'][0]), rf, clip=lambda r, zz: (zz <= z(r)) & (zz > z(r) - 8)); east(a1, back, eave, 0, int(zr) + 2, hx(P['barge'][1]), rf, clip=lambda r, zz: (zz <= z(r)) & (zz > z(r) - 2))
        box(a0 - 0.05, a1 + 0.05, mid - 0.14, mid + 0.14, int(zr) - 2, int(zr) + 7, hx(rd[3]), ridge_img(pal, w), hx(rd[4]), o=rf)
        for cc in ((a1 - 0.25, a0 - 0.1) if caps > 1 else (a1 - 0.25,)): box(cc, cc + 0.35, mid - 0.2, mid + 0.2, int(zr) + 7, int(zr) + 15, hx(P['cap'][0]), hx(P['cap'][1]), hx(P['cap'][2]), o=rf)
        return dict(zr=zr, mid=mid, eave=eave, ez=zr - k * (eave - mid), z=z, id=rf, roofs=(c0, c1, r0, r1, mid, zr, k))
    mid = (c0 + c1) / 2.0; zr = wh + (c1 - mid) * k; eave = c1 + 0.45; back = c0 - 0.45; a0, a1 = r0 - 0.45, r1 + 0.4; ez = int(zr - k * (eave - mid)); w = int((a1 - a0) * 32) + 4
    z = lambda x: zr - k * np.abs(x - mid)
    slope(a0, a1, mid, eave, zr, k, roof_tiles(pal, mid, True, moss), rf, True, ns=True); slope(a0, a1, mid, back, zr, k, roof_tiles(pal, mid, True, moss), rf, False, ns=True)
    east(eave, a0, a1, ez - 7, ez, eave_img(pal, w), rf)
    south(back, eave, a1, 0, int(zr) + 2, hx(P['barge'][0]), rf, clip=lambda c, zz: (zz <= z(c)) & (zz > z(c) - 8)); south(back, eave, a1, 0, int(zr) + 2, hx(P['barge'][1]), rf, clip=lambda c, zz: (zz <= z(c)) & (zz > z(c) - 2))
    box(mid - 0.14, mid + 0.14, a0 - 0.05, a1 + 0.05, int(zr) - 2, int(zr) + 7, hx(rd[3]), hx(rd[4]), ridge_img(pal, w), o=rf)
    box(mid - 0.2, mid + 0.2, a1 - 0.25, a1 + 0.1, int(zr) + 7, int(zr) + 15, hx(P['cap'][0]), hx(P['cap'][1]), hx(P['cap'][2]), o=rf)
    return dict(zr=zr, mid=mid, eave=eave, ez=zr - k * (eave - mid), z=z, id=rf, roofs=(c0, c1, r0, r1, mid, zr, k, 'ns'))

# ---------- 門面（畫在牆的貼圖上） ----------
def hip_roof(c0, c1, r0, r1, wh, pal='grey', k=16, gable=1.0, moss=0, ov=0.45):
    """四面都有坡的屋頂，蓋在牆的範圍 c0～c1、r0～r1 上（牆高 wh px，每格降 k px，四邊各伸出 ov 格）。
    gable=1 廡殿頂（四個坡一路到頂；正方形就是攢尖頂）；gable<1 歇山頂（東西兩端的坡只到一部分高度，上面露出一塊三角山牆，0.5 左右最像）。
    牆是平的（不用補山牆）。回傳 dict：zr 屋脊高｜mid 屋脊的 r｜ez 簷口高｜id｜roofs 給 render(roofs=[…]) 的那一筆。
    shortcut: 只做面寬 ≥ 進深（屋脊東西向）的；要南北向的四面坡時再補"""
    P = ROOFS[pal]; rf = newid(False); rd = P['ridge']; C0, C1, R0, R1 = c0 - ov, c1 + ov, r0 - ov, r1 + ov; D = (R1 - R0) / 2.0; assert C1 - C0 >= R1 - R0, '面寬要 ≥ 進深'
    g = gable * D; ez = wh - k * ov; zr = ez + k * D; mid = (R0 + R1) / 2.0; dr = lambda r: np.minimum(R1 - r, r - R0); dc = lambda c: np.minimum(C1 - c, c - C0)
    def tiles(m, ns, dark=False):      # 瓦面＋四條斜脊
        base = roof_tiles(pal, m, ns, moss, dark); return lambda c, r: np.where(((np.abs(dr(r) - dc(c)) < 0.1) & (dc(c) <= g + 0.05))[..., None], hx(rd[3]) * (0.7 if dark else 1.0), base(c, r))
    main = lambda c, r: (dc(c) >= g) | (dr(r) <= dc(c)); end = lambda c, r: (dc(c) <= g) & (dc(c) <= dr(r))
    slope(C0, C1, mid, R1, zr, k, tiles(mid, False), rf, True, clip=main); slope(C0, C1, mid, R0, zr, k, tiles(mid, False, True), rf, False, clip=main)
    slope(R0, R1, C1 - D, C1, zr, k, tiles(C1 - D, True), rf, True, ns=True, clip=end); slope(R0, R1, C0 + D, C0, zr, k, tiles(C0 + D, True, True), rf, False, ns=True, clip=end)
    if g < D:      # 歇山：東端露出來的三角山牆
        for colr, th in ((P['barge'][0], 999), (P['barge'][1], 3)): east(C1 - g, R0 + g, R1 - g, int(ez + k * g), int(zr) + 2, hx(colr), rf, clip=lambda r, zz, th=th: (zz <= ez + k * dr(r)) & (zz > ez + k * dr(r) - th))
    south(C0, C1, R1, int(ez) - 7, int(ez), eave_img(pal, int((C1 - C0) * 32) + 4), rf); east(C1, R0, R1, int(ez) - 7, int(ez), eave_img(pal, int((R1 - R0) * 32) + 4), rf)
    a0, a1 = C0 + g - 0.05, C1 - g + 0.05
    if a1 - a0 > 0.5: box(a0, a1, mid - 0.14, mid + 0.14, int(zr) - 2, int(zr) + 7, hx(rd[3]), ridge_img(pal, int((a1 - a0) * 32) + 4), hx(rd[4]), o=rf)
    for cc in ((a1 - 0.3, a0 - 0.05) if a1 - a0 > 0.5 else ((C0 + C1) / 2.0 - 0.18,)): box(cc, cc + 0.35, mid - 0.2, mid + 0.2, int(zr) + 7, int(zr) + 15, hx(P['cap'][0]), hx(P['cap'][1]), hx(P['cap'][2]), o=rf)
    return dict(zr=zr, mid=mid, ez=ez, id=rf, roofs=(c0, c1, r0, r1, mid, zr, k))
def lean_roof(c0, c1, r0, r1, wh, pal='grey', k=10, moss=0, ov=0.45):
    """單坡頂（披屋、工棚、靠牆搭出來的雨披）：北邊高、往南斜下去。wh＝北邊的高度。底下的牆只做到南邊的高度 z(r1)，東牆上面那塊三角用 east(…, clip=lambda r, zz: zz <= 回傳的 z(r)) 補。回傳 dict：z(r) 屋面在 r 的高度（切側牆用）｜ez 南簷口高｜id。"""
    P = ROOFS[pal]; rf = newid(False); a0, a1 = c0 - ov, c1 + ov; z = lambda r: wh - k * (r - r0); ez = int(z(r1 + ov))
    slope(a0, a1, r0 - 0.1, r1 + ov, wh + k * 0.1, k, roof_tiles(pal, r0, False, moss), rf, True); south(a0, a1, r1 + ov, ez - 7, ez, eave_img(pal, int((a1 - a0) * 32) + 4), rf)
    east(a1, r0 - 0.1, r1 + ov, 0, int(wh) + 4, hx(P['barge'][0]), rf, clip=lambda r, zz: (zz <= z(r)) & (zz > z(r) - 6)); return dict(z=z, ez=ez, id=rf)
def skirt(c0, c1, r0, r1, z, pal='grey', d=0.9, k=14, moss=0):
    """腰簷：貼著牆的一圈短簷，只畫看得到的南面和東面。z＝貼牆那一邊的高度；d＝伸出多遠（格）。兩層樓分層、店面的雨披、簷廊都用這個。回傳物件編號。"""
    rf = newid(False); ez = int(z - k * d)
    slope(c0 - d, c1 + d, r1, r1 + d, z, k, roof_tiles(pal, r1, False, moss), rf, True, clip=lambda c, r: (c - c1 <= r - r1) & (c0 - c <= r - r1))
    slope(r0 - d, r1 + d, c1, c1 + d, z, k, roof_tiles(pal, c1, True, moss), rf, True, ns=True, clip=lambda c, r: (r - r1 <= c - c1) & (r0 - r <= c - c1))
    south(c0 - d, c1 + d, r1 + d, ez - 6, ez, eave_img(pal, int((c1 - c0 + 2 * d) * 32) + 4), rf); east(c1 + d, r0 - d, r1 + d, ez - 6, ez, eave_img(pal, int((r1 - r0 + 2 * d) * 32) + 4), rf); return rf
def doorway(a, x, w, top_, leaf=BROWN, grad=('#281610', '#3c1e14', '#5a2a18'), studs=False):
    """在牆貼圖 a 上開一個打開的門：x、w＝門洞的左邊和寬，top_＝門楣那一列（貼圖的 y），門一路開到貼圖底。leaf＝門扇顏色，grad＝門裡由深到淺的三階地面色，studs＝門扇上釘一排銅釘。
    門裡要露出什麼（爐火、櫃檯）由呼叫的人接著畫在門洞中間。"""
    h = a.shape[0]; rect(a, x - 6, top_ - 4, x + w + 6, h, '#3a2619'); rect(a, x - 6, top_ - 4, x + w + 6, top_ - 2, '#8a5e3c'); rect(a, x - 6, top_ - 4, x - 4, h, '#6b4a30'); rect(a, x, top_, x + w, h, '#17110d')
    for y0, cc in zip((h - 34, h - 22, h - 10), grad): rect(a, x, y0, x + w, h, cc)
    for lx in (x - 1, x + w - 9):
        rect(a, lx, top_, lx + 10, h, leaf[0]); rect(a, lx, top_, lx + 2, h, leaf[1]); rect(a, lx + 8, top_, lx + 10, h, leaf[2])
        for y in (range(top_ + 6, h - 4, 10) if studs else (top_ + 28,)): rect(a, lx + 4, y, lx + 6, y + (2 if studs else 4), GOLD[1 if studs else 0])
    rect(a, x - 8, h - 4, x + w + 8, h, '#9a9285'); rect(a, x - 8, h - 4, x + w + 8, h - 3, '#b5ad99')
def plaque(a, x, y, text, bg='#33211a'):      # 匾：黑框、金邊、金字；回傳寬度（四個字是 74×21）
    w = len(text) * 17 + 6; rect(a, x, y, x + w, y + 21, '#1d1a16'); rect(a, x + 1, y + 1, x + w - 1, y + 20, bg); rect(a, x, y, x + w, y + 1, GOLD[1]); rect(a, x, y + 20, x + w, y + 21, GOLD[2]); glyphs(a, x + 4, y + 3, text, GOLD[1], False, 1); return w
def banner_img(text, bg='#24303c', hi='#3a5066', sh='#1a222a'):      # 直掛的幌子布（寬 22），一個字 18 px 高，下緣有金穗
    h = 10 + 18 * len(text); a = img(22, h, bg); rect(a, 0, 0, 22, 3, '#6b4a30'); rect(a, 0, 0, 1, h, hi); rect(a, 20, 0, 22, h, sh)
    for i, ch in enumerate(text): glyphs(a, 3, 6 + 18 * i, ch, GOLD[1])
    for x in range(0, 22, 4): rect(a, x, h - 3, x + 2, h, GOLD[1])
    return a
def banner(c, r, z1, text, face='s', **kw):      # 把幌子掛出去：(c, r)＝靠牆那一端，z1＝上緣高度；face＝'s' 掛在朝南的牆外、'e' 掛在朝東的牆外
    bn = banner_img(text, **kw); bg, sh = hx(kw.get('bg', '#24303c')), hx(kw.get('sh', '#1a222a'))
    if face == 's': box(c, c + 0.68, r, r + 0.06, z1 - bn.shape[0], z1, bg, bn, sh, shadow=False)
    else: box(c, c + 0.06, r, r + 0.68, z1 - bn.shape[0], z1, bg, sh, bn, shadow=False)
