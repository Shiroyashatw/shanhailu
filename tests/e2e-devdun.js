/* 《山海錄》DEV-DUN-a 地城的網格與探索框架 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devdun.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devdun-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-DUN.md 第 13 節屬於 DEV-DUN-a 的條目：AC-DUN-1（門口）、2（可重現）、3（連通與主線）、5（時間，只驗走路、上下樓、撤出）、
 *   6（只在樓梯撤出）、7（迷霧，視野固定 2）、12（自動走）、13（重置）、14（深層樓梯的開法）、20（臨時加一筆地城）、21（既有不壞的抽查）；
 *   加上 4.5 第一列（摸上沒發現你的怪＝你先手）、撤退回前一格、5.7 死亡地點、古窯的墳場入口、版面不重疊。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devdun-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
// 版面稽核（同 tests/e2e-devfame.js：可見文字不重疊、不出欄）
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const out = { overlaps: [], escapes: [] }, texts = [];
    const inside = (r, R) => r.left >= R.left - 0.5 && r.right <= R.right + 0.5 && r.top >= R.top - 0.5 && r.bottom <= R.bottom + 0.5;
    const walker = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT); let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement, cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('#tip, #shoptip, .overlay, svg, [style*="display:none"]')) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const col = el.closest('.col'), colR = col ? col.getBoundingClientRect() : null;
      Array.from(rg.getClientRects()).filter((x) => x.width > 0.5 && x.height > 0.5).forEach((x) => { if (colR && !inside(x, colR)) out.escapes.push(n.nodeValue.trim().slice(0, 16)); texts.push({ el, t: n.nodeValue.trim().slice(0, 14), r: x }); });
    }
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j]; if (a.el === b.el) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 2 && w * h > 4) out.overlaps.push([a.t, b.t]);
    }
    return out;
  });
  check('[' + label + '] 版面：文字不重疊、不出欄', r.overlaps.length === 0 && r.escapes.length === 0, { ov: r.overlaps.slice(0, 4), esc: r.escapes.slice(0, 4) });
}
// 中欄的幾塊（網格、右側欄、目前格、提示列、日誌）互不重疊、都在中欄裡
async function blocks(page, label) {
  const r = await page.evaluate(() => {
    const C = document.getElementById('col-center').getBoundingClientRect();
    const sel = ['[data-testid=dun-grid]', '[data-testid=dun-side]', '[data-testid=dun-cur]', '[data-testid=dun-hint]', '[data-testid=log]'];
    const R = sel.map((s) => { const e = document.querySelector(s); return e && e.getBoundingClientRect(); });
    const bad = [];
    R.forEach((a, i) => { if (!a) return bad.push(sel[i] + ' 不見'); if (a.left < C.left - 0.5 || a.right > C.right + 0.5 || a.top < C.top - 0.5 || a.bottom > C.bottom + 0.5) bad.push(sel[i] + ' 出欄'); });
    for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], b = R[j]; if (a && b && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5) bad.push(sel[i] + '×' + sel[j]); }
    return bad;
  });
  check('[' + label + '] 版面：網格、右側欄、目前格、提示列、日誌互不重疊、都在中欄內', r.length === 0, r);
}
async function shot(page, name) {
  await page.waitForTimeout(120);
  await audit(page, name);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, DU = window.SHL_DUN, GEN = window.SHL_DUNGEN; let S = G.state;'
  + 'const T = (d, h) => { S.t = d * 1440 + h * 60; };'
  + 'const reset = () => { S.combat = null; S.event = null; S.overlay = null; S.loot = null; S.hp = G.maxHp(); S.food = 90; S.fat = 0; S.cold = 0; S.silver = 300; S.dun = {}; };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; S.loot = null; K.enterNode(loc); K.commit(); };'
  + 'const R = () => S.dun.guyao; const F = () => R().floors[R().at.f];'
  + 'const sig = (f) => JSON.stringify([f.cell, f.link, f.up, f.down, f.boss, f.mons.map((m) => [m.x, m.y, m.foes])]);'
  // 走到一格（直接呼叫 go，跟點格子同一條路）
  + 'const go = (x, y) => DU.go(x, y);'
  // 找一條「下一步」：沿已知的路往目標最近的一格（給測試把人帶到樓梯）
  + 'const walkTo = (p) => { F().mons = F().mons.filter((m) => m.boss); F().traps = []; F().rooms = []; F().rest = null; let n = 0; while (S.scene === "dungeon" && R().at && (R().at.x !== p[0] || R().at.y !== p[1]) && n++ < 60) { const f = F(), d = GEN.bfs(f, f.w * p[1] + p[0]); const here = f.w * R().at.y + R().at.x; const nx = GEN.adj(f, here).filter((j) => d[j] >= 0).sort((a, b) => d[a] - d[b])[0]; const m = DU.monAt(f, nx); if (m && !m.boss) f.mons = f.mons.filter((x) => x !== m); go(nx % f.w, (nx / f.w) | 0); } return R().at; };'
  + 'const lamp = () => { K.addItem({ k: "lantern", n: 1 }); K.addItem({ k: "veg_oil", n: 1 }); return DU.light(); };'
  + 'G._debug.calmWx(true); G._debug.forceWeather("clear");';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const watch = (pg) => { pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', (e) => errs.push(String(e))); };
  const URL = base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0';
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(page);
  await page.goto(URL); await page.waitForSelector('[data-testid=town]');

  // ================= AC-DUN-1 門口 =================
  const a1 = await ev(page, `reset(); T(30, 10); at('guyao');
    const t = document.querySelector('[data-testid=dungeon]').innerText;
    return { scene: S.scene, door: !!document.querySelector('[data-testid=dun-door]'), t, at: R().at, left: document.querySelector('[data-testid=dun-left]').innerText,
      enemies: ['窯屍', '灰髯狼', '毒蟲', '窯屍王'].filter((n) => t.includes(n)), grid: !!document.querySelector('[data-testid=dun-grid]'), yard: !!document.querySelector('[data-testid=grave-yard]') };`);
  check('[AC-DUN-1] 古窯是新制：門口一張說明卡（名稱、小型、層數、風險、這一輪還有幾日、掉落方向），沒有網格', a1.scene === 'dungeon' && a1.door && !a1.grid && a1.at === null && /小型/.test(a1.t) && /共 2 層/.test(a1.t) && /風險 低/.test(a1.t) && /這一輪還有 1 日/.test(a1.left) && /聽說裡頭有/.test(a1.t), a1.t.replace(/\s+/g, ' ').slice(0, 160));
  check('[AC-DUN-1] 門口不列敵人、不列每層內容', a1.enemies.length === 0 && !/窯底|首領/.test(a1.t), a1.enemies);
  check('[8.1] 古窯門口還有「去窯外墳場」', a1.yard);
  await shot(page, 'devdun-01-door.png');

  // ================= AC-DUN-2 可重現 =================
  const a2 = await ev(page, `reset(); T(30, 10); at('guyao'); const rng0 = S.rng; DU.start();
    const r = { rngSame: S.rng === rng0, at: R().at && Object.assign({}, R().at), f0: sig(F()), seen0: F().seen, up: F().up, mainLen: F().mainLen };
    // 走一步再撤出，同一輪重進：配置一樣，見過的格還記得
    DU.out(); r.outAt = R().at; at('guyao'); DU.start(); r.f1 = sig(F()); r.seen1 = F().seen;
    // 同一輪把記錄整個清掉重生（等於讀檔前沒存）：仍然一樣
    S.dun = {}; at('guyao'); DU.start(); r.f2 = sig(F());
    // 直接呼叫生成，種子相同
    const g = D.DUNGEONS.guyao, z = D.DUN_SIZE.s, d0 = DU.cycleStart('guyao', DU.cycleOf('guyao'));
    const o = { w: 7, h: 4, open: z.open, loop: z.loop, minMain: z.minMain, pool: g.pool[1], nMon: 2, minFromUp: 3, boss: null, next: false };
    r.f3 = sig(GEN.gen(o, (i) => K.wrnd('dun:guyao:1', d0, i)));
    r.f4 = sig(GEN.gen(o, (i) => K.wrnd('dun:guyao:1', d0 + 1, i)));
    return r;`);
  check('[AC-DUN-2] 生成不吃 S.rng（進去前後 S.rng 不變）', a2.rngSame);
  check('[AC-DUN-2] 同一輪：撤出再進、記錄清掉重生、直接呼叫生成，三次的網格、接通、樓梯、怪群都一樣', a2.f0 === a2.f1 && a2.f0 === a2.f2 && a2.f0 === a2.f3);
  check('[AC-DUN-2] 同一輪重進，見過的格還記得', a2.seen1 === a2.seen0 && a2.outAt === null);
  check('[AC-DUN-2] 換一個起始日（下一輪）的種子，格局不一樣', a2.f4 !== a2.f3);
  check('[3.2] 入口在最左一欄', a2.up[0] === 0, a2.up);
  // 讀檔：存起來、重開頁面讀回，同一格同一張圖
  await ev(page, `reset(); T(31, 10); at('guyao'); DU.start(); K.commit(); window.__sig = sig(F()); localStorage.setItem('__dunsig', window.__sig); localStorage.setItem('__dunat', JSON.stringify(R().at)); return true;`);
  await page.goto(base + 'index.html?seed=' + SEED + '&fx=0&walk=0'); await page.waitForSelector('#col-center');
  const a2b = await ev(page, `return { same: S.dun && S.dun.guyao && sig(F()) === localStorage.getItem('__dunsig'), at: JSON.stringify(R().at) === localStorage.getItem('__dunat'), grid: !!document.querySelector('[data-testid=dun-grid]') };`);
  check('[AC-DUN-2] 讀檔：人還在同一層同一格、格局完全一樣、畫面是網格', a2b.same && a2b.at && a2b.grid, a2b);

  // ================= AC-DUN-3 連通與主線（1000 層，三種規模） =================
  const a3 = await ev(page, `const out = {}; ['s', 'm', 'l'].forEach((sz) => {
      const z = D.DUN_SIZE[sz]; let bad = 0, short = 0, n = 0, minLen = 99, openOk = 0;
      for (let s = 0; s < 1000; s++) {
        const f = GEN.gen({ w: z.grid[0], h: z.grid[1], open: z.open, loop: z.loop, minMain: z.minMain, pool: [['corpse']], nMon: D.DUN_COUNT[sz].mon, minFromUp: 3, boss: null, next: false }, (i) => K.wrnd('t3:' + sz, s, i));
        const up = f.up[1] * f.w + f.up[0], d = GEN.bfs(f, up); n++;
        const open = f.cell.split('').filter((c) => c !== '0').length;
        if (open === Math.round(z.grid[0] * z.grid[1] * z.open)) openOk++;
        if (f.cell.split('').some((c, k) => c !== '0' && d[k] < 0)) bad++;
        if (f.short) short++; else minLen = Math.min(minLen, f.mainLen);
        if (d[f.down[1] * f.w + f.down[0]] !== f.mainLen) bad++;
      }
      out[sz] = { n, bad, short, minLen, openOk };
    }); return out;`);
  ['s', 'm', 'l'].forEach((sz) => {
    const x = a3[sz], need = { s: 6, m: 8, l: 10 }[sz];
    check('[AC-DUN-3] ' + sz + '：1000 層每一格都走得到入口、打通格數照 3.1', x.bad === 0 && x.openOk === 1000, x);
    check('[AC-DUN-3] ' + sz + '：主線 ≥ ' + need + ' 步（5 次重試後仍不到 ≤1%）', x.short <= 10 && x.minLen >= need, x);
  });

  // ================= AC-DUN-7 迷霧（視野固定 2，沿接通的路算） =================
  const a7 = await ev(page, `reset(); T(32, 10); at('guyao'); DU.start(); const f = F(), here = f.w * R().at.y + R().at.x, d = GEN.bfs(f, here);
    const seenK = []; f.seen.split('').forEach((c, k) => { if (c === '1') seenK.push(k); });
    const r = { onlyNear: seenK.every((k) => d[k] >= 0 && d[k] <= 1), allNear: d.every((v, k) => v < 0 || v > 1 || f.seen[k] === '1'), view: DU.view() };
    // 牆擋得住：找一層有「跟入口隔牆相鄰（沒接通）、沿路超過 2 步」的格，那格不在視野裡
    r.wall = 'n/a';
    for (let s = 0; s < 300 && r.wall === 'n/a'; s++) {
      const g = GEN.gen({ w: 7, h: 4, open: 0.6, loop: 0.08, minMain: 6, pool: [['corpse']], nMon: 0, boss: null, next: false }, (i) => K.wrnd('t7', s, i));
      const u = g.up[1] * g.w + g.up[0], dd = GEN.bfs(g, u), sg = DU.sight(g, { x: g.up[0], y: g.up[1] });
      const k = [u + 1, u - g.w, u + g.w].find((j) => j >= 0 && j < g.w * g.h && g.cell[j] !== '0' && (dd[j] < 0 || dd[j] > 2));
      if (k !== undefined) r.wall = sg[k] < 0;
    }
    // 畫面：沒見過的格不畫；畫出來的格數＝見過的格數
    r.drawn = document.querySelectorAll('.dunc').length; r.seenN = seenK.length;
    return r;`);
  check('[AC-DUN-7] 一進去摸黑（照明 0、視野 1）：只看得到相鄰格，相鄰格都看到', a7.view === 1 && a7.onlyNear && a7.allNear, a7);
  check('[AC-DUN-7] 牆擋得住（隔牆相鄰、沿路超過 2 步的格看不到）', a7.wall === true, a7.wall);
  check('[AC-DUN-7] 沒見過的格不畫（全黑）：畫出來的格數＝見過的格數', a7.drawn === a7.seenN, a7);
  // 見過、不在視野：調暗、不畫怪；放一群怪在見過的遠格上驗
  const a7b = await ev(page, `reset(); T(32, 10); at('guyao'); DU.start(); const f = F(); f.mons = []; f.traps = []; f.rooms = []; f.rest = null;
    // 一路走到主線遠處，回頭看入口一帶
    const p = f.down; walkTo(p); const here = f.w * R().at.y + R().at.x, d = GEN.bfs(f, here, null, 2);
    const k = f.seen.split('').findIndex((c, k) => c === '1' && d[k] < 0 && k !== here);
    if (k < 0) return { skip: true };
    f.mons.push({ g: 9, foes: ['wolf'], hp: null, x: k % f.w, y: (k / f.w) | 0, home: [k % f.w, (k / f.w) | 0], mode: 'guard', st: 'home', boss: false }); K.emit();
    const el = document.querySelector('[data-testid=dc-' + (k % f.w) + '-' + ((k / f.w) | 0) + ']');
    const lit = document.querySelector('.dunc.lit');
    return { dim: el && el.classList.contains('dim'), noMon: el && !el.querySelector('.px, em') && !el.classList.contains('mon'), lit: !!lit, side: document.querySelector('[data-testid=dun-side]').innerText };`);
  check('[AC-DUN-7] 見過但不在視野的格調暗、不顯示怪物；視野裡的格全亮', a7b.skip || (a7b.dim && a7b.noMon && a7b.lit && !/灰髯狼/.test(a7b.side)), a7b);
  await ev(page, `reset(); T(32, 10); at('guyao'); DU.start(); return true;`);
  await blocks(page, '裡面');
  await shot(page, 'devdun-02-grid.png');

  // ================= AC-DUN-5 時間：一步 5 分鐘、疲累 +0.25、飽食 −0.33 =================
  const a5 = await ev(page, `reset(); T(33, 8); S.attr.xin = 10; at('guyao'); DU.start(); const f = F(); f.mons = []; f.traps = []; f.rooms = []; f.rest = null;
    const t0 = S.t, fat0 = S.fat, food0 = S.food;
    // 來回走 12 步（找一個相鄰的格）
    const here = f.w * R().at.y + R().at.x, nx = GEN.adj(f, here)[0], a = [R().at.x, R().at.y], b = [nx % f.w, (nx / f.w) | 0];
    go(b[0], b[1]); const t1 = S.t;
    for (let i = 1; i < 12; i++) { const p = i % 2 ? a : b; go(p[0], p[1]); }
    return { step: t1 - t0, t: S.t - t0, fat: S.fat - fat0, food: S.food - food0 };`);
  check('[AC-DUN-5] 走一步 5 分鐘', a5.step === 5, a5);
  check('[AC-DUN-5] 走 12 步＝1 小時、疲累 +3、飽食 −4（每步 +0.25、−0.33，零頭不會被取整吃掉）', a5.t === 60 && a5.fat === 3 && a5.food === -4, a5);

  // ================= AC-DUN-12 自動走 =================
  const a12 = await ev(page, `reset(); T(34, 8); at('guyao'); DU.start(); const f = F(); f.mons = []; f.traps = []; f.rooms = []; f.rest = null; lamp(); const t0 = S.t;
    const here = f.w * R().at.y + R().at.x; const d = GEN.bfs(f, here, (j) => f.seen[j] === '1');
    let k = -1; d.forEach((v, j) => { if (v === 2) k = j; });
    const r = { n: d[k] };
    document.querySelector('[data-testid=dc-' + (k % f.w) + '-' + ((k / f.w) | 0) + ']').click();
    r.at = [R().at.x, R().at.y]; r.k = [k % f.w, (k / f.w) | 0]; r.t = S.t - t0;
    // 沒見過的格不能點（沒畫）、走不到的回 false
    const un = f.seen.indexOf('0'); r.unseen = un >= 0 ? DU.go(un % f.w, (un / f.w) | 0) : false; r.t2 = S.t - t0;
    return r;`);
  check('[AC-DUN-12] 點遠處見過的格：沿已知最短路自動走到，時間＝步數×5 分鐘', a12.at[0] === a12.k[0] && a12.at[1] === a12.k[1] && a12.t === a12.n * 5, a12);
  check('[AC-DUN-12] 沒見過的格走不過去（不花時間）', a12.unseen === false && a12.t2 === a12.t, a12);
  // 新的怪群進視野就停：在主線遠處放一群守點的怪，點下樓梯
  const a12b = await ev(page, `reset(); T(34, 8); at('guyao'); DU.start(); const f = F(); f.mons = []; f.traps = []; f.rooms = []; f.rest = null; lamp();
    // 先把整層標成見過，再在主線中段放一群怪（不在路上：放在路旁的岔格；沒有岔格就放在路上）
    f.seen = '1'.repeat(f.w * f.h).split('').map((c, k) => (f.cell[k] === '0' ? '0' : '1')).join('');
    const up = f.w * f.up[1] + f.up[0], dn = f.w * f.down[1] + f.down[0], dU = GEN.bfs(f, up), dD = GEN.bfs(f, dn);
    const path = []; f.cell.split('').forEach((c, k) => { if (c !== '0' && dU[k] + dD[k] === f.mainLen) path.push(k); });
    path.sort((a, b) => dU[a] - dU[b]);
    // 怪放在主線旁的岔格（不在路上、一開始看不到、離主線 1–2 步），走過去時才進視野
    const dP = f.cell.split('').map((c, k) => (c === '0' ? 99 : Math.min.apply(null, path.map((p) => GEN.bfs(f, p)[k]).filter((v) => v >= 0))));
    const mk = f.cell.split('').findIndex((c, k) => c !== '0' && !path.includes(k) && dP[k] <= 2 && dU[k] > 3);
    if (mk < 0) return { skip: true };
    f.mons.push({ g: 7, foes: ['corpse'], hp: null, x: mk % f.w, y: (mk / f.w) | 0, home: [mk % f.w, (mk / f.w) | 0], mode: 'guard', st: 'home', boss: false });
    const vis0 = DU.visibleMons(f, R().at).length;
    go(f.down[0], f.down[1]);
    const here = f.w * R().at.y + R().at.x;
    return { vis0, stoppedEarly: here !== dn, sees: DU.visibleMons(f, R().at).length, combat: S.scene === 'combat', log: S.log.slice(-1)[0].text };`);
  check('[AC-DUN-12] 自動走時新的怪群進視野就停下（日誌寫出是什麼），沒走到樓梯', a12b.skip || (a12b.vis0 === 0 && a12b.stoppedEarly && !a12b.combat && a12b.sees === 1 && /停下腳步/.test(a12b.log)), a12b);

  // ================= 碰上守點的怪：你先手；打贏消失、撤退回前一格 =================
  const af = await ev(page, `reset(); T(35, 8); at('guyao'); DU.start(); const f = F(); f.mons = []; f.traps = []; f.rooms = []; f.rest = null;
    const here = f.w * R().at.y + R().at.x, nx = GEN.adj(f, here)[0];
    f.mons.push({ g: 5, foes: ['corpse'], hp: null, x: nx % f.w, y: (nx / f.w) | 0, home: [nx % f.w, (nx / f.w) | 0], mode: 'guard', st: 'home', boss: false });
    const t0 = S.t; go(nx % f.w, (nx / f.w) | 0);
    const r = { scene: S.scene, stun: S.combat && S.combat.stun, ctx: S.combat && S.combat.ctx, t: S.t - t0, where: document.querySelector('[data-testid=combat]') && document.querySelector('.chead .pill').innerText };
    return r;`);
  check('[4.5] 走進沒發現你的怪群那格＝開戰、你先手（stun 1），走那一步照樣花 5 分鐘', af.scene === 'combat' && af.stun === 1 && af.ctx.type === 'dun' && af.ctx.ext === 'dun' && af.t === 5, af);
  check('[10.1] 戰鬥抬頭寫「亂葬古窯・窯口」', af.where === '亂葬古窯・窯口', af.where);
  await ev(page, `reset(); T(35, 9); at('guyao'); DU.start(); const f = F(); f.mons = []; f.traps = []; f.rooms = []; f.rest = null;
    const here = f.w * R().at.y + R().at.x, nx = GEN.adj(f, here)[0];
    f.mons.push({ g: 5, foes: ['corpse', 'wolf'], hp: null, x: nx % f.w, y: (nx / f.w) | 0, home: [nx % f.w, (nx / f.w) | 0], mode: 'guard', st: 'home', boss: false });
    go(nx % f.w, (nx / f.w) | 0); S.combat.enemies[0].hp = 9; S.combat.enemies[1].hp = 0; return true;`);
  // 撤退走 game.js 的撤退流程（擲到成功為止）
  const ar = await ev(page, `const before = JSON.stringify(R().prev); let n = 0;
    while (S.scene === 'combat' && n++ < 40) { S.hp = G.maxHp(); G.combatAction('retreat'); }
    const f = F(), m = f.mons.find((x) => x.g === 5);
    return { scene: S.scene, at: [R().at.x, R().at.y], prev: JSON.parse(before), m: m && { foes: m.foes, hp: m.hp } };`);
  check('[4.5] 撤退：回到前一格；這一群留在原地，只剩活著的那隻、生命照撤退時', ar.scene === 'dungeon' && ar.at[0] === ar.prev[0] && ar.at[1] === ar.prev[1] && ar.m && ar.m.foes.join() === 'corpse' && ar.m.hp && ar.m.hp[0] === 9, ar);
  const ar2 = await ev(page, `const f = F(), m = f.mons.find((x) => x.g === 5); go(m.x, m.y); const r = { hp: S.combat && S.combat.enemies.map((e) => e.hp), ids: S.combat && S.combat.enemies.map((e) => e.id) };
    S.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); r.loot = S.scene; r.silver = S.loot && S.loot.silver; G.lootDone();
    r.scene = S.scene; r.gone = !F().mons.some((x) => x.g === 5); r.at = [R().at.x, R().at.y]; r.mAt = [m.x, m.y]; r.kills = R().kills; r.run = R().run;
    return r;`);
  check('[4.5] 再碰上：敵人生命照上次結束時（窯屍 9）', ar2.ids && ar2.ids.join() === 'corpse' && ar2.hp[0] === 9, ar2);
  check('[4.7] 打贏：戰果有銀、這一群消失不重生，人站在牠那格，回到網格', ar2.loot === 'loot' && ar2.silver > 0 && ar2.scene === 'dungeon' && ar2.gone && ar2.at[0] === ar2.mAt[0] && ar2.at[1] === ar2.mAt[1] && ar2.kills >= 1, ar2);

  // ================= AC-DUN-6 撤出只在樓梯；上下樓 3 步；撤出 0.5 小時×層 =================
  const a6 = await ev(page, `reset(); T(36, 8); at('guyao'); DU.start(); const f = F(); f.mons = []; f.traps = []; f.rooms = []; f.rest = null;
    const r = { outBtnUp: !document.querySelector('[data-testid=dun-out]').disabled };
    const here = f.w * R().at.y + R().at.x, nx = GEN.adj(f, here)[0]; go(nx % f.w, (nx / f.w) | 0);
    r.outBtnMid = document.querySelector('[data-testid=dun-out]').disabled; const t0 = S.t; r.outMid = DU.out(); r.tMid = S.t - t0; r.stillIn = !!R().at;
    walkTo(f.down); r.atDown = DU.atStair(R()).join(); r.canDown = DU.canDown(R(), 'guyao'); r.btnDown = !!document.querySelector('[data-testid=dun-down]');
    let t1 = S.t; DU.down(); r.tDown = S.t - t1; r.f = R().at.f; r.atUp2 = DU.atStair(R()).join(); r.btnUp = !!document.querySelector('[data-testid=dun-up]');
    r.floorPill = document.querySelector('[data-testid=dun-floor]').innerText;
    t1 = S.t; DU.up(); r.tUp = S.t - t1; r.backF = R().at.f; r.backAtDown = R().at.x === f.down[0] && R().at.y === f.down[1];
    DU.down(); t1 = S.t; DU.out(); r.tOut2 = S.t - t1; r.out = R().at; r.scene = S.scene; r.door = !!document.querySelector('[data-testid=dun-door]');
    r.deepest = R().deepest; r.shortcutBtn = !!document.querySelector('[data-testid=dun-shortcut]');
    return r;`);
  check('[AC-DUN-6] 站在入口樓梯「撤出」亮著；走開一步就暗掉，硬叫也撤不出去、不花時間', a6.outBtnUp && a6.outBtnMid && a6.outMid === false && a6.tMid === 0 && a6.stillIn, a6);
  check('[AC-DUN-5] 下樓 15 分鐘（3 步），到下一層的入口樓梯；上樓 15 分鐘回到上一層的下樓梯', a6.atDown === 'down' && a6.canDown && a6.btnDown && a6.tDown === 15 && a6.f === 1 && a6.atUp2 === 'up' && a6.btnUp && a6.tUp === 15 && a6.backF === 0 && a6.backAtDown, a6);
  check('[10.1] 抬頭寫「小型・第 2 層／2」', a6.floorPill === '小型・第 2 層／2', a6.floorPill);
  check('[AC-DUN-5] 在第 2 層撤出花 1 小時（0.5×2），回到門口', a6.tOut2 === 60 && a6.out === null && a6.scene === 'dungeon' && a6.door, a6);
  check('[3.5] 到過第 2 層：門口有「走熟路到第 2 層」', a6.deepest === 2 && a6.shortcutBtn, a6);
  const asc = await ev(page, `const t0 = S.t; DU.shortcut(); return { t: S.t - t0, f: R().at.f, up: DU.atStair(R()).join() };`);
  check('[3.5] 熟路：直接到第 2 層入口，15 分鐘', asc.t === 15 && asc.f === 1 && asc.up === 'up', asc);
  await shot(page, 'devdun-03-floor2.png');

  // ================= 王：只打一次；古窯沒有深層，王房本身變成樓梯 =================
  const ab = await ev(page, `reset(); T(37, 8); at('guyao'); DU.start(); walkTo(F().down); DU.down(); const f = F();
    const r = { boss: f.boss, down0: f.down, bossMon: f.mons.filter((m) => m.boss).map((m) => m.foes.join()) };
    f.mons = f.mons.filter((m) => m.boss); f.traps = []; f.rooms = []; f.rest = null;
    const FM = window.SHL_FAME; r.wu0 = FM.get('wu');
    walkTo(f.boss); r.scene = S.scene; r.stun = S.combat && S.combat.stun; r.bossCtx = S.combat && S.combat.ctx.boss;
    if (S.combat) { S.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); r.loot = S.loot.items; G.lootDone(); }
    r.wu1 = FM.get('wu'); r.cleared = R().cleared; r.down = f.down; r.stairs = DU.atStair(R()).join(); r.canDown = DU.canDown(R(), 'guyao'); r.noBoss = !f.mons.some((m) => m.boss);
    const t0 = S.t; DU.out(); r.tOut = S.t - t0;
    return r;`);
  check('[3.2] 第 2 層（王層）：下樓梯那一格是王房，王倒下前沒有下樓梯', ab.boss && ab.down0 === null && ab.bossMon.join() === 'corpse_king', ab);
  check('[4.5] 走進王房：一般開場（王一直醒著）', ab.scene === 'combat' && !ab.stun && ab.bossCtx === true, ab);
  check('[6.2] 王倒下：這一輪清空、王不再出現、沒有深層的古窯王房變成樓梯（能撤出、不能下樓）', ab.cleared && ab.noBoss && ab.down && ab.down[0] === ab.boss[0] && ab.stairs === 'down' && !ab.canDown && ab.tOut === 60, ab);
  check('[6.2] 王的掉落照舊（含崩岩擊殘卷）', ab.loot && ab.loot.some((x) => /殘卷/.test(x)), ab.loot);
  check('[DEV-FAME] 打倒新制地城的王照舊給武名', ab.wu1 > ab.wu0, ab);

  // ================= AC-DUN-13 重置 =================
  const a13 = await ev(page, `reset(); T(38, 8); at('guyao'); DU.start(); const s0 = sig(F()), c0 = R().cycle;
    // 人在裡面時跨日：不換
    G._debug.passTime(20); at('guyao'); const r = { inside: sig(F()) === s0 && R().cycle === c0 && !!R().at };
    walkTo(F().up); DU.out(); at('guyao'); r.newCycle = R().cycle === c0 + 1 && R().floors.length === 0 && R().deepest === 0;
    DU.start(); r.diff = sig(F()) !== s0;
    // 中型 7 日、大型 30 日：輪次照 floor((日−1)÷天數)
    const sz0 = D.DUNGEONS.guyao.size; D.DUNGEONS.guyao.size = 'm'; r.m = [DU.cycleOf('guyao', 1), DU.cycleOf('guyao', 7), DU.cycleOf('guyao', 8), DU.cycleOf('guyao', 15)];
    D.DUNGEONS.guyao.size = 'l'; r.l = [DU.cycleOf('guyao', 30), DU.cycleOf('guyao', 31)]; D.DUNGEONS.guyao.size = sz0;
    return r;`);
  check('[AC-DUN-13] 人在裡面時跨日不換輪', a13.inside, a13);
  check('[AC-DUN-13] 小型隔天出來再進：換輪，記錄清空、格局不同', a13.newCycle && a13.diff, a13);
  check('[AC-DUN-13] 中型 7 日、大型 30 日一輪', a13.m.join() === '0,0,1,2' && a13.l.join() === '0,1', a13);

  // ================= AC-DUN-14、20 臨時加一筆中型地城：深層樓梯要打倒核心王才出現 =================
  const a14 = await ev(page, `reset(); T(40, 8);
    D.DUNGEONS.guyao_t = { size: 'm', theme: 'kiln', risk: '中', scene: '測試用。', pool: { 1: [['corpse']] }, boss: { foes: ['corpse_king'], silver: [1, 1], loot: { blue: 1 } }, loot: { white: 1 }, silver: [1, 1], drops: '測試' };
    D.NODES.guyao_t = Object.assign({}, D.NODES.guyao, { name: '測試窯' });
    at('guyao_t'); const r = { total: DU.total('guyao_t'), door: !!document.querySelector('[data-testid=dun-door]') }; DU.start();
    const RT = () => S.dun.guyao_t, FT = () => RT().floors[RT().at.f];
    const walkT = (p) => { FT().traps = []; FT().rooms = []; FT().rest = null; let n = 0; while (RT().at && (RT().at.x !== p[0] || RT().at.y !== p[1]) && n++ < 80) { const f = FT(), d = GEN.bfs(f, f.w * p[1] + p[0]); const here = f.w * RT().at.y + RT().at.x; const nx = GEN.adj(f, here).filter((j) => d[j] >= 0).sort((a, b) => d[a] - d[b])[0]; const m = DU.monAt(f, nx); if (m && !m.boss) f.mons = f.mons.filter((x) => x !== m); DU.go(nx % f.w, (nx / f.w) | 0); if (S.combat) { S.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); G.lootDone(); } } };
    r.grid = [FT().w, FT().h];
    walkT(FT().down); DU.down(); walkT(FT().down); DU.down(); const f = FT(); r.f = RT().at.f;
    r.next = f.next; r.nextSolid = f.next && f.cell[f.w * f.next[1] + f.next[0]] === '0'; r.down0 = f.down;
    walkT(f.boss); r.cleared = RT().cleared; r.down = f.down; r.nextOpen = f.next && f.cell[f.w * f.next[1] + f.next[0]] === '2';
    walkT(f.down); r.canDown = DU.canDown(RT(), 'guyao_t'); DU.down(); r.f2 = RT().at.f; r.deep = FT().boss;
    DU.out(); delete S.dun.guyao_t; S.loc = 'guyao'; delete D.DUNGEONS.guyao_t; delete D.NODES.guyao_t; return r;`);
  check('[AC-DUN-20] 臨時加一筆只有 size／theme／pool／boss 的地城：能進、9×5、共 4 層（3 核心＋1 深層）', a14.door && a14.total === 4 && a14.grid.join() === '9,5', a14);
  check('[AC-DUN-14] 核心最後一層：王倒下前往深層的樓梯還是實牆、沒有下樓梯', a14.f === 2 && a14.next && a14.nextSolid && a14.down0 === null, a14);
  check('[AC-DUN-14] 王倒下：王房旁的石壁打通成下樓梯，下得去深層；最深的深層也有王房', a14.cleared && a14.nextOpen && a14.down && a14.down[0] === a14.next[0] && a14.down[1] === a14.next[1] && a14.canDown && a14.f2 === 3 && !!a14.deep, a14);

  // ================= 5.7 死亡地點；古窯的墳場 =================
  const ad = await ev(page, `reset(); T(41, 8); at('guyao'); const r = {}; r.yard = window.SHL_GRAVE.toYard(); r.loc = S.loc; window.SHL_GRAVE.back(); r.back = S.loc === 'guyao' && !!document.querySelector('[data-testid=dun-door]');
    DU.start(); r.where = DU.where(); return r;`);
  check('[8.1] 門口去窯外墳場、再回來，回到古窯門口', ad.yard && ad.loc !== 'guyao' && ad.back, ad);
  check('[5.7] 死亡地點寫「亂葬古窯・第 1 層」', ad.where === '亂葬古窯・第 1 層', ad.where);

  // ================= 祭窟、裂口、古塚（DEV-DUN-d 搬成新制；DEV-DUN-a 時這裡驗的是「照舊」） =================
  const old = await ev(page, `reset(); T(42, 8); S.known.guzhong = true; at('jiku'); const door = () => !!document.querySelector('[data-testid=dun-door]') && !document.querySelector('[data-testid=btn-delve]');
    const r = { jiku: door() && DU.total('jiku') === 4 };
    at('liekou'); r.liekou = door() && DU.total('liekou') === 6; at('guzhong'); r.guzhong = door() && DU.total('guzhong') === 3 && !!document.querySelector('[data-testid=grave-hole]');
    DU.start(); r.combat = !!DU.cur() && S.scene === 'dungeon'; DU.out(); at('guyao'); return r;`);
  check('[範圍] 祭窟、裂口、古塚已改新制（門口說明卡、沒有舊的深入鈕；中 4 層、大 6 層、古塚 3 層且有盜洞），古塚進得去', old.jiku && old.liekou && old.guzhong && old.combat, old);

  // 死在裡面：墓誌銘的地點
  const adie = await ev(page, `reset(); T(43, 8); at('guyao'); DU.start(); S.meta.saveMode = 'checkpoint'; K.die('測試'); return S.dead && S.dead.where;`);
  check('[5.7] 死在裡面：死亡地點「亂葬古窯・第 1 層」', adie === '亂葬古窯・第 1 層', adie);

  check('頁面沒有 console 錯誤', errs.length === 0, errs.slice(0, 3));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : '')); // 跟其他套同一種結尾
  process.exit(fail ? 1 : 0);
})();
