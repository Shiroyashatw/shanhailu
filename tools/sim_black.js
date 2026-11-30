#!/usr/bin/env node
/* 《山海錄》DEV-BLACK 待驗算（SPEC-BLACK 第 13 節）粗算一遍：
 *   1. 偷竊（扒錢袋、店鋪）與劫道（埋伏）每小時能賺多少，扣掉期望罰金，對照明路
 *   2. 暗藥賣鬼市（×1.5）每小時的收入，對照材料直接賣藥鋪
 *   4. 告發鬼市後突查 ×2 三天（手算）
 *   5. 埋伏 N 次：遭遇比例、死亡率、收入（官道、野徑；行商一律動手，巡邏分「放走」與「動手」兩種策略）
 * 第 3 項（流浪商人 0.50 收記號物對兇名存活率）用 FIX-SURV 的 tools/audit_surv.js 跑（AUDIT_NOBLACK=1 是對照組），本檔不重做。
 * 用法：node tools/sim_black.js [埋伏次數=200]
 * 在 Node 裡照 tools/audit_lib.js 的清單載入遊戲邏輯（含 black_data.js、black.js），每一次都是新的一局（平民起手裝備）。
 */
'use strict';
const A = require('./audit_lib');
const N = +(process.argv[2] || 200);

function setup(seed) {
  const { W, G } = A.fresh(seed); const K = G._k, S = G.state, BK = W.SHL_BLACK, L = W.SHL_LAW, D = W.SHL_DATA;
  G._debug.calmWx(true); G._debug.forceWeather('clear');
  return { W, G, K, S, BK, L, D };
}
// 戰鬥：同 tools/audit_agent.js 的 fightRound（四成五血以下喝藥、沒藥兩成五以下撤退）
function fight(G, S) {
  for (let n = 0; S.combat && n < 60 && !S.dead; n++) {
    const c = S.combat, fr = S.hp / G.maxHp(), pot = G.countItem('pot_hp') > 0;
    if (n > 40) { G.combatAction('retreat'); continue; }
    if (fr < 0.45 && pot) { G.combatAction('potion'); continue; }
    if (fr < 0.25 && !pot && !c.ctx.noRetreat) { G.combatAction('retreat'); continue; }
    const heavy = c.enemies.some((e) => e.hp > 0 && e.intent && e.intent.k === 'heavy');
    G.combatAction(heavy ? 'defend' : 'attack');
  }
  if (S.scene === 'loot') { G.lootDone(); return 'win'; }
  return S.dead ? 'dead' : 'lost';
}
// 帶記號的貨照黑攤 0.50 估值（不跑去賣）
function stallValue(G, BK, D, S, it) { const p = it.k === 'eq' ? Math.floor(G.eqValue(it.eq) * 0.6 * 0.5) : Math.floor((D.PRICES.duyin[it.k] || 0) * 0.5) * it.n; return p; }

// ---------- 5. 埋伏 ----------
function ambushRun(loc, patrolFight, n) {
  const out = { n: 0, who: {}, dead: 0, lost: 0, silver: 0, goods: 0, hours: 0, w: 0, karma: 0, felony: 0, detected: 0 };
  for (let i = 0; i < n; i++) {
    const { G, K, S, BK, L, D } = setup(1129 + i * 7919);
    S.t = 3 * 1440 + 9 * 60; S.silver = 0; G._debug.addItem({ k: 'pot_hp', n: 2 });
    K.enterNode(loc);
    const t0 = S.t, s0 = S.silver;
    const who = BK.ambush(); out.n++; out.who[who] = (out.who[who] || 0) + 1;
    if (!S.event) continue;
    const k = who === 'walker' ? 'demand' : who === 'trader' || patrolFight ? 'fight' : 'let';
    G.eventChoose(k);
    let r = 'ok'; if (S.combat) r = fight(G, S);
    if (r === 'dead') out.dead++; else if (r === 'lost') out.lost++;
    out.hours += (S.t - t0) / 60;
    out.silver += Math.max(0, S.silver - s0);
    S.pack.forEach((it) => { if (it && BK.markOf(it)) out.goods += stallValue(G, BK, D, S, it); });
    const w = S.wanted.wang; if (w) { out.w += w.w; if (w.felony) out.felony++; if (w.w > 0) out.detected++; }
    out.karma += S.karma.k;
  }
  const f = (x) => Math.round(x * 100) / 100;
  return { loc, patrolFight, n: out.n, who: out.who, deadPct: A.pct(out.dead, out.n), lostPct: A.pct(out.lost, out.n), silverPer: f(out.silver / out.n), goodsPer: f(out.goods / out.n), perHour: f((out.silver + out.goods) / out.hours), detectedPct: A.pct(out.detected, out.n), wPer: f(out.w / out.n), felonyPct: A.pct(out.felony, out.n), karmaPer: f(out.karma / out.n) };
}

// ---------- 1. 偷竊 ----------
function stealRun(n) {
  const r = { street: { n: 0, ok: 0, silver: 0, det: 0 }, shop: { n: 0, ok: 0, value: 0, det: 0 } };
  for (let i = 0; i < n; i++) {
    const { G, K, S, BK, D } = setup(5000 + i * 31);
    S.t = 3 * 1440 + 10 * 60; K.enterNode('huiyao'); const s0 = S.silver;
    const a = BK.steal('street', false); r.street.n++; if (a.ok) { r.street.ok++; r.street.silver += S.silver - s0; } if (a.det) r.street.det++;
    S.event = null; S.scene = 'town'; S.townTab = null; K.enterNode('huiyao'); G.setTab('hy_market');
    const row = G.shopRows().findIndex((x) => G.buyPrice(x) <= D.BLACK.STEAL.maxPrice && x.stock > 0);
    const b = BK.steal(row, false); r.shop.n++; if (b && b.ok) { r.shop.ok++; const it = S.pack.find((x) => x && BK.markOf(x)); if (it) r.shop.value += stallValue(G, BK, D, S, it); } if (b && b.det) r.shop.det++;
  }
  return r;
}

// ---------- 2. 暗藥 ----------
function drugTable() {
  const { G, K, S, BK, D } = setup(77);
  S.t = 3 * 1440 + 21 * 60; BK.X().known.guishi = true; BK.X().raidDay = G.Time.wdayOf(S.t);
  K.enterNode('houxiang'); G.setTab('houxiang_0');
  const out = [];
  ['r_mh', 'r_ruanjin', 'r_dc'].forEach((rid) => {
    const it = BK.drug(rid, 1), R = G.Craft.recipe('yao', rid);
    const mats = Object.keys(R.mats).reduce((a, k) => a + R.mats[k] * (D.PRICES.duyin[k] || D.PRICES.huiyao[k] || 0), 0);
    const matsSell = Object.keys(R.mats).reduce((a, k) => a + Math.floor(R.mats[k] * (D.PRICES.duyin[k] || 0) * 1.15), 0); // 材料直接賣藥攤（×1.15）
    out.push({ rid, name: R.name, grade: G.gradeOf(it), guishi: G.sellPrice(it), matsBuy: mats, matsSellApoth: matsSell, perHourVsRaw: G.sellPrice(it) - matsSell });
  });
  return out;
}

const t0 = Date.now();
const res = {
  ambushRoadLetPatrol: ambushRun('gd19', false, N),
  ambushRoadFightPatrol: ambushRun('gd19', true, N),
  ambushTrail: ambushRun('sj02', false, N),
  steal: stealRun(Math.max(100, N)),
  drugs: drugTable(),
};
// 4. 告發後突查 ×2（手算）：聲望 0 時一晚 0.10 → 0.20；三晚都帶貨進鬼市，至少被查一次 1−0.9³＝0.271 → 1−0.8³＝0.488
res.expose = { base3: Math.round((1 - Math.pow(0.9, 3)) * 1000) / 1000, x2: Math.round((1 - Math.pow(0.8, 3)) * 1000) / 1000, H: 30 };
res.ms = Date.now() - t0;
console.log(JSON.stringify(res, null, 1));
