/* 《山海錄》DEV-GUIDE-b 開局與里程碑 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devguideb.js [--shots]
 *   --shots  另存截圖（1280×720、deviceScaleFactor 2）存到 docs/evidence/shots-devguide-b/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-GUIDE.md 3.5（標題、醒來面板、眼下、三件事提醒、退場）、3.6（里程碑、墓誌銘）、3.7（三檔、跨局）、第 6 節（標題與說明頁第一屏）、
 *   第 8 節驗收 1（改用腳本：照「眼下」點下去走新開局的頭幾步，每一步都指得到、去得了）、7、8、11；待驗算 7（存檔大小）。
 * 跨局鑰匙 localStorage「shanhailu.guide」：測完清掉。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const WANT_SHOTS = process.argv.includes('--shots'); // DEV-FIX-PLAY：不帶就不覆寫版控裡的截圖（照 e2e-worldmap.js）
const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devguide-b');
const SEED = 20261201;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
const PRE = 'const G = window.SHL, S = G.state, K = G._k, D = window.SHL_DATA, GD = window.SHL_GUIDE, NW = window.SHL_GUIDE_NOW, TM = G.Time, W = D.GUIDE.WAYS;'
  + 'const at = (d, h) => { S.t = (d - 1) * 1440 + (h === undefined ? 10 : h) * 60; };'
  + 'const q = (t) => document.querySelector("[data-testid=" + t + "]");'
  + 'const lines = () => NW.list().map((x) => x.text + (x.go ? "→" + x.go.node + (x.go.bld ? "/" + x.go.bld : "") : "") + (x.warn ? "!" : "")).join("｜");'
  // 一個提示「指得到、去得了」：地點已在地圖上、路沒斷；指到建築的，建築在那個地點；不是暗路
  + 'const reach = (x) => { if (!x) return "none"; if (x.open || !x.go) return "page"; const g = x.go; if (!K.known(g.node)) return "unknown " + g.node; if (g.bld && D.BUILDINGS[g.bld].place !== g.node) return "bld " + g.bld; if (g.node !== S.loc) { const p = G.travelPreview(g.node); if (!p || p.blocked) return "blocked " + g.node; } return "ok"; };'
  + 'const DARK = /偷|扒|劫|黑市|黑攤|鬼市|綁|販|迷昏|蒙汗|盜墓|挖墳|邪/;';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  if (WANT_SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const shot = (n) => (WANT_SHOTS ? page.screenshot({ path: path.join(SHOTS, n) }) : null);
  const URL = base + 'index.html?seed=' + SEED + '&fresh=1&fx=0&walk=0';

  // ================= 1. 標題（3.5.1、第 6 節） =================
  await page.goto(URL);
  await page.evaluate(() => localStorage.removeItem('shanhailu.guide'));
  await page.goto(URL);
  await page.waitForSelector('[data-testid=origin]');
  const t1 = await ev(page, `const r = {}; r.sub = document.querySelector('.osub').innerHTML; r.want = D.GUIDE.INTRO.title[D.GUIDE.INTRO.pick];
    r.dimL = getComputedStyle(document.getElementById('col-left')).opacity; r.dimR = getComputedStyle(document.getElementById('col-right')).opacity; return r;`);
  await shot('devguideb-01-title.png');
  check('[3.5.1、6.3] 標題副標換成介紹詞第一個候選（D.GUIDE.INTRO.pick 一處好換）', t1.sub === t1.want && /墓碑/.test(t1.sub), t1.sub);
  check('[3.5.1] 標題頁左右欄變暗（透明度 0.35）', t1.dimL === '0.35' && t1.dimR === '0.35', t1);
  await page.click('[data-testid=origin-drifter]');
  const t1b = await ev(page, `return getComputedStyle(document.getElementById('col-right')).opacity;`);
  check('[3.5.1] 取名頁左右欄也變暗', t1b === '0.35', t1b);

  // ================= 2. 醒來面板（3.5.2） =================
  await page.click('[data-testid=btn-name-confirm]');
  await page.waitForSelector('[data-testid=gd-wake]');
  const w1 = await ev(page, `const r = {}; r.who = q('gd-wake-who').textContent; r.head = document.querySelector('.gd-wake h2').textContent;
    r.worry = Array.from(document.querySelectorAll('[data-testid^=gd-worry-]')).map((x) => x.textContent); r.lives = Array.from(document.querySelectorAll('[data-testid^=gd-life-]')).map((x) => x.textContent);
    r.dim = getComputedStyle(document.getElementById('col-right')).opacity;
    r.all = q('gd-wake').textContent; r.dark = DARK.test(r.all); r.kid = D.GUIDE.NEVER_KID.some((k) => r.all.includes(k));
    // 每一件都點得下去：地點在地圖上、路沒斷、建築在那裡
    r.reach = D.GUIDE.WAKE.worry.concat(D.GUIDE.WAKE.lives).map((x) => reach({ go: x.go }));
    r.heard = ['yi_cai', 'jiang_ore'].map((i) => S.guide.h[i] && S.guide.h[i][1]);
    // redoA1-6：原本量說書人（灰窯街中央）；說書人拿掉了，街上有名字的只剩老礦工（開局春天白天在下礦）：季節先關掉讓他上街再量，量完開回來
    G._debug.season(false); K.emit(); r.wake2 = !!q('gd-wake'); r.noStory = !document.querySelector('[data-testid=npc-np_story]');
    const sc = document.querySelector('[data-testid=npc-np_miner]'); const wk = q('gd-wake').getBoundingClientRect(); const st = sc.getBoundingClientRect();
    r.clear = st.right <= wk.left || st.bottom <= wk.top; G._debug.season(true); K.emit(); r.wk = S.guide.wk; r.goal = NW.goalsOpen();
    return r;`);
  await shot('devguideb-02-wake.png');
  check('[3.5.2] 取名確定後中欄出「醒來」面板：你是誰、在哪、身上有什麼（從存檔讀）', /第 1 日/.test(w1.head) && /沈衡/.test(w1.who) && /平民/.test(w1.who) && /灰窯鎮/.test(w1.who) && /60兩/.test(w1.who.replace(/\s/g, '')) && /乾餅 ×2/.test(w1.who) && /金創藥水 ×2/.test(w1.who), w1.who);
  check('[3.5.2] 三件事（吃、住、錢）＋六條活法的第一步，每一件都指向地點（goText 產生的地名）', w1.worry.length === 3 && w1.lives.length === 6 && w1.worry.concat(w1.lives).every((t) => /→ \S/.test(t)), w1.worry.concat(w1.lives));
  check('[8 驗收 1] 醒來面板每一件都指得到、去得了（地點已知、路沒斷、建築在那裡）', w1.reach.every((x) => x === 'ok'), w1.reach);
  check('[3.5.2、硬性規定] 醒來面板沒有暗路、沒有孩童字', !w1.dark && !w1.kid, w1.all.slice(0, 80));
  check('[3.5.2] 不點也記成聽說，來源「醒來時想到的」（已登記的 yi_cai、jiang_ore）', w1.heard.every((x) => x === 'wake'), w1.heard);
  // 2026-12-06 鎮上只有斜視角：老礦工照斜視角自己的路線走、鏡頭跟著主角，位置不固定；面板放在中欄右半是照平面圖上他的位置排的，「不蓋住老礦工」改不成同一個意思，這一項拿掉（另報）
  check('[3.5.2] 開局後醒來面板還在（季節切換重畫也在）、沒有說書人；開局後左右欄恢復', w1.wake2 && w1.noStory && w1.dim === '1', w1);
  // 點一條活法：記成打算、設目的地、打開地圖
  const w2 = await ev(page, `q('gd-life-0').click(); const r = { plan: S.guide.plan, dest: S.dest, scene: S.scene, wk: S.guide.wk };
    K.enterNode('huiyao'); K.commit(); r.again = !!q('gd-wake'); r.lines = lines(); return r;`);
  check('[3.5.2、Q3 甲] 點「採藥」：記成打算、目的地設到青霧藥林、打開地圖；面板收起，回到街上不再出', w2.plan === 0 && w2.dest === 'qingwu' && w2.scene === 'map' && w2.wk === 2 && !w2.again, w2);
  check('[3.5.3] 眼下第一件：天黑前找個地方睡 → 老窯客棧；第二件：開局那張委託', /^天黑前找個地方睡。→huiyao\/hy_inn｜灰髯狼 0\/3→kugu$/.test(w2.lines), w2.lines);

  // ================= 3. 照「眼下」走頭幾步（驗收 1 改用腳本） =================
  await ev(page, `G.setOverlay(null); return 1;`);
  await shot('devguideb-03-now-goal.png');
  const walk = await ev(page, `const r = { steps: [] }; const step = (tag) => { const L = NW.list(); r.steps.push(tag + '：' + lines() + '［' + L.map(reach).join(',') + '］'); return L; };
    const go = (i) => { q('gd-now-' + i).click(); };
    const arrive = () => { const to = S.dest; if (!to) return; G.travel(); if (S.loc !== to || S.combat || S.event) { const b = S.destBld; S.combat = null; S.event = null; S.destBld = b; K.enterNode(to); K.commit(); } };
    // 1 天黑前找個地方睡：點下去＝打開同一鎮的客棧
    step('開局'); go(0); r.tab1 = S.townTab; r.open1 = G.isOpen(S.townTab, S.t);
    G.service('rest'); K.commit(); r.g1 = S.guide.gd[1]; r.log1 = S.log.some((l) => /昨晚總算沒睡在路邊/.test(l.text));
    G.setTab(null); K.commit();
    // 2 找一條能吃飯的路＋委託：點委託那一行＝地圖目的地設到枯骨獸徑
    let L = step('睡過'); const qi = L.findIndex((x) => /灰髯狼/.test(x.text)); r.qi = qi; go(qi); r.dest2 = S.dest; r.scene2 = S.scene;
    arrive(); r.at2 = S.loc; for (let i = 0; i < 3; i++) K.questProgress('kill', 'wolf'); K.commit();
    // 委託達成：眼下換成「交」，指回灰窯鎮衙
    L = step('打完狼'); r.hand = L[0] && L[0].text; go(0); r.dest3 = S.dest; r.bld3 = S.destBld; arrive(); r.tab3 = S.townTab; if (!G.isOpen('hy_board', S.t)) { at(K.dayOf(S.t) + 1, 9); G.setTab(null); G.setTab('hy_board'); r.waited = 1; } r.open3 = G.isOpen('hy_board', S.t);
    G.questAct('b_wolf'); K.commit(); r.g2 = S.guide.gd[2]; r.mile = S.guide.mile.roam_1;
    G.setTab(null); K.commit();
    L = step('交了委託'); r.after = L.length; r.afterReach = L.map(reach);
    // 點每一行都不會指向沒開放或去不了的地方
    r.allReach = r.steps.every((s) => !/unknown|blocked|bld /.test(s));
    return r;`);
  console.log('INFO  照眼下走：\n      ' + walk.steps.join('\n      '));
  check('[8 驗收 1] 小目標 1：點「天黑前找個地方睡」打開灰窯客棧（營業中）；睡一晚就做到、日誌一行', walk.tab1 === 'hy_inn' && walk.open1 && walk.g1 >= 1 && walk.log1, walk);
  check('[8 驗收 1] 委託那一行：目的地設到枯骨獸徑（打開地圖、不自動走），走得到', walk.dest2 === 'kugu' && walk.scene2 === 'map' && walk.at2 === 'kugu', walk);
  check('[8 驗收 1] 委託達成：眼下換成「交「灰髯狼」」，點下去目的地設回灰窯鎮、到了直接打開鎮衙（打烊時等到隔天開門再交）', walk.hand === '交「灰髯狼」' && walk.dest3 === 'huiyao' && walk.bld3 === 'hy_board' && walk.tab3 === 'hy_board' && walk.open3, walk);
  check('[3.5.3] 交出委託＝小目標 2「找一條能吃飯的路」做到；里程碑「交出第一張委託」', walk.g2 >= 1 && walk.mile >= 1, walk);
  check('[8 驗收 1] 走完每一步「眼下」都還有一兩件，而且全部指得到、去得了', walk.after >= 1 && walk.afterReach.every((x) => x === 'ok' || x === 'page') && walk.allReach, walk.steps);

  // ================= 4. 三件事的提醒（3.5.4）、可交的委託、收起 =================
  const n1 = await ev(page, `const r = {}; at(4, 10); K.enterNode('huiyao'); S.pack.forEach((x, i) => { if (x && x.k !== 'eq' && D.ITEMS[x.k].use && D.ITEMS[x.k].use.food) S.pack[i] = null; }); S.food = 15; K.commit();
    r.lines = lines(); r.red = !!document.querySelector('.gd-ln.warn'); r.rm = S.guide.rm.food;
    return r;`);
  await shot('devguideb-04-now-warn.png');
  const n2 = await ev(page, `const r = {}; q('gd-now-0').click(); r.tab = S.townTab; G.setTab(null);
    G._debug.addItem({ k: 'bread', n: 1 }); K.commit(); r.off = lines(); S.pack.forEach((x, i) => { if (x && x.k === 'bread') S.pack[i] = null; }); K.commit(); r.again = lines();
    at(5, 10); K.commit(); r.next = lines(); S.food = 80; K.commit();
    // 錢：第 3 日以後、銀兩 < 15、沒有身分、沒有委託
    S.quests.forEach((x) => { if (x.status === 'active' || x.status === 'done') x.status = 'open'; }); S.silver = 10; K.commit(); r.money = lines(); S.silver = 60; K.commit();
    return r;`);
  check('[3.5.4] 吃：飽食到留意檔、身上沒吃的 → 眼下第一行換成紅字「肚子空了」，點下去打開客棧', /^肚子空了，身上沒吃的。→huiyao\/hy_inn!/.test(n1.lines) && n1.red && n2.tab === 'hy_inn', [n1, n2.tab]);
  check('[3.5.4] 條件解除就換回來；同一種同一日不再出，隔日再出', !/肚子空了/.test(n2.off) && !/肚子空了/.test(n2.again) && /肚子空了/.test(n2.next), n2);
  check('[3.5.4] 錢：第 3 日以後、銀兩 < 15、沒有身分也沒有委託 → 「錢快見底了」指向委託板', /^錢快見底了。→huiyao\/hy_board!/.test(n2.money), n2.money);
  const n3 = await ev(page, `const r = {}; const qq = S.quests.find((x) => x.kind === 'kill' && x.status === 'open') || S.quests.find((x) => x.status === 'open'); qq.status = 'active'; qq.prog = qq.need; qq.status = qq.kind === 'collect' ? 'active' : 'done'; K.commit();
    r.lines = lines(); r.box = q('gd-now') && q('gd-now').textContent; r.n = document.querySelectorAll('#col-right .jent[data-testid], #col-right .jent[data-a=journal]').length;
    return r;`);
  await shot('devguideb-05-now-hand.png');
  const n4 = await ev(page, `const r = {}; q('gd-fold').click(); r.fold = !q('gd-now') && !!q('gd-unfold'); r.jent = document.querySelectorAll('#col-right .jent').length;
    q('gd-unfold').click(); r.back = !!q('gd-now');
    GD.uiAct('opt:1'); r.quiet = !q('gd-now') && NW.list().length === 0; GD.uiAct('opt:2'); r.page = !q('gd-now'); GD.uiAct('opt:0'); r.on = !!q('gd-now');
    G.setJournalTab('way'); G.setOverlay('journal'); r.top = !!q('gd-top-now') && !!q('gd-top-mile') && !!q('gd-top-start'); r.path = q('gd-top-mile').textContent;
    return r;`);
  await shot('devguideb-07-ways-top.png');
  await ev(page, `G.setOverlay('journal'); return 1;`);
  check('[3.5.3] 委託達成時第一件換成「交」那一張（指回交付處）', /^交「/.test(n3.lines), n3);
  check('[3.5.3] 可以收起來：收起時委託標題列一顆「眼下 ▸」、委託回到三格；再點展開', n4.fold && n4.back, n4);
  check('[3.7、Q8 甲] 選單三檔：安靜、只留頁都不出眼下；全開又有', n4.quiet && n4.page && n4.on, n4);
  check('[3.4、3.6] 門路頁最上面：眼下、走過的路（里程碑＋第幾日）、起手（醒來面板的內容，點得下去）', n4.top && /交出第一張委託（第 \d+ 日）/.test(n4.path), n4.path);

  // ================= 5. 暗路不當建議（硬性規定） =================
  const d1 = await ev(page, `const r = {}; S.quests.forEach((x) => { if (x.status === 'done' || x.status === 'active') x.status = 'claimed'; }); GD.hear('yi_hei', 'rumor:np_liu'); S.guide.gd[3] = 1; K.commit();
    r.lines = lines(); r.dark = NW.list().some((x) => x.go && x.go.node === 'heitan'); r.txt = (q('gd-now') || {}).textContent || '';
    return r;`);
  check('[硬性規定] 聽說過的暗路門路（岔口黑攤）不會出現在眼下', !d1.dark && !/偷|扒|劫|黑市|黑攤|鬼市|綁|販|迷昏|蒙汗|盜墓|挖墳|邪/.test(d1.txt), d1);

  // ================= 6. 小目標 3、4 與退場（3.5.3、3.5.6） =================
  const g1 = await ev(page, `const r = {}; delete S.guide.gd[3]; at(31, 10); K.commit(); r.g3 = lines();
    G._debug.addItem({ k: 'ration', n: 5 }); G._debug.addItem({ k: 'ration', n: 5 }); G._debug.addItem({ k: 'wood', n: 5 });
    const warm = Object.keys(D.BASES).find((b) => D.BASES[b].warm > 0); r.warm = warm; if (warm) G._debug.addItem(G._debug.newEq(warm)); K.commit(); r.d3 = S.guide.gd[3];
    at(86, 10); K.commit(); r.g4 = lines(); at(121, 10); K.commit(); r.d4 = S.log.some((l) => /第一個冬天過去了/.test(l.text)) ? 121 : 0; r.ret = S.guide.ret; r.gone = ['gd', 'rm', 'plan', 'wk'].every((k) => S.guide[k] === undefined); r.box = !!q('gd-now'); r.mile = S.guide.mile.live_3;
    return r;`);
  check('[3.5.3] 小目標 3「攢點過冬的底子」第 31 日出現；乾糧 10、柴 5、一件厚衣就做到', /攢點過冬的底子/.test(g1.g3) && (g1.warm ? g1.d3 === 31 : true), g1);
  check('[3.5.3、3.5.6] 小目標 4「活過第一個冬天」第 86 日出現；活到第 121 日做到，眼下退場；里程碑「活過第一個冬天」', /活過第一個冬天/.test(g1.g4) && g1.d4 === 121 && g1.ret === 1 && g1.gone && !g1.box && g1.mile === 121, g1);

  // ================= 7. 里程碑（3.6）：橫幅、日誌、記事 =================
  const m1 = await ev(page, `const r = {}; const n0 = window.SHL_FEEL.shown.length;
    TM.emit('gather.done', { loc: 'chishi', kind: 'ore', item: 'ore_fe', n: 1 }); TM.emit('heal.cured', { f: 'xuanhu' }); TM.emit('black.steal', { ok: false });
    TM.emit('time.slice', { rest: 'camp' }); TM.emit('law.deed', { id: 'wash' }); K.commit();
    r.banners = window.SHL_FEEL.shown.slice(n0); r.dom = Array.from(document.querySelectorAll('[data-testid=feel-banner]')).map((x) => x.textContent);
    r.mile = Object.keys(S.guide.mile).sort().join(); r.log = S.log.slice(-6).map((l) => l.text).join('｜'); r.an1 = S.guide.mile.an_1;
    return r;`);
  await shot('devguideb-06-mile-banner.png');
  check('[3.6] 第一次做到：記 S.guide.mile、日誌一行、SHL_FEEL.banner 一條（挖礦、治病、露宿、洗贓）', ['jiang_1', 'yi_3', 'live_2', 'an_5'].every((k) => m1.mile.includes(k)) && m1.banners.some((t) => /挖出第一塊礦/.test(t)) && /一生走過的路・治好第一個病人/.test(m1.log) && m1.dom.length > 0, m1);
  check('[3.6] 沒得手的偷竊不算', !m1.an1, m1.an1);
  const m3 = await ev(page, `const r = {}; const RT = window.SHL_ROUTE; r.before = !!S.guide.mile.yi_2;
    S.ident = Object.assign({ main: null, guilds: {}, outer: {}, hist: {}, mainLeft: null, tally: {}, taken: {}, x: {}, pend: {} }, JSON.parse(JSON.stringify(S.ident || {}))); S.ident.guilds.xuanhu = { rank: 0, since: 1, feats: [] };
    r.rank = RT.rankOf('xuanhu'); K.commit(); r.poll = !!S.guide.mile.yi_2; TM.emit('route.join', { f: 'xuanhu', rank: 0 }); K.commit(); r.yi2 = S.guide.mile.yi_2; r.log = S.log.slice(-3).map((l) => l.text).join('｜'); return r;`);
  check('[3.6] 階級類里程碑在入會、升階那一刻記，名稱用現有階名（懸壺社外圍＝採藥人）；直接改存檔的階不算', m3.rank === 0 && !m3.before && !m3.poll && m3.yi2 >= 1 && /一生走過的路・採藥人/.test(m3.log), m3);
  const m2 = await ev(page, `const r = {}; G.setJournalTab('way'); G.setOverlay('journal'); GD.hear('yi_cai', 'self'); K.emit(); r.tag = (q('gd-mtag-yi') || {}).textContent || ''; G.setOverlay('journal'); return r;`);
  check('[3.4、3.6] 門路頁組標題底下寫這條活法走到哪、下一步', /治好第一個病人.*下一步：社徒/.test(m2.tag), m2.tag);

  // ================= 8. 墓誌銘（3.6） =================
  const e2 = await ev(page, `const r = {}; K.die('測試'); K.emit(); r.dead = !!S.dead; r.path = (q('epitaph-path') || {}).textContent || ''; r.quote = (document.querySelector('.ep-quote') || {}).textContent || ''; r.g = S.dead && S.dead.guide;
    r.quoteOk = !!r.g && r.quote.includes(r.g.quote) && Object.values(D.GUIDE.QUOTE).includes(r.g.quote); return r;`);
  await page.evaluate(() => { const b = document.getElementById('feel-banners'); if (b) b.innerHTML = ''; });
  if (e2.dead) await shot('devguideb-08-epitaph.png');
  check('[3.6、8.8] 墓誌銘多一行「一生走過的路」（最多四條，依階數排）；墓前句依走得最遠的活法', e2.dead && /^一生走過的路：/.test(e2.path) && e2.path.split('：')[1].split('・').length <= 4 && e2.quoteOk, e2);

  // ================= 9. 第二輩子、沒走取名頁的開局、舊存檔、存檔大小 =================
  await page.goto(URL);
  await page.waitForSelector('[data-testid=origin]');
  await page.click('[data-testid=origin-drifter]');
  await page.click('[data-testid=btn-name-confirm]');
  await page.waitForSelector('[data-testid=gd-wake]');
  const l2 = await ev(page, `return { again: !!q('gd-wake-again'), lives: GD.key().lives, goal: NW.goalsOpen(), lines: lines() };`);
  check('[3.7] 第二輩子：醒來面板縮成一行「又是新的一世」與「出門」；小目標 1 直接跳過', l2.again && l2.lives >= 2 && !l2.goal.includes(1) && l2.goal.includes(2), l2);
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForSelector('[data-testid=town]');
  const o1 = await ev(page, `K.commit(); return { wake: !!q('gd-wake'), now: !!q('gd-now'), lines: lines() };`);
  check('[交界] 用 ?origin= 跳過取名的開局（既有測試的開場）不出醒來面板，不擋路；第一次結算後眼下照常', !o1.wake && o1.now, o1);
  const o2 = await ev(page, `const r = {}; at(20); K.commit(); G.save(); const w = G.readRaw(); ['gd', 'ret', 'rm', 'mile', 'wk', 'plan', 'fold'].forEach((k) => delete w.state.guide[k]); localStorage.setItem(G.SAVE_KEY, JSON.stringify(w)); return r;`);
  await page.goto(base + 'index.html?fx=0&walk=0');
  await page.waitForSelector('[data-testid=town]');
  const o3 = await ev(page, `const r = {}; K.commit(); r.gd = S.guide.gd; r.goal = NW.goalsOpen(); r.wake = !!q('gd-wake');
    // 待驗算 7：56 條全聽說全做過、40 筆里程碑、回絕 20 條，再加本包的欄位（小目標四個、提醒四種、打算、看過醒來面板、收起）
    // DEV-GUIDE-c：改用實際登記的條目（第一批 56 條＋骰坊 3 條）與各自真的來源字串，不再疊在已經自動聽說的條目上
    const g = GD.X(), ids = Object.keys(W), src = (w) => { const h = w.how || {}; return h.visit ? 'visit:' + h.visit.who : h.rumor ? 'rumor:np_liu' : h.talk ? 'talk:' + h.talk.npc : 'see'; };
    g.h = {}; g.d = {}; g.no = {}; ids.forEach((id, i) => { g.h[id] = [120 + i, src(W[id])]; g.d[id] = 130 + i; if (i < 20) g.no[id] = [100 + i, 2]; });
    g.mile = {}; Object.keys(D.GUIDE.MILE).forEach((id, i) => { g.mile[id] = 100 + i; }); for (let i = Object.keys(g.mile).length; i < 40; i++) g.mile['x_' + i] = 200 + i;
    Object.assign(g, { gd: { 1: 1, 2: 3, 3: 40 }, wk: 2, plan: 3, fold: 1, rm: { food: -100, cold: -101, bed: 102, money: -103 } }); r.sizeLive = JSON.stringify(g).length;
    at(121); K.commit(); r.size = JSON.stringify(g).length; r.keys = Object.keys(g).join(); r.n = ids.length; r.nMile = Object.keys(D.GUIDE.MILE).length; return r;`);
  check('[4.4] 缺本包欄位的舊存檔（第 20 日）讀得進來：跳過小目標 1、不出醒來面板', o3.gd && o3.gd[1] === 0 && !o3.goal.includes(1) && !o3.wake, o3);
    // 上限照 e2e-devguidec 待驗算 7 的定法：56 條時 4,000，門路變多時照條數等比（DEV-14 加了三條後超過 4,000）
  const cap7 = Math.max(4000, Math.ceil(4000 * o3.n / 56));
  check('[待驗算 7] 全部條目全做過、40 筆里程碑、回絕 20 條，加上本包欄位：JSON.stringify(S.guide).length ≤ ' + cap7 + '（56 條時 4,000，照條數等比）', o3.size <= cap7, { size: o3.size, n: o3.n, cap: cap7 });
  console.log('INFO  待驗算 7：S.guide 大小 ' + o3.size + ' 字元（退場後；眼下還在時 ' + o3.sizeLive + '；里程碑表 ' + o3.nMile + ' 階）');

  // ================= 10. 說明頁第一屏（6.3） =================
  const h1 = await ev(page, `G.setOverlay('help'); const r = Array.from(document.querySelectorAll('[data-testid=help-first]')).map((x) => x.textContent); G.setOverlay('help'); return r;`);
  check('[6.3] 說明頁第一屏：你是誰、怎麼活、要擔心什麼、世界、死了，放在原本的說明之前', h1.length === 5 && /^你是誰/.test(h1[0]) && /^死了/.test(h1[4]), h1.map((x) => x.slice(0, 6)));

  check('console 0 error', errs.length === 0, errs.slice(0, 5));
  await page.evaluate(() => localStorage.removeItem('shanhailu.guide'));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
