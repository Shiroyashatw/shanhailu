#!/usr/bin/env python3
"""資料自檢（第 1 段 three.js 直建用）。每次改 JSON 後跑；有錯 exit 1。
檢查：物件都有合法材質槽、鏡位 target 不重複、地面／佔格代碼合法、家具零件都在 furniture-parts.json、
貨品框不重疊且框中心距 ≥32、掀頂三態不被擋、色票 hex 合法、對比度 ≥3。"""
import json, os, re, sys
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
J = lambda p: json.load(open(os.path.join(H, p)))
P = J('params/stage1-params.json'); L = J('layout/huiyao-44x36-layout.json'); I = J('interior/gd05-smith-interior.json')
F = J('specs/furniture-parts.json'); C = J('contrast-results.json')
SL = set(P['material_slots']); err = []; ok = []
def slot(s, where):
    if s not in SL: err.append('%s：材質槽 %r 不在 params.material_slots' % (where, s))
for b in L['buildings']:
    for k in ('wall_mat', 'tile'):
        if b.get(k): slot(b[k], 'building %s.%s' % (b['id'], k))
for k, v in L['building_slots'].items():
    if not v.endswith('欄'): slot(v, 'building_slots.' + k)
for p in L['props']:
    if not p.get('mat_slots'): err.append('prop %s 沒有 mat_slots' % p['id'])
    for k, v in (p.get('mat_slots') or {}).items(): slot(v, 'prop %s.%s' % (p['id'], k))
slot(L['fence_mat'], 'fence_mat')
for d in ('lamp_mats', 'terrace_mats', 'ground_slots'):
    for k, v in L[d].items(): slot(v, '%s.%s' % (d, k))
for name, part in F['parts'].items():
    for pc in part['pieces']: slot(pc['mat'], 'furniture-parts %s.%s' % (name, pc['name']))
ok.append('材質槽：%d 個槽，全部物件都對得到' % len(SL) if not any('材質槽' in e or 'mat_slots' in e for e in err) else '材質槽有錯')
tg = {}
for s in L['camera_shots']:
    t = tuple(s['target_world']); tg.setdefault(t, []).append(s['id'])
dup = {k: v for k, v in tg.items() if len(v) > 1}
if dup: err.append('鏡位 target 重複：%s' % dup)
else: ok.append('鏡位 target：%d 個都不重複' % len(L['camera_shots']))
og = set(L['occupancy_legend']); gm = set(L['ground_material_legend'])
bad_o = {ch for row in L['occupancy'] for ch in row} - og; bad_g = {ch for row in L['ground_material'] for ch in row} - gm
if bad_o: err.append('occupancy 有沒定義的代碼 %s' % bad_o)
if bad_g: err.append('ground_material 有沒定義的代碼 %s' % bad_g)
if len(L['occupancy']) != len(L['ground_material']) or any(len(a) != len(b) for a, b in zip(L['occupancy'], L['ground_material'])):
    err.append('occupancy 和 ground_material 尺寸不同')
if not (bad_o or bad_g): ok.append('佔格／地面代碼合法（%d×%d）' % (len(L['occupancy'][0]), len(L['occupancy'])))
for f in I['furniture']:
    if f.get('part') and f['part'] not in F['parts']: err.append('家具 %s 的零件 %s 不在 furniture-parts.json' % (f['id'], f['part']))
ok.append('室內家具零件：%d 件都找得到' % len(I['furniture']))
if I['click_overlaps']: err.append('貨品點擊框重疊：%s' % I['click_overlaps'])
mn = min(p['center_dist'] for p in I['click_pairs_min'])
if mn < 32: err.append('貨品框中心距最小 %.1f < 32' % mn)
for g in I['goods']:
    xs = [p[0] for p in g['click_poly_px']]; ys = [p[1] for p in g['click_poly_px']]
    if max(xs) - min(xs) < 32 - 0.5 or max(ys) - min(ys) < 32 - 0.5: err.append('貨品 %s 點擊框小於 32' % g['id'])
occ = {ds: [k for k, v in o.items() if v['occluded_pct'] > 0] for ds, o in I['occlusion_by_door_state'].items()}
if any(occ.values()): err.append('掀頂後被擋：%s' % occ)
if not any(e.startswith('貨品') or e.startswith('掀頂') for e in err): ok.append('貨品：%d 件，框不重疊、最小中心距 %.1f、三態 0%% 遮擋' % (len(I['goods']), mn))
hx = re.compile(r'^#[0-9a-fA-F]{6}$'); nhex = 0
def walk(o, p):
    global nhex
    if isinstance(o, dict): [walk(v, p + '.' + k) for k, v in o.items()]
    elif isinstance(o, list): [walk(v, p) for v in o]
    elif isinstance(o, str) and o.startswith('#') and len(o) <= 9:
        nhex += 1
        if not hx.match(o): err.append('色票格式錯：%s = %s' % (p, o))
walk(P['palette'], 'palette'); walk(P['material_slots'], 'material_slots')
ok.append('色票 hex：%d 個' % nhex)
w = min(v['worst'] for v in C['dual'].values())
if w < 3: err.append('雙色描邊最差對比 %.2f < 3' % w)
else: ok.append('對比度：雙色最差 %.2f ≥3' % w)
for s in ok: print('OK ', s)
for e in err: print('ERR', e)
print('結果：%s（%d 項錯）' % ('通過' if not err else '沒過', len(err)))
sys.exit(1 if err else 0)
