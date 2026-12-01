#!/usr/bin/env node
/* 《山海錄》邪派的待驗算（SPEC-EVIL 第 17 節）：黑水盟。窮奇寨的在 tools/sim_evil.js（Node 直接跑）；這一段要開瀏覽器，所以分檔。
 * 用法：node tools/sim_evil.js hs [--n=N] [--seeds=N]（或直接 node tools/sim_evil_hs.js）
 *   hs  DEV-EVIL-HS：E-5 水票的期望收益。開瀏覽器跑真的程式（SHL_EVIL_HS.settle、late；還不還照真的世界擲骰），每格放 --n 張 50 兩的水票，
 *       四種處理（收抵押、交給打手、寬限一次再收抵押、銷帳）× 那鎮繁榮 P 30／50／70，列每張 10 日的淨賺、還不出的比例、善惡、通緝；
 *       對照規格 5.2.2 的手算（P 50、收抵押：0.85 × 7 − 0.15 × 25 ＝ 2.2 兩）。另列 E-1 黑水差事的名目時薪。
 *   沒給子指令＝全部。
 * 黑水盟要 npc.js、favor.js 等，audit_lib 的 Node 清單沒有，所以這一段開瀏覽器（同 tools/sim_renlu.js）。
 */
'use strict';
const { chromium } = require('playwright');
const { serve } = require('../tests/lib-serve.js');
const argv = process.argv.slice(2);
const opt = (k, d) => { const a = argv.find((x) => x.startsWith('--' + k + '=')); return a ? +a.split('=')[1] : d; };
const CMDS = argv.filter((a) => !a.startsWith('--'));
const want = (c) => !CMDS.length || CMDS.includes(c);

// ---------- DEV-EVIL-HS：E-5 水票、E-1 差事時薪 ----------
async function hs(page, base) {
  const NLOAN = opt('n', 400), SEEDS = opt('seeds', 3), rows = {};
  for (let si = 0; si < SEEDS; si++) {
    await page.goto(base + 'index.html?seed=' + (20261201 + si) + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
    const out = await page.evaluate((NLOAN) => {
      const G = window.SHL, K = G._k, S = G.state, HS = window.SHL_EVIL_HS, E = window.SHL_EVIL, R = window.SHL_ROUTE, res = [];
      G._debug.calmWx(true); G._debug.forceWeather('clear');
      R.ensure(); S.ident.main = { f: 'heishui', rank: 1, since: 1, feats: [] };
      S.t = 20 * 1440; const pool = E.targets('loan', 'duyin', 40);
      for (const P of [30, 50, 70]) for (const how of ['pawn', 'enforce', 'grace', 'forgive']) {
        let net = 0, late = 0, dw = 0; const k0 = S.karma.k;
        for (let i = 0; i < NLOAN; i++) {
          const d = 20 + i, pid = pool[i % pool.length];
          // 放出去的 50 兩沒有先從身上扣（直接寫進帳），所以淨賺從 1000 + 50 算起
          S.t = d * 1440 + 22 * 60; S.scene = 'town'; S.loc = 'houxiang'; S.townTab = 'houxiang_0'; S.world.towns.duyin.P = P; S.wanted = {}; S.silver = 1000;
          HS.X(true).act = null; S.evil.loans = [{ pid, n: 50, due: d, rate: 0.2, fm: 1, st: 'open', town: 'duyin' }];
          HS.settle(d);
          let l = S.evil.loans[0];
          if (l && l.st === 'late') {
            late++;
            if (how === 'grace') { HS.late(pid, 'grace'); HS.settle(l.due); l = S.evil.loans[0]; if (l && l.st === 'late') { HS.X(true).act = null; HS.late(pid, 'pawn'); } }
            else HS.late(pid, how);
          }
          net += S.silver - 1050; dw += Object.values(S.wanted).reduce((x, w) => x + ((w && w.w) || 0), 0); // 渡陰關是軍規還是王法都算
        }
        res.push({ P, how, n: NLOAN, late, net, dk: S.karma.k - k0, dw });
        S.karma.k = 0; S.karma.tier = 'normal';
      }
      return res;
    }, NLOAN);
    out.forEach((r) => { const k = r.P + ':' + r.how, a = rows[k] || (rows[k] = { P: r.P, how: r.how, n: 0, late: 0, net: 0, dk: 0, dw: 0 }); ['n', 'late', 'net', 'dk', 'dw'].forEach((x) => (a[x] += r[x])); });
  }
  const C = await page.evaluate(() => window.SHL_DATA.EVIL_HS);
  const r2 = (x) => Math.round(x * 100) / 100;
  return {
    rows: Object.values(rows).map((a) => ({ P: a.P, how: a.how, loans: a.n, latePct: r2((a.late / a.n) * 100), netPer10d: r2(a.net / a.n), karmaPerLoan: r2(a.dk / a.n), wPerLoan: r2(a.dw / a.n) })),
    // 名目時薪：報酬 ÷ 時數（押暗貨 3.5 小時照規格；其餘是取值：盯稅卡 3、洗貨跑腿與疏通約 2 小時路程、收帳 1 小時＋約 2 小時路程）
    jobs: [['押暗貨（外圍）', C.RUN.silver, 3.5], ['盯稅卡（外圍）', C.WATCH.silver, 3], ['洗貨跑腿（外圍）', C.WASH.silver, 2], ['疏通人情（水客）', C.FIX.silver, 2], ['收帳（水客，36 兩的帳）', Math.round(36 * C.COLLECT.cut), 3]]
      .map(([name, s, h]) => ({ name, silver: s, hours: h, perHour: r2(s / h) })),
  };
}

(async () => {
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch(), page = await browser.newPage();
  const res = {};
  if (want('hs')) res.hs = await hs(page, base);
  await browser.close(); srv.close();
  if (res.hs) {
    console.log('== DEV-EVIL-HS E-5 水票（每張 50 兩、10 日）');
    console.log('   手算（5.2.2，P 50、收抵押）：0.85 × 7 − 0.15 × 25 ＝ 2.2 兩／10 日');
    res.hs.rows.forEach((r) => console.log('  ', JSON.stringify(r)));
    console.log('== E-1 黑水差事的名目時薪（委託約 9 兩/小時）');
    res.hs.jobs.forEach((r) => console.log('  ', JSON.stringify(r)));
  }
})().catch((e) => { console.error(e); process.exit(2); });
