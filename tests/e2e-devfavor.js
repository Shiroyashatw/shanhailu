/* 《山海錄》DEV-FAVOR-a 地方好感核心 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devfavor.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devfavor-1129/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-FAVOR.md 第 9 節驗收 1–9（第 10 條屬 SPEC-EVT，第 11 條是全套 e2e）、第 4 節 a 段的效果、第 10 節末的委託賞金倍率。
 * 告發的擲骰走 K.rnd，要固定分支時換成固定值，測完換回。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devfavor-1129');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
// 版面稽核（同 tests/e2e-devgrave.js：可見文字不重疊、不出欄）
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const out = { overlaps: [], escapes: [] }, texts = [];
    const inside = (r, R) => r.left >= R.left - 0.5 && r.right <= R.right + 0.5 && r.top >= R.top - 0.5 && r.bottom <= R.bottom + 0.5;
    const walker = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT); let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement, cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('#tip, #shoptip, .overlay, svg, [style*="display:none"]')) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const col = el.closest('.col'), colR = col ? col.getBoundingClientRect() : null;
      Array.from(rg.getClientRects()).filter((x) => x.width > 0.5 && x.height > 0.5).forEach((x) => { if (colR && !inside(x, colR)) out.escapes.push(n.nodeValue.trim().slice(0, 16)); texts.push({ el, t: n.nodeValue.trim().slice(0, 14), r: x }); });
    }
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j]; if (a.el === b.el) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 2 && w * h > 4) out.overlaps.push([a.t, b.t]);
    }
    return out;
  });
  check('[' + label + '] 版面：文字不重疊、不出欄', r.overlaps.length === 0 && r.escapes.length === 0, { ov: r.overlaps.slice(0, 4), esc: r.escapes.slice(0, 4) });
}
async function shot(page, name) {
  await page.waitForTimeout(120);
  await audit(page, name);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, F = window.SHL_FAVOR, L = window.SHL_LAW, C = D.FAVOR, TM = G.Time; let S = G.state;'
  + 'window.__R0 = window.__R0 || K.rnd;'
  + 'const rndAs = (v) => { K.rnd = () => v; };'
  + 'const rndReset = () => { K.rnd = window.__R0; };'
  + 'const wd = () => TM.wdayOf(S.t);'
  + 'const T = (d, h) => { S.t = d * 1440 + h * 60; };'
  + 'const reset = () => { rndReset(); S.combat = null; S.event = null; S.overlay = null; S.loot = null; S.case = null; S.hp = G.maxHp(); S.food = 90; S.fat = 0; S.dead = false;'
  + '  S.wanted = {}; S.karma.k = 0; S.karma.tier = "normal"; S.karma.goodToday = 0; S.karma.heavyCount = 0; S.silver = 300; S.law.kills = []; S.law.massacreAt = {}; delete S.favor; T(20, 10); };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; K.enterNode(loc); };'
  + 'const setF = (p, v, peak) => { const f = F.F(); f.v[p] = v; if (peak) f.peak[p] = peak; f.last[p] = wd(); };'
  + 'let qn = 0; const claimQ = (town, bid) => { at(town); G.setTab(bid); const q = { id: "qf" + (++qn), town, kind: "collect", item: "salt", need: 1, fixed: false, prog: 0, status: "active", title: "測試", reward: 20, g: "鹽", ic: "salt" };'
  + '  S.quests.push(q); G._debug.addItem({ k: "salt", n: 1 }); G.questAct(q.id); S.quests = S.quests.filter((x) => x !== q); return q; };'
  + 'G._debug.calmWx(true); G._debug.forceWeather("clear");';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const watch = (pg) => { pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', (e) => errs.push(String(e))); };
  const URL = base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0';
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(page);
  await page.goto(URL); await page.waitForSelector('[data-testid=town]');
  await page.evaluate(() => { if (window.SHL_GUIDE) window.SHL_GUIDE.rumorOf = () => null; }); // DEV-GUIDE-a：這套數傳聞格與委託板（同種子），關掉門路傳聞（骰坊 an_bj 第 7 日起會被講到）
  await page.evaluate(() => { const G = window.SHL, S = G.state; if (S.scene === 'naming' || S.scene === 'origin') G.confirmName && G.confirmName(); });

  // ================= 1. 起手 =================
  const a1 = await ev(page, `const RG = F.PLACES.filter((p) => D.regionOf && D.regionOf(p) !== 'hy'); const WD = F.PLACES.filter((p) => D.FAVOR.PLACES[p].wild && !RG.includes(p)); const r = { rg: RG.length, wild: WD.length, places: F.PLACES.length - RG.length - WD.length, /* DEV-REGION2：其他大區的地方另在 e2e-devregion2 驗；DEV-WILD-c 的野外分店另在 e2e-devwild 驗 */ all0: F.PLACES.every((p) => F.of(p) === 0 && F.tier(p) === 'plain'), nofav: !S.favor };
    G.setOverlay('journal'); G.setJournalTab('favor'); K.emit();
    r.rows = document.querySelectorAll('details[data-testid^=fav-]').length; r.tiers = Array.from(document.querySelectorAll('[data-testid^=fav-tier-]')).map((e) => e.textContent);
    return r;`);
  check('[驗收 1] 新局 10 個地方都是 0、生面；記事「地方」頁列出 10 行', a1.places === 10 && a1.all0 && a1.rows === 10 + a1.rg + a1.wild && a1.tiers.every((t) => t.indexOf('生面') === 0), a1);
  await shot(page, 'devfavor-01-journal-start.png');
  await ev(page, `G.setOverlay(null); K.emit(); return 1;`);

  // ================= 2. 只看被看見的 =================
  const a2 = await ev(page, `reset(); at('huiyao'); const seen = []; TM.on('law.deed', (e) => seen.push(e));
    const k0 = S.karma.k; const o1 = L.act('steal', { seen: true, jur: 'none' }); const r = { seenV: F.of('huiyao'), dk1: o1.dk };
    reset(); at('huiyao'); const o2 = L.act('steal', { seen: false, jur: 'none' }); r.unseenV = F.of('huiyao'); r.dk2 = o2.dk;
    const e = seen[0]; r.keys = Object.keys(e).sort().join(','); r.e = { id: e.id, seen: e.seen, loc: e.loc }; return r;`);
  check('[驗收 2] 偷竊 seen:true 扣該地方 5；seen:false 不扣（善惡照舊扣一半）', a2.seenV === -5 && a2.unseenV === 0 && a2.dk2 < 0 && Math.abs(a2.dk2 * 2 - a2.dk1) < 0.02, a2);
  check('[事件] law.deed 帶 { id, seen, dk, loc, bld, road, victim }', a2.keys === 'bld,dk,id,loc,road,seen,victim' && a2.e.id === 'steal' && a2.e.seen === true && a2.e.loc === 'huiyao', a2);

  // ================= 3. 記到對的地方 =================
  const a3 = await ev(page, `reset(); const got = []; TM.on('quest.claimed', (e) => got.push(e)); const s0 = S.silver; claimQ('duyin', 'dy_board');
    const r = { duyin: F.of('duyin'), others: F.PLACES.filter((p) => p !== 'duyin').every((p) => F.of(p) === 0), ev: got[0] && { id: got[0].id, town: got[0].town, loc: got[0].loc }, paid: S.silver - s0 };
    reset(); L.act('clear_camp', { seen: true, loc: 'gd12' }); r.gd12 = F.of('gd12'); r.hy = F.of('huiyao');
    reset(); L.act('steal', { seen: true, jur: 'none', loc: 'yk08' }); r.yk = F.of('yk08'); r.hy2 = F.of('huiyao');
    reset(); L.act('rob', { seen: true, jur: 'none', loc: 'chishi' }); r.wild = F.placeOf('chishi'); r.wildV = F.of(r.wild);
    r.crow = F.placeOf('yachao'); return r;`);
  check('[驗收 3] 在渡陰關交委託只加渡陰 +1（quest.claimed 帶 id、town、loc）', a3.duyin === 1 && a3.others && a3.ev && a3.ev.town === 'duyin' && a3.ev.loc === 'duyin' && a3.paid === 20, a3);
  check('[驗收 3] 在窯工棚戶（GD-12）做事加 3，灰窯另加 1；聚落 −5 → 灰窯 −1.5；野外記到最近的鎮；鴉巢不算地方', a3.gd12 === 3 && a3.hy === 1 && a3.yk === -5 && a3.hy2 === -1.5 && a3.wildV === -8 && a3.crow === null, a3);

  // ================= 4. 每日上限 =================
  const a4 = await ev(page, `reset(); for (let i = 0; i < 5; i++) claimQ('huiyao', 'hy_board'); const r = { five: F.of('huiyao') };
    T(21, 10); claimQ('huiyao', 'hy_board'); r.nextDay = F.of('huiyao');
    reset(); for (let i = 0; i < 6; i++) F.add('duyin', 1, 'quest', { plague: true }); r.plague = F.of('duyin');
    F.add('duyin', 5, 'ev', { nocap: true }); r.nocap = F.of('duyin');
    return r;`);
  check('[驗收 4] 同一天在灰窯交 5 張委託只加 3；時疫疫區上限 4；大事件結局獎不受限；隔天重新算', a4.five === 3 && a4.plague === 4 && a4.nocap === 9 && a4.nextDay === 4, a4);

  // ================= 5. 淡掉 =================
  const a5 = await ev(page, `reset(); const w0 = wd(); setF('huiyao', 45, 'kin'); setF('duyin', -30);
    for (let i = 1; i <= 30; i++) F.daily(w0 + i); const r = { d30: F.of('huiyao'), tier30: F.tier('huiyao') };
    for (let i = 31; i <= 200; i++) F.daily(w0 + i); r.d200 = F.of('huiyao');
    reset(); const w1 = wd(); setF('duyin', -30); for (let i = 1; i <= 90; i++) F.daily(w1 + i); r.neg90 = F.of('duyin');
    reset(); setF('yizhan', 20); const w2 = wd(); for (let i = 1; i <= 200; i++) F.daily(w2 + i); r.noKin = F.of('yizhan');
    reset(); setF('duyin', -30); F.F().last.duyin = wd() - 5; G._debug.passTime(24, { fat: 0 }); r.real = F.of('duyin'); S.dead = false; return r;`);
  check('[驗收 5] 自己人 45 離開 30 日 → 約 38（掉回熟面）；200 日 → 15 不再往下；負 30 過 90 日 → −15', (a5.d30 === 38 || a5.d30 === 39) && a5.tier30 === 'known' && a5.d200 === 15 && a5.neg90 === -15, a5);
  check('[淡掉] 沒到過自己人的會淡回 0；日結掛在 05:00（真的過一天會動）', a5.noKin === 0 && a5.real === -29, a5);

  // ================= 6. 價錢 =================
  const a6 = await ev(page, `reset(); at('huiyao'); const B = D.BUILDINGS, pm = (b) => Math.round(L.priceMult(B[b]) * 1000) / 1000;
    const r = { plain: [pm('hy_apoth'), pm('hy_market'), pm('px_quarter')] };
    setF('huiyao', 75); setF('poxiao', 75); r.grace = [pm('hy_apoth'), pm('hy_smith'), pm('hy_leather'), pm('hy_market'), pm('px_quarter'), pm('px_medic')];
    S.karma.k = 60; S.karma.tier = 'yi'; r.yiGrace = pm('hy_apoth'); S.karma.k = 0; S.karma.tier = 'normal';
    G.setTab('hy_apoth'); const row = G.shopRows()[0]; r.buy75 = G.buyPrice(row); setF('huiyao', 0); r.buy0 = G.buyPrice(row); setF('huiyao', 75);
    const NPC = window.SHL_NPC, f0 = NPC.fresh; NPC.fresh = (id) => id === 'np_baizhu'; r.fresh = pm('hy_apoth'); setF('huiyao', -60); r.freshHate = pm('hy_apoth'); NPC.fresh = f0;
    setF('huiyao', -20); r.cold = pm('hy_apoth'); setF('huiyao', -60); r.hate = pm('hy_apoth'); return r;`);
  check('[驗收 6] 生面時倍率都是 1；灰窯恩人：回春藥鋪 ×0.90、天星分號不變、破曉營建築不變；義名＋恩人不低於 ×0.90', a6.plain.every((x) => x === 1) && a6.grace[0] === 0.9 && a6.grace[1] === 0.9 && a6.grace[2] === 0.9 && a6.grace[3] === 1 && a6.grace[4] === 1 && a6.grace[5] === 1 && a6.yiGrace === 0.9, a6);
  check('[驗收 6] 實際買價跟著乘；新任掌櫃 3 日內折扣不生效、加價照樣；冷淡 ×1.10、仇視 ×1.25', a6.buy75 < a6.buy0 && Math.abs(a6.buy75 - a6.buy0 * 0.9) <= 1 && a6.fresh === 1 && a6.freshHate === 1.25 && a6.cold === 1.1 && a6.hate === 1.25, a6);

  // ================= 7. 不拒絕 =================
  const a7 = await ev(page, `reset(); at('huiyao'); setF('huiyao', -80); const bs = D.PLACES.huiyao.buildings; const r = { refused: bs.filter((b) => L.refuse(b)) };
    S.karma.k = -150; S.karma.tier = 'xiong'; r.xiongInn = !!L.refuse('hy_inn'); return r;`);
  check('[驗收 7] 灰窯仇視、善惡常人、沒通緝：所有店都進得去；兇名照舊被拒', a7.refused.length === 0 && a7.xiongInn, a7);

  // ================= 8. 告發與掩護 =================
  const a8 = await ev(page, `reset(); const r = {}; T(20, 10); G.toMap();
    const rng0 = S.rng; at('huiyao'); r.noRoll = S.rng === rng0 && !S.event;
    setF('huiyao', -60); L.addW('wang', 'steal', { dw: 12 }); r.tier = S.wanted.wang.tier;
    rndAs(0.29); at('huiyao'); r.hit = !!(S.event && S.event.law === 'check'); r.title = S.event && S.event.dyn.title;
    S.event = null; rndAs(0.31); at('huiyao'); r.miss = !S.event;
    setF('huiyao', -20); rndAs(0.09); at('huiyao'); r.coldHit = !!(S.event && S.event.law === 'check'); S.event = null; rndAs(0.11); at('huiyao'); r.coldMiss = !S.event;
    r.w = S.wanted.wang.w; rndReset();
    S.wanted = {}; setF('huiyao', 0); const p0 = L.pDetect({ loc: 'huiyao' }); setF('huiyao', 75); const p1 = L.pDetect({ loc: 'huiyao' });
    r.p0 = p0; r.p1 = p1; r.lo = D.LAW.P_DETECT.lo; r.half = Math.abs(p1 - Math.max(r.lo, p0 * 0.5)) < 1e-9;
    r.im = [0, 20, -20, -60].map((v) => { setF('huiyao', v); return F.informerMult(); }); return r;`);
  check('[驗收 8] 生面、沒通緝進鎮不擲骰；灰窯仇視＋王法通緝第 1 檔：進鎮 30% 叫來盤查（固定擲骰 0.29 中、0.31 不中）；冷淡 10%；告發不加 W', a8.noRoll && a8.tier >= 1 && a8.hit && a8.miss && a8.coldHit && a8.coldMiss && a8.w === 12, a8);
  check('[驗收 8] 灰窯恩人：盤查發現率是原本的一半（下限照舊）；灰窯眼線 熟面 ×0.5、冷淡以下 ×1.5', a8.half && a8.p1 < a8.p0 && a8.im.join(',') === '1,0.5,1.5,1.5', a8);

  // ================= 9. 鎮民換人 =================
  const a9 = await ev(page, `reset(); setF('huiyao', 30); const v0 = F.of('huiyao'); const ok = window.SHL_NPC.kill('np_baizhu', { cause: 'old', by: null }); return { ok, v0, v1: F.of('huiyao') };`);
  check('[驗收 9] 灰窯回春藥鋪換掌櫃後，灰窯好感不變', a9.v0 === 30 && a9.v1 === 30, a9);

  // ================= 住、打聽 =================
  const aL = await ev(page, `reset(); T(20, 12); at('huiyao'); G.setTab('hy_inn'); const r = { plain: G.innCost().rest };
    setF('huiyao', 20); r.known = G.innCost().rest; setF('huiyao', -60); r.hate = G.innCost().rest;
    setF('huiyao', 0); r.rum0 = G.innCost().rumor; setF('huiyao', 20); r.rumK = G.innCost().rumor;
    setF('huiyao', -20); S.rumors = []; S.freeRumor = {}; let s0 = S.silver; G.hearRumor(); r.coldPaid = s0 - S.silver; r.coldGot = S.rumors.length;
    setF('huiyao', -60); S.rumors = []; S.freeRumor = {}; s0 = S.silver; G.hearRumor(); r.hateGot = S.rumors.length; r.hatePaid = s0 - S.silver;
    setF('huiyao', 0); S.rumors = []; S.freeRumor = {}; s0 = S.silver; G.hearRumor(); r.plainPaid = s0 - S.silver;
    at('gd12'); G.setTab('gd12_1'); r.lodge0 = G.innCost().lodge; setF('gd12', 20); r.lodgeK = G.innCost().lodge; G.setTab(null); return r;`);
  check('[住] 客棧：生面 8、熟面 7、仇視 12；聚落借宿：生面 5、熟面 4', aL.plain === 8 && aL.known === 7 && aL.hate === 12 && aL.lodge0 === 5 && aL.lodgeK === 4, aL);
  check('[打聽] 生面 5 兩、熟面 3 兩；冷淡取消每日免費那則；仇視不賣傳聞；生面第一則照舊免費', aL.rum0 === 5 && aL.rumK === 3 && aL.coldPaid === 5 && aL.coldGot === 1 && aL.hateGot === 0 && aL.hatePaid === 0 && aL.plainPaid === 0, aL);

  // ================= 委託張數（Q8）與賞金倍率（第 10 節末） =================
  // UI-D：委託板（沒有掌櫃）不再自動開唯一的入口，看委託卡前先 SHL_BP.go('quest')
  const aQ = await ev(page, `reset(); const open = (t) => S.quests.filter((q) => q.town === t && !q.fixed && !q.extra && q.status === 'open').length;
    S.quests = S.quests.filter((q) => q.fixed || q.extra || q.status !== 'open');
    setF('huiyao', 20); setF('duyin', -60); G._debug.genQuests(); const r = { hy: open('huiyao'), dy: open('duyin'), px: open('poxiao') };
    setF('huiyao', 75); G._debug.genQuests(); r.hyMax = open('huiyao');
    const q = S.quests.find((x) => x.town === 'huiyao' && x.status === 'open' && !x.fixed && !x.extra && x.kind !== 'deliver');
    const mul = (v) => { setF('huiyao', v); return F.questMult(q); };
    r.m = [-60, -20, 0, 20, 45, 75].map(mul); setF('huiyao', 45); r.pre = G.questReward(q); r.base = q.reward;
    at('huiyao'); G.setTab('hy_board'); G.questAct(q.id); r.fm = q.fm; setF('huiyao', -60); r.after = G.questReward(q);
    const fx = S.quests.find((x) => x.fixed) || { fixed: true, reward: 50, town: 'huiyao' }; r.fixed = F.questMult(fx);
    r.priv = F.questMult({ giver: 'np_liu', town: 'huiyao', kind: 'collect', reward: 10 }); r.tide = F.questMult({ kind: 'tide', town: 'huiyao' });
    setF('huiyao', 45); window.SHL_BP.go('quest'); K.emit(); r.card = (document.querySelector('[data-testid^=qfav-]') || {}).textContent || ''; return r;`);
  check('[委託 Q8] 熟面以上每日 4 張（上限 4）、仇視只給 1 張、生面 3 張', aQ.hy === 4 && aQ.dy === 1 && aQ.px === 3 && aQ.hyMax === 4, aQ);
  check('[委託賞金] 仇視 ×0.80、冷淡 ×0.90、生面 ×1、熟面 ×1.02、自己人 ×1.04、恩人 ×1.06（sim_favor 驗算後由 1.05／1.10／1.15 下修）', aQ.m.join(',') === '0.8,0.9,1,1.02,1.04,1.06', aQ);
  check('[委託賞金] 承接當下定價（自己人 ×1.04），之後好感掉到仇視也不回頭改；委託卡顯示倍率；勢力懸賞、私人委託、獸潮賞不看好感', aQ.fm === 1.04 && aQ.pre === Math.round(aQ.base * 1.04) && aQ.after === aQ.pre && aQ.fixed === 1 && aQ.priv === 1 && aQ.tide === 1 && aQ.card.indexOf('×1.04') >= 0, aQ);
  await ev(page, `T(20, 10); at('huiyao'); G.setTab('hy_board'); K.emit(); return 1;`);
  await shot(page, 'devfavor-02-board-pay.png');

  // ================= 其他來源：行醫、事件結局、獸潮、屠殺與同一刻取最重 =================
  const aS = await ev(page, `reset(); TM.emit('heal.cured', { patient: { entry: 'hy_apoth', severe: true } }); TM.emit('heal.cured', { patient: { entry: 'px_medic', severe: false } });
    const r = { heal: [F.of('huiyao'), F.of('poxiao')] };
    reset(); K.gameEvent('dyn.ev.start', { key: 'ev_theft', town: 'duyin' }); K.gameEvent('dyn.ev.end', { key: 'ev_theft', result: 'player' });
    K.gameEvent('dyn.ev.start', { key: 'ev_x', town: 'huiyao' }); K.gameEvent('dyn.ev.end', { key: 'ev_x', result: 'expire' }); r.ev = [F.of('duyin'), F.of('huiyao')];
    reset(); const td0 = S.world.tide; S.world.tide = { town: 'duyin' }; at('huiyao'); L.act('hold_tide', { seen: true }); S.world.tide = td0; r.tide = [F.of('duyin'), F.of('huiyao')];
    reset(); at('huiyao'); L.act('assault', { seen: true, jur: 'none' }); L.act('kill_innocent', { seen: true, jur: 'none' }); r.same = F.of('huiyao');
    reset(); at('huiyao'); for (let i = 0; i < 5; i++) L.act('kill_innocent', { seen: true, jur: 'none' }); r.massacre = F.of('huiyao');
    reset(); at('huiyao'); L.act('fence_sell', { seen: true }); r.black = F.of('huiyao'); return r;`);
  check('[來源] 行醫治好：入口所在的地方 +1、重症 +2', aS.heal[0] === 2 && aS.heal[1] === 1, aS);
  check('[來源] 動態事件介入成功 +1（記到事件的鎮）；沒人介入不加', aS.ev[0] === 1 && aS.ev[1] === 0, aS);
  check('[來源] 守住獸潮記到獸潮目標鎮 +3（每日上限 3）；同一刻傷人＋殺良只算殺良 −30；同一刻殺 5 人＝殺良 −30 後屠殺直接設成 −60；黑市的事不動好感', aS.tide[0] === 3 && aS.tide[1] === 0 && aS.same === -30 && aS.massacre === -60 && aS.black === 0, aS);

  // ================= 畫面：進鎮那一句、進聚落、記事「地方」頁、地圖 =================
  await ev(page, `reset(); setF('huiyao', 45, 'kin'); setF('gd12', 3); F.add('duyin', 1, 'quest'); L.act('steal', { seen: true, jur: 'none', loc: 'yk08' }); at('huiyao'); K.emit(); return 1;`);
  const n1 = await page.evaluate(() => ({ t: (document.querySelector('[data-testid=favor-note]') || {}).textContent, title: (document.querySelector('[data-testid=favor-note]') || {}).title }));
  check('[顯示] 進鎮：鎮名旁一句「當你是自己人」（滑過看「灰窯鎮的人當你是：自己人」）', n1.t === '當你是自己人' && n1.title === '灰窯鎮的人當你是：自己人', n1);
  await shot(page, 'devfavor-03-town-note.png');
  await ev(page, `S.known.gd12 = true; at('gd12'); K.emit(); return 1;`);
  const n2 = await page.evaluate(() => (document.querySelector('[data-testid=favor-note]') || {}).textContent);
  check('[顯示] 進聚落：頂端一格「當你是客官」', n2 === '當你是客官', n2);
  await shot(page, 'devfavor-04-site-note.png');
  await ev(page, `at('huiyao'); G.setOverlay('journal'); G.setJournalTab('favor'); K.emit(); document.querySelector('[data-testid=fav-huiyao]').open = true; document.querySelector('[data-testid=fav-yk08]').open = true; return 1;`);
  const j = await page.evaluate(() => ({ hy: document.querySelector('[data-testid=fav-tier-huiyao]').textContent, yk: document.querySelector('[data-testid=fav-yk08]').textContent }));
  check('[顯示] 記事「地方」頁：檔名、數字、最近的變動', j.hy.indexOf('自己人') === 0 && j.yk.indexOf('被看見偷東西') >= 0 && j.yk.indexOf('−5') >= 0, j);
  await shot(page, 'devfavor-05-journal.png');
  await ev(page, `G.setOverlay(null); T(20, 10); at('duyin'); S.dest = null; G.toMap(); return 1;`);
  await page.waitForSelector('[data-testid=worldmap]');
  await page.evaluate(() => { const N = window.SHL_DATA.NODES.huiyao; window.SHL_WMAP.setView({ cx: N.x, cy: N.y, z: 12 }, 0); });   // DEV-ART2-f：輿圖拉開了，從渡陰關看不到灰窯鎮：先對準它
  await page.click('[data-testid=node-huiyao]');
  await page.waitForSelector('[data-testid=route-tip]');
  const m1 = await page.evaluate(() => ({ tip: document.querySelector('[data-testid=route-tip]').textContent, fav: (document.querySelector('[data-testid=route-favor]') || {}).textContent, title: document.querySelector('[data-testid=node-huiyao]').title }));
  check('[顯示] 地圖：目的地的提示框多一行「好感：自己人」；地點滑過的提示也帶檔名', m1.fav === '好感：自己人' && m1.title.indexOf('自己人') >= 0, m1);
  await shot(page, 'devfavor-06-map.png');
  const m2 = await ev(page, `setF('huiyao', 0); S.dest = null; K.emit(); return 1;`);
  await page.click('[data-testid=node-huiyao]');
  const m3 = await page.evaluate(() => !!document.querySelector('[data-testid=route-favor]'));
  check('[顯示] 生面不多那一行（地圖提示框跟現在一樣）', m2 === 1 && !m3, m3);

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fails) + '/' + results.length + ' PASS' + (fails ? '，' + fails + ' FAIL' : ''));
  process.exit(fails ? 1 : 0);
})();
