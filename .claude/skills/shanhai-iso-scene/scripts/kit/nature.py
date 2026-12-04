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
WOOD4 = [0x9a8a66, 0x6a5c40, 0x4f4430, 0x3a3020]; LEAF3 = [0x5a8058, 0x3f6044, 0x2a4030]; MOSS2 = [0x6f7a48, 0x566638]
_TREES = {}
def tree_img(seed=0, h=78, leaf=0.0, moss=0.5):
    """用程式長一棵樹（原生解析度，不放大）：主幹往上、分三層枝、根往外抓地，受光面在左。seed 決定長相；h＝大約多高（px）；leaf＝枝頭長葉的機率（0＝枯樹）；moss＝枝上垂青苔的機率。
    回傳 (小圖, 掛點)：掛點是三根大枝的末端，相對於樹腳的 (dx, dy)，給藤蔓之類要掛在樹上的東西用。"""
    key = (seed, h, leaf, moss)
    if key in _TREES: return _TREES[key]
    rng = np.random.RandomState(seed * 31 + 7); Wd, Hd = 96, h + 16; a = np.full((Hd, Wd), -1, np.int64); cx = Wd // 2; tips = []; boughs = []
    def disc(x, y, rad):
        for j in range(int(y - rad - 1), int(y + rad + 2)):
            for i in range(int(x - rad - 1), int(x + rad + 2)):
                if 0 <= j < Hd and 0 <= i < Wd and (i - x) ** 2 + (j - y) ** 2 <= rad * rad + 0.3: u = (i - x) / max(rad, 0.6); a[j, i] = WOOD4[0 if u < -0.45 else (1 if u < 0.2 else (2 if u < 0.7 else 3))]
    def limb(x, y, ang, ln, rad, depth):
        n = max(3, int(ln)); kids = sorted(rng.uniform(0.5, 0.97, 3 if depth == 0 else 2)) if depth < 3 and ln > 8 else []; side = 1 if rng.rand() < 0.5 else -1
        for s_ in range(n):
            t = s_ / float(n); rr = max(0.5, rad * (1 - (0.5 if depth == 0 else 0.7) * t)); disc(x, y, rr)
            ang += rng.normal(0, 0.09) + (-np.pi / 2 - ang) * (0.05 if depth == 0 else 0.02); x += np.cos(ang); y += np.sin(ang)      # 一路微微扭，整體還是往上
            while kids and t >= kids[0]: kids.pop(0); side = -side; limb(x, y, ang + side * rng.uniform(0.55, 1.05), ln * rng.uniform(0.5, 0.72), max(0.8, rr * 0.8), depth + 1)
        tips.append((x, y))
        if depth == 1: boughs.append((x, y))
    for sd, ln in ((-1, 9), (1, 8), (-0.3, 6)):      # 根
        x, y = cx + sd * 3.0, Hd - 9.0
        for s_ in range(ln): disc(x, y, 2.6 * (1 - 0.7 * s_ / ln)); x += sd * 1.0; y += 0.42 + 0.3 * (s_ / float(ln))
    limb(cx, Hd - 8.0, -np.pi / 2 + rng.uniform(-0.22, 0.22), h * 0.46, 5.2, 0)
    ys, xs = np.nonzero(a == WOOD4[1])      # 樹皮的直紋、一個樹洞
    for k in rng.choice(len(ys), len(ys) // 14, replace=False):
        for d in range(rng.randint(2, 5)):
            if ys[k] + d < Hd and a[ys[k] + d, xs[k]] == WOOD4[1]: a[ys[k] + d, xs[k]] = WOOD4[2]
    ky = Hd - 8 - int(h * 0.2); a[ky:ky + 4, cx - 1:cx + 2] = np.where(a[ky:ky + 4, cx - 1:cx + 2] >= 0, WOOD4[3], -1)
    for x, y in tips:
        if rng.rand() < moss:      # 垂下來的青苔
            for d in range(1, rng.randint(4, 12)):
                if 0 <= int(y) + d < Hd and 0 <= int(x) < Wd: a[int(y) + d, int(x)] = MOSS2[d % 2]
        if rng.rand() < leaf:      # 一團葉子：左上亮、右下暗
            rx = rng.uniform(7, 11); ry = rx * 0.72
            for j in range(int(y - ry), int(y + ry) + 1):
                for i in range(int(x - rx), int(x + rx) + 1):
                    e = ((i - x) / rx) ** 2 + ((j - y) / ry) ** 2
                    if 0 <= j < Hd and 0 <= i < Wd and e < 1 and not (e > 0.72 and (i * 7 + j * 13) % 3 == 0):
                        v = (-(j - y) * 0.9 - (i - x) * 0.45) / ry + rng.uniform(-0.25, 0.25); a[j, i] = LEAF3[0 if v > 0.4 else (1 if v > -0.35 else 2)]
    xs = np.nonzero((a >= 0).any(0))[0]; a = a[:, max(0, xs.min() - 1):xs.max() + 2]; off = max(0, xs.min() - 1) + a.shape[1] // 2      # 裁掉兩邊的空白
    _TREES[key] = (a, [(int(x) - off, int(y) - (Hd - 1) + 3) for x, y in sorted(boughs)[:3]]); return _TREES[key]
def dead_tree(c, r, flip=False, z=0, seed=None, h=78, leaf=0.0, moss=0.5):
    """沼地的樹：預設是枯樹，leaf 調高就是稀稀疏疏還活著的樹。seed 不給就照位置決定，所以每棵長得不一樣。回傳掛點（見 tree_img）。"""
    a, pts = tree_img(int(c * 13 + r * 7) if seed is None else seed, h, leaf, moss); sprite(sway(a, 0.7 if leaf else 0.3), c, r, z, outline=True, dy=3, flip=flip); blob_shadow(c, r, 12, 5, int(h * 0.8))
    return [(-x, y) for x, y in pts] if flip else pts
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
