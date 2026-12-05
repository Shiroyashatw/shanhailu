"""把場景算成動畫（每格各跑一次場景腳本，平行算）。

  python3 anim.py run 目錄 格數 -- python3 smithy.py out night
      每格設好 FR／NF／STEP／OUT 再跑一次後面的指令，存成 目錄/000.png…；其他環境變數（WX、LAMP、CAM、HPATH、MASK…）照樣傳下去
  python3 anim.py gif 目錄 輸出.gif [每格毫秒=120]
  python3 anim.py fade 室外目錄 室內目錄 mask.png 進屋格-出屋格 輸出.gif [每格毫秒=150]
      進屋時屋頂淡出：兩組畫格要同鏡頭（CAM）、同路線（HPATH）；mask.png 是室外那組用 MASK=路徑 存出來的建築範圍圖

走路節奏：每 3 格走一步——第 1 格在兩格中間（跳起），第 2、3 格站定（回合制「我動一格、別人動一格」的感覺）。
"""
import os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

def frames(d): return [Image.open(os.path.join(d, f)).convert('RGB') for f in sorted(os.listdir(d)) if f[:3].isdigit() and f.endswith('.png')]
def save_gif(fs, out, ms):
    assert fs, '沒有畫格'
    W, H = fs[0].size; pick = fs[::max(1, len(fs) // 6)][:6]; mont = Image.new('RGB', (W, H * len(pick)))      # 全片共用一個色盤，顏色才不會每格亂跳
    for k, f in enumerate(pick): mont.paste(f, (0, k * H))
    pal = mont.quantize(255, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in fs]
    q[0].save(out, save_all=True, append_images=q[1:], duration=ms, loop=0, optimize=False); print('saved', out, len(fs), '格', os.path.getsize(out) // 1024, 'KB')

def main(a):
    if len(a) >= 5 and a[0] == 'run' and a[3] == '--':
        d, n, cmd = a[1], int(a[2]), a[4:]; os.makedirs(d, exist_ok=True)
        def one(i):
            env = dict(os.environ, FR=str(i), NF=str(n), STEP=str(i // 3 + (0.5 if i % 3 == 0 else 1)), OUT=os.path.join(d, '%03d.png' % i))
            r = subprocess.run(cmd, env=env, capture_output=True, text=True); return i, r.returncode, r.stderr[-600:]
        with ThreadPoolExecutor(os.cpu_count() or 2) as ex: res = list(ex.map(one, range(n)))
        bad = [x for x in res if x[1]]
        if bad: sys.exit('第 %d 格失敗：\n%s' % (bad[0][0], bad[0][2]))
        print('ok', n, '格 →', d)
    elif len(a) >= 3 and a[0] == 'gif': save_gif(frames(a[1]), a[2], int(a[3]) if len(a) > 3 else 120)
    elif len(a) >= 6 and a[0] == 'fade':
        fo, fi = frames(a[1]), frames(a[2]); assert len(fo) == len(fi), '兩組畫格數不同'
        mask = np.array(Image.open(a[3]).convert('L')) > 127; a0, a1 = [int(v) for v in a[4].split('-')]
        b4 = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + 0.5) / 16.0
        thr = np.tile(b4, (mask.shape[0] // 4 + 1, mask.shape[1] // 4 + 1))[:mask.shape[0], :mask.shape[1]]; al = 0.0; out = []
        for i, (o, n) in enumerate(zip(fo, fi)):
            al = min(1.0, al + 0.34) if a0 <= i <= a1 else max(0.0, al - 0.34)      # 用點陣漸漸換成室內，三格換完
            o = np.array(o); m = mask & (al > thr); o[m] = np.array(n)[m]; out.append(Image.fromarray(o))
        save_gif(out, a[5], int(a[6]) if len(a) > 6 else 150)
    else: sys.exit(__doc__)
if __name__ == '__main__': main(sys.argv[1:])
