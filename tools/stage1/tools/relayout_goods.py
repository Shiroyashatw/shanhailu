# -*- coding: utf-8 -*-
"""依貨品尺寸表重排石記鐵鋪貨位，並重算點擊框、互疊、遮擋（一鍵）。
用法：
  python3 tools/relayout_goods.py                 # 讀 interior/goods-sizes.json，照預設分配重排，寫回 interior JSON
  python3 tools/relayout_goods.py --dry           # 只算不寫（輸出到 /tmp）
  python3 tools/relayout_goods.py --worst 12      # 最壞情況：每件原圖寬 12 px、高＝該層上限，報每層最多放幾件
  python3 tools/relayout_goods.py --assign a.json # 自訂分配：[{"shelf":"M","tier":1,"items":["錘","錘"]}, ...]
規則（goods-sizes.json → rules）：長邊 ≤12 原圖 px；直立高 M ≤9、W ≤11、櫃檯與平放不限；寬 >10 px 點擊框放大蓋住整件；相鄰框不重疊。
"""
import json, os, sys, math, subprocess, argparse, tempfile
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
DIAG_X, DIAG_Y = 31.94, 15.97          # 沿 z 一單位的螢幕位移（px）
PX, VPX = 45.17, 39.12
DEFAULT_ASSIGN = [dict(shelf='M', tier=1, items=['錘', '錘']), dict(shelf='M', tier=2, items=['短刃', '短刃']), dict(shelf='M', tier=3, items=['盾', '盾']),
                  dict(shelf='W', tier=1, items=['皮甲', '皮甲']), dict(shelf='W', tier=2, items=['矛']), dict(shelf='C', tier=None, items=['錘'])]
COL = {'M': 3, 'W': 1}                 # 站格欄（局部 i）
def screen_box(src, kind):
    w, h = src[0] * 3, src[1] * 3
    return (max(32, w), max(32, h)) if kind == 'billboard' else (None, 32)
def half_along_z(src, kind):
    return (src[0] * 3 / PX) / 2 * math.sqrt(.5) if kind == 'billboard' else (src[0] * 3 / math.hypot(DIAG_X, DIAG_Y)) / 2
SLOTS2 = {'M': (0.55, 1.60), 'W': (2.30, 3.40)}   # 現行手排的兩件位置（v1.1，W1-a 已移到 2.30）
CLEAR = 0.03                                        # 貨邊離牆／架端的間隙
def fits(n, src, kind, z0, z1, shelf=None, src_max=None):
    """同層 n 件等距排：回傳中心 z 列表或 None（放不下／框互疊）。同架各層用同一組 z（上下對齊，層距 32.5 px 不互疊）。
    src_max：同一架上最寬那件（決定邊界），不給就用 src。"""
    e = half_along_z(src_max or src, kind) + CLEAR; lo, hi = z0 + e, z1 - e
    if shelf in SLOTS2 and n == 2 and kind == 'billboard' and SLOTS2[shelf][0] >= lo - 1e-9 and SLOTS2[shelf][1] <= hi + 1e-9:
        lo, hi = SLOTS2[shelf]
    full = (z0 + e, z1 - e)
    for (l, h) in ((lo, hi), full):
        if h < l - 1e-9: continue
        if n == 1: return [(l + h) / 2]
        if kind != 'billboard': return None                 # 平放長件一層一件
        step = (h - l) / (n - 1); W, Hh = screen_box(src, kind)
        if DIAG_X * step >= W - 1e-6 or DIAG_Y * step >= Hh - 1e-6: return [l + k * step for k in range(n)]
    return None
def build_placement(I, sizes, assign):
    out = []; problems = []; lim = sizes['rules']['upright_height_max_src_px']
    for a in assign:
        sh = a['shelf']
        if sh == 'C':
            for k, it in enumerate(a['items']):
                cp = sizes.get('slots', {}).get('C', [4.70, 2.80])
                out.append(dict(id='C%d' % (k + 1), item=it, on='C', tier=None, pos=[cp[0] - 0.25 * k, 0.80, cp[1]], pick=[[4, 3], [3, 2], [3, 3]]))
            continue
        S = I['shelves'][sh]; x0, z0, x1, z1 = S['box_local']; y = S['tiers'][a['tier'] - 1]
        src = sizes['items'][a['items'][0]]['src']; kind = sizes['items'][a['items'][0]]['kind']
        if kind == 'billboard' and lim.get(sh) and src[1] > lim[sh] and a['tier'] < len(S['tiers']):
            problems.append('%s%d %s 高 %d px 超過 %s 架上限 %d' % (sh, a['tier'], a['items'][0], src[1], sh, lim[sh]))
        wmax = max((sizes['items'][b['items'][0]]['src'] for b in assign if b['shelf'] == sh and sizes['items'][b['items'][0]]['kind'] == 'billboard'), key=lambda v: v[0], default=src)
        zs = fits(len(a['items']), src, kind, z0, z1, sh, wmax if kind == 'billboard' else None)
        if sizes.get('slots', {}).get('%s%d' % (sh, a['tier'])):
            zs = sizes['slots']['%s%d' % (sh, a['tier'])]
        if zs is None: problems.append('%s%d 放不下 %d 件 %s（%dx%d）' % (sh, a['tier'], len(a['items']), a['items'][0], *src)); zs = fits(1, src, kind, z0, z1) * len(a['items'])
        for k, (it, z) in enumerate(zip(a['items'], zs)):
            gid = '%s%d' % (sh, a['tier']) + ('-' + 'abcd'[k] if len(a['items']) > 1 else '')
            zc = int(min(3, max(0, math.floor(z)))); pick = [[COL[sh], zc]] + [[COL[sh], q] for q in (zc - 1, zc + 1) if 0 <= q <= 3]
            out.append(dict(id=gid, item=it, on=sh, tier=a['tier'], pos=[round(x1 - 0.06, 4), y, round(z, 3)], pick=pick))
    return out, problems
def run_interior(place, sizes_path, out_json):
    env = dict(os.environ, SHL_GOODS_PLACEMENT=place, SHL_GOODS_SIZES=sizes_path, SHL_INTERIOR_OUT=out_json)
    subprocess.run([sys.executable, os.path.join(H, 'tools', 'make_interior.py')], env=env, check=True, stdout=subprocess.DEVNULL)
    return json.load(open(out_json))
def report(R):
    occ = {k: v for ds in R['occlusion_by_door_state'].values() for k, v in ds.items() if v['occluded_pct'] > 0}
    pairs = R['click_pairs_min']
    return dict(goods=len(R['goods']), overlaps=R['click_overlaps'], min_center=pairs[0] if pairs else None, occluded=occ)
def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--sizes', default=os.path.join(H, 'interior', 'goods-sizes.json')); ap.add_argument('--assign'); ap.add_argument('--dry', action='store_true'); ap.add_argument('--worst', type=int)
    a = ap.parse_args()
    I = json.load(open(os.path.join(H, 'interior', 'gd05-smith-interior.json'))); sizes = json.load(open(a.sizes))
    if a.worst:
        lim = sizes['rules']['upright_height_max_src_px']; res = {}
        for sh, S in I['shelves'].items():
            x0, z0, x1, z1 = S['box_local']
            for t in range(1, len(S['tiers']) + 1):
                hmax = lim.get(sh) if t < len(S['tiers']) else 12; hmax = min(hmax or 12, 12)
                n = 0
                while fits(n + 1, (a.worst, hmax), 'billboard', z0, z1, sh): n += 1
                res['%s%d' % (sh, t)] = dict(max_items=n, src=[a.worst, hmax], screen_box=screen_box((a.worst, hmax), 'billboard'), shelf_len=round(z1 - z0, 4))
        res['C'] = dict(max_items=1, note='櫃面 0.76×0.70，一件（櫃檯另有掌櫃與油燈）')
        # 用最大件數實跑一次，確認跨層與遮擋
        sz = json.loads(json.dumps(sizes)); sz['items'] = {'W%d' % k: dict(src=[a.worst, v['src'][1]], kind='billboard') for k, v in []}
        assign = []; tmp_items = {}
        for key, v in res.items():
            if key == 'C': continue
            nm = 'X' + key; tmp_items[nm] = dict(src=v['src'], kind='billboard', status='worst'); assign.append(dict(shelf=key[0], tier=int(key[1:]), items=[nm] * v['max_items']))
        tmp_items['XC'] = dict(src=[a.worst, 12], kind='billboard'); assign.append(dict(shelf='C', tier=None, items=['XC']))
        sz['items'] = tmp_items
        td = tempfile.mkdtemp(); sp = os.path.join(td, 'sizes.json'); json.dump(sz, open(sp, 'w'), ensure_ascii=False)
        place, probs = build_placement(I, sz, assign); pp = os.path.join(td, 'place.json'); json.dump(place, open(pp, 'w'), ensure_ascii=False)
        R = run_interior(pp, sp, os.path.join(td, 'interior.json'))
        out = dict(worst_src_w=a.worst, per_tier=res, total=sum(v['max_items'] for v in res.values()), check=report(R), problems=probs)
        print(json.dumps(out, ensure_ascii=False, indent=1)); json.dump(out, open(os.path.join(H, 'interior', 'goods-capacity-worst.json'), 'w'), ensure_ascii=False, indent=1); return
    assign = json.load(open(a.assign)) if a.assign else sizes.get('assign_default', DEFAULT_ASSIGN)
    place, probs = build_placement(I, sizes, assign)
    td = tempfile.mkdtemp(); pp = os.path.join(td, 'place.json') if a.dry else os.path.join(H, 'interior', 'goods-placement.json'); json.dump(place, open(pp, 'w'), ensure_ascii=False, indent=1)
    out_json = os.path.join(td, 'interior.json') if a.dry else os.path.join(H, 'interior', 'gd05-smith-interior.json')
    R = run_interior(pp, a.sizes, out_json)
    print(json.dumps(dict(problems=probs, **report(R), out=out_json), ensure_ascii=False, indent=1))
if __name__ == '__main__':
    main()
