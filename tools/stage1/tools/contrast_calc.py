# 視野格外框對地面對比（WCAG 相對亮度）。陰影 70%＝線性光乘 0.70（著色器內，色調映射前）。
def lin(c):
    c=c/255; return c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
def Y(h):
    h=h.lstrip('#'); r,g,b=(int(h[i:i+2],16) for i in (0,2,4)); return 0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b)
def cr(a,b): a,b=max(a,b),min(a,b); return (a+0.05)/(b+0.05)
grounds={'街 亮 road[2] #8e7b62':'#8e7b62','街 主 earth[4] #7e6a54':'#7e6a54','街 暗 earth[2] #665443':'#665443','鐵鋪地板 #625e57':'#625e57'}
outl={'朱外框 #8a1f12':'#8a1f12','琥珀外框 #5e3a06':'#5e3a06','斜線 #222222':'#222222'}
fix={'朱亮邊 #ffc8b8':'#ffc8b8','琥珀亮邊 #ffe08a':'#ffe08a','斜線亮邊 #f4efe4':'#f4efe4'}
cases=[('白天受光',1.0),('白天影中 70%',0.70),('室內白天無燈（環境 0.55）',0.55),('夜 暗 0 級（環境約 0.22，估）',0.22)]
import json;res=[]
for cn,m in cases:
  for gn,g in grounds.items():
    yg=Y(g)*m
    row={'情境':cn,'地面':gn,'地面Y':round(yg,4)}
    for on,o in list(outl.items())+list(fix.items()): row[on]=round(cr(yg,Y(o)),2)
    res.append(row)
for r in res: print(r)
json.dump(res,open('../contrast-results.json','w'),ensure_ascii=False,indent=1)

# ---- 修正值：雙色框（外 1 低解析像素深色＋內 1 低解析像素亮色），取兩者對地面較大者
FIX2={'朱':('#4a0e08','#ffc8b8'),'琥珀':('#3a2200','#ffe08a'),'斜線':('#111111','#f4efe4')}
print('\n雙色框：各情境×地面的 max(深,亮) 最小值')
fixres={}
for k,(d,l) in FIX2.items():
    worst=99;wc=None
    for cn,m in cases:
        for gn,g in grounds.items():
            yg=Y(g)*m; v=max(cr(yg,Y(d)),cr(yg,Y(l)))
            if v<worst: worst,wc=v,(cn,gn)
    fixres[k]=dict(dark=d,light=l,worst=round(worst,2),at=wc); print(k,d,l,round(worst,2),wc)
json.dump(dict(single=res,dual=fixres),open('../contrast-results.json','w'),ensure_ascii=False,indent=1)
