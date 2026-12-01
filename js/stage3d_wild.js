/* 《山海錄》DEV-ART3-j 立體場景——荒野一：野徑岔口（chakou：岔路石 gd21、岔口小祠 yj02、岔口黑攤 heitan）、岔口路障（luzhang）、青霧藥林（qingwu：止血草叢 yj11、清心葉坡 yj12、藥林鐵脈 yj13、藥農棚 yj15）。
 * 須在 js/stage3d_terrain.js 之後、js/ui_local3d.js 之前載入；掛在 SHL_STAGE3D_DATA 的 PAL、STYLE、AREA、INTER、PROPS、FIGC。分鏡：docs/design/scene-boards-huiyao-v0.1.md 4.1、4.2、4.4。
 * ・地形用 js/stage3d_terrain.js 的通用欄位（terrain 坡與凹地、water 溪、forest 成片的樹與草、fog 霧帶、shafts 光柱、patches 地面的一片顏色）。
 * ・背景人（crowd）與照何時開關的擺件（timed）用 A 包的寫法（js/stage3d_kit.js）；「何時」多的條件在 SD.TAGS（只讀狀態、只影響畫面）：
 *   斷路幫搶地盤（SHL_DARK 的 gangUntil）、據點被端（世界的 region.crew < 1）、路障被拆（SHL_QQ.razed）、匪勢（region.B ≥ 50）、藥農被勒索（SHL_QQ.herbQ）、時疫（SHL_EVT 的 plague）、秋天（霧更濃）。
 * ・背景人純畫面、不可點、不進規則；姿勢用 SHL_STAND.person，換色補三種（farmer 蓑衣、farmerb 背背簍的藥農、thugk 膝上擱刀的斷路幫）與狼的剪影（beast:wolf）。
 * ・斷路幫窩（duanluwo）是隱藏地點：岔口的畫面不畫、不指它的方向。 */
'use strict';

(function () {
  const SD = window.SHL_STAGE3D_DATA; if (!SD || !SD.STYLE || !SD.TERRAIN) return;
  const ART = SD.art, P = (a) => a.map((s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]);
  const R = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

  // ================== 色盤 ==================
  const base = SD.PAL.huiyao;
  SD.PAL.chakou = Object.assign({}, base, {   // 枯黃的草原、踩禿的土路、青石小祠、祠前的紅布條
    id: 'chakou', main: '#8e7b48', sub: '#5a4a30', accent: '#b5382c', bounce: '#9a8450',
    earth: P(['#6a5a34', '#76653a', '#827040', '#8e7b48', '#9a8650']), wild: P(['#5e5232', '#6a5c38', '#76663e', '#827044']),
    road: P(['#7a6448', '#866e50', '#927a5a', '#9e8662']), grass: ['#7a6a34', '#9a8644', '#bca456'],
    stone: ['#5a5852', '#6a6860', '#7a776e', '#8a867c'], dry: ['#6a5a30', '#8a7438', '#a88e48', '#c4aa62'], bush: ['#3e3e28', '#525234', '#686840', '#7e7c4c'],
  });
  SD.PAL.luzhang = Object.assign({}, base, {   // 灰綠的灌木坡、碎石小路、原木與樹皮的棚
    id: 'luzhang', main: '#5e5a44', sub: '#3a2e22', accent: '#b5382c', bounce: '#6a6450',
    earth: P(['#4e4a3a', '#5a5442', '#665e4a', '#726852', '#7e745c']), wild: P(['#46422e', '#504a36', '#5a523e', '#645c46']),
    road: P(['#76705e', '#827c6a', '#8e8876', '#9a9482']), grass: ['#4a5436', '#5e6a42', '#76804e'],
    stone: ['#4e4e48', '#5e5e56', '#6e6c64', '#7e7c72'], bush: ['#283224', '#36422e', '#4a563a', '#606a48'], dry: ['#5a5232', '#706640', '#8a7e50', '#a09460'],
    wood: ['#2e241a', '#3e3022', '#4e3e2c', '#5e4c36'],
  });
  SD.PAL.qingwu = Object.assign({}, base, {   // 霧把綠洗淡：青綠灰的林地、濕樹皮的深褐、蓑衣的黃褐、紅莖草的暗紅
    id: 'qingwu', main: '#4e664c', sub: '#2e241a', accent: '#a8783a', bounce: '#4a6450',
    earth: P(['#2a3a2c', '#324434', '#3a4e3c', '#445a44', '#4e664c']), wild: P(['#263428', '#2e3e30', '#364838', '#3e5240']),
    road: P(['#4a4232', '#544a3a', '#5e5442', '#685e4a']), grass: ['#2e4a2e', '#3e5e38', '#527448'],
    rock: ['#262824', '#323430', '#3e403a', '#4a4c44', '#585a50', '#686a5e'], stone: ['#3e423c', '#4a4e46', '#565a50', '#62665a'],
    leaf: ['#1a2c24', '#223a2e', '#2e4c3a', '#3e6048', '#5a7e62'], thatch: ['#3e3622', '#54482c', '#665834', '#7a6a3c', '#8c7a44'],
  });

  // ================== 遠景 ==================
  const BD = {
    plains: [['#a8a088', 0.52, 16], ['#948c74', 0.64, 12], ['#7e765e', 0.76, 8]],   // 岔口：遠處低低的黃土丘，看得遠
    scrubhills: [['#7a8070', 0.4, 40], ['#626a58', 0.58, 32], ['#4e5646', 0.76, 22]],   // 路障：兩邊的灌木亂石坡往後疊
    wethills: [['#9ab4aa', 0.3, 50], ['#7a968c', 0.5, 40], ['#5a766a', 0.7, 28]],   // 藥林：霧裡一層層的青山
  };
  const bd0 = ART.backdropTex;
  ART.backdropTex = function (kind, w, h) {
    const L = BD[kind]; if (!L) return bd0(kind, w, h);
    const c = ART.cnv(w, h), g = c.getContext('2d'), r = ART.rng(kind.length * 31);
    L.forEach(([col, b, amp], j) => { const ph = r() * 10; for (let x = 0; x < w; x++) { const y = h * b - amp * (0.5 + 0.5 * Math.sin(x / (50 + j * 19) + ph)) - amp * 0.3 * Math.sin(x / (14 + j * 6) + ph * 2); R(g, x, y, 1, h - y, col); if (j === 2 && kind !== 'plains' && x % 4 === 0 && r() < 0.5) R(g, x, y - 2 - r() * 4, 2, 4, col); } });
    return c;
  };

  // ================== 風格表 ==================
  SD.STYLE.chakou = { name: '野徑岔口', pal: 'chakou', wallMap: {}, walls: { stone: 1 }, roofMap: {}, roofs: { pyramid: 1 }, tileMap: {}, tiles: { tile: 1 }, postMap: {}, plinth: 'stone',
    ground: 'wild', propMap: {}, flora: ['drygrass', 'shrub', 'deadtree'], props: ['waystone', 'altar', 'redcloth', 'blackstall'],
    light: { tint: 0xffe0a8, tintK: 0.15, fog: 1.15, mist: 0, contrast: 1.05, sat: 0.95, ao: 1.0 },
    tall: 1, density: '空：一大片枯草原，三條踩禿的土路交在一起；只有一座小祠，坡下一塊黑攤的布',
    landmarks: ['岔路正中的山神小祠（紅布條、供桌上的野果）', '刻箭頭的岔路石', '坡下凹地的黑攤', '右上枯樹林與烏鴉', '右下一道小溪'], backdrop: 'plains' };
  SD.STYLE.luzhang = { name: '岔口路障', pal: 'luzhang', wallMap: {}, walls: { wood: 1 }, roofMap: {}, roofs: { shed: 1 }, tileMap: {}, tiles: { thatch: 1 }, postMap: {}, plinth: 'stone',
    ground: 'wild', propMap: {}, flora: ['shrub', 'drygrass'], props: ['caltrop', 'eyeflag', 'bonfire', 'rock'],
    light: { tint: 0xffd8b0, tintK: 0.12, fog: 0.95, mist: 0.04, contrast: 1.15, sat: 0.9, ao: 1.3 },
    tall: 1, density: '窄：兩面灌木亂石坡夾出一道溝，路在溝底；一間守路棚、一根橫木',
    landmarks: ['綁滿蒺藜的橫木', '獨眼旗', '守路棚與棚前的人'], backdrop: 'scrubhills' };
  SD.STYLE.qingwu = { name: '青霧藥林', pal: 'qingwu', wallMap: { stone: 'wood', plaster: 'wood' }, walls: { wood: 1 }, roofMap: { gable: 'thatch', overhang: 'thatch' }, roofs: { thatch: 1 }, tileMap: { tile: 'thatch' }, tiles: { thatch: 1 }, postMap: {}, plinth: 'stone',
    ground: 'wild', propMap: {}, flora: ['grove', 'fern', 'reed', 'silverleaf', 'redgrass'], props: ['capes', 'basket', 'log', 'rust'],
    light: { tint: 0xd8f0e0, tintK: 0.3, sky: 0x9ac0b0, skyK: 0.45, fog: 0.62, fogC: 0xa8c0b4, mist: 0.3, contrast: 0.95, sat: 0.82, gain: [0.95, 1.02, 1.0], ao: 1.2, bloom: 1.15 },
    tall: 1, density: '密：北邊岩壁、岩壁下一片濕林，林間一塊空地；溪從左上斜流到左下，溪邊一間藥農棚',
    landmarks: ['藥農棚與一排蓑衣（暖色）', '岩壁上往下淌的鏽痕', '南坡葉背翻銀的清心葉', '東緣貼地的紅莖草', '貼地的霧帶'], backdrop: 'wethills' };

  // ================== 背景人的換色與狼（包住 SHL_STAND.person／animal；姿勢用 A 包的 SHL_STAND.PERSON） ==================
  // 藥農（蓑衣、斗笠：黃褐）、farmerb＝藥農背著背簍（簍口一捆草）、thugk＝斷路幫刀擱在膝上（蹲、坐時）／垂在手邊（站時）；換色從路人 man 的衣色逐格換過來
  const SS = window.SHL_STAND, MANC = { '#4b4640': '#4a3e20', '#736d64': '#7a6630', '#9c958a': '#a88e48', '#2b2723': '#2b2723' };
  const key = (d, i) => '#' + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
  function recolor(src, map) {
    const c = ART.cnv(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0);
    const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const v = map[key(d, i)]; if (v) { d[i] = parseInt(v.slice(1, 3), 16); d[i + 1] = parseInt(v.slice(3, 5), 16); d[i + 2] = parseInt(v.slice(5, 7), 16); } }
    g.putImageData(im, 0, 0); return c;
  }
  const MYV = { farmer: ['man', MANC], farmerb: ['man', MANC, 'basket'], thugk: ['thug', null, 'blade'] }, PC = {};
  if (SS && SS.person && !SS.person._j) {
    const p0 = SS.person, a0 = SS.animal;
    SS.person = function (name, v, fr, flip, head) {
      const M = MYV[v]; if (!M) return p0(name, v, fr, flip, head);
      const ck = [name, v, fr, flip, head].join(':'); if (PC[ck]) return PC[ck];
      const c = M[1] ? recolor(p0(name, M[0], fr, flip, head), M[1]) : (() => { const s0 = p0(name, M[0], fr, flip, head), q = ART.cnv(s0.width, s0.height); q.getContext('2d').drawImage(s0, 0, 0); return q; })();
      const g = c.getContext('2d'), mx = (x, w) => (flip ? c.width - x - w : x), side = /^(side|point|lift|squat|sit|reach|sweep)$/.test(name), low = /^(squat|sit|sitlow)$/.test(name);
      if (M[2] === 'basket') { if (side) { const y0 = low ? 13 : 12; R(g, mx(10, 4), y0, 4, 6, '#6a5228'); R(g, mx(10, 4), y0, 4, 1, '#a8884a'); R(g, mx(10, 4), y0 + 3, 4, 1, '#8a6c38'); R(g, mx(11, 2), y0 - 2, 2, 2, '#4a8a3a'); } else { R(g, 3, 11, 10, 2, '#6a5228'); R(g, 3, 11, 10, 1, '#a8884a'); R(g, 5, 9, 2, 2, '#4a8a3a'); R(g, 9, 9, 2, 2, '#7ab84a'); } }
      if (M[2] === 'blade') { if (low) { R(g, mx(1, 12), 19, 12, 1, '#c8ccd0'); R(g, mx(1, 12), 20, 12, 1, '#7a7e84'); R(g, mx(12, 3), 19, 3, 2, '#3a2418'); } else { R(g, mx(13, 1), 14, 1, 8, '#c8ccd0'); R(g, mx(13, 1), 13, 1, 2, '#3a2418'); } }
      return (PC[ck] = c);
    };
    SS.person._j = 1;
    SS.animal = function (id, flip) {   // 霧裡停下來的一隻狼：只有剪影（深灰、低頭、尾巴垂著）；24×16
      if (id !== 'wolf') return a0(id, flip);
      const ck = 'wolf:' + (flip ? 1 : 0); if (PC[ck]) return PC[ck];
      const c = ART.cnv(24, 16), g = c.getContext('2d'), col = '#2a2e30', mx = (x, w) => (flip ? 24 - x - w : x);
      R(g, mx(5, 14), 6, 14, 5, col); R(g, mx(2, 5), 4, 5, 5, col); R(g, mx(0, 3), 7, 3, 2, col); R(g, mx(3, 1), 3, 1, 1, col); R(g, mx(5, 1), 3, 1, 1, col); R(g, mx(18, 4), 7, 4, 2, col); R(g, mx(21, 2), 8, 2, 4, col);
      [6, 8, 15, 17].forEach((x) => R(g, mx(x, 1), 11, 1, 5, col)); R(g, mx(3, 1), 5, 1, 1, '#c8b070');
      return (PC[ck] = c);
    };
    if (SS.PERSON) { SS.PERSON.vars = SS.PERSON.vars.concat(Object.keys(MYV)); SS.PERSON.beasts = (SS.PERSON.beasts || []).concat(['wolf']); }
  }

  // ================== 擺件（SD.PROPS[種類] = (kit, p, seed)；js/ui_local3d.js prop() 的外掛口，kit 見 kitOf） ==================
  SD.PROPS = SD.PROPS || {};
  const PR = {};   // 這裡寫成 (c)：c＝kit 加上 p、seed

  // 供桌：一張矮木桌、上面兩盤野果（紅、黃）、一隻香爐（插著三炷香）
  PR.altar = (c) => {
    const { T, add, mesh, phong, wood } = c;
    add(mesh(c.boxU(1.1, 0.07, 0.5), wood), 0, 0.55, 0); [[-0.48, -0.2], [0.48, -0.2], [-0.48, 0.2], [0.48, 0.2]].forEach(([a, b]) => add(mesh(new T.BoxGeometry(0.06, 0.55, 0.06), wood), a, 0.27, b));
    const fr = [phong({ color: 0xc23a2a }), phong({ color: 0xd8a830 }), phong({ color: 0x8a2a3a })];
    [[-0.3, 0], [0.3, 0.02]].forEach(([x, z], j) => { add(mesh(new T.CylinderGeometry(0.18, 0.14, 0.04, 8), phong({ color: 0xd8cdb5 })), x, 0.61, z); for (let i = 0; i < 4; i++) add(mesh(new T.SphereGeometry(0.06, 6, 4), fr[(i + j) % 3]), x + (i % 2 - 0.5) * 0.09, 0.67 + (i > 1 ? 0.06 : 0), z + (i > 1 ? 0 : 0.05)); });
    add(mesh(new T.CylinderGeometry(0.08, 0.07, 0.1, 6), phong({ color: 0x4a3a22 })), 0, 0.64, -0.12); [-0.03, 0, 0.03].forEach((x) => add(mesh(new T.BoxGeometry(0.012, 0.22, 0.012), phong({ color: 0xc9b48a })), x, 0.78, -0.12));
  };
  // 祠前的紅布條：一根細竿、頂上綁兩條紅布（會飄）
  PR.redcloth = (c) => {
    const { T, add, mesh, dark } = c; add(mesh(new T.BoxGeometry(0.06, 1.7, 0.06), dark), 0, 0.85, 0);
    const cv = ART.cnv(6, 20), g = cv.getContext('2d'); R(g, 0, 0, 3, 18, '#b5382c'); R(g, 3, 0, 3, 14, '#8e2a20'); R(g, 0, 18, 2, 2, '#b5382c'); R(g, 0, 0, 6, 1, '#d8cdb5');
    const f = add(c.standee(cv, 0.3, 1.0), 0.14, 0.62, 0.02); f.userData.live = 1; c.W.flags.push(f);
  };
  // 岔路石：一塊立起來的長石，正面刻一個箭頭（被磨平了一半）
  PR.waystone = (c) => {
    const { T, add, mesh, phong } = c, st = phong({ map: c.rep('stone'), flatShading: true });
    const m = add(mesh(new T.DodecahedronGeometry(0.5, 0), st), 0, 0.62, 0); m.scale.set(0.9, 1.4, 0.6); m.rotation.set(0.1, 0.4, 0.06);
    add(mesh(new T.DodecahedronGeometry(0.28, 0), st), 0.55, 0.14, 0.2).scale.y = 0.6; add(mesh(new T.DodecahedronGeometry(0.2, 0), st), -0.5, 0.1, 0.25).scale.y = 0.6;
    const cv = ART.cnv(12, 12), g = cv.getContext('2d'); R(g, 5, 3, 2, 8, '#2a2824'); R(g, 3, 5, 6, 1, '#2a2824'); R(g, 4, 4, 4, 1, '#2a2824'); R(g, 5, 2, 2, 1, 'rgba(42,40,36,.5)'); R(g, 6, 7, 1, 4, 'rgba(160,156,146,.6)');
    const a = add(mesh(new T.PlaneGeometry(0.42, 0.42), phong({ map: c.tx(cv), transparent: true, alphaTest: 0.1 }), false), 0.02, 0.75, 0.31); a.rotation.y = 0.4;
  };
  // 黑攤：坡下鋪一大塊布（靛底、白滾邊），一根竿子挑一盞遮光小燈
  PR.blackstall = (c) => {
    const { T, add, mesh, phong, dark } = c, cv = ART.cnv(40, 26), g = cv.getContext('2d');
    R(g, 0, 0, 40, 26, '#22283a'); R(g, 0, 0, 40, 1, '#c8bca0'); R(g, 0, 25, 40, 1, '#c8bca0'); R(g, 0, 0, 1, 26, '#c8bca0'); R(g, 39, 0, 1, 26, '#c8bca0'); for (let x = 4; x < 40; x += 7) R(g, x, 2, 1, 22, '#2e3650');
    const cl = add(mesh(new T.PlaneGeometry(2.5, 1.6), phong({ map: c.tx(cv) }), false), 0, 0.03, 0); cl.rotation.x = -Math.PI / 2; cl.rotation.z = 0.08;
    add(mesh(new T.BoxGeometry(0.06, 1.8, 0.06), dark), 1.35, 0.9, -0.55).rotation.z = -0.12; c.lantern(c.G, 1.15, 1.75, -0.55, 1.1);
  };
  // 黑攤上亂七八糟的貨：箱、罈、一捆刀、布卷、一串銅錢、一隻鳥籠
  PR.stallgoods = (c) => {
    const { T, add, mesh, phong } = c, r = ART.rng(c.seed * 3 + 1);
    add(mesh(c.boxU(0.4, 0.3, 0.3), phong({ map: c.rep('crate') })), -0.8, 0.18, -0.3).rotation.y = 0.5;
    add(mesh(new T.CylinderGeometry(0.12, 0.16, 0.34, 7), phong({ color: 0x4a3426 })), -0.3, 0.2, 0.3); add(mesh(new T.CylinderGeometry(0.1, 0.13, 0.28, 7), phong({ color: 0x5e4630 })), -0.05, 0.17, -0.35);
    for (let i = 0; i < 4; i++) { const b = add(mesh(new T.BoxGeometry(0.7, 0.03, 0.05), phong({ color: 0xa8acb0, specular: 0x888888, shininess: 40 })), 0.45, 0.05 + i * 0.03, -0.1 + i * 0.06); b.rotation.y = 0.3 + (r() - 0.5) * 0.3; }
    [[0xa8402e, 0.6, 0.45], [0x5e7a8a, 0.85, 0.3], [0xc9b48a, 0.2, 0.55]].forEach(([col, x, z]) => { const m = add(mesh(new T.CylinderGeometry(0.09, 0.09, 0.5, 7), phong({ color: col })), x, 0.09, z); m.rotation.z = Math.PI / 2; m.rotation.y = r(); });
    for (let i = 0; i < 6; i++) add(mesh(new T.CylinderGeometry(0.05, 0.05, 0.02, 6), phong({ color: 0xb08a3a })), -0.6 + i * 0.06, 0.04 + (i % 2) * 0.02, 0.45);
    add(mesh(new T.CylinderGeometry(0.16, 0.18, 0.36, 8, 1, true), phong({ color: 0x8a6a3a, side: T.DoubleSide })), 1.0, 0.2, -0.05);
  };
  // 逃兵丟下的甲片：幾片黑鐵小方片、一截斷掉的槍桿
  PR.armor = (c) => {
    const { T, add, mesh, phong, wood } = c, ir = phong({ color: 0x2c2e32, specular: 0x444444, shininess: 20 });
    [[0, 0, 0.3], [0.25, 0.1, 1.1], [-0.2, 0.18, 2.0], [0.1, -0.2, 2.6]].forEach(([x, z, a]) => add(mesh(new T.BoxGeometry(0.18, 0.03, 0.26), ir), x, 0.03, z).rotation.set(0.1, a, 0.15));
    add(mesh(new T.CylinderGeometry(0.03, 0.03, 1.2, 5), wood), -0.4, 0.05, 0.25).rotation.set(0, 0.7, Math.PI / 2);
  };
  // 烏鴉：一兩隻在枯樹林上空繞（立牌、兩幀拍翅）
  PR.crowpair = (c) => {
    const { T, mesh, W } = c, fr = [0, 1].map((k) => { const cv = ART.cnv(10, 6), g = cv.getContext('2d'); R(g, 3, 2, 4, 2, '#141210'); R(g, 7, 2, 2, 1, '#141210'); if (k) { R(g, 0, 0, 3, 1, '#141210'); R(g, 1, 1, 2, 1, '#141210'); R(g, 7, 0, 3, 1, '#141210'); } else { R(g, 0, 3, 3, 1, '#141210'); R(g, 7, 3, 3, 1, '#141210'); } return c.tx(cv); });
    const L = new T.Group(); L.userData.live = 1; c.G.add(L);   // 會動的一組：併批次時原樣留著
    const birds = [0, 1].map((i) => { const m = mesh(new T.PlaneGeometry(0.5, 0.3), new T.MeshBasicMaterial({ map: fr[0], transparent: true, alphaTest: 0.5, side: T.DoubleSide, fog: true }), false, false); m.userData.o3ov = 1; L.add(m); return m; });
    W.anim.push((t) => birds.forEach((b, i) => { const a = t * (0.35 + i * 0.12) + i * 2.4, rr = 2.2 + i * 1.3; b.position.set(Math.cos(a) * rr, 4.6 + i * 0.8 + Math.sin(t * 0.9 + i) * 0.3, Math.sin(a) * rr * 0.5); b.material.map = fr[Math.floor(t * 4 + i) % 2]; b.scale.x = Math.sin(a) > 0 ? -1 : 1; }));
  };
  // 蒺藜橫木：一根原木架在兩副叉架上、綁滿尖刺（p[3]＝長、p[4]＝轉角、p[5]＝'down' 倒在路邊）
  PR.caltrop = (c) => {
    const { T, add, mesh, phong, wood, p, G } = c, L = p[3] || 4, down = p[5] === 'down', r = ART.rng(c.seed + 9), ir = phong({ color: 0x8a8e94, specular: 0x888888, shininess: 30, flatShading: true });
    const log = add(mesh(c.cylU(0.17, 0.19, L, 8), phong({ map: c.rep('timber') })), 0, down ? 0.18 : 0.95, 0); log.rotation.z = Math.PI / 2;
    if (!down) [-L / 2 + 0.4, L / 2 - 0.4].forEach((x) => [-0.6, 0.6].forEach((a) => { const s = add(mesh(c.boxU(0.08, 1.4, 0.08), wood), x, 0.6, 0); s.rotation.x = a; }));
    const sp = new T.ConeGeometry(0.07, 0.4, 4);
    for (let i = 0; i < Math.round(L * 7); i++) { const x = -L / 2 + 0.15 + r() * (L - 0.3), a = r() * Math.PI * 2, s = add(mesh(sp, ir, false), x, (down ? 0.18 : 0.95) + Math.cos(a) * 0.26, Math.sin(a) * 0.26); s.rotation.set(a + Math.PI / 2, 0, (r() - 0.5) * 0.6); }
    [-0.3, 0.3].forEach((f) => add(mesh(new T.TorusGeometry(0.2, 0.025, 4, 8), phong({ color: 0x6a5a3a })), f * L, down ? 0.18 : 0.95, 0).rotation.y = Math.PI / 2);   // 綁繩
    G.rotation.y = p[4] || 0; if (down) G.rotation.y += 0.5;
  };
  // 獨眼旗：一根高竿、黑旗上一隻白眼紅瞳（p[3]＝'torn'：旗被扯下、竿子斜倒、旗攤在地上）
  PR.eyeflag = (c) => {
    const { T, add, mesh, dark, p, W } = c, torn = p[3] === 'torn', cv = ART.cnv(16, 22), g = cv.getContext('2d');
    R(g, 0, 0, 16, 18, '#16141a'); for (let x = 0; x < 16; x += 3) R(g, x, 18, 2, 3 + (x % 2), '#16141a'); R(g, 0, 0, 16, 1, '#3a2a22');
    R(g, 4, 6, 8, 5, '#e8e2d0'); R(g, 3, 7, 1, 3, '#e8e2d0'); R(g, 12, 7, 1, 3, '#e8e2d0'); R(g, 7, 7, 3, 3, '#a8241c'); R(g, 8, 8, 1, 1, '#1a0a08'); R(g, 4, 5, 8, 1, '#8a8478'); R(g, 4, 11, 8, 1, '#8a8478');
    if (torn) { const pl = add(mesh(new T.BoxGeometry(0.07, 3.4, 0.07), dark), 0.9, 0.3, 0); pl.rotation.z = 1.32; const f = add(mesh(new T.PlaneGeometry(1.0, 1.3), c.phong({ map: c.tx(cv), side: T.DoubleSide, alphaTest: 0.5 }), false), -0.4, 0.04, 0.3); f.rotation.set(-Math.PI / 2, 0, 0.7); return; }
    add(mesh(new T.CylinderGeometry(0.05, 0.07, 3.8, 6), dark), 0, 1.9, 0); add(mesh(new T.BoxGeometry(1.1, 0.05, 0.05), dark), 0.5, 3.7, 0);
    const f = add(c.standee(cv, 1.05, 1.45), 0.55, 2.2, 0.03); f.userData.live = 1; W.flags.push(f);
  };
  // 火堆：幾根燒著的柴、火苗、一圈石頭（夜裡棚前喝酒的那一堆）
  PR.bonfire = (c) => {
    const { T, add, mesh, phong, W } = c, st = phong({ map: c.rep('stone'), flatShading: true });
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; add(mesh(new T.DodecahedronGeometry(0.15, 0), st), Math.cos(a) * 0.5, 0.08, Math.sin(a) * 0.4); }
    [0.4, -0.5, 1.6].forEach((r) => add(mesh(new T.CylinderGeometry(0.05, 0.06, 0.7, 5), phong({ color: 0x1a120c })), 0, 0.1, 0).rotation.set(Math.PI / 2, 0, r));
    const ft = c.tx(ART.standTex('flame', c.pal)), fm = phong({ map: ft, emissive: new T.Color(0xffffff), emissiveMap: ft, emissiveIntensity: 1, alphaTest: 0.5, side: T.DoubleSide });
    [0, Math.PI / 3, -Math.PI / 3].forEach((a) => { const m = add(mesh(new T.PlaneGeometry(0.6, 0.85), fm, false, false), 0, 0.45, 0); m.rotation.y = a; }); W.fires.push(fm);
    [[0.7, 0.2], [-0.6, 0.35], [0.1, -0.6]].forEach(([x, z]) => add(mesh(new T.CylinderGeometry(0.08, 0.1, 0.22, 6), phong({ color: 0x5e4630 })), x, 0.11, z));   // 酒罈
  };
  // 蓑衣竹竿：兩根竹竿一根橫桿，掛一排蓑衣（黃褐的草披，暖色，在一片青綠裡最顯眼）
  PR.capes = (c) => {
    const { T, add, mesh, phong } = c, bam = phong({ color: 0x8a7a44 });
    [-1.45, 1.45].forEach((x) => add(mesh(new T.CylinderGeometry(0.04, 0.05, 2.0, 5), bam), x, 1.0, 0)); add(mesh(new T.CylinderGeometry(0.035, 0.035, 3.1, 5), bam), 0, 1.85, 0).rotation.z = Math.PI / 2;
    const r = ART.rng(c.seed + 5);
    for (let i = 0; i < 5; i++) {
      const cv = ART.cnv(12, 16), g = cv.getContext('2d'), L = ['#6a4e22', '#9a7632', '#c49a48', '#e0b860'];
      for (let y = 0; y < 16; y++) { const hw = 2 + y * 0.28; for (let x = Math.round(6 - hw); x < Math.round(6 + hw); x++) R(g, x, y, 1, 1, L[Math.min(3, Math.floor(r() * 2 + (y % 3 === 0 ? 0 : 1.5)))]); }
      R(g, 4, 0, 4, 2, '#4a3a1e'); for (let x = 1; x < 12; x += 2) R(g, x, 15, 1, 1, '#3e2e16');
      const m = add(c.standee(cv, 0.6, 1.2), -1.1 + i * 0.55, 0.6, 0.02); m.rotation.z = (r() - 0.5) * 0.1;
    }
  };
  // 背簍：編的竹簍、口上冒一捆藥草
  PR.basket = (c) => {
    const { T, add, mesh, phong } = c; add(mesh(new T.CylinderGeometry(0.22, 0.17, 0.45, 8), phong({ color: 0x7a5e30 })), 0, 0.22, 0); add(mesh(new T.TorusGeometry(0.22, 0.025, 4, 10), phong({ color: 0xa8884a })), 0, 0.45, 0).rotation.x = Math.PI / 2;
    add(mesh(new T.ConeGeometry(0.2, 0.3, 6), phong({ color: 0x3e6a34, flatShading: true })), 0, 0.58, 0);
  };
  // 倒木：一截長了苔的圓木橫躺著
  PR.log = (c) => { const { T, add, mesh, phong } = c; const m = add(mesh(c.cylU(0.26, 0.3, 2.4, 8), phong({ map: c.rep('timber'), color: 0x8a9a7a })), 0, 0.24, 0); m.rotation.set(0, c.p[3] || 0.4, Math.PI / 2); };
  // 鏽痕：岩壁上一道道往下淌的鏽色（貼在岩壁前的一片）；[種, x, z, 寬, 高, 離地]
  PR.rust = (c) => {
    const { T, add, mesh, phong, p } = c, w = p[3] || 1, h = p[4] || 2, cv = ART.cnv(Math.round(w * 12), Math.round(h * 12)), g = cv.getContext('2d'), r = ART.rng(c.seed + 3);
    for (let k = 0; k < w * 5; k++) { const x = r() * cv.width, L = cv.height * (0.4 + r() * 0.6); for (let y = 0; y < L; y++) R(g, x + Math.sin(y * 0.3) * 0.6, y, 1 + (y < 4 ? 1 : 0), 1, ['#6a2a14', '#8a3a1a', '#a85a2a'][Math.floor(r() * 3)]); }
    add(mesh(new T.PlaneGeometry(w, h), phong({ map: c.tx(cv), transparent: true, alphaTest: 0.3 }), false), 0, (p[5] || 0.5) + h / 2, 0);
  };
  // 踏石：溪裡一排扁石（過溪的地方；頂面在水面上一點，prop() 之後還會墊上地面高度，所以先扣掉）
  PR.stones = (c) => { const { T, add, mesh, phong, G, p } = c, st = phong({ map: c.rep('stone'), flatShading: true }); G.position.y = SD.TERRAIN.level(SD.TERRAIN.prep(c.A.water[0])) - 0.08 - (c.W.hy ? c.W.hy(G.position.x, G.position.z) : 0); [[-0.7, -0.2], [0, 0.05], [0.7, 0.25]].forEach(([x, z], i) => { const m = add(mesh(new T.DodecahedronGeometry(0.28, 0), st), x, 0, z); m.scale.y = 0.45; m.rotation.y = i; }); G.rotation.y = p[3] || 0; };
  // 艾草：時疫時掛在藥農棚門口的一束
  PR.mugwort = (c) => { const { T, add, mesh, phong } = c; add(mesh(new T.BoxGeometry(0.02, 0.3, 0.02), phong({ color: 0x3a2a1e })), 0, 1.75, 0); const m = add(mesh(new T.ConeGeometry(0.12, 0.45, 6), phong({ color: 0x5a7a4a, flatShading: true })), 0, 1.4, 0); m.rotation.x = Math.PI; };
  // 螢火：夜裡溪邊幾點（加法混色的點，慢慢飄）
  PR.fireflies = (c) => {
    const { T, W, G } = c, n = 14, geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new T.Points(geo, new T.PointsMaterial({ size: 0.16, map: c.tx(ART.dotTex('#d8ff90', true)), color: 0xd8ff90, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); m.frustumCulled = false; m.userData.o3ov = 1; m.userData.live = 1; G.add(m);
    W.anim.push((t) => { m.visible = W.phase === 'night'; if (!m.visible) return; const p = geo.attributes.position; for (let i = 0; i < n; i++) p.setXYZ(i, Math.sin(i * 7.1 + t * 0.3) * 2.6, 0.5 + 0.5 * Math.sin(i * 3.3 + t * 0.8), Math.cos(i * 5.3 + t * 0.25) * 2.2); p.needsUpdate = true; m.material.opacity = 0.6 + 0.4 * Math.sin(t * 3 + 1); });
  };
  // 一桿秤（藥農秤草）：一根橫桿、一頭吊著一捆草、一頭一顆秤砣
  PR.steelyard = (c) => { const { T, add, mesh, phong, dark } = c; add(mesh(new T.BoxGeometry(0.9, 0.03, 0.03), dark), 0, 1.15, 0).rotation.z = 0.12; add(mesh(new T.BoxGeometry(0.01, 0.3, 0.01), dark), -0.38, 0.97, 0); add(mesh(new T.ConeGeometry(0.14, 0.22, 6), phong({ color: 0x4a7a3a, flatShading: true })), -0.38, 0.78, 0); add(mesh(new T.SphereGeometry(0.06, 6, 4), phong({ color: 0x2c2e32 })), 0.4, 1.06, 0); };

  Object.keys(PR).forEach((k) => { SD.PROPS[k] = (kit, p, seed) => PR[k](Object.assign({}, kit, { p, seed })); });

  // ================== 擺設表 ==================
  // ---------- 野徑岔口（chakou）：三條野路交在一堆熄掉的營火上；小祠在岔路正中（重心）；左下坡下凹地擺黑攤；右上枯樹林、右下一道溪 ----------
  const CHAKOU = {
    style: 'chakou', pal: 'chakou', ground: { x0: -24, z0: -22, w: 48, d: 38 },
    cam: { target: [-0.6, 0, -1.4], pitch: 40, fov: 26, width: 23, follow: 0.3 },
    grade: { gain: [1.04, 1.0, 0.92], sat: 0.95, fill: 1.05 },
    blds: { yj02_0: { x: -2.0, z: -3.7, w: 1.7, d: 1.3, h: 1.2, wall: 'stone', base: 0.18, roof: ['pyramid', 0.85, 0.3], tile: 'tile', posts: 'wood', door: 'niche', wins: 0 } },
    marks: { heitan_0: [-8.6, -0.9, 2.8, -5.8, 0.7, 4.4] },
    levels: [{ k: 'mound', at: [-7.2, 3.5], rr: [3.0, 2.2], h: -0.9, top: 0.3 }, { k: 'mound', at: [-14, -7], rr: [6, 4], h: 0.9 }, { k: 'mound', at: [13, -9], rr: [8, 4], h: 1.2 }],
    water: [{ pts: [[18, -3.4], [13.2, -1.0], [10.0, 1.4], [8.8, 4.4], [9.8, 8.0], [11.2, 12.6]], w: 1.0, depth: 0.4, bank: 0.7, flow: 0.4, col: ['#24382e', '#36504a'] }],
    forest: [
      { zones: [[10.5, -7.2, 5, 2.4], [15, -3.6, 3, 2.6]], n: 16, kinds: [['deadtree', 2.5, 3.5]], size: [0.75, 1.3], gap: 1.3, seed: 21 },   // 枯樹林（鴉巢的方向；這裡只看到樹）
      { zones: [[-9, -5, 7, 3], [-14, 3, 3, 4], [5.5, 3.6, 3, 3], [4, 7.5, 5, 2], [-3, -8, 6, 2.2], [14, 5, 4, 4], [-1, 7.2, 3, 1.5]], n: 110, kinds: [['drygrass', 0.95, 0.62]], size: [0.7, 1.35], gap: 0.55, sway: 0.09, tilt: 1, lean: 0.05, shadow: false, seed: 23, vars: 3 },   // 草浪
      { zones: [[-12, -2, 4, 5], [6, -5, 4, 2], [-15, 7, 3, 3]], n: 12, kinds: [['shrub', 1.5, 0.95]], size: [0.7, 1.2], gap: 1.2, sway: 0.03, seed: 25 },
      { zones: [[8.6, 2.0, 1.2, 3.4]], n: 9, kinds: [['reed', 0.9, 1.35]], size: [0.7, 1.1], gap: 0.5, sway: 0.08, tilt: 0.8, seed: 27, shadow: false },
    ],
    clear: [[0.4, 0.4, 2.0], [-2.0, -3.0, 1.6]],
    props: [
      ['altar', -2.0, -2.7], ['redcloth', -3.15, -2.95], ['redcloth', -0.85, -2.95], ['waystone', 0.2, -7.2], ['blackstall', -7.2, 3.6],
      ['ashheap', -0.1, 4.9, 0.4], ['armor', 0.7, 4.6], ['crowpair', 11, -6], ['rock', -5.6, -4.6, 0.35], ['rock', 6.4, -2.0, 0.45], ['rock', -12.6, 6.4, 0.5], ['rock', 3.6, -8.6, 0.3],
      ['deadtree', -5.8, -6.4], ['tuft', 1.8, -3.6], ['tuft', -4.6, 2.2],
    ],
    timed: [['crew', [['stallgoods', -7.2, 3.6]]]],   // 據點被端：黑攤只剩一塊空布
    streets: [[[-10, -10.8], [6, -10.2], [24, -10.8]], [[0.3, 0.4], [-2.8, 0.0], [-6.4, -0.6], [-10.5, 0.2], [-16, -0.4], [-24, 0.2]], [[0.3, 0.4], [1.0, -2.6], [2.2, -5.6], [2.8, -8.2], [3.2, -10.4]], [[0.3, 0.4], [-1.6, 2.6], [-3.4, 4.6], [-4.8, 6.8], [-5.8, 9.6], [-6.4, 14]]]
      .map((p, i) => [p[0], p[p.length - 1], i ? 0.55 : 0.95, p]),
    puddles: [],
    lights: [[-6.05, 1.6, 3.05, 0xffb060, 1.2, 5, 1], [-2.0, 0.8, -2.5, 0xff8a40, 0.5, 2.6, 1]],
    smoke: [[-2.0, 0.95, -2.75, 0.2]],
    spots: {
      chakou: { at: [0.4, 0.6], stand: [1.4, -1.0], top: 1.6 }, gd21: { at: [0.2, -7.2], stand: [1.5, -6.0], top: 1.9 },
      yj02: { at: [-2.0, -3.7], stand: [-0.9, -1.8], top: 2.6 }, heitan: { at: [-7.2, 3.6], stand: [-5.6, 4.3], top: 2.2 },
    },
    hub: [0.4, 0.2],
    routes: { chakou: [[1.4, -1.0], [0.8, -0.2]], gd21: [[1.5, -6.0], [2.1, -5.4], [1.0, -2.6]], yj02: [[-0.9, -1.8], [-0.3, -0.6]], heitan: [[-5.6, 4.3], [-3.4, 4.6], [-1.6, 2.6]] },
    reach: 1.3,
    // 背景人（A 包的 crowd：[x, z, '姿勢:換色:翻面', 何時, 組, 動]）：攤主盤腿坐布後；①藥農揹簍匆匆往西走、攤主看著他；②老婦在祠前擺野果；③兩個斷路幫的人蹲在坡上看路（搶地盤時多兩個拿刀站著的）
    crowd: [[-7.2, 2.85, 'sitlow:thug', 'crew', 'stall', [2200, 2]], [-4.6, -0.35, 'side:farmerb:0', '!night !hiB', 'farmer'], [-0.95, -2.45, 'lift:crone:0', '!night', 'shrine'],
      [-9.5, 1.6, 'squat:thug:1', '!night crew', 'slope', [1500, 2]], [-10.4, 2.3, 'squat:drunk:1', '!night crew', 'slope', [1900, 2]],
      [-8.6, 1.2, 'stand:thugk', '!night crew gang', 'gang'], [-10.9, 3.6, 'armsfold:thug', '!night crew gang', 'gang']],
  };

  // ---------- 岔口路障（luzhang）：兩面灌木亂石坡夾一道溝，路從左下鑽往右上；最窄處一根蒺藜橫木、右邊坡腳一間守路棚、棚邊一面獨眼旗（重心：橫木＋旗） ----------
  const LUZHANG = {
    style: 'luzhang', pal: 'luzhang', ground: { x0: -24, z0: -22, w: 48, d: 38 },
    cam: { target: [-0.6, 0, -0.6], pitch: 42, fov: 26, width: 21, follow: 0.15 },
    grade: { gain: [1.0, 1.0, 0.96], sat: 0.92, fill: 1.0 },
    blds: { luzhang_0: { x: 3.6, z: -1.6, w: 2.6, d: 2.0, h: 1.65, wall: 'wood', roof: ['shed', 0.8, 0.35], tile: 'thatch', posts: 'wood', door: 'plain', wins: 1 } },
    shut: ['luzhang_0'],
    patches: [{ at: [-7.5, -3.5], r: [5.4, 5.4], col: ['#36402c', '#424c34', '#2c3424'], k: 0.8 }, { at: [9.4, -3.4], r: [4.9, 4.9], col: ['#36402c', '#424c34', '#2c3424'], k: 0.8 }, { at: [0, -13], r: [9, 4], col: ['#36402c', '#424c34'], k: 0.8 }],   // 坡上是灌木與碎石，溝底是路   // 據點被端（人手 0）時守路棚不開：門板上著、窗不亮
    levels: [{ k: 'mound', at: [-7.5, -3.5], rr: [5.5, 5.5], h: 4.0, top: 0.35 }, { k: 'mound', at: [9.4, -3.4], rr: [5.0, 5.0], h: 3.6, top: 0.35 }, { k: 'mound', at: [10, 8], rr: [6, 3.6], h: 1.3 }, { k: 'mound', at: [0, -13], rr: [10, 4.4], h: 3.0, top: 0.2 }, { k: 'mound', at: [-11, 9], rr: [4, 3], h: 0.8 }],
    forest: [
      { zones: [[-7.5, -3.5, 4.8, 4.8], [9.4, -3.4, 4.4, 4.4], [-13, -2, 3, 5], [10, 8, 5, 3], [0, -12.4, 8.5, 3], [-11, 9, 3.4, 2.4]], n: 130, kinds: [['shrub', 1.6, 1.0]], size: [0.65, 1.4], gap: 0.95, sway: 0.035, seed: 31, vars: 4 },
      { zones: [[-8, -5, 3.5, 3], [10, -4.4, 3, 3], [0, -12, 7, 2.4]], n: 6, kinds: [['deadtree', 2.5, 3.5], ['tree', 2.5, 3.5]], size: [0.7, 1.0], gap: 2.4, seed: 33 },
      { zones: [[-4, 6, 4, 3], [4, 5, 4, 2.4], [-1, -5, 2.5, 2]], n: 40, kinds: [['drygrass', 0.95, 0.62]], size: [0.6, 1.1], gap: 0.6, sway: 0.08, tilt: 1, lean: 0.05, shadow: false, seed: 35 },
    ],
    clear: [[-2.8, 0.2, 2.2], [1.2, -2.6, 1.0]],
    props: [
      ['rock', -4.6, -1.8, 0.8], ['rock', -6.4, 0.4, 0.6], ['rock', -3.8, -4.6, 1.0], ['rock', -9.6, -5.2, 1.2], ['rock', 5.6, 0.0, 0.7], ['rock', 6.6, -4.2, 1.1], ['rock', 10.6, -0.4, 0.9], ['rock', -8.4, -1.0, 0.7], ['rock', 7.2, -6.4, 0.9],
      ['rock', 6.8, 5.6, 0.6], ['rock', 2.2, -9.6, 1.0], ['rock', -3.4, -9.0, 0.8], ['scree', -6.0, 2.6], ['scree', 6.8, -6.0], ['rock', -3.4, 6.4, 0.4], ['rock', 3.0, 6.8, 0.35],
      ['jar', 2.0, -0.4], ['woodpile', 5.4, -2.6], ['crate', 2.2, -2.8], ['stool', 2.35, 0.62],
    ],
    timed: [['up', [['caltrop', -2.8, 0.2, 4.3, 0]]], ['!up', [['caltrop', -6.2, 1.8, 4.0, 0.2, 'down']]],   // 守著：橫木擋在路上；被拆或被端：推倒在路邊
      ['crew', [['eyeflag', 1.2, -2.6]]], ['!crew', [['eyeflag', 1.4, -2.4, 'torn']]],   // 據點被端：旗扯下
      ['crew gang', [['caltrop', -1.8, -2.2, 3.6, 0.15]]], ['night crew', [['bonfire', 4.8, 1.0]]]],   // 搶地盤：多一道橫木；夜裡棚前一堆火
    streets: [[[-9.5, 9.0], [-6.6, 4.6], [-3.6, 1.6], [-1.6, -1.2], [0.6, -4.4], [2.6, -8.0], [4.0, -13]], [[2.6, -0.4], [3.6, 0.2], [4.8, 1.0]]].map((p, i) => [p[0], p[p.length - 1], i ? 0.5 : 0.62, p]),
    puddles: [],
    lights: [[4.8, 0.8, 1.0, 0xff7a2a, 1.6, 6, 1, 'luzhang_0']],
    smoke: [],
    spots: { luzhang: { at: [-2.8, 0.2], stand: [-2.4, 2.6], top: 2.0 } },
    hub: [-2.4, 2.6], routes: { luzhang: [[-2.4, 2.6], [-2.4, 2.6]] },
    reach: 1.3,
    // 頭目坐棚前；①兩個幫眾坐在橫木旁（一個削木頭、一個刀擱膝上）；②藥農在橫木前數銅錢；③坡上一個放哨的（分鏡寫趴著；趴的立牌從這個角度只剩一條線，先用蹲）。夜裡：火邊三人喝酒。搶地盤：多兩個拿刀的
    crowd: [[2.1, 0.6, 'sit:steward:0', '!night crew', 'boss', [2600, 2]], [-5.5, 0.95, 'squat:drunk:1', '!night crew', 'bar', [700, 2]], [-0.35, 0.95, 'sitlow:thugk', '!night crew', 'bar'],
      [-3.7, 1.05, 'back:farmerb', '!night crew !hiB', 'toll'], [-6.3, -3.4, 'squat:thug:1', '!night crew', 'watch'],
      [4.0, 1.0, 'sitlow:thug', 'night crew', 'fire', [1800, 2]], [5.6, 1.1, 'sitlow:drunk', 'night crew', 'fire', [1500, 2]], [4.8, 0.0, 'sit:steward:1', 'night crew', 'fire'],
      [-0.9, -0.9, 'stand:thugk', 'crew gang', 'gang'], [-4.5, -0.6, 'armsfold:thug', 'crew gang', 'gang']],
  };

  // ---------- 青霧藥林（qingwu）：北邊岩壁（鐵脈）、岩壁下濕林；溪從左上斜流到左下；溪西藥農棚與一排蓑衣（重心）；林間空地；東緣紅莖草；南邊一面緩坡（清心葉） ----------
  const QINGWU = {
    style: 'qingwu', pal: 'qingwu', ground: { x0: -24, z0: -22, w: 48, d: 38 },
    cam: { target: [-3.0, 0, 0.2], pitch: 42, fov: 26, width: 23, follow: 0.3 },
    grade: { gain: [0.96, 1.02, 1.0], sat: 0.95, fill: 1.1 },
    blds: {
      yj15_0: { x: -8.6, z: -1.0, w: 3.0, d: 2.0, h: 1.6, wall: 'wood', roof: ['thatch', 0.9, 0.35], tile: 'thatch', posts: 'wood', door: 'shop', wins: 1 },   // 藥農收草（敞開的櫃台）
      yj15_1: { x: -11.4, z: -2.8, w: 2.2, d: 1.7, h: 1.45, wall: 'mud', roof: ['thatch', 0.8, 0.3], tile: 'thatch', posts: 'wood', door: 'plain', wins: 1 },   // 借宿
    },
    rocks: [[-12, -9.6, 6, 3, 4.8], [-6, -10.0, 6, 3.4, 5.4], [0, -9.8, 5.6, 3, 5.0], [6, -10.0, 6, 3.4, 5.6], [12, -9.6, 6, 3, 4.6], [-16, -6.8, 3, 3, 3.2], [16, -6.6, 3, 3, 3.4],
      [3.4, -7.6, 2.4, 1.4, 2.0, 0, 0.12], [-3.6, -7.9, 2.0, 1.2, 1.7, 0, 0.12]],
    levels: [{ k: 'mound', at: [1.8, 7.4], rr: [7.2, 3.2], h: 1.4, top: 0.2 }],
    water: [{ pts: [[-0.4, -6.6], [-1.6, -4.4], [-3.4, -2.2], [-4.8, 0.4], [-6.2, 3.2], [-7.6, 6.2], [-9.0, 9.6], [-10.2, 14]], w: 1.1, depth: 0.5, bank: 0.8, flow: 0.5, col: ['#1c3430', '#2c4c46'] }],
    patches: [{ at: [8.6, 0.6], r: [2.8, 1.9], col: ['#5a1e1a', '#7a2a22', '#3e5a30'], k: 0.75 }, { at: [-1, -5.2], r: [7, 1.6], col: ['#2e4a2a', '#3e5e34', '#24382a'], k: 0.5 }, { at: [1.6, 7.6], r: [6.4, 2.8], col: ['#3e5a3e', '#56745a', '#2e4a32'], k: 0.55 }],
    forest: [
      { zones: [[-8, -6.0, 6, 1.6], [8, -6.0, 6, 1.6], [-13.5, -2.0, 3, 4.5], [13.5, -1.0, 3, 5], [14, 6, 3, 3]], n: 30, kinds: [['grove', 2.8, 3.8], ['tree', 2.6, 3.6]], size: [0.75, 1.35], gap: 1.5, sway: 0.012, seed: 41 },
      { zones: [[-2, -5.4, 8, 1.4], [10.5, 3.8, 2.4, 2.4], [-12, 3, 2.4, 3], [5, -3.2, 3, 1]], n: 40, kinds: [['fern', 1.1, 0.7]], size: [0.7, 1.3], gap: 0.6, sway: 0.05, tilt: 1, shadow: false, seed: 43 },
      { zones: [[1.6, 7.8, 6.4, 2.6]], n: 70, kinds: [['silverleaf', 0.8, 0.6]], size: [0.7, 1.2], gap: 0.45, sway: 0.12, tilt: 1, shadow: false, seed: 45 },   // 清心葉：風一吹整片翻銀
      { zones: [[8.6, 0.6, 2.4, 1.6]], n: 26, kinds: [['redgrass', 0.8, 0.4]], size: [0.7, 1.2], gap: 0.4, sway: 0.03, tilt: 1, shadow: false, seed: 47 },
      { zones: [[-5.2, 0.4, 1.6, 4], [-7.8, 6.6, 1.6, 3], [-2.6, -3.8, 1.2, 2]], n: 20, kinds: [['reed', 0.9, 1.35]], size: [0.7, 1.1], gap: 0.5, sway: 0.08, tilt: 0.8, shadow: false, seed: 49 },
    ],
    fog: [{ at: [-6, -4], w: 14, d: 5, y: 0.3, k: 0.85, drift: [0.02, 0.004], seed: 3 }, { at: [1, -2.6], w: 22, d: 3, y: 0.4, k: 0.7, drift: [-0.018, 0.002], seed: 15 }, { at: [8, -3.6], w: 12, d: 5, y: 0.3, k: 0.8, drift: [-0.015, 0.003], seed: 5 },
      { at: [0, -7.2], w: 26, d: 3, y: 0.55, k: 0.65, drift: [0.012, 0], seed: 7 }, { at: [-7.5, 6.5], w: 10, d: 5, y: 0.25, k: 0.75, drift: [0.018, -0.004], seed: 9 },
      { at: [1.6, 9.0], w: 15, d: 3.4, y: 1.5, k: 0.45, drift: [0.01, 0.002], seed: 11 }, { at: [12, 4.5], w: 7, d: 6, y: 0.3, k: 0.5, drift: [-0.012, 0.003], seed: 13 }],
    shafts: [{ at: [-3.4, -4.6], w: 1.0, h: 7.5, k: 0.2 }, { at: [3.8, -5.2], w: 0.8, h: 7, k: 0.18 }, { at: [9.4, -2.4], w: 1.1, h: 7.5, k: 0.2 }, { at: [-9.8, -3.6], w: 0.8, h: 7, k: 0.16 }],
    clear: [[0.2, -0.2, 1.8], [-9.9, 1.4, 1.6], [-7.4, 0.8, 1.4]],
    props: [
      ['rust', 1.4, -8.25, 1.4, 3.0, 1.0], ['rust', 3.4, -6.85, 0.9, 1.5, 0.3], ['rust', -1.2, -8.35, 0.8, 2.2, 1.4], ['rust', 6.4, -8.45, 0.7, 2.6, 1.2],
      ['capes', -9.9, 1.4], ['basket', -7.0, -0.1], ['basket', -10.8, 0.2], ['jar', -10.0, -0.1], ['steelyard', -7.4, 0.75], ['log', 4.0, 2.6, 0.3], ['stones', -5.1, 1.0, 0.5],
      ['fireflies', -5.6, 2.8], ['rock', -3.0, -6.6, 0.5], ['rock', 5.2, 4.2, 0.4], ['rock', -12.4, 6.0, 0.6], ['rock', 11.8, -4.4, 0.55],
    ],
    timed: [['plague', [['mugwort', -8.6, -0.02]]], ['night', [['hang', -7.7, 1.5, 0.45]]]],   // 時疫：棚門口掛艾草；夜裡棚下一盞燈
    streets: [[[0.4, 1.2], [-2.4, 0.9], [-5.0, 1.0], [-7.2, 1.4], [-9.2, 0.8]], [[0.4, 1.2], [3.6, 0.8], [6.4, 1.2]], [[0.4, 1.2], [0.8, 3.6], [1.2, 5.6]], [[0.4, 1.2], [1.6, -1.6], [2.4, -3.6]]].map((p) => [p[0], p[p.length - 1], 0.4, p]),
    puddles: [],
    lights: [[-8.2, 1.3, 0.2, 0xffb060, 1.1, 5, 1]],
    smoke: [[-11.2, 2.0, -3.0, 0.3]],
    spots: {
      qingwu: { at: [0.2, -0.2], stand: [0.2, -0.2], top: 1.6 }, yj11: { at: [8.6, 0.4], stand: [6.4, 1.2], top: 1.2 }, yj12: { at: [1.8, 7.4], stand: [1.2, 5.6], top: 1.0 },
      yj13: { at: [1.4, -6.0], stand: [2.4, -3.6], top: 2.6 }, yj15: { at: [-8.6, -1.0], stand: [-7.0, 1.9], top: 3.0 },
    },
    hub: [0.4, 1.0],
    routes: { qingwu: [[0.2, -0.2], [0.4, 0.8]], yj11: [[6.4, 1.2], [3.6, 0.8]], yj12: [[1.2, 5.6], [0.8, 3.6]], yj13: [[2.4, -3.6], [1.6, -1.6]], yj15: [[-7.0, 1.9], [-5.0, 1.0], [-2.4, 0.9]] },
    reach: 1.3,
    // 藥農（yj15_0）蹲在溪邊洗藥、老娘坐棚下編簍；①藥農彎腰採葉（背簍露一捆草）；②兩個藥農在棚前秤草、爭兩句；③溪對岸霧裡一隻狼的剪影。夜裡：一人守夜。勒索時：棚前兩個生面孔
    crowd: [[-6.95, 2.7, 'squat:farmer:1', '!night', 'wash', [800, 2]], [-9.5, -0.1, 'sitlow:crone', '!night', 'weave', [1600, 2]], [3.6, 6.0, 'squat:farmerb:0', '!night', 'pick', [1100, 2]],
      [-7.95, 0.7, 'point:farmer:1', '!night', 'weigh', [1200, 2]], [-6.85, 0.8, 'armsfold:farmer', '!night', 'weigh'], [-5.2, -4.9, 'beast:wolf:1', '!night', 'wolf'],
      [-8.2, 0.55, 'stand:farmer', 'night', 'watch'], [-6.4, -0.4, 'stand:thug', '!night extort', 'extort'], [-5.9, 0.3, 'armsfold:thugk', '!night extort', 'extort']],
  };

  // 只讀狀態：日夜、斷路幫（搶地盤、人手、被拆）、匪勢、勒索、時疫、季節
  function flags(S) {
    const G = window.SHL, R0 = S && S.world && S.world.region, DK = window.SHL_DARK, QQ = window.SHL_QQ, EV = window.SHL_EVT, t = S ? S.t : 0;
    const gx = DK && DK.X ? DK.X() : null, d = G && G.dayOf ? G.dayOf(t) : 0, wx = G && G.weatherAt ? G.weatherAt(t) : 'clear';
    const live = EV && EV.live ? EV.live() : [];
    return { night: !!(G && G.phaseOf && G.phaseOf(t) === 'night'), crew: !R0 || !(R0.crew < 1), B: (R0 && R0.B) || 0, gang: !!(gx && gx.gangUntil >= d), razed: !!(QQ && QQ.razed && S.world && QQ.razed()),
      herbQ: !!(QQ && QQ.herbQ && QQ.herbQ()), plague: live.some((e) => e.key === 'plague'), season: G && G.seasonOf ? G.seasonOf(t) : 0, rain: /rain|downpour/.test(wx) };
  }

  SD.AREA.chakou = CHAKOU; SD.AREA.luzhang = LUZHANG; SD.AREA.qingwu = QINGWU;
  // crowd／timed 的「何時」多幾個條件（js/stage3d_kit.js tagsOf）：crew 據點有人、gang 搶地盤、hiB 匪勢 ≥ 50、up 路障擋著、extort 藥農被勒索、plague 時疫；藥林秋天、下雨霧更濃（W.fogK）
  SD.TAGS = SD.TAGS || {};
  const common = (S, tag) => { const f = flags(S); if (f.crew) tag('crew'); if (f.gang) tag('gang'); if (f.B >= 50) tag('hiB'); return f; };
  SD.TAGS.chakou = (W, S, tag) => { common(S, tag); };
  SD.TAGS.luzhang = (W, S, tag) => { const f = common(S, tag); if (f.crew && !f.razed) tag('up'); };
  SD.TAGS.qingwu = (W, S, tag) => { const f = common(S, tag); if (f.herbQ) tag('extort'); if (f.plague) tag('plague'); W.fogK = f.season === 2 ? 1.45 : f.rain ? 1.2 : 1; };

  // ================== 互動物件（js/ui_local3d_hit.js）：每個小地點身邊的營地、柴、翻找處、採集點；objs＝畫了、對到按鈕的東西（有亮環） ==================
  SD.INTER.chakou = {
    chakou: { herb: [[3.8, -0.4], [4.6, 2.8]], track: [[-0.9, 4.0]], fire: [0.4, 1.0], wood: [2.9, 2.0], look: [-2.3, 1.8], track0: [-0.9, 4.0], follow: 0.3, spot: [-0.6, 0, 0.0, 1.4, 1.0, 1.6] },
    gd21: { fire: [2.0, -3.9], wood: [4.0, -5.3], look: [3.8, -7.4], track0: [4.8, -2.8], follow: 0.6,
      objs: [{ id: 'waystone', k: '岔路石', box: [-0.5, 0, -7.6, 0.9, 1.4, -6.8], to: 'site-ways', ring: [0.95, 0.7, 0, 0.1] }], spot: [-0.5, 0, -7.6, 0.9, 1.4, -6.8] },
    yj02: { fire: [-3.9, -1.1], wood: [-5.4, -2.6], look: [0.6, -3.1], track0: [-4.8, 0.9], follow: 0.5,
      objs: [{ id: 'shrinedoor', k: '岔口小祠', box: [-2.6, 0, -3.1, -1.4, 0.9, -2.3], to: 'bld-yj02_0', ring: [1.15, 0.75, 0, 0.05] }], spot: 'yj02_0' },
    heitan: { fire: [-3.6, 6.8], wood: [-7.6, 6.6], look: [-10.4, 4.9], track0: [-5.4, 8.2], follow: 0.6,
      objs: [{ id: 'stallcloth', k: '岔口黑攤', box: [-8.4, -0.9, 3.0, -6.0, 0.1, 4.3], to: 'bld-heitan_0', ring: [1.6, 1.05] }], spot: 'heitan_0' },
  };
  SD.INTER.luzhang = {
    luzhang: { fire: [0.3, 3.8], wood: [2.5, 2.4], look: [-5.2, 3.4], track0: [-6.8, 6.2], follow: 0.15,
      objs: [{ id: 'barrier', k: '路障（看路障）', box: [-5.0, 0, -0.1, -0.6, 1.2, 0.5], to: 'site-look', ring: [1.9, 0.7] }, { id: 'shedgate', k: '守路棚', box: [2.7, 0, -0.55, 4.5, 1.0, 0.0], to: 'bld-luzhang_0', ring: [1.0, 0.6] }] },
  };
  SD.INTER.qingwu = {
    qingwu: { herb: [[-2.4, 1.6], [3.0, -1.8], [-1.3, -2.5], [4.2, 1.7]], ore: [[3.7, -3.9]], track: [[-2.4, 4.2]], fire: [0.6, 2.3], wood: [2.9, 3.6], look: [-2.6, -0.5], track0: [-2.4, 4.2], follow: 0.3 },
    yj11: { herb: [[8.4, 0.8]], fire: [6.8, 3.4], wood: [9.8, 2.9], look: [4.8, -0.9], track0: [10.6, 4.4], follow: 0.6, spot: [7.4, 0, -0.2, 9.8, 0.8, 1.4] },
    yj12: { herb: [[2.9, 6.4]], fire: [-0.6, 4.4], wood: [5.2, 4.8], look: [-1.6, 6.6], track0: [5.4, 6.6], follow: 0.6, spot: [0.6, 0.6, 6.2, 3.0, 1.6, 7.8] },
    yj13: { ore: [[1.4, -5.4]], fire: [3.8, -1.6], wood: [5.0, -3.6], look: [0.0, -3.3], track0: [5.2, -5.4], follow: 0.6, spot: [0.4, 0, -7.0, 2.6, 2.2, -5.4] },
    yj15: { fire: [-8.6, 3.7], wood: [-10.8, 2.9], look: [-9.4, 5.6], track0: [-11.6, 4.6], follow: 0.6,
      objs: [{ id: 'herbshed', k: '藥農收草', box: [-9.3, 0, -0.25, -7.9, 1.0, 0.4], to: 'bld-yj15_0', ring: [1.0, 0.6] }, { id: 'lodge', k: '藥農借宿', box: [-12.0, 0, -2.2, -10.8, 1.0, -1.6], to: 'bld-yj15_1', ring: [0.8, 0.55] }], spot: 'yj15_0' },
  };
})();
