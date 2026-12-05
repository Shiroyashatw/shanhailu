"""layout80c 範圍 2 驗收：鐵鋪 2D 貼片的對比、色數、texel（tests/e2e-v2layout80c.js 截圖後呼叫；也可單獨跑）。
用法：python3 -I tests/evidence-v2layout80c-decor.py <截圖資料夾>   → stdout 一行 JSON（另寫 <資料夾>/decor_measure.json）
量法照 TA calc/decor_light（docs/handoff/layout80c/decor_light/analyze.py、cmp2.py、summ2.py），只改路徑、合成一支：
・同機同鏡位，貼片顯示／隱藏各一張（smith_<名>.png／smith_<名>_nodecor.png）；info.json 給每片四角在畫布上的投影。
・每個畫面像素反投影回貼片的 (s,t) → 對到哪一個貼片 texel、定稿色（alpha≥128 才算）。
・WCAG 相對亮度（sRGB→線性，0.2126/0.7152/0.0722）、8 位元最終色（截圖 PNG）。
・金屬對台面：金屬像素同位置、貼片隱藏那張的像素，只留「台面褐色」（R/G≥1.3、B/G<0.75，同 cmp2.tableonly）取中位數；另報台面最亮 10%（亮度 p90）。
・金屬對掛板（A1／A2）、字對牌底（A5）：同一張（貼片顯示）裡兩種定稿色各自的渲染中位數。
・色數：貼片內部像素（邊界各剝 2 px，同 summ2.inner）去重 RGB；類內 ΔE76（對該定稿色中位）p90。
・每個 texel 一種色：內部像素依「低解析格心取樣到的 texel」分組，數每組去重 RGB；不混色：依低解析像素（div×div 畫面 px，從畫布左下角對齊）分組，數每格去重 RGB。
・texel 比例：每片 u、v 兩邊在畫面上的長度 ÷ texel 數＝每 texel 幾 px；水平／垂直分量另列；場景 texel＝低解析像素（畫布寬 ÷ RT.low 寬）。"""
import json, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX = os.path.join(ROOT, 'data/stage1/textures/')
METAL, LEDGER, BOARD, TEXT, BASE = '#9c958a', '#ada08a', '#2e2218', '#b9ac95', '#4a3626'


def lin(c):
    c = np.asarray(c, float) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def lum(rgb):
    l = lin(rgb)
    return 0.2126 * l[..., 0] + 0.7152 * l[..., 1] + 0.0722 * l[..., 2]


def cr_l(la, lb):
    hi, lo = max(la, lb), min(la, lb)
    return (hi + .05) / (lo + .05)


def cr(a, b): return cr_l(float(lum(np.asarray(a))), float(lum(np.asarray(b))))


def lab(rgb):
    c = lin(rgb)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ M.T / np.array([0.9505, 1, 1.089])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


hexc = lambda c: '#%02x%02x%02x' % tuple(int(v) for v in c)


def quads(d, nm):
    """每片：畫面像素 → (texel x, texel y, 定稿色)；回傳 dict id → 資料"""
    info = json.load(open(os.path.join(d, 'info.json')))[nm]
    A = np.array(Image.open(os.path.join(d, 'smith_%s.png' % nm)).convert('RGB')).astype(int)
    nb = os.path.join(d, 'smith_%s_nodecor.png' % nm)
    B = np.array(Image.open(nb).convert('RGB')).astype(int) if os.path.exists(nb) else None
    W_, H_, X0, Y0 = info['canvas']
    out = {}
    for q in info['quads']:
        P = np.array(q['scr'])   # 四角的畫面 px（左下、右下、右上、左上；u 沿 0→1、v 沿 0→3）
        p0, e1, e2 = P[0], P[1] - P[0], P[3] - P[0]
        M = np.array([e1, e2]).T
        if abs(np.linalg.det(M)) < 1e-6: continue
        img = np.array(Image.open(TEX + q['img'] + '.png').convert('RGBA'))
        ph, pw = img.shape[:2]
        x0, x1, y0, y1 = int(P[:, 0].min()) - 2, int(P[:, 0].max()) + 3, int(P[:, 1].min()) - 2, int(P[:, 1].max()) + 3
        ys, xs = np.mgrid[y0:y1, x0:x1]
        st = np.linalg.solve(M, (np.stack([xs.ravel() + .5, ys.ravel() + .5], 1) - p0).T).T
        s, t = st[:, 0], st[:, 1]
        ins = (s >= 0) & (s < 1) & (t >= 0) & (t < 1)
        tx, ty = np.clip((s * pw).astype(int), 0, pw - 1), np.clip(((1 - t) * ph).astype(int), 0, ph - 1)
        ok = ins.copy(); ok[ins] = img[ty[ins], tx[ins], 3] >= 128
        sx, sy = xs.ravel(), ys.ravel()
        ok &= (sx >= X0) & (sx < X0 + W_) & (sy >= Y0) & (sy < Y0 + H_)
        src = [hexc(c) for c in img[ty[ok], tx[ok], :3]]
        # 低解析像素：RT.low 以 gl.viewport(0,0) 從畫布左下角往上放大（div 倍、最近取樣）→ 畫布座標 x//div、(H−1−y)//div；那一格實際取樣的 texel＝格心反投影
        dv = info['div']; cx, cy = sx - X0, sy - Y0; li, lj = cx // dv, (H_ - 1 - cy) // dv
        cc = np.stack([X0 + li * dv + dv / 2, Y0 + H_ - (lj * dv + dv / 2)], 1) - p0
        sc = np.linalg.solve(M, cc.T).T
        ltx, lty = np.clip((sc[:, 0] * pw).astype(int), 0, pw - 1), np.clip(((1 - sc[:, 1]) * ph).astype(int), 0, ph - 1)
        out[q['id']] = dict(img=q['img'], n=int(ok.sum()), px=A[sy[ok], sx[ok]], behind=None if B is None else B[sy[ok], sx[ok]], src=np.array(src),
                            tx=tx[ok], ty=ty[ok], sx=sx[ok], sy=sy[ok], lk=(li * 100000 + lj)[ok], ltk=(ltx * 1000 + lty)[ok], pw=pw, ph=ph, scr=P, nsrc=len(set(hexc(c) for c in img[..., :3][img[..., 3] >= 128])),
                            changed=float((np.abs(A[sy[ok], sx[ok]] - B[sy[ok], sx[ok]]).sum(1) > 0).mean()) if B is not None and ok.sum() else None)
    return out, info


def table_cr(r, col):
    m = r['src'] == col
    if r['behind'] is None or m.sum() < 10: return None
    b, a = r['behind'][m], r['px'][m]
    ok = (b[:, 0] / np.maximum(b[:, 1], 1) >= 1.3) & (b[:, 2] / np.maximum(b[:, 1], 1) < 0.75)
    if ok.sum() < 10: return None
    am, bm = np.median(a[ok], 0), np.median(b[ok], 0)
    lb = lum(b[ok]); top = float(np.percentile(lb, 90))
    return dict(cr=round(cr(am, bm), 3), cr_top10=round(cr_l(float(lum(am)), top), 3), n=int(ok.sum()), of=int(m.sum()), table=bm.astype(int).tolist(), metal=am.astype(int).tolist())


def pair_cr(r, c1, c2):
    m1, m2 = r['src'] == c1, r['src'] == c2
    if m1.sum() < 5 or m2.sum() < 5: return None
    a, b = np.median(r['px'][m1], 0), np.median(r['px'][m2], 0)
    return dict(cr=round(cr(a, b), 3), a=a.astype(int).tolist(), b=b.astype(int).tolist(), n=[int(m1.sum()), int(m2.sum())])


def inner(r, rad=2):
    """邊界各剝 rad px：(2rad+1)² 方窗內全是同一個定稿色、而且都在貼片裡才留（同 summ2.inner）"""
    ks = sorted(set(r['src'])); labv = np.array([ks.index(k) for k in r['src']])
    xs, ys = r['sx'], r['sy']; x0, y0 = xs.min(), ys.min()
    g = np.full((ys.max() - y0 + 1 + 2 * rad, xs.max() - x0 + 1 + 2 * rad), -2)
    g[ys - y0 + rad, xs - x0 + rad] = labv
    H, W = g.shape[0] - 2 * rad, g.shape[1] - 2 * rad
    mn = mx = None
    for dy in range(2 * rad + 1):
        for dx in range(2 * rad + 1):
            w = g[dy:dy + H, dx:dx + W]
            mn = w.copy() if mn is None else np.minimum(mn, w); mx = w.copy() if mx is None else np.maximum(mx, w)
    keep = (mn == mx) & (mn >= 0)
    return keep[ys - y0, xs - x0], labv


def colors(r):
    k, labv = inner(r)
    px, lv = r['px'][k], labv[k]
    if len(px) < 20: return dict(inner=int(len(px)))
    L = lab(px); de = np.zeros(len(px))
    for c in set(lv):
        m = lv == c; de[m] = np.linalg.norm(L[m] - np.median(L[m], 0), axis=1)
    # 每個低解析像素（div×div 畫面 px）裡幾種色＝有沒有混色；每個 texel（以低解析格心取樣）在畫面上幾種色
    blk, per = {}, {}
    for a, t, c in zip(r['lk'][k], r['ltk'][k], map(tuple, px)): blk.setdefault(a, set()).add(c); per.setdefault(t, set()).add(c)
    nper, nl = np.array([len(v) for v in per.values()]), np.array([len(v) for v in blk.values()])
    return dict(inner=int(len(px)), src=r['nsrc'], distinct=len(set(map(tuple, px))), dE_p90=round(float(np.percentile(de, 90)), 3), dE_max=round(float(de.max()), 2),
                texels=int(len(nper)), texel_1color=int((nper == 1).sum()), texel_max_colors=int(nper.max()),
                low_px=int(len(nl)), low_1color=int((nl == 1).sum()), low_max_colors=int(nl.max()))


def texel_ratio(r, low):
    P = r['scr']; u, v = P[1] - P[0], P[3] - P[0]
    return dict(u_px_per_texel=round(float(np.hypot(*u)) / r['pw'], 3), v_px_per_texel=round(float(np.hypot(*v)) / r['ph'], 3),
                u_dx=round(abs(float(u[0])) / r['pw'], 3), u_dy=round(abs(float(u[1])) / r['pw'], 3), v_dx=round(abs(float(v[0])) / r['ph'], 3), v_dy=round(abs(float(v[1])) / r['ph'], 3),
                scene_texel_px=low, u_h_vs_scene=round(abs(float(u[0])) / r['pw'] / low, 3), v_v_vs_scene=round(abs(float(v[1])) / r['ph'] / low, 3))


def main(d):
    R = {}
    for nm in ('day', 'night', 'closed', 'north_day', 'north_night'):
        if not os.path.exists(os.path.join(d, 'smith_%s.png' % nm)): continue
        Q, info = quads(d, nm); low = info['canvas'][0] / info['low'][0]
        o = R[nm] = dict(phase=info['phase'], open=info['open'], B=info['B'], low_px=round(low, 4), q={})
        for qid, r in Q.items():
            e = o['q'][qid] = dict(img=r['img'], n=r['n'], changed=r['changed'])
            if qid == 'A4' or qid.startswith('A7'):
                e['metal_vs_table'] = table_cr(r, METAL)
                if qid == 'A4': e['ledger_vs_table'] = table_cr(r, LEDGER)
            if qid in ('A1', 'A2'): e['metal_vs_board'] = pair_cr(r, METAL, BOARD)
            if qid == 'A5': e['text_vs_base'] = pair_cr(r, TEXT, BASE)
            e['colors'] = colors(r)
            e['texel'] = texel_ratio(r, low)
    json.dump(R, open(os.path.join(d, 'decor_measure.json'), 'w'), ensure_ascii=False, indent=1)
    print(json.dumps(R, ensure_ascii=False))


if __name__ == '__main__':
    main(sys.argv[1])
