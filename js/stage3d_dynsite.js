/* 《山海錄》DEV-ART3-m（H 包）立體場景——動態地點的疊加框架（分鏡 docs/design/scene-boards-huiyao-v0.1.md 7.2；只在 ?art=3）。
 * 須在 js/stage3d_dark.js 之後載入；接 SHL_LOCAL3D._x 的 dyn（js/ui_local3d.js cfgOf 的一行呼叫點）、follow、onLayout、onFrame。
 *
 * ・現場（S.scene === 'dynsite'）：用動態點的近點（s.near）所在地點的立體場景當底（NEAR：近點 → 底的擺設表）；在那個地點登記的「可疊的空地」（BASES[底].clear）
 *   疊上一組這種動態點的擺件與人（KINDS）。主角站在空地旁（clear 的 stand），鏡頭跟著主角。底的東西照舊在（人、燈、煙）；底的可互動物件不出現（現場沒有那些按鈕）。
 *   近點還沒有立體場景（灰窯原還沒做的地方）：cfgOf 回 null，照舊是原本的畫面（借背景＋面板）。
 * ・面板（dyn-panel、dyn-status、dyn-act-*、dyn-buy-*、btn-dyn-leave）全部留著，收到左上角；行動列照舊。
 *   疊上去的物件裡，面板上每一顆行動鈕對一個物件（KINDS[種].hits：act → 第幾個擺件）：腳下亮環（鈕反灰＝沒有亮環、點不了）、點了主角走過去、按的就是那一顆鈕（結算一樣）。
 * ・階段（stage）：on 正在（camp 偵察過才畫人，人數＝s.men）／held 易手／cleared 清空（流寇營：人沒了、火熄了）／shut 市集收攤（07:00–17:00 以外）／after 散了之後（X().ghosts，散掉那天與隔天）。
 * ・平常的畫面：近點就是這個底的、已知（known ≥ 2）的動態點（或剛散的），在場景邊上（BASES[底].far）畫一個縮小的遠景，不可點、沒有人；傳聞中（known 1）的不畫。
 * ・硬性規定：流寇營不畫被綁的人（肉票只在帳本與委託字裡）；獸巢只畫獸的影子（不放敵人立牌）；野壇、廢墟不畫屍首（收屍＝兩座蓋草蓆的土堆）。
 *
 * 之後新地點要能當底：在 BASES 加一筆（地點的擺設表 id → clear: [[空地中心 x, z, 半徑, 主角站 x, z]], far: [[遠景 x, z]]），再在 NEAR 把近點對到它。
 *   空地要避開那張擺設表的重心、房子外框（W.boxes）、SD.INTER 的營地／柴／翻找處（tests/e2e-devart3m.js 會量）。
 * 新的動態點種類：在 KINDS 加一筆 { r 半徑, props(st) 擺件, figs(st) 人, hits { act: [擺件序號, 環半寬, 環半深, 高] }, beasts? }，st＝{ stage, s, men, owner, open, src, sj, far }。 */
'use strict';

(function () {
  const SD = window.SHL_STAGE3D_DATA, L3 = window.SHL_LOCAL3D, X = L3 && L3._x;
  if (!SD || !X || !SD.PROPS) return;
  const ART = SD.art, P = SD.PROPS, DY = () => window.SHL_DYN, G = () => window.SHL;
  const R = (ry, p) => Object.assign(p, { ry });   // 擺件轉向（擺好之後轉）

  // ================== 可以當底的地點：可疊的空地與遠景的位置 ==================
  // clear：[中心 x, z, 半徑, 主角站 x, z]（避開重心與可互動物件）；fo：在現場時鏡頭跟主角的比例（太大會看到地面的盡頭）；k：疊上去的小景縮放（窄的地方）；far：平常畫面邊上遠遠的小景 [x, z]
  const BASES = {
    huiyao: { clear: [[14.8, 5.0, 2.6, 12.0, 6.6]], fo: 0.4, far: [[12.4, -12.4], [-13.2, -11.6]] },   // 灰窯鎮鎮外：東邊柵外的空地（稅卡 gd11 的營地、柴之南）
    chishi: { clear: [[-5.0, 9.2, 2.4, -1.8, 10.4]], fo: 0.55, far: [[-10.4, -7.2], [11.2, -8.0]] },   // 赤石廢礦：礦戶矮屋南邊的碎石坡（礦戶 yk08 的營地、柴之南）
    duyin: { clear: [[7.2, 8.4, 2.6, 7.2, 12.2]], fo: 0.6, far: [[-14.0, -14.4]] },   // 渡陰關鎮外：關城南邊、官道旁的空地（破曉募兵處之南）
    poxiao: { clear: [[-4.4, 8.4, 2.6, -7.8, 10.0]], fo: 0.8, far: [[13.6, 4.0], [14.4, 0.8]] },   // 破曉營外：營門西南、官道邊（關外難民營的對面）
    shigu: { clear: [[3.2, 4.8, 2.5, 3.2, 8.6]], fo: 0.6, far: [[9.2, -0.4], [-5.2, 2.8]] },   // 撿骨師營地：骨列南邊的空地
    yachao: { clear: [[2.8, 8.0, 2.4, 2.8, 11.8]], fo: 0.6, far: [[7.2, 2.0], [-7.2, 1.2]] },   // 鴉巢：林子南緣、來路旁
    houxiang: { clear: [[-12.0, 2.0, 1.8, -10.0, 2.4]], fo: 0.55, k: 0.75, far: [[-7.6, -8.0]] },   // 後巷：巷子西口外的空地（窄，疊上去的小景縮成四分之三；左上角看得到地面的盡頭，剛好被面板蓋住）
    kugu: { clear: [[13.6, 6.9, 2.2, 13.6, 8.6]], fo: 0.5, far: [[-21.0, -10.8], [20.4, 10.4]] },   // DEV-ART3-p 枯骨獸徑：東段脊頂的路上（獸潮道口再往東）
    liekou: { clear: [[11.6, 3.6, 2.4, 11.6, 6.4]], fo: 0.6, far: [[-8.0, 6.4], [15.6, -8.4]] },   // DEV-ART3-p 酉神裂口：神骨堆南邊、往撿骨師營地的路旁
    guyao: { clear: [[-8.6, 2.4, 2.2, -8.6, 5.2]], fo: 0.5, far: [[-16.4, -3.0], [16.2, -2.4]] },   // DEV-ART3-q 古窯口：窯前木牌西邊、往西那條路旁
    fenchang: { clear: [[-5.8, 4.4, 1.8, -5.8, 6.8]], fo: 0.5, far: [[-15.6, -9.0]] },   // DEV-ART3-q 墳場：坡腳、窯邊廬東邊
    guzhong: { clear: [[2.2, 7.6, 1.6, 2.2, 9.6]], fo: 0.5, k: 0.8, far: [] },   // DEV-ART3-q 古塚：墓道尾端外的乾地（隱藏地點：NEAR 不對到這裡）
    fuzhao: { clear: [[3.6, -5.4, 1.8, 3.6, -3.4]], fo: 0.5, k: 0.85, far: [[-14.0, -8.6]] },   // DEV-ART3-o 腐骨沼・甲：北岸土堤東邊的乾地（水寨的營地之北；沼裡只有這幾塊乾地）
  };
  // 近點 → 底（近點沒有立體場景的不列：退回原本的畫面）
  const NEAR = { huiyao: 'huiyao', chishi: 'chishi', duyin: 'duyin', poxiao: 'poxiao', shigu: 'shigu', yachao: 'yachao', houxiang: 'houxiang', fuzhao: 'fuzhao', kugu: 'kugu', liekou: 'liekou', guyao: 'guyao' };   // DEV-ART3-o：fuzhao＝腐骨沼甲張；DEV-ART3-p：kugu、liekou；DEV-ART3-q：古窯一帶的動態點疊在古窯口

  // ================== 這裡才有的擺件 ==================
  const cv = (() => { const C = {}; return (key, w, h, draw) => C[key] || (C[key] = (() => { const c = ART.cnv(w, h); draw(c.getContext('2d')); return c; })()); })();
  const Rc = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const flat = (k, w, d, mt, y) => { const m = k.mesh(new k.T.PlaneGeometry(w, d), mt, false, true); m.rotation.x = -Math.PI / 2; m.position.y = y || 0.016; m.renderOrder = 1; k.G.add(m); return m; };
  // 獸窩口：[種, x, z]（亂石底下一個黑洞，洞口一圈踩禿的土）
  P.denmouth = (k) => {
    const T = k.T, st = k.matC('denrock', () => k.phong({ map: k.rep('stone'), flatShading: true }));
    flat(k, 2.2, 1.4, k.matC('trodden', () => k.phong({ color: 0x4a3e30, transparent: true, opacity: 0.8, depthWrite: false })), 0.012);
    const a = k.mesh(new T.DodecahedronGeometry(1.0, 0), st); a.scale.set(1.4, 0.75, 0.9); a.position.set(0, 0.55, -0.45); k.G.add(a);
    const h = k.mesh(new T.CircleGeometry(0.5, 10), k.matC('denhole', () => new T.MeshBasicMaterial({ color: 0x060504 })), false, false); h.scale.set(1.1, 0.8, 1); h.position.set(0, 0.36, 0.38); h.rotation.x = -0.35; k.G.add(h);
  };
  // 毛與骨渣：[種, x, z]（地上幾撮毛、碎骨）
  P.fur = (k, p, seed) => {
    const T = k.T, r = ART.rng(seed + 3), fm = k.matC('fur', () => k.phong({ color: 0x5a4a3a })), bm = k.matC('bonebit', () => k.phong({ color: 0xd8d0bc }));
    for (let i = 0; i < 7; i++) { const m = k.mesh(new T.ConeGeometry(0.08, 0.14, 4), i % 3 ? fm : bm, false); m.position.set((r() - 0.5) * 1.1, 0.04, (r() - 0.5) * 0.7); m.rotation.set(r() * 3, r() * 3, 1.4); k.G.add(m); }
  };
  // 爪痕石：[種, x, z, 大小]（一塊大石，面上三道白的抓痕）
  const clawTex = () => cv('claw', 16, 16, (g) => { Rc(g, 0, 0, 16, 16, '#6a6660'); for (let i = 0; i < 3; i++) for (let y = 2; y < 14; y++) Rc(g, 4 + i * 3 + Math.round(y * 0.25), y, 1, 1, '#d8d2c4'); });
  P.clawrock = (k, p) => { const s = p[3] || 0.7, m = k.mesh(new k.T.BoxGeometry(s * 1.3, s, s * 0.9), [k.phong({ color: 0x6a6660 }), k.phong({ color: 0x6a6660 }), k.phong({ color: 0x7a766e }), k.phong({ color: 0x4a4640 }), k.phong({ map: k.tx(clawTex()) }), k.phong({ color: 0x5a5650 })]); m.position.y = s / 2; m.rotation.y = 0.2; k.G.add(m); };
  // 不該在那裡的顏色：[種, x, z, 半徑, 濃淡]（異色的地；獸潮源頭帶紅、怪化者巢發青）
  P.oddground = (k, p) => { const T = k.T, c = p[5] || '#7a2a3a', m = flat(k, (p[3] || 2) * 2, (p[3] || 2) * 1.5, k.matC('odd:' + c + (p[4] || 1), () => new T.MeshBasicMaterial({ map: k.tx(cv('odd', 32, 24, (g) => { for (let y = 0; y < 24; y++) for (let x = 0; x < 32; x++) { const d = Math.hypot((x - 16) / 16, (y - 12) / 12) + Math.sin(x * 0.7 + y) * 0.1; if (d < 1) { g.fillStyle = 'rgba(255,255,255,' + (d > 0.75 ? 0.35 : 0.7) + ')'; g.fillRect(x, y, 1, 1); } } })), color: new T.Color(c), transparent: true, opacity: 0.75 * (p[4] || 1), depthWrite: false })), 0.014); m.castShadow = false; };
  // 布招（小旗）：[種, x, z, 布色, 高]
  P.pennant = (k, p) => { const T = k.T, h = p[4] || 2.2; k.blk(k.G, 0.06, h, 0.06, 0, h / 2, 0, k.dark); const f = k.mesh(new T.PlaneGeometry(0.5, 0.9), k.matC('pen:' + p[3], () => k.phong({ color: new T.Color(p[3] || '#a8332a'), side: T.DoubleSide })), false); f.position.set(0.28, h - 0.5, 0); k.G.add(f); };
  // 錢箱：[種, x, z]（鐵角的木箱，上了鎖）
  P.strongbox = (k) => { k.blk(k.G, 0.6, 0.42, 0.42, 0, 0.21, 0, k.matC('sbox', () => k.phong({ color: 0x4a2e1c }))); const ir = k.matC('sboxir', () => k.phong({ color: 0x8a8c90, specular: 0x666666, shininess: 30 })); [-0.28, 0.28].forEach((a) => k.blk(k.G, 0.05, 0.44, 0.44, a, 0.22, 0, ir)); k.blk(k.G, 0.1, 0.12, 0.04, 0, 0.3, 0.22, ir); };
  // 收屍：兩座蓋了草蓆的土堆（不畫屍首）：[種, x, z]
  P.mounds = (k) => { const T = k.T, e = k.matC('mound', () => k.phong({ color: 0x5a4a38, flatShading: true })), mt = k.matC('mat', () => k.phong({ map: k.rep('thatchroll') }));
    [[-0.45, 0], [0.5, 0.15]].forEach(([a, b]) => { const m = k.mesh(new T.SphereGeometry(0.45, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), e); m.scale.set(1.6, 0.5, 0.8); m.position.set(a, 0, b); k.G.add(m); const s = k.blk(k.G, 1.1, 0.04, 0.55, a, 0.2, b, mt); s.rotation.z = 0.05; }); };
  // 燒剩的半面牆：[種, x, z, 長, 高, 轉向]
  P.burntwall = (k, p) => { const [, , , L, h, rot] = p, G0 = new k.T.Group(); G0.rotation.y = rot || 0; k.G.add(G0); const wm = k.matC('burnt', () => k.phong({ map: k.rep('brick'), color: 0x4a3a34 })), r = ART.rng(29);
    for (let x = -L / 2; x < L / 2 - 0.01; x += 0.5) { const hh = h * (0.35 + r() * 0.65) * (1 - Math.abs(x) / L * 0.6); k.blk(G0, 0.5, hh, 0.3, x + 0.25, hh / 2, 0, wm); } };
  // 釘死的小屋：[種, x, z, 門被踹開？]（土屋、門窗釘著橫板、窗縫一點光；踹開＝橫板掉了、門洞黑的）
  P.boarded = (k, p) => {
    const T = k.T, hs = k.house({ x: 0, z: 0, w: 2.2, d: 1.8, h: 1.6, wall: 'mud', roof: ['thatch', 0.8, 0.3], tile: 'thatch', posts: 'wood', door: 'plain', wins: 1 }, 7); k.G.add(hs.g);
    if (!p[3]) { [[0, 0.6], [0, 0.95], [0.75, 1.05]].forEach(([x, y], i) => k.blk(k.G, i === 2 ? 0.55 : 0.8, 0.09, 0.05, x - 0.3, y, 0.94, k.wood, false).rotation.z = (i - 1) * 0.15);
      k.blk(k.G, 0.04, 0.22, 0.02, 0.45, 1.0, 0.95, k.matC('crack', () => k.phong({ color: 0x3a2008, emissive: new T.Color(0xffa040), emissiveIntensity: 0.8 })), false); }
    else k.blk(k.G, 0.6, 1.0, 0.04, -0.3, 0.5, 0.95, k.matC('doorgap', () => new T.MeshBasicMaterial({ color: 0x080606 })), false);
  };
  // 車轍與垃圾：[種, x, z, 半徑]（市集散了：兩道彎彎的車轍、幾片碎布與菜葉）
  P.ruts = (k, p, seed) => { const T = k.T, r = ART.rng(seed), d = k.matC('rut', () => k.phong({ color: 0x2e2620, transparent: true, opacity: 0.7, depthWrite: false })), R0 = p[3] || 2;
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 1.4; [-0.25, 0.25].forEach((o) => { const m = k.mesh(new T.PlaneGeometry(0.42, 0.1), d, false, true); m.rotation.set(-Math.PI / 2, 0, -a); m.position.set(Math.cos(a) * (R0 + o), 0.013, Math.sin(a) * (R0 + o) * 0.7); k.G.add(m); }); }
    ['#8a3a2a', '#6a7a3a', '#a89a6a', '#5e6a72'].forEach((c, i) => { const m = k.mesh(new T.PlaneGeometry(0.22, 0.16), k.matC('litter' + c, () => k.phong({ color: new T.Color(c), side: T.DoubleSide })), false); m.rotation.set(-Math.PI / 2, 0, r() * 3); m.position.set((r() - 0.5) * 2.4, 0.02, (r() - 0.5) * 1.6); k.G.add(m); }); };
  // 新冒出的藥草與露頭的礦（臨時採集點）：[種, x, z]
  P.freshpatch = (k, p, seed) => { const T = k.T, r = ART.rng(seed + 5), gm = k.matC('fresh', () => k.phong({ color: 0x6a9a3a, flatShading: true })), om = k.matC('freshore', () => k.phong({ color: 0x8a8c96, flatShading: true }));
    for (let i = 0; i < 9; i++) { const m = k.mesh(new T.ConeGeometry(0.1, 0.4 + r() * 0.2, 4), gm, false); m.position.set((r() - 0.5) * 1.6, 0.2, (r() - 0.5) * 1.0); k.G.add(m); }
    [[0.7, -0.3], [-0.5, 0.4]].forEach(([a, b]) => { const m = k.mesh(new T.DodecahedronGeometry(0.28, 0), om); m.position.set(a, 0.12, b); m.scale.y = 0.6; k.G.add(m); }); };

  // ================== 每種動態點一筆 ==================
  const TENT = (x, z, w, d, h, ry, c) => ['tent', x, z, 'torn', w, d, h, ry, { cloth: c, stripe: null }];
  const KINDS = {
    // 流寇營：三頂破帳、一圈拒馬、火堆還溫著、搶來的貨箱；偵察過才看得到人（坐著的、磨刀的、放哨的）。不畫被綁的人。
    camp: { r: 2.7, sp: 1.15,
      props: (st) => {
        const after = st.stage === 'after', lo = after ? 0.5 : 1;
        const L = [
          ['rock', -3.0, 2.3, 0.55],                                                                                  // 0 營邊的大石（摸營：躲在後面看）
          after ? ['ashheap', 0.1, 0.5, 0.35] : st.stage === 'cleared' ? ['ashheap', 0.1, 0.5, 0.45] : ['campfire', 0.1, 0.5],   // 1 火堆（談）
          TENT(2.1, -0.3, 1.6, 1.8, 1.25 * lo, after ? -1.3 : -0.8, '#726a5c'),                                           // 2 最邊上那頂（清剿：摸掉落單的）
          R(0.15, ['chevaux', 0.1, 2.2]),                                                                             // 3 營門的拒馬（強攻）
          ['crate', 1.6, 1.0, 0.5],                                                                                   // 4 搶來的貨箱（搜營）
          TENT(-1.5, -1.0, 1.8, 2.0, 1.4 * lo, after ? 1.0 : 0.35, '#6a6258'), TENT(0.6, -1.8, 2.0, 2.2, 1.5 * lo, after ? 0.6 : -0.15, '#5e584e'),
          R(after ? 2.2 : 0.9, ['chevaux', -2.2, 1.1]), R(after ? -1.2 : -0.7, ['chevaux', 2.3, 1.6]), R(after ? 0.4 : 1.5, ['chevaux', -2.8, -0.9]),
          ['crate', 2.05, 1.3, 0.4], ['barrel', 1.2, 1.55], ['woodpile', -1.2, 1.9],
        ];
        if (st.stage === 'held') L.push(['banner', 2.9, -1.4]);
        return L;
      },
      figs: (st) => {
        if (st.stage === 'held') return [[2.4, -1.0, 'armsfold:' + (st.owner === 'warlord' ? 'soldier' : 'hatman') + ':1'], [-0.6, 1.0, 'sitlow:' + (st.owner === 'warlord' ? 'soldier' : 'hatman') + ':0']];
        if (st.stage !== 'on' || !st.s.scouted) return [];   // 偵察之前看不到人
        const slots = [[-0.7, 1.05, 'sitlow:thug:0'], [0.95, 0.35, 'sitlow:thug:1', [1500, 2]], [-1.9, 0.25, 'squat:thug:0', [600, 2]], [2.9, 1.05, 'armsfold:thug:1'], [-2.5, -1.9, 'stand:thug:0']];
        return slots.slice(0, Math.max(0, Math.min(5, st.men)));
      },
      hits: { scout: [0, 0.8, 0.6, 1.2], talk: [1, 0.7, 0.55, 0.8], sneak: [2, 1.1, 0.9, 1.4], storm: [3, 1.0, 0.5, 1.0], loot: [4, 0.7, 0.55, 0.9] } },
    // 獸巢（獸潮源頭＝更大、地發紅）：亂石圈出一片踩禿的地、滿地骨頭和毛、爪痕；獸的影子進出（不是敵人立牌）
    den: { r: 2.6, sp: 1.1,
      props: (st) => {
        const L = [['denmouth', 0, -1.3]];                                                                         // 0 窩口（清巢）
        if (st.stage === 'after') return [['bonepile', -0.6, 0.4], ['bonepile', 1.0, 0.1], ['fur', 0.2, 0.8]];
        if (st.src) L.push(['oddground', 0, 0, 2.6, 0.8, '#8a2a24']);
        L.push(['rock', -2.2, -0.9, 0.7], ['rock', -1.3, -2.1, 0.8], ['rock', 1.4, -2.1, 0.75], ['rock', 2.4, -0.6, 0.6], ['rock', 2.1, 1.3, 0.45], ['rock', -2.4, 1.0, 0.5],
          ['bonepile', -0.6, 0.6], ['bonepile', 1.1, 0.2], ['fur', 0.3, 0.9], ['fur', -1.4, 0.1], ['clawrock', 2.6, -1.5, 0.75]);
        if (st.src) L.push(['bonepile', -1.6, 1.6], ['deadtree', -2.9, -2.2], ['clawrock', -2.7, 0.2, 0.6]);
        if (st.stage === 'held' || st.f4) L.push(['stake', -2.8, 0.6], ['mulecart', 2.9, -2.4, 0.3, st.f4 ? '#4a3a2a' : null, 0]);   // 山獵盟的記號樁、合獸門的籠車（勢力事件 F4 搶獵場時才有；易手給合獸門後籠車留著）
        return L;
      },
      figs: () => [], beasts: (st) => (st.stage === 'on' ? (st.src ? 3 : 2) : 0),
      hits: { clearDen: [0, 1.2, 0.8, 1.2], f4hunt: [-2, 0.6, 0.5, 1.6], f4catch: [-1, 1.1, 0.7, 1.2] } },
    // 遊方市集：三輛騾車圍成一圈、攤上掛布招；07:00–17:00 有人（叫賣、討價、看熱鬧）
    fair: { r: 2.8, sp: 1.25,
      props: (st) => {
        if (st.stage === 'after') return [['ruts', 0, 0, 2.0], ['ashheap', 1.2, -0.8, 0.3]];
        const open = st.stage !== 'shut';
        return [
          ['tarpstall', -0.6, 0.1, 0, open ? 1 : 0, open ? 'goods' : null, '#8a5a3a', 1.2],                       // 0 攤（交易）
          ['strongbox', 2.0, -1.2],                                                                                // 1 錢箱（洗劫）
          ['mulecart', -2.7, -0.7, 1.2, '#a8946a', 0], ['mulecart', 2.9, -0.4, -1.3, '#8a7a5a', 0], ['mulecart', 0.0, -2.5, 0.1, '#9a8a6a', 1],
          ['pennant', -2.4, -1.6, '#a8332a', 2.4], ['pennant', 2.4, -1.8, '#c9a24a', 2.1], ['pennant', -0.1, 1.5, '#3a5a6a', 1.8],
          open ? ['mstall', 1.4, 0.7, 'mat'] : ['mstall', 1.4, 0.7, 'tied'], ['crate', -2.6, 0.9, 0.5], ['barrel', 3.0, 1.0],
        ];
      },
      figs: (st) => (st.stage === 'on' ? [[-0.7, -0.5, 'point:hatman:1', [700, 2]], [-0.3, 1.05, 'side:woman:0'], [1.5, 1.9, 'armsfold:elder:1'], [2.3, 0.4, 'squat:man:1'], [-2.1, 1.6, 'side:man:0']]
        : st.stage === 'shut' ? [[-2.7, 0.0, 'sitlow:hatman:0']] : []),
      hits: { trade: [0, 0.95, 0.6, 1.0], rob: [1, 0.55, 0.45, 0.6] } },
    // 遺跡（裂隙＝獸徑裂口一帶，底下透紅光）：地面塌出一個口子，石階往下，看不到底；一兩個探頭的人
    relic: { r: 2.6,
      props: (st) => {
        if (st.stage === 'after') return [['scree', 0, -0.4], ['rock', -1.6, 0.6, 0.4], ['rock', 1.5, 0.3, 0.35]];
        const L = [['sinkhole', 0, -0.5, 1.7, st.sj ? 1 : 0], ['scree', 2.1, -1.6], ['rock', -2.0, -1.4, 0.5], ['rock', -2.4, 0.4, 0.35], ['tuft', 1.9, 0.9], ['tuft', -1.5, 1.4]];
        if (st.stage === 'held') L.push(['pennant', -1.9, -1.9, '#6a1e1e', 2.4], ['pennant', 2.3, -0.1, '#6a1e1e', 2.0]);   // 拜裂教佔著
        return L;
      },
      figs: (st) => (st.stage === 'on' ? [[-1.9, 0.2, 'squat:man:1', [1600, 2]], [1.9, 0.5, 'stand:hatman:0']] : st.stage === 'held' ? [[-0.9, 1.35, 'stand:crone:0']] : []),
      hits: { enter: [0, 1.7, 1.2, 1.8], probe: [1, 0.9, 0.7, 1.0] } },
    // 災後廢墟：燒黑的樑柱倒在地上、半面牆、灰；有東西在翻找；地窖口（進去）
    ruin: { r: 2.6, sp: 1.2,
      props: () => [
        ['charbeam', -1.1, -0.6, 2.6, 0.4, 0.25],                       // 0 焦樑堆（拾荒）
        ['mounds', -2.0, 1.4],                                          // 1 收屍（兩座蓋草蓆的土堆）
        ['cellar', 2.0, -1.0, 1.0, 1.2],                                // 2 地窖口（進去）
        ['charbeam', 0.7, -1.6, 2.2, -0.3, 0], ['charbeam', 1.0, 0.6, 1.8, 1.2, 0.12], ['burntwall', -0.4, -2.4, 3.2, 1.5, 0.05], ['ashheap', 0.1, 0.2, 0.4], ['ashheap', -2.2, -1.3, 0.3], ['shards', 1.6, 1.4]],
      figs: (st) => (st.stage === 'after' ? [] : [[0.3, -0.2, 'squat:drunk:1', [900, 2]]]),
      hits: { scav: [0, 1.3, 0.7, 1.0], bury: [1, 1.1, 0.6, 0.6], enter: [2, 0.8, 0.8, 0.8] } },
    // 野壇：路邊石頭壘起的壇、插著新香、供品；一個跪拜的人（散了：香熄）
    altar: { r: 2.0,
      props: (st) => [['cairn', 0, -0.5, 1.7, st.stage === 'after' ? 0 : 1], ['censer', 0.1, 0.55], ['bowl', -0.55, 0.4, 1], ['jar', 0.7, 0.2], ['tuft', -1.3, -0.4], ['tuft', 1.4, -0.9], ['rock', 1.6, 0.6, 0.3]],
      figs: (st) => (st.stage === 'after' ? [] : [[0.2, 1.3, 'squat:woman:0', [2200, 2]]]),
      hits: { help: [0, 0.8, 0.6, 1.4], offer: [1, 0.55, 0.45, 0.8] } },
    // 臨時採集點（程式有名字、還不會生成）：一片新冒出的草、新露的礦；採完就消失
    patch: { r: 1.6, props: (st) => (st.stage === 'after' ? [] : [['freshpatch', 0, 0]]), figs: () => [], hits: {} },
    // 要犯藏處（接口，第一版不生成）：林子裡一間門窗釘死的小屋、門口的腳印、窗縫一點光；散了：門被踹開
    hideout: { r: 2.2, props: (st) => [['boarded', 0, -0.6, st.stage === 'after' ? 1 : 0], ['deadtree', -2.0, -1.2], ['tuft', 1.6, 0.8], ['fur', 0.2, 0.9]], figs: () => [], hits: {} },
    // 怪化者巢（接口，第一版不生成）：地上一灘不該在那裡的顏色、扭曲的枯樹；不畫人；散了：痕跡淡掉
    lair: { r: 2.2, props: (st) => [['oddground', 0, 0, 2.0, st.stage === 'after' ? 0.35 : 1, '#2a6a5a'], ['deadtree', -1.4, -1.0], ['deadtree', 1.2, -1.6]], figs: () => [], hits: {} },
  };
  // 記號樁：[種, x, z]（山獵盟插在獵場邊的木樁，綁一條紅布）
  P.stake = (k) => { k.blk(k.G, 0.1, 1.3, 0.1, 0, 0.65, 0, k.wood).rotation.z = 0.12; const f = k.mesh(new k.T.PlaneGeometry(0.16, 0.5), k.matC('stakerag', () => k.phong({ color: 0xa8332a, side: k.T.DoubleSide })), false); f.position.set(0.12, 1.0, 0.02); k.G.add(f); };
  // 獸的影子（只是剪影：深色、扁平；不是敵人立牌）
  const beastTex = () => cv('beastsh', 20, 11, (g) => { ['.....11.............', '....1111............', '...111111.......1...', '..11111111111111....', '.1111111111111111...', '1111111111111111....', '..11111111111111....', '...1111111111111....', '...11.11....11.11...', '...1..1......1..1...', '...1..1......1..1...'].forEach((row, y) => { for (let x = 0; x < 20; x++) if (row[x] === '1') Rc(g, x, y, 1, 1, '#141210'); }); });

  // ================== 現在要疊什麼 ==================
  let OVER = null;   // 測試用：強制用某個底（yachao、houxiang 這兩處沒有近點對到，用它驗）
  const today = () => (G() && G().dayOf ? G().dayOf(G().state.t) : 0);
  function stageOf(s) {
    if (s.kind === 'fair') return s.state === 'active' && !DY().fairOpen(G().state.t) ? 'shut' : 'on';
    return s.state === 'held' ? 'held' : s.state === 'cleared' ? 'cleared' : 'on';
  }
  function stOf(s, ghost) {
    const kind = (ghost || s).kind;
    if (ghost) return { kind, stage: 'after', s: ghost, men: 0, owner: null, src: false, sj: false };
    return { kind, stage: stageOf(s), s, men: s.men || 0, owner: s.owner, src: !!s.source, sj: s.kind === 'relic' && s.block === 'sj', f4: !!(DY().siteEvActs && DY().siteEvActs(s).length) };
  }
  const baseOf = (near) => OVER || NEAR[near];
  // cfgOf 的呼叫點（js/ui_local3d.js）：不是現場＝undefined（照原本）；現場但近點沒有立體場景＝null（退回原本的畫面）；否則借那個地點的擺設表
  let DYNAT = null;
  X.dyn = (S) => {
    if (!S || S.scene !== 'dynsite') {
      if (DYNAT) { const W = X.worlds()[DYNAT.a]; if (W && W.pcAt && W.pcAt.dyn) W.pcAt = null; DYNAT = null; }
      return undefined;
    }
    const D0 = DY(); if (!D0) return null;
    const id = D0.X().at, s = D0.find(id), gh = s ? null : (D0.X().ghosts || []).find((g) => g.id === id);
    const near = s ? s.near : gh ? gh.near : S.loc, a = baseOf(near), A = a && SD.AREA[a], B = a && BASES[a];
    if (!A || !B) return null;
    const c = B.clear[0];
    if (!DYNAT || DYNAT.id !== id || DYNAT.a !== a) { DYNAT = { id, a }; X.entry = { loc: S.loc, p: [c[3], c[4]], dyn: id }; }
    return { a, A, town: false, h: 410, dyn: { id, near, st: s ? stOf(s) : gh ? stOf(null, gh) : null, c } };
  };
  // 主角走到物件旁之後（approach）也算在這個現場裡（換了現場才回站位）
  const ap0 = X.approach;
  X.approach = (to, then) => { ap0(to, () => { const C = X.cur(); if (C && C.C.dyn && C.W.pcAt) C.W.pcAt.dyn = C.C.dyn.id; then(); }); const C = X.cur(); if (C && C.C.dyn && C.W.pcAt) C.W.pcAt.dyn = C.C.dyn.id; };
  // 鏡頭：現場跟著主角（主角站在空地旁）
  const fo0 = X.follow;
  X.follow = (W) => { const C = X.cur(); if (C && C.C.dyn) { if (W.pcAt && !W.pcAt.dyn) W.pcAt.dyn = C.C.dyn.id; return BASES[W.a].fo || 0.6; } return fo0 ? fo0(W) : undefined; };

  // ================== 造一組疊加的小景 ==================
  function blob(W) { const T = X.T(), b = new T.Mesh(new T.PlaneGeometry(1, 1), W.blobMat); b.rotation.x = -Math.PI / 2; b.renderOrder = 1; b.scale.set(SD.FIG * 0.78 || 0.8, SD.FIG * 0.36 || 0.36, 1); b.userData.o3ov = 1; return b; }
  function make(W, st, cx, cz, k, withFigs) {
    const T = X.T(), def = KINDS[st.kind] || KINDS.camp, sp = def.sp || 1, list = def.props(st), root = new T.Group(), stat = new T.Group(), parts = [];
    const y0 = X.hAt(W, cx, cz);
    list.forEach((p, i) => {
      const q = p.slice(); q[1] = cx + p[1] * k * sp; q[2] = cz + p[2] * k * sp;
      const m = X.prop(W, q, 700 + i); m.position.set(q[1], y0, q[2]); if (p.ry) m.rotation.y = p.ry; m.scale.setScalar(k);
      parts.push(m);
    });
    const hitIdx = new Set(Object.values(def.hits || {}).map((h) => (h[0] < 0 ? list.length + h[0] : h[0])));
    parts.forEach((m, i) => { if (hitIdx.has(i) && withFigs) root.add(m); else stat.add(m); });
    const sb = stat.children.length ? X.bake(stat) : stat; root.add(sb);
    root.traverse((m) => { if (!withFigs) m.userData.o3ov = 1; });
    W.scene.add(root);
    const out = { root, parts, list, figs: [], beasts: [], k, cx, cz };
    if (withFigs) {
      (def.figs(st) || []).forEach((f, i) => {
        const fx = cx + f[0] * sp * k, fz = cz + f[1] * sp * k, m = X.newFig(W), y = X.hAt(W, fx, fz); m.position.set(fx, y, fz); m.userData = { o3ov: 1, spec: f[2], anim: f[3], ph: i * 431 }; m.visible = true;
        W.scene.remove(m); root.add(m); setSpec(m, 0); const b = blob(W); b.position.set(m.position.x, y + 0.02, m.position.z); root.add(b); out.figs.push(m);
      });
      const nb = def.beasts ? def.beasts(st) : 0;
      for (let i = 0; i < nb; i++) { const m = X.standee(beastTex(), 1.5, 0.82, (W.A.cam.pitch * Math.PI) / 180); m.material.color.setHex(0x1a1816); m.castShadow = false; m.userData = { o3ov: 1, i }; root.add(m); out.beasts.push(m); }
    }
    return out;
  }
  function setSpec(m, ms) {
    const u = m.userData, q = u.spec.split(':'), fr = u.anim ? Math.floor((ms + u.ph) / u.anim[0]) % u.anim[1] : 0;
    X.setFig(m, 0, 0, false, '~' + q[0] + ':' + q[1] + ':' + fr + ':' + (q[2] || 0));
    const mt = m.material; if (mt.emissiveMap !== mt.map) { mt.emissiveMap = mt.map; mt.emissive.setHex(0xffffff); mt.needsUpdate = true; }
  }
  function drop(W, o) { if (!o) return; W.scene.remove(o.root); }
  // 這個底在平常畫面裡要畫的遠景：近點對到這個底、已知（known ≥ 2）且還在（或剛清空）的點；剛散掉的（散的那天與隔天）畫散了之後的樣子
  function farList(W) {
    const D0 = DY(); if (!D0 || !D0.X) return [];
    const x = D0.X(), d = today(), out = [];
    D0.sites().forEach((s) => { if (s.known >= 2 && (D0.live(s) || s.state === 'cleared') && baseOf(s.near) === W.a) out.push(stOf(s)); });
    (x.ghosts || []).forEach((g) => { if (g.day >= d - 1 && baseOf(g.near) === W.a) out.push(stOf(null, g)); });
    return out.slice(0, (BASES[W.a].far || []).length);
  }
  const keyOf = (st) => st ? [st.kind, st.stage, st.s.id, st.s.scouted ? 1 : 0, st.men, st.owner, st.src ? 1 : 0, st.sj ? 1 : 0, st.f4 ? 1 : 0].join('|') : '';

  // ================== 每次排版 ==================
  const px = (v) => Math.round(v) + 'px';
  function onLayout(C) {
    const W = C.W, B = BASES[W.a]; if (!B || !W.hit) return;
    const Z = W.dyn3 || (W.dyn3 = { cur: null, far: [] });
    const dn = C.C.dyn;
    // 現場的那一組
    const st = dn && dn.st, key = dn ? dn.id + ':' + keyOf(st) + ':' + dn.c.join(',') : '';
    if (!Z.cur || Z.cur.key !== key) {
      drop(W, Z.cur && Z.cur.o); Object.keys(W.hit.objs).filter((k) => /^dyn:/.test(k)).forEach((k) => delete W.hit.objs[k]);
      Z.cur = { key, o: st ? make(W, st, dn.c[0], dn.c[1], B.k || 1, true) : null, st };
    }
    // 平常畫面的遠景
    const fl = dn ? [] : farList(W), fk = fl.map(keyOf).join(';');
    if (Z.farKey !== fk) { Z.far.forEach((o) => drop(W, o)); Z.farKey = fk; Z.far = fl.map((s, i) => make(W, s, B.far[i][0], B.far[i][1], 0.7, false)); }
    if (!dn || !Z.cur.o) return;
    // 現場：面板上的每一顆行動鈕 → 疊上去的一個物件（亮環、點擊框；點了＝按那顆鈕）
    const o = Z.cur.o, def = KINDS[st.kind] || {}, root = C.el.parentNode;
    Object.keys(def.hits || {}).forEach((act) => {
      const btn = root.querySelector('[data-testid="dyn-act-' + act + '"]'); if (!btn) return;
      const h = def.hits[act], i = h[0] < 0 ? o.list.length + h[0] : h[0], m = o.parts[i]; if (!m) return;
      const key = 'dyn:' + act, off = btn.disabled || btn.classList.contains('off'), x = m.position.x, z = m.position.z;
      let ob = W.hit.objs[key];
      if (!ob) { const ms = []; m.traverse((q) => { if (q.isMesh) ms.push(q); }); const k = o.k; ob = W.hit.objs[key] = { key, g: m, meshes: ms, box: [x - h[1] * k, 0, z - h[2] * k, x + h[1] * k, h[3] * k + 0.2, z + h[2] * k], stand: [x, z + h[2] * k + 0.7], ring: { visible: true, rx: h[1], rz: h[2], cx: 0, cz: 0 } }; }
      ob.ring.visible = !off; (W.hit.extra = W.hit.extra || []).push(ob);
      let e = C.el.querySelector('[data-testid="o3-dyn-' + act + '"]');
      if (!e) { e = document.createElement('div'); e.className = 'o3hit'; e.setAttribute('data-testid', 'o3-dyn-' + act); C.el.appendChild(e); }
      e.setAttribute('data-o3', key); e.setAttribute('data-o3k', 'dyn'); e.setAttribute('data-o3for', 'dyn-act-' + act); e.setAttribute('tabindex', '0'); e.setAttribute('role', 'button');
      const nm = btn.querySelector('b'); e.setAttribute('aria-label', nm ? nm.textContent : act);
      if (off) e.setAttribute('aria-disabled', 'true'); else e.removeAttribute('aria-disabled');
      const r = X.rectOf(W, ob.box), w = Math.max(r.w, 56), hh = Math.max(r.h, 56);
      e.style.left = px(r.x + r.w / 2 - w / 2); e.style.top = px(r.y + r.h / 2 - hh / 2); e.style.width = px(w); e.style.height = px(hh);
    });
  }
  X.onLayout.splice(1, 0, onLayout);   // 出口（[0]）清空 W.hit.extra 之後、互動層（排亮環）之前
  // 會動的：人的兩幀輪流、獸的影子從窩口進出（fx 開著才動；每 0.1 秒跟著閒置的那一幀出去）
  let last = 0;
  X.onFrame.push((now) => {
    const C = X.cur(); if (!C || now - last < 100) return false; last = now;
    const Z = C.W.dyn3, o = Z && Z.cur && Z.cur.o; if (!o) return false;
    o.figs.forEach((m) => { if (m.userData.anim) setSpec(m, now); });
    const t = now / 1000;
    o.beasts.forEach((m, i) => {
      const per = 7 + i * 2.3, u = ((t + i * 3.1) % per) / per, out = u < 0.5 ? u * 2 : (1 - u) * 2, a = 0.6 + i * 1.9, d = 0.4 + out * 2.6;   // 從窩口往外走、再走回去
      m.position.set(o.cx + Math.cos(a) * d, X.hAt(C.W, o.cx, o.cz), o.cz - 1.0 + Math.sin(a) * d * 0.7 + 0.6);
      m.scale.x = (u < 0.5 ? 1 : -1) * (Math.cos(a) >= 0 ? 1 : -1); m.visible = out > 0.08;
    });
    return false;
  });

  // ================== 給測試與截圖 ==================
  L3._dyn = {
    BASES, NEAR, KINDS: Object.keys(KINDS),
    // 強制用某個底（null＝照近點）
    base(a) { OVER = a || null; },
    // 除錯入口：在某個底的近點旁生一個動態點（已知），直接進現場。kind＝camp／den／source／fair／relic／relicSj／ruin／altar／patch／hideout／lair
    spawn(kind, near, o) {
      const D0 = DY(), K = G(), S = K.state; o = o || {};
      const sj = kind === 'relicSj', k = sj ? 'relic' : kind === 'source' ? 'den' : kind;
      const slots = Object.keys(D0.SLOTS).filter((id) => (!sj || D0.SLOTS[id].block === 'sj') && (!near || D0.SLOTS[id].near === near) && !D0.sites().some((s) => s.slot === id));
      if (!slots.length) return null;
      const s = D0.force(k, slots[0], Object.assign({ until: today() + 5 }, kind === 'source' ? { source: true } : {}, o));
      s.known = 2; if (o.scouted) s.scouted = true;
      S.loc = s.near; D0.X().at = s.id; S.scene = 'dynsite'; S.townTab = null; S.event = null; S.combat = null; S.street = null; K._k.emit();
      return s.id;
    },
    // 目前的現場：底、空地、疊上去的東西（看得見的人數、影子、可點的物件與亮環）、遠景
    state() {
      const C = X.cur(); if (!C) return null; const W = C.W, Z = W.dyn3 || {}, o = Z.cur && Z.cur.o, R = (v) => Math.round(v);
      const hits = Object.keys(W.hit.objs).filter((k) => /^dyn:/.test(k)).map((k) => { const q = W.hit.objs[k], r = X.rectOf(W, q.box); return { act: k.slice(4), ring: q.ring.visible, box: q.box.map((v) => Math.round(v * 100) / 100), rect: { x: R(r.x), y: R(r.y), w: R(r.w), h: R(r.h) } }; });
      return { area: W.a, dyn: C.C.dyn ? { id: C.C.dyn.id, kind: Z.cur.st && Z.cur.st.kind, stage: Z.cur.st && Z.cur.st.stage, clear: C.C.dyn.c } : null, figs: o ? o.figs.filter((m) => m.visible).map((m) => m.userData.spec) : [],
        beasts: o ? o.beasts.length : 0, hits, far: (Z.far || []).map((f, i) => ({ at: [f.cx, f.cz], k: f.k, n: f.parts.length, kind: (farList(W)[i] || {}).kind, stage: (farList(W)[i] || {}).stage })), pc: [W.pc.position.x, W.pc.position.z] };
    },
  };
})();
