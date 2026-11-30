/* 《山海錄》DEV-DUN-d 現有地城搬遷、掉落重排、傳奇收緊 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devdund.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devdund-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-DUN.md 第 13 節屬於 DEV-DUN-d 的條目：AC-DUN-14（深層）、16（傳奇）、17（古塚）、20（開新地城）、22（截圖）；
 *   加上 6.1–6.2 三級與深層、7.1 掉落層級、7.4 保留的低機率、8.1–8.3 四座搬遷（裂口侵蝕）、舊制刪除、
 *   2026-11-30 依製作人決定調整的「摸黑時陷阱更難察覺、更痛」。
 * 擲骰一律世界擲骰；要固定結果時把 K.wrnd 對 'dunx:' 開頭的標籤換成定值（stubW），測完放回去。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devdund-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
// 版面稽核（同 tests/e2e-devdunc.js）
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

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, DU = window.SHL_DUN, GEN = window.SHL_DUNGEN, GV = window.SHL_GRAVE, L = D.DUN_LOOT; let S = G.state;'
  + 'const T = (d, h) => { S.t = d * 1440 + h * 60; };'
  + 'const reset = () => { S.combat = null; S.event = null; S.overlay = null; S.loot = null; S.hp = G.maxHp(); S.food = 90; S.fat = 0; S.cold = 0; S.corrupt = 0; S.silver = 300; S.dun = {}; S.prof.tanyou.lv = 0; S.pack = S.pack.map(() => null); };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; S.loot = null; S.known[loc] = true; K.enterNode(loc); K.commit(); };'
  // onF(id, f)：站到第 f 層（0 起）入口，整層看得見、沒有陷阱；fightMon(id, m)：站到牠旁邊再走進去開戰
  + 'const onF = (id, f) => { if (!DU.cur()) DU.start(); const r = S.dun[id], F = DU.floorOf(id, f); F.seen = F.seen.replace(/0/g, "1"); F.traps = []; r.at = { f, x: F.up[0], y: F.up[1] }; K.commit(); return F; };'
  + 'const fightMon = (id, m) => { const r = S.dun[id], F = r.floors[r.at.f], k = F.w * m.y + m.x, nb = GEN.adj(F, k)[0]; r.at.x = nb % F.w; r.at.y = (nb / F.w) | 0; DU.go(m.x, m.y); };'
  + 'const nEq = () => S.pack.filter((x) => x && x.k === "eq").length + S.ground.items.filter((x) => x && x.k === "eq").length;'
  + 'const win = () => { const e0 = nEq(); S.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); const it = S.loot && S.loot.items; const sv = S.loot && S.loot.silver; G.lootDone(); return { it, sv, eq: nEq() - e0 }; };'
  + 'const stubW = (v) => { const w0 = K.wrnd; K.wrnd = (t, d, i) => (String(t).startsWith("dunx:") ? v : w0(t, d, i)); return () => { K.wrnd = w0; }; };'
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

  // ================= 8.1 四座搬遷；舊制刪掉 =================
  const a0 = await ev(page, `reset(); T(40, 8); const r = {};
    r.sizes = ['guyao', 'jiku', 'guzhong', 'liekou'].map((id) => D.DUNGEONS[id].size + DU.total(id)).join();
    r.old = typeof G.dungeonDelve === 'undefined' && S.dungeon === undefined;
    r.doors = ['guyao', 'jiku', 'guzhong', 'liekou'].every((id) => { at(id); return !!document.querySelector('[data-testid=dun-door]') && !document.querySelector('[data-testid=btn-delve]') && !document.querySelector('.floor'); });
    // 門口不列敵人（AC-DUN-1 照舊）
    at('liekou'); const txt = document.querySelector('[data-testid=dun-door]').innerText; r.noFoes = !/紅霧妖|亡卒|酉神殘影/.test(txt);
    r.pools = [D.DUNGEONS.jiku.pool[1].map((x) => x.join('+')).join('/'), D.DUNGEONS.guzhong.pool[3].map((x) => x.join('+')).join('/'), D.DUNGEONS.liekou.pool[3].map((x) => x.join('+')).join('/')];
    r.beast = ['guyao', 'jiku', 'guzhong', 'liekou'].map((id) => K.localBeast(id)).join();
    return r;`);
  check('[8.1] 四座都是新制：古窯小型 2 層、祭窟中型 4 層（含深層 1）、古塚中型 3 層（不開深層）、裂口大型 6 層（含深層 2）', a0.sizes === 's2,m4,m3,l6', a0);
  check('[8.1] 舊制刪掉：沒有 dungeonDelve、沒有 S.dungeon；四座門口都是說明卡、沒有「深入」鈕與每層敵人表；門口不列敵人', a0.old && a0.doors && a0.noFoes, a0);
  check('[8.1] 敵人池照規格（祭窟 1：沼蛭×2／祭蛇；古塚 3：守墓俑×2；裂口 3–4：亡卒×2／亡卒＋紅霧妖）；地城外夜裡遇獸照舊讀第一隻', a0.pools.join('|') === 'leech+leech/serpent|golem+golem|soldier_dead+soldier_dead/soldier_dead+wraith' && a0.beast === 'corpse,serpent,golem,wraith', a0);
  await ev(page, `reset(); T(40, 8); at('liekou'); return true;`);
  await shot(page, 'devdund-01-door-liekou.png');

  // ================= AC-DUN-14 深層 =================
  const a14 = await ev(page, `reset(); T(44, 8); at('jiku'); const r = {};
    const F2 = onF('jiku', 2); r.next = !!F2.next && F2.down === null;
    F2.mons = F2.mons.filter((m) => m.boss); fightMon('jiku', F2.mons[0]); r.coreBoss = S.combat && S.combat.enemies[0].name; win();
    r.cleared = S.dun.jiku.cleared; r.canDown = !!F2.down;
    // 深層（第 4 層）：一般怪生命 ×1.2、傷害 ×1.1、名字「深・」；王：淵底巫祝，×1.2×1.5、×1.1×1.2
    const F3 = onF('jiku', 3), m = F3.mons.find((x) => !x.boss && !x.elite), e0 = D.ENEMIES[m.foes[0]];
    fightMon('jiku', m); const e = S.combat.enemies[0]; r.mon = { name: e.name, hp: e.max, want: Math.round(e0.hp * 1.2), dmg: e.dmgMul }; S.combat = null; S.scene = 'dungeon';
    const b = F3.mons.find((x) => x.boss); F3.mons = [b]; fightMon('jiku', b); const eb = S.combat.enemies[0]; r.boss = { name: eb.name, hp: eb.max, want: Math.round(Math.round(D.ENEMIES.shaman.hp * 1.2) * 1.5), dmg: Math.round(eb.dmgMul * 1000) / 1000 };
    const q0 = S.quests.filter((q) => q.kind === 'clear' && q.dungeon === 'jiku').map((q) => q.prog).join();
    const un = stubW(0.99); const w = win(); un(); r.deepBossLoot = w.it; r.q = q0 === S.quests.filter((q) => q.kind === 'clear' && q.dungeon === 'jiku').map((q) => q.prog).join();
    // 深層的感知 +1、上鎖 +10%
    r.lock = DU.genOpts('jiku', 3).content.lockP; r.lock0 = DU.genOpts('jiku', 1).content.lockP;
    r.gz = DU.total('guzhong') === 3 && !DU.genOpts('guzhong', 2).next;
    DU.leave(S.dun.jiku); return r;`);
  check('[AC-DUN-14] 核心最後一層打倒王才開往深層的樓梯；打倒＝清空', a14.next && a14.coreBoss === '祭窟巫祝' && a14.cleared && a14.canDown, a14);
  check('[6.2] 深層一般怪：生命 ×1.2、傷害 ×1.1、名字前加「深・」', a14.mon.hp === a14.mon.want && Math.abs(a14.mon.dmg - 1.1) < 1e-9 && /^深・/.test(a14.mon.name), a14.mon);
  check('[6.2] 深層王：另取名「淵底巫祝」、再乘菁英倍率（生命 ×1.2×1.5、傷害 ×1.1×1.2）；打倒深層王不再算一次清空', a14.boss.name === '淵底巫祝' && a14.boss.hp === a14.boss.want && a14.boss.dmg === 1.32 && a14.q, a14);
  check('[4b.2] 深層每深一層上鎖 +10%；古塚沒有深層', Math.abs(a14.lock - a14.lock0 - 0.1) < 1e-9 && a14.gz, a14);

  // ================= 7.1 掉落層級 =================
  const a71 = await ev(page, `reset(); const r = {};
    r.tiers = ['guyao', 'jiku', 'guzhong', 'liekou'].map((id) => Array.from({ length: DU.total(id) }, (x, f) => DU.tierKey(id, f)).join('')).join('|');
    r.up = [DU.upKey('guyao', 't1'), DU.upKey('guyao', 't2'), DU.upKey('jiku', 't4'), DU.upKey('liekou', 't5'), DU.upKey('liekou', 't6')].join();
    // 箱子：銀在該層的範圍、裝備照該層的表；同一輪重生一樣
    T(60, 8); at('liekou'); DU.start(); let bad = 0, n = 0;
    for (let f = 0; f < 6; f++) { const F = DU.floorOf('liekou', f), k = DU.tierKey('liekou', f), Lk = L[k]; F.rooms.filter((q) => q.k === 'chest').forEach((q) => { n++; const up = q.d.top ? L[DU.upKey('liekou', k)] : Lk; if (q.d.silver < Lk.silver[0] || q.d.silver > Lk.silver[1] || (q.d.eq && !(q.d.eq in up.eq) && !(q.d.eq === 'rare' && f < 4))) bad++; }); }
    r.chest = { n, bad }; DU.leave(S.dun.liekou);
    // 一般怪群：銀＝層的範圍、25% 一件；菁英：銀 ×2＋必掉一件
    T(61, 8); at('guyao'); const F = onF('guyao', 0), m = F.mons.find((x) => !x.boss); m.elite = false; const s0 = S.silver;
    let un = stubW(0.1); fightMon('guyao', m); let w = win(); un(); r.mon = { sv: S.silver - s0, eq: w.eq };
    const F2 = onF('guyao', 1), m2 = F2.mons.find((x) => !x.boss); m2.elite = true; const s1 = S.silver;
    un = stubW(0.99); fightMon('guyao', m2); w = win(); un(); r.elite = { sv: S.silver - s1, it: w.it, eq: w.eq };
    // 王：小王銀 20–30、必掉一件良／稀
    F2.mons = F2.mons.filter((x) => x.boss); un = stubW(0); fightMon('guyao', F2.mons[0]); w = win(); un(); r.boss = { it: w.it, sv: w.sv, eq: w.eq };
    DU.leave(S.dun.guyao); return r;`);
  check('[6.1] 每層的掉落層級：古窯甲1、甲1；祭窟甲2、甲3、甲3、深層甲4；古塚甲2、甲3、甲3；裂口甲3、甲3、甲4、甲4、深層甲5、甲6', a71.tiers === 't1t1|t2t3t3t4|t2t3t3|t3t3t4t4t5t6', a71.tiers);
  check('[7.1] 高一級的表有上限：小型到甲2、中型到甲4、大型到甲6', a71.up === 't2,t2,t4,t6,t6', a71.up);
  check('[7.1] 裂口 6 層的箱子：銀在該層的範圍，裝備照該層（最遠死路用高一級）的表', a71.chest.n >= 18 && a71.chest.bad === 0, a71.chest);
  check('[7.1] 一般怪群：銀＝甲1 的 3–5 兩、擲到 25% 內掉一件', a71.mon.sv >= 3 && a71.mon.sv <= 5 && a71.mon.eq === 1, a71.mon);
  check('[7.1] 菁英：銀 ×2（甲1：6–10）、擲到最高也必掉一件', a71.elite.sv >= 6 && a71.elite.sv <= 10 && a71.elite.eq === 1, a71.elite);
  check('[7.1] 小王：銀 20、必掉一件（加崩岩擊殘卷）', a71.boss.sv >= 20 && a71.boss.eq === 1 && (a71.boss.it || []).some((x) => /殘卷/.test(x)), a71.boss);

  // ================= AC-DUN-16 傳奇 =================
  const a16 = await ev(page, `const r = {};
    r.legendTiers = Object.keys(L).filter((k) => L[k].eq && L[k].eq.legend).join() + '|' + Object.keys(L.boss).filter((k) => L.boss[k].eq.legend).join();
    // 核心層的菁英抽到傳奇改稀有：大型第 4 層（甲4）的菁英用甲5 的表，傳奇的權重併進稀有
    r.coreUp = JSON.stringify(DU.eqW(L.t5.eq, 0)); r.deepUp = JSON.stringify(DU.eqW(L.t6.eq, 1));
    // 小型、中型、大型核心 2000 輪的箱子：沒有傳奇
    let leg = 0, chests = 0;
    ['guyao', 'jiku', 'guzhong', 'liekou'].forEach((id) => { const core = D.DUN_SIZE[D.DUNGEONS[id].size].core, tot = DU.total(id);
      for (let c = 0; c < 500; c++) for (let f = 0; f < (id === 'liekou' ? core : tot); f++) { const o = DU.genOpts(id, f), F = GEN.gen(o, (i) => K.wrnd('t16:' + id + f, c, i)); F.rooms.forEach((q) => { if (q.k === 'chest') { chests++; if (q.d.eq === 'legend') leg++; } }); } });
    r.noLegend = { chests, leg };
    // 大型深層 2000 層的箱子：有傳奇（4–6% 的一半）
    let dl = 0, dc = 0; for (let c = 0; c < 1000; c++) for (let f = 4; f < 6; f++) { const F = GEN.gen(DU.genOpts('liekou', f), (i) => K.wrnd('t16d' + f, c, i)); F.rooms.forEach((q) => { if (q.k === 'chest') { dc++; if (q.d.eq === 'legend') dl++; } }); }
    r.deep = { dc, dl, p: Math.round((dl / dc) * 1000) / 10 };
    return r;`);
  check('[AC-DUN-16] 掉落表只有甲5、甲6、大型深王有傳奇', a16.legendTiers === 't5,t6|bigDeep', a16.legendTiers);
  check('[AC-DUN-16] 核心層的菁英抽到傳奇改稀有（甲5 的 4% 併進稀有）；深層照留', a16.coreUp === '{"blue":30,"rare":70}' && /legend/.test(a16.deepUp), a16);
  check('[AC-DUN-16] 四座的核心層（含祭窟、古塚的全部層）共 ' + a16.noLegend.chests + ' 個箱子沒有傳奇', a16.noLegend.chests > 5000 && a16.noLegend.leg === 0, a16.noLegend);
  check('[7.3] 大型深層的箱子出傳奇（每個箱子約 2–3%）', a16.deep.dl > 0 && a16.deep.p >= 1 && a16.deep.p <= 4.5, a16.deep);
  const src = fs.readFileSync(path.join(ROOT, 'js/game.js'), 'utf8');
  check('[7.4] 撿骨師賭貨每件傳奇 0.5%、秘寶傳聞「強敵鎮守」5%', /pickW\(\{ blue: 64\.5, rare: 35, legend: 0\.5 \}\)/.test(src) && /pickW\(\{ rare: 95, legend: 5 \}\)/.test(src) && !/legend: 40|legend: 5 \}\)\); S\.shops/.test(src));
  check('[7.4] 地城資料裡不再有舊的傳奇表', !/legend/.test(fs.readFileSync(path.join(ROOT, 'js/data.js'), 'utf8').split('// ---------- 地城')[1].split('// ---------- 行情')[0]));

  // ================= AC-DUN-17 古塚 =================
  const a17 = await ev(page, `reset(); T(70, 10); at('guzhong'); const r = {}; const un = stubW(0.5);
    r.hole = !!document.querySelector('[data-testid=grave-hole]'); const w0 = K.wrnd; K.wrnd = (t, d, i) => (t === 'grave:trap' ? 0.99 : w0(t, d, i)); GV.hole(); K.wrnd = w0;
    const z = S.dun.guzhong, F = z.floors[1]; r.at = [z.at.f, DU.atStair(z).join()]; r.holeCell = F.hole && F.cell[F.w * F.hole[1] + F.hole[0]] === '2' && GEN.adj(F, F.w * F.hole[1] + F.hole[0]).length >= 1;
    K.emit(); r.ui = /盜洞口/.test(document.querySelector('[data-testid=dun-cur]').innerText) && !!document.querySelector('[data-testid=dun-out]:not([disabled])');
    r.slots = [0, 1, 2].map((f) => DU.floorOf('guzhong', f).rooms.filter((q) => q.k === 'slot').map((q) => q.d.slot).join()).join('|');
    // 槨在王房
    const F3 = DU.floorOf('guzhong', 2), mq = F3.rooms.find((q) => q.k === 'slot'); r.mainAtBoss = mq.x === F3.boss[0] && mq.y === F3.boss[1];
    un(); DU.out(); return r;`);
  check('[AC-DUN-17] 盜洞直接到第 2 層的盜洞口（算樓梯：目前格寫「盜洞口」、能撤出）', a17.hole && a17.at[0] === 1 && a17.at[1] === 'hole' && a17.holeCell && a17.ui, a17);
  check('[AC-DUN-17] 古物槽在龕（第 1 層）、坑（第 2 層）、槨（第 3 層的王房）三房', a17.slots === 'niche|pit|main' && a17.mainAtBoss, a17);
  const a17b = await ev(page, `reset(); T(71, 10); at('guzhong'); S.tombUnrest.fz09.u = 2; const F = onF('guzhong', 1), m = F.mons.find((x) => !x.boss); m.elite = true; m.foes = ['golem'];
    fightMon('guzhong', m); const e = S.combat.enemies[0], r = { hp: e.max, want: Math.round(Math.round(D.ENEMIES.golem.hp * 1.5) * 1.3), dmg: Math.round(e.dmgMul * 1000) / 1000 }; S.combat = null; S.scene = 'dungeon'; S.tombUnrest.fz09.u = 0; DU.leave(S.dun.guzhong); return r;`);
  check('[8.2] 墓主不安照舊（u=2：生命 ×1.3、傷害 ×1.2），跟菁英倍率疊乘', a17b.hp === a17b.want && a17b.dmg === 1.44, a17b);

  // ================= 8.3 裂口的侵蝕 =================
  const a83 = await ev(page, `reset(); T(80, 8); at('liekou'); const r = {}; DU.start(); r.f1 = S.corrupt;
    const z = S.dun.liekou; const F0 = z.floors[0]; F0.seen = F0.seen.replace(/0/g, '1'); z.at.x = F0.down[0]; z.at.y = F0.down[1]; S.hp = G.maxHp(); DU.down(); r.f2 = S.corrupt; DU.up(); r.up = S.corrupt;
    S.corrupt = 0; DU.mistIn('liekou', 4); r.deep = S.corrupt; S.corrupt = 0; DU.mistIn('jiku', 0); r.jiku = S.corrupt; DU.leave(z); return r;`);
  check('[8.3] 裂口：每往下走進一層侵蝕 +2（上樓回去不算），深層每層 +3；別座沒有', a83.f1 === 2 && a83.f2 === 4 && a83.up === 4 && a83.deep === 3 && a83.jiku === 0, a83);

  // ================= 2026-11-30：摸黑時陷阱更難察覺、更痛 =================
  const adk = await ev(page, `reset(); T(90, 8); at('guyao'); DU.start(); const z = S.dun.guyao, r = {};
    K.addItem({ k: 'lantern', n: 1 }); K.addItem({ k: 'veg_oil', n: 2 }); z.light = { lit: true, lantern: 40, torch: 0, spell: 0 };
    r.pLit = DU.detP(z); const mh = G.maxHp(); S.hp = mh; DU.spring(z, 'rock'); r.hLit = mh - S.hp;
    z.light.lit = false; r.pDark = DU.detP(z); S.hp = mh; DU.spring(z, 'rock'); r.hDark = mh - S.hp;
    r.T = [D.DUN_TRAP.darkDet, D.DUN_TRAP.darkHurt]; S.hp = mh; DU.leave(z); return r;`);
  check('[4b.1] 同一個陷阱：摸黑時察覺率比點燈低（×darkDet）、觸發的傷害比點燈高（×darkHurt），數值在 D.DUN_TRAP', adk.pDark < adk.pLit && adk.hDark > adk.hLit && adk.T[0] < 1 && adk.T[1] > 1, adk);

  // ================= AC-DUN-2 不動前三包的格局、怪群、房間內容 =================
  const a2 = await ev(page, `const r = { n: 0, same: 0 };
    const key = (f) => JSON.stringify([f.cell, f.link, f.up, f.down, f.boss, f.mons.map((m) => [m.x, m.y, m.foes, m.mode, m.route, m.elite]), f.rooms.filter((q) => q.k !== 'slot').map((q) => [q.x, q.y, q.k, q.d.lock, q.d.top, q.d.id, q.d.kind]), f.traps, f.rest]);
    ['guyao', 'jiku', 'guzhong', 'liekou'].forEach((id) => { for (let c = 0; c < 50; c++) for (let f = 0; f < DU.total(id); f++) {
      const o = DU.genOpts(id, f), rnd = (i) => K.wrnd('t2:' + id + f, c, i);
      const bare = Object.assign({}, o, { content: Object.assign({}, o.content, { fixed: [], rare: [], rareUp: [] }) });
      r.n++; if (key(GEN.gen(o, rnd)) === key(GEN.gen(bare, rnd))) r.same++; } });
    return r;`);
  check('[AC-DUN-2] 新加的極稀有材料與固定房最後才放、不擲骰前面的數：拿掉它們重生，格局、怪群、房間內容一模一樣', a2.n > 0 && a2.same === a2.n, a2);

  // ================= AC-DUN-20 開新地城：只填 size、theme、pool、boss =================
  const a20 = await ev(page, `reset(); T(100, 8);
    D.DUNGEONS.zz_test = { size: 's', theme: 'lair', pool: { 1: [['wolf']] }, boss: { foes: ['boar'] } };
    D.NODES.zz_test = Object.assign({}, D.NODES.guyao, { name: '測試巢' });
    at('zz_test'); const g = D.DUNGEONS.zz_test, r = { door: !!document.querySelector('[data-testid=dun-door]'), risk: g.risk, drops: g.drops };
    const F2 = onF('zz_test', 1); r.trap = F2.traps.length === 0; const F1 = DU.floorOf('zz_test', 0); r.lairTraps = F1.traps.every((t) => ['trip', 'rock'].includes(t.k));
    F2.mons = F2.mons.filter((m) => m.boss); fightMon('zz_test', F2.mons[0]); r.boss = S.combat && S.combat.enemies[0].id; const w = win();
    r.cleared = S.dun.zz_test.cleared; r.loot = w.eq; r.out = DU.out() && !S.dun.zz_test.at;
    delete S.dun.zz_test; at('guyao'); delete D.DUNGEONS.zz_test; delete D.NODES.zz_test; return r;`);
  check('[AC-DUN-20] 一筆只有 size、theme、pool、boss 的假地城：門口照規模補風險與掉落說明、陷阱照主題、打得完王、掉落照小王表、能撤出', a20.door && a20.risk === '低' && !!a20.drops && a20.lairTraps && a20.boss === 'boar' && a20.cleared && a20.loot >= 1 && a20.out, a20);

  // ================= 窯屍王的速度 =================
  const ak = await ev(page, `return [D.ENEMIES.corpse_king.spd, D.ENEMIES.corpse.spd];`);
  check('[ATB 首領] 窯屍王不比窯屍慢、首領速度 ≤12', ak[0] >= ak[1] && ak[0] <= 12, ak);

  // ================= AC-DUN-22 截圖：四座的網格、深層、古塚的古物槽 =================
  for (const [id, f, name] of [['guyao', 0, 'devdund-02-guyao.png'], ['jiku', 0, 'devdund-03-jiku.png'], ['guzhong', 0, 'devdund-04-guzhong.png'], ['liekou', 0, 'devdund-05-liekou.png'], ['liekou', 4, 'devdund-06-liekou-deep.png']]) {
    await ev(page, `reset(); T(120, 8); at('${id}'); const F = onF('${id}', ${f}); S.dun['${id}'].light = { lit: true, lantern: 40, torch: 0, spell: 0 }; K.addItem({ k: 'lantern', n: 1 }); K.emit(); return true;`);
    await shot(page, name);
    await ev(page, `DU.leave(S.dun['${id}']); return true;`);
  }
  await ev(page, `reset(); T(121, 8); at('guzhong'); const F = onF('guzhong', 0), q = F.rooms.find((x) => x.k === 'slot'); S.dun.guzhong.at.x = q.x; S.dun.guzhong.at.y = q.y; K.emit(); return true;`);
  const slotUi = await ev(page, `return !!document.querySelector('[data-testid=grave-slot-niche]');`);
  check('[8.2] 站在壁龕：目前格有「取古物」的鈕', slotUi);
  await shot(page, 'devdund-07-guzhong-niche.png');
  const mainUi = await ev(page, `DU.leave(S.dun.guzhong); reset(); T(122, 8); at('guzhong'); const F = onF('guzhong', 2); F.mons = F.mons.filter((m) => m.boss); fightMon('guzhong', F.mons[0]); win(); K.emit();
    return document.querySelectorAll('[data-testid^=grave-main-]').length;`);
  check('[8.2] 打倒墓主、站在王房：開槨 1–4 件的鈕都在', mainUi === 4, mainUi);
  await shot(page, 'devdund-08-guzhong-main.png');
  await ev(page, `DU.leave(S.dun.guzhong); return true;`);

  check('頁面沒有 console 錯誤', errs.length === 0, errs.slice(0, 3));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})();
