/* 《山海錄》DEV-EVT-a 事件框架（大中小三級）— 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devevt.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devevt-1129/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-EVT.md 第 9 節「框架（DEV-EVT-a）」1–5；3.2 歸級、4.4 分級節流、4.5 存檔、4.7 告知。
 * 正式資料裡沒有大事件：測試在頁面裡臨時註冊一件假的大事件（三個階段、參與與不參與兩種結局），不寫進 js/evt_data.js。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devevt-1129');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function shot(page, name) {
  if (!WANT_SHOTS) return;
  await page.waitForTimeout(150);
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

// 假的大事件：前兆 2 日（傳聞 ×3）→ 高峰 3 日（ΔP* −2、委託板可以「幫忙」）→ 收尾 2 日；有人出力＝helped，沒人管＝ignored
const REG = `(() => { const D = window.SHL_DATA, EVT = window.SHL_EVT;
  D.EVT_BIG.t_big = { name: '測試大事', when: { kind: 'random', towns: ['huiyao'], p: { base: 1, cap: 1 } }, init: { join: 0 },
    stages: [ { k: 'omen', name: '前兆', days: 2, fx: [{ k: 'rumor' }] },
              { k: 'peak', name: '高峰', days: 3, fx: [{ k: 'off', P: -2 }], acts: ['t_help'] },
              { k: 'after', name: '收尾', days: 2, fx: [] } ],
    ends: [ { k: 'helped', name: '有人出力', if: { joinGe: 1 }, fx: [{ k: 'favor', n: 5 }, { k: 'off', P: 1, days: 10 }], line: '{town}{name}收場，你出了 {join} 次力。' },
            { k: 'ignored', name: '沒人管', if: {}, fx: [{ k: 'off', P: -1, days: 10 }] } ],
    rumor: { omen: '聽說{town}最近不太平。' }, notice: { board: true, map: 'n_dyn_ruin', rumorTowns: 'all' }, fn: 't_big' };
  D.EVT_ACTS.t_help = { label: '幫忙', note: '1 小時', where: { bldType: ['board'] }, h: 1, daily: true, fx: [{ k: 'add', d: { join: 1 } }], done: '你幫了一個時辰。' };
  EVT.FN.t_big = { view: (e) => '出力 ' + e.d.join + ' 次' }; })();`;
const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, DY = window.SHL_DYN, EVT = window.SHL_EVT, TM = G.Time; const S = G.state;'
  + 'const day = (d) => { S.t = (d - 1) * 1440; G._debug.newDay(d); };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForFunction(() => window.SHL && window.SHL_EVT);

  // ================= 1. 26 件歸級（3.2） =================
  const a1 = await ev(page, `const DEF = DY.EVDEF, t = {}; Object.keys(DEF).forEach((k) => (t[k] = DEF[k].tier)); D.DYN_EVENTS.forEach((e) => (t[e.id] = e.tier));
    Object.keys(t).forEach((k) => { if (/^kid_/.test(k)) delete t[k]; }); // DEV-CHILD 的 K1–K5（SPEC-CHILD 3.3）不在 SPEC-EVT 3.2 的 26 件裡
    ['ev_famine', 'ev_corpse', 'ev_fire', 'ev_star_fair', 'ev_quack', 'ev_boar', 'ev_collapsed'].forEach((k) => delete t[k]); // DEV-EVT-d 第一批（tests/e2e-devevtd.js 驗）
    const n = { s: 0, m: 0 }; Object.keys(t).forEach((k) => { n[t[k]] = (n[t[k]] || 0) + (k === 'fest_12' ? 4 : 1); });
    return { t, n, big: Object.keys(D.EVT_BIG).join() };`);
  const WANT = { ev_caravan: 's', ev_escort_raid: 's', ev_deserter: 's', ev_lost_herbalist: 's', ev_bonepicker: 's', ev_theft: 's', ev_brawl: 's', wx_typhoon_prep: 's', wx_road_block: 's', fac_arms_rush: 's', fac_beast_claim: 's', cal_spring_hands: 's',
    ev_refugee_surge: 'm', ev_med_short: 'm', ev_levy: 'm', wx_frostbite: 'm', wx_redfog_lockdown: 'm', fac_kiln_tax: 'm', fac_patrol_clash: 'm', fac_rite_disrupt: 'm', rit_kiln: 'm', fest_12: 'm', cal_winter_stock: 'm' };
  // 3.2 的表逐件數是小 12、中 14（十二神祭算 4 件）；3.2 末尾與第 0 節寫的「13、13」是規格的筆誤，這裡照表
  check('[驗收 1] 既有 26 件都有 tier，照 3.2 的表：小 12、中 14（十二神祭算 4 件）', Object.keys(WANT).every((k) => a1.t[k] === WANT[k]) && Object.keys(a1.t).length === 23 && a1.n.s === 12 && a1.n.m === 14, a1.n);
  check('[範圍] 正式資料 D.EVT_BIG：時疫（DEV-EVT-b）與三級大會（DEV-FEST）', a1.big === 'plague,fest_local,fest_shan,fest_world', a1.big);

  // ================= 2. 分級節流（4.4） =================
  // 所有城內、勢力事件的機率都強制成 1（forced 拿掉），跑 120 日：中事件灰窯原同時 ≤ 2、每鎮 ≤ 1、每日新生 ≤ 1；小＋中 ≤ 5
  const a2 = await ev(page, `const DEF = DY.EVDEF, keep = {}; G._debug.setNoise(true); DY.clearAll();
    Object.keys(DEF).forEach((k) => { if (DEF[k].src === 'town' || DEF[k].src === 'fac') { keep[k] = [DEF[k].check, DEF[k].forced]; DEF[k].check = (tid) => (tid === 'site' ? 0 : 1); delete DEF[k].forced; } });
    const r = { mMax: 0, mTown: 0, tot: 0, mNew: 0, starts: { s: 0, m: 0 }, cd15: 0 }, last = {};
    for (let d = 2; d <= 121; d++) { S.t = (d - 1) * 1440; DY.evTick(d);
      const open = S.dyn.ev.filter((e) => e.state === 'open' && (e.src === 'town' || e.src === 'fac')), M = open.filter((e) => DEF[e.key].tier === 'm');
      r.mMax = Math.max(r.mMax, M.length); r.tot = Math.max(r.tot, open.length);
      ['huiyao', 'duyin'].forEach((t) => { r.mTown = Math.max(r.mTown, M.filter((e) => e.town === t).length); });
      const born = open.filter((e) => e.born === d); born.forEach((e) => { r.starts[DEF[e.key].tier]++; const k = e.key + '@' + e.town; if (DEF[e.key].tier === 'm' && last[k] && d - last[k] < 15) r.cd15++; last[k] = d; });
      r.mNew = Math.max(r.mNew, born.filter((e) => DEF[e.key].tier === 'm').length); }
    // 大事件期間：受影響的鎮不生新的中事件
    DY.clearAll(); EVT.X().big = []; const b = EVT.start('dummy', 'huiyao'); ${REG.replace(/`/g, '')}
    const e = EVT.start('t_big', 'huiyao', 200); r.bigMid = 0; r.bigOn = EVT.affects('huiyao') && !EVT.affects('duyin');
    for (let d = 200; d <= 204; d++) { S.t = (d - 1) * 1440; DY.evTick(d); r.bigMid += S.dyn.ev.filter((x) => x.born === d && x.town === 'huiyao' && DEF[x.key].tier === 'm').length; }
    // 小事件機率 ×0.5：只留 T2、T5 各 0.05，每天清掉進行中與冷卻，數 2000 日新生幾件
    Object.keys(DEF).forEach((k) => { if (keep[k]) DEF[k].check = () => 0; }); DEF.ev_theft.check = () => 0.05; DEF.ev_brawl.check = () => 0.05;
    const count = () => { let n = 0; for (let d = 1000; d < 3000; d++) { S.dyn.ev = []; S.dyn.evCd = {}; S.t = (d - 1) * 1440; DY.evTick(d); n += S.dyn.ev.filter((x) => x.town === 'huiyao' && x.born === d && (x.key === 'ev_theft' || x.key === 'ev_brawl')).length; } return n; };
    r.smallBig = count(); EVT.X().big = []; r.smallNo = count();
    Object.keys(keep).forEach((k) => { DEF[k].check = keep[k][0]; if (keep[k][1]) DEF[k].forced = keep[k][1]; });
    delete D.EVT_BIG.t_big; DY.clearAll(); r.dummy = b; r.C = DY.EVC; return r;`);
  check('[驗收 2] 強制生事件 120 日：中事件灰窯原同時 ≤ 2、每鎮 ≤ 1、每日新生 ≤ 1；小＋中 ≤ 5；同事件同鎮 15 日冷卻', a2.mMax === 2 && a2.mTown === 1 && a2.mNew === 1 && a2.tot <= 5 && a2.tot >= 4 && a2.cd15 === 0 && a2.starts.m > 5 && a2.starts.s > 5, a2);
  check('[驗收 2] 大事件期間：受影響的鎮不生新的中事件；小事件機率 ×0.5（2000 日：' + a2.smallBig + ' 對 ' + a2.smallNo + '）', a2.bigOn && a2.bigMid === 0 && Math.abs(a2.smallBig / a2.smallNo - 0.5) < 0.1 && a2.dummy === null, a2);
  check('[4.4] 節流常數：中事件同時 2、每鎮 1、封頂 0.15、冷卻 15；小＋中 5', a2.C.mMax === 2 && a2.C.mPerTown === 1 && a2.C.mDayCap === 0.15 && a2.C.mCd === 15 && a2.C.totalMax === 5, a2.C);

  // ================= 3. 階段機：每階段的天數照資料；存檔讀回後不變 =================
  await page.evaluate(REG);
  const a3 = await ev(page, `G._debug.setNoise(true); DY.clearAll(); EVT.X().big = []; EVT.X().cd = {}; EVT.X().hist = [];
    const seen = []; G.onEvent((id, x) => { if (/^evt\\./.test(id)) seen.push(id + ':' + (x.to !== undefined ? x.to : x.result || '')); });
    const st = []; for (let d = 2; d <= 5; d++) { day(d); const e = EVT.live()[0]; st.push(e ? e.stage : '-'); }
    const e = EVT.live()[0]; S.loc = 'huiyao'; S.scene = 'town'; G.save();
    return { st, e: JSON.parse(JSON.stringify(e)), seen, n: EVT.live().length };`);
  check('[驗收 3] 機率 1 時第一個日結就生；第 2–3 日前兆、第 4 日起高峰（階段 0,0,1,1）', a3.st.join() === '0,0,1,1' && a3.e.born === 2 && a3.e.until === 8 && a3.e.stageDay === 4 && a3.seen.join() === 'evt.start:,evt.stage:1', a3);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForFunction(() => window.SHL && window.SHL_EVT); await page.evaluate(REG);
  const a3b = await ev(page, `const e = EVT.live()[0]; const r = { e: JSON.parse(JSON.stringify(e || null)) };
    const st = []; for (let d = 6; d <= 9; d++) { day(d); const x = EVT.live()[0]; st.push(x ? x.stage : '-'); } r.st = st; r.hist = EVT.X().hist.slice(); return r;`);
  check('[驗收 3] 存檔讀回：階段、階段起日、到期日、數字都不變', JSON.stringify(a3b.e) === JSON.stringify(a3.e), { before: a3.e, after: a3b.e });
  check('[驗收 3] 高峰 3 日（第 4–6 日）、收尾 2 日（第 7–8 日）、第 9 日結束；沒人管＝ignored，S.evt.hist 一行', a3b.st.join() === '1,2,2,-' && a3b.hist.length === 1 && a3b.hist[0].result === 'ignored' && a3b.hist[0].day === 9 && /灰窯鎮測試大事落幕（沒人管）/.test(a3b.hist[0].line), a3b);

  // ================= 2（續）. 大事件同時 1 件；隨機大事件結束後 20 日內不生 =================
  const a2c = await ev(page, `const starts = []; G.onEvent((id, x) => { if (id === 'evt.start') starts.push(G.dayOf(S.t)); });
    for (let d = 10; d <= 30; d++) day(d);
    const x = EVT.X(), r = { starts: starts.slice(), cd: x.cd['big@any'] };
    // 同時 1 件：進行中再加一件機率 1 的，不生
    D.EVT_BIG.t_big2 = Object.assign({}, D.EVT_BIG.t_big, { name: '另一件', when: { kind: 'random', towns: ['duyin'], p: { base: 1, cap: 1 } } });
    day(31); r.conc = EVT.live().map((e) => e.key); delete D.EVT_BIG.t_big2; return r;`);
  check('[驗收 2] 第 9 日結束後 20 日內（第 10–29 日）不生隨機大事件，第 30 日才生下一件；進行中另一件機率 1 的也不生（同時 ≤ 1）', a2c.cd === 29 && a2c.starts[0] === 30 && a2c.starts.length === 1 && a2c.conc.length === 1 && a2c.conc[0] === 't_big', a2c);

  // ================= 4. 告知：告示卡、街上告示、地圖角標、記事「大事」頁；傳聞 =================
  const a4 = await ev(page, `const e = EVT.live()[0]; const r = { stage: e.stage };
    r.wOmen = (EVT.rumorOf() || {}).w;
    const n0 = S.rumors.length; const ro = EVT.rumorOf(); const rr = EVT.rumor(ro, G._debug.addRumor); r.rumor = { kind: rr.kind, node: rr.node, text: rr.text, again: EVT.rumorOf() };
    S.rumors = S.rumors.filter((x) => x !== rr);
    S.t = 30 * 1440 + 9 * 60; K.enterNode('huiyao'); G.setTab('hy_board'); G._k.emit(); window.SHL_BP.go('quest'); // UI-D：鎮衙還有行會／地方／官府卡，先出小面板，照點委託榜那張卡
    r.card = (document.querySelector('[data-testid=evt-board-' + e.id + ']') || {}).textContent || '';
    r.cardFirst = !!document.querySelector('[data-testid=quest-grid] > [data-testid^=evt-board-]:first-child');
    G.setTab(''); G._k.emit(); r.note = (document.querySelector('[data-testid=dyn-note]') || {}).textContent || '';
    K.enterNode('duyin'); G._k.emit(); r.noteDy = (document.querySelector('[data-testid=dyn-note]') || {}).textContent || '';
    r.pt = DY.mapPoints().filter((p) => p.state === 'evt').map((p) => ({ id: p.id, icon: p.icon, dx: Math.round((p.x - D.NODES.huiyao.x) * 10) / 10, dy: Math.round((p.y - D.NODES.huiyao.y) * 10) / 10, tip: p.tip }));
    return r;`);
  check('[驗收 4] 前兆階段打聽的 evt 題材權重 30 ×3 ＝ 90；傳聞指向事件那鎮、用資料裡的前兆文字；一件只出一則', a4.stage === 0 && a4.wOmen === 90 && a4.rumor.kind === 'evt' && a4.rumor.node === 'huiyao' && a4.rumor.text === '聽說灰窯鎮最近不太平。' && a4.rumor.again === null, a4);
  check('[驗收 4] 委託板最上面有告示卡（事件名、第幾階段、還剩幾天、關鍵數字），不佔每日 3 張', a4.cardFirst && /測試大事/.test(a4.card) && /第 1\/3 階段・前兆/.test(a4.card) && /還剩 \d+ 天/.test(a4.card) && /出力 0 次/.test(a4.card), a4.card);
  check('[驗收 4] 街上告示：大事件排第一；別鎮也看得到（rumorTowns all）', /^告示：〔大事〕測試大事/.test(a4.note) && /〔大事〕測試大事（灰窯鎮）/.test(a4.noteDy), [a4.note, a4.noteDy]);
  check('[驗收 4] 地圖角標：DYN.mapPoints() 多一個 state evt 的點，在鎮的右上、用既有圖示 n_dyn_ruin', a4.pt.length === 1 && a4.pt[0].icon === 'n_dyn_ruin' && a4.pt[0].dx > 0 && a4.pt[0].dy < 0 && /灰窯鎮・測試大事/.test(a4.pt[0].tip), a4.pt);
  // 地圖畫面上真的畫出來
  await ev(page, `S.loc = 'huiyao'; K.enterNode('huiyao'); G.toMap(); G._k.emit();`);
  await page.waitForTimeout(300);
  const a4m = await page.evaluate(() => { const e = window.SHL_EVT.live()[0]; const el = document.querySelector('[data-testid="spt-evt-' + e.id + '"]'); return { has: !!el, html: el ? el.innerHTML.slice(0, 60) : '' }; });
  check('[驗收 4] 世界地圖上畫出角標（spt-evt-…）', a4m.has && /ic-n_dyn_ruin/.test(a4m.html), a4m);
  await shot(page, 'devevt-03-map-badge.png');
  // 參與：高峰在委託板「幫忙」→ 結局 helped、好感鉤子 +5、ΔP* +1 十日
  const a4b = await ev(page, `K.enterNode('huiyao'); const e = EVT.live()[0]; const r = {};
    for (let d = 32; d <= 33; d++) day(d); r.stage = e.stage;
    S.t = 33 * 1440 + 9 * 60 - 1440; K.enterNode('huiyao'); G.setTab('hy_board'); const L = DY.bldList('hy_board').filter((a) => /〔測試大事〕/.test(a.label)); r.acts = L.map((a) => a.label + '/' + a.off);
    DY.openBld(); G.eventChoose(e.id + ':t_help'); r.res = S.event.result; G.eventDone(); r.join = e.d.join;
    r.again = DY.bldList('hy_board').find((a) => /〔測試大事〕/.test(a.label)).off;
    const offOf = () => { const M = DY.X().mods, keep = M.slice(); const a = DY.recompute().P.huiyao; DY.X().mods = M.filter((m) => m.k !== 'evtOff'); const b = DY.recompute().P.huiyao; DY.X().mods = keep; DY.recompute(); return Math.round((a - b) * 100) / 100; };
    r.offPeak = offOf();
    S.overlay = 'journal'; S.journalTab = 'npc'; G._k.emit(); r.jLive = (document.querySelector('[data-testid=evt-live-' + e.id + ']') || {}).textContent || '';
    S.overlay = null; const FV = window.SHL_FAVOR, h0 = EVT.X().favorHook.huiyao || 0, f0 = FV ? FV.of('huiyao') : 0;
    for (let d = 34; d <= 37; d++) day(d);
    r.hist = EVT.X().hist.slice(-1)[0]; r.hook = (EVT.X().favorHook.huiyao || 0) - h0; r.offAfter = offOf(); r.favor = !!FV; r.fav = FV ? FV.of('huiyao') - f0 : 0;
    S.overlay = 'journal'; S.journalTab = 'npc'; G._k.emit(); r.jHist = (document.querySelector('[data-testid=evt-hist]') || {}).textContent || '';
    return r;`);
  check('[驗收 3] 參與：高峰在委託板多一個〔測試大事〕幫忙（每日一次）；做了以後數字 +1、ΔP* −2 生效', a4b.stage === 1 && a4b.acts.length === 1 && /false$/.test(a4b.acts[0]) && /幫了一個時辰/.test(a4b.res) && a4b.join === 1 && a4b.again === true && a4b.offPeak === -2, a4b);
  check('[驗收 4] 記事世間誌頁上方的「大事」看得到進行中的事件', /灰窯鎮・測試大事/.test(a4b.jLive) && /高峰/.test(a4b.jLive), a4b.jLive);
  check('[驗收 3、4] 有人出力的結局 helped：S.evt.hist 一行、世間誌「大事」看得到；好感 +5 交給 SHL_FAVOR（不受每日上限），沒有它時記在 S.evt.favorHook；ΔP* +1 十日', a4b.hist.result === 'helped' && a4b.hist.line === '灰窯鎮測試大事收場，你出了 1 次力。' && /你出了 1 次力/.test(a4b.jHist) && (a4b.favor ? a4b.fav === 5 && a4b.hook === 0 : a4b.hook === 5) && a4b.offAfter === 1, a4b);
  if (WANT_SHOTS) {
    await ev(page, `S.overlay = null; EVT.X().cd = {}; day(60); day(61); day(63); S.t = 62 * 1440 + 10 * 60; K.enterNode('huiyao'); G.setTab('hy_board'); G._k.emit();`);
    await shot(page, 'devevt-01-board.png');
    await ev(page, `G.setTab(''); G._k.emit();`); await shot(page, 'devevt-02-street-note.png');
    await ev(page, `S.overlay = 'journal'; S.journalTab = 'npc'; G._k.emit();`); await shot(page, 'devevt-04-journal.png');
    await ev(page, `S.overlay = null; G._k.emit();`);
  }

  // ================= 5. law.deed、quest.claimed =================
  const a5 = await ev(page, `const got = []; const f1 = (x) => got.push(['law.deed', x]), f2 = (x) => got.push(['quest.claimed', x]); TM.on('law.deed', f1); TM.on('quest.claimed', f2);
    S.overlay = null; S.event = null; S.t = 70 * 1440 + 9 * 60; K.enterNode('huiyao');
    window.SHL_LAW.act('alms', { seen: true });
    const q = { id: 'qtest', town: 'huiyao', kind: 'collect', fixed: false, prog: 0, status: 'active', item: 'herb_zx', need: 1, g: '草', ic: 'herb_zx', title: '收購止血草 ×1', reward: 10, due: 99 };
    S.quests.push(q); G._debug.addItem({ k: 'herb_zx', n: 1 }); G.setTab('hy_board'); G.questAct('qtest');
    return { got: JSON.parse(JSON.stringify(got)), st: q.status };`);
  const deed = a5.got.find((g) => g[0] === 'law.deed'), qc = a5.got.find((g) => g[0] === 'quest.claimed');
  check('[驗收 5] law.deed 會發，帶 id、seen、dk、loc（bld、road、victim 欄位都在）', deed && deed[1].id === 'alms' && deed[1].seen === true && deed[1].loc === 'huiyao' && deed[1].dk > 0 && ['bld', 'road', 'victim'].every((k) => k in deed[1]), deed);
  check('[驗收 5] quest.claimed 交付委託時會發，帶 id、seen、town', a5.st === 'claimed' && qc && qc[1].id === 'qtest' && qc[1].seen === true && qc[1].town === 'huiyao', qc);

  // ================= 頻率：腳本玩家每日新事（SPEC-EVT 9.1：0.70–0.85；DEV-EVT-d、DEV-FEST 加了中小事件與大會後，上限照待驗算第 1 項：不超過 0.9） =================
  const sim = require('../tools/sim_dyn.js');
  await page.goto(base + 'index.html?seed=1&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForFunction(() => window.SHL && window.SHL_EVT);
  const WK = await page.evaluate(sim.pageWalker, { seeds: 6, days: 120 });
  check('[驗收 1] tools/sim_dyn.js walker（6 seed × 120 日）每日新事 0.70–0.90；小 2–3 日一件、中 4–6 日一件', WK.perDay >= 0.7 && WK.perDay <= 0.9 && WK.daysPerTier.s >= 2 && WK.daysPerTier.s <= 3 && WK.daysPerTier.m >= 4 && WK.daysPerTier.m <= 6, WK);

  check('console 0 error', errs.length === 0, errs.slice(0, 5));
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  await browser.close(); srv.close();
  process.exit(fail ? 1 : 0);
})();
