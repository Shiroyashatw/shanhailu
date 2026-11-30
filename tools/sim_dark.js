#!/usr/bin/env node
/* 《山海錄》暗路的待驗算（SPEC-DARK 第 15 節）。DEV-DARK-a 先做骨架與共用的 setup()；b–e 各加自己的一段（一個函式、一個子指令）。
 * 用法：node tools/sim_dark.js [子指令…] [--seeds=N] [--days=N]
 *   a-d3  流向帳對匪勢：每天賣 2 件兵器、5 份藥給斷路幫（直接記帳，買主在 b、c），120 日的匪勢分布，對照不介入；偏移有沒有被 OFF_CAP.B 封住
 *   a-d4  落款追查：每週賣 2 件有匠印的刀，一季（30 日）內被追到的比例（只有鎮衙清營會觸發：模擬裡沒有玩家去端據點、打剿匪事件）
 *   a-d5  內丹讓獸潮守方判定下降的最壞情況（Geff 1、2；軍需 jun 的 −0.2 由 e 接上後一起看）
 *   a-d6  黑買主每日收量與穩賺迴圈掃描：把規格 10.2 與第 4 節表上的買主臨時登記進去（本包不上線），議價 1.00／1.15／1.40，
 *         列每家每日上限內的最大收入；所有店的貨架 × 所有黑買主，找「店裡買、黑市賣」的正利潤
 *   b     DEV-DARK-b：D-1（偷、劫、暗藥的每小時，照真的程式跑 --n 次）、D-2（同一局連做偷竊或官道埋伏，扣「現在去繳清」的罰金，第幾次轉負）、
 *         D-8（假藥賣 N 份隔天被認出的比例：手算 1 − 0.85^N 對照真的 time.newDay 處理器）
 *   e     DEV-DARK-e：D-5 接上軍需 jun 之後的獸潮守方最壞情況（Geff 1、2；另列加通敵、加守線上評）；8.3 倒賣軍需一箱照真的買價賣、官單每件與每日上限
 *   c     DEV-DARK-c：D-1（爐匠長刀賣鐵鋪／黑攤／鬼市、機骨胚、私礦赤銅黑賣與報稅，照真的程式算價、真的在私礦口挖）、
 *         D-6（洪爐會、窯幫的黑買主：議價三檔的每日上限；所有店的貨架 × 這幾家，找「店裡買、黑市賣」的正利潤）
 *   d     DEV-DARK-d：D-1 活捉灰髯狼／山豬／赤鬃異豬賣馴獸棚的每小時（真的打 --n 頭），對照打死賣皮肉；寄魂鋪收內丹的價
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

// ---------- DEV-DARK-b：D-1、D-2、D-8 ----------
// 戰鬥：同 tools/sim_black.js（四成五血以下喝藥、沒藥兩成五以下撤退）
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
function darkB() {
  const N = opt('n', 200), out = {};
  const GUI = (E) => E.D.BLACK.CH.guishiA * (1 - E.D.BLACK.TIERS[0].c); // 記號物賣鬼市（聲望 0）＝0.6375
  // D-1 扒錢袋（渡陰關，一天一次、半小時）
  const pick = (shen, tou) => {
    const E = setup(11), { K, S, BK } = E; S.attr.shen = shen; S.prof.tou.lv = tou; let sv = 0, ok = 0, det = 0;
    for (let i = 0; i < N; i++) {
      S.t = (10 + i) * 1440 + 600; S.event = null; S.case = null; S.wanted = {}; S.dead = false; S.hp = E.G.maxHp(); S.food = 80; S.fat = 0; S.scene = 'town'; S.townTab = null; K.enterNode('duyin'); delete BK.X().stole['street:duyin'];
      const s0 = S.silver, r = BK.steal('street', false) || {}; if (r.ok) { ok++; sv += S.silver - s0; } if (r.det) det++;
    }
    return { shen, tou, P: E.S.world.towns.duyin.P, okPct: A.pct(ok, N), detPct: A.pct(det, N), silverPer: r2(sv / N), perHour: r2(sv / N / E.D.BLACK.STEAL.hours) };
  };
  out.pick = [pick(10, 0), pick(20, 25)];
  // D-1 店鋪偷（灰窯天星分號，架上 40 兩以下；偷到的貨照鬼市 0.6375 估）
  const shop = (shen, tou) => {
    const E = setup(13), { G, K, S, BK, D } = E; S.attr.shen = shen; S.prof.tou.lv = tou; let val = 0, ok = 0, det = 0, shelf = 0;
    for (let i = 0; i < N; i++) {
      S.t = (10 + i) * 1440 + 600; S.event = null; S.case = null; S.wanted = {}; S.dead = false; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.pack = S.pack.map(() => null); S.scene = 'town'; S.townTab = null; K.enterNode('huiyao'); G.setTab('hy_market'); delete BK.X().stole.hy_market;
      const rows = G.shopRows().map((row, j) => ({ row, j, p: G.buyPrice(row) })).filter((o) => o.row.stock > 0 && o.p <= D.BLACK.STEAL.maxPrice);
      if (!rows.length) continue; const o = rows[Math.floor(K.wrnd('sim-dark-b-shop', i, 0) * rows.length)]; shelf += o.p;
      const r = BK.steal(o.j, false); if (r && r.ok) { ok++; const it = S.pack.find((x) => x && BK.markOf(x)); if (it) val += BK.baseVal(Object.assign({}, it, { n: 1 })) * GUI(E); } if (r && r.det) det++;
    }
    return { shen, tou, okPct: A.pct(ok, N), detPct: A.pct(det, N), shelfAvg: r2(shelf / N), valuePer: r2(val / N), perHour: r2(val / N / E.D.BLACK.STEAL.hours) };
  };
  out.shop = [shop(10, 0), shop(20, 25)];
  // D-1 埋伏：官道 gd19（巡邏放走）、野徑 sj02；行人喝令、行商動手；劫來的貨照鬼市 0.6375 估
  const amb = (loc) => {
    const o = { n: 0, who: {}, dead: 0, silver: 0, goods: 0, hours: 0, det: 0 };
    A.seeds(N, 40).forEach((sd) => {
      const E = setup(sd), { G, K, S, BK, D } = E; S.t = 3 * 1440 + 9 * 60; S.silver = 0; G._debug.addItem({ k: 'pot_hp', n: 2 }); K.enterNode(loc);
      const t0 = S.t, who = BK.ambush(); o.n++; o.who[who] = (o.who[who] || 0) + 1; if (!S.event) { o.hours += (S.t - t0) / 60; return; }
      G.eventChoose(who === 'walker' ? 'demand' : who === 'trader' ? 'fight' : 'let'); if (S.combat && fight(G, S) === 'dead') o.dead++;
      o.hours += (S.t - t0) / 60; o.silver += Math.max(0, S.silver);
      S.pack.forEach((it) => { if (it && BK.markOf(it)) o.goods += (D.PRICES.duyin[it.k] || 0) * it.n * GUI(E); });
      if (S.wanted.wang && S.wanted.wang.w > 0) o.det++;
    });
    return { loc, n: o.n, who: o.who, deadPct: A.pct(o.dead, o.n), silverPer: r2(o.silver / o.n), goodsPer: r2(o.goods / o.n), hoursPer: r2(o.hours / o.n), perHour: r2((o.silver + o.goods) / o.hours), detPct: A.pct(o.det, o.n) };
  };
  out.ambush = [amb('gd19'), amb('sj02')];
  // D-1 暗藥與傷藥：照真的配方煉一份，各買主的價；對照材料直接賣藥攤（×1.15）
  {
    const E = setup(17), { G, K, S, BK, D } = E; S.t = 3 * 1440 + 21 * 60; BK.X().known.guishi = true; BK.X().raidDay = G.Time.wdayOf(S.t); BK.X().rep = 10;
    const at = (bid) => { S.scene = 'town'; S.townTab = null; K.enterNode('houxiang'); G.setTab(bid); };
    const raw = (rid) => { const RC = G.Craft.recipe('yao', rid); return Object.keys(RC.mats).reduce((a, k) => a + Math.floor(RC.mats[k] * (D.PRICES.duyin[k] || 0) * 1.15), 0); };
    out.drugs = [['r_mh', 'houxiang_0'], ['r_ruanjin', 'houxiang_0'], ['r_dc', 'houxiang_0'], ['r_mh', 'houxiang_1'], ['r_dc', 'houxiang_2']].map(([rid, bid]) => {
      const it = BK.drug(rid, 1); K.addItem(BK.drug('r_dc', 1)); at(bid); const p = G.sellPrice(it); return { rid, at: bid, price: p, matsSell: raw(rid), overRaw: p - raw(rid) };
    });
    S.t = 3 * 1440 + 11 * 60; S.scene = 'town'; S.townTab = null; K.enterNode('heitan'); G.setTab('heitan_0'); const hp = G.sellPrice({ k: 'pot_hp', n: 1 }), an = G.sellPrice({ k: 'antidote', n: 1 });
    K.enterNode('duyin'); G.setTab('dy_apoth'); out.heal = { heitanPotHp: hp, heitanAntidote: an, apothPotHp: G.sellPrice({ k: 'pot_hp', n: 1 }), apothAntidote: G.sellPrice({ k: 'antidote', n: 1 }) };
  }
  // D-2：同一局連做 K 次，每次之後「現在去繳清」的罰金（0.5 × W² ÷ 10；重罪不收罰金，記 felony）
  const run2 = (kind) => {
    const KMAX = 30, net = Array(KMAX).fill(0), fel = Array(KMAX).fill(0), M = Math.max(20, Math.round(N / 5));
    A.seeds(M, 90).forEach((sd) => {
      const E = setup(sd), { G, K, S, BK, D, W } = E, L = W.SHL_LAW; let gross = 0;
      for (let k = 0; k < KMAX; k++) {
        S.t = (10 + k) * 1440 + 600; S.event = null; S.case = null; S.combat = null; S.dead = false; S.hp = G.maxHp(); S.food = 80; S.fat = 0;
        if (kind === 'pick') {
          S.scene = 'town'; S.townTab = null; K.enterNode('duyin'); delete BK.X().stole['street:duyin'];
          const s0 = S.silver; BK.steal('street', false); gross += Math.max(0, S.silver - s0); if (S.event && S.event.law) L.choose('c_accept');
        } else {
          K.enterNode('gd19'); const s0 = S.silver; const who = BK.ambush(); if (S.event) G.eventChoose(who === 'walker' ? 'demand' : who === 'trader' ? 'fight' : 'let');
          if (S.combat) { S.combat.enemies.forEach((e) => G._debug.killEnemy(e)); G._debug.victory(); G.lootDone(); }
          gross += Math.max(0, S.silver - s0) + S.pack.reduce((a, it) => a + (it && BK.markOf(it) ? (D.PRICES.duyin[it.k] || 0) * it.n * GUI(E) : 0), 0);
          S.pack = S.pack.map((it) => (it && BK.markOf(it) ? null : it));
        }
        const w = S.wanted.wang ? S.wanted.wang.w : 0; net[k] += gross - 0.5 * w * w / 10; if (S.wanted.wang && S.wanted.wang.felony) fel[k]++;
      }
    });
    const mean = net.map((x) => r2(x / M)), marg = mean.map((x, k) => r2(x - (k ? mean[k - 1] : 0)));
    return { kind, seeds: M, netAt: { 1: mean[0], 3: mean[2], 5: mean[4], 10: mean[9], 20: mean[19], 30: mean[29] }, marginalNegFrom: marg.findIndex((x) => x < 0) + 1, cumNegFrom: mean.findIndex((x) => x < 0) + 1, felonyPctAt10: A.pct(fel[9], M), felonyPctAt30: A.pct(fel[29], M) };
  };
  out.d2 = [run2('pick'), run2('road')];
  // D-8：賣 N 份，隔天 00:00 照真的處理器擲
  {
    const M = Math.max(200, N); out.d8 = [1, 2, 4, 6].map((n) => {
      let hit = 0;
      A.seeds(M, 200 + n).forEach((sd, i) => {
        const E = setup(sd), { S, DK, TM, K } = E; S.t = (20 + i % 50) * 1440 + 600; const x = DK.X(true); x.fakeSold = [{ bid: 'hy_apoth', day: K.dayOf(S.t), n, what: '金創藥水' }];
        S.t = K.dayOf(S.t) * 1440; TM.emit('time.newDay', { day: K.dayOf(S.t) }); if (x.fakeBan && x.fakeBan.hy_apoth) hit++;
      });
      return { n, hand: r2(1 - Math.pow(0.85, n)), sim: r2(hit / M) };
    });
  }
  return out;
}

// ---------- DEV-DARK-e：D-5（軍需 jun 接上後的最壞情況）、8.3 倒賣軍需與官單的實價 ----------
function darkE() {
  const out = {}, F0 = A.FILES.slice();
  // audit_lib 的清單沒有從軍：照 index.html 的位置臨時補 mil_data.js、mil.js，跑完還原（不改 audit_lib）
  A.FILES.splice(A.FILES.indexOf('route_data.js') + 1, 0, 'mil_data.js'); A.FILES.splice(A.FILES.indexOf('route_leather.js') + 1, 0, 'mil.js');
  // D-5：內丹上限 −0.15 ＋ 軍需上限 −0.2（照真的 tide.def 修正器）；另列再加通敵 −0.3 的情況
  {
    const E = setup(1), P = E.D.WORLD.P_DEF; E.DK.add('core', 10); E.DK.add('jun', 5);
    const c = { town: 'huiyao', day: 1, tide: { start: 1, end: 2 } }, dark = E.TM.modAdd('tide.def', c);
    const tr = E.D.MIL.TREASON.def, line = E.D.MIL.LINE.reward[3].def;
    out.d5 = [1, 2].map((g) => ({ Geff: g, base: P[g], darkMods: r2(dark), worst: r2(Math.max(0, P[g] + dark)), withTreason: r2(Math.max(0, P[g] + dark + tr)), withLineTop: r2(P[g] + dark + line), ok15: P[g] + dark >= 0.15 }));
  }
  // 8.3：一箱拆開，照真的買價賣（鬼市聲望 0；斷路幫收軍糧與短刃、藥水進鬼市）；押運 4 小時＋拆箱、繞黑市約 2 小時＝6 小時
  const crate = (f, entry) => {
    const E = setup(3), { G, K, S, BK, D, R } = E; S.t = 3 * 1440 + 11 * 60; S.equip.bag = G._debug.newEq('bag_trade').eq; K.padPack();
    K.enterNode(D.BUILDINGS[entry].place); G.setTab(entry); R.join(f);
    const j = { id: 'jsim', f, entry, kind: 'mil', op: 'convoy', to: entry, hours: 0, worked: 0, title: '押軍需', pay: { silver: 0, rep: 2 }, taken: 3, due: 6 };
    S.jobs.push(j); K.addItem({ k: 'mil_crate', n: 1 }); K.enterNode('gd19'); R.runAction(f + '_unpack');
    const goods = S.pack.filter((it) => it && G.markOf(it));
    const price = (loc, bid, it) => { S.scene = 'town'; S.townTab = null; K.enterNode(loc); G.setTab(bid); return G.sellPrice(it) * (it.k === 'eq' ? 1 : it.n); };
    BK.X().known.guishi = true; BK.X().raidDay = G.Time.wdayOf(S.t);
    S.t = 3 * 1440 + 22 * 60; const gui = goods.reduce((a, it) => a + price('houxiang', 'houxiang_0', it), 0);
    const guiPot = goods.filter((it) => it.k === 'pot_hp').reduce((a, it) => a + price('houxiang', 'houxiang_0', it), 0);
    S.t = 4 * 1440 + 11 * 60; const stall = goods.filter((it) => it.k !== 'pot_hp').reduce((a, it) => a + price('heitan', 'heitan_0', it), 0);
    const best = Math.max(gui, stall + guiPot);
    return { f, goods: goods.map((it) => (it.k === 'eq' ? it.eq.base : it.k + '×' + it.n)).join(' '), guishiAll: gui, stallPlusGuishiPot: stall + guiPot, perHour6: r2(best / 6), hand: f === 'dawn' ? '31–33' : '—' };
  };
  out.crate = [crate('dawn', 'px_drill'), crate('warlord', 'dy_tower')];
  // 官單：渡陰關軍械坊每件幾兩、一天上限
  { const E = setup(5), { G, K, D } = E; K.enterNode('duyin'); G.setTab('dy_smith'); out.guandan = { price: G.sellPrice({ k: 'zhishi', n: 1 }), spec: D.MIL.GUAN.price, cap: D.MIL.GUAN.cap, perDay: G.sellPrice({ k: 'zhishi', n: 1 }) * D.MIL.GUAN.cap }; }
  A.FILES.splice(0, A.FILES.length, ...F0);
  return out;
}

// ---------- DEV-DARK-c：D-1（洪爐會、窯幫那幾列）、D-6（洪爐會、窯幫的黑買主：每日上限與店貨穩賺掃描） ----------
function darkC() {
  const out = {};
  const E = setup(19), { G, K, S, D, DK, BK, R } = E;
  const at = (loc, bid) => { S.scene = 'town'; S.townTab = null; S.combat = null; S.event = null; K.enterNode(loc); if (bid) G.setTab(bid); };
  const member = (f, rk) => { R.ensure(); delete S.ident.hist[f]; S.ident.guilds[f] = { rank: rk, since: 1, feats: [] }; };
  const forged = (base, mark) => { const it = K.newEq(base); it.eq.sign = { f: 'honglu', mark, rid: 'p_' + base, day: 1, mats: {} }; return it; };
  // D-1 爐匠長刀：鐵鋪（明，有匠印）對黑攤（×1.5；匪勢 50 以上 ×1.8）對鬼市（不落款 ×1.3）；工時照規格 8.3 的 8 小時（含挖礦）
  S.t = 5 * 1440 + 11 * 60; member('honglu', 2);
  const sw = forged('saber', true), su = forged('saber', false);
  at('huiyao', 'hy_smith'); const smith = G.sellPrice(sw), smithU = G.sellPrice(su);
  at('heitan', 'heitan_0'); S.world.region.B = 30; const stall = G.sellPrice(sw); S.world.region.B = 60; const stallHi = G.sellPrice(sw); S.world.region.B = 30;
  S.t = 5 * 1440 + 22 * 60; BK.X().known.guishi = true; BK.X().raidDay = G.Time.wdayOf(S.t); at('houxiang', 'houxiang_0'); const gs = G.sellPrice(su);
  const H = 8; out.saber = { smith, smithUnsigned: smithU, stall, stallB50: stallHi, guishiUnsigned: gs, perHour: { smith: r2(smith / H), stall: r2(stall / H), stallB50: r2(stallHi / H), guishi: r2(gs / H) }, ratioStall: r2(stall / smith) };
  // 機骨胚：粗鐵 ×4（照石記鐵鋪架上的買價算料錢）→ 換骨暗診 70
  at('houxiang', 'houxiang_3'); K.addItem({ k: 'jigu', n: 1 }); const jg = G.sellPrice(S.pack[S.pack.findIndex((it) => it && it.k === 'jigu')]);
  out.jigu = { price: jg, oreFe4: 4 * (D.PRICES.huiyao.ore_fe || 0), patPrice: R.forge.DARK.patPrice, hours: 10, perHour: r2(jg / 10) }; // 挖粗鐵 4 × 2 小時＋打 2 小時（照圖樣真的打過一次：2 小時）
  // D-1 私礦口：真的在赤石廢礦挖（一天 2 件、每件 2 小時），黑賣鹽驢棚、對照報稅後賣渡陰關軍械坊（把頭賣礦 ×1.15）、對照正礦脈賣灰窯石記鐵鋪
  S.pack = S.pack.map(() => null); member('yaobang', 1); S.t = 6 * 1440 + 8 * 60; S.scene = 'wild'; K.enterNode('chishi'); G.nodeState('chishi').pts.yb_pit = 2;
  const t0 = S.t; G.gather('ore', 'yb_pit'); G.gather('ore', 'yb_pit'); const h = (S.t - t0) / 60, n = R.kiln.siCount();
  const one = () => S.pack[S.pack.findIndex((it) => it && it.k === 'ore_cu' && it.mark)];
  BK.X().known.yanlu = true; at('yanlupeng', 'yanlupeng_0'); const black = G.sellPrice(one());
  at('huiyao', 'hy_board'); const fee = R.kiln.taxFee(n);
  at('duyin', 'dy_smith'); const clean = { k: 'ore_cu', n: 1 }; const dyClean = G.sellPrice(clean); at('huiyao', 'hy_smith'); const hyClean = G.sellPrice(clean);
  out.si = { got: n, hours: h, black, blackPerHour: r2(n * black / h), taxPer: r2(fee / n), dySmith: dyClean, grayNet: r2(dyClean - fee / n), grayPerHour: r2((n * dyClean - fee) / h), hySmith: hyClean, lightPerHour: r2(n * hyClean / h) };
  // D-6：真的登記表（洪爐會、窯幫的黑買主），議價 1.00／1.15／1.40 的每日上限，與所有店的貨架 × 這幾家的穩賺掃描
  const mine = DK.reg(true).filter((b) => b.f === 'honglu' || b.f === 'yaobang');
  out.daily = []; out.loops = []; out.blocked = 0;
  [[10, 1.0], [25, 1.15], [50, 1.4]].forEach(([kou, bn]) => {
    S.attr.kou = kou; S.world.region.B = 60;
    mine.forEach((b) => {
      const it = b.k === 'eq' ? forged('saber', !b.unsignedOnly) : b.k === 'jigu' ? { k: 'jigu', n: 1 } : { k: 'ore_cu', n: 1, mark: { o: 'si', day: 1, c: 'dig' } };
      const p = DK.takes(b, it) ? DK.price(b, it) : 0; out.daily.push({ bargain: bn, id: b.id, at: b.at, price: p, cap: b.cap, max: p * b.cap });
    });
    Object.keys(D.BUILDINGS).forEach((bid) => {
      const B0 = D.BUILDINGS[bid]; if (!B0.stock || B0.black) return;
      S.scene = 'town'; S.loc = B0.place; S.townTab = bid;
      let rows = []; try { rows = G.shopRows() || []; } catch (e) { rows = []; }
      rows.forEach((row) => {
        if (!row || !row.it) return;
        const buy = G.buyPrice(row), it = row.it.k === 'eq' ? row.it : { k: row.it.k, n: 1 };
        mine.forEach((b) => { if (!DK.takes(b, it)) { out.blocked++; return; } const sell = DK.price(b, it); if (sell > buy) out.loops.push({ bargain: bn, shop: bid, item: it.k === 'eq' ? it.eq.base : it.k, buy, black: b.id, sell }); });
      });
    });
  });
  S.attr.kou = 10;
  return out;
}

// ---------- DEV-DARK-d：D-1 活捉 → 馴獸棚（8.3 的兩列）；4.3 內丹、活獸的黑價 ----------
// 真的打：平民起手（帶 2 瓶金創藥水），追到就打（不設陷、不先手）；命打到三成以下就活捉，打過頭（打死）就照殺算。
// 每頭的時間照 audit_hunt.js：追蹤＋戰鬥與收拾 1.5 小時；另加枯骨獸徑 ⇄ 馴獸棚來回 1 小時、每趟賣 2 頭（每日收量）＝每頭 0.5 小時。
// 對照：同樣打死，皮肉照灰窯天星的行情賣（audit_hunt.js 第 2 部分的「打獵 → 皮肉賣天星」）。
function darkD() {
  const N = opt('n', 200), HK = 1.5, TRIP = 0.5, out = {};
  const run = (foe) => {
    const o = { n: 0, cap: 0, overkill: 0, dead: 0, fled: 0, price: 0, killVal: 0, trap: 0 };
    A.seeds(N, 300).forEach((sd) => {
      const E = setup(sd), { G, K, S, D, W } = E; S.t = 5 * 1440 + 10 * 60; G._debug.addItem({ k: 'pot_hp', n: 2 }); G._debug.addItem({ k: 'trap', n: 1 });
      const pr = D.PRICES.huiyao, val = () => S.pack.reduce((a, it) => a + (it && pr[it.k] && it.k !== 'pot_hp' && it.k !== 'trap' ? pr[it.k] * it.n : 0), 0), v0 = val(); // 只算這一戰多出來的
      K.enterNode('kugu'); G._debug.startCombat([foe], { type: 'hunt', node: 'kugu' }); o.n++;
      for (let i = 0; S.combat && i < 80 && !S.dead; i++) {
        const c = S.combat, e = c.enemies[0], fr = S.hp / G.maxHp(), pot = G.countItem('pot_hp') > 0;
        if (e.hp > 0 && e.hp <= e.max * W.SHL_DARK_HUNT.C.HP) { G.combatAction('do', 'sl_cap'); continue; }
        if (fr < 0.45 && pot) { G.combatAction('potion'); continue; }
        if (fr < 0.25 && !pot) { G.combatAction('retreat'); continue; }
        G.combatAction(e.intent && e.intent.k === 'heavy' ? 'defend' : 'attack');
      }
      if (S.dead) { o.dead++; return; }
      if (S.scene !== 'loot') { o.fled++; return; }
      if (G.countItem('live_' + foe)) { o.cap++; o.trap += 8; S.known.xunshou = true; S.scene = 'town'; S.townTab = null; K.enterNode('xunshou'); G.setTab('xunshou_0'); o.price += G.sellPrice(S.pack.find((x) => x && x.k === 'live_' + foe)); }
      else { o.overkill++; o.killVal += val() - v0; }
    });
    const hrs = o.n * HK + o.cap * TRIP;
    return { foe, n: o.n, capPct: A.pct(o.cap, o.n), overkillPct: A.pct(o.overkill, o.n), deadPct: A.pct(o.dead, o.n), fledPct: A.pct(o.fled, o.n),
      livePrice: o.cap ? r2(o.price / o.cap) : 0, perHour: r2((o.price + o.killVal - o.trap) / hrs), killValPerOverkill: o.overkill ? r2(o.killVal / o.overkill) : 0 };
  };
  out.live = ['wolf', 'boar', 'redboar'].map(run);
  // 對照：打死、皮肉賣天星（不活捉）：同一套打法，命不設門檻
  const kill = (foe) => {
    let v = 0, n = 0, ok = 0;
    A.seeds(N, 300).forEach((sd) => {
      const E = setup(sd), { G, K, S, D } = E; S.t = 5 * 1440 + 10 * 60; G._debug.addItem({ k: 'pot_hp', n: 2 }); const pr = D.PRICES.huiyao, val = () => S.pack.reduce((a, it) => a + (it && pr[it.k] && it.k !== 'pot_hp' ? pr[it.k] * it.n : 0), 0), v0 = val();
      K.enterNode('kugu'); G._debug.startCombat([foe], { type: 'hunt', node: 'kugu' }); n++;
      if (fight(G, S) !== 'win') return; ok++;
      v += val() - v0;
    });
    return { foe, n, winPct: A.pct(ok, n), valuePerKill: ok ? r2(v / ok) : 0, perHour: r2(v / (n * HK)) };
  };
  out.kill = ['wolf', 'boar', 'redboar'].map(kill);
  // 4.3：內丹、活獸的黑價（議價 1.00）
  {
    const E = setup(5), { G, K, S, BK } = E; S.t = 3 * 1440 + 11 * 60; BK.X().known.guishi = true; S.scene = 'town'; S.townTab = null; K.enterNode('houxiang'); G.setTab('houxiang_2');
    G._debug.addItem({ k: 'beast_core', n: 1 }); out.core = { jihun: G.sellPrice(S.pack.find((x) => x && x.k === 'beast_core')), duyinMarket: E.D.PRICES.duyin.beast_core };
  }
  return out;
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
if (want('b')) res.b = darkB();
if (want('e')) res.e = darkE();
if (want('c')) res.c = darkC();
if (want('d')) res.dd = darkD();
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
if (res.b) {
  const b = res.b;
  console.log('== DEV-DARK-b D-1 扒錢袋（渡陰關）'); b.pick.forEach((r) => console.log('  ', JSON.stringify(r)));
  console.log('== D-1 店鋪偷（灰窯天星分號，架上 ≤ 40 兩，貨照鬼市 0.6375）'); b.shop.forEach((r) => console.log('  ', JSON.stringify(r)));
  console.log('== D-1 埋伏（行人喝令、行商動手、巡邏放走；貨照鬼市 0.6375）'); b.ambush.forEach((r) => console.log('  ', JSON.stringify(r)));
  console.log('== D-1 暗藥（照配方煉一份）'); b.drugs.forEach((r) => console.log('  ', JSON.stringify(r))); console.log('  ', JSON.stringify(b.heal));
  console.log('== D-2 連做幾次轉負（扣繳清罰金 0.5×W²÷10）'); b.d2.forEach((r) => console.log('  ', JSON.stringify(r)));
  console.log('== D-8 假藥隔天被認出'); b.d8.forEach((r) => console.log('  ', JSON.stringify(r)));
}
if (res.e) {
  const e = res.e;
  console.log('== DEV-DARK-e D-5 獸潮守方（內丹 −0.15 ＋ 軍需 −0.2）'); e.d5.forEach((r) => console.log('  ', JSON.stringify(r)));
  console.log('== 8.3 倒賣軍需（一箱，6 小時）'); e.crate.forEach((r) => console.log('  ', JSON.stringify(r)));
  console.log('== 官單', JSON.stringify(e.guandan));
}
if (res.c) {
  const c = res.c;
  console.log('== DEV-DARK-c D-1 爐匠長刀（白、工時照 8.3 的 8 小時）'); console.log('  ', JSON.stringify(c.saber));
  console.log('== D-1 機骨胚'); console.log('  ', JSON.stringify(c.jigu));
  console.log('== D-1 私礦口赤銅（真的挖：件數、小時）'); console.log('  ', JSON.stringify(c.si));
  console.log('== D-6 洪爐會、窯幫黑買主的每日上限（匪勢 60）'); c.daily.forEach((r) => console.log('  議價 ' + r.bargain.toFixed(2) + '  ' + r.id.padEnd(16) + r.at.padEnd(12) + ' 每件 ' + String(r.price).padStart(3) + ' × ' + r.cap + ' ＝ ' + r.max));
  console.log('  店貨被 take 擋下次數：' + c.blocked + '；店裡買、黑買主賣有正利潤的組合：' + c.loops.length + (c.loops.length ? '' : '（沒有）'));
  c.loops.slice(0, 12).forEach((l) => console.log('   ', JSON.stringify(l)));
}
if (res.dd) {
  console.log('== DEV-DARK-d D-1 活捉 → 馴獸棚（每頭 1.5 小時＋來回攤 0.5 小時；打過頭的照皮肉賣天星算；扣夾子 8 兩）'); res.dd.live.forEach((r) => console.log('  ', JSON.stringify(r)));
  console.log('== 對照：打死、皮肉賣天星（每頭 1.5 小時）'); res.dd.kill.forEach((r) => console.log('  ', JSON.stringify(r)));
  console.log('== 4.3 寄魂鋪收內丹', JSON.stringify(res.dd.core));
}
