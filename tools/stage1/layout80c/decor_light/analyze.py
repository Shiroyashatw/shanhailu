import json, sys, numpy as np, collections
from PIL import Image
D='/workspace/town-layout-v2-ro/main/data/stage1/textures/'
def lin(c):
    c=np.asarray(c,float)/255; return np.where(c<=0.04045,c/12.92,((c+0.055)/1.055)**2.4)
def Lum(rgb):
    l=lin(rgb); return 0.2126*l[...,0]+0.7152*l[...,1]+0.0722*l[...,2]
def cr(a,b):
    la,lb=Lum(a),Lum(b); hi,lo=max(la,lb),min(la,lb); return (hi+.05)/(lo+.05)
def run(d, names=('day','night','closed'), verbose=True):
    info=json.load(open(f'{d}/info.json')); cv=info['_proj']['cvs'][0]; W_,H_,X0,Y0=cv[0],cv[1],cv[2],cv[3]
    res={}
    for nm in names:
        try:
            A=np.array(Image.open(f'{d}/smith_{nm}.png').convert('RGB')).astype(int); B=np.array(Image.open(f'{d}/smith_{nm}_nodecor.png').convert('RGB')).astype(int)
        except Exception as e: continue
        dec=info[nm]['decor']['quads']; res[nm]={}
        for q in dec:
            qid=q['id']; P=np.array(info['_proj']['quads'][qid]); px=(P[:,0]+1)/2*W_+X0; py=(1-P[:,1])/2*H_+Y0
            p0=np.array([px[0],py[0]]); e1=np.array([px[1]-px[0],py[1]-py[0]]); e2=np.array([px[3]-px[0],py[3]-py[0]])
            M=np.array([e1,e2]).T
            if abs(np.linalg.det(M))<1e-6: continue
            img=np.array(Image.open(D+q['img']+'.png').convert('RGBA')); ph,pw=img.shape[:2]
            x0,x1=int(min(px))-2,int(max(px))+3; y0,y1=int(min(py))-2,int(max(py))+3
            ys,xs=np.mgrid[y0:y1,x0:x1]; pts=np.stack([xs.ravel()+.5,ys.ravel()+.5],1)-p0
            st=np.linalg.solve(M,pts.T).T; s,t=st[:,0],st[:,1]
            ins=(s>=0)&(s<1)&(t>=0)&(t<1)
            tx=np.clip((s*pw).astype(int),0,pw-1); ty=np.clip(((1-t)*ph).astype(int),0,ph-1)
            ok=ins.copy(); ok[ins]=img[ty[ins],tx[ins],3]>=128
            sy=ys.ravel(); sx=xs.ravel()
            valid=(sx>=X0)&(sx<X0+W_)&(sy>=Y0)&(sy<Y0+H_)
            ok&=valid
            a=A[sy[ok],sx[ok]]; b=B[sy[ok],sx[ok]]
            chg=(np.abs(a-b).sum(1)>0)
            cols=img[ty[ok],tx[ok],:3]
            key=[tuple(c) for c in cols]
            r={'n':int(ok.sum()),'changed':float(chg.mean()) if ok.sum() else 0,'colors_distinct':len(set(map(tuple,a))) if ok.sum() else 0}
            # per source palette
            pal={}
            for c in set(key):
                m=np.array([k==c for k in key]); 
                med=np.median(a[m],0); pal['#%02x%02x%02x'%c]={'n':int(m.sum()),'med':med.round().astype(int).tolist(),'ncol':len(set(map(tuple,a[m]))),'behind':np.median(b[m],0).round().astype(int).tolist()}
            r['pal']=pal; r['px']=a; r['key']=key; r['behind']=b; r['xy']=(sx[ok],sy[ok]); r['inside']=None
            # metal vs behind
            res[nm][qid]=r
    return res
if __name__=='__main__':
    R=run(sys.argv[1])
    for nm,v in R.items():
        if len(sys.argv)>2: break
        print('==',nm)
        for q,r in v.items():
            print(q,'n',r['n'],'distinct',r['colors_distinct'])
            for c,p in sorted(r['pal'].items(),key=lambda x:-x[1]['n']):
                print('   ',c,p['n'],'med',p['med'],'ncol',p['ncol'],'behind',p['behind'],'cr %.2f'%cr(p['med'],p['behind']))

def lab(rgb):
    c=lin(rgb); M=np.array([[0.4124,0.3576,0.1805],[0.2126,0.7152,0.0722],[0.0193,0.1192,0.9505]])
    xyz=c@M.T/np.array([0.9505,1,1.089]); f=np.where(xyz>0.008856,np.cbrt(xyz),7.787*xyz+16/116)
    return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
def clusters(px,thr=6.0,minfrac=0.02):
    """貪婪 ΔE76 分群；回傳(覆蓋 ≥ minfrac 的群數, 全部群數)"""
    L=lab(px); order=np.argsort(-np.bincount(np.unique(px,axis=0,return_inverse=True)[1].ravel())[np.unique(px,axis=0,return_inverse=True)[1].ravel()])
    cents=[];cnt=[]
    for i in range(len(L)):
        if cents:
            d=np.linalg.norm(np.array(cents)-L[i],axis=1); k=d.argmin()
            if d[k]<thr: cnt[k]+=1; continue
        cents.append(L[i]); cnt.append(1)
    cnt=np.array(cnt); return int((cnt>=minfrac*len(L)).sum()), len(cnt)
