/* 《山海錄》DEV-GRAVE 盜墓第一批 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devgrave.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devgrave-1129/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-GRAVE.md 第 15 節驗收 1–20（第 21 條是雲端驗算，本檔不驗）。
 * 盜墓的擲骰都是世界擲骰（K.wrnd），要固定分支時把 K.wrnd 換成「某些標籤回固定值」，測完換回；法紀與黑市的擲骰照 DEV-BLACK 測試換 K.rnd。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devgrave-1129');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
// 版面稽核（同 tests/e2e-devblack.js：可見文字不重疊、不出欄）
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
async function shot(page, name) {
  await page.waitForTimeout(120);
  await audit(page, name);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, GV = window.SHL_GRAVE, L = window.SHL_LAW, C = D.GRAVE, TM = G.Time; let S = G.state;'
  + 'window.__R0 = window.__R0 || K.rnd; window.__W0 = window.__W0 || K.wrnd;'
  + 'const rndAs = (v) => { const q = [].concat(v); K.rnd = () => (q.length > 1 ? q.shift() : q[0]); };'
  // wAs({ "grave:seen": 0.99, ... })：標籤以某字串開頭的世界擲骰回固定值，其餘照真的
  + 'const wAs = (m) => { K.wrnd = (tag, d, i) => { for (const k in m) if (String(tag).indexOf(k) === 0) return m[k]; return window.__W0(tag, d, i); }; };'
  + 'const rndReset = () => { K.rnd = window.__R0; K.wrnd = window.__W0; };'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  + 'const clearPack = () => { S.pack = S.pack.map(() => null); };'
  + 'const wd = () => TM.wdayOf(S.t);'
  + 'const reset = () => { rndReset(); S.combat = null; S.event = null; S.overlay = null; S.loot = null; S.case = null; S.hp = G.maxHp(); S.food = 90; S.fat = 0; S.cold = 0; S.corrupt = 0; S.fire = false;'
  + '  S.dead = false; S.wanted = {}; S.karma.k = 0; S.karma.tier = "normal"; S.karma.goodToday = 0; S.karma.log = []; S.silver = 300; S.attr.xin = 10; S.prof.kuang.lv = 0; clearPack();'
  + '  delete S.graves; delete S.yard; delete S.tombUnrest; delete S.yzGrudge; delete S.ferry; GV.X(); };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; K.enterNode(loc); };'
  + 'const inB = (loc, bid) => { at(loc); G.setTab(bid); return S.townTab === bid; };'
  + 'const T = (d, h) => { S.t = d * 1440 + h * 60; };'
  + 'const shovel = () => G._debug.addItem({ k: "shovel", n: 1 });'
  + 'const g0 = (id) => GV.byId(id);'
  + 'const yard = (d, h) => { T(d, h); at("guyao"); GV.toYard(); };'
  // DEV-DUN-d：古塚改成新制地城。tz() 這一輪的記錄；onF(f) 站到第 f 層（0 起）的入口、整層看得見；
  //   standSlot(w) 站到古物槽房；fightMon(m) 站到牠旁邊再走進去開戰；beatBoss() 在第 3 層打倒墓主（站在王房）
  + 'const DU = window.SHL_DUN, GEN = window.SHL_DUNGEN; const tz = () => S.dun.guzhong;'
  + 'const onF = (f) => { if (!DU.cur()) DU.start(); const r = tz(), F = DU.floorOf("guzhong", f); F.seen = F.seen.replace(/0/g, "1"); F.traps = []; r.at = { f, x: F.up[0], y: F.up[1] }; K.commit(); return F; };'
  + 'const standSlot = (w) => { const r = tz(), F = r.floors[r.at.f], q = F.rooms.find((x) => x.k === "slot" && x.d.slot === w); r.at.x = q.x; r.at.y = q.y; K.commit(); return q; };'
  + 'const fightMon = (m) => { const r = tz(), F = r.floors[r.at.f], k = F.w * m.y + m.x, nb = GEN.adj(F, k)[0]; r.at.x = nb % F.w; r.at.y = (nb / F.w) | 0; DU.go(m.x, m.y); };'
  + 'const winNow = () => { S.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); G.lootDone(); };'
  + 'const beatBoss = () => { const F = onF(2); F.mons = F.mons.filter((m) => m.boss); fightMon(F.mons[0]); winNow(); return F; };'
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
  await page.evaluate(() => { const G = window.SHL, S = G.state; if (S.scene === 'naming' || S.scene === 'origin') G.confirmName && G.confirmName(); });

  // ================= 1. 初始 16 座 =================
  const a1 = await ev(page, `reset(); const rng0 = S.rng; const gs = GV.list(); const rng1 = S.rng;
    const cnt = {}; gs.slice(0, 16).forEach((g) => { cnt[g.kind] = (cnt[g.kind] || 0) + 1; });
    const com = gs.filter((g) => g.kind === 'commoner'), kids = gs.filter((g) => g.kind === 'child');
    const j1 = JSON.stringify(gs.slice(0, 16)); delete S.graves; const j2 = JSON.stringify(GV.list().slice(0, 16));
    return { n: gs.filter((g) => /^yk02-/.test(g.id)).length, cnt, kin: com.filter((g) => g.kin).length, same: j1 === j2, rng: rng0 === rng1,
      buried: gs.slice(0, 16).every((g) => g.buriedDay === -360),
      tpl: { nameless: gs.filter((g) => g.kind === 'nameless').every((g) => g.epitaph.tpl === 'T0' && g.epitaph.name === null && g.epitaph.erector === null),
        t1: com.filter((g) => !g.kin).every((g) => g.epitaph.tpl === 'T1' && g.epitaph.erector === null), t2: com.filter((g) => g.kin).every((g) => g.epitaph.tpl === 'T2' && !!g.epitaph.erector),
        child: kids.every((g) => g.epitaph.tpl === 'T1c' && g.epitaph.erector === null) },
      slots: gs.slice(0, 16).map((g) => g.slots.length).join(''), T: gs.slice(0, 16).map((g) => GV.tOf(g)) };`);
  check('[驗收 1] 第一次進入生成 16 座：無名碑 10、手寫碑 4（kin 2）、孩童墓 2；同種子兩次相同；不吃 S.rng；buriedDay −360', a1.n === 16 && a1.cnt.nameless === 10 && a1.cnt.commoner === 4 && a1.kin === 2 && a1.cnt.child === 2 && a1.same && a1.rng && a1.buried, a1);
  check('[驗收 1] 碑文：無名碑 T0（全 null）、手寫碑無遺屬 T1、有遺屬 T2（erector 有值）、孩童墓一律 T1c；陪葬槽 3／3／2；T 1.0／1.0／1.5／2.0', Object.values(a1.tpl).every(Boolean) && a1.slots === '3333333333333322' && a1.T.join(',') === '1,1,1,1,1,1,1,1,1,1,1,1,1.5,1.5,2,2', a1);

  // ================= 2. 新墳：鎮民過世長在窯外墳場（取代 0.15 隨機新墳，SPEC-NPC Q-N3 甲） =================
  const a2 = await ev(page, `reset(); T(10, 9); const n0 = GV.list().length, np = S.world.np, g0n = np.graves.length;
    const ok = window.SHL_NPC.kill('np_qian', { cause: 'old', by: null });
    const gs = GV.list(), ng = gs[gs.length - 1];
    const r = { killed: ok, added: gs.length - n0, npAdded: np.graves.length - g0n, kind: ng.kind, ref: !!ng.npcRef, fresh: GV.isFresh(ng), T: GV.tOf(ng), tpl: ng.epitaph.tpl, kin: ng.kin, name: ng.epitaph.name === ng.npcRef.name };
    T(10 + 11, 9); r.kind11 = GV.kindOf(ng); r.T11 = GV.tOf(ng); r.fresh11 = GV.isFresh(ng);
    r.total = GV.list().length === 16 + np.graves.length;
    // 沒有隨機新墳：過 30 天（不死人）墳數不變
    const n1 = GV.list().length; for (let i = 0; i < 30; i++) G._debug.passTime(24, { fat: 0 }); r.noRandom = GV.list().length - n1 === np.graves.length - (np.graves.length - (GV.list().length - n1)) && GV.list().length === 16 + np.graves.length;
    S.dead = false; return r;`);
  check('[驗收 2] 鎮民過世（npc.death）→ 窯外墳場長一座新墳（npcRef 有值）；新墳 10 天內 T 1.5、碑文依 kin 用 T2／T1；墳數＝16＋NPC 墳（不另擲 0.15 隨機新墳）', a2.killed && a2.added === 1 && a2.npAdded === 1 && a2.kind === 'fresh' && a2.ref && a2.fresh && a2.T === 1.5 && a2.tpl === (a2.kin ? 'T2' : 'T1') && a2.name && a2.total && a2.noRandom, a2);
  check('[驗收 2] 滿 10 天轉手寫碑，T 依 kin／有名者 為 1.5，否則 1.0（掌櫃是有職位者＝有名者 1.5）', a2.kind11 === 'commoner' && !a2.fresh11 && a2.T11 === 1.5, a2);

  // ================= 3、4. 挖的時間與疲累 =================
  const a3 = await ev(page, `reset(); const r = {}; yard(10, 10);
    shovel(); r.clear = GV.digHours(); G._debug.forceWeather('rain'); r.rain = GV.digHours(); G._debug.forceWeather('clear');
    T(95, 10); r.winter = GV.digHours(); T(10, 10);
    clearPack(); r.nClear = GV.digHours(); G._debug.forceWeather('rain'); r.nRain = GV.digHours(); G._debug.forceWeather('clear'); T(95, 10); r.nWinter = GV.digHours(); T(10, 10);
    shovel(); S.prof.kuang.lv = 50; r.k50 = GV.digHours(); S.prof.kuang.lv = 63; r.k63 = GV.digHours(); S.prof.kuang.lv = 0;
    // 疲累：有鐵鏟挖 2 小時 +20＋清醒 2×2；無鐵鏟 4 小时 +40＋2×4
    GV.select('yk02-01'); S.fat = 0; GV.dig(); r.fatT = Math.round(S.fat * 10) / 10; GV.fill();
    clearPack(); S.fat = 0; GV.dig(); r.fatN = Math.round(S.fat * 10) / 10; GV.fill(); return r;`);
  check('[驗收 3] 挖的時間：熟練 0 有鐵鏟 晴 2.0／雨 2.5／冬 3.0；無鐵鏟 4.0／5.0／6.0；熟練 50 仍 2.0、熟練 63 有鐵鏟晴 1.5', a3.clear === 2 && a3.rain === 2.5 && a3.winter === 3 && a3.nClear === 4 && a3.nRain === 5 && a3.nWinter === 6 && a3.k50 === 2 && a3.k63 === 1.5, a3);
  check('[驗收 4] 疲累：挖一次 +20（有鐵鏟）、+40（無鐵鏟），另加清醒 +2/h（2h→24、4h→48）', a3.fatT === 24 && a3.fatN === 48, a3);

  // ================= 5. 開棺、回填、探墳的時間；探墳不擲目擊；陪葬等級 =================
  const a5 = await ev(page, `reset(); yard(10, 10); shovel(); const r = {}; const calls = []; K.wrnd = (tag, d, i) => { calls.push(tag); return window.__W0(tag, d, i); };
    GV.select('yk02-02'); let t = S.t; GV.probe(); r.probe = S.t - t; r.probeSeen = calls.filter((c) => /^grave:seen|^grave:who/.test(c)).length; r.probed = g0('yk02-02').probe !== null;
    rndReset(); wAs({ 'grave:seen': 0.999, 'grave:rise': 0.999 });
    t = S.t; GV.dig(); r.dig = S.t - t; t = S.t; GV.open('quick'); r.quick = S.t - t; GV.take(1); t = S.t; GV.fill(); r.fill = S.t - t;
    GV.select('yk02-03'); GV.dig(); t = S.t; GV.open('fine'); r.fine = S.t - t; GV.take(1); GV.fill();
    const g = g0('yk02-04'), keep = g.slots; const tier = (slots) => { g.slots = slots; return GV.goodsTier(g); };
    r.tiers = [tier([{ k: 'coin', n: 2 }, { k: 'coin', n: 12 }]), tier([{ k: 'coin', n: 3 }, { k: 'relic_lo', n: 1 }]), tier([{ k: 'relic_mid', n: 1 }, { k: 'coin', n: 11 }]), tier([{ k: 'relic_mid', n: 1 }, { k: 'relic_lo', n: 1 }])];
    g.slots = keep; rndReset(); return r;`);
  check('[驗收 5] 探墳 0.5h、開棺快撬 0.5h、細撬 1.0h、回填 0.5h；探墳完全不擲目擊', a5.probe === 30 && a5.probeSeen === 0 && a5.probed && a5.dig === 120 && a5.quick === 30 && a5.fine === 60 && a5.fill === 30, a5);
  check('[驗收 5] 陪葬等級：14 兩寒薄、15 兩尋常、35 兩尋常、36 兩豐厚（銅錢照面額）', a5.tiers.join(',') === '0,1,1,2', a5.tiers);

  // ================= 6、7. 取件上限、grave_rob 與 ΔK =================
  const a7 = await ev(page, `reset(); yard(10, 10); shovel(); wAs({ 'grave:seen': 0.999, 'grave:rise': 0.999 }); const r = {};
    const rob = (id, seen) => { if (seen) wAs({ 'grave:seen': 0, 'grave:who': 0.5, 'grave:rise': 0.999 }); else wAs({ 'grave:seen': 0.999, 'grave:rise': 0.999 }); GV.select(id); GV.dig(); const k0 = S.karma.k, n0 = S.karma.log.length; GV.open('fine'); const dk = Math.round((S.karma.k - k0) * 100) / 100, ev = S.karma.log.slice(n0).filter((x) => x.id === 'grave_rob').length; return { dk, ev }; };
    r.nameless = rob('yk02-01'); r.maxN = document.querySelectorAll('[data-testid^=grave-take-]').length; GV.take(3); r.took = g0('yk02-01').took; GV.fill();
    r.kin = rob('yk02-13'); GV.take(1);
    r.again = (() => { const k0 = S.karma.k, n0 = S.karma.log.length; GV.open('fine'); return { dk: Math.round((S.karma.k - k0) * 100) / 100, ev: S.karma.log.slice(n0).filter((x) => x.id === 'grave_rob').length }; })(); GV.take(1); GV.fill();
    r.child = rob('yk02-15'); K.commit(); r.maxC = document.querySelectorAll('[data-testid^=grave-take-]').length; GV.take(5); r.tookC = g0('yk02-15').took; GV.fill();
    r.seen = rob('yk02-02', true); GV.take(1); GV.fill();
    return r;`);
  check('[驗收 6] 取件上限：孩童墓 2、其餘 3（畫面上的取物鈕數一樣）', a7.took === 3 && a7.tookC === 2 && a7.maxC === 2, a7);
  check('[驗收 7] grave_rob 一座一件、開棺時結算；ΔK＝−8×T×V：平民墳沒看見 −4、遺屬墳 −6、孩童墓 −8、平民墳被看見 −8；同一座再開棺再算一件', a7.nameless.dk === -4 && a7.nameless.ev === 1 && a7.kin.dk === -6 && a7.child.dk === -8 && a7.seen.dk === -8 && a7.again.ev === 1 && a7.again.dk === -6, a7);

  // ================= 8. 記號 =================
  const a8 = await ev(page, `reset(); yard(10, 10); shovel(); wAs({ 'grave:seen': 0.999, 'grave:rise': 0.999, 'grave:broke': 0.999 });
    const plain = g0('yk02-11'), kin = g0('yk02-13');
    plain.slots = [{ k: 'relic_lo', n: 1 }, { k: 'dogtag', n: 1 }, { k: 'relic_mid', n: 1 }]; kin.slots = [{ k: 'relic_lo', n: 1 }, { k: 'relic_mid', n: 1 }, { k: 'coin', n: 5 }];
    GV.select(plain.id); GV.dig(); GV.open('fine'); GV.take(3); GV.fill();
    GV.select(kin.id); GV.dig(); GV.open('fine'); GV.take(3); GV.fill();
    const it = (k, g) => S.pack.find((x) => x && x.k === k && x.mark && x.mark.g === g);
    const r = { relic: it('relic_lo', plain.id) && it('relic_lo', plain.id).mark, tag: it('dogtag', plain.id) && it('dogtag', plain.id).mark, kinRelic: it('relic_mid', kin.id) && it('relic_mid', kin.id).mark };
    // 古塚第 1 層的既有掉落（銀、裝備）沒有記號
    rndReset(); clearPack(); S.known.guzhong = true; at('guzhong'); const F1 = onF(0); wAs({ 'dunx:': 0.1 }); fightMon(F1.mons.find((m) => !m.boss)); S.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); rndReset();
    r.dropMarked = S.pack.some((x) => x && G.markOf(x)); r.drops = S.pack.filter(Boolean).map((x) => x.k); G.lootDone(); DU.leave(tz());
    return r;`);
  check('[驗收 8] 記號：古物 tomb、軍牌 family、遺屬墳全部 family；mark.g、mark.t 有值', a8.relic && a8.relic.o === 'tomb' && a8.relic.g === 'yk02-11' && a8.relic.t === 1 && a8.tag && a8.tag.o === 'family' && a8.kinRelic && a8.kinRelic.o === 'family' && a8.kinRelic.t === 1.5, a8);
  check('[驗收 8] 古塚既有掉落（銀、裝備）沒有記號', !a8.dropMarked && a8.drops.length > 0, a8.drops);

  // ================= 9. 目擊 =================
  const a9 = await ev(page, `reset(); const r = {}; GV.list(); const g = g0('yk02-01'), kin = g0('yk02-13'); const one = (gr, d, hh, m) => { T(d, hh); return Math.round(GV.exposure(S.t, 1, gr, m).p * 10000) / 10000; };
    r.day = one(g, 20, 10); r.dawn = one(g, 20, 6); r.dusk = one(g, 20, 18); r.dawnKin = one(kin, 20, 6);
    const w = GV.patrolWin(20); r.win = w; r.inWin = one(g, 20, w[0]); T(20, 20); r.out20 = Math.round(GV.exposure(S.t, 1, g).p * 10000) / 10000;
    G._debug.forceWeather('rain'); r.rain = one(g, 20, 10); G._debug.forceWeather('fog'); r.fog = one(g, 20, 6); r.fogNoon = one(g, 20, 11); G._debug.forceWeather('clear');
    r.quick = one(g, 20, 10, 'quick'); r.fine = one(g, 20, 10, 'fine'); GV.X().alertUntil = 21; r.alert = one(g, 20, 10); GV.X().alertUntil = -1;
    // 跨時段切片：16:00 起 3 小時＝白天 1h＋黃昏 2h
    T(20, 16); r.cross = Math.round(GV.exposure(S.t, 3, g).p * 10000) / 10000;
    // 規格 7.4 對照：白天 3h、黃昏 3h（17–20）、黑夜探過避開夜巡 3h
    T(20, 10); r.day3 = Math.round(GV.exposure(S.t, 3, g).p * 1000) / 10; T(20, 17); r.dusk3 = Math.round(GV.exposure(S.t, 3, g).p * 1000) / 10;
    // 兩個窗、起點各兩種：看 200 個晚上
    const st = { a: {}, b: {} }; for (let d = 0; d < 200; d++) { const x = GV.patrolWin(d); st.a[x[0]] = 1; st.b[x[1]] = 1; } r.starts = [Object.keys(st.a).sort().join(','), Object.keys(st.b).sort().join(',')];
    return r;`);
  check('[驗收 9] λ 表：白天 0.18、清晨／黃昏 0.12（遺屬墳 0.22）、夜巡窗內 0.26、窗外 0.01（各 1 小時）', a9.day === 0.18 && a9.dawn === 0.12 && a9.dusk === 0.12 && a9.dawnKin === 0.22 && a9.inWin === 0.26 && a9.out20 === 0.01, a9);
  check('[驗收 9] 倍率：雨 0.8、霧 0.7（05–10 才算）、快撬 1.5、細撬 0.7、警戒 1.5', a9.rain === 0.144 && a9.fog === 0.084 && a9.fogNoon === 0.18 && a9.quick === 0.27 && a9.fine === 0.126 && a9.alert === 0.27, a9);
  check('[驗收 9] 夜巡窗兩個、起點各兩種（21／22、01／02）；跨時段按切片累乘（16:00 起 3h＝1−0.82×0.88²）；白天 3h 44.9%、黃昏 31.9%', a9.starts[0] === '21,22' && a9.starts[1] === '25,26' && a9.cross === Math.round((1 - 0.82 * 0.88 * 0.88) * 10000) / 10000 && a9.day3 === 44.9 && a9.dusk3 === 31.9, a9);

  // ================= 10、11. 報官、不回填 =================
  const a10 = await ev(page, `reset(); yard(20, 10); shovel(); const r = {};
    wAs({ 'grave:seen': 0, 'grave:who': 0.99, 'grave:rise': 0.999 }); GV.select('yk02-01'); GV.dig(); r.seenBy = GV.X().cur.seen; GV.open('fine'); GV.take(1); GV.fill();
    r.wBefore = (S.wanted.wang || { w: 0 }).w; T(20, 23); G._debug.passTime(1.5, { fat: 0 }); r.wAfter = S.wanted.wang ? S.wanted.wang.w : 0; r.log = lastLog(3);
    // 被守墓人看見、00:00 前殺了守墓人 → 不報
    reset(); yard(22, 10); shovel(); wAs({ 'grave:seen': 0, 'grave:who': 0, 'grave:rise': 0.999 }); GV.select('yk02-02'); GV.dig(); r.by2 = GV.X().cur.seen; GV.open('fine'); GV.take(1); GV.fill();
    rndReset(); GV.keeperKilled(); T(22, 23); G._debug.passTime(1.5, { fat: 0 }); r.wKilled = S.wanted.wang ? S.wanted.wang.w : 0;
    // 不回填：次日 05:00 起警戒 7 天，不加 W
    reset(); yard(30, 10); shovel(); wAs({ 'grave:seen': 0.999, 'grave:rise': 0.999 }); GV.select('yk02-03'); GV.dig(); GV.open('fine'); GV.take(1); GV.back(); rndReset();
    r.state = g0('yk02-03').state; T(30, 23); G._debug.passTime(7, { fat: 0 }); r.alertUntil = GV.X().alertUntil; r.wd = wd(); r.alertOn = [GV.alertOn(wd()), GV.alertOn(wd() + 6), GV.alertOn(wd() + 7)]; r.wOpen = S.wanted.wang ? S.wanted.wang.w : 0; r.state2 = g0('yk02-03').state;
    T(31, 10); r.lamAlert = Math.round(GV.exposure(S.t, 1, g0('yk02-01')).p * 1000) / 1000;
    return r;`);
  check('[驗收 10] 被路人看見並開棺 → 隔日 00:00 王法 W +10（野外例外）', a10.seenBy === 'passer' && a10.wBefore === 0 && a10.wAfter === 10, a10);
  check('[驗收 10] 目擊者（守墓人）在 00:00 前被殺則不報', a10.by2 === 'keeper' && a10.wKilled === 0, a10);
  const a10b = await ev(page, `reset(); T(25, 22); const y = GV.X(); for (let i = 0; i < 10; i++) y.reports.push({ due: 26 * 1440, by: 'passer' }); G._debug.passTime(3, { fat: 0 }); return { w: S.wanted.wang.w };`);
  check('[驗收 10] W 上限照現行 law.js：十次目擊報官 W 停在非重罪上限 79（規格寫的 DEV-07a 封頂 49 已被 DEV-LAW 取代）', a10b.w === 79, a10b);
  check('[驗收 11] 不回填：墳敞著；次日 05:00 巡查發現 → 墳場警戒 7 天（λ ×1.5）；不加 W', a10.state === 'open' && a10.alertOn.join() === 'true,true,false' && a10.wOpen === 0 && a10.state2 === 'dug' && a10.lamAlert === 0.27, a10);

  // ================= 12. 守墓人：收買、嫌隙、殺 =================
  const a12 = await ev(page, `reset(); yard(40, 10); const r = {}; const y = GV.X(); const g = g0('yk02-01');
    const w = GV.patrolWin(wd()); r.win0 = w.slice(); T(40, w[0]); r.lam0 = Math.round(GV.exposure(S.t, 1, g).p * 100) / 100;
    T(40, 10); const s0 = S.silver; GV.bribe(); r.paid = s0 - S.silver; T(40, w[0]); r.lamB = Math.round(GV.exposure(S.t, 1, g).p * 100) / 100;
    T(41, 10); S.yzGrudge = 2; const s1 = S.silver; GV.bribe(); r.refused = s1 === S.silver; S.yzGrudge = 0;
    // 殺守墓人（戰鬥勝利）
    rndAs(0.5); GV.attackKeeper(); r.combat = S.scene === 'combat'; S.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); G.lootDone(); rndReset();
    r.dead = y.keeper; const d0 = wd(); r.win3 = GV.patrolWin(d0); r.alert = GV.alertOn(d0) && GV.alertOn(d0 + 6); r.after = GV.patrolWin(d0 + 7); r.alert8 = GV.alertOn(d0 + 7);
    T(41 + 8, 10); r.lamDay8 = Math.round(GV.exposure(S.t, 1, g).p * 100) / 100; r.k = S.karma.k; r.bribeBtn = !!document.querySelector('[data-testid=grave-bribe]');
    return r;`);
  check('[驗收 12] 收買守墓人 15 兩：當晚夜巡窗 λ 0.26→0.01；嫌隙 ≥2 拒收', a12.paid === 15 && a12.lam0 === 0.26 && a12.lamB === 0.01 && a12.refused, a12);
  check('[驗收 12] 殺守墓人：7 天警戒＋3 窗（21、01、03 點起）；第 8 天起由義莊巡丁頂上，兩窗、機率同原本', a12.combat && a12.dead === 'dead' && a12.win3.join() === '21,25,27' && a12.alert && a12.after.length === 2 && !a12.alert8 && a12.lamDay8 === 0.18 && a12.k < 0, a12);

  // ================= 13. 屍變與侵蝕 =================
  const a13 = await ev(page, `reset(); yard(10, 10); shovel(); const r = {};
    const p = (id, m, n) => { wAs({ 'grave:seen': 0.999, 'grave:rise': 0.999, 'grave:broke': 0.999 }); GV.select(id); GV.dig(); const c0 = S.corrupt; GV.open(m); const dc = S.corrupt - c0; GV.take(n); const q = GV.X().cur.riseP; GV.fill(); return [Math.round(q * 100) / 100, dc]; };
    r.nq3 = p('yk02-01', 'quick', 3); r.nf1 = p('yk02-02', 'fine', 1); r.cq3 = p('yk02-11', 'quick', 3); r.cf1 = p('yk02-12', 'fine', 1);
    // 同一座墳再開棺：取件數用累計（細撬取 1 → 再細撬取 1：0.05 → 0.15）
    wAs({ 'grave:seen': 0.999, 'grave:rise': 0.999 }); GV.select('yk02-13'); GV.dig(); GV.open('fine'); GV.take(1); r.re1 = Math.round(GV.X().cur.riseP * 100) / 100; GV.open('fine'); GV.take(1); r.re2 = Math.round(GV.X().cur.riseP * 100) / 100; GV.fill();
    // 取 ≥3 件時 2 隻窯屍；屍變戰鬥侵蝕 +1
    wAs({ 'grave:seen': 0.999, 'grave:rise': 0, 'grave:broke': 0.999 }); GV.select('yk02-03'); GV.dig(); GV.open('fine'); const c0 = S.corrupt; GV.take(3); r.corpses = S.combat ? S.combat.enemies.map((e) => e.id).join(',') : null; r.fightCor = S.corrupt - c0;
    S.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); G.lootDone(); r.back = S.loc; GV.fill();
    wAs({ 'grave:seen': 0.999, 'grave:rise': 0 }); GV.select('yk02-04'); GV.dig(); GV.open('fine'); GV.take(1); r.one = S.combat ? S.combat.enemies.length : 0; rndReset();
    S.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); G.lootDone(); GV.fill();
    return r;`);
  check('[驗收 13] 屍變機率依 8.1：無名碑快撬取 3＝0.38、細撬取 1＝0.10；手寫碑快撬取 3＝0.33、細撬取 1＝0.05', a13.nq3[0] === 0.38 && a13.nf1[0] === 0.1 && a13.cq3[0] === 0.33 && a13.cf1[0] === 0.05, a13);
  check('[驗收 13] 同一座墳再開棺再判定，取件數用累計（0.05→0.15）；取 ≥3 件 2 隻窯屍、1 件 1 隻；侵蝕：快撬 +2、細撬 +1、屍變戰鬥 +1', a13.re1 === 0.05 && a13.re2 === 0.15 && a13.corpses === 'corpse,corpse' && a13.one === 1 && a13.nq3[1] === 2 && a13.nf1[1] === 1 && a13.fightCor === 1 && a13.back === 'fenchang', a13);

  // ================= 14. 盜洞 =================
  const a14 = await ev(page, `reset(); const r = {}; S.dun = {}; S.known.guzhong = true; T(50, 10); at('guzhong'); K.commit();
    r.btn = !!document.querySelector('[data-testid=grave-hole]'); wAs({ 'grave:trap': 0 }); const s0 = S.silver, hp0 = S.hp, mh = G.maxHp(); GV.hole(); rndReset();
    r.fee = s0 - S.silver; r.floor = tz().at && tz().at.f; r.atHole = DU.atStair(tz()).join(); r.hp = hp0 - S.hp; r.mh = mh; r.cor = S.corrupt; r.ferry = GV.ferryKnown();
    S.hp = G.maxHp(); r.again = GV.hole(); r.out = DU.out() && !tz().at; tz().cleared = true; r.cleared = GV.hole(); tz().cleared = false;
    wAs({ 'grave:trap': 0.99 }); S.corrupt = 0; const hp1 = S.hp; GV.hole(); r.noTrap = hp1 === S.hp && S.corrupt === 0; rndReset(); DU.out(); return r;`);
  check('[驗收 14] 盜洞：付 10 兩、直接到第 2 層（俑坑）的盜洞口（算樓梯，能撤出）；機關 hp −20% maxHp、侵蝕 +1；只在門口、這一輪未清空時可用；沒中機關不扣', a14.btn && a14.fee === 10 && a14.floor === 1 && a14.atHole === 'hole' && a14.out && a14.hp === Math.round(0.2 * a14.mh) && a14.cor === 1 && a14.again === false && a14.cleared === false && a14.noTrap && a14.ferry, a14);

  // ================= 15. 古物槽、墓主不安 =================
  const a15 = await ev(page, `reset(); const r = {}; S.dun = {}; S.known.guzhong = true; T(60, 10); at('guzhong');
    onF(0); r.notThere = GV.tombTake('niche', 1) === false; standSlot('niche'); r.niche = !!document.querySelector('[data-testid=grave-slot-niche]:not([disabled])'); const k0 = S.karma.k; GV.tombTake('niche', 1); r.dk = S.karma.k - k0; r.got = S.pack.filter((x) => x && x.k === 'relic_lo').length;
    K.commit(); const em = document.querySelector('[data-testid=grave-slot-niche]'); r.emptyText = em && em.textContent; r.emptyDis = em && em.disabled;
    onF(1); standSlot('pit'); const k1 = S.karma.k; GV.tombTake('pit', 1); r.dk2 = S.karma.k - k1;
    const F3 = DU.floorOf('guzhong', 2); r.slotInBoss = F3.rooms.some((x) => x.k === 'slot' && x.d.slot === 'main' && x.x === F3.boss[0] && x.y === F3.boss[1]);
    beatBoss(); K.commit(); r.mainBtns = document.querySelectorAll('[data-testid^=grave-main-]').length;
    const c0 = S.corrupt; GV.tombTake('main', 4); const T0 = GV.X() && S.tombUnrest.fz09; r.u = T0.u; r.cor = S.corrupt - c0; r.mainGot = S.pack.reduce((a, x) => a + (x && (x.k === 'relic_mid' || x.k === 'relic_hi') ? x.n : 0), 0); r.mainAgain = GV.tombTake('main', 1);
    r.restock = [T0.restock.niche - wd(), T0.restock.main - wd()];
    // 7 個 wday 後補貨（同時 u 消退一次）
    T(60 + 7, 10); r.u7 = T0.u; G._debug.passTime(24, { fat: 0 }); S.dead = false; r.u8 = T0.u;
    // 墓主不安 u=3：墓主 hp 145、傷害 ×1.3
    T0.u = 3; S.dun = {}; at('guzhong'); const FB = onF(2); fightMon(FB.mons.find((m) => m.boss)); const e = S.combat.enemies[0]; r.bossHp = e.max; r.dmgMul = e.dmgMul; r.range = e.intent && e.intent.range; S.combat = null; S.scene = 'dungeon'; DU.leave(tz());
    return r;`);
  check('[驗收 15] 古物槽改成地城裡的固定房（壁龕在墓道、陪葬坑在俑坑、槨在主室的王房）：不站在那一房就不能取；站進壁龕可取；古塚一趟一件 grave_rob（T 0.25，沒人看見 −1，第二件不再算）；取空後畫面只顯示「已取空」（不顯示天數）', a15.notThere && a15.slotInBoss && a15.niche && a15.dk === -1 && a15.got === 1 && a15.dk2 === 0 && /已取空/.test(a15.emptyText) && !/天/.test(a15.emptyText) && a15.emptyDis, a15);
  check('[驗收 15] 主室取 1–4 件（畫面 4 個鈕）、整組一起冷卻 7 個 wday；取第 3、4 件各 u+1（u≤3）、侵蝕 +1／件', a15.mainBtns === 4 && a15.u === 2 && a15.cor === 2 && a15.mainGot === 4 && a15.mainAgain === false && a15.restock.join() === '7,7', a15);
  check('[驗收 15] 7 天沒有貪取 u −1；u=3 時墓主 hp 145、傷害 ×1.3', a15.u8 === 1 && a15.bossHp === 145 && Math.abs(a15.dmgMul - 1.3) < 1e-9, a15);

  // ================= 16、17. 沼地渡口、拒收 =================
  const a16 = await ev(page, `reset(); const r = {}; T(70, 21);
    r.locked = (() => { at('fuzhao'); K.commit(); return !document.querySelector('[data-testid=grave-ferry]'); })();
    S.found.fuzhao = 4; r.byExplore = GV.ferryKnown(); S.ferry.known = false; S.found.fuzhao = 1; S.black = S.black || {}; const rep0 = S.black.rep; S.black.rep = 10; r.byRep = GV.ferryKnown(); S.black.rep = rep0 || 0; S.ferry.known = true;
    at('fuzhao'); K.commit(); document.querySelector('[data-testid=grave-ferry]').click(); r.loc = G.state.loc;
    r.hours = [G.isOpen('dukou_0', 70 * 1440 + 16 * 60 + 59), G.isOpen('dukou_0', 70 * 1440 + 17 * 60), G.isOpen('dukou_0', 71 * 1440 + 7 * 60 + 59), G.isOpen('dukou_0', 71 * 1440 + 8 * 60)];
    r.jur = L.jurAt('dukou');
    const mk = (k, o, n) => ({ k, n: n || 1, mark: { o: o || 'tomb', day: wd(), g: 'yk02-01', t: 1, c: 'grave_rob' } });
    G._debug.addItem(mk('relic_lo')); G._debug.addItem({ k: 'herb_zx', n: 2 }); G._debug.addItem({ k: 'salt', n: 1, mark: { o: 'star', day: wd(), c: 'rob' } }); G._debug.addItem(mk('relic_hi', 'tomb', 3));
    G.setTab('dukou_0'); S = G.state; const idx = (f) => S.pack.findIndex((it) => it && f(it));
    r.price = G.sellPrice(S.pack[idx((x) => x.k === 'relic_lo')]); r.herb = G.buysHere(S.pack[idx((x) => x.k === 'herb_zx')]); r.star = G.buysHere(S.pack[idx((x) => x.k === 'salt')]);
    const s0 = S.silver, k0 = S.karma.k; G.sell(idx((x) => x.k === 'relic_hi')); r.sold1 = S.silver - s0; r.left = S.pack.filter((x) => x && x.k === 'relic_hi').reduce((a, x) => a + x.n, 0); r.got = S.ferry.got; r.dk = S.karma.k - k0;
    const s1 = S.silver; G.sell(idx((x) => x.k === 'relic_hi')); r.refuseHi = S.silver === s1; G.sell(idx((x) => x.k === 'relic_lo')); r.refuseLo = S.silver === s1; r.capLog = lastLog(1);
    G.sell(idx((x) => x.k === 'herb_zx')); r.herbSold = S.silver !== s1;
    S.ferry.got = 90; const s2 = S.silver; G.sell(idx((x) => x.k === 'relic_lo')); r.fit12 = S.silver === s2; S.ferry.got = 88; G.sell(idx((x) => x.k === 'relic_lo')); r.fit12b = S.silver - s2;
    T(71, 4); r.got4 = GV.ferryDay().got; T(71, 5); r.got5 = GV.ferryDay().got;
    return r;`);
  check('[驗收 16] 沼地渡口：引薦三條件任一（探查第 4 項、走盜洞、黑水聲望 10）；從腐骨沼進子場景；17:00–08:00；none 管轄（無突查）', a16.locked && a16.byExplore && a16.byRep && a16.loc === 'dukou' && a16.hours.join() === 'false,true,true,false' && a16.jur === 'none' && a14.ferry, a16);
  check('[驗收 16] m 0.65（銅簪 12→7 兩）、只收墓中物（藥草、天星贓拒收）；fence_sell −1', a16.price === 7 && a16.herb === 0 && a16.star === 0 && a16.dk === -1 && !a16.herbSold, a16);
  check('[驗收 16] 收貨上限 100 兩行情、逐件判定：青銅爵 ×3 只收 2（96）、第 3 件與銅簪整件拒收（不部分收）；已收 88 時銅簪 12 收、已收 90 時拒；05:00 歸零', a16.left === 1 && a16.got === 96 && a16.sold1 === 2 * 31 && a16.refuseHi && a16.refuseLo && /收夠/.test(a16.capLog) && a16.fit12 && a16.fit12b === 7 && a16.got4 > 0 && a16.got5 === 0, a16);

  const a17 = await ev(page, `reset(); const r = {}; T(80, 10);
    const mk = (k, o) => ({ k, n: 1, mark: { o: o || 'tomb', day: wd(), g: 'yk02-01', t: 1, c: 'grave_rob' } });
    G._debug.addItem(mk('relic_lo')); G._debug.addItem(mk('dogtag', 'family'));
    inB('huiyao', 'hy_market'); const i = S.pack.findIndex((x) => x && x.k === 'relic_lo'); r.hyBuy = G.buysHere(S.pack[i]); rndAs(0.1); G.sell(i); rndReset(); r.kept = !!S.pack[i]; r.informer = (S.wanted.wang || { w: 0 }).w > 0 || /報了官/.test(lastLog(3));
    S.wanted = {}; inB('huiyao', 'hy_smith'); r.smith = G.buysHere(S.pack[i]);
    inB('duyin', 'dy_market'); r.dy = G.buysHere(S.pack[i]);
    inB('shigu', 'sg_tent'); r.bone = G.buysHere(S.pack[i]); r.boneTag = G.buysHere(S.pack[S.pack.findIndex((x) => x && x.k === 'dogtag')]);
    // 洗過可賣天星 ×1.0
    const it = S.pack[i]; delete it.mark; it.washed = true; inB('duyin', 'dy_market'); r.washed = G.buysHere(it);
    // 鐵鏟上架
    r.shovel = ['hy_smith', 'dy_smith'].map((b) => (D.BUILDINGS[b].stock.find((x) => x[0] === 'shovel') || [])[1]);
    return r;`);
  check('[驗收 17] 灰窯各店、未洗天星拒收古物，灰窯試賣眼線 0.25（報官）；撿骨師拒收古物、收墳裡 family 軍牌 ×0.80；洗過可賣天星 ×1.0', a17.hyBuy === 0 && a17.kept && a17.informer && a17.smith === 0 && a17.dy === 0 && a17.bone === 0 && a17.boneTag === 0.8 && a17.washed === 1, a17);
  check('[驗收 20] 鐵鏟 20 兩，在石記鐵鋪、軍械坊上架', a17.shovel.join() === '20,20', a17.shovel);

  // ================= 18、19. 義莊歸還、嫌隙 =================
  const a18 = await ev(page, `reset(); yard(90, 10); shovel(); wAs({ 'grave:seen': 0.999, 'grave:rise': 0.999, 'grave:broke': 0.999 }); const r = {};
    const g = g0('yk02-15'); g.slots = [{ k: 'relic_lo', n: 1 }, { k: 'relic_lo', n: 1 }];
    const k0 = S.karma.k; GV.select(g.id); GV.dig(); GV.open('fine'); GV.take(2); GV.fill(); rndReset(); r.robDk = S.karma.k - k0;
    r.net = (() => { GV.giveBack(); return S.karma.k - k0; })(); // 真的流程：K<0 時日常善上限 0.25
    G._debug.addItem({ k: 'relic_lo', n: 1, mark: { o: 'tomb', day: wd(), g: g.id, t: 2, c: 'grave_rob' } }); S.karma.k = 0; S.karma.goodToday = 0;
    S.yzGrudge = 2; const s0 = S.silver, k1 = S.karma.k; K.commit(); r.btn = !!document.querySelector('[data-testid=grave-ret]:not([disabled])'); GV.giveBack(); r.silver = S.silver - s0; r.retDk = Math.round((S.karma.k - k1) * 1000) / 1000; r.grudge = S.yzGrudge; r.left = S.pack.filter((x) => x && x.k === 'relic_lo').length;
    T(91, 21); G._debug.addItem({ k: 'relic_lo', n: 1, mark: { o: 'tomb', day: wd(), g: 'yk02-01', t: 1 } }); r.shut = GV.giveBack() === false;
    return r;`);
  check('[驗收 18] 義莊歸還：0 兩、每件 +0.5×t（孩童墓 t 2.0 → +1.0，計入日常善上限）、嫌隙 −1；挖＋全還淨 ΔK < 0；20:00 後窯邊廬沒人', a18.btn && a18.silver === 0 && a18.retDk === 1 && a18.grudge === 1 && a18.left === 0 && a18.robDk === -8 && a18.net < 0 && a18.shut, a18);

  // ================= 介面：從古窯進墳場、點墳、四步（截圖） =================
  await ev(page, `reset(); T(100, 21); at('guyao'); K.commit(); return true;`);
  await page.click('[data-testid=grave-yard]');
  await shot(page, 'devgrave-01-yard.png');
  await page.click('[data-testid=grave-tile-yk02-12]');
  await page.click('[data-testid=grave-probe]');
  await shot(page, 'devgrave-02-probe.png');
  await ev(page, `shovel(); wAs({ 'grave:seen': 0.999, 'grave:rise': 0.999 }); K.commit(); return true;`);
  await page.click('[data-testid=grave-dig]');
  await page.click('[data-testid=grave-open-quick]');
  await shot(page, 'devgrave-03-opened.png');
  await page.click('[data-testid=grave-take-2]');
  await page.click('[data-testid=grave-fill]');
  const ui1 = await ev(page, `rndReset(); return { loc: S.loc, took: g0('yk02-12').took, state: g0('yk02-12').state, relic: S.pack.some((x) => x && G.markOf(x)) || S.silver > 300 };`);
  check('[介面] 從亂葬古窯點「窯外墳場」進子場景；點墳→探墳→挖墳→快撬→取 2 件→回填，全用畫面按鈕', ui1.loc === 'fenchang' && ui1.took === 2 && ui1.state === 'dug' && ui1.relic, ui1);
  await page.click('[data-testid=grave-back]');
  const ui2 = await ev(page, `G.toMap(); return { loc: S.loc, scene: S.scene };`);
  check('[介面] 回亂葬古窯；從墳場回地圖時人在亂葬古窯（子場景沒有地圖邊）', ui2.loc === 'guyao', ui2);
  await ev(page, `reset(); S.dun = {}; S.known.guzhong = true; T(101, 10); at('guzhong'); onF(0); standSlot('niche'); S.tombUnrest.fz09.u = 1; K.commit(); return true;`);
  await shot(page, 'devgrave-04-tomb.png');
  await ev(page, `reset(); S.ferry.known = true; T(102, 21); at('fuzhao'); K.commit(); return true;`);
  await page.click('[data-testid=grave-ferry]');
  await shot(page, 'devgrave-05-ferry.png');

  // ================= 19. 嫌隙 ≥3：墓誌銘 grave=false、yz_grudge（最後做：死亡會刪檔） =================
  const a19 = await ev(page, `reset(); S.yzGrudge = 3; const ep = L.epitaph('test'); S.yzGrudge = 2; const ep2 = L.epitaph('test'); S.yzGrudge = 3; G._debug.die('試刀'); K.emit(); return { g: ep.grave, why: ep.graveReason, g2: ep2.grave, why2: ep2.graveReason, card: !!document.querySelector('[data-testid=epitaph-yz]'), text: (document.querySelector('[data-testid=epitaph-yz]') || {}).textContent };`);
  check('[驗收 19] 義莊嫌隙 ≥3：墓誌銘 grave=false、graveReason=yz_grudge，墓誌銘卡加一句；嫌隙 2 照常', a19.g === false && a19.why === 'yz_grudge' && a19.g2 === true && a19.why2 === null && a19.card, a19);
  await shot(page, 'devgrave-06-epitaph.png');

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fails) + '/' + results.length + ' PASS' + (fails ? '，' + fails + ' FAIL' : ''));
  process.exit(fails ? 1 : 0);
})();
