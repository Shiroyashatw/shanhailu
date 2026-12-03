/* num-shl-steal-decay：harness 覆寫（只在本程序記憶體裡改 js/game.js、js/black.js、js/law.js 的原始碼字串再編譯；磁碟上的檔一字不改）
 * 沿用 num-shl-shop-econ2 的 patch.js 做法（Module._extensions['.js'] 掛鉤、每條替換恰好命中 1 次否則丟例外）。
 * 開關：環境變數 SHL_PATCH＝逗號清單（預設 'q6,stealC2'；'none'＝main 原樣）
 *   q6      ：與 econ2 相同——裝備 sellPrice 也套 resaleCap＝floor(該店現行買價 × 0.8)；身分＝eq.base 相同且架上品級倍率 ≥ 賣的這件
 *             （玩家自帶、未上架過的同款同品級裝備也受限）；當天上架過已賣光的裝備記在 S.listedEq。
 *   stealC  ：econ2 的版本（整個 L.act('steal') 移進 det 區塊）——只留作對照。
 *   stealC2 ：mumi 13:40 Q-STEAL C 細節。black.js 345 行的 L.act('steal') 拆成兩支：
 *             det（被發現，含偷失敗）→ 照現行呼叫 L.act('steal', {jur:'none', bld})（善惡 −2、law.deed seen:true → 好感 −5、誓約與世界計數……全照舊）；
 *             未被發現 → 不呼叫 act（善惡不動、不寫 karma.log），改直接發 TM.emit('law.deed', {id:'steal', seen:false, dk:0, loc, bld})：
 *               favor.js:103 `if (!e.seen) return` → 好感不扣；evil.js:331–337 不看 seen → 誓約 oath.do.steal、deedRefs 世界計數、scan() 照算；
 *               npcb3.js:209（只記 seen 的惡事）、fame.js、evil_hs.js、evil_qq.js、guide*.js 的行為見 assumptions.md。
 *             det 骰在 act 之前擲（同 econ2）；告發（npcb.js）不動。
 *   decay   ：通緝每日消退。law.js:340 decayOf(jur, inside) 改成回傳環境變數 SHL_DECAY（數字 k，每個 wday 的 dawn 日結扣 k，
 *             不分是否在管轄內、不看 Gmax）。SHL_DECAY 未設定時本開關不生效（＝main 公式 2.5−0.5·Gmax、在管轄內減半）。
 */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const ON = new Set((process.env.SHL_PATCH === undefined ? 'q6,stealC2' : process.env.SHL_PATCH).split(',').filter((x) => x && x !== 'none'));
const DECAY = process.env.SHL_DECAY === undefined || process.env.SHL_DECAY === '' || process.env.SHL_DECAY === 'main' ? null : +process.env.SHL_DECAY;
if (DECAY !== null && !(DECAY >= 0)) throw new Error('SHL_DECAY 不是數字：' + process.env.SHL_DECAY);
if (DECAY !== null) ON.add('decay');
if (ON.has('stealC') && ON.has('stealC2')) throw new Error('stealC 與 stealC2 只能擇一');
const once = (src, a, b, tag) => { const n = src.split(a).length - 1; if (n !== 1) throw new Error('patch ' + tag + ' 命中 ' + n + ' 次'); return src.replace(a, () => b); };
const ACT = "    L.act('steal', { jur: 'none', bld: bid || undefined });\n";
const DET = "    if (det) {\n      if (drugged) { L.act('drug_spiked'";
const P = {
  'game.js': (s) => {
    if (!ON.has('q6')) return s;
    s = once(s,
      "Object.keys(S.shops).forEach((bid) => { S.listed[bid] = (S.shops[bid] || []).filter((r) => r.it.k !== 'eq').map((r) => ({ it: { k: r.it.k, q: r.it.q }, price: r.price, rep: r.rep })); });",
      "Object.keys(S.shops).forEach((bid) => { S.listed[bid] = (S.shops[bid] || []).filter((r) => r.it.k !== 'eq').map((r) => ({ it: { k: r.it.k, q: r.it.q }, price: r.price, rep: r.rep })); });\n    S.listedEq = {}; Object.keys(S.shops).forEach((bid) => { S.listedEq[bid] = (S.shops[bid] || []).filter((r) => r.it.k === 'eq').map((r) => ({ it: JSON.parse(JSON.stringify(r.it)), price: r.price, rep: r.rep })); }); /* HARNESS Q6 */",
      'listedEq');
    s = once(s,
      "if (it.k === 'eq') return Math.max(1, Math.floor(eqValue(it.eq) * 0.6 * bonus * m * (inShop && ROUTE ? ROUTE.sellMult(it, B) : 1)));",
      "if (it.k === 'eq') { let ve = Math.floor(eqValue(it.eq) * 0.6 * bonus * m * (inShop && ROUTE ? ROUTE.sellMult(it, B) : 1)); if (inShop) { const ce = resaleCap(it); if (ce !== null) ve = Math.min(ve, ce); } return Math.max(1, ve); } /* HARNESS Q6 */",
      'sellPriceEq');
    s = once(s,
      "if (it.k === 'eq' || !S.townTab) return null;",
      "if (!S.townTab) return null;\n    if (it.k === 'eq') { /* HARNESS Q6 */\n      const le = (S.listedEq && S.listedEq[S.townTab]) || [], re = shopRows().filter((r) => r && r.it && r.it.k === 'eq').concat(le), ge = D.RARITY[it.eq.rarity].mult; let ce = null;\n      re.forEach((row) => { if (row.it.eq.base !== it.eq.base || D.RARITY[row.it.eq.rarity].mult < ge) return; const c = Math.floor(buyPrice(row) * RESALE_CAP); ce = ce === null ? c : Math.min(ce, c); });\n      return ce; }",
      'resaleCapEq');
    return s;
  },
  'black.js': (s) => {
    if (ON.has('stealC')) {
      s = once(s, ACT, "    /* HARNESS econ2 Q-STEAL C：移到 det 判定之後 */\n", 'actMove');
      s = once(s, DET, "    if (det) {\n      L.act('steal', { jur: 'none', bld: bid || undefined }); /* HARNESS econ2 */\n      if (drugged) { L.act('drug_spiked'", 'actDet');
    }
    if (ON.has('stealC2')) {
      s = once(s, ACT, "    /* HARNESS Q-STEAL C2：act 拆開，見 det 判定之後 */\n", 'actMove2');
      s = once(s, DET,
        "    if (det) L.act('steal', { jur: 'none', bld: bid || undefined }); /* HARNESS Q-STEAL C2：被發現＝照現行 */\n" +
        "    else TM.emit('law.deed', { id: 'steal', seen: false, dk: 0, loc: s.loc, bld: bid || null, road: null, victim: null }); /* HARNESS Q-STEAL C2：沒被發現＝善惡、好感不扣，誓約／世界計數照算 */\n" +
        DET, 'actSplit');
    }
    return s;
  },
  'law.js': (s) => {
    if (!ON.has('decay')) return s;
    return once(s,
      "function decayOf(jur, inside) { const d = L.DECAY.a - L.DECAY.k * gmax(jur); return inside ? d / 2 : d; }",
      "function decayOf(jur, inside) { return " + JSON.stringify(DECAY) + "; } /* HARNESS decay：每 wday 日結 W −k（不分管轄內外） */",
      'decayOf');
  },
};
const JS = path.resolve(__dirname, '../../../js');
const orig = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  const f = path.basename(filename);
  if (path.dirname(filename) === JS && P[f]) { const src = P[f](fs.readFileSync(filename, 'utf8')); return m._compile(src, filename); }
  return orig(m, filename);
};
module.exports = { ON: [...ON], DECAY };
