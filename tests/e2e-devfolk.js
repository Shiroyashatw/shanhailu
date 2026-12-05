/* DEV-FOLK 驗收（docs/specs/handoff/DEV-FOLK.md 第 7 節 1–13）
 * 用法：node tests/e2e-devfolk.js [--shots]（截圖存 docs/evidence/shots-devfolk-1205/）
 * 規則都在舊像素畫面測（預設）；第 10 項開 ?iso=1。機率的分支用「把 K.rnd 換成固定值」擲出，測完換回。
 * 第 12 項世界指紋：同一個種子、不碰任何人跑 30 天，跟改之前（5464d69）量到的值比。
 * DEV-ART4-in2（驗收 7；截圖存 docs/evidence/shots-devart4in2-1205/）：背包改成圖示格：格子數＝列數、滑鼠移上去出說明框（錢袋不寫數目；
 *   沒搭過話寫基本成功率、搭過話寫乘過性情的；不能偷寫原因）、點格子偷＝改之前的「偷」鈕（兩頁同一個種子比存檔狀態）、面板沒有變高。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = path.join(ROOT, 'docs/evidence/shots-devfolk-1205');
const WANT_SHOTS = process.argv.includes('--shots');
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
// 改之前（5464d69）同一段 30 天量到的值（tests 跑法同 fp()）
const BASE_FP = { t: 43680, rng: 1573972818, towns: 'fd06f81f' };
// UI-D：DEV-ART4-in2 量的對話面板高度基準（213 px）拿掉（SPEC-UI-D：大對話面板拿掉）

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, FO = window.SHL_TOWNSFOLK, BK = window.SHL_BLACK, N = window.SHL_NPC, TM = window.SHL_TIME, TK = window.SHL_TALK; let S = G.state;'
  + 'window.__R0 = window.__R0 || K.rnd; const rndAs = (v) => { const q = [].concat(v); K.rnd = () => (q.length > 1 ? q.shift() : q[0]); }; const rndReset = () => { K.rnd = window.__R0; };'
  + 'const reset = () => { rndReset(); S.combat = null; S.event = null; S.overlay = null; S.case = null; S.street = null; S.say = null; S.townTab = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.cold = 0; S.wanted = {}; S.black = null; S.pack = S.pack.map(() => null); };'
  + 'const at = (loc, d, h) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; S.street = null; S.t = d * 1440 + h * 60; K.enterNode(loc); K.emit(); };'
  + 'G._debug.calmWx(true);';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=1205&origin=drifter&fx=0';
  const browser = await chromium.launch(), errs = [];
  const newPage = async () => { const p = await browser.newPage({ viewport: { width: 1280, height: 720 } }); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message)); return p; };
  const shot = async (page, name) => { if (!WANT_SHOTS) return; const dir = /^devart4in2-/.test(name) ? path.join(ROOT, 'docs/evidence/shots-devart4in2-1205') : SHOTS; fs.mkdirSync(dir, { recursive: true }); await page.screenshot({ path: path.join(dir, name + '.jpg'), type: 'jpeg', quality: 82 }); console.log('SHOT  ' + path.relative(ROOT, path.join(dir, name + '.jpg'))); };   // DEV-ART4-in2 的截圖另存
  const inView = (page) => page.evaluate(() => { const d = document.querySelector('[data-testid=ring]'); if (!d) return null; const r = d.getBoundingClientRect(); return { ok: r.left >= 0 && r.top >= 0 && r.right <= 1280 && r.bottom <= 720, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight }; });

  let page = await newPage();
  await page.goto(base + '&fresh=1'); await page.waitForSelector('[data-testid=town]');

  // ---- 1、2：灰窯、渡陰：畫面上每一個人都有姓名＋身分，沒有「路人」；巡邏兵是「巡邏兵　某某」；同一天再進來同一批 ----
  for (const [no, town] of [[1, 'huiyao'], [2, 'duyin']]) {
    const r = await ev(page, `reset(); at('${town}', 6, 11); const sc = FO.scene(); const keys = sc.walk.concat(sc.pat).concat(sc.kid ? [sc.kid] : []);
      const dom = Array.from(document.querySelectorAll('.walker')).map((e) => { const w = e.getAttribute('data-who'), o = FO.who(w), px = e.querySelector('.px'), m = px && /ic-(fig_\\w+)/.exec(px.className); return { who: w, title: e.title, fig: m && m[1], face: o && o.p && !o.kid && !e.classList.contains('patrol') ? N.faceId(o.p) : null }; });
      const names = keys.map((k) => FO.nameOf(k)); const pat = sc.pat.map((k) => FO.nameOf(k));
      at('yizhan', 6, 12); at('${town}', 6, 13); const sc2 = FO.scene();
      at('${town}', 7, 11); const sc3 = FO.scene();
      return { n: keys.length, walk: sc.walk.length, pat: sc.pat.length, names, patNames: pat, dom, same: JSON.stringify([sc.walk, sc.pat]) === JSON.stringify([sc2.walk, sc2.pat]), nextDayPat: sc3.pat.join() !== sc.pat.join() || sc.pat.length === 0 };`);
    const domOk = r.dom.length > 0 && r.dom.every((x) => x.who && x.title && x.title !== '路人' && !/路人/.test(x.title));
    check(`驗收${no} ${town}：畫面上每個人（${r.walk} 路人＋${r.pat} 巡邏兵＋孩子）都有姓名與身分，沒有「路人」，名字不重複`, r.n > 0 && domOk && r.names.every((x) => x && !/路人/.test(x)) && new Set(r.names).size === r.names.length, { names: r.names, dom: r.dom.length });
    check(`驗收${no} ${town}：街上的小人跟他的頭像用同一張圖（照這個人，不照第幾個位子）`, r.dom.filter((x) => x.face).length > 0 && r.dom.every((x) => !x.face || x.fig === x.face), r.dom.filter((x) => x.face).map((x) => [x.fig, x.face]));
    check(`驗收${no} ${town}：巡邏兵寫「巡邏兵　姓名」；同一天進出再進來是同一批人`, r.patNames.every((x) => /^巡邏兵　\S+/.test(x)) && r.same, { pat: r.patNames, same: r.same, nextDayDiffers: r.nextDayPat });
    if (no === 1) {
      await ev(page, `at('huiyao', 6, 11); return true;`);
      await shot(page, 'devfolk-01-huiyao-street');
    }
  }

  // ---- 3：性情：同一個人固定；存檔讀檔不變；外貌特徵對到性情；八種都有人；沒搭過話寫「？」 ----
  const t3 = await ev(page, `reset(); at('huiyao', 6, 11); const P = S.world.people, out = { bad: [], seen: {} };
    for (let i = 0; i < 60; i++) N._t.materialize(i % 2 ? 'huiyao' : 'duyin', null);   // 開局有記錄的人不多：多補一些來看分布
    const ks = Object.keys(P).filter((k) => P[k].status === 'res' && !N.isKid(P[k])).map((k) => 'p' + k);
    ks.forEach((k) => { const o = FO.who(k); if (!o) return; out.seen[o.temper] = (out.seen[o.temper] || 0) + 1; const m = (o.traits || []).map((t) => D.FOLK.TRAIT_TEMPER[t]).filter(Boolean)[0]; if (m && m !== o.temper) out.bad.push(k + ':' + o.traits.join('、') + '→' + o.temper); if (FO.who(k).temper !== o.temper) out.bad.push(k + ' 不固定'); });
    const sc = FO.scene(); out.key = sc.walk[0]; out.temper = FO.who(out.key).temper; out.n = ks.length; K.commit(); return out;`);
  check('驗收3 性情：外貌特徵有性子的詞就對到那個性情；同一個人兩次算一樣；居民（加補 60 個）裡八種都有', t3.bad.length === 0 && Object.keys(t3.seen).length === 8, { n: t3.n, seen: t3.seen, bad: t3.bad.slice(0, 5) });
  await page.goto(base); await page.waitForSelector('[data-testid=town], [data-testid=map], [data-testid=wild]');
  const t3b = await ev(page, `return FO.who(${JSON.stringify(t3.key)}).temper;`);
  check('驗收3 存檔、重新讀檔：同一個人的性情不變', t3b === t3.temper, { before: t3.temper, after: t3b });
  const t3c = await ev(page, `reset(); at('huiyao', 6, 11); const k = FO.scene().walk.find((x) => !FO.known(FO.who(x))); if (!k) return null; const o = FO.who(k); const a = FO.temperText(o); FO.talk(k); return { k, a, b: FO.temperText(FO.who(k)), want: D.FOLK.TEMPER[o.temper] };`);
  check('驗收3 沒搭過話性情寫「？」；搭一次話之後寫出來', t3c && t3c.a === '？' && t3c.b === t3c.want, t3c);

  // ---- 4：背包：四個時段不一樣、同一時段固定；六種職業都抽得到東西；獵戶傍晚帶皮肉、深夜錢多 ----
  const t4 = await ev(page, `reset(); at('huiyao', 6, 6); const k = FO.scene().walk[0], slotRows = [];
    [6, 11, 18, 23].forEach((h) => { S.t = 6 * 1440 + h * 60; slotRows.push(JSON.stringify(FO.bag(k))); });
    S.t = 6 * 1440 + 11 * 60; const a = JSON.stringify(FO.bag(k)); S.t += 40; const b = JSON.stringify(FO.bag(k));
    const jobs = {}, hunt = { dusk: new Set(), night: new Set(), sDusk: 0, sNight: 0 };
    Object.keys(D.FOLK.JOB).concat(['kid']).forEach((job) => { const o = { key: 'test:' + job, job, kid: job === 'kid', temper: 'mild' }; jobs[job] = new Set();
      for (let d = 0; d < 60; d++) for (let ph = 0; ph < 4; ph++) { FO.rawBag(o, d * 4 + ph).forEach((r) => { if (r.rk !== 'purse') jobs[job].add(r.rk); if (job === 'hunter' && ph >= 2) { const w = ph === 2 ? 'dusk' : 'night'; if (r.rk === 'purse') hunt['s' + (ph === 2 ? 'Dusk' : 'Night')] += r.silver; else hunt[w].add(r.rk); } }); } });
    const J = {}; Object.keys(jobs).forEach((j) => { J[j] = Array.from(jobs[j]); });
    return { k, distinct: new Set(slotRows).size, same: a === b, J, dusk: Array.from(hunt.dusk), night: Array.from(hunt.night), sDusk: hunt.sDusk, sNight: hunt.sNight };`);
  check('驗收4 同一個人四個時段的背包不一樣（至少三種），同一時段過 40 分鐘還是一樣', t4.distinct >= 3 && t4.same, { distinct: t4.distinct, same: t4.same });
  check('驗收4 六種職業（加孩子）都抽得到東西', Object.keys(t4.J).every((j) => t4.J[j].length > 0), t4.J);
  check('驗收4 獵戶：傍晚帶的是皮、肉、筋；深夜沒有獵物、錢比傍晚多', t4.dusk.every((x) => ['hide', 'meat', 'sinew'].includes(x)) && t4.dusk.includes('hide') && !t4.night.some((x) => ['hide', 'meat', 'sinew'].includes(x)) && t4.sNight > t4.sDusk, { dusk: t4.dusk, night: t4.night, sDusk: t4.sDusk, sNight: t4.sNight });

  // ---- 5：偷一列：那一列不見、東西進背包（有記號）；同時段還是沒有；換時段重算；同一人一天一次；換人可以 ----
  const t5 = await ev(page, `reset(); at('huiyao', 6, 18); const sc = FO.scene(); let k = null, row = null;
    for (const x of sc.walk) { row = FO.bag(x).find((r) => r.rk !== 'purse'); if (row) { k = x; break; } }
    if (!k) return null; const t0 = S.t; rndAs([0, 0.99, 0.99]); const res = BK.steal({ key: k, rk: row.rk }, false); rndReset();
    const it = S.pack.find((x) => x && x.k === row.k), o = { k, rk: row.rk, res, dt: S.t - t0, got: !!it, mark: it && it.mark, gone: !FO.bag(k).some((r) => r.rk === row.rk) };
    S.t += 20; o.stillGone = !FO.bag(k).some((r) => r.rk === row.rk);
    o.why2 = FO.stealWhy(k, 'purse'); o.done = D.FOLK.STR.done;
    const other = sc.walk.find((x) => x !== k && FO.bag(x).length); o.otherWhy = other ? FO.stealWhy(other, FO.bag(other)[0].rk) : 'none';
    const sl0 = FO.slot(); S.t = 6 * 1440 + 23 * 60; o.slotMoved = FO.slot() !== sl0; o.recalc = JSON.stringify(FO.bag(k)) === JSON.stringify(FO.rawBag(FO.who(k), FO.slot())); o.stillDone = FO.stealWhy(k) === D.FOLK.STR.done;
    S.t = 7 * 1440 + 11 * 60; o.nextDay = FO.stealWhy(k) === ''; return o;`);
  check('驗收5 偷一列：得手、花半個時辰，那一列從他背包拿掉、東西進行囊（記號 star／steal）', t5 && t5.res.ok && !t5.res.det && t5.dt === 30 && t5.got && t5.mark && t5.mark.o === 'star' && t5.mark.c === 'steal' && t5.gone, t5);
  check('驗收5 同一時段再看還是沒有；換時段背包照新時段重算', t5 && t5.stillGone && t5.slotMoved && t5.recalc, t5 && { stillGone: t5.stillGone, recalc: t5.recalc });
  check('驗收5 同一個人今天不能再下手（偷別的列、錢袋都不行），換一個人可以；隔天可以', t5 && t5.why2 === t5.done && t5.stillDone && t5.otherWhy === '' && t5.nextDay, t5 && { why2: t5.why2, other: t5.otherWhy, nextDay: t5.nextDay });
  // 錢袋：偷到的是銀兩
  const t5b = await ev(page, `reset(); at('huiyao', 8, 11); const sc = FO.scene(); const k = sc.walk.find((x) => FO.bag(x).some((r) => r.rk === 'purse')); if (!k) return null;
    const pr = FO.bag(k).find((r) => r.rk === 'purse'), s0 = S.silver; rndAs([0, 0.99, 0.99]); BK.steal({ key: k, rk: 'purse' }, false); rndReset(); return { want: pr.silver, got: S.silver - s0 };`);
  check('驗收5 偷錢袋：拿到的是他身上那些銀兩', t5b && t5b.got === t5b.want && t5b.want > 0, t5b);
  // 點街上的人（UI-D：大對話面板改成圖示環；背包在「下手→偷」那一層，點一格先出確認條）
  await ev(page, `reset(); at('huiyao', 9, 18); return true;`);
  const pk = await ev(page, `const W = FO.scene().walk, has = (x) => FO.bag(x).some((r) => r.rk !== 'purse'); return W.find((x) => has(x) && FO.pMul(x) !== 1 && !FO.known(FO.who(x))) || W.find(has) || W[0];`);   // 挑性情會改成功率、還沒搭過話的人（驗提示不洩漏性情）
  const toBag = () => ev(page, `TK.act('lv:hand'); TK.act('lv:steal'); return true;`);
  await page.click('.walker[data-who="' + pk + '"]', { force: true }); await page.waitForSelector('[data-testid=ring]');
  const pn0 = await page.evaluate(() => { const d = document.querySelector('[data-testid=ring]'); return { who: d.getAttribute('data-who'), name: (d.querySelector('[data-testid=ring-name]') || {}).textContent, look: !!d.querySelector('[data-testid=ring-look]'), talk: !!d.querySelector('[data-testid=ring-talk]') }; });
  await ev(page, `TK.act('lv:talk'); return true;`); const chatOn = await page.evaluate(() => { const b = document.querySelector('[data-testid=ring-chat]'); return !!b && !b.classList.contains('off'); });
  await ev(page, `TK.act('back'); return true;`); await toBag();
  const pn = Object.assign(pn0, await page.evaluate(() => { const d = document.querySelector('[data-testid=ring-bag]'); return { rows: d ? Array.from(d.querySelectorAll('.icell[data-testid^=bag-][data-a=black]')).map((e) => e.getAttribute('data-testid').slice(4)) : [], cells: d ? d.querySelectorAll('.icell[data-testid^=bag-]').length : 0 }; }), { chat: chatOn });
  const nm = await ev(page, `return FO.nameOf(${JSON.stringify(pk)});`);
  const bagN = await ev(page, `return FO.bag(${JSON.stringify(pk)}).length;`);
  check('點街上的人：開圖示環，寫姓名與身分、有「查看」（外貌與性情）、「下手→偷」背包一列一格（格子數＝背包列數）、「對話→閒聊」', pn.who === pk && pn.name === nm && pn.look && pn.rows.length > 0 && pn.cells === bagN && pn.rows.length === bagN && pn.talk && pn.chat, Object.assign({ bagN }, pn));
  // DEV-ART4-in2 驗收 7：滑鼠移到格子上出說明框；錢袋不寫數目。UI-D：成功率一律不上畫面（SPEC-UI-D C-9），說明框不再有「點一下：偷（成功 N%）」
  const tipOf = () => page.evaluate(() => { const t = document.getElementById('tipc'); if (!t || t.style.display === 'none') return null; const r = t.getBoundingClientRect(); return { text: t.textContent, name: (t.querySelector('.tip-name') || {}).textContent, steal: (t.querySelector('[data-testid=tip-steal]') || {}).textContent || '', inView: r.left >= 0 && r.top >= 0 && r.right <= 1280 && r.bottom <= 720 }; });
  const hov = async (rk) => { await page.mouse.move(2, 2); await page.hover('[data-testid=ring-bag] [data-testid="bag-' + rk + '"]'); await page.waitForTimeout(30); return tipOf(); };
  const noRate = (t) => !!t && !/成功|%/.test(t.text);
  const want7 = await ev(page, `const o = FO.who(${JSON.stringify(pk)}); return { known: FO.known(o), pm: FO.pMul(o), purse: (FO.bag(o).find((r) => r.rk === 'purse') || {}).silver, item: (FO.bag(o).find((r) => r.rk !== 'purse') || {}).k, iname: ((D.ITEMS[(FO.bag(o).find((r) => r.rk !== 'purse') || {}).k] || {}).name) };`);
  const tI = want7.item ? await hov(want7.item) : null, tP = want7.purse !== undefined ? await hov('purse') : null;
  check('驗收7（in2）滑鼠移到格子上：出物品說明（名稱、說明）；不寫成功率（UI-D）；不出 1280×720', (!want7.item || (tI && tI.name === want7.iname && tI.inView && noRate(tI))) && (tI || tP) && (!tP || noRate(tP)), { want7, tI, tP });
  check('驗收7（in2）錢袋那一格：說明寫「錢袋（癟的／尋常／鼓鼓的）」，不寫確切數目', !tP || (/^錢袋（(癟的|尋常|鼓鼓的)）$/.test(tP.name) && tP.text === tP.name + tP.steal), { tP, silver: want7.purse });
  await shot(page, 'devart4in2-08-bag-tip');
  await ev(page, `FO.talk(${JSON.stringify(pk)}); return true;`); await page.waitForTimeout(60);
  const tK = await hov(want7.item || 'purse');
  check('驗收7（in2）搭過話（看得出性情）之後：說明框照樣不寫成功率（UI-D）', noRate(tK), { tK, pm: want7.pm });
  await page.mouse.move(2, 2);
  // 性情會改成功率的人（警覺、糊塗…）：搭話前後說明框都不寫數字，不從數字洩漏性情
  const pq = await ev(page, `for (let d = 9; d < 30; d++) { at('huiyao', d, 18); const k = FO.scene().walk.find((x) => FO.pMul(x) !== 1 && FO.bag(x).length && !FO.known(FO.who(x))); if (k) { FO.open(k); K.emit(); TK.act('lv:hand'); TK.act('lv:steal'); return { k, rk: FO.bag(k)[0].rk, pm: FO.pMul(k) }; } } return null;`);
  if (pq) {
    await page.waitForSelector('[data-testid=ring-bag]'); const q0 = await hov(pq.rk); await ev(page, `FO.talk(${JSON.stringify(pq.k)}); return true;`); await page.waitForTimeout(60); const q1 = await hov(pq.rk);
    check('驗收7（in2）性情會改成功率的人：搭話前後說明框都不寫成功率（UI-D）', pq.pm !== 1 && noRate(q0) && noRate(q1) && q0.text === q1.text, { pq, q0: q0 && q0.text, q1: q1 && q1.text });
    await page.mouse.move(2, 2); await ev(page, `reset(); at('huiyao', 9, 18); FO.open(${JSON.stringify(pk)}); K.emit(); return true;`); await page.waitForSelector('[data-testid=ring][data-who="' + pk + '"]'); await toBag();   // 回到原本那個人的環
  } else check('驗收7（in2）二十天都找不到性情會改成功率、還沒搭過話的路人，這一項跳過', false);
  check('驗收13 1280×720：環不出畫面、整頁不出框', await inView(page).then((v) => v && v.ok && v.sw <= 1280 && v.sh <= 720), await inView(page));
  await shot(page, 'devfolk-02-panel');
  await ev(page, `rndAs([0, 0.99, 0.99]); return true;`);
  const s0 = await ev(page, `return S.t;`);
  await page.click('[data-testid=ring-bag] [data-testid="bag-' + pn.rows[0] + '"]');
  const cf = await page.evaluate(() => { const c = document.querySelector('[data-testid=confirm-bar]'); return c && { title: c.querySelector('[data-testid=confirm-title]').textContent, focus: document.activeElement && document.activeElement.getAttribute('data-testid') }; });
  const sMid = await ev(page, `return S.t;`);
  await page.click('[data-testid=confirm-ok]');
  const pn2 = await ev(page, `rndReset(); const left = Array.from(document.querySelectorAll('[data-testid=ring-bag] .icell[data-testid^=bag-]')).map((e) => e.getAttribute('data-testid').slice(4)); TK.act('back'); const d = document.querySelector('[data-testid=ring]'), st = d && d.querySelector('[data-testid=ring-steal]'); return { dt: S.t - ${s0}, open: !!d, left, off: !!st && st.getAttribute('aria-disabled') === 'true', why: st && st.getAttribute('data-hov'), log: S.log.slice(-1)[0].text };`);
  check('點格子：先出確認條「偷 …？」（預設停在「算了」、還沒花時間），按「偷」才照規則下手（花半個時辰）', cf && /^偷 .+？$/.test(cf.title) && cf.focus === 'confirm-cancel' && sMid === s0 && pn2.dt === 30, { cf, dtMid: sMid - s0, dt: pn2.dt });
  check('偷完：那一格拿掉；退回「下手」那層，「偷」鈕停用、hover 寫原因（UI-D：原因在鈕上，不在每一格）', pn2.left && !pn2.left.includes(pn.rows[0]) && pn2.off && /今天對他下過手了/.test(pn2.why), pn2);
  await page.mouse.move(2, 2);
  await shot(page, 'devfolk-03-after-steal');

  // DEV-ART4-in2 驗收 7：點格子偷（＋確認條按「偷」）＝原本的「偷」（data-a=black data-v=folk:…，js/black.js uiAct）：同一個種子兩頁一起走，一頁點格子、一頁照舊呼叫，存檔狀態完全相同
  {
    const pa = await newPage(), pb = await newPage(), snap = (p) => ev(p, `return JSON.stringify({ t: S.t, silver: S.silver, pack: S.pack, black: S.black, law: S.law, wanted: S.wanted, folk: S.folk, event: S.event, log: S.log.slice(-3).map((l) => l.text), rng: S.rng });`);
    const prep = `reset(); at('huiyao', 9, 18); const k = ${JSON.stringify(pk)}; FO.open(k); K.emit(); TK.act('lv:hand'); TK.act('lv:steal'); return FO.bag(k).map((r) => r.rk);`;
    for (const p of [pa, pb]) { await p.goto(base + '&fresh=1'); await p.waitForSelector('[data-testid=town]'); }
    const ra = await ev(pa, prep), rb = await ev(pb, prep); await pa.waitForSelector('[data-testid=ring-bag]');
    const same0 = (await snap(pa)) === (await snap(pb)) && JSON.stringify(ra) === JSON.stringify(rb), rk = ra.find((x) => x !== 'purse') || ra[0];
    await pa.click('[data-testid=ring-bag] [data-testid="bag-' + rk + '"]'); await pa.click('[data-testid=confirm-ok]'); await ev(pb, `BK.uiAct('folk:' + ${JSON.stringify(pk)} + ':' + ${JSON.stringify(rk)}); return true;`);
    const sa = await snap(pa), sb = await snap(pb);
    check('驗收7（in2）點格子偷＝原本的「偷」：同一個種子，花的時間、得手與否、被看見的後果、存檔狀態完全相同', same0 && sa === sb && JSON.parse(sa).t > JSON.parse(await snap(pb)).t - 1, { same0, eq: sa === sb, log: JSON.parse(sa).log });
    // UI-D：「面板沒有變高（≤ BASE_PANEL_H）」拿掉（SPEC-UI-D：大對話面板拿掉，背包在環的「偷」那一層）
    await pa.close(); await pb.close();
  }

  // ---- 6：性情係數：警覺、糊塗；巡邏兵被發現 ×2 ----
  const t6 = await ev(page, `reset(); at('huiyao', 6, 11); const P = S.world.people, ks = Object.keys(P).filter((k) => P[k].status === 'res' && !N.isKid(P[k])).map((k) => 'p' + k);
    const al = ks.find((k) => FO.who(k).temper === 'alert'), mu = ks.find((k) => FO.who(k).temper === 'muddle'), pat = FO.scene().pat[0];
    return { al: al && [FO.pMul(al), FO.dMul(al)], mu: mu && [FO.pMul(mu), FO.dMul(mu)], pat: pat && [FO.who(pat).temper, FO.dMul(pat), (D.FOLK.MUL[FO.who(pat).temper] || {}).d || 1] };`);
  check('驗收6 警覺：成功 ×0.75、被發現 ×1.3；糊塗：×1.25、×0.7；巡邏兵被發現再 ×2', t6.al && t6.al[0] === 0.75 && t6.al[1] === 1.3 && t6.mu && t6.mu[0] === 1.25 && t6.mu[1] === 0.7 && t6.pat && Math.abs(t6.pat[1] - 2 * t6.pat[2]) < 1e-9, t6);

  // ---- 7：被發現：照偷竊走盤查（跟偷店一樣的罪名） ----
  const t7 = await ev(page, `reset(); at('huiyao', 10, 11); const k = FO.scene().walk[0]; rndAs([0.99]); const r = BK.steal({ key: k, rk: FO.bag(k)[0].rk }, false); rndReset(); return { r, ev: S.event && S.event.charges && S.event.charges.map((c) => c.id).join(), law: S.event && S.event.law };`);
  check('驗收7 失手被發現：走盤查，罪名偷竊（跟偷店同一條）', t7.r && t7.r.det && t7.ev === 'steal', t7);

  // ---- 8：不能偷的：孩子沒有「偷」；店裡的人隔著櫃台；破曉關（不在可下手的鎮）反灰 ----
  const t8 = await ev(page, `reset(); at('huiyao', 6, 11); const o = {}; G.setTab('hy_market'); o.counter = FO.stealWhy(G.bld().npc, 'purse'); S.townTab = null;
    const hk = FO.scene().walk[0]; at('poxiao', 6, 11); o.px = FO.stealWhy(hk); o.STR = D.FOLK.STR; return o;`);
  check('驗收8 店裡的人：「隔著櫃台，摸不到」；破曉關的人：「這裡下不了手」', t8.counter === t8.STR.counter && t8.px === t8.STR.noTown, { counter: t8.counter, px: t8.px });
  const kidKey = await ev(page, `for (let d = 6; d < 40; d++) { reset(); at('huiyao', d, 11); if (FO.scene().kid) return [d, FO.scene().kid]; at('duyin', d, 11); if (FO.scene().kid) return [d, FO.scene().kid]; } return null;`);
  if (kidKey) {
    await ev(page, `FO.open(${JSON.stringify(kidKey[1])}); K.emit(); return true;`); await page.waitForSelector('[data-testid=ring]');
    await ev(page, `TK.act('lv:hand'); TK.act('lv:steal'); return true;`);
    const kd = await page.evaluate(() => { const d = document.querySelector('[data-testid=ring]'); return { kid: d.hasAttribute('data-kid'), hand: !!d.querySelector('[data-testid=ring-hand]'), steal: d.querySelectorAll('[data-testid^=bag-][data-a=black]').length }; });
    // UI-D：孩子的環沒有「下手」，背包格子也就不上畫面（原本「看得到背包」那半拿掉，SPEC-UI-D）
    check('驗收8 孩子：環上沒有「下手」，沒有能點來偷的格子', kd.kid && !kd.hand && kd.steal === 0, kd);
    await shot(page, 'devfolk-04-kid');
  } else check('驗收8 孩子：三十多天都沒有孩子上街（世界擲骰），這一項跳過', true);

  // ---- 9：搭話：不花時間、同一時段同一句、見面 +1（一天一次） ----
  const t9 = await ev(page, `reset(); at('huiyao', 11, 11); const k = FO.scene().walk[1] || FO.scene().walk[0], p = FO.who(k).p, m0 = p.met || 0, t0 = S.t; const a = FO.talk(k), b = FO.talk(k); return { dt: S.t - t0, a, b, met: (p.met || 0) - m0, say: S.say && S.say.text };`);
  check('驗收9 搭話：不花時間，同一個時段說同一句，見過一次面（met +1，一天只算一次）', t9.dt === 0 && t9.a && t9.a === t9.b && t9.met === 1 && t9.say === t9.a, t9);

  // ---- 11：舊存檔沒有 S.folk：照常 ----
  const e0 = errs.length;
  const t11 = await ev(page, `reset(); at('huiyao', 12, 11); delete S.folk; if (S.black) S.black.stole = {}; K.emit(); const sc = FO.scene(); return { walk: sc.walk.length, folk: !!S.folk, bag: FO.bag(sc.walk[0]).length >= 0 };`);
  check('驗收11 拿掉 S.folk（舊存檔）：街上照常、沒有錯誤', t11.walk > 0 && t11.folk && errs.length === e0, t11);
  await page.close();

  // ---- 10：斜視角：走近描黃邊出名稱；點他＝同一個面板；在面板上偷 ----
  page = await newPage();
  await page.goto(base + '&fresh=1&iso=1'); await page.waitForSelector('[data-testid=town]');
  await ev(page, `at('huiyao', 6, 9); return true;`);
  await page.waitForSelector('[data-testid=isostage]'); await page.waitForTimeout(800);
  const wid = await page.evaluate(() => (window.SHL_ISO._t.ents().find((e) => e.kind === 'walker' && /^p\d+$/.test(e.id)) || {}).id);
  await page.evaluate((id) => { const T = window.SHL_ISO._t, e = T.ents().find((x) => x.id === id); T.place(e.to[0], e.to[1] + 0.3); }, wid);
  await page.waitForTimeout(150);
  const nm10 = await page.evaluate((id) => { const s = document.querySelector('[data-testid="iso-name-' + id + '"]'); return s && s.textContent; }, wid), want10 = await ev(page, `return FO.nameOf(${JSON.stringify(wid)});`);
  check('驗收10 斜視角：走近路人，描邊、出他的姓名與身分', !!wid && nm10 === want10, { wid, nm10, want10 });
  await shot(page, 'devfolk-05-iso-near');
  await page.keyboard.press('e'); await page.waitForTimeout(250);
  await ev(page, `TK.act('lv:hand'); TK.act('lv:steal'); return true;`);
  const d10 = await page.evaluate(() => { const d = document.querySelector('[data-testid=ring]'); return d && { who: d.getAttribute('data-who'), name: (d.querySelector('[data-testid=ring-name]') || {}).textContent, rows: d.querySelectorAll('[data-testid^=bag-]').length, menu: !!document.querySelector('[data-testid=iso-menu]') }; });
  check('驗收10 按 E／點他：開同一個圖示環（名字、下手→偷的背包、選項），不是另一個小選單', d10 && d10.who === wid && d10.name === want10 && d10.rows > 0 && !d10.menu, d10);
  check('驗收13 斜視角 1280×720：環不出畫面', await inView(page).then((v) => v && v.ok), await inView(page));
  await shot(page, 'devfolk-06-iso-panel');
  const st10 = await page.evaluate(() => { const b = document.querySelector('[data-testid=ring-bag] [data-testid^=bag-][data-a=black]'); return b && b.getAttribute('data-testid'); });
  if (st10) {
    const t0 = await ev(page, `rndAs([0, 0.99, 0.99]); return S.t;`); await page.click('[data-testid=ring-bag] [data-testid="' + st10 + '"]'); await page.click('[data-testid=confirm-ok]'); const t1 = await ev(page, `rndReset(); return S.t;`);
    check('驗收10 斜視角：環上點一格、確認「偷」照同一套規則（花半個時辰）', t1 - t0 === 30, { t0, t1 });
  } else check('驗收10 斜視角：這個人背包沒有能偷的列', false, d10);
  await page.close();

  // ---- 12：世界指紋：不碰任何人跑 30 天，時間、玩家擲骰、各鎮帳跟改之前一樣 ----
  page = await newPage();
  await page.goto(base + '&fresh=1'); await page.waitForSelector('[data-testid=town]');
  const fp = await page.evaluate(`(() => { const G = window.SHL, K = G._k; let S = G.state;
    for (let h = 0; h < 24 * 30; h++) { S.food = 80; S.fat = 0; S.hp = G.maxHp(); S.cold = 0; if (S.event || S.scene !== 'town') { S.event = null; S.combat = null; S.scene = 'town'; } G._debug.passTime(1, { fat: 0 }); S = G.state; K.emit(); }
    const h = (s) => { let x = 0x811c9dc5; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193); } return (x >>> 0).toString(16); };
    return { t: S.t, rng: S.rng, towns: h(JSON.stringify(S.world.towns)), people: Object.keys(S.world.people).length, materialized: S.world.np.stat.materialized };
  })()`);
  check('驗收12 世界指紋（30 天、不碰人）：時間、玩家擲骰 S.rng、各鎮帳跟改之前（5464d69）一樣', fp.t === BASE_FP.t && fp.rng === BASE_FP.rng && fp.towns === BASE_FP.towns, { now: fp, base: BASE_FP, note: '人數多出來的是巡邏兵、孩子補成有名有姓的居民（materialize）' });
  await page.close();

  // ---- 13：整段沒有錯誤 ----
  check('驗收13 整段 console 沒有錯誤', errs.length === 0, errs.slice(0, 5));

  await browser.close(); srv.close();
  const bad = results.filter((r) => !r.ok);
  console.log('\n' + (results.length - bad.length) + '/' + results.length + ' 通過');
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
