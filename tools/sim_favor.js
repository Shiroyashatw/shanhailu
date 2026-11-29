/* 《山海錄》DEV-FAVOR-a 地方好感粗算（SPEC-FAVOR 第 11 節待驗算第 1、2 項，以及第 10 節末「張數＋賞金倍率」）
 * 用法：node tools/sim_favor.js [種子數=200] [天數=120]
 * 不開瀏覽器：載入 js/favor_data.js、js/favor.js 的真規則（每日上限、聚落分給錨點、淡掉），時間與事件用小樁子代替；玩法是假設的，見各段註解。
 *   1. 升檔速度：三種玩法在灰窯經營，到熟面（15）、自己人（40）的天數中位數；120 日內到恩人（70）的比例
 *   2. 委託收入：恩人（張數 3→4、賞金 ×QUEST_PAY.grace）相對生面的每日倍數與多賺的兩數；門檻每日多賺 ≤ 35 兩
 */
'use strict';
const path = require('path');
const JS = path.join(__dirname, '../js');
const N = +(process.argv[2] || 200), DAYS = +(process.argv[3] || 120);
const r1 = (x) => Math.round(x * 10) / 10;
const median = (a) => { const b = a.filter((x) => x !== null).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };

// ---- 載入真規則（樁子：時間＝每 1440 分一日，事件不派發） ----
global.window = { SHL_DATA: {} };
require(path.join(JS, 'data.js'));
const D = global.window.SHL_DATA;
require(path.join(JS, 'favor_data.js'));
const K = { S: null, log() {}, dayOf: (t) => Math.floor(t / 1440) + 1, rnd: Math.random };
global.window.SHL = { _k: K, onEvent() {} };
global.window.SHL_TIME = { wdayOf: (t) => Math.floor(t / 1440), on() {}, emit() {} };
delete require.cache[require.resolve(path.join(JS, 'favor.js'))];
require(path.join(JS, 'favor.js'));
const F = global.window.SHL_FAVOR;

// 種子亂數（mulberry32）
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------------- 1. 升檔速度 ----------------
// 玩法（每日；「在灰窯」的日子才有加分，其他日子照規則淡）：
//   quest：每天在灰窯交 1 張委託；小事件每日 25% 介入成功 +1（規格 2.3 第一列）
//   heal：懸壺社社徒，每天治 1–2 位（每位 治好 +1；行醫的送藥不另算）＋交 1 張委託；小事件同上（規格 2.3 第二列）
//   walker：一半的日子在灰窯交 1 張委託，另一半在外面（採集、別的鎮）
// 另外每種都有：獸潮每 30 日一次、有一半守住（+4，照每日上限）；不算時疫與大會（還沒有）
const PLAYS = {
  quest: (u) => [['quest', 1], ...(u() < 0.25 ? [['ev', 1]] : [])],
  heal: (u) => { const out = [['quest', 1]]; const n = 1 + (u() < 0.5 ? 1 : 0); for (let i = 0; i < n; i++) out.push(['heal', 1]); if (u() < 0.25) out.push(['ev', 1]); return out; },
  walker: (u) => (u() < 0.5 ? [['quest', 1]] : null),
};
console.log('## 1. 升檔速度（' + N + ' 種子 × ' + DAYS + ' 日；規格目標：一般玩法 8–15 日熟面、25–40 日自己人；120 日內到恩人 < 20%）');
Object.keys(PLAYS).forEach((k) => {
  const tKnown = [], tKin = [], tGrace = [], v120 = []; let grace = 0;
  for (let seed = 1; seed <= N; seed++) {
    const u = rng(seed * 7919 + k.length); K.S = { t: 0, world: {} };
    let known = null, kin = null, gr = null;
    for (let d = 1; d <= DAYS; d++) {
      K.S.t = d * 1440; F.daily(d);
      const acts = PLAYS[k](u);
      if (acts) acts.forEach(([why, n]) => F.add('huiyao', n, why));
      if (d % 30 === 0 && u() < 0.5) F.add('huiyao', 4, 'hold_tide');
      const v = F.of('huiyao');
      if (known === null && v >= 15) known = d;
      if (kin === null && v >= 40) kin = d;
      if (gr === null && v >= 70) gr = d;
    }
    tKnown.push(known); tKin.push(kin); tGrace.push(gr); v120.push(F.of('huiyao')); if (gr !== null) grace++;
  }
  console.log('  ' + k.padEnd(7) + '熟面 中位 ' + median(tKnown) + ' 日、自己人 中位 ' + median(tKin) + ' 日（' + tKin.filter((x) => x !== null).length + '/' + N + ' 到得了）；第 ' + DAYS + ' 日中位 ' + median(v120) + '；到過恩人 ' + r1((grace / N) * 100) + '%' + (grace ? '（中位第 ' + median(tGrace) + ' 日）' : ''));
});

// ---------------- 2. 委託收入（張數＋賞金倍率） ----------------
// 委託板賞金期望值照 data.js QUEST_GEN（灰窯行情）；耗時假設同 tools/sim_mil.js L-1（收集 3 小時、獵殺 4、送貨 4）
{
  const Q = D.QUEST_GEN, P = D.PRICES.huiyao, W = Q.kinds.huiyao;
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const R = { collect: mean(Q.collect.pool.map(([it, n]) => Math.round(P[it] * n * 1.8) + 6)), kill: mean(Q.kill.pool.map((x) => x[2])), deliver: Q.deliver.reward };
  const H = { collect: 3, kill: 4, deliver: 4 };
  const tot = W.collect + W.kill + W.deliver;
  const avgR = (R.collect * W.collect + R.kill * W.kill + R.deliver * W.deliver) / tot, avgH = (H.collect * W.collect + H.kill * W.kill + H.deliver * W.deliver) / tot;
  const C = D.FAVOR, base = Q.perTown, maxN = Math.min(C.QUEST_MAX, base + C.QUEST_ADD.known);
  console.log('\n## 2. 委託收入：恩人相對生面（規格目標：每日多賺 ≤ 35 兩；倍數手算上限約 1.53）');
  console.log('  一張委託平均 ' + r1(avgR) + ' 兩、約 ' + r1(avgH) + ' 小時（每小時 ' + r1(avgR / avgH) + ' 兩）；生面每日 ' + base + ' 張、熟面以上 ' + maxN + ' 張');
  ['known', 'kin', 'grace'].forEach((t) => {
    const m = C.QUEST_PAY[t];
    [8, 12, 16, 99].forEach((h) => {
      const n0 = Math.min(base, h / avgH), n1 = Math.min(maxN, h / avgH);
      const i0 = n0 * avgR, i1 = n1 * avgR * m;
      console.log('  ' + D.FAVOR_STR.tier[t] + '（×' + m + '）每日可做委託 ' + (h === 99 ? '不限' : h + ' 小時').padEnd(6) + '：生面 ' + r1(i0) + ' 兩 → ' + r1(i1) + ' 兩，×' + (Math.round((i1 / i0) * 100) / 100) + '，多 ' + r1(i1 - i0) + ' 兩' + (i1 - i0 > 35 ? '（超過 35）' : ''));
    });
  });
  console.log('  一天做不完 ' + maxN + ' 張的門檻：每日可做委託 < ' + r1(maxN * avgH) + ' 小時（醒著 16 小時扣掉趕路、吃睡、補給，多半做不完）');
}
