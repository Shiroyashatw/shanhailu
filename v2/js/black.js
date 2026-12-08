'use strict';
/* V2-BC 黑市與壞事補完：記號的種類與淡掉、違禁品與城門查驗、黑攤洗貨、路上的行商與護衛（劫道）、後巷的暗買主、流浪商人。
 * 舊版：js/black.js、js/black_data.js（D.BLACK、MARK_TYPES、CONTRA、escort_guard；第二版沒載入那兩支檔，用到的數字照抄）、
 *       js/peddler.js（貨表與出現規則讀 SHL_SICK_DATA.PEDDLER，已載入）。收贓的倍率接在 stall.js 的 stallBuys，盤查接在 law.js。
 * 存檔：物品實例的 st（贓的種類）、sd（記上的日子）；S.black { deals, intro, wash, fd }；S.road { d, done }；S.ped { d, paid }；S.pedD { 店: 日 }。都是缺了就補。 */

/* ---------- 記號（舊版 MARK_TYPES）---------- */
// st：1＝鎮上偷來的（第二版原有）、'star'＝天星貨（劫行商）。舊版的 guan、escort、family 在這張圖沒有來源，先不放。
// by：哪家店認得出（舊版天星各店認 star）；c：被認出時追溯的原罪
const MARKS = { 1: { n: '贓物', by: [], c: 'steal' }, star: { n: '天星貨', by: ['hy_market'], c: 'rob' } };
const markName = (it) => (MARKS[it.st] || MARKS[1]).n;
// shortcut: 舊版沒有記號自己淡掉的天數（只有洗貨），第二版自訂 20 天；要調就改這個數
const MARK_FADE = 20;
// 舊版 black_data.js：違禁品粗鹽、生鐵，合計 16 件免檢；查驗 P = min(0.5, (0.10 + 0.02·超量 + 0.05·記號件數) × S_pub)
const CONTRA = ['salt', 'pig_iron'], Q_FREE = 16, CHECKP = { a: 0.1, kq: 0.02, kn: 0.05, cap: 0.5 };
// 舊版 D.BLACK：洗貨費率 w（黑水聲望 0 檔）0.30、兩天後取、八天逾期、最多六筆；暗買主＝舊版鬼市（a 0.75／違禁 0.90，抽成 0.15；暗藥照收價）
const WASH = { w: 0.3, days: 2, exp: 8, slots: 6 };
const DARK = { mark: 0.75 * 0.85, contra: 0.9 * 0.85, drugs: ['r_mh', 'r_ruanjin', 'r_dc'], intro: 2, hours: [1200, 300] };
const blk = () => S.black || (S.black = { deals: 0, intro: 0, wash: [], fd: 0 });

// 身上的違禁與贓：q 違禁件數（沒記號的）、qx 超量、n 記號件數
function cargo() {
  let q = 0, n = 0; for (const it of P.inv) { if (it.st) n += it.n; else if (CONTRA.includes(it.id)) q += it.n; }
  return { q, qx: Math.max(0, q - Q_FREE), n };
}
// 城門查驗的機率（舊版稅卡公式；S_pub＝鎮的發現率 ÷ 0.57）
function gateCheckP() {
  const c = cargo(); if (!c.qx && !c.n) return 0;
  const P0 = LAW.P_DETECT, pub = clamp(P0.a + P0.kO * HY.O + P0.kG * HY.Gnom, P0.lo, P0.hi) / 0.57;
  return Math.min(CHECKP.cap, (CHECKP.a + CHECKP.kq * c.qx + CHECKP.kn * c.n) * pub);
}
// 每天一次：放滿 MARK_FADE 天的記號淡掉（併回乾淨的那疊）、洗貨逾期
function markDaily() {
  const b = blk(), d = day(); if (b.fd === d) return; b.fd = d;
  for (const it of P.inv.slice()) {
    if (!it.st) continue; if (it.sd == null) { it.sd = d; continue; }   // 舊存檔的贓物從今天起算
    if (d - it.sd < MARK_FADE) continue;
    const { id, n, q, lk } = it; P.inv.splice(P.inv.indexOf(it), 1); addItem(id, n, 0, q, lk, ixOf(it)); log(`${ITEMS[id].n}上的記號淡了，看不出來路。`);
  }
  const wd = SHL_TIME.wdayOf(S.t);
  b.wash = b.wash.filter(w => { if (wd > w.exp) { log(`洗貨逾期，黑水把${ITEMS[w.id].n}收走了。`, 'bad'); return false; } return true; });
}

/* ---------- 洗貨（舊版鬼市的洗貨，第二版放在岔口黑攤）---------- */
const washFee = (it) => Math.ceil(itemValue(it) * it.n * WASH.w);
function washIn(idx) {
  const it = P.inv[idx], b = blk(); if (!it || !it.st) return '';
  if (b.wash.length >= WASH.slots) return `洗貨最多 ${WASH.slots} 筆。`;
  const fee = washFee(it); if (P.gold < fee) return '銀兩不足。';
  const wd = SHL_TIME.wdayOf(S.t); P.gold -= fee; S.cash.heitan_0 = shopCash('heitan_0') + fee;
  b.wash.push(Object.assign({ id: it.id, n: it.n, q: it.q, ready: wd + WASH.days, exp: wd + WASH.exp }, it.lk && { lk: it.lk }, ixOf(it)));
  removeItem(idx, it.n); log(`交給攤主洗${ITEMS[it.id].n}，付了 ${fee} 兩。`, 'crime'); lawDeed('wash', false); UI.refresh(); return '';
}
function washOut(i) {
  const b = blk(), w = b.wash[i]; if (!w || SHL_TIME.wdayOf(S.t) < w.ready) return '';
  b.wash.splice(i, 1); addItem(w.id, w.n, 0, w.q, w.lk, ixOf(w)); log(`取回洗過的${ITEMS[w.id].n}${w.n > 1 ? ' ×' + w.n : ''}，看不出記號了。`, 'good'); UI.refresh(); return '';
}

/* ---------- 黑攤的熟客程度 → 引薦暗買主（舊版：黑攤成交 2 次給鬼市的口信）---------- */
function fenceDeal() {
  const b = blk(); b.deals++;
  if (!b.intro && b.deals >= DARK.intro) { b.intro = 1; log('攤主壓低聲音：「天黑以後，鎮上棚戶中間那條窄巷，有人收貨，價錢比我好。要是走得遠，渡陰關南邊的後巷，夜裡有鬼市。」', 'good'); }   // 鬼市（duyin.js）
}
// 暗買主收什麼（stall.js stallBuys）：記號物 0.6375、超量違禁 0.765、三樣暗藥照收價
function darkBuys(it) {
  if (it.st) return DARK.mark;
  if (CONTRA.includes(it.id)) return cargo().qx ? DARK.contra : 0;
  return DARK.drugs.includes(it.id) ? 1 : 0;
}

/* ---------- 路上的行商與護衛（劫道）---------- */
// shortcut: 舊版行商不是地圖上的人（埋伏時擲到才出現），數量與時段是第二版自訂：每天三趟，07:00 出南門往枯骨獸徑南口、11:00 反方向、14:00 再出；
// 每格 3 分鐘（約五個半小時走完），一半帶護衛（世界種子擲）。貨照舊版 AMBUSH：天星貨 2–3 件、銀 15–35 兩；買路錢照舊版喝令行人 8–20 兩
const TRIPS = [[420, 1], [660, -1], [840, 1]], TILE_MIN = 3;
const AMB = { goods: [2, 3], silver: [15, 35], toll: [8, 20], star: ['salt', 'hide_fine', 'ore_cu', 'pot_hp'] };
// 官道：南門到岔口這一段（王法管）；其餘都是野徑（沒有管轄，舊版野徑劫道不記通緝）
const onGuandao = (x, y) => onWild() && x >= GATE_X && x <= GATE_X + 1 && y > TOWN[3] && y <= FORK[1];
let ROUTE = null;
function route() {
  if (ROUTE) return ROUTE; ROUTE = [];
  const pts = [[GATE_X + 1, TOWN[3] + 1], [GATE_X + 1, FORK[1]], [20, FORK[1]], [20, 60], [14, 60], [14, 67], [9, 67], [9, 76]];
  for (let i = 1; i < pts.length; i++) { let [x, y] = pts[i - 1]; const [bx, by] = pts[i]; while (x !== bx || y !== by) { ROUTE.push([x, y]); x += Math.sign(bx - x); y += Math.sign(by - y); } }
  ROUTE.push(pts[pts.length - 1]); return ROUTE;
}
const tripEnd = (t0) => t0 + route().length * TILE_MIN;
const roadSpot = (r) => { const R = route(), i = clamp(Math.floor((S.t - r.t0) / TILE_MIN), 0, R.length - 1); return R[r.dir > 0 ? i : R.length - 1 - i]; };
// 人物定義（game.js 的 DEF；不放進 NPCS，所以開新局、讀檔不會自己生出來）
const LOOK = {
  trader: { head: 'hat', hair: '#3a3028', skin: 1, body: 'robe', cloth: '#3f5a7a', trim: '#d9b45a', hat: '#2a2733' },
  guard: { head: 'short', hair: '#2a2622', skin: 2, body: 'armor', cloth: '#5f5040', pants: '#3a3430' },
  ped: { head: 'hat', hair: '#4a3a2a', skin: 3, body: 'tunic', cloth: '#7a6a4a', pants: '#4a4038', hat: '#a8885a' },
  dark: { head: 'hood', hair: '#222', skin: 1, body: 'robe', cloth: '#2a2733', trim: '#4a4458' }
};
const gate0 = [GATE_X + 1, TOWN[3] + 1];
Object.assign(DEF, {
  road_trader: { id: 'road_trader', n: '天星行商', role: '行商', job: 'trader', temper: 'stingy', lvl: 2, look: LOOK.trader, pos: gate0, sched: [[0, ...gate0, 0]], road: 'trader',
    lines: ['趕路要緊，借過借過。', '天星的貨，到了驛站才賣。', '這條路天黑以前得走完。'] },
  // 舊版 escort_guard：照劫匪（bandit）的數值、名稱另取；第二版的人用等級算攻防，取 3 級（生命 28，跟劫匪的 26 差不多）
  road_guard: { id: 'road_guard', n: '行商護衛', role: '護衛', job: 'soldier', temper: 'alert', lvl: 3, brave: 1, look: LOOK.guard, pos: gate0, sched: [[0, ...gate0, 0]], road: 'guard',
    lines: ['走你的路。', '……', '別靠車太近。'] },
  dark_buyer: { id: 'dark_buyer', n: '後巷的人', role: '暗買主', job: 'trader', temper: 'quiet', lvl: 4, fence: 1, shop: 'dark_0', look: LOOK.dark, pos: [94, 34], sched: [[0, 94, 34, 0]],
    lines: ['……東西帶來了？', '別在這裡站太久。', '不問來路。'] }
});
SHOPS.dark_0 = { n: '後巷', buys: 'all', fence: 1, dark: 1, prices: SHL_DATA.PRICES.duyin, stock: [] };   // 照舊版鬼市：貨銷往渡陰關，收價照渡陰關行情
SHOP_CASH.dark_0 = 400;   // shortcut: 舊版鬼市沒有本錢上限，照店家的做法給 400 兩
const escortOf = (e) => e.road && e.road.guard && S.ents.find(x => x.id === e.road.guard);
const guardUp = (g) => g && !g.dead && !g.down && g.st !== 's';
function spawnTrip(i, t0, dir) {
  const r = { t0, dir }, [x, y] = roadSpot(r), m = mkNpc(DEF.road_trader), wd = SHL_TIME.wdayOf(S.t);
  Object.assign(m, { id: `rt${wd}_${i}`, x, y, road: r, gold: ri(AMB.silver[0], AMB.silver[1]), inv: [] });
  for (let n = ri(AMB.goods[0], AMB.goods[1]); n > 0; n--) { const id = pick(AMB.star), f = m.inv.find(q => q.id === id); if (f) f.n++; else m.inv.push({ id, n: 1, st: 'star' }); }
  S.ents.push(m);
  if (wr('road:guard:' + i, wd, 0) < 0.5) { const g = mkNpc(DEF.road_guard); Object.assign(g, { id: m.id + 'g', x, y, road: { t0, dir, boss: m.id }, gold: ri(3, 7) }); r.guard = g.id; S.ents.push(g); placeNear(g, x, y); }
}
function placeNear(e, x, y) { for (let r = 0; r < 4; r++) for (const [dx, dy] of [[0, 0], ...DIRS]) { const nx = x + dx * r, ny = y + dy * r; if (passable(nx, ny, e) && !S.ents.some(o => o !== e && !o.dead && o.x === nx && o.y === ny) && !(P.x === nx && P.y === ny)) { e.x = nx; e.y = ny; return; } } }
// 每 10 分鐘：該出門的出門，走完的、倒在路上太久的收掉
function roadSync() {
  const wd = SHL_TIME.wdayOf(S.t); if (!S.road || S.road.d !== wd) S.road = { d: wd, done: [] };
  TRIPS.forEach(([m, dir], i) => {   // 天候日從 05:00 起算，wd × 1440 + 那一天的分鐘數就落在同一個天候日
    const t0 = wd * 1440 + m; if (S.t >= t0 && S.t < tripEnd(t0) && !S.road.done.includes(i)) { S.road.done.push(i); spawnTrip(i, t0, dir); }
  });
  S.ents = S.ents.filter(e => !(DEF[e.def] && DEF[e.def].road && (S.t > tripEnd(e.road.t0) + 60 || (e.dead && S.t - e.deadT > 120))));
}
// npcTurn 呼叫（game.js）：照時間走到路上該在的那一格；護衛跟著行商
function roadTurn(e) {
  if (e.road.boss) { const m = S.ents.find(x => x.id === e.road.boss && !x.dead); if (m && !m.dropped) { if (mdist(e, m) > 1) stepTo(e, m.x, m.y); return; } }
  const [x, y] = roadSpot(e.road);
  if (Math.abs(e.x - x) + Math.abs(e.y - y) > 15) placeNear(e, x, y); else if (e.x !== x || e.y !== y) stepTo(e, x, y);
}
// 護衛倒了、死了、被迷倒（只有你會對他下手）：行商丟下貨擔就跑（舊版：打贏或迷倒護衛就拿得到貨，行商逃走，所以算有人在場）
function cartCheck() {
  for (const e of S.ents) {
    if (e.def !== 'road_trader' || e.dead || e.dropped || !e.road.guard) continue;
    const g = escortOf(e); if (guardUp(g)) continue;
    dropCart(e);
  }
}
function dropCart(e) {
  e.dropped = 1; let val = e.gold;
  for (const it of e.inv) { S.gitems.push({ x: e.x, y: e.y, id: it.id, n: it.n, z: -1, st: it.st }); val += ITEMS[it.id].v * it.n; }
  if (e.gold) S.gitems.push({ x: e.x, y: e.y, id: 'gold', n: e.gold, z: -1 });
  e.inv = []; e.gold = 0; e.st = 'f'; e.anger = 40; UI.emote(e, '!');
  log(`${eName(e)}丟下貨擔就跑：「搶劫啊——！」`, 'crime'); S.stats.stolen += val;
  crime('rob', { victim: e, value: val });
}
// 要買路錢（panel_talk.js）：護衛醒著就上前；沒護衛就照威嚇的成功率（舊版 threatP）
function roadToll(e) {
  const g = escortOf(e);
  if (guardUp(g)) { g.st = 'h'; g.anger = 60; UI.emote(g, '!'); endTurn(); return '護衛按著刀上前：「想劫道？先過我這關。」'; }
  if (rnd() >= threatP()) { e.st = 'f'; e.anger = 25; endTurn(); return `${eName(e)}不吃這一套，拔腿就跑。`; }
  const n = Math.min(e.gold, ri(AMB.toll[0], AMB.toll[1])); e.gold -= n; P.gold += n; S.stats.stolen += n;
  const t = `${eName(e)}哆嗦著數了 ${n} 兩給你：「好漢饒命，貨是東家的……」`; log(t, 'crime');
  crime('rob', { victim: e, value: n }); endTurn(); return t;
}

/* ---------- 流浪商人（舊版 peddler.js）---------- */
const PD = SHL_SICK_DATA.PEDDLER;
// 第二版四個野外地點；站位挑在地點裡、不擋路、離窩遠的地方
const PED_LOCS = { chakou: [81, 59], qingwu: [21, 53], chishi: [70, 64], kugu: [12, 70], fuzhao: [59, 9] };   // fuzhao：腐骨沼北岸（V2-BA）
const pedMap = (loc) => loc === 'fuzhao' ? 'fuzhao' : 'wild';   // 貨郎在哪張圖（其餘四個在灰窯原）
// 店價：灰窯原各店最低的標價；店裡不賣的照灰窯行情 × 1.8（舊版 shopPrice）
const pedBase = (k) => { let b = null; for (const B of Object.values(SHL_DATA.BUILDINGS)) { if (B.reg) continue; for (const r of [].concat(B.stock || [], B.pool || [], B.fixed || [])) if (r[0] === k && typeof r[1] === 'number') b = b === null ? r[1] : Math.min(b, r[1]); } return b !== null ? b : SHL_DATA.PRICES.huiyao[k] ? Math.round(SHL_DATA.PRICES.huiyao[k] * PD.shopMark) : 0; };
const PED_ROWS = [...PD.fixed, ...PD.often.rows, ...PD.rare.rows.flatMap(R => R.pool.map(k => [k, R.n]))].filter(([k]) => ITEMS[k] && pedBase(k));
// 今天這個地點有沒有（純函式：世界種子＋地點＋日；不吃亂數、不存檔，讀檔重算一樣）。之後別的地圖接這個
function peddlerAt(loc, t) {
  if (t === undefined) t = S.t; if (!PED_LOCS[loc]) return false;
  const d = SHL_TIME.dayOf(t), m = SHL_TIME.minOfDay(t);
  if (!(wr('peddler:' + loc, d, 0) < (PD.roadLocs.includes(loc) ? PD.pRoad : PD.pOther))) return false;
  if (m < PD.from || m >= PD.to) return false;
  const ev = SHL_TIME.wxEventAt(t); if (ev && ev.phase === 'strike' && PD.noEv.includes(ev.kind)) return false;
  return !PD.noWx.includes(SHL_TIME.weatherAt(t));
}
// 今天的貨（一定有、多半有各 60%、偶爾有各 15% 一次最多一樣）
function pedStock(loc, d) {
  const u = (tag, i) => wr('peddler:' + tag + ':' + loc, d, i || 0), out = PD.fixed.slice();
  PD.often.rows.forEach((r, i) => { if (u('often', i) < PD.often.p) out.push(r); });
  for (let i = 0; i < PD.rare.rows.length; i++) { const R = PD.rare.rows[i]; if (u('rare', i) < PD.rare.p) { out.push([R.pool[Math.floor(u('pick', i) * R.pool.length)], R.n]); break; } }
  return out.filter(([k]) => PED_ROWS.some(r => r[0] === k)).map(([id, n]) => ({ id, n }));
}
for (const loc in PED_LOCS) {
  const id = 'ped_' + loc, p = PED_LOCS[loc];
  SHOPS[id] = { n: '貨郎的擔子', buys: 'all', fence: 1, ped: loc, prices: {}, stock: PED_ROWS.map(([k, n]) => [k, n, Math.round(pedBase(k) * PD.mark)]),
    daily() { const d = SHL_TIME.dayOf(S.t), D0 = S.pedD || (S.pedD = {}); if (D0[id] === d && S.shops[id]) return S.shops[id]; D0[id] = d; return pedStock(loc, d); } };
  for (const k in SHL_DATA.PRICES.huiyao) { const a = SHL_DATA.PRICES.huiyao[k], b = SHL_DATA.PRICES.duyin[k]; SHOPS[id].prices[k] = b ? Math.min(a, b) : a; }   // 收購看兩鎮較低的行情
  SHOP_CASH[id] = 300;
  DEF[id] = { id, n: '挑擔的貨郎', role: '流浪商人', job: 'trader', temper: 'frank', lvl: 3, fence: 1, shop: id, look: LOOK.ped, pos: p, sched: [[0, p[0], p[1], 0]], ped: loc,
    lines: ['「走野路的，總要吃、總要燒。看看？」', '「擔子裡什麼都有一點。價錢嘛，山路難走。」', '「不問來路，不問去處。」'] };
}
// 買價：店價 ×1.4 已經在標價裡；不吃議價（把 buyPrice 除掉的議價乘回來），兇名 1.8 倍
PRICE_MULTS.push((e) => { const sh = SHOPS[shopOf(e)]; return sh && sh.ped ? priceBonus() * (PD.karma[kTier(P.karma)] || PD.mark) / PD.mark : 1; });
// 收購：什麼都收七成，贓物與暗藥照黑攤五成（舊版 Q6 甲）；一天最多收 60 兩
const pedBuys = (it) => (it.st || DARK.drugs.includes(it.id) ? 0.5 : PD.buyMul);
const pedLeft = () => (S.ped && S.ped.d === SHL_TIME.dayOf(S.t) ? Math.max(0, PD.buyCap - S.ped.paid) : PD.buyCap);
function pedPaid(v) { const d = SHL_TIME.dayOf(S.t); if (!S.ped || S.ped.d !== d) S.ped = { d, paid: 0 }; S.ped.paid += v; }
// 該在的人放上地圖、不該在的收掉（貨郎、天黑後的暗買主）
function standSync() {
  const want = {}; for (const loc in PED_LOCS) if (pedMap(loc) === mapId()) want['ped_' + loc] = peddlerAt(loc);   // 只管人在的這張圖
  if (onWild()) want.dark_buyer = !!blk().intro && SHL_TIME.inHours(DARK.hours, S.t);
  for (const id in want) {
    const e = S.ents.find(x => x.def === id);
    if (want[id] && !e) { const m = mkNpc(DEF[id]); m.id = id; placeNear(m, DEF[id].pos[0], DEF[id].pos[1]); S.ents.push(m); if (DEF[id].shop && SHOPS[DEF[id].shop].daily) S.shops[DEF[id].shop] = SHOPS[DEF[id].shop].daily(); }
    else if (!want[id] && e && !e.dead && !(PANEL && PANEL.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  }
}

/* ---------- 每一步（game.js passTime）---------- */
let WAS_OUT = null;
function blackTick() {
  markDaily();
  const out = !inTown(P.x, P.y);
  // 從城門進鎮（灰窯南門、渡陰關東門）：身上有超量違禁或贓物，站崗的差役照稅卡公式擲一次要不要查；渡陰關的兵攔在路中間、選項出在他頭上（duyin.js taxStop）
  if (WAS_OUT && !out && townHere() && townHere().gates.some(([x, y]) => Math.abs(P.x - x) + Math.abs(P.y - y) <= 1) && !P._away) {
    const g = S.ents.find(e => !e.dead && e.st !== 's' && DEF[e.def]?.guard && DEF[e.def].sched.length === 1 && mdist(e, P) <= 6);
    if (g && rnd() < gateCheckP()) { lawSt().insp = S.t; if (!(typeof taxStop === 'function' && taxStop(g))) { UI.emote(g, '!'); log(`${eName(g)}：「站住，擔子打開看看。」`, 'npc'); } }
  }
  WAS_OUT = out;
  if (!outdoors()) return;
  if (S.t % 10 === 0) { if (onWild()) roadSync(); standSync(); }   // 官道行商只在灰窯原；貨郎每張戶外圖各管各的
  if (onWild()) cartCheck();
}

/* ---------- 面板：洗貨（攤主的「洗貨」）---------- */
function washPanel(e) {
  openPanel({ live: 1, e, msg: '',
    render() {
      const b = blk(), wd = SHL_TIME.wdayOf(S.t), mine = P.inv.filter(it => it.st);   // 格子（grid.js）：點一格就交件或取件
      const L = gridHTML(b.wash.map(w => ({ id: w.id, n: w.n, q: w.q })), { act: 'out', br: (x, i) => (wd >= b.wash[i].ready ? '取' : `${b.wash[i].ready - wd}天`), dim: (x, i) => wd < b.wash[i].ready, tip: (x, i) => (wd >= b.wash[i].ready ? '可以取了' : `還要 ${b.wash[i].ready - wd} 天`), rows: 1 });
      const R = gridHTML(mine, { act: 'in', arg: (x) => P.inv.indexOf(x), br: (x) => washFee(x), tip: (x) => `洗費 ${washFee(x)} 兩`, rows: 2 });
      return { title: `洗貨<small>${esc(eName(e))}</small>`, cls: 'g2w',
        body: g2HTML(['寄洗的貨', `${b.wash.length}／${WASH.slots} 筆`, L], ['交件', `銀兩 <b>${P.gold}</b>`, R])
          + `<p class="note${this.msg ? ' bad' : ''}">${esc(this.msg || `點一格交件：右下角是洗費（貨值三成），${WASH.days} 天後來取，記號就洗掉了；${WASH.exp} 天不來取，貨歸黑水。洗貨也算一件惡事。`)}</p><div class="opts">${optHTML({ act: 'back', label: '返回' })}</div>` };
    },
    on: { in(i) { this.msg = washIn(+i); }, out(i) { this.msg = washOut(+i); }, back() { interactPanel(e, '……'); } } });
}
