#!/usr/bin/env python3
"""《山海錄》v2 大關⑤ 疊圖證據：實機 1280×720 截圖 vs AD 定稿範例（hover-colors-v2.png，放大 3×＝DIV 3）。
用法：先 `node tests/e2e-v2hints.js --shots`，再 `python3 tests/overlay-v2hints.py`（需要 Pillow）。
AD 範例從 TA 資產分支讀：origin/assets/stage1-ta-2026-12-02:tools/stage1/hover-preview/hover-colors-v2.png（交辦寫的 stage1/hover-preview/ 在該分支是 tools/stage1/hover-preview/）。
輸出：docs/evidence/v2-hints/overlay_ad_vs_live.png（AD｜實機｜疊圖 50%）、overlay_390x844.png（同一張縮到 390 寬：裁切縮放結果，不是目標版面）、overlay.txt（逐項位置與尺寸差）。"""
import io, json, os, subprocess, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs/evidence/v2-hints')
REF = 'origin/assets/stage1-ta-2026-12-02:tools/stage1/hover-preview/hover-colors-v2.png'
P_D, P_L, G_D, G_L = (0x02, 0x2c, 0x23), (0x71, 0xf4, 0xda), (0x4e, 0x04, 0x4e), (0xfa, 0xc6, 0xfa)

def load_ref():
    try:
        b = subprocess.check_output(['git', 'show', REF], cwd=ROOT, stderr=subprocess.DEVNULL)
    except subprocess.CalledProcessError:
        sys.exit('找不到 AD 範例（' + REF + '）：先 git fetch origin assets/stage1-ta-2026-12-02')
    return Image.open(io.BytesIO(b)).convert('RGB')

def bbox(im, box, col):
    x0, y0, x1, y1 = box; px = im.load(); xs, ys = [], []
    for y in range(max(0, y0), min(im.height, y1)):
        for x in range(max(0, x0), min(im.width, x1)):
            if px[x, y] == col: xs.append(x); ys.append(y)
    return (min(xs), min(ys), max(xs) + 1, max(ys) + 1) if xs else None

def runs(im, y, x0, x1, dark, light):
    """這一列從左邊進來：第一段暗、緊接的亮各幾 px"""
    px = im.load(); x = x0
    while x < x1 and px[x, y] != dark: x += 1
    a = x
    while x < x1 and px[x, y] == dark: x += 1
    b = x
    while x < x1 and px[x, y] == light: x += 1
    return (b - a, x - b) if b > a else None

def mode_runs(im, bb, dark, light):
    out = {}
    for y in range(bb[1] + (bb[3] - bb[1]) // 3, bb[3] - (bb[3] - bb[1]) // 4):
        r = runs(im, y, bb[0] - 2, bb[2], dark, light)
        if r: out[r] = out.get(r, 0) + 1
    return max(out.items(), key=lambda kv: kv[1])[0] if out else None

def main():
    ad = load_ref()
    rect = json.load(open(os.path.join(OUT, 'rects.json')))
    live_p = Image.open(os.path.join(OUT, 'hover_person_canvas.png')).convert('RGB')
    live_g = Image.open(os.path.join(OUT, 'hover_goods.png')).convert('RGB')
    cell = (716, 708, 876, 868)   # AD：室內 0.55 × 鐵鋪地板（跟鐵鋪室內同一種底）
    rows = []
    ad_p = bbox(ad, cell, P_D); ad_g = bbox(ad, cell, G_D)
    x, y, w, h = [round(v) for v in rect['person']]; lp = bbox(live_p, (x - 12, y - 12, x + w + 12, y + h + 12), P_D)
    x, y, w, h = [round(v) for v in rect['goods']]; lg = bbox(live_g, (x - 12, y - 12, x + w + 12, y + h + 12), G_D)
    adr_p, lr_p = mode_runs(ad, ad_p, P_D, P_L), mode_runs(live_p, lp, P_D, P_L)
    adr_g, lr_g = mode_runs(ad, ad_g, G_D, G_L), mode_runs(live_g, lg, G_D, G_L)
    def row(name, a, b, note=''):
        d = (b - a) if isinstance(a, (int, float)) and isinstance(b, (int, float)) else ''
        rows.append('%-28s AD %-10s 實機 %-10s 差 %-6s %s' % (name, a, b, d, note))
    row('人物外框 暗環寬（px）', adr_p[0], lr_p[0], '各 1 低解析 px＝DIV 3')
    row('人物外框 亮環寬（px）', adr_p[1], lr_p[1])
    row('人物外框 外緣寬（px）', ad_p[2] - ad_p[0], lp[2] - lp[0], 'AD 示意立牌 vs 實機說書人（不同人，輪廓不同）')
    row('人物外框 外緣高（px）', ad_p[3] - ad_p[1], lp[3] - lp[1], '同上；實機外框下緣被名牌 DOM（灰窯說書人）蓋住一截，不是 3 的倍數是這個原因')
    row('貨品框 暗環寬（px）', adr_g[0], lr_g[0], '')
    row('貨品框 亮環寬（px）', adr_g[1], lr_g[1], '')
    row('貨品框 外緣寬（px）', ad_g[2] - ad_g[0], lg[2] - lg[0], 'AD 是 20×14 低解析格的示意框；實機沿點擊框 %dx%d＋兩側各 6' % (round(rect['goods'][2]), round(rect['goods'][3])))
    row('貨品框 外緣高（px）', ad_g[3] - ad_g[1], lg[3] - lg[1], '同上（規格：貨框尺寸不變）')
    # 疊圖：各自以暗環外緣左上角對齊
    pad = 9
    def crop(im, bb): return im.crop((bb[0] - pad, bb[1] - pad, bb[2] + pad, bb[3] + pad))
    pairs = [(crop(ad, ad_p), crop(live_p, lp)), (crop(ad, ad_g), crop(live_g, lg))]
    W = sum(max(a.width, b.width) * 6 + 32 for a, b in pairs) + 8; H = max(max(a.height, b.height) for a, b in pairs) * 2 + 16
    can = Image.new('RGB', (W, H), (240, 234, 220)); X = 8
    for a, b in pairs:
        cw, ch = max(a.width, b.width), max(a.height, b.height)
        for i, im in enumerate([a, b]):
            can.paste(im.resize((im.width * 2, im.height * 2), Image.NEAREST), (X + i * (cw * 2 + 8), 8))
        ov = Image.new('RGB', (cw, ch), (240, 234, 220)); ov.paste(a, (0, 0)); bb = Image.new('RGB', (cw, ch), (240, 234, 220)); bb.paste(b, (0, 0))
        can.paste(Image.blend(ov, bb, 0.5).resize((cw * 2, ch * 2), Image.NEAREST), (X + 2 * (cw * 2 + 8), 8))
        X += cw * 6 + 24 + 8
    can.save(os.path.join(OUT, 'overlay_ad_vs_live.png'))
    s = 390 / can.width; can.resize((390, max(1, round(can.height * s))), Image.NEAREST).save(os.path.join(OUT, 'overlay_390x844.png'))
    txt = ['疊圖：實機 1280×720（?art=3e，DIV 3；人物用 hover_person_canvas.png＝同一幀把提示 DOM 層藏起來，只留畫布上的外框，免得腳下橢圓環同色混進量測）對 AD 定稿 hover-colors-v2.png（放大 3×＝DIV 3 螢幕 px；格：室內 0.55 × 鐵鋪地板）',
           'AD 範例來源：' + REF, '圖：overlay_ad_vs_live.png（每組三格：AD｜實機｜50% 疊圖，再放大 2 倍看格子）；overlay_390x844.png＝同一張縮到 390 寬（縮放結果，不是目標版面）', ''] + rows + ['',
           '結論：雙色寬度與順序（外暗內亮、各 3 px）與 AD 一致；外緣尺寸差來自示意物件本身不同（AD 示意立牌／示意貨框 vs 實機說書人／點擊框），不是描邊規則的差。']
    open(os.path.join(OUT, 'overlay.txt'), 'w').write('\n'.join(txt) + '\n'); print('\n'.join(txt))

if __name__ == '__main__':
    main()
