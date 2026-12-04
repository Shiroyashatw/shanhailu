/* 《山海錄》DEV-ART3-a 立體場景（試作）：灰窯鎮、赤石廢礦兩處的地方場景改用真的 3D（js/stage3d.js 畫、js/stage3d_data.js 的擺設與貼圖）。
 * 須在 js/ui_local.js 之後、js/ui.js 之前載入。只在 SHL_STAGE3D 打開（?art=3 或選單）時接手；其他時候整個交給 js/ui_local.js（PixiJS 那套）。
 * ・接手的方式：包住 SHL_LOCAL.after／walker。DOM 照舊由 js/ui.js 畫；這裡把 spot-*、gpt-*、bld-*、npc-*、local-pc 用 3D 座標投影回螢幕對位。
 * ・場景：地面是一整張像素地磚的平面；房子由零件組成（DEV-ART3-d：台基／勒腳、縮進的牆身、柱、枋、門框門檻、窗框窗台、支摘窗或雨搭、匾額、
 *   八種屋頂＋封簷板、椽頭、正脊、垂脊、吻獸），每棟併成約十個 mesh；牆、頂、瓦、色盤、光的性格照 SD.STYLE（js/stage3d_style.js）的那一筆；
 *   人是立牌（永遠面向鏡頭，會被房子擋住；腳下一團淡影）。
 *   太陽照時辰繞、真的影子（只在光或擋光的東西變了才重算）；燈籠、窗、窯火、爐火的光池烘在一張俯視的燈光圖上（lit()）；
 *   牆腳與簷下的暗、地面反光、黃昏的輪廓光與光束、清晨貼地的薄霧；遠處有霧；窯煙、燈籠晃、飛塵、雨絲、火光閃。
 * ・區內走動：結算完的 HOOKS.lastTrip 是區內走動時，主角沿街走過去（長度同趕路公式、選單「快」減半；點一下、空白鍵、Esc 跳過），鏡頭輕輕跟。
 *   不播：?fx=0、系統要求減少動態、選單「趕路演出：不演」。
 * ・fx=0：只畫靜態一幀，不開動畫迴圈。畫面沒變時不重畫（閒置時每 0.1 秒更新一次煙與火光）。
 * ・退回：立體場景失敗（沒有 WebGL、載不到、太慢）→ 交回 js/ui_local.js。
 * ・DEV-ART3-f 大地方分區：cfgOf 照 SD.DISTRICT 把一個地點對到它那個分區的擺設表（渡陰關＝主街 duyin、後巷 houxiang）；出口與示意圖在 js/ui_local3d_exit.js。
 * ・DEV-ART3-o：cfgOf 多兩種——同一個區分幾張（SD.DISTRICT[區].sheets：小地點畫在哪一張照各張擺設表的 spots）、地城外景（SD.DUNGATE[地城]＝擺設表；到了門口、還沒進去時畫，在 .dun 裡）。
 * ・DEV-ART3-j 地形：擺設表有坡與凹地（levels 的 k:'mound'）或水（water）時，地面是起伏的（hAt 加上連續的高度 W.hy）；水面、成片樹林、霧帶、光柱由 js/stage3d_terrain.js 造（W.anim 每次更新煙火時一起動）。 */
'use strict';

(function () {
  const S3 = window.SHL_STAGE3D, SD = window.SHL_STAGE3D_DATA, LOC = window.SHL_LOCAL, SS = window.SHL_STAND;
  if (!S3 || !SD || !LOC || !SS) return;
  const ORIG = { after: LOC.after, walker: LOC.walker, on: LOC.on, walking: LOC.walking };
  const K = () => window.SHL && window.SHL._k, SITES = () => window.SHL_SITES, TRIP = () => window.SHL_TRIP, D = () => window.SHL_DATA;
  const ART = SD.art, PPU = SD.PPU, VW = 796;
  const FW = SD.FIG || 1, FH = 1.5 * FW;   // DEV-ART3-b：人物立牌的大小（全場景共用）
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let T = null;
  // 第 0 段對照圖 ?art=3e（&yaw=0／45，預設 45）：灰窯鎮換成正交、固定不轉的鏡頭（規格是 TA e3-slice-spec 的假設值：俯角 30°、半寬 8.8 單位、場景畫在 1/3 解析度、鏡頭與立牌吸到低解析像素）。
  // 全部走 cam.ortho／cam.yaw 這兩欄：沒帶旗標＝兩欄都沒有＝原本的每一行。
  const E3 = /[?&]art=3e/.test(location.search);
  // redoA1 第 7 項：&zoom=k 鏡頭拉遠 k 倍（正交半高 8.8×k；人、房子在螢幕上變成 1/k）；只給 mumi 挑檔用，不帶參數＝原本 8.8
  const ZOOM = Math.min(3, Math.max(1, +((/[?&]zoom=([\d.]+)/.exec(location.search) || [])[1]) || 1));
  if (E3) Object.assign(SD.AREA.huiyao.cam, { ortho: 8.8 * ZOOM, pitch: 30, yaw: /[?&]yaw=0(&|$)/.test(location.search) ? 0 : Math.PI / 4 });
  let BY = 0;   // 正在造的這一區鏡頭的 yaw（立牌轉過去面向鏡頭）
  const face = (m, yw) => { if (yw) { m.rotation.order = 'YXZ'; m.rotation.y = yw; } return m; };
  // 地面上的點吸到低解析像素格：螢幕 U（橫）、V（縱）都落在整數格；高度不吸。不是正交鏡頭＝原樣
  // o＝0.5：吸到像素邊上（寬、高是偶數格的立牌，邊要落在像素邊上，1 貼圖像素才剛好蓋 1 低解析像素）
  function snap(A, x, z, o) {
    const c = A.cam; if (!c.ortho) return [x, z];
    const d = o || 0, P = Math.round(VW / 3) / (2 * c.ortho), Pv = P * Math.sin(c.pitch * Math.PI / 180), cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
    const u = (Math.round((x * cs - z * sn) * P - d) + d) / P, g = (Math.round((x * sn + z * cs) * Pv - d) + d) / Pv;
    return [u * cs + g * sn, g * cs - u * sn];
  }
  // ---- 第 1 段 B1（也只在 ?art=3e 的正交那一區：cam.ortho 沒有＝原本的每一行） ----
  // PPU 接線：源圖維持 PPU 16；正交下一個單位＝PLh 個低解析像素（265÷17.6＝15.06；直立的面 ×cos30°＝13.04）。
  //   面向鏡頭的立牌（人、樹、草）、轉向鏡頭的直立薄片照這個比例縮放：1 貼圖像素＝1 低解析像素＝螢幕 3×（人 16×24 → 1.06×1.59 單位＝48×72 px）
  const PLh = (c) => Math.round(VW / 3) / (2 * c.ortho), PLv = (c) => PLh(c) * Math.cos(c.pitch * Math.PI / 180);
  const HT = 1.4;   // 房子加高的縮放參數（整棟往上拉：開口、柱、匾額、屋頂跟著縮放；不加新美術）
  const THIN = { flag: 1, board: 1, rack: 1, dryrack: 1, laundry: 1 };   // 直立薄片（旗、委託板、兵器架、晒架、晾衣）：跟人一樣 rotation.y = yaw
  const TILTED = { tree: 1, deadtree: 1, tuft: 1 };   // 往後仰、面向鏡頭的立牌擺件
  const DZ = [160, 96], EASE = 7;   // 跟隨：死區 160×96 螢幕 px、緩動 1−e^(−7dt)（約 150ms）
  let DEDUP = null;   // 造景時：參數一樣的材質共用一份（同材質才併得成一個 draw call）
  const matKey = (o) => Object.keys(o).sort().map((k) => { const v = o[k]; return k + '=' + (v && v.isTexture ? v.uuid : v && v.isColor ? v.getHex() : String(v)); }).join('|');

  function cfgOf(S) {
    if (!S3.wanted() || S3.status() === 'failed') return null;
    // DEV-ART3-o 地城外景：登記在 SD.DUNGATE 的地城，到了門口（還沒進去）先畫外景；進去之後（S.dun[id].at）、動態地城（S.dunAt）照舊
    const dg = S && S.scene === 'dungeon' && !S.dunAt && SD.DUNGATE && SD.DUNGATE[S.loc];
    if (dg) { const A = SD.AREA[dg]; return A && A.spots[S.loc] && !(S.dun && S.dun[S.loc] && S.dun[S.loc].at) ? { a: dg, A, dun: true, h: 470 } : null; }
    if (X.dyn) { const d = X.dyn(S); if (d !== undefined) return d; }   // DEV-ART3-m：動態點現場借近點的立體場景（js/stage3d_dynsite.js；近點沒有立體場景＝null，照原本的畫面）
    if (!S || !(S.scene === 'wild' || (S.scene === 'town' && (!S.townTab || (X.inPlace && X.inPlace(S)))))) return null;   // B2b：原地開的建築面板（js/stage3d_e3.js inPlace）底下照畫
    const ST = SITES(); if (!ST || !ST.areaOf) return null;
    const a0 = ST.areaOf(S.loc), dz = SD.DISTRICT && SD.DISTRICT[a0];   // DEV-ART3-f：大地方分區（一個分區一張擺設表）
    const pt = dz && (dz.parts[S.loc] || (dz.sheets && Object.values(dz.parts).find((p) => SD.AREA[p.area] && SD.AREA[p.area].spots[S.loc])));   // DEV-ART3-o：同一個區分幾張（sheets）：小地點畫在哪一張
    const a = pt ? pt.area : a0, A = SD.AREA[a]; if (!A || !A.spots[S.loc]) return null;
    return { a, A, town: S.scene === 'town', h: S.scene === 'town' ? 520 : 480 };   // DEV-ART3-c：野外的行動列收成清單，場景長高一點（原 404；再高就超過每幀 50ms）
  }

  // ================== 造景 ==================
  const TEXC = new Map();
  const tx = (c, rep) => { let t = TEXC.get(c); if (!t) { t = S3.tex(c, rep); TEXC.set(c, t); } return t; };
  const REP = {};
  const rep = (kind, pal) => REP[kind + pal.id] || (REP[kind + pal.id] = tx(ART.repTex(kind, pal), true));
  // 一般表面用 Lambert（逐像素、比 Phong 省）；要反光的（金屬、濕地、積水）才用 Phong。DEV-ART3-d：每一種都接上 lit()（燈光圖、環境遮蔽…）
  const mkMat = (o) => { const m = lit(o.specular !== undefined ? new T.MeshPhongMaterial(o) : new T.MeshLambertMaterial(o)); m.userData.src = o; return m; };   // src：圖集（atlasMat）照原參數重做一份
  const phong = (o) => { if (!DEDUP) return mkMat(o); const k = matKey(o); let m = DEDUP.get(k); if (!m) DEDUP.set(k, (m = mkMat(o))); return m; };
  // ---- DEV-ART3-d 光：所有表面共用的一段著色 ----
  // ・燈光圖（uLamp）：燈籠、窗、爐火、窯火的光池烘在一張俯視的小圖上（世界 xz），一次取樣就有衰減與顏色；不再用點光（點光逐像素算八盞太貴）。
  //   RGB＝燈與窗（×uLK.x）、A＝爐火窯火（×uLK.y，會跳）；越高的面受光越少。主角的燈（uP0）、火塘（uP1）會動，另外算兩盞。
  // ・環境遮蔽：立面貼地那一段變暗（uLK.z）；地面那一圈烘在地面貼圖裡（js/stage3d_data.js groundTex）。
  // ・地面反光（uBounce）：立面下段帶一點暖；輪廓光（uRim）：朝著太陽的側面在黃昏亮一道；貼地薄霧（uMist：近清遠淡）。
  // ・光階：燈光照 2×2 錯開量化成七階（像素畫的光暈一圈一圈）。
  let U = null, CUT0 = null;
  const LT = ['0.35', '0.9', '0.55'];   // B1 燈光三級（DIV=3 不抖色）：亮度 ≥0.9＝1.0 級、≥0.35＝0.5 級、其下＝0；1.0 級加的光＝燈色×1.1、0.5 級＝×0.55（原本 7 階最亮到 2.4、中心發白）
  const LIT_V = '#include <fog_vertex>\n\tvW3 = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vN3 = mat3( modelMatrix ) * objectNormal;';
  const LIT_VI = '#include <fog_vertex>\n\tvW3 = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz; vN3 = mat3( modelMatrix ) * mat3( instanceMatrix ) * objectNormal;';
  const LIT_H = 'varying vec3 vW3; varying vec3 vN3; uniform sampler2D uLamp; uniform vec4 uLR; uniform vec3 uLK; uniform vec4 uP0; uniform vec4 uP1; uniform vec3 uBounce; uniform vec3 uRim; uniform vec3 uSunD; uniform vec4 uMist; uniform vec2 uMistD;\n' +
    (E3 ? 'uniform vec4 uCutB; uniform float uCutK; uniform vec4 uIn; uniform float uCutOn; uniform sampler2D uLit; uniform vec4 uLitR; uniform float uLitK; uniform vec4 uPcC; uniform vec2 uPcR; uniform vec4 uFdA; uniform vec4 uFdB; uniform vec4 uFdK;\n' : '');
  // B1（?art=3e，只在正交鏡頭：isOrthographic）：
  //  ・淡出（4×4 網點、低解析像素一格一點）：uCutK＞0 的材質（目前只有 hy_smith）屋頂與蓋板（y ≥ uCutB.z）、近側牆（x ≥ uCutB.x 或 z ≥ uCutB.y）高過 uCutB.w 的部分；
  //    主角被擋時：比主角近、在主角螢幕位置一圈裡（uPcC.xy 低解析像素、uPcR 半徑）、離地 0.3 以上的面淡掉 uPcC.w（人、立牌 uCutOn＝0 不淡）
  //  ・室內燈（uIn：位置、強度；半徑 2）只照室內的材質（只有室內零件帶這個值）
  //  ・燈光三級：1.0／0.5／0（不抖色；DIV=3 下 2×2 網點放大成 6×6 太明顯）
  const LIT_E3 = !E3 ? '' : ' if ( isOrthographic ) {\n' +
    '  vec2 c1 = mod( floor( gl_FragCoord.xy ), 2.0 ), c2 = mod( floor( gl_FragCoord.xy * 0.5 ), 2.0 );\n' +
    '  float b4 = ( 4.0 * ( c1.x * 2.0 + c1.y * 3.0 - 4.0 * c1.x * c1.y ) + ( c2.x * 2.0 + c2.y * 3.0 - 4.0 * c2.x * c2.y ) + 0.5 ) / 16.0;\n' +
    '  float cut = 0.0; if ( uCutK > 0.0 ) cut = max( step( uCutB.z, vW3.y ), max( step( uCutB.x, vW3.x ), step( uCutB.y, vW3.z ) ) * step( uCutB.w, vW3.y ) ) * uCutK;\n' +
    '  if ( uCutOn > 0.5 && uPcC.w > 0.0 && vW3.y > 0.3 && gl_FragCoord.z < uPcC.z ) { vec2 dq = ( gl_FragCoord.xy - uPcC.xy ) / uPcR; cut = max( cut, uPcC.w * smoothstep( 1.0, 0.55, length( dq ) ) ); }\n' +
    '  if ( uCutOn > 0.5 ) { vec2 p = vW3.xz; cut = max( cut, uFdK.x * step( uFdA.x, p.x ) * step( p.x, uFdA.z ) * step( uFdA.y, p.y ) * step( p.y, uFdA.w ) * step( uFdK.z, vW3.y ) );\n' +
    '   cut = max( cut, uFdK.y * step( uFdB.x, p.x ) * step( p.x, uFdB.z ) * step( uFdB.y, p.y ) * step( p.y, uFdB.w ) * step( uFdK.w, vW3.y ) ); }\n' +   // B2：擋住主角的別棟（最多 2 棟）整棟淡到 0.32（uFdA／uFdB：地面範圍；uFdK：淡多少、從多高起）
    '  if ( cut > b4 ) discard; }\n';
  const LIT_Q = !E3 ? ' lamp = floor( lamp * 7.0 + bay ) / 7.0;\n' :
    ' if ( isOrthographic ) { lamp += vec3( 1.0, 0.55, 0.25 ) * uIn.w * pow( max( 0.0, 1.0 - length( uIn.xyz - vW3 ) / 2.0 ), 2.0 ) * step( uLitK, 0.0 );\n' +
    '  float lq = max( lamp.r, max( lamp.g, lamp.b ) ); lamp = lq > 0.0 ? lamp / lq * ( step( ' + LT[0] + ', lq ) + step( ' + LT[1] + ', lq ) ) * ' + LT[2] + ' : vec3( 0.0 );\n' +
    // v2 前置 2（E6）：室內 lit 三級表（uLit：室內 5×4 格＋外圍 1 格，線性取樣）。格內平塗；格邊 0.25 格寬的帶內用 2×2 有序抖色（閾值 1/8、5/8、7/8、3/8，低解析 px）混相鄰兩級
    '  if ( uLitK > 0.0 ) { vec2 pc = vW3.xz - uLitR.xy, en = floor( pc + 0.5 ), pq = en + clamp( ( pc - en ) * 4.0, -0.5, 0.5 ); float lv = texture2D( uLit, pq * uLitR.zw ).r;\n' +
    '   float th = ( q2.x * 2.0 + q2.y * 3.0 - 4.0 * q2.x * q2.y ) * 0.25 + 0.125, lt = floor( lv * 2.0 + th ) * 0.5; lamp += vec3( 1.0, 0.55, 0.25 ) * ( step( 0.75, lt ) * 1.1 + step( 0.25, lt ) * step( lt, 0.75 ) * 0.55 ) * uLitK; } }\n' +
    ' else lamp = floor( lamp * 7.0 + bay ) / 7.0;\n';
  const LIT_F = '{ vec3 nW = normalize( vN3 ); float vert = 1.0 - abs( nW.y ); float hy = vW3.y;\n' + LIT_E3 +
    ' vec2 q2 = mod( floor( gl_FragCoord.xy ), 2.0 ); float bay = ( q2.x * 2.0 + q2.y * 3.0 - 4.0 * q2.x * q2.y ) * 0.25;\n' +
    ' float ao = 1.0 - uLK.z * vert * ( 1.0 - smoothstep( 0.0, 0.7, hy ) );\n' +
    ' vec4 lm = texture2D( uLamp, ( vW3.xz - uLR.xy ) * uLR.zw );\n' +
    ' vec3 lamp = ( lm.rgb * uLK.x + vec3( 1.0, 0.46, 0.16 ) * lm.a * uLK.y ) * ( 1.0 - smoothstep( 0.6, 4.0, hy ) * 0.75 );\n' +
    (E3 ? ' if ( uP0.w > 0.0 ) {' : '') + ' vec3 d0 = uP0.xyz - vW3; lamp += vec3( 1.0, 0.7, 0.42 ) * uP0.w * pow( max( 0.0, 1.0 - length( d0 ) / 5.5 ), 2.0 );' + (E3 ? ' }' : '') + '\n' +
    (E3 ? ' if ( uP1.w > 0.0 ) {' : '') + ' vec3 d1 = uP1.xyz - vW3; lamp += vec3( 1.0, 0.52, 0.22 ) * uP1.w * pow( max( 0.0, 1.0 - length( d1 ) / 6.5 ), 2.0 );' + (E3 ? ' }' : '') + '\n' +   // v2 前置 2：沒開的燈整段跳過（同一幀所有像素同一條路，無顯卡機器省一點填充）
    LIT_Q +
    ' vec3 V = ' + (E3 ? 'isOrthographic ? normalize( vec3( viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2] ) ) : ' : '') + 'normalize( cameraPosition - vW3 ); float rim = pow( 1.0 - abs( dot( nW, V ) ), 2.0 ) * max( 0.0, dot( nW, uSunD ) ) * vert;\n' +
    ' outgoingLight = outgoingLight * ao + diffuseColor.rgb * ( lamp + uBounce * vert * ( 1.0 - smoothstep( 0.0, 1.8, hy ) ) + uRim * rim ); }\n';
  const LIT_FOG = '#include <fog_fragment>\n\tgl_FragColor.rgb = mix( gl_FragColor.rgb, uMist.rgb, uMist.a * ( 1.0 - smoothstep( 0.0, 2.4, vW3.y ) ) * smoothstep( uMistD.x, uMistD.y, ' + (E3 ? 'isOrthographic ? vFogDepth : ' : '') + 'length( cameraPosition - vW3 ) ) );';
  function lit(m) {

    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      if (E3) { const d = m.userData; sh.uniforms.uCutB = d.uCutB || CUT0.b; sh.uniforms.uCutK = d.uCutK || CUT0.k; sh.uniforms.uIn = d.uIn || CUT0.i; sh.uniforms.uCutOn = d.uCutOn || CUT0.on; sh.uniforms.uLit = d.uLit || CUT0.lit; sh.uniforms.uLitR = d.uLitR || CUT0.litR; sh.uniforms.uLitK = d.uLitK || CUT0.k; }   // B1：每個材質自己的淡出、室內燈（沒有＝不淡、不照）
      sh.vertexShader = 'varying vec3 vW3; varying vec3 vN3;\n' + sh.vertexShader.replace('#include <fog_vertex>', LIT_V);
      if (E3 && m.defines && m.defines.SHL_INST) sh.vertexShader = 'attribute vec4 uvR;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n\tvUv = uvR.xy + uv * uvR.zw;').replace(LIT_V, LIT_VI);   // B1 人一批：圖集裡的那一塊、世界座標要乘上每個人的矩陣
      sh.fragmentShader = LIT_H + sh.fragmentShader.replace('#include <output_fragment>', LIT_F + '\t#include <output_fragment>').replace('#include <fog_fragment>', LIT_FOG);
      if (E3 && X.shPars) sh.fragmentShader = sh.fragmentShader.replace('#include <shadowmap_pars_fragment>', X.shPars());   // v2 前置 2：陰影 R1–R3（js/stage3d_e3_sun.js）
    };
    m.customProgramCacheKey = () => 'shl3d-lit';
    return m;
  }
  function litU() {
    const lm = new T.DataTexture(new Uint8Array(4), 1, 1); lm.needsUpdate = true;
    if (E3) CUT0 = { b: { value: new T.Vector4(1e9, 1e9, 1e9, 1e9) }, k: { value: 0 }, i: { value: new T.Vector4(0, 0, 0, 0) }, on: { value: 1 }, off: { value: 0 }, lit: { value: lm }, litR: { value: new T.Vector4(0, 0, 1, 1) } };
    return { uLamp: { value: lm }, uLR: { value: new T.Vector4(0, 0, 1, 1) }, uLK: { value: new T.Vector3(0, 0, 0.4) }, uP0: { value: new T.Vector4() }, uP1: { value: new T.Vector4() },
      uBounce: { value: new T.Color(0, 0, 0) }, uRim: { value: new T.Color(0, 0, 0) }, uSunD: { value: new T.Vector3(0, 1, 0) }, uMist: { value: new T.Vector4(0, 0, 0, 0) }, uMistD: { value: new T.Vector2(20, 40) }, ...(E3 ? { uPcC: { value: new T.Vector4() }, uPcR: { value: new T.Vector2(1, 1) }, uFdA: { value: new T.Vector4() }, uFdB: { value: new T.Vector4() }, uFdK: { value: new T.Vector4() }, uShK: { value: new T.Vector4(1, 0, 0, 0) }, uShG: { value: lm }, uShGR: { value: new T.Vector4(0, 0, 1, 1) } } : {}) };   // uSh*：v2 前置 2 陰影規則（js/stage3d_e3_sun.js；預設＝不改）
  }
  // 燈光圖：每單位 LPU 格，光池＝顏色×強度×(1−d/r)²；回傳 DataTexture（線性取樣，光暈連續，量化在著色器）
  const LPU = 4;
  function lampMap(W) {
    const A = W.A, Gd = A.ground, w = Gd.w * LPU, h = Gd.d * LPU, F = new Float32Array(w * h * 4);
    const pool = (x, z, col, k, r, ch) => {
      const c = new T.Color(col), x0 = Math.max(0, Math.floor((x - r - Gd.x0) * LPU)), x1 = Math.min(w - 1, Math.ceil((x + r - Gd.x0) * LPU)), z0 = Math.max(0, Math.floor((z - r - Gd.z0) * LPU)), z1 = Math.min(h - 1, Math.ceil((z + r - Gd.z0) * LPU));
      for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) {
        const d = Math.hypot(Gd.x0 + (i + 0.5) / LPU - x, Gd.z0 + (j + 0.5) / LPU - z) / r; if (d >= 1) continue;
        const f = k * (1 - d) * (1 - d), o = (j * w + i) * 4;
        if (ch === 3) F[o + 3] += f; else { F[o] += c.r * f; F[o + 1] += c.g * f; F[o + 2] += c.b * f; }
      }
    };
    const sh = W.shut || {};   // DEV-ART3-f：關著的店不透光
    A.lights.forEach((l) => { if (!sh[l[7]]) pool(l[0], l[2], l[3], l[4] * 0.55, l[5] * (A.reach || 1) * 0.8, l[6] ? 3 : 0); });
    Object.keys(A.blds || {}).forEach((id) => { const B = A.blds[id]; if (!sh[id] && (B.wins || B.door === 'shop' || B.door === 'double')) [-0.3, 0.3].forEach((f) => (B.rot ? pool(B.x + B.d / 2 + 0.7, B.z - B.w * f, 0xffa860, 0.28, 2.2, 0) : pool(B.x + B.w * f, B.z + B.d / 2 + 0.7, 0xffa860, 0.28, 2.2, 0))); });
    (A.glow || []).forEach((g) => pool(g[0], g[1], g[2], g[3], g[4], g[5] ? 3 : 0));
    const b = new Uint8Array(w * h * 4); for (let i = 0; i < F.length; i++) b[i] = Math.min(255, Math.round(F[i] * 128));   // 存一半：著色器 ×2（uLK）
    const t = new T.DataTexture(b, w, h); t.magFilter = T.LinearFilter; t.minFilter = T.LinearFilter; t.needsUpdate = true;
    W.lampRect = [Gd.x0, Gd.z0, 1 / Gd.w, 1 / Gd.d]; W.lampF = F; W.lampWH = [w, h];   // lampF：v2 前置 2 人在腳底取一次燈光（CPU）
    return t;
  }
  function mesh(geo, mat, cast, recv) { const m = new T.Mesh(geo, mat); m.castShadow = cast !== false; m.receiveShadow = recv !== false; return m; }
  // 盒子的 UV 換成世界單位（重複貼圖一張＝2 單位）
  function boxU(w, h, d) {
    const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / 2, uv.getY(k) * dims[f][1] / 2); }
    return g;
  }
  function cylU(r0, r1, h, n) { const g = new T.CylinderGeometry(r0, r1, h, n || 8), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * (r0 + r1) / 2, uv.getY(i) * h / 2); return g; }
  // DEV-ART3-c 岩體：分格的盒子把每個頂點照位置雜湊推開（同一點推同樣多，面不會裂），上窄下寬、頂上參差，lean＝往前傾；UV 照世界單位
  function crag(w, h, d, seed, lean, far) {   // far：後排大多被擋住，分格少一點
    const k = far ? 2 : 1, g = new T.BoxGeometry(w, h, d, Math.max(2, Math.round(w / 1.3 / k)), Math.max(2, Math.round(h / 1.2 / k)), 2), p = g.attributes.position, uv = g.attributes.uv, m = Math.min(w, d, 1.6);
    const hs = (a, b, c, k) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719 + k * 4.37 + seed * 1.13) * 43758.5453; return v - Math.floor(v) - 0.5; };
    for (let i = 0; i < p.count; i++) {
      const x0 = Math.round(p.getX(i) * 1000) / 1000, y0 = Math.round(p.getY(i) * 1000) / 1000, z0 = Math.round(p.getZ(i) * 1000) / 1000, t = y0 / h + 0.5;
      const x = x0 * (1 - 0.3 * t * t) + hs(x0, y0, z0, 1) * m * 0.34, z = z0 * (1 - 0.24 * t) + hs(x0, y0, z0, 2) * m * 0.3 + t * h * lean, y = y0 + (t > 0.01 ? hs(x0, y0, z0, 3) * h * (t > 0.99 ? 0.4 : 0.2) : 0);
      p.setXYZ(i, x, y, z); uv.setXY(i, (x + z * 0.8) / 2, (y + h / 2) / 2);
    }
    g.computeVertexNormals();
    return g;
  }
  // 幾個幾何併成一個（不帶索引；位置、法線、UV 照接）
  function merged(gs) {
    const out = { position: [], normal: [], uv: [] };
    gs.forEach((g0) => { const g = g0.index ? g0.toNonIndexed() : g0; Object.keys(out).forEach((k) => { const a = g.attributes[k]; if (a) out[k].push(...a.array); }); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(out.position, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(out.normal, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(out.uv, 2));
    return g;
  }
  // 屋頂的一片坡：eave(s)、ridge(s) 兩條邊之間鋪格子；lift＝簷角起翹、sag＝坡面下凹（負的＝鼓起：草頂）
  function sheet(B, eave, ridge, ns, nt, lift, sag) {
    const base = B.pos.length / 3;
    for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) {
      const s = i / ns, t = j / nt, e = eave(s), r = ridge(s), lf = lift * Math.pow(Math.abs(s - 0.5) * 2, 3) * (1 - t), sg = sag * Math.sin(Math.PI * t);
      B.pos.push(e[0] + (r[0] - e[0]) * t, e[1] + (r[1] - e[1]) * t + lf - sg, e[2] + (r[2] - e[2]) * t); B.uv.push(s, t);
    }
    const st = B.idx.length;
    for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) { const a = base + j * (ns + 1) + i, b = a + 1, c = a + ns + 1, d = c + 1; B.idx.push(a, b, d, a, d, c); }
    return [st, B.idx.length - st];
  }
  // 屋頂幾何。DEV-ART3-d：八種形式，另外回傳簷口線（封簷板、椽頭）、正脊、垂脊（脊）、正脊兩端（吻獸）、尖頂（寶頂）
  //   gable 硬山：山牆齊頂、兩側不出挑；overhang 懸山：兩側出挑、山花縮在裡面；hip 廡殿：四坡；xieshan 歇山：下段四坡、上段兩坡夾山花；
  //   pyramid 攢尖：四坡收到一點；thatch 草頂：兩坡鼓起、厚邊、沒有瓦脊；shed 板頂：一坡、前低後高；skirt 腰簷：前後各一片（上層另外蓋）
  const ROOFS = ['gable', 'overhang', 'hip', 'xieshan', 'pyramid', 'thatch', 'shed', 'skirt'];
  function roofGeo(type, w, d, rh, o, inner) {
    const B = { pos: [], uv: [], idx: [] }, W2 = w / 2 + o, D2 = d / 2 + o, grp = [], M = { eaves: [], ridge: null, hips: [], apex: null };
    const lift = type === 'skirt' ? 0.1 : type === 'thatch' || type === 'shed' ? 0 : type === 'gable' || type === 'overhang' ? 0.12 : 0.24;
    const sag = type === 'thatch' ? -rh * 0.1 : type === 'xieshan' || type === 'pyramid' || type === 'shed' ? 0 : rh * 0.08;
    const L = (s) => lift * Math.pow(Math.abs(s - 0.5) * 2, 3);
    const eaveLine = (f) => { const pts = []; for (let i = 0; i <= 6; i++) { const s = i / 6, p = f(s); pts.push([p[0], p[1] + L(s), p[2]]); } M.eaves.push(pts); };
    const yAt = (z) => rh * (1 - Math.abs(z) / D2);   // 兩坡頂在 z 的高度（山牆收頂用）
    const gableEnd = (x, top) => grp.push([sheet(B, (s) => [x, 0, d / 2 - d * s], top, 2, 1, 0, 0), 1]);
    if (type === 'skirt') {
      const zi = inner / 2;
      grp.push([sheet(B, (s) => [-W2 + 2 * W2 * s, 0, D2], (s) => [-W2 + 2 * W2 * s, rh, zi], 6, 1, lift, 0), 0]);
      grp.push([sheet(B, (s) => [W2 - 2 * W2 * s, 0, -D2], (s) => [W2 - 2 * W2 * s, rh, -zi], 6, 1, lift, 0), 0]);
      eaveLine((s) => [-W2 + 2 * W2 * s, 0, D2]);
    } else if (type === 'shed') {
      grp.push([sheet(B, (s) => [-W2 + 2 * W2 * s, 0, D2], (s) => [-W2 + 2 * W2 * s, rh, -D2], 6, 2, 0, 0), 0]);
      const yb = (z) => rh * (D2 - z) / (2 * D2);
      [-1, 1].forEach((sx) => gableEnd(sx * w / 2, (s) => { const z = d / 2 - d * s; return [sx * w / 2, yb(z), z]; }));
      grp.push([sheet(B, (s) => [-w / 2 + w * s, 0, -d / 2], (s) => [-w / 2 + w * s, yb(-d / 2), -d / 2], 2, 1, 0, 0), 1]);
      eaveLine((s) => [-W2 + 2 * W2 * s, 0, D2]);
      M.hips.push([[-W2, 0, D2], [-W2, rh, -D2]], [[W2, 0, D2], [W2, rh, -D2]]);
    } else if (type === 'pyramid') {
      const ap = () => [0, rh, 0];
      grp.push([sheet(B, (s) => [-W2 + 2 * W2 * s, 0, D2], ap, 6, 3, lift, 0), 0], [sheet(B, (s) => [W2 - 2 * W2 * s, 0, -D2], ap, 6, 3, lift, 0), 0]);
      grp.push([sheet(B, (s) => [-W2, 0, -D2 + 2 * D2 * s], ap, 6, 3, lift, 0), 0], [sheet(B, (s) => [W2, 0, D2 - 2 * D2 * s], ap, 6, 3, lift, 0), 0]);
      eaveLine((s) => [-W2 + 2 * W2 * s, 0, D2]); eaveLine((s) => [-W2, 0, -D2 + 2 * D2 * s]); eaveLine((s) => [W2, 0, D2 - 2 * D2 * s]);
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => M.hips.push([[a * W2, lift, b * D2], [0, rh, 0]]));
      M.apex = [0, rh, 0];
    } else if (type === 'xieshan') {
      const t0 = 0.45, xr = Math.max(w * 0.22, w / 2 - d * 0.3), x45 = W2 + (xr - W2) * t0, z45 = D2 * (1 - t0), y45 = rh * t0;
      grp.push([sheet(B, (s) => [-W2 + 2 * W2 * s, 0, D2], (s) => [-xr + 2 * xr * s, rh, 0], 8, 4, lift, 0), 0]);
      grp.push([sheet(B, (s) => [W2 - 2 * W2 * s, 0, -D2], (s) => [xr - 2 * xr * s, rh, 0], 8, 4, lift, 0), 0]);
      [-1, 1].forEach((sx) => {
        grp.push([sheet(B, (s) => [sx * W2, 0, sx * (-D2 + 2 * D2 * s)], (s) => [sx * x45, y45 + L(s) * (1 - t0), sx * (-z45 + 2 * z45 * s)], 4, 2, lift, 0), 0]);
        grp.push([sheet(B, (s) => [sx * x45 * 0.98, y45, z45 - 2 * z45 * s], () => [sx * xr * 0.98, rh, 0], 2, 1, 0, 0), 1]);
        M.hips.push([[sx * xr, rh, 0], [sx * x45, y45 + lift * (1 - t0), z45]], [[sx * xr, rh, 0], [sx * x45, y45 + lift * (1 - t0), -z45]]);
        M.hips.push([[sx * x45, y45 + lift * (1 - t0), z45], [sx * W2, lift, D2]], [[sx * x45, y45 + lift * (1 - t0), -z45], [sx * W2, lift, -D2]]);
      });
      eaveLine((s) => [-W2 + 2 * W2 * s, 0, D2]); eaveLine((s) => [-W2, 0, -D2 + 2 * D2 * s]); eaveLine((s) => [W2, 0, D2 - 2 * D2 * s]);
      M.ridge = [[-xr, rh, 0], [xr, rh, 0]];
    } else if (type === 'hip') {
      const r = Math.max(0, w - d) / 2;
      grp.push([sheet(B, (s) => [-W2 + 2 * W2 * s, 0, D2], (s) => [-r + 2 * r * s, rh, 0], 8, 3, lift, sag), 0]);
      grp.push([sheet(B, (s) => [W2 - 2 * W2 * s, 0, -D2], (s) => [r - 2 * r * s, rh, 0], 8, 3, lift, sag), 0]);
      grp.push([sheet(B, (s) => [-W2, 0, -D2 + 2 * D2 * s], () => [-r, rh, 0], 4, 3, lift, sag), 0]);
      grp.push([sheet(B, (s) => [W2, 0, D2 - 2 * D2 * s], () => [r, rh, 0], 4, 3, lift, sag), 0]);
      eaveLine((s) => [-W2 + 2 * W2 * s, 0, D2]); eaveLine((s) => [-W2, 0, -D2 + 2 * D2 * s]); eaveLine((s) => [W2, 0, D2 - 2 * D2 * s]);
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => M.hips.push([[a * r, rh, 0], [a * W2, lift, b * D2]]));
      M.ridge = r > 0.05 ? [[-r, rh, 0], [r, rh, 0]] : null; if (!M.ridge) M.apex = [0, rh, 0];
    } else {   // gable、overhang、thatch：兩坡
      const Wg = type === 'gable' ? w / 2 + 0.08 : W2, xg = type === 'gable' ? w / 2 : w / 2 - 0.02;
      grp.push([sheet(B, (s) => [-Wg + 2 * Wg * s, 0, D2], (s) => [-Wg + 2 * Wg * s, rh, 0], 8, 3, lift, sag), 0]);
      grp.push([sheet(B, (s) => [Wg - 2 * Wg * s, 0, -D2], (s) => [Wg - 2 * Wg * s, rh, 0], 8, 3, lift, sag), 0]);
      [-1, 1].forEach((sx) => gableEnd(sx * xg, (s) => { const z = d / 2 - d * s; return [sx * xg, yAt(z) * 0.98 - (type === 'thatch' ? 0 : sag * Math.sin(Math.PI * (1 - Math.abs(z) / D2)) * 0.9), z]; }));
      eaveLine((s) => [-Wg + 2 * Wg * s, 0, D2]);
      [-1, 1].forEach((sx) => M.hips.push([[sx * Wg, lift, D2], [sx * Wg, rh, 0]], [[sx * Wg, lift, -D2], [sx * Wg, rh, 0]]));
      M.ridge = [[-Wg, rh, 0], [Wg, rh, 0]];
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(B.pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(B.uv, 2)); g.setIndex(B.idx);
    grp.forEach(([q, m]) => g.addGroup(q[0], q[1], m));
    g.computeVertexNormals();
    g.userData.meta = M;
    return g;
  }

  // ---- DEV-ART3-d 零件：一根兩點之間的方料（脊、封簷板、欄杆…） ----
  const V3a = () => new T.Vector3();
  function beam(G, a, b, th, tw, mat, cast) {
    const A0 = V3a().fromArray(a), B0 = V3a().fromArray(b), L = A0.distanceTo(B0); if (L < 1e-3) return null;
    const m = mesh(new T.BoxGeometry(tw, th, L), mat, cast !== false); m.position.copy(A0).add(B0).multiplyScalar(0.5); m.lookAt(B0.x, B0.y, B0.z); G.add(m); return m;
  }
  function blk(G, w, h, d, x, y, z, mat, cast) { const m = mesh(boxU(w, h, d), mat, cast !== false); m.position.set(x, y, z); G.add(m); return m; }
  // 材質快取：同一場景同一種只做一份（併批次時才併得起來）
  function matC(W, key, make) { return W.mats[key] || (W.mats[key] = make()); }
  // v2 前置 E1／E2（只在 ?art=3e 正交那一區造景時，ATL 才有）：bake 把小張、不平鋪的貼圖收進一張 1024² 圖集（每塊外加 2px 邊複製、UV 改指那一塊），
  //   參數一樣的材質就併成一個 draw call、貼圖也只剩一張；有 emissiveMap 的（窗）另一張同版面的圖集。alphaTest 的立牌（樹、草）不收：它們吸在低解析像素上，取樣點剛好落在貼圖格線上，換到圖集裡的浮點捨入會翻到隔壁格。換掉的材質記在 ATL.swap（造完把 W.winMats／W.bwin 換過去）
  let ATL = null, WTAG = '';   // WTAG：會打烊的那一棟的窗材質帶上棟名（各棟窗光分開關）
  const AS = 1024;
  function atlasPad(cv, im, r) {
    const g = cv.getContext('2d'), [x, y, w, h] = r; g.imageSmoothingEnabled = false;
    g.drawImage(im, x + 2, y + 2); g.drawImage(im, 0, 0, w, 1, x + 2, y, w, 2); g.drawImage(im, 0, h - 1, w, 1, x + 2, y + h + 2, w, 2);
    g.drawImage(cv, x + 2, y, 1, h + 4, x, y, 2, h + 4); g.drawImage(cv, x + w + 1, y, 1, h + 4, x + w + 2, y, 2, h + 4);
  }
  function atlasMat(mt, unit) {   // unit：這一塊的 UV 都在 0..1（平鋪的貼圖也收得進來）
    const src = mt.userData.src; if (!ATL || !src) return null;
    if (!src.map) return colorMat(mt, src);
    const t = mt.map, e = mt.emissiveMap, im = t && t.image;
    if (!im || t.userData.atl || (t.wrapS === T.RepeatWrapping && !unit) || im.width > 256 || im.height > 256 || src.alphaMap || src.alphaTest || (e && (e.image.width !== im.width || e.image.height !== im.height))) return null;
    const k = t.uuid + (e ? e.uuid : '');
    let r = ATL.rect.get(k);
    if (r === undefined) {
      const P = ATL.p || (ATL.p = { cv: ART.cnv(AS, AS), ce: ART.cnv(AS, AS), x: 0, y: 0, row: 0 });
      if (P.x + im.width + 4 > AS) { P.x = 0; P.y += P.row; P.row = 0; }
      if (P.y + im.height + 4 > AS) r = null;   // shortcut: 一張圖集放不下的就不收（照舊自己一張）；要收更多再開第二張
      else { r = [P.x, P.y, im.width, im.height]; P.x += im.width + 4; P.row = Math.max(P.row, im.height + 4); atlasPad(P.cv, im, r); if (e) atlasPad(P.ce, e.image, r); }
      ATL.rect.set(k, r);
    }
    if (!r) return null;
    let n = ATL.swap.get(mt);
    if (!n) {
      if (!ATL.t) { ATL.t = S3.tex(ATL.p.cv); ATL.te = S3.tex(ATL.p.ce); ATL.t.userData.atl = ATL.te.userData.atl = 1; }
      const o = Object.assign({}, src, { map: ATL.t }); if (e) o.emissiveMap = ATL.te;
      n = atlasSame(o); ATL.swap.set(mt, n);
    }
    return { m: n, r };
  }
  function atlasSame(o) { const key = matKey(o); let n = ATL.mats.get(key); if (!n) ATL.mats.set(key, (n = mkMat(o))); return n; }
  // 純色、不發光、不透明的材質：圖集裡畫一塊 4×4 的那個顏色、材質改白（r147 沒開色彩管理：貼圖與 Color 一樣是原值，畫出來同色）；UV 全指那一塊的中心
  function colorMat(mt, src) {
    if (src.emissive !== undefined || src.emissiveMap || src.transparent || src.vertexColors || src.alphaTest || src.color === undefined || !mt.isMeshLambertMaterial && !mt.isMeshPhongMaterial) return null;
    const hex = mt.color.getHex(), k = 'c' + hex; let r = ATL.rect.get(k);
    if (r === undefined) {
      const P = ATL.p || (ATL.p = { cv: ART.cnv(AS, AS), ce: ART.cnv(AS, AS), x: 0, y: 0, row: 0 });
      if (P.x + 4 > AS) { P.x = 0; P.y += P.row; P.row = 0; }
      if (P.y + 4 > AS) r = null; else { r = [P.x, P.y, 0, 0]; const g = P.cv.getContext('2d'); g.fillStyle = '#' + mt.color.getHexString(); g.fillRect(P.x, P.y, 4, 4); P.x += 4; P.row = Math.max(P.row, 4); }
      ATL.rect.set(k, r);
    }
    if (!r) return null;
    let n = ATL.swap.get(mt);
    if (!n) { if (!ATL.t) { ATL.t = S3.tex(ATL.p.cv); ATL.te = S3.tex(ATL.p.ce); ATL.t.userData.atl = ATL.te.userData.atl = 1; } n = atlasSame(Object.assign({}, src, { map: ATL.t, color: 0xffffff })); ATL.swap.set(mt, n); }
    return { m: n, r, c: 1 };
  }
  // 併批次：群組裡同一材質（與投影設定）的 mesh 併成一個；會動的子樹（userData.live）原樣留著
  function bake(G, keepScale) {   // keepScale：B1 正交那一區才把群組自己的縮放帶過去（原本會丟掉：別的場景照舊）
    G.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(G.matrixWorld).invert(), by = new Map(), live = [], m4 = new T.Matrix4(), n3 = new T.Matrix3(), v = V3a();
    const eat = (m) => {
      m4.multiplyMatrices(inv, m.matrixWorld); n3.getNormalMatrix(m4);
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, mats = Array.isArray(m.material) ? m.material : [m.material];
      const grp = g.groups.length ? g.groups : [{ start: 0, count: P.count, materialIndex: 0 }];
      grp.forEach((q) => {
        const mt0 = Array.isArray(m.material) ? mats[q.materialIndex] : m.material; if (!mt0) return;   // 單一材質的盒子也帶六個群組：全歸這個材質
        let unit = !!UV; if (UV) for (let i = q.start; i < q.start + q.count && unit; i++) { const u = UV.getX(i), w = UV.getY(i); unit = u > -1e-4 && u < 1.0001 && w > -1e-4 && w < 1.0001; }
        const am = atlasMat(mt0, unit), mt = am ? am.m : mt0, r = am && am.r, pc = am && am.c, cl = (u) => Math.min(1, Math.max(0, u));
        const k = mt.uuid + (m.castShadow ? 'c' : '') + (m.receiveShadow ? 'r' : ''); let e = by.get(k);
        if (!e) by.set(k, (e = { mt, cast: m.castShadow, recv: m.receiveShadow, p: [], n: [], uv: [], parts: [] }));
        const pt = [e.p.length / 3, q.count, 1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; e.parts.push(pt);   // 合併後每個原件一段（頂點起點、數量、外框）：hover 照外框挑回單一物件（js/ui_local3d_hit.js boxObj）
        for (let i = q.start; i < q.start + q.count; i++) {
          v.fromBufferAttribute(P, i).applyMatrix4(m4); e.p.push(v.x, v.y, v.z);
          pt[2] = Math.min(pt[2], v.x); pt[3] = Math.min(pt[3], v.y); pt[4] = Math.min(pt[4], v.z); pt[5] = Math.max(pt[5], v.x); pt[6] = Math.max(pt[6], v.y); pt[7] = Math.max(pt[7], v.z);
          if (N) { v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); e.n.push(v.x, v.y, v.z); } else e.n.push(0, 1, 0);
          if (pc) e.uv.push((r[0] + 2) / AS, 1 - (r[1] + 2) / AS);   // 純色那一塊（4×4）的中心
          else if (UV && r) e.uv.push((r[0] + 2 + cl(UV.getX(i)) * r[2]) / AS, 1 - (r[1] + 2 + (1 - cl(UV.getY(i))) * r[3]) / AS);   // 圖集：canvas 貼圖 flipY，v＝1 是圖的第一列
          else if (UV) e.uv.push(UV.getX(i), UV.getY(i)); else e.uv.push(0, 0);
        }
      });
    };
    const walk = (o) => o.children.forEach((c) => { if (c.userData.live) { live.push(c); return; } if (c.isMesh) eat(c); walk(c); });
    walk(G);
    const out = new T.Group(); out.position.copy(G.position); out.rotation.copy(G.rotation); if (keepScale) out.scale.copy(G.scale);
    by.forEach((e) => {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(e.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(e.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(e.uv, 2));
      g.userData.parts = e.parts; out.add(mesh(g, e.mt, e.cast, e.recv));
    });
    live.forEach((c) => { c.updateMatrixWorld(true); m4.multiplyMatrices(inv, c.matrixWorld); c.parent.remove(c); m4.decompose(c.position, c.quaternion, c.scale); out.add(c); });
    return out;
  }

  // 擺設表的一棟照風格表換成這裡的樣子：牆、頂、瓦、柱照對照表換；沒寫的照風格表的比例挑；高矮乘 tall
  function styled(B, St, seed) {
    const r = ART.rng(seed), pickW = (tbl) => { const ks = Object.keys(tbl || {}); let x = r() * ks.reduce((s, k) => s + tbl[k], 0); return ks.find((k) => (x -= tbl[k]) < 0) || ks[0]; };
    const o = Object.assign({}, B), map = (m, k) => (m && m[k]) || k;
    o.wall = map(St.wallMap, B.wall || pickW(St.walls));
    const rt = B.roof ? B.roof[0] : pickW(St.roofs), rf = B.roof || [rt, 0.9, 0.28];
    o.roof = [map(St.roofMap, rt), rf[1], rf[2]];
    o.tile = map(St.tileMap, B.tile || pickW(St.tiles));
    o.posts = map(St.postMap, B.posts || 'wood');
    o.h = B.h * (St.tall || 1);
    const up = (u, w0) => u && Object.assign({}, u, { wall: map(St.wallMap, u.wall || w0), roof: [map(St.roofMap, u.roof[0]), u.roof[1], u.roof[2]], h: u.h * (St.tall || 1), upper: up(u.upper, u.wall || w0) });   // DEV-ART3-i：上層可以再疊上層
    o.upper = up(B.upper, o.wall);
    return o;
  }

  // 一棟房子（DEV-ART3-d 打磨）：台基或勒腳、牆身（正面往裡縮，柱、枋、門框、門檻、窗框、窗台凸出來）、匾額、支摘窗或雨搭、
  // 屋頂（八種形式）＋封簷板、椽頭、正脊、垂脊、吻獸、寶頂；上層有欄杆。零件併批次（每棟約十個 draw call）。回傳群組與外框（外框照原本的算法，不跟著零件變）
  const INSET = 0.07;
  function house(W, B0, pal, seed) {
    const St = W.style, B = styled(B0, St, seed), G0 = new T.Group(), base = B.base || 0, rank = B.posts === 'red' || B.door === 'gate' ? 2 : B.tile === 'thatch' || B.tile === 'plank' ? 0 : 1;
    const stoneM = matC(W, 'plinth', () => phong({ map: rep(St.plinth || 'stone', pal) })), trim = matC(W, 'trim:' + B.posts, () => phong({ map: rep(B.posts === 'red' ? 'lacquer' : 'timber', pal) }));
    const darkM = matC(W, 'dark', () => phong({ color: 0x1e1712 }));
    let G = G0;   // DEV-ART3-i：上層蓋在自己的群組裡（出挑：整層往前挪 jut）
    if (base) {
      blk(G, B.w + 0.6, base, B.d + 0.6, 0, base / 2, 0, stoneM);
      const sw = Math.min(1.8, B.w * 0.5); blk(G, sw, base * 0.5, 0.3, 0, base * 0.25, B.d / 2 + 0.45, stoneM); blk(G, sw + 0.3, base * 0.08, 0.06, 0, base - 0.04, B.d / 2 + 0.31, darkM, false);
    }
    const body = (Bx, y0, sd, isUp) => {
      const F = ART.face(Bx, pal, 'front', sd), Sd = ART.face(Bx, pal, 'side', sd + 1), Bk = ART.face(Bx, pal, 'back', sd + 2);
      const m = (f) => { const mt = phong(Object.assign({ map: tx(f.map), emissiveMap: tx(f.emi), emissive: 0xffffff, emissiveIntensity: 0 }, WTAG ? { name: WTAG } : {})); W.winMats.push(mt); return mt; };
      const top = matC(W, 'top', () => phong({ color: 0x2a2420 })), w = Bx.w, h = Bx.h, d = Bx.d, fz = d / 2 - INSET;
      const ms = m(Sd), bx = mesh(new T.BoxGeometry(w, h, d - INSET), [ms, ms, top, top, m(F), m(Bk)]); bx.position.set(0, y0 + h / 2, -INSET / 2); G.add(bx);
      if (!base && !isUp) blk(G, w + 0.08, 0.32, d - INSET + 0.08, 0, 0.16, -INSET / 2, stoneM);   // 勒腳
      // 柱：四角，紅柱的正面另加兩根；柱礎
      const cx = [-w / 2 + 0.05, w / 2 - 0.05].concat(Bx.posts === 'red' ? [-w * 0.2, w * 0.2] : []);
      cx.forEach((x) => { blk(G, 0.16, h, 0.16, x, y0 + h / 2, fz + 0.04, trim); if (!isUp) blk(G, 0.24, 0.1, 0.24, x, y0 + 0.05, fz + 0.04, stoneM); });
      blk(G, w + 0.12, 0.15, 0.14, 0, y0 + h - 0.09, fz + 0.06, trim);   // 額枋
      if (rank === 2) cx.forEach((x) => blk(G, 0.34, 0.08, 0.12, x, y0 + h - 0.2, fz + 0.08, trim));   // 雀替
      // 門窗：位置跟貼圖同一張表（ART.openings）
      ART.openings(Bx, 'front').forEach((q, i) => {
        const x = q.x, yb = y0 + q.y, qw = q.w, qh = q.h;
        if (q.k === 'door') {
          [-1, 1].forEach((sx) => blk(G, 0.1, qh + 0.06, 0.22, x + sx * (qw / 2 + 0.05), yb + qh / 2, fz + 0.08, trim));   // 門框：凸出牆面約 0.18，側光時在門上投一道影
          blk(G, qw + 0.3, 0.12, 0.22, x, yb + qh + 0.06, fz + 0.08, trim);
          if (q.kind !== 'shop') blk(G, qw + 0.06, 0.1, 0.22, x, yb + 0.05, fz + 0.08, trim);   // 門檻
          else blk(G, qw - 0.1, 0.42, 0.3, x, yb + 0.21, fz + 0.12, trim);   // 櫃台
          if (Bx.sign && !isUp) {
            const sw = Math.min(qw + 0.5, w * 0.62), c = matC(W, 'sign' + Bx.sign, () => phong({ map: tx(ART.plaque(Bx.sign, pal, Math.round(sw * PPU), Math.round(0.34 * PPU))) }));
            const pq = mesh(new T.BoxGeometry(sw, 0.34, 0.06), [trim, trim, trim, trim, c, trim]); pq.position.set(x, Math.min(y0 + h - 0.36, yb + qh + 0.32), fz + 0.12); G.add(pq);
          }
        } else {
          const z = fz + 0.04;
          blk(G, qw + 0.1, 0.05, 0.12, x, yb + qh + 0.025, z, trim); blk(G, qw + 0.18, 0.05, 0.18, x, yb - 0.03, z + 0.03, trim);
          [-1, 1].forEach((sx) => blk(G, 0.05, qh, 0.12, x + sx * (qw / 2 + 0.025), yb + qh / 2, z, trim));
          const v = (sd + i * 3) % 3;
          if (v === 0) { const a = blk(G, qw + 0.34, 0.035, 0.32, x, yb + qh + 0.12, z + 0.1, trim); a.rotation.x = 0.42; }   // 雨搭
          else if (v === 1 && !isUp) { const p = new T.Group(); p.position.set(x, yb + qh, z + 0.04); p.rotation.x = -0.55; blk(p, qw, qh * 0.55, 0.035, 0, -qh * 0.275, 0, trim); G.add(p); }   // 支摘窗：上扇撐開
        }
      });
    };
    const roof = (Bx, y0, sd, inner) => {
      const [type, h2, o2] = Bx.roof, kind = B.tile || 'tile', sl = Math.hypot(Bx.d / 2 + o2, h2);
      const rt = phong({ map: tx(ART.roofTex(kind, pal, Math.round((Bx.w + 2 * o2) * PPU), Math.round(sl * PPU), sd, B.broken)), side: T.DoubleSide });
      const gc = phong({ map: tx(ART.face({ w: Bx.d, d: Bx.d, h: h2, wall: Bx.wall || B.wall, posts: B.posts, gable: 1 }, pal, 'back', sd + 5).map), side: T.DoubleSide });
      const geo = roofGeo(type, Bx.w, Bx.d, h2, o2, inner), M = geo.userData.meta, r = mesh(geo, [rt, gc]); r.position.y = y0; G.add(r);
      const C = pal[kind] || pal.tile, ridgeM = matC(W, 'ridge:' + kind, () => phong({ map: rep(kind === 'thatch' ? 'thatchroll' : 'ridge', pal), color: kind === 'thatch' || kind === 'plank' ? 0xffffff : new T.Color(C[1]).multiplyScalar(2.2) }));
      const up = (p, dy) => [p[0], p[1] + y0 + (dy || 0), p[2]], thick = kind === 'thatch' ? 0.2 : 0.1;
      // 封簷板（簷口的厚度）、椽頭（正面一排）
      M.eaves.forEach((pts, k) => {
        for (let i = 2; i < pts.length; i += 2) beam(G, up(pts[i - 2], -thick / 2), up(pts[i], -thick / 2), thick, kind === 'thatch' ? 0.2 : 0.06, kind === 'thatch' ? ridgeM : trim);
        if (k === 0 && kind !== 'thatch' && type !== 'shed') for (let i = 0; i < pts.length - 1; i++) for (let f = 0.25; f < 1; f += 0.5) {
          const a = pts[i], b = pts[i + 1], p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
          blk(G, 0.06, 0.06, 0.2, p[0], p[1] + y0 - thick - 0.03, p[2] - 0.1, darkM, false);
        }
      });
      if (kind === 'thatch') { if (M.ridge) beam(G, up(M.ridge[0], 0.02), up(M.ridge[1], 0.02), 0.2, 0.32, ridgeM); return; }
      if (M.ridge) {
        const ra = up(M.ridge[0], 0.06), rb = up(M.ridge[1], 0.06); beam(G, ra, rb, rank ? 0.2 : 0.15, 0.22, ridgeM);
        [ra, rb].forEach((p, k) => { const sx = k ? 1 : -1;   // 正脊兩端：大屋是吻獸（翹起的一截＋捲尾），小屋是翹頭
          if (rank === 2) { blk(G, 0.16, 0.42, 0.2, p[0] - sx * 0.04, p[1] + 0.16, p[2], ridgeM).rotation.z = -sx * 0.18; blk(G, 0.22, 0.1, 0.18, p[0] + sx * 0.04, p[1] + 0.38, p[2], ridgeM); }
          else blk(G, 0.14, 0.24, 0.18, p[0], p[1] + 0.08, p[2], ridgeM).rotation.z = -sx * 0.4; });
      }
      M.hips.forEach((h, k) => {
        const a = up(h[0], 0.04), b = up(h[1], 0.04); beam(G, a, b, 0.1, 0.13, ridgeM);
        if (rank === 2 && h[1][1] < h[0][1]) for (let j = 1; j <= 2; j++) { const f = 0.78 + j * 0.06; blk(G, 0.08, 0.1, 0.08, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + 0.08, a[2] + (b[2] - a[2]) * f, ridgeM); }   // 脊獸
      });
      if (M.apex) { const p = up(M.apex); blk(G, 0.22, 0.14, 0.22, p[0], p[1] + 0.06, p[2], ridgeM); const f = mesh(new T.SphereGeometry(0.13, 6, 4), ridgeM); f.position.set(p[0], p[1] + 0.24, p[2]); G.add(f); }
    };
    body(B, base, seed);
    roof(B, base + B.h, seed + 3, B.upper ? B.upper.d : 0);
    let top = base + B0.h + B0.roof[1], y1 = base + B.h, P = B, jz = 0, k = 0, t0 = base + B0.h;   // t0：外框照原本的算法（不乘風格表的 tall）
    // 上層（可以一層層疊：九尾樓三層）；jut＝整層往前（巷子那邊）出挑多少，下面加兩根斜撐（DEV-ART3-i）
    for (let U1 = B.upper, U0 = B0.upper; U1; P = U1, y1 += U1.h, U1 = U1.upper, U0 = U0.upper, k++) {
      const U = Object.assign({ posts: 'wood' }, U1), zr = U.d / 2 + 0.22, j = U0.jut || 0;
      G = new T.Group(); G.position.z = jz + j; G0.add(G);
      body(U, y1, seed + 7 + k * 5, true); roof(U, y1 + U.h, seed + 9 + k * 5, U1.upper ? U1.upper.d : 0);
      // 上層欄杆（立在下一層的簷上）
      const yb = y1 + P.roof[1] * 0.55;
      [0.14, 0.42].forEach((y) => blk(G, U.w + 0.3, 0.05, 0.06, 0, yb + y, zr, trim));
      for (let x = -U.w / 2 - 0.1; x <= U.w / 2 + 0.12; x += 0.36) blk(G, 0.05, 0.42, 0.05, x, yb + 0.21, zr, trim);
      if (j > 0) { blk(G, U.w + 0.1, 0.12, U.d, 0, y1 - 0.06, 0, trim); [-1, 1].forEach((sx) => beam(G0, [sx * (U.w / 2 - 0.15), y1 - 0.75, P.d / 2 + jz - 0.05], [sx * (U.w / 2 - 0.15), y1 - 0.05, jz + j + U.d / 2 - 0.1], 0.1, 0.1, trim)); }
      jz += j; t0 += U0.h; top = t0 + U0.roof[1];
    }
    G = G0;
    const o = B0.roof[2], out = bake(G0); out.position.set(B0.x, 0, B0.z);
    return { g: out, box: [B0.x - B0.w / 2 - o, 0, B0.z - B0.d / 2 - o, B0.x + B0.w / 2 + o, top + 0.2, Math.max(B0.z + B0.d / 2 + o, B0.z + jz + 0.4)] };
  }

  // 立牌：腳在原點、面向鏡頭（往後仰 pitch）
  function standee(c, w, h, tilt) {
    const g = new T.PlaneGeometry(w, h); g.translate(0, h / 2, 0);
    const m = mesh(g, phong({ map: tx(c), alphaTest: 0.5, side: T.DoubleSide }), true, false);
    if (tilt) { m.rotation.x = -tilt; face(m, BY); }   // 往後仰的（人、樹、草）才轉向鏡頭；直立的旗、板、架照街擺
    return m;
  }
  const LGEO = {};
  function lantern(W, parent, x, y, z, s, pal, col) {   // col：燈籠的顏色（DEV-ART3-i：青、昏黃；不給＝朱紅）
    if (W.A.cam.ortho) return lanternI(W, parent, x, y, z, s, pal, col);
    const piv = new T.Group(); piv.position.set(x, y, z);
    const str = mesh(new T.BoxGeometry(0.03, 0.22 * s, 0.03), phong({ color: 0x1a120c }), false); str.position.y = -0.11 * s; piv.add(str);
    const mt = phong({ color: new T.Color(col || pal.lantern), emissive: new T.Color(col ? new T.Color(col).multiplyScalar(1.15) : 0xe04a28), emissiveIntensity: 0.1 });
    const b = mesh(new T.CylinderGeometry(0.15 * s, 0.15 * s, 0.34 * s, 6), mt, false); b.position.y = -0.4 * s; piv.add(b);
    const cap = mesh(new T.BoxGeometry(0.22 * s, 0.05 * s, 0.22 * s), phong({ color: 0x1a120c }), false); cap.position.y = -0.22 * s; piv.add(cap);
    piv.userData.live = 1; parent.add(piv); W.lanterns.push(piv); W.lampMats.push(mt);
    return piv;
  }
  // B1：正交那一區的燈籠——同一份幾何（大小用縮放）、材質共用，造完一起換成一批（instOf）：繩、燈身（照顏色）、蓋各一個 draw call，照樣會晃
  function lanternI(W, parent, x, y, z, s, pal, col) {
    const piv = new T.Group(); piv.position.set(x, y, z); piv.scale.setScalar(s);
    const g = LGEO.g || (LGEO.g = { s: new T.BoxGeometry(0.03 / 1, 0.22, 0.03), b: new T.CylinderGeometry(0.15, 0.15, 0.34, 6), c: new T.BoxGeometry(0.22, 0.05, 0.22) });
    const dk = phong({ color: 0x1a120c }), mt = phong({ color: new T.Color(col || pal.lantern), emissive: new T.Color(col ? new T.Color(col).multiplyScalar(1.15) : 0xe04a28), emissiveIntensity: 0.1 });
    const str = mesh(g.s, dk, false); str.position.y = -0.11; piv.add(str);
    const b = mesh(g.b, mt, false); b.position.y = -0.4; piv.add(b);
    const cap = mesh(g.c, dk, false); cap.position.y = -0.22; piv.add(cap);
    piv.userData.live = 1; parent.add(piv); W.lanterns.push(piv); W.lampMats.push(mt);
    return piv;
  }
  // B1：一堆同幾何、同材質、會動的 mesh 換成 InstancedMesh：原本的 mesh 留著當代理（位置、晃動照舊算；layers 關掉不畫），畫之前把矩陣抄過去（syncInst）
  function instOf(W, meshes) {
    const by = new Map();
    meshes.forEach((m) => { const k = m.geometry.uuid + m.material.uuid; let e = by.get(k); if (!e) by.set(k, (e = [])); e.push(m); });
    by.forEach((list) => {
      const im = new T.InstancedMesh(list[0].geometry, list[0].material, list.length); im.castShadow = false; im.receiveShadow = list[0].receiveShadow; im.frustumCulled = false; im.userData.o3ov = 1;
      list.forEach((m) => m.layers.disableAll()); W.scene.add(im); W.inst.push({ im, list });
    });
  }
  function syncInst(W) {
    const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    (W.inst || []).forEach(({ im, list }) => { let n = 0; list.forEach((m) => { if (!m.visible || !m.parent || !shown(m.parent) || n >= im.instanceMatrix.count) return; m.updateWorldMatrix(true, false); im.setMatrixAt(n++, m.matrixWorld); }); im.count = n; im.instanceMatrix.needsUpdate = true; });
  }

  // DEV-ART3-i 地面高低：A.levels＝[{ r: [x0, z0, x1, z1], h: 高 }…]；h 是 [低, 高] 的是台階（沿 ax＝'x'／'z' 從 r 的起點往終點升，steps 級）。回傳 (x, z) 站的高度
  // DEV-ART3-j：加上連續的高低（levels 裡 k:'mound' 的坡與凹地、water 挖出的溪槽；W.hy，js/stage3d_terrain.js），地面跟著起伏；平台、台階照舊疊在上面
  function hAt(W, x, z) {
    const L = W.A.levels, c = W.hy ? W.hy(x, z) : 0; if (!L) return c;
    let y = 0;
    L.forEach((q) => { const r = q.r; if (q.k || x < r[0] || x > r[2] || z < r[1] || z > r[3]) return;
      if (!Array.isArray(q.h)) { y = Math.max(y, q.h); return; }
      const t = q.ax === 'z' ? (z - r[1]) / (r[3] - r[1]) : (x - r[0]) / (r[2] - r[0]), n = q.steps || 3, u = q.rev ? 1 - t : t;
      y = Math.max(y, q.h[0] + (q.h[1] - q.h[0]) * Math.min(n, Math.floor(u * n) + 1) / n); });
    return y + c;
  }
  // 地面高低的樣子：平台＝頂面貼同一張地面圖（接得上）、四邊石砌；台階＝一級級的石塊
  function levelsOf(W, scene) {
    const A = W.A, Gd = A.ground, sm = matC(W, 'lvside', () => phong({ map: rep(W.St.plinth || 'stone', W.pal) })), G = new T.Group();
    W.grounds = [W.ground];
    (A.levels || []).forEach((q) => {
      if (q.k) return;   // DEV-ART3-j：坡與凹地是地面本身的起伏（groundGeo），不另外砌
      const r = q.r, w = r[2] - r[0], d = r[3] - r[1];
      if (!Array.isArray(q.h)) {
        const g = new T.PlaneGeometry(w, d), uv = g.attributes.uv, P = g.attributes.position;
        for (let i = 0; i < uv.count; i++) { const wx = r[0] + w / 2 + P.getX(i), wz = r[1] + d / 2 - P.getY(i); uv.setXY(i, (wx - Gd.x0) / Gd.w, 1 - (wz - Gd.z0) / Gd.d); }
        const top = mesh(g, W.groundMat, false, true); top.rotation.x = -Math.PI / 2; top.position.set(r[0] + w / 2, q.h + 0.002, r[1] + d / 2); scene.add(top); W.grounds.push(top);
        G.add(mesh(boxU(w, q.h, d), sm)); G.children[G.children.length - 1].position.set(r[0] + w / 2, q.h / 2 - 0.004, r[1] + d / 2);
        return;
      }
      const n = q.steps || 3;
      for (let i = 0; i < n; i++) {
        const hh = q.h[0] + (q.h[1] - q.h[0]) * (i + 1) / n, f0 = q.rev ? 1 - (i + 1) / n : i / n;
        const bx = q.ax === 'z' ? [w, d / n] : [w / n, d], cx = q.ax === 'z' ? r[0] + w / 2 : r[0] + w * (f0 + 0.5 / n), cz = q.ax === 'z' ? r[1] + d * (f0 + 0.5 / n) : r[1] + d / 2;
        G.add(mesh(boxU(bx[0], hh, bx[1]), sm)); G.children[G.children.length - 1].position.set(cx, hh / 2, cz);
      }
    });
    if (G.children.length) scene.add(bake(G));
  }
  // DEV-ART3-i 外掛擺件拿到的工具（js/stage3d_kit.js 等檔的 SD.PROPS 用）
  function kitOf(W, A, pal, G, add, tilt) {
    return { W, A, pal, T, G, add, tilt, mesh, phong, tx, rep: (k) => rep(k, pal), boxU, cylU, standee, beam, blk, matC: (k, f) => matC(W, k, f), roofGeo, house: (B, sd) => house(W, B, pal, sd),
      lantern: (parent, x, y, z, s, col) => lantern(W, parent, x, y, z, s, pal, col), wood: matC(W, 'wood', () => phong({ map: rep('timber', pal) })), dark: matC(W, 'dark2', () => phong({ color: 0x2a1e14 })), ART, SS };
  }

  // 擺件
  const TUFT = {};
  // layout80：燈柱（JSON lamps post:true）一種一個 InstancedMesh：方柱 2.6、橫臂 0.56；燈籠掛在臂端（lantern → 正交區的 instOf）
  function postsI(W, A, pal) {
    const dark = matC(W, 'dark2', () => phong({ color: 0x2a1e14 })), P = A.posts, m4 = new T.Matrix4();
    [[new T.BoxGeometry(0.14, 2.6, 0.14), 0, 1.3], [new T.BoxGeometry(0.56, 0.07, 0.07), 0.24, 2.52]].forEach(([g, dx, y]) => {
      const im = new T.InstancedMesh(g, dark, P.length); im.castShadow = true; im.receiveShadow = true;
      P.forEach((q, i) => { const s = snap(A, q[0], q[1]); im.setMatrixAt(i, m4.makeTranslation(s[0] + dx, hAt(W, q[0], q[1]) + y, s[1])); });
      im.instanceMatrix.needsUpdate = true; im.userData.posts = 1; W.scene.add(im);
    });
    P.forEach((q) => { const s = snap(A, q[0], q[1]); lantern(W, W.scene, s[0] + 0.46, hAt(W, q[0], q[1]) + 2.5, s[1], 1.5, pal); });
  }
  function prop(W, A, pal, p, seed, flat) {   // flat：不墊地面高低（別的物件裡的零件，座標是自己的）
    const [k0] = p, [x, z] = snap(A, p[1], p[2]), k = (W.style.propMap || {})[k0] || k0, G = new T.Group(); G.position.set(x, 0, z);   // DEV-ART3-d：風格表可以把擺件換成這裡的（樹→松、草→枯草…）
    const tilt = A.cam.pitch * Math.PI / 180, add = (m, px, py, pz) => { m.position.set(px || 0, py || 0, pz || 0); G.add(m); return m; };
    const wood = matC(W, 'wood', () => phong({ map: rep('timber', pal) })), dark = matC(W, 'dark2', () => phong({ color: 0x2a1e14 }));
    const postM = (h, px, pz, mt) => add(mesh(new T.BoxGeometry(0.14, h, 0.14), mt || wood), px, h / 2, pz);
    switch (k) {
      case 'awning': { const [w, d, c1, c2] = p.slice(3), c = ART.cnv(32, 16); const g = c.getContext('2d'); for (let i = 0; i < 32; i += 4) { g.fillStyle = (i / 4) % 2 ? c2 : c1; g.fillRect(i, 0, 4, 16); } g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, 14, 32, 2);
        const t = tx(c, true), pl = new T.PlaneGeometry(w, d); const uv = pl.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * w / 2);
        const a = add(mesh(pl, phong({ map: t, side: T.DoubleSide })), 0, 1.75, 0); a.rotation.x = -Math.PI / 2 + 0.42; postM(1.7, -w / 2 + 0.1, d / 2 - 0.05); postM(1.7, w / 2 - 0.1, d / 2 - 0.05); break; }
      case 'flag': { postM(2.8, 0, 0); const f = add(standee(ART.standTex(p[3], pal), 0.875, 1.375), 0.5, 1.2, 0.02); f.userData.live = 1; W.flags.push(f); break; }
      case 'crate': { const s = p[3] || 0.6; add(mesh(boxU(s, s, s), phong({ map: rep('crate', pal) })), 0, s / 2, 0).rotation.y = (seed % 7) * 0.2; break; }
      case 'barrel': add(mesh(cylU(0.26, 0.24, 0.62, 8), phong({ map: rep('timber', pal) })), 0, 0.31, 0); break;
      case 'jar': add(mesh(new T.CylinderGeometry(0.16, 0.22, 0.48, 7), phong({ color: 0x4a3426 })), 0, 0.24, 0); break;
      case 'bench': add(mesh(boxU(1.2, 0.36, 0.34), wood), 0, 0.18, 0); break;
      case 'board': add(standee(ART.standTex('board', pal), 1.75, 1.25), 0, 0.2, 0); postM(1.4, -0.75, -0.05); postM(1.4, 0.75, -0.05); break;
      case 'hang': lantern(W, G, 0, p[2], 0, p[5] || 1.5, pal, p[4]); G.position.set(x, 0, p[3]); break;   // DEV-ART3-i：[種, x, 高, z, 顏色, 大小]   // [種, x, 高, z]（DEV-ART3-d：原本讀錯欄，燈籠一直沒擺出來）
      case 'lamppost': { postM(2.6, 0, 0, dark); add(mesh(new T.BoxGeometry(0.56, 0.07, 0.07), dark), 0.24, 2.52, 0); lantern(W, G, 0.46, 2.5, 0, 1.5, pal); break; }
      case 'lion': { const st = phong({ map: rep('stone', pal) }); add(mesh(boxU(0.55, 0.3, 0.55), st), 0, 0.15, 0); add(mesh(boxU(0.4, 0.45, 0.4), st), 0, 0.52, 0); add(mesh(boxU(0.34, 0.3, 0.3), st), 0, 0.88, 0.04); break; }
      case 'stable': { [[-1, -0.9], [1, -0.9], [-1, 0.9], [1, 0.9]].forEach(([a, b]) => postM(1.7, a, b)); const r = add(mesh(roofGeo('gable', 2.2, 2.0, 0.6, 0.15), [phong({ map: tx(ART.roofTex('plank', pal, 40, 20, 5)), side: T.DoubleSide }), dark]), 0, 1.7, 0);
        add(mesh(boxU(1.2, 0.3, 0.4), wood), 0, 0.15, 0.6); break; }
      case 'censer': { const bz = phong({ color: 0x4a3a22, specular: 0x332211, shininess: 20 }); add(mesh(new T.CylinderGeometry(0.28, 0.22, 0.4, 8), bz), 0, 0.42, 0); [-0.15, 0.15].forEach((a) => add(mesh(new T.BoxGeometry(0.06, 0.24, 0.06), bz), a, 0.12, 0)); add(mesh(new T.BoxGeometry(0.02, 0.3, 0.02), phong({ color: 0xc9b48a })), 0.05, 0.75, 0); break; }
      case 'statue': { const st = phong({ color: 0x4a4744 }); add(mesh(boxU(1.1, 0.32, 0.38), st), 0, 0.16, 0).rotation.y = 0.3; add(mesh(boxU(0.32, 0.32, 0.32), st), 0.75, 0.16, 0.35); add(mesh(boxU(0.6, 0.5, 0.5), phong({ color: 0x3a3835 })), -0.9, 0.25, -0.5); break; }
      case 'forge': {
        [[-1.1, -0.9], [1.1, -0.9], [-1.1, 0.9], [1.1, 0.9]].forEach(([a, b]) => postM(2.1, a, b));
        add(mesh(roofGeo('gable', 2.4, 2.0, 0.7, 0.2), [phong({ map: tx(ART.roofTex('plank', pal, 45, 20, 8)), side: T.DoubleSide }), dark]), 0, 2.1, 0);
        add(mesh(boxU(1.2, 0.9, 1.0), phong({ map: rep('brick', pal) })), 0, 0.45, -0.3);
        const fm = phong({ color: 0x3a1408, emissive: new T.Color(0xff6a20), emissiveIntensity: 1 }); add(mesh(new T.BoxGeometry(0.5, 0.3, 0.04), fm, false), 0, 0.55, 0.22); W.fires.push(fm);
        add(mesh(boxU(0.45, 3.4, 0.45), phong({ map: rep('brick', pal) })), 0.3, 1.7, -0.6); break; }
      case 'anvil': { const ir = phong({ color: 0x2c2e32, specular: 0x444444, shininess: 30 }); add(mesh(boxU(0.3, 0.4, 0.3), wood), 0, 0.2, 0); add(mesh(new T.BoxGeometry(0.6, 0.18, 0.26), ir), 0, 0.49, 0); break; }
      case 'rack': add(standee(ART.standTex('rack', pal), 1.5, 1.375), 0, 0, 0); break;
      case 'coal': case 'ore': case 'ashheap': case 'slag': { const r = p[3] || 0.55, kind = k === 'ashheap' ? 'ash' : 'slag', m = add(mesh(new T.ConeGeometry(r, r * 0.8, 7), phong({ map: rep(kind, pal), flatShading: true, color: k === 'ore' ? 0x9a9aa0 : 0xffffff })), 0, r * 0.4, 0); m.rotation.y = seed; break; }
      case 'dryrack': add(standee(ART.standTex('dryrack', pal), 2, 1.125), 0, 0, 0); break;
      case 'cauldron': { const bz = phong({ color: 0x3e4a36, specular: 0x223322, shininess: 20 }); add(mesh(new T.CylinderGeometry(0.4, 0.3, 0.5, 8), bz), 0, 0.5, 0); [-0.2, 0.2].forEach((a) => add(mesh(new T.BoxGeometry(0.07, 0.3, 0.07), bz), a, 0.15, 0)); const fm = phong({ color: 0x3a1408, emissive: new T.Color(0xff7a30), emissiveIntensity: 1 }); add(mesh(new T.BoxGeometry(0.3, 0.12, 0.3), fm, false), 0, 0.12, 0); W.fires.push(fm); break; }
      case 'hides': add(standee(ART.standTex('hides', pal), 1.625, 1.375), 0, 0, 0); break;
      case 'vat': add(mesh(cylU(0.4, 0.36, 0.5, 9), phong({ map: rep('timber', pal) })), 0, 0.25, 0); break;
      case 'cart': { add(mesh(boxU(1.4, 0.4, 0.8), wood), 0, 0.6, 0); add(mesh(new T.ConeGeometry(0.4, 0.3, 6), phong({ map: rep('slag', pal), flatShading: true })), 0, 0.92, 0); [-0.45, 0.45].forEach((b) => { const w = add(mesh(new T.CylinderGeometry(0.34, 0.34, 0.08, 10), dark), 0, 0.34, b); w.rotation.x = Math.PI / 2; }); add(mesh(new T.BoxGeometry(1.2, 0.06, 0.06), wood), 1.2, 0.5, 0).rotation.z = 0.2; break; }
      case 'woodpile': { const lg = tx(ART.repTex('log', pal), true); add(mesh(boxU(1.4, 0.7, 0.5), [wood, wood, wood, wood, phong({ map: lg }), wood]), 0, 0.35, 0); break; }
      case 'tree': case 'deadtree': add(standee(A.cam.ortho ? TUFT[pal.id + k + seed % 2] || (TUFT[pal.id + k + seed % 2] = ART.standTex(k, pal, seed % 2 + 1)) : ART.standTex(k, pal, seed), 2.5, 3.5, tilt * 0.6), 0, 0, 0); break;   // B1：正交那一區樹各留兩種
      case 'tuft': add(standee(A.cam.ortho ? TUFT[pal.id + seed % 3] || (TUFT[pal.id + seed % 3] = ART.standTex('tuft', pal, seed % 3 + 1)) : ART.standTex('tuft', pal, seed), 0.75, 0.5, tilt), 0, 0, 0).castShadow = false; break;   // B1：正交那一區草叢只留三種（同一張貼圖才併得成一批）
      case 'kiln': {
        const r = p[3] || 1.1, br = phong({ map: rep('brick', pal) });
        add(mesh(cylU(r, r * 1.08, r * 0.8, 10), br), 0, r * 0.4, 0); add(mesh(new T.SphereGeometry(r, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), br), 0, r * 0.8, 0);
        add(mesh(cylU(0.18, 0.22, r * 0.9, 6), br), r * 0.2, r * 1.9, 0);
        const fm = phong({ color: 0x3a1408, emissive: new T.Color(0xff6a20), emissiveIntensity: 1 }); add(mesh(new T.BoxGeometry(r * 0.5, r * 0.4, 0.05), fm, false), 0, r * 0.24, r * 1.06); W.fires.push(fm); break; }
      case 'shack': { const B = { w: 2.7, d: 2.1, h: 1.9, wall: 'wood', roof: ['shed', 0.9, 0.3], tile: 'plank', posts: 'wood', door: 'plain', wins: 1 }; const hs = house(W, Object.assign({ x: 0, z: 0 }, B), pal, seed); G.add(hs.g); const ld = add(standee(ART.standTex('laundry', pal), 2.4, 1.65), 2.1, 0, 0.8); if (A.cam.ortho) { ld.rotation.y = BY; ld.scale.set(16 / PLh(A.cam), 16 / PLv(A.cam), 1); } break; }
      case 'barrier': { postM(1.2, 0, -1.4, dark); postM(1.2, 0, 1.4, dark); const c = ART.cnv(32, 4), g = c.getContext('2d'); for (let i = 0; i < 32; i += 4) { g.fillStyle = (i / 4) % 2 ? '#d8cdb5' : '#a8332a'; g.fillRect(i, 0, 4, 4); } add(mesh(new T.BoxGeometry(0.12, 0.12, 3.2), phong({ map: tx(c, true) })), 0, 1.0, 0); break; }   // layout80：稅卡橫木（南北向，JSON tax_barrier）
      case 'booth': { const bt = { w: 2.6, d: 2.4, h: 2.0, wall: 'wood', roof: ['overhang', 0.75, 0.25], tile: 'tile', posts: 'wood', door: 'plain', wins: 1 }, hs = house(W, Object.assign({ x: 0, z: 0 }, bt), pal, seed); G.add(hs.g); postM(3.0, -1.6, 1.0, dark); add(standee(ART.standTex('star', pal), 1.1, 1.7), -1.0, 1.3, 1.02); break; }   // layout80：稅卡小屋（JSON taxbooth）
      case 'toll': { postM(1.2, -1.4, 0, dark); postM(1.2, 1.4, 0, dark); const c = ART.cnv(32, 4), g = c.getContext('2d'); for (let i = 0; i < 32; i += 4) { g.fillStyle = (i / 4) % 2 ? '#d8cdb5' : '#a8332a'; g.fillRect(i, 0, 4, 4); } add(mesh(new T.BoxGeometry(3.0, 0.16, 0.16), phong({ map: tx(c) })), 0, 1.1, 0);
        const bt = { w: 2.0, d: 1.6, h: 2.0, wall: 'wood', roof: ['overhang', 0.75, 0.25], tile: 'tile', posts: 'wood', door: 'plain', wins: 1 }, hs = house(W, Object.assign({ x: 0, z: 0 }, bt), pal, seed); hs.g.position.set(0.7, 0, -1.9); G.add(hs.g);
        postM(3.0, -1.6, -0.4, dark); add(standee(ART.standTex('star', pal), 1.1, 1.7), -1.0, 1.3, -0.38); break; }
      // 赤石廢礦
      case 'headframe': { [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.6], [0.8, 0.6]].forEach(([a, b]) => postM(4, a, b)); [1.4, 2.8, 3.9].forEach((y) => { add(mesh(new T.BoxGeometry(1.8, 0.12, 0.12), wood), 0, y, 0.6); add(mesh(new T.BoxGeometry(0.12, 0.12, 1.4), wood), -0.8, y, 0); add(mesh(new T.BoxGeometry(0.12, 0.12, 1.4), wood), 0.8, y, 0); });
        const wh = add(mesh(new T.CylinderGeometry(0.45, 0.45, 0.1, 12), dark), 0, 4.2, 0); wh.rotation.x = Math.PI / 2; add(mesh(new T.BoxGeometry(0.03, 2.6, 0.03), phong({ color: 0x8a8d90 })), 0.45, 2.9, 0); break; }
      case 'minecart': { const ir = phong({ color: 0x3a3c40, specular: 0x333333, shininess: 20 }); add(mesh(boxU(0.9, 0.5, 0.6), ir), 0, 0.45, 0).rotation.y = 0.6; add(mesh(new T.ConeGeometry(0.32, 0.26, 6), phong({ map: rep('slag', pal), flatShading: true })), 0, 0.78, 0); break; }
      case 'timber': for (let i = 0; i < 3; i++) add(mesh(boxU(1.6, 0.16, 0.16), wood), 0, 0.08 + i * 0.16, i * 0.1 - 0.1).rotation.y = i * 0.1; break;
      case 'hut': { const B = { w: p[3], d: p[4], h: 1.6, wall: 'mud', roof: ['thatch', 0.9, 0.3], tile: 'thatch', posts: 'wood', door: 'plain', wins: 1 }; const hs = house(W, Object.assign({ x: 0, z: 0 }, B), pal, seed); G.add(hs.g); break; }
      case 'laundry': add(standee(ART.standTex('laundry', pal), 2, 1.375), 0, 0, 0); break;
      case 'rock': { const m = add(mesh(new T.DodecahedronGeometry(p[3], 0), phong({ map: rep(A.pal === 'chishi' ? 'rock' : 'stone', pal), flatShading: true })), 0, p[3] * 0.5, 0); m.rotation.set(seed, seed * 2, 0); m.scale.y = 0.7; break; }
      // DEV-ART3-d 渡陰關（關城）：城牆（條石、垛口、門洞）、關樓、旗、松、火盆、拒馬、望樓
      case 'citywall': {   // [種, x, z, 長, 高, 厚, 門洞寬]：沿 x 一段城牆，中間留門洞
        const [L, h, th, gw] = [p[3], p[4], p[5], p[6] || 0], wm = matC(W, 'ashlar', () => phong({ map: rep('ashlar', pal) })), cap = matC(W, 'wallcap', () => phong({ map: rep('stone', pal) })), seg = (x0, x1) => {
          const w = x1 - x0, cx = (x0 + x1) / 2; add(mesh(boxU(w, h, th), wm), cx, h / 2, 0); add(mesh(boxU(w + 0.04, 0.16, th + 0.2), cap), cx, h + 0.08, 0);
          for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.8) add(mesh(boxU(0.46, 0.5, 0.3), wm), x + 0.2, h + 0.4, th / 2 - 0.05);   // 垛口
          add(mesh(boxU(w, 0.42, 0.3), wm), cx, h + 0.37, -th / 2 + 0.05);   // 女牆
          add(mesh(boxU(w + 0.3, 0.5, th + 0.3), cap), cx, 0.25, 0); };   // 牆腳的一層寬石
        if (gw) { seg(-L / 2, -gw / 2); seg(gw / 2, L / 2); const ah = Math.min(h - 0.7, 2.4);
          add(mesh(boxU(gw, h - ah, th), wm), 0, ah + (h - ah) / 2, 0); add(mesh(boxU(gw + 0.04, 0.16, th + 0.2), cap), 0, h + 0.08, 0);
          const hole = add(mesh(new T.BoxGeometry(gw, ah, th + 0.02), new T.MeshBasicMaterial({ color: 0x07080a }), false, false), 0, ah / 2, 0);
          add(mesh(new T.BoxGeometry(gw + 0.36, 0.3, 0.1), cap), 0, ah + 0.15, th / 2 + 0.05); [-1, 1].forEach((sx) => add(mesh(boxU(0.18, ah, 0.12), cap), sx * (gw / 2 + 0.09), ah / 2, th / 2 + 0.04)); hole.userData.hole = 1; }
        else seg(-L / 2, L / 2);
        break; }
      case 'gatetower': {   // [種, x, z, 寬, 深, 牆高]：關樓（兩層、歇山頂、紅柱），坐在城牆上
        const B = { x: 0, z: 0, w: p[3], d: p[4], h: 1.7, wall: 'wood', base: 0, roof: ['skirt', 0.45, 0.34], tile: 'tile', posts: 'red', door: 'gate', wins: 2, sign: pal.accent || '#1e1a16',
          upper: { w: p[3] - 0.6, d: p[4] - 0.5, h: 1.3, wall: 'wood', roof: ['xieshan', 1.15, 0.42], wins: 3 } };
        const hs = house(W, B, pal, seed); hs.g.position.set(0, p[5], 0); G.add(hs.g); break; }
      case 'banner': { add(mesh(new T.CylinderGeometry(0.05, 0.06, 3.6, 6), dark), 0, 1.8, 0); add(mesh(new T.BoxGeometry(0.9, 0.05, 0.05), dark), 0.4, 3.5, 0);
        const f = add(standee(ART.standTex('banner', pal), 0.8, 2.0), 0.42, 1.5, 0.03); f.userData.live = 1; W.flags.push(f); break; }
      case 'pine': add(standee(ART.standTex('pine', pal, seed), 2.4, 3.6, tilt * 0.6), 0, 0, 0); break;
      case 'brazier': { [-0.18, 0.18].forEach((a) => add(mesh(new T.BoxGeometry(0.05, 0.8, 0.05), dark), a, 0.4, 0).rotation.z = a * 1.2); add(mesh(new T.BoxGeometry(0.05, 0.8, 0.05), dark), 0, 0.4, -0.18).rotation.x = 0.22;
        add(mesh(new T.CylinderGeometry(0.32, 0.2, 0.22, 8), matC(W, 'iron', () => phong({ color: 0x2c2e32, specular: 0x444444, shininess: 30 }))), 0, 0.86, 0);
        const fm = phong({ color: 0x3a1408, emissive: new T.Color(0xff7a2a), emissiveIntensity: 1 }); add(mesh(new T.ConeGeometry(0.22, 0.32, 6), fm, false), 0, 1.1, 0); W.fires.push(fm); break; }
      case 'chevaux': { for (let i = -1; i <= 1; i++) { const a = add(mesh(boxU(0.09, 1.3, 0.09), wood), i * 0.55, 0.45, 0); a.rotation.x = 0.7; const b = add(mesh(boxU(0.09, 1.3, 0.09), wood), i * 0.55, 0.45, 0); b.rotation.x = -0.7; }
        add(mesh(boxU(1.5, 0.1, 0.1), wood), 0, 0.5, 0); break; }
      case 'watchtower': { [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]].forEach(([a, b]) => postM(3.2, a, b)); add(mesh(boxU(1.6, 0.12, 1.6), wood), 0, 3.0, 0);
        [-0.75, 0.75].forEach((b) => add(mesh(boxU(1.6, 0.45, 0.06), wood), 0, 3.3, b)); add(mesh(roofGeo('pyramid', 1.6, 1.6, 0.8, 0.2), [phong({ map: tx(ART.roofTex('plank', pal, 40, 24, 9)), side: T.DoubleSide }), dark]), 0, 3.9, 0);
        [[-0.6, 0.6], [0.6, 0.6]].forEach(([a, b]) => postM(0.9, a, b).position.y = 3.45); break; }
      // DEV-ART3-f 渡陰關：藥攤的大傘、募兵的桌、官道的廢烽台、關外的亂石、後巷的牆、空攤架
      case 'parasol': { const cl = ART.cnv(16, 8), cg = cl.getContext('2d'); for (let i = 0; i < 16; i += 2) { cg.fillStyle = (i / 2) % 2 ? '#7a3424' : '#b07a3a'; cg.fillRect(i, 0, 2, 8); } cg.fillStyle = 'rgba(0,0,0,.35)'; cg.fillRect(0, 7, 16, 1);
        add(mesh(new T.CylinderGeometry(0.05, 0.05, 2.3, 5), dark), 0, 1.15, -0.2); const cn = add(mesh(new T.ConeGeometry(1.45, 0.55, 8, 1, true), phong({ map: tx(cl), side: T.DoubleSide })), 0, 2.2, -0.2); cn.rotation.y = 0.2;
        add(mesh(boxU(1.7, 0.1, 0.8), wood), 0, 0.72, 0.15); [[-0.75, -0.2], [0.75, -0.2], [-0.75, 0.5], [0.75, 0.5]].forEach(([a, b]) => add(mesh(new T.BoxGeometry(0.08, 0.7, 0.08), wood), a, 0.35, b));
        [[-0.5, '#c9b48a'], [-0.1, '#5e7a8a'], [0.3, '#7a8a5a'], [0.6, '#8e3426']].forEach(([a, c]) => add(mesh(new T.BoxGeometry(0.22, 0.16, 0.22), phong({ color: new T.Color(c) })), a, 0.85, 0.2)); break; }
      case 'recruit': { const cl = phong({ color: new T.Color(pal.accent || '#24364e') }); add(mesh(boxU(2.0, 0.1, 0.8), wood), 0, 0.78, 0); add(mesh(new T.BoxGeometry(2.0, 0.55, 0.04), cl), 0, 0.5, 0.4);
        [[-0.9, -0.35], [0.9, -0.35]].forEach(([a, b]) => add(mesh(new T.BoxGeometry(0.08, 0.75, 0.08), wood), a, 0.38, b)); add(mesh(new T.BoxGeometry(0.5, 0.03, 0.34), phong({ color: 0xd8cdb5 })), -0.3, 0.85, 0); add(mesh(new T.BoxGeometry(0.06, 0.2, 0.06), dark), 0.4, 0.92, 0.05);
        add(mesh(boxU(0.5, 0.45, 0.4), wood), 0, 0.23, -0.8); break; }
      case 'beacon': { const st = matC(W, 'ashlar', () => phong({ map: rep('ashlar', pal) })); add(mesh(boxU(2.4, 2.2, 2.2), st), 0, 1.1, 0); add(mesh(boxU(1.6, 0.9, 1.5), st), -0.3, 2.65, -0.2).rotation.y = 0.12;
        add(mesh(boxU(0.9, 0.5, 0.8), st), 0.75, 2.35, 0.55).rotation.z = 0.3; add(mesh(new T.BoxGeometry(1.2, 0.12, 1.0), phong({ color: 0x1a1816 })), -0.3, 3.12, -0.2);
        add(mesh(new T.BoxGeometry(0.1, 1.4, 0.1), dark), 0.2, 3.6, -0.3).rotation.z = 0.35; [[1.5, 0.9, 0.35], [-1.4, 1.0, 0.3], [0.9, -1.3, 0.25]].forEach(([a, b, r0]) => add(mesh(new T.DodecahedronGeometry(r0, 0), st), a, r0 * 0.5, b)); break; }
      case 'scree': { const st = phong({ map: rep('stone', pal), flatShading: true }); [[0, 0, 0.9], [1.3, 0.6, 0.6], [-1.1, 0.5, 0.7], [0.5, -0.9, 0.5], [-0.4, 1.2, 0.4], [1.8, -0.4, 0.35]].forEach(([a, b, r0], i) => { const m = add(mesh(new T.DodecahedronGeometry(r0, 0), st), a, r0 * 0.45, b); m.rotation.set(i, i * 2, 0); m.scale.y = 0.7; }); break; }
      case 'lanewall': { const [L, h, th] = [p[3], p[4], p[5]], wm = matC(W, 'lanewall', () => phong({ map: rep('brick', pal) })), cap = matC(W, 'wallcap', () => phong({ map: rep('stone', pal) }));
        add(mesh(boxU(L, h, th), wm), 0, h / 2, 0); add(mesh(boxU(L + 0.1, 0.12, th + 0.16), cap), 0, h + 0.06, 0); break; }
      case 'stall': { add(mesh(boxU(1.5, 0.08, 0.7), wood), 0, 0.8, 0); [[-0.68, -0.3], [0.68, -0.3], [-0.68, 0.3], [0.68, 0.3]].forEach(([a, b]) => add(mesh(new T.BoxGeometry(0.07, 0.8, 0.07), wood), a, 0.4, b));
        add(mesh(new T.BoxGeometry(1.4, 0.04, 0.6), phong({ color: 0x2a2420 })), 0, 0.3, 0); break; }
      default: { const f = SD.PROPS && SD.PROPS[k]; if (f) f(kitOf(W, A, pal, G, add, tilt), p, seed); }   // DEV-ART3-i 外掛口：各地點在自己的檔裡登記 SD.PROPS[種類] = (kit, p, seed) => {…}
    }
    if (A.cam.ortho) {   // B1：直立薄片轉向鏡頭、照低解析像素格縮放（橫 16/15.06、直 16/13.04）；往後仰的立牌照橫向縮放
      const kh = 16 / PLh(A.cam), kv = 16 / PLv(A.cam);
      if (THIN[k]) { G.rotation.y = BY; G.scale.set(kh, kv, kh); } else if (TILTED[k]) G.scale.setScalar(kh);
    }
    if (!flat) G.position.y += hAt(W, G.position.x, G.position.z);   // DEV-ART3-i：擺在那一塊地的高度上
    return bake(G, !!A.cam.ortho);
  }

  function build(a, A, styleId) {
    if (!U) U = litU();
    BY = A.cam.yaw || 0;
    const O3 = !!A.cam.ortho; DEDUP = O3 ? new Map() : null; ATL = O3 ? { rect: new Map(), swap: new Map(), mats: new Map() } : null;   // B1：正交那一區造景時材質共用（人、互動物件不共用：下面造人之前關掉）
    // DEV-ART3-d：這個地方的樣子查風格表（SD.STYLE；牆、頂、瓦、色盤、地面、光的性格）。styleId 只給預覽（同一張擺設表換一筆風格）
    const St = SD.STYLE[styleId || A.style || a] || SD.STYLE.huiyao, pal = SD.PAL[St.pal];
    const W = { a, A, St, style: St, pal, winMats: [], lampMats: [], lanterns: [], fires: [], flags: [], lights: [], boxes: {}, smoke: [], spotTop: {}, mats: {}, anim: [] };
    W.figK = O3 ? 16 / PLh(A.cam) / FW : 1;   // B1：人 16×24 貼圖＝16×24 低解析像素（1.06×1.59 單位）
    const AQ = O3 && E3 && X.sun && X.sun.atlas && X.sun.atlas.quad_units; if (AQ) { W.figK = AQ[0] / FW; W.figKy = AQ[1] / FH; }   // v2 大關②：quad 尺寸由圖集 JSON（resident_atlas.json quad_units）決定，不寫死（最終 64×96 換 JSON 就好）
    const scene = W.scene = new T.Scene(), Gd = A.ground;
    // 地面（DEV-ART3-j：擺設表有坡、凹地（levels 的 k:'mound'）或水（water）時地面有起伏，W.hy＝連續的高度；沒有＝原本那張平面）
    W.hy = SD.TERRAIN ? SD.TERRAIN.field(A) : null;
    const gm = W.groundMat = phong({ map: tx(ART.groundTex(A, pal, St)) });
    W.wetMat = lit(new T.MeshPhongMaterial({ map: gm.map, color: 0xb0b0b0, specular: 0x5a6068, shininess: 36 }));
    const ground = W.ground = mesh(W.hy ? SD.TERRAIN.groundGeo(T, A, W.hy) : new T.PlaneGeometry(Gd.w, Gd.d), gm, false, true); ground.rotation.x = -Math.PI / 2; ground.position.set(Gd.x0 + Gd.w / 2, 0, Gd.z0 + Gd.d / 2); scene.add(ground);
    levelsOf(W, scene);   // DEV-ART3-i：平台與台階（A.levels）
    // 積水的水面（下雨時才看得見，會反光）
    const pm = W.puddleMat = phong({ color: 0x3a424c, specular: 0xc0c8d0, shininess: 70, transparent: true, opacity: 0.9 });
    W.puddles = A.puddles.map((p) => { const m = mesh(new T.CircleGeometry(1, 12), pm, false, true); m.rotation.x = -Math.PI / 2; m.scale.set(p[2], p[3], 1); m.position.set(p[0], hAt(W, p[0], p[1]) + 0.012, p[1]); m.visible = false; scene.add(m); return m; });
    // 遠景
    const bd = ART.backdropTex(St.backdrop || A.backdrop, 70 * 16, 14 * 16), bm = new T.Mesh(new T.PlaneGeometry(70, 14), new T.MeshBasicMaterial({ map: tx(bd), transparent: true, alphaTest: 0.5, fog: true }));
    bm.position.set(0, 5.4, Gd.z0 + 1.5); scene.add(bm); W.backMat = bm.material;
    // 房子
    const blds = A.blds || {};
    W.bwin = {}; W.shutters = {};
    W.htK = O3 ? HT : 1;   // B1：房子加高
    const HG = new T.Group();   // B1：正交那一區的房子併成一批（共用的材質——柱、枋、台基、脊——幾棟一起畫；各棟自己的牆面、屋頂貼圖照舊一棟一個）
    Object.keys(blds).forEach((id, i) => {
      const cut = O3 && X.shell && X.shell[id], mats0 = W.mats, dd0 = DEDUP, at0 = ATL; if (cut) { W.mats = {}; DEDUP = new Map(); ATL = null; }   // B1：會淡出的那一棟用自己的材質（淡出只套在它身上；不進圖集）
      WTAG = O3 && (A.shut || []).includes(id) ? 'win:' + id : '';
      const B1 = blds[id], n0 = W.winMats.length, h = house(W, B1, pal, 101 + i * 17), y = B1.rot ? hAt(W, B1.x + B1.d / 2 + 0.2, B1.z) : hAt(W, B1.x, B1.z + B1.d / 2 + 0.2);
      if (cut) { W.mats = mats0; DEDUP = dd0; ATL = at0; } WTAG = '';
      if (B1.rot) { const o = B1.roof[2], b = h.box; h.g.rotation.y = B1.rot; h.box = [B1.x - B1.d / 2 - o, b[1], B1.z - B1.w / 2 - o, B1.x + B1.d / 2 + o, b[4], B1.z + B1.w / 2 + o]; }   // B2：門朝東的房子（44×36 佈局，?art=3e）：轉 90°、外框換軸
      h.g.position.y = y; h.g.scale.y = W.htK; h.box[4] = h.box[1] + (h.box[4] - h.box[1]) * W.htK; h.box[1] += y; h.box[4] += y; (O3 && !cut ? HG : scene).add(h.g); W.boxes[id] = h.box; W.bwin[id] = W.winMats.slice(n0);
      if (cut) cut(W, id, h.g);
    });   // DEV-ART3-i：房子坐在門口那塊地的高度上
    // DEV-ART3-f：畫成擺件的建築與關門的外框（點擊框對這一塊）；會關門的店：門口一片門板（關著才看得見）
    Object.assign(W.boxes, A.marks || {});
    (A.shut || []).forEach((id) => {
      const B0 = blds[id]; if (!B0) return;
      const B = styled(B0, St, 0), q = ART.openings(B, 'front').find((o) => o.k === 'door'); if (!q) return;
      const G = new T.Group(), wd = matC(W, 'shutter', () => phong({ map: rep('timber', pal) })), dk = matC(W, 'dark2', () => phong({ color: 0x2a1e14 }));
      blk(G, q.w, q.h, 0.05, 0, q.h / 2, 0, wd, false); [0.25, 0.75].forEach((f) => blk(G, q.w + 0.02, 0.07, 0.07, 0, q.h * f, 0.04, dk, false));
      G.position.set(B0.x + q.x, ((B0.base || 0) + q.y) * W.htK + hAt(W, B0.x, B0.z + B0.d / 2 + 0.2), B0.z + B0.d / 2 - INSET + 0.05); G.scale.y = W.htK;
      if (B0.rot) { G.position.set(B0.x + B0.d / 2 - INSET + 0.05, ((B0.base || 0) + q.y) * W.htK + hAt(W, B0.x + B0.d / 2 + 0.2, B0.z), B0.z - q.x); G.rotation.y = B0.rot; }   // B2：門朝東
      G.visible = false; scene.add(G); W.shutters[id] = G;
    });
    if (A.gate) { // 鎮口牌樓
      const g = A.gate, G = new T.Group(), red = phong({ color: 0x5a2418 }), dk = phong({ color: 0x2a1e14 });
      [-1, 1].forEach((s) => { const p = mesh(new T.BoxGeometry(0.3, g.h, 0.3), red); p.position.set(s * g.w / 2, g.h / 2, 0); G.add(p); const ft = mesh(boxU(0.5, 0.3, 0.5), phong({ map: rep('stone', pal) })); ft.position.set(s * g.w / 2, 0.15, 0); G.add(ft); });
      [g.h - 0.5, g.h - 1.0].forEach((y) => { const b = mesh(new T.BoxGeometry(g.w + 0.7, 0.22, 0.26), dk); b.position.y = y; G.add(b); });
      const sb = ART.cnv(24, 8), sg = sb.getContext('2d'); sg.fillStyle = '#1a120c'; sg.fillRect(0, 0, 24, 8); sg.fillStyle = '#2e3e5c'; sg.fillRect(1, 1, 22, 6); sg.fillStyle = '#c9a24a'; [5, 11, 17].forEach((x) => { sg.fillRect(x, 2, 2, 4); sg.fillRect(x - 1, 3, 4, 1); });
      const sgn = mesh(new T.BoxGeometry(1.5, 0.5, 0.08), [dk, dk, dk, dk, phong({ map: tx(sb) }), dk]); sgn.position.set(0, g.h - 0.75, 0.14); G.add(sgn);
      const rf = mesh(roofGeo('gable', g.w + 0.6, 0.7, 0.55, 0.2), [phong({ map: tx(ART.roofTex('tile', pal, 72, 12, 77)), side: T.DoubleSide }), dk]); rf.position.y = g.h - 0.38; G.add(rf);
      [-1, 1].forEach((s) => lantern(W, G, s * (g.w / 2 - 0.45), g.h - 1.12, 0.2, 1.6, pal));
      G.position.set(g.x, 0, g.z); if (O3) HG.add(G); else scene.add(bake(G)); W.boxes.gate = [g.x - g.w / 2 - 0.5, 0, g.z - 0.5, g.x + g.w / 2 + 0.5, g.h + 0.3, g.z + 0.5];
    }
    if (A.well) { // 井
      const w = A.well, G = new T.Group(), st = phong({ map: rep('stone', pal) }), wd = phong({ map: rep('timber', pal) });
      const ring = mesh(cylU(0.62, 0.66, 0.55, 10), st); ring.position.y = 0.27; G.add(ring);
      const wat = mesh(new T.CircleGeometry(0.5, 10), phong({ color: 0x0c1014, specular: 0x667788, shininess: 60 }), false); wat.rotation.x = -Math.PI / 2; wat.position.y = 0.4; G.add(wat);
      [-0.7, 0.7].forEach((x) => { const p = mesh(new T.BoxGeometry(0.12, 1.7, 0.12), wd); p.position.set(x, 0.85, 0); G.add(p); });
      const bar = mesh(new T.CylinderGeometry(0.06, 0.06, 1.5, 6), wd); bar.rotation.z = Math.PI / 2; bar.position.y = 1.35; G.add(bar);
      const rf = mesh(roofGeo('gable', 1.5, 0.8, 0.45, 0.15), [phong({ map: tx(ART.roofTex('tile', pal, 29, 10, 41)), side: T.DoubleSide }), wd]); rf.position.y = 1.7; G.add(rf);
      const bk = mesh(new T.CylinderGeometry(0.12, 0.1, 0.2, 6), wd); bk.position.set(0.2, 0.9, 0); G.add(bk);
      G.position.set(w.x, 0, w.z); if (O3) HG.add(G); else scene.add(bake(G)); W.boxes.well = [w.x - 0.8, 0, w.z - 0.7, w.x + 0.8, 2.3, w.z + 0.7];
    }
    // 岩壁、礦坑口、礦車軌（赤石廢礦）。DEV-ART3-c：岩體是錯落的多面體（crag）、上窄下寬、可往前傾，腳下撒崩落的碎石
    const rubR = [], rubD = [], rockM = phong({ map: rep('rock', pal), flatShading: true, emissive: new T.Color(0x1e0804) }), darkM = phong({ map: rep('dark', pal), flatShading: true, emissive: new T.Color(0x06080c) });   // 背光面也留一點赭紅，不黑成一片
    (A.rocks || []).forEach((r, i) => {
      const [x, z, w, d, h, kind, lean] = r, m = mesh(crag(w, h, d, i * 7 + 3, lean || 0, z < -11), kind === 'dark' ? darkM : rockM);
      m.position.set(x, h / 2, z); m.rotation.y = ((i * 37) % 9 - 4) * 0.03; scene.add(m);
      if (z < -11) return;
      const rr = ART.rng(i * 31 + 9);
      for (let k = 0; k < Math.round(w * 0.8); k++) {   // 碎石：避開坑口；全部併成一個 mesh（少畫幾次）
        const bx = x + (rr() - 0.5) * w * 1.1, bz = z + d / 2 + 0.1 + rr() * 0.9, s = 0.1 + rr() * rr() * 0.4;
        if ((A.pits || []).some((p) => Math.abs(p[0] - bx) < p[2] / 2 + 0.6 && Math.abs(p[1] - bz) < 1.4)) continue;
        (kind === 'dark' ? rubD : rubR).push(new T.Matrix4().compose(new T.Vector3(bx, s * 0.45, bz), new T.Quaternion().setFromEuler(new T.Euler(rr() * 3, rr() * 3, 0)), new T.Vector3(s, s * 0.65, s)));
      }
    });
    [[rubR, rockM], [rubD, darkM]].forEach(([L, M]) => { if (L.length) scene.add(mesh(merged(L.map((m4) => new T.DodecahedronGeometry(1, 0).applyMatrix4(m4))), M, false, true)); });
    (A.pits || []).forEach((p) => {
      const [x, z, w, h] = p, G = new T.Group(), wd = phong({ map: rep('timber', pal) });
      const hole = mesh(new T.BoxGeometry(w, h, 0.06), new T.MeshBasicMaterial({ color: 0x050403 }), false, false); hole.position.set(0, h / 2, 0.02); G.add(hole);
      const in1 = mesh(new T.BoxGeometry(w * 0.8, 0.08, 0.04), phong({ color: 0x2a1e14 }), false); in1.position.set(0, h * 0.8, 0.06); G.add(in1);
      [-1, 1].forEach((s) => { const q = mesh(new T.BoxGeometry(0.2, h + 0.1, 0.24), wd); q.position.set(s * (w / 2 + 0.06), h / 2, 0.22); G.add(q); });
      const lin = mesh(new T.BoxGeometry(w + 0.6, 0.24, 0.3), wd); lin.position.set(0, h + 0.12, 0.22); G.add(lin);
      const ov = mesh(crag(w + 1.4, 0.7, 0.9, x * 3, 0.1), rockM); ov.position.set(0, h + 0.45, -0.1); G.add(ov);
      G.position.set(x, 0, z); scene.add(bake(G));
    });
    const RG = new T.Group();
    (A.rails || []).forEach((pts) => {
      const ir = phong({ color: 0x3a3c40, specular: 0x555555, shininess: 30 }), wd = phong({ map: rep('timber', pal) });
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        [-0.3, 0.3].forEach((o) => { const r = mesh(new T.BoxGeometry(0.06, 0.06, L), ir, false); r.position.set(mx + Math.cos(ang) * o, 0.1, mz - Math.sin(ang) * o); r.rotation.y = ang; RG.add(r); });
        for (let s = 0.2; s < L; s += 0.5) { const t = mesh(new T.BoxGeometry(0.9, 0.06, 0.16), wd, false); t.position.set(a[0] + (b[0] - a[0]) * s / L, 0.04, a[1] + (b[1] - a[1]) * s / L); t.rotation.y = ang; RG.add(t); }
      }
    });
    if (RG.children.length) scene.add(bake(RG));
    // 柵
    const FG = new T.Group();   // B1：正交那一區的柵併成一批（同一種柵一張貼圖）
    (A.fence || []).forEach((f) => {
      const [x1, z1, x2, z2, h] = f, L = Math.hypot(x2 - x1, z2 - z1), fk = h > 1 ? 'fence' : 'wattle', c = O3 ? TUFT[pal.id + fk] || (TUFT[pal.id + fk] = ART.standTex(fk, pal)) : ART.standTex(fk, pal), g = new T.PlaneGeometry(L, h), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L / 2);
      const m = mesh(g, phong({ map: tx(c, true), alphaTest: 0.5, side: T.DoubleSide }), true, false); m.position.set((x1 + x2) / 2, h / 2, (z1 + z2) / 2); m.rotation.y = -Math.atan2(z2 - z1, x2 - x1); (O3 ? FG : scene).add(m);
    });
    if (FG.children.length) scene.add(bake(FG, true));
    // 擺件與小地點的擺件
    if (A.batch && O3) (A.props || []).forEach((p, i) => HG.add(prop(W, A, pal, p, i + 1)));   // v2 前置：正交那一區房子、牌樓、井、擺件一起併（跨棟同材質一份）
    else if (A.batch) { const PG = new T.Group(); (A.props || []).forEach((p, i) => PG.add(prop(W, A, pal, p, i + 1))); scene.add(bake(PG)); }   // DEV-ART3-i：擺件多的地方整批併（同材質一次畫）
    else (A.props || []).forEach((p, i) => scene.add(prop(W, A, pal, p, i + 1)));
    if (HG.children.length) scene.add(bake(HG, true));
    if (A.posts) postsI(W, A, pal);   // layout80：燈柱 InstancedMesh（柱、臂各一個；燈籠照舊走 instOf）
    (A.stallLamps || []).forEach((q) => lantern(W, scene, q[0], hAt(W, q[0], q[1]) + 1.5, q[1], 1.2, pal));   // 行商擺位燈籠：只掛燈籠、不立柱
    W.ownG = {}; Object.keys(A.owned || {}).forEach((id, j) => { let G = new T.Group(); A.owned[id].forEach((p, i) => G.add(prop(W, A, pal, p, 300 + j * 20 + i))); if (O3) G = bake(G); if (O3 && X.sun) G.traverse((m) => (m.castShadow = false)); W.ownG[id] = G; scene.add(G); });   // v2 前置 2：攤上的貨不投影（開關店不觸發陰影重畫；一天只在換時段重畫 4 次）   // DEV-ART3-f：那一棟開著才擺出來
    Object.keys(A.spots).forEach((id, i) => { const s = A.spots[id]; if (s.prop) { scene.add(prop(W, A, pal, [s.prop, s.at[0], s.at[1]], 50 + i)); W.spotTop[id] = s.prop === 'toll' ? 3.2 : 3.0; } else if (s.top) W.spotTop[id] = s.top; });
    DEDUP = null;
    if (ATL) { const sw = (L) => [...new Set(L.map((m) => ATL.swap.get(m) || m))]; W.winMats = sw(W.winMats); Object.keys(W.bwin).forEach((id) => (W.bwin[id] = sw(W.bwin[id]))); ATL = null; }   // 圖集換掉的窗材質：窗光、打烊照樣調得到
    if (A.terrace && X.terrace) A.terrace.forEach((t) => scene.add(X.terrace(W, t)));   // B1：階地（js/stage3d_terrace.js）
    if (SD.TERRAIN) SD.TERRAIN.build(W, X);   // DEV-ART3-j：水面、成片樹林、貼地霧帶、光柱（js/stage3d_terrain.js）
    // 光
    W.hemi = new T.HemisphereLight(0xffffff, 0x444444, 0.5); scene.add(W.hemi);
    const sun = W.sun = new T.DirectionalLight(0xffffff, 1); sun.castShadow = true;
    // DEV-ART3-d：太陽固定照著整片地（不跟鏡頭走），影子只在時辰、天候或擋光的東西變了才重算（draw 的 shadowSig）
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 110 }); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.04;   // 一格約 0.025 單位
    const SC = A.shadowCam; if (SC) { Object.assign(sun.shadow.camera, { left: -SC.half, right: SC.half, top: SC.half, bottom: -SC.half, near: SC.near, far: SC.far }); sun.shadow.bias = SC.bias; sun.shadow.normalBias = SC.nb; W.sunDist = SC.dist; }   // layout80：光相機照 JSON shadow（整張 80×96）
    W.sunAt = [Gd.x0 + Gd.w / 2, Gd.z0 + Gd.d / 2]; sun.target.position.set(W.sunAt[0], 0, W.sunAt[1]); scene.add(sun); scene.add(sun.target); sun.target.updateMatrixWorld();
    // 點光只記強度（測試與火塘用）、不進場景的光：真正的燈光在燈光圖（lampMap）與兩盞會動的（主角的燈、火塘）
    A.lights.forEach((l) => { const p = new T.PointLight(l[3], 0, l[5] * (A.reach || 1), 1.2); p.position.set(l[0], l[1], l[2]); p.userData = { base: l[4], flick: !!l[6] }; p.visible = false; scene.add(p); W.lights.push(p); });
    W.pcLamp = new T.PointLight(0xffb070, 0, 6.5, 1.4); W.pcLamp.visible = false; scene.add(W.pcLamp);
    const t0 = performance.now(); W.lampTex = lampMap(W); W.lampMs = [performance.now() - t0];   // layout80：量 uLamp 烘圖時間（建場景；關店重烘的另記在 lampMs）
    // 人腳下的一團淡影（人不投真影：影子貼圖不必每幀重算）
    W.blobMat = new T.MeshBasicMaterial({ map: tx(ART.dotTex('#000000', true)), color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false });
    W.blobs = [];
    // 黃昏、清晨斜射的光束：幾片加法混色的長條，順著太陽斜過畫面
    W.beams = []; const bt = tx(ART.beamTex());
    for (let i = 0; i < 4; i++) { const b = new T.Mesh(new T.PlaneGeometry(0.8 + (i % 2) * 0.6, 40), new T.MeshBasicMaterial({ map: bt, color: 0xffb070, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide })); b.visible = false; b.renderOrder = 4; scene.add(b); W.beams.push(b); }
    scene.fog = new T.Fog(0xcfc6b4, 30, 90);
    // 煙、塵、雨、雪
    const pts = (n, col, size, soft) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(n * 4).fill(1), 4)); const m = new T.Points(g, new T.PointsMaterial({ size, map: tx(ART.dotTex(col, soft)), transparent: true, depthWrite: false, vertexColors: true, alphaTest: 0.02 })); m.frustumCulled = false; scene.add(m); return m; };
    A.smoke.forEach((s, i) => { const m = pts(30, '#ffffff', 2.4 * Math.pow(s[3], 1.5), true); m.material.fog = false; m.userData = { at: s, seed: i * 1.7 }; W.smoke.push(m); });
    if (O3 && X.sun && W.smoke.length > 1) {   // v2 前置 2：煙併成一批（每團一個 draw call → 一個；點的大小改成每點一個值）。原本的煙留著算位置（不畫），畫之前抄進來
      const n = W.smoke.length * 30, sm = pts(n, '#ffffff', 1, true), sz = new Float32Array(n); sm.material.fog = false;
      W.smoke.forEach((m, i) => { m.layers.disableAll(); sz.fill(m.material.size, i * 30, i * 30 + 30); });
      sm.geometry.setAttribute('psz', new T.Float32BufferAttribute(sz, 1));
      sm.material.onBeforeCompile = (sh) => { sh.vertexShader = 'attribute float psz;\n' + sh.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * psz;'); };
      W.smokeM = sm;
    }
    W.dust = pts(40, '#ffffff', 0.12, false); W.dust.userData = { seed: 3 };
    const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(360 * 6), 3));
    W.rain = new T.LineSegments(rg, new T.LineBasicMaterial({ color: 0xc0ccd8, transparent: true, opacity: 0.55 })); W.rain.frustumCulled = false; W.rain.visible = false; scene.add(W.rain);
    W.snow = pts(220, '#ffffff', 0.14, false); W.snow.visible = false;
    W.rnd = ART.rng(5);
    W.drops = Array.from({ length: 360 }, () => [W.rnd() * 32 - 16, W.rnd() * 12, W.rnd() * 26 - 15]);
    W.flakes = Array.from({ length: 220 }, () => [W.rnd() * 32 - 16, W.rnd() * 10, W.rnd() * 26 - 15]);
    // 人：主角、街上有名字的人、路人（立牌；材質各自一份，換幀只換貼圖）
    W.inst = [];
    if (O3) { const lm = []; W.lanterns.forEach((l) => l.children.forEach((m) => lm.push(m))); instOf(W, lm); figBatch(W); }   // B1：燈籠、人、腳下的影各一批
    W.pc = newFig(W, true); W.pc.visible = true; W.ghost = ghostOf(W, W.pc);
    W.npcs = [];   // 有名字的人：要幾個生幾個（seat）
    W.walkers = [];   // 路人：要幾個生幾個（js/stage3d_folk.js walkersOn）
    W.decor = (A.decor || []).map((d) => { const m = newFig(W), q = snap(A, d[0], d[1]); m.position.set(q[0], hAt(W, d[0], d[1]), q[1]); m.userData = { v: d[3], dir: d[2], owner: d[4], grp: d[5], o3ov: 1 }; setFig(m, d[2], 0, false, d[3]); return m; });   // DEV-ART3-f：不可點的背景人
    // 鏡頭
    W.cam = A.cam.ortho ? new T.OrthographicCamera(-1, 1, 1, -1, 1, 140) : new T.PerspectiveCamera(A.cam.fov, VW / 520, 1, 140);
    X.onBuild.forEach((f) => f(W));   // DEV-ART3-c：互動物件
    W.lights.forEach((l) => (l.visible = false));   // 火塘那盞也一樣：位置與強度交給 uP1
    return W;
  }

  // 人的立牌（腳在原點、往後仰 pitch 面向鏡頭）
  function newFig(W, solo) {   // solo：主角（自己一個 mesh：剪影、看得到幾成要用）；B1 正交那一區其他人是代理，畫在 W.figI 那一批裡
    const g = new T.PlaneGeometry(FW, FH); g.translate(0, FH / 2, 0);
    const m = mesh(g, solo && W.figK !== 1 && X.sun ? X.sun.figMat(tx(SS.fig(0, 0, false)), false, W.figI && ((c) => figCell(W.figI, c)), W.figI && W.figI.t) : phong({ alphaTest: 0.5, side: T.DoubleSide, map: tx(SS.fig(0, 0, false)) }), true, false);   // v2 前置 2：主角用人物著色器（不受場景燈）
    m.rotation.x = -W.A.cam.pitch * Math.PI / 180; face(m, W.A.cam.yaw); m.visible = false; W.scene.add(m);
    if (W.figK !== 1) { m.scale.set(W.figK, W.figKy || W.figK, W.figK); m.material.userData.uCutOn = CUT0.off; if (!solo && W.figI) { m.layers.disableAll(); W.figI.list.push(m); } }
    return m;
  }
  // B1：人一批畫（InstancedMesh）。貼圖收進一張圖集（每格 32×32，用到才畫進去）；每個人一組 uvR（在圖集裡的那一塊）
  function figBatch(W) {
    const SN = X.sun, AW = 1024, AH = 512, cv = ART.cnv(AW, AH), t = S3.tex(cv), N = SN ? SN.CFG.INSTANCE_MAX : 96;   // v2 前置 2：實例緩衝 64（≥硬上限 40）
    const g = new T.PlaneGeometry(FW, FH); g.translate(0, FH / 2, 0);
    let mt; if (SN) mt = SN.figMat(t, true); else { mt = phong({ alphaTest: 0.5, side: T.DoubleSide, map: t }); mt.defines = { SHL_INST: 1 }; mt.userData.uCutOn = CUT0.off; mt.customProgramCacheKey = () => 'shl3d-lit-inst'; }
    const dyn = (k) => { const a = new T.InstancedBufferAttribute(new Float32Array(N * k), k); a.setUsage(T.DynamicDrawUsage); return a; };
    const im = new T.InstancedMesh(g, mt, N), uv = dyn(4), fx = dyn(4), fxa = dyn(3); g.setAttribute('uvR', uv); if (SN) { g.setAttribute('fx', fx); g.setAttribute('fxa', fxa); }   // fx＝(B, alpha, hl, sil)、fxa＝燈光加色
    im.count = 0; im.castShadow = false; im.receiveShadow = false; im.frustumCulled = false; im.userData.o3ov = 1; W.scene.add(im);
    const bm = new T.InstancedMesh(new T.PlaneGeometry(1, 1), SN ? SN.blobMat(W) : W.blobMat, N); bm.count = 0; bm.renderOrder = 1; bm.frustumCulled = false; bm.userData.o3ov = 1; W.scene.add(bm);
    W.figI = { im, uv, fx, fxa, cv, t, cells: new Map(), list: [], bm, N, AW, AH };
    if (SN && SN.ta) SN.ta(W.figI);   // TA 人物圖集（路人）畫進這張圖集的右下角
  }
  function figCell(F, c) {
    let k = F.cells.get(c);
    if (k === undefined) {
      const rows = F.taRows || F.AH / 32; if (F.cells.size >= (F.AW / 32) * rows) { F.cells.clear(); F.cv.getContext('2d').clearRect(0, 0, F.AW, rows * 32); }   // 滿了就整張重來（用到的下一幀補畫；taRows：v2 前置 2 下面留給 TA 圖集）
      k = F.cells.size; F.cells.set(c, k);
      const x = (k % (F.AW / 32)) * 32, y = Math.floor(k / (F.AW / 32)) * 32; F.cv.getContext('2d').drawImage(c, x, y); if (!(X.sun && subUp(F, c, x, y))) F.t.needsUpdate = true;
    }
    const x = (k % (F.AW / 32)) * 32, y = Math.floor(k / (F.AW / 32)) * 32;
    return [x / F.AW, 1 - (y + c.height) / F.AH, c.width / F.AW, c.height / F.AH];
  }
  const FXV = new Float32Array(8);
  // v2 前置 2：新的一格只上傳那一塊（texSubImage2D），不重傳整張 1024×512（無顯卡機器上一次約幾十 ms，是走路時掉幀的來源）
  function subUp(F, c, x, y) {
    const R = S3.renderer(), p = R && R.properties.get(F.t), tex = p && p.__webglTexture; if (!tex || F.t.version !== p.__version) return false;
    const gl = R.getContext(); R.state.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x, F.AH - y - c.height, gl.RGBA, gl.UNSIGNED_BYTE, c);
    return true;
  }
  function syncFigs(W) {
    const F = W.figI; if (!F) return;
    let n = 0;
    const SN = X.sun, fx = SN && FXV;
    F.list.forEach((m) => {
      if (!m.visible || n >= F.N || !m.parent) return;
      if (SN && SN.offscreen(W, m)) { m.userData.off = 1; return; }   // v2 前置 2：畫面外（含 6 格邊）只跑模擬，不寫實例
      m.userData.off = 0;
      m.updateMatrix(); F.im.setMatrixAt(n, m.matrix);
      const r = m.userData.taCell ? SN.taUV(F, m.userData.taCell) : figCell(F, m.material.map.image); F.uv.setXYZW(n, r[0], r[1], r[2], r[3]);
      if (SN) { SN.figFx(W, m.position.x, m.position.z, fx); F.fx.setXYZW(n, fx[0], m.userData.alpha === undefined ? 1 : m.userData.alpha, 0, 0); F.fxa.setXYZ(n, fx[4], fx[5], fx[6]); SN.stats.writes++; }
      n++;
    });
    F.im.count = n; F.im.instanceMatrix.needsUpdate = true; F.uv.needsUpdate = true;
    if (SN) { [F.uv, F.fx].forEach((a) => (a.updateRange.count = n * 4)); F.fxa.updateRange.count = n * 3; F.im.instanceMatrix.updateRange.count = n * 16; F.fx.needsUpdate = true; F.fxa.needsUpdate = true;
      const pc = W.pc, u = pc.material.uniforms; if (u && u.uFx) { SN.figFx(W, pc.position.x, pc.position.z, fx); u.uFx.value.set(fx[0], 1, 0, 0); u.uFxa.value.set(fx[4], fx[5], fx[6]); } }
  }
  // DEV-ART3-b 被房子擋住時的淡色剪影：同一個立牌、只畫在「比擋在前面的東西還深」的地方（GreaterDepth），平塗一色、半透明
  function ghostOf(W, m) {
    if (m.material.userData.fig && X.sun) { const g = new T.Mesh(m.geometry, X.sun.ghostMat(m.material)); g.rotation.copy(m.rotation); g.scale.copy(m.scale); g.renderOrder = 5; g.castShadow = false; g.receiveShadow = false; W.scene.add(g); return g; }   // v2 前置 2：主角畫在人物圖集裡，剪影跟著同一塊 uv
    const mt = new T.MeshBasicMaterial({ color: 0xf0e2c0, map: m.material.map, transparent: true, opacity: 0.6, alphaTest: 0.3, depthWrite: false, depthFunc: T.GreaterDepth, side: T.DoubleSide, fog: false });
    mt.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n\tdiffuseColor.rgb = diffuse;'); };
    const g = new T.Mesh(m.geometry, mt); g.rotation.copy(m.rotation); g.scale.copy(m.scale); g.renderOrder = 5; g.castShadow = false; g.receiveShadow = false; W.scene.add(g); return g;
  }

  // ================== 時辰、天候 ==================
  function moodNow() {
    const G = window.SHL, S = G && G.state;
    if (!S || !G.phaseOf) return ['day', 'clear', 10];
    return [G.phaseOf(S.t), G.weatherAt ? G.weatherAt(S.t) : 'clear', (S.t % 1440) / 60];
  }
  function applyMood(W, md) {
    const [phase, wx, hour] = md, m = SD.MOOD[phase] || SD.MOOD.day, x = SD.WX[wx] || {}, A = W.A, Lt = W.St.light || {};
    const SN = X.sun && A.cam.ortho, pre = SN && W.mood ? X.sun.grab(W) : null;   // v2 前置 2（?art=3e 正交）：太陽 4 時段與過場（js/stage3d_e3_sun.js）
    W.mood = md; W.phase = phase; W.wx = x; W.shutSig = null;   // DEV-ART3-f：窗的亮度重設了，營業時辰要再套一次
    // DEV-ART3-d：太陽暖、天光冷（MOOD）；風格表的光的性格再推一把（tint 偏色、fog 霧濃淡、contrast 對比、mist 貼地薄霧）
    W.sun.color.setHex(m.sun[0]); if (Lt.tint) W.sun.color.lerp(new T.Color(Lt.tint), Lt.tintK || 0.25);
    W.sun.intensity = m.sun[1] * (x.sun || 1) * (Lt.sun || 1);
    W.sunDir = SN ? X.sun.dir(phase) : SD.sunDir(hour, phase);
    W.hemi.color.setHex(m.hemi[0]); W.hemi.groundColor.setHex(m.hemi[1]); if (Lt.sky) W.hemi.color.lerp(new T.Color(Lt.sky), Lt.skyK || 0.3);
    W.hemi.intensity = m.hemi[2] * (x.hemi || 1) * (A.grade.fill || 1);
    const sd = W.sunDir; if (!SN) { W.sun.position.set(W.sunAt[0] + sd[0] * 50, sd[1] * 50, W.sunAt[1] + sd[2] * 50); S3.shadowNow(); }   // 正交：只在換時段（天候）時重畫（X.sun.after）
    const fc = new T.Color(m.fog[0]); if (Lt.fogC) fc.lerp(new T.Color(Lt.fogC), phase === 'night' ? 0.15 : 0.4); if (x.grey) fc.lerp(new T.Color(x.grey).multiplyScalar(phase === 'night' ? 0.25 : phase === 'dusk' ? 0.7 : 1), 0.6);
    const xf = (x.fog || 1) * (Lt.fog || 1); W.fogNF = [m.fog[1] * xf - (1 - xf) * 14, m.fog[2] * xf]; W.scene.fog.color.copy(fc); W.scene.background = fc;
    W.lights.forEach((l) => (l.intensity = l.userData.base * m.lamp));
    W.pcLamp.intensity = phase === 'night' ? 1.1 : 0;
    W.winMats.forEach((mt) => (mt.emissiveIntensity = m.win));
    W.lampMats.forEach((mt) => (mt.emissiveIntensity = Math.min(1.15, 0.15 + m.lamp * 0.6)));   // 不要亮到發白：朱色留著，光暈交給泛光
    W.fires.forEach((mt) => (mt.emissiveIntensity = 0.6 + m.lamp * 0.4));
    // 共用著色的數（draw 時交給 U）：燈、火、環境遮蔽；地面反光、輪廓光、貼地薄霧
    const sunI = W.sun.intensity, sc0 = W.sun.color;
    W.lk = [m.lamp * (phase === 'dusk' ? 0.4 : phase === 'dawn' ? 0.5 : 0.8), 0.4 + m.lamp * 0.45, (Lt.ao || 1) * 0.3];   // 燈、火的光池不要亮到發白：中心留著顏色
    W.bounce = new T.Color(SD.PAL[W.St.pal].bounce || 0x8a6a48).multiplyScalar(phase === 'night' ? 0 : 0.2 * sunI);
    W.rim = sc0.clone().multiplyScalar((phase === 'dusk' ? 0.55 : phase === 'dawn' ? 0.3 : phase === 'day' ? 0.06 : 0) * (x.sun || 1));
    const mist = (m.mist || 0) + (Lt.mist || 0) + (x.fog ? (1 - x.fog) * 0.35 : 0) + (x.rain ? 0.12 : 0);
    W.mist = [fc.r, fc.g, fc.b, Math.min(0.7, mist)];
    const wet = !!(x.wet || W.St.wet), big = x.wet ? 1.4 : 1;   // DEV-ART3-i：風格表 wet＝常濕的地（不下雨也有積水反光）
    W.grounds.forEach((g) => (g.material = wet ? W.wetMat : W.groundMat));
    W.puddles.forEach((p, i) => { p.visible = wet; p.scale.set(A.puddles[i][2] * big, A.puddles[i][3] * big, 1); });
    W.puddleMat.emissive.setHex(phase === 'night' ? 0x080a10 : 0x3a4450);   // 積水映著天光
    W.rain.visible = !!x.rain; W.rain.material.opacity = 0.3 + (x.rain || 0) * 0.35;
    W.snow.visible = !!x.snow;
    const sc = phase === 'night' ? 0.6 : phase === 'dusk' ? 0.85 : 1;   // 飛塵跟著暗
    W.ghost.material.color.setHex(phase === 'night' ? 0xa8b8d8 : 0xf0e2c0);
    const sk = phase === 'night' ? 1.15 : phase === 'dusk' ? 1.0 : 0.95; W.smoke.forEach((s) => s.material.color.setRGB(sk, 0.96 * sk, 0.92 * sk));   // 白天是深色的窯煙、夜裡被窯火映亮；濃淡在每一粒上（particles）
    W.dust.material.color.setRGB(0.85 * sc, 0.72 * sc, 0.55 * sc); W.dust.visible = !x.rain && !x.snow;
    W.backMat.color.setScalar(phase === 'night' ? 0.35 : phase === 'dusk' ? 0.8 : 1);
    // 光束：黃昏、清晨、天晴才有
    const bo = !x.rain && !x.snow && (x.sun || 1) > 0.5 ? (phase === 'dusk' ? 0.36 : phase === 'dawn' ? 0.24 : 0) : 0;
    W.beams.forEach((b, i) => { b.visible = bo > 0; b.material.opacity = bo * (1 - i * 0.18); b.material.color.copy(sc0); });
    const g = A.grade, ct = Lt.contrast || 1;
    W.blobMat.opacity = phase === 'night' ? 0.3 : 0.18 + 0.2 * Math.min(1, sunI);
    W.post = { bloom: m.post.bloom * (Lt.bloom || 1), th: m.post.th, lift: m.post.lift.map((v) => v - (ct - 1) * 0.03), gain: m.post.gain.map((v, i) => v * g.gain[i] * (1 + (ct - 1) * 0.6) * ((Lt.gain || [1, 1, 1])[i])), sat: m.post.sat * g.sat * (x.sat || 1) * (phase === 'night' ? 1 : Lt.sat || 1), vig: 0.36, band: 0.32, dof: 0.6, focus: 0.5 };
    if (A.cam.ortho) Object.assign(W.post, { four: true, dof: 0.22, band: 0.4, bloom: W.post.bloom * 0.5, th: (W.post.th || 0.72) + 0.12, clear: fc.getHex(), post: !W.flat, low: !!X.sun });   // low：v2 前置 2 合成畫在低解析再 blit（js/stage3d.js draw4）   // B1：後製 4 道、景深減弱、泛光只暈燈池外緣；上緣、右緣沒畫到的 1px 用霧色填
    if (SN) X.sun.after(W, pre, W.moodHard);
    particles(W, 0);
  }

  // DEV-ART3-f 營業時辰：關著的店門板上著、窗與燈熄、攤上不擺貨；夜裡的背景人跟著那一棟（照 G.isOpen，規則不在這裡）
  function openState(W, S) {
    const A = W.A, G = window.SHL; if (!A.shut && !A.decor) return;
    const sh = {}; (A.shut || []).forEach((id) => { sh[id] = !!(G && G.isOpen && !G.isOpen(id, S.t)); });
    const sig = JSON.stringify(sh);
    W.decor.forEach((m) => (m.visible = !m.userData.owner || !sh[m.userData.owner]));
    if (sig === W.shutSig) return;
    W.shutSig = sig; W.shut = sh;
    Object.keys(W.shutters).forEach((id) => (W.shutters[id].visible = !!sh[id]));
    Object.keys(W.ownG).forEach((id) => (W.ownG[id].visible = !sh[id]));
    const m = SD.MOOD[W.phase] || SD.MOOD.day; Object.keys(W.bwin).forEach((id) => W.bwin[id].forEach((mt) => (mt.emissiveIntensity = sh[id] ? 0 : m.win)));
    if (A.shut) { if (W.lampTex) W.lampTex.dispose(); const t0 = performance.now(); W.lampTex = lampMap(W); (W.lampMs || (W.lampMs = [])).push(performance.now() - t0); }   // layout80：關店重烘也量
  }

  // ================== 鏡頭、投影 ==================
  // B1 跟隨：主角走出畫面中間 160×96 px 的死區，鏡頭才往那邊挪；緩動 1−e^(−7dt)；夹在 A.camBox 裡（鏡頭中心的範圍，世界座標）；整數低解析像素吸附在 camAt。
  //   dt 沒給＝一次到位；dt＝0＝這一下不挪（迴圈接著緩動：W.camGo）；W.camT 沒有（剛進來、place）＝主角放正中
  function follow(W, px, pz, dt) {
    const c = W.A.cam, P = PLh(c) * 3, sp = Math.sin(c.pitch * Math.PI / 180), cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), B = W.A.camBox;
    const U2 = (x, z) => [x * cs - z * sn, x * sn + z * cs], XZ = (u, g) => [u * cs + g * sn, g * cs - u * sn], cb = (q) => (B ? [clamp(q[0], B[0], B[2]), clamp(q[1], B[1], B[3])] : q);
    const pu = U2(px, pz), C = W.camT || cb([px, pz]), cu = U2(C[0], C[1]), hu = DZ[0] / 2 / P, hg = DZ[1] / 2 / (P * sp);
    const want = cb(XZ(clamp(cu[0], pu[0] - hu, pu[0] + hu), clamp(cu[1], pu[1] - hg, pu[1] + hg))), k = dt === undefined ? 1 : 1 - Math.exp(-EASE * dt);
    const q = [C[0] + (want[0] - C[0]) * k, C[1] + (want[1] - C[1]) * k];
    W.camGo = Math.hypot(want[0] - q[0], want[1] - q[1]) * P > 0.5; W.camT = q;
    return q;
  }
  function camAt(W, h, px, pz, dt) {
    const A = W.A, c = A.cam, asp = VW / h, p = c.pitch * Math.PI / 180, th = Math.tan(c.fov * Math.PI / 360) * asp, Dd = c.width / (2 * th);
    const o = c.ortho, yw = c.yaw || 0, fo = o ? 1 : (X.follow && X.follow(W)) || c.follow;   // 正交：B1 起照死區跟（follow）； DEV-ART3-g：野外小地點可以讓鏡頭多跟主角一點（SD.INTER 的 follow）
    const [tx0, tz0] = o ? snap(A, ...follow(W, px, pz, dt)) : snap(A, c.target[0] + (px - c.target[0]) * fo, c.target[2] + (pz - c.target[2]) * fo);
    if (o) { const hh = o * Math.round(h / 3) / Math.round(VW / 3); W.cam.left = -o; W.cam.right = o; W.cam.top = hh; W.cam.bottom = -hh; }   // 低解析像素是正方的：半高照畫布比例（520 高＝5.745）
    W.cam.aspect = asp; W.cam.position.set(tx0 + Math.sin(yw) * Math.cos(p) * Dd, Math.sin(p) * Dd, tz0 + Math.cos(yw) * Math.cos(p) * Dd); W.cam.lookAt(tx0, 0, tz0); W.cam.updateProjectionMatrix(); W.cam.updateMatrixWorld();
    W.h = h; W.tgt = [tx0, tz0];
    if (W.fogNF) { W.scene.fog.near = Dd + W.fogNF[0]; W.scene.fog.far = Dd + W.fogNF[1]; }
    W.Dd = Dd;
    // 光束：順著太陽斜下來、面向鏡頭，擺在畫面中間偏太陽那一側
    if (W.beams && W.sunDir) {
      const ax = V3a().fromArray(W.sunDir).normalize().add(new T.Vector3(0, 0.9, 0)).normalize(), cd = V3a().subVectors(W.cam.position, new T.Vector3(tx0, 0, tz0)).normalize(), n = cd.sub(ax.clone().multiplyScalar(cd.dot(ax))).normalize(), xa = V3a().crossVectors(ax, n), M4 = new T.Matrix4().makeBasis(xa, ax, n);
      W.beams.forEach((b, i) => { b.quaternion.setFromRotationMatrix(M4); const o = (i - 1.5) * 4.6 + (i % 2) * 1.3; b.position.set(tx0 + xa.x * o + ax.x * 6, ax.y * 6 + 0.5, tz0 + xa.z * o + ax.z * 6 - 1); });
    }
  }
  const V3 = () => new T.Vector3();
  function scr(W, x, y, z) { const v = V3().set(x, y, z).project(W.cam); return [(v.x + 1) / 2 * VW, (1 - v.y) / 2 * W.h]; }
  function rectOf(W, b) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < 8; i++) { const p = scr(W, i & 1 ? b[3] : b[0], i & 2 ? b[4] : b[1], i & 4 ? b[5] : b[2]); x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  // 門框（世界外框，?art=3e 版面的 door：world_center、clear_width、height；門在牆面上，面南＝沿 x、面東＝沿 z）
  function doorBox(W, id) {
    const b = ((W.A.lay44 || {}).buildings || []).find((q) => q.id === id), d = b && b.door; if (!d) return null;
    const c = d.world_center, w = (d.clear_width || 1) / 2, h = d.height || 2, y = hAt(W, c[0], c[1]) || 0;
    return b.facing === 'E' ? [c[0], y, c[1] - w, c[0] + 0.01, y + h, c[1] + w] : [c[0] - w, y, c[1], c[0] + w, y + h, c[1] + 0.01];
  }
  function figRectAt(W, x, z, y) { const k = W.figK || 1, fw = FW * k, fh = FH * (W.figKy || k), t = W.A.cam.pitch * Math.PI / 180, y0 = y || 0, yw = W.A.cam.yaw || 0, cs = Math.cos(yw), sn = Math.sin(yw), dz = -fh * Math.sin(t), a = scr(W, x - fw / 2 * cs, y0, z + fw / 2 * sn), b = scr(W, x + fw / 2 * cs + dz * sn, y0 + fh * Math.cos(t), z - fw / 2 * sn + dz * cs); return { x: a[0], y: b[1], w: b[0] - a[0], h: a[1] - b[1] }; }   // figK：B1 正交那一區的人小一點（48×72 px）
  function figRect(W, m) { return figRectAt(W, m.position.x, m.position.z, m.position.y); }
  // 立牌裡真的有人的那一塊（16×24 格裡的 2–13 欄、4–23 列）：可點框對這一塊
  // redoA1（66×54）：人的命中框＝立牌本身的螢幕矩形（立牌大小已由 resident_atlas.json quad_units 決定），不再寫死 16×24 裡縮 12×20；44×36 照舊
  const hitOf = (r) => (CUR && CUR.W.A.lay66 ? { x: r.x, y: r.y, w: r.w, h: r.h } : { x: r.x + r.w * 2 / 16, y: r.y + r.h * 4 / 24, w: r.w * 12 / 16, h: r.h * 20 / 24 });

  // ================== 人 ==================
  const FIGT = {};
  // v 以 '~' 開頭＝DEV-ART3-i 的姿勢（'~姿勢:換色:幀:翻面'，SHL_STAND.person）；其他照舊
  function figTex(dir, k, lamp, v) { const key = dir + ':' + k + ':' + (lamp ? 1 : 0) + ':' + (v || ''); if (FIGT[key]) return FIGT[key]; const q = v && v[0] === '~' ? v.slice(1).split(':') : null; return (FIGT[key] = tx(q ? SS.person(q[0], q[1], +q[2] || 0, q[3] === '1') : SS.fig(dir, k, lamp, v))); }
  function setFig(m, dir, k, lamp, v) { const t = figTex(dir, k, lamp, v); if (m.material.map !== t) { m.material.map = t; m.material.needsUpdate = true; } }
  function standOf(A, id) { const s = A.spots[id]; return s.stand || s.at; }

  // ================== 動的東西 ==================
  function particles(W, t) {
    const r = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    W.smoke.forEach((s) => {
      const [x, y, z, sz] = s.userData.at, pos = s.geometry.attributes.position, col = s.geometry.attributes.color, n = pos.count;
      for (let i = 0; i < n; i++) { const u = ((t * 0.07 + i / n + s.userData.seed) % 1); pos.setXYZ(i, x + u * (0.6 + u * 2.2) * sz + Math.sin(u * 5 + i) * 0.12 * sz * u, y + u * (2.2 - u * 0.6) * sz, z + u * 0.4); const g = 0.22 + u * 0.36; col.setXYZW(i, g, g * 0.97, g * 0.94, (1 - u * u) * Math.min(1, u * 4) * 0.95); }   // 慢慢往東斜飄、團大：煙留在畫面裡看得清
      pos.needsUpdate = true; col.needsUpdate = true;
    });
    if (W.smokeM) { const P = W.smokeM.geometry.attributes.position, Cc = W.smokeM.geometry.attributes.color; W.smoke.forEach((s, i) => { P.array.set(s.geometry.attributes.position.array, i * 90); Cc.array.set(s.geometry.attributes.color.array, i * 120); }); P.needsUpdate = true; Cc.needsUpdate = true; W.smokeM.material.color.copy(W.smoke[0].material.color); }
    const d = W.dust.geometry.attributes.position; for (let i = 0; i < d.count; i++) { const u = (t * 0.05 + r(i, 1)) % 1; d.setXYZ(i, W.tgt ? W.tgt[0] - 12 + 24 * ((r(i, 2) + u) % 1) : 0, 0.3 + r(i, 3) * 2.5 + Math.sin(t + i) * 0.2, (W.tgt ? W.tgt[1] : 0) - 8 + 16 * r(i, 4)); } d.needsUpdate = true;
    if (W.rain.visible) { const p = W.rain.geometry.attributes.position, sp = 14; W.drops.forEach((q, i) => { const y = ((q[1] - t * sp) % 12 + 12) % 12, x = q[0] + (W.tgt ? W.tgt[0] : 0) + y * 0.12, z = q[2] + (W.tgt ? W.tgt[1] : 0); p.setXYZ(i * 2, x, y, z); p.setXYZ(i * 2 + 1, x - 0.06, y - 0.5, z); }); p.needsUpdate = true; }
    if (W.snow.visible) { const p = W.snow.geometry.attributes.position; W.flakes.forEach((q, i) => { const y = ((q[1] - t * 0.8) % 10 + 10) % 10; p.setXYZ(i, q[0] + Math.sin(t + i) * 0.3 + (W.tgt ? W.tgt[0] : 0), y, q[2] + (W.tgt ? W.tgt[1] : 0)); }); p.needsUpdate = true; }
    W.lanterns.forEach((l, i) => (l.rotation.z = Math.sin(t * 1.8 + i * 1.3) * 0.09));
    W.flags.forEach((f, i) => (f.rotation.y = Math.sin(t * 1.3 + i) * 0.12));
    const fl = (k) => 0.82 + 0.18 * Math.sin(t * 13 + k) * Math.sin(t * 7.3 + k * 2);
    W.lights.forEach((l, i) => { if (l.userData.flick) l.intensity = l.userData.base * (SD.MOOD[W.phase] || SD.MOOD.day).lamp * fl(i); });
    W.fk = fl(3);   // 爐火窯火的光池一起跳
    W.fires.forEach((m, i) => (m.emissiveIntensity = (0.6 + (SD.MOOD[W.phase] || SD.MOOD.day).lamp * 0.4) * fl(i + 3)));
    W.anim.forEach((f) => f(t));   // DEV-ART3-j：水流、霧飄、草浪、光柱…（js/stage3d_terrain.js、各地的擺件）
  }

  // ================== 畫一幀 ==================
  let CUR = null, WORLDS = {}, MOUNTED = false, raf = 0, lastIdle = 0, dirty = false, lastDraw = 0, pend = 0;
  function draw() {
    if (!CUR || !MOUNTED) return;
    const W = CUR.W, p = scr(W, W.pc.position.x, 0.8, W.pc.position.z);
    W.post.focus = 0.5 + (clamp(1 - p[1] / W.h, 0.2, 0.8) - 0.5) * 0.25;   // 移軸：中間清楚，稍微跟著主角
    // 正交：會動的立牌（主角、有名字的人、路人）只在畫的這一刻吸到像素格，畫完放回去（走路的進度不能被四捨五入吃掉）
    // B1：吸到像素邊上（16×24 的邊落在像素邊上）；主角走路時身子上下晃（W.bob，低解析 1 像素）；背景人、演進門的人也一起吸
    const O = W.A.cam.ortho, figs = O ? [W.pc].concat(W.npcs, W.walkers, W.decor || [], W.fkFigs || []) : [], at = figs.map((m) => [m.position.x, m.position.z, m.position.y]);
    figs.forEach((m, i) => { const q = snap(W.A, at[i][0], at[i][1], 0.5); m.position.x = q[0]; m.position.z = q[1]; });
    if (O && W.bob) W.pc.position.y += W.bob;
    if (E3) S3.div(W.A.cam.ortho ? 3 : 0);
    const gh = W.ghost; gh.position.copy(W.pc.position); gh.visible = W.pc.visible; gh.material.map = W.pc.material.map;
    shade(W);
    if (O) { syncFigs(W); syncInst(W); }
    S3.draw(W.scene, W.cam, W.post); dirty = false; lastDraw = performance.now();
    figs.forEach((m, i) => { m.position.x = at[i][0]; m.position.z = at[i][1]; m.position.y = at[i][2]; });
  }
  // DEV-ART3-d：畫之前——共用著色的數、人腳下的淡影、影子要不要重算（擋光的東西換了才算：數一數看得見的投影物）
  function shade(W) {
    const fk = W.fk === undefined ? 1 : W.fk, f = W.fireLight, p = W.pcLamp;
    U.uLamp.value = W.lampTex; U.uLR.value.fromArray(W.lampRect); U.uLK.value.set(W.lk[0] * 2, W.lk[1] * 2 * fk, W.lk[2]);
    U.uP0.value.set(p.position.x, p.position.y, p.position.z, p.intensity * 0.9);
    U.uP1.value.set(f ? f.position.x : 0, f ? f.position.y : -99, f ? f.position.z : 0, f ? f.intensity * 0.6 : 0);
    U.uBounce.value.copy(W.bounce); U.uRim.value.copy(W.rim); U.uSunD.value.fromArray(W.sunDir).normalize();
    U.uMist.value.fromArray(W.mist); U.uMistD.value.set(W.Dd - 6, W.Dd + 14);
    const figs = [W.pc].concat(W.npcs, W.walkers, W.fkFigs || [], W.decor || []);   // fkFigs：DEV-ART3-e 演進門的人；decor：DEV-ART3-f 背景人
    let n = 0;
    if (W.figI) {   // B1：腳下的影一批畫；主角被擋時擋在前面的那一塊淡掉（著色器 uPcC：主角在低解析畫布上的位置、深度）
      const bm = W.figI.bm, o = W.figI.o || (W.figI.o = new T.Object3D()), k = W.figK;
      figs.forEach((m) => { m.castShadow = false; if (!m.visible || n >= W.figI.N) return; o.position.set(m.position.x - W.sunDir[0] * 0.12, m.position.y + 0.02, m.position.z - W.sunDir[2] * 0.12); o.rotation.set(-Math.PI / 2, 0, 0); o.scale.set(FW * 0.78 * k, FW * 0.36 * k, 1); o.updateMatrix(); bm.setMatrixAt(n++, o.matrix); });
      bm.count = n; bm.instanceMatrix.needsUpdate = true;
      const pc = W.pc, v = V3().set(pc.position.x, pc.position.y, pc.position.z).project(W.cam), PF = X.sun && X.sun.CFG.PC_FADE;
      if (PF) {   // v2（light-shadow-spec v1.3 E8 補充）：uPcR＝(2.0, 2.4) 單位×45.17／DIV、圓心在腳上方 +13 低解析 px（DIV3；其他 DIV 照比例）；X.pcFadeOff＝量測用（uPcC.w＝0）
        const d = S3.divNow ? S3.divNow() || 3 : 3, k = 45.17 / d, lw = Math.round(VW / d), lh = Math.round(W.h / d);
        U.uPcC.value.set((v.x + 1) / 2 * lw, (v.y + 1) / 2 * lh + PF.up * 3 / d, (v.z + 1) / 2 - 0.002, pc.visible && !W.flat && !X.pcFadeOff ? 1 : 0); U.uPcR.value.set(PF.r[0] * k, PF.r[1] * k);
      } else { const lw = Math.round(VW / 3), lh = Math.round(W.h / 3); U.uPcC.value.set((v.x + 1) / 2 * lw, (v.y + 1) / 2 * lh + 12, (v.z + 1) / 2 - 0.002, pc.visible && !W.flat ? 1 : 0); U.uPcR.value.set(15, 21); }
      n = 0;
    } else figs.forEach((m) => {
      m.castShadow = false; if (!m.visible) return;
      let b = W.blobs[n]; if (!b) { b = new T.Mesh(new T.PlaneGeometry(1, 1), W.blobMat); b.rotation.x = -Math.PI / 2; b.renderOrder = 1; W.scene.add(b); W.blobs.push(b); }
      b.visible = true; b.position.set(m.position.x - W.sunDir[0] * 0.12, m.position.y + 0.02, m.position.z - W.sunDir[2] * 0.12); b.scale.set(FW * 0.78, FW * 0.36, 1); n++;
    });
    for (let i = n; i < W.blobs.length; i++) W.blobs[i].visible = false;
    if (W.figI && X.sun) W.figI.bm.count = X.sun.blobs(W, W.figI.bm, W.figI.bm.count, figs);   // v2 前置 2：腳影＋主角夜間亮圈
    if (X.sun && W.A.cam.ortho && !W.casterDirty) return;   // v2 前置 2：施影者集合只在狀態變了（after）時數，不每幀走訪
    W.casterDirty = false;
    let sig = 0; W.scene.traverseVisible((o) => { if (o.castShadow && o.isMesh) sig = (sig * 31 + o.id) % 1000000007; });
    sig += W.sun.castShadow ? 1 : 0;
    if (sig !== W.shSig) { const f = W.shSig !== undefined; W.shSig = sig; S3.shadowNow(); if (f && X.sun && W.A.cam.ortho) X.sun.stats.redraw++; }
  }
  function loop(now) {
    raf = 0; if (!CUR || !MOUNTED || !S3.fx) return;
    if (X.folk.step(now)) dirty = true;   // DEV-ART3-e：鎮民進出、門、站著的人
    const busy = X.onFrame.reduce((q, f) => f(now) || q, false);   // DEV-ART3-g：採集、生火的演出（ui_local3d_hit.js）在播就每幀畫
    if (!CUR) return;   // layout80：走到後開面板（砧→製作）或踩稅卡去地圖＝這一幀裡就離開了畫面
    const W = CUR.W, O = W.A.cam.ortho;
    if (O && !WALK && W.camGo) { camAt(W, CUR.C.h, W.pc.position.x, W.pc.position.z, clamp((now - (W.camLast || now)) / 1000, 0, 0.1)); if (W.camGo) walkLayout(); else layout(); dirty = true; }   // B1：走完了鏡頭還在緩動
    W.camLast = now;
    if (WALK) { stepWalk(now); draw(); }
    else if (busy) { if (now - lastIdle > 100) { lastIdle = now; particles(CUR.W, now / 1000); } draw(); }
    else if (now - lastIdle > 100) { lastIdle = now; particles(CUR.W, now / 1000); draw(); }
    else if (dirty && (O || now - lastDraw > 45)) draw();   // B1：人一批畫之後，畫面上有人在動就每幀重畫（不再 45ms 節流）
    if (!raf) raf = requestAnimationFrame(loop);   // DEV-ART3-f：迴圈中途（走完→重畫→kick）已經排過下一幀就不再排，免得多一條迴圈、每幀畫兩三次
  }
  function kick() { if (S3.fx && !raf) raf = requestAnimationFrame(loop); }

  // ================== DOM：名牌、採集點、建築可點區、街上的人 ==================
  const px = (v) => Math.round(v) + 'px';
  function box(e, x, y, w, h) { e.style.left = px(x); e.style.top = px(y); if (w !== undefined) { e.style.width = px(w); e.style.height = px(h); } }
  // ---- DEV-ART3-b 站位：有名字的人依「在哪棟、做什麼」分到站位；站位滿了往旁邊排，腳底中心至少隔 GAP（一個半人寬） ----
  const GAP = FW * 0.75 * 1.5;
  const NEAR = (() => { const o = []; for (let i = -8; i <= 8; i++) for (let j = -5; j <= 5; j++) if (i || j) o.push([i * GAP / 2, j * GAP * 0.6]); return o.sort((p, q) => (p[0] * p[0] + 4 * p[1] * p[1]) - (q[0] * q[0] + 4 * q[1] * q[1])); })();   // 先往左右（沿街）排，再往前後
  function groupOf(A, id, k, loc) {
    if (A.roles && A.roles[id]) return A.roles[id];
    const BS = D().BUILDINGS, b = Object.keys(BS).find((q) => BS[q].npc === id && BS[q].place === loc && A.stations[q]);
    return b || ['plaza', 'well', 'gate', 'board'][k % 4];
  }
  function seatAll(W, ids, loc) {
    const A = W.A, F = A.fence, xs = F.map((f) => [f[0], f[2]]).flat(), zs = F.map((f) => [f[1], f[3]]).flat();
    const [X0, Z0, X1, Z1] = A.bounds || [Math.min.apply(null, xs) + 0.4, Math.min.apply(null, zs) + 0.5, Math.max.apply(null, xs) - 0.4, Math.max.apply(null, zs) - 0.4];   // DEV-ART3-f：沒有柵的地方照 bounds
    const sp = standOf(A, loc), pc = { x: sp[0], z: sp[1] }, taken = [[pc.x, pc.z]], out = [];   // 讓開主角站的那一點（走動時人不跟著跳）
    const ok = (x, z) => x > X0 && x < X1 && z > Z0 && z < Z1 && taken.every((t) => Math.hypot(t[0] - x, t[1] - z) >= GAP - 1e-6) &&
      !(Math.abs(x - pc.x) < GAP * 0.8 && z < pc.z && z > pc.z - 2.4 * GAP) &&   // 主角頭上有小地點的名牌：正後方不站人
      !Object.keys(W.boxes).some((k) => { const b = W.boxes[k]; return x > b[0] - 0.3 && x < b[3] + 0.3 && z > b[2] - 0.3 && z < b[5] + 0.3; });
    ids.forEach((id, k) => {
      const st = A.stations[groupOf(A, id, k, loc)];
      let p = st.find((q) => ok(q[0], q[1]));
      for (let i = 0; !p && i < NEAR.length; i++) { const q = [st[0][0] + NEAR[i][0], st[0][1] + NEAR[i][1]]; if (ok(q[0], q[1])) p = q; }
      p = p || st[0]; taken.push(p); out.push(p);
    });
    return out;
  }
  // 名牌在框底下多遠：?art=3e 要讓出 P3 腳下環（48×24，環心＝框底）：環半高 12＋間距 4＋吸格 2（PR #55 UIUX 審查 F1）；其他照舊 2
  const TAGY = E3 ? 18 : 2;
  function seat(W, el, S) {
    const figs = Array.from(el.querySelectorAll('.fig[data-a=street]'));
    while (W.npcs.length < figs.length) W.npcs.push(newFig(W));
    const ids = figs.map((e) => e.getAttribute('data-v')), at = W.A.stations ? seatAll(W, ids, S.loc) : [], FK = X.folk.has(W);
    const rs = [];
    W.npcs.forEach((m, i) => {
      const e = figs[i]; m.visible = !!(e && at[i]); if (!m.visible) return;
      const np = D().NPCS[ids[i]], v = SD.FIGV[np && np.fig] || 'man', p = FK ? X.folk.posOf(W, ids[i], at[i]) : at[i];   // DEV-ART3-e：正從門裡走出來的人在半路
      if (m.userData.who !== ids[i]) { m.userData.who = ids[i]; m.userData.push = null; } const o = m.userData.push || [0, 0]; m.userData.v = v; m.position.set(p[0] + o[0], 0, p[1] + o[1]); setFig(m, 0, 0, false, v); e._m3 = m; // _m3：互動層（ui_local3d_hit.js）靠它找這個人的 3D 物件；下面會重排 DOM，不能照順序對
      const r = figRect(W, m), h = hitOf(r); box(e, h.x, h.y, h.w, h.h); rs.push([e, h, r]);
    });
    // 前面的人疊在後面的人上（同一個 z-index，DOM 順序在後的在上）；名牌：腳下，擠的時候上下錯開（往下一兩格，或放到頭頂），不疊成一團
    // 換一批人（ui.js 重畫）才重排；走動時每幀只挪框，名牌跟著框走、不再量字寬
    if (rs.some(([e]) => e._lab === undefined)) {
      const tail = rs.reduce((t, q) => (q[0].compareDocumentPosition(t) & 4 ? t : q[0]), rs[0][0]).nextSibling;
      rs.slice().sort((p, q) => p[1].y + p[1].h - (q[1].y + q[1].h)).forEach((q) => el.insertBefore(q[0], tail));
      const er = el.getBoundingClientRect(), placed = Array.from(el.querySelectorAll('.bld > span')).map((b) => { const r = b.getBoundingClientRect(); return { x: r.left - er.left, y: r.top - er.top, w: r.width, h: r.height }; });
      const ov = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
      rs.slice().sort((p, q) => q[1].y + q[1].h - (p[1].y + p[1].h)).forEach(([e, h]) => {
        const sp = e.querySelector(':scope > span'); e._lab = null; if (!sp || !sp.offsetWidth) return;
        const lw = sp.offsetWidth, lh = sp.offsetHeight, cx = h.x + h.w / 2, base = h.h + TAGY;
        let best = null;
        [0, lh + 1, 2 * (lh + 1), -(base + lh + 2), 3 * (lh + 1)].some((dy) => {
          const q = { x: cx - lw / 2, y: h.y + base + dy, w: lw, h: lh, dy }, c = placed.reduce((s2, o) => s2 + ov(q, o), 0);
          if (!best || c < best.c) best = Object.assign(q, { c }); return c === 0;
        });
        sp.style.top = px(base + best.dy); placed.push(best); e._lab = [best.dy, lw, lh];
      });
    }
    CUR.labs = {};
    rs.forEach(([e, h]) => { const L = e._lab; if (L) CUR.labs[e.getAttribute('data-v')] = [Math.round(h.x + h.w / 2 - L[1] / 2), Math.round(h.y + h.h + TAGY + L[0]), L[1], L[2]]; });
    if (FK) X.folk.seat(W, S, ids, at, figs.map((e, i) => [e, W.npcs[i]]), ids.map((id, k) => groupOf(W.A, id, k, S.loc)));   // DEV-ART3-e：時間往前跳了就演進出
  }
  // 路人：DEV-ART3-e 起照 js/stage3d_folk.js 的行程走（進店、停留、離開；同時在畫面上的人有上限）
  const walkersOn = (W, el) => X.folk.walkersOn(W, el);
  function layout() {
    const { W, el, S, C } = CUR, A = W.A, top = E3 && A.lay44 && !C.town ? 84 : 40;   // B2b：鎮內小地點（稅卡、棚戶）上方是地點名與「看稅卡」兩列，回鎮的鈕排在它們下面
    el.classList.add('lc', 'lc3'); el.classList.toggle('lc66', !!(E3 && A.lay66)); el.setAttribute('data-local', W.a); el.setAttribute('data-mood', W.phase + (W.wx.rain ? ' rain' : ''));
    const pcr = figRect(W, W.pc), here = { x: pcr.x + pcr.w / 2, y: pcr.y + pcr.h };
    const row = el.querySelector('[data-testid=spots]');
    CUR.tags = {};
    let far = 0;
    if (row) row.querySelectorAll('[data-a=spot]').forEach((b) => {
      const id = b.getAttribute('data-v'), s = A.spots[id];
      if (!s) { b.style.left = px(250 + 96 * far++); b.style.top = px(C.h - (C.town ? 34 : 62)); return; }   // DEV-ART3-f：同一區、別的分區畫面上的小地點：收在左下
      let p;
      if (id === S.loc && !s.prop && !s.top) p = E3 && A.cam.ortho && A.lay44 ? [VW / 2, 0] : [here.x, pcr.y - 6];   // PR #55 複審 N3（?art=3e）：所在地的紅色地名牌固定在畫面上緣正中，不疊人物 hover 外框
      else { const ht = (W.spotTop[id] || 2.2) + hAt(W, s.at[0], s.at[1]), q = scr(W, s.at[0], ht, s.at[1]); p = [q[0], q[1] - 4]; }
      const x = clamp(p[0], 44, VW - 44); let y = clamp(p[1] - 26, top, C.h - 30);
      if (E3 && A.lay44) while (Object.values(CUR.tags).some((t) => Math.abs(t[0] - x) < 76 && Math.abs(t[1] - y) < 26)) y += 28;   // B2b：夹到畫面邊的名牌疊在一起時往下排（點得到回鎮的鈕）
      if (E3 && A.lay44 && X.sun && id !== S.loc && x + 40 > pcr.x && x - 40 < pcr.x + pcr.w && y + 14 > pcr.y && y < pcr.y + pcr.h) y = pcr.y + pcr.h + 4;   // v2 前置 2（E10）：別處的名牌剛好投影在主角身上（V12 稅卡）＝挪到主角腳下外面，不疊在身上
      b.style.left = px(x); b.style.top = px(y); CUR.tags[id] = [x, y]; if (E3) b.classList.toggle('e3fix', id === S.loc && !s.prop && !s.top && !!(A.cam.ortho && A.lay44));   // N3：固定在畫面邊緣的那一塊走路時不跟鏡頭平移
    });
    if (!C.town) {
      if (!(E3 && A.lay44)) W.npcs.concat(W.walkers).forEach((m) => (m.visible = false));   // B2b：44×36 灰窯鎮的稅卡、棚戶算鎮內：鎮上的人留著
      const pts = Array.from(el.children).filter((e) => e.classList.contains('gpt')), n = pts.length, gap = 80;
      const cx = clamp(here.x, 40 + n * gap / 2, VW - 40 - n * gap / 2), y = clamp(here.y + 10, top, C.h - 80);
      pts.forEach((e, i) => { const x = cx + (i - (n - 1) / 2) * gap, l = e.nextElementSibling; box(e, x - 22, y); if (l && l.classList.contains('gptl')) { if (parseFloat(l.style.width) > 92) l.style.width = '92px'; const lw = parseFloat(l.style.width || 68); l.style.left = px(clamp(x - lw / 2, 4, VW - 4 - lw)); l.style.top = px(y + 48); } });
      Array.from(el.children).filter((e) => e.classList.contains('bld')).forEach((e, i) => {
        const side = here.x > VW / 2 ? -1 : 1, w = 112, x = side > 0 ? here.x + 40 : here.x - 40 - w;
        box(e, clamp(x, 6, VW - 6 - w), clamp(pcr.y - 30 + i * 40, top + 24, C.h - 100), w, 30);
      });
    } else {
      CUR.blds = {};
      Object.keys(W.boxes).forEach((id) => {
        const e = el.querySelector('[data-testid="bld-' + id + '"]'); if (!e) return;
        const b = W.boxes[id], r = rectOf(W, (W.A.lay66 && doorBox(W, id)) || [b[0], b[1], (b[2] + b[5]) / 2, b[3], b[4], b[5]]); box(e, r.x, r.y, r.w, r.h); CUR.blds[id] = r;   // redoA2 (b)：66×54 的建築命中框＝門框（不是整棟前半盒，那會吃掉街上的點地）
      });
      seat(W, el, S);
      walkersOn(W, el);
    }
    // 主角：DOM 的可點框（透明；testid 照舊）
    let L = el.querySelector('.lc-layer');
    if (!L) { L = document.createElement('div'); L.className = 'lc-layer'; L.setAttribute('data-testid', 'local'); L.innerHTML = '<div class="trip-w lc-pc" data-testid="local-pc"><img alt="" draggable="false"></div>'; el.appendChild(L); }
    L.setAttribute('data-area', W.a); L.setAttribute('data-here', S.loc);
    const pe = L.firstChild; pe.style.width = px(pcr.w); pe.style.height = px(pcr.h); pe.style.transform = 'translate(' + px(pcr.x) + ',' + px(pcr.y) + ')';
    CUR.pcr = pcr;
    if (W.A.cam.ortho) {   // B1：平移歸零、記下這次排版時的鏡頭；名牌避讓
      el.classList.add('lc3e'); el.style.setProperty('--cx', '0px'); el.style.setProperty('--cy', '0px');
      const tq = scr(W, W.tgt[0], 0, W.tgt[1]); CUR.lay = [W.tgt[0], W.tgt[1], tq[0], tq[1]];
      dodge(el, pe);
    }
    X.onLayout.forEach((f) => f(CUR));   // DEV-ART3-c：點擊框、小卡、行動清單
  }

  // ================== 區內走動 ==================
  let SEEN, WALK = null, CROWD = null;
  const dirOf = (dx, dz) => (Math.abs(dx) >= Math.abs(dz) * 0.8 ? (dx > 0 ? 2 : 1) : (dz > 0 ? 0 : 3));
  function pathOf(A, from, to) {
    const p = A.routes[from].concat([A.hub], A.routes[to].slice().reverse()), out = [];
    p.forEach((q) => { const l = out[out.length - 1]; if (!l || Math.hypot(l[0] - q[0], l[1] - q[1]) > 0.05) out.push(q); });
    let L = 0; for (let i = 1; i < out.length; i++) L += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]);
    return { pts: out, len: L };
  }
  function startWalk(Tr, pa) {
    const A = CUR.W.A, P = pathOf(A, Tr.from, Tr.to), L = TRIP() && TRIP()._t ? TRIP()._t.lengthOf(Tr.hours) : clamp(0.9 * Tr.hours + 0.6, 1.2, 5);
    if (pa && pa.loc === Tr.from) { P.len += Math.hypot(P.pts[0][0] - pa.p[0], P.pts[0][1] - pa.p[1]); P.pts.unshift(pa.p); }   // DEV-ART3-c：主角剛走到物件旁，從那裡出發
    WALK = { P, L, prog: 0, last: performance.now() };
    veil();
    stepWalk(performance.now()); kick();
  }
  function veil() {
    const v = document.createElement('div'); v.className = 'trip-veil'; v.setAttribute('data-testid', 'local-veil'); v.title = '點一下跳過';
    v.addEventListener('pointerup', endWalk); document.body.appendChild(v); WALK.veil = v;
  }
  // DEV-ART3-c：點了畫面上的物件，主角先走到物件旁再做（then＝做那件事）。fx=0、選單「不演」、近在身邊：直接站過去、馬上做
  function approach(to, then) {
    const W = CUR.W, a = [W.pc.position.x, W.pc.position.z], d = Math.hypot(to[0] - a[0], to[1] - a[1]), M = TRIP() ? TRIP().mode() : 'full';
    W.pcAt = { loc: CUR.S.loc, p: to };
    if (!S3.fx || M === 'off' || d < 0.3 || WALK) { then(); return; }
    WALK = { P: { pts: [a, to], len: d }, L: clamp(d * 0.2, 0.35, 1.2) * (M === 'fast' ? 0.5 : 1), prog: 0, last: performance.now(), then };
    veil(); stepWalk(performance.now()); kick();
  }
  // DEV-ART3-f：沿一串點走 L 秒（換分區時走出、走進畫面邊緣）；then＝走完做的事（沒有＝重畫）
  function walkPts(pts, L, then, esc) {   // esc：B2 走路途中按 Esc＝取消（不做 then）；沒給＝照舊（Esc 跳到終點）
    if (WALK) endWalkQuiet();
    let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    WALK = { P: { pts, len }, L, prog: 0, last: performance.now(), then, esc };
    veil(); stepWalk(performance.now()); kick();
  }
  function walkPos(P, u) {
    let d = u * P.len;
    for (let i = 1; i < P.pts.length; i++) { const a = P.pts[i - 1], b = P.pts[i], s = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= s || i === P.pts.length - 1) { const f = s ? clamp(d / s, 0, 1) : 1; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, b[0] - a[0], b[1] - a[1]]; } d -= s; }
    const l = P.pts[P.pts.length - 1]; return [l[0], l[1], 0, 1];
  }
  function stepWalk(now) {
    const Wk = WALK; if (!Wk || !CUR) return;
    const dt = clamp((now - Wk.last) / 1000, 0, 0.1); Wk.prog += dt; Wk.last = Math.max(Wk.last, now);
    if (Wk.prog >= Wk.L) { endWalk(); return; }
    const u = clamp(Wk.prog / Wk.L, 0, 1), q = walkPos(Wk.P, u), W = CUR.W, O = W.A.cam.ortho, SN = O && X.sun;
    Wk.dist = (Wk.dist || 0) + Math.hypot(q[0] - W.pc.position.x, q[1] - W.pc.position.z);
    const fi = SN ? Math.floor(Wk.dist / SN.CFG.CYCLE_CELLS * 4) % 4 : Math.floor(Wk.prog * 8) % 4;   // v2 前置 2：相位由走過的距離推進（CYCLE_CELLS＝2 格一個 4 幀循環）
    W.pc.position.set(q[0], hAt(W, q[0], q[1]), q[1]);
    if (SN) { setFigC(W.pc, SN.bobbed(X.walkSrc(dirOf(q[2], q[3]), fi, W.phase === 'night'), WBOB[fi])); W.bob = 0; }   // 上下晃畫在圖裡，quad 不動（TA P11）
    else if (O) { setFigC(W.pc, X.walkSrc(dirOf(q[2], q[3]), fi, W.phase === 'night')); W.bob = WBOB[fi] / PLv(W.A.cam); }   // B1：4 幀＋身子上下晃 1 低解析像素
    else setFig(W.pc, dirOf(q[2], q[3]), [1, 0, 2, 0][fi], W.phase === 'night');
    W.pcLamp.position.set(q[0], 1.4, q[1] + 0.3);
    camAt(W, CUR.C.h, q[0], q[1], O ? dt : undefined);
    CUR.el.classList.add('lc-walk'); if (O) walkLayout(); else layout();
    const e = CUR.el.querySelector('.lc-pc'); if (e) { e.setAttribute('data-testid', 'walker-pc'); e.setAttribute('data-t', (Math.round(u * 1000) / 1000).toString()); }
  }
  function endWalk() {
    const Wk = WALK; if (!Wk) return;
    WALK = null; if (Wk.veil) Wk.veil.remove(); if (CUR) CUR.W.bob = 0;
    if (Wk.then) { Wk.then(); return; }
    const K0 = K(); if (K0) K0.emit();
  }
  // v2 大關②（?art=3e，js/stage3d_e3_move.js）：主角逐格移動——不經 WALK／遮罩（拿掉「點一下跳過」，uiux 9.2.1 M8）。dist＝這一段走過的格數（null＝站著）
  function pcPose(x, z, dx, dz, dist, dt) {
    if (!CUR) return; const W = CUR.W, O = W.A.cam.ortho, SN = O && X.sun, night = W.phase === 'night', dir = dirOf(dx, dz);
    W.pc.position.set(x, hAt(W, x, z), z);
    if (dist === null) setFig(W.pc, dir, 0, night);
    else { const fi = SN ? Math.floor(dist / SN.CFG.CYCLE_CELLS * 4) % 4 : Math.floor(dist * 2) % 4; if (SN) { setFigC(W.pc, SN.bobbed(X.walkSrc(dir, fi, night), WBOB[fi])); W.bob = 0; } else setFigC(W.pc, X.walkSrc(dir, fi, night)); }
    W.pcLamp.position.set(x, 1.4, z + 0.3); W.pcAt = { loc: CUR.S.loc, p: [x, z] };
    camAt(W, CUR.C.h, x, z, dt); if (O) walkLayout(); else layout();
  }
  function endWalkQuiet() { const Wk = WALK; WALK = null; if (Wk && Wk.veil) Wk.veil.remove(); if (CUR) CUR.W.bob = 0; }
  // B1 走路的幀：來源可以換（正式 GAD 48×72＝16×24 貼圖的幀來了，換掉 X.walkSrc 就好）。佔位：跨、站、跨、站（照舊的小人幀），站的那兩幀身子高 1 像素
  const WBOB = [0, 1, 0, 1];
  function setFigC(m, c) { const t = tx(c); if (m.material.map !== t) { m.material.map = t; m.material.needsUpdate = true; } }
  // B1：走路（或鏡頭還在緩動）時只挪主角的可點框；鏡頭挪了多少，人、房子、小地點的框與名牌整片平移多少（正交鏡頭＝純平移），不重跑 layout()
  function walkLayout() {
    const W = CUR.W, el = CUR.el, pcr = figRect(W, W.pc), pe = el.querySelector('.lc-pc'), r0 = CUR.lay;
    if (pe) { pe.style.width = px(pcr.w); pe.style.height = px(pcr.h); pe.style.transform = 'translate(' + px(pcr.x) + ',' + px(pcr.y) + ')'; }
    CUR.pcr = pcr;
    if (r0) { const q = scr(W, r0[0], 0, r0[1]); el.style.setProperty('--cx', px(q[0] - r0[2])); el.style.setProperty('--cy', px(q[1] - r0[3])); }
  }
  // B1 名牌避讓（最小修正）：壓在主角身上的名牌（房子、小地點、人）淡掉，主角露出來；位置不動
  function dodge(el, pe) {
    const P = pe.getBoundingClientRect(), hit = (r) => r.width > 0 && r.right > P.left + 2 && r.left < P.right - 2 && r.bottom > P.top + 2 && r.top < P.bottom - 2;
    el.querySelectorAll('.bld > span, [data-a=spot], .fig[data-a=street] > span').forEach((e) => e.classList.toggle('o3-dodge', hit(e.getBoundingClientRect())));
  }
  window.addEventListener('keydown', (e) => {
    if (!WALK) return;
    if (e.key === 'Escape' && WALK.esc) { const f = WALK.esc; endWalkQuiet(); f(); }
    else if (e.key === ' ' || e.key === 'Escape' || e.key === 'Spacebar') endWalk();
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  // ================== 接上 js/ui.js ==================
  let PREV = null; const PREVW = {};
  function drop(W) {
    const seen = new Set(), free = (t) => { if (t && t.isTexture && !seen.has(t)) { seen.add(t); t.dispose(); } };
    W.scene.traverse((o) => { if (o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } if (o.geometry) o.geometry.dispose(); [].concat(o.material || []).forEach((m) => { if (seen.has(m)) return; seen.add(m); Object.values(m).forEach(free); if (m.uniforms) Object.values(m.uniforms).forEach((u) => free(u && u.value)); m.dispose(); }); });   // uniforms：v2 前置 2 人物著色器的圖集
    free(W.lampTex); if (U && U.uLamp.value === W.lampTex) U.uLamp.value = null;   // v2 前置 2：共用的燈光圖 uniform 別再指著收掉的那張（進新一區先畫的 warm／陰影探測會把它再傳一次）
  }
  // v2 前置 2（?art=3e）：剛造好的一區先整個畫一次（不裁切、畫進 8×8）——幾何、貼圖第一次上傳都在進場景時做完，走路時不會因為新東西進畫面掉一幀
  function warm(W) {
    const R = S3.renderer(), off = []; W.scene.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; off.push(o); } });
    const rt = new T.WebGLRenderTarget(8, 8); R.setRenderTarget(rt); R.render(W.scene, W.cam); R.setRenderTarget(null); rt.dispose();
    off.forEach((o) => (o.frustumCulled = true));
  }
  function leave() { if (WALK) endWalkQuiet(); if (MOUNTED) { S3.unmount(); MOUNTED = false; } CUR = null; }
  function after(root, S) {
    const C = cfgOf(S), H = K() && K().HOOKS, Tr = H && H.lastTrip;
    if (SEEN === undefined) SEEN = Tr ? Tr.n : 0;
    const fresh = Tr && Tr.n !== SEEN; if (fresh) SEEN = Tr.n;
    if (PREV) { PREV = null; if (CUR) Array.from(CUR.el.children).forEach((e) => { if (e._pv !== undefined) { e.style.visibility = e._pv; delete e._pv; } }); }
    if (!C) { leave(); return ORIG.after(root, S); }
    S3.ensure();
    ORIG.after(root, { scene: '-' });   // js/ui_local.js（PixiJS 那套）先拿下
    const el = root.querySelector(C.dun ? '.dun' : C.town ? '.plan' : '.wildscene');   // DEV-ART3-o：地城門口畫在 .dun 裡
    if (S3.status() !== 'ready' || !el) { leave(); return; }   // 載入中：先照原本的像素畫面
    T = S3.T();
    if (E3) Object.keys(WORLDS).forEach((k) => { if (k !== C.a) { drop(WORLDS[k]); delete WORLDS[k]; } });   // v2 前置 E2（?art=3e）：離開的那一區整個回收（幾何、材質、貼圖），回來再造
    if (!WORLDS[C.a]) { try { WORLDS[C.a] = build(C.a, C.A); } catch (e) { DEDUP = null; S3.fail('造景失敗', e); return; } WORLDS[C.a].warm = !(E3 && X.sun && C.A.cam.ortho); }
    const W = WORLDS[C.a];
    if (fresh && WALK) endWalkQuiet();
    if (!CUR || CUR.W !== W) W.camT = null;   // B1：剛進來＝主角放正中
    W.moodHard = !CUR || CUR.W !== W || Math.abs(S.t - (W.moodT === undefined ? S.t : W.moodT)) > 180; W.moodT = S.t; W.casterDirty = true;   // v2 前置 2：進場景、跳時間（睡覺、載入）＝太陽硬切；施影者只在狀態變了時數
    CUR = { W, el, S, C };
    // layout80b (D)（製作人 15:0x）：80×96 灰窯唯一出口＝踩稅卡橫木（js/stage3d_e3_move.js）；拿掉「離開・地圖」，牌樓只是景（不可點、不換場景、不掛「出口」牌）
    if (C.town && C.A.lay80) { const bl = el.querySelector('[data-testid=btn-leave]'), g = el.querySelector('[data-testid=bld-gate]'); if (bl) bl.remove(); if (g) { g.removeAttribute('data-a'); g.style.display = 'none'; } }
    const md = moodNow(); if (!W.mood || W.mood.join() !== [md[0], md[1], Math.round(md[2] * 2) / 2].join()) applyMood(W, [md[0], md[1], Math.round(md[2] * 2) / 2]);
    openState(W, S);
    const en = X.entry; if (en) { X.entry = null; if (en.loc === S.loc) W.pcAt = { loc: S.loc, p: en.p }; }   // DEV-ART3-f：從別的分區走過來的，站在進來的那一邊
    const pa = W.pcAt; if (pa && pa.loc !== (S.siteHome ? S.siteHome.home : S.loc)) W.pcAt = null;   // DEV-ART3-c：主角站在剛點過的物件旁（換了小地點就回站位）；UIC-T1：鎮內借地點情境（siteHome）不算換地點，主角留在原互動格
    const st = W.pcAt ? W.pcAt.p : standOf(W.A, S.loc), night = W.phase === 'night';
    W.pc.position.set(st[0], hAt(W, st[0], st[1]), st[1]); setFig(W.pc, 0, 0, night); W.pcLamp.position.set(st[0], 1.4, st[1] + 0.3);
    camAt(W, C.h, st[0], st[1], S3.fx ? 0 : undefined);   // B1（正交）：這一下不挪，鏡頭在迴圈裡緩動跟上；fx=0 一次到位
    MOUNTED = S3.mount(el, VW, C.h);
    if (!MOUNTED) return;
    if (!W.warm) { W.warm = true; warm(W); }
    layout();
    const M = TRIP() ? TRIP().mode() : 'full';
    if (fresh && S3.fx && M !== 'off' && Tr.to === S.loc && Tr.from !== Tr.to && W.A.spots[Tr.from] && W.A.routes[Tr.from] && SITES().areaWalk(Tr.from, Tr.edges)) startWalk(Tr, pa);
    else if (en && en.loc === S.loc && en.from && S3.fx && M !== 'off') walkPts(en.pts || [en.from, en.p], en.L);   // DEV-ART3-f：從畫面邊緣走進來（DEV-ART3-o：換張時一路走到要去的小地點，en.pts）
    particles(W, S3.fx ? performance.now() / 1000 : 0);
    draw();
    S3.probe(draw, (on) => { Object.values(WORLDS).forEach((w) => { w.sun.castShadow = on; }); });
    if (S3.status() !== 'ready') return;
    kick();
  }
  S3.subscribe(() => {
    if (S3.status() === 'ready' || S3.status() === 'failed' || !S3.wanted()) { const S = K() && K().S; if (S && (CUR || cfgOf(S) || S3.status() === 'failed')) { if (S3.status() !== 'ready') leave(); const K0 = K(); if (K0) K0.emit(); } }
  });
  // js/ui.js walkerStyle：街上的路人。立體場景裡照 js/stage3d_folk.js 的行程走，立牌挪到那一點，DOM（透明，可點的孩子要用）蓋在立牌上
  function walker(plan, p, el) {
    if (!CUR || !CUR.C.town || !X.folk.has(CUR.W)) return ORIG.walker(plan, p, el);
    return X.folk.walker(el);
  }

  LOC.after = after;
  LOC.walker = walker;
  LOC.on = (S) => !!cfgOf(S) || ORIG.on(S);
  LOC.walking = () => !!WALK || ORIG.walking();

  // DEV-ART3-c：互動（js/ui_local3d_hit.js）用的內部接口
  const X = { onBuild: [], onLayout: [], onFrame: [], follow: null, T: () => T, cur: () => CUR, scr, rectOf, doorBox, lampMap, figRect, mesh, phong, tx, rep, boxU, crag, standee, approach, walking: () => !!WALK, VW, snap, face,
    walkSrc: (dir, i, lamp, v) => SS.fig(dir, [1, 0, 2, 0][i], lamp, v), shell: null, terrace: null, PLh, PLv, E3, blk, INSET, styled,   // B1（js/stage3d_e3.js）
    newFig, setFig, figRectAt, hitOf, box, dirOf, FH,   // DEV-ART3-e（js/stage3d_folk.js）
    U: () => U, walkPts, pcPose, entry: null, fade: (a, b) => { if (!U || !U.uFdA) return; const k = (q) => (q ? q.k : 0), y = (q) => (q ? q.y : 0); if (a) U.uFdA.value.fromArray(a.r); if (b) U.uFdB.value.fromArray(b.r); U.uFdK.value.set(k(a), k(b), y(a), y(b)); },   // B2（js/stage3d_e3_shop.js）
 prop: (W, p, seed) => prop(W, W.A, W.pal, p, seed, true), matC, hAt, bake, lantern: (W, parent, x, y, z, s, col) => lantern(W, parent, x, y, z, s, W.pal, col), worlds: () => WORLDS,   // DEV-ART3-f（js/ui_local3d_exit.js）
    touch: () => { dirty = true; if (S3.fx) kick(); else if (!pend) pend = setTimeout(() => { pend = 0; draw(); }, 30); },
    redraw: () => { if (!CUR || !MOUNTED) return; if (S3.fx && raf) dirty = true; else draw(); } };
  window.SHL_LOCAL3D = {
    on: () => !!CUR && MOUNTED, walking: () => !!WALK,
    // 測試用：目前的場景（null＝沒有立體場景）
    state() {
      if (!CUR) return null;
      const W = CUR.W, r = (q) => q && { x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.w), h: Math.round(q.h) };
      const fc = (id) => { const b = W.boxes[id], p = scr(W, (b[0] + b[3]) / 2, b[4] * 0.45, b[5]); return [Math.round(p[0]), Math.round(p[1])]; };
      return { area: W.a, here: CUR.S.loc, view: CUR.C.town ? 'town' : 'wild', stage: MOUNTED, level: S3.level(), mood: W.mood, pc: r(CUR.pcr), tags: CUR.tags,
        blds: CUR.blds ? Object.keys(CUR.blds).map((id) => Object.assign({ id, c: fc(id) }, r(CUR.blds[id]))) : [], walk: WALK ? { u: clamp(WALK.prog / WALK.L, 0, 1), L: WALK.L } : null,
        // DEV-ART3-b：有名字的人站在哪（世界座標）、名牌（畫面座標）、畫得出來的路人幾個
        npcs: W.npcs.filter((m) => m.visible).map((m) => [Math.round(m.position.x * 100) / 100, Math.round(m.position.z * 100) / 100]), labs: CUR.labs || {}, walkers: W.walkers.filter((m) => m.visible).length, walkCap: W.A.walkCap || 0 };
    },
    _t: {
      draw, layout: () => CUR && layout(),
      // 主角挪到 (x, z)（截圖與遮擋測試用；不動規則）
      // B1：主角站到 (x, z)、鏡頭照死區跟一步（dt 秒；不給＝一次到位）。回傳鏡頭中心、主角在畫面上的位置
      follow(x, z, dt) { if (!CUR) return null; const W = CUR.W; W.pc.position.set(x, hAt(W, x, z), z); camAt(W, CUR.C.h, x, z, dt); const q = scr(W, x, 0, z); return { tgt: W.tgt.slice(), camT: W.camT && W.camT.slice(), p: q, go: !!W.camGo }; },
      place(x, z, dir) { if (!CUR) return; const W = CUR.W; W.camT = null; W.pc.position.set(x, hAt(W, x, z), z); setFig(W.pc, dir || 0, 0, W.phase === 'night'); camAt(W, CUR.C.h, x, z); layout(); draw(); },
      // 主角看得到幾成：跟拿掉主角的那一張比，有差的像素＝看得到的主角；再關深度測試畫一次當分母
      vis() {
        if (!CUR) return null;
        const W = CUR.W, R = S3.renderer(), m = W.pc, w = VW >> 1, h = CUR.C.h >> 1, rt = new T.WebGLRenderTarget(w, h);
        const shot = () => { R.setRenderTarget(rt); R.render(W.scene, W.cam); const b = new Uint8Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, b); return b; };
        const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6) n++; return n; };
        m.visible = false; const none = shot(); m.visible = true; const seen = diff(none, shot());
        m.material.depthTest = false; m.renderOrder = 999; const all = diff(none, shot());
        m.material.depthTest = true; m.renderOrder = 0; R.setRenderTarget(null); rt.dispose(); draw();
        return { seen, all, frac: all ? seen / all : 0 };
      },
      bench: (n) => S3.bench((i) => { if (CUR) { particles(CUR.W, i * 0.05); draw(); } }, n),
      worlds: () => Object.keys(WORLDS), W: () => CUR && CUR.W,
      // 剪影看得到多少：主角留著，比對剪影開／關兩張的差
      ghost() {
        if (!CUR) return null;
        const W = CUR.W, R = S3.renderer(), w = VW >> 1, h = CUR.C.h >> 1, rt = new T.WebGLRenderTarget(w, h);
        const shot = () => { R.setRenderTarget(rt); R.render(W.scene, W.cam); const b = new Uint8Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, b); return b; };
        let n = 0; draw(); W.ghost.visible = false; const a = shot(); W.ghost.visible = true; const b = shot();
        for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6) n++;
        R.setRenderTarget(null); rt.dispose(); draw(); return n;
      },
      // DEV-ART3-b 壓力測試（只給測試用）：鎮上街頭換成 n 個有名字的人（原本的人在前，再從名冊補不是孩子、這時在場的人）；crowd(0) 還原
      crowd(n) {
        const G = window.SHL, S = G && G.state, D0 = D(), P = S && D0.PLACES[S.loc], SP = P && window.SHL_SCENES.spots[P.plan]; if (!SP) return 0;
        if (!CROWD) CROWD = { loc: S.loc, street: P.street.slice(), sp: SP.length };
        const P0 = D0.PLACES[CROWD.loc], SP0 = window.SHL_SCENES.spots[P0.plan];
        P0.street.length = 0; CROWD.street.forEach((q) => P0.street.push(q)); SP0.length = CROWD.sp;
        if (n) {
          const NX = window.SHL_NPC, SE = window.SHL_SEASON, LW = window.SHL_LAW;
          const sk = (q) => (NX && NX.vacant && NX.vacant(q)) || (SE && !SE.present(q, S.t)) || (D0.NPCS[q].fig === 'fig_child' && LW && LW.avoid && LW.avoid());   // 跟 js/ui.js 不上街的條件一樣
          const more = Object.keys(D0.NPCS).filter((id) => !P0.street.includes(id) && D0.NPCS[id].name && D0.NPCS[id].fig !== 'fig_child' && !sk(id));
          more.slice(0, Math.max(0, n - P0.street.filter((q) => !sk(q)).length)).forEach((q) => P0.street.push(q));
          while (SP0.length < P0.street.length) SP0.push([400, 300]);
        } else CROWD = null;
        G._k.emit(); return document.querySelectorAll('.lc3 .fig[data-a=street]').length;
      },
      // DEV-ART3-d 風格表的預覽（只給測試與截圖）：在目前的立體畫布上畫另一張擺設表（SD.PREVIEW 或 SD.AREA）、可換一筆風格；
      // 名牌與點擊框先藏起來，畫面上沒有主角。preview() 不帶參數＝回到原本的場景（任何一次重畫也會回去）
      preview(id, styleId, hour, wx) {
        if (!CUR || !MOUNTED) return null;
        const el = CUR.el;
        if (!id) { if (PREV) { PREV = null; Array.from(el.children).forEach((e) => { if (e._pv !== undefined) { e.style.visibility = e._pv; delete e._pv; } }); const K0 = K(); if (K0) K0.emit(); } return null; }
        const A = SD.PREVIEW[id] || SD.AREA[id]; if (!A) return null;
        const key = id + ':' + (styleId || ''), W = PREVW[key] || (PREVW[key] = build(id, A, styleId));
        const md = moodNow(); if (hour !== undefined) { md[0] = hour < 5 || hour >= 20 ? 'night' : hour < 7 ? 'dawn' : hour >= 17 ? 'dusk' : 'day'; md[2] = hour; } if (wx) md[1] = wx;
        applyMood(W, [md[0], md[1], Math.round(md[2] * 2) / 2]);
        if (!PREV) Array.from(el.children).forEach((e) => { if (!e.matches('[data-testid=stage3d]')) { e._pv = e.style.visibility; e.style.visibility = 'hidden'; } });
        PREV = { W, real: CUR.W }; CUR.W = W; W.pc.visible = false; W.camT = null;
        camAt(W, CUR.C.h, A.cam.target[0], A.cam.target[2]); particles(W, 0); draw();
        const kinds = Object.keys(A.blds || {}).map((b, i) => { const q = styled(A.blds[b], W.St, 101 + i * 17); return { id: b, wall: q.wall, roof: q.roof[0], tile: q.tile }; });
        return { area: id, style: W.St.name, pal: W.St.pal, blds: kinds };
      },
    },
    _x: X,
  };
})();
