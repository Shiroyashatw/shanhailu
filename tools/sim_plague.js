/* 《山海錄》DEV-EVT-b 時疫的驗算（SPEC-EVT 第 11 節待驗算第 2、3、4、8 項；5.1.1、5.1.5 的手算表）
 * 用法（repo 根目錄）：node tools/sim_plague.js [種子數=200] [年數=2]
 * 在 headless Chromium 裡跑真的遊戲（index.html 全部載入），每個種子 G.init 開新局；只用世界擲骰，不吃 S.rng。
 *   1. 一年幾次：玩家待在灰窯不動，跑「年數」年的日結，數時疫開始幾次、同一年兩鎮都爆的比例；自然發生那幾次的死者與墳場撐滿
 *   2. 死幾人：每個種子在灰窯強制開一次（設卡照鎮衙自己擲），三組：不管／從第 5 日起每天治 2 人／從第 4 日起每天治 4 人
 *      （治＝直接從病人數扣，等於玩家在疫棚下藥成功；另列「不設卡」對照規格 5.1.5 的表）
 *   3. 玩家染疫：病人固定 15 位，腳本玩家吃飽、在疫區每天待 6 小時、治 3 人（＝9 小時），10 日內染上的比例；吃祛瘴丸的對照；
 *      染上後不吃藥、每晚睡客棧，20 日內死亡的比例
 *   4. 治疫一輪的收入與地方好感：真的在疫棚下藥（每天治 4 人），社外（鎮衙 4 兩）與社徒（行醫診金）各一組；藥錢照疫期藥鋪的買價
 * 種子清單：第 i 個＝(i×2654435761＋1130) mod 2³²。
 */
'use strict';
const { chromium } = require('playwright');
const { serve } = require('../tests/lib-serve');
const N = +(process.argv[2] || 200), YEARS = +(process.argv[3] || 2);
const seeds = []; for (let i = 0; i < N; i++) seeds.push(((i * 2654435761) + 1130) >>> 0);
const r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100;
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const quant = (a, q) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * (s.length - 1) + 0.5))]; };

// 頁面裡跑的共用小工具
const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, DY = window.SHL_DYN, EVT = window.SHL_EVT, SK = window.SHL_SICK, R = window.SHL_ROUTE, FV = window.SHL_FAVOR, TM = G.Time;'
  + 'const init = (seed) => { const e0 = console.error; console.error = () => {}; G.init({ seed, fresh: true, origin: "drifter" }); console.error = e0; G._debug.setNoise(true); };'
  + 'const St = () => G.state; const day = (d) => { St().t = (d - 1) * 1440; G._debug.newDay(d); };'
  + 'const keep = () => { const S = St(); S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); };';

async function run(page, body, arg) { return page.evaluate(new Function('arg', PRE + body), arg); }

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(base + 'index.html?seed=1&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForFunction(() => window.SHL && window.SHL_PLAGUE);

  // ---------------- 1. 一年幾次 ----------------
  const days = 120 * YEARS;
  const F = [];
  for (const seed of seeds) {
    F.push(await run(page, `init(arg.seed); G._debug.noSick(true); const out = [];
      G.onEvent((id, x) => { if (id === 'evt.start' && x.key === 'plague') out.push({ day: G.dayOf(St().t), town: x.town, over0: St().world.np.graveOver });
        if (id === 'evt.end' && x.key === 'plague') { const o = out[out.length - 1], h = EVT.X().hist.slice(-1)[0]; o.res = x.result; o.dead = +(/死 (\\d+) 人/.exec(h.line) || [0, 0])[1]; o.full = St().world.np.graveOver > o.over0; } });
      for (let d = 2; d <= arg.days + 1; d++) day(d);
      return out;`, { seed, days }));
  }
  const all = F.flat(), perYear = all.length / (N * YEARS);
  let both = 0, yrs = 0;
  F.forEach((L) => { for (let y = 0; y < YEARS; y++) { yrs++; const t = new Set(L.filter((o) => Math.floor((o.day - 1) / 120) === y).map((o) => o.town)); if (t.size >= 2) both++; } });
  const nat = all.filter((o) => o.res);
  console.log('## 1. 一年幾次（' + N + ' 種子 × ' + YEARS + ' 年，玩家待在灰窯不動；規格目標 0.6–1.0 次／年、同一年兩鎮都爆 < 15%）');
  console.log('  每年 ' + r2(perYear) + ' 次（共 ' + all.length + ' 次：灰窯 ' + all.filter((o) => o.town === 'huiyao').length + '、渡陰 ' + all.filter((o) => o.town === 'duyin').length + '）；同一年兩鎮都爆 ' + r1((both / yrs) * 100) + '%');
  console.log('  自然發生、走完的 ' + nat.length + ' 次：死者 平均 ' + r1(mean(nat.map((o) => o.dead))) + '、中位 ' + quant(nat.map((o) => o.dead), 0.5) + '、最多 ' + Math.max(0, ...nat.map((o) => o.dead)) + '；結局 ' + ['held', 'hard', 'grim'].map((k) => k + ' ' + nat.filter((o) => o.res === k).length).join('、') + '；這一次讓墳場撐滿（送義莊）的比例 ' + r1((nat.filter((o) => o.full).length / Math.max(1, nat.length)) * 100) + '%（目標 < 10%）');

  // ---------------- 2. 死幾人 ----------------
  const GROUPS = [['none', 0, 0], ['cure2', 2, 5], ['cure4', 4, 4]];
  const res = {};
  for (const gate of ['natural', 'off']) for (const [g, n, from] of GROUPS) res[gate + ':' + g] = [];
  for (const seed of seeds) {
    const o = await run(page, `const out = {};
      for (const gate of ['natural', 'off']) for (const [g, n, from] of arg.groups) {
        init(arg.seed); G._debug.noSick(true); St().loc = 'duyin'; EVT.X().big = []; const e = EVT.start('plague', 'huiyao', 40); if (gate === 'off') e.d.gateU = 0.99;
        let dead = 0, pop0 = window.SHL_NPC._t.popCount('huiyao'), seat = 0; const f = (x) => { if (x.cause === 'plague') { dead++; if (x.seat) seat++; } }; TM.on('npc.death', f);
        for (let d = 41; d <= 66; d++) { day(d); const x = EVT.live()[0]; if (x && n && d - 40 + 1 >= from && x.stage >= 1 && x.stage <= 4) { const c = Math.min(n, Math.floor(x.d.sick)); x.d.sick = Math.round((x.d.sick - c) * 100) / 100; x.d.curedByYou += c; } }
        TM.off('npc.death', f); const h = EVT.X().hist.slice(-1)[0];
        out[gate + ':' + g] = { dead, res: h.result, seat, spill: e.d.spill.length + Object.keys(e.d.sp).length, cases: e.d.cases, peak: e.d.peak, popLoss: pop0 - window.SHL_NPC._t.popCount('huiyao') };
      }
      return out;`, { seed, groups: GROUPS });
    Object.keys(o).forEach((k) => res[k].push(o[k]));
  }
  console.log('\n## 2. 死幾人（每種子在灰窯強制開一次；規格手算：不管約 12、每天治 2 人約 5、每天治 4 人約 1，± 30%）');
  Object.keys(res).forEach((k) => {
    const L = res[k], dd = L.map((x) => x.dead);
    console.log('  ' + k.padEnd(14) + '死者 平均 ' + r1(mean(dd)) + '（中位 ' + quant(dd, 0.5) + '、最少 ' + Math.min(...dd) + '、最多 ' + Math.max(...dd) + '）；病人 平均 ' + r1(mean(L.map((x) => x.cases))) + '、高峰臥病 ' + r1(mean(L.map((x) => x.peak))) + '；有職位的死了 ' + L.filter((x) => x.seat).length + ' 次（每次最多 1）；波及鄰地 ' + r1(mean(L.map((x) => x.spill))) + ' 處；結局 ' + ['held', 'hard', 'grim'].map((r) => r + ' ' + L.filter((x) => x.res === r).length).join('、'));
  });

  // ---------------- 3. 玩家染疫 ----------------
  const INF = { plain: [], ward: [], deathNoMed: 0, deathN: 0 };
  for (const seed of seeds) {
    const o = await run(page, `const out = {};
      for (const ward of [false, true]) {
        init(arg.seed); G._debug.noSick(false); const S = St(); EVT.X().big = []; const e = EVT.start('plague', 'huiyao', 40); e.d.gateU = 0.99;
        for (let d = 41; d <= 42; d++) day(d); // 先兆過去
        let got = null;
        for (let i = 0; i < 10 && got === null; i++) {
          const d = 43 + i; day(d); e.d.sick = 15; keep(); S.event = null; S.overlay = null; S.loc = 'huiyao'; K.enterNode('huiyao'); S.t = (d - 1) * 1440 + 8 * 60;
          if (ward) { G._debug.addItem({ k: 'pill_zhang', n: 1 }); G.useItem(S.pack.findIndex((x) => x && x.k === 'pill_zhang')); }
          G._debug.passTime(6); keep(); // 待 6 小時
          for (let j = 0; j < 3; j++) { G._debug.passTime(0.5); SK.yiAdd(0.5); keep(); } // 治 3 人（下藥一次算 1 小時）
          if (SK.has('yi')) got = i + 1;
        }
        out[ward ? 'ward' : 'plain'] = got;
      }
      // 染上後不吃藥、每晚睡客棧：20 日內死亡（重症每小時掉 0.5）
      init(arg.seed); G._debug.noSick(false); const S = St(); K.enterNode('yizhan'); SK.X(true).cur.yi = { sev: 'light', day: 1, how: 'plague' }; let dead = false;
      for (let d = 2; d <= 21 && !dead; d++) { day(d); S.food = 100; S.fat = 0; S.t = (d - 1) * 1440 + 6 * 60; G._debug.passTime(14); SK.beginSleep('bed'); G._debug.passTime(9); SK.endSleep(); dead = !!S.dead; if (!SK.has('yi')) break; }
      out.dead = dead; return out;`, { seed });
    INF.plain.push(o.plain); INF.ward.push(o.ward); INF.deathN++; if (o.dead) INF.deathNoMed++;
  }
  const pInf = (L) => r1((L.filter((x) => x !== null).length / L.length) * 100);
  console.log('\n## 3. 玩家染疫（病人 15 位、吃飽、每天在疫區 6 小時＋治 3 人；規格目標 10 日內 40–60%、吃祛瘴丸約 32%；染上後死亡 < 5%）');
  console.log('  10 日內染上：' + pInf(INF.plain) + '%（中位第 ' + quant(INF.plain.filter((x) => x !== null), 0.5) + ' 日）；每天吃祛瘴丸 ' + pInf(INF.ward) + '%');
  console.log('  染上後不吃藥、每晚睡客棧 20 日：死亡 ' + r1((INF.deathNoMed / INF.deathN) * 100) + '%（有清瘟散或看診就治得好）');

  // ---------------- 4. 治疫一輪的收入與地方好感 ----------------
  const M = Math.min(N, 40), INC = { out: [], mem: [] };
  for (const seed of seeds.slice(0, M)) {
    for (const mem of [false, true]) {
      INC[mem ? 'mem' : 'out'].push(await run(page, `init(arg.seed); G._debug.noSick(true); const S = St();
        if (arg.mem) { K.enterNode('huiyao'); G.setTab('hy_apoth'); G._debug.addItem({ k: 'herb_zx', n: 6 }); R.open('xuanhu'); R.uiAct('ask:join'); R.uiAct('yes:join'); R.mem('xuanhu').rank = 1; S.overlay = null; }
        EVT.X().big = []; const e = EVT.start('plague', 'huiyao', 40); e.d.gateU = 0.99; K.townOf('huiyao').T = Math.max(K.townOf('huiyao').T, 200);
        const fav0 = FV.of('huiyao'), rep0 = (S.rep && S.rep.xuanhu) || 0; let fee = 0, h = 0, doses = 0, medCost = 0, cures = 0;
        for (let d = 41; d <= 66; d++) {
          day(d); const x = EVT.live()[0]; if (!x || x.stage < 1 || x.stage > 4) continue;
          S.event = null; S.overlay = null; K.enterNode('huiyao'); S.t = (d - 1) * 1440 + 9 * 60; G.setTab('hy_shrine'); keep();
          const price = Math.round(D.PRICES.huiyao.mint * 3 * DY.priceMult('hy_apoth', 'mint') + D.PRICES.huiyao.leech_gland * DY.priceMult('hy_apoth', 'leech_gland')); // 一份的料錢：照規格 5.1.5 的算法（行情），再乘疫期藥鋪的漲價
          G._debug.addItem({ k: 'pill_wen', n: 8 }); let n = 0, tries = 0; const key = (DY.bldList('hy_shrine').find((a) => /看病/.test(a.label)) || {}).k;
          while (key && n < 4 && tries < 8 && x.d.sick >= 0.5) { tries++; const s0 = S.silver, t0 = S.t; DY.openBld(); const ev = S.event; G.eventChoose(key); const r = ev && ev.result || ''; if (S.event === ev) G.eventDone(); if (S.t > t0) { doses++; medCost += price; h += (S.t - t0) / 60; } fee += S.silver - s0; if (/好轉/.test(r)) { n++; cures++; } keep(); }
          S.pack = S.pack.map(() => null);
        }
        return { fee, h, doses, medCost, cures, fav: FV.of('huiyao') - fav0, rep: ((S.rep && S.rep.xuanhu) || 0) - rep0, res: EVT.X().hist.slice(-1)[0].result };`, { seed, mem }));
    }
  }
  console.log('\n## 4. 治疫一輪（' + M + ' 種子；真的在疫棚下藥，每天最多治 4 人；委託基準每小時 9.2 兩，規格目標治疫每小時 ≤ 1.2 倍）');
  ['out', 'mem'].forEach((k) => {
    const L = INC[k], h = mean(L.map((x) => x.h)), fee = mean(L.map((x) => x.fee)), cost = mean(L.map((x) => x.medCost));
    console.log('  ' + (k === 'out' ? '社外（鎮衙 4 兩）' : '懸壺社社徒（行醫診金）') + '：治好 ' + r1(mean(L.map((x) => x.cures))) + ' 人、花 ' + r1(h) + ' 小時、' + r1(mean(L.map((x) => x.doses))) + ' 份藥；診金 ' + r1(fee) + ' 兩（每小時 ' + r1(fee / h) + ' 兩＝委託 ' + r2(fee / h / 9.2) + ' 倍）；'
      + '扣掉料錢（行情 × 疫期漲價）' + r1(cost) + ' 兩 → 每小時 ' + r1((fee - cost) / h) + ' 兩；地方好感 +' + r1(mean(L.map((x) => x.fav))) + (k === 'mem' ? '；懸壺社聲望 +' + r1(mean(L.map((x) => x.rep))) : '') + '；結局 ' + ['held', 'hard', 'grim'].map((r) => r + ' ' + L.filter((x) => x.res === r).length).join('、'));
  });
  // 發疫財：黑市收清瘟散 ＝ 店收購 × 2.2
  const bl = await run(page, `init(1); EVT.X().big = []; const e = EVT.start('plague', 'huiyao', 40); for (let d = 41; d <= 46; d++) day(d);
    const B = D.BUILDINGS, gid = Object.keys(B).find((x) => B[x].black === 'guishi'), it = { k: 'pill_wen', n: 1 }; const base = D.PRICES.huiyao.pill_wen;
    return { shop: Math.floor(base * 1.15 * 1.5), black: Math.floor(base * window.SHL_BLACK.buysHere(B[gid], it)), gov: 4 };`);
  console.log('  發疫財：一份清瘟散 黑市約收 ' + bl.black + ' 兩、疫區藥鋪收 ' + bl.shop + ' 兩、交給疫棚鎮衙付 ' + bl.gov + ' 兩（多賺約 ' + (bl.black - bl.gov) + ' 兩；暗路基準 H 18 兩）');

  await browser.close(); srv.close();
})();
