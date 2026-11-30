/* 《山海錄》DEV-ATB-2 戰鬥出手順序列・畫面 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devatb2.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devatb2-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-ATB.md「重啟對照」R.3（出手順序列）、R.5 分包表 DEV-ATB-2、Q-R1 甲（8 次出手、同一單位可重複）、
 *       Q-R3 甲（同時在場敵人 ≤4）、Q-ATB-12 甲（Shift＋數字直選目標）、§8.0.3 第 4、5 點（後搖剩幾息、狀態牌細條）、§8.5（確定／預估、預演）。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devatb2-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function shot(page, name) {
  if (!WANT_SHOTS) return;
  await page.waitForTimeout(150);
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}
// 版面稽核：文字不出欄、彼此不重疊、無橫向捲動（照 tests/e2e-devdyn.js）
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const out = { scrollW: document.documentElement.scrollWidth, overlaps: [], escapes: [] };
    const texts = [];
    const walker = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT); let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement; const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('svg') || el.closest('#tip, #shoptip, .wtip, .hintbox')) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const col = el.closest('.col'); const C = col ? col.getBoundingClientRect() : null;
      let clip = null; for (let a = el.parentElement; a && a !== col; a = a.parentElement) { const s2 = getComputedStyle(a); if (/(auto|scroll|hidden)/.test(s2.overflowY + s2.overflowX)) { const r = a.getBoundingClientRect(); clip = clip ? { top: Math.max(clip.top, r.top), bottom: Math.min(clip.bottom, r.bottom), left: Math.max(clip.left, r.left), right: Math.min(clip.right, r.right) } : { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; } }
      Array.from(rg.getClientRects()).filter((x) => x.width > 0.5 && x.height > 0.5).filter((x) => !clip || (x.top >= clip.top - 1 && x.bottom <= clip.bottom + 1 && x.left >= clip.left - 1 && x.right <= clip.right + 1)).forEach((x) => {
        if (C && (x.left < C.left - 0.5 || x.right > C.right + 0.5 || x.top < C.top - 0.5 || x.bottom > C.bottom + 0.5)) out.escapes.push(n.nodeValue.trim().slice(0, 16));
        texts.push({ el, t: n.nodeValue.trim().slice(0, 12), x });
      });
    }
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j]; if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const ix = Math.min(a.x.right, b.x.right) - Math.max(a.x.left, b.x.left), iy = Math.min(a.x.bottom, b.x.bottom) - Math.max(a.x.top, b.x.top);
      if (ix > 2 && iy > 2) out.overlaps.push(a.t + ' × ' + b.t);
    }
    // 順序列的格：彼此不重疊、都在中欄內、不壓到敵人名字
    const cells = Array.from(document.querySelectorAll('[data-testid=order] .o, [data-testid=order] .oell')).map((e) => e.getBoundingClientRect());
    const C = document.getElementById('col-center').getBoundingClientRect();
    cells.forEach((a, i) => { if (a.left < C.left || a.right > C.right) out.escapes.push('order-cell-' + i); cells.slice(i + 1).forEach((b) => { if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5) out.overlaps.push('order cells ' + i); }); });
    const bottom = Math.max(...cells.map((a) => a.bottom)); document.querySelectorAll('.enemy .ename').forEach((e) => { if (e.getBoundingClientRect().top < bottom - 0.5) out.overlaps.push('order × ename'); });
    return out;
  });
  check('版面：' + label + '：文字不出欄、彼此不重疊、順序列不壓名字、無橫向捲動', r.scrollW <= 1280 && !r.escapes.length && !r.overlaps.length, { esc: r.escapes.slice(0, 5), ov: r.overlaps.slice(0, 5) });
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, AT = window.SHL_ATB; let S = G.state;'
  + 'const reset = () => { S.combat = null; S.event = null; S.overlay = null; S.dead = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.cold = 0; S.loc = "qingwu"; S.scene = "wild"; };'
  + 'const fight = (ids, o) => { reset(); G._debug.startCombat(ids, { type: "wild", node: "qingwu" }, o); S.hp = G.maxHp(); return S.combat; };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
// 畫面上的順序列 vs combatOrder()：每格的單位（you／敵人 idx）、testid、樣式
const strip = (page) => page.evaluate(() => {
  const el = document.querySelector('[data-testid=order]');
  return { peek: el.classList.contains('peek'), lab: el.querySelector('.olab').textContent, ell: !!el.querySelector('.oell'),
    cells: Array.from(el.querySelectorAll('.o')).map((c) => ({ id: c.getAttribute('data-testid'), who: c.getAttribute('data-ono'), you: c.classList.contains('you'), est: c.classList.contains('est'), boss: c.classList.contains('boss'), no: (c.querySelector('.ono') || {}).textContent || '', mark: (c.querySelector('.oi') || {}).textContent || '' })) };
});
const want = (page, peek) => ev(page, `const o = G.combatOrder(${peek ? JSON.stringify(peek) : ''}); const yi = o.findIndex((x, k) => k > 0 && x.who === 'you');
  const pick = o.slice(0, 8).map((x, k) => ({ k, x })); if (yi > 7) pick.push({ k: yi, x: o[yi] });
  return { yi, cells: pick.map(({ k, x }) => ({ id: 'order-' + k, who: String(x.who), est: k > yi, no: x.who === 'you' ? '' : String(x.no), mark: !!x.intent })) };`);
const same = (s, w) => s.cells.length === w.cells.length && s.cells.every((c, i) => c.id === w.cells[i].id && c.who === w.cells[i].who && c.est === w.cells[i].est && c.no === w.cells[i].no && !!c.mark === w.cells[i].mark && c.you === (c.who === 'you'));

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
  // 設陷：照 route_hunt.js 的 combat.start 處理器（window._trap 開關；同 tests/e2e-devatb.js）
  await ev(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); G.Time.on('combat.start', (e) => { if (window._trap) e.enemies.forEach((en) => { en.stag = Math.max(en.stag || 0, 1); en.charged = false; }); }); return true;`);

  // ================= 1 對 1 =================
  await ev(page, `const c = fight(['wolf']); c.enemies[0].b = 20; K.commit(); return true;`);
  let s = await strip(page), w = await want(page);
  check('R.3 順序列 8 格＝combatOrder() 前 8 次出手（逐格的單位、編號、意圖記號、確定／預估），最左是你', s.cells.length === 8 && same(s, w) && s.cells[0].you && s.cells[0].id === 'order-0', { s: s.cells.map((c) => c.who + (c.est ? '~' : '')), w: w.cells.map((c) => c.who + (c.est ? '~' : '')) });
  const rep = {}; s.cells.forEach((c) => (rep[c.who] = (rep[c.who] || 0) + 1));
  check('Q-R1 甲：同一單位在 8 格裡出現好幾次（1 對 1 時你與灰髯狼各 ≥2 次）', rep.you >= 2 && rep['0'] >= 2, rep);
  check('§8.5：到你下一次出手為止是實框、之後是虛框（預估）', w.yi > 0 && s.cells.every((c, k) => c.est === k > w.yi), { yi: w.yi, est: s.cells.map((c) => c.est) });
  const mk = s.cells.filter((c) => c.mark).map((c) => c.id);
  check('§10.2／R.3：意圖記號只放在敵人最近一次出現的那一格', mk.length === 1 && mk[0] === s.cells.find((c) => c.who === '0').id, mk);
  const face = await page.evaluate(() => { const c = document.querySelector('[data-testid=order-0]'); const cs = getComputedStyle(c); return { ic: !!c.querySelector('.ic-pl_drifter'), bd: cs.borderTopColor, w: c.getBoundingClientRect().width / (document.getElementById('col-center').getBoundingClientRect().width / 796) }; });
  check('R.3 你的格：pl_<出身> 頭像＋金框；格寬 32', face.ic && face.bd === 'rgb(201, 162, 74)' && Math.abs(face.w - 32) < 0.6, face);
  const pos = await page.evaluate(() => { const C = document.getElementById('col-center').getBoundingClientRect(), k = C.width / 796; const a = document.querySelector('[data-testid=order-0]').getBoundingClientRect(), b = document.querySelector('[data-testid=order-7]').getBoundingClientRect(); return [Math.round((a.left - C.left) / k), Math.round((b.right - C.left) / k), Math.round((a.top - C.top) / k), Math.round((a.bottom - C.top) / k)]; });
  check('R.3 位置：舞台正上方中央，x 256–540、y 4–36', Math.abs(pos[0] - 256) <= 1 && Math.abs(pos[1] - 540) <= 1 && pos[2] >= 3 && pos[3] <= 39, pos);
  const pat = await page.evaluate(() => ({ p: !!document.querySelector('[data-testid=patb]'), e: document.querySelector('[data-testid=eatb-0] i').style.width }));
  check('§8.0.3 第 5 點：狀態牌細條（你在左下的狀態牌、敵人填 clamp(b,0,100)%）', pat.p && parseFloat(pat.e) === 20, pat);
  await audit(page, '1 對 1');
  await shot(page, 'devatb2-01-1v1.png');

  // 滑過一格：舞台上同一隻一起高亮、說明列寫出是誰；滑過敵人狀態牌：順序列裡同一隻的格一起高亮
  await page.hover('[data-testid=order-' + w.cells.find((c) => c.who === '0').id.slice(6) + ']');
  const hv = await page.evaluate(() => ({ hl: document.querySelector('[data-testid=enemy-0]').classList.contains('hl'), d: document.querySelector('[data-testid=adesc]').textContent }));
  check('滑過順序列的敵人格：舞台上那一隻高亮，說明列寫「名字（N 號）」與幾息後', hv.hl && /灰髯狼（1 號）/.test(hv.d) && /息後/.test(hv.d), hv);
  await page.hover('[data-testid=enemy-0] .body');
  const hv2 = await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid=order] .o')).map((c) => c.getAttribute('data-ono') + (c.classList.contains('hl') ? '*' : '')));
  check('滑過敵人狀態牌：順序列裡同一隻的每一格都高亮，其他格不亮', hv2.every((x) => (x[0] === '0') === x.endsWith('*')), hv2);

  // ================= 預演 =================
  await ev(page, `const c = fight(['wolf']); c.enemies[0].spd = 10; c.enemies[0].b = 40; K.commit(); return true;`); // 待機 W60：你在 6 刻再出手，跟狼同刻、你先
  await page.mouse.move(5, 5);
  const before = await ev(page, `return JSON.stringify(S.combat);`);
  const s0 = await strip(page);
  await page.hover('[data-testid=act-wait]');
  const sp = await strip(page), wp = await want(page, 'wait');
  const after = await ev(page, `return JSON.stringify(S.combat);`);
  check('預演：滑過「待機」，順序列換成 combatOrder("wait") 的推演，標「預演」', sp.peek && sp.lab === '預演' && same(sp, wp) && JSON.stringify(sp.cells) !== JSON.stringify(s0.cells), { s: sp.cells.map((c) => c.who), w: wp.cells.map((c) => c.who), was: s0.cells.map((c) => c.who) });
  check('預演不改實際狀態（S.combat 前後一樣）', before === after);
  await audit(page, '預演中');
  await shot(page, 'devatb2-03-preview.png');
  await page.hover('[data-testid=log]');
  const sb = await strip(page);
  check('移開恢復：順序列回到 combatOrder()，標「順序」', !sb.peek && sb.lab === '順序' && same(sb, await want(page)));
  await page.focus('[data-testid=act-wait]');
  const sk = await strip(page);
  check('鍵盤：Tab 聚焦到「待機」也會預演', sk.peek && same(sk, wp));
  await page.focus('[data-testid=act-retreat]');
  check('滑過「撤退」預演撤退失敗（W 120）', same(await strip(page), await want(page, 'retreat')));
  await page.mouse.move(5, 5);

  // ================= 1 對 4 =================
  await page.click('[data-testid=log]');
  await ev(page, `fight(Array(4).fill('bandit')); K.commit(); return true;`);
  s = await strip(page); w = await want(page);
  const nos = await page.evaluate(() => Array.from(document.querySelectorAll('.enemy .eno')).map((e) => e.textContent).join());
  check('Q-R3 甲：4 隻敵人時仍是 8 格、內容＝combatOrder()，格上編號與狀態牌編號 1–4 一致', s.cells.length === 8 && same(s, w) && nos === '1,2,3,4' && s.cells.filter((c) => !c.you).every((c) => c.no === String(+c.who + 1)), { s: s.cells.map((c) => c.who + ':' + c.no), nos });
  await audit(page, '1 對 4');
  await shot(page, 'devatb2-02-1v4.png');

  // Shift＋數字直選目標（Q-ATB-12 甲），不出手
  await page.keyboard.press('Shift+Digit3');
  const t3 = await ev(page, `return [S.combat.target, S.combat.round];`);
  await ev(page, `G._debug.killEnemy(S.combat.enemies[1]); K.commit(); return true;`);
  await page.keyboard.press('Shift+Digit2');
  const t2 = await ev(page, `return [S.combat.target, S.combat.round];`);
  await page.keyboard.press('Shift+Digit1');
  const t1 = await ev(page, `return S.combat.target;`);
  check('Shift＋數字直選目標：Shift+3 選 3 號、不耗這一手；死掉的 2 號選不到；Shift+1 換回 1 號', t3[0] === 2 && t3[1] === 1 && t2[0] === 2 && t1 === 0, { t3, t2, t1 });
  s = await strip(page);
  check('R.3 重算：死掉的單位從順序列拿掉', s.cells.length === 8 && !s.cells.some((c) => c.who === '1') && same(s, await want(page)), s.cells.map((c) => c.who));
  await page.keyboard.press('1'); await page.waitForTimeout(50);
  check('數字鍵 1（不按 Shift）照舊出手', (await ev(page, `return S.combat ? S.combat.round : 0;`)) === 2);

  // 你的下一次出手排在 8 格之外：第 8 格後面接「…」與你那一格
  await ev(page, `const c = fight(Array(4).fill('bandit')); c.enemies.forEach((e) => { e.spd = 22; e.b = 99; }); K.commit(); return true;`);
  s = await strip(page); w = await want(page);
  check('R.3：你的下一手在 8 格之外時，後面接「…」與你那一格', w.yi > 7 && s.ell && s.cells.length === 9 && same(s, w) && s.cells[8].you && s.cells[8].id === 'order-' + w.yi, { yi: w.yi, cells: s.cells.map((c) => c.id) });
  await audit(page, '1 對 4・你的下一手在 8 格外');
  await shot(page, 'devatb2-04-overflow.png');

  // ================= 失衡與追獵開場 =================
  const scr = async () => page.evaluate(() => ({ lag: (document.querySelector('[data-testid=lag-0]') || {}).textContent || '', bar: document.querySelector('[data-testid=eatb-0] i').style.width, stag: !!document.querySelector('[data-testid=enemy-0] .est [title=失衡]'), intent: document.querySelector('[data-testid=intent-0]').textContent }));
  const chk = async (label, o, trap, b) => {
    await page.evaluate((t) => (window._trap = t), trap);
    const r = await ev(page, `const c = fight(['wolf'], ${JSON.stringify(o)}); K.commit(); const e = c.enemies[0], n = -e.b / (10 * AT.vOf(e.spd)); return { b: e.b, want: '搖' + String(n < 1 ? Math.ceil(n * 10 - 1e-9) / 10 : Math.ceil(n * 2 - 1e-9) / 2) };`);
    await page.evaluate(() => (window._trap = false));
    const d = await scr(); const st = await strip(page);
    check(label, r.b === b && d.lag === r.want && parseFloat(d.bar) === 0 && st.cells.length === 8 && same(st, await want(page)) && (!trap || d.stag), Object.assign({ b: r.b, want: r.want }, d));
    return d;
  };
  await chk('追獵開場（b −100）：狀態牌細條空、顯示「搖」與剩幾息（§8.0.3 第 4 點進位）、順序列照推演', { stun: 1 }, false, -100);
  await chk('設陷開場（失衡 b −50）：細條空、「搖」剩幾息、失衡記號', {}, true, -50);
  await chk('設陷＋追獵（Q-R2 甲，b −150）：細條空、「搖」剩幾息、失衡記號', { stun: 1 }, true, -150);
  await audit(page, '設陷＋追獵開場');
  await shot(page, 'devatb2-05-trap-stun.png');
  const hand = await ev(page, `const c = fight(['wolf'], { stun: 1 }); c.enemies[0].spd = 6; K.commit(); const a = document.querySelector('[data-testid=lag-0]').textContent; c.enemies[0].b = -30; c.enemies[0].spd = 10; K.commit(); return [a, document.querySelector('[data-testid=lag-0]').textContent];`);
  check('§8.0.3 手算：伏擊 b −100、v 8 → 1.25 進位顯示 1.5 息；b −30、v 10 → 0.3 息', hand[0] === '搖1.5' && hand[1] === '搖0.3', hand);

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
