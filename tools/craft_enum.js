#!/usr/bin/env node
/* 《山海錄》生活系統列舉（SPEC-CRAFT 第 11 節 K-1、K-5）
 * 列舉「材料 × 藥引 × 火候」的單材料（1–3 件）與雙材料（各 1–2 件）組合（全部凡品），
 * 用 js/craft.js 的引擎算出每種成品的主性、強度、形態、名字、效果與估計賣價，再找：
 *   K-1 明顯過強：效果超過同類圖譜成品（金創藥水命 +30、回春丹命 +60…）太多、或便宜材料做出高強度的
 *   K-5 穩賺倒賣：買得到的材料（店裡有賣的）＋藥引買進來煉，成品賣價高過成本
 * 用法：node tools/craft_enum.js [--skill yao] [--csv 輸出檔] [--top 15]
 * 只讀資料與引擎，不開瀏覽器、不改存檔。
 */
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const SK = opt('skill', 'yao');
const TOP = +opt('top', 15);

// 在 Node 裡載入資料與引擎（它們是瀏覽器腳本，掛在 window 上）
global.window = global;
global.document = undefined;
['js/data.js', 'js/craft_data.js', 'js/craft_cook.js', 'js/craft_forge.js', 'js/wild_data.js', 'js/craft.js'] /* DEV-CRAFT2：烹食、打造的表也載入；打造另見 tools/craft2_enum.js */.forEach((f) => { eval(fs.readFileSync(path.join(ROOT, f), 'utf8')); }); // eslint-disable-line no-eval
const D = window.SHL_DATA, CD = window.SHL_CRAFT_DATA, CR = window.SHL_CRAFT;
const T = CR.K(SK);

// 行情：兩鎮平均（賣價）；買價：店鋪有上架的照最低上架價（含藥引）
const avg = (k) => ((D.PRICES.huiyao[k] || 0) + (D.PRICES.duyin[k] || 0)) / 2;
const buy = {};
Object.values(D.BUILDINGS).forEach((B) => [].concat(B.stock || [], B.pool || [], B.fixed || []).forEach((row) => { const [k, p] = row; if (D.ITEMS[k] && (!buy[k] || p < buy[k])) buy[k] = p; }));
const gradeMult = (q) => D.RARITY[q || 'white'].mult;
function sellOf(P) {
  const m = P.m, base = m.named && D.PRICES.huiyao[P.k] !== undefined ? avg(P.k) : m.val;
  return base * gradeMult(m.grade) * (m.named ? 1 : T.N.freePrice);
}
function matValue(input) { return input.reduce((a, x) => a + avg(x.k) * x.n * gradeMult(D.ITEMS[x.k].grade), 0); }
function matCost(input) { let c = 0; for (const x of input) { if (!buy[x.k]) return null; c += buy[x.k] * x.n; } return c; }

const mats = Object.keys(T.mats);
const rows = [];
let errors = 0;
function run(input) {
  T.leadOrder.forEach((lead) => T.methodOrder.forEach((method) => {
    try {
      const inp = input.map((x) => ({ k: x.k, q: D.ITEMS[x.k].grade || 'white', n: x.n }));
      const res = CR.compute(SK, inp, lead, method);
      const R = CR.matches(SK, res, inp).find((r) => r.grade !== 'gu') || null;
      const grade = R ? (T.recipeGrades[R.grade].floor === 'blue' ? 'blue' : 'white') : (res.tier === '強' ? 'blue' : res.tier === '極' ? 'rare' : 'white');
      const P = CR.product(SK, res, R, grade, [], null);
      if (!P.m.name) throw new Error('沒有名字');
      const leadItem = T.leads[lead].item;
      const cost = matCost(inp); const leadCost = leadItem ? buy[leadItem] || null : 0;
      rows.push({
        input: inp.map((x) => D.ITEMS[x.k].name + (x.n > 1 ? '×' + x.n : '')).join('＋'), lead: T.leads[lead].name, method: T.methods[method].name,
        name: P.m.name, named: !!R, main: res.main ? T.props[res.main].name : '雜', pts: res.main ? res.pts[res.main] : 0, tier: res.tier || '雜', form: T.forms[res.form].name, mode: P.m.mode,
        fx: CR.fxLines(SK, P.m).join('、'), hp: P.m.use.hp || 0, sell: Math.round(sellOf(P) * 10) / 10, matValue: Math.round((matValue(inp) + (leadItem ? avg(leadItem) : 0)) * 10) / 10,
        cost: cost === null || leadCost === null ? null : cost + leadCost, count: res.count,
      });
    } catch (e) { errors++; console.error('錯誤', input.map((x) => x.k + '×' + x.n).join('+'), lead, method, e.message); }
  }));
}
mats.forEach((a) => [1, 2, 3].forEach((n) => run([{ k: a, n }])));
for (let i = 0; i < mats.length; i++) for (let j = i + 1; j < mats.length; j++) [1, 2].forEach((na) => [1, 2].forEach((nb) => run([{ k: mats[i], n: na }, { k: mats[j], n: nb }])));

const out = [];
const p = (s) => out.push(s);
p('# 生活系統列舉：' + T.name + '（' + new Date().toISOString().slice(0, 10) + '）');
p('組合數：' + rows.length + '（單材料 1–3 件、雙材料各 1–2 件 × ' + T.leadOrder.length + ' 種藥引 × ' + T.methodOrder.length + ' 種火候；全部凡品）；例外：' + errors);
const byTier = {}; rows.forEach((r) => { byTier[r.tier] = (byTier[r.tier] || 0) + 1; });
p('強度分布：' + Object.keys(byTier).map((k) => k + ' ' + byTier[k]).join('、'));
const named = rows.filter((r) => r.named); p('照圖譜（含悟出）：' + named.length + ' 組；自由配：' + (rows.length - named.length) + ' 組');
const nm = {}; named.forEach((r) => { nm[r.name] = (nm[r.name] || 0) + 1; }); p('會對上的圖譜：' + Object.keys(nm).map((k) => k + ' ' + nm[k]).join('、'));
// K-1：回血量（每件材料）過強；同材料數的自由配回血超過金創藥水（+30）
p('\n## K-1 回血最強的組合（每件材料的回血量，前 ' + TOP + '）');
rows.filter((r) => r.hp > 0).sort((a, b) => b.hp / b.count - a.hp / a.count).slice(0, TOP).forEach((r) => p('- ' + r.input + '＋' + r.lead + '・' + r.method + ' → ' + r.name + '（' + r.tier + (r.named ? '・圖譜' : '') + '）命 +' + r.hp + '，每件 ' + (r.hp / r.count).toFixed(1)));
const freeOver = rows.filter((r) => !r.named && r.hp >= 30 && r.count <= 2);
p('自由配兩件以內就回血 ≥30（金創藥水的量）：' + freeOver.length + ' 組' + (freeOver.length ? '：' + freeOver.slice(0, 8).map((r) => r.input + '＋' + r.lead + ' → ' + r.name + ' +' + r.hp).join('；') : ''));
// K-1：對敵的藥效
p('\n## K-1 對敵（塗刃、撒）藥效最強的（前 ' + TOP + '）');
rows.filter((r) => r.mode === 'coat' || r.mode === 'throw').sort((a, b) => b.pts - a.pts).slice(0, TOP).forEach((r) => p('- ' + r.input + '＋' + r.lead + '・' + r.method + ' → ' + r.name + '：' + r.fx));
// K-5：買料煉藥再賣
p('\n## K-5 買進材料與藥引煉了再賣（店裡買得到的才算；賣價 − 成本，前 ' + TOP + '）');
const arb = rows.filter((r) => r.cost !== null).map((r) => Object.assign({ gain: Math.round((r.sell - r.cost) * 10) / 10 }, r)).sort((a, b) => b.gain - a.gain);
arb.slice(0, TOP).forEach((r) => p('- ' + r.input + '＋' + r.lead + '・' + r.method + ' → ' + r.name + '：成本 ' + r.cost + '、賣 ' + r.sell + '、差 ' + r.gain));
p('穩賺（賣價 > 成本）：' + arb.filter((r) => r.gain > 0).length + ' 組');
// K-5：自己採的材料，煉了比直接賣材料多賺多少（加工增值）
p('\n## 加工增值（成品賣價 ÷ 材料直接賣的價，前 ' + TOP + '）');
rows.filter((r) => r.matValue > 0).sort((a, b) => b.sell / b.matValue - a.sell / a.matValue).slice(0, TOP).forEach((r) => p('- ' + r.input + '＋' + r.lead + '・' + r.method + ' → ' + r.name + '：材料值 ' + r.matValue + '、成品 ' + r.sell + '（×' + (r.sell / r.matValue).toFixed(2) + '）'));
console.log(out.join('\n'));
const csv = opt('csv', null);
if (csv) {
  const head = ['input', 'lead', 'method', 'name', 'named', 'main', 'pts', 'tier', 'form', 'mode', 'fx', 'sell', 'matValue', 'cost'];
  fs.writeFileSync(csv, head.join(',') + '\n' + rows.map((r) => head.map((h) => JSON.stringify(r[h] === null ? '' : r[h])).join(',')).join('\n'));
  console.log('\nCSV：' + csv);
}
process.exit(errors ? 1 : 0);
