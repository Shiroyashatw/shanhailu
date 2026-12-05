/* 《山海錄》DEV-DARK-d 山獵盟的暗路（活捉、活獸、內丹、獸跡、記仇）— 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devdark-d.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devdark-d-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-DARK.md 第 13 節驗收 d 15–17，以及 4.3（活捉、三個買主、盟規）、5.3（記仇）、第 6 節（馴獸棚、沼蠱草棚）、7.2（live、track）。
 * 世界擲骰的分支用「把 K.wrnd 換成固定值」擲出，測完換回。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devdark-d-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function shot(page, name) {
  if (!WANT_SHOTS) return;
  await page.waitForTimeout(120);
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, BK = window.SHL_BLACK, DK = window.SHL_DARK, DH = window.SHL_DARK_HUNT, R = window.SHL_ROUTE, DY = window.SHL_DYN, TM = window.SHL_TIME; let S = G.state;'
  + 'window.__W0 = window.__W0 || K.wrnd; const wAs = (v) => { K.wrnd = () => v; }; const wReset = () => { K.wrnd = window.__W0; };'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  + 'const reset = () => { wReset(); S.combat = null; S.event = null; S.overlay = null; S.case = null; S.loot = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.dead = false;'
  + '  S.wanted = {}; S.hostility = {}; S.karma.k = 0; S.karma.tier = "normal"; S.black = null; S.dark = undefined; S.silver = 300; S.prof.yi.lv = 0; S.attr.kou = 10; S.pack = S.pack.map(() => null); S.ground.items = [];'
  + '  delete S.known.xunshou; delete S.known.gucao; R.ensure(); delete S.ident.guilds.shanlie; delete S.ident.outer.shanlie; delete S.ident.hist.shanlie; S.jobs = []; };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.loot = null; S.townTab = null; K.enterNode(loc); };'
  + 'const inB = (loc, bid) => { at(loc); G.setTab(bid); return S.townTab === bid; };'
  + 'const noon = (d) => { S.t = (d || 6) * 1440 + 11 * 60; };'
  + 'const slot = (k) => S.pack.findIndex((it) => it && it.k === k);'
  + 'const member = (f, rank) => { R.ensure(); delete S.ident.hist[f]; S.ident.guilds[f] = { rank: rank || 0, since: 1, feats: [] }; };'
  + 'const hunt = (id, loc) => { at(loc); K.startCombat([id], { type: "hunt", node: loc }); return S.combat; };'
  + 'const acts = (bid) => DY.bldActs.reduce((a, f) => a.concat(f(bid) || []), []);'
  + 'const newDay = (d) => { S.t = (d - 1) * 1440; TM.emit("time.newDay", { day: d }); };'
  + 'G._debug.calmWx(true); G._debug.forceWeather("clear");';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const watch = (pg) => { pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', (e) => errs.push(String(e))); };
  const URL = base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0';
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(page);
  await page.goto(URL); await page.waitForSelector('[data-testid=town]');

  // ================= [d-15] 活捉 =================
  const d15 = await ev(page, `reset(); noon(); const o = {};
    const c = hunt('wolf', 'kugu'); const a0 = G.combatActions().find((a) => a.id === 'sl_cap'); o.noTrap = !!a0 && a0.disabled;
    K.addItem({ k: 'trap', n: 2 }); const a1 = G.combatActions().find((a) => a.id === 'sl_cap'); o.hpHigh = a1.disabled && /三成/.test(a1.desc);
    c.enemies[0].hp = Math.floor(c.enemies[0].max * 0.3); o.ok = !G.combatActions().find((a) => a.id === 'sl_cap').disabled;
    const k0 = S.stats.kills; G.combatAction('do', 'sl_cap');
    o.scene = S.scene; o.items = S.loot && S.loot.items.join('、'); o.trap = G.countItem('trap'); o.kills = S.stats.kills - k0; o.live = G.countItem('live_wolf');
    G.lootDone();
    // 不是狩獵戰（旅途的劫匪、事件裡的狼）不出現
    at('kugu'); K.startCombat(['wolf'], { type: 'event', node: 'kugu', then: 'kugu' }); o.noEvent = !G.combatActions().some((a) => a.id === 'sl_cap'); S.combat = null;
    // 物品：重 8、不能疊、一般店不收
    const I = D.ITEMS.live_wolf; o.item = [I.wt, I.stack, I.type].join(',');
    inB('huiyao', 'hy_market'); o.shop = G.sellPrice(S.pack[slot('live_wolf')]);
    // 3 日沒賣掉就跑了
    const d0 = G.dayOf(S.t); const n = []; for (let d = d0 + 1; d <= d0 + 3; d++) { newDay(d); n.push(G.countItem('live_wolf')); } o.esc = n.join(','); o.escLog = /咬斷了木條/.test(lastLog());
    return o;`);
  check('[d-15] 狩獵戰裡命 ≤ 30%、身上有夾子才能活捉（沒夾子、命太高時按不了；事件戰鬥沒有這個鈕）', d15.noTrap && d15.hpHigh && d15.ok && d15.noEvent, d15);
  check('[d-15] 活捉：耗夾子 ×1，不算殺、不剝皮，打完得籠中獸（重 8、不能疊、一般店不收）', d15.scene === 'loot' && d15.items === '籠中獸・灰髯狼 ×1' && d15.trap === 1 && d15.kills === 0 && d15.live === 1 && d15.item === '8,1,goods' && d15.shop === 0, d15);
  check('[d-15] 籠中獸 3 日沒賣掉就跑了（第 3 日 00:00），日誌一句', d15.esc === '1,1,0' && d15.escLog, d15);

  // 畫面：行動列上的「活捉」，點下去
  await ui(page, `reset(); noon(); K.addItem({ k: 'trap', n: 1 }); const c = hunt('boar', 'kugu'); c.enemies[0].hp = 6`);
  await page.waitForSelector('[data-testid=act-sl_cap]'); await shot(page, 'devdark-d-01-capture.png');
  await page.click('[data-testid=act-sl_cap]'); await page.waitForSelector('[data-testid=loot]');
  const lootTxt = await page.textContent('[data-testid=loot]');
  check('[d-15] 畫面：行動列有「活捉」，點下去得籠中獸・山豬', /籠中獸・山豬/.test(lootTxt), lootTxt);
  await shot(page, 'devdark-d-02-loot.png');
  await ui(page, 'G.lootDone()');

  // ================= [d-16] 馴獸棚、盟規、記仇 =================
  const d16 = await ev(page, `reset(); noon(); const o = {};
    ['live_wolf', 'live_boar', 'live_redboar', 'live_wolf'].forEach((k) => K.addItem({ k, n: 1 }));
    o.hidden = G.known('xunshou') && !S.known.xunshou; inB('xunshou', 'xunshou_0'); o.hidden = o.hidden && G.sellPrice(S.pack[slot('live_wolf')]) === 0; // DEV-WILD-a：地圖上一直有，沒引薦不收活獸
    S.known.xunshou = true; inB('xunshou', 'xunshou_0');
    o.p = ['live_wolf', 'live_boar', 'live_redboar'].map((k) => G.sellPrice(S.pack[slot(k)])).join(',');
    o.trap = G.shopRows().find((r) => r.it.k === 'trap'); o.trapP = o.trap && G.buyPrice(o.trap); delete o.trap;
    const k0 = S.karma.k; G.sell(slot('live_wolf'), 1); o.dk = S.karma.k - k0; o.intro = !!S.dark.intro.heshou; o.live = DK.n('live');
    G.sell(slot('live_boar'), 1); G.sell(slot('live_redboar'), 1); o.full = /今天收夠了/.test(lastLog()) && slot('live_redboar') >= 0;
    o.hide = G.sellPrice({ k: 'hide', n: 1 });
    // 盟員被同行檢舉（0.15）：除名、記仇 30 日
    reset(); noon(); member('shanlie', 1); K.addItem({ k: 'live_wolf', n: 1 }); S.known.xunshou = true; inB('xunshou', 'xunshou_0'); wAs(0.1); G.sell(slot('live_wolf'), 1); wReset();
    o.rank = R.rankOf('shanlie'); o.hist = S.ident.hist.shanlie && S.ident.hist.shanlie.expelled; o.grudge = S.dark.grudge.shanlie - G.dayOf(S.t);
    // 不是盟員：善惡照算，不除名
    reset(); noon(); K.addItem({ k: 'live_wolf', n: 1 }); S.known.xunshou = true; inB('xunshou', 'xunshou_0'); wAs(0.01); G.sell(slot('live_wolf'), 1); wReset(); o.outsider = !S.dark.grudge.shanlie && S.karma.k < 0;
    return o;`);
  check('[d-16] 馴獸棚要引薦才收活獸（DEV-WILD-a：地點一直在地圖上）；收籠中獸 36／54／160、每日 2 頭；中惡 sell_live、流向 live、記合獸門引薦旗標；捕獸夾賣 10 兩；不收獸皮', d16.hidden && d16.p === '36,54,160' && d16.dk < 0 && d16.intro && d16.live === 1 && d16.full && d16.trapP === 10 && d16.hide === 0, d16);
  check('[d-16] 盟員賣活獸被同行檢舉（0.15）就除名（sl_live）、記仇 30 日；不是盟員只算善惡', d16.rank === -1 && d16.hist === 'sl_live' && d16.grudge === 30 && d16.outsider, d16);

  const d16b = await ev(page, `const o = {}; reset(); noon(10); member('shanlie', 0); R.breakRule('shanlie', 'sl_live', 'eye');
    // 記仇：進獸徑一帶 0.2 遇獵手（先手、不加通緝）；一天最多一次
    at('qingwu'); wAs(0.1); BK.arrive('kugu'); wReset();
    o.foe = S.combat && S.combat.enemies.map((e) => e.name).join(','); o.ambush = S.log.slice(-6).some((l) => /閃過了山獵盟的獵手|山獵盟的獵手攻擊/.test(l.text)); // 先手：開場就出手一次
    const g0 = S.dark.grudge.shanlie; S.combat.enemies.forEach((e) => G._debug.killEnemy(e)); G._debug.victory(); G.lootDone();
    o.wanted = Object.keys(S.wanted).filter((k) => S.wanted[k] && S.wanted[k].w > 0).length; o.ext = S.dark.grudge.shanlie - g0;
    at('qingwu'); wAs(0.1); o.again = BK.arrive('kugu'); wReset();
    // 記仇期間：獵棚不收不賣、不能重新入盟
    inB('liepeng', 'liepeng_0'); K.addItem({ k: 'hide', n: 1 }); const s0 = S.silver; G.sell(slot('hide'), 1); o.noSell = slot('hide') >= 0 && /不跟你做買賣/.test(lastLog());
    G.buy(0); o.noBuy = S.silver === s0; o.rejoin = R.canJoin('shanlie').ok === false;
    // 記仇過了
    S.dark.grudge.shanlie = G.dayOf(S.t) - 1; at('qingwu'); wAs(0.01); o.after = BK.arrive('kugu') === false && !S.combat; wReset();
    return o;`);
  check('[d-16] 記仇：進枯骨獸徑遇「山獵盟的獵手」（先手）；殺了不加通緝、記仇 +15 日；同一天不再擲；過期就不來', d16b.foe === '山獵盟的獵手' && d16b.ambush && d16b.wanted === 0 && d16b.ext === 15 && !d16b.again && d16b.after, d16b);
  check('[d-16] 記仇期間獵棚不收不賣、不能重新入盟', d16b.noSell && d16b.noBuy && d16b.rejoin, d16b);
  await ui(page, `reset(); noon(10); member('shanlie', 0); R.breakRule('shanlie', 'sl_live', 'eye'); at('qingwu'); wAs(0.1); BK.arrive('kugu'); wReset()`);
  await shot(page, 'devdark-d-03-grudge.png');

  // ================= [d-17] 獸跡賣斷路幫 =================
  const d17 = await ev(page, `reset(); noon(); const o = {}; member('shanlie', 1);
    S.jobs.push({ id: 'jt1', f: 'shanlie', kind: 'sl_mark', enemy: 'wolf', loc: 'kugu', rare: false, due: G.dayOf(S.t) + 5 });
    o.none = acts('xunshou_0').filter((a) => /^dk_/.test(a.k)).length === 0; // DEV-WILD-c：分店的動靜另有本地委託（wq_），這裡只看黑市的
    inB('heitan', 'heitan_0'); const A = acts('heitan_0').filter((a) => /^dk_track/.test(a.k)); o.n = A.length; o.label = A[0] && A[0].label;
    const s0 = S.silver, k0 = S.karma.k, r0 = R.repOf ? R.repOf('shanlie') : 0; wAs(0.5); A[0].run(); wReset();
    o.got = S.silver - s0; o.dk = S.karma.k - k0; o.job = S.jobs.some((j) => j.id === 'jt1'); o.rank = R.rankOf('shanlie'); o.until = S.dark.flow.track.kugu - G.dayOf(S.t);
    S.jobs.push({ id: 'jt2', f: 'shanlie', kind: 'sl_mark', enemy: 'boar', loc: 'kugu', rare: false, due: G.dayOf(S.t) + 5 }); o.full = acts('heitan_0').find((a) => a.k === 'dk_track:jt2').off;
    // 那個地點的獸跡差事不出
    o.locs = R.hunt.markLocs('wolf').includes('kugu');
    // 那裡的狩獵戰 0.3 換成搶獵的匪 ×2
    wAs(0.2); hunt('wolf', 'kugu'); wReset(); o.foes = S.combat.enemies.map((e) => e.id + ':' + e.name).join(','); S.combat = null;
    wAs(0.5); hunt('wolf', 'kugu'); wReset(); o.calm = S.combat.enemies.map((e) => e.id).join(','); S.combat = null;
    // 3 日後就過了
    const d0 = G.dayOf(S.t); newDay(d0 + 3); wAs(0.01); hunt('wolf', 'kugu'); wReset(); o.later = S.combat.enemies.map((e) => e.id).join(','); S.combat = null;
    // 盟員被檢舉（0.20）：除名（sl_poach）
    reset(); noon(); member('shanlie', 1); S.jobs.push({ id: 'jt3', f: 'shanlie', kind: 'sl_mark', enemy: 'wolf', loc: 'sj05', rare: false, due: G.dayOf(S.t) + 5 });
    inB('heitan', 'heitan_0'); wAs(0.15); acts('heitan_0').find((a) => a.k === 'dk_track:jt3').run(); wReset(); o.expel = S.ident.hist.shanlie && S.ident.hist.shanlie.expelled;
    return o;`);
  check('[d-17] 黑攤「動靜」賣手上的獸跡：15 兩、輕惡 sell_track、差事當場作廢（不除名）、1 張／日；那個地點 3 日內不出獸跡差事', d17.none && d17.n === 1 && d17.got === 15 && d17.dk < 0 && !d17.job && d17.rank === 1 && d17.until === 2 && d17.full && !d17.locs, d17);
  check('[d-17] 賣過獸跡的地點，3 日內狩獵戰 0.3 變成搶獵的匪 ×2；沒擲中、過期就照舊', d17.foes === 'bandit:搶獵的匪,bandit:搶獵的匪' && d17.calm === 'wolf' && d17.later === 'wolf', d17);
  check('[d-17] 盟員賣獸跡被檢舉（0.20）就除名（sl_poach）', d17.expel === 'sl_poach', d17);

  // ================= [4.3] 寄魂鋪收內丹 =================
  const core = await ev(page, `reset(); noon(); const o = {};
    BK.X().known.guishi = true; inB('houxiang', 'houxiang_2'); K.addItem({ k: 'beast_core', n: 2 });
    o.p = G.sellPrice(S.pack[slot('beast_core')]); const k0 = S.karma.k; G.sell(slot('beast_core'), 2); o.left = G.countItem('beast_core'); o.dk = S.karma.k - k0; o.core = DK.n('core');
    G.sell(slot('beast_core'), 1); o.full = /今天收夠了/.test(lastLog());
    o.def = TM.modAdd('tide.def', { town: 'huiyao', day: 1 });
    // 盟員被檢舉（0.10）：不除名，山獵盟聲望 −3
    reset(); noon(); member('shanlie', 1); S.rep.shanlie = 10; BK.X().known.guishi = true; inB('houxiang', 'houxiang_2'); K.addItem({ k: 'beast_core', n: 1 }); wAs(0.05); G.sell(slot('beast_core'), 1); wReset();
    o.rank = R.rankOf('shanlie'); o.rep = S.rep.shanlie;
    return o;`);
  check('[4.3] 寄魂鋪收異獸內丹 82、每日 1 顆；中惡 aid_jiuyou、流向 core（獸潮守方 −0.05）', core.p === 82 && core.left === 1 && core.dk < 0 && core.core === 1 && core.full && Math.abs(core.def + 0.05) < 1e-9, core);
  check('[4.3] 盟員賣內丹被檢舉：不除名，山獵盟聲望 −3', core.rank === 1 && core.rep === 7, core);

  // ================= [第 6 節] 兩個新點怎麼解開 =================
  const open6 = await ev(page, `reset(); noon(); const o = {};
    // 黑攤成交 3 次：攤主引薦
    BK.X().stats.stall = 3; inB('heitan', 'heitan_0'); K.addItem({ k: 'hide', n: 1 }); BK.X().stats.stall = 2; K.addItem({ k: 'salt', n: 1, mark: { o: 'star', day: 1, c: 'rob' } }); G.sell(slot('salt'), 1); o.stall = !!S.known.xunshou && /馴獸棚/.test(lastLog(3)); // DEV-WILD-a：S.known.xunshou＝被引薦過
    // 黑水聲望 10：換日時
    reset(); noon(); BK.X().rep = 10; newDay(G.dayOf(S.t) + 1); o.rep = !!S.known.xunshou;
    // 獸巢事件「助合獸門活捉」
    reset(); noon(); K.gameEvent('dyn.ev.end', { key: 'fac_hunt_den', result: 'catch' }); o.hes = !!S.known.xunshou;
    // 沼蠱草棚：沼民水寨竹樓打聽〈沼蠱師〉
    reset(); noon(); o.gHidden = !S.known.gucao && G.known('gucao'); inB('fz06', 'fz06_1'); const a = acts('fz06_1').find((x) => x.k === 'dk_gumu'); const s0 = S.silver; a.run();
    o.gucao = !!S.known.gucao && S.silver < s0 && S.dark.intro.gumu; o.gone = !acts('fz06_1').some((x) => x.k === 'dk_gumu');
    // 草棚收毒藤（DEV-DARK-b 的買主 gucao_0）
    inB('gucao', 'gucao_0'); K.addItem({ k: 'vine_du', n: 1 }); o.vine = G.sellPrice(S.pack[slot('vine_du')]); o.vineWant = Math.floor(D.PRICES.duyin.vine_du * 1.5);
    return o;`);
  check('[6] 馴獸棚的引薦：黑攤成交 3 次（攤主說一句）、黑水聲望 ≥ 10、獸巢事件助合獸門，三條都解得開', open6.stall && open6.rep && open6.hes, open6);
  check('[6] 沼蠱草棚：在沼民水寨竹樓請酒打聽〈沼蠱師〉才有引薦（DEV-WILD-a：地點一直在地圖上）；草棚照 DEV-DARK-b 的買主收毒藤（渡陰關行情 ×1.5）', open6.gHidden && open6.gucao && open6.gone && open6.vine === open6.vineWant, open6);
  await ui(page, `reset(); noon(); inB('fz06', 'fz06_1')`); await shot(page, 'devdark-d-04-fz06.png');

  // ================= [7.2] 流向 live：縫過的獸 =================
  const sewn = await ev(page, `reset(); noon(); const o = {}; DK.add('live', 3);
    wAs(0.25); hunt('wolf', 'kugu'); wReset(); o.foe = S.combat.enemies.map((e) => e.id + ':' + e.name + ':' + e.hp).join(','); o.first = /縫過的疤/.test(S.log.map((l) => l.text).join('')); K.addItem({ k: 'trap', n: 1 }); S.combat.enemies[0].hp = 5; o.noCap = G.combatActions().find((a) => a.id === 'sl_cap').disabled; S.combat = null;
    wAs(0.35); hunt('wolf', 'kugu'); wReset(); o.cap = S.combat.enemies[0].id; S.combat = null;
    wAs(0.01); hunt('leech', 'fuzhao'); wReset(); o.away = S.combat.enemies[0].id; S.combat = null;
    return o;`);
  check('[7.2] 流向 live：獸徑的狩獵戰有 min(0.3, 0.1 × 頭數) 換成「縫過的獸」（赤鬃異豬的數值、不能活捉）；別處不換', sewn.foe === 'redboar:縫過的獸:58' && sewn.first && sewn.noCap && sewn.cap === 'wolf' && sewn.away === 'leech', sewn);

  // ================= 舊存檔、沒做暗事 =================
  const old = await ev(page, `reset(); noon(); const o = {}; const n0 = S.log.length; for (let d = 40; d <= 44; d++) newDay(d);
    hunt('wolf', 'kugu'); o.foe = S.combat.enemies[0].id; S.combat = null;
    o.dark = S.dark === undefined; o.log = S.log.slice(n0).filter((l) => /籠|獵手|馴獸棚/.test(l.text)).length;
    return o;`);
  check('[全包] 沒做暗事時沒有 S.dark、狩獵戰照舊、沒有額外日誌', old.dark && old.foe === 'wolf' && old.log === 0, old);

  check('沒有 console 錯誤', errs.length === 0, errs.slice(0, 3));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass < results.length ? '，' + (results.length - pass) + ' FAIL' : ''));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
