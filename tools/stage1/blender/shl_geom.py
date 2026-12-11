# -*- coding: utf-8 -*-
"""《山海錄》第 1 段：純 Python 幾何（不依賴 bpy，可在本機單測）。
座標用 three.js 慣例：x 東、y 上、z 南；1 單位＝1 格。Blender 端再轉 (X=x, Y=-z, Z=y)。
UV：世界對齊平面投影，PPU 16（1 單位＝16 貼圖像素），u,v 以「貼圖像素」為單位回傳，貼圖尺寸由材質決定後再除。
"""
import math
PPU = 16

class Mesh:
    def __init__(self, name, mat):
        self.name, self.mat = name, mat
        self.v, self.f, self.uv = [], [], []      # uv：每個面一組（貼圖像素）
    def tris(self): return sum(len(f) - 2 for f in self.f)
    def bbox(self):
        xs, ys, zs = zip(*self.v); return (min(xs), min(ys), min(zs), max(xs), max(ys), max(zs))

def _uv_for(p, n, origin):
    x, y, z = (p[0] + origin[0], p[1] + origin[1], p[2] + origin[2])   # 世界座標對齊（零件放好後連續）
    ax = max(range(3), key=lambda k: abs(n[k]))
    if ax == 0: return (z * PPU * (-1 if n[0] > 0 else 1), y * PPU)
    if ax == 2: return (x * PPU * (1 if n[2] > 0 else -1), y * PPU)
    return (x * PPU, -z * PPU)

def add_quad(m, a, b, c, d, origin=(0, 0, 0)):
    i = len(m.v); m.v += [a, b, c, d]
    ux, uy, uz = (b[k] - a[k] for k in range(3)); vx, vy, vz = (d[k] - a[k] for k in range(3))
    n = (uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx)
    m.f.append((i, i + 1, i + 2, i + 3)); m.uv.append([_uv_for(p, n, origin) for p in (a, b, c, d)])

def box(name, mat, x0, y0, z0, x1, y1, z1, origin=(0, 0, 0), skip=()):
    """六面方塊；skip 可省略看不到的面（'bottom','top','n','s','e','w'）。面朝外、逆時針。"""
    m = Mesh(name, mat)
    P = lambda x, y, z: (x, y, z)
    faces = {
        'top':    (P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)),
        'bottom': (P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)),
        's':      (P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)),
        'n':      (P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0)),
        'e':      (P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1)),
        'w':      (P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0)),
    }
    for k, q in faces.items():
        if k not in skip: add_quad(m, *q, origin=origin)
    return m

def cylinder(name, mat, cx, cz, r, y0, y1, seg=8, origin=(0, 0, 0), caps=True):
    m = Mesh(name, mat)
    pts = [(cx + r * math.cos(2 * math.pi * k / seg + math.pi / seg), cz + r * math.sin(2 * math.pi * k / seg + math.pi / seg)) for k in range(seg)]
    for k in range(seg):
        (ax, az), (bx, bz) = pts[k], pts[(k + 1) % seg]
        add_quad(m, (bx, y0, bz), (ax, y0, az), (ax, y1, az), (bx, y1, bz), origin)
    if caps:
        i = len(m.v); m.v += [(x, y1, z) for x, z in pts][::-1]; m.f.append(tuple(range(i, i + seg)))
        m.uv.append([((x + origin[0]) * PPU, -(z + origin[2]) * PPU) for x, z in pts][::-1])
    return m

def gable_roof(name, mat, x0, z0, x1, z1, y, rise, over=0.25, ridge_axis='x', origin=(0, 0, 0)):
    """雙坡屋頂（白模用）：兩坡面＋兩山牆三角。"""
    m = Mesh(name, mat)
    x0 -= over; x1 += over; z0 -= over; z1 += over
    if ridge_axis == 'x':
        zm = (z0 + z1) / 2
        add_quad(m, (x0, y, z1), (x1, y, z1), (x1, y + rise, zm), (x0, y + rise, zm), origin)
        add_quad(m, (x1, y, z0), (x0, y, z0), (x0, y + rise, zm), (x1, y + rise, zm), origin)
        for xx, s in ((x0, -1), (x1, 1)):
            i = len(m.v); tri = [(xx, y, z0), (xx, y, z1), (xx, y + rise, zm)] if s < 0 else [(xx, y, z1), (xx, y, z0), (xx, y + rise, zm)]
            m.v += tri; m.f.append((i, i + 1, i + 2)); m.uv.append([((p[2] + origin[2]) * PPU, (p[1] + origin[1]) * PPU) for p in tri])
    else:
        xm = (x0 + x1) / 2
        add_quad(m, (x1, y, z1), (x1, y, z0), (xm, y + rise, z0), (xm, y + rise, z1), origin)
        add_quad(m, (x0, y, z0), (x0, y, z1), (xm, y + rise, z1), (xm, y + rise, z0), origin)
        for zz, s in ((z0, -1), (z1, 1)):
            i = len(m.v); tri = [(x1, y, zz), (x0, y, zz), (xm, y + rise, zz)] if s < 0 else [(x0, y, zz), (x1, y, zz), (xm, y + rise, zz)]
            m.v += tri; m.f.append((i, i + 1, i + 2)); m.uv.append([((p[0] + origin[0]) * PPU, (p[1] + origin[1]) * PPU) for p in tri])
    return m

# ---------------- 家具零件（零件座標：原點＝底面中心；前面朝 +z（南）；放置時 rotation.y＝rotY）
PARTS_SPEC = {
    'forge_v1':        dict(name='爐（含風箱、煙罩）', size=(0.8125, 2.61, 0.8125), tri_max=160, cells=(1, 1), sight='full', h_class='≥1.2 全擋'),
    'anvil_v1':        dict(name='砧', size=(0.55, 0.55, 0.35), tri_max=96, cells=(1, 1), sight='none', h_class='≤0.6 不擋'),
    'shelf_v1_3tier':  dict(name='貨架 3 層（長 1.8125）', size=(1.8125, 2.00, 0.60), tri_max=120, cells=(2, 1), sight='full', h_class='≥1.2 全擋'),
    'shelf_v1_2tier':  dict(name='貨架 2 層（長 1.7625）', size=(1.7625, 1.52, 0.60), tri_max=100, cells=(2, 1), sight='full', h_class='≥1.2 全擋'),
    'counter_v1':      dict(name='櫃檯', size=(0.7625, 0.80, 0.70), tri_max=72, cells=(1, 1), sight='half', h_class='0.6–1.2 半擋'),
    'bucket_v1':       dict(name='淬火桶', size=(0.554, 0.50, 0.554), tri_max=96, cells=(1, 1), sight='none', h_class='≤0.6 不擋'),
}
def part_meshes(pid, origin=(0, 0, 0)):
    o = origin; M = []
    if pid == 'forge_v1':
        w, d = 0.8125, 0.8125; hx, hz = w / 2, d / 2
        M.append(box('forge_base', 'stone_dark', -hx, 0, -hz, hx, 0.16, hz, o, skip=('bottom',)))
        M.append(box('forge_body', 'stone', -hx + 0.03, 0.16, -hz + 0.03, hx - 0.03, 0.95, hz - 0.03, o, skip=('bottom',)))
        M.append(box('forge_coal', 'fire', -hx + 0.14, 0.95, -hz + 0.14, hx - 0.14, 1.00, hz - 0.14, o, skip=('bottom',)))
        M.append(box('forge_mouth', 'fire_core', -0.18, 0.40, hz - 0.03, 0.18, 0.62, hz - 0.02, o, skip=('bottom', 'n')))
        M.append(box('forge_hood', 'stone_dark', -hx, 1.60, -hz, hx, 1.95, 0.15, o, skip=('n',)))
        M.append(box('forge_flue', 'soot', -0.22, 1.95, -hz, 0.22, 2.61, -0.05, o, skip=('n', 'bottom')))
        M.append(box('bellows', 'wood', hx - 0.20, 0.20, -0.18, hx + 0.0, 0.42, 0.18, o, skip=('bottom', 'w')))
    elif pid == 'anvil_v1':
        M.append(box('anvil_stump', 'wood', -0.175, 0, -0.175, 0.175, 0.35, 0.175, o, skip=('bottom',)))
        M.append(box('anvil_waist', 'iron', -0.10, 0.35, -0.08, 0.10, 0.43, 0.08, o, skip=('bottom',)))
        M.append(box('anvil_face', 'iron', -0.24, 0.43, -0.12, 0.24, 0.55, 0.12, o))
        M.append(box('anvil_horn', 'iron', 0.24, 0.46, -0.06, 0.31, 0.54, 0.06, o, skip=('w',)))
    elif pid in ('shelf_v1_3tier', 'shelf_v1_2tier'):
        L, H, D = PARTS_SPEC[pid]['size']; tiers = [0.34, 1.17, 2.00] if pid.endswith('3tier') else [0.36, 1.52]
        hx, hz = L / 2, D / 2
        M.append(box('shelf_back', 'wood_dark', -hx, 0, -hz, hx, H, -hz + 0.06, o, skip=('n', 'bottom')))
        for s in (-1, 1):
            x0 = -hx if s < 0 else hx - 0.06
            M.append(box('shelf_post', 'wood', x0, 0, -hz, x0 + 0.06, H, -hz + 0.15, o, skip=('bottom',)))
        for t in tiers:
            M.append(box('shelf_board', 'wood', -hx, t - 0.09, -hz + 0.06, hx, t, hz, o, skip=('n',)))
    elif pid == 'counter_v1':
        w, h, d = PARTS_SPEC[pid]['size']; hx, hz = w / 2, d / 2
        M.append(box('counter_kick', 'wood_dark', -hx + 0.04, 0, -hz + 0.04, hx - 0.04, 0.08, hz - 0.04, o, skip=('bottom', 'top')))
        M.append(box('counter_body', 'plank', -hx + 0.02, 0.08, -hz + 0.02, hx - 0.02, h - 0.06, hz - 0.02, o, skip=('bottom', 'top')))
        M.append(box('counter_top', 'plank_light', -hx, h - 0.06, -hz, hx, h, hz, o))
    elif pid == 'bucket_v1':
        M.append(cylinder('bucket_body', 'wood_dark', 0, 0, 0.28, 0, 0.46, 8, o, caps=False))
        M.append(cylinder('bucket_water', 'water', 0, 0, 0.26, 0.40, 0.40, 8, o, caps=True))
        M.append(cylinder('bucket_hoop', 'iron', 0, 0, 0.30, 0.30, 0.36, 8, o, caps=False))
        M.append(cylinder('bucket_rim', 'iron', 0, 0, 0.30, 0.44, 0.50, 8, o, caps=False))
    else:
        raise KeyError(pid)
    return M

def rot_y(p, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a); x, y, z = p
    return (x * c + z * s, y, -x * s + z * c)

# 佔位材質（AD 色票，art-refs-e3-stage1.md:145-191、stage3d_data.js:36-62；第 1 段不新增色）
MATERIALS = {
    'stone': ['#55524c', '#625e57', '#6f6a62', '#7c766d'], 'stone_dark': ['#47423c', '#55524c', '#625e57', '#6f6a62'],
    'soot': ['#1f2126', '#2c2f36', '#2c2f36', '#3c414a'], 'fire': ['#e0863a', '#e0863a', '#f2c46a', '#f2c46a'], 'fire_core': ['#f2c46a'] * 4,
    'iron': ['#1f2126', '#2c2e32', '#2c2e32', '#3c414a'], 'wood': ['#3a2a1e', '#4a3626', '#5a442e', '#6a5238'],
    'wood_dark': ['#2e2218', '#3a2a1e', '#4a3626', '#4a3626'], 'plank': ['#2e2218', '#3c2c1e', '#4a3726', '#5a442e'],
    'plank_light': ['#3c2c1e', '#4a3726', '#5a442e', '#5a442e'], 'water': ['#363c44', '#444c56', '#444c56', '#7e8a94'],
    'floor_smith': ['#47423c', '#625e57', '#625e57', '#77716a'], 'wall_smith': ['#55524c', '#6f6a62', '#6f6a62', '#7c766d'],
    'wallcap': ['#aea48f'] * 4, 'smokeband': ['#2c2f36'] * 4, 'beam': ['#3a2a1e'] * 4,
    # 白模（灰階，照 UIUX 草稿 gen_huiyao.py:34-40, 93-96）
    'wb_ground': ['#fbfaf7'] * 4, 'wb_street': ['#d3d2cb'] * 4, 'wb_plaza': ['#c4c3bb'] * 4, 'wb_lane': ['#eceae4'] * 4,
    'wb_terrace': ['#f1f0ec'] * 4, 'wb_cliff': ['#c5c4be'] * 4, 'wb_wall': ['#e4e4e1'] * 4, 'wb_roof': ['#ffffff'] * 4,
    'wb_wallB': ['#cfcfcb'] * 4, 'wb_roofB': ['#e9e9e6'] * 4, 'wb_rep': ['#1f6fd1'] * 4, 'wb_prop': ['#cbcbc6'] * 4,
    'wb_fence': ['#3a3a36'] * 4, 'wb_door': ['#2b2b29'] * 4, 'wb_lamp': ['#f0a800'] * 4, 'wb_stair': ['#d6d5cf'] * 4,
    'wb_skirt': ['#e6e4de'] * 4,
}
MATERIALS.update({'grout': ['#47423c'] * 4, 'wb_rail': ['#3a3a36'] * 4})
# 色值單一出處：params/stage1-params.json → palette.scene（由 tools/make_params.py 從 AD 色票產生）。有就覆蓋上面的備用值。
import os as _os, json as _json
_PARAMS = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', 'params', 'stage1-params.json')
try:
    _P = _json.load(open(_PARAMS, encoding='utf-8'))
    MATERIALS.update(_P.get('palette', {}).get('scene', {}))
    MASONRY = _P.get('masonry_texture', {})
except Exception:
    MASONRY = {}
PALETTE_FROM_PARAMS = bool(MASONRY)
EMISSIVE = {'fire': 1.6, 'fire_core': 2.2, 'wb_lamp': 1.0}
TEX = 32   # 每種材質一張 32×32（＝2×2 單位）母檔，NEAREST、REPEAT

def tex_pixels(mat, size=TEX, seed=7):
    """色票內雜訊（同現有 repTex 作法）：回傳 RGBA 0–1 平面陣列（列優先、由下往上）。"""
    pal = MATERIALS[mat]; rgb = [tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)) for h in pal]
    gh = MATERIALS['grout'][0]; grout = tuple(int(gh[i:i + 2], 16) / 255 for i in (1, 3, 5))
    px = []; s = (hash(mat) ^ seed) & 0xffffffff
    for y in range(size):
        for x in range(size):
            s = (1103515245 * s + 12345) & 0x7fffffff; r = (s >> 8) % 100
            k = 2 if r < 70 else (1 if r < 85 else (3 if r < 95 else 0))
            if mat.startswith('wood') or mat.startswith('plank'):
                k = 0 if y % 8 == 0 else k                   # 木板縫
            if mat == 'wall_smith' and _is_grout(x, y, size):
                px += [*grout, 1.0]; continue
            px += [*rgb[k], 1.0]
    return px

# 磚縫（AD 2026-12-02）：母檔 32×32；層高 4／8／16 皆可，這裡用 8；每層石寬和＝32；縫 1 px（色 grout＝AD mortar_grout）
COURSE_H = 8
COURSE_WIDTHS = [[12, 10, 10], [6, 12, 10, 4]]   # 每層和都是 32，交錯排
def _is_grout(x, y, size=32):
    if y % COURSE_H == 0: return True
    row = (y // COURSE_H) % len(COURSE_WIDTHS); acc = 0
    for wdt in COURSE_WIDTHS[row]:
        if x == acc % size: return True
        acc += wdt
    return False
assert all(sum(r) == 32 for r in COURSE_WIDTHS) and COURSE_H in (4, 8, 16)

# ---------------- 台基邊（UIUX U6）：坡邊（楔形）與欄杆
def wedge(name, mat, x0, z0, x1, z1, h, down, origin=(0, 0, 0)):
    """坡邊：在 [x0,x1]×[z0,z1] 內，高 h 往 down 方向（'w','e','n','s'）斜降到 0。斜面＋兩端三角＋背面（貼台地那側）省略。"""
    m = Mesh(name, mat)
    if down == 'w':   a, b, c, d = (x0, 0, z1), (x1, h, z1), (x1, h, z0), (x0, 0, z0); tri1 = [(x0, 0, z1), (x1, 0, z1), (x1, h, z1)]; tri2 = [(x1, 0, z0), (x0, 0, z0), (x1, h, z0)]
    elif down == 'n': a, b, c, d = (x0, h, z1), (x1, h, z1), (x1, 0, z0), (x0, 0, z0); tri1 = [(x0, 0, z0), (x0, 0, z1), (x0, h, z1)]; tri2 = [(x1, 0, z1), (x1, 0, z0), (x1, h, z1)]
    elif down == 'e': a, b, c, d = (x0, h, z1), (x1, 0, z1), (x1, 0, z0), (x0, h, z0); tri1 = [(x0, 0, z1), (x1, 0, z1), (x0, h, z1)]; tri2 = [(x1, 0, z0), (x0, 0, z0), (x0, h, z0)]
    else:             a, b, c, d = (x0, 0, z1), (x1, 0, z1), (x1, h, z0), (x0, h, z0); tri1 = [(x0, 0, z0), (x0, 0, z1), (x0, h, z0)]; tri2 = [(x1, 0, z1), (x1, 0, z0), (x1, h, z0)]
    add_quad(m, a, b, c, d, origin)
    for tri in (tri1, tri2):
        i = len(m.v); m.v += tri; m.f.append((i, i + 1, i + 2)); m.uv.append([((p[0] + p[2] + origin[0] + origin[2]) * PPU, (p[1] + origin[1]) * PPU) for p in tri])
    return m

def railing(name, mat, p0, p1, y0, h=0.60, post=0.08, rail=0.06, spacing=1.0, origin=(0, 0, 0)):
    """欄杆：沿 p0→p1（x,z，軸對齊）每 spacing 一根柱＋頂橫木＋中橫木。回傳 Mesh 列表。"""
    (ax, az), (bx, bz) = p0, p1; L = math.hypot(bx - ax, bz - az); n = max(1, round(L / spacing)); M = []
    ux, uz = (bx - ax) / L, (bz - az) / L; hp = post / 2; hr = rail / 2
    for k in range(n + 1):
        x, z = ax + ux * L * k / n, az + uz * L * k / n
        M.append(box(name + '_post%d' % k, mat, x - hp, y0, z - hp, x + hp, y0 + h, z + hp, origin, skip=('bottom',)))
    for yy in (h - rail, h * 0.45):
        if abs(ux) > 0.5: M.append(box(name + '_rail', mat, min(ax, bx), y0 + yy, az - hr, max(ax, bx), y0 + yy + rail, az + hr, origin, skip=('w', 'e')))
        else: M.append(box(name + '_rail', mat, ax - hr, y0 + yy, min(az, bz), ax + hr, y0 + yy + rail, max(az, bz), origin, skip=('n', 's')))
    return M

def terrace_edge_meshes(t, level_h, gx=lambda c: c - 22, gz=lambda r: r - 18):
    """依 layout terraces[].edge_treatment 產生坡邊與欄杆（世界座標）。台地本體由呼叫端照 edge_treatment.body_inset 縮進後再建。"""
    et = t.get('edge_treatment');  M = []
    if not et: return M
    h = t['level'] * level_h; c0, r0, c1, r1 = t['c0'], t['r0'], t['c0'] + t['w'], t['r0'] + t['d']; s = et['slope_run']
    for side in et['slope_sides']:
        if side == 'W': M.append(wedge('t2_slope_W', 'wb_terrace', gx(c0), gz(r0), gx(c0) + s, gz(r1), h, 'w'))
        if side == 'N': M.append(wedge('t2_slope_N', 'wb_terrace', gx(c0) + (s if 'W' in et['slope_sides'] else 0), gz(r0), gx(c1), gz(r0) + s, h, 'n'))
    for seg in et['railings']:
        (xa, za), (xb, zb) = seg['from_world'], seg['to_world']
        M += railing('t2_rail_' + seg['side'], 'wb_fence', (xa, za), (xb, zb), h, et['railing_h'])
    return M

def door_leaf_cap(leaf_w=1.0, thick=0.06, y=0.54, cap=0.02):
    """掀頂時門片頂面牆帽（AD A4）：門片座標（樞軸在原點、往 −x 長 leaf_w）。"""
    return box('door_leaf_cap', 'wallcap', -leaf_w, y, -thick / 2, 0, y + cap, thick / 2, skip=('bottom',))

# ---------------- 室內 atlas（工程決定 2026-12-02：室內 ≤8 call）
# 重複鋪滿的大面（地板 floor_smith、牆 wall_smith）保留各自材質（NEAREST 的 atlas 不能 repeat）；
# 小件（家具、門片、窗框、煙罩、牆帽、貨品佔位）合成 ATLAS_PROPS；自發光（爐火、爐核、燈、門縫）合成 ATLAS_EMIT。
# 每格 32×32 母檔＋四周 2 px 複製邊（36×36）；UV 改成「每面從格原點起算」的非 repeat UV，超過 32 px 的面等比壓進格內（報告會列出）。
REPEAT_MATS = ('floor_smith', 'wall_smith')
EMIT_MATS = ('fire', 'fire_core', 'wb_lamp', 'door_slit')
ATLAS_PAD = 2
MATERIALS.setdefault('door_slit', ['#ffb060'] * 4)
EMISSIVE.setdefault('door_slit', 1.2)
def atlas_group(mat):
    if mat in REPEAT_MATS: return mat
    if mat in EMIT_MATS: return 'atlas_emit'
    if mat.startswith('wb_'): return mat          # 全鎮白模材質不進室內 atlas
    return 'atlas_props'

def _pow2(n):
    p = 1
    while p < n: p *= 2
    return p

def build_atlas(mats, cell=TEX, pad=ATLAS_PAD, max_w=256):
    """回傳 dict(w,h,pixels(RGBA 0–1，列優先、由下往上),rects={mat:(x0,y0) 母檔左下角 px})。純 Python，可本機測。"""
    step = cell + 2 * pad; cols = max(1, min(len(mats), max_w // step)); rows = (len(mats) + cols - 1) // cols
    W, H = _pow2(cols * step), _pow2(rows * step)
    buf = [0.0] * (W * H * 4); rects = {}
    for k, m in enumerate(mats):
        cx, cy = (k % cols) * step, (k // cols) * step
        tp = tex_pixels(m, cell)
        for y in range(-pad, cell + pad):
            for x in range(-pad, cell + pad):
                sx, sy = min(max(x, 0), cell - 1), min(max(y, 0), cell - 1)     # 複製邊
                si = (sy * cell + sx) * 4; di = ((cy + pad + y) * W + (cx + pad + x)) * 4
                buf[di:di + 4] = tp[si:si + 4]
        rects[m] = (cx + pad, cy + pad)
    return dict(w=W, h=H, pixels=buf, rects=rects, cell=cell, pad=pad)

def atlas_face_uv(uvs, rect, atlas_w, atlas_h, cell=TEX, inset=0.5):
    """uvs：一個面的貼圖 px 座標（世界對齊）。改成從格原點起算、不跨格；回傳 (0–1 UV 列表, 縮放比)。"""
    us = [u for u, _ in uvs]; vs = [v for _, v in uvs]; u0, v0 = min(us), min(vs)
    ext = max(max(us) - u0, max(vs) - v0, 1e-9); room = cell - 2 * inset
    k = min(1.0, room / ext)
    out = [((rect[0] + inset + (u - u0) * k) / atlas_w, (rect[1] + inset + (v - v0) * k) / atlas_h) for u, v in uvs]
    return out, k

def atlas_self_test():
    mats = sorted({m.mat for pid in PARTS_SPEC for m in part_meshes(pid)} | {'wallcap', 'smokeband', 'plank', 'iron'})
    props = [m for m in mats if atlas_group(m) == 'atlas_props']; emit = [m for m in mats + ['wb_lamp', 'door_slit'] if atlas_group(m) == 'atlas_emit']
    A = build_atlas(props); E = build_atlas(sorted(set(emit)))
    worst = 1.0; n = 0
    for pid in PARTS_SPEC:
        for m in part_meshes(pid):
            if atlas_group(m.mat) != 'atlas_props': continue
            for uv in m.uv:
                out, k = atlas_face_uv(uv, A['rects'][m.mat], A['w'], A['h']); worst = min(worst, k); n += 1
                x0, y0 = A['rects'][m.mat]
                for u, v in out:
                    assert x0 / A['w'] - 1e-9 <= u <= (x0 + TEX) / A['w'] + 1e-9 and y0 / A['h'] - 1e-9 <= v <= (y0 + TEX) / A['h'] + 1e-9, (pid, m.name)
    # 複製邊檢查：pad 區像素＝相鄰邊像素
    for m, (x0, y0) in A['rects'].items():
        W = A['w']; px = A['pixels']
        for y in range(TEX):
            assert px[((y0 + y) * W + x0 - 1) * 4:((y0 + y) * W + x0 - 1) * 4 + 4] == px[((y0 + y) * W + x0) * 4:((y0 + y) * W + x0) * 4 + 4]
    return dict(props_atlas=[A['w'], A['h']], props_mats=props, emit_atlas=[E['w'], E['h']], emit_mats=sorted(set(emit)), faces_checked=n, worst_scale=round(worst, 3),
                bytes_rgba8=A['w'] * A['h'] * 4 + E['w'] * E['h'] * 4)

def self_test():
    out = {}
    for pid, spec in PARTS_SPEC.items():
        ms = part_meshes(pid); t = sum(m.tris() for m in ms)
        bb = [min(m.bbox()[k] for m in ms) for k in range(3)] + [max(m.bbox()[k + 3] for m in ms) for k in range(3)]
        sz = (round(bb[3] - bb[0], 4), round(bb[4] - bb[1], 4), round(bb[5] - bb[2], 4))
        assert t <= spec['tri_max'], (pid, t)
        # UV 密度：每個面的 uv 邊長／世界邊長 ＝ 16
        checked = 0
        for m in ms:
            for f, uv in zip(m.f, m.uv):
                n = len(f)
                for k in range(n):
                    a, b = m.v[f[k]], m.v[f[(k + 1) % n]]; d = [b[i] - a[i] for i in range(3)]
                    nz = [i for i in range(3) if abs(d[i]) > 1e-9]
                    if len(nz) == 1 and nz[0] == 1:          # 垂直邊：任何側面投影都該是 16 px／單位
                        ul = math.dist(uv[k], uv[(k + 1) % n]); assert abs(ul / abs(d[1]) - PPU) < 1e-6, (pid, m.name); checked += 1
        assert checked > 0
        out[pid] = dict(tris=t, tri_max=spec['tri_max'], bbox_size=sz, pieces=len(ms), materials=sorted({m.mat for m in ms}))
    return out

if __name__ == '__main__':
    import json; r = self_test(); r['_atlas'] = atlas_self_test(); r['_palette_from_params'] = PALETTE_FROM_PARAMS
    print(json.dumps(r, ensure_ascii=False, indent=1))
