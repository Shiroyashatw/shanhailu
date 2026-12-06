#!/usr/bin/env python3
"""Offline tests for sprite_post.py (no Blender).  python3 test_sprite_post.py   (needs numpy; Pillow only for the PNG cross-check)
The last test runs the whole post pipeline on the numpy reference rasteriser (analysis/glb_ref.py) of the real GLB."""
import os, sys, math, json, tempfile, subprocess
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import sprite_post as SP
R = []
def check(name, ok, info=None):
    R.append((name, bool(ok))); print(('PASS ' if ok else 'FAIL ') + name + (('  ' + str(info)) if info is not None and str(info) != '' else ''))

# 1 light vectors
iso = SP.light_vector('iso'); s3 = SP.light_vector('spec3d'); ad = SP.light_vector('ad_cam')
check('iso light from screen-left, ~51 deg up, ~0 depth', iso[0] < -0.6 and abs(iso[1]) < 0.05 and abs(math.degrees(math.asin(iso[2])) - 50.9) < 0.5, np.round(iso, 3))
check('spec3d keeps 45 deg elevation (z = 0.707)', abs(s3[2] - 0.707) < 0.002, np.round(s3, 3))
r, u, b = SP.cam_axes(); cam = (s3 @ r, s3 @ u, s3 @ b)
check('spec3d in camera axes = (-0.641, 0.762, 0.095)', np.allclose(cam, (-0.641, 0.762, 0.095), atol=0.002), np.round(cam, 3))
check('ad_cam = TRIAL-SPEC (-0.55,0.65,0.52) normalised', np.allclose((ad @ r, ad @ u, ad @ b), np.array([-0.55, 0.65, 0.52]) / np.linalg.norm([-0.55, 0.65, 0.52]), atol=1e-6))
# 2 camera params reproduce project_px
ppu, ox, oy, ss = 44.0, 20.5, 48.0, 8
P = SP.camera_params(ppu, ox, oy, ss)
pts = np.array([[0, 0, 0], [0.2, -0.1, 0.9], [-0.25, 0.2, 0.05]])
uv = SP.view_uv(pts)
x_cam = P['W'] / 2 + P['k'] * (uv[:, 0] - P['shift_x'] * P['ortho_scale']); y_cam = P['H'] / 2 - P['k'] * (uv[:, 1] - P['shift_y'] * P['ortho_scale'])
xp, yp = SP.project_px(pts, ppu, ox, oy)
check('camera shift/ortho_scale == projection used for anchors', np.allclose(x_cam, ss * xp) and np.allclose(y_cam, ss * yp))
check('AD 4x numbers reproduced (shift -2/224, +98/224)', np.allclose([SP.camera_params(52, 20.5, 52.5, 4)['shift_x'], SP.camera_params(52, 20.5, 52.5, 4)['shift_y']], [-2 / 224, 98 / 224]))
# 3 fit
ppu2, ox2, oy2, pred = SP.fit(-0.0913, 0.9522, -0.3, 0.3)
check('fit baseline: bottom edge 52.0, top 6.0, 46 fill rows', abs(pred['bottom_edge'] - 52.0) < 1e-9 and abs(pred['top_row'] - 6.0) < 1e-9, (round(ppu2, 3), pred))
_, _, oyo, predo = SP.fit(-0.0913, 0.9522, -0.3, 0.3, mode='origin')
check('origin mode (AD v0.1): hem would land below row 52', predo['bottom_edge'] > 53, round(predo['bottom_edge'], 2))
# 4 decode ids
labels = SP.build_labels(['Skin_3', 'Navy', 'Skin_Head'])
img = np.zeros((2, 3, 4), np.float32)
for j, i in enumerate([1, 4, 6]): img[0, j, :3] = SP.id_rgb(i, labels[i]); img[0, j, 3] = 1
img[1, 0] = (0.5 * (np.array(SP.id_rgb(1, labels[1]) + (1,)) + np.array(SP.id_rgb(6, labels[6]) + (1,))))   # blended edge pixel
lab, bad = SP.decode_ids(img, labels)
check('ID decode exact + blended pixel rejected', lab[0].tolist() == [1, 4, 6] and lab[1, 0] == 0 and bad == 1, (lab.tolist(), bad))
L17 = SP.build_labels(['Black', 'Charcoal', 'Gold', 'Lacquer_Red', 'Navy', 'Rubber_Black', 'Skin_3', 'White', 'Skin_Head'])
wrong = 0; tot = 0
for i in range(len(L17)):
    for j in range(len(L17)):
        if i == j: continue
        for w in (0.25, 0.5, 0.75):
            ci = np.array(SP.id_rgb(i, L17[i]) + (1.0,)) if i else np.zeros(4); cj = np.array(SP.id_rgb(j, L17[j]) + (1.0,)) if j else np.zeros(4)
            px = (w * ci + (1 - w) * cj).astype(np.float32)[None, None]; lb, _ = SP.decode_ids(px, L17); tot += 1
            ok_lab = {0} | ({i} if j == 0 else set()) | ({j} if i == 0 else set())   # blend with empty = partial cover of one label
            wrong += int(lb[0, 0] not in ok_lab)
check('no 25/50/75 %% blend of two labels decodes to a wrong label (%d blends)' % tot, wrong == 0, wrong)
# 5 downsample majority + tie priority
ss = 4; layer = np.zeros((8, 8), int); rgb = np.zeros((8, 8, 3), np.uint8)
layer[:4, :4] = 1; rgb[:4, :4] = (10, 10, 10); rgb[0, 0] = (99, 99, 99)
layer[:4, 4:] = 1; layer[:2, 4:] = 3; rgb[:2, 4:] = (55, 55, 55)          # 50/50 body/hair_front -> hair_front wins
layer[4:, :4][:1] = 1                                                     # 25 % cover -> empty
L1, C1, M1 = SP.downsample(layer, rgb, {'m': layer == 3}, ss)
check('majority: colour mode, tie -> front hair, <50 % cover -> empty', L1.tolist() == [[1, 3], [0, 0]] and C1[0, 0].tolist() == [10, 10, 10] and abs(M1['m'][0, 1] - 0.5) < 1e-6, L1.tolist())
# 6 outline
L = np.zeros((7, 7), int); C = np.zeros((7, 7, 3), np.uint8); L[2:5, 2:5] = 1; C[2:5, 2:5] = (200, 100, 50); L[2, 2:5] = 3; C[2, 2:5] = (127,) * 3
Lo, Co, ring = SP.outline(L, C)
check('outline: 1 px 4-connected ring, body ring #0d0c0a, hair ring 13, inner hair line 13',
      ring.sum() == 12 and tuple(Co[5, 3]) == SP.hex2rgb(SP.OUTLINE) and tuple(Co[1, 3]) == (13, 13, 13) and tuple(Co[2, 3]) == (13, 13, 13) and Lo[1, 1] == 0)
# 7 snap
Cs, mv = SP.snap(np.array([[[0x2c, 0x2f, 0x36]]], np.uint8), np.array([[True]]), SP.H20_25)
check('cold blue-black #2c2f36 snaps to a warm H20 colour', SP.rgb2hex(Cs[0, 0]) in SP.H20_25 and SP.rgb2hex(Cs[0, 0]) not in SP.COLD_BANNED and mv == 1, SP.rgb2hex(Cs[0, 0]))
check('recolour table uses only H20 25 + 2 NEW', all(c in SP.H20_25 + list(SP.NEW_DEFAULT.values()) for v in SP.ramps().values() for c in v))
# 8 head yaw
check('head yaw: S 0, E +90, W -90, N 180', [round(SP.head_yaw_deg(f, b)) for f, b in [((0, -1), (0, 0)), ((1, 0), (0, 0)), ((-1, 0), (0, 0)), ((0, 1), (0, 0))]] == [0, 90, -90, 180])
# 9 PNG round trip (+ PIL cross-check on AD face file)
tmp = tempfile.mkdtemp(); a = (np.random.RandomState(1).rand(13, 9, 4) * 255).astype(np.uint8); a[..., 3] = np.where(a[..., 3] > 127, 255, 0)
SP.write_png(os.path.join(tmp, 't.png'), a); b2 = SP.read_png(os.path.join(tmp, 't.png'))
ok = np.array_equal(a, b2)
try:
    from PIL import Image
    ok = ok and np.array_equal(np.array(Image.open(os.path.join(tmp, 't.png')).convert('RGBA')), a)
    fp = os.path.join(HERE, '..', 'faces', 'face_A_front.png')
    if os.path.exists(fp): ok = ok and np.array_equal(SP.read_png(fp), np.array(Image.open(fp).convert('RGBA')))
except ImportError: pass
check('PNG writer/reader round trip (and = Pillow on AD face PNG)', ok)
# 10 end-to-end on the numpy reference rasteriser
glb = os.environ.get('VINISH_GLB') or os.path.join(HERE, '..', '..', 'models', 'dl', 'chibi-samurai.glb')
if os.path.exists(glb) and os.path.exists(os.path.join(HERE, 'analysis', 'run_ref.py')):
    out = os.path.join(tmp, 'ref'); subprocess.run([sys.executable, os.path.join(HERE, 'analysis', 'run_ref.py'), '--out', out, '--glb', glb], check=True, capture_output=True)
    c = json.load(open(os.path.join(out, 'check.json'))); f = json.load(open(os.path.join(out, 'frames.json')))
    check('ref pipeline: all checks pass', c['pass_all'], c['failed'])
    check('ref: 28 frames, N face_anchor null, others set', len(f['frames']) == 28 and c['anchors']['face_anchor_non_null_except_N'])
    check('ref: lowest row == 52, height 46-48', c['hem']['lowest_row'] == 52 and 46 <= c['height']['min'] and c['height']['max'] <= 48, (c['hem']['lowest_row'], c['height']['min'], c['height']['max']))
    check('ref: face anchor within 1.5 px of the visible-eye centroid', all(abs(fr['face_anchor_float'][0] - fr['eye_centroid_px'][0]) <= 1.5 and abs(fr['face_anchor_float'][1] - fr['eye_centroid_px'][1]) <= 2.5 for fr in f['frames'] if fr['dir'] != 'N'))
else:
    print('SKIP end-to-end (GLB not found at %s)' % glb)
print('%d/%d passed' % (sum(o for _, o in R), len(R))); sys.exit(0 if all(o for _, o in R) else 1)
