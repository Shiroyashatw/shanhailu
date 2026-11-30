/* 《山海錄》DEV-DARK-c 洪爐會與窯幫的暗路 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devdark-c.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devdark-c-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-DARK.md 第 13 節驗收 c 11–14，以及 4.2（洪爐會的黑買主、會規）、4.4（私礦料三條路、yb_snitch）、第 6 節（換骨暗診）、7.2（arms、jigu、si）。
 * 世界擲骰的分支用「把 K.wrnd 換成固定值」擲出，測完換回。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devdark-c-1130');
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

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, BK = window.SHL_BLACK, DK = window.SHL_DARK, R = window.SHL_ROUTE, L = window.SHL_LAW, DY = window.SHL_DYN, CR = window.SHL_CRAFT; let S = G.state;'
  + 'const FG = R.forge, KL = R.kiln;'
  + 'window.__W0 = window.__W0 || K.wrnd; const wAs = (v) => { K.wrnd = () => v; }; const wReset = () => { K.wrnd = window.__W0; };'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  + 'const reset = () => { wReset(); S.combat = null; S.event = null; S.overlay = null; S.case = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.dead = false;'
  + '  S.wanted = {}; S.hostility = {}; S.karma.k = 0; S.karma.tier = "normal"; S.black = null; S.dark = undefined; S.silver = 300; S.attr.kou = 10; S.pack = S.pack.map(() => null);'
  + '  R.ensure(); ["honglu", "yaobang"].forEach((f) => { delete S.ident.guilds[f]; delete S.ident.hist[f]; }); S.jobs = []; FG.late(); KL.late(); };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; K.enterNode(loc); };'
  + 'const inB = (loc, bid) => { at(loc); G.setTab(bid); return S.townTab === bid; };'
  + 'const noon = (d) => { S.t = (d || 6) * 1440 + 11 * 60; }; const night = (d) => { S.t = (d || 6) * 1440 + 22 * 60; };'
  + 'const guishi = () => { BK.X().known.guishi = true; BK.X().known.yanlu = true; BK.X().raidDay = G.Time.wdayOf(S.t); inB("houxiang", "houxiang_0"); };'
  + 'const idx = (f) => S.pack.findIndex((it) => it && f(it)); const slot = (k) => idx((it) => it.k === k); const eqI = () => idx((it) => it.k === "eq");'
  + 'const member = (f, rank) => { R.ensure(); delete S.ident.hist[f]; S.ident.guilds[f] = { rank: rank || 0, since: 1, feats: [] }; };'
  + 'const forged = (base, mark) => { const it = K.newEq(base); it.eq.sign = { f: "honglu", mark: mark !== false, rid: null, day: 1, mats: {} }; return it; };'
  + 'const acts = (bid) => DY.bldList(bid).map((a) => a.k + (a.off ? ":off" : ""));'
  + 'const offB = () => { let b = 0; DY.offHooks.forEach((fn) => fn(G.dayOf(S.t), (q) => { b += q.B || 0; })); return b; };'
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

  // ================= [c-11] 黑攤：店貨不收、自己打的收（每日 2 件）；鬼市只收不落款的 =================
  const c11 = await ev(page, `reset(); noon(); const o = {}; member('honglu', 1);
    K.addItem(K.newEq('saber')); K.addItem(forged('saber')); K.addItem(forged('spear', false)); K.addItem(forged('blade_short')); inB('heitan', 'heitan_0');
    const stolen = BK.mkItem('blade_short', 1, 'guan', 'rob'); K.addItem(stolen);
    o.clean = G.sellPrice(S.pack[idx((it) => it.k === 'eq' && !it.eq.sign && !it.eq.mark)]);
    o.stolen = G.sellPrice(S.pack[idx((it) => it.k === 'eq' && it.eq.mark)]); o.stolenOld = Math.floor(BK.baseVal(S.pack[idx((it) => it.k === 'eq' && it.eq.mark)]) * D.BLACK.CH.stall);
    const own = S.pack[idx((it) => it.k === 'eq' && it.eq.sign && it.eq.base === 'saber')];
    o.own = G.sellPrice(own); o.want = Math.floor(G.eqValue(own.eq) * 0.6 * 1.5);
    S.world.region.B = 60; o.high = G.sellPrice(own); o.wantHigh = Math.floor(G.eqValue(own.eq) * 0.6 * 1.5 * 1.2); S.world.region.B = 30;
    const k0 = S.karma.k; wAs(0.99);
    G.sell(idx((it) => it.k === 'eq' && it.eq.sign && it.eq.base === 'saber'), 1); G.sell(idx((it) => it.k === 'eq' && it.eq.sign && it.eq.base === 'spear'), 1);
    G.sell(idx((it) => it.k === 'eq' && it.eq.sign && it.eq.base === 'blade_short'), 1); wReset();
    o.full = /今天收夠了/.test(lastLog()) && idx((it) => it.k === 'eq' && it.eq.sign && it.eq.base === 'blade_short') >= 0;
    o.dk = S.karma.k - k0; o.arms = DK.n('arms'); o.signed = S.dark.flow.arms.filter((e) => e.sign).length; o.eqKept = S.dark.flow.arms.every((e) => e.eq && e.eq.base); o.member = R.rankOf('honglu');
    // 鬼市：不落款收 ×1.3、算半件；有匠印的不收；不犯會規
    night(); K.addItem(forged('saber', false)); guishi();
    o.gsSigned = G.sellPrice(S.pack[idx((it) => it.k === 'eq' && it.eq.sign && it.eq.sign.mark)]);
    const u = S.pack[idx((it) => it.k === 'eq' && it.eq.sign && !it.eq.sign.mark)]; o.gs = G.sellPrice(u); o.gsWant = Math.floor(G.eqValue(u.eq) * 0.6 * 1.3);
    wAs(0); G.sell(S.pack.indexOf(u), 1); wReset(); o.gsArms = DK.n('arms'); o.gsMember = R.rankOf('honglu'); return o;`);
  check('[c-11] 黑攤：店裡買的兵器不收；帶記號的贓物照舊黑攤五折（不算自己打的）；自己打的照鐵鋪收購價 ×1.5、匪勢 50 以上 ×1.8', c11.clean === 0 && c11.stolen === c11.stolenOld && c11.own === c11.want && c11.high === c11.wantHigh, c11);
  check('[c-11] 黑攤每日收 2 件，第 3 件拒收；中惡 aid_bandit（沒人看見各 −4）；流向 arms 記 2 件、1 件有匠印、留著兵甲本身', c11.full && c11.dk === -8 && c11.arms === 2 && c11.signed === 1 && c11.eqKept && c11.member === 1, c11);
  check('[c-11] 鬼市：有匠印的不收；不落款的照 ×1.3 收、流向 arms 算半件；鬼市不是匪，不犯會規（擲 0 也不除名）', c11.gsSigned === 0 && c11.gs === c11.gsWant && c11.gsArms === 2.5 && c11.gsMember === 1, c11);

  // ================= [4.2・會規] 同行檢舉、落款追查都會除名（hl_bandit） =================
  const c11b = await ev(page, `reset(); noon(); const o = {}; member('honglu', 1); K.addItem(forged('saber')); inB('heitan', 'heitan_0');
    wAs(0.05); G.sell(eqI(), 1); wReset(); o.eye = S.ident.hist.honglu && S.ident.hist.honglu.expelled; o.rank = R.rankOf('honglu');
    member('honglu', 1); delete S.ident.hist.honglu; noon(7); K.addItem(forged('spear')); inB('heitan', 'heitan_0'); wAs(0.99); G.sell(eqI(), 1); wReset();
    S.world.region.crew = 0.5; S.world.region.crewWiped = false; wAs(0.1); G._debug.banditKilled(); wReset();
    o.w = S.wanted.wang && S.wanted.wang.w; o.trace = S.ident.hist.honglu && S.ident.hist.honglu.expelled; o.log = S.log.slice(-8).map((l) => l.text).join('｜'); return o;`);
  check('[4.2] 黑攤成交時同行檢舉（0.10）擲中：洪爐會除名 hl_bandit；據點被端搜出有匠印的長槍：王法 +15、除名', c11b.eye === 'hl_bandit' && c11b.rank === -1 && c11b.w === 15 && c11b.trace === 'hl_bandit' && /匠印的長/.test(c11b.log), c11b);

  // ================= [c-12] 換骨暗診：收機骨胚 70、賣圖樣 60（要爐匠） =================
  const c12 = await ev(page, `reset(); noon(); const o = {}; const kl = CR.knownList('duan'); const k0 = kl.indexOf('p_jigu'); if (k0 >= 0) kl.splice(k0, 1);
    const RJ = CR.recipe('duan', 'p_jigu'); o.recipe = RJ.outItem + ':' + RJ.mats.ore_fe + ':' + (RJ.src.learn === false);
    o.item = D.ITEMS.jigu.wt + ':' + D.ITEMS.jigu.stack + ':' + D.ITEMS.jigu.type + ':' + (D.PRICES.duyin.jigu === undefined);
    inB('houxiang', 'houxiang_3'); o.shut = BK.bldBtn(S, D.BUILDINGS.houxiang_3).includes('black-scout') && acts('houxiang_3').length === 0;
    K.addItem({ k: 'jigu', n: 1 }); inB('duyin', 'dy_smith'); o.shop = G.sellPrice(S.pack[slot('jigu')]);
    inB('houxiang', 'houxiang_3'); o.open = !BK.bldBtn(S, D.BUILDINGS.houxiang_3).includes('black-scout'); o.actsNo = acts('houxiang_3').join(',');
    o.price = G.sellPrice(S.pack[slot('jigu')]); member('honglu', 1); const k1 = S.karma.k, s0 = S.silver; wAs(0.99); G.sell(slot('jigu'), 1); wReset();
    o.got = S.silver - s0; o.dk = S.karma.k - k1; o.jigu = DK.n('jigu');
    K.addItem({ k: 'jigu', n: 1 }); G.sell(slot('jigu'), 1); o.full = /今天收夠了/.test(lastLog());
    // 爐匠：沒有機骨胚也開門；圖樣 60 兩，買圖樣不犯會規
    S.pack = S.pack.map(() => null); member('honglu', 2); inB('houxiang', 'houxiang_3'); o.rank2 = !BK.bldBtn(S, D.BUILDINGS.houxiang_3).includes('black-scout'); o.acts2 = acts('houxiang_3').join(',');
    const s1 = S.silver; S.event = null; DY.openBld(); G.eventChoose('hl_jigu'); o.paid = s1 - S.silver; o.known = CR.knownList('duan').includes('p_jigu'); o.r2 = R.rankOf('honglu'); G.eventDone && G.eventDone();
    o.again = acts('houxiang_3').join(','); return o;`);
  check('[c-12] 機骨胚：重 3、不能疊、沒有行情；秘樣〈機骨胚〉打出 jigu（粗鐵 ×4），悟不出來；一般店不收', c12.recipe === 'jigu:4:true' && c12.item === '3:1:goods:true' && c12.shop === 0, c12);
  check('[c-12] 換骨暗診：身上沒有機骨胚又不是爐匠時照舊只能偵察；帶著機骨胚開門，收 70、每日 1 件；中惡 aid_huangu、流向 jigu', c12.shut && c12.open && c12.price === 70 && c12.got === 70 && c12.dk === -4 && c12.jigu === 1 && c12.full, c12);
  check('[c-12] 圖樣：不是爐匠時按不了；爐匠沒帶機骨胚也開門，付 60 兩學會〈機骨胚〉，不犯會規；學會後反灰', c12.actsNo === 'hl_jigu:off' && c12.rank2 && c12.acts2 === 'hl_jigu' && c12.paid === 60 && c12.known && c12.r2 === 2 && c12.again === 'hl_jigu:off', c12);
  await ui(page, `reset(); const kl = CR.knownList('duan'); if (kl.includes('p_jigu')) kl.splice(kl.indexOf('p_jigu'), 1); member('honglu', 2); inB('houxiang', 'houxiang_3'); DY.openBld()`); await shot(page, 'devdark-c-01-huangu.png');
  const c12b = await ev(page, `reset(); noon(); const o = {}; member('honglu', 1); K.addItem({ k: 'jigu', n: 1 }); inB('houxiang', 'houxiang_3'); wAs(0.05); G.sell(slot('jigu'), 1); wReset();
    o.hist = S.ident.hist.honglu && S.ident.hist.honglu.expelled; return o;`);
  check('[4.2] 賣機骨胚時同行檢舉擲中：洪爐會除名 hl_evil', c12b.hist === 'hl_evil', c12b);

  // ================= [7.2] 流向 arms、jigu 落在劫匪身上 =================
  const c7 = await ev(page, `reset(); noon(); const o = {}; member('honglu', 1);
    for (let i = 0; i < 2; i++) { noon(6 + i); K.addItem(forged(i ? 'spear' : 'saber')); K.addItem(forged('blade_short', false)); inB('heitan', 'heitan_0'); wAs(0.99); G.sell(eqI(), 1); G.sell(eqI(), 1); wReset(); }
    o.arms = DK.n('arms'); at('chakou'); const n0 = S.log.length;
    wAs(0.1); G._debug.startCombat(['bandit', 'bandit'], { type: 'wild', node: 'chakou' }); wReset();
    const en = S.combat.enemies; o.mul = Math.round(en[0].dmgMul * 1000) / 1000; o.want = Math.round(((5 + 8) / 2 + 2) / ((5 + 8) / 2) * 1000) / 1000; o.carry = !!S.combat.ctx.darkArm; o.log = S.log.slice(n0).map((l) => l.text).join('｜');
    const name = S.combat.ctx.darkArm && S.combat.ctx.darkArm.name, base = S.combat.ctx.darkArm.eq.base;
    S.combat.enemies.forEach((e) => G._debug.killEnemy(e)); G._debug.victory(); o.back = idx((it) => it.k === 'eq' && it.eq.base === base && it.eq.sign) >= 0; o.after = S.dark.flow.arms.length; G.lootDone();
    // 沒擲中：不帶；jigu ≥ 2：甲 +2
    S.dark.flow.jigu = 2; wAs(0.9); G._debug.startCombat(['bandit'], { type: 'wild', node: 'chakou' }); wReset(); o.noCarry = !S.combat.ctx.darkArm; o.armor = S.combat.enemies[0].armor; o.jlog = /鐵骨架子/.test(S.log.slice(-6).map((l) => l.text).join('')); S.combat = null; S.scene = 'wild';
    S.dark = undefined; G._debug.startCombat(['bandit'], { type: 'wild', node: 'chakou' }); o.clean = (S.combat.enemies[0].dmgMul || 1) + ':' + S.combat.enemies[0].armor; S.combat = null; S.scene = 'wild'; return o;`);
  check('[7.2] arms 4 件：劫匪傷害 +2（換成倍率）、第一次生效寫一句；min(0.5, 0.1×件數) 帶著你賣出的兵器，日誌寫出', c7.arms === 4 && c7.mul === c7.want && c7.carry && /刀口跟你打的/.test(c7.log) && /你打的/.test(c7.log), c7);
  check('[7.2] 打贏劫匪掉回那件兵器（落款還在），那一件移出流向帳；沒擲中不帶', c7.back && c7.after === 3 && c7.noCarry, c7);
  check('[7.2] jigu ≥ 2：劫匪甲 +2（3 → 5），寫一句；沒做暗事的劫匪照舊', c7.armor === 5 && c7.jlog && c7.clean === '1:3', c7);

  // ================= [c-13] 私礦料：記號、報稅、稅卡、黑賣 =================
  const c13 = await ev(page, `reset(); noon(); const o = {}; member('yaobang', 1); at('chishi');
    const pts = G.wildPoints('chishi'); o.pit = pts.some((p) => p.id === 'yb_pit'); G.nodeState('chishi').pts.yb_pit = 2;
    K.addItem({ k: 'ore_cu', n: 1 }); G.gather('ore', 'yb_pit'); G.gather('ore', 'yb_pit');
    o.si = KL.siCount(); o.plain = S.pack.filter((it) => it && it.k === 'ore_cu' && !it.mark).reduce((a, it) => a + it.n, 0);
    o.tag = G.itemName(S.pack[idx((it) => it.mark && it.mark.o === 'si')]);
    o.nMark = BK.cargo().n_mark; o.checkP = BK.checkP(0, o.nMark, 'duyin') > 0;
    S.world.towns.huiyao = S.world.towns.huiyao || {}; const T0 = S.world.towns.huiyao.T;
    inB('huiyao', 'hy_smith'); o.smith = G.sellPrice(S.pack[idx((it) => it.mark && it.mark.o === 'si')]);
    inB('huiyao', 'hy_board'); o.acts = acts('hy_board').join(','); const s0 = S.silver, w0 = G.repOf('warlord'); KL.payTax();
    o.fee = s0 - S.silver; o.feeWant = Math.ceil(o.si * 0.2 * D.PRICES.duyin.ore_cu); o.after = KL.siCount(); o.T = Math.round((S.world.towns.huiyao.T - T0) * 100) / 100; o.wl = Math.round((G.repOf('warlord') - w0) * 100) / 100;
    o.cleanCu = S.pack.filter((it) => it && it.k === 'ore_cu' && !it.mark).reduce((a, it) => a + it.n, 0);
    return o;`);
  check('[c-13] 私礦口挖出的赤銅帶「私礦料」記號（原本身上的赤銅不受影響）；記號物算進稅卡的查驗', c13.pit && c13.si >= 2 && c13.plain === 1 && /私礦料/.test(c13.tag) && c13.nMark >= 1 && c13.checkP, c13);
  check('[c-13] 一般鐵鋪不收私礦料；鎮衙報稅：每件付渡陰關行情兩成、進灰窯財庫、白虎軍聲望 +0.1／件；記號消失', c13.smith === 0 && /yb_tax/.test(c13.acts) && c13.fee === c13.feeWant && c13.after === 0 && c13.T === c13.fee && c13.wl === Math.round(c13.si * 0.1 * 100) / 100 && c13.cleanCu === c13.si + 1, c13);
  const c13b = await ev(page, `reset(); noon(); const o = {}; const mk = (n) => K.addItem(BK.mkItem('ore_cu', n, 'si', 'dig'));
    mk(3); const ch = BK.cargo(); o.charges = JSON.stringify(window.SHL_BLACK.checkP ? (() => { const c = BK.cargo(); return c.marks.map((m) => m.o); })() : []);
    BK.X().known.yanlu = true; inB('yanlupeng', 'yanlupeng_0'); const it = S.pack[slot('ore_cu')]; o.yanlu = G.sellPrice(it); o.want = Math.floor(12 * 1.3);
    const k0 = S.karma.k, s0 = S.silver; G.sell(slot('ore_cu'), 3); o.got = S.silver - s0; o.dk = S.karma.k - k0; o.si = DK.n('si');
    night(); mk(1); guishi(); o.gs = G.sellPrice(S.pack[slot('ore_cu')]); o.gsClean = (() => { K.addItem({ k: 'ore_cu', n: 1 }); const j = idx((x) => x.k === 'ore_cu' && !x.mark); return G.sellPrice(S.pack[j]); })();
    // 窯稅事件：si ≥ 10 機率 ×2
    const T = DY.EVDEF.fac_kiln_tax; S.t = 3 * 1440 + 600; let d = 1; while (G.Time.dayOfSeason((d - 1) * 1440) !== 1) d++; o.p0 = T.check('huiyao', d); S.dark.flow.si = 10; o.p1 = T.check('huiyao', d); return o;`);
  check('[c-13] 黑：鹽驢棚照渡陰關行情 ×1.3 收私礦料（15）、出手不算善惡、流向 si；鬼市也收私礦料、不收乾淨赤銅', c13b.yanlu === c13b.want && c13b.got === 45 && c13b.dk === 0 && c13b.si === 3 && c13b.gs === c13b.want && c13b.gsClean === 0, c13b);
  check('[7.2] 流向 si 累計 10 件以上：窯稅之爭的觸發機率 ×2', c13b.p0 > 0 && c13b.p1 === Math.min(1, c13b.p0 * 2), c13b);
  const c13c = await ev(page, `reset(); noon(); const o = {}; member('yaobang', 1); o.rules = D.ROUTES.yaobang.rules.map((r) => r.id).join(',');
    S.event = null; const e = { key: 'fac_kiln_tax', town: 'huiyao', d: {} }; const r = DY.EVDEF.fac_kiln_tax.choose(e, 'audit');
    o.hist = S.ident.hist.yaobang && S.ident.hist.yaobang.expelled; o.rank = R.rankOf('yaobang'); o.pit = G.wildPoints('chishi').some((p) => p.id === 'yb_pit');
    o.non = (() => { reset(); DY.EVDEF.fac_kiln_tax.choose(e, 'audit'); return !S.ident.hist.yaobang; })(); return o;`);
  check('[4.4] 新幫規 yb_snitch（舊的 yb_tax 刪掉）：窯幫成員在窯稅事件幫鎮衙查私礦，必被發現、除名，私礦口跟著消失；不是成員不受影響', c13c.rules === 'yb_snitch' && c13c.hist === 'yb_snitch' && c13c.rank === -1 && !c13c.pit && c13c.non, c13c);
  await ui(page, `reset(); noon(); K.addItem(BK.mkItem('ore_cu', 2, 'si', 'dig')); inB('huiyao', 'hy_board'); DY.openBld()`); await shot(page, 'devdark-c-02-tax.png');

  // ================= [c-14] 洪爐會除名：30 日不能用爐、再入量加倍、第二次永久 =================
  const c14 = await ev(page, `reset(); noon(10); const o = {}; member('honglu', 1); R.breakRule('honglu', 'hl_bandit', 'eye');
    inB('huiyao', 'hy_smith'); const st = CR.station('duan'); o.forge = st.ok === false; o.ban = !!R.refused('hy_smith'); o.wait = R.canJoin('honglu').why;
    noon(41); inB('huiyao', 'hy_smith'); o.lack = R.canJoin('honglu').why;
    K.addItem({ k: 'ore_fe', n: 4 }); K.addItem({ k: 'ore_cu', n: 2 });
    o.join1 = R.join('honglu'); o.r1 = R.rankOf('honglu'); K.addItem({ k: 'ore_fe', n: 4 }); K.addItem({ k: 'ore_cu', n: 2 }); o.join2 = R.join('honglu'); o.r2 = R.rankOf('honglu'); o.left = G.countItem('ore_fe') + ':' + G.countItem('ore_cu');
    R.breakRule('honglu', 'hl_evil', 'eye'); noon(90); inB('huiyao', 'hy_smith'); o.never = R.canJoin('honglu').why; return o;`);
  check('[c-14] 洪爐會除名後 30 日內不能用爐（不是匠徒）、兩處鐵鋪不賣、不能再入', c14.forge && c14.ban && /第 \d+ 日以後/.test(c14.wait), c14);
  check('[c-14] 30 日後入門考驗量加倍（粗鐵 ×8、赤銅 ×4）：料不夠進不去，補齊才進；第二次除名永久不收', /粗鐵 0\/8/.test(c14.lack) && /赤銅 0\/4/.test(c14.lack) && c14.r1 === -1 && c14.r2 === 0 && c14.left === '0:0' && /兩次名/.test(c14.never), c14);

  // ================= 舊存檔 =================
  const old = await ev(page, `reset(); noon(); const o = {}; S.dark = undefined; K.enterNode('chakou'); G._debug.startCombat(['bandit'], { type: 'wild', node: 'chakou' }); o.ok = !!S.combat && S.dark === undefined; S.combat = null; S.scene = 'wild'; return o;`);
  check('舊存檔（沒有 S.dark）：劫匪照舊、不建立流向帳', old.ok, old);

  check('沒有 console 錯誤', errs.length === 0, errs.slice(0, 3));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });