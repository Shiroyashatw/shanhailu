# -*- coding: utf-8 -*-
"""由 layout JSON 產生 layout/huiyao-44x36-layout.md。"""
import json, os
H = os.path.join(os.path.dirname(__file__), '..')
L = json.load(open(os.path.join(H, 'layout', 'huiyao-44x36-layout.json')))
o = []
o.append('''# 灰窯鎮 44×36 擺放規格（方案 B：8 棟＋5 間民宅＝13 棟）

2026-12-02 17:3x（台北，v1.1）｜3D 技術美術｜給工程師。數值檔是 `layout/huiyao-44x36-layout.json`，由 `tools/make_layout.py` 產生；這份文件由 `tools/make_layout_md.py` 產生。依據是 UIUX 草稿 `gridmap/src/hy_layout.py`、`gen_huiyao.py`、`hy_shadow.py` 和 NOTES.md:387-436。名稱照 ART-02 和詞表。**我沒有改草稿**；草稿裡不清楚的地方列在 `questions-and-conflicts.md`。

## 座標與怎麼套
- 格 c 往東、r 往南，44×36。世界 x＝c−22、z＝r−18 是格的西北角；格中心是 (c−21.5, r−17.5)。y 往上，1 格＝1 單位，1 級高 0.54。
- `heightmap`：36 行字串，每個字元是該格的級數（0–2）。`occupancy`：36 行字串，圖例在 `occupancy_legend`。移動規則：''' + L['move_rule'] + '''。
- 建築：footprint 是佔格；`rotY_deg` 南門 0、東門 90；`base_y`＝級數×0.54；`wall_h` 單層 2.61、客棧 2 層 5.22。
- 門：`cell_inside`（門格）、`cell_front`（門前格，陰影規則 1）、`cell_front_out`（外一格）、`world_center`（門洞中心，在牆線上）、`states_deg`。
- 地面材質：用 `ground_material`（44×36 字元表，每格一種：地皮／街／後巷／廣場，不重疊），不要直接把 `streets` 的矩形疊起來畫（會共面閃爍；PR #50 白模的黑方塊就是這個）。
- 夜燈：`lamps` 共 %d 盞（14 盞街燈＋FORGE_OUT 爐棚光），半徑 3。`night_lit` 是 44×36 的 lit 表，給 DataTexture R 通道用。

## 13 棟
| id | GD | 名稱 | 佔格 c0,r0 w×d | 級 | 層 | 門向 | 門格 → 門前格 | 室內 |
|---|---|---|---|---|---|---|---|---|''' % len(L['lamps']))
for b in L['buildings']:
    f = b['footprint']; d = b['door']
    extra = '（off %.1f 吸格）' % d['off_draft'] if d['snapped_to_cell'] else ''
    room = b['interior'] + ('；北後門 (%d,%d)' % tuple(b['back_door']['cell_inside']) if b.get('back_door') else '')
    o.append('| `%s` | %s | %s | %d,%d %d×%d | %d | %d | %s%s | (%d,%d) → (%d,%d)%s | %s |' % (b['id'], b['gd'] or '—', b['name'], f['c0'], f['r0'], f['w'], f['d'], b['level'], b['floors'], b['facing'], '（樞東）' if d['hinge'] == 'E' else '', *d['cell_inside'], *d['cell_front'], extra, room))
o.append('\n只有 `hy_smith` 有 `roof_lift=true`。皮匠鋪和天星分號只留位，第 1 段不做室內。南門 7 棟、東門 6 棟。\n')
o.append('## 台地、石階、街\n| id | 名稱 | 範圍 | 級 |\n|---|---|---|---|')
for t in L['terraces']:
    o.append('| %s | %s | c%d–%d r%d–%d | +%d |' % (t['id'], t['name'], t['c0'], t['c0'] + t['w'] - 1, t['r0'], t['r0'] + t['d'] - 1, t['level']))
for s in L['stairs']:
    o.append('| %s | %s | %s | %g（連 %s 級） |' % (s['id'], s['name'], '、'.join('(%d,%d)' % tuple(c) for c in s['cells']), s['level'], '↔'.join(map(str, s['connects']))))
for t in L['terraces']:
    et = t.get('edge_treatment')
    if et:
        o.append('\n**%s 台基邊（UIUX U6）：** 欄杆 %s；坡邊 %s。%s。白模腳本 `shl_geom.terrace_edge_meshes` 會生出來。西側不補石階。' % (t['id'], '、'.join('(%d,%d)' % tuple(c) for c in et['cells']['railing']), '、'.join('(%d,%d)' % tuple(c) for c in et['cells']['slope']), et['rule']))
o.append('\n街：' + '；'.join('%s c%d r%d %d×%d' % (k, v['c0'], v['r0'], v['w'], v['d']) for k, v in L['streets'].items()) + '。後巷：' + '、'.join(str(x) for x in L['back_lanes']) + '。\n')
o.append('## 道具\n| id | 名稱 | 佔格 | 級 | 高 | 擋路 | 備註 |\n|---|---|---|---|---|---|---|')
for p in L['props']:
    f = p['footprint']
    o.append('| %s | %s | c%d r%d %d×%d | %d | %.2f | %s | %s |' % (p['id'], p['name'], f['c0'], f['r0'], f['w'], f['d'], p['level'], p['height'], '是' if p['blocks_move'] else '否', p['note'] or ''))
c = L['camera_clamp']
o.append('''
## 鏡頭夾邊
- 鏡頭目標（看的那一點，在地面上）夾在 c ∈ [%.2f, %.2f]、r ∈ [%.2f, %.2f]，換成世界座標是 x ∈ [%.2f, %.2f]、z ∈ [%.2f, %.2f]。
- 怎麼來的：視野半徑 14.35 格是畫面四角落到地面離中心最遠的距離；地圖每邊再補 8 格地皮，整片地皮 60×52。夾在這個範圍內，畫面四角就不會露出地皮外面。
- 驗收：V08、V11 兩個鏡位就在夾邊的角上，畫面裡不可以看到地皮的邊。

## 全鎮驗收鏡位（12 個；`camera_shots`）
| id | 名稱 | 目標格 | 時段 | 要看什麼 |
|---|---|---|---|---|''' % (c['target_c'][0], c['target_c'][1], c['target_r'][0], c['target_r'][1], c['target_world_x'][0], c['target_world_x'][1], c['target_world_z'][0], c['target_world_z'][1]))
for s in L['camera_shots']:
    o.append('| %s | %s | (%g, %g) | %s | %s |' % (s['id'], s['name'], s['target_cell'][0], s['target_cell'][1], s['mood'], s['check']))
sc = L['self_check']
o.append('''
## 自檢
- **門前格：** 13 個門前格從鎮口都走得到。
- **可走格：** %d 格裡有 %d 格走得到，走不到 %d 格。T2 台基邊原本走不到的 13 格改成 `e`（坡邊／欄杆，不可走、hover 不出走格；UIUX U6）。
- **夾邊：** 12 個鏡位都不用夾邊。

## 驗收截圖（three.js 直建）
2026-12-02 17:44 mumi 決定第 1 段不用 Blender。工程用 three.js 讀這份 JSON 直建，每個鏡位截圖並記 `renderer.info`（calls、triangles、textures）；鏡位清單和要看什麼見 `README.md` §5。V04、V05 是室內鏡位。

## 變更紀錄
- 2026-12-02 17:45 v1.0 初版（steering 1、2 之後）。鐵鋪門樞改東框。
- 2026-12-02 17:3x v1.1：T2 台基邊 13 格改 `e`（南／東欄杆、西／北坡邊，U6）；牌坊柱擋主角只剪影（U3）；爐棚光照後巷 R3 %s（U4）；稅卡名待本地化確認（U5）；委託板 (22,15) 確認（U12）；V05 目標改 (32.5,23.0)，不再和 V04 同圖（PR #50）。
''' % (sc['walkable'], sc['reachable_from_gate'], sc['unreachable_count'], '%d/%d 格（%.1f%%）' % tuple(next(l for l in L['lamps'] if l['id']=='FORGE_OUT')['lights_back_lane_R3'][k] for k in ('cells_lit','cells_walkable','pct'))))
open(os.path.join(H, 'layout', 'huiyao-44x36-layout.md'), 'w').write('\n'.join(o))
print('ok')
