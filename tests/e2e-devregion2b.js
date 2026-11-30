/* 《山海錄》DEV-REGION2-B 第二區其餘 10 點、屍傀、夜閉城門 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devregion2b.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devregion2b-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-REGION2.md 6.2（10 點的表）、5.4（夜閉城門）、7（瘴氣）、8.1–8.2（屍傀、採集、伏擊）、10.4、11 的 DEV-REGION2-B。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devregion2b-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261201;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const out = { scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight, overlaps: [] };
    const texts = []; const walker = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT); let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement, cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('#tip, #shoptip, .overlay, svg')) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      Array.from(rg.getClientRects()).filter((q) => q.width > 0.5 && q.height > 0.5).forEach((q) => texts.push({ el, t: n.nodeValue.trim().slice(0, 12), q }));
    }
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j]; if (a.el === b.el) continue;
      const w = Math.min(a.q.right, b.q.right) - Math.max(a.q.left, b.q.left), h = Math.min(a.q.bottom, b.q.bottom) - Math.max(a.q.top, b.q.top);
      if (w > 2 && h > 2 && w * h > 4) out.overlaps.push([a.t, b.t]);
    }
    return out;
  });
  check('[' + label + '] 1280×720 單屏、文字不重疊', r.scrollW <= 1280 && r.scrollH <= 720 && !r.overlaps.length, { ov: r.overlaps.slice(0, 4) });
}
async function shot(page, name) {
  await page.waitForTimeout(150);
  await audit(page, name);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, ST = window.SHL_SITES; let S = G.state;'
  + 'const fresh = () => { S.combat = null; S.event = null; S.overlay = null; S.loot = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.cold = 0; S.fire = false; S.dest = null; S.destBld = null; S.sick = null; S.wanted = {}; };'
  + 'const at = (loc) => { fresh(); S.townTab = null; K.enterNode(loc); };'
  + 'const clock = (h) => { S.t = (K.dayOf(S.t) + 1) * 1440 + h * 60; };'
  // 走一趟（路上遇到旅途事件就重來）；回傳結果
  + 'const go = (from, to, h, n) => { for (let i = 0; i < (n || 30); i++) { at(from); if (h !== undefined) clock(h); S.scene = "map"; G.selectDest(to); const s0 = S.silver, t0 = S.t; G.travel(); const ev = S.event; if (ev && ev.id !== "site") { S.event = null; S.combat = null; continue; } return { loc: S.loc, scene: S.scene, night: !!(ev && ev.night), ev: ev && ev.dyn && ev.dyn.title, opts: ev && ev.dyn ? ev.dyn.opts.map((o) => o.k + (o.off ? "!" : "")).join(",") : "", paid: s0 - S.silver, h: (S.t - t0) / 60, dest: S.dest, clock: G.minOfDay(S.t) / 60 }; } return null; };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
  const URL = base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0';
  await page.goto(URL); await page.waitForSelector('[data-testid=town]');
  await ui(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); S.silver = 500; G._debug.noSick(true)`);

  // ================= 6.2：10 個點的接法與時數 =================
  const a1 = await ev(page, `const want = { zz17: 'zhenxi:1', zz18: 'zhenxi:1', zz19: 'zz13:0.5', zz21: 'zhangze:0.5', zz22: 'zhenxi:1.5', zz24: 'zz22:1.5', zz28: 'zhangze:0.5', zz31: 'zz16:0.5', zz14: 'zz17:1.5', zz15: 'zz22:2' };
    const got = {}, bad = [];
    Object.keys(want).forEach((id) => { const a = ST.INFO[id] && ST.INFO[id].attach; got[id] = a && a.to + ':' + a.h; if (got[id] !== want[id]) bad.push(id); });
    const reach = Object.keys(want).filter((id) => G.route('zhenxi', id).length && window.SHL_WORLD.GAME_NODE_OF[D.NODES[id].pt] === id).length;
    return { bad, got, reach, pts: Object.keys(want).map((id) => D.NODES[id].pt).sort().join(), reg: Object.keys(want).every((id) => D.NODES[id].reg === 'zz') };`);
  check('[6.2] 10 點都照表接上（末端／接在別的小地點上），時數 1、1、0.5、0.5、1.5、1.5、0.5、0.5、1.5、2', a1.bad.length === 0, a1);
  check('[6.2] 10 點都從鎮西城走得到、地圖點會前往該地點、算第二區', a1.reach === 10 && a1.reg && a1.pts === 'ZZ-14,ZZ-15,ZZ-17,ZZ-18,ZZ-19,ZZ-21,ZZ-22,ZZ-24,ZZ-28,ZZ-31', a1);

  // ================= 第 7 節：瘴氣濃度 =================
  const a2 = await ev(page, `const ids = ['zz14','zz15','zz17','zz18','zz19','zz21','zz22','zz24','zz28','zz31']; return ids.map((id) => id + ':' + ST.zhangLv(id)).join(',');`);
  check('[第 7 節] 瘴氣：毒沼 2；亂葬崗、劫道口 1；其餘（村、巷、渡、舊營、兩關）0', a2 === 'zz14:0,zz15:0,zz17:0,zz18:0,zz19:0,zz21:2,zz22:0,zz24:1,zz28:1,zz31:0', a2);

  // ================= 6.2：小攤、借宿、茶水 =================
  const a3 = await ev(page, `const r = {};
    const shop = (id, bid) => { at(id); G.setTab(bid); const rows = (S.shops[bid] || []).map((x) => (x.it.eq ? x.it.eq.base : x.it.k) + ':' + x.price).join(','); const c = G.innCost(); G.setTab(null); return { rows, lodge: c.lodge }; };
    r.k17 = shop('zz17', 'zz17_0').rows; r.l17 = shop('zz17', 'zz17_1').lodge;
    r.k18 = shop('zz18', 'zz18_0').rows; r.l18 = shop('zz18', 'zz18_1').lodge;
    r.t19 = D.BUILDINGS.zz19_0.type; r.l19 = shop('zz19', 'zz19_1').lodge; r.t22 = D.BUILDINGS.zz22_0.type;
    r.inn = ['zz17_1', 'zz18_1', 'zz19_1'].every((b) => D.BUILDINGS[b].asInn);
    at('zz19'); G.setTab('zz19_1'); const s0 = S.silver, t0 = S.t; G.service('lodge'); r.paid19 = s0 - S.silver; r.slept = S.t > t0; G.setTab(null);
    return r;`);
  check('[6.2] 枯柳村：小攤＋借宿 5 兩；鹽井村：粗鹽 3 兩、蒙面巾，借宿 5 兩', /salt:3/.test(a3.k18) && /mask:8/.test(a3.k18) && a3.k17.length > 0 && a3.l17 === 5 && a3.l18 === 5 && a3.inn, a3);
  check('[6.2] 東郊雜居巷：借宿 4 兩（城外最便宜，真的扣 4 兩睡一晚）、茶水打聽；瘴澤渡：茶水打聽', a3.l19 === 4 && a3.paid19 === 4 && a3.slept && a3.t19 === 'tea' && a3.t22 === 'tea', a3);

  // ================= 6.2：勢力相爭的標示、兩關只能看 =================
  const a4 = {};
  for (const id of ['zz14', 'zz15', 'zz22']) {
    await ui(page, `at('${id}')`);
    a4[id] = await page.evaluate(() => ({ f: (document.querySelector('[data-testid=site-faction]') || {}).textContent || '', look: !!document.querySelector('[data-testid=site-look]') }));
  }
  check('[6.2] 北口關、南口關、瘴澤渡標出勢力相爭；兩關有「看關」', /白虎軍／玄武軍/.test(a4.zz14.f) && /白虎軍／朱雀軍/.test(a4.zz15.f) && /白虎軍／黑水盟/.test(a4.zz22.f) && a4.zz14.look && a4.zz15.look, a4);
  await ui(page, `at('zz14')`);
  await shot(page, 'devregion2b-01-north-gate.png');

  // ================= 8.1–8.2：毒沼、亂葬崗、屍傀 =================
  const a5 = await ev(page, `const P = (id) => D.WILDS[id].points.map((p) => p.kind + ':' + (p.item || p.enemy) + ':' + p.max).join(','), W21 = D.WILDS.zz21;
    at('zz24'); const n0 = S.pack.filter((x) => x && x.k === 'bone_dust').reduce((a, x) => a + x.n, 0);
    G.gather('track', 's2'); const foe = S.combat && S.combat.enemies.map((e) => e.id).join();
    for (let i = 0; i < 40 && S.combat; i++) { S.combat.enemies.forEach((e) => (e.hp = Math.min(e.hp, 1))); S.hp = G.maxHp(); G.combatAction('attack'); } const loot = S.loot && S.loot.items.join('、'); G.lootDone();
    const n1 = S.pack.filter((x) => x && x.k === 'bone_dust').reduce((a, x) => a + x.n, 0);
    const E = D.ENEMIES.zz_puppet;
    return { p21: P('zz21'), amb21: W21.ambush && W21.ambush.enemy + ':' + W21.ambush.p, risk21: W21.risk, p24: P('zz24'), risk24: D.WILDS.zz24.risk, p28: P('zz28'), foe, loot, got: n1 - n0,
      E: [E.name, E.lv, E.hp, E.dmg.join('-'), E.heavy.join('-'), E.spd, E.armor, E.pat.join('/'), E.ic, E.drop.join(':')].join(','),
      fx9: ['zz_toad', 'zz_gu', 'zz_bandit'].map((k) => { const X = D.ENEMIES[k]; return [X.hp, X.dmg.join('-'), (X.heavy || []).join('-')].join('/'); }).join(',') };`);
  check('[8.2] 瘴澤毒沼：毒藤×1、蟾酥×1、蠱蟲蹤跡×2；採藥時蠱蟲群 0.3；風險極高', a5.p21 === 'herb:vine_du:1,herb:chan_su:1,track:zz_gu:2' && a5.amb21 === 'zz_gu:0.3' && a5.risk21 === '極高', a5);
  check('[8.2] 殃宅外亂葬崗：骨粉×1、屍傀蹤跡×1（風險高）；北坡劫道口：粗鐵×1、窮奇嘍囉蹤跡×1', a5.p24 === 'ore:bone_dust:1,track:zz_puppet:1' && a5.risk24 === '高' && a5.p28 === 'ore:ore_fe:1,track:zz_bandit:1', a5);
  check('[九 2、十 2] 第二區敵人：瘴蟾 36／4–8、蠱蟲群 26／4–7（加約三成）；窮奇嘍囉只加一成五 39／7–10（重擊 16–21），兩隻才打得過', a5.fx9 === '36/4-8/,26/4-7/,39/7-10/16-21', a5.fx9);
  check('[8.1、FIX9 九 2] 屍傀：難度 40、生命 65、傷害 8–12、重擊 20–25、速度 5、護甲 4、攻蓄毒攻、借沼屍圖示；追屍跡打得到，打贏掉骨粉', a5.E === '屍傀,40,65,8-12,20-25,5,4,atk/charge/poison/atk,bogcorpse,bone_dust:1' && a5.foe === 'zz_puppet' && a5.got === 1 && /骨粉/.test(a5.loot), a5);

  // ================= 8.2：北坡劫道口的伏擊（任何動作 0.3，世界擲骰） =================
  const a6 = await ev(page, `at('zz28'); let hit = 0, match = 0, n = 0;
    for (let i = 0; i < 40; i++) {
      fresh(); S.scene = 'wild'; G.nodeState('zz28').pts.s1 = 1; G.gather('ore', 's1');
      const raided = !!(S.combat && S.combat.enemies.some((e) => e.id === 'zz_bandit'));
      const want = K.wrnd('site-raid:zz28', K.dayOf(S.t), S.t) < 0.3;
      if (raided === want) match++; if (raided) hit++; n++;
      S.combat = null; S.scene = 'wild';
    }
    S.pack = S.pack.map((x) => (x && x.k === 'ore_fe' ? null : x)); // 挖出來的鐵別壓慢後面的腳程
    return { hit, match, n };`);
  check('[8.2] 北坡劫道口：採集時窮奇嘍囉伏擊，結果與世界擲骰（site-raid 標籤）一致；40 次中約三成', a6.match === a6.n && a6.hit >= 4 && a6.hit <= 22, a6);
  const a6b = await ev(page, `D.SITES['ZZ-28'].acts = [{ k: 'look', label: '看', note: '', text: '測試' }]; let hit = 0, match = 0;
    for (let i = 0; i < 30; i++) { at('zz28'); S.scene = 'wild'; ST.act('look'); const raided = !!S.combat; if (raided === (K.wrnd('site-raid:zz28', K.dayOf(S.t), S.t) < 0.3)) match++; if (raided) hit++; S.combat = null; }
    delete D.SITES['ZZ-28'].acts; return { hit, match };`);
  check('[8.2] 劫道口的伏擊不只採集：其他動作（看）也會擲', a6b.match === 30 && a6b.hit > 0, a6b);

  // ================= 6.2：遠征軍舊營的圖鑑與軍牌 =================
  const a7 = await ev(page, `at('zz31'); const had = S.codex.includes('c_zz_camp'); ST.act('look'); const cx = S.codex.includes('c_zz_camp');
    const tags0 = G.countItem('dogtag'); let tries = 0; const finds = [];
    while ((S.found.zz31 || 0) < 2 && tries < 60) { tries++; fresh(); S.scene = 'wild'; const f0 = S.found.zz31 || 0; G.explore(); if ((S.found.zz31 || 0) > f0) finds.push(G.countItem('dogtag') - tags0); S.event = null; S.combat = null; S.loot = null; S.scene = 'wild'; }
    return { had, cx, finds, title: window.SHL_LORE.CODEX.c_zz_camp && window.SHL_LORE.CODEX.c_zz_camp.title };`);
  check('[6.2] 遠征軍舊營：看營柱記入見聞「遠征軍舊營」；探查第 2 次得軍牌 1 塊（第 1 次沒有）', !a7.had && a7.cx && a7.finds.join() === '0,1' && a7.title === '遠征軍舊營', a7);
  await ui(page, `at('zz31')`);
  await shot(page, 'devregion2b-02-old-camp.png');

  // ================= 10.4：固定懸賞第二條 =================
  const a8 = await ev(page, `const q = S.quests.find((x) => x.id === 'b_zz_bandit'); return q && [q.town, q.kind, q.enemy, q.need, q.reward, q.status].join();`);
  check('[10.4] 固定懸賞：窮奇嘍囉 ×2（鎮西城，40 兩）', a8 === 'zhenxi,kill,zz_bandit,2,40,open', a8);

  // ================= 5.4：夜閉城門 =================
  const n1 = await ev(page, `return { day: go('poxiao', 'zhenxi', 10), shut: go('poxiao', 'zhenxi', 20) };`);
  check('[5.4] 白天破曉營→鎮西城照常進城（過路費 2 兩）', n1.day && n1.day.loc === 'zhenxi' && n1.day.scene === 'town' && n1.day.paid === 2, n1.day);
  check('[5.4] 20:00 出發、22 點後走到東口關：停在關口（已繳過路費 2 兩），跳出「等到天亮／去東郊雜居巷借宿／塞錢給守門」', n1.shut && n1.shut.loc === 'zz13' && n1.shut.night && n1.shut.opts === 'wait,lodge,bribe' && n1.shut.paid === 2 && n1.shut.clock >= 22, n1.shut);
  await shot(page, 'devregion2b-03-night-gate.png');
  const n2 = await ev(page, `const s0 = S.silver; G.eventChoose('bribe'); return { loc: S.loc, scene: S.scene, paid: s0 - S.silver, log: S.log.slice(-4).map((l) => l.text).join('｜') };`);
  check('[5.4] 塞錢給守門 5 兩：直接進城（不再收過路費）', n2.loc === 'zhenxi' && n2.scene === 'town' && n2.paid === 5, n2);
  const n3 = await ev(page, `const a = go('poxiao', 'zhenxi', 21); G.eventChoose('wait'); const w = { loc: S.loc, scene: S.scene, clock: G.minOfDay(S.t) / 60, dest: S.dest };
    S.combat = null; S.scene = 'map'; const s0 = S.silver; G.travel(); return { a, w, loc: S.loc, scene: S.scene, paid: s0 - S.silver };`);
  check('[5.4] 等到天亮：在關外露宿到天亮（露宿照既有規則睡到 5 點、至少 6 小時），目的地仍是鎮西城；天亮後進城不再收過路費', n3.a && n3.a.night && n3.w.loc === 'zz13' && n3.w.clock >= 5 && n3.w.clock <= 8 && n3.w.dest === 'zhenxi' && (n3.loc === 'zhenxi' || n3.scene === 'event' || n3.scene === 'combat') && n3.paid === 0, n3);
  const n4 = await ev(page, `const a = go('poxiao', 'zhenxi', 23); G.eventChoose('lodge'); const loc = S.loc; if (S.event) { S.event = null; S.combat = null; S.scene = 'map'; G.enterHere(); } return { a, loc, lodge: G.innCost && (G.setTab('zz19_1'), G.innCost().lodge) };`);
  check('[5.4] 去東郊雜居巷借宿：走到雜居巷（借宿 4 兩）', n4.a && n4.a.night && n4.loc === 'zz19' && n4.lodge === 4, n4);
  await ui(page, `G.setTab(null)`);
  const n5 = await ev(page, `const r = {};
    at('zz13'); clock(3); S.scene = 'map'; G.selectDest('zhenxi'); G.travel(); r.atGate = { night: !!(S.event && S.event.night), loc: S.loc }; S.event = null;
    r.poorOff = (() => { at('zz13'); clock(3); S.silver = 3; S.scene = 'map'; G.selectDest('zhenxi'); G.travel(); const o = S.event && S.event.dyn.opts.find((x) => x.k === 'bribe'); S.event = null; S.silver = 500; return !!(o && o.off); })();
    r.toGate = go('poxiao', 'zz13', 23); r.toLane = go('poxiao', 'zz19', 23); r.out = go('zhenxi', 'poxiao', 23); r.swamp = go('zhangze', 'zhenxi', 23);
    return r;`);
  check('[5.4] 夜裡人在東口關要進城：當場跳出；錢不到 5 兩時「塞錢」不能選', n5.atGate.night && n5.atGate.loc === 'zz13' && n5.poorOff, n5);
  check('[5.4] 夜裡只擋「從東口關往城裡」：走到東口關、東郊雜居巷、出城往破曉營、從瘴澤回城都照走', n5.toGate.loc === 'zz13' && !n5.toGate.night && n5.toLane.loc === 'zz19' && n5.out.loc === 'poxiao' && n5.swamp.loc === 'zhenxi' && !n5.out.night && !n5.swamp.night, n5);

  // ================= 舊存檔：沒有第二條懸賞 =================
  await ui(page, `S.quests = S.quests.filter((q) => q.id !== 'b_zz_bandit'); delete S.sites.night; delete S.sites.nightOk; at('zhenxi'); K.save()`);
  await page.goto(base + 'index.html?seed=' + SEED + '&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
  const a9 = await ev(page, `return S.quests.filter((q) => q.id === 'b_zz_bandit').length;`);
  check('[F12] 沒有第二條懸賞的存檔讀進來：補上窮奇嘍囉 ×2', a9 === 1, a9);

  check('console 0 error', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const ok = results.filter((r) => r.ok).length;
  console.log('\n結果：' + ok + '/' + results.length + ' PASS');
  process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
