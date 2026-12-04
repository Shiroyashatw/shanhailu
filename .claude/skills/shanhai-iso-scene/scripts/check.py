"""自我檢查：把範例場景各算幾張，確認引擎還能跑、白天比夜晚亮、動畫和進屋淡出合得起來。約兩分鐘。用法：python3 check.py"""
import os, subprocess, sys, tempfile
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '../../../..'))
with tempfile.TemporaryDirectory() as t:
    ic = os.path.join(t, 'icons.json')
    with open(ic, 'w') as f: subprocess.run(['node', os.path.join(HERE, 'export_icons.js')], cwd=ROOT, stdout=f, check=True)
    def run(args, **env): subprocess.run([sys.executable] + args, cwd=t, env=dict(os.environ, ICONS=ic, **env), check=True, stdout=subprocess.DEVNULL)
    def mean(p): im = Image.open(os.path.join(t, p)); assert im.size == (796, 520), im.size; return np.array(im.convert('RGB')).mean()
    S = os.path.join(HERE, 'smithy.py'); A = os.path.join(HERE, 'anim.py')
    run([S, 'out', 'day'], OUT='d.png'); run([S, 'out', 'night'], OUT='n.png', WX='rain', FR='1', LAMP='1', STEP='2'); run([S, 'in', 'dusk'], OUT='i.png', WX='fog')
    d, n, i = mean('d.png'), mean('n.png'), mean('i.png'); assert d > n + 30, (d, n); assert i > 20, i
    run([A, 'run', 'o', '3', '--', sys.executable, S, 'out', 'day'], MASK=os.path.join(t, 'm.png'), CAM='400,120')
    run([A, 'run', 'i', '3', '--', sys.executable, S, 'in', 'day'], CAM='400,120')
    run([A, 'fade', 'o', 'i', 'm.png', '1-2', 'f.gif']); g = Image.open(os.path.join(t, 'f.gif')); assert g.n_frames == 3, g.n_frames
    run([os.path.join(HERE, 'apoth.py'), 'out', 'night'], OUT='a.png'); run([os.path.join(HERE, 'apoth.py'), 'in', 'day'], OUT='b.png'); assert mean('b.png') > mean('a.png') > 10
    G = os.path.join(HERE, 'guild.py'); run([G, 'out', 'dusk'], OUT='g.png'); run([G, 'in', 'night'], OUT='h.png', DRAFT='1'); assert mean('g.png') > mean('h.png') > 10
    M = os.path.join(HERE, 'marsh.py'); run([M, 'day'], OUT='s.png', VIEW='bones'); run([M, 'night'], OUT='t.png', VIEW='village'); assert mean('s.png') > mean('t.png') + 30      # 字元地圖、水面、採集點、動線（含「小島走不到」）
    run([M, 'day'], OUT='u.png', DRAFT='1'); assert Image.open(os.path.join(t, 'u.png')).size == (1700, 960)      # 大畫布
    m = np.array(Image.open(os.path.join(t, 'm.png'))); assert 0.15 < (m > 127).mean() < 0.8, (m > 127).mean()
# walk_check：走得到的要放行，被整面牆擋住的要報錯並說出是哪一個
code = "import sys; sys.path.insert(0, %r); from iso import *; k = hx('#000000'); box(0, 4, 2, 3, 0, 20, k, k, k); walk_check((2, 0), {'牆前': (2, 1)}); print('pass1'); walk_check((2, 0), {'牆後': (2, 5)}, block=[(-9, 0, 2, 3), (4, 30, 2, 3)])" % HERE
r = subprocess.run([sys.executable, '-B', '-c', code], capture_output=True, text=True); assert 'pass1' in r.stdout and r.returncode != 0 and '牆後' in r.stderr, (r.stdout, r.stderr)
# 屋頂：四種都畫得出來；四面坡的屋脊比簷口高、而且東面那一坡真的有畫到
code = "import sys; sys.path.insert(0, %r); from iso import *; from kit import *; camera(398, 200); a = hip_roof(0, 6, 0, 4, 60); b = hip_roof(8, 13, 0, 4, 60, 'blue', gable=0.5); c = lean_roof(0, 4, 6, 8, 50); d = skirt(8, 12, 6, 9, 40); assert a['zr'] > 60 > a['ez']; assert all((oid == i).sum() > 300 for i in (a['id'], b['id'], c['id'], d)); assert ((oid == a['id']) & (fk == 6)).sum() > 200; print('roofs')" % HERE
r = subprocess.run([sys.executable, '-B', '-c', code], capture_output=True, text=True); assert 'roofs' in r.stdout, r.stderr
print('ok：白天 %.0f、夜雨 %.0f、室內黃昏霧 %.0f' % (d, n, i))
