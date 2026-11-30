/* 《山海錄》DEV-FAME-a 名聲粗算（SPEC-FAME 第 13 節待驗算第 1、2、4 項；4.7 的手算）
 * 用法：node tools/sim_fame.js [種子數=100] [天數=240]
 * 用 tools/audit_lib.js 在 Node 裡載入遊戲，再載 js/fame_data.js、js/fame.js 的真規則（天花板、每日上限、淡、檔）。
 * 玩法是假設的（每日照機率發來源，不跑真的戰鬥、行醫、打造），量的是規則本身的量級：
 *   1. 戰鬥（4.7 腳本一）：每週獸潮 1、剿匪 1、小王 3、中王 1、異獸 0.5；「含大事」另加每年兩場原會（冠 15／亞 8／四強 4 各 1/3）
 *   2. 只做小事的戰鬥：同上不含大事（待驗算第 2 項：兩年內 80–110、不到名震一山）
 *   3. 鐵匠：每日打 2 件（良品 20%、稀有 1.5%）＋每日一張訂製單
 *   4. 郎中：每日治 2–3 人（重症 20%），每日上限 +1
 *   5. 被認出（待驗算第 4 項）：用真的 LAW.pDetect、LAW.hunterP 量聲名 0–4 對有通緝的玩家的倍率（夾上下限之後）
 * 一年 120 日。 */
'use strict';
const path = require('path');
const A = require('./audit_lib');
const N = +(process.argv[2] || 100), DAYS = +(process.argv[3] || 240);
const JS = path.join(__dirname, '../js');

const W = A.load();
require(path.join(JS, 'fame_data.js'));
require(path.join(JS, 'fame.js'));
const G = W.SHL, FM = W.SHL_FAME, L = W.SHL_LAW, TM = W.SHL_TIME;
const _e = console.error; console.error = () => {};
G.init({ seed: 1130, fresh: true, origin: 'drifter' });
console.error = _e;
const S = G.state; S.log = []; G._k.log = () => {};
// mulberry32
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const med = (a) => { const b = a.filter((x) => x !== null).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
const r1 = (x) => (x === null ? '—' : Math.round(x * 10) / 10);

const WEEK = (n) => n / 7;
const PLAYS = {
  fighter: { line: 'wu', day: (u) => { const o = []; [['hold_tide', 1], ['clear_camp', 1], ['boss_s', 3], ['boss_m', 1], ['beast_rare', 0.5]].forEach(([k, n]) => { let p = WEEK(n); while (p > 0) { if (u() < Math.min(1, p)) o.push(k); p -= 1; } }); return o; }, big: true },
  fighterSmall: { line: 'wu', day: (u) => PLAYS.fighter.day(u), big: false },
  smith: { line: 'jiang', day: (u) => { const o = ['order']; for (let i = 0; i < 2; i++) { const x = u(); if (x < 0.015) o.push('forge_rare'); else if (x < 0.215) o.push('forge_blue'); } return o; } },
  healer: { line: 'yi', day: (u) => { const o = []; const n = 2 + (u() < 0.5 ? 1 : 0); for (let i = 0; i < n; i++) o.push(u() < 0.2 ? 'heal_sev' : 'heal'); return o; } },
};
console.log('## 1–2. 成長（' + N + ' 種子 × ' + DAYS + ' 日；一年 120 日）');
console.log('   目標：戰鬥小有名氣中位第 14–28 日、一方知名第 60–120 日、第二年末 150–250；只做小事兩年內停在 80–110；鐵匠、郎中小有名氣 20–40 日');
Object.keys(PLAYS).forEach((k) => {
  const P = PLAYS[k], t20 = [], t80 = [], t200 = [], y1 = [], y2 = [];
  for (let seed = 1; seed <= N; seed++) {
    const u = rng(seed * 7919 + k.length); delete S.fame; S.loc = 'huiyao';
    let a = null, b = null, c = null;
    for (let d = 1; d <= DAYS; d++) {
      S.t = d * 1440 + 6 * 60; FM.daily(TM.wdayOf(S.t));
      P.day(u).forEach((id) => FM.addSrc(id));
      // 原會（SPEC-ARENA 3.5）：每年第 50、110 日；名次各 1/3
      if (P.big && (d % 120 === 50 || d % 120 === 110)) { const x = u(); FM.add('wu', x < 1 / 3 ? 15 : x < 2 / 3 ? 8 : 4, { src: 'fest', big: true }); }
      const v = FM.get(P.line);
      if (a === null && v >= 20) a = d; if (b === null && v >= 80) b = d; if (c === null && v >= 200) c = d;
      if (d === 120) y1.push(v);
    }
    t20.push(a); t80.push(b); t200.push(c); y2.push(FM.get(P.line));
  }
  console.log('  ' + k.padEnd(13) + '小有名氣 中位第 ' + med(t20) + ' 日；一方知名 中位第 ' + med(t80) + ' 日（' + t80.filter((x) => x !== null).length + '/' + N + '）；名震一山 ' + t200.filter((x) => x !== null).length + '/' + N
    + '；第一年末中位 ' + r1(med(y1)) + '；第 ' + DAYS + ' 日中位 ' + r1(med(y2)) + '（最低 ' + r1(Math.min(...y2)) + '、最高 ' + r1(Math.max(...y2)) + '）');
});

// ---------------- 5. 被認出 ----------------
console.log('\n## 5. 被認出（真的 LAW.pDetect、LAW.hunterP；王法通緝第 1 檔查發現率、第 3 檔查獵人；夾上下限之後的倍率）');
console.log('   目標：被盤查（發現）次數增加 ≤ 15%（規格只給上限 ×1.18）');
const towns = Object.keys(G._k.S ? W.SHL_DATA.LAW.JUR_NODE : {}).filter((n) => W.SHL_DATA.LAW.JUR_NODE[n] === 'wang' && W.SHL_DATA.NODES[n] && W.SHL_DATA.NODES[n].kind === 'town');
const rows = [];
[0, 20, 80, 200, 500].forEach((v, ti) => {
  delete S.fame; if (v) { FM.F().r = { hy: { wu: v } }; }
  S.wanted = {}; const w = L.wantedOf('wang'); w.w = 10; w.tier = 1;
  let det = 0, n = 0;
  towns.forEach((t) => [12, 23].forEach((h) => { S.loc = t; S.t = 30 * 1440 + h * 60; det += L.pDetect({ loc: t }); n++; }));
  w.w = 40; w.tier = 3; S.loc = 'huiyao';
  rows.push({ ti, det: det / n, hun: L.hunterP(w.w, false), hunWild: L.hunterP(w.w, true) });
});
rows.forEach((r) => console.log('  聲名檔 ' + r.ti + '：平均發現率 ' + (r.det * 100).toFixed(1) + '%（×' + (r.det / rows[0].det).toFixed(3) + '）；獵人遭遇率 ' + (r.hun * 100).toFixed(1) + '%（×' + (r.hun / rows[0].hun).toFixed(2) + '）、野路 ' + (r.hunWild * 100).toFixed(1) + '%'));
console.log('  （量的城鎮：' + towns.join('、') + '；白天 12 時與夜裡 23 時各一次）');
// 自我檢查：規則本身（失敗就不印數字之外的結論）
const ok = FM.capped(100, 2) === 0.5 && FM.capped(250, 2) === 0 && FM.capped(79, 2) === 1.25;
if (!ok) { console.error('天花板自我檢查失敗'); process.exit(1); }
