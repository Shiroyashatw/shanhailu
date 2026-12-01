/* 《山海錄》DEV-UI2-a 建築面板骨架＋回春藥鋪 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devui2a.js [--shots]
 *   --shots  另存 1280×720 JPEG 至 docs/evidence/shots-devui2a-1201/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-UI2.md 第 4 節（三段式、入口卡、狀態列、子頁、鍵盤、打烊出缺）、5.2–5.3（藥鋪的入口、D.BP）、
 *       9.2（testid 保留、?bp=flat、?bp=0）、第 12 節驗收屬於 UI2-a 的；第 13 節定案 Q1、Q2、Q6、Q7 甲。
 * 這一套不帶 bp=flat：真的點卡、點狀態列、按鍵盤（9.2 第 4 點）。
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devui2a-1201');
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
  await page.evaluate(() => document.querySelectorAll('.feel-banner').forEach((e) => e.remove())); // 里程碑的橫幅會蓋住標頭，截圖時拿掉
  await page.screenshot({ path: path.join(SHOTS, name), type: 'jpeg', quality: 82 });
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, BP = window.SHL_BP, DY = window.SHL_DYN, R = window.SHL_ROUTE, SK = window.SHL_SICK; let S = G.state;'
  + 'const day = () => G.dayOf(S.t);'
  + 'const at = (loc, d, hh) => { G.setOverlay(null); S.overlay = null; S.t = (d - 1) * 1440 + Math.round(hh * 60); K.enterNode(loc); };'
  + 'const give = (k, n) => G._debug.addItem({ k, n });'
  + 'const sick = (id) => { const x = SK.X(true); x.cur[id] = { sev: "light", day: day(), how: "raw:meat" }; x.hist.push({ id, how: "raw:meat", day: day(), sev: "light", cure: null, cday: null }); };'
  + 'const q = (t) => document.querySelector("[data-testid=\\"" + t + "\\"]");'
  + 'const sub = () => { const b = document.querySelector(".bpbody"); return b && b.getAttribute("data-sub"); };'
  + 'const cards = () => Array.from(document.querySelectorAll(".bpcard")).map((e) => e.getAttribute("data-bpk"));';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');
const click = (page, tid) => page.click('[data-testid="' + tid + '"]');
// 中欄裡每一顆看得見的鈕：中心點 elementFromPoint 是它自己（SPEC-UI2 驗收 2，比照 devart3c 的 clickCheck）
const COVER = `const out = []; document.querySelectorAll('#col-center button, #col-center [data-a]').forEach((el) => {
  const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || getComputedStyle(el).visibility === 'hidden' || el.closest('[style*="display:none"]')) return;
  const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!h || !(el === h || el.contains(h))) out.push(el.getAttribute('data-testid') || el.textContent.trim().slice(0, 8)); }); return out;`;

async function open(browser, base, qs) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  page.errs = [];
  page.on('console', (m) => { if (m.type() === 'error') page.errs.push(m.text()); });
  page.on('pageerror', (e) => page.errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0' + (qs || ''));
  await page.waitForSelector('[data-testid=town]');
  await ev(page, 'G._debug.calmWx(true); G._debug.forceWeather("clear"); return true;');
  return page;
}

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await open(browser, base);

  // ================= 4.1 三段式 =================
  await ui(page, `at('huiyao', 2, 10); G.setTab('hy_apoth')`);
  const a1 = await ev(page, `const box = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(), c = document.getElementById('col-center').getBoundingClientRect(); return [Math.round(r.top - c.top - document.getElementById('col-center').clientTop), Math.round(r.height)]; };
    return { head: box('.bphead'), stat: box('.bpstat'), body: box('.bpbody'), log: box('[data-testid=log]'), name: q('bld-name').textContent, who: q('bld-who').textContent, say: !!q('say'), talk: q('btn-talk') && q('btn-talk').textContent, street: !!q('btn-street'), hours: q('bp-hours') && q('bp-hours').textContent, old: !!document.querySelector('.bbtns'), sub: sub(), bpsub: BP.sub() };`);
  check('[4.1] 回春藥鋪是三段：標頭 0–104、狀態列 104–132、主體 140–636，日誌在 642', a1.head && a1.head[0] === 0 && a1.head[1] === 104 && a1.stat[0] >= 104 && a1.stat[0] + a1.stat[1] <= 136 && a1.body[0] === 140 && a1.body[1] === 496 && a1.log[0] === 642, a1);
  check('[4.1] 標頭：建築名、職位與全名、營業時間、一句話、說話、回街上；舊的右欄 .bbtns 沒了', a1.name === '回春藥鋪' && /閔杏花/.test(a1.who) && /營業到 \d\d:\d\d/.test(a1.hours) && a1.say && /說話/.test(a1.talk) && a1.street && !a1.old, a1);
  check('[4.4] SHL_BP.sub() 開門時是首頁', a1.sub === 'home' && a1.bpsub === 'home', a1);
  await shot(page, 'devui2a-01-hy_apoth-home.jpg');

  // ================= 4.3 狀態列：五格固定順序、固定位置 =================
  const stat = (p) => ev(p, `return Array.from(document.querySelectorAll('.bpslot')).map((e) => ({ slot: e.getAttribute('data-slot'), x: Math.round(e.getBoundingClientRect().left), t: e.textContent.trim(), on: !!e.querySelector('button'), tid: Array.from(e.querySelectorAll('[data-testid]')).map((x) => x.getAttribute('data-testid')) }));`);
  const s0 = await stat(page);
  check('[4.3] 狀態列五格照順序：陣營、行會、地方、動靜、官府', s0.map((c) => c.slot).join() === 'fac,guild,place,dyn,law', s0.map((c) => c.slot));
  check('[4.3] 回春藥鋪（沒有）：陣營空、官府空、動靜 0 是灰的（留空位不補位）', !s0[0].on && !s0[3].on && !s0[4].on && /動靜 0/.test(s0[3].t), s0);
  check('[4.3] 回春藥鋪（有）：行會格寫「懸壺社・未入會」、testid 仍是 route-open-xuanhu；地方格寫「當你是…」', /懸壺社・未入會/.test(s0[1].t) && s0[1].tid.includes('route-open-xuanhu') && /地方：/.test(s0[2].t) && s0[2].on, s0);
  // 有陣營、有動靜、有官府、已入會的那一棟（暫時改資料，量完還原）
  await ui(page, `D.BUILDINGS.hy_apoth.faction = 'star'; D.LAW.FINE_BLD.push('hy_apoth'); give('herb_zx', 6); R.join('xuanhu'); if (R.mem('xuanhu')) R.mem('xuanhu').rank = 2; S.overlay = null;
    give('herb_zx', 6); DY.startEv('ev_med_short', 'huiyao', day()); G.setTab(null); G.setTab('hy_apoth')`);
  const s1 = await stat(page);
  check('[4.3] 有的那一棟：陣營「天星商會 n」、行會寫身分（不再是未入會）、動靜亮著寫件數、官府亮（btn-law）', s1[0].on && /天星商會/.test(s1[0].t) && s1[0].tid.includes('bp-st-fac') && s1[1].on && !/未入會/.test(s1[1].t) && /懸壺社・/.test(s1[1].t) && s1[3].on && s1[3].tid.includes('dyn-bld') && /動靜 2/.test(s1[3].t) && s1[4].on && s1[4].tid.includes('btn-law'), s1);
  check('[4.3] 有沒有內容，五格的 x 座標都一樣', JSON.stringify(s0.map((c) => c.x)) === JSON.stringify(s1.map((c) => c.x)), [s0.map((c) => c.x), s1.map((c) => c.x)]);
  await shot(page, 'devui2a-02-status-with-dyn.jpg');
  // 動靜子頁（4.5）：不離開建築
  await click(page, 'dyn-bld');
  const d1 = await ev(page, `return { scene: S.scene, tab: S.townTab, sub: sub(), opts: Array.from(document.querySelectorAll('[data-testid^="ev-"]')).map((e) => e.getAttribute('data-testid')), crumb: q('bp-crumb') && q('bp-crumb').textContent };`);
  check('[4.5] 點「動靜」＝建築裡的動靜子頁（不切到事件畫面），選項 testid 沿用 ev-<k>', d1.scene === 'town' && d1.tab === 'hy_apoth' && d1.sub === 'dyn' && d1.opts.length === 2 && /動靜/.test(d1.crumb), d1);
  await shot(page, 'devui2a-03-dyn-sub.jpg');
  const herb0 = await ev(page, `return G.countItem('herb_zx');`);
  await page.click('[data-testid="ev-' + d1.opts[0].slice(3) + '"]');
  const d2 = await ev(page, `return { scene: S.scene, sub: sub(), msg: q('bp-dyn-msg') && q('bp-dyn-msg').textContent, herb: G.countItem('herb_zx') };`);
  check('[4.5] 點選項＝同一個 run()：交了止血草、回的話寫在清單上方、人還在藥鋪', d2.scene === 'town' && d2.sub === 'dyn' && d2.msg && d2.herb === herb0 - 6, { d2, herb0 });
  await ui(page, `delete D.BUILDINGS.hy_apoth.faction; D.LAW.FINE_BLD.splice(D.LAW.FINE_BLD.indexOf('hy_apoth'), 1); BP.go(null)`);

  // ================= 4.2 入口卡 =================
  await ui(page, `at('huiyao', 3, 10); G.setTab('hy_apoth')`);
  const c1 = await ev(page, `return { cards: cards(), list: BP.entries(), tids: Array.from(document.querySelectorAll('.bpcard')).map((e) => e.getAttribute('data-testid')), keys: Array.from(document.querySelectorAll('.bpcard .bpkey')).map((e) => e.textContent).join('') };`);
  check('[5.2] 回春藥鋪的卡照登記順序（買賣、看診、藥爐、學藝、暗處、人情裡有的），有東西才出現', c1.cards.length >= 3 && c1.cards.length <= 6 && c1.cards[0] === 'shop' && c1.cards[1] === 'diag' && c1.cards[2] === 'bench:yao' && JSON.stringify(c1.cards) === JSON.stringify(c1.list), c1);
  check('[6.6] 藥爐卡帶舊的 testid btn-open-furnace；卡上有 1–n 的鍵號', c1.tids[2] === 'btn-open-furnace' && c1.keys.startsWith('123'), c1);
  const cap = await ev(page, `const E0 = Object.assign({}, D.BP.ENTRY), B0 = D.BP.BY_ID.hy_apoth;
    for (let i = 0; i < 8; i++) { D.BP.ENTRY['t' + i] = { name: '試' + i, g: '試' }; BP.ENTRY['t' + i] = { has: () => true, html: () => '<p>試</p>' }; }
    D.BP.BY_ID.hy_apoth = ['t0', 't1', 't2', 't3', 't4', 't5', 't6', 't7']; G._k.emit(); const n = cards().length;
    const pos = Array.from(document.querySelectorAll('.bpcard')).map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
    for (let i = 0; i < 8; i++) { delete D.BP.ENTRY['t' + i]; delete BP.ENTRY['t' + i]; } if (B0) D.BP.BY_ID.hy_apoth = B0; else delete D.BP.BY_ID.hy_apoth; G._k.emit(); return { n, pos: pos[0], back: cards().length };`);
  check('[4.2／Q1 甲] 登記 8 個入口也只出 6 張卡（兩列三張，每張 248×112）', cap.n === 6 && cap.pos[0] === 248 && cap.pos[1] === 112 && cap.back === c1.cards.length, cap);

  // ================= 每張卡點進去是對的子頁，裡面的 testid 都在 =================
  await ui(page, `sick('fuji'); give('herb_zx', 2); G.setTab(null); G.setTab('hy_apoth'); window.SHL_TALK.act('close')`); // DEV-UI2-c：帶著止血草進門，藥師上門（門路），對話面板自己打開；先收起來再點卡
  const subs = {};
  for (const [k, tids] of [['shop', ['shop-0', 'trade', 'buyback-0']], ['diag', ['svc-diag']], ['dark', ['black-steal']], ['rel', ['b2-open']], ['learn', []]]) {
    const has = await ev(page, `return cards().includes('${k}');`);
    if (!has) { subs[k] = 'no-card'; continue; }
    await click(page, 'bp-card-' + k);
    subs[k] = await ev(page, `return { sub: sub(), crumb: q('bp-crumb') && q('bp-crumb').textContent, home: !!q('bp-home'), miss: ${JSON.stringify(tids)}.filter((t) => !q(t)), n: document.querySelectorAll('.bppage [data-testid]').length };`);
    if (k === 'shop') await shot(page, 'devui2a-04-sub-shop.jpg');
    if (k === 'diag') await shot(page, 'devui2a-05-sub-diag.jpg');
    if (k === 'dark') await shot(page, 'devui2a-06-sub-dark.jpg');
    await click(page, 'bp-home');
  }
  const okSub = (k, nm) => subs[k] && subs[k].sub === k && subs[k].home && subs[k].crumb === '› ' + nm && !subs[k].miss.length && subs[k].n > 0;
  check('[4.4] 買賣卡 → 買賣子頁（貨架、收購、交易欄都在），麵包屑「› 買賣」', okSub('shop', '買賣'), subs.shop);
  check('[5.1] 看診卡 → 看診子頁（svc-diag）', okSub('diag', '看診'), subs.diag);
  check('[5.1] 暗處卡 → 暗處子頁（black-steal 偷東西）', okSub('dark', '暗處'), subs.dark);
  check('[10.1] 人情卡 → 打點（b2-open）先放這裡（對話面板是 UI2-c）', subs.rel === 'no-card' || okSub('rel', '人情'), subs.rel);
  check('[5.1] 學藝卡（有可學的才出現）', subs.learn === 'no-card' || okSub('learn', '學藝'), subs.learn);
  await click(page, 'btn-open-furnace');
  const f1 = await ev(page, `return { ov: S.overlay, crumb: q('bp-crumb') && q('bp-crumb').textContent, slot: !!q('fslot-0'), brew: !!q('btn-brew'), dup: document.querySelectorAll('[data-testid=btn-brew]').length };`);
  check('[6.6] 藥爐卡＝打開現有的藥爐浮層（整頁工作台是 UI2-b），麵包屑「› 藥爐」，btn-brew 只有一顆', f1.ov === 'furnace' && f1.crumb === '› 藥爐' && f1.slot && f1.brew && f1.dup === 1, f1);
  await shot(page, 'devui2a-07-furnace-overlay.jpg');
  await page.keyboard.press('Escape');
  const f2 = await ev(page, `return { ov: S.overlay, sub: sub() };`);
  check('[4.4] Esc：藥爐 → 首頁', !f2.ov && f2.sub === 'home', f2);

  // ================= 返回與麵包屑、子頁記住上一次 =================
  await click(page, 'bp-card-shop');
  await click(page, 'bld-name');
  const b1 = await ev(page, `return sub();`);
  await click(page, 'bp-card-shop');
  const b2 = await ev(page, `G.setTab(null); G.setTab('hy_apoth'); const same = sub(); S.t += 1440; G.setTab(null); G.setTab('hy_apoth'); const next = sub(); G.setTab(null); G.setTab('hy_market'); G.setTab(null); G.setTab('hy_apoth'); return { same, next, keys: Object.keys(S).filter((k) => /bp/i.test(k)), saved: /"bp|bpSub/.test(localStorage.getItem(G.SAVE_KEY) || '') };`);
  check('[4.4] 點建築名回首頁', b1 === 'home', b1);
  check('[4.4] 同一天再進同一棟回到上次的子頁；隔天從首頁開始', b2.same === 'shop' && b2.next === 'home', b2);
  check('[0.1] 目前子頁不存檔（G.state 沒有新欄位、存檔裡沒有）', !b2.keys.length && !b2.saved, b2);

  // ================= 4.6 鍵盤 =================
  await ui(page, `at('huiyao', 5, 10); G.setTab('hy_apoth')`);
  await page.keyboard.press('1');
  const k1 = await ev(page, `return { sub: sub(), focus: document.activeElement && document.activeElement.getAttribute('data-testid') };`);
  await page.keyboard.press('Escape');
  const k2 = await ev(page, `return { sub: sub(), focus: document.activeElement && document.activeElement.getAttribute('data-bpk') };`);
  await page.keyboard.press('Tab');
  const k3 = await ev(page, `const a = document.activeElement; return { tid: a && a.getAttribute('data-testid'), k: a && a.getAttribute('data-bpk'), vis: a && a.matches(':focus-visible') };`);
  await shot(page, 'devui2a-08-keyboard-focus.jpg');
  await ev(page, `document.querySelector('[data-bpk="diag"]').focus(); return 1;`);
  await page.keyboard.press('Enter');
  const k4 = await ev(page, `return sub();`);
  await page.keyboard.press('Escape');
  const say0 = await ev(page, `return S.say && S.say.text;`);
  await page.keyboard.press('t');
  const say1 = await ev(page, `return { text: S.say && S.say.text, log: S.log.slice(-1)[0].text };`);
  await page.keyboard.press('Escape'); // DEV-UI2-c：T 也打開對話面板，第一下 Esc 先收面板
  await page.keyboard.press('Escape');
  const k5 = await ev(page, `return { tab: S.townTab, scene: S.scene };`);
  check('[4.6] 首頁按 1 開第一張卡（買賣），焦點移到子頁的「‹ 首頁」', k1.sub === 'shop' && k1.focus === 'bp-home', k1);
  check('[4.6] 子頁按 Esc 回首頁，焦點回到剛才那張卡', k2.sub === 'home' && k2.focus === 'shop', k2);
  check('[4.6] Tab 在卡之間移動（有看得見的焦點框）', !!(k3.k || k3.tid) && k3.vis, k3);
  check('[4.6] 焦點在卡上按 Enter＝開那張卡', k4 === 'diag', k4);
  check('[4.6] T＝說話（同 btn-talk）', say1.text && (say1.text !== say0 || /閔杏花|藥師/.test(say1.log)), { say0, say1 });
  check('[4.6] 首頁按 Esc 回街上', k5.scene === 'town' && !k5.tab, k5);

  // ================= 只有一個入口：直接開那一頁 =================
  const one = await ev(page, `D.BP.BY_ID.hy_apoth = ['shop']; G.setTab('hy_apoth'); const r = { sub: sub(), home: !!q('bp-home'), cards: cards().length, crumb: q('bp-crumb') && q('bp-crumb').textContent, shelf: !!q('shop-0') }; delete D.BP.BY_ID.hy_apoth; G.setTab(null); return r;`);
  check('[4.2] 只有一個入口：不出首頁、直接是買賣，左上不放「‹ 首頁」', one.sub === 'shop' && !one.home && !one.cards && one.shelf, one);

  // ================= 4.8 打烊、出缺 =================
  await ui(page, `at('huiyao', 6, 21); G.setTab('hy_apoth')`);
  const sh = await ev(page, `const c = Array.from(document.querySelectorAll('.bpcard')); return { tag: q('shop-shut') && q('shop-shut').textContent, shop: q('bp-card-shop').disabled, fur: q('btn-open-furnace').disabled, talk: !!q('btn-talk') && !q('btn-talk').disabled, note: q('bp-card-shop').textContent, street: !q('btn-street').disabled };`);
  check('[4.8] 打烊：標頭「打烊・07:00 開門」，買賣、藥爐卡反灰寫開門時間；說話、回街上照常', /打烊・07:00 開門/.test(sh.tag) && sh.shop && sh.fur && /07:00 開門/.test(sh.note) && sh.talk && sh.street, sh);
  await page.keyboard.press('1');
  const sh2 = await ev(page, `return sub();`);
  check('[4.8] 打烊時按 1 也開不了反灰的卡', sh2 === 'home', sh2);
  await shot(page, 'devui2a-09-shut.jpg');
  const vac = await ev(page, `at('huiyao', 6, 10); const N = window.SHL_NPC, v0 = N.vacant; N.vacant = (n) => n === 'np_baizhu'; G.setTab('hy_apoth'); const r = { face: document.querySelector('.bpface').classList.contains('vac'), hours: q('bp-hours') && q('bp-hours').textContent, cards: cards().length }; N.vacant = v0; G.setTab(null); return r;`);
  check('[4.8] 掌櫃出缺：立繪換剪影、寫「掌櫃出缺」；服務照現在的規則', vac.face && /掌櫃出缺/.test(vac.hours), vac);

  // ================= 規格 2.6：第 4 顆被蓋住 → 新面板逐顆量 =================
  await ui(page, `at('huiyao', 7, 10); give('herb_zx', 2); G.setTab('hy_apoth')`);
  const cov = { home: await ev(page, COVER) };
  for (const k of await ev(page, `return cards().filter((k) => !k.startsWith('bench'));`)) { await click(page, 'bp-card-' + k); cov[k] = await ev(page, COVER); await click(page, 'bp-home'); }
  check('[2.6／驗收 2] 新面板首頁與每個子頁：每顆鈕的中心點都是它自己（沒有被蓋住的）', Object.values(cov).every((l) => !l.length), cov);

  // ================= 效能：開關建築、切子頁沒有超過 50ms 的一幀 =================
  await ev(page, `G.setTab(null); window.__fr = []; let last = performance.now(); window.__on = true; const tick = (t) => { window.__fr.push(t - last); last = t; if (window.__on) requestAnimationFrame(tick); }; requestAnimationFrame(tick); return 1;`);
  for (let i = 0; i < 4; i++) {
    await ev(page, `G.setTab('hy_apoth'); return 1;`); await page.waitForTimeout(40);
    await click(page, 'bp-card-shop'); await page.waitForTimeout(40);
    await click(page, 'bp-home'); await page.waitForTimeout(40);
    await click(page, 'bp-card-diag'); await page.waitForTimeout(40);
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(40);
  }
  const perf = await ev(page, `window.__on = false; const f = window.__fr.slice(2); let one = 0; const op = (fn) => { const t = performance.now(); fn(); one = Math.max(one, performance.now() - t); };
    const t0 = performance.now(); for (let i = 0; i < 20; i++) { op(() => G.setTab('hy_apoth')); op(() => BP.go('shop')); op(() => BP.go(null)); op(() => G.setTab(null)); }
    return { frames: f.length, rafMax: Math.round(Math.max(...f)), one: Math.round(one * 10) / 10, per: Math.round((performance.now() - t0) / 80 * 10) / 10 };`);
  // 一幀被卡多久＝單一次開關或切頁的同步工作；rAF 間隔另列（機器忙時含排程延遲，只當參考）
  check('[效能] 開關建築、切子頁（fx=0）單一次都在 50ms 以內（不會卡出超過 50ms 的一幀）；平均每次 < 10ms', perf.one <= 50 && perf.per < 10, perf);

  // ================= 規則不變：同一個種子，舊面板與新面板各做一遍買、賣、看診 =================
  const pOld = await open(browser, base, '&bp=0'), pNew = await open(browser, base);
  const SETUP = `at('huiyao', 9, 10); sick('fuji'); give('herb_zx', 3); G.setTab('hy_apoth'); if (window.SHL_TALK) window.SHL_TALK.act('close')`; // DEV-UI2-c：藥師上門時對話面板自己打開，先收起來（只是畫面）
  await ui(pNew, SETUP); await ui(pOld, SETUP);
  await click(pOld, 'shop-0'); await click(pOld, 'btn-buy');
  await click(pNew, 'bp-card-shop'); await click(pNew, 'shop-0'); await click(pNew, 'btn-buy');
  const sellI = await ev(pOld, `return S.pack.findIndex((x) => x && x.k === 'herb_zx');`);
  await click(pOld, 'buyback-' + sellI); await click(pOld, 'btn-sell');
  await click(pNew, 'buyback-' + sellI); await click(pNew, 'btn-sell');
  await ev(pOld, `q('svc-diag').click(); return 1;`); // 舊面板的看診鈕被服務區蓋住（規格 2.6），只能直接觸發
  await click(pNew, 'bp-home'); await click(pNew, 'bp-card-diag'); await click(pNew, 'svc-diag');
  // meta.createdAt 是開局時刻；guide.h 是門路的「看見按鈕」（新面板要點開暗處才看得到偷東西），另外比
  const SNAP = `const o = JSON.parse(JSON.stringify(S)); delete o.say; delete o.trade; delete o.meta; const h = o.guide.h; delete o.guide.h; return JSON.stringify({ o, h: Object.keys(h).sort() });`;
  const sNew = await ev(pNew, SNAP), sOld = await ev(pOld, SNAP);
  const diffKeys = (() => { const a = JSON.parse(sNew), b = JSON.parse(sOld); return Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])); })();
  const sum = await ev(pNew, `return { silver: S.silver, sick: Object.keys((S.sick && S.sick.cur) || {}), log: S.log.slice(-3).map((l) => l.text) };`);
  const hN = JSON.parse(sNew).h, hO = JSON.parse(sOld).h;
  check('[驗收 4] 同一個種子：買一樣、賣一樣、看診一次，舊面板與新面板結算後的 G.state 相同（門路的「看見」除外）', JSON.stringify(JSON.parse(sNew).o) === JSON.stringify(JSON.parse(sOld).o) && sum.sick.length === 0, { diffKeys, sum });
  check('[驗收 4] 門路的差別只有「偷東西」要點開暗處才算看見（舊面板一進門就在標頭）', JSON.stringify(hO.filter((k) => !hN.includes(k))) === '["an_steal"]' && hN.every((k) => hO.includes(k)), { hN, hO });

  // ================= ?bp=0：舊面板；沒登記的類型畫面跟舊的一樣 =================
  const o0 = await ev(pOld, `return { bbtns: !!document.querySelector('.bbtns'), head: !!document.querySelector('.bphead'), strip: !!q('furnace-strip') };`);
  check('[Q2 甲] ?bp=0 退回舊面板（右欄 .bbtns、快煉列都在，沒有新標頭）', o0.bbtns && o0.strip && !o0.head, o0);
  const oldCov = await ev(pOld, `G.setTab(null); G.setTab('hy_apoth'); return (${'(() => {' + COVER + '})'})().filter((t) => !/^shop-|^buyback-/.test(t));`);
  check('[2.6] 對照：舊面板（bp=0）右欄確實有被蓋住的鈕（新面板 0 顆）', oldCov.length >= 1, oldCov);
  await shot(pOld, 'devui2a-10-before-bp0.jpg');
  const same = [];
  for (const bid of ['hy_market', 'hy_smith', 'hy_inn', 'hy_board', 'hy_shrine', 'hy_leather']) {
    const H = `at('huiyao', 11, 10); G.setTab('${bid}'); return document.getElementById('col-center').innerHTML.replace(/data-testid="say">[^<]*/, '');`; // 掌櫃招呼語是隨機的一句
    const a = await ev(pNew, H), b = await ev(pOld, H);
    same.push([bid, a === b]);
  }
  check('[範圍] 沒在 D.BP 登記的類型（天星分號、鐵鋪、客棧、鎮衙、窯神廟、皮匠鋪）畫面跟舊面板一字不差', same.every((x) => x[1]), same);
  if (pNew.errs.length) page.errs.push(...pNew.errs);
  await pOld.context().close(); await pNew.context().close();

  // ================= ?bp=flat：入口全部攤開，既有測試不用多點 =================
  const pf = await open(browser, base, '&bp=flat');
  await ui(pf, `at('huiyao', 12, 10); sick('fuji'); give('herb_zx', 2); G.setTab('hy_apoth')`);
  const fl = await ev(pf, `const want = ['shop-0', 'trade', 'furnace-strip', 'btn-open-furnace', 'btn-brew', 'fslot-0', 'svc-diag', 'black-steal', 'route-open-xuanhu', 'btn-talk', 'btn-street', 'bld-name', 'say'];
    const ids = Array.from(document.querySelectorAll('#col-center [data-testid]')).map((e) => e.getAttribute('data-testid')); const dup = ids.filter((t, i) => ids.indexOf(t) !== i);
    return { miss: want.filter((t) => !q(t)), dup, cards: cards().length, cov: (${'(() => {' + COVER + '})'})(), frec: document.querySelectorAll('[data-testid^=frec-]').length };`);
  check('[Q7 甲] ?bp=flat：沒有卡，舊面板的 testid 全都直接在畫面上、每個唯一', !fl.miss.length && !fl.dup.length && fl.cards === 0 && fl.frec > 0, fl);
  check('[Q7 甲] ?bp=flat：每顆鈕都點得到（中心點是它自己）', !fl.cov.length, fl.cov);
  await pf.context().close();

  // ================= 同類型的另外兩棟 =================
  for (const [loc, bid, file] of [['duyin', 'dy_apoth', 'devui2a-11-dy_apoth.jpg'], ['zhenxi', 'zx_apoth', 'devui2a-12-zx_apoth.jpg']]) {
    const r = await ev(page, `at('${loc}', 14, 10); G.setTab('${bid}'); return { tab: S.townTab, head: !!document.querySelector('.bphead'), name: q('bld-name') && q('bld-name').textContent, cards: cards(), slots: document.querySelectorAll('.bpslot').length };`);
    check('[5.2] ' + bid + ' 也走新面板（同類型）：三段、五格狀態列、卡', r.tab === bid && r.head && r.slots === 5 && r.cards[0] === 'shop' && r.cards.includes('bench:yao'), r);
    await shot(page, file);
  }

  // ================= 收尾 =================
  check('[全程] 沒有 console 錯誤', !page.errs.length, page.errs.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
