/* 《山海錄》DEV-ART3-p（G 包）立體場景——獸徑與裂口：枯骨獸徑（kugu：獸群東逃路 sj02、山獵盟獵棚 liepeng、獸潮道口 sj05、馴獸棚 xunshou〔隱〕）、
 * 酉神裂口外景（liekou：神骨堆 sj10、紅霧界線・酉 sj15）。分鏡 docs/design/scene-boards-huiyao-v0.1.md 5.1、5.3。
 * 須在 js/ui_local3d.js 之後、js/stage3d_kit.js 之前載入：背景人的換色（hunter 獵戶、bone 撿骨人、dawn 破曉兵、cultist 拜裂教、crow 鴉衛）要先包住 SHL_STAND.person，
 *   A 包的背景人（crowd）才拿得到；破曉兵、撿骨人、鴉衛的衣色照 js/stage3d_camp.js 的 SD.CAMP.fig（畫的時候才去拿，所以 camp 晚載入也沒關係）。
 *
 * ・地形用 js/stage3d_terrain.js：獸徑是一道山脊（levels 的 k:'ridge'：主脊＋兩條支脊，脊頂在 0、兩邊落 3.4）；裂口是一個深坑（k:'pit'：斜著裂、坑壁陡、北壁蓋地層斷面、坑底的紅光會呼吸）。
 * ・N13 紅霧（通用，別的地點照抄這幾欄就有）：
 *     遠景  backdrop 'redmist'（撿骨師營地那一條：西邊一片紅）／'riftsky'（這裡加的：整片天紅透、地平線上一道更紅的霧）
 *     貼地  擺設表 fog 那一欄多寫 red: 1＝紅霧帶（顏色照時辰：白天暗紅、黃昏紅得發黑、夜裡只剩暗光）；storm: 1＝只有紅霧潮時才有的那幾片
 *     霧牆  ['r_mistwall', x, z, 長, 高, 轉向]：一堵站著的紅霧（幾層往上翻湧的帶子）；紅霧潮時往前推 W.rift.push（照擺設表 redmist.push）
 *     霧柱  ['r_mistcol', x, z, 寬, 高]：從坑底往上湧的一柱紅霧
 *     加重  擺設表 redmist: { grade, fog, push }：紅霧潮（SHL_TIME 的 redmist 正打著）時整張偏紅（後製 gain）、遠處的霧拉近（能見度掉）、紅霧帶濃 1.7 倍、霧牆往前推
 * ・其他擺件（SD.PROPS，格式 [種, x, z, …]；名字都加 r_ 字頭，例如 r_bonestrew）：bonestrew 路邊亂掉的白骨（x2, z2, 根數）｜beastbones 巨獸骨架（轉向, 縮放）｜clawrock 爪痕岩（寬, 高, 深, 轉向）｜
 *   pelts 獵棚的皮牙箭桿架（轉向）｜hoofs 蹄印一路（x2, z2, 個數, 新?）｜xunpen 馴獸棚的一圈木柵（半徑）｜boarpole 兩人抬的山豬（轉向）｜sack 撿骨人的袋子｜
 *   riftgate 裂口的地城入口（棧道頂兩根木樁、破曉的布條、一盞快熄的燈、往下的棧道與繩梯；轉向, 往下多深）｜featherpillar 斷掉的金色羽柱（轉向）｜bonemound 神骨堆（半徑）｜
 *   wraiths 霧裡列隊的亡卒剪影（人數, 間距, 轉向）｜redbanner 被霧染紅的破曉旗｜cairn0 一圈小石（拜裂教跪的地方）
 * ・背景人、照何時開關的擺件用 A 包的 crowd／timed；「何時」多的條件（SD.TAGS，只讀狀態、只影響畫面）：tide 獸潮正在（S.world.tide）、pretide 獸潮快來了、
 *   redmist 紅霧潮正打著、riftx 紅霧潮過後裂口異動（同 js/game.js aftermathInfo 的 rift）、clear 接了「裂口殘影」清窟委託、xun 知道馬獸棚了（隱藏地點）。
 * ・地城外景：酉神裂口是地城（到了是地城門口 dun-door，「進入」是 dun-enter）。照 DEV-ART3-o 的做法登記 SD.DUNGATE.liekou＝'liekou'：到了門口先畫這張外景；
 *   INTER.liekou.liekou.objs 的 riftgate（棧道頂）＝dun-enter。AREA.liekou.dunGate 留著入口的位置與外框（測試量大小用）。站在 sj10、sj15 時，入口是「走過去」（o3-spot-liekou）。 */
'use strict';

(function () {
  const SD = window.SHL_STAGE3D_DATA, L3 = window.SHL_LOCAL3D, X = L3 && L3._x, SS = window.SHL_STAND;
  if (!SD || !SD.STYLE || !SD.TERRAIN || !X || !SS) return;
  const ART = SD.art, P = (a) => a.map((s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]);
  const R = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const TXC = {}, cv = (key, w, h, draw) => TXC[key] || (TXC[key] = (() => { const c = ART.cnv(w, h); draw(c.getContext('2d'), w, h); return c; })());
  const AREAS = ['kugu', 'liekou'];

  // ================== 色盤與風格 ==================
  const base = SD.PAL.huiyao;
  SD.PAL.kugu = Object.assign({}, base, {   // 曬白的骨、乾土黃、岩灰；點綴獵棚皮毛的赭、西邊的暗紅
    id: 'kugu', main: '#c8bca0', sub: '#4a3e2e', accent: '#a8402a', bounce: '#9a8a68',
    earth: P(['#6e6248', '#7a6c50', '#867858', '#928460', '#9e9068']), wild: P(['#5e5644', '#6a604c', '#766a54', '#82765c']),
    road: P(['#8e7c5a', '#9a8862', '#a6946a', '#b2a074']), grass: ['#7a6e44', '#968650', '#b2a060'],
    stone: ['#5e5a54', '#6e6a62', '#7e7a70', '#8e8a80'], rock: ['#3e3a36', '#4e4a44', '#5e5a52', '#6e6a60', '#7e7a6e', '#8e8a7c'],
    dry: ['#6e6034', '#8a783c', '#a8924e', '#c4ae66'], bush: ['#3e3a28', '#525034', '#68663e', '#7e7a4a'], lantern: '#c08a3a',
  });
  SD.PAL.liekou = Object.assign({}, base, {   // 暗紅、焦黑；地層的灰與赭；裂口底的紅光、羽柱的一點金
    id: 'liekou', main: '#6a2a22', sub: '#1a1210', accent: '#d8462a', bounce: '#6a2a20',
    earth: P(['#2a1c18', '#34221c', '#3e2a22', '#483026', '#52382c']), wild: P(['#2e1e1a', '#38241e', '#422a22', '#4c3026']),
    road: P(['#4e3a30', '#584236', '#624a3c', '#6c5242']), grass: ['#3a2a24', '#4a342c', '#5a4036'],
    stone: ['#3a3230', '#4a403c', '#5a4e48', '#6a5c54'], rock: ['#241c1a', '#302624', '#3c302c', '#4a3c36', '#584840', '#66544a'],
    dry: ['#4a2e24', '#5e3a2c', '#724834', '#86563e'], lantern: '#c08a3a',
  });
  const style = (o) => Object.assign({ wallMap: {}, walls: { wood: 1 }, roofMap: {}, roofs: { shed: 1 }, tileMap: {}, tiles: { thatch: 1 }, postMap: {}, plinth: 'stone', ground: 'wild', propMap: {} }, o);
  SD.STYLE.kugu = style({
    name: '枯骨獸徑', pal: 'kugu', flora: ['drygrass', 'deadtree'], props: ['r_bonestrew', 'r_beastbones', 'r_clawrock', 'r_pelts', 'r_hoofs', 'vultures'],
    light: { tint: 0xfff0d0, tintK: 0.15, sky: 0xd8d0c0, skyK: 0.25, fog: 1.25, fogC: 0xc8b8a0, mist: 0.03, contrast: 1.12, sat: 0.85, gain: [1.04, 1.0, 0.94], ao: 1.1, bloom: 0.9, sun: 1.1 },
    tall: 1, density: '空、高、乾：一道山脊斜過畫面，路在脊頂、被獸蹄踩爛；兩邊白骨亂成一行，北邊支脊上一間獵棚，南邊脊緣兩塊被爪刮過的大岩夾一條溝',
    landmarks: ['獵棚棚架上掛滿的皮、牙、箭桿（暖色）', '左上遠方的紅霧（遠景 redmist）', '路邊一副巨獸的骨架', '道口兩塊爪痕岩'], backdrop: 'redmist',
  });
  SD.STYLE.liekou = style({
    name: '酉神裂口', pal: 'liekou', flora: ['drygrass'], props: ['r_riftgate', 'r_mistwall', 'r_mistcol', 'r_featherpillar', 'r_bonemound', 'r_wraiths'],
    light: { tint: 0xffa080, tintK: 0.45, sky: 0xb06a5a, skyK: 0.45, fog: 0.72, fogC: 0x8a3a2a, mist: 0.22, contrast: 1.18, sat: 0.9, gain: [1.1, 0.93, 0.88], ao: 1.35, bloom: 1.15, sun: 0.85 },
    tall: 1, density: '大地的傷：畫面中間一道斜裂的深坑，北壁地層一層層露著、坑底發紅；左緣一堵站著的紅霧牆，右邊神骨堆，棧道從南沿往下',
    landmarks: ['裂口斷面與坑底的紅光（全場最低、最紅）', '棧道頂的兩根木樁、破曉的布條、一盞快熄的燈（地城入口）', '左緣的紅霧牆（sj15）', '倒在裂口邊的金色羽柱', '右邊的神骨堆（sj10）'], backdrop: 'riftsky',
  });

  // ================== 遠景：裂口的天（整片紅透、地平線上更紅的一道霧；遠處幾道斷崖的剪影） ==================
  const bd0 = ART.backdropTex;
  ART.backdropTex = function (kind, w, h) {
    if (kind !== 'riftsky') return bd0(kind, w, h);
    const c = ART.cnv(w, h), g = c.getContext('2d'), r = ART.rng(77);
    [['#5a2a24', 0.5, 34], ['#44201c', 0.66, 24], ['#2e1614', 0.82, 14]].forEach(([col, b, amp], j) => { const ph = r() * 10; for (let x = 0; x < w; x++) { const y = h * b - amp * (0.5 + 0.5 * Math.sin(x / (40 + j * 21) + ph)) - (x % (90 + j * 30) < 6 ? amp * 0.6 : 0); R(g, x, y, 1, h - y, col); } });
    const im = g.getImageData(0, 0, w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = (y & 1); x < w; x += 2) { const a = (0.3 + 0.7 * Math.min(1, y / (h * 0.75))) * (0.75 + 0.25 * Math.sin(x / 13 + y / 7)) * (x < w * 0.25 ? 1 : 0.7) * 0.55, o = (y * w + x) * 4; if (a < 0.05) continue; d[o] = d[o] * (1 - a) + 206 * a; d[o + 1] = d[o + 1] * (1 - a) + 60 * a; d[o + 2] = d[o + 2] * (1 - a) + 40 * a; d[o + 3] = Math.max(d[o + 3], Math.round(255 * Math.min(1, a * 2.2))); }
    g.putImageData(im, 0, 0);
    return c;
  };
  // 地面越低越暗（擺設表 depthShade: { h: 落差, col: 低處的顏色, k: 濃淡 }）：山脊兩邊的坡下、深坑的周圍一眼看得出在下面
  const gt0 = ART.groundTex;
  ART.groundTex = function (A, pal, St) {
    const c = gt0(A, pal, St), q = A.depthShade, hy = q && SD.TERRAIN.field(A); if (!hy) return c;
    const G = A.ground, PPU = SD.PPU, g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data, col = P([q.col])[0];
    for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) {
      const f = Math.min(1, Math.max(0, -hy(G.x0 + (x + 1) / PPU, G.z0 + (y + 1) / PPU) / q.h)) * q.k; if (f < 0.02) continue;
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const o = ((y + j) * c.width + x + i) * 4; if (o >= d.length) continue; d[o] = d[o] * (1 - f) + col[0] * f; d[o + 1] = d[o + 1] * (1 - f) + col[1] * f; d[o + 2] = d[o + 2] * (1 - f) + col[2] * f; }
    }
    g.putImageData(im, 0, 0); return c;
  };

  // ================== 背景人的換色（包住 SHL_STAND.person；A 包的 crowd 用） ==================
  // 獵戶：皮背心、毛帽（赭褐）；拜裂教：暗紅袍、黑頭巾。破曉兵、撿骨人、鴉衛直接用 js/stage3d_camp.js 的換色
  const MINE = { hunter: { z: '#3a2a1c', s: '#6a4a2c', S: '#8e6a42', t: '#5a4632', B: '#4a3626', b: '#2e2218', u: '#2a1e14' }, cultist: { z: '#3a1210', s: '#6a1e18', S: '#8a2a20', t: '#1e1614', B: '#3a1210', b: '#1e1210', u: '#2a0e0c' } };
  const CAMPV = ['dawn', 'bone', 'crow'];
  if (!SS.person._p) {
    const p0 = SS.person, a0 = SS.animal;
    SS.person = function (pose, v, fr, flip, head) {
      const C = SD.CAMP; if (!C || !C.fig || !(MINE[v] || CAMPV.indexOf(v) >= 0)) return p0(pose, v, fr, flip, head);
      if (MINE[v] && !C.VARS[v]) C.VARS[v] = MINE[v];
      return C.fig(v, 0, fr || 0, pose, !!flip);
    };
    SS.person._p = 1;
    // 動物剪影（只有輪廓、不畫傷口）：boar 山豬、sewn 馴獸棚裡身上有縫線的獸（一道淡色的線）、wraith 紅霧裡的霧妖（高瘦、駝背、暗紅）
    SS.animal = function (id, flip) {
      if (id !== 'boar' && id !== 'sewn' && id !== 'wraith') return a0(id, flip);
      return cv('rift:' + id + (flip ? 1 : 0), id === 'wraith' ? 14 : 24, id === 'wraith' ? 26 : 16, (g, w) => {
        const mx = (x, ww) => (flip ? w - x - ww : x);
        if (id === 'wraith') { const c = '#3a1410', d = '#6a221a'; R(g, mx(4, 6), 4, 6, 14, c); R(g, mx(5, 4), 1, 4, 4, c); R(g, mx(3, 2), 6, 2, 10, d); R(g, mx(9, 3), 7, 3, 12, c); R(g, mx(5, 2), 18, 2, 8, c); R(g, mx(8, 2), 18, 2, 7, c); R(g, mx(6, 1), 2, 1, 1, '#e0583a'); return; }
        const c = id === 'boar' ? '#2e2420' : '#3a3430';
        R(g, mx(4, 15), 5, 15, 7, c); R(g, mx(1, 5), 6, 5, 5, c); R(g, mx(0, 2), 8, 2, 2, c); R(g, mx(3, 1), 3, 2, 3, c); R(g, mx(18, 3), 6, 3, 2, c);
        [5, 8, 15, 17].forEach((x) => R(g, mx(x, 1), 12, 1, 4, c));
        if (id === 'boar') { R(g, mx(1, 1), 10, 1, 2, '#d8ccb0'); for (let x = 6; x < 18; x += 2) R(g, mx(x, 1), 4, 1, 1, c); }
        else { R(g, mx(2, 1), 7, 1, 1, '#c8a050'); for (let x = 7; x < 17; x += 2) R(g, mx(x, 1), 7 + (x % 4 ? 1 : 0), 1, 1, '#8a8478'); }   // 縫過的線：一行淡色的點
      });
    };
    if (SS.PERSON) { SS.PERSON.vars = SS.PERSON.vars.concat(Object.keys(MINE), CAMPV.filter((v) => SS.PERSON.vars.indexOf(v) < 0)); SS.PERSON.beasts = (SS.PERSON.beasts || []).concat(['boar', 'sewn', 'wraith']); }
  }

  // ================== 擺件 ==================
  SD.PROPS = SD.PROPS || {};
  const PR = {};
  const hyOf = (k) => (x, z) => (k.W.hy ? k.W.hy(x, z) : 0);
  const boneM = (k) => k.matC('rift:bone', () => k.phong({ color: 0xd8cfb8 }));
  const bonePiece = (k, G, r, x, y, z, s) => {   // 一根骨：長骨、肋骨、頭骨、插著的長骨（隨機）
    const T = k.T, bm = boneM(k), t = r();
    if (t < 0.45) { const b = k.mesh(new T.CylinderGeometry(0.035 * s, 0.03 * s, 0.7 * s, 5), bm); b.position.set(x, y + 0.05, z); b.rotation.set(Math.PI / 2 + (r() - 0.5) * 0.4, r() * 3, 0); G.add(b); const e = k.mesh(new T.SphereGeometry(0.06 * s, 5, 3), bm); e.position.set(x + Math.sin(b.rotation.y) * 0.33 * s, y + 0.06, z + Math.cos(b.rotation.y) * 0.33 * s); G.add(e); }
    else if (t < 0.7) { const b = k.mesh(new T.TorusGeometry(0.26 * s, 0.025, 3, 7, Math.PI * 0.8), bm); b.position.set(x, y + 0.04, z); b.rotation.set(-Math.PI / 2 + (r() - 0.5) * 0.6, 0, r() * 6); G.add(b); }
    else if (t < 0.85) { const b = k.mesh(new T.SphereGeometry(0.15 * s, 7, 5), bm); b.position.set(x, y + 0.12 * s, z); G.add(b); const j = k.mesh(new T.BoxGeometry(0.14 * s, 0.05 * s, 0.1 * s), bm); j.position.set(x, y + 0.03, z + 0.08 * s); G.add(j); }
    else { const b = k.mesh(new T.CylinderGeometry(0.04 * s, 0.03 * s, 0.9 * s, 5), bm); b.position.set(x, y + 0.36 * s, z); b.rotation.set((r() - 0.5) * 0.7, 0, (r() - 0.5) * 0.7); G.add(b); }   // 插在土裡
  };
  // 路邊亂掉的白骨：沿 (x, z)→(x2, z2) 一路，被獸群沖得歪歪扭扭：離線的遠近、大小、方向、疏密都亂（不是一條整齊的線）
  PR.r_bonestrew = (k, p, seed) => {
    const [, x0, z0, x1, z1, n] = p, r = ART.rng(seed * 13 + 7), hy = hyOf(k), y0 = hy(x0, z0), L = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L, nz = (x1 - x0) / L;
    for (let i = 0; i < (n || 12); i++) { const f = Math.min(1, Math.max(0, i / (n || 12) + (r() - 0.5) * 0.12)), o = (r() - 0.5) * 1.6 + Math.sin(f * 9 + seed) * 0.5, x = x0 + (x1 - x0) * f + nx * o, z = z0 + (z1 - z0) * f + nz * o; if (r() < 0.15) continue; const sz = 1.5 + r() * 1.1; bonePiece(k, k.G, r, x - x0, hy(x, z) - y0, z - z0, sz); rift(k.W).bones.push([x, z, o, sz]); }   // bones：測試量「不是一條整齊的線」
  };
  // 巨獸骨架：一條脊椎、兩排往上彎的大肋骨、一顆大頭骨（全場最大的骨頭）
  PR.r_beastbones = (k, p, seed) => {
    const { T, add, mesh, G } = k, bm = boneM(k), s = p[4] || 1, r = ART.rng(seed + 3); G.rotation.y = p[3] || 0;
    for (let i = 0; i < 9; i++) add(mesh(new T.DodecahedronGeometry(0.16 * s * (1 - i * 0.05), 0), bm), (-2.4 + i * 0.6) * s, 0.12 * s, 0);
    for (let i = 0; i < 6; i++) [-1, 1].forEach((sd) => { const R0 = (0.9 - Math.abs(i - 2) * 0.12) * s, m = add(mesh(new T.TorusGeometry(R0, 0.05 * s, 4, 8, Math.PI * (0.55 + r() * 0.15)), bm), (-1.6 + i * 0.55) * s, 0.05, sd * 0.06 * s); m.rotation.set(0, sd > 0 ? 0 : Math.PI, Math.PI * 0.02 + (r() - 0.5) * 0.15); m.rotation.y += Math.PI / 2; });
    const sk = add(mesh(new T.DodecahedronGeometry(0.5 * s, 0), bm), 2.8 * s, 0.38 * s, 0); sk.scale.set(1.5, 0.75, 0.9);
    add(mesh(new T.ConeGeometry(0.12 * s, 0.7 * s, 5), bm), 3.4 * s, 0.6 * s, 0.25 * s).rotation.z = -1.1; add(mesh(new T.ConeGeometry(0.12 * s, 0.7 * s, 5), bm), 3.4 * s, 0.6 * s, -0.25 * s).rotation.z = -1.1;
    const dk = k.matC('rift:hole', () => k.phong({ color: 0x1a1412 })); [-0.16, 0.16].forEach((z) => add(mesh(new T.BoxGeometry(0.16 * s, 0.14 * s, 0.1 * s), dk, false), 3.05 * s, 0.48 * s, z * s + (z > 0 ? 0.36 : -0.36) * s * 0.4));
  };
  // 爪痕岩：一塊大岩，朝外的那面一道道被獸爪刮出的深溝（四道一組、兩組）
  const clawTex = () => cv('claw', 24, 24, (g) => { for (let s = 0; s < 2; s++) for (let i = 0; i < 4; i++) { const x0 = 3 + s * 10 + i * 2.2; for (let y = 0; y < 16; y++) { const x = x0 + y * 0.32, yy = 3 + s * 4 + y; R(g, x, yy, 1, 1, '#141010'); R(g, x + 1, yy, 1, 1, 'rgba(210,200,180,0.7)'); } } });
  PR.r_clawrock = (k, p, seed) => {
    const { T, add, mesh, G } = k, [w, h, d] = [p[3] || 2.4, p[4] || 2.6, p[5] || 1.8], st = k.matC('rift:rock', () => k.phong({ map: k.rep('rock'), flatShading: true }));
    G.rotation.y = p[6] || 0;
    const m = add(mesh(new T.DodecahedronGeometry(1, 1), st), 0, h * 0.42, 0); m.scale.set(w / 2, h / 2, d / 2); m.rotation.y = seed;
    add(mesh(new T.DodecahedronGeometry(0.5, 0), st), w * 0.45, 0.2, d * 0.3).scale.set(1, 0.7, 1);
    const cm = k.matC('rift:claw', () => k.phong({ map: k.tx(clawTex()), transparent: true, alphaTest: 0.3 })), f = add(mesh(new T.PlaneGeometry(w * 0.75, h * 0.62), cm, false), 0, h * 0.48, d * 0.46); f.rotation.x = -0.25;
  };
  // 獵棚的皮牙箭桿架：兩根柱一根橫桿，掛一排皮（赭、褐、灰、帶斑）、一串串牙、一捆斜靠的箭桿
  PR.r_pelts = (k, p, seed) => {
    const { T, add, mesh, G, wood } = k, r = ART.rng(seed * 5 + 1); G.rotation.y = p[3] || 0;
    [-1.5, 1.5].forEach((x) => add(mesh(new T.CylinderGeometry(0.06, 0.07, 2.2, 5), wood), x, 1.1, 0)); add(mesh(new T.CylinderGeometry(0.05, 0.05, 3.3, 5), wood), 0, 2.0, 0).rotation.z = Math.PI / 2;
    const cols = [['#8a5a2a', '#a8743a'], ['#5e3e24', '#7a5432'], ['#7a7064', '#9a9082'], ['#a86a30', '#c88a44'], ['#4a3424', '#6a4a30']];
    for (let i = 0; i < 5; i++) {
      const cc = cols[(i + seed) % cols.length], c = cv('pelt' + i + seed, 12, 18, (g) => { for (let y = 0; y < 18; y++) { const hw = 3 + Math.sin(y / 18 * Math.PI) * 3 + (y < 3 ? 1.5 : 0); for (let x = Math.round(6 - hw); x < Math.round(6 + hw); x++) R(g, x, y, 1, 1, (x + y) % 5 ? cc[0] : cc[1]); } R(g, 1, 0, 2, 3, cc[0]); R(g, 9, 0, 2, 3, cc[0]); R(g, 2, 16, 2, 2, cc[1]); R(g, 8, 16, 2, 2, cc[1]); if (i % 2) for (let j = 0; j < 4; j++) R(g, 3 + r() * 6, 4 + r() * 10, 1, 1, '#2a1a10'); });
      add(k.standee(c, 0.62, 0.95), -1.2 + i * 0.6, 1.0, 0.02).rotation.z = (r() - 0.5) * 0.12;
    }
    const tc = cv('teeth', 3, 14, (g) => { R(g, 1, 0, 1, 14, '#3a2a1a'); for (let y = 2; y < 14; y += 2) R(g, 0, y, 3, 1, '#e8e0cc'); });
    [-1.35, -0.4, 0.9].forEach((x) => add(k.standee(tc, 0.12, 0.6), x, 1.35, 0.06));
    for (let i = 0; i < 9; i++) add(mesh(new T.CylinderGeometry(0.015, 0.015, 1.4, 3), k.matC('rift:shaft', () => k.phong({ color: 0xb89a6a }))), 1.75 + i * 0.03, 0.68, 0.15 + (i % 3) * 0.04).rotation.z = -0.18 + i * 0.01;
  };
  // 蹄印一路：一對對月牙形的蹄印，從 (x, z) 往 (x2, z2)（往東）；fresh＝新的（深、濕）
  const hoofTex = (fresh) => cv('hoof' + (fresh ? 1 : 0), 16, 16, (g) => { const c = fresh ? '#2a1e14' : '#5a4a36', c2 = fresh ? '#4a3622' : '#6e5c44'; [[2, 3], [9, 8]].forEach(([x, y]) => { R(g, x, y, 2, 4, c); R(g, x + 3, y, 2, 4, c); R(g, x, y + 4, 5, 1, c2); }); });
  PR.r_hoofs = (k, p, seed) => {
    const { T, mesh, G } = k, [, x0, z0, x1, z1, n, fresh] = p, r = ART.rng(seed + 11), hy = hyOf(k), y0 = hy(x0, z0), a = Math.atan2(z1 - z0, x1 - x0);
    const mt = k.matC('rift:hoof' + (fresh ? 1 : 0), () => k.phong({ map: k.tx(hoofTex(fresh)), transparent: true, alphaTest: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), geo = new T.PlaneGeometry(0.55, 0.55);
    for (let i = 0; i < (n || 14); i++) { const f = i / ((n || 14) - 1), x = x0 + (x1 - x0) * f + (r() - 0.5) * 1.3, z = z0 + (z1 - z0) * f + (r() - 0.5) * 1.3, m = mesh(geo, mt, false); m.rotation.set(-Math.PI / 2, 0, -a - Math.PI / 2 + (r() - 0.5) * 0.4); m.position.set(x - x0, hy(x, z) - y0 + 0.03, z - z0); G.add(m); }
  };
  // 馴獸棚：一圈削尖的木柵（缺一個口）、柵裡一個矮棚、一根拴獸的樁
  PR.r_xunpen = (k, p, seed) => {
    const { T, add, mesh, wood, dark } = k, rr = p[3] || 2.2, r = ART.rng(seed);
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; if (Math.abs(a - Math.PI / 2) < 0.35) continue; const h = 1.3 + r() * 0.3; add(mesh(new T.CylinderGeometry(0.08, 0.09, h, 5), wood), Math.cos(a) * rr, h / 2, Math.sin(a) * rr * 0.8); add(mesh(new T.ConeGeometry(0.08, 0.2, 5), wood), Math.cos(a) * rr, h + 0.1, Math.sin(a) * rr * 0.8); }
    add(mesh(k.boxU(1.6, 0.9, 1.0), wood), -0.6, 0.45, -0.9 * rr * 0.5); add(mesh(new T.BoxGeometry(1.8, 0.08, 1.2), dark), -0.6, 0.95, -0.9 * rr * 0.5).rotation.z = 0.12;
    add(mesh(new T.CylinderGeometry(0.06, 0.06, 1.0, 5), dark), 0.6, 0.5, 0.2);
  };
  // 兩人抬的山豬：一根長桿，中間倒吊一頭山豬的剪影
  PR.r_boarpole = (k, p) => { const { T, add, mesh, G, wood } = k; G.rotation.y = p[3] || 0; add(mesh(new T.CylinderGeometry(0.04, 0.04, 2.4, 5), wood), 0, 1.25, 0).rotation.z = Math.PI / 2; const b = add(k.standee(SS.animal('boar', false), 1.1, 0.75), 0, 0.5, 0.05); b.rotation.z = Math.PI; b.position.y = 1.25; };
  PR.r_sack = (k) => { const { T, add, mesh } = k; add(mesh(new T.SphereGeometry(0.28, 7, 5), k.matC('rift:sack', () => k.phong({ color: 0x8a7a5a }))), 0, 0.22, 0).scale.set(1, 1.2, 0.85); };
  // 裂口的地城入口：棧道頂兩根粗木樁（掛破曉的布條、一盞快熄的燈）、木樁之間一道橫木；一段木板棧道往坑裡斜下去（扶手是繩），盡頭一道繩梯垂下去
  PR.r_riftgate = (k, p, seed) => {
    const { T, add, mesh, G, wood, dark } = k, D = p[4] || 5, r = ART.rng(seed + 5); G.rotation.y = p[3] || 0;
    [-1.3, 1.3].forEach((x) => { add(mesh(new T.CylinderGeometry(0.17, 0.2, 3.4, 6), wood), x, 1.7, 0); add(mesh(new T.ConeGeometry(0.18, 0.3, 6), wood), x, 3.55, 0); });
    add(mesh(k.boxU(3.0, 0.18, 0.18), dark), 0, 3.0, 0);
    const cl = (col, s) => cv('dawncloth' + col + s, 6, 22, (g) => { R(g, 0, 0, 6, 18, col); R(g, 0, 4, 6, 2, '#c9a24a'); for (let y = 18; y < 22; y++) if ((y + s) % 2) R(g, s % 3, y, 3, 1, col); R(g, 2, 9, 2, 1, '#6a1e18'); });
    [[-1.0, '#1e4a52', 1], [-0.55, '#2c5a60', 2], [0.4, '#1e4a52', 3], [0.95, '#24464c', 4]].forEach(([x, c, s]) => { const f = add(k.standee(cl(c, s), 0.3, 1.1), x, 1.85, 0.08); f.userData.live = 1; k.W.flags.push(f); });
    k.lantern(G, 1.3, 2.75, 0.24, 1.3, '#c8a050');
    const pl = k.matC('rift:plank', () => k.phong({ map: k.rep('timber') })), rope = k.matC('rift:rope', () => k.phong({ color: 0x8a7a54 }));
    const L = 5.2, N = 13;
    for (let i = 0; i < N; i++) { const f = i / (N - 1), z = -0.6 - f * L, y = -f * D * 0.7 + 0.08; add(mesh(k.boxU(1.3, 0.07, 0.36), pl), (r() - 0.5) * 0.06, y, z).rotation.set(0.5, (r() - 0.5) * 0.08, 0); if (i % 3 === 0) [-0.7, 0.7].forEach((x) => add(mesh(new T.CylinderGeometry(0.05, 0.05, 1.0, 4), wood), x, y + 0.45, z)); }
    [-0.7, 0.7].forEach((x) => { const m = add(mesh(new T.CylinderGeometry(0.02, 0.02, Math.hypot(L, D * 0.7), 3), rope), x, -D * 0.35 + 0.9, -0.6 - L / 2); m.rotation.x = Math.PI / 2 - Math.atan2(D * 0.7, L); });
    const lz = -0.6 - L - 0.2, ly = -D * 0.7; [-0.3, 0.3].forEach((x) => add(mesh(new T.CylinderGeometry(0.02, 0.02, D * 0.6, 3), rope), x, ly - D * 0.3, lz)); for (let y = 0; y < D * 0.6; y += 0.35) add(mesh(new T.BoxGeometry(0.62, 0.04, 0.05), wood), 0, ly - y, lz);
  };
  // 斷掉的金色羽柱：一根倒在地上的長石柱，前段雕成雞羽的形（一片片的鱗），斷成三截；金色裡帶黑
  PR.r_featherpillar = (k, p) => {
    const { T, add, mesh, G } = k, gm = k.matC('rift:gold', () => k.phong({ color: 0xb08a3a, specular: 0x6a5020, shininess: 30, flatShading: true })), gd = k.matC('rift:goldd', () => k.phong({ color: 0x5a4422, flatShading: true }));
    G.rotation.y = p[3] || 0;
    const a = add(mesh(new T.CylinderGeometry(0.42, 0.46, 2.6, 7), gd), -2.0, 0.42, 0); a.rotation.z = Math.PI / 2;
    const b = add(mesh(new T.CylinderGeometry(0.38, 0.42, 1.8, 7), gm), 0.4, 0.4, 0.1); b.rotation.set(0.1, 0.15, Math.PI / 2);
    const f = add(mesh(new T.ConeGeometry(0.55, 2.4, 7), gm), 2.4, 0.36, 0.2); f.rotation.set(0, 0.25, -Math.PI / 2); f.scale.set(1, 1, 0.45);
    for (let i = 0; i < 6; i++) add(mesh(new T.BoxGeometry(0.3, 0.06, 0.5), gm), 1.6 + i * 0.32, 0.62 - i * 0.04, 0.2 + (i % 2) * 0.1).rotation.set(0.3, 0.25, -0.2);
    [[-0.8, 0.9], [1.3, -0.7], [-3.4, 0.4]].forEach(([x, z]) => add(mesh(new T.DodecahedronGeometry(0.22, 0), gd), x, 0.12, z));
  };
  // 神骨堆：碎骨與斷刃堆成的小丘（幾顆頭骨朝外、斷刀斷槍插在上面）
  PR.r_bonemound = (k, p, seed) => {
    const { T, add, mesh } = k, rr = p[3] || 1.6, r = ART.rng(seed + 9), ir = k.matC('rift:iron', () => k.phong({ color: 0x5a5c60, specular: 0x444444, shininess: 20 }));
    add(mesh(new T.ConeGeometry(rr, rr * 0.7, 9), k.matC('rift:ash', () => k.phong({ color: 0x5a4a40, flatShading: true }))), 0, rr * 0.35, 0);
    for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * rr * 0.95, y = (1 - d / rr) * rr * 0.7; bonePiece(k, k.G, r, Math.cos(a) * d, y - 0.05, Math.sin(a) * d * 0.9, 0.6 + r() * 0.6); }
    for (let i = 0; i < 6; i++) { const a = r() * 6.28, d = r() * rr * 0.6, b = add(mesh(new T.BoxGeometry(0.06, 0.9 + r() * 0.6, 0.02), ir), Math.cos(a) * d, (1 - d / rr) * rr * 0.7 + 0.3, Math.sin(a) * d); b.rotation.set((r() - 0.5) * 0.9, r() * 3, (r() - 0.5) * 0.9); }
  };
  // 霧裡列隊的亡卒：一排穿軍甲、扛長槍的黑影（立牌；遠景，不可點）
  const wraithSoldier = (i) => cv('ws' + i, 12, 28, (g) => { const c = '#1e1210'; R(g, 3, 4, 6, 12, c); R(g, 4, 1, 4, 4, c); R(g, 3, 0, 6, 2, c); R(g, 2, 6, 1, 8, c); R(g, 9, 6, 1, 7, c); R(g, 4, 16, 2, 12, c); R(g, 7, 16, 2, 12 - (i % 2), c); R(g, 10, 0, 1, 24, '#2a1a16'); R(g, 10, -1, 1, 2, '#4a3a32'); R(g, 3, 8, 6, 1, '#3a2a26'); });
  PR.r_wraiths = (k, p) => {
    const { G } = k, n = p[3] || 7, sp = p[4] || 0.9; G.rotation.y = p[5] || 0;
    for (let i = 0; i < n; i++) { const m = k.add(k.standee(wraithSoldier(i), 0.75, 1.75, k.tilt * 0.6), (i - (n - 1) / 2) * sp, 0, (i % 2) * 0.35); m.castShadow = false; m.material.transparent = true; m.material.opacity = 0.85; }
  };
  // 被霧染紅的破曉旗（背景的清窟前哨）
  PR.r_redbanner = (k) => { const { T, add, mesh, dark } = k; add(mesh(new T.CylinderGeometry(0.05, 0.06, 3.6, 6), dark), 0, 1.8, 0); const c = cv('r_redbanner', 10, 24, (g) => { R(g, 0, 0, 10, 20, '#6a2a26'); R(g, 0, 0, 10, 8, '#2c4a4c'); R(g, 0, 8, 10, 3, '#8a3a2a'); for (let y = 20; y < 24; y++) R(g, y % 3, y, 6, 1, '#5a2420'); R(g, 3, 3, 4, 2, '#a88a3a'); }); const f = add(k.standee(c, 0.7, 1.7), 0.4, 1.7, 0.03); f.userData.live = 1; k.W.flags.push(f); };
  // 一圈小石（拜裂教跪的地方，石上插三根香）
  PR.r_cairn0 = (k) => { const { T, add, mesh } = k, st = k.matC('rift:stone', () => k.phong({ map: k.rep('stone'), flatShading: true })); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; add(mesh(new T.DodecahedronGeometry(0.12, 0), st), Math.cos(a) * 0.4, 0.07, Math.sin(a) * 0.3); } [-0.06, 0, 0.06].forEach((x) => add(mesh(new T.BoxGeometry(0.012, 0.3, 0.012), k.phong({ color: 0xc9b48a })), x, 0.18, 0)); };

  // ---- N13 紅霧：霧牆與霧柱（貼圖往上翻湧；紅霧潮時濃、霧牆往前推） ----
  const mistTex = (kind) => cv('rmist' + kind, 32, 64, (g) => {
    const r = ART.rng(kind === 'col' ? 5 : 9);
    for (let i = 0; i < 70; i++) { const x = r() * 32, y = r() * 64, rx = 3 + r() * 7, ry = 5 + r() * 10; for (let yy = -ry; yy < ry; yy++) for (let xx = -rx; xx < rx; xx++) { const d = (xx * xx) / (rx * rx) + (yy * yy) / (ry * ry); if (d < 1 && ((xx + yy + i) & 1)) { g.fillStyle = 'rgba(' + (kind === 'col' ? '230,90,56' : '200,58,40') + ',' + ((1 - d) * (kind === 'col' ? 0.35 : 0.6)).toFixed(2) + ')'; g.fillRect(((x + xx) % 32 + 32) % 32, ((y + yy) % 64 + 64) % 64, 1, 1); } } }
  });
  // 一片四邊淡出的面（頂點透明度：左右 ex、上緣 ey 那一段淡掉；霧不要有硬邊）
  function fade(T, w, h, ex, ey) {
    const g = new T.PlaneGeometry(w, h, 8, 6), p = g.attributes.position, c = new Float32Array(p.count * 4), sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5, v = p.getY(i) / h + 0.5; c.set([1, 1, 1, sm(0, ex, u) * sm(0, ex, 1 - u) * sm(0, ey, 1 - v) * sm(0, 0.08, v)], i * 4); }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); return g;
  }
  const rift = (W) => W.rift || (W.rift = { walls: [], cols: [], bones: [] });
  PR.r_mistwall = (k, p) => {
    const { T, G, W } = k, L = p[3] || 12, H = p[4] || 7, rw = rift(W); G.rotation.y = p[5] || 0;
    const ms = [0, 1, 2, 3].map((i) => {
      const t = k.tx(mistTex('wall')).clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(L / 6, 1);
      const m = new T.Mesh(fade(T, L, H * (1 - i * 0.1), 0.12, 0.35), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.8, fog: false, side: T.DoubleSide, color: 0xffffff, vertexColors: true }));
      m.position.set(0, H * (1 - i * 0.1) / 2 - 0.2, (i - 1.5) * 0.7); m.renderOrder = 3; m.userData.live = 1; m.userData.o3ov = 1; m.castShadow = m.receiveShadow = false; G.add(m); return { m, t, i };
    });
    const o = { G, ms, x0: null, k: 1 }; rw.walls.push(o);
    W.anim.push((tt) => { if (o.x0 === null) o.x0 = G.position.x; ms.forEach((q) => { q.t.offset.y = -tt * (0.05 + q.i * 0.015); q.t.offset.x = Math.sin(tt * 0.2 + q.i) * 0.05; q.m.material.opacity = Math.min(1, (0.55 + 0.1 * Math.sin(tt * 0.6 + q.i)) * o.k * (W.phase === 'night' ? 0.55 : 1)); }); });
  };
  PR.r_mistcol = (k, p) => {
    const { T, G, W } = k, w = p[3] || 3, H = p[4] || 9, rw = rift(W), t = k.tx(mistTex('col')).clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping;
    const mt = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.6, fog: false, side: T.DoubleSide, color: 0xffffff, vertexColors: true });
    [0, Math.PI / 3, -Math.PI / 3].forEach((a) => { const m = new T.Mesh(fade(T, w, H, 0.3, 0.45), mt); m.position.y = H / 2; m.rotation.y = a; m.renderOrder = 3; m.userData.live = 1; m.userData.o3ov = 1; m.castShadow = m.receiveShadow = false; G.add(m); });
    const o = { mt, k: 1 }; rw.cols.push(o);
    W.anim.push((tt) => { t.offset.y = -tt * 0.12; mt.opacity = Math.min(1, (0.42 + 0.12 * Math.sin(tt * 0.7)) * o.k * (W.phase === 'night' ? 0.8 : 1)); });
  };
  Object.keys(PR).forEach((name) => { SD.PROPS[name] = PR[name]; });
  SD.VEIN.bone_relic = SD.VEIN.bone_relic || { name: '神骨', c: 0xe2d8c0, c2: 0xc9a24a, tint: 0x8a7e6c, shape: 'nodule' };   // 神骨碎片：白骨上帶一點金（神骨堆 sj10、腐骨沼的骨堆）

  // ================== 擺設表 ==================
  // ---------- 枯骨獸徑：一道山脊從右下（東，往藥林）斜上到左上（西，往撿骨師營地），路在脊頂；北邊支脊上獵棚，左上支脊的岩後是馴獸棚（隱）；南緣道口兩塊爪痕岩 ----------
  const RIDGE = [[24, 12.4], [15, 7.6], [8, 4.0], [1, 1.0], [-5, -1.6], [-11, -4.8], [-17, -8.2], [-26, -12.6]];
  const KUGU = {
    style: 'kugu', pal: 'kugu', ground: { x0: -26, z0: -22, w: 52, d: 40 },
    cam: { target: [-1.6, 0, -1.4], pitch: 41, fov: 26, width: 27, follow: 0.3 },
    grade: { gain: [1.03, 1.0, 0.95], sat: 0.95, fill: 1.05 },
    blds: { liepeng_0: { x: -4.6, z: -7.2, w: 3.2, d: 2.0, h: 1.75, wall: 'wood', roof: ['shed', 0.85, 0.35], tile: 'thatch', posts: 'wood', door: 'shop', wins: 1 } },
    marks: { xunshou_0: [-17.6, 0, -12.6, -13.6, 1.8, -9.4] },
    levels: [{ k: 'ridge', lines: [RIDGE, { pts: [[-3.4, -1.0], [-4.2, -5.6]], w: 3.4 }, { pts: [[-12.6, -5.6], [-15.4, -10.4]], w: 3.2 }], w: 2.4, fall: 1.6, h: 3.6, base: -3.6 }],
    depthShade: { h: 3.6, col: '#2e2a26', k: 0.62 },
    patches: [{ at: [-1, -1], r: [16, 3], col: ['#8e7c5a', '#7a6a4c', '#a69470'], k: 0.35 }],
    forest: [
      { zones: [[-8, -3, 4, 2], [6, 3, 4, 1.6], [12, 6, 3, 1.4], [-14, -6.2, 2.4, 1.6], [1, 0.4, 3, 1.4], [-4, -6, 2, 1.2]], n: 60, kinds: [['drygrass', 0.95, 0.62]], size: [0.6, 1.25], gap: 0.6, sway: 0.14, tilt: 1, lean: 0.12, shadow: false, seed: 61, vars: 3 },   // 風大：草全倒向一邊
      { zones: [[-10, 2, 6, 4], [8, -3, 7, 3], [-18, -2, 5, 3], [16, 2, 5, 3], [0, 6, 8, 3]], n: 30, kinds: [['shrub', 1.4, 0.8], ['drygrass', 0.95, 0.62]], size: [0.6, 1.1], gap: 1.1, sway: 0.05, seed: 63 },   // 脊下的坡
      { zones: [[-9.5, 3, 2, 1.5], [11, 0.5, 2, 1.2], [-20, -5, 2, 1.5]], n: 3, kinds: [['deadtree', 2.5, 3.5]], size: [0.75, 1.05], gap: 2.5, seed: 65 },
    ],
    clear: [[1.2, 1.4, 2.2], [-4.6, -4.6, 1.6], [8.2, 5.8, 1.6], [-7.6, -2.4, 1.6]],
    props: [
      // 路邊的白骨（兩邊、被沖歪、疏密不一）
      ['r_mistwall', -15.5, -15.0, 18, 7.5, 0.4],   // 西北遠處的紅霧（分鏡：遠景西邊是紅霧）
      ['r_bonestrew', -22, -12.4, -12, -7.6, 10], ['r_bonestrew', -10.6, -4.6, -5.6, -2.6, 7], ['r_bonestrew', -2, 1.6, 6, 5.2, 9], ['r_bonestrew', 9, 7.4, 18, 11.2, 8],
      ['r_bonestrew', -20, -7.6, -13, -3.8, 8], ['r_bonestrew', -6.4, -0.6, -3.2, 0.6, 5], ['r_bonestrew', 4, 0.6, 12, 3.8, 9],
      ['r_beastbones', 11.6, 3.2, 0.42, 0.9],
      // 道口：兩塊爪痕岩夾一條溝（南緣往下）
      ['r_clawrock', 6.2, 8.8, 2.6, 2.8, 2.0, 0.2], ['r_clawrock', 10.6, 9.6, 2.4, 3.0, 1.8, -0.15], ['rock', 8.4, 10.6, 0.5], ['rock', 7.6, 11.4, 0.35],
      // 獵棚：棚前皮牙箭桿架、一堆小火（獵戶削箭）、柴
      ['r_pelts', -2.2, -4.2, 0.4], ['campfire', -6.4, -4.8], ['woodpile', -7.4, -6.4], ['crate', -2.6, -6.8, 0.5],
      // 獸群東逃路：一大片蹄印往東
      ['r_hoofs', -11.6, -3.4, -4.6, -0.6, 22], ['r_hoofs', -10.4, -4.8, -3.6, -1.8, 12],
      // 脊兩側的亂石（往下掉的坡）
      ['rock', -9.6, 3.4, 0.8], ['rock', -3.4, 5.4, 1.0], ['rock', 3.6, 7.6, 0.9], ['rock', 14.4, 12.4, 1.0], ['rock', 3.4, -4.6, 0.9], ['rock', 9.6, -1.8, 0.7], ['rock', -9.4, -9.8, 1.0], ['rock', -20.8, -4.6, 0.9],
      ['rock', -12.8, -11.4, 1.3], ['rock', -18.4, -13.8, 1.1], ['rock', 18, 5.4, 0.8],
      ['vultures', 1.0, -3.0, 3, 4.6, 8.2], ['animal', 12.6, 2.9, 'vulture', 0, 1.0], ['animal', -12.6, -6.0, 'crow', 1, 1], ['animal', 5.0, 4.6, 'crow', 0, 1],
      ['r_sack', -9.6, -3.0], ['scree', -6.0, 4.6], ['scree', 6.6, 9.8], ['scree', -14.8, -2.2], ['scree', 2.0, -4.0], ['scree', 13.0, 1.6], ['scree', -18.6, -6.0],
    ],
    timed: [
      ['xun', [['r_xunpen', -15.6, -11.0, 2.2]]],   // 知道了才畫柵（不知道時岩後是空的）
      ['tide', [['r_hoofs', -22, -11.4, 20, 10.8, 40, 1], ['r_hoofs', -20, -9.4, 18, 8.8, 30, 1], ['r_hoofs', 8.4, 10.6, 8.4, 6.8, 6, 1]]],   // 獸潮：整條路新的蹄印
      ['pretide', [['r_hoofs', 8.6, 11.2, 8.0, 6.6, 8, 1]]],   // 獸潮快來了：道口的蹄印先新起來
    ],
    redmist: { grade: 0.32, fog: 0.5, push: 0 },
    fog: [{ at: [-20, -9], w: 14, d: 6, y: 0.6, k: 0.55, drift: [0.03, 0.004], seed: 21, red: 1 }, { at: [-12, 4], w: 16, d: 5, y: 0.5, k: 0.6, drift: [0.025, 0], seed: 23, red: 1, storm: 1 },
      { at: [6, 7], w: 18, d: 4, y: 0.5, k: 0.5, drift: [0.03, 0.002], seed: 25, red: 1, storm: 1 }, { at: [-6, -3], w: 18, d: 4, y: 0.5, k: 0.45, drift: [0.025, 0], seed: 27, red: 1, storm: 1 }],
    streets: [[RIDGE.slice(), 1.3], [[[-3.6, -1.6], [-4.0, -3.6], [-4.2, -5.6]], 0.7], [[[-12.8, -5.6], [-14.2, -7.6]], 0.55]].map(([q, w]) => [q[0], q[q.length - 1], w, q]),
    puddles: [],
    lights: [[-6.4, 0.6, -4.8, 0xff8a3a, 1.4, 6, 1], [-3.2, 1.5, -5.6, 0xffb060, 0.8, 4, 0, 'liepeng_0']],
    smoke: [[-6.4, 0.6, -4.8, 0.45]],
    spots: {
      kugu: { at: [1.2, 1.2], stand: [1.6, 1.6], top: 1.6 }, sj02: { at: [-8.0, -2.4], stand: [-6.8, -1.4], top: 1.2 },
      liepeng: { at: [-4.6, -7.2], stand: [-3.6, -4.4], top: 3.0 }, sj05: { at: [8.4, 8.8], stand: [8.2, 5.8], top: 3.2 }, xunshou: { at: [-15.6, -11.0], stand: [-14.0, -8.2], top: 2.4 },
    },
    hub: [1.0, 1.0],
    routes: { kugu: [[1.6, 1.6], [1.0, 1.0]], sj02: [[-6.8, -1.4], [-3.0, -0.4]], liepeng: [[-3.6, -4.4], [-3.6, -1.6]], sj05: [[8.2, 5.8], [5.0, 3.0]], xunshou: [[-14.0, -8.2], [-12.8, -5.6], [-8.0, -3.2], [-3.0, -0.4]] },
    reach: 1.3,
    // 獵頭坐棚前；①獵戶蹲在火邊削箭；②兩個獵戶抬一頭山豬回棚；③撿骨人沿路撿骨往袋裡裝；④知道馴獸棚後柵裡一隻有縫線的獸。夜裡：火邊兩人、一人守夜。獸潮：一路狼影往東跑。紅霧潮：路邊霧妖的影子
    crowd: [
      [-3.0, -5.6, 'sit:hunter:0', '!night', 'boss', [2400, 2]],
      [-7.2, -4.4, 'squat:hunter:0', '!night', 'arrow', [800, 2]], [-5.6, -4.3, 'squat:hunter:1', '!night', 'arrow', [950, 2]], [-6.5, -5.5, 'sitlow:hunter', '!night', 'arrow', [1300, 2]],
      [-1.6, -1.6, 'side:hunter:0', '!night !tide', 'carry'], [0.8, -0.6, 'side:hunter:0', '!night !tide', 'carry'],
      [-10.4, -3.4, 'squat:bone:1', 'day|dusk', 'picker', [900, 2]],
      [-15.6, -10.4, 'beast:sewn:1', 'xun', 'beast'],
      [-20.6, -10.2, 'beast:wolf:1', '!night !tide', 'farbeast'], [-21.6, -10.6, 'beast:wolf:1', '!night !tide', 'farbeast'],   // 遠處脊上兩隻狼的剪影
      [-7.2, -4.2, 'sitlow:hunter', 'night', 'fire', [1600, 2]], [-5.6, -4.2, 'sitlow:hunter:1', 'night', 'fire'], [-2.8, -4.6, 'stand:hunter', 'night', 'watch'],
      ...[[-18, -9.4], [-14, -6.6], [-10, -4.0], [-6, -1.8], [-2, 0.6], [2.6, 2.4], [6.6, 4.4], [10.6, 6.6], [14.6, 8.4], [-12, -5.8], [4.6, 3.8], [-16, -7.4]].map(([x, z], i) => [x, z + (i % 3 - 1) * 0.6, 'beast:wolf:1', 'tide', 'tide']),
      [-8.6, 1.4, 'beast:wraith:1', 'redmist', 'wraith'], [4.0, 6.4, 'beast:wraith:0', 'redmist', 'wraith'], [-14.6, -3.4, 'beast:wraith:1', 'redmist', 'wraith'],
    ],
  };
  KUGU.props.push(['r_boarpole', -0.4, -1.1, -0.4]);

  // ---------- 酉神裂口：畫面中間一道斜裂的深坑（北壁地層一層層、坑底發紅光）；南沿棧道往下（地城入口）；左緣紅霧牆（sj15）、右邊神骨堆（sj10）；遠景霧裡列隊的影子 ----------
  const LIEKOU = {
    style: 'liekou', pal: 'liekou', ground: { x0: -26, z0: -22, w: 52, d: 38 },
    cam: { target: [-0.8, 0, -3.0], pitch: 44, fov: 26, width: 28, follow: 0.3 },
    grade: { gain: [1.0, 1.0, 1.0], sat: 0.95, fill: 0.95 },
    blds: {},
    marks: { riftgate: [1.2, 0, -1.6, 4.8, 3.6, 0.6] },
    levels: [{ k: 'pit', at: [-1.4, -6.6], rr: [11.5, 5.2], h: -5.2, top: 0.82, rot: 0.16, strata: ['#6e6254', '#2a2420', '#8e5e34', '#4e4640', '#6a5a4a', '#2e1a16'], glow: '#e04a2a', pulse: 0.8 },
      { k: 'mound', at: [14, -5], rr: [5, 4], h: 0.5 }],
    depthShade: { h: 5.2, col: '#140c0a', k: 0.5 },
    patches: [{ at: [-14, 0], r: [6, 8], col: ['#4a1e18', '#5a2620', '#3a1814'], k: 0.6 }, { at: [12, -2], r: [3.4, 2.4], col: ['#8a8070', '#6a6058', '#a29888'], k: 0.45 }],
    forest: [{ zones: [[8, 4, 6, 2.6], [-6, 6, 7, 2.4], [16, 2, 4, 4]], n: 30, kinds: [['drygrass', 0.95, 0.62]], size: [0.5, 1.0], gap: 0.8, sway: 0.1, tilt: 1, lean: -0.1, shadow: false, seed: 71 }],
    clear: [[3.0, -0.4, 2.6], [11.4, -2.4, 2.0], [-14.4, 0.6, 2.2], [6.0, 3.2, 1.8]],
    props: [
      ['r_riftgate', 3.0, -1.0, 0.16, 6.0],
      ['r_mistwall', -19.0, 0.5, 18, 8.5, 0.6], ['r_mistcol', -3.0, -6.4, 4.2, 12], ['r_mistcol', 3.6, -5.2, 2.8, 9],
      ['r_featherpillar', -6.4, 0.6, 0.2],
      ['r_bonemound', 12.4, -3.4, 1.7], ['rock', 14.8, -2.0, 0.5], ['rock', 10.4, -4.8, 0.45],
      ['r_wraiths', -4.0, -15.6, 9, 1.0, 0.05], ['r_wraiths', 6.6, -15.2, 5, 1.05, -0.05],
      // 背景：破曉清窟前哨（柵、望樓、被霧染紅的旗）、赤鴉哨（枯樹上一個黑影）
      ['stockade', 12.6, -12.2, 18.8, -11.4, 1.6], ['watchtower', 17.0, -13.6], ['r_redbanner', 13.2, -11.6], ['r_redbanner', 15.8, -11.4],
      ['deadtree', -10.2, -12.6], ['deadtree', 21, 2], ['r_cairn0', -15.9, 4.4],
      ['rock', -8.6, -0.4, 0.6], ['rock', 8.6, -1.8, 0.55], ['rock', -12.6, -3.6, 0.9], ['rock', 9.8, -9.4, 1.0], ['rock', -16.4, -10.4, 1.1], ['rock', 1.6, 5.4, 0.5], ['rock', 16.6, 5.4, 0.6],
      ['stretcher', 7.9, 4.6, 0.05, 1],
    ],
    timed: [],
    redmist: { grade: 0.3, fog: 0.55, push: 4 },
    fog: [{ at: [-4, -13], w: 30, d: 5, y: 0.8, k: 0.6, drift: [0.02, 0], seed: 31, red: 1 }, { at: [-12, 4], w: 12, d: 8, y: 0.4, k: 0.55, drift: [0.03, 0.003], seed: 33, red: 1 },
      { at: [-1.4, -6.6], w: 22, d: 5, y: 0.6, k: 0.5, drift: [0.02, 0], seed: 35, red: 1 }, { at: [6, 3], w: 22, d: 6, y: 0.4, k: 0.5, drift: [0.03, 0], seed: 37, red: 1, storm: 1 }, { at: [-6, 4], w: 16, d: 5, y: 0.5, k: 0.5, drift: [0.03, 0], seed: 39, red: 1, storm: 1 }],
    streets: [[[[24, 4.6], [14, 2.6], [8, 1.4], [3.4, 0.2]], 1.2], [[[11.4, -1.0], [9.0, 0.6]], 0.6], [[[-12.6, 1.6], [-6, 2.0], [0, 1.2], [3.4, 0.2]], 0.6]].map(([q, w]) => [q[0], q[q.length - 1], w, q]),
    puddles: [],
    lights: [[-1.4, -5.0, -6.2, 0xff3a20, 1.6, 9, 0], [3.0, -5.0, -6.0, 0xff4a28, 1.2, 7, 0], [-8, -5.0, -6.8, 0xff3a20, 1.2, 7, 0], [4.3, 2.4, -0.8, 0xffb060, 0.35, 2.5, 1]],
    glow: [],
    smoke: [],
    spots: { liekou: { at: [3.0, -1.0], stand: [4.8, 1.6], top: 4.0 }, sj10: { at: [12.4, -3.4], stand: [10.6, -1.0], top: 2.4 }, sj15: { at: [-16.6, -0.8], stand: [-14.8, 0.6], top: 4.6 } },
    hub: [6.0, 1.4],
    routes: { liekou: [[4.8, 1.6], [6.0, 1.4]], sj10: [[10.6, -1.0], [8.6, 0.8], [6.0, 1.4]], sj15: [[-14.8, 0.6], [-12.6, 1.6], [-6.0, 2.0], [0.0, 1.4], [6.0, 1.4]] },
    reach: 1.4,
    // 沒有有名字的人。①一隊破曉兵在棧道頂點名、準備下去（獸潮時哨撤了；接了清窟多幾個）；②拜裂教的人遠遠跪在霧邊磕頭；③撿骨人在神骨堆那邊彎腰撿；④兩個撿骨人抬一副蓋著布的遺骸往營地（東）走
    crowd: [
      [1.0, 0.7, 'point:dawn:0', '!night !tide', 'muster', [900, 2]], [-0.2, 1.3, 'back:dawn', '!night !tide', 'muster'], [-1.1, 1.0, 'back:dawn', '!night !tide', 'muster'], [-0.6, 2.1, 'back:dawn', '!night !tide', 'muster'], [0.4, 2.2, 'back:dawn', '!night !tide', 'muster'],
      [-1.6, 2.6, 'back:dawn', 'clear !night !tide', 'squad'], [-2.2, 1.6, 'back:dawn', 'clear !night !tide', 'squad'], [-0.2, 3.0, 'side:dawn:1', 'clear !night !tide', 'squad'],
      [4.0, 0.4, 'stand:dawn', 'night !tide', 'watch'],
      [-15.0, 4.6, 'squat:cultist:0', '!night !redmist', 'cultist', [1400, 2]],
      [11.0, -2.2, 'squat:bone:1', 'day|dusk', 'picker', [1000, 2]],
      [6.9, 4.6, 'side:bone:1', 'day|dusk', 'bearer'], [8.9, 4.7, 'side:bone:1', 'day|dusk', 'bearer'],
      [-9.8, -12.4, 'sit:crow:1', '', 'crowpost', null, 2.0],
      [-14.0, -2.0, 'beast:wraith:1', 'redmist', 'wraith'], [-10.6, 4.6, 'beast:wraith:1', 'redmist', 'wraith'],
    ],
    dunGate: { at: [3.0, -1.0], box: [1.2, 0, -1.6, 4.8, 3.6, 0.6], to: 'dun-enter' },   // 給 F 包「地城門口外景」登記用：入口物件在哪、外框、點了＝哪顆鈕
  };

  // 只讀狀態：獸潮（正在、快來）、紅霧潮（正打著、過後的裂口異動）、清窟委託、知不知道馴獸棚
  function flags(S) {
    const G = window.SHL, K = G && G._k, TM = window.SHL_TIME, f = {};
    try {
      const d = G.dayOf(S.t), td = S.world && S.world.tide;
      f.tide = !!(K && K.tideOn && K.tideOn()); f.pretide = !!(td && !f.tide && d < td.start && td.start - d <= 2);
      const ev = TM && TM.wxEventAt && TM.wxEventAt(S.t), RM = window.SHL_DATA.WX && window.SHL_DATA.WX.REDMIST;
      f.redmist = !!(ev && ev.kind === 'redmist' && ev.phase === 'strike');
      f.riftx = !!(ev && ev.kind === 'redmist' && ev.phase === 'after' && ev.strikeEnd !== undefined && TM.hashK && RM && TM.hashK(S.seed, ev.strikeEnd, 25) < RM.RIFT_P);   // 同 game.js aftermathInfo 的 h(5)
      f.clear = (S.quests || []).some((q) => q.id === 'b_liekou' && q.status === 'active');
      f.xun = !!(G.known && G.known('xunshou'));
    } catch (e) { /* 只影響畫面：讀不到就當平常 */ }
    return f;
  }
  SD.TAGS = SD.TAGS || {};
  AREAS.forEach((a) => { SD.TAGS[a] = (W, S, tag) => { const f = W.riftF = flags(S); Object.keys(f).forEach((k) => { if (f[k]) tag(k); }); }; });
  Object.assign(SD.AREA, { kugu: KUGU, liekou: LIEKOU });
  SD.DUNGATE = SD.DUNGATE || {}; SD.DUNGATE.liekou = 'liekou';   // DEV-ART3-o 的地城外景：到了裂口門口（還沒下去）先畫這張；棧道頂＝dun-enter

  // ================== 互動物件（SD.INTER）：每個小地點身邊的營地、柴、翻找處、採集點；objs＝畫了、對到按鈕的東西 ==================
  SD.INTER.kugu = {
    kugu: { herb: [[3.0, 2.8], [-0.4, 1.4], [5.6, 4.4]], track: [[-2.0, 1.0], [4.4, 3.8], [6.4, 2.0]], fire: [1.4, 3.0], wood: [-1.6, -1.6], look: [3.4, 0.0], follow: 0.3 },
    sj02: { fire: [-10.2, -3.0], wood: [-6.0, -3.4], look: [-4.0, -2.6], track0: [-5.2, 0.2], follow: 0.5,
      objs: [{ id: 'hoofs', k: '蹄痕（看蹄痕）', box: [-9.0, 0, -3.4, -7.0, 0.3, -2.2], to: 'site-tracks', ring: [1.4, 0.8] }], spot: [-10.0, 0, -3.8, -6.6, 0.6, -1.6] },
    liepeng: { fire: [-2.4, -2.6], wood: [-1.0, -3.8], look: [-5.8, -2.4], follow: 0.5,
      objs: [{ id: 'huntshed', k: '山獵盟獵棚', box: [-5.4, 0, -6.4, -3.8, 1.2, -6.0], to: 'bld-liepeng_0', ring: [1.0, 0.6] }], spot: 'liepeng_0' },
    sj05: { track: [[8.4, 7.2]], fire: [6.0, 4.2], wood: [10.6, 5.6], look: [4.2, 1.8], follow: 0.6, spot: [5.0, 0, 7.6, 11.8, 3.0, 10.4] },
    xunshou: { fire: [-11.2, -7.0], wood: [-13.2, -6.4], look: [-12.6, -10.6], follow: 0.6,
      objs: [{ id: 'pen', k: '馴獸棚', box: [-16.4, 0, -9.4, -14.8, 1.2, -8.8], to: 'bld-xunshou_0', ring: [1.1, 0.6] }], spot: [-17.6, 0, -12.6, -13.6, 1.8, -9.4] },
  };
  SD.INTER.liekou = {
    // 地城門口（F 包接上外景之後）：棧道頂的入口＝dun-enter
    liekou: { follow: 0.3, objs: [{ id: 'riftgate', k: '酉神裂口（下去）', box: LIEKOU.dunGate.box, to: 'dun-enter', ring: [2.0, 1.1, 0, 0.3] }], spot: LIEKOU.dunGate.box },
    sj10: { ore: [[11.0, -3.8]], fire: [8.6, 1.0], wood: [13.4, -0.6], look: [9.4, -2.4], follow: 0.5, spot: [10.6, 0, -5.0, 14.2, 1.4, -1.8] },
    sj15: { fire: [-12.4, 2.6], wood: [-11.0, 0.2], look: [-12.8, -1.4], follow: 0.6,
      objs: [{ id: 'mistwall', k: '紅霧牆（看霧牆）', box: [-17.4, 0, -1.4, -15.8, 3.0, -0.2], to: 'site-mist', ring: [1.2, 0.9] }], spot: [-21.0, 0, -2.6, -15.8, 6.0, 1.6] },
  };

  // ================== 造景之後：紅霧帶的顏色、會動的禿鷲、紅霧潮的加重 ==================
  const RED = { day: 0xc84a34, dawn: 0xb04436, dusk: 0x8a2418, night: 0x5a1a14 };
  X.onBuild.push((W) => {
    (W.fogs || []).forEach((F) => {
      const f = F.spec; if (!f.red) return;
      W.anim.push(() => { F.mat.color.setHex(RED[W.phase] || RED.day); const on = W.redOn ? 1.7 : f.storm ? 0 : 1; F.mat.opacity = Math.min(1, (f.k || 0.5) * on * (W.phase === 'night' ? 0.8 : 1)); F.mesh.visible = on > 0; });
    });
    if (AREAS.indexOf(W.a) < 0 || W.A !== SD.AREA[W.a]) return;
    const V = W.camp && W.camp.vult; if (V && V.length) W.anim.push((t) => V.forEach((q) => q.m.forEach((m, i) => { const an = t * 0.18 + i * 6.283 / q.n; m.position.set(Math.cos(an) * q.rad, q.ht + i * 0.6, Math.sin(an) * q.rad * 0.5); })));   // js/stage3d_camp.js 的禿鷲只在它那三處會繞
  });
  // 紅霧潮（擺設表有 redmist 一欄的地方）：整張偏紅、霧拉近、霧牆往前推、紅霧帶濃；裂口異動：坑底更亮
  const redLayout = (C) => {
    const W = C.W, A = W.A, M = A.redmist; if (!M) return;
    const f = W.riftF = flags(C.S), on = !!f.redmist; W.redOn = on;   // 這一層比 A 包的 tagsOf 先跑：自己讀一次
    const T = X.T();
    if (W._rmMood !== W.mood) { W._rmMood = W.mood; W._rmPost = W.post && { gain: W.post.gain.slice(), sat: W.post.sat }; W._rmFog = W.scene.fog.color.clone(); }
    if (W._rmPost && W.post) { W.post.gain = W._rmPost.gain.map((v, i) => v * (on ? [1 + M.grade, 1 - M.grade * 0.5, 1 - M.grade * 0.6][i] : 1)); }
    if (W._rmFog) { const fc = W._rmFog.clone(); if (on) fc.lerp(new T.Color(0xa02a1c), 0.55); W.scene.fog.color.copy(fc); W.scene.background = fc; }
    if (on && W.Dd) { W.scene.fog.near = W.Dd + (W.fogNF ? W.fogNF[0] : 0) * (1 - M.fog) - 6 * M.fog; W.scene.fog.far = W.Dd + (W.fogNF ? W.fogNF[1] : 60) * (1 - M.fog); }
    const rw = W.rift; if (rw) { rw.walls.forEach((o) => { if (o.x0 === null) o.x0 = o.G.position.x; o.G.position.x = o.x0 + (on ? M.push || 0 : 0); o.k = on ? 1.35 : 1; }); rw.cols.forEach((o) => { o.k = on ? 1.5 : f.riftx ? 1.3 : 1; }); }
    (W.pits || []).forEach((p) => { p.k = f.riftx ? 1.5 : on ? 1.2 : 1; });
    if (!S3fx()) (W.anim || []).forEach((fn) => fn(0));   // fx=0：靜態一幀也要套上
  };
  X.onLayout.push(redLayout);
  const S3fx = () => window.SHL_STAGE3D && window.SHL_STAGE3D.fx;

  // 測試用
  // 預覽（_t.preview：地城門口的外景在 F 包接上之前用它看）不跑排版：背景人、照何時開關的擺件、紅霧照現在的狀態套一次
  function lay() {
    const C = X.cur(); if (!C || !X.tagsOf) return null; const W = C.W, t = X.tagsOf(W, C.S);
    if (W.crowd) Object.keys(W.crowd.groups).forEach((k) => { const G = W.crowd.groups[k], v = X.when(G.when, t); G.mesh.visible = v; if (G.shadow) G.shadow.visible = v; });
    (W.timed || []).forEach((B) => (B.visible = X.when(B.userData.when, t)));
    redLayout(C); L3._t.draw(); return Object.keys(t);
  }
  SD.RIFT = { flags, AREAS: AREAS.slice(), dunGate: () => LIEKOU.dunGate, lay };
})();
