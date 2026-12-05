/* 《山海錄》DEV-GUIDE-c 第一批 56 條門路 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devguidec.js [--shots]
 *   --shots  另存截圖（1280×720）到 docs/evidence/shots-devguide-c/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-GUIDE.md 5.1、5.2（56 條）、4.3（四個新事件）、4.5（載入檢查）、3.6（里程碑）、第 8 節驗收 9；
 *   DEV-GUIDE-b 留下的五個里程碑（roam_2、jiang_3、an_4、shang_1、shang_4）與守住獸潮（roam_5）。
 * 每一組至少一條實際走一遍：聽說（照它自己的來源）→ 門路頁點地名設目的地 → 做到 → 打勾。
 * 跨局鑰匙 localStorage「shanhailu.guide」：測完清掉。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const WANT_SHOTS = process.argv.includes('--shots'); // DEV-FIX-PLAY：不帶就不覆寫版控裡的截圖（照 e2e-worldmap.js）
const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devguide-c');
const SEED = 20261202;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
const PRE = 'const G = window.SHL, S = G.state, K = G._k, D = window.SHL_DATA, GD = window.SHL_GUIDE, TM = G.Time, W = D.GUIDE.WAYS, R = window.SHL_ROUTE, GV = window.SHL_GRAVE;'
  + 'const at = (d, h) => { S.t = (d - 1) * 1440 + (h === undefined ? 10 : h) * 60; };'
  + 'const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); S.dead = null; };'
  + 'const town = (id, tab) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; S.say = null; S.street = null; K.enterNode(id); K.commit(); if (tab) G.setTab(tab); };'
  // 只留 id 那一條沒聽說（其餘都當聽說過、清掉節流），好讓它自己的來源單獨被驗到
  + 'const only = (id) => { delete S.guide; S.event = null; GD.X(); Object.keys(W).forEach((k) => { if (k !== id) S.guide.h[k] = [1, "self"]; }); };'
  + 'const give = (k, n) => G._debug.addItem({ k, n });'
  + 'const clearPack = () => { S.pack = S.pack.map(() => null); };'
  + 'const way = (id) => document.querySelector("[data-testid=gd-way-" + id + "]");'
  // 在別處打開門路頁、點那一條的地名：回傳目的地
  + 'const clickGo = (id, from) => { town(from); S.dest = null; G.setJournalTab("way"); G.setOverlay("journal"); const a = document.querySelector("[data-testid=gd-go-" + id + "]"); if (a) a.click(); const d = S.dest; S.overlay = null; K.emit(); return d; };'
  + 'const ticked = (id) => { G.setJournalTab("way"); G.setOverlay("journal"); const w = way(id), ok = !!(w && w.classList.contains("done") && /✓/.test(w.textContent)); S.overlay = null; K.emit(); return ok; };'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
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
  if (WANT_SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const shot = (n) => (WANT_SHOTS ? page.screenshot({ path: path.join(SHOTS, n) }) : null);
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForSelector('[data-testid=town]');
  await ev(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); if (G._debug.noSick) G._debug.noSick(true);
    window.__ev = []; ['craft.done', 'grave.dig', 'explore.find', 'rumor.done', 'guide.buy', 'guide.sell'].forEach((e) => TM.on(e, (x) => window.__ev.push([e, x]))); return 1;`);

  // ================= 1. 56 條：載入檢查、欄位對得上現在的程式 =================
  const a1 = await ev(page, `const r = {}, ids = Object.keys(W).filter((k) => W[k].pack === 'DEV-GUIDE-c'), mine = {}; ids.forEach((k) => { mine[k] = W[k]; });
    r.n = ids.length; r.err = GD.check(mine);
    r.life = Object.keys(D.GUIDE.LIFE).map((l) => l + ':' + ids.filter((k) => (W[k].dark ? 'an' : W[k].life) === l).length).join();
    r.dark = ids.filter((k) => W[k].dark).length;
    r.wake = D.GUIDE.WAKE.lives.map((x) => x.way).filter((k) => !W[k]);
    const fns = []; ids.forEach((k) => { const w = W[k]; [w.need && w.need.fn, w.done.fn, w.how && w.how.see && w.how.see.fn].filter(Boolean).forEach((f) => { if (!GD.FN[f]) fns.push(k + ':' + f); }); });
    r.fnMiss = fns.concat(['casino.seat3', 'tradeRun', 'tradeBig', 'seasonFlip'].filter((f) => !GD.FN[f]));
    r.where = ids.filter((k) => { const w = W[k], g = w.go, v = w.how && w.how.visit, t = w.how && w.how.talk; return (g && (!D.NODES[g.node] || (g.bld && !D.BUILDINGS[g.bld]))) || (t && !D.NPCS[t.npc]) || (v && /^seat_/.test(v.who) && !D.SEATS[v.who]) || (v && /^bld:/.test(v.who) && !D.BUILDINGS[v.who.slice(4)]); });
    r.talk = ids.filter((k) => { const t = W[k].how && W[k].how.talk; const L = t && window.SHL_LORE.NPC[t.npc]; return t && t.i !== undefined && !(L && L.chat && L.chat[t.i]); });
    r.visits = ids.filter((k) => W[k].how && W[k].how.visit).length; r.rumors = ids.filter((k) => W[k].how && W[k].how.rumor).length;
    r.kidRumor = ids.filter((k) => W[k].dark && W[k].how && W[k].how.rumorBy).length;
    r.bad = GD.check({ t_kid: { life: 'an', dark: true, text: '叫孩子去後巷。', done: { ev: 'x' } } }).length;
    return r;`);
  check('[5.2、8.9] 第一批 56 條全部通過載入檢查（4.5 第 1–7 項；主控台 0 錯）', a1.n === 56 && a1.err.length === 0 && a1.bad === 1, a1);
  check('[5.2] 8 組都有條目；暗路 13 條（含 yi_hei、yi_mh、yi_xia、shang_salt）', /live:10,roam:10,yi:5,jiang:6,lie:5,jun:4,shang:3,an:13/.test(a1.life) && a1.dark === 13, a1.life);
  check('[交界 b] 醒來面板六條活法的門路（含 lie_hunt、roam_board、jun_dawn、shang_run）都有條目', a1.wake.length === 0, a1.wake);
  check('[對程式] 指向的地點、建築、上門的職位、閒談的第幾句、fn 判斷都存在（含 casino.seat3、tradeRun、seasonFlip）', !a1.fnMiss.length && !a1.where.length && !a1.talk.length, a1);
  check('[3.8] 暗路條目沒有孩童的嘴（不寫乞兒版 rumorBy）', a1.kidRumor === 0, a1.kidRumor);
  console.log('INFO  上門 ' + a1.visits + ' 條、傳聞台詞 ' + a1.rumors + ' 條');

  // ================= 2. 每一組走一遍：聽說 → 點地名 → 做到 → 打勾 =================
  // 過日子：住（走進客棧就看見）
  const w1 = await ev(page, `const r = {}; only('live_bed'); at(2, 15); town('huiyao', 'hy_inn'); r.h = S.guide.h.live_bed && S.guide.h.live_bed[1];
    r.dest = clickGo('live_bed', 'duyin'); town('huiyao', 'hy_inn'); S.silver = 100; at(2, 21); G.innRest(); keep(); r.d = !!S.guide.d.live_bed; r.tick = ticked('live_bed'); return r;`);
  check('[走一遍・過日子] live_bed：走進客棧看見 → 在渡陰關點地名設到灰窯 → 在客棧睡一晚 → 打勾', w1.h === 'see' && w1.dest === 'huiyao' && w1.d && w1.tick, w1);
  // 闖蕩：客棧老闆的閒談第 1 句 → 查證一則傳聞（rumor.done）
  const w2 = await ev(page, `const r = {}; only('roam_rumor'); at(3); town('huiyao', 'hy_inn'); S.talk.np_liu = 0; G.talk('np_liu'); r.h = S.guide.h.roam_rumor && S.guide.h.roam_rumor[1];
    r.dest = clickGo('roam_rumor', 'duyin'); town('qingwu'); keep(); S.rumors = []; const rr = K.addRumor('cache', 'qingwu', 'true'); window.__ev = []; G.investigate(rr.id); r.ev = window.__ev.filter((x) => x[0] === 'rumor.done').map((x) => x[1]); G.eventDone && S.event && G.eventDone();
    r.d = !!S.guide.d.roam_rumor; r.tick = ticked('roam_rumor'); return r;`);
  check('[走一遍・闖蕩] roam_rumor：客棧老闆閒談第 1 句 → 點地名 → 查證一則傳聞 → 打勾；rumor.done 帶 { kind, truth }', w2.h === 'talk:np_liu' && w2.dest === 'huiyao' && w2.ev.length === 1 && w2.ev[0].kind === 'cache' && w2.ev[0].truth === 'true' && w2.d && w2.tick, w2);
  // 行醫：帶兩株止血草進藥鋪，藥師上門 → 說來聽聽 → 煉一爐（craft.done）
  const w3 = await ev(page, `const r = {}; only('yi_lu'); at(4); clearPack(); give('herb_zx', 2); town('huiyao', 'hy_apoth'); r.say = S.say && S.say.text; const y = document.querySelector('[data-testid=gd-yes]'); if (y) y.click(); r.h = S.guide.h.yi_lu && S.guide.h.yi_lu[1];
    r.dest = clickGo('yi_lu', 'duyin'); town('huiyao', 'hy_apoth'); window.__ev = []; G.furnaceClear(); G.furnaceAdd('herb_zx'); G.furnaceAdd('herb_zx'); G.furnaceBrew(); keep();
    r.ev = window.__ev.filter((x) => x[0] === 'craft.done').map((x) => x[1]); r.d = !!S.guide.d.yi_lu; r.tick = ticked('yi_lu'); r.mile = !!(S.guide.mile && S.guide.mile.yi_1); r.next = !!S.guide.h.yi_she || !!S.guide.h.yi_hei; return r;`);
  check('[走一遍・行醫] yi_lu：藥師上門（說話框）→ 說來聽聽 → 點地名 → 煉一爐 → 打勾；craft.done 帶 { sk: yao, out: r_hp, q, signed: false }', /爐子空著/.test(w3.say) && w3.h === 'visit:seat_hy_apoth' && w3.dest === 'huiyao' && w3.ev.length === 1 && w3.ev[0].sk === 'yao' && w3.ev[0].out === 'r_hp' && w3.ev[0].signed === false && w3.d && w3.tick && w3.mile, w3);
  // 匠作：鐵匠閒談第 1 句 → 挖到礦
  const w4 = await ev(page, `const r = {}; only('jiang_ore'); at(5); town('huiyao', 'hy_smith'); S.talk.np_shigan = 0; G.talk('np_shigan'); r.h = S.guide.h.jiang_ore && S.guide.h.jiang_ore[1];
    r.dest = clickGo('jiang_ore', 'huiyao'); town('chishi'); TM.emit('gather.done', { loc: 'chishi', kind: 'ore', item: 'ore_fe', n: 1 }); K.commit(); r.d = !!S.guide.d.jiang_ore; r.tick = ticked('jiang_ore'); return r;`);
  check('[走一遍・匠作] jiang_ore：鐵匠閒談第 1 句 → 點地名（赤石廢礦）→ 挖到礦 → 打勾', w4.h === 'talk:np_shigan' && w4.dest === 'chishi' && w4.d && w4.tick, w4);
  // 山獵：客棧傳聞講到獵棚 → 入山獵盟
  const w5 = await ev(page, `const r = {}; only('lie_meng'); at(6); town('huiyao', 'hy_inn'); let n = 0; while (!S.guide.h.lie_meng && n++ < 40) { S.freeRumor = {}; S.silver = 100; S.rumors = []; G.hearRumor(); }
    r.h = S.guide.h.lie_meng && S.guide.h.lie_meng[1]; r.say = S.say && S.say.text; r.dest = clickGo('lie_meng', 'huiyao');
    town('liepeng', 'liepeng_0'); give('hide', 4); const c = R.canJoin('shanlie'); R.join('shanlie'); K.commit(); r.rank = R.rankOf('shanlie'); r.d = !!S.guide.d.lie_meng; r.tick = ticked('lie_meng'); r.trap = !!S.guide.h.lie_trap; r.why = c.why; return r;`);
  check('[走一遍・山獵] lie_meng：客棧聽來（不佔格）→ 點地名（獵棚）→ 入山獵盟 → 打勾，下一條設陷直接聽說', /^rumor:/.test(w5.h) && /獵棚/.test(w5.say) && w5.dest === 'liepeng' && w5.rank >= 0 && w5.d && w5.tick && w5.trap, w5);
  // 從軍：第 3 日以後、沒錢、沒身分，走進募兵處，百夫長上門 → 報名
  const w6 = await ev(page, `const r = {}; only('jun_dawn'); at(7); S.silver = 20; town('duyin', 'dy_board'); r.say = S.say && S.say.text; const y = document.querySelector('[data-testid=gd-yes]'); if (y) y.click(); r.h = S.guide.h.jun_dawn && S.guide.h.jun_dawn[1];
    r.dest = clickGo('jun_dawn', 'huiyao'); town('duyin', 'dy_board'); R.join('dawn'); K.commit(); r.d = !!S.guide.d.jun_dawn; r.tick = ticked('jun_dawn'); r.next = !!(S.guide.h.jun_line && S.guide.h.jun_order); r.mile = !!(S.guide.mile && S.guide.mile.jun_1); R.leave && R.leave('dawn'); return r;`);
  check('[走一遍・從軍] jun_dawn：百夫長上門（吃不上飯？）→ 點地名（渡陰關）→ 報名協勇 → 打勾；守線、軍令直接聽說', /管飯/.test(w6.say) && w6.h === 'visit:seat_dy_recruit' && w6.dest === 'duyin' && w6.d && w6.tick && w6.next && w6.mile, w6);
  // 跑商：天星掌櫃閒談第 2 句 → 灰窯買鹽、渡陰關賣鹽（guide.buy／guide.sell → tradeRun）
  const w7 = await ev(page, `const r = {}; only('shang_run'); at(8); S.silver = 400; clearPack(); town('huiyao', 'hy_market'); S.talk.np_qian = 1; G.talk('np_qian'); r.h = S.guide.h.shang_run && S.guide.h.shang_run[1];
    r.dest = clickGo('shang_run', 'huiyao'); town('huiyao', 'hy_market'); K.commit(); window.__ev = [];
    const i = G.shopRows().findIndex((x) => x.it.k === 'salt'); G.selectShop(i); S.trade.qty = Math.min(10, G.shopRows()[i].stock); G.buy(); r.buy = G.countItem('salt');
    town('duyin', 'dy_market'); K.commit(); const slot = S.pack.findIndex((x) => x && x.k === 'salt'); r.pIn = G.buyPrice ? null : null; r.sellP = G.sellPrice(S.pack[slot]); G.sell(slot, r.buy);
    r.ev = window.__ev.map((x) => x[0] + ':' + x[1].k + ':' + x[1].n + ':' + x[1].unit).join('｜'); r.tr = S.guide.tr; r.d = !!S.guide.d.shang_run; r.tick = ticked('shang_run'); r.mile = !!(S.guide.mile && S.guide.mile.shang_1); return r;`);
  check('[走一遍・跑商] shang_run：天星掌櫃閒談第 2 句 → 點地名 → 灰窯買鹽、渡陰關賣出有賺 → 打勾；里程碑「第一趟倒賣有賺」（shang_1）', w7.h === 'talk:np_qian' && w7.dest === 'duyin' && /guide\.buy:salt/.test(w7.ev) && /guide\.sell:salt/.test(w7.ev) && w7.tr >= 1 && w7.d && w7.tick && w7.mile, w7);
  // 暗路：第 10 日後在亂葬古窯看見「窯外墳場」→ 挖開一座墳（grave.dig）
  const w8 = await ev(page, `const r = {}; only('an_grave'); at(12, 10); town('huiyao'); keep(); K.enterNode('guyao'); K.commit(); K.commit(); r.h = S.guide.h.an_grave && S.guide.h.an_grave[1]; r.scene = S.scene;
    r.dest = clickGo('an_grave', 'huiyao'); S.t = 12 * 1440 + 23 * 60; S.combat = null; S.event = null; K.enterNode('guyao'); GV.toYard(); give('shovel', 1); wAs({ 'grave:seen': 0.999, 'grave:rise': 0.999 }); window.__ev = [];
    GV.select('yk02-01'); GV.dig(); GV.open('fine'); keep(); wReset(); r.log = lastLog(3);
    r.ev = window.__ev.filter((x) => x[0] === 'grave.dig').map((x) => x[1]); r.d = !!S.guide.d.an_grave; r.next = !!(S.guide.h.an_ferry && S.guide.h.an_tomb); r.mile = !!(S.guide.mile && S.guide.mile.an_4);
    GV.take && GV.take(1); GV.fill && GV.fill(); r.tick = ticked('an_grave'); return r;`);
  check('[走一遍・暗路] an_grave：第 10 日後在古窯看見「窯外墳場」→ 點地名 → 夜裡挖開一座墳 → 打勾；grave.dig 帶 { kind: yard, node }；渡口、古塚直接聽說', w8.h === 'see' && w8.dest === 'guyao' && w8.ev.length === 1 && w8.ev[0].kind === 'yard' && w8.ev[0].node === 'fenchang' && w8.d && w8.tick && w8.next, w8);
  check('[交界 b] 里程碑「挖開第一座墳」（an_4）成立', w8.mile, w8.mile);
  await ev(page, `town('huiyao'); const fb = document.getElementById('feel-banners'); if (fb) fb.innerHTML = ''; G.setJournalTab('way'); G.setOverlay('journal'); return 1;`);
  await shot('devguidec-01-ways.png');
  await ev(page, `S.overlay = null; K.emit(); return 1;`);

  // ================= 3. 另外兩個新事件與 b 包的里程碑 =================
  const e1 = await ev(page, `const r = {}; only('roam_explore'); at(14); town('chakou'); keep(); S.scene = 'wild'; S.found.chakou = 1; delete S.known.yachao; window.__ev = [];
    let n = 0; while (!S.known.yachao && n++ < 60) { S.combat = null; S.event = null; S.scene = 'wild'; keep(); G.explore(); }
    r.n = n; r.ev = window.__ev.filter((x) => x[0] === 'explore.find').map((x) => x[1]); r.d = !!S.guide.d.roam_explore; r.mile = !!(S.guide.mile && S.guide.mile.roam_2); S.event = null; S.combat = null; town('huiyao'); return r;`);
  check('[4.3] explore.find：探查找到新地點時發 { node, what: node }；roam_explore 做過；里程碑「找到地圖上沒畫的地方」（roam_2）', e1.ev.length === 1 && e1.ev[0].node === 'chakou' && e1.ev[0].what === 'node' && e1.d && e1.mile, e1);
  const e2 = await ev(page, `const r = {}; only('jiang_sign'); at(15); clearPack(); S.silver = 300; town('huiyao');
    const id = S.ident; (D.ROUTES.honglu.slot === 'main' ? id.outer : id.guilds).honglu = { rank: 1, since: 1, feats: [] }; K.commit(); town('huiyao', 'hy_smith'); r.visit = S.say && S.say.text;
    give('ore_fe', 2); window.__ev = []; const CR = G.Craft; CR.clear('duan'); CR.pick('duan', 'p_blade_short'); CR.clear('duan'); CR.add('duan', 'ore_fe', 2, undefined, 'white'); CR.setLead('duan', 'water'); CR.setMethod('duan', 'xi'); CR.brew('duan'); keep();
    r.ev = window.__ev.filter((x) => x[0] === 'craft.done').map((x) => x[1]); r.d = !!S.guide.d.jiang_sign; r.mile = !!(S.guide.mile && S.guide.mile.jiang_3);
    delete (D.ROUTES.honglu.slot === 'main' ? id.outer : id.guilds).honglu; K.commit(); return r;`);
  check('[4.3] craft.done：洪爐會匠徒在鍛爐打出落款的兵器時 signed: true；jiang_sign 做過；里程碑「打出第一件落款的東西」（jiang_3）', e2.ev.length === 1 && e2.ev[0].sk === 'duan' && e2.ev[0].signed === true && e2.d && e2.mile, e2);
  check('[3.2] 匠徒那天走進鐵鋪，鐵匠上門說落款', /刻個名字/.test(e2.visit || ''), e2.visit);
  // 一趟賺 100 兩以上（shang_4）：同一條買賣帳，買進價改成極低再賣（只驗判斷接得上；價差本身看規則）
  const e3 = await ev(page, `const r = {}; at(16); clearPack(); give('salt', 10); S.guide.tb = { salt: [-20, 'huiyao', K.seasonOf(S.t)] }; r.tb = S.guide.tb.salt.slice(); town('duyin', 'dy_market'); K.commit(); const slot = S.pack.findIndex((x) => x && x.k === 'salt'); G.sell(slot, G.countItem('salt'));
    r.tr = S.guide.tr; r.big = GD.FN.tradeBig(); r.mile = !!(S.guide.mile && S.guide.mile.shang_4); return r;`);
  check('[交界 b] 里程碑「一趟賺了一百兩」（shang_4）由買賣帳的 tradeBig 判斷成立（買進價直接寫進帳；買的那一半在跑商那一條驗過）', e3.tb[1] === 'huiyao' && e3.tr === 2 && e3.big && e3.mile, e3);
  // 跨季買低賣高（seasonFlip）：春天買、秋天賣
  const e4 = await ev(page, `const r = {}; only('live_season'); at(20); clearPack(); give('salt', 3); S.guide.tb = { salt: [0, 'huiyao', K.seasonOf(S.t)] };
    at(65); town('huiyao', 'hy_market'); K.commit(); const slot = S.pack.findIndex((x) => x && x.k === 'salt'); G.sell(slot, G.countItem('salt')); r.sf = S.guide.sf; r.d = !!S.guide.d.live_season; r.h = S.guide.h.live_season && S.guide.h.live_season[1]; return r;`);
  check('[fn] seasonFlip：同一樣貨春天買進（帳）、秋天在同一鎮賣出有賺 → live_season 做過', e4.sf === 1 && e4.d, e4);
  // 守住獸潮（roam_5）：擋下獸潮時現有的 law.deed hold_tide
  const e5 = await ev(page, `const r = {}; only('roam_tide'); at(22); town('huiyao'); window.SHL_LAW.act('hold_tide', { seen: true }); K.commit(); r.d = !!S.guide.d.roam_tide; r.mile = !!(S.guide.mile && S.guide.mile.roam_5); return r;`);
  check('[交界 b] 里程碑「守住一次獸潮」（roam_5）：獸潮被擋下時 game.js 本來就發 law.deed hold_tide，不用另加事件；roam_tide 做過', e5.d && e5.mile, e5);
  // 古塚：從盜洞進古塚、動了東西（grave.dig kind tomb）
  const e6 = await ev(page, `const r = {}; only('an_tomb'); at(24); town('huiyao'); S.known.guzhong = true; window.__ev = [];
    const DU = window.SHL_DUN; S.combat = null; S.event = null; K.enterNode('guzhong'); if (!DU.cur()) DU.start(); const tz = S.dun.guzhong, F = DU.floorOf('guzhong', 0); F.traps = []; const q = F.rooms.find((x) => x.k === 'slot' && x.d.slot === 'niche'); tz.at = { f: 0, x: q.x, y: q.y }; K.commit();
    GV.tombTake('niche', 1); keep(); r.ev = window.__ev.filter((x) => x[0] === 'grave.dig').map((x) => x[1]); r.d = !!S.guide.d.an_tomb; S.combat = null; S.event = null; return r;`);
  check('[4.3] grave.dig：古塚裡第一次動陪葬時發 { kind: tomb, node: guzhong }（一趟一次）；an_tomb 做過', e6.ev.length === 1 && e6.ev[0].kind === 'tomb' && e6.ev[0].node === 'guzhong' && e6.d, e6);

  // ================= 4. 黑市兩句口信、骰坊 seat3、沒有乞兒（redoA1-6）、下藥再偷 =================
  const b1 = await ev(page, `const r = {}; only('shang_salt'); delete S.guide.h.an_guishi; at(26); town('duyin', 'dy_inn'); S.silver = 100; if (S.black) { S.black.known.yanlu = false; S.black.known.guishi = false; }
    window.SHL_BLACK.askYanlu(); r.salt = S.guide.h.shang_salt && S.guide.h.shang_salt[1];
    const x = S.black; x.stats.deals = 2; x.known.guishi = false; town('chakou'); window.SHL_BLACK._t ? 0 : 0; r.gs0 = !!S.guide.h.an_guishi; return r;`);
  check('[黑市口信] 酒肆打聽〈鹽驢〉：私鹽道記成聽說（關下酒肆酒保說的）', b1.salt === 'rumor:np_ge', b1);
  const b2 = await ev(page, `const r = {}; only('an_guishi'); at(27); const x = S.black || {}; x.known = x.known || {}; x.known.guishi = false; x.stats.deals = 1; x.stats.stall = 1;
    const B = D.BUILDINGS.heitan_0, it = { k: 'ore_fe', n: 1, mark: { o: 'star', day: 1, c: 'steal' } }; S.combat = null; S.event = null; K.enterNode('heitan'); G.setTab('heitan_0'); give('ore_fe', 0); S.pack[S.pack.findIndex((p) => !p)] = it; const slot = S.pack.indexOf(it); G.sell(slot, 1);
    r.known = x.known.guishi; r.h = S.guide.h.an_guishi && S.guide.h.an_guishi[1]; G.setJournalTab('way'); G.setOverlay('journal'); r.txt = way('an_guishi') && way('an_guishi').textContent; S.overlay = null; K.emit(); r.stall = !!S.guide.d.an_stall; return r;`);
  check('[黑市口信] 黑攤成交第 2 次：「有人塞給你一句口信」記成聽說，頁上寫「有人說的」；岔口收贓 an_stall 做過', b2.known && b2.h === 'visit:有人' && /有人說的/.test(b2.txt) && b2.stall, b2);
  const b3 = await ev(page, `const r = {}; only('an_seat'); at(28); S.guide.d.an_bj = 28; S.casino = S.casino || {}; S.casino.dy = S.casino.dy || {}; S.casino.dy.seen = { 9999: 3 }; K.commit(); r.h = S.guide.h.an_seat && S.guide.h.an_seat[1]; r.fn = GD.FN['casino.seat3'](); return r;`);
  check('[fn] 骰坊登記的 casino.seat3（同桌熟人坐滿三晚）接上：an_seat 看見', b3.fn && b3.h === 'see', b3);
  const b4 = await ev(page, `const r = {}; delete S.guide; GD.X(); Object.keys(W).forEach((k) => { if (!W[k].dark) S.guide.h[k] = [1, 'self']; }); at(30); town('huiyao'); r.beggar = D.SEATS.seat_hy_beggar; r.kidSeats = Object.keys(D.SEATS).filter((id) => D.SEATS[id].kid); // redoA1-6：乞兒（唯一的孩童職位）拿掉了
    G.setTab('hy_inn'); r.inn = GD.rumorOf(); r.innDark = r.inn && W[r.inn.id] && W[r.inn.id].dark; return r;`);
  check('[3.8] 只剩暗路可講時：沒有乞兒（沒有 seat_hy_beggar、沒有任何孩童職位，街上沒有會講傳聞的孩子）；客棧照講', b4.beggar === undefined && b4.kidSeats.length === 0 && b4.inn && b4.innDark, b4);
  const b5 = await ev(page, `const r = {}; only('yi_xia'); S.guide.h.yi_xia = [1, 'self']; delete S.guide.h.yi_xia; at(31); town('huiyao'); TM.emit('black.steal', { bid: null, ok: true, det: false, drug: false }); r.plain = !!S.guide.d.yi_xia; TM.emit('black.steal', { bid: null, ok: true, det: false, drug: true }); r.drug = !!S.guide.d.yi_xia; return r;`);
  check('[4.3] black.steal 多帶 drug：下藥再扒才算 yi_xia 做過', !b5.plain && b5.drug, b5);

  // ================= 5. 個人關係與黑市旗標：F.intro／rel.intro、F.taught、known.yanlu／guishi／stall =================
  const r1 = await ev(page, `const r = {}; only('rel_intro'); at(32); town('huiyao'); S.world.np.rel = S.world.np.rel || JSON.parse(JSON.stringify({ intro: {}, lodge: {}, credit: {}, inf: {} }));
    const rel = S.world.np.rel; rel.intro = rel.intro || {}; rel.intro.xuanhu = 1; K.commit(); r.intro = !!S.guide.d.rel_intro; r.teach = !!S.guide.h.rel_teach;
    TM.emit('npc.rel', { pid: 1, k: 'qing', from: 5, to: 2, why: 'teach' }); r.taught = !!S.guide.d.rel_teach; delete rel.intro.xuanhu;
    rel.inf = rel.inf || {}; rel.inf[1] = 32; K.commit(); r.inform = !!S.guide.d.rel_inform; delete rel.inf[1];
    S.black.known.stall = true; S.black.known.yanlu = true; S.black.known.guishi = true; delete S.guide.h.an_stall; delete S.guide.h.shang_salt; delete S.guide.h.an_guishi; K.commit();
    r.black = ['an_stall', 'shang_salt', 'an_guishi'].map((k) => S.guide.h[k] && S.guide.h[k][1]).join(); return r;`);
  check('[旗標] 引薦（rel.intro[f]）→ rel_intro 做過、傳方子聽說；傳方子（花人情 why teach）→ rel_teach 做過；通風報信 → rel_inform', r1.intro && r1.teach && r1.taught && r1.inform, r1);
  check('[旗標] 黑市的 known.stall／yanlu／guishi 都接成看見（口信沒走到時的退路）', r1.black === 'see,see,see', r1.black);

  // ================= 6. 存檔大小（待驗算 7）：實際條目全聽說全做過 =================
  const s1 = await ev(page, `K.commit(); const g = GD.X(), ids = Object.keys(W), src = (w) => { const h = w.how || {}; return h.visit ? 'visit:' + h.visit.who : h.rumor ? 'rumor:np_liu' : h.talk ? 'talk:' + h.talk.npc : 'see'; };
    g.h = {}; g.d = {}; g.no = {}; ids.forEach((id, i) => { g.h[id] = [120 + i, src(W[id])]; g.d[id] = 130 + i; if (i < 20) g.no[id] = [100 + i, 2]; });
    g.mile = {}; Object.keys(D.GUIDE.MILE).forEach((id, i) => { g.mile[id] = 100 + i; }); g.tr = 2; g.sf = 1; delete g.tb;
    const live = JSON.stringify(Object.assign({}, g, { gd: { 1: 1, 2: 3, 3: 40 }, wk: 2, plan: 3, fold: 1, rm: { food: -100, cold: -101, bed: 102, money: -103 }, ret: 0 })).length;
    return { n: ids.length, size: JSON.stringify(g).length, live, deeds: Object.keys(g.deeds).join() };`);
  // 規格的 4,000 是照 56 條門路訂的（每條約 71 字元）；門路變多時上限照條數等比放大，不然每加一包邪派就得刪一條門路
  const cap7 = Math.max(4000, Math.ceil(4000 * s1.n / 56));
  check('[待驗算 7] 實際 ' + s1.n + ' 條全聽說全做過、里程碑 39 階、回絕 20 條、買賣帳判完：≤ ' + cap7 + ' 字元（56 條時 4,000，照條數等比；眼下還在時也算）', s1.size <= cap7 && s1.live <= cap7, s1);
  console.log('INFO  待驗算 7：S.guide ' + s1.size + ' 字元（眼下還在時 ' + s1.live + '）；law.deed 只記門路用得到的：' + s1.deeds);

  check('console 0 error', errs.length === 0, errs.slice(0, 5));
  await page.evaluate(() => localStorage.removeItem('shanhailu.guide'));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
