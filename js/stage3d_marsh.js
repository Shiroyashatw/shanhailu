/* 《山海錄》DEV-ART3-o（F 包）立體場景——沼澤類：腐骨沼（fuzhao，兩張：甲・北岸與水寨 fuzhao、乙・沼心與西岸 fuzhaob）、沉淵祭窟的外景（jiku）。
 * 須在 js/stage3d_wild.js 之後、js/ui_local3d.js 之前載入（換色要趕在 js/stage3d_kit.js 拿走 SHL_STAND.person 之前包上）；掛在 SHL_STAGE3D_DATA 的 PAL、STYLE、AREA、INTER、PROPS、TAGS、DISTRICT、DUNGATE。
 * 分鏡：docs/design/scene-boards-huiyao-v0.1.md 6.1、6.2；定案：腐骨沼分兩張、地城門口有外景。
 * ・同一個區分幾張（第一個樣板）：SD.DISTRICT.fuzhao 寫 sheets: true——parts 的鍵是那一張的門口小地點（甲＝標竿 fz07、乙＝骨層 fz02），area＝那一張的擺設表；
 *   哪個小地點畫在哪一張照擺設表的 spots。出口（兩根並排、白布條特別長的標竿）的 act＝門口小地點的 spot-* 按鈕；links＝別的按鈕會把人帶到哪個小地點（渡口的船）。
 *   點另一張裡的小地點：js/ui_local3d_exit.js 先在這一張走到出口、換張、再沿路走到那裡；結算就是那顆按鈕（區內走動的時間、不擲路上事件照舊）。
 * ・地城外景（第一個）：SD.DUNGATE.jiku＝'jiku'（擺設表）。到了門口、還沒進去時（js/ui_local3d.js cfgOf）畫這張；洞口＝原本的「進入」鈕（dun-enter），翻找處＝探查。
 *   門口沒有營地與柴的按鈕（地城門口的規則沒有），分鏡寫的營地、柴畫成背景、不可點。
 * ・沼水面、棧道是通用地形（js/stage3d_terrain.js 的 water kind:'marsh'、decks）；這裡只寫擺設。
 * ・新擺件（只有這裡用；名字都帶 m_ 字頭，SD.PROPS 是全場景共用的一張表）：['m_stilthouse', x, z, 寬, 深, 高, 亮?] 高腳屋｜['m_pole', x, z, 高, 斜] 插白布條的標竿｜['m_polegate', x, z] 兩張之間的出口（兩根並排、長布條、竿頂一盞燈）｜
 *   ['m_vinetree', x, z, 高] 毒藤纏枯樹｜['m_leeches', x, z] 淺灘裡一團團暗紅｜['m_punt', x, z, 轉向, {poler 撐篙的人, net 網, lamp 燈, path 沿哪幾點來回, sp 速度, squat 船頭蹲著的人}] 平底船｜
 *   ['m_net', x, z, 轉向] 攤在棧道上的網｜['m_bonebed', x, z] 一層一層的骨層｜['m_jarisle', x, z] 瓦罐小島與草棚（隱：知道了才擺）｜['m_cavemouth', x, z] 祭窟的洞口與往下的石階、水氣｜
 *   ['m_brazier', x, z, 熄?] 火盆台｜['m_newaltar', x, z, 倒?] 新木供桌｜['m_crackbanner', x, z, 高] 裂紋布幡｜['m_hangbags', x, z] 樹上掛的小布包｜['m_heron', x, z] 遠處飛起的鷺鷥｜['m_sunk', x, z, 幾個] 鬧屍時水裡半沉的影子。
 * ・人物換色（SHL_STAND.person 的換色多五種）：marsh 沼民（灰綠短打、包頭）｜cult 拜裂教信徒（暗赭）｜witch 巫祝（黑衣紅邊、白髮）｜ferry 撐篙人（斗笠、黑）｜gumu 沼蠱師（墨綠）。
 * ・狀態（只讀、只影響畫面；SD.TAGS）：plague 時疫（水寨掛艾草、少人）、corpse 鬧屍（水裡多幾個半沉的影子）、gucao 知道沼蠱草棚了、ferry 知道渡口了、
 *   cleared 祭窟清掉了（火盆熄一盆、供桌倒）、rite 拜裂教擾祭（信徒多一倍）、fog 起霧（霧帶加濃）。揭發發丘門後渡口沒船：資料沒有這個狀態，沒做。
 * ・隱藏地點：沼蠱草棚（gucao）一開始就擺（DEV-WILD-b）；無名古塚（guzhong）在這兩張都不畫、不指方向。 */
'use strict';

(function () {
  const SD = window.SHL_STAGE3D_DATA; if (!SD || !SD.STYLE || !SD.TERRAIN) return;
  const ART = SD.art, P = (a) => a.map((s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]);
  const R = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

  // ================== 色盤：死的、黑的、灰白的（跟藥林活的濕綠分開） ==================
  const base = SD.PAL.qingwu || SD.PAL.huiyao;
  SD.PAL.fuzhao = Object.assign({}, base, {
    id: 'fuzhao', main: '#3a3a32', sub: '#2a2018', accent: '#d8d4c4', bounce: '#4a4a40',
    earth: P(['#24221c', '#2c2a22', '#34312a', '#3e3a32', '#48443a']), wild: P(['#201e1a', '#28261f', '#302d26', '#38342c']),
    road: P(['#3e3a30', '#484236', '#524c3e', '#5c5646']), grass: ['#3a3e2c', '#4a4c36', '#5e5c44'],
    rock: ['#1c1e1c', '#262826', '#303230', '#3a3c38', '#46483f', '#545650'], stone: ['#3a3c36', '#46483f', '#52544a', '#5e6054'],
    leaf: ['#1c201a', '#262a22', '#30342a', '#3c4032', '#4a4e3c'], thatch: ['#3a3424', '#4a422c', '#5a5034', '#6a5e3e', '#7a6c48'],
    wood: ['#2a2018', '#3a2e22', '#4a3c2c', '#5a4a36'], dry: ['#4a4430', '#5a5238', '#6a6044', '#7a6e50'], bush: ['#22261e', '#2c3026', '#383c30', '#46483a'],
    dark: ['#121412', '#1a1d1a', '#242824', '#303630', '#4a5a4a'],
  });
  SD.PAL.jiku = Object.assign({}, SD.PAL.fuzhao, {
    id: 'jiku', main: '#1e221e', accent: '#e86a2a', bounce: '#3a2a1e',
    earth: P(['#1e221e', '#262a24', '#2e322a', '#363a30', '#3e4436']), wild: P(['#1a1e1a', '#222620', '#2a2e26', '#32362c']),
    road: P(['#3a3a32', '#44443a', '#4e4e42', '#58584a']),
  });

  // ================== 遠景 ==================
  const BD = {
    marshfar: [['#8a8e86', 0.5, 14], ['#70746c', 0.62, 9], ['#5a5e56', 0.74, 5]],   // 腐骨沼：霧裡低低的遠山（北邊是祭窟的山壁）
    cliff: [['#3a3e3a', 0.18, 30], ['#2a2e2a', 0.34, 26], ['#1e221e', 0.5, 18]],   // 祭窟：山壁往上疊到頂
  };
  const bd0 = ART.backdropTex;
  ART.backdropTex = function (kind, w, h) {
    const L = BD[kind]; if (!L) return bd0(kind, w, h);
    const c = ART.cnv(w, h), g = c.getContext('2d'), r = ART.rng(kind.length * 37);
    L.forEach(([col, b, amp], j) => { const ph = r() * 10; for (let x = 0; x < w; x++) { const y = h * b - amp * (0.5 + 0.5 * Math.sin(x / (40 + j * 23) + ph)) - amp * 0.35 * Math.sin(x / (11 + j * 5) + ph * 2); R(g, x, y, 1, h - y, col); } });
    return c;
  };

  // ================== 風格表 ==================
  const LT = { tint: 0xd0d4c4, tintK: 0.4, sky: 0x8a948a, skyK: 0.5, fog: 0.95, fogC: 0xb4b8ac, mist: 0.18, contrast: 1.04, sat: 0.55, gain: [0.97, 1.0, 0.95], ao: 1.25, bloom: 1.05 };
  const ST0 = { pal: 'fuzhao', wallMap: { stone: 'wood', plaster: 'wood' }, walls: { wood: 1 }, roofMap: {}, roofs: { thatch: 1 }, tileMap: { tile: 'thatch' }, tiles: { thatch: 1 }, postMap: {}, plinth: 'stone', ground: 'wild', propMap: {}, tall: 1, backdrop: 'marshfar', light: LT };
  SD.STYLE.fuzhao = Object.assign({}, ST0, { name: '腐骨沼・北岸與水寨', flora: ['reed', 'deadtree', 'shrub'], props: ['m_stilthouse', 'm_pole', 'm_vinetree', 'm_leeches', 'm_punt'],
    density: '空：北岸一道土堤、右邊一座高腳的水寨；其餘全是黑水，只有一排插白布條的竿子往南插進霧裡',
    landmarks: ['水寨的高腳屋（唯一有暖光）', '一排標竿與白布條', '北岸枯樹上的毒藤', '淺灘裡一團團暗紅'] });
  SD.STYLE.fuzhaob = Object.assign({}, ST0, { name: '腐骨沼・沼心與西岸', flora: ['reed', 'deadtree'], props: ['m_bonebed', 'm_pole', 'm_punt', 'm_jarisle'],
    density: '空：標竿路從北邊的霧裡出來，盡頭一小塊乾地；中間淺水裡一層一層的白骨，左邊蘆葦裡泊著船',
    landmarks: ['一層一層的骨層（重心）', '西岸蘆葦與平底船', '標竿路'] });
  SD.STYLE.jiku = Object.assign({}, ST0, { name: '沉淵祭窟・外景', pal: 'jiku', flora: ['fern', 'deadtree'], props: ['m_cavemouth', 'm_brazier', 'm_newaltar', 'm_crackbanner', 'm_hangbags'], backdrop: 'cliff',
    light: Object.assign({}, LT, { tint: 0xc8d0c4, tintK: 0.45, fog: 0.6, mist: 0.3, contrast: 1.12, sat: 0.62, ao: 1.4, bloom: 1.2 }),
    density: '窄：黑山壁占滿上半，正中一道往下裂開的口；洞口前一張新木供桌、三盆炭火排成弧；一條小徑從沼那頭上來',
    landmarks: ['往下裂開的洞口與沒入水氣的石階（重心）', '三盆一直燒著的炭火', '新木供桌', '裂紋布幡'] });

  // ================== 人物換色（包住 SHL_STAND.person；照 icons_stand.js 的衣色逐格換） ==================
  const SS = window.SHL_STAND;
  const key = (d, i) => '#' + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
  function recolor(src, map) {
    const c = ART.cnv(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0);
    const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const v = map[key(d, i)]; if (v) { d[i] = parseInt(v.slice(1, 3), 16); d[i + 1] = parseInt(v.slice(3, 5), 16); d[i + 2] = parseInt(v.slice(5, 7), 16); } }
    g.putImageData(im, 0, 0); return c;
  }
  const MV = {
    marsh: ['man', { '#4b4640': '#262c24', '#736d64': '#3a4236', '#9c958a': '#56604c' }, 'wrap'],
    cult: ['man', { '#4b4640': '#2e1614', '#736d64': '#4e201a', '#9c958a': '#6e3426' }, 'wrap'],
    witch: ['crone', { '#2b2723': '#121010', '#4b4640': '#1e1a18', '#736d64': '#7a2418' }],
    ferry: ['hatman', { '#40291a': '#181a18', '#75502f': '#262a26', '#a57a4a': '#3e443e' }, 'hat'],
    gumu: ['man', { '#4b4640': '#16201a', '#736d64': '#243428', '#9c958a': '#3a5240' }, 'wrap'],
  };
  const PC = {};
  if (SS && SS.person && !SS.person._o) {
    const p0 = SS.person;
    SS.person = function (name, v, fr, flip, head) {
      const M = MV[v]; if (!M) return p0(name, v, fr, flip, head);
      const ck = [name, v, fr, flip, head].join(':'); return PC[ck] || (PC[ck] = recolor(p0(name, M[0], fr, flip, head || M[2]), M[1]));
    };
    SS.person._o = 1;
    if (SS.PERSON) SS.PERSON.vars = SS.PERSON.vars.concat(Object.keys(MV));
  }

  // ================== 擺件 ==================
  SD.PROPS = SD.PROPS || {};
  const PR = {};
  const glowM = (c, col, k) => { const m = c.phong({ color: col, emissive: new c.T.Color(col), emissiveIntensity: k === undefined ? 0.9 : k }); return m; };
  // 布條的畫布（白、有點髒、下緣破）
  const stripTex = (w, h, seed) => { const cv = ART.cnv(w, h), g = cv.getContext('2d'), r = ART.rng(seed); for (let y = 0; y < h; y++) { const ww = Math.max(1, w - Math.floor(y / h * 2 + r() * 1.2)); R(g, 0, y, ww, 1, y % 5 === 4 ? '#b8b2a0' : '#e8e4d6'); } R(g, 0, 0, w, 1, '#8a8676'); return cv; };

  // 高腳屋：一排木樁插進水裡、上面一層木台、竹篾牆、草頂；門口暗、窗透暖光（lit），屋簷掛一盞燈
  PR.m_stilthouse = (c) => {
    const { T, add, mesh, phong, wood, p, seed } = c, w = p[3] || 2.6, d = p[4] || 2, h = p[5] || 1.6, lit = p[6] !== 0, fl = 0.55, r = ART.rng(seed + 3);
    const post = phong({ color: 0x2e2418 });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) add(mesh(new T.CylinderGeometry(0.07, 0.08, 1.9, 5), post), -w / 2 + 0.15 + i * (w - 0.3) / 3, fl - 0.95, -d / 2 + 0.15 + j * (d - 0.3));
    add(mesh(c.boxU(w + 0.5, 0.1, d + 0.6), wood), 0, fl, 0.15);
    const wcv = ART.cnv(32, 16), wg = wcv.getContext('2d'); for (let x = 0; x < 32; x++) R(wg, x, 0, 1, 16, ['#5a4a30', '#6a5838', '#4a3c26', '#7a6844'][(x + Math.floor(r() * 2)) % 4]); for (let y = 3; y < 16; y += 5) R(wg, 0, y, 32, 1, '#3a2e1e');
    const wm = phong({ map: c.tx(wcv) }), body = add(mesh(c.boxU(w, h, d), wm), 0, fl + h / 2, 0); void body;
    add(mesh(new T.PlaneGeometry(0.55, 0.95), phong({ color: 0x0c0a08 }), false), -w * 0.18, fl + 0.48, d / 2 + 0.01);
    const win = glowM(c, lit ? 0xffb050 : 0x1a1612, lit ? 0.9 : 0); add(mesh(new T.PlaneGeometry(0.5, 0.36), win, false), w * 0.22, fl + h * 0.62, d / 2 + 0.01);
    if (lit) c.W.winMats.push(win); win.fog = false;   // 遠處的窗不被霧染成綠的
    // 草頂：兩坡（前後兩片斜板＋一片前簷），草的顏色一片片
    const tcv = ART.cnv(32, 24), tg = tcv.getContext('2d'); for (let y = 0; y < 24; y++) for (let x = 0; x < 32; x++) R(tg, x, y, 1, 1, c.pal.thatch[Math.min(4, Math.floor(((y * 7 + x * 3) % 11) / 11 * 3 + (y % 4 === 0 ? 0 : 1)))]);
    const tm = phong({ map: c.tx(tcv), side: T.DoubleSide });
    [-1, 1].forEach((s) => { const m = add(mesh(new T.PlaneGeometry(w + 0.7, d * 0.72), tm), 0, fl + h + 0.32, s * d * 0.27); m.rotation.x = -Math.PI / 2 + s * 0.78; });
    add(mesh(new T.BoxGeometry(w + 0.8, 0.12, 0.14), phong({ color: 0x3a3020 })), 0, fl + h + 0.62, 0);
    if (lit) c.lantern(c.G, w * 0.42, fl + h - 0.05, d / 2 + 0.35, 1.1, '#e8a040');
    // 屋旁晾著的一串乾魚／網浮
    for (let i = 0; i < 4; i++) add(mesh(new T.BoxGeometry(0.05, 0.22, 0.03), phong({ color: 0x8a8070 })), -w / 2 + 0.3 + i * 0.16, fl + h - 0.2, d / 2 + 0.25);
  };
  // 標竿：一根細竹竿、頂上綁一條白布條（會飄）；p[3] 高、p[4] 斜
  PR.m_pole = (c) => {
    const { T, add, mesh, phong, p, seed, W } = c, h = p[3] || 2.2, lean = p[4] || 0;
    const m = add(mesh(new T.CylinderGeometry(0.035, 0.05, h, 5), phong({ color: 0x7a6a48 })), 0, h / 2 - 0.1, 0); m.rotation.z = lean;
    const f = add(c.standee(stripTex(4, 18, seed), 0.16, 0.75), Math.sin(-lean) * (h - 0.25) + 0.08, h - 0.95, 0.02); f.userData.live = 1; W.flags.push(f);
  };
  // 兩張之間的出口：兩根並排的高竿、白布條特別長、竿頂橫一根掛一盞沼民的燈
  PR.m_polegate = (c) => {
    const { T, add, mesh, phong, seed, W } = c, h = 3.2;
    [-0.55, 0.55].forEach((x, i) => { add(mesh(new T.CylinderGeometry(0.05, 0.07, h, 6), phong({ color: 0x8a7a54 })), x, h / 2 - 0.1, 0).rotation.z = (i ? -1 : 1) * 0.04; const f = add(c.standee(stripTex(5, 40, seed + i), 0.22, 1.7), x + 0.12, h - 2.0, 0.03); f.userData.live = 1; W.flags.push(f); });
    add(mesh(new T.BoxGeometry(1.5, 0.05, 0.05), phong({ color: 0x5a4a30 })), 0, h - 0.15, 0);
    c.lantern(c.G, 0, h - 0.2, 0.05, 1.25, '#e8a040');
  };
  // 毒藤纏枯樹：一棵枯樹（立牌）上纏滿紫黑的藤（立牌疊上去）
  PR.m_vinetree = (c) => {
    const { p, seed } = c, h = p[3] || 3.2, r = ART.rng(seed * 5 + 1), cv = ART.standTex('deadtree', c.pal, seed + 11), g = cv.getContext('2d');
    for (let k = 0; k < 7; k++) { let x = 14 + r() * 12, y = 54 - r() * 10; for (let i = 0; i < 26; i++) { R(g, x, y, 2, 1, ['#2a1a2e', '#3e2442', '#1a1420'][i % 3]); if (i % 4 === 0) R(g, x + 1, y - 1, 2, 2, '#5a3a5e'); x += Math.sin(i * 0.9 + k) * 1.4; y -= 1.2; } }
    c.add(c.standee(cv, h * 0.72, h, c.tilt * 0.6), 0, 0, 0);
  };
  // 淺灘裡的蛭：一團團暗紅（壓扁的小球），貼著水面
  PR.m_leeches = (c) => {
    const { T, add, mesh, phong, seed } = c, r = ART.rng(seed + 7), m = phong({ color: 0x5a1a16, specular: 0x6a3030, shininess: 50 }), y = SD.TERRAIN.level(SD.TERRAIN.prep(c.A.water.find((w) => SD.TERRAIN.dist(SD.TERRAIN.prep(w), c.G.position.x, c.G.position.z) < SD.TERRAIN.prep(w).hw + 0.5) || c.A.water[0])) - (c.W.hy ? c.W.hy(c.G.position.x, c.G.position.z) : 0);
    for (let k = 0; k < 4; k++) { const cx = (r() - 0.5) * 2.4, cz = (r() - 0.5) * 1.4; for (let i = 0; i < 6; i++) { const b = add(mesh(new T.SphereGeometry(0.09 + r() * 0.06, 6, 4), m), cx + (r() - 0.5) * 0.5, y + 0.02, cz + (r() - 0.5) * 0.35); b.scale.set(1.6, 0.45, 0.8); b.rotation.y = r() * 3; } }
  };
  // 平底船：一塊方頭的長木板船；poler＝船尾撐篙的人（立牌）、net＝船上一堆網、lamp＝船頭一盞燈、squat＝船頭蹲著的人；path＝沿這幾點慢慢來回（fx 開著才動）
  PR.m_punt = (c) => {
    const { T, add, mesh, phong, p, W, G } = c, o = p[4] || {}, wd = phong({ map: c.rep('timber') }), Bt = new T.Group(); G.add(Bt);
    const bx = (w, h, d, x, y, z, m) => { const q = mesh(c.boxU(w, h, d), m || wd); q.position.set(x, y, z); Bt.add(q); return q; };
    bx(2.6, 0.08, 0.8, 0, 0.06, 0); [-1, 1].forEach((s) => bx(2.6, 0.22, 0.07, 0, 0.16, s * 0.38)); [-1, 1].forEach((s) => bx(0.07, 0.2, 0.8, s * 1.28, 0.15, 0));
    const lvl = SD.TERRAIN.level(SD.TERRAIN.prep(c.A.water[0])) - (W.hy ? W.hy(G.position.x, G.position.z) : 0);
    Bt.position.y = o.beach ? 0.03 : lvl;   // beach：拖上岸系著
    if (o.net) { const n = mesh(new T.SphereGeometry(0.3, 6, 4), phong({ color: 0x6a6450 })); n.position.set(0.4, 0.15, 0); n.scale.set(1.5, 0.5, 1); Bt.add(n); }
    const FW = SD.FIG || 1;
    if (o.poler) { const f = c.standee(window.SHL_STAND.person('reach', o.poler, 0, !!o.flip), FW, FW * 1.5, c.tilt); f.position.set(-0.9, 0.1, 0); Bt.add(f); const pl = mesh(new T.CylinderGeometry(0.025, 0.025, 3.2, 4), phong({ color: 0x8a7a54 })); pl.position.set(-1.2, 0.6, 0.1); pl.rotation.z = 0.45; Bt.add(pl); }
    if (o.squat) { const f = c.standee(window.SHL_STAND.person('squat', o.squat, 0, !!o.flip), FW, FW * 1.5, c.tilt); f.position.set(0.85, 0.08, 0); Bt.add(f); }
    if (o.lamp) c.lantern(Bt, 1.2, 0.85, 0, 1.1, '#e8a040');
    Bt.rotation.y = p[3] || 0;
    if (o.path && o.path.length > 1) {   // 沿路來回：一段一段平移、船頭轉向前進的方向
      const pts = o.path, segs = []; let L = 0; for (let i = 1; i < pts.length; i++) { const s = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(s); L += s; }
      const x0 = G.position.x, z0 = G.position.z, sp = o.sp || 0.25;
      G.userData.live = 1;
      W.anim.push((t) => {
        const u = (t * sp) % (2 * L), back = u > L; let d = back ? 2 * L - u : u, i = 0; while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++; }
        const a = pts[i], b = pts[i + 1], f = Math.min(1, d / segs[i]);
        Bt.position.x = a[0] + (b[0] - a[0]) * f - x0; Bt.position.z = a[1] + (b[1] - a[1]) * f - z0; Bt.rotation.y = Math.atan2(-(b[1] - a[1]), b[0] - a[0]) + (back ? Math.PI : 0);
      });
    }
  };
  // 攤在棧道上的網：一片灰褐的網眼，邊上兩根晾網的竿
  PR.m_net = (c) => {
    const { T, add, mesh, phong, p } = c, cv = ART.cnv(24, 16), g = cv.getContext('2d');
    for (let y = 0; y < 16; y++) for (let x = 0; x < 24; x++) if (x % 3 === 0 || y % 3 === 0) R(g, x, y, 1, 1, (x + y) % 2 ? '#7a7058' : '#5a5240');
    const n = add(mesh(new T.PlaneGeometry(1.5, 0.9), phong({ map: c.tx(cv), alphaTest: 0.4, side: T.DoubleSide, transparent: true }), false), 0, 0.03, 0); n.rotation.x = -Math.PI / 2;
    [-0.8, 0.8].forEach((x) => add(mesh(new T.CylinderGeometry(0.03, 0.03, 1.3, 4), phong({ color: 0x6a5a3a })), x, 0.65, -0.5));
    const h = add(mesh(new T.PlaneGeometry(1.6, 0.7), phong({ map: c.tx(cv), alphaTest: 0.4, side: T.DoubleSide, transparent: true }), false), 0, 0.95, -0.5); void h;
    c.G.rotation.y = p[3] || 0;
  };
  // 骨層：淺水裡一層一層露出來的白骨（下層大、往上一圈圈縮小；每一層是一圈泥台＋橫躺的長骨與頭骨，越上層越白）
  PR.m_bonebed = (c) => {
    const { T, add, mesh, phong, seed } = c, r = ART.rng(seed + 19), lvl = SD.TERRAIN.level(SD.TERRAIN.prep(c.A.water[0])) - (c.W.hy ? c.W.hy(c.G.position.x, c.G.position.z) : 0);
    const tiers = [[2.6, 1.5, 0.0, 0x7e7a6c], [2.0, 1.15, 0.24, 0x9a9584], [1.35, 0.8, 0.48, 0xb4ae9c], [0.7, 0.45, 0.7, 0xccc6b2]];
    const mud = phong({ color: 0x2e2a22, flatShading: true });
    tiers.forEach(([rx, rz, y0, col], j) => {
      const top = lvl + 0.05 + y0, sh = add(mesh(new T.CylinderGeometry(1, 1.08, 0.24 + y0, 14), [mud, phong({ color: col, flatShading: true }), mud]), 0, top - (0.24 + y0) / 2, 0); sh.scale.set(rx, 1, rz);   // 一層的頂面是骨白（越上層越白）、側面是黑泥
      const bm = phong({ color: col, flatShading: true }), n = Math.round(rx * 9);
      for (let i = 0; i < n; i++) {   // 沿著這一層的邊排一圈（大小、方向錯開）
        const a = i / n * Math.PI * 2 + r() * 0.3, x = Math.cos(a) * rx * (0.75 + r() * 0.2), z = Math.sin(a) * rz * (0.75 + r() * 0.2), L = 0.35 + r() * 0.35;
        if (i % 5 === 3) { const s = add(mesh(new T.SphereGeometry(0.13, 7, 5), bm), x, top + 0.06, z); s.scale.set(1, 0.85, 1.1); add(mesh(new T.BoxGeometry(0.05, 0.03, 0.03), phong({ color: 0x1a1612 })), x - 0.04, top + 0.12, z + 0.12); continue; }
        const b = add(mesh(new T.CylinderGeometry(0.03, 0.03, L, 5), bm), x, top + 0.03, z); b.rotation.set(0, a + 1.2 + r() * 0.6, Math.PI / 2);
        [-1, 1].forEach((f) => add(mesh(new T.SphereGeometry(0.05, 5, 4), bm), x + Math.cos(b.rotation.y) * L / 2 * f, top + 0.04, z - Math.sin(b.rotation.y) * L / 2 * f));
      }
      void j;
    });
    c.W.bonebed = { at: [c.G.position.x, c.G.position.z], tiers: tiers.map((q) => [q[0], q[1], SD.TERRAIN.level(SD.TERRAIN.prep(c.A.water[0])) + 0.05 + q[2]]) };   // 測試讀：每一層的大小與頂面高度（世界座標）
    // 頂上一根斜插的長骨（一眼看得出最上面那層）
    add(mesh(new T.CylinderGeometry(0.04, 0.05, 0.9, 5), phong({ color: 0xf2eee0 })), 0.1, lvl + 1.05, 0).rotation.z = 0.35;
  };
  // 瓦罐小島與草棚（沼蠱草棚，知道了才擺）：一塊泥島、低矮的草棚、棚口一排瓦罐、罐縫透一點綠（夜裡亮）
  PR.m_jarisle = (c) => {
    const { T, add, mesh, phong, seed, W } = c, r = ART.rng(seed + 23), lvl = SD.TERRAIN.level(SD.TERRAIN.prep(c.A.water[0])) - (W.hy ? W.hy(c.G.position.x, c.G.position.z) : 0);
    const isl = add(mesh(new T.DodecahedronGeometry(1, 1), phong({ color: 0x2e2a20, flatShading: true })), 0, lvl - 0.55, 0); isl.scale.set(2.4, 0.75, 1.6);
    const y = lvl + 0.12, hut = phong({ color: 0x4a4230 });
    add(mesh(c.boxU(1.6, 0.8, 1.1), hut), 0.1, y + 0.4, -0.3);
    const rf = add(mesh(new T.ConeGeometry(1.35, 0.8, 4), phong({ color: 0x5a5236, flatShading: true })), 0.1, y + 1.2, -0.3); rf.rotation.y = Math.PI / 4; rf.scale.set(1.2, 1, 0.9);
    add(mesh(new T.PlaneGeometry(0.5, 0.6), phong({ color: 0x080806 }), false), -0.2, y + 0.3, 0.26);
    const gl = glowM(c, 0x60ff70, 0.2); W.isle = gl;
    for (let i = 0; i < 9; i++) { const x = -1.3 + (i % 5) * 0.55 + r() * 0.1, z = 0.55 + Math.floor(i / 5) * 0.35, s = 0.75 + r() * 0.4; add(mesh(new T.CylinderGeometry(0.12 * s, 0.16 * s, 0.34 * s, 7), phong({ color: [0x5a3a22, 0x4a3020, 0x6a4a2a][i % 3] })), x, y + 0.17 * s, z); add(mesh(new T.CylinderGeometry(0.07 * s, 0.07 * s, 0.02, 7), gl, false), x, y + 0.35 * s, z); }
    for (let i = 0; i < 5; i++) add(mesh(new T.BoxGeometry(0.03, 0.35, 0.03), phong({ color: 0x1e1a20 })), -0.5 + i * 0.25, y + 1.0, 0.2);   // 棚簷晾著一串串發黑的藤
  };
  // 祭窟的洞口：山壁正中一道往下裂開的口；兩片斜立的黑岩當口的兩頰、一級級往下沒入黑暗的石階、最深處一片黑、往外冒的水氣在 A.smoke／fog
  PR.m_cavemouth = (c) => {
    const { T, add, mesh, phong } = c, rock = phong({ map: c.rep('dark'), flatShading: true }), st = phong({ map: c.rep('stone'), color: 0x9a9a90 }), black = new T.MeshBasicMaterial({ color: 0x020203 });
    c.G.position.y -= c.W.hy ? c.W.hy(c.G.position.x, c.G.position.z) : 0;   // 口外的地面＝0（prop() 之後會墊上洞口那一點的高度：那一點在往下的凹地裡）
    // 兩頰（裂口上窄下寬、往裡收）
    [-1, 1].forEach((s) => { const j = add(mesh(c.boxU(1.6, 7.6, 3.6), rock), s * 2.7, 3.2, -1.6); j.rotation.set(0, -s * 0.28, s * 0.12); const j2 = add(mesh(c.boxU(1.3, 5.6, 2.2), rock), s * 3.5, 2.2, 0.3); j2.rotation.set(0, -s * 0.5, s * 0.08); });
    add(mesh(c.boxU(3.2, 2.6, 2.4), rock), 0, 7.3, -2.0).rotation.z = 0.05;   // 口上壓著的一塊
    // 最深處：一片不受光的黑（往裡、往下）
    add(mesh(new T.PlaneGeometry(4.4, 7.4), black, false, false), 0, 1.6, -3.2);
    add(mesh(new T.BoxGeometry(4.0, 0.1, 4.0), black, false, false), 0, -2.3, -1.8);
    // 石階：從口外的地面一級級往下（寬、深）；越往下越暗
    for (let i = 0; i < 9; i++) { const z = 1.4 - i * 0.48, y = -i * 0.27, H = 3 + y, m = phong({ map: c.rep('stone'), color: new T.Color().setScalar(Math.max(0.1, 1.15 - i * 0.13)) }); add(mesh(c.boxU(3.8 - i * 0.08, H, 0.5), m), 0, y - H / 2, z); if (i < 5 && i % 2 === 0) [-1, 1].forEach((s) => { add(mesh(new T.CylinderGeometry(0.04, 0.04, 0.16, 5), phong({ color: 0xe8dcc0 })), s * (1.6 - i * 0.04), y + 0.08, z); add(mesh(new T.SphereGeometry(0.05, 5, 4), glowM(c, 0xffb050, 1.2), false, false), s * (1.6 - i * 0.04), y + 0.2, z); }); }   // 階邊一對對的白蠟燭（人天天來）
    [-1, 1].forEach((s) => add(mesh(c.boxU(0.35, 0.5, 4.6), st), s * 2.06, -0.3, -0.4).rotation.x = 0.28);   // 兩邊的石沿
    add(mesh(c.boxU(4.6, 0.16, 0.7), phong({ map: c.rep('stone'), color: 0xc8c4b8 })), 0, 0.06, 1.95);   // 口外一塊被踩亮的石檻
    // 口邊的痕跡：一盞掛著的燈、幾道香灰、新的腳印（人天天來）
    c.lantern(c.G, 1.9, 2.4, 1.2, 1.2, '#e86a2a');
  };
  // 火盆台：一個石台、上面一口鐵盆、盆裡燒紅的炭與火苗（lit＝p[3] 不是 1 時；熄的那盆只剩黑炭）；火星往上竄
  PR.m_brazier = (c) => {
    const { T, add, mesh, phong, p, W } = c, out = p[3] === 1, st = phong({ map: c.rep('stone'), flatShading: true });
    add(mesh(new T.CylinderGeometry(0.42, 0.52, 0.55, 7), st), 0, 0.28, 0); add(mesh(new T.CylinderGeometry(0.5, 0.32, 0.3, 9), phong({ color: 0x2a2624, specular: 0x444444, shininess: 20 })), 0, 0.7, 0);
    [0, 2.1, 4.2].forEach((a) => add(mesh(new T.BoxGeometry(0.05, 0.3, 0.05), phong({ color: 0x1e1c1a })), Math.cos(a) * 0.42, 0.62, Math.sin(a) * 0.42));
    const coal = out ? phong({ color: 0x1a1816 }) : glowM(c, 0xff5a1a, 1.0); add(mesh(new T.CylinderGeometry(0.42, 0.42, 0.06, 9), coal), 0, 0.84, 0);
    if (out) { c.G.scale.setScalar(1.7); return; }
    W.fires.push(coal);
    const ft = c.tx(ART.standTex('flame', c.pal)), fm = phong({ map: ft, emissive: new T.Color(0xffffff), emissiveMap: ft, emissiveIntensity: 1, alphaTest: 0.5, side: T.DoubleSide });
    [0, Math.PI / 3, -Math.PI / 3].forEach((a) => { const m = add(mesh(new T.PlaneGeometry(0.62, 0.8), fm, false, false), 0, 1.22, 0); m.rotation.y = a; }); W.fires.push(fm);
    c.G.scale.setScalar(1.7);
  };
  // 新木供桌：淡黃的新木頭（在一片腐爛裡唯一新的東西）；桌上香爐、三碗供品、一疊黃紙；倒＝翻倒在地、供品灑出來
  PR.m_newaltar = (c) => {
    const { T, add, mesh, phong, p } = c, nw = phong({ color: 0xc8b078 }), down = p[3] === 1, G2 = new T.Group(); c.G.add(G2);
    const a = (geo, m, x, y, z) => { const q = mesh(geo, m); q.position.set(x, y, z); G2.add(q); return q; };
    a(c.boxU(2.0, 0.09, 0.8), nw, 0, 0.78, 0); [[-0.9, -0.32], [0.9, -0.32], [-0.9, 0.32], [0.9, 0.32]].forEach(([x, z]) => a(new T.BoxGeometry(0.08, 0.78, 0.08), nw, x, 0.39, z));
    a(c.boxU(2.0, 0.22, 0.04), nw, 0, 0.62, 0.38);
    a(new T.CylinderGeometry(0.12, 0.1, 0.16, 7), phong({ color: 0x4a3a22 }), 0, 0.9, -0.1); [-0.04, 0, 0.04].forEach((x) => a(new T.BoxGeometry(0.012, 0.26, 0.012), phong({ color: 0xc9b48a }), x, 1.08, -0.1));
    [-0.6, 0.6, -0.3].forEach((x, i) => a(new T.CylinderGeometry(0.13, 0.09, 0.08, 8), phong({ color: 0xd8cdb5 }), x, 0.87, i === 2 ? 0.2 : 0.05));
    a(c.boxU(0.3, 0.04, 0.2), phong({ color: 0xd8b040 }), 0.35, 0.84, 0.22);
    if (down) { G2.rotation.set(0, 0.3, 1.45); G2.position.set(0.6, 0.4, 0.2); }
  };
  // 裂紋布幡：一根竿、橫一根、垂一面暗紅的布，正中一道黑的裂紋（拜裂教）
  PR.m_crackbanner = (c) => {
    const { T, add, mesh, phong, p, W, seed } = c, h = p[3] || 2.6, cv = ART.cnv(10, 24), g = cv.getContext('2d'), r = ART.rng(seed + 31);
    R(g, 0, 0, 10, 22, '#5a1e18'); R(g, 0, 0, 10, 1, '#2a1410'); for (let x = 0; x < 10; x += 3) R(g, x, 22, 2, 2, '#5a1e18');
    let x = 5; for (let y = 2; y < 21; y++) { R(g, x, y, 1, 1, '#0c0806'); if (r() < 0.3) R(g, x + (r() < 0.5 ? -1 : 1), y, 1, 1, '#0c0806'); x = Math.max(2, Math.min(7, x + Math.round((r() - 0.5) * 2))); }
    add(mesh(new T.CylinderGeometry(0.035, 0.045, h, 5), phong({ color: 0x2a2018 })), 0, h / 2, 0); add(mesh(new T.BoxGeometry(0.6, 0.04, 0.04), phong({ color: 0x2a2018 })), 0.25, h - 0.08, 0);
    const f = add(c.standee(cv, 0.5, 1.2), 0.3, h - 1.3, 0.03); f.userData.live = 1; W.flags.push(f);
  };
  // 樹上掛的小布包：一棵枯樹、枝上垂幾個草紮、布包（不畫可怕的）
  PR.m_hangbags = (c) => {
    const { T, add, mesh, phong, seed } = c, r = ART.rng(seed + 41);
    add(c.standee(ART.standTex('deadtree', c.pal, seed + 3), 2.6, 3.6, c.tilt * 0.6), 0, 0, 0);
    for (let i = 0; i < 4; i++) { const x = -0.7 + i * 0.45 + r() * 0.1, y = 2.0 + r() * 0.6; add(mesh(new T.BoxGeometry(0.012, 0.3, 0.012), phong({ color: 0x2a2018 })), x, y + 0.15, 0.1); add(mesh(new T.SphereGeometry(0.1, 5, 4), phong({ color: [0x8a7a5a, 0x6a5a40, 0x9a8a6a][i % 3] })), x, y - 0.04, 0.1).scale.set(1, 1.3, 1); }
  };
  // 鷺鷥：遠處偶爾飛起一隻白鷺（立牌兩幀拍翅），沿一條弧飛出畫面再回來
  PR.m_heron = (c) => {
    const { T, mesh, W, G } = c, fr = [0, 1].map((k) => { const cv = ART.cnv(14, 8), g = cv.getContext('2d'); R(g, 4, 3, 6, 2, '#e8e4d8'); R(g, 10, 2, 2, 1, '#e8e4d8'); R(g, 12, 2, 2, 1, '#c8a040'); R(g, 1, 4, 3, 1, '#2a2a28'); if (k) { R(g, 3, 0, 5, 2, '#d8d4c8'); } else { R(g, 3, 5, 5, 2, '#d8d4c8'); } return c.tx(cv); });
    const b = mesh(new T.PlaneGeometry(0.9, 0.5), new T.MeshBasicMaterial({ map: fr[0], transparent: true, alphaTest: 0.5, side: T.DoubleSide, fog: true }), false, false); b.userData.o3ov = 1; G.add(b); G.userData.live = 1;
    W.anim.push((t) => { const u = (t * 0.05) % 1; b.visible = u < 0.45; const k = u / 0.45; b.position.set(k * 16 - 2, 1.0 + k * 4.5, -k * 3); b.material.map = fr[Math.floor(t * 5) % 2]; });
  };
  // 鬧屍時水裡半沉的影子：幾團暗的、拉長的隆起（只是影子，不畫肢體），慢慢起伏
  PR.m_sunk = (c) => {
    const { T, add, mesh, phong, p, W, seed } = c, r = ART.rng(seed + 53), n = p[3] || 4, lvl = SD.TERRAIN.level(SD.TERRAIN.prep(c.A.water[0])) - (W.hy ? W.hy(c.G.position.x, c.G.position.z) : 0), m = phong({ color: 0x14140e }), L = [];
    for (let i = 0; i < n; i++) { const q = add(mesh(new T.SphereGeometry(0.4, 7, 5), m), (r() - 0.5) * 6, lvl - 0.12, (r() - 0.5) * 3); q.scale.set(1.6, 0.3, 0.55); q.rotation.y = r() * 3; L.push(q); }
    c.G.userData.live = 1; W.anim.push((t) => L.forEach((q, i) => (q.position.y = lvl - 0.14 + Math.sin(t * 0.6 + i * 1.7) * 0.05)));
  };

  Object.keys(PR).forEach((k) => { SD.PROPS[k] = (kit, p, seed) => PR[k](Object.assign({}, kit, { p, seed })); });

  // ================== 擺設表 ==================
  const MARSH = ['#0a0d0a', '#141a14'];   // 黑綠的水（深、淺）
  const road = (L, w) => L.map((p) => [p[0], p[p.length - 1], w, p]);
  // ---------- 甲・北岸與水寨（fuzhao）：北邊山壁與土堤路、左上毒藤纏枯樹、右邊高腳水寨（重心，唯一的暖光）、右下淺灘的蛭、標竿從土堤盡頭往南插進霧裡（出口） ----------
  const FUZHAO = {
    style: 'fuzhao', pal: 'fuzhao', ground: { x0: -24, z0: -22, w: 48, d: 38 },
    cam: { target: [2.0, 0, -0.6], pitch: 42, fov: 26, width: 24, follow: 0.25 },
    grade: { gain: [0.97, 1.0, 0.96], sat: 0.9, fill: 1.0 },
    rocks: [[-15, -11.2, 6, 3, 4.4, 'dark'], [-9.4, -11.6, 6, 3.4, 5.4, 'dark'], [-3.8, -11.4, 5, 3, 4.8, 'dark'], [1.4, -11.8, 5, 3, 3.6, 'dark'], [-18, -9, 3, 3, 2.6]],
    marks: { fz06_0: [6.3, -0.6, -5.9, 8.9, 2.8, -3.7], fz06_1: [9.5, -0.6, -5.4, 11.7, 2.6, -3.4] },
    levels: [{ k: 'mound', at: [-3.4, -9.0], rr: [1.8, 1.6], h: 0.35, top: 0.4 }, { k: 'mound', at: [-2.4, -6.4], rr: [1.7, 1.6], h: 0.4, top: 0.4 }, { k: 'mound', at: [-1.0, -3.8], rr: [1.8, 1.6], h: 0.42, top: 0.4 }, { k: 'mound', at: [0.4, -1.2], rr: [2.4, 1.8], h: 0.4, top: 0.5 }],
    water: [
      { pts: [[-24, 1.4], [-15, 0.8], [-8, 1.4], [-4.6, 3.4], [-3.6, 7], [-3.8, 14]], w: 7.2, depth: 0.55, bank: 0.7, flow: 0, kind: 'marsh', col: MARSH, seed: 3 },
      { pts: [[-24, 8.4], [-11, 8], [-6, 10.4], [-6, 15]], w: 8, depth: 0.55, bank: 0.6, flow: 0, kind: 'marsh', col: MARSH, seed: 5, bubbles: 5 },
      { pts: [[24, 2.6], [15, 2.8], [9.4, 4.6], [7, 7.4], [6.4, 11], [6.6, 15]], w: 6.4, depth: 0.4, bank: 0.7, flow: 0, kind: 'marsh', col: MARSH, seed: 7 },
      { pts: [[24, 10], [13, 10.6], [10, 15]], w: 8, depth: 0.55, bank: 0.6, flow: 0, kind: 'marsh', col: MARSH, seed: 9, bubbles: 4 },
      { pts: [[6.6, -5.4], [9, -5.6], [12.6, -4.8], [17, -2.8], [24, -2.0]], w: 5.2, depth: 0.5, bank: 0.6, flow: 0, kind: 'marsh', col: MARSH, seed: 11, bones: 1 },
    ],
    decks: [{ pts: [[2.6, -1.4], [4.6, -1.8], [6.2, -2.4], [7.6, -3.0]], w: 1.0, y: 0.3 }, { pts: [[7.2, -3.1], [10, -3.0], [12.6, -2.4]], w: 1.4, y: 0.32 }],
    patches: [{ at: [-8, -6.4], r: [4, 2.6], col: ['#2a1e2c', '#1e2a1e', '#2e2a24'], k: 0.55 }, { at: [3.6, -5], r: [3, 1.6], col: ['#3a3628', '#2e2a22'], k: 0.6 }],
    forest: [
      { zones: [[-13, -7.6, 3, 1.6], [-5.6, -8.6, 2, 1], [5.2, -7.0, 2.6, 1.2], [-15, -3.2, 3, 1.2]], n: 7, kinds: [['deadtree', 2.5, 3.5]], size: [0.75, 1.25], gap: 2.0, seed: 61 },
      { zones: [[-10, -2.8, 4.5, 0.9], [-4.6, -1.0, 1.6, 1.6], [3.4, 1.2, 1.4, 1.2], [6.8, -1.0, 1.0, 0.8], [15, -1.6, 4, 0.8], [-1.6, 7.6, 1.0, 2.6], [3.4, 8.8, 0.8, 2.2], [-15, 4.6, 3, 0.8]], n: 70, kinds: [['reed', 0.9, 1.35]], size: [0.7, 1.2], gap: 0.45, sway: 0.08, tilt: 0.8, seed: 63, shadow: false, vars: 3 },
      { zones: [[-7, -4.6, 4, 1.4], [4.6, -4.4, 1.6, 1.0], [-12, -5.6, 3, 1.4]], n: 18, kinds: [['drygrass', 0.95, 0.62]], size: [0.6, 1.1], gap: 0.6, sway: 0.06, tilt: 1, shadow: false, seed: 65 },
    ],
    fog: [{ at: [1.5, 10.6], w: 34, d: 4.6, y: 0.9, k: 0.95, drift: [0.012, 0], seed: 3 }, { at: [1.5, 9.0], w: 30, d: 3, y: 0.4, k: 0.8, drift: [-0.01, 0.002], seed: 7 },
      { at: [-10, 3.4], w: 14, d: 4, y: 0.25, k: 0.55, drift: [0.015, 0.003], seed: 9 }, { at: [13, 5], w: 12, d: 5, y: 0.3, k: 0.55, drift: [-0.012, 0.002], seed: 13 },
      { at: [-4, -8.6], w: 22, d: 2.6, y: 0.6, k: 0.5, drift: [0.01, 0], seed: 15 }, { at: [21, -8], w: 10, d: 3, y: 0.5, k: 0.5, drift: [-0.01, 0], seed: 17 }],
    clear: [[0.4, -1.0, 2.0], [7.6, -3.2, 2.2], [1.6, 8.0, 1.6], [-2.4, -2.2, 1.4]],
    props: [
      ['m_stilthouse', 7.6, -4.8, 2.8, 2.0, 1.7, 1], ['m_stilthouse', 10.6, -4.4, 2.2, 1.8, 1.5, 1], ['m_stilthouse', 13.8, -4.6, 1.8, 1.5, 1.3, 0],
      ['m_vinetree', -8.6, -7.2, 3.4], ['m_vinetree', -6.8, -7.9, 2.8], ['m_vinetree', -10.4, -6.0, 3.0],
      ['m_pole', 0.0, 2.6, 2.4, 0.04], ['m_pole', 1.7, 4.0, 2.2, -0.06], ['m_pole', 0.7, 5.6, 2.3, 0.05], ['m_pole', 2.3, 7.0, 2.1, -0.08], ['m_pole', 1.0, 8.1, 2.2, 0.05], ['m_pole', -0.6, 0.6, 2.0, 0.1],
      ['m_leeches', 5.2, 5.6], ['log', 3.8, 0.2, 0.2], ['m_net', 5.0, -1.95, 0.2], ['m_hangbags', -13.2, -8.6], ['m_heron', 10, -8], ['fireflies', 4.0, 3.4], ['rock', -3.6, -5.6, 0.4],
      ['m_punt', -5.8, 3.0, 0.3, { poler: 'marsh', net: 1, path: [[-6.2, 9.0], [-5.2, 5.4], [-4.6, 2.6], [-9.6, 1.4]], sp: 0.22 }],
    ],
    timed: [['plague', [['mugwort', 7.0, -3.7]]], ['corpse', [['m_sunk', -9, 4, 5], ['m_sunk', 12, 6, 3]]]],
    streets: road([[[-4.0, -10.8], [-3.0, -8.0], [-2.0, -5.6], [-0.8, -3.2], [0.4, -1.4]], [[0.4, -1.2], [0.6, 1.0], [1.3, 3.6], [1.5, 6.6], [1.7, 9.6], [1.8, 12]], [[-1.0, -3.0], [-3.6, -4.4], [-6.6, -5.2]]], 0.7),
    puddles: [],
    lights: [[7.2, 1.4, -3.6, 0xffa850, 1.4, 5.4, 1], [10.6, 1.3, -3.2, 0xffa850, 1.2, 4.6, 1], [1.6, 2.9, 8.0, 0xffb060, 0.6, 3.0, 1]],
    smoke: [[8.6, 2.9, -5.0, 0.25]],
    spots: {
      fuzhao: { at: [0.4, -1.4], stand: [0.2, -1.0], top: 1.7 },
      fz03: { at: [-8.0, -6.6], stand: [-6.6, -5.4], top: 3.2 },
      fz06: { at: [8.6, -4.4], stand: [7.4, -2.9], top: 3.3 },
      fz04: { at: [5.2, 5.6], stand: [3.0, 5.0], top: 1.2 },
      fz07: { at: [0.0, 2.6], stand: [1.0, 2.4], top: 2.8 },
    },
    hub: [0.6, -0.6],
    routes: { fuzhao: [[0.2, -1.0], [0.6, -0.6]], fz03: [[-6.6, -5.4], [-3.6, -4.4], [-1.0, -3.0], [0.4, -1.4]], fz06: [[7.4, -2.9], [6.2, -2.4], [4.6, -1.8], [2.6, -1.4], [1.4, -1.0]],
      fz04: [[3.0, 5.0], [1.6, 4.4], [1.0, 2.0], [0.8, 0.6]], fz07: [[1.0, 2.4], [0.8, 0.6]] },
    reach: 1.2,
    shut: ['fz06_0'],
    // 背景人：①沼民撐船沿標竿過去、船上載網（punt）；②水寨棧道上一個人在補網；③淺灘邊一個人彎腰捉蛭、腳上綁布；④北岸遠處一個拜裂教的人在樹下掛東西。寨主在貨棚口、寨主的女兒在竹樓門口。夜裡只剩燈
    crowd: [[5.6, -2.15, 'squat:marsh:1', '!night', 'net', [1400, 2]], [4.2, 4.4, 'reach:marsh:0', '!night !plague', 'leech', [1100, 2]], [-12.6, -8.2, 'reach:cult:1', '!night', 'cult', [1800, 2]],
      [6.9, -3.1, 'armsfold:marsh', '!night open:fz06_0', 'chief'], [10.0, -2.75, 'stand:woman', '!night !plague', 'lodge'], [3.6, -1.2, 'side:marsh:1', '!night !plague', 'walk']],
  };

  // ---------- 乙・沼心與西岸（fuzhaob）：標竿從北邊霧裡出來到一小塊乾地；中間淺水裡一層一層的白骨（重心）；西岸蘆葦裡的渡口棧橋與平底船；右邊霧裡的瓦罐小島（隱） ----------
  const FUZHAOB = {
    style: 'fuzhaob', pal: 'fuzhao', ground: { x0: -24, z0: -22, w: 48, d: 38 },
    cam: { target: [-0.4, 0, -0.4], pitch: 42, fov: 26, width: 24, follow: 0.25 },
    grade: { gain: [0.97, 1.0, 0.96], sat: 0.9, fill: 1.0 },
    levels: [{ k: 'mound', at: [0.9, -2.2], rr: [2.2, 1.6], h: 0.25, top: 0.5 }, { k: 'mound', at: [-11, 0], rr: [3.6, 8], h: 0.2, top: 0.6 }],
    water: [
      { pts: [[-6.8, -14], [-5.0, -6], [-3.8, -1], [-4.2, 5], [-4.4, 14]], w: 5.0, depth: 0.5, bank: 0.6, flow: 0, kind: 'marsh', col: MARSH, seed: 21 },
      { pts: [[4.8, -14], [5.6, -5], [6.6, 1], [6.6, 7], [6.8, 14]], w: 7.0, depth: 0.55, bank: 0.6, flow: 0, kind: 'marsh', col: MARSH, seed: 23 },
      { pts: [[-1.6, 2.2], [3.0, 2.4]], w: 3.8, depth: 0.25, bank: 0.5, flow: 0, kind: 'marsh', col: MARSH, seed: 25, bubbles: 3, bones: 2 },
      { pts: [[-24, 8.4], [0, 7.8], [24, 8.6]], w: 6.6, depth: 0.55, bank: 0.6, flow: 0, kind: 'marsh', col: MARSH, seed: 27 },
      { pts: [[24, -6], [14, -5], [11, 3], [14, 12]], w: 6, depth: 0.55, bank: 0.6, flow: 0, kind: 'marsh', col: MARSH, seed: 29, bubbles: 4 },
    ],
    decks: [{ pts: [[-8.2, -0.6], [-5.8, -0.4], [-3.4, -0.4], [-0.8, -0.8]], w: 1.0, y: 0.26 }],   // 渡口的棧橋：從西岸跨過水道接到中間的乾地
    forest: [
      { zones: [[-11, -4.8, 3, 2.2], [-11.4, 3.8, 3, 2.6], [-8.2, -2.6, 1.0, 1.2], [-8.0, 2.2, 1.0, 1.0], [-14, -0.2, 2, 1.6]], n: 80, kinds: [['reed', 0.9, 1.35]], size: [0.75, 1.3], gap: 0.42, sway: 0.08, tilt: 0.8, seed: 71, shadow: false, vars: 3 },
      { zones: [[-14.6, -6, 2.6, 2], [-15, 5, 2.4, 2]], n: 4, kinds: [['deadtree', 2.5, 3.5]], size: [0.8, 1.2], gap: 2.0, seed: 73 },
      { zones: [[2.4, -3.0, 1.0, 0.8], [-1.0, -2.8, 0.8, 0.8], [1.6, 4.6, 1.2, 0.6]], n: 12, kinds: [['reed', 0.9, 1.35]], size: [0.6, 1.0], gap: 0.5, sway: 0.08, tilt: 0.8, seed: 75, shadow: false },
    ],
    fog: [{ at: [0.6, -10.2], w: 34, d: 4.6, y: 0.9, k: 0.95, drift: [0.012, 0], seed: 21 }, { at: [0.6, -8.4], w: 30, d: 3, y: 0.4, k: 0.8, drift: [-0.01, 0.002], seed: 23 },
      { at: [10, 1.6], w: 10, d: 6, y: 0.6, k: 0.75, drift: [-0.01, 0.002], seed: 25 }, { at: [-2, 7.4], w: 22, d: 3, y: 0.3, k: 0.55, drift: [0.012, 0], seed: 27 }, { at: [-9, -6], w: 8, d: 3, y: 0.3, k: 0.5, drift: [0.01, 0], seed: 29 }],
    clear: [[0.9, -1.8, 1.8], [-5.6, -0.4, 1.6], [0.6, 2.0, 2.4]],
    props: [
      ['m_bonebed', 0.6, 2.2], ['m_pole', 1.4, -5.6, 2.3, -0.06], ['m_pole', 0.2, -4.4, 2.1, 0.06], ['m_pole', 1.8, -3.0, 2.2, -0.05],
      ['m_punt', -4.8, -1.3, 0.0, {}], ['m_punt', 3.0, -8.6, 1.4, { poler: 'marsh', net: 1, path: [[3.2, -9.2], [3.4, -5.2], [4.0, -1.6], [4.6, 4.0]], sp: 0.2 }],
      ['log', -2.4, 5.2, 0.6], ['m_heron', -10, -9], ['fireflies', -7.0, 2.4], ['rock', -9.6, -2.0, 0.4], ['rock', 2.8, -3.2, 0.3],
    ],
    timed: [['gucao', [['m_jarisle', 9.6, 2.2]]], ['open:dukou_0', [['hang', -3.8, 1.0, -1.3]]], ['corpse', [['m_sunk', 5.6, 4, 4], ['m_sunk', -3.6, 9, 3]]]],
    streets: road([[[0.4, -12], [0.6, -8.6], [0.9, -5.2], [1.0, -2.2]], [[-12, -0.4], [-8.4, -0.6]]], 0.7),
    puddles: [],
    lights: [[-3.8, 0.9, -1.3, 0xffb060, 0.9, 3.6, 1, 'dukou_0'], [0.5, 2.9, -7.2, 0xffb060, 0.6, 3.0, 1]],
    smoke: [],
    spots: {
      fz02: { at: [0.6, 2.2], stand: [1.0, -1.4], top: 1.8 },
      dukou: { at: [-5.0, 0.6], stand: [-6.4, -0.5], top: 1.8 },
      gucao: { at: [9.6, 2.2], stand: [2.0, -0.8], top: 2.4 },
    },
    hub: [1.0, -2.2],
    routes: { fz02: [[1.0, -1.4], [1.0, -2.2]], dukou: [[-6.4, -0.5], [-3.4, -0.4], [-0.6, -1.2]], gucao: [[2.0, -0.8], [1.6, -2.0]] },
    reach: 1.2,
    shut: ['dukou_0'],
    // 背景人：①沼民撐船沿標竿過去（punt）；②骨層邊兩個沼民，一個蹲著拿竿子探、一個指著；③西岸一個人在割蘆葦。撐篙人（發丘門）黃昏到清晨蹲在船頭、不說話；沼蠱師（知道了才在）戴手套坐草棚口
    crowd: [[0.2, -0.2, 'squat:marsh:0', '!night', 'probe', [1500, 2]], [-0.9, -0.5, 'point:marsh:0', '!night', 'probe'], [-10.4, -2.6, 'reach:marsh:1', '!night', 'reed', [1300, 2]],
      [-3.9, -1.25, 'squat:ferry:1', 'open:dukou_0', 'ferry', null, 0.42], [9.2, 3.2, 'sitlow:gumu', '!night gucao', 'gumu', [2400, 2], 0.55]],
  };

  // ---------- 沉淵祭窟外景（jiku）：黑山壁占滿上半，正中往下裂開的口（重心）、洞口前新木供桌、三盆炭火排成弧；一條小徑從沼那頭（下方）上來 ----------
  const JIKU = {
    style: 'jiku', pal: 'jiku', ground: { x0: -24, z0: -22, w: 48, d: 38 },
    cam: { target: [0, 0, -2.8], pitch: 40, fov: 28, width: 21, follow: 0.12 },
    grade: { gain: [0.98, 0.98, 0.96], sat: 0.95, fill: 0.85 },
    rocks: [[-13, -8.4, 7, 4, 8.6, 'dark'], [-7.6, -8.8, 5, 4, 10.4, 'dark', 0.06], [-4.6, -8.0, 3.2, 3.4, 9.2, 'dark', 0.12], [4.6, -8.0, 3.2, 3.4, 9.6, 'dark', 0.12], [7.8, -8.8, 5, 4, 10, 'dark', 0.06], [13, -8.4, 7, 4, 8.2, 'dark'],
      [0, -11.2, 6, 3, 11, 'dark'], [-9.6, -4.8, 3, 2.2, 3.0, 'dark', 0.1], [9.8, -4.6, 3.4, 2.2, 2.6, 'dark', 0.1], [-15.6, -3.6, 3, 3, 4.2, 'dark'], [15.6, -3.4, 3, 3, 4.0, 'dark']],
    levels: [{ k: 'mound', at: [0, -7.6], rr: [2.4, 3.8], h: -2.6, top: 0.45 }, { k: 'mound', at: [-6, 1], rr: [4, 3], h: 0.3 }, { k: 'mound', at: [6.4, 1.6], rr: [4, 3], h: 0.25 }],
    water: [{ pts: [[-24, 9.4], [-8, 8.6], [0, 9.6], [10, 8.4], [24, 9.2]], w: 6, depth: 0.55, bank: 0.7, flow: 0, kind: 'marsh', col: MARSH, seed: 41, bubbles: 6 }],
    patches: [{ at: [-5, -3.2], r: [4, 1.4], col: ['#1e2e1e', '#2a3a26', '#18241a'], k: 0.55 }, { at: [5, -3.2], r: [4, 1.4], col: ['#1e2e1e', '#2a3a26', '#18241a'], k: 0.55 }, { at: [0, -2.4], r: [3, 1.6], col: ['#2a2420', '#3a2e26'], k: 0.35 }],
    forest: [
      { zones: [[-8.6, -3.6, 2.4, 0.8], [8.6, -3.4, 2.4, 0.8], [-12, -1.6, 2, 1], [12, -1.4, 2, 1]], n: 22, kinds: [['fern', 1.1, 0.7]], size: [0.7, 1.2], gap: 0.6, sway: 0.04, tilt: 1, shadow: false, seed: 81 },
      { zones: [[-10, 3.6, 2, 1.4], [10.4, 4.2, 2, 1.4]], n: 3, kinds: [['deadtree', 2.5, 3.5]], size: [0.8, 1.1], gap: 2.2, seed: 83 },
    ],
    fog: [{ at: [0, -5.0], w: 5, d: 3, y: 0.2, k: 0.85, drift: [0.004, 0.012], seed: 41 }, { at: [0, -3.0], w: 9, d: 2.4, y: 0.5, k: 0.5, drift: [0.006, 0.01], seed: 43 }, { at: [0, 8.0], w: 30, d: 3.4, y: 0.4, k: 0.7, drift: [0.01, 0], seed: 45 }],
    clear: [[0, -1.0, 2.0], [-1.0, 4.4, 1.4], [0, -4.4, 2.4]],
    props: [
      ['m_cavemouth', 0, -5.6], ['m_crackbanner', -5.6, 2.0, 2.6], ['m_crackbanner', -2.0, 2.8, 2.4], ['m_crackbanner', 2.0, 2.8, 2.4], ['m_crackbanner', 5.6, 2.0, 2.6],
      ['m_hangbags', -6.2, 4.0], ['m_hangbags', 5.6, 4.6], ['rock', -3.6, 2.4, 0.4], ['rock', 3.8, 3.0, 0.5], ['rock', -2.8, -3.8, 0.35],
    ],
    timed: [['!cleared', [['m_brazier', -3.1, 0.5], ['m_brazier', 0, 1.1], ['m_brazier', 3.1, 0.5], ['m_newaltar', 0, -1.2, 0]]], ['cleared', [['m_brazier', -3.1, 0.5], ['m_brazier', 0, 1.1, 1], ['m_brazier', 3.1, 0.5], ['m_newaltar', 0, -1.2, 1]]]],
    streets: road([[[0.6, 12], [0.2, 7.4], [-0.8, 5.0], [-1.0, 3.4], [-0.4, 2.0]]], 0.8),
    puddles: [],
    lights: [[-3.1, 1.6, 0.5, 0xff7a2a, 2.6, 7, 1], [0, 1.6, 1.1, 0xff7a2a, 2.6, 7, 1], [3.1, 1.6, 0.5, 0xff7a2a, 2.6, 7, 1], [1.9, 2.2, -4.4, 0xff8a3a, 0.8, 2.8, 1], [-1.5, 0.3, -4.2, 0xffa050, 0.5, 1.8, 1]],
    smoke: [[0, 0.2, -6.2, 0.55], [0.4, 0.0, -5.4, 0.4]],
    spots: { jiku: { at: [0, -4.6], stand: [-1.0, 4.4] } },
    hub: [-1.0, 4.4], routes: { jiku: [[-1.0, 4.4], [-1.0, 4.4]] },
    reach: 1.2,
    // 背景人：①巫祝彎腰往火盆添炭（白天）；②兩個信徒跪在供桌前；③一個沼民遠遠站在小徑上、不敢靠近。夜裡只有巫祝，坐在洞口。拜裂教擾祭時信徒多一倍
    crowd: [[-2.4, 1.05, 'squat:witch:1', '!night', 'coal', [1600, 2]], [-0.9, -0.2, 'squat:cult:0', '!night', 'kneel'], [0.9, -0.2, 'squat:cult:1', '!night', 'kneel'],
      [5.8, 5.0, 'stand:marsh:1', '!night', 'afraid'], [-1.9, -0.3, 'squat:cult:0', '!night rite', 'rite'], [1.9, -0.3, 'squat:cult:1', '!night rite', 'rite'], [2.6, -3.6, 'sit:witch', 'night', 'witch']],
  };

  SD.AREA.fuzhao = FUZHAO; SD.AREA.fuzhaob = FUZHAOB; SD.AREA.jiku = JIKU;

  // ================== 同一個區分幾張（js/ui_local3d_exit.js）、地城外景（js/ui_local3d.js cfgOf） ==================
  SD.DISTRICT = SD.DISTRICT || {};
  SD.DISTRICT.fuzhao = {
    name: '腐骨沼', sheets: true,
    parts: { fz07: { name: '北岸與水寨', area: 'fuzhao', at: [0, 0] }, fz02: { name: '沼心與西岸', area: 'fuzhaob', at: [0, 1] } },
    exits: [
      { from: 'fz07', to: 'fz02', side: 's', at: [1.6, 8.0], prop: ['m_polegate'], box: [0.6, 0, 7.4, 2.6, 3.2, 8.6], way: [[0.8, 0.6], [1.3, 3.6], [1.5, 6.4]], label: '沼心與西岸', act: 'spot-fz02' },
      { from: 'fz02', to: 'fz07', side: 'n', at: [0.5, -7.2], prop: ['m_polegate'], box: [-0.5, 0, -7.8, 1.5, 3.2, -6.6], way: [[0.9, -4.6]], label: '北岸與水寨', act: 'spot-fz07' },
    ],
    links: { 'grave-ferry': 'dukou', 'grave-ferry-back': 'fuzhao' },   // 渡口的船（js/grave.js）：甲・腐骨沼→乙・渡口、渡口→回腐骨沼
  };
  SD.DUNGATE = SD.DUNGATE || {};
  SD.DUNGATE.jiku = 'jiku';

  // ================== 狀態（只讀；「何時」多的條件，js/stage3d_kit.js tagsOf） ==================
  function flags(S) {
    const EV = window.SHL_EVT, live = EV && EV.live ? EV.live() : [], dy = (S && S.dyn && S.dyn.ev) || [], G = window.SHL, wx = G && G.weatherAt && S ? G.weatherAt(S.t) : 'clear';
    return { plague: live.some((e) => e.key === 'plague'), corpse: dy.some((e) => e.state === 'open' && e.key === 'ev_corpse'), rite: dy.some((e) => e.state === 'open' && e.key === 'fac_rite_disrupt'),
      fog: /fog/.test(wx), gucao: !!(G && G.known && G.known('gucao')), /* DEV-WILD-b：沼蠱草棚一開始就在（同 stage3d_rift.js 的馴獸棚），不再看引薦 */ ferry: !!(S && S.ferry && S.ferry.known), cleared: !!(S && S.dun && S.dun.jiku && S.dun.jiku.cleared) };
  }
  SD.TAGS = SD.TAGS || {};
  const marshTags = (W, S, tag) => { const f = flags(S); ['plague', 'corpse', 'gucao', 'ferry', 'fog'].forEach((k) => { if (f[k]) tag(k); }); W.fogK = f.fog ? 1.5 : 1; if (W.isle) W.isle.emissiveIntensity = W.phase === 'night' ? 1.2 : W.phase === 'dusk' ? 0.6 : 0.15; };
  SD.TAGS.fuzhao = marshTags; SD.TAGS.fuzhaob = marshTags;
  SD.TAGS.jiku = (W, S, tag) => { const f = flags(S); if (f.cleared) tag('cleared'); if (f.rite) tag('rite'); if (f.plague) tag('plague'); };

  // ================== 互動物件（js/ui_local3d_hit.js）：每個小地點的營地、柴、翻找處、採集點、畫了的東西（objs 對到原本的按鈕） ==================
  SD.INTER.fuzhao = {
    fuzhao: { herb: [[-3.0, -3.6], [-1.8, -5.4]], ore: [[2.4, 0.9]], track: [[-1.4, 0.4], [3.6, 1.6]], fire: [2.4, -2.4], wood: [4.4, -0.4], look: [-1.6, -1.6], follow: 0.25 },
    fz03: { herb: [[-7.4, -6.2]], fire: [-4.6, -3.4], wood: [-9.6, -4.4], look: [-4.4, -6.6], track0: [-11, -3.8], follow: 0.4, spot: [-9.2, 0, -6.6, -6.4, 1.2, -5.6] },
    fz04: { herb: [[3.9, 5.4]], track: [[4.6, 3.6]], fire: [2.2, 3.0], wood: [4.2, 1.6], look: [0.4, 3.8], follow: 0.45, spot: [3.8, -0.5, 4.6, 6.6, 0.6, 6.6] },
    fz06: { fire: [4.4, -0.2], wood: [6.0, -0.4], look: [8.8, -2.9], track0: [12.6, -1.4], follow: 0.45,
      objs: [{ id: 'hutshop', k: '水寨貨棚', box: [6.4, 0, -4.0, 8.0, 1.3, -3.4], to: 'bld-fz06_0', ring: [1.0, 0.55, 0, 0.3] }, { id: 'hutlodge', k: '竹樓借宿', box: [9.8, 0, -3.7, 11.4, 1.3, -3.1], to: 'bld-fz06_1', ring: [0.85, 0.5, 0, 0.3] }], spot: 'fz06_0' },
    fz07: { fire: [-0.8, -2.6], wood: [2.8, 1.0], look: [-0.6, 0.0], track0: [2.6, -2.8], follow: 0.35,
      objs: [{ id: 'pole', k: '沼路標竿（看標竿）', box: [-0.4, 0, 2.2, 0.4, 2.4, 3.0], to: 'site-pole', ring: [0.8, 0.6, 0, 0.1] }], spot: [-0.4, 0, 2.2, 0.4, 2.4, 3.0] },
  };
  // 渡口的船：在甲・腐骨沼時（聽說了渡口才有 grave-ferry 鈕）點土堤西邊那艘系著的船＝搭過去（換到乙・渡口）
  SD.INTER.fuzhao.fuzhao.objs = [{ id: 'ferryboat', k: '沼地渡口的船（搭過去）', box: [-4.9, -0.2, -1.6, -2.3, 0.5, -0.9], to: 'grave-ferry', ring: [1.2, 0.6, 0, 0.1] }];
  FUZHAO.timed.push(['ferry', [['m_punt', -3.6, -1.25, 0.1, { beach: 1 }]]]);
  SD.INTER.fuzhaob = {
    fz02: { ore: [[2.0, -0.6]], fire: [-0.6, -5.0], wood: [0.0, -3.6], look: [-0.4, -0.9], track0: [1.4, -4.0], follow: 0.3, spot: [-2.0, -0.4, 0.8, 3.2, 1.2, 3.6] },
    dukou: { fire: [-9.8, 1.8], wood: [-11.4, -1.4], look: [-9.4, -4.0], track0: [-12.6, 1.6], follow: 0.4,
      objs: [{ id: 'ferryman', k: '沼地渡口（撐篙人）', box: [-6.0, -0.4, -1.7, -3.6, 0.9, -0.9], to: 'bld-dukou_0', ring: [1.1, 0.5, 0, 0.1] }, { id: 'ferryback', k: '搭船回腐骨沼', box: [-9.0, 0, -1.6, -7.8, 1.8, -0.4], to: 'grave-ferry-back', ring: [0.7, 0.5] }], spot: [-6.0, -0.4, -1.7, -3.6, 0.9, -0.9] },
    gucao: { fire: [-0.4, -3.6], wood: [1.0, -4.6], look: [2.0, -2.6], track0: [-0.8, -0.8], follow: 0.45,
      objs: [{ id: 'gushed', k: '沼蠱草棚', box: [8.4, -0.4, 1.0, 10.8, 1.6, 2.6], to: 'bld-gucao_0', ring: [1.4, 0.8, 0, 0.4] }], spot: [8.4, -0.4, 1.0, 10.8, 1.6, 2.6] },
  };
  SD.INTER.jiku = {
    jiku: { look: [2.2, -0.8], follow: 0.12,
      objs: [{ id: 'cave', k: '沉淵祭窟（進入）', box: [-2.0, 0, -7.0, 2.0, 5.2, -4.0], to: 'dun-enter', ring: [2.0, 1.0, 0, 1.4] }] },
  };
})();
