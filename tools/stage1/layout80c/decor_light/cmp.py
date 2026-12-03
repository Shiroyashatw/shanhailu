import sys; sys.path.insert(0,'.')
import analyze as A, numpy as np
def rep(d,names=('day','night')):
    R=A.run(d,names)
    for nm in names:
        r=R[nm]
        p=r['A5']['pal']; t=np.array(p['#b9ac95']['med']); b=np.array(p['#4a3626']['med'])
        out=f'{d:11s} {nm:5s} A5 text/base {A.cr(t,b):.2f} ({t.tolist()} vs {b.tolist()})'
        # table metal: A7 #9c958a vs behind (表面)；用 A7 全部 metal 像素 vs 同位置 nodecor 台面
        res=[]
        for q,v in r.items():
            if q.startswith('A7') or q=='A4':
                for c in ('#9c958a','#ada08a'):
                    if c in v['pal'] and v['pal'][c]['n']>=30:
                        pm=v['pal'][c]; res.append((q,c,A.cr(np.array(pm['med']),np.array(pm['behind']))))
        out+=' | A7/A4 metal vs table: '+', '.join(f'{q.replace("A7-","")}:{x:.2f}' for q,c,x in res)
        a2=r['A2']['pal']['#9c958a']; out+=f" | A2 metal vs wall {A.cr(np.array(a2['med']),np.array(a2['behind'])):.2f}"
        print(out)
for d in sys.argv[1:]: rep(d)
