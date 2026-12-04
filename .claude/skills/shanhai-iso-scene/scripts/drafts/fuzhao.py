"""腐骨沼（地點 fuzhao）：戶外、整個地點一張大地圖 34×26 格。北邊一道山壁（缺口往沉淵祭窟）、山腳一條土堤路（西頭往灰窯鎮）；
西北岸毒藤叢、東北角沼民水寨（高腳屋、棧道）、中間一條淺水的標竿路往南到沼心乾地、沼心四周是骨層、西岸渡口棧橋、東邊沼蛭淺灘、東南小島上沼蠱草棚（隱）、南岸往無名古塚（隱）。
用法：[VIEW=all|north|vine|village|poles|bones|ferry|leech|island|south] [WALK=1] [GSTYLE=glint|near|bare] [WX=fog] python3 fuzhao.py [day|dusk|night]。座標：c 往東、r 往南。
VIEW=all 是整張（2048×1168），其餘是遊戲畫面大小（796×520）的鏡頭。
EXPORT=<repo 根目錄> VIEW=all：輸出遊戲用的 img/iso/fuzhao_<時段>.png；白天那次另外輸出 fuzhao_depth.png 和 js/iso_fuzhao.js（格式比照灰窯鎮，SPEC-ART4 第 1 節）。
沼蠱草棚是隱藏地點：底圖上的小島是空的。OPEN=gucao 才畫草棚和瓦罐；EXPORT=… VIEW=all OPEN=gucao（底圖要先輸出好）輸出疊圖 img/iso/fuzhao_in_gucao_<時段>.png（只留跟底圖不一樣的像素），
白天那次另外輸出 fuzhao_in_gucao_depth.png（B＝255 的像素才算數），並把疊圖位置（inside.gucao）和草棚佔掉的可走格（overlay.gucao.block）補進 js/iso_fuzhao.js。
地形有高低（和 marsh.py 那張平的不一樣）：山壁 +46 px 以上、乾地 0、泥灘 −5、水面 −9；岸是連續的斜坡加不規則的小土崖，不是一階一階的方塊。能走的是乾地、泥灘、淺水、棧道。
畫的東西對照 js/data.js 的 WILDS.fuzhao、EXPLORE.fuzhao、EDGES，小地點 fz02／fz03／fz04／fz06／fz07／dukou／gucao（docs/design/scene-boards-huiyao-v0.1.md 6.1）。圖裡不放人、不放怪、不畫火。"""
import sys, os
sys.dont_write_bytecode = True      # 不要在 repo 裡留下 __pycache__
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
VIEWS = {'all': None, 'north': (9.0, 5.0), 'vine': (4.0, 6.5), 'village': (27.5, 5.5), 'poles': (17.5, 10.0), 'bones': (16.5, 17.0), 'ferry': (5.0, 17.5), 'leech': (27.5, 13.0), 'island': (28.5, 19.0), 'south': (11.0, 22.5)}
V = os.environ.get('VIEW', 'all'); V in VIEWS or sys.exit('VIEW 只能是：' + '、'.join(VIEWS))
EXP = os.environ.get('EXPORT'); OPEN = os.environ.get('OPEN', ''); assert OPEN in ('', 'gucao'), 'OPEN 只能是 gucao'; INBOX = (1024, 768, 512, 384)      # 草棚疊圖在底圖上的位置 [x, y, 寬, 高]
CW, RH = 34, 26; FW, FH = 2048, 1168; FCAM = (896, 160)      # 整張圖的畫布與原點：地圖四周各留兩格，上面留山壁和樹的高度
if EXP: os.environ['GSTYLE'] = 'bare'      # 遊戲用的底圖不畫星和名牌（哪個能採、剩多少由遊戲標）
if V == 'all': os.environ.setdefault('SIZE', '%dx%d' % (FW, FH))
os.environ.setdefault('WORLD', '-4,-4,42,34'); OUT = os.environ.setdefault('OUT', 'fuzhao_%s.png' % V)
from iso import *
from kit import *
from kit.gather import NODES, MID, STYLE, STAR, lit_edge, label
from PIL import Image
camera(*(FCAM if V == 'all' else (398 - int((VIEWS[V][0] - VIEWS[V][1]) * 32), 280 - int((VIEWS[V][0] + VIEWS[V][1]) * 16))))
WZ = 9      # 水面比乾地低幾 px

# ---------- 地形：一個字一格，ROWS[r][c]。^ 山壁（走不過）｜# 乾地｜. 泥灘｜: 淺水（走得過）｜~ 深水（走不過）。上面是北，左邊是西 ----------
ROWS = ['^^^^^^^^^^^^^^^^^##^^^^^^^^^^^^^^^',      # 0  北山壁；缺口往沉淵祭窟
        '^^^^^^^^^^^^^^^^###^^^^^^^^.::::::',
        '##^^^^^^^^^^^#######^^^^^..:::::::',
        '######################....::::::::',      #    土堤路（西頭往灰窯鎮）；東北角的淺水上是沼民水寨
        '#######################..:::::::::',      # 4
        '####.....####..####....:::::::::::',      #    西北岸毒藤叢；土堤中段往南凸出去的一塊是標竿路的起點
        '##....::::.....:::...::::~~~~:::::',
        '#...::::~~~~::::::::::~~~~~~~:::::',
        '#..:::~~~~~~~~::::::~~~~~~~~~~::::',      # 8  中間一條淺水是標竿路，兩邊都是深水
        '#..::~~~~~~~~~~::::~~~~~~~~~~~::::',
        '#..::~~~~~~~~~~~:::~~~~~~~~~::::::',
        '##.::~~~~~~~~~~~::::~~~~~~:::::::.',      #    東邊這片淺水是沼蛭淺灘
        '##..::~~~~~~~~~~::::~~~~::::::::..',      # 12
        '###.:::~~~~~~~~:::::~~:::::::::...',      #    西岸往赤石廢礦
        '###..::::~~~~~:::...:::::::::~~~~.',
        '##..::::::::::::.####..::::~~~~~~~',      #    沼心乾地，西邊和南邊的淺水是骨層
        '##.::::::::::::..#####..:::~~~~~~~',      # 16
        '#..:::~~~:::::::.######.::~~.###.~',      #    東南小島：沼蠱草棚（隱），一條沒插標竿的淺水過得去
        '#..::~~~~~:::::::.####..::~~.####~',      #    西岸渡口
        '##.::~~~~~~::::::::...:::::::.###~',
        '##..::~~~~~~~::::::::::~~:::::..~~',      # 20
        '###..:::~~~~~~~~:::~~~~~~~~~~~~~~~',
        '####...:::~~~~~~:::~~~~~~~~~~~~~~~',
        '######....::::::::::::~~~~~~~~~~~~',
        '##########.........:::::::::~~~~~~',      # 24
        '##################################']      #    南岸（往無名古塚，隱）
LV = [-22.0, -12.0, -5.0, 0.0, 46.0]; HS_ = tilemap(ROWS, dict(zip('~:.#^', LV)), wobble=0)
def Zf(c, r):
    """地面高度（px）。字元地圖的四個高度之間不是直線過渡：過渡擠在中間一段（寬窄跟著雜訊變，窄的地方就是一道小土崖，寬的地方是緩坡），邊線再用雜訊搖歪。"""
    c = np.asarray(c, np.float32); r = np.asarray(r, np.float32); s = HS_(c, r); s = s + (3.2 * (vnoise(c * 1.7, r * 1.7, 51) - 0.5) + 1.4 * (vnoise(c * 4.3, r * 4.3, 52) - 0.5)) * np.where(s > 2, 5.0, 1.0)
    wid = 0.10 + 0.55 * np.clip(vnoise(c * 0.9, r * 0.9, 53) * 1.6 - 0.3, 0, 1); z = np.full(s.shape, LV[0], np.float32)
    for a, b in zip(LV, LV[1:]): u = np.clip((np.clip((s - a) / (b - a), 0, 1) - 0.5) / (0.16 if b > 1 else wid) + 0.5, 0, 1); z = np.where(s >= a, a + (b - a) * u * u * (3 - 2 * u), z)
    return z + (z > 45.5) * 8 * np.floor(3.2 * vnoise(c * 0.45, r * 0.45, 54) + 0.6 * vnoise(c * 1.9, r * 1.9, 55))      # 山壁頂：一層一層的岩台（岩石才有稜角；土岸沒有）
def zs(c, r): return int(round(max(float(Zf(c, r)), -WZ)))      # 東西擺在 (c, r) 時腳底的高度（水裡就是水面）
def pdist(cf, rf, pts):      # 到折線的距離（格）
    d = np.full(np.shape(cf), 99.0, np.float32)
    for (a0, b0), (a1, b1) in zip(pts, pts[1:]): t = np.clip(((cf - a0) * (a1 - a0) + (rf - b0) * (b1 - b0)) / ((a1 - a0) ** 2 + (b1 - b0) ** 2), 0, 1); d = np.minimum(d, np.hypot(cf - a0 - t * (a1 - a0), rf - b0 - t * (b1 - b0)))
    return d
ROADS = [[(-3, 3.7), (3, 3.4), (8, 3.7), (13, 3.4), (17.6, 3.6), (22.6, 3.7)], [(17.6, 3.6), (17.8, 1.5), (17.9, -2)], [(16.9, 3.6), (16.8, 5.4)], [(0.9, 4.0), (1.3, 8), (1.6, 12), (0.9, 14.0), (-3, 14.2)], [(9, 24.6), (9, 28)]]
BONEBED = [(9.5, 15.8), (14.5, 16.4), (16.2, 18.6), (19.5, 20.0)]      # 骨層：沼心乾地西邊、南邊的淺水
ASH = [(13.2, 3.9), (19.6, 16.2)]      # 可以露宿的乾地：前人生過火留下的一圈灰（不是營火，火由玩家自己生）
def gtex(cf, rf, Z):      # 地面的顏色：乾地（土黃、草斑、土路）、泥灘（深、濕、反光點）、山壁頂（岩、苔）
    c = np.floor(cf * U).astype(np.int64); r = np.floor(rf * U).astype(np.int64); k = hsh(c // 9, r // 5) % 9; rgb = MUD[np.where(k < 4, 0, np.where(k < 6, 1, np.where(k < 8, 2, 3)))]
    dry = np.clip((Z + 3.6) / 2.6, 0, 1)[..., None]; rgb = rgb * 0.72 * (1 - dry) + (rgb * 0.55 + hx('#8c8069') * 0.62) * dry
    gp = (vnoise(cf * 1.1, rf * 1.1, 21) + 0.3 * vnoise(cf * 4, rf * 4, 22) > 0.66) & (Z > -2); q = hsh(c // 3, r // 5)
    rgb = np.where(gp[..., None], rgb * 0.6 + hx('#566638') * 0.4, rgb); rgb = np.where((gp & (q % 9 == 0))[..., None], hx('#7a8a4c'), rgb); rgb = np.where((gp & (q % 7 == 1))[..., None], hx('#3f4a2c'), rgb)
    d = np.minimum.reduce([pdist(cf, rf, p) for p in ROADS]) + 0.3 * (vnoise(cf * 1.5, rf * 1.5, 25) - 0.5); t = (np.clip((0.62 - d) / 0.25, 0, 1) * np.clip((Z + 6.5) / 2, 0, 1))[..., None]
    rd = GR[np.where(hsh(c // 16, r // 4) % 31 < 2, 1, 0)] * 0.86; rd = np.where((hsh(c // 5, r // 3) % 61 == 0)[..., None], GR[4], rd); rgb = rgb * (1 - t) + rd * t      # 土路：踩實了、顏色淺
    mud = (Z < -2.5) & (Z > -WZ)
    rgb = np.where((mud & (hsh(c // 2, r // 2) % 6 == 0))[..., None], rgb * 1.3 + 10, rgb)      # 濕泥的反光點
    pud = mud & (vnoise(cf * 2.2, rf * 2.2, 27) > 0.74); rgb = np.where(pud[..., None], np.where((hsh(c // 4, r // 2) % 5 == 0)[..., None], hx('#6a7468'), hx('#2c3a32')), rgb)      # 泥上的小水窪
    rgb = rgb * (1 - 0.3 * np.clip((-6.2 - Z) / 2.5, 0, 1))[..., None]      # 貼水的那一圈最濕
    for ac, ar in ASH: a = np.hypot((cf - ac) / 0.7, (rf - ar) / 0.5) + 0.5 * (vnoise(cf * 4, rf * 4, 28) - 0.5); rgb = np.where((a < 0.5)[..., None], hx('#3a3632'), np.where((a < 0.95)[..., None], rgb * 0.7 + hx('#6e675d') * 0.3, rgb))
    rk = ST[np.array([0, 1, 6])[hsh(c // 26, r // 15) % 3]] * (0.9 + 0.14 * vnoise(cf * 1.2, rf * 1.2, 24))[..., None]; rk = np.where(((vnoise(cf * 1.1, rf * 1.1, 85) > 0.7) & (hsh(c // 2, r // 2) % 3 > 0))[..., None], rk * 0.55 + hx('#4a5e40') * 0.45, rk)
    return np.where((Z > 5)[..., None], rk, rgb)
def relief():
    """把整片地面照高度場 Zf 畫出來（取代 ground()＋marsh()）：每個像素從高往低找視線先碰到的那一點，碰到頂面就上地面的顏色（順便照坡向壓明暗），碰到側面就是土崖／岩壁；低於 −WZ 的是水面。"""
    gid = newid(False); wid = newid(False); bid = newid(False); PN, PS = WZ + 3, 84
    # 原點用 XP、YP 算（camera() 會就地更新它們）；不能用 OX、OY：from iso import * 拿到的是 camera() 之前的舊值
    yi = np.arange(-PN, H + PS)[:, None]; ye = (yi + YP[0, 0]).astype(np.float32); xe = XP[:1].astype(np.float32); cg = (xe + 2 * ye) / U; rg = (2 * ye - xe) / U
    Zg = Zf(cg, rg); Zs_ = np.maximum(Zg, -WZ); gy, gx = np.gradient(Zs_); zc = 32 * gx + 16 * gy; zr = 16 * gy - 32 * gx      # 每格升幾 px（往東、往南）
    C = gtex(cg, rg, Zg) * np.clip(1 + (0.6 * zc - 0.55 * zr) / 32.0 * 1.5, 0.66, 1.22)[..., None]      # 坡向：朝西南的亮、朝東北的暗
    # 水：顏色隨深度變黑；淺水有浮萍，深水冒泡，水面有油亮的反光；骨層那一帶水底一層一層的白
    d = np.clip((-WZ - Zg) / 13.0, 0, 0.999); xi = XX[:1] + 0 * yi; yi = yi + 0 * XX[:1]; bay = np.array([[0, 2], [3, 1]], np.float32)[yi % 2, xi % 2] / 4.0
    wc = WCOL[np.floor(d * 4 + bay * 0.999).astype(np.int64)]; xs = xi + np.round(1.6 * np.sin(PH + yi * 0.37)).astype(np.int64); hh = hsh(xs // 10, yi // 3); tw = np.sin(PH * (1 + hh % 2) + (hh % 16) / 16.0 * 6.283); dsh = (yi % 3 == 0) & (xs % 10 < 4 + hh % 4)
    wc = np.where((dsh & (hh % 7 == 0) & (tw > -0.3))[..., None], wc * 1.5 + 22, wc); wc = np.where((dsh & (hh % 7 == 1) & (tw > 0.0))[..., None], wc * 0.7, wc)
    bb = np.clip(1.6 - pdist(cg, rg, BONEBED) / 1.5, 0, 1) * (d < 0.62) + 0.4 * (vnoise(cg * 2.1, rg * 2.1, 63) - 0.5); row = yi // 5; xo = xi + (row % 2) * 6 + (hsh(row, row * 0 + 5) % 5); cell = hsh(xo // 12, row)      # 水底的骨：一排一排錯開的短橫（長骨、肋），越靠沼心越密
    bone = (bb > 0.35) & (cell % 8 < np.where(bb > 0.8, 5, 2)) & (xo % 12 < 4 + cell % 6) & ((yi % 5 == 1) | ((yi % 5 == 2) & (xo % 12 < 2))); wc = np.where(bone[..., None], np.where((cell % 3 == 0)[..., None], hx('#b9b5aa'), hx('#8f9488')), wc)
    weed = (d < 0.45) & (vnoise(cg * 2.3, rg * 2.3, 61) > 0.69) & (hsh(xi // 2, yi) % 3 == 0); wc = np.where(weed[..., None], np.where((hsh(xi // 2, yi) % 2 == 0)[..., None], hx('#566638'), hx('#7a8a4c')), wc)
    bh = hsh(xi // 14, yi // 8); bp = ((FR / float(NF)) * (1 + bh % 2) + (bh % 32) / 32.0) % 1.0 if ANIM else (bh % 32) / 32.0; bx = xi % 14 - 7; by = (yi % 8 - 4) * 2
    ring = (bh % 7 == 0) & (d > 0.6) & (bp < 0.6) & (np.abs(np.sqrt(bx * bx + by * by) - 1 - bp * 7) < 0.8); wc = np.where(ring[..., None], hx('#8a9a8c'), wc)
    iswat = Zg < -WZ; C = np.where(iswat[..., None], wc, C)
    zh = np.full((H, W), -99, np.int32)
    for z in range(PS - 4, -WZ - 1, -1): zh = np.where((zh == -99) & (Zs_[PN + z:PN + z + H] >= z - 0.5), z, zh)
    src = YY + PN + zh; Zt = Zs_[src, XX]; dp = Zt - zh; wall = dp > 1.6; cs = cg[src, XX]; rs = rg[src, XX]; east = np.abs(zc[src, XX]) > np.abs(zr[src, XX])
    rock = Zt > 6; lay = (zh + (5 * vnoise(XX / 37.0, XX * 0.0, 43)).astype(np.int32)) // 6; wr = ST[hsh(lay, XX // 19) % 7] * (1.0 - 0.28 * np.clip(dp / 50.0, 0, 1))[..., None]      # 岩壁：一層一層的岩，有裂縫
    wr = np.where(((hsh(XX // 2, lay) % 11 == 0) | ((zh + XX // 2) % 7 == 0) & (hsh(XX // 9, zh // 11) % 3 == 0))[..., None], wr * 0.68, wr); wr = np.where((dp <= 3)[..., None], hx('#9a9285'), wr)
    we = np.where((dp <= 2.6)[..., None], hx('#6a5c40'), np.where(((zh + XX // 3) % 3 == 0)[..., None], hx('#3a3020'), hx('#463a2a'))); we = np.where((zh <= -WZ + 1)[..., None], hx('#2a2a22'), we)      # 土崖：上緣一線亮、貼水一線黑
    bw = (np.clip(1.6 - pdist(cs, rs, BONEBED) / 1.5, 0, 1) > 0.5) & (zh % 2 == 0) & (hsh(XX // 4, zh) % 3 > 0); we = np.where(bw[..., None], np.where((hsh(XX // 2, zh) % 4 == 0)[..., None], hx('#7d776b'), hx('#c4bcaa')), we)      # 骨層旁的土崖剖面露出一層一層的骨
    wcol_ = np.where(rock[..., None], wr, we) * np.where(east, 0.78, 1.0)[..., None]
    col[...] = np.where(wall[..., None], wcol_, C[src, XX]); zb[...] = YP + 2 * zh; wt = iswat[src, XX] & ~wall
    oid[...] = np.where(wt, wid, np.where(wall, bid, gid)); fk[...] = np.where(wall, np.where(east, 3, 2), 1)
    def hook(hm, C0, R0, HS): gr, gc = np.mgrid[0:hm.shape[0], 0:hm.shape[1]]; zz = np.maximum(Zf((gc + 0.5) / HS + C0, (gr + 0.5) / HS + R0), -WZ) / 32.0; hm[...] = np.where(hm > 0, np.maximum(hm, zz), zz)
    HMAPS.append(hook)
relief()

# ---------- 沼民水寨：土堤東頭的棧道 → 兩級台階 → 貨棚的平台 → 走道 → 竹樓的平台 ----------
PZ = 10; DZ = []      # DZ＝[(c0, c1, r0, r1, 高)] 每一段能走的木板面，輸出高度格用
def deck(c0, c1, r0, r1, z=2, walk=True): boardwalk(c0, c1, r0, r1, z, WZ, walk); DZ.append((c0, c1, r0, r1, z))
deck(22.3, 25.0, 3.3, 4.1); deck(25.0, 25.35, 3.3, 4.1, 5); deck(25.35, 25.7, 3.3, 4.1, 8)
deck(25.7, 31.0, 1.5, 4.5, PZ, False); DECKS.extend([(25.7, 31.0, 3.6, 4.5), (29.8, 31.0, 1.5, 4.5)])      # 平台上只有屋前、屋東兩條能走
deck(30.1, 31.0, 4.5, 6.6, PZ)
deck(27.2, 32.0, 6.6, 9.3, PZ, False); DECKS.extend([(27.2, 32.0, 8.4, 9.3), (30.7, 32.0, 6.6, 9.3)])
RF1 = stilt_house(26.3, 29.5, 1.8, 3.5, PZ, door=0.45, wz=WZ); RF2 = stilt_house(27.6, 30.4, 6.9, 8.3, PZ, door=0.3, wz=WZ)
deck(1.6, 6.2, 18.3, 19.0)      # 西岸渡口的棧橋
# 沼蠱草棚（小島上）：四根柱子撐一片草頂、北面一道蘆葦牆，三面敞開（不是屋子，所以沒有屋脊和牆）；棚頂晾著一串串發黑的藤
NB0 = len(BOXES)
if OPEN == 'gucao':
    SC0, SC1, SR0, SR1 = 29.7, 31.5, 17.5, 18.6
    wl = planks(58, 24, BAM, 5, True, None, 3); rect(wl, 0, 5, 58, 7, '#5c4a30'); rect(wl, 0, 15, 58, 17, '#5c4a30'); box(SC0, SC1, SR0, SR0 + 0.08, 0, 24, hx('#6a5c40'), wl, hx('#4a3f2a'))
    for cc, rr in ((SC0, SR0), (SC1 - 0.1, SR0), (SC0, SR1 - 0.1), (SC1 - 0.1, SR1 - 0.1)): box(cc, cc + 0.1, rr, rr + 0.1, 0, 34, hx('#9a8a66'), hx('#6a5c40'), hx('#3a3020'))
    def thatch_top(c, r): k = hsh(c // 3, r // 9) % 5; return np.where(((r % 9 < 1) | (k == 0))[..., None], hx('#74663f'), np.where((k == 1)[..., None], hx('#b0a078'), hx('#9a8a66')))
    fr = img(80, 7, '#8a7a52'); rect(fr, 0, 0, 80, 1, '#b0a078')
    for x in range(0, 80, 3): rect(fr, x, 4 + (x // 3) % 3, x + 1, 7, '#4a3f2a')      # 草頂邊緣參差的草穗
    box(SC0 - 0.25, SC1 + 0.25, SR0 - 0.2, SR1 + 0.25, 34, 41, thatch_top, fr, fr * 0.72, shadow=False)
    DRYV = spr(['k.k', 'kk.', '.k.', 'kk.', '.kk', '.k.', 'k..'], {'k': '#2a2030'}, True, False)
    for i in range(5): sprite(sway(DRYV, 0.6, i, 2, True), SC0 + 0.3 + i * 0.32, SR1 + 0.22, 20, bias=1.0, flip=i % 2 == 1)

# ---------- 這個地點自己的大號小圖：1 倍大小就要看得出是什麼（零件庫裡的沼鐵、神骨、蛭是給 2 倍畫面用的，太小） ----------
RK2 = dict(RK, o='#8a4a2a', O='#b5622e')
ORE = [spr(['....aaab......', '..aaabbbbc....', '.aabbbbbbccd..', 'aabbbbbbbcccd.', 'abbbbbbbccccdd', 'abbbbcbbcccddd', '.bbccccccdddd.', '..cccdddddd...'], RK2, True)]      # 底座：一塊半埋的大石
VEIN = spr(['oO.......', '.oOo.....', '..oOOo...', '....oOOo.', '......oOo'], RK2, True)      # 石頭上一道斜的鏽色礦脈（一份一道；不用亮黃，免得像火）
GB = {'c': '#8fc0c8', 'C': '#e8f6f4', 'm': '#463e32', 'M': '#5a5040', 'd': '#2a2622'}
MOUND2 = spr(['.....mmmmmm.....', '..mmmMMMMMMmmm..', '.mMMMMMMMMMMMMm.', 'mMMMMMMMMMMMMMMm', 'mmMMMMMMMMMMMMmd', '.ddmmmmmmmmmmdd.'], GB, True)
GODB2 = [spr(rows, GB, True) for rows in (['cC......cC', 'CCCCCCCCCC', 'cC......cC'], ['.cCCc.', 'cCCCCc', 'CdCdCc', 'cCCCc.', '.CcC..'], ['.C..C..C.', 'C..C..C..', 'C..C..C..', 'Cc.Cc.Cc.', '.c..c..c.'])]      # 神骨：長骨、頭骨、肋（帶青的亮白）
LEECH2 = spr(['..rRRr...', '.rRRRRRr.', 'rRRrrRRRr', '.rr..rRRr', '......rr.'], {'r': '#5c1a14', 'R': '#8f2a20'}, True, False)      # 一條肥蛭
RIPPLE = spr(['..wwwwww..', 'ww......ww', 'w........w', 'ww......ww', '..wwwwww..'], {'w': '#6a7a6c'}, True, False)
DRAG = spr(['kk..............', '.kkk....h.h.....', '...kkkk..hhh....', '.....kkkkkk.....', 'kk.....kkkkkk...', '.kkkk......kkkk.', '...kkkkk.h.h.kkk', '......kkkhhh..kk', '........kkkk....'], {'k': '#231d18', 'h': '#9aa890'}, True, False)      # 屍跡：兩道拖痕、幾個泛青的手印
BP = dict(BONE_P)
SKULL2 = spr(['..BBBBBB..', '.BBBBBBBb.', 'BBBBBBBBbb', 'BkkBBkkBbd', 'BkkBBkkBbd', 'BBBBkBBbbd', '.BBBBBBbd.', '.BkBkBkbd.', '..bdbdbd..'], BP, True)      # 大頭骨（獸）
HEAP = spr(['......B.......B.....', '..Bb.Bb..BB..Bb.....', '.BBBBBBBBBBBBBBBb...', 'Bb.b..Bb..b.Bb..bBb.', '.bBBBBBBBBBBBBBBBBb.', 'Bb..Bb.b..Bb..b.Bb.d', '.bbBBBBBBBBBBBBBBbd.', '..dd.bd..dd..bd.dd..'], BP, True)      # 骨層露頭：一層壓一層的骨
WRECK = [spr(rows, {'T': '#8a7a52', 't': '#5c4a30', 'k': '#2a2622', 'L': '#b0a078'}, True) for rows in (['....TTTTTTTTTTTT', '..TLLLLLLLLLLTtk', 'TLLLLLLLLLTTttk.', 'ttttttttttttk...'], ['TTTTTTTTT...', 'tLLLLLLLTTT.', '.kttttttttTk'])]      # 沖上岸的破船板

GATHER = []      # [(名稱, 種類, (c, r), 站的位置, 畫了幾份, 遊戲裡的 id)]
def gnode(name, gid, kind, c, r, left, stand=None):
    """擺一個採集點（畫法的規矩同 kit.gather.node：資源掛 MID，夜裡霧裡照樣看得到；GSTYLE=glint 加一顆星、near 描亮邊加名牌、bare 都不加）。"""
    z = zs(c, r); stand = stand or (c, r + 0.8); GATHER.append((name, kind, (c, r), stand, left, gid)); near = STYLE == 'near'; top = (0, -14)
    def res(a, dx=0, dy=0, **kw): sprite(lit_edge(a) if near else a, c, r, z, dx=dx, dy=dy + near, o=MID, **kw)
    if kind == 'vine':
        pts = dead_tree(c, r, z=z, moss=0)[:left]; top = pts[0] if pts else top
        for dx, dy in pts:
            for j in range(2): res(sway(gather.VINE, 0.8, dx + j, 2, True), dx + j * 5 - 2, dy + gather.VINE.shape[0] - 1 + j * 9, bias=3.0, flip=j == 1)      # 每根大枝垂兩串
    elif kind == 'iron':
        sprite(ORE[0], c, r, z); blob_shadow(c, r, 9, 3, 8)
        for i, (dx, dy) in enumerate(((-3, -6), (3, -1))[:left]): res(VEIN, dx, dy, bias=18.0, flip=i == 1)      # bias 要比底座高，不然被底座自己蓋掉
    elif kind == 'bone':
        sprite(MOUND2, c, r, z)
        for i, (dx, dy) in enumerate(((0, -5), (-10, -1), (9, -2))[:left]): res(GODB2[(1, 0, 2)[i]], dx, dy, bias=14.0)      # 先露頭骨，再長骨、肋
    elif kind == 'leech':
        for i, (dx, dy) in enumerate(((-13, -3), (9, -7), (0, 3), (19, 3))[:left * 2]): sprite(RIPPLE, c, r, z, dx=dx, dy=dy + 2, bias=0.2); res(LEECH2, dx, dy, flip=i % 2 == 1)
        top = (0, -8)
    elif kind == 'corpse': res(DRAG, bias=0.1); top = (0, -8)
    if left and STYLE == 'glint': sprite(STAR[0], c, r, z, dx=top[0] + 6, dy=top[1] - 1, bias=6.0, o=MID)
    if left and near: sprite(label(name), c, r, z, dy=min(top[1], -12) - 14, bias=9.0, o=MID)
import kit.gather as gather
# 常駐的採集點（js/data.js WILDS.fuzhao.points、EXPLORE 的鏽脈）與小地點的採集點（js/sites_data.js FZ-02／03／04），份數照資料的 max
gnode('毒藤', 'h1', 'vine', 10.4, 5.2, 2); gnode('沼鐵', 'm1', 'iron', 13.6, 5.8, 2); gnode('蛭跡', 't1', 'leech', 22.8, 13.5, 2, (21.9, 14.4)); gnode('屍跡', 't2', 'corpse', 1.9, 9.6, 1, (1.5, 10.5)); gnode('鏽脈', 'x1', 'iron', 22.2, 17.2, 2, (21.4, 17.7))
dead_tree(2.3, 5.4, moss=0); dead_tree(3.5, 4.8, True, seed=7, moss=0); dead_tree(1.1, 4.9, seed=12, h=62, moss=0.2)      # 西北岸三棵枯樹（毒藤叢 fz03 不掛在腐骨沼底下，這裡不畫藤）
gnode('淺灘蛭腺', 'fz04:s1', 'leech', 27.3, 12.1, 1, (27.3, 12.9)); gnode('淺灘蛭跡', 'fz04:s2', 'leech', 29.5, 13.0, 1, (29.6, 13.8)); gnode('骨層神骨', 'fz02:s1', 'bone', 15.4, 16.5, 1, (16.2, 17.2))

# ---------- 標竿路：一左一右從土堤插到沼心；上岸的地方兩根並排、布條特別長、掛燈 ----------
pole(16.3, 5.4, 50, True)
for i, (cc, rr) in enumerate(((16.0, 6.4), (17.7, 6.9), (16.3, 7.9), (17.9, 8.8), (16.5, 9.7), (17.9, 10.6), (16.7, 11.5), (18.3, 12.4), (16.8, 13.3))): pole(cc, rr, 40 + (i * 5) % 9, z0=zs(cc, rr), ph=i * 1.3)
pole(17.3, 14.6, 50, True, True, zs(17.3, 14.6)); pole(19.2, 14.6, 50, True, False, zs(19.2, 14.6), 2.0)
# ---------- 骨層：淺水裡一層一層露出來的白骨（裝飾，顏色比神骨髒）；越靠沼心越密、越大 ----------
for k, cc, rr, fl in (('heap', 13.6, 16.1, False), ('heap', 16.4, 18.9, True), ('heap', 11.2, 16.6, True), ('big', 12.4, 15.5, False), ('big', 17.6, 19.6, True), ('big', 14.4, 17.6, False), ('skull2', 14.6, 15.4, False), ('skull2', 18.8, 19.4, True),
                       ('skull2', 10.2, 15.6, False), ('ribs', 13.0, 17.3, False), ('ribs', 15.5, 19.6, True), ('ribs', 9.0, 16.4, True), ('heap', 19.6, 20.3, False), ('big', 9.8, 17.2, True), ('ribs', 12.0, 18.4, False), ('skull2', 16.2, 20.4, False), ('ribs', 20.8, 19.8, True)):
    sprite({'heap': HEAP, 'skull2': SKULL2}.get(k, BONES.get(k)), cc, rr, zs(cc, rr), flip=fl)
sprite(SKULL2, 18.3, 18.3, 0); bones(20.6, 15.5, 'ribs'); sprite(HEAP, 17.4, 17.6, 0)      # 乾地上也翻出來幾塊
# ---------- 柴少：只有一截半沉的枯木；翻找處是沖上岸的破船板 ----------
log(11.9, 6.3, zs(11.9, 6.3)); log(12.5, 6.6, zs(12.5, 6.6), True)
for i, (cc, rr) in enumerate(((20.4, 5.5), (21.1, 5.8))): sprite(WRECK[i], cc, rr, zs(cc, rr), flip=i == 1)
# ---------- 樹：枯的多、活的少；高的東西只擺在站位的北邊或西邊，不擋路也不擋採集點 ----------
for a in ((6.0, 3.0), (8.6, 2.9, True), (12.2, 3.0), (20.6, 3.0, True), (14.6, 2.6)): dead_tree(*a, leaf=0.5 if a[0] in (6.0, 20.6) else 0.0, h=60 + int(a[0] * 7) % 18)      # 土堤北側、山壁腳下
dead_tree(20.4, 15.3, True, h=64); dead_tree(21.4, 16.2, h=52, moss=0.8); dead_tree(1.0, 16.2, leaf=0.6); dead_tree(0.9, 21.4, True); dead_tree(2.6, 23.6, h=56); dead_tree(6.0, 24.9, True, leaf=0.5); dead_tree(14.0, 25.2, h=58); dead_tree(22.0, 25.3, True, leaf=0.6, h=70); dead_tree(29.0, 25.4, h=50)
dead_tree(32.3, 17.6, h=46, moss=0.9); dead_tree(0.9, 12.0, True, h=58); dead_tree(33.3, 11.3, h=50, moss=0.8)
for cc, rr in ((7.4, 8.6), (12.6, 10.4), (23.6, 8.4), (9.6, 12.2), (26.4, 22.6), (14.4, 21.9), (31.0, 15.4), (22.0, 10.6)): dead_tree(cc, rr, flip=int(cc) % 2 == 0, z=-WZ, h=44 + int(cc * 5) % 16, moss=0.9)      # 深水裡站著的死樹
for i, (cc, rr) in enumerate(((4.6, 4.4), (15.0, 4.6), (19.4, 17.8), (0.8, 18.0), (11.0, 24.8), (31.6, 19.3), (23.2, 4.9), (5.6, 23.2), (17.0, 24.6), (2.0, 13.0))): rock(cc, rr, i, zs(cc, rr), i % 2 == 0)
# ---------- 水寨上的東西：貨堆在貨棚西邊（不在走道上）、晾著的網、插在水裡的燈竿、繫著的船 ----------
crate(25.8, 2.0, 0.45, 14, PZ, 1); crate(25.8, 2.6, 0.4, 10, PZ, 2); cyl(26.0, 3.25, 16, 14, *BARREL, hoops=[3, 11], z=PZ)
for cc, rr in ((31.3, 7.0), (31.4, 7.5)): sprite(icon('basket'), cc, rr, PZ, dy=2, bias=0.2)
for cc in (29.9, 31.9): box(cc, cc + 0.07, 9.36, 9.43, -WZ, 44, hx('#9a8a66'), hx('#6a5c40'), hx('#3a3020'))
NET = np.full((22, 62), -1, np.int64)
for y in range(22):
    for x in range(62):
        if (x + y) % 4 == 0 or (x - y) % 4 == 0: NET[y, x] = 0xbdb8aa if (x // 4 + y // 4) % 3 else 0x8f887b
sprite(sway(NET, 1.0, 0, 2, True), 30.95, 9.4, 20, bias=1.0)
LAMPS = [(25.5, 4.25), (31.15, 4.7), (32.15, 9.1), (17.3, 14.6), (6.3, 18.65)]      # 燈竿的位置（最後一根是渡口的，黃昏到清晨才點）
for i, (cc, rr) in enumerate(LAMPS[:3]): pole(cc, rr, 46 + i * 4, False, True, zs(cc, rr), i * 1.1)
punt(23.4, 5.3, WZ); punt(32.3, 5.2, WZ)
# ---------- 渡口：燈竿；撐篙人的船黃昏到清晨才在（照 js/grave_data.js 的時段，白天沒船、不點燈） ----------
pole(6.3, 18.65, 46, False, TIME != 'day', -WZ, 0.7)
if TIME != 'day': punt(3.6, 19.15, WZ, True)
# ---------- 草棚小島：一地的瓦罐（夜裡罐縫透綠光） ----------
if OPEN == 'gucao':
    for i, (cc, rr) in enumerate(((30.0, 17.9), (30.5, 18.15), (31.0, 17.9), (30.2, 18.4), (29.3, 18.9), (31.9, 18.3), (31.6, 19.5), (29.9, 19.6))):
        cyl(cc, rr, 12 + (i % 3) * 2, 7 + (i % 2) * 3, ['#6a5c40', '#5c4a30', '#463826', '#3a3020', '#2a2622'], ['#2a2622', '#463826', '#3a3020'], None, 0, False)
        if TIME != 'day': EMIS.add(sprite(np.array([[0x8cc4a2, 0x5a9a7c]], np.int64), cc, rr, 6, bias=6.0))
GBLOCK = [[round(float(v), 2) for v in b[:4]] for b in BOXES[NB0:] if b[4] > 5] if OPEN else []      # 草棚和瓦罐佔掉的地方
# ---------- 蘆葦：西岸最密，水寨、小島、南岸零星；站位和出口前面不長 ----------
_rg = np.random.RandomState(7); RSEED = [0]
def reedbed(c0, c1, r0, r1, n):
    for _ in range(n):
        cc, rr = _rg.uniform(c0, c1), _rg.uniform(r0, r1); z = float(Zf(cc, rr))
        if -15 < z < -3: RSEED[0] += 1; reeds(cc, rr, 5 + RSEED[0] % 6, 0.5, RSEED[0], zs(cc, rr))
reedbed(1.5, 5.5, 14.5, 17.6, 16); reedbed(2.0, 5.0, 19.6, 23.5, 14); reedbed(3.0, 9.0, 6.0, 8.0, 8); reedbed(1.8, 4.5, 10.5, 13.5, 6); reedbed(5.0, 20.0, 22.6, 24.4, 16); reedbed(22.0, 27.0, 5.0, 6.4, 5)
reedbed(31.5, 34.0, 9.8, 14.5, 8); reedbed(27.5, 33.0, 16.3, 20.8, 12); reedbed(19.0, 24.5, 13.6, 15.2, 5); reedbed(22.5, 26.0, 17.0, 19.0, 5); reedbed(12.0, 15.0, 6.2, 7.4, 4); reedbed(19.5, 22.5, 6.2, 7.2, 4)
tufts([(1.2, 3.0), (5.4, 4.6), (7.6, 4.2), (11.2, 3.0), (19.8, 4.4), (3.8, 3.0), (0.6, 13.2), (0.6, 19.6), (19.0, 15.6), (20.6, 17.4), (5.2, 25.3), (16.2, 25.4), (30.4, 19.0), (26.0, 25.5), (0.5, 24.0)])
fireflies([(3.0, 16.0), (4.4, 21.2), (8.0, 14.4), (12.4, 14.0), (20.2, 12.6), (25.0, 10.4), (16.0, 8.0), (10.8, 18.8), (24.6, 18.8), (6.6, 7.0), (29.0, 14.6)])

# ---------- 動線：從土堤西頭（灰窯鎮那邊）進來，每個站位都要走得到；深水、山壁、地圖外走不過 ----------
T = dict({'往灰窯鎮': (0.6, 3.6), '往沉淵祭窟': (17.9, 0.6), '往赤石廢礦': (0.6, 13.9), '往無名古塚（隱）': (9.0, 25.3),
          '土堤露宿地': (13.2, 4.5), '沼心露宿地': (19.6, 16.8), '撿柴處': (12.2, 5.6), '翻找處': (20.5, 4.7),
          '水寨棧道口': (22.6, 3.7), '水寨貨棚門口': (27.8, 4.0), '水寨竹樓門口': (28.6, 8.8), '沼路標竿': (16.9, 5.5), '標竿路中段': (17.2, 10.0), '標竿路上岸處': (18.3, 15.2),
          '沼底骨層': (16.6, 16.2), '沼蛭淺灘': (32.5, 12.3), '渡口棧橋': (5.6, 18.65), '沼民水寨空地': (21.4, 4.3), '沼蠱草棚空地（隱）': (30.7, 19.75), '沼蠱草棚門口（隱）': (30.8, 19.05),
          '鬼菇處一': (8.4, 4.4), '鬼菇處二': (20.3, 18.3), '新脈處一': (1.4, 7.6), '新脈處二': (22.5, 15.7)}, **{g[0]: g[3] for g in GATHER})
IDS = dict({'往灰窯鎮': 'huiyao', '往沉淵祭窟': 'jiku', '往赤石廢礦': 'chishi', '往無名古塚（隱）': 'guzhong', '土堤露宿地': 'fire', '沼心露宿地': 'fire', '撿柴處': 'wood', '翻找處': 'look',
            '水寨棧道口': 'path', '水寨貨棚門口': 'fz06_0', '水寨竹樓門口': 'fz06_1', '沼路標竿': 'fz07', '標竿路中段': 'path', '標竿路上岸處': 'path', '沼底骨層': 'fz02', '沼蛭淺灘': 'fz04', '渡口棧橋': 'dukou', '沼民水寨空地': 'fz06', '沼蠱草棚空地（隱）': 'gucao', '沼蠱草棚門口（隱）': 'gucao_0',
            '鬼菇處一': 'cs_ghost', '鬼菇處二': 'cs_ghost', '新脈處一': 'vein', '新脈處二': 'vein'}, **{g[0]: g[5] for g in GATHER})
def blocked(c, r): z = Zf(c, r); return (z <= -17) | (z > 2.5) | (c < 0.1) | (c > CW - 0.1) | (r < 0.1) | (r > RH - 0.1)
walk_check(T['往灰窯鎮'], T, blockf=blocked, free=DECKS)
assert set(IDS) == set(T), '站位和 ids 對不上'
assert not WALK[0][int((9.5 + 4) * 8), int((10.0 + 4) * 8)] and not WALK[0][int((1.0 + 4) * 8), int((8.0 + 4) * 8)], '深水、山壁不該走得到'

WARM = (1.0, 0.8, 0.45)
NL = [(27.8, 3.75, PZ + 22, WARM, 4.2, 1.5), (28.6, 8.55, PZ + 22, WARM, 4.2, 1.5), (25.5, 4.4, 48, WARM, 4.5, 1.3), (31.15, 4.9, 52, WARM, 4.5, 1.3), (32.15, 9.3, 56, WARM, 4.5, 1.3),
      (17.3, 14.8, 52, WARM, 4.5, 1.4), (6.3, 18.85, 48, WARM, 4.5, 1.4), (5.8, 19.75, 10, WARM, 3.0, 1.0)] + ([(30.6, 18.7, 14, (0.45, 0.95, 0.6), 3.4, 1.0)] if OPEN else [])
render(NL, roofs=[RF1['roofs'], RF2['roofs']], bounds=(-1, CW + 1, -1, RH + 1))

# ---------- 沼霧：深水上一層貼著水面的薄霧（白天灰白、黃昏黃綠、夜裡發藍）。算好的圖上再疊，採集點和燈不蓋；這是晴天的底，真正起霧由遊戲的天候另外加 ----------
z_ = (zb - YP) / 2.0; cw = (XP + 2 * (YP + z_)) / float(U); rw = (2 * (YP + z_) - XP) / float(U); bay = np.array([[0, 2], [3, 1]], np.float32)[YY % 2, XX % 2] / 4.0
ff = {'day': 0.07, 'dusk': 0.16, 'night': 0.08}[TIME] * np.clip((-10 - Zf(cw, rw)) / 10.0, 0, 1) * (0.35 + 1.1 * vnoise(cw * 0.35, rw * 0.7, 91)) * (1 - np.clip((z_ + WZ) / 40.0, 0, 1)) * np.where(np.isin(oid, list(MARK)), 0.0, 1.0) * np.where(np.isin(oid, list(EMIS)), 0.2, 1.0)
ff = (np.floor(np.clip(ff, 0, 0.24) * 8 + bay * 0.999) / 8.0 * (zb > -1e8))[..., None]
im = np.asarray(Image.open(OUT).convert('RGB')).astype(np.float32); im = im * (1 - ff) + np.array({'day': (186, 194, 190), 'dusk': (176, 172, 110), 'night': (44, 58, 86)}[TIME], np.float32) * ff
Image.fromarray(im.astype(np.uint8)).save(OUT)

# ---------- 自我檢查：每個站位站一個人（40×58 px）至少露出六成；每個採集點的資源在圖上看得到 ----------
def hgt(c, r): return max([z for c0, c1, r0, r1, z in DZ if c0 <= c < c1 and r0 <= r < r1] or [zs(c, r)])      # 站在 (c, r) 時腳底的高度：棧道、平台照木板面
def seen(c, r):
    z0 = hgt(c, r); x, y = scr(c, r, z0); n = v = 0
    if not (20 <= x < W - 20 and 58 <= y < H): return None      # 不在這個鏡頭裡的不算
    for j in range(58):
        for i in range(-20, 20):
            if 0 <= y - j < H and 0 <= x + i < W: n += 1; v += zb[y - j, x + i] <= (c + r) * 16 + z0 + j + 2
    return v / float(n)
BAD = ['%s 只露出 %d%%' % (k, seen(*p) * 100) for k, p in T.items() if seen(*p) is not None and seen(*p) < 0.6]
for name, kind, (c, r), st, left, gid in GATHER:
    x, y = scr(c, r)
    if 40 < x < W - 40 and 100 < y < H - 10 and left and (oid[y - 96:y + 8, x - 30:x + 30] == MID).sum() < 40: BAD.append(name + ' 的資源被擋住')
assert not BAD, '被擋住：' + '、'.join(BAD)
print('checked', V, TIME, '站位 %d 個都走得到、看得到' % len(T))

HEAD = "/* 產生檔，不要手改：EXPORT=<repo 根目錄> VIEW=all python3 .claude/skills/shanhai-iso-scene/scripts/drafts/fuzhao.py day，再跑一次 OPEN=gucao（格式比照 js/iso_huiyao.js，SPEC-ART4 第 1 節）。\n * 腐骨沼斜視角場景的原點、可走格（每格 1/8 格，bits 是逐列打包的位元）、站位 pts（格座標 [c, r]）、ids（站位對到遊戲資料的哪一筆：出口＝往哪個地點、分地點 id＝那裡的空地、建築 id＝門口、\n * 「分地點:sN」＝那個分地點的第 N 個採集點、h1／m1／t1／t2／x1＝腐骨沼自己的採集點）、gather（採集點畫在哪、畫了幾份）、\n * hz（地面高度，每 1/4 格一個 int8，逐列：乾地 0、泥灘約 −5、水面 −9、棧道 2、水寨平台 10；人物的 z 要讀它，不然站在平台上腳會被木板蓋住）、\n * inside.gucao（沼蠱草棚疊圖 img/iso/fuzhao_in_gucao_*.png 疊在底圖的 [x, y, 寬, 高]；探到了才疊）、overlay.gucao.block（疊上去以後走不過去的範圍 [c0, c1, r0, r1]）。 */\n'use strict';\n(window.SHL_ISO_DATA = window.SHL_ISO_DATA || {}).fuzhao = %s;\n"
if EXP:      # 輸出遊戲用的檔（格式比照 town.py：底圖三個時段、深度圖、js 資料；OPEN=gucao 時輸出草棚的疊圖）
    import base64, json
    assert V == 'all' and (W, H) == (FW, FH), 'EXPORT 只能配 VIEW=all'; os.makedirs(EXP + '/img/iso', exist_ok=True); JS = EXP + '/js/iso_fuzhao.js'
    dep = lambda: np.where(zb < -1e8, 0, np.clip((zb + 512) * 16, 1, 65535)).astype(np.uint16)      # 深度＝(c+r)×16＋z（px），加 512 再乘 16：R 高位、G 低位
    if OPEN:
        x0, y0, w, h = INBOX; cut = lambda a: a[y0:y0 + h, x0:x0 + w]
        def only_in(m): n = m.copy(); n[y0:y0 + h, x0:x0 + w] = False; assert not n.any(), '疊圖超出 INBOX：%d 個像素' % n.sum(); return cut(m)
        v = np.asarray(Image.open(OUT).convert('RGB')).astype(int); b = np.asarray(Image.open('%s/img/iso/fuzhao_%s.png' % (EXP, TIME)).convert('RGB')).astype(int); m = only_in(np.abs(v - b).sum(2) > 0)
        Image.fromarray(np.dstack([cut(v) * m[..., None], m * 255]).astype(np.uint8), 'RGBA').save('%s/img/iso/fuzhao_in_gucao_%s.png' % (EXP, TIME), optimize=True); print('in gucao', TIME, '不一樣的像素', int(m.sum()))
        if TIME == 'day':
            d = dep(); bd = np.asarray(Image.open(EXP + '/img/iso/fuzhao_depth.png').convert('RGB')).astype(np.uint16); md = only_in(d != (bd[..., 0] << 8 | bd[..., 1])); d = cut(d)
            Image.fromarray(np.dstack([d >> 8, d & 255, md * 255]).astype(np.uint8)).save(EXP + '/img/iso/fuzhao_in_gucao_depth.png', optimize=True)
            s_ = open(JS).read(); J = json.loads(s_[s_.index('= {') + 2:s_.rindex(';')]); J['inside'] = {'gucao': list(INBOX)}; J['overlay'] = {'gucao': {'block': GBLOCK}}; open(JS, 'w').write(HEAD % json.dumps(J, ensure_ascii=False))
        print('exported gucao', TIME); sys.exit()
    Image.open(OUT).convert('RGB').save('%s/img/iso/fuzhao_%s.png' % (EXP, TIME), optimize=True)
    if TIME == 'day':
        d = dep()
        Image.fromarray(np.dstack([d >> 8, d & 255, np.zeros_like(d)]).astype(np.uint8)).save(EXP + '/img/iso/fuzhao_depth.png', optimize=True)
        g = WALK[0]; HS = WALK[1]; ZS = 4; gr, gc = np.mgrid[0:int(WORLD[3]) * ZS, 0:int(WORLD[2]) * ZS]; cc = (gc + 0.5) / ZS + WORLD[0]; rr = (gr + 0.5) / ZS + WORLD[1]
        hz = np.clip(np.round(np.maximum(Zf(cc, rr), -WZ)), -WZ, 100)      # 地面高度（px），每 1/4 格一個：乾地 0、泥灘 −5 上下、水面 −9、棧道 2、水寨平台 10。灰窯鎮的格式沒有這一欄，接的時候讓人物的 z 讀它
        for c0, c1, r0, r1, z in DZ: hz[(cc >= c0) & (cc < c1) & (rr >= r0) & (rr < r1)] = z
        J = dict(w=W, h=H, ox=FCAM[0], oy=FCAM[1], tz=0, te=-99, steps=[], doors={k: T[k] for k in ('水寨貨棚門口', '水寨竹樓門口', '沼蠱草棚門口（隱）')}, pts=T, ids=IDS, lamps=[list(p) for p in LAMPS], inside={},
                 gather=[dict(name=n, id=i, kind=k, at=p, max=m) for n, k, p, s, m, i in GATHER],
                 walk=dict(c0=WORLD[0], r0=WORLD[1], hs=HS, w=g.shape[1], h=g.shape[0], bits=base64.b64encode(np.packbits(g).tobytes()).decode()), hz=dict(c0=WORLD[0], r0=WORLD[1], hs=ZS, w=hz.shape[1], h=hz.shape[0], data=base64.b64encode(hz.astype(np.int8).tobytes()).decode()))
        open(JS, 'w').write(HEAD % json.dumps(J, ensure_ascii=False))
    print('exported', TIME)
