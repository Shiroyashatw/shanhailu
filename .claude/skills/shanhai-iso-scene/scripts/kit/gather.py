"""採集點：玩家一眼要認得出「這個能採、還剩多少」。
規矩（做新種類時照著來）：
  1. 每種資源一個固定的輪廓＋一個識別色，裝飾物（nature.py）不准用這個顏色。
  2. 剩幾份就畫幾份（left）；採光了（left=0）識別色整個消失，只剩底座。
  3. 平常不畫圈：資源上有一顆會閃的星（採光了就沒有）；人走近或滑鼠移上去才描亮邊、出名牌；腳下的亮環只給「已經點選、正要走過去採」的那一個。
     星和資源本身不吃夜色、不吃霧（MARK），底座照常變暗，所以越暗越顯眼；旁邊留一格站的位置，stands() 交給 walk_check 檢查走不走得到。
  4. 不要被高的東西擋住：高的東西擺在它的北邊或西邊。一個畫面裡能互動的東西不超過五、六個。
用法：node('vine', c, r, left=2)；全部擺完後 walk_check(起點, dict(其他目標, **stands()), …)。
"""
import os
from iso import *
from .nature import dead_tree, ROCK

NODES = []      # [(名稱, 種類, (c, r), 站的位置, 剩幾份)]
MID = newid(False); MARK.add(MID)      # 星、亮環和資源本身都掛這個編號：夜裡、霧裡照樣看得到（見 iso.MARK）
NAME = {'vine': '毒藤', 'iron': '沼鐵', 'bone': '神骨', 'leech': '蛭跡'}
VINE = spr(['.pPPp..', 'pPLPPp.', 'pPPPLPp', '.pPPPp.', '.pP.pP.', '..p.pPp', '.pP..p.', '.p...p.', '.p.....'], {'p': '#4a2f5a', 'P': '#8a5aa0', 'L': '#c490d0'}, True)                                  # 識別色：紫
RUST = spr(['.oO.', 'oOYo', 'oOOo', '.oo.'], {'o': '#8a4a2a', 'O': '#c8742e', 'Y': '#f0b050'}, True)                                              # 識別色：鏽橘
GODB = spr(['.cC....cC.', 'cCCCCCCCCc', '.cc....cc.'], {'c': '#8fc0c8', 'C': '#e8f6f4'}, True)                                                    # 識別色：帶青的亮白
LEECH = spr(['.rR..', 'rR.r.', '.rRRr', '..rr.'], {'r': '#5c1a14', 'R': '#8f2a20'}, True, False)                                                  # 識別色：暗紅
MOUND = spr(['...mmmm...', '.mmMMMMmm.', 'mMMMMMMMMm', 'mmMMMMMMmd', '.dmmmmmdd.'], {'m': '#463e32', 'M': '#5a5040', 'd': '#2a2622'}, True)
HOLE = spr(['.dddddd.', 'dkkkkkkd', '.dkkkkd.'], {'d': '#463e32', 'k': '#2a2622'}, True, False)
RING = np.full((17, 41), -1, np.int64)      # 兩圈交錯的虛線，比單圈粗、比實線不搶戲
for _a in range(0, 360, 6): RING[int(round(8 + (7.6 if _a % 12 else 6.6) * np.sin(np.radians(_a)))), int(round(20 + (19.6 if _a % 12 else 17.6) * np.cos(np.radians(_a))))] = 0xfff0a0 if _a % 12 else 0xe6c15a

def decal(a, c, r, z=0):      # 貼在地面（或水面）上的小圖，不是立著的：只畫在地面高度的像素上，已經被別的東西佔住的像素不畫
    x0, y0 = scr(c, r, z); x0 -= a.shape[1] // 2; y0 -= a.shape[0] // 2
    for j, i in zip(*np.nonzero(a >= 0)):
        x, y = x0 + i, y0 + j
        if 0 <= x < W and 0 <= y < H and zb[y, x] <= YP[y, x] + 2 * z + 0.3: v = a[j, i]; col[y, x] = ((v >> 16) & 255, (v >> 8) & 255, v & 255); oid[y, x] = MID
STYLE = os.environ.get('GSTYLE', 'glint')      # 畫哪一種狀態：glint 平常（資源上一顆會閃的星）｜near 人走近或滑鼠移上去（描亮邊＋名牌）｜ring 已經點選（腳下亮環）
def _star(n):      # 四角星：臂長 n px，中心白、尖端淡黃
    a = np.full((2 * n + 1, 2 * n + 1), -1, np.int64)
    for i in range(-n, n + 1): a[n, n + i] = a[n + i, n] = 0xffffff if abs(i) <= n // 2 else 0xfff0a0
    if n > 2: a[n - 1:n + 2, n - 1:n + 2] = 0xffffff
    return a
def lit_edge(a, color=0xfff0a0):      # 在小圖外面描一圈亮邊
    p = np.pad(a, 1, constant_values=-1); m = p >= 0; d = m.copy(); d[1:] |= m[:-1]; d[:-1] |= m[1:]; d[:, 1:] |= m[:, :-1]; d[:, :-1] |= m[:, 1:]; p[d & ~m] = color; return p
STAR = [lit_edge(_star(5), 0x3a2a10), lit_edge(_star(2), 0x3a2a10)]      # 大、小兩顆，都描一圈深邊：在白霧裡也看得出來
def label(text):      # 名牌：深底金字
    a = img(len(text) * 16 + 6, 20, '#1d1a16'); rect(a, 0, 0, a.shape[1], 1, '#b8892e'); rect(a, 0, 19, a.shape[1], 20, '#b8892e'); glyphs(a, 3, 2, text, '#fff0a0'); b = a.astype(np.int64); return (b[..., 0] << 16) | (b[..., 1] << 8) | b[..., 2]
def node(kind, c, r, left=3, stand=None, z=0):
    """擺一個採集點。kind＝vine 毒藤（纏在枯樹上）｜iron 沼鐵（水邊的鏽色石）｜bone 神骨（泥堆裡露出來的骨）｜leech 蛭跡（淺水裡一團暗紅，不算份數）。
    left＝還剩幾份（0～3）；stand＝人站的位置，預設在它南邊 0.8 格；z＝腳底高度（在水裡就給 -wz）。"""
    stand = stand or (c, r + 0.8); NODES.append(('%s(%.1f,%.1f)' % (NAME[kind], c, r), kind, (c, r), stand, left)); near = STYLE == 'near'
    def res(a, dx, dy, **kw): sprite(lit_edge(a) if near else a, c, r, z, dx=dx, dy=dy + near, o=MID, **kw)      # 資源本身：掛 MID，夜裡霧裡照樣看得到
    if left and STYLE == 'ring': decal(RING, c, r, z)
    top = (0, -12)      # 資源最上面那一份的位置：星和名牌擺在這附近
    if kind == 'vine':
        pts = dead_tree(c, r, z=z, moss=0)[:left]; top = pts[0] if pts else top
        for dx, dy in pts: res(sway(VINE, 0.8, dx, 2, True), dx, dy + VINE.shape[0] - 1, bias=3.0)      # 藤從大枝的末端垂下來
    elif kind == 'iron':
        sprite(ROCK[0], c, r, z); blob_shadow(c, r, 9, 3, 8)
        for dx, dy in ((-5, -4), (4, -6), (0, -1))[:left]: res(RUST, dx, dy, bias=3.0)
    elif kind == 'bone':
        sprite(MOUND if left else HOLE, c, r, z)
        for dx, dy in ((-4, -5), (3, -9), (0, -1))[:left]: res(GODB, dx, dy, bias=3.0, flip=dx > 0)
    elif kind == 'leech':
        for i, (dx, dy) in enumerate(((-8, -2), (5, -5), (0, 2), (11, 1))): res(LEECH, dx + (int(round(1.5 * np.sin(PH * 2 + i * 2))) if ANIM else 0), dy, flip=i % 2 == 1)
    if left and STYLE == 'glint': big = not ANIM or (FR // 3 + int(c * 7 + r * 3)) % 4 < 2; sprite(STAR[0 if big else 1], c, r, z, dx=top[0] + 6, dy=top[1] - 1 - (0 if big else 3), bias=6.0, o=MID)      # 動圖時一大一小地閃
    if left and near: sprite(label(NAME[kind]), c, r, z, dy=min(top[1], -12) - 14, bias=9.0, o=MID)
def stands(): return {n: s for n, k, p, s, l in NODES}      # {名稱: 站的位置}，併進 walk_check 的目標
