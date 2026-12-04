#!/usr/bin/env python3
# 《山海錄》居民模板（大頭人物，40×58 px，正面站姿）。畫風＝製作人 2026-12-04 選定的「B」：
# 逐格手畫、光從左上來；外框不用黑線，用旁邊顏色的深色；眼睛小、不畫粗眉。
#
# 模板＝一種居民的畫法（身形、衣服款式、髮型／帽子、道具）。同一個模板給不同的種子就是不同的人：
# 膚色、髮色、衣服配色、眼睛、嘴、腮紅、痣／鬍渣、道具有無……同一個種子永遠是同一個人。
#
#   import folk
#   a = folk.make('窯工', seed=1234)        # 40×58 的整數陣列，每格 0xRRGGBB，-1＝透明；seed=None＝基本款
#   a = folk.resident('woman', seed='np_x') # 照遊戲的五種人形（man／woman／elder／child／soldier）挑模板
#   folk.options('窯工')                    # 這個模板有哪些可變的東西
#
#   python3 tools/folk/folk.py check             自我檢查
#   python3 tools/folk/folk.py sheet <out.png>   每個模板一列：基本款＋6 個種子（放大 4 倍，旁邊 1 倍）
#   python3 tools/folk/folk.py one <模板> <種子> <out.png>
#
# 還沒有：背面、側面、走路的格（只有正面站姿），所以還沒接進遊戲。需要 numpy、Pillow。
import sys, hashlib
import numpy as np

W, H, OX, OY = 40, 58, 5, 13      # 畫布；畫的時候用的座標 (x, y) 加上 (OX, OY) 才是畫布上的位置。腳底在 y=41
PAL = {'0': '#1d1a16', 's': '#8a5038', 'S': '#c98a62', 'T': '#e8b088', 'U': '#f6d0a8', 'B': '#e89880',
       'a': '#6e5226', 'b': '#a8853c', 'c': '#d2b05c', 'd': '#ecd488', 'h': '#26222a', 'H': '#3e3844',
       'p': '#25344a', 'q': '#3a5270', 'r': '#567a9c', 't': '#7ea2be', 'm': '#6e1c18', 'n': '#a8322a', 'o': '#d2553e',
       'k': '#3a2619', 'l': '#6b4a30', 'L': '#946845', 'x': '#2a2830', 'y': '#44424c', 'z': '#5e5c68',
       'g': '#b8892e', 'G': '#e6c15a', 'w': '#d8cfb8', 'W': '#f0e9d6', 'v': '#b0a58e', 'e': '#f8f4e8',
       '5': '#3c4250', '6': '#6a7284', '7': '#9aa4b4', '8': '#d4dce6', 'i': '#2e7a52', 'j': '#6cc088',
       '1': '#26222a', '2': '#3e3844', '9': '#6e1c18', '3': '#a8322a', '4': '#d2553e'}      # 1、2＝黑布（帽、鞋），9、3、4＝紅果：不跟著髮色、衣色變
# 可換的顏色。膚色：s S T U 是暗到亮、B 是腮紅
SKIN = {'mid': {}, 'tan': {'s': '#6e3e2a', 'S': '#a86c48', 'T': '#c89466', 'U': '#e2b486', 'B': '#c87a5a'},
        'pale': {'s': '#a06a54', 'S': '#dca888', 'T': '#f4cdb0', 'U': '#fde6d0', 'B': '#f29a94'}}
HAIR = {'black': ('#26222a', '#3e3844'), 'brown': ('#33221a', '#57402f'), 'chestnut': ('#4a2c1c', '#70482e'), 'ink': ('#1c2230', '#343e52'), 'grey': ('#5a585e', '#86848a')}
CL = {'indigo': '25344a 3a5270 567a9c 7ea2be', 'soot': '2c2622 463c34 62564a 80725f', 'brown': '3a3028 564838 74624c 927e62', 'green': '2c5040 427058 5e9478 86b898',
      'purple': '3c2450 5a3a78 7c56a0 a47cc4', 'white': '7e8a8e b4c0c0 dce4e0 f6f8f2', 'pale': '5a6a80 9aa8b8 c8d2dc eef2f4', 'rag': '3e3a30 5a5444 787058 968c70',
      'ochre': '7a5a1e a8842e d0aa4a ecd07a', 'maroon': '4a1e22 6e2e30 944440 b86a5c', 'teal': '1e4444 2e6464 4a8a86 74b0a8', 'moss': '34401e 4e5e2e 6e8044 94a468',
      'plum': '44203a 663258 8a4c78 ae749c', 'grey': '3a3c44 565a64 787e88 a0a6ae', 'cream': '8a7a5a b8a880 dccfa8 f2e8cc'}
AC = {'red': '6e1c18 a8322a d2553e', 'pink': 'a04868 d0708c eea0b4', 'blue': '2c4a7a 4a74b0 7aa0d4', 'navy': '1e2c48 2e4470 4a66a0', 'cap': '22304e 3a5282 5c7ab0',
      'green': '1e4a34 2e7a52 58a878', 'ochre': '7a5a1e b8892e e6c15a', 'lilac': '5a3e7a 8662a8 b490d0', 'plum': '5a2040 883060 b85888', 'black': '1e1c24 302e3a 46424e', 'brown': '4a3020 6e4a30 946845'}
def cl(name): return dict(zip('pqrt', ('#' + s for s in CL[name].split())))      # 主要的布料：暗到亮四階
def ac(name): return dict(zip('mno', ('#' + s for s in AC[name].split())))       # 配色：暗到亮三階
# 眼睛：四列，左眼三格、右眼三格。e＝眼白的亮點、k＝眼珠（深褐）、h＝睫毛或眉（跟髮色）
EYES = {'big': [('___', '___'), ('_ek', 'ek_'), ('_kk', 'kk_'), ('_kk', 'kk_')], 'lady': [('___', '___'), ('hkk', 'kkh'), ('_ek', 'ek_'), ('_kk', 'kk_')],
        'old': [('WwW', 'WwW'), ('___', '___'), ('_k_', '_k_'), ('k_k', 'k_k')], 'happy': [('___', '___'), ('___', '___'), ('_k_', '_k_'), ('k_k', 'k_k')],
        'stern': [('h__', '__h'), ('_hh', 'hh_'), ('_ek', 'ek_'), ('_kk', 'kk_')], 'kid': [('___', '___'), ('_ek', 'ek_'), ('_kk', 'kk_'), ('_kk', 'kk_')],
        'sleepy': [('___', '___'), ('___', '___'), ('_kk', 'kk_'), ('___', '___')], 'calm': [('___', '___'), ('___', '___'), ('kkk', 'kkk'), ('___', '___')],
        'soft': [('___', '___'), ('_ek', 'ek_'), ('_kk', 'kk_'), ('___', '___')]}


def rnd(*k): return int(hashlib.md5('|'.join(map(str, k)).encode()).hexdigest()[:8], 16)      # 種子 → 固定的整數（crc32 太規律，各項會連動）


def sh(w, k='tprq'):      # 一列布：左邊兩格亮、右邊兩格暗
    a = (w - 3) // 2; return k[0] * 2 + k[2] * a + k[3] * (w - 4 - a) + k[1] * 2


class C:      # 一張畫布：P 放一列字（'_' 跳過、' ' 擦掉），R 連放好幾列，B 放一塊布
    def __init__(s, **pal): s.g = {}; s.pal = dict(PAL); s.pal.update(pal)
    def P(s, y, x, t):
        for i, ch in enumerate(t):
            if ch == '_': continue
            if ch == ' ': s.g.pop((x + i, y), None)
            else: s.g[(x + i, y)] = ch
    def R(s, y0, y1, x, t):
        for y in range(y0, y1 + 1): s.P(y, x, t)
    def B(s, y0, y1, x, w, k='tprq'): s.R(y0, y1, x, sh(w, k))
    def arr(s):      # 上色＋描邊：先描一圈黑框，再把最外面那一圈換成旁邊顏色的深色（夾在裡面的縫，例如兩腿之間，留黑）
        a = np.full((H, W), -1, np.int64); black = int(PAL['0'][1:], 16)
        for (x, y), ch in s.g.items():
            assert 0 < x + OX < W - 1 and 0 < y + OY < H - 1, ('畫出界', x, y)
            a[y + OY, x + OX] = int(s.pal[ch][1:], 16)
        f = a >= 0; n = np.zeros_like(f); n[1:] |= f[:-1]; n[:-1] |= f[1:]; n[:, 1:] |= f[:, :-1]; n[:, :-1] |= f[:, 1:]
        a[n & ~f] = black; out = a.copy()
        for y, x in zip(*np.nonzero(a == black)):
            nb = [(j, i) for j, i in ((y + 1, x), (y, x + 1), (y - 1, x), (y, x - 1))]
            if all(0 <= j < H and 0 <= i < W and a[j, i] != -1 for j, i in nb): continue
            col = [a[j, i] for j, i in nb if 0 <= j < H and 0 <= i < W and a[j, i] >= 0 and a[j, i] != black]
            if col: c = col[0]; out[y, x] = (int((c >> 16 & 255) * 0.42) << 16) | (int((c >> 8 & 255) * 0.33) << 8) | int((c & 255) * 0.33)
        return out


class V:      # 一個人的變化：pick(哪一項, 選項) 照種子挑；沒給種子就拿第一個（基本款）。over 可以指定某一項
    def __init__(s, name, seed, over): s.name, s.seed, s.over, s.opts, s.got = name, seed, over, {}, {}
    def pick(s, key, options):
        s.opts[key] = options
        if key in s.over: r = s.over[key]
        elif s.seed is None: r = options[0]
        else: r = options[rnd(s.name, s.seed, key) % len(options)]
        s.got[key] = r; return r
    def new(s, skins, hairs, **pal):      # 開一張畫布：膚色、髮色照種子
        c = C(**pal); c.pal.update(SKIN[s.pick('膚色', skins)]); h = HAIR[s.pick('髮色', hairs)]; c.pal.update(h=h[0], H=h[1]); return c
    def face(s, c, y, eyes, mouth, blush=(True, False), bald=False, marks=('', '', '', '痣')):
        face(c, y, s.pick('眼睛', list(eyes)), s.pick('嘴', list(mouth)), s.pick('腮紅', list(blush)), bald)
        m = s.pick('臉上', list(marks))
        if m == '痣': c.P(y + 6, 18, 's')
        if m == '鬍渣': c.P(y + 6, 10, 'S'); c.P(y + 6, 19, 's'); c.P(y + 7, 10, 'SsSS__SsSs'); c.P(y + 8, 12, 'sSssSs')
        if m == '皺紋': c.P(y + 4, 9, 'S'); c.P(y + 4, 20, 's'); c.P(y + 6, 11, 'S'); c.P(y + 6, 18, 's')


def face(c, y=10, eyes='big', mouth='n', blush=True, bald=False):      # 共用的臉：寬 12～14、高 9
    c.P(y, 9, 's' + 'S' * 10 + 's')
    c.R(y + 1, y + 4, 9, 'T' * 11 + 'S')
    c.P(y + 5, 8, 'T' * 12 + 'SS'); c.P(y + 6, 8, 'T' * 11 + 'SSS'); c.P(y + 7, 9, 'T' * 9 + 'SSS'); c.P(y + 8, 11, 'SSSSSSss')
    for k, (l, r) in enumerate(EYES[eyes]): c.P(y + 1 + k, 10, l); c.P(y + 1 + k, 17, r)
    if blush: c.P(y + 5, 10, 'BB'); c.P(y + 5, 18, 'BB')
    c.P(y + 5, 14, 'S')
    if mouth == 'n': c.P(y + 6, 14, 'ss')
    if mouth == 'red': c.P(y + 6, 14, '33')      # 嘴用固定的紅（9、3），不跟衣色
    if mouth == 'open': c.P(y + 6, 13, '3993'); c.P(y + 7, 14, '33')
    if mouth == 'smile': c.P(y + 6, 13, 's__s'); c.P(y + 7, 14, 'ss')
    if bald: c.R(y, y + 4, 8, 'T'); c.R(y, y + 4, 21, 'S')
def skull(c, t):      # 光頭的頭頂
    c.P(t, 11, 'UUTTTTSS'); c.P(t + 1, 9, 'TUUUTTTTTTSS'); c.P(t + 2, 8, 'TUUTTTTTTTTTSS'); c.P(t + 3, 8, 'TUTTTTTTTTTTSS')
def dome(c, t, n=5, k='hH'):   # 有頭髮的頭頂＋兩側鬢髮（n 列）
    a, b = k
    c.P(t, 10, a + b * 4 + a * 5); c.P(t + 1, 8, a + b * 6 + a * 7); c.P(t + 2, 7, a + b * 7 + a * 8); c.P(t + 3, 7, a + b * 6 + a * 9)
    c.R(t + 4, t + 3 + n, 7, a + b); c.R(t + 4, t + 3 + n, 21, a + a)
def legs(c, y=32, n=4, wrap=True):      # 褲子 n 列、綁腿（或褲管）到腳踝、布鞋
    c.R(y, y + n - 1, 9, 'zyyyx'); c.R(y, y + n - 1, 16, 'yyyxx'); c.R(y, y + 1, 14, 'xx')
    for k in range(y + n, 40):
        if wrap: c.P(k, 9, 'Wwwwv' if (k - y) % 2 == 0 else 'wvvvv'); c.P(k, 16, 'wwwvv' if (k - y) % 2 == 0 else 'vvvvv')
        else: c.P(k, 9, 'zyyyx'); c.P(k, 16, 'yyyxx')
    c.P(40, 8, 'lLLllk'); c.P(40, 16, 'lLllkk'); c.P(41, 8, 'kllkkk'); c.P(41, 16, 'kllkkk')
def boots(c, y=33):      # 短褲管＋皮靴
    c.R(y, 35, 9, 'zyyyx'); c.R(y, 35, 16, 'yyyxx'); c.R(y, y + 1, 14, 'xx'); c.R(36, 39, 9, 'lLLlk'); c.R(36, 39, 16, 'lLllk'); c.P(36, 9, 'LLLLl'); c.P(36, 16, 'LLLll')
    c.P(40, 8, 'lLLllk'); c.P(40, 16, 'lLllkk'); c.P(41, 8, 'kllkkk'); c.P(41, 16, 'kllkkk')
def basket(c):      # 手上提的竹籃（右手邊）
    c.P(29, 22, 'baab'); c.P(30, 21, 'b'); c.P(30, 26, 'a'); c.P(31, 21, 'dccbba'); c.P(32, 21, 'cbcbab'); c.P(33, 22, 'bbaa'); c.P(30, 22, 'ojio')


# ================= 原本的十個 =================
def smith(v):   # 鐵匠：壯、光頭紮頭巾、大鬍子、赤膊皮圍裙、大鎚拄地
    c = v.new(['tan', 'mid'], ['black', 'brown', 'chestnut'], **cl(v.pick('衣色', ['soot', 'indigo', 'brown', 'moss'])), **ac(v.pick('頭巾', ['red', 'blue', 'ochre', 'green', 'black'])))
    legs(c, 32, 8, False)
    c.P(19, 5, 'UTT'); c.P(19, 8, sh(14)); c.P(19, 22, 'TSS'); c.P(20, 4, 'UUTS'); c.P(20, 8, sh(14)); c.P(20, 22, 'TTSs')
    c.R(21, 28, 4, 'UTTS'); c.R(21, 28, 22, 'TTSs'); c.R(23, 25, 4, 'UUTS')
    c.R(21, 31, 8, 'rq' + 'LLLllllllk' + 'qp'); c.P(21, 8, 'rqrLLllllkqqqp'); c.P(20, 11, 'L'); c.P(20, 18, 'k'); c.P(19, 11, 'L'); c.P(19, 18, 'k')
    c.P(28, 8, 'rqkkkkkkkkkkqp'); c.R(32, 35, 10, 'LLLllllllk'); c.P(36, 10, 'kkkkkkkkkk')
    if v.pick('大鎚', [True, True, False]): c.R(24, 36, 25, 'Lk'); c.R(37, 41, 22, '8776665'); c.P(37, 22, '8888776'); c.P(41, 22, '6665555'); c.R(38, 40, 25, '5')
    c.P(29, 4, 'UTTS'); c.P(30, 5, 'TSs'); c.P(29, 23, 'UTSs'); c.P(30, 23, 'TSss')
    skull(c, 6); v.face(c, 10, ['stern', 'calm', 'sleepy'], ['n'], [True, False], bald=True, marks=['', '', '皺紋'])
    c.P(9, 8, 'onnnnnnnnnnnmm'); c.P(9, 22, 'nm'); c.P(10, 22, 'om'); c.P(11, 23, 'm')
    b = v.pick('鬍子', ['大鬍子', '大鬍子', '短鬚', '沒有'])
    if b == '大鬍子': c.P(15, 8, 'hH'); c.P(15, 20, 'hh'); c.P(16, 8, 'hHHHHhsshhhhhh'); c.P(17, 8, 'hHHHHHhhhhhhhh'); c.P(18, 9, 'hHHHHhhhhhhh'); c.P(19, 10, 'hHHHhhhhhh'); c.P(20, 12, 'hHhhhh')
    if b == '短鬚': c.P(15, 12, 'hH__hh'); c.P(16, 12, 'h____h'); c.P(17, 12, 'hHHhhh'); c.P(18, 13, 'hHhh')
    return c
def lady(v):    # 姑娘：雙髻簪花、粉襖綠裙、提竹籃
    a, k = v.pick('衣色', [('pink', 'green'), ('blue', 'ochre'), ('lilac', 'white'), ('red', 'indigo'), ('green', 'cream'), ('ochre', 'maroon'), ('pink', 'teal')])
    c = v.new(['pale', 'mid'], ['black', 'brown', 'chestnut', 'ink'], **ac(a), **cl(k)); c.pal['3'] = '#d0708c'      # 姑娘的嘴是粉的
    c.P(19, 8, 'onnnnWWWnnnmmm'); c.P(20, 7, 'onnnnnnWWnnnmmmm')
    for y, s in zip(range(21, 26), ('mnnnnWnnnm', 'mnnnWnnnnm', 'mnnWnnnnnm', 'mnWnnnnnnm', 'mnnnnnnnnm')): c.P(y, 7, 'onn'); c.P(y, 10, s); c.P(y, 20, 'nnm')
    c.P(26, 7, 'onn'); c.P(26, 10, 'gGGGGGGGGg'); c.P(26, 20, 'nnm'); c.P(27, 7, 'mmm'); c.P(27, 20, 'mmm'); c.P(27, 10, 'ttrrrrqqqp')
    c.R(28, 30, 9, 'ttrrrrrqqqqp'); c.R(31, 35, 8, 'ttrrqrrrrqrqqp'); c.R(36, 39, 7, 'ttrrrqrrrrrqrqqp'); c.P(40, 7, 'qqqqqpqqqqqpqppp'); c.P(41, 10, 'nm'); c.P(41, 18, 'nm')
    c.R(27, 32, 14, 'Gg'); c.P(33, 14, 'g')
    c.P(28, 7, 'UT'); c.P(28, 21, 'TS')
    if v.pick('竹籃', [True, True, False]): basket(c)
    st = v.pick('髮式', ['雙髻', '雙髻', '單髻', '垂辮'])
    if st == '雙髻': c.P(3, 7, 'hHh'); c.P(3, 20, 'hHh'); c.P(4, 6, 'hHHhh'); c.P(4, 19, 'hHHhh'); c.P(5, 6, 'hHhhh'); c.P(5, 19, 'hHhhh')
    if st == '單髻': c.P(2, 13, 'hHhh'); c.P(3, 12, 'hHHhhh'); c.P(4, 12, 'hHHhhh'); c.P(5, 13, 'onnm')
    if st == '垂辮': c.R(19, 27, 23, 'hH'); c.P(28, 23, 'on'); c.P(29, 23, 'hh'); c.P(30, 24, 'h')
    dome(c, 6, 8); v.face(c, 10, ['lady', 'big', 'soft', 'happy', 'kid'], ['red', 'n', 'smile'], [True, True, False]); c.P(10, 9, 'hHhHHhhHhhhh'); c.P(11, 9, 'h'); c.P(11, 20, 'h'); c.P(12, 9, 'h'); c.P(12, 20, 'h')
    c.P(18, 7, 'h'); c.P(18, 22, 'h'); c.P(7, 8, 'oG'); c.P(8, 8, 'no'); c.P(6, 12, 'gG'); c.P(6, 16, 'Gg')
    return c
def elder(v):   # 老翁：駝背矮小、禿頂白鬢、長白鬚、拄拐杖
    c = v.new(['mid', 'tan', 'pale'], ['black'], **cl(v.pick('衣色', ['brown', 'grey', 'moss', 'plum', 'indigo'])), **ac(v.pick('腰帶', ['red', 'ochre', 'navy', 'black'])))
    c.P(22, 6, sh(18)); c.B(23, 36, 8, 14); c.B(37, 39, 7, 16); c.R(32, 39, 12, 'q'); c.R(32, 39, 17, 'p'); c.P(40, 7, 'qqqqqpqqqqpppppp'); c.P(41, 9, 'lkk'); c.P(41, 17, 'lkk')
    c.P(31, 8, 'onnnnnnnnnmmmm'); c.R(23, 30, 22, 'qqp'); c.P(31, 22, 'ppp'); c.P(21, 19, 'qqpp'); c.P(20, 20, 'qp')
    c.R(24, 41, 2, 'Lk'); c.P(22, 1, 'LLlk'); c.P(23, 1, 'Llkk')
    c.R(23, 24, 5, 'trq'); c.P(25, 5, 'rqq'); c.P(26, 5, 'qpp'); c.P(25, 2, 'UTS'); c.P(26, 2, 'TSs')
    skull(c, 9); v.face(c, 13, ['old', 'happy', 'sleepy'], ['n'], [True, False], bald=True, marks=['', '皺紋', '痣'])
    c.R(12, 17, 7, 'Ww'); c.R(12, 17, 21, 'wv'); c.P(11, 7, 'W'); c.P(11, 22, 'v')
    c.P(19, 9, 'WWwwWssWwwvv'); c.P(20, 9, 'WWWWwwwwwvvv'); c.R(21, 22, 10, 'WWWwwwwvvv')
    if v.pick('鬍鬚', ['長', '長', '短']) == '長': c.R(23, 24, 11, 'WWwwwwvv'); c.P(25, 12, 'Wwwwvv'); c.P(26, 13, 'Wwwv'); c.P(27, 14, 'wv')
    else: c.P(23, 12, 'Wwwwvv'); c.P(24, 14, 'wv')
    return c
def kid(v):     # 孩童：頭大身小、沖天辮、紅肚兜衫、糖葫蘆
    c = v.new(['mid', 'pale', 'tan'], ['black', 'brown'], x='#28344c', y='#3c4e70', z='#566c94', **ac(v.pick('衣色', ['red', 'green', 'blue', 'ochre', 'plum'])))
    c.R(34, 37, 10, 'zyyx'); c.R(34, 37, 16, 'yyxx'); c.P(34, 14, 'xx'); c.R(38, 39, 10, 'Wwwv'); c.R(38, 39, 16, 'wwvv')
    c.P(40, 9, 'lLLlk'); c.P(40, 16, 'lLlkk'); c.P(41, 9, 'kllkk'); c.P(41, 16, 'kllkk')
    c.P(26, 8, 'onnnnnnnnnnmmm'); c.R(27, 33, 10, 'onnnnnnnmm'); c.R(27, 29, 7, 'onn'); c.R(27, 29, 20, 'nnm'); c.R(27, 33, 9, 'm'); c.P(33, 10, 'GgGgGgGgGg')
    c.P(28, 13, 'gGGg'); c.P(29, 13, 'GggG'); c.P(30, 14, 'gg')
    c.P(30, 7, 'UTS'); c.P(31, 7, 'TSs')
    if v.pick('糖葫蘆', [True, False]):
        c.R(15, 34, 24, 'L')
        for y in (16, 19, 22, 25): c.P(y, 23, 'e43'); c.P(y + 1, 23, '339')
        c.P(30, 21, 'UTTS'); c.P(31, 22, 'TSs')
    else: c.P(30, 20, 'UTS'); c.P(31, 21, 'Ss')
    skull(c, 13); v.face(c, 17, ['kid', 'big', 'happy', 'soft'], ['open', 'smile', 'n'], [False], bald=True, marks=[''])
    st = v.pick('髮式', ['沖天辮', '沖天辮', '桃子頭'])
    if st == '沖天辮': c.P(10, 14, 'Hh'); c.P(11, 13, 'hHHh'); c.P(12, 13, 'onnm'); c.P(13, 12, 'hHHhhh'); c.P(14, 12, 'hHhhhh')
    else: c.P(13, 11, 'hHHHhhhh'); c.P(14, 10, 'hHHHHhhhhh'); c.P(15, 11, 'hHHhhhhh'); c.P(16, 12, 'hHhhhh'); c.P(17, 13, 'hhhh')
    c.P(16, 6, 'hH'); c.P(17, 6, 'hH'); c.P(18, 6, 'nm'); c.P(19, 7, 'h'); c.P(16, 22, 'hh'); c.P(17, 22, 'hh'); c.P(18, 22, 'nm'); c.P(19, 22, 'h')
    c.P(22, 9, 'BBB'); c.P(22, 18, 'BBB')
    return c
def guard(v):   # 衛兵：高、鐵盔紅纓、札甲、長槍
    c = v.new(['mid', 'tan', 'pale'], ['black', 'brown'], x='#3a1c1c', y='#5a2a26', z='#7a3a30', **ac(v.pick('纓色', ['red', 'red', 'blue', 'green', 'ochre'])))
    c.R(33, 35, 9, 'zyyyx'); c.R(33, 35, 16, 'yyyxx'); c.R(36, 39, 9, 'lLLlk'); c.R(36, 39, 16, 'lLllk'); c.P(36, 9, 'LLLLl'); c.P(36, 16, 'LLLll')
    c.P(40, 8, 'lLLllk'); c.P(40, 16, 'lLllkk'); c.P(41, 8, 'kllkkk'); c.P(41, 16, 'kllkkk')
    c.P(16, 9, 'onnnnnnnnmmm')
    for y in range(17, 26): c.P(y, 9, ('877766766655', '766666665555', '555555555555')[(y - 17) % 3]); c.P(y, 8, '5'); c.P(y, 21, '5')
    c.P(26, 8, 'kllllGGllllkkk'); c.R(27, 31, 8, '87766766766555'); c.P(29, 8, '55555555555555'); c.P(32, 8, 'onnnnnnnnmmmmm'); c.R(27, 32, 14, '55')
    c.R(21, 26, 5, 'onn'); c.R(21, 26, 22, 'nmm'); c.R(27, 28, 5, '876'); c.R(27, 28, 22, '765')
    c.P(17, 5, '877'); c.P(17, 22, '766'); c.R(18, 19, 4, '8776'); c.R(18, 19, 22, '7665'); c.P(20, 4, '6655'); c.P(20, 22, '6555')
    c.P(29, 5, 'UTS'); c.P(30, 5, 'TSs')
    c.R(-2, 41, 26, 'Lk'); c.P(-11, 26, '8'); c.P(-10, 26, '87'); c.P(-9, 25, '8876'); c.R(-8, -7, 25, '8776'); c.P(-6, 26, '76'); c.P(-5, 25, 'onnm'); c.P(-4, 25, 'nnmm'); c.P(-3, 26, 'nm')
    c.P(29, 24, 'UTSs'); c.P(30, 24, 'TSss')
    v.face(c, 8, ['stern', 'calm', 'big', 'sleepy'], ['n'], [True, False], marks=['', '', '鬍渣'])
    if v.pick('鬍子', [True, True, False]): c.P(13, 11, 'Hhh'); c.P(13, 15, 'hhh'); c.P(15, 14, 'hh')
    c.P(2, 11, '87776655'); c.P(3, 9, '877777666655'); c.P(4, 8, '88777777666655'); c.P(5, 7, '8877777776666555'); c.P(6, 7, '8777777776666655'); c.P(7, 7, 'gGGGGGGGGGgggggg')
    c.R(8, 13, 7, '76'); c.R(8, 13, 21, '65'); c.P(14, 7, '6'); c.P(14, 22, '5'); c.P(8, 9, '555555555555')
    c.P(1, 14, '87'); c.P(0, 14, 'nm'); c.P(-1, 13, 'onnm'); c.P(-2, 13, 'onnm'); c.P(-3, 14, 'on')
    return c
def merchant(v):  # 胖商人：圓肚、紫綢袍金邊、黑員外帽、八字鬍、攏袖
    c = v.new(['mid', 'pale', 'tan'], ['black', 'brown', 'grey'], **cl(v.pick('衣色', ['purple', 'maroon', 'teal', 'indigo', 'moss', 'brown'])))
    c.P(19, 6, sh(18)); c.B(20, 23, 6, 18); c.B(24, 32, 5, 20); c.B(33, 38, 6, 18); c.P(39, 6, 'gGGGGGGGGGgggggggg')
    c.P(40, 8, '1221'); c.P(40, 18, '1211'); c.P(41, 7, '11111'); c.P(41, 18, '11111')
    c.P(19, 11, 'GWWWWWWg'); c.P(20, 12, 'GWWWWg'); c.P(21, 13, 'GWWg'); c.P(22, 14, 'Gg'); c.R(23, 38, 14, 'G')
    c.R(20, 24, 3, 'ttr'); c.R(20, 24, 24, 'qpp')
    c.P(25, 3, 't' * 11 + 'r' * 7 + 'q' * 6); c.R(26, 28, 3, 'ttrrrrrrrGg' + '00' + 'Ggrrrqqqqqp'); c.P(29, 3, 'p' * 24)
    c.P(30, 14, 'G'); c.P(31, 13, 'jji'); c.P(32, 13, 'jii'); c.P(33, 14, 'n'); c.P(34, 14, 'n')
    v.face(c, 10, ['happy', 'calm', 'soft', 'sleepy'], ['smile', 'n'], [True, False]); c.R(15, 16, 7, 'T'); c.R(15, 16, 22, 'S'); c.P(17, 8, 'T'); c.P(17, 21, 'S'); c.P(18, 10, 'TTTTTTTSSS')
    b = v.pick('鬍子', ['山羊鬚', '八字鬍', '沒有'])
    if b == '山羊鬚': c.P(18, 14, 'hh'); c.P(19, 14, 'h')
    if b == '八字鬍': c.P(16, 11, 'hh'); c.P(16, 17, 'hh'); c.P(17, 10, 'h'); c.P(17, 19, 'h')
    c.P(4, 10, '2222111111'); c.R(5, 6, 8, '12222211111111'); c.P(7, 7, '1222222111111111'); c.P(8, 7, '1222222ji1111111'); c.P(9, 7, '1111111111111111')
    c.R(10, 13, 7, 'hH'); c.R(10, 13, 21, 'hh')
    return c
def taoist(v):  # 道士／郎中：高髻橫簪、白袍藍緣寬袖、長鬚、拂塵
    c = v.new(['mid', 'pale', 'tan'], ['black', 'brown', 'grey'], **cl(v.pick('衣色', ['pale', 'cream', 'grey', 'white'])), **ac(v.pick('緣色', ['navy', 'black', 'green', 'plum', 'brown'])))
    c.P(19, 6, sh(18)); c.B(20, 31, 8, 14); c.B(32, 39, 7, 16); c.R(30, 39, 11, 'q'); c.R(30, 39, 18, 'p'); c.P(40, 7, 'onnnnnnnnnnmmmmm'); c.P(41, 9, '121'); c.P(41, 17, '121')
    c.P(19, 10, 'onnnnnnnnm'); c.P(20, 11, 'onWWWWnm'); c.P(21, 12, 'onWWnm'); c.P(22, 13, 'onnm'); c.P(23, 14, 'nm')
    c.P(27, 8, 'onnnnnnnnnmmmm'); c.P(28, 8, 'nnnnnnnnmmmmmm'); c.R(29, 35, 13, 'nm'); c.P(36, 13, 'm')
    c.R(20, 24, 5, 'ttr'); c.R(25, 28, 4, 'ttrq'); c.R(29, 31, 3, 'ttrrq'); c.P(32, 3, 'onnmm')
    c.R(20, 24, 22, 'rqp'); c.R(25, 27, 22, 'rqqp'); c.P(28, 22, 'nmmm')
    if v.pick('拂塵', [True, False]): c.P(10, 24, 'WW'); c.P(11, 24, 'WWw'); c.P(12, 25, 'WWw'); c.P(13, 26, 'WWw'); c.R(14, 22, 27, 'Wwv'); c.P(23, 27, 'wv'); c.P(24, 28, 'v'); c.R(13, 33, 24, 'Lk'); c.P(12, 24, 'Gg')
    c.P(29, 23, 'UTS'); c.P(30, 23, 'TSs')
    dome(c, 6, 5); v.face(c, 10, ['calm', 'sleepy', 'soft', 'stern'], ['n'], [False, False, True], marks=['', '', '皺紋', '痣'])
    c.P(2, 13, 'hHhh'); c.P(3, 12, 'hHHhhh'); c.P(4, 12, 'hHHhhh'); c.P(5, 13, 'hHhh'); c.P(4, 9, 'GGG'); c.P(4, 18, 'ggg')
    b = v.pick('鬍鬚', ['長鬚', '長鬚', '八字鬍', '沒有'])
    if b != '沒有': c.P(16, 11, 'hh'); c.P(16, 17, 'hh'); c.P(17, 10, 'h'); c.P(17, 19, 'h')
    if b == '長鬚': c.P(18, 10, 'h'); c.P(18, 19, 'h'); c.R(17, 22, 13, 'hHhh'); c.P(23, 14, 'Hh'); c.P(24, 14, 'h')
    return c
def beggar(v):  # 乞丐：亂髮、補丁破衣、赤腳、破碗、青竹棒
    c = v.new(['tan', 'mid'], ['black', 'brown', 'chestnut', 'grey'], x='#34302c', y='#4c4640', z='#645c54', **cl(v.pick('衣色', ['rag', 'soot', 'brown', 'moss'])))
    c.R(33, 36, 9, 'zyyyx'); c.R(33, 36, 16, 'yyyxx'); c.R(37, 39, 10, 'TTS'); c.R(37, 39, 17, 'TSs'); c.P(37, 9, 'z_y_x'); c.P(37, 16, 'y_y_x')
    c.P(40, 9, 'UTTS'); c.P(40, 16, 'TTSs'); c.P(41, 8, 'TTTSs'); c.P(41, 16, 'TTSSs')
    c.P(21, 6, sh(18)); c.B(22, 31, 9, 12); c.P(32, 9, 'tr_rrq_qqq_p'); c.P(33, 9, 't__r___q__p_')
    c.R(22, 25, 5, 'ttr'); c.R(22, 25, 8, 'p'); c.R(22, 25, 21, 'p'); c.R(22, 25, 22, 'rqp'); c.P(26, 5, 't_r'); c.P(26, 22, 'r_p')
    c.R(26, 29, 5, 'UTS'); c.R(26, 29, 22, 'TSs'); c.P(26, 5, 'tTr'); c.P(26, 22, 'rSp')
    c.P(24, 11, 'onn'); c.P(25, 11, 'nnm'); c.P(27, 16, 'zyy'); c.P(28, 16, 'yyx'); c.P(22, 17, 'ba'); c.P(23, 17, 'aa')
    c.P(30, 9, 'cbcbcbcbcbab'); c.P(31, 13, 'cb'); c.P(32, 13, 'b')
    if v.pick('竹棒', [True, True, False]):
        c.R(12, 41, 2, 'ji')
        for y in (16, 23, 30, 37): c.P(y, 2, 'ii')
    c.P(30, 2, 'UTTS'); c.P(31, 3, 'TSs')
    if v.pick('破碗', [True, True, False]): c.P(30, 21, 'wWWWwv'); c.P(31, 21, 'vwwvvv'); c.P(32, 22, 'vvvv'); c.P(30, 22, 'TS')
    else: c.P(30, 22, 'TSs'); c.P(31, 22, 'Ss')
    dome(c, 8, 7); v.face(c, 12, ['sleepy', 'calm', 'happy', 'big'], ['n', 'smile'], [False], marks=['', '鬍渣', '痣'])
    c.P(6, 9, 'h'); c.P(6, 13, 'hH'); c.P(6, 18, 'h'); c.P(7, 8, 'hH_hHHh_hhh'); c.P(7, 20, 'h'); c.P(9, 6, 'h'); c.P(10, 23, 'h')
    c.P(12, 9, 'hH_hHH_hh_hh'); c.P(13, 9, 'h'); c.P(13, 13, 'h'); c.P(13, 20, 'h')
    c.P(14, 6, 'h'); c.P(16, 6, 'h'); c.P(15, 23, 'h'); c.P(17, 23, 'h'); c.P(19, 7, 'hH'); c.P(19, 21, 'hh'); c.P(20, 8, 'h'); c.P(20, 21, 'h')
    c.P(18, 10, 'S'); c.P(18, 19, 's'); c.P(19, 11, 'S_s'); c.P(19, 16, 's_s'); c.P(17, 9, 'S'); c.P(17, 20, 's')
    return c
def heroine(v):  # 女俠：高馬尾紅髮帶、紅衣黑緣、護腕長靴、長劍斜垂
    c = v.new(['pale', 'mid', 'tan'], ['black', 'brown', 'chestnut', 'ink'], x='#1e1c24', y='#302e3a', z='#46424e', **ac(v.pick('衣色', ['red', 'navy', 'green', 'plum', 'ochre', 'lilac'])))
    c.R(33, 35, 10, 'zyyx'); c.R(33, 35, 16, 'yyxx'); c.P(33, 14, 'xx'); c.R(36, 39, 10, 'lLlk'); c.R(36, 39, 16, 'lLlk'); c.P(36, 10, 'LLLl'); c.P(36, 16, 'LLLl')
    c.P(40, 9, 'lLLlk'); c.P(40, 16, 'lLlkk'); c.P(41, 9, 'kllkk'); c.P(41, 16, 'kllkk')
    c.P(19, 8, 'onnnn1WW1nnmmm'); c.P(20, 10, 'mnnn1W1nnm'); c.P(21, 10, 'mnnnn11nnm'); c.R(22, 25, 10, 'mnnnn1nnnm')
    c.R(20, 24, 7, 'onn'); c.R(20, 24, 20, 'nmm'); c.R(25, 27, 7, 'lLl'); c.R(25, 27, 20, 'llk'); c.P(25, 7, 'GGg'); c.P(25, 20, 'Ggg')
    c.P(26, 10, '1222GG2111'); c.P(27, 10, '1122gg2111'); c.R(28, 31, 9, 'onnnnn1nnmmm'); c.P(32, 9, 'nmmmmm1mmmmm'); c.P(32, 8, 'n'); c.P(31, 8, 'o'); c.P(32, 21, 'm')
    if v.pick('長劍', [True, True, False]):
        for y in range(31, 42): c.P(y, 21 + (y - 31) // 2, '87')
        c.P(30, 19, 'gGGGg')
    c.P(28, 7, 'UTS'); c.P(29, 7, 'TSs'); c.P(28, 20, 'UTS'); c.P(29, 20, 'TSs'); c.P(27, 23, 'n'); c.P(28, 23, 'n'); c.P(29, 24, 'm')
    dome(c, 6, 7); v.face(c, 10, ['big', 'stern', 'lady', 'soft'], ['red', 'n'], [True, False])
    c.P(12, 9, 'h'); c.P(12, 20, 'h'); c.P(10, 9, 'hHHhh'); c.P(10, 17, 'hhhh'); c.P(11, 9, 'hH'); c.P(11, 19, 'hh'); c.P(17, 7, 'h'); c.P(17, 22, 'h')
    c.P(2, 20, 'hHh'); c.P(3, 19, 'hHHh'); c.P(4, 21, 'hHHh'); c.P(5, 22, 'hHHh'); c.P(6, 24, 'HHh'); c.R(7, 15, 24, 'hHh'); c.R(16, 19, 25, 'Hh'); c.P(20, 26, 'h')
    c.P(4, 17, 'onm'); c.P(5, 17, 'nmm'); c.P(6, 20, 'o'); c.P(7, 21, 'n'); c.P(8, 22, 'n')
    return c
TRIM = {'teal': ('#2a6a6a', '#4a9a94'), 'navy': ('#2e4470', '#4a66a0'), 'maroon': ('#6e2e30', '#944440'), 'ink': ('#302e3a', '#46424e'), 'moss': ('#4e5e2e', '#6e8044')}
def scholar(v):  # 書生／帳房：方巾飄帶、素白長衫青緣、摺扇、書卷
    tr = TRIM[v.pick('緣色', ['teal', 'navy', 'maroon', 'ink', 'moss'])]
    c = v.new(['mid', 'pale', 'tan'], ['black', 'brown', 'ink'], i=tr[0], j=tr[1], **cl(v.pick('衣色', ['white', 'cream', 'pale', 'grey'])), **ac(v.pick('巾色', ['cap', 'black', 'brown', 'green', 'plum'])))
    c.P(19, 6, sh(18)); c.B(20, 35, 9, 12); c.B(36, 39, 8, 14); c.R(29, 39, 12, 'q'); c.R(29, 39, 17, 'p'); c.P(40, 8, 'jjjjjjjjiiiiii'); c.P(41, 10, '121'); c.P(41, 16, '121')
    c.R(20, 27, 5, 'ttrq'); c.R(20, 27, 21, 'rqqp')
    c.P(19, 11, 'jiWWWWji'); c.P(20, 12, 'jiWWji'); c.P(21, 13, 'jiji'); c.P(22, 14, 'ji')
    c.P(27, 9, 'jjjjjjjjjiii'); c.P(28, 9, 'iiiiiiiiiiii'); c.R(29, 33, 13, 'ji')
    if v.pick('書卷', [True, True, False]): c.R(29, 34, 2, 'Wjiii'); c.P(29, 2, 'Wjjji'); c.R(30, 33, 4, 'e')
    c.P(28, 5, 'UTS'); c.P(29, 5, 'TSs')
    if v.pick('摺扇', [True, True, False]): c.P(21, 19, 'WWWWW'); c.P(22, 17, 'WWWWWWWwv'); c.P(23, 16, 'WWvWWnWWvwv'); c.P(24, 17, 'WvWnnWvwwv'); c.P(25, 18, 'kWvWvwvk'); c.P(26, 19, 'klvvkk'); c.P(27, 20, 'klk')
    c.P(28, 20, 'UTS'); c.P(29, 21, 'Ss')
    dome(c, 6, 4); v.face(c, 10, ['soft', 'calm', 'happy', 'big', 'sleepy'], ['smile', 'n'], [True, False])
    c.P(2, 8, 'oooooooonnnnnm'); c.R(3, 7, 8, 'oonnnnnnnnmmmm'); c.P(5, 8, 'onnnnnnnnnmmmm'); c.P(8, 7, 'onnnnnnWennnnmmm'); c.P(9, 7, 'mmmmmmmmmmmmmmmm')
    c.R(10, 17, 23, 'nm'); c.P(18, 23, 'm'); c.P(18, 24, 'm')
    return c


# ================= 補的六個（同一種畫法） =================
def worker(v):  # 窯工／莊稼人：短衣捲袖、綁腿、頭巾／髮髻／斗笠，肩上一把鎬
    c = v.new(['tan', 'mid', 'pale'], ['black', 'brown', 'chestnut'], **cl(v.pick('衣色', ['indigo', 'brown', 'moss', 'grey', 'soot', 'maroon'])))
    legs(c, 32, 4, True)
    tool = v.pick('鎬', [True, False, False])
    if tool: c.R(3, 41, 26, 'Lk'); c.P(1, 22, '67777765'); c.P(2, 21, '6__8776__5'); c.P(3, 21, '5________5'); c.P(2, 26, 'Lk')
    c.P(19, 7, sh(16)); c.B(20, 30, 8, 14); c.P(31, 8, 'qqqqqqqqqqpppp')
    c.P(19, 12, 'pWWWWp'); c.P(20, 13, 'pWWp'); c.P(21, 14, 'pp'); c.R(22, 26, 15, 'p')
    c.P(27, 8, 'vwwwwwWWwwwwvv'); c.R(28, 30, 12, 'wv')
    c.R(20, 24, 5, 'ttr'); c.R(20, 24, 22, 'qpp'); c.P(25, 5, 'WWw'); c.P(25, 22, 'wwv')
    c.R(26, 28, 5, 'UTS'); c.P(29, 5, 'UTS'); c.P(30, 6, 'Ss')
    if tool: c.R(26, 28, 22, 'TSs'); c.P(29, 23, 'UTSs'); c.P(30, 24, 'TSs')
    else: c.R(26, 28, 22, 'TSs'); c.P(29, 22, 'TSs'); c.P(30, 22, 'Ss')
    hw = v.pick('頭上', ['頭巾', '髮髻', '斗笠', '頭巾'])
    v.face(c, 10, ['calm', 'big', 'stern', 'sleepy', 'happy', 'soft'], ['n', 'smile'], [True, False, False], marks=['', '', '鬍渣', '痣', '鬍渣'])
    if hw == '頭巾':
        c.P(5, 11, 'WWWwwwvv'); c.P(6, 9, 'WWWWWwwwwvvv'); c.P(7, 8, 'WWWWWWwwwwwvvv'); c.P(8, 7, 'WWWWWWWwwwwwwvvv'); c.P(9, 7, 'wwwwwwwwwwvvvvvv')
        c.P(8, 23, 'wv'); c.P(9, 23, 'Wwv'); c.P(10, 24, 'wv'); c.P(11, 24, 'v'); c.R(10, 13, 7, 'hH'); c.R(10, 13, 21, 'hh')
    if hw == '髮髻': dome(c, 6, 4); c.P(2, 13, 'hHhh'); c.P(3, 12, 'hHHhhh'); c.P(4, 12, 'hHHhhh'); c.P(5, 13, 'wwvv'); c.P(10, 9, 'hHh'); c.P(10, 18, 'hhh')
    if hw == '斗笠':
        c.R(10, 13, 7, 'hH'); c.R(10, 13, 21, 'hh'); c.P(9, 8, 'hHHHHhhhhhhhhh')
        c.P(2, 13, 'cddc'); c.P(3, 11, 'bcdddccb'); c.P(4, 9, 'bccdddcccbba'); c.P(5, 6, 'bbccdddddcccccbbba'); c.P(6, 3, 'bbcccddddddccccccccbbbaa'); c.P(7, 2, 'abbbccccccccccccbbbbbbbbaa'); c.P(8, 4, 'aaaaaaaaaaaaaaaaaaaaaa')
    return c
def matron(v):  # 婦人：中年、盤髻或包頭巾、深色襖裙、白圍裙
    a, k = v.pick('衣色', [('navy', 'grey'), ('plum', 'indigo'), ('green', 'brown'), ('brown', 'moss'), ('ochre', 'maroon'), ('blue', 'soot')])
    c = v.new(['mid', 'pale', 'tan'], ['black', 'brown', 'chestnut', 'grey'], **ac(a), **cl(k))
    c.P(19, 8, 'onnnnWWWnnnmmm'); c.P(20, 7, 'onnnnnnWWnnnmmmm')
    for y, s in zip(range(21, 26), ('mnnnnWnnnm', 'mnnnWnnnnm', 'mnnWnnnnnm', 'mnWnnnnnnm', 'mnnnnnnnnm')): c.P(y, 7, 'onn'); c.P(y, 10, s); c.P(y, 20, 'nnm')
    c.P(26, 7, 'onn'); c.P(26, 10, 'wWWWWWWwwv'); c.P(26, 20, 'nnm'); c.P(27, 7, 'mmm'); c.P(27, 20, 'mmm'); c.P(27, 10, 'ttrrrrqqqp')
    c.R(28, 30, 9, 'ttrrrrrqqqqp'); c.R(31, 35, 8, 'ttrrqrrrrqrqqp'); c.R(36, 39, 7, 'ttrrrqrrrrrqrqqp'); c.P(40, 7, 'qqqqqpqqqqqpqppp'); c.P(41, 10, '12'); c.P(41, 18, '12')
    c.R(27, 35, 11, 'WWwwwwwv'); c.P(36, 11, 'wwwwwvvv'); c.P(37, 11, 'v_v_v_v_')
    c.P(28, 7, 'UT'); c.P(28, 21, 'TS')
    if v.pick('竹籃', [False, True]): basket(c)
    st = v.pick('頭上', ['盤髻', '包頭巾', '盤髻'])
    v.face(c, 10, ['calm', 'soft', 'happy', 'lady', 'sleepy'], ['n', 'red', 'smile'], [False, True], marks=['', '', '痣', '皺紋'])
    if st == '盤髻':
        dome(c, 6, 6); c.P(3, 12, 'hHHhhh'); c.P(4, 11, 'hHHHhhhh'); c.P(5, 12, 'hHHhhh'); c.P(4, 19, 'Gg'); c.P(10, 9, 'hHHh'); c.P(10, 17, 'hhhh'); c.P(11, 9, 'h'); c.P(11, 20, 'h')
    else:
        c.pal.update(x='#34507a', y='#4e72a4', z='#7a9cc8')      # 藍印花布的頭巾（白的像白髮、跟襖同色像染髮）
        c.P(5, 11, 'zzzyyyxx'); c.P(6, 9, 'zzzzWyyyyxxx'); c.P(7, 8, 'zzzzzyyyWyyxxx'); c.P(8, 7, 'zzzWzzzyyyyyWxxx'); c.P(9, 7, 'zzyyyyyyyyyxxxxx'); c.R(10, 15, 7, 'zy'); c.R(10, 15, 21, 'yx')
        c.P(16, 7, 'y'); c.P(16, 22, 'x'); c.P(10, 9, 'hHHh'); c.P(10, 17, 'hhhh'); c.P(11, 9, 'h'); c.P(11, 20, 'h'); c.P(17, 8, 'yx'); c.P(17, 20, 'yx'); c.P(18, 9, 'yx'); c.P(18, 19, 'yx')
    return c
def granny(v):  # 老婦：駝背矮小、白髮髻、披肩、拄拐杖
    hs = v.pick('髮色', ['白', '灰'])
    c = C(**cl(v.pick('衣色', ['plum', 'brown', 'moss', 'grey', 'indigo'])), **ac(v.pick('披肩', ['ochre', 'red', 'navy', 'green', 'brown'])))
    c.pal.update(SKIN[v.pick('膚色', ['mid', 'pale', 'tan'])])
    if hs == '灰': c.pal.update(W='#c4c0bc', w='#a29ea0', v='#807c84')
    c.P(22, 6, sh(18)); c.B(23, 36, 8, 14); c.B(37, 39, 7, 16); c.R(32, 39, 12, 'q'); c.R(32, 39, 17, 'p'); c.P(40, 7, 'qqqqqpqqqqpppppp'); c.P(41, 9, 'lkk'); c.P(41, 17, 'lkk')
    c.R(23, 30, 22, 'qqp'); c.P(31, 22, 'ppp'); c.P(21, 19, 'qqpp'); c.P(20, 20, 'qp')
    c.P(22, 6, 'oonnnnnnnnnnnnmmmm'); c.P(23, 7, 'onnnnnn__nnnnmmm'); c.P(24, 8, 'onnnn____nnmmm'); c.P(25, 9, 'onn______nmm'); c.P(26, 9, 'o_o______m_m')
    if v.pick('拐杖', [True, True, False]): c.R(24, 41, 2, 'Lk'); c.P(22, 1, 'LLlk'); c.P(23, 1, 'Llkk'); c.R(23, 24, 5, 'trq'); c.P(25, 5, 'rqq'); c.P(26, 5, 'qpp'); c.P(25, 2, 'UTS'); c.P(26, 2, 'TSs')
    else: c.R(23, 29, 5, 'trq'); c.P(30, 5, 'UTS'); c.P(31, 6, 'Ss')
    face(c, 13, v.pick('眼睛', ['old', 'happy', 'sleepy', 'calm']), v.pick('嘴', ['n', 'smile']), v.pick('腮紅', [True, False]))
    if v.pick('臉上', ['皺紋', '', '痣']) == '皺紋': c.P(17, 9, 'S'); c.P(17, 20, 's'); c.P(19, 11, 'S'); c.P(19, 18, 's')
    c.P(9, 10, 'WWWWwwwwvv'); c.P(10, 8, 'WWWWWWWwwwwwvv'); c.P(11, 7, 'WWWWWWWWwwwwwwvv'); c.P(12, 7, 'WWWWWWWwwwwwwwvv'); c.R(13, 17, 7, 'Ww'); c.R(13, 17, 21, 'wv')
    c.P(13, 9, 'WWw'); c.P(13, 18, 'wwv'); c.P(6, 13, 'Wwwv'); c.P(7, 12, 'WWwwwv'); c.P(8, 12, 'Wwwwvv'); c.P(7, 18, 'Gg')
    return c
def girl(v):    # 女童：頭大身小、雙丫髻或雙辮、小襖裙、風車
    a, k = v.pick('衣色', [('pink', 'teal'), ('red', 'indigo'), ('ochre', 'green'), ('lilac', 'cream'), ('green', 'maroon'), ('blue', 'white')])
    c = v.new(['pale', 'mid', 'tan'], ['black', 'brown', 'chestnut'], **ac(a), **cl(k))
    c.R(31, 35, 9, 'ttrrrrrqqqqp'); c.R(36, 39, 8, 'ttrrqrrrrqrqqp'); c.P(40, 8, 'qqqqpqqqqpqppp'); c.P(41, 10, 'nm'); c.P(41, 18, 'nm')
    c.P(26, 8, 'onnnnnnnnnnmmm'); c.R(27, 29, 10, 'onnnnnnnmm'); c.R(27, 29, 7, 'onn'); c.R(27, 29, 20, 'nnm'); c.R(27, 29, 9, 'm'); c.P(30, 10, 'gGGGGGGGGg')
    c.P(26, 13, 'mWWm'); c.P(27, 14, 'mm'); c.R(28, 29, 15, 'm')
    c.P(30, 7, 'UTS'); c.P(31, 7, 'TSs')
    if v.pick('風車', [True, False]):
        c.R(18, 33, 25, 'L'); c.P(14, 24, 'oG'); c.P(15, 22, 'Goon'); c.P(16, 23, 'on5Go'); c.P(17, 24, 'noG'); c.P(18, 24, 'G_o')
        c.P(30, 21, 'nUTTS'); c.P(31, 22, 'TSs')
    else: c.P(30, 20, 'UTS'); c.P(31, 21, 'Ss')
    st = v.pick('髮式', ['雙丫髻', '雙辮', '雙丫髻'])
    if st == '雙辮': c.R(21, 27, 5, 'hH'); c.R(21, 27, 23, 'Hh'); c.P(28, 5, 'on'); c.P(28, 23, 'nm'); c.P(29, 5, 'hh'); c.P(29, 23, 'hh')
    dome(c, 13, 6); v.face(c, 17, ['kid', 'big', 'happy', 'soft', 'lady'], ['red', 'smile', 'open', 'n'], [False], marks=[''])
    c.P(17, 9, 'hHhHHhhHhhhh'); c.P(18, 9, 'h'); c.P(18, 20, 'h')
    if st == '雙丫髻': c.P(10, 7, 'hHh'); c.P(10, 20, 'hHh'); c.P(11, 6, 'hHHhh'); c.P(11, 19, 'hHHhh'); c.P(12, 6, 'hHhhh'); c.P(12, 19, 'hHhhh'); c.P(13, 7, 'on'); c.P(13, 21, 'nm')
    c.P(22, 9, 'BBB'); c.P(22, 18, 'BBB')
    return c
def waiter(v):  # 小二／廚子：包巾髮髻、短衣、白圍裙、肩上搭布巾、手提銅壺
    c = v.new(['mid', 'tan', 'pale'], ['black', 'brown', 'chestnut'], **cl(v.pick('衣色', ['brown', 'indigo', 'moss', 'grey', 'maroon'])))
    legs(c, 32, 5, True)
    c.P(19, 7, sh(16)); c.B(20, 30, 8, 14)
    c.P(19, 12, 'pWWWWp'); c.P(20, 13, 'pWWp'); c.P(21, 14, 'pp'); c.R(22, 25, 15, 'p')
    c.P(26, 8, 'k' + 'l' * 12 + 'k'); c.R(27, 35, 9, 'WWwwwwwwwwvv'); c.P(36, 9, 'wwwwwwwvvvvv')
    c.R(20, 26, 5, 'ttr'); c.R(20, 26, 22, 'qpp'); c.P(27, 5, 'trr'); c.P(27, 22, 'qpp')
    c.P(28, 5, 'UTS'); c.P(29, 6, 'Ss'); c.P(28, 22, 'TSs')
    if v.pick('布巾', [True, True, False]): c.P(18, 8, 'WWw'); c.R(19, 24, 8, 'WWv'); c.P(25, 8, 'Wwv'); c.P(26, 8, 'w_v')
    if v.pick('銅壺', [True, False]): c.P(26, 23, 'gg'); c.P(27, 22, 'a__a'); c.P(28, 21, 'TSba'); c.P(29, 22, 'dcba'); c.P(29, 26, 'ba'); c.P(30, 21, 'dccbba'); c.P(30, 27, 'a'); c.P(31, 21, 'cbbbaa'); c.P(32, 22, 'baaa')
    else: c.P(29, 22, 'Ss')
    hw = v.pick('頭上', ['包巾髻', '小帽', '包巾髻'])
    v.face(c, 10, ['happy', 'big', 'soft', 'calm', 'kid'], ['smile', 'n', 'open'], [True, False], marks=['', '', '痣'])
    if hw == '包巾髻': dome(c, 6, 4); c.P(2, 13, 'Wwwv'); c.P(3, 12, 'WWwwvv'); c.P(4, 12, 'Wwwwvv'); c.P(5, 13, 'hHhh'); c.P(10, 9, 'hHh'); c.P(10, 18, 'hhh')
    else: c.P(5, 11, '22221111'); c.P(6, 9, '222222111111'); c.P(7, 8, '22222221111111'); c.P(8, 8, '12222221111111'); c.P(9, 7, 'hHHHHHHhhhhhhhhh'); c.P(4, 14, 'on'); c.R(10, 13, 7, 'hH'); c.R(10, 13, 21, 'hh')
    return c
def hunter(v):  # 獵戶：皮背心毛邊、護腕皮靴、頭帶或皮帽，背上一張弓、一筒箭
    c = v.new(['tan', 'mid'], ['black', 'brown', 'chestnut'], **cl(v.pick('衣色', ['moss', 'brown', 'soot', 'grey', 'indigo'])), **ac(v.pick('頭帶', ['red', 'ochre', 'green', 'navy', 'brown'])))
    if v.pick('弓', [True, True, False]):
        for y in range(4, 37): x = 4 - min(4, (y - 4) // 2, (36 - y) // 2); c.P(y, x, 'Lk')
        c.R(5, 35, 4, 'v')
    if v.pick('箭筒', [True, True, False]): c.P(11, 23, 'W'); c.P(12, 22, 'WnW'); c.P(13, 22, 'wnw'); c.P(12, 25, 'W'); c.P(13, 25, 'nw'); c.R(14, 17, 23, 'L'); c.R(14, 17, 25, 'l'); c.P(18, 22, 'lLlk'); c.P(19, 23, 'lk')
    boots(c, 33)
    c.P(19, 7, sh(16)); c.B(20, 31, 8, 14); c.P(32, 8, 'qqqqqqqqqqpppp')
    c.R(20, 26, 8, 'LLl'); c.R(20, 26, 19, 'llk'); c.R(20, 26, 11, 'W'); c.R(20, 26, 18, 'v'); c.P(19, 7, 'wWWWw'); c.P(19, 18, 'wwvvv'); c.P(19, 12, 'pTTTTp'); c.P(20, 13, 'pTTp'); c.P(21, 14, 'pp')
    c.P(27, 8, 'kllllGGllllkkk'); c.R(28, 31, 19, 'lk'); c.P(32, 19, 'k')
    c.R(20, 25, 5, 'ttr'); c.R(20, 25, 22, 'qpp'); c.R(26, 27, 5, 'LLl'); c.R(26, 27, 22, 'llk'); c.P(28, 5, 'UTS'); c.P(29, 6, 'Ss'); c.P(28, 22, 'TSs'); c.P(29, 22, 'Ss')
    hw = v.pick('頭上', ['頭帶', '皮帽', '頭帶'])
    v.face(c, 10, ['stern', 'calm', 'big', 'sleepy'], ['n', 'smile'], [False, True], marks=['', '鬍渣', '鬍渣', '痣'])
    if hw == '頭帶': dome(c, 6, 5); c.P(9, 7, 'onnnnnnnnnnnnmmm'); c.P(10, 23, 'nm'); c.P(11, 23, 'om'); c.P(12, 24, 'm'); c.P(10, 9, 'hH'); c.P(10, 19, 'hh')
    else: c.P(5, 10, 'LLLLllllkk'); c.P(6, 8, 'LLLLLLllllllkk'); c.P(7, 7, 'LLLLLLLlllllllkk'); c.P(8, 6, 'WWwWWwWwwWwwvwvwvv'); c.P(9, 6, 'wWwwWwwvwwvwwvvwvv'); c.R(10, 13, 7, 'hH'); c.R(10, 13, 21, 'hh'); c.R(10, 12, 6, 'l'); c.R(10, 12, 23, 'k')
    return c


# 模板清單：名字 → (畫法, 對得上遊戲裡的誰)
TEMPLATES = {
    '窯工': (worker, '窯工、礦工、莊稼人、路人男（老礦工、窯首、挑夫）'), '婦人': (matron, '路人女、賣菜的桂嫂、難民婦人、客棧幫手'), '姑娘': (lady, '年輕女子、路人女'),
    '老翁': (elder, '路人老人、啞伯（廟祝）、賣魚的老何'), '老婦': (granny, '路人老婦'), '孩童': (kid, '路人小孩（男）'), '女童': (girl, '路人小孩（女）'),
    '衛兵': (guard, '巡邏的兵、傷兵、新兵、鎮衙的差役'), '鐵匠': (smith, '石敢（鐵鋪）、秦屠戶（不拿鎚）、皮匠'), '商人': (merchant, '錢掌櫃（天星分號）、劉掌櫃（客棧）、周里正'),
    '小二': (waiter, '客棧小二、廚子、攤販'), '獵戶': (hunter, '獵戶、山獵盟的人、皮匠鋪的客人'), '書生': (scholar, '帳房、讀書人、白朮（藥鋪）'), '郎中': (taoist, '遊方郎中、道士、藥鋪的人'),
    '女俠': (heroine, '江湖女子、女主角的底'), '乞丐': (beggar, '流民、難民、乞兒'),
}
# 遊戲的五種人形（js/npc.js figOf）→ 可以用哪些模板（重複＝比較常見）
KIND = {'man': ['窯工', '窯工', '窯工', '獵戶', '小二', '書生', '商人', '鐵匠'], 'woman': ['婦人', '婦人', '姑娘', '姑娘', '女俠'], 'elder': ['老翁', '老婦'], 'child': ['孩童', '女童'], 'soldier': ['衛兵']}


def build(name, seed=None, **over):
    v = V(name, seed, over); c = TEMPLATES[name][0](v); return c, v
def make(name, seed=None, **over): return build(name, seed, **over)[0].arr()
def options(name): return build(name)[1].opts
def resident(kind, seed):
    t = KIND[kind]; return make(t[rnd(kind, seed) % len(t)], seed)
def rgba(a):
    from PIL import Image
    o = np.zeros(a.shape + (4,), np.uint8); m = a >= 0; o[m, 0] = (a[m] >> 16) & 255; o[m, 1] = (a[m] >> 8) & 255; o[m, 2] = a[m] & 255; o[m, 3] = 255; return Image.fromarray(o)


def sheet(path, seeds=6):
    from PIL import Image, ImageDraw, ImageFont
    try: F = ImageFont.truetype('/usr/share/fonts/opentype/unifont/unifont.otf', 16)
    except OSError: F = ImageFont.load_default()
    S, CW, RH = 4, W * 4 + 52, H * 4 + 12
    im = Image.new('RGB', (150 + (seeds + 1) * CW, 30 + len(TEMPLATES) * RH), '#7a7468'); d = ImageDraw.Draw(im)
    d.text((10, 6), '居民模板：每列一個模板。最左邊是基本款，右邊是 %d 個不同種子長出來的人（放大 4 倍，右下角小的是遊戲裡實際大小）' % seeds, font=F, fill='#1d1a16')
    for r, name in enumerate(TEMPLATES):
        y = 30 + r * RH; d.text((10, y + RH // 2 - 20), name, font=F, fill='#1d1a16')
        for k in range(seeds + 1):
            b = rgba(make(name, None if k == 0 else k * 7 + r)); x = 150 + k * CW
            im.paste(b.resize((W * S, H * S), Image.NEAREST), (x, y), b.resize((W * S, H * S), Image.NEAREST)); im.paste(b, (x + W * S - 6, y + H * S - H), b)
    im.save(path); print(path, im.size)


def check():
    bad = 0
    for name in TEMPLATES:
        faces, looks = set(), set()
        for seed in [None] + list(range(40)):
            a = make(name, seed); assert a.shape == (H, W) and (a == make(name, seed)).all(), (name, seed, '同一個種子兩次不一樣')
            assert (a[H - 3] >= 0).any() and not (a[H - 1] >= 0).any(), (name, seed, '腳底不在第 %d 列' % (H - 3))
            g = build(name, seed)[1].got; faces.add((g.get('膚色'), g.get('眼睛'), g.get('嘴'), g.get('腮紅'), g.get('臉上'))); looks.add(a.tobytes())
        ok = len(faces) >= 8 and len(looks) >= 30; bad += not ok
        print('%s %s：41 個種子 → %d 種臉、%d 種樣子；可變的：%s' % ('OK  ' if ok else 'FAIL', name, len(faces), len(looks), '、'.join('%s×%d' % (k, len(set(map(str, o)))) for k, o in options(name).items())))
    for kind, t in KIND.items():
        assert all(n in TEMPLATES for n in t) and resident(kind, 'np_x').shape == (H, W), kind
    print('FAIL' if bad else 'OK', '%d 個模板、五種人形都對得上' % len(TEMPLATES)); return bad


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'check'
    if cmd == 'check': sys.exit(1 if check() else 0)
    elif cmd == 'sheet': sheet(sys.argv[2])
    elif cmd == 'one': rgba(make(sys.argv[2], None if sys.argv[3] == '-' else sys.argv[3])).save(sys.argv[4])
    else: sys.exit('用法：folk.py check | sheet <out.png> | one <模板> <種子|-> <out.png>')
