#!/usr/bin/env node
/* 《山海錄》邪派的待驗算（SPEC-EVIL 第 17 節）。DEV-EVIL-QQ 先放窮奇寨的兩段；黑水盟、九幽殿之後各加一個子指令。
 * 用法：node tools/sim_evil.js [qq-e1] [qq-e4] [--seeds=N] [--days=N]
 *   hs     黑水盟（E-5 水票、E-1 差事時薪）：要開瀏覽器，放在 tools/sim_evil_hs.js，這裡只轉過去（node tools/sim_evil.js hs [--n=N]）
 *   qq-e1  E-1 窮奇寨差事的時薪：守卡照真的程式站班（策略：錢夠勒索就勒索、不夠照章、窮人放走、巡邏放行），
 *          列每班的錢、門功、善惡、評等分布；其餘差事用 D.QQ 與黑市的常數手算（劫道、銷贓、收刀、劫鏢）
 *   qq-e4  E-4 連續守卡 N 日（每日一班）對匪勢 B、人手、岔口一帶路險、B ≥ 40 的日數與世界綁票次數的影響，對照不守卡
 *   jy-e1   DEV-14：E-1 九幽殿殺手單的時薪（真的程式：抽目標、辦、被看見、通緝；往返照地圖時數）
 *   jy-tier DEV-14：販人四階照真的程式跑 --days 日（人手池、派單、暴露），列名目時薪、日收入、暴露率（SPEC-03 9.4 第 2 項的名目那一半）
 *   jy-e2   DEV-14：E-2 世界人路 --days 日（建議 240＝兩年）：帶走幾人、九尾樓累積幾人、渡陰關人口、難民棚（定案十一 17 乙：低於 60 才補）
 *   jy-e3   DEV-14：E-3 九尾樓贖身每人實際虧多少（真的 redeem，含親屬謝禮與破曉回報）
 * 在 Node 裡照 tools/audit_lib.js 的清單載入（AUDIT_FULL＝照 index.html 全部載入），每個種子一局新的。
 */
'use strict';
if (process.argv.includes('hs')) return require('./sim_evil_hs.js');
const fs = require('fs');
const path = require('path');
const A = require('./audit_lib');
// 照 index.html 的順序載入全部遊戲邏輯（含人事、邪派、對人下手；audit_lib 的清單沒有這幾個），不載畫面（ui*、scenes*、icons*、stage*、feel、vendor）
const JS = path.join(__dirname, '../js');
const LIST = (fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8').match(/src="js\/[^"]+"/g) || []).map((x) => x.slice(8, -1)).filter((f) => !/^(ui|scenes|icons|stage|feel|vendor)/.test(f));
A.fresh = (seed) => {
  global.window = {}; global.location = { search: '' };
  LIST.forEach((f) => { const p = path.join(JS, f); delete require.cache[require.resolve(p)]; require(p); });
  const W = global.window, G = W.SHL, _e = console.error; console.error = () => {};
  G.init({ seed, fresh: true, origin: 'drifter' }); console.error = _e;
  return { W, G };
};
const argv = process.argv.slice(2);
const opt = (k, d) => { const a = argv.find((x) => x.startsWith('--' + k + '=')); return a ? +a.split('=')[1] : d; };
const SEEDS = opt('seeds', 40), DAYS = opt('days', 30);
const CMDS = argv.filter((a) => !a.startsWith('--'));
const want = (c) => !CMDS.length || CMDS.includes(c);
const r2 = (x) => Math.round(x * 100) / 100;

function setup(seed) {
  const { W, G } = A.fresh(seed); const K = G._k, S = G.state, D = W.SHL_DATA;
  G._debug.calmWx(true); G._debug.forceWeather('clear');
  return { W, G, K, S, D, R: W.SHL_ROUTE, E: W.SHL_EVIL, Q: W.SHL_QQ, L: W.SHL_LAW, ST: W.SHL_SITES };
}
const keep = (E) => { const S = E.S; S.food = 90; S.fat = 0; S.cold = 0; S.hp = E.G.maxHp(); S.dead = false; S.combat = null; S.event = null; S.overlay = null; };
const at = (E, loc, bid) => { keep(E); E.S.townTab = null; E.K.enterNode(loc); if (bid) E.G.setTab(bid); };
function join(E, rk) {
  at(E, 'luzhang', 'luzhang_0'); E.E.learn('qiongqi'); E.E.takeOath('qiongqi'); E.L.act('rob', { seen: false }); E.S.silver += 50; E.R.join('qiongqi');
  if (rk >= 1) { E.S.rep.qiongqi = 12; E.R.tally('qq:top', 1); E.R.rankUp('qiongqi'); }
  E.S.event = null;
}
// 站一班（策略見檔頭）；回傳 { silver, rep, dk, grade, hours }
function shift(E) {
  const S = E.S, j = { id: 'jsim' + S.t, f: 'qiongqi', entry: 'luzhang_0', kind: 'qq_gate', hours: 1, worked: 0, pay: { silver: 20, rep: 0 }, taken: 1, due: 9999, title: '守卡' };
  S.jobs = [j]; at(E, 'luzhang', 'luzhang_0');
  const t0 = S.t, k0 = S.karma.k;
  if (!E.Q.startShift(j) || !S.qq.shift) return null;
  const C = E.D.QQ.GATE;
  for (let g = 0; g < 20 && S.qq.shift; g++) {
    const t = S.qq.shift.list[S.qq.shift.i], ks = S.event.dyn.opts.map((o) => o.k);
    const k = t.who === 'patrol' ? 'g_pass' : t.poor && ks.includes('g_free') && t.purse < C.fee ? 'g_free' : t.purse >= C.extort && ks.includes('g_ext') ? 'g_ext' : t.purse >= C.fee && ks.includes('g_toll') ? 'g_toll' : 'g_pass';
    E.G.eventChoose(k); E.G.eventDone();
  }
  const sum = S.event && S.event.result; E.G.eventDone();
  const grade = /上評/.test(sum) ? 3 : /中評/.test(sum) ? 2 : 1;
  const out = { silver: j.pay.silver, rep: j.pay.rep, dk: S.karma.k - k0, grade, hours: (S.t - t0) / 60 };
  S.jobs = [];
  return out;
}

// ---------- E-1 ----------
function e1() {
  const rows = [];
  A.seeds(SEEDS).forEach((seed) => {
    const E = setup(seed); join(E, 1);
    for (let d = 0; d < 5; d++) {
      E.S.t = (5 + d) * 1440 + 9 * 60; const r = shift(E); if (r) rows.push(r);
    }
  });
  const g = [1, 2, 3].map((x) => A.pct(rows.filter((r) => r.grade === x).length, rows.length));
  const sil = A.mean(rows.map((r) => r.silver)), h = A.mean(rows.map((r) => r.hours));
  console.log('E-1 守卡（' + rows.length + ' 班，' + SEEDS + ' 局）：每班 ' + r2(sil) + ' 兩、' + r2(h) + ' 小時 → ' + r2(sil / h) + ' 兩/小時（委託 9 兩/小時的 ' + r2(sil / h / 9) + ' 倍）');
  console.log('  門功每班 ' + r2(A.mean(rows.map((r) => r.rep))) + '；善惡每班 ' + r2(A.mean(rows.map((r) => r.dk))) + '；評等 下/中/上 ' + g.join('/') + '%');
  // 其餘差事【手算】：用遊戲裡的常數
  const W = setup(A.seeds(1)[0]), D = W.D, B = D.BLACK, Q = D.QQ, P = D.PRICES.duyin;
  const star = A.mean(B.STAR_GOODS.map((k) => P[k])), goods = (B.AMBUSH.goods[0] + B.AMBUSH.goods[1]) / 2, sv = (B.AMBUSH.silver[0] + B.AMBUSH.silver[1]) / 2;
  const robKeep = goods / 2 * star * B.CH.stall * Q.STALL + sv, robH = B.AMBUSH.hours + 2.5;   // 劫行商：貨交一半、剩下的賣黑攤（嘍囉 ×1.1）；埋伏 1 小時＋來回約 2.5 小時
  console.log('  劫一趟【手算】：劫到行商留下 ' + r2(robKeep) + ' 兩、約 ' + robH + ' 小時（不含沒碰到行商的那幾次）→ ' + r2(robKeep / robH) + ' 兩/小時；行商只占官道 30%、野徑 30%');
  const fn = (Q.FENCE.n[0] + Q.FENCE.n[1]) / 2, sale = fn * star * B.CH.stall * Q.STALL;
  console.log('  銷贓【手算】：' + fn + ' 件賣黑攤約 ' + r2(sale) + ' 兩、抽兩成 ' + r2(sale * Q.FENCE.keep) + ' 兩（規格 8–12 兩）');
  console.log('  劫鏢【手算】：' + (Q.ESCORT.goods[0] + Q.ESCORT.goods[1]) / 2 + ' 件鏢貨 × ' + r2(star) + ' 兩 × ' + Q.ESCORT.keep + ' ＝ ' + r2((Q.ESCORT.goods[0] + Q.ESCORT.goods[1]) / 2 * star * Q.ESCORT.keep) + ' 兩、門功 3、打兩個鏢師');
}

// ---------- E-4 ----------
function e4() {
  const run = (gate) => {
    const B30 = [], over40 = [], snatch = [], crew = [], risk = [], Bmax = [];
    A.seeds(SEEDS).forEach((seed) => {
      const E = setup(seed); if (gate) join(E, 1);
      let n40 = 0, mx = 0;
      for (let d = 0; d < DAYS; d++) {
        E.S.t = (2 + d) * 1440 + 9 * 60; keep(E);
        if (gate) shift(E);
        keep(E); const t = E.S.t, next = (3 + d) * 1440 + 9 * 60; E.G._debug.passTime((next - t) / 60, {});
        const B = E.S.world.region.B; if (B >= 40) n40++; mx = Math.max(mx, B);
      }
      B30.push(E.S.world.region.B); over40.push(n40); Bmax.push(mx); crew.push(E.S.world.region.crew);
      snatch.push(((E.S.hand && E.S.hand.snatch) || []).length + E.S.quests.filter((q) => /^hr/.test(q.id)).length);
      at(E, 'chakou'); E.S.scene = 'map'; risk.push(E.G.travelPreview('chishi').risk);
    });
    return { B: r2(A.mean(B30)), Bmax: r2(A.mean(Bmax)), over40: r2(A.mean(over40)), crew: r2(A.mean(crew)), risk: r2(A.mean(risk)), snatch: r2(A.mean(snatch)) };
  };
  const a = run(false), b = run(true);
  console.log('E-4 連續 ' + DAYS + ' 日（' + SEEDS + ' 局）：不守卡 vs 每日守卡一班');
  console.log('  第 ' + DAYS + ' 日匪勢 B：' + a.B + ' → ' + b.B + '（期間最高 ' + a.Bmax + ' → ' + b.Bmax + '）；B ≥ 40 的日數 ' + a.over40 + ' → ' + b.over40);
  console.log('  人手 ' + a.crew + ' → ' + b.crew + '；岔口→赤石廢礦的路險 ' + a.risk + ' → ' + b.risk + '；世界綁票（救人委託）每局 ' + a.snatch + ' → ' + b.snatch + ' 次');
}

// ---------- DEV-14 九幽殿、販人四階、九尾樓 ----------
// 放進九幽殿某一階、人路某一階（略過投名狀；兇名）；之後每一步都清掉暴露開出的盤查，只記次數
function jyAs(E, rk, tier) {
  const S = E.S; E.R.ensure(); const rec = { rank: rk, since: -100, feats: [] };
  if (rk === 0) S.ident.outer.jiuyou = rec; else S.ident.main = Object.assign({ f: 'jiuyou' }, rec);
  E.E.XW().known.jiuyou = 1; E.E.sync('jiuyou'); S.karma.k = -150; S.karma.tier = 'xiong';
  if (tier) { const r = E.W.SHL_JY.RX(); r.tier = tier; if (tier >= 3) r.ledgerHeld = true; }
}
const exposed = (E) => { const ev = E.S.event; const x = !!(ev && ev.jyCaught); if (ev) { E.S.event = null; E.S.scene = 'town'; } return x; };
// E-1 九幽殿的殺手單：真的程式（抽目標、辦、被看見、通緝）；時間＝辦 0.5 小時＋後巷到他的鎮來回（照地圖的時數）
function jyE1() {
  const rows = [];
  A.seeds(SEEDS).forEach((seed) => {
    const E = setup(seed), J = E.W.SHL_JY, S = E.S; jyAs(E, 1);
    for (let i = 0; i < 6; i++) {
      S.t = (10 + i * 3) * 1440 + 10 * 60; keep(E); at(E, 'houxiang', E.D.JY.JH); const c = J.card(); if (c.st !== 'open' || !J.takeHit()) continue;
      const k0 = S.karma.k, s0 = S.silver, w0 = (S.wanted.wang ? S.wanted.wang.w : 0) + (S.wanted.jun ? S.wanted.jun.w : 0);
      at(E, c.town); const t0 = S.t; J.doHit(); exposed(E);
      const way = E.G.travelPreview ? (S.scene = 'map', E.G.travelPreview('duyin')) : null; S.scene = 'town';
      const dw = (S.wanted.wang ? S.wanted.wang.w : 0) + (S.wanted.jun ? S.wanted.jun.w : 0) - w0;
      rows.push({ silver: S.silver - s0, dk: S.karma.k - k0, dw, h: (S.t - t0) / 60 + (c.town === 'duyin' ? 1 : 2 * ((way && way.hours) || 4)) });
      S.wanted = {}; S.karma.k = -150; S.karma.tier = 'xiong';
    }
  });
  const fine = A.mean(rows.map((r) => (r.dw > 0 ? 0.5 * r.dw * r.dw / 10 : 0)));
  const sil = A.mean(rows.map((r) => r.silver)), h = A.mean(rows.map((r) => r.h));
  console.log('E-1 九幽殿殺手單（' + rows.length + ' 張，' + SEEDS + ' 局）：每張 ' + r2(sil) + ' 兩、約 ' + r2(h) + ' 小時（含往返）→ 名目 ' + r2(sil / h) + ' 兩/小時（委託 9 的 ' + r2(sil / h / 9) + ' 倍）');
  console.log('  被發現的比例 ' + A.pct(rows.filter((r) => r.dw > 0).length, rows.length) + '%；通緝平均 +' + r2(A.mean(rows.map((r) => r.dw))) + '；繳罰金消案的期望 ' + r2(fine) + ' 兩 → 扣風險 ' + r2((sil - fine) / h) + ' 兩/小時；善惡每張 ' + r2(A.mean(rows.map((r) => r.dk))));
}
// E-1／SPEC-03 9.4 第 2 項：販人四階照真的程式跑 DAYS 日（人手池、牙行當家派單、暴露都照真的），列名目時薪、日收入、每單位的暴露率、DAYS 日內至少暴露一次的比例
function jyTier() {
  const out = {};
  [1, 2, 3, 4].forEach((tier) => {
    const rows = [];
    A.seeds(SEEDS).forEach((seed) => {
      const E = setup(seed), J = E.W.SHL_JY, S = E.S, BY = E.D.RENLU.BUYERS; jyAs(E, tier >= 4 ? 2 : 1, tier);
      let silver = 0, hours = 0, units = 0, exp = 0, first = -1, n = 0;
      for (let d = 0; d < DAYS; d++) {
        const day = 6 + d; S.t = day * 1440 + 9 * 60; keep(E); S.silver = 5000;
        const s0 = S.silver;
        const unit = (h) => { units++; hours += h; if (exposed(E)) { exp++; if (first < 0) first = d; } keep(E); };
        if (tier === 1) { S.t = day * 1440 + 20 * 60 + 30; for (let i = 0; i < 3; i++) { at(E, 'houxiang'); J.panel(); J.choose('shift', S.event); if (S.event && S.event.id === 'jy' && S.event.dyn.opts.some((o) => o.k === 'sh_report')) J.choose('sh_report', S.event); unit(3); } }
        if (tier === 2) J.pend().forEach((q, i) => { at(E, 'houxiang', E.D.JY.YH); if (!J.takeEsc(i)) return; const o = J.RX().esc.find((y) => y.stage === 'move'); if (!o) return; const h = BY[o.buyer].hand.loc; if (h !== 'houxiang') { E.G._debug.passTime(BY[o.buyer].h, {}); at(E, h); } J.hand(o.id); n++; unit(1 + BY[o.buyer].h); });
        if (tier >= 3) { if (!E.W.SHL_RENLU.live().some((o) => o.stage === 'gather' && o.by === 'world' && !o.kept)) E.W.SHL_RENLU.newOrder(day); at(E, 'houxiang', E.D.JY.YH); J.keepable().slice(0, 3).forEach((o) => { if (J.keep(o.id)) { n++; unit(1); } }); }
        if (tier === 4) { at(E, 'houxiang', E.D.JY.YH); const b = ['bing', 'jipin', 'huangu', 'qinglou'][d % 4]; if (J.own(b, 'hire')) { hours += 1; E.G._debug.passTime(36, {}); keep(E); J.settleHire(); n++; unit(0); } } // 雇人押：開單 1 小時，等押送的時間不算工時
        silver += S.silver - s0;
      }
      rows.push({ silver, hours, units, exp, first, n });
    });
    const sil = A.mean(rows.map((r) => r.silver)), h = A.mean(rows.map((r) => r.hours)), u = A.mean(rows.map((r) => r.units)), e = A.mean(rows.map((r) => r.exp));
    out[tier] = { perH: r2(sil / Math.max(1, h)), perDay: r2(sil / DAYS), units: r2(u / DAYS), expose: r2(e / Math.max(1, u)), any: A.pct(rows.filter((r) => r.exp > 0).length, rows.length), orders: r2(A.mean(rows.map((r) => r.n)) / DAYS) };
  });
  const nm = ['', '把風', '押手', '掌帳', '分櫃'];
  console.log('販人四階（' + DAYS + ' 日 × ' + SEEDS + ' 局，人手池每 wday 補 3、上限 24；暴露照 S_pub 與 cover_guan）：');
  [1, 2, 3, 4].forEach((t) => { const o = out[t]; console.log('  ' + nm[t] + '：名目 ' + o.perH + ' 兩/小時、每日 ' + o.perDay + ' 兩、每日 ' + o.units + ' 班/單；每班（單）暴露 ' + o.expose + '；' + DAYS + ' 日內至少暴露一次 ' + o.any + '%'); });
}
// E-2：世界人路兩年（不攔），九尾樓的人一直留在渡陰關（人契，狀態「下落不明」不算人口）；難民棚照定案十一 17 乙（低於 60 才補）
function jyE2() {
  const rows = [];
  A.seeds(Math.min(SEEDS, 3)).forEach((seed) => {
    const E = setup(seed), S = E.S, N = E.W.SHL_NPC, RL = E.W.SHL_RENLU; const pop0 = N._t.popCount('duyin');
    let campMin = 999, campMax = 0;
    for (let d = 0; d < DAYS; d++) { keep(E); E.G._debug.passTime(24, {}); const c = S.world.refugee.camp; campMin = Math.min(campMin, c); campMax = Math.max(campMax, c); }
    const x = RL.X(); rows.push({ pop0, pop: N._t.popCount('duyin'), ql: x.held.filter((h) => h.buyer === 'qinglou').length, taken: S.world.refugee.soldTotal || 0, campMin, campMax, cap: E.D.NPC.CAP.duyin, O: S.world.towns.duyin.O, P: S.world.towns.duyin.P });
  });
  const m = (k) => r2(A.mean(rows.map((r) => r[k])));
  console.log('E-2 世界人路 ' + DAYS + ' 日（' + rows.length + ' 局，不攔）：帶走 ' + m('taken') + ' 人；九尾樓累積 ' + m('ql') + ' 人（人契）；渡陰關人口 ' + m('pop0') + ' → ' + m('pop') + '（上限 ' + rows[0].cap + '）；難民棚 ' + m('campMin') + '–' + m('campMax') + '；渡陰 O ' + m('O') + '、P ' + m('P'));
}
// E-3：九尾樓贖身（每人 80／120 兩）實際虧多少：真的 SHL_JY.redeem（含親屬謝禮）＋破曉回報每人 10 兩
function jyE3() {
  const rows = [];
  A.seeds(SEEDS).forEach((seed) => {
    const E = setup(seed), S = E.S, J = E.W.SHL_JY, RL = E.W.SHL_RENLU;
    for (let i = 0; i < 6; i++) {
      S.t = (8 + i * 2) * 1440 + 21 * 60; keep(E); S.silver = 5000;
      const o = RL.newOrder(E.K.dayOf(S.t), 'qinglou'); if (!o) continue; RL.take(o); RL.handoff(o);
      at(E, 'houxiang', E.D.JY.QL); S.t = (8 + i * 2) * 1440 + 21 * 60;
      o.pids.forEach((pid) => { const s0 = S.silver, k0 = S.karma.k; if (J.redeem(pid)) rows.push({ net: S.silver - s0 + E.D.RENLU.REWARD.silver, dk: S.karma.k - k0 }); });
    }
  });
  console.log('E-3 九尾樓贖身（' + rows.length + ' 人）：每人淨 ' + r2(A.mean(rows.map((r) => r.net))) + ' 兩（贖價 80、親屬謝禮、破曉回報 10）；重善每季只計 2 件（善惡 +' + r2(A.mean(rows.map((r) => r.dk))) + '／人平均）');
}

if (want('qq-e1')) e1();
if (want('qq-e4')) e4();
if (want('jy-e1')) jyE1();
if (want('jy-tier')) jyTier();
if (want('jy-e2')) jyE2();
if (want('jy-e3')) jyE3();
