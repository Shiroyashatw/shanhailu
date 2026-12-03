#!/usr/bin/env node
/* num-shl-steal-decay C 表（複本自 num-shl-shop-econ2 arb.js，未改邏輯；SHL_DECAY 傳入時檔名帶 _k；第 1 天正午、通緝情境直接設 W＝20，消退 k 不會作用到）
 * 原：num-shl-shop-econ2 第 1、2、3 項（改自 #60 sim/shop-econ/arb.js，掃描矩陣、種子、日期完全相同；差別只在 lib.js 先掛 patch.js）
 * SHL_PATCH=none node arb.js → 改前（main 原樣，應重現 #60 的 53 組）；node arb.js（預設 q6,stealC）→ 改後。CSV 檔名帶 _pre／_post。
 * 原 #60 說明：num-shl-shop-econ 第 1 件：灰窯全表套利掃描（仿 tools/audit_resale.js；只讀 main 的 buyPrice／sellPrice／resaleCap／tradeTax）
 * 用法：node sim/shop-econ/arb.js [種子=1129] [第幾日=1]
 * 情境：議價 b＝0.7／1.0／1.15／1.4（用口才撥）× 天星聲望 0／10 × 善惡五檔（law_data.js K_TIERS 下界值）× 通緝無／有（王法第 2 檔 W＝20）＝80 組。
 * 每組在正午進每家有貨架的店，記下每列的實際買價 buyPrice(row)；再進每家收貨的店，記下同一件貨（凡品／架上品級、1 件）的 sellPrice 與稅後實拿
 *   （tradeTax：floor(得銀×5%)）。同店＝買、賣同一棟（含 resaleCap）；跨店＝灰窯內買一棟、賣另一棟。贓物不在掃描內（只掃合法買來的貨）。
 * 另外：灰窯買→渡陰關賣（跑商）一趟的上限＝每列（買得起的庫存件數 × 一件淨利）加總，與 80 兩／趟比。
 * 抽驗：同店組另用遊戲內實際 buy()／sell() 重跑一次，核對公式值（印出不一致的組數）。
 */
'use strict';
const L = require('./lib');
const SEED = +(process.argv[2] || 1129), DAY = +(process.argv[3] || 1);
const BS = [[0.7, -20], [1.0, 10], [1.15, 25], [1.4, 50]]; // [b, 口才]：priceBonus＝1＋(口才−10)×0.01（熟練 yi＝0）
const KARMA = [['yi', 100], ['good', 30], ['normal', 0], ['bad', -30], ['xiong', -100]];
const HY = ['hy_market', 'hy_apoth', 'hy_smith', 'hy_leather', 'gd12_0']; // 有貨架的 5 棟（客棧只有服務、不收貨，另列）
const DY = 'duyin';

function setup(sc) {
  const { W, G } = L.fresh(SEED); const S = G.state, D = W.SHL_DATA;
  S.attr.kou = sc.kou; S.silver = 1e6; S.rep.star = sc.star;
  S.karma.k = sc.karma[1]; S.karma.tier = sc.karma[0];
  if (sc.wanted) S.wanted.wang = Object.assign({ w: 20, tier: 2, tierT: 0, felony: false, charges: [], lastT: 0, hideT: 0, massacre: false, noble: false, spreadW: 0, fugitive: false, killDawn: false }, S.wanted.wang ? { charges: [] } : {});
  S.t = (DAY - 1) * 1440 + 720;
  return { W, G, S, D };
}
// 進某棟（鎮內或野外地點的建築）；回傳是否進得去
function enter(g, bid) {
  const { G, S, D } = g, B = D.BUILDINGS[bid], N = D.NODES[B.place];
  S.loc = B.place; S.townTab = null; S.event = null; S.dead = null; S.scene = N.kind === 'town' ? 'town' : 'wild';
  const s0 = S.silver; G.setTab(bid); S.silver = s0; // 進店時的扒手只動銀兩，還原
  return S.townTab === bid;
}
const copyIt = (it) => (it.k === 'eq' ? { k: 'eq', eq: JSON.parse(JSON.stringify(it.eq)) } : Object.assign({}, it, { n: 1 }));
const tax = (D, got) => Math.floor(got * D.WORLD.TRADE_TAX);

const out = [], cross = [], runs = [], verify = { n: 0, bad: [] };
const scen = [];
BS.forEach(([b, kou]) => [0, 10].forEach((star) => KARMA.forEach((karma) => [false, true].forEach((wanted) => scen.push({ b, kou, star, karma, wanted })))));
scen.forEach((sc) => {
  const g = setup(sc), { G, S, D } = g;
  const name = 'b' + sc.b + '/star' + sc.star + '/' + sc.karma[0] + '/' + (sc.wanted ? '通緝' : '無');
  // 1) 每家店的貨架與買價
  const offers = [];
  HY.forEach((bid) => {
    if (!enter(g, bid)) { offers.push({ bid, refused: true }); return; }
    G.shopRows().forEach((row, i) => {
      if (G.rowLocked(row)) return; const it = copyIt(row.it);
      if (it.k === 'eq' && g.W.SHL_FAME) g.W.SHL_FAME.sign(it.eq, { bid }); // 同 game.js buy()：店貨成交時寫上作者（身價 ×作者倍率），賣回吃這個價
      offers.push({ bid, i, it, name: G.itemName(row.it), buy: G.buyPrice(row), stock: row.stock });
    });
  });
  // 2) 每家收貨的店對每件貨的收購價（sellPrice＝0 即不收）。不收貨的棟（B.buys 空，如棚戶）sellPrice 會回「本地行情估價」，先排除
  const sellAt = (bid, it) => { if (!D.BUILDINGS[bid].buys || !enter(g, bid)) return null; const p = G.sellPrice(it); return p ? { p, net: p - tax(D, p) } : null; };
  offers.filter((o) => !o.refused).forEach((o) => {
    HY.forEach((sb) => {
      const r = sellAt(sb, o.it); if (!r) return;
      const row = { scen: name, b: sc.b, star: sc.star, karma: sc.karma[0], wanted: sc.wanted ? 1 : 0, buyShop: o.bid, sellShop: sb, item: o.name, k: o.it.k, buy: o.buy, sell: r.p, sellNet: r.net, profit: r.net - o.buy, same: o.bid === sb ? 1 : 0 };
      (o.bid === sb ? out : cross).push(row);
    });
  });
  // 3) 跑商：灰窯買 → 渡陰關（dy_market／dy_apoth／dy_smith 等收貨的店）賣，取最好的一家；一趟上限＝Σ 庫存 × 正淨利
  const dyB = Object.keys(D.BUILDINGS).filter((b) => D.BUILDINGS[b].place === DY && D.BUILDINGS[b].buys);
  let trip = 0; const tripRows = [], units = [];
  offers.filter((o) => !o.refused).forEach((o) => {
    let best = null; dyB.forEach((sb) => { const r = sellAt(sb, o.it); if (r && (!best || r.p > best.p)) best = Object.assign({ sb }, r); });
    if (!best) return;
    // 一次賣整列（stock 件）才課稅：稅按整筆得銀算
    const got = best.p * o.stock, net = got - tax(D, got), pr = net - o.buy * o.stock;
    if (pr > 0) { trip += pr; tripRows.push(o.name + '@' + o.bid + '→' + best.sb + ' ×' + o.stock + ' +' + pr); }
    for (let u = 0; u < o.stock; u++) units.push({ o, best, d: best.p - o.buy, contra: D.LAW.CONTRA.includes(o.it.k) });
  });
  // 跑商（違禁品限 Q_FREE 件）：渡陰關關稅只對超過 D.LAW.Q_FREE 件的違禁品（粗鹽、生鐵）算走私；單位淨利由高到低挑，違禁品最多 Q_FREE 件，稅按每列成交額算
  let qn = 0; const pickN = new Map();
  units.filter((u) => u.d > 0).sort((a, b) => b.d - a.d).forEach((u) => { if (u.contra && qn >= D.LAW.Q_FREE) return; if (u.contra) qn++; pickN.set(u.o, (pickN.get(u.o) || 0) + 1); });
  let tripQ = 0; pickN.forEach((n, o) => { const best = units.find((u) => u.o === o).best, got = best.p * n; tripQ += got - tax(D, got) - o.buy * n; });
  runs.push({ scen: name, b: sc.b, star: sc.star, karma: sc.karma[0], wanted: sc.wanted ? 1 : 0, refused: offers.filter((o) => o.refused).map((o) => o.bid).join(' '), sameWin: out.filter((r) => r.scen === name && r.profit > 0).length, crossWin: cross.filter((r) => r.scen === name && r.profit > 0).length, tripMax: trip, tripQfree: tripQ, tripRows: tripRows.join('; ') });
});

// 4) 抽驗：同店組在 b＝1.0、1.4（常人、無通緝、聲望 0／10）用遊戲內 buy()／sell() 實跑 1 件
scen.filter((sc) => sc.karma[0] === 'normal' && !sc.wanted && (sc.b === 1 || sc.b === 1.4)).forEach((sc) => {
  const name = 'b' + sc.b + '/star' + sc.star + '/normal/無';
  out.filter((r) => r.scen === name).forEach((r) => {
    const g = setup(sc), { G, S } = g; if (!enter(g, r.buyShop)) return;
    const i = G.shopRows().findIndex((row) => G.itemName(row.it) === r.item); if (i < 0) return;
    S.pack = new Array(G.bagCap()).fill(null); const bag0 = S.equip.bag; G.selectShop(i); const s0 = S.silver; G.buy(); const paid = s0 - S.silver;
    // 買包是「買下即換上」：把新包換回行囊、舊包換回身上，再賣新包（等於玩家換回舊包後賣掉）
    if (S.equip.bag !== bag0) { const nb = S.equip.bag; S.equip.bag = bag0; S.pack = new Array(G.bagCap()).fill(null); S.pack[0] = { k: 'eq', eq: nb }; }
    const slot = S.pack.findIndex(Boolean); if (slot < 0) return; const s1 = S.silver; G.sell(slot, 1); const got = S.silver - s1;
    verify.n++; if (paid !== r.buy || got !== r.sellNet) verify.bad.push(name + ' ' + r.item + ' 公式 ' + r.buy + '/' + r.sellNet + ' 實跑 ' + paid + '/' + got);
  });
});

const TAG = (L.PATCH.includes('q6') ? '_post' : '_pre') + (L.DECAY === null ? '' : '_k' + L.DECAY);
L.csv('arb_same_shop' + TAG + '.csv', out); L.csv('arb_cross_shop' + TAG + '.csv', cross); L.csv('arb_scenarios' + TAG + '.csv', runs);
const sameWin = out.filter((r) => r.profit > 0), crossWin = cross.filter((r) => r.profit > 0);
const res = {
  patch: L.PATCH, seed: SEED, day: DAY, scenarios: scen.length, sameRows: out.length, crossRows: cross.length,
  sameWin: sameWin.length, crossWin: crossWin.length,
  sameMax: out.reduce((a, r) => (a === null || r.profit > a.profit ? r : a), null),
  crossWinList: Object.values(crossWin.reduce((m, r) => { const k = r.buyShop + '>' + r.sellShop + ':' + r.item; (m[k] = m[k] || { k, n: 0, max: -1e9, min: 1e9 }); m[k].n++; m[k].max = Math.max(m[k].max, r.profit); m[k].min = Math.min(m[k].min, r.profit); return m; }, {})),
  tripMax: Math.max(...runs.map((r) => r.tripMax)), tripQfreeMax: Math.max(...runs.map((r) => r.tripQfree)), tripMaxScen: runs.reduce((a, r) => (!a || r.tripMax > a.tripMax ? r : a), null),
  refused: [...new Set(runs.filter((r) => r.refused).map((r) => r.karma + (r.wanted ? '+通緝' : '') + ':' + r.refused))],
  verify: { n: verify.n, mismatch: verify.bad.length, sample: verify.bad.slice(0, 10) },
};
require('fs').writeFileSync(require('path').join(L.CSV, 'arb_result' + TAG + '.json'), JSON.stringify(res, null, 1) + '\n');
console.log(JSON.stringify(res, null, 1));
