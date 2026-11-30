/* 《山海錄》DEV-BAL2：同店買進賣回掃描（數值抽查 1129 問題 8）
 * 用法：node tools/audit_resale.js [第幾日=1]
 *   DEV-SEASON：第幾日決定季節市價（四季各跑一次、含第 26–30 日的過渡日；SPEC-SEASON 第 12 節第 2 項）
 * 跟 audit_econ.js 第 2 部分不同：這裡不照表算，而是在遊戲裡真的走 setTab → selectShop → buy → sell，
 *   量「在同一家店把這件貨買下，立刻賣回」實拿（扣交易稅後）比付出的多不多。每家店的每一列非裝備貨各掃兩種：
 *   買 1 件立刻賣回；把整列買光（架上不再有這件貨）再賣回 1 件。
 * 情境：議價加成 1.00／1.15／1.40（用口才撥到該加成）；懸壺社核心（藥鋪買 ×0.8、藥材成藥收 ×1.2，用 route 修正器注入）＋1.15；
 *   最寬（所有店買 ×0.8、收 ×1.2）＋1.40。每列一局新開（不讓熟練成長影響下一列）。
 *   DEV-FAME-b：AUDIT_FAME=1 時多載人事與名聲，兵甲也掃（只掃「買 1 件」；買下時寫上作者，賣回吃作者身價）。
 */
'use strict';
const A = require('./audit_lib');
const DAY = +(process.argv[2] || 1);

const SCEN = [
  { name: 'priceBonus 1.00', kou: 10 },
  { name: 'priceBonus 1.15', kou: 25 },
  { name: 'priceBonus 1.40', kou: 50 },
  { name: '懸壺社核心＋1.15', kou: 25, buy: (c) => (c.B.type === 'apoth' ? 0.8 : 1), sell: (c, D) => (c.B.type === 'apoth' && ['herb', 'potion'].includes(D.ITEM_CLASS[c.it.k]) ? 1.2 : 1) },
  { name: '最寬（全店買 ×0.8、收 ×1.2）＋1.40', kou: 50, buy: () => 0.8, sell: () => 1.2 },
  // DEV-NPC-B1（SPEC-NPC-B 14 第 7 項）：老交情＋恩人＋懸壺社藥師。這支工具不載 npc／favor，用修正器注入同樣的倍率：
  // 地方的店（非天星、非破曉）被好感與關係壓到下限 ×0.90，藥鋪再乘行會 ×0.8 ＝ ×0.72；藥鋪收藥材成藥 ×1.2
  { name: '老交情＋恩人＋藥師（地方的店 ×0.90、藥鋪 ×0.72、藥鋪收 ×1.2）＋1.40', kou: 50,
    buy: (c) => (c.B.faction === 'star' || c.B.faction === 'dawn' ? 1 : c.B.type === 'apoth' ? 0.72 : 0.9),
    sell: (c, D) => (c.B.type === 'apoth' && ['herb', 'potion'].includes(D.ITEM_CLASS[c.it.k]) ? 1.2 : 1) },
];

function game(sc, seed) {
  const { W, G } = A.fresh(seed || 1129);
  const TM = W.SHL_TIME, D = W.SHL_DATA;
  if (sc.buy) TM.mod('route.buyMult', (c) => sc.buy(c, D));
  if (sc.sell) TM.mod('route.sellMult', (c) => sc.sell(c, D));
  const S = G.state; S.attr.kou = sc.kou; S.silver = 100000;
  return { W, G, S, D };
}
function enter(G, S, D, bid) {
  const B = D.BUILDINGS[bid];
  S.scene = 'town'; S.loc = B.place; S.townTab = null; S.dead = null;
  S.t = (DAY - 1) * 1440 + 720; // 正午，店都開著
  G.setTab(bid);
  return S.townTab === bid;
}
const rows = [];
SCEN.forEach((sc) => {
  const { G, S, D } = game(sc);
  const shops = Object.keys(D.BUILDINGS).filter((bid) => D.BUILDINGS[bid].buys && S.shops[bid] && S.shops[bid].length);
  shops.forEach((bid) => {
    const n0 = (S.shops[bid] || []).length;
    for (let i = 0; i < n0; i++) {
      ['one', 'all'].forEach((mode) => {
        const g = game(sc); if (!enter(g.G, g.S, g.D, bid)) return;
        const row = g.G.shopRows()[i]; if (!row || (row.it.k === 'eq' && !(process.env.AUDIT_FAME && mode === 'one')) || g.G.rowLocked(row)) return; // DEV-FAME-b：AUDIT_FAME=1 時兵甲也掃（買下寫上作者、身價 ×1.05 起）
        g.S.pack = new Array(g.G.bagCap()).fill(null);
        const k = row.it.k, stock = row.stock, qty = mode === 'all' ? stock : 1;
        g.G.selectShop(i); g.G.setQty(qty - 1);
        const s0 = g.S.silver; g.G.buy(); const paid = s0 - g.S.silver; if (!paid) return;
        const bought = mode === 'all' ? stock : 1, unit = paid / bought;
        const slot = g.S.pack.findIndex((x) => x && x.k === k); if (slot < 0) return;
        const shown = g.G.sellPrice(g.S.pack[slot]), nm = k === 'eq' ? g.S.pack[slot].eq.name : D.ITEMS[k].name;
        const s1 = g.S.silver; g.G.sell(slot, 1); const got = g.S.silver - s1;
        const left = g.G.shopRows().some((r) => r.it.k === k);
        rows.push({ sc: sc.name, bid, shop: D.BUILDINGS[bid].name, item: nm, mode, unit, got, shown, left, profit: got - unit });
      });
    }
  });
});
const win = rows.filter((r) => r.profit > 0);
console.log('# 同店買進賣回掃描（遊戲內實際 buy／sell；第 ' + DAY + ' 日）\n');
console.log('掃了 ' + rows.length + ' 組（' + SCEN.length + ' 種情境 × 每家店每列非裝備貨 × 買 1 件／買光）；賺錢的 ' + win.length + ' 組。\n');
console.log('| 情境 | 組數 | 賺錢的組數 | 其中「買光後賣回」 |'); console.log('| --- | --- | --- | --- |');
SCEN.forEach((sc) => { const a = rows.filter((r) => r.sc === sc.name), w = a.filter((r) => r.profit > 0); console.log('| ' + sc.name + ' | ' + a.length + ' | ' + w.length + ' | ' + w.filter((r) => r.mode === 'all').length + ' |'); });
if (win.length) {
  console.log('\n| 情境 | 店 | 貨 | 方式 | 買價（每件） | 賣回實拿 | 一件賺 |'); console.log('| --- | --- | --- | --- | --- | --- | --- |');
  win.forEach((r) => console.log('| ' + r.sc + ' | ' + r.shop + ' | ' + r.item + ' | ' + (r.mode === 'all' ? '買光' : '買 1') + ' | ' + r.unit + ' | ' + r.got + ' | ' + Math.round(r.profit * 100) / 100 + ' |'));
}
const worst = rows.reduce((a, r) => (a && a.profit >= r.profit ? a : r), null);
if (worst) console.log('\n最接近打平的一組：' + worst.sc + '・' + worst.shop + '・' + worst.item + '（' + (worst.mode === 'all' ? '買光' : '買 1') + '）買 ' + worst.unit + '、賣回實拿 ' + worst.got + '（' + Math.round(worst.profit * 100) / 100 + '）');
