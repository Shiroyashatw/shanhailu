/* 《山海錄》DEV-EVT-d 第一批中小事件 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devevtd.js
 * 依據：docs/specs/SPEC-EVT.md 第 9 節第 16 條：M1–M4、S1–S3 各走完「介入成功」與「無人介入」兩條結局；
 *   3.2／4.4 歸級與節流、4.6 地點用角色、SPEC-CHILD 對人動作先過 canTarget。
 */
'use strict';
const { chromium } = require('playwright');
const { serve } = require('./lib-serve');

const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, DY = window.SHL_DYN, TM = G.Time, FV = window.SHL_FAVOR; const S = G.state;'
  + 'const fav = (p) => FV.of(p);'
  + 'const at = (d, h) => { S.t = (d - 1) * 1440 + (h === undefined ? 9 : h) * 60; };'
  + 'const reset = () => { DY.clearAll(); FV.F().day = {}; S.event = null; S.scene = "town"; S.dead = null; S.hp = G.maxHp(); S.silver = 500; S.food = 100; S.fat = 0; };'
  + 'const go = (key, tid, d) => { reset(); at(d); K.enterNode(tid); return DY.startEv(key, tid, d); };'
  + 'const act = (e, k) => { S.hp = G.maxHp(); S.fat = 0; S.food = 100; const a = DY.bldList(e.bld).find((x) => x.k === e.id + ":" + k); if (!a) return "NOACT"; if (a.off) return "OFF"; return a.run(); };'
  + 'const win = () => { S.combat.enemies.forEach((x) => { if (x.hp > 0) G._debug.killEnemy(x); }); G._debug.victory(); const r = S.event && S.event.result; if (S.scene === "loot") G.lootDone(); S.event = null; S.scene = "town"; return r; };'
  + 'const ends = []; G.onEvent((id, x) => { if (id === "dyn.ev.end") ends.push(x.key + ":" + x.result); });'
  + 'const expire = (e) => { at(e.until + 1); DY.evTick(e.until + 1); };'
  + 'const endOf = (key) => ends.filter((x) => x.indexOf(key + ":") === 0).slice(-1)[0];';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForFunction(() => window.SHL && window.SHL_EVT && window.SHL_FAVOR);
  await ev(page, 'G._debug.setNoise(true);');

  // ================= 歸級、地點用角色、canTarget 登記 =================
  const a0 = await ev(page, `const DEF = DY.EVDEF, keys = ['ev_famine', 'ev_corpse', 'ev_fire', 'ev_star_fair', 'ev_quack', 'ev_boar'];
    const S2 = D.DYN_EVENTS.find((e) => e.id === 'ev_collapsed');
    return { tier: keys.map((k) => DEF[k].tier).join(), s2: S2 && S2.tier, where: keys.map((k) => Object.keys(DEF[k].where).map((t) => t + ':' + D.BUILDINGS[DEF[k].where[t]].type).join('/')),
      aid: D.NPC.ACT.evt_aid, ok: window.SHL_NPC.canTarget('evt_aid', { age: 8 }).ok, rescue: window.SHL_NPC.canTarget('rescue', { age: 8 }).ok,
      bad: window.SHL_NPC.checkActs().length };`);
  check('[3.2] M1–M4 是中、S1、S3 是小、S2 路上小事件', a0.tier === 'm,m,m,m,s,s' && a0.s2 === 's', a0.tier + ' / ' + a0.s2);
  check('[4.6] 地點用建築角色（board／market）找，不寫死編號', a0.where.join('|') === 'huiyao:board/duyin:board|huiyao:board|huiyao:market|yizhan:market|huiyao:market/duyin:market|huiyao:market/duyin:market', a0.where);
  check('[SPEC-CHILD] 救人類動作登記成 care（evt_aid；走水用既有的 rescue），對孩童也能救；沒有誤登記', a0.aid === 'care' && a0.ok && a0.rescue && a0.bad === 0, a0);

  // ================= M1 糧荒 =================
  const m1 = await ev(page, `const r = {}; const e = go('ev_famine', 'huiyao', 301);
    r.bread = K.priceTable ? DY.priceMult('hy_market', 'bread') : 0; r.theft = DY.EVC && DY.modMul ? 0 : 0;
    G._debug.addItem({ k: 'bread', n: 6 }); G._debug.addItem({ k: 'ration', n: 2 });
    r.t1 = act(e, 'give'); r.got1 = e.d.got; r.t2 = act(e, 'haul'); r.got2 = e.d.got; r.again = act(e, 'haul');
    r.st = []; for (let d = 302; d <= 306; d++) { at(d); G._debug.newDay(d); r.st.push(e.d.stage); } r.stage = e.d.stage; r.st = r.st.join();
    FV.F().day = {}; const f0 = fav('huiyao'); e.until = 306; DY.X().ev = [e]; at(307); DY.evTick(307); r.end = endOf('ev_famine'); r.fav = fav('huiyao') - f0;
    r.off = DY.X().mods.filter((m) => m.k === 'evtOff' && m.town === 'huiyao').map((m) => m.P + '@' + m.until).join();
    // 無人介入
    const e2 = go('ev_famine', 'duyin', 401); const P0 = 0; const f1 = fav('duyin'); expire(e2); r.end2 = endOf(e2.key); r.fav2 = fav('duyin') - f1; r.pulse = DY.X().pulse.duyin;
    return r;`);
  check('[M1] 糧荒期間乾餅 ×1.5；捐糧（5 件）＋去驛站運糧（5 件，一天一次）', m1.bread === 1.5 && m1.got1 === 5 && m1.got2 === 10 && m1.again === 'OFF', m1);
  check('[M1] 三段：缺、搶、平（每 2 日換一段：0,1,1,2,2）；捐滿 10 件：結局 relieved、好感 +4、ΔP* +1 十日', m1.st === '0,1,1,2,2' && m1.end === 'ev_famine:relieved' && m1.fav === 4 && /(^|,)1@316$/.test(m1.off), m1);
  check('[M1] 無人介入：結局 neglect、沒有好感、P 脈衝 −1', m1.end2 === 'ev_famine:neglect' && m1.fav2 === 0 && m1.pulse && m1.pulse.P === -1, m1);

  // ================= M2 鬧屍 =================
  const m2 = await ev(page, `const r = {}; const e = go('ev_corpse', 'huiyao', 310); const f0 = fav('huiyao');
    r.g = act(e, 'guard'); r.scene = S.scene; r.w = win(); r.n1 = e.d.nights; r.again = act(e, 'guard');
    r.h = act(e, 'hire'); r.end = endOf(e.key); r.fav = fav('huiyao') - f0; r.open = e.state;
    const e2 = go('ev_corpse', 'huiyao', 330); expire(e2); r.end2 = endOf(e2.key);
    const edges = [{ a: 'huiyao', b: 'guyao' }], far = [{ a: 'duyin', b: 'poxiao' }];
    r.night = TM.modMul('riskMul', { kind: 'walk', edges, t: (333 - 1) * 1440 + 23 * 60 }); r.day = TM.modMul('riskMul', { kind: 'walk', edges, t: (333 - 1) * 1440 + 12 * 60 });
    r.farN = TM.modMul('riskMul', { kind: 'walk', edges: far, t: (333 - 1) * 1440 + 23 * 60 });
    r.later = (() => { at(335); return TM.modMul('riskMul', { kind: 'walk', edges, t: (335 - 1) * 1440 + 23 * 60 }); })();
    // 時疫「慘」的隔天也可能鬧屍
    G._k.gameEvent('evt.end', { key: 'plague', town: 'huiyao', result: 'grim' }); r.due = DY.X().x.corpseDue.huiyao === G.dayOf(S.t) + 1;
    return r;`);
  check('[M2] 守墳一夜：入戰窯屍，打贏算一夜（同一天不能再守）', m2.g === null && m2.scene === 'combat' && m2.n1 === 1 && m2.again === 'OFF', m2);
  check('[M2] 守滿兩夜（守一夜＋找撿骨人）：結局 held、好感 +3', m2.end === 'ev_corpse:held' && m2.fav === 3 && m2.open === 'done', m2);
  check('[M2] 無人介入：結局 rose；之後兩晚夜裡經過灰窯的路遇險 ×1.3（白天、別的路、過了兩晚都不加）', m2.end2 === 'ev_corpse:rose' && Math.abs(m2.night - m2.day * 1.3) < 1e-9 && m2.farN === 1 && m2.later === m2.day && m2.due, m2);

  // ================= M3 走水 =================
  const m3 = await ev(page, `const r = {}; const e = go('ev_fire', 'huiyao', 200); const f0 = fav('huiyao'), s0 = K.repOf('star');
    r.g = act(e, 'goods'); r.douse = act(e, 'douse'); r.end = endOf(e.key); r.fav = fav('huiyao') - f0; r.star = K.repOf('star') - s0;
    const e2 = go('ev_fire', 'huiyao', 220); expire(e2); r.end2 = endOf(e2.key);
    r.shut = [223, 224, 225].map((d) => G.isOpen('hy_market', (d - 1) * 1440 + 12 * 60)); r.q = DY.X().queue.some((q) => q.kind === 'ruin' && q.why === 'fire');
    return r;`);
  check('[M3] 救火：結局 saved、好感 +3、天星 +1（搶救貨另外 +1）', /背出/.test(m3.douse) && m3.end === 'ev_fire:saved' && m3.fav === 3 && m3.star === 2, m3);
  check('[M3] 無人介入：燒掉、那棟 2 日不開（第 3 日照開）、生災後廢墟', m3.end2 === 'ev_fire:burned' && m3.shut.join() === 'false,false,true' && m3.q, m3);

  // ================= M4 天星大集 =================
  const m4 = await ev(page, `const r = {}; const e = go('ev_star_fair', 'yizhan', 250); const f0 = fav('yizhan');
    r.bld = e.bld; r.buy = DY.priceMult(e.bld, 'tea'); r.sell = DY.sellMult(e.bld, 'herb_zx');
    r.t = act(e, 'escort'); r.again = act(e, 'escort'); r.fav = fav('yizhan') - f0; expire(e); r.end = endOf(e.key);
    r.off = DY.X().mods.some((m) => m.k === 'evtOff' && m.town === 'huiyao' && m.P === 1);
    const e2 = go('ev_star_fair', 'yizhan', 280); expire(e2); r.end2 = endOf(e2.key); r.off2 = DY.X().mods.some((m) => m.k === 'evtOff');
    // 每季一次
    reset(); at(281); r.p = DY.EVDEF.ev_star_fair.check('yizhan', 281);
    // 九 24：門檻灰窯繁榮 ≥ 40
    reset(); at(400); const h = S.world.towns.huiyao, P0 = h.P; h.P = 40; r.p40 = DY.EVDEF.ev_star_fair.check('yizhan', 400); h.P = 39; r.p39 = DY.EVDEF.ev_star_fair.check('yizhan', 400); h.P = P0; return r;`);
  check('[M4] 大集在驛站：買 ×0.9、收購 ×1.1；押貨送灰窯（一天一趟）驛站好感 +1', m4.bld === 'yz_peddler' && m4.buy === 0.9 && m4.sell === 1.1 && /得 15 兩/.test(m4.t) && m4.again === 'OFF' && m4.fav === 1, m4);
  check('[FIX9 九 24] 天星大集的門檻：灰窯繁榮 40 就能辦（0.04／日），39 不辦', m4.p40 === 0.04 && m4.p39 === 0, m4);
  check('[M4] 結局：押過貨＝traded、灰窯 ΔP* +1；沒人押＝quiet、沒有偏移；同一季不再辦', m4.end === 'ev_star_fair:traded' && m4.off && m4.end2 === 'ev_star_fair:quiet' && !m4.off2 && m4.p === 0, m4);

  // ================= S1 假郎中 =================
  const s1 = await ev(page, `const r = {}; S.prof = S.prof || {}; G._debug.gainProf('yao', 9999, 100); const e = go('ev_quack', 'duyin', 150); const f0 = fav('duyin'), s0 = S.silver;
    r.t = act(e, 'taste'); r.end = endOf(e.key); r.fav = fav('duyin') - f0; r.silver = S.silver - s0;
    const e2 = go('ev_quack', 'duyin', 160); expire(e2); r.end2 = endOf(e2.key);
    at(161); r.mul = TM.modMul('heal.patients', { f: 'xuanhu', entry: 'dy_apoth', day: 161 }); r.mulHy = TM.modMul('heal.patients', { f: 'xuanhu', entry: 'hy_apoth', day: 161 });
    const e3 = go('ev_quack', 'duyin', 170); r.b = act(e3, 'buy'); r.end3 = endOf(e3.key);
    reset(); at(171); r.p0 = DY.EVDEF.ev_quack.check('duyin', 171); DY.addMod({ k: 'price', bid: 'dy_apoth', item: null, v: 1.3, until: 175 }); r.p1 = DY.EVDEF.ev_quack.check('duyin', 171);
    return r;`);
  check('[S1] 觸發：藥價 ×1.3 以上（或時疫）才有 0.05', s1.p0 === 0 && s1.p1 === 0.05, s1);
  check('[S1] 嚐一口揭穿：結局 exposed、好感 +2、鎮衙賞 8 兩；買一帖：bought', s1.end === 'ev_quack:exposed' && s1.fav === 2 && s1.silver === 8 && s1.end3 === 'ev_quack:bought', s1);
  check('[S1] 無人介入：fooled，該鎮看診的人 ×1.2（別鎮不變）', s1.end2 === 'ev_quack:fooled' && Math.abs(s1.mul / s1.mulHy - 1.2) < 1e-9, s1);

  // ================= S3 野豬闖市 =================
  const s3 = await ev(page, `const r = {}; const e = go('ev_boar', 'huiyao', 90); const f0 = fav('huiyao'), m0 = K.countItem('meat');
    r.f = act(e, 'fight'); r.w = win(); r.end = endOf(e.key); r.fav = fav('huiyao') - f0; r.meat = K.countItem('meat') - m0;
    const e2 = go('ev_boar', 'duyin', 95); expire(e2); r.end2 = endOf(e2.key); r.shelf = DY.X().mods.some((m) => m.k === 'shelf' && m.bid === 'dy_market' && m.until === 96);
    return r;`);
  check('[S3] 打山豬：結局 won、好感 +1、肉 ×2 以上', s3.f === null && s3.end === 'ev_boar:won' && s3.fav === 1 && s3.meat >= 2, s3);
  check('[S3] 無人介入：trampled，市集少上架 1 列 1 日', s3.end2 === 'ev_boar:trampled' && s3.shelf, s3);

  // ================= S2 路倒的人（路上） =================
  const s2 = await ev(page, `const r = {}; reset(); at(120); S.loc = 'huiyao'; const pool = DY.EV.roadPool([{ a: 'huiyao', b: 'yizhan' }], 'yizhan'); r.inPool = pool.some((p) => p.key === 'ev_collapsed');
    const run = (k, d) => { reset(); at(d); S.loc = 'huiyao'; DY.EV.startRoad([{ key: 'ev_collapsed', w: 1 }], 'yizhan', [{ a: 'huiyao', b: 'yizhan' }]); const o = S.event.dyn.opts.map((x) => x.k).join(); G.eventChoose(k); const t = S.event.result; G.eventDone(); return { o, t }; };
    G._debug.addItem({ k: 'pot_hp', n: 1 }); const p0 = K.countItem('pot_hp'), f0 = fav('duyin'); r.a = run('med', 121); r.end = endOf('ev_collapsed'); r.fav = fav('duyin') - f0; r.pot = p0 - K.countItem('pot_hp');
    S.pack.forEach((it, i) => { if (it && (it.k === 'pot_hp' || it.k === 'soup_qh')) S.pack[i] = null; }); const f1 = fav('duyin'); r.b = run('carry', 122); r.fav2 = fav('duyin') - f1;
    let neg = 0, n = 0; for (let d = 130; d < 150; d++) { const f2 = fav('duyin'); run('leave', d); n++; if (fav('duyin') < f2) neg++; } r.end3 = endOf('ev_collapsed'); r.neg = neg; r.n = n;
    return r;`);
  check('[S2] 進路上動態池；有藥時三個選項（給藥、背去、不管）', s2.inPool && s2.a.o === 'med,carry,leave' && s2.b.o === 'carry,leave', s2);
  check('[S2] 給藥／背去最近的鎮：結局 saved、那鎮好感 +2', s2.end === 'ev_collapsed:saved' && s2.fav === 2 && s2.pot === 1 && s2.fav2 === 2 && /渡陰關/.test(s2.b.t), s2);
  check('[S2] 不管：結局 left；當場有人看見（約一半）好感 −1', s2.end3 === 'ev_collapsed:left' && s2.neg > 2 && s2.neg < 18, s2);

  // ================= 節流：新事件照分級節流 =================
  const th = await ev(page, `reset(); const DEF = DY.EVDEF; const r = {};
    // 灰窯已有一件中事件（糧荒）時，同鎮不生第二件中事件（走水）
    at(500); DY.startEv('ev_famine', 'huiyao', 500); const keep = DEF.ev_fire.check; DEF.ev_fire.check = () => 1;
    DY.evTick(501); r.fire = DY.X().ev.filter((e) => e.key === 'ev_fire').length; DEF.ev_fire.check = keep; return r;`);
  check('[4.4] 中事件每鎮同時 1 件（糧荒進行中，走水機率 1 也不生）', th.fire === 0, th);

  check('console 0 error', errs.length === 0, errs.slice(0, 5));
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  await browser.close(); srv.close();
  process.exit(fail ? 1 : 0);
})();
