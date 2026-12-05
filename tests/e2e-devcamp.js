/* 《山海錄》DEV-CAMP 製藥與露營 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devcamp.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devcamp-1129/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-CAMP.md v0.1 第 2–5 節；第 6 節驗收條件 1–13 逐條寫成斷言（標 [AC n]）；第 7 節待定題一律取 ★。
 *       另驗：四個新藥的效果（2.3）、城鎮販售（2.1、3、4.1）、標籤「險」改「風險」。
 * 測試要固定天候時用 _debug.forceWeather（只給測試、不存檔）。
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devcamp-1129');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261127;

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, resp) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/') p = '/index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) { resp.writeHead(404); return resp.end('404'); }
      resp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(resp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail === undefined ? '' : detail });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}

// 版面稽核（照抄 tests/e2e-devtime.js 的 audit）
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const out = { scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight, cols: {}, overlaps: [], escapes: [], clipped: [] };
    ['col-left', 'col-center', 'col-right'].forEach((id) => { const r = document.getElementById(id).getBoundingClientRect(); out.cols[id] = { x: r.left, w: r.width }; });
    const skipSel = '#tip, #shoptip, .overlay';
    const inside = (r, R) => r.left >= R.left - 0.5 && r.right <= R.right + 0.5 && r.top >= R.top - 0.5 && r.bottom <= R.bottom + 0.5;
    const texts = [];
    const walker = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement; const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[style*="display:none"], [style*="display: none"]') || el.closest('svg')) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const rects = Array.from(rg.getClientRects()).filter((r) => r.width > 0.5 && r.height > 0.5);
      const col = el.closest('.col'); const colR = col ? col.getBoundingClientRect() : null; const covered = !!el.closest(skipSel);
      rects.forEach((r) => {
        if (colR && !inside(r, colR) && !covered) out.escapes.push({ text: n.nodeValue.trim().slice(0, 20), r: [r.left, r.top, r.right, r.bottom].map(Math.round) });
        if (!covered) texts.push({ el, text: n.nodeValue.trim().slice(0, 16), r });
      });
      if (!covered && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2) && cs.overflow === 'hidden' && el.clientWidth > 0 && !el.classList.contains('logbox')) out.clipped.push({ text: el.textContent.trim().slice(0, 24), sw: el.scrollWidth, cw: el.clientWidth });
    }
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j]; if (a.el === b.el) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 2 && w * h > 4) out.overlaps.push([a.text, b.text, Math.round(w), Math.round(h)]);
    }
    // 中欄的按鈕與面板文字不得超出自己的按鈕框（行動列 7 鈕、藥爐方子列）
    out.btnOver = [];
    document.querySelectorAll('#col-center .gbtn, #col-center .frec, #col-center .pill').forEach((b) => { const R = b.getBoundingClientRect(); b.querySelectorAll('b, span, em').forEach((s) => { const q = s.getBoundingClientRect(); if (q.width && (q.right > R.right + 0.5 || q.bottom > R.bottom + 0.5)) out.btnOver.push(s.textContent.slice(0, 12)); }); });
    out.textCount = texts.length;
    return out;
  });
  check('[' + label + '] 1280×720 單屏無全頁捲動', r.scrollW <= 1280 && r.scrollH <= 720, r.scrollW + '×' + r.scrollH);
  check('[' + label + '] 三欄寬 240/796/220', r.cols['col-left'].w === 240 && r.cols['col-center'].w === 796 && r.cols['col-right'].w === 220, r.cols);
  check('[' + label + '] 文字無重疊（' + r.textCount + ' 段）', r.overlaps.length === 0, r.overlaps.slice(0, 5));
  check('[' + label + '] 文字無溢出欄外', r.escapes.length === 0, r.escapes.slice(0, 5));
  check('[' + label + '] 文字無被容器裁切', r.clipped.length === 0, r.clipped.slice(0, 5));
  check('[' + label + '] 按鈕、方子列、標籤內的字沒有超出框', r.btnOver.length === 0, r.btnOver.slice(0, 5));
}
async function shot(page, name) {
  await page.waitForTimeout(120);
  await audit(page, name);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}
// 每段從乾淨狀態開始：關獸潮、關雜訊、天候固定晴、夏季第 40 日 12:00（不冷、不跨午夜）
// DEV-WX：SPEC-CAMP 的柴與營火數值是在「無風、無連日天象」下定的（SPEC-WX 7.3），所以這裡固定 calmWx
const RESET = `(() => { const G = window.SHL; G.restart(${SEED}, 'drifter'); const S = G.state;
  S.world.tide = null; S.world.next = 1e9; G._debug.setNoise(false); G._debug.forceWeather('clear'); G._debug.calmWx(true);
  S.t = (40 - 1) * 1440 + 12 * 60; S.hp = G.maxHp(); S.food = 90; S.fat = 10; S.cold = 0; S.silver = 500;
  S.equip.bag = G._debug.newEq('bag_fine').eq; while (S.pack.length < G.bagCap()) S.pack.push(null); return true; })()`; // 大背包：情境裡東西多，避免落地

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 }); require('./lib-bp').patch(page); // DEV-UI2-f：沒有 bp=flat 了，點建築裡的鈕之前先走到它所在的子頁
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0');
  await page.waitForSelector('[data-testid=town]');
  const run = async (fn, arg) => { await page.evaluate(RESET); return page.evaluate(fn, arg); };
  const ui = async (fn, arg) => { await page.evaluate(RESET); await page.evaluate(fn, arg); await page.waitForTimeout(60); };
  const has = (tid) => page.$('[data-testid=' + tid + ']').then((x) => !!x);
  // UI-D：工作台分三步（0 圖譜｜1 放料｜2 預覽、煉），不在當前這步的部分 display:none；先打開這棟的工作台、走到第 n 步
  const bstep = (n) => page.evaluate((n) => { const G = window.SHL, BP = window.SHL_BP, B = window.SHL_BENCH; if (!B.sk(G.state)) BP.go(BP.entries().find((id) => /^bench:/.test(id))); B.act('step:-2'); B.act('step:' + n); }, n);
  const txt = (tid) => page.textContent('[data-testid=' + tid + ']');

  // ===== 資料：2.3 方子格式、3 wood 欄、新物品 =====
  const data = await page.evaluate(() => {
    const D = window.SHL_DATA;
    return {
      // DEV-CRAFT 改寫：藥方改成條件式圖譜，搬到 SHL_CRAFT_DATA.SKILLS.yao.recipes（SPEC-CRAFT 4.1）
      med: window.SHL_CRAFT_DATA.SKILLS.yao.recipes.filter((r) => ['r_hp', 'r_ft', 'r_oil', 'r_anti', 'r_zx', 'r_zhang', 'r_hc', 'r_qh'].includes(r.id)).map((r) => [r.id, r.out, !!(r.src && r.src.start)]),
      cook: D.RECIPES.map((r) => r.id + ':' + r.kind),
      wood: Object.fromEntries(Object.keys(D.WILDS).filter((k) => !D.WILDS[k].site && !D.WILDS[k].reg).map((k) => [k, D.WILDS[k].wood])), // DEV-NODE：新地點的 wood 由模板預設「中」，另在 e2e-devnode 驗；DEV-REGION2：其他大區的野外另在 e2e-devregion2 驗
      items: ['stove', 'wood', 'tinder', 'dregs', 'pot_zx', 'pill_zhang', 'dan_hc', 'soup_qh'].map((k) => [k, D.ITEMS[k] && D.ITEMS[k].name, D.ITEMS[k] && D.ITEMS[k].wt, D.ITEMS[k] && D.ITEMS[k].stack]),
      icons: ['stove', 'wood', 'tinder', 'dregs', 'pot_zx', 'pill_zhang', 'dan_hc', 'soup_qh'].filter((k) => !(window.SHL_ICONS && window.SHL_ICONS.has(k))),
    };
  });
  const expMed = [['r_hp', 'pot_hp', true], ['r_ft', 'pot_ft', true], ['r_oil', 'poison_oil', true], ['r_anti', 'antidote', true],
    ['r_zx', 'pot_zx', false], ['r_zhang', 'pill_zhang', false], ['r_qh', 'soup_qh', false], ['r_hc', 'dan_hc', false]];
  check('2.3（DEV-CRAFT 改寫）：藥方成為圖譜；既有 4 個開局已會、成品物品不變，DEV-CAMP 新增 4 個要學；D.RECIPES 只剩烹食', JSON.stringify(data.med) === JSON.stringify(expMed) && data.cook.join() === 'r_ra:cook', data);
  check('3：每個野外地點都有 wood 欄（林地多、礦坑沼地少）', JSON.stringify(data.wood) === JSON.stringify({ qingwu: '多', chishi: '少', kugu: '多', fuzhao: '少', chakou: '多' }), data.wood);
  // DEV-BAL1（數值抽查 1129 問題 2）：柴的堆疊 10 → 20（重量不動）
  check('2.1／3／4.1（DEV-BAL1）：行腳藥爐 重 5 不可堆疊、柴 重 1 堆 20、火折子 重 0 堆 5、藥渣 重 0', JSON.stringify(data.items.slice(0, 4).map((x) => x.slice(2))) === JSON.stringify([[5, 1], [1, 20], [0, 5], [0, 10]]), data.items);
  const woodStack = await page.evaluate(() => {
    const G = window.SHL, S = G.state, D = window.SHL_DATA;
    const pack0 = JSON.stringify(S.pack); S.pack = S.pack.map(() => null); const wt0 = G.totalWt();
    const lostDry = G._debug.addItem({ k: 'wood', n: 20 }), lostWet = G._debug.addItem({ k: 'wood_wet', n: 20 });
    const slots = S.pack.filter((x) => x).map((x) => [x.k, x.n]), wt = G.totalWt() - wt0;
    S.pack = JSON.parse(pack0);
    return { meta: ['wood', 'wood_wet'].map((k) => [D.ITEMS[k].wt, D.ITEMS[k].stack]), lostDry, lostWet, slots, wt };
  });
  check('3（DEV-BAL1）：柴、濕柴都是重 1、一格疊 20 根——各 20 根只佔 2 格、重 40', JSON.stringify(woodStack.meta) === '[[1,20],[1,20]]' && !woodStack.lostDry && !woodStack.lostWet && JSON.stringify(woodStack.slots) === '[["wood",20],["wood_wet",20]]' && woodStack.wt === 40, woodStack);
  check('新物品 8 樣都有像素圖示', data.icons.length === 0, data.icons);

  // ===== [AC 1] 野外沒有行腳藥爐：不能煉藥，畫面說明原因 =====
  await ui(() => { const G = window.SHL, S = G.state; S.loc = 'qingwu'; G.enterHere(); G._debug.addItem({ k: 'herb_zx', n: 4 }); G._debug.addItem({ k: 'wood', n: 2 }); G._debug.addItem({ k: 'tinder', n: 1 }); G.lightFire(); });
  const ac1 = await page.evaluate(() => { const G = window.SHL, S = G.state; const n0 = G.countItem('pot_hp'), t0 = S.t; G.craft('r_hp'); G.furnaceAdd('herb_zx', 2); G.furnaceBrew();
    return { fire: S.fire, info: G.stoveInfo(), made: G.countItem('pot_hp') - n0, dt: S.t - t0, log: S.log.slice(-1)[0].text, panel: !!document.querySelector('[data-testid=furnace]'), note: (document.querySelector('[data-testid=no-stove]') || {}).textContent, frec: document.querySelectorAll('[data-testid^=frec-]').length }; });
  check('[AC 1] 野外有營火、沒有行腳藥爐：不能煉藥（藥水 +0、不花時間），日誌寫「煉藥要藥爐」', ac1.fire && !ac1.info.ok && ac1.made === 0 && ac1.dt === 0 && /煉藥要藥爐/.test(ac1.log), ac1);
  check('[AC 1] 畫面：不顯示藥爐面板與藥方，寫一行「煉藥要藥爐」並說明回城鎮用藥鋪、藥攤或傷兵帳（5.2）', !ac1.panel && ac1.frec === 0 && /^煉藥要藥爐/.test(ac1.note) && /藥鋪、藥攤或傷兵帳/.test(ac1.note), ac1.note);

  // ===== [AC 2] 有行腳藥爐但沒生火：不能；有火：可以 =====
  await ui(() => { const G = window.SHL, S = G.state; S.loc = 'qingwu'; G.enterHere(); G._debug.addItem({ k: 'herb_zx', n: 4 }); G._debug.addItem({ k: 'stove', n: 1 }); });
  const ac2a = await page.evaluate(() => { const G = window.SHL, S = G.state; const n0 = G.countItem('pot_hp'); G.craft('r_hp');
    return { info: G.stoveInfo(), made: G.countItem('pot_hp') - n0, log: S.log.slice(-1)[0].text, panel: !!document.querySelector('[data-testid=furnace]'), note: (document.querySelector('[data-testid=no-stove]') || {}).textContent }; });
  check('[AC 2] 有行腳藥爐、沒生火：不能煉藥，原因「行腳藥爐要有燒著的營火」', !ac2a.info.ok && ac2a.made === 0 && /營火/.test(ac2a.log) && !ac2a.panel && /行腳藥爐要有燒著的營火/.test(ac2a.note), ac2a);
  await shot(page, 'devcamp-01-wild-actions-nofire.png');
  const acts0 = await page.evaluate(() => Array.from(document.querySelectorAll('.gbtns .gbtn')).map((b) => b.getAttribute('data-testid') + ':' + b.querySelector('b').textContent));
  check('5.1：沒火時行動列＝採藥、挖礦、追蹤、探查、撿柴、生火、露宿', acts0.join() === 'act-herb:採藥,act-ore:挖礦,act-track:追蹤,btn-explore:探查,act-wood:撿柴,act-light:生火,act-sleep:露宿', acts0);
  await page.evaluate(() => { const G = window.SHL; G._debug.addItem({ k: 'wood', n: 6 }); G._debug.addItem({ k: 'tinder', n: 1 }); G.lightFire(); });
  const ac2b = await page.evaluate(() => { const G = window.SHL, S = G.state; const n0 = G.countItem('pot_hp'), h0 = G.countItem('herb_zx'); G.craft('r_hp');
    return { info: G.stoveInfo(), made: G.countItem('pot_hp') - n0, used: h0 - G.countItem('herb_zx') }; });
  check('[AC 2] 生了火：行腳藥爐可以煉（金創藥水 +1、止血草 −2）', ac2b.info.ok && ac2b.made === 1 && ac2b.used === 2, ac2b);
  const acts1 = await page.evaluate(() => Array.from(document.querySelectorAll('.gbtns .gbtn')).map((b) => b.getAttribute('data-testid')));
  check('5.1：有火時「生火」換成「添柴」（露宿照在）', acts1.join() === 'act-herb,act-ore,act-track,btn-explore,act-wood,act-addwood,act-sleep', acts1);
  check('5.3：有藥爐可用時出現藥爐面板（3 個投料格＋成品格），烹食卡照在', (await has('furnace')) && (await page.$$('[data-testid^=fslot-]')).length === 3 && (await has('fout')) && (await has('craft-r_ra')));

  // ===== [AC 3] 藥鋪、藥攤、傷兵帳營業時可以煉，不需要行腳藥爐 =====
  const ac3 = await run(() => {
    const G = window.SHL, S = G.state, out = {};
    const tryAt = (loc, bid, hh) => { S.t = (40 - 1) * 1440 + hh * 60; S.loc = loc; G.enterHere(); G.setTab(bid); if (G.stoveInfo().ok) G.openFurnace(); /* DEV-UI2-f：藥爐在工作台卡後面 */ G._debug.addItem({ k: 'leaf_qx', n: 2 }); const n0 = G.countItem('pot_ft'); G.craft('r_ft');
      return { ok: G.stoveInfo().ok, made: G.countItem('pot_ft') - n0, stove: G.countItem('stove'), panel: !!document.querySelector('[data-testid=furnace]') }; };
    out.hy = tryAt('huiyao', 'hy_apoth', 12); out.dy = tryAt('duyin', 'dy_apoth', 12); out.px = tryAt('poxiao', 'px_medic', 12);
    out.pxNight = tryAt('poxiao', 'px_medic', 23);
    G._debug.addItem({ k: 'leaf_qx', n: 2 });
    out.hyShut = tryAt('huiyao', 'hy_apoth', 21);
    out.market = (() => { S.t = (40 - 1) * 1440 + 12 * 60; S.loc = 'huiyao'; G.enterHere(); G.setTab('hy_market'); return G.stoveInfo().ok; })();
    return out;
  });
  check('[AC 3] 回春藥鋪、渡陰關藥攤、破曉營傷兵帳營業中：沒帶行腳藥爐也能煉（提神湯藥 +1），面板在', ['hy', 'dy', 'px'].every((k) => ac3[k].ok && ac3[k].made === 1 && ac3[k].stove === 0 && ac3[k].panel), ac3);
  check('[AC 3] 傷兵帳 24 小時（23:00 也能煉）；回春藥鋪 21:00 打烊不能煉；天星分號沒有藥爐', ac3.pxNight.ok && ac3.pxNight.made === 1 && !ac3.hyShut.ok && ac3.hyShut.made === 0 && ac3.market === false, ac3);

  // ===== [AC 4] 投料對上已會的方子：預覽正確、煉完扣料與成品正確（含多材料方子） =====
  await ui(() => { const G = window.SHL, S = G.state; S.loc = 'huiyao'; G.enterHere(); G.setTab('hy_apoth'); G._debug.addItem({ k: 'herb_zx', n: 5 }); G._debug.addItem({ k: 'blood_moss', n: 2 }); G.furnaceAdd('herb_zx'); G.furnaceAdd('herb_zx'); });
  await page.evaluate(() => { window.SHL_BP.go('bench:yao'); window.SHL_BENCH.act('step:2'); }); // UI-D：點藥爐卡打開工作台，走到第 3 步（預覽、煉）
  const ac4a = await page.evaluate(() => { const G = window.SHL; const f = G.furnaceInfo(); return { mode: f.mode, rid: f.recipe && f.recipe.id, prev: document.querySelector('[data-testid=fpreview]').textContent, btn: document.querySelector('[data-testid=btn-brew]').textContent, out: document.querySelector('[data-testid=fout] .px') ? document.querySelector('[data-testid=fout] .px').className : '' }; });
  check('[AC 4] 投止血草 ×2：成品格顯示金創藥水、預覽「成品：金創藥水・命 +30」、按鈕「煉」', ac4a.mode === 'brew' && ac4a.rid === 'r_hp' && ac4a.prev === '成品：金創藥水・命 +30（1 小時）' && ac4a.btn === '煉' && /ic-pot_hp/.test(ac4a.out), ac4a);
  await shot(page, 'devcamp-02-furnace-known-apoth.png');
  const ac4b = await page.evaluate(() => { const G = window.SHL, S = G.state; const a = { hp: G.countItem('pot_hp'), herb: G.countItem('herb_zx'), t: S.t }; G.furnaceBrew();
    return { dhp: G.countItem('pot_hp') - a.hp, dherb: G.countItem('herb_zx') - a.herb, dt: S.t - a.t, crafts: S.stats.crafts }; });
  check('[AC 4] 煉：止血草 −2、金創藥水 +1、花 1 小時', ac4b.dhp === 1 && ac4b.dherb === -2 && ac4b.dt === 60, ac4b);
  const ac4c = await page.evaluate(() => { const G = window.SHL, S = G.state; S.recipes.push('r_hc'); G.furnaceClear(); ['blood_moss', 'blood_moss', 'herb_zx', 'herb_zx', 'herb_zx'].forEach((k) => G.furnaceAdd(k));
    const f = G.furnaceInfo(); const a = { dan: G.countItem('dan_hc'), herb: G.countItem('herb_zx'), moss: G.countItem('blood_moss') }; G.furnaceBrew();
    return { mode: f.mode, rid: f.recipe && f.recipe.id, total: f.total, dan: G.countItem('dan_hc') - a.dan, herb: G.countItem('herb_zx') - a.herb, moss: G.countItem('blood_moss') - a.moss }; });
  check('[AC 4] 多材料方子（已學的回春丹：血苔 ×2＋止血草 ×3）：預覽對上、煉完血苔 −2、止血草 −3、回春丹 +1', ac4c.mode === 'brew' && ac4c.rid === 'r_hc' && ac4c.total === 5 && ac4c.dan === 1 && ac4c.herb === -3 && ac4c.moss === -2, ac4c);
  const cap = await run(() => { const G = window.SHL, S = G.state; S.loc = 'huiyao'; G.enterHere(); G.setTab('hy_apoth'); G._debug.addItem({ k: 'herb_zx', n: 9 }); G._debug.addItem({ k: 'leaf_qx', n: 3 }); G._debug.addItem({ k: 'vine_du', n: 3 }); G._debug.addItem({ k: 'meat', n: 1 });
    G._debug.addItem({ k: 'yam', n: 1 });
    G.furnaceAdd('herb_zx', 9); const a = G.furnaceInfo().total; G.furnaceAdd('leaf_qx'); const b = G.furnaceInfo().slots.filter(Boolean).length; G.furnaceClear(); G.furnaceAdd('herb_zx'); G.furnaceAdd('leaf_qx'); G.furnaceAdd('vine_du'); const four = G.furnaceAdd('meat'); const five = G.furnaceAdd('yam'); G.furnaceAdd('ore_fe');
    return { a, b, four, five, slots: G.furnaceInfo().slots.filter(Boolean).length, ore: S.log.slice(-1)[0].text }; });
  check('2.2（DEV-CRAFT 改寫：藥鋪的藥爐是良品 4 格、合計 8 件）：同種疊同一格；第 5 種放不進去；礦石不是材料', cap.a === 8 && cap.b === 1 && cap.four === true && cap.five === false && cap.slots === 4 && /不是煉藥的材料/.test(cap.ore), cap);

  // ===== [AC 5] 點已會的方子自動填料；材料不夠的反灰寫缺什麼 =====
  await ui(() => { const G = window.SHL, S = G.state; S.loc = 'huiyao'; G.enterHere(); G.setTab('hy_apoth'); G._debug.addItem({ k: 'leaf_qx', n: 3 }); G._debug.addItem({ k: 'vine_du', n: 1 }); });
  await bstep(0);
  await page.click('[data-testid=frec-r_ft]');
  const ac5 = await page.evaluate(() => { const G = window.SHL; const f = G.furnaceInfo(); const oil = document.querySelector('[data-testid=frec-r_oil]');
    return { slots: f.slots, mode: f.mode, rid: f.recipe && f.recipe.id, oilDim: oil.classList.contains('dim'), oilTxt: oil.textContent, oilTitle: oil.title }; });
  check('[AC 5] 點「提神湯藥」：投料格自動填清心葉 ×2（DEV-CRAFT：藥鋪 4 格），成品預覽對上', JSON.stringify(ac5.slots) === JSON.stringify([{ k: 'leaf_qx', n: 2 }, null, null, null]) && ac5.mode === 'brew' && ac5.rid === 'r_ft', ac5);
  check('[AC 5] 材料不夠的方子（淬毒油，毒藤 1/2）反灰並寫缺什麼', ac5.oilDim && /缺毒藤/.test(ac5.oilTxt) && /毒藤 1\/2/.test(ac5.oilTitle), ac5);
  await bstep(0);
  await page.click('[data-testid=frec-r_oil]');
  check('[AC 5] 點材料不夠的方子不會填料', JSON.stringify((await page.evaluate(() => window.SHL.furnaceInfo().slots))) === JSON.stringify([{ k: 'leaf_qx', n: 2 }, null, null, null]));
  // 也能從藥爐浮層的材料清單點一下放進去、點投料格拿回一件、拖拉行囊格進投料格（DEV-CRAFT：材料清單在「打開藥爐」的浮層）
  await page.click('[data-testid=btn-open-furnace]');
  await bstep(2);
  await page.click('[data-testid=btn-fclear]');
  await bstep(1);
  await page.click('[data-testid=fherb-vine_du]');
  await page.click('[data-testid=fherb-leaf_qx]');
  await page.click('[data-testid=fherb-leaf_qx]');
  const clk = await page.evaluate(() => window.SHL.furnaceInfo());
  await page.click('[data-testid=fslot-1]');
  const take = await page.evaluate(() => window.SHL.furnaceInfo().slots);
  check('2.2：點藥材放一件（毒藤 1＋清心葉 2）；點投料格拿回一件（DEV-CRAFT：條件式圖譜，多一味毒藤照樣是提神湯藥）', JSON.stringify(clk.slots) === JSON.stringify([{ k: 'vine_du', n: 1 }, { k: 'leaf_qx', n: 2 }, null, null]) && clk.mode === 'brew' && clk.recipe.id === 'r_ft' && JSON.stringify(take) === JSON.stringify([{ k: 'vine_du', n: 1 }, { k: 'leaf_qx', n: 1 }, null, null]), { clk: clk.slots, take });
  await bstep(2);
  await page.click('[data-testid=btn-fclear]');
  await bstep(1);
  const pk = await page.evaluate(() => window.SHL.state.pack.findIndex((x) => x && x.k === 'leaf_qx'));
  await page.dragAndDrop('[data-testid=pack-' + pk + ']', '[data-testid=fslot-2]');
  check('2.2：把行囊格拖進投料格（清心葉 3 件全放進第 3 格）', JSON.stringify(await page.evaluate(() => window.SHL.furnaceInfo().slots)) === JSON.stringify([null, null, { k: 'leaf_qx', n: 3 }, null]));

  // ===== [AC 6] 試方（DEV-CRAFT 改寫：SPEC-CRAFT 蓋過 SPEC-CAMP 2.4——對不上方子不再得藥渣，改成藥性合成；正好滿足沒學的圖譜＝當場悟出） =====
  // 自由配畫面（野外：行腳藥爐＋營火），投料＝止血草 ×1＋毒藤 ×1（已知性：止血 2、毒 2，沒有一種達到 3 點）
  await ui(() => { const G = window.SHL, S = G.state; S.loc = 'qingwu'; G.enterHere(); ['stove', 'tinder'].forEach((k) => G._debug.addItem({ k, n: 1 })); G._debug.addItem({ k: 'wood', n: 6 }); G._debug.addItem({ k: 'herb_zx', n: 2 }); G._debug.addItem({ k: 'vine_du', n: 1 }); G._debug.addItem({ k: 'meat', n: 1 }); G.lightFire(); G.furnaceAdd('herb_zx', 1); G.furnaceAdd('vine_du'); });
  const ac6v = await page.evaluate(() => ({ mode: window.SHL.furnaceInfo().mode, recipe: window.SHL.furnaceInfo().recipe, prev: document.querySelector('[data-testid=fpreview]').textContent, btn: document.querySelector('[data-testid=btn-brew]').textContent, out: document.querySelector('[data-testid=fout]').textContent }));
  check('2.2 第 4 條（DEV-CRAFT 改寫）：對不上已會的方子 → 成品格「？」、寫「自由配：無名…」、按鈕照樣「煉」（不洩漏是哪個方子）', ac6v.mode === 'free' && ac6v.recipe === null && /^自由配/.test(ac6v.prev) && ac6v.btn === '煉' && ac6v.out === '？', ac6v);
  await shot(page, 'devcamp-03-furnace-trial-wild.png');
  const ac6 = await run(() => {
    const G = window.SHL, S = G.state; S.loc = 'huiyao'; G.enterHere(); G.setTab('hy_apoth'); G._debug.craftForce({ all: 0.99 });
    const one = (mats, lead) => { S.t = (40 - 1) * 1440 + 12 * 60; S.food = 90; S.fat = 10; mats.forEach(([k, n]) => G._debug.addItem({ k, n })); G._debug.addItem({ k: 'salt', n: 1 }); G.furnaceClear(); mats.forEach(([k, n]) => G.furnaceAdd(k, n)); G.furnaceLead(lead);
      const a = { zx: G.countItem('pot_zx'), dregs: G.countItem('dregs'), tang: G.countItem('yao_tang'), t: S.t };
      G.furnaceBrew();
      const r = { learned: S.recipes.includes('r_zx'), zx: G.countItem('pot_zx') - a.zx, dregs: G.countItem('dregs') - a.dregs, tang: G.countItem('yao_tang') - a.tang, dt: S.t - a.t, matsLeft: mats.map(([k]) => G.countItem(k)), log: S.log.slice(-6).map((l) => l.text).join('｜') };
      S.pack = S.pack.map((x) => (x && ['pot_zx', 'dregs', 'yao_tang', 'salt'].includes(x.k) ? null : x)); mats.forEach(([k]) => { S.pack = S.pack.map((x) => (x && x.k === k ? null : x)); }); return r; };
    const out = { mix: one([['herb_zx', 1], ['vine_du', 1]], 'water'), win: one([['herb_zx', 2], ['leech_gland', 1]], 'salt') };
    G._debug.craftForce(null); return out;
  });
  check('[AC 6]（DEV-CRAFT 改寫）亂配也做得出東西：止血草 1＋毒藤 1＋水 → 一碗「雜湯」（不是藥渣），材料全耗、花 1 小時', ac6.mix.tang === 1 && ac6.mix.dregs === 0 && /製成雜湯/.test(ac6.mix.log) && ac6.mix.dt === 60 && ac6.mix.matsLeft.every((n) => n === 0), ac6.mix);
  check('[AC 6]（DEV-CRAFT 改寫）正好滿足沒學的圖譜（止血草 2＋蛭腺 1＋鹽）：當場悟出止血散、得 1 份、日誌「你悟出了一張方子」', ac6.win.learned && ac6.win.zx === 1 && ac6.win.dregs === 0 && /你悟出了一張方子：「止血散」/.test(ac6.win.log) && ac6.win.dt === 60, ac6.win);
  const dregs = await run(() => { const G = window.SHL, S = G.state; S.loc = 'huiyao'; G.enterHere(); G.setTab('hy_market'); G._debug.addItem({ k: 'dregs', n: 1 }); return { price: G.sellPrice({ k: 'dregs', n: 1 }), wt: window.SHL_DATA.ITEMS.dregs.wt }; });
  check('2.4：藥渣重量 0、賣不了錢', dregs.price === 0 && dregs.wt === 0, dregs);

  // ===== [AC 7] 生火材料 =====
  const ac7 = await run(() => {
    const G = window.SHL, S = G.state, out = {};
    const fresh = (items, lv) => { S.t = (40 - 1) * 1440 + 12 * 60; S.fire = false; S.pack = S.pack.map((x) => (x && ['wood', 'tinder'].includes(x.k) ? null : x)); items.forEach(([k, n]) => G._debug.addItem({ k, n })); S.prof.ying.lv = lv; S.loc = 'qingwu'; G.enterHere(); };
    const tryL = () => { const a = { t: S.t, w: G.countItem('wood'), f: G.countItem('tinder') }; G.lightFire(); return { fire: S.fire, dt: S.t - a.t, dw: G.countItem('wood') - a.w, df: G.countItem('tinder') - a.f, log: S.log.slice(-1)[0].text }; };
    fresh([], 0); out.none = tryL();
    fresh([['wood', 1], ['tinder', 1]], 0); out.oneWood = tryL();
    fresh([['wood', 2]], 0); out.noTinder = Object.assign(tryL(), { btn: null });
    fresh([['wood', 2]], 0); out.btn = (() => { const b = document.querySelector('[data-testid=act-light]'); return { off: b.classList.contains('off'), txt: b.textContent }; })();
    fresh([['wood', 2], ['tinder', 1]], 0); out.normal = tryL();
    fresh([['wood', 2]], 10); out.drill = tryL();
    fresh([['wood', 2], ['tinder', 1]], 10); out.drillHasTinder = tryL();
    return out;
  });
  check('[AC 7] 沒柴、柴只有 1 根：生不了火、不花時間，日誌寫缺什麼', !ac7.none.fire && ac7.none.dt === 0 && /缺柴 0\/2/.test(ac7.none.log) && !ac7.oneWood.fire && ac7.oneWood.dt === 0 && /缺柴 1\/2/.test(ac7.oneWood.log), { none: ac7.none, one: ac7.oneWood });
  check('[AC 7] 有柴沒火折子、野營 0：生不了火；按鈕反灰並寫「缺火折子」', !ac7.noTinder.fire && /缺火折子/.test(ac7.noTinder.log) && ac7.btn.off && /缺火折子/.test(ac7.btn.txt), { r: ac7.noTinder, btn: ac7.btn });
  check('[AC 7] 柴 ×2＋火折子：生火 1 小時，柴 −2、火折子 −1', ac7.normal.fire && ac7.normal.dt === 60 && ac7.normal.dw === -2 && ac7.normal.df === -1, ac7.normal);
  check('[AC 7] 野營 10、沒有火折子：鑽木取火，多花 0.5 小時（共 1.5 小時），不耗火折子', ac7.drill.fire && ac7.drill.dt === 90 && ac7.drill.dw === -2 && ac7.drill.df === 0 && /鑽木取火/.test(ac7.drill.log), ac7.drill);
  check('4.1：野營 10 但身上有火折子：照用火折子、1 小時', ac7.drillHasTinder.fire && ac7.drillHasTinder.dt === 60 && ac7.drillHasTinder.df === -1, ac7.drillHasTinder);

  // ===== [AC 8] 燃燒時數、添柴、上限 12 小時 =====
  const ac8 = await run(() => {
    const G = window.SHL, S = G.state, out = {};
    const light = (wx) => { G._debug.forceWeather(wx); S.t = (40 - 1) * 1440 + 12 * 60; S.fire = false; S.pack = S.pack.map((x) => (x && ['wood', 'tinder'].includes(x.k) ? null : x)); G._debug.addItem({ k: 'wood', n: 10 }); G._debug.addItem({ k: 'tinder', n: 1 }); S.loc = 'qingwu'; G.enterHere(); G.lightFire(); return (S.fireUntil - S.t) / 60; };
    ['clear', 'fog', 'rain', 'snow'].forEach((wx) => { out[wx] = { light: light(wx) }; const t0 = S.t, w0 = G.countItem('wood'); G.addWood(1); out[wx].add1 = (S.fireUntil - S.t) / 60; out[wx].dt = S.t - t0; out[wx].dw = G.countItem('wood') - w0; });
    // 上限：晴天點火（4 小時）後一次添 10 根 → 只燒進 4 根，蓄到 12 小時；再添被擋下
    light('clear'); const w0 = G.countItem('wood'); G.addWood(10); out.cap = { h: (S.fireUntil - S.t) / 60, used: w0 - G.countItem('wood') }; const w1 = G.countItem('wood'); G.addWood(1); out.cap.again = G.countItem('wood') - w1; out.cap.log = S.log.slice(-1)[0].text;
    out.cap.btn = document.querySelector('[data-testid=act-addwood]').textContent;
    // 到時間就熄（SPEC-TIME 5.2），日誌「營火熄了」；熄火時刻是切片邊界
    light('clear'); const until = S.fireUntil; const cuts = []; const f = G.Time.on('time.slice', (e) => cuts.push(e.t1)); G._debug.passTime(5, { food: 0, fat: 0 }); G.Time.off('time.slice', f);
    out.out = { fire: S.fire, log: S.log.some((l) => l.text === '營火熄了。'), cut: cuts.includes(until) };
    // 營火顯示剩餘時數
    light('clear'); G.addWood(1); out.label = document.querySelector('[data-testid=fire-left]').textContent; G._debug.passTime(1.5, { food: 0, fat: 0 }); G.enterHere(); out.label2 = document.querySelector('[data-testid=fire-left]').textContent;
    return out;
  });
  check('[AC 8] 剛生好的火（含 2 根柴）：晴、霧 4 小時；雨、雪 2 小時', ac8.clear.light === 4 && ac8.fog.light === 4 && ac8.rain.light === 2 && ac8.snow.light === 2, ac8);
  check('[AC 8] 添 1 根柴：晴、霧 +2 小時；雨、雪 +1 小時；不花時間、柴 −1', ac8.clear.add1 === 6 && ac8.fog.add1 === 6 && ac8.rain.add1 === 3 && ac8.snow.add1 === 3 && ['clear', 'fog', 'rain', 'snow'].every((w) => ac8[w].dt === 0 && ac8[w].dw === -1), ac8);
  check('[AC 8] 上限 12 小時：一次添 10 根只燒進 4 根；蓄滿後再添被擋下（不耗柴），按鈕寫「已蓄滿」', ac8.cap.h === 12 && ac8.cap.used === 4 && ac8.cap.again === 0 && /蓄滿/.test(ac8.cap.log) && /已蓄滿/.test(ac8.cap.btn), ac8.cap);
  check('4.2／SPEC-TIME 5.2：燒到時間就熄（日誌「營火熄了」），熄火時刻是切片邊界', !ac8.out.fire && ac8.out.log && ac8.out.cut, ac8.out);
  check('5.4：營火顯示還能燒多久（「營火・還能燒 6 小時」，過 1.5 小時後「還能燒 4.5 小時」）', ac8.label === '營火・還能燒 6 小時' && ac8.label2 === '營火・還能燒 4.5 小時', [ac8.label, ac8.label2]);

  // ===== [AC 9] 柴不夠燒 8 小時：露宿前提示 =====
  await ui(() => { const G = window.SHL, S = G.state; S.t = (40 - 1) * 1440 + 20 * 60; S.loc = 'qingwu'; G.enterHere(); G._debug.addItem({ k: 'wood', n: 2 }); G._debug.addItem({ k: 'tinder', n: 1 }); G.lightFire(); });
  const ac9btn = await page.evaluate(() => ({ txt: document.querySelector('[data-testid=act-sleep]').textContent, title: document.querySelector('[data-testid=act-sleep]').title, info: window.SHL.sleepInfo() }));
  check('[AC 9] 晴天火剩 4 小時（生完火 21:00，FIX-SURV 起睡到 05:00 共 8 小時）：露宿鈕先寫「撐不到天亮・差 2 根柴」，提示「火撐不到天亮（還差 2 根柴）」', ac9btn.info.short === 2 && ac9btn.info.hours === 8 && /撐不到天亮/.test(ac9btn.txt) && /差 2 根柴/.test(ac9btn.txt) && ac9btn.title === '火撐不到天亮（還差 2 根柴）', ac9btn);
  const t9 = await page.evaluate(() => window.SHL.state.t);
  await page.click('[data-testid=act-sleep]');
  const ac9a = await page.evaluate(() => ({ t: window.SHL.state.t, log: window.SHL.state.log.slice(-1)[0].text }));
  check('[AC 9] 第一次按露宿：只提示「火撐不到天亮（還差 2 根柴）。再按一次照睡。」，沒睡', ac9a.t === t9 && ac9a.log === '火撐不到天亮（還差 2 根柴）。再按一次照睡。', ac9a);
  await shot(page, 'devcamp-04-sleep-short-wood.png');
  await page.click('[data-testid=act-sleep]');
  const ac9b = await page.evaluate(() => { const S = window.SHL.state; return { dt: S.t - 0, slept: S.log.some((l) => /^露宿 8 小時，睡到 05:00/.test(l.text)), fireOut: S.log.some((l) => l.text === '營火熄了。') }; });
  check('[AC 9] 再按一次照睡（21:00 睡到 05:00），火在半夜熄了（日誌「營火熄了」）', ac9b.slept && ac9b.dt - t9 >= 480 && ac9b.fireOut, ac9b);
  const ac9c = await run(() => { const G = window.SHL, S = G.state; S.t = (40 - 1) * 1440 + 20 * 60; S.loc = 'qingwu'; G.enterHere(); G._debug.addItem({ k: 'wood', n: 4 }); G._debug.addItem({ k: 'tinder', n: 1 }); G.lightFire(); G.addWood(2); const t0 = S.t; G.campSleep(); return { info: G.sleepInfo(), dt: S.t - t0 }; });
  check('[AC 9] 柴夠燒到天亮（4 根，21:00 到 05:00 共 8 小時）：不提示，按一次就睡', ac9c.dt === 480, ac9c);

  // ===== [AC 10] 沒火可以露宿，回復減半 =====
  const ac10 = await run(() => {
    const G = window.SHL, S = G.state, out = {};
    const sleep = (fire) => { S.t = (40 - 1) * 1440 + 9 * 60; S.fat = 80; S.cold = 0; S.food = 90; S.hp = G.maxHp(); S.combat = null; S.fire = false; S.loc = 'qingwu'; G.enterHere();
      if (fire) { S.fire = true; S.fireUntil = S.t + 9 * 60; } const t0 = S.t; G.campSleep(); return { fat: S.fat, dt: S.t - t0, fire }; };
    out.lit = sleep(true); out.dark = sleep(false);
    // 冬天黑夜沒火露宿：寒意整晚照野外算（累積）；有火則緩解
    const winter = (fire) => { G._debug.forceWeather('clear'); S.t = (100 - 1) * 1440 + 20 * 60; S.fat = 40; S.cold = 0; S.food = 90; S.hp = G.maxHp(); S.combat = null; S.fire = false; S.loc = 'qingwu'; G.enterHere();
      if (fire) { S.fire = true; S.fireUntil = S.t + 9 * 60; } const t0 = S.t; G.campSleep(); if (S.t === t0) G.campSleep(); return S.cold; }; // 第一次按若只是提示才按第二次（FIX-SURV 起 20:00 一覺睡到 05:00，第二次按會再睡一覺）
    out.coldDark = winter(false); out.coldLit = winter(true);
    out.btn = (() => { S.t = (40 - 1) * 1440 + 9 * 60; S.fire = false; S.combat = null; S.loc = 'qingwu'; G.enterHere(); return document.querySelector('[data-testid=act-sleep]').textContent; })();
    return out;
  });
  check('[AC 10] 沒火也能露宿（白天 09:00 照舊睡 8 小時）；疲累回復減半（有火 −50：80→30；沒火 −25：80→55）', ac10.lit.dt === 480 && ac10.lit.fat === 30 && ac10.dark.dt === 480 && ac10.dark.fat === 55, ac10);
  check('4.3：沒火露宿寒意整晚照野外算（冬晴 20:00 睡到 05:00 → 寒意 >0）；有火則不累積', ac10.coldDark > 0 && ac10.coldLit === 0, { dark: ac10.coldDark, lit: ac10.coldLit });
  check('5.1：沒火時露宿鈕寫「沒有火・回復減半」', /沒有火/.test(ac10.btn) && /回復減半/.test(ac10.btn), ac10.btn);
  const risk = await run(() => { const G = window.SHL, S = G.state; S.loc = 'qingwu'; G.enterHere(); const t = (40 - 1) * 1440 + 20 * 60; const a = G.campRisk(t); S.fire = true; S.fireUntil = t + 600; const b = G.campRisk(t); return [a, b]; });
  check('4.3：夜警風險不變（有火沒火同一個 campRisk）', risk[0] === risk[1], risk);

  // ===== [AC 11] 撿柴數量照地點 wood 欄 =====
  const ac11 = await run(() => {
    const G = window.SHL, S = G.state, out = {};
    const pick = (loc, n) => { const got = []; for (let i = 0; i < n; i++) { S.t = (40 - 1) * 1440 + 9 * 60; S.fat = 10; S.food = 90; S.hp = G.maxHp(); S.combat = null; S.loc = loc; G.enterHere(); S.pack = S.pack.map((x) => (x && x.k === 'wood' ? null : x)); const t0 = S.t, f0 = S.fat; G.gatherWood(); got.push(G.countItem('wood')); if (i === 0) { out[loc + 'Dt'] = S.t - t0; out[loc + 'Fat'] = S.fat - f0; } } return got; };
    ['qingwu', 'kugu', 'chakou', 'chishi', 'fuzhao'].forEach((loc) => { const g = pick(loc, 60); out[loc] = [Math.min(...g), Math.max(...g)]; });
    out.ying = S.prof.ying.lv * 1000 + S.prof.ying.xp > 0;
    return out;
  });
  check('[AC 11] 林地（青霧藥林、枯骨獸徑、野徑岔口，wood 多）每次 3–5 根（60 次抽到 3 與 5）', ['qingwu', 'kugu', 'chakou'].every((k) => ac11[k][0] === 3 && ac11[k][1] === 5), ac11);
  check('[AC 11] 礦坑、沼地（赤石廢礦、腐骨沼，wood 少）每次 0–1 根', ['chishi', 'fuzhao'].every((k) => ac11[k][0] === 0 && ac11[k][1] === 1), ac11);
  check('3：撿柴花 1 小時、疲累 +3、給野營熟練', ac11.qingwuDt === 60 && ac11.qingwuFat === 3 && ac11.ying, { dt: ac11.qingwuDt, fat: ac11.qingwuFat, ying: ac11.ying });

  // ===== [AC 12] 烤肉只要營火 =====
  const ac12 = await run(() => {
    const G = window.SHL, S = G.state, out = {};
    S.loc = 'qingwu'; G.enterHere(); G._debug.addItem({ k: 'meat', n: 2 });
    let a = G.countItem('ration'); G.craft('r_ra'); out.noFire = G.countItem('ration') - a;
    G._debug.addItem({ k: 'wood', n: 2 }); G._debug.addItem({ k: 'tinder', n: 1 }); G.lightFire();
    out.stove = G.countItem('stove'); a = G.countItem('ration'); const m = G.countItem('meat'); out.btn = !document.querySelector('[data-testid=craft-r_ra]').disabled; G.craft('r_ra'); out.fire = G.countItem('ration') - a; out.meat = G.countItem('meat') - m;
    S.loc = 'huiyao'; G.enterHere(); G.setTab('hy_apoth'); out.apoth = !!document.querySelector('[data-testid=craft-r_ra]') || !!document.querySelector('[data-testid=frec-r_ra]');
    return out;
  });
  check('[AC 12] 沒火不能烤；有營火、沒有行腳藥爐也能烤（生肉 −1、烤肉乾糧 +1）；藥爐面板不列烤肉', ac12.noFire === 0 && ac12.stove === 0 && ac12.btn && ac12.fire >= 1 && ac12.meat === -1 && !ac12.apoth, ac12);

  // ===== [AC 13] 舊存檔讀得進來；燒著的營火照剩餘時間繼續燒 =====
  await page.evaluate(RESET);
  await page.evaluate(() => { const G = window.SHL, S = G.state; S.loc = 'qingwu'; G.enterHere(); S.fire = true; S.fireUntil = S.t + 180; G.save();
    const w = JSON.parse(localStorage.getItem(G.SAVE_KEY)); delete w.state.recipes; delete w.state.furnace; delete w.state.wardUntil; localStorage.setItem(G.SAVE_KEY, JSON.stringify(w)); });
  await page.goto(base + 'index.html?fx=0');
  await page.waitForSelector('[data-testid=wild]');
  const ac13 = await page.evaluate(() => { const G = window.SHL, S = G.state; const r = { scene: S.scene, fire: S.fire, left: S.fireUntil - S.t, recipes: S.recipes.slice(), slots: S.furnace.slots.length, ward: S.wardUntil, label: document.querySelector('[data-testid=fire-left]').textContent };
    G._debug.passTime(2.5, { food: 0, fat: 0 }); r.after = S.fire; G._debug.passTime(1, { food: 0, fat: 0 }); r.out = !S.fire && S.log.some((l) => l.text === '營火熄了。'); return r; });
  check('[AC 13] 缺 recipes／furnace／wardUntil 的舊存檔讀得進來（開局 4 方、空投料格（DEV-CRAFT：存 5 格，依藥爐品級用前 3–5 格）、藥力 0）', ac13.scene === 'wild' && JSON.stringify(ac13.recipes) === JSON.stringify(['r_hp', 'r_ft', 'r_oil', 'r_anti']) && ac13.slots === 5 && ac13.ward === 0, ac13);
  check('[AC 13] 舊檔裡燒著的營火（剩 3 小時）照剩餘時間繼續燒：2.5 小時後還在、3 小時到就熄', ac13.fire && ac13.left === 180 && ac13.label === '營火・還能燒 3 小時' && ac13.after && ac13.out, ac13);
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0');
  await page.waitForSelector('[data-testid=town]');

  // ===== FIX-SURV 野外活得下去：起手行囊 10 格、舊檔補格、驛站行商常備金創藥水、露宿睡到天亮 =====
  const fsBag = await page.evaluate(() => { const G = window.SHL, S = G.state; return { len: S.pack.length, bag: S.equip.bag.base, cap: G.bagCap(), cloth: window.SHL_DATA.BASES.bag_cloth.cap, travel: window.SHL_DATA.BASES.bag_travel.cap, items: S.pack.filter(Boolean).map((x) => x.k + x.n).join(',') }; });
  // UI-D：行囊固定 25 格，包只加負重上限（粗布 +6、行旅皮囊 +12）
  check('[FIX-SURV] 平民開局粗布小包（UI-D：行囊固定 25 格、負重 +6）、金創藥水 ×2 與乾餅 ×2 照舊；行旅皮囊負重 +12（買大包仍比較能背）', fsBag.bag === 'bag_cloth' && fsBag.len === 25 && fsBag.cap === 25 && fsBag.cloth === 6 && fsBag.travel === 12 && fsBag.items === 'pot_hp2,bread2', fsBag);
  await page.evaluate(() => { const G = window.SHL, S = G.state; G._debug.addItem({ k: 'wood', n: 3 }); G.save(); const w = JSON.parse(localStorage.getItem(G.SAVE_KEY)); w.state.pack = w.state.pack.slice(0, 6); localStorage.setItem(G.SAVE_KEY, JSON.stringify(w)); });
  await page.goto(base + 'index.html?fx=0');
  await page.waitForSelector('[data-testid=town]');
  const fsOld = await page.evaluate(() => { const S = window.SHL.state; return { len: S.pack.length, items: S.pack.filter(Boolean).map((x) => x.k + x.n).join(',') }; });
  check('[FIX-SURV] 舊檔（粗布小包只存 6 格）讀進來補成 25 格（UI-D），原本的東西都在', fsOld.len === 25 && fsOld.items === 'pot_hp2,bread2,wood3', fsOld);
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0');
  await page.waitForSelector('[data-testid=town]');
  const fsPed = await run(() => {
    const G = window.SHL, S = G.state, out = { days: [] };
    for (let d = 0; d < 8; d++) { const rows = S.shops.yz_peddler || []; out.days.push({ n: rows.length, pot: rows.filter((r) => r.it.k === 'pot_hp').map((r) => r.price + '×' + r.stock).join(',') }); G._debug.passTime(24, { food: 0, fat: 0 }); S.cold = 0; S.hp = G.maxHp(); }
    const kr = S.karma; kr.k = -150; kr.minK = -150; kr.tier = 'xiong'; S.silver = 100; S.loc = 'yizhan'; G.enterHere(); G.setTab('yz_peddler');
    const rows = G.shopRows(), i = rows.findIndex((r) => r.it.k === 'pot_hp'); out.tab = S.townTab; const c0 = G.countItem('pot_hp'), s0 = S.silver; if (i >= 0) { G.selectShop(i); G.buy(); } out.bought = G.countItem('pot_hp') - c0; out.paid = s0 - S.silver;
    return out;
  });
  check('[FIX-SURV] 驛站的天星行商天天有金創藥水（常備 11 兩、3 瓶；輪換貨仍 5 樣＋常備 4 樣：DEV-HAND 加麻布袋），連 8 日都在', fsPed.days.every((x) => x.pot === '11×3' && x.n === 9), fsPed.days);
  check('[FIX-SURV] 兇名照樣進得了驛站行商、買得到金創藥水（兇名加價）', fsPed.tab === 'yz_peddler' && fsPed.bought === 1 && fsPed.paid > 11, fsPed);
  const fsSleep = await run(() => {
    const G = window.SHL, S = G.state, out = {}; G._debug.forceWeather('clear'); S.loc = 'qingwu'; G.enterHere();
    const at = (d, h, m) => { S.t = (d - 1) * 1440 + h * 60 + (m || 0); return G.sleepInfo().hours; };
    out.h = { d17: at(40, 17), d20: at(40, 20), d2230: at(40, 22, 30), d2: at(40, 2), d9: at(40, 9), d1659: at(40, 16, 59) };
    // 黃昏 17:00 紮營、火燒得過天亮：一口氣睡到隔天 05:00，中途不醒
    S.t = (40 - 1) * 1440 + 17 * 60; S.fat = 60; S.cold = 0; S.food = 90; S.hp = G.maxHp(); S.combat = null; S.fire = true; S.fireUntil = S.t + 13 * 60; G.enterHere();
    const t0 = S.t; G.campSleep(); out.real = { dt: S.t - t0, clock: G.fmtClock(S.t), day: G.dayOf(S.t), log: (S.log.filter((l) => /^露宿/.test(l.text)).pop() || {}).text, fireOut: S.log.some((l) => l.text === '營火熄了。'), cold: S.cold };
    // 冬天 20:00、火只夠 8 小時：要 9 小時才到天亮，先提示差柴
    G._debug.forceWeather('clear'); S.combat = null; S.scene = 'wild'; S.t = (100 - 1) * 1440 + 20 * 60; S.fire = true; S.fireUntil = S.t + 8 * 60; G.enterHere(); out.winter = G.sleepInfo();
    return out;
  });
  check('[FIX-SURV] 露宿睡到天亮：17:00 睡 12 小時、20:00 睡 9 小時、22:30 睡 6.5 小時（都到 05:00）；02:00 最少睡 6 小時；白天 09:00 照舊 8 小時；16:59 離天亮超過 12 小時也是 8 小時',
    JSON.stringify(fsSleep.h) === JSON.stringify({ d17: 12, d20: 9, d2230: 6.5, d2: 6, d9: 8, d1659: 8 }), fsSleep.h);
  check('[FIX-SURV] 黃昏 17:00 有火露宿：一口氣睡到隔天 05:00（12 小時、火沒熄、寒意 0），日誌「露宿 12 小時，睡到 05:00」', fsSleep.real.dt === 720 && fsSleep.real.clock === '05:00' && fsSleep.real.day === 41 && /^露宿 12 小時，睡到 05:00/.test(fsSleep.real.log) && !fsSleep.real.fireOut && fsSleep.real.cold === 0, fsSleep.real);
  check('[FIX-SURV] 冬夜 20:00 火只剩 8 小時：睡到 05:00 要 9 小時，提示還差柴（以起床時刻算，不是固定 8 小時）', fsSleep.winter.hours === 9 && fsSleep.winter.short >= 1, fsSleep.winter);
  await ui(() => { const G = window.SHL, S = G.state; G._debug.forceWeather('clear'); S.t = (40 - 1) * 1440 + 20 * 60; S.loc = 'qingwu'; G.enterHere(); S.fire = true; S.fireUntil = S.t + 12 * 60; G.enterHere(); });
  const fsBtn = await page.evaluate(() => ({ txt: document.querySelector('[data-testid=act-sleep]').textContent, title: document.querySelector('[data-testid=act-sleep]').title }));
  check('[FIX-SURV] 露宿鈕寫起床時刻「睡到 05:00」；懸浮「睡到 05:00（9 小時）」', /睡到 05:00/.test(fsBtn.txt) && /睡到 05:00（9 小時）/.test(fsBtn.title), fsBtn);

  // ===== 2.3 四個新藥的效果 =====
  const med = await run(() => {
    const G = window.SHL, S = G.state, out = {}, use = (k) => { const i = S.pack.findIndex((x) => x && x.k === k); return G.useItem(i, false); };
    ['pot_zx', 'pill_zhang', 'dan_hc', 'soup_qh'].forEach((k) => G._debug.addItem({ k, n: 3 }));
    S.prof.yao.lv = 40;
    S.hp = 10; use('dan_hc'); out.dan = S.hp - 10;
    S.hp = 10; use('pot_zx'); out.zxOut = S.hp - 10;
    S.cold = 50; S.food = 50; use('soup_qh'); out.soup = [S.cold, S.food];
    S.t = (40 - 1) * 1440 + 12 * 60; use('pill_zhang'); out.ward = S.wardUntil - S.t;
    // 戰鬥中：止血散解除流血；祛瘴丸解毒；藥力內沼蛭的毒咬不入體
    S.loc = 'fuzhao'; G.enterHere(); G._debug.startCombat(['leech'], { type: 'wild', node: 'fuzhao' }); const c = S.combat;
    c.bleed = 3; S.hp = 30; const acts = G.combatActions(); out.inBar = acts.some((a) => a.id === 'item:pot_zx' && !a.disabled) && acts.some((a) => a.id === 'item:pill_zhang' && !a.disabled);
    G.useItem(S.pack.findIndex((x) => x && x.k === 'pot_zx'), true); out.bleed = S.combat.bleed; out.zxIn = S.hp - 30;
    c.poison = 3; G.useItem(S.pack.findIndex((x) => x && x.k === 'pill_zhang'), true); out.poison = S.combat.poison;
    return out;
  });
  check('2.3：回春丹 命 +60；止血散 命 +10（新藥不吃煉藥加成）；驅寒湯 寒意 −25、飽食 +10；祛瘴丸之後 4 小時防沼毒', med.dan === 60 && med.zxOut === 10 && JSON.stringify(med.soup) === '[25,60]' && med.ward === 240, med);
  check('2.3：戰鬥中止血散、祛瘴丸在行動列；止血散解除玩家流血、命 +10；祛瘴丸解毒', med.inBar && med.bleed === 0 && med.zxIn === 10 && med.poison === 0, med);
  const ward = await run(() => {
    const G = window.SHL, S = G.state, out = {};
    S.loc = 'fuzhao'; G.enterHere(); G._debug.startCombat(['leech'], { type: 'wild', node: 'fuzhao' });
    const e = S.combat.enemies[0]; e.pi = window.SHL_DATA.ENEMIES.leech.pat.indexOf('poison'); e.intent = { k: 'poison', range: [3, 5] }; S.hp = 200;
    const hit = () => { S.combat.poison = 0; S.combat.defend = false; for (let i = 0; i < 20 && !S.combat.poison; i++) { e.intent = { k: 'poison', range: [3, 5] }; e.hp = 999; G.combatAction('wait'); if (!S.combat) break; S.hp = 200; } return S.combat ? S.combat.poison : -1; };
    S.wardUntil = S.t + 240; out.warded = hit();
    out.wardLog = S.log.some((l) => /藥力還在/.test(l.text));
    S.wardUntil = 0; out.open = hit();
    return out;
  });
  check('2.3：祛瘴丸藥力內，沼蛭毒咬不入體；藥力退了照常中毒', ward.warded === 0 && ward.wardLog && ward.open > 0, ward);

  // ===== 2.1／3／4.1 城鎮販售 =====
  const shops = await run(() => {
    const G = window.SHL, S = G.state, rows = (bid) => (S.shops[bid] || []).filter((r) => r.it.k !== 'eq').map((r) => r.it.k + ':' + r.price);
    const out = { hyM: rows('hy_market'), dyM: rows('dy_market'), yz: rows('yz_peddler'), hyA: rows('hy_apoth'), dyA: rows('dy_apoth') };
    S.loc = 'huiyao'; G.enterHere(); G.setTab('hy_apoth'); const i = G.shopRows().findIndex((r) => r.it.k === 'stove'); G.selectShop(i); const s0 = S.silver; G.buy(); out.bought = G.countItem('stove'); out.paid = s0 - S.silver;
    G.setTab('hy_inn'); const w0 = G.countItem('wood'), s1 = S.silver; G.service('wood'); out.inn = [G.countItem('wood') - w0, s1 - S.silver];
    S.loc = 'duyin'; G.enterHere(); G.setTab('dy_inn'); const w1 = G.countItem('wood'); G.service('wood'); out.inn2 = G.countItem('wood') - w1;
    return out;
  });
  check('3／4.1：天星分號、關市、行商有賣柴（1 兩）與火折子（2 兩）', ['hyM', 'dyM', 'yz'].every((k) => shops[k].includes('wood:1') && shops[k].includes('tinder:2')), shops);
  check('2.1：回春藥鋪、渡陰關藥攤賣行腳藥爐 45 兩，買得到（佔 1 格）', shops.hyA.includes('stove:45') && shops.dyA.includes('stove:45') && shops.bought === 1 && shops.paid > 0, shops);
  check('3：兩間客棧賣柴 1 兩 1 根', shops.inn[0] === 1 && shops.inn[1] === 1 && shops.inn2 === 1, shops);

  // ===== 截圖：野外有火的行動列＋藥爐預覽、傷兵帳藥爐、客棧買柴、「風險」標籤 =====
  await ui(() => { const G = window.SHL, S = G.state; S.loc = 'qingwu'; G.enterHere(); G._debug.addItem({ k: 'stove', n: 1 }); G._debug.addItem({ k: 'wood', n: 6 }); G._debug.addItem({ k: 'tinder', n: 1 }); ['herb_zx', 'leaf_qx', 'vine_du', 'leech_gland', 'blood_moss', 'meat'].forEach((k) => G._debug.addItem({ k, n: 3 })); S.recipes.push('r_hc', 'r_qh'); G.lightFire(); G.addWood(2); G.furnaceFill('r_hc'); });
  check('5.3：野外藥爐面板列出已會的方子（開局 4 方＋已學 2 方），預覽回春丹', (await page.$$('[data-testid^=frec-]')).length === 6 && /回春丹/.test(await txt('fpreview')));
  await shot(page, 'devcamp-05-wild-actions-fire-furnace.png');
  await ui(() => { const G = window.SHL, S = G.state; S.loc = 'poxiao'; G.enterHere(); G.setTab('px_medic'); G._debug.addItem({ k: 'herb_zx', n: 2 }); G.furnaceFill('r_hp'); });
  await shot(page, 'devcamp-06-furnace-medic.png');
  await ui(() => { const G = window.SHL, S = G.state; S.loc = 'huiyao'; G.enterHere(); G.setTab('hy_inn'); });
  check('3：客棧有「買柴」', await has('inn-wood'));
  await shot(page, 'devcamp-07-inn-wood.png');
  // 用字：單獨當標籤的「險」改「風險」（荒野、地城標頭）；檔位字不變
  const heads = await run(() => {
    const G = window.SHL, S = G.state, D = window.SHL_DATA, out = {};
    Object.keys(D.WILDS).concat(Object.keys(D.DUNGEONS)).forEach((id) => { S.known[id] = true; S.combat = null; S.loc = id; G.enterHere(); const h = document.querySelector('[data-testid=head-risk]'); out[id] = h.textContent; });
    return out;
  });
  check('用字：荒野、地城標頭一律「風險 X」（低／中／高／極高不變），畫面沒有單獨的「險 」標籤', Object.values(heads).every((t) => /^風險 (低|中|高|極高)$/.test(t)), heads);
  await ui(() => { const G = window.SHL, S = G.state; S.known.liekou = true; S.loc = 'liekou'; G.enterHere(); });
  await shot(page, 'devcamp-08-risk-label-dungeon.png');
  await ui(() => { const G = window.SHL, S = G.state; S.loc = 'fuzhao'; G.enterHere(); });
  await shot(page, 'devcamp-09-risk-label-wild.png');

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
