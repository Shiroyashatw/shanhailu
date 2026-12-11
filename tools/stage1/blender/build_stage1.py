# -*- coding: utf-8 -*-
"""《山海錄》第 1 段 TA 素材腳本（Blender 3.6–4.x，背景模式）。
用法（雲端，於 stage1/blender/ 目錄）：
  blender -b --factory-startup -P build_stage1.py -- --what all --out ../out_blender
  blender -b --factory-startup -P build_stage1.py -- --what parts  --out ../out_blender
  blender -b --factory-startup -P build_stage1.py -- --what town   --out ../out_blender [--engine CYCLES]
  blender -b --factory-startup -P build_stage1.py -- --what interior --out ../out_blender
產出：parts/*.glb、town_whitebox_44x36.glb、gd05_smith_interior.glb、previews/*.png、build_report.json。
規則：三.js 座標 (x 東, y 上, z 南) → Blender (X=x, Y=-z, Z=y)；glTF 匯出 +Y up 會轉回 three.js。
貼圖：每材質 32×32 母檔（PPU 16＝2×2 單位），Image Texture 插值 Closest → glTF sampler NEAREST；世界對齊 UV。
不在本機跑：本機只 py_compile。
"""
import sys, os, json, math, argparse
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import shl_geom as G
import bpy  # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, '..'))
LAYOUT = os.path.join(ROOT, 'layout', 'huiyao-44x36-layout.json')
INTERIOR = os.path.join(ROOT, 'interior', 'gd05-smith-interior.json')
PARAMS = os.path.join(ROOT, 'params', 'stage1-params.json')

def args():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument('--what', default='all', choices=['all', 'parts', 'town', 'interior'])
    ap.add_argument('--out', default=os.path.join(ROOT, 'out_blender'))
    ap.add_argument('--engine', default='WORKBENCH', choices=['WORKBENCH', 'CYCLES', 'EEVEE'])
    ap.add_argument('--overview-px', type=int, default=2400)
    ap.add_argument('--no-render', action='store_true')
    return ap.parse_args(argv)

def to_bl(p): return (p[0], -p[2], p[1])
def hex_rgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
def srgb_to_lin(c): return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

_MAT = {}
def material(name):
    if name in _MAT: return _MAT[name]
    img = bpy.data.images.new('tex_' + name, G.TEX, G.TEX, alpha=True)
    img.pixels = G.tex_pixels(name); img.pack()
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes.get('Principled BSDF')
    tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = img; tn.interpolation = 'Closest'; tn.extension = 'REPEAT'
    nt.links.new(tn.outputs['Color'], bsdf.inputs['Base Color'])
    for k in ('Roughness',):
        if k in bsdf.inputs: bsdf.inputs[k].default_value = 1.0
    if 'Specular IOR Level' in bsdf.inputs: bsdf.inputs['Specular IOR Level'].default_value = 0.0
    elif 'Specular' in bsdf.inputs: bsdf.inputs['Specular'].default_value = 0.0
    if name in G.EMISSIVE:
        key = 'Emission Color' if 'Emission Color' in bsdf.inputs else 'Emission'
        nt.links.new(tn.outputs['Color'], bsdf.inputs[key])
        if 'Emission Strength' in bsdf.inputs: bsdf.inputs['Emission Strength'].default_value = G.EMISSIVE[name]
    rgb = hex_rgb(G.MATERIALS[name][2 if len(G.MATERIALS[name]) > 2 else 0])
    m.diffuse_color = (*rgb, 1.0)            # Workbench 用
    _MAT[name] = m; return m

def mesh_obj(gm, coll, xform=None, name=None):
    """gm: shl_geom.Mesh（零件座標）；xform(p)->世界 three.js 座標。"""
    xf = xform or (lambda p: p)
    verts = [to_bl(xf(p)) for p in gm.v]
    me = bpy.data.meshes.new(name or gm.name); me.from_pydata(verts, [], [tuple(f) for f in gm.f]); me.update()
    uvl = me.uv_layers.new(name='UVMap'); li = 0
    for poly, uvs in zip(me.polygons, gm.uv):
        for k, loop in enumerate(poly.loop_indices):
            u, v = uvs[k]; uvl.data[loop].uv = (u / G.TEX, v / G.TEX)
    me.materials.append(material(gm.mat))
    ob = bpy.data.objects.new(name or gm.name, me); coll.objects.link(ob); return ob

def join(objs, name):
    if not objs: return None
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; return o

def new_coll(name):
    c = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c); return c

def export(coll, path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in coll.all_objects: o.select_set(True)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    kw = dict(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
    try: bpy.ops.export_scene.gltf(**kw)
    except TypeError:
        kw.pop('export_yup'); bpy.ops.export_scene.gltf(**kw)

def tri_count(coll):
    n = 0
    for o in coll.all_objects:
        if o.type == 'MESH': n += sum(len(p.vertices) - 2 for p in o.data.polygons)
    return n

# ---------------- 零件
def place_part(pid, coll, center, rot_deg, prefix=''):
    objs = []
    for gm in G.part_meshes(pid, origin=(center[0], center[1], center[2])):
        xf = lambda p, c=center, r=rot_deg: tuple(a + b for a, b in zip(G.rot_y(p, r), c))
        objs.append(mesh_obj(gm, coll, xf, prefix + gm.name))
    return objs

def build_parts(out, rep):
    rep['parts'] = {}
    for pid, spec in G.PARTS_SPEC.items():
        c = new_coll('part_' + pid); place_part(pid, c, (0, 0, 0), 0)
        t = tri_count(c); export(c, os.path.join(out, 'parts', pid + '.glb'))
        rep['parts'][pid] = dict(tris=t, tri_max=spec['tri_max'], ok=t <= spec['tri_max'], size=spec['size'], sight=spec['sight'])
        for o in list(c.all_objects): bpy.data.objects.remove(o)
        bpy.data.collections.remove(c)

# ---------------- 全鎮白模
def gx(c): return c - 22
def gz(r): return r - 18
def build_town(L, coll):
    lv = L['coords']['level_h']; objs = []
    gr = L['coords']['ground']
    objs.append(mesh_obj(G.box('ground', 'wb_skirt', gx(gr['c0']), -0.05, gz(gr['r0']), gx(gr['c0'] + gr['w']), 0.0, gz(gr['r0'] + gr['d']), skip=('bottom',)), coll))
    objs.append(mesh_obj(G.box('map', 'wb_ground', gx(0), 0.0, gz(0), gx(44), 0.004, gz(36), skip=('bottom',)), coll))
    for k, s in L['streets'].items():
        mat = 'wb_plaza' if k == 'plaza' else ('wb_lane' if k == 'R1' else 'wb_street')
        objs.append(mesh_obj(G.box('street_' + k, mat, gx(s['c0']), 0.004, gz(s['r0']), gx(s['c0'] + s['w']), 0.008 + (0.002 if k == 'plaza' else 0), gz(s['r0'] + s['d']), skip=('bottom',)), coll))
    for t in L['terraces']:
        objs.append(mesh_obj(G.box('terrace_' + t['id'], 'wb_terrace', gx(t['c0']), 0, gz(t['r0']), gx(t['c0'] + t['w']), t['level'] * lv, gz(t['r0'] + t['d']), skip=('bottom',)), coll))
    for s in L['stairs']:
        for (c, r) in s['cells']:
            h = s['level'] * lv
            objs.append(mesh_obj(G.box('stair_%d_%d' % (c, r), 'wb_stair', gx(c), 0, gz(r), gx(c + 1), h, gz(r + 1), skip=('bottom',)), coll))
    for b in L['buildings']:
        f = b['footprint']; x0, z0, x1, z1 = gx(f['c0']), gz(f['r0']), gx(f['c0'] + f['w']), gz(f['r0'] + f['d'])
        y0 = b['base_y']; y1 = y0 + b['wall_h']
        wm = 'wb_wallB' if b['type'] == 'B' else 'wb_wall'; rm = 'wb_rep' if b['roof_lift'] else ('wb_roofB' if b['type'] == 'B' else 'wb_roof')
        if b['roof_lift']:
            continue            # 鐵鋪由室內流程建（含牆、掀頂切口）
        objs.append(mesh_obj(G.box('bld_' + b['id'], wm, x0, y0, z0, x1, y1, z1, skip=('bottom',)), coll))
        ridge = 'x' if f['w'] >= f['d'] else 'z'
        objs.append(mesh_obj(G.gable_roof('roof_' + b['id'], rm, x0, z0, x1, z1, y1, 0.9 if b['type'] == 'A' else 1.2, 0.25, ridge), coll))
        d = b['door']; cx, cz = d['world_center']; w2 = d['clear_width'] / 2
        if d['side'] == 'S':
            objs.append(mesh_obj(G.box('door_' + b['id'], 'wb_door', cx - w2, y0, z1, cx + w2, y0 + d['height'], z1 + 0.02), coll))
        else:
            objs.append(mesh_obj(G.box('door_' + b['id'], 'wb_door', x1, y0, cz - w2, x1 + 0.02, y0 + d['height'], cz + w2), coll))
    for p in L['props']:
        f = p['footprint']; y0 = p['base_y']
        if p['kind'] == 'gate':
            for xx in (gx(19), gx(23)):
                objs.append(mesh_obj(G.box('paifang_post', 'wb_prop', xx - 0.2, 0, gz(32) + 0.3, xx + 0.2, p['height'], gz(32) + 0.7), coll))
            objs.append(mesh_obj(G.box('paifang_beam', 'wb_prop', gx(19) - 0.4, p['height'] - 0.4, gz(32) + 0.3, gx(23) + 0.4, p['height'], gz(32) + 0.7), coll))
            continue
        inset = 0.15 if p['kind'] in ('standee', 'barrier') else 0.0
        objs.append(mesh_obj(G.box('prop_' + p['id'], 'wb_prop', gx(f['c0']) + inset, y0, gz(f['r0']) + inset, gx(f['c0'] + f['w']) - inset, y0 + p['height'], gz(f['r0'] + f['d']) - inset, skip=('bottom',)), coll))
    for fz in L['fences']:
        for (c, r) in fz['cells']:
            objs.append(mesh_obj(G.box('fence', 'wb_fence', gx(c) + 0.42, 0, gz(r) + 0.42, gx(c) + 0.58, 0.7, gz(r) + 0.58, skip=('bottom',)), coll))
    for l in L['lamps']:
        x, z = l['world']
        objs.append(mesh_obj(G.box('lamp_' + l['id'], 'wb_lamp', x - 0.08, 0, z - 0.08, x + 0.08, 1.6, z + 0.08, skip=('bottom',)), coll))
    return objs

# ---------------- 鐵鋪（外殼切口＋室內）
def build_smith(L, I, coll, roof=False):
    b = next(x for x in L['buildings'] if x['id'] == 'hy_smith'); X0, _, Z0 = I['coords']['world_origin']
    t = I['coords']['wall_thickness']; ht = t / 2; H = I['coords']['wall_h']; cut = I['coords']['cut_h']
    objs = []
    W = lambda nm, m, a, b_, c, d, e, f: objs.append(mesh_obj(G.box(nm, m, X0 + a, b_, Z0 + c, X0 + d, e, Z0 + f, skip=('bottom',)), coll))
    W('smith_floor', 'floor_smith', 0, 0.0, 0, 5, 0.01, 4)
    W('wall_N', 'wall_smith', -ht, 0, -ht, 5 + ht, H, ht); W('wall_W', 'wall_smith', -ht, 0, -ht, ht, H, 4 + ht)
    W('smoke_N', 'smokeband', 0.0, 1.4, ht, 5, 2.0, ht + 0.005)
    hS = H if roof else cut
    W('wall_S_w', 'wall_smith', -ht, 0, 4 - ht, 2.0, hS, 4 + ht); W('wall_S_e', 'wall_smith', 3.0, 0, 4 - ht, 5 + ht, hS, 4 + ht)
    if roof: W('lintel_S', 'wall_smith', 2.0, I['door']['height'], 4 - ht, 3.0, H, 4 + ht)
    W('wall_E_n', 'wall_smith', 5 - ht, 0, -ht, 5 + ht, hS, 3.25); W('wall_E_s', 'wall_smith', 5 - ht, 0, 3.75, 5 + ht, hS, 4 + ht)
    W('wall_E_sill', 'wall_smith', 5 - ht, 0, 3.25, 5 + ht, min(hS, 0.91), 3.75)
    if roof: W('wall_E_head', 'wall_smith', 5 - ht, 1.29, 3.25, 5 + ht, H, 3.75)
    if not roof:
        for nm, a, c, d, f in (('cap_S_w', -ht, 4 - ht, 2.0, 4 + ht), ('cap_S_e', 3.0, 4 - ht, 5 + ht, 4 + ht), ('cap_E', 5 - ht, -ht, 5 + ht, 4 + ht)):
            W(nm, 'wallcap', a, cut, c, d, cut + 0.02, f)
    # 門片（半開 50°；樞軸東側）
    a = math.radians(I['door']['states_deg']['half']); hx, hz = I['door']['hinge']; leaf_h = I['door']['height'] if roof else cut
    leaf = G.box('door_leaf', 'plank', -1.0, 0, -0.03, 0, leaf_h, 0.03)
    objs.append(mesh_obj(leaf, coll, lambda p: tuple(u + v for u, v in zip(G.rot_y(p, -math.degrees(a)), (X0 + hx, 0.0, Z0 + hz))), 'door_leaf'))   # 往內（北）擺
    if roof:
        f = b['footprint']
        objs.append(mesh_obj(G.gable_roof('roof_smith', 'wb_rep', X0, Z0, X0 + 5, Z0 + 4, H, 0.9, 0.25, 'x'), coll))
    # 家具
    for fu in I['furniture']:
        bx = fu['box_local']; cx = X0 + (bx['x0'] + bx['x1']) / 2; cz = Z0 + (bx['z0'] + bx['z1']) / 2
        objs += place_part(fu['part'], coll, (cx, 0.0, cz), fu['rotY_deg'], prefix=fu['id'] + '_')
    # 貨品佔位（色塊：直立立牌面向鏡頭；矛＝沿架平貼）
    PAL = {'錘': 'iron', '短刃': 'fire_core', '盾': 'wood', '皮甲': 'plank_light', '矛': 'iron', '鐵鎚': 'iron', '鐵鎚（直）': 'iron', '木盾': 'wood', '長槍': 'iron'}
    for gd in I['goods']:
        x, y, z = gd['anchor_world']; wu, hu = gd['size_units']
        if gd['kind'] == 'decal_along_shelf':
            objs.append(mesh_obj(G.box('good_' + gd['id'], PAL[gd['item']], x - 0.02, y, z - wu / 2, x + 0.01, y + 0.06, z + wu / 2), coll))
        else:
            q = G.box('good_' + gd['id'], PAL[gd['item']], -wu / 2, 0, -0.01, wu / 2, hu, 0.01)
            objs.append(mesh_obj(q, coll, lambda p, x=x, y=y, z=z: tuple(a_ + b_ for a_, b_ in zip(G.rot_y(p, 45), (x, y, z)))))
    # 燈位標記
    for li in I['lights']:
        if 'pos_local' in li:
            px, py, pz = li['pos_local']; objs.append(mesh_obj(G.box('light_' + li['id'], 'wb_lamp', X0 + px - 0.05, py, Z0 + pz - 0.05, X0 + px + 0.05, py + 0.1, Z0 + pz + 0.05), coll))
    return objs

# ---------------- 鏡頭與算圖
def cam_basis(): 
    yaw, pitch = math.radians(45), math.radians(30)
    off = (math.sin(yaw) * math.cos(pitch), math.sin(pitch), math.cos(yaw) * math.cos(pitch))   # three.js：東南上方
    return off
def make_camera(target, ortho_w, res, name):
    off = cam_basis(); D = 40.3
    pos = tuple(t + o * D for t, o in zip(target, off))
    cd = bpy.data.cameras.new(name); cd.type = 'ORTHO'; cd.ortho_scale = ortho_w; cd.sensor_fit = 'HORIZONTAL'; cd.clip_start = 1.0; cd.clip_end = 140.0
    cam = bpy.data.objects.new(name, cd); bpy.context.scene.collection.objects.link(cam)
    cam.location = to_bl(pos)
    # 看向 target：Blender 相機看 -Z、上方 +Y
    import mathutils
    d = mathutils.Vector(to_bl(target)) - mathutils.Vector(to_bl(pos))
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sc = bpy.context.scene; sc.camera = cam; sc.render.resolution_x, sc.render.resolution_y = res; sc.render.resolution_percentage = 100
    return cam

def setup_render(engine):
    sc = bpy.context.scene
    if engine == 'WORKBENCH':
        sc.render.engine = 'BLENDER_WORKBENCH'
        sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'TEXTURE'; sh.show_shadows = True; sh.shadow_intensity = 0.30
        sh.show_cavity = False; sh.show_object_outline = False
        sc.display.light_direction = to_bl((-0.664, 0.707, 0.242))
        sc.display.render_aa = 'OFF'
    elif engine == 'CYCLES':
        sc.render.engine = 'CYCLES'; sc.cycles.samples = 16; sc.cycles.device = 'CPU'; sc.render.filter_size = 0.01
        sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.0; so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so)
        import mathutils
        so.rotation_euler = mathutils.Vector(to_bl((0.664, -0.707, -0.242))).to_track_quat('-Z', 'Y').to_euler()
        w = bpy.data.worlds.new('w'); sc.world = w; w.color = (0.45, 0.45, 0.47)
    else:
        sc.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
    sc.render.image_settings.file_format = 'PNG'; sc.render.film_transparent = False
    try: sc.view_settings.view_transform = 'Standard'
    except Exception: pass

def render(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)

def upscale3(src, dst):
    """最近取樣放大 3 倍（低解析 265×173 → 795×519），模擬遊戲的 DIV=3。"""
    try:
        import numpy as np
    except Exception:
        return False
    try:
        im = bpy.data.images.load(src); w, h = im.size
    except Exception as e:
        print('upscale3 skipped:', e); return False
    a = np.array(im.pixels[:], dtype=np.float32).reshape(h, w, 4)
    b = a.repeat(3, axis=0).repeat(3, axis=1)
    out = bpy.data.images.new(os.path.basename(dst), w * 3, h * 3, alpha=True); out.pixels = b.ravel().tolist()
    out.filepath_raw = dst; out.file_format = 'PNG'; out.save(); return True

def main():
    a = args(); os.makedirs(a.out, exist_ok=True); rep = dict(engine=a.engine, blender=bpy.app.version_string)
    L = json.load(open(LAYOUT)); I = json.load(open(INTERIOR))
    reset()
    if a.what in ('all', 'parts'):
        build_parts(a.out, rep)
    if a.what in ('all', 'interior'):
        reset(); _MAT.clear(); ci = new_coll('gd05_interior'); build_smith(L, I, ci, roof=False)
        rep['interior_tris'] = tri_count(ci); export(ci, os.path.join(a.out, 'gd05_smith_interior.glb'))
        if not a.no_render:
            setup_render(a.engine)
            for sid in ('V04', 'V05'):
                s = next(x for x in L['camera_shots'] if x['id'] == sid)
                make_camera(tuple(s['target_world']), 17.6, (265, 173), 'cam_' + sid)
                p = os.path.join(a.out, 'previews', 'gd05_%s_lowres.png' % sid); render(p); upscale3(p, p.replace('_lowres', '_x3'))
    if a.what in ('all', 'town'):
        reset(); _MAT.clear(); ct = new_coll('town')
        build_town(L, ct); build_smith(L, I, ct, roof=True)
        rep['town_tris'] = tri_count(ct); export(ct, os.path.join(a.out, 'town_whitebox_44x36.glb'))
        if not a.no_render:
            setup_render(a.engine)
            # 全鎮預覽：ortho 寬＝地圖 44×36 在螢幕上的寬（(44+36)×cos45＝56.6 單位）＋邊
            make_camera((0.0, 0.0, 0.0), 60.0, (a.overview_px, int(a.overview_px * 0.66)), 'cam_overview')
            render(os.path.join(a.out, 'previews', 'town_44x36_overview.png'))
            for s in L['camera_shots']:
                if s['id'] in ('V04', 'V05'): continue
                make_camera(tuple(s['target_world']), 17.6, (265, 173), 'cam_' + s['id'])
                p = os.path.join(a.out, 'previews', 'town_%s_lowres.png' % s['id']); render(p); upscale3(p, p.replace('_lowres', '_x3'))
    json.dump(rep, open(os.path.join(a.out, 'build_report.json'), 'w'), ensure_ascii=False, indent=1)
    print('SHL_BUILD_DONE', json.dumps(rep, ensure_ascii=False))

if __name__ == '__main__':
    main()
