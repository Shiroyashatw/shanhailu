'use strict';
/* V2-1D 鎮上的動態：炊煙、燈火一家一家亮、旗與晾的東西隨風擺、聚落裡的麻雀與貓、作坊的火光、各鎮的特色。
 * 只是畫面：讀遊戲時辰、天候、風決定「現在該不該有」，不改 S、P，不寫存檔，不用 rnd()；動的照 now（真實毫秒）。
 * 接線：render.js draw 一行 atLitFix(hh)（窗戶漸次亮、熄）；這裡包 lighting（光影前畫煙與小動物、光影後畫火星與火光、
 * 燈一盞一盞亮）與 drawObj（旗、幡、晾的換成擺動的小圖）。window.AT_OFF = 1 整層不畫（測試取圖用）。
 * 清單：換圖時整理一次（哪裡有灶、燈、旗、鳥、貓），之後每 4 秒（真實時間）重掃物件一次（節慶擺設、勢力的旗會變）；每圈只畫畫面內的。 */

// 物件分類（照 O 的代號名；旗與晾的另外由 drawObj 換圖）
const AT_KIND = {
  kiln: 'KILN BIGKILN XS_KILN XS_KILNB KMOUTH', forge: 'FURNACE YZU_FURNACE', med: 'MSTOVE XK_STOVE',
  cook: 'STOVE BSX_STOVE ZX_ZAO ST_STOVE DH_HEARTH YZU_HEARTH QQ_POT',
  steam: 'STEAMER ZN2_PORRIDGE FSG_POT ZD_TEA DS_TEASHED ZZ_TEASHED GY2_KETTLE CAULDRON ST_POT HYN_FATPOT XB_PAN GY2_GLUE FSG_REEL ZD_DOLE',
  camp: 'FR_FIRE NH_FIRE QQ_FIRE ST_FIRE CAMPFIRE FH_XW_BEACON ZB_FPOT',
  brazier: 'FIREPAN ZB_BRAZIER KL_BRAZIER YZU_FIREBOWL BXN_FIRE JK_BRAZIER NK_FIRECOL YZU_ETERNAL PTORCH',
  vapor: 'HYN_MOUTH', ghost: 'HS2_GLAMP', mast: 'HS2_MAST ZY_SHIP QG_FERRY SS3_FERRY ZY_FERRY', gui: 'ZY_GUI ZN2_GUI', hay: 'HAY', drill: 'DUMMY',
  sundial: 'GY2_SUNDIAL', books: 'DSX_BOOKS',
  v: 'ZD_CLOTH QG_SOCK FLAGSTAND FLAGPOLE HU_FLAG BHFLAG ZN2_BANNER JK_BANNER NH_BANNER GY2_BANNER BXN_BAN BANNER MT_FLAG',
  h: 'ZX_LINE XK_CLOTH FSG_RAGS CLOTH FDM_RIBLINE FSG_STRIP NETRACK ZY_NET BXD_NET HYN_RACKS DS_RACK FSG_PAPERRACK ZX_DRYRACK ST_DRY DRY_RACK ZY_RACK SW3_CHIME'
};
const AT_SMOKY = ['kiln', 'forge', 'med', 'cook', 'steam', 'camp', 'vapor'];
let AT_CLS = null;   // 物件代號 → 分類；第一次用時建（各檔的 O 都載完了）
function atCls() {
  if (AT_CLS) return AT_CLS; AT_CLS = {};
  for (const c in AT_KIND) for (const n of AT_KIND[c].split(' ')) if (O[n] !== undefined) AT_CLS[O[n]] = c;
  for (const n in O) { const o = O[n], d = ODEF[o]; if (!d || AT_CLS[o]) continue;
    if (/FLAG$/.test(n) && n !== 'BX_GATE') AT_CLS[o] = 'v';   // 各家的旗（含 facdress 的 FDS_*_FLAG）
    else if (d.l > 0 && (/燈|燭/.test(d.n || '') || /LAMP|LANT|LPOST|CANDLE/.test(n))) AT_CLS[o] = 'lamp'; }
  return AT_CLS;
}
let AT_WATER = null;
const atWater = (k) => { if (!AT_WATER) { AT_WATER = new Set(); for (const n in G) if (/WATER|^DEEP$|SEA$|SHALLOW|MARSH|POND/.test(n)) AT_WATER.add(G[n]); } return AT_WATER.has(GR[k]); };
// 夜裡營業的（窗最晚熄）、掛幌子的
const AT_NIGHTB = (b) => /inn|dice|bxn|jiuwei|wine|food/.test(b.id) || /客棧|客店|酒|賭|骰|食肆|火塘屋|鬼市/.test(b.n || '');
const AT_SHOPB = (b) => /inn|wine|food/.test(b.id) || /客棧|客店|酒|食肆/.test(b.n || '');
const AT_NOHOME = /牢|府|營|司|處|所|義莊|停靈|祠|殿|廟|龕|倉|閣|樓|坊|鋪|行|號|驛|jail|board|shrine|bar|tower|store|smith|market|apoth/;

const AT = { map: null, scanAt: -1e9, cnt: -1, L: {}, blds: [], flocks: [], spots: [], cats: [], ice: [], signs: [], st: {}, ms: 0, frames: 0, fl: 0 };

function atBuild() {   // 換圖：建築、鳥、貓、冰柱、幌子（跟著圖，不跟物件變）
  AT.map = CUR_MAP; AT.cnt = BLD.length; AT.scanAt = -1e9;
  const bset = new Set(); for (let k = 0; k < MW * MH; k++) if (BIN[k] >= 0) bset.add(BIN[k]);
  AT.blds = [...bset].sort((a, b) => a - b); AT.flocks = []; AT.spots = []; AT.cats = []; AT.ice = []; AT.signs = [];
  const mh = (CUR_MAP || '').split('').reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7);
  // 鳥：外門七格內的空地（不在屋裡、不在水上、門口一格不要）
  const doors = []; for (const k in DOORS) if (!DOORS[k].inner && BLD[DOORS[k].b]) doors.push(+k);
  if (outdoors() && doors.length >= 2) {
    const tw = MAPS[CUR_MAP] && MAPS[CUR_MAP].town, rc = tw && tw.rect, cand = [];
    for (let k = 0; k < MW * MH; k++) {
      if (OB[k] || BIN[k] >= 0 || atWater(k)) continue; const x = k % MW, y = (k / MW) | 0;
      if (x < 2 || y < 2 || x >= MW - 2 || y >= MH - 2 || (rc && (x < rc[0] || y < rc[1] || x > rc[2] || y > rc[3]))) continue;
      let d = 99; for (const dk of doors) d = Math.min(d, Math.max(Math.abs(dk % MW - x), Math.abs(((dk / MW) | 0) - y))); if (d < 2 || d > 7) continue;
      cand.push([h2(x, y, mh), x, y]);
    }
    cand.sort((a, b) => a[0] - b[0]); AT.spots = cand.slice(0, 240).map(c => [c[1], c[2]]);
    const n = Math.max(1, Math.min(4, Math.round(doors.length / 5)));
    for (const [x, y] of AT.spots) { if (AT.flocks.length >= n) break; if (AT.flocks.some(f => Math.abs(f.x / 16 - x) + Math.abs(f.y / 16 - y) < 14)) continue;
      const i = AT.flocks.length; AT.flocks.push({ x: x * 16 + 8, y: y * 16 + 10, n: 3 + ((h2(x, y, 5) * 3) | 0), kind: h2(x, y, 6) < .35 ? 1 : 0, seed: h2(x, y, 7), fly: null, i }); }
  }
  // 貓：幾棟屋子的北牆頭；幌子：客店、酒鋪、食肆的第一扇外門右邊；冰柱：寒淵屋子南牆
  const bl = AT.blds.map(bi => [h2(bi, mh, 31), bi]).sort((a, b) => a[0] - b[0]), nc = Math.min(3, Math.ceil(AT.blds.length / 5));
  const isW = (x, y) => inb(x, y) && OB[K(x, y)] > 0 && OB[K(x, y)] <= O.WALL_R;
  for (const [h, bi] of bl) { const b = BLD[bi]; if (AT.cats.length >= nc) break; const x = b.x + 1 + ((h * Math.max(1, b.w - 3)) | 0); if (isW(x, b.y)) AT.cats.push({ x: x * 16 + 8, y: b.y * 16 - 7, c: ['#d89a4a', '#5a5a64', '#2a2630', '#e8e0d0'][(h * 97 | 0) % 4], seed: h }); }
  for (const bi of AT.blds) { const b = BLD[bi];
    if (AT_SHOPB(b)) for (const k in DOORS) if (DOORS[k].b === bi && !DOORS[k].inner) { AT.signs.push({ x: (k % MW) * 16 + 13, y: ((k / MW) | 0) * 16 - 7, c: /酒|wine/.test(b.n || b.id) ? '#b83a2e' : '#3a5a8a', seed: h2(bi, 3, 33) }); break; }
    if (CUR_MAP === 'hanyuan') { const y = b.y + b.h - 1; for (let x = b.x + 1; x < b.x + b.w - 1; x++) if (isW(x, y) && h2(x, y, 34) < .45) AT.ice.push({ x: x * 16 + 2 + ((h2(x, y, 35) * 11) | 0), y: y * 16 + 1, seed: h2(x, y, 36) }); }
  }
}
function atScan() {   // 物件：灶、窯、爐、火、燈、桅、桂樹、草料、木人樁、日晷、曬經的書；冒煙的兩三格內同類只留一個
  const C = atCls(), L = AT.L = {}, has = new Set();
  for (const c in AT_KIND) L[c] = []; L.lamp = [];
  for (let k = 0; k < MW * MH; k++) {
    const o = OB[k]; if (!o) continue; const c = C[o]; if (!c || c === 'v' || c === 'h') continue;
    const x = k % MW, y = (k / MW) | 0;
    if (AT_SMOKY.includes(c) && L[c].some(s => Math.abs(s.x - x) <= 2 && Math.abs(s.y - y) <= 2)) continue;
    if (c === 'gui' && h2(x, y, 77) > .16) continue;
    const s = OBJSPR[o]; let top = y * 16 + (s ? s.oy : 0) + 3, cx = x * 16 + 8;
    // 有登記寬度就不讀圖：讀了會把整張圖上看不到的也一次畫完
    if (s) cx = x * 16 + s.ox + ((s.w || (s.v[0] && s.v[0][0] ? s.v[0][0].width : 16)) >> 1);
    if (c === 'kiln') top += 16;   // 窯：煙從窯口往上翻過窯身（窯多半挨著圖的上緣，從頂上冒就出了畫面）
    L[c].push({ x, y, o, k, cx, top, seed: h2(x, y, 41) });
    if (BIN[k] >= 0) has.add(BIN[k]);
  }
  for (const bi of AT.blds) { const b = BLD[bi]; if (has.has(bi) || AT_NOHOME.test((b.n || '') + b.id)) continue;   // 民居沒擺灶的：北牆上冒一縷
    let bed = false; for (let y = b.y; y < b.y + b.h && !bed; y++) for (let x = b.x; x < b.x + b.w; x++) if (OB[K(x, y)] === O.BED) { bed = true; break; }
    if (bed) { const x = b.x + 1 + ((h2(bi, 1, 42) * Math.max(1, b.w - 2)) | 0); L.cook.push({ x, y: b.y, o: 0, k: K(x, b.y), cx: x * 16 + 8, top: b.y * 16 - 10, seed: h2(bi, 2, 42), house: 1 }); } }
  AT.scanAt = NOW;
}
// 時辰 → 濃淡
const atBump = (hh, a, b) => (hh < a || hh > b ? 0 : Math.min(1, (hh - a) * 4, (b - hh) * 4));
function atSmokeAmt(kind, hh) {
  if (kind === 'cook') return Math.max(atBump(hh, 5.5, 7.5), atBump(hh, 11, 12.75), atBump(hh, 16.75, 19), hh >= 7 && hh < 21 ? .12 : 0);
  if (kind === 'kiln') return hh >= 6 && hh < 20 ? 1 : .6;
  if (kind === 'forge') return hh >= 6.5 && hh < 19.5 ? 1 : .12;
  if (kind === 'med') return hh >= 7 && hh < 19 ? 1 : 0;
  if (kind === 'steam') return hh >= 6 && hh < 19.5 ? 1 : 0;
  return 1;
}
// 燈：哪一盞什麼時候亮、熄（遊戲時辰）。鎮南的燈籠一串一串（同一排六格一組）
function atLampOn(L, hh) {
  const x = Math.round(L.x), y = Math.round(L.y), h = CUR_MAP === 'zhennan' ? h2((x / 6) | 0, y, 51) : h2(x, y, 51);
  return hh >= 19.45 + h * .35 || hh < 5.85 + h * .4;   // 19:27–19:48 一盞一盞點上（天色這時才暗得看得出燈）
}
// 鬼市的綠燈籠（黑水渡，晚潮 20:00–02:00 才有人）：冷色的火苗忽明忽暗，偶爾一暗（這裡可以閃一點）
const atGhostA = (now, s) => { const f = .6 + .4 * Math.sin(now / 210 + s * 17) * Math.sin(now / 83 + s * 5); return ((now / 140 + s * 9) | 0) % 11 === 0 ? .15 : f; };
// 窗：夜裡屋裡有人醒著才亮（render.js）；再加上一家一家亮（19:44 起二十分鐘內）、深夜一家一家熄；夜裡營業的不熄
function atLitFix(hh) {
  if (window.AT_OFF) return; if (!NIGHT) { AT.st.win = 0; return; }
  if (AT.map !== CUR_MAP || AT.cnt !== BLD.length) atBuild();
  let n = 0;
  for (const bi of AT.blds) {
    const b = BLD[bi], h = h2(bi, 9, 52), on = hh >= 19.74 + h * .33 || hh < 6.5;
    if (AT_NIGHTB(b)) { LIT[bi] = on ? 1 : 0; }
    else if (LIT[bi] && (!on || (hh >= 21.6 + h * 1.2) || hh < 4.5)) LIT[bi] = 0;
    if (LIT[bi]) n++;
  }
  AT.st.win = n;
}
const atWind = () => { const w = SHL_TIME.windAt(S.t), d = w.dir === 'E' ? -1 : w.dir === 'W' ? 1 : 0; return { lv: w.level || 0, d, wx: d ? d * (.12 + w.level * .2) : .08 }; };

// 光影之前：煙、小動物、幌子、桅旗、曬經、日晷、草料、塵土、冰柱、桂花
function atLayerPre(now, na, wx) {
  const st = AT.st, hh = (S.t % 1440) / 60, W = atWind(), wet = /rain|downpour|snow|blizzard/.test(wx), low = /rain|downpour/.test(wx);
  const vx0 = camx - 40, vx1 = camx + VW + 40, vy0 = camy - 40, vy1 = camy + VH + 70, inV = (x, y) => x > vx0 && x < vx1 && y > vy0 && y < vy1;
  const thin = CUR_MAP === 'kunlun' || CUR_MAP === 'sanwei';
  for (const kind of AT_SMOKY) { const a = atSmokeAmt(kind, hh); if (a < .02) continue;
    for (const s of AT.L[kind] || []) { if (!inV(s.cx, s.top)) continue;
      if (kind === 'vapor') { st.vapor = (st.vapor || 0) + atSmokeDraw(vg, now, s.cx - camx, s.top + 24 - camy, kind, a, W.wx * .4, s.seed, false); continue; }
      st.puffs += atSmokeDraw(vg, now, s.cx - camx, s.top - camy, kind, a, W.wx, s.seed, low, thin && kind === 'cook');
      if (kind === 'kiln') for (let j = 0; j < 2; j++) {   // 窯煙最濃：窯頂上一層慢慢滾開的灰（窯多半挨著圖邊，往上的煙出了畫面也看得到）
        const t = (now / 7000 + j / 2 + s.seed) % 1, d = W.d || (j ? 1 : -1);
        atBlob(vg, `rgba(78,74,80,${(.3 * a * (1 - Math.abs(t - .5) * 2) * (low ? .6 : 1)).toFixed(3)})`, s.cx - camx + (t - .3) * 44 * d, s.top + 10 - camy - t * 10, 12 + t * 10); }
      st[kind] = (st[kind] || 0) + 1; } }
  // 桅頂小旗
  for (const s of AT.L.mast || []) { if (!inV(s.cx, s.top + 30)) continue; const sp = OBJSPR[s.o]; if (!sp) continue;
    const f = sp.v[variantOf(s.o, s.x, s.y, s.k) % sp.v.length], im = f[0], t = atTopOf(im), ph = (((now / [520, 380, 260, 190][W.lv]) | 0) + atPh(s.x, s.y)) % 3;
    atPennantDraw(vg, s.x * 16 - camx + sp.ox + t[0], s.y * 16 - camy + sp.oy + t[1] + 1, ph, W.d || 1); st.mast = (st.mast || 0) + 1; }
  // 曬經：攤開的書，紙頁被風一頁一頁掀
  if (!wet) for (const s of AT.L.books || []) { if (!inV(s.cx, s.top)) continue; const ph = ((now / (700 - W.lv * 150) + s.seed * 5) | 0) % 4, x = s.x * 16 - camx + 4 + ((s.seed * 6) | 0), y = s.y * 16 - camy + 7;
    if (ph === 1) R(vg, '#f4efe0', x, y - 3, 1, 4); else if (ph === 2) { R(vg, '#f4efe0', x + 1, y - 2, 3, 1); R(vg, '#d8ccaa', x + 1, y - 1, 3, 1); } st.books = (st.books || 0) + 1; }
  // 日晷：影子照時辰轉（太陽在才有）
  if (hh >= 6 && hh < 18 && !/rain|downpour|snow|blizzard|overcast|fog/.test(wx)) for (const s of AT.L.sundial || []) { if (!inV(s.cx, s.top)) continue;
    const th = Math.PI + (hh - 6) / 12 * Math.PI, cx = s.x * 16 - camx + 8, cy = s.y * 16 - camy + 7;
    for (let i = 1; i <= 5; i++) R(vg, 'rgba(30,24,20,.6)', Math.round(cx + Math.cos(th) * i), Math.round(cy + Math.sin(th) * i * .6), 1, 1); st.sundial = (st.sundial || 0) + 1; }
  // 草料屑：馬廄草堆邊被風捲起的幾根
  if (!wet && hh >= 6 && hh < 19) for (const s of AT.L.hay || []) { if (!inV(s.cx, s.top)) continue;
    for (let i = 0; i < 2; i++) { const t = (now / 2600 + i * .5 + s.seed) % 1; R(vg, '#d8c070', Math.round(s.x * 16 - camx + 8 + (t * 14 + 2) * (W.d || 1) + Math.sin(t * 9 + i) * 2), Math.round(s.y * 16 - camy + 6 - Math.sin(t * Math.PI) * 6), 2, 1); } st.hay = (st.hay || 0) + 1; }
  // 校場的塵土：操練時段，木人樁腳下揚起一小團
  if (!wet && hh >= 7 && hh < 17) for (const s of AT.L.drill || []) { if (!inV(s.cx, s.top)) continue; const t = (now / 1700 + s.seed) % 1; if (t > .6) continue;
    atBlob(vg, `rgba(204,184,140,${(.34 * (1 - t / .6)).toFixed(3)})`, s.x * 16 - camx + 8 + t * 8 * (W.d || 1), s.y * 16 - camy + 14 - t * 6, 3 + t * 6); st.drill = (st.drill || 0) + 1; }
  // 桂樹下的香氣：很淡的金點往下風飄（秋天多一倍）
  for (const s of AT.L.gui || []) { if (!inV(s.cx, s.top)) continue; const n = SEASON === 2 ? 4 : 2;
    for (let i = 0; i < n; i++) { const t = (now / 5200 + i / n + s.seed) % 1, a = .55 * Math.sin(t * Math.PI); R(vg, `rgba(246,214,106,${a.toFixed(3)})`, Math.round(s.x * 16 - camx + 8 + (h2(i, s.k, 43) - .5) * 14 + t * 18 * (W.d || .4)), Math.round(s.y * 16 - camy - 8 + t * 16 + Math.sin(t * 7 + i) * 2), 1, 1); } st.gui = (st.gui || 0) + 1; }
  // 冰柱：寒淵屋子南牆，偶爾滴一滴
  for (const c of AT.ice) { if (!inV(c.x, c.y)) continue; const x = c.x - camx, y = c.y - camy;
    R(vg, '#dcecf6', x, y, 2, 2); R(vg, '#b8d4e8', x, y + 2, 1, 2); const t = (now / (2600 + c.seed * 3000) + c.seed) % 1; if (t < .18) R(vg, '#cfe6f6', x, Math.round(y + 4 + t / .18 * 9), 1, 1); st.ice = (st.ice || 0) + 1; }
  // 幌子：客店、酒鋪、食肆的門邊，下襬跟著風擺
  for (const s of AT.signs) { if (!inV(s.x, s.y)) continue; const sw = (((now / [700, 520, 360, 260][W.lv]) | 0) + ((s.seed * 3) | 0)) % 3 - 1; atBannerDraw(vg, s.x - camx, s.y - camy, s.c, '#f1ead8', sw * (W.d || 1)); st.sign = (st.sign || 0) + 1; }
  if (wet || hh < 6.2 || hh >= 18.5) { for (const f of AT.flocks) f.fly = null; return; }   // 雨天、夜裡：鳥與貓不出來
  // 麻雀、鴿子：地上啄食；人走近就飛起來落到別處
  for (const f of AT.flocks) {
    if (!f.fly) {
      if (!inV(f.x, f.y)) continue;
      const near = (ex, ey, r) => Math.max(Math.abs(ex * 16 + 8 - f.x), Math.abs(ey * 16 + 8 - f.y)) <= r * 16;
      if (near(P.x, P.y, 2) || S.ents.some(e => !e.dead && near(e.x, e.y, 1))) atFlee(f, now);
    }
    if (f.fly) { const t = (now - f.fly.t0) / 1100; if (t >= 1) { f.x = f.fly.tx; f.y = f.fly.ty; f.fly = null; } }
    for (let i = 0; i < f.n; i++) {
      const hop = ((now + i * 700 + f.seed * 3e3) / 2500) | 0, ox = (h2(i, hop, f.i) - .5) * 16, oy = (h2(hop, i, f.i + 9) - .5) * 9;
      if (f.fly) { const t = Math.min(1, (now - f.fly.t0) / 1100), sx = f.fly.fx + (f.fly.tx - f.fly.fx) * t + ox * (1 + t), sy = f.fly.fy + (f.fly.ty - f.fly.fy) * t + oy - Math.sin(t * Math.PI) * (26 + i * 3);
        if (inV(sx, sy)) atBirdDraw(vg, sx - camx, sy - camy, f.kind, 0, ((now / 90 + i) | 0) % 2, f.fly.tx - f.fly.fx); }
      else atBirdDraw(vg, f.x + ox - camx, f.y + oy - camy, f.kind, ((now + i * 311) / 450 | 0) % 3 === 0, undefined, h2(hop, i, 3) < .5 ? -1 : 1);
      st.birds++;
    }
  }
  // 牆頭曬太陽的貓（白天），偶爾伸個懶腰
  if (hh >= 8 && hh < 17) for (const c of AT.cats) { if (!inV(c.x, c.y)) continue; const cyc = 9000 + c.seed * 6000, ph = (now + c.seed * 5e4) % cyc;
    atCatDraw(vg, c.x - camx, c.y - camy, c.c, ph < 1300, ((now + c.seed * 900) / 1500 | 0) % 3 === 0); st.cats++; }
}
function atFlee(f, now) {   // 落點：離你六格以上、離原處四到十六格的空地；沒有就往遠處飛
  const px = P.x, py = P.y, off = (h2(now | 0, f.i, 44) * AT.spots.length) | 0;
  let to = null; for (let j = 0; j < AT.spots.length && !to; j++) { const [x, y] = AT.spots[(j + off) % AT.spots.length], d = Math.abs(x * 16 + 8 - f.x) / 16 + Math.abs(y * 16 + 10 - f.y) / 16;
    if (Math.max(Math.abs(x - px), Math.abs(y - py)) >= 6 && d >= 4 && d <= 16) to = [x, y]; }
  if (!to) to = [(f.x / 16 | 0) + (f.x / 16 > px ? 8 : -8), (f.y / 16 | 0) - 4];
  f.fly = { t0: now, fx: f.x, fy: f.y, tx: to[0] * 16 + 8, ty: to[1] * 16 + 10 };
}
const atPh = (x, y) => (x * 2 + y) % 3;   // 相鄰兩面（左右、上下）一定不同拍
// 光影之後：火星、窯口與爐口的火光、燈在水面的倒影
function atLayerPost(now, na, wx) {
  const st = AT.st, hh = (S.t % 1440) / 60, W = atWind(), wet = /rain|downpour/.test(wx);
  const vx0 = camx - 40, vx1 = camx + VW + 40, vy0 = camy - 40, vy1 = camy + VH + 70, inV = (x, y) => x > vx0 && x < vx1 && y > vy0 && y < vy1;
  vg.globalCompositeOperation = 'lighter';
  for (const s of AT.L.kiln || []) { if (!inV(s.cx, s.top)) continue; atGlowDraw(vg, now, s.cx - camx, s.y * 16 + 12 - camy, 14, .1 + .28 * Math.min(1, na * 2.2 + (hh >= 17.5 && hh < 20 ? .6 : 0)), s.seed); st.glow++; }
  for (const s of AT.L.forge || []) { if (!inV(s.cx, s.top)) continue; const red = OB[s.k] === O.YZU_FURNACE; atGlowDraw(vg, now, s.cx - camx, s.y * 16 + 10 - camy, red ? 22 : 12, red ? .42 : atSmokeAmt('forge', hh) * (.14 + .2 * na), s.seed, red ? '255,80,40' : 0); st.glow++; }
  vg.globalCompositeOperation = 'source-over';
  if (!wet) {
    for (const s of AT.L.forge || []) if (inV(s.cx, s.top) && atSmokeAmt('forge', hh) > .5) { atSparkDraw(vg, now, s.cx - camx, s.top - camy + 4, 3, W.wx, s.seed); st.sparks++; }
    for (const s of AT.L.camp || []) if (inV(s.cx, s.top)) { atSparkDraw(vg, now, s.cx - camx, s.y * 16 + 6 - camy, 3, W.wx, s.seed); st.sparks++; }
    for (const s of AT.L.brazier || []) if (inV(s.cx, s.top)) { atSparkDraw(vg, now, s.cx - camx, s.top - camy + 2, 1, W.wx, s.seed); st.sparks++; }
  }
  if (na > .2 && (hh >= 20 || hh < 2)) for (const s of AT.L.ghost || []) { if (!inV(s.cx, s.top)) continue; const a = atGhostA(now, s.seed), cx = s.x * 16 + 12 - camx, cy = s.y * 16 - 8 - camy;
    vg.globalCompositeOperation = 'lighter'; atGlowDraw(vg, now, cx, cy, 12, .3 * a * na, s.seed, '120,220,200'); vg.globalCompositeOperation = 'source-over';
    R(vg, `rgba(170,255,220,${(.9 * a).toFixed(3)})`, cx - 1, cy - 1 - (a > .7 ? 1 : 0), 2, 2 + (a > .7 ? 1 : 0)); st.ghost = (st.ghost || 0) + 1; }
  // 碼頭、水邊的燈：水面上晃動的倒影（黑水自己畫了油燈的倒影，不重畫）
  if (na > .2) for (const L of AT.lampsOn || []) { if (L.o === O.HS2_LAMP) continue; const x = Math.round(L.x), y = Math.round(L.y); let wy = -1;
    for (let d = 1; d <= 3; d++) if (inb(x, y + d) && atWater(K(x, y + d))) { wy = y + d; break; } if (wy < 0) continue;
    const cx = x * 16 + 8 - camx, cy = wy * 16 + 4 - camy; if (cx < -20 || cx > VW + 20 || cy < -20 || cy > VH + 20) continue;
    const c = L.c ? `rgba(${L.c},` : 'rgba(255,196,110,';
    for (let i = 0; i < 4; i++) { const w = 4 - (i >> 1) + Math.round(Math.sin(now / 380 + i * 1.7 + x) * 1.5); R(vg, c + (.42 * na * (1 - i * .18)).toFixed(3) + ')', Math.round(cx - w / 2 + Math.sin(now / 520 + i * 2 + y) * 1.5), cy + i * 3, Math.max(1, w), 1); }
    st.refl = (st.refl || 0) + 1; }
}
// 燈一盞一盞亮：lighting 畫光時，只留下現在該亮的燈；鬼市的燈冷色、忽明忽暗
function atLampsFilter(now) {
  const C = atCls(), hh = (S.t % 1440) / 60, keep = [], on = [];
  for (const L of LIGHTS) {
    if (L.camp || L.dyn || L.mil || !L.o || C[L.o] !== 'lamp') { keep.push(L); continue; }
    if (!atLampOn(L, hh)) continue;
    keep.push(L); on.push(L);
  }
  AT.lampsOn = on; AT.st.lamps = on.length;
  return keep;
}

// 接線：lighting（只在戶外圖叫）前後各畫一層，燈照上面的規矩亮
{ const F0 = lighting;
  lighting = function (now, pp) {
    if (window.AT_OFF) return F0.apply(this, arguments);
    const t0 = performance.now();
    if (AT.map !== CUR_MAP || AT.cnt !== BLD.length) atBuild();
    if (now - AT.scanAt > 4000 || now < AT.scanAt) atScan();
    const na = nightAlpha(), wx = wxNow(), win = AT.st.win || 0; AT.st = { puffs: 0, sparks: 0, birds: 0, cats: 0, glow: 0, win, lamps: 0, flags: AT.fl }; AT.fl = 0;
    atLayerPre(now, na, wx);
    const all = LIGHTS.slice(), keep = atLampsFilter(now); LIGHTS.length = 0; for (const L of keep) LIGHTS.push(L);
    let t1 = performance.now();
    try { F0.apply(this, arguments); } finally { LIGHTS.length = 0; for (const L of all) LIGHTS.push(L); }
    const t2 = performance.now(); atLayerPost(now, na, wx);
    AT.ms += (t1 - t0) + (performance.now() - t2); AT.frames++;
  };
}
// 接線：drawObj：旗、幡換成照風擺的那一格（'v' 上下、'h' 晾的左右）；三格一循環，風大擺得快
{ const F0 = drawObj;
  drawObj = function (o, x, y, k, fr) {
    const c = AT_CLS && AT_CLS[o];
    if ((c !== 'v' && c !== 'h') || window.AT_OFF) return F0.apply(this, arguments);
    const s = OBJSPR[o]; if (!s) return F0.apply(this, arguments);
    const ph = atFlagPh(x, y), w = atWaveSpr(s, c, ph); AT.fl++;
    const d = Object.getOwnPropertyDescriptor(OBJSPR, o); if (!d || !d.configurable) return F0.apply(this, arguments);   // 有的小圖是 getter（借別的物件的圖）：整個描述換掉再換回
    Object.defineProperty(OBJSPR, o, { value: w, configurable: true, writable: true, enumerable: true });
    try { return F0.apply(this, arguments); } finally { Object.defineProperty(OBJSPR, o, d); }
  };
}
let AT_WLV = 0, AT_WLVT = -1;
function atFlagPh(x, y) { if (S.t !== AT_WLVT) { AT_WLVT = S.t; AT_WLV = SHL_TIME.windAt(S.t).level || 0; } return (((NOW / [520, 380, 260, 190][AT_WLV]) | 0) + atPh(x, y)) % 3; }
const AT_WSPR = new WeakMap();
function atWaveSpr(s, mode, ph) {   // 同一組小圖的三格，記著；換季重畫時 s 換新的，自然重做
  let L = AT_WSPR.get(s); const v = s.v; if (!L || L.src !== v) AT_WSPR.set(s, L = Object.assign([], { src: v }));
  return L[ph] || (L[ph] = { ox: s.ox, oy: s.oy, v: v.map(f => f.map(im => atWaveImg(im, mode, ph))) });
}
