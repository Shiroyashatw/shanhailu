/* 《山海錄》DEV-UI2-b 工作台骨架＋藥爐 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devui2b.js [--shots]
 *   --shots  另存 1280×720 JPEG 至 docs/evidence/shots-devui2b-1201/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-UI2.md 第 6 節（工作台骨架、藥爐、重播動畫、連做、入口）、2.5–2.6（製作的問題）、9.2（testid 保留）、
 *       第 12 節驗收 5、6（動畫、重播一致）與規則不變（第 4 條的「煉一爐」）、第 14 節待驗算第 1、7 項；定案 Q2、Q3、Q4、Q8、Q9 甲。
 * 這一套不帶 bp=flat：真的點卡、點材料、拖材料。
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { hash: HREC, tap } = require('./lib-bp'); // DEV-UI2-f：結算指紋

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devui2b-1201');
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
  await page.evaluate(() => document.querySelectorAll('.feel-banner').forEach((e) => e.remove()));
  await page.screenshot({ path: path.join(SHOTS, name), type: 'jpeg', quality: 80 });
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, BN = window.SHL_BENCH; let S = G.state;'
  + 'const give = (k, n, q) => G._debug.addItem(q ? { k, n, q } : { k, n });'
  + 'const q = (t) => document.querySelector("[data-testid=\\"" + t + "\\"]");'
  + 'const LC = () => K.HOOKS.lastCraft;'
  + 'const packDom = () => document.querySelector("#col-left").innerHTML.length + ":" + Array.from(document.querySelectorAll("#col-left .n")).map((e) => e.textContent).join(",");'
  + 'const logDom = () => q("log").textContent;'
  + 'const apoth = () => { G.setOverlay(null); S.overlay = null; S.pack = S.pack.map(() => null); S.loc = "huiyao"; K.enterNode("huiyao"); S.t = Math.floor(S.t / 1440) * 1440 + 600; delete G.Craft.rec("yao").broken["bld:hy_apoth"]; G.setTab("hy_apoth"); G.furnaceClear(); };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');
// UI-D：工作台分三步（不在這一步的鈕 display:none）：先翻到它所在的那一步；不在工作台的鈕（入口卡）走掌櫃圖示環
const STEPTO = (t) => { const BN = window.SHL_BENCH, vis = () => { const e = document.querySelector('[data-testid="' + t + '"]'); return !!e && e.getClientRects().length > 0; }; if (vis() || !document.querySelector('.bench')) return; BN.act('step:-2'); for (let i = 0; i < 2 && !vis(); i++) BN.act('step:1'); };
const click = async (page, tid) => { await page.evaluate(STEPTO, tid); return tap(page, tid); };
// 工作台裡每一顆看得見的鈕：中心點 elementFromPoint 是它自己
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
// 同樣的三爐：成（照圖譜）、煉壞、炸爐。每爐前用除錯入口定好擲骰，兩邊一樣；點的是同一組 testid
async function threeBrews(page) {
  await ui(page, 'apoth(); give("herb_zx", 8); give("vine_du", 3); give("leech_gland", 2)');
  await click(page, 'btn-open-furnace');
  await click(page, 'frec-r_hp');
  await ev(page, 'G._debug.craftForce({ ruin: 0.99, blast: 0.99, all: 0.5 }); return 1;');
  await click(page, 'btn-brew');
  const a = await ev(page, 'return JSON.parse(JSON.stringify(LC() || null));');
  await click(page, 'btn-fclear');
  for (let i = 0; i < 4; i++) await click(page, 'fherb-herb_zx');
  await click(page, 'flead-water');
  await ev(page, 'G._debug.craftForce({ ruin: 0, blast: 0.99, all: 0.5 }); return 1;');
  await click(page, 'btn-brew');
  const b = await ev(page, 'return JSON.parse(JSON.stringify(LC() || null));');
  if (await page.$('[data-testid=btn-fclear]:not([disabled])')) await click(page, 'btn-fclear');
  for (let i = 0; i < 3; i++) await click(page, 'fherb-vine_du');
  for (let i = 0; i < 2; i++) await click(page, 'fherb-leech_gland');
  await click(page, 'flead-water');
  await ev(page, 'G._debug.craftForce({ blast: 0, all: 0.5 }); return 1;');
  await click(page, 'btn-brew');
  const c = await ev(page, 'G._debug.craftForce(null); return JSON.parse(JSON.stringify(LC() || null));');
  const st = await ev(page, 'const x = JSON.parse(JSON.stringify(S)); delete x.overlay; delete x.meta.createdAt; /* 開局的真實時鐘 */ return JSON.stringify(x);');
  return { a, b, c, st };
}

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();

  // ================= 規則不變：同樣三爐（DEV-UI2-f：舊浮層 ?bp=0 拿掉了；期望值是拿掉前舊浮層與新工作台都算出的指紋） =================
  const pNew = await open(browser, base, '&fx=0');
  const rNew = await threeBrews(pNew);
  // DEV-FOLK2：多了 32 個職位（沒有姓名的人改成有名字的人），整個 state 裡的 S.world.np（seats、各鎮 latent、next）、S.world.people、S.world.chron（與存檔的人名冊）跟著變，期望值重錄；
  // 把這三塊拿掉之後跟改之前（cc8d8e3）逐位一樣（九尾樓那一件另有 S.world.renlu.qlw 的 pid 往後挪 32）
  // UI-D：行囊固定 25 格（多 15 個空格）、S.hand 不再由右上「對路人下手」鈕順手建出來：期望值重錄（其餘逐位一樣；改前 4060ef3a:68729）
  // 2026-12-06 鎮上只有斜視角：重錄。舊值 8ddb2549:68705 用同一流程在 ?art=3（斜視角讓開）照樣算得出來；斜視角版逐欄比過，差的只有斜視角那一側：早市三攤（S.shops／S.listed）、S.folk、早市多長出的人（S.world.people／np／chron）、開場說明一行
  check('[12-4] 同一個種子、同樣三爐（成、煉壞、炸爐）：結算後的狀態跟舊浮層（bp=0，指紋 8ddb2549:68705；2026-12-06 鎮上只有斜視角後重錄為 88d779fb:70296；合併 v2 那條線（拿掉說書人、乞兒；S.listed 多記裝備列）以後存檔變了，舊面板已拿掉無法再算：期望值重錄，只防之後的回歸，舊值 e77474ba:52798）完全相同', HREC(rNew.st) === '88d779fb:70296', HREC(rNew.st));
  check('[12-4] 三爐的結果確實是成、煉壞、炸爐', rNew.a && rNew.a.out && rNew.a.out.name === '金創藥水' && !rNew.a.ruined && rNew.b && rNew.b.ruined && rNew.c && rNew.c.blast && !rNew.c.out, { a: rNew.a && rNew.a.out, b: rNew.b && rNew.b.ruined, c: rNew.c && rNew.c.blast });
  const A = rNew.a;
  check('[6.4] HOOKS.lastCraft：sk、器具、投料、引、火候、時數、成品（名、數、品級）、圖譜、悟出／煉壞／炸爐／省料／雙產', A.sk === 'yao' && A.station.key === 'bld:hy_apoth' && A.station.grade === 'blue' && A.input.length === 1 && A.input[0].k === 'herb_zx' && A.input[0].n === 2 && A.lead === 'water' && A.method === 'wen' && A.hours === 1 && A.out.n === 1 && A.out.grade === 'white' && A.rid === 'r_hp' && A.learned === null && A.ruined === false && A.blast === false && A.saved === false && A.dbl === false && A.n + 2 === rNew.c.n && typeof A.rn === 'number', A);
  const cardBlast = await ev(pNew, 'return { card: !!q("bench-result"), txt: q("bench-result") && q("bench-result").textContent, repair: !!q("bench-repair"), again: !!q("bench-again"), log: S.log.slice(-1)[0].text };');
  check('[6.4] fx=0：按下去直接是結果卡；炸爐的卡寫受傷與修爐費、主要按鈕換成「修爐」', cardBlast.card && /炸爐/.test(cardBlast.txt) && /受傷 8/.test(cardBlast.txt) && /10 兩/.test(cardBlast.txt) && cardBlast.repair && !cardBlast.again, cardBlast);
  await shot(pNew, 'devui2b-05-blast-result.jpg');

  // ================= 6.1 整頁版面 =================
  const page = await open(browser, base, '&fx=0');
  await ui(page, 'apoth(); give("herb_zx", 8); give("leaf_qx", 3); give("vine_du", 2); give("honey", 1)');
  await click(page, 'btn-open-furnace');
  const L1 = await ev(page, `const qs = [0, 1, 2].map((i) => { BN.act('step:' + (i ? 1 : -2)); return q('bench-q').textContent; }); BN.act('step:-2'); const steps = q('bench-steps').textContent; // UI-D：三步，各步的問題
    const cc = document.querySelector('#col-center').getBoundingClientRect(), box = (t) => { (${STEPTO})(t); const e = q(t); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left - cc.left), Math.round(r.top - cc.top), Math.round(r.width), Math.round(r.height)]; };
    const hit = (t) => { const e = q(t); if (!e) return false; const r = e.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && (h === e || e.contains(h)); };
    return { ov: S.overlay, wrap: box('overlay-furnace'), canvas: box('bench-canvas'), mats: box('bench-mats'), slot: box('fslot-0'), nslot: document.querySelectorAll('.bench [data-testid^=fslot-]').length, side: box('flead-water'), brew: box('btn-brew'), fout: box('fout'), rec: box('frec-r_hp'), steps, qs,
      head: hit('bld-name'), crumb: q('bp-crumb') && q('bp-crumb').textContent, log: hit('log'), cards: document.querySelectorAll('.bpcard').length, oldOv: !!document.querySelector('.overlay:not(.bench)'), cover: [0, 1, 2].flatMap((i) => { BN.act('step:' + (i ? 1 : -2)); return (() => { ${COVER} })(); }), dups: (() => { ${DUPS} })(), _: BN.act('step:-2') };`);
  check('[6.1 Q8] 工作台是中欄整頁：佔主體 140–636，器具的畫 360×240 在正中、是最大的一塊', L1.ov === 'furnace' && L1.wrap && Math.abs(L1.wrap[1] - 140) <= 1 && L1.wrap[3] === 496 && L1.canvas && L1.canvas[2] === 360 && L1.canvas[3] === 240 && L1.canvas[0] > L1.mats[0] && L1.canvas[0] + 360 < L1.side[0], L1);
  check('[6.1] 左材料、中器具（投料格 4 格疊在爐口上）、右引火候與煉、下圖譜；成品格在右欄', L1.mats && L1.nslot === 4 && L1.slot[1] >= L1.canvas[1] && L1.slot[1] < L1.canvas[1] + 60 && L1.brew && L1.fout && L1.rec[1] > L1.canvas[1] + 240, L1);
  // UI-D：狀態列 bp-stat 拿掉（SPEC-UI-D）
  check('[6.1 Q8] 標頭（建築名、麻包屑「› 藥爐」）、日誌都還在而且沒被蓋住；底下不再畫一份首頁卡；不是舊浮層', L1.head && L1.crumb === '› 藥爐' && L1.log && L1.cards === 0 && !L1.oldOv, L1);
  check('[6.2] 步驟列（UI-D：三步「煉什麼？」→「放哪塊料？」→「就這樣煉？」）', L1.qs.join('|') === '煉什麼？|放哪塊料？|就這樣煉？' && /煉什麼？/.test(L1.steps), L1.qs);
  check('[9.2] 工作台裡每一顆鈕都點得到（中心點是它自己）；整頁 testid 不重複', !L1.cover.length && !L1.dups.length, { cover: L1.cover, dups: L1.dups });
  await shot(page, 'devui2b-01-empty.jpg');

  // ================= Q9 拖與點都能放料、放進去看得到 =================
  await click(page, 'fherb-herb_zx');
  const c1 = await ev(page, 'return { s0: q("fslot-0").getAttribute("data-k") + ":" + q("fslot-0").getAttribute("data-n"), ico: !!q("fslot-0").querySelector(".px"), step: q("bench-steps").getAttribute("data-step") };');
  const pk = await ev(page, 'return S.pack.findIndex((x) => x && x.k === "leaf_qx");');
  await page.dragAndDrop('[data-testid=pack-' + pk + ']', '[data-testid=bench-canvas]');
  const c2 = await ev(page, 'return { s1: q("fslot-1").getAttribute("data-k") + ":" + q("fslot-1").getAttribute("data-n"), total: G.furnaceInfo().total };');
  await page.dragAndDrop('[data-testid=fherb-vine_du]', '[data-testid=fslot-3]');
  const c3 = await ev(page, 'return { s3: q("fslot-3") && q("fslot-3").getAttribute("data-k") + ":" + q("fslot-3").getAttribute("data-n") };');
  check('[Q9] 點材料放一件：出現在爐口的投料格（有圖示、數量）', c1.s0 === 'herb_zx:1' && c1.ico, c1);
  check('[Q9] 從行囊拖到爐上（整塊器具畫都收）：一整疊放進第一個空格', c2.s1 === 'leaf_qx:3' && c2.total === 4, c2);
  check('[Q9] 從工作台的材料列拖到指定的投料格', c3.s3 === 'vine_du:2', c3);
  await click(page, 'flead-honey');
  await shot(page, 'devui2b-02-filled.jpg');

  // ================= 摻水假藥在工作台裡 =================
  await ui(page, 'G.setOverlay(null); S.overlay = null; K.addItem(window.SHL_BLACK.drug("r_hp", 1))');
  const dk = await ev(page, 'return { home: !!q("btn-dilute") };');
  await click(page, 'btn-open-furnace');
  const dk2 = await ev(page, 'const b = q("btn-dilute"); return { inBench: !!(b && b.closest(".bench")), n: document.querySelectorAll("[data-testid=btn-dilute]").length };');
  check('[5.1] 摻水假藥 btn-dilute 搬進藥爐工作台（首頁、暗處子頁不再有），只有一顆', !dk.home && dk2.inBench && dk2.n === 1, { dk, dk2 });

  // ================= 6.6 別的入口也開同一個畫面 =================
  const ent = await ev(page, `const out = {}; const one = (k, fn) => { G.setOverlay(null); S.overlay = null; fn(); K.commit(); G.openFurnace(); out[k] = { ov: S.overlay, bench: !!document.querySelector('.bench[data-testid=overlay-furnace] [data-testid=bench-canvas]'), ttl: (document.querySelector('.bn-ttl') || {}).textContent }; };
    one('dy_apoth', () => { S.loc = 'duyin'; K.enterNode('duyin'); G.setTab('dy_apoth'); });
    one('zx_apoth', () => { S.loc = 'zhenxi'; K.enterNode('zhenxi'); G.setTab('zx_apoth'); });
    one('px_medic', () => { S.loc = 'poxiao'; K.enterNode('poxiao'); G.setTab('px_medic'); });
    one('wild', () => { S.loc = 'qingwu'; K.enterNode('qingwu'); give('stove', 1); give('tinder', 1); give('wood', 6); G.lightFire(); });
    return out;`);
  check('[6.6] 藥攤、懸壺總社、傷兵帳（舊面板）、野外的行腳藥爐：都開同一個整頁工作台', Object.keys(ent).every((k) => ent[k].ov === 'furnace' && ent[k].bench), ent);
  await ev(page, 'return 1;');
  await click(page, 'frec-r_hp').catch(() => {});
  await shot(page, 'devui2b-08-wild-stove.jpg');
  // 野外的入口：原本下方框的「打開藥爐」
  await ui(page, 'G.setOverlay(null); S.overlay = null');
  await click(page, 'btn-open-furnace');
  check('[6.6] 野外下方框的「打開藥爐」開的就是工作台', await ev(page, 'return !!q("bench-canvas") && S.scene === "wild";'));

  // ================= 6.4 重播：演出中行囊、日誌還沒變，演完才變 =================
  await page.close();
  const pf = await open(browser, base, '');
  await ui(pf, 'apoth(); give("herb_zx", 20); give("leaf_qx", 2)');
  await click(pf, 'btn-open-furnace');
  await click(pf, 'frec-r_hp');
  const pre = await ev(pf, 'return { pack: packDom(), log: logDom(), pot: G.countItem("pot_hp"), n: LC() ? LC().n : 0, plays: BN.plays() };');
  const tClick = Date.now();
  await click(pf, 'btn-brew');
  const mid = await ev(pf, 'return { st: BN.state(), pack: packDom(), log: logDom(), pot: G.countItem("pot_hp"), n: LC().n, veil: !!q("bench-veil"), card: !!q("bench-result") };');
  check('[6.4] 按「煉」：規則先一次算完（行囊裡已經多一瓶、lastCraft 已記），畫面在演', mid.st.playing && mid.pot === pre.pot + 1 && mid.n === pre.n + 1 && mid.veil && !mid.card, mid.st);
  check('[6.4] 演出中左欄行囊與日誌還是煉之前的樣子', mid.pack === pre.pack && mid.log === pre.log, { pre: pre.log.slice(-30), mid: mid.log.slice(-30) });
  await ev(pf, 'BN._t.seek(0.25); return 1;'); await shot(pf, 'devui2b-03a-feed.jpg');
  await ev(pf, 'BN._t.seek(1.2); return 1;'); await shot(pf, 'devui2b-03b-boil.jpg');
  await ev(pf, 'BN._t.seek(2.35); return 1;'); await shot(pf, 'devui2b-03c-out.jpg');
  const segs = await ev(pf, 'const o = {}; [0.2, 0.6, 1.5, 2.4].forEach((t) => { BN._t.seek(t); o[t] = BN.state().seg; }); BN._t.seek(0); BN._t.resume(); return o;');
  check('[6.4] 藥爐四段：投料 0.4 → 點火 0.5 → 熬 1.2 → 出爐 0.6（合計 2.7）', segs['0.2'] === 'feed' && segs['0.6'] === 'fire' && segs['1.5'] === 'boil' && segs['2.4'] === 'out', segs);
  await pf.waitForFunction(() => !window.SHL_BENCH.state().playing, null, { timeout: 8000 });
  const wall = Date.now() - tClick;
  const post = await ev(pf, 'return { st: BN.state(), pack: packDom(), log: logDom(), card: q("bench-result") && q("bench-result").textContent, veil: !!q("bench-veil"), plays: BN.plays() };');
  check('[12-5] 演完：一爐演 2.7 秒 ±0.3（量播放的時鐘）', Math.abs(post.st.last.total - 2.7) < 0.01 && post.st.last.len >= 2.7 && post.st.last.len < 3.0, post.st.last.len);
  check('[6.4] 演完才換：行囊、日誌更新，停在結果卡（名稱、品級、效果）；幕拿掉', post.pack !== pre.pack && post.log !== pre.log && /金創藥水/.test(post.card) && /凡品/.test(post.card) && /命 \+30/.test(post.card) && !post.veil && post.plays === pre.plays + 1, { card: post.card, wall });
  const fr = post.st.last.frames.slice().sort((a, b) => a - b), med = fr[Math.floor(fr.length / 2)] * 1000;
  check('[14-7] 演出的幀間隔中位數 ≤ 33ms（無頭 Chromium）', med <= 33, Math.round(med * 10) / 10 + 'ms，' + fr.length + ' 幀');
  await pf.waitForTimeout(300); await shot(pf, 'devui2b-04-result.jpg');
  const same = await ev(pf, 'const it = S.pack.find((x) => x && x.k === "pot_hp" && x.m); return { name: LC().out.name, logOk: S.log.some((l) => /製成金創藥水/.test(l.text)), card: q("bench-result-name").textContent };');
  check('[12-6] 結果卡跟日誌、lastCraft 一致', same.card === same.name && same.logOk, same);

  // ---- 跳過：點一下、空白鍵、Esc ----
  await click(pf, 'bench-again');
  const sk1 = await ev(pf, 'const a = BN.state().playing, t0 = performance.now(); q("bench-veil").dispatchEvent(new PointerEvent("pointerup", { bubbles: true })); const dt = performance.now() - t0; return { a, dt, b: BN.state().playing, card: !!q("bench-result") };');
  check('[6.4] 點一下：100ms 內跳到結果卡', sk1.a && !sk1.b && sk1.card && sk1.dt < 100, sk1);
  await pf.keyboard.press('r');
  const bb1 = await (await pf.$('[data-testid=btn-brew]')).boundingBox(), n1 = await ev(pf, 'return LC().n;');
  await pf.mouse.click(bb1.x + bb1.width / 2, bb1.y + bb1.height / 2); // 真的用滑鼠點在「煉」上：只跳過，不會多煉一爐
  const sk1b = await ev(pf, 'return { n: LC().n, playing: BN.state().playing, card: !!q("bench-result") };');
  check('[6.4] 演出中點在「煉」的位置：只跳過，那一下不落到底下的鈕', sk1b.n === n1 && !sk1b.playing && sk1b.card, { n1, sk1b });
  await pf.keyboard.press('r');
  const sk2a = await ev(pf, 'return BN.state().playing;');
  await pf.keyboard.press(' ');
  const sk2 = await ev(pf, 'return { b: BN.state().playing, card: !!q("bench-result") };');
  await pf.keyboard.press('r');
  await pf.keyboard.press('Escape');
  const sk3 = await ev(pf, 'return { b: BN.state().playing, card: !!q("bench-result"), ov: S.overlay };');
  check('[4.6] 鍵盤 R＝再一爐（同樣的料、引、火候）；空白鍵、Esc 跳過（Esc 只跳過、不關工作台）', sk2a && !sk2.b && sk2.card && !sk3.b && sk3.card && sk3.ov === 'furnace', { sk2a, sk2, sk3 });
  await pf.keyboard.press('Escape');
  const esc1 = await ev(pf, 'return { card: !!q("bench-result"), ov: S.overlay };');
  // UI-D：工作台裡 Esc 先一步一步退（第 3 步 → 第 2 步 → 第 1 步），第 1 步再按才收起
  const escSteps = [];
  for (let i = 0; i < 3; i++) { escSteps.push(await ev(pf, 'return q("bench-steps") && q("bench-steps").getAttribute("data-step");')); await pf.keyboard.press('Escape'); }
  const esc2 = await ev(pf, 'return { ov: S.overlay, tab: S.townTab, sub: window.SHL_BP.sub() };');
  check('[4.4] Esc 一層一層退：結果卡 → 工作台（一步一步退）→ 首頁', !esc1.card && esc1.ov === 'furnace' && escSteps.join() === '2,1,0' && esc2.ov === null && esc2.tab === 'hy_apoth' && esc2.sub === 'home', { esc1, escSteps, esc2 });

  // ---- 12-9 只用鍵盤：開藥爐（3）、填圖譜（Enter）、煉（Enter）、跳過（空白）、收下（Esc）、收起（Esc）、回街上（Esc） ----
  // UI-D：卡號換成 T 開掌櫃的圖示環、數字鍵選「服務」、再選藥爐；工作台三步，填好圖譜後「下一步」兩次才到「煉」
  const kb0 = await ev(pf, 'return { n: LC().n };');
  await pf.keyboard.press('t');
  kb0.svc = await ev(pf, 'return Array.from(document.querySelectorAll("[data-testid=ring-l1] .rgb")).findIndex((b) => b.dataset.testid === "ring-svc") + 1;');
  await pf.keyboard.press(String(kb0.svc));
  kb0.idx = await ev(pf, 'return Array.from(document.querySelectorAll("[data-testid=ring-l2] .rgb")).findIndex((b) => b.dataset.testid === "btn-open-furnace") + 1;');
  await pf.keyboard.press(String(kb0.idx));
  const kb1 = await ev(pf, 'return S.overlay;');
  await ev(pf, 'BN.act("step:-2"); return 1;'); // 上一爐的料還在、開在第 3 步：退回第 1 步選圖譜
  await pf.focus('[data-testid=frec-r_hp]'); await pf.keyboard.press('Enter');
  const kb2 = await ev(pf, 'return G.furnaceInfo().recipe && G.furnaceInfo().recipe.id;');
  for (let i = 0; i < 2; i++) { await pf.focus('[data-testid=bench-next]'); await pf.keyboard.press('Enter'); }
  await pf.focus('[data-testid=btn-brew]'); await pf.keyboard.press('Enter');
  const kb3 = await ev(pf, 'return { n: LC().n, playing: BN.state().playing };');
  await pf.keyboard.press(' '); for (let i = 0; i < 4; i++) await pf.keyboard.press('Escape'); // 收下、退兩步、收起
  const kb4 = await ev(pf, 'return { card: !!q("bench-result"), ov: S.overlay, tab: S.townTab };');
  await pf.keyboard.press('Escape'); await pf.keyboard.press('Escape'); // UI-D：圖示環還停在「服務」那一層：先退回第一層，再按才回街上
  await pf.keyboard.press('Escape'); // 2026-12-06 斜視角：屋裡掌櫃的環收起是回屋裡自己走（不是出門），再按一次 Esc 才回街上
  const kb5 = await ev(pf, 'return S.townTab;');
  check('[12-9] 只用鍵盤：卡號開藥爐、Enter 填圖譜、Enter 煉、空白跳過、Esc 收下、Esc 收起、Esc 回街上', kb1 === 'furnace' && kb2 === 'r_hp' && kb3.n === kb0.n + 1 && kb3.playing && !kb4.card && kb4.ov === null && kb4.tab === 'hy_apoth' && !kb5, { kb0, kb1, kb2, kb3, kb4, kb5 });
  await ui(pf, 'G.setTab("hy_apoth")'); // UI-D：進門的圖示環就是首頁，不再收

  // UI-D：首頁藥爐卡的「再煉」捷徑（bench-again-card、「上次：金創藥水」）拿掉（SPEC-UI-D）；改成：再開藥爐停在第 3 步，按「再一爐」
  const sc = await ev(pf, 'return { n: LC().n };');
  await click(pf, 'btn-open-furnace');
  sc.step = await ev(pf, 'return q("bench-steps").getAttribute("data-step");');
  await click(pf, 'bench-again');
  const sc2 = await ev(pf, 'return { ov: S.overlay, n: LC().n, playing: BN.state().playing };');
  check('[4.2] 再開藥爐：料還在、直接停在「就這樣煉？」，「再一爐」打開工作台並再煉一爐', sc.step === '2' && sc2.ov === 'furnace' && sc2.n === sc.n + 1 && sc2.playing, { sc, sc2 });
  await pf.keyboard.press(' ');

  // ---- 「快」「不演」 ----
  await ev(pf, 'BN._t.setMode("fast"); return 1;');
  const tf0 = Date.now(); await pf.keyboard.press('r');
  const fk = await ev(pf, 'return BN.state();');
  await pf.waitForFunction(() => !window.SHL_BENCH.state().playing, null, { timeout: 8000 });
  const tf = Date.now() - tf0;
  // UI-D：RULES I6 第三次起一爐只演 ≈0.8 秒（2.7 秒的料按比例縮），「快」再減半 ≈0.4 秒
  check('[Q3] 選單「快」：每段減半（播放速度 ×2；第三次起 0.8 秒 → 約 0.4 秒）', fk.playing && Math.abs(fk.k - 2.7 / 0.8 * 2) < 1e-6 && tf < 1500, { k: fk.k, wall: tf });
  await ev(pf, 'BN._t.setMode("off"); return 1;');
  await pf.keyboard.press('r');
  const off = await ev(pf, 'return { st: BN.state(), card: !!q("bench-result"), veil: !!q("bench-veil") };');
  check('[Q3] 選單「不演」：直接是結果卡', !off.st.playing && off.card && !off.veil, off);
  await ui(pf, 'G.setOverlay("menu")');
  const mn = await ev(pf, 'return q("bench-mode") && q("bench-mode").textContent;');
  await click(pf, 'bench-mode');
  const mn2 = await ev(pf, 'let v = null; try { v = localStorage.getItem("shl-bench"); } catch (e) {} return { t: q("bench-mode").textContent, v };');
  check('[6.4] 選單「製作演出」完整／快／不演，存 localStorage shl-bench', /製作演出：不演/.test(mn) && /製作演出：完整/.test(mn2.t) && mn2.v === 'full', { mn, mn2 });
  await ui(pf, 'G.setOverlay("menu")');

  // ================= Q4 連做 =================
  await ui(pf, 'apoth(); give("herb_zx", 6); G.openFurnace(); G.furnaceFill("r_hp"); G._debug.craftForce({ ruin: 0.99, blast: 0.99, all: 0.5 })');
  const b0 = await ev(pf, 'return { btn: q("bench-batch") && q("bench-batch").textContent, n: LC().n, plays: BN.plays(), pot: G.countItem("pot_hp"), pack: packDom(), t: S.t };');
  await click(pf, 'bench-batch');
  const b1 = await ev(pf, 'return { st: BN.state(), n: LC().n, pot: G.countItem("pot_hp"), pack: packDom(), h: (S.t - ' + b0.t + ') / 60 };');
  await pf.waitForFunction(() => !window.SHL_BENCH.state().playing, null, { timeout: 8000 });
  const b2 = await ev(pf, 'return { plays: BN.plays(), rows: Array.from(document.querySelectorAll("[data-testid^=bench-row-]")).map((e) => e.textContent), stop: q("bench-stop") && q("bench-stop").textContent };');
  // UI-D：連做標籤「連{verb}×{n}」沒空格
  check('[Q4] 連煉 ×3：三爐照規則各自結算（各 1 小時），只演第一爐（演的時候行囊還沒變）', /連煉×3/.test(b0.btn) && b1.n === b0.n + 3 && b1.pot === b0.pot + 3 && b1.h === 3 && b1.st.playing && b1.pack === b0.pack && b2.plays === b0.plays + 1, { b0, b1: { n: b1.n, h: b1.h }, plays: b2.plays });
  check('[Q4] 結果卡逐爐列結果（第 1–3 爐）', b2.rows.length === 3 && /第 3 爐：金創藥水/.test(b2.rows[2]) && !b2.stop, b2);
  await pf.waitForTimeout(700); await shot(pf, 'devui2b-07-batch-rows.jpg');
  await ui(pf, 'apoth(); give("vine_du", 6); give("leech_gland", 4); G.openFurnace(); G.furnaceAdd("vine_du", 3); G.furnaceAdd("leech_gland", 2); G.furnaceLead("water"); G._debug.craftForce({ blast: 0, all: 0.5 })');
  const bb0 = await ev(pf, 'return { btn: q("bench-batch") && q("bench-batch").textContent, n: LC().n };');
  await click(pf, 'bench-batch'); await pf.keyboard.press(' ');
  const bb = await ev(pf, 'G._debug.craftForce(null); return { n: LC().n, blast: LC().blast, rows: document.querySelectorAll("[data-testid^=bench-row-]").length, stop: q("bench-stop") && q("bench-stop").textContent, broken: G.stoveInfo().broken };');
  check('[Q4] 連煉遇炸爐就停（×2 只煉了一爐），結果卡寫「炸爐，停下」', /×2/.test(bb0.btn) && bb.n === bb0.n + 1 && bb.blast && bb.rows === 1 && /炸爐/.test(bb.stop) && bb.broken, { bb0, bb });
  await ui(pf, 'apoth(); give("herb_zx", 8); G.openFurnace(); G.furnaceFill("r_hp"); S.food = 5; G._debug.craftForce({ ruin: 0.99, blast: 0.99, all: 0.5 })');
  const gd0 = await ev(pf, 'return { n: LC().n };');
  await click(pf, 'bench-batch'); await pf.keyboard.press(' ');
  const gd = await ev(pf, 'G._debug.craftForce(null); S.food = 80; return { n: LC().n, rows: document.querySelectorAll("[data-testid^=bench-row-]").length, stop: q("bench-stop") && q("bench-stop").textContent, ask: !!q("feel-ask") };');
  check('[Q4] 再煉下去會餓到扣命就停（同 DEV-FEEL 的推算），不撤回已煉的', gd.n === gd0.n + 1 && gd.rows === 1 && /會出事/.test(gd.stop) && !gd.ask, gd);

  // ================= 上品、悟出（截圖與過程中看得出） =================
  await ui(pf, 'apoth(); give("herb_zx", 6); give("leech_gland", 2); give("salt", 1); G.openFurnace(); G.furnaceClear(); G.furnaceAdd("herb_zx", 4); /* UI-D v1.1 C3：打開時照上一爐放好料，這裡要的是新配方，先清空 */ G.furnaceLead("water"); G._debug.craftForce({ up: 0, ruin: 0.99, blast: 0.99, all: 0.5 }); BN._t.setMode("full")');
  await click(pf, 'btn-brew');
  const gl = await ev(pf, 'BN._t.seek(2.0); return { st: BN.state(), grade: LC().out.grade };');
  await shot(pf, 'devui2b-06-rare-glow.jpg');
  await ev(pf, 'BN._t.resume(); return 1;'); await pf.keyboard.press(' ');
  check('[6.4] 上品：熬到最後爐口透出品級的光（演到 2.0 秒還沒出爐）', gl.grade === 'rare' && gl.st.seg === 'boil', gl);
  await pf.waitForTimeout(300); await shot(pf, 'devui2b-06b-rare-result.jpg');
  await ui(pf, 'G._debug.craftForce({ ruin: 0.99, blast: 0.99, all: 0.5 }); G.furnaceClear(); G.furnaceAdd("herb_zx", 2); G.furnaceAdd("leech_gland", 1); G.furnaceLead("salt")');
  await click(pf, 'btn-brew');
  const ln = await ev(pf, 'BN._t.seek(2.2); return { learned: LC().learned, txt: (document.querySelector(".bn-learn") || {}).textContent, op: document.querySelector(".bn-learn") && +document.querySelector(".bn-learn").style.opacity };');
  await shot(pf, 'devui2b-11-learned.jpg');
  await ev(pf, 'BN._t.resume(); return 1;'); await pf.keyboard.press(' ');
  const ln2 = await ev(pf, 'G._debug.craftForce(null); return q("bench-learned") && q("bench-learned").textContent;');
  check('[6.4] 悟出：過程中爐口另一種光加一行字「悟出：止血散」，結果卡也寫', ln.learned === '止血散' && /悟出：止血散/.test(ln.txt) && ln.op > 0.5 && /悟出：止血散/.test(ln2), { ln, ln2 });
  // 炸爐的過程：中段蓋子跳、泡變急，70% 爆開、器具變成破的
  await ui(pf, 'apoth(); give("vine_du", 3); give("leech_gland", 2); G.openFurnace(); G.furnaceAdd("vine_du", 3); G.furnaceAdd("leech_gland", 2); G.furnaceLead("water"); G._debug.craftForce({ blast: 0, all: 0.5 })');
  await click(pf, 'btn-brew');
  const bl = await ev(pf, 'const o = {}; BN._t.seek(1.55); o.mid = { seg: BN.state().seg, ub: BN.state().ub }; o.shake1 = q("bench-stage").classList.contains("shake"); BN._t.seek(1.8); o.late = BN.state().ub; o.shake2 = q("bench-stage").classList.contains("shake"); return o;');
  await shot(pf, 'devui2b-05a-blast-burst.jpg');
  await ev(pf, 'BN._t.resume(); return 1;'); await pf.keyboard.press(' ');
  await ev(pf, 'G._debug.craftForce(null); return 1;');
  check('[12-5] 炸爐在 50–80% 之間出現震動（之前沒有）', !bl.shake1 && bl.shake2 && bl.late >= 0.7 && bl.late <= 0.8, bl);

  // ================= 效能：切頁與演出 =================
  const perf = await ev(pf, `apoth(); give("herb_zx", 4); K.commit(); const t = []; for (let i = 0; i < 7; i++) { G.setOverlay(null); const t0 = performance.now(); G.openFurnace(); t.push(performance.now() - t0); }
    const a = []; for (let i = 0; i < 7; i++) { const t0 = performance.now(); G.furnaceAdd('herb_zx', 1); a.push(performance.now() - t0); G.furnaceClear(); }
    const m = (x) => x.sort((p, r) => p - r)[Math.floor(x.length / 2)]; return { open: Math.round(m(t) * 10) / 10, add: Math.round(m(a) * 10) / 10 };`);
  check('[14-7] 切到工作台、放一件料：單一次操作的同步時間（中位數）≤ 60ms', perf.open <= 60 && perf.add <= 60, perf);

  // ================= 待驗算 1：做一次藥要點幾下（改前、改後，實測） =================
  const count = async (qs, steps) => {
    const p = await open(browser, base, qs);
    await ui(p, 'G.setOverlay(null); S.overlay = null; S.pack = S.pack.map(() => null); give("herb_zx", 6); S.t = Math.floor(S.t / 1440) * 1440 + 600; K.enterNode("huiyao"); G.setTab(null)');
    const p0 = await ev(p, 'return G.countItem("pot_hp");');
    let n = 0; for (const s of steps) { await click(p, s); n++; } // UI-D：進門打開的圖示環就是首頁，不再收（shut 不用了）
    const got = await ev(p, 'return G.countItem("pot_hp");') - p0;
    await p.close(); return { n, got };
  };
  const before = { n: 3, got: 1 }; // 改前（舊面板的快煉列：點藥鋪、點圖譜、煉）：UI2-f 拿掉 bp=0 前實測的數
  const after = await count('&fx=0', ['bld-hy_apoth', 'ring-svc', 'btn-open-furnace', 'frec-r_hp', 'bench-next', 'bench-next', 'btn-brew']); // UI-D：多了圖示環「服務」與工作台三步
  const again = await (async () => {
    const p = await open(browser, base, '&fx=0');
    await ui(p, 'G.setOverlay(null); S.overlay = null; S.pack = S.pack.map(() => null); give("herb_zx", 6); S.t = Math.floor(S.t / 1440) * 1440 + 600; K.enterNode("huiyao"); G.setTab("hy_apoth"); G.openFurnace(); G.furnaceFill("r_hp"); G.furnaceBrew(); G.setOverlay(null); G.setTab(null)');
    const p0 = await ev(p, 'return G.countItem("pot_hp");');
    await click(p, 'bld-hy_apoth'); await click(p, 'ring-svc'); await click(p, 'btn-open-furnace'); await click(p, 'btn-brew'); // UI-D：再煉捷徑卡拿掉了：再開藥爐（料還在、停在第 3 步）直接煉
    const got = await ev(p, 'return G.countItem("pot_hp");') - p0; await p.close(); return { n: 4, got };
  })();
  check('[14-1] 做一次藥（會的方子、料夠，從街上起）：改前 3 下、UI-D 後 7 下（環「服務」、三步）（＋演出可點一下跳過），再煉 4 下', before.n === 3 && before.got === 1 && after.n === 7 && after.got === 1 && again.got === 1, { before, after, again });

  // ================= 三種器具的畫（截圖） =================
  if (WANT_SHOTS) {
    await ev(pf, `const box = document.createElement('div'); box.id = 'grades'; box.style.cssText = 'position:fixed;left:0;top:0;width:1280px;height:720px;background:#131210;z-index:9999;display:flex;flex-wrap:wrap;gap:16px;padding:40px;box-sizing:border-box';
      [['white', 'wild', '行腳藥爐（陶）'], ['blue', 'bld', '藥鋪的藥爐（青綠）'], ['rare', 'wild', '古丹爐（赭金）'], ['white', 'bld', '傷兵帳的藥爐（陶）'], ['blue', 'bld', '炸壞了'], ['rare', 'wild', '熬著（武火）']].forEach(([g, s, n], i) => {
        const w = document.createElement('div'); w.style.cssText = 'color:#c9a24a;font-size:14px'; const c = document.createElement('canvas'); c.width = 120; c.height = 80; c.style.cssText = 'width:360px;height:240px;image-rendering:pixelated;display:block;border:1px solid #4b4336';
        window.SHL_BENCH_DRAW.yao(c.getContext('2d'), { t: 0.7, grade: g, src: s, fire: i === 5 ? 1 : i === 4 ? 0 : 0.3, lid: i === 5 ? { dx: 22, dy: -13 } : { dx: 0, dy: 0 }, broth: i === 5 ? '#b5382c' : null, bubbleCol: '#f3b9a8', bubble: 0.8, steam: i === 5 ? 1 : 0, smoke: 0, glowA: 0, spark: 0, broken: i === 4, flash: 0 });
        w.appendChild(c); w.appendChild(document.createTextNode(n)); box.appendChild(w); });
      document.body.appendChild(box); return 1;`);
    await shot(pf, 'devui2b-09-grades.jpg');
    await ev(pf, 'document.getElementById("grades").remove(); return 1;');
  }

  // ================= 改前改後對照（同一件事：藥鋪裡放好金創藥水的料） =================
  if (WANT_SHOTS) {
    for (const [qs, nm] of [['&fx=0', 'devui2b-10b-after-bench.jpg']]) { // 改前（舊浮層）那張在 UI2-b 的截圖裡，舊浮層 UI2-f 拿掉了
      const p = await open(browser, base, qs);
      await ui(p, 'apoth(); give("herb_zx", 6); give("leaf_qx", 2); G.openFurnace(); G.furnaceFill("r_hp")');
      await shot(p, nm); await p.close();
    }
  }

  const errs = pf.errs.concat(pNew.errs);
  check('沒有 console 錯誤', !errs.length, errs.slice(0, 3));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
