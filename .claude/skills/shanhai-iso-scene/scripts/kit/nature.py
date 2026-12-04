"""自然物：樹、草、蘆葦、枯樹、枯木、石頭、白骨、螢火。這裡的東西都是**裝飾**，不能用採集點的識別色（見 gather.py）。"""
from iso import *

TREE = ['.......dddd.......', '.....ddmmmmdd.....', '...ddmmllllmmd....', '..dmmlllLLllmmdd..', '.dmmllLLLLLllmmd..', '.dmllLLLlLLLllmmd.', 'dmmllLLllllLllmmd.', 'dmmlllllmmlllmmmdd', 'dmmmllmmmmmllmmmdd', '.dmmmmmmddmmmmmdd.', '.ddmmmdddddmmmddd.', '..ddddd.TT.ddddd..', '........Tt........', '........Tt........', '.......TTt........', '.......Ttt........', '......TTttt.......']
TREE_PAL = {'green': {'t': '#3a2619', 'T': '#5c3d28', 'd': '#2a4030', 'm': '#3f6044', 'l': '#5a8058', 'L': '#7ea070'},
            'willow': {'t': '#3a2619', 'T': '#5c3d28', 'd': '#3a5030', 'm': '#587a44', 'l': '#7a9a58', 'L': '#a0ba74'}}
def tree(c, r, pal='green', amp=1.6, ph=0.0): sprite(sway(epx(spr(TREE, TREE_PAL[pal], True, False)), amp, ph), c, r, 0, outline=True, dy=3); blob_shadow(c, r, 40, 16)      # 一棵樹（約 72×68 px），動圖時樹冠會擺
def tufts(pts):      # 牆腳、路邊的小草：tufts([(c, r), …])
    for c, r in pts: sprite(TUFT, c, r, 0)

# ---------- 沼澤、水邊 ----------
WOODP = {'T': '#6a5c40', 't': '#3a3020', 'L': '#9a8a66', 'k': '#2a2622'}      # 朽木：灰褐
DEAD = ['..T.......T...', '..Tt.....Tt...', '...T..T..T....', '...Tt.T.Tt....', 'T...T.TtT.....', 'Tt..TtTT....T.', '.Tt..TTt...Tt.', '..TT.TTt..Tt..', '...TTTTt.Tt...', '....TTTtTt....', '.....TTTt.....', '.....TLt......', '.....TLt......', '.....TLt......',
        '.....TLt......', '....TTLt......', '....TLLt......', '....TLLtt.....', '...TTLLtt.....', '..TTTLLttt....']
def dead_tree(c, r, flip=False, z=0): o = sprite(epx(spr(DEAD, WOODP, True, False)), c, r, z, outline=True, dy=3, flip=flip); blob_shadow(c, r, 12, 5, 60); return o      # 枯樹（約 56×80 px）
REED = [spr(rows, {'s': '#6a5c40', 'S': '#9a8a66', 'g': '#566638', 'G': '#8a9a5c', 'h': '#5c3d28', 'H': '#8a5e3c'}, True, False) for rows in (
    ['..h..', '..H..', '..h.G', '..s.g', 'G.s.g', 'g.S.g', 'g.sg.', '.gsg.', '.gSg.', '.gsg.', '..s..'], ['.G...h', '.g...H', '.g...h', 'G.g..s', 'g.g..S', 'g.gG.s', '.ggg.s', '.ggggs', '..ggS.', '..gs..'], ['G..G.', 'g..g.', 'g.Gg.', '.gg.G', '.gg.g', '.ggg.', '..g..'])]
def reeds(c, r, n=5, spread=0.5, seed=0, z=0):      # 一叢蘆葦：n 株散在 (c, r) 周圍 spread 格內；長在水裡的把 z 設成水面（-wz）
    for i in range(n):
        h1 = (seed * 7919 + i * 104729 + 13) % 997 / 997.0; h2 = (seed * 6151 + i * 15485863 + 7) % 991 / 991.0
        sprite(sway(REED[(i + seed) % 3], 1.2, i * 1.7 + seed, 2), c + (h1 - 0.5) * 2 * spread, r + (h2 - 0.5) * 2 * spread, z, flip=(i + seed) % 2 == 0)
LOG = spr(['..TTTTTTTTTt..', '.TLLLLLLLLTtk.', 'TLLTTTTTTTTttk', '.tttttttttttk.'], WOODP, True)
def log(c, r, z=0, flip=False): return sprite(LOG, c, r, z, flip=flip)      # 半沉的枯木
RK = {'a': '#8a8378', 'b': '#625c53', 'c': '#46423d', 'd': '#2a2622', 'm': '#566638'}
ROCK = [spr(rows, RK, True) for rows in (['..aab...', '.aabbbc.', 'aabbbccd', 'abbbcccd', '.bccccd.'], ['.aab.', 'aabbc', 'abbcd', '.ccd.'], ['..ab....', '.aabb.m.', 'aabbbcmd', 'abbbccdd'])]
def rock(c, r, k=0, z=0, flip=False): o = sprite(ROCK[k % 3], c, r, z, flip=flip); blob_shadow(c, r, 9, 3, 8); return o      # 石頭（三種），矮，不擋路
BONE_P = {'B': '#c4bcaa', 'b': '#a39b88', 'd': '#7d776b', 'k': '#4c4740'}      # 泡舊了的骨：灰白偏髒（採集的神骨是另一種顏色）
BONES = {'ribs': spr(['.B...B...B..', 'Bb..Bb..Bb..', 'B...B...B...', 'B...B...B...', 'Bb..Bb..Bb..', '.b...b...b..', '.bd..bd..bd.'], BONE_P, True),
         'skull': spr(['.BBBB.', 'BBBBBb', 'BkBkBb', 'BBBBbd', '.BdBd.'], BONE_P, True), 'long': spr(['Bb......Bb', '.BBBBBBBb.', 'Bd......bd'], BONE_P, True), 'spine': spr(['B.B.B.B.B.', 'bBbBbBbBbB', 'd.d.d.d.d.'], BONE_P, True),
         'big': spr(['...B.......B.......B....', '..Bb......Bb......Bb....', '.Bb......Bb......Bb.....', '.B.......B.......B......', 'Bb......Bb......Bb......', 'B.......B.......B.......', 'B.......B.......B.......', 'Bb......Bb......Bb......', '.B.......B.......B......', '.Bb......Bb......Bb.....', '..bd......bd......bd....'], BONE_P, True)}
def bones(c, r, kind='ribs', z=0, flip=False): return sprite(BONES[kind], c, r, z, flip=flip)      # 露出來的白骨：ribs 肋骨｜skull 頭骨｜long 長骨｜spine 脊骨｜big 大獸的肋
def fireflies(pts, z=14):      # 螢火（只在黃昏和夜裡出現，會一明一滅）：fireflies([(c, r), …])
    if TIME == 'day': return
    for i, (c, r) in enumerate(pts):
        if ANIM and np.sin(PH * (1 + i % 3) + i * 2.1) < -0.2: continue
        EMIS.add(sprite(np.array([[0xfff0a0, 0xc8e070], [0xc8e070, -1]], np.int64), c, r, z + (i * 7) % 12, dx=int(round(3 * np.sin(PH + i))) if ANIM else 0, bias=3.0))
