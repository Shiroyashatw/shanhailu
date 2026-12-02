# -*- coding: utf-8 -*-
"""石記鐵鋪 GD-05 室內排位（5×4）＋自檢：走得通、擋視測點、45° 遮擋、點擊框間距、三級光。
依據：NOTES.md:438-480（室內互動規則，UIUX 16:50）、:417-425（(b)(c)、門）、e3-slice-spec.md:282-299、art-refs-e3-stage1.md:131-263。
局部座標：i 往東 0..4（全域 c=31+i）、j 往南 0..3（r=21+j）；單位＝格；原點＝鐵鋪西北角（世界 x=9, z=3）。
"""
import json, math, os, itertools
OUT = os.path.join(os.path.dirname(__file__), '..')
C0, R0 = 31, 21; X0, Z0 = 9.0, 3.0          # 世界原點
T = 0.375; HT = T / 2                        # 牆厚，各吃 t/2
WALL = 2.61; CUT = 0.54
FULL, HALF = 1.2, 0.6                        # 擋視門檻（NOTES.md:463）
PX = 45.17; VPX = 39.12
def g(i, j): return (C0 + i, R0 + j)
def w(x, z): return (round(X0 + x, 4), round(Z0 + z, 4))
def block_class(h): return 'full' if h >= FULL else ('half' if h > HALF else 'none')
# ---------------- 家具（3D 零件；尺寸單位）
F = []
def part(pid, name, part_id, cells, box, h, facing, note='', walk=False):
    x0, z0, x1, z1 = box
    F.append(dict(id=pid, name=name, part=part_id, cells_local=cells, cells_grid=[g(*c) for c in cells],
                  box_local=dict(x0=x0, z0=z0, x1=x1, z1=z1), size=dict(w=round(x1 - x0, 3), d=round(z1 - z0, 3), h=h),
                  world_min=w(x0, z0), world_max=w(x1, z1), height=h, sight=block_class(h), walkable=walk,
                  facing=facing, rotY_deg={'S': 0, 'E': 90, 'N': 180, 'W': 270}[facing], note=note))
part('F', '爐（含風箱、煙罩）', 'forge_v1', [(0, 0)], (HT, HT, 1.0, 1.0), 2.61, 'S', '爐身 0.95 高，煙罩貼北牆、接到牆頂 2.61（AD A1）；火口朝南、東；掀頂後看到的室內鍛爐（戶外爐棚 (36,22) 另一座，UIUX U4）')
part('A', '砧', 'anvil_v1', [(1, 0)], (1.225, 0.325, 1.775, 0.675), 0.55, 'S', '木墩 0.35＋鐵砧 0.20')
part('M', '縱向貨架（靠北牆，貨朝東）', 'shelf_v1_3tier', [(2, 0), (2, 1)], (2.15, HT, 2.75, 2.00), 2.00, 'E', '3 層；層板頂 0.34／1.17／2.00；只有後柱')
part('W', '靠西牆貨架（貨朝東）', 'shelf_v1_2tier', [(0, 2), (0, 3)], (HT, 2.05, 0.7875, 4 - HT), 1.52, 'E', '2 層；層板頂 0.36／1.52（2026-12-02 由 1.34 加高，拉開 W1-a／W2 點擊框）；只有後柱；前兩排，掀頂擋到人或貨時淡到 0.32')
part('C', '櫃檯', 'counter_v1', [(4, 2)], (4.05, 2.15, 5 - HT, 2.85), 0.80, 'S', '櫃面 0.80；掌櫃在 (4,1) 櫃後')
part('Q', '淬火桶', 'bucket_v1', [(4, 0)], (4.223, 0.223, 4.777, 0.777), 0.50, 'S', '圓柱 r0.30（8 邊）')
FMAP = {c: f for f in F for c in [tuple(x) for x in f['cells_local']]}
# ---------------- 門、窗、人、燈
DOOR = dict(cell_local=(2, 3), cell_grid=g(2, 3), front_grid=g(2, 4), front_out_grid=g(2, 5), edge='S', span_x=(2.0, 3.0), hinge=(3.0, 4 - HT), hinge_side='E',
            clear_width=1.0, height=2.07, leaf_thick=0.06, states_deg=dict(closed=0, half=50, open=100), half_deg_status='50° 純畫面；AD 偏好 60°，UIUX 定（A2 待定）；判定固定規則縫 0.5（數值 N5）',
            texture_mirror_u=True, texture_note='樞軸在東側（AD A3 同意）→ 門片貼圖左右鏡像', leaf_cap_when_roof_lift=dict(material='wallcap', color='#aea48f', note='AD A4：掀頂時門片頂面沿用牆帽'), swing='向內、往東北擺（樞軸在東側門框；AD 原寫西側，改的原因：西側擺開會擋西牆貨架，見 conflicts）',
            slit_rule_crime=0.5, slit_visual_50deg=round(1 - math.cos(math.radians(50)) - 0.06 * math.sin(math.radians(50)), 3))
WINDOW = dict(edge='E', cell_local=(4, 3), cell_grid=g(4, 3), outside_grid=g(5, 3), size=(0.5, 0.38), center=(5 - HT, 1.10, 3.5), sight='half x0.6',
              note='草稿 NOTES.md:465「東牆窗」；AD A1（2026-12-02）同意保留東窗；煙罩在北牆（爐 F 的煙道貼北牆，煙帶佔位 #2e2218）')
NPC = [dict(id='np_shigan', role='掌櫃', cell_local=(4, 1), cell_grid=g(4, 1), facing_default='W', facing_alt='S', eye_h=1.55,
            note='「掛櫃」＝NOTES.md 的「掌櫃」（櫃檯後的店主）；預設面西看店，接客時面南'),
       dict(id='np_apprentice', role='學徒', cell_local=(0, 1), cell_grid=g(0, 1), facing_default='N', facing_alt='E', eye_h=1.45,
            note='爐旁；工作時面北對爐')]
LIGHTS = [dict(id='forge_fire', kind='爐火', pos_local=(0.55, 0.70, 0.75), radius_cells=2.0, lit=1.0, color_outer='#e0863a', color_core='#f2c46a',
               flicker='沿用火塘閃動，強度 ±8%、4–7 Hz（估）', on=dict(day=True, dusk=True, night_closed=True)),
          dict(id='counter_lamp', kind='櫃檯油燈', pos_local=(4.50, 1.00, 2.30), radius_cells=3.0, lit=1.0, color='#ffb060', on=dict(day=False, dusk=True, night_closed=False),
               note='半徑照 crime-formula 3 格；夜裡打烊熄燈，才看得到三級'),
          dict(id='window_east', kind='窗光', cells_local=[(4, 3)], lit=0.5, color_day='#bccbe0', color_night='#7a90c8'),
          dict(id='door_seam', kind='門縫光（門開或半開）', cells_local=[(2, 3)], lit=0.5, color='#ffb060', note='夜裡外面有燈 L14 (33.5,25.5)')]
# ---------------- 貨品（10 件；名稱照 data.js 石記庫存：短刃、錘、矛、盾、皮甲）
# 立牌貨品：直立面向鏡頭（只轉 rotation.y＝yaw，不後仰），高 24 px＝0.613 單位（39.12 px/單位）、寬 px/45.17
DIAG = math.hypot(31.94, 15.97)   # 地面上沿 x 或 z 一單位在螢幕上的長度 35.71 px（平放貼片用）
SRC_DIV = 3   # 低解析 RT：1 原圖 px＝1 低解析 px＝螢幕 3×3
GOODS_DEF = {'錘': dict(sprite_px=(15, 24), kind='billboard', note='錘頭朝上立放'), '短刃': dict(sprite_px=(9, 24), kind='billboard', note='插在小刀座上，刃朝上'),
             '盾': dict(sprite_px=(24, 24), kind='billboard', note='立靠'), '皮甲': dict(sprite_px=(24, 24), kind='billboard', note='套在矮衣架上'),
             '矛': dict(sprite_px=(60, 9), kind='decal_along_shelf', note='平放在層板前緣，沿架長方向（螢幕斜線）')}
TIERS = [0.34, 1.17, 2.00]        # M 架層板頂；層距 0.83（32.5 px）；淨高 0.74
TIERS_W = [0.36, 1.52]            # W 架 2 層：上層放矛（平放）。2026-12-02 上層 1.34→1.52、W1-a z 2.39→2.30：W1-a／W2 中心距 26.5→≥32（UIUX U11）。
                                  # 試過上下層對調：矛會被南牆切口（0.54）擋 14% 且點擊帶壓到皮甲 → 不採用
SHELF = {'M': dict(box=(2.15, HT, 2.75, 2.00), tiers=TIERS, h=2.00), 'W': dict(box=(HT, 2.05, 0.7875, 4 - HT), tiers=TIERS_W, h=TIERS_W[-1])}
# ---- 尺寸表與貨位覆寫（tools/relayout_goods.py 用）
SIZES_PATH = os.environ.get('SHL_GOODS_SIZES', os.path.join(OUT, 'interior', 'goods-sizes.json'))
SIZES = json.load(open(SIZES_PATH)) if os.path.exists(SIZES_PATH) else None
if SIZES:
    for _it, _v in SIZES['items'].items():
        GOODS_DEF.setdefault(_it, dict(kind=_v['kind'], note=''))
        GOODS_DEF[_it]['sprite_px'] = (_v['src'][0] * SRC_DIV, _v['src'][1] * SRC_DIV); GOODS_DEF[_it]['kind'] = _v['kind']; GOODS_DEF[_it]['size_status'] = _v.get('status', '')
OUT_JSON = os.environ.get('SHL_INTERIOR_OUT', os.path.join(OUT, 'interior', 'gd05-smith-interior.json'))
PLACE_PATH = os.environ.get('SHL_GOODS_PLACEMENT') or (os.path.join(OUT, 'interior', 'goods-placement.json') if os.path.exists(os.path.join(OUT, 'interior', 'goods-placement.json')) else None)
G = []
def good(gid, item, shelf, pos, pick, tier=None):
    d = GOODS_DEF[item]; wpx, hpx = d['sprite_px']
    G.append(dict(id=gid, item=item, on=shelf, tier=tier, anchor_local=pos, anchor_world=(round(X0 + pos[0], 3), round(pos[1], 3), round(Z0 + pos[2], 3)),
                  cell_local=(int(pos[0]), int(pos[2])), cell_grid=g(int(pos[0]), int(pos[2])), kind=d['kind'], sprite_px=(wpx, hpx),
                  sprite_lowres=(wpx // 3, hpx // 3), source_px=(round(wpx / SRC_DIV), round(hpx / SRC_DIV)), size_status=d.get('size_status', ''), art='架上小圖照 AD 尺寸表（mumi D 案已定）；另有 48×24 大圖走 UI 層', size_units=((round(wpx / PX, 3), round(hpx / VPX, 3)) if d['kind'] == 'billboard' else (round(wpx / DIAG, 3), round(hpx / DIAG, 3))), note=d['note'], pick_cells_local=pick, pick_cells_grid=[g(*p) for p in pick]))
MX = 2.75 - 0.06; WX = 0.7875 - 0.06          # 貨放在層板前緣，內縮 0.06（≤0.15）
for t, item in zip(range(3), ['錘', '短刃', '盾']):
    good('M%d-a' % (t + 1), item, 'M', (MX, TIERS[t], 0.55), [(3, 0), (3, 1)], t + 1)
    good('M%d-b' % (t + 1), item, 'M', (MX, TIERS[t], 1.60), [(3, 1), (3, 0), (3, 2)], t + 1)
good('W1-a', '皮甲', 'W', (WX, TIERS_W[0], 2.30), [(1, 2), (1, 1), (1, 3)], 1)
good('W1-b', '皮甲', 'W', (WX, TIERS_W[0], 3.40), [(1, 3), (1, 2)], 1)
good('W2', '矛', 'W', (WX, TIERS_W[1], 2.93), [(1, 2), (1, 3)], 2)
good('C1', '錘', 'C', (4.70, 0.80, 2.80), [(4, 3), (3, 2), (3, 3)])
if PLACE_PATH:                     # relayout_goods.py 產生的貨位（取代上面 10 件）
    G = []
    for _p in json.load(open(PLACE_PATH)):
        good(_p['id'], _p['item'], _p['on'], tuple(_p['pos']), [tuple(x) for x in _p['pick']], _p.get('tier'))
# ---------------- 投影（yaw 45、pitch 30、鏡頭在東南上方）
R = (math.sqrt(.5), 0, -math.sqrt(.5)); U = (-math.sqrt(.5) * .5, math.cos(math.radians(30)), -math.sqrt(.5) * .5)
TOCAM = (math.cos(math.radians(30)) * math.sqrt(.5), .5, math.cos(math.radians(30)) * math.sqrt(.5))
def dot(a, b): return sum(x * y for x, y in zip(a, b))
def scr(p): return (dot(p, R) * PX, -dot(p, U) * PX)     # 螢幕 px（y 往下）
# 遮擋體（AABB：x0,y0,z0,x1,y1,z1），掀頂狀態：北、西牆全高；南、東牆削到 0.54
def boxes(door_state='half'):
    B = []
    B.append(('wall_N', (-HT, 0, -HT, 5 + HT, WALL, HT))); B.append(('wall_W', (-HT, 0, -HT, HT, WALL, 4 + HT)))
    B.append(('wall_S_w', (-HT, 0, 4 - HT, 2.0, CUT, 4 + HT))); B.append(('wall_S_e', (3.0, 0, 4 - HT, 5 + HT, CUT, 4 + HT)))
    B.append(('wall_E', (5 - HT, 0, -HT, 5 + HT, CUT, 4 + HT)))
    B.append(('F_body', (HT, 0, HT, 1.0, 0.95, 1.0))); B.append(('F_hood', (HT, 1.6, HT, 1.0, WALL, 0.75)))
    B.append(('A', (1.225, 0, 0.325, 1.775, 0.55, 0.675)))
    for nm, sh in SHELF.items():
        x0, z0, x1, z1 = sh['box']
        B.append((nm + '_back', (x0, 0, z0, x0 + 0.06, sh['h'], z1)))
        B.append((nm + '_post0', (x0, 0, z0, x0 + 0.15, sh['h'], z0 + 0.06))); B.append((nm + '_post1', (x0, 0, z1 - 0.06, x0 + 0.15, sh['h'], z1)))
        for t in sh['tiers']: B.append((nm + '_board%.2f' % t, (x0, t - 0.09, z0, x1, t, z1)))
    B.append(('C', (4.05, 0, 2.15, 5 - HT, 0.80, 2.85))); B.append(('Q', (4.223, 0, 0.223, 4.777, 0.50, 0.777)))
    a = math.radians(DOOR['states_deg'][door_state]); hx, hz = DOOR['hinge']; ex, ez = hx - math.cos(a), hz - math.sin(a)
    B.append(('door_leaf', (min(hx, ex), 0, min(hz, ez), max(hx, ex) + (0.06 if door_state == 'closed' else 0), CUT, max(hz, ez) + (0.06 if door_state != 'open' else 0))))   # 掀頂時門片隨南牆削到 0.54
    return B
def ray_hit(p, box):
    tmin, tmax = 1e-4, 1e9
    for k in range(3):
        o, dv, lo, hi = p[k], TOCAM[k], box[k], box[k + 3]
        if abs(dv) < 1e-12:
            if o < lo or o > hi: return False
        else:
            t1, t2 = (lo - o) / dv, (hi - o) / dv
            if t1 > t2: t1, t2 = t2, t1
            tmin, tmax = max(tmin, t1), min(tmax, t2)
            if tmin > tmax: return False
    return True
def good_samples(gd):
    x, y, z = gd['anchor_local']; wu, hu = gd['size_units']; pts = []
    if gd['kind'] == 'decal_along_shelf':   # 平貼在層板前緣、沿 z 軸
        for a in [i / 6 - .5 for i in range(7)]:
            for b in (0.02, 0.06, 0.10): pts.append((x + 0.02, y + b, z + a * wu))
    else:
        for a in [i / 4 - .5 for i in range(5)]:
            for b in [0.05 + i / 4 * 0.9 for i in range(5)]:
                pts.append((x + a * wu * R[0], y + b * hu, z + a * wu * R[2]))
    return pts
def occlusion(door_state):
    res = {}
    B = boxes(door_state)
    for gd in G:
        own = gd['on']; pts = good_samples(gd); hit = 0; by = set()
        for p in pts:
            hs = [n for n, b in B if ray_hit(p, b) and not (n.startswith(own + '_board') and abs(b[4] - p[1]) < 0.12 and b[4] <= p[1] + 1e-6) and not (n == own and own == 'C')]
            if hs: hit += 1; by.update(hs)
        res[gd['id']] = dict(occluded_pct=round(100 * hit / len(pts), 1), by=sorted(by))
    return res
# ---------------- 螢幕尺寸與點擊框
for gd in G:
    x, y, z = gd['anchor_local']; wu, hu = gd['size_units']
    if gd['kind'] == 'decal_along_shelf':
        c = scr((X0 + x, y + 0.06, Z0 + z)); gd['screen_long_px'] = round(gd['size_units'][0] * math.hypot(31.94, 15.97), 1)
    else:
        c = scr((X0 + x, y + hu / 2, Z0 + z)); gd['screen_long_px'] = max(gd['sprite_px'])
    gd['screen_center_px'] = (round(c[0], 1), round(c[1], 1))
    gd['clickbox_px'] = (max(32, gd['sprite_px'][0] if gd['kind'] == 'billboard' else 32), max(32, gd['sprite_px'][1] if gd['kind'] == 'billboard' else 32))
def click_poly(gd):
    x, y, z = gd['anchor_local']
    if gd['kind'] == 'decal_along_shelf':
        hl = gd['size_units'][0] / 2                                          # 半長＝貼片半長（v1.6：原本寫死 ±0.86，和貼片 1.68 差 0.04）
        p0 = scr((X0 + x, y, Z0 + z - hl)); p1 = scr((X0 + x, y, Z0 + z + hl))   # 底邊＝貼片「前緣」那條線（x＝anchor_local[0]），不是貼片中線
        return [p0, p1, (p1[0], p1[1] - 32), (p0[0], p0[1] - 32)]           # 沿架長方向、往上 32 px 的平行四邊形
    # 點擊框：寬＝max(32, 圖寬)、高＝max(32, 圖高)，底邊貼貨品底（層板／櫃面），往上長（2026-12-02：矮件置中會讓上下層框互疊）
    x, y, z = gd['anchor_local']; bx, by = scr((X0 + x, y, Z0 + z)); hw = max(32, gd['sprite_px'][0]) / 2; hh = max(32, gd['sprite_px'][1])
    return [(bx - hw, by - hh), (bx + hw, by - hh), (bx + hw, by), (bx - hw, by)]
def sat(P, Q):
    for poly in (P, Q):
        for k in range(len(poly)):
            (x1, y1), (x2, y2) = poly[k], poly[(k + 1) % len(poly)]; nx, ny = y2 - y1, x1 - x2
            a = [nx * px + ny * py for px, py in P]; b = [nx * px + ny * py for px, py in Q]
            if max(a) <= min(b) + 1e-6 or max(b) <= min(a) + 1e-6: return False
    return True
for gd in G:
    gd['click_poly_px'] = [(round(a, 1), round(b, 1)) for a, b in click_poly(gd)]
    if gd['kind'] == 'decal_along_shelf':   # v1.6：把貼片錨點寫清楚，免得兩邊各自解讀
        gd['decal_anchor'] = dict(rule='anchor_local＝貼片「前緣中點」：貼片在層板上佔 x∈[anchor_x−size_units[1], anchor_x]、z∈[anchor_z±size_units[0]/2]，貼片中心＝(anchor_x−size_units[1]/2, anchor_z)',
                                  click_baseline='點擊框底邊＝前緣線（x＝anchor_x），不是中線；往上 32 px', size_units_axes='size_units＝[沿架長度, 貼片深度]')
    _xs = [p[0] for p in gd['click_poly_px']]; _ys = [p[1] for p in gd['click_poly_px']]
    gd['click_center_px'] = (round((min(_xs) + max(_xs)) / 2, 1), round((min(_ys) + max(_ys)) / 2, 1))
pairs = []
for a, b in itertools.combinations(G, 2):
    dx = abs(a['click_center_px'][0] - b['click_center_px'][0]); dy = abs(a['click_center_px'][1] - b['click_center_px'][1])   # 點擊框中心距
    need_x = (a['clickbox_px'][0] + b['clickbox_px'][0]) / 2; need_y = (a['clickbox_px'][1] + b['clickbox_px'][1]) / 2
    pairs.append(dict(a=a['id'], b=b['id'], dx=round(dx, 1), dy=round(dy, 1), center_dist=round(math.hypot(dx, dy), 1), overlap=sat(a['click_poly_px'], b['click_poly_px'])))
# ---------------- 走得通（4 向）
blocked = set(FMAP); npc_cells = {tuple(n['cell_local']) for n in NPC}
walk = [(i, j) for j in range(4) for i in range(5) if (i, j) not in blocked]
seen = {(2, 3)}; st = [(2, 3)]
while st:
    i, j = st.pop()
    for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        q = (i + di, j + dj)
        if q in walk and q not in seen and q not in npc_cells: seen.add(q); st.append(q)
unreach = [c for c in walk if c not in seen and c not in npc_cells]
# ---------------- 視線（格中心連線；兩條 ±0.001 平行線取聯集＝碰到格角兩邊都算）
def los_cells(a, b):
    out = set(); ax, az = a; bx, bz = b; L = math.hypot(bx - ax, bz - az); n = int(L / 0.01) + 1
    nx, nz = (-(bz - az) / L, (bx - ax) / L) if L else (0, 0)
    for off in (-0.001, 0.001):
        for k in range(1, n):
            t = k / n; x = ax + (bx - ax) * t + nx * off; z = az + (bz - az) * t + nz * off
            out.add((math.floor(x), math.floor(z)))
    return out
FACE = {'N': (0, -1), 'S': (0, 1), 'E': (1, 0), 'W': (-1, 0)}
def sight(eye, face, tgt, door_state='half', outside=None):
    ex, ez = eye[0] + .5, eye[1] + .5; tx, tz = tgt[0] + .5, tgt[1] + .5
    vx, vz = tx - ex, tz - ez; d = math.hypot(vx, vz); fx, fz = FACE[face]
    ang = math.degrees(math.acos(max(-1, min(1, (vx * fx + vz * fz) / d)))) if d else 0
    if ang > 50: return dict(result='視錐外', angle=round(ang, 1), F=0.0)
    Fc = 1.0 if ang <= 25 else 0.6; halves = []; full = []
    cells = los_cells((ex, ez), (tx, tz)) - {tuple(eye), tuple(tgt)}
    for c in sorted(cells):
        f = FMAP.get(c)
        if f:
            (full if f['sight'] == 'full' else halves if f['sight'] == 'half' else []).append(f['id'])
    # 跨牆：室外目擊者
    if outside == 'window':
        if not (tgt[0] <= 4): pass
        # 連線穿東牆 x=5 的格邊：z 落在哪一格
        if vx != 0:
            t = (5 - ex) / vx; zc = ez + vz * t; edge_cell = math.floor(zc)
            if edge_cell == 3: halves.append('東窗')
            else: full.append('東牆')
    if outside == 'door':
        t = (4 - ez) / vz if vz else 1e9; xc = ex + vx * t
        if not (2.0 <= xc <= 3.0): full.append('南牆')
        elif door_state == 'closed': full.append('門（關）')
        elif door_state == 'half':
            if abs(xc - 2.5) <= 0.25: halves.append('門縫（半開）')
            else: full.append('門片（半開，縫外）')
    if full: return dict(result='全擋', angle=round(ang, 1), F=0.0, by=sorted(set(full)))
    hn = len(set(halves)); Fv = Fc * (0.6 ** min(hn, 2))
    return dict(result=('半擋' if hn else '看得到'), angle=round(ang, 1), cone=('核心' if Fc == 1 else '外緣'), F=round(Fv, 3), by=sorted(set(halves)))
TESTS = [((1, 1), '爐旁亮處（亮但被貨架擋）'), ((1, 2), '西牆架前'), ((1, 3), '西牆架前（南）'), ((3, 0), 'M 架東側北格'),
         ((3, 1), 'M 架東側'), ((3, 2), '櫃檯西側'), ((2, 2), '走道（門內第二格）'), ((2, 3), '門格'),
         ((3, 3), '客站（櫃前）'), ((4, 3), '客站／窗邊')]
def _reach(cell):
    ids = [gd['id'] for gd in G if list(cell) in [list(p) for p in gd['pick_cells_local']]]
    return ('；可點貨：' + '、'.join(ids)) if ids else '；此格無可點貨'
TESTS = [(c, u + _reach(c)) for c, u in TESTS]
WIT = [('掌櫃 面西（看店）', (4, 1), 'W', None), ('掌櫃 面南（接客）', (4, 1), 'S', None), ('學徒 面北（打鐵）', (0, 1), 'N', None),
       ('窗外路人 c36 r24 面西', (5, 3), 'W', 'window'), ('門外路人 c33 r27 面北', (2, 6), 'N', 'door')]
sight_tab = []
for cell, use in TESTS:
    row = dict(cell_local=cell, cell_grid=g(*cell), use=use, lit=None, results={})
    for nm, eye, face, out in WIT:
        if out == 'door':
            for ds in ('open', 'half', 'closed'): row['results'][nm + '／門' + {'open': '開', 'half': '半開', 'closed': '關'}[ds]] = sight(eye, face, cell, ds, out)
        else: row['results'][nm] = sight(eye, face, cell, 'half', out)
    sight_tab.append(row)
# ---------------- 室內光表（每格；三情境）
def lit_cell(i, j, sc):
    v = {'day': 0.5, 'dusk': 1.0, 'night_closed': 0.0}[sc]   # crime-formula.md §3「室內預設 lit」營業中商店
    for Lg in LIGHTS:
        if not Lg.get('on', {}).get(sc, True) and 'on' in Lg: continue
        if 'radius_cells' in Lg:
            px, _, pz = Lg['pos_local'] if Lg['id'] != 'forge_fire' else (0.5, 0, 0.5)
            if (i + .5 - px) ** 2 + (j + .5 - pz) ** 2 <= Lg['radius_cells'] ** 2 + 1e-9: v = max(v, Lg['lit'])
        elif (i, j) in [tuple(c) for c in Lg['cells_local']]:
            if Lg['id'] == 'window_east' and sc == 'day': v = max(v, 0.5)
            elif Lg['id'] == 'door_seam' and sc != 'night_closed': v = max(v, 0.5)
            else: v = max(v, Lg['lit'])
    return v
LITMAP = {sc: [[lit_cell(i, j, sc) for i in range(5)] for j in range(4)] for sc in ('day', 'dusk', 'night_closed')}
for row in sight_tab: i, j = row['cell_local']; row['lit'] = {sc: LITMAP[sc][j][i] for sc in LITMAP}
occ = {ds: occlusion(ds) for ds in ('closed', 'half', 'open')}
data = dict(schema='shl.interior.v1', building='hy_smith', gd='GD-05', name='石記鐵鋪', version='1.1.0',
            basis=['NOTES.md:438-480', 'NOTES.md:417-425', 'e3-slice-spec.md:282-299', 'art-refs-e3-stage1.md:139-263', 'crime-formula.md v0.2 §2.1/§3/§9'],
            coords=dict(local='i 往東 0..4、j 往南 0..3；全域 c=31+i、r=21+j', world_origin=(X0, 0, Z0), wall_thickness=T, wall_h=WALL, cut_h=CUT,
                        visible_floor=(5 - T, 4 - T)),
            grid=[''.join(FMAP[(i, j)]['id'] if (i, j) in FMAP else ('D' if (i, j) == (2, 3) else ('K' if (i, j) == (4, 1) else ('P' if (i, j) == (0, 1) else '.'))) for i in range(5)) for j in range(4)],
            grid_legend={'F': '爐', 'A': '砧', 'M': '縱向貨架', 'W': '西牆貨架', 'C': '櫃檯', 'Q': '淬火桶', 'D': '門格（算室內）', 'K': '掌櫃站位', 'P': '學徒站位', '.': '可站'},
            shelves={k: dict(box_local=v['box'], tiers=v['tiers'], h=v['h'], front_x=v['box'][2]) for k, v in SHELF.items()}, goods_sizes_ref='interior/goods-sizes.json',
            furniture=F, door=DOOR, window=WINDOW, npcs=NPC, lights=LIGHTS, goods=G,
            lit_map=LITMAP, sight_tests=sight_tab, occlusion_by_door_state=occ,
            click_pairs_min=sorted(pairs, key=lambda p: p['center_dist'])[:6], click_overlaps=[p for p in pairs if p['overlap']],
            walk=dict(cells=walk, unreachable_from_door=unreach),
            roof_lift=dict(trigger='踏進任一室內格（門格算）', fade_s=0.25, roof_alpha=0, cut_walls=['S', 'E'], cut_h=CUT, keep_shadow=True, door_leaf='掀頂 (c) 時門片也削到 0.54（頂面加牆帽），三態靠俯視角度讀；屋頂在時全高 2.07'))
os.makedirs(OUT + '/interior', exist_ok=True)
json.dump(data, open(OUT_JSON, 'w'), ensure_ascii=False, indent=1)
print('\n'.join(data['grid'])); print('unreach', unreach)
for ds in occ: print(ds, {k: v['occluded_pct'] for k, v in occ[ds].items() if v['occluded_pct'] > 0}, {k: v['by'] for k, v in occ[ds].items() if v['occluded_pct'] > 0})
print('overlaps', data['click_overlaps']); print('min pairs', data['click_pairs_min'][:3])
for gd in G: print(gd['id'], gd['item'], gd['screen_long_px'], gd['screen_center_px'])
for row in sight_tab:
    print(row['cell_grid'], row['lit'], {k: (v['result'], v.get('F'), v.get('by')) for k, v in row['results'].items()})
for sc in LITMAP: print(sc, LITMAP[sc])
print('slit visual', DOOR['slit_visual_50deg'])
# ---- 人物 48×72 框（優先於貨品）與貨品點擊框的重疊（站在格中心）
TORSO_W, TORSO_H, TORSO_C = 24, 40, 44      # UIUX U7：軀幹最小點擊框（輸出 px），框心在腳底上方 44 px（起點）
def torso_rect(cell):
    cx, cy = scr((X0 + cell[0] + .5, 0, Z0 + cell[1] + .5)); yc = cy - TORSO_C
    return [(cx - TORSO_W / 2, yc - TORSO_H / 2), (cx + TORSO_W / 2, yc - TORSO_H / 2), (cx + TORSO_W / 2, yc + TORSO_H / 2), (cx - TORSO_W / 2, yc + TORSO_H / 2)]
def person_rect(cell):
    cx, cy = scr((X0 + cell[0] + .5, 0, Z0 + cell[1] + .5)); return [(cx - 24, cy - 72), (cx + 24, cy - 72), (cx + 24, cy), (cx - 24, cy)]
pov = {}
for who in [('掌櫃', (4, 1)), ('學徒', (0, 1))] + [('玩家@' + str(g(*c)), c) for c in [(3, 0), (3, 1), (1, 1), (1, 2), (1, 3), (3, 2), (4, 3), (3, 3)]]:
    pr = person_rect(who[1]); pov[who[0]] = [gd['id'] for gd in G if sat(pr, gd['click_poly_px'])]
data['person_box_overlaps_goods'] = pov
tov = {}
for who in [('掌櫃', (4, 1)), ('學徒', (0, 1))] + [('玩家@' + str(g(*c)), c) for c in [(3, 0), (3, 1), (1, 1), (1, 2), (1, 3), (3, 2), (4, 3), (3, 3)]]:
    tov[who[0]] = [gd['id'] for gd in G if sat(torso_rect(who[1]), gd['click_poly_px'])]
data['person_hit_rule'] = dict(src='UIUX U7／U11（2026-12-02）', rule='人物點擊＝不透明像素（alpha≥0.5）∪ 軀幹框 24×40 px（框心腳底上 44 px）；透明區讓給貨品；玩家自己不接點擊',
    priority=['人物', '貨品', '架子／櫃檯', '腳下格'], hover=dict(person='玉色 2 px 描邊（佔位 #6aa585）', goods='金色 2 px 框（佔位 #c9a24a）', colors='色值待 AD 定'),
    note='person_box_overlaps_goods 是舊 48×72 整框（只留作對照）；torso_overlaps_goods 是新軀幹框和貨品框相交的情形，實際還要加不透明像素，要等新立牌實測')
data['torso_overlaps_goods'] = tov
# 掀頂時前兩排（j=2、3）高 >0.6 的物件：擋到人或貨就淡到 0.32（UIUX U10）
front = [f for f in F if any(c[1] >= 2 for c in f['cells_local']) and f['height'] > HALF]
data['roof_lift']['front_row_fade'] = dict(src='UIUX U10（2026-12-02）', rows_j=[2, 3], alpha=0.32, objects=[dict(id=f['id'], name=f['name'], h=f['height'], cells=f['cells_grid']) for f in front],
    goods_stay_opaque=True, goods_clickable=True, click_through_below_alpha=0.5, when='物件螢幕框擋到人物立牌或貨品點擊框時才淡；不擋就維持實心',
    keep_full_block_test=dict(cell=g(1, 1), note='(32,22) 全擋測試格保留：M 架從北牆伸到 j=1，不算前兩排'))
print('torso', tov)
json.dump(data, open(OUT_JSON, 'w'), ensure_ascii=False, indent=1)
print(pov)
