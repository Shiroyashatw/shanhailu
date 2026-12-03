#!/usr/bin/env node
/* num-shl-shop-econ：皮匠收樹皮的 sellPrice（main 的 js/game.js sellPrice，原封不動呼叫）
 * 用法：node sim/shop-econ/bark.js
 * 1) main 現況：皮匠（hy_leather，buys＝['beast']）對樹皮的 sellPrice；天星分號（收全部）對樹皮的 sellPrice。
 * 2) 規則若改成「皮匠也收樹皮」：只在本程序記憶體裡把樹皮歸到皮匠收的類別（ITEM_CLASS.bark＝'beast'），
 *    再呼叫同一支 sellPrice，量 floor(1 × 1.15 × b) 以及 sellPrice 的 Math.max(1, …) 下限之後的實際整數。不改任何檔、不改基準價。 */
'use strict';
const L = require('./lib');
const BS = [[0.7, -20], [1.0, 10], [1.15, 25], [1.4, 50]];
const rows = [];
BS.forEach(([b, kou]) => {
  const { W, G } = L.fresh(1129), S = G.state, D = W.SHL_DATA;
  S.attr.kou = kou; S.t = 720; S.scene = 'town'; S.loc = 'huiyao';
  const at = (bid) => { S.townTab = null; G.setTab(bid); return S.townTab === bid ? G.sellPrice({ k: 'bark', n: 1 }) : null; };
  const mainLeather = at('hy_leather'), mainMarket = at('hy_market');
  const cls0 = D.ITEM_CLASS.bark; D.ITEM_CLASS.bark = 'beast';
  const ruleLeather = at('hy_leather');
  D.ITEM_CLASS.bark = cls0;
  rows.push({ b, priceBonus: G._k.priceBonus(), base: D.PRICES.huiyao.bark, buyMult: D.BUILDINGS.hy_leather.buyMult || 1.15, raw: Math.floor(D.PRICES.huiyao.bark * G._k.priceBonus() * 1.15 * 1e6) / 1e6, floorRaw: Math.floor(D.PRICES.huiyao.bark * G._k.priceBonus() * 1.15), leatherMain: mainLeather, marketMain: mainMarket, leatherIfBuysBark: ruleLeather, leatherBuys: JSON.stringify(D.BUILDINGS.hy_leather.buys), barkClass: String(cls0) });
});
L.csv('bark_sellprice.csv', rows);
console.log(JSON.stringify(rows, null, 1));
