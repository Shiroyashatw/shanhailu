/* 《山海錄》DEV-ART3-m（H 包）立體場景——暗路四點：鹽驢棚 yanlupeng、藏鹽谷 cangyan、收牌攤 shoupai、軍牌路站 junpaizhan（分鏡 docs/design/scene-boards-huiyao-v0.1.md 7.1）。
 * 須在 js/stage3d_camp.js 之後載入；掛在 SHL_STAGE3D_DATA 的 AREA、STYLE、PAL、INTER、PROPS、TAGS。四處各是自己的一區（SHL_SITES.areaOf＝自己），野外畫面。
 * ・一套模板四種換法（tpl）：一條窄野路斜過畫面、一個小重心放在路邊（畫面正中），其他都是荒草、坡與亂石。
 *     鹽驢棚：路北一個長棚，五頭驢拴成一排（全灰窯原唯一可以排一排的東西），鹽頭坐在鹽袋堆上；趕驢的人蹲在水槽邊給驢餵水。
 *     藏鹽谷：兩坡夾的谷底，一堆蓋著草的鹽袋（草沒蓋好露出麻袋角）；坡上一人放哨。看起來「沒什麼」。
 *     收牌攤：路邊一張矮桌蓋著帆布，掀起的一角露出一串串軍牌；收牌的坐在攤後，一個破曉兵模樣的人低頭翻軍牌。
 *     軍牌路站：路邊一塊大石，石下壓著一塊刻了記號的木牌。沒有人。看起來「沒什麼」。
 * ・可互動：鹽驢棚、收牌攤的入口（建築點擊框，棚前／攤前一圈亮環）；四處都有營地、柴、翻找處（SD.INTER）；埋伏（black-ambush）照舊在行動清單。
 * ・夜裡：鹽驢棚一盞馬燈、收牌攤一盞遮光小燈；藏鹽谷、軍牌路站全黑。
 * ・出事時（只讀）：被揭發之後（S.black.exposeUntil，跟後巷同一個狀態）收牌攤只剩一張翻倒的桌、收牌的不在。緝私時鹽驢棚空著：讀不到「正在緝私」的狀態，沒做。
 * ・這四處只在自己的畫面裡畫，不在別的地點的場景裡露出來（解鎖前到不了）。 */
'use strict';

(function () {
  const SD = window.SHL_STAGE3D_DATA, L3 = window.SHL_LOCAL3D, X = L3 && L3._x;
  if (!SD || !SD.STYLE || !X || !SD.PROPS) return;
  const ART = SD.art, SS = window.SHL_STAND, P = SD.PROPS;
  const RGB = (a) => a.map((s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]);
  const IDS = ['yanlupeng', 'cangyan', 'shoupai', 'junpaizhan'];

  // ================== 色盤與風格：私鹽道照野徑藥林（青綠的荒草地），軍牌路照獸徑裂口（灰） ==================
  SD.PAL.anlu_yan = Object.assign({}, SD.PAL.poxiao || SD.PAL.duyin, {
    id: 'anlu_yan', main: '#6a7a52', sub: '#2e3424', accent: '#5a3a24', bounce: '#5a6a3e',
    earth: RGB(['#3e4a2c', '#4a5634', '#55613a', '#606c42', '#6c784a']), wild: RGB(['#34402a', '#3e4a30', '#485436', '#525e3c']),
    road: RGB(['#6e6448', '#7a6e50', '#867a58', '#928460']), grass: ['#4a5a30', '#66783e', '#84964e'], puddle: ['#26302a', '#323e36', '#6a7a6e'], lantern: '#b0602a',
  });
  SD.PAL.anlu_jun = Object.assign({}, SD.PAL.shigu || SD.PAL.duyin, {
    id: 'anlu_jun', main: '#8a8682', sub: '#2a2826', accent: '#6a3a2a', bounce: '#5a5652',
    earth: RGB(['#3a3836', '#44413e', '#4e4a46', '#58534e', '#625c56']), wild: RGB(['#302e2c', '#3a3734', '#44403c', '#4e4944']),
    road: RGB(['#5e5a54', '#6a655e', '#767068', '#827b72']), grass: ['#4a4840', '#5e5a4e', '#74705e'], puddle: ['#1e1e1e', '#2a2a2a', '#5e5e5e'], lantern: '#a87a3a',
  });
  const style = (o) => Object.assign({ wallMap: {}, walls: { wood: 1 }, roofMap: {}, roofs: { shed: 1 }, tileMap: {}, tiles: { plank: 1 }, postMap: {}, plinth: 'stone', ground: 'sand', propMap: {}, flora: ['tuft'], tall: 1 }, o);
  SD.STYLE.anlu_yan = style({ name: '私鹽道', pal: 'anlu_yan', props: ['longshed', 'donkey', 'saltbags', 'trough'], backdrop: 'steppe',
    light: { tint: 0xfff0c8, tintK: 0.15, sky: 0xc8d0b0, skyK: 0.25, fog: 0.9, fogC: 0xb8c0a0, mist: 0.1, contrast: 1.1, sat: 0.9, gain: [1.0, 1.02, 0.94], ao: 1.2, bloom: 0.9 },
    density: '空：一條野路斜過，路邊一個小重心，其他是荒草與坡', landmarks: ['拴成一排的鹽驢（只在鹽驢棚）', '蓋著草的鹽袋堆（藏鹽谷）'] });
  SD.STYLE.anlu_jun = style({ name: '軍牌路', pal: 'anlu_jun', props: ['tarpstall', 'stoneslip'], backdrop: 'steppe',
    light: { tint: 0xe8e0d8, tintK: 0.2, sky: 0xb0b0b0, skyK: 0.35, fog: 0.82, fogC: 0x9a9894, mist: 0.14, contrast: 1.15, sat: 0.72, gain: [1.0, 0.99, 0.98], ao: 1.25, bloom: 0.85, sun: 0.9 },
    density: '空而灰：路邊一張蓋帆布的攤、或一塊大石；遠處是獸徑的灰', landmarks: ['帆布下的軍牌（收牌攤）', '石下壓著的木牌（軍牌路站）'] });

  // ================== 這裡才有的擺件 ==================
  const cv = (() => { const C = {}; return (key, w, h, draw) => C[key] || (C[key] = (() => { const c = ART.cnv(w, h); draw(c.getContext('2d')); return c; })()); })();
  // 長棚：[種, x, z, 長, 深]（一排木柱、一坡板頂、棚下一根拴驢的橫木）
  P.longshed = (k, p) => {
    const [, , , L, d] = p, T = k.T;
    [-L / 2, -L / 6, L / 6, L / 2].forEach((x) => { k.blk(k.G, 0.14, 2.0, 0.14, x, 1.0, d / 2, k.wood); k.blk(k.G, 0.14, 2.4, 0.14, x, 1.2, -d / 2, k.wood); });
    const r = k.mesh(k.roofGeo('shed', L + 0.2, d, 0.5, 0.25), [k.phong({ map: k.tx(ART.roofTex('plank', k.pal, Math.round((L + 0.7) * 16), 24, 5)), side: T.DoubleSide }), k.dark]); r.position.y = 2.0; k.G.add(r);
    k.blk(k.G, L + 0.4, 0.08, 0.08, 0, 0.95, d / 2 + 0.9, k.wood); [-L / 2 - 0.2, 0, L / 2 + 0.2].forEach((x) => k.blk(k.G, 0.1, 1.0, 0.1, x, 0.5, d / 2 + 0.9, k.wood));   // 棚前拴驢的橫木（驢拴在棚簷下的前沿）
    k.blk(k.G, L - 0.3, 0.3, 0.32, 0, 0.15, -d / 2 + 0.3, k.matC('feedbox', () => k.phong({ map: k.rep('timber') })));   // 草料槽
  };
  // 水槽：[種, x, z, 轉向]
  P.trough = (k, p) => {
    const G = new k.T.Group(); G.rotation.y = p[3] || 0; k.G.add(G);
    k.blk(G, 1.1, 0.34, 0.42, 0, 0.17, 0, k.wood); const w = k.mesh(new k.T.PlaneGeometry(1.0, 0.32), k.matC('tw', () => k.phong({ color: 0x2a3a40, specular: 0x8899aa, shininess: 60 })), false); w.rotation.x = -Math.PI / 2; w.position.y = 0.33; G.add(w);
    const b = k.mesh(new k.T.CylinderGeometry(0.15, 0.12, 0.26, 7), k.wood); b.position.set(0.75, 0.13, 0.2); G.add(b);   // 水桶
  };
  // 石下壓著的木牌：[種, x, z, 石的大小]（一塊扁圓的大石，底下伸出一塊刻了記號的木牌，牌邊兩顆小石子）
  const tagTex = () => cv('slipTag', 12, 6, (g) => { g.fillStyle = '#b08a52'; g.fillRect(0, 0, 12, 6); g.fillStyle = '#7a5a36'; g.fillRect(0, 5, 12, 1); g.fillRect(11, 0, 1, 6);
    g.fillStyle = '#2a1a10'; [[2, 1], [3, 2], [2, 3], [6, 1], [6, 2], [6, 3], [5, 2], [7, 2], [9, 1], [9, 3], [10, 2]].forEach(([x, y]) => g.fillRect(x, y, 1, 1)); });
  P.stoneslip = (k, p) => {
    const T = k.T, s = p[3] || 1.1, st = k.matC('slipstone', () => k.phong({ map: k.rep('stone'), flatShading: true }));
    const m = k.mesh(new T.DodecahedronGeometry(s, 1), st); m.scale.set(1.25, 0.62, 0.95); m.position.y = s * 0.5; m.rotation.y = 0.4; k.G.add(m);
    const tg = k.mesh(k.boxU(1.3, 0.07, 0.62), [k.wood, k.wood, k.phong({ map: k.tx(tagTex()) }), k.wood, k.wood, k.wood]); tg.position.set(s * 0.35, 0.06, s * 0.82); tg.rotation.y = -0.2; k.G.add(tg);
    [[s * 1.05, s * 0.35, 0.12], [s * 0.1, s * 1.0, 0.1]].forEach(([a, b, r]) => { const q = k.mesh(new T.DodecahedronGeometry(r, 0), st); q.position.set(a, r * 0.5, b); k.G.add(q); });
  };
  // 翻倒的攤：[種, x, z]（矮桌側翻、帆布攤在地上、軍牌散一地）
  P.stallflip = (k) => {
    const T = k.T, G = new T.Group(); G.rotation.set(0, 0.3, Math.PI / 2 - 0.1); G.position.set(0.2, 0.62, 0); k.G.add(G);
    k.blk(G, 1.3, 0.06, 0.7, 0, 0, 0, k.wood); [[-0.58, -0.28], [0.58, -0.28], [-0.58, 0.28], [0.58, 0.28]].forEach(([a, b]) => k.blk(G, 0.06, 0.56, 0.06, a, -0.28, b, k.wood));
    const c = k.mesh(new T.PlaneGeometry(1.4, 1.0), k.matC('tarp:', () => k.phong({ color: new T.Color('#7a7262'), side: T.DoubleSide })), false); c.rotation.set(-Math.PI / 2, 0, 0.4); c.position.set(-0.7, 0.02, 0.4); k.G.add(c);
    const im = k.matC('tagiron', () => k.phong({ color: 0x9a9890, specular: 0x666666, shininess: 40 })), r = ART.rng(5);
    for (let i = 0; i < 9; i++) k.blk(k.G, 0.06, 0.012, 0.08, -0.4 + r() * 1.4, 0.01, -0.3 + r() * 1.1, im, false).rotation.y = r() * 3;
  };

  // ================== 擺設表：一套模板，四種換法 ==================
  // 路：從左下斜往右上；主角站左前；重心（focus）在畫面正中；坡（levels）在兩側
  function tpl(o) {
    return Object.assign({
      ground: { x0: -18, z0: -14, w: 36, d: 26 }, cam: { target: [0, 0, -1.2], pitch: 42, fov: 26, width: 19, follow: 0.18 },
      grade: { gain: [1, 1, 1], sat: 1 }, blds: {}, fence: [], puddles: [], smoke: [], lights: [],
      streets: [[[-18, 8], [-3.6, 2.6], 0.7], [[-3.6, 2.6], [5.0, -1.6], 0.65], [[5.0, -1.6], [18, -6.4], 0.6]],
      bounds: [-6.0, -2.0, 6.0, 4.0], hub: [-3.0, 3.0], walkCap: 0,
    }, o);
  }
  const wild = (seed, n, x0, x1, z0, z1, avoid) => { const r = ART.rng(seed), out = []; for (let i = 0; out.length < n && i < n * 6; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (avoid && avoid(x, z)) continue; out.push(i % 4 === 0 ? ['rock', x, z, 0.25 + r() * 0.35] : ['tuft', x, z]); } return out; };
  const offRoad = (x, z) => Math.abs(z - (2.6 - (x + 3.6) * 0.49)) < 1.4 || (x > -7 && x < 7 && z > -3.5 && z < 5.5);
  const spot = (id, st) => ({ spots: { [id]: { at: st, stand: st } }, routes: { [id]: [st, st] } });
  const YAN = 'anlu_yan', JUN = 'anlu_jun';

  // 鹽驢棚：長棚在路北，五頭驢拴成一排；鹽頭坐鹽袋堆上；水槽與趕驢人在棚的右前
  SD.AREA.yanlupeng = tpl(Object.assign(spot('yanlupeng', [-3.2, 3.1]), {
    style: YAN, pal: YAN,
    marks: { yanlupeng_0: [-3.4, 0, -3.8, 3.4, 2.5, -0.4] },
    props: [['longshed', 0, -2.8, 6.4, 2.0], ['saltbags', 4.7, -0.9, 10, 0, 0.2], ['saltbags', 5.6, -2.2, 5, 0, -0.3], ['trough', 2.3, 0.75, 0.1], ['barrel', -3.8, -0.4], ['crate', -4.4, -0.1, 0.5],
      ['hang', 3.3, 1.9, -0.75], ['tree', -8.6, -4.6], ['tree', 9.4, -5.6], ['deadtree', 7.6, 2.8]].concat(wild(31, 22, -16, 16, -10, 10, offRoad)),
    crowd: [
      // 五頭驢拴在棚下的橫木上（大小、前後稍微錯開；兩頭朝另一邊）
      [-2.6, -0.75, 'beast:donkey:0'], [-1.25, -0.9, 'beast:donkey:1'], [0.1, -0.75, 'beast:donkey:0'], [1.45, -0.9, 'beast:donkey:0'], [2.8, -0.8, 'beast:donkey:1'],
      [4.7, -0.75, 'sit:hatman:0', '', 'salt', [900, 2], 0.62],          // ② 鹽頭坐在鹽袋上數過路的人
      [3.0, 1.15, 'squat:man:1', '!night', 'water', [800, 2]],          // ① 趕驢的人蹲在水槽邊給驢餵水（打水）
      [1.8, 1.35, 'beast:donkey:1', '!night', 'water'],                  // 牽出來喝水的那一頭
      [-5.0, 0.5, 'carry:man:0', 'day|dusk', 'load'],                   // ③ 一個人扛著鹽袋往驢背上放
    ],
    lights: [[3.3, 1.6, -0.75, 0xffb060, 1.2, 5, 1]],
    smoke: [],
  }));
  SD.INTER.yanlupeng = { yanlupeng: { fire: [-1.0, 3.6], wood: [-5.6, 3.0], look: [-4.6, 5.2], track0: [0.8, 4.8], blds: [[-3.2, 0, -3.6, 3.4, 2.6, -0.6]], ring: [-0.6, 0.4, 1.4, 0.8] } };

  // 藏鹽谷：左右兩道坡（平台），谷底正中一堆蓋了草的鹽袋；右坡上一人放哨
  SD.AREA.cangyan = tpl(Object.assign(spot('cangyan', [-3.0, 3.3]), {
    style: YAN, pal: YAN,
    props: [['saltbags', 0.4, -1.1, 9, 1, 0.15], ['rock', -1.6, -1.8, 0.45], ['rock', 2.2, -1.9, 0.35], ['tuft', 1.6, -0.3], ['tuft', -0.8, -0.2],
      ['rock', -6.8, -1.4, 0.8], ['rock', -7.6, 0.4, 0.6], ['rock', 7.6, -1.2, 0.7], ['rock', 8.0, 0.6, 0.9], ['scree', -8.0, -4.0], ['scree', -10.6, -1.0], ['scree', -5.6, -6.6], ['scree', 9.0, -4.6], ['scree', 11.4, -1.6], ['scree', 6.4, -6.8], ['rock', 6.2, -3.3, 0.6], ['tree', -12.0, -7.5], ['tree', 12.6, -8.6], ['deadtree', 10.6, -1.2]]
      .concat(wild(37, 24, -16, 16, -10, 10, (x, z) => offRoad(x, z) || (Math.abs(x) < 3 && z < 1))),
    crowd: [[6.3, -2.6, 'armsfold:hatman:1', '!night', 'watch', null, 0.55], [7.2, -3.0, 'side:hatman:1', '!night', 'watch', null, 0.4]],   // ③ 坡上有人放哨（一個抱臂、一個望著路）
  }));
  SD.INTER.cangyan = { cangyan: { fire: [-1.2, 3.8], wood: [-5.4, 3.2], look: [-4.4, 5.4], track0: [1.0, 4.8] } };

  // 收牌攤：路邊一張蓋帆布的矮桌（掀起一角露出軍牌串）；收牌的坐在攤後、破曉兵模樣的人在攤前低頭翻
  SD.AREA.shoupai = tpl(Object.assign(spot('shoupai', [-3.3, 3.2]), {
    style: JUN, pal: JUN,
    marks: { shoupai_0: [-0.9, 0, -1.9, 1.5, 1.6, -0.2] },
    props: [['stool', 0.6, -1.9], ['crate', -1.3, -2.0, 0.45], ['deadtree', -7.0, -3.4], ['deadtree', 8.2, -6.0], ['scree', 9.6, 1.6], ['bonepile', -6.4, 4.8]]
      .concat(wild(41, 20, -16, 16, -10, 10, offRoad)),
    timed: [['!expose', [['tarpstall', 0.3, -1.0, 0.05, 0.7, 'tags', '#8a7e66', 1.35], ['slamp', -0.3, -0.9, 0.62, '#e0a840'], ['tagpole', -1.6, -1.7]]], ['expose', [['stallflip', 0.3, -1.0]]]],
    crowd: [[0.4, -2.0, 'sit:clerk:0', '!expose', 'stall', [1300, 2]]],
    figs: [[1.15, 0.05, 'dawn', 'reach', 1, '!expose !night', [1100, 2]]],   // ② 破曉兵模樣的人在攤前低著頭翻軍牌（換色用 C 包的破曉兵）
    lights: [[0.3, 0.9, -0.5, 0xffc070, 1.5, 4.2, 0]],
  }));
  SD.INTER.shoupai = { shoupai: { fire: [-1.4, 3.9], wood: [-5.8, 3.0], look: [-4.6, 5.4], track0: [1.4, 4.4], blds: [[-0.9, 0, -1.9, 1.5, 1.6, -0.2]], ring: [0.3, 0.2, 1.0, 0.7] } };
  SD.TAGS.shoupai = (W, S, tag) => { const TM = window.SHL_TIME; try { if (S.black && TM && S.black.exposeUntil >= TM.wdayOf(S.t)) tag('expose'); } catch (e) { /* 只影響畫面 */ } };

  // 軍牌路站：路邊一塊大石，石下壓著一塊木牌；沒有人
  SD.AREA.junpaizhan = tpl(Object.assign(spot('junpaizhan', [-3.1, 3.2]), {
    style: JUN, pal: JUN,
    props: [['stoneslip', 0.4, -1.0, 1.05], ['tuft', -0.9, -0.4], ['tuft', 1.9, -0.2], ['rock', 2.4, -1.8, 0.25], ['deadtree', -7.4, -4.0], ['deadtree', 9.0, -3.0], ['scree', -10.0, 3.4], ['bonepile', 8.4, 4.2]]
      .concat(wild(43, 22, -16, 16, -10, 10, offRoad)),
  }));
  SD.INTER.junpaizhan = { junpaizhan: { fire: [-1.2, 3.9], wood: [-5.6, 3.0], look: [-4.6, 5.4], track0: [1.2, 4.6] } };

  // ================== 換了色的背景人（A.figs：[x, z, 換色, 姿勢, 翻面, 何時, [每幀毫秒, 幀數]]；換色照 C 包的 SD.CAMP.fig） ==================
  X.onBuild.push((W) => {
    if (IDS.indexOf(W.a) < 0 || !SD.CAMP) return;
    W.dkFigs = (W.A.figs || []).map((f) => { const m = X.newFig(W); m.position.set(f[0], X.hAt(W, f[0], f[1]), f[1]); m.userData = { o3ov: 1, f }; return m; });
    W.decor = (W.decor || []).concat(W.dkFigs);   // 腳下的淡影（shade 照 decor 畫；這幾個人的開關在下面）
  });
  const figTex = (f, ms) => X.tx(SD.CAMP.fig(f[2], 0, f[6] ? Math.floor(ms / f[6][0]) % f[6][1] : 0, f[3], f[4]));
  function setTex(m, t) { const mt = m.material; if (mt.map !== t) { mt.map = t; mt.emissiveMap = t; mt.emissive.setHex(0xffffff); mt.needsUpdate = true; } }
  let lastF = 0;
  X.onFrame.push((now) => { const C = X.cur(); if (!C || !C.W.dkFigs || now - lastF < 100) return false; lastF = now; C.W.dkFigs.forEach((m) => { if (m.visible && m.userData.f[6]) setTex(m, figTex(m.userData.f, now)); }); return false; });

  // ================== 入口的亮環（鹽驢棚的棚前、收牌攤的攤前）：互動層的建築框沒有亮環，這裡補一圈（W.hit.extra） ==================
  function onLayout(C) {
    const W = C.W; if (IDS.indexOf(W.a) < 0 || !W.hit || C.C.dyn) return;
    if (W.dkFigs && X.when && X.tagsOf) { const t = X.tagsOf(W, C.S); W.dkFigs.forEach((m) => { m.visible = X.when(m.userData.f[5], t); setTex(m, figTex(m.userData.f, 0)); m.material.emissiveIntensity = W.phase === 'night' ? 0.34 : 0; }); }
    const I = SD.INTER[W.a][C.S.loc] || {}, el = C.el;
    if (!I.ring || !el.querySelector('.bld')) return;
    const T = X.T(); let o = W.hit.door;
    if (!o) { const g = new T.Group(); g.position.set(I.ring[0], 0, I.ring[1]); W.scene.add(g); o = W.hit.door = { g, ring: { visible: true, rx: I.ring[2], rz: I.ring[3], cx: 0, cz: 0 } }; }
    (W.hit.extra = W.hit.extra || []).push(o);
  }
  X.onLayout.splice(1, 0, onLayout);   // 出口（[0]）把 W.hit.extra 清空之後、互動層排亮環之前
  SD.DARK = { IDS, FOCUS: { yanlupeng: [0.1, -0.8, 1.0], cangyan: [0.4, -1.1, 0.8], shoupai: [0.3, -1.0, 0.9], junpaizhan: [0.4, -1.0, 0.8] } };   // 重心（測試量它在畫面中央三分之一）：x, z, 高
})();
