/* 《山海錄》DEV-ATB-2 戰鬥出手順序列・畫面 — 驗收（Node + Playwright，headless Chromium）
 * DEV-ATB-UI（2026-11-30）：8 格順序列換成行動軌道＋「接下來」＋每個單位的行動條（SPEC-ATB R.3.1），原本的斷言改驗新畫面上的同一件事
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
const SHOTS_UI = path.join(ROOT, 'docs/evidence/shots-devatbui-1130'); // DEV-ATB-UI：軌道與行動條的三張（deviceScaleFactor 2）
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
    // DEV-ATB-UI 軌道：頭像都在中欄內；兩兩重疊不超過一半（疊放時要看得見）；編號小章彼此不重疊；軌道與「接下來」不壓敵人名字
    const C = document.getElementById('col-center').getBoundingClientRect();
    const av = Array.from(document.querySelectorAll('[data-testid=track] .tav:not(.ghost)')).map((e) => e.getBoundingClientRect());
    const ov = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    av.forEach((a, i) => { if (a.left < C.left || a.right > C.right) out.escapes.push('track-av-' + i); av.slice(i + 1).forEach((b) => { if (ov(a, b) > 0.5 * a.width * a.height) out.overlaps.push('track avatars ' + i); }); });
    const nos = Array.from(document.querySelectorAll('[data-testid=track] .tav .ono')).map((e) => e.getBoundingClientRect());
    nos.forEach((a, i) => nos.slice(i + 1).forEach((b) => { if (ov(a, b) > 0.5) out.overlaps.push('track badges ' + i); }));
    const bottom = document.querySelector('[data-testid=next]').getBoundingClientRect().bottom; document.querySelectorAll('.enemy .ename').forEach((e) => { if (e.getBoundingClientRect().top < bottom - 0.5) out.overlaps.push('track × ename'); });
    return out;
  });
  check('版面：' + label + '：文字不出欄、彼此不重疊、軌道頭像疊放時露出一半以上、不壓名字、無橫向捲動', r.scrollW <= 1280 && !r.escapes.length && !r.overlaps.length, { esc: r.escapes.slice(0, 5), ov: r.overlaps.slice(0, 5) });
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, AT = window.SHL_ATB; let S = G.state;'
  + 'const reset = () => { S.combat = null; S.event = null; S.overlay = null; S.dead = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.cold = 0; S.loc = "qingwu"; S.scene = "wild"; };'
  + 'const fight = (ids, o) => { reset(); G._debug.startCombat(ids, { type: "wild", node: "qingwu" }, o); S.hp = G.maxHp(); return S.combat; };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
// DEV-ATB-UI 畫面上的軌道與「接下來」vs 規則：頭像位置＝自己的條 b（夾到 −50…100，換成軌道上的 x：b −50＝36、100＝428，頭像中心），每個活著的單位恰好一個
const track = (page) => page.evaluate(() => {
  const el = document.querySelector('[data-testid=track]'), T = el.querySelector('.trail').getBoundingClientRect(), k = T.width / 440;
  const one = (c) => ({ id: c.getAttribute('data-testid'), who: c.getAttribute('data-ono'), b: +c.getAttribute('data-b'), x: Math.round(((c.getBoundingClientRect().left - T.left) / k + 11) * 10) / 10, top: Math.round((c.getBoundingClientRect().top - T.top) / k),
    you: c.classList.contains('you'), boss: c.classList.contains('boss'), lag: c.classList.contains('lag'), now: c.classList.contains('now'), far: !!c.querySelector('.ofar'), no: (c.querySelector('.ono') || {}).textContent || '', mark: (c.querySelector('.oi') || {}).textContent || '' });
  const g = el.querySelector('.tav.ghost');
  return { peek: el.classList.contains('peek'), lab: el.querySelector('.tlab').textContent, ell: !!el.querySelector('.nell'),
    av: Array.from(el.querySelectorAll('.tav:not(.ghost)')).map(one), ghost: g ? one(g) : null,
    next: Array.from(el.querySelectorAll('.nx')).map((c) => ({ id: c.getAttribute('data-testid'), who: c.getAttribute('data-ono'), no: (c.querySelector('.nb') || {}).textContent || '', mark: !!c.querySelector('.oi') })) };
});
const want = (page, peek) => ev(page, `const o = G.combatOrder(${peek ? JSON.stringify(peek) : ''}); const yi = o.findIndex((x, k) => k > 0 && x.who === 'you');
  const ks = []; for (let k = 1; k <= yi; k++) ks.push(k); const pick = ks.length > 7 ? ks.slice(0, 6).concat([yi]) : ks;
  const c = S.combat, X = (b) => Math.round((36 + (Math.min(100, Math.max(-50, b)) + 50) / 150 * 392) * 10) / 10;
  const units = [{ who: 'you', b: c.atb.you.b }].concat(c.enemies.filter((e) => e.hp > 0).map((e) => ({ who: String(e.idx), b: e.b }))).map((u) => Object.assign(u, { x: X(u.b) }));
  return { yi, units, ghost: ${peek ? 'X(G.handB(' + JSON.stringify(peek) + '))' : 'null'}, ghostB: ${peek ? 'G.handB(' + JSON.stringify(peek) + ')' : 'null'},
    next: pick.map((k) => ({ id: 'next-' + k, who: String(o[k].who), no: o[k].who === 'you' ? '' : String(o[k].no), mark: !!o[k].intent })) };`);
// 軌道上的頭像＝活著的單位各一個、條值一樣；在上道的頭像位置剛好是 b 換算的 x（擠在一起被往後錯開的最多差兩格）；「接下來」逐項一樣；預演的影子落在出手後的條
const sameAv = (s, w) => s.av.length === w.units.length && w.units.every((u) => { const a = s.av.find((x) => x.who === u.who); return a && a.b === u.b && Math.abs(a.x - u.x) <= 24.6 && (a.top !== 0 || Math.abs(a.x - u.x) < 0.6 || s.av.some((y) => y !== a && Math.abs(y.x - a.x - 12) < 0.6)); });
const sameNext = (s, w) => s.next.length === w.next.length && s.next.every((c, i) => c.id === w.next[i].id && c.who === w.next[i].who && c.no === w.next[i].no && c.mark === w.next[i].mark);
const same = (s, w) => sameAv(s, w) && sameNext(s, w) && (w.ghost === null ? !s.ghost : !!s.ghost && s.ghost.b === w.ghostB);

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
  // DEV-ATB-UI：原本驗 8 格順序列的幾條，改驗軌道（位置＝條）＋「接下來」（誰先出手），驗的事情一樣：誰先出手、確定到哪、意圖記號、你／首領的樣子、位置
  await ev(page, `const c = fight(['wolf']); c.enemies[0].b = 20; K.commit(); return true;`);
  let s = await track(page), w = await want(page);
  check('R.3.1 軌道：每個活著的單位恰好一個頭像，位置＝自己的條 b 換算（b −50＝左端、100＝右端出手點）；輪到你＝你在出手點', same(s, w) && s.av.length === 2 && s.av.filter((a) => a.who === 'you').length === 1 && s.av.find((a) => a.who === 'you').now && s.av.find((a) => a.who === 'you').x === 428, { s: s.av.map((a) => a.who + '@' + a.b + ':' + a.x), w: w.units.map((u) => u.who + '@' + u.b + ':' + u.x) });
  check('R.3.1「接下來」＝combatOrder() 第 2 項起到你的下一次出手（逐項的單位、編號、意圖記號），最後一項是你', w.yi > 1 && sameNext(s, w) && s.next[s.next.length - 1].who === 'you' && s.lab === '接下來', { s: s.next.map((c) => c.who), w: w.next.map((c) => c.who) });
  check('§8.5：「接下來」只列確定的部分（到你下一次出手為止），之後的預估不列', s.next.length === w.yi && s.next.every((c, k) => c.id === 'next-' + (k + 1)), { yi: w.yi, ids: s.next.map((c) => c.id) });
  const mk = s.next.filter((c) => c.mark).map((c) => c.id);
  check('§10.2：「接下來」的意圖記號只放在敵人第一次出現的那一項；軌道上的頭像帶它目前的意圖記號', mk.length === 1 && mk[0] === s.next.find((c) => c.who === '0').id && !!s.av.find((a) => a.who === '0').mark, { mk, av: s.av.map((a) => a.mark) });
  const face = await page.evaluate(() => { const c = document.querySelector('[data-testid=trk-you]'); const cs = getComputedStyle(c); return { ic: !!c.querySelector('.ic-pl_drifter'), bd: cs.borderTopColor, bw: cs.borderTopWidth, w: c.getBoundingClientRect().width / (document.getElementById('col-center').getBoundingClientRect().width / 796) }; });
  check('R.3.1 你的頭像：pl_<出身> 頭像＋2px 金框；頭像 22', face.ic && face.bd === 'rgb(201, 162, 74)' && face.bw === '2px' && Math.abs(face.w - 22) < 0.6, face);
  const pos = await page.evaluate(() => { const C = document.getElementById('col-center').getBoundingClientRect(), k = C.width / 796; const a = document.querySelector('[data-testid=track] .trail').getBoundingClientRect(), g = document.querySelector('[data-testid=track] .tgo').getBoundingClientRect(); return [Math.round((a.left - C.left) / k), Math.round((a.right - C.left) / k), Math.round((a.top - C.top) / k), Math.round((a.bottom - C.top) / k), Math.round((g.left + g.width / 2 - C.left) / k)]; });
  check('R.3.1 位置：舞台正上方，軌道 x 256–696、y 2–46（舞台框線 1px 誤差內），出手點在軌道右端（軌道上 x 428）', Math.abs(pos[0] - 256) <= 1.5 && Math.abs(pos[1] - pos[0] - 440) <= 1 && pos[2] >= 1 && pos[3] <= 48 && Math.abs(pos[4] - pos[0] - 428) <= 1, pos);
  const pat = await page.evaluate(() => ({ p: document.querySelector('[data-testid=patb]').className, pw: document.querySelector('[data-testid=patb] i').style.width, e: document.querySelector('[data-testid=eatb-0] i').style.width, ec: document.querySelector('[data-testid=eatb-0]').className }));
  check('R.3.1 單位的行動條：你在左下狀態牌（輪到你＝滿、亮），敵人在血條下填 clamp(b,0,100)%', /full/.test(pat.p) && parseFloat(pat.pw) === 100 && parseFloat(pat.e) === 20 && !/lag|full/.test(pat.ec), pat);
  await audit(page, '1 對 1');
  await shot(page, 'devatb2-01-1v1.png');

  // 滑過軌道上的頭像：舞台上同一隻一起高亮、說明列寫出是誰；滑過敵人狀態牌：軌道與「接下來」裡同一隻一起高亮
  await page.hover('[data-testid=trk-0]');
  const hv = await page.evaluate(() => ({ hl: document.querySelector('[data-testid=enemy-0]').classList.contains('hl'), d: document.querySelector('[data-testid=adesc]').textContent }));
  check('滑過軌道上的敵人頭像：舞台上那一隻高亮，說明列寫「名字（N 號）」、條值與幾息後出手', hv.hl && /灰髯狼（1 號）/.test(hv.d) && /行動條 20／100/.test(hv.d) && /息後出手/.test(hv.d), hv);
  await page.hover('[data-testid=enemy-0] .body');
  const hv2 = await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid=track] [data-ono]')).map((c) => c.getAttribute('data-ono') + (c.classList.contains('hl') ? '*' : '')));
  check('滑過敵人狀態牌：軌道上的頭像與「接下來」裡同一隻都高亮，其他不亮', hv2.filter((x) => x.endsWith('*')).length >= 2 && hv2.every((x) => (x[0] === '0') === x.endsWith('*')), hv2);

  // ================= 預演 =================
  await ev(page, `const c = fight(['wolf']); c.enemies[0].spd = 10; c.enemies[0].b = 40; K.commit(); return true;`); // 待機 W60：你在 6 刻再出手，跟狼同刻、你先
  await page.mouse.move(5, 5);
  const before = await ev(page, `return JSON.stringify(S.combat);`);
  const s0 = await track(page);
  await page.hover('[data-testid=act-wait]');
  const sp = await track(page), wp = await want(page, 'wait');
  const after = await ev(page, `return JSON.stringify(S.combat);`);
  check('預演：滑過「待機」，軌道上多一個你的影子落在出手後的位置（b 40），「接下來」換成 combatOrder("wait") 的推演，標「預演」', sp.peek && sp.lab === '預演' && same(sp, wp) && sp.ghost.b === 40 && Math.abs(sp.ghost.x - wp.ghost) < 0.6 && JSON.stringify(sp.next) !== JSON.stringify(s0.next), { s: sp.next.map((c) => c.who), w: wp.next.map((c) => c.who), was: s0.next.map((c) => c.who), g: sp.ghost });
  check('預演：「待機」之後你比狼先（接下來只有你）；普攻時狼會先出手', sp.next.length === 1 && sp.next[0].who === 'you' && s0.next[0].who === '0', { peek: sp.next.map((c) => c.who), was: s0.next.map((c) => c.who) });
  check('預演不改實際狀態（S.combat 前後一樣）', before === after);
  await audit(page, '預演中');
  await shot(page, 'devatb2-03-preview.png');
  await page.hover('[data-testid=log]');
  const sb = await track(page);
  check('移開恢復：沒有影子，「接下來」回到 combatOrder()，標「接下來」', !sb.peek && sb.lab === '接下來' && !sb.ghost && same(sb, await want(page)));
  await page.focus('[data-testid=act-wait]');
  const sk = await track(page);
  check('鍵盤：Tab 聚焦到「待機」也會預演（影子與「接下來」）', sk.peek && same(sk, wp));
  await page.focus('[data-testid=act-retreat]');
  const sr = await track(page);
  check('滑過「撤退」預演撤退失敗（W 120）：影子落在收招區（b −20）', same(sr, await want(page, 'retreat')) && sr.ghost.b === -20, sr.ghost);
  await page.mouse.move(5, 5);

  // ================= 1 對 4 =================
  await page.click('[data-testid=log]');
  await ev(page, `fight(Array(4).fill('bandit')); K.commit(); return true;`);
  s = await track(page); w = await want(page);
  const nos = await page.evaluate(() => Array.from(document.querySelectorAll('.enemy .eno')).map((e) => e.textContent).join());
  check('Q-R3 甲：4 隻敵人時軌道上 5 個頭像、內容＝規則，頭像編號與狀態牌編號 1–4 一致', s.av.length === 5 && same(s, w) && nos === '1,2,3,4' && s.av.filter((c) => !c.you).every((c) => c.no === String(+c.who + 1)), { s: s.av.map((c) => c.who + ':' + c.no + '@' + c.x), nos });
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
  s = await track(page);
  check('重算：死掉的單位從軌道與「接下來」拿掉', s.av.length === 4 && !s.av.some((c) => c.who === '1') && !s.next.some((c) => c.who === '1') && same(s, await want(page)), s.av.map((c) => c.who));
  await page.keyboard.press('1'); await page.waitForTimeout(50);
  check('數字鍵 1（不按 Shift）照舊出手', (await ev(page, `return S.combat ? S.combat.round : 0;`)) === 2);

  // 你的下一次出手前有很多手：「接下來」列前 6 項、「…」、你
  await ev(page, `const c = fight(Array(4).fill('bandit')); c.enemies.forEach((e) => { e.spd = 22; e.b = 99; }); K.commit(); return true;`);
  s = await track(page); w = await want(page);
  check('R.3.1：你的下一手之前超過 7 手時，「接下來」列前 6 項，接「…」與你', w.yi > 7 && s.ell && s.next.length === 7 && same(s, w) && s.next[6].who === 'you' && s.next[6].id === 'next-' + w.yi, { yi: w.yi, next: s.next.map((c) => c.id) });
  await audit(page, '1 對 4・你的下一手前有很多手');
  await shot(page, 'devatb2-04-overflow.png');

  // ================= 失衡與追獵開場 =================
  const scr = async () => page.evaluate(() => ({ lag: (document.querySelector('[data-testid=lag-0]') || {}).textContent || '', bar: document.querySelector('[data-testid=eatb-0] i').style.width, barLag: document.querySelector('[data-testid=eatb-0]').classList.contains('lag'), stag: !!document.querySelector('[data-testid=enemy-0] .est [title=失衡]'), intent: document.querySelector('[data-testid=intent-0]').textContent }));
  const chk = async (label, o, trap, b) => {
    await page.evaluate((t) => (window._trap = t), trap);
    const r = await ev(page, `const c = fight(['wolf'], ${JSON.stringify(o)}); K.commit(); const e = c.enemies[0], n = -e.b / (10 * AT.vOf(e.spd)); return { b: e.b, want: '搖' + String(n < 1 ? Math.ceil(n * 10 - 1e-9) / 10 : Math.ceil(n * 2 - 1e-9) / 2) };`);
    await page.evaluate(() => (window._trap = false));
    const d = await scr(); const st = await track(page), a = st.av.find((x) => x.who === '0');
    // 條在 0 以下＝收招：行動條是紅色斜紋、剩 min(100, −b)%（不是空條）；軌道上的頭像在收招區（比 −50 低釘在左端加「«」）
    check(label, r.b === b && d.lag === r.want && d.barLag && parseFloat(d.bar) === Math.min(100, -b) && a.lag && a.far === (b < -50) && same(st, await want(page)) && (!trap || d.stag), Object.assign({ b: r.b, want: r.want, av: a }, d));
    return d;
  };
  await chk('追獵開場（b −100）：行動條是「收招」紅條（剩 100%）、顯示「搖」與剩幾息（§8.0.3 第 4 點進位）；軌道上釘在左端加「«」', { stun: 1 }, false, -100);
  await chk('設陷開場（失衡 b −50）：行動條收招紅條 50%、「搖」剩幾息、失衡記號；軌道上在收招區左端、不加「«」', {}, true, -50);
  await chk('設陷＋追獵（Q-R2 甲，b −150）：收招紅條、「搖」剩幾息、失衡記號、「«」', { stun: 1 }, true, -150);
  await audit(page, '設陷＋追獵開場');
  await shot(page, 'devatb2-05-trap-stun.png');
  const hand = await ev(page, `const c = fight(['wolf'], { stun: 1 }); c.enemies[0].spd = 6; K.commit(); const a = document.querySelector('[data-testid=lag-0]').textContent; c.enemies[0].b = -30; c.enemies[0].spd = 10; K.commit(); return [a, document.querySelector('[data-testid=lag-0]').textContent];`);
  check('§8.0.3 手算：伏擊 b −100、v 8 → 1.25 進位顯示 1.5 息；b −30、v 10 → 0.3 息', hand[0] === '搖1.5' && hand[1] === '搖0.3', hand);

  // ================= DEV-ATB-UI 新增 =================
  // handoff 第 7 節「順序列八格全是玩家」：舊的列只排「接下來 8 次出手」，敵人條很低（追獵 −100＋失衡、昏睡）又慢時，8 次全是你，敵人整個消失
  const allYou = await ev(page, `const c = fight(['wolf'], { stun: 1 }); c.enemies[0].b = -600; c.enemies[0].spd = 6; K.commit(); return { first8: G.combatOrder().slice(0, 8).every((o) => o.who === 'you') };`);
  s = await track(page);
  check('第 7 節「全是玩家頭像」：敵人條 −600、速度 6 時接下來 8 手全是你（舊的 8 格會全是你），軌道上敵人照樣有自己的頭像（釘在左端加「«」）', allYou.first8 && s.av.length === 2 && s.av.find((a) => a.who === '0').far && same(s, await want(page)), { allYou, av: s.av });
  // 首領一眼分得出來
  await ev(page, `fight(['xiao', 'wolf']); K.commit(); return true;`);
  s = await track(page);
  const bossBd = await page.evaluate(() => getComputedStyle(document.querySelector('[data-testid=trk-0]')).borderTopColor);
  check('首領的頭像：橙框（跟你的金框、一般敵人的細框不同）', s.av.find((a) => a.who === '0').boss && !s.av.find((a) => a.who === '1').boss && bossBd === 'rgb(224, 122, 46)', { bossBd });
  // 擠在一起：遇伏 4 名劫匪先各打一次後，大家同時滿條，5 個頭像都在出手點
  await ev(page, `fight(Array(4).fill('bandit'), { ambush: true }); K.commit(); return true;`);
  s = await track(page);
  const z = await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid=track] .tav')).map((e) => [e.getAttribute('data-ono'), +e.style.zIndex]));
  check('疊放：5 個頭像擠在出手點時分上下兩道、往後錯開，先出手的在上層（你最上）', s.av.length === 5 && s.av.every((a) => a.b === 100) && new Set(s.av.map((a) => a.top + ':' + a.x)).size === 5 && z.find((x) => x[0] === 'you')[1] === Math.max(...z.map((x) => x[1])), { av: s.av.map((a) => a.who + ' ' + a.top + ':' + a.x), z });
  await audit(page, '遇伏 4 名、5 個頭像擠在出手點');
  // fx=0：出手之後直接跳到位（軌道的位置就是規則的條）
  await ev(page, `const c = fight(['wolf', 'bug']); c.enemies.forEach((e) => { e.hp = e.max = 999; }); K.commit(); return true;`);
  await page.click('[data-testid=act-attack]');
  // 滑鼠還停在重畫後的「攻擊」上：瀏覽器偶爾補發 mouseover，軌道就變成預演（多一個影子）；先移開再讀（DEV-FIX-PLAY：原本約六次失敗一次）
  await page.mouse.move(5, 5); await page.waitForTimeout(50);
  s = await track(page);
  check('fx=0：出手後軌道與行動條直接跳到新位置（＝規則的條）', same(s, await want(page)) && s.av.find((a) => a.who === 'you').now, s.av.map((a) => a.who + '@' + a.b));

  // ================= 有演出：大家在跑 =================
  const shotUI = async (p, name) => { if (!WANT_SHOTS) return; fs.mkdirSync(SHOTS_UI, { recursive: true }); await p.screenshot({ path: path.join(SHOTS_UI, name), clip: { x: 0, y: 0, width: 1280, height: 720 } }); console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS_UI, name))); };
  const fxp = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  fxp.on('pageerror', (e) => errs.push(String(e)));
  await fxp.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0'); await fxp.waitForSelector('[data-testid=town]');
  await ev(fxp, `G._debug.calmWx(true); G._debug.forceWeather('clear'); const c = fight(['wolf', 'bug']); c.enemies.forEach((e) => { e.hp = e.max = 999; }); K.commit(); return true;`);
  const fx0 = await track(fxp);
  await fxp.click('[data-testid=act-attack]');
  const youX = []; let peekDuring = null, mid = false;
  for (let i = 0; i < 40; i++) {
    await fxp.waitForTimeout(100);
    const r = await fxp.evaluate(() => { const y = document.querySelector('[data-testid=trk-you]'); return { left: parseFloat(getComputedStyle(y).left), run: document.querySelector('[data-testid=track]').classList.contains('run') }; });
    youX.push(Math.round(r.left));
    if (r.run && !mid) { mid = true; await shotUI(fxp, 'devatbui-02-fx-running.png'); await fxp.hover('[data-testid=act-wait]'); peekDuring = await fxp.evaluate(() => { const g = document.querySelector('[data-testid=trk-ghost]'); return g ? +g.getAttribute('data-b') : null; }); await fxp.mouse.move(5, 5); }
    if (!r.run && mid) break;
  }
  const fend = await track(fxp), fwant = await want(fxp);
  check('有演出：出手後你的頭像先退回起跑處、再跟大家一起往出手點跑（中途的位置在 0 與出手點之間變動），演完停在規則的位置', mid && youX.some((x) => x < 300) && youX[youX.length - 1] === 417 && same(fend, fwant) && fx0.av.find((a) => a.who === 'you').x === 428, { youX });
  check('演出中的鎖：演出期間滑過「待機」不換預演（影子不會變成待機的 b 40）', peekDuring !== 40, peekDuring);
  await fxp.close();

  // ================= DEV-ATB-UI 截圖（1280×720、deviceScaleFactor 2） =================
  if (WANT_SHOTS) {
    const sp2 = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
    await sp2.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await sp2.waitForSelector('[data-testid=town]');
    await ev(sp2, `G._debug.calmWx(true); G._debug.forceWeather('clear'); const c = fight(['wolf', 'boar', 'bandit']); c.enemies[2].b = -40; c.enemies[2].sb = true; K.commit(); return true;`);
    await sp2.mouse.move(5, 5); await shotUI(sp2, 'devatbui-01-fx0.png');
    await sp2.hover('[data-testid=act-wait]'); await sp2.waitForTimeout(100); await shotUI(sp2, 'devatbui-03-preview.png');
    await sp2.close();
  }

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
