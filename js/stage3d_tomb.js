/* 《山海錄》DEV-ART3-q（E 包）立體場景——墳塚類：亂葬古窯（guyao，外景）、窯外墳場（fenchang）、無名古塚（guzhong，隱，外景）。
 * 須在 js/stage3d_dynsite.js 之後載入（接 SHL_LOCAL3D._x 的 onBuild／onLayout／onFrame；用 js/stage3d_kit.js 的 when、tagsOf）；掛在 SHL_STAGE3D_DATA 的 PAL、STYLE、AREA、INTER、PROPS、TAGS、DISTRICT。
 * 分鏡：docs/design/scene-boards-huiyao-v0.1.md 6.3、6.4、第 9 節 E 包；定案：地城門口有外景（點入口才進）。
 *
 * ・古窯、古塚是地城：外景要等 F 包（DEV-ART3-o）的「到了先停在外景」接上才會在遊戲裡出現。這裡先把擺設表、風格、入口物件做好：
 *   擺設表的 dunGate＝入口（窯口、墓門）的位置、外框、對到的按鈕（dun-enter）、亮環；INTER 的 objs 同一筆（js/ui_local3d_hit.js 的 objsOn 就接得上）。
 *   測試與截圖用 SHL_TOMB3D._t.door(地點, 時辰, 天候)：在目前的立體畫布上直接畫外景（主角站在站位、入口的亮環亮著）。
 * ・窯外墳場不是地城（野外畫面，盜墓的子場景）：現在就能玩。照 SD.DISTRICT.guyao 對到自己的擺設表（古窯口 ↔ 墳場兩張；出口照原本的按鈕 grave-yard、grave-back）。
 *   每一座墳（SHL_GRAVE.list() 的每一筆）畫在坡上一個固定的位置（GSLOT：照名單的順序）：碑（無名碑／手寫碑／夭碑／新墳的木牌）、墳包，
 *   被掘過回填的＝一塊翻過的新土、碑歪了；挖開沒填的、正在挖的＝一個坑、旁邊一堆土、坑裡露出棺蓋（撬開了＝棺蓋斜靠在坑邊）。
 *   點一座墳＝點那座墳的 grave-tile-*（主角先走過去）；還有東西可挖的墳腳下有亮環，空墳沒有；坡上其餘的碑是背景、不可點。
 *   盜墓的動作照舊在右邊那一欄（grave-acts）；按「挖」時主角先走到那座墳前，結算後演揮鎬、土飛（演完才換成結算完的畫面：坑與棺蓋）。原本的墳格（grave-list）收進鍵盤小鈕。
 * ・硬性規定：墳只畫土、碑、棺木的一角、鴉；不畫屍體、不畫肢體。鬧屍時是翻開的土、倒的碑、拖痕、霧。
 * ・出事時（只讀狀態、只影響畫面）：墳場警戒（坡上兩盞燈）、夜巡時段（守墓人提燈沿坡走）、被掘過的墳、鬧屍（S.dyn.ev 的 ev_corpse）、時疫（新墳變多）、
 *   紅霧潮（烏鴉不見、霧帶發紅）、古窯清掉了（窯口不再往外吹灰、夜裡不冒白氣）、墓主不安（S.tombUnrest.fz09.u：墓門縫透綠光、翁仲的影子拉長）。
 * ・擺件名都加 tb 字頭（SD.PROPS 是全場景共用的一張表）。 */
'use strict';

(function () {
  const SD = window.SHL_STAGE3D_DATA, L3 = window.SHL_LOCAL3D, X = L3 && L3._x, S3 = window.SHL_STAGE3D;
  if (!SD || !SD.STYLE || !X || !SD.TERRAIN) return;
  const ART = SD.art, P = (a) => a.map((s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]);
  const R = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), px = (v) => Math.round(v) + 'px';
  const MINE = { guyao: 1, fenchang: 1, guzhong: 1 };
  const CV = {}; const cv = (key, w, h, draw) => CV[key] || (CV[key] = (() => { const c = ART.cnv(w, h); draw(c.getContext('2d'), w, h); return c; })());

  // ================== 色盤 ==================
  const base = SD.PAL.huiyao;
  SD.PAL.guyao = Object.assign({}, base, {   // 灰燼與燒過的暗紅窯磚；地上灰土碎磚
    id: 'guyao', main: '#6a625a', sub: '#3a2a22', accent: '#d8d2c4', bounce: '#5e544a',
    earth: P(['#3e3a36', '#48433e', '#524c46', '#5c564e', '#665f56']), wild: P(['#383430', '#423d38', '#4c4640', '#565048']),
    road: P(['#5e5850', '#68625a', '#726b62', '#7c756a']), grass: ['#4e4a34', '#625c3e', '#767048'],
    brick: ['#2e1a14', '#3c221a', '#4a2c22', '#58362a'], stone: ['#4a4744', '#56524e', '#625e58', '#6e6a62'], wood: ['#2a221c', '#362c24', '#42362c', '#4e4034'],
    dry: ['#4e4632', '#625a3e', '#786e4c', '#8e845c'], bush: ['#2e2e22', '#3c3c2c', '#4c4a36', '#5c5a42'],
  });
  SD.PAL.fenchang = Object.assign({}, base, {   // 枯黃的坡、翻過的黑土、灰白的碑；紙灰的白、燈籠的黃
    id: 'fenchang', main: '#7a7058', sub: '#3a2c20', accent: '#e8e2d0', bounce: '#6a6048',
    earth: P(['#362f27', '#3f372d', '#483f33', '#514739', '#5a4f3f']), wild: P(['#3a3428', '#433c2e', '#4c4434', '#554c3a']),
    road: P(['#54483a', '#5e5142', '#685a4a', '#726352']), grass: ['#5a5232', '#706640', '#867a4c'],
    stone: ['#5a5852', '#6a6860', '#7a776e', '#8a867c'], wood: ['#2e241a', '#3e3022', '#4e3e2c', '#5e4c36'], mud: ['#4e3e30', '#5c4a38', '#6a5640', '#786248'],
    thatch: ['#3a3220', '#4e4428', '#605430', '#726438', '#847440'], brick: ['#2e1a14', '#3c221a', '#4a2c22', '#58362a'],
    dry: ['#5e5432', '#786c40', '#948650', '#ae9e62'], bush: ['#34321e', '#44422a', '#565436', '#686642'],
  });
  SD.PAL.guzhong = Object.assign({}, base, {   // 沼裡的青灰：長苔的石作、黑綠的水、枯黃的蘆葦；一點油燈的黃
    id: 'guzhong', main: '#52604e', sub: '#2a2a22', accent: '#d8b048', bounce: '#46584a',
    earth: P(['#2e3428', '#363e30', '#3e4636', '#46503e', '#505a46']), wild: P(['#2a3026', '#32382c', '#3a4232', '#424a38']),
    road: P(['#4a4e46', '#54584e', '#5e6258', '#686c60']), grass: ['#3e4a2e', '#52603a', '#687648'],
    stone: ['#3e4644', '#4a524e', '#566058', '#626c62'], rock: ['#262a28', '#323634', '#3e4440', '#4a504a', '#585e56', '#686e64'],
    wood: ['#2a2218', '#382e20', '#463a2a', '#544634'], dry: ['#4e4a30', '#62603c', '#787448', '#8e8a56'], bush: ['#22302a', '#2e3e34', '#3c4c40', '#4a5a4c'],
  });

  // ================== 遠景 ==================
  const BD = {
    kilnhill: [['#6e6862', 0.42, 26], ['#5a544e', 0.6, 20], ['#46413c', 0.78, 12]],   // 古窯口：窯後的土坡一層層往後疊，灰濛
    kilnridge: [['#7a7466', 0.4, 20], ['#625c50', 0.58, 14], ['#3e3a34', 0.74, 6]],   // 墳場：坡頂一排塌窯的剪影（最近那層畫成一個個饅頭）
    marshflat: [['#8a9a90', 0.46, 10], ['#6e7e74', 0.6, 8], ['#4e5a52', 0.74, 6]],   // 古塚：沼地平平的、遠處幾棵枯樹
  };
  const bd0 = ART.backdropTex;
  ART.backdropTex = function (kind, w, h) {
    const L = BD[kind]; if (!L) return bd0(kind, w, h);
    const c = ART.cnv(w, h), g = c.getContext('2d'), r = ART.rng(kind.length * 53);
    L.forEach(([col, b, amp], j) => {
      const ph = r() * 10;
      for (let x = 0; x < w; x++) { const y = h * b - amp * (0.5 + 0.5 * Math.sin(x / (60 + j * 23) + ph)) - amp * 0.25 * Math.sin(x / (17 + j * 5) + ph * 2); R(g, x, y, 1, h - y, col); }
      if (kind === 'kilnridge' && j === 2) for (let k = 0; k < 9; k++) {   // 饅頭窯的剪影：半圓、頂上一截斷煙囪、有的塌一角
        const cx = w * (0.06 + k * 0.11 + r() * 0.03), rr = 22 + r() * 18, by = h * b - amp * 0.4, broken = r() < 0.4;
        for (let y = 0; y < rr; y++) { const hw = Math.sqrt(rr * rr - y * y) * 1.2; R(g, cx - hw, by - y, broken && y > rr * 0.5 ? hw : hw * 2, 1, col); }
        if (!broken) R(g, cx - 3, by - rr - 8, 6, 9, col);
        R(g, cx - 5, by - 9, 10, 9, '#17130f');   // 窯口：黑的
      }
      if (kind === 'marshflat' && j === 1) for (let k = 0; k < 7; k++) { const x0 = w * r(), y0 = h * b - amp; R(g, x0, y0 - 30, 2, 30, col); R(g, x0 - 6, y0 - 22, 8, 1, col); R(g, x0 + 2, y0 - 18, 7, 1, col); }
    });
    return c;
  };

  // ================== 風格表 ==================
  SD.STYLE.guyao = { name: '亂葬古窯', pal: 'guyao', wallMap: {}, walls: { brick: 1 }, roofMap: {}, roofs: { shed: 1 }, tileMap: {}, tiles: { thatch: 1 }, postMap: {}, plinth: 'stone',
    ground: 'wild', propMap: {}, flora: ['drygrass', 'deadtree'], props: ['tbkiln', 'tbboards', 'tbbricks', 'tbsherds'],
    light: { tint: 0xc8c4bc, tintK: 0.35, sky: 0x9a968e, skyK: 0.35, fog: 0.85, fogC: 0x8e8880, mist: 0.12, contrast: 1.1, sat: 0.62, ao: 1.35 },
    tall: 1, density: '一排五六座饅頭窯靠著土坡，大小不一、有的塌了一半；窯前空地插滿亂葬的木牌；右下一條坡道往下去墳場',
    landmarks: ['正中最大的窯口（地城入口，最大最黑）', '塌了一半的窯', '一根根歪斜的木牌', '窯磚堆與碎瓷', '右下往墳場的土階與義莊木牌'], backdrop: 'kilnhill' };
  SD.STYLE.fenchang = { name: '窯外墳場', pal: 'fenchang', wallMap: { stone: 'mud', plaster: 'mud' }, walls: { mud: 1 }, roofMap: {}, roofs: { shed: 1 }, tileMap: {}, tiles: { thatch: 1 }, postMap: {}, plinth: 'stone',
    ground: 'wild', propMap: {}, flora: ['drygrass', 'deadtree', 'shrub'], props: ['tbstele', 'tbcoffin', 'tbashfire', 'tbmound'],
    light: { tint: 0xe0d4b8, tintK: 0.22, sky: 0xa8a490, skyK: 0.3, fog: 0.95, fogC: 0x9a9482, mist: 0.06, contrast: 1.12, sat: 0.74, ao: 1.3 },
    tall: 1, density: '一面緩坡上東倒西歪的碑與墳包；坡頂是古窯的剪影；坡腳左邊義莊的窯邊廬，右下小路往上回古窯',
    landmarks: ['碑前有新紙灰的那座墳（有人來掃）', '窯邊廬靠牆的棺木與白布', '坡頂古窯的剪影', '守墓人的燈（夜巡）'], backdrop: 'kilnridge' };
  SD.STYLE.guzhong = { name: '無名古塚', pal: 'guzhong', wallMap: {}, walls: { stone: 1 }, roofMap: {}, roofs: { shed: 1 }, tileMap: {}, tiles: { thatch: 1 }, postMap: {}, plinth: 'stone',
    ground: 'wild', propMap: {}, flora: ['reed', 'deadtree', 'drygrass'], props: ['tbtombdoor', 'tbweng', 'tbpath', 'tbrobhole'],
    light: { tint: 0xc8dcd0, tintK: 0.3, sky: 0x8aa098, skyK: 0.45, fog: 0.62, fogC: 0x8a9e94, mist: 0.32, contrast: 1.0, sat: 0.72, gain: [0.95, 1.0, 0.99], ao: 1.25 },
    tall: 1, density: '沼裡隆起一座圓土丘；正面一道封著的石墓門；墓道往前、兩邊站著缺頭的石翁仲；丘上一個盜洞',
    landmarks: ['封著的石墓門（碑名被鑿掉）', '墓道兩邊殘缺的石翁仲', '丘上的盜洞、竹梯、一盞油燈', '四周的沼水與霧'], backdrop: 'marshflat' };

  // ================== 擺件（SD.PROPS[種類] = (kit, p, seed)；字頭 tb） ==================
  const PR = {};
  const holeM = (c, deep) => c.matC(deep ? 'tbholeD' : 'tbhole', () => new c.T.MeshBasicMaterial({ color: deep ? 0x020202 : 0x16110d, fog: !deep }));
  const brickM = (c) => c.matC('tbbrick', () => c.phong({ map: c.rep('brick'), color: 0xb0a8a0 }));
  const sootM = (c) => c.matC('tbsoot', () => c.phong({ color: 0x1a1614 }));
  function archGeo(T, w, h) { const s = new T.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(-r, h - r); s.absarc(0, h - r, r, Math.PI, 0, true); s.lineTo(r, 0); s.lineTo(-r, 0); return new T.ShapeGeometry(s, 10); }
  // 風吹日曬的木牌：灰白的木紋、一道墨（字看不清）
  const plankM = (c) => c.matC('tbplank', () => c.phong({ map: c.tx(cv('tbplank', 8, 24, (g) => { R(g, 0, 0, 8, 24, '#8e8270'); R(g, 1, 0, 2, 24, '#a09482'); R(g, 6, 0, 1, 24, '#6e6454'); R(g, 3, 3, 2, 13, '#2a2420'); R(g, 0, 22, 8, 2, '#5a5040'); })) }));
  // 圓頂（半球）：貼圖照面積放大（磚要一塊塊的，不要拉成一條條）
  function dome(T, r, a0, a1) { const g = new T.SphereGeometry(r, 16, 8, a0 || 0, a1 || Math.PI * 2, 0, Math.PI / 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * r * (a1 || Math.PI * 2) / (Math.PI * 2), uv.getY(i) * r * 1.6); return g; }
  // 塌了的舊窯（饅頭窯）：[種, x, z, 半徑, 樣子 ok|crack|half|rubble, 入口？, 轉向]：磚砌的矮圓牆＋圓頂、前面一道拱形窯口（黑的）、窯口上方一片燻黑；
  //   crack＝頂上裂、掉了幾塊磚；half＝圓頂塌了一半、塌的那邊一堆碎磚；rubble＝只剩一圈矮牆和磚堆。入口＝正中那座：窯口最大、最黑（不受霧影響）、前面一道磚砌的窯門臉
  PR.tbkiln = (c) => {
    const { T, add, mesh, p, W } = c, r = p[3] || 1.6, st = p[4] || 'ok', gate = !!p[5], rr = ART.rng(c.seed * 7 + 3), br = brickM(c), soot = sootM(c);
    const wallH = r * (st === 'rubble' ? 0.35 : 0.55);
    add(mesh(c.cylU(r, r * 1.06, wallH, 14), br), 0, wallH / 2, 0);
    if (st === 'ok' || st === 'crack') {
      add(mesh(dome(T, r), br), 0, wallH, 0).scale.y = 0.9;
      if (!gate) add(mesh(c.cylU(0.16 * r, 0.2 * r, r * 0.45, 6), br), r * 0.25, wallH + r * 0.95, -r * 0.1);   // 斷了一截的煙囪
    } else if (st === 'half') {
      const d = add(mesh(dome(T, r, 0.4, Math.PI * 1.15), c.matC('tbbrick2', () => c.phong({ map: c.rep('brick'), color: 0xb0a8a0, side: T.DoubleSide }))), 0, wallH, 0); d.scale.y = 0.9;
      const inner = add(mesh(new T.CircleGeometry(r * 0.95, 12), holeM(c)), 0, wallH * 0.98, 0); inner.rotation.x = -Math.PI / 2;
    }
    if (st !== 'ok') for (let i = 0; i < (st === 'crack' ? 3 : 9); i++) {   // 掉下來的磚、碎磚堆
      const a = (st === 'crack' ? 2.2 : 3.6) + rr() * 1.6, d0 = r * (st === 'crack' ? 0.6 : 1.05 + rr() * 0.4), b = add(mesh(new T.BoxGeometry(0.32, 0.12, 0.18), br, false), Math.cos(a) * d0, st === 'crack' ? wallH + r * 0.7 : 0.06 + rr() * 0.12, Math.sin(a) * d0 * 0.6);
      b.rotation.set(rr(), rr() * 3, rr());
    }
    if (st === 'half' || st === 'rubble') { const h = add(mesh(new T.ConeGeometry(r * 0.75, r * 0.5, 7), br), r * 0.9, r * 0.22, r * 0.3); h.rotation.y = rr(); }
    if (st === 'crack') [0.5, -0.4].forEach((a, i) => { const s = add(mesh(new T.PlaneGeometry(0.5, 0.35), soot, false), Math.sin(a) * r * 0.62, wallH + r * 0.55 + i * 0.1, Math.cos(a) * r * 0.62); s.rotation.set(-0.7, a, 0); });
    // 窯口（朝 +z）
    const mw = gate ? r * 0.82 : r * 0.42, mh = gate ? r * 0.9 : r * 0.5;
    if (st !== 'rubble') {
      const z0 = r * 1.06;
      if (gate) {   // 窯門臉：一道磚砌的拱、兩側擋牆，往外凸出一截（入口有分量）
        [-1, 1].forEach((s) => add(mesh(c.boxU(0.5, mh + 0.3, 1.0), br), s * (mw / 2 + 0.25), (mh + 0.3) / 2, z0 + 0.2));
        add(mesh(c.boxU(mw + 1.0, 0.5, 1.0), br), 0, mh + 0.35, z0 + 0.2);
        add(mesh(new T.TorusGeometry(mw / 2 + 0.08, 0.12, 4, 10, Math.PI), c.matC('tbarch', () => c.phong({ color: 0x3a2018 }))), 0, mh - mw / 2, z0 + 0.72);
      }
      const hole = add(mesh(archGeo(T, mw, mh), holeM(c, gate), false, false), 0, 0.01, z0 + (gate ? 0.71 : 0.02));
      if (gate) { const back = add(mesh(c.boxU(mw, mh, 0.9), holeM(c, true), false, false), 0, mh / 2 - 0.05, z0 + 0.2); back.userData.hole = 1; }   // 往裡看還是黑的（從側面也看不到窯壁）
      hole.userData.hole = 1;
      const s = add(mesh(new T.PlaneGeometry(mw * 1.5, mh * 0.8), c.matC('tbsootf', () => c.phong({ color: 0x0e0c0a, transparent: true, opacity: 0.55, depthWrite: false })), false), 0, mh + 0.05 + (gate ? 0.6 : 0), z0 + (gate ? 0.72 : 0.03));
      s.renderOrder = 1;
      if (!W.tbMouths) W.tbMouths = [];
      W.tbMouths.push({ gate, w: mw, h: mh, at: [c.G.position.x, c.G.position.z + z0 + (gate ? 0.71 : 0.02)] });
    }
    for (let i = 0; i < 4; i++) { const a = rr() * 6.28, m = add(c.standee(ART.standTex('tuft', c.pal, c.seed + i), 0.6, 0.4, c.tilt), Math.cos(a) * r * 0.5, wallH + r * 0.7, Math.sin(a) * r * 0.4); m.castShadow = false; }   // 頂上長的草
    c.G.rotation.y = p[6] || 0;
  };
  // 亂葬的木牌：[種, x, z, 根數, 半寬, 半深]：一根根插在地上、歪斜、高矮不一，少數倒在地上；有的釘一張發白的紙
  PR.tbboards = (c) => {
    const { T, add, mesh, p } = c, n = p[3] || 12, rx = p[4] || 3, rz = p[5] || 2, r = ART.rng(c.seed * 11 + 5);
    const wm = plankM(c), pm = c.matC('tbpaper', () => c.phong({ color: 0xd8d2c0 }));
    for (let i = 0; i < n; i++) {
      const x = (r() * 2 - 1) * rx, z = (r() * 2 - 1) * rz, h = 0.6 + r() * 0.6, down = r() < 0.15;
      const b = add(mesh(new T.BoxGeometry(0.2 + r() * 0.1, h, 0.05), wm), x, down ? 0.03 : h / 2 - 0.05, z);
      if (down) b.rotation.set(-Math.PI / 2, r() * 3, 0); else b.rotation.set((r() - 0.5) * 0.4, (r() - 0.5) * 0.6, (r() - 0.5) * 0.45);
      if (!down && r() < 0.35) { const q = add(mesh(new T.PlaneGeometry(0.12, 0.16), pm, false), x, h * 0.6, z + 0.03); q.rotation.copy(b.rotation); }
    }
  };
  // 窯磚堆：[種, x, z, 塊數]
  PR.tbbricks = (c) => {
    const { T, add, mesh, p } = c, n = p[3] || 10, r = ART.rng(c.seed * 3 + 1), br = brickM(c);
    for (let i = 0; i < n; i++) { const lv = i < n * 0.6 ? 0 : 1, b = add(mesh(new T.BoxGeometry(0.34, 0.13, 0.17), br), (r() - 0.5) * 1.1, 0.07 + lv * 0.13, (r() - 0.5) * 0.7); b.rotation.set((r() - 0.5) * 0.4, r() * 3, (r() - 0.5) * 0.4); }
  };
  // 碎瓷：[種, x, z]（一攤青白的碎片、一隻破筐）——拾荒的人在翻
  PR.tbsherds = (c) => {
    const { T, add, mesh } = c, r = ART.rng(c.seed + 21), m1 = c.matC('tbporc', () => c.phong({ color: 0xc8ccc4, specular: 0x666666, shininess: 40 })), m2 = c.matC('tbporc2', () => c.phong({ color: 0x4a6a8a, specular: 0x444444, shininess: 30 }));
    for (let i = 0; i < 14; i++) { const s = add(mesh(new T.CylinderGeometry(0.1, 0.12, 0.03, 5, 1, false, 0, 1.2 + r() * 2), i % 3 ? m1 : m2, false), (r() - 0.5) * 1.3, 0.03, (r() - 0.5) * 0.8); s.rotation.set(r(), r() * 3, r() * 0.5); }
    add(mesh(new T.CylinderGeometry(0.22, 0.17, 0.3, 8, 1, true), c.matC('tbbasket', () => c.phong({ color: 0x6a5230, side: T.DoubleSide }))), 0.7, 0.15, -0.2).rotation.z = 0.5;
  };
  // 土階（古窯口與墳場之間的出口）：[種, x, z, 級數, 往下？]（沿 +x 一級級；旁邊一根木樁掛「義莊」直幅木牌）
  PR.tbsteps = (c) => {
    const { T, add, mesh, p } = c, n = p[3] || 4, down = !!p[4], em = c.matC('tbearth', () => c.phong({ color: 0x5a4a38 })), lip = c.matC('tblip', () => c.phong({ map: c.rep('timber'), color: 0x8a7a68 }));
    for (let i = 0; i < n; i++) { const y = (down ? n - i : i + 1) * 0.12; add(mesh(c.boxU(0.62, y, 1.7), em), -0.4 + i * 0.62, y / 2, 0); add(mesh(new T.BoxGeometry(0.08, 0.08, 1.7), lip, false), -0.4 + i * 0.62 - 0.27, y, 0); }
    const sub = new T.Group(); sub.position.set(-0.7, 0, 1.15); c.G.add(sub);
    add(mesh(new T.BoxGeometry(0.1, 1.9, 0.1), c.dark), -0.7, 0.95, 1.15);
    if (SD.PROPS.sign) SD.PROPS.sign(Object.assign({}, c, { G: sub }), ['sign', 0, 0, 1.25, '義莊', '#4a3a2a', 0, true, 0.75]);
  };
  // 背景的碑群：[種, x, z, 碑的清單 [[dx, dz, 樣子, 歪, 轉, 倒？], …]]；樣子 0 圓頭石碑、1 平頭舊碑、2 木牌、3 斷碑；不可點、沒有亮環（能做事的墳另外畫，見墳場那一段）
  PR.tbstele = (c) => {
    const { T, add, mesh, p } = c, st = c.matC('tbstone', () => c.phong({ map: c.rep('stone'), color: 0xa8a49a })), old = c.matC('tbstoneO', () => c.phong({ map: c.rep('stone'), color: 0x8a8a7c })), wm = c.matC('tbboard', () => c.phong({ map: c.rep('timber'), color: 0xa09080 }));
    const mound = c.matC('tbmoundO', () => c.phong({ color: 0x4a4432 }));
    (p[3] || []).forEach(([dx, dz, kind, tilt, rot, down]) => {
      const G = new T.Group(); G.position.set(dx, 0, dz); G.rotation.y = rot || 0; c.G.add(G);
      const ad = (m, x, y, z) => { m.position.set(x, y, z); G.add(m); return m; };
      if (!down && kind !== 3) { const mm = ad(mesh(new T.SphereGeometry(0.5, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), mound, false), 0, 0, 0.32); mm.scale.set(1, 0.42, 0.75); }   // 坍得平平的舊墳包
      let s;
      if (kind === 0) { s = ad(mesh(c.boxU(0.4, 0.62, 0.12), st), 0, 0.31, 0); ad(mesh(new T.CylinderGeometry(0.2, 0.2, 0.12, 8, 1, false, 0, Math.PI), st), 0, 0.62, 0).rotation.set(Math.PI / 2, 0, Math.PI / 2); }
      else if (kind === 1) s = ad(mesh(c.boxU(0.46, 0.5, 0.14), old), 0, 0.25, 0);
      else if (kind === 2) s = ad(mesh(new T.BoxGeometry(0.2, 0.75, 0.04), wm), 0, 0.33, 0);
      else s = ad(mesh(c.boxU(0.38, 0.28, 0.12), old), 0, 0.14, 0);
      if (down) G.rotation.set(-Math.PI / 2 + 0.05, rot || 0, 0, 'YXZ'), G.position.y = 0.08;
      else G.rotation.set(tilt || 0, rot || 0, (tilt || 0) * 0.6, 'YXZ');
      if (s && kind === 3) ad(mesh(c.boxU(0.38, 0.3, 0.12), old), 0.35, 0.06, 0.2).rotation.set(-1.45, 0.4, 0);   // 斷下來的那半截躺在旁邊
    });
  };
  // 棺木：[種, x, z, 轉向, 樣子 lean 靠牆立著｜flat 平放｜carry 兩人抬著（離地 0.95）]
  PR.tbcoffin = (c) => {
    const { T, add, mesh, p } = c, wm = c.matC('tbcoffin', () => c.phong({ map: c.rep('timber'), color: 0x7a5a48 })), lid = c.matC('tbcoffinL', () => c.phong({ map: c.rep('timber'), color: 0x5a3e30 })), mode = p[4] || 'flat';
    const G = new T.Group(); c.G.add(G);
    const body = mesh(c.boxU(0.5, 0.42, 1.7), wm); body.position.y = 0.21; G.add(body);
    const top = mesh(c.boxU(0.58, 0.1, 1.8), lid); top.position.y = 0.46; G.add(top);
    if (mode === 'lean') { G.rotation.set(-1.28, p[3] || 0, 0, 'YXZ'); G.position.set(0, 0.86, 0.1); }
    else { G.rotation.y = p[3] || 0; if (mode === 'carry') G.position.y = 0.9; }
  };
  // 窯邊廬的白布：[種, x, z, 寬, 高, 轉向]（屋簷下垂的幾條白布、風吹會動）
  PR.tbcloth = (c) => {
    const { T, add, mesh, p, W } = c, w = p[3] || 2, h = p[4] || 1.6, cl = cv('tbcloth', 8, 24, (g) => { R(g, 0, 0, 8, 22, '#e4ded0'); R(g, 5, 0, 3, 18, '#c8c2b4'); R(g, 0, 22, 3, 2, '#e4ded0'); R(g, 0, 0, 8, 1, '#a8a294'); });
    const n = Math.max(2, Math.round(w / 0.5)); for (let i = 0; i < n; i++) { const f = add(c.standee(cl, 0.32, 0.9), -w / 2 + (i + 0.5) * w / n, h - 0.9, 0.02); f.userData.live = 1; W.flags.push(f); }
    c.G.rotation.y = p[5] || 0;
  };
  // 碑前的紙灰與還在燒的紙錢：[種, x, z]（一團灰白的灰、幾張燒著的黃紙，火苗會跳）
  PR.tbashfire = (c) => {
    const { T, add, mesh, W } = c, ash = add(mesh(new T.CircleGeometry(0.32, 9), c.matC('tbash', () => c.phong({ color: 0x8a8680 })), false), 0, 0.02, 0); ash.rotation.x = -Math.PI / 2;
    const r = ART.rng(c.seed + 3); for (let i = 0; i < 6; i++) { const q = add(mesh(new T.PlaneGeometry(0.12, 0.09), c.matC('tbjoss', () => c.phong({ color: 0xc8a848, side: T.DoubleSide })), false), (r() - 0.5) * 0.5, 0.03, (r() - 0.5) * 0.4); q.rotation.set(-Math.PI / 2 + r() * 0.3, 0, r() * 3); }
    const ft = c.tx(ART.standTex('flame', c.pal)), fm = c.phong({ map: ft, emissive: new T.Color(0xffffff), emissiveMap: ft, emissiveIntensity: 1, alphaTest: 0.5, side: T.DoubleSide });
    [0, Math.PI / 2].forEach((a) => { const m = add(mesh(new T.PlaneGeometry(0.3, 0.38), fm, false, false), 0, 0.17, 0); m.rotation.y = a; }); W.fires.push(fm);
  };
  // 白幡：[種, x, z]（一根竹竿、頂上垂一長條白紙幡，會飄）——有人來掃的那座墳
  PR.tbbanner = (c) => {
    const { T, add, mesh, W } = c; add(mesh(new T.CylinderGeometry(0.03, 0.04, 2.6, 5), c.matC('tbbamboo', () => c.phong({ color: 0xa89458 }))), 0, 1.3, 0);
    const cl = cv('tbbanner', 8, 40, (g) => { R(g, 0, 0, 8, 38, '#ece6d8'); R(g, 5, 0, 3, 34, '#cec8ba'); for (let y = 4; y < 34; y += 6) R(g, 0, y, 8, 1, '#bdb6a6'); R(g, 0, 38, 2, 2, '#ece6d8'); R(g, 4, 37, 2, 3, '#ece6d8'); });
    const f = add(c.standee(cl, 0.36, 1.8), 0.2, 0.75, 0.02); f.userData.live = 1; W.flags.push(f);
  };
  // 新墳（時疫時多出來的）：[種, x, z, 轉向]（一堆新翻的黑土、插一塊白木牌、頂上壓一疊白紙）
  PR.tbmound = (c) => {
    const { T, add, mesh, p } = c, m = add(mesh(new T.SphereGeometry(0.6, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2), c.matC('tbfresh', () => c.phong({ color: 0x3e2e22 })), false), 0, 0, 0); m.scale.set(1.15, 0.5, 0.8);
    add(mesh(new T.BoxGeometry(0.2, 0.8, 0.04), c.matC('tbboardN', () => c.phong({ color: 0xc8b898 }))), 0, 0.4, -0.45).rotation.z = 0.06;
    add(mesh(new T.PlaneGeometry(0.3, 0.2), c.matC('tbpaper', () => c.phong({ color: 0xd8d2c0 })), false), 0, 0.32, 0.05).rotation.x = -1.2;
    c.G.rotation.y = p[3] || 0;
  };
  // 骨甕（撿骨的人收殮用）：[種, x, z]（一隻灰黃的甕、甕蓋放在旁邊；旁邊一個掘開的淺坑）——只畫甕與坑，不畫骨
  PR.tburn = (c) => {
    const { T, add, mesh } = c, um = c.matC('tburn', () => c.phong({ color: 0x9a8a6a })); add(mesh(new T.CylinderGeometry(0.17, 0.2, 0.44, 9), um), 0, 0.22, 0);
    add(mesh(new T.CylinderGeometry(0.18, 0.18, 0.05, 9), um), 0.3, 0.03, 0.15);
    const h = add(mesh(new T.CircleGeometry(0.4, 9), holeM(c), false, false), -0.55, 0.02, -0.15); h.rotation.x = -Math.PI / 2; h.scale.set(1, 0.6, 1);
    add(mesh(new T.ConeGeometry(0.32, 0.22, 6), c.matC('tbfresh', () => c.phong({ color: 0x3e2e22 }))), -1.1, 0.11, -0.2);
  };
  // 翻開的土：[種, x, z, 半徑]（鬧屍、野狗刨過：一片黑土、土塊）
  PR.tbsoil = (c) => {
    const { T, add, mesh, p } = c, rr = p[3] || 0.6, r = ART.rng(c.seed * 5 + 7), sm = c.matC('tbsoil', () => c.phong({ color: 0x2e2218, flatShading: true }));
    const f = add(mesh(new T.CircleGeometry(rr, 9), sm, false), 0, 0.025, 0); f.rotation.x = -Math.PI / 2; f.scale.set(1, 0.7, 1);
    for (let i = 0; i < 7; i++) { const a = r() * 6.28, d = rr * (0.5 + r() * 0.7), b = add(mesh(new T.DodecahedronGeometry(0.08 + r() * 0.08, 0), sm, false), Math.cos(a) * d, 0.05, Math.sin(a) * d * 0.7); b.rotation.set(r(), r(), r()); }
  };
  // 拖痕：[種, x, z, 長, 轉向]（兩道平行的深色刮痕，從坑邊往外拖）
  PR.tbtrail = (c) => {
    const { T, add, mesh, p } = c, L = p[3] || 2.4, m = c.matC('tbtrail', () => new T.MeshBasicMaterial({ color: 0x1e1610, transparent: true, opacity: 0.55, depthWrite: false }));
    [-0.16, 0.16].forEach((o) => { const s = add(mesh(new T.PlaneGeometry(0.07, L), m, false, false), o, 0.03, 0); s.rotation.x = -Math.PI / 2; s.renderOrder = 1; });
    c.G.rotation.y = p[4] || 0;
  };
  // 鬼火：[種, x, z, 高]（夜裡才有；一點青綠的光，慢慢飄、忽明忽暗）
  PR.tbwisp = (c) => {
    const { T, W, G, p } = c, geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(3), 3));
    const m = new T.Points(geo, new T.PointsMaterial({ size: 0.55, map: c.tx(ART.dotTex('#a8ffc8', true)), color: 0x9cf0c0, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
    m.frustumCulled = false; m.userData.o3ov = 1; m.userData.live = 1; G.add(m); const h = p[3] || 0.9, ph = c.seed;
    W.anim.push((t) => { m.visible = W.phase === 'night'; if (!m.visible) return; geo.attributes.position.setXYZ(0, Math.sin(t * 0.4 + ph) * 0.6, h + Math.sin(t * 1.1 + ph) * 0.2, Math.cos(t * 0.3 + ph) * 0.3); geo.attributes.position.needsUpdate = true; m.material.opacity = 0.45 + 0.4 * Math.max(0, Math.sin(t * 2.3 + ph) * Math.sin(t * 0.9)); });
  };
  // ---- 古塚 ----
  const mossM = (c) => c.matC('tbmoss', () => c.phong({ map: c.rep('stone'), color: 0x9cac98, flatShading: true }));
  const mossG = (c) => c.matC('tbmossg', () => c.phong({ color: 0x3e5a34 }));
  // 石翁仲：[種, x, z, 樣子 0–6, 轉向]（台座、袍身、拱手持笏；樣子：0 缺頭、1 缺頭缺左臂、2 有頭沒臉、歪、3 腰斷（上半身倒在旁邊）、4 缺頭缺雙臂、陷在泥裡、5 頭掉在腳邊、缺右臂、6 帽子斷一半、往另一邊歪）
  PR.tbweng = (c) => {
    const { T, mesh, p } = c, v = p[3] || 0, sm = mossM(c), mg = mossG(c), r = ART.rng(c.seed * 13 + v);
    const G = new T.Group(); c.G.add(G); const ad = (m, x, y, z, g) => { m.position.set(x, y, z); (g || G).add(m); return m; };
    ad(mesh(c.boxU(0.95, 0.26, 0.75), sm), 0, 0.13, 0);
    const sink = v === 4 ? -0.35 : 0, U = new T.Group(); U.position.y = sink; G.add(U);
    ad(mesh(c.boxU(0.66, 0.95, 0.46), sm), 0, 0.26 + 0.475, 0, U);   // 袍的下半
    const up = new T.Group(); up.position.y = 1.2; if (v === 3) { up.position.set(0.85, 0.2, 0.55); up.rotation.set(0.2, 0.6, Math.PI / 2 - 0.15); G.add(up); } else U.add(up);
    ad(mesh(c.boxU(0.72, 0.72, 0.48), sm), 0, 0.36, 0, up);   // 上身
    if (v !== 1 && v !== 4) ad(mesh(c.boxU(0.18, 0.66, 0.22), sm), -0.44, 0.33, 0.04, up);   // 左臂
    if (v !== 4 && v !== 5) ad(mesh(c.boxU(0.18, 0.66, 0.22), sm), 0.44, 0.33, 0.04, up);   // 右臂
    if (v !== 4) ad(mesh(c.boxU(0.12, 0.5, 0.05), sm), 0, 0.42, 0.27, up).rotation.x = -0.1;   // 笏
    ad(mesh(c.boxU(0.26, 0.12, 0.24), sm), 0, 0.78, 0, up);   // 頸
    if (v === 2 || v === 6) { ad(mesh(c.boxU(0.34, 0.38, 0.32), sm), 0, 1.03, 0, up); ad(mesh(c.boxU(v === 6 ? 0.2 : 0.4, 0.14, 0.36), sm), v === 6 ? -0.08 : 0, 1.28, 0, up); }   // 頭（磨平了臉）、冠
    if (v === 5) ad(mesh(c.boxU(0.34, 0.36, 0.32), sm), 0.62, 0.17, 0.42).rotation.set(0.4, 0.8, 1.2);   // 掉在腳邊的頭
    for (let i = 0; i < 5; i++) ad(mesh(new T.BoxGeometry(0.16 + r() * 0.2, 0.06, 0.08), mg, false), (r() - 0.5) * 0.6, 0.3 + r() * 1.4 + sink, 0.24);   // 苔
    const lean = v === 2 ? 0.14 : v === 6 ? -0.12 : (r() - 0.5) * 0.06; G.rotation.set(0, p[4] || 0, lean);
    (c.W.tbWeng = c.W.tbWeng || []).push(v + ':' + (p[4] || 0).toFixed(2) + ':' + lean.toFixed(2));
  };
  // 墓門：[種, x, z, 門寬, 門高]：兩根石柱、橫楣上一塊碑（名字被鑿掉，只剩框與鑿痕）、兩扇封死的石門（門釘一排排）、門縫（墓主不安時透綠光）、三級石階、兩邊斜出的擋土牆
  PR.tbtombdoor = (c) => {
    const { T, add, mesh, p, W } = c, w = p[3] || 3, h = p[4] || 3, sm = mossM(c), dm = c.matC('tbdoorS', () => c.phong({ map: c.rep('stone'), color: 0x7c8a8a })), mg = mossG(c);
    [-1, 1].forEach((s) => { add(mesh(c.boxU(0.7, h + 0.3, 0.7), sm), s * (w / 2 + 0.35), (h + 0.3) / 2, 0.1); const wing = add(mesh(c.boxU(2.6, h * 0.62, 0.5), sm), s * (w / 2 + 1.7), h * 0.31, -0.3); wing.rotation.y = s * 0.45; });
    add(mesh(c.boxU(w + 2.0, 0.7, 0.9), sm), 0, h + 0.65, 0.1);
    const pl = cv('tbplaque', 36, 14, (g) => { R(g, 0, 0, 36, 14, '#3e4644'); R(g, 1, 1, 34, 12, '#6e7874'); R(g, 3, 3, 30, 8, '#56605c'); const r = ART.rng(17); for (let i = 0; i < 70; i++) R(g, 5 + r() * 26, 3 + r() * 7, 1 + r() * 2, 1, r() < 0.5 ? '#2a302e' : '#8a9490'); R(g, 6, 5, 2, 4, '#262c2a'); R(g, 28, 4, 2, 5, '#262c2a'); });
    const pm = add(mesh(new T.PlaneGeometry(2.1, 0.8), c.matC('tbplaque', () => c.phong({ map: c.tx(pl) })), false), 0, h + 0.66, 0.56);
    pm.userData.plaque = 1;
    [-1, 1].forEach((s) => { add(mesh(c.boxU(w / 2 - 0.03, h, 0.28), dm), s * (w / 4), h / 2, 0.05); for (let y = 0.5; y < h - 0.2; y += 0.55) for (let x = 0.25; x < w / 2 - 0.15; x += 0.42) add(mesh(new T.SphereGeometry(0.05, 5, 3), dm, false), s * x, y, 0.21); });
    const seam = c.matC('tbseam', () => new T.MeshBasicMaterial({ color: 0x5cff9a, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    const sm2 = add(mesh(new T.PlaneGeometry(0.1, h - 0.1), seam, false, false), 0, h / 2, 0.21); sm2.renderOrder = 3; sm2.userData.live = 1;
    const glow = add(mesh(new T.PlaneGeometry(1.4, h + 0.6), c.matC('tbseamG', () => new T.MeshBasicMaterial({ map: c.tx(ART.beamTex()), color: 0x3cff80, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false })), false, false), 0, h / 2, 0.24);
    glow.renderOrder = 3; glow.userData.live = 1;
    W.tbSeam = [seam, glow.material];
    for (let i = 0; i < 3; i++) add(mesh(c.boxU(w + 0.8 + i * 0.5, 0.16, 0.55), sm), 0, 0.08 - i * 0.04, 0.5 + i * 0.5);   // 石階
    const r = ART.rng(9); for (let i = 0; i < 8; i++) add(mesh(new T.BoxGeometry(0.2 + r() * 0.3, 0.07, 0.1), mg, false), (r() - 0.5) * (w + 1.6), h + 0.3 + r() * 0.5, 0.58);
  };
  // 墓道：[種, x, z0, z1, 寬]（一塊塊青石板，縫裡長草、有的翹起、有的裂了）
  PR.tbpath = (c) => {
    const { T, add, mesh, p } = c, [, , z0, z1, w] = p, sm = mossM(c), r = ART.rng(c.seed + 77); c.G.position.z = 0;
    for (let z = z0; z < z1; z += 0.92) for (let x = -w / 2 + 0.4; x < w / 2; x += 0.8) { if (r() < 0.06) continue; const s = add(mesh(c.boxU(0.74, 0.12, 0.84), sm, false), x + (r() - 0.5) * 0.06, 0.03, z + 0.42); s.rotation.set((r() - 0.5) * 0.06, (r() - 0.5) * 0.08, (r() - 0.5) * 0.08); }
  };
  // 盜洞：[種, x, z, 轉向]：一堆新翻的土、土裡一個黑洞、一架竹梯斜插出來、一根竿子吊著一盞油燈（白天熄著，夜裡點上）、丟在旁邊的鏟子與一盤繩
  PR.tbrobhole = (c) => {
    const { T, add, mesh, p, W } = c, em = c.matC('tbsoil', () => c.phong({ color: 0x2e2218, flatShading: true })), bam = c.matC('tbbamboo', () => c.phong({ color: 0xa89458 }));
    const heap = add(mesh(new T.ConeGeometry(0.9, 0.65, 8), em), 0.9, 0.3, -0.3); heap.scale.z = 0.8;
    const h = add(mesh(new T.CircleGeometry(0.5, 10), holeM(c, true), false, false), 0, 0.06, 0.1); h.rotation.x = -Math.PI / 2 + 0.35; h.scale.set(1, 0.75, 1);
    const lad = new T.Group(); lad.position.set(-0.05, 0, 0.1); lad.rotation.set(-0.45, 0.2, 0.15); c.G.add(lad);
    [-0.2, 0.2].forEach((x) => { const s = mesh(new T.CylinderGeometry(0.03, 0.03, 2.2, 5), bam); s.position.set(x, 0.6, 0); lad.add(s); });
    for (let y = -0.2; y < 1.6; y += 0.3) { const s = mesh(new T.BoxGeometry(0.42, 0.03, 0.03), bam); s.position.set(0, y, 0); lad.add(s); }
    add(mesh(new T.CylinderGeometry(0.035, 0.04, 2.0, 5), c.dark), -0.8, 1.0, -0.2).rotation.z = 0.18;
    add(mesh(new T.BoxGeometry(0.5, 0.03, 0.03), c.dark), -0.6, 1.95, -0.2);
    const lm = c.matC('tblamp', () => c.phong({ color: 0x8a6a30, emissive: new T.Color(0xffb048), emissiveIntensity: 0 }));
    add(mesh(new T.BoxGeometry(0.01, 0.3, 0.01), c.dark, false), -0.42, 1.8, -0.2); add(mesh(new T.CylinderGeometry(0.08, 0.1, 0.16, 6), lm, false), -0.42, 1.58, -0.2);
    W.tbLamp = lm;
    // 丟著的鏟子、一盤繩（前人留下的）
    const sh = new T.Group(); sh.position.set(1.0, 0.06, 0.75); sh.rotation.set(-Math.PI / 2 + 0.08, 0, 0.9); c.G.add(sh);
    const hd = mesh(new T.CylinderGeometry(0.025, 0.025, 1.1, 5), c.wood); hd.position.y = 0.55; sh.add(hd); const bl = mesh(new T.BoxGeometry(0.22, 0.28, 0.02), c.matC('tbiron', () => c.phong({ color: 0x4a4a48 }))); bl.position.y = -0.1; sh.add(bl);
    add(mesh(new T.TorusGeometry(0.18, 0.04, 4, 10), c.matC('tbrope', () => c.phong({ color: 0x8a7650 }))), 1.55, 0.05, 0.2).rotation.x = -Math.PI / 2;
    c.G.rotation.y = p[3] || 0;
  };
  // 遠處的拾屍棚（背景、不可點）：[種, x, z]（一個樹枝搭的黑棚、棚前一小堆火）
  PR.tbfarfire = (c) => {
    const { T, add, mesh, W } = c, dk = c.matC('tbshed', () => c.phong({ color: 0x1e1a16 }));
    const rf = add(mesh(new T.BoxGeometry(1.8, 0.06, 1.2), dk), 0, 1.1, 0); rf.rotation.x = 0.4; [-0.8, 0.8].forEach((x) => add(mesh(new T.BoxGeometry(0.06, 1.2, 0.06), dk), x, 0.6, 0.4));
    const ft = c.tx(ART.standTex('flame', c.pal)), fm = c.phong({ map: ft, emissive: new T.Color(0xffffff), emissiveMap: ft, emissiveIntensity: 1, alphaTest: 0.5, side: T.DoubleSide });
    [0, Math.PI / 2].forEach((a) => { const m = add(mesh(new T.PlaneGeometry(0.4, 0.5), fm, false, false), 0.2, 0.22, 0.9); m.rotation.y = a; }); W.fires.push(fm);
  };
  Object.keys(PR).forEach((k) => { SD.PROPS[k] = (kit, p, seed) => PR[k](Object.assign({}, kit, { p, seed })); });

  // ================== 擺設表 ==================
  // ---------- 亂葬古窯・古窯口（guyao，地城外景）：上半一排饅頭窯靠著土坡；正中最大一座的窯口＝地城入口（重心）；窯前空地亂插木牌；右下土階往下去墳場 ----------
  const GUYAO = {
    style: 'guyao', pal: 'guyao', ground: { x0: -24, z0: -22, w: 48, d: 38 }, batch: 1,
    cam: { target: [0, 0, -2.0], pitch: 40, fov: 26, width: 23, follow: 0.25 },
    grade: { gain: [1.0, 0.98, 0.96], sat: 0.85, fill: 1.0 },
    levels: [{ k: 'mound', at: [0, -13.4], rr: [24, 5.4], h: 2.8, top: 0.3 }, { k: 'mound', at: [12.6, 7.4], rr: [5.4, 4.2], h: -0.9 }, { k: 'mound', at: [-15, 3], rr: [5, 4], h: 0.6 }],
    patches: [{ at: [0, -3.4], r: [4.2, 2.2], col: ['#2e2a26', '#383430', '#26221e'], k: 0.6 }, { at: [-5, -1.6], r: [3, 2], col: ['#4a4440', '#3a3632'], k: 0.4 }],   // 窯口前一片燻黑的地
    forest: [
      { zones: [[-11, -2, 4, 3], [9, -1.6, 4, 3], [-4, 4.6, 6, 2], [6, 5.6, 4, 2], [-15, 6, 4, 3], [15, 0, 3, 3]], n: 70, kinds: [['drygrass', 0.95, 0.62]], size: [0.6, 1.2], gap: 0.6, sway: 0.08, tilt: 1, lean: 0.05, shadow: false, seed: 61, vars: 3 },
      { zones: [[-17, -5, 3, 3], [17, -6, 3, 3]], n: 4, kinds: [['deadtree', 2.5, 3.5]], size: [0.8, 1.1], gap: 2.4, seed: 63 },
    ],
    clear: [[0, -2.6, 2.2], [-1.8, 0.8, 1.2]],
    props: [
      ['tbkiln', 0, -6.4, 2.7, 'ok', 1], ['tbkiln', -6.4, -7.4, 1.9, 'crack', 0, 0.15], ['tbkiln', -10.9, -8.0, 1.5, 'half', 0, 0.3], ['tbkiln', 6.2, -7.2, 2.0, 'half', 0, -0.2],
      ['tbkiln', 10.6, -8.2, 1.4, 'ok', 0, -0.35], ['tbkiln', -14.6, -9.2, 1.2, 'rubble', 0, 0.4], ['tbkiln', 14.6, -9.6, 1.1, 'crack', 0, -0.5],
      ['tbbricks', -3.7, -3.8, 12], ['tbbricks', 3.9, -4.0, 9], ['tbbricks', -8.6, -4.6, 8], ['tbbricks', 8.8, -4.8, 10], ['tbbricks', 12.4, -2.4, 6],
      ['tbboards', -6.4, -0.6, 16, 2.6, 1.8], ['tbboards', 5.8, -0.8, 14, 2.4, 1.6], ['tbboards', -2.6, 2.6, 6, 1.4, 0.8], ['tbboards', 9.6, 1.8, 6, 1.4, 1.0],
      ['tbsherds', -4.4, 0.0], ['deadtree', -12.2, -3.2], ['deadtree', 12.8, -4.0], ['rock', 3.0, 3.6, 0.4], ['rock', -12.6, 4.6, 0.5],
    ],
    timed: [['!redmist', [['crowpair', 0.5, -6.6], ['crows', 6.2, -7.2, [[-0.5, 2.95, 0.2], [0.3, 2.85, 0.5], [0.9, 2.5, 0.4]], 0, 2, 5], ['crows', -6.4, -7.4, [[0.2, 3.0, 0.1], [-0.5, 2.8, 0.4]], 0, 2, 5]]]],
    streets: [[[0, -3.4], [0.4, -1.0], [1.8, 1.2], [5.0, 2.6], [8.6, 3.4], [11.8, 5.0]], [[0.4, -1.0], [-3.0, 0.8], [-7.4, 1.6], [-12, 2.4], [-24, 2.0]]].map((p, i) => [p[0], p[p.length - 1], i ? 0.5 : 0.8, p]),
    puddles: [], lights: [], smoke: [],
    spots: { guyao: { at: [0, -4.6], stand: [-1.8, 0.8], top: 4.6 } },
    hub: [-1.8, 0.8], routes: { guyao: [[-1.8, 0.8], [-1.8, 0.8]] }, reach: 1.3,
    // 地城入口（F 包的外景表登記這一筆）：窯口的外框、站位、對到的按鈕、亮環
    dunGate: { id: 'kilnmouth', k: '窯口（進古窯）', at: [0, -2.9], box: [-2.9, 0, -9.2, 2.9, 4.0, -2.8], to: 'dun-enter', ring: [1.6, 0.85, 0, 3.5] },
    // 背景人：①拾荒的人蹲著翻碎瓷（一人一物）；②兩個破曉營的老卒在木牌間找名字（一個指著、一個背著手看）；③窯口往外吹灰（W.tbDust）、烏鴉
    crowd: [[-4.0, 0.55, 'squat:drunk:1:wrap', 'day|dusk|dawn', 'scav', [900, 2]], [5.0, -0.2, 'point:veteran:0', 'day|dawn', 'roster', [1600, 2]], [6.0, -1.3, 'back:veteran', 'day|dawn', 'roster']],
  };

  // ---------- 窯外墳場（fenchang）：一面緩坡、碑東倒西歪；坡頂是古窯的剪影；坡腳左邊義莊的窯邊廬；重心＝碑前有新紙灰的那座墳 ----------
  // 每一座墳（SHL_GRAVE.list() 的第 i 筆）在 GSLOT[i]：前 16 座照資料的初始順序（無名碑多在後排、手寫碑與夭碑在中間、有親人的兩座在前排），之後的 NPC 新墳從前排兩側往後補
  const GSLOT = (() => {
    const zr = { '-2.6': -2.2, '-5.4': -4.3, '-8.2': -6.4, '-11': -8.5, '-13.6': -10.2, '-16': -11.2, '0': -0.2 }, r = ART.rng(909);
    return [[-8.6, -8.2], [-2.6, -8.2], [3.4, -8.2], [9.4, -8.2], [-10.1, -5.4], [-4.1, -5.4], [1.9, -5.4], [7.9, -5.4], [-8.6, -2.6], [9.4, -2.6],
      [-7.1, -5.4], [4.9, -5.4], [-2.6, -2.6], [3.4, -2.6], [0.4, -8.2], [-1.1, -5.4],
      [-5.6, -2.6], [6.4, -2.6], [-5.6, -8.2], [6.4, -8.2], [10.9, -5.4], [-7.4, 0], [7.6, 0], [-7.1, -11], [-4.1, -11], [-1.1, -11], [1.9, -11], [4.9, -11], [7.9, -11],
      [-10.1, -11], [10.9, -11], [-8.6, -13.6], [-5.6, -13.6], [-2.6, -13.6], [0.4, -13.6], [3.4, -13.6], [6.4, -13.6], [9.4, -13.6], [-11.6, -8.2], [12.4, -8.2],
      [-7.1, -16], [-4.1, -16], [-1.1, -16], [1.9, -16], [4.9, -16], [7.9, -16], [-10.1, -16], [10.9, -16], [-11.6, -13.6], [12.4, -13.6], [-13.1, -11], [13.9, -11],
      [-13.1, -5.4], [13.9, -5.4], [-11.6, -2.6], [12.4, -2.6]].map(([x, z], i) => [Math.round((x + (i === 12 ? 0 : (r() - 0.5) * 0.9)) * 100) / 100, Math.round((zr[String(z)] + (i === 12 ? 0 : (r() - 0.5) * 0.7)) * 100) / 100]);   // 一排排的墳位抖開（不排成一直線）；重心那座（第 13 座）不動
  })();
  // 背景的碑：在墳位之間的空處撒（離任何墳位 1.1 以內的不放）；樣子、歪斜、倒、轉都照種子
  const DECOR = (() => {
    const r = ART.rng(4242), out = [];
    for (let z = -10.8; z <= -1.0; z += 1.05) for (let x = -14; x <= 14; x += 1.4) {
      const q = [x + (r() - 0.5) * 0.9, z + (r() - 0.5) * 0.6];
      if (r() < 0.3 || GSLOT.some((s) => Math.hypot(s[0] - q[0], s[1] - q[1]) < 1.15) || (Math.abs(q[0]) < 1.6 && q[1] > -4) || (q[0] < -8 && q[1] > -1.5) || (q[0] > 8.5 && q[1] > -1)) continue;
      const kind = r() < 0.35 ? 2 : r() < 0.5 ? 0 : r() < 0.6 ? 1 : 3;
      out.push([q[0], q[1], kind, (r() - 0.5) * 0.5, (r() - 0.5) * 0.8, r() < 0.14]);
    }
    return out;
  })();
  const FENCHANG = {
    style: 'fenchang', pal: 'fenchang', ground: { x0: -24, z0: -24, w: 48, d: 40 }, batch: 1,
    cam: { target: [0, 0, -6.2], pitch: 35, fov: 26, width: 23, follow: 0.12 },
    grade: { gain: [1.02, 1.0, 0.95], sat: 0.85, fill: 1.0 },
    levels: [{ k: 'mound', at: [0, -15], rr: [28, 12], h: 2.0, top: 0.15 }, { k: 'mound', at: [12.6, 6.6], rr: [4.8, 3.6], h: 0.5 }],
    blds: { yz_hut: { x: -9.8, z: 0.4, w: 3.4, d: 2.2, h: 1.85, wall: 'mud', roof: ['shed', 0.85, 0.3], tile: 'thatch', posts: 'wood', door: 'plain', wins: 1 } },   // 義莊的窯邊廬（背景的建築；歸還等事在右邊那一欄，點這間＝歸還）
    forest: [
      { zones: [[-12, -10, 3, 4], [12, -10, 3, 4], [0, -4.2, 2, 0.8], [-3, 2.8, 5, 1.2], [4, 3.6, 4, 1.4], [-14, 4.6, 4, 2], [15, 1, 3, 2]], n: 90, kinds: [['drygrass', 0.95, 0.62]], size: [0.6, 1.2], gap: 0.6, sway: 0.08, tilt: 1, lean: 0.05, shadow: false, seed: 71, vars: 3 },
      { zones: [[-15.6, -6, 2, 3], [15.4, -7, 2, 3], [-13.6, -14, 2, 2]], n: 4, kinds: [['deadtree', 2.5, 3.5]], size: [0.8, 1.15], gap: 2.6, seed: 73 },
    ],
    fog: [{ at: [0, -10], w: 30, d: 4, y: 0.4, k: 0.3, drift: [0.012, 0], seed: 21 }, { at: [-4, -4.6], w: 22, d: 3, y: 0.3, k: 0.22, drift: [-0.01, 0.002], seed: 23 }],
    clear: [[0.4, 1.0, 1.4], [2.9, 2.3, 1.0], [5.4, 1.4, 0.8]],
    props: [
      ['tbstele', 0, 0, DECOR], ['tbkiln', -8.6, -13.0, 1.8, 'half', 0, 0.3], ['tbkiln', -2.4, -13.6, 2.2, 'ok', 0], ['tbkiln', 3.8, -13.2, 1.7, 'crack', 0, -0.2], ['tbkiln', 9.8, -12.8, 1.4, 'half', 0, -0.4], ['tbkiln', -13.8, -12.4, 1.2, 'rubble', 0, 0.2], ['tbkiln', 14.4, -12.6, 1.1, 'crack', 0, -0.3],
      ['tbcoffin', -7.5, 1.65, -0.25, 'lean'], ['tbcoffin', -6.8, 1.8, 0.12, 'lean'], ['tbcoffin', -11.8, 2.4, 1.45, 'flat'], ['tbcloth', -9.8, 1.52, 2.6, 1.75],
      ['tburn', -12.6, -3.4], ['tbsoil', 12.2, -6.6, 0.7], ['deadtree', -15.0, -1.2], ['rock', 3.2, 1.6, 0.3], ['rock', 1.6, 4.6, 0.45], ['tbwisp', -6.2, -9.6, 0.9], ['tbwisp', 7.2, -10.2, 1.1],
    ],
    timed: [
      ['!redmist', [['crowpair', -3, -9], ['crows', 12.2, -9.6, 5, 0, 2, 5]]],
      ['kinok', [['tbbanner', -3.2, -2.4]]], ['kinok day|dusk', [['tbashfire', -2.3, -1.65]]],   // 重心：那座墳插著白幡；①有人在墳前燒紙（那座墳被挖過就不來了）
      ['day !corpse', [['tbcoffin', -5.3, 0.25, 1.2, 'carry']]],   // ②義莊兩個人抬棺上坡
      ['alert', [['lamppost', -4.2, -10.4], ['lamppost', 5.4, -10.6]]],   // 警戒：坡上兩盞燈
      ['plague', [['tbmound', -12.2, -0.8, 0.2], ['tbmound', -4.4, 0.9, -0.3], ['tbmound', 4.2, 0.9, 0.25], ['tbmound', 11.0, -0.4, -0.15], ['tbmound', 12.4, -4.0, 0.1]]],   // 時疫：坡腳一排新墳
      ['corpse', [['tbsoil', -4.2, -6.6, 0.9], ['tbsoil', 2.6, -9.6, 0.8], ['tbsoil', 6.0, -4.0, 0.7], ['tbtrail', -3.4, -4.6, 3.0, 0.5], ['tbtrail', 4.2, -2.6, 2.6, -0.7],
        ['tbstele', 0, 0, [[-1.6, -6.9, 0, 0, 0.3, 1], [5.0, -6.8, 1, 0, -0.4, 1], [-6.8, -3.9, 2, 0, 1.2, 1], [8.0, -9.6, 0, 0, 0.2, 1]]]]],   // 鬧屍：翻開的土、拖痕、倒的碑（霧在 W.fogK）
    ],
    streets: [[[0.4, 1.2], [-1.0, -1.4], [-0.4, -3.8], [0.8, -6.6], [0.2, -9.6], [0.6, -13]], [[0.4, 1.2], [-3.4, 1.4], [-7.0, 2.6], [-10.6, 3.0]], [[0.4, 1.2], [4.0, 2.2], [7.6, 3.0], [11.0, 4.0], [13.6, 6.0]]].map((p, i) => [p[0], p[p.length - 1], i ? 0.5 : 0.45, p]),
    puddles: [], lights: [[-9.2, 1.6, 1.8, 0xffb060, 0.7, 4, 1]], smoke: [[-2.3, 0.5, -1.65, 0.2]],
    spots: { fenchang: { at: [0.4, 0.8], stand: [0.4, 0.9], top: 1.6 } },
    hub: [0.4, 0.9], routes: { fenchang: [[0.4, 0.9], [0.4, 0.9]] }, reach: 1.3,
    // 背景人：守墓人白天在窯邊廬門口；①婦人蹲在新墳前燒紙；②義莊兩個人抬棺上坡（白衣）；③撿骨的蹲在坑邊收殮（只有甕）；④野狗（剪影）在刨土；夜裡另有提燈巡坡的守墓人（W.tbPatrol）
    crowd: [[-8.2, 2.35, 'armsfold:elder', 'yz', 'keeper'], [-1.65, -1.3, 'squat:crone:1', 'kinok day|dusk', 'mourn', [1300, 2]],
      [-6.2, 0.75, 'side:cook:1', 'day !corpse', 'coffin', [500, 2]], [-4.4, -0.2, 'side:cook:1', 'day !corpse', 'coffin', [500, 2]],
      [-11.8, -2.75, 'squat:elder:0:wrap', 'day|dusk', 'bone', [1700, 2]], [11.6, -5.9, 'beast:wolf:0', '!night !alert', 'dog']],
  };

  // ---------- 無名古塚（guzhong，隱，地城外景）：沼裡一座圓土丘占上半；正面封著的石墓門（重心）；墓道往鏡頭延伸、兩邊殘缺的石翁仲；丘右邊一個盜洞 ----------
  const GUZHONG = {
    style: 'guzhong', pal: 'guzhong', ground: { x0: -24, z0: -24, w: 48, d: 40 }, batch: 1,
    cam: { target: [0, 0, -4.4], pitch: 40, fov: 26, width: 24, follow: 0.2 },
    grade: { gain: [0.98, 1.0, 0.98], sat: 0.9, fill: 1.05 },
    levels: [{ k: 'mound', at: [0, -10.4], rr: [9, 6], h: 3.6, top: 0.15 }],
    water: [
      { pts: [[-24, -5], [-15, -3.6], [-9.2, -0.6], [-8.4, 3.4], [-11, 8], [-18, 11.5]], w: 7.5, depth: 0.5, bank: 1.1, flow: 0, kind: 'marsh', col: ['#1e2a22', '#34443a'] },
      { pts: [[24, -6], [15, -3.4], [9.4, -0.2], [8.6, 4.0], [11, 8.4], [19, 12]], w: 7, depth: 0.5, bank: 1.1, flow: 0, kind: 'marsh', col: ['#1e2a22', '#34443a'] },
    ],
    patches: [{ at: [0, -8.6], r: [7.5, 4.4], col: ['#3a4630', '#46543a', '#2e3a28'], k: 0.6 }],
    forest: [
      { zones: [[-6.2, 1.0, 1.4, 3.4], [6.2, 1.6, 1.4, 3.2], [-12, -6, 3, 2], [12, -6.4, 3, 2], [-5.2, 6.4, 2, 1.4], [5.4, 6.4, 2, 1.4]], n: 46, kinds: [['reed', 0.9, 1.35]], size: [0.7, 1.15], gap: 0.5, sway: 0.08, tilt: 0.8, shadow: false, seed: 81 },
      { zones: [[0, -9.6, 7, 4], [-4.6, 4.2, 1.2, 2], [4.6, 4.6, 1.2, 2]], n: 60, kinds: [['drygrass', 0.95, 0.62]], size: [0.6, 1.1], gap: 0.55, sway: 0.06, tilt: 1, shadow: false, seed: 83, vars: 3 },
      { zones: [[-15, -9, 3, 3], [15.5, -9.4, 3, 3], [-16, 4, 2, 2]], n: 5, kinds: [['deadtree', 2.5, 3.5]], size: [0.8, 1.2], gap: 2.4, seed: 85 },
    ],
    fog: [{ at: [-9, 1], w: 12, d: 6, y: 0.3, k: 0.75, drift: [0.015, 0.003], seed: 31 }, { at: [9, 1.5], w: 12, d: 6, y: 0.3, k: 0.75, drift: [-0.014, 0.002], seed: 33 },
      { at: [0, -4.2], w: 26, d: 3, y: 0.55, k: 0.45, drift: [0.01, 0], seed: 35 }, { at: [0, 7], w: 30, d: 3, y: 0.3, k: 0.5, drift: [-0.01, 0], seed: 37 }],
    clear: [[0, 0.6, 1.6], [0, 3.6, 1.2], [-4.6, -6.0, 1.2], [-3.6, 1.4, 0.8]],
    props: [
      ['tbtombdoor', 0, -4.85, 3.0, 3.0], ['tbpath', 0, -4.0, 5.4, 2.4],
      ['tbweng', -2.9, -2.5, 0, 0.12], ['tbweng', -3.1, 0.2, 3, -0.05], ['tbweng', -2.8, 2.9, 5, 0.25], ['tbweng', 2.9, -2.6, 2, -0.15], ['tbweng', 2.7, -0.1, 1, 0.08], ['tbweng', 3.1, 2.6, 6, -0.3], ['tbweng', 3.0, 5.0, 4, 0.4],
      ['tbrobhole', -4.8, -6.6, 0.35], ['tbsoil', -3.6, 1.4, 0.55], ['tbfarfire', -15.5, -8.6], ['rock', -5.0, -3.6, 0.5], ['rock', 5.4, -3.2, 0.4],
    ],
    timed: [['!redmist', [['crowpair', 7, -8]]]],
    streets: [],   // 墓道是石板（tbpath），地上不畫車轍
    puddles: [], lights: [[-15.3, 0.6, -7.8, 0xff8a40, 0.6, 3, 1]], smoke: [],
    spots: { guzhong: { at: [0, -5.2], stand: [0, 3.8], top: 4.4 } },
    hub: [0, 3.8], routes: { guzhong: [[0, 3.8], [0, 3.8]] }, reach: 1.3,
    dunGate: { id: 'tombdoor', k: '墓門（進古塚）', at: [0, -4.4], box: [-2.4, 0, -5.4, 2.4, 4.0, -4.2], to: 'dun-enter', ring: [1.9, 0.95, 0, 1.9] },
    // 幾乎沒有人：白天只有盜洞旁丟著的鏟子、繩、熄了的燈；夜裡發丘門的摸金頭蹲在洞邊貼地聽，燈點上；遠處拾屍棚一點火
    crowd: [[-3.9, -5.6, 'squat:hatman:0', 'night', 'faqiu', [2200, 2]]],
  };
  SD.AREA.guyao = GUYAO; SD.AREA.fenchang = FENCHANG; SD.AREA.guzhong = GUZHONG;

  // 地城外景（DEV-ART3-o 的通用登記）：到了古窯、古塚門口（還沒進去）先畫這兩張；入口＝dunGate（INTER 的 objs 同一筆，點了＝dun-enter）
  SD.DUNGATE = SD.DUNGATE || {};
  SD.DUNGATE.guyao = 'guyao'; SD.DUNGATE.guzhong = 'guzhong';

  // ================== 大地方分區：古窯口 ↔ 墳場（js/ui_local3d_exit.js；出口照原本的按鈕 grave-yard／grave-back，畫成土階與「義莊」木牌） ==================
  SD.DISTRICT = SD.DISTRICT || {};
  SD.DISTRICT.guyao = { name: '亂葬古窯',
    parts: { guyao: { area: 'guyao', name: '古窯口', at: [0, 0] }, fenchang: { area: 'fenchang', name: '窯外墳場', at: [1, 0] } },
    exits: [{ from: 'guyao', to: 'fenchang', act: 'grave-yard', side: 'e', out: [0.8, 0.6], at: [8.6, 2.6], label: '窯外墳場', look: 'tb', down: 1 },
      { from: 'fenchang', to: 'guyao', act: 'grave-back', side: 'e', out: [0.8, 0.6], at: [9.2, 1.4], label: '亂葬古窯', look: 'tb' }] };

  // ================== 互動物件（js/ui_local3d_hit.js）==================
  // 古窯口、古塚是地城門口：門口只有「進」「探查」（翻找）與墳場、盜洞的鈕，沒有營地、柴（資料沒有：不畫成可點的樣子）
  SD.INTER.guyao = { guyao: { look: [-4.8, 1.6], follow: 0.25, objs: [GUYAO.dunGate] } };
  SD.INTER.guzhong = { guzhong: { look: [-3.6, 1.4], follow: 0.2,
    objs: [GUZHONG.dunGate, { id: 'robhole', k: '盜洞（發丘門探洞）', box: [-5.6, 0, -7.2, -4.0, 1.4, -6.0], to: 'grave-hole', ring: [0.95, 0.6, 0, 0.5] }] } };
  SD.INTER.fenchang = { fenchang: { fire: [2.9, 2.3], wood: [5.4, 1.4], look: [-3.0, 2.4], follow: 0.12,
    objs: [{ id: 'yzhut', k: '義莊窯邊廬（歸還）', at: 'yz_hut', to: 'grave-ret', ring: [1.3, 0.6, 0, 0.9] }] } };

  // ================== 何時（只讀狀態、只影響畫面） ==================
  const G = () => window.SHL, TM = () => window.SHL_TIME;
  function flags(W, S) {
    const f = { night: W.phase === 'night' };
    try {
      const t = S.t, tm = TM(), ev = tm && tm.wxEventAt ? tm.wxEventAt(t) : null;
      f.redmist = !!(ev && ev.kind === 'redmist' && ev.phase === 'strike');
      f.plague = (window.SHL_EVT && window.SHL_EVT.live ? window.SHL_EVT.live() : []).some((e) => e.key === 'plague');
      f.corpse = ((S.dyn || {}).ev || []).some((e) => e.key === 'ev_corpse' && e.state === 'open');
      const y = S.yard && S.yard.yk02, GV = window.SHL_GRAVE;
      if (y && GV && tm) {
        const wd = tm.wdayOf(t), hr = Math.floor((t - wd * 1440) / 60);
        f.alert = GV.alertOn(wd);
        f.patrol = W.phase === 'night' && GV.patrolWin(wd).includes(hr) && y.bribe !== wd;
        const mod = tm.minOfDay(t), NP = window.SHL_NPC, gone = y.keeper === 'dead' || !!(NP && NP.vacant && NP.vacant('np_keeper'));
        f.yz = !gone && mod >= GV.C.YZ_HOURS[0] && mod < GV.C.YZ_HOURS[1];
        const gs = (S.graves && S.graves.yk02) || [], kin = gs[12];
        f.kinok = !!kin && kin.state === 'intact' && !(y.cur && y.cur.g === kin.id);
      } else f.kinok = true;
      const dr = S.dun && S.dun.guyao; f.cleared = !!(dr && dr.cleared);
      f.u = (S.tombUnrest && S.tombUnrest.fz09 && S.tombUnrest.fz09.u) || 0;
    } catch (e) { /* 讀不到就當平常 */ }
    return f;
  }
  const tagger = (W, S, tag) => { const f = W.tbF = flags(W, S); Object.keys(f).forEach((k) => { if (f[k] === true) tag(k); }); if (f.u) tag('u' + Math.min(3, f.u)); };
  SD.TAGS.guyao = tagger; SD.TAGS.fenchang = tagger; SD.TAGS.guzhong = tagger;

  // ================== 造景之後：墳、窯口的風、守墓人的燈、出口的樣子 ==================
  let T = null;
  const add3 = (W, o) => { W.scene.add(o); return o; };
  function graveKit(W) {
    const T = X.T(), pal = W.pal, N = GSLOT.length, M = {};
    const lam = (o) => X.phong(o);
    M.mound = lam({ color: 0xffffff }); M.heap = lam({ color: 0x3a2a1e, flatShading: true }); M.lid = lam({ map: X.rep('timber', pal), color: 0x6a4a36 });
    M.pit = new T.MeshBasicMaterial({ color: 0x060504 }); M.patch = lam({ color: 0x33251a });
    const mk = (geo, mt, cast) => { const im = new T.InstancedMesh(geo, mt, N); im.count = N; im.castShadow = !!cast; im.receiveShadow = true; im.frustumCulled = false; return add3(W, im); };
    const sph = new T.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), disc = new T.CircleGeometry(1, 12); disc.rotateX(-Math.PI / 2);
    const I = { mound: mk(sph, M.mound), heap: mk(new T.ConeGeometry(0.5, 0.5, 7), M.heap), pit: mk(disc, M.pit), patch: mk(disc.clone(), M.patch), lid: mk(X.boxU(0.5, 0.07, 1.3), M.lid) };
    const z0 = new T.Matrix4().makeScale(0, 0, 0); Object.values(I).forEach((im) => { for (let i = 0; i < N; i++) im.setMatrixAt(i, z0); });   // 還沒有墳的位置：縮成 0（不然單位矩陣會在原點畫一個）
    for (let i = 0; i < N; i++) I.mound.setColorAt(i, new T.Color(0xffffff));
    I.pit.renderOrder = 1; I.patch.renderOrder = 1;
    const rI = new T.InstancedMesh(W.hit.ringG, W.hit.ringM, N); rI.count = 0; rI.renderOrder = 2; rI.frustumCulled = false; rI.userData.o3ov = 1; add3(W, rI);
    // 碑：每座一個 mesh（滑鼠移上去要單獨加亮）；同一種共用形與材質
    const txs = {
      commoner: cv('tbsC', 12, 20, (g) => { R(g, 0, 0, 12, 20, '#8a867c'); R(g, 1, 1, 10, 18, '#9c988e'); R(g, 5, 3, 2, 14, '#3e3a34'); R(g, 3, 4, 1, 5, '#5a564e'); R(g, 8, 4, 1, 9, '#5a564e'); R(g, 1, 1, 10, 1, '#b4b0a4'); }),
      nameless: cv('tbsN', 12, 16, (g) => { R(g, 0, 0, 12, 16, '#76726a'); R(g, 1, 1, 10, 14, '#848078'); R(g, 3, 6, 6, 1, '#6a665e'); R(g, 1, 1, 10, 1, '#9a968c'); }),
      child: cv('tbsK', 10, 12, (g) => { R(g, 0, 0, 10, 12, '#8e8a80'); R(g, 1, 1, 8, 10, '#a09c92'); R(g, 4, 3, 2, 6, '#4a463e'); }),
      fresh: cv('tbsF', 8, 24, (g) => { R(g, 0, 0, 8, 24, '#c8b898'); R(g, 1, 0, 6, 24, '#d8c8a8'); R(g, 3, 3, 2, 15, '#2a2420'); R(g, 0, 19, 8, 5, '#e8e2d4'); }),
    };
    const mat = (k) => { const m = lam({ map: X.tx(txs[k]) }), side = lam({ color: k === 'fresh' ? 0xb0a080 : 0x6e6a62 }); return [side, side, side, side, m, side]; };
    const GEO = { commoner: [X.boxU(0.52, 1.0, 0.14), mat('commoner'), 1.0], nameless: [X.boxU(0.46, 0.66, 0.16), mat('nameless'), 0.66], child: [X.boxU(0.34, 0.46, 0.12), mat('child'), 0.46], fresh: [X.boxU(0.28, 1.08, 0.06), mat('fresh'), 1.08] };
    W.tbGr = { I, rI, GEO, by: {}, dirty: true };
  }
  const O3 = () => (O3.o || (O3.o = new (X.T()).Object3D()));
  function setI(im, i, pos, rot, sc) { const o = O3(); o.position.set(pos[0], pos[1], pos[2]); o.rotation.set(rot[0], rot[1], rot[2]); o.scale.set(sc[0], sc[1], sc[2]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
  const ZERO = [0, 0, 0];
  // 一座墳現在的樣子：intact 好好的｜robbed 被掘過又填回去｜open 挖開沒填｜dug 正在挖（棺蓋在坑裡）｜opened 撬開了（棺蓋斜靠坑邊）
  function lookOf(g, y) { const cur = y && y.cur && y.cur.g === g.id ? y.cur : null; if (cur) return cur.opened ? 'opened' : 'dug'; return g.state === 'open' ? 'open' : g.state === 'dug' ? 'robbed' : 'intact'; }
  function graveObj(W, g, i, k) {
    const T = X.T(), Gr = W.tbGr, s = GSLOT[i], y0 = X.hAt(W, s[0], s[1]), r = ART.rng(i * 37 + 11);
    const kind = k === 'fresh' ? 'fresh' : k === 'child' ? 'child' : k === 'nameless' ? 'nameless' : 'commoner';
    const st = X.mesh(Gr.GEO[kind][0], Gr.GEO[kind][1]); st.castShadow = true; W.scene.add(st);
    const o = { key: 'grave:' + g.id, g: st, box: [s[0] - 0.6, y0, s[1] - 0.75, s[0] + 0.6, y0 + 1.1, s[1] + 0.55], stand: [s[0] + 1.25, s[1] + 0.85], meshes: [st], i, kind, tilt: (r() - 0.5) * 0.22, rot: (r() - 0.5) * 0.4, y0, s, hh: Gr.GEO[kind][2] };
    W.hit.objs[o.key] = o; Gr.by[g.id] = o; return o;
  }
  function graveSet(W, o, look, kind) {
    const { I } = W.tbGr, i = o.i, s = o.s, y0 = o.y0, ex = look === 'robbed' ? 0.3 : 0, hole = look === 'open' || look === 'dug' || look === 'opened';
    o.g.position.set(s[0] + (hole ? -0.55 : 0), y0 + o.hh * 0.42, s[1] - 0.48); o.g.rotation.set(o.tilt - ex * 0.7, o.rot, (o.tilt + ex) * 0.6, 'YXZ');
    const fresh = kind === 'fresh', ms = fresh ? [0.8, 0.42, 0.6] : kind === 'child' ? [0.55, 0.26, 0.42] : [0.78, 0.3, 0.56];
    setI(I.mound, i, [s[0], y0, s[1] + 0.05], ZERO, look === 'intact' ? ms : look === 'robbed' ? [ms[0] * 0.9, 0.12, ms[2] * 0.9] : [0, 0, 0]);
    I.mound.setColorAt(i, new (X.T()).Color(look === 'robbed' ? 0x3e2c20 : fresh ? 0x46362a : kind === 'nameless' ? 0x4c4634 : 0x564e3a));
    setI(I.patch, i, [s[0], y0 + 0.018, s[1] + 0.05], ZERO, look === 'robbed' ? [0.85, 1, 0.6] : [0, 0, 0]);
    setI(I.pit, i, [s[0], y0 + 0.02, s[1] + 0.1], ZERO, hole ? [0.62, 1, 0.42] : [0, 0, 0]);
    setI(I.heap, i, [s[0] + 0.95, y0 + 0.2, s[1] + 0.2], [0, i, 0], hole ? [1, 0.85, 0.8] : [0, 0, 0]);
    if (look === 'dug') setI(I.lid, i, [s[0], y0 + 0.03, s[1] + 0.1], [0, Math.PI / 2, 0], [1, 1, 0.82]);   // 坑底露出棺蓋
    else if (look === 'opened' || look === 'open') setI(I.lid, i, [s[0] - 0.1, y0 + 0.2, s[1] + 0.62], [0.5, Math.PI / 2 + 0.2, 0], [1, 1, 0.82]);   // 撬開了：棺蓋斜靠在坑邊
    else setI(I.lid, i, ZERO, ZERO, [0, 0, 0]);
    o.look = look;
  }
  function graves(C) {
    const W = C.W, S = C.S, el = C.el, Gr = W.tbGr, GV = window.SHL_GRAVE; if (!Gr || !GV) return;
    const here = S.loc === 'fenchang' && S.scene === 'wild', gs = here && S.graves && S.graves.yk02 ? S.graves.yk02 : [], y = S.yard && S.yard.yk02;
    const root = el.parentNode, list = root.querySelector('[data-testid=grave-list]'), tg = root.querySelector('[data-testid=o3-acts]'), open = !!tg && tg.getAttribute('aria-expanded') === 'true';
    if (list) list.style.display = open ? '' : 'none';   // 原本的墳格收進鍵盤小鈕（展開時才出來）
    const ring = [], seen = {};
    gs.slice(0, GSLOT.length).forEach((g, i) => {   // shortcut: 墳位 56 個（初始 16＋NPC 新墳上限 40）；超過的不畫、照舊用墳格
      const k = GV.kindOf(g), o = Gr.by[g.id] || graveObj(W, g, i, k), look = lookOf(g, y); seen[g.id] = 1;
      if (o.lk !== look + k) { o.lk = look + k; graveSet(W, o, look, k); Gr.dirty = true; }
      o.g.visible = true;
      const tid = 'grave-tile-' + g.id, b = root.querySelector('[data-testid="' + tid + '"]'); if (!b) return;
      let e = el.querySelector('[data-testid="o3-grave-' + g.id + '"]');
      if (!e) { e = document.createElement('div'); e.className = 'o3hit'; e.setAttribute('data-testid', 'o3-grave-' + g.id); e.setAttribute('tabindex', '0'); e.setAttribute('role', 'button'); el.appendChild(e); }
      const nm = (b.title || '') + '・' + (g.epitaph.name || '無名'), sel = y && y.sel === g.id;
      e.setAttribute('data-o3', o.key); e.setAttribute('data-o3k', 'obj'); e.setAttribute('data-o3for', tid); e.setAttribute('data-o3name', nm); e.setAttribute('aria-label', nm); e.setAttribute('data-look', look);
      if (sel) e.setAttribute('aria-pressed', 'true'); else e.removeAttribute('aria-pressed');
      const r = X.rectOf(W, o.box), w = Math.max(r.w, 56), h = Math.max(r.h, 56);
      e.style.left = px(r.x + r.w / 2 - w / 2); e.style.top = px(r.y + r.h / 2 - h / 2); e.style.width = px(w); e.style.height = px(h);
      o.ring = { visible: g.slots.length > 0 || look === 'dug' || look === 'opened' };   // 還有東西可挖（或正挖著）＝能做事：腳下亮環；空墳沒有
      if (o.ring.visible) ring.push([o, sel]);
    });
    Object.keys(Gr.by).forEach((id) => { if (!seen[id]) Gr.by[id].g.visible = false; });
    el.querySelectorAll('[data-testid^="o3-grave-"]').forEach((e) => { if (!seen[e.getAttribute('data-testid').slice(9)]) e.remove(); });
    // 右邊那一欄：選了的那座墳的動作（探、挖、撬、取、填）挪到那座墳旁邊；義莊那幾件（嫌隙、守墓人、歸還、收買、下手）收在右上角一小欄；
    //   「回古窯」由畫面上的土階（出口）做，原本的鈕藏著（行動清單展開時一切照舊）
    const acts = el.querySelector('[data-testid=grave-acts]');
    if (acts && !open) {
      let yz = el.querySelector('[data-testid=o3-yz]');
      if (!yz) { yz = document.createElement('div'); yz.setAttribute('data-testid', 'o3-yz'); yz.className = 'o3yz'; yz.style.cssText = 'position:absolute;right:6px;top:40px;display:flex;flex-direction:column;align-items:flex-end;gap:3px;z-index:5;max-width:250px'; el.appendChild(yz); }
      let keep = true;
      Array.from(acts.children).forEach((c) => { const t = c.getAttribute('data-testid') || ''; if (t === 'grave-sel') keep = true; else if (!/^grave-(probe|dig|open|take|fill)/.test(t)) keep = false; if (!keep) { yz.appendChild(c); if (t === 'grave-back') c.style.display = 'none'; } });
      const s = y && y.sel && el.querySelector('[data-testid="o3-grave-' + y.sel + '"]');
      acts.style.display = s && acts.children.length ? 'flex' : 'none';
      if (s) {
        acts.style.right = 'auto'; acts.style.width = 'auto'; acts.style.maxWidth = '230px'; acts.style.padding = '4px'; acts.style.background = 'rgba(16,15,12,.82)';
        const x0 = parseFloat(s.style.left), w0 = parseFloat(s.style.width), aw = acts.offsetWidth, ah = acts.offsetHeight, sx = x0 + w0 + 6 + aw < X.VW - 4 ? x0 + w0 + 6 : x0 - aw - 6;
        acts.style.left = px(clamp(sx, 4, X.VW - aw - 4)); acts.style.top = px(clamp(parseFloat(s.style.top), 40, C.C.h - ah - 4));
      }
    }
    ring.forEach(([o, sel], n) => { const k = sel ? 1.3 : 1; setI(Gr.rI, n, [o.s[0], o.y0 + 0.04, o.s[1] + 0.1], [-Math.PI / 2, 0, 0], [1.5 * k, 1.05 * k, 1]); });
    Gr.rI.count = ring.length; Gr.rI.instanceMatrix.needsUpdate = true; Gr.rI.visible = ring.length > 0;
    if (Gr.dirty) { Object.values(Gr.I).forEach((im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }); Gr.dirty = false; }
  }
  // 守墓人提燈巡坡（夜巡時段才出來；沿坡頂來回走）
  function patrolOf(W) {
    const T = X.T(), m = X.newFig(W); m.userData.o3ov = 1;
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(3), 3));
    const gl = new T.Points(geo, new T.PointsMaterial({ size: 1.4, map: X.tx(ART.dotTex('#ffc070', true)), color: 0xffb860, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
    gl.frustumCulled = false; gl.userData.o3ov = 1; W.scene.add(gl);
    const P = { m, gl, on: false };
    W.anim.push((t) => {
      m.visible = gl.visible = P.on; if (!P.on) return;
      const u = (t * 0.035) % 2, k = u < 1 ? u : 2 - u, x = -9 + 18 * k, z = -10.0 + Math.sin(k * 6) * 0.4, yy = X.hAt(W, x, z);
      m.position.set(x, yy, z); X.setFig(m, u < 1 ? 2 : 1, [1, 0, 2, 0][Math.floor(t * 3) % 4], true);
      geo.attributes.position.setXYZ(0, x + (u < 1 ? 0.35 : -0.35), yy + 1.05, z + 0.1); geo.attributes.position.needsUpdate = true;
    });
    return P;
  }
  // 窯口往外吹的灰（白天）、夜裡偶爾一縷白氣；古窯清掉之後都沒有
  function dustOf(W, at) {
    const T = X.T(), n = 26, geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(n * 4), 4));
    const m = new T.Points(geo, new T.PointsMaterial({ size: 0.75, map: X.tx(ART.dotTex('#ffffff', true)), transparent: true, depthWrite: false, vertexColors: true })); m.frustumCulled = false; m.userData.o3ov = 1; W.scene.add(m);
    const D = { m, on: true, y0: X.hAt(W, at[0], at[1]) };
    W.anim.push((t) => {
      m.visible = D.on; if (!D.on) return;
      const night = W.phase === 'night', pos = geo.attributes.position, c = geo.attributes.color;
      for (let i = 0; i < n; i++) {
        const u = (t * (night ? 0.12 : 0.32) + i / n) % 1, a = i * 2.4;
        pos.setXYZ(i, at[0] + Math.sin(a) * (0.3 + u * 1.6) + Math.sin(t + i) * 0.1, D.y0 + 0.4 + (i % 5) * 0.28 + u * (night ? 1.6 : 0.7), at[1] + 0.2 + u * (night ? 1.2 : 3.4));
        const g2 = night ? 0.85 : 0.62 + u * 0.15, al = (1 - u) * Math.min(1, u * 6) * (night ? (Math.sin(t * 0.7) > 0.3 ? 0.6 : 0) : 0.6);
        c.setXYZW(i, g2, g2 * 0.97, g2 * 0.94, al);
      }
      pos.needsUpdate = true; c.needsUpdate = true;
    });
    return D;
  }
  // 出口：把 js/ui_local3d_exit.js 畫的巷口換成土階與木牌（這個分區表的出口才換）
  function exitsLook(W) {
    (W.exits || []).forEach((o) => {
      if (o.ex.look !== 'tb') return;
      while (o.g.children.length) o.g.remove(o.g.children[0]);
      const st = X.prop(W, ['tbsteps', 0, 0, 4, o.ex.down], 91); o.g.add(st);
      o.g.position.y = X.hAt(W, o.ex.at[0], o.ex.at[1]); o.box = o.box.slice(); o.box[1] = o.g.position.y; o.box[4] = o.g.position.y + 1.9;
      o.meshes = []; st.traverse((m) => { if (m.isMesh) o.meshes.push(m); });
    });
  }
  X.onBuild.push((W) => {
    T = X.T();
    if (W.exits && W.exits.some((o) => o.ex.look === 'tb')) exitsLook(W);
    if (!MINE[W.a] || W.A !== SD.AREA[W.a]) return;
    if (W.a === 'fenchang' && W.hit) { graveKit(W); W.tbPatrol = patrolOf(W); }
    if (W.a === 'guyao') W.tbDust = dustOf(W, GUYAO.dunGate.at);
  });
  // 每次排版：狀態（只讀）→ 畫面
  function stateLook(W, S) {
    const f = W.tbF || flags(W, S);
    if (W.tbDust) W.tbDust.on = !f.cleared;
    if (W.tbPatrol) W.tbPatrol.on = !!f.patrol;
    if (W.a === 'fenchang') { W.fogK = f.corpse ? 3.2 : f.redmist ? 1.8 : 1; (W.smoke || []).forEach((s) => (s.visible = !!f.kinok && W.phase !== 'night')); }
    if (W.a === 'guzhong') {
      W.fogK = f.redmist ? 1.6 : 1;
      if (W.tbSeam) { const u = f.u || 0; W.tbSeam[0].opacity = u ? 0.35 + 0.2 * u : 0; W.tbSeam[1].opacity = u >= 2 ? 0.1 * u : 0; }   // 墓主不安：門縫透綠光（越不安越亮、越寬）
      if (W.tbLamp) W.tbLamp.emissiveIntensity = W.phase === 'night' ? 1.2 : 0;   // 油燈：白天熄著（前人留下的），夜裡有人點上
      if (f.u >= 2 && W.sun.position.y > 12) { W.sun.position.y = 12; W.tbLow = 1; S3.shadowNow(); }   // 不安：日頭壓低、翁仲的影子拉長
      else if (f.u < 2 && W.tbLow) { W.tbLow = 0; W.mood = null; }   // 下次重畫照時辰重擺太陽
    }
  }
  X.onLayout.push((C) => {
    const W = C.W; if (!MINE[W.a] || W.A !== SD.AREA[W.a] || X.walking()) return;
    stateLook(W, C.S);
    if (W.a === 'fenchang') graves(C);
    if (C.C.dun) {   // 地城門口：去墳場、盜洞的原鈕由畫面上的土階、盜洞代替（鈕留著、藏起來）；分區示意圖挪到左上（下方是門口的行動列）
      ['grave-yard', 'grave-hole'].forEach((t) => { const b = C.el.querySelector('[data-testid=' + t + ']'); if (b) b.style.display = 'none'; });   // 墓主不安的字（grave-unrest）照舊
      const m = C.el.querySelector('[data-testid=dmap]'); if (m) { m.style.top = '40px'; m.style.bottom = 'auto'; }
    }
  });

  // ================== 盜墓的演出：按「挖」＝主角走到那座墳前、結算、揮鎬土飛、坑裡露出棺蓋 ==================
  let HOLD = false, AN = null, PASS = false;
  const h0 = L3.hold; L3.hold = () => HOLD || !!(h0 && h0());
  const modeNow = () => (window.SHL_TRIP ? window.SHL_TRIP.mode() : 'full');
  function press(tid) { const b = document.querySelector('[data-testid="' + tid + '"]'); if (!b) return; PASS = true; try { b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); } finally { PASS = false; } }
  function dig(o) {
    const C = X.cur(), g = G(), S = g && g.state; if (!C || !S) return;
    const y = S.yard && S.yard.yk02, pre = y && y.cur ? y.cur.g : null;
    HOLD = true;
    try { press('grave-dig'); } catch (e) { HOLD = false; throw e; }
    const S2 = g.state, y2 = S2.yard && S2.yard.yk02, ok = S2.scene === 'wild' && S2.loc === 'fenchang' && y2 && y2.cur && y2.cur.g === o.key.slice(6) && pre !== y2.cur.g;
    if (!ok || !X.cur()) { HOLD = false; const k = g._k; if (k) k.emit(); return; }
    play(C.W, o);
  }
  function play(W, o) {
    const F = W.hit.fx, pc = W.pc, flip = o.s[0] > pc.position.x, at = new T.Vector3(o.s[0], o.y0 + 0.15, o.s[1] + 0.1), L = 1.6 * (modeNow() === 'fast' ? 0.5 : 1);
    const r = ART.rng(o.i * 7 + 1), B = [];
    for (let i = 0; i < 8; i++) { F.shards.setColorAt(i, new T.Color(i % 2 ? 0x3a2a1e : 0x5a4632)); const a = r() * Math.PI * 2; B.push({ v: [Math.cos(a) * (0.8 + r()), 2.2 + r() * 1.2, Math.sin(a) * 0.6 + 0.5], s: 0.6 + r() * 0.6, t0: (i % 2) * 0.55 }); }
    F.shards.instanceColor.needsUpdate = true;
    const v = document.createElement('div'); v.className = 'trip-veil'; v.setAttribute('data-testid', 'o3-veil'); v.title = '點一下跳過'; v.addEventListener('pointerup', finish); document.body.appendChild(v);
    const pose = (n) => { const t = X.tx(SS().pose(n, flip)); if (pc.material.map !== t) pc.material.map = t; };
    const step = (u) => {
      const s = u * L, ph = (s % 0.55) / 0.55, up = ph < 0.45, pa = up ? ph / 0.45 : 1 - (ph - 0.45) / 0.2;
      pose(s < L - 0.15 ? (up ? 'swing' : 'strike') : 'crouch');
      const P = F.pick, d = flip ? 1 : -1; P.visible = s < L - 0.15; P.position.set(pc.position.x + d * 0.2, pc.position.y + 0.8, pc.position.z + 0.12); P.scale.set(d, 1, 1); P.rotation.set(-W.A.cam.pitch * Math.PI / 180, 0, d * (-75 + clamp(pa, 0, 1) * 135) * Math.PI / 180);
      const S = F.shards; S.count = 8; S.visible = s > 0.4;
      B.forEach((b, i) => { const tt = clamp((s - 0.4 - b.t0) % 1.1, 0, 1.1), yy = Math.max(0.05, at.y + b.v[1] * tt - 4.9 * tt * tt); const o2 = O3(); o2.position.set(at.x + b.v[0] * tt, yy, at.z + b.v[2] * tt); o2.rotation.set(tt * 6, i, 0); o2.scale.setScalar(s > 0.4 ? b.s : 0); o2.updateMatrix(); S.setMatrixAt(i, o2.matrix); });
      S.instanceMatrix.needsUpdate = true;
      if (s > L * 0.55 && o.look !== 'dug') graveSet(W, o, 'dug', o.kind), Object.values(W.tbGr.I).forEach((im) => (im.instanceMatrix.needsUpdate = true));   // 坑挖開、露出棺蓋
    };
    AN = { t0: performance.now(), L, step, veil: v, o, to: setTimeout(finish, L * 1000 + 1500) };
    step(0); X.redraw();
  }
  function finish() {
    const a = AN; if (!a) return; AN = null; clearTimeout(a.to);
    try { a.step(1); } catch (e) { /* 收尾照做 */ }
    a.veil.remove(); const C = X.cur(); if (C && C.W.hit) { const F = C.W.hit.fx; F.shards.visible = false; F.pick.visible = false; }
    HOLD = false; const k = G() && G()._k; if (k) k.emit(); X.redraw();
  }
  X.onFrame.push((now) => {
    if (!AN) return false; const fz = AN.frozen, u = fz !== undefined && fz !== null ? fz : clamp((now - AN.t0) / (AN.L * 1000), 0, 1);
    AN.step(u); if (u >= 1 && (fz === undefined || fz === null)) finish(); return true;
  });
  const SS = () => window.SHL_STAND;
  document.addEventListener('click', (ev) => {
    if (PASS || !ev.target.closest) return;
    const b = ev.target.closest('[data-testid=grave-dig]'), C = X.cur(); if (!b || !C || C.W.a !== 'fenchang' || !C.W.tbGr || b.disabled) return;
    const S = C.S, y = S.yard && S.yard.yk02, o = y && C.W.tbGr.by[y.sel]; if (!o) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (AN || HOLD) return;
    if (!S3.fx || modeNow() === 'off') { press('grave-dig'); return; }
    X.approach(o.stand, () => dig(o));
  }, true);
  document.addEventListener('keydown', (ev) => { if (!AN) return; if (ev.key === ' ' || ev.key === 'Escape' || ev.key === 'Enter') finish(); ev.preventDefault(); ev.stopImmediatePropagation(); }, true);

  // ================== 測試與截圖用 ==================
  // 入口物件（dunGate／INTER.objs）的亮環：外景接上之前，door() 直接擺（照擺設表的 ring）
  function gateRings(W) {
    const I = (SD.INTER[W.a] || {})[W.a]; if (!I || !W.hit) return 0; let n = 0;
    (I.objs || []).forEach((t) => { if (!t.ring || !t.box) return; const b = t.box, y = X.hAt(W, (b[0] + b[3]) / 2 + t.ring[2], (b[2] + b[5]) / 2 + t.ring[3]); setI(W.hit.rings, n++, [(b[0] + b[3]) / 2 + t.ring[2], y + 0.06, (b[2] + b[5]) / 2 + t.ring[3]], [-Math.PI / 2, 0, 0], [t.ring[0] * 2, t.ring[1] * 2, 1]); });
    W.hit.rings.count = n; W.hit.rings.instanceMatrix.needsUpdate = true; W.hit.rings.visible = n > 0; return n;
  }
  window.SHL_TOMB3D = {
    GSLOT, DECOR,
    // 墳場：每一座墳（畫在哪、什麼樣子、有沒有亮環、點擊框）
    graves() {
      const C = X.cur(); if (!C || !C.W.tbGr) return null; const W = C.W, R0 = (v) => Math.round(v);
      return Object.keys(W.tbGr.by).map((id) => { const o = W.tbGr.by[id], r = X.rectOf(W, o.box), e = C.el.querySelector('[data-testid="o3-grave-' + id + '"]'), er = e && e.getBoundingClientRect(), pr = C.el.getBoundingClientRect();
        return { id, i: o.i, kind: o.kind, look: o.look, shown: o.g.visible, ring: !!(o.ring && o.ring.visible), at: o.s, rect: { x: R0(r.x), y: R0(r.y), w: R0(r.w), h: R0(r.h) }, hit: er ? { x: R0(er.left - pr.left), y: R0(er.top - pr.top), w: R0(er.width), h: R0(er.height) } : null }; });
    },
    rings: () => { const C = X.cur(); return C && C.W.tbGr ? C.W.tbGr.rI.count : null; },
    flags: () => { const C = X.cur(); return C ? C.W.tbF || null : null; },
    patrol: () => { const C = X.cur(); return C && C.W.tbPatrol ? { on: C.W.tbPatrol.on, vis: C.W.tbPatrol.m.visible } : null; },
    dust: () => { const C = X.cur(); return C && C.W.tbDust ? C.W.tbDust.on : null; },
    seam: () => { const C = X.cur(); return C && C.W.tbSeam ? C.W.tbSeam.map((m) => Math.round(m.opacity * 100) / 100) : null; },
    weng: () => { const C = X.cur(); return C ? (C.W.tbWeng || []).slice() : null; },
    mouths: () => { const C = X.cur(); if (!C || !C.W.tbMouths) return null; const W = C.W; return C.W.tbMouths.map((m) => { const r = X.rectOf(W, [m.at[0] - m.w / 2, X.hAt(W, m.at[0], m.at[1]), m.at[1], m.at[0] + m.w / 2, X.hAt(W, m.at[0], m.at[1]) + m.h, m.at[1] + 0.01]); return { gate: m.gate, at: m.at, w: m.w, h: m.h, rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) } }; }); },
    playing: () => !!AN,
    _t: {
      // 外景（古窯口、古塚）：在目前的立體畫布上直接畫那一張（F 包的「到了先停在外景」接上之前，測試與截圖用）；主角站在站位、入口的亮環亮著、狀態照目前的存檔
      door(id, hour, wx) {
        const r = L3._t.preview(id, null, hour, wx); if (!r) return null;
        const C = X.cur(), W = C.W, A = W.A, sp = A.spots[id], st = sp.stand || sp.at, tg = X.tagsOf(W, C.S);
        if (W.crowd) Object.keys(W.crowd.groups).forEach((k) => { const g = W.crowd.groups[k], v = X.when(g.when, tg); g.mesh.visible = v; if (g.shadow) g.shadow.visible = v; });
        (W.timed || []).forEach((B) => (B.visible = X.when(B.userData.when, tg)));
        if (W.crowd) W.crowd.mt.emissiveIntensity = W.phase === 'night' ? 0.34 : W.phase === 'dusk' ? 0.14 : 0;
        stateLook(W, C.S);
        W.pc.visible = true; W.pc.position.set(st[0], X.hAt(W, st[0], st[1]), st[1]); X.setFig(W.pc, 0, 0, W.phase === 'night');
        const rings = gateRings(W); W.anim.forEach((f) => f(performance.now() / 1000)); L3._t.draw();
        const R0 = (v) => Math.round(v), gr = X.rectOf(W, A.dunGate.box), pr = X.figRectAt(W, st[0], st[1], X.hAt(W, st[0], st[1]));
        return Object.assign(r, { rings, gate: { x: R0(gr.x), y: R0(gr.y), w: R0(gr.w), h: R0(gr.h) }, pc: { x: R0(pr.x), y: R0(pr.y), w: R0(pr.w), h: R0(pr.h) }, h: W.h, tags: Object.keys(tg) });
      },
      // 盜墓演出到第幾成就停住（截連拍）；null＝照常
      freeze(u) { if (!AN) return false; clearTimeout(AN.to); AN.frozen = u; if (u !== null) AN.step(u); X.redraw(); return true; },
      // 某個物件（INTER.objs 的 box）投影到畫面上的外框
      rect(box) { const C = X.cur(); if (!C) return null; const r = X.rectOf(C.W, box); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) }; },
    },
  };
})();
