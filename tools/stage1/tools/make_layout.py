# -*- coding: utf-8 -*-
"""產出 stage1/layout/huiyao-44x36-layout.json 與 stage1/interior/gd05-smith-interior.json。
依據（唯讀）：/workspace/shanhailu_review_mockups/gridmap/src/hy_layout.py、gen_huiyao.py、gen_huiyao_leg.py（UIUX 草稿 16:40）、
NOTES.md:387-480。本檔只把草稿數字轉成工程可套用的格座標／世界座標，草稿值不改；TA 補的值標 "src":"TA"。
座標：格 (c 往東, r 往南)，44×36；世界 x = c - 22、z = r - 18（格西北角）；格中心 = (c-21.5, r-17.5)；y 往上；1 格 = 1 單位。
"""
import json, math, os, sys
sys.path.insert(0, '/workspace/shanhailu_review_mockups/gridmap/src')
import hy_layout as L   # 只讀，用來核對
OUT = os.path.join(os.path.dirname(__file__), '..')
NC, NR = 44, 36
LV = 0.54            # 一級階高（e3-slice-spec.md:28）
WALL = 2.61          # 單層牆高 102 px（art-refs-e3-stage1.md:263）
DOOR_H = 2.07        # 81 px（art-refs :253-257）
DOOR_W = 1.0         # 淨寬（NOTES.md:425）
def wx(c): return round(c - 22, 4)
def wz(r): return round(r - 18, 4)

# ---- 建築：草稿 B8＋B 案民宅（hy_layout.py:6-22；OPT B＝H3 H6 H1 H2 H4）
B8 = [  # id(code), 草稿 id, GD, 名稱(名詞表), c0,r0,w,d, 門面, off, 型
 ('hy_market','market','GD-02','天星分號',7,11,5,4,'S',9.5,'A'),
 ('hy_board','board','GD-06','鎮衙',17,11,6,4,'S',20.0,'B'),
 ('hy_inn','inn','GD-03','老窯客棧',31,11,6,5,'S',34.0,'B'),
 ('hy_shrine','shrine','GD-07','窯神廟',8,21,4,3,'E',22.5,'A'),
 ('hy_relief','relief','GD-08','灰窯救苦棚',8,25,4,3,'E',26.5,'A'),
 ('hy_smith','smith','GD-05','石記鐵鋪',31,21,5,4,'S',33.5,'A'),
 ('hy_apoth','apoth','GD-04','回春藥鋪',7,28,5,4,'E',29.5,'A'),
 ('hy_leather','tanner','GD-10','皮匠鋪',15,28,4,3,'E',29.5,'A'),
]
for b in B8:   # 核對草稿
    d = next(x for x in L.B8 if x[0] == b[1]); assert d[2:8] == b[4:10], (b, d)
HOUSES = ['H1','H2','H3','H4','H6']; assert tuple(sorted(HOUSES)) == tuple(sorted(L.OPTS['B']))
STYLE = {  # 外觀沿用 stage3d_data.js:105-112（牆材、屋頂、瓦），民宅 TA 指定
 'hy_market':('wood','overhang','tile'),'hy_board':('plaster','xieshan','tile'),'hy_inn':('plaster','skirt','tile'),
 'hy_shrine':('red','hip','clay'),'hy_relief':('mud','thatch','thatch'),'hy_smith':('stone','gable','plank'),
 'hy_apoth':('plaster','overhang','green'),'hy_leather':('mud','thatch','thatch')}
HOUSE_STYLE = {'H1':('mud','thatch','thatch'),'H2':('plaster','gable','tile'),'H3':('mud','gable','thatch'),'H4':('plaster','gable','tile'),'H6':('stone','gable','plank')}
FLOORS = {'hy_inn':2,'hy_board':1}
def door(c0,r0,w,d,side,off,width=DOOR_W):
    k = int(math.floor(off))
    if side == 'S':
        inside=(k, r0+d-1); front=(k, r0+d); out2=(k, r0+d+1)
        center=(wx(off if off%1 else k+0.5), wz(r0+d)); 
    else:
        inside=(c0+w-1, k); front=(c0+w, k); out2=(c0+w+1, k)
        center=(wx(c0+w), wz(off if off%1 else k+0.5))
    snapped = (off % 1) == 0
    return dict(side=side, off_draft=off, snapped_to_cell=snapped, cell_inside=inside, cell_front=front, cell_front_out=out2,
                world_center=center, clear_width=width, height=DOOR_H, leaf_thick=0.06,
                hinge=('W' if side=='S' else 'N'), states_deg={'closed':0,'half':50,'open':100})
blds=[]
HINGE_OVERRIDE={'hy_smith':'E'}  # 鐵鋪：東側門框（見 interior JSON door.swing）
def level_of(bid): return 1 if bid=='hy_shrine' else 0
for (cid,did,gd,name,c0,r0,w,d,side,off,kind) in B8:
    wm,rf,tl = STYLE[cid]; lv=level_of(cid)
    blds.append(dict(id=cid, draft_id=did, gd=gd, name=name, type=kind,
        footprint=dict(c0=c0,r0=r0,w=w,d=d), world_min=(wx(c0),wz(r0)), world_max=(wx(c0+w),wz(r0+d)),
        level=lv, base_y=round(lv*LV,3), floors=FLOORS.get(cid,1), wall_h=round(WALL*FLOORS.get(cid,1),3),
        facing=side, rotY_deg=(0 if side=='S' else 90), door=dict(door(c0,r0,w,d,side,off), **({'hinge':HINGE_OVERRIDE[cid]} if cid in HINGE_OVERRIDE else {})),
        wall_mat=wm, roof=rf, tile=tl,
        roof_lift=(cid=='hy_smith'), interior=('gd05-smith-interior.json' if cid=='hy_smith' else ('B-scene（第 2 段）' if kind=='B' else '留位（第 1 段不做室內）')),
        back_door=(dict(side='N', cell_inside=(9,11), cell_front=(9,10), marker='▼ 16×16，6 格內或已知時顯示') if cid=='hy_market' else None),
        src='UIUX 草稿 hy_layout.py:6-15；外觀 stage3d_data.js:105-112'))
for h in HOUSES:
    c0,r0,w,d,side,off = L.SLOTS[h]; wm,rf,tl = HOUSE_STYLE[h]
    blds.append(dict(id='hy_house_'+h.lower(), draft_id=h, gd=None, name='民宅（'+h+'）', type='A',
        footprint=dict(c0=c0,r0=r0,w=w,d=d), world_min=(wx(c0),wz(r0)), world_max=(wx(c0+w),wz(r0+d)),
        level=0, base_y=0.0, floors=1, wall_h=WALL, facing=side, rotY_deg=(0 if side=='S' else 90), door=dict(door(c0,r0,w,d,side,off), **({'hinge':HINGE_OVERRIDE[cid]} if cid in HINGE_OVERRIDE else {})),
        wall_mat=wm, roof=rf, tile=tl, roof_lift=False, interior='無室內（佔位民宅，門畫關）', back_door=None,
        note=('疊加測點：玩家在鐵鋪內時依 (b) 淡到 0.32，不掀頂（NOTES.md:475）' if h=='H6' else None),
        src='UIUX 草稿 hy_layout.py:17-22（B 案）；外觀 TA 指定'))
# ---- 地形：台地（gen_huiyao.py:79-86、gen_huiyao_leg.py:29-32）
terraces=[dict(id='T1',name='北坡窯場台地',c0=6,r0=0,w=33,d=7,level=2),
          dict(id='T2',name='窯神廟台基',c0=7,r0=20,w=5,d=5,level=1,
               edge_treatment=dict(src='UIUX U6（2026-12-02）：13 格可以走不到，但不能看起來像走得到；西側不補石階',
                   cells=dict(railing=[(7,24),(8,24),(9,24),(10,24),(11,24),(11,20)], slope=[(7,20),(7,21),(7,22),(7,23),(8,20),(9,20),(10,20)]),
                   rule='朝鏡頭的南、東外緣做欄杆（高 0.60，≤0.6 不擋視）；背鏡頭的西、北外緣做坡邊（格外側 0.5 由 +1 斜降到地面）。(7,24) 西坡邊＋南欄杆；(11,20) 北坡邊＋東欄杆',
                   slope_sides=['W','N'], slope_run=0.5, railing_h=0.60,
                   railings=[dict(side='S',from_world=(7-22+0.5,25-18),to_world=(12-22,25-18)),
                             dict(side='E_n',from_world=(12-22,20-18+0.5),to_world=(12-22,21-18)),
                             dict(side='E_s',from_world=(12-22,24-18),to_world=(12-22,25-18))],
                   body_inset=dict(W=0.5,N=0.5), occupancy_code='e', hover='不出現走格', sight='不擋（欄杆 0.60、坡邊 ≤0.54）')),
          dict(id='T3',name='東南坡',c0=33,r0=33,w=8,d=3,level=1)]
stairs=[dict(id='S1',name='北柵小門石階',cells=[(c,7) for c in (27,28,29)],level=1,connects=(0,2),dir='N',note='r7 一階(+1)，往北接 T1(+2)；= 一道兩階石階'),
        dict(id='S2',name='窯神廟台階',cells=[(12,r) for r in (21,22,23)],level=0.5,connects=(0,1),dir='W',note='窯神廟東門前格 (12,22) 落在台階上'),
        dict(id='S3',name='東南坡台階',cells=[(32,r) for r in (33,34,35)],level=0.5,connects=(0,1),dir='E')]
H=[[0]*NC for _ in range(NR)]
for t in terraces:
    for r in range(t['r0'],t['r0']+t['d']):
        for c in range(t['c0'],t['c0']+t['w']): H[r][c]=t['level']
STAIR=set()
for s in stairs:
    for (c,r) in s['cells']: STAIR.add((c,r))
# ---- 街（地面材質區，不擋走）hy_layout.py:25-27
streets={k:dict(c0=v[0],r0=v[1],w=v[2],d=v[3]) for k,v in L.STREETS.items()}
streets['plaza']=dict(c0=L.PLAZA[0],r0=L.PLAZA[1],w=L.PLAZA[2],d=L.PLAZA[3])
lanes={k:dict(c0=v[0],r0=v[1],w=v[2],d=v[3]) for k,v in L.LANES.items()}
# ---- 物件（佔位，現況位置）hy_layout.py:32,37；gen_huiyao.py:115-123
props=[]
PROP_MATS={'kiln':{'body':'stone','top':'ash'},'hut':{'wall':'mud','roof':'thatch'},'booth':{'body':'wood','roof':'tile'},'forgeshed':{'post':'wood','roof':'plank','fire':'fire'},
           'well':{'body':'stone','water':'water'},'gate':{'post':'wood','beam':'wood','sign':'plank'},'barrier':{'body':'wood'},'standee':{'board':'plank','post':'wood'}}   # 佔位槽，AD 可換
def prop(pid,name,c0,r0,w,d,h,block,kind,level=0,facing='S',note=None,src='UIUX 草稿'):
    props.append(dict(id=pid,name=name,kind=kind,footprint=dict(c0=c0,r0=r0,w=w,d=d),world_min=(wx(c0),wz(r0)),world_max=(wx(c0+w),wz(r0+d)),
        level=level,base_y=round(level*LV,3),height=h,blocks_move=block,facing=facing,rotY_deg=(0 if facing=='S' else 90),mat_slots=PROP_MATS.get(kind,{'body':'wood'}),note=note,src=src))
for i,(k,c,r,w,d) in enumerate(L.PROPS): prop('kiln_%d'%(i+1),'窯堆',c,r,w,d,1.6,True,'kiln',level=2,src='hy_layout.py:32')
prop('hut_gd12','窯工棚戶',3,12,3,3,2.0,True,'hut',note='門南 c4（gen_huiyao.py:73 off 4.5）；GD-12',src='hy_layout.py:37')
prop('taxbooth','灰窯稅卡（亭）',38,20,2,2,2.2,True,'booth',note='GD-11；差役視野 10 格；名稱「灰窯稅卡」UIUX U5 同意，待本地化編輯確認',src='hy_layout.py:37')
prop('forgeshed','石記鐵鋪爐棚（戶外）',36,22,2,2,1.5,True,'forgeshed',note='S7 現況可點「鐵匠爐」（stage3d_data.js:255）；不掀頂；FORGE_OUT 光兼照後巷 R3（UIUX U4：兩座爐都留）',src='hy_layout.py:37')
prop('well','井',20,17,2,2,1.15,True,'well',src='hy_layout.py:37')
prop('paifang','鎮口牌坊',19,32,4,1,4.2,False,'gate',note='柱在格邊 x=-3.0 與 x=+1.0（c19 西緣、c22 東緣），中間 4 格可走；柱高 4.20 擋到主角時只畫主角剪影（ghostOf），不淡出整座牌坊（UIUX U3）',src='gen_huiyao.py:119-121')
prop('tax_barrier','稅卡橫木',40,17,1,3,0.9,True,'barrier',facing='E',src='gen_huiyao.py:123')
prop('notice_board','委託板（立牌）',22,15,1,1,1.6,True,'standee',note='GD-06「門口釘著委託板」；(22,15) UIUX U12 同意；自由立牌（A5：向鏡頭傾斜正對）；名牌 16 px 不和鎮衙名牌擠',src='TA＋UIUX U12')
FENCE_MAT='wood'; LAMP_MATS={'post':'iron','lantern':'lamp_glow'}
fences=[dict(id='F_N',cells=[(c,8) for c in range(2,42) if c not in (27,28,29)]),
        dict(id='F_S',cells=[(c,32) for c in range(2,42) if c not in (19,20,21,22)]),
        dict(id='F_W',cells=[(2,r) for r in range(9,32)]),
        dict(id='F_E',cells=[(41,r) for r in range(9,32)])]
lamps=[dict(id='L%02d'%(i+1),cell=(math.floor(x),math.floor(y)),grid=(x,y),world=(wx(x),wz(y)),radius=3.0,color='#ffb060',night_lit=1.0)
       for i,(x,y) in enumerate(L.LAMPS)]
lamps.append(dict(id='FORGE_OUT',cell=(36,22),grid=L.FORGE_GLOW,world=(wx(L.FORGE_GLOW[0]),wz(L.FORGE_GLOW[1])),radius=3.0,color='#e0863a',night_lit=1.0,note='戶外爐棚火；room=0，不寫進鐵鋪室內格'))
# ---- 占格表
G=[['.']*NC for _ in range(NR)]
for b in blds:
    f=b['footprint']
    for r in range(f['r0'],f['r0']+f['d']):
        for c in range(f['c0'],f['c0']+f['w']): G[r][c]='B' if b['type']=='B' else 'A'
for p in props:
    f=p['footprint']
    if p['blocks_move']:
        for r in range(f['r0'],f['r0']+f['d']):
            for c in range(f['c0'],f['c0']+f['w']): G[r][c]='p'
for fz in fences:
    for (c,r) in fz['cells']: 
        if G[r][c]=='.': G[r][c]='f'
for (c,r) in STAIR: G[r][c]='s'
for t in terraces:
    et=t.get('edge_treatment')
    if et:
        for (c,r) in et['cells']['railing']+et['cells']['slope']: G[r][c]='e'
# 房間內格（只有鐵鋪可進）
SM=next(b for b in blds if b['id']=='hy_smith')['footprint']
for r in range(SM['r0'],SM['r0']+SM['d']):
    for c in range(SM['c0'],SM['c0']+SM['w']): G[r][c]='i'
# 夜燈 lit（室外，半徑 3，格心距離）；鐵鋪室內格不寫（room 欄）
LIT=[[0.0]*NC for _ in range(NR)]
for r in range(NR):
    for c in range(NC):
        if G[r][c] in 'iAB': continue
        if any((c+.5-l['grid'][0])**2+(r+.5-l['grid'][1])**2<=l['radius']**2 for l in lamps): LIT[r][c]=1.0
fo=next(l for l in lamps if l['id']=='FORGE_OUT'); R3=lanes['R3']
r3cells=[(c,r) for r in range(R3['r0'],R3['r0']+R3['d']) for c in range(R3['c0'],R3['c0']+R3['w']) if G[r][c] in '.s']
r3lit=[x for x in r3cells if (x[0]+.5-fo['grid'][0])**2+(x[1]+.5-fo['grid'][1])**2<=fo['radius']**2]
fo['lights_back_lane_R3']=dict(cells_lit=len(r3lit),cells_walkable=len(r3cells),pct=round(100*len(r3lit)/max(1,len(r3cells)),1))
# 鏡頭夾邊（e3-slice-spec.md:36-37 視野半徑 14.35）
GROUND=dict(c0=-8,r0=-8,w=60,d=52)
R=14.35
clamp=dict(view_radius_cells=R, ground=GROUND, target_c=(round(GROUND['c0']+R,2),round(GROUND['c0']+GROUND['w']-R,2)),
           target_r=(round(GROUND['r0']+R,2),round(GROUND['r0']+GROUND['d']-R,2)))
clamp['target_world_x']=(round(clamp['target_c'][0]-22,2),round(clamp['target_c'][1]-22,2))
clamp['target_world_z']=(round(clamp['target_r'][0]-18,2),round(clamp['target_r'][1]-18,2))
def cl(c,r): return (min(max(c,clamp['target_c'][0]),clamp['target_c'][1]),min(max(r,clamp['target_r'][0]),clamp['target_r'][1]))
shots=[('V01','剛進鎮（入口牌坊）',20.5,29.5,'day','草稿畫面框 1×；看牌坊（柱擋主角只剪影）、中軸街、皮匠鋪東門、H3；名牌不擠'),
       ('V02','站在廣場',20.5,18.5,'day','草稿虛線框；井、鎮衙 B、H1、H4；一畫面棟數 3–7'),
       ('V03','石記鐵鋪外＋H6 疊加',33.5,25.5,'day','門前格亮度 ≥85%；H6 淡 0.32、不掀頂；爐棚不掀'),
       ('V04','石記鐵鋪室內（夜、打烊、爐火未熄、門半開）',33.5,22.5,'night','同一畫面 lit 1.0／0.5／0 三級；10 件貨全可點；掀頂 0.25 s'),
       ('V05','石記鐵鋪室內（白天營業）',32.5,23.0,'day','貨品框 ≥32 px、中心距 ≥32 不互疊；hover 跳 48×24 大圖（UI 層）；視野格對比 ≥3:1（影中）'),
       ('V06','天星分號北後門＋後巷 R1',9.5,12.0,'night','▼ 後門記號；R1 全暗；(b) 淡 0.32'),
       ('V07','北坡台地石階',28.5,7.5,'day','崖面 0.54×2、兩階石階、台上窯堆；台地頂緣亮邊'),
       ('V08','西後巷 R2（夜）',6.35,26.0,'night','R2 全暗；夾邊（左側不露地圖外）'),
       ('V09','東門陰影規則（H6 東門）',37.65,28.0,'day','東門前格＋外一格 ≥85%、門框亮邊 1 px；影 ≤3 格'),
       ('V10','窯神廟台基',12.0,22.5,'dusk','台基 +1、台階前門格；南／東欄杆、西／北坡邊看起來走不上去（U6）；回春藥鋪東門'),
       ('V11','東南坡＋稅卡（右下角夾邊）',37.65,29.65,'day','雙邊夾邊不露底；稅卡差役 10 格'),
       ('V12','客棧 B＋H2（北排）',35.0,14.0,'day','客棧二樓留位不蓋；B 型門第 1 段淨寬 1.0（Q-U2 製作人第 2 段再定）')]
_tg=[(c,r) for _,_,c,r,_,_ in shots]; assert len(set(_tg))==len(_tg), '鏡位 target 重複：%s' % _tg   # PR #50：V04／V05 同 target 出同圖
camshots=[]
for sid,name,c,r,mood,check in shots:
    cc,rr=cl(c,r)
    camshots.append(dict(id=sid,name=name,want_cell=(c,r),target_cell=(round(cc,2),round(rr,2)),clamped=(abs(cc-c)>1e-6 or abs(rr-r)>1e-6),
        target_world=(round(cc-22,3),0.0,round(rr-18,3)),mood=mood,check=check))
_gmc={}
for k,v in sorted(streets.items(), key=lambda kv:(kv[0]=='plaza', kv[0] in ('main','axis'))):
    ch='p' if k=='plaza' else ('l' if k=='R1' else 'm')
    for r in range(v['r0'],v['r0']+v['d']):
        for c in range(v['c0'],v['c0']+v['w']): _gmc[(c,r)]=ch
_gm=[''.join(_gmc.get((c,r),'.') for c in range(NC)) for r in range(NR)]
layout=dict(schema='shl.layout.v1',version='1.1.0',generated='2026-12-02 17:3x TA（UIUX U1–U13、AD A1–A7 套用）',
  basis=['/workspace/shanhailu_review_mockups/gridmap/NOTES.md:387-480','.../src/hy_layout.py','.../src/gen_huiyao.py','.../src/gen_huiyao_leg.py'],
  coords=dict(grid='c 往東(+x)、r 往南(+z)；44×36',world='x=c-22, z=r-18（格西北角）；格中心 (c-21.5, r-17.5)；y 往上；1 格=1 單位',
              level_h=LV, wall_h=WALL, ground=GROUND),
  buildings=blds, terraces=terraces, stairs=stairs, streets=streets, back_lanes=lanes, props=props, fences=fences, lamps=lamps,
  heightmap=[''.join(str(H[r][c]) if (c,r) not in STAIR else 's' for c in range(NC)) for r in range(NR)],
  occupancy=[''.join(G[r]) for r in range(NR)],
  occupancy_legend={'.':'可走地面','A':'A 型建築（不可走；只有鐵鋪可進）','B':'B 型建築','p':'物件擋走','f':'木柵','s':'石階（可走）','i':'鐵鋪室內格（細表見 gd05-smith-interior.json）','e':'台基邊（坡邊／欄杆，不可走、hover 不出走格；UIUX U6）'},
  move_rule='相鄰兩格高度不同且都不是石階 → 不可通行（崖面）；石階格可與兩側任一級相通',
  night_lit=[''.join('1' if LIT[r][c]==1.0 else '0' for c in range(NC)) for r in range(NR)],
  material_slots_note='每個物件的材質槽名都要在 params/stage1-params.json → material_slots 裡（tools/check_data.py 會查）',
  building_slots=dict(wall='wall_mat 欄', roof='tile 欄', door='plank', wallcap='wallcap', frame='wood'), fence_mat=FENCE_MAT, lamp_mats=LAMP_MATS,
  terrace_mats=dict(top='earth', cliff='stone', stair='stone', railing='wood', slope='stone'),
  ground_slots={'.':'earth','m':'road','l':'lane','p':'plaza'},
  ground_material=_gm, ground_material_legend={'.':'地皮 ground','m':'街 street','l':'後巷 lane（R1）','p':'廣場 plaza'},
  ground_material_note='街道矩形（streets）彼此重疊；建地面時請用這張不重疊的格表（每格一種材質，廣場＞主街／中軸＞其他），按材質合併成一個 mesh。PR #50 白模的黑方塊就是重疊街道共面造成',
  camera_clamp=clamp, camera_shots=camshots)
os.makedirs(OUT+'/layout',exist_ok=True)
json.dump(layout,open(OUT+'/layout/huiyao-44x36-layout.json','w'),ensure_ascii=False,indent=1)
# 統計
cnt={k:sum(row.count(k) for row in G) for k in '.ABpfsie'}
print('buildings',len(blds),'S',sum(b['facing']=='S' for b in blds),'E',sum(b['facing']=='E' for b in blds))
print('occupancy',cnt); print('clamp',clamp); print('lit cells',sum(sum(1 for v in row if v) for row in LIT))
for s in camshots: print(s['id'],s['target_cell'],s['clamped'])
# ---- 自檢：門前格可走、從鎮口走得到（4 向；崖面不可過）
SLV = {cell: s['level'] for s in stairs for cell in s['cells']}
def hgt(c, r): return SLV.get((c, r), H[r][c])
def passable(a, b):
    (c1, r1), (c2, r2) = a, b
    if not (0 <= c2 < NC and 0 <= r2 < NR): return False
    if G[r2][c2] not in '.s': return False
    if (c1, r1) in STAIR or (c2, r2) in STAIR: return abs(hgt(c1, r1) - hgt(c2, r2)) <= 1.0
    return H[r1][c1] == H[r2][c2]
start = (20, 34); seen = {start}; st = [start]
while st:
    a = st.pop()
    for dc, dr in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        b = (a[0] + dc, a[1] + dr)
        if b not in seen and passable(a, b): seen.add(b); st.append(b)
report = []
for b in blds:
    f = tuple(b['door']['cell_front']); ok = f in seen
    report.append((b['id'], b['facing'], f, G[f[1]][f[0]], ok))
for p in report: print(p)
walk_total = sum(1 for r in range(NR) for c in range(NC) if G[r][c] in '.s')
print('reachable', len(seen), 'of walkable', walk_total)
unreached = sorted({(c, r) for r in range(NR) for c in range(NC) if G[r][c] in '.s'} - seen)
layout['self_check'] = dict(door_fronts=[dict(id=a, facing=b, front=c, code=d, reachable=e) for a, b, c, d, e in report],
                            reachable_from_gate=len(seen), walkable=walk_total, unreachable_sample=unreached[:40], unreachable_count=len(unreached))
json.dump(layout, open(OUT + '/layout/huiyao-44x36-layout.json', 'w'), ensure_ascii=False, indent=1)
from collections import Counter
grp = Counter(('T1' if r <= 6 and 6 <= c <= 38 else 'T2' if 7 <= c <= 11 and 20 <= r <= 24 else 'T3' if r >= 33 and c >= 33 else 'other') for c, r in unreached)
print('unreached', len(unreached), dict(grp), [u for u in unreached if not (u[1] <= 6 or (7 <= u[0] <= 11 and 20 <= u[1] <= 24))][:40])
layout['self_check']['unreachable_groups'] = dict(grp)
json.dump(layout, open(OUT + '/layout/huiyao-44x36-layout.json', 'w'), ensure_ascii=False, indent=1)
