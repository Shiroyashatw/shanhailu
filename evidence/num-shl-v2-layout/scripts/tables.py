#!/usr/bin/env python3
"""把 csv/ 轉成 results.md 用的 markdown 表（輸出到 out/tables.md）。"""
import csv, os
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = list(csv.DictReader(open(os.path.join(BASE, 'csv/whistle_arrival.csv'))))
C = list(csv.DictReader(open(os.path.join(BASE, 'csv/crowd.csv'))))
doors = list(dict.fromkeys(r['door'] for r in W))
dm = lambda p: 'repo' if p in ('S0', 'A') else 'B'
def g(plan, per, ph, dw, d):
    return next(r for r in W if (r['plan'], r['period'], r['phase'], r['dwell'], r['door']) == (plan, per, ph, dw, d))
out = []
for ph, title in (('indep', '相位獨立均勻（主）'), ('half', '相差半圈（對照，停留取平均）')):
    out += [f'#### P(聽到) — {title}', '', '| 門 | ' + ' | '.join(f'{p} 日／昏／夜' for p in ('S0', 'A', 'B', 'C')) + ' | 通緝上限 S0 夜 | 通緝上限 C 夜 |', '|---' * 7 + '|']
    for d in doors:
        cells = ['／'.join(f"{float(g(p, x, ph, dm(p), d)['P_hear']):.2f}" for x in ('day', 'dusk', 'night')) for p in ('S0', 'A', 'B', 'C')]
        out.append(f'| {d} | ' + ' | '.join(cells) + f" | {float(g('S0','night',ph,'repo',d)['wanted_cap'])*100:.1f}% | {float(g('C','night',ph,'B',d)['wanted_cap'])*100:.1f}% |")
    out.append('')
out += ['#### S0 停留 0（數值設計師手算條件）P(聽到)，日／昏／夜相同', '', '| 門 | S0 停留 0 | A 日 停留 0 |', '|---|---|---|']
for d in doors:
    out.append(f"| {d} | {float(g('S0','night','indep','zero',d)['P_hear']):.3f} | {float(g('A','day','indep','zero',d)['P_hear']):.3f} |")
out += ['', '#### 守衛到達（最先到的在班守衛，不論是否聽到；秒，p10／中位／p90；相位獨立）', '', '| 門 | S0 日 門前 | S0 日 櫃檯 | S0 夜 門前 | S0 夜 櫃檯 | C 日 門前 | C 日 櫃檯 | C 夜 門前 | C 夜 櫃檯 | 只算聽到者 門前中位 S0 夜／C 夜 |', '|---' * 10 + '|']
for d in doors:
    row = []
    for p in ('S0', 'C'):
        for x in ('day', 'night'):
            r = g(p, x, 'indep', dm(p), d)
            row += [f"{r['door_p10']}／**{r['door_med']}**／{r['door_p90']}", f"{r['counter_p10']}／**{r['counter_med']}**／{r['counter_p90']}"]
    h = [g(p, 'night', 'indep', dm(p), d)['heard_only_door_med'] or '—' for p in ('S0', 'C')]
    out.append(f'| {d} | ' + ' | '.join(row) + f' | {h[0]}／{h[1]} |')
out += ['', '#### 一屏人數（10 種子 × 1,200 張；平均／p95／最大；>14 比例；>24 比例）', '']
for band, bt in (('asym', '外擴帶照交辦：守衛 8／成人 6 只在下緣、左右 +1、上緣 0（主）'), ('unif', '四邊均勻外擴 守衛 8／成人 6（與 66×54 舊值 8.5／14／18 同法）')):
    for pl, pt in (('uniform', '玩家在 B1 可走格均勻'), ('plaza', '玩家在廣場 c30–48 r36–43')):
        out += [f'**{bt}；{pt}**', '', '| 方案 | 鏡頭 | 日 | 黃昏 | 夜 |', '|---|---|---|---|---|']
        for p in ('S0', 'C'):
            for z in ('1.0', '1.25', '1.5'):
                cs = []
                for x in ('day', 'dusk', 'night'):
                    r = next(r for r in C if (r['plan'], r['period'], r['player'], r['zoom'], r['band']) == (p, x, pl, z, band))
                    cs.append(f"{r['mean']}／{float(r['p95']):g}／{r['max']}；{float(r['gt14'])*100:.2f}%；{float(r['gt24'])*100:.2f}%")
                out.append(f'| {p} | {z}× | ' + ' | '.join(cs) + ' |')
        out.append('')
open(os.path.join(BASE, 'out/tables.md'), 'w').write('\n'.join(out) + '\n')
print('ok')
