/* 《山海錄》DEV-DUN-c 地城的房間內容與回程 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devdunc.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devdunc-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-DUN.md 第 13 節屬於 DEV-DUN-c 的條目：AC-DUN-4（數量）、6（回程卷軸）、11（絆索照明歸 0）、12（察覺陷阱就停）、
 *   15（陷阱、寶箱、事件、休息、採集；花步數的事被碰上就中斷）、19（魔法接口）、2（內容可重現、不動前兩包的格局）；
 *   加上 3.2 第 7 步的放法、4b 各節、5.6 回程、菁英、提燈與卷軸上架、版面。
 * 大部分情境用 e2e-devdunb 的 U 形圖：上排 (0..6,0)、右欄 (6,1)、下排 (0..6,2)，只在右邊相通；你站在 (0,0)。
 * 擲骰一律世界擲骰；要固定結果時把 K.wrnd 對 'dunx:' 開頭的標籤換成定值（stubW），測完放回去。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devdunc-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
// 版面稽核（同 tests/e2e-devdunb.js）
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
      if (a.el.closest('.dunc') && b.el.closest('.dunc') && a.el.closest('.dunc') === b.el.closest('.dunc')) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 2 && w * h > 4) out.overlaps.push([a.t, b.t]);
    }
    const cur = document.querySelector('[data-testid=dun-cur]');
    if (cur) { const C = cur.getBoundingClientRect(); cur.querySelectorAll('button').forEach((b) => { if (!inside(b.getBoundingClientRect(), C)) out.escapes.push('鈕:' + b.innerText); }); }
    return out;
  });
  check('[' + label + '] 版面：文字不重疊、不出欄、按鈕不出目前格', r.overlaps.length === 0 && r.escapes.length === 0, { ov: r.overlaps.slice(0, 4), esc: r.escapes.slice(0, 4) });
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
  + 'const reset = () => { S.combat = null; S.event = null; S.overlay = null; S.loot = null; S.hp = G.maxHp(); S.food = 90; S.fat = 0; S.cold = 0; S.silver = 300; S.dun = {}; S.prof.tanyou.lv = 0; S.pack = S.pack.map(() => null); };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; S.loot = null; K.enterNode(loc); K.commit(); };'
  + 'const R = () => S.dun.guyao; const F = () => R().floors[R().at.f];'
  + 'const U = () => { reset(); T(50, 8); at("guyao"); DU.start(); const f = F(), w = f.w; const cell = new Array(w * f.h).fill("0"), link = new Array(w * f.h).fill(0);'
  + '  for (let x = 0; x < w; x++) { cell[x] = "2"; cell[2 * w + x] = "2"; if (x < w - 1) { link[x] |= 1; link[2 * w + x] |= 1; } }'
  + '  cell[2 * w - 1] = "2"; link[w - 1] |= 2; link[2 * w - 1] |= 2;'
  + '  f.cell = cell.join(""); f.link = link; f.seen = cell.map((c) => (c === "0" ? "0" : "1")).join(""); f.up = [0, 0]; f.down = [0, 2]; f.boss = null; f.next = null;'
  + '  f.mons = []; f.marks = []; f.traps = []; f.rooms = []; f.heard = null; f.rest = null; f.t = 0; R().at.x = 0; R().at.y = 0; R().light = { lit: false, lantern: 0, torch: 0, spell: 0 }; K.emit(); return f; };'
  + 'const mon = (foes, x, y, o) => { const m = Object.assign({ g: 50 + F().mons.length, foes, hp: null, x, y, home: [x, y], mode: "guard", route: null, ri: 0, st: "home", tgt: null, lost: 0, wait: 0, elite: false, boss: false }, o || {}); F().mons.push(m); return m; };'
  + 'const trap = (k, x, y, o) => { const t = Object.assign({ x, y, k, found: false, done: false }, o || {}); F().traps.push(t); return t; };'
  + 'const room = (k, x, y, d) => { const q = { x, y, k, done: false, d }; F().rooms.push(q); return q; };'
  + 'const ev1 = (id, d) => room("event", 1, 0, Object.assign({ id }, d || {}));'
  + 'const pick = (k) => G.eventChoose(k); const done = () => G.eventDone();'
  + 'const stubW = (v) => { const w0 = K.wrnd; K.wrnd = (t, d, i) => (String(t).startsWith("dunx:") ? v : w0(t, d, i)); return () => { K.wrnd = w0; }; };'
  + 'const pos = (m) => m.x + "," + m.y;'
  + 'const win = () => { S.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); G.lootDone(); };'
  + 'const last = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("|");'
  + 'G._debug.calmWx(true); G._debug.forceWeather("clear");';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const watch = (pg) => { pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', (e) => errs.push(String(e))); };
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(page);
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');

  // ================= AC-DUN-4 數量；3.2 第 7 步的放法；AC-DUN-2 內容可重現、不動格局 =================
  const a4 = await ev(page, `reset(); const r = { n: 0, bad: [], rest2: 0, elite1: 0, elite2: 0, far: 0, sameLayout: 0, sameContent: 0, trapBad: 0 };
    const key = (f) => JSON.stringify([f.cell, f.link, f.up, f.down, f.boss, f.mons.map((m) => [m.x, m.y, m.foes, m.mode, m.route])]);
    for (let d = 1; d <= 200; d++) {
      S.t = d * 1440 + 480; S.dun = {}; S.loc = 'guyao'; DU.enter('guyao');
      for (let f = 0; f < 2; f++) {
        const F0 = DU.floorOf('guyao', f); r.n++;
        const cnt = (k) => F0.rooms.filter((x) => x.k === k).length;
        if (cnt('chest') !== 1 || cnt('event') !== 1 || cnt('gather') !== 1 || F0.traps.length !== 2 || F0.mons.filter((m) => !m.boss).length !== 2) r.bad.push([d, f, cnt('chest'), cnt('event'), cnt('gather'), F0.traps.length]);
        const el = F0.mons.filter((m) => m.elite).length; if (f === 0) r.elite1 += el; else { r.elite2 += el; if (F0.rest) r.rest2++; }
        if (f === 0 && F0.rest) r.bad.push(['rest1', d]);
        // 箱子在離主線最遠的死路（有死路的話）
        const up = F0.up[1] * F0.w + F0.up[0], tgt = F0.boss || F0.down, dn = tgt[1] * F0.w + tgt[0], dU = GEN.bfs(F0, up);
        // 主線照生成的走法：從下樓梯往回，每步挑左、右、上、下第一個近一步的接通格
        const nbL = (k) => [k % F0.w > 0 ? k - 1 : -1, k % F0.w < F0.w - 1 ? k + 1 : -1, k >= F0.w ? k - F0.w : -1, k + F0.w < F0.w * F0.h ? k + F0.w : -1].filter((j) => j >= 0 && GEN.adj(F0, k).includes(j));
        const main = [dn]; for (let k = dn; k !== up;) { k = nbL(k).find((j) => dU[j] === dU[k] - 1); main.push(k); }
        const dm = F0.cell.split('').map((c, k) => (c === '0' ? -1 : Math.min.apply(null, main.map((p) => GEN.bfs(F0, p)[k]))));
        const used = new Set([up, dn]); if (F0.rest) used.add(F0.rest[1] * F0.w + F0.rest[0]);
        const deads = []; F0.cell.split('').forEach((c, k) => { if (c === '2' && !used.has(k) && GEN.adj(F0, k).length === 1) deads.push(dm[k]); });
        const ch = F0.rooms.find((x) => x.k === 'chest'), ck = ch.y * F0.w + ch.x;
        if (!deads.length || (GEN.adj(F0, ck).length === 1 && dm[ck] === Math.max.apply(null, deads))) r.far++;
        // 陷阱不在入口、樓梯、休息房、王房與入口旁邊一格
        F0.traps.forEach((t) => { const k = t.y * F0.w + t.x; if (k === up || k === dn || GEN.adj(F0, up).includes(k) || (F0.rest && F0.rest.join() === [t.x, t.y].join())) r.trapBad++; });
        // 拿掉 content 重生一次：格局、怪群位置、巡邏路線完全一樣
        const o = DU.genOpts('guyao', f), tag = 'dun:guyao:' + (f + 1), d0 = DU.cycleStart('guyao', R().cycle);
        const bare = GEN.gen(Object.assign({}, o, { content: null }), (i) => K.wrnd(tag, d0, i)), again = GEN.gen(o, (i) => K.wrnd(tag, d0, i));
        if (key(bare) === key(F0)) r.sameLayout++;
        if (JSON.stringify([again.rooms, again.traps, again.rest, again.mons.map((m) => m.elite)]) === JSON.stringify([F0.rooms, F0.traps, F0.rest, F0.mons.map((m) => m.elite)])) r.sameContent++;
      }
    }
    S.dun = {}; r.bad = r.bad.slice(0, 5); return r;`);
  check('[AC-DUN-4] 古窯（小型）200 輪×2 層：每層箱 1、事件 1、採集 1、陷阱 2、怪群 2（照 DUN_COUNT）', a4.bad.length === 0 && a4.n === 400, a4);
  check('[AC-DUN-4] 菁英：第 1 層沒有、第 2 層 1 群；休息房只在第 2 層、約五成', a4.elite1 === 0 && a4.elite2 === 200 && a4.rest2 > 70 && a4.rest2 < 130, a4);
  check('[3.2 7.3] 每層的第一個箱子在離主線最遠的死路', a4.far === 400, a4.far);
  check('[3.2 7.5] 陷阱不在入口、樓梯、王房、休息房與入口旁邊一格', a4.trapBad === 0, a4.trapBad);
  check('[AC-DUN-2] 房間內容在怪群與巡邏路線之後才擲：拿掉內容重生，格局、怪群、路線一模一樣；同一輪重生內容也一樣', a4.sameLayout === 400 && a4.sameContent === 400, a4);

  // ================= 進去前看得到多少：箱、採集、休息房看得到類型；事件只看出「異樣」；陷阱要察覺 =================
  const vis = await ev(page, `const f = U(); room('chest', 2, 0, { lock: true, silver: 5, eq: null, mat: ['wood', 1] }); ev1('seep'); room('gather', 3, 0, { kind: 'ore', item: 'ore_fe', left: 2 });
    f.rest = [4, 0]; trap('rock', 5, 0, { rolled: true }); K.emit();
    const g = (x, y) => document.querySelector('[data-testid=dc-' + x + '-' + y + ']');
    const r = { chest: !!g(2, 0).querySelector('[data-testid=dun-chest]'), gather: !!g(3, 0).querySelector('[data-testid=dun-gather]'), rest: !!g(4, 0).querySelector('[data-testid=dun-rest]'),
      evAny: g(1, 0).querySelector('[data-testid=dun-event]').getAttribute('title'), trapHidden: !g(5, 0).querySelector('[data-testid=dun-trap]') };
    S.prof.tanyou.lv = 25; K.emit(); r.evKnown = g(1, 0).querySelector('[data-testid=dun-event]').getAttribute('title');
    f.traps[0].found = true; K.emit(); r.trapShown = !!g(5, 0).querySelector('[data-testid=dun-trap]'); S.prof.tanyou.lv = 0;
    return r;`);
  check('[4b] 箱子、採集點、休息房：見過就知道是什麼', vis.chest && vis.gather && vis.rest, vis);
  check('[4b.3] 事件房只看得出「異樣」；探幽 25 起看得出是哪一件', vis.evAny === '異樣' && vis.evKnown === '滲水', vis);
  check('[4b.1] 陷阱沒察覺時不畫；察覺了才標出來', vis.trapHidden && vis.trapShown, vis);

  // ================= 4b.1 陷阱：察覺、自動走停下、觸發、拆 =================
  const tp = await ev(page, `const f = U(); const r = {};
    S.attr.ling = 10; r.p0 = DU.detP(R()); R().light = { lit: true, lantern: 48, torch: 0, spell: 0 }; r.pLit = DU.detP(R()); S.prof.tanyou.lv = 50; r.pTan = DU.detP(R()); S.prof.tanyou.lv = 0;
    S.attr.ling = 0; R().light.lit = false; r.pMin = DU.detP(R()); S.attr.ling = 50; R().light.lit = true; r.pMax = DU.detP(R()); S.attr.ling = 10; R().light.lit = false;
    // 察覺照世界擲骰：判一次、記下 rolled；結果跟同標籤的 wrnd 一致
    U(); const t = trap('spike', 3, 0); DU.go(1, 0); r.rolled1 = t.rolled === true; r.notYet = true;
    U(); const t2 = trap('spike', 3, 0); R().light = { lit: true, lantern: 48, torch: 0, spell: 0 }; DU.go(1, 0); const u = K.wrnd('dunx:guyao:1:det', DU.cycleStart('guyao', R().cycle), 0);
    r.det = t2.rolled === true && t2.found === (u < DU.detP(R())); r.u = u;
    // 自動走：路上察覺陷阱就停（摸黑視野 1：陷阱在 (4,0)，走到 (3,0) 才進到視野）
    U(); const t3 = trap('rock', 4, 0); let un = stubW(0); DU.go(6, 1); un();
    r.stop = [R().at.x, R().at.y].join(); r.stopLog = last(); r.found3 = t3.found;
    // 察覺了：自動走不經過（只有這一條路就走不到）；點它本身＝硬走，照觸發
    r.blocked = DU.go(6, 0) === false; r.adjBtn = !!document.querySelector('[data-testid=dun-disarm]');
    const hp0 = S.hp, mh = G.maxHp(); DU.go(3, 0); DU.go(4, 0); r.rock = hp0 - S.hp; r.rockWant = Math.round(Math.round(mh * 0.12) * D.DUN_TRAP.darkHurt); /* DEV-DUN-d：U() 是摸黑，觸發 ×darkHurt */ r.t3done = t3.done;
    return r;`);
  check('[4b.1] 察覺率＝0.25＋(靈覺−10)×0.03＋探幽×0.006＋0.1×照明，夾在 0.1–0.95（DEV-DUN-d：摸黑時再 ×darkDet＝0.5）', Math.abs(tp.p0 - 0.25 * 0.5) < 1e-9 && Math.abs(tp.pLit - 0.45) < 1e-9 && Math.abs(tp.pTan - 0.75) < 1e-9 && tp.pMin === 0.1 && tp.pMax === 0.95, tp);
  check('[4b.1] 陷阱第一次進到視野 2 步內判一次，用世界擲骰（同標籤的 wrnd）', tp.rolled1 === false && tp.det, tp);
  check('[AC-DUN-12] 自動走：察覺陷阱就停下（日誌寫出來），沒踩上去', tp.stop === '3,0' && /前面有陷阱/.test(tp.stopLog) && tp.found3, tp);
  check('[4b.1] 察覺了：自動走不經過；站在旁邊有「拆」鈕；硬走照觸發（落石：生命 −12% 上限，摸黑 ×darkHurt），觸發一次就沒了', tp.blocked && tp.adjBtn && tp.rock === tp.rockWant && tp.t3done, tp);

  const fx = await ev(page, `const r = {}, calls = []; const SK = window.SHL_SICK, tr0 = SK.trigger, wc0 = SK.woundCheck;
    SK.trigger = (id, how, p) => { calls.push([id, how, p].join()); return false; }; SK.woundCheck = () => calls.push('wound');
    const step = (k) => { U(); trap(k, 1, 0); R().light = { lit: true, lantern: 48, torch: 0, spell: 0 }; const s0 = { hp: S.hp, fat: S.fat, cor: S.corrupt, mh: G.maxHp() }; calls.length = 0; DU.go(1, 0);
      return { mh: s0.mh, hp: s0.hp - S.hp, fat: Math.round((S.fat - s0.fat) * 100) / 100, cor: S.corrupt - s0.cor, lit: R().light.lit, calls: calls.join('|') }; };
    ['rock', 'gas', 'spike', 'trip', 'mist', 'bolt'].forEach((k) => (r[k] = step(k))); r.mh = G.maxHp();
    SK.trigger = tr0; SK.woundCheck = wc0; S.corrupt = 0;
    // 真的傷口：生命掉到上限四成以下就記傷口（照戰後傷口）
    const X = window.SHL_SICK.X; U(); X(true).wound = null; S.hp = Math.round(G.maxHp() * 0.45); trap('rock', 1, 0); DU.go(1, 0); r.wound = !!X(true).wound; X(true).wound = null; S.hp = G.maxHp();
    return r;`);
  check('[4b.1] 落石生命 −12% 上限、機關弩 −15%，都照戰後傷口判（SHL_SICK.woundCheck）', fx.rock.hp === Math.round(fx.rock.mh * 0.12) && fx.bolt.hp === Math.round(fx.bolt.mh * 0.15) && fx.rock.calls === 'wound' && fx.bolt.calls === 'wound' && fx.wound, fx);
  check('[4b.1] 瘴氣擲瘴病 35%；屍毒刺生命 −6、擲化膿 40%（呼叫 SHL_SICK.trigger）', fx.gas.calls === 'zhang,dun,0.35' && fx.gas.hp === 0 && fx.spike.hp === 6 && fx.spike.calls === 'nong,dun,0.4', fx);
  check('[AC-DUN-11] 絆索：疲累 +10、照明歸 0（燈被打翻）', Math.abs(fx.trip.fat - 10.25) <= 0.5 && fx.trip.lit === false, fx.trip);
  check('[4b.1] 紅霧縫：侵蝕 +2', fx.mist.cor === 2, fx.mist);

  const ds = await ev(page, `const r = {}; S.prof.tanyou.lv = 0; r.p0 = DU.disP(); S.prof.tanyou.lv = 30; r.p30 = DU.disP(); S.prof.tanyou.lv = 80; r.p80 = DU.disP(); S.prof.tanyou.lv = 0;
    U(); const t = trap('rock', 1, 0, { found: true, rolled: true }); K.emit(); const pv = () => S.prof.tanyou.lv * 1e6 + S.prof.tanyou.xp, xp0 = pv(), t0 = S.t, hp0 = S.hp; let un = stubW(0); const ok = DU.disarm(); un();
    r.ok = ok && t.done && S.hp === hp0 && S.t - t0 === 15 && pv() > xp0; r.log1 = last();
    U(); const t2 = trap('rock', 1, 0, { found: true, rolled: true }); const hp1 = S.hp; un = stubW(0.99); DU.disarm(); un(); r.fail = t2.done && hp1 - S.hp === Math.round(Math.round(G.maxHp() * 0.12) * D.DUN_TRAP.darkHurt); /* DEV-DUN-d：摸黑 ×darkHurt */
    return r;`);
  check('[4b.1] 拆除成功率＝clamp(0.5＋探幽×0.01, 0.5, 0.9)', ds.p0 === 0.5 && Math.abs(ds.p30 - 0.8) < 1e-9 && ds.p80 === 0.9, ds);
  check('[4b.1] 拆：3 步（15 分鐘），成功就沒了、給探幽熟練；失敗照觸發', ds.ok && ds.fail, ds);

  // ================= 4b.2 寶箱 =================
  const ch = await ev(page, `const r = {}; U(); const c = room('chest', 1, 0, { lock: false, silver: 9, eq: 'blue', mat: null }); DU.go(1, 0); K.emit();
    r.btn = document.querySelector('[data-testid=dun-chest-btn]') && document.querySelector('[data-testid=dun-chest-btn]').innerText; const s0 = S.silver, t0 = S.t;
    DU.chest(); r.open = { dt: S.t - t0, silver: S.silver - s0, eq: S.pack.filter((x) => x && x.k === 'eq').length, done: c.done, run: R().run.silver };
    // 上鎖：撬 6 步；徒手 0.55＋(膂力−10)×0.02，帶礦鎬 0.85；上限 0.95
    S.attr.li = 10; r.p = [DU.pickP()]; K.addItem({ k: 'pickaxe', n: 1 }); r.p.push(DU.pickP()); S.attr.li = 30; r.p.push(DU.pickP()); S.attr.li = 10;
    U(); const c2 = room('chest', 1, 0, { lock: true, silver: 7, eq: null, mat: ['ore_fe', 1] }); DU.go(1, 0); const hp0 = S.hp, t1 = S.t;
    let un = stubW(0.99); DU.chest(); un(); r.fail = { dt: S.t - t1, done: c2.done, hurt: S.hp < hp0 || S.fat > 1.5, log: last(2) };
    un = stubW(0); const s1 = S.silver; DU.chest(); un(); r.pick = { done: c2.done, silver: S.silver - s1, ore: G._k.countItem('ore_fe') };
    return r;`);
  check('[4b.2] 無鎖開箱 3 步（15 分鐘）：銀與裝備進行囊、記進本趟、箱子空了', /開箱/.test(ch.btn) && ch.open.dt === 15 && ch.open.silver === 9 && ch.open.eq === 1 && ch.open.done && ch.open.run === 9, ch);
  check('[4b.2] 撬鎖成功率：徒手 0.55、礦鎬 0.85、加膂力、上限 0.95', Math.abs(ch.p[0] - 0.55) < 1e-9 && Math.abs(ch.p[1] - 0.85) < 1e-9 && ch.p[2] === 0.95, ch.p);
  check('[4b.2] 撬鎖 6 步；失敗觸發箱上的機關、箱子還在，可以再撬；撬開拿到材料', ch.fail.dt === 30 && !ch.fail.done && ch.fail.hurt && /機關/.test(ch.fail.log) && ch.pick.done && ch.pick.silver === 7 && ch.pick.ore >= 1, ch);

  const brk = await ev(page, `U(); const c = room('chest', 0, 0, { lock: true, silver: 7, eq: null, mat: null }); const w = mon(['wolf'], 3, 0, { st: 'chase', tgt: [0, 0] }); const t0 = S.t;
    DU.chest(); return { combat: S.scene === 'combat', done: c.done, dt: S.t - t0, log: S.log.slice(-4).map((l) => l.text).join('|') };`);
  check('[AC-DUN-15] 花步數的事做到一半被碰上就中斷：撬到一半狼撲上來，開戰、箱子沒開', brk.combat && !brk.done && brk.dt < 30 && /打斷/.test(brk.log), brk);
  await ev(page, `S.combat = null; at('guyao');`);

  // ================= 4b.5 採集點 =================
  const ga = await ev(page, `U(); const g = room('gather', 1, 0, { kind: 'ore', item: 'ore_fe', left: 2 }); DU.go(1, 0); K.emit(); const t0 = S.t, n0 = K.countItem('ore_fe'), f0 = S.fat, xp0 = S.prof.kuang.xp;
    const btn = document.querySelector('[data-testid=dun-gather-btn]').innerText; DU.gather();
    const r = { btn, dt: S.t - t0, got: K.countItem('ore_fe') - n0, fat: Math.round((S.fat - f0) * 100) / 100, want: Math.round(K.gatherFat('ore') * 2 * 100) / 100, left: g.d.left, xp: S.prof.kuang.xp > xp0 };
    DU.gather(); r.done = g.done && g.d.left === 0 && DU.gather() === false; return r;`);
  check('[4b.5] 挖礦 24 步（2 小時）、疲累照野外、收成與熟練照野外；採完就沒了', /挖礦/.test(ga.btn) && ga.dt === 120 && ga.got >= 1 && Math.abs(ga.fat - ga.want) <= 0.5 && ga.left === 1 && ga.xp && ga.done, ga);

  // ================= 4b.4 休息房 =================
  const rs = await ev(page, `const f = U(); f.rest = [1, 0]; DU.go(1, 0); K.emit(); const r = { btns: ['dun-rest-btn', 'dun-sleep'].every((t) => !!document.querySelector('[data-testid=' + t + ']')), fireBtn0: !!document.querySelector('[data-testid=dun-fire]') };
    S.fat = 30; let t0 = S.t; DU.restAct('rest'); r.rest = { dt: S.t - t0, fat: S.fat };
    K.addItem({ k: 'wood', n: 2 }); K.addItem({ k: 'tinder', n: 1 }); K.emit(); r.fireBtn = !!document.querySelector('[data-testid=dun-fire]');
    t0 = S.t; DU.restAct('fire'); r.fire = { dt: S.t - t0, on: DU.fireOn(f), wood: K.countItem('wood') };
    // 門外有狼在追：睡 8 小時，牠進不來
    const w = mon(['wolf'], 4, 0, { st: 'chase', tgt: [1, 0] }); S.fat = 80; t0 = S.t; DU.restAct('sleep');
    r.sleep = { dt: S.t - t0, fat: Math.round(S.fat), combat: S.scene === 'combat', wolf: pos(w) };
    return r;`);
  check('[4b.4] 休息房：歇腳、睡的鈕；歇腳 12 步（1 小時）疲累 −10（加上走的 +3）', rs.btns && rs.rest.dt === 60 && Math.abs(rs.rest.fat - 23) < 0.01, rs);
  check('[4b.4] 生火：有柴 2、火折子 1 才有鈕；12 步，用掉柴', !rs.fireBtn0 && rs.fireBtn && rs.fire.dt === 60 && rs.fire.on && rs.fire.wood === 0, rs);
  check('[4b.4] 睡 8 小時：疲累大降；門閂上，門外追來的狼進不來、沒開戰', rs.sleep.dt === 480 && rs.sleep.fat < 50 && !rs.sleep.combat && rs.sleep.wolf !== '1,0', rs);

  // ================= 4b.3 事件（10 件） =================
  const e1 = await ev(page, `const r = {}; U(); ev1('bones'); DU.go(1, 0); r.scene = S.scene; r.title = S.event && S.event.dyn.title; K.emit();
    r.panel = !!document.querySelector('[data-testid=event]') && !!document.querySelector('[data-testid=ev-search]');
    const s0 = S.silver, t0 = S.t; let un = stubW(0.05); pick('search'); un(); r.search = { dt: S.t - t0, silver: S.silver - s0, page: K.countItem('gu_page'), rise: F().mons.length, st: F().mons[0] && F().mons[0].st, res: S.event && S.event.result };
    done(); r.back = S.scene === 'dungeon' && F().rooms[0].done; return r;`);
  check('[4b.3] 走進事件房：用現有事件面板開出這一件（遺骸）', e1.scene === 'event' && e1.title === '遺骸' && e1.panel, e1);
  check('[4b.3] 遺骸：搜身 6 步，銀 3–10、古方殘頁 10%；窯主題 25% 屍變（旁邊冒出一群在追你的窯屍）；了結後回網格', e1.search.dt === 30 && e1.search.silver === 3 && e1.search.page === 1 && e1.search.rise === 1 && e1.search.st === 'chase' && /窯屍/.test(e1.search.res) && e1.back, e1);

  const e2 = await ev(page, `const r = {}; U(); ev1('picker'); DU.go(1, 0); const w = mon(['wolf'], 6, 2); const s0 = DU.senseOf(R(), w); pick('take'); done(); r.sense = DU.senseOf(R(), w) - s0;
    const fv0 = window.SHL_FAVOR.of('shigu'); DU.go(0, 0); DU.out(); r.favor = window.SHL_FAVOR.of('shigu') - fv0; r.escort = R().escort;
    U(); ev1('seep'); DU.go(1, 0); S.fat = 20; pick('drink'); r.seep = S.fat; done();
    U(); ev1('oldfire'); DU.go(1, 0); S.fat = 20; let t0 = S.t; pick('rest'); r.rest = { dt: S.t - t0, fat: S.fat }; done();
    U(); ev1('oldfire'); DU.go(1, 0); const w0 = K.countItem('wood'); pick('dig'); r.dig = K.countItem('wood') - w0; done();
    return r;`);
  check('[4b.3] 撿骨人：帶他走感知 +1；從樓梯帶出去撿骨師好感 +2', e2.sense === 1 && e2.favor === 2 && e2.escort === false, e2);
  check('[4b.3] 滲水：喝了疲累 −5（走一步 +0.25）', Math.abs(e2.seep - 15.25) <= 0.5, e2.seep);
  check('[4b.3] 舊營火：歇 6 步疲累 −6；翻灰燼得柴 ×2', e2.rest.dt === 30 && Math.abs(e2.rest.fat - 15.75) <= 0.5 && e2.dig === 2, e2);

  const e3 = await ev(page, `const r = {}; U(); ev1('wall', { wall: [1, 1], mon: ['corpse'] }); DU.go(1, 0); pick('knock'); done();
    const f = F(); r.wall = { open: f.cell[f.w + 1] === '2', linked: DU.idx && GEN.adj(f, 1).includes(f.w + 1), chest: !!f.rooms.find((q) => q.k === 'chest' && q.x === 1 && q.y === 1), mon: !!DU.monAt(f, f.w + 1) };
    U(); ev1('pack'); DU.go(1, 0); const n0 = S.pack.filter(Boolean).length; pick('open'); r.pack = S.pack.filter(Boolean).length > n0; done();
    U(); ev1('marks'); DU.go(1, 0); const c0 = S.codex.length; pick('look'); r.marks = S.codex.length - c0; done();
    U(); ev1('altar'); DU.go(1, 0); r.offNoIncense = S.event.dyn.opts.find((o) => o.k === 'incense').off; pick('incense'); r.stillOpen = !S.event.result; done();
    U(); ev1('altar'); K.addItem({ k: 'incense', n: 1 }); DU.go(1, 0); pick('incense'); r.blessed = R().blessed === true && K.countItem('incense') === 0; done();
    mon(['corpse'], 2, 0); DU.go(2, 0); r.stag = S.combat && S.combat.enemies[0].sb === true; r.blessed2 = R().blessed; S.combat = null; at('guyao');
    U(); ev1('altar'); const w = mon(['wolf'], 6, 2); DU.go(1, 0); const s0 = S.silver; let un = stubW(0); pick('take'); un(); r.take = { silver: S.silver - s0, st: w.st }; done();
    U(); ev1('echo'); const w2 = mon(['wolf'], 6, 2); f.seen = '0'.repeat(f.seen.length); DU.go(1, 0); pick('follow'); r.echo = { seen: F().seen === F().cell.split('').map((c) => (c === '0' ? '0' : '1')).join(''), st: w2.st }; done();
    return r;`);
  check('[4b.3] 牆後的動靜：敲 1 步，旁邊的實牆打通、裡面一個箱子；生成時定了有怪，就有一群守在那裡', e3.wall.open && e3.wall.linked && e3.wall.chest && e3.wall.mon, e3.wall);
  check('[4b.3] 遺落的行囊：打開有東西；壁上刻痕：細看給見聞一條', e3.pack && e3.marks === 1, e3);
  check('[4b.3] 供桌：沒有線香就不能上香；上香＝下一場對方開場站不穩（規格的會心 +10% 見回報）；拿供品銀 8–15、這一層的怪都追你', e3.offNoIncense && e3.stillOpen && e3.blessed && e3.stag && e3.blessed2 === false && e3.take.silver === 8 && e3.take.st === 'chase', e3);
  check('[4b.3] 回聲：循聲 3 步，這一層的格都算見過、所有怪群往你來', e3.echo.seen && e3.echo.st === 'chase', e3.echo);

  const e4 = await ev(page, `const r = {}; U(); const q = ev1('bridge'); DU.go(1, 0); const hp0 = S.hp; S.attr.shen = 10; let un = stubW(0.99); pick('jump'); un();
    r.fail = { hp: hp0 - S.hp, want: Math.round(G.maxHp() * 0.1), at: [R().at.x, R().at.y].join(), done: q.done }; done();
    DU.go(1, 0); r.reopen = S.scene === 'event'; un = stubW(0); pick('jump'); un(); r.made = q.done && [R().at.x, R().at.y].join() === '1,0'; done();
    // 不碰：留著，站在這格有鈕可以再開
    U(); const q2 = ev1('seep'); DU.go(1, 0); pick('leave'); done(); K.emit(); r.keep = !q2.done && !!document.querySelector('[data-testid=dun-event-btn]'); r.reBtn = DU.eventHere() && S.scene === 'event'; pick('leave'); done();
    // 花步數的選項被打斷：事件留著
    U(); const q3 = ev1('marks'); mon(['wolf'], 4, 0, { st: 'chase', tgt: [1, 0] }); DU.go(1, 0); pick('look'); r.broke = S.scene === 'combat' && !q3.done; S.combat = null; at('guyao');
    r.all = Object.keys(D.DUN_EVENTS).length === 10 && Object.values(D.DUN_EVENTS).every((e) => e.tier === 's');
    return r;`);
  check('[4b.3] 斷橋：跳失敗生命 −10% 上限、退回原格；再走進去再問一次，跳過了才了結', e4.fail.hp === e4.fail.want && e4.fail.at === '0,0' && !e4.fail.done && e4.reopen && e4.made, e4);
  check('[4b.3] 「不碰」的事件留著，站在那一格有鈕可以再開；花步數的選項被碰上就中斷、事件留著', e4.keep && e4.reBtn && e4.broke, e4);
  check('[4b.3] 第一批 10 件都在，格式是小事件（tier s）', e4.all, e4);

  // ================= 菁英 =================
  const el = await ev(page, `U(); const m = mon(['corpse'], 1, 0, { elite: true }); K.emit(); const badge = !!document.querySelector('[data-testid=dun-elite]');
    const base = D.ENEMIES.corpse; DU.go(1, 0); const e = S.combat.enemies[0]; const r = { badge, elite: S.combat.ctx.elite, hp: e.max, want: Math.round(base.hp * 1.5), dmg: e.dmgMul };
    const s0 = S.silver, eq0 = S.pack.filter((x) => x && x.k === 'eq').length; S.combat.enemies.forEach((x) => (x.hp = 0)); G._debug.victory(); G.lootDone(); r.loot = S.pack.filter((x) => x && x.k === 'eq').length - eq0; r.silver = S.silver - s0;
    return r;`);
  check('[3.3] 菁英：格子上有「精」；開戰生命 ×1.5、傷害 ×1.2', el.badge && el.elite && el.hp === el.want && Math.abs(el.dmg - 1.2) < 1e-9, el);
  check('[7.1] 菁英掉得比較好：必掉一件裝備（高一級的表）、銀 ×2（古窯第 1 層甲1：3–5 ×2）', el.loot === 1 && el.silver >= 6, el);

  // ================= 5.6 回程卷軸、回程術接口；提燈與卷軸上架 =================
  const sc = await ev(page, `const r = {}; at('huiyao'); const rows = (b) => (S.shops[b] || []).map((x) => x.it.k + ':' + x.price + ':' + x.stock);
    r.hy = rows('hy_market').filter((x) => /lantern|scroll_back/.test(x)); r.dy = rows('dy_market').filter((x) => /lantern|scroll_back/.test(x)); r.sg = rows('sg_tent').filter((x) => /scroll_back/.test(x));
    // 讀卷軸：在一般格、2 步、扣 1 份、到地城外，這一趟拿到的留著
    U(); K.addItem({ k: 'scroll_back', n: 2 }); DU.go(1, 0); K.emit(); r.btn = !!document.querySelector('[data-testid=dun-scroll]'); r.recallBtn = !!document.querySelector('[data-testid=dun-recall]');
    R().run.silver = 40; const s0 = S.silver, t0 = S.t; DU.scroll(); r.read = { dt: S.t - t0, out: R().at === null, left: K.countItem('scroll_back'), silver: S.silver === s0, door: !!document.querySelector('[data-testid=dun-door]') };
    // 被打斷：狼撲上來，卷軸不消耗
    U(); K.addItem({ k: 'scroll_back', n: 1 }); mon(['wolf'], 3, 0, { st: 'chase', tgt: [0, 0] }); const n0 = K.countItem('scroll_back'); DU.scroll();
    r.brk = { combat: S.scene === 'combat', kept: K.countItem('scroll_back') === n0, inside: !!R().at }; S.combat = null; at('guyao');
    // channel 可以直接呼叫；回程術：魔法包有 dunRecall 才出現，12 步
    U(); let d = 0, b = 0; r.ch = DU.channel(3, () => d++, () => b++) && d === 1 && b === 0 && F().t === 3;
    mon(['wolf'], 2, 0, { st: 'chase', tgt: [0, 0] }); r.chBreak = DU.channel(5, () => d++, () => b++) === false && b === 1 && d === 1; S.combat = null; at('guyao');
    r.noMagic = !window.SHL_MAGIC || typeof window.SHL_MAGIC.dunRecall !== 'function';
    U(); const M0 = window.SHL_MAGIC; let paid = 0; window.SHL_MAGIC = Object.assign({}, M0 || {}, { dunRecall: () => { paid++; return true; } }); K.emit();
    r.recallBtn2 = !!document.querySelector('[data-testid=dun-recall]'); const t1 = S.t; DU.recall(); r.recall = { dt: S.t - t1, out: R().at === null, paid };
    if (M0) window.SHL_MAGIC = M0; else delete window.SHL_MAGIC;
    r.lightSpell = typeof DU.lightSpell === 'function';
    return r;`);
  check('[5.6 E5] 回程卷軸 60 兩：天星分號、撿骨師的棚子每日各 1 份；提燈 24 兩上架天星分號、天星關市（UIC-T1：這支跑到第 51 日，天星分號掌櫃已離開、夥計代理＝降級，提燈 floor(2×0.7)＝1）', sc.hy.join() === 'lantern:24:1,scroll_back:60:1' && sc.dy.join() === 'lantern:24:2' && sc.sg.join() === 'scroll_back:60:1', sc);
  check('[AC-DUN-6] 回程卷軸在一般格也能讀：2 步（10 分鐘）、扣 1 份、回到地城外，銀與東西都留著', sc.btn && sc.read.dt === 10 && sc.read.out && sc.read.left === 1 && sc.read.silver && sc.read.door, sc.read);
  check('[AC-DUN-6] 念到一半被碰上：打斷、開戰、卷軸不消耗', sc.brk.combat && sc.brk.kept && sc.brk.inside, sc.brk);
  check('[AC-DUN-19] DUN.channel(n, onDone, onBreak) 可以直接呼叫：做完呼叫 onDone，被碰上呼叫 onBreak', sc.ch && sc.chBreak, sc);
  check('[AC-DUN-19] 沒有魔法時沒有回程術的鈕；魔法包提供 dunRecall 才出現，吟唱 12 步回到外頭；照明術接口還在', sc.noMagic && !sc.recallBtn && sc.recallBtn2 && sc.recall.dt === 60 && sc.recall.out && sc.recall.paid === 1 && sc.lightSpell, sc);

  // ================= 畫面：真的一層（古窯第 2 層，有菁英與休息房的那一輪） =================
  const ui = await ev(page, `reset(); let d = 60; for (; d < 160; d++) { S.dun = {}; T(d, 8); S.loc = 'guyao'; DU.enter('guyao'); const f = DU.floorOf('guyao', 1); if (f.rest && f.mons.some((m) => m.elite)) break; }
    at('guyao'); DU.start(); const r = R(); const f0 = F(); f0.seen = f0.cell.split('').map((c) => (c === '0' ? '0' : '1')).join('');
    DU.floorOf('guyao', 1); r.at = { f: 1, x: r.floors[1].up[0], y: r.floors[1].up[1] }; const f = F(); f.seen = f.cell.split('').map((c) => (c === '0' ? '0' : '1')).join('');
    f.traps.forEach((t) => (t.found = true)); K.addItem({ k: 'scroll_back', n: 1 }); K.addItem({ k: 'lantern', n: 1 }); K.addItem({ k: 'veg_oil', n: 2 }); DU.light(); K.emit(); return d;`);
  await shot(page, 'devdunc-01-floor-content.png');
  const ui2 = await ev(page, `const f = F(), c = f.rooms.find((q) => q.k === 'chest'); R().at.x = c.x; R().at.y = c.y; c.d.lock = true; const m = f.mons.find((x) => x.x === c.x && x.y === c.y); if (m) f.mons = f.mons.filter((x) => x !== m); K.emit();
    return { btn: !!document.querySelector('[data-testid=dun-chest-btn]') };`);
  check('[10.1] 站在上鎖的箱子上：目前格有「撬鎖」鈕', ui2.btn, ui2);
  await shot(page, 'devdunc-02-chest.png');
  await ev(page, `const f = F(); f.rest = f.rest || [R().at.x, R().at.y]; R().at.x = f.rest[0]; R().at.y = f.rest[1]; K.addItem({ k: 'wood', n: 2 }); K.addItem({ k: 'tinder', n: 1 }); K.addItem({ k: 'meat', n: 1 }); K.addItem({ k: 'trap', n: 1 }); K.emit();`);
  await shot(page, 'devdunc-03-rest-room.png');
  await ev(page, `U(); ev1('altar'); DU.go(1, 0);`);
  await shot(page, 'devdunc-04-event.png');
  await ev(page, `G.eventChoose('leave'); G.eventDone(); U(); trap('rock', 2, 0, { found: true, rolled: true }); DU.go(1, 0); K.emit();`);
  await shot(page, 'devdunc-05-trap.png');
  // 實機點按：點格子走進陷阱旁、點「拆」
  const t0 = await ev(page, `return S.t;`);
  await page.click('[data-testid=dun-disarm]');
  const clk = await ev(page, `return { dt: S.t - ${t0}, done: F().traps[0].done };`);
  check('[10.1] 實機點「拆」：花 15 分鐘，陷阱了結', clk.dt === 15 && clk.done, clk);
  check('[10.1] 畫面情境找得到（有菁英、有休息房的一輪）', ui < 160, ui);

  check('頁面沒有 console 錯誤', errs.length === 0, errs.slice(0, 3));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})();
