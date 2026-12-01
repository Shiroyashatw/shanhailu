/* 《山海錄》DEV-ART3-n（D 包）立體場景——官道：官道驛站（yizhan，城鎮畫面；含官道里碑 gd19、官道十里亭 gd20、官道河橋 gd22）、關前稅卡（gd40）、礦坡稅卡（yk09）。
 * 須在 js/stage3d_camp.js 之後載入（人物換色與動物借 SD.CAMP；接 SHL_LOCAL3D._x 的 onLayout）；掛在 SHL_STAGE3D_DATA 的 PAL、STYLE、AREA、INTER、PROPS、TAGS。分鏡：docs/design/scene-boards-huiyao-v0.1.md 3.1、3.2。
 * ・地形用通用欄位（js/stage3d_terrain.js：water 河、levels 的 mound 坡與窪地）；橋是共用的 N12（js/stage3d_kit.js 的 bridge，橋面高度 SD.BRIDGE.y）。
 * ・官道：擺設表多一欄 slab＝哪幾條街鋪舊石板（缺塊露土、兩道車轍、土路肩），畫在地面貼圖上（包住 ART.groundTex，只動有 slab 的擺設表）。
 * ・稅卡是官樣的：紅白橫桿（tollbar）、告示板（notice，點了＝看稅卡）、帳桌（taxdesk）、白虎軍旗（tigerflag）、木柵（fence）；跟岔口路障的匪樣（蒺藜橫木、獨眼旗、雜色衣）分得開。
 * ・新擺件（只有這裡用；格式 [種, x, z, …]）：teastall 茶攤（草棚、磚灶、長凳、碗）｜wineflag 破酒旗（N11）｜mulecart 騾車（天星貨箱、靛藍篷布、星旗、騾子甩尾；第 5 欄 'high'＝貨堆得高）｜
 *   postbag 驛馬柱與公文袋｜pavilion 十里亭｜milestone 里碑（碑面被刮過、碑腳一張發黃的告示）｜willow 河邊老柳｜tollbar 紅白橫桿（長、轉向）｜notice 告示板｜taxdesk 帳桌（後巷的牙行另有 ledger）｜tigerflag 白虎軍旗｜
 *   orecart 可以坐人的礦車（load＝裝了礦）｜loads 挑擔的兩筐（打開一筐給人翻）｜cask 水缸與水瓢｜ruinroof 驛舍塌掉的半邊屋頂｜rein 韁繩｜traveler 會走的騾車或行人（順著官道來去，過橋走橋面）。
 * ・背景人（crowd，A 包的寫法）多幾種換色：dawn 破曉兵、refugee 難民（借 SD.CAMP.fig）、coin 坐著咬銀子的稅兵、guardk 手按刀的稅兵、porter 挑擔的、miner 礦工；動物 beast:horse、beast:mule（借 SD.CAMP 的立牌）。
 * ・「何時」多的條件（SD.TAGS，只讀狀態、只影響畫面）：hiB 匪勢 ≥50、raid 有剿匪單、plague 時疫、tide 獸潮、wanted 被王法通緝（tier ≥1）。
 * ・背景（設定有、資料沒有：驛舍、驛站馬棚、驛站難民棚、破曉護民哨、灰窯鎮的窯）不掛名、不可點。 */
'use strict';

(function () {
  const SD = window.SHL_STAGE3D_DATA, L3 = window.SHL_LOCAL3D, X = L3 && L3._x, SS = window.SHL_STAND;
  if (!SD || !SD.STYLE || !SD.TERRAIN || !X || !SS || !SD.CAMP) return;
  const ART = SD.art, P = (a) => a.map((s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]);
  const R = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const TXC = {}, cv = (key, w, h, draw) => TXC[key] || (TXC[key] = (() => { const c = ART.cnv(w, h); draw(c.getContext('2d'), w, h); return c; })());
  const AREAS = ['yizhan', 'gd40', 'yk09'];

  // ================== 色盤、遠景、風格 ==================
  const hy = SD.PAL.huiyao, ch = SD.PAL.chishi, du = SD.PAL.duyin;
  SD.PAL.yizhan = Object.assign({}, hy, {   // 黃土、舊木；點綴行商的靛藍與星旗的金
    id: 'yizhan', main: '#a89068', sub: '#4a3626', accent: '#2e3e6a', bounce: '#9a7c50',
    earth: P(['#6e5a3a', '#7a6442', '#866e4a', '#927852', '#9e825a']), wild: P(['#62553a', '#6e6040', '#7a6a46', '#86744c']),
    road: P(['#7e6a4e', '#8a7656', '#96825e', '#a28e66']), grass: ['#6e6434', '#8e8044', '#ae9c56'],
    slabR: ['#6e695e', '#7c776a', '#8a8476', '#989282', '#a69f8e'],
  });
  SD.PAL.gd40 = Object.assign({}, du, {   // 渡陰關的青灰、凍土；路南窪地發褐
    id: 'gd40', main: '#7c8796', accent: '#a8332a', bounce: '#5e646e',
    earth: P(['#47443f', '#524e48', '#5e5952', '#6a645c', '#76705e']), wild: P(['#3e3c38', '#48453f', '#524e46', '#5c574e']),
    road: P(['#5e6268', '#6a6e74', '#767a80', '#82868c']), grass: ['#5a5840', '#6e6a4a', '#848058'],
    rock: ch.rock, slabR: ['#4e555e', '#5a6169', '#666d75', '#727a82', '#7e868e'], thatch: hy.thatch, mud: hy.mud, stone: hy.stone, plank: hy.plank,
  });
  SD.PAL.yk09 = Object.assign({}, ch, {   // 坡上是赤石廢礦的赭紅，坡下往灰窯鎮的灰
    id: 'yk09', main: '#8a6048', bounce: '#9a6a48',
    earth: P(['#4e4038', '#5a4a40', '#665448', '#725e50', '#7e6858']), wild: P(['#5a3a2a', '#664432', '#724e3a', '#7e5842']),
    road: P(['#7a6450', '#866e58', '#927860', '#9e8268']), ash: hy.ash, slab: hy.slab, mortar: hy.mortar, stone: hy.stone, brick: hy.brick, red: hy.red,
  });
  const BD = {
    roadhills: [['#b4a684', 0.54, 14], ['#a09272', 0.66, 10], ['#8a7e60', 0.78, 7]],   // 驛站：官道兩邊低低的黃土丘，看得遠
    redwest: [['#8a8c94', 0.46, 26], ['#6e727a', 0.62, 18], ['#585c62', 0.78, 12]],     // 關前：青灰的山，西邊（左）天色發紅
    kilnslope: [['#8a7e74', 0.5, 22], ['#74685e', 0.64, 16], ['#5e5248', 0.8, 10]],     // 礦坡：灰的丘，左邊窯煙，右邊赭紅的岩
  };
  const bd0 = ART.backdropTex;
  ART.backdropTex = function (kind, w, h) {
    const L = BD[kind]; if (!L) return bd0(kind, w, h);
    const c = ART.cnv(w, h), g = c.getContext('2d'), r = ART.rng(kind.length * 41 + 7);
    if (kind === 'redwest') for (let y = 0; y < h * 0.7; y += 2) for (let x = 0; x < w * 0.5; x += 2) { const a = (1 - x / (w * 0.5)) * (0.3 + 0.7 * y / (h * 0.7)) * 0.42; if (a > 0.03) { g.fillStyle = 'rgba(190,70,50,' + a.toFixed(2) + ')'; g.fillRect(x, y, 2, 2); } }
    L.forEach(([col, b, amp], j) => { const ph = r() * 10; for (let x = 0; x < w; x++) { let y = h * b - amp * (0.5 + 0.5 * Math.sin(x / (60 + j * 21) + ph)) - amp * 0.3 * Math.sin(x / (15 + j * 7) + ph * 2); if (kind === 'kilnslope' && x > w * 0.62 && j === 0) y -= (x - w * 0.62) * 0.08; R(g, x, y, 1, h - y, kind === 'kilnslope' && x > w * 0.6 ? ['#8a5a44', '#74483a', '#5e3a2e'][j] : col); } });
    if (kind === 'kilnslope') for (let i = 0; i < 4; i++) { const x0 = w * (0.08 + i * 0.07), y0 = h * 0.52; for (let y = 0; y < 60; y++) R(g, x0 + Math.sin(y / 9 + i) * (y / 8), y0 - y * 1.4, 3 + y / 12, 2, 'rgba(120,114,108,' + (0.5 - y / 130).toFixed(2) + ')'); }
    if (kind === 'redwest') { const x0 = w * 0.8; R(g, x0, h * 0.4, w * 0.2, h * 0.6, '#4a4e56'); for (let x = x0; x < w; x += 6) R(g, x, h * 0.4 - 3, 3, 3, '#4a4e56'); R(g, x0 + 30, h * 0.4 - 16, 34, 16, '#3e424a'); R(g, x0 + 26, h * 0.4 - 18, 42, 3, '#30343a'); }   // 東邊渡陰關的城牆剪影
    if (kind === 'roadhills') for (let x = 0; x < w; x++) if (x % 3) R(g, x, h * 0.66 - Math.sin(x / 70) * 3, 1, 1, 'rgba(70,58,40,.35)');   // 遠處官道的一條線
    return c;
  };
  const style = (o) => Object.assign({ wallMap: {}, walls: { mud: 1 }, roofMap: {}, roofs: { overhang: 1 }, tileMap: {}, tiles: { thatch: 1 }, postMap: {}, plinth: 'stone', ground: 'sand', propMap: {} }, o);
  SD.STYLE.yizhan = style({ name: '官道驛站', pal: 'yizhan', walls: { mud: 1, wood: 1 }, roofs: { overhang: 1, thatch: 1 }, tiles: { thatch: 2, tile: 1 }, flora: ['drygrass', 'willow'], props: ['teastall', 'wineflag', 'mulecart', 'postbag', 'pavilion', 'milestone', 'bridge', 'willow'],
    light: { tint: 0xffe6b0, tintK: 0.2, fog: 1.1, mist: 0.02, contrast: 1.08, sat: 0.95, gain: [1.05, 1.0, 0.9], ao: 1.0, sun: 1.1 },
    tall: 1, density: '疏：一條寬官道橫過畫面，房子都在路北當背景；路邊一個茶攤一輛騾車；左邊河與石橋、右邊坡上的亭與路旁的碑',
    landmarks: ['茶攤的破酒旗與冒煙的灶（重心）', '天星行商的騾車（靛藍篷布、星旗）', '掛公文袋的驛馬柱', '官道河橋（石拱）', '坡上的十里亭', '被刮過的里碑'], backdrop: 'roadhills' });
  SD.STYLE.gd40 = style({ name: '關前稅卡', pal: 'gd40', walls: { wood: 1 }, roofs: { shed: 1 }, tiles: { plank: 1 }, flora: ['drygrass'], props: ['tollbar', 'notice', 'taxdesk', 'tigerflag', 'tent', 'dawnflag', 'cask', 'chevaux'],
    light: { tint: 0xd8e4f4, tintK: 0.25, sky: 0xb4c4d8, skyK: 0.35, fog: 0.95, fogC: 0xb8c0c8, mist: 0.05, contrast: 1.15, sat: 0.82, gain: [0.95, 1.0, 1.08], ao: 1.1 },
    tall: 1, density: '對：官道正中一根紅白橫桿；路北稅兵的棚與白虎軍旗、路南窪地裡破曉的兩頂帳與旗，隔著路對看',
    landmarks: ['紅白橫桿與拒馬（重心）', '白虎軍旗對破曉旗', '告示板與帳桌', '東邊渡陰關的城牆剪影', '西邊發紅的天'], backdrop: 'redwest' });
  SD.STYLE.yk09 = style({ name: '礦坡稅卡', pal: 'yk09', walls: { wood: 1 }, roofs: { shed: 1 }, tiles: { plank: 1 }, flora: ['drygrass'], props: ['tollbar', 'notice', 'taxdesk', 'tigerflag', 'orecart', 'slag', 'redrock'],
    light: { tint: 0xffd2a8, tintK: 0.2, fog: 1.05, mist: 0.03, contrast: 1.12, sat: 0.95, gain: [1.06, 0.98, 0.92], ao: 1.1 },
    tall: 1, density: '斜：一條夯土坡道從左下往右上爬，橫桿在坡口；兩輛礦車停在路邊，稅兵坐在車沿上',
    landmarks: ['坡口的紅白橫桿（重心）', '坐著稅兵的礦車', '坡上赭紅的岩', '坡下灰窯鎮的窯煙'], backdrop: 'kilnslope' });

  // ================== 官道的舊石板與車轍（畫在地面貼圖上） ==================
  const g0 = ART.groundTex;
  ART.groundTex = function (A, pal, St) {
    const c = g0(A, pal, St); if (!A.slab) return c;
    const G = A.ground, PPU = SD.PPU, g = c.getContext('2d'), col = pal.slabR || SD.PAL.huiyao.slab.map((q) => 'rgb(' + q.join(',') + ')'), r = ART.rng(77);
    const h2 = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    A.slab.forEach((si) => {
      const s = A.streets[si], pts = s[3] || [s[0], s[1]], hw = s[2];
      const seg = (x, z) => { let best = 99, tx = 1, tz = 0; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)), d = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); if (d < best) { best = d; const l = Math.sqrt(L); tx = dx / l; tz = dz / l; } } return [best, tx, tz]; };
      const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]), x0 = Math.max(0, Math.floor((Math.min(...xs) - hw - G.x0) * PPU)), x1 = Math.min(c.width, Math.ceil((Math.max(...xs) + hw - G.x0) * PPU)), y0 = Math.max(0, Math.floor((Math.min(...zs) - hw - G.z0) * PPU)), y1 = Math.min(c.height, Math.ceil((Math.max(...zs) + hw - G.z0) * PPU));
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const wx = G.x0 + (x + 0.5) / PPU, wz = G.z0 + (y + 0.5) / PPU, [d, tx, tz] = seg(wx, wz); if (d > hw - 0.15 || SD.TERRAIN.wet(A, wx, wz, 0.9)) continue;
        const u = wx * tx + wz * tz, v = -wx * tz + wz * tx, bw = 0.72, bh = 0.46, row = Math.floor(v / bh), cu = Math.floor((u + (row % 2) * bw / 2) / bw);
        if (h2(cu, row) < 0.13) continue;   // 缺了的那塊：露出底下的土
        const eu = (u + (row % 2) * bw / 2) - cu * bw, ev = v - row * bh, edge = eu < 0.06 || ev < 0.06;
        const k = h2(cu * 3, row * 7), q = col[Math.min(col.length - 1, Math.floor(k * col.length))];
        R(g, x, y, 1, 1, edge ? 'rgba(40,34,26,.75)' : q);
        if (!edge && ev < 0.12) R(g, x, y, 1, 1, 'rgba(255,248,230,.12)');
      }
      // 兩道車轍：沿路中線左右各一道，磨得發亮的凹痕
      for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; for (let k = 0; k < L * PPU; k++) { const f = k / (L * PPU); [-0.5, 0.5].forEach((o) => { const wx = a[0] + (b[0] - a[0]) * f + nx * o, wz = a[1] + (b[1] - a[1]) * f + nz * o; if (SD.TERRAIN.wet(A, wx, wz, 0.9) || r() < 0.06) return; const X0 = (wx - G.x0) * PPU, Y0 = (wz - G.z0) * PPU; R(g, X0, Y0, 1, 2, 'rgba(28,22,16,.55)'); R(g, X0, Y0 - 1, 1, 1, 'rgba(255,240,210,.14)'); }); } }
    });
    return c;
  };

  // ================== 背景人的換色、動物（包住 SHL_STAND.person／animal） ==================
  const CAMPV = { dawn: 1, refugee: 1, hurt: 1 }, MYV = ['coin', 'guardk', 'porter', 'miner'], PC = {};
  const MINC = { '#4b4640': '#2e2a26', '#736d64': '#4a433c', '#9c958a': '#6a6056' };
  const hexOf = (d, i) => '#' + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
  function recolor(src, map) { const c = ART.cnv(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0); const im = g.getImageData(0, 0, c.width, c.height), d = im.data; for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const v = map[hexOf(d, i)]; if (v) { d[i] = parseInt(v.slice(1, 3), 16); d[i + 1] = parseInt(v.slice(3, 5), 16); d[i + 2] = parseInt(v.slice(5, 7), 16); } } g.putImageData(im, 0, 0); return c; }
  const copy = (s) => { const c = ART.cnv(s.width, s.height); c.getContext('2d').drawImage(s, 0, 0); return c; };
  if (!SS.person._n) {
    const p0 = SS.person, a0 = SS.animal;
    SS.person = function (name, v, fr, flip, head) {
      if (CAMPV[v]) return SD.CAMP.fig(v, 0, fr || 0, name, flip);
      if (MYV.indexOf(v) < 0) return p0(name, v, fr, flip, head);
      const ck = [name, v, fr, flip, head].join(':'); if (PC[ck]) return PC[ck];
      const mx = (c, x, w) => (flip ? c.width - x - w : x);
      let c;
      if (v === 'miner') c = recolor(p0(name, 'man', fr, flip, 'wrap'), MINC);
      else if (v === 'porter') {   // 挑擔的：一根扁擔橫在肩上、兩頭各吊一筐（32×24）
        const s = p0(name, 'man', fr, flip, head || 'hat'); c = ART.cnv(32, 24); const g = c.getContext('2d'); g.drawImage(s, 8, 0);
        R(g, 0, 12, 32, 1, '#3a2a18'); [[1, 6], [25, 6]].forEach(([x, w]) => { R(g, x + 2, 13, 1, 4, '#2a2018'); R(g, x + w - 3, 13, 1, 4, '#2a2018'); R(g, x, 17, w, 5, '#7a5e30'); R(g, x, 17, w, 1, '#a8884a'); R(g, x + 1, 19, w - 2, 1, '#5a4422'); R(g, x + 1, 16, w - 2, 1, '#5e6a3a'); });
      } else {
        c = copy(p0(name, 'soldier', fr, flip, head)); const g = c.getContext('2d');
        if (v === 'coin') { if (name === 'sit' && fr) { R(g, mx(c, 1, 2), 15, 2, 2, '#e8e8f0'); R(g, mx(c, 1, 1), 15, 1, 1, '#ffffff'); } else R(g, mx(c, 3, 2), 19, 2, 1, '#e8e8f0'); }   // 咬銀子：第二幀手到嘴邊，一點銀亮
        if (v === 'guardk') { const side = /^(side|point|lift)$/.test(name), x = side ? 9 : 13; R(g, mx(c, x, 1), 15, 1, 7, '#c8ccd0'); R(g, mx(c, x - 1, 3), 15, 3, 1, '#3a2418'); R(g, mx(c, x, 1), 13, 1, 2, '#2a1810'); }   // 手按在腰刀上
      }
      return (PC[ck] = c);
    };
    SS.person._n = 1;
    SS.animal = function (id, flip) { return id === 'horse' || id === 'mule' ? SD.CAMP.animTex(id, flip) : a0(id, flip); };
    // porter 是 32×24（扁擔兩頭的筐），不列進「每張 16×24」的清單
    if (SS.PERSON) { SS.PERSON.vars = SS.PERSON.vars.concat(Object.keys(CAMPV), MYV.filter((v) => v !== 'porter')); SS.PERSON.beasts = (SS.PERSON.beasts || []).concat(['horse', 'mule']); }
  }

  // ================== 擺件（SD.PROPS[種類] = (kit, p, seed)） ==================
  SD.PROPS = SD.PROPS || {};
  const PR = {};
  const glyph = (g, ch, x, y, sz, col) => { const c = ART.cnv(sz, sz), q = c.getContext('2d'); q.fillStyle = '#000'; q.font = 'bold ' + Math.round(sz * 0.92) + 'px serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(ch, sz / 2, sz / 2 + 1); const d = q.getImageData(0, 0, sz, sz).data; g.fillStyle = col; for (let j = 0; j < sz; j++) for (let i = 0; i < sz; i++) if (d[(j * sz + i) * 4 + 3] > 110) g.fillRect(x + i, y + j, 1, 1); };
  const stick = (c, G, a, b, r, m) => { const T = c.T, A = new T.Vector3(...a), B = new T.Vector3(...b), s = c.mesh(new T.CylinderGeometry(r, r, A.distanceTo(B), 5), m || c.dark); s.position.copy(A).add(B).multiplyScalar(0.5); s.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); G.add(s); return s; };
  const turn = (c, rot) => { const G = new c.T.Group(); G.rotation.y = rot || 0; c.G.add(G); return G; };

  // 茶攤：四根竹竿撐一片斜草頂；磚灶（火口、一把大茶壺）、櫃台上一排碗、兩條長凳；簷角一盞燈
  PR.teastall = (c) => {
    const { T, p } = c, G = turn(c, p[3]); G.scale.setScalar(1.2); const thatch = c.matC('road:thatch', () => c.phong({ map: c.tx(ART.roofTex('thatch', c.pal, 48, 32, 3)), side: T.DoubleSide }));
    [[-1.5, -1.0, 2.3], [1.5, -1.0, 2.3], [-1.5, 1.0, 1.8], [1.5, 1.0, 1.8]].forEach(([x, z, h]) => c.blk(G, 0.09, h, 0.09, x, h / 2, z, c.matC('road:bamboo', () => c.phong({ color: 0x7a6a3a }))));
    const rf = c.mesh(new T.BoxGeometry(3.4, 0.06, 2.5), thatch); rf.position.set(0, 2.1, 0); rf.rotation.x = 0.3; G.add(rf);
    for (let i = 0; i < 9; i++) { const f = c.mesh(new T.BoxGeometry(0.34, 0.22 + (i % 3) * 0.08, 0.04), thatch); f.position.set(-1.6 + i * 0.4, 1.74 - (i % 3) * 0.04, 1.3); G.add(f); }   // 簷口垂下來的草
    const br = c.matC('road:brick', () => c.phong({ map: c.rep('brick') }));
    c.blk(G, 0.95, 0.72, 0.75, -0.9, 0.36, -0.3, br);
    const fm = c.matC('road:stovefire', () => { const m = c.phong({ color: 0x3a1408, emissive: new T.Color(0xff6a20), emissiveIntensity: 1 }); c.W.fires.push(m); return m; });
    c.blk(G, 0.36, 0.22, 0.04, -0.9, 0.24, 0.07, fm, false);
    const pot = c.mesh(new T.CylinderGeometry(0.26, 0.3, 0.34, 9), c.matC('road:kettle', () => c.phong({ color: 0x2a2c30, specular: 0x555555, shininess: 30 }))); pot.position.set(-0.9, 0.9, -0.3); G.add(pot);
    c.blk(G, 0.08, 0.14, 0.08, -0.6, 0.98, -0.3, c.dark); stick(c, G, [-0.9, 1.07, -0.3], [-0.9, 1.25, -0.3], 0.03);
    c.blk(G, 1.4, 0.07, 0.6, 0.65, 0.78, -0.45, c.wood); [[-0.6, -1], [0.6, -1], [-0.6, 1], [0.6, 1]].forEach(([a, b]) => c.blk(G, 0.06, 0.78, 0.06, 0.65 + a, 0.39, -0.45 + b * 0.25, c.wood));
    const bowl = c.matC('road:bowl', () => c.phong({ color: 0xd8cdb5 }));
    for (let i = 0; i < 5; i++) { const b = c.mesh(new T.CylinderGeometry(0.08, 0.05, 0.06, 7), bowl, false); b.position.set(0.15 + i * 0.24, 0.85, -0.4 + (i % 2) * 0.12); G.add(b); }
    [[0, 1.45, 0], [1.95, 0.25, Math.PI / 2]].forEach(([x, z, r]) => { const B = new T.Group(); B.position.set(x, 0, z); B.rotation.y = r; G.add(B); c.blk(B, 2.0, 0.07, 0.3, 0, 0.4, 0, c.wood); [-0.85, 0.85].forEach((o) => c.blk(B, 0.06, 0.4, 0.24, o, 0.2, 0, c.wood)); });
    c.lantern(G, 1.6, 1.85, 1.15, 1.3);
  };
  // 破酒旗（N11）：一根高竹竿頂上一面白布，紅邊、一個褪色的「酒」字；下半截被風扯成一條條（會飄）
  PR.wineflag = (c) => {
    const { T, p, W } = c, h = p[3] || 4.2;
    cv('wineflag', 16, 30, (g) => { R(g, 0, 0, 16, 15, '#d8cdb0'); R(g, 0, 0, 16, 2, '#a8332a'); R(g, 0, 0, 2, 15, '#a8332a'); glyph(g, '酒', 2, 2, 12, '#6a4a3a'); R(g, 4, 6, 2, 1, '#d8cdb0'); for (let x = 0; x < 16; x += 3) { const L = 6 + ((x * 7) % 9); R(g, x, 15, 2, L, x % 2 ? '#c8bc9e' : '#d8cdb0'); if (x < 3) R(g, x, 15, 2, L, '#a8332a'); } R(g, 9, 9, 3, 2, 'rgba(0,0,0,0)'); g.clearRect(10, 10, 3, 2); });
    stick(c, c.G, [0, 0, 0], [0, h, 0], 0.05, c.matC('road:bamboo', () => c.phong({ color: 0x7a6a3a }))); stick(c, c.G, [0, h - 0.1, 0], [1.6, h - 0.05, 0], 0.03);
    const f = c.standee(TXC.wineflag, 1.4, 2.62); f.position.set(0.85, h - 2.7, 0.03); f.userData.live = 1; c.G.add(f); W.flags.push(f);
    W.anim.push((t) => { f.scale.x = 1 + 0.08 * Math.sin(t * 5.3) * Math.sin(t * 1.7); });   // 布條被風扯著抖
  };
  // 騾車：兩個大輪、車板、天星的貨箱堆、靛藍篷布、一面星旗、車轅前一頭騾（甩尾）；p[3] 轉向、p[4] 'high'＝貨堆得高、'none'＝沒有騾
  PR.mulecart = (c) => {
    const { T, p, W } = c, G = turn(c, p[3]), high = p[4] === 'high';
    c.blk(G, 2.2, 0.16, 1.2, 0, 0.72, 0, c.wood); [-0.62, 0.62].forEach((z) => { const w = c.mesh(new T.CylinderGeometry(0.58, 0.58, 0.09, 12), c.dark); w.rotation.x = Math.PI / 2; w.position.set(0.2, 0.58, z); G.add(w); c.blk(G, 0.08, 0.08, 1.3, 0.2, 0.58, 0, c.dark); });
    [-0.45, 0.45].forEach((z) => { const s = c.blk(G, 1.9, 0.07, 0.07, -1.85, 0.62, z, c.wood); s.rotation.z = -0.12; });   // 車轅
    const crate = c.matC('road:crate', () => c.phong({ map: c.rep('crate') })), ind = c.matC('road:indigo', () => c.phong({ color: 0x2e3e6a, side: T.DoubleSide }));
    const box = [[-0.6, -0.25, 0.55], [0.1, 0.25, 0.5], [0.65, -0.2, 0.45], [-0.3, 0.3, 0.4]].concat(high ? [[-0.2, -0.1, 0.45, 1], [0.4, 0.15, 0.4, 1], [0.0, 0.0, 0.35, 2]] : []);
    box.forEach(([x, z, s, lv], i) => { const m = c.mesh(c.boxU(s, s, s), crate); m.position.set(x, 0.8 + s / 2 + (lv ? (lv === 2 ? 0.9 : 0.5) : 0), z); m.rotation.y = i * 0.3; G.add(m); });
    const cl = c.mesh(new T.BoxGeometry(1.7, 0.05, 1.25), ind); cl.position.set(-0.05, high ? 1.85 : 1.36, 0); cl.rotation.z = 0.08; G.add(cl);
    const flap = c.mesh(new T.PlaneGeometry(1.7, 0.5), ind); flap.position.set(-0.05, high ? 1.6 : 1.12, 0.63); G.add(flap);
    stick(c, G, [0.95, 0.8, -0.5], [0.95, 2.9, -0.5], 0.035); const f = c.standee(ART.standTex('star', c.pal), 0.7, 1.1); f.position.set(1.32, 1.75, -0.47); f.userData.live = 1; G.add(f); W.flags.push(f);
    if (p[4] === 'none') return;
    // 騾：車轅之間（朝 -x）；兩張圖輪流＝甩尾
    const t0 = SD.CAMP.animTex('mule', 0), t1 = cv('mulefly', t0.width, t0.height, (g) => { g.drawImage(t0, 0, 0); g.clearRect(21, 7, 1, 3); R(g, 21, 5, 1, 1, '#2e2824'); R(g, 20, 6, 1, 1, '#2e2824'); R(g, 21, 6, 1, 1, '#2e2824'); });
    const m = c.standee(t0, 1.6, 1.16, c.tilt * 0.8); m.position.set(-2.1, 0, 0); m.userData.live = 1; m.castShadow = false; G.add(m);
    const tA = c.tx(t0), tB = c.tx(t1); W.anim.push((t) => { const want = Math.floor(t * 1.3 + c.seed) % 3 === 0 ? tB : tA; if (m.material.map !== want) { m.material.map = want; m.material.needsUpdate = true; } });
  };
  // 驛馬柱：一排拴馬樁、一根橫木；有幾根掛著皮的公文袋（紅繩紮口）；[種, x, z, 根數]
  PR.postbag = (c) => {
    const { T, p } = c, n = p[3] || 7, bag = c.matC('road:bag', () => c.phong({ color: 0x6a4428 })), red = c.matC('road:redtie', () => c.phong({ color: 0xa8332a }));
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.6, h = 1.15 + ((i * 5) % 3) * 0.05; c.blk(c.G, 0.12, h, 0.12, x, h / 2, 0, c.wood); if (i % 3 === 1) { c.blk(c.G, 0.3, 0.36, 0.1, x, 0.78, 0.1, bag); c.blk(c.G, 0.32, 0.04, 0.12, x, 0.9, 0.1, red); } }
    c.blk(c.G, n * 0.6, 0.08, 0.08, 0, 1.0, 0, c.wood);
  };
  // 十里亭：石台基、四根紅柱、攢尖頂、兩邊的坐凳
  PR.pavilion = (c) => {
    const { T, p } = c, G = turn(c, p[3]), st = c.matC('road:base', () => c.phong({ map: c.rep('stone') })), red = c.matC('road:redpost', () => c.phong({ color: 0x6e2a1e }));
    c.blk(G, 2.8, 0.24, 2.8, 0, 0.12, 0, st); [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]].forEach(([x, z]) => c.blk(G, 0.16, 2.0, 0.16, x, 1.24, z, red));
    [[-1.1, 0, Math.PI / 2], [1.1, 0, Math.PI / 2], [0, -1.1, 0]].forEach(([x, z, r]) => { const b = c.blk(G, 2.0, 0.08, 0.32, x, 0.66, z, c.wood); b.rotation.y = r; });
    const rf = c.mesh(c.roofGeo('pyramid', 3.4, 3.4, 1.1, 0.25), [c.phong({ map: c.tx(ART.roofTex('tile', c.pal, 48, 24, 13)), side: T.DoubleSide }), c.dark]); rf.position.y = 2.24; G.add(rf);
    c.blk(G, 0.12, 0.3, 0.12, 0, 3.45, 0, c.dark);
  };
  // 里碑：一塊立石（碑面一行行的字被人刮花）、碑座、碑腳壓一張發黃的告示
  PR.milestone = (c) => {
    const { T, p } = c, G = turn(c, p[3]), st = c.matC('road:stele', () => c.phong({ map: c.rep('stone') }));
    c.blk(G, 0.95, 0.3, 0.55, 0, 0.15, 0, st); c.blk(G, 0.66, 1.5, 0.22, 0, 1.05, 0, st);
    cv('stele', 12, 26, (g) => { R(g, 0, 0, 12, 26, '#6e6a62'); R(g, 0, 0, 12, 1, '#8a867c'); for (let x = 2; x < 11; x += 3) for (let y = 3; y < 23; y += 2) R(g, x, y, 1, 1, (x * y) % 5 ? '#3a3834' : '#55524c'); for (let i = 0; i < 9; i++) R(g, 1 + (i * 5) % 9, 6 + i * 2, 4, 1, 'rgba(210,204,190,.55)'); });   // 刮過的痕：一道道淺色
    const f = c.mesh(new T.PlaneGeometry(0.62, 1.42), c.matC('road:stelef', () => c.phong({ map: c.tx(TXC.stele) })), false); f.position.set(0, 1.05, 0.115); G.add(f);
    const pp = c.mesh(new T.PlaneGeometry(0.4, 0.3), c.matC('road:paper', () => c.phong({ color: 0xc9b07a, side: T.DoubleSide })), false); pp.rotation.x = -Math.PI / 2 + 0.2; pp.rotation.z = 0.4; pp.position.set(0.3, 0.33, 0.42); G.add(pp);
    c.blk(G, 0.12, 0.1, 0.12, 0.38, 0.36, 0.42, st);
  };
  // 河邊老柳：一根歪的樹幹、垂下來的柳條（立牌，會擺）
  PR.willow = (c) => {
    const { W } = c, h = c.p[3] || 4;
    cv('willow', 40, 48, (g) => { const r = ART.rng(5); for (let y = 20; y < 48; y++) R(g, 18 + Math.round((48 - y) * 0.08), y, 4, 1, '#3a2a1e'); R(g, 16, 46, 8, 2, '#2a1e14'); for (let i = 0; i < 26; i++) { const x = 4 + r() * 32, y0 = 4 + r() * 14, L = 14 + r() * 24; for (let y = 0; y < L; y++) R(g, x + Math.sin(y / 6 + i) * 1.2, y0 + y, 1, 1, ['#4e6a34', '#6a8a42', '#88a856', '#3e5a2e'][(i + (y >> 3)) % 4]); } for (let i = 0; i < 40; i++) R(g, 6 + r() * 28, 2 + r() * 14, 3, 2, ['#5e7a3a', '#7a9a4a'][i % 2]); });
    const m = c.standee(TXC.willow, 3.4, h, c.tilt * 0.6); m.userData.live = 1; c.G.add(m); W.flags.push(m);
  };
  // 紅白橫桿：兩根柱（一根帶叉口）、紅白相間的長桿、轉軸那頭一塊壓石；[種, x, z, 長, 轉向, 'up'＝抬起]
  PR.tollbar = (c) => {
    const { T, p } = c, L = p[3] || 3.6, G = turn(c, p[4]), up = p[5] === 'up';
    cv('tollstripe', 32, 4, (g) => { for (let i = 0; i < 32; i += 4) R(g, i, 0, 4, 4, (i / 4) % 2 ? '#e0d6c0' : '#a8332a'); });
    c.blk(G, 0.2, 1.25, 0.2, -L / 2, 0.62, 0, c.dark); c.blk(G, 0.14, 1.0, 0.14, L / 2, 0.5, 0, c.dark); c.blk(G, 0.06, 0.18, 0.2, L / 2, 1.06, 0, c.dark);
    const B = new T.Group(); B.position.set(-L / 2, 1.1, 0); B.rotation.z = up ? 1.1 : 0; G.add(B);
    const bar = c.mesh(new T.BoxGeometry(L + 0.2, 0.2, 0.2), c.matC('road:tollbar', () => c.phong({ map: c.tx(TXC.tollstripe) }))); bar.position.set(L / 2 + 0.05, 0, 0); B.add(bar);
    c.blk(B, 0.45, 0.32, 0.3, -0.35, -0.05, 0, c.matC('road:base', () => c.phong({ map: c.rep('stone') })));
  };
  // 告示板：兩根柱、一塊板、上面一條小簷；貼著兩三張告示（一張蓋著紅印）
  PR.notice = (c) => {
    const { T, p } = c, G = turn(c, p[3]);
    cv('notice', 32, 20, (g) => { R(g, 0, 0, 32, 20, '#4a3626'); R(g, 1, 1, 30, 18, '#5a442e'); [[2, 2, 12, 15, '#d8cdb0'], [16, 3, 7, 10, '#c9b893'], [24, 2, 6, 9, '#bfae88']].forEach(([x, y, w, h, col]) => { R(g, x, y, w, h, col); for (let yy = y + 2; yy < y + h - 2; yy += 2) R(g, x + 1, yy, w - 2 - (yy % 3), 1, '#3a342c'); }); R(g, 9, 12, 4, 4, '#b5281c'); R(g, 10, 13, 2, 2, '#e04a30'); R(g, 26, 8, 3, 2, '#8c2230'); });
    [-0.75, 0.75].forEach((x) => c.blk(G, 0.1, 1.9, 0.1, x, 0.95, 0, c.dark));
    const b = c.mesh(new T.BoxGeometry(1.65, 1.0, 0.06), [c.wood, c.wood, c.wood, c.wood, c.matC('road:noticef', () => c.phong({ map: c.tx(TXC.notice) })), c.wood]); b.position.set(0, 1.35, 0); G.add(b);
    const rf = c.mesh(new T.BoxGeometry(1.9, 0.06, 0.4), c.dark); rf.position.set(0, 1.95, 0.08); rf.rotation.x = 0.3; G.add(rf);
  };
  // 帳桌：一張方桌、攤開的帳冊兩本、算盤、錢箱、一桿小秤
  PR.taxdesk = (c) => {
    const { T, p } = c, G = turn(c, p[3]);
    c.blk(G, 1.2, 0.07, 0.65, 0, 0.74, 0, c.wood); [[-0.52, -0.26], [0.52, -0.26], [-0.52, 0.26], [0.52, 0.26]].forEach(([a, b]) => c.blk(G, 0.06, 0.74, 0.06, a, 0.37, b, c.wood));
    const pg = c.matC('road:page', () => c.phong({ color: 0xe0d6bc })), cov = c.matC('road:cover', () => c.phong({ color: 0x24364e }));
    c.blk(G, 0.42, 0.03, 0.3, -0.3, 0.79, 0.05, pg, false); c.blk(G, 0.44, 0.02, 0.32, -0.3, 0.775, 0.05, cov, false); c.blk(G, 0.3, 0.06, 0.22, 0.05, 0.8, -0.18, cov, false);
    c.blk(G, 0.34, 0.03, 0.14, 0.2, 0.79, 0.15, c.dark, false); for (let i = 0; i < 6; i++) c.blk(G, 0.03, 0.035, 0.1, 0.07 + i * 0.05, 0.81, 0.15, c.matC('road:bead', () => c.phong({ color: 0x8a5a3a })), false);
    c.blk(G, 0.32, 0.24, 0.24, 0.42, 0.9, -0.12, c.matC('road:chest', () => c.phong({ color: 0x5a2418 }))); c.blk(G, 0.34, 0.03, 0.26, 0.42, 1.03, -0.12, c.matC('road:brass', () => c.phong({ color: 0xb08a3a, specular: 0x888844, shininess: 40 })));
  };
  // 白虎軍旗：高竿、白底黑邊、上緣一道紅、一個「虎」字（官家的旗，跟匪的獨眼旗、破曉的舊旗都不一樣）；[種, x, z, 高]
  PR.tigerflag = (c) => {
    const { p, W } = c, h = p[3] || 4;
    cv('tigerflag', 24, 34, (g) => { R(g, 0, 0, 24, 29, '#e8e2d2'); R(g, 0, 0, 24, 3, '#a8332a'); R(g, 0, 0, 1, 29, '#1a1816'); R(g, 23, 0, 1, 29, '#1a1816'); R(g, 0, 28, 24, 1, '#1a1816'); glyph(g, '虎', 2, 5, 20, '#1a1816'); for (let x = 1; x < 24; x += 4) R(g, x, 29, 3, 5, x % 8 ? '#a8332a' : '#1a1816'); });
    stick(c, c.G, [0, 0, 0], [0, h, 0], 0.05); stick(c, c.G, [0, h - 0.1, 0], [1.35, h - 0.1, 0], 0.03);
    const f = c.standee(TXC.tigerflag, 1.25, 1.77); f.position.set(0.68, h - 1.85, 0.03); f.userData.live = 1; c.G.add(f); W.flags.push(f);
  };
  // 礦車：木箱身、四個小鐵輪、車沿一塊坐板（稅兵坐這裡）；[種, x, z, 轉向, load]
  PR.orecart = (c) => {
    const { T, p } = c, G = turn(c, p[3]), ir = c.matC('road:iron', () => c.phong({ color: 0x3a3c40, specular: 0x333333, shininess: 20 }));
    c.blk(G, 1.5, 0.62, 0.9, 0, 0.62, 0, c.wood); c.blk(G, 1.6, 0.06, 1.0, 0, 0.94, 0, ir); c.blk(G, 1.3, 0.05, 0.3, 0, 0.97, 0.58, c.wood);
    [[-0.5, -0.46], [0.5, -0.46], [-0.5, 0.46], [0.5, 0.46]].forEach(([x, z]) => { const w = c.mesh(new T.CylinderGeometry(0.2, 0.2, 0.08, 9), ir); w.rotation.x = Math.PI / 2; w.position.set(x, 0.22, z); G.add(w); });
    if (p[4]) { const o = c.mesh(new T.ConeGeometry(0.62, 0.42, 7), c.matC('road:ore', () => c.phong({ map: c.rep('rock'), flatShading: true }))); o.position.set(0, 1.08, 0); G.add(o); }
  };
  // 挑擔的兩筐、一根扁擔；一筐的布掀開、東西攤出來給人翻
  PR.loads = (c) => {
    const { T } = c, b = c.matC('road:basket', () => c.phong({ map: c.rep('thatchroll') }));
    [[-0.45, 0], [0.55, 0.15]].forEach(([x, z]) => { const m = c.mesh(new T.CylinderGeometry(0.3, 0.24, 0.42, 8), b); m.position.set(x, 0.21, z); c.G.add(m); });
    stick(c, c.G, [-0.9, 0.08, -0.25], [1.0, 0.05, 0.3], 0.03, c.wood);
    const cl = c.mesh(new T.PlaneGeometry(0.6, 0.5), c.matC('road:cloth', () => c.phong({ color: 0x5e6a72, side: T.DoubleSide }))); cl.position.set(0.95, 0.03, 0.45); cl.rotation.set(-Math.PI / 2, 0, 0.5); c.G.add(cl);
    [[0.8, 0.5, 0x8a3a2a], [1.05, 0.4, 0xa89a6a], [0.95, 0.65, 0x3a4a3a]].forEach(([x, z, col]) => c.blk(c.G, 0.16, 0.1, 0.12, x, 0.08, z, c.matC('road:g' + col, () => c.phong({ color: col })), false));
  };
  // 水缸（陶，口沿一圈亮）＋水瓢
  PR.cask = (c) => { const { T } = c, m = c.mesh(new T.CylinderGeometry(0.42, 0.32, 0.72, 10), c.matC('road:cask', () => c.phong({ color: 0x4a3426, specular: 0x332211, shininess: 30 }))); m.position.y = 0.36; c.G.add(m); const w = c.mesh(new T.CircleGeometry(0.38, 10), c.matC('road:water', () => c.phong({ color: 0x1a2228, specular: 0x8090a0, shininess: 60 })), false); w.rotation.x = -Math.PI / 2; w.position.y = 0.66; c.G.add(w); stick(c, c.G, [0.1, 0.7, 0], [0.55, 1.0, 0.1], 0.025, c.wood); };
  // 驛舍塌掉的半邊屋頂：幾片斜倒的板與草、一根斷樑
  PR.ruinroof = (c) => { const { T, p } = c, G = turn(c, p[3]), th = c.matC('road:thatch', () => c.phong({ map: c.tx(ART.roofTex('thatch', c.pal, 48, 32, 3)), side: T.DoubleSide })); [[0, 0.9, 0, 0.5, 0.2], [0.9, 0.5, 0.3, -0.7, 0.4], [-0.8, 0.4, 0.4, 0.9, -0.3]].forEach(([x, y, z, a, b]) => { const m = c.mesh(new T.BoxGeometry(1.6, 0.08, 1.0), th); m.position.set(x, y, z); m.rotation.set(a, b, 0.3); G.add(m); }); stick(c, G, [-1.4, 0.1, 0.2], [1.2, 1.4, -0.2], 0.08, c.wood); };
  // 韁繩：從 (x, z) 拉到 (x2, z2)，兩頭的高度 y、y2
  PR.rein = (c) => { const [, x, z, y, x2, z2, y2] = c.p; stick(c, c.G, [0, y, 0], [x2 - x, y2, z2 - z], 0.012, c.matC('road:rope', () => c.phong({ color: 0x3a2a1a }))); };
  // 路牌（出口）：一根柱、一塊指東的木牌（寫「官道」兩字、一個箭頭）
  PR.roadpost = (c) => {
    const { T } = c; cv('roadpost', 30, 12, (g) => { R(g, 0, 0, 26, 12, '#5a442e'); R(g, 1, 1, 24, 10, '#8a6a44'); glyph(g, '官', 2, 1, 10, '#2a1a10'); glyph(g, '道', 12, 1, 10, '#2a1a10'); R(g, 26, 2, 2, 8, '#8a6a44'); R(g, 28, 4, 2, 4, '#8a6a44'); });
    c.blk(c.G, 0.14, 2.2, 0.14, 0, 1.1, 0, c.dark);
    const b = c.mesh(new T.BoxGeometry(1.5, 0.6, 0.06), [c.wood, c.wood, c.wood, c.wood, c.matC('road:post', () => c.phong({ map: c.tx(TXC.roadpost), alphaTest: 0.4 })), c.wood]); b.position.set(0.45, 1.85, 0.08); c.G.add(b);
  };
  // 赭紅的岩（往赤石廢礦那邊）
  PR.redrock = (c) => { const { T, p } = c, m = c.mesh(new T.DodecahedronGeometry(p[3] || 0.8, 0), c.matC('road:redrock', () => c.phong({ map: c.rep('rock'), flatShading: true }))); m.position.y = (p[3] || 0.8) * 0.45; m.rotation.set(c.seed, c.seed * 2, 0); m.scale.y = p[4] || 0.8; c.G.add(m); };
  // 會走的：順著 path 來回（騾車＝騾＋車＋趕車的；行人＝一個人）；過橋走橋面；夜裡、獸潮不走（W.road.movers；位置在 onLayout 與 W.anim）
  // [種, 0, 0, path [[x, z]…], 速度（單位／秒）, 樣子 'cart'|'walker', 換色, 錯開（秒）]
  PR.traveler = (c) => {
    const { T, p, W } = c, kind = p[5] || 'cart', G = new T.Group(); G.userData.live = 1; c.G.add(G);
    const parts = [];
    if (kind === 'cart') {
      const B = new T.Group(); G.add(B); c.blk(B, 1.4, 0.12, 0.9, 0, 0.55, 0, c.wood); [-0.48, 0.48].forEach((z) => { const w = c.mesh(new T.CylinderGeometry(0.42, 0.42, 0.07, 10), c.dark); w.rotation.x = Math.PI / 2; w.position.set(0, 0.42, z); B.add(w); });
      [[-0.3, 0.12, 0.5], [0.3, -0.1, 0.45]].forEach(([x, z, s]) => { const m = c.mesh(c.boxU(s, s * 0.7, s), c.matC('road:sack', () => c.phong({ color: 0x9a8a62 }))); m.position.set(x, 0.61 + s * 0.35, z); B.add(m); });
      B.traverse((m) => { if (m.isMesh) m.castShadow = false; }); parts.push({ o: B, dx: 0 });
      const mu = c.standee(SD.CAMP.animTex('mule', 0), 1.5, 1.08, c.tilt * 0.8); mu.castShadow = false; G.add(mu); parts.push({ o: mu, dx: -1.6, tex: [SD.CAMP.animTex('mule', 0), SD.CAMP.animTex('mule', 1)] });
    }
    const man = c.standee(SS.fig(1, 0, false, p[6] || 'man'), SD.FIG || 1, 1.5 * (SD.FIG || 1), c.tilt); man.castShadow = false; G.add(man); parts.push({ o: man, dx: kind === 'cart' ? -1.2 : 0, dz: kind === 'cart' ? 0.75 : 0, fig: p[6] || 'man' });
    const path = p[3], cum = [0]; for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const len = cum[cum.length - 1], sp = p[4] || 0.8, lag = p[7] || 0, br = (W.A.props || []).find((q) => q[0] === 'bridge');
    const at = (d) => { let k = 1; while (k < path.length - 1 && cum[k] < d) k++; const a = path[k - 1], b = path[k], s = cum[k] - cum[k - 1], f = s > 0 ? Math.max(0, Math.min(1, (d - cum[k - 1]) / s)) : 0; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.sign(b[0] - a[0]) || 1]; };
    const yAt = (x, z) => { const by = br && SD.BRIDGE.y(br, x, z); return by !== null && by !== undefined && br ? by : X.hAt(W, x, z); };
    const mv = { G, set(t) {
      const per = len / sp * 2, u = (((t + lag) % per) + per) % per, fw = u < per / 2, d = fw ? u * sp : len * 2 - u * sp, dir = fw ? 1 : -1;
      parts.forEach((q) => { const [x, z, s] = at(Math.max(0, Math.min(len, d - (q.dx || 0) * dir))), wy = yAt(x, z + (q.dz || 0)), v = new T.Vector3(x, wy, z + (q.dz || 0)); if (G.parent) { G.parent.updateMatrixWorld(true); G.parent.worldToLocal(v); } q.o.position.copy(v); const right = s * dir > 0;
        if (q.tex) { const want = c.tx(q.tex[right ? 1 : 0]); if (q.o.material.map !== want) { q.o.material.map = want; q.o.material.needsUpdate = true; } }
        if (q.fig) { const want = c.tx(SS.fig(right ? 2 : 1, Math.floor(t * 3.5) % 2 ? 1 : 2, false, q.fig)); if (q.o.material.map !== want) { q.o.material.map = want; q.o.material.needsUpdate = true; } } });
    } };
    (W.road || (W.road = { movers: [] })).movers.push(mv); mv.set(lag);
    W.anim.push((t) => { if (G.visible) mv.set(t); });
  };
  Object.keys(PR).forEach((k) => { SD.PROPS[k] = (kit, p, seed) => PR[k](Object.assign({}, kit, { p, seed })); });

  // ================== 擺設表 ==================
  // ---------- 官道驛站（yizhan）：官道從左（西，過河橋往渡陰關）橫到右（東，往灰窯鎮）；路北驛舍、馬棚、驛馬柱當背景；路邊茶攤（重心）與騾車；左緣河與石橋、右邊坡上十里亭、路旁里碑；路南難民棚（背景） ----------
  const RIVER = { pts: [[-11.0, -22], [-11.8, -12], [-12.6, -4], [-12.2, 2], [-11.4, 8], [-12.2, 16]], w: 3.2, depth: 0.7, bank: 1.0, flow: 0.45, kind: 'river', col: ['#2a3226', '#46503a'] };
  const BRIDGE = ['bridge', -12.2, 1.4, 7.4, 2.4, 0.95, 0, 'stone'];
  const YIZHAN = {
    style: 'yizhan', pal: 'yizhan', ground: { x0: -24, z0: -22, w: 48, d: 38 },
    cam: { target: [-0.4, 0, -0.8], pitch: 40, fov: 26, width: 27, follow: 0.3 },
    grade: { gain: [1, 1, 1], sat: 1 },
    blds: {
      // 背景（設定有、資料沒有：不掛名、不可點）：驛舍（半邊屋頂塌了）、驛站馬棚
      yz_inn_bg: { x: -6.4, z: -7.8, w: 5.0, d: 2.6, h: 1.75, wall: 'mud', roof: ['overhang', 0.95, 0.3], tile: 'tile', posts: 'wood', door: 'double', wins: 2 },
      yz_post_bg: { x: -1.2, z: -8.6, w: 2.4, d: 2.0, h: 1.55, wall: 'wood', roof: ['shed', 0.8, 0.3], tile: 'plank', posts: 'wood', door: 'plain', wins: 1 },
    },
    marks: { yz_tea: [-6.6, 0, -3.5, -2.4, 2.6, -0.4], yz_peddler: [-1.0, 0, -2.6, 2.3, 1.6, -0.6], gate: [5.6, 0, 2.7, 7.0, 2.4, 3.5] },
    slab: [0],
    water: [RIVER],
    levels: [{ k: 'mound', at: [8.2, -4.6], rr: [3.4, 2.4], h: 0.75, top: 0.45 }, { k: 'mound', at: [-17, -9], rr: [5, 3], h: 0.6 }, { k: 'mound', at: [16, -10], rr: [7, 3.4], h: 0.8 }],
    patches: [{ at: [8.2, -4.6], r: [3.2, 2.2], col: ['#7a6a3a', '#8e7c44', '#6a5c34'], k: 0.6 }],
    forest: [
      { zones: [[-8.5, 5.4, 2.4, 1.6], [4.6, 5.6, 3, 1.4], [14.6, 6.0, 3, 2], [-16.5, -6, 3, 3], [13, -2.6, 2.4, 1.4], [-4.4, -4.6, 1.6, 0.8]], n: 70, kinds: [['drygrass', 0.95, 0.62]], size: [0.7, 1.3], gap: 0.6, sway: 0.08, tilt: 1, lean: 0.05, shadow: false, seed: 61, vars: 3 },
      { zones: [[-9.2, 6.6, 1.0, 3.0], [-9.6, -8, 0.8, 4]], n: 12, kinds: [['reed', 0.9, 1.35]], size: [0.7, 1.1], gap: 0.5, sway: 0.08, tilt: 0.8, shadow: false, seed: 63 },
      { zones: [[16, -6, 4, 2], [-18, 4, 3, 4]], n: 5, kinds: [['tree', 2.5, 3.5], ['deadtree', 2.5, 3.5]], size: [0.75, 1.1], gap: 2.4, seed: 65 },
    ],
    clear: [[-3.4, 0.4, 1.4], [8.2, -4.4, 2.2], [10.4, 4.6, 1.2]],
    props: [
      BRIDGE, ['willow', -10.0, -4.6, 4.2],
      ['teastall', -4.5, -1.95, 0], ['wineflag', -7.4, 0.0, 5.6], ['bench', -5.6, 0.25], ['crate', -5.95, 0.05, 0.28], ['mulecart', 0.8, -1.7, 0], ['crate', 2.9, -2.5, 0.5], ['roadpost', 6.3, 3.1],
      ['ruinroof', -4.6, -8.0, 0.2], ['stable', 1.6, -7.2], ['stable', 3.9, -7.0], ['postbag', -1.6, -5.2, 5], ['woodpile', -8.6, -6.4], ['woodpile', 6.2, -6.2], ['barrel', -3.2, -6.0], ['jar', -2.8, -5.6],
      ['pavilion', 8.2, -4.6, 0.12], ['milestone', 9.4, 4.6, -0.2], ['rock', 10.6, 4.9, 0.3], ['rock', 8.3, 5.3, 0.25],
      ['tent', -1.2, 7.6, 'torn', 1.9, 1.8, 1.2, 0.15, { cloth: '#6e6a60', stripe: null }], ['tent', 1.4, 8.1, 'canvas', 1.8, 1.3, 1.3, -0.1, { cloth: '#7a756a' }], ['crate', 0.4, 6.6, 0.35],
      ['rock', -15.6, 6.4, 0.5], ['rock', 6.4, -9.6, 0.5], ['tuft', 3.4, 3.4], ['tuft', -6.4, 3.8], ['tuft', 12.8, -1.8],
      ['traveler', 0, 0, [[22, 1.0], [10, 1.1], [0, 0.9], [-9.0, 1.2], [-15.6, 1.3], [-23, 1.4]], 0.9, 'cart', 'man', 0],
      ['traveler', 0, 0, [[-22, 1.9], [-15.6, 1.8], [-9.0, 1.9], [4, 2.0], [22, 2.0]], 0.6, 'walker', 'elder', 21],
    ],
    // 出事時：時疫＝茶攤收了一半（蓋布、只賣熱水的牌）；獸潮＝驛馬全拉進棚、門板上著；剿匪＝拒馬靠在路邊；夜裡＝驛卒提燈巡馬棚
    timed: [['plague', [['mstall', -3.4, -2.1, 'tied', 0], ['sign', -5.9, -0.95, 1.3, '水', '#3a2a1e', 0]]], ['tide', [['gatebar', 1.6, -6.1], ['gatebar', 3.9, -5.9]]], ['night', [['hang', 2.4, 1.3, -5.6, '#e0a840', 1.2]]],
      ['!tide !night', [['rein', 3.5, -5.3, 1.3, 4.6, -5.0, 0.95]]]],
    streets: [[[-24, 1.4], [-15.6, 1.4], [-9.0, 1.4], [0, 1.2], [10, 1.6], [24, 1.4]], [[-1.2, 1.0], [-1.0, -4.0], [-3.0, -6.6]], [[6.8, 1.6], [8.0, -3.4]], [[9.6, 2.0], [10.6, 4.0]]].map((p, i) => [p[0], p[p.length - 1], i ? 0.5 : 1.35, p]),
    puddles: [[-2.0, 2.4, 0.6, 0.25], [5.4, 0.6, 0.5, 0.22]],
    lights: [[-5.6, 0.6, -2.0, 0xff7a30, 1.4, 5, 1, 'yz_tea'], [-2.6, 2.0, -0.6, 0xffb060, 1.1, 5.5], [-6.4, 1.4, -6.3, 0xffa060, 0.6, 4]],
    smoke: [[-5.6, 2.9, -2.4, 0.9]],
    spots: {
      yizhan: { at: [-3.4, 0.4], stand: [-3.4, 0.4] }, gd22: { at: [-12.2, 1.4], stand: [-8.2, 2.6], top: 2.6 },
      gd20: { at: [8.2, -4.6], stand: [8.0, -2.4], top: 3.6 }, gd19: { at: [9.4, 4.6], stand: [8.2, 3.6], top: 2.4 },
    },
    hub: [-1.4, 1.3],
    routes: { yizhan: [[-3.4, 0.4], [-3.4, 1.2]], gd22: [[-8.2, 2.6], [-8.2, 1.6]], gd20: [[8.0, -2.4], [7.4, -0.6], [6.8, 1.4]], gd19: [[8.2, 3.6], [8.0, 1.8]] },
    stations: { yz_tea: [[-2.6, 0.2], [-1.8, 0.6]], yz_peddler: [[1.6, 0.0], [2.4, 0.4]], plaza: [[0.4, 2.6], [2.0, 2.8]], well: [[-5.2, 2.6]], gate: [[4.6, 2.6]], board: [[3.0, 2.8]] },
    fence: [], bounds: [-7.6, -0.6, 7.6, 3.4], walkCap: 0, reach: 1.3,
    // 背景人（純畫面）：駝背張在灶後、馬六坐車轅記帳；①驛馬不肯進棚、驛卒往後仰拉韁繩；②兩個趕路的在長凳上喝茶（包袱壓腳下）；③護衛靠車打盹；④難民棚前一家人坐著等
    crowd: [
      [-5.6, -2.55, 'lift:cook:1', '!night', 'zhang', [1400, 1]], [-5.0, -1.3, 'sweep:cook:1', 'night', 'zhang', [900, 2]],
      [-0.5, -0.95, 'sit:hatman:1', '!night', 'ma6', [1700, 2]],
      [4.6, -5.3, 'beast:horse:1', '!tide !night', 'horse'], [3.25, -5.25, 'point:hatman:1', '!night !tide', 'horse'],
      [-5.4, -0.15, 'sit:man:1', '!night !plague', 'tea', [1500, 2]], [-6.35, 0.55, 'sitlow:drunk', '!night !plague', 'tea', [2100, 2]],
      [2.6, -0.8, 'sitlow:hatman', '!night', 'guard'],
      [-0.6, 6.7, 'sitlow:refugee', '', 'family'], [0.2, 6.8, 'sitlow:woman', '', 'family', [2600, 2]], [1.2, 6.6, 'sit:elder:1', '', 'family'],
      [2.0, -5.6, 'side:hatman:1', 'night', 'night'],
      [3.4, 2.7, 'sitlow:thug', 'hiB !night', 'hiB'], [4.4, 2.8, 'armsfold:thug', 'hiB !night', 'hiB'],
      ...[0, 1, 2, 3, 4].map((i) => [-8.0 + i * 1.1, 1.0 + (i % 2) * 0.35, 'side:soldier', 'raid !night', 'raid']),
    ],
  };

  // ---------- 關前稅卡（gd40）：官道橫過畫面中段，正中紅白橫桿與拒馬（重心）；路北稅兵的棚、帳桌、告示板、白虎軍旗；路南窪地裡破曉護民哨的兩頂帳（背景）、水缸、破曉旗；東邊渡陰關的城牆 ----------
  const GD40 = {
    style: 'gd40', pal: 'gd40', ground: { x0: -24, z0: -22, w: 48, d: 38 },
    cam: { target: [0.4, 0, 0.9], pitch: 42, fov: 26, width: 22, follow: 0.15 },
    grade: { gain: [1, 1, 1], sat: 1 },
    blds: {}, slab: [0],
    levels: [{ k: 'mound', at: [3.6, 5.6], rr: [5.4, 2.8], h: -0.55, top: 0.5 }, { k: 'mound', at: [-10, -8], rr: [7, 4], h: 1.2 }, { k: 'mound', at: [12, -9], rr: [6, 4], h: 1.0 }],
    forest: [{ zones: [[-9, 4.6, 4, 2.2], [11, 3.6, 3, 2.4], [-12, -3.6, 3, 2], [9.6, -3.6, 2.6, 1.4], [0, 9.6, 8, 1.4]], n: 60, kinds: [['drygrass', 0.95, 0.62]], size: [0.7, 1.2], gap: 0.6, sway: 0.08, tilt: 1, lean: 0.05, shadow: false, seed: 71, vars: 3 }],
    clear: [[3.0, 1.2, 1.4]],
    props: [
      ['tollbar', 0, 0.2, 3.6, Math.PI / 2], ['chevaux', -1.0, -1.5], ['chevaux', 1.0, 1.9],
      ['leanto', -3.3, -3.4, 3.0, 2.0, 2.0], ['taxdesk', -2.8, -1.85, 0], ['stool', -3.0, -1.25], ['notice', -0.9, -2.6, 0], ['tigerflag', -5.3, -2.3, 4.4], ['barrel', -5.0, -3.8], ['crate', -1.9, -4.0, 0.5],
      ['tent', 3.0, 5.9, 'army', 1.8, 1.9, 1.5, -0.12, { stripe: '#1e4a52' }], ['tent', 6.1, 6.1, 'army', 1.6, 1.8, 1.4, 0.1, { stripe: '#1e4a52', open: 0.4 }], ['cask', 2.4, 3.4], ['dawnflag', 7.2, 3.4, 3.6], ['rack', 0.6, 5.6],
      ['citywall', 15.5, -8.0, 12, 3.6, 2.4], ['watchtower', 10.4, -7.4],
      ['rock', -7.6, 8.4, 0.6], ['rock', -3.4, 8.8, 0.45], ['rock', 2.6, 9.2, 0.55], ['rock', 8.0, 8.6, 0.5], ['rock', -12.4, 7.6, 0.7], ['rock', 12.6, 7.4, 0.5], ['tuft', -6.6, 2.6], ['tuft', 8.6, -2.2],
      ['loads', -1.5, 0.95],
    ],
    fence: [[-6.4, -4.8, -0.2, -4.8, 1.1], [-6.4, -4.8, -6.4, -2.0, 1.1]],
    timed: [['raid', [['chevaux', -1.0, -0.8], ['chevaux', 1.0, 1.2], ['chevaux', -3.0, 0.4]]], ['night', [['hang', -1.9, 1.7, -2.4], ['hang', 3.9, 1.3, 4.8, '#e0a840', 1.1]]]],
    streets: [[[-24, 0.2], [24, 0.2]], [[-4.0, -0.9], [-3.3, -2.4]], [[3.0, 1.2], [3.6, 4.2]]].map((p, i) => [p[0], p[p.length - 1], i ? 0.45 : 1.4, p]),
    puddles: [[2.2, 1.0, 0.5, 0.2]],
    lights: [[-1.9, 1.7, -2.4, 0xffb060, 1.0, 5], [3.9, 1.3, 4.8, 0xe0a840, 0.9, 4.5]],
    smoke: [],
    spots: { gd40: { at: [0, 0.2], stand: [2.6, 1.2], top: 2.2 } },
    hub: [2.6, 1.2], routes: { gd40: [[2.6, 1.2], [2.6, 1.2]] },
    reach: 1.3,
    // 稅兵坐帳桌、一個靠橫桿；對面破曉兵一個蹲著擦槍、一個盯著稅兵（面對面）；①挑擔的打開擔子給稅兵翻；②破曉兵把水瓢遞給排隊的難民；③兩邊隔路互看
    crowd: [
      [-2.8, -1.25, 'sit:soldier:1', '!night !tide', 'tax', [2300, 2]], [0.55, -1.3, 'stand:soldier', '!night !tide', 'tax'],
      [0.6, 1.95, 'back:dawn', '!night !tide', 'dawn'], [-0.6, 2.6, 'squat:dawn:1', '!night !tide', 'dawn', [900, 2]],
      [-1.3, 0.55, 'squat:man', '!night !tide', 'search'], [-2.5, 0.3, 'point:soldier:1', '!night !tide', 'search', [1100, 2]],
      [1.9, 3.4, 'lift:dawn:1', '!night !tide', 'water'], [3.2, 3.3, 'side:refugee', '!night !tide', 'water'], [4.05, 3.35, 'side:refugee', '!night !tide', 'water'], [4.9, 3.3, 'side:woman', '!night !tide', 'water'],
      [-1.4, -1.45, 'stand:guardk', 'wanted !night !tide', 'wanted'],
      [-1.0, -1.6, 'stand:soldier', 'night', 'nightw'], [3.4, 4.6, 'stand:dawn', 'night', 'nightw'],
      [-4.0, 0.0, 'side:soldier:1', 'tide !night', 'run'], [-2.6, 0.5, 'side:dawn:1', 'tide !night', 'run'], [-1.0, -0.2, 'side:refugee:1', 'tide !night', 'run'], [0.4, 0.6, 'side:woman:1', 'tide !night', 'run'], [1.6, 0.0, 'side:dawn:1', 'tide !night', 'run'],
    ],
  };

  // ---------- 礦坡稅卡（yk09）：一條夯土坡道從左下往右上爬（往赤石廢礦），橫桿在坡口（重心）；路北小棚、告示板、白虎軍旗；路南兩輛礦車、稅兵坐車沿；坡上赭紅的岩、坡下遠處灰窯鎮的窯與煙 ----------
  const YK09 = {
    style: 'yk09', pal: 'yk09', ground: { x0: -24, z0: -22, w: 48, d: 38 },
    cam: { target: [0.6, 0, -0.4], pitch: 42, fov: 26, width: 22, follow: 0.15 },
    grade: { gain: [1, 1, 1], sat: 1 },
    blds: {},
    levels: [{ k: 'mound', at: [12, -9], rr: [13, 8.5], h: 2.6, top: 0.25 }, { k: 'mound', at: [-14, 8], rr: [8, 4], h: -0.6 }],
    patches: [{ at: [9, -6], r: [9, 5], col: ['#6c2618', '#86321e', '#5a2216'], k: 0.45 }, { at: [-9, 5], r: [7, 3], col: ['#6e6a64', '#7e7972', '#5f5b56'], k: 0.5 }],
    forest: [{ zones: [[-6, 6, 4, 2], [-12, -4, 3, 2.4], [6, 5, 3, 1.6]], n: 40, kinds: [['drygrass', 0.95, 0.62]], size: [0.7, 1.2], gap: 0.6, sway: 0.08, tilt: 1, lean: 0.05, shadow: false, seed: 81, vars: 3 }],
    clear: [[-1.8, 2.8, 1.4]],
    props: [
      ['tollbar', 0.2, 0.3, 3.0, 0.53 + Math.PI / 2], ['chevaux', -1.6, -1.2], ['leanto', -3.6, -2.8, 2.6, 1.8, 1.9], ['taxdesk', -3.4, -1.4, 0.2], ['notice', -1.3, -2.3, 0.2], ['tigerflag', -5.4, -1.6, 4.0], ['crate', -4.8, -3.6, 0.5],
      ['orecart', 2.4, 2.2, 0.5, 1], ['orecart', 4.2, 1.2, 0.5, 0], ['minecart', -5.4, 3.0], ['slag', 6.2, 3.4, 0.7], ['slag', -6.4, 1.0, 0.5], ['ore', 3.4, 3.4, 0.35],
      ['redrock', 7.0, -3.4, 1.1], ['redrock', 9.6, -1.6, 0.8], ['redrock', 5.2, -6.0, 1.3, 1.0], ['redrock', 11.2, -5.4, 1.4, 1.1], ['redrock', 13.4, -2.6, 0.9], ['redrock', 8.4, -8.6, 1.6, 1.2],
      ['kiln', -10.4, -5.0, 0.85], ['kiln', -8.0, -6.4, 0.75], ['hut', -12.8, -4.0, 2.0, 1.5], ['ashheap', -6.6, -5.4, 0.5],
      ['rock', -8.8, 7.4, 0.5], ['rock', 0.4, 8.6, 0.45], ['tuft', -2.4, -4.4], ['tuft', 5.4, 6.4],
    ],
    fence: [[-6.0, -4.2, -1.6, -4.2, 1.0]],
    timed: [['raid', [['chevaux', 1.6, 2.4], ['chevaux', -0.6, -1.0]]], ['night', [['hang', -2.4, 1.6, -1.9]]]],
    streets: [[[-24, 9.4], [-14, 6.2], [-6, 3.2], [0, 0.4], [6, -2.6], [12, -6.6], [24, -13]], [[-3.3, -1.0], [-3.6, -2.0]]].map((p, i) => [p[0], p[p.length - 1], i ? 0.45 : 1.15, p]),
    puddles: [],
    lights: [[-2.4, 1.6, -1.9, 0xffb060, 1.0, 5]],
    smoke: [[-10.2, 2.0, -5.0, 0.8], [-7.85, 1.8, -6.4, 0.7]],
    spots: { yk09: { at: [0.2, 0.3], stand: [-1.6, 2.6], top: 2.2 } },
    hub: [-1.6, 2.6], routes: { yk09: [[-1.6, 2.6], [-1.6, 2.6]] },
    reach: 1.3,
    // ①稅兵坐在礦車沿上咬銀子；②一個礦工推空車下坡、跟稅兵吵；③另一個稅兵躺在礦車上睡午覺。夜裡只剩一個守夜的
    crowd: [
      [2.45, 2.85, 'sit:coin', '!night', 'coin', [1300, 2], 0.62],
      [-4.4, 2.5, 'point:miner:1', '!night', 'argue', [800, 2]], [-3.1, 1.9, 'point:soldier', '!night', 'argue', [1000, 2]],
      [4.2, 1.2, 'lie:soldier', '!night', 'nap', [3200, 2], 1.0],
      [-3.4, -0.9, 'stand:soldier', '!night', 'desk'],
      [-1.8, -1.6, 'stand:guardk', 'wanted !night', 'wanted'],
      [-1.6, -1.4, 'stand:soldier', 'night', 'nightw'],
    ],
  };

  Object.assign(SD.AREA, { yizhan: YIZHAN, gd40: GD40, yk09: YK09 });
  // 背景人站在橋上的：墊高到橋面
  const hyY = SD.TERRAIN.field(YIZHAN);
  YIZHAN.crowd.push([-12.6, 1.0, 'side:porter:1', '!night', 'bridge', null, SD.BRIDGE ? SD.BRIDGE.y(BRIDGE, -12.6, 1.0) - hyY(-12.6, 1.0) : 1]);

  // ================== 何時：只讀狀態 ==================
  function flags(S) {
    const G = window.SHL, K = G && G._k, R0 = S && S.world && S.world.region, EV = window.SHL_EVT, f = {};
    try {
      f.hiB = !!(R0 && R0.B >= 50);
      f.raid = !!(S.quests || []).some((q) => q.kind === 'raid' && q.status !== 'done' && q.status !== 'claimed');
      f.plague = !!(EV && EV.live && EV.live().some((e) => e.key === 'plague'));
      f.tide = !!(K && K.tideOn && K.tideOn());
      f.wanted = !!(S.wanted && S.wanted.wang && S.wanted.wang.tier >= 1);
    } catch (e) { /* 只影響畫面：讀不到就當平常 */ }
    return f;
  }
  SD.TAGS = SD.TAGS || {};
  AREAS.forEach((a) => { SD.TAGS[a] = (W, S, tag) => { const f = flags(S); Object.keys(f).forEach((k) => { if (f[k]) tag(k); }); }; });
  // 會走的：夜裡、獸潮、剿匪隊過路時不走（剿匪那隊兵是背景人）；位置照現在的時間擺一次（fx=0 也看得到）
  X.onLayout.push((C) => {
    const W = C.W; if (AREAS.indexOf(W.a) < 0 || !W.road) return;
    const t = W.tags || {}, on = !t.night && !t.tide && !t.raid, now = performance.now() / 1000;
    W.road.movers.forEach((m) => { m.G.visible = on; if (on) m.set(now); });
  });

  // ================== 互動物件（SD.INTER） ==================
  SD.INTER.yizhan = {
    yizhan: { spot: 'yz_tea', follow: 0.3 },
    gd22: { fire: [-6.6, 4.4], wood: [-8.6, 4.8], look: [-5.4, 2.9], track0: [-7.2, 6.6], follow: 0.55, spot: [-15.9, -0.2, 0.2, -8.5, 1.6, 2.6] },
    gd20: { fire: [10.6, -1.6], wood: [5.6, -2.6], look: [10.8, -3.8], track0: [5.0, -4.6], follow: 0.55, spot: [6.6, 0, -6.2, 9.8, 3.4, -3.0],
      objs: [{ id: 'pavilion', k: '十里亭（歇腳）', box: [6.9, 0.5, -5.9, 9.5, 2.9, -3.3], to: 'site-nap', ring: [1.7, 1.2, 0, 0.3] }] },
    gd19: { fire: [6.6, 5.6], wood: [11.0, 6.0], look: [11.0, 3.4], track0: [7.6, 7.4], follow: 0.55, spot: [8.8, 0, 4.1, 10.0, 1.8, 5.1],
      objs: [{ id: 'stele', k: '里碑（看碑）', box: [8.8, 0, 4.1, 10.0, 1.8, 5.1], to: 'site-read', ring: [0.9, 0.6, 0, 0.2] }] },
    town: [{ id: 'teafront', k: '茶攤', box: [-5.4, 0, -1.2, -3.4, 0.9, -0.4], to: 'bld-yz_tea', ring: [1.2, 0.6] }, { id: 'cartside', k: '天星行商', box: [-0.4, 0, -1.0, 1.8, 0.9, -0.2], to: 'bld-yz_peddler', ring: [1.3, 0.6] }],
  };
  SD.INTER.gd40 = { gd40: { fire: [5.6, -2.0], wood: [7.8, -1.2], look: [4.2, -2.8], track0: [8.4, 2.4], follow: 0.15,
    objs: [{ id: 'notice', k: '告示板（看稅卡）', box: [-1.75, 0.4, -2.75, -0.05, 2.0, -2.45], to: 'site-look', ring: [1.0, 0.55, 0, 0.35] }] } };
  SD.INTER.yk09 = { yk09: { fire: [-2.2, 5.0], wood: [-4.6, 5.4], look: [0.8, 4.6], track0: [-7.0, 6.4], follow: 0.15,
    objs: [{ id: 'notice', k: '告示板（看稅卡）', box: [-2.1, 0.4, -2.5, -0.5, 2.0, -2.1], to: 'site-look', ring: [1.0, 0.55, 0, 0.35] }] } };
})();
