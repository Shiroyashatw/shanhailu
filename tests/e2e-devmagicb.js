/* 《山海錄》DEV-MAGIC-b 咒與反噬 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devmagicb.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devmagicb-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-MAGIC.md v0.2 第 14 節屬於 b 的驗收（AC-MG-1 的咒部分、8、9、10、25 的反噬值）＋ 5.6、6.1 咒法、8.1、8.4、9.5、10.5、11.2。
 * 另開一檔（不擴充 e2e-devmagic.js）：a 那套的步驟彼此接著跑（學會的術、氣都帶到下一步），咒的狀態（反噬值、咒傷、借命）混進去會互相干擾。
 * 對照組：擋掉 js/magic_data.js 與 js/magic.js 的同種子新局；只會祝的人也要跟沒有 b 的時候一樣（命中、生命上限、疲累不變）。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devmagicb-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const results = [];
const near = (a, b, e) => Math.abs(a - b) <= (e || 0.01);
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

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, MG = window.SHL_MAGIC, SK = window.SHL_SICK, TM = G.Time; let S = G.state;'
  + 'const reset = () => { S.combat = null; S.event = null; S.overlay = null; S.dead = null; S.loot = null; S.hp = G.maxHp(); S.food = 90; S.fat = 0; S.cold = 0; S.loc = "qingwu"; S.scene = "wild"; S.townTab = null; };'
  + 'const fight = (ids, o) => { reset(); G._debug.startCombat(ids, { type: "wild", node: "qingwu" }, o); return S.combat; };'
  + 'const big = (c) => c.enemies.forEach((e) => { e.hp = e.max = 99999; });'
  + 'const quiet = (c) => c.enemies.forEach((e) => { e.b = -9999; });'
  + 'const logs = (n0) => S.log.slice(n0).map((x) => x.text).join(" / ");'
  + 'const town = (b) => { reset(); S.loc = "huiyao"; S.scene = "town"; S.townTab = b || null; };'
  + 'const clean = () => { delete S.curse; if (S.sick) { S.sick.cur = {}; S.sick.imm = {}; } S.medfx = []; };';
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
  const page0 = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(page0);
  await page0.route('**/js/magic*.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await page0.goto(URL); await page0.waitForSelector('[data-testid=town]'); await ev(page0, init);

  // ================= 1. 沒學過咒：一切照舊（AC-MG-1） =================
  const look = 'K.emit(); const r = { right: document.getElementById("col-right").innerHTML, mh: G.maxHp(), hit: G.hitChance(), fat: TM.modMul("fatMult", { t: S.t }) };'
    + 'const c = fight(["bandit", "bandit"]); let n = 0; while (S.combat && !S.dead && n++ < 60) G.combatAction(S.combat.enemies.some((e) => e.hp > 0 && e.intent && e.intent.k === "heavy") ? "defend" : "attack");'
    + 'r.after = [S.hp, S.fat, S.rng, S.t].join(); if (S.scene === "loot") G.lootDone(); r.curse = S.curse === undefined; reset(); K.emit(); r.right2 = document.getElementById("col-right").innerHTML; return r;';
  const v1 = await ev(page, look), v0 = await ev(page0, look);
  check('[AC-MG-1] 沒學過咒：生命上限、命中、疲累累積倍率與擋掉魔法兩檔的同種子新局相同', v1.mh === v0.mh && v1.hit === v0.hit && v1.fat === v0.fat, { a: [v1.mh, v1.hit, v1.fat], b: [v0.mh, v0.hit, v0.fat] });
  check('[AC-MG-1] 同一場劫匪 ×2 打完：生命、疲累、亂數、時間逐一相同；不建 S.curse；右欄逐字相同', v1.after === v0.after && v1.curse && v1.right === v0.right && v1.right2 === v0.right2, { a: v1.after, b: v0.after });
  // 只會祝的人：反噬不出現，命中與上限也跟對照組一樣
  const v1b = await ev(page, `town(); const h0 = [G.maxHp(), G.hitChance(), TM.modMul('fatMult', { t: S.t })].join(); MG.learn('zhuhuo'); K.emit(); const r = { chip: !!document.querySelector('[data-testid=st-bk]'), same: h0 === [G.maxHp(), G.hitChance(), TM.modMul('fatMult', { t: S.t })].join(), curse: S.curse === undefined };
    const c = fight(['wolf']); quiet(c); S.qi = 30; G.combatAction('do', 'zhuhuo'); r.curse2 = S.curse === undefined; r.desc = /反噬/.test(MG.combatActs().map((a) => a.desc).join()); reset(); return r;`);
  check('[AC-MG-1] 只會祝：放祝不建反噬值、沒有「噬」牌、行動說明不提反噬；學會前後命中、上限、疲累倍率不變', !v1b.chip && v1b.curse && v1b.curse2 && !v1b.desc && v1b.same, v1b);
  await page0.close();

  // ================= 2. 學咒：老沼民（8.4）；lv 是學習門檻 =================
  const v2 = await ev(page, `const r = {}; const B = D.BUILDINGS.fz06_1; r.bld = B && B.name; reset(); S.loc = B.place; S.scene = 'town'; S.townTab = 'fz06_1'; S.silver = 100; window.SHL_BP.go('learn'); /* DEV-UI2-f：學藝子頁 */ 
    r.btnL = !!document.querySelector('[data-testid=mg-learn-liegu]'); const bj = document.querySelector('[data-testid=mg-learn-jieming]'); r.btnJdis = bj && bj.classList.contains('dis'); r.btnJtip = bj && bj.title;
    r.noJ = MG.teach('fz06_1', 'jieming'); r.okL = MG.teach('fz06_1', 'liegu'); r.silver = S.silver; S.prof.zhoufa.lv = 10; r.okJ = MG.teach('fz06_1', 'jieming'); r.silver2 = S.silver; r.spells = S.spells.join();
    r.prof = D.PROFS.find((p) => p.id === 'zhoufa'); const q0 = MG.maxQi(); S.prof.zhoufa.lv = 50; r.qm = MG.maxQi() - q0; S.prof.zhoufa.lv = 10;
    town('hy_apoth'); const RT = window.SHL_ROUTE, rk = RT.rankOf; RT.rankOf = (f) => (f === 'xuanhu' ? 1 : rk(f)); S.silver = 100; S.prof.zhufa.lv = 0; r.zx0 = MG.teach('hy_apoth', 'zhixue'); r.zxWhy = logs(S.log.length - 1); S.prof.zhufa.lv = 10; r.zx1 = MG.teach('hy_apoth', 'zhixue'); RT.rankOf = rk;
    S.prof.zhoufa.lv = 0; S.prof.zhufa.lv = 0; reset(); return r;`);
  check('[8.4] 沼民水寨竹樓：老沼民教裂骨咒 30 兩；借命咒要咒法 10（鈕灰、學不到），到 10 付 40 兩學會', v2.bld === '水寨竹樓' && v2.btnL && v2.btnJdis && /咒法 10/.test(v2.btnJtip) && v2.noJ === false && v2.okL && v2.silver === 70 && v2.okJ && v2.silver2 === 30 && /liegu,jieming/.test(v2.spells), v2);
  check('[6.1] 咒法放熟練度第五頁「術」、主素質靈覺；氣上限讀咒法（咒法 10→50 氣上限 +8）', v2.prof && v2.prof.grp === 'shu' && v2.prof.attr === 'ling' && v2.qm === 8, v2);
  check('[lv] lv 是學習門檻：祝法 0 的社徒學不到止血祝（說明寫「要祝法 10」），祝法 10 學得到', v2.zx0 === false && /要祝法 10/.test(v2.zxWhy) && v2.zx1 === true, v2);
  // 只會一個門檻高的術也放得出來（lv 不擋施放）
  const v2b = await ev(page, `const keep = S.spells.slice(); S.spells = ['jieming']; S.prof.zhoufa.lv = 0; const c = fight(['wolf']); quiet(c); S.qi = 30; const a = G.combatActions().find((x) => x.id === 'jieming'); S.spells = keep; reset(); return { dis: a.disabled, locked: !!a.locked };`);
  check('[lv] 只會借命咒、咒法 0：行動列照樣能放（不會卡死、可以練）', v2b.dis === false && !v2b.locked, v2b);

  // ================= 3. 裂骨咒：立刻的反噬與反噬值（AC-MG-8） =================
  const v3 = await ev(page, `clean(); const c = fight(['golem']); big(c); quiet(c); S.qi = 30; S.fat = 10; const e = c.enemies[0], hp0 = S.hp, T0 = c.atb.T, n0 = S.log.length;
    const act = G.combatActions().find((x) => x.id === 'liegu');
    G.combatAction('do', 'liegu'); const C2 = S.combat;
    return { act: act && [act.kind, act.qi, act.disabled].join(), desc: act.desc, hp: hp0 - S.hp, fat: S.fat, bk: S.curse.bk, qi: S.qi, dmg: 99999 - e.hp, armor: e.armor, dT: Math.round((C2.atb.T - T0) * 100) / 100, round: C2.round, log: logs(n0), xp: S.prof.zhoufa.xp > 0 };`);
  check('[AC-MG-8] 行動列有裂骨咒；施術前說明寫這一下加多少反噬、離發作還差多少', v3.act === 'spell,4,false' && /反噬 \+15（0→15，100 發作）/.test(v3.desc), v3.desc);
  check('[AC-MG-8] 裂骨咒：立刻出手（10 刻）、氣 −4、生命 −3、疲累 +4、反噬值 +15；傷害 7（P=0）不扣護甲；咒法有經驗', v3.dT === 10 && v3.qi === 26 && v3.hp === 3 && v3.fat === 14 && v3.bk === 15 && v3.dmg === 7 && v3.armor > 0 && v3.xp && /反噬：生命 −3、疲累 \+4/.test(v3.log), v3);
  // 三檔與畫面
  const v3b = await ev(page, `reset(); const base = { hit: G.hitChance(), mh: G.maxHp(), fat: TM.modMul('fatMult', { t: S.t }) };
    S.curse.bk = 29; const r0 = { hit: G.hitChance(), mh: G.maxHp() };
    S.curse.bk = 30; town(); K.emit(); const ch = document.querySelector('[data-testid=st-bk]'); const r1 = { hit: G.hitChance(), mh: G.maxHp(), fat: TM.modMul('fatMult', { t: S.t }), chip: ch && ch.textContent, cls: ch && ch.className, tip: ch && ch.title };
    S.curse.bk = 60; K.emit(); const ch2 = document.querySelector('[data-testid=st-bk]'); const r2 = { hit: G.hitChance(), mh: G.maxHp(), cls: ch2 && ch2.className };
    reset(); S.qi = 0; const m = MG.maxQi(); S.curse.bk = 70; MG.sit(); r2.sit = S.qi / m; S.curse.bk = 0; S.qi = 0; MG.sit(); r2.sit0 = S.qi / m;
    return { base, r0, r1, r2 };`);
  const B3 = v3b.base;
  check('[AC-MG-8] 29 以下沒影響；30 出「噬 30」牌（輕）：命中 −5%、疲累累積 ×1.15', v3b.r0.hit === B3.hit && v3b.r0.mh === B3.mh && v3b.r1.chip === '噬30' && /sk-light/.test(v3b.r1.cls) && near(v3b.r1.hit, B3.hit - 0.05, 1e-9) && near(v3b.r1.fat, B3.fat * 1.15, 1e-9) && v3b.r1.mh === B3.mh, v3b);
  check('[AC-MG-8] 60 起「重」：再加生命上限 ×0.85、打坐回氣減半', /sk-severe/.test(v3b.r2.cls) && v3b.r2.mh === Math.round(B3.mh * 0.85) && near(v3b.r2.sit, v3b.r2.sit0 / 2, 0.01), v3b.r2);
  await ev(page, `town(); S.curse.bk = 45; S.qi = 22; S.profTab = 'shu'; K.emit(); return 1;`);
  await shot(page, 'devmagicb-01-right-bk-chip.png');
  // 發作
  const v3c = await ev(page, `clean(); const c = fight(['golem']); big(c); quiet(c); S.qi = 30; S.curse = { bk: 90, lend: null }; const mh = G.maxHp(); S.hp = mh; const n0 = S.log.length;
    G.combatAction('do', 'liegu'); const r = { mh, hp: S.hp, bk: S.curse.bk, sick: SK.has('zhoushang', 'light'), log: logs(n0) };
    // 再發作一次：咒傷轉重；生命只剩 1 也不會被發作扣死
    S.combat.cds.liegu = 0; S.curse.bk = 95; S.hp = 2; G.combatAction('do', 'liegu'); r.hp2 = S.hp; r.sev = SK.has('zhoushang', 'severe'); r.dead = !!S.dead; r.list = SK.list().map((x) => x.id).join(); reset(); return r;`);
  check('[AC-MG-8] 到 100 發作：扣上限 20% 生命（另加裂骨的 −3）、反噬值回 60、得咒傷（輕）', v3c.mh - v3c.hp === 3 + Math.round(v3c.mh * 0.2) && v3c.bk === 60 && v3c.sick && /反噬發作了/.test(v3c.log) && /咒傷/.test(v3c.log), v3c);
  check('[5.6] 已經有咒傷再發作：轉重症；最少留 1 點生命', v3c.sev && v3c.hp2 === 1 && !v3c.dead && v3c.list === 'zhoushang', v3c);
  await ev(page, `town(); K.emit(); return 1;`);
  await shot(page, 'devmagicb-02-right-zhoushang.png');
  const v3d = await ev(page, `town(); K.emit(); const L = window.SHL_SICK_DATA.LIST.zhoushang; return { chip: !!document.querySelector('[data-testid=st-sick-zhoushang]'), cure: L.cure, fx: [L.light.fatMult, L.light.coldAdd, L.severe.maxHp].join(), base: L.base, j: SK.journalHtml().includes('咒傷'), how: SK.howText('curse') };`);
  check('[Q2] 咒傷：右欄病牌；輕症疲累 +25%、寒意 +1／小時，重症生命上限 −20%；對症安神（中）；不擲骰得、不傳染；記事寫「咒的反噬發作」', v3d.chip && v3d.cure.main === 'anshen' && v3d.cure.min === '中' && v3d.fx === '1.25,1,-0.2' && v3d.base === 0 && v3d.j && v3d.how === '咒的反噬發作', v3d);

  // ================= 4. 退反噬、治咒傷（AC-MG-9） =================
  const v4 = await ev(page, `clean(); reset(); const r = {}; S.curse = { bk: 50, lend: null }; K.passTime(2, { fat: 0 }); r.awake = S.curse.bk;
    town('hy_inn'); S.silver = 100; S.curse.bk = 80; const t0 = S.t; G.service('rest'); r.bedH = (S.t - t0) / 60; r.bed = S.curse.bk;
    reset(); S.curse.bk = 80; S.fire = true; S.fireUntil = S.t + 48 * 60; const t1 = S.t; G.campSleep(); if (S.combat) S.combat = null; r.campH = (S.t - t1) / 60; r.camp = S.curse.bk;
    reset(); S.curse.bk = 50; S.qi = 0; SK.give('zhoushang', 'curse'); K.addItem({ k: 'pill_ning', n: 2 }); const i = S.pack.findIndex((x) => x && x.k === 'pill_ning'); const n0 = S.log.length; G.useItem(i);
    r.pill = { bk: S.curse.bk, qi: S.qi, sick: SK.has('zhoushang'), log: logs(n0) };
    S.curse.bk = 50; K.addItem({ k: 'pot_hp', n: 1 }); G.useItem(S.pack.findIndex((x) => x && x.k === 'pot_hp')); r.potHp = S.curse.bk; return r;`);
  check('[AC-MG-9] 醒著每小時 −5（2 小時 50→40）', near(v4.awake, 40), v4);
  check('[AC-MG-9] 睡床：睡著的時間照每小時 −5，另 −30', near(v4.bed, Math.max(0, 80 - 30 - 5 * v4.bedH), 0.05), v4);
  check('[AC-MG-9] 露宿：每小時 −5，另 −15', near(v4.camp, Math.max(0, 80 - 15 - 5 * v4.campH), 0.05), v4);
  check('[AC-MG-9][9.5] 凝神丸：氣 +15、反噬值 −20、治好咒傷（安神中以上）；不安神的藥不退反噬', v4.pill.bk === 30 && v4.pill.qi === 15 && !v4.pill.sick && /反噬值 −20/.test(v4.pill.log) && v4.potHp === 50, v4);

  // ================= 5. 借命咒（AC-MG-10） =================
  const v5 = await ev(page, `clean(); reset(); const mh = G.maxHp(); const c = fight(['golem']); big(c); quiet(c); S.qi = 30; S.hp = 20; S.prof.zhoufa.lv = 10; const P = MG.power('jieming'), T0 = c.atb.T;
    G.combatAction('do', 'jieming'); const r = { P, mh, mh1: G.maxHp(), hp: S.hp, bk: S.curse.bk, dT: Math.round((S.combat.atb.T - T0) * 100) / 100 };
    reset(); K.passTime(7.9, { fat: 0 }); r.mh7 = G.maxHp(); K.passTime(0.2, { fat: 0 }); r.mh8 = G.maxHp(); r.lend = S.curse.lend;
    S.hp = 10; S.qi = 30; const t0 = S.t; MG.fieldCast('jieming'); r.field = { hp: S.hp, min: S.t - t0, mh: G.maxHp() }; S.prof.zhoufa.lv = 0; clean(); reset(); return r;`);
  check('[AC-MG-10] 借命咒：立刻（7 刻）生命 +25＋P、生命上限 −12、反噬值 +20', v5.dT === 7 && v5.hp === 20 + 25 + v5.P && v5.mh1 === v5.mh - 12 && v5.bk === 20, v5);
  check('[AC-MG-10] 8 小時內上限都少 12，時間到恢復', v5.mh7 === v5.mh - 12 && v5.mh8 === v5.mh && v5.lend === null, v5);
  check('[8.1] 借命咒戰外也能放（1 步），反噬照扣', v5.field.min === 5 && v5.field.hp === 10 + 25 + 2 && v5.field.mh === v5.mh - 12, v5.field);

  // ================= 6. 咒法門檻（6.1） =================
  const v6 = await ev(page, `clean(); const r = {}; const c = fight(['golem']); big(c); quiet(c); S.qi = 30;
    S.prof.zhoufa.lv = 15; r.bk15 = MG.bkOf('liegu'); S.prof.zhoufa.lv = 25; const hp0 = S.hp, f0 = S.fat; G.combatAction('do', 'liegu'); r.hp25 = hp0 - S.hp; r.fat25 = S.fat - f0; r.bk25 = S.curse.bk;
    S.prof.zhoufa.lv = 50; r.burst50 = MG.burstAt(); S.curse.bk = 110; r.t50 = MG.tier(); S.prof.zhoufa.lv = 0; r.burst0 = MG.burstAt(); clean(); reset(); return r;`);
  check('[6.1] 咒法 15 反噬值 ×0.8（15→12）；25 立刻的反噬減半（生命 −2、疲累 +2）；50 發作門檻 120', v6.bk15 === 12 && v6.hp25 === 2 && v6.fat25 === 2 && v6.bk25 === 12 && v6.burst50 === 120 && v6.burst0 === 100, v6);

  // ================= 7. 凝神丸的方子、術頁的反噬列、對人（10.5） =================
  const v7 = await ev(page, `clean(); town('hy_apoth'); S.silver = 100; window.SHL_BP.go('learn'); /* DEV-UI2-f：學藝子頁 */ const r = { no: !!document.querySelector('[data-testid=mg-learn-rx]') };
    const RT = window.SHL_ROUTE, rk = RT.rankOf; RT.rankOf = (f) => (f === 'xuanhu' ? 1 : rk(f)); window.SHL_BP.go('learn'); r.yes = !!document.querySelector('[data-testid=mg-learn-rx]');
    r.ok = MG.learnRx('hy_apoth'); r.known = window.SHL_CRAFT.knownList('yao').includes('r_ning'); r.silver = S.silver; window.SHL_BP.go('learn'); r.gone = !document.querySelector('[data-testid=mg-learn-rx]'); RT.rankOf = rk;
    const keep = S.spells; S.spells = []; RT.rankOf = (f) => (f === 'xuanhu' ? 1 : rk(f)); r.noQi = MG.teachBtns('hy_apoth').includes('mg-learn-rx'); RT.rankOf = rk; S.spells = keep;
    const R = window.SHL_CRAFT.recipe('yao', 'r_ning'); r.rec = R && [R.main, R.min, R.subs.join(), R.src.learn].join();
    const CR = window.SHL_CRAFT, inp = [{ k: 'ye_vine', q: 'white', n: 2 }, { k: 'mush_stone', q: 'white', n: 1 }], res = CR.compute('yao', inp, 'honey', 'wen'); r.brew = (CR.matches('yao', res, inp)[0] || {}).id;
    r.kid = MG.canCastOn('liegu', { age: 8 }).ok; r.adult = MG.canCastOn('liegu', { age: 30 }).ok; r.reg = [D.NPC.ACT.spell_curse, D.NPC.ACT.spell_lend].join(); r.bad = window.SHL_NPC.checkActs().length; reset(); return r;`);
  check('[9.5] 凝神丸：懸壺社社徒、會祝或咒才在藥鋪出「學凝神丸」，20 兩學會；不會術的人不出鈕；圖譜不能自己悟出；夜交藤 2、石菇 1、蜜、文火照得出這張圖譜', !v7.no && v7.yes && v7.ok && v7.known && v7.silver === 80 && v7.gone && !v7.noQi && v7.rec === 'anshen,5,bu,false' && v7.brew === 'r_ning', v7);
  check('[10.5] 咒登記 normal：對孩童不能、對成人可以；NEVER_CARE 檢查沒有新問題', v7.reg === 'normal,normal' && !v7.kid && v7.adult && v7.bad === 0, v7);
  await ev(page, `town(); S.profTab = 'shu'; S.curse = { bk: 45, lend: null }; S.qi = 26; K.emit(); return 1;`);
  const v7b = await ev(page, `const b = document.querySelector('[data-testid=mg-bk]'); return { t: b && b.textContent };`);
  check('[4.4] 術頁：多一列「反噬 45/100」', v7b.t === '反噬 45/100', v7b);
  await shot(page, 'devmagicb-03-shu-tab.png');
  await ev(page, `const c = fight(['bandit', 'bandit']); S.qi = 26; S.curse.bk = 45; K.emit(); const el = document.querySelector('[data-testid=act-liegu]'); el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); return 1;`);
  const v7c = await ev(page, `const el = document.querySelector('[data-testid=act-liegu]'); const d = el && el.getAttribute('data-desc'); S.curse.bk = 90; const d2 = MG.combatActs().find((a) => a.id === 'liegu').desc; S.curse.bk = 45; return { d, d2 };`);
  check('[5.6] 戰鬥行動列的說明：反噬 +15（45→60，100 發作）；到 90 時寫「這一下會發作」', /反噬 \+15（45→60，100 發作）/.test(v7c.d || '') && /90→100：這一下會發作/.test(v7c.d2 || ''), v7c);
  await shot(page, 'devmagicb-04-combat-liegu.png');
  await ev(page, `reset(); const B = D.BUILDINGS.fz06_1; S.loc = B.place; S.scene = 'town'; S.townTab = 'fz06_1'; window._sp = S.spells.slice(); S.spells = ['zhuhuo']; K.emit(); return 1;`);
  await shot(page, 'devmagicb-05-fz06-teach.png');
  await ev(page, `S.spells = window._sp; reset(); return 1;`);

  // ================= 8. 存讀檔（AC-MG-25 的 b 部分） =================
  const before = await ev(page, `S.curse = { bk: 37.5, lend: { v: -12, until: S.t + 300 } }; SK.give('zhoushang', 'curse'); S.prof.zhoufa.lv = 12; G.save(); K.commit(); return JSON.stringify([S.curse, S.prof.zhoufa, S.sick.cur.zhoushang, S.spells]);`);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('#col-right');
  const after = await ev(page, `return JSON.stringify([S.curse, S.prof.zhoufa, S.sick.cur.zhoushang, S.spells]);`);
  check('[AC-MG-25] 存讀檔：反噬值、借命的上限、咒法、咒傷、會的咒都在', before === after, { before, after });

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
