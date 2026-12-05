#!/usr/bin/env node
/* 《山海錄》生活系統列舉（二）：烹食與打造（SPEC-CRAFT-2 第 6 節 M-1、M-2、M-3）
 * 烹食：列舉「材料 × 調味 × 工法」的單材料（1–3 件）與雙材料（各 1–2 件）組合，看每件材料換到多少飽食與增益、
 *       買料做菜再賣是不是穩賺、自由做有沒有比照食譜還強的。
 * 打造：列舉每張凡樣、良樣 × 礦料（單一種或兩種混，件數從用料到 8 件，凡品與良品）× 淬火 × 工法，
 *   M-1 自己打的裝備比撿到的同稀有度裝備強多少（主數值的加成％，加上詞綴期望）；
 *   M-2 挖礦 → 打造 → 賣的每小時收入，對照「挖礦直接賣礦」與「買生鐵來打」。
 * 用法：node tools/craft2_enum.js [--top 12]
 * 只讀資料與引擎，不開瀏覽器、不改存檔。稀有度用解析的期望值（不擲骰）。
 */
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const TOP = +opt('top', 12);
global.window = global;
global.document = undefined;
['js/data.js', 'js/craft_data.js', 'js/craft_cook.js', 'js/craft_forge.js', 'js/wild_data.js', 'js/craft.js'].forEach((f) => { eval(fs.readFileSync(path.join(ROOT, f), 'utf8')); }); // eslint-disable-line no-eval
const D = window.SHL_DATA, CR = window.SHL_CRAFT;
const out = [];
const p = (s) => out.push(s);
const f1 = (x) => Math.round(x * 10) / 10;
const avg = (k) => ((D.PRICES.huiyao[k] || 0) + (D.PRICES.duyin[k] || 0)) / 2;
const buy = {};
Object.values(D.BUILDINGS).forEach((B) => [].concat(B.stock || [], B.pool || [], B.fixed || []).forEach((row) => { const [k, pr] = row; if (D.ITEMS[k] && (!buy[k] || pr < buy[k])) buy[k] = pr; }));
let errors = 0;

// ================= 烹食 =================
{
  const SK = 'peng', T = CR.K(SK), mats = Object.keys(T.mats), rows = [];
  const run = (input) => T.leadOrder.forEach((lead) => T.methodOrder.forEach((method) => {
    try {
      const inp = input.map((x) => ({ k: x.k, q: D.ITEMS[x.k].grade || 'white', n: x.n }));
      const res = CR.compute(SK, inp, lead, method);
      const R = CR.matches(SK, res, inp).find((r) => r.grade !== 'gu') || null;
      const grade = R && T.recipeGrades[R.grade].floor === 'blue' ? 'blue' : 'white';
      const P = CR.product(SK, res, R, grade, [], null);
      const u = P.m.use, L = T.leads[lead];
      const cost = inp.every((x) => buy[x.k]) ? inp.reduce((a, x) => a + buy[x.k] * x.n, 0) + (L.item ? buy[L.item] || 0 : 0) : null;
      const sell = (R && R.out && D.PRICES.huiyao[R.out] !== undefined ? avg(R.out) : P.m.val) * D.RARITY[grade].mult * (R ? 1 : T.N.freePrice);
      rows.push({ input: inp.map((x) => D.ITEMS[x.k].name + (x.n > 1 ? '×' + x.n : '')).join('＋'), lead: L.name, method: T.methods[method].name, name: P.m.name, named: !!R, tier: res.tier || '雜',
        count: res.count, food: u.food || 0, cold: u.cold || 0, bw: u.bw || 0, br: u.br || 0, bx: u.bx || 0, bn: u.bn || 0, mins: u.mins || 0, fx: CR.fxLines(SK, P.m).join('、'), sell: f1(sell), cost });
    } catch (e) { errors++; console.error('錯誤', input.map((x) => x.k).join('+'), lead, method, e.message); }
  }));
  mats.forEach((a) => [1, 2, 3].forEach((n) => run([{ k: a, n }])));
  for (let i = 0; i < mats.length; i++) for (let j = i + 1; j < mats.length; j++) [1, 2].forEach((na) => [1, 2].forEach((nb) => run([{ k: mats[i], n: na }, { k: mats[j], n: nb }])));
  p('# 烹食列舉（' + rows.length + ' 組；材料全凡品，異獸肉用良品）');
  const ref = rows.find((r) => r.name === '烤肉乾糧' && r.input === '生肉' && r.lead === '無');
  p('基準：烤肉乾糧（生肉 ×1、營火、烤）食 +' + (ref ? ref.food : '?') + '，賣 ' + (ref ? ref.sell : '?'));
  p('\n## 每件材料換到的飽食（前 ' + TOP + '）');
  rows.filter((r) => r.food > 0).sort((a, b) => b.food / b.count - a.food / a.count).slice(0, TOP).forEach((r) => p('- ' + r.input + '＋' + r.lead + '・' + r.method + ' → ' + r.name + '（' + r.tier + (r.named ? '・食譜' : '') + '）食 +' + r.food + '，每件 ' + f1(r.food / r.count)));
  p('\n## 增益最強（暖：寒意累積每時 −；補：每時命 +；鮮：露宿回復 +％）');
  [['bw', '暖'], ['br', '補'], ['bx', '鮮']].forEach(([k, nm]) => {
    const top = rows.filter((r) => r[k] > 0).sort((a, b) => b[k] * b.mins - a[k] * a.mins).slice(0, 3);
    p('- ' + nm + '：' + top.map((r) => r.input + '＋' + r.lead + '・' + r.method + ' → ' + r.name + ' ' + r.fx).join('；'));
  });
  const freeBeat = rows.filter((r) => !r.named && ref && r.food / r.count > ref.food * 1.0);
  p('自由做每件材料的飽食超過烤肉乾糧（35／件）：' + freeBeat.length + ' 組' + (freeBeat.length ? '：' + freeBeat.slice(0, 5).map((r) => r.input + '・' + r.method + ' +' + r.food).join('；') : ''));
  const arb = rows.filter((r) => r.cost !== null).map((r) => Object.assign({ gain: f1(r.sell - r.cost) }, r)).sort((a, b) => b.gain - a.gain);
  p('\n## 買料做菜再賣（前 5）');
  arb.slice(0, 5).forEach((r) => p('- ' + r.input + '＋' + r.lead + '・' + r.method + ' → ' + r.name + '：成本 ' + r.cost + '、賣 ' + r.sell + '、差 ' + r.gain));
  p('穩賺（賣價 > 成本）：' + arb.filter((r) => r.gain > 0).length + ' 組；最大差 ' + (arb[0] ? arb[0].gain : 0) + ' 兩（每做一次 1 小時，借灶另付 1 兩）');
}

// ================= 打造 =================
{
  const SK = 'duan', T = CR.K(SK), N = T.N;
  const ores = ['ore_fe', 'pig_iron', 'ore_cu', 'bog_iron', 'ore_xs', 'bone_relic'];
  const leads = T.leadOrder, methods = T.methodOrder;
  // 礦料的機會成本：在鐵鋪直接賣（礦石加價 15%，兩鎮平均）；生鐵買得到（市集 5 兩）
  const oreSell = (k) => avg(k) * 1.15;
  const leadCost = { water: 0, veg_oil: buy.veg_oil || 3, snow_water: 1, beast_blood: 2 };
  // 稀有度期望（rollGrade 的解析版：強度分布 → 再看升一級的機率 → 圖樣保底；工法封頂）
  function gradeDist(res, R) {
    const dist = Object.assign({ white: 0, blue: 0, rare: 0 }, T.tierGrade[res.tier] || { white: 1 });
    const M = T.methods[res.method];
    const up = Math.min(1, (0 + res.rareMats * N.upRareMat + (res.pts.ling || 0) * N.upLing) * (M.upMul || 1));
    const maxG = M.maxGrade || T.maxGrade;
    const o = { white: dist.white * (1 - up), blue: dist.blue * (1 - up) + dist.white * up, rare: dist.rare + dist.blue * up };
    if (maxG === 'white') return { white: 1, blue: 0, rare: 0 };
    if (maxG === 'blue') return { white: o.white, blue: o.blue + o.rare, rare: 0 };
    return o;
  }
  // 詞綴期望：每條取區間中值；條數取 RARITY.affix 的平均
  const affMid = (k) => (D.AFFIXES[k].r[0] + D.AFFIXES[k].r[1]) / 2;
  function mainScore(B) { return B.dmg ? (B.dmg[0] + B.dmg[1]) / 2 : B.armor || 0; }
  // 詞綴對主數值的貢獻（傷害類詞綴＋護甲詞綴），裝備的期望（撿到的：均勻抽；自己打的：偏移）
  function affixGain(B, grade, bias) {
    const pool = Object.keys(D.AFFIXES).filter((k) => !(k === 'dmg' && !B.dmg && B.slot !== 'ring' && B.slot !== 'amulet' && B.slot !== 'gloves'));
    const [lo, hi] = D.RARITY[grade].affix, n = (lo + hi) / 2;
    const w = pool.map((k) => (bias && bias[k] ? N.biasW : 1)), tot = w.reduce((a, b) => a + b, 0);
    let g = 0;
    pool.forEach((k, i) => { const pk = (w[i] / tot) * n; if (B.dmg && k === 'dmg') g += pk * affMid(k); if (B.dmg && k === 'dmgp') g += (pk * affMid(k) / 100) * mainScore(B); if (!B.dmg && k === 'armor') g += pk * affMid(k); });
    return g;
  }
  const rows = [];
  const pats = T.recipes.filter((R) => (R.grade === 'fan' || R.grade === 'liang') && R.base);
  pats.forEach((R) => {
    const extra = R.items || {};
    const combos = [];
    ores.forEach((a) => { for (let n = R.minCount; n <= 8 - Object.keys(extra).length; n++) combos.push([[a, n, 'white']]); });
    // 良品礦料：現在挖礦不出品級（只有藥材有），先只假設良品粗鐵（之後探脈、礦坑稀有那一包才會有）；生鐵是市集貨，沒有良品
    ['ore_fe'].forEach((a) => { for (let n = R.minCount; n <= 8 - Object.keys(extra).length; n++) combos.push([[a, n, 'blue']]); });
    for (let i = 0; i < ores.length; i++) for (let j = i + 1; j < ores.length; j++) for (let na = 1; na < 8; na++) for (let nb = 1; na + nb <= 8 - Object.keys(extra).length; nb++) if (na + nb >= R.minCount) combos.push([[ores[i], na, 'white'], [ores[j], nb, 'white']]);
    combos.forEach((cb) => leads.forEach((lead) => methods.forEach((method) => {
      try {
        const inp = cb.map(([k, n, q]) => ({ k, n, q })).concat(Object.keys(extra).map((k) => ({ k, n: extra[k], q: 'white' })));
        const res = CR.compute(SK, inp, lead, method);
        if (CR.misses(SK, R, res, inp, { picked: true }).length) return;
        const B0 = D.BASES[R.base], ov = T.over(res), fx = T.stats(B0, ov), B = Object.assign({}, B0, fx);
        const gd = gradeDist(res, R);
        const bias = {}; Object.keys(T.eqBias).forEach((pp) => { if (ov[pp] > 0) T.eqBias[pp].forEach((a) => { bias[a] = true; }); });
        const eVal = Object.keys(gd).reduce((a, g) => a + gd[g] * Math.floor(B.val * D.RARITY[g].mult * 0.6), 0);
        const mined = cb.filter(([k]) => k !== 'pig_iron').reduce((a, [, n]) => a + n, 0);
        const matCost = cb.reduce((a, [k, n, q]) => a + (k === 'pig_iron' ? (buy.pig_iron || 5) : oreSell(k)) * n * (q === 'blue' ? D.RARITY.blue.mult : 1), 0) + Object.keys(extra).reduce((a, k) => a + avg(k) * extra[k], 0);
        const cost = matCost + leadCost[lead] + T.stations[0].fee;
        const hours = T.methods[method].hours + mined * 2; // 挖一塊礦 2 小時（不計熟練加成與多挖）
        const boughtOnly = cb.every(([k, , q]) => k === 'pig_iron' && q === 'white');
        rows.push({ R, input: cb.map(([k, n, q]) => D.ITEMS[k].name + (q === 'blue' ? '（良）' : '') + '×' + n).join('＋') + Object.keys(extra).map((k) => '＋' + D.ITEMS[k].name).join(''), lead: T.leads[lead].name, method: T.methods[method].name,
          tier: res.tier, gd, fx, B, B0, bonus: mainScore(B) / mainScore(B0) - 1, wtCut: 1 - B.wt / B0.wt, affF: affixGain(B, 'blue', bias), affL: affixGain(B0, 'blue', null), eVal, cost, profit: eVal - cost, hours, perH: (eVal - cost) / T.methods[method].hours, boughtOnly, sha: res.pts.sha || 0, count: res.count });
      } catch (e) { errors++; console.error('錯誤', R.id, cb.join(';'), lead, method, e.message); }
    })));
  });
  p('\n# 打造列舉（' + rows.length + ' 組可照圖樣打的組合；凡樣 ' + pats.filter((R) => R.grade === 'fan').length + ' 張、良樣 ' + pats.filter((R) => R.grade === 'liang').length + ' 張）');
  // M-4 基準配方
  const base = pats.map((R) => rows.find((r) => r.R === R && r.input === '粗鐵×' + R.minCount + Object.keys(R.items || {}).map((k) => '＋' + D.ITEMS[k].name).join('') && r.lead === '水' && r.method === '細鍛'));
  p('M-4 基準配方（凡樣／良樣＋剛好用料的凡品粗鐵＋水＋細鍛）數值加成為零：' + base.filter((r) => r && !Object.keys(r.fx).length && r.gd.white === 1).length + '/' + pats.length + ' 張');
  p('\n## M-1 自己打的比撿到的強多少（主數值＝武器平均傷害或護甲；稀有度同為良品）');
  pats.forEach((R) => {
    const rs = rows.filter((r) => r.R === R); if (!rs.length) return;
    const best = rs.slice().sort((a, b) => b.bonus - a.bonus)[0];
    const B0 = best.B0, s0 = mainScore(B0);
    const forged = mainScore(best.B) + best.affF, looted = s0 + best.affL;
    p('- ' + R.name + '：礦性加成最多 +' + Math.round(best.bonus * 100) + '%（' + best.input + '＋' + best.lead + '・' + best.method + '）；良品期望主數值 自己打 ' + f1(forged) + ' vs 撿到 ' + f1(looted) + '（' + (forged >= looted ? '+' : '') + Math.round((forged / looted - 1) * 100) + '%）' + (best.wtCut > 0 ? '；最輕 −' + Math.round(Math.max(...rs.map((r) => r.wtCut)) * 100) + '% 重' : ''));
  });
  const maxB = Math.max(...rows.map((r) => r.bonus));
  p('全部組合主數值加成上限：+' + Math.round(maxB * 100) + '%（單一數值上限 ' + Math.round(N.cap * 100) + '%）');
  p('\n## M-2 打了再賣的收入（期望賣價 − 材料機會成本 − 淬火 − 爐火費；礦料機會成本＝在鐵鋪直接賣的價，生鐵＝市集買價）');
  const bought = rows.filter((r) => r.boughtOnly).sort((a, b) => b.profit - a.profit);
  p('買生鐵來打（不挖礦）、最賺的 ' + Math.min(TOP, bought.length) + ' 組：');
  bought.slice(0, TOP).forEach((r) => p('- ' + r.R.name + '：' + r.input + '＋' + r.lead + '・' + r.method + '（' + r.tier + '；良品 ' + Math.round(r.gd.blue * 100) + '%、稀有 ' + Math.round(r.gd.rare * 100) + '%）成本 ' + f1(r.cost) + '、期望賣 ' + f1(r.eVal) + '、淨 ' + f1(r.profit) + '（每小時 ' + f1(r.perH) + '）'));
  p('買生鐵來打而淨賺 > 0：' + bought.filter((r) => r.profit > 0).length + '/' + bought.length + ' 組');
  const minedRows = rows.filter((r) => !r.boughtOnly).sort((a, b) => b.profit - a.profit);
  p('\n用挖來的礦打（比直接賣礦多賺多少；每小時含挖礦時間）前 ' + TOP + '：');
  minedRows.slice(0, TOP).forEach((r) => p('- ' + r.R.name + '：' + r.input + '＋' + r.lead + '・' + r.method + '（' + r.tier + '）比直接賣礦多 ' + f1(r.profit) + ' 兩、期望賣 ' + f1(r.eVal) + '；含挖礦共 ' + r.hours + ' 小時 → 每小時 ' + f1((r.eVal - r.cost + (r.cost - leadCostOf(r) - 3)) / r.hours)));
  function leadCostOf(r) { return leadCost[Object.keys(T.leads).find((k) => T.leads[k].name === r.lead)] || 0; }
  const oreH = ['ore_fe', 'ore_cu', 'ore_xs', 'bog_iron'].map((k) => D.ITEMS[k].name + ' ' + f1(oreSell(k) / 2)).join('、');
  p('對照：挖礦直接在鐵鋪賣，每小時 ' + oreH + ' 兩（一塊 2 小時，不計熟練與多挖）');
}
console.log(out.join('\n'));
process.exit(errors ? 1 : 0);
