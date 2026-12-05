/* 《山海錄》DEV-DARK-b 懸壺社的暗路、偷劫收入重排、摻水假藥 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devdark-b.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devdark-b-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-DARK.md 第 13 節驗收 b 7–10，以及 3.4（藥印）、4.1（懸壺社的黑買主、假藥）、4.6（偷劫的數字與世界後果）、第 6 節（後巷三棟）。
 * 世界擲骰的分支用「把 K.wrnd 換成固定值」擲出，測完換回；S.rng 的分支用 rndAs。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devdark-b-1130');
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

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, BK = window.SHL_BLACK, DK = window.SHL_DARK, R = window.SHL_ROUTE, L = window.SHL_LAW, DY = window.SHL_DYN, SI = window.SHL_SITES, CR = window.SHL_CRAFT; let S = G.state;'
  + 'const HL = R.heal, FK = HL.fake, DL = CR.K("yao").dilute;'
  + 'window.__W0 = window.__W0 || K.wrnd; const wAs = (v) => { K.wrnd = () => v; }; const wReset = () => { K.wrnd = window.__W0; };'
  + 'window.__R0 = window.__R0 || K.rnd; const rndAs = (v) => { const q = [].concat(v); K.rnd = () => (q.length > 1 ? q.shift() : q[0]); }; const rndReset = () => { K.rnd = window.__R0; };'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  + 'const reset = () => { wReset(); rndReset(); S.combat = null; S.event = null; S.overlay = null; S.case = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.dead = false;'
  + '  S.wanted = {}; S.hostility = {}; S.karma.k = 0; S.karma.tier = "normal"; S.black = null; S.dark = undefined; S.silver = 300; S.prof.yi.lv = 0; S.attr.kou = 10; S.pack = S.pack.map(() => null);'
  + '  R.ensure(); delete S.ident.guilds.xuanhu; delete S.ident.hist.xuanhu; if (S.ident.x) delete S.ident.x.xuanhu; S.dyn && (S.dyn.pulse = {}); };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; K.enterNode(loc); };'
  + 'const inB = (loc, bid) => { at(loc); G.setTab(bid); return S.townTab === bid; };'
  + 'const noon = (d) => { S.t = (d || 6) * 1440 + 11 * 60; }; const night = (d) => { S.t = (d || 6) * 1440 + 22 * 60; };'
  + 'const guishi = () => { BK.X().known.guishi = true; BK.X().known.yanlu = true; BK.X().raidDay = G.Time.wdayOf(S.t); inB("houxiang", "houxiang_0"); };'
  + 'const idx = (f) => S.pack.findIndex((it) => it && f(it)); const slot = (k) => idx((it) => it.k === k); const rid = (r) => idx((it) => it.m && it.m.rid === r);'
  + 'const member = (f, rank) => { R.ensure(); delete S.ident.hist[f]; S.ident.guilds[f] = { rank: rank || 0, since: 1, feats: [] }; };'
  // 照圖譜煉一份（照 CR.brew 的成品規則：照方子的凡品沒有 m，除非 post 掛點要留）
  + 'const brew = (r, n) => { const RC = CR.recipe("yao", r), mats = Object.keys(RC.mats).map((k) => ({ k, q: "white", n: RC.mats[k] })); const pr = CR.product("yao", CR.compute("yao", mats, [].concat(RC.lead)[0], RC.method), RC, "white", [], null); return pr.plain ? { k: pr.k, n: n || 1 } : { k: pr.k, n: n || 1, m: pr.m }; };'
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
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); require('./lib-bp').patch(page); // DEV-UI2-f：沒有 bp=flat 了，點建築裡的鈕之前先走到它所在的子頁 watch(page);
  await page.goto(URL); await page.waitForSelector('[data-testid=town]');

  // ================= [b-7] 鬼市三種暗藥、牙行、寄魂鋪 =================
  const b7 = await ev(page, `reset(); night(); const o = {}; window.SHL._debug.season(false);
    K.addItem(BK.drug('r_mh', 4)); K.addItem(BK.drug('r_ruanjin', 1)); K.addItem(BK.drug('r_dc', 1)); guishi();
    o.p = ['r_mh', 'r_ruanjin', 'r_dc'].map((r) => G.sellPrice(S.pack[rid(r)])).join(',');
    G.sell(rid('r_mh'), 3); G.sell(rid('r_dc'), 1); o.cap = G.countItem('yao_jiu') + G.countItem('yao_san'); G.sell(rid('r_ruanjin'), 1); o.full = /今天收夠了/.test(lastLog()) && rid('r_ruanjin') >= 0;
    o.flow = [DK.n('mh'), DK.n('dc')].join(',');
    // 牙行：黑水聲望不到 10 不開門（照舊看一句、有偵察鈕）；到了收 48、每日 2 份、重惡 −6、流向 yh
    G.setTab(null); G.setTab('houxiang_1'); o.yaIn = S.townTab === 'houxiang_1'; o.scoutBtn = BK.bldBtn(S, D.BUILDINGS.houxiang_1).includes('black-scout');
    G.sell(rid('r_mh'), 1); o.yaNo = /不做生客/.test(lastLog()) && rid('r_mh') >= 0;
    BK.X().rep = 10; o.ya = G.sellPrice(S.pack[rid('r_mh')]); const k0 = S.karma.k; G.sell(rid('r_mh'), 1); o.yaDk = S.karma.k - k0; o.yh = DK.n('yh'); o.noScout = !BK.bldBtn(S, D.BUILDINGS.houxiang_1).includes('black-scout');
    // 寄魂鋪：身上沒有斷腸散或內丹不開門；帶著斷腸散收 84、流向 dc ×2
    G.setTab(null); G.setTab('houxiang_2'); K.addItem({ k: 'herb_zx', n: 1 }); G.sell(slot('herb_zx'), 1); o.jiNo = /沒有我要的東西/.test(lastLog());
    K.addItem(BK.drug('r_dc', 1)); o.ji = G.sellPrice(S.pack[rid('r_dc')]); const k1 = S.karma.k; G.sell(rid('r_dc'), 1); o.jiDk = S.karma.k - k1; o.dc = DK.n('dc');
    o.huangu = D.BUILDINGS.houxiang_3.type + ':' + D.BUILDINGS.houxiang_3.black; window.SHL._debug.season(true);
    return o;`);
  check('[b-7] 鬼市固定黑價：蒙汗藥 34、軟筋散 20、斷腸散 60；三種合計每日 4 份，第 5 份拒收；流向 mh、dc', b7.p === '34,20,60' && b7.cap === 1 && b7.full && b7.flow === '3,1', b7);
  check('[b-7] 牙行：黑水聲望不到 10 時照舊只看一句（有偵察鈕、進門不擋）；到 10 收蒙汗藥 48，重惡 −6（supply_renlu）、流向 yh', b7.yaIn && b7.scoutBtn && b7.yaNo && b7.ya === 48 && b7.yaDk === -6 && b7.yh === 1 && b7.noScout, b7);
  check('[b-7] 寄魂鋪：身上沒有斷腸散或內丹不開門；帶著斷腸散收 84、重惡 −6（supply_kill）、流向 dc 記 2 份；換骨暗診也改成 market（收什麼歸 DARK-c）', b7.jiNo && b7.ji === 84 && b7.jiDk === -6 && b7.dc === 3 && b7.huangu === 'market:huangu', b7);
  await ui(page, `BK.X().rep = 0; G.setTab(null); G.setTab('houxiang_1'); BK.scout()`); await shot(page, 'devdark-b-01-yahang-shut.png');

  // ================= [4.1・3.4] 黑攤收傷藥、藥印、落款追查 =================
  const b2 = await ev(page, `reset(); noon(); const o = {}; member('xuanhu', 1);
    // 藥印：成員在藥鋪的藥爐煉的金創藥水留 m.sign（照方子的凡品本來沒有 m）；切換開關後不打藥印
    at('huiyao'); G.setTab('hy_apoth'); const a = brew('r_hp', 2); o.sign = a.m && a.m.sign && a.m.sign.f + ':' + a.m.sign.mark;
    const x = HL.X(true); x.unsigned = true; const b = brew('r_hp', 2); x.unsigned = false; o.unsigned = b.m && b.m.sign.mark === false;
    o.dark = !brew('r_mh').m.sign; S.ident.guilds.xuanhu.rank = -1; delete S.ident.guilds.xuanhu; o.nonMember = !brew('r_hp').m; member('xuanhu', 1);
    o.btn = R.actionsAt('entry').some((q) => q.id === 'xh_sign');
    K.addItem(a); K.addItem(b); o.priceSigned = G.sellPrice(S.pack[idx((it) => it.m && it.m.sign && it.m.sign.mark)]); o.priceUnsigned = G.sellPrice(S.pack[idx((it) => it.m && it.m.sign && !it.m.sign.mark)]);
    // 黑攤：金創藥水 12、解毒丸 10，兩種合計每日 5 份；資匪記流向 heal，有藥印的記下落款
    // 九 17：黑攤只收自己煉的（有 m）；解毒丸這裡用不打藥印的自煉，店裡買的另外試
    x.unsigned = true; K.addItem(brew('r_anti', 2)); x.unsigned = false; K.addItem({ k: 'antidote', n: 1 }); K.addItem({ k: 'pot_hp', n: 1 }); const own = (it) => it.k === 'antidote' && it.m;
    inB('heitan', 'heitan_0'); o.hp = G.sellPrice(S.pack[idx((it) => it.k === 'pot_hp' && it.m && it.m.sign && it.m.sign.mark)]); o.anti = G.sellPrice(S.pack[idx(own)]);
    const c0 = [G.countItem('pot_hp'), G.countItem('antidote'), S.silver];
    G.sell(idx((it) => it.k === 'pot_hp' && !it.m), 1); o.shopNo = /自己煉/.test(lastLog()); G.sell(idx((it) => it.k === 'antidote' && !it.m), 1); o.shopNo2 = /自己煉/.test(lastLog()) && [G.countItem('pot_hp'), G.countItem('antidote'), S.silver].join() === c0.join();
    wAs(0.99); G.sell(idx((it) => it.k === 'pot_hp' && it.m && it.m.sign && it.m.sign.mark), 2); G.sell(idx((it) => it.k === 'pot_hp' && it.m && it.m.sign), 2); G.sell(idx(own), 2); wReset();
    o.left = S.pack.filter((it) => it && own(it)).reduce((a, it) => a + it.n, 0); o.heal = DK.n('heal'); o.signed = S.dark.flow.heal.filter((e) => e.sign).length;
    // 據點被端時追到有藥印的那一份：日誌寫「藥印」、王法 +15、懸壺社除名（xh_evil）
    S.world.region.crew = 0.5; S.world.region.crewWiped = false; wAs(0.1); G._debug.banditKilled(); wReset();
    o.log = S.log.slice(-8).map((l) => l.text).join('｜'); o.w = S.wanted.wang && S.wanted.wang.w; o.rank = R.rankOf('xuanhu');
    return o;`);
  check('[3.4] 藥印：懸壺社成員在藥鋪的藥爐煉的藥留 m.sign（照方子的凡品也留）；開關切到不打時 mark false；暗藥、非成員沒有藥印；三處入口有開關', b2.sign === 'xuanhu:true' && b2.unsigned && b2.dark && b2.nonMember && b2.btn, b2);
  check('[3.4] 不打藥印的藥賣藥鋪打八折', b2.priceUnsigned === Math.floor(b2.priceSigned * 0.8) || Math.abs(b2.priceUnsigned - b2.priceSigned * 0.8) <= 1, b2);
  check('[4.1、FIX9 九 17] 黑攤固定黑價（自己煉的）：金創藥水 12、解毒丸 10；兩種合計每日 5 份（第 6 份拒收）；流向 heal 記 5 份、有藥印的 2 份帶落款', b2.hp === 12 && b2.anti === 10 && b2.left === 1 && b2.heal === 5 && b2.signed === 2, b2);
  check('[FIX9 九 17] 黑攤不收店裡買的金創藥水、解毒丸（說一句理由，東西留在身上）', b2.shopNo && b2.shopNo2, b2);
  check('[3.3・3.4] 據點被端：追到有藥印的金創藥水，日誌寫出藥印、王法 +15、懸壺社除名', /藥印的金創藥水/.test(b2.log) && b2.w === 15 && b2.rank === -1, b2);

  // ================= [b-8] 埋伏 1 小時、行人 8–20、行商的貨從新的四種抽 =================
  const b8 = await ev(page, `reset(); noon(); const o = {}; at('gd19'); const t0 = S.t; rndAs(0.01); BK.ambush(); o.h = (S.t - t0) / 60; rndReset();
    o.who = S.event && S.event.who; const s0 = S.silver; G.eventChoose('demand'); o.walker = S.silver - s0;
    const ws = []; for (let k = 0; k < 40; k++) { at('gd19'); BK.openAmb('walker'); const s1 = S.silver; BK.choose('demand', S.event); ws.push(S.silver - s1); } o.wmin = Math.min(...ws); o.wmax = Math.max(...ws);
    const goods = {}, ns = []; for (let k = 0; k < 40; k++) { S.pack = S.pack.map(() => null); at('gd19'); BK.openAmb('trader'); K.addItem(BK.drug('r_mh', 1)); BK.choose('drug', S.event); const g = S.pack.filter((it) => it && BK.markOf(it)); ns.push(g.reduce((a, it) => a + it.n, 0)); g.forEach((it) => { goods[it.k] = 1; }); }
    o.goods = Object.keys(goods).sort().join(','); o.nmin = Math.min(...ns); o.nmax = Math.max(...ns); o.note = BK.wildHtml(S).includes('1 小時');
    return o;`);
  check('[b-8] 埋伏一次 1 小時；行人給 8–20 兩；行商的貨 2–3 件，從鹽、完整獸皮、赤銅、金創藥水抽', b8.h === 1 && b8.wmin >= 8 && b8.wmax <= 20 && b8.nmin >= 2 && b8.nmax <= 3 && b8.goods.split(',').every((k) => ['salt', 'hide_fine', 'ore_cu', 'pot_hp'].includes(k)) && b8.note, b8);

  // ================= [4.6] 扒錢袋看繁榮、偷成功治安 −0.2、同鎮被發現 3 次加派、劫天星行商、劫巡邏 =================
  const b46 = await ev(page, `reset(); const o = {}; const T = S.world.towns;
    // DEV-FOLK：錢袋是那個人身上那筆（D.FOLK.BAG）× 同一個繁榮係數：同一批人、同一個時段，繁榮 20 跟 90 各看一次；再真的扒一次看治安脈衝
    const FO = window.SHL_TOWNSFOLK, P0 = T.duyin.P, lo = [], hi = [], purse = (k) => (FO.bag(k).find((r) => r.rk === 'purse') || { silver: 0 }).silver;
    for (let d = 40; d < 55; d++) { noon(d); at('duyin'); FO.scene().walk.forEach((k) => { T.duyin.P = 20; const a = purse(k); T.duyin.P = 90; const b = purse(k); if (a || b) { lo.push(a); hi.push(b); } }); }
    T.duyin.P = 90; noon(56); at('duyin'); rndAs([0.0, 0.99]); BK.steal('street', false); rndReset(); T.duyin.P = P0;
    o.lo = [Math.min(...lo), Math.max(...lo)]; o.hi = [Math.min(...hi), Math.max(...hi)]; o.loAvg = lo.reduce((a, b) => a + b, 0) / lo.length; o.hiAvg = hi.reduce((a, b) => a + b, 0) / hi.length;
    o.pulse = S.dyn.pulse.duyin && S.dyn.pulse.duyin.O;
    // 同鎮 7 日內被發現 3 次：鎮衙加派 7 日，發現率 +0.1
    reset(); const d0 = L.pDetect({ loc: 'huiyao' }); for (let k = 0; k < 3; k++) { noon(30 + k); at('huiyao'); delete BK.X().stole['street:huiyao']; rndAs(0.99); BK.steal('street', false); rndReset(); S.event = null; S.case = null; S.wanted = {}; }
    o.watch = S.dark.watch.huiyao - G.dayOf(S.t); o.det = Math.round((L.pDetect({ loc: 'huiyao' }) - d0) * 100) / 100; o.watchLog = S.log.some((l) => /加派了人手/.test(l.text));
    // 劫天星行商：灰窯繁榮脈衝 −0.2；劫巡邏：那一處 5 日內發現率 +0.1
    reset(); noon(); at('gd19'); BK.openAmb('trader'); K.addItem(BK.drug('r_mh', 1)); BK.choose('drug', S.event); o.star = S.dyn.pulse.huiyao && S.dyn.pulse.huiyao.P;
    BK.openAmb('patrol'); BK.choose('fight', S.event); S.combat.enemies.forEach((e) => G._debug.killEnemy(e)); G._debug.victory(); G.lootDone(); o.patrol = S.dark.watch.gd19 - G.dayOf(S.t);
    return o;`);
  check('[4.6] 扒錢袋（DEV-FOLK 改：他身上那筆）×（繁榮 ÷ 50，夾 0.6–1.4）：同一批人繁榮 90 比繁榮 20 平均多兩倍以上；偷成功該鎮治安脈衝 −0.2', b46.hiAvg > b46.loAvg * 2 && b46.pulse <= -0.2, b46);
  check('[4.6] 同一鎮 7 日內被發現 3 次：鎮衙加派 7 日（發現率 +0.1），日誌寫一句', b46.watch === 6 && b46.det === 0.1 && b46.watchLog, b46);
  check('[4.6] 劫天星行商：灰窯繁榮脈衝 −0.2；劫巡邏：該處 5 日內發現率 +0.1', b46.star === -0.2 && b46.patrol === 4, b46);

  // ================= [b-9] 野徑劫道 3 次搶地盤：路障 ×3、進地盤被埋伏；孝敬 −1；據點被端歸 0 =================
  const b9 = await ev(page, `reset(); noon(); const o = {};
    S.world.region.crew = 3; S.world.region.crewWiped = false;
    const trail = 'cangyan'; /* 斷路幫地盤裡唯一的野徑埋伏點：藏鹽谷（YJ-18，私鹽道從岔口出去的第一站） */ BK.unlockYanlu();
    o.trail = trail; o.fee0 = SI.tollFee('luzhang');
    for (let k = 0; k < 3; k++) { at(trail); BK.openAmb('walker'); BK.choose('demand', S.event); }
    o.gang = S.dark.gang; o.fee = SI.tollFee('luzhang'); o.turf = S.log.some((l) => /斷路幫的地盤/.test(l.text));
    // 進岔口一帶：擲中 0.3 時被兩個劫匪埋伏；同一天不再擲
    S.event = null; wAs(0.1); const hit = BK.arrive('chakou'); o.amb = hit && S.combat && S.combat.enemies.length; S.combat = null; S.scene = 'map'; o.again = BK.arrive('chakou'); wReset();
    // 孝敬：交出劫來的貨，帳 −1，搶地盤結束
    K.addItem(BK.mkItem('salt', 2, 'star', 'rob')); inB('heitan', 'heitan_0'); o.tbtn = BK.bldBtn(S, D.BUILDINGS.heitan_0).includes('black-tribute'); BK.uiAct('tribute');
    o.after = S.dark.gang; o.salt = G.countItem('salt'); o.fee2 = SI.tollFee('luzhang');
    // 據點被端歸 0
    S.dark.gang = 3; S.dark.gangUntil = G.dayOf(S.t) + 5; S.world.region.crew = 0.5; S.world.region.crewWiped = false; G._debug.banditKilled(); o.wiped = S.dark.gang + ':' + S.dark.gangUntil;
    // 官道劫道不算
    S.dark.gang = 0; at('gd19'); BK.openAmb('walker'); BK.choose('demand', S.event); o.road = S.dark.gang;
    return o;`);
  check('[b-9] 野徑（斷路幫地盤）劫第三次之後，岔口路障對你收 3 倍買路錢，並寫一句', !!b9.trail && b9.gang === 3 && b9.fee === b9.fee0 * 3 && b9.fee0 > 0 && b9.turf, b9);
  check('[4.6] 搶地盤時進岔口一帶有 0.3 被劫匪 ×2 埋伏（一天最多一次）；黑攤孝敬劫來的貨：帳 −1、貨收走、路障恢復原價；據點被端歸 0；官道劫道不算', b9.amb === 2 && b9.again === false && b9.tbtn && b9.after === 2 && b9.salt === 0 && b9.fee2 === b9.fee0 && b9.wiped === '0:-1' && b9.road === 0, b9);

  // ================= [b-10] 摻水假藥 =================
  const b10 = await ev(page, `reset(); noon(); const o = {};
    // 店裡買的金創藥水（沒有 m）不能摻
    K.addItem({ k: 'pot_hp', n: 2 }); inB('huiyao', 'hy_apoth'); G.openFurnace(); /* DEV-UI2-f：摻水鈕在藥爐工作台裡 */ o.shop = FK.dilute() === false && /不行/.test(lastLog()); o.btn0 = !document.querySelector('[data-testid=btn-dilute]');
    // 自己煉的（有 m 的湯）：半小時，得 2 份外觀相同、效果減半的摻水藥，掛在湯的底物品上
    K.addItem(BK.drug('r_hp', 1)); K.commit(); o.btn1 = !!document.querySelector('[data-testid=btn-dilute]');
    const real = S.pack[idx((it) => it.m && it.m.rid === 'r_hp')], t0 = S.t, name = G.itemName(Object.assign({}, real, { n: 1 }));
    document.querySelector('[data-testid=btn-dilute]').click(); G.setOverlay(null);
    const f = S.pack[idx((it) => it.m && it.m.fake)]; o.h = (S.t - t0) / 60; o.n = f && f.n; o.k = f && f.k; o.same = f && G.itemName(Object.assign({}, f, { n: 1 })) === name; o.hp = f && f.m.use.hp; o.realGone = idx((it) => it.m && it.m.rid === 'r_hp' && !it.m.fake) < 0;
    // 行醫不列假藥；差事（數舊物品 id）不算假藥
    o.order = G.countItem('pot_hp') === 2;
    // 賣藥鋪照真藥收；當天同店第二份起擲 0.25：擲中當場看穿、7 日不收你的藥、輕惡 sell_fake
    const p = G.sellPrice(f); o.price = p > 0; wAs(0.99); G.sell(idx((it) => it.m && it.m.fake), 1); o.sold1 = G.countItem('yao_tang') === 1;
    const k0 = S.karma.k; wAs(0.1); G.sell(idx((it) => it.m && it.m.fake), 1); wReset(); o.seen = /兌了水/.test(lastLog(4)) && G.countItem('yao_tang') === 1; o.dk = S.karma.k - k0;
    G.sell(slot('pot_hp'), 1); o.ban = /不收了/.test(lastLog()) && G.countItem('pot_hp') === 2; o.banDays = S.dark.fakeBan.hy_apoth - G.dayOf(S.t);
    o.fakeTown = S.dark.flow.fake.huiyao - G.dayOf(S.t);
    return o;`);
  check('[b-10] 店裡買的藥不能摻（藥爐列沒有摻水鈕）；自己煉的湯點「摻水」：半小時得 2 份同名、效果減半的假藥', b10.shop && b10.btn0 && b10.btn1 && b10.h === 0.5 && b10.n === 2 && b10.k === 'yao_tang' && b10.same && b10.hp === 15 && b10.realGone, b10);
  check('[4.1] 假藥照真藥賣給藥鋪；差事數不到假藥；當天同店第二份擲中 0.25 被當場看穿：不收、輕惡、7 日不收你的藥；賣出的鎮記流向 fake 3 日', b10.price && b10.order && b10.sold1 && b10.seen && b10.dk < 0 && b10.ban && b10.banDays === 6 && b10.fakeTown === 2, b10);
  await shot(page, 'devdark-b-02-fake-seen.png');
  await ui(page, `reset(); noon(); K.addItem(BK.drug('r_hp', 1)); inB('huiyao', 'hy_apoth')`); await shot(page, 'devdark-b-03-dilute-btn.png');
  await ui(page, `reset(); noon(); member('xuanhu', 1); inB('huiyao', 'hy_apoth'); R.open('xuanhu')`); await shot(page, 'devdark-b-04-sign-toggle.png');

  const b10b = await ev(page, `reset(); noon(); const o = {}; member('xuanhu', 1);
    K.addItem(BK.drug('r_hp', 1)); inB('duyin', 'dy_apoth'); FK.dilute();
    wAs(0.99); G.sell(idx((it) => it.m && it.m.fake), 1); wReset(); o.rank0 = R.rankOf('xuanhu');
    // 隔天 00:00 擲 0.15：認出了 → 懸壺社成員必被除名、這家店 7 日不收
    wAs(0.1); S.t = G.dayOf(S.t) * 1440; window.SHL_TIME.emit('time.newDay', { day: G.dayOf(S.t) }); wReset();
    o.rank = R.rankOf('xuanhu'); o.hist = S.ident.hist.xuanhu && S.ident.hist.xuanhu.expelled; o.log = S.log.slice(-6).map((l) => l.text).join('｜'); o.ban = S.dark.fakeBan.dy_apoth >= G.dayOf(S.t);
    // 沒認出（擲 0.5）：什麼事也沒有，紀錄清掉
    reset(); noon(); K.addItem(BK.drug('r_hp', 1)); inB('huiyao', 'hy_apoth'); FK.dilute(); wAs(0.99); G.sell(idx((it) => it.m && it.m.fake), 2); wReset();
    wAs(0.5); S.t = G.dayOf(S.t) * 1440; window.SHL_TIME.emit('time.newDay', { day: G.dayOf(S.t) }); wReset(); o.safe = !(S.dark.fakeBan && S.dark.fakeBan.hy_apoth) && S.dark.fakeSold.length === 0;
    // D-8：賣 4 份被抓的機率 1 − 0.85⁴
    o.p4 = Math.round((1 - Math.pow(1 - DL.nextDay, 4)) * 100) / 100;
    return o;`);
  check('[b-10] 隔天 00:00 擲 0.15 被認出：懸壺社成員必被除名（xh_fake）、那家店 7 日不收；沒擲中什麼事也沒有', b10b.rank0 === 1 && b10b.rank === -1 && b10b.hist === 'xh_fake' && /昨天賣的/.test(b10b.log) && b10b.ban && b10b.safe, b10b);
  check('[D-8] 賣 4 份假藥約一半機會被認出（1 − 0.85⁴ ≈ 0.48）', b10b.p4 === 0.48, b10b);

  // 行醫：假藥不在下藥清單；賣過假藥的鎮 3 日內對症也可能沒好
  const b10c = await ev(page, `reset(); noon(); const o = {}; member('xuanhu', 1); K.addItem(BK.drug('r_hp', 1)); inB('huiyao', 'hy_apoth'); FK.dilute();
    const ps = R.heal.patients('hy_apoth'); const p = ps.find((x) => !x.severe && x.syms.length === 1 && ['wound'].includes(x.syms[0])) || ps[0];
    R.open('xuanhu'); R.uiAct('act:heal'); R.uiAct('vx:sel:' + p.id); K.commit(); o.pick = document.querySelector('[data-testid=heal-pick]') ? document.querySelectorAll('[data-testid^=heal-med-]').length : -1;
    R.ui.view = null; R.ui.arg = null; K.commit();
    DK.X(true).flow.fake.huiyao = G.dayOf(S.t) + 2; K.addItem({ k: 'pot_hp', n: 1 }); K.addItem({ k: 'pot_zx', n: 1 }); wAs(0.05);
    const med = S.pack.findIndex((it) => it && (it.k === 'pot_hp' || it.k === 'pot_zx') && R.heal.cures(p.syms[0], R.heal.medOf(it), false)); if (med >= 0) R.heal.give(p.id, med); wReset();
    o.fail = R.heal.stateOf(p.id).fail; o.log = lastLog(2); o.sym = p.syms.join(',');
    return o;`);
  check('[4.1] 行醫：下藥清單不列假藥；賣過假藥的鎮 3 日內，對症的藥也有 0.1 沒好', b10c.pick === 0 && b10c.fail && /拖壞了/.test(b10c.log), b10c);

  // ================= 舊存檔、沒做暗事 =================
  const old = await ev(page, `reset(); noon(); const o = {}; const n0 = S.log.length; for (let d = 40; d <= 44; d++) { S.t = (d - 1) * 1440; window.SHL_TIME.emit('time.newDay', { day: d }); }
    o.dark = S.dark === undefined; o.toll = SI.tollFee('luzhang'); o.log = S.log.slice(n0).filter((l) => /兌了水|斷路幫的地盤|加派/.test(l.text)).length;
    return o;`);
  check('[全包] 沒做暗事時沒有 S.dark、路障原價、沒有額外日誌', old.dark && old.toll === 3 && old.log === 0, old);

  check('沒有 console 錯誤', errs.length === 0, errs.slice(0, 3));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass < results.length ? '，' + (results.length - pass) + ' FAIL' : ''));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
