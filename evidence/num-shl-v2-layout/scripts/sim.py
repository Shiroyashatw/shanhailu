#!/usr/bin/env python3
"""num-shl-v2-layout：灰窯城鎮 v2（80×96）距離／吹哨／到達／一屏人數驗算。
用法：python3 scripts/sim.py   （在 evidence/num-shl-v2-layout/ 下執行；輸出 csv/ 與 out/results.json）
只用標準庫＋numpy。所有亂數用固定種子（見 SEEDS）。"""
import heapq, json, math, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.dirname(HERE)
OCC = open(os.path.join(BASE, 'input/occupancy.txt')).read().split('\n')[:96]
HGT = open(os.path.join(BASE, 'input/heightmap.txt')).read().split('\n')[:96]
W, H = 80, 96
assert len(OCC) == H and all(len(x) == W for x in OCC) and len(HGT) == H and all(len(x) == W for x in HGT)
os.makedirs(os.path.join(BASE, 'csv'), exist_ok=True)
os.makedirs(os.path.join(BASE, 'out'), exist_ok=True)

SQ2 = math.sqrt(2)
def walk(c, r): return 0 <= c < W and 0 <= r < H and OCC[r][c] in '.st'
def hok(a, b):   # 高度規則：同級，或任一格是石階 s
    ha, hb = HGT[a[1]][a[0]], HGT[b[1]][b[0]]
    return ha == hb or ha == 's' or hb == 's'
def step_ok(a, b): return walk(*a) and walk(*b) and hok(a, b)

ORTH = [(1, 0), (-1, 0), (0, 1), (0, -1)]
DIAG = [(1, 1), (1, -1), (-1, 1), (-1, -1)]
def nbrs(p, eight):
    c, r = p
    for dc, dr in ORTH:
        q = (c + dc, r + dr)
        if step_ok(p, q): yield q, 1.0
    if eight:
        for dc, dr in DIAG:
            q, o1, o2 = (c + dc, r + dr), (c + dc, r), (c, r + dr)
            # 不切牆角：兩個正交鄰格都可走且各段過高度規則；對角兩端也要過高度規則
            if step_ok(p, q) and step_ok(p, o1) and step_ok(o1, q) and step_ok(p, o2) and step_ok(o2, q):
                yield q, SQ2

NB8 = {}; NB4 = {}
for r in range(H):
    for c in range(W):
        if walk(c, r):
            NB8[(c, r)] = list(nbrs((c, r), True)); NB4[(c, r)] = list(nbrs((c, r), False))

# 自檢：(4,23)→(5,22) 兩端可走，但正交鄰格 (5,23) 是 A 牆角 → 不可斜走；(4,22)→(5,21) 可斜走
assert (5, 22) not in [q for q, _ in NB8[(4, 23)]] and (5, 21) in [q for q, _ in NB8[(4, 22)]]

def field(src, eight=True):
    """Dijkstra（8 向不切角，等同無啟發式 A*）或 BFS（4 向）；src 可為多源。回傳 dict 距離。"""
    nb = NB8 if eight else NB4
    srcs = src if isinstance(src, list) else [src]
    d = {s: 0.0 for s in srcs}; pq = [(0.0, s) for s in srcs]
    while pq:
        dv, p = heapq.heappop(pq)
        if dv > d[p] + 1e-12: continue
        for q, w in nb[p]:
            nd = dv + w
            if nd < d.get(q, 1e18) - 1e-12: d[q] = nd; heapq.heappush(pq, (nd, q))
    return d

def path_to(fd, start, eight=True):
    """沿目標的距離場下降，取得 start→目標 的格序（同長時依 ORTH、DIAG 固定順序取第一個）。"""
    nb = NB8 if eight else NB4
    p, out = start, [start]
    while fd[p] > 1e-9:
        p = min(nb[p], key=lambda qw: fd.get(qw[0], 1e18) + qw[1])[0]; out.append(p)
    return out

# ---------------- 座標 ----------------
GATE, SPAWN = (39, 73), (72, 86)
TOLL1, TOLL2, EAST = (67, 84), (73, 84), (65, 48)
TBAR = [(74, 85), (74, 86), (74, 87)]
DOORS = [('天星 hy_market', (10, 31)), ('鎮衙 hy_board', (28, 31)), ('民宅 H2', (49, 31)), ('老窯客棧 hy_inn', (69, 31)),
         ('窯神廟', (13, 41)), ('救苦棚', (13, 49)), ('回春藥鋪 hy_apoth', (32, 48)), ('民宅 H4', (49, 52)),
         ('石記鐵鋪 hy_smith', (69, 48)), ('民宅 H1', (15, 61)), ('民宅 H3', (34, 61)), ('皮匠鋪 hy_leather', (56, 61)), ('民宅 H6', (74, 61))]
DN = [d[0] for d in DOORS]; DP = [d[1] for d in DOORS]
IDX = {n.split()[0]: i for i, n in enumerate(DN)}
STALLS = [('P1', (44, 38)), ('P2', (45, 42)), ('P3', (36, 43)), ('P4', (42, 70)), ('P5', (56, 36))]
MINER = (32, 42)
for nm, p in DOORS + STALLS + [('gate', GATE), ('spawn', SPAWN), ('toll1', TOLL1), ('toll2', TOLL2), ('east', EAST), ('miner', MINER)] + [('t', t) for t in TBAR]:
    assert walk(*p), ('不可走', nm, p)

V_PLAYER, V_CHASE, V_PATROL, V_WALK = 4.55, 5.0, 0.92, 0.75
SEC_PER_GMIN = {6: 1.2, 8: 1.6, 12: 2.4}
COUNTER_SEC = {i: 0.65 for i in range(len(DOORS))}   # TA 推估：門牆 0.4＋縱深 0.25 秒
COUNTER_SEC[IDX['石記鐵鋪']] = 7 / V_CHASE          # 鐵鋪實排 7 格
OUT = {}

# ---------------- 1. 距離 ----------------
F8 = {p: field(p, True) for p in DP + [GATE, SPAWN]}
F4 = {p: field(p, False) for p in DP + [GATE, SPAWN]}
FT8, FT4 = field(list(TBAR), True), field(list(TBAR), False)

ta4 = {'石記鐵鋪': 55, '回春藥鋪': 32, '老窯客棧': 72, '鎮衙': 53, '天星': 71, '皮匠鋪': 29}
chk = []
for k, v in ta4.items():
    p = DP[IDX[k]]; chk.append({'to': k, 'ta_4dir': v, 'bfs_4dir': F4[GATE][p], 'astar_8dir': round(F8[GATE][p], 3)})
chk.append({'to': '稅卡橫木(任一 t)', 'ta_4dir': 46, 'bfs_4dir': FT4[GATE], 'astar_8dir': round(FT8[GATE], 3)})
OUT['ta_check'] = chk

v4 = [('gate_start', GATE), ('石記鐵鋪', DP[IDX['石記鐵鋪']]), ('回春藥鋪', DP[IDX['回春藥鋪']]), ('老窯客棧', DP[IDX['老窯客棧']]), ('鎮衙', DP[IDX['鎮衙']]), ('gate_start', GATE)]
hand8 = [42.1, 40.3, 44.0, 41, 46.6]
segs = []
for i in range(5):
    a, b = v4[i][1], v4[i + 1][1]
    fa8 = F8[a] if a in F8 else field(a); fa4 = F4[a] if a in F4 else field(a, False)
    segs.append({'seg': f'{v4[i][0]}→{v4[i+1][0]}', 'cells_8dir': round(fa8[b], 3), 'hand_8dir': hand8[i], 'cells_4dir': fa4[b]})
tot8 = sum(s['cells_8dir'] for s in segs); tot4 = sum(s['cells_4dir'] for s in segs)
sec8 = tot8 / V_PLAYER
OUT['v4'] = {'segs': segs, 'total_8dir': round(tot8, 3), 'hand_total_8dir': 214.0, 'total_4dir': tot4, 'hand_total_4dir': 248,
             'sec_8dir': round(sec8, 2), 'sec_4dir': round(tot4 / V_PLAYER, 2),
             'gmin_8dir': {R: round(sec8 / s, 2) for R, s in SEC_PER_GMIN.items()},
             'gmin_4dir': {R: round(tot4 / V_PLAYER / s, 2) for R, s in SEC_PER_GMIN.items()}}

fs = field((1, 34)); fs4 = field((1, 34), False)
OUT['main_street'] = {'cells_8dir': fs[(78, 34)], 'cells_4dir': fs4[(78, 34)], 'sec': round(fs[(78, 34)] / V_PLAYER, 2)}

esc = []
for n, p in DOORS:
    c8 = FT8[p]; s = c8 / V_PLAYER
    esc.append({'door': n, 'cells_8dir': round(c8, 2), 'cells_4dir': FT4[p], 'player_sec': round(s, 2), 'lead_cells': round(s * (V_CHASE - V_PLAYER), 2)})
OUT['escape'] = esc

with open(os.path.join(BASE, 'csv/door_pairs_8dir.csv'), 'w') as f:
    f.write('from\\to,' + ','.join(DN) + '\n')
    for n, p in DOORS: f.write(n + ',' + ','.join(f'{F8[p][q]:.2f}' for q in DP) + '\n')
with open(os.path.join(BASE, 'csv/door_pairs_4dir.csv'), 'w') as f:
    f.write('from\\to,' + ','.join(DN) + '\n')
    for n, p in DOORS: f.write(n + ',' + ','.join(f'{F4[p][q]}' for q in DP) + '\n')
with open(os.path.join(BASE, 'csv/escape.csv'), 'w') as f:
    f.write('door,cells_8dir,cells_4dir,player_sec,lead_cells\n')
    for e in esc: f.write(f"{e['door']},{e['cells_8dir']},{e['cells_4dir']},{e['player_sec']},{e['lead_cells']}\n")

GBAND = (2, 33, 76, 93)
def in_gband(p): return GBAND[0] <= p[0] <= GBAND[1] and GBAND[2] <= p[1] <= GBAND[3]
ped = []
for n, p in STALLS:
    a, b = F8[SPAWN][p], F8[GATE][p]
    ped.append({'stall': n, 'at': p, 'in_gather_band': in_gband(p), 'spawn_cells': round(a, 2), 'spawn_cells_4dir': F4[SPAWN][p], 'spawn_sec': round(a / V_WALK, 1), 'spawn_gmin_R8': round(a / V_WALK / 1.6, 1),
                'gate_cells': round(b, 2), 'gate_cells_4dir': F4[GATE][p], 'gate_sec': round(b / V_WALK, 1), 'gate_gmin_R8': round(b / V_WALK / 1.6, 1)})
OUT['peddlers'] = ped

# ---------------- 巡邏圈 ----------------
S0N = {'c': (39, 34), 'l2': (59, 34), 'in': (66, 32), 'a': (39, 54), 'g': (39, 69), 'l1': (18, 34), 'mk': (13, 32)}
S0_LOOP = ['c', 'l2', 'in', 'l2', 'c', 'a', 'g', 'a', 'c', 'l1', 'mk', 'l1', 'c']
BN = {'w34': (18, 34), 'e34': (59, 34), 'e55': (59, 55), 'm55': (39, 55), 'w55': (18, 55), 'mk': (13, 32), 'in': (66, 32), 'g': (39, 69)}
B_LOOP = ['w34', 'mk', 'w34', 'e34', 'in', 'e34', 'e55', 'm55', 'g', 'm55', 'w55', 'w34']   # 環＋三條來回支線的一筆畫走法
FIELD_CACHE = {}
def fc(p, eight=True):
    k = (p, eight)
    if k not in FIELD_CACHE: FIELD_CACHE[k] = field(p, eight)
    return FIELD_CACHE[k]

def build_loop(nodes, seq):
    """回傳 legs：[('walk', pts ndarray, cum ndarray)] 或 ('stop', name)；並報 8 向／4 向圈長。"""
    legs, L8, L4 = [], 0.0, 0
    for i in range(len(seq) - 1):
        a, b = nodes[seq[i]], nodes[seq[i + 1]]
        pts = path_to(fc(b), a)
        P = np.array(pts, float); seg = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
        legs.append(('walk', P, seg)); L8 += seg[-1]; L4 += fc(b, False)[a]
        if seq[i + 1] in ('g', 'in', 'mk'): legs.append(('stop', seq[i + 1], b))
    for _, p in nodes.items():
        assert not in_gband(p)
    return legs, L8, L4

LOOPS = {'S0': build_loop(S0N, S0_LOOP), 'B': build_loop(BN, B_LOOP)}
OUT['loops'] = {k: {'len_8dir': round(v[1], 2), 'len_4dir': v[2]} for k, v in LOOPS.items()}
for k, v in LOOPS.items():
    for leg in v[0]:
        if leg[0] == 'walk': assert not any(in_gband(tuple(map(int, q))) for q in leg[1]), '巡邏穿過採集帶'

def dwell_fn(model):
    """回傳 stop 名 → (rng → 秒)。repo 現行：1500＋r×1500 ms（PR #58 stage3d_folk.js:118）。"""
    rep = lambda rng: 1.5 + 1.5 * rng.random()
    if model == 'repo': return {'g': rep, 'in': rep, 'mk': rep}
    if model == 'zero': return {'g': lambda r: 0.0, 'in': lambda r: 0.0, 'mk': lambda r: 0.0}
    if model == 'B': return {'g': rep, 'in': lambda r: 10.0, 'mk': rep}
    if model == 'Bmean': return {'g': lambda r: 2.25, 'in': lambda r: 10.0, 'mk': lambda r: 2.25}
    if model == 'repomean': return {'g': lambda r: 2.25, 'in': lambda r: 2.25, 'mk': lambda r: 2.25}

class Timeline:
    """把多圈（每圈停留各自抽）接成一條長時間線，可查任意時刻位置。"""
    def __init__(self, loop, dwell, rng, nloops):
        T, X, Y = [0.0], [], []
        legs = loop[0]
        first = legs[0][1][0]; X.append(first[0]); Y.append(first[1])
        t = 0.0
        for _ in range(nloops):
            for leg in legs:
                if leg[0] == 'walk':
                    P, cum = leg[1], leg[2]
                    for j in range(1, len(P)):
                        t += (cum[j] - cum[j - 1]) / V_PATROL; T.append(t); X.append(P[j][0]); Y.append(P[j][1])
                else:
                    t += dwell[leg[1]](rng); T.append(t); X.append(leg[2][0]); Y.append(leg[2][1])
        self.T, self.X, self.Y = np.array(T), np.array(X, float), np.array(Y, float)
        self.period = t / nloops
    def at(self, t):
        return np.interp(t, self.T, self.X), np.interp(t, self.T, self.Y)

# 守衛距離場（到 13 門，8 向），陣列化
DIST8 = np.full((len(DP), H, W), np.inf)
for i, p in enumerate(DP):
    for (c, r), v in F8[p].items(): DIST8[i, r, c] = v
DPA = np.array(DP, float)

def static_guards(plan, period):
    if period != 'day': return []
    return [TOLL1, TOLL2] if plan in ('S0', 'B') else [TOLL1, EAST]

def sample_patrols(plan, phase, dwell_model, n, rng):
    loop = LOOPS['S0' if plan in ('S0', 'A') else 'B']
    tls = [Timeline(loop, dwell_fn(dwell_model), rng, 400) for _ in range(2)]
    span = tls[0].T[-1]
    t1 = rng.uniform(0, span - 400, n)   # 留尾巴給相差半圈的那位
    if phase == 'indep':
        t2 = rng.uniform(0, span - 400, n)
    else:   # 相差半圈：同一條時間線往後半個平均圈
        t2 = t1 + tls[0].period / 2; tls[1] = tls[0]
    return [tls[0].at(t1), tls[1].at(t2)], tls[0].period

N_SAMP = 4000
SEEDS = {'whistle': 20261203, 'crowd': list(range(1, 11))}
def guard_eval(plan, period, phase, dwell_model, seed):
    rng = np.random.default_rng(seed)
    pats, per = sample_patrols(plan, phase, dwell_model, N_SAMP, rng)
    gx = [p[0] for p in pats] + [np.full(N_SAMP, float(s[0])) for s in static_guards(plan, period)]
    gy = [p[1] for p in pats] + [np.full(N_SAMP, float(s[1])) for s in static_guards(plan, period)]
    GX, GY = np.array(gx), np.array(gy)                    # (守衛, 樣本)
    dx = GX[None] - DPA[:, 0, None, None]; dy = GY[None] - DPA[:, 1, None, None]
    heard = (np.hypot(dx, dy) <= 18.0)                     # (門, 守衛, 樣本)
    P = heard.any(axis=1).mean(axis=1)
    ci, ri = np.rint(GX).astype(int), np.rint(GY).astype(int)
    pd = DIST8[:, ri, ci]                                  # (門, 守衛, 樣本)
    assert np.isfinite(pd).all()
    door_t = 1.5 + pd.min(axis=1) / V_CHASE                # 最先到的在班守衛（不論是否聽到）
    pdh = np.where(heard, pd, np.inf); door_th = 1.5 + pdh.min(axis=1) / V_CHASE
    res = []
    for i in range(len(DP)):
        ct = door_t[i] + COUNTER_SEC[i]
        hh = door_th[i][np.isfinite(door_th[i])]
        res.append({'door': DN[i], 'P': float(P[i]), 'cap': 0.063 + 0.145 * float(P[i]),
                    'door_p10': float(np.percentile(door_t[i], 10)), 'door_med': float(np.median(door_t[i])), 'door_p90': float(np.percentile(door_t[i], 90)),
                    'ctr_p10': float(np.percentile(ct, 10)), 'ctr_med': float(np.median(ct)), 'ctr_p90': float(np.percentile(ct, 90)),
                    'heard_door_med': float(np.median(hh)) if len(hh) else None})
    return res, per

PLANS, PERIODS = ['S0', 'A', 'B', 'C'], ['day', 'dusk', 'night']
WH = {}
for plan in PLANS:
    dm = 'repo' if plan in ('S0', 'A') else 'B'
    for period in PERIODS:
        for phase in ('indep', 'half'):
            WH[(plan, period, phase, dm)] = guard_eval(plan, period, phase, dm if phase == 'indep' else dm + 'mean' if dm == 'B' else 'repomean', SEEDS['whistle'])
    for period in PERIODS:   # 數值設計師手算條件：停留 0
        if plan in ('S0', 'A'): WH[(plan, period, 'indep', 'zero')] = guard_eval(plan, period, 'indep', 'zero', SEEDS['whistle'])
OUT['patrol_period_sec'] = {f'{k[0]}/{k[3]}/{k[2]}': round(v[1], 1) for k, v in WH.items() if k[1] == 'day'}
with open(os.path.join(BASE, 'csv/whistle_arrival.csv'), 'w') as f:
    f.write('plan,period,phase,dwell,door,P_hear,wanted_cap,door_p10,door_med,door_p90,counter_p10,counter_med,counter_p90,heard_only_door_med\n')
    for k, (res, _) in WH.items():
        for r in res:
            f.write(f"{k[0]},{k[1]},{k[2]},{k[3]},{r['door']},{r['P']:.4f},{r['cap']:.4f},{r['door_p10']:.2f},{r['door_med']:.2f},{r['door_p90']:.2f},{r['ctr_p10']:.2f},{r['ctr_med']:.2f},{r['ctr_p90']:.2f},{'' if r['heard_door_med'] is None else round(r['heard_door_med'], 2)}\n")
OUT['whistle'] = {'|'.join(k): v[0] for k, v in WH.items()}

# ---------------- 4. 一屏人數 ----------------
HALF_A, HALF_B = 8.8, 5.745 / 0.5         # 螢幕右軸 8.8 單位；視線軸地面 11.49 單位（俯角 30°）
U = 1 / SQ2                                # 1 格（沿格軸）在兩個螢幕軸上的分量（單位）
CLAMP = ((6.35, 73.65), (6.35, 89.65))
B1 = [(c, r) for r in range(15, 73) for c in range(W) if walk(c, r)]
SLOPE = [(c, r) for r in range(0, 13) for c in range(W) if walk(c, r)]
PLAZA = [(c, r) for r in range(36, 44) for c in range(30, 49) if walk(c, r)]
SHOPDOORS = [DP[IDX[k]] for k in ('天星', '回春藥鋪', '石記鐵鋪', '皮匠鋪')]
EXPECT = {'day': dict(shop=1.5, kiln=7, res=6.05, kid=3.2, flo=4.5), 'dusk': dict(shop=1.0, kiln=3, res=5.5, kid=1.6, flo=2.5), 'night': dict(shop=0, kiln=0, res=0.88, kid=0, flo=0.5)}
DT, WARM, NSNAP = 6.0, 600.0, 1200
TS = WARM + DT * np.arange(NSNAP)

def walker_track(zone_wp, fields, rng, tend):
    i = rng.integers(len(zone_wp)); p = zone_wp[i]; T, X, Y = [0.0], [p[0]], [p[1]]; t = 0.0
    while t < tend:
        j = rng.integers(len(zone_wp))
        if j == i: continue
        pts = path_to(fields[j], p)
        for a, b in zip(pts, pts[1:]):
            t += math.hypot(b[0] - a[0], b[1] - a[1]) / V_WALK; T.append(t); X.append(b[0]); Y.append(b[1])
        i, p = j, zone_wp[j]
    T = np.array(T); return np.interp(TS, T, X), np.interp(TS, T, Y)

def sround(x, rng): return int(math.floor(x) + (rng.random() < x - math.floor(x)))

def count_view(ex, ey, isg, tc, tr, zoom, mode):
    """ex,ey：(人, 快照)；tc,tr：(快照,)。mode='asym'：下緣外擴 m 格、左右 1 格、上緣 0；'unif'：四邊 m 格。"""
    dc, dr = ex - tc[None], ey - tr[None]
    a, b = (dc - dr) * U, (dc + dr) * U
    m = np.where(isg, 8, 6)[:, None].astype(float)
    ha, hb = HALF_A * zoom, HALF_B * zoom
    if mode == 'asym':
        ok = (np.abs(a) <= ha + 1 * U) & (b >= -hb) & (b <= hb + m * U)
    else:
        ok = (np.abs(a) <= ha + m * U) & (np.abs(b) <= hb + m * U)
    return ok.sum(axis=0)

def clamp_t(p):
    return np.clip(p[:, 0], *CLAMP[0]), np.clip(p[:, 1], *CLAMP[1])

CROWD = {}; COMPS = {}
for seed in SEEDS['crowd']:
    rng = np.random.default_rng(1000 + seed)
    wpB = [B1[k] for k in rng.choice(len(B1), 160, replace=False)]
    wpS = [SLOPE[k] for k in rng.choice(len(SLOPE), 80, replace=False)]
    fB = [field(p) for p in wpB]; fS = [field(p) for p in wpS]
    pl_u = np.array([B1[k] for k in rng.integers(len(B1), size=NSNAP)], float)
    pl_p = np.array([PLAZA[k] for k in rng.integers(len(PLAZA), size=NSNAP)], float)
    for period in PERIODS:
        E = EXPECT[period]; xs, ys, gs = [], [], []
        def stat(p, g=False):
            xs.append(np.full(NSNAP, float(p[0]))); ys.append(np.full(NSNAP, float(p[1]))); gs.append(g)
        n = {k: sround(v, rng) for k, v in E.items()}
        for k in rng.choice(4, min(n['shop'], 4), replace=False): stat(SHOPDOORS[k])
        for k in rng.choice(5, min(n['flo'], 5), replace=False): stat(STALLS[k][1])
        for _ in range(n['kiln']): x, y = walker_track(wpS, fS, rng, TS[-1] + 1); xs.append(x); ys.append(y); gs.append(False)
        for _ in range(n['res'] + n['kid']): x, y = walker_track(wpB, fB, rng, TS[-1] + 1); xs.append(x); ys.append(y); gs.append(False)
        COMPS[(seed, period)] = dict(n, walkers_B1=n['res'] + n['kid'])
        base = (np.array(xs).reshape(-1, NSNAP), np.array(ys).reshape(-1, NSNAP), np.array(gs, bool))
        for plan in ('S0', 'C'):
            loop = LOOPS['S0' if plan == 'S0' else 'B']; dm = 'repo' if plan == 'S0' else 'B'
            gx, gy = [], []
            for _ in range(2):
                tl = Timeline(loop, dwell_fn(dm), rng, 80); off = rng.uniform(0, tl.T[-1] - TS[-1] - 1)
                x, y = tl.at(TS + off); gx.append(x); gy.append(y)
            for s in static_guards(plan, period): gx.append(np.full(NSNAP, float(s[0]))); gy.append(np.full(NSNAP, float(s[1])))
            ex = np.vstack([base[0]] + [np.array(gx)]); ey = np.vstack([base[1]] + [np.array(gy)])
            isg = np.r_[base[2], np.ones(len(gx), bool)]
            for pmode, pl in (('uniform', pl_u), ('plaza', pl_p)):
                tc, tr = clamp_t(pl)
                for zoom in (1.0, 1.25, 1.5):
                    for mode in ('asym', 'unif'):
                        N = count_view(ex, ey, isg, tc, tr, zoom, mode)
                        mi = count_view(np.full((1, NSNAP), float(MINER[0])), np.full((1, NSNAP), float(MINER[1])), np.array([False]), tc, tr, zoom, mode)
                        CROWD.setdefault((plan, period, pmode, zoom, mode), []).append((N, N + mi))

def summ(arrs):
    a = np.concatenate(arrs)
    return {'mean': round(float(a.mean()), 2), 'p95': float(np.percentile(a, 95)), 'max': int(a.max()), 'gt14': round(float((a > 14).mean()), 4), 'gt24': round(float((a > 24).mean()), 4), 'n': int(a.size)}
CR = {}
with open(os.path.join(BASE, 'csv/crowd.csv'), 'w') as f:
    f.write('plan,period,player,zoom,band,mean,p95,max,gt14,gt24,n,mean_with_miner,p95_with_miner,max_with_miner\n')
    for k, v in CROWD.items():
        s, sm = summ([x[0] for x in v]), summ([x[1] for x in v]); CR['|'.join(map(str, k))] = {'base': s, 'with_miner': sm}
        f.write(f"{k[0]},{k[1]},{k[2]},{k[3]},{k[4]},{s['mean']},{s['p95']},{s['max']},{s['gt14']},{s['gt24']},{s['n']},{sm['mean']},{sm['p95']},{sm['max']}\n")
OUT['crowd'] = CR
OUT['crowd_comps'] = {f'{k[0]}|{k[1]}': v for k, v in COMPS.items()}
OUT['walkable'] = {'all': len(NB8), 'B1_r15_72': len(B1), 'slope_r0_12': len(SLOPE), 'plaza': len(PLAZA)}
json.dump(OUT, open(os.path.join(BASE, 'out/results.json'), 'w'), ensure_ascii=False, indent=1, default=lambda o: o if not isinstance(o, np.generic) else o.item())
print('done')
