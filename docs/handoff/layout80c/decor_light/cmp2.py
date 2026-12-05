import sys; sys.path.insert(0,'.')
import analyze as A, numpy as np
def tableonly(v,c):
    # 與貼片金屬像素同位置的 nodecor 像素中，只留「台面褐色」那些
    keys=v['key']; m=np.array([tuple(k)==tuple(int(c[i:i+2],16) for i in (1,3,5)) for k in keys]); b=v['behind'][m]; a=v['px'][m]
    ok=(b[:,0]/np.maximum(b[:,1],1)>=1.3)&(b[:,2]/np.maximum(b[:,1],1)<0.75)
    if ok.sum()<10: return None
    return A.cr(np.median(a[ok],0),np.median(b[ok],0)), int(ok.sum()), int(m.sum()), np.median(b[ok],0).astype(int).tolist(), np.median(a[ok],0).astype(int).tolist()
def rep(d,nm='day'):
    R=A.run(d,(nm,))[nm]; print('==',d,nm)
    for q,v in R.items():
        if q.startswith('A7') or q=='A4':
            for c in ('#9c958a','#ada08a'):
                if c in v['pal'] and v['pal'][c]['n']>=30:
                    t=tableonly(v,c); print(f'  {q:20s} {c} vs 台面:', 'n/a' if t is None else f'{t[0]:.2f} (table px {t[1]}/{t[2]}, table {t[3]}, metal {t[4]})')
for d in sys.argv[1:]: rep(d)
