/* 《山海錄》DEV-GUIDE-d 補新系統的門路 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devguided.js
 * 依據：SPEC-GUIDE 4.1–4.6；decisions-pending-1129 十三 5 定案（對人下手 2 條只在自己做過之後記進門路頁）；派工的交件清單：
 *   每條新門路過 SHL_GUIDE.check、go 指到存在的地點與建築；每條各測一次「聽說」與「做過」；對人下手兩條沒做過前不出現、傳聞與上門講不到；
 *   暗路第 7 日前不出現；存檔大小；醒來六條都有條目。
 * 跨局鑰匙 localStorage「shanhailu.guide」：測完清掉。
 */
'use strict';
const { chromium } = require('playwright');
const { serve } = require('./lib-serve');

const SEED = 20261203;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
const PRE = 'const G = window.SHL, S = G.state, K = G._k, D = window.SHL_DATA, GD = window.SHL_GUIDE, TM = G.Time, W = D.GUIDE.WAYS, R = window.SHL_ROUTE, L = window.SHL_LAW, ND = D.GUIDE_D_WAYS;'
  + 'const at = (d, h) => { S.t = (d - 1) * 1440 + (h === undefined ? 10 : h) * 60; };'
  + 'const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); S.dead = null; S.wanted = {}; };'
  + 'const town = (id, tab) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; S.say = null; S.street = null; S.known[id] = true; K.enterNode(id); K.commit(); if (tab) G.setTab(tab); };'
  + 'const only = (id) => { delete S.guide; S.event = null; GD.X(); Object.keys(W).forEach((k) => { if (k !== id) S.guide.h[k] = [1, "self"]; }); };'
  + 'const rank = (f, r) => { R.ensure(); const id = S.ident; if (r < 0) { delete id.outer[f]; delete id.guilds[f]; return; } (D.ROUTES[f].slot === "main" ? id.outer : id.guilds)[f] = { rank: r, since: 1, feats: [] }; };'
  + 'const heardBy = (id) => S.guide.h[id] && String(S.guide.h[id][1]).split(":")[0];'
  // 聽一則傳聞（門路題材）：rumorOf 挑到誰就講誰
  + 'const hearR = () => { const r = GD.rumorOf(); if (r && r.id) GD.rumor(r); return r && r.id; };'
  + 'window.__W0 = window.__W0 || K.wrnd; const wAs = (m) => { K.wrnd = (tag, d, i) => { for (const k in m) if (String(tag).indexOf(k) === 0) return m[k]; return window.__W0(tag, d, i); }; }; const wReset = () => { K.wrnd = window.__W0; };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForSelector('[data-testid=town]');
  await ev(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); if (G._debug.noSick) G._debug.noSick(true); return 1;`);

  // ================= 1. 載入檢查、指向、判斷函式 =================
  const a1 = await ev(page, `const r = {}, ids = Object.keys(ND);
    r.n = ids.length; r.err = GD.check(ND); r.inW = ids.every((k) => W[k] === ND[k]); r.pack = ids.every((k) => ND[k].pack === 'DEV-GUIDE-d' && ND[k].sys && ND[k].life);
    r.prefix = ids.filter((k) => /^(an_|[a-z]+_)?(jy|rl|jw)/.test(k));
    r.where = ids.filter((k) => { const w = ND[k], g = w.go, sb = w.how && w.how.see; return (g && (!D.NODES[g.node] || (g.bld && !D.BUILDINGS[g.bld]))) || (sb && sb.bld && !D.BUILDINGS[sb.bld]) || (sb && sb.node && !D.NODES[sb.node]); });
    const fns = []; ids.forEach((k) => { const w = ND[k]; [w.need && w.need.fn, w.done.fn, w.how && w.how.see && w.how.see.fn].filter(Boolean).forEach((f) => { if (typeof GD.FN[f] !== 'function') fns.push(k + ':' + f); }); }); r.fnMiss = fns;
    r.visit = ids.filter((k) => ND[k].how && ND[k].how.visit);
    r.darkEarly = ids.filter((k) => ND[k].dark && !((ND[k].need || {}).day >= 7));
    r.wake = D.GUIDE.WAKE.lives.map((x) => x.way).filter((k) => !W[k]);
    r.total = Object.keys(W).length; return r;`);
  check('[4.5] 新門路 ' + a1.n + ' 條全部過 SHL_GUIDE.check（必填、指到的條目、孩童字、說教字、系統用語、無環），已併進 D.GUIDE.WAYS', a1.n >= 18 && a1.err.length === 0 && a1.inW && a1.pack, a1);
  check('[go] 每條的 go 與看見的建築、地點都存在；判斷函式都登記在 SHL_GUIDE.FN', !a1.where.length && !a1.fnMiss.length, a1);
  check('[交界 DEV-14] id 避開 jy／rl／jw 字頭', !a1.prefix.length, a1.prefix);
  check('[每日新事] 新條目沒有上門（visit）；暗路 need.day 都 ≥ 7', !a1.visit.length && !a1.darkEarly.length, a1);
  check('[醒來面板] 六條活法（lie_hunt、roam_board、jun_dawn、shang_run 等）在 WAYS 都有條目', a1.wake.length === 0, a1.wake);

  // ================= 2. 每條：聽說 → 做過 =================
  // 每一條的場景：s＝把 need 弄成立，h＝聽說的來源（回傳 heardBy 要等於 want），d＝做到
  const cases = {
    yi_fake: { s: `at(9); S.guide.d.yi_lu = 2;`, h: `hearR();`, want: 'rumor', d: `S.pack[S.pack.findIndex((x) => !x)] = { k: 'herb_zx', n: 1, m: { fake: true } }; K.commit(); S.pack = S.pack.map((x) => (x && x.m && x.m.fake ? null : x));` },
    jiang_si: { s: `at(9); rank('yaobang', 1);`, h: `hearR();`, want: 'rumor', d: `window.SHL_DARK.add('si', 1); K.commit();`, z: `rank('yaobang', -1);` },
    jiang_arm: { s: `at(9); rank('honglu', 0);`, h: `hearR();`, want: 'rumor', d: `window.SHL_DARK.add('arms', 1, { k: 'eq', name: '刀', sign: null }); K.commit();`, z: `rank('honglu', -1);` },
    lie_live: { s: `at(11);`, h: `S.known.xunshou = true; K.commit();`, want: 'see', d: `window.SHL_DARK.add('live', 1); K.commit();` },
    jun_emb: { s: `at(9); rank('dawn', 0);`, h: `hearR();`, want: 'rumor', d: `S.pack[S.pack.findIndex((x) => !x)] = { k: 'salt', n: 1, mark: { o: 'jun', day: 1, c: 'embezzle' } }; K.commit(); S.pack = S.pack.map((x) => (x && x.mark && x.mark.c === 'embezzle' ? null : x));`, z: `rank('dawn', -1);` },
    an_pit: { s: `at(9, 21); S.known.houxiang = true;`, h: `town('houxiang', 'hx_dice');`, want: 'see', d: `window.SHL_PIT.ensure(); S.pit.dy.fought = 9; K.commit();` },
    an_bet: { s: `at(9, 21); delete S.pit;`, h: `window.SHL_PIT.ensure(); K.commit();`, want: 'see', d: `S.pit.dy.betN = [window.SHL_PIT.night(), 1]; K.commit();`, z: `delete S.pit;` },
    jiang_fest: { s: `at(41); window.SHL_EVT.start('fest_local', 'huiyao', 41, { d: { tid: 'local', D: 50 } });`, h: `hearR();`, want: 'rumor', d: `TM.emit('fest.result', { tier: 'local', kind: 'forge', rank: 2 }); K.commit();` },
    roam_duel: { s: `at(41);`, h: `hearR();`, want: 'rumor', d: `TM.emit('fest.result', { tier: 'local', kind: 'duel', rank: 4 }); K.commit();` },
    an_wu: { s: `at(11);`, h: `K.addItem({ k: 'page_wufen', n: 1 }); K.commit();`, want: 'see', d: `const sp = S.spells; S.spells = ['wufen']; K.commit(); S.spells = sp; K.removeItem('page_wufen', 1);` },
    jun_lead: { s: `at(9); rank('dawn', 3);`, h: `hearR();`, want: 'rumor', d: `TM.emit('lead.take', { seat: 'seat_dy_recruit', why: 'exam' }); K.commit();`, z: `rank('dawn', -1);` },
    jiang_lead: { s: `at(9); rank('yaobang', 2);`, h: `hearR();`, want: 'rumor', d: `TM.emit('lead.take', { seat: 'seat_yb_head', why: 'elect' }); K.commit();`, z: `rank('yaobang', -1);` },
    live_vote: { s: `at(26);`, h: `hearR();`, want: 'rumor', d: `const np = S.world.np, l0 = np.lead; np.lead = { ev: { t: { cand: [0, 0, 'seat_hy_lizheng'] } }, gift: {}, mail: [], crow: {} }; K.commit(); if (l0) np.lead = l0; else delete np.lead;` },
    roam_ask: { s: `at(9);`, h: `hearR();`, want: 'rumor', d: `const x = window.SHL_RENLU.X(), c0 = x.clue; x.clue = { t1: 1 }; K.commit(); x.clue = c0;`, next: 'roam_cut' },
    roam_cut: { s: `at(9);`, h: `window.__cut = window.SHL_RENLU.cutable; window.SHL_RENLU.cutable = () => [1]; K.commit(); window.SHL_RENLU.cutable = window.__cut;`, want: 'see', d: `L.act('rescue_sold', { seen: true, loc: 'duyin' }); K.commit();` },
    roam_find: { s: `at(9);`, h: `hearR();`, want: 'rumor', d: `TM.emit('quest.claimed', { id: 'x', seen: true, kind: 'find', town: 'duyin', loc: 'duyin', reward: 15 }); K.commit();` },
    roam_save: { s: `at(9);`, h: `S.quests.push({ id: 'hrT', town: 'huiyao', kind: 'rescue', extra: true, fixed: false, prog: 0, need: 1, status: 'open', g: '救', ic: 'parcel', title: '救人', where: '岔口', reward: 15, due: 19, node: 'chakou', near: 'chakou', hand: 1 }); K.commit();`, want: 'see', d: `L.act('rescue_captive', { seen: true, loc: 'huiyao' }); K.commit();`, z: `S.quests = S.quests.filter((q) => q.id !== 'hrT');` },
    an_hsl: { s: `at(9, 22); rank('heishui', 1); S.known.houxiang = true; window.SHL_BLACK.X().known.guishi = true;`, h: `town('houxiang', 'houxiang_0');`, want: 'see', d: `TM.emit('hs.lend', { pid: 1, n: 10 }); K.commit();`, z: `rank('heishui', -1);` },
  };
  const ids = Object.keys(cases);
  const rows = [];
  for (const id of ids) {
    const c = cases[id];
    const r = await ev(page, `const r = { id: '${id}' }; town('huiyao'); keep(); only('${id}'); ${c.s} K.commit(); r.pre = !!S.guide.h['${id}']; ${c.h} r.by = heardBy('${id}'); r.d0 = !!S.guide.d['${id}'];
      town('huiyao'); keep(); ${c.d} r.d = !!S.guide.d['${id}']; r.next = ${c.next ? `!!S.guide.h['${c.next}']` : 'true'}; ${c.z || ''} S.event = null; S.combat = null; return r;`);
    rows.push(r);
    check('[聽說・做過] ' + id + '：' + c.want + ' 聽說 → 做到打勾' + (c.next ? '；下一條 ' + c.next + ' 直接聽說' : ''), !r.pre && r.by === c.want && !r.d0 && r.d && r.next, r);
  }
  const miss = Object.keys(await ev(page, 'return D.GUIDE_D_WAYS;')).filter((k) => !cases[k] && !['an_rob', 'an_nab'].includes(k));
  check('[聽說・做過] 每一條新門路都有走一遍（對人下手兩條在下面）', miss.length === 0, miss);

  // ================= 3. 對人下手：沒做過前哪裡都講不到；做過才記進門路頁 =================
  const h1 = await ev(page, `const r = { rumor: [], open: [] }; delete S.guide; S.event = null; GD.X(); Object.keys(W).forEach((k) => { if (!['an_rob', 'an_nab'].includes(k)) S.guide.h[k] = [1, 'self']; });
    const HAND = ['an_rob', 'an_nab'];
    r.how = HAND.map((k) => Object.keys(W[k].how || {}).join('+')).join('|');
    for (let d = 1; d <= 120; d += 7) { at(d); ['huiyao', 'duyin'].forEach((t) => { town(t); const x = GD.rumorOf(); if (x && HAND.includes(x.id)) r.rumor.push(d); ['hy_inn', 'dy_inn', 'hy_board'].forEach((b) => { if (D.BUILDINGS[b].place === t) { G.setTab(b); K.commit(); } }); }); }
    r.heard = HAND.filter((k) => S.guide.h[k]);
    G.setJournalTab('way'); G.setOverlay('journal'); r.page = HAND.filter((k) => document.querySelector('[data-testid=gd-way-' + k + ']')); S.overlay = null; K.emit();
    r.text = HAND.map((k) => W[k].text).join('｜'); return r;`);
  check('[十三 5] 對人下手兩條沒有任何 how（沒有傳聞、上門、閒談、看見的邀請）', h1.how === '|', h1.how);
  check('[十三 5] 沒做過時：120 日內傳聞挑不到、進鎮與建築不會聽說、門路頁上沒有', !h1.rumor.length && !h1.heard.length && !h1.page.length, h1);
  const h2 = await ev(page, `const r = {}; town('huiyao'); at(30, 11); keep(); const N = window.SHL_NPC, T = N._t, HD = window.SHL_HAND;
    const p = T.materialize('huiyao'); p.town = 'huiyao'; p.born = G.dayOf(S.t) - 30 * 120 - 60; p.status = 'res'; S.world.np.scene = S.world.np.scene || { town: 'huiyao', pids: [] }; S.world.np.scene.town = 'huiyao'; S.world.np.scene.pids.push(p.pid);
    S.attr.kou = 40; wAs({ 'hand:threat': 0, 'hand:seen': 0.99, 'hand:det': 0.99 }); r.hit = HD.hit(p.pid, 'street'); G.eventChoose('threat'); wReset(); K.commit();
    r.rob = S.guide.d.an_rob; r.by = heardBy('an_rob'); S.event = null; S.scene = 'town'; K.commit();
    delete S.guide.d.an_rob; delete S.guide.h.an_rob; const q = T.materialize('huiyao'); q.town = 'huiyao'; q.born = p.born; q.status = 'res'; S.world.np.scene.pids.push(q.pid);
    HD.hit(q.pid, 'street'); L.act('assault', { seen: false, loc: 'huiyao', victim: ['innocent'] }); r.assault = !!S.guide.d.an_rob; S.event = null; S.scene = 'town';
    delete S.guide.d.an_rob; L.act('assault', { seen: false, loc: 'huiyao', victim: ['innocent'] }); K.commit(); r.outside = !S.guide.d.an_rob; S.guide.d.an_rob = 30;
    L.act('kidnap', { seen: false, loc: 'huiyao' }); K.commit(); r.nab = !!S.guide.d.an_nab; r.nabBy = heardBy('an_nab');
    G.setJournalTab('way'); G.setOverlay('journal'); r.page = ['an_rob', 'an_nab'].filter((k) => document.querySelector('[data-testid=gd-way-' + k + ']')); S.overlay = null; K.emit(); S.karma.k = 0; S.karma.tier = 'normal'; S.karma.heavy = 0; S.wanted = {}; return r;`);
  check('[十三 5] 街上威嚇搶成功（npc.rob）→ an_rob 記成「自己摸到的」做過；下手事件裡的打傷（law.deed）也算；事件外的傷人（盤查、收帳）不算', h2.hit && !!h2.rob && h2.by === 'self' && h2.assault && h2.outside, h2);
  check('[十三 5] 綁人（law.deed kidnap）→ an_nab 做過；兩條這時才出現在門路頁', h2.nab && h2.nabBy === 'self' && h2.page.length === 2, h2);

  // ================= 4. 暗路第 7 日前不出現 =================
  const k1 = await ev(page, `const r = { early: [], late: [] }; const dk = Object.keys(ND).filter((k) => ND[k].dark && ND[k].how && (ND[k].how.rumor || ND[k].how.see));
    delete S.guide; delete S.dark; delete S.pit; GD.X(); Object.keys(W).forEach((k) => { if (!dk.includes(k)) S.guide.h[k] = [1, 'self']; });
    // 把 need 裡除了日子以外的都弄成立：入會、地點、手上的東西
    rank('yaobang', 2); rank('honglu', 0); rank('dawn', 0); S.guide.d.yi_lu = 1; S.known.houxiang = true; S.known.xunshou = true; K.addItem({ k: 'page_wufen', n: 1 });
    for (let d = 1; d <= 6; d++) { at(d); town('huiyao'); for (let i = 0; i < 6; i++) { const x = GD.rumorOf(); if (x && x.id) { r.early.push(x.id); GD.rumor(x); } } K.commit(); }
    r.heard6 = dk.filter((k) => S.guide.h[k]);
    at(12); town('huiyao'); for (let i = 0; i < 20; i++) { const x = GD.rumorOf(); if (x && x.id) GD.rumor(x); } K.commit(); r.heard12 = dk.filter((k) => S.guide.h[k]).length; r.dk = dk.length;
    rank('yaobang', -1); rank('honglu', -1); rank('dawn', -1); K.removeItem('page_wufen', 1); delete S.known.xunshou; return r;`);
  check('[Q7 乙] 暗路新條目第 1–6 日：傳聞挑不到、看見也不記（need.day ≥ 7）；第 12 日起聽得到', !k1.early.length && k1.heard6.length === 0 && k1.heard12 > 0, k1);

  // ================= 5. 存檔大小：實際條目全聽說全做過 =================
  const s1 = await ev(page, `K.commit(); const g = GD.X(), ids = Object.keys(W), src = (w) => { const h = w.how || {}; return h.visit ? 'visit:' + h.visit.who : h.rumor ? 'rumor:np_liu' : h.talk ? 'talk:' + h.talk.npc : 'see'; };
    g.h = {}; g.d = {}; g.no = {}; ids.forEach((id, i) => { g.h[id] = [120 + i, src(W[id])]; g.d[id] = 130 + i; if (i < 20) g.no[id] = [100 + i, 2]; });
    g.mile = {}; Object.keys(D.GUIDE.MILE).forEach((id, i) => { g.mile[id] = 100 + i; }); g.tr = 2; g.sf = 1; delete g.tb;
    const live = JSON.stringify(Object.assign({}, g, { gd: { 1: 1, 2: 3, 3: 40 }, wk: 2, plan: 3, fold: 1, rm: { food: -100, cold: -101, bed: 102, money: -103 }, ret: 0 })).length;
    return { n: ids.length, size: JSON.stringify(g).length, live };`);
  const cap = Math.max(4000, Math.ceil(4000 * s1.n / 56));
  check('[存檔] ' + s1.n + ' 條全聽說全做過、回絕 20 條：' + s1.size + ' 字元（眼下還在時 ' + s1.live + '）≤ ' + cap + '（每條約 71 字元，e2e-devguidec 待驗算 7 同算法）', s1.size <= cap && s1.live <= cap, s1);

  check('console 0 error', errs.length === 0, errs.slice(0, 5));
  await page.evaluate(() => localStorage.removeItem('shanhailu.guide'));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
