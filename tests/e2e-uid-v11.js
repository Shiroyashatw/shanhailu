/* UI-D v1.1 補驗（docs/ui-d/SPEC-UI-D.md、RULES.md、REVIEW-CHECKLIST-UI-D.md）：上一輪未通過／未驗的項目。
 * 泡泡 ①②（同時 ≤ 3、疊放 26px 最多 2 層、7–10 格「…」、> 10 格不畫、路人 1 行 ≤ 12 字、字 16px、說話的人記號藏起來）、
 * 畫面外 ！？ 指標（≤ 3、40×40、hover「{name}・{n} 步」）、開環時路人真的停住、環 hover 100 ms 內、互動層字 ≥ 16px、互動層中文 ≤ 40 字、
 * 打鐵預設上次的圖樣與料（料不夠停在放料步並標出缺的格）。
 * 用法：node tests/e2e-uid-v11.js [--shots]（截圖 1280×720 存 docs/evidence/ui-d/）
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = path.join(ROOT, 'docs/evidence/ui-d');
const WANT = process.argv.includes('--shots');
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, FO = window.SHL_TOWNSFOLK, TK = window.SHL_TALK, BU = window.SHL_BUBS, CR = G.Craft; let S = G.state;'
  + 'const at = (loc, d, h) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; S.street = null; S.t = d * 1440 + h * 60; K.enterNode(loc); K.emit(); };';
let page = null;
const ev = (body) => page.evaluate('(() => {' + PRE + body + '})()');
// 互動層（環、確認條、小面板、工作台的步驟列、街上泡泡）裡看得見的中文字數與最小字級
const LAYER = '.ring, .rg-conf, [data-testid=bp-small], .bn-steps, .sbubs';
const audit = () => page.evaluate((sel) => {
  let han = 0, minPx = 99; const small = [];
  document.querySelectorAll(sel).forEach((root) => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const t = n.textContent.trim(), e = n.parentElement; if (!t || !e || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') continue;
      if (e.closest('.rg-hov')) continue; // hover 一行（B12 槽）不算常駐的字
      han += (t.match(/[㐀-鿿]/g) || []).length;
      const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < minPx) minPx = fs; if (fs < 16) small.push(t.slice(0, 8) + '@' + fs);
    }
  });
  return { han, minPx, small: small.slice(0, 5) };
}, LAYER);

(async () => {
  const srv = await serve(), root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=1205&origin=drifter&fx=0&bub=1';
  const browser = await chromium.launch(), errs = [];
  page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  const shot = async (name) => { if (!WANT) return; fs.mkdirSync(SHOTS, { recursive: true }); const f = path.join(SHOTS, name + '.png'); await page.screenshot({ path: f }); console.log('SHOT  ' + path.relative(ROOT, f)); };
  const has = (tid) => page.evaluate((t) => !!document.querySelector('[data-testid="' + t + '"]'), tid);
  await page.goto(root); await page.waitForFunction(() => window.SHL && window.SHL.state && window.SHL_BUBS);
  // 2026-12-06 鎮上只有斜視角：泡泡多了距離規則（≤6 格全文；第 5 段驗）。1–4 段驗的是泡泡本身（行數、輪流淡、疊放），照平面街景時一律當近處
  await page.evaluate(() => { window.SHL_ISO.dist = () => 0; });

  // ================= 1. 泡泡（平面街景：沒有主角位置，一律當近處） =================
  await ev("at('huiyao', 9, 18); BU._t.auto(false); BU._t.clear();");
  await page.waitForTimeout(100);
  check('路人閒話 10 句（U1a–j）每句 ≤ 12 字', await ev('return BU.IDLE.length === 10 && BU.IDLE.every((t) => [...t].length <= 12);'));
  check('NPC 對談 3 組（U2a–f）每句 ≤ 14 字', await ev('return BU.TALK.length === 3 && BU.TALK.flat().every((t) => [...t].length <= 14);'));
  await ev("const w = document.querySelectorAll('.walker[data-who]'); BU._t.say('idle', w[0], BU.IDLE[4]); BU._t.say('talk', w[1], BU.TALK[0][0]); BU._t.say('talk', w[2], BU.TALK[0][1]);");
  await page.waitForTimeout(100);
  const b1 = await page.evaluate(() => Array.from(document.querySelectorAll('.sbub')).map((e) => ({ k: e.className, t: e.textContent, h: Math.round(e.getBoundingClientRect().height), fs: parseFloat(getComputedStyle(e).fontSize), op: getComputedStyle(e).opacity })));
  check('① 路人 1 行（高 ≤ 一行）、≤ 12 字；字 16px', b1.filter((x) => /idle/.test(x.k)).every((x) => [...x.t].length <= 12 && x.h <= 34 && x.fs === 16), b1);
  check('② 輪流說：前一句淡到 45%，只有正在說的那句是實的', b1.filter((x) => /talk/.test(x.k)).length === 2 && b1.filter((x) => /dim/.test(x.k)).length === 1 && b1.find((x) => /dim/.test(x.k)).op === '0.45', b1);
  await ev("const w = document.querySelectorAll('.walker[data-who]'); BU._t.say('talk', w[3], BU.TALK[1][0]); BU._t.say('idle', w[4], BU.IDLE[0]);");
  await page.waitForTimeout(100);
  check('同時 ≤ 3 個（① 1＋② 一實一淡）', (await page.evaluate(() => document.querySelectorAll('.sbub').length)) <= 3, await page.evaluate(() => document.querySelectorAll('.sbub').length));
  await shot('uid-bubbles');
  // 疊放：同一個人身上連說三句 → 新的在原位、舊的往上 26px、第三層不畫
  await ev("BU._t.clear(); const w = document.querySelector('.walker[data-who]'); BU._t.say('idle', w, BU.IDLE[1]); BU._t.say('talk', w, BU.TALK[2][0]); BU._t.say('talk', w, BU.TALK[2][1]);");
  await page.waitForTimeout(100);
  const st = await page.evaluate(() => Array.from(document.querySelectorAll('.sbub')).map((e) => ({ lv: +e.getAttribute('data-lv'), y: parseFloat(e.style.top), x: parseFloat(e.style.left), w: e.offsetWidth })));
  check('疊放：舊的往上 26px、最多疊 2 個（第 3 個不畫）', st.length === 2 && st[0].lv === 0 && st[1].lv === 1 && Math.round(st[0].y - st[1].y) === 26, st);
  check('泡泡左右貼安全區 44px 內縮', st.every((b) => b.x >= 44 && b.x + b.w <= 796 - 44), st);
  // 說話的人頭上的記號先藏（E3）：老礦工黃昏在街上、頭上「…」
  await ev("BU._t.clear(); BU._t.say('idle', document.querySelector('.fig[data-v=np_miner]'), BU.IDLE[2]);");
  await page.waitForTimeout(100);
  check('泡泡出現時，說話的人頭頂記號藏起來', await page.evaluate(() => { const m = document.querySelector('.fig[data-v=np_miner] .hm'); return !!m && getComputedStyle(m).visibility === 'hidden'; }));
  // 自動冒話：幾秒內真的會冒出 ①（隨機挑人、隨機挑句）
  await ev('BU._t.clear(); BU._t.auto(true);'); await page.waitForTimeout(4500);
  check('自動：路人會自己冒 ① 泡泡，同時 ≤ 3 個', await page.evaluate(() => { const n = document.querySelectorAll('.sbub').length; return n >= 1 && n <= 3; }), await page.evaluate(() => window.SHL_BUBS._t.list()));

  // ================= 2. 開環時全暫停（路人停住、泡泡藏起、計時停） =================
  const walkPos = () => page.evaluate(() => Array.from(document.querySelectorAll('.walker')).map((e) => e.style.transform).join('|'));
  const p0 = await walkPos(); await page.waitForTimeout(400); const p1 = await walkPos();
  check('（對照）沒開環時路人在走', p0 !== p1);
  await page.click('.fig[data-v=np_miner]'); await page.waitForSelector('[data-testid=ring]');
  const c0 = await ev('return BU._t.clock();'); const q0 = await walkPos(); await page.waitForTimeout(600); const q1 = await walkPos(); const c1 = await ev('return BU._t.clock();');
  check('開著環：街上的路人真的停住（600 ms 內位置不變）', q0 === q1, [q0.slice(0, 60), q1.slice(0, 60)]);
  check('開著環：①② 泡泡藏起來、計時停住', await page.evaluate(() => document.querySelector('.sbubs').hidden) && c0 === c1, [c0, c1]);
  await shot('uid-ring-paused');
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  const r0 = await walkPos(); await page.waitForTimeout(400); const r1 = await walkPos();
  check('收起環：路人接著走', !(await has('ring')) && r0 !== r1);
  await ev('BU._t.auto(false); BU._t.clear();');

  // ================= 3. 環的 hover 100 ms 內、互動層字 ≥ 16px、中文 ≤ 40 字 =================
  await ev("at('huiyao', 9, 10); G.setTab('hy_smith'); window.SHL_TALK.open(); K.emit();");   // 2026-12-06：斜視角屋裡要走到掌櫃旁按 E 才開環，這裡直接開
  await page.mouse.move(5, 5);
  await page.evaluate(() => { window.__hv = window.__tv = 0; const h = document.querySelector('[data-testid=ring-hover]'); document.addEventListener('mouseover', (e) => { if (!window.__hv && e.target.closest && e.target.closest('[data-testid=ring-trade]')) window.__hv = performance.now(); }, true); new MutationObserver(() => { if (window.__hv && !window.__tv && h.textContent) window.__tv = performance.now(); }).observe(h, { childList: true, characterData: true, subtree: true }); });
  await page.hover('[data-testid=ring-trade]'); await page.waitForTimeout(150);
  const hvMs = await page.evaluate(() => (window.__hv && window.__tv ? Math.round(window.__tv - window.__hv) : -1));
  check('環 hover 一行在 100 ms 內出現', hvMs >= 0 && hvMs <= 100, hvMs);
  const views = [];
  const look = async (name) => { const a = await audit(); views.push(Object.assign({ name }, a)); };
  await look('環第一層');
  await page.click('[data-testid=ring-talk]'); await look('對話第二層');
  await page.click('[data-testid=ring-chat]'); await look('閒聊泡泡'); await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  await page.click('[data-testid=ring-hand]'); await look('下手第二層（白天）');
  await ev('S.t = Math.floor(S.t / 1440) * 1440 + 21 * 60; K.emit();'); await look('下手第二層（夜裡）');
  await ev('S.t = Math.floor(S.t / 1440) * 1440 + 10 * 60; K.emit();');
  await ev("at('huiyao', 9, 18); const k = FO.scene(null, true).walk.find((x) => !FO.stealWhy(x) && FO.bag(x).length); FO.open(k);");
  await page.click('[data-testid=ring-hand]'); await page.click('[data-testid=ring-steal]'); await page.click('[data-testid=ring-bag] [data-a=black]'); await look('偷確認條'); await page.keyboard.press('Escape');
  await ev("at('huiyao', 9, 10); G.setTab('hy_shrine'); K.emit();"); await look('無掌櫃小面板');
  await ev("at('huiyao', 9, 10); G.setTab('hy_smith'); G.openCraft('duan'); K.emit();"); await look('打鐵步驟列');
  check('互動層的字都 ≥ 16px（環、泡泡、確認條、小面板、打鐵步驟列）', views.every((v) => v.minPx >= 16), views.map((v) => v.name + ' ' + v.minPx + (v.small.length ? ' ' + v.small.join(',') : '')));
  check('互動層同畫面中文 ≤ 40 字', views.every((v) => v.han <= 40), views.map((v) => v.name + ' ' + v.han));

  // ================= 4. 打鐵：預設上次的圖樣與料；料不夠停在放料步、標出缺的格 =================
  const step = () => page.evaluate(() => document.querySelector('[data-testid=bench-steps]').getAttribute('data-step'));
  // 選了要 3 塊鐵礦的圖樣（鐵鎚），身上只有 1 塊 → 重開：停在第 2 步「放哪塊料？」、缺的那格標紅「1/3」
  await ev("S.overlay = null; S.ident = Object.assign({ main: null, guilds: {}, outer: {}, hist: {}, mainLeft: null, tally: {}, taken: {}, x: {}, pend: {} }, S.ident || {}); S.ident.guilds.honglu = { rank: 1, since: G.dayOf(S.t), feats: [] }; S.silver = 500; S.pack = S.pack.filter((x) => !x || x.k !== 'ore_fe'); K.addItem({ k: 'ore_fe', n: 1 }); CR.pick('duan', 'p_hammer'); CR.clear('duan'); K.emit(); G.openCraft('duan');");
  await page.waitForTimeout(50);
  const m1 = await page.evaluate(() => Array.from(document.querySelectorAll('.bn-slot.miss')).map((e) => e.getAttribute('data-miss') + ' ' + e.textContent.trim()));
  check('上次的料不夠：停在放料步（●●○ 放哪塊料？）', (await step()) === '1' && /放哪塊料/.test(await page.evaluate(() => document.querySelector('[data-testid=bench-q]').textContent)), await step());
  check('上次的料不夠：缺的那格標出來（鐵礦 1/3）', m1.length === 1 && /^ore_fe 1\/3$/.test(m1[0]), m1);
  await shot('uid-forge-miss');
  // 料補夠了再開：照上次的圖樣自動放好料，直接到「就這樣打？」
  await ev("S.overlay = null; K.addItem({ k: 'ore_fe', n: 5 }); K.emit(); G.openCraft('duan');");
  await page.waitForTimeout(50);
  const f2 = await ev("const F = CR.info('duan'); return { pick: F.pick, total: F.total, lead: F.lead, method: F.method, ok: F.station.ok, why: F.station.why };");
  check('料夠：預設上次的圖樣（鐵鎚）並放好料，停在第 3 步', (await step()) === '2' && f2.pick === 'p_hammer' && f2.total === 3 && !(await page.evaluate(() => document.querySelector('.bn-slot.miss'))), f2);
  // 淬火、工法預設上次（換成油、粗鍛，再開還是它們）
  await ev("K.addItem({ k: 'veg_oil', n: 2 }); CR.setLead('duan', 'veg_oil'); CR.setMethod('duan', 'cu'); S.overlay = null; K.emit(); G.openCraft('duan');");
  const f3 = await ev("const F = CR.info('duan'); return F.lead + ',' + F.method;");
  check('淬火、工法預設上次選的', f3 === 'veg_oil,cu', f3);
  await ev("S.overlay = null; K.emit();");

  // ================= 5. 斜視角：距離規則與畫面外指標 =================
  await page.goto(root + '&walk=1'); await page.waitForFunction(() => window.SHL && window.SHL.state && window.SHL_BUBS);
  await ev("at('huiyao', 9, 18); BU._t.auto(false); BU._t.clear();");
  await page.waitForSelector('[data-testid=isostage]', { timeout: 15000 });
  // 老礦工在街上（設定的站位）：主角站在離他 3、8、12 格的地方
  const far = async (dd) => page.evaluate((dd) => { const T = window.SHL_ISO._t, f = document.querySelector('.fig[data-v=np_miner]'), q = f._iso; let best = null;
    for (let c = 2; c < 60; c += 0.5) for (let r = 2; r < 60; r += 0.5) { if (!T.free(T.AREA.huiyao, c, r)) continue; const d = Math.hypot(c - q.c, r - q.r); if (Math.abs(d - dd) < 0.3 && (!best || Math.abs(d - dd) < best[2])) best = [c, r, Math.abs(d - dd)]; }
    T.place(best[0], best[1]); window.SHL_BUBS._t.clear(); window.SHL_BUBS._t.say('idle', f, window.SHL_BUBS.IDLE[0]); return window.SHL_ISO.dist(f); }, dd);
  const near = async () => { await page.waitForTimeout(80); return page.evaluate(() => { const b = document.querySelector('.sbub'); return b ? { far: b.classList.contains('far'), t: b.textContent, w: b.offsetWidth, h: b.offsetHeight } : null; }); };
  const d3 = await far(3), n3 = await near(), d8 = await far(8), n8 = await near(), d12 = await far(12), n12 = await near();
  check('≤ 6 格：全文', d3 <= 6 && n3 && !n3.far && n3.t === '今天窯口的煙又往東飄', [d3, n3]);
  check('7–10 格：只出「…」小泡 24×24', d8 > 6 && d8 <= 10 && n8 && n8.far && n8.t === '…' && n8.w === 24 && n8.h === 24, [d8, n8]);
  check('> 10 格：不畫', d12 > 10 && n12 === null, [d12, n12]);
  await ev('BU._t.clear();');
  // 畫面外 ！？：給老礦工一件可接的事（頭上「！」），主角走到鎮的另一頭 → 安全區邊出 40×40 指標，hover「名字・n 步」
  await ev("const q = S.quests.find((x) => x.status === 'hidden'); q.__g = q.giver; q.giver = 'np_miner'; K.emit();");
  await page.waitForTimeout(80);
  check('（對照）他在畫面裡時頭上「！」、沒有指標', await page.evaluate(() => { const m = document.querySelector('.fig[data-v=np_miner] .hm'); return !!m && m.getAttribute('data-mark') === '！'; }) && !(await page.evaluate(() => document.querySelector('.sptr'))));
  const off = await page.evaluate(() => { const T = window.SHL_ISO._t, f = document.querySelector('.fig[data-v=np_miner]'), q = f._iso; let best = null;
    for (let c = 2; c < 70; c += 1) for (let r = 2; r < 70; r += 1) { if (!T.free(T.AREA.huiyao, c, r)) continue; const d = Math.hypot(c - q.c, r - q.r); if (!best || d > best[2]) best = [c, r, d]; }
    T.place(best[0], best[1]); return Math.round(window.SHL_ISO.dist(f)); });
  await page.waitForTimeout(100);
  const ptr = await page.evaluate(() => { const p = document.querySelector('[data-testid=offptr-np_miner]'), h = document.querySelector('.plan[data-testid=town]'); if (!p) return null; const a = p.getBoundingClientRect(), b = h.getBoundingClientRect(); return { w: Math.round(a.width), h: Math.round(a.height), x: Math.round(a.left - b.left), y: Math.round(a.top - b.top), mark: p.querySelector('b').textContent, n: document.querySelectorAll('.sptr').length }; });
  check('畫面外的「！」：安全區邊 40×40 指標（≤ 3 個）', ptr && ptr.w === 40 && ptr.h === 40 && ptr.mark === '！' && ptr.n <= 3 && ptr.x >= 44 - 1 && ptr.y >= 44 - 1 && ptr.x + 40 <= 796 - 44 + 1 && ptr.y + 40 <= 520 - 44 + 1, [off, ptr]);
  if (ptr) await page.hover('[data-testid=offptr-np_miner]');
  const tip = await page.evaluate(() => { const t = document.querySelector('[data-testid=offptr-np_miner] .sptr-tip'); return t && getComputedStyle(t).display !== 'none' ? t.textContent : null; });
  check('指標 hover「{name}・{n} 步」', !!tip && /^\S+・\d+ 步$/.test(tip) && tip.endsWith(off + ' 步'), tip);
  await shot('uid-offscreen-ptr');
  await ev("const q = S.quests.find((x) => x.__g !== undefined); q.giver = q.__g; delete q.__g; K.emit();");

  check('沒有頁面錯誤', errs.length === 0, errs.slice(0, 3).join(' | '));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('結果：' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
