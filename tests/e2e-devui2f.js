/* 《山海錄》DEV-UI2-f 面板重排的收尾 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devui2f.js [--shots]
 *   --shots  另存 1280×720 JPEG（每張 ≤200KB）至 docs/evidence/shots-devui2f-1201/：66 棟各一張首頁（檔名帶建築 id）、五種工作台、對話面板四種人
 * 依據：docs/specs/SPEC-UI2.md 第 10.1 節 UI2-f、第 9 節（測試怎麼保住）、第 12 節驗收、第 13 節定案（Q2 甲：收尾刪 ?bp=0；Q7 甲：?bp=flat）、第 14 節待驗算。
 * 這一套不帶任何網址開關：真的點卡、點狀態列、點人。 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');
const BPL = require('./lib-bp'), { tap } = BPL;

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devui2f-1201');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261201;
const BLANK_MAX = 0.4; // 首頁主體（140–636）裡最長一段沒有字也沒有鈕的空白，不超過主體高的四成

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
const shotSizes = [];
async function shot(page, name) {
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.mouse.move(1270, 715);
  if (!/banner/.test(name)) await page.evaluate(() => document.querySelectorAll('.feel-banner').forEach((e) => e.remove())); // 里程碑橫幅會自己淡掉；逐棟的圖先拿掉（另有一張橫幅的圖）
  const f = path.join(SHOTS, name);
  await page.screenshot({ path: f, type: 'jpeg', quality: 72 });
  shotSizes.push([name, fs.statSync(f).size]);
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, BP = window.SHL_BP, TK = window.SHL_TALK, CR = G.Craft; let S = G.state;'
  + 'const at = (loc, d, hh) => { G.setOverlay(null); S.overlay = null; G.streetClose && G.streetClose(); S.t = (d - 1) * 1440 + Math.round(hh * 60); K.enterNode(loc); };'
  + 'const go = (bid, d, hh) => { G.setTab(null); at(D.BUILDINGS[bid].place, d, hh); G.setTab(bid); if (window.SHL_ISO && window.SHL_ISO.on() && BP.keeper(S, G.bld()) && !document.querySelector("[data-testid=ring]")) window.SHL_TALK.open(); };' // 2026-12-06：斜視角的屋裡要走到掌櫃旁邊按 E 才開環，這裡直接開（＝舊面板一進門就開） // UI-D：環就是首頁，不收（收起＝出門）
  + 'const give = (k, n) => G._debug.addItem({ k, n });'
  + 'const q = (t) => document.querySelector("[data-testid=\\"" + t + "\\"]");'
  + 'const sub = () => { const b = document.querySelector(".bpbody"); return b && b.getAttribute("data-sub"); };'
  + 'const tids = () => Array.from(document.querySelectorAll("#col-center [data-testid]")).map((e) => e.getAttribute("data-testid"));'
  + 'const dups = () => { const a = tids(); return a.filter((t, i) => a.indexOf(t) === i && a.lastIndexOf(t) !== i); };'
  + 'const vis = (el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 1 && r.height > 1 && cs.visibility !== "hidden" && cs.display !== "none" && cs.opacity !== "0"; };'
  + 'const cover = () => { const out = []; document.querySelectorAll("#col-center button, #col-center [data-a]").forEach((el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); if (r.width < 2 || r.height < 2 || cs.visibility === "hidden" || cs.pointerEvents === "none") return;'
  + '  const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!h || !(el === h || el.contains(h))) out.push(el.getAttribute("data-testid") || el.textContent.trim().slice(0, 8)); }); return out; };'
  // 主體裡最長一段「沒有字也沒有鈕」的空白（佔主體高的比例）：字＝有自己文字的元素，鈕＝button／.bpcard／.cell
  + 'const blank = () => { const b = q("bp-body"); if (!b) return null; const B = b.getBoundingClientRect(), iv = [];'
  + '  b.querySelectorAll("*").forEach((el) => { if (!vis(el)) return; const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.nodeValue.trim()); if (!own && !el.matches("button,.bpcard,.cell,canvas")) return; const r = el.getBoundingClientRect(); iv.push([Math.max(B.top, r.top), Math.min(B.bottom, r.bottom)]); });'
  + '  iv.sort((x, y) => x[0] - y[0]); let y = B.top, gap = 0; iv.forEach(([a, c]) => { if (a > y) gap = Math.max(gap, a - y); y = Math.max(y, c); }); gap = Math.max(gap, B.bottom - y); return Math.round(gap / B.height * 100) / 100; };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');
// UI-D：工作台分三步（不在這一步的鈕 display:none）：先翻到它所在的那一步；不在工作台的鈕（入口卡）走掌櫃圖示環
const STEPTO = (t) => { const BN = window.SHL_BENCH, vis = () => { const e = document.querySelector('[data-testid="' + t + '"]'); return !!e && e.getClientRects().length > 0; }; if (vis() || !document.querySelector('.bench')) return; BN.act('step:-2'); for (let i = 0; i < 2 && !vis(); i++) BN.act('step:1'); };
const click = async (page, tid) => { await page.evaluate(STEPTO, tid); return tap(page, tid); };

async function open(browser, base, qs) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  page.errs = [];
  page.on('console', (m) => { if (m.type() === 'error') page.errs.push(m.text()); });
  page.on('pageerror', (e) => page.errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0' + (qs || ''));
  await page.waitForSelector('[data-testid=town]');
  await ev(page, 'G._debug.calmWx(true); G._debug.forceWeather("clear"); if (G._debug.noSick) G._debug.noSick(true); G._debug.dyn(false); S.silver = 3000; return true;');
  return page;
}

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];

  // ================= 1. 舊面板拿掉了：?bp=0、?bp=flat 都沒有作用 =================
  for (const qs of ['&bp=0', '&bp=flat']) {
    const p = await open(browser, base, qs);
    await ui(p, `go('hy_apoth', 2, 10)`);
    const a = await ev(p, `return { head: !!document.querySelector('.bphead'), old: !!document.querySelector('.bbtns'), flat: !!document.querySelector('.bpflat, .bpbody.flat'), ring: !!q('ring'), cards: BP.cards(S, G.bld()).length, strip: !!q('furnace-strip') };`); // UI-D：卡在掌櫃的圖示環上
    await click(p, 'btn-open-furnace');
    const b = await ev(p, `return { bench: !!document.querySelector('.overlay.bench'), oldOv: !!document.querySelector('.overlay:not(.bench):not(.bpov)') };`);
    await ui(p, `G.setOverlay(null); G.setTab(null); at('huiyao', 2, 18)`);   // redoA1-6：說書人拿掉了，改點老礦工（黃昏在街上）
    await click(p, 'npc-np_miner');
    const c = await ev(p, `return { ring: !!q('ring') && !q('street-dialog') };`);
    check('[Q2 甲／Q7] ' + qs.slice(1) + ' 沒有作用：建築是新面板（UI-D：標頭＋掌櫃的圖示環，沒有舊右欄與快煉列、沒有攤開）；藥爐是整頁工作台；街上是圖示環', a.head && !a.old && !a.flat && a.ring && a.cards >= 3 && !a.strip && b.bench && !b.oldOv && c.ring, { a, b, c });
    errs.push(...p.errs); await p.context().close();
  }
  // 舊函式與開關的程式碼都不在了；測試也不再帶這兩個開關
  const src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const uiSrc = src('js/ui.js');
  const gone = ['function streetDialog', 'function furnaceOverlay', 'function craftOverlay', 'function forgeStrip', 'function leatherStrip', "case 'apoth': h += tabShop"].filter((s) => uiSrc.includes(s));
  const flags = [['js/ui_bp.js', /FLAT|MODE !== '0'|get\('bp'\)/], ['js/ui_bench.js', /BP0|get\('bp'\)/], ['js/ui_talk.js', /FLAT|get\('bp'\)/], ['js/ppl.js', /MODE !== 'flat'/]].filter(([f, re]) => re.test(src(f))).map((x) => x[0]);
  const testUrls = fs.readdirSync(path.join(ROOT, 'tests')).filter((f) => /^e2e.*\.js$/.test(f) && f !== 'e2e-devui2f.js').filter((f) => /['"`]&bp=(0|flat)|index\.html\?bp=(0|flat)/.test(src('tests/' + f)));
  check('[UI2-f] ui.js 的舊 sceneBuilding 分支、streetDialog、furnaceOverlay、craftOverlay、forgeStrip、leatherStrip、藥鋪與軍醫的快煉列都拿掉了', !gone.length && /function sceneBuilding\(S\) \{ return BPX\.html/.test(uiSrc), gone);
  check('[UI2-f] 面板、工作台、對話面板不再讀 ?bp=；既有測試的網址也沒有 bp=0、bp=flat', !flags.length && !testUrls.length, { flags, testUrls });

  let page = await open(browser, base);
  // ================= 2. 逐棟稽核（白天、夜裡）＋首頁留白＋截圖 =================
  const AUDIT = (bid, hh) => `go(${JSON.stringify(bid)}, 3, ${hh}); if (!S.townTab) return { refused: true };
    const box = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(), c = document.getElementById('col-center').getBoundingClientRect(); return [Math.round(r.top - c.top - document.getElementById('col-center').clientTop), Math.round(r.height)]; };
    return { type: D.BUILDINGS[${JSON.stringify(bid)}].type, head: box('.bphead'), body: box('.bpbody'), slots: Array.from(document.querySelectorAll('.bpslot, .bpstat')).length, keeper: BP.keeper(S, G.bld()), home: !!q('ring') || !!q('bp-small'), list: BP.entries(), sub: sub(), dup: dups(), cov: cover(), blank: blank(), shut: !G.isOpen(S.townTab, S.t) };`;
  const bids = await ev(page, `return Object.keys(D.BUILDINGS);`);
  const bad = [], blanks = [], shotList = [];
  for (const hh of [10, 22]) {
    for (const bid of bids) {
      const r = await ev(page, AUDIT(bid, hh));
      if (r.refused) continue;
      const okFrame = r.head && r.head[0] === 0 && r.body && r.body[0] === 140 && r.body[1] === 496 && !r.slots && (r.sub !== 'home' || r.home) && r.list.length >= 1 && r.list.length <= 6; // UI-D：狀態列拿掉；首頁＝掌櫃的環或小面板
      if (!okFrame || r.dup.length || r.cov.length) bad.push({ hh, bid, okFrame, dup: r.dup, cov: r.cov });
      if (r.sub === 'home' && !r.keeper) blanks.push([hh, bid, r.blank]); // UI-D：有掌櫃的首頁是圖示環（主體留給環與場景），只量小面板
      else if (r.sub !== 'home' && hh === 10) blanks.push([hh, bid + '(' + r.sub + ')', r.blank]);
    }
  }
  check('[驗收 1–3] 逐棟（白天＋夜裡，' + bids.length + ' 棟）：標頭、主體（UI-D：沒有狀態列；首頁是環或小面板）、入口 ≤6、testid 不重複、沒有被蓋住的鈕', !bad.length, bad.slice(0, 5));
  // UI-D：首頁的入口卡與「這裡」（bp-info）拿掉（SPEC-UI-D）：有掌櫃＝圖示環、沒有掌櫃＝一排小面板，「首頁沒有大片空白」那一條拿掉；留白只記下來
  const homes = blanks.filter((b) => !/\(/.test(b[1]));
  console.log('INFO  小面板首頁最長一段空白（UI-D 不再設上限 ' + BLANK_MAX + '）：' + Math.max(...homes.map((b) => b[2])));
  const ones = blanks.filter((b) => /\(/.test(b[1]));
  console.log('INFO  只有一頁的建築（不出首頁）最長一段空白：' + JSON.stringify(ones.map((b) => b[1] + ':' + b[2])));
  // 66 棟各一張首頁（白天；白天不開的在夜裡）
  if (WANT_SHOTS) {
    for (const bid of bids) {
      const hh = await ev(page, `go('${bid}', 4, 10); return S.townTab && G.isOpen(S.townTab, S.t) ? 10 : 22;`);
      let ok = await ev(page, `go('${bid}', 4, ${hh}); return !!S.townTab;`);
      if (!ok && bid === 'houxiang_0') ok = await ev(page, `const BK = window.SHL_BLACK, k0 = BK.X().known.guishi; BK.X().known.guishi = true; go('${bid}', 4, 22); window.__gs = k0; return !!S.townTab;`); // 鬼市要有人引薦才進得去：截圖時當作引薦過
      if (!ok) { shotList.push(bid + ':refused'); continue; }
      await shot(page, 'devui2f-b-' + bid + '.jpg'); shotList.push(bid);
      if (bid === 'houxiang_0') await ev(page, `window.SHL_BLACK.X().known.guishi = window.__gs; G.setTab(null); return 1;`);
    }
  }

  // ================= 3. 版面收尾的各項 =================
  // 3a 官府子頁：橫條就是標題（善惡與通緝），底下不再寫一次「官府」
  await ui(page, `go('hy_board', 5, 10)`);
  await click(page, 'btn-law');
  const lw = await ev(page, `const bar = document.querySelector('.bpov .bpbar b'), h2 = q('law-title'); return { bar: bar && bar.textContent, h2vis: !!(h2 && vis(h2)), crumb: q('bp-crumb') && q('bp-crumb').textContent };`);
  check('[UI2-f 版面] 官府子頁：橫條寫「⚖ 善惡與通緝」，底下那行標題收起來（不寫兩次）；麵包屑照舊「› 官府」', lw.bar === '⚖ 善惡與通緝' && !lw.h2vis && lw.crumb === '› 官府', lw);
  await shot(page, 'devui2f-x-law-sub.jpg');
  await ui(page, `G.setOverlay(null)`);
  // 3b 通鋪的借宿說明照所在地
  const lodge = {};
  for (const bid of ['sg_tent', 'gd12_1', 'yk08_1', 'zz18_1']) lodge[bid] = await ev(page, `go('${bid}', 5, 10); BP.go('stay'); const n = q('lodge-note'); return n && n.textContent;`);
  check('[UI2-f 版面] 借宿說明照所在地：撿骨師的棚子寫撿骨師，其他通鋪寫自己的主人家', /撿骨師/.test(lodge.sg_tent) && ['gd12_1', 'yk08_1', 'zz18_1'].every((b) => lodge[b] && !/撿骨師/.test(lodge[b]) && /疲累清零/.test(lodge[b])), lodge);
  // 3c 牙行沒到門檻：暗處頁的「偵察」有說明；看診、暗處這種只有幾顆鈕的子頁先寫一句這裡是做什麼的
  const yh = await ev(page, `go('houxiang_1', 5, 22); BP.go('dark'); return { sub: sub(), note: (document.querySelector('.bprow .bpnote') || {}).textContent, line: (document.querySelector('.bppage .bpline') || {}).textContent };`);
  check('[UI2-f 版面] 牙行（沒到門檻）：暗處頁（UI-D：從掌櫃環的「服務」進），「偵察」旁有說明，最上面一句「見不得光的事」', yh.sub === 'dark' && /門口看一眼/.test(yh.note || '') && /見不得光/.test(yh.line || ''), yh);
  await shot(page, 'devui2f-x-yahang-dark.jpg');
  const dg = await ev(page, `go('hy_apoth', 5, 10); BP.go('diag'); return (document.querySelector('.bppage .bpline') || {}).textContent;`);
  check('[UI2-f 版面] 看診子頁最上面一句說明（三秒內知道這裡能做什麼）', /把脈/.test(dg || ''), dg);
  // 3d 對話面板：組名與項目不重複（「下手／下手」）；場景選單讀同一份清單
  await ui(page, `G.setTab(null); at('huiyao', 5, 18)`);   // redoA1-6：說書人拿掉了，改用老礦工；黃昏 18:00 他在街上（下面量站得最低的人也要有人）
  const dupLbl = await ev(page, `const GN = D.PPL.GNAME, L = window.SHL_PPL.acts('np_miner', { where: 'scene' }); return L.filter((x) => x.label === GN[x.grp]).map((x) => x.tid);`);
  check('[UI2-f 版面] 對人的清單（面板、場景選單都讀它）：沒有項目跟組名同字（下手組的那項改叫「動手…」）', !dupLbl.length, dupLbl);
  // 3e 街上的面板：人站在下半條街時改貼上緣，人不被蓋住
  const sp = await ev(page, `const ns = D.PLACES.huiyao.street.filter((n) => q('npc-' + n)); return ns.map((n) => { const r = q('npc-' + n).getBoundingClientRect(), c = document.querySelector('.plan').getBoundingClientRect(); return [n, Math.round(r.top - c.top)]; });`);
  const low = sp.slice().sort((a, b) => b[1] - a[1])[0];
  await click(page, 'npc-' + low[0]);
  // UI-D：街上點人＝圖示環，擺在那個人旁邊（右邊放不下放左邊）
  const st = await ev(page, `const d = q('ring'), f = q('npc-${low[0]}'), r = f.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); const pr = d.getBoundingClientRect(); return { seen: !!h && (h === f || f.contains(h)), hit: h && (h.getAttribute('data-testid') || h.className), fig: [Math.round(r.top), Math.round(r.bottom)], panel: [Math.round(pr.top), Math.round(pr.bottom)] };`);
  check('[UI2-f 版面] 點站得最低的人（' + low[0] + '）時他看得見（環擺在他旁邊）；環不比原本的面板高（高 ' + (st.panel[1] - st.panel[0]) + '，上限 272；原本 234）', st.seen && st.panel[1] - st.panel[0] <= 272, { low, st });   // 暫掛，③ 恢復 234（老礦工多一列窯幫，三項 272）
  const st2 = await ev(page, `const f = q('npc-${low[0]}'); f.style.top = '440px'; TK.after(document.getElementById('col-center')); const d = q('ring'), a = d.getBoundingClientRect(), r = f.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { seen: !!h && (h === f || f.contains(h)), side: a.right <= r.left || a.left >= r.right };`);
  // UI-D：環擺在人的旁邊、不擺頭頂上方（「挪到頭頂上方」那一半拿掉（SPEC-UI-D））
  check('[UI2-f 版面] 人站在街的最下緣（把他挪到 440 再排一次）：環在他旁邊，人看得見', st2.seen && st2.side, st2);
  await shot(page, 'devui2f-t-street-' + low[0] + '.jpg');
  await ui(page, `G.streetClose()`);
  // redoA1-6：「縮矮」原本量說書人（兩項：閒談、動手）；灰窯只剩老礦工，他多一列窯幫（三項，高 234），改量兩項的人：破曉營清晨的新兵
  await ui(page, `at('poxiao', 5, 6.5)`); await click(page, 'npc-np_recruit');
  const st3 = await ev(page, `const d = q('ring'), pr = d.getBoundingClientRect(); return { n: document.querySelectorAll('[data-testid=ring-l1] .rgb').length, h: Math.round(pr.height) };`);
  check('[UI2-f 版面] 街上的環比原本的對話面板矮：破曉新兵的環高 ' + st3.h + '，原本 234（UI-D：第一層 ' + st3.n + ' 顆）', st3.n >= 2 && st3.h < 234, st3);
  await ui(page, `G.streetClose(); at('huiyao', 5, 18)`);
  // 3f 里程碑橫幅不蓋建築標頭
  await ui(page, `go('hy_apoth', 5, 10)`);
  const bn = await ev(page, `window.SHL_FEEL.banner('試：一生走過的路'); const a = document.querySelector('.feel-banner').getBoundingClientRect(), h = document.querySelector('.bphead').getBoundingClientRect(); return { hit: !(a.bottom <= h.top || a.top >= h.bottom || a.right <= h.left || a.left >= h.right), top: Math.round(a.top) };`);
  check('[UI2-f 版面] 里程碑橫幅出現時不蓋建築標頭（移到主體下緣）', !bn.hit, bn);
  await shot(page, 'devui2f-x-banner.jpg');
  await ev(page, `document.querySelectorAll('.feel-banner').forEach((e) => e.remove()); return 1;`);

  // ================= 4. 規則不變：固定的期望值（舊面板 bp=0 拿掉前記下的指紋，同 e2e-devui2a） =================
  // 指紋要同一個開局：照 e2e-devui2a 的開法（不設銀兩、不關動態）重開一頁
  const pA = await (async () => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); const p = await ctx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e)));
    await p.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await p.waitForSelector('[data-testid=town]'); await ev(p, 'G._debug.calmWx(true); G._debug.forceWeather("clear"); return true;'); return p; })();
  await ui(pA, `const SK = window.SHL_SICK, day = () => G.dayOf(S.t); G.setOverlay(null); S.overlay = null; S.t = 8 * 1440 + 600; K.enterNode('huiyao'); const x = SK.X(true); x.cur.fuji = { sev: 'light', day: day(), how: 'raw:meat' }; x.hist.push({ id: 'fuji', how: 'raw:meat', day: day(), sev: 'light', cure: null, cday: null }); give('herb_zx', 3); G.setTab('hy_apoth')`);
  await click(pA, 'ring-trade'); await click(pA, 'shop-0'); await click(pA, 'btn-buy'); // UI-D：買賣卡拆掉，從掌櫃環的「交易」進
  const sellI = await ev(pA, `return S.pack.findIndex((x) => x && x.k === 'herb_zx');`);
  await pA.click('[data-testid=pack-' + sellI + ']'); await click(pA, 'btn-buy');   // 2026-12-06 斜視角：灰窯的店是買賣視窗——點行囊那格入籃＝舊的 buyback-<格>，成交＝btn-sell（lib-bp 把 btn-buy 換成 trade-deal）
  await ui(pA, 'window.SHL_TRADE.close(true)'); await click(pA, 'svc-diag');   // 關掉買賣視窗（玩家按 ✕），看診照 lib-bp 走到「看診」那一層
  const fpOf = (noEq) => ev(pA, `const o = JSON.parse(JSON.stringify(S)); delete o.say; delete o.trade; delete o.meta; delete o.guide.h; if (${noEq}) Object.keys(o.listed || {}).forEach((b) => { o.listed[b] = o.listed[b].filter((r) => r.it.k !== 'eq'); }); return JSON.stringify(o);`);
  const fp0 = BPL.hash(await fpOf(true)), fp = BPL.hash(await fpOf(false));
  // redoA1-6：拿掉說書人、乞兒後存檔與人名冊變了，指紋全部不同；舊面板已拿掉無法再算，期望值改成本版重錄（舊值 6b290ae6:52785），只防之後的回歸
  // layout80 (F1)：S.listed 多記裝備列；去掉裝備列＝舊值逐位一樣（只差這一項），整份另記 layout80 新值
  // DEV-FOLK2：多了 32 個職位（沒有姓名的人改成有名字的人），整個 state 裡的 S.world.np（seats、各鎮 latent、next）、S.world.people、S.world.chron（與存檔的人名冊）跟著變，期望值重錄；
  // 把這三塊拿掉之後跟改之前（cc8d8e3）逐位一樣（九尾樓那一件另有 S.world.renlu.qlw 的 pid 往後挪 32）
  // UI-D：行囊補滿 25 格、S.hand 不預先建，指紋重錄（舊 607adf41:63686 / 95cc6fa5:68658，其餘欄位逐項比過相同）
  // 2026-12-06 鎮上只有斜視角：重錄（舊 e1aba6c2:63662／8c63f152:68634＝同一流程在 ?art=3（斜視角讓開、舊店面）照樣算得出來）。逐欄比過，差的只有斜視角那一側：
  //   早市三攤登記進 S.shops／S.listed（hy_butcher、hy_veg、hy_fish）、S.folk、早市多長出 3 個人（S.world.people／np／chron 的 pid 往後挪）、開場說明一行、買賣視窗的日誌寫法（「剛才：買了…」）；銀兩、行囊、病、看診結果逐位一樣
  check('[驗收 4] 規則不變（固定的期望值）：同一個種子買一樣、賣一樣、看診一次，結算指紋（去掉 listed 裝備列）＝斜視角重錄的 be0bfd0d:65273', fp0 === 'be0bfd0d:65273', fp0);
  check('[驗收 4] 結算指紋（layout80 整份）＝斜視角重錄的 3fd3e503:70245', fp === '3fd3e503:70245', fp);
  errs.push(...pA.errs); await pA.context().close();

  // ================= 5. 工作台：結果卡看得出器具、符案的成品不蓋符紙、鍛爐與皮架最底下有說明 =================
  const KINDS = {
    yao: { bid: 'hy_apoth', open: 'btn-open-furnace', give: 'give("herb_zx", 6);', ok: ['frec-r_hp'] },
    duan: { bid: 'hy_smith', open: 'btn-open-forge', give: 'give("ore_fe", 14); give("pig_iron", 2);', ok: ['frec-p_blade_short', 'flead-water'] },
    fu: { bid: 'hy_shrine', open: 'btn-open-fu', give: 'give("huangzhi", 10); give("zhusha", 14); give("ye_vine", 8); give("ink", 8);', ok: ['frec-r_dingpo'] },
    peng: { bid: 'hy_inn', open: 'inn-stove', give: 'give("meat", 14);', ok: ['frec-r_ra'] },
    pi: { bid: 'hy_leather', open: 'btn-open-leather', give: 'give("leather_t", 14); give("salt", 8);', ok: ['frec-v_boots', 'flead-salt', 'fmethod-sheng'] },
  };
  const guild = `window.SHL_ROUTE.ensure(); S.ident.guilds.honglu = { rank: 1, since: 1, feats: [] }; S.ident.guilds.pijiang = { rank: 1, since: 1, feats: [] }; ['v_leather', 'v_boots', 'v_belt'].forEach((r) => { if (!CR.knownList('pi').includes(r)) CR.knownList('pi').push(r); }); if (!CR.knownList('fu').includes('r_dingpo')) CR.knownList('fu').push('r_dingpo');`;
  const bench = {};
  for (const sk of Object.keys(KINDS)) {
    const K0 = KINDS[sk];
    await ui(page, `go('${K0.bid}', 6, 10); S.pack = S.pack.map(() => null); S.silver = 300; S.food = 80; S.fat = 10; ${guild} ${K0.give}`);
    await click(page, K0.open);
    for (const t of K0.ok) await click(page, t);
    await shot(page, 'devui2f-w-' + sk + '-1-filled.jpg');
    const foot = await ev(page, `const f = q('bench-foot'); return f ? f.textContent : null;`);
    await click(page, 'btn-brew');
    bench[sk] = await ev(page, `const c = q('bench-result'), st = q('bench-stage'); if (!c) return null; const a = c.getBoundingClientRect(), b = st.getBoundingClientRect(), bg = getComputedStyle(c).backgroundColor, al = +(bg.match(/,\\s*([\\d.]+)\\)$/) || [0, 1])[1];
      return { cover: Math.round(Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) * Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) / (b.width * b.height) * 100) / 100, alpha: al };`);
    bench[sk].foot = foot;
    await shot(page, 'devui2f-w-' + sk + '-2-result.jpg');
    await ui(page, `G.setOverlay(null)`);
  }
  check('[UI2-f 工作台] 結果卡疊在器具上但縮小、半透明：五種都蓋不到器具畫的一半、底色不是全不透明', Object.values(bench).every((b) => b && b.cover < 0.5 && b.alpha < 0.9), bench);
  check('[UI2-f 工作台] 鍛爐、皮架整頁最底下：原本鍛爐列、皮架列的兩行說明（不再一片空白）', /自由打/.test(bench.duan.foot || '') && /版型/.test(bench.pi.foot || ''), { duan: bench.duan.foot, pi: bench.pi.foot });
  const fuProd = await ev(page, `return D.BENCH.fu.prod;`);
  check('[UI2-f 工作台] 符案的成品從符紙右邊冒出（不蓋符紙上緣）；掀開的爐蓋靠在爐口邊（不懸空）', fuProd[0] >= 240 && /dx: 24, dy: -4/.test(src('js/ui_bench.js')), fuProd);

  // ================= 6. 對話面板四種人（截圖） =================
  if (WANT_SHOTS) {
    await ui(page, `go('hy_apoth', 7, 10)`); await click(page, 'ring-talk'); await shot(page, 'devui2f-t-bld-hy_apoth.jpg'); // UI-D：對話面板換成掌櫃的環
    await ui(page, `go('hy_apoth', 7, 23)`); await click(page, 'ring-hand'); await shot(page, 'devui2f-t-bld-night-hy_apoth.jpg'); await ui(page, `G.setTab(null)`); // UI-D：告示榜沒有掌櫃的環，夜裡上門換藥鋪
    await ui(page, `at('huiyao', 8, 11)`); await ev(page, `window.SHL_CHILD.act('open'); K.emit(); return 1;`); await shot(page, 'devui2f-t-street-kid.jpg'); await ui(page, `G.streetClose()`);
    await ui(page, `at('huiyao', 8, 18)`); await click(page, 'npc-np_miner'); await shot(page, 'devui2f-t-street-np_miner.jpg'); await ui(page, `G.streetClose()`);
  }

  // ================= 7. 待驗算：常做的事從街上起要點幾下（收尾後實測；改前＝規格 14-1 與 UI2-b、UI2-e 用舊面板實測的數） =================
  // UI-D：入口在掌櫃環上（服務 ring-svc、交易 ring-trade、對話 ring-talk → 閒聊／打點）、工作台分三步（翻一步算一下）；告示榜沒有掌櫃的環，打點換天星分號。
  //   最後一欄＝UI-D 多出來的下數（環的一層 +1；工作台翻兩步 +2），目標改成「≤ 改前＋1＋UI-D 多的」
  const CNT = [ // [事, 建築, 時, 準備, 點的順序（第一下都是街上的建築）, 驗證, 改前, UI-D 多的]
    ['入會', 'hy_apoth', 10, 'give("herb_zx", 6)', ['ring-svc', 'route-open-xuanhu', 'route-join', 'route-yes'], `window.SHL_ROUTE.rankOf('xuanhu') >= 0`, 4, 1],
    ['買', 'hy_market', 10, '', ['ring-trade', 'shop-0', 'btn-buy'], `S.silver < 3000`, 3, 0],
    ['賣', 'hy_apoth', 10, 'give("herb_zx", 2)', ['ring-trade', '@sell', 'btn-sell'], `!S.pack.some((x) => x && x.k === 'herb_zx' && x.n === 2)`, 3, 0],
    ['看診', 'hy_apoth', 10, 'const x = window.SHL_SICK.X(true); x.cur.fuji = { sev: "light", day: G.dayOf(S.t), how: "raw:meat" }', ['ring-svc', 'bp-card-diag', 'svc-diag'], `!Object.keys(window.SHL_SICK.X(true).cur).length`, 2, 1],
    ['煉藥', 'hy_apoth', 10, 'give("herb_zx", 2)', ['ring-svc', 'btn-open-furnace', 'frec-r_hp', 'btn-brew'], `G.countItem('pot_hp') > 0`, 3, 3],
    ['打鐵', 'hy_smith', 10, guild + ' give("ore_fe", 4)', ['ring-svc', 'btn-open-forge', 'frec-p_blade_short', 'btn-brew'], `!!(K.HOOKS.lastCraft && K.HOOKS.lastCraft.sk === 'duan')`, 4, 3],
    ['畫符', 'hy_shrine', 10, guild + ' give("huangzhi", 2); give("zhusha", 4); give("ye_vine", 2); give("ink", 2)', ['btn-open-fu', 'frec-r_dingpo', 'btn-brew'], `!!(K.HOOKS.lastCraft && K.HOOKS.lastCraft.sk === 'fu')`, 4, 2],
    ['做菜', 'hy_inn', 10, 'give("meat", 14); give("ginger", 2)', ['ring-svc', 'inn-stove', 'frec-r_ra', 'btn-brew'], `!!(K.HOOKS.lastCraft && K.HOOKS.lastCraft.sk === 'peng')`, 4, 3],
    ['硝皮', 'hy_leather', 10, guild + ' give("hide", 3)', ['ring-svc', 'btn-open-leather', 'btn-tan'], `G.countItem('leather_t') > 0`, 2, 3],
    ['接委託', 'hy_board', 10, '', ['bp-card-quest', '@take'], `S.quests.some((x) => x.status === 'active' && x.town === 'huiyao')`, 2, 1],
    ['交委託', 'hy_board', 10, 'const qq = S.quests.find((x) => x.status === "active" && x.town === "huiyao" && x.kind === "collect") || S.quests.find((x) => x.status === "active" && x.town === "huiyao"); if (qq) { if (qq.kind === "collect") give(qq.item, qq.need); else { qq.prog = qq.need; qq.status = "done"; } }', ['bp-card-quest', '@deliver'], `S.quests.some((x) => x.status === 'claimed')`, 2, 1],
    ['跟掌櫃說話', 'hy_market', 10, '', ['ring-talk', 'ring-chat'], `(S.talk[D.BUILDINGS.hy_market.npc] || 0) > 0`, 2, 1],
    ['打點（送小禮）', 'hy_market', 10, '', ['ring-talk', 'ring-tip', 'ev-b2:gift:small'], `!!TK.state().bub`, 3, 1],
  ];
  const counts = [];
  errs.push(...page.errs); await page.context().close();
  page = await open(browser, base); // 數點擊用新的一局（前面幾段入了洪爐會、皮匠行）
  let dd = 10;
  const stp = () => ev(page, `const e = q('bench-steps'); return e ? +e.getAttribute('data-step') : null;`);
  for (const [what, bid, hh, prep, steps, okJs, before, uid] of CNT) { // 每件事換一天：同一天回到同一棟會停在上次的子頁（4.4），從街上起算要從首頁開始
    await ui(page, `G.setOverlay(null); G.setTab(null); at(D.BUILDINGS['${bid}'].place, ${dd++}, ${hh}); S.fat = 10; S.food = 80; S.silver = 3000; S.pack = S.pack.map(() => null); ${prep}; window.__s0 = S.silver`);
    let n = 1, isoN = 0; await click(page, 'bld-' + bid);   // 斜視角：點 bld-* ＝走到門口進去（lib-bp door），仍算一下
    // 2026-12-06 鎮上只有斜視角：屋裡要走到掌櫃旁邊按 E 才開環、委託在屋裡的委託榜按 E；店是買賣視窗（shop-<i>→trade-good-<i>、買／賣→trade-deal、賣的那格＝點行囊入籃）。這幾下另記 isoN
    const isoIn = () => ev(page, `return !!window.SHL_ISO && (window.SHL_ISO.state() || {}).inside === S.townTab;`);
    const isoE = async (id) => { await ev(page, `const T = window.SHL_ISO._t, e = T.near(true).find((x) => x.id === '${id}'); if (e) T.place(e.to[0], e.to[1]); return !!e;`); await page.keyboard.press('e'); isoN++; };
    for (const s0 of steps) {
      let s = s0;
      if (await isoIn()) {
        if (/^ring-/.test(s0) && !(await ev(page, `return !!q('ring');`))) await isoE('keeper');
        if (s0 === 'bp-card-quest') { await isoE('f-board'); continue; }
        if (s0 === '@sell') s = 'pack-' + await ev(page, `return S.pack.findIndex((x) => x && x.k === 'herb_zx');`);
        else if (/^shop-\d+$/.test(s0)) s = 'trade-good-' + s0.slice(5);
        else if (s0 === 'btn-buy' || s0 === 'btn-sell') s = 'trade-deal';
      }
      if (s0 === '@sell' && s === s0) s = 'buyback-' + await ev(page, `return S.pack.findIndex((x) => x && x.k === 'herb_zx');`);
      if (s0 === '@take') s = await ev(page, `const b = Array.from(document.querySelectorAll('[data-testid^="bounty-"]')).find((e) => !e.disabled && /揭榜/.test(e.textContent)); return b && b.getAttribute('data-testid');`);
      if (s0 === '@deliver') s = await ev(page, `const b = Array.from(document.querySelectorAll('[data-testid^="bounty-"]')).find((e) => !e.disabled && /交付/.test(e.textContent)); return b && b.getAttribute('data-testid');`);
      if (!s) { n = -99; break; }
      const d0 = await stp(); await page.evaluate(STEPTO, s); const d1 = await stp(); if (d0 !== null && d1 !== null) n += Math.abs(d1 - d0); // 工作台翻步（下一步／返回）也算
      try { await page.click('[data-testid="' + s + '"]', { timeout: 5000 }); n++; if (s === 'trade-deal' && (await page.$('.tw-deal.armed'))) { await page.click('[data-testid=trade-deal]'); isoN++; } }   /* 買賣視窗（斜視角的店）大筆的「再按一次成交」：算進斜視角多的那幾下 */ catch (e) { console.log('INFO  ' + what + ' 點不到 ' + s + '：' + JSON.stringify(await ev(page, `const el = q('${s}'); return { tab: S.townTab, ov: S.overlay, talk: TK.state(), vis: el && getComputedStyle(el).visibility, dis: el && el.disabled, title: el && (el.title || el.textContent).slice(0, 60), fwarn: (q('fwarn') || {}).textContent, body: (document.querySelector('.bpbody') || {}).className };`))); n = -99; break; }
    }
    const ok = n > 0 && await ev(page, `return !!(${okJs});`);
    counts.push({ what, before, uid, iso: isoN, after: n + isoN, ok });
  }
  console.log('INFO  待驗算（從街上起要點幾下；改前→改後）：' + counts.map((c) => c.what + ' ' + c.before + '→' + c.after + (c.iso ? '（斜視角多的 ' + c.iso + '）' : '') + (c.ok ? '' : '（沒做成）')).join('、'));
  check('[14-1] 常做的事都從街上點得到而且真的做成；常用路徑不多於改前＋1＋UI-D 多的（環的一層、工作台翻步）＋斜視角多的（屋裡走到掌櫃／委託榜按 E、買賣視窗的再按一次成交）', counts.every((c) => c.ok && c.after <= c.before + 1 + c.uid + c.iso), counts.filter((c) => !c.ok || c.after > c.before + 1 + c.uid + c.iso));

  if (WANT_SHOTS) {
    const big = shotSizes.filter((x) => x[1] > 200 * 1024);
    check('[截圖] ' + shotSizes.length + ' 張都是 1280×720 JPEG、每張 ≤200KB；66 棟各一張首頁（' + shotList.filter((x) => !/refused/.test(x)).length + ' 張，擋在門外的：' + shotList.filter((x) => /refused/.test(x)).join('、') + '）', !big.length, big);
  }
  errs.push(...page.errs);
  check('[全程] 沒有 console 錯誤', !errs.length, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
