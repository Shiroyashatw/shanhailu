/* 《山海錄》DEV-ART2-g 水墨大陸的地貌資料：整張大陸的地形格（水墨座標）、各大區的筆法偏好、分塊的筆畫清單、路上的地景。
 * 須在 js/world.js、js/stage_data.js、js/ink_geo.js 之後載入。只算資料（畫法在 js/ui_world_ink.js、js/ui_world_ink2.js）。
 * ・地形格（LAND）：水墨座標每 GS 格一格。每一格反算回原大陸（SHL_INKGEO.inv），先把十種地形各自模糊成一張「有多像」的圖、
 *   取樣時再用兩層碎形雜訊扭一下位置，取最像的那一種——所以邊界是順的曲線、有岬灣，看不出是格子放大。
 *   灰窯原在原資料裡整片是「灰燼荒原」：照它的五個分區改成黃土平野、林、禿嶺、沼、荒坡；每個地點底下再照它是什麼地方蓋一塊（藥林在林裡、礦在山裡、關在兩山之間…）。
 * ・筆畫（chunk）：照倍率分五檔，每檔把大陸切成方塊，每塊一份筆畫清單（種子＝塊的位置，同一塊每次一樣），第一次看到才算、算過存起來（上限 CAP 筆，超過丟最久沒用的）。
 *   每一種地形自己的畫法，各大區的筆法偏好（山形、樹種、田的樣子、點色）在 STYLE。
 * ・路上的地景（landmarks）：只能看、不能點，有名字（淡墨小字）：原資料裡的地標、廟壇、渡口，加上沿路排的亭、碑、殘旗、骨架、怪樹、古道…（名字表 NAMES）。 */
'use strict';

(function () {
  const WO = window.SHL_WORLD, IG = window.SHL_INKGEO, SD = window.SHL_STAGE_DATA;
  if (!WO || !WO.data || !IG || !SD) return;
  const TW = WO.W, TH = WO.H, IW = IG.IW, IH = IG.IH, GS = 2, GW = Math.ceil(IW / GS), GH = Math.ceil(IH / GS), N = GW * GH;
  // 地形的編號（照 world_data.js 的 classes）
  const WATER = 0, VOID = 1, PLAIN = 2, FOREST = 3, SWAMP = 4, DESERT = 5, ROCK = 6, SNOW = 7, LAVA = 8, ASH = 9;
  // 各大區的筆法偏好：tint 地色、mtn 山形（尖峰 sharp、圓丘 round、斷崖 cliff、平頂 mesa、石林 pillar、禿嶺 bald）、tree 樹種（松 pine、雜木 leaf、竹 bamboo、枯 dead、柳 willow）、
  //   field 田（旱田 dry、水田 paddy）、farR 田離聚落多遠還有、extra 這一區的特別東西（窯煙、瘴霧、紅霧、廢廟、凍原、火山、怪石…）
  // DEV-ART2-h：risk 這一區的險惡度基準（0 安定…1 禁地；照世界藍圖：灰窯原是大陸最西邊還撐得住的一角、瘴澤是邪派老窩、崑崙丘紅霧最濃的前線、
  //   中山封閉只有荒原與紅霧、四凶的大荒無人）；red 整區淡淡的紅霧（裂口散在各山，只有崑崙丘、中山整片都是）；wild 沒開放的大區自己的樣子（見 genChunk 末段）
  const STYLE = {
    灰窯原: { tint: [0.80, 0.67, 0.45], mtn: ['bald', 'round', 'bald', 'mesa'], tree: ['leaf', 'dead', 'pine', 'leaf'], field: 'dry', farR: 13, extra: 'kiln', risk: 0.16 },
    瘴澤與鎮西城: { tint: [0.56, 0.63, 0.52], mtn: ['round', 'sharp', 'cliff'], tree: ['willow', 'dead', 'leaf'], field: 'paddy', farR: 18, extra: 'miasma', risk: 0.36 },
    崑崙丘: { tint: [0.74, 0.52, 0.48], mtn: ['sharp', 'pillar', 'cliff'], tree: ['pine', 'dead'], field: 'dry', farR: 6, extra: 'redmist', risk: 0.84, red: 0.55, wild: 'front' },
    中山: { tint: [0.68, 0.58, 0.54], mtn: ['cliff', 'mesa', 'pillar'], tree: ['dead', 'pine'], field: 'dry', farR: 8, extra: 'redmist', risk: 0.95, red: 0.7, wild: 'forbid' },
    北山: { tint: [0.80, 0.83, 0.86], mtn: ['sharp', 'cliff', 'round'], tree: ['pine', 'dead'], field: 'dry', farR: 8, extra: 'frost', risk: 0.58, wild: 'frost' },
    東山: { tint: [0.60, 0.70, 0.58], mtn: ['round', 'sharp', 'round', 'pillar'], tree: ['leaf', 'bamboo', 'pine'], field: 'paddy', farR: 16, extra: 'temple', risk: 0.46, wild: 'temple' },
    南山: { tint: [0.84, 0.62, 0.44], mtn: ['sharp', 'pillar', 'mesa'], tree: ['bamboo', 'leaf'], field: 'dry', farR: 13, extra: 'volcano', risk: 0.62, wild: 'fire' },
    海內: { tint: [0.64, 0.73, 0.75], mtn: ['round', 'pillar'], tree: ['willow', 'leaf'], field: 'paddy', farR: 12, extra: 'reeds', risk: 0.4, wild: 'water' },
    海外: { tint: [0.68, 0.72, 0.68], mtn: ['pillar', 'round'], tree: ['leaf', 'bamboo'], field: 'paddy', farR: 10, extra: 'odd', risk: 0.6, wild: 'odd' },
    大荒: { tint: [0.56, 0.56, 0.60], mtn: ['cliff', 'pillar'], tree: ['dead'], field: 'dry', farR: 0, extra: 'void', risk: 0.97, wild: 'void' },
  };
  // 路上地景的名字（自己取的；原資料裡有名字的地標另用原名）。照種類各一組「頭」與「尾」，依序配（頭輪一圈換尾，不重複）
  const NAMES = {
    pavilion: [['望鄉', '半程', '歇腳', '斷簷', '送客', '舊驛', '灰塵', '折柳', '十里', '飲馬', '破瓦', '聽雨'], ['亭', '臺']],
    stele: [['無字', '鎮石', '界', '斷', '功德', '指路', '禁獵', '義塚', '裂紋', '告示', '倒', '白虎'], ['碑', '碣']],
    banner: [['殘旗', '折戟', '破軍', '斷槍', '焦旗', '亡卒', '斷鼓', '血袍', '裂甲', '卸甲'], ['坡', '原', '灘', '壘']],
    skeleton: [['巨獸', '橫骨', '獸脊', '龍骨', '肋骨', '大角', '獸顱', '白脊', '牙骨', '蛇骨', '象骸', '鯨骨'], ['坡', '灘', '谷', '溝', '原']],
    oddtree: [['九頭', '吊人', '鬼手', '血', '三叉', '白皮', '獨眼', '纏藤', '哭', '千瘤', '歪脖', '雷劈'], ['槐', '柳', '松', '楓', '榆', '樟', '柏', '桑']],
    oldroad: [['古驛', '舊官', '運鹽', '馱馬', '殘棧', '石板', '燒窯', '逃兵', '送葬', '運炭'], ['道', '路', '徑']],
    cairn: [['烏石', '臥牛', '飛來', '望夫', '磨刀', '三疊', '指路', '石人', '瑪尼', '拴馬'], ['石', '堆', '崗']],
    shrine: [['土地', '無頭', '山神', '娘娘', '窯神', '斷香', '河伯', '泥菩薩', '狐仙', '五道'], ['祠', '廟', '龕']],
    beacon: [['廢烽', '舊哨', '望', '狼煙', '斷角', '空箭', '孤', '殘'], ['台', '樓', '墩', '燧']],
    ridge: [['灰脊', '駝背', '鷹嘴', '斷頭', '老鴉', '屏風', '雙乳', '石門', '犬牙', '臥龍', '禿鷲', '筆架', '赭石', '一線', '虎跳', '羊角'], ['嶺', '崖', '峰', '岡', '峽', '岩']],
    ford: [['淺水', '老', '石跳', '斷', '牛涉', '野', '獨木', '纜索', '三家', '楊柳'], ['渡', '橋', '灘']],
    pond: [['黑水', '死蛟', '月牙', '蛭', '鏡', '浮骨', '綠沫', '蛙鳴', '冷', '腥風', '沉鐘', '白鷺'], ['塘', '潭', '池', '窪']],
    // DEV-ART2-h：亂世的地景（手寫名字表沒寫到時才用）
    yizhong: [['無主', '收骨', '公葬', '百人'], ['塚', '墳']], graveyard: [['亂墳', '荒墳', '野墳', '孤魂', '草席'], ['崗', '坡', '窩']],
    ruinvillage: [['空', '燒', '半', '斷炊', '無煙'], ['村', '莊', '屯']], burntwood: [['焦', '燒', '黑', '火燎'], ['林', '樹', '坡']],
    gallows: [['絞架', '示眾', '吊索', '懸首'], ['坡', '口', '崗']], oldcamp: [['舊寨', '空寨', '破柵', '散夥'], ['坡', '嶺', '口']],
    altar: [['血', '邪', '亂石', '無名'], ['壇', '祠', '台']], mounds: [['七封', '九封', '雙封', '大封'], ['堆', '丘', '崗']],
  };


  // 原大陸幾條大河的名字（原資料的暫名就沿用；「東支支流（暫名）」改個像樣的）
  const RIVER_NAME = Object.assign({ 黑水: '黑水', 北支: '北支水', 灰窯原北支: '灰溪', 東支: '東支水', '東支支流（暫名）': '支流・苦水' }, (window.SHL_INKNAMES || {}).RIVER);   // DEV-ART2-h：手寫名字表可以改
  // 山脈（stage_data.js 的 RANGES／RANGES_INK）的名字
  const RANGE_NAME = { dongling: '灰脊嶺', nanling: '赤背嶺', beishan: '北屏山', chiling: '赤嶺', yaoling: '窯嶺', 'guanshan-e': '關山', 'xiling-n': '西嶺', 'xiling-s': '西嶺南支', kuqiu: '枯丘', 'chiling-s': '赤嶺南麓', 'zhang-n': '瘴北山', 'zhang-s': '瘴南山', zhongqiu: '中丘' };
  Object.assign(RANGE_NAME, (window.SHL_INKNAMES || {}).RANGE);

  // ======================= 雜訊與亂數 =======================
  function hash2(x, y, s) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vn(x, y, s) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash2(i, j, s) * (1 - a) + hash2(i + 1, j, s) * a) * (1 - b) + (hash2(i, j + 1, s) * (1 - a) + hash2(i + 1, j + 1, s) * a) * b; }
  function fbm(x, y, s) { return (vn(x, y, s) * 0.5 + vn(x * 2.03, y * 2.03, s + 7) * 0.3 + vn(x * 4.1, y * 4.1, s + 13) * 0.2); }
  function rnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hashS(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ======================= 地形格 =======================
  let L = null;   // { cls, reg, dep, set } 都是 GW×GH
  const posOf = (id) => (window.SHL_DATA && window.SHL_DATA.NODES[id] ? IG.pos(id) : null);   // 輿圖上的點（區）就是 GEO.AT；這一局沒有的地點（例如第二區沒載入）不算
  function blurRaw(a, r) {
    const t = new Float32Array(a.length), o = new Float32Array(a.length);
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const xx = x + k; if (xx >= 0 && xx < TW) { s += a[y * TW + xx]; n++; } } t[y * TW + x] = s / n; }
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const yy = y + k; if (yy >= 0 && yy < TH) { s += t[yy * TW + x]; n++; } } o[y * TW + x] = s / n; }
    return o;
  }
  // 每一格到「別種地形」的距離（格；兩趟倒角）：山的高、林心、沼心、離岸多遠都用它
  function depth(cls) {
    const d = new Float32Array(N), BIG = 99;
    for (let i = 0; i < N; i++) d[i] = BIG;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = y * GW + x, c = cls[i]; if (x && cls[i - 1] !== c) d[i] = 1; else if (y && cls[i - GW] !== c) d[i] = 1; else d[i] = Math.min(d[i], (x ? d[i - 1] : BIG) + 1, (y ? d[i - GW] : BIG) + 1); }
    for (let y = GH - 1; y >= 0; y--) for (let x = GW - 1; x >= 0; x--) { const i = y * GW + x, c = cls[i]; if (x < GW - 1 && cls[i + 1] !== c) d[i] = Math.min(d[i], 1); if (y < GH - 1 && cls[i + GW] !== c) d[i] = Math.min(d[i], 1); d[i] = Math.min(d[i], (x < GW - 1 && cls[i + 1] === c ? d[i + 1] : BIG) + 1, (y < GH - 1 && cls[i + GW] === c ? d[i + GW] : BIG) + 1); }
    return d;
  }
  // 多個起點的距離場（格）
  function seedDist(seeds) {
    const d = new Float32Array(N).fill(999);
    seeds.forEach((s) => { const x = clamp(Math.round(s[0] / GS), 0, GW - 1), y = clamp(Math.round(s[1] / GS), 0, GH - 1); d[y * GW + x] = 0; });
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = y * GW + x; if (x) d[i] = Math.min(d[i], d[i - 1] + 1); if (y) d[i] = Math.min(d[i], d[i - GW] + 1); if (x && y) d[i] = Math.min(d[i], d[i - GW - 1] + 1.414); if (y && x < GW - 1) d[i] = Math.min(d[i], d[i - GW + 1] + 1.414); }
    for (let y = GH - 1; y >= 0; y--) for (let x = GW - 1; x >= 0; x--) { const i = y * GW + x; if (x < GW - 1) d[i] = Math.min(d[i], d[i + 1] + 1); if (y < GH - 1) d[i] = Math.min(d[i], d[i + GW] + 1); if (x < GW - 1 && y < GH - 1) d[i] = Math.min(d[i], d[i + GW + 1] + 1.414); if (y < GH - 1 && x) d[i] = Math.min(d[i], d[i + GW - 1] + 1.414); }
    return d;
  }
  // 每個地點底下該是什麼地（SD.AREA 的筆法 → 地形），範圍是半徑或片的多邊形
  const OWN = { field: PLAIN, heath: FOREST, snag: FOREST, grove: FOREST, marsh: SWAMP, abyss: SWAMP, ferry: SWAMP, mine: ROCK, kiln: PLAIN, mound: PLAIN, pass: PLAIN, gate: PLAIN, bone: ASH, tomb: PLAIN, rift: LAVA };
  function build() {
    if (L) return L;
    const T = WO.grid('terrain'), RG = WO.grid('regions'), ZN = WO.grid('huiyao'), HYR = WO.data.regionNames.indexOf('灰窯原') + 1;
    // 灰窯原：照分區改（官道帶→平野、野徑藥林→林、窯礦坡→山、腐沼塚地→沼、獸徑裂口→荒原）
    const ZMAP = [PLAIN, PLAIN, FOREST, ROCK, SWAMP, ASH];
    const T2 = new Uint8Array(TW * TH); for (let i = 0; i < T2.length; i++) T2[i] = RG[i] === HYR && T[i] === ASH ? ZMAP[ZN[i]] : T[i];
    const B = []; for (let c = 0; c < 10; c++) { const a = new Float32Array(TW * TH); for (let i = 0; i < a.length; i++) a[i] = T2[i] === c ? 1 : 0; B.push(blurRaw(a, 1)); }
    const at = (A, x, y) => { x -= 0.5; y -= 0.5; const i = clamp(Math.floor(x), 0, TW - 2), j = clamp(Math.floor(y), 0, TH - 2), u = clamp(x - i, 0, 1), v = clamp(y - j, 0, 1), k = j * TW + i; return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + TW] * (1 - u) + A[k + TW + 1] * u) * v; };
    const cls = new Uint8Array(N), reg = new Uint8Array(N), raw = new Float32Array(N * 2);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const X = (x + 0.5) * GS, Y = (y + 0.5) * GS, q = IG.inv(X, Y, true), i = y * GW + x;
      // 兩層碎形扭位置（原座標格）：大的岬灣、小的碎邊
      const wx = q[0] + (fbm(X * 0.018, Y * 0.018, 3) - 0.5) * 2.6 + (fbm(X * 0.07, Y * 0.07, 5) - 0.5) * 0.9;
      const wy = q[1] + (fbm(X * 0.018 + 9, Y * 0.018, 4) - 0.5) * 2.6 + (fbm(X * 0.07, Y * 0.07 + 3, 6) - 0.5) * 0.9;
      raw[i * 2] = q[0]; raw[i * 2 + 1] = q[1];
      let best = 0, bv = -1; for (let c = 0; c < 10; c++) { const v = at(B[c], wx, wy) + (c === WATER ? 0.04 : 0); if (v > bv) { bv = v; best = c; } }
      cls[i] = best;
      const rx = clamp(Math.floor(wx), 0, TW - 1), ry = clamp(Math.floor(wy), 0, TH - 1); reg[i] = RG[ry * TW + rx];
    }
    // 灰窯原的山脈（stage_data.js 的 RANGES、RANGES_INK）：沿走向一條禿嶺（寬照峰寬，邊用雜訊扭）
    const ranges = SD.RANGES.map((G) => Object.assign({}, G, { spine: G.spine.map((q) => IG.xy(q[0], q[1])) })).concat(SD.RANGES_INK || []);
    ranges.forEach((G) => {
      if (G.back) return;
      const sp = G.spine, hw = G.w * 0.42;
      for (let k = 1; k < sp.length; k++) {
        const a = sp[k - 1], b = sp[k], x0 = Math.floor((Math.min(a[0], b[0]) - hw * 2) / GS), x1 = Math.ceil((Math.max(a[0], b[0]) + hw * 2) / GS), y0 = Math.floor((Math.min(a[1], b[1]) - hw * 2) / GS), y1 = Math.ceil((Math.max(a[1], b[1]) + hw * 2) / GS);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
          const X = (x + 0.5) * GS, Y = (y + 0.5) * GS, dx = b[0] - a[0], dy = b[1] - a[1], u = clamp(((X - a[0]) * dx + (Y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(a[0] + dx * u - X, a[1] + dy * u - Y);
          const i = y * GW + x; if (d < hw * (0.7 + 0.6 * vn(X * 0.2, Y * 0.2, 17)) && cls[i] !== WATER) cls[i] = ROCK;
        }
      }
    });
    // 每個地點底下照它是什麼地方蓋一塊（關、隘：路是平地、兩邊是山）
    Object.keys(SD.AREA).forEach((id) => {
      const A = SD.AREA[id], p = posOf(id); if (!p) return;
      const P = IG.patch(id), own = OWN[A.k], r = A.r * (A.k === 'field' ? 1.5 : 1.15), R = P ? Math.max(P.box[2] - P.box[0], P.box[3] - P.box[1]) / 2 + 3 : r * 1.6 + 2;
      const cx = P ? P.cx : p[0], cy = P ? P.cy : p[1];
      for (let y = Math.floor((cy - R) / GS); y <= (cy + R) / GS; y++) for (let x = Math.floor((cx - R) / GS); x <= (cx + R) / GS; x++) {
        if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
        const X = (x + 0.5) * GS, Y = (y + 0.5) * GS, i = y * GW + x, n = (vn(X * 0.35, Y * 0.35, 21) - 0.5) * 2.2;
        const inside = P ? IG.polyDist(P.poly, X, Y) < 1.2 + n : Math.hypot(X - p[0], Y - p[1]) < r + n;
        if (A.k === 'pass' || A.k === 'gate') {   // 關：上下兩塊山、中間一條平地
          const dy = Y - p[1], dx = X - p[0], rr = A.r * 1.2;
          if (Math.abs(dy) > rr * 0.32 && Math.abs(dy) < rr * 1.25 && Math.abs(dx) < rr * (1.1 - Math.abs(dy) / rr * 0.3) + n) cls[i] = ROCK;
          else if (Math.hypot(dx, dy) < rr * 0.6) cls[i] = PLAIN;
          continue;
        }
        if (A.k === 'kiln' || A.k === 'mound') { const d = Math.hypot(X - p[0], Y - p[1]); if (d < A.r * 0.7) cls[i] = PLAIN; else if (d < A.r * 1.5 + n && cls[i] !== WATER) cls[i] = ROCK; continue; }
        if (inside) cls[i] = own;
      }
    });
    // 渡口：點的南邊一塊水
    Object.keys(SD.AREA).forEach((id) => { if (SD.AREA[id].k !== 'ferry') return; const p = posOf(id); if (!p) return; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const X = p[0] + 0.3 + x * GS * 0.5, Y = p[1] + 1.6 + y * GS * 0.4, i = clamp(Math.floor(Y / GS), 0, GH - 1) * GW + clamp(Math.floor(X / GS), 0, GW - 1); if (Math.hypot(x, y) < 3.2) cls[i] = WATER; } });
    // 聚落：輿圖上的城鎮村營（地點），加上只能看的城、鎮、村、聚落（原資料的點）
    const set = [];
    Object.keys(SD.AREA).forEach((id) => { const A = SD.AREA[id]; if (A.k === 'field') set.push(posOf(id)); });
    WO.PLIST.forEach((p) => { if (/^(大城|城|鎮|村)$/.test(p.type) && !WO.isOpen(p.x, p.y)) set.push(IG.xy(p.x, p.y)); });   // 開放的大區只認輿圖上的地點（原資料的棚戶、營地不算村）
    L = { cls, reg, raw, dep: depth(cls), set: seedDist(set.filter(Boolean)), sets: set.filter(Boolean) };
    return L;
  }
  const ix = (x, y) => clamp(Math.floor(y / GS), 0, GH - 1) * GW + clamp(Math.floor(x / GS), 0, GW - 1);
  const clsAt = (x, y) => build().cls[ix(x, y)];
  const regAt = (x, y) => build().reg[ix(x, y)];
  const depAt = (x, y) => build().dep[ix(x, y)] * GS;      // 水墨格
  const setAt = (x, y) => build().set[ix(x, y)] * GS;      // 水墨格
  const regName = (r) => WO.data.regionNames[r - 1] || '大荒';
  const styleAt = (x, y) => STYLE[regName(regAt(x, y))] || STYLE.大荒;

  // ======================= DEV-ART2-h：險惡度、紅霧、塚地三張場（GW×GH，0..1；只算一次） =======================
  // 險惡度 dg：大區基準＋離聚落多遠＋官道邊上減一點＋灰窯原各分區（腐沼塚地、獸徑裂口加、官道帶減）＋各地點的險級（低／中／高／極高，往外淡出）＋離酉神裂口多近。
  // 紅霧 red：裂口一帶，順著往東漫的方向拉長（「紅霧要往東漫」），越近越濃；崑崙丘、中山整片一層。塚地 tomb：亂葬崗、亂葬古窯附近，加上「腐沼塚地」整個分區（不以任何隱藏地點為中心）。
  // 隱藏地點（鴉巢、無名古塚）不算進任何一張場：輿圖上不會有以它為中心的記號。
  const RISKV = { 低: -0.06, 中: 0.07, 高: 0.2, 極高: 0.34 }, ZONE_DG = [0, -0.1, 0.2, 0.1, 0.2, 0.26];   // 野徑藥林：官府手伸不到、劫匪在這裡等人
  let FX = null;
  function riskOf(id) { const D = window.SHL_DATA, n = D.NODES[id], a = (D.WILDS || {})[id] || (D.DUNGEONS || {})[id] || (n && D.SITES && D.SITES[n.pt]) || {}; return a.risk; }
  function fieldSources() {
    const D = window.SHL_DATA, SI = window.SHL_SITES;
    const ok = (id) => !!(D.NODES[id] && !D.NODES[id].hidden && (!SI || !SI.onMap || SI.onMap(id)) && posOf(id));
    return { ok, ids: Object.keys(D.NODES).filter(ok) };
  }
  function fields() {
    if (FX) return FX;
    const L0 = build(), D = window.SHL_DATA, ZN = WO.grid('huiyao'), M = window.SHL_WMAP, src = fieldSources(), ids = src.ids;
    const rs = [];
    D.EDGES.forEach((e) => {
      if (!e.road || !src.ok(e.a) || !src.ok(e.b)) return;
      let p = null; try { p = M && M.edgePath ? M.edgePath(e) : null; } catch (er) { p = null; }
      if (!p || p.length < 2) p = [posOf(e.a), posOf(e.b)];
      for (let k = 1; k < p.length; k++) { const a = p[k - 1], b = p[k], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let j = 0; j <= n; j++) rs.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); }
    });
    const road = rs.length ? seedDist(rs) : new Float32Array(N).fill(999);
    const AK = (id) => (SD.AREA[id] || {}).k, rifts = ids.filter((id) => AK(id) === 'rift').map(posOf), tombs = ids.filter((id) => AK(id) === 'tomb' || AK(id) === 'kiln').map(posOf);
    const dg = new Float32Array(N), red = new Float32Array(N), tomb = new Float32Array(N), HYR = WO.data.regionNames.indexOf('灰窯原') + 1;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const i = y * GW + x, X = (x + 0.5) * GS, Y = (y + 0.5) * GS, ST = STYLE[regName(L0.reg[i])] || STYLE.大荒;
      let v = ST.risk + clamp((L0.set[i] * GS - 10) / 80, 0, 1) * 0.3 - clamp(1 - road[i] * GS / 14, 0, 1) * 0.14, r = (ST.red || 0) * (0.55 + 0.45 * vn(X * 0.02, Y * 0.06, 141)), t = 0;
      if (L0.reg[i] === HYR) { const rx = clamp(Math.floor(L0.raw[i * 2]), 0, TW - 1), ry = clamp(Math.floor(L0.raw[i * 2 + 1]), 0, TH - 1), zn = ZN[ry * TW + rx]; v += ZONE_DG[zn] || 0; if (zn === 4) t = 0.3 + 0.35 * vn(X * 0.05, Y * 0.05, 143); }
      rifts.forEach((p) => { const dx = X - p[0], dy = Y - p[1], d = Math.hypot(dx, dy), e = Math.hypot(dx > 0 ? dx * 0.5 : dx * 1.3, dy * 1.25); v += Math.exp(-d / 45) * 0.36; r = Math.max(r, Math.exp(-e / 45) * (0.75 + 0.25 * vn(X * 0.03, Y * 0.09, 145))); });
      tombs.forEach((p) => { const d = Math.hypot(X - p[0], Y - p[1]); t = Math.max(t, Math.exp(-Math.pow(d / 16, 2))); });
      dg[i] = v; red[i] = clamp(r, 0, 1); tomb[i] = clamp(t, 0, 1);
    }
    ids.forEach((id) => {
      const rv = RISKV[riskOf(id)]; if (!rv) return; const p = posOf(id), R = 22;
      for (let y = Math.max(0, Math.floor((p[1] - R * 2) / GS)); y <= Math.min(GH - 1, (p[1] + R * 2) / GS); y++) for (let x = Math.max(0, Math.floor((p[0] - R * 2) / GS)); x <= Math.min(GW - 1, (p[0] + R * 2) / GS); x++) { const d = Math.hypot((x + 0.5) * GS - p[0], (y + 0.5) * GS - p[1]); dg[y * GW + x] += rv * Math.exp(-Math.pow(d / R, 2)); }
    });
    for (let i = 0; i < N; i++) dg[i] = clamp(dg[i], 0, 1);
    FX = { dg, red, tomb, road, src: ids };
    return FX;
  }
  const dangerAt = (x, y) => fields().dg[ix(x, y)], redAt = (x, y) => fields().red[ix(x, y)], tombAt = (x, y) => fields().tomb[ix(x, y)];

  // ======================= 不畫筆畫的地方：大片地方的片（它自己有畫法）、地點正下方 =======================
  let SKIP = null;
  function skipList() {
    if (SKIP) return SKIP;
    SKIP = [];
    Object.keys(SD.AREA).forEach((id) => { const p = posOf(id), P = IG.patch(id), A = SD.AREA[id]; if (!p) return; SKIP.push(P ? { P } : { x: p[0], y: p[1], r: A.r * 0.8 }); });
    return SKIP;
  }
  const skipped = (x, y) => skipList().some((s) => (s.P ? IG.polyDist(s.P.poly, x, y) < 0.5 : Math.hypot(x - s.x, y - s.y) < s.r));

  // ======================= 分塊的筆畫 =======================
  // 倍率分五檔：z 的範圍、撒點的間距 sp（水墨格；大約每 13px 一個候選點）、塊大小＝sp×12
  const BANDS = [{ z0: 0.5, z1: 1.2, sp: 13 }, { z0: 1.3, z1: 3.5, sp: 5.6 }, { z0: 3.6, z1: 7, sp: 2.6 }, { z0: 7.5, z1: 13, sp: 1.25 }, { z0: 14, z1: 40, sp: 0.62 }];
  const bandOf = (z) => { for (let b = 0; b < BANDS.length; b++) if (z <= BANDS[b].z1) return b; return BANDS.length - 1; };
  const CAP = 90000;   // 快取的筆畫總數上限（約 10MB）
  const CACHE = new Map(); let COUNT = 0, HIT = 0, MISS = 0;
  function pickOf(list, v) { return list[Math.min(list.length - 1, Math.floor(v * list.length))]; }
  // DEV-ART2-h：亂世的痕跡。照險惡度分三檔（安定 calm、中間 mid、險地 wild）挑，塚地另一組；沒開放的大區各有自己的一組（照設定檔：崑崙丘前線、中山禁地、北山冰原與對峙、
  //   東山廢廟與難民、南山火山、海內水路、海外異域、大荒異獸）。只畫、不可點。不畫肢體：用殘、破、荒、焦、空。
  const CHAOS = {
    calm: ['fallow', 'fallow', 'yizhong', 'newgraves', 'shack', 'fallow', 'cracked', 'yizhong', 'deadkiln'],
    mid: ['fallow', 'ruin', 'ruin', 'burnt', 'graves', 'gallows', 'shack', 'banditcamp', 'cart', 'newgraves', 'battle', 'bigbones', 'dryriver', 'cracked', 'deadkiln', 'crows', 'graves'],
    wild: ['scorch', 'scorch', 'corpsepit', 'deadwood', 'oddrock', 'fissure', 'altar', 'crows', 'cracked', 'graves', 'bigbones', 'ruin', 'burnt'],
    tomb: ['tombfield', 'graves', 'statue', 'dugmound', 'graves', 'tombfield', 'crows', 'dugmound'],
    front: ['battle', 'fissure', 'bigbones', 'scorch', 'crows', 'battle', 'corpsepit'],
    forbid: ['scorch', 'fissure', 'ruin', 'cracked', 'corpsepit', 'altar'],
    frost: ['icecrack', 'wallruin', 'battle', 'bigbones', 'icecrack'],
    temple: ['shrineruin', 'shack', 'graves', 'ruin', 'newgraves', 'shrineruin'],
    fire: ['scorch', 'fireglow', 'fissure', 'cracked', 'fireglow'],
    water: ['wreck', 'ruin', 'shack', 'wreck'],
    odd: ['oddrock', 'oddwater', 'bigprint', 'oddrock', 'oddwater'],
    void: ['bigprint', 'bigbones', 'oddrock', 'fissure', 'bigprint'],
  };
  const LOWK = { fallow: 1, scorch: 1, cracked: 1, dryriver: 1, icecrack: 1, oddwater: 1, fireglow: 1, gully: 1, scree: 1 };   // 貼地的畫在下層
  const tierOf = (dg) => (dg < 0.34 ? 'calm' : dg < 0.6 ? 'mid' : 'wild');
  function genChunk(b, ci, cj) {
    const B = BANDS[b], sp = B.sp, CS = sp * 12, x0 = ci * CS, y0 = cj * CS, R = rnd(hashS(b + ':' + ci + ':' + cj)), out = [];
    const zr = [B.z0, B.z1], L0 = build(), F = fields();
    const add = (o) => { o.z0 = zr[0]; o.z1 = zr[1]; if (o.ord === undefined) o.ord = 2; if (o.tone === undefined) o.tone = 1; if (b <= 1) o.tone *= 1.18; if (o.br === undefined) o.br = (o.s || o.w || 1) * 1.2 + 0.5; o.land = 1; out.push(o); };   // 遠看墨色加重一到兩成
    const chaos = (list, px, py, v, seed, dg, extra) => { const k = pickOf(list, v), s = b <= 1 ? sp * 1.1 : Math.min(3.4, sp * 2); add(Object.assign({ k, x: px, y: py, s, seed, tone: 0.82 + dg * 0.25, clr: 1, a: v * 6, ord: LOWK[k] ? 1 : 2, br: s * 1.7, dg: Math.round(dg * 100) / 100 }, extra || {})); };
    // 田：照全大陸同一張格子鋪（一列錯半格，像真的田），聚落近的密、遠的疏；旱田、水田照大區。險惡度高的地方田少、荒的多；田之間有空著的
    if (b >= 2) {
      const FW0 = sp * 2.3, FH0 = FW0 * 0.56;
      for (let j = Math.ceil(y0 / FH0); j * FH0 < y0 + CS; j++) for (let k = Math.ceil(x0 / FW0) - 1; k * FW0 < x0 + CS; k++) {
        const cx = (k + (j % 2 ? 0.5 : 0) + (hash2(j, 0, 5) - 0.5) * 0.3) * FW0, cy = j * FH0; if (cx < x0 || cx >= x0 + CS || cx < 0 || cy < 0 || cx >= IW || cy >= IH) continue;
        const i = ix(cx, cy); if (L0.cls[i] !== PLAIN || skipped(cx, cy)) continue;
        const ST = STYLE[regName(L0.reg[i])] || STYLE.大荒, near = clamp(1 - L0.set[i] * GS / (ST.farR || 1), 0, 1), h = hash2(k, j, 77), dg = F.dg[i];
        if (h > near * 1.15 * (1 - dg * 0.9) || vn(cx * 0.09, cy * 0.09, 81) < 0.3 || vn(cx * 0.035, cy * 0.035, 85) < 0.2) continue;
        const fal = hash2(k, j, 79) < 0.1 + dg * 1.3, v = ((k + 2 * j + (hash2(Math.floor(k / 4), j, 87) < 0.5 ? 0 : 2)) % 4 + 4) % 4;   // 變體：同一列相鄰的格一定不同形（每 4 格一組再錯開，不是死板的輪流）
        add({ k: fal ? 'fallow' : ST.field === 'paddy' ? 'paddy' : 'dikes', v, x: cx, y: cy, s: FW0 * (0.92 + hash2(k, j, 89) * 0.26), a: (vn(cx * 0.01, cy * 0.01, 83) - 0.5) * 0.3 + (v - 1.5) * 0.06, seed: (k * 7919 + j * 104729) >>> 0, tone: 0.55 + near * 0.45, clr: 1, ord: 1 });
      }
    }
    for (let y = y0; y < y0 + CS; y += sp) for (let x = x0; x < x0 + CS; x += sp) {
      const px = x + R() * sp, py = y + R() * sp, rr = R(), r2 = R(), r3 = R();
      if (px < 0 || py < 0 || px >= IW || py >= IH) continue;
      const i = ix(px, py), c = L0.cls[i], dep = L0.dep[i] * GS, ST = STYLE[regName(L0.reg[i])] || STYLE.大荒, seed = (hashS(px.toFixed(2) + ',' + py.toFixed(2)) ^ b) >>> 0;
      if (c !== WATER && c !== VOID && skipped(px, py)) continue;
      const n1 = vn(px * 0.05, py * 0.05, 31), n2 = vn(px * 0.13, py * 0.13, 37), dg = F.dg[i], tb = F.tomb[i], red = F.red[i];
      // 紅霧：裂口一帶與它往東漫的方向，淡朱的橫霧帶，越近越濃
      if (red > 0.2 && c !== WATER && r3 < red * (b <= 2 ? 0.1 : 0.05)) add({ k: 'redband', x: px, y: py, s: sp * (2.4 + red * 3.2), a: 0.35 + red * 0.65, seed, ord: 3, br: sp * (2.6 + red * 3.4) });
      // 塚地：成片的封土堆、石像生殘件、盜洞、荒墳（讓人知道「這一帶地下有東西」）
      if (tb > 0.3 && c !== WATER && c !== VOID && b >= 2 && rr < tb * 0.035 * (vn(px * 0.08, py * 0.08, 153) > 0.5 ? 2.2 : 0.2)) { chaos(CHAOS.tomb, px, py, r2, seed, dg); continue; }
      // 打破單調：大片同類地形中間一道溝、一片石灘、一塊焦地、一座孤丘
      if ((c === PLAIN || c === FOREST || c === ASH) && b >= 1) {
        if (Math.abs(vn(px * 0.012, py * 0.012, 97) - 0.5) < 0.007 && r3 < 0.7) { add({ k: 'gully', x: px, y: py, s: sp * 3.2, a: vn(px * 0.004, py * 0.004, 98) * 6, seed, tone: 0.7 + dg * 0.3, ord: 1, br: sp * 2.2 }); continue; }
        if (vn(px * 0.025, py * 0.025, 99) > 0.84 && rr < 0.3) { add({ k: dg > 0.45 ? 'scorch' : c === FOREST ? 'knoll' : 'scree', x: px, y: py, s: sp * (dg > 0.45 ? 2.2 : 1.5), seed, tone: 0.8, clr: 1, ord: 1, br: sp * 2 }); continue; }
      }
      if (c === ROCK) {
        // 山：成脈（深的地方起峰，越深越高）、山腳一圈丘；山形照大區偏好；遠近三層。每一檔有一個「一座山多寬」（PW），近看山不會變成一片小三角
        const PW = [22, 11, 7, 4.4, 2.8][b], h = clamp(dep / 12, 0, 1.6), shape = pickOf(ST.mtn, (n1 * 0.7 + r3 * 0.3)), pk = clamp((sp / PW) * (sp / PW) * 2.4, 0, 0.8), tk = 1 + dg * 0.2;
        if (dep < Math.max(sp * 0.6, PW * 0.3)) { if (rr < clamp(pk * 1.6, 0, 0.55)) add({ k: 'hill', x: px, y: py, s: PW * (0.5 + r2 * 0.3), seed, tone: (0.55 + n2 * 0.3) * tk, ochre: shape === 'bald' ? 1 : 0, fill: 1, clr: 1, br: PW * 0.5 }); else if (b >= 3 && rr < pk * 4) add({ k: 'cun', x: px, y: py, s: sp * 1.4, seed, tone: 0.4 * tk, ochre: shape === 'bald' ? 1 : 0, clr: 1 }); else if (b >= 2 && dg > 0.45 && rr > 0.975) chaos(dg > 0.65 ? ['fissure', 'oddrock', 'crows'] : ['scree', 'oddrock', 'crows'], px, py, r2, seed, dg); continue; }
        if (rr < pk) {
          const layer = h > 1 && r2 < 0.55 ? 0 : h > 0.55 ? 1 : 2;   // 0 近山（濃墨皴擦）1 中山（淡墨）2 遠山（輪廓＋一抹青）
          const w = PW * (0.7 + h * 0.55) * (0.8 + r2 * 0.4);
          add({ k: 'mtn', x: px, y: py + (layer === 2 ? -PW * 0.15 : 0), w, h: w * (shape === 'mesa' ? 0.42 : shape === 'round' || shape === 'bald' ? 0.5 : shape === 'pillar' ? 0.95 : 0.7) * (0.75 + h * 0.25), shape, layer, seed, ord: layer === 2 ? 1 : 2, clr: 1, br: w, tone: tk });
        } else if (b >= 2 && rr < pk + 0.25) add({ k: 'cun', x: px, y: py, s: sp * 1.4, seed, tone: 0.5 * tk, ochre: shape === 'bald' ? 1 : 0, clr: 1 });
        if (b >= 1 && Math.abs(n1 - 0.5) < 0.03 && r3 < 0.5) add({ k: 'mist', x: px, y: py + sp * 0.3, rx: PW * 1.2, ry: PW * 0.18, a: 0.7, seed, ord: 3, br: PW * 1.3 });   // 山與山之間的雲：分層透氣
      } else if (c === FOREST) {
        // 林：樹種成片（雜訊決定）、林心是成團的樹冠、林緣一棵一棵疏下去、雜訊高的地方是林間空地。險惡度高的林子枯的多、有燒過的一塊
        let kind = pickOf(ST.tree, vn(px * 0.04, py * 0.04, 41)); const core = clamp(dep / (sp * 2.2), 0, 1);
        if (dg > 0.45 && vn(px * 0.03, py * 0.03, 43) < (dg - 0.35) * 1.4) kind = 'dead';
        if (dg > 0.42 && r3 < (dg - 0.35) * 0.06) { chaos(dg > 0.62 ? ['burnt', 'deadwood', 'crows', 'altar'] : ['burnt', 'shack', 'gallows', 'deadwood'], px, py, r2, seed, dg); continue; }
        if (n2 > 0.74 && core > 0.4) { if (b >= 3 && rr < 0.3) add({ k: 'grass', v: Math.floor(r2 * 4), x: px, y: py, s: 0.3, seed, tone: 0.6, clr: 1 }); continue; }   // 林間空地
        const tt = 1 + dg * 0.2;
        if (b <= 2 || (core > 0.45 && rr < 0.8)) add({ k: 'grove', t: kind, x: px, y: py, s: sp * (b <= 2 ? 1.3 : 1.7) * (0.85 + r2 * 0.3), seed, tone: (b <= 1 ? 1.1 : 0.7 + core * 0.3) * tt, clr: 1 });
        else if (rr < 0.35 + core * 0.5) add({ k: 'tree', t: kind, x: px, y: py, s: Math.min(1.6, sp * 0.9) * (0.8 + r2 * 0.4), seed, tone: (0.7 + core * 0.3) * tt, clr: 1 });
        if (b >= 3 && r3 < 0.012) add({ k: 'trail', x: px, y: py, s: sp * 9, a: n1 * 6, seed, tone: 0.5, br: sp * 5 });   // 林間小徑
      } else if (c === PLAIN) {
        // 平野：田另外照格子鋪（見上面）；這裡是草坡、成叢的樹、土丘、地色的淡染、小溪、古道舊痕、村與墳、放牧——太平的東西隨險惡度變少，亂世的痕跡變多
        const ds = L0.set[i] * GS, fr = ST.farR || 1, near = clamp(1 - ds / fr, 0, 1), calm = 1 - dg, cn = vn(px * 0.05, py * 0.05, 151);   // cn：亂世的痕跡一片一片聚著（一處廢村旁邊是荒墳與焦地），不是均勻撒
        if (b <= 1) {
          if (rr < near * 0.8 * calm) add({ k: 'fields', x: px, y: py, s: sp * 1.2, a: (n1 - 0.5) * 0.8, wet: ST.field === 'paddy' ? 1 : 0, seed, tone: 0.8, clr: 1 });
          else if (dg > 0.5 && r2 < (dg - 0.4) * 0.7) add({ k: 'scorch', x: px, y: py, s: sp * 1.3, seed, tone: 0.6 + dg * 0.4, clr: 1, ord: 1 });
          else if (r2 < 0.16) add({ k: 'grove', t: dg > 0.5 ? 'dead' : pickOf(ST.tree, n2), x: px, y: py, s: sp * 0.8, seed, tone: 0.8, clr: 1 });
          else if (r2 < 0.32) add({ k: 'hill', x: px, y: py, s: sp * 1.2, seed, tone: 0.5, ochre: ST.extra === 'kiln' ? 1 : 0, clr: 1 });
          else if (r2 < 0.42) add({ k: 'dry', x: px, y: py, s: sp * 1.1, seed, tone: 0.45, clr: 1 });
          else if (dg > 0.3 && r2 < 0.42 + dg * 0.12) add({ k: 'graves', x: px, y: py, s: sp * 0.9, seed, tone: 0.9, clr: 1 });
          else if (ST.wild && r3 < 0.06 + dg * 0.08) chaos(CHAOS[ST.wild], px, py, rr, seed, dg);   // 沒開放的大區遠看就要看得出性格
          continue;
        }
        if (near > 0.35 && rr < near * (1 - dg * 0.7)) { if (b >= 3 && r3 < 0.006) chaos(['palisade', 'notice', 'yizhong', 'fallow', 'notice'], px, py, r2, seed, dg); continue; }   // 聚落邊上是田（格子）；邊地：柵與望樓、告示碑、義塚
        if (r3 < (0.006 + dg * 0.045) * (cn > 0.55 ? 2 : 0.4)) { chaos(CHAOS[ST.wild && dg > 0.5 ? ST.wild : tierOf(dg)], px, py, r2, seed, dg); continue; }
        const q = rr;
        if (n1 > 0.6 && q < 0.3 * calm) add({ k: 'meadow', v: Math.floor(r2 * 4), x: px, y: py, s: sp * 2.2 * (0.75 + r3 * 0.5), seed, tone: 0.7, clr: 1, ord: 1 });
        else if (q < 0.06 * (1 - dg * 0.5)) add({ k: 'copse', v: Math.floor(r2 * 4), t: dg > 0.45 ? 'dead' : pickOf(ST.tree, n2), x: px, y: py, s: Math.min(1.3, sp * 0.8) * (0.8 + r3 * 0.4), seed, tone: 0.8, clr: 1, br: sp * 2 });
        else if (q < 0.15) add({ k: 'grass', v: Math.floor(r2 * 4), x: px, y: py, s: Math.max(0.3, sp * 0.4) * (0.7 + r3 * 0.6), seed, tone: 0.55 + n2 * 0.3, clr: 1, ord: 1 });
        else if (q < 0.15 + (n2 > 0.55 ? 0.12 : 0.04)) add({ k: 'hill', x: px, y: py, s: sp * (1.6 + r2), seed, tone: 0.5 + dg * 0.2, ochre: ST.extra === 'kiln' ? 1 : 0, fill: 1, clr: 1 });
        else if (q < 0.33) add({ k: 'wash', x: px, y: py, s: sp * 3, seed, c: ST.extra === 'kiln' || ST.extra === 'volcano' ? 1 : 0, ord: 0, br: sp * 3 });
        else if (q < 0.336 && b >= 3) add({ k: dg > 0.4 ? 'dryriver' : 'creek', x: px, y: py, s: sp * 10, a: n1 * 6, seed, br: sp * 6, ord: 0, long: 1 });
        else if (q < 0.338 && b >= 3) add({ k: 'trace', x: px, y: py, s: sp * 8, a: n2 * 6, seed, tone: 0.5, br: sp * 4.5, ord: 1 });
        else if (q < 0.342 && ds > fr * 0.6) add({ k: dg > 0.3 ? 'ruin' : 'hamlet', x: px, y: py, s: Math.min(2.2, sp * 1.4), seed, tone: 0.8, clr: 1 });
        else if (q < 0.35) add({ k: 'grave', x: px, y: py, s: Math.min(0.6, sp * 0.5), seed, clr: 1 });
        else if (q < 0.356 && b >= 3 && dg < 0.3) add({ k: 'herd', x: px, y: py, s: sp * 1.4, seed, tone: 0.7, clr: 1 });
        else if (ST.extra === 'kiln' && q < 0.36) add({ k: 'smoke', x: px, y: py, s: Math.min(1.6, sp), seed, dark: 1 });
        else if (q < 0.38 + dg * 0.06) add({ k: 'dry', x: px, y: py, s: sp * 1.4, seed, tone: 0.35 + dg * 0.2, c: ST.extra === 'kiln' ? 'brown' : 'ink', clr: 1, ord: 1 });
      } else if (c === WATER) {
        // 水：離岸近的有礁、浪花；外海稀疏的浪紋；湖（內陸）是水紋
        const sea = regName(L0.reg[i]) === '海外' || regName(L0.reg[i]) === '大荒', coast = dep < sp * 1.3;
        if (coast && sea && rr < 0.12) add({ k: 'reef', x: px, y: py, s: Math.min(2.4, sp * 0.8), seed, ord: 0 });
        else if (rr < (sea ? (coast ? 0.35 : 0.14) : 0.4)) add({ k: sea ? 'wave' : 'ripple', x: px, y: py, s: sp * (sea ? 0.5 : 0.8) * (0.8 + r2 * 0.5), seed, tone: 0.6, ord: 0 });
      } else if (c === SWAMP) {
        // 沼：死水塘大小錯落、蘆葦成叢、枯樹、泥灘、霧氣；險的沼多瘴氣、鴉、邪祠
        const cl = vn(px * 0.07, py * 0.07, 61);   // 蘆葦一叢一叢（大塊的雜訊），叢與叢之間是泥灘與水
        if (dg > 0.45 && b >= 2 && r3 < (dg - 0.4) * 0.1) { chaos(['crows', 'altar', 'deadwood', 'corpsepit', 'graves'], px, py, r2, seed, dg); continue; }
        if (n1 > 0.62 && n2 > 0.58 && rr < 0.35) add({ k: 'pool', x: px, y: py, s: sp * (0.35 + (n2 - 0.5) * 2.4 + r2 * 0.4), seed, ord: 0 });   // 死水塘一片一片、大小錯落
        else if (cl < 0.24 && rr < (0.24 - cl) * 3.2) add({ k: b <= 1 ? 'reedfar' : 'reed', x: px, y: py, s: b >= 3 ? 0.85 + r2 * 0.3 : Math.min(1, sp * 0.7), seed, tone: 0.8, clr: 1 });
        else if (rr < 0.035 + dg * 0.04) add({ k: 'snag', x: px, y: py, s: Math.min(1.6, sp * 0.9), seed, tone: 0.7, clr: 1 });   // 零星的枯樹
        else if (rr < 0.17) add({ k: 'mud', x: px, y: py, s: sp * 1.3, seed, tone: 0.6, ord: 1 });
        else if (rr < 0.27 && b >= 2) add({ k: 'shimmer', x: px, y: py, s: sp * 1.4, seed, tone: 0.6, ord: 1 });
        if (b <= 2 && r3 < 0.06) add({ k: 'mist', x: px, y: py, rx: sp * 2.2, ry: sp * 0.45, a: 0.55, seed, ord: 3, br: sp * 2.4 });
        if ((ST.extra === 'miasma' || dg > 0.5) && r3 > 0.97 - dg * 0.04) add({ k: 'miasma', x: px, y: py, s: sp * 2.4, seed, ord: 3, br: sp * 2.6 });
      } else if (c === DESERT) {
        if (rr < 0.45) add({ k: 'dune', x: px, y: py, s: sp * 1.4, seed, tone: 0.7, ord: 1 });
        else if (rr < 0.5) add({ k: 'stone', x: px, y: py, s: Math.min(1.2, sp * 0.6), seed });
        else if (rr < 0.53 && b >= 2) chaos(['bigbones', 'cracked', 'bigprint'], px, py, r2, seed, dg);
      } else if (c === SNOW) {
        if (dep > sp * 1.2 && rr < 0.5) add({ k: 'mtn', x: px, y: py, w: sp * 2, h: sp * 1.6, shape: 'snow', layer: 1, seed, clr: 1, br: sp * 2 });
        else if (rr < 0.5) add({ k: 'drift', x: px, y: py, s: sp * 1.2, seed, ord: 1 });
        else if (rr < 0.54 && b >= 2) chaos(CHAOS.frost, px, py, r2, seed, dg);
      } else if (c === LAVA) {
        if (rr < 0.5) add({ k: 'lava', x: px, y: py, s: sp * 1.6, a: n1 * 6, seed });
        else if (rr < 0.6) add({ k: 'ash', x: px, y: py, s: sp * 1.2, seed, ord: 1 });
        else if (rr < 0.66) chaos(['scorch', 'fissure', 'crows', 'cracked'], px, py, r2, seed, dg);
      } else if (c === ASH) {
        if (rr < 0.46) add({ k: 'ash', x: px, y: py, s: sp * (b >= 3 ? 2.2 : 1.5), seed, ord: 1 });
        else if (rr < 0.52) add({ k: 'snag', x: px, y: py, s: Math.min(1.3, sp * 0.7), seed, tone: 0.6, clr: 1 });
        else if (rr < 0.6) add({ k: 'hill', x: px, y: py, s: Math.max(sp * 1.4, 1.6), seed, tone: 0.5, fill: 1, clr: 1 });
        else if (rr < 0.66) add({ k: 'stone', x: px, y: py, s: Math.min(1.2, sp * 0.8), seed });
        else if (rr < 0.675 + dg * 0.025) chaos(red > 0.3 ? ['fissure', 'scorch', 'crows', 'fissure', 'corpsepit', 'scorch'] : ['scorch', 'crows', 'cracked', 'corpsepit', 'scorch', 'bigbones'], px, py, r2, seed, dg);
        else if (rr < 0.82 && b >= 3) add({ k: 'bone', x: px, y: py, s: 0.4, seed, clr: 1, ord: 1 });
      } else if (c === VOID) {
        if (rr < 0.06) add({ k: 'swirl', x: px, y: py, s: sp * 2.2, seed, ord: 0, br: sp * 2.4 });
      }
      // 各大區自己的點色（少量）：紅霧、廢廟、凍原的冰裂、火山、怪石；沒開放的大區另外照它的性格撒（遠看一眼分得出哪裡是荒的、哪裡是禁地）
      if (c !== WATER && c !== VOID && r3 > 0.985) {
        const ex = ST.extra;
        if (ex === 'redmist') add({ k: 'redmist', x: px, y: py, s: sp * 3, seed, ord: 3, br: sp * 3 });
        else if (ex === 'temple' && c === PLAIN || ex === 'temple' && c === FOREST) add({ k: 'shrine', x: px, y: py, s: Math.min(1.8, sp), seed, clr: 1 });
        else if (ex === 'volcano' && c === ROCK) add({ k: 'smoke', x: px, y: py - sp, s: Math.min(3, sp * 1.4), seed, dark: 1 });
        else if (ex === 'odd') add({ k: 'stone', x: px, y: py, s: Math.min(1.8, sp), seed, odd: 1 });
        else if (ex === 'frost') add({ k: 'drift', x: px, y: py, s: sp * 1.2, seed });
      } else if (ST.wild && c !== WATER && c !== VOID && c !== PLAIN && r3 > (b <= 1 ? 0.93 : 0.975) - dg * 0.02) chaos(CHAOS[ST.wild], px, py, rr, seed, dg);
    }
    return out;
  }
  function chunk(b, ci, cj) {
    const key = b + ':' + ci + ':' + cj; let v = CACHE.get(key);
    if (v) { CACHE.delete(key); CACHE.set(key, v); HIT++; return v; }   // 重新放到最後（最近用過）
    v = genChunk(b, ci, cj); CACHE.set(key, v); COUNT += v.length; MISS++;
    while (COUNT > CAP && CACHE.size > 1) { const k0 = CACHE.keys().next().value; COUNT -= CACHE.get(k0).length; CACHE.delete(k0); }
    return v;
  }
  // 視野內的筆畫（x0..x1、y0..y1 是水墨格的範圍）
  // 視野內有哪些塊（[檔, 行, 列]）：底圖分段算時一段做幾塊，不在同一幀裡全算
  function chunksIn(x0, y0, x1, y1, z) {
    const b = bandOf(z), CS = BANDS[b].sp * 12, out = [];
    for (let cj = Math.max(0, Math.floor(y0 / CS)); cj <= Math.min(Math.floor((IH - 1) / CS), Math.floor(y1 / CS)); cj++) for (let ci = Math.max(0, Math.floor(x0 / CS)); ci <= Math.min(Math.floor((IW - 1) / CS), Math.floor(x1 / CS)); ci++) out.push([b, ci, cj]);
    return out;
  }
  function marksIn(x0, y0, x1, y1, z) { const out = []; chunksIn(x0, y0, x1, y1, z).forEach((c) => { const L1 = chunk(c[0], c[1], c[2]); for (let k = 0; k < L1.length; k++) out.push(L1[k]); }); return out; }

  // ======================= 河：原資料的河加彎（碎形的中點位移），再長出支流 =======================
  let RIV = null;
  function rivers() {
    if (RIV) return RIV;
    RIV = [];
    const L0 = build(), pins = Object.keys(SD.GEO.PIN || {}).map((k) => SD.GEO.PIN[k]);
    const meander = (p, amp, seed) => {
      let a = p.map((q) => q.slice());
      for (let lv = 0; lv < 3; lv++) {
        const o = [a[0]];
        for (let i = 0; i < a.length - 1; i++) {
          const s = a[i], e = a[i + 1], mx = (s[0] + e[0]) / 2, my = (s[1] + e[1]) / 2, dx = e[0] - s[0], dy = e[1] - s[1], l = Math.hypot(dx, dy) || 1;
          const pin = pins.reduce((m, q) => Math.min(m, Math.hypot(q[0] - mx, q[1] - my)), 1e9), k = clamp((pin - 4) / 14, 0, 1);   // 河橋附近不擺，河一定從橋下過
          const off = (hash2(i, lv, seed) - 0.5) * l * amp * k;
          o.push([mx - dy / l * off, my + dx / l * off], e);
        }
        a = o; amp *= 0.8;
      }
      for (let k = 0; k < 2; k++) { const o = [a[0]]; for (let i = 0; i < a.length - 1; i++) { const p0 = a[i], p1 = a[i + 1]; o.push([p0[0] * 0.75 + p1[0] * 0.25, p0[1] * 0.75 + p1[1] * 0.25], [p0[0] * 0.25 + p1[0] * 0.75, p0[1] * 0.25 + p1[1] * 0.75]); } o.push(a[a.length - 1]); a = o; }   // 磨圓（拉近不見折角）
      return a;
    };
    WO.data.rivers.forEach((rv, ri) => {
      let p = []; for (let i = 0; i < rv.p.length; i += 2) p.push(IG.xy(rv.p[i] + 0.5, rv.p[i + 1] + 0.5));
      // 釘子（官道河橋）附近的河拉過去：加密後找最近的一點，平移到釘子上，前後一段照距離淡出
      const dense = []; p.forEach((q, i) => { if (i) for (let k = 1; k <= 8; k++) dense.push([p[i - 1][0] + (q[0] - p[i - 1][0]) * k / 8, p[i - 1][1] + (q[1] - p[i - 1][1]) * k / 8]); else dense.push(q); }); p = dense;
      pins.forEach((pn) => {
        let bi = 0; p.forEach((q, i) => { if (Math.hypot(q[0] - pn[0], q[1] - pn[1]) < Math.hypot(p[bi][0] - pn[0], p[bi][1] - pn[1])) bi = i; });
        const dx = pn[0] - p[bi][0], dy = pn[1] - p[bi][1]; if (Math.hypot(dx, dy) > 30) return;
        let acc = 0; for (let i = bi; i < p.length; i++) { if (i > bi) acc += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const w = Math.exp(-Math.pow(acc / 22, 2)); p[i] = [p[i][0] + dx * w, p[i][1] + dy * w]; }
        acc = 0; for (let i = bi - 1; i >= 0; i--) { acc += Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]); const w = Math.exp(-Math.pow(acc / 22, 2)); p[i] = [p[i][0] + dx * w, p[i][1] + dy * w]; }
      });
      p = p.filter((q, i) => i % 4 === 0 || i === p.length - 1);
      p = meander(p, 0.42, 101 + ri);
      const main = { id: 'rv' + ri, name: RIVER_NAME[rv.name] || rv.name, p, w: rv.name === '黑水' ? 0.9 : 0.6, main: 1 };
      RIV.push(main);
      // 支流：沿主流每隔一段往兩側長出去，碰到水、山心、地圖邊就停
      const R = rnd(7 + ri);
      for (let t = 0.12; t < 0.95; t += 0.11 + R() * 0.12) {
        const k = Math.floor(t * (p.length - 1)), a = p[k], b2 = p[Math.min(p.length - 1, k + 1)], dx = b2[0] - a[0], dy = b2[1] - a[1], l = Math.hypot(dx, dy) || 1, sd = R() < 0.5 ? -1 : 1;
        let ang = Math.atan2(dy, dx) + Math.PI + sd * (0.9 + R() * 0.5), x = a[0], y = a[1]; const q = [[x, y]], len = 14 + R() * 30;
        for (let s = 0; s < len; s += 2.2) {
          ang += (R() - 0.5) * 0.5; x += Math.cos(ang) * 2.2; y += Math.sin(ang) * 2.2;
          const c = L0.cls[ix(x, y)]; if (x < 4 || y < 4 || x > IW - 4 || y > IH - 4 || c === WATER || c === VOID || (c === ROCK && L0.dep[ix(x, y)] * GS > 6)) break;
          q.push([x, y]);
        }
        if (q.length >= 5) RIV.push({ id: main.id + 't' + RIV.length, p: meander(q.reverse(), 0.25, 300 + RIV.length), w: main.w * 0.42, trib: 1 });
      }
    });
    return RIV;
  }

  // ======================= 路上的地景（有名字、只能看） =======================
  let LM = null;
  // 名字產生器：字頭不重複（跨種類）、字尾不跟字頭同字、名字不重複；用完回空字串（只畫、不寫名字）
  function namer(taken, usedHead) {
    const used = {};
    return (k) => {
      const N2 = NAMES[k] || NAMES.cairn, h = N2[0], t = N2[1], n = h.length * t.length;
      for (let g = 0; g < n; g++) { const q = used[k] = (used[k] || 0) + 1, hd = h[(q - 1) % h.length], tl = t[(q - 1 + Math.floor((q - 1) / h.length)) % t.length], nm = hd + tl; if (usedHead.has(hd) || hd.indexOf(tl) >= 0 || taken.has(nm)) continue; usedHead.add(hd); taken.add(nm); return nm; }
      return '';
    };
  }
  function landmarks() {
    if (LM) return LM;
    LM = [];
    const D = window.SHL_DATA, SI = window.SHL_SITES; if (!D || !SI) return LM;
    const L0 = build(), maps = Object.keys(D.NODES).filter((id) => SI.onMap(id)), MP = maps.map((id) => posOf(id)).filter(Boolean);
    const patches = maps.map((id) => IG.patch(id)).filter(Boolean);
    const free = (x, y, dP, dL) => MP.every((p) => Math.hypot(p[0] - x, p[1] - y) >= dP) && patches.every((P) => IG.polyDist(P.poly, x, y) > 2.5) && LM.every((o) => Math.hypot(o.x - x, o.y - y) >= dL);
    // 名字：灰窯原、鎮西兩個開放的大區用手寫的名字表（js/ink_names.js，一處一筆、用編號對上）；其他照產生器配。
    // DEV-ART2-h：產生器的字頭不重複（跨種類也不重複，山名、河名的字頭也算用過）、字尾不跟字頭同字（石人＋石）；字頭用完就只畫、不寫名字
    const HN = (window.SHL_INKNAMES && window.SHL_INKNAMES.LM) || {};
    const taken = new Set(Object.values(RANGE_NAME).concat(Object.values(RIVER_NAME), WO.PLIST.map((p) => p.name), Object.keys(HN).map((k) => HN[k][0])));
    const gen = namer(taken, new Set(Object.values(RANGE_NAME).concat(Object.values(RIVER_NAME), Object.keys(HN).map((k) => HN[k][0])).map((s) => s.slice(0, 2))));
    const nameOf = (k, id) => (HN[id] ? HN[id][0] : gen(k));
    const KW = [[/碑|里碑/, 'stele'], [/亭/, 'pavilion'], [/橋/, 'ford'], [/烽|哨|台/, 'beacon'], [/骨|骸/, 'skeleton'], [/旗|營|陣|戰/, 'banner'], [/樹|柳|槐/, 'oddtree'], [/渡/, 'ford'], [/祠|廟|壇|龕|神/, 'shrine'], [/墓|塚|墳/, 'grave'], [/石/, 'cairn'], [/路|道/, 'oldroad'], [/霧|界/, 'redmist'], [/門|座|層/, 'stele'], [/巢/, 'oddtree']];
    const kindOfName = (nm) => { for (const q of KW) if (q[0].test(nm)) return q[1]; return 'cairn'; };
    // 1. 原資料裡有名字的地標、廟壇、渡口（不是輿圖上的地點、也不是只能看的城）
    WO.PLIST.forEach((p) => {
      if (!/^(地標|廟壇|渡口|裂口)$/.test(p.type) || WO.GAME_NODE_OF[p.id] || !WO.visiblePoint(p)) return;
      const q = IG.xy(p.x, p.y), open = WO.isOpen(p.x, p.y);
      if (!free(q[0], q[1], open ? 10 : 6, open ? 9 : 14)) return;
      LM.push({ id: p.id, name: p.name, k: kindOfName(p.name), x: q[0], y: q[1], minZ: open ? 8 : 3, src: 'data' });
    });
    // 2. 沿著輿圖上兩地之間的路排（三分之一、三分之二處，往旁邊讓幾格），照那裡的地形與險惡度挑種類（DEV-ART2-h：安定處是亭碑烽台、義塚；中間是亂葬崗、廢村、絞架坡、匪寨舊址；險地是邪祠、焦林、骨架；塚地是封土）
    const F = fields(), KP = {
      calm: ['pavilion', 'stele', 'yizhong', 'oldroad', 'cairn', 'shrine', 'beacon'],
      mid: ['graveyard', 'ruinvillage', 'gallows', 'oldcamp', 'banner', 'skeleton', 'burntwood', 'stele', 'beacon', 'shrine'],
      wild: ['graveyard', 'altar', 'skeleton', 'burntwood', 'banner', 'ruinvillage'],
      tomb: ['mounds', 'graveyard', 'mounds', 'shrine'],
    }, kc = {};
    const plainK = (x, y) => { const i = ix(x, y), t = F.tomb[i] > 0.35 ? 'tomb' : tierOf(F.dg[i]), L1 = KP[t]; kc[t] = (kc[t] || 0) + 1; return L1[(kc[t] - 1) % L1.length]; };
    const M = window.SHL_WMAP;
    D.EDGES.forEach((e, ei) => {
      if (!SI.onMap(e.a) || !SI.onMap(e.b) || e.dark || !M) return;
      const path = M.edgePath(e); if (!path || path.length < 2) return;
      let Lt = 0; for (let i = 1; i < path.length; i++) Lt += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
      if (Lt < 20) return;
      (Lt < 30 ? [0.5] : Lt < 55 ? [0.3, 0.7] : [0.22, 0.5, 0.78]).forEach((t, k) => {
        const a = M.along(path, t), side = (ei + k) % 2 ? 1 : -1, off = 4 + ((ei + k) % 3);
        const x = a[0] - Math.sin(a[2]) * off * side, y = a[1] + Math.cos(a[2]) * off * side; if (!free(x, y, 9, 8)) return;
        const i = ix(x, y), c = L0.cls[i], nearRiver = rivers().some((rv) => rv.p.some((q) => Math.hypot(q[0] - x, q[1] - y) < 4));
        const kind = nearRiver ? 'ford' : c === ROCK ? 'ridge' : c === FOREST ? (F.dg[i] > 0.45 && k % 2 ? 'burntwood' : 'oddtree') : c === SWAMP ? 'pond' : c === ASH || c === LAVA ? (k ? 'skeleton' : 'banner') : plainK(x, y);
        const id = 'lm' + ei + '-' + k;
        LM.push({ id, name: nameOf(kind, id), k: kind, x, y, minZ: 8, src: 'road' });
      });
    });
    // 開放的大區裡離路遠的地方也排一些（每 17 格一格，空著才放）：一屏總看得到幾處；離所有地點都遠（70 格外）的只留四分之一
    const OR = WO.openRegions ? WO.openRegions() : [];
    const SWK = ['pond', 'oddtree', 'shrine', 'pond', 'skeleton', 'cairn'], SWK2 = ['pond', 'altar', 'graveyard', 'burntwood', 'skeleton', 'pond'], ASK = ['skeleton', 'banner', 'graveyard', 'skeleton', 'altar', 'burntwood'];
    let sk = 0, ak = 0;
    for (let y = 8; y < IH; y += 17) for (let x = 8; x < IW; x += 17) {
      const jx = x + (hash2(x, y, 91) - 0.5) * 9, jy = y + (hash2(x, y, 93) - 0.5) * 9, i = ix(jx, jy), c = L0.cls[i];
      if (OR.indexOf(L0.reg[i]) < 0 || c === WATER || c === VOID || !free(jx, jy, 12, 12)) continue;
      if (!MP.some((p) => Math.hypot(p[0] - jx, p[1] - jy) < 70) && (((x - 8) / 17) % 2 || ((y - 8) / 17) % 2)) continue;
      const kind = c === ROCK ? 'ridge' : c === FOREST ? (F.dg[i] > 0.45 && hash2(x, y, 95) < 0.5 ? 'burntwood' : 'oddtree') : c === SWAMP ? (F.dg[i] > 0.5 ? SWK2 : SWK)[sk++ % 6] : c === ASH || c === LAVA ? ASK[ak++ % ASK.length] : plainK(jx, jy);
      const id = 'lmg' + x + '-' + y;
      LM.push({ id, name: nameOf(kind, id), k: kind, x: jx, y: jy, minZ: 8, src: 'fill' });
    }
    // 3. 河、山脈的名字（遠看就有）
    rivers().forEach((rv) => { if (!rv.main) return; const a = rv.p[Math.floor(rv.p.length * 0.45)]; LM.push({ id: rv.id, name: rv.name, k: 'rivername', x: a[0], y: a[1], minZ: 0.6, src: 'river' }); });
    SD.RANGES.map((G) => Object.assign({}, G, { main: IG.xy(G.main[0], G.main[1]) })).concat(SD.RANGES_INK || []).forEach((G) => { if (!RANGE_NAME[G.id] || G.back) return; LM.push({ id: G.id, name: RANGE_NAME[G.id], k: 'rangename', x: G.main[0], y: G.main[1] - G.h * 0.6, minZ: 3.6, src: 'range' }); });
    return LM;
  }

  window.SHL_INKLAND = {
    build, rivers, landmarks, marksIn, chunksIn, chunk, bandOf, BANDS, STYLE, NAMES, CAP, CHAOS,
    fields, danger: dangerAt, red: redAt, tomb: tombAt, tier: tierOf, namer: () => namer(new Set(), new Set()),   // DEV-ART2-h：險惡度、紅霧、塚地的場
    cls: clsAt, reg: regAt, regName, depth: depAt, settle: setAt, style: styleAt,
    CLASSES: WO.data.classes, GW, GH, GS, IW, IH,
    grid: () => build(),
    stats: () => ({ chunks: CACHE.size, marks: COUNT, hit: HIT, miss: MISS, cap: CAP }),
    _clear: () => { CACHE.clear(); COUNT = 0; },
  };
})();
