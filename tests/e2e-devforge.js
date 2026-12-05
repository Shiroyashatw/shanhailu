/* 《山海錄》DEV-FORGE 洪爐會（把已上線的打造接上行會）— 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devforge.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devforge-1129/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-FAC.md 第 1 節、3.2–3.4、第 6 節（題 2、4、7、8 取 ★）；SPEC-ROUTE.md 3.8、3.9。
 * 打造的擲骰用 _debug.craftForce 固定（同 tests/e2e-devcraft2.js）；差事單往後找幾天（每入口每天 2 張，世界擲骰）。
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devforge-1129');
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

// 版面稽核（同 tests/e2e-devheal.js）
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


const PRE = 'const G = window.SHL, R = window.SHL_ROUTE, FG = R.forge, D = window.SHL_DATA, K = G._k, TM = G.Time, CR = G.Craft, FC = D.ROUTE.FORGE; let S = G.state;'
  + 'const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); };'
  + 'const adv = (h) => { const end = S.t + Math.round(h * 60); while (S.t < end) { keep(); G._debug.passTime(Math.min(6, (end - S.t) / 60)); } keep(); };'
  + 'const toDayHour = (d, hh) => { const t = (d - 1) * 1440 + hh * 60; if (t > S.t) adv((t - S.t) / 60); };'
  + 'const daytime = () => { const m = S.t % 1440; if (m < 540 || m > 840) toDayHour(G.dayOf(S.t) + (m > 840 ? 1 : 0), 10); };'
  + 'const town = (loc, tab) => { G.setOverlay(null); S.overlay = null; if (tab) daytime(); K.enterNode(loc); if (tab) G.setTab(tab); };'
  + 'const roomy = () => { if (!S.equip.bag || S.equip.bag.base !== "bag_trade") { S.equip.bag = G._debug.newEq("bag_trade").eq; K.padPack(); } S.pack = S.pack.map(() => null); S.ground.items = []; };'
  + 'const give = (k, n, q) => G._debug.addItem(q ? { k, n, q } : { k, n });'
  + 'const day = () => G.dayOf(S.t);'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  // 在鍛爐照圖樣打一次（rid 空字串＝自由打）：mats＝[[k, n, q]]；回傳成品、花掉的銀兩、經過的分鐘、新做出來的東西
  + 'const fg = (rid, mats, lead, method) => { daytime(); mats.forEach(([k, n, q]) => give(k, n, q)); const before = S.pack.slice(); CR.clear("duan"); CR.pick("duan", rid || ""); CR.clear("duan"); mats.forEach(([k, n, q]) => CR.add("duan", k, n, undefined, q || "white")); CR.setLead("duan", lead || "water"); CR.setMethod("duan", method || "xi"); const s0 = S.silver, t0 = S.t; const it = CR.brew("duan"); keep(); return { it: it || null, paid: s0 - S.silver, dt: S.t - t0, made: S.pack.filter((x) => x && !before.includes(x)) }; };'
  // 打一件良品：良品粗鐵 ×6（礦性「中」）＋稀有度擲骰固定到良品那一邊（升級擲骰不升）
  + 'const blue = (rid) => { G._debug.craftForce({ grade: 0.99, up: 0.99, ruin: 0.99, blast: 0.99, all: 0.5 }); const r = fg(rid, [["ore_fe", 6, "blue"]]); G._debug.craftForce({ grade: 0, up: 0.99, ruin: 0.99, blast: 0.99, all: 0.5 }); return r; };'
  + 'const eqIdx = (pred) => S.pack.findIndex((x) => x && x.k === "eq" && pred(x.eq));'
  // 往後找一張差事單，走到那一天、到入口接下；回傳接下的差事
  + 'const takeJob = (e, pred) => { let o = null; for (let d = day(); d < day() + 60 && !o; d++) o = R.offers("honglu", e, d).find((x) => pred(x) && !(S.ident.taken || {})[x.oid]); if (!o) return null; const dd = +o.oid.split(":")[2]; if (dd > day()) toDayHour(dd, 10); town(D.BUILDINGS[e].place, e); R.take(o.oid); return S.jobs.find((j) => j.oid === o.oid) || null; };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');
const MISS = '{ grade: 0, up: 0.99, ruin: 0.99, blast: 0.99, all: 0.5 }'; // 稀有度擲骰固定：凡品、不升級、不打壞

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); require('./lib-bp').patch(page); // DEV-UI2-f：沒有 bp=flat 了，點建築裡的鈕之前先走到它所在的子頁
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForSelector('[data-testid=town]');
  await ev(page, `G._debug.craftForce(${MISS}); S.silver = 2000; S.world.tide = null; S.world.next = 1e9; return true;`);

  // ================= 資料 =================
  const d0 = await ev(page, `const r = D.ROUTES.honglu, B = CR.recipe('duan', 'p_batch'); return { ranks: r.ranks.join(), entries: r.entries.join(), gates: [r.gates[1].rep, r.gates[2].rep, r.gates[2].days].join(), prof: D.PROFS.filter((p) => /打鐵|打造/.test(p.name)).map((p) => p.id).join(), batch: B.outItem + ':' + B.yield + ':' + B.minCount, kinds: Array.from(new Set(r.jobs.map((j) => j.kind))).join(), mark: r.mark.name };`);
  check('[資料] 洪爐會：爐丁、匠徒、爐匠；入口石記鐵鋪、軍械坊；升階聲望 12／36、核心在會 30 日', d0.ranks === '爐丁,匠徒,爐匠' && d0.entries.replace(/,zx_forge$/, '') === 'hy_smith,dy_smith' /* DEV-REGION2：鎮西城的洪爐會總坊 */ && d0.gates === '12,36,30', d0);
  check('[資料] 熟練度沿用 DEV-CRAFT2 的「打造」，沒有另加「打鐵」', d0.prof === 'duan', d0);
  check('[資料] 差事：供料、幫工、訂製（兵甲、礦鎬）、軍械訂單；制式刀槍一次 3 件、用料 6；落款叫匠印', d0.kinds === 'supply,work,hl_order,order,hl_arms' && d0.batch === 'zhishi:3:6' && d0.mark === '匠印', d0);

  // ================= 沒入會：不能用爐 =================
  await ui(page, `roomy(); town('huiyao', 'hy_smith')`);
  const z0 = await ev(page, `const st = CR.station('duan'); const r = fg('p_blade_short', [['ore_fe', 2]]); const log = lastLog(); roomy(); K.commit(); return { ok: st.ok, why: st.why, made: r.made.length, paid: r.paid, log, ident: S.ident, buy: G.shopRows().map((x) => G.buyPrice(x)).join() };`);
  // UI-D：行會鈕、鍛爐卡在掌櫃圖示環裡，先走到那一層再讀
  z0.btn = !!(await require('./lib-bp').reach(page, 'route-open-honglu'));
  await require('./lib-bp').reach(page, 'btn-open-forge');
  Object.assign(z0, await ev(page, `const b = document.querySelector('[data-testid=btn-open-forge]'); return { open: b.getAttribute('aria-disabled') === 'true', strip: b.dataset.hov };`)); // UI-D：環上的鈕停用＝aria-disabled，原因寫在 data-hov
  check('[沒入會] 鍛爐不能用：「要洪爐會匠徒以上才能用爐」；硬打被拒，不收爐火費、不做出東西', !z0.ok && /匠徒以上才能用爐/.test(z0.why) && z0.made === 0 && z0.paid === 0 && /匠徒以上/.test(z0.log), z0);
  // DEV-GRAVE：石記鐵鋪架尾多了鐵鏟 20 兩（SPEC-GRAVE 2.5、驗收 20），以下四條買價字串各補最後一格（鐵鏟照同一個折扣）
  check('[沒入會] 不寫 S.ident；石記鐵鋪標頭多一個「洪爐會」；「打開鍛爐」停用並寫出原因；架上買價照舊', z0.ident === undefined && z0.btn && z0.open && /匠徒以上/.test(z0.strip) && z0.buy === '30,34,40,18,34,20', z0);
  await shot(page, 'devforge-01-locked.png');

  // ================= 入會：入門考驗 =================
  await ui(page, `R.open('honglu')`);
  const j0 = await ev(page, `const c = R.canJoin('honglu'); return { ok: c.ok, why: c.why, gate: document.querySelector('[data-testid=route-rank-0]').textContent };`);
  check('[入會] 料不夠：入門考驗還差粗鐵 0/4、赤銅 0/2；階級欄寫出入門考驗', !j0.ok && /粗鐵 0\/4、赤銅 0\/2/.test(j0.why) && /粗鐵 ×4、赤銅 ×2，並在鋪裡幫工 4 小時/.test(j0.gate), j0);
  await shot(page, 'devforge-02-join.png');
  await ui(page, `S.fat = 0; give('ore_fe', 4); give('ore_cu', 2); R.uiAct('ask:join')`);
  const j1a = await ev(page, `return document.querySelector('[data-testid=route-confirm]').textContent;`);
  await ui(page, `window._t0 = S.t; R.uiAct('yes:join')`);
  const j1 = await ev(page, `return { rank: R.rankOf('honglu'), dt: S.t - window._t0, fe: K.countItem('ore_fe'), cu: K.countItem('ore_cu'), work: R.tallyOf('hl:work'), fat: S.fat, want: K.gatherFat('ore') / 2 * 4 };`);
  check('[入會] 確認框寫出要交的料與幫工；過了成為爐丁：料交掉、當場幫工 4 小時（疲累照挖礦）、幫工時數記 4', /粗鐵 ×4、赤銅 ×2/.test(j1a) && j1.rank === 0 && j1.dt === 240 && j1.fe === 0 && j1.cu === 0 && j1.work === 4 && Math.abs(j1.fat - j1.want) <= 1, { j1a, j1 });

  // ================= 爐丁：折扣、還不能用爐、差事 =================
  const r0 = await ev(page, `window.SHL._debug.season(false); /* DEV-SEASON：本條驗的是不分季的價，季節市價關掉（SPEC-SEASON 第 9 節的測試開關） */ town('huiyao', 'hy_smith'); const hy = G.shopRows().map((x) => G.buyPrice(x)).join(); const st = CR.station('duan'); town('duyin', 'dy_smith'); const dy = G.shopRows().slice(0, 3).map((x) => G.buyPrice(x)).join(); town('poxiao', 'px_quarter'); const px = G.shopRows().map((x) => G.buyPrice(x) === x.price).every(Boolean);
    town('huiyao', 'hy_smith'); return { hy, dy, px, ok: st.ok, why: st.why };`);
  check('[爐丁] 鐵鋪、軍械坊買價九折（石記 30→27、34→31…；軍械坊 48→43…）；破曉營軍需帳不打折', r0.hy === '27,31,36,16,31,18' && r0.dy === '43,38,29' && r0.px, r0);
  check('[爐丁] 還不能用爐：「要洪爐會匠徒以上才能用爐」', !r0.ok && r0.why === '要洪爐會匠徒以上才能用爐', r0);
  const w1 = await ev(page, `const j = takeJob('hy_smith', (o) => o.kind === 'work'); if (!j) return { none: true }; const before = R.jobReady(j); R.jobAct(j.id); const s0 = S.silver, r0 = S.rep.honglu || 0, t0 = R.tallyOf('hl:work'); R.turnIn(j.id); return { pay: j.pay, before: before.ok, got: S.silver - s0, rep: (S.rep.honglu || 0) - r0, work: R.tallyOf('hl:work') - t0 };`);
  check('[差事・幫工] 接下 → 做工 4 小時 → 交差：銀 8、聲望 +1；幫工時數 +4', !w1.none && !w1.before && w1.got === 8 && w1.rep === 1 && w1.work === 4, w1);
  const p1 = await ev(page, `const j = takeJob('hy_smith', (o) => o.kind === 'supply' && o.item === 'ore_fe'); if (!j) return { none: true }; const lack = R.jobReady(j).why; give('ore_fe', 4); const s0 = S.silver, r0 = S.rep.honglu; R.turnIn(j.id); return { lack, got: S.silver - s0, rep: S.rep.honglu - r0, want: Math.round(D.PRICES.huiyao.ore_fe * 4 * 1.4) + 4, left: K.countItem('ore_fe') };`);
  check('[差事・供料] 粗鐵 ×4：料不夠交不了；交了得 round(行情×4×1.4)+4、聲望 +1', !p1.none && /粗鐵 0\/4/.test(p1.lack) && p1.got === p1.want && p1.rep === 1 && p1.left === 0, p1);
  const o0 = await ev(page, `let o = null; for (let d = day(); d < day() + 40 && !o; d++) o = R.offers('honglu', 'hy_smith', d).find((x) => x.kind === 'hl_order'); const c = R.canTake(o); return { min: o.min, why: c.why };`);
  check('[差事] 爐丁接不了訂製（要匠徒以上）', o0.min === 1 && /要匠徒以上才能接/.test(o0.why), o0);

  // ================= 升匠徒 =================
  const u1 = await ev(page, `S.rep.honglu = 12; town('huiyao', 'hy_smith'); const a = R.canRankUp('honglu'); R.tally('hl:work', 20 - R.tallyOf('hl:work')); const b = R.canRankUp('honglu'); R.rankUp('honglu'); const st = CR.station('duan');
    return { a: a.why, b: b.ok, rank: R.rankOf('honglu'), batch: CR.knownList('duan').includes('p_batch'), ok: st.ok, fee: st.fee, mut: st.mut, buy: G.shopRows().map((x) => G.buyPrice(x)).join(), log: lastLog(3) };`);
  check('[升匠徒] 聲望 12 但幫工不到 20 小時：不能升（功績：累計幫工 20 小時）；滿了才升', /累計幫工 20 小時/.test(u1.a) && u1.b && u1.rank === 1, u1);
  check('[匠徒] 鍛爐能用、爐火費 3 兩、升級機率不加；會裡教「制式刀槍」；買價八五折（30→26）', u1.ok && u1.fee === 3 && u1.mut === 0 && u1.batch && /制式刀槍/.test(u1.log) && u1.buy === '26,29,34,15,29,17', u1);
  await ui(page, `town('huiyao', 'hy_smith')`);
  await require('./lib-bp').reach(page, 'btn-open-forge'); // UI-D：鍛爐卡在掌櫃圖示環「服務」那一層
  const s1 = await ev(page, `const fb = document.querySelector('[data-testid=btn-open-forge]'), open = fb.getAttribute('aria-disabled') === 'true', strip = fb.dataset.hov; G.openCraft('duan'); const b = document.querySelector('[data-testid=btn-forge-sign]'), sign = b && b.textContent; G.setOverlay(null); return { sign, open, strip };`); // DEV-UI2-f：鍛爐列拿掉了：原因寫在鍛爐卡上，落款在鍛爐工作台裡
  check('[匠徒・畫面] 鍛爐列能打開，多一個「落款：打匠印」開關', s1.sign === '落款：打匠印' && !s1.open && !/匠徒以上/.test(s1.strip), s1);
  await shot(page, 'devforge-03-strip-sign.png');

  // ================= 落款與價差 =================
  await ui(page, `roomy(); town('huiyao', 'hy_smith'); window._a = fg('p_blade_short', [['ore_fe', 2]])`);
  await page.evaluate(() => { window.SHL.openCraft('duan'); window.SHL_BENCH.act('step:1'); window.SHL_BENCH.act('step:1'); }); // UI-D：落款開關在工作台第 3 步
  await page.click('[data-testid=btn-forge-sign]');
  const m1 = await ev(page, `const a = window._a, sa = G.sellPrice(a.it); const lbl = document.querySelector('[data-testid=btn-forge-sign]').textContent; const b = fg('p_blade_short', [['ore_fe', 2]]); const sb = G.sellPrice(b.it);
    const c = blue('p_blade_short'); const sc = G.sellPrice(c.it); FG.X(true).unsigned = false; const d = blue('p_blade_short'); const sd = G.sellPrice(d.it); const vb = G.eqBase(c.it.eq).val, vd = G.eqBase(d.it.eq).val;
    town('huiyao', 'hy_market'); const mk = G.sellPrice(d.it), mkU = G.sellPrice(b.it);
    return { a: a.it.eq.sign, b: b.it.eq.sign.mark, lbl, sa, sb, sc, sd, rc: c.it.eq.rarity, rd: d.it.eq.rarity, mk, mkU, log: S.log.filter((l) => /製成/.test(l.text)).slice(-4).map((l) => l.text).join('｜'),
      want: { w: Math.floor(22 * 0.6), wu: Math.floor(22 * 0.6 * 0.8), bu: Math.floor(vb * 1.6 * 0.6 * 0.8), bs: Math.floor(vd * 1.6 * 0.6 * 1.1), mk: Math.floor(vd * 1.6 * 0.6) } };`);
  check('[落款] 打出來的兵甲記上 eq.sign（匠印、圖樣、用料、日子）；按鍛爐列的開關切成「不打匠印」，下一件 mark=false；日誌寫出（匠印）／（不落款）', m1.a && m1.a.mark === true && m1.a.rid === 'p_blade_short' && m1.a.mats.ore_fe === 2 && m1.a.day > 0 && m1.b === false && m1.lbl === '落款：不打匠印' && /匠印/.test(m1.log) && /不落款/.test(m1.log), m1);
  check('[落款・價差] 石記鐵鋪收短刃：凡品有匠印 13、不落款 ×0.8＝10；良品有匠印 ×1.1、不落款 ×0.8（對照價值 × 良品 1.6 × 0.6）', m1.sa === m1.want.w && m1.sb === m1.want.wu && m1.rc === 'blue' && m1.sc === m1.want.bu && m1.rd === 'blue' && m1.sd === m1.want.bs, m1);
  check('[落款・價差] 天星分號不是兵器的正買主：有匠印的良品照原價（不加一成），不落款的照樣八折', m1.mk === m1.want.mk && m1.mkU === m1.want.wu, m1);

  // ================= 訂製（含良品以上） =================
  const o1 = await ev(page, `roomy(); S.jobs = S.jobs.filter((j) => j.f !== 'honglu'); const j = takeJob('hy_smith', (o) => o.kind === 'hl_order' && o.item === 'blade_short' && !o.q); if (!j) return { none: true };
    G._debug.addItem(G._debug.newEq('blade_short')); const shop = R.jobReady(j); fg('', [['ore_fe', 1], ['bog_iron', 2]]); const free = R.jobReady(j); const freeEq = S.pack.filter((x) => x && x.k === 'eq').map((x) => x.eq.name).join();
    fg('p_blade_short', [['ore_fe', 2]]); const ok = R.jobReady(j); const s0 = S.silver, r0 = S.rep.honglu; R.turnIn(j.id);
    return { pay: j.pay, shop: shop.why, free: free.why, freeEq, ok: ok.ok, got: S.silver - s0, rep: S.rep.honglu - r0, want: Math.round(22 * 0.6 * 1.5) + 4, left: eqIdx((e) => e.sign && e.sign.rid) };`);
  check('[差事・訂製] 短刃：店裡買的、自由打的無名刃都不算；自己照圖樣打的交得了：round(收購價×1.5)+4＝24、聲望 +2', !o1.none && /自己照圖樣打的短刃/.test(o1.shop) && /自己照圖樣打的短刃/.test(o1.free) && /無名/.test(o1.freeEq) && o1.ok && o1.got === o1.want && o1.rep === 2 && o1.left === -1, o1);
  const o2 = await ev(page, `roomy(); const j = takeJob('hy_smith', (o) => o.kind === 'hl_order' && o.item === 'blade_short' && o.q === 'blue'); if (!j) return { none: true };
    fg('p_blade_short', [['ore_fe', 2]]); const white = R.jobReady(j); blue('p_blade_short');
    const ok = R.jobReady(j); const s0 = S.silver, r0 = S.rep.honglu; R.turnIn(j.id); return { title: j.title, white: white.why, ok: ok.ok, got: S.silver - s0, rep: S.rep.honglu - r0, want: (Math.round(22 * 0.6 * 1.5) + 4) * 2, whiteLeft: eqIdx((e) => e.rarity === 'white' && e.sign) >= 0 };`);
  check('[差事・訂製（良品以上）] 凡品交不了；良品交得了，報酬與聲望加倍（48、+4），凡品留在行囊', !o2.none && /良品以上/.test(o2.title) && /良品以上/.test(o2.white) && o2.ok && o2.got === o2.want && o2.rep === 4 && o2.whiteLeft, o2);
  const o3 = await ev(page, `roomy(); const j = takeJob('hy_smith', (o) => o.kind === 'order' && o.item === 'pickaxe'); if (!j) return { none: true }; const r = fg('p_pickaxe', [['ore_fe', 2]]); const s0 = S.silver; R.turnIn(j.id); return { made: r.made.map((x) => x.k).join(), got: S.silver - s0, want: Math.round(D.PRICES.huiyao.pickaxe * 1.5) + 4 };`);
  check('[差事・訂製礦鎬] 打礦鎬交差：round(12×1.5)+4＝22', !o3.none && o3.made === 'pickaxe' && o3.got === o3.want, o3);
  await ui(page, `roomy(); S.jobs = S.jobs.filter((j) => j.f !== 'honglu'); const j = takeJob('hy_smith', (o) => o.kind === 'hl_order' && !o.q); const RR = CR.K('duan').recipes.find((x) => x.base === j.item); fg(RR.id, [['ore_fe', RR.minCount]].concat(RR.items ? Object.keys(RR.items).map((k) => [k, RR.items[k]]) : [])); town('huiyao', 'hy_smith'); R.open('honglu')`);
  await page.evaluate(() => { const b = document.querySelector('.rtpanel'); const h = Array.from(b.querySelectorAll('h3')).find((x) => /手上的差事/.test(x.textContent)); if (h) b.scrollTop = h.offsetTop - b.offsetTop - 160; });
  const o4 = await ev(page, `const j = S.jobs.find((x) => x.f === 'honglu'); const b = document.querySelector('[data-testid=route-turnin-' + j.id + ']'); return { id: j.id, dis: b.disabled, kind: document.querySelector('[data-testid=route-job-' + j.id + '] .rk').textContent };`);
  check('[訂製・畫面] 手上的訂製單寫「訂製」、交差鈕按得下', !o4.dis && o4.kind === '訂製', o4);
  await shot(page, 'devforge-04-order.png');
  await page.click('[data-testid=route-turnin-' + o4.id + ']');
  const o5 = await ev(page, `return document.querySelector('[data-testid=route-msg]').textContent;`);
  check('[訂製・畫面] 交了得銀兩與聲望', /交了洪爐會差事「訂製/.test(o5), o5);

  // ================= 升爐匠 =================
  const u2 = await ev(page, `G.setOverlay(null); S.overlay = null; roomy(); town('huiyao', 'hy_smith'); S.rep.honglu = Math.max(36, S.rep.honglu); S.ident.guilds.honglu.since = day() - 10; const b = R.canRankUp('honglu');
    const acts0 = R.actionsAt('entry').map((x) => x.id).join(); fg('p_blade_short', [['ore_fe', 2]]); const c0 = R.ACTS.hl_blue.check();
    blue('p_buckler');
    R.runAction('hl_blue'); const gone = eqIdx((e) => e.rarity === 'blue'); const a = R.canRankUp('honglu'); S.ident.guilds.honglu.since = day() - 30; const c = R.canRankUp('honglu'); R.rankUp('honglu'); const st = CR.station('duan');
    return { a: a.why, b: b.why, acts0, c0: c0.why, gone, c: c.ok, rank: R.rankOf('honglu'), fee: st.fee, mut: st.mut, buy: G.shopRows().map((x) => G.buyPrice(x)).join() };`);
  check('[升爐匠] 聲望 36：先要交一件自己打的良品（凡品不算）；交了但在會不滿 30 日仍不能升', /在會天數不足/.test(u2.a) && /親手打一件良品/.test(u2.b) && u2.acts0.includes('hl_blue') && /沒有自己打的良品/.test(u2.c0), u2);
  check('[升爐匠] 交出良品木盾記功績 → 升爐匠；爐火費免、升級機率 +15%、買價八折（30→24）', u2.gone === -1 && u2.c && u2.rank === 2 && u2.fee === 0 && u2.mut === 0.15 && u2.buy === '24,27,32,14,27,16', u2);
  const q1 = await ev(page, `roomy(); town('huiyao', 'hy_smith'); G._debug.craftForce({ grade: 0, up: 0.14, ruin: 0.99, blast: 0.99, all: 0.5 }); const a = fg('p_blade_short', [['ore_fe', 2]]); G._debug.craftForce({ grade: 0, up: 0.16, ruin: 0.99, blast: 0.99, all: 0.5 }); const b = fg('p_blade_short', [['ore_fe', 2]]); G._debug.craftForce(${MISS}); return { a: a.it.eq.rarity, b: b.it.eq.rarity, paid: a.paid };`);
  check('[爐匠・品質] 凡品粗鐵（弱）：升級擲骰 0.14 < 0.15 出良品、0.16 出凡品；不收爐火費', q1.a === 'blue' && q1.b === 'white' && q1.paid === 0, q1);

  // ================= 軍械訂單 =================
  const a1 = await ev(page, `roomy(); S.jobs = S.jobs.filter((j) => j.f !== 'honglu'); const j = takeJob('hy_smith', (o) => o.kind === 'hl_arms'); if (!j) return { none: true }; const r = fg('p_batch', [['ore_fe', 6]]); const here = R.jobReady(j);
    town('huiyao', 'hy_market'); const sell = G.sellPrice(S.pack.find((x) => x && x.k === 'zhishi'));
    return { title: j.title, min: j.min, made: r.made.map((x) => x.k + '×' + x.n).join(), here: here.why, sell, id: j.id };`);
  check('[軍械訂單] 爐匠在鐵鋪接；照「制式刀槍」打一次得 3 件；在鐵鋪交不了（要送到破曉營軍需帳）；店裡賣不掉', !a1.none && a1.min === 2 && /制式刀槍 ×3 交破曉營軍需帳/.test(a1.title) && a1.made === 'zhishi×3' && /破曉營軍需帳/.test(a1.here) && a1.sell === 0, a1);
  await ui(page, `town('poxiao', 'px_quarter'); window._d0 = S.rep.dawn || 0; window._h0 = S.rep.honglu; window._s0 = S.silver; R.open(null)`);
  await shot(page, 'devforge-05-arms-turnin.png');
  await page.click('[data-testid=route-turnin-' + a1.id + ']');
  const a2 = await ev(page, `return { got: S.silver - window._s0, dawn: (S.rep.dawn || 0) - window._d0, rep: S.rep.honglu - window._h0, left: K.countItem('zhishi'), jobs: S.jobs.filter((j) => j.f === 'honglu').length, want: Math.round(22 * 0.6 * 3 * 1.2) + 4 };`);
  check('[軍械訂單] 在軍需帳從「我的身分」交差：銀 round(13.2×3×1.2)+4＝52、洪爐會聲望 +3、破曉聲望 +1', a2.got === a2.want && a2.dawn === 1 && a2.rep === 3 && a2.left === 0 && a2.jobs === 0, a2);

  // ================= 擋套利 =================
  const x1 = await ev(page, `roomy(); S.attr.kou = 50; town('huiyao', 'hy_market'); const i = G.shopRows().findIndex((r) => r.it.k === 'pig_iron'); G.selectShop(i); G.setQty(1); const s0 = S.silver; G.buy(); const paid = s0 - S.silver;
    town('huiyao', 'hy_smith'); CR.clear('duan'); CR.pick('duan', 'p_blade_short'); CR.clear('duan'); CR.add('duan', 'pig_iron', 2); CR.setLead('duan', 'water'); const it = CR.brew('duan'); keep();
    const atSmith = G.sellPrice(it); town('huiyao', 'hy_market'); const atMk = G.sellPrice(it); town('huiyao', 'hy_smith');
    const row = G.shopRows().find((r) => r.it.k === 'eq' && r.it.eq.base === 'leather'); const bp = G.buyPrice(row); const back = G.sellPrice({ k: 'eq', eq: row.it.eq });
    S.attr.kou = 10; return { paid, atSmith, atMk, cap: Math.floor(0.8 * paid), bp, back };`);
  check('[擋套利] 議價 1.40、爐匠：在天星分號買生鐵 ×2 打短刃，賣回天星分號不超過用料買價 × 0.8（在鐵鋪照常）', x1.paid > 0 && x1.atMk <= x1.cap && x1.atMk < x1.paid && x1.atSmith > x1.atMk, x1);
  check('[擋套利] 議價 1.40、爐匠八折：鐵鋪架上的皮甲買下賣回同一家店，不超過買價 × 0.8', x1.back <= Math.floor(x1.bp * 0.8), x1);

  // ================= 存檔 =================
  const v1 = await ev(page, `roomy(); town('huiyao', 'hy_smith'); FG.X(true).unsigned = true; fg('p_blade_short', [['ore_fe', 2]]); K.save(); return true;`);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('[data-testid=town], [data-testid=wild]');
  const v2 = await ev(page, `const i = eqIdx((e) => e.sign); return { rank: R.rankOf('honglu'), uns: S.ident.x.honglu.unsigned, sign: i >= 0 && S.pack[i].eq.sign.mark === false, batch: CR.knownList('duan').includes('p_batch') };`);
  check('[存檔] 讀回來：爐匠、落款開關、成品的 eq.sign、會裡教的圖樣都在', v1 && v2.rank === 2 && v2.uns === true && v2.sign && v2.batch, v2);

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
