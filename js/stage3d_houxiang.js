/* 《山海錄》DEV-ART3-i 渡陰關後巷重做（立體場景，?art=3；照 docs/design/scene-boards-huiyao-v0.1.md 第 2 節）。
 * 一條又歪又窄的巷子，每盞燈底下都有人在做見不得光的買賣：西邊巷口低、三級石階上去、在骰坊外往右上拐、一路到最高最紅的九尾樓。
 * ・擺設表 SD.AREA.houxiang（取代 DEV-ART3-f 那一版）：地面高低 levels、六家門面各自的擺件、屬於某一棟的（開著才擺）owned、
 *   照何時開關的 timed（白天的空攤與昨夜的痕跡、黃昏架梯點燈、鬥坑大場、揭發之後、黑水追殺）、背景人 crowd（js/stage3d_kit.js 畫成一批）。
 * ・背景人與正在發生的事都是純畫面：不可點、不進存檔、不擲骰；一律成年人，沒有孩童、沒有被關被綁的人；九尾樓只有燈籠、紗簾、樓高與窗紙上的剪影。
 * ・出事時讀的狀態（只讀）：鬥坑夜場與大場（時辰＋js/pit_data.js 的大場日）、揭發之後（S.black.exposeUntil）、黑水追殺（S.hostility.black）。
 *   鬼市突查沒有持續的狀態可讀（js/black.js 只記「今天判過」），不畫。
 * 須在 js/stage3d_kit.js 之後載入。 */
'use strict';

(function () {
  const SD = window.SHL_STAGE3D_DATA, X = window.SHL_LOCAL3D && window.SHL_LOCAL3D._x; if (!SD || !SD.STYLE || !SD.PROPS || !X) return;
  const ART = SD.art, P = SD.PROPS;
  const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  // 色盤：關城的那一套，但地是煙燻過、長青苔的深青石板（常濕），牙行的白灰更白（白得跟這條巷子格格不入）
  const RGB = (a) => a.map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  SD.PAL.houxiang = Object.assign({}, SD.PAL.duyin, { id: 'houxiang', slab: RGB(['#2c3236', '#353c40', '#3e4548', '#474e50', '#545a58']), mortar: '#1a1e1e', earth: RGB(['#2a2c2c', '#323434', '#3a3c3a', '#42443e', '#4a4c44']),
    snow: RGB(['#3e4a3c', '#465440', '#4e5c44', '#566448']), puddle: ['#14181c', '#1c2226', '#4e5a64'], plaster: ['#a8a69e', '#bcbab2', '#cccac2', '#dcdad2'] });
  // 風格：同一座關城的青磚，但混——牙行白灰、暗診毛石、寄魂鋪舊木板、骰坊與九尾樓上層板壁；地面常濕
  SD.STYLE.houxiang = Object.assign({}, SD.STYLE.duyin, {
    name: '渡陰關後巷', pal: 'houxiang', walls: { bluebrick: 3, wood: 2, plaster: 1, stone: 1 }, wallMap: {}, roofs: { gable: 2, shed: 1 }, roofMap: { overhang: 'gable', thatch: 'shed', hip: 'gable' },
    propMap: { tree: 'pine', deadtree: 'pine' }, flora: ['tuft'], props: ['hang', 'lstring', 'mstall', 'foodstall', 'decal', 'silh'], wet: 1,
    light: { tint: 0xc0c4dc, tintK: 0.3, sky: 0x7080a8, skyK: 0.45, fog: 0.62, fogC: 0x5e6676, mist: 0.16, contrast: 1.15, sat: 1.0, gain: [1.06, 1.0, 1.02], ao: 1.5, bloom: 1.0, sun: 1.7 },
    tall: 1.0, density: '窄、歪、擠：兩邊店門貼著店門、高矮進深都不同，簷口壓到巷子上空，巷底一棟最高的樓',
    landmarks: ['九尾樓（三層、三串紅燈籠、紗簾、窗紙剪影）', '骰坊門楣的大骰子與一對大紅燈籠', '寄魂鋪門檻上的青色魂燈'], backdrop: 'passpeaks',
  });

  // ---------------- 後巷才有的擺件 ----------------
  const cvs = {};
  const cv = (key, w, h, f) => cvs[key] || (cvs[key] = (() => { const c = ART.cnv(w, h); f(c.getContext('2d')); return c; })());
  // 骰坊門楣的大骰子：[種, x, z, 高]（斗大、紅點朝外、斜掛）
  P.bigdice = (k, p) => {
    const T = k.T, c = cv('dice', 12, 12, (g) => { R(g, 0, 0, 12, 12, '#e8e0cc'); R(g, 0, 11, 12, 1, '#a89a7a'); R(g, 11, 0, 1, 12, '#a89a7a'); [[2, 2], [8, 2], [5, 5], [2, 8], [8, 8]].forEach(([x, y]) => R(g, x, y, 2, 2, '#b5382c')); });
    const m = k.mesh(new T.BoxGeometry(0.6, 0.6, 0.6), k.matC('bigdice', () => k.phong({ map: k.tx(c), emissiveMap: k.tx(c), emissive: new T.Color(0xffffff), emissiveIntensity: 0.35 }))); m.position.set(0, p[3], 0); m.rotation.set(0.32, 0.55, 0.12); k.G.add(m);
    k.blk(k.G, 0.03, 0.45, 0.03, 0, p[3] + 0.5, 0, k.dark, false);
  };
  // 牙行門口的帳桌：[種, x, z, 轉向]：桌、算盤、一串木牌（牌上只有看不清的墨痕，不寫人名、不寫價）、硯
  P.ledger = (k, p) => {
    const T = k.T, G = new T.Group(); G.rotation.y = p[3] || 0; k.G.add(G); const k2 = Object.assign({}, k, { G });
    P.table(k2, [0, 0, 0, 1.2, 0.6, 0.72]);
    const ab = cv('abacus', 16, 8, (g) => { R(g, 0, 0, 16, 8, '#3a2414'); R(g, 1, 1, 14, 6, '#1a120c'); R(g, 1, 3, 14, 1, '#5a3a24'); for (let x = 2; x < 15; x += 2) { R(g, x, 1, 1, 2, '#c9a24a'); R(g, x, 5, 1, 2, '#c9a24a'); } });
    const a = k.mesh(new T.PlaneGeometry(0.6, 0.3), k.matC('abacus', () => k.phong({ map: k.tx(ab) })), false); a.rotation.x = -Math.PI / 2 + 0.3; a.position.set(-0.2, 0.79, 0.05); G.add(a);
    k.blk(G, 0.2, 0.03, 0.14, 0.35, 0.77, 0, k.matC('ink', () => k.phong({ color: 0x14161a })), false);
    const tg = cv('tag', 4, 10, (g) => { R(g, 0, 0, 4, 10, '#a8865a'); R(g, 0, 0, 4, 1, '#5a3a24'); R(g, 1, 3, 2, 1, '#2b2318'); R(g, 1, 5, 1, 2, '#2b2318'); R(g, 2, 7, 1, 1, '#2b2318'); });
    const tm = k.matC('tag', () => k.phong({ map: k.tx(tg), side: T.DoubleSide }));
    k.blk(G, 0.05, 1.7, 0.05, 0.75, 0.85, -0.2, k.wood); k.blk(G, 0.5, 0.04, 0.04, 0.55, 1.68, -0.2, k.wood);
    for (let i = 0; i < 6; i++) { const t = k.mesh(new T.PlaneGeometry(0.11, 0.28), tm, false); t.position.set(0.36 + (i % 3) * 0.13, 1.5 - Math.floor(i / 3) * 0.32, -0.18); t.rotation.y = (i % 2 ? 0.2 : -0.15); G.add(t); }
  };
  // 寄魂鋪門口一排發紅的小瓶：[種, x, z, 高, 寬]
  P.bottles = (k, p) => {
    const T = k.T, w = p[4] || 1.2, mt = k.matC('rbottle', () => { const m = k.phong({ color: 0x5a1010, emissive: new T.Color(0xff3020), emissiveIntensity: 0.3 }); (k.W.glows = k.W.glows || []).push({ mt: m, k: { night: 1.1, dusk: 0.7, day: 0.35, dawn: 0.5 } }); return m; });
    k.blk(k.G, w, 0.05, 0.22, 0, p[3], 0, k.wood);
    for (let i = 0; i < 7; i++) { const b = k.mesh(new T.CylinderGeometry(0.05, 0.07, 0.2, 6), mt, false); b.position.set(-w / 2 + 0.1 + i * (w - 0.2) / 6, p[3] + 0.125, 0); k.G.add(b); }
  };
  // 門檻上的魂燈：[種, x, z]（青、一閃一閃）
  P.soullamp = (k) => {
    const T = k.T, mt = k.matC('soul', () => { const m = k.phong({ color: 0x0a3a3a, emissive: new T.Color(0x50fff0), emissiveIntensity: 0.6 }); (k.W.blinks = k.W.blinks || []).push({ m, kind: 'soul' }); return m; });
    k.blk(k.G, 0.22, 0.06, 0.22, 0, 0.03, 0, k.dark, false); const b = k.mesh(new T.CylinderGeometry(0.1, 0.12, 0.26, 6), mt, false); b.position.y = 0.19; k.G.add(b); k.blk(k.G, 0.26, 0.04, 0.26, 0, 0.34, 0, k.dark, false);
  };
  // 骰坊側邊往下的窄樓梯口：[種, x, z]：一個黑洞、兩級看得見的石階、底下透上來的光（鬥坑開打時一陣一陣變亮）
  P.pitmouth = (k, p, seed) => {
    const T = k.T; P.cellar(k, [0, 0, 0, 0.9, 1.1]);
    const gm = k.matC('pitglow', () => { const m = new T.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }); (k.W.blinks = k.W.blinks || []).push({ m, kind: 'pulse', id: 'pit' }); return m; });
    const g = new T.Mesh(new T.PlaneGeometry(0.9, 1.1), gm); g.rotation.x = -Math.PI / 2; g.position.y = 0.03; g.userData.o3ov = 1; g.userData.live = 1; k.G.add(g);
  };
  // 白天只開半扇的門：[種, x, z, 寬, 高]
  P.halfdoor = (k, p) => { k.blk(k.G, p[3], p[4], 0.06, 0, p[4] / 2, 0, k.matC('halfdoor', () => k.phong({ map: k.rep('timber') })), false); };
  // 巷口拱門那盞壞燈：[種, x, z, 高]（一亮一滅）
  P.badlamp = (k, p) => {
    const T = k.T, mt = k.matC('badlamp', () => { const m = k.phong({ color: 0x6a4a20, emissive: new T.Color(0xffc060), emissiveIntensity: 1 }); (k.W.blinks = k.W.blinks || []).push({ m, kind: 'broken' }); return m; });
    k.blk(k.G, 0.05, 0.4, 0.05, 0, p[3] + 0.2, 0, k.dark, false); const b = k.mesh(new T.CylinderGeometry(0.12, 0.12, 0.28, 6), mt, false); b.position.y = p[3] - 0.12; b.userData.live = 1; k.G.add(b);
  };

  // ---------------- 擺設表 ----------------
  // 地面：西邊巷口（x≈-8.6）低；x -1.5～-0.3 三級石階上到 0.6；九尾樓前再兩級到 1.0
  const LV = [
    { r: [-1.5, -1.0, -0.3, 3.4], h: [0, 0.6], ax: 'x', steps: 3 },
    { r: [-0.3, -9.0, 12, 3.4], h: 0.6 },
    { r: [3.4, -2.9, 9.8, -2.1], h: [0.6, 1.0], ax: 'z', steps: 2, rev: 1 },
    { r: [3.4, -9.0, 9.8, -2.9], h: 1.0 },
  ];
  const HX = {
    style: 'houxiang', pal: 'houxiang', ground: { x0: -16, z0: -14, w: 32, d: 22 },
    cam: { target: [1.0, 0, -4.4], pitch: 42, fov: 26, width: 21, follow: 0.1 },
    grade: { gain: [1.08, 1.02, 1.04], sat: 1.05, fill: 1.7 },
    levels: LV, batch: 1, reflect: 1,
    blds: {
      // 北側一排店門（高矮進深都不同）：牙行（白灰、一層）、寄魂鋪（窄、高、舊木板）、暗巷、換骨暗診（毛石、矮、門口往下沉）、骰坊（兩層、二樓出挑壓到巷子上空）
      houxiang_1: { x: -6.6, z: -1.6, w: 1.8, d: 2.2, h: 1.7, wall: 'plaster', roof: ['gable', 0.8, 0.45], tile: 'tile', posts: 'wood', door: 'double', wins: 1, sign: '#14161a' },
      houxiang_2: { x: -4.85, z: -2.0, w: 1.5, d: 2.0, h: 2.1, wall: 'wood', roof: ['shed', 0.7, 0.42], tile: 'tile', posts: 'wood', door: 'plain', wins: 0 },
      houxiang_3: { x: -2.6, z: -2.7, w: 2.0, d: 2.2, h: 1.4, wall: 'stone', roof: ['shed', 0.55, 0.36], tile: 'tile', posts: 'wood', door: 'plain', wins: 1 },
      hx_dice: { x: 1.4, z: -2.5, w: 3.2, d: 2.4, h: 1.8, wall: 'bluebrick', roof: ['skirt', 0.45, 0.42], tile: 'tile', posts: 'wood', door: 'double', wins: 2, sign: '#5a1e16',
        upper: { w: 3.0, d: 1.9, h: 1.35, wall: 'wood', roof: ['gable', 0.85, 0.42], wins: 2, jut: 0.75 } },
      // 巷底：九尾樓三層、紅柱、最高
      houxiang_4: { x: 6.6, z: -4.5, w: 3.6, d: 2.8, h: 1.6, wall: 'wood', base: 0.3, roof: ['skirt', 0.5, 0.36], tile: 'tile', posts: 'red', door: 'double', wins: 2, sign: '#7a1e2a',
        upper: { w: 3.2, d: 2.3, h: 1.25, wall: 'wood', roof: ['skirt', 0.45, 0.32], wins: 3, upper: { w: 2.7, d: 1.9, h: 1.15, wall: 'wood', roof: ['xieshan', 1.05, 0.42], wins: 3 } } },
      // 背景（沒有點擊框）：拐彎處東邊一棟、骰坊與九尾樓之間的矮屋
      bg_e: { x: 10.8, z: -0.6, w: 2.4, d: 3.2, h: 1.9, wall: 'bluebrick', roof: ['gable', 0.8, 0.35], tile: 'tile', posts: 'wood', door: 'plain', wins: 1, flip: 1 },
      bg_n: { x: -0.6, z: -6.4, w: 3.4, d: 2.2, h: 1.7, wall: 'bluebrick', roof: ['gable', 0.9, 0.3], tile: 'tile', posts: 'wood', door: 'plain', wins: 2 },
    },
    shut: ['houxiang_0', 'houxiang_1', 'houxiang_2', 'houxiang_3', 'hx_dice', 'houxiang_4'],   // 照 G.isOpen：牙行、寄魂鋪、暗診資料上全天開（白天只開半扇門、不點燈）
    marks: { houxiang_0: [3.2, 0.6, -1.6, 8.4, 2.2, 2.0] },   // 鬼市不是一棟屋：拐彎處散著的四五攤
    props: [
      // 遠景：關城城牆與關樓（提醒你還在關裡）；北邊的夾牆
      ['citywall', 0, -10.6, 34, 3.4, 2.0, 0], ['gatetower', -5.0, -10.6, 5.0, 2.0, 3.4],
      ['lanewall', -5.6, -3.4, 9.6, 2.8, 0.4], ['lanewall', 3.1, -4.9, 1.6, 2.6, 0.4], ['lanewall', 9.9, -5.0, 0.4, 2.4, 4.0],
      // 南側：巷口段的矮牆、骰坊對面的偏廈（巷子最窄處）、前景主街房子的後背
      ['lanewall', -6.2, 3.5, 10, 0.7, 0.4], ['leanto', 1.2, 2.15, 3.0, 1.7, 1.0], ['backrow', 0, 5.0, 34, 0.9],
      // 排水溝（巷子中央）
      ['gutter', -9.6, 1.05, -1.6, 0.85], ['gutter', -0.2, 0.75, 3.6, 0.55], ['gutter', 3.6, 0.55, 8.0, 0.3],
      // 前景簷下疊好、蓋好的酒罈木箱（裝飾：一律疊好，不像翻找處）
      ['crate', 4.5, 3.05, 0.45], ['jar', -2.9, 3.0], ['jar', 2.9, 3.0], ['crate', 3.5, 3.0, 0.5], ['barrel', -9.4, 3.0],
      // 牙行：白灰門面、黑底小匾、帳桌與算盤、一串看不清的木牌；一個大字
      ['ledger', -6.6, 0.05, 0], ['slamp', -7.05, 0.05, 0.78, '#e8c060'], ['sign', -7.45, -0.42, 1.3, '牙', '#14161a', 0, 1, 1.5],
      // 寄魂鋪：一排發紅的小瓶、門檻上的青魂燈；大字
      ['bottles', -4.85, -0.88, 1.35, 1.1], ['soullamp', -4.5, -0.8], ['sign', -4.15, -0.95, 1.5, '魂', '#1e3a3a', 0, 1, 1.5],
      // 暗巷口：算命桌、一盞黃燈、布幡「問路」
      ['table', -3.85, -0.6, 0.6, 0.45, 0.6], ['slamp', -3.7, -0.6, 0.66, '#e0b050'], ['sign', -3.55, -1.6, 1.45, '問路', '#6a5a40', 0, 1],
      // 換骨暗診：沒招牌；往下的石階與鐵柵門、地窗、牆上機關手鐵牌
      ['cellar', -2.6, -1.0, 1.1, 1.0], ['decal', -1.75, -1.58, 1.0, 'mech', 0, 0.5, 0.5],
      // 骰坊：側邊往下的樓梯口（鬥坑）；二樓窗紙上探頭的盯梢
      ['pitmouth', 3.25, -1.7], ['silh', 0.6, -0.84, 3.15, 'peek', 0.9, 0.6, 0, 'hx_dice'], ['sign', -0.3, -1.22, 1.35, '賭', '#5a1e16', 0, 1, 1.5],
      // 九尾樓：門口兩根燈籠柱、每層紗簾、二樓窗紙上舉杯與彈琵琶的剪影；大字
      ['lamppost', 4.6, -2.75], ['lamppost', 8.6, -2.75],
      ['gauze', 6.6, -3.32, 0.35, 2.4, 1.15, 'houxiang_4'], ['gauze', 6.6, -3.56, 2.05, 2.6, 1.0, 'houxiang_4'], ['gauze', 6.6, -3.78, 3.25, 2.2, 0.95, 'houxiang_4'],
      ['silh', 5.8, -3.6, 2.6, 'drink', 1.0, 0.7, 0, 'houxiang_4'], ['silh', 7.4, -3.6, 2.6, 'pipa', 1.0, 0.7, 0, 'houxiang_4'], ['sign', 4.95, -3.3, 1.55, '九', '#7a1e2a', 0, 1, 1.5],
      // 牆上：黑水的三道水紋、通緝告示（有的撕一半）
      ['decal', -5.95, -0.46, 1.5, 'water', 0, 0.5, 0.5], ['decal', -0.1, -1.24, 1.1, 'water', 0, 0.6, 0.6], ['decal', -6.0, 3.98, 0.5, 'wanted', Math.PI, 0.45, 0.6], ['decal', -4.6, -0.82, 1.2, 'wanted', 0, 0.4, 0.55],
      ['decal', -4.0, 3.98, 0.45, 'torn', Math.PI, 0.45, 0.6], ['decal', 9.7, -2.0, 1.2, 'wanted', -Math.PI / 2, 0.45, 0.6],
      // 巷口拱門那盞壞燈；巷底小門（鹽驢進來的地方，只是畫面）
      ['badlamp', -7.7, 2.75, 2.4], ['curtain', 3.1, -4.68, 0, 0.9, 1.5, '#2a1e14'],
      // 跨巷的晾衣繩（夜裡只剩繩）
      ['line', -6.8, 4.2, 2.2, -6.0, -0.9, 2.9, 0], ['line', 3.2, 3.2, 2.6, 2.4, -0.5, 3.9, 0],
      // 吃食攤（拐彎處東邊；夜餛飩）
      ['foodstall', 9.0, 2.3, 0, '夜餛飩'],
      ['tuft', -9.0, 3.2], ['tuft', 9.4, -3.0],
    ],
    // 開著才擺的：鬼市的攤（每攤一盞遮光小燈）、骰坊門口的大骰子與一對大紅燈籠、門簾、九尾樓三串燈籠
    owned: {
      houxiang_0: [['mstall', 4.2, 1.5, 'mat', 0.25], ['mstall', 5.7, -0.9, 'rack', -0.15], ['mstall', 7.7, 1.3, 'cart', -0.5], ['mstall', 6.3, 2.5, 'covered', 0.4], ['mstall', 8.7, -1.1, 'basket', 0.3]],
      hx_dice: [['bigdice', 1.4, -0.95, 2.05], ['hang', -0.05, 2.2, -1.05, '#c23a2a', 1.6], ['hang', 2.85, 2.2, -1.05, '#c23a2a', 1.6], ['curtain', 1.4, -1.22, 0, 1.0, 1.25, '#8c2230', 'hx_dice']],
      houxiang_4: [['lstring', 4.9, -3.45, 5.0, 2.1, 5, '#c23a2a', 1.1], ['lstring', 8.3, -3.45, 5.0, 2.1, 5, '#c23a2a', 1.1], ['lstring', 6.6, -3.1, 2.2, 1.1, 2, '#c23a2a', 1.2]],
      houxiang_2: [['hang', -5.6, 1.9, -0.75, '#2aa8a0', 1.2]],
    },
    // 照何時開關的（js/stage3d_kit.js）
    timed: [
      // 白天、清晨、黃昏：鬼市的空攤綁好蓋好；昨夜的痕跡（翻倒的骰碗、碎罈、踩爛的燈籠紙、油漬、骰坊門板上新釘的告示）；晾著衣服；三家只開半扇門
      ['day|dawn|dusk', [['mstall', 4.2, 1.5, 'tied', 0.25], ['mstall', 7.4, 1.4, 'tied', -0.4], ['mstall', 5.8, -0.9, 'tied', 0]]],
      ['day|dawn', [['bowl', 3.2, 0.7, 1], ['shards', 2.1, 1.0], ['shards', -1.5, 2.8], ['decal', 5.0, 0.6, 0, 'paper', 0.4, 1.4, 0.9], ['decal', 0.9, 0.2, 0, 'oil', 0.2, 1.4, 0.9], ['decal', 1.9, -1.19, 1.05, 'wanted', 0, 0.42, 0.56],
        ['line', -6.8, 4.2, 2.2, -6.0, -0.9, 2.9, 4], ['line', 3.2, 3.2, 2.6, 2.4, -0.5, 3.9, 3]]],
      ['day|dawn|dusk open:houxiang_1', [['halfdoor', -6.35, -0.42, 0.5, 1.15]]], ['day|dawn|dusk open:houxiang_2', [['halfdoor', -4.65, -0.92, 0.42, 1.25]]],
      // 夜裡：圍骰的碗、醉漢身邊倒的酒罈
      ['night', [['bowl', 3.2, 0.7, 0], ['jar', -1.4, 2.7]]],
      // 黃昏：架梯子點九尾樓的燈（頂上一串先亮了）
      ['dusk', [['ladder', 5.75, -2.85, 2.6, 0.22], ['lstring', 8.3, -3.45, 5.0, 3.6, 2, '#c23a2a', 1.1]]],
      // 鬥坑大場：地板縫透出光
      ['big', [['decal', 1.0, 0.0, 0, 'paper', 0, 0.1, 0.1]]],
    ],
    fence: [], bounds: [-8.4, -1.3, 9.6, 3.2],
    // 街（地面畫成青石板的範圍）：前兩條是不會看到的短段（車轍只畫在前兩條）；巷口一段、骰坊前、拐彎往九尾樓
    streets: [[[-30, -30], [-29, -30], 0.1], [[-30, -29], [-29, -29], 0.1],
      [[-16, 1.0], [-1.0, 0.8], 2.2], [[-1.0, 0.8], [3.4, 0.5], 2.0], [[3.4, 0.5], [6.6, -3.4], 2.6], [[3.4, 0.6], [11, 0.6], 2.4], [[6.6, -2.4], [6.6, -8], 2.6], [[-3.85, 0.5], [-3.85, -3.4], 0.4]],
    puddles: [[-6.6, 1.7, 0.8, 0.32], [-3.4, 1.4, 0.7, 0.3], [-8.0, 0.4, 0.5, 0.22], [1.8, 0.3, 0.85, 0.3], [4.9, 0.0, 0.7, 0.28], [6.4, -2.4, 0.6, 0.24]],
    // 燈：[x, 高, z, 顏色, 強度, 半徑, 閃, 主人]——紅（骰坊、九尾樓）、青（寄魂鋪）、黃（鬼市的遮光小燈、吃食攤、算命燈、壞燈）
    lights: [[1.4, 1.9, -0.6, 0xff4a2a, 1.25, 3.0, 0, 'hx_dice'], [0.0, 1.8, -1.0, 0xff3a2a, 0.9, 3.0, 0, 'hx_dice'], [2.8, 1.8, -1.0, 0xff3a2a, 0.9, 3.0, 0, 'hx_dice'],
      [6.6, 2.6, -2.5, 0xff4a2a, 2.2, 2.8, 0, 'houxiang_4'], [4.6, 2.4, -2.4, 0xff3a2a, 1.0, 3.2, 0, 'houxiang_4'], [8.6, 2.4, -2.4, 0xff3a2a, 1.0, 3.2, 0, 'houxiang_4'],
      [-4.5, 0.3, -0.3, 0x20e8e0, 2.6, 2.6, 0, 'houxiang_2'],
      [4.4, 0.3, 1.0, 0xffb840, 1.8, 2.5, 0, 'houxiang_0'], [5.7, 1.2, -0.4, 0xffb840, 1.6, 2.4, 0, 'houxiang_0'], [7.4, 1.0, 1.0, 0xffb840, 1.6, 2.4, 0, 'houxiang_0'], [6.1, 0.3, 2.4, 0xffb840, 1.2, 1.6, 0, 'houxiang_0'], [8.6, 0.3, -1.0, 0xffb840, 1.2, 1.6, 0, 'houxiang_0'],
      [9.0, 1.0, 2.0, 0xffb040, 1.6, 3.6, 1], [-3.75, 0.9, -0.5, 0xffc060, 1.2, 2.8], [-7.7, 2.2, 2.75, 0xffc060, 0.8, 3.0], [-6.6, 1.0, 0.2, 0xffd080, 1.3, 2.4, 0, 'houxiang_1']],
    // DEV-ART3-l 夜裡的底光：月色一層淡淡的冷光鋪在北邊的屋頂、牆與城牆上（暗處仍看得出輪廓；不蓋過三色光池）
    glow: [[-6.5, -4.6, 0x7080b0, 0.7, 6.5], [0.2, -5.4, 0x7080b0, 0.7, 6.5], [6.6, -6.4, 0x7080b0, 0.55, 6], [-3.5, -10.2, 0x7080b0, 0.9, 8], [6.0, -10.2, 0x7080b0, 0.9, 8], [11.5, -2.5, 0x7080b0, 0.45, 5]],
    smoke: [[9.2, 1.5, 2.3, 0.5], [9.0, 1.2, 2.5, 0.35]],   // 吃食攤的蒸氣
    spots: { houxiang: { at: [-5.6, 1.15], stand: [-5.6, 1.15] } },
    hub: [-5.6, 1.15], routes: { houxiang: [[-5.6, 1.15], [-5.6, 1.15]] },
    reach: 1.3,
    // 有名字的人與門口的人（開著才在；DEV-ART3-f 的 decor，換成 SHL_STAND.person 的姿勢）：黑水牙郎、鬼市攤主、骰爺（簾後半個身子）、樓裡的管事、九尾樓的拉客夥計（衣著整齊、只招手）
    decor: [[5.0, -1.0, 0, '~side:hatman:0:1', 'houxiang_0', 'deal'], [5.0, 1.6, 0, '~point:man:0:0', 'houxiang_0', 'look'], [8.3, 1.75, 0, '~squat:man:0:0', 'houxiang_0', 'deal2'], [1.95, -1.4, 0, '~side:steward:0:0', 'hx_dice'],
      [7.7, -2.85, 0, '~armsfold:steward:0:0', 'houxiang_4'], [5.6, -2.65, 0, '~side:clerk:0:1', 'houxiang_4']],
    // 背景人（js/stage3d_kit.js）：[x, z, '姿勢:換色:翻面', 何時, 組, 動, 墊高]——都是成年人；純畫面
    crowd: [
      // ① 把門的兩個打手架著輸光的賭客往外推（賭客一腳離地）
      [1.0, 0.05, 'drag:thug:gambler', 'night open:hx_dice !hunt', 'drag', [900, 2]],
      // ② 牆根蹲著擲骰的一圈；一個站起來指著對面的人吵
      [2.55, 0.75, 'squat:gambler:1', 'night !expose', 'dice', [650, 2]], [3.85, 0.85, 'squat:drunk:0', 'night !expose', 'dice', [800, 2]], [3.3, 1.45, 'sitlow:man', 'night !expose lv0', 'dice'], [4.0, 0.15, 'point:gambler:0', 'night !expose', 'dice', [1200, 2]],
      // ③ 鬼市最大一攤：斗笠買主掀起油布一角看貨（攤主在 decor 比手指喊價）
      [3.4, 1.95, 'lift:hatman:1', 'night open:houxiang_0 !expose', 'look'], [6.3, -0.5, 'side:woman:0', 'night open:houxiang_0 !expose lv0', 'deal'],
      // 牙行：斗笠壓低的買主跟門房隔著帳桌低頭說話；門房全天在（白天坐門檻剔牙）
      [-5.65, 0.35, 'side:hatman:0', 'night open:houxiang_1', 'yahang'], [-6.7, -0.55, 'sitlow:clerk', 'open:houxiang_1', 'yahang', [1700, 2]],
      // ④ 巷口拱門下的巡兵：一個背對巷子看主街、一個手縮在袖裡掂錢；他們身後鹽驢正從巷底小門牽進來
      [-7.4, 1.95, 'side:watch:0', 'night', 'guard'], [-7.0, 1.05, 'armsfold:watch', 'night', 'guard'],
      [3.0, -4.0, 'beast:donkey:1', 'night', 'salt'], [4.0, -3.7, 'side:hatman:1', 'night lv0', 'salt'],
      // ⑤ 吃食攤：老闆掀蒸籠、兩個食客坐長凳捧碗
      [9.85, 2.15, 'lift:cook:0', 'night|dusk', 'eat'], [7.7, 2.35, 'sit:man:1', 'night', 'eat', [2400, 2]], [7.65, 2.95, 'sit:woman:1', 'night lv0', 'eat'],
      // 醉漢：前景牆角躺著；白天還在同一處睡
      [-2.3, 2.45, 'lie:drunk', '!dusk', 'drunk', [3100, 2]],
      // 算命的：暗巷口小桌、對面坐一個客人
      [-4.35, -0.45, 'sit:teller:1', 'night', 'fortune'], [-3.3, -0.35, 'sit:gambler:0', 'night', 'fortune'],
      // 寄魂鋪的老婦：夜裡坐門檻；白天在門口擦瓶子
      [-5.2, -0.8, 'sitlow:crone', 'night open:houxiang_2', 'soul'], [-4.35, -0.65, 'lift:crone:0', 'day|dawn|dusk open:houxiang_2', 'soul'],
      // 九尾樓門口的夥計朝巷子招手（成年人、衣著整齊、只招手）
      [5.45, -2.2, 'wave:clerk', 'night open:houxiang_4', 'barker', [700, 2]],
      // 白天：掃地的老人掃昨夜的碎罈；換骨暗診的夥計搬一箱東西下樓
      [2.4, 1.6, 'sweep:elder:0', 'day|dawn', 'sweep', [450, 2]], [-1.9, -0.35, 'carry:clerk', 'day', 'cellar'],
      // 黃昏：夥計架梯子點燈；鬼市的人推車扛箱進巷
      [5.9, -2.6, 'reach:clerk:1', 'dusk', 'lamp', null, 1.2], [6.8, 1.0, 'carry:hatman', 'dusk', 'setup'], [-3.0, 1.2, 'side:man:1', 'dusk', 'setup'],
      // 鬥坑開打（22:00 前後）：側邊樓梯口擠著往下看；大場時多兩個打手、人更多
      [2.9, -0.95, 'back:man', 'pit', 'pit'], [3.6, -0.9, 'back:gambler', 'pit', 'pit'], [3.25, -0.5, 'back:hatman', 'pit', 'pit'],
      [4.0, -1.4, 'back:drunk', 'big', 'pit'], [2.6, -1.3, 'back:woman', 'big', 'pit'], [0.0, -0.85, 'armsfold:thug', 'big open:hx_dice', 'guardx'], [2.85, -0.85, 'armsfold:thug', 'big open:hx_dice', 'guardx'],
      // 黑水追殺：骰坊兩個打手轉身面對巷口站著（擋門）
      [0.6, -0.7, 'side:thug:0', 'hunt open:hx_dice', 'block'], [2.0, -0.7, 'side:thug:0', 'hunt open:hx_dice', 'block'],
      // 揭發之後：巷口多一個盯梢的兵
      [-6.8, 2.2, 'armsfold:watch', 'expose', 'watch'],
    ],
  };
  SD.AREA.houxiang = HX;
  // 營地＝破鐵盆加幾塊磚（不是野外的石圈）、柴＝吃食攤丟出來的劈柴、翻找處＝翻倒的木箱與碎罈：都在主角身邊（主角右前、炭盆旁、左前）
  SD.INTER.houxiang = { houxiang: { fire: [-4.6, 2.2], wood: [-3.4, 2.5], look: [-6.85, 2.65], track0: [-2.4, 2.6], follow: 0.1, basin: 1 } };

  // 出事時（只讀狀態）：鬥坑夜場（22:00 前後）與大場（每季 10、20、30 日 23:00）、揭發之後、黑水追殺
  SD.TAGS.houxiang = (W, S, tag) => {
    if (!S) return;
    const TM = window.SHL_TIME, D = window.SHL_DATA, m = ((S.t % 1440) + 1440) % 1440, G = window.SHL, st = G && G.state;
    if (W.phase === 'night' && (m >= 1290 || m < 60)) {
      tag('pit');
      const big = D.PITS && D.PITS.dy && D.PITS.dy.big, d0 = Math.floor((S.t - 300) / 1440) * 1440;
      if (big && TM && big.days.includes(TM.dayOfSeason(d0)) && (m >= big.at - 30 || m < 60)) tag('big');
    }
    if (st && st.black && TM && st.black.exposeUntil >= TM.wdayOf(st.t)) tag('expose');
    if (st && st.hostility && st.hostility.black > 0) tag('hunt');
  };
  X.onLayout.push((C) => { const W = C.W; if (W.a !== 'houxiang') return; (W.blinks || []).forEach((b) => { if (b.id === 'pit') b.on = !!(W.tags && W.tags.pit); }); });
})();
