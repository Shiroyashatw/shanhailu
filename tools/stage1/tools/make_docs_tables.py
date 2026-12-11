# -*- coding: utf-8 -*-
"""由 interior JSON 產生 md 表格片段（interior/_tables.md），給 gd05-smith-interior.md 與 interior-light-door-table.md 引用。"""
import json, os
H = os.path.join(os.path.dirname(__file__), '..')
I = json.load(open(os.path.join(H, 'interior', 'gd05-smith-interior.json')))
o = []
o.append('### 家具表\n\n| 代號 | 名稱 | 零件 | 佔格 (c,r) | 盒子（室內局部座標 x0–x1 × z0–z1） | 寬×深×高（單位） | 高 | 擋視 | 朝向 / rotY | 備註 |\n|---|---|---|---|---|---|---|---|---|---|')
SN = {'full': '全擋', 'half': '半擋 ×0.6', 'none': '不擋'}
for f in I['furniture']:
    b = f['box_local']; s = f['size']
    o.append('| %s | %s | `%s` | %s | %.4g–%.4g × %.4g–%.4g | %.3g×%.3g×%.3g | **%.2f** | %s | %s / %d° | %s |' % (f['id'], f['name'], f['part'], '、'.join('(%d,%d)' % tuple(c) for c in f['cells_grid']), b['x0'], b['x1'], b['z0'], b['z1'], s['w'], s['d'], s['h'], f['height'], SN[f['sight']], f['facing'], f['rotY_deg'], f['note']))
o.append('\n### 貨品表（10 件）\n\n| id | 貨 | 放在 | 層 | 錨點 world (x,y,z) | 原圖 px | 螢幕 px | 大小（單位） | 螢幕長邊 px | 可點的站格 (c,r) |\n|---|---|---|---|---|---|---|---|---|---|')
for g in I['goods']:
    o.append('| %s | %s | %s | %s | (%.3f, %.2f, %.3f) | %d×%d | %d×%d | %.3f×%.3f | %.1f | %s |' % (g['id'], g['item'], g['on'], g['tier'] or '櫃面', *g['anchor_world'], *g['source_px'], *g['sprite_px'], *g['size_units'], g['screen_long_px'], '、'.join('(%d,%d)' % tuple(c) for c in g['pick_cells_grid'])))
# 視線測試
WK = list(I['sight_tests'][0]['results'].keys())
short = {'掌櫃 面西（看店）': '掌櫃 W', '掌櫃 面南（接客）': '掌櫃 S', '學徒 面北（打鐵）': '學徒 N', '窗外路人 c36 r24 面西': '窗外 (36,24)',
         '門外路人 c33 r27 面北／門開': '門外 開', '門外路人 c33 r27 面北／門半開': '門外 半開', '門外路人 c33 r27 面北／門關': '門外 關'}
def cell(v):
    r = v['result']
    if r == '看得到': t = '看得到 F%.1f（%s）' % (v['F'], v.get('cone', ''))
    elif r == '半擋': t = '半擋 F%.3g（%s）' % (v['F'], '＋'.join(v['by']))
    elif r == '全擋': t = '全擋（%s）' % '＋'.join(v['by'])
    else: t = '視錐外'
    return t
o.append('\n### 視線測試格（預期結果；F＝視線係數，已含錐角與半擋 ×0.6）\n\n| 測試格 (c,r) | 用途 | lit 日／昏／夜打烊 | ' + ' | '.join(short[k] for k in WK) + ' |\n|---|---|---|' + '---|' * len(WK))
for t in I['sight_tests']:
    l = t['lit']; o.append('| **(%d,%d)** | %s | %g／%g／%g | ' % (*t['cell_grid'], t['use'], l['day'], l['dusk'], l['night_closed']) + ' | '.join(cell(t['results'][k]) for k in WK) + ' |')
# 每格光表
o.append('\n### 每格 lit（列 r21–24，欄 c31–35）\n')
for sc, nm in (('day', '白天營業'), ('dusk', '黃昏營業（櫃檯油燈亮）'), ('night_closed', '夜裡打烊（油燈熄、爐火未熄、門半開）')):
    o.append('**%s**\n\n| r＼c | 31 | 32 | 33 | 34 | 35 |\n|---|---|---|---|---|---|' % nm)
    for j, row in enumerate(I['lit_map'][sc]):
        o.append('| %d | ' % (21 + j) + ' | '.join(('**%g**' % v if v == 1 else ('%g' % v)) for v in row) + ' |')
    o.append('')
open(os.path.join(H, 'interior', '_tables.md'), 'w').write('\n'.join(o) + '\n')
print('ok')
