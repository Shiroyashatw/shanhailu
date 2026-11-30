/* 《山海錄》DEV-ARENA-c 押注（鬥坑押注、大場挑戰、大會的鬼市暗盤）— 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devpitc.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devarena-bet/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-ARENA.md 6.7–6.8、6.2（大場挑戰、坑王固定打大場：製作人 2026-11-30 定案九 13）、第 7 節鬼市暗盤、第 11 節驗收第 16–19 條。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devarena-bet');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function shot(page, name) {
  await page.waitForTimeout(120);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, PIT = window.SHL_PIT, N = window.SHL_NPC, F = window.SHL_FAME, DY = window.SHL_DYN, EVT = window.SHL_EVT, FE = window.SHL_FEST, T = D.FEST_TIERS; let S = G.state;'
  + 'const x = () => PIT.X(); const B = D.PITS.dy.bet;'
  + 'const logs = (n) => S.log.slice(-(n || 1)).map((l) => l.text);'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; K.enterNode(loc); };'
  + 'const T0 = (d, m) => (d - 1) * 1440 + m;'
  + 'const setDay = (d, m) => { S.t = T0(d, m); };'
  + 'const heal = () => { S.hp = G.maxHp(); S.food = 90; S.fat = 0; S.cold = 0; S.dead = false; };'
  + 'const enterPit = () => { at("houxiang"); return PIT.open(); };'
  + 'const winFight = () => { S.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); G.lootDone(); };'
  + 'const hw = (id) => { const h = x().hist.find((q) => q[1] === id); return h ? [h[2], h[3], h[4]] : null; };'
  + 'G._debug.calmWx(true); G._debug.forceWeather("clear");';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
  const URL = base + 'index.html?seed=' + SEED + '&fx=0&walk=0';
  await page.goto(URL + '&fresh=1&origin=drifter');
  await page.waitForSelector('[data-testid=town]');

  // ================= 接口 =================
  const a0 = await ev(page, `return { t: JSON.stringify(PIT.tonight()), pit: S.pit === undefined, fns: ['bet', 'betSelf', 'odds', 'card', 'tonight'].every((k) => typeof PIT[k] === 'function') };`);
  check('[接口] SHL_PIT.tonight()：鬥坑還沒開始跑時回空陣列；bet／betSelf／odds／card 都在', a0.t === '[]' && a0.pit && a0.fns, a0);

  // ================= 第 6 晚 21:00：下一場是夜場 =================
  const a1 = await ev(page, `S.silver = 200; setDay(6, 21 * 60); enterPit(); const c = PIT.card(), o = c.bouts[0];
    const oa = PIT.odds(o.id, o.a), ob = PIT.odds(o.id, o.b), ta = F.tierOfV(F.npcFame(o.a)[0]);
    const want = (p, sg) => { const q = Math.min(0.97, p * (1 + Math.min(0.08, Math.max(0, sg)))); return Math.floor(10 * 0.88 / q * 2) / 2; };
    return { n: c.bouts.length, id: o.id, cap: c.cap, pa: o.pa, beast: typeof o.b === 'string', a: oa.back10, b: ob.back10, wa: want(0.92, 0.04 * ta), wb: want(0.08, 0), ta, tonight: PIT.tonight().includes(o.a) };`);
  check('[6.7] 夜場一場（鬥士對野獸）、每注上限 20 兩；真勝率照定案九 4 的 0.08', a1.n === 1 && a1.id === 'n6' && a1.cap === 20 && a1.beast && Math.abs(a1.pa - 0.92) < 1e-9, a1);
  check('[17] 「押 10 兩、贏了拿回 X 兩」照公式（q＝min(0.97, p×(1＋σ))、一賠 0.88÷q、往下取到 0.5）', a1.a === a1.wa && a1.b === a1.wb && a1.a < 10, a1);
  check('[接口] tonight() 含今晚還沒打的夜場鬥士', a1.tonight, a1);
  await ev(page, `K.emit(); return 1;`);
  const a2 = await ev(page, `const c = PIT.card(), o = c.bouts[0]; const el = document.querySelector('[data-testid=pit-bet-' + o.id + '-a]'), el2 = document.querySelector('[data-testid=pit-bet-' + o.id + '-b]');
    return { a: el && el.textContent, b: el2 && el2.textContent, back: PIT.back(10, PIT.odds(o.id, o.a).ret), backB: PIT.back(10, PIT.odds(o.id, o.b).ret), note: (document.querySelector('[data-testid=pit-bet-note]') || {}).textContent };`);
  check('[17] 畫面上兩邊的押注鈕都寫「押 10 兩、贏了拿回 X 兩」，跟 odds() 一致', a2.a && a2.a.includes('押 10 兩、贏了拿回 ' + a2.back + ' 兩') && a2.b.includes('押 10 兩、贏了拿回 ' + a2.backB + ' 兩') && /0／3 注/.test(a2.note), a2);
  await shot(page, 'devarena-bet-01-panel.png');

  // ================= 16：同種子、同一天，押不押、押哪邊、重開網頁 20 次，勝負都一樣 =================
  const snap = await ev(page, `K.commit(); const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return JSON.stringify(o);`);
  const card0 = await ev(page, `const o = PIT.card().bouts[0]; return { id: o.id, a: o.a, b: o.b, w: o.w };`);
  const wins = [], money = [];
  for (let i = 0; i < 20; i++) {
    await page.evaluate((s) => { localStorage.clear(); const o = JSON.parse(s); Object.keys(o).forEach((k) => localStorage.setItem(k, o[k])); }, snap);
    await page.goto(URL);
    await page.waitForFunction(() => window.SHL && window.SHL.state && window.SHL_PIT);
    const r = await ev(page, `const v = ${i} % 4, o = PIT.card().bouts[0], s0 = S.silver, ret = { a: PIT.odds(o.id, o.a).ret, b: PIT.odds(o.id, o.b).ret };
      const put = v === 1 ? [[o.a, 20]] : v === 2 ? [[o.b, 5]] : v === 3 ? [[o.a, 1], [o.b, 1]] : [];
      const ok = put.every(([sd, n]) => PIT.bet(o.id, sd, n)); const s1 = S.silver;
      setDay(6, 22 * 60 + 30); K.commit(); const h = hw(o.id);
      const want = put.reduce((t, [sd, n]) => t - n + (h && h[2] === sd ? PIT.back(n, sd === o.a ? ret.a : ret.b) : 0), 0);
      return { ok, w: h && h[2], paid: Math.round((S.silver - s0) * 10) / 10, want: Math.round(want * 10) / 10, left: x().bets.length, saved: s1 === s0 - put.reduce((t, q) => t + q[1], 0) };`);
    wins.push(r.w); money.push(r.ok && r.paid === r.want && r.left === 0 && r.saved);
  }
  check('[16] 重開網頁 20 次、不押／押甲／押乙／兩邊都押：勝負都一樣，而且跟下注當下存的結果（w）一樣', new Set(wins).size === 1 && wins[0] === card0.w, { wins: [...new Set(wins)], card0 });
  check('[6.7] 打完當下結算：贏了拿回「往下取到 0.5」的那個數、輸了押金沒了；押注清掉', money.every(Boolean), money);

  // ================= 上限與每晚 3 注 =================
  await page.evaluate((s) => { localStorage.clear(); const o = JSON.parse(s); Object.keys(o).forEach((k) => localStorage.setItem(k, o[k])); }, snap);
  await page.goto(URL);
  await page.waitForFunction(() => window.SHL && window.SHL.state && window.SHL_PIT);
  const b0 = await ev(page, `const o = PIT.card().bouts[0], r = {};
    r.over = PIT.bet(o.id, o.a, 21); r.zero = PIT.bet(o.id, o.a, 0); r.other = PIT.bet('b6-0', o.a, 5); r.wrongSide = PIT.bet(o.id, 12345, 5);
    r.b1 = PIT.bet(o.id, o.a, 1); r.b2 = PIT.bet(o.id, o.b, 1); r.b3 = PIT.bet(o.id, o.a, 1); r.b4 = PIT.bet(o.id, o.a, 1); r.n = PIT.betCount();
    K.emit(); r.full = !document.querySelector('[data-testid^=pit-bet-n6]');
    S.silver = 0; r.poor = PIT.bet(o.id, o.a, 1);
    // 押了之後鬥士先死：到時對手換了，退錢（不會變成贏）
    return r;`);
  check('[6.7] 夜場每注 21 兩、0 兩、別的場、不在場上的人都押不了', !b0.over && !b0.zero && !b0.other && !b0.wrongSide, b0);
  check('[6.7] 每晚最多 3 注：第 4 注按不了、押注鈕收起來', b0.b1 && b0.b2 && b0.b3 && !b0.b4 && b0.n === 3 && b0.full, b0);
  const b1 = await ev(page, `S.silver = 100; x().betN = [0, 0]; delete x().bets; const o = PIT.card().bouts[0]; const r = { old: PIT.bet(o.id, o.a, 10) };
    const s0 = S.silver; N.kill(o.a, { cause: 'pit' }); setDay(6, 22 * 60 + 30); K.commit();
    r.back = S.silver - s0; r.log = logs(6).find((t) => /沒打成/.test(t)) || ''; r.left = x().bets.length; return r;`);
  check('[舊檔] 沒有 bets 欄的存檔照樣能押（載入時補）', b1.old, b1);
  check('[6.8] 押了之後那位鬥士先死、那場沒打成：押金退回', b1.back === 10 && /退回/.test(b1.log) && b1.left === 0, b1);

  // ================= 押注結果＝實際：連跑 60 晚（夜場、大場、鬥王夜），預先排的場次與勝負跟實際打的一樣 =================
  const c0 = await ev(page, `let n = 0, bad = [], big = 0, fin = 0;
    for (let d = 7; d <= 125; d++) {
      setDay(d, 20 * 60 + 30); PIT.process();
      for (let k = 0; k < 2; k++) {
        const c = PIT.card(); if (!c) break;
        S.t = c.T + 30; PIT.process();
        c.bouts.forEach((o) => { n++; if (/^b/.test(o.id)) big++; if (/^f/.test(o.id)) fin++; const h = hw(o.id); if (!h || h[0] !== o.a || h[1] !== o.b || h[2] !== o.w) bad.push([d, o.id, o, h]); });
      }
    }
    return { n, big, fin, bad: bad.slice(0, 3), nb: bad.length };`);
  check('[16] 119 晚：每一場預先排的對手與勝負（下注當下存的）都跟實際打的一樣；大場、鬥王夜的四強都開盤', c0.nb === 0 && c0.n > 150 && c0.big >= 30 && c0.fin === 2, c0);

  // ================= 18：押自己 =================
  const d0 = await ev(page, `heal(); S.silver = 300; setDay(126, 21 * 60); enterPit(); const X = x(); if (X.oath === null) PIT.sign(); X.fought = null; X.bets = []; X.betN = [0, 0];
    X.rank = X.rank.filter((q) => q !== 0).concat([0]); X.me.w = 0; X.me.streak = 0;
    const L = PIT.offer(), o = L[2], fee = PIT.fee(o.s, true), od = PIT.selfOdds(o);
    K.emit(); return { kinds: L.map((q) => q.kind).join(), fee, ret: od.ret, back: PIT.back(fee, od.ret) };`);
  await page.click('[data-testid=pit-offer-2]');
  const d1 = await ev(page, `return { self: [...document.querySelectorAll('[data-testid^=pit-self-]')].map((e) => e.dataset.testid), other: document.querySelectorAll('[data-testid^=pit-bet-]').length, odds: document.querySelector('[data-testid=pit-odds]').textContent };`);
  check('[18] 你下場的那一場：確認畫面只有「押自己」（不押／一半／滿＝出場費），沒有押對手或別場的鈕', d1.self.length === 3 && d1.self.includes('pit-self-' + d0.fee) && d1.other === 0, { d0, d1 });
  await shot(page, 'devarena-bet-02-self.png');
  await ev(page, `K.emit(); return 1;`);
  const d2 = await ev(page, `const r = {}; r.over = PIT.betSelf(2, ${d0.fee} + 1); r.n = PIT.betCount(); const s0 = S.silver;
    r.ok = PIT.betSelf(2, ${d0.fee}); r.combat = !!S.combat; r.paid = s0 - S.silver; r.bets = x().bets.map((b) => [b.bout, b.side, b.amt]);
    r.saved = JSON.parse(localStorage.getItem(G.SAVE_KEY)) !== null;
    const s1 = S.silver; winFight(); r.got = S.silver - s1; r.left = x().bets.length; r.log = logs(6).join('｜');
    return r;`);
  check('[18] 押自己最多＝出場費：多 1 兩押不了；押了就開打（扣錢、記成「self」、同一次存檔）', !d2.over && d2.n === 0 && d2.ok && d2.combat && d2.paid === d0.fee && d2.bets.length === 1 && d2.bets[0][0] === 'self' && d2.bets[0][1] === 0, d2);
  check('[18] 贏了：出場費＋押自己拿回 0.88÷q 往下取到 0.5', d2.got === d0.fee + d0.back && d2.left === 0 && /你拿回/.test(d2.log), { d2, d0 });
  const d3 = await ev(page, `const X = x(); X.fought = null; X.betN = [PIT.night(), 3]; heal(); const r = { full: PIT.betSelf(0, 1), combat: !!S.combat }; X.fought = PIT.night(); return r;`);
  check('[18] 今晚押滿 3 注：押自己也按不了（也不會開打）', !d3.full && !d3.combat, d3);

  // ================= 九 13：大場「有排名的玩家挑戰人對人那一場」 =================
  const e0 = await ev(page, `heal(); S.silver = 300; const X = x(); setDay(130, 22 * 60 + 10); enterPit(); X.fought = null; X.bets = []; X.betN = [0, 0]; X.king = null; X.me.title = null;
    const d = PIT.night(), L = PIT.offer(), bo = L.find((q) => q.kind === 'big'), r = { d, kinds: L.map((q) => q.kind).join() };
    if (!bo) return r;
    const ia = X.rank.indexOf(bo.pair[0]), ib = X.rank.indexOf(bo.pair[1]);
    r.opp = bo.pid === (ia < ib ? bo.pair[0] : bo.pair[1]); r.other = bo.other;
    r.cardNoMan = !PIT.card().bouts.some((o) => o.id === 'b' + d + '-0');
    // 沒簽生死狀的人看得到那一場的盤，押下去之後才簽、才挑戰：那一場換人，押金退回
    const oath = X.oath; X.oath = null; const c = PIT.card(), man = c.bouts.find((o) => o.id === 'b' + d + '-0'); r.unsignedSees = !!man;
    r.pre = man ? PIT.bet(man.id, bo.other, 20) : false; X.oath = oath;
    const s0 = S.silver; r.i = L.indexOf(bo); r.go = PIT.fight(r.i); r.ext = S.combat && S.combat.ctx.kind; r.bigMe = JSON.stringify(X.bigMe); winFight();
    r.h = hw('b' + d + '-0'); r.void = logs(8).some((t) => /沒打成/.test(t)); r.back = S.silver - s0;
    r.again = PIT.fight(0);
    setDay(130, 23 * 60 + 30); PIT.process();
    r.big = X.hist.filter((q) => q[0] === d && /^b/.test(q[1])).map((q) => [q[1], q[2], q[3]]);
    r.otherAlive = ['on', 'acting', 'res'].includes(S.world.people[bo.other].status);
    r.otherIdle = !r.big.some((q) => q[1] === bo.other || q[2] === bo.other);
    return r;`);
  check('[九 13] 大場那晚（第 130 日）多一個「大場・人對人」：對上那一場兩位裡排名高的那位', /big/.test(e0.kinds) && e0.opp, e0);
  check('[九 13] 你還能替下的那一場不開盤給你；押了別人之後再替下：那一場沒打成、押金退回', e0.cardNoMan && e0.unsignedSees && e0.pre && e0.void, e0);
  check('[九 13] 打了就算今晚的那一場：再按下場不行；23:00 只打兩場獸場，被你替下的那位歇著、不排獸場', e0.go && e0.ext === 'big' && e0.h && e0.h[0] === 0 && e0.again === false && e0.big.length === 3 && e0.otherAlive && e0.otherIdle, e0);

  // ================= 九 13：坑王固定打大場 =================
  const f0 = await ev(page, `heal(); const X = x(); const r = {};
    setDay(140, 21 * 60); enterPit(); X.fought = null; X.king = 0; X.me.title = 'king';
    r.L = PIT.offer().map((q) => q.kind).join(); K.emit(); r.note = /不來就讓出坑王/.test(document.querySelector('[data-testid=overlay-pit]').textContent);
    PIT.fight(0); winFight(); setDay(140, 23 * 60 + 30); PIT.process(); r.keep = X.king; r.lost1 = logs(8).some((t) => /讓了出去/.test(t));
    setDay(150, 21 * 60); PIT.process(); X.fought = null; r.L2 = PIT.offer().map((q) => q.kind).join();
    PIT.fight(PIT.offer().length > 1 ? 0 : 99); if (S.combat) winFight();   // 打別場不算（坑王只能打大場那一場）
    setDay(150, 23 * 60 + 30); PIT.process(); r.lost = X.king; r.log = logs(10).some((t) => /讓了出去/.test(t));
    return r;`);
  check('[九 13] 坑王在大場那晚只有「大場・人對人」一個選項（畫面寫明不來就讓出坑王）；打了就保住坑王', f0.L === 'big' && f0.note && f0.keep === 0 && !f0.lost1, f0);
  check('[九 13] 坑王大場那晚沒打人對人那一場：讓出坑王', f0.L2 === 'big' && f0.lost !== 0 && f0.log, f0);

  // ================= 鬥王夜：你在前四時 NPC 的場不開盤；決賽不開盤 =================
  const g0 = await ev(page, `const X = x(); setDay(235, 22 * 60 + 10); PIT.process(); const r = {};
    X.rank = [0].concat(X.rank.filter((q) => q !== 0)); X.fin = null; r.inTop = PIT.card();
    X.rank = X.rank.filter((q) => q !== 0).concat([0]); const c = PIT.card(); r.ids = c && c.bouts.map((o) => o.id).join(); r.cap = c && c.cap; return r;`);
  check('[6.7] 鬥王夜：你在前四，NPC 的四強不開盤；不在前四，開兩場四強（每注上限 60）、決賽不開盤', g0.inTop === null && g0.ids === 'f235-0,f235-1' && g0.cap === 60, g0);

  // ================= 19：鬼市暗盤 =================
  const h0 = await ev(page, `G._debug.noSick(true); heal(); S.silver = 300;
    const reset = () => { const x = EVT.X(); x.big = []; x.cd = {}; x.hist = []; x.title = null; x.fest = null; };
    const day = (d) => { S.t = (d - 1) * 1440; G._debug.newDay(d); heal(); };
    const go = (duelIn) => { reset(); S.t = T0(400, 6 * 60); const e = EVT.start('fest_local', T.local.town, 400, { d: { tid: 'local', D: 410 } }); e.d.duelIn = duelIn; for (let d = 401; d <= 413; d++) day(d); return e; };
    const acts = () => DY.bldList('houxiang_0').filter((a) => /暗盤/.test(a.label));
    const r = {};
    let e = go(1); S.black.known.guishi = true; r.mine = acts().length; r.k = e.d.br && e.d.br.r;
    e = go(0); S.black.known.guishi = false; r.unknown = acts().length; S.black.known.guishi = true;
    const L = acts(); r.n = L.length; r.label = L[0] && L[0].label; r.note = L[0] && L[0].note;
    const s0 = S.silver; L[0].run(); L[3].run(); L[5].run(); r.full = acts().every((a) => a.off); r.paid = s0 - S.silver;
    const bk = e.d.bk.map((b) => Object.assign({}, b)); const s1 = S.silver;
    day(414); const BR = e.d.br;
    r.match = bk.every((b) => (BR.lost[b.a] === b.r ? b.b : b.a) === b.w);
    const want = bk.reduce((t, b) => t + (b.w === b.a ? PIT.back(b.amt, b.ret) : 0), 0);
    r.got = S.silver - s1; r.want = want; r.ended = !FE.liveOf('local'); r.log = S.log.slice(-30).map((l) => l.text).filter((t) => /鬼市暗盤/.test(t)).length;
    return r;`);
  check('[19] 暗盤：你報了名的那一屆一注都不收；不知道鬼市的人看不到', h0.mine === 0 && h0.unknown === 0, h0);
  check('[第 7 節] 暗盤開比武這一輪的 NPC 場（4 場 × 兩邊）；每注 20 兩、一屆 3 注', h0.n === 8 && /暗盤/.test(h0.label) && /押 20 兩、贏了拿回/.test(h0.note) && h0.paid === 60 && h0.full, h0);
  check('[16] 暗盤的勝負在下注當下就定（跟實際打的一樣）；一屆結束時結算、日誌每注一行', h0.match && Math.abs(h0.got - h0.want) < 1e-9 && h0.ended && h0.log === 3, h0);

  // ================= tonight() 給骰坊 =================
  const i0 = await ev(page, `setDay(250, 22 * 60 + 10); PIT.process(); x().fought = PIT.night(); /* 打過了＝大場那場也開盤 */ const t = PIT.tonight(), d = PIT.night(), want = new Set();
    x().hist.filter((q) => q[0] === d).forEach((q) => [q[2], q[3]].forEach((p) => typeof p === 'number' && p > 0 && want.add(p)));
    (PIT.card() ? PIT.card().bouts : []).forEach((o) => [o.a, o.b].forEach((p) => typeof p === 'number' && p > 0 && want.add(p)));
    return { t: t.slice().sort().join(), w: [...want].sort().join(), n: t.length, nums: t.every((p) => typeof p === 'number') };`);
  check('[接口] tonight()：大場那晚 22:10＝已打的夜場＋還沒打的大場三場的鬥士 pid（只有數字）', i0.t === i0.w && i0.n >= 3 && i0.nums, i0);

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fails) + '/' + results.length + ' PASS' + (fails ? '，' + fails + ' FAIL' : ''));
  process.exit(fails ? 1 : 0);
})();
