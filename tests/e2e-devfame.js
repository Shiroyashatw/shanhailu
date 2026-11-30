/* 《山海錄》DEV-FAME-a 名聲核心 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devfame.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devfame-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-FAME.md 第 11 節驗收 1–9（名聲核心）、第 5 節 a 段的效果（被認出、賞金獵人、行醫病患、名人傳聞）、3.4 的顯示。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devfame-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
// 版面稽核（同 tests/e2e-devfavor.js：可見文字不重疊、不出欄）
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

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, FM = window.SHL_FAME, L = window.SHL_LAW, C = D.FAME, TM = G.Time; let S = G.state;'
  + 'const wd = () => TM.wdayOf(S.t);'
  + 'const T = (d, h) => { S.t = d * 1440 + h * 60; };'
  + 'const reset = () => { S.combat = null; S.event = null; S.overlay = null; S.loot = null; S.case = null; S.hp = G.maxHp(); S.food = 90; S.fat = 0;'
  + '  S.wanted = {}; S.karma.k = 0; S.karma.tier = "normal"; S.karma.goodToday = 0; S.karma.heavyCount = 0; S.silver = 300; S.law.kills = []; S.law.massacreAt = {}; delete S.fame; T(20, 10); };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; K.enterNode(loc); };'
  + 'const setW = (v, peak) => { const f = FM.F(); f.r = { hy: { wu: v } }; f.peak.wu = peak || v; f.last = { hy: { wu: wd() } }; };'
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
  await page.evaluate(() => { const G = window.SHL, S = G.state; if (S.scene === 'naming' || S.scene === 'origin') G.confirmName && G.confirmName(); });

  // ================= 1. 起手 =================
  const a1 = await ev(page, `const r = { nofame: !S.fame, v: C.LINES.map((l) => FM.get(l)), tag: FM.tag(), el: !!document.querySelector('[data-testid=fame-tag]'), call: FM.call(), rep: FM.repute().id,
    det: FM.detectMult(), hun: FM.hunterMult(), pat: FM.effect('patients', 'yi') };
    G.setOverlay('journal'); G.setJournalTab('favor'); K.emit(); r.page = document.querySelector('[data-testid=fame-repute]') && document.querySelectorAll('[data-testid=fame-log]').length === 0; r.still = !S.fame; return r;`);
  check('[1] 新局三條都是 0、沒有 S.fame、身分欄不顯示名聲、稱呼與風評空白', a1.nofame && a1.v.every((x) => x === 0) && a1.tag === '' && !a1.el && a1.call === null && a1.rep === null, a1);
  check('[1] 無名時倍率都是 1、病患加 0；打開「名聲」頁也不建 S.fame', a1.det === 1 && a1.hun === 1 && a1.pat === 0 && a1.page && a1.still, a1);
  await shot(page, 'devfame-01-journal-start.png');

  // ================= 2. 三次剿匪 =================
  const a2 = await ev(page, `G.setOverlay(null); reset(); at('huiyao'); for (let i = 0; i < 3; i++) { T(20 + i, 10); L.act('clear_camp', { seen: true }); }
    G.setOverlay('journal'); G.setJournalTab('favor'); K.emit();
    return { wu: FM.get('wu'), log: S.fame.log.length, rows: document.querySelectorAll('[data-testid=fame-log]').length, txt: document.querySelector('[data-testid=fame-log]').textContent, tier: document.querySelector('[data-testid=fame-tier-wu]').textContent };`);
  check('[2] 三次剿匪：武名 6；「名聲」頁看得到 3 筆變動', a2.wu === 6 && a2.log === 3 && a2.rows === 3 && a2.txt.indexOf('剿匪') >= 0 && a2.txt.indexOf('+2') >= 0, a2);

  // ================= 3. 小事的天花板 =================
  const a3 = await ev(page, `G.setOverlay(null); reset(); at('huiyao'); setW(100); L.act('clear_camp', { seen: true }); const r = { at100: FM.get('wu') };
    setW(250); T(21, 10); L.act('clear_camp', { seen: true }); r.at250 = FM.get('wu');
    r.big = FM.add('wu', 15, { src: 'test', big: true }); r.after = FM.get('wu');
    setW(79); T(22, 10); L.act('clear_camp', { seen: true }); r.at79 = FM.get('wu'); return r;`);
  check('[3] 天花板：武名 100 剿匪只加 0.5；250 不加；大事 +15 照加；79 跨段 +1.25', a3.at100 === 100.5 && a3.at250 === 250 && a3.big === 15 && a3.after === 265 && a3.at79 === 80.25, a3);
  const a3b = await ev(page, `reset(); at('huiyao'); const f = FM.F(); const out = []; for (let i = 0; i < 8; i++) out.push(FM.addSrc('heal')); return { yi: FM.get('yi'), out };`);
  check('[3] 醫名小事每日最多 +1', a3b.yi === 1, a3b);

  // ================= 4. 地區 =================
  const a4 = await ev(page, `reset(); at('huiyao'); setW(120); const zz = Object.keys(D.NODES).find((id) => D.regionOf(id) === 'zz' && D.NODES[id].kind === 'town') || Object.keys(D.NODES).find((id) => D.regionOf(id) === 'zz');
    const r = { zz, hy: FM.get('wu'), atZ: FM.get('wu', { at: zz }), mtn: D.REGIONS.zz.mtn === D.REGIONS.hy.mtn };
    S.loc = zz; r.here = FM.get('wu'); S.loc = 'huiyao';
    FM.add('wu', 10, { region: 'all', big: true }); r.hy2 = FM.get('wu'); r.z2 = FM.get('wu', { at: zz });
    D.REGIONS.__far = { name: '假南山', mtn: '南山' }; r.far = FM.get('wu', { reg: '__far' }); delete D.REGIONS.__far; return r;`);
  check('[4] 地區：灰窯原 120；同山的鎮西區 60；all +10 後兩處都多 10；別山 ×0.25', a4.hy === 120 && a4.atZ === 60 && a4.here === 60 && a4.mtn && a4.hy2 === 130 && a4.z2 === 70 && a4.far === 40, a4);

  // ================= 5. 淡 =================
  const a5 = await ev(page, `reset(); at('huiyao'); setW(100); const d0 = wd(); const r = {};
    FM.daily(d0 + 30); r.d30 = FM.get('wu'); FM.daily(d0 + 40); r.d40 = FM.get('wu'); FM.daily(d0 + 45); r.d45 = FM.get('wu'); FM.daily(d0 + 50); r.d50 = FM.get('wu');
    setW(100, 200); FM.F().last.hy.wu = d0; FM.daily(d0 + 40); r.floor = FM.get('wu');
    setW(101, 200); FM.F().last.hy.wu = d0; FM.daily(d0 + 40); r.floor2 = FM.get('wu');
    reset(); setW(100); T(20 + 40, 4); G._debug.passTime(2); r.dawn = FM.get('wu'); return r;`);
  check('[5] 淡：30 日不進帳 → 第 40 日 98、第 50 日 96.04；不低於最高值的一半', a5.d30 === 100 && a5.d40 === 98 && a5.d45 === 98 && a5.d50 === 96.04 && a5.floor === 100 && a5.floor2 === 100, a5);
  check('[5] 每日 05:00 自己結（時間走過清晨）', a5.dawn === 98, a5);

  // ================= 6. 壞事不加名聲、風評 =================
  const a6 = await ev(page, `reset(); at('huiyao'); setW(100); const snap = JSON.stringify(S.fame);
    L.act('kill_innocent', { seen: true, victim: ['innocent'] }); L.act('rob', { seen: true }); L.act('steal', { seen: true });
    const r = { same: JSON.stringify(S.fame) === snap, karma: S.karma.tier, w: (S.wanted.wang || {}).w };
    S.wanted = {}; S.karma.k = 0; S.karma.tier = 'normal'; r.normal = FM.repute(); r.callN = FM.call();
    S.karma.tier = 'bad'; r.bad = FM.repute(); S.karma.tier = 'xiong'; r.xiong = FM.repute(); S.karma.tier = 'good'; r.good = FM.repute(); r.callG = FM.call();
    S.karma.tier = 'normal'; delete S.fame; L.wantedOf('wang').tier = 3; r.bounty = FM.repute(); r.callB = FM.call();
    r.noField = !/repute/.test(JSON.stringify(S.fame || {})) && S.fame === undefined;
    return r;`);
  check('[6] 被看見的殺良、劫道、扒竊只動善惡與通緝，三條名聲不變', a6.same && a6.karma !== 'normal', a6);
  check('[6] 風評：常人空白；惡名「名聲不好」；兇名「人人怕他」；義名良善「有口碑」；武名 0 通緝第 3 檔「榜上有名」；不存檔',
    a6.normal.id === null && a6.bad.name === '名聲不好' && a6.xiong.name === '人人怕他' && a6.good.name === '有口碑' && /俠士/.test(a6.callG) && a6.bounty.name === '榜上有名' && a6.callB === '懸賞令上那個人' && a6.noField, a6);
  const a6b = await ev(page, `reset(); at('huiyao'); const w = L.wantedOf('wang'); w.w = 40; w.tier = 3; const p0 = L.hunterP(w.w, false);
    setW(100); const p1 = L.hunterP(w.w, false); S.wanted = {}; const m0 = FM.hunterMult(); return { p0, p1, ratio: Math.round(p1 / p0 * 1000) / 1000, m0 };`);
  check('[6] 賞金獵人：沒有通緝 ×1；有通緝、聲名一方知名 ×1.2', a6b.m0 === 1 && a6b.ratio === 1.2, a6b);

  // ================= 7. 被認出 =================
  const a7 = await ev(page, `reset(); at('huiyao'); T(20, 12); const p0 = L.pDetect({ loc: 'huiyao' }); setW(100); const p1 = L.pDetect({ loc: 'huiyao' });
    const w = L.wantedOf('wang'); w.w = 5; w.tier = 1; const p2 = L.pDetect({ loc: 'huiyao' }); delete S.fame; const p3 = L.pDetect({ loc: 'huiyao' });
    return { p0, p1, p2, p3, ratio: Math.round(p2 / p3 * 10000) / 10000 };`);
  check('[7] 被認出：有通緝、一方知名時 pDetect ×1.07；沒有通緝時不變', a7.p0 === a7.p1 && a7.ratio === 1.07, a7);

  // ================= 8. 跨檔、名號 =================
  const a8 = await ev(page, `reset(); at('huiyao'); setW(19); const evs = []; const h = TM.on('fame.tier', (e) => evs.push(e)); const n0 = S.log.length;
    L.act('clear_camp', { seen: true }); const r = { v: FM.get('wu'), evs: evs.slice(), line: S.log.slice(n0).map((x) => x.text || x).join('|'), title0: FM.titleName() };
    FM.add('wu', 60, { src: 'clear_camp', big: true }); r.title1 = FM.titleName(); r.n1 = S.fame.titleN;
    FM.add('wu', 150, { src: 'test', big: true }); r.n2 = S.fame.titleN; FM.add('wu', 400, { src: 'test', big: true }); r.n3 = S.fame.titleN;
    FM.add('jiang', 900, { src: 'forge_rare', big: true }); FM.add('yi', 900, { src: 'heal', big: true }); r.n4 = S.fame.titleN; r.tierEvs = evs.length;
    r.tag = FM.tag(); r.call = FM.call(); return r;`);
  check('[8] 武名 19→21：日誌一行、發 fame.tier', a8.v === 21 && a8.evs.length === 1 && a8.evs[0].from === 0 && a8.evs[0].to === 1 && /小有名氣/.test(a8.line), a8);
  check('[8] 到 80 有名號（取最大的來源：剿匪→平寇）；一生最多換三次', a8.title0 === null && a8.title1 === '平寇' && a8.n1 === 1 && a8.n2 === 2 && a8.n3 === 3 && a8.n4 === 3, a8);

  // ================= 來源（接現有事件） =================
  const a9 = await ev(page, `reset(); at('huiyao'); const r = {};
    TM.emit('law.deed', { id: 'hold_tide', seen: true, loc: 'huiyao' }); r.tide = FM.get('wu');
    const rare = Object.keys(D.ENEMIES).find((k) => D.ENEMIES[k].rare); TM.emit('combat.win', { ctx: { type: 'wild', node: 'huiyao' }, enemies: [{ id: rare }], gains: [] }); r.rare = FM.get('wu');
    TM.emit('combat.win', { ctx: { type: 'dun', node: 'guyao', floor: 1, boss: true }, enemies: [{ id: 'corpse_king' }], gains: [] }); r.boss = FM.get('wu');
    TM.emit('combat.win', { ctx: { type: 'dun', node: 'guyao', floor: 1, boss: false }, enemies: [{ id: 'corpse' }], gains: [] }); r.notBoss = FM.get('wu');
    FM.add('wu', 40, { npc: 77 }); TM.emit('combat.win', { ctx: { type: 'wild', node: 'huiyao', foePid: 77 }, enemies: [], gains: [] }); r.foe = FM.get('wu');
    TM.emit('heal.cured', { f: 'xuanhu', patient: { entry: 'hy_apoth', severe: true } }); r.heal = FM.get('yi');
    TM.emit('route.jobDone', { f: 'honglu', job: { kind: 'hl_order', q: 'blue' }, pay: 1 }); r.order = FM.get('jiang');
    TM.emit('route.jobDone', { f: 'honglu', job: { kind: 'work' }, pay: 1 }); r.work = FM.get('jiang');
    return r;`);
  check('[來源] 守獸潮 1.5、異獸 2、窯底王 0.5（不是王不算；DEV-DUN-d 起地城一律看新制的 ctx.boss）、打倒武名 40 的人 +4、重症 0.5、良品訂製單 1、幫工 0',
    a9.tide === 1.5 && a9.rare === 3.5 && a9.boss === 4 && a9.notBoss === 4 && a9.foe === 8 && a9.heal === 0.5 && a9.order === 1 && a9.work === 1, a9);
  const a9b = await ev(page, `reset(); window.SHL_ROUTE.ensure(); S.ident.guilds.honglu = { rank: 1, since: 1, feats: [] }; T(20, 11); at('huiyao'); G.setTab('hy_smith');
    S.equip.bag = G._debug.newEq('bag_fine').eq; while (S.pack.length < G.bagCap()) S.pack.push(null);
    const CR = G.Craft, mk = () => { G._debug.addItem({ k: 'ore_fe', n: 6, q: 'blue' }); CR.clear('duan'); CR.pick('duan', 'p_blade_short'); CR.clear('duan'); CR.add('duan', 'ore_fe', 6, undefined, 'blue'); CR.setLead('duan', 'water'); const it = CR.brew('duan'); S.t = Math.floor(S.t / 1440) * 1440 + 11 * 60; S.fat = 0; S.food = 90; return it && it.eq ? it.eq.rarity : (it && it.k); };
    G._debug.craftForce({ grade: 0.99, up: 0.99, ruin: 0.99, blast: 0.99, all: 0.5 }); const r = { a: mk(), signed: FM.get('jiang') };
    S.ident.x = S.ident.x || {}; S.ident.x.honglu = Object.assign(S.ident.x.honglu || {}, { unsigned: true }); r.b = mk(); r.unsigned = FM.get('jiang');
    G._debug.craftForce({ grade: 0, up: 0.99, ruin: 0.99, blast: 0.99, all: 0.5 }); r.c = mk(); r.white = FM.get('jiang'); G._debug.craftForce(null); G.setTab(null); return r;`);
  check('[來源] 鍛爐打出良品 +0.3；不落款只記一半 +0.15；凡品不加', a9b.signed === 0.3 && a9b.unsigned === 0.45 && a9b.white === 0.45, a9b);

  // ================= 效果 =================
  const a10 = await ev(page, `reset(); at('huiyao'); const f = FM.F(); f.r = { hy: { yi: 100 } }; f.peak.yi = 100; f.r.hy.wu = 100; f.peak.wu = 100; const r = { pat: FM.effect('patients', 'yi'), fee: FM.effect('arenaFee', 'wu'), ch: FM.effect('challenge', 'wu') };
    f.by.wu = { clear_camp: 100 }; f.title = { id: 'clear_camp', line: 'wu' }; const n0 = S.log.length; G.setTab('hy_inn'); r.rumor = S.log.slice(n0).map((x) => x.text || x).join('|');
    r.greet = S.say && S.say.text; G.setTab(null); G.setTab('hy_inn'); r.once = S.log.slice(n0).filter((x) => /人稱/.test(x.text || x)).length; return r;`);
  check('[效果] 醫名一方知名行醫病患 +1；出場費、慕名挑戰權重查得到', a10.pat === 1 && a10.fee === 1.25 && a10.ch === 1, a10);
  check('[效果] 一方知名進客棧：名人傳聞一天一句；掌櫃招呼帶稱呼', /人稱「平寇」/.test(a10.rumor) && a10.once === 1 && /^（打量你）人稱「平寇」/.test(a10.greet), a10);

  // ================= 顯示 =================
  const d1 = await ev(page, `G.setTab(null); K.emit(); const el = document.querySelector('[data-testid=fame-tag]'); return el ? [el.textContent, el.title] : null;`);
  check('[顯示] 身分欄（頭像底下的名牌）：「武 一方知名」，滑過「名聲：一方知名（武）」', d1 && d1[0] === '武一方知名' && d1[1] === '名聲：一方知名（武）', d1);
  await shot(page, 'devfame-02-identity.png');
  await ev(page, `G.setOverlay('journal'); G.setJournalTab('favor'); K.emit(); return 1;`);
  const d2 = await page.evaluate(() => ({ t: (document.querySelector('[data-testid=fame-title]') || {}).textContent, wu: document.querySelector('[data-testid=fame-tier-wu]').textContent, noTab: !document.querySelector('[data-testid=jtab-fame]') }));
  check('[顯示] 記事「地方」頁最上面一段「名聲」：名號、檔名（分頁列已滿，不另開分頁）', d2.t === '平寇' && d2.wu === '一方知名' && d2.noTab, d2);
  await shot(page, 'devfame-03-journal.png');

  // ================= 9. 墓誌銘 =================
  const a11 = await ev(page, `G.setOverlay(null); S.karma.tier = 'bad'; S.meta.saveMode = 'checkpoint'; K.die('測試'); K.emit(); const f = S.dead.fame;
    return { f, line: (document.querySelector('[data-testid=epitaph-fame]') || {}).textContent };`);
  check('[9] 墓誌銘有 fame 欄：最高的一條、名號、風評、作品數', a11.f && a11.f.top[0] === 'wu' && a11.f.top[1] === 100 && a11.f.title === '平寇' && a11.f.repute === 'bad' && a11.f.works === 0 && /武名一方知名/.test(a11.line) && /平寇/.test(a11.line), a11);
  await shot(page, 'devfame-04-epitaph.png');

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fails) + '/' + results.length + ' PASS' + (fails ? '，' + fails + ' FAIL' : ''));
  process.exit(fails ? 1 : 0);
})();
