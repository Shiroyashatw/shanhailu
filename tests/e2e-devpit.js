/* 《山海錄》DEV-ARENA-b 鬥坑（死鬥）— 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devpit.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devarena-pit/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-ARENA.md 第 11 節驗收第 9–15 條，以及 6.3–6.6、第 7 節觀戰與收屍、SPEC-CHILD（scanList）。
 * 「進鬥坑」集中在 enterPit()（公開入口 SHL_PIT.open()）；暫時入口（後巷 hx_pit 與地圖 GD-39）只在「暫時的入口」一段測，合併骰坊後換掉那一段。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devarena-pit');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function shot(page, name) {
  await page.waitForTimeout(120);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, PIT = window.SHL_PIT, N = window.SHL_NPC, TM = window.SHL_TIME, F = window.SHL_FAME; let S = G.state;'
  + 'const x = () => PIT.X();'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; K.enterNode(loc); };'
  + 'const setDay = (d, m) => { S.t = (d - 1) * 1440 + m; };'                       // 第 d 日的 m 分
  + 'const night = (d) => setDay(d, 21 * 60);'
  + 'const heal = () => { S.hp = G.maxHp(); S.food = 90; S.fat = 0; S.cold = 0; S.dead = false; };'
  + 'const enterPit = () => { at("houxiang"); return PIT.open(); };'               // 進鬥坑：只走公開入口（合併骰坊後也一樣）
  + 'const winFight = () => { S.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); G.lootDone(); };'
  + 'G._debug.calmWx(true); G._debug.forceWeather("clear");';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const watch = (pg) => { pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', (e) => errs.push(String(e))); };
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(page);
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForSelector('[data-testid=town]');

  // ================= 沒進過鬥坑：不建 S.pit =================
  const a0 = await ev(page, `night(6); at('houxiang'); K.commit(); return { pit: S.pit === undefined, seat: !!D.SEATS.seat_hx_pit, deed: D.LAW.DEEDS.pit_kill.base, indoor: D.NODES.houxiang.indoor };`);
  check('[載入] 沒走進鬥坑的局不建 S.pit；坑主職位、行為「鬥殺」（中惡 4）、後巷 indoor（outdoorWx 回 false）都在', a0.pit && a0.seat && a0.deed === 4 && a0.indoor, a0);

  // ================= 進門的條件（open 自己判斷並寫理由） =================
  const a1 = await ev(page, `const o = {};
    setDay(6, 12 * 60); at('houxiang'); o.day = PIT.open(); o.dayLog = lastLog(); o.dayPit = S.pit === undefined;
    at('duyin'); night(6); o.far = PIT.open(); o.farLog = lastLog();
    S.hostility = { black: 5 }; o.hostile = enterPit(); o.hLog = lastLog(); S.hostility = {};
    o.ok = enterPit(); o.ov = S.overlay;
    return o;`);
  check('[進門] 白天「要等天黑才開」、不在後巷「在骰坊樓下」、壞了黑水規矩擋在樓梯口；夜裡在後巷打開鬥坑畫面', !a1.day && /天黑/.test(a1.dayLog) && a1.dayPit && !a1.far && /樓下/.test(a1.farLog) && !a1.hostile && /規矩/.test(a1.hLog) && a1.ok && a1.ov === 'pit', a1);

  // ================= 暫時的入口（合併骰坊後換成骰坊面板的「下樓・鬥坑」） =================
  const t1 = await ev(page, `const o = {};
    delete S.known.houxiang; S.dest = null; at('duyin'); G.selectDest('GD-39'); o.unknownDest = S.dest; o.unknownKnown = G.known('houxiang');
    S.known.houxiang = true; night(6); at('houxiang'); S.scene = 'map'; G.selectDest('GD-39'); o.loc = S.loc; o.scene = S.scene; o.ov = S.overlay;
    return o;`);
  check('[9] 不知道後巷的人點 GD-39 不會出發（地點未開）；知道後巷的人點了會前往後巷並打開鬥坑', t1.unknownDest === null && !t1.unknownKnown && t1.loc === 'houxiang' && t1.scene === 'wild' && t1.ov === 'pit', t1);
  await ev(page, `at('houxiang'); K.emit(); return 1;`);
  await page.click('[data-testid=bld-hx_pit]');
  const t2 = await ev(page, `return { ov: S.overlay, dom: !!document.querySelector('[data-testid=overlay-pit]') };`);
  check('[暫時入口] 後巷的「鬥坑」建築點進去＝打開鬥坑畫面', t2.ov === 'pit' && t2.dom, t2);

  // ================= 10. 生死狀：按兩次、中間 1.5 秒 =================
  const b0 = await ev(page, `return { oath: x().oath, text: (document.querySelector('[data-testid=pit-oath-text]') || {}).textContent || '', roster: x().roster.length };`);
  check('[10] 第一次進來先出生死狀（三行紅字＋善惡 −4 的灰字）；名冊 10 人', b0.oath === null && /打到一方死/.test(b0.text) && /不能撤退/.test(b0.text) && /存檔會刪除/.test(b0.text) && /善惡 −4/.test(b0.text) && b0.roster === 10, b0);
  await shot(page, 'devarena-01-oath.png');
  await page.click('[data-testid=pit-oath]');
  await page.click('[data-testid=pit-oath-confirm]');
  const b1 = await ev(page, `return { oath: x().oath, red: !!document.querySelector('[data-testid=pit-oath-confirm]') };`);
  await shot(page, 'devarena-02-oath-confirm.png');
  await page.waitForTimeout(1600);
  await page.click('[data-testid=pit-oath-confirm]');
  const b2 = await ev(page, `return { oath: x().oath, rank: x().rank.slice(-1)[0], offers: document.querySelectorAll('[data-testid^=pit-offer-]').length };`);
  check('[10] 「按手印」按一次不成立、1.5 秒內再按無效；之後再按才成立（排進名冊最後一名）', b1.oath === null && b1.red && b2.oath !== null && b2.rank === 0 && b2.offers === 3, { b1, b2 });

  // ================= 6.3 三個對手 =================
  const c0 = await ev(page, `const L = PIT.offer(); return L.map((o) => [o.kind, o.s]);`);
  check('[6.3] 第一次下場：強度 1 的鬥士、強度 2 的鬥士、灰髯狼', JSON.stringify(c0) === JSON.stringify([['man', 1], ['man', 2], ['beast', 1]]), c0);
  await shot(page, 'devarena-03-offers.png');

  // ================= 下場確認：按兩次 =================
  const pid0 = await ev(page, `const o = PIT.offer()[0], r = PIT.entry(o.pid); r.eq.sign = { ws: 'junxie', by: 10, an: '解淑' }; r.eq.r = 'white'; heal(); S.hp = Math.floor(G.maxHp() * 0.6); K.emit(); return o.pid;`);
  await page.click('[data-testid=pit-offer-0]');
  const c1 = await ev(page, `const el = document.querySelector('[data-testid=pit-confirm]'); return { t: el ? el.textContent : '', odds: (document.querySelector('[data-testid=pit-odds]') || {}).textContent || '' };`);
  check('[10] 開打前的確認畫面：對手名字、強度、兵器作者；你的生命與「帶著傷」；莊家賠率；「死了就是死了」', /強度 1/.test(c1.t) && /解淑/.test(c1.t) && /帶著傷/.test(c1.t) && /死了就是死了/.test(c1.t) && /押 10 兩、贏了拿回 [\d.]+ 兩/.test(c1.odds), c1);
  await ev(page, `heal(); K.emit(); return 1;`);
  await page.click('[data-testid=pit-go]');
  await page.click('[data-testid=pit-go-confirm]');
  const c2 = await ev(page, `return { combat: !!S.combat };`);
  await page.waitForTimeout(1600);
  await page.click('[data-testid=pit-go-confirm]');
  const c3 = await ev(page, `const c = S.combat; return c ? { ext: c.ctx.ext, noRetreat: c.ctx.noRetreat, name: c.enemies[0].name, want: PIT.nameOf(${pid0}), fog: c.fogFirst || null, dis: document.querySelector('[data-testid=act-retreat]').disabled } : null;`);
  check('[10] 「下場」同樣要按兩次、間隔 1.5 秒才開打；對手是那位鬥士（名字是他的）', !c2.combat && c3 && c3.ext === 'pit' && c3.name === c3.want, { c2, c3 });
  check('[11] 死鬥裡撤退鈕是灰的（ctx.noRetreat）', c3 && c3.noRetreat === true && c3.dis === true, c3);
  await shot(page, 'devarena-04-fight-noretreat.png');

  // ================= 12. 打死鬥士 =================
  const d0 = await ev(page, `const o = {}; const k0 = S.karma.k, w0 = JSON.stringify(S.wanted), wu0 = F ? F.get('wu') : 0, sv0 = S.silver, g0 = S.world.np.graves.length;
    winFight();
    o.dk = Math.round((S.karma.k - k0) * 100) / 100; o.seen = S.karma.log.slice(-1)[0]; o.wanted = JSON.stringify(S.wanted) === w0; o.wu = Math.round(((F ? F.get('wu') : 0) - wu0) * 100) / 100;
    o.jiang = F ? F.get('jiang') : 0; o.fee = S.silver - sv0; o.grave = S.world.np.graves.length === g0;
    const p = S.world.people[${pid0}]; o.status = p && p.status; const ch = S.world.chron.filter((c) => c.pid === ${pid0}).slice(-1)[0]; o.cause = ch && ch.cause; o.causeTxt = D.NPC_STR.cause[o.cause];
    const it = S.pack.find((q) => q && q.k === 'eq' && q.eq.sign && q.eq.sign.an === '解淑'); o.eq = !!it; o.author = it && F ? F.author(it.eq).line : '';
    o.loc = S.loc; o.ov = S.overlay; o.inRoster = !!PIT.entry(${pid0}); o.rank = x().rank.indexOf(0); o.me = x().me; o.bodies = x().bodies.list.slice();
    return o;`);
  check('[12] 打死鬥士：善惡 −4（有人看見）、通緝不變；武名只加 6.6 的 0.5×強度（匠名不動）；出場費 12 兩', d0.dk === -4 && d0.seen && d0.seen.id === 'pit_kill' && d0.seen.seen === true && d0.wanted && d0.wu === 0.5 && d0.jiang === 0 && d0.fee === 12, d0);
  check('[12] 那位鬥士在世間誌寫「死在鬥坑」、不長窯外墳場的墳；拿到他的兵器，提示卡有作者名', d0.status === 'dead' && d0.causeTxt === '死在鬥坑' && d0.grave && d0.eq && /解淑/.test(d0.author), d0);
  check('[6.6] 打完回到鬥坑畫面；名冊少了他、你的勝場與連勝 +1；收屍名單有他', d0.loc === 'houxiang' && d0.ov === 'pit' && !d0.inRoster && d0.me.w === 1 && d0.me.k === 1 && d0.me.streak === 1 && d0.bodies.includes(pid0), d0);

  // ================= 13. 每晚只能下場一次 =================
  const e0 = await ev(page, `const r = PIT.fight(0); return { r, log: lastLog(), combat: !!S.combat };`);
  check('[13] 同一晚再按「下場」顯示「今晚打過了」', e0.r === false && /今晚打過了/.test(e0.log) && !e0.combat, e0);

  // ================= 第 7 節：收屍、觀戰 =================
  const f2 = await ev(page, `const d = PIT.night(); const t0 = S.t; const r = PIT.watch(); const h = x().hist.filter((q) => q[0] === d && q[1] === 'n' + d);
    return { r, h: h.length, seen: Object.keys(x().seen).length, mins: S.t - t0, clock: G.fmtClock(S.t), log: lastLog(3) };`);
  check('[7] 觀戰：等到 22:00 的夜場、看半小時；記下那位鬥士的路數（之後跟他打時開場提示）', f2.r && f2.h === 1 && f2.seen >= 1 && f2.clock === '22:30' && /路數/.test(f2.log), f2);
  await ev(page, `K.emit(); return 1;`);
  await page.click('[data-testid=pit-bury]');
  const f1 = await ev(page, `const l = S.karma.log.slice(-1)[0]; return { id: l.id, dk: l.dk, log: lastLog(2), left: x().bodies.list.length };`);
  check('[7] 收屍：中善 bury_corpse、坑主給 2 兩、一小時', f1.id === 'bury_corpse' && f1.dk > 0 && /2 兩/.test(f1.log) && f1.left === 0, f1);

  // ================= 14. 夜場、大場、鬥王夜 =================
  const g0 = await ev(page, `const o = {}; heal(); at('houxiang');
    setDay(7, 21 * 60 + 50); x().upto = S.t; G._debug.passTime(0.25); K.commit();
    o.night = x().hist.filter((q) => q[1] === 'n7').length; o.nlog = S.log.slice(-6).map((l) => l.text).some((t) => /鬥坑夜場/.test(t));
    setDay(10, 22 * 60 + 50); x().upto = S.t; PIT.process(); S.t += 30; PIT.process();
    o.big = x().hist.filter((q) => /^b10-/.test(q[1])).length;
    setDay(11, 23 * 60 + 30); x().upto = S.t - 60; PIT.process(); o.notBig = x().hist.filter((q) => /^b11-/.test(q[1])).length;
    // 鬥王夜：冬第 25 日（第 115 日）
    const k0 = x().king; setDay(115, 22 * 60 + 50); x().upto = S.t; PIT.process(); S.t += 30; PIT.process();
    o.king = x().king; o.kingLog = S.log.slice(-8).map((l) => l.text).find((t) => /坑王/.test(t)) || ''; o.fin = x().hist.filter((q) => /^f115-/.test(q[1])).length; o.k0 = k0;
    return o;`);
  check('[14] 夜場 22:00 自動打完、日誌一行', g0.night === 1 && g0.nlog, g0);
  check('[14] 大場在第 10、20、30 日（三場：人對人、獸、大獸）；第 11 日不排', g0.big === 3 && g0.notBig === 0, g0);
  check('[14] 冬第 25 日鬥王夜（前四名兩輪死鬥）產生坑王', g0.fin === 3 && typeof g0.king === 'number' && g0.king > 0 && /坑王/.test(g0.kingLog), g0);

  // ================= 鬥王夜：你在前四 =================
  const h0 = await ev(page, `const o = {}; heal(); at('houxiang');
    const X = x(); setDay(235, 21 * 60); X.upto = S.t - 90; PIT.process(); o.size = X.roster.length;
    X.rank = [0].concat(X.rank.filter((q) => q !== 0)); X.fin = null; X.fought = null; S.overlay = 'pit';
    const L = PIT.offer(); o.semi = L.map((q) => q.kind).join(); PIT.fight(0); o.c1 = !!S.combat; winFight();
    const L2 = PIT.offer(); o.final = L2.map((q) => q.kind).join(); heal(); PIT.fight(0); o.c2 = !!S.combat; winFight();
    o.king = X.king; o.title = X.me.title; o.log = S.log.slice(-6).map((l) => l.text).join('｜');
    o.fee = PIT.fee(3, false); o.feeBeast = PIT.fee(3, true); o.streak = X.me.streak;
    S.t += 120; PIT.process(); o.keep = X.king;
    return o;`);
  check('[14] 你在名冊前四：鬥王夜先打四強、贏了再打決賽（同一晚兩場），奪冠就是坑王', h0.size === 10 && h0.semi === 'semi' && h0.c1 && h0.final === 'final' && h0.c2 && h0.king === 0 && h0.title === 'king' && /你成了坑王/.test(h0.log) && h0.keep === 0, h0);
  check('[6.6] 出場費＝12×1.5^(s−1)×武名倍率×連勝倍率×坑王 1.2（獸場 ×0.6）', h0.fee === Math.round(27 * (1 + 0.1 * Math.min(5, h0.streak)) * 1.2) && h0.feeBeast === Math.round(27 * 0.6 * (1 + 0.1 * Math.min(5, h0.streak)) * 1.2), h0);
  await shot(page, 'devarena-05-king.png');
  const h1 = await ev(page, `const X = x(); heal(); setDay(250, 21 * 60); X.upto = S.t; X.fought = null; PIT.process(); S.t += 150; PIT.process();
    return { king: X.king, log: S.log.slice(-8).map((l) => l.text).some((t) => /坑王讓了出去/.test(t)) };`);
  check('[6.6] 坑王在大場那晚沒下場：讓出坑王', h1.king !== 0 && h1.log, h1);

  // ================= 15. 名冊永遠 10 人、都 ≥ 20 歲、只收自願的居民 =================
  const i0 = await ev(page, `const X = x(); const o = {}; setDay(260, 21 * 60); PIT.process();
    // 先在渡陰關放幾位 16–19 歲的逃兵、流民（最容易被挑中的氣味）
    Object.values(S.world.people).filter((p) => p.status === 'res' && p.town === 'duyin' && !PIT.entry(p.pid)).slice(0, 6).forEach((p, i) => { p.smell = 'soldier'; p.born = K.dayOf(S.t) - (16 + (i % 4)) * 120 - 5; });
    let minAge = 99, bad = 0, size = [];
    const scan = N.scanList('arena', (i) => { S.t += 1440; PIT.process(); size.push(X.roster.length);
      X.roster.forEach((r) => { const p = S.world.people[r.pid]; minAge = Math.min(minAge, N.ageOf(p)); if (!p || p.status !== 'res' || p.town !== 'duyin' || p.seat) bad++; });
      return X.roster.map((r) => r.pid); }, 60);
    o.scan = scan; o.minAge = minAge; o.bad = bad; o.sizes = [Math.min(...size), Math.max(...size)];
    return o;`);
  check('[15] 名冊每晚補滿 10 人（死了隔晚補）', i0.sizes[0] === 10 && i0.sizes[1] === 10, i0.sizes);
  check('[15] 鬥士都 ≥ 20 歲、都是渡陰關在世的居民（不是牢裡、被賣、有職位的人）；SHL_NPC.scanList 掃 60 晚沒有孩童與 16–17 歲', i0.minAge >= 20 && i0.bad === 0 && i0.scan.ok && i0.scan.kids === 0 && i0.scan.youth === 0 && i0.scan.adultAct, i0);

  // ================= 世界擲骰：同一天同一場，結果只看種子 =================
  const j0 = await ev(page, `const X = x(); const snap = JSON.stringify(X); const r0 = K.wrnd('pit-n300', 300, 0);
    const a = []; for (let i = 0; i < 3; i++) a.push(K.wrnd('pit-n300', 300, 0)); return { same: a.every((v) => v === r0), rng: typeof S.rng };`);
  check('[6.3] NPC 之間的勝負用世界擲骰（種子＋場 id＋日），不吃 S.rng', j0.same, j0);

  // ================= 11. 死在坑裡 =================
  const k0 = await ev(page, `const X = x(); heal(); at('houxiang'); X.fought = null; setDay(301, 21 * 60); X.upto = S.t; X.fin = null;
    S.meta.saveMode = 'permadeath'; PIT.fight(0); const c = !!S.combat; S.hp = 0; K.checkDeath('被打死'); K.commit();
    return { c, dead: !!S.dead, cause: S.dead && S.dead.cause, saved: !!localStorage.getItem(G.SAVE_KEY) };`);
  check('[11] 生命到 0 照永久死亡：墓誌銘死因「死於鬥坑」，存檔刪除', k0.c && k0.dead && k0.cause === '死於鬥坑' && !k0.saved, k0);

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fails) + '/' + results.length + ' PASS' + (fails ? '，' + fails + ' FAIL' : ''));
  process.exit(fails ? 1 : 0);
})();
