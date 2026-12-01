/* 《山海錄》DEV-FIX-PLAY 試玩前小修 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devfixplay.js（不截圖）
 * 依據：docs/plan/handoff-1130.md 第 7 節（試玩前小修那一包收掉的已知問題），逐項一兩條。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k; let S = G.state;'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  + 'const calm = () => { S.combat = null; S.event = null; S.overlay = null; S.dead = null; S.dunAt = null; S.hp = G.maxHp(); S.food = 90; S.fat = 0; S.cold = 0; };'
  + 'const winNow = () => { if (S.combat) { S.combat.enemies.forEach((e) => G._debug.killEnemy(e)); G._debug.victory(); } if (S.scene === "loot") G.lootDone(); };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));

  // ================= 12. 標題頁、取名頁的左右兩欄變暗（DEV-GUIDE-b 的 CSS） =================
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&fx=0&walk=0'); await page.waitForSelector('[data-testid=origin]');
  const dim = async () => page.evaluate(() => ['col-left', 'col-right'].map((id) => +getComputedStyle(document.getElementById(id)).opacity));
  const t0 = await dim();
  await page.click('[data-testid=origin-drifter]'); await page.waitForSelector('[data-testid=naming]');
  const t1 = await dim();
  check('[12] 標題頁、取名頁：左右兩欄的空數值變暗（opacity ≤ 0.4）', t0.every((x) => x <= 0.4) && t1.every((x) => x <= 0.4), { title: t0, naming: t1 });

  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
  const t2 = await dim();
  check('[12] 開局之後兩欄恢復', t2.every((x) => x === 1), t2);
  await ev(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); return 1;`);

  // ================= 1. README =================
  const rd = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  check('[1] README 不再寫六種出身（hunter／herbalist… 與「6 出身」都拿掉，寫明只剩平民）', !/6 出身|herbalist|deserter/.test(rd) && /平民/.test(rd));

  // ================= 2. 圖譜、記事不露內部 id =================
  const a2 = await ev(page, `const out = {};
    ['quest', 'rumor', 'way', 'codex', 'dex', 'dex_peng', 'dex_duan', 'dex_pi', 'dex_fu', 'sick', 'npc', 'favor'].forEach((t) => { G.setJournalTab(t); if (S.overlay !== 'journal') G.setOverlay('journal'); K.emit(); const m = ((document.querySelector('.jbody') || {}).innerText || '').match(/[A-Za-z_][A-Za-z_0-9]{2,}/g); if (m) out[t] = m.slice(0, 5); });
    G.setJournalTab('dex_peng'); K.emit(); const src = (document.querySelector('[data-testid=dex-src-r_ck_mush]') || {}).textContent || ''; G.setOverlay(null); S.overlay = null; K.emit(); return { out, src };`);
  check('[2] 記事各頁（含圖譜五個技能）沒有英數 id 露出；菇肉湯的來源寫「酒肆行教」', !Object.keys(a2.out).length && /酒肆行教/.test(a2.src) && !/jiusi/.test(a2.src), a2);

  // ================= 3. 墳場的按鈕寫名字 =================
  const a3 = await ev(page, `calm(); K.enterNode('fenchang'); K.commit(); return Array.from(document.querySelectorAll('[data-testid^=grave-tile-]')).map((b) => b.innerText.replace(/\\n/g, ' '));`);
  check('[3] 墳場的墳寫「碑 名字」「名 名字」，沒有 01、ng1 這種編號', a3.length >= 16 && a3.every((t) => !/\d|yk02|ng/.test(t)) && a3.some((t) => /^碑 無名$/.test(t)) && a3.some((t) => /^名 \S{2,}$/.test(t)), a3);

  // ================= 4. 藥油、捕獸夾的用語 =================
  const a4 = await ev(page, `const CR = window.SHL_CRAFT, R = D.CRAFT ? null : null; const lines = G.Craft.fxLines('yao', { hit: { stag: 0.4, stagTurns: 2, sleep: 0.3, sleepTurns: 2 } }).join('、'); return { lines, trap: D.ITEMS.trap.desc };`);
  check('[4] 藥油寫「使敵失衡 2 手」「使敵昏睡 2 手」、捕獸夾說明不寫「回合」', /失衡 2 手/.test(a4.lines) && /昏睡 2 手/.test(a4.lines) && !/回合/.test(a4.lines + a4.trap), a4);

  // ================= 5. 聚落借宿：醒來那一句照地點 =================
  const a5 = await ev(page, `calm(); const bid = Object.keys(D.BUILDINGS).find((b) => D.BUILDINGS[b].type === 'bone' && D.BUILDINGS[b].asInn && D.NODES[D.BUILDINGS[b].place]); const B = D.BUILDINGS[bid];
    K.enterNode(B.place); S.t = Math.floor(S.t / 1440) * 1440 + 20 * 60; G.setTab(bid); S.silver = 100; G.service('lodge'); const a = S.log.slice(-4).map((l) => l.text).find((t) => /睡了一夜/.test(t)) || '';
    calm(); K.enterNode('shigu'); S.t = Math.floor(S.t / 1440) * 1440 + 20 * 60; G.setTab('sg_tent'); G.service('lodge'); const b = lastLog(); return { who: D.NPCS[B.npc].name, a, b };`);
  check('[5] 聚落借宿寫那裡的主人（' + a5.who + '），撿骨師的棚子照舊', a5.a.includes(a5.who) && !/撿骨師/.test(a5.a) && /睡了一夜/.test(a5.a) && /撿骨師/.test(a5.b), a5);

  // ================= 6、16. 賣出的日誌用實際的名字；自己畫的符算匠名 =================
  const a6 = await ev(page, `calm(); K.enterNode('huiyao'); const R = G.Craft.K('fu').recipes ? null : null;
    const fu = window.SHL_CRAFT.K('fu'), rec = window.SHL_CRAFT_DATA ? null : null;
    const RR = (fu.recipes || []).find((r) => r.out === 'fu_dingpo') || { id: 'r_dingpo', name: '定魄符', out: 'fu_dingpo', main: 'zhen', spell: 'dingpo' };
    const it = fu.hooks.output({ res: { tier: '弱' }, R: RR, H: { profLv: () => 0 } }).items[0]; it.n = 2;
    S.pack = S.pack.map(() => null); G._debug.addItem(it); const slot = S.pack.findIndex((x) => x && x.k === it.k);
    const j0 = window.SHL_FAME ? window.SHL_FAME.X ? 0 : 0 : 0; const f0 = JSON.stringify((S.fame || {}).r || {});
    let sold = null; Object.keys(D.BUILDINGS).filter((b) => D.BUILDINGS[b].place === 'huiyao').some((b) => { G.setTab(b); const s0 = S.silver; G.sell(slot, 2); if (S.silver > s0) { sold = b; return true; } return false; });
    return { sold, log: S.log.slice(-3).map((l) => l.text).join('｜'), name: it.m.name, f0, f1: JSON.stringify((S.fame || {}).r || {}), by: (((S.fame || {}).by || {}).jiang || {}).fu_sold || 0 };`);
  check('[6] 賣出疊放的東西，日誌寫物品實際的名字（符寫「' + a6.name + '」，不是物品表的名字）', !!a6.sold && a6.log.includes('賣出' + a6.name), a6);
  check('[16] 自己畫的符賣出：匠名多了（來源 fu_sold）', a6.by > 0 && a6.f0 !== a6.f1, a6);

  // ================= 7. 鬥坑、比武的戰鬥標頭 =================
  const a7 = await ev(page, `const out = {}; [['鬥坑', 'houxiang'], ['比武', 'poxiao'], ['比武預選', 'poxiao']].forEach(([lb, n]) => { calm(); S.loc = n; G._debug.startCombat(['bandit'], { type: 'event', label: lb, node: n }); K.commit(); out[lb] = document.querySelector('.chead .pill').textContent; S.combat = null; });
    calm(); S.loc = 'qingwu'; G._debug.startCombat(['bandit'], { type: 'event', node: 'qingwu' }); K.commit(); out.road = document.querySelector('.chead .pill').textContent; S.combat = null; calm(); K.enterNode('huiyao'); K.commit();
    const src = [window.SHL_PIT, window.SHL_FEST]; return out;`);
  check('[7] 鬥坑、比武、預選的戰鬥標頭照場合寫；旅途遇襲照舊', /鬥坑$/.test(a7['鬥坑']) && /・比武$/.test(a7['比武']) && /比武預選$/.test(a7['比武預選']) && a7.road === '旅途遇襲', a7);

  // ================= 8. 遺跡、廢墟的「進去」接新制地城 =================
  const a8 = await ev(page, `calm(); S.hp = 999; const DY = window.SHL_DYN, DU = window.SHL_DUN, r = {};
    const s = DY.force('ruin', 'Z2-A4-S03'); s.known = 2; S.loc = s.near; G.enterHere(); DY.go(s.id); winNow();
    r.btn = !!document.querySelector('[data-testid=dyn-act-enter]'); DY.act('enter'); K.commit();
    r.scene = S.scene; r.loc = S.loc === s.near; r.dunAt = S.dunAt; r.ui = !!document.querySelector('[data-testid=dungeon]'); r.floors = DU.total(S.dunAt); r.where = DU.where();
    const rec = DU.cur(), F = rec.floors[0], bm = F.mons.find((m) => m.boss); rec.at.x = bm.x; rec.at.y = bm.y;
    G._debug.startCombat(bm.foes, { type: 'dun', ext: 'dun', node: s.near, dun: S.dunAt, floor: 0, label: '第 1 層', g: bm.g, boss: true, open: 'normal', at: [bm.x, bm.y] }); winNow();
    r.after = S.scene; r.state = s.state; r.quest = S.log.slice(-6).some((l) => /委託「收拾廢墟/.test(l.text));
    const F0 = DU.cur().floors[0]; DU.cur().at.x = F0.up[0]; DU.cur().at.y = F0.up[1]; DU.out(); r.out = S.scene; r.outAt = S.dunAt;
    DY.leave(); r.gone = !DY.find(s.id); r.end = S.scene; return r;`);
  check('[8] 廢墟有「進去」：進新制地城（小型 1 層、人還在近點、S.dunAt 記著哪一座）', a8.btn && a8.scene === 'dungeon' && a8.loc && /^dn_/.test(a8.dunAt) && a8.ui && a8.floors === 1 && /災後廢墟・第 1 層/.test(a8.where), a8);
  check('[8] 打倒王：地點變已清、收拾廢墟的委託達成；從樓梯撤出回到點上，離開後地點收掉', a8.after === 'dungeon' && a8.state === 'cleared' && a8.out === 'dynsite' && a8.outAt === null && a8.gone && a8.end === 'wild', a8);
  const a8b = await ev(page, `calm(); const DY = window.SHL_DYN, DU = window.SHL_DUN; const s = DY.force('relic', 'Z2-A3-S04'); s.known = 2; S.loc = s.near; G.enterHere(); DY.go(s.id); winNow(); DY.act('enter');
    const r = { n: DU.total(S.dunAt), theme: D.DUNGEONS[S.dunAt].theme, left: DU.daysLeft(S.dunAt), until: s.until - G.dayOf(S.t) + 1 }; G.save(); return r;`);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('[data-testid=dungeon]');
  const a8c = await ev(page, `const DU = window.SHL_DUN; return { scene: S.scene, at: !!DU.cur(), dunAt: S.dunAt };`);
  check('[8] 遺跡：小型 2 層、剩幾日照點的時限；存檔讀回來還在地城裡', a8b.n === 2 && a8b.left === a8b.until && a8c.scene === 'dungeon' && a8c.at && /^dn_/.test(a8c.dunAt), { a8b, a8c });
  await ev(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); const DU = window.SHL_DUN; const r = DU.cur(); r.at = null; S.dunAt = null; calm(); K.enterNode('huiyao'); K.commit(); return 1;`);

  // ================= 9. 地城面板的回程術鈕 =================
  const a9 = await ev(page, `calm(); const DU = window.SHL_DUN, M = window.SHL_MAGIC; S.loc = 'guyao'; S.dun = {}; K.enterNode('guyao'); DU.start(); K.commit();
    const no = !!document.querySelector('[data-testid=dun-recall]');
    S.spells = (S.spells || []).concat(['yingui']); M.addQi(999); K.commit(); const yes = !!document.querySelector('[data-testid=dun-recall]');
    const clr = () => { const c = DU.cur(); c.floors.forEach((F) => { if (F) F.mons = []; }); }; clr(); const q0 = M.qi(); document.querySelector('[data-testid=dun-recall]').click(); const t1 = S.t, paid = q0 - M.qi(), ch = !DU.cur() || !!DU.cur().channel;
    for (let i = 0; i < 30 && DU.cur(); i++) { clr(); DU.wait(); }
    return { no, yes, ch, paid, out: !DU.cur(), mins: S.t - t1 + 0, log: S.log.slice(-3).map((l) => l.text).join('｜') };`);
  check('[9] 不會引歸咒沒有回程術鈕；會了就有，按下去付氣、吟唱，唸完回到外頭', !a9.no && a9.yes && a9.ch && a9.paid > 0 && a9.out && /回到了/.test(a9.log), a9);

  // ================= 11. 勒贖：凌晨開價要等到當晚 =================
  const a11 = await ev(page, `calm(); const HD = window.SHL_HAND, N = window.SHL_NPC, x = HD.X(); const d = G.dayOf(S.t); const pid = 999999;
    x.held.push({ pid, at: 'chakou', doses: [] }); x.ransom.push({ pid, payer: 'kin', n: 20, at: 'chakou', day: d, rep: false }); S.loc = 'chakou';
    const at = (h) => { S.t = (d - 1) * 1440 + h * 60; return !!HD.ransomHere(); };
    const r = { h3: at(3), h12: at(12), h22: at(22), next3: (S.t = d * 1440 + 3 * 60, !!HD.ransomHere()), next6: (S.t = d * 1440 + 6 * 60, !!HD.ransomHere()) };
    x.held = x.held.filter((c) => c.pid !== pid); x.ransom = x.ransom.filter((q) => q.pid !== pid); return r;`);
  check('[11] 開價那天：凌晨 3 點、中午不能交錢；當晚 22 點、隔日 3 點可以；隔日 6 點過了', !a11.h3 && !a11.h12 && a11.h22 && a11.next3 && !a11.next6, a11);

  // ================= 13. 設陷之後追蹤不再自動用掉捕獸夾 =================
  const a13 = await ev(page, `calm(); K.enterNode('kugu'); S.nodes = {}; S.pack = S.pack.map(() => null); G._debug.addItem({ k: 'trap', n: 2 }); window.SHL_ROUTE.ensure(); S.ident.x.shanlie = { traps: { kugu: G.dayOf(S.t) }, keep: {} };
    G.gather('track', 't1'); const r = { trap: G.countItem('trap'), combat: !!S.combat, stag: S.combat ? S.combat.enemies[0].stag || S.combat.enemies[0].b < 0 : null, laidGone: S.ident.x.shanlie.traps.kugu === undefined };
    S.combat = null; delete S.ident.x.shanlie; calm(); K.enterNode('huiyao'); K.commit(); return r;`);
  check('[13] 這裡已設陷：追蹤開戰不再耗身上的捕獸夾（2 個還在），野獸照樣踩進布好的陷阱', a13.combat && a13.trap === 2 && a13.laidGone && a13.stag, a13);

  // ================= 14. 速效藥的預演不耗這一手 =================
  const a14 = await ev(page, `calm(); S.loc = 'qingwu'; S.scene = 'wild'; S.pack = S.pack.map(() => null);
    const res = G.Craft.compute('yao', [{ k: 'herb_zx', n: 2, q: 'white' }], 'water', 'wen'); const P = G.Craft.product('yao', res, null, 'blue', ['suxiao'], null); G._debug.addItem({ k: P.k, n: 1, m: P.m });
    G._debug.startCombat(['wolf'], { type: 'wild', node: 'qingwu' }); K.commit();
    const a = G.combatActions().find((x) => x.kind === 'item'); if (!a) return { none: true };
    const quick = G.quickItem(a.key), o = G.combatOrder('quick').map((x) => x.who), b = G.handB('quick'), b0 = S.combat.atb.you.b;
    const el = document.querySelector('[data-testid=act-' + a.id.replace(':', '\\\\:') + ']') || document.querySelector('[data-v="' + a.id + '"]');
    const r = { quick, o: o.slice(0, 2).join(), b, b0, hasEl: !!el };
    if (el) { el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); r.ghost = (document.querySelector('[data-testid=trk-ghost]') || {}).getAttribute ? +document.querySelector('[data-testid=trk-ghost]').getAttribute('data-b') : null; r.next0 = (document.querySelector('[data-testid=next] .nx') || {}).textContent; }
    G.combatAction('do', a.id); r.after = S.combat ? S.combat.atb.you.b : null; S.combat = null; calm(); K.enterNode('huiyao'); K.commit(); return r;`);
  check('[14] 速效藥：預演的影子停在原地（條不扣）、接下來還是你；實際用了也一樣不耗這一手', a14.quick && a14.o === 'you,you' && a14.b === a14.b0 && a14.ghost === a14.b0 && a14.after === a14.b0, a14);

  // ================= 15. 中事件的地方好感 +2 =================
  const a15 = await ev(page, `const F = window.SHL_FAVOR; const v = () => F.of('huiyao'); const r = {};
    let x = v(); K.gameEvent('dyn.ev.start', { key: 'ev_corpse', town: 'huiyao' }); K.gameEvent('dyn.ev.end', { key: 'ev_corpse', result: 'player', tier: 'm' }); r.m = v() - x;
    x = v(); K.gameEvent('dyn.ev.start', { key: 'ev_theft', town: 'huiyao' }); K.gameEvent('dyn.ev.end', { key: 'ev_theft', result: 'player', tier: 's' }); r.s = v() - x; return r;`);
  check('[15] 動態事件介入成功：小 +1、中 +2（dyn.ev.end 帶事件大小）', a15.m === 2 && a15.s === 1, a15);

  // ================= 17. 路倒的人不管：三成那鎮多一座墳 =================
  const a17 = await ev(page, `const N = window.SHL_NPC, np = S.world.np; const g0 = np.graves.length, d0 = np.stat.deaths; const p = N.latentGone('huiyao', G.dayOf(S.t), 'world', 0.5);
    return { p: !!p, graves: np.graves.length - g0, deaths: np.stat.deaths - d0, name: p && p.sur };`);
  check('[17] SHL_NPC.latentGone：那鎮一位潛在人口過世並立墳（灰窯）', a17.p && a17.graves === 1 && a17.deaths === 1, a17);

  // ================= 24. 身上帶著要去的建築，走到地城照樣進得去 =================
  const a24 = await ev(page, `calm(); K.enterNode('huiyao'); S.destBld = 'hy_inn'; K.enterNode('guyao'); K.commit();
    const r = { scene: S.scene, door: !!document.querySelector('[data-testid=dun-door]'), dest: S.destBld };
    calm(); S.destBld = 'hy_inn'; K.enterNode('huiyao'); K.commit(); r.tab = S.townTab; calm(); G.setTab(null); return r;`);
  check('[24] 設了 destBld 再走到地城：正常進到地城門外（destBld 清掉）；回鎮上照舊直接進那棟建築', a24.scene === 'dungeon' && a24.door && a24.dest === null && a24.tab === 'hy_inn', a24);

  // ================= 25. 野外的「烹食・營火」鈕看得到、不被日誌蓋住 =================
  const a25 = await ev(page, `calm(); K.enterNode('chakou'); K.log('一行很長的日誌'.repeat(20)); K.commit();
    const b = document.querySelector('[data-testid=btn-open-cook]').getBoundingClientRect(), l = document.querySelector('[data-testid=log]').getBoundingClientRect(), R = document.querySelector('[data-testid=recipes]').getBoundingClientRect();
    const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); calm(); K.enterNode('huiyao'); K.commit();
    return { inside: b.top >= R.top - 0.5 && b.bottom <= R.bottom + 0.5, apart: b.bottom <= l.top, top: hit && hit.closest('[data-testid=btn-open-cook]') !== null };`);
  check('[25] 「烹食・營火」鈕在烹食區之內、跟日誌不重疊、點得到（最上層是它）', a25.inside && a25.apart && a25.top, a25);

  // ================= 26. 暗路的行為都在善惡表、都發 law.deed（查核：本來就有，免改） =================
  const a26 = await ev(page, `const L = D.LAW, ids = ['aid_bandit', 'aid_huangu', 'aid_gumu', 'aid_jiuyou', 'supply_renlu', 'supply_kill', 'sell_live', 'sell_track', 'sell_fake'], got = [];
    const off = G.Time.on('law.deed', (e) => got.push(e.id)); const k0 = S.karma.k; ids.forEach((i) => window.SHL_LAW.act(i, { seen: false }));
    return { missing: ids.filter((i) => !L.DEEDS[i]), emitted: ids.filter((i) => got.includes(i)).length, dk: Math.round((S.karma.k - k0) * 100) / 100 };`);
  check('[26] aid_bandit 等 9 個暗路行為都在 LAW.DEEDS（black_data.js、dark_data.js 載入時登記），SHL_LAW.act 都發 law.deed', !a26.missing.length && a26.emitted === 9 && a26.dk < 0, a26);

  check('沒有頁面錯誤', errs.length === 0, errs.slice(0, 3));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})();
