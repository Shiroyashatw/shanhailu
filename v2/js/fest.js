'use strict';
/* V2-Z 歲時：季節市價、季節貨架（棉襖）、店的季節營業與節慶休市、節慶（日期、廣場擺設、鎮民聚集、可做的事）、獸潮、鎮民作息的季節差。
 * 資料一律讀舊版 js/season_data.js 的 D.SEASON（倍率、營業時段、休市、街上的人、季節貨架、節慶日期與 FEST_DO）與 data.js 的 TIDE；
 * 規則照舊版 js/season.js（priceMult、hours、closed、present、stockAdd）、js/season_fest.js、js/dyn_events.js 的曆法段、js/game.js worldTick 的獸潮重寫精簡版。
 * 節慶分鎮：灰窯鎮過十二神祭四場、窯神祭、山神祭（野徑岔口）、歲除；渡陰關過十二神祭、關前祭（V2-DA）、歲除；鎮西城過十二神祭、歲除；
 * V2-SC 全大陸的節：新正（春 1–3 日）、神墜日（夏 28 日）、放燈夜（秋 15 日入夜）三鎮都過；村子（鎮西北郊、瘴澤，FEST_PLACE 的 cun）過十二神祭（小供桌）、新正、神墜日。
 * 新手村溪口村不過節（FEST_IN.none）。新的節的規則（拜年、賑米、門燈、放燈、拜裂教、罪加一等、日曆提示、「歲時」頁）在 fest2.js。
 * 節慶由日期推得（不存檔）；存檔只有 S.tide（獸潮）與 S.fest（今天做過的事、祭攤的存貨；fest2.js 加 ny 新正、fd 放燈、gb 擲骰）。不在灰窯原時錯過的換日由 maps.js outBack 補跑 dawn → festDawn。 */
const SD = SHL_DATA.SEASON, FD = SD.FEST_DO;
// V2-SC 新的節（舊版資料沒有，不寫回 SHL_DATA）：新正接在歲除後面；放燈夜跟十二神祭・秋同一天，入夜才開
const FEST_NEW = [
  { id: 'fest_xinzheng', season: 0, dayOfSeason: 1, startMin: 0, durationH: 72, name: '新正' },
  { id: 'fest_shenzhui', season: 1, dayOfSeason: 28, startMin: 0, durationH: 24, name: '神墜日' },
  { id: 'fest_fangdeng', season: 2, dayOfSeason: 15, startMin: 1140, durationH: 5, name: '放燈夜' }
];
// 別的檔登記的節（只進日曆提示與「歲時」頁；規則各檔自己做）：push({ id, n 名字, where 在哪裡過, map 地圖代號, at: [季 0–3, 日 1–30], days 幾天, night 入夜才開 })。畫的當下才讀
const FEST_EXTRA = [];
const FEST_12 = SD.FEST.filter(F => F.id.startsWith('fest_12_')), FEST_ID = (id) => SD.FEST.concat(FEST_NEW).filter(F => F.id === id);
const FEST_IN = { huiyao: SD.FEST.filter(F => F.id !== 'rit_guanqian').concat(FEST_NEW), duyin: FEST_12.concat(FEST_ID('rit_guanqian'), FEST_ID('fest_newyear'), FEST_NEW),   // 關前祭在渡陰關
  zhenxi: FEST_12.concat(FEST_ID('fest_newyear'), FEST_NEW), cun: FEST_12.concat(FEST_ID('fest_xinzheng'), FEST_ID('fest_shenzhui')), none: [] };
const FEST_PLACE = { guandao: 'duyin', zhenxi: 'zhenxi', xibei: 'cun', zhangze: 'cun', xikou: 'none' };   // 地圖 → 照哪一份日子；沒列的（灰窯原、腐骨沼、地城）照灰窯
const festTown = () => FEST_PLACE[mapId()] || (MAPS[mapId()] && MAPS[mapId()].region && MAPS[mapId()].region !== 'xishan' ? 'none' : 'huiyao');   // 遠方大區的圖不過灰窯的節（各區自己的節登記在 fest_local.js 的 FLX）
const festName = (F) => (SHL_DATA.CAL_EVENTS.find(E => E.id === F.id) || F).name;
const DECO_OF = { rit_shanshen: 'fork', fest_newyear: 'ny', rit_guanqian: 'gq', fest_xinzheng: 'xz', fest_shenzhui: 'sz', fest_fangdeng: 'fd' };   // 其餘（十二神祭、窯神祭）都在廣場擺供桌

/* ---------- 物件（編號 136–150）與擺設 ---------- */
Object.assign(O, { FTABLE: 136, FLANTERN: 137, FSTALL: 138 });
ODEF[O.FTABLE] = { n: '供桌', b: true, s: false, l: 0, t: '' };
ODEF[O.FLANTERN] = { n: '燈籠', b: true, s: false, l: 0, t: '竹竿上掛著一盞紅燈籠。' };   // 光由 festSync 動態加進 LIGHTS
ODEF[O.FSTALL] = { n: '祭攤', b: true, s: false, l: 0, t: '' };
// [x, y, 物件, 樣子]；供桌樣子 0＝香案、1＝年夜飯。供桌擺在井東邊三格，不夾住井前的路（V2-UC）
const LANT = [[76, 24], [91, 24], [81, 22], [85, 22], [81, 26], [85, 26]].map(([x, y]) => [x, y, O.FLANTERN]);
const DECO = {
  plaza: [[87, 24, O.FTABLE, 0], [86, 27, O.FSTALL], ...LANT],
  ny: [[87, 24, O.FTABLE, 1], [86, 27, O.FSTALL], ...LANT, [79, 23, O.FLANTERN], [88, 23, O.FLANTERN]],
  fork: [[85, 54, O.FTABLE, 0]],
  gq: [[31, 33, O.FTABLE, 0], [29, 33, O.FLANTERN], [33, 33, O.FLANTERN], [31, 31, O.FLANTERN], [26, 35, O.FLANTERN], [35, 35, O.FLANTERN]]   // 渡陰關的關市廣場（map_guandao.js）
};
function buildFestSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.24)', x, y, w, 2); };
  const RED = ['#5e1c1c', '#8f2a26', '#b8392f', '#d9584a'];
  // 供桌：紅布垂到地上；0 香爐插三炷香、兩盤供果；1 年夜飯（一鍋熱菜、魚、酒壺）；2 村子的小供桌（矮木几，一爐香、一盤果）
  defObj(O.FTABLE, 16, 22, 3, 2, (g, v, f) => {
    shadow(g, 0, 19, 16);
    if (v === 2) {
      R(g, OUT, 2, 13, 12, 4); R(g, '#7d5231', 3, 14, 10, 2); R(g, '#a36f44', 3, 14, 10, 1); R(g, OUT, 3, 17, 2, 3); R(g, OUT, 11, 17, 2, 3); R(g, '#5a3a20', 3, 17, 1, 2); R(g, '#5a3a20', 11, 17, 1, 2);
      R(g, OUT, 4, 9, 4, 5); R(g, '#8a6a3a', 5, 10, 2, 3); R(g, '#c9a45a', 5, 10, 1, 3); R(g, '#c94a3a', 6, 5, 1, 5); R(g, f ? '#d9d2c8' : '#b9b2a8', 6 + f, 4, 1, 1);   // 一爐一炷香
      R(g, '#e6dfcf', 9, 12, 4, 1); R(g, '#e8a44a', 9, 10, 3, 2); R(g, '#d9584a', 10, 10, 2, 1);   // 一盤果
      return;
    }
    R(g, OUT, 0, 9, 16, 12); R(g, '#7d5231', 1, 10, 14, 2); R(g, '#a36f44', 1, 10, 14, 1);
    R(g, RED[1], 1, 12, 14, 8); R(g, RED[2], 1, 12, 5, 8); R(g, RED[0], 13, 12, 2, 8); R(g, '#d9b45a', 1, 13, 14, 1); R(g, '#d9b45a', 7, 15, 2, 3);
    if (v === 0) {
      R(g, OUT, 6, 5, 5, 5); R(g, '#8a6a3a', 7, 6, 3, 3); R(g, '#c9a45a', 7, 6, 1, 3);   // 香爐
      for (const x of [7, 8, 9]) R(g, '#c94a3a', x, 1, 1, 5);
      R(g, f ? '#d9d2c8' : '#b9b2a8', 7 + f, 0, 1, 1); R(g, '#f6b23c', 8, 1, 1, 1);
      for (const x of [1, 12]) { R(g, '#e6dfcf', x, 8, 4, 1); R(g, '#e8a44a', x, 6, 3, 2); R(g, '#d9584a', x + 1, 6, 2, 1); }   // 供果
    } else {
      R(g, OUT, 5, 4, 7, 6); R(g, '#3a3a48', 6, 5, 5, 4); R(g, '#d9773a', 6, 5, 5, 1); R(g, f ? '#efe8dc' : '#d9d2c8', 7 + f, 2, 1, 2);   // 一鍋熱菜
      R(g, '#e6dfcf', 1, 7, 4, 2); R(g, '#9fb4c4', 1, 7, 3, 1);   // 魚
      R(g, OUT, 12, 3, 3, 6); R(g, '#c9c2b0', 13, 4, 1, 5);       // 酒壺
    }
  });
  // 燈籠：竹竿頂上掛一盞紅燈籠，會晃
  defObj(O.FLANTERN, 16, 32, 1, 2, (g, v, f) => {
    shadow(g, 5, 29, 6); R(g, '#6b4424', 7, 4, 2, 27); R(g, '#a87446', 7, 4, 1, 27); R(g, '#6b4424', 5, 29, 6, 2);
    R(g, '#6b4424', 8, 3, 5, 1); const x = 9 + f;
    [1, 3, 4, 4, 4, 4, 3, 1].forEach((hw, i) => { R(g, OUT, x + 2 - hw - 1, 7 + i, hw * 2 + 3, 1); R(g, i < 2 || i > 5 ? RED[1] : RED[2], x + 2 - hw, 7 + i, hw * 2 + 1, 1); });   // 圓燈籠
    R(g, RED[3], x - 1, 9, 2, 3); R(g, f ? '#ffe08a' : '#f6c24a', x + 2, 9, 1, 4); R(g, '#d9b45a', x + 1, 6, 3, 1); R(g, '#d9b45a', x + 1, 15, 3, 1); R(g, '#d9b45a', x + 2, 16, 1, 2);
  });
  // 祭攤：紅黃相間的棚子，攤上擺著蒸籠與餅
  defObj(O.FSTALL, 16, 28, 1, 1, (g) => {
    shadow(g, 0, 25, 16); R(g, '#6b4424', 0, 8, 2, 18); R(g, '#6b4424', 14, 8, 2, 18);
    R(g, OUT, 0, 0, 16, 1); for (let i = 0; i < 4; i++) { R(g, i % 2 ? '#d9b45a' : RED[2], i * 4, 1, 4, 8); R(g, i % 2 ? '#a8842a' : RED[1], i * 4, 8, 4, 2); }
    R(g, '#a87446', 0, 16, 16, 10); R(g, '#c18d5e', 0, 16, 16, 2); R(g, '#84582f', 0, 21, 16, 1);
    R(g, OUT, 1, 11, 6, 5); R(g, '#c18d5e', 2, 12, 4, 3); R(g, '#e6dfcf', 2, 11, 4, 1);   // 蒸籠
    for (const x of [9, 12]) { R(g, '#e8c48a', x, 13, 3, 3); R(g, '#f6dcaa', x, 13, 2, 1); }
  });
  if (SEASON === 3) for (const id of [O.FTABLE, O.FLANTERN, O.FSTALL]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
// 地圖 → 擺設的地方；FEST_DECO[地方][樣（DECO_OF，沒列的是 plaza）] = [[x, y, 物件, 樣子]] 或 (入夜, 節) => [...]（fest2.js 補別的鎮、村子與新的節）
const DECO_AT = { wild: 'huiyao', guandao: 'duyin', zhenxi: 'zhenxi', xibei: 'xibei', zhangze: 'zhangze' };
const FEST_DECO = { huiyao: { plaza: DECO.plaza, ny: DECO.ny, fork: DECO.fork }, duyin: { gq: DECO.gq } };
const FEST_LIGHT = { [O.FLANTERN]: 2.6 };   // 會亮的擺設：燈光半徑
// 把今天的節慶擺設寫回地圖（地圖每次載入都重新生成，擺設跟著日期走）；每格畫面呼叫一次，沒變就不動
let FEST_KS = [], FEST_KEY = '';
function festSync() {
  if (!S) return;
  const at = DECO_AT[CUR_MAP], D = at && FEST_DECO[at], night = SHL_TIME.minOfDay(S.t) >= 1080;
  const L = D ? festsOf(S.t, FEST_PLACE[CUR_MAP] || 'huiyao') : [], key = L.map(f => f.F.id + f.s).join() + (night ? 'n' : '');
  if (key === FEST_KEY && FEST_KS.every(([k, o]) => OB[k] === o)) return;
  for (const [k, o] of FEST_KS) if (OB[k] === o) { OB[k] = 0; delete OVAR[k]; }
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].fest) LIGHTS.splice(i, 1);
  FEST_KS = []; FEST_KEY = key;
  for (const f of L) {
    let list = D[DECO_OF[f.F.id] || 'plaza']; if (typeof list === 'function') list = list(night, f);
    for (const [x, y, o, v] of list || []) {
      const k = K(x, y); if (OB[k]) continue;
      OB[k] = o; if (v !== undefined) OVAR[k] = v; FEST_KS.push([k, o]);
      if (FEST_LIGHT[o]) LIGHTS.push({ x, y, r: FEST_LIGHT[o], o, fest: 1 });
    }
  }
}

/* ---------- 日期 ---------- */
// t 這一個曆日有哪幾場節慶：[{ F, s 開始, e 結束, name }]；跨日的（歲除 冬 30 日 17:00 起 31 小時）兩天都算
function festsOf(t, town) {
  const T = SHL_DATA.TIME, d = SHL_TIME.dayOf(t), y = Math.floor((d - 1) / T.YEAR_DAYS), out = [];
  for (const yy of [y, y - 1]) if (yy >= 0) for (const F of FEST_IN[town || festTown()] || []) {   // 開局的春 1 日前面沒有歲除，元年也就不過新正
    if (F.id === 'fest_xinzheng' && !yy) continue;
    const s = (yy * T.YEAR_DAYS + F.season * T.SEASON_DAYS + F.dayOfSeason - 1) * 1440 + F.startMin, e = s + F.durationH * 60;
    if (d >= SHL_TIME.dayOf(s) && d <= SHL_TIME.dayOf(e - 1)) out.push({ F, s, e, name: festName(F) });
  }
  return out;
}
// 一場（現在正在過的優先，否則當天的第一場）：回傳 { F, s, e, name } 或 null
function festOf(t, town) { const L = festsOf(t, town); return L.find(f => t >= f.s && t < f.e) || L[0] || null; }
// 日期卡（panels.js）：節名、獸潮
function festLabel() { const L = festsOf(S.t); return L.map(f => `<b class="fest"${tipAt('fest')}>・${f.name}</b>`).join('') + (tideOn() ? `<b class="fest tide"${tipAt('tide')}>・獸潮</b>` : ''); };

/* ---------- 季節市價（舊版 season.js priceMult、tag） ---------- */
function priceCat(id) {
  const C = SD.CAT, cls = SHL_DATA.ITEM_CLASS[id];
  return Object.keys(C).find(c => (C[c].list && C[c].list.includes(id)) || (C[c].cls && C[c].cls.includes(cls))) || null;   // shortcut: 自煉成品（CAT.sk）不歸類，第二版沒有配方記號；糧價不再四季都是 1 時要補
}
// 買賣同乘（trade.js buyPrice、sellPrice）。每季第 26–30 日取本季與下季的平均，夾在 CLAMP；祭前線香、獸潮藥水另外照舊版再乘
function seasonMult(id, t) {
  t = t === undefined ? S.t : t; let m = 1; const c = priceCat(id);
  if (c) { const a = SD.REGION.default.PRICE[c], s = SHL_TIME.seasonOf(t); m = clamp(SHL_TIME.dayOfSeason(t) >= SD.BLEND_FROM ? (a[s] + a[(s + 1) % 4]) / 2 : a[s], SD.CLAMP[0], SD.CLAMP[1]); }
  if (id === 'incense' && incenseUp(t)) m *= FD.incense.mult;
  if (ITEMS[id] && ITEMS[id].t === 'potion' && tideOn()) m *= SHL_DATA.TIDE.potMult;
  return m;
}
// 十二神祭前 2 日到祭日，線香 ×1.5（season_fest.js）
function incenseUp(t) { for (let k = 0; k <= FD.incense.before; k++) if (festsOf(t + k * 1440, 'huiyao').some(f => f.F.id.startsWith('fest_12_'))) return true; return false; }
// 交易面板價錢旁的小字：季名＋貴／便宜（舊版 tag：只看當季，不看過渡）；祭前線香、獸潮藥水另標
function seasonTag(id) {
  const c = priceCat(id), s = SHL_TIME.seasonOf(S.t), m = c ? SD.REGION.default.PRICE[c][s] : 1, nm = SHL_DATA.SEASONS[s];
  const t = id === 'incense' && incenseUp(S.t) ? '祭前漲' : ITEMS[id] && ITEMS[id].t === 'potion' && tideOn() ? '獸潮漲' : m > 1 ? nm + '貴' : m < 1 ? nm + '便宜' : '';
  return t ? `<small class="ssn${m < 1 ? ' lo' : ''}">${t}</small>` : '';
}
// 換季那天的日誌（舊版 changeLine 的市價部分）
function seasonLine(s) {
  const P0 = SD.REGION.default.PRICE, N = { food: '糧', med: '藥', pelt: '皮', fuel: '柴', iron: '鐵', salt: '鹽' }, up = [], dn = [];
  for (const c in P0) { const prev = P0[c][(s + 3) % 4], m = P0[c][s]; if (m > prev) up.push(N[c] + '價'); else if (m < prev) dn.push(N[c] + '價'); }
  return `入${SHL_DATA.SEASONS[s]}了` + (up.length || dn.length ? '：' + [up.length ? up.join('、') + '漲了' : '', dn.length ? dn.join('、') + '回落了' : ''].filter(Boolean).join('，') + '。' : '。');
}

/* ---------- 季節貨架（舊版 stockAdd）：棉襖 ---------- */
{ const B = SHL_DATA.BASES.cotton;   // season_data.js 定的基底（不列舉，所以 items.js 沒轉到）
  ITEMS.cotton = { n: B.name, t: 'armor', v: B.val, w: B.wt, ic: B.ic, slot: B.slot, armor: B.armor, ac: B.ac, warm: B.warm };
  for (const r of SD.STOCK) for (const sh of r.bid) if (SHOPS[sh]) for (const [id, price] of r.rows) SHOPS[sh].stock.push([id, r.n || 1, price]); }
// restock（trade.js）：列在 STOCK 的貨只在 from–to 之間上架
function shelfOk(sh, id, t) {
  t = t === undefined ? S.t : t; const now = SHL_TIME.seasonOf(t) * 100 + SHL_TIME.dayOfSeason(t), k = (a) => a[0] * 100 + a[1];
  const rs = SD.STOCK.filter(r => r.bid.includes(sh) && r.rows.some(x => x[0] === id));
  return !rs.length || rs.some(r => now >= k(r.from) && now <= k(r.to));
}

/* ---------- 營業時段 × 季、節慶休市（舊版 season.js hours、closed） ---------- */
// 回傳休市的理由（trade.js isOpen 當作打烊）；沒休回 ''
const FEST_CLOSED = SD.CLOSED.slice();
function festShut(sh, t) {
  const B = SHL_DATA.BUILDINGS[sh]; if (!B) return '';
  const h = SHL_TIME.hoursOf(B), m = SHL_TIME.minOfDay(t), s = SHL_TIME.seasonOf(t), hrs = !!h && h[0] < h[1];
  if (hrs && SD.HOURS.some(r => r.season.includes(s) && r.types.includes(B.type) && m >= h[0] && m < r.open)) return 'winter';
  for (const f of festsOf(t, B.place === 'duyin' || B.place === 'zhenxi' ? B.place : 'huiyao'))   // 店照自己那個鎮的節；from／to：只休那一段（分鐘，fest2.js 神墜日白天）
    if (FEST_CLOSED.some(c => c.fest === f.F.id && (c.bid ? c.bid.includes(sh) : hrs && c.types.includes(B.type)) && (c.day || (c.from !== undefined ? t >= f.s && t < f.e && m >= c.from && m < c.to : t >= f.s && t < f.e)))) return f.name;
  return '';
}
// 休市時對話面板的那一句
function festShutLine(sh) { const why = festShut(sh, S.t); return why && why !== 'winter' ? fill(STR.shut, { name: SHOPS[sh].n, fest: why, time: fmtClock(nextOpen(sh)) }) : ''; }

/* ---------- 鎮民作息：節慶聚到廣場、街上的人 × 季（舊版 present） ---------- */
// game.js anchorOf 先問這裡：回傳 [時, x, y, 半徑] 或 null（照作息表）
const FEST_MEET = { zhenxi: [[54, 38, 3]], xibei: [[75, 60, 2], [30, 39, 2]], zhangze: [[59, 11, 2]] }, FEST_BH = 'zx_fg2';
function festAnchor(d) {
  if (d.map) {   // 別張圖的人不來灰窯的廣場過節：十二神祭、關前祭聚到自己那裡的供桌邊（渡陰關的關市廣場、鎮西城鐘鼓樓前、村口）
    const pl = FEST_PLACE[d.map], g = pl && festsOf(S.t, pl).find(f => S.t >= f.s && S.t < f.e && (f.F.id.startsWith('fest_12_') || f.F.id === 'rit_guanqian'));
    if (g && d.id === FEST_BH) return [0, 55, 37, 0];   // 白虎軍派一個衛兵來上香
    if (!g || d.guard || d.coach || (d.shop && isOpen(d.shop))) return null;
    if (d.map === 'guandao') return d.pos[0] < 37 ? [0, 31, 35, 3] : null;
    const m = (FEST_MEET[d.map] || []).filter(([x, y]) => Math.abs(x - d.pos[0]) + Math.abs(y - d.pos[1]) <= 40).sort((a, b) => Math.abs(a[0] - d.pos[0]) + Math.abs(a[1] - d.pos[1]) - Math.abs(b[0] - d.pos[0]) - Math.abs(b[1] - d.pos[1]))[0];
    return m ? [0, ...m] : null;
  }
  const f = festOf(S.t, 'huiyao');
  if (f && !DECO_OF[f.F.id] && S.t >= f.s && S.t < f.e && !d.guard && !d.fence && !d.inn && !(d.shop && isOpen(d.shop))) return [0, 83, 25, 4];   // 店照開的店主守店
  const R = f && f.F.id === SD.STREET_ALL.fest ? null : SD.STREET[d.id];   // 歲除夜全部在街上
  const ph = SHL_TIME.phaseOf(S.t), s = SHL_TIME.seasonOf(S.t);
  if (R && R.away.some(a => a.phase.includes(ph) && (!a.season || a.season.includes(s)))) return [0, ...(d.bed || d.pos), 0];   // shortcut: 老礦工下礦改成回家待著，赤石廢礦開放下礦時再改去礦口
  return null;
}

/* ---------- 獸潮（舊版 worldTick：首次第 3–4 日、間隔 5–7 日 × 季節倍率、為期 2 日） ---------- */
const TIDE_GAP_X = 2;   // 第 37 批 7M：舊版每 5–7 天一次（兩年 91 次、61 次破城，訊息列三成是獸潮），間隔加倍成 10–14 天
const tideOn = (d) => { const w = S && S.tide; d = d === undefined ? day() : d; return !!(w && w.end && d >= w.start && d <= w.end); };
// beast.js lairCap：獸潮期間每個野獸窩多一隻（當季沒有的獸不出來：冬天的獸潮沒有山豬，SPEC-SEASON 6.2）
const tideAdd = (l) => tideOn() && FOE[l.m].beast && onWild() ? 1 : 0;   // 獸潮只在灰窯原
function tideDawn(d, say) {
  const T = SHL_DATA.TIDE, w = S.tide || (S.tide = { next: d + ri(1, 2), start: 0, end: 0 });   // 開局第 2 天清晨排第一次：第 3–4 日
  if (w.end && d > w.end) {
    const g = ri(T.gap[0], T.gap[1]) * TIDE_GAP_X, gm = SD.REGION.default.TIDE_GAP[SHL_TIME.seasonOf(S.t)];
    w.end = 0; w.next = d + (gm === 1 ? g : Math.max(3, Math.round(g * gm)));
    if (say) log(STR.tideEnd, 'good');
  }
  if (!w.end && d >= w.next) { w.start = d; w.end = d + T.days - 1; if (say) log(fill(STR.tideStart, { n: T.days }), 'bad'); }
  else if (!w.end && d === w.next - 1 && say) log(STR.tideWarn, 'bad');
}

/* ---------- 換日（game.js dawn 在 beastDawn 之前呼叫；不在灰窯原時錯過的由 outBack 補跑） ---------- */
function festDawn() {
  const d = day(), say = !P._away;
  tideDawn(d, say && regionOf(mapId()) === 'xishan');   // 第 37 批 7M：獸潮只在灰窯原，人在別的大區不報
  if (!say) return;
  const td = SHL_TIME.dayOfSeason(S.t), s = SHL_TIME.seasonOf(S.t);
  if (td === 1) log(seasonLine(s), 'sys');
  const pl = festTown(), today = festsOf(S.t).filter(f => SHL_TIME.dayOf(f.s) === d);
  for (const f of today) log(fill(STR.today[f.F.id.startsWith('fest_12_') ? (pl === 'cun' ? 'fest_12_cun' : 'fest_12') : f.F.id], { name: f.name, where: STR.where[pl] || '' }), 'good');
  if (!today.length) for (const f of festsOf(S.t + 1440).filter(f => SHL_TIME.dayOf(f.s) === d + 1)) log(fill(STR.eve, { name: f.name }), 'sys');
  if (s === 3 && td === 28) log(SHL_DATA.SEASON_STR.nyWarn, 'bad');
}

/* ---------- 鎮民閒話（game.js talkLine）：節慶前一天、當天，獸潮前一天與期間 ---------- */
function festTalk() {
  if (rnd() > .5) return null;
  const w = S.tide;
  if (tideOn()) return pick(STR.talk.tide);
  if (w && !w.end && w.next === day() + 1) return pick(STR.talk.tideEve);
  const f = festOf(S.t), f1 = festOf(S.t + 1440);
  if (f) return fill(pick(STR.talk[f.F.id] || STR.talk.fest_12), { name: f.name });   // 神墜日的閒話有幾句記進見聞錄（fest2.js）
  if (f1) return fill(pick(STR.talk.eve.concat(STR.talk['eve_' + f1.F.id] || [])), { name: f1.name });
  return null;
}

/* ---------- 節慶可以做的事（舊版 dyn_events.js 的窯神祭、十二神祭；season_fest.js 的山神祭、歲除） ---------- */
const festSt = () => S.fest || (S.fest = { did: {}, stall: null });
const didToday = (k) => festSt().did[k] === day();
const markDid = (k) => { festSt().did[k] = day(); };
function lightGood() { lawDeed('alms', true); favorAdd(SHL_DATA.FAVOR.DEED.alms, 'alms'); }   // 輕善（同 game.js alms）
// 一個選項：[標題, 動作]；做過、缺東西時動作改成說明
function festOpt(k, label, need, run) {
  if (didToday(k)) return [label + '（今天做過了）', () => log('今天已經做過了。')];
  if (need) return [label + '（' + need + '）', () => log(need + '。', 'bad')];
  return [label, () => { if (run() !== false) markDid(k); UI.refresh(); }];
}
const incenseNeed = (n) => countItem('incense') < n ? `身上的線香不夠 ${n} 炷` : '';
// 節慶裡幫忙記在行會帳上（V2-KD，舊版 season_fest.js：窯神祭供奉／幫忙 窯幫 +1、十二神祭幫忙 十二神社 +2、山神祭說故事 山獵盟 +1）；
// 還沒入會的記在 P.gpend，入會那天算進去（forbid.js 包 guildJoin）。十二神社第二版不是行會，只記帳
function festRep(f, n) {
  const G = typeof GUILD !== 'undefined' && GUILD[f], name = G ? G.n : '十二神社';
  if (G && guildRank(f) >= 0) { gd(f).rep += n; log(`${name}聲望 +${n}。`, 'good'); return; }
  const q = P.gpend || (P.gpend = {}); q[f] = (q[f] || 0) + n; log(`${name}的人記下了你幫的忙（入會後聲望 +${n}）。`);
}
// 冬天 60 歲以上的鎮民病故 ×1.3（舊版 SHL_SEASON.npcDeathMul；npcs.js npcDawn 叫）
const festWinter = (age) => { const N = SHL_DATA.SEASON.NPC_DEATH; return N && age >= N.minAge ? N.mult[SHL_TIME.seasonOf(S.t)] : 1; };
const FEST_NOTABLE = ['fest_xinzheng', 'fest_shenzhui', 'fest_fangdeng'];   // 這幾個節沒有供桌
// 供桌的說明用哪一段（STR.tableText）：照節與地方
function festTableKey(id) {
  const at = DECO_AT[CUR_MAP], k = DECO_OF[id];
  return k === 'fork' || k === 'gq' || k === 'ny' ? k : at === 'xibei' || at === 'zhangze' ? 'cun' : at === 'zhenxi' ? 'zx' : 'plaza';
}
function festTable() {
  const f = festsOf(S.t).find(f => !FEST_NOTABLE.includes(f.F.id)); if (!f) return;
  const id = f.F.id, T = STR.act, o = [], key = festTableKey(id);
  if (id.startsWith('fest_12_')) {
    o.push(festOpt('f12_offer', T.offer, incenseNeed(1), () => { takeItems('incense', 1); passTime(30, { safe: 1 }); lightGood(); log(T.offered, 'good'); }));
    if (key !== 'cun') o.push(festOpt('f12_help', T.help, incenseNeed(2), () => {
      takeItems('incense', 2); passTime(120, { safe: 1, fat: 4 }); if (S.over) return false; lightGood();
      const [k, n] = FD.leftover[SHL_TIME.seasonOf(S.t)]; addItem(k, n);
      log(T.helped + fill(SHL_DATA.SEASON_STR.leftover, { item: ITEMS[k].n, n }), 'good'); festRep('shisi', 2);
    }));
    o.push(festOpt('f12_steal', T.steal, '', () => { addItem('fs_cake', 2); crime('holy', { value: 2 }); log(T.stole, 'crime'); }));   // 暗路：人都在看熱鬧，順手摸供品（看見的人照褻瀆奉獻箱算）
  } else if (id === 'rit_kiln') {
    o.push(festOpt('kiln_offer', T.offer, incenseNeed(1), () => { takeItems('incense', 1); passTime(30, { safe: 1 }); lightGood(); log(T.kilnOffered, 'good'); festRep('yaobang', 1); }));
    o.push(festOpt('kiln_help', T.kilnHelp, '', () => { passTime(120, { safe: 1, fat: 4 }); if (S.over) return false; lightGood(); log(T.kilnHelped, 'good'); festRep('yaobang', 1); }));
  } else if (id === 'rit_shanshen') {
    const C = FD.shanshen, it = C.offer.find(([k, n]) => countItem(k) >= n), Z = SHL_DATA.SEASON_STR.rit_shanshen;
    o.push(festOpt('ss_offer', Z.offer[0] + '・' + Z.offer[1], it ? '' : Z.none, () => {
      takeItems(it[0], it[1]); passTime(30, { safe: 1 }); lightGood(); C.gift.forEach(([k, n]) => addItem(k, n));
      log(fill(Z.offered, { item: ITEMS[it[0]].n }), 'good');
    }));
    o.push(festOpt('ss_tell', Z.tell[0] + '・' + Z.tell[1], '', () => { passTime(60, { safe: 1 }); if (S.over) return false; log(fill(Z.told, { rumor: tideRumor() }), 'good'); festRep('shanlie', 1); }));
  } else if (id === 'rit_guanqian') {   // 舊版 season_fest.js：收軍牌（每枚撫恤 15 兩、一天 3 枚）、守夜 4 小時（破曉聲望 +1、侵蝕 +1）
    const C = FD.guanqian, Z = SHL_DATA.SEASON_STR.rit_guanqian, st = festSt(), g = st.gq && st.gq.d === day() ? st.gq : (st.gq = { d: day(), n: 0 }), left = C.perDay - g.n, have = countItem('dogtag');
    o.push([`${Z.give[0]}・${!left ? Z.full : have ? fill(Z.give[1], { pay: C.pay, left }) : Z.none}`, () => {
      if (!left || !have) return log(!left ? Z.full + '。' : Z.none + '。', 'bad');
      const n = Math.min(left, have); takeItems('dogtag', n); g.n += n; P.gold += n * C.pay;
      for (let i = 0; i < n; i++) lawDeed('return_dogtag', true);
      const t = fill(Z.gave, { n, silver: n * C.pay }); log(t, 'good'); const e = S.ents.find(x => x.def === 'np_ding' && !x.dead); if (e) say(e, '……又少一個沒人認的。'); UI.refresh();
    }]);
    o.push(festOpt('gq_watch', Z.watch[0] + '・' + Z.watch[1], '', () => {
      actRing(C.watchH * 60, '守夜', () => {
        passTime(C.watchH * 60, { safe: 1 }); if (S.over) return;
        markDid('gq_watch'); if (typeof facRep === 'function') facRep('dawn', C.rep, '關前祭守夜'); if (typeof corruptAdd === 'function') corruptAdd(C.corrupt, '關前守夜');
        log(fill(Z.watched, { rumor: tideRumor() }), 'good'); UI.refresh();
      });
      return false;   // 跑完才算守過（中途放棄可以再守）
    }));
  } else if (id === 'fest_newyear') {
    const C = FD.newyear, Z = SHL_DATA.SEASON_STR.fest_newyear, eve = S.t >= f.s && SHL_TIME.dayOf(S.t) === SHL_TIME.dayOf(f.s);
    o.push(festOpt('ny_feast', fill(Z.feast[0] + '・' + Z.feast[1], { cost: C.feast, food: C.food, h: C.warmH }), S.t < f.s ? STR.notYet : P.gold < C.feast ? '銀兩不足' : '', () => {
      P.gold -= C.feast; P.sat = Math.min(100, P.sat + C.food); P.fWarm = S.t + C.warmH * 60; log(Z.fed, 'good');
    }));
    o.push(festOpt('ny_watch', Z.watch[0] + '・' + Z.watch[1], eve ? '' : S.t < f.s ? STR.notYet : Z.late, () => {
      passTime(1440 - SHL_TIME.minOfDay(S.t), { safe: 1, fat: 0 }); if (S.over) return false;
      favorAdd(C.P, '守歲'); log(Z.watched, 'good');
    }));
    const al = festSt().alms && festSt().alms.d === day() ? festSt().alms : (festSt().alms = { d: day(), n: 0 });   // 施捨：一晚最多 almsMax 次（舊版歲除）
    o.push([fill(Z.alms[0] + '・' + Z.alms[1], { cost: C.alms }) + (al.n >= C.almsMax ? '（' + Z.almsFull + '）' : ''), () => {
      if (al.n >= C.almsMax) return log(Z.almsFull + '。'); if (S.t < f.s) return log(STR.notYet + '。'); if (P.gold < C.alms) return log('銀兩不足。', 'bad');
      P.gold -= C.alms; al.n++; lightGood(); log(fill(Z.almsDone, { who: pick(STR.alms) }), 'good'); UI.refresh();
    }]);
    const gb = festSt().gb && festSt().gb.d === day() ? festSt().gb : (festSt().gb = { d: day(), n: 0 });   // 暗路：守歲的人擲骰，小賭三把
    o.push([`${T.dice}${gb.n >= 3 ? '（今晚賭夠了）' : ''}`, () => {
      if (gb.n >= 3) return log('莊家把骰盅收了：「留點過年。」'); if (S.t < f.s) return log(STR.notYet + '。'); if (P.gold < 5) return log('銀兩不足。', 'bad');
      gb.n++; const win = rnd() < .45; P.gold += win ? 5 : -5; log(win ? '骰子停在豹子上，你收了五兩。' : '三顆骰子一個么，五兩進了莊家的口袋。', win ? 'good' : 'bad'); UI.refresh();
    }]);
  }
  UI.choice(ODEF[O.FTABLE].n, fill(STR.tableText[key], { name: f.name, inn: STR.inn[DECO_AT[CUR_MAP]] || '客棧' }), o.concat([['離開']]));
}
// 報山：祠婆說哪一窩獸多、下一次獸潮還有幾天
function tideRumor() {
  const w = S.tide, L = MAPS.wild.lairs, i = L.reduce((b, l, j) => (lairCap(l) > lairCap(L[b]) ? j : b), 0);
  return fill(tideOn() ? STR.rumorNow : STR.rumor, { where: L[i].label, n: w && !w.end ? Math.max(1, w.next - day()) : '—' });
}
// 祭攤：節令吃食，每樣每天 3 份，照行情九折（舊版祭市 sellMult 0.9）
function festStall() {
  const L = festsOf(S.t), f = L.find(f => S.t >= f.s && S.t < f.e) || L[0]; if (!f) return;
  const st = festSt(), list = [...new Set([].concat(...L.map(f => STALL_GOODS[f.F.id] || STALL_GOODS.fest_12)))];   // 同一天兩個節（春 1 日歲除接新正）：兩攤的貨都擺
  if (!st.stall || st.stall.d !== day()) st.stall = { d: day(), n: {} };
  const price = (id) => Math.max(1, Math.round(ITEMS[id].v * 0.9));
  UI.choice(ODEF[O.FSTALL].n, fill(STR.stallText, { name: f.name }), list.map(id => {
    const left = st.stall.n[id] === undefined ? 3 : st.stall.n[id];
    return [`${ITEMS[id].n}（${price(id)} 兩・剩 ${left} 份）`, () => {
      if (left <= 0) return log('這一樣今天賣完了。');
      if (P.gold < price(id)) return log('銀兩不足。', 'bad');
      P.gold -= price(id); st.stall.n[id] = left - 1; addItem(id, 1); log(`你在祭攤買了一份${ITEMS[id].n}。`); UI.refresh();
    }];
  }).concat([['離開']]));
}
// 每個節至少一樣只有這天買得到的（fest2.js 的節令物品：祭糕、年糕、紅封、素燭；河燈在放燈處買）
const STALL_GOODS = { fest_12: ['fs_cake', 'bread', 'tea'], rit_kiln: ['bread', 'tea', 'soup_qh'], fest_newyear: ['fs_niangao', 'ration', 'soup_qh'], fest_xinzheng: ['fs_hongbao', 'fs_niangao', 'tea'], fest_shenzhui: ['fs_candle', 'tea'] };
// game.js interactObj 先問這裡
function festObj(x, y, o) {
  if (o === O.FTABLE) { festTable(); return true; }
  if (o === O.FSTALL) { festStall(); return true; }
  return false;
}
// 年夜飯的暖身：寒意每小時少 1（clime.js warmPts，舊版食物增益 f_warm）
const festWarm = () => (P.fWarm > S.t ? FD.newyear.warm : 0);

/* ---------- 文字 ---------- */
const STR = {
  shut: '{name}逢{fest}休市，{time} 再開門。',
  eve: '鎮上的人在張羅明天的{name}。',
  notYet: '還沒開席',
  today: {
    fest_12: '今天是{name}。{where}擺了供桌和祭攤，掛起了燈籠。', fest_12_cun: '今天是{name}。村口擺了一張小供桌，村裡的人輪著去上香。',
    rit_kiln: '今天是窯神祭。石記鐵鋪封爐休市一天，廣場上擺了供桌。',
    rit_shanshen: '今天是山神祭。野徑岔口的路牌邊擺了一張供桌，收山神的供品。',
    fest_newyear: '今天是歲除。入夜後客棧在廣場擺流水席，各家店鋪從傍晚起休市兩天。',
    fest_xinzheng: '今天是新正。店家休市到明天；街上的人互相拜年，鎮衙發一次賑米。',
    fest_shenzhui: '今天是神墜日，十二神墜落的那一天。白天不開市、不奏樂、不動刀兵；入夜家家門口點一盞燈。',
    fest_fangdeng: '今天是放燈夜。入夜後河邊放水燈，替死去的人照一條回家的路。',
    rit_guanqian: '今天是關前祭。傍晚起關市廣場擺供桌、點燈，丁老七收還遠征軍的軍牌，夜裡有人守關。'
  },
  tideWarn: '山裡的獸群躁動不安，鎮上的人說明天怕有獸潮。',
  tideStart: '獸潮來了！為期 {n} 天：野外的獸變多，藥水漲價。',
  tideEnd: '獸潮退了，山裡安靜下來。',
  rumor: '這陣子{where}那一帶的爪印最多。照往年看，下一回獸潮大概還有 {n} 天。',
  rumorNow: '獸潮正凶，{where}那一帶的獸最多，沒事別往那裡去。',
  stallText: '{name}的祭攤，賣些節令吃食。',
  where: { huiyao: '水井廣場', duyin: '關市廣場', zhenxi: '鐘鼓樓前', cun: '村口' }, inn: { huiyao: '老窯客棧', duyin: '關裡的客棧', zhenxi: '西城客棧' },
  alms: ['街邊的乞兒', '守歲的老漢', '討飯的婦人'],
  tableText: { plaza: '{name}的供桌。香爐裡插著香，祭社的人在一旁張羅。', ny: '{inn}擺出來的流水席，熱菜一鍋接一鍋端上來。',
    zx: '{name}的供桌，擺在鐘鼓樓前。白虎營派了一個衛兵來上香，甲冑擦得發亮。', cun: '{name}的小供桌，一爐香、一盤果。村裡人不多，香倒是沒斷過。', fork: '路牌邊的供桌，山神祭的祠婆守在一旁。',
    gq: '關前祭的供桌，桌上一隻木匣收軍牌。守關老卒丁老七守在一旁，關外的東西已經開始叫了。' },
  act: {
    offer: '上供・線香 ×1・半個時辰', offered: '你在供桌前上了一炷香。',
    help: '協助祭禮・線香 ×2・2 小時', helped: '你幫著祭社把祭禮辦完了。',
    kilnHelp: '幫廟祝打點・2 小時', steal: '順手摸走供品（暗）', stole: '你趁人都擠著看熱鬧，把兩塊祭糕揣進懷裡。', dice: '跟守歲的人擲骰（暗）・5 兩一把', kilnOffered: '你在供桌前上了一炷香，窯神保佑窯火不熄。', kilnHelped: '你幫廟祝把祭品擺好、把香灰清了。'
  },
  talk: {
    eve: ['明天就是{name}了，記得備幾炷香。', '聽說明天{name}，廣場上要熱鬧了。', '明天{name}，我家那口子一早就去幫忙。'],
    eve_rit_kiln: ['明天窯神祭，石記鐵鋪要封爐，要修傢伙今天趕緊。'],
    eve_fest_newyear: ['明天歲除，傍晚起店家都要休市，糧和柴先備好。'],
    eve_rit_shanshen: ['明天山神祭，岔口那邊會擺供桌，生肉、線香都收。'],
    fest_12: ['{name}，上炷香求個平安吧。', '祭社今天忙不過來，去搭把手還分得到祭餘。'],
    rit_kiln: ['窯神祭，窯火要旺一整年。', '今天鐵鋪封爐，石師傅也來上香了。'],
    rit_shanshen: ['山神祭，岔口的供桌收生肉和線香。'],
    fest_newyear: ['歲除了，今晚廣場上有流水席。', '守歲守到子時，來年才順。'],
    rit_guanqian: ['關前祭，撿到軍牌的拿去給丁老七，每一塊都是一條沒回來的命。', '今晚有人守關，關外的東西叫得特別兇。'],
    fest_xinzheng: ['新年好！今年討個好彩頭。', '店都還關著，明天才開市。', '鎮衙門口在發賑米，去晚了就沒了。'],
    fest_shenzhui: ['……今天別大聲說話。', '十二神是這一天掉下來的。我爺爺說那天天上裂開一道口子，紅的。', '天裂那一年，河水紅了七天，接著下了七天的血雨。',
      '老人說神墜的時候沒有聲音，是後來才轟的一下。'],
    fest_fangdeng: ['今晚放燈，替走了的人照條路。', '河燈別放太近岸，會卡在蘆葦裡，人就找不著路了。'],
    eve_fest_shenzhui: ['明天神墜日，別動刀兵，在鎮上動手罪加一等。'], eve_fest_fangdeng: ['明晚放燈，河燈先買好。'],
    eve_rit_guanqian: ['明天關前祭，誰手上有軍牌，記得拿去關樓下。'],
    tideEve: ['山裡的鳥全飛起來了，怕是明天有獸潮。', '昨夜狼嚎了一整晚，明天別往獸徑去。'],
    tide: ['獸潮還沒退，出鎮小心。', '這兩天藥水貴得嚇人，都是獸潮鬧的。', '野外的狼多了好幾隻，沒事別出南門。']
  }
};
