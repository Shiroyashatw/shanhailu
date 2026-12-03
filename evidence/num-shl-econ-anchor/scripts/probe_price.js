#!/usr/bin/env node
/* 各提交在灰窯藥鋪／天星分號的收購價（sellPrice）、架上價（buyPrice）、resaleCap 是否存在、袋容量。第 1 天 12:00，種子 1129，常人、議價 0。
 * 用法：node probe_price.js <檢出目錄> */
'use strict';
const path = require('path');
const A = require(path.join(path.resolve(process.argv[2]), 'tools/audit_lib.js'));
const { W, G } = A.fresh(1129), S = G.state, D = W.SHL_DATA;
S.t = 720; S.scene = 'town'; S.loc = 'huiyao';
const keys = ['herb_zx', 'leaf_qx', 'vine_du', 'blood_moss', 'hide', 'meat', 'ore_fe'];
const out = { bagCap: G.bagCap ? G.bagCap() : null, rows: [] };
['hy_apoth', 'hy_market'].forEach((b) => {
  S.townTab = null; G.setTab(b); if (S.townTab !== b) return;
  const shelf = G.shopRows();
  keys.forEach((k) => {
    const row = shelf.find((r) => r.it.k === k);
    out.rows.push({ shop: b, k, sell: G.sellPrice({ k, n: 1 }), shelfBuy: row ? G.buyPrice(row) : null, basePrice: (D.PRICES.huiyao || {})[k] ?? null });
  });
});
out.innCost = G.innCost ? G.innCost() : null;
console.log(JSON.stringify(out));
