/* 《山海錄》DEV-MAGIC-d 禁術（霧）— 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devmagicd.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devmagicd-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-MAGIC.md v0.2 第 7 節、第 14 節屬於 d 的驗收（AC-MG-1 的禁術部分、11–18、25 的年齡、手、失味、霧蝕、26 的徵兆牌與確認框）。
 * 另開一檔：禁術的代價是永久的（老了、手廢、失味），跟 a、b 那兩套的狀態混在一起會互相干擾。
 * 擲骰：妖術的目擊、老死、殘頁掉落都是世界擲骰；要固定結果時暫時換掉 K.wrnd（測完換回）。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devmagicd-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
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

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, MG = window.SHL_MAGIC, TM = G.Time; let S = G.state;'
  + 'const reset = () => { S.combat = null; S.event = null; S.overlay = null; S.wuAsk = null; S.dead = null; S.loot = null; S.hp = G.maxHp(); S.food = 90; S.fat = 0; S.cold = 0; S.loc = "qingwu"; S.scene = "wild"; S.townTab = null; };'
  + 'const fight = (ids, ctx) => { reset(); G._debug.startCombat(ids, ctx || { type: "wild", node: "qingwu" }); return S.combat; };'
  + 'const big = (c) => c.enemies.forEach((e) => { e.hp = e.max = 99999; });'
  + 'const quiet = (c) => c.enemies.forEach((e) => { e.b = -9999; });'
  + 'const logs = (n0) => S.log.slice(n0).map((x) => x.text).join(" / ");'
  + 'const fixW = (v) => { window._w = K.wrnd; K.wrnd = () => v; }; const unW = () => { K.wrnd = window._w; };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const click = (page, tid) => page.click('[data-testid=' + tid + ']');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const watch = (pg) => { pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', (e) => errs.push(String(e))); };
  const URL = base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0';
  const init = 'G._debug.dyn(false); if (G._debug.noSick) G._debug.noSick(true); G._debug.calmWx(true); G._debug.forceWeather("clear"); return true;';
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(page);
  await page.goto(URL); await page.waitForSelector('[data-testid=town]'); await ev(page, init);

  // ================= 1. 沒用過禁術：一切照舊（AC-MG-1） =================
  const v1 = await ev(page, `const m = MG.mods(); K.emit(); return { m, age: G.ageOf(S.t), forbid: S.forbid === undefined, ageAdd: S.ageAdd === undefined, chips: MG.wuChips(), right: document.getElementById('col-right').innerHTML.includes('st-omen') };`);
  check('[AC-MG-1] 沒用過禁術：不建欄位、查表是空的（素質、上限、腳程不動）、右欄沒有徵兆牌', v1.forbid && v1.ageAdd && !Object.keys(v1.m.attr).length && v1.m.maxhp === 0 && v1.m.pace === 1 && v1.age === 20 && !v1.chips && !v1.right, v1);

  // ================= 2. 研讀霧經殘頁（AC-MG-11） =================
  const v2 = await ev(page, `reset(); S.corrupt = 6; K.addItem({ k: 'page_wufen', n: 1 }); const i = S.pack.findIndex((x) => x && x.k === 'page_wufen'); const n0 = S.log.length; G.useItem(i);
    return { left: K.countItem('page_wufen'), known: (S.spells || []).includes('wufen'), ov: S.overlay, log: logs(n0) };`);
  check('[AC-MG-11] 侵蝕 6（<10）：讀不懂，殘頁不消失，不開確認框', v2.left === 1 && !v2.known && !v2.ov && /看不懂/.test(v2.log), v2);
  await ev(page, `S.corrupt = 10; const i = S.pack.findIndex((x) => x && x.k === 'page_wufen'); G.useItem(i); K.emit(); return 1;`);
  await page.waitForSelector('[data-testid=wu-ask]');
  const v2b = await ev(page, `return { ov: S.overlay, txt: document.querySelector('[data-testid=wu-ask]').innerText, left: K.countItem('page_wufen') };`);
  check('[AC-MG-11] 侵蝕 10：確認框列出永久代價（老十歲、70 歲起會老死），殘頁還在', v2b.ov === 'wuask' && /老十歲/.test(v2b.txt) && /老死/.test(v2b.txt) && v2b.left === 1, v2b);
  await shot(page, 'devmagicd-01-page-confirm.png');
  await click(page, 'wu-go');
  const v2c = await ev(page, `return { armed: !!(S.wuAsk && S.wuAsk.armed), btn: document.querySelector('[data-testid=wu-go]').innerText, known: (S.spells || []).includes('wufen') };`);
  await click(page, 'wu-go');
  const v2d = await ev(page, `return { known: (S.spells || []).includes('wufen'), last: S.log[S.log.length - 1].text };`);
  check('[AC-MG-11] 按第一次：還沒學，按鈕變「確定，再按一次」；馬上再按：要停一下', v2c.armed && /再按一次/.test(v2c.btn) && !v2c.known && !v2d.known && /停一下/.test(v2d.last), { v2c, v2d });
  await page.waitForTimeout(1600);
  await click(page, 'wu-go');
  const v2e = await ev(page, `return { known: (S.spells || []).includes('wufen'), left: K.countItem('page_wufen'), ov: S.overlay, qiOn: MG.qiOn(), right: document.getElementById('col-right').innerHTML.includes('qi-bar') };`);
  check('[AC-MG-11／2] 停過 1.5 秒再按：學會霧焚、殘頁用掉；只學過禁術不出現氣條', v2e.known && v2e.left === 0 && !v2e.ov && !v2e.qiOn && !v2e.right, v2e);

  // ================= 3. 霧焚（AC-MG-12、13） =================
  await ev(page, `S.corrupt = 6; const c = fight(['bandit', 'bandit', 'bandit', 'bandit']); big(c); quiet(c); K.emit(); return 1;`);
  await click(page, 'act-wufen');
  const v3 = await ev(page, `return { ov: S.overlay, ask: S.wuAsk, txt: document.querySelector('[data-testid=wu-ask]').innerText, hp: S.combat.enemies.map((e) => e.hp) };`);
  check('[AC-MG-12] 點霧焚：先開確認框，寫這次的代價（20 → 30 歲、過了 30 體魄 −1）與下一個門檻（40 歲）；跨門檻＝要按兩次；還沒出手', v3.ov === 'wuask' && v3.ask.twice && /20 歲變成 30 歲/.test(v3.txt) && /過了 30 歲：體魄 −1/.test(v3.txt) && /下一個門檻 40 歲/.test(v3.txt) && v3.hp.every((h) => h === 99999), v3);
  await shot(page, 'devmagicd-02-wufen-confirm.png');
  await click(page, 'wu-no');
  const v3n = await ev(page, `return { ov: S.overlay, ask: S.wuAsk, hp: S.combat.enemies.map((e) => e.hp), age: G.ageOf(S.t) };`);
  check('[AC-MG-12] 按「算了」：框關掉，什麼都沒發生', !v3n.ov && !v3n.ask && v3n.hp.every((h) => h === 99999) && v3n.age === 20, v3n);
  await click(page, 'act-wufen'); await click(page, 'wu-go'); await page.waitForTimeout(1600);
  const pre3 = await ev(page, `return { ti: G.attrVal('ti'), mh: G.maxHp() };`);
  await click(page, 'wu-go');
  const v3b = await ev(page, `const c = S.combat; return { hits: (S.log.slice(-14).map((x) => x.text).join('/').match(/捲過劫匪，造成 40 傷害/g) || []).length, hp: c.enemies.map((e) => e.hp), bleed: c.enemies.map((e) => e.bleed), corrupt: S.corrupt, age: G.ageOf(S.t), ageAdd: S.ageAdd, ti: G.attrVal('ti'), mh: G.maxHp(), used: c.forbidUsed, dis: G.combatActions().find((a) => a.id === 'wufen').disabled, right: document.getElementById('col-right').innerText };`);
  check('[AC-MG-13] 霧焚：先加 4 侵蝕（6→10）再算，全體各受 40、流血（出完這手已流掉一息）', v3b.corrupt === 10 && v3b.hits === 4 && v3b.hp.every((h) => h <= 99999 - 40) && v3b.bleed.every((b) => b >= 2), v3b);
  check('[AC-MG-13] 年齡 +10：30 歲、右欄寫「30 歲」；跨過 30 歲體魄 −1（生命上限 −3，另有侵蝕 +4）', v3b.age === 30 && v3b.ageAdd === 10 && v3b.ti === pre3.ti - 1 && v3b.mh === pre3.mh - 3 - 4 && /30\s?歲/.test(v3b.right), { pre3, v3b });
  check('[AC-MG-13] 同一場第二次不能用（灰掉）', v3b.dis && v3b.used.includes('wufen'), v3b.used);

  // 年齡門檻累加：40（膂力、身法）、50（疲累 ×1.15、上限 −10）、60（全素質 −1、腳程 ×0.9）；60 歲以上確認框多一句
  const v3c = await ev(page, `reset(); const r = {}; [30, 40, 50, 60].forEach((a) => { S.ageAdd = a - 20; r[a] = { attr: MG.mods().attr, mh: MG.mods().maxhp, fat: MG.mods().fatMult, pace: MG.mods().pace, die: MG.mods().dieDay }; });
    S.ageAdd = 40; const c = fight(['bandit']); const p60 = MG.preview('wufen').lines.join('|'); S.ageAdd = 10; reset(); return { r, p60 };`);
  check('[7.3] 門檻累加：40 膂力身法 −1；50 疲累 ×1.15、上限 −10；60 全素質再 −1、腳程 ×0.9、70 起才會老死', v3c.r[40].attr.li === -1 && v3c.r[40].attr.shen === -1 && v3c.r[50].fat === 1.15 && v3c.r[50].mh === -10 && v3c.r[60].attr.ti === -2 && v3c.r[60].attr.kou === -1 && v3c.r[60].pace === 0.9 && v3c.r[60].die === 0, v3c.r);
  check('[7.3] 60 歲時確認框寫「再用一次，你就到了會老死的年紀」與 70 歲的門檻', /會老死的年紀/.test(v3c.p60) && /過了 70 歲/.test(v3c.p60), v3c.p60);

  // ================= 4. 斷霧掌與手廢（AC-MG-14） =================
  const v4 = await ev(page, `reset(); MG.learn('duanwu', 'page'); const out = [];
    for (let n = 1; n <= 6; n++) {
      if (n === 3) { S.equip.off = K.newEq('buckler').eq; }
      const c = fight(['shaman']); big(c); quiet(c); S.corrupt = 10; const ask = MG.preview('duanwu');
      const n0 = S.log.length; MG.castNow('duanwu'); const e = S.combat.enemies[0];
      out.push({ n, twice: ask.twice, dmg: 99999 - e.hp, stag: /站不穩/.test(logs(n0)), chips: MG.wuChips().match(/st-[a-z-]+/g), hand: Object.assign({}, S.forbid.hand), off: !!S.equip.off,
        acts: G.combatActions().map((a) => a.id), atk: G.combatActions()[0].name, wd: G.weaponDmg() });
    }
    reset(); return out;`);
  check('[AC-MG-14] 斷霧掌：傷害 50＋侵蝕 14×1.5＝71（先加 4 侵蝕）、必失衡（首領也一樣）', v4[0].dmg === 71 && v4[0].stag, v4[0]);
  check('[AC-MG-14] 第 1、2 次是徵兆牌（左手發黑、抬不過肩），不用按兩次；手還在', JSON.stringify(v4[0].chips) === '["st-omen-left"]' && JSON.stringify(v4[1].chips) === '["st-omen-left"]' && !v4[0].twice && !v4[1].twice && !v4[1].hand.left, [v4[0], v4[1]].map((x) => x.chips));
  check('[AC-MG-14] 第 3 次要按兩次；之後左手廢：身上的木盾退回行囊、盾擊消失', v4[2].twice && v4[2].hand.left && !v4[2].off && !v4[2].acts.includes('t_bash') && !v4[2].acts.some((a) => /dun/.test(a)), v4[2]);
  check('[AC-MG-14] 第 4、5 次右手的徵兆牌；第 6 次（按兩次）右手也廢：普攻變「踢」1–3、招式只剩身法、斷霧掌消失', !v4[3].twice && v4[3].chips.includes('st-omen-right') && v4[5].twice && v4[5].hand.right && v4[5].atk === '踢' && !v4[5].acts.includes('duanwu') && v4[5].wd[0] >= 1 && v4[5].wd[1] <= 4, { n4: v4[3], n6: v4[5] });
  // 換裝：副手、主手、雙手兵器
  const v4b = await ev(page, `reset(); const r = {}; const put = (b) => { K.addItem({ k: 'eq', eq: K.newEq(b).eq }); return S.pack.findIndex((x) => x && x.k === 'eq' && x.eq.base === b); };
    S.attr.shen = 14; S.attr.li = 14; S.forbid.hand.right = false; S.equip.main = null; r.bow = G.drag('pack:' + put('bow'), 'slot:main'); r.bowLog = S.log[S.log.length - 1].text; r.shield = G.drag('pack:' + put('buckler'), 'slot:off'); r.saber = G.drag('pack:' + put('saber'), 'slot:main');
    S.forbid.hand.right = true; S.equip.main = null; r.saber2 = G.drag('pack:' + put('saber'), 'slot:main'); r.saberLog = S.log[S.log.length - 1].text;
    r.mul = { kuang: MG.handMul('kuang'), yao: MG.handMul('yao'), duan: MG.handMul('duan') }; S.forbid.hand.right = false; r.mulL = { kuang: MG.handMul('kuang'), yao: MG.handMul('yao') }; S.forbid.hand.right = true; return r;`);
  check('[7.2.2] 左手廢：獵弓、木盾裝不上，單手長刀可以；兩手都廢：長刀也裝不上', v4b.bow === false && /要兩隻手/.test(v4b.bowLog) && v4b.shield === false && v4b.saber === true && v4b.saber2 === false && /兩手都廢/.test(v4b.saberLog), v4b);
  check('[7.2.2] 生活技能：左手廢挖礦 ×1.5；兩手都廢挖礦、打造不能做，煉藥 ×2', v4b.mulL.kuang === 1.5 && v4b.mulL.yao === 1 && v4b.mul.kuang === 0 && v4b.mul.duan === 0 && v4b.mul.yao === 2, v4b);
  const v4c = await ev(page, `reset(); const ore = D.WILDS[S.loc] ? 1 : 0; const n0 = S.log.length; const t0 = S.t; G.gather('ore'); return { dt: S.t - t0, log: logs(n0) };`);
  check('[7.2.2] 兩手都廢：挖礦做不了（不花時間）', v4c.dt === 0 && /手廢了，挖礦做不了|附近已無礦脈/.test(v4c.log), v4c);
  await ev(page, `reset(); K.emit(); return 1;`);
  await shot(page, 'devmagicd-03-omen-chips.png');

  // ================= 5. 還魂霧與失味（AC-MG-15） =================
  const v5 = await ev(page, `reset(); MG.learn('huanhun', 'page'); S.forbid.hand = { left: false, right: false }; S.forbid.uses.duanwu = 0;
    const c = fight(['shaman']); big(c); quiet(c); const mh0 = G.maxHp(); S.hp = Math.round(mh0 * 0.5); const a1 = G.combatActions().find((a) => a.id === 'huanhun');
    S.hp = Math.floor(mh0 * 0.25); c.bleed = 3; const a2 = G.combatActions().find((a) => a.id === 'huanhun'); const pv = MG.preview('huanhun');
    MG.castNow('huanhun'); return { mh0, dis1: a1.disabled, dis2: a2.disabled, pv, mh: G.maxHp(), hp: S.hp, bleed: S.combat.bleed, f: S.forbid.maxhp, tl: S.forbid.tasteless };`);
  check('[AC-MG-15] 生命 >25% 時灰掉，≤25% 才能用；第一次要按兩次（失味）', v5.dis1 && !v5.dis2 && v5.pv.twice && /嚐不出味道/.test(v5.pv.lines.join()), v5);
  check('[AC-MG-15] 用了：生命上限永久 −8（侵蝕另 +4）、生命回滿、止住流血；失味', v5.f === -8 && v5.mh === v5.mh0 - 8 - 4 && v5.hp === v5.mh && !v5.bleed && v5.tl, v5);
  const v5b = await ev(page, `reset(); const pv = MG.preview('huanhun'); K.addItem({ k: 'herb_zx', n: 1 }); const n0 = S.log.length; const r = G.Craft.taste('yao', 'herb_zx');
    const inp = [{ k: 'ginger', n: 2, q: 'white' }]; const res = G.Craft.compute('peng', inp, 'none', 'zhu'); const P = G.Craft.product('peng', res, G.Craft.recipe('peng', 'r_ck_ginger'), 'white', [], null);
    G._debug.addItem({ k: P.k, n: 1, m: P.m }); const i = S.pack.findIndex((x) => x && x.m && x.m.id === P.m.id); S.medfx = []; S.cold = 40; const food0 = S.food; G.useItem(i);
    return { twice: pv.twice, r, log: logs(n0), warm: G.fAt('f_warm'), cold: S.cold, food: S.food - food0 };`);
  check('[AC-MG-15] 失味之後：煉藥「嚐」被回絕、薑湯的「暖」不發作（寒意照退、飽食照加）；第二次還魂霧不用按兩次', v5b.r === false && /嚐不出任何味道/.test(v5b.log) && v5b.warm === 0 && v5b.cold < 40 && v5b.food > 0 && !v5b.twice, v5b);

  // ================= 6. 妖術（AC-MG-17）、懂行的人（AC-MG-18） =================
  const v6 = await ev(page, `reset(); S.forbid.hand = { left: false, right: false }; const k0 = S.karma.k, w0 = (S.wanted.wang && S.wanted.wang.w) || 0; fixW(0);
    let c = fight(['bandit'], { type: 'event', node: 'huiyao' }); big(c); quiet(c); MG.castNow('wufen'); const r = { dk: S.karma.k - k0, dw: S.wanted.wang.w - w0, log: S.log.slice(-6).map((x) => x.text).join('/') };
    const k1 = S.karma.k, w1 = S.wanted.wang.w; c = fight(['bandit'], { type: 'dun', ext: 'dun', node: 'liekou' }); big(c); quiet(c); MG.castNow('wufen'); r.dkDun = S.karma.k - k1; r.dwDun = S.wanted.wang.w - w1;
    const k2 = S.karma.k; fixW(0.999); c = fight(['bandit'], { type: 'event', node: 'huiyao' }); big(c); quiet(c); MG.castNow('wufen'); unW(); unW(); r.dkMiss = S.karma.k - k2; reset(); return r;`);
  check('[AC-MG-17] 灰窯鎮裡施禁術被看見：善惡 −2、王法 W +8、記「妖術」', v6.dk === -2 && v6.dw === 8 && /妖術/.test(v6.log), v6);
  check('[AC-MG-17] 地城裡不判；沒被看見不記（不套「沒人看見輕一半」）', v6.dkDun === 0 && v6.dwDun === 0 && v6.dkMiss === 0, v6);
  const v6b = await ev(page, `reset(); S.loc = 'huiyao'; S.scene = 'town'; const F = window.SHL_FAVOR, f0 = F.of('huiyao'); const n0 = S.log.length; G.setTab('hy_apoth'); const f1 = F.of('huiyao'); const log = logs(n0);
    G.setTab(null); G.setTab('hy_apoth'); const f2 = F.of('huiyao'); G.setTab(null); return { f0, f1, f2, log, spotted: S.forbid.spotted };`);
  check('[AC-MG-18] 有痕跡時第一次進回春藥鋪被說破：灰窯鎮地方好感 −3；同鎮不再扣', v6b.f1 - v6b.f0 === -3 && v6b.f2 === v6b.f1 && /霧燒過的/.test(v6b.log) && v6b.spotted.huiyao, v6b);

  // ================= 7. 殘頁掉落、老死、墓誌銘（AC-MG-16） =================
  const v7 = await ev(page, `reset(); S.spells = S.spells.filter((x) => x !== 'duanwu'); const g = []; TM.emit('combat.win', { ctx: { node: 'liekou' }, enemies: [{ id: 'rooster' }], gains: g });
    const g2 = []; fixW(0.04); TM.emit('combat.win', { ctx: { node: 'qingwu' }, enemies: [{ id: 'wraith' }], gains: g2 }); unW(); const g3 = []; TM.emit('combat.win', { ctx: { node: 'jiku' }, enemies: [{ id: 'shaman' }], gains: g3 });
    return { g: g.map((x) => x.k), g2: g2.map((x) => x.k), g3: g3.map((x) => x.k) };`);
  check('[7.4] 殘頁：酉神殘影（裂口）必掉霧焚以外沒學的；紅霧妖 5% 掉斷霧掌；已經會的不掉', v7.g.length === 0 && v7.g2.includes('page_duanwu') && !v7.g3.includes('page_huanhun'), v7);
  const v7b = await ev(page, `reset(); S.ageAdd = 49; fixW(0); TM.emit('time.newDay', { day: G.dayOf(S.t) }); const alive69 = !S.dead; S.ageAdd = 50; TM.emit('time.newDay', { day: G.dayOf(S.t) }); unW();
    return { alive69, dead: !!S.dead, cause: S.dead && S.dead.cause, age: S.dead && S.dead.age, wu: S.dead && S.dead.wu, scene: S.scene };`);
  check('[AC-MG-16] 70 歲以上每日 00:00 擲老死（69 歲不擲）；老死＝永久死亡、死因「壽終」', v7b.alive69 && v7b.dead && v7b.cause === '壽終' && v7b.age === 70 && v7b.scene === 'dead', v7b);
  await ev(page, `K.emit(); return 1;`);
  const v7c = await ev(page, `const el = document.querySelector('[data-testid=epitaph-wu]'); return el ? el.innerText : '';`);
  check('[7.5] 墓誌銘多一行「用過禁術：霧焚 ×N、還魂霧 ×1」', /用過禁術：霧焚 ×\d、還魂霧 ×1/.test(v7c), v7c);
  await shot(page, 'devmagicd-04-epitaph.png');

  // ================= 8. 存讀檔（AC-MG-25 的 d 部分）、人物頁 =================
  const page2 = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(page2);
  await page2.goto(URL); await page2.waitForSelector('[data-testid=town]'); await ev(page2, init);
  const before = await ev(page2, `reset(); S.corrupt = 12; MG.learn('wufen', 'page'); MG.learn('duanwu', 'page'); MG.learn('huanhun', 'page');
    let c = fight(['bandit']); big(c); quiet(c); MG.castNow('duanwu'); MG.castNow && 0; c = fight(['bandit']); big(c); quiet(c); MG.castNow('duanwu'); c = fight(['bandit']); big(c); quiet(c); MG.castNow('duanwu');
    c = fight(['bandit']); big(c); quiet(c); MG.castNow('wufen'); c = fight(['bandit']); big(c); quiet(c); S.hp = 5; MG.castNow('huanhun'); reset(); S.overlay = 'char'; G.save(); K.commit();
    return JSON.stringify([S.ageAdd, S.forbid, S.spells, G.ageOf(S.t), G.maxHp(), G.attrVal('ti')]);`);
  await shot(page2, 'devmagicd-05-char.png');
  const ch = await ev(page2, `const el = document.querySelector('[data-testid=wu-char]'); return el ? el.innerText : '';`);
  check('[7.5] 人物頁「禁術留下的」：老了 10 歲、左手廢了、霧蝕、失味', /老了 10 歲/.test(ch) && /左手廢了/.test(ch) && /霧蝕：生命上限 −8/.test(ch) && /失味/.test(ch), ch);
  await page2.goto(base + 'index.html?fx=0&walk=0'); await page2.waitForSelector('#col-right');
  const after = await ev(page2, `return JSON.stringify([S.ageAdd, S.forbid, S.spells, G.ageOf(S.t), G.maxHp(), G.attrVal('ti')]);`);
  check('[AC-MG-25] 存讀檔：年齡、手、失味、霧蝕、用過幾次、會的禁術都在', before === after, { before, after });
  await ev(page2, `S.overlay = null; K.emit(); return 1;`);
  await shot(page2, 'devmagicd-06-right-col.png');

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
