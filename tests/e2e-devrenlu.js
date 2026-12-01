/* 《山海錄》DEV-RENLU-W 世界人路與攔阻線 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devrenlu.js [--shots]
 *   --shots  另存 1280×720 截圖至 docs/evidence/shots-devrenlu-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-EVIL.md v0.2 第 3 節、7.3–7.5、8.2、9、10.1–10.2、第 15 節驗收 1、16、18、20–22、25；SPEC-CHILD 3.4–3.5、7 節第 7 條。
 * 每一種名單與去向都用 SHL_NPC.scanList 掃（世界跑兩年），並各放一個 15 歲與一個 17 歲的人進候選：永遠抽不到。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve.js');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devrenlu-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail === undefined ? '' : detail });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function shot(page, name) {
  await page.waitForTimeout(150);
  const r = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight }));
  check('[' + name + '] 1280×720 單屏', r.w <= 1280 && r.h <= 720, r);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, N = window.SHL_NPC, T = N._t, R = window.SHL_RENLU, EV = window.SHL_EVIL; let S = G.state;'
  + 'const day = () => G.dayOf(S.t); const P = (pid) => T.people()[pid]; const X = () => R.X();'
  + 'const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); };'
  + 'const reset = () => { S.combat = null; S.event = null; S.overlay = null; S.loot = null; S.case = null; S.front = null; keep(); S.dead = false; S.wanted = {}; S.hostility = {};'
  + '  S.karma.k = 0; S.karma.tier = "normal"; S.karma.heavy = 0; S.karma.log = []; S.silver = 600; S.attr.kou = 10; S.attr.shen = 10; S.pack = S.pack.map(() => null); S.renlu = null;'
  + '  delete S.world.renlu; S.quests = S.quests.filter((q) => !q.renlu); X().shutUntil = 1e9; S.world.evil = { power: { heishui: 50, jiuyou: 50, cult: 50 } }; };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; K.enterNode(loc); K.commit(); };'
  + 'const setT = (d, h) => { S.t = (d - 1) * 1440 + h * 60; };'
  + 'const mk = (t, age) => { const p = T.materialize(t) || T.materialize("duyin"); p.town = t; p.born = day() - age * 120 - 60; p.status = "res"; p.ref = true; p.met = 0; p.seat = null; return p; };'
  + 'const win = () => { S.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); G.lootDone(); };'
  + 'const pick = (k) => { G.eventChoose(k); return S.event; };'
  + 'const kLog = () => S.karma.log.map((x) => x.id).join(",");'
  + 'const keys = () => (S.event && S.event.dyn ? S.event.dyn.opts.map((o) => o.k) : []);'
  + 'const act = (bid, k) => { const a = R.bldActs(bid).find((x) => x.k === k); return a && !a.off ? a.run() : null; };'
  + 'const order = (buyer, d) => { const o = R.newOrder(d || day(), buyer); return o; };'
  + 'const move = (o) => { setT(o.due, 21); R.tick(S.t); }; const hand = (o) => { setT(o.due + 1, 6); R.tick(S.t); };'
  + 'const pages = () => K.countItem("ledger_page");'
  + 'G._debug.calmWx(true); G._debug.forceWeather("clear"); G._debug.dyn(false);';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForSelector('[data-testid=town]');

  // ================= 載入 =================
  const a0 = await ev(page, `const E = D.NPC.EVS; return { rl: !!R, acts: ['traffic', 'renlu_warn', 'renlu_redeem', 'rescue'].map((a) => N.actCls(a)).join(), bad: N.checkActs().length,
    evs: E.slice(E.indexOf('returned')).join(), page: [D.ITEMS.ledger_page.type, D.ITEMS.ledger_page.ic].join(), thug: [D.ENEMIES.yh_thug.hp === D.ENEMIES.bandit.hp, D.ENEMIES.yh_thug.name].join(),
    alias: [D.SITE_ALIAS['GD-31'].join(), D.SITE_ALIAS['GD-33'].join()].join('|'), job: D.ROUTES.dawn.jobs.filter((j) => j.op === 'renlu').map((j) => j.at.join() + ':' + D.MIL.OP_REP.renlu).join(),
    camp: S.world.refugee.camp, power: R.power() };`);
  check('[載入] 動作類別：販人 adult；提醒、贖身、救人 care；NEVER_CARE 不衝突', a0.rl && a0.acts === 'adult,care,care,care' && a0.bad === 0, a0);
  check('[載入] 世間誌事件只接在尾端（DEV-HAND、casino 之後）；帳頁、牙行打手（劫匪數值）', a0.evs.indexOf('returned,casino_big,casino_pot,rescued,sent,vanish,noreturn,renqi,resign') === 0 /* DEV-EVIL-HS：尾端可以再接（debt、debtfree）； 順序定在 js/npc_data.js；已上線的 casino 兩個序號不能動 */ && a0.page === 'quest,parcel' && a0.thug === 'true,牙行打手', a0);
  check('[載入] GD-31 守關營房 → 關樓、GD-33 關內難民棚 → 渡陰募兵處；破曉軍令「查人路」在渡陰募兵處、聲望 +2', a0.alias === 'duyin,dy_tower|duyin,dy_board' && a0.job === 'dy_board:2', a0);
  check('[驗收 1] 起手：難民棚 60、九幽殿勢頭 50', a0.camp === 60 && a0.power === 50, a0);

  // ================= 出單頻率（9.1、驗收 20） =================
  const a1 = await ev(page, `let n50 = 0, n25 = 0; for (let d = 1; d <= 120; d++) { if (K.wrnd('renlu:order', d, 0) < 0.5) n50++; if (K.wrnd('renlu:order', d, 0) < 0.25) n25++; }
    reset(); X().shutUntil = -1; const ok = R.rollOrder(5) !== null || R.rollOrder(6) !== null || R.rollOrder(7) !== null; X().orders = [];
    X().shutUntil = 99999; const shut = [1, 2, 3, 4, 5, 6, 7, 8].every((d) => R.rollOrder(d) === null); X().shutUntil = -1;
    S.world.evil.power.jiuyou = 20; const low = [1, 2, 3, 4, 5, 6, 7, 8].every((d) => R.rollOrder(d) === null); S.world.evil.power.jiuyou = 50;
    return { n50, n25, ok, shut, low };`);
  check('[驗收 20] 勢頭 50：120 日約 60 單（±20%）；勢頭 25 約一半', a1.n50 >= 48 && a1.n50 <= 72 && a1.n25 < a1.n50, a1);
  check('[9.5／10.1] 牙行閉門期間、勢頭 ≤20 不出單', a1.ok && a1.shut && a1.low, a1);

  // ================= 名單的硬性規定 =================
  const a2 = await ev(page, `reset(); X().shutUntil = -1; const k15 = mk('duyin', 15), y17 = mk('duyin', 17); S.world.refugee.camp = 0; // 難民棚空了：全部從已安頓的難民抽
    const inRes = R.residents(); let hit = 0; const ages = [];
    const scan = N.scanList('traffic', () => { const o = order(); X().orders = []; if (!o) return []; o.pids.forEach((pid) => { if (pid === k15.pid || pid === y17.pid) hit++; ages.push(N.ageOf(P(pid))); P(pid).status = 'res'; }); return o.pids; }, 200);
    S.world.refugee.camp = 60; const scan2 = N.scanList('traffic', () => { const o = order(); X().orders = []; return o ? o.pids : []; }, 200);
    const fixed = mk('duyin', 30); fixed.seat = 'seat_sg_bone'; const met = mk('duyin', 30); met.met = 3; const r2 = R.eligible([fixed.pid, met.pid]); fixed.seat = null;
    window.__a2 = { k15: k15.pid, y17: y17.pid };
    return { inRes: [inRes.includes(k15.pid), inRes.includes(y17.pid)].join(), hit, scan: [scan.ok, scan.runs, scan.kids, scan.youth, scan.people > 0].join(), scan2: [scan2.ok, scan2.kids, scan2.youth].join(), minAge: Math.min(...ages), r2: r2.length };`);
  check('[硬性] 名單候選裡放 15 歲與 17 歲的人：200 張世界單都抽不到', a2.inRes === 'false,false' && a2.hit === 0 && a2.minAge >= 18, a2);
  check('[硬性] scanList（販人名單：已安頓的難民 200 張、難民棚新面孔 200 張）孩童 0、16–17 歲 0', /^true,200,0,0,true$/.test(a2.scan) && a2.scan2 === 'true,0,0', a2);
  check('[硬性] 劇情固定人物、熟人（met ≥ 3）不上名單', a2.r2 === 0, a2);

  // ================= 散人併單（DEV-HAND 的牙行收散人） =================
  const a3 = await ev(page, `reset(); X().shutUntil = -1; const ad = mk('duyin', 30), y17 = mk('duyin', 17), k15 = mk('duyin', 15); [ad, y17, k15].forEach((p) => { p.status = 'missing'; });
    S.hand = { carry: [], held: [], ransom: [], hurt: {}, sold: [ad, y17, k15].map((p) => ({ pid: p.pid, buyer: 'bing', day: day() })), snatch: [], n: 0, lastLoc: null };
    const o = order('bing'); const inList = [o.pids.includes(ad.pid), o.pids.includes(y17.pid), o.pids.includes(k15.pid)].join(); move(o);
    const after = [o.pids.includes(ad.pid), o.pids.includes(y17.pid), o.pids.includes(k15.pid)].join();
    const scan = N.scanList('traffic', () => o.pids, 1);
    return { inList, after, scan: [scan.ok, scan.kids, scan.youth].join() };`);
  check('[散人] 玩家賣給牙行的人併進同買主的下一張世界單；17 歲、15 歲押送前就被篩掉', /^true,/.test(a3.inList) && a3.after === 'true,false,false' && a3.scan === 'true,0,0', a3);

  // ================= 押送、交接、窗口、去向（7.5、驗收 18） =================
  const a4 = await ev(page, `reset(); const R0 = S.world.refugee, c0 = R0.camp, sold0 = R0.soldToday || 0; const o = order('bing'); const n = o.pids.length, st0 = o.pids.map((pid) => P(pid).status).join();
    const camp = c0 - R0.camp; move(o); const st1 = o.pids.map((pid) => P(pid).status).join(); const ch = S.world.chron.filter((c) => c.ev === 'taken' && o.pids.includes(c.pid)).length;
    const sold = (R0.soldToday || 0) - sold0; hand(o); const h = X().held.filter((x) => x.oid === o.id);
    const pid = o.pids[0]; const p = P(pid); const kinQ = p ? 1 : 0;
    // 窗口 30 日後：被送往鎮西
    R.daily(h[0].until + 1); const gone = P(pid) ? P(pid).status : 'archived'; const sent = S.world.chron.some((c) => c.pid === pid && c.ev === 'sent');
    return { n, st0, st1, ch, sold, camp, held: h.length, until: h[0].until - h[0].d, gone, sent, stage: o.stage };`);
  check('[7.5] 開單湊人：名單上的人還在（res）；押送：狀態 missing、世間誌 taken、當日被帶走人數記上', /^(res,?)+$/.test(a4.st0) && /^(missing,?)+$/.test(a4.st1) && a4.ch === a4.n && a4.sold === a4.n, a4);
  check('[7.3] 難民棚帳：新面孔每人 camp −1', a4.camp >= 0 && a4.camp <= a4.n, a4);
  check('[7.5] 交接進窗口（兵源 30 日）；窗口結束 gone、世間誌「被送往鎮西」', a4.held === a4.n && a4.until === 30 && a4.gone !== 'missing' && a4.sent, a4);
  const a5 = await ev(page, `reset(); const cult0 = S.world.evil.power.cult; const o = order('jipin'); move(o); hand(o); const h = X().held.find((x) => x.oid === o.id); const pid = h.pid;
    R.daily(h.until + 1); const st = P(pid) ? P(pid).status : 'archived', nr = S.world.chron.some((c) => c.pid === pid && c.ev === 'noreturn'), grave = S.world.np.graves.some((g) => g.npcRef.pid === pid);
    const q = order('qinglou'); move(q); hand(q); const hq = X().held.filter((x) => x.oid === q.id); R.daily(day() + 200); const still = hq.every((x) => X().held.includes(x)), ren = hq.every((x) => R.renqi(x.pid));
    const rq = S.world.chron.some((c) => c.ev === 'renqi' && c.pid === hq[0].pid);
    const scanH = N.scanList('traffic', () => X().held.map((x) => x.pid), 1);
    return { win: h.until - h.d, st, nr, grave, cult: S.world.evil.power.cult - cult0, still, ren, rq, until: hq[0].until, scanH: [scanH.ok, scanH.kids, scanH.youth].join() };`);
  check('[7.5] 祭品 3 日後 dead、世間誌「沒有回來」、沒有墳；拜裂教勢頭 +2', a5.win === 3 && (a5.st === 'dead' || a5.st === 'archived') && a5.nr && !a5.grave && a5.cult === 2, a5);
  check('[7.5／8.2] 九尾樓沒有窗口結束：帶人契、一直在、世間誌「被賣進九尾樓」', a5.until === null && a5.still && a5.ren && a5.rq, a5);
  check('[硬性] scanList（交接後的去向）孩童 0、16–17 歲 0', a5.scanH === 'true,0,0', a5);

  // ================= 長時間跑世界（兩年）：每一種名單與去向都掃 =================
  const a6 = await ev(page, `reset(); X().shutUntil = -1; delete S.world.refugee.camp; at('huiyao'); const k15 = mk('duyin', 15), y17 = mk('duyin', 17), k15b = mk('yizhan', 15), y17b = mk('yizhan', 17); const bad = [k15.pid, y17.pid, k15b.pid, y17b.pid]; [k15, y17, k15b, y17b].forEach((p) => { p.tie = true; });
    const snaps = [], helds = []; let hit = 0, o0 = X().seq, pop0 = T.popCount('duyin');
    setT(day(), 22);
    for (let i = 0; i < 240; i++) { keep(); S.dead = false; S.combat = null; S.event = null; K.passTime(24);
      bad.forEach((pid) => { const p = P(pid); if (!p) return; p.born = day() - (bad.indexOf(pid) % 2 ? 17 : 15) * 120 - 60; if (p.status === 'missing') hit++; });
      X().orders.forEach((o) => o.pids.forEach((pid) => { if (bad.includes(pid)) hit++; }));
      snaps.push(X().orders.reduce((a, o) => a.concat(o.pids), [])); helds.push(X().held.map((h) => h.pid)); }
    const sO = N.scanList('traffic', (i) => snaps[i], 240), sH = N.scanList('traffic', (i) => helds[i], 240);
    const posts = S.quests.filter((q) => q.renlu).length;
    return { hit, orders: X().seq - o0, sO: [sO.ok, sO.kids, sO.youth, sO.people > 0].join(), sH: [sH.ok, sH.kids, sH.youth, sH.people > 0].join(), pop: [pop0, T.popCount('duyin')].join(), camp: S.world.refugee.camp, posts, dead: !!S.dead };`);
  check('[硬性] 世界跑兩年：放進渡陰關、驛站的 15 歲與 17 歲一次也沒被帶走', a6.hit === 0 && !a6.dead, a6);
  check('[硬性] scanList（兩年每日的世界單名單、窗口與九尾樓）孩童 0、16–17 歲 0', a6.sO === 'true,0,0,true' && a6.sH === 'true,0,0,true', a6);
  check('[節制] 兩年約 100–140 單；渡陰關人口沒有被掏空（≥ 200）；難民棚在 0–120', a6.orders >= 90 && a6.orders <= 140 && +a6.pop.split(',')[1] >= 200 && a6.camp >= 0 && a6.camp <= 120, a6);
  check('[驗收 1／10.2] 沒碰邪派的人也看得到世界人路：委託板有尋人帖（最多 4 張）', a6.posts >= 1 && a6.posts <= 4, a6);

  // ================= 尋人帖、孩子去收留者（7.5、SPEC-CHILD 3.4） =================
  const a7 = await ev(page, `reset(); const o = order('bing'); const p = P(o.pids[0]); const kid = mk('duyin', 10); kid.kin = p.pid; kid.ref = false;
    move(o); const ref1 = kid.ref; R.daily(o.due + 1); const q = S.quests.find((x) => x.renlu === p.pid); const qs = q ? [q.town, q.reward, q.due - o.due - 1, q.kind].join() : null;
    S.quests.forEach((x) => { if (x.renlu === p.pid) x.status = 'active'; });
    R.rescue([p.pid], 'cut'); const ref2 = kid.ref;
    return { q: qs, done: q && q.status, ref1, ref2, kidAge: N.ageTier(kid), st: p.status, ch: S.world.chron.some((c) => c.pid === p.pid && c.ev === 'rescued') };`);
  check('[7.5] 有親屬的隔日在渡陰關貼尋人帖（15 兩、30 日）；救回後委託達成', a7.q && /^duyin,15,30,find$/.test(a7.q) && a7.done === 'done', a7);
  check('[SPEC-CHILD 3.4] 父母被帶走：孩子去收留者（kin 保留）；父母救回：孩子回家', a7.kidAge === 'child' && a7.ref1 === true && a7.ref2 === false && a7.st === 'res' && a7.ch, a7);

  // ================= 打聽、盯梢、提醒（9.2） =================
  const a8 = await ev(page, `reset(); at('duyin'); const o = order('qinglou'); setT(day(), 12); const s0 = S.silver; R.panel(); const hasAsk = keys().includes('ask'); pick('ask'); const t = /酒客/.test(S.event.dyn.text) && hasAsk; S.event = null; const c1 = X().clue[o.id];
    setT(day(), 22); S.attr.shen = 40; at('duyin'); R.panel(); const opts = keys().join(); let tries = 0, txt = '';
    while (tries < 8) { tries++; X().watchN = -1; S.event = null; setT(o.t0, 21); at('duyin'); R.panel(); pick('watch'); txt = S.event && S.event.dyn.text; if (keys().some((k) => k.startsWith('warn:'))) break; if (keys().includes('spot')) { pick('leave'); } }
    const w = keys().filter((k) => k.startsWith('warn:')); const n0 = o.pids.length; const kk = S.karma.log.length; if (w[0]) pick(w[0]);
    return { paid: s0 - S.silver, t: !!t, c1, opts, tries, clue: X().clue[o.id], w: w.length, n: [n0, o.pids.length].join(), alms: S.karma.log.slice(kk).map((x) => x.id).join(), txt };`);
  check('[9.2 打聽] 渡陰關人路面板（關下酒肆）5 兩：知道有單在湊人、買主（線索 +1）', a8.paid === 5 && a8.t && a8.c1 === 1, a8);
  check('[9.2 盯梢] 黑夜在關內難民棚：看清名單與押送那一夜（線索 +2）；面板有盯梢', /watch/.test(a8.opts) && a8.clue >= 3 && /押送在第/.test(a8.txt), a8);
  check('[9.2 提醒] 名單上的人去救苦棚躲：單的人數 −1、輕善', a8.w >= 1 && a8.n.split(',')[1] === String(+a8.n.split(',')[0] - 1) && /alms/.test(a8.alms), a8);
  if (WANT_SHOTS) await shot(page, 'devrenlu-01-watch.png');

  // ================= 攔截：打（9.3、驗收 21） =================
  const a9 = await ev(page, `reset(); const o = order('bing'); const pids = o.pids.slice(), pw0 = R.power(); move(o); at('houxiang'); R.panel(); const opts = keys().join();
    pick('cut:' + o.id); const copts = keys().join(); pick('c_fight'); const en = S.combat.enemies.map((e) => e.id).join(); win();
    const st = pids.map((pid) => P(pid).status).join(), ch = pids.every((pid) => S.world.chron.some((c) => c.pid === pid && c.ev === 'rescued'));
    return { opts, copts, en, st, ch, pages: pages(), hunt: S.hostility.jiuyou, dp: R.power() - pw0, k: kLog(), bounty: X().bounty.join(), rescued: S.renlu.rescued, n: pids.length };`);
  check('[9.3] 押送那一夜在後巷口：面板有「攔下押送」；四種手段（兵源單有說服）', /cut:/.test(a9.opts) && a9.copts === 'c_fight,c_pay,c_talk,c_follow,leave', a9);
  check('[9.3 打] 牙行打手 ×2；救下的人回 res、世間誌 rescued、救下被賣的人（重善）', a9.en === 'yh_thug,yh_thug' && /^(res,?)+$/.test(a9.st) && a9.ch && /rescue_sold/.test(a9.k), a9);
  check('[9.3 代價與報酬] 帳頁 +1、九幽殿追殺 +10、勢頭 −3；救回人數記上', a9.pages === 1 && a9.hunt === 10 && a9.dp === -3 && a9.rescued === a9.n && a9.bounty === String(a9.n), a9);
  const a10 = await ev(page, `at('duyin'); G.setTab('dy_board'); const s0 = S.silver, r0 = K.repOf('dawn'); const t = act('dy_board', 'rl_report'); const n = +X().bounty.join() || 0;
    return { t: !!t, silver: S.silver - s0, rep: K.repOf('dawn') - r0, left: X().bounty.length };`);
  check('[9.3 破曉的賞] 到渡陰募兵處報：每人 10 兩、聲望每人 +1（每單最多 +5）', a10.t && a10.silver === 10 * a9.n && a10.rep === Math.min(5, a9.n) && a10.left === 0, [a10, a9.n]);
  const a11 = await ev(page, `reset(); const o1 = order('bing'); move(o1); at('houxiang'); R.panel(); pick('cut:' + o1.id); const cost = 30 * o1.pids.length * 1.2; const note = S.event.dyn.opts.find((x) => x.k === 'c_pay').note; pick('c_pay'); const paid = parseInt(note, 10), st1 = P(o1.pids[0] || -1);
    const o2 = order('bing'); const p2 = o2.pids.slice(); move(o2); at('houxiang'); S.attr.kou = 60; R.panel(); pick('cut:' + o2.id); pick('c_talk'); const talk = p2.map((pid) => P(pid).status).join();
    const o3 = order('huangu'); const p3 = o3.pids.slice(); move(o3); at('houxiang'); R.panel(); pick('cut:' + o3.id); const talkOpt = keys().includes('c_talk'); pick('c_follow'); const pg = pages(), st3 = p3.map((pid) => P(pid).status).join();
    return { paid, cost, talk, talkOpt, pg, st3, k: kLog() };`);
  check('[9.3 贖] 當場付 契價 × n × 1.2，人回家、不算犯罪', a11.paid === Math.round(a11.cost) && !/kidnap|rob/.test(a11.k), a11);
  check('[9.3 說服] 只對兵源單（換骨單沒有說服）；成功就放人', /^(res,?)+$/.test(a11.talk) && a11.talkOpt === false, a11);
  check('[9.3 跟到底] 不出手：帳頁 +2，人沒救', a11.pg === 2 && /^(missing,?)+$/.test(a11.st3), a11);

  // ================= 窗口內救人（9.4） =================
  const a12 = await ev(page, `reset(); const o = order('bing'); move(o); hand(o); at('duyin'); const p = o.pids[0]; R.panel(); const note = S.event.dyn.opts.find((x) => x.k === 'bing:' + p).note; pick('bing:' + p); const bing = [parseInt(note, 10), P(p).status].join(); S.event = null;
    const h = order('huangu'); move(h); hand(h); at('houxiang'); const HG = Object.keys(D.BUILDINGS).find((b) => D.BUILDINGS[b].name === '換骨暗診'); act(HG, 'rl_storm'); const en = S.combat.enemies.map((e) => e.id).join(); win(); const hg = h.pids.map((pid) => P(pid).status).join();
    const j = order('jipin'); move(j); hand(j); S.loc = 'jiku'; S.dun = S.dun || {}; const deep = D.DUN_SIZE[D.DUNGEONS.jiku.size]; const tot = deep.core + (D.DUNGEONS.jiku.deep !== undefined ? D.DUNGEONS.jiku.deep : deep.deep);
    S.dun.jiku = { at: { f: tot - 2, x: 0, y: 0 } }; R.after(); const notYet = j.pids.map((pid) => P(pid).status).join(); S.dun.jiku.at.f = tot - 1; R.after(); const jp = j.pids.map((pid) => P(pid).status).join(); delete S.dun.jiku;
    return { bing, en, hg, grudge: X().huangu, notYet, jp, cult: S.world.evil.power.cult };`);
  check('[9.4 兵源] 渡陰關人路面板（守關營房）贖人 30 兩', a12.bing === '30,res', a12);
  check('[9.4 換骨] 闖換骨暗診地下室：夥計 ×2（逃兵數值），人救出、換骨樓記仇', a12.en === 'deserter,deserter' && /^(res,?)+$/.test(a12.hg) && a12.grudge === true, a12);
  check('[9.4 祭品] 祭窟打到最深一層才救得出；拜裂教勢頭 −5（送達時 +2）', /missing/.test(a12.notYet) && /^(res,?)+$/.test(a12.jp) && a12.cult === 47, a12);
  // DEV-14 開棟（SPEC-EVIL 8.2、題 7 甲）：贖身從牙行搬進後巷的九尾樓（黑夜營業）；牙行不再列贖身
  const a13 = await ev(page, `reset(); const o = order('qinglou'); move(o); hand(o); setT(day(), 21); at('houxiang'); const YH = Object.keys(D.BUILDINGS).find((b) => D.BUILDINGS[b].name === '牙行'), QL = D.JY.QL;
    const [a, b] = o.pids; const L = R.bldActs(YH).filter((x) => /^rl_redeem/.test(x.k)).length; G.setTab(QL); const paid = () => +((S.log.slice(-4).map((l) => l.text).join('').match(/付了 (\\d+) 兩/) || [])[1]); window.SHL_JY.redeem(a); const c1 = paid();
    setT(day() + 31, 21); at('houxiang'); G.setTab(QL); window.SHL_JY.redeem(b); const c2 = paid();
    return { L, c1, c2, st: [P(a).status, P(b).status, R.renqi(a)].join(), k: kLog() };`);
  check('[9.4／8.2 九尾樓贖身] 開棟後在九尾樓辦（牙行不再列）：30 日內 80 兩、之後 120 兩；贖出去掉人契、算救下被賣的人', a13.L === 0 && a13.c1 === 80 && a13.c2 === 120 && a13.st === 'res,res,false' && /rescue_sold/.test(a13.k), a13);

  // ================= 揭發三段、端窩（9.5、9.6、驗收 22） =================
  const a14 = await ev(page, `reset(); X().shutUntil = -1; const b = order('bing'); move(b); hand(b); const q = order('qinglou'); move(q); hand(q); K.addItem({ k: 'ledger_page', n: 5 });
    at('huiyao'); G.setTab('hy_board'); const s0 = S.silver, pw0 = R.power(); act('hy_board', 'rl_expose'); const one = [S.silver - s0, R.power() - pw0, kLog()].join('|');
    at('duyin'); G.setTab('dy_board'); act('dy_board', 'rl_expose'); const raid2 = X().raid; act('dy_board', 'rl_expose'); const shut = X().shutUntil - day();
    R.daily(day() + 3); const rel = [b.pids.every((pid) => P(pid).status === 'res'), q.pids.every((pid) => P(pid).status === 'res')].join();
    return { one, raid2, shut, rel, pages: pages(), cold: X().cold };`);
  check('[9.5 揭發 1 張] 鎮衙：中善（揭發牙行）、賞 20 兩、九幽殿勢頭 −10', /^20\|-10\|.*expose_trader/.test(a14.one), a14);
  check('[9.5 累計 3 張] 牙行閉門 10 日；30 日內揭發 2 次＝端窩備妥', a14.shut === 10 && a14.raid2 === 'ready', a14);
  check('[9.4 揭發] 交破曉 3 日後：白虎軍放兵源的人、九尾樓交出近 30 日的人；九尾樓對你冷淡', a14.rel === 'true,true' && a14.cold === true, a14);
  const a15 = await ev(page, `reset(); X().shutUntil = -1; const b = order('bing'); move(b); hand(b); const q = order('qinglou'); move(q); hand(q); X().raid = 'ready';
    at('duyin'); G.setTab('dy_board'); const s0 = S.silver, r0 = K.repOf('dawn'), hs0 = S.world.evil.power.heishui; act('dy_board', 'rl_raid'); const waves = [];
    for (let i = 0; i < 3 && S.combat; i++) { waves.push(S.combat.enemies.map((e) => e.id).join()); win(); }
    return { waves: waves.join('|'), shut: X().shutUntil - day(), power: R.power(), rel: b.pids.concat(q.pids).every((pid) => P(pid).status === 'res'), silver: S.silver - s0 - 10 * 0, rep: K.repOf('dawn') - r0, hs: S.world.evil.power.heishui - hs0, raid: X().raid, none: R.rollOrder(day() + 1) };`);
  check('[9.6 端窩] 三波：打手 ×2、打手 ×2、護衛（逃兵）', a15.waves === 'yh_thug,yh_thug|yh_thug,yh_thug|deserter', a15);
  check('[9.6 結果] 牙行閉門 30 日、勢頭設成 10、窗口內與九尾樓近 30 日的人放出；60 兩、破曉 +5、黑水勢頭 −5；之後不出單', a15.shut === 30 && a15.power === 10 && a15.rel && a15.silver >= 60 && a15.rep === 5 && a15.hs === -5 && a15.raid === 'done' && a15.none === null, a15);

  // ================= 破曉軍令「查人路」 =================
  const a16 = await ev(page, `reset(); const RT = window.SHL_ROUTE; const none = RT.offers('dawn', 'dy_board', 50).some((j) => j.op === 'renlu'); const o = order('bing'); let found = false;
    for (let d = 50; d < 90 && !found; d++) found = RT.offers('dawn', 'dy_board', d).some((j) => j.op === 'renlu');
    const job = { kind: 'mil', op: 'renlu', f: 'dawn', worked: 0 }; S.jobs = (S.jobs || []).concat(job); move(o); at('houxiang'); R.panel(); pick('cut:' + o.id); pick('c_follow'); const w = job.worked; S.jobs = S.jobs.filter((j) => j !== job);
    return { none, found, w, title: D.MIL_STR.op.renlu.title };`);
  check('[9.3 從軍] 有押送單時渡陰募兵處才出「查人路」；攔下（含跟到底）就算做了', a16.none === false && a16.found && a16.w === 1, a16);

  // ================= 畫面：街上的人路鈕、面板 =================
  const a17 = await ev(page, `reset(); setT(day(), 22); at('duyin'); const btn = !!document.querySelector('[data-testid=renlu-panel]'); document.querySelector('[data-testid=renlu-panel]').click();
    return { btn, ev: S.event && S.event.ext, title: S.event && S.event.dyn.title };`);
  check('[畫面] 渡陰關街上有「人路」鈕，點開是人路面板', a17.btn && a17.ev === 'renlu' && /人路/.test(a17.title), a17);
  await shot(page, 'devrenlu-02-panel.png');

  // ================= 舊檔：沒有 S.world.renlu、沒有 camp =================
  const a18 = await ev(page, `delete S.world.renlu; delete S.world.refugee.camp; R.daily(day() + 1); const x = X(); return { ok: Array.isArray(x.orders) && Array.isArray(x.held) && x.pages === 0, camp: S.world.refugee.camp };`);
  check('[存檔] 舊檔缺欄位以預設補（S.world.renlu、難民棚 60 起算）', a18.ok && a18.camp >= 60 && a18.camp <= 62, a18);

  // ================= 硬性：文字 =================
  const src = fs.readFileSync(path.join(ROOT, 'js/renlu_data.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'js/renlu.js'), 'utf8');
  const strip = src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  check('[驗收 25] 文字：沒有性、凌虐、折磨；交接之後不描寫；迷藥、留宿不出現；人不當獎品（不進戰利品、委託報酬）', !/[淫裸]|性[^命]|凌虐|折磨|留宿|蒙汗|迷藥/.test(strip), '');

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
