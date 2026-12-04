"""地形：用一張字元地圖決定哪裡是地、哪裡是淺水、哪裡是深水，畫出不規則的水面和泥岸。
用法：
    F = tilemap(ROWS, {'#': 1, ':': 0, '~': -1})      # 一個字一格；ROWS[r][c]。回傳 F(c, r)：> 0.5 是地、-0.5～0.5 是淺水（走得過）、≤ -0.5 是深水（走不過）
    ground(mud_tex(F)); marsh(F)                       # marsh() 要緊接在 ground() 之後
    walk_check(起點, 目標, blockf=deep(F), free=DECKS) # 深水當障礙，棧道（kit.stilt 的 DECKS）當通路
"""
from iso import *

def tilemap(rows, vals, default=1.0, c0=0, r0=0, wobble=1.0):
    """字元地圖 → 平滑的場。vals＝{字元: 數值}，沒列到的字用 default。格子之間線性過渡，再加一點雜訊讓邊緣不是直線（wobble=0 關掉）。
    回傳 f(c, r)，c、r 是「格」（可以是陣列）。同一張地圖可以用不同的 vals 取出不同的場（例如水深一張、路一張）。"""
    assert len(set(len(x) for x in rows)) == 1, '字元地圖每一列要一樣長'
    G = np.array([[vals.get(ch, default) for ch in row] for row in rows], np.float32); nr, nc = G.shape
    def f(c, r):
        c = np.asarray(c, np.float32); r = np.asarray(r, np.float32)
        x = np.clip(c - c0 - 0.5, 0, nc - 1.001); y = np.clip(r - r0 - 0.5, 0, nr - 1.001); xi = x.astype(np.int64); yi = y.astype(np.int64); fx = x - xi; fy = y - yi
        v = (G[yi, xi] * (1 - fx) + G[yi, xi + 1] * fx) * (1 - fy) + (G[yi + 1, xi] * (1 - fx) + G[yi + 1, xi + 1] * fx) * fy
        return v + wobble * (0.5 * (vnoise(c * 1.7, r * 1.7, 51) - 0.5) + 0.2 * (vnoise(c * 4.3, r * 4.3, 52) - 0.5)) if wobble else v
    return f
def deep(F): return lambda c, r: F(c, r) <= -0.5      # 給 walk_check(blockf=…)：深水走不過

MUD = np.array([hx(x) for x in ['#5a5040', '#50473a', '#463e32', '#665a46']])
def mud_tex(F):
    """沼地的地面：泥灘＋一塊一塊的濕草，靠水的地方顏色變深。要加路、加別的地面時，把它包一層再傳給 ground()。"""
    def f(c, r):
        cf = c / float(U); rf = r / float(U); v = F(cf, rf); k = hsh(c // 9, r // 5) % 9; rgb = MUD[np.where(k < 4, 0, np.where(k < 6, 1, np.where(k < 8, 2, 3)))]
        gp = vnoise(cf * 1.1, rf * 1.1, 21) + 0.3 * vnoise(cf * 4, rf * 4, 22) > 0.74
        rgb = np.where(gp[..., None], rgb * 0.62 + hx('#566638') * 0.38, rgb); rgb = np.where((gp & (hsh(c // 3, r // 5) % 11 == 0))[..., None], hx('#7a8a4c'), rgb); rgb = np.where((gp & (hsh(c // 3 + 7, r // 5) % 9 == 0))[..., None], hx('#3f4a2c'), rgb)
        wet = np.clip((0.95 - v) / 0.45, 0, 1); rgb = rgb * (1 - 0.34 * wet[..., None])      # 越靠水越濕、越深
        return np.where(((v < 0.62) & (hsh(c // 2, r // 2) % 5 == 0))[..., None], rgb * 1.25 + 8, rgb)      # 水邊濕泥的反光點
    return f

WCOL = np.array([hx(x) for x in ['#4a4a3c', '#39463a', '#2c3a32', '#222e2a', '#1a2422']])      # 水色：岸邊的泥水 → 黑綠 → 最深
def marsh(F, wz=6):
    """照場 F 挖出不規則的水面：水面比地面低 wz px，靠北、靠西的岸露出一圈泥壁；水色隨深度變黑，淺水有浮萍，深水冒泡，水面有油亮的反光（動圖時會動）。
    要緊接在 ground() 之後呼叫。會自己把水面登記到擋光高度圖裡。"""
    wid = newid(False); bkid = newid(False)
    def dn(a, i): b = np.roll(a, i, 0); b[:i] = a[0]; return b      # 同一個像素、往下 i px 的那一點，就是畫面上方 i 列的地面點
    cg = (XP + 2 * YP) / float(U); rg = (2 * YP - XP) / float(U); F0 = F(cg, rg); land = F0 > 0.5; h = np.zeros((H, W), np.int32)
    for i in range(wz, 0, -1): h = np.where(dn(land, i), i, h)      # 視線往下走 i px 就撞到岸 → 這個像素看到的是泥壁，深 i px
    bank = ~land & (h > 0); wat = ~land & (h == 0); Fw = dn(F0, wz); cw = cg - wz / 32.0; rw = rg - wz / 32.0
    bay = np.array([[0, 2], [3, 1]], np.float32)[YY % 2, XX % 2] / 4.0; d = np.clip((0.5 - Fw) / 1.3, 0, 0.999)
    wcol = WCOL[np.floor(d * 4 + bay * 0.999).astype(np.int64)]
    xs = XX + np.round(1.6 * np.sin(PH + YY * 0.37)).astype(np.int64); hh = hsh(xs // 10, YY // 3); tw = np.sin(PH * (1 + hh % 2) + (hh % 16) / 16.0 * 6.283); dsh = (YY % 3 == 0) & (xs % 10 < 4 + hh % 4)
    wcol = np.where((dsh & (hh % 7 == 0) & (tw > -0.3))[..., None], wcol * 1.5 + 22, wcol); wcol = np.where((dsh & (hh % 7 == 1) & (tw > 0.0))[..., None], wcol * 0.7, wcol)
    weed = (Fw > -0.25) & (vnoise(cw * 2.3, rw * 2.3, 61) > 0.60) & (hsh(XX // 2, YY) % 3 == 0)      # 浮萍
    wcol = np.where(weed[..., None], np.where((hsh(XX // 2, YY) % 2 == 0)[..., None], hx('#566638'), hx('#7a8a4c')), wcol)
    bh = hsh(XX // 14, YY // 8); bp = ((FR / float(NF)) * (1 + bh % 2) + (bh % 32) / 32.0) % 1.0 if ANIM else (bh % 32) / 32.0      # 冒泡：一圈小亮環，動圖時由小變大再破
    bx = XX % 14 - 7; by = (YY % 8 - 4) * 2; rr_ = np.sqrt(bx * bx + by * by); ring = (bh % 9 == 0) & (Fw < -0.3) & (bp < 0.6) & (np.abs(rr_ - 1 - bp * 7) < 0.8)
    wcol = np.where(ring[..., None], hx('#8a9a8c'), wcol)
    col[wat] = wcol[wat]; zb[wat] = (YP - 2 * wz)[wat]; oid[wat] = wid; fk[wat] = 1
    bcol = np.where((h <= 1)[..., None], hx('#6a5c40'), np.where(((h + XX // 3) % 3 == 0)[..., None], hx('#3a3020'), hx('#463a2a'))); bcol = np.where((h >= wz - 1)[..., None], hx('#2a2a22'), bcol)
    col[bank] = bcol[bank]; zb[bank] = (YP - 2 * h)[bank].astype(np.float32); oid[bank] = bkid; fk[bank] = 2
    def hook(hm, C0, R0, HS): gr, gc = np.mgrid[0:hm.shape[0], 0:hm.shape[1]]; hm[(F((gc + 0.5) / HS + C0, (gr + 0.5) / HS + R0) <= 0.5) & (hm <= 0)] = -wz / 32.0
    HMAPS.append(hook)
