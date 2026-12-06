#!/usr/bin/env python3
# 依據：Game Art Director 2026-12-06 17:12 交辦（T-69 第③步）
# 準備 billboard 用的 1× 立牌（不縮放、不改色）：
#   1) Vinish：final/face_A/composite.png 的 S 列 stand（col 0, row 0），40×56 → 上方補 5 列透明 → 40×61，腳點 (20,52) → (20,57)
#   2) H20 參考：final/compare_H20_vs_vinish_stand@8x.png 上排第 1 格（S 站姿）。該圖為 8× 最近鄰整數放大、純黑 (0,0,0) 底；
#      H20 25 色色票最暗是 #0d0c0a，沒有純黑，所以 1× 取樣後把 (0,0,0) 當透明是無損的。輸出 40×55，腳點＝最低不透明列＋1（與 Vinish、遊戲居民圖同一定義）。
# 用法：python3 -I prep_sprites.py   （從任何目錄；路徑以本檔位置推）
import json, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
FINAL = os.path.normpath(os.path.join(HERE, '..', '..', 'final'))
OUT = os.path.join(HERE, 'assets')
os.makedirs(OUT, exist_ok=True)

fr = json.load(open(os.path.join(FINAL, 'shared', 'frames.json')))
cw, ch = fr['cell']
f0 = [f for f in fr['frames'] if f['dir'] == 'S' and f['name'] == 'stand'][0]
comp = Image.open(os.path.join(FINAL, 'face_A', 'composite.png')).convert('RGBA')
assert comp.size == (280, 224), comp.size
cell = comp.crop((f0['col'] * cw, f0['row'] * ch, f0['col'] * cw + cw, f0['row'] * ch + ch))
PAD = 5
v = Image.new('RGBA', (cw, ch + PAD), (0, 0, 0, 0)); v.paste(cell, (0, PAD))
v.save(os.path.join(OUT, 'vinish_A_S_stand_pad5.png'))
va = np.array(v)
meta = {'vinish': {'src': 'final/face_A/composite.png', 'cell_src': [cw, ch], 'frame': {k: f0[k] for k in ('dir', 'name', 'col', 'row', 'foot_anchor')},
                   'pad_top': PAD, 'size': list(v.size), 'foot_anchor': [f0['foot_anchor'][0], f0['foot_anchor'][1] + PAD],
                   'lowest_opaque_row': int(np.where(va[:, :, 3].any(1))[0].max()), 'alpha_values': sorted(set(va[:, :, 3].ravel().tolist()))}}

big = np.array(Image.open(os.path.join(FINAL, 'compare_H20_vs_vinish_stand@8x.png')).convert('RGBA'))
top = big[:440, :320]                       # 上排第 1 格（黑底區高 440 = 55×8）
blk = top.reshape(55, 8, 40, 8, 4)
assert (blk == blk[:, :1, :, :1]).all(), '不是 8× 整數放大'
h = blk[:, 0, :, 0].copy()
black = (h[:, :, :3] == 0).all(2)
h[black] = 0; h[~black, 3] = 255
hi = Image.fromarray(h); hi.save(os.path.join(OUT, 'h20_S_stand.png'))
low = int(np.where((~black).any(1))[0].max())
meta['h20'] = {'src': 'final/compare_H20_vs_vinish_stand@8x.png（上排第 1 格，x 0–319、y 0–439 @8x）', 'size': [40, 55], 'lowest_opaque_row': low,
               'foot_anchor': [20, low + 1],   # 與 Vinish（S 最低不透明列 56、腳點 57）及遊戲居民圖（最低列在腳點上一列）同一定義：腳點＝最低不透明列＋1
               'baseline_row_manifest': low, 'colors': len({tuple(p) for p in h[~black][:, :3].tolist()}),
               'note': '原始 H20（chibi-ai/trial-asf/smith_8dir_stand_sheet.png）不在本 repo；此為比較圖的 1× 還原'}
json.dump(meta, open(os.path.join(OUT, 'sprites.json'), 'w'), ensure_ascii=False, indent=1)
print(json.dumps(meta, ensure_ascii=False))
