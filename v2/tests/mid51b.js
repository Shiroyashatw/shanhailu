// V2-E2 從軍的小補（第 51 批）：node v2/tests/mid51b.js（BASE=別的 index.html 量改之前的，只印數字）；SHOTS=資料夾 另出圖
// 五軍的伙食錢、滿勤銀、一期總收入、升階條件；一天最多領兩件；傷兵送得遠的加錢
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + (process.env.BASE || path.resolve(__dirname, '../index.html')), SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), errs = []; let fails = 0;
  const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) fails++; };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.setDefaultTimeout(300000);
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; window.STIR_OFF = true; window.EVT_OFF = true; window.CHAT_OFF = 1; });
  p.on('pageerror', e => errs.push(e.message)); await p.goto(URL, { timeout: 300000 }); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof childIs === 'function');
  const ev = (f, a) => p.evaluate(f, a), shot = async (n) => { if (SHOTS) { await p.waitForTimeout(400); await p.screenshot({ path: `${SHOTS}/${n}.png` }); } };
  await ev(() => { save = () => {}; window.YT_FORCE = {}; window.YG_FORCE = undefined;
    const AR = ['dawn', 'wl', 'xw', 'ql', 'zq'], out = (f) => !!YT_A[f];
    window.T = { AR, ops: (f) => (f === 'dawn' ? Object.keys(MIL_OPS) : f === 'wl' ? Object.keys(BH_OPS) : Object.keys(YT_OPS).filter(o => YT_OPS[o].a === f)),
      fresh() { closePanel(); headClose(); newGame(); closePanel(); P.karma = 0; S.t = 5 * 1440 + 660; SHL_TIME._force({ wx: 'clear' }); },
      // 入伍前一步：報名、聲望夠、做過一件
      ready(f, rep = 12) { const A = YT_A[f]; if (f === 'dawn') { gotoMap('guandao', 74, 27); milJoin(); S.mil.orders = 1; } else if (f === 'wl') { gotoMap('guandao', 20, 39); bhJoin(); S.mil.worders = 1; } else { gotoMap(A.map, ...A.slot); A.grant(); ytJoin(f); ytX().yn[f] = 1; } facRep(ytFac(f), rep); },
      enlist(f) { if (f === 'dawn') milEnlist(); else if (f === 'wl') bhEnlist(); else ytEnlist(f); },
      // 交一件軍令，回傳多拿幾兩（不含急令的賞）
      done(op, f) { const X = S.mil, g = P.gold; if (f === 'dawn') { X.ord = { op }; ordDone(op); } else if (f === 'wl') { X.wo = { op }; bhDone(op, 2); } else { ytX().yo = { op, a: f, u: 0 }; ytEnd('ok', ''); } return P.gold - g; },
      // 站上隊列的空位點卯（真的走點卯那段程式）
      roll(f) { const g = P.gold, c = f === 'dawn' ? CAMP_SLOT : f === 'wl' ? BH_SLOT : YT_A[f].slot, m = out(f) ? YT_A[f].map : 'guandao'; if (mapId() !== m) gotoMap(m, ...c); P.hp = maxHp(); P.sat = 90; P.x = c[0]; P.y = c[1]; if (f === 'dawn') milStepped(); else if (f === 'wl') bhStepped(); else ytStepped(); return P.gold - g; },
      term(f, ops) { T.fresh(); T.ready(f); T.enlist(f); const X = S.mil, g0 = P.gold, s0 = X.since; let n = 0, full = 0, meal = 0, miss = 0;
        for (let d = s0 + 1; d <= s0 + MIL.TERM; d++) { S.t = (d - 1) * 1440 + 420; X.md = d; milNewDay(d); X.post = null; S.arrest = null; closePanel(); headClose(); if (isDuty(d)) { full += T.roll(f); if (!X.roll[d]) miss++; meal += T.done(ops[n % ops.length], f); n++; } }
        P.gold += X.owed; X.owed = 0; const due = X.due; if (due) milDischarge(); return { all: P.gold - g0, meal, full, n, miss, due }; } }; });
  let r = await ev(() => { const o = {}; for (const f of T.AR) { const L = T.ops(f); o[f] = { mix: T.term(f, L), each: Object.fromEntries(L.map(op => [op, T.term(f, [op]).all])) }; } return o; });
  for (const f in r) console.log('一期', f, JSON.stringify(r[f]));
  if (process.env.BASE) { await b.close(); return; }

  // 1. 每支軍一期 180–260 兩，挑哪一種都一樣落在裡面；每件都有登記多少錢
  for (const f in r) ok(r[f].mix.due && r[f].mix.n === 9 && !r[f].mix.miss && r[f].mix.full === 20 && [r[f].mix.all, ...Object.values(r[f].each)].every(v => v >= 180 && v <= 260), `${f}：兵卒一期 180–260 兩，點卯連 5 次 +20`, r[f]);
  r = await ev(() => { const o = {}; for (const f of T.AR) o[f] = T.ops(f).filter(op => ![8, 10, 15].includes(WJM_PAY[op])); return o; }); ok(Object.values(r).every(L => !L.length), '五軍的軍令都有伙食錢 8／10／15', r);
  // 沒辦成、敷衍、收錢放人、帶隊突查不給；跨軍再入伍從頭數、缺卯從頭數、一期最多兩回
  r = await ev(() => { const o = {}; T.fresh(); T.ready('wl'); const X = S.mil; let g = P.gold; X.wo = { op: 'catch' }; bhDone('catch', 0); X.wo = { op: 'smuggle', lead: 1 }; bhDone('smuggle', 2); o.wl = P.gold - g;
    T.fresh(); T.ready('zq'); g = P.gold; YT_FORCE.lazy = 0; for (const k of ['fail', 'lazy']) { ytX().yo = { op: 'road', a: 'zq', u: 0 }; ytEnd(k, ''); } o.yt = P.gold - g; o.none = S.mil.wjM === undefined;
    for (const f of ['wl', 'ql']) { T.fresh(); T.ready(f); S.mil.wjR = 4; T.enlist(f); g = P.gold; wjmRoll(); o['new_' + f] = P.gold - g; for (let i = 0; i < 3; i++) wjmRoll(); missDuty('昨天當值沒到校場點卯'); for (let i = 0; i < 4; i++) wjmRoll(); o['brk_' + f] = P.gold - g; for (let i = 0; i < 20; i++) wjmRoll(); o['cap_' + f] = P.gold - g; } return o; });
  ok(r.wl === 0 && r.yt === 0 && r.none && !r.new_wl && !r.new_ql && !r.brk_wl && !r.brk_ql && r.cap_wl === 40 && r.cap_ql === 40, '沒辦成的不給伙食錢；滿勤銀斷了重算、一期最多兩回', r);

  // 2. 一天最多兩件（五軍合計），第三件照算功；軍日換了又有；舊存檔讀得進來
  r = await ev(() => { const o = {}; for (const f of T.AR) { T.fresh(); T.ready(f); const L = T.ops(f), rep = repOf(ytFac(f)); o[f] = [0, 1, 2].map(i => T.done(L[i], f)); o[f].push(repOf(ytFac(f)) > rep, wjmMealText(L[0]), /已領滿/.test(S.log[S.log.length - 1].t)); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 300; o[f].push(T.done(L[0], f)); S.t += 90; o[f].push(T.done(L[0], f)); }
    T.fresh(); T.ready('dawn'); T.ready('wl'); o.sum = [T.done('tag', 'dawn'), T.done('tax', 'wl'), T.done('tag', 'dawn')];
    const s = JSON.parse(serialize()); delete s.mil.wjM; o.old = loadState(JSON.stringify(s)) && wjmMeals() === 0 && T.done('tag', 'dawn') === 8; return o; });
  ok(['dawn', 'wl', 'xw', 'ql', 'zq'].every(f => r[f][0] > 0 && r[f][1] > 0 && r[f][2] === 0 && r[f][3] && r[f][4] === '今日伙食錢已領滿' && r[f][4].length <= 12 && r[f][5] && r[f][6] === 0 && r[f][7] > 0) && r.sum.join() === '8,10,0' && r.old, '伙食錢一天最多兩件：第三件只記功、早上六點換日；舊存檔照讀', r);

  // 軍令牌、名冊：寫得出多少錢；領滿了換一句
  const pan = (f) => ev((f) => { closePanel(); if (f === 'dawn') milBoard(); else if (f === 'wl') bhPanel({ def: 'np_ding', k: 'npc' }); else ytPanel(f); const g = [...panelEl.querySelectorAll('.wjm-gate span')].map(x => x.textContent); return { t: panelEl.textContent, take: [...panelEl.querySelectorAll('[data-act="take"]')].map(x => x.textContent), g }; }, f);
  for (const f of ['dawn', 'wl', 'xw', 'ql', 'zq']) {
    await ev((f) => { T.fresh(); T.ready(f, 30); T.enlist(f); }, f); const a = await pan(f); if (f === 'wl') await shot('e2_1_baihu'); if (f === 'xw') await shot('e2_2_xuanwu');
    await ev((f) => { T.done(T.ops(f)[0], f); T.done(T.ops(f)[1], f); }, f); const c = await pan(f); if (f === 'dawn') await shot('e2_3_full');
    ok(/伙食錢 (8|10|15) 兩/.test(a.t) && !/已領滿/.test(a.t) && /今日伙食錢已領滿/.test(c.t) && !/伙食錢 \d/.test(c.t), `${f}：牌上寫伙食錢，領滿了寫明`, { a: a.take, c: c.take });
  }

  // 升階條件：每一階全列，跟能不能升的判定對得起來
  r = await ev(() => { const o = {}, why = (f, r) => (f === 'dawn' ? gateWhy(r) : f === 'wl' ? bhWhy(r) : ytWhy(f, r)), RK = (f, r) => { const X = ytX(); if (f === 'dawn') X.rank = r; else if (f === 'wl') X.wr = r; else X.yr[f] = r; };
    for (const f of T.AR) { T.fresh(); const X = ytX(); if (YT_A[f]) YT_A[f].grant(); RK(f, 0); o[f] = [];
      for (const k of [1, 2, 3, 4]) { if (k === 2) { facRep(ytFac(f), 12); X.orders = X.worders = 1; X.yn[f] = 1; T.enlist(f); facRep(ytFac(f), -12); X.orders = X.worders = 0; } RK(f, k - 1); const a = wjmGates(k, f), w0 = !!why(f, k); facRep(ytFac(f), 70); Object.assign(X, { orders: 1, worders: 1, top: 1, tide3: 1, wtop: 1, wseason: 1, terms: 3 }); X.yn[f] = 1; X.ym[f] = 16; X.s3[f] = 5; const b1 = wjmGates(k, f), w1 = why(f, k);
        const hit = b1.every(x => x[0]); X.terms = 0; X.ym[f] = 0; X.wtop = X.wseason = X.top = X.tide3 = 0; X.s3[f] = 0; X.orders = X.worders = 0; X.yn[f] = 0; o[f].push([a.length, a.some(x => !x[0]), w0, hit, w1]); facRep(ytFac(f), -70); } } return o; });
  ok(Object.values(r).every(L => L.every(x => x[0] >= 2 && x[1] && x[2] && x[3] && !x[4])), '五軍四階的條件全列；全打勾就真的能升', r);
  await ev(() => { T.fresh(); T.ready('wl', 30); T.enlist('wl'); }); r = await pan('wl'); ok(r.g.length === 2 && /^✓ 白虎軍聲望 25/.test(r.g[0]) && /^✗ 守稅卡/.test(r.g[1]), '白虎軍升伍長的條件', r.g);
  await ev(() => { T.fresh(); T.ready('zq', 30); T.enlist('zq'); }); r = await pan('zq'); ok(r.g.length === 3 && /^✓ 朱雀軍聲望 25/.test(r.g[0]) && /^✗ 軍功 6/.test(r.g[1]) && /^✗ 服滿 1 期/.test(r.g[2]), '朱雀軍升伍長的條件', r.g);

  // 3. 傷兵遠送：超過 10 小時每滿 10 小時多 8 兩；牌上（列、報酬）、接下後、交差拿到的是同一個數
  r = await ev(() => { const L = []; for (const id in FQ_T) { const Q = FQ_T[id]; if (Q.kind !== 'lead' || !Q.gen) continue; const n = Q.gen({ pick: (a) => a[0], r: () => 0 }).alts ? 6 : 2;
    for (const B of Object.values(FQ_B).filter(b => b.f === Q.f && MAPS[b.m])) for (let i = 0; i < n; i++) { T.fresh(); P.gold = 0; facRep(Q.f, 1); const f = Q.f, o = { k: id + ':x' + i, id, t: Q.gen({ pick: (a) => a[i % a.length], r: () => 0 }) }; fqS().of[f] = [o]; fqS().took[f] = [];
      const t = wjmFarT(f, o, B), D = wjmDest(f, o.k, B, t), h = wjmHours([t.at.m, t.at.x, t.at.y], (a => [a.m, a.x, a.y])(fqBoardAt(D))), want = Q.pay + (h > 10 ? Math.floor(h / 10) * 8 : 0);
      closePanel(); fqPanel(B.id); const row = panelEl.querySelector('.it .p').textContent, det = panelEl.querySelector('.stats').textContent.includes(`報酬${want} 兩`); closePanel(); fqTake(f, o.k, B.id); const q = fqMine(f), txt = fqPayText(Q, q.t), days = q.due - q.taken + 1; q.ok = 1; const g = P.gold; fqClaim(q, B.id);
      L.push({ id, bd: B.id, at: t.at.n, to: D.id, h: Math.round(h * 10) / 10, want, row, det, txt, days, got: P.gold - g }); } } return L; });
  const seen = {}; for (const x of r) { const k = [x.id, x.at, x.to].join(); if (!seen[k]) { seen[k] = 1; console.log('傷兵', x.id, x.at, '→', x.to, x.h, '小時', x.want, '兩'); } }
  ok(r.every(x => x.days * 12 >= x.h), '傷兵：期限趕得到（一天走 12 小時）', r.filter(x => x.days * 12 < x.h).map(x => [x.to, x.h, x.days]));
  ok(r.length > 6 && r.every(x => x.row === `${x.want} 兩` && x.det && x.txt.startsWith(`${x.want} 兩`) && x.got === x.want) && r.some(x => x.h > 10) && r.some(x => x.h < 10 && x.want < 25), '傷兵：牌上的報酬就是總數，交差照給', r.filter(x => x.got !== x.want || x.row !== `${x.want} 兩` || !x.det));
  const far = r.slice().sort((a, c) => c.h - a.h)[0]; await ev((F) => { T.fresh(); const Q = FQ_T[F.id]; let o; for (let i = 0; i < 6; i++) { o = { k: F.id + ':x' + i, id: F.id, t: Q.gen({ pick: (a) => a[i % a.length], r: () => 0 }) }; if (wjmFarT(Q.f, o, FQ_B[F.bd]).pay === F.want) break; } fqS().of[Q.f] = [o]; fqS().took[Q.f] = []; fqPanel(F.bd); }, far); await shot('e2_4_hurt');

  ok(!errs.length, '頁面沒有錯誤', errs.slice(0, 5)); console.log(fails ? `FAIL ${fails} 條` : '全過'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
