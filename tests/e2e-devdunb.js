/* 《山海錄》DEV-DUN-b 地城的明雷與照明 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devdunb.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devdunb-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-DUN.md 第 13 節屬於 DEV-DUN-b 的條目：AC-DUN-8（明雷）、9（先手）、10（你能做的事）、11（照明，絆索歸 0 屬 c）、
 *   12（自動走被追就停）、13（同一輪再進：死的不回來、活的回原位）、2（巡邏路線可重現）；加上 4.3 戰鬥的聲音、4.5 撤退後愣住、5.2 提燈上架、版面。
 * 大部分情境把第一層換成一張固定的 U 形圖（測試自己畫）：上排 (0..6,0)、右欄 (6,1)、下排 (0..6,2)，只在右邊相通。
 *   你站在 (0,0)；(x,0) 離你 x 步、(6,1) 7 步、(x,2) 14−x 步，但 (x,2) 跟你直線只差 2 格（牆擋得住眼睛，擋不住聲音）。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devdunb-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
// 版面稽核（同 tests/e2e-devdun.js）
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
      // 格子裡的角標、件數本來就疊在圖示上
      if (a.el.closest('.dunc') && b.el.closest('.dunc') && a.el.closest('.dunc') === b.el.closest('.dunc')) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 2 && w * h > 4) out.overlaps.push([a.t, b.t]);
    }
    // 目前格的按鈕都在目前格裡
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
  + 'const reset = () => { S.combat = null; S.event = null; S.overlay = null; S.loot = null; S.hp = G.maxHp(); S.food = 90; S.fat = 0; S.cold = 0; S.silver = 300; S.dun = {}; S.prof.tanyou.lv = 0; };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; S.loot = null; K.enterNode(loc); K.commit(); };'
  + 'const R = () => S.dun.guyao; const F = () => R().floors[R().at.f];'
  // 進古窯第一層，換成 U 形圖、清空怪群與記號、人站 (0,0)、這層的步數歸 0、摸黑
  + 'const U = () => { reset(); T(50, 8); at("guyao"); DU.start(); const f = F(), w = f.w; const cell = new Array(w * f.h).fill("0"), link = new Array(w * f.h).fill(0);'
  + '  for (let x = 0; x < w; x++) { cell[x] = "2"; cell[2 * w + x] = "2"; if (x < w - 1) { link[x] |= 1; link[2 * w + x] |= 1; } }'
  + '  cell[2 * w - 1] = "2"; link[w - 1] |= 2; link[2 * w - 1] |= 2;'
  + '  f.cell = cell.join(""); f.link = link; f.seen = cell.map((c) => (c === "0" ? "0" : "1")).join(""); f.up = [0, 0]; f.down = [0, 2]; f.boss = null; f.next = null;'
  + '  f.mons = []; f.marks = []; f.traps = []; f.rooms = []; f.heard = null; f.rest = null; f.t = 0; R().at.x = 0; R().at.y = 0; R().light = { lit: false, lantern: 0, torch: 0, spell: 0 }; K.emit(); return f; };'
  + 'const mon = (foes, x, y, o) => { const m = Object.assign({ g: 50 + F().mons.length, foes, hp: null, x, y, home: [x, y], mode: "guard", route: null, ri: 0, st: "home", tgt: null, lost: 0, wait: 0, elite: false, boss: false }, o || {}); F().mons.push(m); return m; };'
  + 'const lit = () => { R().light = { lit: true, lantern: 48, torch: 0, spell: 0 }; };'
  + 'const pos = (m) => m.x + "," + m.y;'
  + 'const win = () => { S.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); G.lootDone(); };'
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

  // ================= AC-DUN-8 明雷：你不動牠不動；每步每群動一次；快慢 =================
  const a8 = await ev(page, `U(); const w = mon(['wolf'], 5, 0); const p0 = pos(w);
    K.emit(); G._debug.passTime(2); K.emit(); const r = { still: pos(w) === p0 && F().t === 0 };
    // 快（狼）、常（山豬）、慢（窯屍）：放在下排 (6,2)、往原位 (0,2) 回家，你在 (0,0) 摸黑（離牠們 8 步以上，感知不到）
    const run = (e) => { U(); const m = mon([e], 6, 2, { home: [0, 2], st: 'back' }); const xs = []; for (let i = 0; i < 4; i++) { DU.wait(); xs.push(m.x); } return xs.join(); };
    r.fast = run('wolf'); r.norm = run('boar'); r.slow = run('corpse');
    r.mv = [DU.mvOf({ foes: ['corpse', 'wolf'] }), DU.mvOf({ foes: ['wolf', 'bug'] })];
    return r;`);
  check('[AC-DUN-8] 你不動怪物就不動：畫面重畫、外頭的時間過了，牠都還在原地', a8.still, a8);
  check('[AC-DUN-8] 快的（狼）每步 1 格、每 2 步多 1 格：4 步走 6 格', a8.fast === '5,3,2,0', a8.fast);
  check('[AC-DUN-8] 常的（山豬）每步 1 格；慢的（窯屍）每 2 步 1 格', a8.norm === '5,4,3,2' && a8.slow === '6,5,5,4', a8);
  check('[4.2] 兩隻一群的移動用比較慢的那隻（窯屍＋狼＝慢）', a8.mv.join() === 'slow,fast', a8.mv);

  // ================= 4.3 感知的四項 =================
  // DEV-DUN-c（2026-11-30 依製作人決定調整）：熄燈時還沒盯上你的怪另有減項，這四項量的是已經在追你的怪（不受那條影響）
  const a43 = await ev(page, `U(); const ch = { st: 'chase', tgt: [0, 0] }; const w = mon(['wolf'], 6, 2, ch), c = mon(['corpse'], 5, 2, ch), b = mon(['boar'], 4, 2, ch), s = () => [DU.senseOf(R(), w), DU.senseOf(R(), c), DU.senseOf(R(), b)].join();
    const r = { dark: s() }; lit(); r.lit = s();
    const lb = K.loadBand; K.loadBand = () => ({ id: 'heavy' }); r.heavy = s(); /* 亮著＋沉重 */ K.loadBand = lb;
    R().light.lit = false; S.prof.tanyou.lv = 50; r.quiet = s(); S.prof.tanyou.lv = 0;
    const ov0 = D.DUN_MON.over.corpse; D.DUN_MON.over.corpse = Object.assign({}, ov0, { sense: 0 }); r.min = DU.senseOf(R(), c); D.DUN_MON.over.corpse = ov0; // 窯屍在資料裡已有覆寫（地城裡當慢的），測完放回去
    [w, c, b].forEach((m) => { m.st = 'home'; m.tgt = null; }); r.darkHome = s(); lit(); r.litHome = s(); R().light.lit = false;
    return r;`);
  check('[4.2] 感知預設：狼（野獸）4、窯屍（慢）2、山豬（野獸）4', a43.dark === '4,2,4', a43);
  check('[AC-DUN-8] 感知照 4.3：亮著 +1、沉重以上 +1、探幽 50 −1、最少 1', a43.lit === '5,3,5' && a43.heavy === '6,4,6' && a43.quiet === '3,1,3' && a43.min === 1, a43);
  check('[4.3 調整] 熄燈時還沒盯上你的怪感知再 −3、最低 0（狼、山豬 1，窯屍 0）；點著燈或已經在追的不受影響', a43.darkHome === '1,0,1' && a43.litHome === '5,3,5', a43);

  // ================= 4.2 行為：預設的守點／巡邏；巡邏路線（可重現） =================
  const ap = await ev(page, `const r = { mode: ['wolf', 'bug', 'boar', 'leech', 'corpse', 'bandit', 'deserter'].map((e) => DU.modeOf([e])).join() };
    // 真生成：古窯第一層的池子（窯屍／狼狼／窯屍＋毒蟲），掃 300 層，狼群一定巡邏（或 4 步內不到 2 間房改守點）
    const o = { w: 7, h: 4, open: 0.6, loop: 0.08, minMain: 6, pool: [['wolf', 'wolf']], nMon: 2, minFromUp: 3, boss: null, next: false, modeOf: DU.modeOf };
    let pat = 0, bad = 0, same = 0;
    for (let s = 0; s < 300; s++) {
      const f = GEN.gen(o, (i) => K.wrnd('tp', s, i)), f2 = GEN.gen(o, (i) => K.wrnd('tp', s, i));
      if (JSON.stringify(f.mons) === JSON.stringify(f2.mons)) same++;
      f.mons.forEach((m) => { if (m.mode !== 'patrol') return; pat++;
        const d = GEN.bfs(f, m.y * f.w + m.x), ok = m.route.length >= 3 && m.route.length <= 4 && m.route[0].join() === m.home.join()
          && m.route.slice(1).every((p) => { const k = p[1] * f.w + p[0]; return f.cell[k] === '2' && d[k] > 0 && d[k] <= 4; });
        if (!ok) bad++; });
    }
    r.pat = pat; r.bad = bad; r.same = same;
    // 不給 modeOf（DEV-DUN-a 的呼叫法）：一律守點，格局與怪群位置跟給了一樣（路線最後才擲）
    const g1 = GEN.gen(o, (i) => K.wrnd('tp', 1, i)), g0 = GEN.gen(Object.assign({}, o, { modeOf: null }), (i) => K.wrnd('tp', 1, i));
    r.layoutSame = g1.cell === g0.cell && JSON.stringify(g1.mons.map((m) => [m.x, m.y, m.foes])) === JSON.stringify(g0.mons.map((m) => [m.x, m.y, m.foes])) && g0.mons.every((m) => m.mode === 'guard');
    // 巡邏照路線走：下排 (6,2)→(4,2)→回 (6,2)
    U(); const w = mon(['wolf'], 6, 2, { mode: 'patrol', route: [[6, 2], [4, 2]], ri: 1 }); const xs = [];
    for (let i = 0; i < 6; i++) { DU.wait(); xs.push(pos(w)); }
    r.walk = xs; r.st = w.st;
    return r;`);
  check('[4.2] 預設行為照表：狼、毒蟲、劫匪、逃兵巡邏；山豬、沼蛭、窯屍守點', ap.mode === 'patrol,patrol,guard,guard,guard,patrol,patrol', ap.mode);
  check('[3.2 7.6] 巡邏路線：從原位出發，經過 4 步內 2–3 間房（300 層的狼群全部合格）', ap.pat > 100 && ap.bad === 0, ap);
  check('[AC-DUN-2] 同一個種子，怪群與巡邏路線完全一樣；路線放在最後擲，不動格局與怪群位置', ap.same === 300 && ap.layoutSame, ap);
  check('[4.4] 巡邏：沿路線來回走（(6,2)↔(4,2)，快的每 2 步多走 1 格），沒發現你就一直巡', ap.walk.includes('4,2') && ap.walk.includes('6,2') && ap.walk.join('|') === '5,2|5,2|6,2|4,2|5,2|5,2' && ap.st === 'home', ap);

  // ================= 4.4 追擊、追丟回家；休息房的門 =================
  const a44 = await ev(page, `U(); lit(); const w = mon(['wolf'], 4, 0); DU.wait(); /* DEV-DUN-c：熄燈時沒盯上你的狼只感知 1 格，這裡點著燈量 */ const r = { st1: w.st, tgt: w.tgt && w.tgt.join() };
    // 門：你站在休息房（(0,0) 當休息房），牠追到門外 (1,0) 就進不來、感知不到你，找 4 步後回家
    U(); F().rest = [0, 0]; const v = mon(['wolf'], 3, 0, { st: 'chase', tgt: [1, 0] }); const seq = [];
    for (let i = 0; i < 9; i++) { DU.wait(); seq.push(v.st + '@' + pos(v)); }
    r.seq = seq; r.combat = !!S.combat; r.home = pos(v);
    return r;`);
  check('[4.4] 守點的狼感知到你（4 步內）就追擊，目標是你的格', a44.st1 === 'chase' && a44.tgt === '0,0', a44);
  check('[4.6] 休息房的門：牠進不來、門外感知不到你；追到那格再找 4 步就回家', !a44.combat && !a44.seq.some((x) => /@0,0/.test(x)) && a44.seq.some((x) => /^back/.test(x)) && a44.home === '3,0', a44);
  // 一般的追丟：你走遠了（熄燈、狼感知 4）
  const lost = await ev(page, `U(); const c = mon(['boar'], 5, 2, { st: 'chase', tgt: [6, 1] }); const seq = [];
    for (let i = 0; i < 8; i++) { DU.wait(); seq.push(c.st); } return { seq, at: pos(c) };`);
  check('[AC-DUN-8] 追擊：到了最後感知到你的那格還感知不到你，再找 4 步就回家', lost.seq.indexOf('back') >= 4 && lost.seq.indexOf('back') <= 5 && /back|home/.test(lost.seq[7]), lost);

  // ================= AC-DUN-9 先手的五種情況 =================
  const a9 = await ev(page, `const r = {};
    U(); mon(['corpse'], 1, 0); DU.go(1, 0); r.stun = [S.combat.ctx.open, S.combat.stun];
    U(); mon(['corpse'], 1, 0, { st: 'chase', tgt: [0, 0] }); DU.go(1, 0); r.chase = [S.combat.ctx.open, S.combat.stun];
    U(); mon(['corpse_king'], 1, 0, { boss: true, mode: 'boss' }); DU.go(1, 0); r.boss = [S.combat.ctx.open, S.combat.stun];
    // 牠走進你的格、前一步看得到（點燈、視野 3）：一般開場
    U(); lit(); mon(['wolf'], 2, 0); DU.wait(); DU.wait(); r.seen = [S.combat && S.combat.ctx.open, S.combat && S.combat.stun, S.combat && S.combat.atb.you.b];
    // 前一步看不到（摸黑、視野 1）：快的狼一步走兩格撲上來＝被伏擊（你的條 0）
    U(); mon(['wolf'], 3, 0, { st: 'chase', tgt: [0, 0] }); DU.wait(); r.mid = pos(F().mons[0]); /* DEV-DUN-c：熄燈時沒盯上你的狼摸不到你，改成牠已經在黑暗裡追你 */ DU.wait(); r.amb = [S.combat && S.combat.ctx.open]; r.ambLog = S.log.slice(-6).map((x) => x.text).join('｜');
    S.combat = null; return r;`);
  check('[AC-DUN-9] 你走進沒發現你的怪群＝你先手（stun 1）', a9.stun.join() === 'stun,1', a9.stun);
  check('[AC-DUN-9] 你走進正在追你的怪群＝一般開場；走進王房＝一般開場', a9.chase.join() === 'normal,0' && a9.boss.join() === 'normal,0', a9);
  check('[AC-DUN-9] 怪群走進你的格、前一步在你視野裡＝一般開場（你的條照常 100）', a9.seen[0] === 'seen' && a9.seen[1] === 0 && a9.seen[2] === 100, a9.seen);
  check('[AC-DUN-9] 怪群從你視野外撲上來＝被伏擊（startCombat ambush：牠先出手），日誌寫出來', a9.mid === '2,0' && a9.amb[0] === 'ambush' && /從暗處撲了上來[\s\S]*灰髯狼/.test(a9.ambLog), a9);
  // 整個地城沒有遇怪的擲骰：怪物回合與開戰的程式碼裡沒有 rnd
  const src = fs.readFileSync(path.join(ROOT, 'js/dun.js'), 'utf8');
  const turn = src.slice(src.indexOf('// ================= 怪物回合'), src.indexOf('// 撤退過的怪群'));
  check('[AC-DUN-9] 怪物回合、先手判定沒有擲骰（grep 不到 rnd）', turn.length > 1000 && !/rnd|random/i.test(turn), turn.length);

  // ================= 4.3 戰鬥的聲音；4.5 撤退後愣住 1 步再追 =================
  const an = await ev(page, `U(); mon(['corpse'], 1, 0); const b = mon(['boar'], 4, 0), c2 = mon(['corpse'], 6, 1);
    DU.go(1, 0); win(); const r = { boar: b.st + ':' + (b.tgt && b.tgt.join()), far: c2.st };
    U(); const m = mon(['corpse'], 1, 0); DU.go(1, 0); let n = 0; while (S.scene === 'combat' && n++ < 40) { S.hp = G.maxHp(); G.combatAction('retreat'); }
    r.back = [R().at.x, R().at.y].join(); r.dazed = m.st; DU.wait(); r.after = m.st;
    return r;`);
  check('[4.3] 打完一場，3 步內的怪群往那一格過來看（追擊），4 步外的不動', an.boar === 'chase:1,0' && an.far === 'home', an);
  check('[4.5] 撤退：回前一格；那一群愣住 1 步，然後追擊', an.back === '0,0' && an.dazed === 'dazed' && an.after === 'chase', an);

  // ================= AC-DUN-10 你能做的事 =================
  const a10 = await ev(page, `const r = {};
    // 等：1 步 5 分鐘，怪物照動
    U(); const w = mon(['boar'], 6, 2, { home: [0, 2], st: 'back' }); let t0 = S.t; DU.wait(); r.wait = [S.t - t0, w.x];
    // 丟生肉：1 步，扣一塊，記號在你腳下
    U(); K.addItem({ k: 'meat', n: 2 }); let n0 = K.countItem('meat'); t0 = S.t; DU.drop('meat'); r.meat = [S.t - t0, n0 - K.countItem('meat'), JSON.stringify(F().marks)];
    // 引開：肉在 (3,2)；狼在 (6,2)（肉在牠的感知 4＋2 內）先去吃 6 步、吃完回家；窯屍不吃
    U(); F().marks.push({ x: 3, y: 2, k: 'meat' }); const wf = mon(['wolf'], 6, 2); const seq = []; for (let i = 0; i < 10; i++) { DU.wait(); seq.push(wf.st + '@' + pos(wf)); }
    r.lure = seq; r.meatLeft = F().marks.length;
    U(); F().marks.push({ x: 3, y: 2, k: 'meat' }); const cf = mon(['corpse'], 5, 2); for (let i = 0; i < 4; i++) DU.wait(); r.corpse = cf.st + '@' + pos(cf) + ':' + F().marks.length;
    // 下夾子：3 步，扣一個
    U(); K.addItem({ k: 'trap', n: 1 }); n0 = K.countItem('trap'); t0 = S.t; DU.drop('trap'); r.trap = [S.t - t0, n0 - K.countItem('trap'), F().marks.map((k) => k.k).join()];
    // 夾住：夾子在 (2,0)，追來的狼踩到，受困 3 步；你趁機走過去＝你先手，牠開場失衡、少 15% 生命
    U(); F().marks.push({ x: 2, y: 0, k: 'trap' }); const wt = mon(['wolf'], 4, 0, { st: 'chase', tgt: [0, 0] }); DU.wait(); /* DEV-DUN-c：改成已經在追你的狼 */ DU.wait(); r.stuck = [wt.st, wt.wait, pos(wt)];
    DU.go(1, 0); r.stuck2 = wt.st; DU.go(2, 0); r.trapFight = S.combat && [S.combat.ctx.open, S.combat.enemies[0].hp, S.combat.enemies[0].max]; r.trapLog = S.log.slice(-4).map((x) => x.text).join('｜');
    S.combat = null; return r;`);
  check('[AC-DUN-10] 等：1 步 5 分鐘，怪物照動一格', a10.wait[0] === 5 && a10.wait[1] === 5, a10.wait);
  check('[AC-DUN-10] 丟生肉：1 步、扣一塊、肉留在你腳下', a10.meat[0] === 5 && a10.meat[1] === 1 && a10.meat[2] === '[{"x":0,"y":0,"k":"meat"}]', a10.meat);
  check('[AC-DUN-10] 生肉引開野獸：狼走去吃、吃 6 步、肉沒了、吃完回家', a10.lure.filter((x) => /^bait/.test(x)).length >= 5 && a10.lure.some((x) => x === 'bait@3,2') && a10.meatLeft === 0 && /^(back|home)/.test(a10.lure[9]), a10.lure);
  check('[4.6] 屍不吃生肉', /^home@5,2:1$/.test(a10.corpse), a10.corpse);
  check('[AC-DUN-10] 下夾子：3 步（15 分鐘）、扣一個、夾子在你腳下', a10.trap[0] === 15 && a10.trap[1] === 1 && a10.trap[2] === 'trap', a10.trap);
  check('[AC-DUN-10] 捕獸夾困住踩到的怪 3 步', a10.stuck[0] === 'stuck' && a10.stuck[1] === 3 && a10.stuck[2] === '2,0' && a10.stuck2 === 'stuck', a10);
  check('[AC-DUN-10] 跟受困的怪開戰：牠開場失衡、少 15% 生命（狼 22→19）', a10.trapFight && a10.trapFight[0] === 'stun' && a10.trapFight[1] === 19 && /站不穩/.test(a10.trapLog), a10);

  // 側耳細聽：牆擋不住聲音
  const al = await ev(page, `U(); mon(['wolf'], 0, 2); mon(['corpse'], 6, 2); const xp0 = S.prof.tanyou.xp + S.prof.tanyou.lv * 1000, t0 = S.t;
    DU.listen(); const r = { t: S.t - t0, heard: F().heard.list.map((q) => q.e).join(), xp: S.prof.tanyou.xp + S.prof.tanyou.lv * 1000 > xp0, hear: DU.hearOf() };
    r.marks = document.querySelectorAll('[data-testid=dun-heard]').length; r.line = (document.querySelector('[data-testid=dun-heardline]') || {}).innerText;
    S.prof.tanyou.lv = 50; r.hear50 = DU.hearOf(); S.prof.tanyou.lv = 0; DU.wait(); r.line2 = document.querySelector('[data-testid=dun-heardline]').innerText;
    return r;`);
  check('[AC-DUN-10] 側耳細聽：1 步，聽到 3 步內的怪群（隔著牆的狼），聽不到 8 格外的窯屍；給探幽熟練', al.t === 5 && al.heard === 'wolf' && al.xp && al.hear === 3 && al.hear50 === 5, al);
  check('[10.1] 聽到的位置在網格上標「？」，右側欄寫「剛才聽到」，之後淡成幾步前', al.marks === 1 && /1 處動靜（0 步前）/.test(al.line) && /1 步前/.test(al.line2), al);
  await shot(page, 'devdunb-04-listen.png');

  // ================= AC-DUN-11 照明 =================
  const a11 = await ev(page, `U(); const r = {}; const hd = () => document.querySelector('[data-testid=dun-light]').innerText;
    r.dark = [DU.lightOf(R()), DU.view(), hd(), !!document.querySelector('[data-testid=dun-light-on]')];
    K.addItem({ k: 'lantern', n: 1 }); K.addItem({ k: 'veg_oil', n: 2 }); K.addItem({ k: 'wood', n: 2 }); K.addItem({ k: 'tinder', n: 2 }); K.emit();
    r.btns = ['dun-light-on', 'dun-torch'].map((t) => !!document.querySelector('[data-testid=' + t + ']'));
    let t0 = S.t; DU.light(); r.lamp = [S.t - t0, DU.lightOf(R()), DU.view(), R().light.lantern, K.countItem('veg_oil'), hd()];
    const f = F(); r.seen3 = f.seen.split('').filter((c, k) => c === '1' && GEN.bfs(f, 0)[k] <= 3).length;
    const w0 = K.countItem('wood'), tn = K.countItem('tinder'); t0 = S.t; DU.torch(); r.torch = [S.t - t0, DU.lightOf(R()), DU.view(), R().light.torch, w0 - K.countItem('wood'), tn - K.countItem('tinder')];
    DU.lightSpell(20); r.cap = DU.lightOf(R()); R().light.spell = 0;
    for (let i = 0; i < 12; i++) DU.wait(); r.torchOut = [R().light.torch, DU.lightOf(R()), R().light.lantern];
    // 油燒乾：還有油就自動添一份；沒油了提燈熄
    R().light.lantern = 1; DU.wait(); r.refill = [R().light.lantern, K.countItem('veg_oil')];
    R().light.lantern = 1; DU.wait(); r.out = [R().light.lantern, DU.lightOf(R()), S.log.slice(-2).map((x) => x.text).join('')];
    // 熄燈：不花步數，照明 0、視野 1、感知 −1；剩下的留著，再點 1 步
    R().light.lantern = 30; R().light.lit = true; const m = mon(['wolf'], 6, 2), s1 = DU.senseOf(R(), m); t0 = S.t; DU.dark(); r.off = [S.t - t0, DU.lightOf(R()), DU.view(), s1 - DU.senseOf(R(), m), R().light.lantern];
    t0 = S.t; DU.light(); r.relight = [S.t - t0, DU.lightOf(R()), R().light.lantern];
    return r;`);
  check('[5.1] 摸黑：照明 0、視野 1，抬頭寫「照明 0・視野 1」；身上沒燈就沒有「點燈」鈕', a11.dark.join() === '0,1,照明 0・視野 1,false', a11.dark);
  check('[5.2] 有提燈與油、柴與火折子：出現「點燈」「點火把」', a11.btns.join() === 'true,true', a11.btns);
  check('[AC-DUN-11] 提燈：1 步、+2（視野 3）、燒一份油 48 步；抬頭「照明 2・視野 3」；點起來就看到 3 步內', a11.lamp.join() === '5,2,3,48,1,照明 2・視野 3' && a11.seen3 === 4, a11);
  check('[AC-DUN-11] 火把：1 步、柴 1＋火折子 1、+1、12 步；提燈＋火把＝3', a11.torch.join() === '5,3,4,12,1,1', a11.torch);
  check('[AC-DUN-11] 上限 3：照明術跟提燈取一個，不疊', a11.cap === 3, a11.cap);
  check('[AC-DUN-11] 火把 12 步燒完：照明回 2', a11.torchOut[0] === 0 && a11.torchOut[1] === 2, a11.torchOut);
  check('[AC-DUN-11] 油燒乾：行囊有油就自動添一份（48 步），沒油了提燈熄、照明 0', a11.refill.join() === '48,0' && a11.out[0] === 0 && a11.out[1] === 0 && /燒乾/.test(a11.out[2]), a11);
  check('[AC-DUN-10] 熄燈：不花時間、照明 0、視野 1、怪物感知 −1（還沒盯上你的再 −3，DEV-DUN-c）；剩下的油留著，再點要 1 步', a11.off.join() === '0,0,1,4,30' && a11.relight.join() === '5,2,30', a11);

  // ================= AC-DUN-12 自動走被追就停 =================
  // DEV-DUN-c：這一條量自動走被追就停，跟熄燈的感知減項無關，先把減項關掉（不然熄燈時沒盯上你的狼只感知 1 格，走到旁邊才發現你、也就看得到牠）
  const a12 = await ev(page, `U(); const M = D.DUN_MON, d0 = [M.darkSub, M.darkBeast]; M.darkSub = M.darkBeast = 0; const w = mon(['wolf'], 6, 1); DU.go(5, 0); M.darkSub = d0[0]; M.darkBeast = d0[1]; return { at: [R().at.x, R().at.y].join(), st: w.st, combat: !!S.combat, log: S.log.slice(-1)[0].text };`);
  check('[AC-DUN-12] 自動走時有怪群開始追你就停下（摸黑看不到牠，日誌寫「黑暗裡有東西追來」）', a12.at === '3,0' && a12.st === 'chase' && !a12.combat && /追來/.test(a12.log), a12);

  // ================= 2026-11-30 依製作人決定調整：熄燈摸上去、剛發現你的那一步不動 =================
  const adj = await ev(page, `const r = {};
    U(); const b = mon(['bandit'], 3, 0); DU.go(1, 0); DU.go(2, 0); r.bandit = [b.st, S.combat ? 1 : 0]; DU.go(3, 0); r.banditOpen = S.combat && [S.combat.ctx.open, S.combat.stun]; S.combat = null;
    U(); const w = mon(['wolf'], 3, 0); DU.go(1, 0); DU.go(2, 0); r.wolf = w.st; DU.go(3, 0); r.wolfOpen = S.combat && S.combat.ctx.open; S.combat = null;
    U(); lit(); const p = mon(['boar'], 3, 0); DU.wait(); r.spot = [p.st, pos(p)]; r.badge = (document.querySelector('[data-testid=dc-3-0] [data-testid=dun-badge]') || {}).innerText; r.side = document.querySelector('[data-testid=dun-side]').innerText;
    DU.wait(); r.next = [p.st, pos(p)];
    return r;`);
  check('[4.5 調整] 熄燈摸到沒發現你的守點怪（劫匪）：走到牠隔壁牠也沒發現，走進去是你先手', adj.bandit.join() === 'home,0' && adj.banditOpen && adj.banditOpen.join() === 'stun,1', adj);
  check('[4.3 調整] 嗅覺型的野獸（狼）熄燈也聞得到隔壁的你：走到旁邊就盯上你，走進去不是先手', adj.wolf === 'chase' && adj.wolfOpen === 'normal', adj);
  check('[4.5 調整] 看得見的怪剛發現你的那一步不動，格子上標「?!」、側欄寫「剛發現你」；下一步才靠近', adj.spot.join() === 'chase,3,0' && adj.badge === '?!' && /剛發現你/.test(adj.side) && adj.next.join() === 'chase,2,0', adj);

  // ================= 畫面：怪群的狀態看得出來；點燈與摸黑對照；被追 =================
  const ui = await ev(page, `reset(); T(51, 8); at('guyao'); DU.start(); const f = F(); f.mons = []; f.marks = []; f.traps = []; f.rooms = []; f.rest = null;
    K.addItem({ k: 'lantern', n: 1 }); K.addItem({ k: 'veg_oil', n: 1 }); K.addItem({ k: 'meat', n: 1 }); K.addItem({ k: 'trap', n: 1 }); K.addItem({ k: 'wood', n: 1 }); K.addItem({ k: 'tinder', n: 1 });
    const here = f.w * R().at.y + R().at.x, d = GEN.bfs(f, here), far = d.findIndex((v) => v === 3), mid = d.findIndex((v) => v === 2);
    const r = { darkN: document.querySelectorAll('.dunc.lit').length };
    window.__farK = far;
    return r;`);
  await shot(page, 'devdunb-01-dark.png');
  const ui2 = await ev(page, `DU.light(); const f = F(); const r = { litN: document.querySelectorAll('.dunc.lit').length };
    const k = window.__farK; if (k >= 0) { const m = { g: 70, foes: ['wolf'], hp: null, x: k % f.w, y: (k / f.w) | 0, home: [k % f.w, (k / f.w) | 0], mode: 'guard', route: null, ri: 0, st: 'chase', tgt: [R().at.x, R().at.y], lost: 0, wait: 0, elite: false, boss: false }; f.mons.push(m); }
    K.emit(); r.badge = (document.querySelector('[data-testid=dun-badge]') || {}).innerText; r.side = document.querySelector('[data-testid=dun-side]').innerText;
    r.btns = Array.from(document.querySelectorAll('[data-testid=dun-cur] button')).map((b) => b.innerText);
    return r;`);
  check('[10.1] 點燈前後：視野裡全亮的格變多（摸黑 ' + ui.darkN + ' → 點燈 ' + ui2.litN + '）', ui2.litN > ui.darkN, { ui, ui2 });
  check('[10.1] 看得出怪群有沒有發現你：格子角標「!」、右側欄「盯上你」', ui2.badge === '!' && /灰髯狼[\s\S]*盯上你/.test(ui2.side), ui2);
  check('[10.1] 目前格的按鈕：等、側耳細聽、熄燈、點火把、丟生肉、下夾子，加撤出', ['等（1 步）', '側耳細聽（1 步）', '熄燈', '點火把（1 步）', '丟生肉（1 步）', '下夾子（3 步）'].every((x) => ui2.btns.includes(x)) && ui2.btns.some((x) => /撤出/.test(x)), ui2.btns);
  await shot(page, 'devdunb-02-lit-chased.png');
  // 實機點按：點「等」「熄燈」
  const t0 = await ev(page, `return S.t;`);
  await page.click('[data-testid=dun-wait]');
  await page.click('[data-testid=dun-dark]');
  const clk = await ev(page, `return { dt: S.t - ${t0}, light: DU.lightOf(R()), relight: !!document.querySelector('[data-testid=dun-light-on]') };`);
  check('[10.1] 實機點「等」花 5 分鐘、點「熄燈」照明歸 0，換成「點燈」鈕', clk.dt === 5 && clk.light === 0 && clk.relight, clk);
  await shot(page, 'devdunb-03-dark-again.png');

  // ================= AC-DUN-13 同一輪再進：死的不回來、活的回原位、忘了你 =================
  const a13 = await ev(page, `U(); mon(['corpse'], 1, 0); const w = mon(['wolf'], 6, 2, { st: 'chase', tgt: [6, 1] }); w.x = 5; w.y = 2;
    DU.go(1, 0); win(); DU.go(0, 0); DU.out(); at('guyao'); DU.start(); const f = F();
    return { n: f.mons.length, w: f.mons[0] && [pos(f.mons[0]), f.mons[0].st, f.mons[0].tgt].join('|') };`);
  check('[AC-DUN-13] 同一輪撤出再進：打死的那群沒回來；活的回到原位、忘了你', a13.n === 1 && a13.w === '6,2|home|', a13);

  // ================= 5.2 提燈（上架由 DEV-DUN-c 跟回程卷軸一起做，驗在 tests/e2e-devdunc.js） =================
  const shop = await ev(page, `const L = D.ITEMS.lantern; return { item: !!L && L.type === 'tool' && L.wt === 2 && L.stack === 1, price: D.PRICES.huiyao.lantern };`);
  check('[5.2] 提燈：工具、重 2、放行囊就能點（不佔裝備格）', shop.item && shop.price === 12, shop);

  check('頁面沒有 console 錯誤', errs.length === 0, errs.slice(0, 3));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : '')); // 跟其他套同一種結尾
  process.exit(fail ? 1 : 0);
})();
