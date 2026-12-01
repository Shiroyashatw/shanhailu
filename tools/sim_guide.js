#!/usr/bin/env node
/* 《山海錄》DEV-GUIDE-c 門路的實際頻率與分布（SPEC-GUIDE 8.2、8.4；待驗算第 1、4、6 項）
 * 用法：node tools/sim_guide.js [種子數=50] [天數=120] [輸出 JSON 路徑]
 *   在瀏覽器裡開整個遊戲（門路的「看見」要讀畫面上的按鈕），每個種子一個腳本玩家；種子 i 的打算＝醒來面板第 i % 6 條活法。
 * 腳本玩家（不量生存：每一步把飽食、疲累、寒意、生命補滿；戰鬥直接判贏；事件選第一個選項）：
 *   開局：照醒來面板把六條記成聽說（跟真的走過取名頁一樣）。
 *   每天：① 有人上門就「說來聽聽」，有目的地就走過去、進那棟；② 一半的日子先照「眼下」第一行走；
 *        ③ 照打算做一趟（採藥煉藥／挖礦／打獵／接委託探查／從軍／倒賣）；④ 在鎮上隨便進兩棟、跟裡面的人閒談一次；
 *        ⑤ 傍晚回鎮上客棧聽一則傳聞、睡一晚（錢不夠就在野外生火）。
 * 量的東西：第 6 日聽說幾條、幾組（8.2：≥ 10 條、≥ 4 組）；第 30、120 日聽說與做過幾條；每一條：幾成的人聽說過、
 *   第一次聽說的中位日、第 1 日就聽說的比例；從來沒人聽說的條目；上門節流（每日上門次數、間隔、暗路上門）；
 *   第一個冬天（第 91 日）前至少 2 個里程碑的比例（待驗算 6）與各里程碑的達成率。
 * 擲骰：腳本只用自己的序列（種子 × 步數），不動 S.rng 以外的東西；遊戲照常擲。只量、不調。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve } = require('../tests/lib-serve');

const N = +(process.argv[2] || 50), DAYS = +(process.argv[3] || 120), OUT = process.argv[4] || null;
const seeds = Array.from({ length: N }, (_, i) => ((i * 2654435761 + 1130) >>> 0));

// 在頁面裡跑一整局（字串，丟進 page.evaluate）
const RUN = `(async (plan, DAYS) => {
  const G = window.SHL, S = G.state, K = G._k, D = window.SHL_DATA, GD = window.SHL_GUIDE, NW = window.SHL_GUIDE_NOW, R = window.SHL_ROUTE, W = D.GUIDE.WAYS;
  G._debug.calmWx(true); if (G._debug.noSick) G._debug.noSick(true);
  let u = 0; const rnd = () => { u = (u * 1103515245 + 12345 + plan * 7919) % 2147483648; return u / 2147483648; };
  const day = () => G.dayOf(S.t), hour = () => Math.floor((S.t % 1440) / 60);
  const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); S.wanted = {}; };
  const rec = { h6: 0, g6: 0, h30: 0, d30: 0, h120: 0, d120: 0, vis: {}, vgap: 1e9, dark: [], mile90: 0, steps: 0 };
  let lastV = null;
  // 擋路的畫面：戰鬥、事件、拾取、盤查
  function settle() {
    for (let i = 0; i < 12; i++) {
      keep();
      if (S.combat) { S.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); continue; }
      if (S.scene === 'loot') { G.lootDone(); continue; }
      if (S.event) {
        const e = S.event;
        if (e.result || !(e.dyn && e.dyn.opts && e.dyn.opts.length)) { G.eventDone(); continue; }
        const o = e.dyn.opts.find((x) => x.k === 'yes') || e.dyn.opts.find((x) => !x.dis && !x.off) || e.dyn.opts[0];
        G.eventChoose(o.k); if (S.event === e && !e.result) { S.event = null; S.scene = 'town'; } continue;
      }
      if (S.case) { S.case = null; }
      break;
    }
    const g = S.guide; if (g && g.last !== lastV && g.last > 0) { const d = day(); rec.vis[d] = (rec.vis[d] || 0) + 1; if (lastV > 0) rec.vgap = Math.min(rec.vgap, g.last - lastV); lastV = g.last; if (g.dk === d && !rec.dark.includes(d)) rec.dark.push(d); }
    rec.steps++;
  }
  const act = (f) => { try { f(); } catch (e) { rec.err = rec.err || String(e).slice(0, 120); } settle(); };
  function go(node, bld) {
    if (!node) return;
    if (S.loc !== node) {
      if (!K.known(node)) return;
      if (S.scene === 'town' && S.townTab) act(() => G.setTab(null));
      act(() => { G.selectDest(node); }); act(() => G.travel());
      if (S.loc !== node) { act(() => { S.dest = node; }); act(() => G.travel()); }
    }
    if (S.scene !== 'town' && S.loc === node && D.NODES[node].kind === 'town') act(() => G.enterHere());
    if (bld && S.scene === 'town' && D.BUILDINGS[bld] && D.BUILDINGS[bld].place === node) act(() => G.setTab(bld));
  }
  const answer = () => { if (S.guide && S.guide.pv) act(() => GD.uiAct('yes')); };
  const sellAll = (ks) => { S.pack.forEach((it, i) => { if (it && ks.includes(it.k)) act(() => G.sell(i, it.n)); }); };
  const buy = (k, n) => { const rows = G.shopRows ? G.shopRows() : []; const i = rows.findIndex((x) => x.it.k === k); if (i < 0) return; act(() => G.selectShop(i)); if (S.trade) { S.trade.qty = Math.max(1, Math.min(n, rows[i].stock)); act(() => G.buy()); } };
  const gather = (kind, n) => { for (let i = 0; i < n; i++) act(() => G.gather(kind)); };
  const browse = () => {
    const bs = Object.keys(D.BUILDINGS).filter((b) => D.BUILDINGS[b].place === S.loc);
    for (let i = 0; i < 2 && bs.length; i++) { const b = bs[Math.floor(rnd() * bs.length)]; act(() => G.setTab(b)); answer(); const npc = D.BUILDINGS[b].npc; if (npc && D.NPCS[npc]) act(() => G.talk(npc)); act(() => G.setTab(null)); }
  };
  const routine = [
    () => { go('qingwu'); gather('herb', 4); act(() => G.explore()); go('huiyao', 'hy_apoth'); answer(); if (G.countItem('herb_zx') >= 2) { act(() => G.furnaceClear()); act(() => G.furnaceAdd('herb_zx')); act(() => G.furnaceAdd('herb_zx')); act(() => G.furnaceBrew()); } if (R.rankOf('xuanhu') < 0) act(() => R.join('xuanhu')); sellAll(['leaf_qx']); },
    () => { go('chishi'); gather('ore', 4); act(() => G.explore()); go('huiyao', 'hy_smith'); answer(); if (R.rankOf('honglu') < 0) act(() => R.join('honglu')); sellAll(['ore_cu', 'ore_xs']); },
    () => { go('kugu'); gather('track', 2); act(() => G.explore()); go('huiyao', 'hy_leather'); answer(); sellAll(['hide', 'meat']); if (day() > 8 && R.rankOf('shanlie') < 0) { go('liepeng', 'liepeng_0'); answer(); act(() => R.join('shanlie')); } },
    () => { go('huiyao', 'hy_board'); answer(); (G.questsHere ? G.questsHere() : []).slice(0, 1).forEach((q) => act(() => G.questAct(q.id))); const n = ['chakou', 'fuzhao', 'kugu', 'qingwu'][Math.floor(rnd() * 4)]; go(n); act(() => G.explore()); act(() => G.explore()); (S.rumors || []).filter((r) => r.node === S.loc).slice(0, 1).forEach((r) => act(() => G.investigate(r.id))); },
    () => { go('duyin', 'dy_board'); answer(); if (day() >= 3 && R.rankOf('dawn') < 0) act(() => R.join('dawn')); go('poxiao', 'px_board'); answer(); (R.offers ? R.offers('dawn') || [] : []).slice(0, 1).forEach(() => 0); },
    () => { go('huiyao', 'hy_market'); answer(); buy('salt', 6); buy('pig_iron', 3); go('duyin', 'dy_market'); answer(); sellAll(['salt', 'pig_iron']); },
  ];
  const rest = () => {
    const town = ['huiyao', 'duyin'].includes(S.loc) ? S.loc : 'huiyao'; go(town, town === 'huiyao' ? 'hy_inn' : 'dy_inn'); answer();
    act(() => { S.freeRumor = S.freeRumor || {}; G.hearRumor(); });
    if (S.silver < 12) S.silver += 12; // 不量窮死
    act(() => G.innRest());
  };
  // 開局：醒來面板（跟走過取名頁一樣，不點也記成聽說）
  D.GUIDE.WAKE.lives.forEach((x) => GD.hear(x.way, 'wake')); act(() => K.commit());
  while (day() <= DAYS && !S.dead) {
    const d0 = day();
    answer();
    if (S.dest && K.known(S.dest)) { const b = S.destBld; go(S.dest, b); answer(); }
    if (rnd() < 0.5) { const x = NW.list()[0]; if (x && x.go) { go(x.go.node, x.go.bld); answer(); } }
    routine[plan]();
    if (rnd() < 0.5) routine[Math.floor(rnd() * 6)]();
    if (S.scene === 'town') browse();
    rest();
    if (day() === d0) { act(() => G._debug.passTime(24 - hour() + 6, { fat: 0 })); }
    const g = S.guide, hs = Object.keys(g.h).filter((i) => W[i]), ds = Object.keys(g.d).filter((i) => W[i]);
    const dd = day() - 1;
    if (dd >= 6 && !rec.h6) { rec.h6 = hs.filter((i) => g.h[i][0] <= 6).length; rec.g6 = new Set(hs.filter((i) => g.h[i][0] <= 6).map((i) => (W[i].dark ? 'an' : W[i].life))).size; }
    if (dd >= 30 && !rec.h30) { rec.h30 = hs.length; rec.d30 = ds.length; }
    if (dd >= 90 && !rec.mile90) rec.mile90 = Object.keys(g.mile || {}).length || -1;
  }
  const g = S.guide;
  rec.h120 = Object.keys(g.h).filter((i) => W[i]).length; rec.d120 = Object.keys(g.d).filter((i) => W[i]).length;
  rec.heard = {}; Object.keys(g.h).forEach((i) => { if (W[i]) rec.heard[i] = [g.h[i][0], String(g.h[i][1]).split(':')[0]]; });
  rec.done = Object.keys(g.d).filter((i) => W[i]); rec.mile = Object.keys(g.mile || {}); rec.no = g.no; rec.dead = !!S.dead; rec.end = day();
  rec.size = JSON.stringify(g).length;
  return rec;
})`;

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => console.error('pageerror', String(e).slice(0, 200)));
  const runs = [];
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    await page.goto(base + 'index.html?seed=' + seeds[i] + '&fresh=1&origin=drifter&fx=0&walk=0');
    await page.waitForSelector('[data-testid=town]');
    const r = await page.evaluate(RUN + '(' + (i % 6) + ', ' + DAYS + ')');
    r.plan = i % 6; runs.push(r);
    process.stderr.write('.' + (i % 10 === 9 ? ' ' + (i + 1) + ' (' + Math.round((Date.now() - t0) / 1000) + 's)\n' : ''));
  }
  await page.evaluate(() => localStorage.removeItem('shanhailu.guide'));
  await browser.close(); srv.close();

  const ids = await (async () => { const b = await chromium.launch(); const p = await b.newPage(); const s = await serve(); await p.goto('http://127.0.0.1:' + s.address().port + '/index.html?seed=1&fresh=1&origin=drifter&fx=0&walk=0'); await p.waitForSelector('[data-testid=town]');
    const o = await p.evaluate(() => { const W = window.SHL_DATA.GUIDE.WAYS; return Object.keys(W).map((k) => [k, W[k].dark ? 'an' : W[k].life, Object.keys(W[k].how || {}).join('+') || (W[k].next ? 'next' : '-')]); }); await b.close(); s.close(); return o; })();
  const mean = (a) => (a.length ? Math.round((a.reduce((x, y) => x + y, 0) / a.length) * 10) / 10 : null);
  const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; };
  const pct = (a, b) => Math.round((a / b) * 1000) / 10;
  const out = { seeds: N, days: DAYS, plans: ['yi', 'jiang', 'lie', 'roam', 'jun', 'shang'] };
  out.day6 = { heard: mean(runs.map((r) => r.h6)), min: Math.min(...runs.map((r) => r.h6)), groups: mean(runs.map((r) => r.g6)), ge10_4: pct(runs.filter((r) => r.h6 >= 10 && r.g6 >= 4).length, N) };
  out.day30 = { heard: mean(runs.map((r) => r.h30)), done: mean(runs.map((r) => r.d30)) };
  out.day120 = { heard: mean(runs.map((r) => r.h120)), done: mean(runs.map((r) => r.d120)) };
  out.byPlan = out.plans.map((p, k) => { const rs = runs.filter((r) => r.plan === k); return p + ' 6日' + mean(rs.map((r) => r.h6)) + '／30日' + mean(rs.map((r) => r.h30)) + '聽' + mean(rs.map((r) => r.d30)) + '做／120日' + mean(rs.map((r) => r.h120)) + '聽' + mean(rs.map((r) => r.d120)) + '做'; });
  out.ways = ids.map(([k, life, how]) => { const hs = runs.filter((r) => r.heard[k]), d1 = hs.filter((r) => r.heard[k][0] <= 1).length, dn = runs.filter((r) => r.done.includes(k)).length;
    const src = {}; hs.forEach((r) => { src[r.heard[k][1]] = (src[r.heard[k][1]] || 0) + 1; });
    return { id: k, life, how, heard: pct(hs.length, N), day: med(hs.map((r) => r.heard[k][0])), d1: pct(d1, N), done: pct(dn, N), src: Object.keys(src).map((s) => s + src[s]).join(' ') }; });
  out.never = out.ways.filter((w) => !w.heard).map((w) => w.id);
  out.day1Most = out.ways.filter((w) => w.d1 >= 80).map((w) => w.id);
  const vd = []; runs.forEach((r) => Object.keys(r.vis).forEach((d) => vd.push([+d, r.vis[d]])));
  out.visits = { total: mean(runs.map((r) => Object.values(r.vis).reduce((a, b) => a + b, 0))), maxEarly: Math.max(0, ...vd.filter((x) => x[0] <= 3).map((x) => x[1])), maxLate: Math.max(0, ...vd.filter((x) => x[0] > 3).map((x) => x[1])), minGapMin: Math.min(...runs.map((r) => r.vgap)) };
  const dk = runs.filter((r) => r.dark.length);
  out.dark = { runs: pct(dk.length, N), firstDay: med(dk.map((r) => r.dark[0])), minFirst: dk.length ? Math.min(...dk.map((r) => r.dark[0])) : null, minGap: Math.min(...dk.map((r) => r.dark.slice(1).reduce((m, d, i) => Math.min(m, d - r.dark[i]), 1e9))) };
  out.refuse2 = mean(runs.map((r) => Object.values(r.no || {}).filter((x) => x[1] >= 2).length));
  out.mile = { before91ge2: pct(runs.filter((r) => r.mile90 >= 2).length, N), rate: {} };
  runs.forEach((r) => r.mile.forEach((m) => { out.mile.rate[m] = (out.mile.rate[m] || 0) + 1; })); Object.keys(out.mile.rate).forEach((m) => { out.mile.rate[m] = pct(out.mile.rate[m], N); });
  out.size = { max: Math.max(...runs.map((r) => r.size)), mean: mean(runs.map((r) => r.size)) };
  out.errs = runs.filter((r) => r.err).map((r) => r.err).slice(0, 5);
  out.dead = runs.filter((r) => r.dead).length;
  if (OUT) fs.writeFileSync(path.resolve(OUT), JSON.stringify({ out, runs }, null, 1));
  console.log('\n種子 ' + N + ' × ' + DAYS + ' 日（' + Math.round((Date.now() - t0) / 1000) + ' 秒）');
  console.log('第 6 日：聽說 平均 ' + out.day6.heard + ' 條（最少 ' + out.day6.min + '）、' + out.day6.groups + ' 組；≥ 10 條且 ≥ 4 組的 ' + out.day6.ge10_4 + '%');
  console.log('第 30 日：聽說 ' + out.day30.heard + '、做過 ' + out.day30.done + '；第 ' + DAYS + ' 日：聽說 ' + out.day120.heard + '、做過 ' + out.day120.done);
  out.byPlan.forEach((x) => console.log('  ' + x));
  console.log('上門：一局平均 ' + out.visits.total + ' 次；第 1–3 日單日最多 ' + out.visits.maxEarly + '、之後 ' + out.visits.maxLate + '；最短間隔 ' + out.visits.minGapMin + ' 分');
  console.log('暗路上門：' + out.dark.runs + '% 的局有；第一次中位第 ' + out.dark.firstDay + ' 日（最早 ' + out.dark.minFirst + '）；兩次最短隔 ' + out.dark.minGap + ' 日；回絕兩次的條目平均 ' + out.refuse2);
  console.log('里程碑：第 91 日前 ≥ 2 個的 ' + out.mile.before91ge2 + '%');
  console.log('  ' + Object.keys(out.mile.rate).sort().map((m) => m + ' ' + out.mile.rate[m] + '%').join('、'));
  console.log('S.guide 存檔：最大 ' + out.size.max + '、平均 ' + out.size.mean + ' 字元；腳本例外 ' + out.errs.length + '；死亡 ' + out.dead);
  console.log('從來沒人聽說：' + (out.never.join('、') || '（無）'));
  console.log('第 1 日就 ≥ 80% 的人聽說：' + (out.day1Most.join('、') || '（無）'));
  console.log('\n條目｜組｜來源｜聽說%｜中位日｜第1日%｜做過%｜實際來源');
  out.ways.forEach((w) => console.log([w.id, w.life, w.how, w.heard, w.day, w.d1, w.done, w.src].join('｜')));
})().catch((e) => { console.error(e); process.exit(1); });
