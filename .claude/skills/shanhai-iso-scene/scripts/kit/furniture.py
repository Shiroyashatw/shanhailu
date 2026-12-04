"""家具：貨架、抽屜櫃、櫃檯、桌凳、床、樓梯、柴堆。face＝'s' 正面朝南（靠北牆擺）、'e' 正面朝東（靠西牆擺）。"""
from iso import *

def _px(v): return int(round(v * 32))

def shelf_img(w, h, items, slats=False):      # 貨架正面：每 21 px 一層，每層擺一排遊戲圖示（16×16）
    a = img(w, h, '#2a1f18'); rect(a, 0, 0, w, 3, '#b98a5a'); rect(a, 0, 3, w, 4, '#6b4a30'); rect(a, 0, 0, 3, h, '#946845'); rect(a, 2, 0, 3, h, '#6b4a30'); rect(a, w - 3, 0, w, h, '#523621')
    if slats:
        for x in range(3, w - 3, 9): rect(a, x, 4, x + 1, h, '#33261d')
    n = 0
    for l in range((h - 4) // 21):
        y = h - 1 - l * 21; rect(a, 3, y - 2, w - 3, y + 1, '#8a5e3c'); rect(a, 3, y - 3, w - 3, y - 2, '#d2a878'); rect(a, 3, y - 2, w - 3, y - 1, '#a67a50'); x = 5
        if l: rect(a, 3, y + 1, w - 3, y + 3, '#17110d')
        while x + 16 <= w - 4 and n < len(items): stamp(a, x, y - 3 - 16, icon(items[n])); x += 17; n += 1
    return a
def shelf(c0, c1, r0, r1, items, face='s', h=68, slats=False):
    if face == 's': return box(c0, c1, r0, r1, 0, h, plank_top(c0, r0, True, pw=10), shelf_img(_px(c1 - c0), h, items, slats), planks(_px(r1 - r0), h, WOOD_E, 7, True, '#6b4a30'))
    return box(c0, c1, r0, r1, 0, h, plank_top(c0, r0, False, pw=10), planks(_px(c1 - c0), h, WOOD, 7, True, '#b98a5a'), shelf_img(_px(r1 - r0), h, items, slats))

def drawers_img(w, h):      # 一整面小抽屜（百子櫃、藥櫃）：每格 13×11，有標籤和銅鈕
    a = img(w, h, '#523621'); rect(a, 0, 0, w, 3, '#b98a5a'); rect(a, 0, 3, w, 4, '#33211a')
    for i in range((h - 6) // 11):
        y = 5 + i * 11
        for x in range(2, w - 12, 13):
            rect(a, x, y, x + 12, y + 10, '#33211a'); rect(a, x + 1, y + 1, x + 11, y + 9, '#8a5e3c'); rect(a, x + 1, y + 1, x + 11, y + 2, '#a67a50'); rect(a, x + 3, y + 3, x + 9, y + 5, '#d8c8a0'); rect(a, x + 5, y + 6, x + 7, y + 8, '#e6c15a')
    return a
def cabinet(c0, c1, r0, r1, face='s', h=72):
    if face == 's': return box(c0, c1, r0, r1, 0, h, plank_top(c0, r0, True, pw=10), drawers_img(_px(c1 - c0), h), planks(_px(r1 - r0), h, WOOD_E, 7, True, '#6b4a30'))
    return box(c0, c1, r0, r1, 0, h, plank_top(c0, r0, False, pw=10), planks(_px(c1 - c0), h, WOOD, 7, True, '#b98a5a'), drawers_img(_px(r1 - r0), h))

def counter_img(w, h=26, dark=False):      # 櫃檯正面：一格一格的鑲板，中間一顆銅鈕
    cs, hi, t1, pn = ((WOOD_E, '#6b4a30', '#8a5e3c', ('#3a2619', '#6b4a30', '#8a5e3c')) if dark else (WOOD, '#d2a878', '#b98a5a', ('#523621', '#946845', '#b98a5a')))
    a = planks(w, h, cs, 14, True, hi); rect(a, 0, 0, w, 3, t1); rect(a, 0, 3, w, 5, '#2c1c14' if dark else '#33211a')
    for x in range(7, w - 8, 26): rect(a, x, 8, x + 19, h - 3, pn[0]); rect(a, x + 1, 9, x + 18, h - 4, pn[1]); rect(a, x + 1, 9, x + 18, 10, pn[2]); rect(a, x + 8, h // 2 + 1, x + 11, h // 2 + 4, '#e6c15a')
    return a
def counter(c0, c1, r0, r1, face='s', h=26, dark=False):
    if face == 's': return box(c0, c1, r0, r1, 0, h, plank_top(c0, r0, True, pw=14), counter_img(_px(c1 - c0), h, dark), planks(_px(r1 - r0), h, WOOD_E, 8, True, '#6b4a30'))
    return box(c0, c1, r0, r1, 0, h, plank_top(c0, r0, False, pw=14), planks(_px(c1 - c0), h, WOOD, 8, True, '#b98a5a'), counter_img(_px(r1 - r0), h, dark))

def table(c0, c1, r0, r1, h=16): return box(c0, c1, r0, r1, 0, h, plank_top(c0, r0, True, pw=9), planks(_px(c1 - c0), h, WOOD, 9, True, '#b98a5a'), planks(_px(r1 - r0), h, WOOD_E, 8, True, '#6b4a30'))
def stool(c, r): return box(c, c + 0.3, r, r + 0.3, 0, 9, hx('#a67a50'), hx('#7c5335'), hx('#523621'))
def bench(c0, c1, r0, r1):      # 長凳：一塊板加兩條腿，哪一邊長就沿哪一邊
    ac = (c1 - c0) >= (r1 - r0); box(c0, c1, r0, r1, 8, 12, plank_top(c0, r0, ac, pw=8), hx('#7c5335'), hx('#523621'), shadow=False)
    for t in (0.05, 0.85):
        if ac: v = c0 + (c1 - c0 - 0.15) * t / 0.9; box(v, v + 0.15, r0 + 0.05, r1 - 0.05, 0, 8, hx('#7c5335'), hx('#6b4a30'), hx('#3a2619'))
        else: v = r0 + (r1 - r0 - 0.15) * t / 0.9; box(c0 + 0.05, c1 - 0.05, v, v + 0.15, 0, 8, hx('#7c5335'), hx('#6b4a30'), hx('#3a2619'))
def cloth_table(c0, c1, r0, r1, cols=('#a8382c', '#9c3228', '#8f2a20', '#c2443a', '#5c1a14', '#6a2018', '#3e120e'), h=16):
    """鋪了布的展示檯。cols＝(布面, 布面格紋, 南面, 南面亮邊, 南面暗邊, 東面, 東面暗邊)，金邊固定。預設是紅布。"""
    w, d = R(c1 - c0), R(r1 - r0); pw, pd = _px(c1 - c0), _px(r1 - r0)
    def top_(c, r):
        a = c - R(c0); b = r - R(r0); rgb = np.zeros((H, W, 3), np.float32); rgb[:] = hx(cols[0]); rgb[((a // 8 + b // 8) % 2 == 0)] = hx(cols[1])
        e = (a < 9) | (b < 9) | (a >= w - 9) | (b >= d - 9); rgb[e] = hx('#b8892e'); rgb[e & (((a + b) // 5) % 2 == 0)] = hx('#9a7024'); rgb[(a < 3) | (b < 3)] = hx('#e6c15a'); return rgb
    tS = img(pw, h, cols[2]); rect(tS, 0, 0, pw, 2, cols[3]); rect(tS, 0, h - 5, pw, h - 3, '#b8892e'); rect(tS, 0, h - 3, pw, h, cols[4])
    for x in range(2, pw, 6): rect(tS, x, h - 3, x + 2, h, '#b8892e')
    tE = img(pd, h, cols[5]); rect(tE, 0, h - 5, pd, h - 3, '#7a5a1e'); rect(tE, 0, h - 3, pd, h, cols[6])
    return box(c0, c1, r0, r1, 0, h, top_, tS, tE)
NAVY_CLOTH = ('#24303c', '#2c3c4c', '#1f2a35', '#3a5066', '#141c24', '#18212a', '#141c24')
def bed(c0, c1, r0, r1, h=14):      # 榻：草蓆面，靠南那一半蓋藍條紋被
    def top_(c, r):
        a = c - R(c0); b = r - R(r0); rgb = np.where((((a // 6) + (b // 6)) % 2 == 0)[..., None], hx('#c4b48c'), hx('#b0a078')); rgb = np.where((b >= R((r1 - r0) * 0.55))[..., None], np.where(((b // 8) % 2 == 0)[..., None], hx('#5a7a9c'), hx('#3a5270')), rgb)
        return np.where(((a < 3) | (b < 3))[..., None], hx('#b98a5a'), rgb)
    return box(c0, c1, r0, r1, 0, h, top_, planks(_px(c1 - c0), h, WOOD, 9, True, '#b98a5a'), planks(_px(r1 - r0), h, WOOD_E, 10, True, '#6b4a30'))
def stairs(c0, c1, r_foot, steps=10, rise=9, run=0.36):      # 往北上樓的樓梯：r_foot＝第一階的南緣；東西兩側和梯口前面要留空
    for i in range(steps):
        r1 = r_foot - run * i; z1 = rise * (i + 1); rs = img(_px(c1 - c0), z1, '#7c5335'); rect(rs, 0, 0, rs.shape[1], 2, '#d2a878'); rect(rs, 0, 2, rs.shape[1], 3, '#523621')
        box(c0, c1, r1 - run, r1, 0, z1, hx('#a67a50'), rs, planks(12, z1, WOOD_E, 6))
    box(c0 - 0.18, c0, r_foot - 0.18, r_foot, 0, 34, hx('#e6c15a'), hx('#8a5e3c'), hx('#523621'))
def woodpile_img(w, h=18):
    a = img(w, h, '#3a2619')
    for y in range(0, h, 6):
        for x in range(0 if (y // 6) % 2 == 0 else 3, w, 7): rect(a, x, y, x + 6, y + 5, '#8a5e3c'); rect(a, x + 1, y + 1, x + 5, y + 4, '#d2a878'); rect(a, x + 2, y + 2, x + 4, y + 3, '#a67a50')
    return a
def woodpile(c0, c1, r0, r1, h=18): return box(c0, c1, r0, r1, 0, h, plank_top(c0, r0, True, pw=7), woodpile_img(_px(c1 - c0), h), hx('#523621'))
