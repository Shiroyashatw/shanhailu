#!/usr/bin/env node
/* num-shl-steal-decay B 表（複本自 num-shl-shop-econ2 steal.js；種子、熟練、挑選、篩選、時間、盤查處理完全相同）
 * 用法：SHL_DECAY=k node steal.js [種子數=200] [天數=30] [規則=newC2] [tou=0,25,80,92] [挑選=exp] [篩選=thr]
 *   newC2：econ2 的 new ＋ Q-STEAL C2（patch.js stealC2）。SHL_DECAY 未設＝main 消退公式。
 *   本版另記：30 天末王法通緝 W 與檔位、30 天內最高檔、檔位 ≥3 的天數、每種子被拒進次數。
 * 以下為 econ2 原說明。
 * num-shl-shop-econ2 第 4 項（改自 #60 sim/shop-econ/steal.js；種子、熟練、挑選、篩選、時間、盤查處理完全相同）
 * 用法：node steal.js [種子數=200] [天數=30] [規則=newC] [tou=0,25,80,92]
 *   newC：#60 的 new ＋ Q-STEAL C（patch.js 的 stealC：L.act('steal') 只在被發現時呼叫）。必須在 SHL_PATCH 含 stealC 時跑（預設）。
 *   new ：#60 的 new 原樣（重現用）。必須在 SHL_PATCH 不含 stealC 時跑（例 SHL_PATCH=q6）。
 *   規則與 patch 狀態對不上時直接丟例外。
 *   本版另記每日成本（dayCost）以算第 1 天日淨。
 * 原 #60 說明：num-shl-shop-econ 第 3 件：灰窯偷貨收益（仿 tools/sim_black.js；呼叫 main 的 SHL_BLACK.steal()，不改 js/）
 * 用法：node sim/shop-econ/steal.js [種子數=200] [天數=30] [規則=old,new,newWatch,newPin]
 *   （可分幾個程序各跑一部分規則，最後 node sim/shop-econ/steal_sum.js 合併；每個規則各寫 steal_per_seed_<規則>.csv）
 * 規則兩組（只在本程序記憶體裡切換，不改任何檔）：
 *   old：main 6b3a9a6 原樣——每店每日 1 次（stealDone）、STEAL.maxPrice 40、鎮衙加派 law.detect +WATCH（dark_data.js）照舊。
 *   new：§6.5′ 定版——不限次（每次下手前清掉該店的 stole 紀錄）、maxPrice 100、被發現（不論偷成不成功）該店收架到當日 00:00、
 *        加派事件照舊會記（S.dark.watch），但 WATCH 設 0＝不改偵測係數。
 *   newWatch：敏感度對照＝new 但保留 main 的加派 +WATCH（說明 main 現有的加派加成影響多大）。
 *   newPin：診斷用＝new，但每天早上把善惡值與王法通緝值歸 0（＝§6.5′ 手算沒算進的兩個後果：善惡掉到兇名後藥鋪鐵鋪不讓進、通緝後仇家進門告發）。
 * 熟練：偷竊熟練 tou 固定 0／25／80（每次下手後還原，不讓熟練成長），另加 92（stealP 夾到 0.85＝神偷）作對帳用；神 10（流民起手）。
 * 挑選：exp 最貴優先（所有可偷店裡收贓值最高的一件）／uni 均勻（三店輪流，店內隨機一件）。
 * 篩選：all＝收贓值 ≥1 的都偷；thr＝只偷 收贓值 × p ＞ 11 × D 的（D＝1−p＋p×q，q＝引擎的 pDetect(stealOk) 當下值；§6.5′ 的「值得偷的最低收贓值」）。
 * 被發現：引擎開盤查（openCheck）→ 選賄賂（c_bribe，ceil(1.5×6)＝9 兩、成功 85%）；銀兩不夠就認罪（c_accept）。
 * 收贓值：在岔口黑攤（heitan_0，黑攤 ×0.5）用引擎的 sellPrice 對同一件帶記號的貨估價（b＝1.0）；黑攤不課交易稅（不在鎮上）。不實際跑去賣（同 sim_black）。
 * 每日 07:00 起偷到 20:00 前（每次 0.5 小時），之後把時間推到次日 07:00；每天早上補滿飽食、疲累、生命、寒意（生活成本不計，同 §6.5′ 手算）。
 * 成本：bribe＝實付賄賂銀兩；W＝王法通緝值增加量。§6.5′ 口徑「每次 11 兩」＝賄賂 9 ＋ 失敗時 W 11 × 15%；本表另列 cost11＝實付賄賂＋W 增量（1 W 當 1 兩）。
 */
'use strict';
const L = require('./lib');
const N = +(process.argv[2] || 200), DAYS = +(process.argv[3] || 30);
const SHOPS = ['hy_market', 'hy_apoth', 'hy_smith'];
const TOU = (process.argv[5] || '0,25,80,92').split(',').map(Number);
const RULES = (process.argv[4] || 'newC2').split(',');
RULES.forEach((r) => { const need = r === 'newC2' ? 'stealC2' : r === 'newC' ? 'stealC' : null; ['stealC', 'stealC2'].forEach((x) => { if (L.PATCH.includes(x) !== (x === need)) throw new Error('規則 ' + r + ' 與 SHL_PATCH 不符：' + L.PATCH.join(',')); }); });
const PICKS = (process.argv[6] || 'exp').split(',');
const FILTERS = (process.argv[7] || 'thr').split(',');
const KTAG = L.DECAY === null ? 'main' : String(L.DECAY);
const SEEDS = L.seeds(N, 6505);

// 收贓值表：每種貨（k 或裝備 base）在黑攤的 sellPrice
function fenceTable() {
  const { W, G } = L.fresh(1129), S = G.state, D = W.SHL_DATA, out = {};
  S.t = 720; S.scene = 'town'; S.loc = 'huiyao';
  const items = [];
  SHOPS.forEach((b) => { S.townTab = null; G.setTab(b); G.shopRows().forEach((r) => items.push(JSON.parse(JSON.stringify(r.it)))); });
  S.loc = 'heitan'; S.scene = 'wild'; S.townTab = null; G.setTab('heitan_0');
  if (S.townTab !== 'heitan_0') throw new Error('進不了黑攤');
  const mark = { o: 'star', day: 1, c: 'steal' };
  items.forEach((it) => { const x = it.k === 'eq' ? { k: 'eq', eq: Object.assign({}, it.eq, { mark }) } : { k: it.k, n: 1, mark }; out[key(x)] = G.sellPrice(x); });
  return out;
}
const key = (it) => (it.k === 'eq' ? 'eq:' + it.eq.base : it.k);

function run(rule, tou, pick, filt, seed, FENCE) {
  const { W, G } = L.fresh(seed), S = G.state, D = W.SHL_DATA, K = G._k, BK = W.SHL_BLACK, LAW = W.SHL_LAW;
  const C = D.BLACK.STEAL, rng = L.mulberry(seed ^ 0x57ea1);
  if (rule !== 'old') C.maxPrice = 100;
  if (rule === 'new' || rule === 'newC' || rule === 'newC2' || rule === 'newPin') D.DARK.WATCH = 0;
  G._debug.calmWx(true); G._debug.forceWeather('clear');
  S.silver = 1000; // 夠付賄賂；淨值另算
  const setTou = () => { S.prof.tou = S.prof.tou || { lv: 0, xp: 0 }; S.prof.tou.lv = tou; S.prof.tou.xp = 0; };
  const r = { rule, tou, pick, filt, seed, attempts: 0, ok: 0, det: 0, gross: 0, bribe: 0, w0: 0, w: 0, arrests: 0, refused: 0, informs: 0, choice: {}, shut: 0, karma: 0, watchDays: 0, maxTier: 0, t3days: 0, tierDays: [0, 0, 0, 0, 0], dayGross: [], dayDet: [], dayCost: [], stealP: null, q: null };
  const wOf = () => (S.wanted.wang ? S.wanted.wang.w : 0);
  // 盤查：有賄賂選項就賄賂（§6.5′ 的成本路線），沒有就說服，再沒有就認罪
  const resolve = () => {
    const ev = S.event, ks = ((ev.dyn && ev.dyn.opts) || []).map((x) => x.k);
    const k = ['c_bribe', 'c_talk', 'c_accept'].find((x) => ks.includes(x)) || 'c_accept';
    r.choice[k] = (r.choice[k] || 0) + 1;
    G.eventChoose(k); if (S.event && S.event.result) G.eventDone(); else S.event = null;
  };
  for (let day = 0; day < DAYS; day++) {
    // 早上 07:00（第 1 天從開局時刻推到 07:00）
    const d0 = Math.floor(S.t / 1440) + (S.t % 1440 >= 420 ? 1 : 0);
    if (day > 0 || S.t % 1440 > 420) K.passTime((d0 * 1440 + 420 - S.t) / 60, {});
    else K.passTime((420 - (S.t % 1440)) / 60, {});
    S.event = null; S.combat = null; S.dead = null; S.food = 100; S.fat = 0; S.hp = G.maxHp(); S.cold = 0;
    if (S.scene === 'law' || S.jail) { r.arrests++; break; }
    if (rule === 'newPin') { S.karma.k = 0; S.karma.tier = 'normal'; if (S.wanted.wang) { S.wanted.wang.w = 0; S.wanted.wang.tier = 0; } }
    { const ww = S.wanted.wang, tt = ww ? ww.tier : 0; r.tierDays[tt]++; if (tt >= 3) r.t3days++; r.maxTier = Math.max(r.maxTier, tt); }
    K.enterNode('huiyao');
    const wd = Math.floor(S.t / 1440), shut = {};
    if (S.dark && S.dark.watch && S.dark.watch.huiyao >= wd + 1) r.watchDays++;
    let g = 0, dd = 0, rr = 0, guard = 0; const cost0 = r.bribe + r.w;
    while (S.t % 1440 < 1200 - 30 && guard++ < 60) {
      setTou();
      const p = BK.stealP(false), q = LAW.pDetect({ loc: 'huiyao', stealOk: true }), Dd = 1 - p + p * q;
      if (r.stealP === null) { r.stealP = p; r.q = q; }
      const thr = filt === 'thr' ? (11 * Dd) / p : 1;
      // 找候選：各店能偷的列
      const cand = [];
      const order = pick === 'uni' ? SHOPS.slice(rr % 3).concat(SHOPS.slice(0, rr % 3)) : SHOPS;
      for (const b of order) {
        if (shut[b]) continue;
        if (LAW.refuse(b)) { r.refused++; shut[b] = 'refused'; continue; } // 兇名、通緝第 3 檔起：藥鋪、鐵鋪不讓進
        S.townTab = b; S.scene = 'town'; // 只看貨架（buyPrice 要 townTab），不觸發進門事件
        const rows = G.shopRows().map((row, i) => ({ b, i, row, v: FENCE[key(row.it)] || 0, price: G.buyPrice(row) })).filter((o) => o.row.stock > 0 && o.price <= C.maxPrice && !G.rowLocked(o.row) && o.v >= thr);
        S.townTab = null;
        rows.forEach((o) => cand.push(o));
        if (pick === 'uni' && rows.length) break;
      }
      if (!cand.length) break;
      let o;
      if (pick === 'exp') o = cand.reduce((a, x) => (x.v > a.v ? x : a));
      else { const sameShop = cand.filter((x) => x.b === cand[0].b); o = sameShop[Math.floor(rng() * sameShop.length)]; rr++; }
      // 走進店：仇家告發（npcb.js bld.enter）會先開一次盤查；照賄賂處理、記成本，處理完當作已進門（then: enter）
      const ws = wOf(), ss = S.silver;
      S.townTab = null; S.event = null; G.setTab(o.b);
      if (S.event && S.event.law) { r.informs++; resolve(); S.townTab = o.b; S.scene = 'town'; }
      r.bribe += Math.max(0, ss - S.silver); r.w += Math.max(0, wOf() - ws); S.silver = Math.max(S.silver, 1000);
      if (S.scene === 'law' || S.jail || S.combat) { r.arrests++; S.event = null; S.combat = null; break; }
      if (S.townTab !== o.b) { r.refused++; shut[o.b] = 'refused'; continue; }
      if (rule !== 'old') delete BK.X().stole[o.b]; // 新規則：不限次
      S.pack = new Array(G.bagCap()).fill(null); // 每次都空出行囊（贓物照收贓值記帳）
      const w0 = wOf(), s0 = S.silver;
      const res = BK.steal(o.i, false);
      if (!res) { shut[o.b] = 'done'; continue; } // 舊規則：今天這家已下過手（引擎 stealDone 擋下）
      r.attempts++;
      if (res.ok) { r.ok++; const it = S.pack.find((x) => x && (x.mark || (x.eq && x.eq.mark))); const v = it ? FENCE[key(it)] || 0 : 0; g += v; }
      if (res.det) {
        dd++;
        if (S.event && S.event.law) resolve();
        if (rule !== 'old') shut[o.b] = 'shelf'; // 新規則：店主收架＝當日
      }
      r.bribe += Math.max(0, s0 - S.silver); S.silver = Math.max(S.silver, 1000);
      r.w += Math.max(0, wOf() - w0);
      if (S.scene === 'law' || S.jail || S.combat) { r.arrests++; S.event = null; S.combat = null; break; }
    }
    r.shut += Object.values(shut).filter((x) => x === 'shelf').length;
    r.dayGross.push(g); r.dayDet.push(dd); r.dayCost.push(r.bribe + r.w - cost0); if (day === 0) r.day1Att = r.attempts; r.gross += g; r.det += dd;
  }
  r.karma = S.karma.k; r.karmaTier = S.karma.tier; r.wEnd = wOf(); r.tierEnd = S.wanted.wang ? S.wanted.wang.tier : 0; r.maxTier = Math.max(r.maxTier, r.tierEnd);
  r.oathSteal = S.evil && S.evil.oath && S.evil.oath.done ? S.evil.oath.done.steal || 0 : 0; r.worldSteal = S.evil && S.evil.w && S.evil.w.deeds ? S.evil.w.deeds.steal || 0 : null;
  return r;
}

const FENCE = fenceTable();
const per = [], t0 = Date.now();
RULES.forEach((rule) => TOU.forEach((tou) => PICKS.forEach((pick) => FILTERS.forEach((filt) => {
  SEEDS.forEach((sd) => per.push(run(rule, tou, pick, filt, sd, FENCE)));
  process.stderr.write(rule + ' tou' + tou + ' ' + pick + ' ' + filt + ' ' + ((Date.now() - t0) / 1000).toFixed(0) + 's\n');
}))));
const rows = per.map((r) => ({ decay: KTAG, rule: r.rule, tou: r.tou, pick: r.pick, filt: r.filt, seed: r.seed, stealP: L.r2(r.stealP), q: L.r2(r.q), attempts: r.attempts, ok: r.ok, det: r.det, gross: r.gross, bribe: r.bribe, w: r.w, net: r.gross - r.bribe - r.w, arrests: r.arrests, refused: r.refused, informs: r.informs, choices: JSON.stringify(r.choice), shelfDays: r.shut, watchDays: r.watchDays, karmaEnd: r.karma, karmaTier: r.karmaTier, day1Gross: r.dayGross[0], day1Cost: r.dayCost[0], day1Net: r.dayGross[0] - r.dayCost[0], day1Det: r.dayDet[0], day1Attempts: r.day1Att, wEnd: r.wEnd, tierEnd: r.tierEnd, maxTier: r.maxTier, t3days: r.t3days, tierDays: r.tierDays.join('/') }));
L.csv('steal_per_seed_k' + KTAG + '_' + RULES.join('-') + '_tou' + TOU.join('-') + '_' + PICKS.join('-') + '_' + FILTERS.join('-') + '.csv', rows);
require('fs').writeFileSync(require('path').join(L.CSV, 'steal_fence.json'), JSON.stringify(FENCE, null, 1) + '\n');
console.log(JSON.stringify({ N, DAYS, RULES, decay: KTAG, patch: L.PATCH, seeds: 'lib.js seeds(' + N + ', 6505)', rows: rows.length, ms: Date.now() - t0 }));
