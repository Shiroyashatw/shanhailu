"""水邊的木構：棧道、高腳屋、標竿、平底船。棧道和平台會記在 DECKS，動線檢查時當通路：walk_check(…, free=DECKS)。"""
from iso import *
from .shell import gable_roof

DECKS = []      # [(c0, c1, r0, r1)] 走得上去的棧道、平台（屋子佔的地方不算，自己避開）
BAM = ['#9a8a66', '#8a7a52', '#b0a078', '#4a3f2a']; BAM_E = ['#74663f', '#6a5c40', '#8a7a52', '#3a3020']      # 竹、蘆葦稈：朝南面／朝東面

def boardwalk(c0, c1, r0, r1, z=5, wz=6, walk=True):
    """一段棧道或平台：頂面在 z px，底下每隔一格多打一根樁到水裡（水面 -wz）。z ≤ 5 的人可以直接走上去；更高的要用幾段遞升的短棧道當台階。
    walk=False＝只畫、不算通路（例如整個被屋子佔住的平台）。"""
    lw = (c1 - c0) >= (r1 - r0)      # 長邊沿 c → 木板橫著鋪
    box(c0, c1, r0, r1, z - 3, z, plank_top(c0, r0, not lw, cs=('#8a7a52', '#9a8a66', '#74663f'), gap='#4a3f2a', pw=10), hx('#5c4a30'), hx('#463826'), shadow=False)
    for cc in np.arange(c0 + 0.05, c1 - 0.1, max(1.0, (c1 - c0 - 0.2) / max(1, round(c1 - c0)))):
        for rr in ((r0 + 0.04, r1 - 0.16) if r1 - r0 > 0.5 else (r1 - 0.16,)): box(cc, cc + 0.12, rr, rr + 0.12, -wz, z - 3, hx('#6a5c40'), hx('#5c4a30'), hx('#3a3020'), outline=False)
    for rr in np.arange(r0 + 1.05, r1 - 0.3, 1.0): box(c1 - 0.17, c1 - 0.05, rr, rr + 0.12, -wz, z - 3, hx('#6a5c40'), hx('#5c4a30'), hx('#3a3020'), outline=False)
    if walk: DECKS.append((c0, c1, r0, r1))

def stilt_house(c0, c1, r0, r1, z=14, wh=40, door=0.5, win=True, wz=6):
    """高腳屋的屋身＋草頂（平台另外用 boardwalk 鋪）：屋身 c0～c1、r0～r1，地板在 z px，牆高 wh px；門開在南牆，door＝門在牆上的位置（0 西端～1 東端）。
    回傳 gable_roof 的結果（把其中的 roofs 那一筆交給 render）。"""
    w = int(round((c1 - c0) * 32)); d = int(round((r1 - r0) * 32))
    S = planks(w, wh, BAM, 5, True, None, 3); E = planks(d, wh, BAM_E, 5, True, None, 5)
    for a in (S, E):
        for y in (6, wh // 2, wh - 8): rect(a, 0, y, a.shape[1], y + 2, '#5c4a30'); rect(a, 0, y, a.shape[1], y + 1, '#b0a078')
    dx = int((w - 20) * door); rect(S, dx - 2, wh - 32, dx + 20, wh, '#3a3020'); rect(S, dx, wh - 30, dx + 18, wh, '#17110d')
    for x in range(dx, dx + 18, 3): rect(S, x, wh - 30, x + 2, wh - 22 - (x % 2) * 3, '#8a7a52')      # 捲起一半的蘆葦簾
    if win: wx = (dx + 34) if dx + 60 < w else max(6, dx - 30); rect(S, wx - 2, wh - 28, wx + 16, wh - 12, '#3a3020'); rect(S, wx, wh - 26, wx + 14, wh - 14, '#8fa9b8'); rect(S, wx + 6, wh - 26, wx + 7, wh - 14, '#3a3020')      # 小窗（黃昏、夜裡會亮）
    rect(E, d // 2 - 8, wh - 26, d // 2 + 8, wh - 12, '#3a3020'); rect(E, d // 2 - 6, wh - 24, d // 2 + 6, wh - 14, '#6f8794')
    for cc, rr in ((c0 + 0.05, r1 - 0.17), (c1 - 0.17, r1 - 0.17), (c1 - 0.17, r0 + 0.05)): box(cc, cc + 0.12, rr, rr + 0.12, -wz, z, hx('#6a5c40'), hx('#5c4a30'), hx('#3a3020'), outline=False)
    box(c0, c1, r0, r1, z, z + wh, hx('#3a3020'), S, E)
    return gable_roof(c0, c1, r0, r1, z + wh, 'thatch', k=20)

CLOTH = {False: spr(['WWw', 'WWw', 'WWw', 'WWw', 'WWw', 'WWw', 'Ww.', 'W..'], {'W': '#f4f0e6', 'w': '#bdb8aa'}, True, False), True: spr(['WWw'] * 12 + ['Ww.', 'W..', 'W..'], {'W': '#f4f0e6', 'w': '#bdb8aa'}, True, False)}
MARSH_LAMP = spr(['.kk.', 'kFFk', 'yFFy', 'yFFy', '.yy.'], {'k': '#3a3020', 'F': '#fff0a0', 'y': '#e6c15a'}, True)
def pole(c, r, h=42, long=False, lamp=False, z0=0, ph=0.0):
    """沼路標竿：一根竿子綁一條白布條（動圖時會飄）。long＝布條特別長（出口的那兩根）；lamp＝竿頂掛一盞沼民的燈（要另外在 lights 加光）；插在水裡的 z0 給 -wz。"""
    box(c - 0.04, c + 0.04, r - 0.04, r + 0.04, z0, h, hx('#9a8a66'), hx('#6a5c40'), hx('#3a3020'))
    a = sway(CLOTH[long], 1.4, ph, 2, True); sprite(a, c, r, h - a.shape[0] - 1, dx=5, bias=1.0)
    if lamp: EMIS.add(sprite(MARSH_LAMP, c, r, h - 2, dx=-4, bias=2.0))

def punt(c, r, wz=6, lamp=False):      # 平底船：2.2×0.8 格，船頭朝東，浮在水面（動圖時微微起伏）；lamp＝船頭一盞燈
    bz = int(round(np.sin(PH) * 1.2)) if ANIM else 0
    def t(cc, rr):
        ins = (cc > R(c + 0.16)) & (cc < R(c + 2.04)) & (rr > R(r + 0.12)) & (rr < R(r + 0.68)); return np.where(ins[..., None], np.where((cc % 12 < 2)[..., None], hx('#2a2622'), hx('#463826')), hx('#8a7a52'))
    box(c, c + 2.2, r, r + 0.8, -wz, -wz + 6 + bz, t, hx('#5c4a30'), hx('#3a3020'))
    box(c + 0.3, c + 2.6, r + 0.36, r + 0.42, -wz + 7 + bz, -wz + 9 + bz, hx('#b0a078'), hx('#8a7a52'), hx('#6a5c40'), shadow=False, outline=False)      # 橫在船上的篙
    if lamp: EMIS.add(sprite(MARSH_LAMP, c + 2.05, r + 0.4, -wz + 8 + bz, bias=2.0))
