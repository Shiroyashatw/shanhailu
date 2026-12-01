delete require.cache[require.resolve('./h.js')]; const H = require('./h.js'); const path = require('path');
await H.boot(page, G.base, 20261202);
const S9 = { item: 'S9', env: await H.env(page), note: '通緝中進城→城門盤查卡→束手就擒→判決書（待決）。捷徑：開局後用 page.evaluate 呼叫遊戲自己的統一入口 SHL_LAW.act("kill_innocent", {seen:true, detected:true, victim:["innocent"], loc:"huiyao"}) 兩次（＝兩件被看見且報官的殺良：善惡、通緝值、罪名都由規則算出；通緝值 80、重罪），再把 S.wanted.wang.tier 直接設成 4（死罪檔；照規則每 12 小時升一檔，36 小時後本來就會到，這裡跳過等待）。之後全用滑鼠：鎮上「離開・地圖」→「進入此地」→盤查卡→「束手就擒」。' };
S9.setup = await page.evaluate(() => { const L = SHL_LAW, S = SHL.state; for (let i = 0; i < 2; i++) L.act('kill_innocent', { seen: true, detected: true, victim: ['innocent'], loc: 'huiyao' }); const w = S.wanted.wang; w.tier = 4; w.tierT = S.t; SHL._k.commit(); return { wanted: JSON.parse(JSON.stringify(S.wanted)), karma: [S.karma.k, S.karma.tier] }; });
await page.waitForTimeout(600);
await H.clickSel(page, '[data-testid=btn-leave]'); await H.mapIdle(page); await page.waitForTimeout(400);
await H.clickSel(page, '[data-testid=btn-enter]'); await page.mouse.move(1270, 715); await page.waitForTimeout(1500);
S9.gateCard = await page.evaluate(() => { const e = document.querySelector('[data-testid=event]'), r = e.getBoundingClientRect(); return { title: (SHL.state.event.dyn || {}).title, text: e.innerText.split('\n'), options: Array.from(document.querySelectorAll('[data-testid^=ev-]')).map((b) => b.textContent.replace(/\s+/g, ' ').trim()), rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], lawstrip: document.querySelector('[data-testid=lawstrip]').innerText.replace(/\s+/g, ' ') }; });
S9.gateCard.file = await H.shot(page, 'S9_gate_check.png');
await H.clickSel(page, '[data-testid=ev-g_submit]'); await page.mouse.move(1270, 715); await page.waitForTimeout(1500);
S9.verdict = await page.evaluate(() => { const j = document.querySelector('[data-testid=verdict-j]'), e = document.querySelector('[data-testid=law-scene]'); return { hasJFormula: !!j, jLineText: j ? j.textContent : null, jLineFontPx: j ? getComputedStyle(j).fontSize : null, title: document.querySelector('[data-testid=verdict-title]').textContent, when: document.querySelector('[data-testid=verdict-when]').textContent, fullText: e.innerText.split('\n'), buttons: Array.from(document.querySelectorAll('.lawbtns button')).map((b) => b.textContent.replace(/\s+/g, ' ').trim() + (b.disabled ? '（不能按）' : '')), case: (() => { const C = SHL.state.case; return { verdict: C.verdict, J: C.J, Jparts: C.Jparts, pendHours: (C.pendEnd - SHL.state.t) / 60, charges: C.charges, nKill: C.nKill, karmaTier: C.karmaTier }; })() }; });
S9.verdict.file = await H.shot(page, 'S9_verdict.png');
H.json('S9.json', S9);
// ---------- S10 ----------
const S10 = { item: 'S10', env: S9.env, note: '接 S9 同一局（死刑、待決 120 小時＝5 天；main 的王法待決期只有兩種：死刑 120 小時、押前線 48 小時，沒有剛好 3 天的，所以拍到行刑為止，並另外列出前 72 小時的統計）。只用滑鼠按「等到下一件事」，每按一次截一張（JPEG）。停下的原因由這次新增的日誌行與時刻判斷。飽食／生命的最低值用唯讀的 SHL_TIME.on("time.hour") 每個遊戲小時取樣（不改任何值），另外也記每次按完當下的值。', presses: [] };
await page.evaluate(() => { const M = window.__jail = { samples: [] }; const S = SHL.state; const rec = () => M.samples.push([SHL.state.t, Math.round(SHL.state.food * 10) / 10, SHL.state.hp, Math.round(SHL.state.fat * 10) / 10]); rec(); SHL_TIME.on('time.hour', rec); });
const state = () => page.evaluate(() => { const S = SHL.state, C = S.case; return { t: S.t, clock: document.querySelector('[data-testid=clock]').textContent.replace(/\s+/g, ' ').trim(), food: Math.round(S.food * 10) / 10, hp: S.hp, maxHp: SHL.maxHp ? SHL.maxHp() : null, fat: Math.round(S.fat * 10) / 10, scene: S.scene, dead: !!S.dead, hasCase: !!C, left: C ? Math.round((C.pendEnd - S.t) / 60 * 10) / 10 : null, countdown: (document.querySelector('[data-testid=countdown]') || {}).textContent || null, logN: S.log.length, logTail: S.log.slice(-12).map((l) => l.text), canWaitNext: !!document.querySelector('[data-testid=law-waitNext]') }; });
let prev = await state(); S10.start = prev; const t0 = prev.t;
for (let i = 1; i <= 60; i++) {
  if (!prev.canWaitNext) break;
  await H.clickSel(page, '[data-testid=law-waitNext]'); await page.mouse.move(1270, 715); await page.waitForTimeout(700);
  const s = await state(); const added = s.logTail.filter((l, k) => !prev.logTail.includes(l) || k >= s.logTail.length - Math.max(0, s.logN - prev.logN)).slice(-Math.max(0, Math.min(12, s.logN - prev.logN)));
  const hrs = (s.t - prev.t) / 60, mod = ((s.t % 1440) + 1440) % 1440;
  let why = []; if (added.some((l) => /牢飯|飯/.test(l))) why.push('送牢飯'); if (added.some((l) => /探|來看|沒有人來|無人/.test(l))) why.push('探監時刻'); if (added.some((l) => /還有 \d+ 小時/.test(l))) why.push('倒數通知'); if (mod === 20 * 60) why.push('20:00 入夜（可以試逃獄）'); if (!s.hasCase || s.scene !== 'law' || s.dead) why.push('待決期滿・執行判決'); if (hrs >= 24 && !why.length) why.push('滿 24 小時上限'); if (!why.length) why.push('（看新增日誌）');
  const file = 'S10_wait_' + String(i).padStart(2, '0') + '.jpg'; await page.screenshot({ path: path.join(H.OUT, file), type: 'jpeg', quality: 72 });
  S10.presses.push({ n: i, file, clockAfter: s.clock, hoursPassed: hrs, hoursSinceArrest: (s.t - t0) / 60, hoursLeft: s.left, stoppedBecause: why, newLogLines: added, food: s.food, hp: s.hp, fat: s.fat, scene: s.scene, dead: s.dead });
  prev = s; if (!s.hasCase || s.scene !== 'law' || s.dead) break;
}
const samples = await page.evaluate(() => window.__jail.samples);
const stat = (arr) => ({ hourlySamples: arr.length, foodMin: Math.min.apply(null, arr.map((q) => q[1])), foodMinAtHour: (arr.reduce((a, b) => (b[1] < a[1] ? b : a))[0] - t0) / 60, foodMax: Math.max.apply(null, arr.map((q) => q[1])), hpMin: Math.min.apply(null, arr.map((q) => q[2])), hpStart: arr[0][2], lostHp: Math.min.apply(null, arr.map((q) => q[2])) < arr[0][2] });
const inJail = samples.filter((q) => q[0] <= t0 + 120 * 60 - 1);
S10.summary = { verdict: S9.verdict.case.verdict, pendHours: S9.verdict.case.pendHours, pressesToVerdictExecution: S10.presses.length, pressesWithinFirst72h: S10.presses.filter((p) => p.hoursSinceArrest <= 72).length, whole: stat(inJail), first72h: stat(samples.filter((q) => q[0] <= t0 + 72 * 60)), stopReasonsCount: S10.presses.reduce((o, p) => { p.stoppedBecause.forEach((w) => { o[w] = (o[w] || 0) + 1; }); return o; }, {}), end: { scene: prev.scene, dead: prev.dead, lastLog: prev.logTail.slice(-4) } };
S10.hourly = samples.map((q) => ({ hour: (q[0] - t0) / 60, food: q[1], hp: q[2], fat: q[3] }));
await page.waitForTimeout(1500); await H.shot(page, 'S10_end.png');
H.json('S10.json', S10);
return { gate: S9.gateCard.text, verdict: S9.verdict.fullText, hasJ: S9.verdict.hasJFormula, sum: S10.summary, presses: S10.presses.map((p) => [p.n, p.clockAfter, p.hoursPassed, p.hoursLeft, p.stoppedBecause.join('+'), p.food, p.hp, p.newLogLines.join(' / ')].join(' | ')) };
