#!/usr/bin/env node
/* 《山海錄》暗路的待驗算（SPEC-DARK 第 15 節）。DEV-DARK-a 先做骨架與共用的 setup()；b–e 各加自己的一段（一個函式、一個子指令）。
 * 用法：node tools/sim_dark.js [子指令…] [--seeds=N] [--days=N]
 *   a-d3  流向帳對匪勢：每天賣 2 件兵器、5 份藥給斷路幫（直接記帳，買主在 b、c），120 日的匪勢分布，對照不介入；偏移有沒有被 OFF_CAP.B 封住
 *   a-d4  落款追查：每週賣 2 件有匠印的刀，一季（30 日）內被追到的比例（只有鎮衙清營會觸發：模擬裡沒有玩家去端據點、打剿匪事件）
 *   a-d5  內丹讓獸潮守方判定下降的最壞情況（Geff 1、2；軍需 jun 的 −0.2 由 e 接上後一起看）
 *   a-d6  黑買主每日收量與穩賺迴圈掃描：把規格 10.2 與第 4 節表上的買主臨時登記進去（本包不上線），議價 1.00／1.15／1.40，
 *         列每家每日上限內的最大收入；所有店的貨架 × 所有黑買主，找「店裡買、黑市賣」的正利潤
 *   沒給子指令＝全部。
 * 在 Node 裡照 tools/audit_lib.js 的清單載入（AUDIT_FULL＝含動態地點），每個種子一局新的。
 */
'use strict';
process.env.AUDIT_FULL = process.env.AUDIT_FULL || '1';
const A = require('./audit_lib');
const argv = process.argv.slice(2);
const opt = (k, d) => { const a = argv.find((x) => x.startsWith('--' + k + '=')); return a ? +a.split('=')[1] : d; };
const SEEDS = opt('seeds', 60), DAYS = opt('days', 120);
const CMDS = argv.filter((a) => !a.startsWith('--'));
const want = (c) => !CMDS.length || CMDS.includes(c);
const r2 = (x) => Math.round(x * 100) / 100;

// 共用：一局新的遊戲（平民起手）
function setup(seed) {
  const { W, G } = A.fresh(seed); const K = G._k, S = G.state, D = W.SHL_DATA;
  G._debug.calmWx(true); G._debug.forceWeather('clear');
  return { W, G, K, S, D, DK: W.SHL_DARK, BK: W.SHL_BLACK, DY: W.SHL_DYN, TM: W.SHL_TIME, R: W.SHL_ROUTE };
}
// 走一天：照真的路徑發 time.newDay（日結、動態地點、流向帳衰減都掛在這上面）
function day(E, d) { E.S.t = (d - 1) * 1440; E.TM.emit('time.newDay', { day: d }); }

// ---------- D-3 ----------
function d3() {
  const run = (mode) => {
    const B = [], off = [], darkOff = [], high = { 60: 0, 75: 0 }; let maxDark = 0;
    A.seeds(SEEDS).forEach((sd) => {
      const E = setup(sd);
      for (let d = 2; d <= DAYS; d++) {
        if (mode === 'feed') { for (let i = 0; i < 2; i++) E.DK.add('arms', 1, {}); for (let i = 0; i < 5; i++) E.DK.add('heal', 1, {}); }
        day(E, d);
        if (d > 30) {
          const b = E.S.world.region.B; B.push(b); off.push(E.DY.off().B);
          const O = E.D.DARK.OFF, raw = Math.min(O.armsCap, O.armsPer * E.DK.n('arms')) + (E.DK.n('heal') >= O.healN ? O.healB : 0) + (E.DK.n('tip') ? O.tipB : 0); darkOff.push(raw); maxDark = Math.max(maxDark, raw);
          if (b >= 60) high[60]++; if (b >= 75) high[75]++;
        }
      }
    });
    return { mode, Bmean: r2(A.mean(B)), Bp50: r2(A.quant(B, 0.5)), Bp90: r2(A.quant(B, 0.9)), Bmax: r2(Math.max(...B)), offMean: r2(A.mean(off)), offMax: Math.max(...off), darkOffMax: maxDark, pctB60: A.pct(high[60], B.length), pctB75: A.pct(high[75], B.length) };
  };
  return { none: run('none'), feed: run('feed'), cap: setup(1).D.DYN.OFF_CAP.B };
}

// ---------- D-4 ----------
function d4() {
  let hit = 0, n = 0, triggers = 0, gov = 0, days = 0; const firstDay = [];
  A.seeds(SEEDS).forEach((sd) => {
    const E = setup(sd + 7); let got = null;
    E.G.onEvent((id, e) => { if (id === 'dyn.cleared' && e && e.by === 'gov') gov++; });
    E.TM.on('dark.traced', () => { if (got === null) got = E.K.dayOf(E.S.t); });
    for (let d = 2; d <= DAYS; d++) {
      if (d % 7 === 2) for (let i = 0; i < 2; i++) E.DK.add('arms', 1, { k: 'eq', name: '長刀', sign: { f: 'honglu', mark: true }, rule: ['honglu', 'hl_bandit'] });
      day(E, d); days++;
    }
    n++; if (got !== null && got <= 31) hit++; if (got !== null) firstDay.push(got);
  });
  triggers = gov;
  return { seeds: n, tracedIn30: A.pct(hit, n), tracedIn120: A.pct(firstDay.length, n), firstDayP50: A.quant(firstDay, 0.5), govClearsPer30: r2(triggers / days * 30) };
}

// ---------- D-5 ----------
function d5() {
  const E = setup(1), P = E.D.WORLD.P_DEF, cd = E.D.DARK.CORE_DEF;
  E.DK.add('core', 10);
  const worst = E.TM.modAdd('tide.def', { town: 'huiyao', day: 1 });
  return [1, 2].map((g) => ({ Geff: g, base: P[g], coreCap: -cd.cap, worst: r2(P[g] + worst), withJun: r2(P[g] + worst - 0.2) }));
}

// ---------- D-6 ----------
// 規格 10.2 與第 4 節表上的黑買主（本包不上線，只在這裡臨時登記）
const PLAN = [
  { at: 'houxiang_0', items: ['r_mh', 'r_ruanjin', 'r_dc'], byRid: true, price: { r_mh: 34, r_ruanjin: 20, r_dc: 60 }, cap: 4 },
  { at: 'houxiang_1', items: ['r_mh'], byRid: true, price: 48, cap: 2 },
  { at: 'houxiang_2', items: ['r_dc'], byRid: true, price: 84, cap: 2 },
  { at: 'houxiang_2', items: ['beast_core'], price: 82, cap: 1 },
  { at: 'heitan_0', items: ['pot_hp', 'antidote'], take: 'any', price: { pot_hp: 12, antidote: 10 }, demand: { B: [50, 1.2] }, cap: 5 },
  { at: 'heitan_0', take: 'ownArms', k: 'eq', mult: 1.5, base: 'smith', demand: { B: [50, 1.2] }, cap: 2 },
  { at: 'houxiang_0', take: 'ownArms', k: 'eq', unsignedOnly: true, mult: 1.3, base: 'smith', cap: 2 },
  { at: 'houxiang_0', take: 'marked:si', items: ['ore_cu'], mult: 1.3, base: 'duyin', cap: 6 },
];
function d6() {
  const E = setup(3), { G, S, D, DK, K } = E;
  D.DARK.BUY.push(...PLAN); DK.reg(true);
  const out = { daily: [], loops: [], blocked: 0 };
  [[10, 1.0], [25, 1.15], [50, 1.4]].forEach(([kou, bn]) => {
    S.attr.kou = kou; S.prof.yi.lv = 0;
    // 每家每日上限內的最大收入（匪勢 60，demand 生效；暗藥用真的配方煉出一份估）
    S.world.region.B = 60;
    PLAN.forEach((b, i) => {
      const id = DK.reg()[i].id, keys = b.items || [b.k];
      const best = Math.max(...keys.map((k) => {
        const it = b.byRid ? E.BK.drug(k, 1) : k === 'eq' ? (() => { const e = K.newEq('saber'); e.eq.sign = { f: 'honglu', mark: !b.unsignedOnly }; return e; })() : { k, n: 1, mark: b.take === 'marked:si' ? { o: 'si', day: 1, c: 'dig' } : undefined };
        return DK.takes(DK.reg()[i], it) ? DK.price(DK.reg()[i], it) : 0;
      }));
      out.daily.push({ bargain: bn, at: b.at, what: keys.join('/'), price: best, cap: b.cap, max: best * b.cap, id });
    });
    // 所有店的貨架 × 所有黑買主：店裡買的貨（沒有 m、sign、mark）照引擎的 takes 判收不收，收的就比價
    Object.keys(D.BUILDINGS).forEach((bid) => {
      const B0 = D.BUILDINGS[bid]; if (!B0.stock || B0.black) return;
      S.scene = 'town'; S.loc = B0.place; S.townTab = bid;
      let rows = []; try { rows = G.shopRows() || []; } catch (e) { rows = []; }
      rows.forEach((row) => {
        if (!row || !row.it) return;
        const buy = G.buyPrice(row), it = row.it.k === 'eq' ? row.it : { k: row.it.k, n: 1 };
        DK.reg().forEach((b) => {
          if (!DK.takes(b, it)) { if (b.take && b.take !== 'any') out.blocked++; return; }
          const sell = DK.price(b, it);
          if (sell > buy) out.loops.push({ bargain: bn, shop: bid, item: it.k === 'eq' ? it.eq.base : it.k, buy, black: b.at, sell, gain: sell - buy, perDay: (sell - buy) * (b.cap || 1) });
        });
      });
    });
  });
  out.loops.sort((a, b) => b.perDay - a.perDay);
  return out;
}

const res = {};
if (want('a-d3')) res.d3 = d3();
if (want('a-d4')) res.d4 = d4();
if (want('a-d5')) res.d5 = d5();
if (want('a-d6')) res.d6 = d6();
if (argv.includes('--json')) { console.log(JSON.stringify(res)); process.exit(0); }
if (res.d3) { console.log('== D-3 流向帳對匪勢（' + SEEDS + ' 種子 × ' + DAYS + ' 日，第 31 日起）OFF_CAP.B =', JSON.stringify(res.d3.cap)); console.log(' 不介入 ', JSON.stringify(res.d3.none)); console.log(' 每天 2 兵 5 藥', JSON.stringify(res.d3.feed)); }
if (res.d4) console.log('== D-4 落款追查（每週 2 件匠印刀）', JSON.stringify(res.d4));
if (res.d5) console.log('== D-5 獸潮守方最壞情況', JSON.stringify(res.d5));
if (res.d6) {
  console.log('== D-6 每日上限內的最大收入（匪勢 60）');
  res.d6.daily.forEach((r) => console.log('  議價 ' + r.bargain.toFixed(2) + '  ' + r.at.padEnd(11) + r.what.padEnd(26) + ' 每件 ' + String(r.price).padStart(3) + ' × ' + r.cap + ' ＝ ' + r.max));
  console.log('  店貨被 take 擋下（ownArms／ownBrew／marked）次數：' + res.d6.blocked);
  console.log('  店裡買、黑買主賣有正利潤的組合：' + res.d6.loops.length + (res.d6.loops.length ? '' : '（沒有）'));
  res.d6.loops.slice(0, 12).forEach((l) => console.log('   議價 ' + l.bargain.toFixed(2) + ' ' + l.shop + ' ' + l.item + ' 買 ' + l.buy + ' → ' + l.black + ' 賣 ' + l.sell + '（每件 +' + l.gain + '，每日上限 +' + l.perDay + '）'));
}
