# -*- coding: utf-8 -*-
"""把 blender/shl_geom.py 的家具零件、門片、T2 台基邊，匯出成語言無關的 specs/furniture-parts.json（純 Python，不靠 bpy）。
three.js 端：每個 box 用 BoxGeometry(size) 放到 center（零件座標，原點＝底面中心，正面朝 +z＝南），再照 interior JSON 的 rotY_deg 轉、平移到 box_local 中心；
skip 的面不要畫（看不到的底面等）；cylinder 用 CylinderGeometry(r, r, h, seg)；同材質槽 mergeGeometries。"""
import json, os, sys
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); sys.path.insert(0, os.path.join(H, 'blender'))
import shl_geom as G
r4 = lambda v: round(v, 4)
def mesh_entry(m):
    x0, y0, z0, x1, y1, z1 = m.bbox(); nf = len(m.f)
    if m.name.startswith('bucket'):
        return dict(type='cylinder', name=m.name, mat=m.mat, center=[r4((x0 + x1) / 2), r4(y0), r4((z0 + z1) / 2)], r=r4((x1 - x0) / 2 / 0.9239 if nf > 1 else (x1 - x0) / 2),
                    h=r4(y1 - y0), seg=8, caps=(len(m.f) == 9), tris=m.tris())
    if len(m.f) <= 6 and all(len(f) == 4 for f in m.f):
        allf = {'top', 'bottom', 'n', 's', 'e', 'w'}; present = set()
        for f in m.f:
            pts = [m.v[i] for i in f]; xs, ys, zs = zip(*pts)
            if max(ys) - min(ys) < 1e-9: present.add('top' if abs(ys[0] - y1) < 1e-9 else 'bottom')
            elif max(xs) - min(xs) < 1e-9: present.add('e' if abs(xs[0] - x1) < 1e-9 else 'w')
            else: present.add('s' if abs(zs[0] - z1) < 1e-9 else 'n')
        return dict(type='box', name=m.name, mat=m.mat, center=[r4((x0 + x1) / 2), r4((y0 + y1) / 2), r4((z0 + z1) / 2)], size=[r4(x1 - x0), r4(y1 - y0), r4(z1 - z0)],
                    skip=sorted(allf - present), tris=m.tris())
    return dict(type='mesh', name=m.name, mat=m.mat, verts=[[r4(c) for c in v] for v in m.v], faces=[list(f) for f in m.f], tris=m.tris())
P = json.load(open(os.path.join(H, 'params', 'stage1-params.json')))
out = dict(schema='shl.parts.v1', version='1.1（2026-12-02 17:4x）', units='1 單位＝1 格；零件座標原點＝底面中心，x 東、y 上、z 南（正面朝 +z）',
           uv='世界對齊，每單位 16 texel（PPU 16）；材質槽對應 32×32 母檔（NearestFilter、RepeatWrapping）',
           material_slots_ref='params/stage1-params.json → material_slots（槽名 → 佔位色／之後換 AD 貼圖）', parts={}, extra={})
for pid, spec in G.PARTS_SPEC.items():
    ms = G.part_meshes(pid)
    out['parts'][pid] = dict(name=spec['name'], size=list(spec['size']), tri_max=spec['tri_max'], tris=sum(m.tris() for m in ms), sight=spec['sight'], pieces=[mesh_entry(m) for m in ms])
leaf = G.box('door_leaf', 'plank', -1.0, 0, -0.03, 0, 2.07, 0.03)
out['extra']['door_leaf'] = dict(note='門片：樞軸在原點、往 −x 長 1.0；鐵鋪樞軸東側、貼圖左右鏡像（A3）；掀頂時高削到 0.54 並加牆帽（A4）', pieces=[mesh_entry(leaf), mesh_entry(G.door_leaf_cap(1.0, 0.06, 0.54))])
L = json.load(open(os.path.join(H, 'layout', 'huiyao-44x36-layout.json')))
t2 = next(t for t in L['terraces'] if t.get('edge_treatment'))
em = G.terrace_edge_meshes(t2, L['coords']['level_h'])
out['extra']['T2_edge'] = dict(note='世界座標（x=c−22、z=r−18）。台地本體西、北各縮 0.5 後再建；坡邊為楔形 mesh、欄杆柱與橫木為 box（材質槽 wb_fence＝木柵同材質）',
                               tris=sum(m.tris() for m in em), pieces=[mesh_entry(m) for m in em])
used = sorted({p['mat'] for v in out['parts'].values() for p in v['pieces']} | {p['mat'] for v in out['extra'].values() for p in v['pieces']})
slots = P.get('material_slots', {})
missing = [m for m in used if m not in slots]
out['material_slots_used'] = used
json.dump(out, open(os.path.join(H, 'specs', 'furniture-parts.json'), 'w'), ensure_ascii=False, indent=1)
print('parts', {k: v['tris'] for k, v in out['parts'].items()}, 'T2', out['extra']['T2_edge']['tris'], 'slots used', used, 'missing', missing)
