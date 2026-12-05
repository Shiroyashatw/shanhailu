/* 《山海錄》DEV-FEEL 回饋與警示 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devfeel.js [--shots]
 *   --shots  另存截圖（1280×720）到 docs/evidence/shots-devfeel-1130/（可用環境變數 SHOTS_DIR 覆寫）：fx=0 與有演出兩種模式各一張
 * 依據：docs/specs/SPEC-TIME.md 6.7（DEV-FEEL 的規則與文字）
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devfeel-1130');
const WANT_SHOTS = process.argv.includes('--shots'); // DEV-FIX-PLAY：不帶就不覆寫版控裡的截圖（照 e2e-worldmap.js）
const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
const PRE = 'const G = window.SHL, S = G.state, K = G._k, D = window.SHL_DATA, F = window.SHL_FEEL;'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  + 'const set = (o) => { Object.assign(S, o); K.commit(); };'
  + 'const safe = () => set({ food: 80, fat: 10, cold: 0, hp: G.maxHp() });'
  + 'const st = () => { const a = document.querySelector("[data-testid=feel-ask]"); return { t: S.t, food: S.food, hp: S.hp, bread: G.countItem("bread"), ask: !!a, text: a ? a.querySelector("[data-testid=feel-ask-text]").textContent : "", btns: a ? Array.from(a.querySelectorAll("button")).map((b) => b.textContent) : [] }; };'
  + 'const banners = () => Array.from(document.querySelectorAll("[data-testid=feel-banner]")).map((b) => b.textContent);';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

async function fresh(page, base, fx) {
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0' + (fx ? '' : '&fx=0'));
  await page.waitForSelector('[data-testid=town]');
}

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  if (WANT_SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const shot = (n) => (WANT_SHOTS ? page.screenshot({ path: path.join(SHOTS, n) }) : null);
  await fresh(page, base, false);

  // ================= 1. 分級警示：日誌一行、右欄條與牌、危險級暈影 =================
  const w1 = await ev(page, `
    const out = {};
    const look = (k) => ({ log: lastLog(), bar: document.querySelector('[data-testid=' + k + ']').className, vig: document.documentElement.classList.contains('feel-danger') });
    set({ food: 25 }); out.f1 = look('food');
    set({ food: 15 }); out.f2 = look('food'); out.chip = Array.from(document.querySelectorAll('[data-testid=statuses] .stc')).filter((x) => x.textContent === '餓').map((x) => x.className).join();
    const n = S.log.length; set({ food: 12 }); out.again = S.log.length - n;
    set({ food: 60 }); set({ food: 25 }); out.f1b = lastLog();
    safe(); set({ fat: 85 }); out.t1 = look('fat'); set({ fat: 100 }); out.t2 = look('fat');
    safe(); set({ cold: 65 }); out.c1 = look('cold'); set({ cold: 92 }); out.c2 = look('cold');
    safe(); set({ hp: Math.floor(G.maxHp() * 0.25) }); out.h1 = look('hp'); set({ hp: Math.floor(G.maxHp() * 0.1) }); out.h2 = look('hp');
    safe(); out.safe = look('food');
    return out;`);
  check('[警示 1] 飽食 <30「留意」：日誌一行白話（會怎樣＋行囊裡有乾餅），條標 fl1，沒有暈影', /你有點餓了/.test(w1.f1.log) && /行囊裡有乾餅/.test(w1.f1.log) && /\bfl1\b/.test(w1.f1.bar) && !w1.f1.vig, w1.f1);
  check('[警示 1] 飽食 <20「危險」：日誌寫會開始傷身，條標 fl2，「餓」牌標 fl2，全畫面暈影', /餓得發慌/.test(w1.f2.log) && /掉 3 點生命/.test(w1.f2.log) && /\bfl2\b/.test(w1.f2.bar) && /fl2/.test(w1.chip) && w1.f2.vig, w1);
  check('[警示 1] 同一級不重寫；回到安全再跨才再寫', w1.again === 0 && /你有點餓了/.test(w1.f1b), { again: w1.again, f1b: w1.f1b });
  check('[警示 1] 疲累 ≥80 留意、=100 危險（每小時掉 2 點生命）', /你累了/.test(w1.t1.log) && /fl1/.test(w1.t1.bar) && /累到極限/.test(w1.t2.log) && /fl2/.test(w1.t2.bar) && w1.t2.vig, [w1.t1, w1.t2]);
  check('[警示 1] 寒意 ≥60 留意、≥90 危險', /冷得發抖/.test(w1.c1.log) && /fl1/.test(w1.c1.bar) && /凍得手腳發僵/.test(w1.c2.log) && /fl2/.test(w1.c2.bar) && w1.c2.vig, [w1.c1, w1.c2]);
  check('[警示 1] 生命 ≤三成留意、≤一成五危險', /傷得不輕/.test(w1.h1.log) && /fl1/.test(w1.h1.bar) && !w1.h1.vig && /命懸一線/.test(w1.h2.log) && /fl2/.test(w1.h2.bar) && w1.h2.vig, [w1.h1, w1.h2]);
  check('[警示 1] 回到安全：條上沒有警示級、暈影消失', !/fl[12]/.test(w1.safe.bar) && !w1.safe.vig, w1.safe);
  const w2 = await ev(page, `
    safe(); set({ food: 31 }); G._debug.passTime(1); K.commit(); const nat = lastLog();
    S.pack = S.pack.map((x) => (x && x.k === 'bread' ? null : x)); safe(); set({ food: 25 }); const none = lastLog();
    G._debug.addItem({ k: 'bread', n: 2 }); safe(); return { nat, none };`);
  check('[警示 1] 真的過時間跨過門檻也寫（31 → 過 1 小時）', /你有點餓了/.test(w2.nat), w2.nat);
  check('[警示 1] 行囊裡沒有吃的：改寫去哪弄吃的', /沒有吃的/.test(w2.none) && /客棧/.test(w2.none), w2.none);

  // UI-D：鎮上的「探查」收進城況小圖示（city-toggle）展開的那一格，看不到就先展開
  const explore = async () => { if (!(await page.$('[data-a=explore]'))) await page.click('[data-testid=city-toggle]'); await page.click('[data-a=explore]'); };
  // ================= 2. 會出事的行動先攔 =================
  await ev(page, `safe(); set({ food: 2 });`);
  const g0 = await ev(page, 'return st();');
  await explore();
  const g1 = await ev(page, 'return st();');
  check('[攔截 2] 飽食 2 按「探查」：先出確認，寫明「走完這一趟你會斷糧」與生命的變化，時間沒走', g1.ask && /走完這一趟你會斷糧/.test(g1.text) && /生命 \d+ → \d+/.test(g1.text) && g1.t === g0.t && g1.food === 2, g1);
  check('[攔截 2] 三個選項：先吃乾餅再走、照走、算了', g1.btns.join('|') === '先吃乾餅再走|照走|算了', g1.btns);
  await page.click('[data-testid=feel-no]');
  const g2 = await ev(page, 'return st();');
  check('[攔截 2] 「算了」：關掉確認，什麼都沒發生', !g2.ask && g2.t === g0.t && g2.food === 2 && g2.bread === g0.bread, g2);
  await explore();
  await page.click('[data-testid=feel-go]');
  const g3 = await ev(page, 'const r = st(); return r;');
  check('[攔截 2] 「照走」：同一趟不再問，時間照走、飽食見底、扣到生命', !g3.ask && g3.t > g0.t && g3.food === 0 && g3.hp < g0.hp, g3);
  await ev(page, `G.setOverlay(null); S.overlay = null; S.scene = 'town'; K.enterNode('huiyao'); safe(); set({ food: 2 });`);
  const g4a = await ev(page, 'return st();');
  await explore();
  await page.click('[data-testid=feel-eat]');
  const g4 = await ev(page, 'return st();');
  check('[攔截 2] 「先吃再走」：吃掉一個乾餅（飽食 +20）再走', !g4.ask && g4.bread === g4a.bread - 1 && g4.t > g4a.t && g4.food > 2, { before: g4a, after: g4 });
  await ev(page, `G.setOverlay(null); S.overlay = null; K.enterNode('huiyao'); safe(); set({ food: 0, hp: 1 });`);
  await explore();
  const g5 = await ev(page, 'return st();');
  check('[攔截 2] 會死：寫「走完這一趟你會撐不住：約 N 小時後餓死荒野」', g5.ask && /撐不住/.test(g5.text) && /餓死荒野/.test(g5.text), g5);
  await page.click('[data-testid=feel-no]');
  await ev(page, `safe();`);
  const g6t = await ev(page, 'return S.t;');
  await explore();
  const g6 = await ev(page, 'return st();');
  check('[攔截 2] 數值安全時不問，照常探查', !g6.ask && g6.t > g6t, g6);
  const g7 = await ev(page, `G.setOverlay(null); S.overlay = null; K.enterNode('huiyao'); safe(); set({ food: 2 }); const t0 = S.t; G.explore(); const r = st(); r.t0 = t0; return r;`);
  check('[攔截 2] 直接呼叫遊戲函式（測試、模擬）不經過確認', !g7.ask && g7.t > g7.t0, g7);
  await ev(page, `G.setOverlay(null); S.overlay = null; K.enterNode('huiyao'); safe(); G.setOverlay('menu');`);
  const m0 = await page.textContent('[data-testid=feel-guard]');
  await page.click('[data-testid=feel-guard]');
  const m1 = await ev(page, `return { txt: document.querySelector('[data-testid=feel-guard]').textContent, on: !!S.meta.noGuard };`);
  await ev(page, `G.setOverlay(null); set({ food: 2 });`);
  const g8t = await ev(page, 'return S.t;');
  await explore();
  const g8 = await ev(page, 'return st();');
  check('[攔截 2] 選單開關「危險行動不再提醒」存在 S.meta.noGuard；關掉後不問', /開/.test(m0) && /不再提醒/.test(m1.txt) && m1.on && !g8.ask && g8.t > g8t, { m0, m1, g8 });
  await ev(page, `S.meta.noGuard = false; G.setOverlay(null); S.overlay = null; K.enterNode('huiyao'); safe();`);

  // ================= 3. 死因說得清楚 =================
  const d = await ev(page, `
    G.setOverlay(null); S.overlay = null; K.enterNode('huiyao'); S.pack = S.pack.map((x) => (x && x.k === 'bread' ? null : x));
    set({ food: 30 }); G._debug.passTime(3); K.commit(); set({ hp: 3 }); G._debug.passTime(10); K.commit();
    return { dead: !!S.dead, cause: S.dead && S.dead.cause, why: (document.querySelector('[data-testid=epitaph-why]') || {}).textContent || '' };`);
  check('[死因 3] 餓死：墓誌銘除了死因，再列死前的警示與「最後一次吃東西是 N 小時前」', d.dead && d.cause === '餓死荒野' && /最後一次吃東西是 \d+ 小時前/.test(d.why) && /餓得發慌|有點餓了|命懸一線|傷得不輕/.test(d.why), d);
  await shot('devfeel-death-fx0.png');

  // ================= 4. 好事也要有感覺：共用橫幅 =================
  await fresh(page, base, false);
  const b1 = await ev(page, `
    const q = S.quests.find((x) => x.id === 'b_wolf'); q.prog = q.need - 1; K.questProgress('kill', 'wolf'); K.commit();
    const card = document.querySelector('[data-feel-ready]');
    return { b: banners(), card: card ? card.textContent : '', cls: card ? card.className : '' };`);
  check('[橫幅 4] 委託條件達成：橫幅寫「委託達成：回灰窯鎮・鎮衙交付」', b1.b.some((x) => /^委託達成：回灰窯鎮・鎮衙交付$/.test(x)), b1.b);
  check('[橫幅 4] 右欄委託面板：已達成的那一張標出來，寫明回哪裡交', /feel-ready/.test(b1.cls) && /回灰窯鎮・鎮衙交付/.test(b1.card), b1);
  await ev(page, `G.setTab('hy_board'); window.SHL_BP.go('quest');`); // UI-D：鎮衙沒掌櫃、還有說話／行會／地方／官府，先出小面板，照點委託榜那張卡
  await page.click('[data-testid=bounty-b_wolf]');
  const b2 = await ev(page, 'return banners();');
  check('[橫幅 4] 交付委託（quest.claimed）：橫幅寫交付與得銀', b2.some((x) => /^交付委託「灰髯狼」，得銀 \d+ 兩$/.test(x)), b2);
  const b3 = await ev(page, `G.setTab(null); S.prof.cai.lv = 9; S.prof.cai.xp = 0; K.gainProf('cai', 50); K.commit(); return { b: banners(), lv: G.profLv('cai') };`);
  check('[橫幅 4] 熟練度到整十：橫幅「採藥熟練度到了 10」', b3.b.some((x) => x === '採藥熟練度到了 10'), b3);
  const b4 = await ev(page, `const e = G._debug.newEq('blade_short'); e.eq.rarity = 'rare'; G._debug.addItem(e); K.commit(); const it = S.pack.find((x) => x === e); return { b: banners(), name: G.itemName(e) };`);
  check('[橫幅 4] 拿到稀有以上的東西：橫幅「得到稀有：…」', b4.b.some((x) => x === '得到稀有：' + b4.name), b4);
  const b5 = await ev(page, `const n = banners().length; const e = G._debug.newEq('blade_short'); G._debug.addItem(e); K.commit(); return banners().length - n;`);
  check('[橫幅 4] 凡品不出橫幅', b5 === 0, b5);
  const b6 = await ev(page, `G.Time.emit('route.join', { f: 'yaobang', rank: 0 }); G.Time.emit('route.rank', { f: 'yaobang', rank: 1 }); return banners();`);
  check('[橫幅 4] 入會（route.join）與升階（route.rank）各出一條', b6.some((x) => /^入會：窯幫・/.test(x)) && b6.some((x) => /^升階：窯幫・/.test(x)), b6);
  const anim0 = await page.evaluate(() => getComputedStyle(document.querySelector('[data-testid=feel-banner]')).animationName);
  check('[演出] fx=0：橫幅沒有動畫，文字照出', anim0 === 'none', anim0);
  await shot('devfeel-banner-fx0.png');

  // ================= 截圖：危險狀態（fx=0 與有演出） =================
  await ev(page, `G.setTab(null); set({ food: 3, hp: Math.floor(G.maxHp() * 0.12), cold: 0 });`);
  await explore();
  const s0 = await ev(page, 'return st();');
  await shot('devfeel-danger-fx0.png');
  check('[截圖] fx=0：危險狀態＋確認框（截圖 devfeel-danger-fx0.png）', s0.ask, s0);
  await fresh(page, base, true);
  const fx1 = await ev(page, `const q = S.quests.find((x) => x.id === 'b_wolf'); q.prog = q.need - 1; K.questProgress('kill', 'wolf'); set({ food: 8, hp: Math.floor(G.maxHp() * 0.12) });
    return { anim: getComputedStyle(document.querySelector('[data-testid=feel-banner]')).animationName, bar: getComputedStyle(document.querySelector('[data-testid=food] .bar')).animationName, fx: document.documentElement.classList.contains('feel-fx') };`);
  check('[演出] 有演出：橫幅、危險條都有動畫', fx1.anim === 'flbanner' && fx1.bar === 'flpulse' && fx1.fx, fx1);
  await page.waitForTimeout(400);
  await shot('devfeel-danger-fx1.png');

  check('沒有頁面錯誤', errs.length === 0, errs.slice(0, 3));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
