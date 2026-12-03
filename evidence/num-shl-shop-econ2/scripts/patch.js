/* num-shl-shop-econ2：harness 覆寫（只在本程序記憶體裡改 js/game.js、js/black.js 的原始碼字串再編譯；磁碟上的檔一字不改）
 * 開關：環境變數 SHL_PATCH＝逗號清單（預設 'q6,stealC'；'none'＝完全不覆寫＝main 原樣）
 *   q6     ：裝備的 sellPrice 也套 resaleCap＝floor(該店現行買價 × 0.8)。裝備身分＝同 eq.base（具體品名）且架上那件品級 ≥ 賣的這件；
 *            今天上架過但已賣光的裝備另記在 S.listedEq（restockShops 時記下，與 S.listed 同一時點；不放進 S.listed，以免 route_forge.js 讀到裝備）。
 *   stealC ：Q-STEAL C——SHL_BLACK.steal() 裡 L.act('steal') 只在這次被發現（det）才呼叫；告發（npcb.js）不動。
 * 每條替換都要恰好命中一次，否則丟例外（防止 main 前進後默默不套）。 */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const ON = new Set((process.env.SHL_PATCH === undefined ? 'q6,stealC' : process.env.SHL_PATCH).split(',').filter((x) => x && x !== 'none'));
const once = (src, a, b, tag) => { const n = src.split(a).length - 1; if (n !== 1) throw new Error('patch ' + tag + ' 命中 ' + n + ' 次'); return src.replace(a, () => b); };
const P = {
  'game.js': (s) => {
    if (!ON.has('q6')) return s;
    // 1) restockShops：另記今天上架過的裝備列（深拷貝，含 eq.base／rarity；買價照 buyPrice(row) 重算）
    s = once(s,
      "Object.keys(S.shops).forEach((bid) => { S.listed[bid] = (S.shops[bid] || []).filter((r) => r.it.k !== 'eq').map((r) => ({ it: { k: r.it.k, q: r.it.q }, price: r.price, rep: r.rep })); });",
      "Object.keys(S.shops).forEach((bid) => { S.listed[bid] = (S.shops[bid] || []).filter((r) => r.it.k !== 'eq').map((r) => ({ it: { k: r.it.k, q: r.it.q }, price: r.price, rep: r.rep })); });\n    S.listedEq = {}; Object.keys(S.shops).forEach((bid) => { S.listedEq[bid] = (S.shops[bid] || []).filter((r) => r.it.k === 'eq').map((r) => ({ it: JSON.parse(JSON.stringify(r.it)), price: r.price, rep: r.rep })); }); /* HARNESS Q6 */",
      'listedEq');
    // 2) sellPrice 裝備路徑：先算原值，在店裡再取 min(原值, resaleCap)，最後 Math.max(1, …)（與非裝備同順序）
    s = once(s,
      "if (it.k === 'eq') return Math.max(1, Math.floor(eqValue(it.eq) * 0.6 * bonus * m * (inShop && ROUTE ? ROUTE.sellMult(it, B) : 1)));",
      "if (it.k === 'eq') { let ve = Math.floor(eqValue(it.eq) * 0.6 * bonus * m * (inShop && ROUTE ? ROUTE.sellMult(it, B) : 1)); if (inShop) { const ce = resaleCap(it); if (ce !== null) ve = Math.min(ve, ce); } return Math.max(1, ve); } /* HARNESS Q6 */",
      'sellPriceEq');
    // 3) resaleCap 裝備分支
    s = once(s,
      "if (it.k === 'eq' || !S.townTab) return null;",
      "if (!S.townTab) return null;\n    if (it.k === 'eq') { /* HARNESS Q6 */\n      const le = (S.listedEq && S.listedEq[S.townTab]) || [], re = shopRows().filter((r) => r && r.it && r.it.k === 'eq').concat(le), ge = D.RARITY[it.eq.rarity].mult; let ce = null;\n      re.forEach((row) => { if (row.it.eq.base !== it.eq.base || D.RARITY[row.it.eq.rarity].mult < ge) return; const c = Math.floor(buyPrice(row) * RESALE_CAP); ce = ce === null ? c : Math.min(ce, c); });\n      return ce; }",
      'resaleCapEq');
    return s;
  },
  'black.js': (s) => {
    if (!ON.has('stealC')) return s;
    s = once(s, "    L.act('steal', { jur: 'none', bld: bid || undefined });\n", "    /* HARNESS Q-STEAL C：移到 det 判定之後 */\n", 'actMove');
    s = once(s, "    if (det) {\n      if (drugged) { L.act('drug_spiked'", "    if (det) {\n      L.act('steal', { jur: 'none', bld: bid || undefined }); /* HARNESS Q-STEAL C：只有被發現才記偷竊善惡 */\n      if (drugged) { L.act('drug_spiked'", 'actDet');
    return s;
  },
};
const JS = path.resolve(__dirname, '../../../js');
const orig = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  const f = path.basename(filename);
  if (path.dirname(filename) === JS && P[f]) { const src = P[f](fs.readFileSync(filename, 'utf8')); return m._compile(src, filename); }
  return orig(m, filename);
};
module.exports = { ON: [...ON] };
