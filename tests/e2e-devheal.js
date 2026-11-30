/* 《山海錄》DEV-HEAL 懸壺社做完整 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devheal.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devheal-1129/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-FAC.md 2.1–2.6；SPEC-CRAFT.md 4.2、4.3、第 9 節；SPEC-ROUTE.md 3.8。
 * 病患的症狀用框架的修正器固定（Time.mod 'heal.symptomW' 只留要測的症狀）；兩症、重症的機率暫時改 D.ROUTE.HEAL 的 pTwo／pSevere，測完還原。
 * 成品用煉藥引擎直接做（SHL_CRAFT.compute＋product，與 tests/e2e-devcraft.js 的 T.mk 同法）。
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devheal-1129');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;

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

// 版面稽核（同 tests/e2e-devroute.js；另外把行醫的病患卡、選藥列也查按鈕與文字有沒有超出框）
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const out = { scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight, cols: {}, overlaps: [], escapes: [], clipped: [], ovOverlaps: [], boxOver: [] };
    ['col-left', 'col-center', 'col-right'].forEach((id) => { const r = document.getElementById(id).getBoundingClientRect(); out.cols[id] = { x: r.left, w: r.width }; });
    const skipSel = '#tip, #shoptip, .overlay';
    const inside = (r, R) => r.left >= R.left - 0.5 && r.right <= R.right + 0.5 && r.top >= R.top - 0.5 && r.bottom <= R.bottom + 0.5;
    const texts = [], ovTexts = [];
    const ov = document.querySelector('.overlay'), scroller = ov && (ov.querySelector('.rtpanel') || ov.querySelector('.jbody') || ov.querySelector('.olog'));
    const view = scroller ? scroller.getBoundingClientRect() : null;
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
        else if (ov && ov.contains(el) && (!view || !scroller.contains(el) || (r.top >= view.top - 1 && r.bottom <= view.bottom + 1))) ovTexts.push({ el, text: n.nodeValue.trim().slice(0, 16), r });
      });
      if (!covered && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2) && cs.overflow === 'hidden' && el.clientWidth > 0 && !el.classList.contains('logbox')) out.clipped.push({ text: el.textContent.trim().slice(0, 24), sw: el.scrollWidth, cw: el.clientWidth });
    }
    const ovl = (list, sink) => { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j]; if (a.el === b.el) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 2 && w * h > 4) sink.push([a.text, b.text, Math.round(w), Math.round(h)]);
    } };
    ovl(texts, out.overlaps); ovl(ovTexts, out.ovOverlaps);
    out.ovEsc = [];
    if (ov) {
      const R = ov.getBoundingClientRect();
      ov.querySelectorAll('*').forEach((el) => { if (el.children.length) return; const r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && el.textContent.trim() && !el.closest('.rtpanel') && !el.closest('.jbody') && !el.closest('.olog') && !inside(r, R)) out.ovEsc.push(el.textContent.trim().slice(0, 16)); });
      if (scroller && !inside(scroller.getBoundingClientRect(), R)) out.ovEsc.push('捲動區本身超出總覽框');
      // 行醫的卡片、選藥列、圖譜格：裡面的字不能超出自己的框；省略號裁切的字列出來
      ov.querySelectorAll('.hlpt, .hlmed, .rtjob, .dexr, .rtvback .evopt').forEach((b) => { const B = b.getBoundingClientRect(); b.querySelectorAll('b, span, em, button').forEach((s) => { const q = s.getBoundingClientRect(); if (q.width && getComputedStyle(s).display !== 'none' && (q.right > B.right + 0.5 || q.bottom > B.bottom + 0.5)) out.boxOver.push(s.textContent.slice(0, 14)); }); });
      ov.querySelectorAll('.rtjob .rt b, .hlmed .hlmn b, .hlmed .hlmn span').forEach((el) => { if (el.scrollWidth > el.clientWidth + 1) out.clipped.push({ text: el.textContent.trim().slice(0, 24), sw: el.scrollWidth, cw: el.clientWidth }); });
    }
    out.textCount = texts.length; out.ovCount = ovTexts.length;
    return out;
  });
  check('[' + label + '] 1280×720 單屏無全頁捲動', r.scrollW <= 1280 && r.scrollH <= 720, r.scrollW + '×' + r.scrollH);
  check('[' + label + '] 三欄寬 240/796/220', r.cols['col-left'].w === 240 && r.cols['col-center'].w === 796 && r.cols['col-right'].w === 220, r.cols);
  check('[' + label + '] 文字無重疊（' + r.textCount + ' 段）、無溢出欄外、無被裁切', r.overlaps.length === 0 && r.escapes.length === 0 && r.clipped.length === 0, { ov: r.overlaps.slice(0, 4), esc: r.escapes.slice(0, 4), clip: r.clipped.slice(0, 4) });
  check('[' + label + '] 總覽文字不超出框、看得到的部分不重疊（' + r.ovCount + ' 段）、卡片裡的字不出框', r.ovEsc.length === 0 && r.ovOverlaps.length === 0 && r.boxOver.length === 0, { esc: r.ovEsc.slice(0, 5), ov: r.ovOverlaps.slice(0, 5), box: r.boxOver.slice(0, 5) });
}
async function shot(page, name) {
  await page.waitForTimeout(150);
  await audit(page, name);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, R = window.SHL_ROUTE, HL = R.heal, D = window.SHL_DATA, K = G._k, TM = G.Time, CR = G.Craft, HC = D.ROUTE.HEAL; let S = G.state;'
  + 'const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); };'
  + 'const adv = (h) => { const end = S.t + Math.round(h * 60); while (S.t < end) { keep(); G._debug.passTime(Math.min(6, (end - S.t) / 60)); } keep(); };'
  + 'const toDayHour = (d, hh) => { const t = (d - 1) * 1440 + hh * 60; if (t > S.t) adv((t - S.t) / 60); };'
  + 'const daytime = () => { const m = S.t % 1440; if (m < 540 || m > 900) toDayHour(G.dayOf(S.t) + (m > 900 ? 1 : 0), 10); };'
  + 'const town = (loc, tab) => { G.setOverlay(null); S.overlay = null; if (tab) daytime(); K.enterNode(loc); if (tab) G.setTab(tab); };'
  + 'const roomy = () => { if (!S.equip.bag || S.equip.bag.base !== "bag_trade") { S.equip.bag = G._debug.newEq("bag_trade").eq; K.padPack(); } S.pack = S.pack.map(() => null); S.ground.items = []; };'
  + 'const give = (k, n, q) => G._debug.addItem(q ? { k, n, q } : { k, n });'
  + 'const day = () => G.dayOf(S.t);'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  // 用引擎做一份成品放進行囊：mats＝[[k, n, q]]；rid＝圖譜 id（null＝自由配）
  + 'const mk = (mats, lead, method, grade, rid, n) => { const inp = mats.map(([k, c, q]) => ({ k, n: c, q: q || "white" })); const res = CR.compute("yao", inp, lead, method); const RR = rid ? CR.recipe("yao", rid) : null; const P = CR.product("yao", res, RR, grade || "white", [], null); const it = P.plain ? { k: P.k, n: n || 1 } : { k: P.k, n: n || 1, m: P.m }; G._debug.addItem(it); return it; };'
  + 'const idx = (pred) => S.pack.findIndex((x) => x && pred(x));'
  // 只留某些症狀（症狀權重修正器）；回傳解除函式
  + 'const only = (...ids) => { const fn = TM.mod("heal.symptomW", (c) => (ids.includes(c.sym) ? 1 : 0)); return () => TM.unmod("heal.symptomW", fn); };'
  + 'const clearPt = () => { const x = HL.X(true); x.pt = {}; };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForSelector('[data-testid=town]');
  await ev(page, `G._debug.craftForce({ grade: 0, up: 0.99, ruin: 0.99, blast: 0.99, all: 0.5 }); return true;`);

  // ================= 沒入會：行為與存檔照舊 =================
  const z0 = await ev(page, `town('huiyao', 'hy_apoth'); const acts = R.actionsAt('entry').map((a) => a.id); adv(30); return { ident: S.ident, acts, ruin: TM.modMul('craft.ruinMul', { sk: 'yao', scene: 'town', B: D.BUILDINGS.hy_apoth }), list: HL.patients('hy_apoth').length };`);
  check('[沒入會] 不寫 S.ident（過一天、天候事件都不寫）；入口沒有行醫鈕；煉壞修正器是 1', z0.ident === undefined && !z0.acts.includes('heal') && z0.ruin === 1, z0);

  // ================= 入會（採藥人）：只能看症狀 =================
  await ui(page, `roomy(); town('huiyao', 'hy_apoth'); give('herb_zx', 6); R.open('xuanhu'); R.uiAct('ask:join'); R.uiAct('yes:join')`);
  const j0 = await ev(page, `return { rank: R.rankOf('xuanhu'), acts: R.actionsAt('entry').map((a) => a.id), counts: ['hy_apoth', 'dy_apoth', 'px_medic'].map((e) => HL.count(e, day())) };`);
  check('[入會] 交止血草 ×6 成為採藥人；入口多一個「行醫」專屬動作（採藥人也看得到）', j0.rank === 0 && j0.acts.includes('heal'), j0);
  check('[行醫・名額] 平常：回春藥鋪 2、藥攤 1、傷兵帳 3', j0.counts.join() === '2,1,3', j0);
  await ui(page, `R.uiAct('act:heal')`);
  const w0 = await ev(page, `const p = HL.patients('hy_apoth')[0]; return { view: !!document.querySelector('[data-testid=route-view-heal]'), sel: document.querySelectorAll('[data-testid^=heal-sel-]').length, sym: (document.querySelector('[data-testid=heal-sym-0]') || {}).textContent, who: document.querySelector('[data-testid=heal-who]').textContent, can: HL.give(p.id, 0), why: lastLog() };`);
  check('[行醫・採藥人] 看得到病患與症狀，但沒有「看診」鈕；硬下藥被拒「要社徒以上」', w0.view && w0.sel === 0 && w0.sym && /只能在旁邊看/.test(w0.who) && w0.can === false && /要社徒以上/.test(w0.why), w0);
  await shot(page, 'devheal-01-watch-apprentice.png');

  // ================= 訂製差事：只收有正式名字的藥 =================
  // 找一張金創藥水的訂製單（每天 2 張，世界擲骰；往後找幾天）
  const o1 = await ev(page, `G.setOverlay(null); S.overlay = null; let o = null; for (let d = day(); d < day() + 40 && !o; d++) o = R.offers('xuanhu', 'hy_apoth', d).find((x) => x.kind === 'order' && x.item === 'pot_hp');
    if (!o) return { none: true }; const dd = +o.oid.split(':')[2]; if (dd > day()) toDayHour(dd, 10); roomy(); town('huiyao', 'hy_apoth'); R.take(o.oid);
    const j = S.jobs.find((x) => x.kind === 'order');
    // 自由配的「止血」無名藥 ×3（止血草＋酒：沒有對得上的圖譜）
    mk([['herb_zx', 3]], 'wine', null, 'white', null, 3);
    const free = R.jobReady(j);
    // 照圖譜做、良品（帶實例資料，物品仍是 pot_hp）×3
    mk([['herb_zx', 2]], 'water', null, 'blue', 'r_hp', 3);
    const named = R.jobReady(j); const s0 = S.silver, r0 = S.rep.xuanhu || 0; R.turnIn(j.id);
    return { j: { item: j.item, n: j.n, pay: j.pay }, free: free.why, named: named.ok, got: S.silver - s0, rep: (S.rep.xuanhu || 0) - r0, freeLeft: idx((x) => x.m && !x.m.named) >= 0, want: Math.round(D.PRICES.huiyao.pot_hp * 3 * 1.5) + 4 };`);
  check('[訂製] 打開：金創藥水 ×3 的訂製單；自由配的無名藥交不了（還差金創藥水）', !o1.none && /還差：金創藥水 0\/3/.test(o1.free) && o1.freeLeft, o1);
  check('[訂製] 照圖譜做的名藥（良品）交得了：銀兩 round(收購價×3×1.5)+4、聲望 +2', o1.named && o1.got === o1.want && o1.rep === 2, o1);
  // 「親手煉」功績：店裡買的不算，自己煉過的才算
  const f1 = await ev(page, `const t0 = R.tallyOf('xh:brew'); return { t0, made: (CR.rec('yao').made['金創藥水'] || {}).n || 0 };`);
  check('[功績・親手煉] 交的金創藥水沒在藥典「做過的成品」裡 → 不算功績（店裡買的、別人給的不算）', f1.t0 === 0 && f1.made === 0, f1);
  const f2 = await ev(page, `town('huiyao', 'hy_apoth'); const mkBrew = () => { give('herb_zx', 2); G.furnaceClear(); G.furnaceAdd('herb_zx', 2); G.furnaceLead('water'); return G.furnaceBrew(); };
    for (let i = 0; i < 4; i++) { daytime(); town('huiyao', 'hy_apoth'); mkBrew(); }
    const made = CR.rec('yao').made['金創藥水'].n;
    // 找下一張金創藥水訂製單，交 3 份（自己煉的 4 份裡的 3 份）
    let o = null; for (let d = day(); d < day() + 40 && !o; d++) o = R.offers('xuanhu', 'hy_apoth', d).find((x) => x.kind === 'order' && x.item === 'pot_hp' && !S.ident.taken[x.oid]);
    const dd = +o.oid.split(':')[2]; if (dd > day()) toDayHour(dd, 10); town('huiyao', 'hy_apoth'); R.take(o.oid); const j = S.jobs.find((x) => x.kind === 'order'); R.turnIn(j.id);
    const a = R.tallyOf('xh:brew');
    // 再一張：交 3 份，其中自己煉的只剩 1 份 → 只算 1
    let o2 = null; for (let d = day(); d < day() + 40 && !o2; d++) o2 = R.offers('xuanhu', 'hy_apoth', d).find((x) => x.kind === 'order' && x.item === 'pot_hp' && !S.ident.taken[x.oid]);
    const d2 = +o2.oid.split(':')[2]; if (d2 > day()) toDayHour(d2, 10); town('huiyao', 'hy_apoth'); give('pot_hp', 2); R.take(o2.oid); const j2 = S.jobs.find((x) => x.kind === 'order'); R.turnIn(j2.id);
    return { made, a, b: R.tallyOf('xh:brew'), cond: R.gateConds('xuanhu', 1).map((c) => c.txt).join('｜') };`);
  check('[功績・親手煉] 自己煉了 4 份金創藥水：交 3 份算 3；再交 3 份（自己煉的只剩 1 份）只再算 1；升階條件寫出進度', f2.made === 4 && f2.a === 3 && f2.b === 4 && /親手煉 10 份藥.*（4\/10）/.test(f2.cond), f2);

  // ================= 升社徒：教止血散、祛瘴丸（已悟出的不重複） =================
  // 照正常玩法走到社徒：每天在回春藥鋪接單；供料自己備料（模擬採到），訂製在藥鋪的藥爐照方子煉；不改聲望、不灌功績計數
  const g1 = await ev(page, `const d0 = day(); const BREW = { pot_hp: [['herb_zx', 2], 'water'], pot_ft: [['leaf_qx', 2], 'water'], antidote: [['leech_gland', 1], 'honey'] };
    const brew = (k) => { const [m, lead] = BREW[k]; give(m[0], m[1]); if (lead === 'honey') give('honey', 1); daytime(); town('huiyao', 'hy_apoth'); G.furnaceClear(); G.furnaceAdd(m[0], m[1]); G.furnaceLead(lead); G.furnaceBrew(); };
    let n = 0; S.recipes = S.recipes.filter((x) => x !== 'r_zx' && x !== 'r_zhang');
    while (!R.canRankUp('xuanhu').ok && n++ < 40) {
      daytime(); town('huiyao', 'hy_apoth');
      R.offers('xuanhu', 'hy_apoth').forEach((o) => { if (o.min <= R.rankOf('xuanhu') && R.canTake(o).ok) R.take(o.oid); });
      R.myJobs('xuanhu').forEach((j) => { if (j.kind === 'supply') give(j.item, j.n); if (j.kind === 'order') while (G.countItem(j.item) < j.n) brew(j.item); daytime(); town('huiyao', 'hy_apoth'); R.turnIn(j.id); });
      toDayHour(day() + 1, 10);
    }
    town('huiyao', 'hy_apoth'); return { days: day() - d0, rep: S.rep.xuanhu, brew: R.tallyOf('xh:brew'), ok: R.canRankUp('xuanhu').ok, why: R.canRankUp('xuanhu').why };`);
  check('[完整流程・升社徒] 不灌數字：每天接單、自己煉藥交訂製，' + g1.days + ' 天後聲望 ≥12、親手煉 ≥10，可以升社徒', g1.ok && g1.rep >= 12 && g1.brew >= 10, g1);
  await ui(page, `town('huiyao', 'hy_apoth'); S.recipes.push('r_zhang'); R.open('xuanhu'); R.uiAct('ask:rank'); R.uiAct('yes:rank')`);
  const u1 = await ev(page, `return { rank: R.rankOf('xuanhu'), zx: S.recipes.filter((x) => x === 'r_zx').length, zh: S.recipes.filter((x) => x === 'r_zhang').length, hc: S.recipes.includes('r_hc'), log: lastLog(4), perks: document.querySelector('.rtperks').textContent };`);
  check('[升社徒] 社徒；學會止血散；祛瘴丸已自己悟出不重複；回春丹還沒學', u1.rank === 1 && u1.zx === 1 && u1.zh === 1 && !u1.hc && /傳你方子：「止血散」/.test(u1.log) && /祛瘴丸你自己悟出過了/.test(u1.log), u1);
  check('[好處・畫面] 好處欄寫出配方名、煉壞機率減半、行醫、診療半價、留貨', /配方：止血散、祛瘴丸/.test(u1.perks) && /煉壞機率減半/.test(u1.perks) && /行醫：替病患下藥/.test(u1.perks) && /傷兵帳診療半價/.test(u1.perks) && /稀有藥材/.test(u1.perks), u1.perks);
  check('[升社徒・畫面] 行會總覽的訊息列寫出學到的方子', /傳你方子：「止血散」/.test(await page.textContent('[data-testid=route-msg]')));
  await shot(page, 'devheal-02a-rankup-teach.png');
  await ui(page, `G.setOverlay(null); S.overlay = null; S.overlay = 'log'`);
  await shot(page, 'devheal-02b-rankup-teach-log.png');
  await ui(page, `S.overlay = 'journal'; S.journalTab = 'dex'`);
  await page.evaluate(() => { const b = document.querySelector('#col-center .jbody'); const r = document.querySelector('[data-testid=dex-recs]'); if (b && r) b.scrollTop = r.offsetTop - b.offsetTop - 30; });
  const dx = await ev(page, `return { zx: (document.querySelector('[data-testid=dex-src-r_zx]') || {}).textContent, hc: (document.querySelector('[data-testid=dex-src-r_hc]') || {}).textContent, qh: (document.querySelector('[data-testid=dex-src-r_qh]') || {}).textContent, hp: (document.querySelector('[data-testid=dex-src-r_hp]') || {}).textContent, data: [CR.recipe('yao', 'r_zx').src, CR.recipe('yao', 'r_hc').src] };`);
  check('[藥典・來源] 止血散「懸壺社社徒教」、回春丹與驅寒湯「懸壺社藥師教」（craft_data 的 src 欄補 rank）', /懸壺社社徒教/.test(dx.zx) && /懸壺社藥師教/.test(dx.hc) && /懸壺社藥師教/.test(dx.qh) && /開局會/.test(dx.hp) && dx.data[0].rank === 1 && dx.data[1].rank === 2, dx);
  await shot(page, 'devheal-03-dex-source.png');

  // ================= 訂製（新方）社徒才接得了；高階要藥師 =================
  const o3 = await ev(page, `G.setOverlay(null); S.overlay = null; town('huiyao', 'hy_apoth'); S.jobs = S.jobs.filter((j) => j.f !== 'xuanhu'); S.ident.taken = {};
    let zx = null, hc = null; for (let d = day(); d < day() + 60 && (!zx || !hc); d++) R.offers('xuanhu', 'hy_apoth', d).forEach((x) => { if (x.item === 'pot_zx' && !zx) zx = x; if (x.item === 'dan_hc' && !hc) hc = x; });
    const r = R.rankOf('xuanhu'); R.mem('xuanhu').rank = 0; const lock0 = R.canTake(Object.assign({}, zx, { entry: 'hy_apoth' })).why; R.mem('xuanhu').rank = r;
    const lockHc = R.canTake(hc).why;
    return { zx: zx && zx.pay, hc: hc && hc.pay, min: [zx.min, hc.min], lock0, lockHc, wantZx: Math.round(D.PRICES.huiyao.pot_zx * 3 * 1.5) + 4 };`);
  check('[訂製・新方] 止血散 ×3 要社徒（採藥人被拒）；用懸壺社教的方子做的，聲望 +3', o3.min[0] === 1 && /要社徒以上/.test(o3.lock0) && o3.zx.rep === 3 && o3.zx.silver === o3.wantZx, o3);
  check('[訂製・高階] 回春丹 ×2 要藥師（社徒被拒）', o3.min[1] === 2 && /要藥師以上/.test(o3.lockHc) && o3.hc.rep === 3, o3);

  // ================= 好處：價錢 =================
  const b1 = await ev(page, `roomy(); town('huiyao', 'hy_apoth'); give('herb_zx', 1); give('pot_hp', 1); const h = S.pack.find((x) => x && x.k === 'herb_zx'), p = S.pack.find((x) => x && x.k === 'pot_hp');
    // DEV-BAL2：藥鋪自己也賣金創藥水，收購價另受「不高於這家店售價 ×0.8」限制；raw＝暫時把架上的金創藥水拿掉量到的未受限收購價
    const raw = () => { const keep = S.shops.hy_apoth, kl = S.listed; S.shops.hy_apoth = keep.filter((x) => x.it.k !== 'pot_hp'); S.listed = {}; const v = G.sellPrice(p); S.shops.hy_apoth = keep; S.listed = kl; return v; };
    const shelf = () => G.buyPrice(G.shopRows().find((x) => x.it.k === 'pot_hp'));
    const r = R.rankOf('xuanhu'); const at = (rk) => { R.mem('xuanhu').rank = rk; const B = D.BUILDINGS.hy_apoth; return [Math.round(R.sellMult(h, B) * 100) / 100, Math.round(R.sellMult(p, B) * 100) / 100, Math.round(R.buyMult(null, B) * 100) / 100, G.sellPrice(p), raw(), shelf()]; };
    const out = { r0: at(0), r1: at(1), r2: at(2) }; R.mem('xuanhu').rank = r;
    return out;`);
  // DEV-BAL2 改寫：原斷言要求成藥收購價隨階遞增（r0 ≤ r1 ≤ r2）。收購價上限加上後，藥師的八折買價讓同店上限跟著降，
  // 所以遞增改看未受限的收購價（raw），實際收購價＝min(raw, ⌊這家店的金創藥水買價 ×0.8⌋)
  check('[好處・價錢] 藥鋪收購：採藥人藥材 +10%（成藥不加）；社徒藥材與成藥 +15%、買價九折；藥師 +20%、八折（未受限收購價隨階遞增）', b1.r0.slice(0, 3).join() === '1.1,1,1' && b1.r1.slice(0, 3).join() === '1.15,1.15,0.9' && b1.r2.slice(0, 3).join() === '1.2,1.2,0.8' && b1.r0[4] <= b1.r1[4] && b1.r1[4] <= b1.r2[4], b1);
  check('[DEV-BAL2] 同店收購價上限：各階實際收購價＝min(未受限, ⌊藥鋪金創藥水買價 ×0.8⌋)，且一定低於買價（買進賣回不賺）', ['r0', 'r1', 'r2'].every((k) => b1[k][3] === Math.min(b1[k][4], Math.floor(b1[k][5] * 0.8)) && b1[k][3] < b1[k][5]), b1);

  // ================= 好處：社徒在藥鋪的藥爐煉，煉壞機率減半 =================
  const ru = await ev(page, `const m = (B) => TM.modMul('craft.ruinMul', { sk: 'yao', scene: 'town', B });
    const r = R.rankOf('xuanhu'); R.mem('xuanhu').rank = 0; const m0 = m(D.BUILDINGS.hy_apoth); R.mem('xuanhu').rank = r;
    // 端到端：同一串擲骰（藥爐次數、成品數相同）各煉 160 爐，看煉壞的次數；擲骰不強制煉壞（讓它走 host 的世界擲骰）
    G._debug.craftForce({ grade: 0, up: 0.99, blast: 0.99, aff0: 0.5, aff1: 0.5 }); roomy(); town('huiyao', 'hy_apoth'); S.prof.yao = { lv: 0, xp: 0 };
    const one = (rk, i) => { R.mem('xuanhu').rank = rk; S.pack = S.pack.map(() => null); CR.rec('yao').n = 500 + i; S.stats.crafts = 900 + i; give('herb_zx', 8); G.furnaceClear(); G.furnaceAdd('herb_zx', 8); G.furnaceLead('water'); const last = S.log[S.log.length - 1]; keep(); S.t = Math.floor(S.t / 1440) * 1440 + 600; const it = G.furnaceBrew(); if (!it) window.__nobrew = (window.__nobrew || 0) + 1; return S.log.slice(S.log.indexOf(last) + 1).some((l) => /火候沒拿捏好/.test(l.text)); };
    const a = [], b = []; for (let i = 0; i < 160; i++) { a.push(one(0, i)); b.push(one(1, i)); S.prof.yao = { lv: 0, xp: 0 }; }
    R.mem('xuanhu').rank = r; G._debug.craftForce({ grade: 0, up: 0.99, ruin: 0.99, blast: 0.99, all: 0.5 }); roomy();
    return { m0, m1: m(D.BUILDINGS.hy_apoth), medic: m(D.BUILDINGS.px_medic), wild: TM.modMul('craft.ruinMul', { sk: 'yao', scene: 'wild', B: null }), n0: a.filter(Boolean).length, n1: b.filter(Boolean).length, nobrew: window.__nobrew || 0, subset: b.every((x, i) => !x || a[i]) };`);
  check('[好處・煉壞減半] 修正器：社徒在藥鋪 0.5；採藥人、傷兵帳的爐、野外都是 1', ru.m0 === 1 && ru.m1 === 0.5 && ru.medic === 1 && ru.wild === 1, ru);
  check('[好處・煉壞減半] 端到端：同一串擲骰各煉 160 爐，社徒煉壞的爐是採藥人煉壞的子集、次數約一半', ru.n0 >= 3 && ru.subset && ru.n1 < ru.n0 && ru.n1 <= Math.ceil(ru.n0 * 0.75), ru);

  // ================= 行醫：社徒下藥 =================
  const setH = `HC.pTwo = 0; HC.pSevere = 0;`;
  await ui(page, `roomy(); ${setH} town('huiyao', 'hy_apoth'); clearPt(); window.__un = only('wound'); mk([['herb_zx', 2], ['leech_gland', 1]], 'salt', null, 'white', 'r_zx', 2); mk([['herb_zx', 2], ['leech_gland', 1]], 'salt', null, 'blue', 'r_zx', 1); mk([['herb_zx', 3]], 'wine', null, 'white', null, 2); give('pot_ft', 2); give('antidote', 1); R.open('xuanhu'); R.uiAct('act:heal')`);
  const h0 = await ev(page, `const L = HL.patients('hy_apoth'); return { n: L.length, syms: L.map((p) => p.syms.join('+')), sel: document.querySelectorAll('[data-testid^=heal-sel-]').length };`);
  check('[行醫・社徒] 病患清單：2 位外傷流血；每位都有「看診」鈕', h0.n === 2 && h0.syms.join() === 'wound,wound' && h0.sel === 2, h0);
  await shot(page, 'devheal-04-patient-list.png');
  await page.click('[data-testid=heal-sel-0]');
  const h1 = await ev(page, `return { meds: document.querySelectorAll('[data-testid^=heal-med-]').length, txt: document.querySelector('[data-testid=heal-pick]').textContent };`);
  check('[行醫・選藥] 點看診 → 列出行囊裡的藥（主性、無名、對症診金）', h1.meds === 5 && /止血為主/.test(h1.txt) && /無名/.test(h1.txt) && /對症診金 8 兩/.test(h1.txt), h1);
  await shot(page, 'devheal-05-pick-medicine.png');
  // 對症：凡品止血散（名藥） → 診金 round(12×1.5)=18、聲望 +1、輕善、花 0.5 小時（DEV-BAL1：止血散灰窯行情 5 → 12，診金跟著收購價走）
  // DEV-DARK-b（SPEC-DARK 3.4）：社員在藥鋪的藥爐照方子煉的凡品帶藥印（m.sign），不再是沒有 m 的店貨樣子
  const zxi = await ev(page, `return idx((x) => x.k === 'pot_zx' && (!x.m || (x.m.sign && x.m.grade === 'white')));`);
  const h2pre = await ev(page, `return { t: S.t, s: S.silver, r: S.rep.xuanhu, k: S.karma ? S.karma.k : 0, kl: S.karma ? S.karma.log.length : 0, n: G.countItem('pot_zx') };`);
  await page.click('[data-testid=heal-give-' + zxi + ']');
  const h2 = await ev(page, `const p = HL.patients('hy_apoth')[0]; return { dt: S.t - ${h2pre.t}, fee: S.silver - ${h2pre.s}, rep: Math.round((S.rep.xuanhu - ${h2pre.r}) * 100) / 100, used: ${h2pre.n} - G.countItem('pot_zx'), st: HL.stateOf(p.id), msg: document.querySelector('[data-testid=route-msg]').textContent, karma: S.karma.log.slice(-1)[0], kdk: S.karma.k - ${h2pre.k}, cured: R.tallyOf('xh:cure') };`);
  check('[行醫・對症] 止血散治外傷流血：藥用掉 1 份、花 0.5 小時、診金 18 兩（DEV-BAL1：收購價 12 × 1.5）、聲望 +1', h2.dt === 30 && h2.used === 1 && h2.fee === 18 && h2.rep === 1 && h2.st.done && /治好了/.test(h2.msg), h2);
  check('[行醫・善惡] 治好算輕善：善惡系統記一筆「送藥」（SHL_LAW.act give_potion）', h2.karma && h2.karma.id === 'give_potion' && h2.kdk > 0, h2);
  await shot(page, 'devheal-06-cured.png');
  // 不對症：提神湯藥給外傷流血 → 藥用掉、沒有診金、當天不能再試
  await page.click('[data-testid=heal-sel-1]');
  const fti = await ev(page, `return idx((x) => x.k === 'pot_ft');`);
  const h3pre = await ev(page, `return { s: S.silver, r: S.rep.xuanhu, n: G.countItem('pot_ft') };`);
  await page.click('[data-testid=heal-give-' + fti + ']');
  const h3 = await ev(page, `const p = HL.patients('hy_apoth')[1]; const again = HL.give(p.id, idx((x) => x.k === 'pot_zx')); return { fee: S.silver - ${h3pre.s}, rep: S.rep.xuanhu - ${h3pre.r}, used: ${h3pre.n} - G.countItem('pot_ft'), st: HL.stateOf(p.id), again, why: lastLog(), btn: !!document.querySelector('[data-testid=heal-sel-1]'), card: document.querySelector('[data-testid=heal-st-1]').textContent };`);
  check('[行醫・不對症] 提神湯藥給外傷流血：藥用掉、沒有診金與聲望；同一位當天不能再試', h3.used === 1 && h3.fee === 0 && h3.rep === 0 && h3.st.fail && h3.again === false && /今天看過了/.test(h3.why) && !h3.btn && /沒起色/.test(h3.card), h3);
  await ui(page, `R.uiAct('act:heal')`);
  await ui(page, `R.ui.arg = null`);
  await page.evaluate(() => { const m = document.querySelector('[data-testid=route-msg]'); return m && m.textContent; });
  await ui(page, `R.say(${JSON.stringify('')} + S.log.filter((l) => /沒有效/.test(l.text)).slice(-1)[0].text, 'bad')`);
  await shot(page, 'devheal-07-wrong.png');

  // 無名藥打折、品級加成（換一天的病患）
  const h4 = await ev(page, `adv(24); daytime(); town('huiyao', 'hy_apoth'); clearPt(); const L = HL.patients('hy_apoth');
    const fi = idx((x) => x.m && !x.m.named), it = S.pack[fi], want = Math.round(it.m.val * 1 * 0.7 * 1.5);
    const s0 = S.silver, r0 = S.rep.xuanhu; HL.give(L[0].id, fi); const free = { fee: S.silver - s0, rep: Math.round((S.rep.xuanhu - r0) * 100) / 100, want, msg: lastLog(4) }; // DEV-FAVOR：治好之後多一行「灰窯鎮好感 +1」
    const bi = idx((x) => x.k === 'pot_zx' && x.m && x.m.grade === 'blue'); const s1 = S.silver; HL.give(L[1].id, bi); const blue = { fee: S.silver - s1, want: Math.round(12 * 1.6 * 1.5) };
    return { free, blue };`);
  check('[行醫・無名藥] 自由配的「止血」無名藥主性對也算對症；診金＝無名藥收購價（七成）× 1.5、聲望 ×0.7', h4.free.fee === h4.free.want && h4.free.rep === 0.7 && /無名藥，診金與聲望打七成/.test(h4.free.msg), h4.free);
  check('[行醫・品級] 良品止血散的診金較高：12 × 1.6（良品）× 1.5 = 29 兩（凡品 18 兩；DEV-BAL1 行情 5 → 12）', h4.blue.fee === 29 && h4.blue.fee === h4.blue.want && h4.blue.fee > 18, h4.blue);

  // 兩個症狀：要兩份對的藥；診金與聲望各算兩次，另加 +1
  // DEV-SICK 改表：「疲病」不在新症狀表（SPEC-SICK 第 3 節），第二個症狀改用風寒（驅寒湯：主性暖、強度中；收購價 5，診金同樣 8 兩）
  const h5 = await ev(page, `window.__un(); window.__un = only('wound', 'fenghan'); HC.pTwo = 1; adv(24); daytime(); town('huiyao', 'hy_apoth'); clearPt(); give('soup_qh', 2); mk([['herb_zx', 2], ['leech_gland', 1]], 'salt', null, 'white', 'r_zx', 2);
    const p = HL.patients('hy_apoth')[0]; const s0 = S.silver, r0 = S.rep.xuanhu;
    HL.give(p.id, idx((x) => x.k === 'pot_zx' && (!x.m || (x.m.sign && x.m.grade === 'white')))); const mid = { st: JSON.parse(JSON.stringify(HL.stateOf(p.id))), fee: S.silver - s0, msg: lastLog() };
    HL.give(p.id, idx((x) => x.k === 'soup_qh')); return { syms: p.syms, mid, fee: S.silver - s0, rep: Math.round((S.rep.xuanhu - r0) * 100) / 100, st: HL.stateOf(p.id), want: Math.round(12 * 1.5) + Math.round(5 * 1.5) };`); // DEV-BAL1：止血散 12；驅寒湯 5
  check('[行醫・兩症] 外傷流血＋風寒：第一份對了還沒好（不給診金）、兩份都對才治好；診金兩份相加（止血散 18＋驅寒湯 8）、聲望 1+1+1=3', h5.syms.length === 2 && !h5.mid.st.done && h5.mid.fee === 0 && /還有/.test(h5.mid.msg) && h5.st.done && h5.fee === h5.want && h5.rep === 3, h5);
  await ui(page, `R.open('xuanhu'); R.uiAct('act:heal')`);
  await shot(page, 'devheal-08-two-symptoms.png');
  const h5b = await ev(page, `clearPt(); const p = HL.patients('hy_apoth')[1]; HL.give(p.id, idx((x) => x.k === 'pot_zx' && (!x.m || (x.m.sign && x.m.grade === 'white')))); HL.give(p.id, idx((x) => x.k === 'antidote')); return { st: HL.stateOf(p.id), syms: p.syms };`);
  check('[行醫・兩症] 第二份不對：整位沒治好（藥白費），當天不能再試', !h5b.st.done && h5b.st.fail && h5b.st.got.length === 1, h5b);

  // 重症：藥師才看得出；要強度夠高的生肌藥（回春丹）
  // DEV-SICK 改表：重症改成「病」的重症（這裡用創口化膿；原本是失血虛弱）。照 SPEC-SICK 1.4：中的對症藥（金創藥水）一份把重症降回輕症、再一份才治好；強以上（良品回春丹）一份治好
  const h6 = await ev(page, `window.__un(); window.__un = only('nong'); HC.pTwo = 0; HC.pSevere = 1; adv(24); daytime(); town('huiyao', 'hy_apoth'); clearPt(); give('pot_hp', 2); mk([['blood_moss', 2], ['herb_zx', 3]], 'water', 'wen', 'blue', 'r_hc', 1);
    const L = HL.patients('hy_apoth'); const p = L[0];
    const s1 = { severe: p.severe, can: HL.give(p.id, idx((x) => x.k === 'pot_hp')), why: lastLog(), n: G.countItem('pot_hp') };
    R.mem('xuanhu').rank = 2; give('pot_hp', 1);
    HL.give(p.id, idx((x) => x.k === 'pot_hp')); const weak = { st: JSON.parse(JSON.stringify(HL.stateOf(p.id))), msg: lastLog() };
    HL.give(p.id, idx((x) => x.k === 'pot_hp')); weak.after = HL.stateOf(p.id);
    const r0 = S.rep.xuanhu, s0 = S.silver;
    const q = L[1]; HL.give(q.id, idx((x) => x.k === 'dan_hc')); const dan = idx((x) => x.k === 'dan_hc');
    const hc = { st: HL.stateOf(q.id), rep: Math.round((S.rep.xuanhu - r0) * 100) / 100, fee: S.silver - s0 };
    R.mem('xuanhu').rank = 1; HC.pSevere = 0;
    return { s1, weak, hc, want: Math.round(D.PRICES.huiyao.dan_hc * 1.6 * 1.5) };`);
  check('[行醫・重症] 社徒看不出重症（不能下藥、藥沒用掉）', h6.s1.severe && h6.s1.can === false && /看不出/.test(h6.s1.why) && h6.s1.n === 2, h6.s1);
  check('[行醫・重症] 藥師：金創藥水（強度中）只把重症化膿降回輕症、再一份才治好；良品回春丹（強）一份治好，聲望 +3、診金 12×1.6×1.5', !h6.weak.st.fail && !h6.weak.st.done && h6.weak.st.lit && /減輕/.test(h6.weak.msg) && h6.weak.after.done && h6.hc.st.done && h6.hc.rep === 3 && h6.hc.fee === h6.want, h6);
  const h6v = await ev(page, `window.__un(); window.__un = only('nong'); HC.pSevere = 1; clearPt(); const html = [1, 2].map((rk) => { R.mem('xuanhu').rank = rk; R.open('xuanhu'); R.uiAct('act:heal'); return document.querySelector('[data-testid=heal-sym-0]').textContent; }); R.mem('xuanhu').rank = 1; HC.pSevere = 0; return html;`);
  check('[行醫・重症・畫面] 社徒：「看不出病因（要藥師）」；藥師：「重症・創口化膿」', /看不出病因/.test(h6v[0]) && /重症・創口化膿/.test(h6v[1]), h6v);
  // DEV-SICK 改表（SPEC-SICK 1.4 對照表）：化膿←金創藥水、回春丹；風寒←驅寒湯、無名「暖」藥；腹疾←解毒丸、祛瘴丸；瘴病←祛瘴丸（解毒丸沒有「涼」不算）；
  // 熱症←無名「涼」藥（薄荷）；中毒←解毒丸、祛瘴丸（戰鬥類症狀照舊）；風寒給金創藥水不對
  const h7 = await ev(page, `window.__un(); const res = {};
    const test = (sym, give0, pick) => { const un = only(sym); clearPt(); give0(); const p = HL.patients('hy_apoth')[0]; HL.give(p.id, idx(pick)); un(); return HL.stateOf(p.id).done; };
    daytime(); town('huiyao', 'hy_apoth');
    res.nongHp = test('nong', () => give('pot_hp', 1), (x) => x.k === 'pot_hp');
    res.nongHc = test('nong', () => give('dan_hc', 1), (x) => x.k === 'dan_hc');
    res.coldQh = test('fenghan', () => give('soup_qh', 1), (x) => x.k === 'soup_qh');
    res.poisonAnti = test('poison', () => give('antidote', 1), (x) => x.k === 'antidote');
    res.poisonZhang = test('poison', () => give('pill_zhang', 1), (x) => x.k === 'pill_zhang');
    res.fujiAnti = test('fuji', () => give('antidote', 1), (x) => x.k === 'antidote');
    res.fujiZhang = test('fuji', () => give('pill_zhang', 1), (x) => x.k === 'pill_zhang');
    res.zhangZhang = test('zhang', () => give('pill_zhang', 1), (x) => x.k === 'pill_zhang');
    res.zhangAnti = test('zhang', () => give('antidote', 1), (x) => x.k === 'antidote');
    res.coldWrong = test('fenghan', () => give('pot_hp', 1), (x) => x.k === 'pot_hp');
    res.freeNuan = test('fenghan', () => mk([['ginger', 3]], 'wine', null, 'white', null, 1), (x) => x.m && !x.m.named && x.m.main === 'nuan');
    res.freeLiang = test('re', () => mk([['mint', 3]], 'water', null, 'white', null, 1), (x) => x.m && !x.m.named && x.m.main === 'liang');
    res.main = ['pot_hp', 'pill_zhang', 'antidote', 'soup_qh', 'pot_ft', 'dan_hc'].map((k) => k + ':' + HL.medOf({ k, n: 1, q: k === 'dan_hc' ? 'blue' : undefined }).main).join();
    return res;`);
  check('[行醫・症狀表] 化膿←金創藥水、回春丹；風寒←驅寒湯、無名「暖」藥；腹疾←解毒丸、祛瘴丸；瘴病←祛瘴丸（解毒丸不算）；熱症←無名「涼」藥；中毒←解毒丸、祛瘴丸；風寒給金創藥水不對', h7.nongHp && h7.nongHc && h7.coldQh && h7.poisonAnti && h7.poisonZhang && h7.fujiAnti && h7.fujiZhang && h7.zhangZhang && !h7.zhangAnti && !h7.coldWrong && h7.freeNuan && h7.freeLiang, h7);

  // ================= 病患隨世界狀態變化 =================
  const w1 = await ev(page, `const d = day(); const W = S.world; const keepTide = W.tide; const frac = (e, sym, d0, n) => { let a = 0, b = 0; for (let x = d0; x < d0 + n; x++) HL.patients(e, x).forEach((p) => { b++; if (p.syms.includes(sym)) a++; }); return Math.round(a / b * 100) / 100; };
    const keepRec = HL.X().tide; W.tide = null; HL.X(true).tide = null;
    const base = { px: HL.count('px_medic', d), hy: HL.count('hy_apoth', d), wound: frac('px_medic', 'wound', 200, 60) };
    W.tide = { town: 'huiyao', start: 1, end: 9999, kills: 0, need: 99 };
    const on = { px: HL.count('px_medic', d), hy: HL.count('hy_apoth', d), wound: frac('px_medic', 'wound', 200, 60), st: HL.tideState(d) };
    W.tide = keepTide; HL.X(true).tide = keepRec;
    // 冬季（每季 30 日、第 4 季）風寒居多（DEV-SICK：原「寒傷」改成風寒）；藥攤中毒較多
    const spring = frac('hy_apoth', 'fenghan', 1, 30), winter = frac('hy_apoth', 'fenghan', 91, 30), dyP = frac('dy_apoth', 'poison', 1, 600), hyP = frac('hy_apoth', 'poison', 1, 600);
    const top = Object.keys(D.ROUTE.SYMPTOMS).map((s) => [s, frac('hy_apoth', s, 91, 30)]).sort((a, b) => b[1] - a[1])[0][0];
    const fn = TM.mod('heal.patients', (c) => (c.entry === 'hy_apoth' ? 0.5 : 1)); const modded = HL.count('hy_apoth', d); TM.unmod('heal.patients', fn);
    return { base, on, spring, winter, top, dyP, hyP, modded, w91: HL.winter(91), w1: HL.winter(1) };`);
  check('[世界・獸潮] 獸潮期間：傷兵帳名額 ×2（3 → 6），回春藥鋪不變；傷兵帳外傷變多', w1.base.px === 3 && w1.on.px === 6 && w1.on.hy === w1.base.hy && w1.on.st === 'on' && w1.on.wound > w1.base.wound + 0.15, w1);
  check('[世界・季節／地點] 冬季風寒居多（春 ' + w1.spring + ' → 冬 ' + w1.winter + '）；渡陰關藥攤中毒較多（' + w1.dyP + ' 對 ' + w1.hyP + '）', w1.w91 && !w1.w1 && w1.top === 'fenghan' && w1.winter > w1.spring * 2 && w1.dyP > w1.hyP * 1.8, w1);
  check('[世界・修正器] 病患數量經過 Time.mod heal.patients（掛一個 ×0.5 → 回春藥鋪 1 位）', w1.modded === 1, w1);
  // 獸潮結束後 2 日：真的走過 00:00（newDay 記下獸潮；worldTick 清掉 W.tide 之後仍算）
  const w2 = await ev(page, `const W = S.world; const d = day(); W.next = d + 99; W.tide = { town: 'huiyao', start: d, end: d + 1, kills: 0, need: 99 }; toDayHour(d + 1, 1);
    const rec = JSON.parse(JSON.stringify(HL.X().tide)); toDayHour(d + 2, 1); const c1 = [W.tide, HL.count('px_medic', d + 2), HL.tideState(d + 2)];
    toDayHour(d + 3, 1); const c2 = [HL.count('px_medic', d + 3), HL.tideState(d + 3)]; toDayHour(d + 4, 1); const c3 = [HL.count('px_medic', d + 4), HL.tideState(d + 4)];
    return { rec, d, c1, c2, c3 };`);
  check('[世界・獸潮後] 結束後 2 日傷兵帳仍是 6 位（W.tide 已清掉，靠 00:00 記下的紀錄），第 3 日回到 3 位', w2.rec && w2.rec.end === w2.d + 1 && w2.c1[0] === null && w2.c1[1] === 6 && w2.c1[2] === 'after' && w2.c2[0] === 6 && w2.c3[0] === 3 && w2.c3[1] === null, w2);
  // 颶風過後、寒流過後：真的走天候日 05:00 的邊界（wx.aftermath）
  const w3 = await ev(page, `G._debug.wxReset(); const y = TM.yearSchedule(S.seed, 0).concat(TM.yearSchedule(S.seed, 1)); const ty = y.find((e) => e.kind === 'typhoon' && (e.strikeEnd + 1) * 1440 + 300 > S.t), co = y.find((e) => e.kind === 'cold' && (e.strikeEnd + 1) * 1440 + 300 > S.t);
    const evs = []; const fn = TM.on('wx.aftermath', (e) => evs.push(e));
    const run = (ev) => { const t1 = (ev.strikeEnd + 1) * 1440 + 300; if (S.t < t1 - 120) { S.t = t1 - 120; } const d0 = G.dayOf(t1); const before = { hy: HL.count('hy_apoth', d0), px: HL.count('px_medic', d0) }; adv(3); const after = { hy: HL.count('hy_apoth', d0), px: HL.count('px_medic', d0), syms: HL.patients('px_medic', d0).filter((p) => p.surge).map((p) => p.syms[0] + ':' + p.surge) }; const last = { hy: HL.count('hy_apoth', d0 + 2), px: HL.count('px_medic', d0 + 2) }; return { d0, before, after, last }; };
    const a = run(ty); const tev = evs.find((e) => e.kind === 'typhoon'); const b = run(co); const cev = evs.find((e) => e.kind === 'cold'); TM.off('wx.aftermath', fn);
    return { a, b, tev: tev && tev.patients, cev: cev && cev.frostbite, world: (() => { S.t = (a.d0 - 1) * 1440 + 600; return null; })() };`);
  check('[世界・颶風] 颶風過後（wx.aftermath、patients 人）：回春藥鋪＋傷兵帳共多 patients 位，外傷與化膿居多（DEV-SICK：失血虛弱改成創口化膿）；持續 2 日', w3.tev >= 2 && (w3.a.after.hy - w3.a.before.hy) + (w3.a.after.px - w3.a.before.px) === w3.tev && w3.a.after.syms.every((s) => /^(wound|nong):typhoon$/.test(s)) && w3.a.last.hy === 2, w3.a);
  check('[世界・寒流] 寒流過後（frostbite）：傷兵帳、回春藥鋪各多 1 位風寒（DEV-SICK：原「寒傷」改成風寒）', w3.cev === true && w3.b.after.px - w3.b.before.px === 1 && w3.b.after.hy - w3.b.before.hy === 1 && w3.b.after.syms.every((s) => s === 'fenghan:cold'), w3.b);

  // ================= 升藥師：聲望 36、在會 30 日、送藥到傷兵帳＋血苔；教回春丹、驅寒湯 =================
  const c1 = await ev(page, `if (window.__un) window.__un(); roomy(); S.t = Math.floor(S.t / 1440) * 1440 + 600; town('poxiao', 'px_medic'); S.rep.xuanhu = 36; R.mem('xuanhu').since = day() - 30; give('pot_hp', 5); give('blood_moss', 3);
    S.recipes = S.recipes.filter((x) => x !== 'r_hc' && x !== 'r_qh'); const a = R.canRankUp('xuanhu').why; R.giveFeat('xuanhu'); R.rankUp('xuanhu');
    town('poxiao', 'px_medic'); S.hp = 10; const s0 = S.silver; G.service('heal'); const heal = s0 - S.silver;
    return { a, rank: R.rankOf('xuanhu'), hc: S.recipes.includes('r_hc'), qh: S.recipes.includes('r_qh'), log: lastLog(4), moss: G.countItem('blood_moss'), heal, cost: G.innCost().heal };`);
  check('[升藥師] 功績沒交不行；在傷兵帳交金創藥水 ×5＋血苔 ×3、聲望 36、在會 30 日 → 藥師；學會回春丹、驅寒湯', /功績還沒做/.test(c1.a) && c1.rank === 2 && c1.hc && c1.qh && c1.moss === 0 && /傳你方子：「回春丹」、「驅寒湯」/.test(c1.log), c1);
  check('[好處・藥師] 傷兵帳診療半價（6 → 3 兩）', c1.heal === 3 && c1.cost === 3, c1);
  // 藥師：藥鋪每日留一份稀有藥材
  const rv = await ev(page, `roomy(); S.silver = 500; town('huiyao', 'hy_apoth'); const vis = R.actionsAt('entry').map((a) => a.id); const r = HL.reserveOf('hy_apoth'); const s0 = S.silver; R.runAction('xh_reserve');
    const got = G.countItem(r.k), paid = s0 - S.silver, again = HL.reserveCheck().why; town('poxiao', 'px_medic'); const visMedic = R.actionsAt('entry').map((a) => a.id);
    const rk = R.rankOf('xuanhu'); town('huiyao', 'hy_apoth'); R.mem('xuanhu').rank = 1; const vis1 = R.actionsAt('entry').map((a) => a.id); R.mem('xuanhu').rank = rk;
    const T = D.PRICES.huiyao; return { vis, r, got, paid, again, visMedic, vis1, want: Math.round(T[r.k] * D.RARITY[r.q].mult * 1.8 * 0.8) };`);
  check('[好處・藥師留貨] 回春藥鋪每日留一份稀有藥材：買得到（價＝行情×品級×1.8×八折）、同日不能再買；傷兵帳沒有；社徒沒有', rv.vis.includes('xh_reserve') && rv.got === 1 && rv.paid === rv.want && /已經買了/.test(rv.again) && !rv.visMedic.includes('xh_reserve') && !rv.vis1.includes('xh_reserve'), rv);
  await ui(page, `R.open('xuanhu')`);
  await shot(page, 'devheal-09-master-panel.png');

  // 訂製交件的畫面（藥師、手上一張可交的單）
  await ui(page, `S.jobs = S.jobs.filter((j) => j.f !== 'xuanhu'); S.ident.taken = {}; let o = null; for (let d = day(); d < day() + 40 && !o; d++) o = R.offers('xuanhu', 'hy_apoth', d).find((x) => x.kind === 'order' && x.item === 'antidote');
    const dd = +o.oid.split(':')[2]; if (dd > day()) toDayHour(dd, 10); town('huiyao', 'hy_apoth'); R.take(o.oid); give('antidote', 2); R.open('xuanhu')`);
  await page.evaluate(() => { const b = document.querySelector('.rtpanel'); const h = Array.from(b.querySelectorAll('h3')).find((x) => /手上的差事/.test(x.textContent)); if (h) b.scrollTop = h.offsetTop - b.offsetTop - 120; });
  await shot(page, 'devheal-10-order-turnin.png');
  const tj = await ev(page, `const j = S.jobs.find((x) => x.f === 'xuanhu'); const b = document.querySelector('[data-testid=route-turnin-' + j.id + ']'); return { id: j.id, dis: b.disabled };`);
  await page.click('[data-testid=route-turnin-' + tj.id + ']');
  const tj2 = await ev(page, `return { msg: document.querySelector('[data-testid=route-msg]').textContent, left: S.jobs.filter((x) => x.f === 'xuanhu').length };`);
  check('[訂製・畫面] 解毒丸 ×2 的單「交差」按得下，交了得銀兩與聲望', !tj.dis && /交了懸壺社差事「訂製解毒丸 ×2」/.test(tj2.msg) && tj2.left === 0, tj2);
  await page.evaluate(() => { const b = document.querySelector('.rtpanel'); b.scrollTop = 0; });
  await shot(page, 'devheal-11-order-done.png');

  // ================= 舊存檔 =================
  const s1 = await ev(page, `const w = JSON.parse(localStorage.getItem(G.SAVE_KEY)); delete w.state.ident.x.xuanhu; w.state.recipes = w.state.recipes.filter((x) => !['r_zx', 'r_hc', 'r_qh'].includes(x)); localStorage.setItem(G.SAVE_KEY, JSON.stringify(w)); return true;`);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('[data-testid=town], [data-testid=wild]');
  const s2 = await ev(page, `const d = day(); const a = { rank: R.rankOf('xuanhu'), x: S.ident.x.xuanhu, n: HL.patients('hy_apoth').length, st: HL.stateOf('hy_apoth:' + d + ':0').done };
    toDayHour(d + 1, 1); a.zx = S.recipes.includes('r_zx'); a.hc = S.recipes.includes('r_hc'); return a;`);
  check('[舊存檔] 沒有 S.ident.x.xuanhu 的存檔讀得進來：病患照常產生、狀態以預設補（不寫存檔）', s1 && s2.rank === 2 && s2.x === undefined && s2.n === 2 && s2.st === false, s2);
  check('[舊存檔] 已是藥師但沒學過社裡圖譜的存檔：隔日 00:00 補教（止血散、回春丹）', s2.zx && s2.hc, s2);
  const s3 = await ev(page, `const w = JSON.parse(localStorage.getItem(G.SAVE_KEY)); delete w.state.ident; delete w.state.jobs; localStorage.setItem(G.SAVE_KEY, JSON.stringify(w)); return true;`);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('[data-testid=town], [data-testid=wild]');
  const s4 = await ev(page, `const d = day(); adv(30); return { ident: S.ident, rank: R.rankOf('xuanhu'), n: HL.patients('hy_apoth').length };`);
  check('[舊存檔] 沒有 S.ident 的存檔：平民、過一天不寫 S.ident', s3 && s4.ident === undefined && s4.rank === -1, s4);

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
