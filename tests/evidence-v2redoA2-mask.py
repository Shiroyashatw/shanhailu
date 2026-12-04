"""《山海錄》v2 大關② redoA2 (a)：讀 evidence-v2redoA2-mask.js 抓的圖與 regions.json，出差異遮罩、bbox 清單、區域內外統計。
用法：python3 tests/evidence-v2redoA2-mask.py   → docs/evidence/v2-redoA2/a_mask/{*_mask.png, bbox.json, report.txt}
遮罩圖：黑＝一樣；白＝有差且在被移除者的區域內；紅＝有差但在區域外；綠框＝區域（立牌／腳影／泡泡）；藍框＝名牌（DOM）；黃框＝外擴後製擴散距離後的區域。
區域：regions.json 的矩形（畫布座標，整頁那兩條加上畫布左上角）。3D 的部分（立牌、腳影、泡泡）另外算一層「外擴 H」：
  不帶 3e 的後製（js/stage3d.js draw）：場景畫在 1/2 解析度 → 景深模糊在 1/4（9 點高斯，最遠取樣 ±3.23 texel，雙線性再 +1）→ 合成時雙線性取樣；
  泛光在 1/8 解析度同一個模糊。改一個像素最遠影響到：景深 4+4·4.23+4 ≈ 25 px、泛光 8+8·4.23+8 ≈ 50 px。H 取 50（上限，只用來分類，不拿來遮罩）。"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs/evidence/v2-redoA2/a_mask')
H = 50
M = json.load(open(os.path.join(D, 'regions.json')))
CMP = [('day_page', 'day', True), ('day_cv', 'day', False), ('night_page', 'night', True), ('night_cv', 'night', False), ('area', 'area', False)]


def comps(m, gap=2):
    """差異像素分塊（8 鄰、容許 gap 像素空隙）→ [x0, y0, x1, y1, 像素數]"""
    ys, xs = np.nonzero(m); pts = set(zip(xs.tolist(), ys.tolist())); seen = set(); out = []
    for p in sorted(pts):
        if p in seen: continue
        st = [p]; seen.add(p); c = []
        while st:
            x, y = st.pop(); c.append((x, y))
            for dx in range(-gap, gap + 1):
                for dy in range(-gap, gap + 1):
                    q = (x + dx, y + dy)
                    if q in pts and q not in seen: seen.add(q); st.append(q)
        a = np.array(c); out.append([int(a[:, 0].min()), int(a[:, 1].min()), int(a[:, 0].max()) + 1, int(a[:, 1].max()) + 1, len(c)])
    return sorted(out)


def load(n):
    return np.asarray(Image.open(os.path.join(D, n)).convert('RGB')).astype(int)


rep, allbb = [], {}
for name, fr, page in CMP:
    a, b, mm = load(name + '_main.png'), load(name + '_head.png'), load(name + '_mainminus.png')
    diff = (a != b).any(2); h, w = diff.shape
    F = M['frames'][fr]; ox, oy = (F['canvas']['x'], F['canvas']['y']) if page else (0, 0)
    R = [dict(r, r=[r['r'][0] + ox, r['r'][1] + oy, r['r'][2] + ox, r['r'][3] + oy]) for r in F['regions'] if page or not r['dom']]
    inside, inH = np.zeros_like(diff), np.zeros_like(diff)
    for r in R:
        x0, y0, x1, y1 = r['r']; inside[max(0, y0):max(0, y1), max(0, x0):max(0, x1)] = True
        e = 0 if r['dom'] else H; inH[max(0, y0 - e):max(0, y1 + e), max(0, x0 - e):max(0, x1 + e)] = True
    out0, outH = diff & ~inside, diff & ~inH
    # 區域外的差異落在誰身上：留下來的背景人（main 的位置）、head 才有的話泡
    who = [('背景人 ' + k['who'], [k['r'][0] + ox, k['r'][1] + oy, k['r'][2] + ox, k['r'][3] + oy]) for k in F.get('keep', [])]
    who += [('head 才有的話泡（路人兩兩聊天，說書人不在了換一對）', [q['r'][0] + ox, q['r'][1] + oy, q['r'][2] + ox, q['r'][3] + oy]) for q in M['frames'][fr + '_head']['bubbles']]
    def blame(c, e):
        hit = [n for n, r in who if c[0] < r[2] + e and c[2] > r[0] - e and c[1] < r[3] + e and c[3] > r[1] - e]
        return hit or ['（沒有對到）']
    bb = comps(diff)
    allbb[name] = {'diff_px': int(diff.sum()), 'bbox': bb, 'regions': R,
                   'outside_strict': [c + [blame(c, 0)] for c in comps(out0)], 'outside_H': [c + [blame(c, H)] for c in comps(outH)],
                   'head_vs_mainminus_px': int((b != mm).any(2).sum())}
    # 遮罩圖
    img = np.zeros((h, w, 3), np.uint8); img[diff & inside] = (255, 255, 255); img[out0] = (255, 40, 40)
    im = Image.fromarray(img); g = ImageDraw.Draw(im)
    for r in R:
        x0, y0, x1, y1 = r['r']; g.rectangle([x0, y0, x1 - 1, y1 - 1], outline=(60, 120, 255) if r['dom'] else (40, 220, 90))
        if not r['dom']: g.rectangle([x0 - H, y0 - H, x1 + H - 1, y1 + H - 1], outline=(200, 180, 40))
    im.save(os.path.join(D, name + '_mask.png'))
    rep.append('%-10s 差異 %6d px｜嚴格區域外 %6d px（%d 塊）｜外擴 H=%d 後區域外 %6d px（%d 塊）｜head vs main＋刪除提交：%d px' % (
        name, diff.sum(), out0.sum(), len(allbb[name]['outside_strict']), H, outH.sum(), len(allbb[name]['outside_H']), allbb[name]['head_vs_mainminus_px']))
    for c in allbb[name]['outside_H']: rep.append('    區域外（外擴後）[x0,y0,x1,y1,px]=%s → %s' % (c[:5], '、'.join(c[5])))

json.dump(allbb, open(os.path.join(D, 'bbox.json'), 'w'), ensure_ascii=False, indent=1)
open(os.path.join(D, 'report.txt'), 'w').write('\n'.join(rep) + '\n')
print('\n'.join(rep))
sys.exit(0)
