/* 《山海錄》v2 前置 2（只有 ?art=3e、44×36 佈局才生效；見 index.html）：太陽 4 時段、陰影 4 條、人變暗（CPU 陰影格表）、人物著色器、夜間主角腳底亮圈。
 * 規格：TA ta-v2.md §10.2–§10.4、light-shadow-spec.md、PR #52 第三輪審查 E3／E8（分支 assets/stage1-ta-2026-12-02，commit f8d88ae）；UIUX uiux.md §9.9。
 * ・太陽：4 時段（黎明 05–08／白天 08–17／黃昏 17–20／夜 20–05）各一個固定向量；白天＝(−0.664, 0.707, 0.242)（E3）。取代舊的隨時辰 SD.sunDir（只在這裡的正交鏡頭）。
 *   換時段：3.0 現實秒，色與強度、uTint 線性插值；影 0–1 s 淡出、1.0 s 換向量＋重畫陰影圖＋重建 CPU 格表、1–2 s 淡入。陰影圖只在換時段（與天候改變）時重畫。
 *   G2 面板、暫停（P）時過場也停：L3._sun.pause()／resume()（G2／P 之後接線）；右鍵選單 0.2× 照現實秒跑。載入、睡覺、跳時間、進場景＝硬切。
 * ・陰影 4 條：R1 門前格與外一格下限 0.85（DataTexture G 通道）、R2 地面影下限 0.70（線性光，影中總亮度＝max(計算值, 0.70×受光值)）、
 *   R3 影長 ≤3 格（光空間深度差×cos 仰角＝地面距離，fade＝1−smoothstep(2.75, 3.0)）、R4 東門門框 1 低解析 px 亮邊 #aea48f、夜裡門縫 #ffb060×0.5。
 * ・人：B＝min(1, max(S×T×uTint, 0.35)×uFigGain)（light-shadow-spec v1.7；uFigGain 乘在 max 外面：黃昏 1.86、其他 1.00，只乘人物；S：腳下格在影裡＝0.70／門前 0.85；T＝lerp(1, tier(lit), TIME.DARK)；uTint：0.71／1.00／0.49／0.14），乘在貼圖上、燈光加色之前；
 *   人物用自己的 ShaderMaterial（不受場景燈、specular＝0）。夜間主角腳下格 S×T＜0.30：腳底亮圈 #b9ac95、半徑 0.7、軟邊、300 ms 淡入出（跟腳影同一批）。
 * 假設：牆面倍率表（每時段 4 組）是 Lambert 的預估結果——這裡照新向量用 three 的 Lambert 實算，不再額外乘倍率（不然會乘兩次）；亮圈強度是調出來的起點值。 */
'use strict';

(function () {
  const L3 = window.SHL_LOCAL3D, X = L3 && L3._x, SD = window.SHL_STAGE3D_DATA, S3 = window.SHL_STAGE3D;
  if (!X || !X.E3 || !SD || !SD.AREA.huiyao.lay44 || !window.SHL_E3_JSON) return;
  const LY = SD.AREA.huiyao.lay44, IN = window.SHL_E3_JSON(SD.AREA.huiyao.lay80 ? 'data/stage1/interior-smith-v2.2.json' : 'data/stage1/gd05-smith-interior.json'), ATL = window.SHL_E3_JSON('data/stage1/atlas/resident_atlas.json');
  const PRM = window.SHL_E3_JSON('data/stage1/stage1-params.json'), FL = PRM.figure_light_v2;   // TA stage1-params v1.2（9232eed）：uFigGain、亮圈 k 與後製前色從這裡讀
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, f) => a + (b - a) * f;
  // ---- 開關／常數（TA §10.2、§10.4；走這張表，不寫死在各處） ----
  const CFG = {
    SUN_PHASES: 4, SUN_FADE_S: 3.0, SUN_SHADOW_DIP_S: 1.0,
    CYCLE_CELLS: (ATL && ATL.cycle_cells) || 2.0, IDLE_SPEED: 0.05, MAX_ANIM_FPS: 12, INSTANCE_MAX: 64, ANIM_CULL_MARGIN_CELLS: 6, SNAP_LOWRES: true, STANDEE_SPECULAR: 0,
    SPEED: { walker: 0.75, patrol: 0.92, alert: 2.2, chase: 5.0, player: 4.55 },   // 格／秒
    FLOOR: 0.35, SHADOW_FLOOR: 0.70, DOOR_FLOOR: 0.85, MAX_REACH: 3.0,
    TIER: { 1: 1.0, 0.5: 0.55, 0: 0.22 }, DARK: { dawn: 0.25, day: 0, dusk: 0.5, night: 1 },
    // 亮圈（params figure_light_v2.night_ring）：k、color＝後製前色（實作參數）從 params 讀；final＝AD 的最終色（只鎖色相）
    RING: { color: parseInt(FL.night_ring.color_prepost.slice(1), 16), final: 0xb9ac95, r: 0.7, fade_ms: 300, on_below: 0.30, k: FL.night_ring.k },
    // TINTC_WARM：黃昏立牌染色（AD 22:26）：人物光色＝lerp(白, 場景光色, TINTC_WARM)；過場隨 3.0 s 插值；輪廓不吃染色
    TINTC_WARM: { dawn: 1.0, day: 1.0, dusk: 0.40, night: 1.0 },
    FIG_GAIN: { dawn: FL.uFigGain.dawn, day: FL.uFigGain.day, dusk: FL.uFigGain.dusk, night: FL.uFigGain.night },   // uFigGain（params figure_light_v2）：B＝min(1, max(S×T×uTint, FLOOR)×uFigGain)；只乘人物 B，不乘燈光加色、輪廓、亮圈；過場與 TINTC_WARM 同步插值
    PC_FADE: { r: [2.0, 2.4], up: 13 },   // 淡出圈 uPcR＝(2.0, 2.4) 單位×45.17／DIV（DIV3＝(30,36) 低解析 px）、圓心在腳上方 +13 低解析 px（DIV3）
  };
  const SUN = {
    dawn: { d: [0.814, 0.5, 0.297], tint: 0.71 }, day: { d: [-0.664, 0.707, 0.242], tint: 1.0 },
    dusk: { d: [-0.814, 0.5, 0.297], tint: 0.49 }, night: { d: [-0.349, 0.848, 0.399], tint: 0.14 },
  };
  Object.values(SUN).forEach((s) => { const l = Math.hypot(...s.d); s.d = s.d.map((v) => v / l); });
  const stats = { redraw: 0, bake: 0, fades: 0, hard: 0, phaseUpd: 0, writes: 0, lastBakeMs: 0 };

  // ---- 地面格（佈局的 60×52 地面，格 = 1 單位；x＝c−22、z＝r−18） ----
  const [OX, OZ] = LY.O || [22, 18];   // v2 大關②：格原點從佈局讀
  const GD = LY.coords.ground, GW = GD.w, GH = GD.d, gx = (x) => Math.floor(x + OX) - GD.c0, gz = (z) => Math.floor(z + OZ) - GD.r0;
  const DOORF = new Uint8Array(GW * GH);
  LY.buildings.forEach((b) => [b.door.cell_front, b.door.cell_front_out].forEach((q) => { if (q) { const i = q[0] - GD.c0, j = q[1] - GD.r0; if (i >= 0 && j >= 0 && i < GW && j < GH) DOORF[j * GW + i] = 1; } }));
  const LIT = new Float32Array(GW * GH);   // 屋外 night_lit（佈局 44×36：'1'＝1.0、'0'＝0）
  LY.night_lit.forEach((row, r) => { for (let c = 0; c < row.length; c++) { const i = c - GD.c0, j = r - GD.r0; if (i >= 0 && j >= 0 && i < GW && j < GH) LIT[j * GW + i] = +row[c] ? 1 : 0; } });
  const ROOM = IN ? { c0: IN.door.cell_grid[0] - IN.door.cell_local[0], r0: IN.door.cell_grid[1] - IN.door.cell_local[1], w: IN.grid[0].length, h: IN.grid.length } : { c0: 31, r0: 21, w: 5, h: 4 };   // 鐵鋪室內（lit_map；v1 5×4、v2 12×10）

  // 施影者高度場（佈局的牆、窯堆、台地；家具與人不投影）
  function heightAt(W, x, z) {
    let h = X.hAt(W, x, z);
    LY.buildings.forEach((b) => { if (x >= b.world_min[0] && x <= b.world_max[0] && z >= b.world_min[1] && z <= b.world_max[1]) h = Math.max(h, (b.base_y || 0) + b.wall_h); });
    LY.props.forEach((p) => { if (!/^kiln/.test(p.id)) return; const f = p.footprint, x0 = f.c0 - OX, z0 = f.r0 - OZ; if (x >= x0 && x <= x0 + f.w && z >= z0 && z <= z0 + f.d) h = Math.max(h, p.height); });
    return h;
  }
  // CPU 陰影格表：每格 1（受光）或下限（影內 0.70、門前 0.85）。只在換時段、天候、建場景時重建。
  // 做法：從正上方把地面（W.grounds）畫進 60×52（1 px＝1 格、像素中心＝格心），影開／關各畫一次讀回，暗了 >5%＝在影裡——跟陰影圖同源（P6 一致率）。
  //   假設／偏差：TA §10.3 原案是用佈局高度場自己算（bake()，留作沒有 WebGL2 讀回時的退路）；實測高度場對陰影圖只有 81–88% 一致（屋頂出簷、柱、樹也投影、R3 淡出），所以改成讀回。
  let PRB = null;
  function gpuBake(W) {
    const T = X.T(), R = S3.renderer(); if (!R || !W.grounds || !W.cam || !W.cam.isOrthographicCamera) return null;
    const t0 = performance.now(), PW = 800, PH = 520, x0 = GD.c0 - OX, z0 = GD.r0 - OZ;
    if (!PRB) { PRB = { rt: new T.WebGLRenderTarget(PW, PH), a: new Uint8Array(PW * PH * 4), b: new Uint8Array(PW * PH * 4) }; PRB.rt.texture.generateMipmaps = false; }
    // 探測鏡頭＝主鏡頭的複本（同一個斜 45° 正交方向），拉遠到看得到整片地面；只畫第 4 層（地面＋台地頂面、太陽、天光）
    const c = W.A.cam, p = c.pitch * Math.PI / 180, yw = c.yaw || 0, cx = x0 + GW / 2, cz = z0 + GH / 2, hw = Math.max(44, GW * 0.73), hh = hw * PH / PW, cam = new T.OrthographicCamera(-hw, hw, hh, -hh, 1, 300);   // 跟主鏡頭同一個方向（camAt）
    cam.position.set(cx + Math.sin(yw) * Math.cos(p) * 120, Math.sin(p) * 120, cz + Math.cos(yw) * Math.cos(p) * 120); cam.lookAt(cx, 0, cz); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if (R.shadowMap.needsUpdate) { R.setRenderTarget(PRB.rt); R.render(W.scene, W.cam); }   // 陰影圖先用主鏡頭（第 0 層）重畫：three 照「這次 render 的鏡頭」的層挑施影者
    W.grounds.concat([W.sun, W.hemi]).forEach((o) => o.layers.enable(4)); cam.layers.set(4);
    const u = U().uShK.value, k0 = u.x, fog = W.scene.fog, fn = [fog.near, fog.far]; fog.near = 1e5; fog.far = 1e6;   // 霧推遠（不能拿掉：著色器編進了霧）
    const shot = (k, buf) => { u.x = k; R.setRenderTarget(PRB.rt); R.render(W.scene, cam); R.readRenderTargetPixels(PRB.rt, 0, 0, PW, PH, buf); };
    shot(1, PRB.a); shot(0, PRB.b); u.x = k0; fog.near = fn[0]; fog.far = fn[1]; R.setRenderTarget(null);
    const G = new Float32Array(GW * GH), L = (b, o) => 0.2126 * b[o] + 0.7152 * b[o + 1] + 0.0722 * b[o + 2], v = new T.Vector3();
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const x = x0 + i + 0.5, z = z0 + j + 0.5; v.set(x, X.hAt(W, x, z), z).project(cam);
      const px = Math.floor((v.x + 1) / 2 * PW), py = Math.floor((v.y + 1) / 2 * PH); let sh = false;
      if (px >= 1 && py >= 1 && px < PW - 1 && py < PH - 1) { let a = 0, b = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const o = ((py + dy) * PW + px + dx) * 4; a += L(PRB.a, o); b += L(PRB.b, o); } sh = b > 36 && a / b < 0.95; }   // 格心 3×3 平均（陰影邊的 2×2 錯開取樣）
      G[j * GW + i] = sh ? (DOORF[j * GW + i] ? CFG.DOOR_FLOOR : CFG.SHADOW_FLOOR) : 1;
    }
    W.shGrid = G; stats.bake++; stats.lastBakeMs = performance.now() - t0;
    return G;
  }
  function bake(W, dir) {
    const t0 = performance.now(), G = new Float32Array(GW * GH), hl = Math.hypot(dir[0], dir[2]) || 1, hx = dir[0] / hl, hz = dir[2] / hl, sl = dir[1] / hl;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const x = GD.c0 + i - OX + 0.5, z = GD.r0 + j - OZ + 0.5, y0 = X.hAt(W, x, z);
      let sh = false;
      for (let s = 0.1; s <= CFG.MAX_REACH && !sh; s += 0.1) if (heightAt(W, x + hx * s, z + hz * s) > y0 + s * sl + 0.02) sh = true;
      G[j * GW + i] = sh ? (DOORF[j * GW + i] ? CFG.DOOR_FLOOR : CFG.SHADOW_FLOOR) : 1;
    }
    W.shGrid = G; stats.bake++; stats.lastBakeMs = performance.now() - t0;
    return G;
  }
  const cellV = (A, i, j) => A[clamp(j, 0, GH - 1) * GW + clamp(i, 0, GW - 1)];
  function bil(A, x, z) {   // 雙線性（格心），人走過影邊在 1 格內漸變
    const u = x + OX - GD.c0 - 0.5, v = z + OZ - GD.r0 - 0.5, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
    return lerp(lerp(cellV(A, i, j), cellV(A, i + 1, j), fu), lerp(cellV(A, i, j + 1), cellV(A, i + 1, j + 1), fu), fv);
  }
  function litAt(W, x, z) {
    const c = Math.floor(x + OX), r = Math.floor(z + OZ), i = c - ROOM.c0, j = r - ROOM.r0;
    if (IN && i >= 0 && j >= 0 && i < ROOM.w && j < ROOM.h && W.shell && z < W.shell.zF) return IN.lit_map[roomTable(W)][j][i];
    return cellV(LIT, c - GD.c0, r - GD.r0);
  }
  // 室內 lit 表：打烊照遊戲的營業時辰（44×36 佈局的 A.shut 沒列鐵鋪）
  function roomTable(W) { const G = window.SHL, sh = G && G.isOpen && G.state ? !G.isOpen('hy_smith', G.state.t) : W.shut && W.shut.hy_smith; return W.phase === 'night' ? (sh ? 'night_closed' : 'dusk') : W.phase === 'dusk' ? 'dusk' : W.phase === 'dawn' ? 'dusk' : 'day'; }
  // 人：S、T、B（B＝min(1, max(S×T×uTint, 0.35)×uFigGain)）與燈光加色（照 LIT_Q 的三級量化，在腳底 0.8 高取一次）
  function figFx(W, x, z, out) {
    const S = W.shGrid ? bil(W.shGrid, x, z) : 1, lit = litAt(W, x, z), dk = W.sunDark === undefined ? CFG.DARK[W.phase] || 0 : W.sunDark;
    const T = lerp(1, CFG.TIER[lit] !== undefined ? CFG.TIER[lit] : CFG.TIER[0], dk), B = Math.min(1, Math.max(S * T * (W.sunTint || 1), CFG.FLOOR) * (W.figGain === undefined ? CFG.FIG_GAIN[W.phase] || 1 : W.figGain));
    let r = 0, g = 0, b = 0;
    const F = W.lampF, lk = W.lk || [0, 0, 0], fk = W.fk === undefined ? 1 : W.fk;
    if (F) {
      const Gd = W.A.ground, i = clamp(Math.floor((x - Gd.x0) * 4), 0, W.lampWH[0] - 1), j = clamp(Math.floor((z - Gd.z0) * 4), 0, W.lampWH[1] - 1), o = (j * W.lampWH[0] + i) * 4, k = lk[0], f = F[o + 3] * lk[1] * fk;
      r = F[o] * k + f; g = F[o + 1] * k + f * 0.46; b = F[o + 2] * k + f * 0.16;
      const q = Math.max(r, g, b), t = q > 0 ? ((q >= 0.35) + (q >= 0.9)) * 0.55 / q : 0; r *= t; g *= t; b *= t;
    }
    out[0] = B; out[4] = r; out[5] = g; out[6] = b; out[7] = S * T;
    return out;
  }

  // v1.11 2D 裝飾貼片（鐵鋪 A1/A2/A4/A5/A6/A7）：不吃場景光與陰影，每片一個常數 B（同人物公式 B＝min(1, max(S×T×uTint, FLOOR)×uFigGain)，S 固定 1）
  function decorB(W, x, z) {
    const lit = litAt(W, x, z), dk = W.sunDark === undefined ? CFG.DARK[W.phase] || 0 : W.sunDark;
    const T = lerp(1, CFG.TIER[lit] !== undefined ? CFG.TIER[lit] : CFG.TIER[0], dk);
    return Math.min(1, Math.max(T * (W.sunTint || 1), CFG.FLOOR) * (W.figGain === undefined ? CFG.FIG_GAIN[W.phase] || 1 : W.figGain));
  }

  // ---- 人物著色器（一批：InstancedMesh；主角：一般 mesh、同一段著色） ----
  const FIG_V = 'attribute vec4 uvR; attribute vec4 fx; attribute vec3 fxa; varying vec2 vUv; varying vec4 vFx; varying vec3 vAdd;\n' +
    '#ifndef USE_INSTANCING\n uniform vec4 uUvR; uniform vec4 uFx; uniform vec3 uFxa;\n#endif\n' +
    'void main(){\n#ifdef USE_INSTANCING\n vUv = uvR.xy + uv * uvR.zw; vFx = fx; vAdd = fxa; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 );\n' +
    '#else\n vUv = uUvR.xy + uv * uUvR.zw; vFx = uFx; vAdd = uFxa; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );\n#endif\n}';
  // vFx＝(B, alpha, hl, sil)；hl／sil 先保留（hover 描邊另一個工作階段做）。alpha＜1：4×4 網點淡出（跟房子淡出同一種）
  const FIG_F = 'uniform sampler2D map; uniform vec3 uTintC; varying vec2 vUv; varying vec4 vFx; varying vec3 vAdd;\n' +
    'void main(){ vec4 c = texture2D( map, vUv ); if ( c.a < 0.5 ) discard;\n' +
    ' if ( vFx.y < 1.0 ) { vec2 c1 = mod( floor( gl_FragCoord.xy ), 2.0 ), c2 = mod( floor( gl_FragCoord.xy * 0.5 ), 2.0 ); float b4 = ( 4.0 * ( c1.x * 2.0 + c1.y * 3.0 - 4.0 * c1.x * c1.y ) + ( c2.x * 2.0 + c2.y * 3.0 - 4.0 * c2.x * c2.y ) + 0.5 ) / 16.0; if ( vFx.y < b4 ) discard; }\n' +
    ' gl_FragColor = vec4( c.rgb * ( vFx.x * uTintC + vAdd ), 1.0 ); }';
  const TINTC = { value: null };
  // cell／atlas：主角——畫進人那一批的圖集（cell(canvas)＝那一塊的 uv），不再每一幀一張貼圖；material.map 照舊讀寫（setFig 比對用）
  function figMat(map, inst, cell, atlas) {
    const T = X.T(); if (!TINTC.value) TINTC.value = new T.Color(1, 1, 1);
    const u = { map: { value: atlas || map }, uTintC: TINTC };
    if (!inst) Object.assign(u, { uUvR: { value: new T.Vector4(0, 0, 1, 1) }, uFx: { value: new T.Vector4(1, 1, 0, 0) }, uFxa: { value: new T.Vector3() } });
    const m = new T.ShaderMaterial({ vertexShader: FIG_V, fragmentShader: FIG_F, uniforms: u, side: T.DoubleSide });
    let cur = map; const setUv = () => { if (cell && cur) u.uUvR.value.fromArray(cell(cur.image)); };
    Object.defineProperty(m, 'map', { get: () => cur, set: (v) => { cur = v; if (cell) setUv(); else u.map.value = v; } });
    setUv(); m.userData.reUv = setUv;
    m.userData.fig = 1; m.userData.uCutOn = { value: 0 };
    return m;
  }
  // 主角被房子擋住時的淡色剪影（同一塊 uv、比擋在前面的東西還深的地方才畫、平塗 #f0e2c0 ×0.6）
  function ghostMat(fm) {
    const T = X.T(), u = fm.uniforms;
    const m = new T.ShaderMaterial({ vertexShader: FIG_V, fragmentShader: 'uniform sampler2D map; varying vec2 vUv; varying vec4 vFx; varying vec3 vAdd; uniform vec3 uGc; void main(){ if ( texture2D( map, vUv ).a < 0.3 ) discard; gl_FragColor = vec4( uGc, 0.6 ); }',
      uniforms: { map: u.map, uUvR: u.uUvR, uFx: u.uFx, uFxa: u.uFxa, uTintC: TINTC, uGc: { value: new T.Color(0xf0e2c0) } }, transparent: true, depthWrite: false, depthFunc: T.GreaterDepth, side: T.DoubleSide });
    Object.defineProperty(m, 'map', { get: () => fm.map, set: () => {} }); m.color = m.uniforms.uGc.value;   // applyMood 照舊 ghost.material.color.setHex（夜裡偏藍）
    return m;
  }
  // 腳影＋主角亮圈一批：預乘 alpha 混合（ONE, ONE_MINUS_SRC_ALPHA）——影＝(0, a) 壓暗、亮圈＝(色, 0) 加光；一個 call
  function blobMat(W) {
    const T = X.T();
    const m = new T.ShaderMaterial({
      vertexShader: 'attribute vec4 rg; varying vec2 vUv; varying vec4 vRg; void main(){ vUv = uv; vRg = rg; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 ); }',
      fragmentShader: 'uniform sampler2D map; varying vec2 vUv; varying vec4 vRg; void main(){ float d = length( vUv - 0.5 ) * 2.0;\n' +
        ' if ( vRg.w < 0.0 ) { float k = 1.0 - smoothstep( 0.55, 1.0, d ); gl_FragColor = vec4( vRg.rgb * k, 0.0 ); }\n' +   // 軟邊：中心平、往外 0.55–1.0 平滑降到 0，沒有硬邊
        ' else gl_FragColor = vec4( 0.0, 0.0, 0.0, texture2D( map, vUv ).a * vRg.w ); }',
      uniforms: { map: { value: W.blobMat.map } }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    });
    return m;
  }
  const FX = new Float32Array(8);
  // 每幀（js/ui_local3d.js shade() 寫完腳影後）：每個腳影一組 rg；主角夜裡站暗格再加一圈亮圈。回傳實例數
  function blobs(W, bm, n, figs) {
    let a = bm.geometry.getAttribute('rg');
    if (!a) { const T = X.T(); a = new T.InstancedBufferAttribute(new Float32Array(bm.instanceMatrix.count * 4), 4); a.setUsage(T.DynamicDrawUsage); bm.geometry.setAttribute('rg', a); }
    const op = W.blobMat.opacity; for (let i = 0; i < n; i++) a.setXYZW(i, 0, 0, 0, op);
    const pc = W.pc, now = performance.now(), dt = clamp((now - (W.ringT || now)) / 1000, 0, 0.1); W.ringT = now;
    const want = pc.visible && W.phase === 'night' && !W.flat && figFx(W, pc.position.x, pc.position.z, FX)[7] < CFG.RING.on_below ? 1 : 0;
    W.ringK = clamp((W.ringK || 0) + (want ? 1 : -1) * dt * 1000 / CFG.RING.fade_ms, 0, 1);
    if (!S3.fx) W.ringK = want;
    if (W.ringK > 0 && n < bm.instanceMatrix.count) {
      const T = X.T(), o = W._ro || (W._ro = new T.Object3D()), q = X.snap(W.A, pc.position.x, pc.position.z, 0.5), c = new T.Color(CFG.RING.color).multiplyScalar(CFG.RING.k * W.ringK), d = CFG.RING.r * 2;
      o.position.set(q[0], pc.position.y + 0.015, q[1]); o.rotation.set(-Math.PI / 2, 0, 0); o.scale.set(d, d, 1); o.updateMatrix(); bm.setMatrixAt(n, o.matrix);
      a.setXYZW(n, c.r, c.g, c.b, -1); n++;
    }
    a.needsUpdate = true; a.updateRange.count = n * 4;
    return n;
  }
  const busyRing = (W) => W.ringK > 0 && W.ringK < 1;

  // ---- 太陽 4 時段與過場 ----
  const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  function floors(W) {   // 地面（法向朝上）影中下限換成直射光的倍數：hemi＋s×sun ≥ 下限×(hemi＋sun)
    const h = lum(W.hemi.color) * W.hemi.intensity, s = lum(W.sun.color) * W.sun.intensity * Math.max(0.01, W.sunDir[1]);
    const f = (k) => clamp((k * (h + s) - h) / s, 0, 1);
    return [f(CFG.SHADOW_FLOOR), f(CFG.DOOR_FLOOR)];
  }
  function grab(W) {
    return { sc: W.sun.color.clone(), si: W.sun.intensity, hc: W.hemi.color.clone(), hg: W.hemi.groundColor.clone(), hi: W.hemi.intensity, fog: W.scene.fog.color.clone(),
      lk: W.lk.slice(), bo: W.bounce.clone(), rim: W.rim.clone(), mist: W.mist.slice(), blob: W.blobMat.opacity, back: W.backMat.color.clone(),
      post: { bloom: W.post.bloom, th: W.post.th, lift: W.post.lift.slice(), gain: W.post.gain.slice(), sat: W.post.sat },
      win: W.winMats.map((m) => m.emissiveIntensity), lamp: W.lampMats.map((m) => m.emissiveIntensity), warm: W.tintWarm === undefined ? CFG.TINTC_WARM[W.phase] : W.tintWarm, gain: W.figGain === undefined ? CFG.FIG_GAIN[W.phase] : W.figGain, tint: W.sunTint === undefined ? SUN[W.phase].tint : W.sunTint, dark: W.sunDark === undefined ? CFG.DARK[W.phase] : W.sunDark, dir: W.sunDir.slice(), wx: W.mood && W.mood[1] };
  }
  function put(W, a, b, f) {
    W.sun.color.copy(a.sc).lerp(b.sc, f); W.sun.intensity = lerp(a.si, b.si, f); W.hemi.color.copy(a.hc).lerp(b.hc, f); W.hemi.groundColor.copy(a.hg).lerp(b.hg, f); W.hemi.intensity = lerp(a.hi, b.hi, f);
    W.scene.fog.color.copy(a.fog).lerp(b.fog, f); W.scene.background = W.scene.fog.color; W.post.clear = W.scene.fog.color.getHex();
    W.lk = a.lk.map((v, i) => lerp(v, b.lk[i], f)); W.bounce = a.bo.clone().lerp(b.bo, f); W.rim = a.rim.clone().lerp(b.rim, f); W.mist = a.mist.map((v, i) => lerp(v, b.mist[i], f));
    W.blobMat.opacity = lerp(a.blob, b.blob, f); W.backMat.color.copy(a.back).lerp(b.back, f);
    Object.assign(W.post, { bloom: lerp(a.post.bloom, b.post.bloom, f), th: lerp(a.post.th, b.post.th, f), lift: a.post.lift.map((v, i) => lerp(v, b.post.lift[i], f)), gain: a.post.gain.map((v, i) => lerp(v, b.post.gain[i], f)), sat: lerp(a.post.sat, b.post.sat, f) });
    W.winMats.forEach((m, i) => (m.emissiveIntensity = lerp(a.win[i] || 0, b.win[i] || 0, f))); W.lampMats.forEach((m, i) => (m.emissiveIntensity = lerp(a.lamp[i] || 0, b.lamp[i] || 0, f)));
    W.sunTint = lerp(a.tint, b.tint, f); W.sunDark = lerp(a.dark, b.dark, f); W.tintWarm = lerp(a.warm, b.warm, f); W.figGain = lerp(a.gain, b.gain, f); tintC(W);
  }
  function tintC(W) {   // 人的光色：太陽＋天光的色（亮度正規化成 1），換時段時跟著插值
    const T = X.T(), c = W.sun.color.clone().multiplyScalar(W.sun.intensity).add(W.hemi.color.clone().multiplyScalar(W.hemi.intensity)), l = lum(c) || 1;
    if (!TINTC.value) TINTC.value = new T.Color(1, 1, 1);
    const w = W.tintWarm === undefined ? CFG.TINTC_WARM[W.phase] || 1 : W.tintWarm;
    TINTC.value.copy(c.multiplyScalar(1 / l)); TINTC.value.setRGB(lerp(1, TINTC.value.r, w), lerp(1, TINTC.value.g, w), lerp(1, TINTC.value.b, w));   // uTintC_fig＝lerp((1,1,1), uTintC_scene, TINTC_WARM)
    W.tintScene = c.toArray(); W.tintFig = TINTC.value.toArray();
  }
  function aim(W, dir) {   // 換主光向量：位置、R3 的深度換算、陰影圖重畫一次、CPU 格表重建
    W.sunDir = dir.slice(); W.sun.position.set(W.sunAt[0] + dir[0] * (W.sunDist || 50), dir[1] * (W.sunDist || 50), W.sunAt[1] + dir[2] * (W.sunDist || 50));
    const c = W.sun.shadow.camera, U = W.shU; if (U) U.value.y = (c.far - c.near) * Math.sqrt(1 - dir[1] * dir[1]);
    S3.shadowNow(); stats.redraw++; W.shRedraw = (W.shRedraw || 0) + 1;
    if (FADE && FADE.W === W) W.bakeDue = dir; else if (!gpuBake(W)) bake(W, dir);   // 過場中：格表下一幀再烘（陰影圖重畫那一幀不再加探測）
  }
  let FADE = null, PAUSE = false, LAST = 0, LASTSWAP = null;
  // applyMood（js/ui_local3d.js）的頭尾：pre＝套之前的樣子（沒有＝第一次）
  function after(W, pre, hard) {
    const ph = W.phase, sd = SUN[ph] || SUN.day, tgt = sd.d;
    W.sunTint = sd.tint; W.sunDark = CFG.DARK[ph] || 0; W.tintWarm = CFG.TINTC_WARM[ph]; W.figGain = CFG.FIG_GAIN[ph]; tintC(W);
    if (!W.shU) W.shU = U().uShK;
    if (pre && FADE && FADE.W === W) { if (FADE.b.dir.join() === tgt.join() && !hard) { const to = grab(W); FADE.b = Object.assign(to, { dir: tgt }); put(W, FADE.a, FADE.b, clamp(FADE.t / CFG.SUN_FADE_S, 0, 1)); const d = FADE.swapped ? tgt : FADE.a.dir; W.sunDir = d.slice(); W.sun.position.set(W.sunAt[0] + d[0] * (W.sunDist || 50), d[1] * (W.sunDist || 50), W.sunAt[1] + d[2] * (W.sunDist || 50)); fl(W); return; } }   // 過場中又 emit：同一個目標＝接著跑；換了目標＝從現在的樣子重新開始
    const same = pre && pre.dir.join() === tgt.join(), wxc = pre && pre.wx !== W.mood[1];
    if (!pre || hard || !S3.fx || CFG.SUN_FADE_S <= 0 || same) {   // 硬切（或同一時段：只有天候變了才重畫一次）
      if (FADE && FADE.W === W) FADE = null;
      W.shU.value.x = 1;
      if (!pre || !same || wxc || !W.shGrid) { aim(W, tgt); if (pre && !same) stats.hard++; }
      fl(W); return;
    }
    const to = grab(W); to.dir = tgt;
    FADE = { W, a: pre, b: to, t: 0, swapped: false }; stats.fades++;
    W.sunDir = pre.dir.slice(); put(W, pre, to, 0); W.sun.position.set(W.sunAt[0] + pre.dir[0] * (W.sunDist || 50), pre.dir[1] * (W.sunDist || 50), W.sunAt[1] + pre.dir[2] * (W.sunDist || 50));
    LAST = performance.now(); fl(W); X.touch();
  }
  function fl(W) { const f = floors(W); W.shU.value.z = f[0]; W.shU.value.w = f[1]; }
  function frame(now) {
    const C = X.cur(), F = FADE, W = C && C.W;
    const dt = clamp((now - (LAST || now)) / 1000, 0, 0.1); LAST = now;
    if (W && busyRing(W)) X.touch();
    if (W && W.bakeDue && !(F && F.W === W && F.t < CFG.SUN_SHADOW_DIP_S + 0.0001 && !F.swapped)) { const d = W.bakeDue; W.bakeDue = null; if (!gpuBake(W)) bake(W, d); }
    if (!F || !W || F.W !== W) return false;
    if (PAUSE) return false;
    F.t += dt;
    const D = CFG.SUN_SHADOW_DIP_S, t = F.t;
    put(F.W, F.a, F.b, clamp(t / CFG.SUN_FADE_S, 0, 1));
    if (t >= D && !F.swapped) { F.swapped = true; F.swapT = t; aim(W, F.b.dir); }
    W.shU.value.x = t < D ? 1 - t / D : clamp((t - D) / D, 0, 1);
    fl(W);
    if (t >= CFG.SUN_FADE_S) { LASTSWAP = F.swapT; FADE = null; W.shU.value.x = 1; put(W, F.a, F.b, 1); }
    return true;
  }
  X.onFrame.push(frame);
  function U() { return X.U(); }

  // ---- R1–R3：陰影取樣換成自己的（js/ui_local3d.js lit() 在 ?art=3e 時把 shadowmap_pars_fragment 換成這一段） ----
  // uShK＝(影強度 0–1〔過場淡出入〕, 深度→地面距離的倍數〔(far−near)×cos 仰角〕, R2 下限, R1 門前下限)；兩個下限已換成「直射光的倍數」（floors()）
  const OLD_SH = 'vec2 shq = mod( floor( gl_FragCoord.xy ), 2.0 ); shadow = texture2DCompare( shadowMap, shadowCoord.xy + ( shq - 0.5 ) * ( 1.5 / shadowMapSize ), shadowCoord.z );';
  const NEW_SH = 'vec2 shq = mod( floor( gl_FragCoord.xy ), 2.0 ); float shD = unpackRGBAToDepth( texture2D( shadowMap, shadowCoord.xy + ( shq - 0.5 ) * ( 1.5 / shadowMapSize ) ) ); shadow = shlShadow( step( shadowCoord.z, shD ), shadowCoord.z - shD );';
  const SH_FN = 'uniform vec4 uShK; uniform sampler2D uShG; uniform vec4 uShGR;\n' +
    'float shlShadow( float s, float dd ) {\n' +
    ' float run = max( dd, 0.0 ) * uShK.y; s = 1.0 - ( 1.0 - s ) * ( 1.0 - smoothstep( 2.75, 3.0, run ) * step( 0.001, uShK.y ) ) * uShK.x;\n' +
    ' if ( s < 0.999 && vN3.y > 0.5 * length( vN3 ) ) { float g = texture2D( uShG, ( vW3.xz - uShGR.xy ) * uShGR.zw ).g; s = max( s, g > 0.5 ? uShK.w : uShK.z ); }\n' +
    ' return s; }\n';
  let PARS = null;
  X.shPars = () => {
    if (PARS) return PARS;
    const c = X.T().ShaderChunk.shadowmap_pars_fragment;
    if (c.indexOf(OLD_SH) < 0) { console.warn('[v2 前置 2] 陰影取樣那一行對不上，陰影規則 R1–R3 沒套'); return (PARS = c); }
    return (PARS = SH_FN + c.replace(OLD_SH, NEW_SH));
  };
  // R1 門前格：G＝255（最近取樣，地面格 60×52）
  function doorTex(W) {
    const T = X.T(), d = new Uint8Array(GW * GH * 4); for (let i = 0; i < GW * GH; i++) d[i * 4 + 1] = DOORF[i] ? 255 : 0;
    const t = new T.DataTexture(d, GW, GH); t.magFilter = t.minFilter = T.NearestFilter; t.needsUpdate = true;
    const u = U(); if (u.uShG.value && u.uShG.value.isDataTexture && u.uShG.value.image.width === GW) u.uShG.value.dispose(); u.uShG.value = t; u.uShGR.value.set(GD.c0 - OX, GD.r0 - OZ, 1 / GW, 1 / GH);   // 換區重造：舊的那張先收（v2 大關②：uShGR 這句原本被併進註解、沒執行，補回）
  }

  // ---- R4：6 棟東門的門框亮邊（1 低解析 px #aea48f）、夜裡門縫 #ffb060×0.5 ----
  function eastDoors(W) {
    const T = X.T(), ids = PRM.shadow_rules.R4_east_door.applies_to, px = 1 / X.PLh(W.A.cam), hk = W.htK || 1;
    const eg = [], sg = [];
    const box = (L, x, y, z, w, h, d) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); L.push(g); };
    LY.buildings.filter((b) => ids.includes(b.id)).forEach((b) => {
      const B = W.A.blds[b.id], xf = b.world_max[0] - X.INSET + 0.012, zc = b.door.world_center[1], dw = b.door.clear_width, dh = (B.dwh ? B.dwh[1] : b.door.height / hk) * hk, y0 = X.hAt(W, xf + 0.3, zc) + (B.base || 0) * hk;
      [-1, 1].forEach((s) => box(eg, xf, y0 + dh / 2, zc + s * (dw / 2 + px / 2), 0.02, dh, px));
      box(eg, xf, y0 + dh + px / 2, zc, 0.02, px, dw + 2 * px);
      box(sg, xf + 0.004, y0 + dh / 2, zc, 0.02, dh - 0.1, px);
    });
    const merge = (L) => { if (!L.length) return null; const p = [], n = []; L.forEach((g) => { const q = g.toNonIndexed(); p.push(...q.attributes.position.array); n.push(...q.attributes.normal.array); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return g; };
    const edge = new T.Mesh(merge(eg), new T.MeshBasicMaterial({ color: 0xaea48f, fog: false })), slit = new T.Mesh(merge(sg), new T.MeshBasicMaterial({ color: new T.Color(0xffb060).multiplyScalar(0.5), fog: false }));
    [edge, slit].forEach((m) => { m.castShadow = false; m.receiveShadow = false; m.userData.o3ov = 1; W.scene.add(m); });
    W.eastDoor = { edge, slit };
  }

  // ---- 人物圖集（TA f8d88ae atlas/resident_atlas：256×128、格 18×26、padding 1、腳點 (8,24)）：畫進人那一批的圖集右下角（768, 384） ----
  const TA0 = [768, 384], CELL = {}; let TAIMG = null;
  if (ATL) ATL.cells.forEach((c) => (CELL[c.name] = c));
  function ta(F) {
    F.taRows = TA0[1] / 32;
    const put = () => { F.cv.getContext('2d').drawImage(TAIMG, TA0[0], TA0[1]); F.t.needsUpdate = true; F.ta = 1; X.touch(); };
    if (TAIMG && TAIMG.complete && TAIMG.naturalWidth) { put(); return; }
    TAIMG = TAIMG || new Image(); TAIMG.addEventListener('load', put); if (!TAIMG.src) TAIMG.src = 'data/stage1/atlas/resident_atlas_rgba.png';
  }
  function taUV(F, name) { const s = CELL[name].sprite; return [(TA0[0] + s[0]) / F.AW, 1 - (TA0[1] + s[1] + s[3]) / F.AH, s[2] / F.AW, s[3] / F.AH]; }
  // direction_map：南→down、東→down_flip、西→up、北→up_flip（X.dirOf：0 南、1 西、2 東、3 北）
  const VIEW = [['f', false], ['k', false], ['f', true], ['k', true]], WO = (ATL && ATL.walk_order) || ['w1', 'w2', 'w3', 'w4'];
  function frameOf(st, L, ms) {   // 這一段走過的距離 → 4 幀循環的第幾幀（站著＝−1）
    if (L.k !== 'walk' || !(L.t1 > L.t0)) return -1;
    const d = (ms - st.t0 - L.t0) / (L.t1 - L.t0) * L.P.len, sp = L.P.len / ((L.t1 - L.t0) / 1000);
    return sp < CFG.IDLE_SPEED ? -1 : Math.floor(d / CFG.CYCLE_CELLS * 4) % 4;
  }
  function walkFrame(W, m, st, L, ms, dir) {
    if (offscreen(W, m)) return;   // 畫面外：位置照算（模擬），相位與圖不更新
    const f = frameOf(st, L, ms); stats.phaseUpd++;
    if (st.anon && W.figI && W.figI.ta) { const v = VIEW[dir] || VIEW[0]; m.userData.taCell = ['resA', 'resB'][st.seed % 2] + '_' + v[0] + '_' + (f < 0 ? 'stand' : WO[f]) + (v[1] ? '_flip' : ''); return; }
    m.userData.taCell = null; X.setFig(m, dir, f < 0 ? 0 : [1, 0, 2, 0][f], W.phase === 'night', m.userData.v);
  }
  function offscreen(W, m) {
    if (!W.cam || !W.h) return false;
    const p = X.scr(W, m.position.x, m.position.y, m.position.z), M = CFG.ANIM_CULL_MARGIN_CELLS * X.PLh(W.A.cam) * 3;
    return p[0] < -M || p[0] > X.VW + M || p[1] < -M || p[1] > W.h + M + 72;
  }
  // 走路的幀：身子上下晃 1 低解析 px 畫在圖裡（另存一張往上挪 k px 的圖），quad 不動（TA P11）
  const BOB = new Map();
  function bobbed(c, k) {
    if (!k) return c; let o = BOB.get(c);
    if (!o) { o = SD.art.cnv(c.width, c.height); o.getContext('2d').drawImage(c, 0, -k); BOB.set(c, o); }
    return o;
  }

  // ---- E6：室內 lit 三級表（gd05 lit_map：day／dusk／night_closed），烘成 7×6 RGBA8 DataTexture（室內 5×4＋外圍 1 格照邊複製；R＝lit 0/128/255） ----
  const RL = { uLit: { value: null }, uLitR: { value: null }, uLitK: { value: 0 }, key: '' };
  const LITK = { night: 1.0, dusk: 0.8, dawn: 0.5, day: 0.3 };   // 假設：各時段爐火／油燈加光的強度（lit 表只給級數）
  function roomLit(W) {
    const T = X.T();
    const TW = ROOM.w + 2, TH = ROOM.h + 2;   // v2 大關②：室內格數從 JSON 讀（v1 5×4→7×6、v2 12×10→14×12）
    if (!RL.uLit.value) { const t = new T.DataTexture(new Uint8Array(TW * TH * 4), TW, TH); t.magFilter = t.minFilter = T.LinearFilter; RL.uLit.value = t; const o = IN.coords.world_origin; RL.uLitR.value = new T.Vector4(o[0] - 1, o[2] - 1, 1 / TW, 1 / TH); }
    RL.key = ''; litUpd(W); return { uLit: RL.uLit, uLitR: RL.uLitR, uLitK: RL.uLitK };
  }
  function litUpd(W) {
    const tb = roomTable(W), key = tb + W.phase; if (!RL.uLit.value || key === RL.key) return; RL.key = key; const t0 = performance.now();
    const L = IN.lit_map[tb], d = RL.uLit.value.image.data;
    const TW = ROOM.w + 2, TH = ROOM.h + 2; for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) { const v = L[clamp(j - 1, 0, ROOM.h - 1)][clamp(i - 1, 0, ROOM.w - 1)]; d[(j * TW + i) * 4] = Math.round(v * 255); d[(j * TW + i) * 4 + 3] = 255; }
    RL.uLit.value.needsUpdate = true; RL.uLitK.value = LITK[W.phase] || 0.3;
    (stats.litMs || (stats.litMs = [])).push([tb, W.phase, performance.now() - t0]);   // layout80：量 uLit 烘圖時間（建場景、換時段、打烊各一筆）
  }
  X.onLayout.push((C) => { if (C.W.shell) litUpd(C.W); });

  X.onBuild.push((W) => { if (W.A.lay44 && W.A.cam.ortho) { eastDoors(W); doorTex(W); } });
  X.onLayout.push((C) => { const E = C.W.eastDoor; if (E) E.slit.visible = C.W.phase === 'night'; });
  X.sun = { decorB, TINTC, atlas: ATL, heightAt, ghostMat, roomLit, ta, taUV, walkFrame, offscreen, bobbed, CFG, SUN, dir: (ph) => (SUN[ph] || SUN.day).d.slice(), grab, after, figMat, blobMat, blobs, figFx, bake, stats, shadeOf: (W, x, z) => figFx(W, x, z, new Float32Array(8)), busy: () => !!FADE };
  L3._sun = {
    CFG, SUN, stats,
    pause: () => { PAUSE = true; }, resume: () => { PAUSE = false; LAST = performance.now(); },   // G2 面板、暫停（P）之後接線
    state: () => { const C = X.cur(), W = C && C.W; return W && { warm: W.tintWarm, figGain: W.figGain, tintScene: W.tintScene, tintFig: W.tintFig, phase: W.phase, dir: W.sunDir && W.sunDir.slice(), fading: !!FADE, t: FADE ? FADE.t : null, swapT: FADE ? FADE.swapT : LASTSWAP, paused: PAUSE, str: W.shU ? W.shU.value.x : 1, tint: W.sunTint, dark: W.sunDark, redraw: W.shRedraw || 0, ringK: W.ringK || 0, floors: W.shU ? [W.shU.value.z, W.shU.value.w] : null }; },
    rebake: () => { const C = X.cur(); if (C) aim(C.W, C.W.sunDir); },   // 測試用：施影者改了，重畫陰影圖、重烘格表
    probe: () => PRB && { w: PRB.rt.width, h: PRB.rt.height, a: Array.from(PRB.a), b: Array.from(PRB.b) },   // 測試／除錯：最近一次陰影格表的兩張探測圖（影開／關）
    grid: () => { const C = X.cur(); return C && C.W.shGrid ? { w: GW, h: GH, c0: GD.c0, r0: GD.r0, g: Array.from(C.W.shGrid) } : null; },
    fx: (x, z) => { const C = X.cur(); return C ? Array.from(figFx(C.W, x, z, new Float32Array(8))) : null; },
  };
})();
