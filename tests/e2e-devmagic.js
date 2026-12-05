/* 《山海錄》DEV-MAGIC-a 氣與祝 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devmagic.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devmagic-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-MAGIC.md v0.2 第 14 節屬於 a 的驗收（AC-MG-1～6、20、23、24、25、26 的 a 部分）＋ 4.1–4.3、5.4、5.5、8.4、10.5。
 * 對照組：擋掉 js/magic_data.js 與 js/magic.js 的同種子新局（學會第一個術之前，右欄與戰鬥行動列要逐字相同）。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devmagic-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const results = [];
const near = (a, b, e) => Math.abs(a - b) <= (e || 0.01);
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
// 版面稽核（同 tests/e2e-devfame.js：可見文字不重疊、不出欄）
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

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, MG = window.SHL_MAGIC, TM = G.Time, A = D.ATB; let S = G.state;'
  + 'const reset = () => { S.combat = null; S.event = null; S.overlay = null; S.dead = null; S.loot = null; S.hp = G.maxHp(); S.food = 90; S.fat = 0; S.cold = 0; S.loc = "qingwu"; S.scene = "wild"; S.townTab = null; };'
  + 'const fight = (ids, o) => { reset(); G._debug.startCombat(ids, { type: "wild", node: "qingwu" }, o); return S.combat; };'
  + 'const big = (c) => c.enemies.forEach((e) => { e.hp = e.max = 99999; });'
  + 'const quiet = (c) => c.enemies.forEach((e) => { e.b = -9999; });'
  + 'const logs = (n0) => S.log.slice(n0).map((x) => x.text).join(" / ");'
  + 'const town = (b) => { reset(); S.loc = "huiyao"; S.scene = "town"; S.townTab = b || null; };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const watch = (pg) => { pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', (e) => errs.push(String(e))); };
  const URL = base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0';
  const init = 'G._debug.dyn(false); if (G._debug.noSick) G._debug.noSick(true); G._debug.calmWx(true); G._debug.forceWeather("clear"); return true;';
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); require('./lib-bp').patch(page); // DEV-UI2-f：沒有 bp=flat 了，點建築裡的鈕之前先走到它所在的子頁 watch(page);
  await page.goto(URL); await page.waitForSelector('[data-testid=town]'); await ev(page, init);
  // 對照組：沒有魔法的兩個檔
  const page0 = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(page0);
  await page0.route('**/js/magic*.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await page0.goto(URL); await page0.waitForSelector('[data-testid=town]'); await ev(page0, init);

  // ================= 1. 學會前畫面完全不變（AC-MG-1、2） =================
  const look = 'K.emit(); const r = { right: document.getElementById("col-right").innerHTML }; fight(["wolf", "boar"]); K.emit(); r.acts = G.combatActions().map((a) => a.id).join(); r.abar = document.querySelector(".abar") ? document.querySelector(".abar").innerHTML : ""; r.plate = document.querySelector("[data-testid=plate]").innerHTML;'
    + 'G.setOverlay("char"); K.emit(); r.char = document.querySelector(".overlay") ? document.querySelector(".overlay").innerHTML : ""; G.setOverlay(null); reset(); S.loc = "huiyao"; S.scene = "town"; K.emit(); return r;';
  const v1 = await ev(page, 'const r0 = { spells: S.spells, qi: S.qi, magic: S.magic, on: MG.on(), tab: !!document.querySelector("[data-testid=ptab-shu]"), bar: !!document.querySelector("[data-testid=qi-bar]") };' + look.replace('const r = {', 'const r = { r0,'));
  const v0 = await ev(page0, look);
  check('[1] 新局：沒有 S.spells／S.qi／S.magic、沒有氣條、沒有「術」頁', v1.r0.spells === undefined && v1.r0.qi === undefined && v1.r0.magic === undefined && !v1.r0.on && !v1.r0.tab && !v1.r0.bar, v1.r0);
  check('[1] 右欄與擋掉魔法兩檔的同種子新局逐字相同', v1.right === v0.right, { len: [v1.right.length, v0.right.length] });
  check('[1] 戰鬥：行動列、狀態牌與對照組逐字相同（沒有術、沒有氣）', v1.acts === v0.acts && v1.abar === v0.abar && v1.plate === v0.plate, { a: v1.acts, b: v0.acts });
  check('[1] 人物頁與對照組逐字相同', v1.char === v0.char && v1.char.length > 100, { len: [v1.char.length, v0.char.length] });
  await page0.close();

  // ================= 2. 學術：師承與殘頁（8.4） =================
  // UI-D：點人開圖示環，學術在「對話 › 打點」那一層（可能分頁）
  const v2 = await ev(page, `const TK = window.SHL_TALK, inTip = (tid) => { TK.act('lv:tip'); let ok = false; for (let i = 0; i < 6 && !ok; i++) { ok = !!document.querySelector('[data-testid="' + tid + '"]'); if (ok || !document.querySelector('[data-testid=ring-more]')) break; TK.act('page'); } TK.act('close'); return ok; };
    town(); S.street = 'np_miner'; K.emit(); const r = { noBtn: !inTip('mg-learn-zhuhuo') };
    S.silver = 100; r.no = MG.teach('np_miner', 'zhuhuo'); r.noSpell = !S.spells;
    const RT = window.SHL_ROUTE, rk = RT.rankOf; RT.rankOf = (f) => (f === 'yaobang' ? 1 : rk(f));
    S.street = 'np_miner'; K.emit(); r.btn = inTip('mg-learn-zhuhuo'); r.yes = MG.teach('np_miner', 'zhuhuo'); RT.rankOf = rk; r.silver = S.silver; r.spells = S.spells.join(); r.qi = S.qi; r.max = MG.maxQi(); S.street = null;
    K.addItem({ k: 'page_zhuhuo', n: 1 }); const i = S.pack.findIndex((x) => x && x.k === 'page_zhuhuo'); r.again = G.useItem(i); r.kept = G.countItem('page_zhuhuo');
    return r;`);
  check('[2] 老礦工教祝火：沒有窯幫把頭時不出鈕、學不到；把頭出鈕、付 20 兩學會', v2.noBtn && v2.btn && v2.no === false && v2.noSpell && v2.yes === true && v2.silver === 80 && v2.spells === 'zhuhuo', v2);
  check('[2] 已經會的殘頁不消耗', v2.again === false && v2.kept === 1, v2);
  const v2b = await ev(page, `const s0 = JSON.stringify(S.spells); S.spells = []; delete S.qi; const i = S.pack.findIndex((x) => x && x.k === 'page_zhuhuo'); const ok = G.useItem(i); return { ok, spells: S.spells.join(), left: G.countItem('page_zhuhuo'), qi: S.qi };`);
  check('[2] 研讀祝火殘頁學會祝火、殘頁消失', v2b.ok && v2b.spells === 'zhuhuo' && v2b.left === 0 && v2b.qi === 30, v2b);
  // 學會第一個術：氣條、數字「命｜氣」、第五頁
  const v2c = await ev(page, `town(); K.emit(); const q = document.querySelector('[data-testid=qi]'), bar = document.querySelector('[data-testid=qi-bar]'), tab = document.querySelector('[data-testid=ptab-shu]');
    return { q: q && q.textContent, bar: bar && bar.style.width, tab: tab && tab.textContent, hp: S.hp, rows: document.querySelectorAll('.vit').length };`);
  check('[AC-MG-2] 學會第一個祝：命條下方出現氣條（滿）、數字「命｜氣」、熟練度第五頁「術」出現；右欄仍是原本的列數', v2c.q === v2c.hp + '｜30' && /^100(\.0)?%$/.test(v2c.bar) && v2c.tab === '術' && v2c.rows <= 4, v2c);
  await ev(page, `S.profTab = 'shu'; K.emit(); return 1;`);
  await shot(page, 'devmagic-01-right-qi-tab.png');

  // ================= 3. 氣上限（AC-MG-3） =================
  const v3 = await ev(page, `const r = { civ: MG.maxQi() }; const a = JSON.stringify(S.attr), p = S.prof.zhufa.lv, am = S.equip.amulet;
    S.attr.xin = 13; S.attr.wu = 11; S.prof.zhufa.lv = 50; r.mid = MG.maxQi(); S.equip.amulet = K.newEq('amulet').eq; r.bone = MG.maxQi() - r.mid; r.aff = G.affixSum('qi');
    S.attr = JSON.parse(a); S.prof.zhufa.lv = p; S.equip.amulet = am; return r;`);
  check('[AC-MG-3] 上限：平民 30；心志 13、悟性 11、祝法 50 為 44；骨符 +4', v3.civ === 30 && v3.mid === 44 && v3.bone === 4 + v3.aff, v3);

  // ================= 4. 回復（AC-MG-4） =================
  const v4 = await ev(page, `const r = {}, m = MG.maxQi();
    town('hy_inn'); S.silver = 100; S.qi = 0; G.service('rest'); r.bed = S.qi;
    reset(); S.qi = 0; S.fire = true; S.fireUntil = S.t + 48 * 60; const t0 = S.t; G.campSleep(); if (S.combat) S.combat = null; r.campH = (S.t - t0) / 60; r.camp = S.qi;
    reset(); S.qi = 0; S.fire = false; G.campSleep(); if (S.combat) S.combat = null; r.cold = S.qi;
    reset(); S.qi = 0; MG.sit(); r.sit = S.qi; S.skills.push('xi'); S.qi = 0; MG.sit(); r.sitXi = S.qi; S.skills.pop(); S.food = 10; S.qi = 0; MG.sit(); r.sitHungry = S.qi; S.food = 90;
    reset(); S.qi = 0; K.passTime(2, { fat: 0 }); r.awake = S.qi;
    const c = fight(['golem']); big(c); quiet(c); S.qi = 10; const n0 = S.log.length; G.combatAction('wait'); r.wait = S.qi; r.waitLog = logs(n0); reset(); r.m = m; return r;`);
  check('[AC-MG-4] 睡床回滿', v4.bed === v4.m, v4);
  check('[AC-MG-4] 有火露宿 +50%、沒火 +30%（不另加醒著的回復）', near(v4.camp, v4.m * 0.5) && near(v4.cold, v4.m * 0.3), v4);
  check('[AC-MG-4] 打坐 1 小時 +25%、有調息 ×1.25、飢餓減半', v4.sit === 7.5 && v4.sitXi === 9.375 && v4.sitHungry === 3.75, v4);
  check('[AC-MG-4] 醒著每小時 +0.5；戰鬥中待機 +2，日誌寫「氣 +2」', v4.awake === 1 && v4.wait === 12 && /氣 \+2/.test(v4.waitLog), v4);

  // ================= 5. 祝火：吟唱與生效（AC-MG-5） =================
  const v5 = await ev(page, `const c = fight(['wolf']); quiet(c); S.qi = 30; const e = c.enemies[0], hp0 = e.hp, T0 = c.atb.T, n0 = S.log.length;
    const act = G.combatActions().find((a) => a.id === 'zhuhuo'), peek = G.combatOrder('zhuhuo'), peekA = G.combatOrder('attack');
    G.combatAction('do', 'zhuhuo'); const C2 = S.combat;
    return { act: act && [act.kind, act.qi, act.disabled].join(), qi: S.qi, dmg: hp0 - e.hp, dT: Math.round((C2.atb.T - T0) * 100) / 100, round: C2.round, cd: C2.cds.zhuhuo || 0, log: logs(n0), xp: S.prof.zhufa.xp > 0,
      peek: peek.filter((o) => o.who === 'you')[1].t, peekA: peekA.filter((o) => o.who === 'you')[1].t, chant: C2.chant };`);
  check('[AC-MG-5] 行動列有祝火（kind spell、氣 8）', v5.act === 'spell,8,false', v5.act);
  check('[AC-MG-5] 按下去氣 −8；條設成 40、不等輸入，條滿自動生效（吟唱 6 刻＋後搖 10 刻＝16 刻後才再輪到你），只耗一手', v5.qi === 22 && v5.dT === 16 && v5.round === 2 && !v5.chant, v5);
  check('[AC-MG-5] 傷害 9＋術力（平民 P=0，狼護甲 0）＝9、必中；祝法有經驗；冷卻在生效那一手減', v5.dmg === 9 && v5.xp && v5.cd === 1 && /唸起〈祝火〉.*燒中/.test(v5.log), v5);
  check('[AC-MG-5] 出手順序預演照算吟唱＋後搖（祝火比普攻晚 6 刻）', Math.round((v5.peek - v5.peekA) * 100) / 100 === 6, v5);

  // ================= 6. 吟唱被打斷（AC-MG-6） =================
  const v6 = await ev(page, `const r = { tries: 0 };
    for (let i = 0; i < 30 && !r.hit; i++) {
      const c = fight(['boar']); const e = c.enemies[0]; big(c); e.b = 99; e.intent = { k: 'heavy', range: [8, 8] }; S.qi = 30; r.tries++;
      const hp0 = S.hp, n0 = S.log.length; G.combatAction('do', 'zhuhuo'); const C2 = S.combat;
      if (S.hp < hp0) r.hit = { qi: S.qi, broke: /被打斷/.test(logs(n0)), dmgFoe: e.hp === 99999, round: C2.round, b: C2.atb.you.b, chant: C2.chant, cd: C2.cds.zhuhuo };
    }
    // 盾擋掉的不判打斷
    const c = fight(['boar']); const e = c.enemies[0]; big(c); e.b = 99; e.intent = { k: 'heavy', range: [8, 8] }; S.qi = 30; c.shield = { v: 100, beats: 3 }; const hp0 = S.hp, n0 = S.log.length;
    G.combatAction('do', 'zhuhuo'); r.shield = { hp: hp0 - S.hp, broke: /被打斷/.test(logs(n0)), done: /燒中/.test(logs(n0)), left: S.combat && S.combat.shield && S.combat.shield.v };
    // 打斷率公式：平民挨 6（上限 80）＝0.36；心志 13、祝法 50、上限 90＝0.16（＋祝法 15 的 −0.1 → 0.06）
    S.combat.chant = { id: 'zhuhuo', tgt: 0, qi: 8 }; const mh = G.maxHp(); r.p6 = Math.round(MG.interruptP(6 * mh / 80) * 100) / 100;
    const a = JSON.stringify(S.attr); S.attr.xin = 13; S.prof.zhufa.lv = 50; r.p50 = Math.round(MG.interruptP(6 * G.maxHp() / 90) * 100) / 100; S.attr = JSON.parse(a); S.prof.zhufa.lv = 0; S.combat.chant = null; reset(); return r;`);
  check('[AC-MG-6] 吟唱中被重擊必斷：術不生效、退一半氣（30−8＋4＝26）、沒耗手、條沒歸零、照常等你輸入', v6.hit && v6.hit.broke && v6.hit.dmgFoe && v6.hit.qi === 26 && v6.hit.round === 1 && v6.hit.b === 100 && !v6.hit.chant, v6);
  check('[AC-MG-6] 被盾整個擋掉的打擊不判打斷，祝火照樣生效', v6.shield.hp === 0 && !v6.shield.broke && v6.shield.done && v6.shield.left > 90 && v6.shield.left < 100, v6.shield);
  check('[5.4] 打斷率：平民挨 6 為 0.36；心志 13、祝法 50 為 0.06（含祝法 15 的 −0.1）', v6.p6 === 0.36 && v6.p50 === 0.06, v6);

  // ================= 7. 耗氣不足不能施（4.3） =================
  const v7 = await ev(page, `const c = fight(['wolf']); quiet(c); S.qi = 5; const a = G.combatActions().find((x) => x.id === 'zhuhuo'); const T0 = c.atb.T, hp = c.enemies[0].hp;
    G.combatAction('do', 'zhuhuo'); K.emit(); const btn = document.querySelector('[data-testid=act-zhuhuo]');
    return { dis: a.disabled, desc: /氣不足/.test(a.desc), qi: S.qi, moved: S.combat.atb.T !== T0, hp: S.combat.enemies[0].hp === hp, btnDis: btn && btn.disabled, qiTag: btn && btn.querySelector('.c.qi') && btn.querySelector('.c.qi').textContent };`);
  check('[4.3] 氣不夠：祝火灰掉、說明寫「氣不足」；按了不扣氣、不推進、不出手', v7.dis && v7.desc && v7.qi === 5 && !v7.moved && v7.hp && v7.btnDis && v7.qiTag === '8', v7);
  await ev(page, `S.qi = 22; K.emit(); return 1;`);
  await shot(page, 'devmagic-02-combat-spell.png');

  // ================= 8. 止血祝（門檻祝法 10；戰鬥與戰外） =================
  const v8 = await ev(page, `reset(); S.spells.push('zhixue'); const c = fight(['golem']); big(c); quiet(c); S.qi = 30; const r = { lock: !G.combatActions().find((x) => x.id === 'zhixue').disabled }; // DEV-MAGIC-b：lv 改成學習門檻，會了就放得出來（學不學得到見 e2e-devmagicb）
    S.prof.zhufa.lv = 10; S.hp = 20; c.bleed = 3; const n0 = S.log.length; G.combatAction('do', 'zhixue'); r.hp = S.hp; r.bleed = S.combat.bleed; r.qi = S.qi; r.log = logs(n0);
    reset(); S.hp = 20; S.qi = 30; const t0 = S.t; MG.fieldCast('zhixue'); r.fhp = S.hp; r.fmin = S.t - t0; r.fqi = S.qi; return r;`);
  check('[8.1] 止血祝：會了就放得出來（DEV-MAGIC-b：祝法 10 改成學習門檻）；祝法 10 時吟唱生效，生命 +12＋1.2×術力（祝法 10＝P 2 → +14）、止住流血、氣 −10', v8.lock && v8.hp === 34 && v8.bleed === 0 && v8.qi === 20, v8);
  check('[8.1] 止血祝戰外：2 步（10 分鐘）、生命 +14、氣 −10（這 10 分鐘醒著照回 0.08）', v8.fhp === 34 && v8.fmin === 10 && near(v8.fqi, 20, 0.1), v8);

  // ================= 9. 掌燈祝（野外黃昏夜裡趕路 ×0.75；照明給地城讀） =================
  const v9 = await ev(page, `reset(); S.spells.push('zhangdeng'); S.qi = 30; S.prof.zhufa.lv = 0; const night = Math.floor(S.t / 1440) * 1440 + 21 * 60, noon = Math.floor(S.t / 1440) * 1440 + 12 * 60;
    const r = { before: TM.modMul('riskMul', { t: night, kind: 'walk' }) }; S.t = night - 30; const t0 = S.t; MG.fieldCast('zhangdeng'); r.min = S.t - t0; r.qi = S.qi; r.light = MG.light(); r.until = S.magic.light - S.t;
    r.after = TM.modMul('riskMul', { t: night, kind: 'walk' }); r.camp = TM.modMul('riskMul', { t: night, kind: 'camp' }); r.later = TM.modMul('riskMul', { t: night + 180, kind: 'walk' }); r.lateLight = MG.light(night + 180);
    S.prof.zhufa.lv = 50; S.qi = 30; MG.fieldCast('zhangdeng'); r.until50 = S.magic.light - S.t; S.prof.zhufa.lv = 10;
    S.magic.light = S.t + 600; r.noonMul = TM.modMul('riskMul', { t: noon + 1440, kind: 'walk' }); S.magic.light = 0; return r;`);
  check('[AC-MG-20] 掌燈祝：1 步、氣 −6、照 2 小時（祝法 50 起 3 小時）；照明值給地城讀 2', v9.min === 5 && near(v9.qi, 24, 0.05) && v9.until === 120 && v9.until50 === 180 && v9.light === 2, v9);
  check('[AC-MG-20] 亮著時夜裡趕路的遇險 ×0.75；白天、露宿夜警、熄了之後都不變', v9.before === v9.after / 0.75 && v9.camp === v9.before && v9.later === v9.before && v9.lateLight === 0 && v9.noonMul === 1, v9);

  // ================= 10. 祝火生火（戰外） =================
  const v10 = await ev(page, `reset(); S.fire = false; S.pack = S.pack.map((x) => (x && (x.k === 'tinder' || x.k === 'wood' || x.k === 'wood_wet') ? null : x)); K.addItem({ k: 'wood', n: 2 }); S.qi = 30;
    const r = { tinder: G.countItem('tinder') }; MG.fieldCast('zhuhuo'); r.fire = S.fire; r.qi = S.qi; r.wood = G.countItem('wood'); S.fire = false; return r;`);
  check('[8.1] 祝火戰外：不用火折子就生起營火，氣 −3、柴照用（生火的 1 小時醒著照回 0.5）', v10.tinder === 0 && v10.fire && near(v10.qi, 27, 0.6) && v10.wood === 0, v10);

  // ================= 11. 神廟、祠裡點不著（Q4 乙、AC-MG-24） =================
  const v11 = await ev(page, `town('hy_shrine'); S.qi = 30; const t0 = S.t, n0 = S.log.length; MG.fieldCast('zhuhuo'); MG.fieldCast('zhangdeng'); const r = { qi: S.qi, t: S.t - t0, log: logs(n0), light: MG.light() };
    S.hp = 20; MG.fieldCast('zhixue'); r.heal = S.hp > 20;
    const site = Object.keys(D.BUILDINGS).find((b) => D.BUILDINGS[b].type === 'shrine' && D.BUILDINGS[b].place !== 'huiyao'); reset(); S.loc = D.BUILDINGS[site].place; S.scene = 'town'; S.townTab = site; S.qi = 30; const n1 = S.log.length;
    MG.fieldCast('zhangdeng'); r.site = D.BUILDINGS[site].name; r.siteQi = S.qi; r.siteLog = logs(n1); reset(); return r;`);
  check('[AC-MG-24] 窯神廟裡祝火、掌燈祝寫「火湊上去就滅了」，不扣氣、不花時間；止血祝照常', v11.qi === 30 && v11.t === 0 && (v11.log.match(/火湊上去就滅了/g) || []).length === 2 && v11.light === 0 && v11.heal, v11);
  check('[AC-MG-24] ' + v11.site + '一樣點不著', v11.siteQi === 30 && /火湊上去就滅了/.test(v11.siteLog), v11);

  // ================= 12. 引歸咒：地城接口在才出現 =================
  const v12 = await ev(page, `reset(); S.spells.push('yingui'); S.prof.zhufa.lv = 20; S.qi = 30; S.profTab = 'shu';
    const X = window.SHL_DUN, keep = { channel: X.channel, recall: X.recall, cur: X.cur }; let ch = null, rec = 0;
    delete X.channel; delete X.recall; K.emit(); const r = { shown0: !!document.querySelector('[data-testid=mg-cast-yingui]') }; // DEV-DUN-c 之後地城有這兩個接口了，先拿掉來驗「沒有時不出現」
    const n0 = S.log.length; MG.fieldCast('yingui'); r.qi0 = S.qi; r.log0 = logs(n0);
    X.channel = (n, done, broke) => { ch = { n, done, broke }; }; X.recall = () => { rec++; }; X.cur = () => ({ at: {} });
    K.emit(); r.shown1 = !!document.querySelector('[data-testid=mg-cast-yingui]');
    MG.fieldCast('yingui'); r.n = ch && ch.n; r.qiPaid = S.qi; ch.broke(); r.refund = S.qi; MG.fieldCast('yingui'); ch.done(); r.rec = rec;
    Object.assign(X, keep); if (!keep.channel) delete X.channel; if (!keep.recall) delete X.recall; K.emit(); return r;`);
  check('[11.5] 引歸咒：地城沒有 channel／recall 接口時不出現、不能放', !v12.shown0 && v12.qi0 === 30, v12);
  check('[11.5] 接口在時出現；吟唱 12 步、氣 −25；被斷退一半；唸完呼叫地城的撤出', v12.shown1 && v12.n === 12 && v12.qiPaid === 5 && v12.refund === 17.5 && v12.rec === 1, v12);

  // ================= 13. 對人施術過 canTarget：對孩童只能用治療類（10.5、SPEC-CHILD 3.5） =================
  const v13 = await ev(page, `return { reg: [D.NPC.ACT.spell_heal, D.NPC.ACT.spell_fire], kidHeal: MG.canCastOn('zhixue', { age: 8 }).ok, kidFire: MG.canCastOn('zhuhuo', { age: 8 }).ok, kidLight: MG.canCastOn('zhangdeng', { age: 8 }).ok,
    adultFire: MG.canCastOn('zhuhuo', { age: 30 }).ok, youthHeal: MG.canCastOn('zhixue', { age: 16 }).ok, bad: window.SHL_NPC.checkActs().length };`);
  check('[10.5] 治療類（止血祝）登記 care，對孩童可以；祝火、掌燈祝對孩童不行、對成人可以；NEVER_CARE 沒被登記成 care', v13.reg.join() === 'care,normal' && v13.kidHeal && !v13.kidFire && !v13.kidLight && v13.adultFire && v13.youthHeal && v13.bad === 0, v13);

  // ================= 14. 義莊窯邊廬、懸壺社教術 =================
  const v14 = await ev(page, `reset(); const C = D.GRAVE; S.loc = C.NODE; S.scene = 'wild'; S.t = Math.floor(S.t / 1440) * 1440 + 10 * 60; S.spells = S.spells.filter((x) => x !== 'zhangdeng' && x !== 'yingui'); S.silver = 200; S.prof.zhufa.lv = 0;
    K.emit(); const r = { lamp: !!document.querySelector('[data-testid=mg-learn-zhangdeng]'), recall: !!document.querySelector('[data-testid=mg-learn-yingui]') };
    r.lowProf = MG.teach('yizhuang', 'yingui'); S.prof.zhufa.lv = 15; S.yzGrudge = 1; r.grudge = MG.teach('yizhuang', 'yingui'); S.yzGrudge = 0; r.ok = MG.teach('yizhuang', 'yingui') && MG.teach('yizhuang', 'zhangdeng'); r.silver = S.silver;
    S.t = Math.floor(S.t / 1440) * 1440 + 22 * 60; r.night = MG.teachers('yizhuang').length;
    town('hy_apoth'); S.spells = S.spells.filter((x) => x !== 'zhixue'); window.SHL_BP.go('learn'); /* DEV-UI2-f：學藝子頁 */ r.apoth0 = !!document.querySelector('[data-testid=mg-learn-zhixue]'); r.apothNo = MG.teach('hy_apoth', 'zhixue');
    const RT = window.SHL_ROUTE, rk = RT.rankOf; RT.rankOf = (f) => (f === 'xuanhu' ? 1 : rk(f)); window.SHL_BP.go('learn'); r.apoth = !!document.querySelector('[data-testid=mg-learn-zhixue]'); RT.rankOf = rk;
    reset(); return r;`);
  check('[8.4] 窯邊廬（白天）：掌燈祝 15 兩；引歸咒要祝法 15、義莊嫌隙 0，60 兩；夜裡沒人教', v14.lamp && v14.recall && v14.lowProf === false && v14.grudge === false && v14.ok && v14.silver === 125 && v14.night === 0, v14);
  check('[8.4] 回春藥鋪：懸壺社社徒才有止血祝的鈕；不是社徒看不到、學不到', v14.apoth && !v14.apoth0 && v14.apothNo === false, v14);

  await ev(page, `reset(); S.loc = D.GRAVE.NODE; S.scene = 'wild'; S.t = Math.floor(S.t / 1440) * 1440 + 10 * 60; window._sp = S.spells.slice(); S.spells = ['zhuhuo']; K.emit(); return 1;`);
  await shot(page, 'devmagic-07-yizhuang-teach.png');
  await ev(page, `S.spells = window._sp; reset(); return 1;`);
  await ev(page, `town('hy_apoth'); S.t = Math.floor(S.t / 1440) * 1440 + 10 * 60; S.spells = S.spells.filter((x) => x !== 'zhixue'); window._rk = window.SHL_ROUTE.rankOf; window.SHL_ROUTE.rankOf = (f) => (f === 'xuanhu' ? 1 : window._rk(f)); K.emit(); return 1;`);
  await shot(page, 'devmagic-06-apoth-teach.png');
  await ev(page, `window.SHL_ROUTE.rankOf = window._rk; S.spells.push('zhixue'); reset(); return 1;`);
  // ================= 15. 存讀檔（AC-MG-25 的 a 部分） =================
  const before = await ev(page, `S.spells = ['zhuhuo', 'zhixue', 'zhangdeng']; S.qi = 17.5; S.magic.light = S.t + 60; G.save(); K.commit(); return JSON.stringify([S.spells, S.qi, S.magic, S.prof.zhufa]);`);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('#col-right');
  const after = await ev(page, `return JSON.stringify([S.spells, S.qi, S.magic, S.prof.zhufa]);`);
  check('[AC-MG-25] 存讀檔：會的術、氣、照明、祝法都在', before === after, { before, after });

  // ================= 截圖：術面板、人物頁、戰鬥 =================
  await ev(page, `G._debug.calmWx(true); town(); S.profTab = 'shu'; S.qi = 30; S.prof.zhufa.lv = 12; K.emit(); return 1;`);
  await shot(page, 'devmagic-03-town-shu-panel.png');
  await ev(page, `G.setOverlay('char'); K.emit(); return 1;`);
  const ch = await ev(page, `const o = document.querySelector('.overlay'); return { shu: /<h3>術<\\/h3>/.test(o.innerHTML), grp: /<h4>術<\\/h4>/.test(o.innerHTML) };`);
  check('[4.4] 人物頁：多「術」一段（會的術）與熟練度第五組「術」', ch.shu && ch.grp, ch);
  await shot(page, 'devmagic-04-char.png');
  await ev(page, `G.setOverlay(null); const c = fight(['wolf', 'boar']); S.qi = 20; K.emit(); return 1;`);
  await shot(page, 'devmagic-05-combat-plate-qi.png');

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
