#!/usr/bin/env python3
# 依據：Game Art Director 2026-12-06 17:12 交辦（T-69 第③步）
# 量角色對「腳下地面」的 WCAG 2.x 對比（目標 ≥3:1）。只讀截圖，不改 sprite、不改場景。
# 用法：python3 -I measure_contrast.py --root <遊戲工作副本 e8d4755>   （先跑 harness/run.js 產生 shots/）
#
# 量法
#   ・角色像素：截圖 <ph>_full.png 上，立牌 sprite 不透明（alpha≥128，同遊戲 drawFig）的位置。
#       主數字＝「身體內部」：再排除剪影最外一圈（4 鄰有任一透明的像素＝外框／描邊），也就是不含描邊。
#       另報「全部不透明像素（含描邊）」。截圖像素與 sprite×TINT 逐點比對，確認截圖就是遊戲實際畫出的顏色。
#   ・地面像素：截圖 <ph>_clean.png（同一時間、同一鏡頭，只是沒畫立牌與立牌影子）上，腳點所在那一格地面的整個菱形
#       （中心＝腳點＝格中心，|dx|/32+|dy|/16 ≤ 1，64×32 px）。用整幀 canvas 截圖像素，不是遊戲內設定色。
#   ・代表色：先把每個像素換成相對亮度 L，再取中位數（主數字）；另報「平均線性 RGB 再算 L」。
#   ・公式（WCAG 2.x）：sRGB 通道 c/255 → c≤0.04045 ? c/12.92 : ((c+0.055)/1.055)^2.4；
#       L = 0.2126R + 0.7152G + 0.0722B；對比 = (L亮+0.05)/(L暗+0.05)。
import argparse, json, os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser(); ap.add_argument('--root', required=True); ap.add_argument('--shots', default=os.path.join(HERE, 'shots'))
a = ap.parse_args()

def lin(c):
    c = np.asarray(c, float) / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def L_of(rgb):
    l = lin(rgb); return 0.2126 * l[..., 0] + 0.7152 * l[..., 1] + 0.0722 * l[..., 2]
def ratio(l1, l2):
    hi, lo = max(l1, l2), min(l1, l2); return (hi + 0.05) / (lo + 0.05)
def L_meanlin(rgb):
    m = lin(rgb).mean(0); return float(0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2])
def hexc(v): return '#%02x%02x%02x' % tuple(int(round(x)) for x in v)

def sprite_rgba(f):
    if f['id'] == 'folk_smith':
        im = np.array(Image.open(os.path.join(a.root, 'img', 'iso', 'folk.png')).convert('RGBA'))
        return im[f['sy']:f['sy'] + f['h'], f['sx']:f['sx'] + f['w']]
    return np.array(Image.open(os.path.join(HERE, f['src'].replace('/__bb/', ''))).convert('RGBA'))

LABEL = {'vinish': 'Vinish（face A，S stand，40×61 補 5 列）', 'folk_smith': '遊戲鐵匠（img/iso/folk.png 第 1 列 np_shigan 正面站；= 鐵鋪櫃台後掌櫃同一張圖）',
         'h20': 'H20 手繪鐵匠（比較圖 1× 還原，S stand）'}
res = {'basis': '依據：Game Art Director 2026-12-06 17:12 交辦（T-69 第③步）', 'target': 3.0,
       'method': {
           'character_pixels': '<ph>_full.png 上立牌不透明像素（sprite alpha≥128）。primary＝身體內部（排除 4 鄰有透明的最外一圈，即不含描邊）；also＝全部不透明（含描邊）',
           'ground_pixels': '<ph>_clean.png（無立牌、無立牌影子）上腳點那一格的整個地面菱形：中心＝腳點（格中心），|dx|/32+|dy|/16≤1，64×32 px；整幀截圖像素，不是遊戲設定色',
           'representative': 'primary＝逐像素相對亮度 L 的中位數；also＝平均線性 RGB 再算 L',
           'formula': 'WCAG 2.x：c=v/255；c≤0.04045 ? c/12.92 : ((c+0.055)/1.055)^2.4；L=0.2126R+0.7152G+0.0722B；ratio=(Lhi+0.05)/(Llo+0.05)',
           'tint': '黃昏人物色調照 js/ui_localiso.js:45 TINT.dusk=[1,0.86,0.74]（逐通道相乘；第 307–315 行 drawFig 套用）'},
       'phases': {}}
crops = {}
for ph in ('day', 'dusk'):
    P = json.load(open(os.path.join(a.shots, 'placement_%s.json' % ph)))
    full = np.array(Image.open(os.path.join(a.shots, ph + '_full.png')).convert('RGB')).astype(int)
    clean = np.array(Image.open(os.path.join(a.shots, ph + '_clean.png')).convert('RGB')).astype(int)
    assert full.shape == (720, 1280, 3), full.shape
    out = {'hour': P['hour'], 'game_t': P['game_state']['t'], 'game_phase': P['game_state']['phaseOf'], 'figs': {}}
    for f in P['figs']:
        spr = sprite_rgba(f); m = spr[:, :, 3] >= 128
        pad = np.pad(m, 1); inner = m & pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:]
        x0, y0, w, h = [int(v) for v in f['sprite_page']]
        reg = full[y0:y0 + h, x0:x0 + w]
        tint = np.array(f['tint'])
        expect = np.clip(np.floor(spr[:, :, :3] * tint + 0.5), 0, 255)   # Uint8ClampedArray 四捨五入
        match = float((np.abs(reg[m] - expect[m]).max(1) <= 1).mean())
        fx, fy = [int(v) for v in f['foot_page']]
        yy, xx = np.mgrid[fy - 16:fy + 17, fx - 32:fx + 33]
        dm = (np.abs(xx - fx) / 32 + np.abs(yy - fy) / 16) <= 1
        g = clean[yy[dm], xx[dm]]
        Lg = L_of(g)
        body_all, body_in = reg[m], reg[inner]
        Lb_all, Lb_in = L_of(body_all), L_of(body_in)
        gmed, bmed, bmed_all = float(np.median(Lg)), float(np.median(Lb_in)), float(np.median(Lb_all))
        r = {
            'label': LABEL[f['id']], 'tile_cr': [f['c'], f['r']], 'foot_page_xy': [fx, fy], 'sprite_page_xywh': [x0, y0, w, h],
            'screenshot_matches_sprite_x_tint': round(match, 4),
            'ground': {'region': 'diamond center (%d,%d) half-size 32×16 px（page 座標）' % (fx, fy), 'n_px': int(dm.sum()),
                       'L_median': round(gmed, 4), 'L_meanlin': round(L_meanlin(g), 4), 'rgb_median': hexc(np.median(g, 0)),
                       'L_p10_p90': [round(float(np.percentile(Lg, 10)), 4), round(float(np.percentile(Lg, 90)), 4)]},
            'body_inner': {'n_px': int(inner.sum()), 'L_median': round(bmed, 4), 'L_meanlin': round(L_meanlin(body_in), 4), 'rgb_median': hexc(np.median(body_in, 0))},
            'body_all_opaque': {'n_px': int(m.sum()), 'L_median': round(bmed_all, 4), 'L_meanlin': round(L_meanlin(body_all), 4)},
            'contrast': {
                'primary_median_inner': round(ratio(bmed, gmed), 2),
                'meanlin_inner': round(ratio(L_meanlin(body_in), L_meanlin(g)), 2),
                'median_all_opaque': round(ratio(bmed_all, gmed), 2),
                'share_inner_px_ge3_vs_ground_median': round(float(np.mean([ratio(float(l), gmed) >= 3 for l in Lb_in])), 3),
            }}
        r['pass_3to1_primary'] = r['contrast']['primary_median_inner'] >= 3.0
        out['figs'][f['id']] = r
    # 遊戲自己畫的掌櫃（folk 第 1 列，櫃台後，下半身被櫃台擋）：驗證 TINT 套法與遊戲一致（只比上半部 30 列）
    folk = np.array(Image.open(os.path.join(a.root, 'img', 'iso', 'folk.png')).convert('RGBA'))[58:58 + 30, 0:40]
    T = P['figs'][0]['tint']; st = P['game_state']['iso']
    cv = [f for f in P['figs'] if f['id'] == 'vinish'][0]['canvas_page']
    kx = round((3.0 - 18.1) * 32 + 1266 - st['cam'][0] + cv[0]); ky = round(21.1 * 16 + 130 - st['cam'][1] + cv[1])   # 掌櫃站位 [3.0,18.1]（ui_localiso.js AREA.huiyao.inside.hy_smith）
    mk = folk[:, :, 3] >= 128; reg = full[ky - 58:ky - 58 + 30, kx - 20:kx + 20]
    exp = np.clip(np.floor(folk[:, :, :3] * np.array(T) + 0.5), 0, 255)
    out['ingame_shopkeeper_tint_check'] = {'foot_page_xy': [kx, ky], 'rows_checked': '0–29（櫃台以上）', 'match_ratio': round(float((np.abs(reg[mk] - exp[mk]).max(1) <= 1).mean()), 4)}
    res['phases'][ph] = out
    # 裁切放大 ×4（最近鄰）：含三個立牌與櫃台後的遊戲掌櫃
    X0, Y0, X1, Y1 = 590, 330, 780, 500
    for kind in ('full', 'clean'):
        src = Image.open(os.path.join(a.shots, '%s_%s.png' % (ph, kind))).convert('RGB').crop((X0, Y0, X1, Y1))
        src.resize(((X1 - X0) * 4, (Y1 - Y0) * 4), Image.NEAREST).save(os.path.join(a.shots, '%s_%s_crop@4x.png' % (ph, kind)))
    res['crop@4x'] = {'page_box_x0y0x1y1': [X0, Y0, X1, Y1], 'scale': 4, 'resample': 'nearest'}
json.dump(res, open(os.path.join(HERE, 'contrast.json'), 'w'), ensure_ascii=False, indent=1)
for ph, o in res['phases'].items():
    for k, r in o['figs'].items():
        c = r['contrast']
        print(ph, k, 'primary', c['primary_median_inner'], 'meanlin', c['meanlin_inner'], 'all', c['median_all_opaque'], 'share>=3', c['share_inner_px_ge3_vs_ground_median'],
              'Lbody', r['body_inner']['L_median'], 'Lground', r['ground']['L_median'], 'match', r['screenshot_matches_sprite_x_tint'])
    print(ph, 'shopkeeper tint check', o['ingame_shopkeeper_tint_check'])
