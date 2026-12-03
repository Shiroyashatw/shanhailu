#!/usr/bin/env node
/* num-shl-steal-decay：驗 Q-STEAL C2 的拆法（每次 BK.steal 前後量善惡、灰窯好感、law.deed 事件）
 * 用法：SHL_PATCH=q6,stealC2 node verify_c2.js [種子數=20]   （或 SHL_PATCH=q6 → main 原樣對照；SHL_PATCH=q6,stealC → econ2 版）
 * 每種子：tou 92，第 1 天 07:00 起在灰窯三店反覆下手（每次清 stole 紀錄、空行囊、銀兩補到 1000、被發現就賄賂），
 *   直到 20:00；逐次記錄 det、ΔK、Δ好感(huiyao)、這一手發出的 law.deed {id, seen}。
 * 判準（C2）：未被發現 → ΔK＝0、Δ好感＝0、law.deed steal seen:false 恰 1 筆；被發現 → ΔK＝−2、Δ好感＝−5（同刻同地多筆只算最重，見 favor.js lastNeg）、seen:true 恰 1 筆。
 */
'use strict';
const L = require('./lib');
const N = +(process.argv[2] || 20);
const SHOPS = ['hy_market', 'hy_apoth', 'hy_smith'];
const agg = { patch: L.PATCH, n: 0, und: { n: 0, dk: {}, df: {}, deeds: {} }, det: { n: 0, dk: {}, df: {}, deeds: {} } };
const inc = (o, k) => { o[k] = (o[k] || 0) + 1; };
L.seeds(N, 6505).forEach((seed) => {
  const { W, G } = L.fresh(seed), S = G.state, K = G._k, BK = W.SHL_BLACK, TM = W.SHL_TIME, FV = W.SHL_FAVOR;
  W.SHL_DATA.BLACK.STEAL.maxPrice = 100; W.SHL_DATA.DARK.WATCH = 0;
  G._debug.calmWx(true); S.silver = 1000;
  let deeds = [];
  TM.on('law.deed', (e) => { if (e.id === 'steal') deeds.push(e.seen ? 'seen' : 'unseen'); });
  K.passTime((1440 + 420 - S.t) / 60 % 24 || 0, {});
  K.enterNode('huiyao');
  const fav = () => (FV && FV.of ? FV.of('huiyao') : (S.favor && S.favor.v ? S.favor.v.huiyao : null));
  for (let g = 0; g < 40 && S.t % 1440 < 1170; g++) {
    S.prof.tou = { lv: 92, xp: 0 };
    const b = SHOPS[g % 3]; S.townTab = null; S.event = null; G.setTab(b);
    if (S.event && S.event.law) { G.eventChoose('c_bribe'); if (S.event && S.event.result) G.eventDone(); S.event = null; S.townTab = b; S.scene = 'town'; }
    if (S.townTab !== b) continue;
    const rows = G.shopRows(); const i = rows.findIndex((r) => r.stock > 0 && G.buyPrice(r) <= 100 && !G.rowLocked(r)); if (i < 0) continue;
    delete BK.X().stole[b]; S.pack = new Array(G.bagCap()).fill(null);
    const k0 = S.karma.k, f0 = fav(); deeds = [];
    const res = BK.steal(i, false); if (!res) continue;
    const dk = Math.round((S.karma.k - k0) * 100) / 100, df = f0 === null ? 'n/a' : Math.round((fav() - f0) * 100) / 100;
    const o = res.det ? agg.det : agg.und; o.n++; inc(o.dk, dk); inc(o.df, df); inc(o.deeds, deeds.join('+') || 'none');
    if (S.event && S.event.law) { const ks = (S.event.dyn.opts || []).map((x) => x.k); G.eventChoose(ks.includes('c_bribe') ? 'c_bribe' : 'c_accept'); if (S.event && S.event.result) G.eventDone(); }
    S.event = null; S.silver = 1000; agg.n++;
    if (S.scene === 'law' || S.jail) break;
  }
});
console.log(JSON.stringify(agg));
