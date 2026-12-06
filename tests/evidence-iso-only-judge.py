#!/usr/bin/env python3
"""《山海錄》iso-only 證據的判斷：tests/evidence-iso-only.js 錄下來的每一段，每 50 ms 取一幀，判斷那一幀是不是平面街景。

用法：python3 tests/evidence-iso-only-judge.py <錄影目錄（含 a-start/、b-enter/）> <平面街景參考圖 ref-flat.png> [--frames <輸出幀的目錄>] [--video]
  結束碼：0＝沒有任何一幀是平面街景；1＝有。結果寫在 <錄影目錄>/judge.json 與 judge.txt。

怎麼判斷「這一幀是平面版」（兩個方法，任何一個說是就算）：
  1. 像素：把那一幀的街景框（meta.json 的 rect，1280×720 畫面上 796×520 那一塊；去掉上面 48 px 的地名列、離開鈕，兩種畫面都有）縮成 1/4，
     跟平面街景參考圖（舊版 344b2f2 在斜視角的圖載不到時退回的平面圖，同一個框，tests/evidence-iso-only.js --ref 拍的）
     算每個像素 RGB 的平均絕對差（MAD，0–255），再看這一幀自己的標準差（有沒有圖案）。MAD < FLAT_T 而且標準差 > STD_MIN＝平面版。
     標準差那一條是為了排除等圖的黑底空白（它跟偏暗的平面圖 MAD 約 13，但整片同色、標準差約 3）。
     閾值用舊版自己的錄影校準（舊版會閃平面圖）：平面圖那幾幀 MAD 約 3.8、標準差約 14；其他有圖案的畫面（立體場景、斜視角、地圖）MAD 都 ≥ 40。
  2. DOM：錄影時每個 requestAnimationFrame 記一次街景（[data-testid=town]）的狀態（probe.json），用牆鐘時間對到這一幀：
     街景在畫面上、但沒有斜視角舞台（[data-testid=isostage]）也不是等圖的空白底（.isowait），或街景元素自己有背景圖（.sc-plan_* 那種）→ 不是斜視角（非斜視角）。
  另外分類（只是說明，不影響結果）：blank＝等圖的空白底（標準差小、顏色接近 #1b1d22）；iso＝跟這一段最後一幀（已經穩定的斜視角）MAD < ISO_T；
  map＝探針說這時不在鎮上；other＝其他（例如舊版的立體場景）。
"""
import json
import os
import shutil
import subprocess
import sys

import numpy as np
from PIL import Image

FLAT_T = 8.0    # 跟平面街景參考圖的 MAD 小於這個（而且標準差 > STD_MIN）＝平面版
STD_MIN = 6.0   # 整片同色（等圖的空白底、載入中）不算
ISO_T = 25.0    # 跟最後一幀的 MAD 小於這個＝斜視角（人會走，鏡頭會動，所以寬一點）
STEP = 0.05     # 每 50 ms 一幀
BLANK = np.array([0x1b, 0x1d, 0x22], dtype=np.float32)


def crop(img, r):
    a = img.crop((r['x'], r['y'], r['x'] + r['w'], r['y'] + r['h'])).convert('RGB').resize((r['w'] // 4, r['h'] // 4), Image.BILINEAR)
    return np.asarray(a, dtype=np.float32)[12:]   # 上面 48 px（地名列、離開鈕）不比


def mad(a, b):
    return float(np.abs(a - b).mean())


def judge(seg, ref, fdir, video):
    meta = json.load(open(os.path.join(seg, 'meta.json')))
    fr = json.load(open(os.path.join(seg, 'frames.json')))['frames']
    probe = json.load(open(os.path.join(seg, 'probe.json')))
    r = meta['rect']
    cache = {}

    def feat(f):
        if f['file'] not in cache:
            cache[f['file']] = crop(Image.open(os.path.join(seg, f['file'])), r)
        return cache[f['file']]

    last = feat(fr[-1])
    t0, t1 = fr[0]['ts'], fr[-1]['ts']
    ticks, i, n = [], 0, int((t1 - t0) / STEP) + 1
    for k in range(n):
        t = t0 + k * STEP
        while i + 1 < len(fr) and fr[i + 1]['ts'] <= t:
            i += 1
        f = fr[i]
        x = feat(f)
        dflat, diso = mad(x, ref), mad(x, last)
        std, mean = float(x.std()), x.reshape(-1, 3).mean(0)
        pw = [p for p in probe if p['w'] <= t * 1000]
        p = pw[-1] if pw else None
        dom_flat = bool(p and p['town'] and p['scene'] == 'town' and ((not p['iso'] and 'isowait' not in p['cls']) or p['bgimg']))
        if p is None or p['scene'] != 'town':
            kind = 'map' if p and p['scene'] else 'loading'
        elif std < 6 and np.abs(mean - BLANK).max() < 10:
            kind = 'blank'
        elif diso < ISO_T:
            kind = 'iso'
        else:
            kind = 'other'
        pix_flat = dflat < FLAT_T and std > STD_MIN
        flat = pix_flat or dom_flat
        ticks.append({'k': k, 'ms': round(k * STEP * 1000), 'frame': f['file'], 'kind': kind, 'mad_flat': round(dflat, 2), 'mad_last': round(diso, 2), 'std': round(std, 2), 'pix_flat': pix_flat,
                      'dom': (p['cls'] + (' +isostage' if p['iso'] else '')) if p and p['town'] else (p['scene'] if p else None), 'dom_flat': dom_flat, 'flat': flat})
    if fdir:   # 每 50 ms 那一幀存一張（1280×720 jpeg），再接成影片
        os.makedirs(fdir, exist_ok=True)
        for tk in ticks:
            shutil.copyfile(os.path.join(seg, tk['frame']), os.path.join(fdir, 't%04d_%05dms.jpg' % (tk['k'], tk['ms'])))
        if video:
            lst = os.path.join(fdir, 'list.txt')
            with open(lst, 'w') as fh:
                for tk in ticks:
                    fh.write("file 't%04d_%05dms.jpg'\nduration %.3f\n" % (tk['k'], tk['ms'], STEP))
            out = os.path.join(os.path.dirname(fdir.rstrip('/')), os.path.basename(seg.rstrip('/')) + '.mp4')
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-vf', 'fps=20,format=yuv420p', '-c:v', 'libx264', '-crf', '28', out], check=True)
            os.remove(lst)
    return meta, ticks


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    root, refp = args[0], args[1]
    fbase = sys.argv[sys.argv.index('--frames') + 1] if '--frames' in sys.argv else None
    video = '--video' in sys.argv
    out, lines, bad = {}, [], 0
    ref = None
    for name in sorted(os.listdir(root)):
        seg = os.path.join(root, name)
        if not os.path.isfile(os.path.join(seg, 'meta.json')):
            continue
        if ref is None:
            r = json.load(open(os.path.join(seg, 'meta.json')))['rect']
            im = Image.open(refp).convert('RGB')
            ref = np.asarray(im.resize((r['w'] // 4, r['h'] // 4), Image.BILINEAR), dtype=np.float32)[12:]
        meta, ticks = judge(seg, ref, os.path.join(fbase, name) if fbase else None, video)
        nf = sum(t['flat'] for t in ticks)
        npx, ndom = sum(t['pix_flat'] for t in ticks), sum(t['dom_flat'] for t in ticks)
        bad += nf
        kinds = {}
        for t in ticks:
            kinds.setdefault(t['kind'], []).append(t['mad_flat'])
        seq = []
        for t in ticks:
            if not seq or seq[-1][0] != t['kind']:
                seq.append([t['kind'], t['ms'], t['ms']])
            seq[-1][2] = t['ms']
        out[name] = {'meta': meta, 'ticks': len(ticks), 'flat_ticks': nf, 'pixel_flat_ticks': npx, 'dom_not_iso_ticks': ndom, 'sequence': seq, 'ticks_detail': ticks}
        lines.append('== %s（img/iso 延遲 %d ms）：%d 幀（每 50 ms 一幀，%.2f 秒）；像素判定平面版 %d 幀、DOM 判定非斜視角 %d 幀' % (name, meta['delay'], len(ticks), len(ticks) * STEP, npx, ndom))
        lines.append('   順序：' + ' → '.join('%s %d–%d ms' % (k, a, b) for k, a, b in seq))
        for k, v in sorted(kinds.items()):
            lines.append('   %-7s %4d 幀；跟平面參考圖的 MAD 最小 %.2f、最大 %.2f' % (k, len(v), min(v), max(v)))
        sd = [t['std'] for t in ticks if t['kind'] == 'blank']
        if sd:
            lines.append('   blank 的標準差 %.2f–%.2f（< STD_MIN 才不算平面版）' % (min(sd), max(sd)))
        for t in ticks:
            if t['flat']:
                lines.append('   %s：%d ms %s MAD=%.2f std=%.2f DOM=%s' % ('平面版' if t['pix_flat'] else '非斜視角', t['ms'], t['frame'], t['mad_flat'], t['std'], t['dom']))
    lines.append('結果：%s（平面版或非斜視角共 %d 幀；FLAT_T=%.1f、STD_MIN=%.1f）' % ('沒有任何一幀是平面版' if not bad else '有平面版或非斜視角的幀', bad, FLAT_T, STD_MIN))
    json.dump(out, open(os.path.join(root, 'judge.json'), 'w'), ensure_ascii=False, indent=0)
    open(os.path.join(root, 'judge.txt'), 'w').write('\n'.join(lines) + '\n')
    print('\n'.join(lines))
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
