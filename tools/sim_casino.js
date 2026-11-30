#!/usr/bin/env node
/* 《山海錄》賭場待驗算（SPEC-CASINO 第 11 節第 1、2 項 DEV-CASINO-a；第 3 項搖錢匣 DEV-CASINO-b：node tools/sim_casino.js slot）
 * 用法：node tools/sim_casino.js bj [把數=4000000]
 *   1. 最佳打法：無限副牌逐格算出停／要／加倍的最佳選擇（也印無限副牌的期望值，對照規格 4.4 的 −2.66%），
 *      再用遊戲裡同一份牌局本體（js/casino.js 的 SHL_BJ.run：兩副、每把重洗、莊軟 17 補、天生 1.2、不分牌）照這張表打 N 把。
 *      同桌三家同時用穩手、莽手、縮手打（各 N 把）。
 *   2. 一晚分布：同一串牌，每 40 把（押 10 兩）算一晚。
 * 牌序種子用 mulberry32 自己的序列（這裡量的是規則的期望值，不是某個存檔的運氣）。
 */
'use strict';
const path = require('path');
global.window = { SHL_DATA: { BUILDINGS: {}, NPCS: {} } };
require(path.join(__dirname, '../js/casino_data.js'));
require(path.join(__dirname, '../js/casino.js'));
const BJE = window.SHL_BJ, CFG = Object.assign({}, window.SHL_DATA.CASINO.dy.bj, process.env.DECKS ? { decks: +process.env.DECKS } : {});
const mode = process.argv[2] || 'bj', N = +(process.argv[3] || 4000000);

// ---------- 無限副牌的最佳打法 ----------
const P = (v) => (v === 10 ? 4 / 13 : 1 / 13);
const add = (t, s, v) => { let T = t + v, S = s; if (v === 1 && T + 10 <= 21) { T += 10; S = true; } if (T > 21 && S) { T -= 10; S = false; } return [T, S]; };
// 莊家最後點數的分布（明牌 u；明牌么或十點已先看過暗牌、不是天生）
function dealer(u) {
  const out = {}; const go = (t, s, p, n) => {
    if (t > 21) { out.bust = (out.bust || 0) + p; return; }
    if (t > 17 || (t === 17 && !(CFG.h17 && s))) { out[t] = (out[t] || 0) + p; return; }
    let tot = 1; if (n === 1 && u === 1) tot -= P(10); if (n === 1 && u === 10) tot -= P(1);
    for (let v = 1; v <= 10; v++) { if (n === 1 && ((u === 1 && v === 10) || (u === 10 && v === 1))) continue; const [T, S] = add(t, s, v); go(T, S, p * P(v) / tot, n + 1); }
  };
  const [t, s] = add(0, false, u); go(t, s, 1, 1); return out;
}
const DL = {}; for (let u = 1; u <= 10; u++) DL[u] = dealer(u);
const evStand = (t, u) => { if (t > 21) return -1; let e = 0; Object.keys(DL[u]).forEach((k) => { const p = DL[u][k]; e += k === 'bust' || +k < t ? p : +k > t ? -p : 0; }); return e; };
const memo = {};
function evHit(t, s, u) { const key = t + ':' + s + ':' + u; if (memo[key] !== undefined) return memo[key]; let e = 0; for (let v = 1; v <= 10; v++) { const [T, S] = add(t, s, v); e += P(v) * (T > 21 ? -1 : Math.max(evStand(T, u), evHit(T, S, u))); } return (memo[key] = e); }
const evDbl = (t, s, u) => { let e = 0; for (let v = 1; v <= 10; v++) { const [T] = add(t, s, v); e += P(v) * 2 * (T > 21 ? -1 : evStand(T, u)); } return e; };
function best(t, s, u, two) { const o = [['S', evStand(t, u)], ['H', evHit(t, s, u)]]; if (two) o.push(['D', evDbl(t, s, u)]); return o.sort((a, b) => b[1] - a[1])[0]; }
// 無限副牌整體期望值（每押 1 兩）
function exactEV() {
  let ev = 0;
  for (let u = 1; u <= 10; u++) {
    const dBJ = u === 1 ? P(10) : u === 10 ? P(1) : 0;
    for (let a = 1; a <= 10; a++) for (let b = 1; b <= 10; b++) {
      const p = P(u) * P(a) * P(b), [t1, s1] = add(0, false, a), [t, s] = add(t1, s1, b), nat = t === 21;
      if (nat) { ev += p * (dBJ * 0 + (1 - dBJ) * CFG.bjPay); continue; }
      ev += p * (dBJ * -1 + (1 - dBJ) * best(t, s, u, true)[1]);
    }
  }
  return ev;
}

if (mode === 'bj') {
  console.log('無限副牌、最佳打法的期望值：' + (exactEV() * 100).toFixed(2) + '%（規格 4.4 手算 −2.66%）');
  // 押 B 兩（預設 10）：天生 ×2.2 往下取到 0.5，押 10 剛好不損；押 2 時天生只拿回 4（等於一賠一），環境變數 BET 可改
  const B = +(process.env.BET || 10), rnd = BJE.rng(20261130), seats = [{ style: 'steady', bet: B }, { style: 'rash', bet: B }, { style: 'timid', bet: B }];
  const me = { net: 0, sq: 0, bj: 0, dbl: 0 }, st = seats.map(() => ({ ret: 0, stake: 0 }));
  const nights = []; let night = 0;
  for (let i = 0; i < N; i++) {
    const deck = BJE.shuffle(Math.floor(rnd() * 4294967296), CFG.decks); let acts = '', v = BJE.run(deck, seats, B, acts, CFG);
    while (v.turn) { const h = v.H[2], { t, soft } = BJE.tot(h); acts += best(t, soft, BJE.val(v.up), h.length === 2)[0]; v = BJE.run(deck, seats, B, acts, CFG); }
    const net = (v.ret[2] - v.stake[2]) / B; me.net += net; me.sq += net * net; if (v.how[2] === 'bj') me.bj++; if (v.dbl[2]) me.dbl++;
    [0, 1, 3].forEach((p, k) => { st[k].ret += (v.ret[p] - v.stake[p]) / B; st[k].stake += 1; });
    night += net * 10; if ((i + 1) % CFG.hands === 0) { nights.push(night); night = 0; }
  }
  const ev = me.net / N, sd = Math.sqrt(me.sq / N - ev * ev);
  console.log(CFG.decks + ' 副、每把重洗，最佳打法、押 ' + B + ' 兩 ' + N + ' 把：期望值 ' + (ev * 100).toFixed(2) + '%（±' + (196 * sd / Math.sqrt(N)).toFixed(2) + '%，95%）；每把標準差 ' + sd.toFixed(3) + ' 倍押注；天生 ' + (me.bj / N * 100).toFixed(2) + '%、加倍 ' + (me.dbl / N * 100).toFixed(1) + '%');
  ['穩手', '莽手', '縮手'].forEach((nm, k) => console.log('同桌' + nm + '：' + (st[k].ret / st[k].stake * 100).toFixed(2) + '%（每押 1 兩；加倍的錢算在輸贏裡，不算在押注裡）'));
  nights.sort((a, b) => a - b); const q = (f) => nights[Math.floor(f * (nights.length - 1))];
  const mean = nights.reduce((a, b) => a + b, 0) / nights.length;
  console.log('一晚（押 10 兩 × 40 把，' + nights.length + ' 晚）：平均 ' + mean.toFixed(1) + ' 兩；10% ' + q(0.1).toFixed(0) + '、25% ' + q(0.25).toFixed(0) + '、中位 ' + q(0.5).toFixed(0) + '、75% ' + q(0.75).toFixed(0) + '、90% ' + q(0.9).toFixed(0) + '；贏錢的晚上 ' + (nights.filter((x) => x > 0).length / nights.length * 100).toFixed(1) + '%');
} else if (mode === 'slot') {
  // DEV-CASINO-b（第 11 節第 3 項）：用遊戲裡同一份 SHL_SLOT.sym／pay，三輪每輪 20 格逐格列舉 8,000 種；再用 mulberry32 拉 N 次（預設 100 萬）對照
  const SL = window.SHL_DATA.CASINO.dy.slot, SLT = window.SHL_SLOT, W = SL.reel.reduce((a, r) => a + r[1], 0), M = Math.min(N, 1000000);
  [200, 400, 600].forEach((pot) => {
    let ret = 0, jp = 0;
    for (let a = 0; a < W; a++) for (let b = 0; b < W; b++) for (let c = 0; c < W; c++) {
      const s = [a, b, c].map((i) => SLT.sym(SL.reel, (i + 0.5) / W)); ret += SLT.pay(s, SL, pot); if (SLT.jack(s)) jp++;
    }
    const rnd = BJE.rng(20261130 + pot); let mc = 0, mj = 0;
    for (let i = 0; i < M; i++) { const s = [0, 1, 2].map(() => SLT.sym(SL.reel, rnd())); mc += SLT.pay(s, SL, pot); if (SLT.jack(s)) mj++; }
    console.log('累積獎 ' + pot + '：逐格列舉回收率 ' + (ret / W ** 3 * 100).toFixed(2) + '%（三飛車 ' + jp + '/' + W ** 3 + '）；蒙地卡羅 ' + M + ' 拉 ' + (mc / M * 100).toFixed(2) + '%、開累積獎 ' + mj + ' 次（約每 ' + (mj ? Math.round(M / mj) : '—') + ' 拉一次）');
  });
} else console.log('用法：node tools/sim_casino.js bj [把數]｜slot [拉數]');
