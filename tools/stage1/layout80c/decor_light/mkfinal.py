import sys, os, json
R='/workspace/town-layout-v2-ro/main/'
out=sys.argv[1]; os.makedirs(out+'/js',exist_ok=True); os.makedirs(out+'/data/stage1',exist_ok=True)
# ---- sun.js：decorB（同 figFx 的 B 公式，S 固定 1、不加燈光色）＋ 導出 TINTC ----
s=open(R+'js/stage3d_e3_sun.js').read()
fx='''  // v1.11 2D 裝飾貼片（鐵鋪 A1/A2/A4/A5/A6/A7）：不吃場景光與陰影，每片一個常數 B（同人物公式 B＝min(1, max(S×T×uTint, FLOOR)×uFigGain)，S 固定 1）
  function decorB(W, x, z) {
    const lit = litAt(W, x, z), dk = W.sunDark === undefined ? CFG.DARK[W.phase] || 0 : W.sunDark;
    const T = lerp(1, CFG.TIER[lit] !== undefined ? CFG.TIER[lit] : CFG.TIER[0], dk);
    return Math.min(1, Math.max(T * (W.sunTint || 1), CFG.FLOOR) * (W.figGain === undefined ? CFG.FIG_GAIN[W.phase] || 1 : W.figGain));
  }

'''
assert "  // ---- 人物著色器" in s
s=s.replace("  // ---- 人物著色器",fx+"  // ---- 人物著色器",1)
assert "X.sun = { atlas: ATL," in s
s=s.replace("X.sun = { atlas: ATL,","X.sun = { decorB, TINTC, atlas: ATL,",1)
open(out+'/js/stage3d_e3_sun.js','w').write(s)
# ---- shop.js ----
h=open(R+'js/stage3d_e3_shop.js').read()
old="const c = SD.art.cnv(DEC_AT[0], DEC_AT[1]), cg = c.getContext('2d'), tex = X.tx(c), mat = mk({ map: tex, alphaTest: 0.5, side: T.DoubleSide });"
assert old in h
new='''const c = SD.art.cnv(DEC_AT[0], DEC_AT[1]), cg = c.getContext('2d'), tex = X.tx(c), SN = X.sun;
    // v1.11：不再走 mk()／lit()（Lambert＋AO＋bounce＋mist＋dither），改成跟人物同一套的不打光著色器：色＝貼圖×(B×uTintC)；B 每片一個常數（頂點屬性 aB）；uTintC 與人物共用同一個 uniform
    if (!SN.TINTC.value) SN.TINTC.value = new T.Color(1, 1, 1);
    const aB = new T.Float32BufferAttribute(new Float32Array(Q.length * 6).fill(1), 1); g.setAttribute('aB', aB);
    const mat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { map: { value: tex }, uTintC: SN.TINTC },
      vertexShader: 'attribute float aB; varying vec2 vUv; varying float vB; void main(){ vUv = uv; vB = aB; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: 'uniform sampler2D map; uniform vec3 uTintC; varying vec2 vUv; varying float vB; void main(){ vec4 c = texture2D( map, vUv ); if ( c.a < 0.5 ) discard; gl_FragColor = vec4( c.rgb * ( vB * uTintC ), 1.0 ); }' });'''
h=h.replace(old,new,1)
old2="m.userData.decor = 1; G0.add(m); SH.decor = { m, Q, a1: Q[0].img };"
assert old2 in h
h=h.replace(old2,"m.userData.decor = 1; G0.add(m); SH.decor = { m, Q, a1: Q[0].img, aB, key: '' };",1)
upd='''  // v1.11：每片的 B。取點＝貼片中心貼地點往屋內推 0.3 格（A4／A7 取立片所在格）；階段、sunTint、figGain、營業狀態一變才重算（11 片，不逐幀算）
  // A5 牌匣：營業中固定 B＝DECOR_UNLIT.A5_open_B（黃昏西牆 lit 三級＝0，公式只有 0.65，字對牌底 2.2:1）；打烊走公式
  const DU = (PRM.figure_light_v2 && PRM.figure_light_v2.decor_unlit) || { A5_open_B: 1.0 };
  function decorFx(W) {
    const d = SH.decor; if (!d || !d.m.parent || !X.sun) return;
    const open = window.SHL.isOpen('hy_smith', window.SHL.state.t), key = [open, W.phase, W.sunTint, W.sunDark, W.figGain].join('|'); if (key === d.key) return; d.key = key;
    d.Q.forEach((q, i) => { let cx = 0, cz = 0; q.P.forEach((p) => { cx += p[0] / 4; cz += p[2] / 4; }); cx += q.N[0] * 0.3; cz += q.N[2] * 0.3; if (q.at) { cx = IN.coords.world_origin[0] + q.at[0]; cz = IN.coords.world_origin[2] + q.at[1]; }
      const B = q.id === 'A5' && open ? DU.A5_open_B : X.sun.decorB(W, cx, cz); for (let k = 0; k < 6; k++) d.aB.setX(i * 6 + k, B); });
    d.aB.needsUpdate = true; X.touch();
  }
'''
h=h.replace("  // A1 輪替：換日時只改那一片的 UV",upd+"  // A1 輪替：換日時只改那一片的 UV",1)
h=h.replace("if (SH.open) { appFig(C.W); decorDay(); }","if (SH.open) { appFig(C.W); decorDay(); decorFx(C.W); }",1)
open(out+'/js/stage3d_e3_shop.js','w').write(h)
# ---- data：plank_dark 槽＋台面頂換槽 ----
t=open(R+'data/stage1/interior-smith-v2.2.json').read()
for part in ('"display_2x3_v1": {','"display_2x2_v1": {'):
    i=t.find(part); j=t.find('"mat": "plank_light"',i); assert 0<j-i<1500
    t=t[:j]+'"mat": "plank_dark"'+t[j+len('"mat": "plank_light"'):]
j=json.loads(t); j['material_slots_new']['plank_dark']={'kind':'palette','colors':['#2e2218','#2e2218','#3a2a1e','#3c2c1e'],'texture':'32×32 程式佔位'}
open(out+'/data/stage1/interior-smith-v2.2.json','w').write(json.dumps(j,ensure_ascii=False))
f=open(R+'data/stage1/furniture-parts.json').read()
i=f.find('"counter_top"'); k=f.find('"mat": "plank_light"',i); assert 0<k-i<300
f=f[:k]+'"mat": "plank_dark"'+f[k+len('"mat": "plank_light"'):]
open(out+'/data/stage1/furniture-parts.json','w').write(f)
p=json.load(open(R+'data/stage1/stage1-params.json')); p['material_slots']['plank_dark']={'kind':'palette','colors':['#2e2218','#2e2218','#3a2a1e','#3c2c1e'],'texture':'32×32 程式佔位（色票＋雜訊＋Bayer 4×4），NearestFilter、Repeat；之後換 AD 貼圖'}
open(out+'/data/stage1/stage1-params.json','w').write(json.dumps(p,ensure_ascii=False))
