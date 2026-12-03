import sys; sys.path.insert(0,'.')
import analyze as A, numpy as np
def _flt(g,size,fn,cval):
    r=size//2; p=np.pad(g,r,constant_values=cval); H,W=g.shape; out=None
    for dy in range(size):
        for dx in range(size):
            w=p[dy:dy+H,dx:dx+W]; out=w.copy() if out is None else fn(out,w)
    return out
minimum_filter=lambda g,size,mode,cval: _flt(g,size,np.minimum,cval)
maximum_filter=lambda g,size,mode,cval: _flt(g,size,np.maximum,cval)
def inner(r,rad=2):
    xs,ys=r['xy']; keys=r['key']; ks=sorted(set(keys)); lab=np.array([ks.index(k) for k in keys])
    x0,y0=xs.min(),ys.min(); W=xs.max()-x0+1; H=ys.max()-y0+1
    g=np.full((H,W),-1); g[ys-y0,xs-x0]=lab
    mn=minimum_filter(g,size=2*rad+1,mode='constant',cval=-2); mx=maximum_filter(g,size=2*rad+1,mode='constant',cval=-2)
    # 邊界 cval=-2 會使貼片外一圈被剔除：只比較內部
    keep=(mn==mx)&(g>=0); k=keep[ys-y0,xs-x0]
    return k,lab
def summ(d,names=('day','night')):
    R=A.run(d,names)
    for nm,v in R.items():
        print('==',d,nm)
        for q,r in v.items():
            if q not in ('A1','A2','A5','A4') and not q.startswith('A7'): continue
            k,lab=inner(r); px=r['px'][k]
            if len(px)<20: print(q,'inner too few',len(px)); continue
            L=A.lab(px); de=np.zeros(len(px)); l2=lab[k]
            for c in set(l2): m=l2==c; de[m]=np.linalg.norm(L[m]-np.median(L[m],0),axis=1)
            print(f"{q:18s} src={len(set(r['key']))} inner_px={len(px):5d} distinct_rgb={len(set(map(tuple,px))):3d} dE_median={np.median(de):.2f} dE_p90={np.percentile(de,90):.2f} dE_max={de.max():.1f}")
if __name__=='__main__':
    for d in sys.argv[1:]: summ(d)
