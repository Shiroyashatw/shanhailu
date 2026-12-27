"""sprite_post.py - pure-numpy post-processing for the Vinish Chibi Samurai sprite trial (no bpy, no PIL).
TA (3D技術美術) 2026-12-06.  Imported by render_vinish_sprites.py inside Blender, and by tests outside Blender.

Pipeline per frame (hi-res = SS x the 40x56 cell):
  label map (from the flat ID render) + world-normal map (from the flat normal render)
  -> toon tone per pixel (half-Lambert vs the fixed screen light, 3 tones body / 4 greys hair)
  -> colour straight from the AD recolour table (no blending, no dithering; nothing to "drift")
  -> majority (or centre) down-sample to 1x per layer
  -> 1 px outline AFTER down-sampling (body #0d0c0a, hair grey 13)
  -> nearest-colour (CIE Lab) snap to the allowed palette as a safety net
Everything here is deterministic; the same input always gives the same bytes.
"""
import math, struct, zlib, json
import numpy as np

# ----------------------------------------------------------------------------------------------------------
# Palette (TRIAL-SPEC §6; H20 25 colours from chibi-ai/trial-asf/smith_8dir_stand_sheet.png)
H20_25 = ['#27241f', '#0d0c0a', '#353332', '#45403c', '#cd9476', '#3b2518', '#6e4a28', '#5d3a1c', '#6f665d', '#4f2a17',
          '#837a73', '#1a1818', '#928c80', '#be7d5b', '#865439', '#554f3b', '#1e1713', '#9a7040', '#61361f', '#1b1814',
          '#7f7770', '#7d1d2f', '#60360d', '#fdfdfb', '#522015']
# NEW colours approved by AD for this trial only. Hex values are TA placeholders (= the model's own lacquer red, and a gold
# one step above #9a7040); AD may override with --new-red / --new-gold. They only appear on the light tone (<=8 % target).
NEW_DEFAULT = {'lacquer_light': '#a1332e', 'gold_light': '#c99a4a'}
OUTLINE = '#0d0c0a'
HAIR_GREYS = (55, 90, 127, 168)
HAIR_OUTLINE = 13
COLD_BANNED = ['#2c2f36', '#38383a', '#2e3238', '#1b2128', '#15161a']   # stage-1 palette: cold blue-blacks, never output

# recolour table: material -> (dark, mid, light)   (TRIAL-SPEC §6 table, AD-approved 11:16 brief item 4)
def ramps(new=None):
    n = dict(NEW_DEFAULT, **(new or {}))
    return {
        'Skin_3': ('#865439', '#be7d5b', '#cd9476'),
        'Lacquer_Red': ('#522015', '#7d1d2f', n['lacquer_light']),
        'Navy': ('#45403c', '#6f665d', '#928c80'),          # cold blue -> warm cloth grey (H20 sleeves)
        'Charcoal': ('#1a1818', '#353332', '#45403c'),      # cold blue-grey -> warm dark grey
        'Black': ('#1e1713', '#27241f', '#353332'),
        'Rubber_Black': ('#1e1713', '#27241f', '#353332'),
        'Gold': ('#6e4a28', '#9a7040', n['gold_light']),
        'White': ('#837a73', '#928c80', '#fdfdfb'),
    }

# ----------------------------------------------------------------------------------------------------------
# Labels: what each flat-ID colour means.  index 0 = empty.  Blender builds one emission material per label.
LAYERS = {'none': 0, 'body': 1, 'hair_back': 2, 'hair_front': 3}
CLS_CODE = {'BODY': 1, 'FACE': 2, 'HAIR_F': 3, 'HAIR_B': 4}

def build_labels(body_mats):
    """body_mats: material names present on the BODY object (+ 'Skin_Head' for the Head-weighted skin slot).
    returns list of dicts: {name, cls, mat, layer, ramp_key}"""
    L = [dict(name='EMPTY', cls=None, mat=None, layer='none', ramp_key=None)]
    for m in body_mats:
        key = 'Skin_3' if m in ('Skin_3', 'Skin_Head') else m
        L.append(dict(name='BODY:' + m, cls='BODY', mat=m, layer='body', ramp_key=key))
    L.append(dict(name='FACE', cls='FACE', mat=None, layer='body', ramp_key='Skin_3'))   # face parts hidden -> painted as skin
    L.append(dict(name='HAIR_F', cls='HAIR_F', mat=None, layer='hair_front', ramp_key=None))
    L.append(dict(name='HAIR_B', cls='HAIR_B', mat=None, layer='hair_back', ramp_key=None))
    return L

def _hash(i):
    return (int(i) * int(i) * 37 + int(i) * 11 + 5) % 241 + 7      # non-linear: the mean of two hashes is not the hash of the mean

def id_rgb(i, lab):
    """exact emission colour for label i (linear, written to float EXR):  R = i/255, G = class code/255, B = hash(i)/255.
    A blended (anti-aliased) pixel fails the near-integer test or the hash test and is rejected instead of becoming a wrong label."""
    return (i / 255.0, (CLS_CODE.get(lab['cls'], 0)) / 255.0, _hash(i) / 255.0)

def decode_ids(rgba, labels, alpha_min=0.5):
    """rgba float (H,W,4) of the ID render -> (label index map, count of pixels that did not decode cleanly)"""
    # EXR is premultiplied: un-premultiply first, so an edge pixel half-covering one label still decodes to that label
    a = rgba[..., 3]; v = rgba[..., :3] / np.maximum(a, 1e-6)[..., None] * 255.0; iv = np.rint(v); near = (np.abs(v - iv) < 0.1).all(-1)
    idx = iv[..., 0].astype(int); g = iv[..., 1].astype(int); hb = iv[..., 2].astype(int)
    ok_range = (idx > 0) & (idx < len(labels))
    want_g = np.array([CLS_CODE.get(l['cls'], 0) for l in labels]); ic = np.clip(idx, 0, len(labels) - 1)
    good = near & ok_range & (want_g[ic] == g) & (hb == (ic * ic * 37 + ic * 11 + 5) % 241 + 7)
    opaque = a >= alpha_min
    out = np.where(opaque & good, idx, 0)
    bad = int((opaque & ~good).sum())     # anti-aliased / blended pixels (should be 0 with 1 sample, no filter)
    return out, bad

def decode_normals(rgba):
    n = rgba[..., :3] / np.maximum(rgba[..., 3:4], 1e-6) * 2.0 - 1.0
    l = np.linalg.norm(n, axis=-1, keepdims=True)
    return n / np.maximum(l, 1e-6)

# ----------------------------------------------------------------------------------------------------------
# Light.  Blender frame of the sprite camera: x = screen right, -y = toward the viewer (horizontal), z = up.
# The character turns, the camera and the light do not (directions are screen-relative), so one vector serves all 28 cells.
def _n(v):
    v = np.asarray(v, float); return v / np.linalg.norm(v)

def light_vector(mode='iso'):
    """direction TO the light, Blender world of the sprite scene."""
    if mode == 'iso':
        # DEV-ART4 iso backgrounds (.claude/skills/shanhai-iso-scene/scripts/iso.py:390, day): sun (c, r, z) = (-0.6, 0.55, 1.0),
        # screen x = (c - r)*32, screen y = (c + r)*16 - z  (js/ui_localiso.js:166 mapXY) -> right = (c-r)/sqrt2, toward viewer = (c+r)/sqrt2
        c, r, z = -0.6, 0.55, 1.0
        return _n(((c - r) / math.sqrt(2), -(c + r) / math.sqrt(2), z))
    if mode == 'spec3d':
        # light-shadow-spec v1.11 = v1.12 line 25 / stage1-params.json main_light (three.js world, y up): (-0.664, 0.707, 0.242);
        # camera yaw 45, pitch 30, offset_dir (0.6124, 0.5, 0.6124) -> express in camera axes, then in the sprite camera frame.
        L = np.array([-0.664, 0.707, 0.242]); back = _n([0.6124, 0.5, 0.6124]); right = _n(np.cross([0, 1, 0], back)); up = np.cross(back, right)
        lr, lu, lb = L @ right, L @ up, L @ back
        return _n(cam_to_world(lr, lu, lb))
    if mode == 'ad_cam':
        # TRIAL-SPEC §7 suggestion: camera space (right, up, toward camera) = (-0.55, 0.65, 0.52)
        return _n(cam_to_world(-0.55, 0.65, 0.52))
    v = [float(x) for x in str(mode).split(',')]
    assert len(v) == 3, 'light must be iso | spec3d | ad_cam | x,y,z (Blender world, toward the light)'
    return _n(v)

def cam_axes(pitch=30.0):
    """right, up, back (toward camera) of the sprite camera in Blender world"""
    e = math.radians(pitch)
    return np.array([1.0, 0, 0]), np.array([0, math.sin(e), math.cos(e)]), np.array([0, -math.cos(e), math.sin(e)])

def camera_params(ppu, ox, oy, ss, cell=(40, 56)):
    """Blender ortho camera (sensor_fit AUTO -> ortho_scale spans the larger side; shift in units of ortho_scale) so that the
    world origin lands on continuous pixel (ss*ox, ss*oy) of the (cell*ss) render, y measured downward."""
    W, H = cell[0] * ss, cell[1] * ss; k = ppu * ss; S = max(W, H) / k
    return {'W': W, 'H': H, 'ortho_scale': S, 'shift_x': ((W / 2.0 - ss * ox) / k) / S, 'shift_y': ((ss * oy - H / 2.0) / k) / S, 'k': k}

def cam_to_world(r, u, b, pitch=30.0):
    """camera axes (right, up, back=toward camera) of the sprite camera (at -Y, pitched down) -> Blender world"""
    e = math.radians(pitch)
    right = np.array([1.0, 0, 0]); up = np.array([0, math.sin(e), math.cos(e)]); back = np.array([0, -math.cos(e), math.sin(e)])
    return r * right + u * up + b * back

# ----------------------------------------------------------------------------------------------------------
# Toon
DEFAULT_TONE = {"body": (0.38, 0.92), "hair": (0.30, 0.55, 0.86)}   # half-Lambert thresholds; body light tone ~8 % of pixels (spec: highlights <= 8 %)

def tone(h, th):
    t = np.zeros(h.shape, int)
    for v in th: t += (h >= v)
    return t

def shade(lab, nrm, labels, light, ramp_table, tone_th=None):
    """hi-res: returns layer map (0 none,1 body,2 hair_back,3 hair_front), colour map (RGB uint8), face-part mask, head-skin mask"""
    th = dict(DEFAULT_TONE, **(tone_th or {}))
    H, W = lab.shape; layer_of = np.array([LAYERS[l['layer']] for l in labels])
    layer = layer_of[lab]
    h = 0.5 * (np.tensordot(nrm, light, axes=([2], [0])) + 1.0)        # half-Lambert 0..1
    rgb = np.zeros((H, W, 3), np.uint8)
    bt = tone(h, th['body']); ht = tone(h, th['hair'])
    for i, l in enumerate(labels):
        if i == 0: continue
        m = lab == i
        if not m.any(): continue
        if l['layer'] == 'body':
            cols = np.array([hex2rgb(c) for c in ramp_table.get(l['ramp_key'], ramp_table['Black'])], np.uint8); rgb[m] = cols[bt[m]]
        else:
            g = np.array(HAIR_GREYS, np.uint8)[ht[m]]; rgb[m] = np.stack([g, g, g], -1)
    face = np.array([l['cls'] == 'FACE' for l in labels])[lab]
    head = np.array([l['mat'] == 'Skin_Head' for l in labels])[lab]
    return layer, rgb, face, head, h

# ----------------------------------------------------------------------------------------------------------
# Down-sampling (block = SS x SS)
def _blocks(a, ss):
    H, W = a.shape[:2]; h, w = H // ss, W // ss
    a = a[:h * ss, :w * ss]
    return a.reshape(h, ss, w, ss, *a.shape[2:]).swapaxes(1, 2).reshape(h, w, ss * ss, *a.shape[2:])

def downsample(layer, rgb, masks, ss, mode='majority', cover=0.5):
    """-> layer1 (h,w), rgb1 (h,w,3), masks1 dict (fraction of the block)"""
    Lb = _blocks(layer, ss); Cb = _blocks(rgb, ss); n = ss * ss
    h, w = Lb.shape[:2]
    if mode == 'centre':
        c = (ss // 2) * ss + ss // 2
        L1 = Lb[:, :, c]; C1 = Cb[:, :, c]
    else:
        occ = (Lb > 0).sum(-1)
        counts = np.stack([(Lb == k).sum(-1) for k in (1, 2, 3)], -1)        # body, hair_back, hair_front
        # ties: hair_front > hair_back > body  (front pixels win so fine fringe survives)
        pri = counts * 4 + np.array([0, 1, 2])
        L1 = np.where(occ >= cover * n, np.argmax(pri, -1) + 1, 0)
        key = Cb[..., 0].astype(np.int64) * 65536 + Cb[..., 1].astype(np.int64) * 256 + Cb[..., 2]
        key = np.where(Lb == L1[..., None], key, -1)
        C1 = np.zeros((h, w, 3), np.uint8)
        for y in range(h):
            for x in range(w):
                if L1[y, x] == 0: continue
                k = key[y, x]; k = k[k >= 0]
                vals, cnt = np.unique(k, return_counts=True); v = int(vals[np.argmax(cnt)])   # tie -> smallest key (darker) : deterministic
                C1[y, x] = (v >> 16, (v >> 8) & 255, v & 255)
    M1 = {k: _blocks(m.astype(np.float32), ss).mean(-1) for k, m in masks.items()}
    return L1, C1, M1

# ----------------------------------------------------------------------------------------------------------
# Outline (after down-sampling).  Outer ring around the union silhouette, owned by the neighbouring layer:
#   body ring = #0d0c0a, hair ring = grey 13.  Optional inner hair line: hair pixels touching body pixels -> 13 (stays inside the hair).
N4 = ((0, 1), (0, -1), (1, 0), (-1, 0))
N8 = N4 + ((1, 1), (1, -1), (-1, 1), (-1, -1))

def _shift(a, dy, dx, fill=0):
    out = np.full_like(a, fill); H, W = a.shape[:2]
    ys, yd = (slice(0, H - dy), slice(dy, H)) if dy >= 0 else (slice(-dy, H), slice(0, H + dy))
    xs, xd = (slice(0, W - dx), slice(dx, W)) if dx >= 0 else (slice(-dx, W), slice(0, W + dx))
    out[yd, xd] = a[ys, xs]; return out

def outline(L1, C1, conn=4, hair_inner_line=True):
    L = L1.copy(); C = C1.copy(); nb = N4 if conn == 4 else N8
    filled = L1 > 0
    best = np.zeros_like(L1)
    for dy, dx in nb:
        best = np.maximum(best, _shift(L1, dy, dx))           # priority by layer number: hair_front 3 > hair_back 2 > body 1
    ring = (~filled) & (best > 0)
    L[ring] = best[ring]
    C[ring & (best == 1)] = hex2rgb(OUTLINE)
    C[ring & (best >= 2)] = (HAIR_OUTLINE,) * 3
    if hair_inner_line:
        hair = (L1 >= 2); nb_body = np.zeros_like(hair)
        for dy, dx in N4: nb_body |= _shift(L1 == 1, dy, dx).astype(bool)
        inner = hair & nb_body
        C[inner] = (HAIR_OUTLINE,) * 3
    return L, C, ring

# ----------------------------------------------------------------------------------------------------------
# Colour helpers
def hex2rgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def rgb2hex(c):
    return '#%02x%02x%02x' % tuple(int(v) for v in c)

def srgb2lab(rgb):
    c = np.asarray(rgb, float) / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 216 / 24389, np.cbrt(xyz), (24389 / 27 * xyz + 16) / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)

def snap(C, mask, allowed_hex):
    """nearest colour in CIE Lab (no dithering).  returns snapped copy and number of pixels that moved"""
    pal = np.array([hex2rgb(h) for h in allowed_hex], np.uint8); lab_p = srgb2lab(pal)
    out = C.copy(); px = C[mask]
    if len(px) == 0: return out, 0
    d = ((srgb2lab(px)[:, None, :] - lab_p[None]) ** 2).sum(-1); new = pal[np.argmin(d, 1)]
    moved = int((new != px).any(1).sum()); out[mask] = new
    return out, moved

def layer_rgba(L, C, which):
    m = L == which; out = np.zeros(L.shape + (4,), np.uint8); out[m, :3] = C[m]; out[m, 3] = 255; return out

# ----------------------------------------------------------------------------------------------------------
# Projection / fit.   view coords of a Blender world point (camera at -Y, pitched down `pitch`):
#   u = x,  v = y sin(p) + z cos(p),  pixel x = ox + ppu*u,  pixel y = oy - ppu*v  (continuous; pixel index = floor)
def view_uv(P, pitch=30.0):
    e = math.radians(pitch); P = np.asarray(P, float)
    return np.stack([P[..., 0], P[..., 1] * math.sin(e) + P[..., 2] * math.cos(e)], -1)

def fit(vmin, vmax, umin, umax, cell=(40, 56), baseline_row=52, foot_col=20, target_h=48, outline_px=1, mode='baseline',
        ppu_fixed=None):
    """mode 'baseline' (default): bottom of the drawing (outline included) sits on `baseline_row` like H20 (rows 5..52), height = target_h,
       one scale + one offset for all 28 cells.  mode 'origin': AD TRIAL-SPEC v0.1 — world origin -> pixel centre (20.5, 52.5), ppu 52."""
    if mode == 'origin':
        ppu = ppu_fixed or 52.0; ox, oy = foot_col + 0.5, baseline_row + 0.5
    else:
        fill_h = target_h - 2 * outline_px                     # rows of fill
        ppu = ppu_fixed or fill_h / (vmax - vmin)
        ox = foot_col + 0.5
        y_bottom = baseline_row - outline_px + 1.0             # continuous bottom edge -> last fill row = baseline_row - outline_px
        oy = y_bottom + ppu * vmin
    pred = dict(top_row=oy - ppu * vmax, bottom_edge=oy - ppu * vmin, left=ox + ppu * umin, right=ox + ppu * umax)
    return ppu, ox, oy, pred

def project_px(P, ppu, ox, oy, pitch=30.0):
    uv = view_uv(P, pitch); return (ox + ppu * uv[..., 0], oy - ppu * uv[..., 1])

def head_yaw_deg(front, back):
    """0 = facing the camera, +90 = facing screen right, +-180 = away (TRIAL-SPEC §8)"""
    fx, fy = front[0] - back[0], front[1] - back[1]
    return math.degrees(math.atan2(fx, -fy))

# ----------------------------------------------------------------------------------------------------------
# PNG (RGBA8) writer / reader, no dependencies
def write_png(path, rgba):
    rgba = np.ascontiguousarray(rgba, np.uint8); h, w = rgba.shape[:2]
    if rgba.shape[2] == 3: rgba = np.concatenate([rgba, np.full((h, w, 1), 255, np.uint8)], 2)
    raw = b''.join(b'\x00' + rgba[y].tobytes() for y in range(h))
    def chunk(t, d): c = struct.pack('>I', len(d)) + t + d; return c + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')
    open(path, 'wb').write(png)

def read_png(path):
    """8-bit, non-interlaced, colour type 2/3/6 -> RGBA uint8"""
    b = open(path, 'rb').read(); assert b[:8] == b'\x89PNG\r\n\x1a\n', path
    off = 8; idat = b''; plte = None; trns = None
    while off < len(b):
        n, t = struct.unpack('>I4s', b[off:off + 8]); d = b[off + 8:off + 8 + n]; off += 12 + n
        if t == b'IHDR': w, h, bd, ct, _, _, il = struct.unpack('>IIBBBBB', d)
        elif t == b'PLTE': plte = np.frombuffer(d, np.uint8).reshape(-1, 3)
        elif t == b'tRNS': trns = np.frombuffer(d, np.uint8)
        elif t == b'IDAT': idat += d
    assert bd == 8 and il == 0 and ct in (2, 3, 6), (path, bd, ct, il)
    ch = {2: 3, 3: 1, 6: 4}[ct]; raw = zlib.decompress(idat); stride = w * ch
    out = np.zeros((h, stride), np.uint8); prev = np.zeros(stride, np.int32); p = 0
    for y in range(h):
        f = raw[p]; line = np.frombuffer(raw[p + 1:p + 1 + stride], np.uint8).astype(np.int32); p += 1 + stride
        cur = np.zeros(stride, np.int32)
        for i in range(stride):
            a = cur[i - ch] if i >= ch else 0; up = prev[i]; c = prev[i - ch] if i >= ch else 0; x = line[i]
            if f == 0: v = x
            elif f == 1: v = x + a
            elif f == 2: v = x + up
            elif f == 3: v = x + ((a + up) >> 1)
            else:
                pa, pb, pc = abs(up - c), abs(a - c), abs(a + up - 2 * c)
                v = x + (a if pa <= pb and pa <= pc else up if pb <= pc else c)
            cur[i] = v & 255
        out[y] = cur; prev = cur
    if ct == 6: return out.reshape(h, w, 4)
    if ct == 2: o = out.reshape(h, w, 3); return np.concatenate([o, np.full((h, w, 1), 255, np.uint8)], 2)
    idx = out.reshape(h, w); rgb = plte[idx]; a = np.full((h, w), 255, np.uint8)
    if trns is not None: tt = np.full(256, 255, np.uint8); tt[:len(trns)] = trns; a = tt[idx]
    return np.concatenate([rgb, a[..., None]], 2)

def upscale(rgba, k):
    return np.repeat(np.repeat(rgba, k, 0), k, 1)

def over(dst, src):
    """alpha-over for binary alpha"""
    m = src[..., 3] > 0; out = dst.copy(); out[m] = src[m]; return out

def on_bg(rgba, bg=(150, 160, 140)):
    out = np.zeros(rgba.shape[:2] + (4,), np.uint8); out[..., :3] = bg; out[..., 3] = 255; return over(out, rgba)

# ----------------------------------------------------------------------------------------------------------
# Face stamps (AD faces/faces.json) — only for the preview and the "stamp under hair" check. W uses mirrored side_right.
def load_faces(faces_json, set_name='A'):
    import os
    base = os.path.dirname(os.path.abspath(faces_json)); man = json.load(open(faces_json)); out = {}
    for kind, d in man['sets'][set_name].items():
        out[kind] = (read_png(os.path.join(base, d['file'])), tuple(d['anchor']))
    im, (ax, ay) = out['side_right']; out['side_left'] = (im[:, ::-1].copy(), (im.shape[1] - 1 - ax, ay))
    return out

def stamp(cell_rgba, face, anchor):
    im, (ax, ay) = face; out = np.zeros_like(cell_rgba); H, W = out.shape[:2]
    x0, y0 = anchor[0] - ax, anchor[1] - ay
    for y in range(im.shape[0]):
        for x in range(im.shape[1]):
            X, Y = x0 + x, y0 + y
            if 0 <= X < W and 0 <= Y < H and im[y, x, 3] > 0: out[Y, X] = im[y, x]
    return out

# ----------------------------------------------------------------------------------------------------------
# Sheet assembly, checks, frames.json — shared by the Blender run and the offline tests
DIRS = [('S', 0.0), ('W', -90.0), ('E', 90.0), ('N', 180.0)]      # sheet row order; ROOT yaw (Blender, deg) — screen-relative
COLS = ['stand'] + ['walk%d' % k for k in range(6)]
FACE_KIND = {'S': 'front', 'E': 'side_right', 'W': 'side_left', 'N': 'none'}
LAYER_ORDER = ['body', 'face', 'hair_back', 'hair_front']

def finish(records, meta, out_dir, faces=None, cell=(40, 56), baseline_row=52, hem_max_row=52, target_h=48,
           conn=4, hair_inner_line=True, allowed_body=None, extra_checks=None, log=print):
    """records: list of dicts with keys dir,row,col,name,action,t,L1,C1,face1,head1,face_anchor_f,head_yaw,origin_f
       writes body.png hair_front.png hair_back.png frames.json check.json preview@8x.png compare_E_mirror_vs_W@8x.png ...
       returns check dict"""
    import os
    os.makedirs(out_dir, exist_ok=True)
    cw, ch = cell
    allowed_body = list(allowed_body or (H20_25 + list(NEW_DEFAULT.values())))
    hair_allowed = ['#%02x%02x%02x' % (g, g, g) for g in HAIR_GREYS + (HAIR_OUTLINE,)]
    # 1) outline + palette snap per frame
    moved_total = 0
    for r in records:
        L, C, ring = outline(r['L1'], r['C1'], conn=conn, hair_inner_line=hair_inner_line)
        C, mv1 = snap(C, L == 1, allowed_body); C, mv2 = snap(C, L >= 2, hair_allowed)
        moved_total += mv1 + mv2; r['L'] = L; r['C'] = C
    # 2) one shared vertical shift so that the lowest opaque row over ALL cells == baseline_row (never per-cell)
    lows = []; tops = []
    for r in records:
        ys = np.where((r['L'] > 0).any(1))[0]; lows.append(ys.max()); tops.append(ys.min())
    dy = int(baseline_row - max(lows)) if meta.get('anchor_mode', 'baseline') == 'baseline' else 0
    if min(tops) + dy < 0: dy = -min(tops)
    if dy:
        log('shared vertical shift dy=%+d px applied to all cells' % dy)
        for r in records:
            r['L'] = _shift(r['L'], dy, 0); r['C'] = _shift(r['C'], dy, 0); r['face1'] = _shift(r['face1'], dy, 0); r['head1'] = _shift(r['head1'], dy, 0)
    for r in records:
        r['face_anchor_f'] = None if r['face_anchor_f'] is None else (r['face_anchor_f'][0], r['face_anchor_f'][1] + dy)
        r['origin_f'] = (r['origin_f'][0], r['origin_f'][1] + dy)
    # 3) sheets
    W, H = cw * len(COLS), ch * len(DIRS)
    sheets = {k: np.zeros((H, W, 4), np.uint8) for k in ('body', 'hair_front', 'hair_back', 'face_window', 'id')}
    idcol = {1: (200, 60, 60), 2: (60, 60, 220), 3: (60, 200, 60)}
    for r in records:
        y0, x0 = r['row'] * ch, r['col'] * cw; sl = (slice(y0, y0 + ch), slice(x0, x0 + cw))
        sheets['body'][sl] = layer_rgba(r['L'], r['C'], 1)
        sheets['hair_back'][sl] = layer_rgba(r['L'], r['C'], 2)
        sheets['hair_front'][sl] = layer_rgba(r['L'], r['C'], 3)
        fw = ((r['head1'] >= 0.5) | (r['face1'] >= 0.25)) & (r['L'] == 1) & ~_ring_mask(r)
        r['face_window'] = fw
        sheets['face_window'][sl][fw] = (255, 220, 60, 255)
        idm = np.zeros((ch, cw, 4), np.uint8)
        for k, c in idcol.items(): idm[r['L'] == k] = c + (255,)
        idm[(r['face1'] >= 0.25) & (r['L'] == 1)] = (250, 230, 60, 255)
        sheets['id'][sl] = idm
    write_png(os.path.join(out_dir, 'body.png'), sheets['body'])
    write_png(os.path.join(out_dir, 'hair_front.png'), sheets['hair_front'])
    write_png(os.path.join(out_dir, 'hair_back.png'), sheets['hair_back'])
    write_png(os.path.join(out_dir, 'face_window.png'), sheets['face_window'])
    write_png(os.path.join(out_dir, 'debug_id.png'), sheets['id'])
    # 4) frames.json (format of frames.sample.json + extra fields)
    frames = []
    for r in sorted(records, key=lambda q: (q['row'], q['col'])):
        fa = None if (r['dir'] == 'N' or r['face_anchor_f'] is None) else [int(math.floor(r['face_anchor_f'][0])), int(math.floor(r['face_anchor_f'][1]))]
        ys, xs = np.where(r['face_window'])
        eye = np.where((r['face1'] >= 0.25) & (r['L'] == 1))
        frames.append({'dir': r['dir'], 'name': r['name'], 'col': r['col'], 'row': r['row'], 'foot_anchor': [cw // 2, baseline_row],
                       'face_anchor': fa, 'face_anchor_float': None if fa is None else [round(r['face_anchor_f'][0], 2), round(r['face_anchor_f'][1], 2)],
                       'head_yaw_deg': round(r['head_yaw'], 1), 'face': FACE_KIND[r['dir']],
                       'action': r['action'], 't': round(r['t'], 4), 'mirrored': False,
                       'ground_origin_px': [round(r['origin_f'][0], 2), round(r['origin_f'][1], 2)],
                       'face_window_bbox': None if len(xs) == 0 else [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())],
                       'face_window_px': int(len(xs)),
                       'eye_centroid_px': None if len(eye[0]) == 0 else [round(float(eye[1].mean()), 1), round(float(eye[0].mean()), 1)]})
    fj = {'schema': 1, 'cell': [cw, ch], 'foot_anchor': [cw // 2, baseline_row], 'ppu_1x': round(meta['ppu'], 3), 'pitch_deg': meta.get('pitch', 30.0),
          'layout': {'cols': COLS, 'rows': [d for d, _ in DIRS]},
          'layer_order': {d: ([l for l in LAYER_ORDER if l != 'face'] if d == 'N' else list(LAYER_ORDER)) for d, _ in DIRS},
          'note': ('foot_anchor = bottom-centre of the drawing: the lowest opaque row (outline included) is row %d in every cell, centre column %d '
                   '(H20 convention, smith_8dir_manifest baseline_row 52). ground_origin_px = where the 3D ground point under the feet projects '
                   '(the hem is nearer the camera than the feet, so it sits ~3-4 px below). face_anchor = Head-bone point (0,-0.233,0.785) projected, floor. '
                   'N has no face. head_yaw_deg: 0 = facing camera, +90 = screen right. face_window = skin pixels of the head that are actually visible '
                   '(draw the face inside it; hair layers are drawn over the face).') % (baseline_row, cw // 2),
          'render': {k: meta[k] for k in meta if k not in ('timing',)},
          'frames': frames}
    json.dump(fj, open(os.path.join(out_dir, 'frames.json'), 'w'), indent=1, ensure_ascii=False)
    # 5) E mirror vs W real
    def comp(sl_rows):
        out = np.zeros((ch, W, 4), np.uint8)
        for k in ('body', 'hair_back', 'hair_front'): out = over(out, sheets[k][sl_rows])
        return out
    rowW = comp(slice(1 * ch, 2 * ch)); rowE = comp(slice(2 * ch, 3 * ch))
    rowEm = np.concatenate([rowE[:, c * cw:(c + 1) * cw][:, ::-1] for c in range(len(COLS))], 1)
    for k in ('body', 'hair_front', 'hair_back'):
        e = sheets[k][2 * ch:3 * ch]; write_png(os.path.join(out_dir, 'E_mirror_%s.png' % k), np.concatenate([e[:, c * cw:(c + 1) * cw][:, ::-1] for c in range(len(COLS))], 1))
    diff_px = []; sil_px = []
    dimg = np.zeros((ch, W, 4), np.uint8)
    for c in range(len(COLS)):
        a = rowW[:, c * cw:(c + 1) * cw]; b = rowEm[:, c * cw:(c + 1) * cw]
        d = (a != b).any(-1); s = (a[..., 3] > 0) != (b[..., 3] > 0)
        diff_px.append(int(d.sum())); sil_px.append(int(s.sum()))
        dd = np.zeros((ch, cw, 4), np.uint8); dd[..., 3] = 255; dd[..., :3] = 40; dd[d] = (255, 60, 60, 255); dd[s] = (255, 230, 0, 255)
        dimg[:, c * cw:(c + 1) * cw] = dd
    cmp_img = np.concatenate([on_bg(rowW), on_bg(rowEm), dimg], 0)
    write_png(os.path.join(out_dir, 'compare_E_mirror_vs_W@8x.png'), upscale(cmp_img, 8))
    # 6) preview (body -> face A -> hair_back -> hair_front), plus a no-face version
    stamp_cover = {}
    face_layer = np.zeros((H, W, 4), np.uint8)
    if faces:
        for r in records:
            if r['dir'] == 'N' or r['face_anchor_f'] is None: continue
            y0, x0 = r['row'] * ch, r['col'] * cw
            st = stamp(np.zeros((ch, cw, 4), np.uint8), faces[FACE_KIND[r['dir']]], (int(math.floor(r['face_anchor_f'][0])), int(math.floor(r['face_anchor_f'][1]))))
            face_layer[y0:y0 + ch, x0:x0 + cw] = st
            m = st[..., 3] > 0
            hf = (r['L'] == 3) & m; hb = (r['L'] == 2) & m; off = m & (r['L'] == 0)
            stamp_cover.setdefault(r['dir'], []).append({'name': r['name'], 'stamp_px': int(m.sum()), 'under_hair_front': int(hf.sum()), 'under_hair_back': int(hb.sum()),
                                                        'outside_sprite': int(off.sum()), 'on_skin': int((m & r['face_window']).sum())})
    full = np.zeros((H, W, 4), np.uint8)
    for k in ('body', 'face', 'hair_back', 'hair_front'):
        full = over(full, face_layer if k == 'face' else sheets[k])
    noface = np.zeros((H, W, 4), np.uint8)
    for k in ('body', 'hair_back', 'hair_front'): noface = over(noface, sheets[k])
    write_png(os.path.join(out_dir, 'preview@8x.png'), upscale(on_bg(full), 8))
    write_png(os.path.join(out_dir, 'preview_noface@8x.png'), upscale(on_bg(noface), 8))
    write_png(os.path.join(out_dir, 'face_window@8x.png'), upscale(on_bg(over(noface, sheets['face_window'])), 8))
    # 7) checks
    chk = {'cells': len(records), 'cells_ok': len(records) == len(DIRS) * len(COLS), 'shared_shift_dy': dy, 'palette_snapped_px': moved_total}
    rows_info = []
    for r in records:
        ys = np.where((r['L'] > 0).any(1))[0]; xs = np.where((r['L'] > 0).any(0))[0]
        rows_info.append((r['dir'], r['name'], int(ys.min()), int(ys.max()), int(ys.max() - ys.min() + 1), int(xs.min()), int(xs.max())))
    lowest = max(q[3] for q in rows_info); hs = [q[4] for q in rows_info]
    chk['hem'] = {'rule': 'lowest opaque row (outline included) <= %d' % hem_max_row, 'lowest_row': lowest, 'pass': lowest <= hem_max_row,
                  'per_dir_lowest': {d: max(q[3] for q in rows_info if q[0] == d) for d, _ in DIRS}}
    chk['height'] = {'target': target_h, 'min': min(hs), 'max': max(hs), 'pass': abs(max(hs) - target_h) <= 1,
                     'per_dir_max': {d: max(q[4] for q in rows_info if q[0] == d) for d, _ in DIRS},
                     'top_row_min': min(q[2] for q in rows_info), 'x_range': [min(q[5] for q in rows_info), max(q[6] for q in rows_info)]}
    def cols_of(img):
        a = img[..., 3] > 0; return sorted({rgb2hex(c) for c in img[a][:, :3]})
    cb, cf, cbk = cols_of(sheets['body']), cols_of(sheets['hair_front']), cols_of(sheets['hair_back'])
    newc = set(NEW_DEFAULT.values()) | set(meta.get('new_colours', {}).values())
    chk['colours'] = {'body': {'n': len(cb), 'list': cb, 'outside_palette': [c for c in cb if c not in allowed_body], 'new_used': sorted(newc & set(cb)),
                               'cold_banned_used': [c for c in cb if c in COLD_BANNED]},
                      'hair_front': {'n': len(cf), 'list': cf, 'outside_greys': [c for c in cf if c not in hair_allowed]},
                      'hair_back': {'n': len(cbk), 'list': cbk, 'outside_greys': [c for c in cbk if c not in hair_allowed]}}
    chk['colours']['pass'] = not (chk['colours']['body']['outside_palette'] or chk['colours']['body']['cold_banned_used'] or
                                  chk['colours']['hair_front']['outside_greys'] or chk['colours']['hair_back']['outside_greys'])
    alphas = sorted({int(v) for k in ('body', 'hair_front', 'hair_back') for v in np.unique(sheets[k][..., 3])})
    chk['alpha'] = {'values': alphas, 'pass': set(alphas) <= {0, 255}}
    overlap = int(sum(((sheets[a][..., 3] > 0) & (sheets[b][..., 3] > 0)).sum() for a, b in (('body', 'hair_front'), ('body', 'hair_back'), ('hair_front', 'hair_back'))))
    chk['layers_disjoint'] = {'overlap_px': overlap, 'pass': overlap == 0}
    # front hair over the real face parts (eyes/mouth/brows rendered as an occluder in the ID pass): per direction
    cover = {}
    for d, _ in DIRS:
        rs = [r for r in records if r['dir'] == d]
        fp = sum(int((r['face1'] >= 0.25).sum()) for r in rs)
        # face1 is the fraction of FACE sub-pixels that WON the depth test, so FACE pixels under hair do not exist by construction;
        # what we measure is: of the 1x pixels that contain visible face parts, how many ended up owned by the front-hair layer
        hf = sum(int(((r['face1'] >= 0.25) & (r['L'] == 3)).sum()) for r in rs)
        fw = [int(r['face_window'].sum()) for r in rs]
        cover[d] = {'face_part_px': fp, 'owned_by_hair_front_px': hf, 'ratio': round(hf / fp, 3) if fp else None,
                    'face_window_px_min': min(fw), 'face_window_px_max': max(fw)}
    chk['front_hair_over_face'] = cover
    if stamp_cover: chk['face_stamp_A_under_hair'] = stamp_cover
    chk['W_real_vs_E_mirror'] = {'diff_px_per_col': dict(zip(COLS, diff_px)), 'silhouette_xor_px_per_col': dict(zip(COLS, sil_px)),
                                 'note': 'W is rendered (not mirrored). Differences come from the walk phase (arms/hem) and asymmetric parts.'}
    an = [f for f in frames if f['dir'] != 'N']
    chk['anchors'] = {'face_anchor_non_null_except_N': all(f['face_anchor'] is not None for f in an) and all(f['face_anchor'] is None for f in frames if f['dir'] == 'N'),
                      'head_yaw_by_dir': {d: [f['head_yaw_deg'] for f in frames if f['dir'] == d] for d, _ in DIRS},
                      'face_anchor_inside_window': {d: [bool(f['face_window_bbox'] and f['face_anchor'] and f['face_window_bbox'][0] - 1 <= f['face_anchor'][0] <= f['face_window_bbox'][2] + 1)
                                                        for f in frames if f['dir'] == d] for d in ('S', 'W', 'E')}}
    chk['render'] = {k: meta[k] for k in meta}
    for k, v in (extra_checks or {}).items(): chk[k] = v
    chk['pass_all'] = bool(chk['cells_ok'] and chk['hem']['pass'] and chk['height']['pass'] and chk['colours']['pass'] and chk['alpha']['pass'] and chk['layers_disjoint']['pass']
                           and all(v.get('pass', True) for v in (extra_checks or {}).values()))
    chk['failed'] = [k for k in ('hem', 'height', 'colours', 'alpha', 'layers_disjoint') if not chk[k]['pass']] + [k for k, v in (extra_checks or {}).items() if not v.get('pass', True)] + ([] if chk['cells_ok'] else ['cells'])
    json.dump(chk, open(os.path.join(out_dir, 'check.json'), 'w'), indent=1, ensure_ascii=False, default=lambda o: o.tolist() if hasattr(o, 'tolist') else str(o))
    return chk

def _ring_mask(r):
    """pixels that are outline (dark) in the final body layer"""
    return (r['L'] == 1) & (np.all(r['C'] == np.array(hex2rgb(OUTLINE), np.uint8), -1))
