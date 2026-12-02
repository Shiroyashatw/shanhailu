#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Produce tanyao-66x54-layout.json in the huiyao-44x36 schema, from the official pack."""
from __future__ import annotations
import json, math, os, collections
from PIL import Image, ImageDraw, ImageFont

SRC44 = '/workspace/shanhailu_gridmap_eval/stage1/layout/huiyao-44x36-layout.json'
OUT_DIR = '/workspace/shanhailu_gridmap_eval/stage1/layout'
OUT_JSON = os.path.join(OUT_DIR, 'tanyao-66x54-layout.json')
OUT_MD = os.path.join(OUT_DIR, 'tanyao-66x54-layout.md')
OUT_PNG = os.path.join(OUT_DIR, 'tanyao-66x54-layout.png')

L44 = json.load(open(SRC44))
NC, NR = 66, 54
CX, CZ = 33, 27
LV, WALL = 0.54, 2.61
PAD, RVIEW = 8, 14.35

# ---------- axis map (same as align_official / 44×36 → ×1.5) ----------
def axis_map(n, k=1.5):
    o, j = [], 0
    for i in range(n):
        c = int(math.floor(k * (j + 1) + 0.5)) - int(math.floor(k * j + 0.5))
        j += 1
        o += [i] * c
    return o

def spans(ax):
    s = collections.defaultdict(list)
    for i, v in enumerate(ax):
        s[v].append(i)
    return {k: (min(v), max(v) + 1) for k, v in s.items()}

CS, RS = spans(axis_map(44)), spans(axis_map(36))

def map_rect(c0, r0, w, d):
    return CS[c0][0], RS[r0][0], CS[c0 + w - 1][1] - CS[c0][0], RS[r0 + d - 1][1] - RS[r0][0]

def map_cells(cells):
    s = set()
    for c, r in cells:
        for nc in range(*CS[c]):
            for nr in range(*RS[r]):
                s.add((nc, nr))
    return s

# ---------- official pack ----------
STREETS = dict(
    R1=(5, 14, 57, 3),
    main=(5, 26, 57, 3),
    L1=(18, 14, 3, 34),
    axis=(31, 25, 3, 23),
    L2=(44, 14, 3, 34),
    S3=(34, 39, 28, 2),
    plaza=(21, 25, 23, 7),
)

# id, draft fallback filled from 44×36
BLD_PACK = [
    # id, c0,r0,w,d, side, front, level, interior, roof_lift, floors, wall_h
    ('hy_market',  7, 17, 10, 8, 'S', (12, 25), 0,
     '同圖掀頂（室內格尚未細排）', True, 1, 2.61),
    ('hy_board',  21, 17, 12, 8, 'S', (27, 25), 0,
     '獨立室內場景（鎮衙 14×10）', False, 1, 2.61),
    ('hy_inn',    47, 16, 12, 10, 'S', (53, 26), 0,
     '獨立室內場景（客棧 16×12）', False, 2, 5.22),
    ('hy_house_h2', 34, 17, 10, 7, 'S', (39, 24), 0,
     '無室內（佔位民宅，門畫關）', False, 1, 2.61),
    ('hy_shrine', 10, 29, 8, 6, 'E', (18, 32), 1,
     '留位（第 1 段不做室內）', False, 1, 2.61),
    ('hy_relief', 10, 35, 8, 6, 'E', (18, 38), 0,
     '留位（第 1 段不做室內）', False, 1, 2.61),
    ('hy_house_h1', 8, 41, 10, 7, 'E', (18, 44), 0,
     '無室內（佔位民宅，門畫關）', False, 1, 2.61),
    ('hy_apoth',  21, 33, 10, 8, 'E', (31, 37), 0,
     '同圖掀頂（室內格尚未細排）', True, 1, 2.61),
    ('hy_house_h3', 21, 41, 10, 7, 'E', (31, 44), 0,
     '無室內（佔位民宅，門畫關）', False, 1, 2.61),
    ('hy_house_h4', 34, 32, 10, 7, 'S', (39, 39), 0,
     '無室內（佔位民宅，門畫關）', False, 1, 2.61),
    ('hy_leather', 36, 42, 8, 6, 'E', (44, 45), 0,
     '同圖掀頂（室內格尚未細排）', True, 1, 2.61),
    ('hy_smith',  47, 29, 12, 10, 'S', (53, 39), 0,
     'gd05-smith-interior.json（室內仍為 5×4 舊檔，12×10 細排見 gd05-smith-interior-v2.json）', True, 1, 2.61),
    ('hy_house_h6', 50, 41, 10, 7, 'E', (60, 44), 0,
     '無室內（佔位民宅，門畫關）', False, 1, 2.61),
]

PROPS_PACK = [
    # id, c0,r0,w,d  — official (kilns filled from map)
    ('hut_gd12', 5, 30, 4, 5),
    ('taxbooth', 59, 17, 3, 3),
    ('forgeshed', 59, 32, 3, 3),
    ('well', 26, 29, 3, 3),
    ('paifang', 31, 48, 3, 2),
    ('tax_barrier', 61, 20, 1, 3),
    ('notice_board', 28, 25, 2, 1),
]

T1 = map_rect(6, 0, 33, 7)          # (9,0,50,11)
# T2: shrine 8×6 plus 1-col west slope pad (south/north pads impossible: relief / main street)
T2 = (10, 29, 8, 6)  # = shrine; west slope is world-space only (occupying c=9 sealed a 51-cell alley)
T3 = map_rect(33, 33, 8, 3)         # (50,50,12,4)

# stairs
S1_CELLS = sorted(map_cells([(27, 7), (28, 7), (29, 7)]))  # (41–44, 11)
S2_CELLS = [(18, 31), (18, 32), (18, 33)]  # shrine door; not naive-scaled (would run down L1 into r=35)
S3_CELLS = sorted(map_cells([(32, 33), (32, 34), (32, 35)]))  # west of T3

# T2 edge cells: west slope only (c=9, r=29–34)
T2_SLOPE = []  # world-space inset only; c=9 must stay walkable (hut–shrine corridor)
T2_RAILING_CELLS = []  # south/east would sit on relief / L1; world-space rails only

B44 = {b['id']: b for b in L44['buildings']}
P44 = {p['id']: p for p in L44['props']}


def world_min_max(c0, r0, w, d):
    return [c0 - CX, r0 - CZ], [c0 + w - CX, r0 + d - CZ]


def make_door(side, c0, r0, w, d, front, src_door):
    fc, fr = front
    if side == 'S':
        off = c0 + w / 2
        inside = [fc, r0 + d - 1]
        cell_front = [fc, fr]
        out = [fc, fr + 1]
        wc = [round(fc + 0.5 - CX, 4), (r0 + d) - CZ]
    elif side == 'E':
        off = r0 + d / 2
        inside = [c0 + w - 1, fr]
        cell_front = [fc, fr]
        out = [fc + 1, fr]
        wc = [(c0 + w) - CX, round(fr + 0.5 - CZ, 4)]
    else:
        raise ValueError(side)
    snapped = abs(off - round(off)) < 1e-9
    door = dict(
        side=side,
        off_draft=off,
        snapped_to_cell=snapped,
        cell_inside=inside,
        cell_front=cell_front,
        cell_front_out=out,
        world_center=wc,
        clear_width=src_door['clear_width'],
        height=src_door['height'],
        leaf_thick=src_door['leaf_thick'],
        hinge=src_door['hinge'],
        states_deg=src_door['states_deg'],
    )
    return door


def build_buildings():
    out = []
    for rec in BLD_PACK:
        bid, c0, r0, w, d, side, front, level, interior, roof_lift, floors, wall_h = rec
        src = B44[bid]
        wm, wM = world_min_max(c0, r0, w, d)
        b = dict(
            id=bid,
            draft_id=src['draft_id'],
            gd=src['gd'],
            name=src['name'],
            type=src['type'],
            footprint=dict(c0=c0, r0=r0, w=w, d=d),
            world_min=wm, world_max=wM,
            level=level, base_y=round(level * LV, 4),
            floors=floors, wall_h=wall_h,
            facing=side, rotY_deg=0 if side == 'S' else 90,
            door=make_door(side, c0, r0, w, d, front, src['door']),
            wall_mat=src['wall_mat'], roof=src['roof'], tile=src['tile'],
            roof_lift=roof_lift, interior=interior,
            back_door=None,
            src='align_official.py 實排；外觀欄位沿用 44×36（' + src['src'] + '）',
        )
        if bid == 'hy_market':
            # N back door, same c as front, on R1
            b['back_door'] = dict(
                side='N',
                cell_inside=[12, 17],
                cell_front=[12, 16],
                marker=src['back_door']['marker'],
            )
        if 'note' in src:
            b['note'] = src['note']
        out.append(b)
    return out


def build_props():
    out = []
    # kilns first (mapped), then official props (same order as 44×36: kiln_1/2/3 then hut...)
    kilns = []
    for p in L44['props']:
        if p['id'].startswith('kiln') or p.get('kind') == 'kiln':
            c0, r0, w, d = map_rect(p['footprint']['c0'], p['footprint']['r0'], p['footprint']['w'], p['footprint']['d'])
            kilns.append((p['id'], c0, r0, w, d))
    pack = kilns + PROPS_PACK
    for pid, c0, r0, w, d in pack:
        src = P44[pid]
        wm, wM = world_min_max(c0, r0, w, d)
        level = 2 if src.get('kind') == 'kiln' else 0
        note = src.get('note')
        if pid == 'paifang':
            x0, z0 = c0 - CX, r0 - CZ
            x1, z1 = c0 + w - CX, r0 + d - CZ
            note = (f'柱在格邊 x={x0:.1f} 與 x={x1:.1f}（c{c0} 西緣、c{c0+w} 東緣），'
                    f'中間 {w} 格可走、進深 {d} 格；柱高 4.20 擋到主角時只畫主角剪影（ghostOf），'
                    f'不淡出整座牌坊（UIUX U3）')
        elif pid == 'hut_gd12':
            note = f'門南 中軸約 c{c0 + w//2}（由原 3×3／c4 對齊放大為 4×5）；GD-12；不可入（窯工夜間收入此棚，同「走入門後隱藏」）'
        elif pid == 'notice_board':
            note = (src.get('note') or '').replace('(22,15)', f'({c0},{r0})')
        prop = dict(
            id=pid, name=src['name'], kind=src['kind'],
            footprint=dict(c0=c0, r0=r0, w=w, d=d),
            world_min=wm, world_max=wM,
            level=level, base_y=round(level * LV, 4),
            height=src['height'],
            blocks_move=src['blocks_move'],
            facing=src['facing'], rotY_deg=src['rotY_deg'],
            mat_slots=src['mat_slots'],
            note=note, src=src['src'] + '；佔格依 66×54 實排或 ×1.5 軸映射',
        )
        out.append(prop)
    return out


def build_fences():
    out = []
    for f in L44['fences']:
        cells = sorted(map_cells(list(map(tuple, f['cells']))))
        out.append(dict(id=f['id'], cells=[list(x) for x in cells]))
    return out


def build_terraces():
    t1 = dict(id='T1', name='北坡窯場台地', c0=T1[0], r0=T1[1], w=T1[2], d=T1[3], level=2)
    # T2 railings in world space along shrine outer edges (c=10–17, r=29–34)
    # south edge line r=35, z=8; east wall line c=18, x=-15
    # E rails only on NE (r=29) and SE (r=34) corner, door/stairs at r=31–33
    # shrine west outer edge x=10-33=-23; south r=35 z=8; east c=18 x=-15
    railings = [
        dict(side='S', from_world=[-23, 8], to_world=[-15, 8]),
        dict(side='E_n', from_world=[-15, 2.5], to_world=[-15, 3]),  # r=29.5→30
        dict(side='E_s', from_world=[-15, 7], to_world=[-15, 8]),    # r=34→35
    ]
    t2 = dict(
        id='T2', name='窯神廟台基', c0=T2[0], r0=T2[1], w=T2[2], d=T2[3], level=1,
        edge_treatment=dict(
            src='UIUX U6；66×54：台基＝廟外框 8×6（10,29）。南接救苦棚、北接主街、西為棚戶走廊，三側都不佔格。',
            cells=dict(railing=[], slope=[]),
            rule='朝鏡頭的南、東外緣做欄杆（高 0.60，≤0.6 不擋視；不佔格，避免擋 L1／疊救苦棚）。背鏡頭的西外緣做坡邊（格外側 0.5 由 +1 斜降到地面），不佔 c=9，否則棚戶與廟之間的 1 格走廊會把西南巷 51 格封死。北側無墊（主街 r=28）。',
            slope_sides=['W', 'N'],
            slope_run=0.5,
            railing_h=0.6,
            railings=railings,
            body_inset=dict(W=0.5, N=0.5),
            occupancy_code='e',
            hover='不出現走格',
            sight='不擋（欄杆 0.60、坡邊 ≤0.54）',
        ),
    )
    t3 = dict(id='T3', name='東南坡', c0=T3[0], r0=T3[1], w=T3[2], d=T3[3], level=1)
    return [t1, t2, t3]


def build_stairs():
    return [
        dict(id='S1', name='北柵小門石階', cells=[list(x) for x in S1_CELLS],
             level=1, connects=[0, 2], dir='N',
             note='r11 一階(+1)，往北接 T1(+2)；×1.5 軸映射後為 4 格（原 3 格）'),
        dict(id='S2', name='窯神廟台階', cells=[list(x) for x in S2_CELLS],
             level=0.5, connects=[0, 1], dir='W',
             note='窯神廟東門前格 (18,32) 落在台階上；不採用軸映射（映射會沿 L1 拉到 r=35，碰到救苦棚北緣）'),
        dict(id='S3', name='東南坡台階', cells=[list(x) for x in S3_CELLS],
             level=0.5, connects=[0, 1], dir='E',
             note='T3 西緣；×1.5 軸映射後為 2×4 格（原 1×3）'),
    ]


def build_streets():
    return {k: dict(c0=c0, r0=r0, w=w, d=d) for k, (c0, r0, w, d) in STREETS.items()}


def build_lanes(blds, props):
    """R1 = street R1. R2–R4: axis-map 44×36 then clip cells that fall inside buildings / blocking props."""
    blocked = set()
    for b in blds:
        f = b['footprint']
        for r in range(f['r0'], f['r0'] + f['d']):
            for c in range(f['c0'], f['c0'] + f['w']):
                blocked.add((c, r))
    for p in props:
        if not p['blocks_move']:
            continue
        f = p['footprint']
        for r in range(f['r0'], f['r0'] + f['d']):
            for c in range(f['c0'], f['c0'] + f['w']):
                blocked.add((c, r))
    lanes = {}
    # R1: official street
    lanes['R1'] = dict(c0=5, r0=14, w=57, d=3)
    # mapped originals
    raw = {}
    for kid, rect in L44['back_lanes'].items():
        if kid == 'R1':
            continue
        raw[kid] = map_rect(rect['c0'], rect['r0'], rect['w'], rect['d'])
    # If mapped rect is mostly blocked, fall back to leftover alleys (documented as assumed).
    # R2 old (3,20,4,12) west of buildings. New leftover: west strip south of hut / west of shrine-relief-H1.
    # We'll keep mapped if ≥50% free, else use hand leftover.
    assumed = {}
    # leftovers chosen to sit in free corridors:
    leftovers = dict(
        R2=(5, 35, 3, 12),   # west, south of hut (hut r=30–34), beside relief/H1
        R3=(59, 29, 3, 10),  # east of smithy, includes forgeshed neighbourhood
        R4=(41, 32, 3, 7),   # between H4 (c=34–43, r=32–38) and L2 (c=44–46)? H4 is c34-43, so c41-43 is INSIDE H4.
    )
    # Fix R4: H4 is (34,32,10,7)=c34-43,r32-38; L2 is c44-46. Gap is none!
    # leather (36,42,8,6)=c36-43,r42-47; H3 (21,41,10,7)=c21-30,r41-47; axis c31-33.
    # Between H4 south (r=39) and leather (r=42) there is S3 at r=39-40.
    # Between apoth (r=33-40,c21-30) and H4 (c34-43,r32-38): axis is c31-33. No leftover mid alley like old R4 (which sat on H4's old spot).
    # Old R4 was (23,22,4,9) — east of old H4? old H4 was (23,22,4,3), R4 same c0! It was the alley covering H4's south and around.
    # New leftover: south of H4 along S3 is a street, not a back lane.
    # Use the strip west of L2 / east of H4 — but H4 goes to c=43 and L2 starts c=44, no gap.
    # East of leather? leather c36-43, L2 c44, no gap. West of H6 / east of leather: H6 c50-59, leather c36-43, S3/L2 between.
    # I'll put R4 as the short east-west alley north of leather, south of H4, but that's S3 street.
    # Alternative: the gap south of tax? Or west of L1 between hut and shrine — that's T2 slope / hut.
    # Use (5, 25, 2, 5) no...
    # Document R4 as re-laid in the only leftover north-south sliver west of L2 south of S3? c=41 is in leather?
    # leather starts r=42, so c=41, r=32-38 is H4. After H4: r=39-40 is S3 (street). r=41 is 1 row between S3 and leather.
    # That 1-row isn't a lane.
    # I'll place R4 along the west side of axis between plaza and apoth? plaza r=25-31, apoth r=33-40 c=21-30, axis c=31-33.
    # West of L2, north of H4? H2 is (34,17,10,7)=c34-43,r17-23; H4 (34,32). Between them r=24-31, c=34-43.
    # plaza is (21,25,23,7)=c21-43, r25-31. So r=24 is 1 row, r=25-31 is plaza. No R4 there.
    # East of inn / west of nothing: inn c47-58 r16-25, L2 c44-46. Between L2 and inn: c=47 is inn.
    # I'll keep R4 as a named lane overlapping the east portion of plaza? That's wrong.
    # Use the mapped rect clipped — and if empty, set R4 to a 3×N free strip if any, else the original mapped bbox as a "logical lane" rectangle like 44×36 (lanes can overlap buildings in the 44 file?).
    # Check 44×36: R4 (23,22,4,9) and H4 (23,22,4,3) — YES they overlap! Lanes are logical corridors, not occupancy. I can use mapped rects directly.
    for kid, rect in L44['back_lanes'].items():
        if kid == 'R1':
            continue
        c0, r0, w, d = map_rect(rect['c0'], rect['r0'], rect['w'], rect['d'])
        lanes[kid] = dict(c0=c0, r0=r0, w=w, d=d)
        assumed[kid] = '×1.5 軸映射（邏輯廊道，可與建築矩形重疊；與 44×36 相同做法）'
    return lanes, assumed, raw


# occupancy / height / lit / ground
def stamp_rect(G, c0, r0, w, d, ch):
    for r in range(r0, r0 + d):
        for c in range(c0, c0 + w):
            if 0 <= c < NC and 0 <= r < NR:
                G[r][c] = ch


def build_grids(blds, props, fences, terraces, stairs, lamps, lanes):
    G = [['.'] * NC for _ in range(NR)]
    H = [[0] * NC for _ in range(NR)]
    # height from terraces
    for t in terraces:
        for r in range(t['r0'], t['r0'] + t['d']):
            for c in range(t['c0'], t['c0'] + t['w']):
                if 0 <= c < NC and 0 <= r < NR:
                    H[r][c] = t['level']
    # occupancy: buildings (B vs A) → blocking props p (skip paifang) → fences on '.' as f → stairs s → T2 edges e → smithy i
    for b in blds:
        ch = 'B' if b['type'] == 'B' else 'A'
        f = b['footprint']
        stamp_rect(G, f['c0'], f['r0'], f['w'], f['d'], ch)
    for p in props:
        if p['id'] == 'paifang' or not p['blocks_move']:
            continue
        f = p['footprint']
        stamp_rect(G, f['c0'], f['r0'], f['w'], f['d'], 'p')
    for fz in fences:
        for c, r in fz['cells']:
            if 0 <= c < NC and 0 <= r < NR and G[r][c] == '.':
                G[r][c] = 'f'
    STAIR = set()
    for st in stairs:
        for c, r in st['cells']:
            STAIR.add((c, r))
            if 0 <= c < NC and 0 <= r < NR:
                G[r][c] = 's'
    t2 = next(t for t in terraces if t['id'] == 'T2')
    et = t2.get('edge_treatment')
    edge_cells = []
    if et:
        for pair in et['cells']['railing'] + et['cells']['slope']:
            c, r = pair
            if 0 <= c < NC and 0 <= r < NR and G[r][c] in '.':
                G[r][c] = 'e'
                edge_cells.append((c, r))
    SM = next(b for b in blds if b['id'] == 'hy_smith')['footprint']
    stamp_rect(G, SM['c0'], SM['r0'], SM['w'], SM['d'], 'i')

    # night lit: radius 3, skip iAB
    LIT = [[0] * NC for _ in range(NR)]
    for r in range(NR):
        for c in range(NC):
            if G[r][c] in 'iAB':
                continue
            if any((c + .5 - l['grid'][0]) ** 2 + (r + .5 - l['grid'][1]) ** 2 <= l['radius'] ** 2 for l in lamps):
                LIT[r][c] = 1

    fo = next((l for l in lamps if l['id'] == 'FORGE_OUT'), None)
    if fo is not None:
        R3 = lanes['R3']
        r3cells = [(c, r) for r in range(R3['r0'], R3['r0'] + R3['d'])
                   for c in range(R3['c0'], R3['c0'] + R3['w'])
                   if 0 <= c < NC and 0 <= r < NR and G[r][c] in '.s']
        r3lit = [x for x in r3cells if (x[0] + .5 - fo['grid'][0]) ** 2 + (x[1] + .5 - fo['grid'][1]) ** 2 <= fo['radius'] ** 2]
        fo['lights_back_lane_R3'] = dict(
            cells_lit=len(r3lit), cells_walkable=len(r3cells),
            pct=round(100 * len(r3lit) / max(1, len(r3cells)), 1),
        )

    # ground material: other streets first, then main/axis, then plaza
    _gmc = {}
    for k, v in sorted(STREETS.items(), key=lambda kv: (kv[0] == 'plaza', kv[0] in ('main', 'axis'))):
        ch = 'p' if k == 'plaza' else ('l' if k == 'R1' else 'm')
        c0, r0, w, d = v
        for r in range(r0, r0 + d):
            for c in range(c0, c0 + w):
                _gmc[(c, r)] = ch
    gm = [''.join(_gmc.get((c, r), '.') for c in range(NC)) for r in range(NR)]
    heightmap = [''.join(str(H[r][c]) if (c, r) not in STAIR else 's' for c in range(NC)) for r in range(NR)]
    occupancy = [''.join(G[r]) for r in range(NR)]
    night_lit = [''.join('1' if LIT[r][c] else '0' for c in range(NC)) for r in range(NR)]
    return G, H, STAIR, occupancy, heightmap, night_lit, gm, edge_cells


def place_lamps(G):
    """Scale 44×36 lamps by axis map; snap to nearest non-building cell. FORGE_OUT at forgeshed."""
    lamps = []
    used = set()

    def nearest_ok(c, r, forbid=set('iAB')):
        c, r = int(round(c)), int(round(r))
        best = None
        for rad in range(0, 12):
            cands = []
            for dc in range(-rad, rad + 1):
                for dr in range(-rad, rad + 1):
                    if rad and max(abs(dc), abs(dr)) != rad:
                        continue
                    cc, rr = c + dc, r + dr
                    if 0 <= cc < NC and 0 <= rr < NR and G[rr][cc] not in forbid and (cc, rr) not in used:
                        cands.append((abs(dc) + abs(dr), cc, rr))
            if cands:
                cands.sort()
                return cands[0][1], cands[0][2]
        return max(0, min(NC - 1, c)), max(0, min(NR - 1, r))

    # first stamp occupancy without lamps (lamps don't affect occupancy)
    # G is already built? We need G first. Caller may pass a preliminary G.
    for src in L44['lamps']:
        if src['id'] == 'FORGE_OUT':
            # forgeshed (59,32,3,3) — place at SW cell like 44×36 (36,22) was footprint origin
            cell = [59, 32]
        else:
            oc, ore = src['cell']
            # mid of mapped span
            mc = (CS[oc][0] + CS[oc][1] - 1) / 2
            mr = (RS[ore][0] + RS[ore][1] - 1) / 2
            cell = list(nearest_ok(mc, mr))
        used.add(tuple(cell))
        grid = [cell[0] + 0.5, cell[1] + 0.5]
        world = [round(grid[0] - CX, 4), round(grid[1] - CZ, 4)]
        lamp = dict(
            id=src['id'], cell=cell, grid=grid, world=world,
            radius=src['radius'], color=src['color'], night_lit=src['night_lit'],
        )
        if src['id'] == 'FORGE_OUT':
            lamp['note'] = src.get('note') or '戶外爐棚火；room=0，不寫進鐵鋪室內格'
        elif src.get('note'):
            lamp['note'] = src['note']
        lamps.append(lamp)
    return lamps


def build_clamp_and_shots():
    GROUND = dict(c0=-PAD, r0=-PAD, w=NC + 2 * PAD, d=NR + 2 * PAD)
    clamp = dict(
        view_radius_cells=RVIEW,
        ground=GROUND,
        target_c=[round(GROUND['c0'] + RVIEW, 2), round(GROUND['c0'] + GROUND['w'] - RVIEW, 2)],
        target_r=[round(GROUND['r0'] + RVIEW, 2), round(GROUND['r0'] + GROUND['d'] - RVIEW, 2)],
    )
    clamp['target_world_x'] = [round(clamp['target_c'][0] - CX, 2), round(clamp['target_c'][1] - CX, 2)]
    clamp['target_world_z'] = [round(clamp['target_r'][0] - CZ, 2), round(clamp['target_r'][1] - CZ, 2)]

    def cl(c, r):
        return (min(max(c, clamp['target_c'][0]), clamp['target_c'][1]),
                min(max(r, clamp['target_r'][0]), clamp['target_r'][1]))

    # retargeted to new landmarks; check text carried
    shots_spec = [
        ('V01', '剛進鎮（入口牌坊）', 32.5, 46.5, 'day',
         '草稿畫面框 1×；看牌坊（柱擋主角只剪影）、中軸街、皮匠鋪東門、H3；名牌不擠'),
        ('V02', '站在廣場', 32.5, 28.5, 'day',
         '草稿虛線框；井、鎮衙 B、H1、H4；一畫面棟數 3–7'),
        ('V03', '石記鐵鋪外＋H6 疊加', 53.5, 39.5, 'day',
         '門前格亮度 ≥85%；H6 淡 0.32、不掀頂；爐棚不掀'),
        ('V04', '石記鐵鋪室內（夜、打烊、爐火未熄、門半開）', 53.0, 34.0, 'night',
         '同一畫面 lit 1.0／0.5／0 三級；10 件貨全可點；掀頂 0.25 s'),
        ('V05', '石記鐵鋪室內（白天營業）', 52.0, 33.5, 'day',
         '貨品框 ≥32 px、中心距 ≥32 不互疊；hover 跳 48×24 大圖（UI 層）；視野格對比 ≥3:1（影中）'),
        ('V06', '天星分號北後門＋後巷 R1', 12.5, 16.0, 'night',
         '▼ 後門記號；R1 全暗；(b) 淡 0.32'),
        ('V07', '北坡台地石階', 42.5, 11.5, 'day',
         '崖面 0.54×2、兩階石階、台上窯堆；台地頂緣亮邊'),
        ('V08', '西後巷 R2（夜）', 6.35, 40.0, 'night',
         'R2 全暗；夾邊（左側不露地圖外）'),
        ('V09', '東門陰影規則（H6 東門）', 60.5, 44.5, 'day',
         '東門前格＋外一格 ≥85%、門框亮邊 1 px；影 ≤3 格'),
        ('V10', '窯神廟台基', 18.5, 32.5, 'dusk',
         '台基 +1、台階前門格；南／東欄杆、西／北坡邊看起來走不上去（U6）；回春藥鋪東門'),
        ('V11', '東南坡＋稅卡（右下角夾邊）', 59.65, 47.65, 'day',
         '雙邊夾邊不露底；稅卡差役 10 格'),
        ('V12', '客棧 B＋H2（北排）', 50.0, 21.0, 'day',
         '客棧二樓留位不蓋；B 型門第 1 段淨寬 1.0（Q-U2 製作人第 2 段再定）'),
    ]
    camshots = []
    tgs = []
    for sid, name, c, r, mood, check in shots_spec:
        cc, rr = cl(c, r)
        tgs.append((round(cc, 2), round(rr, 2)))
        camshots.append(dict(
            id=sid, name=name, want_cell=[c, r],
            target_cell=[round(cc, 2), round(rr, 2)],
            clamped=(abs(cc - c) > 1e-6 or abs(rr - r) > 1e-6),
            target_world=[round(cc - CX, 3), 0.0, round(rr - CZ, 3)],
            mood=mood, check=check,
        ))
    assert len(set(tgs)) == len(tgs), '鏡位 target 重複：%s' % tgs
    return clamp, camshots, GROUND


def self_check(G, H, STAIR, blds, stairs):
    SLV = {tuple(cell): s['level'] for s in stairs for cell in s['cells']}

    def hgt(c, r):
        return SLV.get((c, r), H[r][c])

    def passable(a, b):
        (c1, r1), (c2, r2) = a, b
        if not (0 <= c2 < NC and 0 <= r2 < NR):
            return False
        if G[r2][c2] not in '.s':
            return False
        if (c1, r1) in STAIR or (c2, r2) in STAIR:
            return abs(hgt(c1, r1) - hgt(c2, r2)) <= 1.0
        return H[r1][c1] == H[r2][c2]

    def bfs(start):
        if not (0 <= start[0] < NC and 0 <= start[1] < NR) or G[start[1]][start[0]] not in '.s':
            return set()
        seen = {start}
        st = [start]
        while st:
            c, r = st.pop()
            for dc, dr in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nxt = (c + dc, r + dr)
                if nxt not in seen and passable((c, r), nxt):
                    seen.add(nxt)
                    st.append(nxt)
        return seen

    # gate: two rows south of paifang, on axis
    start = (32, 51)
    if G[start[1]][start[0]] not in '.s':
        # fallback: search nearby walkable
        for r in range(50, 54):
            for c in range(30, 35):
                if G[r][c] in '.s':
                    start = (c, r)
                    break
    reached = bfs(start)
    walkable = sum(1 for r in range(NR) for c in range(NC) if G[r][c] in '.s')
    unreachable = [(c, r) for r in range(NR) for c in range(NC) if G[r][c] in '.s' and (c, r) not in reached]
    # group unreachables by 4-connected
    groups = {}
    left = set(unreachable)
    gi = 0
    while left:
        a = left.pop()
        comp = {a}
        st = [a]
        while st:
            c, r = st.pop()
            for dc, dr in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nxt = (c + dc, r + dr)
                if nxt in left:
                    left.remove(nxt)
                    comp.add(nxt)
                    st.append(nxt)
        groups[f'g{gi}'] = dict(n=len(comp), sample=sorted(comp)[:8])
        gi += 1

    fronts = []
    for b in blds:
        fc, fr = b['door']['cell_front']
        code = G[fr][fc]
        fronts.append(dict(
            id=b['id'], facing=b['facing'], front=[fc, fr],
            code=code, reachable=(fc, fr) in reached,
        ))
    return dict(
        door_fronts=fronts,
        reachable_from_gate=len(reached),
        walkable=walkable,
        unreachable_sample=[list(x) for x in unreachable[:12]],
        unreachable_count=len(unreachable),
        unreachable_groups={k: dict(n=v['n'], sample=[list(x) for x in v['sample']]) for k, v in groups.items()},
        gate_start=list(start),
    ), reached


def official_walk_count_explain(G):
    """Recompute the 2134-style count (paifang blocked, scaled T2 edges, scaled S2) for the md."""
    # We'll just return occupancy walkable and notes; detailed explain is in md after we print stats.
    return sum(1 for r in range(NR) for c in range(NC) if G[r][c] in '.s')


def render_png(G, blds, props, streets, stairs, lamps, clamp):
    CSZ = 12
    ML, MT, MR, MB = 16, 36, 220, 16
    W, Himg = NC * CSZ + ML + MR, NR * CSZ + MT + MB
    img = Image.new('RGB', (W, Himg), (28, 24, 20))
    dr = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', 12, index=4)
        font_s = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', 9, index=4)
        font_t = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', 14, index=4)
    except Exception:
        font = font_s = font_t = ImageFont.load_default()

    colors = {
        '.': (196, 176, 140),
        'A': (132, 72, 48),
        'B': (96, 44, 44),
        'p': (80, 72, 96),
        'f': (120, 92, 52),
        's': (168, 160, 148),
        'i': (180, 96, 40),
        'e': (140, 128, 100),
    }
    # ground tint under walkable: we'll just use occupancy colors
    def xy(c, r):
        return ML + c * CSZ, MT + r * CSZ

    for r in range(NR):
        for c in range(NC):
            x, y = xy(c, r)
            dr.rectangle([x, y, x + CSZ - 1, y + CSZ - 1], fill=colors.get(G[r][c], (0, 0, 0)))
    # street overlay: thin outline already cell-filled; draw street rects faintly? skip
    # door fronts
    for b in blds:
        fc, fr = b['door']['cell_front']
        x, y = xy(fc, fr)
        dr.rectangle([x + 1, y + 1, x + CSZ - 2, y + CSZ - 2], outline=(255, 220, 40), width=2)
        # label at footprint
        f = b['footprint']
        lx, ly = xy(f['c0'], f['r0'])
        short = b['name'][:4]
        dr.text((lx + 2, ly + 2), short, fill=(255, 236, 210), font=font_s)
    # origin
    ox, oy = xy(CX, CZ)
    dr.line([ox, oy - 6, ox, oy + CSZ + 6], fill=(40, 180, 220), width=1)
    dr.line([ox - 6, oy, ox + CSZ + 6, oy], fill=(40, 180, 220), width=1)
    # lamps
    for l in lamps:
        c, r = l['cell']
        x, y = xy(c, r)
        dr.ellipse([x + 3, y + 3, x + CSZ - 4, y + CSZ - 4], outline=(255, 176, 80))
    # title + legend
    nwalk = sum(1 for r in range(NR) for c in range(NC) if G[r][c] in '.s')
    dr.text((ML, 8), f'炭窯鎮 66×54 佈局預覽（可走 {nwalk} 格；原點 33,27）', fill=(240, 230, 210), font=font_t)
    legend = [
        ('.', '可走地面'), ('s', '石階'), ('A', 'A 型建築'), ('B', 'B 型（客棧／鎮衙）'),
        ('i', '鐵鋪室內格'), ('p', '物件擋走'), ('f', '木柵'), ('e', '台基邊'),
    ]
    lx = ML + NC * CSZ + 12
    ly = MT
    dr.text((lx, ly), '圖例', fill=(240, 230, 210), font=font)
    ly += 18
    for ch, name in legend:
        dr.rectangle([lx, ly, lx + 12, ly + 12], fill=colors[ch], outline=(20, 16, 12))
        dr.text((lx + 18, ly - 1), name, fill=(230, 220, 200), font=font_s)
        ly += 16
    ly += 8
    dr.text((lx, ly), '黃框＝門前格', fill=(255, 220, 40), font=font_s)
    ly += 16
    dr.text((lx, ly), '青十字＝原點', fill=(40, 180, 220), font=font_s)
    ly += 16
    dr.text((lx, ly), '橙圈＝夜燈', fill=(255, 176, 80), font=font_s)
    img.save(OUT_PNG)
    return OUT_PNG, nwalk


def write_md(layout, assumed_lanes, nwalk, explain):
    blds = layout['buildings']
    lines = []
    a = lines.append
    a('# 炭窯鎮 66×54 擺放規格（與 huiyao-44x36-layout.json 同一 schema）')
    a('')
    a('2026-12-02 20:3x（台北）｜3D 技術美術｜給工程師。數值檔是 `layout/tanyao-66x54-layout.json`，由 `scale-eval/tools/make_tanyao_66x54.py` 依 `align_official.py` 實排產生；schema 對齊 `huiyao-44x36-layout.json`。驗收腳本 `scale-eval/tools/validate_tanyao_66x54.py`。預覽 `layout/tanyao-66x54-layout.png`。')
    a('')
    a('檔名用 tanyao 是依工程師指定；內容仍是灰窯鎮（huiyao）66×54 官方實排。')
    a('')
    a('## 相對 44×36 改了什麼')
    a('- 地圖 **66×54**（街寬 ×1.5 後再收南北向，使 10×7 民宅放得進）。原點 **(33, 27)**，x＝c−33、z＝r−27。鏡頭夾邊 **±26.65 / ±20.65**（地皮 82×70，視野半徑 14.35）。')
    a('- 13 棟官方外框合計 **990 格**：民宅 10×7、鐵鋪 12×10、客棧街上外框 12×10（獨立室內 16×12）、鎮衙街上外框 12×8（獨立室內 14×10）。門前格見 §10.1.3／`self_check.door_fronts`。')
    a('- 街道：R1 (5,14,57,3)、main (5,26,57,3)、L1/軸/L2 寬 3、S3 寬 2、廣場 (21,25,23,7)。處處淨寬 ≥2（客棧北緣吃掉 R1 r=16 的 c=47–58，該段剩 2）。')
    a('- 客棧、鎮衙的門是進獨立室內場景的入口（`roof_lift=false`）。可偷的店（天星／藥鋪／皮匠／鐵鋪）`roof_lift=true`（DECISIONS-v2 Q8；44×36 當時只有鐵鋪是 true）。民宅門前格仍在，室內「門畫關」。')
    a('- 天星北後門仍在，門前格 (12,16) 落在 R1。窯神廟在 T2（+1）。')
    a('- T2＝廟外框 (10,29,8,6)。不可再留南墊（緊接救苦棚）或北墊（緊接主街）。西／南／東的坡邊與欄杆都改世界座標、不佔格：若西坡邊佔 c=9，會封死棚戶與廟之間的走廊，西南巷約 51 格從鎮口走不到。`align_official.py` 裡 T2 曾寫 (10,29,8,8)，會與救苦棚重疊，本檔已改。')
    a('- S2 石階改為門前 3 格 (18,31–33)，不用軸映射（映射會沿 L1 拉長並碰到救苦棚北緣）。S1／S3、T1／T3、窯堆、木柵是 ×1.5 軸映射。')
    a(f'- 可走格（occupancy `.`＋`s`）＝**{nwalk}**。' + explain)
    a('')
    a('## 座標與怎麼套')
    a('- 格 c 往東、r 往南，66×54。世界 x＝c−33、z＝r−27 是格的西北角；格中心是 (c−32.5, r−26.5)。y 往上，1 格＝1 單位，1 級高 0.54。')
    a('- `heightmap`／`occupancy`／`night_lit`／`ground_material` 都是 54 行、每行 66 字元。移動規則與 44×36 相同（寫在 `move_rule`）。')
    a('- 地面材質請用 `ground_material`，不要直接把 `streets` 矩形疊起來畫。')
    a('')
    a('## 13 棟')
    a('| id | GD | 名稱 | 佔格 c0,r0 w×d | 級 | 層 | 門向 | 門格 → 門前格 | 室內 |')
    a('|---|---|---|---|---|---|---|---|---|')
    for b in blds:
        f = b['footprint']
        d = b['door']
        a(f"| `{b['id']}` | {b['gd'] or '—'} | {b['name']} | {f['c0']},{f['r0']} {f['w']}×{f['d']} | {b['level']} | {b['floors']} | {b['facing']} | ({d['cell_inside'][0]},{d['cell_inside'][1]}) → ({d['cell_front'][0]},{d['cell_front'][1]}) | {b['interior']} |")
    a('')
    a('南門 7 棟、東門 6 棟。只有天星有北後門。鐵鋪室內細排見 `gd05-smith-interior-v2.json`（本欄仍指向 v1 檔名以求欄位相容，v2 另存）。')
    a('')
    a('## 按比例放大或沿用、沒有 66×54 新定義的欄位')
    a('- **外觀**：`wall_mat`／`roof`／`tile`／`floors`／`wall_h`／門的 `clear_width` `height` `leaf_thick` `hinge` `states_deg`，全部沿用 44×36，不另定。')
    a('- **夜燈 `lamps`／`night_lit`**：15 盞位置由 44×36 軸映射後吸到最近的非建築格；`FORGE_OUT` 放在爐棚 (59,32)。半徑 3、顏色沿用。此為沿用＋吸附，不是新的燈光設計。')
    a(f"- **後巷 R2–R4**：{assumed_lanes}。R1＝街道 R1。與 44×36 一樣，後巷矩形是邏輯廊道，可與建築佔格重疊。")
    a('- **`camera_shots`**：12 個鏡位改對到新地標（牌坊、廣場心、鐵鋪門／室內、後門、S1、夾邊、廟門、客棧），`check` 文案沿用；V08／V11 落在新夾邊。屬對位後的沿用，不是新分鏡。')
    a('- **T1／T3、窯堆、木柵、S1／S3**：×1.5 軸映射。S1 變成 4 格、S3 變成 2×4。')
    a('- **`fence_mat`／`lamp_mats`／`terrace_mats`／`building_slots`／`occupancy_legend`／`move_rule`／`ground_*` 說明**：沿用。')
    a('- **民宅仍不可入**（門畫關）；鐵鋪 v1 室內檔仍是 5×4，12×10 細排不覆蓋 v1。')
    a('- **hut_gd12** 在本實排是 **4×5**（44×36 為 3×3 的軸映射／實排），不是 ALIGN 文字裡的 3×3。仍標不可入。')
    a('')
    a('## 鏡頭夾邊')
    a(f"- 目標夾在 c ∈ {layout['camera_clamp']['target_c']}、r ∈ {layout['camera_clamp']['target_r']}，世界 x ∈ {layout['camera_clamp']['target_world_x']}、z ∈ {layout['camera_clamp']['target_world_z']}。")
    a('- 怎麼來的：視野半徑 14.35；地圖每邊補 8 格，地皮 82×70；原點 (33, 27)。')
    a('')
    open(OUT_MD, 'w').write('\n'.join(lines) + '\n')


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    blds = build_buildings()
    props = build_props()
    fences = build_fences()
    terraces = build_terraces()
    stairs = build_stairs()
    streets = build_streets()
    lanes, assumed, raw_lanes = build_lanes(blds, props)
    # preliminary occupancy without lamps (lamps don't stamp occupancy)
    # need G to snap lamps: build once with empty lamps then rebuild lit
    Gtmp, Htmp, STAIRtmp, *_ = build_grids(blds, props, fences, terraces, stairs, lamps=[], lanes=lanes)
    lamps = place_lamps(Gtmp)
    G, H, STAIR, occupancy, heightmap, night_lit, gm, edge_cells = build_grids(
        blds, props, fences, terraces, stairs, lamps, lanes)
    clamp, camshots, GROUND = build_clamp_and_shots()
    sc, reached = self_check(G, H, STAIR, blds, stairs)
    nwalk = sc['walkable']

    # explain vs 2134
    # official script: paifang stamped 'o' (blocked, 6 cells); scaled T2 edges as 'e' on .mlp; scaled S2
    official_e = set()
    t2_old = next(t for t in L44['terraces'] if t['id'] == 'T2')
    for key in ('railing', 'slope'):
        official_e |= map_cells(list(map(tuple, t2_old['edge_treatment']['cells'][key])))
    # cells that official would mark e (if not later covered by building/prop as in official order: e before props/buildings)
    # official walk excluded e, o, k, f, A
    # Our walk excludes e, p, f, A, B, i (paifang not p)
    paifang = next(p for p in props if p['id'] == 'paifang')['footprint']
    pf_cells = paifang['w'] * paifang['d']
    our_e = len(edge_cells)
    explain = (
        f'官方 `align_official.py` 報 2134（牌坊 3×2＝{pf_cells} 格被腳本誤標擋走、T2 邊用 44×36 軸映射、S2 用映射 8 格）。'
        f'本檔依 44×36 schema：牌坊可走、T2 邊（含西坡）都不佔格（佔 c=9 會封死西南巷）、S2 為門前 3 格。'
        f'可走格若不是 2134，差在上述佔格規則，不是路網重排。'
        f'（self_check.walkable={nwalk}，gate={sc["gate_start"]}，unreachable={sc["unreachable_count"]}。）'
    )

    layout = dict(
        schema='shl.layout.v1',
        version='1.1.0',
        generated='2026-12-02 20:3x TA（66×54 官方實排；schema 對齊 huiyao-44x36-layout.json）',
        basis=list(L44['basis']) + [
            '/workspace/shanhailu_gridmap_eval/scale-eval/tools/align_official.py',
            '/workspace/shanhailu_gridmap_eval/scale-eval/DECISIONS-v2.md',
            '/workspace/shanhailu_gridmap_eval/stage1/layout/huiyao-44x36-layout.json',
        ],
        coords=dict(
            grid='c 往東(+x)、r 往南(+z)；66×54',
            world='x=c-33, z=r-27（格西北角）；格中心 (c-32.5, r-26.5)；y 往上；1 格=1 單位',
            level_h=LV, wall_h=WALL, ground=GROUND,
        ),
        buildings=blds, terraces=terraces, stairs=stairs, streets=streets,
        back_lanes=lanes, props=props, fences=fences, lamps=lamps,
        heightmap=heightmap, occupancy=occupancy,
        occupancy_legend=L44['occupancy_legend'],
        move_rule=L44['move_rule'],
        night_lit=night_lit,
        material_slots_note=L44['material_slots_note'],
        building_slots=L44['building_slots'],
        fence_mat=L44['fence_mat'], lamp_mats=L44['lamp_mats'],
        terrace_mats=L44['terrace_mats'],
        ground_slots=L44['ground_slots'],
        ground_material=gm,
        ground_material_legend=L44['ground_material_legend'],
        ground_material_note=L44['ground_material_note'],
        camera_clamp=clamp, camera_shots=camshots,
        self_check=sc,
    )
    # key order already matches 44×36
    json.dump(layout, open(OUT_JSON, 'w'), ensure_ascii=False, indent=1)
    assumed_txt = '；'.join(f"{k} {v}（映射後 {raw_lanes[k]}）" if k in raw_lanes else f"{k} {v}" for k, v in assumed.items()) if assumed else '（無）'
    # assumed is R2-R4 descriptions
    assumed_txt = '、'.join(
        f"{k}＝{lanes[k]}（" + assumed.get(k, '官方街道') + f"；映射矩形 {raw_lanes.get(k, '—')}）"
        for k in ('R2', 'R3', 'R4')
    )
    write_md(layout, assumed_txt, nwalk, explain)
    png, _ = render_png(G, blds, props, streets, stairs, lamps, clamp)
    cnt = {k: sum(row.count(k) for row in G) for k in '.ABpfsie'}
    print('wrote', OUT_JSON)
    print('wrote', OUT_MD)
    print('wrote', png)
    print('occupancy', cnt)
    print('walkable', nwalk, 'buildings', sum(b['footprint']['w'] * b['footprint']['d'] for b in blds))
    print('self_check unreachable', sc['unreachable_count'], 'from_gate', sc['reachable_from_gate'])
    print('door fronts', [(d['id'], d['front'], d['code'], d['reachable']) for d in sc['door_fronts']])
    print('clamp', clamp)
    print('T2 edge cells', edge_cells)
    print('lanes', lanes)
    print('lamps', [(l['id'], l['cell']) for l in lamps])
    # street min clear
    def street_widths():
        out = {}
        for k, (c0, r0, w, d) in STREETS.items():
            if k in ('L1', 'L2', 'axis'):
                widths = [sum(1 for c in range(c0, c0 + w) if G[r][c] in '.s') for r in range(r0, r0 + d)]
                out[k] = dict(planned=w, min_clear=min(widths) if widths else 0)
            else:
                widths = [sum(1 for r in range(r0, r0 + d) if G[r][c] in '.s') for c in range(c0, c0 + w)]
                out[k] = dict(planned=d, min_clear=min(widths) if widths else 0)
        return out
    print('streets', street_widths())

if __name__ == '__main__':
    main()
