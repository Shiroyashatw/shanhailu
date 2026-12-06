/* 《山海錄》DEV-NPC-B1 個人關係核心 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devnpcb.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devnpcb-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-NPC-B.md 第 12 節驗收裡屬於 B1 的 1–10、21、22（逐條寫成「[驗收 N]」斷言），另加 3.4、3.5、3.9 的效果抽查。
 * 11–20（殺、揭發、賄賂、舉薦、守墓人、換人事件、城況、首領）屬 B2、B3，不在這裡。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve.js');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devnpcb-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail === undefined ? '' : detail });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
// 版面稽核（同 tests/e2e-devnpc.js：單屏、文字不重疊不出欄）
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const out = { scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight, overlaps: [], escapes: [] };
    const inside = (r, R) => r.left >= R.left - 0.5 && r.right <= R.right + 0.5 && r.top >= R.top - 0.5 && r.bottom <= R.bottom + 0.5;
    const texts = []; const walker = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT); let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement; const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('svg') || el.closest('#tip, #shoptip, .overlay')) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const col = el.closest('.col'); const colR = col ? col.getBoundingClientRect() : null;
      Array.from(rg.getClientRects()).filter((x) => x.width > 0.5 && x.height > 0.5).forEach((x) => {
        if (colR && !inside(x, colR)) out.escapes.push(n.nodeValue.trim().slice(0, 16));
        texts.push({ el, t: n.nodeValue.trim().slice(0, 12), r: x });
      });
    }
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j]; if (a.el === b.el) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 2 && w * h > 4) out.overlaps.push([a.t, b.t]);
    }
    return out;
  });
  check('[' + label + '] 1280×720 單屏、文字不重疊不出欄', r.scrollW <= 1280 && r.scrollH <= 720 && !r.overlaps.length && !r.escapes.length, { ov: r.overlaps.slice(0, 3), esc: r.escapes.slice(0, 3) });
}
async function shot(page, name) {
  await page.waitForTimeout(120);
  await audit(page, name);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, N = window.SHL_NPC, T = N._t, R = N._rel, D = window.SHL_DATA, C = D.REL, K = G._k, TM = G.Time, LAW = window.SHL_LAW, RT = window.SHL_ROUTE; let S = G.state;'
  // UI-D：人情（引薦、還帳、借宿、傳方子）在掌櫃圖示環「對話 › 打點」那一層（可能分頁）；找到回傳 hover 文字（標籤＋說明），找不到回 null，最後環回到第一層
  + 'const tipEl = (tid) => { const TK = window.SHL_TALK; TK.open(); TK.act("lv:tip"); let h = null; for (let i = 0; i < 6; i++) { const e = document.querySelector("[data-testid=\\"" + tid + "\\"]"); if (e) { h = e.getAttribute("data-hov") || e.textContent; break; } if (!document.querySelector("[data-testid=ring-more]")) break; TK.act("page"); } TK.open(); return h; };'
  + 'const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); };'
  + 'const adv = (h) => { const end = S.t + Math.round(h * 60); while (S.t < end) { keep(); G._debug.passTime(Math.min(6, (end - S.t) / 60)); } keep(); };'
  + 'const toDay = (d, hh) => { const t = (d - 1) * 1440 + (hh === undefined ? 10 : hh) * 60; if (t > S.t) adv((t - S.t) / 60); };'
  + 'const town = (loc, tab) => { S.overlay = null; S.event = null; K.enterNode(loc); if (tab) G.setTab(tab); };'
  + 'const day = () => G.dayOf(S.t);'
  + 'const P = () => T.people();'
  + 'const H = (npc) => N.holderOf(npc);'
  + 'const full = (p) => p.sur + p.given;'
  + 'const setRl = (x, f, q, c, fl) => N.relSet(x, (r) => { r[0] = f; r[1] = q || 0; r[2] = c || 0; r[4] = fl || 0; }, "test", { quiet: true });'
  + 'const rl = (x) => N.rel(x);'
  + 'const row0 = () => G.shopRows().findIndex((r) => r.stock > 0 && r.it.k !== "eq" && !G.rowLocked(r));'
  + 'const buy1 = () => { S.pack = S.pack.map(() => null); const i = row0(); G.selectShop(i); G.buy(); };'
  + 'const pm = (bid) => LAW.priceMult(D.BUILDINGS[bid]);'
  + 'const r3 = (x) => Math.round(x * 1000) / 1000;';
const r3 = (x) => Math.round(x * 1000) / 1000;
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); require('./lib-bp').patch(page); // DEV-UI2-f：沒有 bp=flat 了，點建築裡的鈕之前先走到它所在的子頁
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  const fresh = async (seed) => { await page.goto(base + 'index.html?seed=' + (seed || SEED) + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]'); await ev(page, 'G._debug.dyn(false); if (G._debug.noSick) G._debug.noSick(true); G._debug.calmWx(true); S.silver = 5000; return true;'); };
  await fresh();

  // ================= [驗收 1] 起手不變 =================
  const a1 = await ev(page, `K.commit(); const core = localStorage.getItem(G.SAVE_KEY), pp = localStorage.getItem(G.SAVE_KEY + '.people');
    return { rl: Object.values(P()).filter((p) => p.rl).length, rel: !!T.np().rel, coreRel: /"rel":/.test(core), ppRl: /"rl":/.test(pp), pm: [pm('hy_apoth'), pm('hy_market'), pm('hy_inn')], personal: window.SHL_FAVOR.personal(H('np_baizhu').pid) };`);
  check('[驗收 1] 新局沒有任何 rl、沒有 np.rel；存檔不多一個欄位；價錢倍率照舊 1；FAVOR.personal 0', a1.rl === 0 && !a1.rel && !a1.coreRel && !a1.ppRl && a1.pm.every((x) => x === 1) && a1.personal === 0, a1);

  // ================= [驗收 2] 見面與交易 =================
  const a2 = await ev(page, `toDay(day(), 10); town('huiyao', 'hy_apoth'); buy1(); G.setTab(null); G.setTab('hy_apoth'); buy1();
    const p = H('np_baizhu'); const f1 = rl(p).fam;
    const d0 = day(); for (let d = d0 + 1; d <= d0 + 7; d++) { toDay(d, 10); town('huiyao', 'hy_apoth'); buy1(); }
    K.commit();
    return { f1, f8: rl(p).fam, tier: rl(p).tier, who: (window.SHL_TALK.open(), K.commit(), document.querySelector('[data-testid=ring-fam]')).title /* 斜視角屋裡：掌櫃的環要走到他旁邊按 E 才開 */, pm: pm('hy_apoth'), met: p.met };`);
  check('[驗收 2] 同一天進藥鋪兩次、各買一次，藥師熟識只 +2（見面 1、交易 1）', a2.f1 === 2, a2);
  check('[驗收 2] 連 8 天 → 熟人；交情塊寫「熟人」（UI-D：建築頭名牌拿掉，改看掌櫃圖示環的交情塊 hover）；藥鋪買價 ×0.97', a2.f8 >= 15 && a2.tier === 'known' && /交情 熟人/.test(a2.who) && r3(a2.pm) === 0.97, a2);
  await shot(page, 'devnpcb-01-known-plate.png');

  // ================= [驗收 3] 折扣相乘與下限 =================
  const a3 = await ev(page, `const p = H('np_baizhu'); setRl(p, 30); window.SHL_FAVOR.F().v.huiyao = 100;
    const B = D.BUILDINGS.hy_apoth, m1 = pm('hy_apoth');
    RT.ensure(); RT.I().guilds.xuanhu = { rank: 2, since: 0, feats: [] };
    const row = G.shopRows()[row0()], g = RT.buyMult(row, B);
    delete RT.I().guilds.xuanhu; window.SHL_FAVOR.F().v.huiyao = 0;
    return { m1, g, tot: r3(m1 * g), karma: S.karma.tier, fav: window.SHL_FAVOR.tier('huiyao') };`);
  check('[驗收 3] 灰窯恩人＋老交情＋常人：回春藥鋪 ×0.90（不是 0.855）；再乘懸壺社藥師 ×0.72', r3(a3.m1) === 0.9 && a3.g === 0.8 && a3.tot === 0.72, a3);

  // ================= [驗收 4] 仇：偷天星分號被發現 =================
  const a4 = await ev(page, `town('huiyao', 'hy_market'); const p = H('np_qian'); const BK = window.SHL_BLACK; const r0 = K.rnd; K.rnd = () => 0.99;
    const got = []; const f = TM.on('black.steal', (e) => got.push(e));
    const res = BK.steal(String(row0())); K.rnd = r0;
    const after = rl(p), m = pm('hy_market'), ch = !!(S.event && S.event.law === 'check');
    if (ch) LAW.choose('c_flee'); const fled = rl(p);
    S.event = null; S.scene = 'town';
    return { res, ev: got.length, after, m: r3(m), ch, fled, pid: p.pid };`);
  check('[驗收 4] 偷竊被發現：分號掌櫃仇 +2、買價 ×1.10（js/black.js 發 black.steal）', a4.res && a4.res.det && a4.ev >= 1 && a4.after.chou === 2 && a4.m === 1.1, a4);
  check('[3.3] 被當場抓到又跑了：仇共 +3、熟識 −15（歸 0）', !a4.ch || (a4.fled.chou === 3 && a4.fled.fam === 0), a4);
  const a4b = await ev(page, `const inn = H('np_liu'); setRl(inn, 0, 0, 1); town('huiyao', 'hy_inn'); const n0 = S.rumors.length; G.hearRumor(); const noRumor = S.rumors.length === n0 && /不肯跟你多說/.test(S.log.slice(-1)[0].text);
    setRl(inn, 0, 0, 0);
    N.kill('np_qian', { by: 'world' }); T.fill(D.SEATS.seat_hy_star, day()); const q = H('np_qian');
    return { noRumor, newP: q.pid !== ${a4.pid}, m: pm('hy_market') };`);
  check('[驗收 4] 嫌隙的客棧老闆不賣傳聞；換了掌櫃（外派新人）後恢復原價', a4b.noRumor && a4b.newP && a4b.m === 1, a4b);

  // ================= [驗收 5] 花人情：引薦 =================
  const a5 = await ev(page, `const p = H('np_baizhu'); setRl(p, 15, 1); town('huiyao', 'hy_apoth'); K.commit();
    S.pack = S.pack.map(() => null); K.addItem({ k: 'herb_zx', n: 3 });
    const btn = tipEl('rel-intro') !== null; const ok0 = RT.canJoin('xuanhu').ok;
    N.relAct('intro'); const after = rl(p), n1 = RT.canJoin('xuanhu');
    setRl(p, 15, 1, 0, after.flags); K.commit(); const btn2 = tipEl('rel-intro') !== null;
    RT.join('xuanhu'); const joined = RT.rankOf('xuanhu') === 0 && G.countItem('herb_zx') === 0;
    return { btn, ok0, n1: n1.trial && n1.trial.n, ok: n1.ok, qing: after.qing, flag: !!(after.flags & C.FLAG.intro), btn2, joined, pend: Object.keys(T.np().rel.intro).length, base: D.ROUTES.xuanhu.gates[0].trial.n };`);
  check('[驗收 5] 熟人＋人情 1 的藥師引薦：懸壺社入門考驗 6 份 → 3 份（帶 3 份就能入會）；人情變 0；第二次沒有引薦按鈕', a5.btn && !a5.ok0 && a5.base === 6 && a5.ok && a5.n1 === 3 && a5.qing === 0 && a5.flag && !a5.btn2 && a5.joined && a5.pend === 0, a5);
  await ev(page, `if (T.np().rel) T.np().rel.intro = {}; return 1;`);

  // ================= [驗收 6] 作保 =================
  const a6 = await ev(page, `town('duyin'); const p = H('np_ding'); const pct = () => { const b = 0.3; return Math.round((b + TM.modAdd('law.talkP', { p: b })) * 100); }; /* UI-D：選項不再寫成功率，改讀盤查說服的修正器（law.talkP，基準 30%） */
    LAW.openCheck('duyin', 'wang', [{ id: 'steal' }], { then: 'enter' }); const p0 = pct(); S.event = null;
    setRl(p, 15, 1); LAW.openCheck('duyin', 'wang', [{ id: 'steal' }], { then: 'enter' }); const p1 = pct();
    LAW.choose('c_talk'); const after = rl(p); S.event = null; S.scene = 'town'; S.case = null;
    return { p0, p1, qing: after.qing };`);
  check('[驗收 6] 渡陰守關老卒熟人＋人情 1：盤查說服成功率 +25%（上限 90%）；之後老卒人情 −1', a6.p1 === Math.min(90, a6.p0 + 25) && a6.qing === -1, a6);

  // ================= [驗收 7] 繼承 =================
  await fresh();
  const a7 = await ev(page, `const p = H('np_shigan'); setRl(p, 30, 2); N.kill('np_shigan', { by: 'world' }); T.fill(D.SEATS.seat_hy_smith, day()); R.checkInh(); const q = H('np_shigan');
    const r1 = rl(q); setRl(q, 30, 2);
    TM.emit('law.deed', { id: 'kill_innocent', seen: true }); N.kill('np_shigan', { by: 'player' }); T.fill(D.SEATS.seat_hy_smith, day()); R.checkInh(); const q2 = H('np_shigan');
    return { heir: q.kin === p.pid && q.sur === p.sur, r1, kill: rl(q2), heir2: q2.kin === q.pid };`);
  check('[驗收 7] 石記鐵匠（世襲）老交情、人情 2，死後世襲繼任者熟識 15、人情 1', a7.heir && a7.r1.fam === 15 && a7.r1.qing === 1, a7);
  check('[驗收 7] 你殺了他而且被看見，繼任者仇 6', a7.heir2 && a7.kill.chou === 6, a7);

  // ================= [驗收 8] 淡掉 =================
  const a8 = await ev(page, `const ps = [H('np_zhou'), H('np_yabo'), H('np_zhang'), H('np_ge')]; const d0 = day();
    setRl(ps[0], 20); setRl(ps[1], 16, 0, 0, C.FLAG.wasOld); setRl(ps[2], 0, 0, 6); setRl(ps[3], 0, 0, 2);
    for (let d = d0 + 1; d <= d0 + 50; d++) R.daily(d); const f50 = rl(ps[0]).fam, c40 = rl(ps[3]).chou;
    for (let d = d0 + 51; d <= d0 + 300; d++) R.daily(d);
    return { f50, floor: rl(ps[1]).fam, blood: rl(ps[2]).chou, c40 };`);
  check('[驗收 8] 熟識 20，50 日沒往來 → 19；到過老交情的不跌破 15；血仇不淡；仇 2 → 40 日後 1', a8.f50 === 19 && a8.floor === 15 && a8.blood === 6 && a8.c40 === 1, a8);

  // ================= [驗收 9] 上限 300 =================
  await fresh();
  const a9 = await ev(page, `const np = T.np(); for (const t of D.NPC.TOWNS) np.pop[t].lat['0'] = 400; const list = [];
    for (let i = 0; i < 300; i++) { const p = T.materialize(D.NPC.TOWNS[i % 4]); setRl(p, 1); p.rl[3] = 100 + i; list.push(p); }
    list[0].tie = true; list[1].rl[1] = 1; list[3].rl[3] = 50; // 最舊的那個有牽連；第二個有人情；第四個改成最舊的「沒牽連、人情 0、仇 0、沒旗標」
    const n0 = Object.values(P()).filter((p) => p.rl).length;
    const x = T.materialize('huiyao'); setRl(x, 1);
    return { n0, n1: Object.values(P()).filter((p) => p.rl).length, gone: !list[3].rl, keep0: !!list[0].rl, keep1: !!list[1].rl, keep2: !!list[2].rl, x: !!x.rl };`);
  check('[驗收 9] 塞第 301 個：刪的是人情 0、仇 0、沒旗標裡最舊的那一個；有 tie、有人情的不刪', a9.n0 === 300 && a9.n1 === 300 && a9.gone && a9.keep0 && a9.keep1 && a9.keep2 && a9.x, a9);

  // ================= [驗收 10] 存檔大小 =================
  const a10 = await ev(page, `const P8 = {}; const np = T.np(); let n = 0;
    for (const t of D.NPC.TOWNS) np.pop[t].lat['0'] = 4000;
    while (n < 8000) { const p = T.materialize(D.NPC.TOWNS[n % 5]); if (n % 2) { p.met = 3; for (let i = 0; i < 5; i++) p.bio.push([100 + i, 'appoint', p.town]); if (n % 100 === 1) p.tie = true; } P8[p.pid] = p; n++; }
    const len0 = T.encodeAll({ np, people: P8, chron: [] }).p.length;
    let k = 0; for (const id in P8) { if (k >= 300) break; const p = P8[id]; p.rl = [32, 2, 0, 415, 5]; k++; }
    const len1 = T.encodeAll({ np, people: P8, chron: [] }).p.length;
    return { len0, len1, diff: len1 - len0, per: (len1 - len0) / 300, tie: Object.values(P8).filter((p) => p.tie).length };`);
  check('[驗收 10] 8,000 人半輕半完整＋300 筆 rl＋80 人 tie ≤ 150 萬字元（目標 ≤ 102 萬）；一筆 rl 約 21 字元', a10.len1 <= 1020000 && a10.tie === 80 && a10.per <= 22, a10);

  // ================= 3.4 效果抽查：賒帳、借宿、傳方子、通風報信 =================
  await fresh();
  const e1 = await ev(page, `town('huiyao', 'hy_apoth'); const p = H('np_baizhu'); setRl(p, 30); S.silver = 0; const c = G.buyPrice(G.shopRows()[row0()]);
    buy1(); const cr = T.np().rel && T.np().rel.credit[p.pid]; K.commit(); const btn = tipEl('rel-repay');
    const d0 = day(); for (let d = d0 + 1; d <= d0 + 11; d++) R.daily(d);
    return { c, silver: S.silver, cr, btn, after: rl(p), left: !!T.np().rel.credit[p.pid] };`);
  check('[3.4 賒帳] 老交情的店銀兩不夠可記帳（≤10 兩、10 日內還）；有「還帳」按鈕；逾期：人情 −1、仇 +2、熟識 −10、帳勾銷', e1.c <= 10 && e1.cr && e1.cr.n === e1.c && e1.silver === 0 && /還帳/.test(e1.btn || '') && e1.after.qing === -1 && e1.after.chou === 2 && e1.after.fam === 20 && !e1.left, e1);
  const e2 = await ev(page, `toDay(day() + 1, 21); town('huiyao', 'hy_inn'); const p = H('np_liu'); setRl(p, 30); S.fat = 80; const s0 = S.silver, t0 = S.t;
    S.fat = 80; N.relAct('lodge'); const a = { fat: S.fat, paid: s0 - S.silver, slept: S.t - t0 >= 360 };
    town('huiyao', 'hy_inn'); K.commit(); const again = tipEl('rel-lodge') !== null;
    return Object.assign(a, { again });`);
  check('[3.4 借宿] 老交情的客棧老闆：睡一夜不收錢、疲累清零；3 日內不能再借', e2.fat === 0 && e2.paid === 0 && e2.slept && !e2.again, e2);
  const e3 = await ev(page, `const p = H('np_baizhu'); setRl(p, 30, 2, 0, C.FLAG.master); town('huiyao', 'hy_apoth'); K.commit(); const btn = tipEl('rel-teach') !== null;
    const kl = G.Craft.knownList('yao'), had = kl.includes('r_zx'); N.relAct('teach');
    return { btn, had, now: G.Craft.knownList('yao').includes('r_zx') || G.Craft.knownList('yao').includes('r_zhang'), qing: rl(p).qing, flag: !!(rl(p).flags & C.FLAG.taught) };`);
  check('[3.4 傳方子] 老交情＋師徒旗標＋花 2：藥師傳一張懸壺社社徒方子，人情 −2，一生一次', e3.btn && e3.now && e3.qing === 0 && e3.flag, e3);
  await ev(page, `town('duyin', 'dy_inn'); return 1;`);
  const e4 = await ev(page, `const p = H('np_han'); setRl(p, 15); S.loc = 'duyin'; S.world.next = day() + 1; S.world.tide = null; R.inform(); return S.log.slice(-1)[0].text;`);
  check('[3.4 通風報信] 熟人百夫長：獸潮前一晚 20:00 一行日誌', /悄悄跟你說/.test(e4) && /守線/.test(e4), e4);

  // ================= 3.5 仇家 =================
  const e5 = await ev(page, `town('huiyao', 'hy_board'); const p = H('np_zhou'); setRl(p, 0, 0, 1); const q = S.quests.find((x) => x.town === 'huiyao' && x.status === 'open' && !x.giver);
    if (q) G.questAct(q.id); const refused = q ? q.status === 'open' : null; setRl(p, 0, 0, 0);
    return { refused, log: S.log.slice(-1)[0].text };`);
  check('[3.5] 嫌隙的里正不簽委託給你', e5.refused === true, e5);
  const e6 = await ev(page, `town('huiyao'); const x = T.materialize('huiyao'); setRl(x, 0, 0, 6); const w0 = K.wrnd; K.wrnd = (tag, a, i) => (tag === 'rel:rev' ? 0 : w0(tag, a, i));
    const pv = { edges: [{ a: 'huiyao', b: 'yizhan' }] }; const hit = N.relTravel('huiyao', 'yizhan', pv); const foes = S.combat ? S.combat.enemies.map((e) => e.id) : [];
    S.combat = null; S.scene = 'town'; const again = N.relTravel('huiyao', 'yizhan', pv); K.wrnd = w0;
    return { hit, foes, again, ext: S.log.slice(-1)[0].text };`);
  check('[3.5 血仇] 從他所在的鎮出發：仇家攔路（2 名劫匪）；同一個仇家 30 日內不再攔', e6.hit && e6.foes.join() === 'bandit,bandit' && !e6.again, e6);
  const e7 = await ev(page, `const x = T.materialize('huiyao'); TM.emit('npc.rob', { pid: x.pid, seen: true }); const a = rl(x).chou; TM.emit('npc.kidnap', { pid: x.pid, knew: true }); TM.emit('npc.rob', { pid: 999999 });
    return { a, b: rl(x).chou, fam: rl(x).fam };`);
  check('[3.3] 「搶他」「綁他」的事件（SPEC-EVIL 之後發）：仇 +3、設成 6；對不存在的人不出錯', e7.a === 3 && e7.b === 6 && e7.fam === 0, e7);

  // ================= 3.2 來源抽查 =================
  const s1 = await ev(page, `const pids0 = new Set(Object.keys(P())); let hit = null;
    for (let i = 0; i < 40 && !hit; i++) { const n0 = Object.keys(P()).length; TM.emit('heal.cured', { patient: { entry: 'hy_apoth', day: day(), i, severe: i % 2 === 1 } }); if (Object.keys(P()).length > n0) hit = { i, p: Object.values(P()).find((p) => !pids0.has(String(p.pid))) }; }
    const h = hit && rl(hit.p);
    G._k.gameEvent('dyn.saved', { key: 'ev_bonepicker', dest: 'huiyao' }); const sv = Object.values(P()).filter((p) => p.rl && (p.rl[4] & C.FLAG.saved))[0];
    toDay(day() + 1, 9); const q = H('np_zhou'); setRl(q, 0); town('huiyao'); TM.emit('quest.claimed', { loc: 'huiyao', giver: null }); TM.emit('quest.claimed', { loc: 'huiyao', giver: null }); TM.emit('quest.claimed', { loc: 'huiyao', giver: null });
    return { heal: hit && { i: hit.i, fam: h.fam, qing: h.qing }, save: sv && { fam: sv.rl[0], qing: sv.rl[1], tie: sv.tie }, quest: rl(q), personal: window.SHL_FAVOR.personal(q.pid) };`);
  check('[3.2 治病] 病患 25% 是真的居民：實體化、熟識 +5、人情 +1（重症 +2）', s1.heal && s1.heal.fam === 5 && s1.heal.qing === (s1.heal.i % 2 ? 2 : 1), s1);
  check('[3.2 救命] 路上救下的人：熟識 +10、人情 +3、救命旗標、tie', s1.save && s1.save.fam === 10 && s1.save.qing === 3 && s1.save.tie, s1);
  check('[3.2 委託] 交灰窯委託板的委託算里正：熟識 +2（每日最多 +3）、人情每季最多 +2；FAVOR.personal 讀得到', s1.quest.fam === 3 && s1.quest.qing === 2 && s1.personal === Math.round(3 / 5) + 4, s1);

  // ================= [驗收 21] 舊人名 =================
  await fresh();
  const a21 = await ev(page, `town('huiyao', 'hy_market'); const lines = []; for (let i = 0; i < 8; i++) { G.talk('np_qian'); lines.push(S.say.text); }
    const L = lines.find((t) => /藥草你找/.test(t)) || '';
    const ap = N.callName(H('np_baizhu')), sm = N.callName(H('np_shigan'));
    N.kill('np_baizhu', { by: 'world' }); const act = H('np_baizhu'); if (act) N.kill(act.pid, { by: 'world' });
    S.talk.np_qian = lines.indexOf(L); G.talk('np_qian'); const L2 = S.say.text;
    return { L, ap, sm, L2, vac: !H('np_baizhu') };`);
  check('[驗收 21] 天星分號掌櫃的閒談不再出現「白朮」「石敢」，換成現任藥師與鐵匠的稱呼', a21.L && !/白朮|石敢|\{np:/.test(a21.L) && a21.L.includes(a21.ap) && a21.L.includes(a21.sm), a21);
  check('[驗收 21] 藥師出缺時換成「回春藥鋪藥師」', a21.vac && a21.L2.includes('回春藥鋪藥師'), a21);
  const a21b = await ev(page, `const ln = window.SHL_LORE ? JSON.stringify(window.SHL_LORE) : ''; return { old: /霍青|馬六|白朮|石敢/.test(ln), name: D.NPCS.np_huo.name };`);
  check('[驗收 21] lore 不再寫死霍青、馬六、白朮、石敢（教頭的日誌讀現任名字）', !a21b.old && !!a21b.name, a21b);

  // ================= [驗收 22] 畫面：人情簿、名牌的仇、借宿按鈕 =================
  await ui(page, `toDay(day(), 12); const a = H('np_shigan'); setRl(a, 32, 2, 0, C.FLAG.master); setRl(H('np_liu'), 18, 1); setRl(H('np_qian'), 0, 0, 3); setRl(H('np_zhou'), 9, -1);
    town('huiyao', 'hy_market')`);
  const w22 = await ev(page, `return (window.SHL_TALK.open(), K.commit(), document.querySelector('[data-testid=ring-fam]')).title /* 斜視角屋裡：掌櫃的環要走到他旁邊按 E 才開 */;`); // UI-D：建築頭名牌拿掉，仇檔寫在掌櫃圖示環交情塊的 hover
  check('[驗收 22] 結怨的掌櫃交情塊寫「結怨」', /仇 結怨/.test(w22), w22);
  await shot(page, 'devnpcb-02-feud-plate.png');
  await ui(page, `town('huiyao', 'hy_inn')`);
  const b22 = await ev(page, `return tipEl('rel-lodge') !== null;`); // DEV-UI2-f：人情（借宿、引薦…）在對話面板；UI-D：在圖示環打點那一層
  check('[驗收 22] 熟人＋人情的客棧老闆：建築裡出現「借宿」按鈕', b22);
  await shot(page, 'devnpcb-03-lodge-btn.png');
  await ui(page, `G.setJournalTab('npc'); G.setOverlay('journal')`);
  const j22 = await ev(page, `const el = document.querySelector('[data-testid=rel-list]'); return { n: el ? el.querySelectorAll('details').length : 0, tab: !!document.querySelector('[data-testid=rel-head]') && !!document.querySelector('[data-testid=npc-chron]'), text: el ? el.textContent.slice(0, 80) : '' };`);
  check('[驗收 22] 記事「人情簿」頁列出有關係的人（熟識檔、人情、仇檔）', j22.tab && j22.n >= 4 && /老交情/.test(j22.text), j22);
  if (WANT_SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.waitForTimeout(120); await page.screenshot({ path: path.join(SHOTS, 'devnpcb-04-relbook.png'), clip: { x: 0, y: 0, width: 1280, height: 720 } }); console.log('SHOT  docs/evidence/shots-devnpcb-1130/devnpcb-04-relbook.png'); }
  await ui(page, `G.setOverlay(null)`);

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
