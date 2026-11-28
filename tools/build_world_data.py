#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""世界地圖資料轉檔：docs/art/world-map-v1/data/ → js/world_data.js（產生檔）

為什麼要轉：遊戲要能直接雙擊 index.html 開（file://），瀏覽器在 file:// 下不能 fetch JSON、
也不能讀 PNG 的像素，所以把美術定稿的點位、分頁、道路與各張索引圖預先轉成一支 JS。
分類圖與遮罩用 RLE（run-length）壓成字串，遊戲載入時再解開。

用法（在 repo 根目錄）：
    python3 tools/build_world_data.py
需要 Python 3 與 Pillow（讀索引 PNG）。產生檔進 repo，不要手改；改資料請改 docs 下的來源再重跑本腳本。

已定用詞（第 4 期待定題 4，製作人取值）：顯示文字裡的「血霧」一律換成「紅霧」；險級沒有「中高」。
"""
import csv
import io
import json
import os
import sys

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SRC = os.path.join(ROOT, 'docs', 'art', 'world-map-v1', 'data')
OUT = os.path.join(ROOT, 'js', 'world_data.js')
W, H = 398, 280


def src(name):
    return os.path.join(SRC, name)


def load_json(name):
    with open(src(name), encoding='utf-8') as f:
        return json.load(f)


def fix_words(s):
    """已定用詞：血霧→紅霧。"""
    if not isinstance(s, str):
        return s
    return s.replace('血霧', '紅霧')


def rle(values):
    """[v, v, v, ...] → 'v長,v長,...'：v 一個 base36 字元、長度 base36。"""
    out = []
    prev, n = None, 0
    for v in values:
        if v == prev:
            n += 1
            continue
        if prev is not None:
            out.append(b36(prev) + b36(n))
        prev, n = v, 1
    out.append(b36(prev) + b36(n))
    return ','.join(out)


def b36(n):
    n = int(n)
    if n < 0:
        raise ValueError(n)
    digits = '0123456789abcdefghijklmnopqrstuvwxyz'
    if n == 0:
        return '0'
    s = ''
    while n:
        s = digits[n % 36] + s
        n //= 36
    return s


def index_png(name):
    im = Image.open(src(name))
    if im.size != (W, H):
        raise SystemExit(name + ' 尺寸不是 398×280')
    if im.mode not in ('L', 'P'):
        raise SystemExit(name + ' 不是索引圖')
    return list(im.tobytes())


def terrain_classes(classes, view):
    """terrain_class_398x280.png（看圖用色）→ 類別索引 0–9。"""
    im = Image.open(src('terrain_class_398x280.png')).convert('RGB')
    lut = {}
    for i, c in enumerate(classes):
        hx = view[c].lstrip('#')
        lut[(int(hx[0:2], 16), int(hx[2:4], 16), int(hx[4:6], 16))] = i
    out = []
    raw = im.tobytes()
    for i in range(0, len(raw), 3):
        px = (raw[i], raw[i + 1], raw[i + 2])
        if px not in lut:
            raise SystemExit('分類圖有不認得的顏色 %r' % (px,))
        out.append(lut[px])
    return out


def masks():
    """terrain_masks.npz（numpy 存的 bool 遮罩）。沒有 numpy 時略過，遊戲端會用分類圖推回海陸。"""
    try:
        import numpy as np
    except ImportError:
        print('（沒有 numpy：略過 terrain_masks.npz）', file=sys.stderr)
        return {}
    z = np.load(src('terrain_masks.npz'))
    out = {}
    for k in ('sea', 'void', 'inland', 'isl'):
        out[k] = rle([1 if v else 0 for v in z[k].ravel().tolist()])
    return out


def r1(v):
    return round(float(v), 2)


def main():
    season = load_json('season_remap_v1.json')
    classes = season['classes']
    view = season['class_view_colours']
    geo = load_json('geo.json')
    pts = load_json('points_v1.json')

    # 清單副本（GDD 本地化定稿）：補「是否既有、標籤、一句畫面提示」
    extra = {}
    with open(src('world-map-points-v0.1.csv'), encoding='utf-8-sig', newline='') as f:
        for row in csv.reader(f):
            if not row or row[0] == '編號':
                continue
            extra[row[0]] = {'old': row[7], 'tags': row[8], 'hint': row[9]}

    # 點位：[id, 名, 類型, 大區, 區塊, 勢力, x, y, 層級, Z1 頁, Z2 頁, 既有, 標籤, 提示]
    P = []
    for p in pts:
        e = extra.get(p['id'], {})
        z1 = (p['z1_sheet'] or '')
        z1 = z1.split(' ')[0] if z1.startswith('Z1-') else ''
        z2 = p['z2_sheet'] or ''
        if not z2.startswith('Z2-') or z2.startswith('Z2-DH'):
            z2 = ''
        zoom = p['zoom_min']
        zoom = {'Z0': 'Z0', 'Z1': 'Z1', 'Z2': 'Z2', 'Z2（暗，預設不顯示）': 'dark', '城鎮平面': 'town', 'Z0（外圈記號）': 'ring'}[zoom]
        P.append([p['id'], fix_words(p['name']), p['type'], p['region'], fix_words(p['block']), fix_words(p['faction']),
                  r1(p['x']), r1(p['y']), zoom, z1, z2, 1 if e.get('old') == '既有' else 0, fix_words(e.get('tags', '')), fix_words(e.get('hint', ''))])

    z1 = load_json('z1_sheets_proposal.json')
    Z1 = []
    for s in z1['sheets']:
        sid, name = s['sheet'].split(' ', 1)
        Z1.append({'id': sid, 'name': fix_words(name), 'c': s['center'], 's': s['scale'], 'b': [r1(v) for v in s['bounds_native']]})
    z2 = load_json('z2_sheets_plan.json')
    Z2 = []
    for s in z2['sheets']:
        Z2.append({'id': s['sheet'], 'name': fix_words(s['name']), 'c': s['center'], 's': s['scale'], 'z1': s['z1'], 'b': [r1(v) for v in s['bounds_native']]})

    roads = [{'k': r['kind'], 'a': r['from'], 'b': r['to'], 'p': [v for xy in r['path'] for v in xy]} for r in load_json('roads_v1.json')['roads']]
    rivers = [{'id': r['id'], 'name': r['name'], 'z': r['zoom_min'], 'p': [v for xy in r['path'] for v in xy], 'painted': r['painted_in_terrain']} for r in load_json('rivers_v1.json')['rivers']]
    trails = [{'id': t['id'], 'a': t['from'], 'b': t['to'], 'edge': t['game_edge'], 'p': [r1(v) for xy in t['path'] for v in xy]} for t in load_json('trails_v1.json')['trails']]
    ov = load_json('overlay_v1.json')
    gc = load_json('game_consistency_z2.json')
    slots_src = load_json('z2_dynamic_slots_locked.json')['sheets']
    ab = {'event': 'E', 'gather': 'G', 'camp': 'C', 'dungeon': 'D', 'altar': 'A'}
    slots = {k: [[s['id'][-3:], s['x'], s['y'], ''.join(ab[a] for a in s['allowed']), 1 if s.get('altar') else 0] for s in v] for k, v in slots_src.items()}

    data = {
        'note': '產生檔，不要手改：tools/build_world_data.py 由 docs/art/world-map-v1/data/ 轉出',
        'W': W, 'H': H,
        'classes': classes,
        'terrain': rle(terrain_classes(classes, view)),
        'regionNames': geo['regions'],
        'regions': rle(index_png('regions_398x280.png')),
        'huiyaoNames': geo['huiyao_zones'],
        'huiyao': rle(index_png('huiyao_zones_398x280.png')),
        'territoryFactions': list(geo['territory_factions'].keys()),
        'territoryColors': list(geo['territory_factions'].values()),
        'territory': rle(index_png('territory_398x280.png')),
        'masks': masks(),
        'pointFields': ['id', 'name', 'type', 'region', 'block', 'faction', 'x', 'y', 'zoom', 'z1', 'z2', 'old', 'tags', 'hint'],
        'points': P,
        'z1': Z1,
        'z2': Z2,
        'roads': roads,
        'rivers': rivers,
        'trails': trails,
        'markers': ov['markers'],
        'dash': ov['dash'],
        'gameNodes': {n['game']: n['point'] for n in gc['nodes']},
        'slotTypes': {'E': 'event', 'G': 'gather', 'C': 'camp', 'D': 'dungeon', 'A': 'altar'},
        'slots': slots,
        'seasonRemap': season['remap_tables'],
    }
    js = io.StringIO()
    js.write('/* 產生檔，不要手改。\n')
    js.write(' * 由 tools/build_world_data.py 從 docs/art/world-map-v1/data/ 轉出（世界地圖 v1：358 點、Z1 9 頁、Z2 27 頁、道路河流野徑、\n')
    js.write(' * 地形分類／大區／灰窯原分區／地盤索引圖（RLE）、總壇印、動態地點空位 238 格（本輪不顯示）、季節換色表）。\n')
    js.write(' * 改資料請改來源再重跑：python3 tools/build_world_data.py */\n')
    js.write('window.SHL_WORLD_DATA = ')
    js.write(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
    js.write(';\n')
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write(js.getvalue())
    print('寫出 %s（%d 位元組；%d 點、Z1 %d 頁、Z2 %d 頁、空位 %d 格）' % (os.path.relpath(OUT, ROOT), len(js.getvalue().encode('utf-8')), len(P), len(Z1), len(Z2), sum(len(v) for v in slots.values())))


if __name__ == '__main__':
    main()
