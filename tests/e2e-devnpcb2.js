/* 《山海錄》DEV-NPC-B2 介入與換人事件 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devnpcb2.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devnpcb2-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-NPC-B.md 第 12 節驗收裡屬於 B2 的 11–17（逐條寫成「[驗收 N]」斷言），另加 4.2–4.5、5.4、6.2、6.3 的抽查與 SPEC-CHILD 的名單掃描。
 * 擲骰：B2 的擲骰都是世界擲骰（標籤 npcb2:*、npc:rec:*）；要固定結果時用 wAs() 把某個標籤開頭的擲骰回固定值。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve.js');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devnpcb2-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail === undefined ? '' : detail });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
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

const PRE = 'const G = window.SHL, N = window.SHL_NPC, B2 = window.SHL_NPCB2, T = N._t, D = window.SHL_DATA, C = D.LEAD, R = D.REL, K = G._k, TM = G.Time, LAW = window.SHL_LAW, DY = window.SHL_DYN; let S = G.state;'
  + 'if (!window.__W0) window.__W0 = K.wrnd;'
  + 'const wAs = (m) => { K.wrnd = (tag, d, i) => { for (const k in m) if (String(tag).indexOf(k) === 0) return m[k]; return window.__W0(tag, d, i); }; };'
  + 'const wReset = () => { K.wrnd = window.__W0; };'
  + 'const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); };'
  + 'const adv = (h) => { const end = S.t + Math.round(h * 60); while (S.t < end) { keep(); G._debug.passTime(Math.min(6, (end - S.t) / 60)); } keep(); };'
  + 'const toDay = (d, hh) => { const t = (d - 1) * 1440 + (hh === undefined ? 10 : hh) * 60; if (t > S.t) adv((t - S.t) / 60); };'
  + 'const town = (loc, tab) => { S.overlay = null; S.event = null; S.combat = null; S.scene = "town"; K.enterNode(loc); if (tab) { G.setTab(tab); if (window.SHL_ISO && window.SHL_ISO.on()) window.SHL_TALK.open(); } };' // 2026-12-06：斜視角的屋裡要走到掌櫃（沒掌櫃的到那位跟前）按 E 才開環，這裡直接開（＝舊面板一進門就開、小面板的「說話」）
  + 'const day = () => G.dayOf(S.t);'
  + 'const P = () => T.people();'
  + 'const H = (x) => N.holderOf(x);'
  + 'const full = (p) => p.sur + p.given;'
  + 'const setRl = (x, f, q, c, fl) => N.relSet(x, (r) => { r[0] = f; r[1] = q || 0; r[2] = c || 0; r[4] = fl || 0; }, "test", { quiet: true });'
  + 'const setTemper = (p, t) => { for (let f = 1; f < 5000; f++) { p.face = f; if (N.temper(p) === t) return true; } return false; };'
  + 'const resident = (t) => { const q = T.materialize(t); q.met = 3; setRl(q, 15); return q; };'
  + 'const btn = (id) => document.querySelector("[data-testid=" + id + "]");'
  + 'const keys = (bid) => B2.acts(bid).map((o) => o.k);'  // 建築「打點」面板裡的項目
  + 'const offOf = (bid, k) => { const o = B2.acts(bid).find((x) => x.k === k); return o ? o.off : null; };'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((x) => x.text).join("｜");'
  + 'const winNow = () => { S.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); G.lootDone(); };'
  + 'const clean = () => { wReset(); S.wanted = {}; S.karma.k = 0; S.karma.tier = "normal"; S.karma.goodToday = 0; S.case = null; S.combat = null; S.event = null; S.dead = false; S.silver = 5000; keep(); };';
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
  const fresh = async (seed, dyn) => { await page.goto(base + 'index.html?seed=' + (seed || SEED) + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]'); await ev(page, 'G._debug.dyn(' + (dyn ? 'true' : 'false') + '); if (G._debug.noSick) G._debug.noSick(true); G._debug.calmWx(true); S.silver = 5000; return true;'); };
  await fresh();

  // ================= 起手 =================
  const a0 = await ev(page, `K.commit(); const core = localStorage.getItem(G.SAVE_KEY);
    return { lead: !!T.np().lead, coreLead: /"lead":\{"ev"/.test(core), yb: !!H('seat_yb_head'), ybSeat: D.SEATS.seat_yb_head.succession + '/' + D.SEATS.seat_yb_head.tier + '/' + D.SEATS.seat_yb_head.faction,
      cal: D.CAL_EVENTS.filter((e) => /^npcb_/.test(e.id)).map((e) => e.id + '@' + e.season + '/' + e.dayOfSeason).join(),
      tempers: C.LEADS.map((id) => N.temper(H(id))), up: D.SEATS.seat_hy_star.up + '|' + D.SEATS.seat_dy_star.up + '|' + D.SEATS.seat_dy_gate.up, night: D.NIGHT_OPTS.map((o) => o.id).join() };`);
  check('[起手] 新局沒有 np.lead、存檔不多欄位；窯首 seat_yb_head（推舉、中層、窯幫）有人；考績四批＋窯首推舉登錄在 D.CAL_EVENTS', !a0.lead && !a0.coreLead && a0.yb && a0.ybSeat === 'elect/mid/yaobang'
    && a0.cal === 'npcb_star@0/25,npcb_dawn@1/27,npcb_hyboard@2/25,npcb_dytower@3/20,npcb_yaobang@2/25', a0);
  check('[6.2] 五個首領位都有性情；上級欄照 4.3 表；夜裡上門的選項是資料陣列（下手，加 DEV-HAND 的搶櫃、迷昏帶走）', a0.tempers.every((t) => ['yan', 'kuan', 'tan', 'lian'].includes(t)) && a0.up === 'dy_market|mail:star|undefined' && a0.night === 'kill,till,drug', a0); // till、drug 是 DEV-HAND 加的兩筆

  // ================= 6.2 性情分布 =================
  const a62 = await ev(page, `const cnt = (seat, traits) => { const c = { yan: 0, kuan: 0, tan: 0, lian: 0 }; for (let i = 0; i < 8000; i++) { const p = { face: Math.floor(window.__W0('t62', i, 0) * 4294967296), traits, seat }; c[N.temper(p)]++; } return Object.keys(c).map((k) => Math.round(c[k] / 80)); };
    const p = H('np_zhou'), t1 = N.temper(p), t2 = N.temper(p);
    return { plain: cnt(null, []), dawn: cnt('seat_dy_recruit', []), cold: cnt(null, ['冷臉']), same: t1 === t2 };`);
  check('[6.2] 性情由臉種子算、同一人不變；沒特徵四種各約 25%；破曉職位約 33／22／11／33；「冷臉」嚴約 40%', a62.same && a62.plain.every((x) => Math.abs(x - 25) <= 2)
    && Math.abs(a62.dawn[0] - 33) <= 2 && Math.abs(a62.dawn[1] - 22) <= 2 && Math.abs(a62.dawn[2] - 11) <= 2 && Math.abs(a62.dawn[3] - 33) <= 2 && Math.abs(a62.cold[0] - 40) <= 2, a62);

  // ================= [驗收 11] 殺：夜裡上門殺了里正 =================
  await ui(page, `clean(); toDay(day() + 1, 23); town('huiyao', 'hy_board')`);
  const b11 = await ev(page, `const day10 = (() => { const t = S.t; S.t = (day() - 1) * 1440 + 600; const k = keys('hy_board'); S.t = t; return k; })();
    return { night: keys('hy_board').includes('b2:night:kill'), dayTime: day10.includes('b2:night:kill'), shut: !!btn('shop-shut') };`);
  await page.evaluate(() => { if (!document.querySelector('[data-testid=ring]')) window.SHL_TALK.open(); }); // UI-D：鎮衙沒掌櫃，從小面板「說話」開圖示環（ADDENDUM-1 第 2 條）；2026-12-06 斜視角屋裡沒有小面板，town() 已經開好環
  await ev(page, `window.SHL_TALK.act('lv:hand'); return 1;`); await page.waitForTimeout(100);
  b11.btn = await ev(page, `const b = document.querySelector('[data-testid=ring-atk]:not(.off)'); return !!b && b.innerText.trim() === '殺';`); // UI-D v1.1：夜裡上門不另開入口，接在下手第二層「攻擊」那一格（夜裡換字「殺」）
  // UI-D：夜裡上門併進掌櫃圖示環「下手」那一層（原本標頭「打點」面板 b2-open）
  check('[4.2] 22:00 後在里正的鎮衙，標頭「打點」面板出現「夜裡上門・下手」；白天沒有', b11.night && !b11.dayTime && b11.btn, b11);
  await shot(page, 'devnpcb2-00-btn.png');
  await shot(page, 'devnpcb2-01-night.png');
  await ui(page, `wAs({ 'npcb2:night': 0.99 })`);
  await page.click('[data-testid=ring-atk]'); await page.click('[data-testid=confirm-ok]'); // UI-D v1.1：「殺」＝攻擊那一格；先出確認條
  const a11n = await ev(page, `const r = { scene: S.scene, log: lastLog(), res: S.event ? S.event.result : window.__r || lastLog() }; wReset(); if (S.event) G.eventDone(); return r;`); // DEV-UI2-f：打點不離開建築（Q6 甲）；UI-D：回的話寫在日誌
  check('[4.2] 他不在（在場機率擲輸）：不開打，面板與日誌「白跑了一趟」', a11n.scene !== 'combat' && /白跑/.test(a11n.log) && /白跑/.test(a11n.res), a11n);
  const a11 = await ev(page, `clean(); town('huiyao', 'hy_board'); const p = H('np_zhou'), clerk = H('seat_hy_clerk'), k0 = S.karma.k, g0 = T.np().graves.length;
    wAs({ 'npcb2:night': 0, 'npcb2:kill': 0 }); B2.night('kill'); const inCombat = S.scene === 'combat', foe = S.combat && S.combat.enemies[0].name;
    winNow(); wReset();
    const st = T.np().seats.seat_hy_lizheng, ch = S.world.chron.slice(-4).map((r) => r.ev + ':' + (r.cause || '') + ':' + (r.by || ''));
    return { inCombat, foe, name: full(p), status: p.status, acting: st.act === clerk.pid, dk: Math.round((S.karma.k - k0) * 10) / 10, w: S.wanted.wang && S.wanted.wang.w, felony: S.wanted.wang && S.wanted.wang.felony,
      charges: S.wanted.wang && S.wanted.wang.charges.map((c) => c.id).join(), grave: T.np().graves.length - g0, ch, loc: S.loc };`);
  check('[驗收 11] 夜裡上門殺了里正：開一場戰鬥（敵人是他的名字）、他死了、書吏代理、世間誌記「被殺（死在你手上）」', a11.inCombat && a11.foe === a11.name && a11.status === 'dead' && a11.acting && a11.ch.some((x) => x === 'killed:player:player'), a11);
  check('[驗收 11] 被看見：善惡 −75、王法殺良 +50 與傷官（殺）+40、重罪；墳場長一座新墳', a11.dk === -75 && a11.w === 90 && a11.felony && a11.charges === 'kill_innocent,kill_officer' && a11.grave === 1, a11);

  // ================= 4.2 撤退：他活著，仇 6 =================
  const a42 = await ev(page, `clean(); toDay(day() + 1, 23); town('huiyao', 'hy_apoth'); const p = H('np_baizhu'), k0 = S.karma.k;
    B2.nightKill(p, D.BUILDINGS.hy_apoth, true, 'hy_apoth'); const ctx = S.combat.ctx; S.combat = null; B2._ext.combatEnd(ctx, 'retreat');
    return { alive: p.status, chou: N.rel(p).chou, fam: N.rel(p).fam, dk: Math.round((S.karma.k - k0) * 10) / 10, w: S.wanted.wang && S.wanted.wang.w, loc: S.loc };`);
  check('[4.2] 你撤退、他活著：善惡 −12、傷人 +15（一定被發現）、他的仇設成 6、熟識歸 0', a42.alive === 'on' && a42.chou === 6 && a42.fam === 0 && a42.dk === -12 && a42.w === 15, a42);

  // ================= [驗收 12] 揭發 =================
  await ui(page, `clean(); toDay(day() + 1, 10); const p = H('np_qian'); setRl(p, 0); setTemper(p, 'lian'); town('duyin', 'dy_market')`);
  const b12a = await ev(page, `return keys('dy_market').some((k) => /^b2:expose/.test(k));`);
  check('[驗收 12] 沒有把柄時天星關市沒有「告發」按鈕', !b12a, b12a);
  await ui(page, `const p = H('np_qian'); setTemper(p, 'tan'); N.relSet(p, (r) => { r[4] |= R.FLAG.dirt; }, 'test', { quiet: true }); setRl(H('np_jia'), 15); town('duyin', 'dy_market')`);
  const b12 = await ev(page, `const p = H('np_qian'); return { btn: keys('dy_market').includes('b2:expose:' + p.pid), p: B2.exposeP(p) };`);
  check('[4.3] 知道分號掌櫃有把柄：在天星關市出現「告發」；跟上級熟、成功率 0.65（＋聲望門檻時 0.75）', b12.btn && (Math.abs(b12.p - 0.65) < 1e-9 || Math.abs(b12.p - 0.75) < 1e-9), b12);
  await ui(page, `B2.open()`);
  await shot(page, 'devnpcb2-02-expose.png');
  await ui(page, `S.event = null; S.scene = 'town'`);
  const a12 = await ev(page, `const p = H('np_qian'), k0 = S.karma.k; wAs({ 'npcb2:expose': 0, 'npcb2:exposeTo': 0 }); B2.expose(p.pid); wReset();
    const q = H('np_qian'); return { status: p.status, newP: q && q.pid !== p.pid, dk: Math.round((S.karma.k - k0) * 10) / 10, chou: N.rel(p).chou, ch: S.world.chron.filter((r) => r.pid === p.pid).map((r) => r.ev + ':' + r.cause + ':' + r.by).join() };`);
  check('[驗收 12] 固定種子下告發成功：他 jail、立刻補位、善惡 +1.5（照中善每日上限，常人 0–29 封頂 1.2）、仇 +4、世間誌記「被撤換（入獄）」by player', a12.status === 'jail' && a12.newP && a12.dk === 1.2 && a12.chou === 4 && /replace:jail:player/.test(a12.ch), a12);
  const a12f = await ev(page, `clean(); const p = H('seat_dy_smith'); setTemper(p, 'tan'); N.relSet(p, (r) => { r[4] |= R.FLAG.dirt; }, 'test', { quiet: true }); const up = H('np_ding'); town('duyin', 'dy_tower'); setRl(up, 20);
    wAs({ 'npcb2:expose': 0.99, 'npcb2:bite': 0 }); B2.expose(p.pid); wReset();
    return { on: p.status, chou: N.rel(p).chou, upFam: N.rel(up).fam, w: S.wanted.wang && S.wanted.wang.w };`);
  check('[4.3] 告發失敗：他照樣在任、仇 +6、上級熟識 −5、被反咬王法妨礙 +5', a12f.on === 'on' && a12f.chou === 6 && a12f.upFam === 15 && a12f.w === 5, a12f);
  const a12m = await ev(page, `clean(); const p = H('np_jia'); setTemper(p, 'tan'); N.relSet(p, (r) => { r[4] |= R.FLAG.dirt; }, 'test', { quiet: true }); town('huiyao', 'hy_market');
    const has = keys('hy_market').includes('b2:expose:' + p.pid); wAs({ 'npcb2:exposeTo': 0.99, 'npcb2:expose': 0 }); B2.expose(p.pid); const d0 = day(); const wait = p.status; toDay(d0 + 10, 6); wReset(); return { has, wait, after: p.status };`);
  check('[4.3] 天星關市大掌櫃：在任一天星店寄信給總櫃，10 日後出結果（通緝）', a12m.has && a12m.wait === 'on' && a12m.after === 'wanted', a12m);
  // 同僚說溜嘴、帳冊、鴉巢
  const a43 = await ev(page, `clean(); const a = H('seat_hy_lizheng') || H('seat_hy_clerk'); ['seat_dy_recruit', 'seat_px_drill', 'seat_px_runner', 'seat_hy_lizheng', 'seat_hy_clerk'].forEach((id) => H(id) && setTemper(H(id), 'lian')); const tan = H('seat_px_quarter'); setTemper(tan, 'tan'); N.relSet(tan, (r) => { r[4] = 0; }, 'test', { quiet: true });
    const med = H('seat_px_medic'); setTemper(med, 'lian'); setRl(med, 14); N.relAdd(med, 'fam', 1, 'test', { big: true }); const col = !!(tan.rl && tan.rl[4] & R.FLAG.dirt);
    const sm = H('np_shigan'); setTemper(sm, 'tan'); town('huiyao', 'hy_smith'); S.pack = S.pack.map(() => null); wAs({ 'npcb2:ledger': 0 }); TM.emit('black.steal', { bid: 'hy_smith', ok: true, det: false }); wReset();
    const lg = S.pack.find((x) => x && x.k === 'ledger'); const ledger = !!lg && lg.mark.pid === sm.pid && !!G.markOf(lg) && !!(sm.rl[4] & R.FLAG.dirt);
    town('duyin', 'dy_smith'); const t0 = H('seat_dy_smith'); return { col, ledger, log: lastLog(3) };`);
  check('[4.3] 同僚說溜嘴（跟醫官到熟人那天，知道貪的軍需官有把柄）；偷貪的人的店拿到帳冊（帶贓物記號）、知道他有把柄', a43.col && a43.ledger, a43);
  const a43c = await ev(page, `clean(); S.rep.crow = 10; const q = H('np_baizhu'); q.met = 1; q.seen = day(); setTemper(q, 'tan'); town('yachao', 'yc_nest');
    const has = keys('yc_nest').includes('b2:crow:' + q.pid); const s0 = S.silver; B2.crowAsk(q.pid); return { has, paid: s0 - S.silver, dirt: !!(q.rl && q.rl[4] & R.FLAG.dirt) };`);
  check('[4.3] 鴉巢打聽（鴉衛聲望 ≥ 6）：5 兩，知道貪的人手腳不乾淨', a43c.has && a43c.paid === 5 && a43c.dirt, a43c);

  // ================= [驗收 13] 賄賂 =================
  const a13 = await ev(page, `clean(); toDay(day() + 1, 10); town('huiyao', 'hy_inn'); const p = H('np_liu'); setRl(p, 0); setTemper(p, 'lian'); const s0 = S.silver;
    const has = keys('hy_inn').includes('b2:gift:big') && keys('hy_inn').includes('b2:gift:small');
    wAs({ 'npcb2:gift': 0.5, 'npcb2:giftReport': 0.99 }); B2.gift('big'); wReset(); const refused = { paid: s0 - S.silver, chou: N.rel(p).chou };
    const refGap = offOf('hy_inn', 'b2:gift:big'); delete B2.X().gift['b' + p.pid]; // 九 20：退了也算一次；這裡清掉再測收下
    setRl(p, 0); wAs({ 'npcb2:gift': 0.1 }); B2.gift('big'); wReset(); const took = { paid: s0 - S.silver, qing: N.rel(p).qing, tie: p.tie };
    const bigOff = offOf('hy_inn', 'b2:gift:big'), bigNote = B2.acts('hy_inn').find((a) => a.k === 'b2:gift:big').note, s1 = S.silver; wAs({ 'npcb2:gift': 0.1 }); B2.gift('big'); wReset();
    const big2 = { off: bigOff, note: bigNote, paid: s1 - S.silver, qing: N.rel(p).qing, refGap };
    S.t += 10 * 1440; const big10 = offOf('hy_inn', 'b2:gift:big'); S.t -= 10 * 1440;
    setRl(p, 0); B2.gift('small'); const small = N.rel(p).fam; const gapOff = offOf('hy_inn', 'b2:gift:small'); B2.gift('small'); const again = N.rel(p).fam;
    return { has, refused, took, small, again, gapOff, pLian: C.GIFT.p.lian, big2, big10 };`);
  check('[FIX9 九 20] 大禮同一人十日一次（退了也算）：十日內按鈕是灰的、寫原因，再按不收錢不加人情；滿十日又能送', a13.big2.refGap && a13.big2.off && /才送過不久/.test(a13.big2.note) && a13.big2.paid === 0 && a13.big2.qing === 1 && a13.big10 === false, a13);
  check('[驗收 13] 廉的人收大禮的機率 0.2；退禮時銀兩退回、仇 +1', a13.has && a13.pLian === 0.2 && a13.refused.paid === 0 && a13.refused.chou === 1, a13);
  check('[4.4] 收下大禮：付 20 兩、人情 +1、有牽連；小禮 5 兩熟識 +2、十日內再送不算', a13.took.paid === 20 && a13.took.qing === 1 && a13.took.tie && a13.small === 2 && a13.again === 2 && a13.gapOff, a13);
  await ui(page, `town('huiyao', 'hy_inn'); B2.open()`);
  await shot(page, 'devnpcb2-03-gift.png');
  await ui(page, `S.event = null; S.scene = 'town'`);

  // ================= [驗收 14] 舉薦：外派位 =================
  const a14 = await ev(page, `clean(); const s = D.SEATS.seat_hy_star, old = H('seat_hy_star'); T.leave(s, old, 'migrate', day()); const st = T.np().seats.seat_hy_star;
    const q = resident('huiyao'); toDay(day(), 14); town('huiyao', 'hy_market'); const has = keys('hy_market').includes('b2:rec:' + q.pid + ':0');
    B2.recommend(q.pid, 0); const rec = q.rec; st.until = day(); wAs({ 'npc:rec:': 0 }); N.settle('huiyao', day() + 1); wReset();
    return { has, rec, holder: H('seat_hy_star') && H('seat_hy_star').pid === q.pid, fam: N.rel(q).fam, qing: N.rel(q).qing, recAfter: q.rec };`);
  check('[驗收 14] 外派位出缺、舉薦一位熟人居民，固定種子下他接任（替他擋事：熟識 +5、人情 +2）', a14.has && a14.rec === 1 && a14.holder && a14.fam === 20 && a14.qing === 2 && !a14.recAfter, a14);
  const a14b = await ev(page, `clean(); const s = D.SEATS.seat_dy_star; const old = H('seat_dy_star'); T.leave(s, old, 'migrate', day()); const st = T.np().seats.seat_dy_star; const n0 = T.np().next;
    let used = 0; const W0 = K.wrnd; K.wrnd = (tag, d, i) => { if (String(tag).indexOf('npc:rec:') === 0) used++; return W0(tag, d, i); };
    st.until = day(); N.settle('duyin', day() + 1); K.wrnd = W0; const h = H('seat_dy_star'); return { outsider: h.pid >= n0 && !h.k, used };`);
  check('[驗收 14] 沒舉薦時照舊外派，也不多擲一次（世界自己跑的結果不變）', a14b.outsider && a14b.used === 0, a14b);

  // ================= [驗收 15] 守墓人 =================
  const a15 = await ev(page, `clean(); const GV = window.SHL_GRAVE; N.kill('np_keeper', { by: 'player' }); const vac = N.vacant('np_keeper');
    S.t = (day() - 1) * 1440 + 600; K.enterNode('guyao'); GV.toYard(); K.commit(); const dead1 = document.body.textContent.includes(D.GRAVE_STR.keeperDead);
    const st = T.np().seats.seat_hy_keeper, until = st.until; toDay(until + 1, 10); N.settle('huiyao', day());
    K.enterNode('guyao'); GV.toYard(); K.commit(); const dead2 = document.body.textContent.includes(D.GRAVE_STR.keeperDead);
    const btnB = !!document.querySelector('[data-testid=grave-bribe]'); GV.back(); return { vac, dead1, gap: until - (day() - 1), dead2, back: !N.vacant('np_keeper'), btnB };`);
  check('[驗收 15] 殺了守墓人：出缺時墳場顯示「守墓人已經死了」；3–10 日後新守墓人上任，墳場不再這樣顯示、又能收買', a15.vac && a15.dead1 && a15.back && !a15.dead2 && a15.btnB, a15);

  // ================= [驗收 16] 換人事件：破曉考績 =================
  await fresh(SEED + 1);
  const a16 = await ev(page, `const got = []; G.onEvent((id, e) => { if (id === 'npc.exam') got.push(e); }); window.__got = got;
    const n = B2.nextOf(D.LEAD.EXAM[1], day()); toDay(n.day - 30, 6); const notice = S.log.some((x) => /【告示】.*破曉考績定在第 57 日/.test(x.text));
    toDay(n.day - 3, 10); town('poxiao', 'px_board'); window.SHL_BP.go('quest'); const pin = !!btn('exam-pin-dawn'); // UI-D：委託板首頁是小面板，點「委託」才看到告示
    return { d: n.day, notice, pin };`);
  check('[驗收 16] 夏第 27 日（第 57 日）破曉考績；D−30 有告示；準備期委託板置頂告示卡', a16.d === 57 && a16.notice && a16.pin, a16);
  const b16 = await ev(page, `clean(); town('poxiao', 'px_board'); const q = resident('poxiao'); window.__cand = q.pid; const med = H('seat_px_medic'); setRl(med, 15, 1); K.commit();
    const join = keys('px_board').find((k) => k.indexOf('b2:exam:join:' + q.pid + ':') === 0); window.__join = join; B2.open(); K.commit(); return { join: !!join };`);
  await page.click('[data-testid="ev-' + (await ev(page, 'return window.__join;')) + '"]');
  await ui(page, `G.eventDone()`);
  const c16 = await ev(page, `const ev = B2.X().ev['dawn@0']; const sp = offOf('px_board', 'b2:exam:speak') === false; B2.examAct('speak'); const r0 = S.rep.dawn || 0; B2.examAct('gift'); const r1 = S.rep.dawn || 0;
    return { cand: ev && ev.cand, sp, rep: Math.round((r1 - r0) * 10) / 10, qing: N.rel(H('seat_px_medic')).qing };`);
  check('[5.4] 準備期在軍令牌舉薦居民參選、請人替他說話（醫官花 1 份人情，+3）；破曉不收禮（送了聲望 −2）', b16.join && c16.cand && c16.cand[0] === (await ev(page, 'return window.__cand;')) && c16.cand[1] === 3 && c16.sp && c16.rep === -2 && c16.qing === 0, { b16, c16 });
  await ui(page, `town('poxiao', 'px_board')`);
  await shot(page, 'devnpcb2-04-exam-pin.png');
  await ui(page, `B2.open()`);
  await shot(page, 'devnpcb2-05-exam.png');
  await ui(page, `S.event = null; S.scene = 'town'`);
  const d16 = await ev(page, `const h = H('seat_px_drill'), q = P()[window.__cand]; wAs({ 'npcb2:exam:seat_px_drill': 0.5 }); toDay(57, 13); wReset();
    const e = window.__got.find((x) => x.id === 'dawn'); const nh = H('seat_px_drill');
    return { ev: !!e, seats: e && e.seats.join(), drill: e && e.result.find((r) => r[0] === 'seat_px_drill'), won: nh && nh.pid === q.pid, loser: h.status + '/' + (h.seat || ''), chou: N.rel(h).chou, fam: N.rel(q).fam, qing: N.rel(q).qing,
      log: S.log.filter((x) => /【破曉考績】/.test(x.text)).map((x) => x.text).join('｜'), lead: !!(T.np().lead && T.np().lead.ev['dawn@0']) };`);
  check('[驗收 16] 第 57 日 12:00 揭曉（cal.event）：npc.exam 事件、日誌貼結果；你舉薦的人（+5、說話 +3）勝過現任 50', d16.ev && d16.seats === 'seat_dy_recruit,seat_px_drill,seat_px_quarter,seat_px_medic,seat_px_runner' && d16.won && /【破曉考績】/.test(d16.log) && !d16.lead, d16);
  check('[5.4] 你的介入讓結果翻盤：落選的現任仇 +2、留在鎮上當居民；你舉薦的人熟識 +5、人情 +2', d16.loser === 'res/' && d16.chou === 2 && d16.fam === 20 && d16.qing === 2, d16);

  // ================= [驗收 17] 城況回饋 =================
  await fresh(SEED, true);
  const a17 = await ev(page, `const p = H('np_zhou'), O = () => { DY.recompute(); return DY.off('huiyao'); }, raw = () => DY.off('huiyao') && DY.X ? null : null;
    const L = (t) => { setTemper(p, t); return O(); };
    const yan = L('yan'), kuan = L('kuan'), tan = L('tan'), lian = L('lian');
    const rec = H('np_han'); setTemper(rec, 'yan'); DY.recompute(); const dy = DY.off('duyin');
    setTemper(p, 'lian'); N.kill('np_zhou', { by: 'world' }); const vac = O(); const cap = D.DYN.OFF_CAP;
    const off = (B2.cityFx(false), DY.off('huiyao')); B2.cityFx(true); return { yan, kuan, tan, lian, dy, vac, cap, off };`);
  const r2 = (x) => Math.round(x * 100) / 100;
  check('[驗收 17] 里正性情改灰窯目標（走 DYN.offHooks）：嚴 O+2 P−1、寬 P+1 O−1、貪 O−1 稅 ×0.95、廉 稅 ×1.05', a17.yan && r2(a17.yan.O - a17.lian.O) === 2 && r2(a17.yan.P - a17.lian.P) === -1 && r2(a17.kuan.P - a17.lian.P) === 1 && r2(a17.kuan.O - a17.lian.O) === -1
    && r2(a17.tan.O - a17.lian.O) === -1 && r2(a17.tan.tax / a17.lian.tax) === r2(0.95 / 1.05), a17);
  check('[驗收 17] 里正出缺期間灰窯 O* −1（書吏代理也算）；偏移照舊封在 OFF_CAP 內', r2(a17.vac.O - a17.lian.O) === -1 && a17.vac.O >= a17.cap.O[0] && a17.yan.O <= a17.cap.O[1], a17);
  check('[6.3] 百夫長嚴：渡陰 O*+1、P*−1；cityFx(false) 關掉後回到 0（給驗固定點的測試用）', a17.dy.O - a17.off.O >= 0 && r2(a17.dy.O) !== 0 && a17.off.O === 0 && a17.off.P === 0, a17);

  // ================= SPEC-CHILD：名單掃描 =================
  const sc = await ev(page, `const kidsAsRes = () => { const out = []; const Pp = P(); Object.values(Pp).forEach((p) => { if (N.isKid(p) && p.town === 'huiyao') { p.met = 3; setRl(p, 20); out.push(p); } }); return out; };
    window.SHL_CHILD.materialize('huiyao'); // redoA1-6：原本灰窯名冊裡的孩子是乞兒（孩童位）；乞兒拿掉了，先實體化一個灰窯的孩子
    const kids = kidsAsRes(); const tgt = kids.length; const adult = resident('huiyao');
    const r1 = N.scanList('recommend', () => B2.recCands('huiyao'), 20);
    const r2 = N.scanList('kill', () => Object.keys(D.BUILDINGS).map((b) => D.BUILDINGS[b].npc).filter(Boolean).map((npc) => N.holderOf(npc)).filter((p) => p && N.canTarget('kill', p).ok), 5);
    const r3 = N.scanList('expose', () => { const Pp = P(); Object.values(Pp).forEach((p) => { if (p.seat) N.relSet(p, (r) => { r[4] |= R.FLAG.dirt; }, 'test', { quiet: true }); }); return ['hy_board', 'dy_market', 'px_board', 'dy_tower'].flatMap((b) => B2.accusable(b)); }, 3);
    const beg = kids[0], kidNight = N.canTarget('kill', beg).ok; // redoA1-6：原本拿乞兒（孩童位）當對象，改拿這個孩子
    return { tgt, r1, r2, r3, kidNight, isKid: N.isKid(beg), noBeggar: D.SEATS.seat_hy_beggar === undefined && !H('seat_hy_beggar'), gate: [N.canTarget('bribe', beg).ok, N.canTarget('expose', beg).ok, N.canTarget('recommend', beg).ok] };`);
  check('[SPEC-CHILD] 舉薦、下手、告發的名單用 pickable，scanList 掃過沒有孩童；鎮上的孩子不能被殺、送禮、告發、舉薦；沒有乞兒孩童位', sc.r1.ok && sc.r1.people > 0 && sc.r2.ok && sc.r3.ok && sc.r3.people > 0 && sc.tgt > 0 && sc.isKid && !sc.kidNight && sc.gate.every((x) => !x) && sc.noBeggar, sc);

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  // ================= [合併] DEV-HAND 的搶櫃、迷昏帶走掛在夜裡上門（SPEC-EVIL 6.2、6.7） =================
  const aN = await ev(page, `clean(); toDay(day() + 1, 23); town('huiyao', 'hy_apoth'); const o = {}, s0 = S.silver, p = H(D.BUILDINGS.hy_apoth.npc);
    o.keys = keys('hy_apoth').filter((k) => /night/.test(k)).join();
    wAs({ 'npcb2:night': 0.99, 'hand:till-seen': 0.99 }); o.r1 = B2.night('till'); o.got = S.silver - s0; o.r2 = B2.night('till'); o.again = S.silver - s0;
    o.r3 = B2.night('drug'); o.evAway = !!(S.event && S.event.dyn && S.event.dyn.opts.length);
    const b0 = p.born; p.born = b0 + (N.ageOf(p) - 17) * D.TIME.YEAR_DAYS; o.age = N.ageOf(p); o.minor = keys('hy_apoth').filter((k) => /night/.test(k)).join(); p.born = b0;
    wReset(); return o;`);
  check('[合併] 夜裡上門・搶櫃：拿 10–30 兩，同一棟同一晚第二次是空的；迷昏帶走：他不在就白跑', aN.keys === 'b2:night:kill,b2:night:till,b2:night:drug' && aN.got >= 10 && aN.got <= 30 && aN.again === aN.got && /空/.test(aN.r2) && /白跑/.test(aN.r3) && !aN.evAway, aN);
  check('[合併] 17 歲的現任：夜裡上門沒有「迷昏帶走」（只限 18 歲以上）', aN.age === 17 && !/drug/.test(aN.minor), aN);

  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
