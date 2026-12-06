/* 《山海錄》DEV-UI2-e 鍛爐、符案、灶、皮架的工作台與動畫 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devui2e.js [--shots]
 *   --shots  另存 1280×720 JPEG 至 docs/evidence/shots-devui2e-1201/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-UI2.md 第 6 節（6.2 步驟、6.3 器具的畫、6.4 重播、6.5 配置差異、6.6 入口）、2.5 製作的現況、9.2 testid 保留、
 *       第 12 節驗收 4（規則不變）、5（動畫）、6（重播一致）、第 14 節待驗算 1（點幾下）、7（效能）；定案 Q1–Q9 甲。
 * 這一套不帶 bp=flat：真的點卡、點材料、拖材料。規則比對原本用 ?bp=0（舊浮層）對新工作台；DEV-UI2-f 拿掉 bp=0，改成對拿掉前記下的指紋。
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { hash: HREC, tap } = require('./lib-bp'); // DEV-UI2-f：結算指紋
const { frameOk, frameTxt } = require('./lib-frames');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devui2e-1201');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261201;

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
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function shot(page, name) {
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.mouse.move(1270, 715);
  await page.evaluate(() => document.querySelectorAll('.feel-banner, .gdn-banner, [data-testid=guide-toast]').forEach((e) => e.remove()));
  await page.screenshot({ path: path.join(SHOTS, name), type: 'jpeg', quality: 78 });
}

// 四種工作台：在哪、開的鈕、技能、浮層的值、一次成（照圖譜）與一次敗（打壞、廢符、燒過頭、鞣壞）的點法
const KINDS = {
  duan: { name: '鍛爐', bid: 'hy_smith', open: 'btn-open-forge', ov: 'forge', total: 3.0, segs: { 0.2: 'feed', 0.7: 'heat', 1.5: 'hammer', 2.2: 'quench', 2.8: 'out' }, verb: '打', unit: '件',
    give: 'give("ore_fe", 14); give("pig_iron", 2); give("veg_oil", 1);', drag: 'pig_iron', click: 'ore_fe',
    ok: ['frec-p_blade_short'], bad: ['fpick-free', 'btn-fclear', ...Array(8).fill('fherb-ore_fe'), 'flead-water'], prod: 'eq' },
  fu: { name: '符案', bid: 'hy_shrine', open: 'btn-open-fu', ov: 'fu', total: 2.8, segs: { 0.15: 'feed', 0.6: 'ink', 1.5: 'brush', 2.2: 'lift', 2.6: 'out' }, verb: '畫', unit: '張',
    give: 'give("huangzhi", 10); give("zhusha", 14); give("ye_vine", 8); give("ink", 8);', drag: 'zhusha', click: 'huangzhi',
    ok: ['frec-r_dingpo'], bad: ['btn-fclear', 'fherb-huangzhi', 'fherb-ye_vine', 'flead-mo'], prod: 'fu_dingpo' },
  peng: { name: '灶', bid: 'hy_inn', open: 'inn-stove', ov: 'cook', total: 2.5, segs: { 0.2: 'feed', 0.6: 'fire', 1.4: 'cook', 2.3: 'out' }, verb: '做', unit: '鍋',
    give: 'give("meat", 14); give("ginger", 2);', drag: 'ginger', click: 'meat',
    ok: ['frec-r_ra'], bad: ['btn-fclear', ...Array(8).fill('fherb-meat'), 'flead-none', 'fmethod-kao'], prod: 'ration' },
  pi: { name: '皮架', bid: 'hy_leather', open: 'btn-open-leather', ov: 'leather', total: 2.6, segs: { 0.2: 'feed', 0.8: 'brush', 1.7: 'scrape', 2.4: 'out' }, verb: '做', unit: '件',
    give: 'give("leather_t", 14); give("salt", 8); give("sinew", 1);', drag: 'sinew', click: 'leather_t',
    ok: ['frec-v_boots', 'flead-salt', 'fmethod-sheng'], bad: ['frec-v_leather', ...Array(6).fill('fherb-leather_t'), 'flead-salt', 'fmethod-shu'], prod: 'eq' },
};

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, BN = window.SHL_BENCH, CR = G.Craft; let S = G.state;'
  + 'const give = (k, n, q) => G._debug.addItem(q ? { k, n, q } : { k, n });'
  + 'const q = (t) => document.querySelector("[data-testid=\\"" + t + "\\"]");'
  + 'const LC = () => K.HOOKS.lastCraft;'
  + 'const packDom = () => document.querySelector("#col-left").innerHTML.length + ":" + Array.from(document.querySelectorAll("#col-left .n")).map((e) => e.textContent).join(",");'
  + 'const logDom = () => q("log").textContent;'
  + 'const guild = () => { window.SHL_ROUTE.ensure(); S.ident.guilds.honglu = { rank: 1, since: 1, feats: [] }; S.ident.guilds.pijiang = { rank: 1, since: 1, feats: [] };'
  + '  ["v_leather", "v_boots", "v_belt"].forEach((r) => { if (!CR.knownList("pi").includes(r)) CR.knownList("pi").push(r); }); if (!CR.knownList("fu").includes("r_dingpo")) CR.knownList("fu").push("r_dingpo"); };'
  + 'const town = (bid) => { G.setOverlay(null); S.overlay = null; S.pack = S.pack.map(() => null); S.silver = 300; S.food = 80; S.fat = 10; S.loc = D.BUILDINGS[bid].place; K.enterNode(S.loc); S.t = Math.floor(S.t / 1440) * 1440 + 600; guild(); G.setTab(bid); };'; // UI-D：進門的圖示環就是首頁，不收（收起＝出門）
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');
// UI-D：工作台分三步（不在這一步的鈕 display:none）：先翻到它所在的那一步；不在工作台的鈕（入口卡）走掌櫃圖示環
const STEPTO = (t) => { const BN = window.SHL_BENCH, vis = () => { const e = document.querySelector('[data-testid="' + t + '"]'); return !!e && e.getClientRects().length > 0; }; if (vis() || !document.querySelector('.bench')) return; BN.act('step:-2'); for (let i = 0; i < 2 && !vis(); i++) BN.act('step:1'); };
const click = async (page, tid) => { await page.evaluate(STEPTO, tid); return tap(page, tid); };
const COVER = `const out = []; document.querySelectorAll('.bench button, .bench [data-a]').forEach((el) => {
  const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
  const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!h || !(el === h || el.contains(h))) out.push(el.getAttribute('data-testid') || el.textContent.trim().slice(0, 8)); }); return out;`;
const DUPS = `const c = {}; document.querySelectorAll('[data-testid]').forEach((e) => { const t = e.getAttribute('data-testid'); c[t] = (c[t] || 0) + 1; }); return Object.keys(c).filter((t) => c[t] > 1);`;

async function open(browser, base, qs) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  page.errs = [];
  page.on('console', (m) => { if (m.type() === 'error') page.errs.push(m.text()); });
  page.on('pageerror', (e) => page.errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0' + (qs || ''));
  await page.waitForSelector('[data-testid=town]');
  await ev(page, 'G._debug.calmWx(true); G._debug.forceWeather("clear"); try { localStorage.removeItem("shl-bench"); } catch (e) {} BN && BN._t.setMode("full"); return true;');
  return page;
}
// 打開這一種工作台（點建築首頁那張卡＝原本那顆「打開」鈕）
async function openBench(page, sk) {
  const K0 = KINDS[sk];
  await ui(page, 'town("' + K0.bid + '"); ' + K0.give);
  await click(page, K0.open);
}
// 規則比對：同一串點擊做一次成、一次敗
async function twoCrafts(page, sk) {
  const K0 = KINDS[sk];
  await openBench(page, sk);
  for (const t of K0.ok) await click(page, t);
  await ev(page, 'G._debug.craftForce({ ruin: 0.99, up: 0.99, blast: 0.99, all: 0.5 }); return 1;');
  await click(page, 'btn-brew');
  const a = await ev(page, 'return JSON.parse(JSON.stringify(LC() || null));');
  const cardA = await ev(page, 'return !!q("bench-result");');
  for (const t of K0.bad) await click(page, t);
  await ev(page, 'G._debug.craftForce({ ruin: 0, up: 0.99, blast: 0.99, all: 0.5 }); return 1;');
  await click(page, 'btn-brew');
  const b = await ev(page, 'G._debug.craftForce(null); return JSON.parse(JSON.stringify(LC() || null));');
  const cardB = await ev(page, 'return { card: !!q("bench-result"), txt: q("bench-result") && q("bench-result").textContent };');
  const st = await ev(page, 'const x = JSON.parse(JSON.stringify(S)); delete x.overlay; delete x.meta.createdAt; return JSON.stringify(x);');
  return { a, b, st, cardA, cardB };
}
const diff = (a, b, p) => { if (JSON.stringify(a) === JSON.stringify(b)) return []; if (typeof a !== 'object' || !a || !b) return [p]; return Object.keys(Object.assign({}, a, b)).flatMap((k) => diff(a[k], b[k], p + '.' + k)).slice(0, 5); };

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const allErrs = [];

  // ================= 12-4 規則不變：同一個種子、同一串點擊，各做一成一敗（DEV-UI2-f：舊浮層 ?bp=0 拿掉了；期望值是拿掉前舊浮層與新工作台都算出的指紋） =================
  // 合併 v2 那條線（拿掉說書人、乞兒；S.listed 多記裝備列）以後存檔變了，舊面板已拿掉無法再算：期望值重錄，只防之後的回歸
  // DEV-FOLK2：多了 32 個職位（沒有姓名的人改成有名字的人），整個 state 裡的 S.world.np（seats、各鎮 latent、next）、S.world.people、S.world.chron（與存檔的人名冊）跟著變，期望值重錄；
  // 把這三塊拿掉之後跟改之前（cc8d8e3）逐位一樣（九尾樓那一件另有 S.world.renlu.qlw 的 pid 往後挪 32）
  // UI-D：行囊固定 25 格（多 15 個空格）、S.hand 不再由右上「對路人下手」鈕順手建出來：期望值重錄（同 devui2b 逐項比過；改前 ff78abe2:69634／50c6c88b:68999／2812ec5f:68972／cc104eba:69512）
  // 2026-12-06 鎮上只有斜視角：斜視角的早市一直開著（S.folk、shops／listed 的 hy_butcher／hy_veg／hy_fish、三個實體化的居民 people 82–84），開場說明也換成斜視角那句；
  //   跟 344b2f2 逐項比過只差這些，期望值重錄（改前 da1ae4eb:69610／15313e7a:68975／1f843fe2:68948／3b8fb1bd:69488）
  const FP = { duan: '29d090b9:71201', fu: 'a9339a16:70566', peng: '98f2f5e8:70539', pi: 'caefdb71:71079' };
  for (const sk of Object.keys(KINDS)) {
    const K0 = KINDS[sk];
    const pNew = await open(browser, base, '&fx=0');
    const rNew = await twoCrafts(pNew, sk);
    check('[12-4] ' + K0.name + '：同一串點擊（一成一敗）結算後的狀態跟舊浮層（bp=0，UI2-f 拿掉前記下的指紋 ' + FP[sk] + '）完全相同', HREC(rNew.st) === FP[sk], HREC(rNew.st));
    const A = rNew.a, B = rNew.b;
    const failOk = sk === 'fu' ? B && B.out && B.out.name === '廢符' && !B.rid : B && B.ruined;
    check('[6.4] ' + K0.name + '：HOOKS.lastCraft 記了技能、器具、投料、' + '引、工法、成品；第二次確實失敗（' + (sk === 'fu' ? '廢符' : '打壞類') + '）', A && A.sk === sk && A.station && A.station.src === 'bld' && A.input.length && A.lead && A.method && A.out && A.out.name && !A.ruined && A.n + 1 === B.n && failOk, { a: A && [A.sk, A.out && A.out.name, A.ruined, A.rid], b: B && [B.out && B.out.name, B.ruined, B.rid] });
    check('[6.4] ' + K0.name + '：fx=0 按下去直接是結果卡；失敗的那張寫出原因', rNew.cardA && rNew.cardB.card && (sk === 'fu' ? /廢符/.test(rNew.cardB.txt) && /畫壞了/.test(rNew.cardB.txt) : /沒拿捏好|沒顧好|不夠勻/.test(rNew.cardB.txt)), rNew.cardB);
    if (WANT_SHOTS) await shot(pNew, 'devui2e-' + sk + '-05b-fail-result.jpg');
    allErrs.push(...pNew.errs);
    await pNew.close();
  }

  // ================= 6.1 版面、Q9 拖與點、6.5 配置差異 =================
  const page = await open(browser, base, '&fx=0');
  for (const sk of Object.keys(KINDS)) {
    const K0 = KINDS[sk];
    await openBench(page, sk);
    const L1 = await ev(page, `const qs = [0, 1, 2].map((i) => { BN.act('step:' + (i ? 1 : -2)); return q('bench-q').textContent; }); BN.act('step:-2'); const steps = q('bench-steps').textContent; // UI-D：三步，各步的問題；量位置時先翻到那一步
      const cc = document.querySelector('#col-center').getBoundingClientRect(), box = (t) => { (${STEPTO})(t); const e = q(t); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left - cc.left), Math.round(r.top - cc.top), Math.round(r.width), Math.round(r.height)]; };
      const hit = (t) => { const e = q(t); if (!e) return false; const r = e.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && (h === e || e.contains(h)); };
      const rc = document.querySelector('.bench .bn-recs').getBoundingClientRect();
      return { ov: S.overlay, wrap: box('overlay-${K0.ov}'), canvas: box('bench-canvas'), mats: box('bench-mats'), slot: box('fslot-0'), side: q('bench-mats') && box('btn-brew'), fout: box('fout'), recTop: (BN.act('step:-2'), Math.round(document.querySelector('.bench .bn-recs').getBoundingClientRect().top - cc.top)), steps, qs,
        head: hit('bld-name'), crumb: q('bp-crumb') && q('bp-crumb').textContent, log: hit('log'), cards: document.querySelectorAll('.bpcard').length, oldOv: !!document.querySelector('.overlay:not(.bench)'),
        leads: document.querySelectorAll('.bench [data-testid^=flead-]').length, methods: document.querySelectorAll('.bench [data-testid^=fmethod-]').length, taste: document.querySelectorAll('.bench [data-testid^=taste-]').length, free: !!q('fpick-free'),
        cover: [0, 1, 2].flatMap((i) => { BN.act('step:' + (i ? 1 : -2)); return (() => { ${COVER} })(); }), dups: (() => { ${DUPS} })(), _: BN.act('step:-2') };`);
    const pk = sk === 'duan' || sk === 'pi';
    check('[6.1 Q8] ' + K0.name + '：中欄整頁（主體 140–636），器具的畫 360×240 在正中；左材料、右這一爐（' + (pk ? '圖樣在最上面' : '圖譜在下面') + '）',
      L1.ov === K0.ov && L1.wrap && Math.abs(L1.wrap[1] - 140) <= 1 && L1.wrap[3] === 496 && L1.canvas && L1.canvas[2] === 360 && L1.canvas[3] === 240 && L1.mats && L1.canvas[0] > L1.mats[0] && L1.side && L1.side[0] > L1.canvas[0] + 360 && L1.fout && (pk ? L1.recTop < L1.canvas[1] : L1.recTop > L1.canvas[1] + 240), L1);
    // UI-D：狀態列 bp-stat 拿掉（SPEC-UI-D）
    check('[6.1 Q8] ' + K0.name + '：標頭、麵包屑「› ' + K0.name + '」、日誌都在而且沒被蓋住；底下不再畫首頁卡；不是舊浮層', L1.head && L1.crumb === '› ' + K0.name && L1.log && L1.cards === 0 && !L1.oldOv, L1);
    // UI-D：步驟列改成三步「{verb}什麼？」→「放哪塊料？」→「就這樣{verb}？」（淬火、工法是第 2 步的選填小鈕）
    check('[6.2] ' + K0.name + '：步驟列三步（' + K0.verb + '什麼？／放哪塊料？／就這樣' + K0.verb + '？）', L1.qs.join('|') === K0.verb + '什麼？|放哪塊料？|就這樣' + K0.verb + '？' && L1.steps.indexOf(K0.verb + '什麼？') >= 0, L1.qs);
    const diffOk = { duan: L1.taste === 0 && L1.free && L1.methods === 3 && L1.leads === 4, fu: L1.taste === 0 && !L1.free && L1.methods === 1 && L1.leads === 2, peng: L1.taste > 0 && !L1.free && L1.methods === 4 && L1.leads === 5, pi: L1.taste === 0 && L1.free && L1.methods === 2 && L1.leads === 3 }[sk];
    check('[6.5] ' + K0.name + '：配置照技能表（noTaste 不畫「嚐」、pickRecipe 有「自由做／不選」、引與工法的數目）', diffOk, { taste: L1.taste, free: L1.free, m: L1.methods, l: L1.leads });
    check('[9.2] ' + K0.name + '：每一顆鈕都點得到；整頁 testid 不重複', !L1.cover.length && !L1.dups.length, { cover: L1.cover, dups: L1.dups });
    await shot(page, 'devui2e-' + sk + '-01-empty.jpg');
    // Q9：點一下放一件、從行囊拖到器具上、從材料列拖到指定的格
    if (sk === 'duan' || sk === 'pi') await click(page, sk === 'duan' ? 'fpick-free' : 'frec-v_boots');
    if (sk === 'pi') await click(page, 'btn-fclear');
    await click(page, 'fherb-' + K0.click);
    const c1 = await ev(page, 'return { s0: q("fslot-0").getAttribute("data-k") + ":" + q("fslot-0").getAttribute("data-n"), ico: !!q("fslot-0").querySelector(".px") };');
    const pk2 = await ev(page, 'return S.pack.findIndex((x) => x && x.k === "' + K0.drag + '");');
    await page.dragAndDrop('[data-testid=pack-' + pk2 + ']', '[data-testid=bench-canvas]');
    const c2 = await ev(page, 'return Array.from(document.querySelectorAll(".bench .bn-slot[data-k]")).map((e) => e.getAttribute("data-k")).join();');
    check('[Q9] ' + K0.name + '：點材料放一件（格裡有圖示、數量）；從行囊拖到器具畫上放進下一格', c1.s0 === K0.click + ':1' && c1.ico && c2.split(',').includes(K0.drag), { c1, c2 });
    await click(page, 'btn-fclear');
    for (const t of K0.ok) await click(page, t);
    if (sk === 'duan') await click(page, 'flead-water');
    await shot(page, 'devui2e-' + sk + '-02-filled.jpg');
  }

  // ---- 6.5 鍛爐的落款、皮架的硝皮：在工作台裡、testid 唯一，首頁卡上不再有 ----
  await ui(page, 'town("hy_smith")');
  const sg0 = await ev(page, 'return document.querySelectorAll("[data-testid=btn-forge-sign]").length;');
  await click(page, 'btn-open-forge');
  const sg1 = await ev(page, 'const b = q("btn-forge-sign"); return { n: document.querySelectorAll("[data-testid=btn-forge-sign]").length, inBench: !!(b && b.closest(".bench")), t: b && b.textContent };');
  await click(page, 'btn-forge-sign');
  const sg2 = await ev(page, 'return q("btn-forge-sign").textContent;');
  check('[6.5] 落款開關 btn-forge-sign 搬進鍛爐工作台（首頁卡上沒有），只有一顆，點了照舊切換', sg0 === 0 && sg1.n === 1 && sg1.inBench && sg1.t !== sg2 && /落款/.test(sg2), { sg0, sg1, sg2 });
  await ui(page, 'town("hy_leather"); give("hide", 3); S.ident.guilds.pijiang.rank = 1; if (!S.ident.skills) S.ident.skills = []');
  const tn0 = await ev(page, 'return { home: document.querySelectorAll("[data-testid=btn-tan]").length, skill: window.SHL_ROUTE.hasSkill("pj_tan") };');
  await click(page, 'btn-open-leather');
  const tn1 = await ev(page, 'const b = q("btn-tan"); return { n: document.querySelectorAll("[data-testid=btn-tan]").length, inBench: !!(b && b.closest(".bench")), dis: b && b.disabled, hide: K.countItem("hide"), lt: K.countItem("leather_t") };');
  if (tn1.n && !tn1.dis) await click(page, 'btn-tan');
  const tn2 = await ev(page, 'return { hide: K.countItem("hide"), lt: K.countItem("leather_t"), ov: S.overlay };');
  check('[6.5] 硝皮 btn-tan 搬進皮架工作台（首頁卡上沒有），只有一顆；點了照舊：獸皮 −3、熟皮 +1，工作台還開著', tn0.home === 0 && tn1.n === 1 && tn1.inBench && tn2.hide === tn1.hide - 3 && tn2.lt === tn1.lt + 1 && tn2.ov === 'leather', { tn0, tn1, tn2 });

  // ---- 6.5 鍛爐還沒入會：整頁照開、畫面蓋灰、寫原因（不寫地點），給一顆連到行會子頁的鈕 ----
  await ui(page, 'town("hy_smith"); delete S.ident.guilds.honglu');
  await click(page, 'btn-open-forge').catch(() => {});
  await ui(page, 'G.openCraft("duan")');
  const lk = await ev(page, 'const o = q("bench-off"); return { ov: S.overlay, off: o && o.textContent, guild: !!q("bench-guild"), brew: q("btn-brew").disabled, canvas: !!q("bench-canvas") };');
  await click(page, 'bench-guild');
  const lk2 = await ev(page, 'return { ov: S.overlay, sub: !!document.querySelector(".bpov[data-testid=overlay-route]") };');
  check('[6.5] 還沒入洪爐會：鍛爐整頁照開、蓋灰寫「要洪爐會匠徒以上才能用爐」（不寫到哪入會），「打」反灰；「洪爐會・入會」鈕開行會子頁', lk.ov === 'forge' && lk.canvas && /匠徒以上才能用爐/.test(lk.off) && !/石記鐵鋪或軍械坊/.test(lk.off) && lk.guild && lk.brew && lk2.ov === 'route' && lk2.sub, { lk, lk2 });
  if (WANT_SHOTS) { await ui(page, 'town("hy_smith"); delete S.ident.guilds.honglu; G.openCraft("duan")'); await shot(page, 'devui2e-duan-06-locked.jpg'); }
  allErrs.push(...page.errs);
  await page.close();

  // ================= 6.6 入口：建築卡、野外營火與行腳鍋、符筆匣、立體場景的火塘選單都開同一個畫面 =================
  const pe = await open(browser, base, '&fx=0');
  const ent = {};
  for (const sk of Object.keys(KINDS)) { await openBench(pe, sk); ent[sk] = await ev(pe, 'return { ov: S.overlay, bench: !!document.querySelector(".bench[data-testid=overlay-' + KINDS[sk].ov + '] [data-testid=bench-canvas]") };'); }
  await ui(pe, 'G.setOverlay(null); S.overlay = null; S.pack = S.pack.map(() => null); S.loc = "qingwu"; K.enterNode("qingwu"); give("tinder", 1); give("wood", 6); give("meat", 4); G.lightFire(); S.fireUntil = S.t + 24 * 60');
  await click(pe, 'btn-open-cook');
  ent.fire = await ev(pe, 'return { ov: S.overlay, bench: !!q("bench-canvas"), kind: CR.station("peng").id, scene: S.scene };');
  await click(pe, 'frec-r_ra');
  await shot(pe, 'devui2e-peng-07-wild-fire.jpg');
  await ui(pe, 'G.setOverlay(null); S.overlay = null; give("pot_walk", 1); give("ginger", 3)');
  await click(pe, 'btn-open-cook');
  await click(pe, 'fmethod-zhu');
  ent.pot = await ev(pe, 'return { ov: S.overlay, bench: !!q("bench-canvas"), kind: CR.station("peng").id };');
  await click(pe, 'fherb-ginger'); await click(pe, 'fherb-ginger'); await click(pe, 'fherb-meat');
  await shot(pe, 'devui2e-peng-08-wild-pot.jpg');
  await ui(pe, 'G.setOverlay(null); S.overlay = null; give("fubi", 1); give("huangzhi", 2); give("zhusha", 3); give("ye_vine", 2); give("ink", 2); guild()');
  await click(pe, 'btn-open-fu');
  ent.fubi = await ev(pe, 'return { ov: S.overlay, bench: !!q("bench-canvas"), kind: CR.station("fu").id, scene: S.scene };');
  await click(pe, 'frec-r_dingpo');
  await shot(pe, 'devui2e-fu-08-wild-fubi.jpg');
  check('[6.6] 建築卡（鍛爐、符案、客棧的灶、皮架）、野外的營火與行腳鍋（btn-open-cook）、符筆匣（btn-open-fu）都開同一個整頁工作台', ['duan', 'fu', 'peng', 'pi'].every((k) => ent[k].bench && ent[k].ov === KINDS[k].ov) && ent.fire.bench && ent.fire.kind === 'fire' && ent.fire.scene === 'wild' && ent.pot.bench && ent.pot.kind === 'pot_walk' && ent.fubi.bench && ent.fubi.kind === 'fubi', ent);
  // 傷兵帳的藥爐：背景是帳內，不是藥鋪的藥櫃（取畫布上藥櫃那一塊的顏色比）
  const px = 'const c = q("bench-canvas").getContext("2d").getImageData(8, 24, 1, 1).data; return [c[0], c[1], c[2]].join();';
  await ui(pe, 'G.setOverlay(null); S.overlay = null; S.loc = "huiyao"; K.enterNode("huiyao"); S.t = Math.floor(S.t / 1440) * 1440 + 600; G.setTab("hy_apoth"); G.openFurnace()');
  const bgA = await ev(pe, px);
  await ui(pe, 'G.setOverlay(null); S.overlay = null; S.loc = "poxiao"; K.enterNode("poxiao"); S.t = Math.floor(S.t / 1440) * 1440 + 600; G.setTab("px_medic"); G.openFurnace()');
  const bgM = await ev(pe, px);
  check('[UI2-d 交代] 傷兵帳的藥爐背景換成帳內（不再是藥鋪的藥櫃）', bgA !== bgM && bgA === '58,42,28', { apoth: bgA, medic: bgM });
  await shot(pe, 'devui2e-yao-09-medic.jpg');
  allErrs.push(...pe.errs);
  await pe.close();

  // ================= 6.4 重播：每一種演一次；演出中行囊與日誌沒變、演完才變；段落、長度、跳過、快、不演 =================
  const pf = await open(browser, base, '');
  for (const sk of Object.keys(KINDS)) {
    const K0 = KINDS[sk];
    await openBench(pf, sk);
    for (const t of K0.ok) await click(pf, t);
    if (sk === 'duan') await ev(pf, 'G._debug.craftForce({ ruin: 0.99, up: 0, grade: 0.99, all: 0.5 }); return 1;'); // 鍛爐這一件打出良品以上（品級的光）
    else await ev(pf, 'G._debug.craftForce({ ruin: 0.99, up: 0.99, all: 0.5 }); return 1;');
    const pre = await ev(pf, 'return { pack: packDom(), log: logDom(), n: LC() ? LC().n : 0, plays: BN.plays() };');
    await click(pf, 'btn-brew');
    const mid = await ev(pf, 'return { st: BN.state(), pack: packDom(), log: logDom(), n: LC().n, out: LC().out && LC().out.name, veil: !!q("bench-veil"), card: !!q("bench-result") };');
    check('[6.4] ' + K0.name + '：按「' + K0.verb + '」規則先算完（lastCraft 已記：' + mid.out + '），畫面在演；左欄行囊與日誌還是之前的樣子', mid.st.playing && mid.n === pre.n + 1 && mid.veil && !mid.card && mid.pack === pre.pack && mid.log === pre.log, { st: mid.st, same: mid.pack === pre.pack && mid.log === pre.log });
    const seen = {};
    for (const t of Object.keys(K0.segs)) { await ev(pf, 'BN._t.seek(' + t + '); return 1;'); seen[t] = await ev(pf, 'return BN.state().seg;'); }
    if (WANT_SHOTS) { const ts = Object.keys(K0.segs).map(Number); const pickT = [ts[1], ts[Math.floor(ts.length / 2)] + 0.25, ts[ts.length - 1]]; for (let i = 0; i < 3; i++) { await ev(pf, 'BN._t.seek(' + pickT[i] + '); return 1;'); await shot(pf, 'devui2e-' + sk + '-03' + 'abc'[i] + '-process.jpg'); } }
    check('[6.4] ' + K0.name + '：段落照規格（' + Object.values(K0.segs).join(' → ') + '）', Object.keys(K0.segs).every((t) => seen[t] === K0.segs[t]), seen);
    await ev(pf, 'BN._t.seek(0); BN._t.resume(); return 1;');
    await pf.waitForFunction(() => !window.SHL_BENCH.state().playing, null, { timeout: 9000 });
    const post = await ev(pf, 'return { st: BN.state(), pack: packDom(), log: logDom(), card: q("bench-result") && q("bench-result").textContent, name: q("bench-result-name") && q("bench-result-name").textContent, lc: LC().out.name, veil: !!q("bench-veil"), plays: BN.plays() };');
    check('[12-5] ' + K0.name + '：一次演 ' + K0.total + ' 秒 ±0.3（量播放的時鐘）', Math.abs(post.st.last.total - K0.total) < 0.01 && post.st.last.len >= K0.total && post.st.last.len < K0.total + 0.3, post.st.last.len);
    check('[6.4 12-6] ' + K0.name + '：演完才換——行囊、日誌更新，停在結果卡；卡上的名字跟 lastCraft 一樣；幕拿掉', post.pack !== pre.pack && post.log !== pre.log && post.name && post.name.indexOf(post.lc) === 0 && !post.veil && post.plays === pre.plays + 1, { card: post.card });
    const fr = post.st.last.frames.slice().sort((a, b) => a - b), med = fr[Math.floor(fr.length / 2)] * 1000;
    check('[14-7] ' + K0.name + '：演出的幀間隔中位數 ≤ 33ms（無頭 Chromium）', med <= 33, Math.round(med * 10) / 10 + 'ms，' + fr.length + ' 幀');
    await pf.waitForTimeout(250); await shot(pf, 'devui2e-' + sk + '-04-result.jpg');
    // 跳過：點一下（放開）100ms 內到結果卡；空白鍵；R＝再一次
    await pf.keyboard.press('r');
    const sk1 = await ev(pf, 'const a = BN.state().playing, t0 = performance.now(); q("bench-veil").dispatchEvent(new PointerEvent("pointerup", { bubbles: true })); return { a, dt: performance.now() - t0, b: BN.state().playing, card: !!q("bench-result"), n: LC().n };');
    await pf.keyboard.press('r');
    const sk2 = await ev(pf, 'return { a: BN.state().playing, n: LC().n };');
    await pf.keyboard.press(' ');
    const sk3 = await ev(pf, 'return { b: BN.state().playing, card: !!q("bench-result") };');
    check('[6.4 4.6] ' + K0.name + '：R＝再一' + K0.unit + '（同樣的料、引、工法）；點一下 100ms 內跳到結果卡、空白鍵也跳過', sk1.a && !sk1.b && sk1.card && sk1.dt < 100 && sk2.a && sk2.n === sk1.n + 1 && !sk3.b && sk3.card, { sk1, sk2, sk3 });
    // 快、不演
    await ev(pf, 'BN._t.setMode("fast"); return 1;'); await pf.keyboard.press('r');
    const fk = await ev(pf, 'return Object.assign(BN.state(), { p: BN.plays() });'); await pf.keyboard.press(' ');
    await ev(pf, 'BN._t.setMode("off"); return 1;'); await pf.keyboard.press('r');
    const off = await ev(pf, 'return { st: BN.state(), card: !!q("bench-result"), veil: !!q("bench-veil") };');
    await ev(pf, 'BN._t.setMode("full"); return 1;');
    const tgt = fk.p === 1 ? 2.5 : fk.p === 2 ? 1.3 : 0.8; // UI-D：RULES I6 第一次 ≈2.5 s、第二次 ≈1.3 s、第三次起 ≈0.8 s（各段照比例縮），「快」再 ×2
    check('[Q3] ' + K0.name + '：選單「快」播放 ×2、「不演」直接是結果卡', fk.playing && Math.abs(fk.k - fk.total / tgt * 2) < 1e-6 && !off.st.playing && off.card && !off.veil, { fk, off });
    // UI-D：首頁卡上的「再做」捷徑（bench-again-card、「上次：…」）拿掉（SPEC-UI-D）；改成：再開工作台停在第 3 步，按「再一…」
    await ui(pf, 'G.setOverlay(null); S.overlay = null; S.t = Math.floor(S.t / 1440) * 1440 + 600; S.fat = 10; S.food = 80'); // 前面做了五次、天色晚了：拉回白天（店開著）
    const ag0 = await ev(pf, 'return { n: LC().n };');
    await click(pf, K0.open);
    ag0.step = await ev(pf, 'return q("bench-steps").getAttribute("data-step");');
    await click(pf, 'bench-again');
    const ag1 = await ev(pf, 'return { ov: S.overlay, n: LC().n, playing: BN.state().playing };');
    await pf.keyboard.press(' ');
    check('[4.2] ' + K0.name + '：再開工作台：料還在、直接停在「就這樣' + K0.verb + '？」，「再一' + K0.unit + '」再' + K0.verb + '一' + K0.unit, ag0.step === '2' && ag1.ov === K0.ov && ag1.n === ag0.n + 1 && ag1.playing, { ag0, ag1 });
    await ev(pf, 'G._debug.craftForce(null); return 1;');
  }

  // ---- 失敗在過程裡看得出來：鍛爐打裂、符墨糊開、灶燒焦冒黑煙、皮架鞣壞的斑 ----
  const fails = {};
  for (const sk of Object.keys(KINDS)) {
    const K0 = KINDS[sk];
    await openBench(pf, sk);
    for (const t of K0.bad) await click(pf, t);
    await ev(pf, 'G._debug.craftForce({ ruin: 0, up: 0.99, all: 0.5 }); return 1;');
    await click(pf, 'btn-brew');
    const main = { duan: 1.8, fu: 1.9, peng: 1.9, pi: 2.0 }[sk];
    fails[sk] = await ev(pf, 'BN._t.seek(' + main + '); return { st: BN.state(), fail: LC().ruined || (LC().sk === "fu" && !LC().rid) };');
    await shot(pf, 'devui2e-' + sk + '-05a-fail-process.jpg');
    await ev(pf, 'BN._t.resume(); return 1;'); await pf.keyboard.press(' ');
    await ev(pf, 'G._debug.craftForce(null); return 1;');
  }
  const failVis = await ev(pf, `const L0 = { sk: 'duan', ruined: true, out: { grade: 'white' }, station: { grade: 'blue', src: 'bld', key: 'bld:hy_smith', id: 'forge' }, input: [], lead: 'water', method: 'xi' };
    const P = (L, t) => BN._t.stateAt({ L, t, segs: (() => { let a = 0; return D.BENCH[L.sk].segs.map((s) => { const o = { k: s.k, a, b: a + s.s }; a += s.s; return o; }); })() });
    return { duan: P(L0, 1.8).crack, duanOk: P(Object.assign({}, L0, { ruined: false }), 1.8).crack,
      fu: P(Object.assign({}, L0, { sk: 'fu', ruined: false, rid: null, station: { src: 'bld', key: 'bld:hy_shrine', id: 'fuan' }, lead: 'mo', method: 'miao' }), 2.7).blot,
      peng: P(Object.assign({}, L0, { sk: 'peng', station: { src: 'bld', key: 'bld:hy_inn', id: 'inn', grade: 'blue' }, lead: 'none', method: 'kao' }), 1.6).char,
      pi: P(Object.assign({}, L0, { sk: 'pi', station: { src: 'bld', key: 'bld:hy_leather', id: 'rack', grade: 'blue' }, lead: 'salt', method: 'shu' }), 2.0).blotch };`);
  check('[6.4] 失敗在過程裡就看得出：鍛爐打裂（裂紋）、符畫壞（墨糊開）、灶失手（焦黑、黑煙）、皮架鞣壞（斑）；成功的沒有', Object.values(fails).every((x) => x.fail && x.st.playing) && failVis.duan > 0 && !failVis.duanOk && failVis.fu > 0.5 && failVis.peng > 0 && failVis.pi > 0, { failVis, fails: Object.keys(fails).map((k) => [k, fails[k].fail, fails[k].st.seg]) });

  // ================= Q4 連做：只演第一次；打壞不停、材料不夠停 =================
  await openBench(pf, 'duan');
  await click(pf, 'fpick-free');
  await ev(pf, 'give("ore_fe", 20); K.commit(); return 1;'); for (let i = 0; i < 8; i++) await click(pf, 'fherb-ore_fe'); // 8 件才會有打壞的機率（規則：件數多於 6）
  await click(pf, 'flead-water');
  await ev(pf, 'G._debug.craftForce({ ruin: 0, up: 0.99, all: 0.5 }); return 1;');
  const b0 = await ev(pf, 'return { btn: q("bench-batch") && q("bench-batch").textContent, n: LC().n, plays: BN.plays(), pack: packDom(), t: S.t };');
  await click(pf, 'bench-batch');
  const b1 = await ev(pf, 'return { st: BN.state(), n: LC().n, pack: packDom(), h: (S.t - ' + b0.t + ') / 60 };');
  await pf.waitForFunction(() => !window.SHL_BENCH.state().playing, null, { timeout: 9000 });
  const b2 = await ev(pf, 'G._debug.craftForce(null); return { plays: BN.plays(), rows: Array.from(document.querySelectorAll("[data-testid^=bench-row-]")).map((e) => e.textContent), stop: q("bench-stop") && q("bench-stop").textContent };');
  const nb = +(/×(\d+)/.exec(b0.btn || '') || [0, 0])[1];
  check('[Q4] 鍛爐連打 ×' + nb + '：每件照規則各自結算（各 2 小時），只演第一件（演的時候行囊還沒變）；打壞不算停的理由，結果卡逐件列「打壞」', nb >= 3 && b1.n === b0.n + nb && b1.h === 2 * nb && b1.st.playing && b1.pack === b0.pack && b2.plays === b0.plays + 1 && b2.rows.length === nb && b2.rows.every((r) => /打壞/.test(r)) && !b2.stop, { b0: b0.btn, n: b1.n - b0.n, h: b1.h, rows: b2.rows, stop: b2.stop });
  await shot(pf, 'devui2e-duan-10-batch.jpg');
  await openBench(pf, 'fu');
  await click(pf, 'frec-r_dingpo');
  const f0 = await ev(pf, 'return { btn: q("bench-batch") && q("bench-batch").textContent, n: LC().n };');
  await ev(pf, 'give("zhusha", 1); return 1;'); // 讓材料剛好不整除：第二張起料就不夠，連畫照規則停
  await click(pf, 'bench-batch'); await pf.keyboard.press(' ');
  const f1 = await ev(pf, 'return { n: LC().n, rows: document.querySelectorAll("[data-testid^=bench-row-]").length, stop: q("bench-stop") && q("bench-stop").textContent };');
  // UI-D：連做標籤「連{verb}×{n}」沒空格
  check('[Q4] 符案連畫：照材料算張數、畫完停在總表（逐張列）', /連畫×\d/.test(f0.btn) && f1.n - f0.n === +(/×(\d+)/.exec(f0.btn)[1]) && f1.rows === f1.n - f0.n, { f0, f1 });

  // ================= 效能：切到工作台、放一件料（同步時間） =================
  const perf = {};
  for (const sk of Object.keys(KINDS)) {
    const K0 = KINDS[sk];
    perf[sk] = await ev(pf, `town("${K0.bid}"); ${K0.give} K.commit(); const t = []; for (let i = 0; i < 7; i++) { G.setOverlay(null); const t0 = performance.now(); G.openCraft("${sk}"); t.push(performance.now() - t0); }
      ${sk === 'duan' ? 'CR.pick("duan", "");' : ''} const a = []; for (let i = 0; i < 7; i++) { const t0 = performance.now(); CR.add("${sk}", "${K0.click}", 1); K.commit(); a.push(performance.now() - t0); CR.clear("${sk}"); }
      const m = (x) => x.sort((p, r) => p - r)[Math.floor(x.length / 2)]; return { open: Math.round(m(t) * 10) / 10, add: Math.round(m(a) * 10) / 10 };`);
  }
  check('[14-7] 切到工作台、放一件料：單一次操作的同步時間（中位數）≤ 60ms', Object.values(perf).every((p) => p.open <= 60 && p.add <= 60), perf);
  allErrs.push(...pf.errs);
  await pf.close();

  // ================= 立體場景（?art=3）：點火塘彈出的「烹食・配方」開的是同一個灶工作台；演出時的幀 =================
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const p3 = await ctx.newPage(); p3.errs = [];
    p3.on('pageerror', (e) => p3.errs.push(String(e)));
    await p3.addInitScript(() => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); });
    await p3.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0&art=3');
    await p3.waitForSelector('[data-testid=town]');
    for (let i = 0; i < 400; i++) { if ((await p3.evaluate(() => window.SHL_STAGE3D.status())) !== 'loading') break; await p3.waitForTimeout(40); }
    await ev(p3, 'G._debug.calmWx(true); S.t = Math.floor(S.t / 1440) * 1440 + 600; S.pack = S.pack.map(() => null); S.loc = "chishi"; S.townTab = null; S.overlay = null; S.scene = "wild"; K.emit(); give("wood", 6); give("tinder", 1); give("meat", 6); G.lightFire(); S.fireUntil = S.t + 24 * 60; K.emit(); return 1;');
    await p3.waitForTimeout(300);
    await click(p3, 'o3-fire'); await click(p3, 'o3m-cook'); await click(p3, 'btn-open-cook');
    const a3 = await ev(p3, 'const c = q("bench-canvas"), r = c.getBoundingClientRect(), h = document.elementFromPoint(r.left + 180, r.top + 200); return { ov: S.overlay, bench: !!c, top: !!h && !!h.closest(".bench"), kind: CR.station("peng").id };');
    check('[6.6] 立體場景：點火塘 → 「烹食・配方」→ 烹食鈕，開的就是同一個灶工作台（營火），整頁在最上面', a3.ov === 'cook' && a3.bench && a3.top && a3.kind === 'fire', a3);
    await click(p3, 'frec-r_ra');
    await shot(p3, 'devui2e-peng-09-art3.jpg');
    await click(p3, 'btn-brew');
    const fr3 = await p3.evaluate(() => new Promise((res) => { const fr = []; let last = performance.now(); const f = (t) => { fr.push(t - last); last = t; if (!window.SHL_BENCH.state().playing) return res(fr.slice(3)); requestAnimationFrame(f); }; requestAnimationFrame(f); }));
    const fo = frameOk(fr3);
    check('[14-7] 立體場景開著時演一鍋：' + frameTxt(fo) + '（lib-frames 的量法）', fo.ok, fo);
    allErrs.push(...p3.errs);
    await ctx.close();
  }

  // ================= 待驗算 1：四種各做一次要點幾下（從街上起；改前＝UI2-f 拿掉 bp=0 前實測的數、改後實測） =================
  const clicks = {};
  let talkOpened = 0;
  const count = async (qs, sk, steps, prep) => {
    const p = await open(browser, base, qs);
    await ui(p, 'G.setOverlay(null); S.overlay = null; S.pack = S.pack.map(() => null); ' + KINDS[sk].give + ' guild(); S.t = Math.floor(S.t / 1440) * 1440 + 600; K.enterNode(D.BUILDINGS["' + KINDS[sk].bid + '"].place); G.setTab(null); ' + (prep || ''));
    const p0 = await ev(p, 'return LC() ? LC().n : 0;');
    // UI-D：進門的圖示環就是首頁，不再收；工作台分三步：翻步（下一步／返回）也算一下
    const stp = () => ev(p, 'const e = q("bench-steps"); return e ? +e.getAttribute("data-step") : null;');
    let n = 0; for (const s of steps) { const d0 = await stp(); await p.evaluate(STEPTO, s); const d1 = await stp(); n += 1 + (d0 !== null && d1 !== null ? Math.abs(d1 - d0) : 0); await tap(p, s); }
    const got = await ev(p, 'return LC() ? LC().n : 0;') - p0;
    await p.close(); return { n, got };
  };
  for (const sk of Object.keys(KINDS)) {
    const K0 = KINDS[sk], steps = ['bld-' + K0.bid, 'ring-svc', K0.open].concat(K0.ok, ['btn-brew']); // UI-D：入口在掌櫃環的「服務」
    const before = { n: { duan: 4, fu: 4, peng: 4, pi: 6 }[sk], got: 1 }; // 舊浮層：點建築、「打開」、料、做（UI2-f 拿掉 bp=0 前實測）
    const after = await count('&fx=0', sk, steps);
    const again = await count('&fx=0', sk, ['bld-' + K0.bid, 'ring-svc', K0.open, 'bench-again'], 'G.setTab("' + K0.bid + '"); ' + (sk === 'fu' ? 'G.openCraft("fu"); CR.fill("fu", "r_dingpo");' : sk === 'duan' ? 'G.openCraft("duan"); CR.pick("duan", "p_blade_short");' : sk === 'peng' ? 'G.openCraft("peng"); CR.fill("peng", "r_ra");' : 'G.openCraft("pi"); CR.pick("pi", "v_boots"); CR.setLead("pi", "salt"); CR.setMethod("pi", "sheng");') + ' CR.brew("' + sk + '"); G.setOverlay(null); G.setTab(null);');
    clicks[sk] = { before: before.n, after: after.n, again: again.n, got: [before.got, after.got, again.got].join('/') };
  }
  console.log('INFO  待驗算 1（四種各做一次要點幾下，從街上起；會的圖譜、料夠）：' + JSON.stringify(clicks) + (talkOpened ? '（另有 ' + talkOpened + ' 次一進門對話面板自己打開、收起來不算）' : ''));
  // UI-D：入口多點一下環上的「服務」、工作台三步要翻兩次「下一步」（改後＝改前＋3）；再做捷徑卡拿掉：再開工作台（停在第 3 步）按「再一…」共 4 下
  check('[14-1] 四種各做一次：UI-D 後點的下數＝改前＋3（環「服務」、翻兩步），再做 4 下；每一次都真的做出東西', Object.values(clicks).every((c) => c.after === c.before + 3 && c.again === 4 && c.got === '1/1/1'), clicks);

  // ================= 截圖：器具的畫（鍛爐的品級對照、五種並排）、改前改後 =================
  if (WANT_SHOTS) {
    const pg = await open(browser, base, '&fx=0');
    const grid = async (name, items) => {
      await pg.evaluate(([items]) => {
        const box = document.createElement('div'); box.id = 'grid'; box.style.cssText = 'position:fixed;left:0;top:0;width:1280px;height:720px;background:#131210;z-index:9999;display:flex;flex-wrap:wrap;gap:14px 16px;padding:30px 34px;box-sizing:border-box;align-content:flex-start';
        items.forEach(([draw, o, n, w]) => { const d = document.createElement('div'); d.style.cssText = 'color:#c9a24a;font-size:14px;font-family:serif'; const c = document.createElement('canvas'); c.width = 120; c.height = 80; c.style.cssText = 'width:' + (w || 360) + 'px;height:' + Math.round((w || 360) * 2 / 3) + 'px;image-rendering:pixelated;display:block;border:1px solid #4b4336'; window.SHL_BENCH_DRAW[draw](c.getContext('2d'), o); d.appendChild(c); d.appendChild(document.createTextNode(n)); box.appendChild(d); });
        document.body.appendChild(box);
      }, [items]);
      await shot(pg, name);
      await pg.evaluate(() => document.getElementById('grid').remove());
    };
    const base0 = { t: 0.7, src: 'bld', place: 'smith', lead: 'water', method: 'xi', heat: 0.6, hammer: 1, sparkAge: 1, steam: 0, smoke: 0, glowA: 0, spark: 0, flash: 0 };
    const bar = (grade, glow, extra) => Object.assign({}, base0, { grade: grade === 'gu' ? 'rare' : 'blue', bar: { at: 'anvil', temp: 0, done: true }, glow, glowA: glow ? 0.9 : 0 }, extra || {});
    await grid('devui2e-duan-08-grades.jpg', [
      ['duan', bar('blue', null), '鍛爐：凡品出爐'], ['duan', bar('blue', '#5b8fc9'), '鍛爐：良品（藍光）'], ['duan', bar('blue', '#d6b24a'), '鍛爐：上品（金光）'],
      ['duan', bar('blue', null, { crack: 1, smoke: 0.6 }), '打裂（火候沒拿捏好）'], ['duan', bar('gu', null, { heat: 0.9 }), '古鍛台（資料裡有，還沒有這種建築）'], ['duan', bar('blue', null, { lead: 'beast_blood', bar: { at: 'trough', temp: 0.3 }, steam: 1 }), '獸血淬火（水槽是紅的）'],
    ]);
    await grid('devui2e-11-five.jpg', [
      ['yao', { t: 0.7, grade: 'blue', src: 'bld', place: 'apoth', fire: 0.8, lid: { dx: 22, dy: -13 }, broth: '#b5382c', bubbleCol: '#f3b9a8', bubble: 0.8, steam: 1, smoke: 0, glowA: 0, spark: 0, broken: false, flash: 0 }, '藥爐（熬）', 360],
      ['duan', Object.assign({}, base0, { grade: 'blue', bar: { at: 'anvil', temp: 0.9 }, seg: 'hammer', hammer: 0.1, sparkAge: 0.2 }), '鍛爐（錘打、火星）', 360],
      ['fu', { t: 0.7, src: 'bld', place: 'shrine', lead: 'mo', paper: 1, inkLv: 0.7, strokes: 0.7, brush: { lift: 0 }, rid: 'r_dingpo', glowA: 0, spark: 0, smoke: 0, flash: 0 }, '符案（落筆）', 360],
      ['peng', { t: 0.7, src: 'wild', kind: 'pot_walk', method: 'zhu', fire: 0.9, food: 1, cook: 0.5, bubble: 0.8, steam: 1, smoke: 0, glowA: 0, spark: 0, flash: 0, col: ['#1f3412', '#34481f', '#64873a', '#98b85a', '#dbeab0'] }, '灶・行腳鍋（煮）', 360],
      ['pi', { t: 0.7, src: 'bld', place: 'leather', lead: 'bark', hide: 1, coat: 1, scrape: 0.55, glowA: 0, spark: 0, smoke: 0, flash: 0 }, '皮架（刮）', 360],
      ['peng', { t: 0.7, src: 'bld', place: 'inn', kind: 'inn', method: 'yan', fire: 0.2, food: 1, jar: 0.6, glowA: 0, spark: 0, smoke: 0, flash: 0, col: ['#1f3412', '#34481f', '#64873a', '#98b85a', '#dbeab0'] }, '灶・客棧（醃，料下甕）', 360],
    ]);
    // 改前（bp=0 浮層）改後（工作台）：同一件事，放好料
    for (const sk of Object.keys(KINDS)) {
      for (const [qs, nm] of [['&fx=0', 'b-after']]) { // 改前（舊浮層）那張在 UI2-e 的截圖裡；UI2-f 拿掉了舊浮層
        const p = await open(browser, base, qs);
        await openBench(p, sk); for (const t of KINDS[sk].ok) await click(p, t); if (sk === 'duan') await click(p, 'flead-water');
        await shot(p, 'devui2e-' + sk + '-12' + nm + '.jpg'); await p.close();
      }
    }
    await pg.close();
  }

  check('沒有 console 錯誤', !allErrs.length, allErrs.slice(0, 3));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
