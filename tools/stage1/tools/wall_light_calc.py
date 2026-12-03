#!/usr/bin/env python3
"""室內牆面／地面受光倍數（2026-12-02）。照遊戲 three r147 Lambert（legacy lights）：
亮度＝Σ 方向光 I×色亮度×max(0,N·L) ＋ 天光 mix(地色, 天色, 0.5·n.y+0.5)×I ＋ 點光 I×N·L×(1−d/dist)^decay。
色亮度用 Rec.709 係數。數值來源：src/js/stage3d_data.js MOOD（day/night）、params main_light、interior lights。輸出 lighting/wall-light-multipliers.json。"""
import json, os, math
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
P = json.load(open(os.path.join(H, 'params', 'stage1-params.json')))
I = json.load(open(os.path.join(H, 'interior', 'gd05-smith-interior.json')))
def lum(h): h = h.lstrip('#'); r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b
L = P['main_light']['dir_to_light']
MOOD = {'day': dict(sun=('#ffecd0', 1.05), hemi=('#bccbe0', '#6e5c4c', 0.78)),
        'night': dict(sun=('#7a90c8', 0.26), hemi=('#24304c', '#120e0c', 0.30))}
FACES = {'floor': (0, 1, 0), 'N_wall_inner(朝南)': (0, 0, 1), 'W_wall_inner(朝東)': (1, 0, 0),
         'S_wall_inner(朝北，削到0.54)': (0, 0, -1), 'E_wall_inner(朝西，削到0.54)': (-1, 0, 0), 'top_face(牆帽／檯面)': (0, 1, 0)}
SHADOW_FLOOR = P['shadow_rules']['R2_shadow_floor']['ground_min']
out = {'model': __doc__.strip(), 'dir_to_light': L, 'moods': {}}
for m, c in MOOD.items():
    sun = lum(c['sun'][0]) * c['sun'][1]; sky, gnd, hi = lum(c['hemi'][0]), lum(c['hemi'][1]), c['hemi'][2]
    rows = {}
    for f, n in FACES.items():
        nl = max(0.0, sum(a * b for a, b in zip(n, L))); hemi = hi * (gnd + (sky - gnd) * (0.5 * n[1] + 0.5))
        lit = hemi + sun * nl; shade = hemi
        if f == 'floor': shade = max(hemi, SHADOW_FLOOR * lit)   # R2 只管地面
        rows[f] = dict(NdotL=round(nl, 3), hemi=round(hemi, 3), sun=round(sun * nl, 3), lit=round(lit, 3), in_shadow=round(shade, 3))
    fl = rows['floor']
    for f, r in rows.items():
        r['vs_floor_lit'] = round(r['lit'] / fl['lit'], 2); r['vs_floor_shadow'] = round(r['in_shadow'] / fl['in_shadow'], 2)
    out['moods'][m] = rows
# 夜：爐火點光（只看幾何：N·L×衰減，decay 1.2、dist＝半徑 2 格），相對「爐下 1 格的地面」
fz = next(l for l in I['lights'] if l['id'] == 'forge_fire'); p0 = fz['pos_local']; dist = fz['radius_cells']; dec = 1.2
def pl(pt, n):
    d = [p0[i] - pt[i] for i in range(3)]; r = math.sqrt(sum(x * x for x in d)) or 1e-6
    nl = max(0.0, sum(n[i] * d[i] / r for i in range(3))); return nl * max(0.0, 1 - r / dist) ** dec
WT = 0.1875
ref = pl((p0[0] + 1.0, 0.0, p0[2]), (0, 1, 0))
samp = {'floor': [((x + .5), 0, (z + .5)) for x in range(5) for z in range(4)],
        'N_wall_inner(朝南)': [(x / 4, y, WT) for x in range(1, 20) for y in (0.3, 0.8, 1.3, 1.8)],
        'W_wall_inner(朝東)': [(WT, y, z / 4) for z in range(1, 16) for y in (0.3, 0.8, 1.3, 1.8)]}
nrm = {'floor': (0, 1, 0), 'N_wall_inner(朝南)': (0, 0, 1), 'W_wall_inner(朝東)': (1, 0, 0)}
fo = {}
for k, pts in samp.items():
    v = [pl(p, nrm[k]) / ref for p in pts]; lit = [x for x in v if x > 0.01]
    fo[k] = dict(max=round(max(v), 2), mean_lit_part=round(sum(lit) / len(lit), 2) if lit else 0, lit_share=round(len(lit) / len(v), 2))
out['night_forge_geom'] = dict(ref='爐下東 1 格地面＝1.0', pos_local=p0, dist=dist, decay=dec, faces=fo)
json.dump(out, open(os.path.join(H, 'lighting', 'wall-light-multipliers.json'), 'w'), ensure_ascii=False, indent=1)
for m, rows in out['moods'].items():
    print(m); [print(' ', f, r) for f, r in rows.items()]
print(out['night_forge_geom'])
