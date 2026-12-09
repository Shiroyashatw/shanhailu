'use strict';
/* V2-Z 歲時：季節市價、季節貨架（棉襖）、店的季節營業與節慶休市、節慶（日期、廣場擺設、鎮民聚集、可做的事）、獸潮、鎮民作息的季節差。
 * 資料一律讀舊版 js/season_data.js 的 D.SEASON（倍率、營業時段、休市、街上的人、季節貨架、節慶日期與 FEST_DO）與 data.js 的 TIDE；
 * 規則照舊版 js/season.js（priceMult、hours、closed、present、stockAdd）、js/season_fest.js、js/dyn_events.js 的曆法段、js/game.js worldTick 的獸潮重寫精簡版。
 * 節慶分鎮：灰窯鎮過十二神祭四場、窯神祭、山神祭（野徑岔口）、歲除；渡陰關過關前祭（V2-DA，關市廣場擺供桌與燈，收軍牌、守夜）。
 * shortcut: 舊版歲除兩鎮都過，第二版渡陰關先不過歲除；要做時把 fest_newyear 加進 FEST_IN.duyin、DECO 補一份
 * 節慶由日期推得（不存檔）；存檔只有 S.tide（獸潮）與 S.fest（今天做過的事、祭攤的存貨）。不在灰窯原時錯過的換日由 maps.js outBack 補跑 dawn → festDawn。 */
const SD = SHL_DATA.SEASON, FD = SD.FEST_DO;
const FEST_IN = { huiyao: SD.FEST.filter(F => F.id !== 'rit_guanqian'), duyin: SD.FEST.filter(F => F.id === 'rit_guanqian') };   // 關前祭在渡陰關
const festTown = () => (townHere() || MAPS.wild.town).id;   // 沒有鎮的圖（腐骨沼、地城）照灰窯的日子
const festName = (F) => (SHL_DATA.CAL_EVENTS.find(E => E.id === F.id) || F).name;
const DECO_OF = { rit_shanshen: 'fork', fest_newyear: 'ny', rit_guanqian: 'gq' };   // 其餘都在水井廣場擺供桌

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
  // 供桌：紅布垂到地上；0 香爐插三炷香、兩盤供果；1 年夜飯（一鍋熱菜、魚、酒壺）
  defObj(O.FTABLE, 16, 22, 2, 2, (g, v, f) => {
    shadow(g, 0, 19, 16);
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
// 把今天的節慶擺設寫回地圖（地圖每次載入都重新生成，擺設跟著日期走）；每格畫面呼叫一次，沒變就不動
let FEST_KS = [], FEST_KEY = '';
function festSync() {
  if (!S) return;
  const town = CUR_MAP === 'wild' ? 'huiyao' : CUR_MAP === 'guandao' ? 'duyin' : null, f = town && festOf(S.t, town), key = f ? f.F.id + f.s : '';
  if (key === FEST_KEY && FEST_KS.every(([k, o]) => OB[k] === o)) return;
  for (const [k, o] of FEST_KS) if (OB[k] === o) { OB[k] = 0; delete OVAR[k]; }
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].fest) LIGHTS.splice(i, 1);
  FEST_KS = []; FEST_KEY = key; if (!f) return;
  for (const [x, y, o, v] of DECO[DECO_OF[f.F.id] || 'plaza']) {
    const k = K(x, y); if (OB[k]) continue;
    OB[k] = o; if (v !== undefined) OVAR[k] = v; FEST_KS.push([k, o]);
    if (o === O.FLANTERN) LIGHTS.push({ x, y, r: 2.6, o, fest: 1 });
  }
}

/* ---------- 日期 ---------- */
// t 這一個曆日有哪一場節慶：回傳 { F, s 開始, e 結束, name }；跨日的（歲除 冬 30 日 17:00 起 31 小時）兩天都算
function festOf(t, town) {
  const T = SHL_DATA.TIME, d = SHL_TIME.dayOf(t), y = Math.floor((d - 1) / T.YEAR_DAYS);
  for (const yy of [y, y - 1]) if (yy >= 0) for (const F of FEST_IN[town || festTown()] || []) {   // 開局的春 1 日前面沒有歲除
    const s = (yy * T.YEAR_DAYS + F.season * T.SEASON_DAYS + F.dayOfSeason - 1) * 1440 + F.startMin, e = s + F.durationH * 60;
    if (d >= SHL_TIME.dayOf(s) && d <= SHL_TIME.dayOf(e - 1)) return { F, s, e, name: festName(F) };
  }
  return null;
}
// 日期卡（panels.js）：節名、獸潮
const festLabel = () => { const f = festOf(S.t); return (f ? `<b class="fest"${tipAt('fest')}>・${f.name}</b>` : '') + (tideOn() ? `<b class="fest tide"${tipAt('tide')}>・獸潮</b>` : ''); };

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
function incenseUp(t) { for (let k = 0; k <= FD.incense.before; k++) { const f = festOf(t + k * 1440, 'huiyao'); if (f && f.F.id.startsWith('fest_12_')) return true; } return false; }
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
function festShut(sh, t) {
  const B = SHL_DATA.BUILDINGS[sh]; if (!B) return '';
  const h = SHL_TIME.hoursOf(B), m = SHL_TIME.minOfDay(t), s = SHL_TIME.seasonOf(t), hrs = !!h && h[0] < h[1];
  if (hrs && SD.HOURS.some(r => r.season.includes(s) && r.types.includes(B.type) && m >= h[0] && m < r.open)) return 'winter';
  const f = festOf(t, B.place === 'duyin' ? 'duyin' : 'huiyao'); if (!f) return '';   // 店照自己那個鎮的節
  return SD.CLOSED.some(c => c.fest === f.F.id && (c.bid ? c.bid.includes(sh) : hrs && c.types.includes(B.type)) && (c.day || (t >= f.s && t < f.e))) ? f.name : '';
}
// 休市時對話面板的那一句
function festShutLine(sh) { const why = festShut(sh, S.t); return why && why !== 'winter' ? fill(STR.shut, { name: SHOPS[sh].n, fest: why, time: fmtClock(nextOpen(sh)) }) : ''; }

/* ---------- 鎮民作息：節慶聚到廣場、街上的人 × 季（舊版 present） ---------- */
// game.js anchorOf 先問這裡：回傳 [時, x, y, 半徑] 或 null（照作息表）
function festAnchor(d) {
  if (d.map) {   // 別張圖的人不來灰窯的廣場過節；渡陰關的人關前祭聚到關市廣場的供桌邊
    const g = d.map === 'guandao' && festOf(S.t, 'duyin');
    return g && S.t >= g.s && S.t < g.e && !d.guard && !d.coach && !(d.shop && isOpen(d.shop)) && d.pos[0] < 37 ? [0, 31, 35, 3] : null;
  }
  const f = festOf(S.t);
  if (f && !DECO_OF[f.F.id] && S.t >= f.s && S.t < f.e && !d.guard && !d.fence && !d.inn && !(d.shop && isOpen(d.shop))) return [0, 83, 25, 4];   // 店照開的店主守店
  const R = f && f.F.id === SD.STREET_ALL.fest ? null : SD.STREET[d.id];   // 歲除夜全部在街上
  const ph = SHL_TIME.phaseOf(S.t), s = SHL_TIME.seasonOf(S.t);
  if (R && R.away.some(a => a.phase.includes(ph) && (!a.season || a.season.includes(s)))) return [0, ...(d.bed || d.pos), 0];   // shortcut: 老礦工下礦改成回家待著，赤石廢礦開放下礦時再改去礦口
  return null;
}

/* ---------- 獸潮（舊版 worldTick：首次第 3–4 日、間隔 5–7 日 × 季節倍率、為期 2 日） ---------- */
const tideOn = (d) => { const w = S && S.tide; d = d === undefined ? day() : d; return !!(w && w.end && d >= w.start && d <= w.end); };
// beast.js lairCap：獸潮期間每個野獸窩多一隻（當季沒有的獸不出來：冬天的獸潮沒有山豬，SPEC-SEASON 6.2）
const tideAdd = (l) => tideOn() && FOE[l.m].beast && onWild() ? 1 : 0;   // 獸潮只在灰窯原
function tideDawn(d, say) {
  const T = SHL_DATA.TIDE, w = S.tide || (S.tide = { next: d + ri(1, 2), start: 0, end: 0 });   // 開局第 2 天清晨排第一次：第 3–4 日
  if (w.end && d > w.end) {
    const g = ri(T.gap[0], T.gap[1]), gm = SD.REGION.default.TIDE_GAP[SHL_TIME.seasonOf(S.t)];
    w.end = 0; w.next = d + (gm === 1 ? g : Math.max(3, Math.round(g * gm)));
    if (say) log(STR.tideEnd, 'good');
  }
  if (!w.end && d >= w.next) { w.start = d; w.end = d + T.days - 1; if (say) log(fill(STR.tideStart, { n: T.days }), 'bad'); }
  else if (!w.end && d === w.next - 1 && say) log(STR.tideWarn, 'bad');
}

/* ---------- 換日（game.js dawn 在 beastDawn 之前呼叫；不在灰窯原時錯過的由 outBack 補跑） ---------- */
function festDawn() {
  const d = day(), say = !P._away;
  tideDawn(d, say);
  if (!say) return;
  const td = SHL_TIME.dayOfSeason(S.t), s = SHL_TIME.seasonOf(S.t);
  if (td === 1) log(seasonLine(s), 'sys');
  const f = festOf(S.t), f1 = festOf(S.t + 1440);
  if (f && SHL_TIME.dayOf(f.s) === d) log(fill(STR.today[f.F.id.startsWith('fest_12_') ? 'fest_12' : f.F.id], { name: f.name }), 'good');
  else if (f1 && !f) log(fill(STR.eve, { name: f1.name }), 'sys');
  if (s === 3 && td === 28) log(SHL_DATA.SEASON_STR.nyWarn, 'bad');
}

/* ---------- 鎮民閒話（game.js talkLine）：節慶前一天、當天，獸潮前一天與期間 ---------- */
function festTalk() {
  if (rnd() > .5) return null;
  const w = S.tide;
  if (tideOn()) return pick(STR.talk.tide);
  if (w && !w.end && w.next === day() + 1) return pick(STR.talk.tideEve);
  const f = festOf(S.t), f1 = festOf(S.t + 1440);
  if (f) return fill(pick(STR.talk[f.F.id] || STR.talk.fest_12), { name: f.name });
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
function festTable() {
  const f = festOf(S.t); if (!f) return;
  const id = f.F.id, T = STR.act, o = [];
  if (id.startsWith('fest_12_')) {
    o.push(festOpt('f12_offer', T.offer, incenseNeed(1), () => { takeItems('incense', 1); passTime(30, { safe: 1 }); lightGood(); log(T.offered, 'good'); }));
    o.push(festOpt('f12_help', T.help, incenseNeed(2), () => {
      takeItems('incense', 2); passTime(120, { safe: 1, fat: 4 }); if (S.over) return false; lightGood();
      const [k, n] = FD.leftover[SHL_TIME.seasonOf(S.t)]; addItem(k, n);
      log(T.helped + fill(SHL_DATA.SEASON_STR.leftover, { item: ITEMS[k].n, n }), 'good'); festRep('shisi', 2);
    }));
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
  }
  UI.choice(ODEF[O.FTABLE].n, fill(STR.tableText[DECO_OF[id] === 'fork' || DECO_OF[id] === 'gq' ? DECO_OF[id] : id === 'fest_newyear' ? 'ny' : 'plaza'], { name: f.name }), o.concat([['離開']]));
}
// 報山：祠婆說哪一窩獸多、下一次獸潮還有幾天
function tideRumor() {
  const w = S.tide, L = MAPS.wild.lairs, i = L.reduce((b, l, j) => (lairCap(l) > lairCap(L[b]) ? j : b), 0);
  return fill(tideOn() ? STR.rumorNow : STR.rumor, { where: L[i].label, n: w && !w.end ? Math.max(1, w.next - day()) : '—' });
}
// 祭攤：節令吃食，每樣每天 3 份，照行情九折（舊版祭市 sellMult 0.9）
function festStall() {
  const f = festOf(S.t); if (!f) return;
  const st = festSt(), list = STALL_GOODS[f.F.id] || STALL_GOODS.fest_12;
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
const STALL_GOODS = { fest_12: ['bread', 'tea', 'ration'], rit_kiln: ['bread', 'tea', 'soup_qh'], fest_newyear: ['ration', 'soup_qh', 'tea'] };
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
    fest_12: '今天是{name}。水井廣場擺了供桌和祭攤，掛起了燈籠。',
    rit_kiln: '今天是窯神祭。石記鐵鋪封爐休市一天，廣場上擺了供桌。',
    rit_shanshen: '今天是山神祭。野徑岔口的路牌邊擺了一張供桌，收山神的供品。',
    fest_newyear: '今天是歲除。入夜後老窯客棧在廣場擺流水席，各家店鋪從傍晚起休市兩天。',
    rit_guanqian: '今天是關前祭。傍晚起關市廣場擺供桌、點燈，丁老七收還遠征軍的軍牌，夜裡有人守關。'
  },
  tideWarn: '山裡的獸群躁動不安，鎮上的人說明天怕有獸潮。',
  tideStart: '獸潮來了！為期 {n} 天：野外的獸變多，藥水漲價。',
  tideEnd: '獸潮退了，山裡安靜下來。',
  rumor: '這陣子{where}那一帶的爪印最多。照往年看，下一回獸潮大概還有 {n} 天。',
  rumorNow: '獸潮正凶，{where}那一帶的獸最多，沒事別往那裡去。',
  stallText: '{name}的祭攤，賣些節令吃食。',
  tableText: { plaza: '{name}的供桌。香爐裡插著香，祭社的人在一旁張羅。', ny: '老窯客棧擺出來的流水席，熱菜一鍋接一鍋端上來。', fork: '路牌邊的供桌，山神祭的祠婆守在一旁。',
    gq: '關前祭的供桌，桌上一隻木匣收軍牌。守關老卒丁老七守在一旁，關外的東西已經開始叫了。' },
  act: {
    offer: '上供・線香 ×1・半個時辰', offered: '你在供桌前上了一炷香。',
    help: '協助祭禮・線香 ×2・2 小時', helped: '你幫著祭社把祭禮辦完了。',
    kilnHelp: '幫廟祝打點・2 小時', kilnOffered: '你在供桌前上了一炷香，窯神保佑窯火不熄。', kilnHelped: '你幫廟祝把祭品擺好、把香灰清了。'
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
    eve_rit_guanqian: ['明天關前祭，誰手上有軍牌，記得拿去關樓下。'],
    tideEve: ['山裡的鳥全飛起來了，怕是明天有獸潮。', '昨夜狼嚎了一整晚，明天別往獸徑去。'],
    tide: ['獸潮還沒退，出鎮小心。', '這兩天藥水貴得嚇人，都是獸潮鬧的。', '野外的狼多了好幾隻，沒事別出南門。']
  }
};
