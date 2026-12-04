"""枯骨獸徑（kugu）：走在山脊上的獸徑，整個地點一張大地圖（36×27 格）。山脊東西向（畫面上從左上到右下），兩邊往下掉 WZ px；人只走在脊頂（z=0）。
用法：[VIEW=all|west|shed|pen|camp|pass|east] [WALK=1] python3 kugu.py [day|dusk|night]。VIEW=all 是整張（2048×1296），其餘是遊戲畫面大小（796×520）的鏡頭。
EXPORT=<repo 根目錄>（只能配 VIEW=all）：輸出遊戲用的 img/iso/kugu_<時段>.png；白天那次另外輸出 kugu_depth.png 和 js/iso_kugu.js，格式比照灰窯鎮（SPEC-ART4 第 1 節）。
底圖好了以後 EXPORT=… PEN=1 再跑三個時段：輸出馴獸棚木柵的小圖 img/iso/kugu_in_xunshou_<時段>.png、_depth.png（做法同灰窯鎮的室內小圖）。
分地點併在同一張圖裡（製作人 2026-12-04）：山獵盟獵棚 liepeng（北邊那一大塊：獵頭帳的棚子、櫃檯、棚前空地）、馴獸棚 xunshou（隱；西北角岩堆後面，疊圖）。
對得上的資料：js/data.js WILDS.kugu（狼跡×2、豬跡、清心叢、可生火、柴多、high、exposed）、js/craft_data.js 與 craft_cook.js 的條件採集（石菇、麻沸、霧蘭、野菜）、
D.WX.REDMIST.MOSS（血苔）、D.EXPLORE.kugu（鹿徑、翻找）、docs/design/scene-boards-huiyao-v0.1.md 5.1（獵棚、獸潮道口、獸群東逃路、馴獸棚〔隱〕、西邊的紅霧）。
圖裡不放人、不放野獸；條件採集點只給站位，底圖上不畫；馴獸棚是隱藏地點，底圖上是空地，木柵另外輸出成小圖（出不出現由遊戲決定）。"""
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
VIEWS = {'all': None, 'west': (6.0, 9.0), 'shed': (14.5, 0.0), 'pen': (4.5, 4.5), 'camp': (17.0, 12.5), 'pass': (28.0, 14.5), 'east': (31.0, 9.5)}
V = os.environ.get('VIEW', 'all'); V in VIEWS or sys.exit('VIEW 只能是：' + '、'.join(VIEWS))
EXP = os.environ.get('EXPORT'); assert not EXP or V == 'all', 'EXPORT 只能配 VIEW=all'
if V == 'all': os.environ.setdefault('SIZE', '2048x1296')
os.environ.setdefault('WORLD', '-9,-15,50,41'); OUT = os.environ.setdefault('OUT', 'kugu_%s.png' % V)
from iso import *
from kit import *
camera(*((720, 200) if V == 'all' else (398 - int((VIEWS[V][0] - VIEWS[V][1]) * 32), 280 - int((VIEWS[V][0] + VIEWS[V][1]) * 16))))
SH, VAL = 56, 150; CW, RH = 36, 21      # 地圖 c＝0～CW、r＝RT～RH      # SH＝脊下那一階碎石坡比脊頂低幾 px；VAL＝谷底（霧海）比脊頂低幾 px
PEN = os.environ.get('PEN') == '1'      # PEN=1：畫出馴獸棚的木柵（隱藏地點，平常底圖上是空地；EXPORT 時輸出成疊在底圖上的小圖）

# 一個字一格，ROWS[r][c]：# 脊頂（能走）｜A 高岩稜、a 矮岩稜（脊上凸起來的岩，不能走）｜+ 脊下一階碎石坡｜. 谷底。上面是北，左邊是西
ROWS = ['....................................',      # -6
        '............aAAAAa..................',      #    最北邊突出去的一大塊：山獵盟獵棚（分地點 liepeng），背靠岩稜
        '..........aA######a.................',
        '.........a#########a................',
        '.........a##########a...............',
        '.........a##########A...............',      # -1
        '.........a##########a...............',      # 0
        '..aAa.....a########a................',      #    西北角岩堆後面的一塊：馴獸棚（分地點 xunshou，隱）
        '.a####a...+a######a.................',
        'a######a....a####a..................',      #    獵棚和獸徑之間一段窄脊
        'a#######a...a####a..................',      # 4
        '.a######a.+.a#####aA..........aAa...',
        '..a#####a###########aA....aa.a####a.',
        'Aa###################aa.a#########aA',
        '####################################',      # 8  獸徑沿著脊頂走，西口往撿骨師營地、東口往青霧藥林
        '####################################',
        '####################################',
        '+###################################',
        '.++####aa+#######################aa#',      # 12
        '...+++++..+#######++a#########+++.++',      #    南邊突出去的一小塊：可以生火露宿的空地
        '............+#####+..+########+.....',
        '.............+###+.....+######+.....',
        '..............+++.......+######+....',      # 16 東南的支脊：兩塊爪痕岩夾一條溝，東南口往獸群東逃路（再過去是赤石廢礦）
        '.........................+#####+....',
        '..........................+#####+...',
        '...........................+####+...',
        '............................++++....']      # 20
RT = -6      # ROWS 第一列是 r＝RT
assert all(len(x) == CW for x in ROWS) and len(ROWS) == RH - RT
F = tilemap(ROWS, {'+': 0, '.': -1}, r0=RT); KF = tilemap(ROWS, {'A': 1, 'a': 0.55}, 0, r0=RT)
def Hf(c, r):      # 地形高度（px，整數）：脊頂 0；岩稜一階 8 px 往上疊；脊下 -SH；谷底 -VAL
    c = np.asarray(c, np.float32); r = np.asarray(r, np.float32); v = F(c, r); k = KF(c, r)
    return np.where(v <= -0.5, -VAL, np.where(v <= 0.5, -SH, np.where(k > 0.3, 8 + 8 * np.floor((k - 0.3) * 7 + 2 * vnoise(c * 1.3, r * 1.3, 9)), 0))).astype(np.int32)
MAIN = [(-3, 9.9), (5, 9.3), (10, 10.2), (15, 9.3), (20, 9.9), (25, 10.4), (30, 9.5), (39, 9.2)]; SE = [(21, 10.0), (24, 12.5), (26.6, 15.0), (28.6, 17.2), (30.2, 20.8)]; SIDE = [(13.2, 9.5), (14.6, 6.4), (14.7, 3.0), (14.2, -0.9)]; XS = [(4.4, 9.3), (3.6, 7.2), (4.3, 5.2)]      # SIDE＝上獵棚的小路；XS＝繞到岩堆後面的小路
def pdist(cf, rf, pts):      # 到折線的距離（格）
    d = np.full(np.shape(cf), 99.0, np.float32)
    for (a0, b0), (a1, b1) in zip(pts, pts[1:]): t = np.clip(((cf - a0) * (a1 - a0) + (rf - b0) * (b1 - b0)) / ((a1 - a0) ** 2 + (b1 - b0) ** 2), 0, 1); d = np.minimum(d, np.hypot(cf - a0 - t * (a1 - a0), rf - b0 - t * (b1 - b0)))
    return d
SOIL = np.array([hx(x) for x in ['#a39074', '#9a886c', '#8c7b62', '#b09c7e']])      # 乾土黃
def ridge_tex(c, r):      # 脊頂：乾土、一塊一塊的枯草、靠邊露出岩盤；獸徑被蹄子踩得發白，蹄印密密麻麻
    cf = c / float(U); rf = r / float(U); v = F(cf, rf); k = hsh(c // 9, r // 5) % 9; rgb = SOIL[np.where(k < 4, 0, np.where(k < 6, 1, np.where(k < 8, 2, 3)))] * (0.86 + 0.26 * vnoise(cf * 0.35, rf * 0.5, 31))[..., None]
    gp = vnoise(cf * 1.2, rf * 1.2, 21) + 0.3 * vnoise(cf * 4, rf * 4, 22) > 0.72; q = hsh(c // 2, r // 5)
    rgb = np.where(gp[..., None], rgb * 0.8 + hx('#8a8a5c') * 0.2, rgb); rgb = np.where((gp & (q % 5 == 0))[..., None], hx('#b0a078'), rgb); rgb = np.where((gp & (q % 7 == 1))[..., None], hx('#74663f'), rgb)
    rk = np.clip((0.95 - v) / 0.4 + 0.8 * (vnoise(cf * 2.1, rf * 2.1, 23) - 0.5), 0, 1) > 0.5; rgb = np.where(rk[..., None], ST[hsh(c // 14, r // 9) % 7] * (0.95 + 0.1 * vnoise(cf * 5, rf * 5, 24))[..., None], rgb)
    dm = np.minimum(pdist(cf, rf, MAIN), pdist(cf, rf, SE)); d = np.minimum(dm, np.minimum(pdist(cf, rf, SIDE) + 0.3, pdist(cf, rf, XS) + 0.55)) + 0.35 * (vnoise(cf * 1.5, rf * 1.5, 25) - 0.5)
    t = np.clip((0.95 - d) / 0.35, 0, 1)[..., None]; rgb = rgb * (1 - t) + hx('#c4b48c') * (0.93 + 0.1 * vnoise(cf * 3, rf * 3, 26))[..., None] * t
    hp = hsh(c // 7, r // 5); pr = (c % 7 < 3) & (r % 5 < 2) & (hp % np.where(dm < 0.9, 3, np.where(dm < 2.2, 9, 41)) == 0) & ~rk      # 蹄印：路上最密，路邊兩格內零星
    rgb = np.where(pr[..., None], rgb * 0.62, rgb)
    ash = np.hypot((cf - 15.0) / 0.75, (rf - 13.5) / 0.55) + 0.5 * (vnoise(cf * 4, rf * 4, 27) - 0.5)      # 露宿空地：前人生過火留下的一圈灰（不是營火，火由玩家自己生）
    return np.where((ash < 0.5)[..., None], hx('#4a443e'), np.where((ash < 0.95)[..., None], rgb * 0.7 + hx('#6e675d') * 0.3, rgb))
MIST = np.array([hx(x) for x in ['#7d776b', '#9a9285', '#b0aca2', '#c0bcb2', '#cbc8c0']])
def relief(Hf, hmax, hmin):
    """照高度場 Hf(c, r)（px）把地形立起來：比 0 高的是岩稜、比 0 低的是脊下和谷底，露出朝南、朝東的岩壁；高度 0 的地方留給 ground() 鋪的地面。
    每個像素沿視線由近到遠找第一個碰到的地表（做法是 kit.terrain.marsh 那個「往下挖」的一般化）。要緊接在 ground() 之後呼叫。"""
    tid = newid(False); wid = newid(False); cg = (XP + 2 * YP) / float(U); rg = (2 * YP - XP) / float(U); HT = Hf(cg, rg)
    def sh(a, i):
        b = np.roll(a, i, 0)
        if i > 0: b[:i] = a[0]
        elif i < 0: b[i:] = a[-1]
        return b
    hit = np.zeros((H, W), bool); hh = np.zeros((H, W), np.int32); ht = np.zeros((H, W), np.int32)
    for i in range(-hmax, -hmin + 1): Hi = sh(HT, i); m = ~hit & (Hi >= -i); hh[m] = i; ht[m] = Hi[m]; hit |= m
    z = -hh; tp = ht == z; ch = cg - hh / 32.0; rh = rg - hh / 32.0; ci = (ch * U).astype(np.int64); ri = (rh * U).astype(np.int64); bay = np.array([[0, 2], [3, 1]], np.float32)[YY % 2, XX % 2] / 4.0
    crest = ST[hsh(ci // 13, ri // 8) % 7] * (1.02 + 0.1 * vnoise(ch * 4, rh * 4, 46))[..., None]; crest = np.where((hsh(ci // 3, ri // 2) % 11 == 0)[..., None], crest * 0.8, crest)      # 岩稜的頂
    q = hsh(ci // 5, ri // 4); scree = ST[np.where(q % 9 < 5, 3, np.where(q % 9 < 8, 5, 0))] * (0.85 + 0.25 * vnoise(ch * 0.9, rh * 0.9, 41))[..., None]; scree = np.where(((vnoise(ch * 1.3, rh * 1.3, 42) > 0.66) & (q % 4 == 0))[..., None], hx('#74663f'), scree)      # 脊下的碎石坡
    mv = 0.6 * vnoise(ch * 0.22, rh * 0.22, 45) + 0.4 * vnoise(ch * 0.7, rh * 0.7, 47); mist = MIST[np.clip(np.floor(mv * 5.5 + 0.2 + bay * 0.999), 0, 4).astype(np.int64)]      # 谷底：霧海，霧薄的地方透出暗的谷地
    tcol = np.where((z > 0)[..., None], crest, np.where((z > -VAL)[..., None], scree, mist))
    ef = np.abs(Hf(ch + 0.25, rh) - Hf(ch - 0.25, rh)) > np.abs(Hf(ch, rh + 0.25) - Hf(ch, rh - 0.25))      # 這一段岩壁朝東還是朝南
    lay = (z + (6 * vnoise(XX / 40.0, XX * 0.0, 43)).astype(np.int32)) // 7; wcol = ST[hsh(lay, XX // 23) % 7] * (1.0 - 0.3 * np.clip((ht - z) / 64.0, 0, 1))[..., None]      # 一層一層的岩
    wcol = np.where(((hsh(XX // 2, lay) % 13 == 0) | ((z + XX // 2) % 7 == 0) & (hsh(XX // 9, z // 11) % 3 == 0))[..., None], wcol * 0.7, wcol); wcol = np.where((ht - z <= 2)[..., None], np.where((ht == 0)[..., None], hx('#b09c7e'), wcol * 1.2), wcol)
    wcol = np.where(ef[..., None], wcol * 0.74, wcol); fz = (np.floor(np.clip((-z - SH - 16) / float(VAL - SH - 16), 0, 1) * 5 + bay * 0.999) / 5.0 * 0.9)[..., None]; wcol = wcol * (1 - fz) + MIST[2] * fz      # 岩壁越往下越沒進霧裡
    m = ~(tp & (z == 0)); col[m] = np.where(tp[..., None], tcol, wcol)[m]; zb[m] = (YP - 2 * hh)[m].astype(np.float32); oid[m] = np.where(tp, tid, wid)[m]; fk[m] = np.where(tp, 1, np.where(ef, 3, 2))[m]
    def hook(hm, C0, R0, HS): gr, gc = np.mgrid[0:hm.shape[0], 0:hm.shape[1]]; hv = Hf((gc + 0.5) / HS + C0, (gr + 0.5) / HS + R0) / 32.0; lo = (hv < 0) & (hv > -VAL / 32.0) & (hm <= 0); hm[lo] = hv[lo]; hi = hv > 0; hm[hi] = np.maximum(hm[hi], hv[hi])      # 谷底不登記：影子落在霧海上會像一灘水
    HMAPS.append(hook)
ground(ridge_tex); relief(Hf, 72, -VAL)
def flat(c, r): return Hf(c, r) == 0 and F(c, r) > 0.75      # 這一點在脊頂的平地上

# ---------- 岩、骨、草：這個地點自己的零件 ----------
RKC = [0x2a2622, 0x46423d, 0x625c53, 0x8a8378, 0xa39b88]; HZC = [0x5b5650, 0x635e57, 0x716b63, 0x7d776b, 0x8a8378]      # HZC＝隔著霧看的遠山
def crag(c, r, w, h, seed=0, claw=False, z=0, kind=None, far=False):
    """一塊大岩：腳在 (c, r)，畫面上寬 w px、高 h px。kind＝spire 幾個尖峰｜tooth 一根歪的石牙｜slab 平頂的厚岩板｜dome 風化的圓岩｜stack 疊起來的幾塊（不給就照 seed 輪）。
    claw＝岩面上幾道獸爪刮出的深溝；far＝谷底冒出霧海的遠山（顏色淡、腳沒進霧裡、不擋路）。會擋路。"""
    kind = 'spire' if far else kind or ('spire', 'dome', 'slab', 'tooth', 'stack')[seed % 5]; rng = np.random.RandomState(seed * 17 + 3); b = w // 8; Hh = h + 2 * b + 2; yy, xx = np.mgrid[0:Hh, 0:w]; x = (xx - w / 2.0 + 0.5) / (w / 2.0); pr = np.clip(1 - x * x, 0, 1) ** 0.5
    if kind == 'spire':
        pk_ = np.zeros(xx.shape, np.float32)
        for i in range(3): xk = rng.uniform(-0.5, 0.5); pk_ = np.maximum(pk_, rng.uniform(0.55, 1.0) * (1.0 if i == 0 else 0.8) * np.clip(1 - np.abs(x - xk) / rng.uniform(0.35, 0.7), 0, 1) ** 0.7)
        pk_ = pk_ * pr ** 0.5
    elif kind == 'tooth': pk_ = np.clip(1 - np.abs(x - 0.2 + 0.25 * np.abs(x)) / 0.62, 0, 1) ** 0.55
    elif kind == 'slab': pk_ = np.minimum(1.0, 1.5 * np.clip(1 - np.abs(x) ** 5, 0, 1)) * (0.82 + 0.16 * x)
    elif kind == 'dome': pk_ = np.clip(1 - np.abs(x) ** 2.6, 0, 1) ** 0.6 * (0.92 + 0.08 * np.sin(x * 5 + seed))
    else: pk_ = np.array([0.5, 0.78, 1.0, 0.66, 0.4])[np.clip(((x + 1) * 2.5 + rng.uniform(-0.3, 0.3)).astype(np.int64), 0, 4)] * np.clip((1 - np.abs(x)) * 6, 0, 1)
    ty = Hh - b - 1 - h * pk_ - (0 if kind in ('slab', 'dome') else 3) * (hsh(xx // 4 + seed, xx * 0) % 3); by = Hh - b - 1 + b * pr; m = (yy >= ty) & (yy <= by) & (pr > 0.05)
    L = 0.8 - 0.5 * (yy - ty) / np.maximum(by - ty, 1) - 0.42 * x + 0.5 * (vnoise(xx / 11.0 + seed, yy / 15.0, 71 + seed) - 0.5) + ((hsh((xx + yy // 3) // 7 + seed, yy // 10) % 5) - 2) * 0.05
    if kind in ('slab', 'stack'): L = L - 0.16 * ((yy + xx // 5) % 9 == 0)      # 一層一層的節理
    a = np.array(HZC if far else RKC, np.int64)[np.clip((L * 5).astype(np.int64), 0, 4)]; a = np.where((hsh(xx // 2 + seed, yy // 6) % 17 == 0) & (L > 0.25) & (not far), RKC[1], a); a = np.where(m, a, -1)
    if far: fade = (yy - (Hh - b - 0.6 * h)) / (0.5 * h); a = np.where(fade > np.array([[0.05, 0.55], [0.8, 0.3]])[yy % 2, xx % 2], -1, a); return sprite(a, c, r, z)
    if claw:      # 四道平行的斜溝，溝的右緣一線亮
        x0 = int(w * 0.36); y0 = int(Hh - b - h * 0.55)
        for k in range(4):
            for s_ in range(int(h * 0.38)):
                px, py = x0 + k * 6 - s_ // 3, y0 + s_ + (k % 2) * 3
                if 0 <= py < Hh and 1 <= px < w - 2 and a[py, px] >= 0: a[py, px] = a[py, px - 1] = RKC[0]; a[py, px + 1] = RKC[4] if a[py, px + 1] >= 0 else -1
    o = sprite(a, c + b / 32.0, r + b / 32.0, z, outline=True); blob_shadow(c, r, w * 0.36, 6, h); return o
_BL = {0xc4bcaa: 0xf2efe6, 0xa39b88: 0xdcd9cf, 0x7d776b: 0xb9b5aa}      # 曬白的骨：比沼裡泡舊的亮（kit 的 bones 是髒灰白）
def bleach(a): return np.vectorize(lambda v: _BL.get(int(v), int(v)))(a)
WBONE = {k: bleach(v) for k, v in BONES.items()}
def rib(h, lean=1):      # 一根插在地上的大獸肋骨：高 h px，越往上越彎、越細；lean＝往右(1)或往左(-1)彎
    w = int(h * 0.45) + 8; a = np.full((h + 1, w), -1, np.int64)
    for y in range(h + 1):
        t = y / float(h); x = int(1 + (w - 8) * t ** 1.9); th = 5 if t < 0.4 else (4 if t < 0.7 else (3 if t < 0.9 else 2))
        for k in range(th): a[h - y, x + k] = 0xf2efe6 if k < th - 2 else (0xdcd9cf if k == th - 2 else 0x8f8b80)
    return a if lean > 0 else a[:, ::-1]
BP = {'B': '#f2efe6', 'b': '#dcd9cf', 'd': '#b9b5aa', 'k': '#4c4740'}
BIGSKULL = spr(['.b........b...', 'bb..BBBBB.bb..', 'bd.BBBBBBBbb..', '.dBBBBBBBBBb..', '.BBkkBBBkkBBb.', '.BBkkBBBkkBBb.', '..BBBBkBBBBb..', '...BBBBBBBb...', '...BdBdBdBd...', '....d.d.d.....'], BP, True)      # 帶角的大獸頭骨
def carcass(c, r, dc, dr, n=6, h=34, skull=True):      # 一副大獸的骨架：沿 (dc, dr) 方向一節一節的脊骨，每節左右各一根肋骨拱起來，頭骨在前端
    L = np.hypot(dc, dr); dc /= L; dr /= L
    for i in range(n):
        cc, rr = c + dc * i * 0.42, r + dr * i * 0.42; hi = int(h * (0.55 + 0.45 * np.sin(np.pi * (i + 0.7) / (n + 0.4))))
        sprite(WBONE['skull' if i == -1 else 'spine'][:, :12], cc, rr, 0); sprite(rib(hi, 1), cc - dr * 0.3, rr + dc * 0.3, 0, dx=-hi // 5); sprite(rib(hi, -1), cc + dr * 0.3, rr - dc * 0.3, 0, dx=hi // 5)
    if skull: sprite(BIGSKULL, c - dc * 0.6, r - dr * 0.6, 0)
DRY = spr(['.l..L.', 'l.lL.l', '.lLl..'], {'l': '#74663f', 'L': '#b0a078'}, True)      # 枯草
PAW = spr(['.k.k.', 'k...k', '.kkk.', '.kkk.'], {'k': '#3a3020'}, True, False); HOOF = spr(['kk.kk', 'kk.kk', 'k...k'], {'k': '#3a3020'}, True, False)
def trail(kind, c, r, dc, dr, n=6):      # 一串腳印（貼在地上）：狼是掌印、豬是分瓣的蹄印，從 (c, r) 往 (dc, dr) 的方向離開獸徑
    for i in range(n): j = (i % 2) * 2 - 1; sprite(kind, c + dc * i * 0.5 + dr * j * 0.13, r + dr * i * 0.5 - dc * j * 0.13, 0, bias=0.05, flip=i % 2 == 1)
def bush(c, r, n=2):      # 清心叢：矮叢上幾片清心葉（遊戲的物品圖示）
    sprite(spr(['..gGg.gG..', '.gGGgGGGg.', 'gGgGGGgGGg', 'gGGgGgGGgd', '.dgGGgGgd.', '..ddtddd..'], {'g': '#3f6044', 'G': '#5a8058', 'd': '#2a4030', 't': '#5c3d28'}, True), c, r, 0)
    for dx, dy in ((-6, -8), (5, -11), (0, -3))[:n]: sprite(icon('leaf_qx'), c, r, 0, dx=dx, dy=dy, bias=3.0)

# ---------- 山獵盟獵棚：北面一道原木牆、前面兩根柱子，幾根椽子上搭著一張張縫起來的獸皮（北高南低，皮在椽子之間往下垂）；棚前一個火塘、一排皮架 ----------
HIDE = np.array([hx(x) for x in ['#8a5e3c', '#a67a50', '#7c5335', '#9a6e45']])
SC0, SC1, SR0, SR1 = 11.6, 16.4, -3.7, -1.7; RK_, RZ = 10, 84      # 皮頂每格降 RK_ px，北邊高 RZ
def rz(r): return RZ - RK_ * (r - (SR0 - 0.2))
def hide_tex(c, r):      # 一張張獸皮：錯開排、大小不一，接縫壓一道深線、上面一針一針的淺色；椽子上亮、兩根椽子中間垂下去的地方暗
    ci = (c * U).astype(np.int64); ri = (r * U).astype(np.int64); j = ri // 50; cc = ci + (hsh(j, j * 0 + 3) % 5) * 19; pw = 64 + (j % 3) * 16; rgb = HIDE[hsh(cc // pw, j) % 4] * (0.9 + 0.16 * vnoise(c * 3, r * 3, 81))[..., None]
    sag = np.abs(np.sin(np.pi * (c - SC0 + 0.3) / 1.4)); rgb = rgb * (0.78 + 0.3 * sag)[..., None]; rgb = np.where((sag > 0.985)[..., None], rgb * 1.12 + 6, rgb)
    seam = (cc % pw < 3) | (ri % 50 < 3); rgb = np.where((hsh(ci // 3, ri // 2) % 9 == 0)[..., None], rgb * 0.86, rgb); return np.where(seam[..., None], np.where(((ci + ri) // 4 % 3 == 0)[..., None], hx('#c4b48c'), hx('#3a2619')), rgb)
box(SC0, SC1, SR0, SR0 + 0.16, 0, int(rz(SR0)) - 2, hx('#6b4a30'), planks(int((SC1 - SC0) * 32), int(rz(SR0)) - 2, WOOD_D, 8, False, None, 5), hx('#3a2619'))
for cc in (SC0, SC1 - 0.16): box(cc, cc + 0.16, SR1 - 0.16, SR1, 0, int(rz(SR1)) - 2, hx('#8a5e3c'), hx('#6b4a30'), hx('#3a2619'))
rid_ = newid(True); EZ = int(rz(SR1 + 0.4)); slope(SC0 - 0.3, SC1 + 0.3, SR0 - 0.2, SR1 + 0.4, RZ, RK_, hide_tex, rid_, True)
south(SC0 - 0.3, SC1 + 0.3, SR1 + 0.4, EZ - 12, EZ, hx('#6b4a30'), rid_, clip=lambda c, zz: zz > EZ - 3 - 9 * np.abs(np.sin(np.pi * (c - SC0 + 0.3) / 1.4 + 1.5708)) ** 3 - 2 * (hsh((c * 9).astype(np.int64), (c * 0).astype(np.int64)) % 2))      # 皮邊：椽子之間垂得長
east(SC1 + 0.3, SR0 - 0.2, SR1 + 0.4, 0, RZ + 2, hx('#553823'), rid_, clip=lambda r, zz: (zz <= rz(r)) & (zz > rz(r) - 5))
for i in range(4): cc = SC0 - 0.3 + 0.7 * (i + 0.35) * 2; box(cc - 0.04, cc + 0.04, SR1 + 0.4, SR1 + 0.62, EZ - 2, EZ + 1, hx('#b98a5a'), hx('#8a5e3c'), hx('#523621'), outline=False, shadow=False)      # 椽子頭
BOXES.append((SC0, SC1, SR0, SR0 + 0.3, 70))
for i, k in enumerate(('hide', 'hide_fine', 'sinew', 'w_bow', 'hide')): sprite(sway(icon(k), 0.6, i, 2, True), SC0 + 0.5 + i * 0.7, SR1 + 0.05, 24, dy=4, bias=1.0)      # 棚口橫樑上掛的皮、筋、弓
shelf(SC0 + 0.5, SC0 + 3.4, SR0 + 0.16, SR0 + 0.5, ['hide', 'trap', 'hide_fine', 'sinew', 'trap', 'hide', 'w_bow', 'hide_fine', 'trap', 'sinew', 'hide', 'meat'], h=47)      # 獵頭帳：北牆一架皮貨和捕獸夾，前面一道收皮的櫃檯，獵頭站在櫃檯後面
counter(SC0 + 0.7, SC0 + 3.6, SR1 - 0.75, SR1 - 0.4); crate(SC1 - 1.0, SR0 + 0.4, 0.7, 16, 0, 3); cyl(SC1 - 0.5, SR1 - 0.6, 20, 16, *BARREL, hoops=[4, 12])
for i, k in enumerate(('hide', 'trap', 'hide_fine')): sprite(icon(k), SC0 + 1.3 + i * 0.8, SR1 - 0.57, 26, dy=4)
PELT = [spr(rows, p, True) for rows, p in ((['.aAAa.', 'aAAAAa', '.AAAA.', '.AaAA.', 'aAAAAa', 'a.aa.a'], {'a': '#6b4a30', 'A': '#b98a5a'}), (['.aAAa.', 'aAAAAa', '.AAaA.', '.AAAA.', 'aAAAAa', 'a.aa.a'], {'a': '#625c53', 'A': '#9a9285'}))]
RC0, RC1, RR = 10.7, 12.6, -0.6      # 皮架：兩根柱子一根橫竿，掛著狼皮和豬皮
for cc in (RC0, RC1): box(cc, cc + 0.1, RR, RR + 0.1, 0, 34, hx('#8a5e3c'), hx('#6b4a30'), hx('#3a2619'))
box(RC0, RC1 + 0.1, RR + 0.02, RR + 0.08, 34, 36, hx('#8a5e3c'), hx('#6b4a30'), hx('#3a2619'), outline=False, shadow=False)
for i in range(4): sprite(sway(PELT[i % 2], 0.7, i * 1.3, 2, True), RC0 + 0.32 + i * 0.46, RR + 0.1, 20, bias=1.0, flip=i % 3 == 0)
FC, FRW = 16.7, 0.3      # 棚前的火塘（別人的營地，所以畫出來）：白天是冷的，只剩灰和燒黑的柴；黃昏、夜裡才燒著
for i, (dx, dy) in enumerate(((-0.28, 0.0), (0.28, 0.02), (0.0, -0.2), (0.0, 0.22), (-0.2, -0.15), (0.2, 0.17))): sprite(ROCK[1], FC + dx, FRW + dy, 0, flip=i % 2 == 0)      # 不登記影子：石頭就在火旁邊，會把火光整圈擋掉
if TIME == 'day': sprite(spr(['..aAa...', '.aAAAak.', 'kkAaAAkk', '.kkaakk.'], {'a': '#8f8b80', 'A': '#b9b5aa', 'k': '#2a2622'}, True), FC, FRW, 0, bias=2.0)
else: EMIS.add(sprite(spr(['..f..', '.fF..', '.oFf.', 'ofFFo', 'oFFfo', '.ooo.'], SW, True), FC, FRW, 3, bias=2.0)); smoke(FC, FRW, 20)
log(FC - 0.9, FRW + 0.5); log(FC + 0.8, FRW - 0.5, 0, True); woodpile(18.3, 19.3, -1.9, -1.5, 16)      # 火邊坐的兩根木頭；棚東一垛柴

# ---------- 大岩：獸潮道口兩塊爪痕岩夾著東南那條支路；西北角一堆岩擋著後面的馴獸棚（隱）；其餘散在脊邊。形狀輪著換 ----------
crag(25.9, 16.7, 100, 74, 1, True, kind='slab'); crag(29.9, 15.5, 92, 82, 2, True, kind='stack')
crag(6.6, 7.3, 112, 80, 3, kind='spire'); crag(5.5, 7.7, 60, 44, 4, kind='dome'); crag(8.1, 6.9, 54, 60, 5, kind='tooth')
for a in ((24.6, 7.6, 60, 66, 8, True), (1.4, 7.8, 54, 40, 6), (12.2, 12.6, 58, 34, 7), (34.6, 11.6, 60, 62, 3), (20.6, 12.7, 46, 30, 9), (33.4, 6.4, 58, 44, 12), (1.6, 11.3, 48, 30, 11), (9.3, 6.3, 60, 50, 13), (19.0, 6.6, 44, 56, 18), (27.4, 12.9, 40, 26, 16)): crag(*a)
for a in ((5.4, 13.3, 70, 44, 21), (19.0, 13.4, 50, 34, 22), (31.6, 13.3, 60, 40, 24), (25.0, 17.4, 44, 30, 26), (9.2, 5.3, 40, 30, 27)): crag(*a, z=-SH)      # 脊下那一階的亂石
for a in ((3, -7, 190, 120, 31), (15, -11.5, 150, 96, 33), (25, -7, 210, 130, 30), (33, -1.5, 120, 80, 32), (-3, 0, 150, 90, 34), (28, -12, 130, 80, 40), (3, 18.5, 170, 110, 35), (12, 20.5, 130, 80, 38), (21.5, 20.5, 200, 120, 36), (35, 17, 150, 100, 37), (-3, 15, 120, 70, 39)): crag(*a, z=-VAL, far=True)      # 谷底冒出霧海的矮山
# ---------- 採集點（常駐的四個）：腳印貼在地上；清心叢是矮叢。會閃的星、名牌、剩幾份由遊戲畫 ----------
trail(PAW, 6.7, 10.9, -0.5, 0.85, 4); trail(HOOF, 22.7, 8.8, 0.25, -0.97, 4); trail(PAW, 30.7, 11.1, 0.55, 0.85, 5); bush(23.6, 12.9)
# ---------- 白骨夾道：獸徑兩邊各一行插在地上的大肋骨，往路中間彎，被獸群沖得歪歪倒倒；幾副整副的大獸骨架當地標；地上再散些小骨頭 ----------
_rg = np.random.RandomState(11); KINDS = ('ribs', 'skull', 'long', 'spine', 'long', 'skull')
def along(pts, step):      # 沿折線每隔 step 格取一點，回傳 (c, r, 法線方向)
    out = []
    for (a0, b0), (a1, b1) in zip(pts, pts[1:]):
        L = np.hypot(a1 - a0, b1 - b0)
        for t in np.arange(0, L, step): out.append((a0 + (a1 - a0) * t / L, b0 + (b1 - b0) * t / L, -(b1 - b0) / L, (a1 - a0) / L))
    return out
for i, (cc, rr, nx, ny) in enumerate(along(MAIN, 1.3) + along(SE, 1.3)):
    for sd in (1, -1):
        c2, r2 = cc + nx * 1.12 * sd + 0.12 * _rg.randn(), rr + ny * 1.12 * sd + 0.1 * _rg.randn(); u = _rg.rand()
        if not flat(c2, r2) or pdist(c2, r2, SIDE) < 0.7 or (pdist(c2, r2, SE) < 0.9 and pdist(c2, r2, MAIN) < 2.2): continue
        if u < 0.78: sprite(rib(int(34 + 18 * _rg.rand()), sd), c2, r2, 0)
        elif u < 0.92: sprite(WBONE['long'], c2, r2, 0, flip=sd > 0)      # 倒了的
for i, (cc, rr, nx, ny) in enumerate(along(MAIN, 0.9) + along(SE, 1.0)):
    sd = (i % 2) * 2 - 1; o = 1.7 + 0.8 * _rg.rand(); cc += nx * o * sd + 0.3 * _rg.randn(); rr += ny * o * sd + 0.2 * _rg.randn()
    if flat(cc, rr) and _rg.rand() < 0.7: sprite(WBONE[KINDS[i % 6]], cc, rr, 0, flip=_rg.rand() < 0.5)
carcass(8.6, 8.0, 1, 0.15, 7, 40); carcass(18.2, 11.4, 1, -0.1, 6, 36); carcass(31.0, 7.9, -1, 0.1, 6, 34); carcass(24.6, 14.2, 1, -0.25, 5, 30, False); carcass(3.4, 11.6, 1, 0.05, 5, 30)
for cc, rr, fl in ((14.8, 11.5, False), (28.2, 8.2, True), (22.0, 11.6, False)): sprite(BIGSKULL, cc, rr, 0, flip=fl)
for k, cc, rr in (('skull', 26.2, 8.3), ('long', 26.7, 8.1), ('skull', 27.4, 17.2), ('long', 27.0, 14.3)): sprite(WBONE[k], cc, rr, 0)
rock(26.1, 7.9, 0); rock(26.7, 8.4, 2); rock(26.4, 7.7, 1)      # 翻找處：一小堆疊起來的石頭，壓著骨頭
# ---------- 枯樹、倒木（柴）、枯草 ----------
dead_tree(20.3, 7.3, h=70, moss=0); dead_tree(3.6, 12.0, True, h=60, moss=0); dead_tree(33.6, 12.2, h=56, moss=0); dead_tree(17.3, 13.3, True, h=66, moss=0)
for a in ((6.4, 13.5), (31.0, 13.4, True), (18.6, 13.6)): dead_tree(*a, z=-SH, h=56, moss=0)
log(16.6, 14.3); log(17.0, 14.7, 0, True); log(16.1, 14.8)
_rg = np.random.RandomState(5)
for _ in range(110):
    cc, rr = _rg.uniform(0, CW), _rg.uniform(1, RH - 1)
    if flat(cc, rr) and pdist(cc, rr, MAIN) > 1.0 and pdist(cc, rr, SE) > 1.0: sprite(DRY, cc, rr, 0)
# ---------- 馴獸棚（隱）：西北角岩堆後面的一圈木柵，柵門朝南。平常不畫（PEN=1 才畫） ----------
PC0, PC1, PR0, PR1 = 2.3, 4.7, 2.5, 4.1; HC0, HC1, HR0, HR1 = 5.2, 6.9, 2.3, 3.5      # 獸欄；看棚人的棚子
XS_BLOCK = [(PC0 - 0.1, PC1 + 0.2, PR0 - 0.1, PR1 + 0.2), (HC0 - 0.1, HC1 + 0.1, HR0 - 0.1, HR0 + 0.75), (HC0 - 0.1, HC0 + 0.2, HR1 - 0.2, HR1 + 0.1), (HC1 - 0.2, HC1 + 0.1, HR1 - 0.2, HR1 + 0.1), (1.7, 3.3, 4.55, 5.2)]      # 疊上去以後走不過去的格子 [c0, c1, r0, r1]
PEN_RECT = (scr(0.5, 6.5)[0], scr(0.5, -1.5)[1] - 70, scr(10.5, -1.5)[0] - scr(0.5, 6.5)[0], scr(8.0, 6.5)[1] + 8 - scr(0.5, -1.5)[1] + 70)      # 小圖疊在底圖的哪裡 [x, y, 寬, 高]（留了影子的位置）
if PEN:
    LG = (hx('#9a8a66'), hx('#6a5c40'), hx('#3a3020'))
    for a0, a1, rr in ((PC0, PC1, PR0), (PC0, PC1 - 0.9, PR1)):      # 一圈木柵：北邊一整道，南邊東段留柵門
        for z0 in (9, 19): box(a0, a1, rr, rr + 0.07, z0, z0 + 3, *LG, outline=False)
        for cc in np.arange(a0, a1 + 0.01, 0.6): box(cc, cc + 0.1, rr - 0.02, rr + 0.08, 0, 27 + int(cc * 7) % 5, *LG)
    for cc in (PC0, PC1):
        for z0 in (9, 19): box(cc, cc + 0.07, PR0, PR1, z0, z0 + 3, *LG, outline=False)
        for rr in np.arange(PR0 + 0.45, PR1, 0.5): box(cc - 0.02, cc + 0.08, rr, rr + 0.1, 0, 27 + int(rr * 7) % 5, *LG)
    box(2.9, 4.0, 2.9, 3.2, 0, 8, hx('#5c4a30'), hx('#6a5c40'), hx('#3a3020')); box(3.5, 3.6, 3.6, 3.7, 0, 16, *LG)      # 食槽、拴獸的樁
    box(HC0, HC1, HR0, HR0 + 0.14, 0, 44, hx('#6a5c40'), planks(int((HC1 - HC0) * 32), 44, WOOD_D, 8, False, None, 9), hx('#3a3020'))      # 看棚人的棚子：北面一道木牆、四根柱子撐一片皮頂，三面敞開
    for cc, rr in ((HC0, HR0), (HC1 - 0.12, HR0), (HC0, HR1 - 0.12), (HC1 - 0.12, HR1 - 0.12)): box(cc, cc + 0.12, rr, rr + 0.12, 0, 46, *LG)
    hf = img(int((HC1 - HC0 + 0.5) * 32), 6, '#6b4a30'); rect(hf, 0, 0, hf.shape[1], 1, '#9a6e45'); box(HC0 - 0.25, HC1 + 0.25, HR0 - 0.2, HR1 + 0.25, 46, 52, lambda c, r: hide_tex(c / float(U) + 7.0, r / float(U) - 6.0) * 0.82, hf, hf[:, :int((HR1 - HR0 + 0.45) * 32)] * 0.72, shadow=False)
    counter(HC0 + 0.25, HC1 - 0.3, HR0 + 0.45, HR0 + 0.75, dark=True); sprite(icon('trap'), HC0 + 0.7, HR0 + 0.6, 26, dy=4); sprite(icon('trap'), HC0 + 1.2, HR0 + 0.6, 26, dy=4)      # 攤檯：賣捕獸夾、收活獸
    for i, cc in enumerate((1.8, 2.6)):      # 兩個空的獸籠：木條釘的
        bars = planks(22, 20, ['#6a5c40', '#2a2622'], 4, True, None, i); box(cc, cc + 0.7, 4.65, 5.15, 0, 20, hx('#5c4a30'), bars, bars[:, :16] * 0.72)

# ---------- 動線：從東口（青霧藥林那邊）進來，每個站位都要走得到；脊下走不到 ----------
T = {'東口': (35.0, 9.4), '西口': (0.8, 9.6), '東南口': (29.8, 18.8), '露宿空地': (15.0, 14.1), '狼跡（西）': (7.0, 10.4), '豬跡': (22.9, 9.3), '狼跡（東）': (30.4, 10.6), '清心叢': (23.6, 13.6),
     '撿柴處': (16.3, 13.7), '翻找處': (26.6, 9.3), '鹿徑': (19.6, 7.9), '石菇處': (9.6, 7.3), '麻沸處': (13.4, 13.5), '霧蘭處': (2.6, 10.6), '野菜處': (32.2, 7.2), '血苔處': (3.0, 8.7), '爪痕岩隘口': (27.9, 16.2),
     '獵棚櫃檯前': (13.9, -1.0), '獵棚空地': (15.4, 0.9), '獵棚柴垛': (18.6, -1.0), '獵棚皮架前': (11.7, 0.2), '獵棚崖邊': (11.3, 1.6), '馴獸棚攤前': (6.05, 3.9), '馴獸棚空地': (4.6, 5.2)}
# 站位對到遊戲資料的哪一筆（寫法同 js/iso_qingwu.js 的 ids）：出口＝往哪個地點；fire／wood／look＝這個地點的生火露宿、撿柴、翻找；t1…＝D.WILDS.kugu.points；x1＝D.EXPLORE.kugu 的鹿徑；cs_*＝條件採集；wxmoss＝紅霧潮後的血苔；
# liepeng、xunshou＝分地點自己的空地（生火、露宿）；liepeng_0、xunshou_0＝那一棟建築的櫃檯／攤前；liepeng.wood、liepeng.look＝在獵棚那一塊撿柴、看四周
IDS = {'東口': 'qingwu', '西口': 'shigu', '東南口': 'sj02', '露宿空地': 'fire', '撿柴處': 'wood', '翻找處': 'look', '狼跡（西）': 't1', '豬跡': 't2', '狼跡（東）': 't3', '清心叢': 'h1', '鹿徑': 'x1',
       '石菇處': 'cs_mush', '麻沸處': 'cs_mafei', '霧蘭處': 'cs_orchid', '野菜處': 'cs_yecai', '血苔處': 'wxmoss', '獵棚櫃檯前': 'liepeng_0', '獵棚空地': 'liepeng', '獵棚柴垛': 'liepeng.wood', '獵棚崖邊': 'liepeng.look', '馴獸棚攤前': 'xunshou_0', '馴獸棚空地': 'xunshou'}
GATHER = [dict(name='狼跡（西）', id='t1', kind='track', at=[6.7, 10.9], max=2), dict(name='豬跡', id='t2', kind='track', at=[22.7, 8.8], max=1), dict(name='狼跡（東）', id='t3', kind='track', at=[30.7, 11.1], max=1), dict(name='清心叢', id='h1', kind='qx', at=[23.6, 12.9], max=2)]      # 常駐採集點畫在哪、畫了幾份
assert set(IDS) <= set(T) and all(not (a - 0.3 < T[k][0] < b + 0.3 and c - 0.3 < T[k][1] < d + 0.3) for k in ('馴獸棚攤前', '馴獸棚空地') for a, b, c, d in XS_BLOCK), '馴獸棚的站位落在木柵、棚子佔掉的格子裡'
walk_check(T['東口'], T, blockf=lambda c, r: (Hf(c, r) != 0) | (F(c, r) <= 0.62) | (c < -0.5) | (c > CW + 0.5))
assert not WALK[0][int((18.0 - WORLD[1]) * 8), int((8.0 - WORLD[0]) * 8)] and not WALK[0][int((0.0 - WORLD[1]) * 8), int((22.0 - WORLD[0]) * 8)] and not WALK[0][int((3.0 - WORLD[1]) * 8), int((25.0 - WORLD[0]) * 8)], '脊下不該走得到'
VIS = {}
for k, (c, r) in T.items():      # 每個站位：站一個人（寬 40、高 58 px）在那裡，至少看得到六成，不能被岩、樹、棚整個擋住
    x, y = scr(c, r)
    if 20 <= x < W - 20 and 58 <= y < H: VIS[k] = np.mean([zb[y - j, x + i] <= (c + r) * 16 + j + 1.5 for j in range(58) for i in range(-20, 20)]); assert VIS[k] >= 0.6, '%s 被擋住（只看得到 %d%%）' % (k, VIS[k] * 100)
print('站位 %d 個都走得到；畫面內 %d 個，最少看得到 %d%%' % (len(T), len(VIS), min(VIS.values()) * 100))

FIRE = (1.0, 0.6, 0.26)
render([(FC, FRW + 0.3, 22, FIRE, 8.0, 2.4), (-3.0, 9.5, 40, (1.0, 0.22, 0.16), 9.0, 1.2)], bounds=(-1, CW + 1, -14, RH + 2))      # 夜裡：獵棚一堆火；西邊紅霧一點暗光

from PIL import Image
# 西邊（往酉神裂口的方向）的遠景是紅霧：把地圖西緣外的霧牆染成暗紅；黃昏最重
_cw = (XP + 2 * YP) / float(U); _rw = (2 * YP - XP) / float(U); _a = np.clip((0.5 - _cw) / 4.0 + 0.7 * (vnoise(_cw * 0.5, _rw * 0.5, 7) - 0.5), 0, 1) * {'day': 0.45, 'dusk': 0.7, 'night': 0.5}[TIME]
_bay = np.array([[0, 2], [3, 1]], np.float32)[YY % 2, XX % 2] / 4.0; _a = (np.floor(_a * 6 + _bay * 0.999) / 6.0)[..., None]
_im = np.asarray(Image.open(OUT).convert('RGB')).astype(np.float32); Image.fromarray((_im * (1 - _a) + np.array({'day': (150, 70, 62), 'dusk': (170, 52, 40), 'night': (70, 22, 26)}[TIME], np.float32) * _a).astype(np.uint8)).save(OUT)

if EXP:      # 輸出遊戲用的圖與資料，格式同 town.py（SPEC-ART4 第 1 節）；沒有北坡、石階、門口，所以 tz=0、te 設在地圖外、其餘留空
    import base64, json
    os.makedirs(EXP + '/img/iso', exist_ok=True); dep = np.where(zb < -1e8, 0, np.clip((zb + 512) * 16, 1, 65535)).astype(np.uint16)
    if PEN:      # 馴獸棚的木柵：只留跟底圖不一樣的像素（其餘透明），疊在底圖的 inside.xunshou 那一塊上；白天那次另外輸出深度（B＝255 的像素才算數）。底圖要先輸出好
        x, y, w, h = PEN_RECT; cut = lambda a: a[y:y + h, x:x + w]; v = np.asarray(Image.open(OUT).convert('RGB')).astype(int); b = np.asarray(Image.open('%s/img/iso/kugu_%s.png' % (EXP, TIME)).convert('RGB')).astype(int)
        m = np.abs(v - b).sum(2) > 0; print('木柵', TIME, '不一樣的像素', int(m.sum()), '落在小圖外的', int(m.sum() - cut(m).sum())); Image.fromarray(np.dstack([cut(v) * cut(m)[..., None], cut(m) * 255]).astype(np.uint8), 'RGBA').save('%s/img/iso/kugu_in_xunshou_%s.png' % (EXP, TIME), optimize=True)
        if TIME == 'day': bd = np.asarray(Image.open(EXP + '/img/iso/kugu_depth.png').convert('RGB')).astype(np.uint16); md = cut(dep != (bd[..., 0] << 8 | bd[..., 1])); Image.fromarray(np.dstack([cut(dep) >> 8, cut(dep) & 255, md * 255]).astype(np.uint8)).save(EXP + '/img/iso/kugu_in_xunshou_depth.png', optimize=True)
    else:
        Image.open(OUT).convert('RGB').save('%s/img/iso/kugu_%s.png' % (EXP, TIME), optimize=True)
        if TIME == 'day':
            Image.fromarray(np.dstack([dep >> 8, dep & 255, np.zeros_like(dep)]).astype(np.uint8)).save(EXP + '/img/iso/kugu_depth.png', optimize=True)
            g = WALK[0]; J = dict(w=W, h=H, ox=scr(0, 0)[0], oy=scr(0, 0)[1], tz=0, te=-99, steps=[], doors={k: T[k] for k in ('獵棚櫃檯前', '馴獸棚攤前')}, pts=T, ids=IDS, lamps=[], gather=GATHER, inside={'xunshou': list(PEN_RECT)}, block={'xunshou': [list(b) for b in XS_BLOCK]},
                                  walk=dict(c0=WORLD[0], r0=WORLD[1], hs=WALK[1], w=g.shape[1], h=g.shape[0], bits=base64.b64encode(np.packbits(g).tobytes()).decode()))
            open(EXP + '/js/iso_kugu.js', 'w').write("/* 產生檔，不要手改：EXPORT=<repo 根目錄> VIEW=all python3 .claude/skills/shanhai-iso-scene/scripts/drafts/kugu.py day（格式同 js/iso_huiyao.js，SPEC-ART4 第 1 節）。\n * 枯骨獸徑斜視角場景的原點、可走格（每格 1/%d 格，bits 是逐列打包的位元）、站位（pts，格座標 [c, r]）、ids（站位對到遊戲資料的哪一筆）、gather（常駐採集點畫在哪、畫了幾份）、\n * 馴獸棚（隱藏的分地點）那張小圖疊在底圖的哪裡（inside.xunshou：[x, y, 寬, 高]）和它疊上去以後佔掉的可走格（block.xunshou：[c0, c1, r0, r1]）。人走的地方都在同一個高度（tz=0），沒有門口。 */\n'use strict';\n(window.SHL_ISO_DATA = window.SHL_ISO_DATA || {}).kugu = %s;\n" % (WALK[1], json.dumps(J, ensure_ascii=False)))
    print('exported', 'xunshou' if PEN else 'all', TIME)
