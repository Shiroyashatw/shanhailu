"""小物：燈、桌上擺的、門口掛的、煙與熱氣、旗、板車、石獅。大多是小圖（spr），用 sprite() 擺；帶動作的包成函式。"""
from iso import *

CANDLE = spr(['.o.', 'oFo', '.f.', 'gGg', 'ggg'], SW, True, False)                                       # 燭台：sprite(CANDLE, c, r, 檯面高, dy=2)
SCONCE = spr(['.o.', 'ofo', 'fFf', '.f.', 'kkk', '.k.', '.k.'], SW, True, False)                        # 壁燈：stamp() 在牆的貼圖上
ABACUS = spr(['wWWWWWWWWw', 'w.o.o.o.ow', 'wWWWWWWWWw', 'wo.o.o.o.w', 'wWWWWWWWWw'], {'w': '#523621', 'W': '#8a5e3c', 'o': '#e6c15a'}, True, False)
SCALE = spr(['....g....', '.ggggggg.', '.g..g..g.', 'gGg.k.gGg', 'ggg.k.ggg', '....k....', '..kkkkk..'], SW, True)      # 天平／戥子
CHEST = spr(['.kkkkkkkkkk.', 'kWWWgGgWWWWk', 'kwwwgGgwwwwk', 'kkkkkGkkkkkk', 'kWWWgggWWWWk', 'kwwwwwwwwwwk', 'kwwwwwwwwwwk', 'kkkkkkkkkkkk'], SW, True)
GOURD = spr(['..k..', '.gGg.', '.gGg.', '..g..', '.gGg.', 'gGGGg', 'gGGGg', '.ggg.', '..r..', '..r..'], dict(SW, r='#c2443a'), True)      # 藥鋪門口掛的葫蘆
WHEEL = spr(['..kkkkk..', '.kWwkwWk.', 'kWw.k.wWk', 'kw..k..wk', 'kkkkgkkkk', 'kw..k..wk', 'kWw.k.wWk', '.kWwkwWk.', '..kkkkk..'], SW, True, False)
LION = spr(['...dmmmd....', '..dmSSSmd...', '.dmSkSSkmd..', '.dmSSddSmd..', '.dSmSkkSmSd.', 'dSmSmSSmSmSd', '.dSmSSSSmSd.', '..dmSgGSmd..', '..mSSmmSSm..', '..mSSmmSSmm.', '..mSSmmSSmSm', '.dmSSmmSSmmd', '.dSSSddSSSd.'],
           {'S': '#a39b88', 'm': '#7d776b', 'd': '#4c4740', 'k': '#2a2622', 'g': '#b8892e', 'G': '#e6c15a'}, True)
FLOOR_LAMP = spr(['.gGg.', 'gFFFg', 'gFFFg', 'gFFFg', '.gGg.'] + ['..k..'] * 12 + ['.kkk.'], SW, True)

def floor_lamp(c, r): EMIS.add(sprite(FLOOR_LAMP, c, r, 0, outline=True)); blob_shadow(c, r, 6, 3, 30)      # 落地燈（記得另外在 lights 裡加一盞光）
def hang_lantern(c, r, z=44): EMIS.add(sprite(LANTERN, c, r, z, outline=True, dx=(int(round(1.3 * np.sin(PH * 2 + c + r))) if ANIM else 0)))      # 門口的紅燈籠，動圖時會晃
def lion(c, r, flip=False): box(c - 0.3, c + 0.3, r - 0.3, r + 0.3, 0, 8, ST[4], ST[0], ST[3]); sprite(LION, c, r, 8, outline=True, flip=flip)      # 石獅＋石座
def tray(c, r, z, fill, hi): cyl(c, r, 22, 2, ['#c4b48c', '#b0a078', '#9a8a66', '#6a5c40', '#6a5c40'], [fill, hi, '#9a8a66'], None, z, False)      # 曬東西的竹匾
def smoke(c, r, z):      # 煙囪口的三團煙
    for i, (dx, dy, rows) in enumerate(((0, 0, ['.aAAa.', 'aAAAAa', 'aAAAad', '.aadd.']), (9, -13, ['..aAAa..', '.aAAAAa.', 'aAAAAAad', '.aaddd..']), (22, -28, ['.aAa.', 'aAAad', '.add.']))):
        sprite(spr(rows, {'a': '#b9b2a4', 'A': '#d8d2c4', 'd': '#8f887b'}, True, False), c, r, z, dx=dx + (int(round(2 * np.sin(PH + i))) if ANIM else 0), dy=dy)
def steam(c, r, z, n=3, rise=26):      # 鍋上、蒸籠上的熱氣（動圖時往上飄）
    for i in range(n):
        tt = ((FR / float(NF)) * 2 + i / float(n)) % 1.0; rows = (['.aAa.', 'aAAAa', 'aAAad', '.add.'] if tt < 0.4 else (['.aAAa.', 'aA.AAd', '.aAad.'] if tt < 0.7 else ['.a.A.', 'a.A.a', '.a.d.']))
        sprite(spr(rows, {'a': '#dcd8cc', 'A': '#f4f0e6', 'd': '#bdb8aa'}, True, False), c, r, z, dx=int(round(3 * np.sin(tt * 5 + i * 2))), dy=-int(tt * rise), bias=2.0)
def flag(c, r, pole=86, cols=(0xd2553e, 0xa8322a, 0x7a221c), size=(30, 17), emblem=None):
    """旗杆＋隨風飄的旗。cols＝旗面（亮, 本色, 暗）三個整數色；emblem＝一張 16×16 的圖示（例如 icon('f_star')），取中間 12×12 印成金色。"""
    box(c - 0.04, c + 0.04, r - 0.04, r + 0.04, 0, pole, hx('#8a5e3c'), hx('#7c5335'), hx('#523621'))
    fw_, fh_ = size; fa = np.full((fh_ + 8, fw_), -1, np.int64)
    for x in range(fw_):
        wv = np.sin(PH * 2 - x * 0.42); yo = 4 + int(round(2.4 * wv * x / fw_)); hg = fh_ - (x * 5) // fw_
        for y in range(hg): fa[yo + y, fw_ - 1 - x] = ((0xe6c15a if wv > -0.4 else 0xb8892e) if (y < 2 or y >= hg - 2) else (cols[0] if wv > 0.35 else (cols[1] if wv > -0.4 else cols[2])))
    if emblem is not None: x0 = fw_ // 2 - 2; fa[5:17, x0:x0 + 12] = np.where(emblem[2:14, 2:14] >= 0, 0xe6c15a, fa[5:17, x0:x0 + 12])
    sprite(fa, c, r, pole - fh_ - 7, outline=True, dx=-fw_ // 2 - 1, bias=1.0)
def cart(c, r):      # 停著的板車：車板 1.7×0.8 格、高 13 px，車把朝東。車上的貨由場景自己擺（z=13）
    box(c, c + 1.7, r, r + 0.8, 9, 13, plank_top(c, r, True, pw=9), planks(54, 4, WOOD, 9), hx('#523621'))
    for rr in (r + 0.03, r + 0.72): box(c + 1.7, c + 2.6, rr, rr + 0.06, 10, 12, hx('#a67a50'), hx('#7c5335'), hx('#523621'), shadow=False)
    box(c + 1.55, c + 1.65, r + 0.35, r + 0.45, 0, 9, hx('#7c5335'), hx('#6b4a30'), hx('#3a2619'), outline=False)
    sprite(WHEEL, c + 0.65, r + 0.85, 0, dy=2, bias=2.0)
