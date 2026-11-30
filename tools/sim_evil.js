#!/usr/bin/env node
/* 《山海錄》邪派的待驗算（SPEC-EVIL 第 17 節）。DEV-EVIL-QQ 先放窮奇寨的兩段；黑水盟、九幽殿之後各加一個子指令。
 * 用法：node tools/sim_evil.js [qq-e1] [qq-e4] [--seeds=N] [--days=N]
 *   hs     黑水盟（E-5 水票、E-1 差事時薪）：要開瀏覽器，放在 tools/sim_evil_hs.js，這裡只轉過去（node tools/sim_evil.js hs [--n=N]）
 *   qq-e1  E-1 窮奇寨差事的時薪：守卡照真的程式站班（策略：錢夠勒索就勒索、不夠照章、窮人放走、巡邏放行），
 *          列每班的錢、門功、善惡、評等分布；其餘差事用 D.QQ 與黑市的常數手算（劫道、銷贓、收刀、劫鏢）
 *   qq-e4  E-4 連續守卡 N 日（每日一班）對匪勢 B、人手、岔口一帶路險、B ≥ 40 的日數與世界綁票次數的影響，對照不守卡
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

if (want('qq-e1')) e1();
if (want('qq-e4')) e4();
