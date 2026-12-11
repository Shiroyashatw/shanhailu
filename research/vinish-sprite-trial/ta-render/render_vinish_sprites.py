"""render_vinish_sprites.py — 《山海錄》 Vinish Chibi Samurai sprite trial: 4 dirs x (stand + 6 walk) = 28 cells, 40x56.
TA (3D技術美術) 2026-12-06, for mumi's one-off trial approved 12/6 11:16 (via 幕僚長 / AD).
Written for Blender 5.x (5.3.0 on the cloud box), with 4.2–4.5 fallbacks.  NOT executed by TA (TA does not run Blender);
the numpy half (sprite_post.py) is unit-tested offline against a numpy rasteriser of the same GLB (analysis/).

  blender -b --factory-startup --python-exit-code 1 --python render_vinish_sprites.py -- --glb chibi-samurai.glb --out out/
  (first run:  ... -- --glb chibi-samurai.glb --out out_smoke/ --smoke)

How it works (no compositor; every image decision is made in numpy, see sprite_post.py):
  1. samurai_parts.setup() (AD, vendored unchanged): BODY / FACE / HAIR_F / HAIR_B, helmet + katana dropped, ROOT empty for turning.
     + one extra slot 'Skin_Head' on BODY (Head-weighted Skin_3 faces) so the visible face window can be measured.
  2. One shared scale + offset for all 28 cells from the evaluated vertices (bottom of drawing on row 52, height 48 incl. outline).
  3. Per cell, TWO flat renders of the WHOLE character at SS x (default 8x = 320x448), 1 sample, no filter, float EXR:
        ID pass      : emission = label index (BODY material / FACE / HAIR_F / HAIR_B).  FACE is rendered as an occluder.
        normal pass  : emission = world normal * 0.5 + 0.5
     So hair_front / hair_back are exactly the hair pixels the camera sees (never rendered alone, never over the face by depth).
  4. numpy: half-Lambert vs one fixed screen light -> 3 tones (body, AD recolour table) / 4 greys (hair 55 90 127 168)
     -> majority down-sample to 40x56 -> 1 px outline (body #0d0c0a, hair 13) -> Lab snap to the palette -> sheets + checks.
Engines: --engine cycles (default; flat emission, fastest on CPU: ~1-3 s/render) | eevee (~35 s/render on the cloud box) |
         workbench (experimental: ID via flat material colour, normals via a generated normal matcap; aborts if calibration fails).
"""
import sys, os, time, json, math, argparse, hashlib, re, traceback

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy, bmesh                      # noqa: E402  (bpy must come first)
import numpy as np                     # noqa: E402
from mathutils import Vector           # noqa: E402
import sprite_post as SP               # noqa: E402
import samurai_parts as sp             # noqa: E402  (AD's file, vendored byte-identical; sha256 80661f0b…)

GLB_SHA256 = '6c2defbe4136955b26fafc2b9ccc3dca42ddeb73ee8b1d9bbdc8d72501a0a7b9'
FACE_ANCHOR_BIND = (0.0, -0.233, 0.785)   # TRIAL-SPEC §8 / samurai_parts.FACE_ANCHOR_BIND (head-front point, bind pose)
HEAD_BACK_BIND = (0.0, 0.20, 0.785)
LOG = []


def log(*a):
    s = ' '.join(str(x) for x in a); print('[TA]', s, flush=True); LOG.append('%8.1f  %s' % (time.time() - T0, s))


def parse():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    ap = argparse.ArgumentParser(prog='render_vinish_sprites.py')
    ap.add_argument('--glb', required=True); ap.add_argument('--out', required=True)
    ap.add_argument('--engine', default='cycles', choices=['cycles', 'eevee', 'workbench'])
    ap.add_argument('--ss', type=int, default=8, help='supersampling factor (render = 40*ss x 56*ss)')
    ap.add_argument('--downsample', default='majority', choices=['majority', 'centre'])
    ap.add_argument('--light', default='iso', help="iso (default) | spec3d | ad_cam | x,y,z (Blender world, toward light)")
    ap.add_argument('--tone-body', default='', help='half-Lambert thresholds dark,light e.g. 0.38,0.92')
    ap.add_argument('--tone-hair', default='', help='three thresholds for 55|90|127|168 e.g. 0.30,0.55,0.86')
    ap.add_argument('--anchor-mode', default='baseline', choices=['baseline', 'origin'])
    ap.add_argument('--target-height', type=int, default=48); ap.add_argument('--baseline-row', type=int, default=52)
    ap.add_argument('--hem-max-row', type=int, default=52); ap.add_argument('--ppu', type=float, default=0.0, help='force px per unit (1x)')
    ap.add_argument('--split-y', type=float, default=-0.01, help='HAIR_SPLIT_Y (bind pose, Blender y)')
    ap.add_argument('--new-red', default=SP.NEW_DEFAULT['lacquer_light']); ap.add_argument('--new-gold', default=SP.NEW_DEFAULT['gold_light'])
    ap.add_argument('--idle', default='Idle'); ap.add_argument('--walk', default='Walk')
    ap.add_argument('--walk-len', type=float, default=0.8, help='expected walk loop length (s); the real one is read from the GLB')
    ap.add_argument('--walk-phase', type=float, default=0.0, help='seconds added to every walk sample (AD spec = 0)')
    ap.add_argument('--faces', default=os.path.join(HERE, '..', 'faces', 'faces.json')); ap.add_argument('--face-set', default='A')
    ap.add_argument('--outline-conn', type=int, default=4, choices=[4, 8]); ap.add_argument('--no-hair-inner-line', action='store_true')
    ap.add_argument('--threads', type=int, default=0); ap.add_argument('--keep-raw', action='store_true')
    ap.add_argument('--smoke', action='store_true', help='calibration + S/E stand only, writes smoke_*.png, no sheets')
    ap.add_argument('--skip-sha', action='store_true')
    return ap.parse_args(argv)


# ------------------------------------------------------------------------------------------------ scene
def engine_id(name):
    ids = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    if name == 'cycles':
        if 'CYCLES' not in ids:
            bpy.ops.preferences.addon_enable(module='cycles')
        return 'CYCLES'
    if name == 'workbench': return 'BLENDER_WORKBENCH'
    for e in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):        # 5.x = BLENDER_EEVEE, 4.2-4.5 = BLENDER_EEVEE_NEXT
        if e in ids: return e
    raise RuntimeError('no Eevee engine in %s' % ids)


def basename(n):
    return re.sub(r'\.\d{3}$', '', n or '')


def add_head_skin_slot(ob):
    me = ob.data; names = [basename(m.name) if m else '' for m in me.materials]
    if 'Skin_3' not in names: raise RuntimeError('BODY has no Skin_3 slot: %s' % names)
    si = names.index('Skin_3'); hg = ob.vertex_groups['Head'].index
    dom = np.full(len(me.vertices), -1)
    for v in me.vertices:
        if len(v.groups): dom[v.index] = max(v.groups, key=lambda g: g.weight).group
    mat = bpy.data.materials.new('Skin_Head'); me.materials.append(mat); hi = len(me.materials) - 1
    mi = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', mi)
    n = 0
    for p in me.polygons:
        if mi[p.index] == si and 2 * sum(1 for v in p.vertices if dom[v] == hg) >= len(p.vertices):
            mi[p.index] = hi; n += 1
    me.polygons.foreach_set('material_index', mi); me.update()
    return n


def find_action(want):
    acts = list(bpy.data.actions); names = [a.name for a in acts]
    exact = [a for a in acts if a.name == want]
    pref = [a for a in acts if a.name.lower().startswith(want.lower() + '_') or a.name.lower().split('_')[0] == want.lower()]
    loose = [a for a in acts if want.lower() in a.name.lower()]
    for c in (exact, pref, loose):
        if len(c) >= 1: return c[0]
    raise RuntimeError('action "%s" not found in the GLB import. actions present: %s' % (want, names))


def set_action(arm, act):
    ad = arm.animation_data or arm.animation_data_create()
    for tr in ad.nla_tracks: tr.mute = True                  # importer stashes clips in NLA: never blend them in
    ad.action = act
    if hasattr(ad, 'action_slot') and hasattr(act, 'slots') and len(act.slots):   # 4.4+ slotted actions
        cand = [s for s in act.slots if getattr(s, 'target_id_type', 'OBJECT') == 'OBJECT'] or list(act.slots)
        pref = [s for s in cand if arm.name in getattr(s, 'name_display', '') or arm.name in getattr(s, 'identifier', '')]
        if ad.action_slot is None or (pref and ad.action_slot != pref[0]):
            ad.action_slot = (pref or cand)[0]


def act_len_s(act, sc):
    fps = sc.render.fps / sc.render.fps_base; a, b = act.frame_range
    return a, b, (b - a) / fps, fps


def set_time(sc, act, t):
    a, b, L, fps = act_len_s(act, sc); f = a + t * fps; fi = math.floor(f)
    sc.frame_set(int(fi), subframe=float(f - fi))


def emission_mat(name, rgb):
    m = bpy.data.materials.new(name)
    if bpy.app.version < (5, 0, 0): m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (rgb[0], rgb[1], rgb[2], 1.0); em.inputs['Strength'].default_value = 1.0
    out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0], out.inputs['Surface'])
    m.diffuse_color = (rgb[0], rgb[1], rgb[2], 1.0)       # Workbench reads this
    return m


def normal_mat():
    m = bpy.data.materials.new('TA_normal')
    if bpy.app.version < (5, 0, 0): m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    vm = nt.nodes.new('ShaderNodeVectorMath'); vm.operation = 'MULTIPLY_ADD'
    vm.inputs[1].default_value = (0.5, 0.5, 0.5); vm.inputs[2].default_value = (0.5, 0.5, 0.5)
    nt.links.new(geo.outputs['Normal'], vm.inputs[0])
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = 1.0
    nt.links.new(vm.outputs[0], em.inputs['Color'])
    out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0], out.inputs['Surface'])
    m.diffuse_color = (1, 1, 1, 1)
    return m


def render_settings(sc, eng, W, H, threads):
    r = sc.render; r.engine = eng; r.resolution_x = W; r.resolution_y = H; r.resolution_percentage = 100
    r.film_transparent = True; r.use_compositing = False; r.use_sequencer = False
    try: r.dither_intensity = 0.0
    except Exception: pass
    vs = sc.view_settings
    try: vs.view_transform = 'Raw'
    except Exception: vs.view_transform = 'Standard'
    vs.look = 'None'; vs.exposure = 0.0; vs.gamma = 1.0
    im = r.image_settings; im.file_format = 'OPEN_EXR'; im.color_depth = '32'; im.color_mode = 'RGBA'
    try: im.exr_codec = 'ZIP'
    except Exception: pass
    if threads: r.threads_mode = 'FIXED'; r.threads = threads
    if eng == 'CYCLES':
        c = sc.cycles; c.device = 'CPU'; c.samples = 1; c.use_adaptive_sampling = False; c.use_denoising = False
        c.pixel_filter_type = 'BOX'; c.filter_width = 0.01; c.max_bounces = 0; c.seed = 0
        try: c.use_animated_seed = False
        except Exception: pass
        try: r.use_persistent_data = False
        except Exception: pass
    elif eng.startswith('BLENDER_EEVEE'):
        e = sc.eevee
        try: e.taa_render_samples = 1
        except Exception: pass
        try: r.filter_size = 0.0
        except Exception: pass
    else:
        d = sc.display; d.render_aa = 'OFF'; sh = d.shading
        sh.light = 'FLAT'; sh.color_type = 'MATERIAL'
        for k in ('show_cavity', 'show_shadows', 'show_object_outline', 'show_specular_highlight', 'use_dof', 'show_xray'):
            try: setattr(sh, k, False)
            except Exception: pass
    w = bpy.data.worlds.new('TA_black'); sc.world = w; w.color = (0, 0, 0)
    try:
        bg = w.node_tree.nodes.get('Background')
        if bg: bg.inputs['Strength'].default_value = 0.0
    except Exception: pass


def make_camera(sc, ppu, ox, oy, ss, pitch=30.0):
    P = SP.camera_params(ppu, ox, oy, ss)                 # world origin -> pixel (ss*ox, ss*oy), y down
    cam = bpy.data.cameras.new('TA_cam'); cam.type = 'ORTHO'; cam.sensor_fit = 'AUTO'
    cam.ortho_scale = P['ortho_scale']; cam.shift_x = P['shift_x']; cam.shift_y = P['shift_y']
    cam.clip_start = 0.1; cam.clip_end = 100.0
    co = bpy.data.objects.new('TA_cam', cam); sc.collection.objects.link(co); sc.camera = co
    e = math.radians(pitch); d = 20.0
    co.location = (0.0, -d * math.cos(e), d * math.sin(e)); co.rotation_euler = (math.radians(90.0 - pitch), 0.0, 0.0)
    return co


def render_to(sc, path):
    sc.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); dt = time.time() - t
    img = bpy.data.images.load(path, check_existing=False); w, h = img.size
    buf = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(buf); bpy.data.images.remove(img)
    return buf.reshape(h, w, 4)[::-1].copy(), dt


def eval_points(objs):
    dg = bpy.context.evaluated_depsgraph_get(); out = []
    for ob in objs:
        oe = ob.evaluated_get(dg); me = oe.to_mesh(); n = len(me.vertices)
        co = np.empty(n * 3, np.float64); me.vertices.foreach_get('co', co); M = np.array(oe.matrix_world)
        out.append(co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]); oe.to_mesh_clear()
    return np.concatenate(out)


def head_points(arm, root, pts):
    pb = arm.pose.bones['Head']; b = arm.data.bones['Head']
    M = arm.matrix_world @ pb.matrix @ b.matrix_local.inverted(); A = arm.matrix_world.inverted() @ root.matrix_world
    return [np.array(M @ (A @ Vector(p))) for p in pts]


# ------------------------------------------------------------------------------------------------ workbench normal matcap
def make_normal_matcap(path, n=256):
    img = bpy.data.images.new('TA_nmatcap', n, n, alpha=True, float_buffer=True)
    y, x = np.mgrid[0:n, 0:n]; u = (x + 0.5) / (n / 2) - 1; v = (y + 0.5) / (n / 2) - 1; r2 = u * u + v * v
    nz = np.sqrt(np.clip(1 - r2, 0, 1)); px = np.zeros((n, n, 4), np.float32)
    px[..., 0] = u * 0.5 + 0.5; px[..., 1] = v * 0.5 + 0.5; px[..., 2] = nz * 0.5 + 0.5; px[..., 3] = 1
    img.pixels.foreach_set(px.ravel()); img.filepath_raw = path; img.file_format = 'OPEN_EXR'; img.save(); bpy.data.images.remove(img)
    return bpy.context.preferences.studio_lights.load(path, 'MATCAP')


# ------------------------------------------------------------------------------------------------ main
def main():
    global T0
    T0 = time.time(); a = parse(); os.makedirs(a.out, exist_ok=True); raw = os.path.join(a.out, 'raw'); os.makedirs(raw, exist_ok=True)
    log('Blender', bpy.app.version_string, '| numpy', np.__version__, '| args', vars(a))
    if not a.skip_sha:
        h = hashlib.sha256(open(a.glb, 'rb').read()).hexdigest()
        if h != GLB_SHA256: raise RuntimeError('GLB sha256 %s != expected %s (use the copy on the research branch, or --skip-sha)' % (h, GLB_SHA256))
        log('GLB sha256 ok')
    if a.tone_body: SP.DEFAULT_TONE['body'] = tuple(float(x) for x in a.tone_body.split(','))
    if a.tone_hair: SP.DEFAULT_TONE['hair'] = tuple(float(x) for x in a.tone_hair.split(','))
    # 1. parts
    S = sp.setup(a.glb, helmet=False, props=False, split_y=a.split_y)
    sc = bpy.context.scene; arm = S['arm']; root = S['root']
    objs = [S['BODY'], S['FACE'], S['HAIR_F'], S['HAIR_B']]
    for o in list(sc.objects):
        if o.type in ('LIGHT', 'CAMERA'): bpy.data.objects.remove(o, do_unlink=True)
    for o in objs: o.hide_render = False
    log('classes (tris):', dict(S['counts']))
    nhead = add_head_skin_slot(S['BODY']); log('Skin_Head polygons:', nhead)
    # 2. actions
    idle = find_action(a.idle); walk = find_action(a.walk)
    ia, ib, ilen, fps = act_len_s(idle, sc); wa, wb, wlen, _ = act_len_s(walk, sc)
    log('actions present:', [x.name for x in bpy.data.actions])
    log('Idle = %s frames %.3f..%.3f (%.3f s) | Walk = %s frames %.3f..%.3f (%.3f s) @ %.3f fps' % (idle.name, ia, ib, ilen, walk.name, wa, wb, wlen, fps))
    if abs(wlen - a.walk_len) > 0.02 * a.walk_len: log('WARNING walk length %.3f s differs from expected %.3f s; sampling uses the GLB length' % (wlen, a.walk_len))
    samples = [('stand', idle, 0.0)] + [('walk%d' % k, walk, (k * wlen / 6.0 + a.walk_phase) % wlen) for k in range(6)]
    # pose sanity: the walk must actually move
    set_action(arm, walk); set_time(sc, walk, samples[1][2]); p1 = eval_points([S['BODY']]); set_time(sc, walk, samples[3][2]); p3 = eval_points([S['BODY']])
    if np.abs(p1 - p3).max() < 1e-4: raise RuntimeError('Walk action does not move the mesh (slot/NLA problem). actions: %s' % [x.name for x in bpy.data.actions])
    # 3. shared fit from evaluated vertices (all 28 cells)
    ext = [1e9, -1e9, 1e9, -1e9]; poses = {}
    for d, yaw in SP.DIRS:
        root.rotation_euler = (0, 0, math.radians(yaw))
        for name, act, t in samples:
            set_action(arm, act); set_time(sc, act, t); bpy.context.view_layer.update()
            uv = SP.view_uv(eval_points(objs)); ext = [min(ext[0], uv[:, 1].min()), max(ext[1], uv[:, 1].max()), min(ext[2], uv[:, 0].min()), max(ext[3], uv[:, 0].max())]
            fr, bk = head_points(arm, root, [FACE_ANCHOR_BIND, HEAD_BACK_BIND]); poses[(d, name)] = (fr, bk)
    ppu, ox, oy, pred = SP.fit(ext[0], ext[1], ext[2], ext[3], baseline_row=a.baseline_row, target_h=a.target_height, mode=a.anchor_mode, ppu_fixed=a.ppu or None)
    log('fit: v %.4f..%.4f  u %.4f..%.4f -> ppu %.3f (1x)  origin px (%.2f, %.2f)  predicted %s' % (ext[0], ext[1], ext[2], ext[3], ppu, ox, oy, {k: round(float(v), 2) for k, v in pred.items()}))
    # 4. render setup
    ss = a.ss; W, H = 40 * ss, 56 * ss; eng = engine_id(a.engine); render_settings(sc, eng, W, H, a.threads); make_camera(sc, ppu, ox, oy, ss)
    log('engine', eng, 'render %dx%d' % (W, H))
    body_mats = [basename(m.name) if m else '' for m in S['BODY'].data.materials]
    used = np.zeros(len(body_mats), int); mi = np.empty(len(S['BODY'].data.polygons), np.int32); S['BODY'].data.polygons.foreach_get('material_index', mi)
    for i in mi: used[i] += 1
    log('BODY polygons per slot:', {body_mats[i]: int(used[i]) for i in range(len(body_mats)) if used[i]})
    unknown = [body_mats[i] for i in range(len(body_mats)) if used[i] and body_mats[i] not in SP.ramps() and body_mats[i] != 'Skin_Head']
    if unknown: log('WARNING BODY materials without a recolour ramp (painted with Black ramp):', unknown)
    labels = SP.build_labels(sorted(set(m for i, m in enumerate(body_mats) if used[i])))
    name2i = {l['name']: i for i, l in enumerate(labels)}
    id_mats = {i: emission_mat('TA_id_%02d' % i, SP.id_rgb(i, l)) for i, l in enumerate(labels) if i}
    nmat = normal_mat()
    def slot_label(ob, si):
        if ob is S['BODY']: return name2i.get('BODY:' + body_mats[si], 0)
        return name2i[{id(S['FACE']): 'FACE', id(S['HAIR_F']): 'HAIR_F', id(S['HAIR_B']): 'HAIR_B'}[id(ob)]]
    def assign(kind):
        for ob in objs:
            me = ob.data
            for si in range(len(me.materials)):
                me.materials[si] = nmat if kind == 'normal' else id_mats.get(slot_label(ob, si)) or id_mats[name2i['FACE']]
    wb_matcap = None
    def set_pass(kind):
        if eng == 'BLENDER_WORKBENCH':
            sh = sc.display.shading
            if kind == 'id': sh.light = 'FLAT'; sh.color_type = 'MATERIAL'
            else: sh.light = 'MATCAP'; sh.studio_light = wb_matcap.name; sh.color_type = 'SINGLE'; sh.single_color = (1, 1, 1)
        assign(kind)
    if eng == 'BLENDER_WORKBENCH': wb_matcap = make_normal_matcap(os.path.join(raw, 'ta_normal_matcap.exr'))
    # 5. calibration sphere (decode + normal frame check, all engines)
    calib = calibrate(sc, objs, labels, id_mats, nmat, set_pass, ppu, ox, oy, ss, raw, eng)
    log('calibration', calib)
    if not calib['pass']: raise RuntimeError('calibration failed %s — try --engine cycles' % calib)
    decode = calib.get('decode', 'plain')
    # 6. renders
    L = SP.light_vector(a.light); rt = SP.ramps({'lacquer_light': a.new_red, 'gold_light': a.new_gold})
    log('light (Blender world, toward light):', np.round(L, 4).tolist(), 'mode', a.light, '| tone', SP.DEFAULT_TONE)
    cells = [(r, d, yaw, c, name, act, t) for r, (d, yaw) in enumerate(SP.DIRS) for c, (name, act, t) in enumerate(samples)]
    if a.smoke: cells = [x for x in cells if x[4] == 'stand' and x[1] in ('S', 'E')]
    ids = {}; times = {'id': [], 'normal': []}; bad = {}
    for kind in ('id', 'normal'):
        set_pass(kind)
        for (r, d, yaw, c, name, act, t) in cells:
            root.rotation_euler = (0, 0, math.radians(yaw)); set_action(arm, act); set_time(sc, act, t)
            p = os.path.join(raw, '%s_%s_%s.exr' % (kind, d, name)); img, dt = render_to(sc, p); times[kind].append(dt)
            if not a.keep_raw: os.remove(p)
            if kind == 'id':
                lab, nbad = SP.decode_ids(img, labels); ids[(d, name)] = lab; bad[(d, name)] = nbad
            else:
                nrm = decode_normal(img, decode, sc)
                ids[(d, name)] = (ids[(d, name)], nrm, img[..., 3])
            log('%-6s %s %-6s %.2fs' % (kind, d, name, dt))
    # 7. post
    recs = []
    for (r, d, yaw, c, name, act, t) in cells:
        lab, nrm, alpha = ids[(d, name)]
        layer, rgb, face, head, h = SP.shade(lab, nrm, labels, L, rt)
        L1, C1, M1 = SP.downsample(layer, rgb, {'face': face, 'head': head}, ss, a.downsample)
        fr, bk = poses[(d, name)]; fx, fy = SP.project_px(fr, ppu, ox, oy); gx, gy = SP.project_px(np.zeros(3), ppu, ox, oy)
        recs.append(dict(dir=d, row=r, col=c, name=name, action=act.name, t=t, L1=L1, C1=C1, face1=M1['face'], head1=M1['head'],
                         face_anchor_f=(float(fx), float(fy)), head_yaw=SP.head_yaw_deg(fr, bk), origin_f=(float(gx), float(gy)),
                         light_px=float((h[layer == 1] >= SP.DEFAULT_TONE['body'][1]).mean()) if (layer == 1).any() else 0.0))
    if a.smoke:
        for rec in recs:
            Lo, Co, _ = SP.outline(rec['L1'], rec['C1'])
            img = np.zeros((56, 40, 4), np.uint8)
            for k in (1, 2, 3): img = SP.over(img, SP.layer_rgba(Lo, Co, k))
            SP.write_png(os.path.join(a.out, 'smoke_%s_stand@8x.png' % rec['dir']), SP.upscale(SP.on_bg(img), 8))
        json.dump({'calibration': calib, 'times': times, 'bad_id_px': {'%s_%s' % k: v for k, v in bad.items()}, 'ppu': ppu, 'fit': ext}, open(os.path.join(a.out, 'smoke.json'), 'w'), indent=1, default=str)
        log('SMOKE done: %d renders, mean %.2fs (id) %.2fs (normal); est. full run %.1f min' % (2 * len(cells), np.mean(times['id']), np.mean(times['normal']), 28 * (np.mean(times['id']) + np.mean(times['normal'])) / 60 + 0.5))
        open(os.path.join(a.out, 'run.log'), 'w').write('\n'.join(LOG) + '\n'); print('RESULT: SMOKE'); return
    faces = None
    if a.faces and os.path.exists(a.faces):
        try: faces = SP.load_faces(a.faces, a.face_set)
        except Exception as e: log('faces not loaded:', e)
    nbad = int(sum(bad.values()))
    meta = dict(blender=bpy.app.version_string, engine=eng, ss=ss, downsample=a.downsample, light_mode=a.light, light_vec=[round(float(x), 4) for x in L],
                tone_th={k: list(v) for k, v in SP.DEFAULT_TONE.items()}, ppu=round(ppu, 4), ox=ox, oy=round(oy, 4), fit_extent_v_u=[round(float(x), 4) for x in ext],
                anchor_mode=a.anchor_mode, split_y=a.split_y, pitch=30.0, dir_yaw_deg={d: y for d, y in SP.DIRS},
                actions={'stand': [idle.name, round(ilen, 4)], 'walk': [walk.name, round(wlen, 4)], 'walk_t': [round(s[2], 4) for s in samples[1:]], 'fps': fps},
                new_colours={'lacquer_light': a.new_red, 'gold_light': a.new_gold}, glb_sha256=GLB_SHA256, calibration=calib,
                light_tone_share_mean=round(float(np.mean([r['light_px'] for r in recs])), 4),
                timing={'id_s': round(float(np.sum(times['id'])), 1), 'normal_s': round(float(np.sum(times['normal'])), 1), 'total_s': None})
    extra = {'id_decode': {'bad_px_total': nbad, 'pass': nbad <= 28 * ss * ss, 'note': 'pixels whose ID colour did not decode (AA/filtering); should be ~0'},
             'actions_found': {'pass': True, 'idle': idle.name, 'walk': walk.name, 'walk_len_s': round(wlen, 4)}}
    chk = SP.finish(recs, meta, a.out, faces=faces, baseline_row=a.baseline_row, hem_max_row=a.hem_max_row, target_h=a.target_height,
                    conn=a.outline_conn, hair_inner_line=not a.no_hair_inner_line, extra_checks=extra, log=log)
    meta['timing']['total_s'] = round(time.time() - T0, 1)
    c = json.load(open(os.path.join(a.out, 'check.json'))); c['render']['timing'] = meta['timing']; json.dump(c, open(os.path.join(a.out, 'check.json'), 'w'), indent=1, ensure_ascii=False)
    if not a.keep_raw:
        try: os.rmdir(raw)
        except OSError: pass
    log('done in %.1fs  pass_all=%s  failed=%s' % (time.time() - T0, chk['pass_all'], chk['failed']))
    open(os.path.join(a.out, 'run.log'), 'w').write('\n'.join(LOG) + '\n')
    print('RESULT:', 'PASS' if chk['pass_all'] else 'FAIL ' + ','.join(chk['failed']))


def decode_normal(img, mode, sc):
    if mode == 'plain': return SP.decode_normals(img)
    # workbench matcap: view-space normal (x right, y up, z toward camera), possibly flipped / sRGB-encoded
    c = img[..., :3].copy()
    if 'srgb' in mode: c = np.where(c <= 0.0031308, 12.92 * c, 1.055 * np.power(np.clip(c, 0, None), 1 / 2.4) - 0.055)
    n = c * 2 - 1
    if 'fx' in mode: n[..., 0] *= -1
    if 'fy' in mode: n[..., 1] *= -1
    right, up, back = SP.cam_axes()
    w = n[..., 0:1] * right + n[..., 1:2] * up + n[..., 2:3] * back
    return w / np.maximum(np.linalg.norm(w, axis=-1, keepdims=True), 1e-6)


def calibrate(sc, objs, labels, id_mats, nmat, set_pass, ppu, ox, oy, ss, raw, eng):
    """smooth UV sphere r=0.3 at (0,0,0.45): ID must decode to one label, normals must match the analytic sphere."""
    for o in objs: o.hide_render = True
    me = bpy.data.meshes.new('TA_calib'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=48, radius=0.3); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new('TA_calib', me); sc.collection.objects.link(ob); ob.location = (0, 0, 0.45)
    lab_i = 1; me.materials.append(id_mats[lab_i])
    res = {'pass': False}
    try:
        ob.data.materials[0] = id_mats[lab_i]
        if eng == 'BLENDER_WORKBENCH': sc.display.shading.light = 'FLAT'; sc.display.shading.color_type = 'MATERIAL'
        img, _ = render_to(sc, os.path.join(raw, 'calib_id.exr')); lab, nbad = SP.decode_ids(img, labels)
        ob.data.materials[0] = nmat
        if eng == 'BLENDER_WORKBENCH':
            sh = sc.display.shading; sh.light = 'MATCAP'; sh.studio_light = [s for s in bpy.context.preferences.studio_lights if s.type == 'MATCAP' and s.name.startswith('ta_normal_matcap')][0].name
            sh.color_type = 'SINGLE'; sh.single_color = (1, 1, 1)
        nimg, _ = render_to(sc, os.path.join(raw, 'calib_n.exr'))
        H, W = lab.shape; yy, xx = np.mgrid[0:H, 0:W]
        u = (xx + 0.5 - ss * ox) / (ppu * ss); v = (ss * oy - (yy + 0.5)) / (ppu * ss)
        uc, vc = SP.view_uv(np.array([0, 0, 0.45]))
        dx, dy = (u - uc) / 0.3, (v - vc) / 0.3; inside = dx * dx + dy * dy < 0.9
        nz = np.sqrt(np.clip(1 - dx * dx - dy * dy, 0, 1))
        right, up, back = SP.cam_axes()
        want = dx[..., None] * right + dy[..., None] * up + nz[..., None] * back
        area_exp = math.pi * (0.3 * ppu * ss) ** 2; area = int((lab == lab_i).sum())
        modes = ['plain'] if eng != 'BLENDER_WORKBENCH' else [m for m in ('plain', 'srgb', 'fx', 'fy', 'fx_fy', 'srgb_fx', 'srgb_fy', 'srgb_fx_fy')]
        errs = {}
        for m in modes:
            got = decode_normal(nimg, m, sc); errs[m] = float(np.degrees(np.arccos(np.clip((got[inside] * want[inside]).sum(-1), -1, 1))).mean())
        best = min(errs, key=errs.get)
        res = {'id_area_ratio': round(area / area_exp, 4), 'id_bad_px': nbad, 'normal_err_deg_mean': round(errs[best], 3), 'decode': best,
               'pass': abs(area / area_exp - 1) < 0.03 and nbad <= 4 * ss and errs[best] < 3.0}
        if eng == 'BLENDER_WORKBENCH': res['all_decode_err_deg'] = {k: round(v, 2) for k, v in errs.items()}
    finally:
        bpy.data.objects.remove(ob, do_unlink=True)
        for o in objs: o.hide_render = False
    return res


if __name__ == '__main__':
    T0 = time.time()
    try:
        main()
    except Exception:
        traceback.print_exc()
        try:
            out = parse().out; os.makedirs(out, exist_ok=True)
            open(os.path.join(out, 'run.log'), 'w').write('\n'.join(LOG) + '\n\nERROR\n' + traceback.format_exc())
        except Exception: pass
        raise
