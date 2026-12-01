/* 《山海錄》DEV-MAGIC-c 符與製符 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devmagicc.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devmagicc-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-MAGIC.md v0.2 第 14 節屬於 c 的驗收（AC-MG-1 的符部分、7、21、25 的符與符譜）＋ 5.1、6.1 製符、8.1、8.3、8.4、9.1–9.3、10.5、13.2（歸途符＝scroll_back）。
 * 對照組：擋掉 js/craft_fu.js 的同種子新局；不買符、不做符的角色戰鬥、亂數、右欄都要一樣。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devmagicc-1130');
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
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('#tip, #shoptip, svg, [style*="display:none"]')) continue;
      if (document.querySelector('.overlay') && !el.closest('.overlay')) continue; // 開著浮層時只看浮層裡面
      const clip = el.closest('.jbody, .tdet'), cR = clip && clip.getBoundingClientRect(); // 捲動區、省略號裡被裁掉的字不算
      const rg = document.createRange(); rg.selectNodeContents(n);
      const col = el.closest('.col'), colR = col ? col.getBoundingClientRect() : null;
      Array.from(rg.getClientRects()).filter((x) => x.width > 0.5 && x.height > 0.5 && !(cR && !inside(x, cR))).forEach((x) => { if (colR && !inside(x, colR)) out.escapes.push(n.nodeValue.trim().slice(0, 16)); texts.push({ el, t: n.nodeValue.trim().slice(0, 14), r: x }); });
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

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, MG = window.SHL_MAGIC, CR = window.SHL_CRAFT, DU = window.SHL_DUN, TM = G.Time; let S = G.state;'
  + 'const reset = () => { S.combat = null; S.event = null; S.overlay = null; S.dead = null; S.loot = null; S.hp = G.maxHp(); S.food = 90; S.fat = 0; S.cold = 0; S.loc = "qingwu"; S.scene = "wild"; S.townTab = null; };'
  + 'const fight = (ids, o) => { reset(); G._debug.startCombat(ids, { type: "wild", node: "qingwu" }, o); return S.combat; };'
  + 'const big = (c) => c.enemies.forEach((e) => { e.hp = e.max = 99999; });'
  + 'const quiet = (c) => c.enemies.forEach((e) => { e.b = -9999; });'
  + 'const logs = (n0) => S.log.slice(n0).map((x) => x.text).join(" / ");'
  + 'const empty = () => { S.pack = S.pack.map(() => null); };'
  + 'const town = (b) => { reset(); S.loc = "huiyao"; S.scene = "town"; S.townTab = b || null; S.t = Math.floor(S.t / 1440) * 1440 + 12 * 60; };'
  + 'const act = (k) => G.combatActions().find((a) => a.kind === "item" && a.item === k);'
  + 'const mats = () => { K.addItem({ k: "huangzhi", n: 10 }); K.addItem({ k: "zhusha", n: 10 }); K.addItem({ k: "ye_vine", n: 6 }); K.addItem({ k: "snake_skin", n: 4 }); K.addItem({ k: "bone_dust", n: 4 }); K.addItem({ k: "ink", n: 6 }); };';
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
  await page0.route('**/js/craft_fu.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await page0.goto(URL); await page0.waitForSelector('[data-testid=town]'); await ev(page0, init);

  // ================= 1. 不買符、不做符：一切照舊（AC-MG-1） =================
  const look = 'K.emit(); const r = { right: document.getElementById("col-right").innerHTML, mh: G.maxHp(), hit: G.hitChance(), rng0: S.rng };'
    + 'const c = fight(["bandit", "bandit"]); r.acts = G.combatActions().map((a) => a.id).join(); let n = 0; while (S.combat && !S.dead && n++ < 60) G.combatAction(S.combat.enemies.some((e) => e.hp > 0 && e.intent && e.intent.k === "heavy") ? "defend" : "attack");'
    + 'r.after = [S.hp, S.fat, S.rng, S.t].join(); if (S.scene === "loot") G.lootDone(); K.passTime(30, { fat: 0 }); r.day = [S.rng, S.t, Object.keys(S.shops).filter((b) => b !== "hy_shrine").map((b) => S.shops[b].length).join("")].join();'
    + 'reset(); K.emit(); r.right2 = document.getElementById("col-right").innerHTML; r.char = (G.setOverlay("char"), document.querySelector(".overlay").innerHTML.replace(/<div class="cgrp"><h4>百工[\\s\\S]*?<\\/div><\\/div><div class="cgrp">/, "")); G.setOverlay("char");'
    + 'r.tabs = (G.setOverlay("journal"), Array.from(document.querySelectorAll(".jtabs button")).map((b) => b.dataset.testid).join()); G.setOverlay("journal"); return r;';
  const v1 = await ev(page, look), v0 = await ev(page0, look);
  check('[AC-MG-1] 不帶符：同一場劫匪 ×2 打完，生命、疲累、亂數、時間逐一相同；行動列一樣', v1.after === v0.after && v1.acts === v0.acts && v1.mh === v0.mh && v1.hit === v0.hit, { a: v1.after, b: v0.after });
  check('[AC-MG-1] 過一天換貨：亂數、時間、其他店的貨架列數相同（窯神廟多一個貨架，不擲骰）', v1.day === v0.day, { a: v1.day, b: v0.day });
  check('[AC-MG-1] 右欄逐字相同；人物頁除了百工多一列「製符」以外相同（沒有符譜一欄）；記事分頁列不多「符譜」', v1.right === v0.right && v1.right2 === v0.right2 && v1.char === v0.char && v1.tabs === v0.tabs && !/fu-dex/.test(v1.char), { tabs: v1.tabs });
  await page0.close();

  // ================= 2. 窯神廟（8.3、8.4、10.4）：賣符與料、教兩張符譜、符案 =================
  const v2 = await ev(page, `town('hy_shrine'); empty(); S.silver = 200; K.emit(); const r = {};
    r.rows = G.shopRows().map((x) => x.it.k + ':' + x.price + ':' + x.stock).join(); r.buys = !!D.BUILDINGS.hy_shrine.buys;
    window.SHL_BP.go('shop'); r.shopEl = !!document.querySelector('[data-testid=shrine-shop]'); window.SHL_BP.go(null); r.btn = !!document.querySelector('[data-testid=btn-open-fu]'); // DEV-UI2-f：貨架在買賣子頁、符案在首頁卡
    const i = G.shopRows().findIndex((x) => x.it.k === 'fu_dingpo'); G.selectShop(i); G.buy(); r.paid = 200 - S.silver; r.have = K.countItem('fu_dingpo');
    const slot = S.pack.findIndex((x) => x && x.k === 'fu_dingpo'); r.sellHere = G.sellPrice(S.pack[slot]);
    S.townTab = 'hy_market'; r.sellStar = G.sellPrice(S.pack[slot]); S.townTab = 'hy_shrine';
    const kou = S.attr.kou; S.attr.kou = 50; r.buyMax = G.buyPrice(G.shopRows()[i]); S.townTab = 'hy_market'; r.sellMax = G.sellPrice(S.pack[slot]); S.attr.kou = kou; S.townTab = 'hy_shrine';
    r.other = Object.keys(D.BUILDINGS).filter((b) => D.BUILDINGS[b].type === 'shrine' && b !== 'hy_shrine' && (S.shops[b] || []).length).length;
    G.openCraft('fu'); r.ov = S.overlay; const f = CR.info('fu'); r.st = [f.station.name, f.station.sname, f.station.slots, f.station.fee].join();
    r.teach = CR.teachable('fu').map((x) => x.id + ':' + x.src.teach.cost).join(); K.emit(); r.learnEl = !!document.querySelector('[data-testid=flearn-r_dingpo]');
    return r;`);
  check('[8.3] 窯神廟（啞伯）的貨架：定魄符、護身符各 12 兩每日 2 張；黃紙 1、墨 1、朱砂 6、符筆匣 25；不收東西', v2.rows === 'fu_dingpo:12:2,fu_hushen:12:2,huangzhi:1:10,ink:1:10,zhusha:6:4,fubi:25:1' && !v2.buys && v2.shopEl && v2.other === 0, v2);
  check('[8.3] 買定魄符 12 兩；天星分號收 6；議價上限 1.40 時買 9、收 8（買來轉賣不賺）', v2.paid === 12 && v2.have === 1 && v2.sellStar === 6 && v2.buyMax === 9 && v2.sellMax <= v2.buyMax, v2);
  check('[9.2] 符案：窯神廟・符案 4 格、借用 2 兩；「製符」鈕；啞伯教定魄、護身符譜各 15 兩（面板裡點一下學）', v2.btn && v2.ov === 'fu' && v2.st === '窯神廟,符案,4,2' && v2.teach === 'r_dingpo:15,r_hushen:15' && v2.learnEl, v2);
  await ev(page, `mats(); K.emit(); return 1;`);
  await shot(page, 'devmagicc-01-fuan.png');

  // ================= 3. 製符（AC-MG-21、6.1、9.2） =================
  const v3 = await ev(page, `const r = {}; S.silver = 200; S.prof.zhifu.lv = 0; S.prof.zhifu.xp = 0;
    r.learn = CR.learnAt('fu', 'r_dingpo'); r.silver = S.silver;
    const t0 = S.t; CR.fill('fu', 'r_dingpo'); const f = CR.info('fu'); r.mode = [f.mode, f.recipe && f.recipe.id, f.lead].join(); const s0 = S.silver;
    const out = CR.brew('fu'); r.dt = S.t - t0; r.fee = s0 - S.silver; r.out = out && [out.k, out.n, out.m.tier, out.m.use.by === K.fullName(), out.m.use.spell].join(); r.xp = S.prof.zhifu.xp > 0;
    r.made = S.pack.filter((x) => x && x.k === 'fu_dingpo' && x.m).length; r.log = logs(S.log.length - 3);
    const it = S.pack.find((x) => x && x.k === 'fu_dingpo' && x.m); r.name = K.itemName(it);
    // 自由畫：沒學過護身符譜，料對了就悟出
    r.know0 = CR.knownList('fu').includes('r_hushen'); CR.clear('fu'); CR.add('fu', 'huangzhi', 1); CR.add('fu', 'snake_skin', 2); CR.add('fu', 'zhusha', 1); const o2 = CR.brew('fu') || {}; r.wuLog = logs(S.log.length - 3); r.wu = CR.knownList('fu').includes('r_hushen') && o2.k === 'fu_hushen' && o2.n === 2;
    // 對不上符譜：廢符
    CR.clear('fu'); CR.add('fu', 'huangzhi', 2); const o3 = CR.brew('fu') || {}; r.fei = o3.k;
    // 製符 25：一爐多 1 張；50：強度 +1 檔
    S.prof.zhifu.lv = 25; CR.fill('fu', 'r_dingpo'); const o4 = CR.brew('fu'); r.p25 = [o4.n, o4.m.tier].join();
    S.prof.zhifu.lv = 50; CR.fill('fu', 'r_hushen'); const o5 = CR.brew('fu'); r.p50 = [o5.n, o5.m.tier].join(); S.prof.zhifu.lv = 0;
    r.prof = D.PROFS.find((p) => p.id === 'zhifu'); r.tabs = (G.setOverlay('journal'), Array.from(document.querySelectorAll('.jtabs button')).map((b) => b.dataset.testid).join()); G.setOverlay('journal');
    return r;`);
  check('[AC-MG-21] 照符譜畫定魄符：15 兩學圖譜；自動填料、墨；半小時、借符案 2 兩；一爐 2 張「中」，符上寫作者名；給製符熟練', v3.learn && v3.silver === 185 && v3.mode === 'brew,r_dingpo,mo' && v3.dt === 30 && v3.fee === 2 && v3.out === 'fu_dingpo,2,中,true,dingpo' && v3.xp && /沈|畫/.test(v3.log), v3);
  check('[AC-MG-21] 自由畫：料對上沒學過的護身符譜＝悟出、畫成 2 張；對不上任何符譜＝廢符', !v3.know0 && v3.wu && v3.fei === 'fu_fei', v3);
  check('[6.1] 製符 25 一爐多 1 張（3 張）；製符 50 強度再 +1 檔（中→強）', v3.p25 === '3,中' && v3.p50 === '3,強', v3);
  check('[6.1 Q3 甲] 製符放「百工」（grp gong）、主素質悟性；記事分頁列沒有多一個「符譜」', v3.prof && v3.prof.grp === 'gong' && v3.prof.attr === 'wu' && !/jtab-dex_fu/.test(v3.tabs), v3.prof);

  // ================= 4. 用符（AC-MG-7）：不會術的人在戰鬥中用，瞬發、W 70、不耗氣、不給熟練 =================
  const v4 = await ev(page, `const r = {}; r.spells = (S.spells || []).length; r.qiOn = MG.qiOn(); empty(); K.addItem({ k: 'fu_dingpo', n: 2 }); K.addItem({ k: 'fu_hushen', n: 1 });
    const c = fight(['bandit', 'bandit']); big(c); quiet(c); const e = c.enemies[c.target]; e.intent = { k: 'charge', range: [10, 12] }; e.charged = true;
    const a = act('fu_dingpo'); r.act = a && [a.disabled, /失衡/.test(a.desc)].join(); const xp0 = JSON.stringify(S.prof), b0 = c.atb.you.b, T0 = c.atb.T, fat0 = S.fat;
    G.combatAction('do', a.id); r.stag = [e.charged, e.intent.k !== 'charge', e.b < 0].join(); r.dT = Math.round((c.atb.T - T0) * window.SHL_ATB.vOf(G.playerSpeed())); r.fat = S.fat - fat0; r.xp = JSON.stringify(S.prof) === xp0; r.left = K.countItem('fu_dingpo');
    const h = act('fu_hushen'); G.combatAction('do', h.id); r.shield = JSON.stringify(S.combat.shield);
    const e2 = c.enemies[0]; e2.b = 100; e2.intent = { k: 'atk', range: [10, 10] }; const hp0 = S.hp; S.combat.shield.v = 16; window.SHL_ATB.advance(c.atb, { units: () => [{ who: 0, o: e2, v: 1 }], beat: () => false, act: () => true }); r.qi = S.qi === undefined;
    r.log = logs(S.log.length - 4); reset(); return r;`);
  check('[AC-MG-7] 沒學任何術的人：行動列有定魄符；用了不扣氣、不給熟練、不加疲累，佔條 70', v4.spells === 0 && !v4.qiOn && v4.act === 'false,true' && v4.dT === 70 && v4.fat === 0 && v4.xp && v4.left === 1 && v4.qi, v4);
  check('[AC-MG-7] 定魄符：敵人失衡（條往後）、蓄力被清掉、意圖重抽', v4.stag === 'false,true,true', v4);
  check('[8.1] 護身符：擋 16 點（中），3 息', /"v":16/.test(v4.shield) && /擋 16 點，3 息/.test(v4.log), v4);
  const v4b = await ev(page, `const r = { res: 0, hit: 0 }; for (let i = 0; i < 40; i++) { empty(); K.addItem({ k: 'fu_dingpo', n: 1 }); const c = fight(['corpse_king']); big(c); quiet(c); const e = c.enemies[0]; e.stag = 0; G.combatAction('do', act('fu_dingpo').id); if (/穩住/.test(logs(S.log.length - 2))) r.res++; else r.hit++; }
    // 自己畫的「強」護身符擋 24、「弱」擋 10
    empty(); K.addItem({ k: 'fu_hushen', n: 1, m: { sk: 'fu', name: '護身符', named: true, grade: 'white', form: 'fu', mode: 'fu', main: 'hu', tier: '強', use: { spell: 'hushen', tier: '強', by: '某' }, hit: {}, aff: [], val: 0, ic: 'st_guard', g: '護', id: 'x強' } });
    let c = fight(['wolf']); quiet(c); G.combatAction('do', act('fu_hushen').id); r.strong = S.combat.shield.v; reset();
    // 戰外點符：只說要在戰鬥中用；製符 10 起、不會這張符譜＝臨摹
    empty(); K.addItem({ k: 'fu_dingpo', n: 1 }); const i = S.pack.findIndex((x) => x && x.k === 'fu_dingpo'); const kl = CR.knownList('fu'); const keep = kl.slice(); kl.length = 0; S.prof.zhifu.lv = 0;
    const t0 = S.t; G.useItem(i); r.out0 = [K.countItem('fu_dingpo'), S.t - t0, kl.length].join(); r.why0 = logs(S.log.length - 1);
    S.prof.zhifu.lv = 10; G.useItem(i); r.copy = [K.countItem('fu_dingpo'), S.t - t0, kl.join()].join(); r.why1 = logs(S.log.length - 1);
    kl.length = 0; keep.forEach((x) => kl.push(x)); S.prof.zhifu.lv = 0; reset(); return r;`);
  check('[8.1] 定魄符對首領：五成穩住（40 次裡兩種都有）', v4b.res > 5 && v4b.hit > 5, v4b);
  check('[9.2] 自己畫的強度照符上寫的：「強」護身符擋 24', v4b.strong === 24, v4b);
  check('[6.1] 戰外點符：製符 0 說「要在戰鬥中用、製符 10 起才能臨摹」不消耗；製符 10 臨摹學會符譜（符不消耗、半小時）', v4b.out0 === '1,0,0' && /製符 10/.test(v4b.why0) && v4b.copy === '1,30,r_dingpo' && /臨摹/.test(v4b.why1), v4b);
  await ev(page, `empty(); K.addItem({ k: 'fu_dingpo', n: 2 }); K.addItem({ k: 'fu_hushen', n: 1 }); K.addItem({ k: 'pot_hp', n: 1 }); const c = fight(['bandit', 'bandit']); quiet(c); K.emit(); return 1;`);
  await shot(page, 'devmagicc-02-combat.png');
  await ev(page, `reset(); return 1;`);

  // ================= 5. 符筆匣（9.2）：野外 3 格；不帶就沒有「製符」 =================
  const v5 = await ev(page, `reset(); empty(); K.emit(); const r = { no: !!document.querySelector('[data-testid=btn-open-fu]') }; K.addItem({ k: 'fubi', n: 1 }); mats(); K.emit(); r.yes = !!document.querySelector('[data-testid=btn-open-fu]');
    const st = CR.station('fu'); r.st = [st.sname, st.slots, st.fee || 0].join(); CR.fill('fu', 'r_dingpo'); const o = CR.brew('fu'); r.brew = o && o.k + ':' + o.n;
    r.gt = CR.lack('fu', CR.recipe('fu', 'r_guitu')).length === 0; return r;`);
  check('[9.2] 符筆匣：野外有「製符」（3 格、不收錢），照符譜畫得出定魄符；沒帶就沒有這顆鈕', !v5.no && v5.yes && v5.st === '符筆匣,3,0' && v5.brew === 'fu_dingpo:2', v5);
  await ev(page, `G.openCraft('fu'); K.emit(); return 1;`);
  await shot(page, 'devmagicc-03-fubi-wild.png');
  await ev(page, `G.setOverlay('fu'); reset(); return 1;`);

  // ================= 6. 歸途符＝scroll_back（13.2、Q7 甲）：改名、義莊教符譜、畫出來就是同一個物品 =================
  const v6 = await ev(page, `const r = {}; r.name = D.ITEMS.scroll_back.name; r.btn = D.DUN_STR.btn.scroll; r.noNew = !Object.keys(D.ITEMS).some((k) => k !== 'scroll_back' && D.ITEMS[k].name === '歸途符');
    r.rows = ['hy_market', 'sg_tent'].map((b) => (S.shops[b] || []).filter((x) => x.it.k === 'scroll_back').map((x) => x.price).join()).join('/');
    reset(); empty(); const C = D.GRAVE; S.loc = C.NODE; S.scene = 'wild'; S.t = Math.floor(S.t / 1440) * 1440 + 10 * 60; S.silver = 100; K.emit();
    const kl = CR.knownList('fu'); r.k0 = kl.includes('r_guitu'); r.yzBtn = !!document.querySelector('[data-testid=mg-fu-r_guitu]');
    r.learn = MG.learnFu('yizhuang', 'r_guitu'); r.silver = S.silver; r.k1 = kl.includes('r_guitu'); S.t += 12 * 60; r.night = MG.teachBtns ? !!MG.wildHtml().includes('mg-fu-') : null;
    town('hy_shrine'); mats(); CR.fill('fu', 'r_guitu'); const o = CR.brew('fu'); r.out = o && [o.k, o.n, o.m.name].join(); r.cnt = K.countItem('scroll_back');
    CR.fill('fu', 'r_dingpo'); CR.brew('fu'); const it = S.pack.find((x) => x && x.k === 'scroll_back'); r.iname = K.itemName(it); S.townTab = 'hy_market'; r.sell = G.sellPrice(it);
    // 擋套利：議價上限 1.40、製符 25（一爐 2 張）時，自己畫的歸途符一張只收 16；自己畫的定魄符照用料封頂
    const kou = S.attr.kou; S.attr.kou = 50; S.prof.zhifu.lv = 25; r.sell25 = G.sellPrice(it); r.raw25 = Math.floor(30 * G._k.priceBonus());
    const dp = S.pack.find((x) => x && x.k === 'fu_dingpo' && x.m); r.dp25 = dp ? G.sellPrice(dp) : null; S.prof.zhifu.lv = 0; r.dp0 = dp ? G.sellPrice(dp) : null;
    const bought = { k: 'fu_dingpo', n: 1 }; r.dpBought = G.sellPrice(bought); S.attr.kou = kou; S.townTab = 'hy_shrine';
    return r;`);
  check('[13.2 Q7 甲] 歸途符就是 scroll_back：畫面名「歸途符」、地城按鈕「讀歸途符」；不另做物品；天星分號、撿骨師照舊 60 兩', v6.name === '歸途符' && /歸途符/.test(v6.btn) && v6.noNew && v6.rows === '60/60', v6);
  check('[8.4] 義莊窯邊廬（白天）教歸途符譜 40 兩；學過不再出鈕', !v6.k0 && v6.yzBtn && v6.learn && v6.silver === 60 && v6.k1 && v6.night === false, v6);
  check('[9.2] 在符案照符譜畫出歸途符：就是 scroll_back（1 張、帶作者名），天星分號收 30（材料約 41 兩，不是刷錢的路）', v6.out === 'scroll_back,1,歸途符' && v6.cnt === 1 && /歸途符/.test(v6.iname) && v6.sell === 30, v6);
  check('[套利] 自己畫的符照用料封頂（用料 × 0.8 ÷ 一爐張數）：議價 1.40＋製符 25 時歸途符收 16（不封頂是 42）、定魄符收 4；製符 0 時定魄符收 7；買來的定魄符照收 8', v6.sell25 === 16 && v6.raw25 === 42 && v6.dp25 === 4 && v6.dp0 === 7 && v6.dpBought === 8, v6);
  // 地城：畫出來的那張照樣能讀（countItem／removeItem 認 scroll_back）
  const v6b = await ev(page, `const r = {}; S.combat = null; S.overlay = null; S.dun = {}; S.t = 50 * 1440 + 8 * 60; S.townTab = null; K.enterNode('guyao'); K.commit(); DU.start(); const R = S.dun.guyao, f = R.floors[R.at.f];
    f.mons = []; f.traps = []; K.emit(); r.btn = (document.querySelector('[data-testid=dun-scroll]') || {}).textContent || '';
    const t0 = S.t; DU.scroll(); r.out = R.at === null; r.dt = S.t - t0; r.left = K.countItem('scroll_back'); r.log = logs(S.log.length - 2); return r;`);
  check('[13.2] 地城：讀自己畫的歸途符 2 步回到外頭、扣掉那一張；日誌寫「符」', /歸途符/.test(v6b.btn) && v6b.out && v6b.dt === 10 && v6b.left === 0 && /符上的字/.test(v6b.log), v6b);

  // ================= 7. 符譜（記事「圖譜」）、canTarget、存讀檔 =================
  const v7 = await ev(page, `reset(); K.emit(); G.setJournalTab('dex_fu'); G.setOverlay('journal'); const el = document.querySelector('[data-testid=fu-dex]'); const r = { dex: !!el, recs: ['r_dingpo', 'r_hushen', 'r_guitu'].map((id) => { const x = document.querySelector('[data-testid=fu-rec-' + id + ']'); return x && x.classList.contains('got'); }).join() };
    r.reg = [D.NPC.ACT.fu_dingpo, D.NPC.ACT.fu_hushen, D.NPC.ACT.fu_guitu].join(); r.bad = window.SHL_NPC.checkActs().length; r.ok = window.SHL_NPC.canTarget('fu_dingpo', { age: 30 }).ok; r.kid = window.SHL_NPC.canTarget('fu_dingpo', { age: 8 }).ok;
    r.act = Object.keys(D.ATB.ACT).filter((k) => ['dingpo', 'hushen', 'guitu'].includes(k)).length; return r;`);
  check('[Q3、13.2] 符譜在記事「圖譜」頁（DEV-GUIDE-a 從人物頁搬過去）：三張都會了，打勾', v7.dex && v7.recs === 'true,true,true', v7);
  await page.evaluate(() => { const b = document.querySelector('.overlay .jbody'), h = document.querySelector('[data-testid=fu-dex]'); if (b && h) b.scrollTop = h.offsetTop - b.offsetTop - 8; });
  await shot(page, 'devmagicc-04-char-fudex.png');
  await ev(page, `G.setOverlay('journal'); return 1;`);
  check('[10.5] 符的動作類別登記 normal（對孩童不行、對成人可以）；NEVER_CARE 沒有新問題；符不併進行動條（走道具 70）', v7.reg === 'normal,normal,normal' && v7.bad === 0 && v7.ok && !v7.kid && v7.act === 0, v7);
  await ev(page, `town('hy_shrine'); K.emit(); return 1;`);
  await shot(page, 'devmagicc-05-shrine-shop.png');
  const before = await ev(page, `empty(); K.addItem({ k: 'fu_dingpo', n: 1 }); S.prof.zhifu.lv = 12; town('hy_shrine'); mats(); CR.fill('fu', 'r_dingpo'); CR.brew('fu'); G.save(); K.commit(); return JSON.stringify([S.pack.filter((x) => x && /^fu_/.test(x.k)), S.prof.zhifu, CR.knownList('fu')]);`);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('#col-right');
  const after = await ev(page, `return JSON.stringify([S.pack.filter((x) => x && /^fu_/.test(x.k)), S.prof.zhifu, window.SHL_CRAFT.knownList('fu')]);`);
  check('[AC-MG-25] 存讀檔：買的符、自己畫的符（作者、強度）、製符熟練、會的符譜都在', before === after && /"by"/.test(after), { before: before.slice(0, 160), after: after.slice(0, 160) });

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
