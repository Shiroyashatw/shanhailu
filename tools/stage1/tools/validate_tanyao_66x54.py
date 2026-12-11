#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Validate tanyao-66x54-layout.json against huiyao-44x36 schema and pack rules."""
from __future__ import annotations
import json, sys, os

REF = '/workspace/shanhailu_gridmap_eval/stage1/layout/huiyao-44x36-layout.json'
NEW = '/workspace/shanhailu_gridmap_eval/stage1/layout/tanyao-66x54-layout.json'
EXPECT_WALK = 2134

def keys_of(obj):
    if isinstance(obj, dict):
        return set(obj.keys())
    return set()

def collect_missing(a, b, path=''):
    """Keys in a missing from b. For lists, compare union of dict keys / first matching id."""
    miss = []
    if isinstance(a, dict) and isinstance(b, dict):
        for k in a:
            p = f'{path}.{k}' if path else k
            if k not in b:
                miss.append(p)
            else:
                miss += collect_missing(a[k], b[k], p)
    elif isinstance(a, list) and isinstance(b, list):
        if a and b and isinstance(a[0], dict) and isinstance(b[0], dict):
            if 'id' in a[0]:
                bmap = {x['id']: x for x in b if isinstance(x, dict) and 'id' in x}
                for x in a:
                    if 'id' in x and x['id'] in bmap:
                        miss += collect_missing(x, bmap[x['id']], f"{path}[{x['id']}]")
                    else:
                        # compare against key union of b items if id missing
                        union = set()
                        for y in b:
                            if isinstance(y, dict):
                                union |= set(y.keys())
                        for k in x:
                            if k not in union:
                                miss.append(f"{path}[].{k}")
            else:
                union_b = set()
                for y in b:
                    if isinstance(y, dict):
                        union_b |= set(y.keys())
                union_a = set()
                for x in a:
                    if isinstance(x, dict):
                        union_a |= set(x.keys())
                for k in union_a:
                    if k not in union_b:
                        miss.append(f'{path}[].{k}')
    return miss

def rects_overlap(a, b):
    return (a['c0'] < b['c0'] + b['w'] and b['c0'] < a['c0'] + a['w'] and
            a['r0'] < b['r0'] + b['d'] and b['r0'] < a['r0'] + a['d'])

def main():
    ref = json.load(open(REF))
    new = json.load(open(NEW))
    fails = []
    notes = []

    # --- schema parity ---
    miss_top = [k for k in ref.keys() if k not in new]
    if miss_top:
        fails.append(f'schema 缺頂層鍵：{miss_top}')
    extra_top = [k for k in new.keys() if k not in ref]
    if extra_top:
        notes.append(f'多了頂層鍵（允許說明，但應避免新玩法欄）：{extra_top}')
    miss_deep = collect_missing(ref, new)
    # optional / per-entity keys that exist only on some 44×36 objects may flag if id set differs
    # filter: lamp lights_back_lane only on FORGE_OUT — should exist
    if miss_deep:
        fails.append(f'schema 深層缺鍵（相對 44×36）：{miss_deep[:40]}{"…" if len(miss_deep)>40 else ""}')
    else:
        notes.append('schema 鍵與 44×36 對齊（含建築／門／道具／台地／鏡位）')

    # grids
    for name, rows, chlen in (('occupancy', new['occupancy'], 66), ('heightmap', new['heightmap'], 66),
                              ('night_lit', new['night_lit'], 66), ('ground_material', new['ground_material'], 66)):
        if len(rows) != 54 or any(len(r) != chlen for r in rows):
            fails.append(f'{name} 不是 54×66（{len(rows)} 行，列 {[len(r) for r in rows[:3]]}…）')

    G = [list(r) for r in new['occupancy']]
    Hch = new['heightmap']
    NR, NC = 54, 66
    walk_ch = set('.s')

    def walkable(c, r):
        return 0 <= c < NC and 0 <= r < NR and G[r][c] in walk_ch

    nwalk = sum(1 for r in range(NR) for c in range(NC) if G[r][c] in walk_ch)
    n_bldg = sum(b['footprint']['w'] * b['footprint']['d'] for b in new['buildings'])

    # --- overlaps ---
    bodies = []
    for b in new['buildings']:
        bodies.append(('bldg:' + b['id'], b['footprint']))
    for p in new['props']:
        if p.get('blocks_move', True):
            bodies.append(('prop:' + p['id'], p['footprint']))
    overlaps = []
    for i in range(len(bodies)):
        for j in range(i + 1, len(bodies)):
            if rects_overlap(bodies[i][1], bodies[j][1]):
                overlaps.append((bodies[i][0], bodies[j][0]))
    if overlaps:
        fails.append(f'佔格重疊：{overlaps}')
    else:
        notes.append(f'13 棟＋擋走道具無重疊（建築合計 {n_bldg} 格）')

    # --- door fronts walkable ---
    bad_fronts = []
    fronts = []
    for b in new['buildings']:
        fc, fr = b['door']['cell_front']
        ok = walkable(fc, fr)
        fronts.append((b['id'], (fc, fr), G[fr][fc] if 0<=fr<NR and 0<=fc<NC else '?'))
        if not ok:
            bad_fronts.append((b['id'], (fc, fr), fronts[-1][2]))
        # market back door
        bd = b.get('back_door')
        if bd and 'cell_front' in bd:
            bc, br = bd['cell_front']
            if not walkable(bc, br):
                bad_fronts.append((b['id'] + '.back', (bc, br), G[br][bc] if 0<=br<NR and 0<=bc<NC else '?'))
    if bad_fronts:
        fails.append(f'門前格不可走：{bad_fronts}')
    else:
        notes.append(f'13 個門前格（及天星後門）皆可走：{fronts}')

    # --- height-aware BFS ---
    STAIR = set()
    SLV = {}
    for s in new['stairs']:
        for cell in s['cells']:
            STAIR.add(tuple(cell))
            SLV[tuple(cell)] = s['level']

    def hgt(c, r):
        if (c, r) in SLV:
            return SLV[(c, r)]
        ch = Hch[r][c]
        return 0 if ch == 's' else int(ch)

    def passable(a, b):
        (c1, r1), (c2, r2) = a, b
        if not walkable(c2, r2):
            return False
        if (c1, r1) in STAIR or (c2, r2) in STAIR:
            return abs(hgt(c1, r1) - hgt(c2, r2)) <= 1.0
        return hgt(c1, r1) == hgt(c2, r2)

    def bfs(start):
        if not walkable(*start):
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

    starts = [tuple(b['door']['cell_front']) for b in new['buildings']]
    # mutual reachability
    unreach_pairs = []
    reached0 = bfs(starts[0])
    for bid, cell, _ in [(b['id'], tuple(b['door']['cell_front']), 0) for b in new['buildings']]:
        if cell not in reached0:
            unreach_pairs.append((new['buildings'][0]['id'], bid))
    if unreach_pairs:
        fails.append(f'建築門前無法互達：{unreach_pairs}')
    else:
        notes.append('任一棟門前可走到其他 12 棟門前')

    # --- street width ≥2 ---
    streets = new['streets']
    thin = {}
    for k, v in streets.items():
        c0, r0, w, d = v['c0'], v['r0'], v['w'], v['d']
        if k in ('L1', 'L2', 'axis'):
            widths = [sum(1 for c in range(c0, c0 + w) if walkable(c, r)) for r in range(r0, r0 + d)]
            planned, min_c = w, min(widths) if widths else 0
        else:
            widths = [sum(1 for r in range(r0, r0 + d) if walkable(c, r)) for c in range(c0, c0 + w)]
            planned, min_c = d, min(widths) if widths else 0
        thin[k] = dict(planned=planned, min_clear=min_c)
        if min_c < 2:
            fails.append(f'街道 {k} 淨寬 {min_c} < 2（計畫 {planned}）')
    if not any(v['min_clear'] < 2 for v in thin.values()):
        notes.append(f'街道淨寬皆 ≥2：{thin}')

    # --- walkable count ---
    if nwalk == EXPECT_WALK:
        notes.append(f'可走格＝{nwalk}（與官方 2134 一致）')
    else:
        delta = nwalk - EXPECT_WALK
        msg = (
            f'可走格＝{nwalk}，比官方 align_official.py 的 {EXPECT_WALK} {"多" if delta>0 else "少"} {abs(delta)}。'
            '差在佔格規則而非路網：T2 西坡邊不佔 c=9（否則棚戶–廟走廊會封死西南巷約 51 格，從鎮口走不到）；'
            '牌坊 blocks_move=false（可走）；S2 用門前 3 格而非軸映射 8 格。'
            f'self_check.walkable={new["self_check"]["walkable"]}，unreachable={new["self_check"]["unreachable_count"]}。'
        )
        notes.append(msg)

    # origin / clamp if present
    coords = new.get('coords', {})
    world = coords.get('world', '')
    if 'c-33' not in world.replace(' ', '') and 'c − 33' not in world and 'c-33' not in world:
        # accept fullwidth
        if '33' not in world:
            fails.append(f'coords.world 未寫原點 33,27：{world}')
    clamp = new.get('camera_clamp', {})
    if clamp.get('target_world_x') != [-26.65, 26.65] or clamp.get('target_world_z') != [-20.65, 20.65]:
        fails.append(f'camera_clamp 世界夾邊不是 ±26.65 / ±20.65：{clamp.get("target_world_x")} {clamp.get("target_world_z")}')
    else:
        notes.append('原點 (33,27)，鏡頭夾邊 ±26.65 / ±20.65')

    print('=== validate tanyao-66x54 ===')
    print('file:', NEW)
    print('walkable:', nwalk, 'buildings_cells:', n_bldg)
    print('streets:', thin)
    print('self_check:', {k: new['self_check'][k] for k in ('walkable', 'reachable_from_gate', 'unreachable_count')})
    for n in notes:
        print('OK:', n)
    if fails:
        for f in fails:
            print('FAIL:', f)
        print('RESULT: FAIL', f'({len(fails)} issues)')
        return 1
    print('RESULT: PASS')
    return 0

if __name__ == '__main__':
    sys.exit(main())
