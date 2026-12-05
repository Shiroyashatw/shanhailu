/* UI-D 驗收（d5）：行囊固定 25 格、bagCap()=25、包囊只加負重上限、舊存檔補到 25 格不掉東西、表頭「行囊 n/25」＋「重量 現值/上限」＋條、
 * 超重 hover「背不動了，超重 {n}」且只變慢、滿格「行囊滿，缺 {n} 格」、地圖底列腳程「檔名 ×倍率」四檔（切點 1.00／0.67／0.50）。
 * 用法：node tests/e2e-uid-pack.js [--shots]（截圖 1280×720 存 docs/evidence/ui-d/）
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
const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k; let S = G.state;';
let page = null;
const ev = (body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve(), root = 'http://127.0.0.1:' + srv.address().port + '/index.html', base = root + '?seed=1205&origin=drifter&fx=0';
  const browser = await chromium.launch(), errs = [];
  page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  const shot = async (name) => { if (!WANT) return; fs.mkdirSync(SHOTS, { recursive: true }); const f = path.join(SHOTS, name + '.png'); await page.screenshot({ path: f }); console.log('SHOT  ' + path.relative(ROOT, f)); };
  await page.goto(base + '&fresh=1'); await page.waitForFunction(() => window.SHL && window.SHL.state);

  // 1. 25 格、bagCap()=25、沒有鎖住的格子；表頭
  check('bagCap() 回 25', (await ev('return G.bagCap();')) === 25);
  check('行囊 25 格、沒有鎖住的格子', (await ev('return S.pack.length;')) === 25 && (await page.evaluate(() => document.querySelectorAll('[data-testid=pack] .cell').length === 25 && document.querySelectorAll('[data-testid=pack] .cell.locked').length === 0)));
  const head = await page.evaluate(() => [document.querySelector('[data-testid=pack-head]').textContent, document.querySelector('[data-testid=weight]').textContent]);
  check('表頭「行囊 n/25」＋「重量 現值/上限」＋條', /^行囊 \d+\/25$/.test(head[0].trim()) && /^重量 \d+\/\d+$/.test(head[1].trim()) && await page.evaluate(() => !!document.querySelector('[data-testid=weight] .wtbar')), head);
  check('負重三檔名不在畫面上', await page.evaluate(() => !/輕裝|常態|重負|超載/.test(document.body.innerText)));

  // 2. 包囊只加負重上限（+6／+12／+18／+28），不加格子；hover＝物名＋「行囊負重上限 +{n}」
  const caps = await ev("const out = []; ['bag_cloth', 'bag_travel', 'bag_trade', 'bag_fine'].forEach((b) => { S.equip.bag = null; const c0 = G.carryCap(); S.equip.bag = K.newEq(b).eq; out.push([G.carryCap() - c0, S.pack.length, G.bagCap()]); }); K.emit(); return out;");
  check('四件包囊只加負重上限 +6／+12／+18／+28，格子不變', JSON.stringify(caps) === JSON.stringify([[6, 25, 25], [12, 25, 25], [18, 25, 25], [28, 25, 25]]), caps);
  await page.hover('[data-testid=slot-bag]'); await page.waitForTimeout(150);
  const tip = await page.evaluate(() => { const t = document.getElementById('tip'); return t ? t.innerText : ''; });
  // hover 延遲：滑鼠進格子（mouseover）到提示框有字、看得見，量兩者的時間差
  await page.mouse.move(5, 5); await page.waitForTimeout(150);
  await page.evaluate(() => { window.__hv = window.__tv = 0; document.addEventListener('mouseover', (e) => { if (!window.__hv && e.target.closest && e.target.closest('[data-testid=slot-bag]')) window.__hv = performance.now(); }, true);
    const t = document.getElementById('tip'); new MutationObserver(() => { if (window.__hv && !window.__tv && t.innerText && getComputedStyle(t).display !== 'none') window.__tv = performance.now(); }).observe(t, { attributes: true, childList: true, subtree: true }); });
  await page.hover('[data-testid=slot-bag]'); await page.waitForTimeout(200);
  const tipMs = await page.evaluate(() => (window.__hv && window.__tv ? Math.round(window.__tv - window.__hv) : -1));
  // UI-D v1.1（U24、SPEC §3）：hover＝物名＋類別名「背囊」＋「行囊負重上限 +{n}」，不寫格數
  check('包囊 hover：物名＋類別名「背囊」＋「行囊負重上限 +28」，不寫格數', /精工大囊/.test(tip) && /背囊/.test(tip) && /行囊負重上限 \+28/.test(tip) && !/格/.test(tip) && !/背包/.test(tip), tip.replace(/\n/g, ' / '));
  check('包囊 hover 在 100 ms 內出現', tipMs >= 0 && tipMs <= 100, tipMs);
  await shot('uid-pack-hover');

  // 3. 超重：hover「背不動了，超重 {n}」；能撿能買，只變慢
  const ow = await ev("S.equip.bag = null; const cap = G.carryCap(); S.pack[0] = { k: 'ore_xs', n: 3 }; S.pack[1] = { k: 'ore_xs', n: 3 }; S.pack[2] = { k: 'ore_xs', n: 3 }; S.pack[3] = { k: 'ore_xs', n: 3 }; S.pack[4] = { k: 'ore_xs', n: 3 }; S.pack[5] = { k: 'ore_xs', n: 3 }; K.emit(); return { cap, wt: G.totalWt() };");
  const owEl = await page.evaluate(() => { const e = document.querySelector('[data-testid=weight]'); return { over: e.classList.contains('over'), title: e.title }; });
  check('超重：重量變粗紅、hover「背不動了，超重 {n}」', owEl.over && owEl.title === '背不動了，超重 ' + Math.round(ow.wt - ow.cap), Object.assign(ow, owEl));
  await shot('uid-pack-overweight');
  const mv = await ev("K.enterNode('huiyao'); K.emit(); const t0 = S.t; const to = D.NODES.huiyao.links ? Object.keys(D.NODES.huiyao.links)[0] : null; return { t0, pace: G.paceMult() };");
  check('超重只變慢（腳程倍率 < 1），不擋', mv.pace < 1 && mv.pace > 0, mv);
  // 4. 滿格：「行囊滿，缺 {n} 格」
  const full = await ev("S.pack = S.pack.map((x, i) => ({ k: 'bread', n: D.ITEMS.bread.stack })); return K.fullMsg({ k: 'salt', n: 1 }) + '｜' + K.fullMsg({ k: 'salt', n: D.ITEMS.salt.stack * 2 + 1 });");
  check('滿格提示「行囊滿，缺 {n} 格」', full === '行囊滿，缺 1 格｜行囊滿，缺 3 格', full);

  // 5. 地圖底列「{腳程} ×{倍率}」四檔，切點 1.00／0.67／0.50
  const pace = await ev("return [1.2, 1.0, 0.99, 0.67, 0.66, 0.5, 0.49].map((m) => G.paceName(m));");
  check('腳程四檔：輕快／平常／沉重／蹣跚（切點 1.00／0.67／0.50）', JSON.stringify(pace) === JSON.stringify(['輕快', '輕快', '平常', '平常', '沉重', '沉重', '蹣跚']), pace);
  await ev("S.pack = S.pack.map(() => null); S.equip.bag = null; K.toMap ? K.toMap() : G.toMap(); K.emit();");
  const row = await page.evaluate(() => { const e = document.querySelector('[data-testid=speed]'); if (!e) return null; const r = e.getBoundingClientRect(); return { t: e.textContent, w: Math.round(r.width) }; });
  check('地圖底列「檔名 ×倍率」、槽寬 160px', !!row && /^(輕快|平常|沉重|蹣跚) ×\d\.\d\d$/.test(row.t) && row.w === 160, row);
  await shot('uid-map-pace');

  // 6. 舊存檔（14 格）讀進來：補到 25 格、東西不掉
  const kept = await ev("S.scene = 'town'; K.enterNode('huiyao'); S.pack = S.pack.map(() => null); S.pack[0] = { k: 'bread', n: 3 }; S.pack[13] = { k: 'salt', n: 2 }; K.commit(); const w = JSON.parse(localStorage.getItem('shanhailu.save')); w.state.pack = w.state.pack.slice(0, 14); localStorage.setItem('shanhailu.save', JSON.stringify(w)); return w.state.pack.length;");
  await page.goto(root + '?origin=drifter&fx=0'); await page.waitForFunction(() => window.SHL && window.SHL.state);
  const after = await ev("return { n: S.pack.length, a: S.pack[0] && S.pack[0].k + S.pack[0].n, b: S.pack[13] && S.pack[13].k + S.pack[13].n, rest: S.pack.slice(14).every((x) => x === null) };");
  check('舊存檔 14 格讀進來補到 25 格，東西不掉', kept === 14 && after.n === 25 && after.a === 'bread3' && after.b === 'salt2' && after.rest, after);

  // 7. 畫面上沒有「背包」
  check('畫面上沒有「背包」', await page.evaluate(() => !document.body.innerText.includes('背包')));
  check('沒有頁面錯誤', errs.length === 0, errs.slice(0, 3).join(' | '));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('結果：' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
