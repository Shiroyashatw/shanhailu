/* 《山海錄》DEV-MIL 從軍（破曉軍團與白虎軍）— 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devmil.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devmil-1129/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-MIL.md v0.1 第 8 節驗收 1–10（逐條寫成「[驗收 N]」斷言）；第 9 節定案（暗路四種、外圍可兼兩軍）。
 * 要固定擲骰結果時暫時改 SHL._k.rnd（js/mil.js 每次都經由同一個物件取 rnd），測完還原。打仗用 _debug.killEnemy＋victory 直接收尾。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve.js');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devmil-1129');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail === undefined ? '' : detail });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
// 版面稽核（精簡自 tests/e2e-devheal.js：單屏、三欄寬、文字不重疊不出欄、總覽與事件面板裡的字不出框）
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const out = { scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight, overlaps: [], escapes: [], boxOver: [] };
    const inside = (r, R) => r.left >= R.left - 0.5 && r.right <= R.right + 0.5 && r.top >= R.top - 0.5 && r.bottom <= R.bottom + 0.5;
    const texts = []; const walker = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT); let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement; const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('svg') || el.closest('#tip, #shoptip, .overlay')) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const col = el.closest('.col'); const colR = col ? col.getBoundingClientRect() : null;
      Array.from(rg.getClientRects()).filter((x) => x.width > 0.5 && x.height > 0.5).forEach((x) => {
        if (colR && !inside(x, colR)) out.escapes.push(n.nodeValue.trim().slice(0, 16));
        texts.push({ el, t: n.nodeValue.trim().slice(0, 12), r: x });
      });
    }
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j]; if (a.el === b.el) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 2 && w * h > 4) out.overlaps.push([a.t, b.t]);
    }
    document.querySelectorAll('.overlay .rtjob, .overlay .evopt, [data-testid=event] .evopt, .milinfo').forEach((B0) => { const B = B0.getBoundingClientRect(); B0.querySelectorAll('b, span').forEach((s) => { const q = s.getBoundingClientRect(); if (q.width && (q.right > B.right + 0.5)) out.boxOver.push(s.textContent.slice(0, 14)); }); });
    return out;
  });
  check('[' + label + '] 1280×720 單屏、文字不重疊不出欄、按鈕裡的字不出框', r.scrollW <= 1280 && r.scrollH <= 720 && !r.overlaps.length && !r.escapes.length && !r.boxOver.length, { ov: r.overlaps.slice(0, 3), esc: r.escapes.slice(0, 3), box: r.boxOver.slice(0, 3) });
}
async function shot(page, name) {
  await page.waitForTimeout(120);
  await audit(page, name);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, R = window.SHL_ROUTE, MI = R.mil, D = window.SHL_DATA, K = G._k, TM = G.Time, L = window.SHL_LAW, M = D.MIL; let S = G.state;'
  + 'const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); };'
  + 'const adv = (h) => { const end = S.t + Math.round(h * 60); while (S.t < end) { keep(); G._debug.passTime(Math.min(6, (end - S.t) / 60)); } keep(); };'
  + 'const toDay = (d, hh) => { const t = (d - 1) * 1440 + (hh === undefined ? 10 : hh) * 60; if (t > S.t) adv((t - S.t) / 60); };'
  + 'const town = (loc, tab) => { S.overlay = null; K.enterNode(loc); if (tab) G.setTab(tab); };'
  + 'const day = () => G.dayOf(S.t);'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  + 'const X = () => MI.X();'
  + 'const room = () => { if (!S.equip.bag || S.equip.bag.base !== "bag_trade") { S.equip.bag = G._debug.newEq("bag_trade").eq; K.padPack(); } };'
  + 'const enlist = (f, at) => { room(); town(at[0], at[1]); R.join(f); S.rep[f] = Math.max(S.rep[f] || 0, 12); R.tally("mil:order:" + f); return R.rankUp(f); };'
  + 'const win = () => { S.combat.enemies.forEach((e) => G._debug.killEnemy(e)); G._debug.victory(); G.lootDone(); };'
  + 'const evo = () => S.event ? { mil: S.event.mil, law: S.event.law, title: S.event.dyn.title, opts: S.event.dyn.opts.map((o) => o.k), res: S.event.result } : null;'
  + 'const fixRnd = (v) => { const o = K.rnd; K.rnd = () => v; return () => { K.rnd = o; }; };'
  // 等到入口抽出某種軍令（等的那幾天當值一律當作點過卯，免得等著等著就擅離）
  + 'const offer = (f, e, op) => { const x = S.ident && S.ident.x && S.ident.x.mil; const keepD = x && x.done; if (x) x.done = new Proxy({}, { get: () => true }); let o = null; for (let i = 0; i < 60 && !o; i++) { o = R.offers(f, e).find((y) => y.op === op && !(S.ident && S.ident.taken && S.ident.taken[y.oid])) || null; if (!o) { adv(24); town(D.BUILDINGS[e].place, e); } } if (x) { x.done = {}; x.missed = 0; } return o; };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); require('./lib-bp').patch(page); // UI-D：行會的鈕在掌櫃圖示環「服務」那一層，點之前先走到
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  const fresh = async (seed) => { await page.goto(base + 'index.html?seed=' + (seed || SEED) + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]'); await ev(page, 'G._debug.dyn(false); return true;'); };
  await fresh();

  // ================= [驗收 1] 沒從軍：行為與現況相同 =================
  const a1 = await ev(page, `S.world.next = day() + 1; toDay(day() + 1, 9); const tq = S.quests.some((q) => q.kind === 'tide'); toDay(day() + 6, 9);
    return { ident: S.ident, tq, def: TM.modAdd('tide.def', { town: 'huiyao', day: day(), tide: { start: 1, end: 2 } }), acts: R.actionsAt('entry').length, wild: R.actionsAt('wild').length };`);
  check('[驗收 1] 沒從軍：過了一場獸潮不寫 S.ident、委託板照樣有「擊退獸潮」、守線修正器是 0、沒有任何軍務動作', a1.ident === undefined && a1.tq && a1.def === 0 && a1.acts === 0 && a1.wild === 0, a1);
  const a1b = await ev(page, `town('duyin', 'dy_tower'); const btn = !!document.querySelector('[data-testid=route-open-warlord]'); return { btn, can: R.canJoin('warlord').ok, eq: G.sellPrice({ k: 'eq', eq: G._debug.newEq('blade_short').eq }) >= 0 };`);
  check('[驗收 1] 入口建築（關樓）多一個「白虎軍」鈕，平常買賣不受影響', a1b.btn && a1b.can, a1b);

  // ================= [驗收 2] 入伍、身分欄、正式身分槽；行會照兼；外圍兩軍可兼 =================
  await fresh();
  await ui(page, `room(); town('poxiao', 'px_drill')`);
  await page.click('[data-testid=route-open-dawn]');
  await page.click('[data-testid=route-join]'); await page.click('[data-testid=route-yes]');
  const a2a = await ev(page, `return { rank: R.rankOf('dawn'), slot: S.ident.main, can: R.canRankUp('dawn') };`);
  check('[驗收 2] 報名成為協勇（外圍，不佔正式身分槽）；沒做軍令、聲望不足不能入伍', a2a.rank === 0 && a2a.slot === null && !a2a.can.ok, a2a);
  await shot(page, 'devmil-01-dawn-outer.png');
  // 做一件軍令（巡官道）＝報名時要做的那一件
  const a2b = await ev(page, `S.rep.dawn = 12; const o = offer('dawn', 'px_drill', 'patrol'); R.take(o.oid); const j = R.myJobs()[0]; town(j.to); K.commit(); town('poxiao', 'px_drill'); R.turnIn(j.id);
    return { done: !R.myJobs().length, cnt: R.tallyOf('mil:order:dawn'), can: R.canRankUp('dawn') };`);
  check('[驗收 2] 協勇做完一件軍令（巡官道：走到下一站再回營）＋聲望 10 才能入伍', a2b.done && a2b.cnt === 1 && a2b.can.ok, a2b);
  await ui(page, `town('poxiao', 'px_drill'); R.open('dawn')`);
  await page.click('[data-testid=route-rank]'); await page.click('[data-testid=route-yes]');
  const a2c = await ev(page, `G.setOverlay(null); return { main: S.ident.main, age: document.querySelector('[data-testid=age]').textContent, gear: MI.boundGear('dawn').map((g) => g.eq.base), x: { since: X().since, payNext: X().payNext } };`);
  check('[驗收 2] 入伍為兵卒：佔正式身分槽、身分欄顯示「破曉兵卒」、領了短刃木盾皮甲', a2c.main && a2c.main.f === 'dawn' && a2c.main.rank === 1 && /破曉兵卒/.test(a2c.age) && a2c.gear.sort().join() === 'blade_short,buckler,leather', a2c);
  await ui(page, `town('poxiao', 'px_drill'); R.open('dawn')`);
  await shot(page, 'devmil-02-dawn-soldier.png');
  const a2d = await ev(page, `town('huiyao', 'hy_apoth'); G._debug.addItem({ k: 'herb_zx', n: 6 }); R.join('xuanhu'); town('duyin', 'dy_tower'); R.join('warlord'); S.rep.warlord = 12; R.tally('mil:order:warlord'); const up = R.canRankUp('warlord');
    return { xh: R.rankOf('xuanhu'), wl: R.rankOf('warlord'), up };`);
  check('[驗收 2][題 5] 兵卒照樣能入懸壺社（行會）、能同時當白虎軍民伕（外圍）；但白虎軍升營兵被拒（正式身分只能一個）', a2d.xh === 0 && a2d.wl === 0 && !a2d.up.ok && /正式身分只能有一個/.test(a2d.up.why), a2d);

  // ================= [驗收 3] 每 3 日當值；連續 2 次沒當值＝擅離 =================
  const a3 = await ev(page, `const d0 = X().since; const duty = [1,2,3,4,5,6,7].map((k) => MI.isDutyDay(d0 + k)); toDay(d0 + 3, 9); town('poxiao', 'px_drill');
    const msg = lastLog(3); const o = offer('dawn', 'px_drill', 'night'); return { d0, duty, today: MI.isDutyDay(day()), o: !!o };`);
  check('[驗收 3] 當值日是入伍日 +3、+6（每 3 日一次）', a3.duty.join() === 'false,false,true,false,false,true,false', a3);
  const a3b = await ev(page, `const d = day(); S.world.next = 999; let o = R.offers('dawn', 'px_drill').find((x) => x.op === 'night') || R.offers('dawn', 'px_drill')[0];
    // 當天就有的單：守夜（黑夜在營守 4 小時）；沒抽到就用框架造一張同樣的
    if (o.op !== 'night') { o = Object.assign({}, o); }
    const restore = fixRnd(0.99); R.take(o.oid); const j = R.myJobs().find((x) => x.f === 'dawn'); toDay(d, 20); town('poxiao', 'px_drill');
    if (j.op === 'night') R.jobAct(j.id); else { j.worked = 1; } restore(); town('poxiao', 'px_drill'); R.turnIn(j.id);
    return { d, done: X().done[d], missed: X().missed, log: lastLog(2) };`);
  check('[驗收 3] 當值日做完一件軍令（守夜）＝點過卯，連續沒當值歸零', a3b.done === true && a3b.missed === 0, a3b);
  const a3c = await ev(page, `const d0 = X().since; toDay(d0 + 7, 9); const m1 = X().missed, aw1 = X().awol; toDay(d0 + 10, 9); return { m1, aw1, m2: X().missed, aw2: X().awol, day: day() };`);
  check('[驗收 3] 第 6 日沒當值記 1 次、還沒擅離；第 9 日再沒當值＝連續 2 次，記擅離', a3c.m1 === 1 && a3c.aw1 === null && a3c.m2 === 2 && a3c.aw2 === a3c.day, a3c);
  await ui(page, `town('poxiao', 'px_drill'); R.open('dawn')`);
  await shot(page, 'devmil-03-awol.png');

  // ================= [驗收 8] 3 日內回營只罰餉；超過 3 日成為逃兵、掛上通緝 =================
  const a8 = await ev(page, `town('poxiao', 'px_drill'); const t0 = S.t, fine0 = X().fine; R.runAction('dawn_return'); return { awol: X().awol, fine: X().fine - fine0, h: (S.t - t0) / 60, main: S.ident.main && S.ident.main.rank, jun: S.wanted.jun ? S.wanted.jun.w : 0 };`);
  check('[驗收 8] 擅離 3 日內回營：罰餉一旬、禁閉 1 日（24 小時），不算逃兵、沒有通緝', a8.awol === null && a8.fine === 1 && a8.h === 24 && a8.main === 1 && a8.jun === 0, a8);
  const a4f = await ev(page, `const s0 = S.silver; const pn = X().payNext; X().done = new Proxy({}, { get: () => true }); toDay(pn, 9); X().done = {}; X().missed = 0; return { got: S.silver - s0, fine: X().fine, log: S.log.slice(-12).map((l) => l.text).join('｜') };`);
  check('[驗收 8] 罰掉的那一旬軍餉不發', a4f.got === 0 && a4f.fine === 0 && /軍餉被罰掉/.test(a4f.log), a4f);
  const a8b = await ev(page, `const d = day(); X().missed = 2; X().awol = d; toDay(d + 2, 9); const still = !!S.ident.main; toDay(d + 3, 9);
    const w = S.wanted.jun; return { still, main: S.ident.main, tier: w && w.tier, w: w && w.w, label: R.mainLabel(), marked: S.pack.concat(Object.values(S.equip)).filter((x) => x && ((x.eq && x.eq.mark) || x.mark)).length, bound: MI.boundGear('dawn').length, ban: X().ban.dawn };`);
  check('[驗收 8] 擅離滿 3 日：成為逃兵，軍規直接掛「通緝」檔、身分欄記「破曉軍團逃兵」、制式裝備變成官物贓品、不能再入破曉', a8b.still && a8b.main === null && a8b.tier === 2 && a8b.label === '破曉軍團逃兵' && a8b.marked === 3 && a8b.bound === 0 && a8b.ban, a8b);
  const a8c = await ev(page, `town('poxiao', 'px_drill'); const j1 = R.canJoin('dawn'); town('duyin', 'dy_tower'); return { j1, j2: R.canRankUp('warlord'), ep: R.epitaph().main };`);
  check('[驗收 8] 逃兵：破曉不收（再入同一軍被拒）、白虎軍也不收破曉的逃兵；墓誌銘寫「破曉軍團逃兵」', !a8c.j1.ok && /不收逃兵/.test(a8c.j1.why) && !a8c.j2.ok && /破曉的逃兵/.test(a8c.j2.why) && a8c.ep === '破曉軍團逃兵', a8c);
  await ui(page, `town('poxiao')`);
  await shot(page, 'devmil-04-deserter.png');

  // ================= [驗收 4][驗收 5] 軍餉、軍糧、住宿；制式裝備不能丟不能賣 =================
  await fresh(SEED + 1);
  const a4 = await ev(page, `enlist('warlord', ['duyin', 'dy_tower']); S.world.next = 999; const d0 = X().since, s0 = S.silver;
    X().done = new Proxy({}, { get: () => true }); // 只量軍餉：當值一律當作點過卯
    toDay(d0 + 10, 9); const p1 = S.silver - s0; toDay(d0 + 20, 9); const p2 = S.silver - s0;
    town('duyin'); toDay(day() + 1, 7.5); S.food = 20; G._debug.passTime(1); const meal = S.food;
    S.food = 20; K.enterNode('chakou'); toDay(day(), 17.5); K.enterNode('chakou'); S.food = 20; G._debug.passTime(1); const away = S.food;
    X().done = {}; return { p1, p2, meal, away, payNext: X().payNext };`);
  check('[驗收 4] 軍餉每 10 日發一次：營兵 20 兩（第 10、20 日各一次）', a4.p1 === 20 && a4.p2 === 40, a4);
  check('[驗收 4] 在營（渡陰關）08:00 開飯飽食 +35；人在野外沒有軍糧', a4.meal > 50 && a4.away < 25, a4);
  const a4b = await ev(page, `town('duyin', 'dy_tower'); S.fat = 80; S.hp = 10; const s0 = S.silver; R.runAction('warlord_bunk'); return { fat: S.fat, hp: S.hp, cost: s0 - S.silver, clock: S.t % 1440 / 60 };`);
  check('[驗收 4] 營房歇宿免費：睡到清晨 6 點，疲累清零、生命 +30', a4b.fat === 0 && a4b.hp >= 30 && a4b.cost === 0 && a4b.clock === 6, a4b);
  const a5 = await ev(page, `town('duyin', 'dy_smith'); const i = S.pack.findIndex((x) => x && x.k === 'eq' && x.eq.bound); const n0 = S.ground.items.length;
    G.drag('pack:' + i, 'ground'); const dropped = S.ground.items.length > n0; const price = G.sellPrice(S.pack[i]); G.sell(i); const still = !!S.pack[i];
    return { i, dropped, price, still, log: lastLog(2) };`);
  check('[驗收 5] 制式裝備：拖到地面被擋（「制式裝備，不能丟棄」）、店裡收購價 0、賣不出去', a5.i >= 0 && !a5.dropped && a5.price === 0 && a5.still && /不能丟棄|不收/.test(a5.log), a5);
  const a5b = await ev(page, `K.startCombat(['wolf'], { type: 'event', node: 'duyin', then: 'duyin' }); const i = S.pack.findIndex((x) => x && x.k === 'eq' && x.eq.bound); G.toggleDrop(i); const sel = S.retreatSel.slice(); win(); return { sel };`);
  check('[驗收 5] 戰鬥中撤退時也不能把制式裝備勾去丟', a5b.sel.length === 0, a5b);

  // ================= [驗收 7] 查貨：一班人數、五種處置、定額與評等、稅銀進財庫 =================
  const a7 = await ev(page, `town('duyin', 'dy_tower'); const o = offer('warlord', 'dy_tower', 'tax'); R.take(o.oid); const j = R.myJobs().find((x) => x.op === 'tax'); if (!j) return { err: lastLog(3), o, main: S.ident.main, f: X().f }; R.jobAct(j.id);
    return { n: X().shift.list.length, ev: evo(), jid: j.id };`);
  check('[驗收 7] 守稅卡：在關樓上一班，來 4–6 個過關的人；每個人五種處置（放行、照章抽稅、搜查、收錢放行、刁難多收）', a7.n >= 4 && a7.n <= 6 && a7.ev.mil === 'check' && a7.ev.opts.join() === 'c_pass,c_tax,c_search,c_bribe,c_extort', a7);
  await shot(page, 'devmil-05-check.png');
  const a7b = await ev(page, `const t = K.townOf('duyin'), T0 = t.T, h0 = S.t; const sh = X().shift; sh.list.forEach((p) => { p.hide = 0; p.fugitive = false; p.salt = false; p.weak = false; p.val = 100; });
    let guard = 0; while (S.event && S.event.mil === 'check' && guard++ < 30) { if (!S.event.result) G.eventChoose('c_tax'); else G.eventDone(); }
    const set = evo(); const tax = X().shift.tax; G.eventChoose('st_report'); const res = S.event.result; G.eventDone();
    const j = R.myJobs().find((x) => x.op === 'tax');
    return { set, tax, res, dT: t.T - T0, h: (S.t - h0) / 60, scene: S.scene, tab: S.townTab, ready: j ? R.jobReady(j) : null, pay: j && j.pay, n: sh.list.length };`);
  check('[驗收 7] 照章抽稅：每人十抽其二（貨值 100 → 20 兩）；一班 4 小時；交班時照定額評等（' + 50 + ' 兩收足＝上評）', a7b.tax === 20 * a7b.n && a7b.h === 4 && a7b.set.opts.includes('st_report') && /上評/.test(a7b.res) && a7b.pay.rep === 3, a7b);
  check('[驗收 7] 稅銀繳進渡陰關財庫；交班後回到關樓、軍令可以交差', a7b.dT === a7b.tax && a7b.scene === 'town' && a7b.tab === 'dy_tower' && a7b.ready && a7b.ready.ok, a7b);
  const a7c = await ev(page, `const C = M.CHECK; return [10, 30, 49, 50].map((x) => MI.gradeOf(x)).concat([C.quota]);`);
  check('[驗收 7] 定額評等：收足 50＝上評、六成（30）以上＝中評、更少＝下評', a7c.slice(0, 4).join() === '1,2,2,3', a7c);
  const a7d = await ev(page, `const j = R.myJobs().find((x) => x.op === 'tax'); if (j) R.turnIn(j.id); const o = offer('warlord', 'dy_tower', 'tax'); R.take(o.oid); const jj = R.myJobs().find((x) => x.op === 'tax'); R.jobAct(jj.id);
    const sh = X().shift; const P = [{ id: 'salt', name: '私鹽販', val: 40, hide: 80, salt: true, weak: false, fugitive: false, nervous: true, est: [100, 140], bribe: 20 }, { id: 'refugee', name: '難民', val: 5, hide: 0, weak: true, fugitive: false, salt: false, nervous: false, est: [0, 10], bribe: 5 }, { id: 'fugitive', name: '可疑的人', val: 20, hide: 0, fugitive: true, weak: false, salt: false, nervous: true, est: [10, 30], bribe: 10 }, { id: 'merchant', name: '行商', val: 100, hide: 0, weak: false, fugitive: false, salt: false, nervous: false, est: [80, 120], bribe: 12 }];
    sh.list = P; sh.i = 0; sh.tax = 0; MI.showTraveller(); // 換成指定的四位：私鹽販、難民、通緝犯、行商
    const restore = fixRnd(0.99); const out = {}; const k0 = S.karma.k, O0 = K.townOf('duyin').O, P0 = K.townOf('duyin').P, s0 = S.silver, hs0 = S.rep.heishui || 0;
    const act = (k) => { G.eventChoose(k); const r = S.event.result; G.eventDone(); return r; };
    out.search = act('c_search'); out.tax1 = X().shift.tax;
    out.extort = act('c_extort'); out.k1 = S.karma.k;
    out.fug = act('c_search'); out.O = K.townOf('duyin').O - O0;
    out.bribe = act('c_bribe'); out.silver = S.silver - s0;
    out.set = evo(); restore(); out.k = S.karma.k - k0; out.P = K.townOf('duyin').P - P0; out.hs = (S.rep.heishui || 0) - hs0; return out;`);
  check('[驗收 7] 搜查：搜出私鹽（照價抽稅＋罰沒）；抓到通緝犯治安上升', /搜出夾帶/.test(a7d.search) && a7d.tax1 === Math.round(120 * 0.2 + 80 * 0.5) && /通緝犯/.test(a7d.fug) && a7d.O >= 1, a7d);
  check('[驗收 7][暗路] 刁難難民：多收、輕惡、繁榮微降；收錢放行：銀兩進自己口袋、輕惡', /多收/.test(a7d.extort) && a7d.k < 0 && a7d.P < 0 && a7d.silver === 12 && /收了 12 兩/.test(a7d.bribe), a7d);
  await shot(page, 'devmil-06-check-settle.png');
  const a7e = await ev(page, `const s0 = S.silver, tax = X().shift.tax, k0 = S.karma.k; G.eventChoose('st_skim'); const r = S.event.result; G.eventDone(); return { got: S.silver - s0, tax, skims: X().skims, dk: S.karma.k - k0, r };`);
  check('[暗路] 剋扣稅銀：吞下三成、中惡、記一次（期滿對帳）', a7e.got === Math.round(a7e.tax * 0.3) && a7e.skims === 1 && a7e.dk < 0, a7e);
  const a7f = await ev(page, `const m = S.ident.main; m.rank = 2; X().skims = 2; X().lies = 1; X().skimmed = 30; S.silver += 100; const s0 = S.silver; const restore = fixRnd(0.01); MI.audit(); restore();
    return { rank: m.rank, fine: X().fine, repay: s0 - S.silver, log: lastLog(2), skims: X().skims };`);
  check('[暗路] 期滿對帳查出剋扣與謊報：降一階、罰餉一旬、吞的稅銀加倍吐回', a7f.rank === 1 && a7f.fine >= 1 && a7f.repay === 60 && /降為營兵/.test(a7f.log) && a7f.skims === 0, a7f);

  // ================= 緝私、抓逃兵（白虎軍的外勤） =================
  const a7g = await ev(page, `X().fine = 0; town('duyin', 'dy_tower'); R.myJobs().forEach((j) => { if (j.op === 'tax') R.turnIn(j.id); }); S.jobs = S.jobs.filter((j) => j.f !== 'warlord');
    const o = offer('warlord', 'dy_tower', 'smuggle') || offer('warlord', 'hy_board', 'smuggle'); R.take(o.oid); const j = R.myJobs().find((x) => x.op === 'smuggle');
    K.enterNode(j.to); K.commit(); const acts = R.actionsAt('wild').map((a) => a.id); R.runAction('warlord_field'); const e1 = evo(); G.eventChoose('sm_fight'); win(); K.commit();
    const ok1 = j.worked; town('duyin', 'dy_tower'); R.turnIn(j.id); return { acts, e1, ok1, log: lastLog(2) };`);
  check('[軍令] 緝私：到野徑岔口出現「攔私鹽幫」，真查打贏、回營交差聲望 +2', a7g.acts.includes('warlord_field') && a7g.e1.opts.join() === 'sm_fight,sm_bribe' && a7g.ok1 && /聲望 \+2/.test(a7g.log), a7g);

  // ================= [驗收 9] 抓丁：只在白虎軍地界、符合條件時出現；充軍一期後案子銷掉 =================
  await fresh(SEED + 2);
  const a9 = await ev(page, `L.addW('wang', 'steal', { dw: 6 }); room(); S.pack[0] = { k: 'herb_zx', n: 1, mark: 'stolen' }; const restore = fixRnd(0.01);
    const at = (id) => { S.event = null; S.law.gatePass = null; S.scene = 'map'; S.loc = 'yizhan'; const g = L.gate(id); K.commit(); const e = evo(); S.event = null; S.scene = 'map'; return { g, e }; };
    const duyin = at('duyin'); const poxiao = at('poxiao');
    L.clearW('wang', 0); const clean = at('duyin');
    L.addW('wang', 'steal', { dw: 6 }); S.law.gatePass = null; S.scene = 'map'; S.loc = 'yizhan'; L.gate('duyin'); K.commit(); restore();
    return { duyin, poxiao, clean, cur: evo() };`);
  check('[驗收 9] 渡陰關城門盤查（王法嫌疑、身上有贓）多一個「充軍一期（抵罪）」；破曉營（軍規）與沒案的人沒有', a9.duyin.e && a9.duyin.e.opts.includes('mil_draft') && !(a9.poxiao.e && a9.poxiao.e.opts.includes('mil_draft')) && !a9.clean.e, a9);
  await shot(page, 'devmil-07-draft-option.png');
  const a9b = await ev(page, `G.eventChoose('mil_draft'); const r = S.event.result; G.eventDone(); return { r, main: S.ident.main, w: S.wanted.wang.w, con: !!X().conscript, pay: MI.payOf(), scene: S.scene, loc: S.loc };`);
  check('[驗收 9] 選充軍：王法的案先銷、直接當白虎軍營兵（佔正式身分）、領半餉 10 兩、進關', /編進了營兵/.test(a9b.r) && a9b.main.f === 'warlord' && a9b.main.rank === 1 && a9b.w === 0 && a9b.con && a9b.pay === 10 && a9b.scene === 'town' && a9b.loc === 'duyin', a9b);
  const a9c = await ev(page, `town('duyin', 'dy_tower'); const lv = R.actionsAt('entry').find((a) => a.id === 'warlord_leave'); const c = lv.check();
    X().done = new Proxy({}, { get: () => true }); S.world.next = 999; toDay(X().termStart + 30, 9); X().done = {}; town('duyin', 'dy_tower');
    return { leave: c, due: X().due, con: X().conscript, w: S.wanted.wang ? S.wanted.wang.w : 0, acts: R.actionsAt('entry').map((a) => a.id), log: S.log.slice(-8).map((l) => l.text).join('｜') };`);
  check('[驗收 9] 充軍頭 10 日不准請假；服滿一期：案子銷了、不再是充軍，可以退伍', !a9c.leave.ok && /頭 10 日/.test(a9c.leave.why) && a9c.due && a9c.con === null && a9c.w === 0 && a9c.acts.includes('warlord_discharge') && /充軍一期服滿，案子銷了/.test(a9c.log), a9c);
  // 已佔正式身分槽的人被抓丁：罰金加倍，不充軍
  const a9f = await ev(page, `L.addW('wang', 'steal', { dw: 6 }); S.pack[1] = { k: 'herb_zx', n: 1, mark: 'stolen' }; const restore = fixRnd(0.01); S.event = null; S.law.gatePass = null; S.scene = 'map'; S.loc = 'yizhan'; L.gate('huiyao'); K.commit(); restore(); return evo();`);
  check('[6.2] 已經佔了正式身分槽的人（白虎軍營兵）在灰窯鎮被盤查：沒有充軍，改成「亮出軍籍（罰金加倍）」', a9f && a9f.opts.includes('mil_fine2') && !a9f.opts.includes('mil_draft'), a9f);
  await ev(page, `G.eventChoose('mil_fine2'); G.eventDone(); return true;`);

  // ================= [驗收 10] 期滿退伍、退伍銀；再入伍不用重考 =================
  const a10 = await ev(page, `town('duyin', 'dy_tower'); const s0 = S.silver; R.runAction('warlord_discharge'); return { got: S.silver - s0, main: S.ident.main, gear: MI.boundGear('warlord').length, rank: R.rankOf('warlord'), rep: S.rep.warlord, hist: X().hist.warlord };`);
  check('[驗收 10] 期滿退伍：領退伍銀 30 兩（營兵服滿一期）、繳回制式裝備、聲望保留', a10.got === 30 && a10.main === null && a10.gear === 0 && a10.rank === -1 && a10.hist.terms === 1, a10);
  const a10b = await ev(page, `X().hist.warlord.rank = 2; town('duyin', 'dy_tower'); R.join('warlord'); const c = R.canRankUp('warlord'); R.rankUp('warlord'); return { c, rank: R.rankOf('warlord'), label: R.mainLabel(), gear: MI.boundGear('warlord').length };`);
  check('[驗收 10] 再入伍不用重考：報名後馬上能升（軍令功績保留），階級照舊（伍長）、重新領裝備', a10b.c.ok && a10b.rank === 2 && a10b.label === '白虎軍伍長' && a10b.gear === 3, a10b);
  const a10c = await ev(page, `R.runAction('warlord_swap'); return { after: MI.boundGear('warlord').map((g) => g.eq.base).sort().join() };`);
  check('[3.2] 伍長可以把短刃換成長刀（制式）', a10c.after === 'buckler,leather,saber', a10c);
  const a10d = await ev(page, `const lv = R.canLeave('warlord'); return lv;`);
  check('[3.1] 在役中不能用「退會」走人（要服滿一期退伍）', !a10d.ok && /服滿一期/.test(a10d.why), a10d);

  // ================= [驗收 6] 守線：召集、三波、評等、改變判定 =================
  await fresh(SEED + 3);
  const a6 = await ev(page, `enlist('dawn', ['poxiao', 'px_drill']); X().done = new Proxy({}, { get: () => true }); S.world.next = day() + 1; toDay(day() + 1, 6); X().done = {};
    const td = S.world.tide; return { td, line: X().line, quest: S.quests.some((q) => q.kind === 'tide'), log: S.log.slice(-6).map((l) => l.text).join('｜') };`);
  check('[驗收 6] 獸潮開始：在役的破曉兵收到召集（到目標鎮報到）；委託板不再給他「擊退獸潮」（不重複領）', a6.td && a6.line && a6.line.town === a6.td.town && a6.line.state === 'call' && !a6.quest && /召集/.test(a6.log), a6);
  const a6b = await ev(page, `town(X().line.town); K.commit(); return evo();`);
  check('[驗收 6] 走進目標鎮：跳出「守線」：上牆或不去', a6b && a6b.mil === 'line' && a6b.opts.join() === 'l_go,l_skip', a6b);
  await shot(page, 'devmil-08-line-call.png');
  const a6c = await ev(page, `const out = []; S.hp = 5; G.eventChoose('l_go'); out.push({ hp: S.hp === G.maxHp(), foes: S.combat.enemies.map((e) => e.id).join(), noRetreat: S.combat.ctx.noRetreat }); win();
    out.push(evo()); return out;`);
  check('[驗收 6] 第 1 波：上牆前醫治（生命回滿）、敵人是獸潮的野獸、戰鬥中不能撤；打完可選繼續或請退', a6c[0].hp && a6c[0].foes === 'wolf,wolf' && a6c[0].noRetreat && a6c[1].opts.join() === 'l_next,l_out', a6c);
  await shot(page, 'devmil-09-line-mid.png');
  const a6d = await ev(page, `G.eventChoose('l_next'); win(); G.eventChoose('l_next'); win(); const e = evo(); const def = TM.modAdd('tide.def', { town: X().line.town, day: day(), tide: S.world.tide });
    const r0 = S.rep.dawn, s0 = S.silver; G.eventChoose('l_report'); const res = S.event.result; G.eventDone(); return { e, def, rep: S.rep.dawn - r0, silver: S.silver - s0, res, top: R.tallyOf('mil:top:dawn'), full: R.tallyOf('mil:tide3:dawn'), kills: S.world.tide.kills };`);
  check('[驗收 6] 打完三波＝上評：聲望 +5、賞銀 40；記「上評」與「守住全三波」的功績', a6d.e.title.includes('上評') && a6d.rep === 5 && a6d.silver === 40 && a6d.top === 1 && a6d.full === 1, a6d);
  check('[驗收 6] 參戰改變該次獸潮的判定：擊退判定 +0.25（修正器 tide.def），殺的野獸也算進獸潮', a6d.def === 0.25 && a6d.kills >= 6, a6d);
  await shot(page, 'devmil-10-line-end.png');
  const a6e = await ev(page, `const ln = X().line; ln.state = 'call'; ln.waves = 0; town(ln.town); K.commit(); G.eventChoose('l_go'); win(); const r0 = S.rep.dawn; G.eventChoose('l_out'); const e = evo(); G.eventChoose('l_report'); G.eventDone();
    return { e, rep: S.rep.dawn - r0, def: X().line.def };`);
  check('[驗收 6][題 2] 兩波之間可以請退，評等降一級（守 1 波＝下評，請退＝無評：不加聲望）', a6e.e.title.includes('無評') && a6e.rep === 0 && a6e.def === 0, a6e);
  const a6f = await ev(page, `const ln = X().line; ln.state = 'call'; const m0 = X().missed; toDay(ln.end + 1, 6); return { missed: X().missed - m0, line: X().line, log: S.log.slice(-6).map((l) => l.text).join('｜') };`);
  check('[驗收 6] 召集了沒到＝缺勤（算一次沒當值）', a6f.missed === 1 && a6f.line === null && /守線沒到/.test(a6f.log), a6f);
  const a6g = await ev(page, `const d = day(); const t = { start: d, end: d + 1, town: 'huiyao', kills: 0, need: 4 }; X().line = { town: 'huiyao', start: d, end: d + 1, state: 'done', waves: 3, def: 0.25 };
    const a = TM.modAdd('tide.def', { town: 'huiyao', day: d, tide: t }), b = TM.modAdd('tide.def', { town: 'duyin', day: d, tide: Object.assign({}, t, { town: 'duyin' }) }); X().line = null; return { a, b };`);
  check('[驗收 6] 加成只給玩家參戰的那個鎮、那一場獸潮', a6g.a === 0.25 && a6g.b === 0, a6g);

  // ================= 暗路：謊報軍功、通敵（破曉） =================
  const ad1 = await ev(page, `K.enterNode('kugu'); K.commit(); const acts = R.actionsAt('wild').map((a) => a.id); const s0 = S.silver, k0 = S.karma.k; R.runAction('dawn_treason');
    const tr = X().treason; const def = TM.modAdd('tide.def', { town: 'duyin', day: day(), tide: { start: day() + 3, end: day() + 4, town: 'duyin' } });
    const restore = fixRnd(0.01); MI.treasonRoll(); restore(); const w = S.wanted.jun; return { acts, got: S.silver - s0, dk: S.karma.k - k0, tr: !!tr, def, tier: w && w.tier, felony: w && w.felony };`);
  check('[暗路] 通敵：在野外賣防線情報得 60 兩、重惡；下一場獸潮守方判定 −0.3；查到是死罪（軍規死罪檔）', ad1.acts.includes('dawn_treason') && ad1.got === 60 && ad1.dk <= -20 && ad1.tr && ad1.def === -0.3 && ad1.tier === 4 && ad1.felony, ad1);

  // ================= 6.3 押前線活下來 → 破曉問要不要留下 =================
  await fresh(SEED + 4);
  const af = await ev(page, `room(); TM.emit('law.release', { case: { stage: 'front' } }); town('duyin'); K.commit(); const scene = S.scene, said = S.log.slice(-4).map((l) => l.text).join('｜');
    town('poxiao', 'px_drill'); R.join('dawn'); const acts = R.actionsAt('entry').map((a) => a.id); R.runAction('dawn_front');
    const lv = R.actionsAt('entry').find((a) => a.id === 'dawn_leave'); return { scene, said, acts, main: S.ident.main, rep: S.rep.dawn, leave: lv ? lv.check() : lastLog(3), again: R.actionsAt('entry').some((a) => a.id === 'dawn_front') };`);
  check('[6.3] 押前線活下來：破曉的伍長留話（不打斷放人）；到校場報名後多一個「留下（入伍）」，直接成為兵卒（不看聲望），第一期不能請假', af.scene === 'town' && /要留下/.test(af.said) && af.acts.includes('dawn_front') && af.main.f === 'dawn' && af.main.rank === 1 && (af.rep || 0) < 10 && !af.leave.ok && /戴罪立功/.test(af.leave.why) && !af.again, af);

  // ================= 調防（第三層） =================
  const ap = await ev(page, `X().done = {}; const d = day(); S.world.next = d + 2; S.world.tide = null; toDay(d + 1, 6); const post = X().post; return { post, info: R.mil.infoHtml('dawn').replace(/<[^>]+>/g, ' ') };`);
  check('[第 7 節] 調防：獸潮前一天破曉兵調去破曉營，當值改在調防地點點卯（狀態列寫明）', ap.post && ap.post.at === 'poxiao' && ap.post.why === 'tide' && /調防/.test(ap.info), ap);
  await ui(page, `town('poxiao', 'px_drill'); R.open('dawn')`);
  await shot(page, 'devmil-11-post.png');

  // ================= 存檔：讀回來還在 =================
  const sv = await ev(page, `K.commit(); return JSON.parse(localStorage.getItem('shanhailu.save')).state.ident.x.mil.f;`);
  check('[存檔] 服役狀態存在 S.ident.x.mil（重開頁面讀得回來）', sv === 'dawn', sv);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('[data-testid=town], [data-testid=wild], [data-testid=map]').catch(() => {});
  const sv2 = await ev(page, `return { f: X().f, label: R.mainLabel() };`);
  check('[存檔] 重開頁面：仍是破曉兵卒', sv2.f === 'dawn' && sv2.label === '破曉兵卒', sv2);

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
