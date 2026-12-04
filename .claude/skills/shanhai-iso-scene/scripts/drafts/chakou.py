"""野徑岔口（地點 chakou）：戶外、整個地點連同它底下的分地點一張大地圖 28×30 格（c＝0～28、r＝-8～22；北邊八格是後來為了分地點加大的，所以 r 有負的）。四面空曠的枯草坡地：幾條踩禿的土路在中間交會，路口一塊生過火的空地、磨平了字的路牌、過路人疊的石堆、一棵枯樹；
西北的小丘上是塌了半邊的岔口小祠，西南的凹地裡鋪著黑攤的布，北邊一座露岩的石崗，東邊一片枯樹林（鴉巢的方向），東南一道溪。
分地點（js/sites_data.js、black_data.js、evil_qq_data.js 的 D.SITES）：岔口小祠 yj02、岔口黑攤 heitan 在路口旁；官道岔路石 gd21 在西北角官道與野徑交會的地方（路石＋歇腳的空地）；
斷路幫窩 duanluwo 是隱藏地點，藏在石崗北面：底圖上那裡只是一塊空地，OPEN=duanluwo 才蓋出木屋、獨眼旗和通過去的小路（遊戲裡是疊圖）。
和其他場景不同的地方：**地面不是平的**。整張地是一個連續的高度場 HT(c, r)（單位 px）：緩丘、凹地、溪谷、石崗都是它的起伏，陡到一定程度的地方自己露出岩面；東西擺在 z=hz(c, r)。
用法：[VIEW=all|cross|shrine|stall|north|grove|stream|west|waystone|den] [OPEN=duanluwo] [WALKDBG=1] [GSTYLE=glint|near] python3 chakou.py [day|dusk|night]。座標：c 往東、r 往南。
EXPORT=<repo 根目錄> VIEW=all：輸出遊戲用的 img/iso/chakou_<時段>.png；白天那次另外輸出 chakou_depth.png 和 js/iso_chakou.js（格式比照灰窯鎮，SPEC-ART4 第 1 節；多一欄 hgt＝地面高度）。
EXPORT=<repo 根目錄> VIEW=den OPEN=duanluwo：輸出斷路幫窩的疊圖 img/iso/chakou_in_duanluwo_<時段>.png（只留跟底圖不一樣的像素）；白天那次另外輸出 …_depth.png。底圖要先輸出好。
畫的東西對照 js/data.js 的 NODES／EDGES／WILDS.chakou／EXPLORE.chakou、js/lore.js 的地點描述、小地點 gd21／yj02／heitan（docs/design/scene-boards-huiyao-v0.1.md 4.1）。圖裡不放人。"""
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
VIEWS = {'all': None, 'cross': (14.2, 11.2), 'shrine': (12.0, 9.2), 'stall': (9.0, 15.0), 'north': (18.5, 4.6), 'grove': (22.5, 11.5), 'stream': (21.0, 17.6), 'west': (5.0, 11.5), 'waystone': (5.8, -2.6), 'den': (22.3, -4.0)}
V = os.environ.get('VIEW', 'all'); V in VIEWS or sys.exit('VIEW 只能是：' + '、'.join(VIEWS))
EXP = os.environ.get('EXPORT'); OPEN = os.environ.get('OPEN', ''); CW, RH, RN = 28, 22, -8; FW, FH = 1984, 1264; FCAM = (768, 392); INW, INH = 1024, 704      # 整張圖的畫布與原點：地圖四周各留兩格，上面留石崗和樹的高度
if EXP: os.environ['GSTYLE'] = 'bare'      # 遊戲用的底圖不畫星和名牌（哪個能採、剩多少由遊戲標）
assert OPEN in ('', 'duanluwo') and not (EXP and OPEN and V != 'den'), 'OPEN 只能是 duanluwo；輸出疊圖要配 VIEW=den'
if V == 'all': os.environ.setdefault('SIZE', '%dx%d' % (FW, FH))
elif EXP: os.environ.setdefault('SIZE', '%dx%d' % (INW, INH))      # 輸出疊圖：畫布放大到裝得下整個窩和它的影子
os.environ.setdefault('WORLD', '-4,-12,36,38'); OUT = os.environ.setdefault('OUT', 'chakou_%s.png' % V)
from iso import *
from kit import *
from PIL import Image
def cam_of(v, cx=398, cy=300): return (FCAM[0] + round((cx - (v[0] - v[1]) * 32 - FCAM[0]) / 64) * 64, FCAM[1] + round((cy - (v[0] + v[1]) * 16 - FCAM[1]) / 64) * 64)
def cam_in(): x, y = cam_of(VIEWS['den'], INW // 2, 400); return (max(x, FCAM[0] - (FW - INW) // 64 * 64), max(y, FCAM[1] - (FH - INH) // 64 * 64))      # 疊圖不超出底圖
CAM = FCAM if V == 'all' else cam_in() if EXP else cam_of(VIEWS[V]); camera(*CAM)      # 局部鏡頭跟整張圖差 64 px 的整數倍，點陣花紋才對得上

def pdist(c, r, pts):      # 到折線的距離（格）
    d = np.full(np.shape(c), 99.0, np.float32)
    for (a0, b0), (a1, b1) in zip(pts, pts[1:]):
        t = np.clip(((c - a0) * (a1 - a0) + (r - b0) * (b1 - b0)) / ((a1 - a0) ** 2 + (b1 - b0) ** 2), 0, 1); d = np.minimum(d, np.hypot(c - a0 - t * (a1 - a0), r - b0 - t * (b1 - b0)))
    return d
def g2(c, r, c0, r0, sc, sr): return np.exp(-(((c - c0) / sc) ** 2 + ((r - r0) / sr) ** 2))
def sstep(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)

# ---------- 路：每一條相連的路一個出口，方向照世界地圖（js/data.js NODES 的 x、y）。路口在 J ----------
J = (14.2, 11.2); DEN = (22.4, -4.2)
ROADS = {'灰窯鎮': [J, (16.6, 9.0), (20.0, 7.2), (24.0, 5.6), (27.0, 4.8), (30.5, 4.4)],            # 東北東
         '官道驛站': [J, (12.6, 10.3), (10.4, 7.6), (8.0, 4.6), (5.6, 2.0), (4.7, -0.6), (4.6, -3.3)],   # 西北：野徑往北接上官道，交會的地方立著岔路石
         '青霧藥林': [J, (11.8, 11.7), (9.0, 11.9), (6.0, 12.6), (3.0, 12.9), (-2.5, 13.2)],            # 西
         '赤石廢礦': [J, (13.4, 13.0), (12.6, 15.4), (10.6, 17.8), (7.6, 19.6), (5.2, 21.2), (4.2, 24.5)]}   # 西南（路上過岔口路障）
HIGHWAY = [(-2.5, -3.0), (2.0, -3.3), (4.6, -3.5), (7.6, -4.9), (10.2, -7.0), (11.4, -10.5)]      # 官道：切過西北角，西頭往驛站、北頭繞回灰窯鎮（比野徑寬、有車轍）
DENPATH = [(16.6, 9.0), (15.6, 6.0), (15.0, 2.6), (15.6, -0.6), (17.6, -2.6), (20.4, -3.0)]      # 繞過石崗西邊去斷路幫窩的小路：窩還沒探到之前不畫
TRAILS = [[J, (16.4, 12.1), (19.0, 12.6), (22.5, 12.2), (25.5, 12.8), (30.5, 13.0)],      # 往枯樹林的小徑（鴉巢是藏起來的地點，路只是一條淡淡的踩痕）
          [(12.9, 14.6), (11.2, 14.9), (9.9, 15.0)], [(13.2, 10.5), (12.7, 9.9)], [(17.0, 12.2), (18.6, 14.6), (20.6, 17.2)], [(9.4, 11.9), (8.2, 10.9)], [(13.6, 13.2), (14.9, 15.2)], [(4.9, -3.2), (6.4, -2.3)]] + ([DENPATH] if OPEN else [])      # 下黑攤、上小祠、去溪邊、藥叢、人跡、岔路石的歇腳處
ALLP = list(ROADS.values()) + [HIGHWAY, DENPATH] + TRAILS      # 種樹、長草時要避開的（窩的小路不管畫不畫都避開，底圖和疊圖才會一樣）
STREAM = [(31.0, 15.6), (27.4, 16.6), (24.4, 17.3), (22.2, 18.6), (20.6, 20.4), (19.6, 22.6), (19.0, 26.0)]; WL = 0      # 溪：從東邊流進來、往南流出去；WL＝水面高度
# 石頭：(c, r, 半徑格, 高px)。不是小圖，是高度場上一塊陡的隆起，所以岩面跟地形是連在一起的
BOULDERS = [(15.4, 1.6, 0.9, 30), (17.6, 0.9, 1.1, 46), (20.2, 1.5, 1.3, 58), (22.6, 2.4, 1.0, 36), (18.9, 3.1, 0.7, 26), (21.6, 3.9, 0.55, 16), (24.6, 1.2, 0.8, 24),
            (5.4, 9.6, 0.5, 15), (2.2, 16.2, 0.8, 26), (3.6, 18.4, 0.6, 18), (1.2, 19.6, 0.9, 30), (16.9, 5.6, 0.45, 13), (10.9, 6.2, 0.4, 11), (25.4, 20.4, 0.8, 24), (23.2, 21.2, 0.5, 14), (26.6, 8.6, 0.5, 15),
            (9.2, 20.6, 0.45, 12), (18.4, 16.6, 0.4, 10), (6.4, 15.6, 0.45, 13), (11.2, 2.2, 0.6, 17), (27.2, 14.6, 0.45, 12), (0.9, 8.2, 0.7, 20), (14.6, 20.6, 0.5, 13),
            (1.6, -6.4, 0.9, 28), (8.6, -1.6, 0.5, 14), (13.4, -5.6, 0.8, 24), (17.2, -5.2, 0.6, 18), (26.6, -6.6, 1.0, 34), (25.6, -1.2, 0.7, 22), (12.2, -1.2, 0.45, 12), (20.0, -7.0, 0.7, 20)]
def HT(c, r):
    """地面高度（px）。緩緩起伏的坡地，加上：小祠的小丘、北邊的石崗、西南與東南的土丘、黑攤的凹地、溪谷、一塊一塊的露岩。"""
    c = np.asarray(c, np.float32); r = np.asarray(r, np.float32)
    h = 24 + 30 * (vnoise(c * 0.2, r * 0.2, 7) - 0.5) + 7 * (vnoise(c * 0.6, r * 0.6, 8) - 0.5)
    h = h + 15 * g2(c, r, 12.2, 8.6, 2.0, 1.7)                                                    # 小祠的小丘
    tor = g2(c, r, 19.6, 1.6, 5.0, 2.3); h = h + 34 * tor + 30 * tor * sstep((vnoise(c * 0.75, r * 1.2, 9) - 0.34) / 0.16)      # 石崗：整體隆起，上面再一層邊緣陡的岩盤
    h = h + 40 * g2(c, r, 2.0, 18.0, 3.2, 3.0) + 30 * g2(c, r, 25.6, 21.6, 3.6, 2.2) + 16 * g2(c, r, 24.0, 10.2, 3.4, 2.6) + 18 * g2(c, r, 6.5, 6.6, 2.6, 2.2)
    for bc, br, rad, bh in BOULDERS:
        d = np.hypot(c - bc, (r - br) * 1.15) / rad + 0.45 * (vnoise(c * 2.6 + bc, r * 2.6, 10) - 0.5); h = h + bh * np.clip((1.0 - d) * 2.6, 0, 1) ** 0.6
    w = np.clip(1.7 * g2(c, r, 8.6, 15.3, 2.3, 1.75), 0, 1); h = h * (1 - w) + 3.0 * w                # 黑攤的凹地：比路低一階，底是平的
    w = np.clip(1.5 * g2(c, r, J[0] + 0.3, J[1] + 0.3, 2.2, 1.9), 0, 1); h = h * (1 - w) + 24.0 * w      # 路口那塊空地踩平了
    w = np.clip(1.6 * g2(c, r, DEN[0], DEN[1], 3.3, 2.1), 0, 1); h = h * (1 - w) + 28.0 * w              # 石崗北面一塊背風的平地（斷路幫窩蓋在這裡）
    w = np.clip(1.5 * g2(c, r, 5.9, -2.6, 2.0, 1.5), 0, 1); h = h * (1 - w) + 22.0 * w                   # 岔路石旁歇腳的平地
    d = pdist(c, r, STREAM) + 0.5 * (vnoise(c * 0.8, r * 0.8, 11) - 0.5); w = np.exp(-(d / 1.35) ** 2); return h * (1 - w) - 11.0 * w      # 溪谷
def BM(c, r):      # 在不在石頭上（石頭整顆是岩面，頂上不長草）
    m = np.zeros(np.shape(c), bool)
    for bc, br, rad, bh in BOULDERS: m |= np.hypot(c - bc, (r - br) * 1.15) / rad + 0.45 * (vnoise(c * 2.6 + bc, r * 2.6, 10) - 0.5) < 0.97
    return m
def WET(c, r, h=None): return ((HT(c, r) if h is None else h) < WL) & (pdist(c, r, STREAM) < 3.0)
def hz(c, r): return int(round(max(float(HT(c, r)), WL) if WET(c, r) else float(HT(c, r))))      # 東西擺在這個高度

# ---------- 地面的顏色：枯黃的草、踩禿的土路、溪邊濕泥與卵石、凹地的硬土、生過火的灰 ----------
GRASS = np.array([hx(x) for x in ['#8e7b48', '#9a8450', '#84703f', '#a39058']]); ROCKC = np.array([hx(x) for x in ['#625c53', '#726c61', '#7d776b', '#878073', '#9a9285']])
CAMP = (14.9, 11.8); ASH = (15.0, 15.0)      # 路口空地上前人生過火的地方；逃兵留下的灰堆
def spot(cf, rf, c0, r0, rc, rr, seed): return np.clip((1.1 - np.hypot((cf - c0) / rc, (rf - r0) / rr) - 0.5 * vnoise(cf * 1.7, rf * 1.7, seed)) * 3, 0, 1)
def gtex(cf, rf, h):
    c = np.floor(cf * U).astype(np.int64); r = np.floor(rf * U).astype(np.int64); k = hsh(c // 7, r // 4) % 9; rgb = GRASS[np.where(k < 4, 0, np.where(k < 6, 1, np.where(k < 8, 2, 3)))]
    rgb = rgb * (0.9 + 0.2 * vnoise(cf * 0.45, rf * 0.45, 21))[..., None]
    wave = np.sin(cf * 2.1 + rf * 1.2 + 3.0 * vnoise(cf * 0.5, rf * 0.5, 22)) > 0.72; rgb = np.where(wave[..., None], np.minimum(255, rgb * 1.1 + 4), rgb)      # 草浪：一道一道被風壓倒的亮帶
    gp = vnoise(cf * 0.8, rf * 0.8, 23) + 0.3 * vnoise(cf * 3.1, rf * 3.1, 24); m = gp > 0.74; rgb = np.where(m[..., None], rgb * 0.55 + hx('#6f7a48') * 0.45, rgb)      # 還沒枯透的幾片
    q = hsh(c // 2, r // 5); rgb = np.where((q % 13 == 0)[..., None], hx('#b9a66a'), np.where((q % 17 == 1)[..., None], hx('#6b5a34'), rgb))      # 草梗：亮的、暗的短豎線
    bare = vnoise(cf * 1.3, rf * 1.3, 25) + 0.4 * vnoise(cf * 4.5, rf * 4.5, 26) < 0.3; rgb = np.where(bare[..., None], hx('#7a6846') * (0.92 + 0.16 * vnoise(cf * 3, rf * 3, 27))[..., None], rgb)      # 露土的禿斑
    g = spot(cf, rf, 8.6, 15.3, 2.2, 1.6, 31)[..., None]; rgb = rgb * (1 - 0.8 * g) + hx('#6e5c40') * (0.92 + 0.14 * vnoise(cf * 2.2, rf * 2.2, 32))[..., None] * 0.8 * g      # 黑攤的凹地：踩硬的土
    g = spot(cf, rf, J[0] + 0.3, J[1] + 0.3, 1.9, 1.5, 33)[..., None]; rgb = rgb * (1 - 0.75 * g) + hx('#a8956c') * 0.75 * g      # 路口的空地
    g = spot(cf, rf, 6.2, -2.4, 1.3, 0.95, 34)[..., None]; rgb = rgb * (1 - 0.7 * g) + hx('#a8956c') * 0.7 * g      # 岔路石旁歇腳的空地
    if OPEN: g = spot(cf, rf, 22.5, -3.1, 2.3, 1.2, 39)[..., None]; rgb = rgb * (1 - 0.8 * g) + hx('#7a6846') * (0.92 + 0.14 * vnoise(cf * 2.2, rf * 2.2, 32))[..., None] * 0.8 * g      # 窩的院子：踩硬的土
    for lines, wd, a in ((list(ROADS.values()), 0.5, 0.95), ([HIGHWAY], 0.85, 1.0), (TRAILS[:1], 0.24, 0.55), (TRAILS[1:], 0.2, 0.6)):      # 路：踩禿的土，邊上不整齊，中間比較白
        d = np.minimum.reduce([pdist(cf, rf, p) for p in lines]); e = wd + 0.2 * (vnoise(cf * 1.4, rf * 1.4, 35) - 0.5) - d; p = (np.clip(e / 0.16, 0, 1) * a)[..., None]
        rd = hx('#b5a17a') * (0.9 + 0.2 * vnoise(cf * 2.3, rf * 2.3, 36))[..., None]; rd = np.where((e < 0.14)[..., None], rd * 0.84, rd)
        rd = np.where((hsh(c // 4, r // 3) % 37 == 0)[..., None], hx('#d0c4a4'), np.where((hsh(c // 3, r // 2) % 43 == 0)[..., None], hx('#7a6846'), rd)); rgb = rgb * (1 - p) + rd * p
    for o in (-0.33, 0.33): d = np.abs(pdist(cf, rf, [(a + 0.0, b + o) for a, b in HIGHWAY]) - 0.0); rgb = np.where((d < 0.045)[..., None], rgb * 0.8, rgb)      # 官道上的兩道車轍
    for (ac, ar), rad in ((CAMP, 0.42), (ASH, 0.5)):      # 灰：中間黑、外面一圈灰白
        d = np.hypot((cf - ac) / rad, (rf - ar) / (rad * 0.8)) + 0.5 * (vnoise(cf * 5, rf * 5, 37) - 0.5); rgb = np.where((d < 0.55)[..., None], hx('#3a3632'), np.where((d < 1.0)[..., None], rgb * 0.45 + hx('#9a9285') * 0.55, rgb))
    ds = pdist(cf, rf, STREAM); wet = np.clip((7.0 - h) / 9.0, 0, 1) * (ds < 3.2)      # 溪邊：草變綠、再往下是濕泥和卵石
    rgb = np.where((wet > 0)[..., None], rgb * (1 - 0.5 * wet[..., None]) + hx('#66743f') * 0.5 * wet[..., None], rgb); mud = (h < 4.5) & (ds < 3.2); rgb = np.where(mud[..., None], hx('#5a5040') * (0.9 + 0.2 * vnoise(cf * 3, rf * 3, 38))[..., None], rgb)
    return np.where((mud & (hsh(c // 3, r // 2) % 5 == 0))[..., None], ROCKC[hsh(c // 3, r // 2) % 5], rgb)
def rock_face(along, z, cf, rf):      # 岩面：大塊深深淺淺、幾道斜斜的岩理、直的裂隙；along＝沿著岩面走的距離（px）
    n = 0.6 * vnoise(along / 21.0, z / 13.0, 41) + 0.4 * vnoise(cf * 2.3, rf * 2.3 + z / 40.0, 44); rgb = ROCKC[np.clip((n * 10.0 - 2.6).astype(np.int64), 0, 4)] * (0.9 + 0.2 * vnoise(along / 5.0, z / 4.0, 42))[..., None]; rgb = np.where((hsh(np.floor(along / 3).astype(np.int64), np.floor(z / 2).astype(np.int64)) % 13 == 0)[..., None], np.minimum(255, rgb * 1.16 + 4), rgb)
    bed = (z + 0.22 * along + 9.0 * vnoise(along / 40.0, cf * 0 + 3.3, 43)) % 10.0; rgb = np.where(((bed < 1.2) & (vnoise(along / 12.0, z / 9.0, 46) > 0.36))[..., None], rgb * 0.74, rgb)      # 斜的岩理：斷斷續續
    crack = (vnoise(along / 3.5, z / 32.0 + cf * 0.3, 45) > 0.82) & (hsh(np.floor(along / 2).astype(np.int64), np.floor(z / 3).astype(np.int64)) % 4 > 0); return np.where(crack[..., None], hx('#3f3a34'), rgb)
WCOL = np.array([hx(x) for x in ['#6a8a7c', '#527468', '#3f6258', '#30524a', '#24423c']])      # 溪水：淺的地方看得到底、越深越暗
SUN = {'day': (-0.6, 0.55, 1.0), 'dusk': (-1.0, 0.3, 0.36), 'night': (0.5, -0.25, 1.0)}[TIME]      # 跟 iso.render 的 CFG 同一組方向：坡面朝著太陽就亮、背著就暗

def terrain():
    """把高度場畫進顏色／深度圖。做法：畫面上每一直行，從遠到近看每個地面點的「頂」落在哪一列；一個像素看到的是頂在它上方、又最靠近鏡頭的那一點。
    那一點的頂就在這個像素上＝地面；頂在更上面＝這個像素是一段陡坡的側面，畫成岩面。"""
    tid = newid(False); Y0 = int(YP[0, 0]); K0 = Y0 - 40; ks = np.arange(K0, Y0 + H + 200, dtype=np.float32)[:, None]; xp = XP[:1].astype(np.float32)      # 鏡頭原點要從 XP、YP 拿（camera() 之後 import 進來的 OX、OY 還是舊值）
    cg = (xp + 2 * ks) / U; rg = (2 * ks - xp) / U; hg = HT(cg, rg); wet = WET(cg, rg, hg); he = np.where(wet, WL, hg).astype(np.float32)
    m = np.minimum.accumulate((ks - he)[::-1], 0)[::-1]; start = np.clip(np.ceil(m - Y0), 0, H).astype(np.int64); A = np.zeros((H + 1, W), np.int64)
    np.maximum.at(A, (start, np.broadcast_to(np.arange(W), start.shape)), np.broadcast_to(np.arange(len(ks))[:, None], start.shape)); kv = np.maximum.accumulate(A[:H], 0)
    cf = cg[kv, XX]; rf = rg[kv, XX]; h = hg[kv, XX]; top = he[kv, XX]; z = np.minimum(kv + K0 - YP, top).astype(np.float32); dz = top - z; e = 0.12
    hc = (HT(cf + e, rf) - HT(cf - e, rf)) / (2 * e * 32); hr = (HT(cf, rf + e) - HT(cf, rf - e)) / (2 * e * 32); sl = np.hypot(hc, hr)
    S = np.array(SUN, np.float32); S /= np.linalg.norm(S); bay = np.array([[0, 2], [3, 1]], np.float32)[YY % 2, XX % 2] / 4.0
    f = np.clip(1 + 1.7 * ((-hc * S[0] - hr * S[1] + S[2]) / np.sqrt(1 + sl * sl) - S[2]), 0.6, 1.3); f = np.floor(f * 10 + bay * 0.999) / 10.0
    rgb = gtex(cf, rf, h) * f[..., None]
    wat = wet[kv, XX]; d = np.clip((WL - h) / 11.0, 0, 0.999); wc = WCOL[np.floor(d * 4 + bay * 0.999).astype(np.int64)]      # 水面
    xs = XX + np.round(1.6 * np.sin(PH + YY * 0.37)).astype(np.int64); hh = hsh(xs // 10, YY // 3); dsh = (YY % 3 == 0) & (xs % 10 < 4 + hh % 4)
    wc = np.where((dsh & (hh % 6 == 0))[..., None], np.minimum(255, wc * 1.35 + 24), wc); wc = np.where((dsh & (hh % 6 == 1))[..., None], wc * 0.78, wc); wc = np.where(((d < 0.16) & (hsh(XX // 3, YY // 2) % 4 == 0))[..., None], hx('#8a8378'), wc)
    rgb = np.where(wat[..., None], wc, rgb)
    # 岩面：陡坡的側面（頂在這個像素的上方），加上陡到長不住草的坡面。整塊用同一張岩面貼圖、同一種受光，才不會一圈一圈
    ef = (-hc) > (-hr); steep = sstep((sl - 0.62) / 0.3 + 0.5 * (vnoise(cf * 3.3, rf * 3.3, 46) - 0.5)) > 0.5; face = (dz >= 2.0) | (steep & (np.maximum(-hc, -hr) > 0.45)); rocky = (face | steep | BM(cf, rf)) & ~wat
    rf_ = rock_face(np.where(ef, rf, cf) * 32.0, z, cf, rf); rf_ = np.where(((dz >= 2.0) & (dz < 4.0) & (sl < 0.6))[..., None], np.minimum(255, rf_ * 1.18 + 6), rf_)      # 斷崖頂上一道受光的稜
    rgb = np.where(rocky[..., None], np.where(face[..., None], rf_, rf_ * f[..., None]), rgb); rgb = np.where((wat & (dz >= 2.0))[..., None], hx('#3a3a30'), rgb)
    col[...] = rgb; zb[...] = YP + 2 * z; oid[...] = tid; fk[...] = np.where(face & ~wat, np.where(ef, 3, 2), 1)
    def hook(hm, C0, R0, HS):      # 擋光的高度圖：地面本身的高度；已經登記在上面的東西（樹、小祠）往上墊
        gr, gc = np.mgrid[0:hm.shape[0], 0:hm.shape[1]]; cc = (gc + 0.5) / HS + C0; rr = (gr + 0.5) / HS + R0; t = HT(cc, rr); t = np.where(WET(cc, rr, t), WL, t) / 32.0; hm[...] = np.where(hm > 0, hm + t, t)
    HMAPS.append(hook)
terrain()

# ---------- 站位（名字給 js/iso_chakou.js 的 pts；IDS＝對到遊戲資料的哪一筆） ----------
# 採集點＝(名字, 種類, 位置, 人站哪, 幾份, 遊戲裡的 id)：照 js/data.js WILDS.chakou.points（h1 藥叢＝止血草 2 份、t1 人跡＝逃兵 1 處）
GATHER = [('藥叢', 'zx', (8.0, 10.1), (8.2, 10.9), 2, 'h1'), ('人跡', 'track', (15.0, 15.0), (14.9, 15.7), 1, 't1')]
T = dict({'往灰窯鎮': (27.2, 4.8), '往官道驛站': (0.7, -3.2), '官道往灰窯鎮': (10.9, -7.3), '往青霧藥林': (0.7, 13.0), '往赤石廢礦': (5.3, 21.1), '往枯樹林': (27.2, 12.9),
          '路口空地': (14.5, 12.3), '路牌': (14.9, 10.8), '疊石': (13.3, 12.5), '岔口小祠': (12.28, 10.1), '小祠空地': (13.5, 10.5), '岔口黑攤': (9.95, 15.4), '黑攤空地': (8.9, 16.25),
          '官道岔路石': (5.3, -2.35), '岔路石空地': (6.5, -2.2), '幫主屋門口': (22.3, -3.6), '斷路幫窩空地': (22.3, -2.2), '斷路幫窩路口': (16.4, 8.2),
          '枯灌木': (17.3, 13.3), '破包袱': (16.6, 15.3), '溪邊取水': (20.7, 17.5), '枯樹下': (15.9, 10.2), '野採一': (10.6, 13.2), '野採二': (19.6, 9.6), '野採三': (6.0, 17.2)}, **{g[0]: g[3] for g in GATHER})
IDS = dict({'往灰窯鎮': 'huiyao', '往官道驛站': 'yizhan', '往青霧藥林': 'qingwu', '往赤石廢礦': 'chishi', '往枯樹林': 'yachao', '官道往灰窯鎮': 'huiyao', '路口空地': 'fire', '官道岔路石': 'gd21:ways', '岔路石空地': 'gd21', '岔口小祠': 'yj02_0', '小祠空地': 'yj02', '岔口黑攤': 'heitan_0', '黑攤空地': 'heitan',
            '幫主屋門口': 'duanluwo_0', '斷路幫窩空地': 'duanluwo', '斷路幫窩路口': 'duanluwo:way',
            '枯灌木': 'wood', '破包袱': 'look', '溪邊取水': 'water'}, **{g[0]: g[5] for g in GATHER})
PAL = {'k': '#3a3020', 'w': '#b0a078', 'W': '#9a8a66', 'd': '#6a5c40', 's': '#7d776b', 'a': '#8a8378', 'b': '#625c53', 'c': '#46423d', 'e': '#2a2622', 'm': '#566638', 'r': '#b5382c', 'R': '#d2553e', 'q': '#7a221c',
       'y': '#c9a474', 'Y': '#e4c890', 'n': '#5c3d28', 'N': '#8a5e3c', 'g': '#3f6044', 'G': '#7ea070', 'i': '#7c7c88', 'I': '#b4b4be', 'j': '#4c4c56', 'o': '#c8742e', 'p': '#8f2a20'}
def put_at(a, c, r, **k): k.setdefault('dy', 2); return sprite(a, c, r, hz(c, r), **k)
def solid(c, r, rx=12, hgt=34): blob_shadow(c, r, rx, 5, hz(c, r) + hgt)      # 擋路、擋光（高度是絕對的，所以加上地面）

# ---------- 路口：磨平了字的路牌、過路人疊的石堆、一棵枯樹、生過火的一圈石頭（火是熄的；要生火由玩家自己生） ----------
SIGN = spr(['....kk.......', '....kW.......', '.wwwkWwwwww..', 'wWWWWWWWWWWw.', 'wWWdWWWdWWWWk', '.kkkkWkkkkkk.', '....kW.......', '..wwkWwwwwww.', '.wWWWWWWWWWWk', 'kWWWdWWWWdWk.', '.kkkkWkkkkk..', '....kW.......', '....kWwwwww..', '....kWWWdWWk.', '....kWkkkkk..',
            '....kW.......', '....kW.......', '....kW.......', '....kW.......', '....kW.......', '...kkWk......', '..kskWsk.....', '..sbssbs.....'], PAL, True)
CAIRN = spr(['.....aab.....', '....aabbc....', '.....bcc.....', '....aaabb....', '...aabbbcc...', '...abbbcce...', '....bccee....', '..aaab.aabb..', '.aabbbcabbbc.', '.abbbccbbcce.', 'aaabbcaaabbcc', 'aabbbcabbbcce', 'abbbccebbccee', '.cccee.ccee..'], PAL, True)
WAYSTONE = spr(['...aaab...', '..aaabbb..', '.aaabbbbc.', '.aabbebbc.', '.abbeeebc.', '.abebebec.', '.abbbebbc.', '.abbbebbc.', '.abbbbbcc.', '.abbbbecc.', '.abeeeeec.', '.abbbbecc.', '.abbbbbcc.', 'aabbbbbcce', 'abbbbbccce', 'ambbccmcee', '.mcmccmee.'], PAL, True)
RING = spr(['....abb.bc....', '..ab......bc..', '.ab...ee....c.', 'ab..enee.e..bc', 'ab...eene...bc', '.bc...e....ce.', '..bcc....bce..', '....bccbce....'], PAL, True)
put_at(SIGN, 14.9, 10.15, outline=True); solid(14.9, 10.15, 8, 40); put_at(CAIRN, 13.3, 11.75, outline=True); solid(13.3, 11.75, 12, 24); put_at(RING, *CAMP, dy=5)
# ---------- 官道岔路石（gd21）：野徑接上官道的地方立一塊刻箭頭的石頭（箭頭磨掉了一半）；旁邊一塊歇腳的平地，幾塊給人坐的石頭 ----------
put_at(WAYSTONE, 5.3, -3.0, outline=True); solid(5.3, -3.0, 10, 30)
SEAT = spr(['.aaaab..', 'aaabbbbc', 'abbbbcce', '.cccee..'], PAL, True)
for i, (cc, rr) in enumerate(((6.9, -3.0), (7.4, -2.5), (7.2, -1.9))): put_at(SEAT, cc, rr, outline=True, flip=i == 1); solid(cc, rr, 9, 8)
put_at(RING, 6.55, -2.75, dy=5)      # 前人歇腳生過火的一圈石頭（火是熄的）
dead_tree(15.9, 9.5, z=hz(15.9, 9.5), seed=5, h=104, moss=0.2); BOXES[-1] = BOXES[-1][:4] + (hz(15.9, 9.5) + 80,)      # 路口那棵枯樹：四面空曠裡最高的東西

# ---------- 岔口小祠（yj02）：小丘上的青石小廟，塌了半邊——西半邊還頂著瓦，東半邊只剩半截牆和一地碎石；祠前兩根掛紅布條的竿子、一張擺著野果的石供桌 ----------
SZ = hz(12.2, 8.5); SC0, SC1, SR0, SR1 = 11.5, 13.1, 7.95, 8.95; SB = ['#6e675d', '#655f55', '#777065', '#6a645a']
def stone(w, h, seed, dark=False): a = bricks(w, h, SB, '#3f3a34', 15, 7, seed); return a * (0.78 if dark else 1.0)
sw = stone(int((12.55 - SC0) * 32), 34, 1); x0 = sw.shape[1] // 2 - 8; rect(sw, x0 - 2, 6, x0 + 18, 34, '#3f3a34'); rect(sw, x0, 8, x0 + 16, 34, '#17110d')      # 神龕：黑洞洞的一格，裡面一尊小石像
rect(sw, x0 + 5, 16, x0 + 11, 30, '#5b5650'); rect(sw, x0 + 6, 12, x0 + 10, 16, '#716b63'); rect(sw, x0 + 2, 30, x0 + 14, 32, '#8a8378')
box(SC0, 12.55, SR0, SR1, SZ - 4, SZ + 34, hx('#46423d'), sw, stone(32, 38, 2, True)); BOXES.append((SC0, SC1, SR0, SR1, SZ + 34))
RF = hip_roof(SC0, 12.55, SR0, SR1, SZ + 34, 'grey', k=15, moss=4, ov=0.3)
for i, (c0, c1, h) in enumerate(((12.55, 12.75, 22), (12.75, 12.95, 13), (12.95, 13.1, 7))): box(c0, c1, SR0 + 0.05 * i, SR1, SZ - 4, SZ + h, hx('#5b5650'), stone(int(round((c1 - c0) * 32)), h + 4, 3 + i), stone(int((SR1 - SR0 - 0.05 * i) * 32), h + 4, 6 + i, True), outline=False)      # 塌掉的東半邊：斷牆一段比一段矮
for i, (cc, rr) in enumerate(((13.3, 8.6), (13.55, 9.05), (13.15, 9.2), (13.75, 8.5), (13.4, 8.2))): put_at(ROCK[i % 3], cc, rr, flip=i % 2 == 0)      # 塌下來的碎石
box(11.95, 12.45, 9.2, 9.5, SZ - 6, SZ + 9, hx('#8a8378'), stone(16, 15, 9), stone(10, 15, 10, True)); BOXES.append((11.95, 12.45, 9.2, 9.5, SZ + 9))      # 石供桌
FRUIT = spr(['.o.r.', 'oRorR', '.o.r.'], PAL, False); sprite(FRUIT, 12.2, 9.35, SZ + 9, dy=1, bias=1.0)      # 供桌上新擺的野果
CENSER = spr(['.k.', 'aba', '.b.'], PAL, False); sprite(CENSER, 12.2, 9.25, SZ + 9, dy=-1, dx=-6, bias=1.0)
RCLOTH = spr(['RRr', 'RRr', 'RRr', 'RRr', 'RRr', 'RRr', 'RRr', 'RRr', 'RRr', 'Rrq', 'Rr.', 'R..'], PAL, True, False)
for i, cc in enumerate((11.6, 12.95)):      # 祠前掛紅布條的竿子（整片枯黃裡唯一的紅）
    z0 = hz(cc, 9.55); box(cc - 0.04, cc + 0.04, 9.51, 9.59, z0 - 3, z0 + 44, hx('#9a8a66'), hx('#6a5c40'), hx('#3a3020')); BOXES.append((cc - 0.1, cc + 0.1, 9.45, 9.65, z0 + 44)); sprite(sway(RCLOTH, 1.4, i * 1.7, 2, True), cc, 9.55, z0 + 44 - RCLOTH.shape[0] - 1, dx=5, bias=1.0)

# ---------- 岔口黑攤（heitan）：凹地裡鋪一塊大布，上面亂七八糟的貨；一根竿子挑一盞燈（黑攤全天開，天暗了才點） ----------
HC0, HC1, HR0, HR1 = 7.6, 9.3, 14.5, 15.7; HZ = hz(8.45, 15.1)
def cloth_tex(c, r): a = c - R(HC0); b = r - R(HR0); e = (a < 4) | (b < 4) | (a >= R(HC1 - HC0) - 4) | (b >= R(HR1 - HR0) - 4); return np.where(e[..., None], hx('#24303c'), np.where(((a // 9 + b // 9) % 2 == 0)[..., None], hx('#3a5066'), hx('#33485c')))
box(HC0, HC1, HR0, HR1, HZ - 2, HZ + 3, cloth_tex, hx('#1a222a'), hx('#1a222a'), outline=False, shadow=False)
if not os.environ.get('DRAFT'):
    for i, (it, cc, rr) in enumerate((('c_mail', 7.95, 14.8), ('o_dagger', 8.45, 14.75), ('salt', 8.95, 14.85), ('pot_hp', 7.85, 15.2), ('bag', 8.35, 15.15), ('scroll', 8.8, 15.25), ('h_helm', 8.15, 15.5), ('r_jade', 8.65, 15.5), ('b_boots', 9.05, 15.45))): sprite(icon(it), cc, rr, HZ + 3, dy=4, flip=i % 2 == 1)
    for cc, rr in ((7.35, 14.6), (7.3, 15.05)): put_at(SACK, cc, rr); solid(cc, rr, 9, 12)
    crate(9.45, 14.35, 0.55, 14, hz(9.7, 14.6), 3); BOXES.append((9.45, 10.0, 14.35, 14.9, hz(9.7, 14.6) + 14))
LZ = hz(7.45, 15.65); box(7.41, 7.49, 15.61, 15.69, LZ - 3, LZ + 46, hx('#9a8a66'), hx('#6a5c40'), hx('#3a3020')); BOXES.append((7.35, 7.55, 15.55, 15.75, LZ + 46)); LID = sprite(LANTERN, 7.45, 15.65, LZ + 26, outline=True, dx=7, bias=2.0)
if TIME != 'day': EMIS.add(LID)

# ---------- 採集點（規矩見 kit/gather.py）：藥叢＝止血草（朱紅的莖）；人跡＝逃兵的靴印，旁邊是他留下的灰堆和甲片 ----------
HERB = spr(['.g...g.', 'gGg.gGg', '.gR.Rg.', '..RgR..', '.gR.Rg.', '..R.R..', '..RRR..', '...R...'], {'g': '#3f6044', 'G': '#7ea070', 'R': '#c2443a'}, True)      # 跟青霧藥林的止血草同一個樣子
STUB = spr(['.g.g.g.', 'gdgdgdg', '.ddddd.'], {'g': '#3f6044', 'd': '#2a4030'}, True, False)
BOOT = spr(['.kk..', 'kkkk.', 'kkkk.', '.kk..', '.....', '.kk..', '.kk..'], {'k': '#1d1a16'}, False)
HNAME = {'zx': '止血草', 'track': '人跡'}
for name, kind, (c, r), st, left, gid in GATHER:
    NODES.append((name, kind, (c, r), st, left)); near = STYLE == 'near'; z0 = hz(c, r); res = lambda a, dx, dy, **k: sprite(lit_edge(a) if near else a, c, r, z0, dx=dx, dy=dy + near, o=MID, **k)
    if kind == 'track':
        for i, (dx, dy) in enumerate(((-30, 4), (-19, -2), (-9, 5), (2, -1), (12, 6), (23, 0))): sprite(np.where(BOOT >= 0, 0xc9b88a, -1), c, r, z0, dx=dx + 1, dy=dy + 1, bias=0.1); res(BOOT, dx, dy, bias=0.2, flip=i % 2 == 1)      # 一左一右往南走的靴印
    else:
        offs = ((-10, -1), (9, -3), (0, 4))
        for dx, dy in offs[left:]: sprite(STUB, c, r, z0, dx=dx, dy=dy)
        for i, (dx, dy) in enumerate(offs[:left]): res(sway(HERB, 0.7, i * 2.0, 2), dx, dy, bias=1.0 + i, flip=i == 1)
    if left and STYLE == 'glint': sprite(STAR[0], c, r, z0, dx=7, dy=-18 if kind != 'track' else -8, bias=6.0, o=MID)
    if left and near: sprite(label(HNAME[kind]), c, r, z0, dy=-34, bias=9.0, o=MID)
ARMOR = spr(['..iIIi....', '.iIjIIi...', 'iIIIjIIi..', 'ijIIIIji.n', '.iijjii.nN', '..jjj..nNn'], PAL, True)      # 逃兵丟下的甲片
PACK = spr(['...nn.....', '..nyyn....', '.nyYYyn.dd', 'nyYYYYyndW', 'nyYyYYyn.d', 'nyyYYyyn..', '.nnyynn...'], PAL, True)      # 破包袱（翻找處）
put_at(ARMOR, 15.55, 14.75); put_at(ARMOR, 16.05, 15.25, flip=True); put_at(PACK, 16.6, 14.75); put_at(ROCK[1], 16.95, 14.95)

# ---------- 枯樹林（東邊，鴉巢的方向）、枯灌木（柴）、石頭、枯草、溪邊的蘆葦 ----------
KEEP = list(T.values()) + [g[2] for g in GATHER]      # 這些點的正前方（畫面上的下方）不放高的東西
def clear_of(c, r, wide=0.9, deep=3.4):
    if min(pdist(c, r, p) for p in ALLP) < 0.8 or float(HT(c, r)) < 6: return False
    return all(not (-0.8 < ((c - a) + (r - b)) / 2.0 < deep and abs((c - a) - (r - b)) < wide) for a, b in KEEP)
_rg = np.random.RandomState(4); TREES = []
for c0, c1, r0, r1, n in ((20.5, 28, 7.6, 11.6, 9), (21, 28, 13.4, 15.4, 5), (24, 28, 6.0, 8.0, 2)):
    for _ in range(n * 30):
        if sum(1 for t in TREES if c0 <= t[0] < c1 and r0 <= t[1] < r1) >= n: break
        c, r = _rg.uniform(c0, c1), _rg.uniform(r0, r1)
        if clear_of(c, r) and all(np.hypot(c - t[0], r - t[1]) > 1.3 for t in TREES): TREES.append((c, r))
TREES += [(4.4, 5.2), (1.4, 10.4), (10.2, 19.6), (23.6, 3.6), (2.6, -0.6), (9.6, -3.4), (13.6, -2.4), (27.0, -3.4), (18.6, -6.6), (3.4, -6.2)]      # 別處零星幾棵，讓曠野不是只有一邊有樹
for i, (c, r) in enumerate(TREES): z0 = hz(c, r); dead_tree(c, r, i % 2 == 0, z=z0, seed=i + 20, h=58 + (i * 29) % 34, moss=0.15); BOXES[-1] = BOXES[-1][:4] + (z0 + BOXES[-1][4],)
SHRUB = [spr(rows, {'n': '#5c3d28', 'N': '#8a5e3c', 'y': '#a8783a', 'Y': '#c9a474', 'k': '#3a2619'}, True) for rows in (
    ['..n...y..n...', '.n.n.yn.n..y.', 'n..nynNn.ny..', '.nnNnNnNnn.n.', '..nNNnNNnNn..', '.nnNnNNnNnn..', '..knNnNnNk...', '...kknnkk....'], ['.y..n..n.', 'n.nyn.n.y', '.nNnNnNn.', 'nnNNnNNnn', '.nNnNnNn.', '..kknkk..'])]
for i, (cc, rr) in enumerate(((17.4, 12.75), (17.95, 13.0), (6.2, 10.2), (10.6, 5.2), (21.8, 6.2), (3.2, 15.2), (12.4, 19.2), (18.2, 19.4), (25.2, 15.6), (8.4, 2.4), (14.2, 3.6), (1.2, 6.0), (16.4, 17.6), (26.4, 3.2), (5.0, 19.4), (8.6, -6.2), (15.2, -4.4), (1.4, 2.6), (24.4, -7.0), (11.6, 0.6))):
    put_at(sway(SHRUB[i % 2], 0.6, i), cc, rr, outline=i < 2, flip=i % 3 == 0)      # 前兩叢是路口邊撿柴的那一堆
solid(17.4, 12.75, 9, 12); solid(17.95, 13.0, 9, 12)
DRY = [spr(rows, {'l': '#8a7a52', 'L': '#c4b48c', 'd': '#6b5a34'}, True, False) for rows in (['.l..L.', 'l.lL.l', '.lLl..'], ['L..l.L.', '.Ll.lL.', 'l.lLl.l', '.dlLld.'], ['..L..', 'l.L.l', '.lLl.'])]
for i in range(720):      # 枯草：一叢一叢，路上和水裡不長
    c, r = _rg.uniform(-1.5, CW + 1.5), _rg.uniform(RN - 1.5, RH + 1.5)
    if float(HT(c, r)) > 5 and min(pdist(c, r, p) for p in ALLP) > 0.45 + 0.45 * (pdist(c, r, HIGHWAY) < 1) and np.hypot(c - 6.3, (r + 2.5) * 1.3) > 1.4 and np.hypot(c - 8.6, (r - 15.3) * 1.3) > 2.0 and np.hypot(c - J[0], r - J[1]) > 1.6: put_at(sway(DRY[i % 3], 1.0, i * 0.7, 2), c, r, flip=i % 2 == 0)
for i, t in enumerate(np.linspace(0.08, 0.92, 15)):      # 溪兩岸的蘆葦、露出水面的石頭
    j = t * (len(STREAM) - 1); a = STREAM[int(j)]; b = STREAM[int(j) + 1]; cc = a[0] + (b[0] - a[0]) * (j % 1); rr = a[1] + (b[1] - a[1]) * (j % 1); o = 1.0 if i % 2 else -1.0
    if np.hypot(cc - 20.9, rr - 17.9) > 2.0: reeds(cc + o * 0.2, rr + o * 0.95, 4 + i % 3, 0.4, i, hz(cc + o * 0.2, rr + o * 0.95))
    if i % 3 == 0: sprite(ROCK[i % 3], cc + 0.2, rr + 0.1, WL, flip=i % 2 == 0)

# ---------- 斷路幫窩（duanluwo，隱藏地點）：幾間木屋圍著一面獨眼旗。只有 OPEN=duanluwo 才蓋；底圖上這裡是一塊空地。DENB＝蓋出來以後佔掉的地方（給遊戲扣可走格） ----------
DZ = 28; DLIGHTS = []; DROOFS = []; DENB = [(21.2, 23.9, -5.9, -4.3), (19.5, 20.9, -4.4, -3.1), (24.5, 26.0, -4.2, -3.0), (22.9, 23.1, -3.1, -2.9)]      # 幫主屋、西邊的小屋、貨棚、旗杆
if OPEN:
    PST = (hx('#9a8a66'), hx('#6a5c40'), hx('#3a3020'))
    DROOFS.append(stilt_house(21.2, 23.9, -5.9, -4.3, z=DZ, wh=40, door=0.5, wz=-(DZ - 3))['roofs'])      # 幫主屋（duanluwo_0）：門朝南，對著旗
    ws = planks(int(1.4 * 32), 32, WOOD_D, 7, True, None, 2); we = planks(int(1.3 * 32), 32, WOOD_E, 7, True, None, 4); rect(we, 13, 6, 29, 32, '#17110d')      # 西邊的小屋：門朝東
    box(19.5, 20.9, -4.4, -3.1, DZ - 3, DZ + 32, hx('#3a3020'), ws, we); DROOFS.append(gable_roof(19.5, 20.9, -4.4, -3.1, DZ + 32, 'thatch', k=18, ns=True)['roofs'])
    for cc, rr in ((24.5, -4.2), (25.9, -4.2), (24.5, -3.1), (25.9, -3.1)): box(cc, cc + 0.1, rr, rr + 0.1, DZ - 3, DZ + 34, *PST)      # 貨棚：四根柱子一片草頂，底下堆著劫來的貨
    def thatch_top(c, r): k = hsh(c // 3, r // 9) % 5; return np.where(((r % 9 < 1) | (k == 0))[..., None], hx('#74663f'), np.where((k == 1)[..., None], hx('#b0a078'), hx('#9a8a66')))
    fr = img(64, 7, '#8a7a52'); rect(fr, 0, 0, 64, 1, '#b0a078'); box(24.3, 26.2, -4.4, -2.85, DZ + 34, DZ + 41, thatch_top, fr, fr * 0.72, shadow=False)
    crate(24.7, -3.95, 0.6, 16, DZ, 1); crate(25.35, -3.8, 0.5, 12, DZ, 2); put_at(SACK, 25.55, -3.3); put_at(SACK, 24.95, -3.25, flip=True)
    box(22.96, 23.04, -3.04, -2.96, DZ - 3, DZ + 80, hx('#8a5e3c'), hx('#7c5335'), hx('#523621'))      # 獨眼旗：黑底一隻白眼
    EYE = spr(['kKKKKKKKKKKKKKKk', 'KKKKKKKKKKKKKKKK', 'KKKKwwwwwwKKKKKK', 'KKwwWWWWWWwwKKKK', 'KwWWWkkkWWWWwKKK', 'KwWWWkkkWWWWwKKK', 'KKwwWWWWWWwwKKKK', 'KKKKwwwwwwKKKKKK', 'KKKKKKKKKKKKKKK.', 'kKKKKKKKKKKKK...'], {'K': '#2a2622', 'k': '#1d1a16', 'w': '#bdb8aa', 'W': '#f4f0e6'}, True, False)
    sprite(sway(EYE, 1.4, 0, 2, True), 23.0, -3.0, DZ + 80 - EYE.shape[0] - 1, outline=True, dx=18, bias=1.0)
    put_at(RING, 22.0, -2.75, dy=5); log(21.3, -2.35, hz(21.3, -2.35)); log(21.55, -2.15, hz(21.55, -2.15), True)      # 院子裡一圈熄掉的火塘、幾段柴
    DL = sprite(LANTERN, 23.25, -4.28, DZ + 20, outline=True, bias=2.0)      # 幫主屋門邊一盞燈：天暗了才點
    if TIME != 'day': EMIS.add(DL); DLIGHTS.append((23.1, -3.9, DZ + 30, (1.0, 0.8, 0.45), 5.0, 1.5))
    for c0, c1, r0, r1 in DENB: BOXES.append((c0, c1, r0, r1, DZ + 40))

# ---------- 動線：從灰窯鎮那一頭進來，每個站位都要走得到。地圖外面、太陡的坡（岩面）、水深的地方走不過 ----------
def blocked(c, r):
    h = HT(c, r); e = 0.12; sl = np.hypot(HT(c + e, r) - HT(c - e, r), HT(c, r + e) - HT(c, r - e)) / (2 * e * 32)
    return (sl > 0.8) | (h < WL - 3.5) | (c < 0.1) | (c > CW - 0.1) | (r < RN + 0.1) | (r > RH - 0.1)
walk_check(T['往灰窯鎮'], T, blockf=blocked)
for k, (c, r) in T.items(): assert WALK[0][int((r - WORLD[1]) * 8), int((c - WORLD[0]) * 8)], k + ' 不在可走格上'
WARM = (1.0, 0.8, 0.45); LAMPS = [(7.45, 15.65)]
render([(7.75, 15.55, LZ + 30, WARM, 5.5, 1.7), (12.2, 9.55, SZ + 14, (1.0, 0.55, 0.3), 2.2, 0.8)] + DLIGHTS, roofs=[RF['roofs']] + DROOFS, bounds=(-1, CW + 1, RN - 1, RH + 1))

# ---------- 自我檢查：每個站位站一個人（40×58 px）至少露出六成；每個採集點的資源在圖上看得到 ----------
def seen(c, r):
    z0 = hz(c, r); x, y = scr(c, r, z0); n = v = 0
    for j in range(58):
        for i in range(-20, 20):
            if 0 <= y - j < H and 0 <= x + i < W: n += 1; v += zb[y - j, x + i] <= (c + r) * 16 + z0 + j + 3
    return v / float(n) if n > 1600 else None      # 不在這個鏡頭裡的不算
BAD = ['%s 只露出 %d%%' % (k, seen(*p) * 100) for k, p in T.items() if seen(*p) is not None and seen(*p) < 0.6]
for name, kind, (c, r), st, left in NODES:
    x, y = scr(c, r, hz(c, r))
    if 40 < x < W - 40 and 100 < y < H - 10 and left and STYLE != 'bare' and (oid[y - 96:y + 8, x - 30:x + 30] == MID).sum() < 12: BAD.append(name + ' 的資源被擋住')
assert not BAD, '被擋住：' + '、'.join(BAD)
print('checked', V, TIME, '站位 %d 個都走得到、看得到' % len(T))
if os.environ.get('WALKDBG') == '1':      # 把可走格塗綠、站位標紅點，用眼睛看動線
    im = np.asarray(Image.open(OUT).convert('RGB')).astype(np.float32); z_ = (zb - YP) / 2.0; cw = (XP + 2 * (YP + z_)) / float(U); rw = (2 * (YP + z_) - XP) / float(U)
    wk = WALK[0][np.clip(((rw - WALK[3]) * 8).astype(int), 0, WALK[0].shape[0] - 1), np.clip(((cw - WALK[2]) * 8).astype(int), 0, WALK[0].shape[1] - 1)] & (fk == 1); im[wk] = im[wk] * 0.55 + np.array([50, 210, 90], np.float32) * 0.45
    for c, r in T.values(): x, y = scr(c, r, hz(c, r)); im[max(0, y - 3):y + 3, max(0, x - 3):x + 3] = (255, 40, 40)
    Image.fromarray(im.astype(np.uint8)).save(OUT)

if EXP and OPEN:      # 斷路幫窩的疊圖：只留跟底圖不一樣的像素（其餘透明），疊在底圖上就是「窩出現了」；做法同 town.py 的早市
    dx, dy = FCAM[0] - CAM[0], FCAM[1] - CAM[1]; cut = lambda a: a[dy:dy + H, dx:dx + W]; dep = np.where(zb < -1e8, 0, np.clip((zb + 512) * 16, 1, 65535)).astype(np.uint16)
    def edge(m): m[:3] = m[-3:] = False; m[:, :3] = m[:, -3:] = False; return m      # 畫布最外圈的描邊和整張圖不一樣，不要
    v = np.asarray(Image.open(OUT).convert('RGB')).astype(int); b = cut(np.asarray(Image.open('%s/img/iso/chakou_%s.png' % (EXP, TIME)).convert('RGB')).astype(int)); assert b.shape == v.shape, '疊圖超出底圖'; m = edge(np.abs(v - b).sum(2) > 0)
    Image.fromarray(np.dstack([v * m[..., None], m * 255]).astype(np.uint8), 'RGBA').save('%s/img/iso/chakou_in_duanluwo_%s.png' % (EXP, TIME), optimize=True)
    ring = m[3:7].sum() + m[-7:-3].sum() + m[:, 3:7].sum() + m[:, -7:-3].sum(); print('in duanluwo', TIME, '不一樣的像素', int(m.sum()), '佔 %.1f%%' % (m.mean() * 100), '貼著畫布邊的', int(ring))
    if TIME == 'day':
        bd = cut(np.asarray(Image.open(EXP + '/img/iso/chakou_depth.png').convert('RGB')).astype(np.uint16)); md = edge(dep != (bd[..., 0] << 8 | bd[..., 1]))
        Image.fromarray(np.dstack([dep >> 8, dep & 255, md * 255]).astype(np.uint8)).save(EXP + '/img/iso/chakou_in_duanluwo_depth.png', optimize=True)
    print('exported duanluwo', TIME)
elif EXP:      # 輸出遊戲用的檔（格式比照 town.py：底圖三個時段、深度圖、js 資料）
    import base64, json
    assert V == 'all' and (W, H) == (FW, FH), 'EXPORT 只能配 VIEW=all'; os.makedirs(EXP + '/img/iso', exist_ok=True)
    Image.open(OUT).convert('RGB').save('%s/img/iso/chakou_%s.png' % (EXP, TIME), optimize=True)
    if TIME == 'day':
        d = np.where(zb < -1e8, 0, np.clip((zb + 512) * 16, 1, 65535)).astype(np.uint16)      # 深度＝(c+r)×16＋z（px），加 512 再乘 16：R 高位、G 低位
        Image.fromarray(np.dstack([d >> 8, d & 255, np.zeros_like(d)]).astype(np.uint8)).save(EXP + '/img/iso/chakou_depth.png', optimize=True)
        g = WALK[0]; HS = 4; gr, gc = np.mgrid[0:int(WORLD[3]) * HS, 0:int(WORLD[2]) * HS]; cc = (gc + 0.5) / HS + WORLD[0]; rr = (gr + 0.5) / HS + WORLD[1]; hh = HT(cc, rr); hh = np.clip(np.round(np.where(WET(cc, rr, hh), WL, hh)) + 64, 0, 255).astype(np.uint8)
        Jd = dict(w=W, h=H, ox=FCAM[0], oy=FCAM[1], tz=0, te=0, steps=[], doors={}, pts=T, ids=IDS, lamps=[list(p) for p in LAMPS], inside={'duanluwo': [FCAM[0] - cam_in()[0], FCAM[1] - cam_in()[1], INW, INH]},
                  over={'duanluwo': dict(block=[[round(c0 - 0.3, 2), round(c1 + 0.3, 2), round(r0 - 0.3, 2), round(r1 + 0.3, 2)] for c0, c1, r0, r1 in DENB], pts=['幫主屋門口', '斷路幫窩空地', '斷路幫窩路口'], lamps=[[23.25, -4.2]])},
                  gather=[dict(name=n, id=i, kind=k, at=p, max=m) for n, k, p, s, m, i in GATHER], walk=dict(c0=WORLD[0], r0=WORLD[1], hs=WALK[1], w=g.shape[1], h=g.shape[0], bits=base64.b64encode(np.packbits(g).tobytes()).decode()),
                  hgt=dict(c0=WORLD[0], r0=WORLD[1], hs=HS, w=hh.shape[1], h=hh.shape[0], bias=64, bytes=base64.b64encode(hh.tobytes()).decode()))
        open(EXP + '/js/iso_chakou.js', 'w').write("/* 產生檔，不要手改：EXPORT=<repo 根目錄> VIEW=all python3 .claude/skills/shanhai-iso-scene/scripts/drafts/chakou.py day（格式比照 js/iso_huiyao.js，SPEC-ART4 第 1 節）。\n * 野徑岔口斜視角場景的原點、可走格（每格 1/%d 格，bits 是逐列打包的位元）、站位 pts（格座標 [c, r]）、ids（站位對到遊戲資料的哪一筆）、gather（採集點畫在哪、畫了幾份）。\n * 分地點併在同一張圖上：ids 裡 gd21／yj02／heitan／duanluwo 是那個分地點的空地，xxx_0 是它的建築門口或攤前。斷路幫窩是隱藏地點：底圖上沒有它，探到以後把 img/iso/chakou_in_duanluwo_<時段>.png 疊在 inside.duanluwo＝[x, y, 寬, 高]（做法同灰窯鎮的早市；…_depth.png 的 B＝255 才算數），\n * 並把 over.duanluwo.block＝[[c0, c1, r0, r1]…] 這幾塊從可走格扣掉；over.duanluwo.pts 是窩出現以後才有意義的站位。座標 r 有負的（地圖往北加大了八格），可走格和 hgt 的 r0 是 -12。\n * 這張圖的地面不是平的：hgt 是地面高度（每格 1/%d 格、逐列、一格一個位元組，值減 bias＝高度 px）；人站在 (c, r) 時，畫面 y 要再減掉那一格的高度，深度要加上它。tz、te、steps 用不到（都是 0）。 */\n'use strict';\n(window.SHL_ISO_DATA = window.SHL_ISO_DATA || {}).chakou = %s;\n" % (WALK[1], HS, json.dumps(Jd, ensure_ascii=False)))
    print('exported', TIME)
