'use strict';
/* V2-1C 天地的動態（第 41 批）：水、風、草木、鳥、雲影，各區的自然特色，地城裡的滴水與灰塵。
 * 只是畫面：照真實時間 now 動，不碰 S、P、存檔，也不用玩法的亂數（一律用 h2 對格子、時段雜湊）。
 * 三層：amGround（地表上、物件下；render.js draw 接一行）、amAir（光影之前，包 critters，只在戶外）、amGlow（光影之後，包 nightLife）。
 * 風：一陣一陣從圖的一邊掃到另一邊（amGust），掃到的草木（包 drawObj，挪 camx 一兩個像素）往下風處擺一下。
 * 換圖、換季、潮水改了地（GROUND 換了）才把整張圖的格子分類一次（AM_CAT），每圈只看畫面裡那幾格。
 * 測試：window.AM_OFF 不畫這一層；AM_N 是這一圈各樣畫了幾個（可以數）；AM_MS 累計這一層花的毫秒。 */
const AM_C = { WATER: 1, GRASS: 2, FIELD: 3, SAND: 4, SNOW: 5, ICE: 6, LAVA: 7 };
const amIds = (src, names) => names.map((n) => src[n]).filter((v) => v !== undefined);
const AM_GSET = {
  [AM_C.WATER]: ['WATER', 'DEEP', 'SHALLOW', 'HST_WATER', 'FORD', 'GY2_POOL', 'NSB_FLOOD', 'DH_THIN'],
  [AM_C.GRASS]: ['GRASS', 'DGRASS', 'STEPPE', 'QG_GRASS', 'ZY_GRASS', 'SS3_GRASS', 'GY2_GRASS', 'QK_MOSS', 'DSWITHER'],
  [AM_C.FIELD]: ['FIELD', 'ZD_PADDY'],
  [AM_C.SAND]: ['SAND', 'LOESS', 'TAMP', 'XBCRACK', 'NHDUST', 'QG_SAND', 'SS3_SAND', 'ZY_SAND', 'YZU_ASH', 'ZD_SHORE'],
  [AM_C.SNOW]: ['DH_SNOW', 'DH_PACK', 'HYN_SNOW', 'HYN_PACK', 'HYN_RIM', 'SW3_SNOW'],
  [AM_C.ICE]: ['DH_ICE', 'HYN_CICE', 'HYN_DEEPICE', 'BSX_SLICK'],
  [AM_C.LAVA]: ['YZU_LAVAG']
};
const AM_GCAT = new Uint8Array(1024);
for (const c in AM_GSET) for (const g of amIds(G, AM_GSET[c])) AM_GCAT[g] = +c;
// 物件：被風吹會擺的、會落葉落花的樹、蘆葦、熔岩口
const AM_SW = new Uint8Array(10000), AM_TREE = new Uint8Array(10000);
for (const o of amIds(O, ['TREE', 'PINE', 'BUSH', 'FLOWER', 'CROP', 'HERB', 'BERRY', 'REED', 'XB_DRYCROP', 'QK_MAPLE', 'QK_MAPLES', 'DH_SPRUCE', 'GY2_PINE', 'GY2_BIRCH', 'SW3_PINE', 'DS_BAMBOO', 'ZN2_BAMBOO', 'QG_PALM', 'QG_SHRUB', 'ZY_SHRUB', 'YZU_REDBUSH', 'XB_WILLOW', 'ZD_WILLOW', 'FSG_MULB', 'SS3_TREE', 'ZY_GUI', 'ZN2_GUI'])) AM_SW[o] = 1;
for (const o of amIds(O, ['TREE', 'QK_MAPLE', 'QK_MAPLES', 'GY2_BIRCH', 'XB_WILLOW', 'ZD_WILLOW', 'FSG_MULB', 'SS3_TREE', 'ZY_GUI', 'ZN2_GUI'])) AM_TREE[o] = 1;
const AM_REED = O.REED, AM_LAVAO = new Set(amIds(O, ['YZU_LAVA', 'YZU_VENT']));
// 各圖有哪幾樣特色（圖名與分區對過 MAPS 與 farprice.js 的 regionOf；表上的地方沒有那種地形的，換成那張圖有的）
const AM_MAP = {
  wild: 'sparrow fly', guandao: 'sparrow dust tumble', zhenxi: 'sparrow dust tumble hawk', xibei: 'dust tumble hawk', xikou: 'sparrow hawk', xishan: 'hawk',
  nanhuang: 'dust tumble', front: 'dust', fuzhao: 'fly mist', zhangze: 'fly mist',
  zhenbei: 'north', hanyuan: 'north', danhu: 'north',
  zhennan: 'heat', ganyuan: 'heat cloudsea', zhaoyao: 'heat sea gull', yanzhou: 'heat lava',
  zhendong: 'sea gull mist sparrow', heishui: 'sea gull mist wisp', miaoqun: 'mist sparrow', fusang: 'gold',
  kunlun: 'cloudsea hawk', sanwei: 'cloudsea crow',
  qigong: 'sea gull cart', sanshen: 'sea gull', qingqiu: 'fox'
};
const amHas = (f) => (AM_MAP[CUR_MAP] || '').split(' ').includes(f);
let AM_CAT = null, AM_SHORE = null, AM_SEA = null, AM_KEY = null, AM_FLW = [], AM_N = {}, AM_MS = 0;
const AM_F = { on: 0, out: 0, x0: 0, y0: 0, x1: 0, y1: 0, W: [], WS: [], WO: [], T: [], FD: [], GR2: [], LV: [], OP: [] };   // 這一圈：畫面裡的水（開闊、岸邊、全部）、樹、田、草、熔岩、空地（地城：看得到的地板）
const amOn = () => !window.AM_OFF && !!S;
// 整張圖的格子分類（換圖、換季、潮水改地才做）
function amScan() {
  const key = GROUND; if (AM_KEY === key && AM_CAT && AM_CAT.length === MW * MH) return;
  AM_KEY = key; AM_PK.clear(); AM_CAT = new Uint8Array(MW * MH); AM_SHORE = new Uint8Array(MW * MH); AM_SEA = new Uint8Array(MW * MH); AM_FLW = [];
  for (let k = 0; k < MW * MH; k++) { AM_CAT[k] = BIN[k] >= 0 ? 0 : AM_GCAT[GR[k]] || 0; if (OB[k] === O.FLOWER && AM_FLW.length < 40 && h2(k, 3, 4110) < .3) AM_FLW.push(k); }
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y); if (AM_CAT[k] !== AM_C.WATER) continue;
    let m = 0; DIRS.forEach(([dx, dy], i) => { const a = x + dx, b = y + dy; if (inb(a, b) && AM_CAT[K(a, b)] !== AM_C.WATER) m |= [1, 2, 4, 8][i]; });
    AM_SHORE[k] = m;
    if (m && amHas('sea')) for (let dy = -3; dy <= 3 && !AM_SEA[k]; dy++) for (let dx = -3; dx <= 3; dx++) if (inb(x + dx, y + dy) && GR[K(x + dx, y + dy)] === G.DEEP) { AM_SEA[k] = 1; break; }   // 靠外海的岸：三格內有深水
  }
}
// 風：等級與往哪吹（東風往西吹）；每陣的週期照風級
let AM_WT = -1, AM_WD = { lv: 0, dx: 1, dy: 0 };
function amWind() {
  if (S.t !== AM_WT) { AM_WT = S.t; const w = SHL_TIME.windAt(S.t), d = { E: [-1, 0], W: [1, 0], N: [0, 1], S: [0, -1] }[w.dir] || [1, 0]; AM_WD = { lv: w.level || 0, dx: d[0], dy: d[1] }; }
  return AM_WD;
}
const AM_GPER = [21000, 11000, 6500, 3800];
// 風頭掃過畫面上這一點（畫面座標）的強度 0–1：前緣陡、後面慢慢放開；風頭不是一條直線
function amGust(sx, sy, now) {
  const w = amWind(), per = AM_GPER[w.lv], t = now % per, n = (now / per) | 0, sp = .09 + w.lv * .03;
  const along = w.dx ? (w.dx > 0 ? sx : VW - sx) : (w.dy > 0 ? sy : VH - sy), side = w.dx ? sy : sx;
  const span = w.dx ? VW : VH, pos = -30 + t * sp; if (pos > span + 60) return 0;
  const d = pos - along - Math.sin(side / 37 + n * 1.7) * 14;
  const v = d < 0 ? 1 + d / 8 : 1 - d / 40; return v > 0 ? v * (.75 + .25 * Math.sin(side / 23 + n)) : 0;
}
// 一條「格子時段」：第 i 個位子這一輪（c）走到哪（t 0–1）
const amSlot = (now, i, per, seed) => { const o = h2(i, seed, 4200) * per, v = now + o; return [Math.floor(v / per), (v % per) / per]; };
const amIn = (x, y, m) => x > -m && y > -m && x < VW + m && y < VH + m;
const amPlayerIn = () => outdoors() && BIN[K(P.x, P.y)] >= 0;   // 人在屋裡：不畫天上的
// 每個位子這一輪挑定的格子（或那時鏡頭的位置），整輪不換：走動時畫面裡的清單變了，飄的東西也不會跳
const AM_PK = new Map();
function amPick(L, c, i, seed) { const key = seed * 64 + i, v = AM_PK.get(key); if (v && v[0] === c) return v[1]; if (!L.length) return -1; const k = L[(h2(c, i, seed) * L.length) | 0]; AM_PK.set(key, [c, k]); return k; }
function amCam(c, i, seed) { const key = seed * 64 + i, v = AM_PK.get(key); if (v && v[0] === c) return v[1]; const p = [camx, camy]; AM_PK.set(key, [c, p]); return p; }
const amPickXY = (c, i, seed) => { const [x, y] = amCam(c, i, seed); return [x + h2(c, i, seed) * VW, y + h2(c, i, seed + 1) * VH]; };
function amCount(k, n) { AM_N[k] = (AM_N[k] || 0) + (n === undefined ? 1 : n); }

/* ---------- 地表那一層：水、風吹過的草與田、冰的亮點；地城的滴水與灰塵 ---------- */
function amGround(now) {
  AM_N = {}; AM_F.on = amOn(); AM_F.now = now; if (!AM_F.on) return;
  const t0 = performance.now(); amScan();
  const F = AM_F; F.out = outdoors(); F.x0 = Math.max(0, (camx >> 4) - 1); F.x1 = Math.min(MW - 1, ((camx + VW) >> 4) + 1); F.y0 = Math.max(0, (camy >> 4) - 1); F.y1 = Math.min(MH - 1, ((camy + VH) >> 4) + 1);
  F.W.length = F.WS.length = F.WO.length = F.T.length = F.FD.length = F.GR2.length = F.LV.length = F.OP.length = 0;
  if (!F.out) { amDun(now); AM_MS += performance.now() - t0; return; }
  const w = amWind(), amp = w.lv >= 2 ? 2 : 1, dk = (g) => g === G.SHALLOW || g === G.DEEP || g === G.HST_WATER;
  F.amp = amp; F.gsx = w.dx || (h2((now / AM_GPER[w.lv]) | 0, 1, 4201) < .5 ? 1 : -1);
  const rain = /rain|downpour/.test(wxNow());
  for (let y = F.y0; y <= F.y1; y++) for (let x = F.x0; x <= F.x1; x++) {
    const k = y * MW + x, c = AM_CAT[k], px = x * 16 - camx, py = y * 16 - camy, o = OB[k];
    if (o) { if (AM_TREE[o]) F.T.push(k); if (o === O.CROP || o === O.XB_DRYCROP) F.FD.push(k); if (AM_LAVAO.has(o)) F.LV.push(k); continue; }
    if (c !== AM_C.WATER && BIN[k] < 0 && F.OP.length < 400) F.OP.push(k);
    if (!c) continue;
    if (c === AM_C.WATER) {
      const sh = AM_SHORE[k]; (sh ? F.WS : F.W).push(k); F.WO.push(k);
      const hx = h2(x, y, 4101), per = 2600 + hx * 1800, ph = ((now + hx * 9000) % per) / per, a = Math.sin(ph * Math.PI) * (dk(GR[k]) ? .13 : .24);
      vg.globalAlpha = a; R(vg, '#e8f6ff', px + ((hx * 12 + ph * 6) | 0), py + 2 + ((h2(x, y, 4102) * 12) | 0), 3, 1);   // 緩緩移動的亮紋
      if (h2(x, y, 4106) < .5) { vg.globalAlpha = a * .7; R(vg, '#e8f6ff', px + ((h2(x, y, 4107) * 10 + ph * 5) | 0), py + 1 + ((h2(x, y, 4108) * 13) | 0), 2, 1); }
      if (sh) {
        if (AM_SEA[k]) amWave(now, x, y, px, py, sh);
        else { vg.globalAlpha = .16 + .08 * Math.sin(now / 1100 + x * .7 + y * .5); const d = 1 + (Math.sin(now / 1300 + x * .9 + y * .4) > .3 ? 1 : 0); amEdge(px, py, sh, d, '#dff2ff'); }   // 岸邊一圈淡淡的波
      }
      if (rain && h2(x, y, ((now / 700) | 0)) < .12) { const t = (now % 700) / 700; vg.globalAlpha = .45 * (1 - t); amRing(px + 3 + ((h2(x, y, 4109) * 10) | 0), py + 4 + ((h2(x, y, 4110) * 8) | 0), 1 + t * 3, '#dcecff'); amCount('rainring'); }
      continue;
    }
    if (c === AM_C.GRASS || c === AM_C.FIELD) {
      if (c === AM_C.FIELD) F.FD.push(k); else if (F.GR2.length < 400) F.GR2.push(k);
      const g = amGust(px + 8, py + 8, now); if (g < .12) continue;
      const fd = c === AM_C.FIELD, n = fd ? 6 : 4, col = fd ? '#fff0b0' : SEASON === 3 ? '#ffffff' : '#eef8c4', sh = Math.round(g * amp * F.gsx);
      for (let i = 0; i < n; i++) {   // 草葉、麥穗伏下去：亮面朝上，下緣一點暗
        const sx = px + ((h2(x, y, 4120 + i) * 12) | 0) + sh, sy = py + 2 + ((h2(x, y, 4130 + i) * 12) | 0);
        vg.globalAlpha = g * (fd ? .5 : .38); R(vg, col, sx, sy, 3, 1); vg.globalAlpha = g * .18; R(vg, '#1a2a10', sx + F.gsx, sy + 1, 3, 1);
      }
      amCount('gust');
      continue;
    }
    if (c === AM_C.ICE) {   // 冰面偶爾閃一下
      const hx = h2(x, y, 4140), b = Math.floor((now + hx * 9000) / 2600), ph = (now + hx * 9000) % 2600;
      if (ph < 380 && h2(x, y, b) < .09) { const sx = px + 3 + ((hx * 10) | 0), sy = py + 3 + ((h2(x, y, 4141) * 10) | 0), a = Math.sin(ph / 380 * Math.PI); vg.globalAlpha = a; R(vg, '#ffffff', sx, sy, 1, 1); vg.globalAlpha = a * .6; R(vg, '#e8f8ff', sx - 1, sy, 3, 1); R(vg, '#e8f8ff', sx, sy - 1, 1, 3); amCount('glint'); }
      continue;
    }
    if (c === AM_C.LAVA) F.LV.push(k);
  }
  vg.globalAlpha = 1;
  amFish(now);
  AM_MS += performance.now() - t0;
}
// 格子的某幾邊（1 北 2 東 4 南 8 西）往水裡 d 像素畫一條線
function amEdge(px, py, sh, d, col) {
  if (sh & 1) R(vg, col, px, py + d, 16, 1);
  if (sh & 4) R(vg, col, px, py + 15 - d, 16, 1);
  if (sh & 2) R(vg, col, px + 15 - d, py, 1, 16);
  if (sh & 8) R(vg, col, px + d, py, 1, 16);
}
// 海邊：浪線從外頭推上岸，到岸邊碎成白沫；沿岸錯開，看起來是一道一道的
function amWave(now, x, y, px, py, sh) {
  const ph = (now / 3400 + x * .09 + y * .06) % 1, d = Math.round((1 - ph) * 9), a = ph < .8 ? ph / .8 * .55 : (1 - ph) / .2 * .55;
  vg.globalAlpha = a; amEdge(px, py, sh, d, '#f4fbff');
  if (ph > .82) { vg.globalAlpha = (1 - ph) / .18 * .7; for (let i = 0; i < 3; i++) { const o = (h2(x, y, 4150 + i) * 14) | 0; if (sh & 1) R(vg, '#ffffff', px + o, py + 1, 1, 1); if (sh & 4) R(vg, '#ffffff', px + o, py + 14, 1, 1); if (sh & 2) R(vg, '#ffffff', px + 14, py + o, 1, 1); if (sh & 8) R(vg, '#ffffff', px + 1, py + o, 1, 1); } }
  amCount('wave');
}
// 像素的一圈（扁的）
function amRing(cx, cy, r, col) { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; R(vg, col, Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * .5), 1, 1); } }
// 魚躍：一個小點跳起落下，留一圈漣漪；同一畫面一兩處
function amFish(now) {
  const W = AM_F.W; if (!W.length) return;
  for (let i = 0; i < 2; i++) {
    const [c, t0] = amSlot(now, i, 4200, 4160), t = t0 * 4200 / 1500; if (t > 1 || h2(c, i, 4161) > .75) continue;
    const k = amPick(W, c, i, 4162), cx = (k % MW) * 16 + 8 - camx, cy = ((k / MW) | 0) * 16 + 9 - camy;
    if (t < .3) { vg.globalAlpha = .9; R(vg, '#d8eef8', cx, Math.round(cy - Math.sin(t / .3 * Math.PI) * 5), 1, 2); }
    else { const u = (t - .3) / .7; vg.globalAlpha = .55 * (1 - u); amRing(cx, cy, 1 + u * 5, '#e8f6ff'); if (u < .5) amRing(cx, cy, u * 3, '#e8f6ff'); }
    amCount('fish');
  }
  vg.globalAlpha = 1;
}
// 地城、洞、墓：滴水的漣漪、飄的灰塵（畫在黑之前，看不到的地方自然蓋掉）
function amDun(now) {
  const F = AM_F; for (let y = F.y0; y <= F.y1; y++) for (let x = F.x0; x <= F.x1; x++) { const k = y * MW + x; if (VIS[k] && !OB[k] && F.W.length < 300) F.W.push(k); }
  const W = F.W; if (!W.length) return;
  for (let i = 0; i < 3; i++) {
    const [c, t] = amSlot(now, i, 3400, 4170); if (t > .5 || h2(c, i, 4171) > .7) continue;
    const k = amPick(W, c, i, 4172), cx = (k % MW) * 16 + 4 + ((h2(c, i, 4173) * 8) | 0) - camx, cy = ((k / MW) | 0) * 16 + 10 - camy, u = t / .5;
    if (u < .3) { vg.globalAlpha = .8; R(vg, '#9fc4d8', cx, Math.round(cy - 14 + u / .3 * 14), 1, 2); }
    else { const v = (u - .3) / .7; vg.globalAlpha = .5 * (1 - v); amRing(cx, cy, 1 + v * 4, '#b8d4e4'); }
    amCount('drip');
  }
  const pp = [P.x * 16 + 8 - camx, P.y * 16 + 4 - camy];
  for (let i = 0; i < 9; i++) {
    const t = now / 1000, x = Math.round(pp[0] + (h2(i, 1, 4175) - .5) * 120 + Math.sin(t * .23 + i * 2.1) * 18), y = Math.round(pp[1] + (h2(i, 2, 4175) - .5) * 80 + Math.cos(t * .17 + i) * 10 - (t * 2 + i * 7) % 10);
    const a = (Math.sin(t * .9 + i * 1.7) + 1) * .14; if (a < .04) continue;
    vg.globalAlpha = a; R(vg, '#e8dcc0', x, y, 1, 1); amCount('dust');
  }
  vg.globalAlpha = 1;
}

/* ---------- 草木被風吹：掃到的那幾棵往下風處擺一兩個像素（蘆葦有風時一直輕輕晃） ---------- */
{ const DO0 = drawObj; drawObj = function (o, x, y, k, fr) {
  if (!AM_F.on || !AM_F.out || !AM_SW[o]) return DO0.apply(this, arguments);
  let d = Math.round(amGust(x * 16 + 8 - camx, y * 16 + 4 - camy, AM_F.now) * AM_F.amp) * AM_F.gsx;
  if (o === AM_REED && !d && AM_WD.lv) d = Math.round(Math.sin(AM_F.now / 650 + x * 1.3 + y * .7) * .8);
  if (!d) return DO0.apply(this, arguments);
  camx -= d; try { return DO0.apply(this, arguments); } finally { camx += d; }
}; }

/* ---------- 光影之前：落花落葉、蝴蝶蜻蜓、鳥、雲影、各區的風沙雪霧熱氣雲海 ---------- */
function amAir(now, hh, na, wx) {
  if (!AM_F.on || !AM_F.out) return;
  const t0 = performance.now(), wet = /rain|downpour|snow|blizzard/.test(wx), clear = wx === 'clear', day = hh >= 6.5 && hh < 18.5, inside = amPlayerIn();
  if (!wet) amLeaves(now);
  if (day && !wet && SEASON === 1 && CUR_MAP !== 'wild') amButter(now);
  if (day && !wet && SEASON === 1 && (amHas('fly') || AM_F.WS.length)) amFly(now);
  if (amHas('mist') && hh >= 4.5 && hh < 8.5) amMist(now, hh);
  if (amHas('dust')) amDust(now);
  if (amHas('tumble') && !wet) amTumble(now);
  if (amHas('north')) amSnow(now);
  if (amHas('heat') && day && clear && (SEASON === 1 || amHas('lava'))) amHeat(now, AM_F.OP, 4250);
  if (amHas('lava')) amHeat(now, AM_F.LV, 4255);
  if (amHas('gold') && day && clear) amGold(now);
  if (amHas('sparrow') && day && !wet) amSparrow(now);
  if (!inside) {
    if (clear && hh >= 7 && hh < 17.5) amClouds(now, hh);
    if (amHas('cloudsea')) amCloudSea(now);
    if (amHas('north')) amSnowFog(now);
    if (amHas('cart') && hh >= 7 && hh < 18 && !wet) amCart(now);
    if (!wet && wx !== 'heavyfog') amBirds(now, hh);
    if (amHas('hawk') && day && !wet) amHawk(now);
  }
  vg.globalAlpha = 1; AM_MS += performance.now() - t0;
}
// 春天樹下飄花瓣、秋天落葉；同一畫面八片以內
function amLeaves(now) {
  if (SEASON !== 0 && SEASON !== 2) return; const T = AM_F.T; if (!T.length) return;
  const cols = SEASON === 0 ? ['#f6d4de', '#fff0f4', '#eab0c2'] : ['#d8902e', '#c25a28', '#e8b84a', '#a8682a'];
  for (let i = 0; i < 8; i++) {
    const [c, t] = amSlot(now, i, 4600, 4180); if (h2(c, i, 4181) > .7) continue;
    const k = amPick(T, c, i, 4182), x0 = (k % MW) * 16 + 2 + h2(c, i, 4183) * 12 - camx, y0 = ((k / MW) | 0) * 16 - 10 - camy;
    const x = Math.round(x0 + Math.sin(t * 7 + i) * 3 + AM_F.gsx * t * 6 * (AM_WD.lv + 1)), y = Math.round(y0 + t * 20); if (!amIn(x, y, 4)) continue;
    vg.globalAlpha = t > .85 ? (1 - t) / .15 : 1; const col = cols[i % cols.length];
    if (SEASON === 0) R(vg, col, x, y, 1, 1), R(vg, col, x + (((now / 300 + i) | 0) % 2), y + 1, 1, 1);
    else R(vg, col, x, y, ((now / 260 + i) | 0) % 2 ? 2 : 1, 1);
    amCount('leaf');
  }
}
// 夏天白天花邊的蝴蝶（灰窯原的在 render.js critters）
function amButter(now) {
  let n = 0;
  for (let i = 0; i < AM_FLW.length && n < 6; i++) {
    const k = AM_FLW[i], t = now / 1000 + i * 2.3, sx = Math.round((k % MW) * 16 + 8 + Math.sin(t * .9) * 12 + Math.sin(t * 2.3) * 4 - camx), sy = Math.round(((k / MW) | 0) * 16 - 2 + Math.cos(t * .7) * 7 - camy);
    if (!amIn(sx, sy, 0)) continue; n++; const c = ['#f4f0e6', '#f2c94d', '#e9a0b8', '#8fc7f0'][i % 4];
    if (((now / 110 + i) | 0) % 2) { R(vg, c, sx - 1, sy, 1, 1); R(vg, c, sx + 1, sy, 1, 1); } else { R(vg, c, sx - 1, sy - 1, 1, 2); R(vg, c, sx + 1, sy - 1, 1, 2); }
    R(vg, '#2a2233', sx, sy, 1, 1); amCount('butterfly');
  }
}
// 澤邊、水邊的蜻蜓：停一下、猛一竄
function amFly(now) {
  const S0 = AM_F.WS.length ? AM_F.WS : AM_F.W; if (!S0.length) return;
  for (let i = 0; i < 3; i++) {
    const [c, t] = amSlot(now, i, 9000, 4190), k = amPick(S0, c, i, 4191), seg = (t * 7) | 0, u = Math.min(1, (t * 7 - seg) * 5);
    const p = (s) => [(k % MW) * 16 + 8 + (h2(c, s, 4192 + i) - .5) * 40, ((k / MW) | 0) * 16 + (h2(c, s, 4195 + i) - .5) * 28];
    const a = p(seg), b = p(seg + 1), x = Math.round(a[0] + (b[0] - a[0]) * u - camx), y = Math.round(a[1] + (b[1] - a[1]) * u - camy); if (!amIn(x, y, 0)) continue;
    const col = i % 2 ? '#c84a3a' : '#3aa8a0';
    R(vg, col, x, y, 3, 1); vg.globalAlpha = .6; if (((now / 60 + i) | 0) % 2) R(vg, '#e8f4ff', x + 1, y - 1, 1, 1); else R(vg, '#e8f4ff', x + 1, y + 1, 1, 1); vg.globalAlpha = 1;
    amCount('fly');
  }
}
// 清晨水面上的薄霧
function amMist(now, hh) {
  const a = hh < 6 ? (hh - 4.5) / 1.5 : hh > 7.5 ? (8.5 - hh) : 1, im = amArt('mist'); let n = 0;
  for (const k of AM_F.WO) {
    const x = k % MW, y = (k / MW) | 0; if (h2(x, y, 4210) > .1 || n >= 12) continue; n++;
    vg.globalAlpha = Math.max(0, a) * .4; vg.drawImage(im, Math.round(x * 16 - 32 + Math.sin(now / 5000 + x) * 8 - camx), Math.round(y * 16 - 2 - camy));
    amCount('mist');
  }
}
// 西山的風沙：貼著地跑的沙線
function amDust(now) {
  const w = AM_WD, dx = w.dx || AM_F.gsx, n = 6 + w.lv * 4;
  for (let i = 0; i < n; i++) {
    const [c, t] = amSlot(now, i, 1700, 4220), [wx0, wy0] = amPickXY(c, i, 4221), x0 = wx0 - camx, y0 = wy0 - camy, tk = K(clamp(wx0 >> 4, 0, MW - 1), clamp(wy0 >> 4, 0, MH - 1));
    const cc = AM_CAT[tk]; if ((cc !== AM_C.SAND && cc !== AM_C.GRASS && cc !== AM_C.FIELD) || OB[tk]) continue;
    const x = Math.round(x0 + dx * t * (40 + w.lv * 16)), L = 4 + ((h2(c, i, 4223) * 6) | 0);
    vg.globalAlpha = Math.sin(t * Math.PI) * .6; R(vg, '#f4e8c0', x, Math.round(y0), L, 1); R(vg, '#f4e8c0', x + (dx > 0 ? -3 : L), Math.round(y0) + 1, 3, 1);
    amCount('sand');
  }
}
// 滾草：一陣風帶著滾過畫面
function amTumble(now) {
  const [c, t0] = amSlot(now, 0, 16000, 4230), t = t0 * 16 / 9; if (t > 1 || h2(c, 0, 4231) > .8) return;
  const [cx0, cy0] = amCam(c, 0, 4232), dx = AM_WD.dx || (h2(c, 1, 4232) < .5 ? 1 : -1), x = Math.round(cx0 - camx + (dx > 0 ? -10 + t * (VW + 20) : VW + 10 - t * (VW + 20))), gy = Math.round(cy0 - camy + VH * (.35 + h2(c, 2, 4233) * .5)), y = gy - Math.round(Math.abs(Math.sin(t * Math.PI * 7)) * 4);   // 滾的路線照這一陣開始時的鏡頭定在地上
  const fr = amArt('tumble')[((now / 120) | 0) % 4];
  vg.globalAlpha = .3; R(vg, '#201810', x + 1, gy + 5, 5, 1); vg.globalAlpha = 1; vg.drawImage(fr, x, y);
  amCount('tumble');
}
// 北山的雪塵：被風帶起、貼地一縷一縷
function amSnow(now) {
  const w = AM_WD, dx = w.dx || AM_F.gsx, n = 8 + w.lv * 5;
  for (let i = 0; i < n; i++) {
    const [c, t] = amSlot(now, i, 2400, 4240), [wx0, wy0] = amPickXY(c, i, 4241), x0 = wx0 - camx, y0 = wy0 - camy, tk = K(clamp(wx0 >> 4, 0, MW - 1), clamp(wy0 >> 4, 0, MH - 1));
    if (AM_CAT[tk] !== AM_C.SNOW && !(SEASON === 3 && AM_CAT[tk] && AM_CAT[tk] !== AM_C.WATER)) continue;
    const g = .35 + amGust(x0, y0, now); for (let j = 0; j < 3; j++) {
      const u = Math.max(0, t - j * .06), x = Math.round(x0 + dx * u * (30 + w.lv * 14) - dx * j * 2), y = Math.round(y0 - Math.sin(u * Math.PI) * 4 + j);
      vg.globalAlpha = Math.min(1, Math.sin(t * Math.PI) * .7 * g) * (1 - j * .25); R(vg, '#ffffff', x, y, j ? 1 : 2, 1);
    }
    amCount('snow');
  }
}
// 熱氣：地面上方一點點晃的亮線（夏天白天；炎州的熔岩邊一年到頭）
function amHeat(now, src, seed) {
  if (!src.length) return;
  for (let i = 0; i < 10; i++) {
    const [c, t] = amSlot(now, i, 1900, seed), k = amPick(src, c, i, seed + 1), x = Math.round((k % MW) * 16 + h2(c, i, 4252) * 12 + Math.sin(now / 140 + i) * 1.5 - camx), y = Math.round(((k / MW) | 0) * 16 + 6 - t * 6 - camy);
    if (!amIn(x, y, 0)) continue; vg.globalAlpha = Math.sin(t * Math.PI) * .2; R(vg, '#fff8e8', x, y, 6 + ((h2(c, i, 4253) * 4) | 0), 1); R(vg, '#fff8e8', x + 2 + Math.round(Math.sin(now / 90 + i)), y + 2, 4, 1);
    amCount('heat');
  }
}
// 扶桑：樹蔭底下灑落的日光碎金
function amGold(now) {
  const T = AM_F.T.length ? AM_F.T : AM_F.OP; if (!T.length) return;
  for (let i = 0; i < 14; i++) {
    const [c, t] = amSlot(now, i, 1500, 4260), k = amPick(T, c, i, 4261), x = Math.round((k % MW) * 16 - 6 + h2(c, i, 4262) * 28 - camx), y = Math.round(((k / MW) | 0) * 16 + 6 + h2(c, i, 4263) * 12 - camy);
    if (!amIn(x, y, 0)) continue; const a = Math.sin(t * Math.PI);
    vg.globalAlpha = a * .25; R(vg, '#ffe27a', x - 1, y, 3, 1); vg.globalAlpha = a * .8; R(vg, '#fff4b8', x, y, 1, 1);
    amCount('gold');
  }
}
// 田埂上的麻雀：一群在地上跳著啄，人走近或時候到了就一起飛走
function amSparrow(now) {
  const src = AM_F.FD.length ? AM_F.FD : AM_F.GR2.length ? AM_F.GR2 : AM_F.OP; if (!src.length) return;
  const [c, t0] = amSlot(now, 0, 18000, 4270), t = t0 * 18 / 12; if (t > 1 || h2(c, 0, 4271) > .8) return;
  const k = amPick(src, c, 0, 4272), bx = (k % MW) * 16 + 8, by = ((k / MW) | 0) * 16 + 10, near = Math.abs(P.x * 16 + 8 - bx) < 36 && Math.abs(P.y * 16 + 8 - by) < 30;
  const fly = near || t > .85, ft = near ? .6 : (t - .85) / .15, im = amArt('bird'), n = 4 + ((h2(c, 1, 4273) * 3) | 0);
  for (let i = 0; i < n; i++) {
    let x = bx + (h2(c, i, 4274) - .5) * 26 - camx, y = by + (h2(c, i, 4275) - .5) * 12 - camy;
    if (fly) { x += ft * 50 * (i % 2 ? 1 : .8); y -= ft * 40 + i * 2; vg.drawImage(im[((now / 90 + i) | 0) % 2], Math.round(x) - 2, Math.round(y) - 1); }
    else { const hop = ((now / 400 + i * .37) % 1) < .15 ? 1 : 0; vg.globalAlpha = .3; R(vg, '#201810', Math.round(x) - 1, Math.round(y) + 1, 3, 1); vg.globalAlpha = 1; R(vg, '#6a4e34', Math.round(x) - 1, Math.round(y) - hop - 1, 3, 2); R(vg, '#3a2a20', Math.round(x) + (((h2(c, i, 4276) * 2) | 0) ? 1 : -1), Math.round(y) - hop - 2, 1, 1); }
    amCount('sparrow');
  }
}
// 晴天白天的雲影：一大塊很淡的暗影慢慢飄過（十幾秒過一張畫面）
function amClouds(now, hh) {
  const fade = Math.min(1, (hh - 7) / .8, (17.5 - hh) / .8), span = MW * 16 + 700, dx = AM_WD.dx || 1, dy = AM_WD.dy * .4;
  for (let i = 0; i < 5; i++) {
    const im = amArt(i % 2 ? 'cloud2' : 'cloud'), v = (h2(i, 1, 4280) * span + now * .022 * (1 + i * .15)) % span, wx = dx > 0 ? v - 350 : span - v - 350, wy = h2(i, 2, 4280) * MH * 16 + dy * v * .3;
    const x = Math.round(wx - camx), y = Math.round(((wy % (MH * 16)) + MH * 16) % (MH * 16) - 60 - camy); if (x > VW || y > VH || x + im.width < 0 || y + im.height < 0) continue;
    vg.globalAlpha = .2 * fade; vg.drawImage(im, x, y); amCount('cloud');
  }
}
// 崑崙的雲海：一片一片橫過去、貼地、比雲影亮
function amCloudSea(now) {
  const im = amArt('sea'), span = MW * 16 + 500;
  for (let i = 0; i < 14; i++) {
    const x = Math.round((h2(i, 1, 4290) * span + now * (.008 + h2(i, 2, 4290) * .008)) % span - 250 - camx), y = Math.round(h2(i, 3, 4290) * MH * 16 - 30 - camy);
    if (x > VW || y > VH || x + im.width < 0 || y + im.height < 0) continue;
    vg.globalAlpha = .26 + .08 * Math.sin(now / 4000 + i); vg.drawImage(im, x, y); amCount('cloudsea');
  }
}
// 北山遠處一陣一陣橫過去的雪霧
function amSnowFog(now) {
  const im = amArt('fog'), dx = AM_WD.dx || 1;
  for (let i = 0; i < 2; i++) {
    const [c, t0] = amSlot(now, i, 24000, 4300), t = t0 * 24 / 15; if (t > 1) continue;
    const x = Math.round(dx > 0 ? -im.width + t * (VW + im.width) : VW - t * (VW + im.width)), y = Math.round(VH * (.1 + h2(c, i, 4301) * .7) - 35);
    vg.globalAlpha = Math.sin(t * Math.PI) * (.3 + AM_WD.lv * .08); vg.drawImage(im, x, y); amCount('snowfog');
  }
}
// 奇肱：天上偶爾掠過一架飛車，地上只看到影子
function amCart(now) {
  const [c, t0] = amSlot(now, 0, 40000, 4310), t = t0 * 40 / 8; if (t > 1) return;
  const im = amArt('cart'), dir = h2(c, 0, 4311) < .5 ? 1 : -1, x = Math.round(dir > 0 ? -50 + t * (VW + 100) : VW + 50 - t * (VW + 100)), y = Math.round(VH * (.2 + h2(c, 1, 4312) * .5) + t * 20 - 11);
  vg.globalAlpha = 1; vg.save(); vg.translate(x, y); if (dir < 0) vg.scale(-1, 1); vg.drawImage(im, -24, 0); vg.restore(); amCount('cart');
}
// 鳥：清晨與黃昏一群（V 字或散開）從畫面一邊飛到另一邊，白天偶爾一兩隻；影子淡淡落在地上。海邊是海鷗、三危是烏鴉
function amBirds(now, hh) {
  const dawn = hh >= 5 && hh < 7.5, dusk = hh >= 17 && hh < 19.5, dayy = hh >= 7.5 && hh < 17, crow = amHas('crow'), gull = amHas('gull');
  if (!dawn && !dusk && !dayy) return;
  const flock = dawn || dusk || crow, per = flock ? 17000 : 26000, [c, t0] = amSlot(now, 0, per, 4320), dur = gull ? 13000 : 9000, t = t0 * per / dur;
  if (t > 1 || h2(c, 0, 4321) > (flock ? .85 : .6)) return;
  const kind = crow ? 'crow' : gull ? 'gull' : 'bird', im = amArt(kind), n = flock ? 5 + ((h2(c, 1, 4322) * 5) | 0) : 1 + ((h2(c, 1, 4322) * 2) | 0), V = h2(c, 2, 4323) < .5, dir = h2(c, 3, 4324) < .5 ? 1 : -1;
  const hx = dir > 0 ? -40 + t * (VW + 80) : VW + 40 - t * (VW + 80), hy = VH * (.15 + h2(c, 4, 4325) * .55) + (h2(c, 5, 4326) - .5) * t * 60;
  for (let i = 0; i < n; i++) {
    const r = (i + 1) >> 1, s = i % 2 ? 1 : -1, ox = V ? -dir * r * 6 : (h2(c, i, 4327) - .5) * 34, oy = V ? s * r * 4 : (h2(c, i, 4328) - .5) * 22;
    const x = Math.round(hx + ox + Math.sin(now / 700 + i) * 1.5), y = Math.round(hy + oy + (gull ? Math.sin(now / 1500 + i) * 6 : 0)); if (!amIn(x, y, 6)) continue;
    vg.globalAlpha = .16; R(vg, '#14101e', x + 14, y + 28, 3, 1);   // 影子
    vg.globalAlpha = 1; vg.drawImage(im[gull && ((now / 700 + i) | 0) % 3 ? 1 : ((now / (150 + i * 11) + i) | 0) % 2], x - 2, y - 1);
    amCount(kind);
  }
}
// 西山、崑崙高處盤旋的鷹
function amHawk(now) {
  const [c, t] = amSlot(now, 0, 30000, 4330); if (h2(c, 0, 4331) > .6) return;
  const a = now / 1400, cx = VW * (.25 + h2(c, 1, 4332) * .5) + t * 60 - 30, cy = VH * (.2 + h2(c, 2, 4333) * .3), x = Math.round(cx + Math.cos(a) * 34), y = Math.round(cy + Math.sin(a) * 14);
  vg.globalAlpha = Math.min(1, Math.sin(t * Math.PI) * 3); vg.drawImage(amArt('hawk'), x - 4, y - 2); amCount('hawk');
}

/* ---------- 光影之後（夜裡也看得到）：火星、狐火、鬼市的磷火 ---------- */
function amGlow(now, hh, na) {
  if (!AM_F.on || !AM_F.out) return;
  const t0 = performance.now();
  if (amHas('lava') && AM_F.LV.length) amEmbers(now);
  if (amHas('fox') && na > .3) amFox(now, na);
  if (amHas('wisp') && (hh >= 20 || hh < 2)) amWisp(now, na);
  vg.globalAlpha = 1; AM_MS += performance.now() - t0;
}
function amEmbers(now) {
  const L = AM_F.LV;
  for (let i = 0; i < 12; i++) {
    const [c, t] = amSlot(now, i, 2300, 4340), k = amPick(L, c, i, 4341), x = Math.round((k % MW) * 16 + 3 + h2(c, i, 4342) * 10 + Math.sin(t * 9 + i) * 2 - camx), y = Math.round(((k / MW) | 0) * 16 + 6 - t * 24 - camy);
    if (!amIn(x, y, 0)) continue; const a = (1 - t) * .9;
    vg.globalAlpha = a * .3; R(vg, '#ff8a2a', x - 1, y - 1, 3, 3); vg.globalAlpha = a; R(vg, t < .5 ? '#ffd86a' : '#ff7a2a', x, y, 1, 1);
    amCount('ember');
  }
}
// 青丘夜裡林間的狐火：幾點慢慢飄的小火，人走近就散
function amFox(now, na) {
  const T = AM_F.T; if (!T.length) return; const pp = [P.x * 16 + 8 - camx, P.y * 16 + 6 - camy];
  for (let i = 0; i < 6; i++) {
    const [c, t] = amSlot(now, i, 12000, 4350), k = amPick(T, c, i, 4351);
    let x = (k % MW) * 16 + 8 + Math.sin(now / 1900 + i * 2) * 10 - camx, y = ((k / MW) | 0) * 16 - 4 + Math.cos(now / 2300 + i) * 6 - camy;
    const d = Math.hypot(x - pp[0], y - pp[1]), sc = d < 48 ? (48 - d) / 48 : 0; if (sc) { x += (x - pp[0]) / (d || 1) * sc * 30; y += (y - pp[1]) / (d || 1) * sc * 30; }   // 靠近就散開、淡掉
    const a = Math.sin(t * Math.PI) * Math.min(1, na * 1.4) * (1 - sc); if (a < .05 || !amIn(x, y, 4)) continue;
    x = Math.round(x); y = Math.round(y);
    vg.globalAlpha = a * .15; R(vg, '#7ad8ff', x - 3, y - 3, 7, 7); vg.globalAlpha = a * .3; R(vg, '#7ad8ff', x - 2, y - 2, 5, 5); vg.globalAlpha = a * .7; R(vg, '#a8ecff', x - 1, y - 1, 3, 3); vg.globalAlpha = a; R(vg, '#f0fcff', x, y, 1, 1); R(vg, '#f0fcff', x, y - 1 - (((now / 160 + i) | 0) % 2), 1, 1);
    amCount('fox');
  }
}
// 黑水渡鬼市夜裡的磷火
function amWisp(now, na) {
  const A = AREAS.find((a) => a[0] === '黑水渡鬼市'); if (!A) return;
  for (let i = 0; i < 6; i++) {
    const x = Math.round((A[1] + (h2(i, 1, 4360) - .5) * A[3]) * 16 + Math.sin(now / 1700 + i * 1.9) * 12 - camx), y = Math.round((A[2] + (h2(i, 2, 4360) - .5) * A[4]) * 16 + Math.cos(now / 2100 + i) * 8 - camy);
    const a = (.5 + .5 * Math.sin(now / 600 + i * 2.3)) * Math.max(.5, na); if (!amIn(x, y, 4)) continue;
    vg.globalAlpha = a * .25; R(vg, '#8aff9a', x - 1, y - 1, 3, 3); vg.globalAlpha = a; R(vg, '#d8ffd8', x, y, 1, 1);
    amCount('wisp');
  }
}
{ const C0 = critters; critters = function (now, hh, na, wx) { C0.apply(this, arguments); amAir(now, hh, na, wx); }; }
{ const NL0 = nightLife; nightLife = function (now, hh, na, wx) { NL0.apply(this, arguments); amGlow(now, hh, na); }; }
