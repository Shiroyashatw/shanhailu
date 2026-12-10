// V2-YD 射柳與賽廚：公告（歲時、日期卡、委託榜、閒話）、當天佈場與隔天收場、報名與缺東西的說法、玩法（射線遠近與風／合題與評判偏好）、
// 對手成績依序出現、名次（第一與墊底）、頒獎、停辦、舊檔讀得進來。截圖存 SHOTS（預設 /tmp/claude-0/s/256272881378/scratchpad/yd/）。失敗結束碼 1。
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html'), SHOTS = process.env.SHOTS || '/tmp/claude-0/s/256272881378/scratchpad/yd';
(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.NO_TUT = 1; window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const ev = (f, a) => p.evaluate(f, a);
  const go = (m, x, y, t, steps) => ev(([m, x, y, t, steps]) => {
    closePanel(); headClose(); S.over = 0; S.arrest = null; P.wanted = 0; P.hp = maxHp(); P.fat = 0; P.sat = 90;
    S.t = t; if (mapId() !== m) gotoMap(m, x, y); P.x = x; P.y = y; P._path = null; S.t = t;
    for (let i = 0; i < steps; i++) { festSync(); endTurn(); P.fat = 0; P.sat = 90; }
    P.x = x; P.y = y; festSync(); closePanel(); headClose(); draw(performance.now()); refreshHUD();
  }, [m, x, y, t, steps || 0]);
  const shot = async (n) => { await p.waitForTimeout(300); await p.screenshot({ path: path.join(SHOTS, n + '.png') }); };
  const at = (s, d, h) => (s * 30 + d - 1) * 1440 + Math.round(h * 60);
  await ev(() => { window.WX_FORCE = { wind: 1, dir: 'W' }; });

  // ===== 0. 登記與公告 =====
  let r = await ev(() => ({ cal: fjCal().filter(e => /^m2_/.test(e.id)).map(e => e.n + e.at.join('/')), help: !!helpPages().find(g => g[0] === '賽事'), flx: Object.keys(FLX).filter(k => /^m2_/.test(k)).length }));
  ok(r.cal.join() === '射柳0/25,賽廚2/13', '歲時頁沒登記兩個賽事 ' + r.cal);
  ok(r.help, '說明頁沒有「賽事」'); ok(r.flx === 0, '賽事登記進了各地的節 ' + r.flx);
  await go('guandao', 74, 15, at(0, 22, 10), 1);
  r = await ev(() => { const o = { card: $('c-date').textContent, note: m2Note() };
    let g = 0; for (let i = 0; i < 60; i++) { const t = festTalk(); if (M2_STR.talk.sl.includes(t)) g++; } o.gossip = g;
    boardPanel(); o.board = PANEL ? panelEl.textContent.includes('射柳') : null; closePanel(); return o; });
  ok(/再 3 天是射柳/.test(r.card), '前三天日期卡沒寫射柳 ' + r.card);
  ok(r.note && r.note[0] === '射柳', '告示沒貼射柳'); ok(r.board !== false, '委託榜沒貼射柳告示');
  ok(r.gossip > 0, '閒話沒提射柳');

  // ===== 1. 射柳：佈場、報名（缺弓）、人 =====
  await go('guandao', 74, 15, at(0, 25, 7.5), 25); await shot('sl_pre');
  r = await ev(() => {
    for (let i = 0; i < 3 && M2_KS.length < M2.sl.deco.length; i++) { endTurn(); festSync(); }   // 有人剛好站在那格時，下一步才擺
    const o = { deco: M2_KS.length, want: M2.sl.deco.length, npc: S.ents.filter(e => /^m2_sl\d/.test(e.def)).length, card: $('c-date').textContent };
    o.hint = [O.M2_WILLOW, O.M2_LINE, O.M2_FLAG, O.M2_BOARD, O.M2_DRUM, O.M2_BUTT].every(ob => { const k = M2_KS.find(q => q[1] === ob); const h = k && objHint(k[0]); return !!(h && h.act); });
    o.watch = M2_SLWATCH.filter(id => { const e = S.ents.find(x => x.def === id); return e && e.y >= 16; }).length;
    P.inv = P.inv.filter(i => !['bow', 'm2_bow'].includes(i.id)); P.eq.main = null;
    const h = m2E('np_huo'); P.x = h.x + 1; P.y = h.y; UI.interact(h); o.btn = HEAD.rows()[0].map(b => b.act);
    HEAD.on.m2_slsign.call(HEAD); o.noBow = HEAD.line; headClose();
    addItem('bow', 1); P.eq.main = 'bow'; UI.interact(h); HEAD.on.m2_slsign.call(HEAD); o.rule = HEAD.line; headClose(); o.in = m2Cur('sl').in;
    return o;
  });
  ok(r.deco === r.want, `射柳擺設沒擺齊 ${r.deco}/${r.want}`); ok(r.npc === 4, '四個射手沒到 ' + r.npc); ok(/射柳/.test(r.card), '當天日期卡沒寫射柳');
  ok(r.hint, '射柳的物件沒有 objHint'); ok(r.watch >= 6, '看熱鬧的兵沒排到校場南邊 ' + r.watch);
  ok(r.btn.includes('m2_slsign') && new Set(r.btn).size === r.btn.length, '霍教頭沒有報名鈕或圖示重複 ' + r.btn);
  ok(/鐵鋪/.test(r.noBow) && /\d+ 兩/.test(r.noBow), '沒弓時沒說哪裡買、多少錢 ' + r.noBow);
  ok(r.in === 1 && /三輪/.test(r.rule) && /全中/.test(r.rule), '有弓報不上名或沒講規矩 ' + r.rule);

  // ===== 2. 射柳的玩法：射線遠近、風 =====
  r = await ev(() => {
    const P0 = (lv, dir) => { window.WX_FORCE = { wind: lv, dir }; return [0, 1, 2].map(l => m2SlMyP(l, 1)); };
    const calm = P0(0, 'E'), along = P0(2, 'W'), cross = P0(2, 'N');
    const hadTing = hasSk('gong_ting');
    window.WX_FORCE = { wind: 1, dir: 'W' };
    return { calm, along, cross, hadTing, foe: [m2SlHitP(0.9, 2, { level: 0 }, false), m2SlHitP(0.9, 2, { level: 3, dir: 'N' }, false), m2SlHitP(0.9, 2, { level: 3, dir: 'N' }, true)] };
  });
  ok(r.calm[0] > r.calm[1] && r.calm[1] > r.calm[2], '射線越遠沒有越難 ' + r.calm);
  ok(r.along[2] < r.calm[2] && r.cross[2] < r.along[2], '風（側風）沒讓遠線更難 ' + [r.calm[2], r.along[2], r.cross[2]]);
  ok(r.calm[0] - r.cross[0] < r.calm[2] - r.cross[2], '側風對遠線的影響沒比近線大');
  ok(r.foe[0] > r.foe[1] && Math.abs(r.foe[2] - r.foe[0]) < 1e-9, '聽風沒擋掉風 ' + r.foe);

  // ===== 3. 開射：對手依序上場、你撞木樁射 =====
  r = await ev(() => {
    const o = { seq: [] }, c = m2Cur('sl');
    for (let i = 0; i < 60 && !(m2SlUp(c) && m2SlUp(c).who === 'me'); i++) { festSync(); endTurn(); P.fat = 0; if (c.sh) o.seq.push(Object.keys(c.sh).map(k => k + c.sh[k].length).join(',')); }
    o.ord = c.ord; o.sh = JSON.stringify(c.sh); o.up = m2SlUp(c) && m2SlUp(c).who; o.t = SHL_TIME.minOfDay(S.t);
    return o;
  });
  ok(r.ord && r.ord.join() === '0,1,me,2,3', '上場順序不對 ' + r.ord);
  ok(r.up === 'me' && JSON.parse(r.sh)['0'].length === 3 && JSON.parse(r.sh)['1'].length === 3 && !JSON.parse(r.sh)['2'], '輪到你之前，前兩個射手沒各射三箭 ' + r.sh);
  { const s = r.seq.filter(Boolean), n = s.map(x => x.split(',').reduce((a, y) => a + +y.slice(1), 0)); ok(n.every((v, i) => !i || v >= n[i - 1]) && new Set(n).size >= 4, '對手的箭沒一箭一箭出現 ' + n.join(' ')); }
  await ev(() => { closePanel(); headClose(); draw(performance.now()); });
  r = await ev(() => { window.M2_FORCE = { hit: 1, full: 1 }; const L = ODEF[O.M2_LINE]; const k = M2_KS.find(q => q[1] === O.M2_LINE && (OVAR[q[0]] | 0) === 2)[0];
    P.x = k % MW; P.y = ((k / MW) | 0) + 1; interactObj(k % MW, (k / MW) | 0); const c = m2Cur('sl'); return { me: c.sh.me, x: P.x, y: P.y }; });
  ok(r.me && r.me.length === 1 && r.me[0][0] === 2 && r.me[0][1] === 2, '撞遠線的木樁沒射出一箭全中 ' + JSON.stringify(r.me));
  await ev(() => { closePanel(); headClose(); draw(performance.now()); }); await shot('sl_mid');
  // 打完：你每箭都遠線全中 → 第一
  r = await ev(() => {
    const c = m2Cur('sl');
    for (let k = 0; k < 400 && !c.done; k++) { const u = m2SlUp(c); if (u && u.who === 'me') { const h = m2E('np_huo'); P.x = h.x + 1; P.y = h.y; UI.interact(h); HEAD.on.m2_sl2.call(HEAD, h); headClose(); } else { festSync(); endTurn(); P.fat = 0; P.sat = 90; } }
    return { done: c.done, rank: c.rank, me: m2SlPts(c.sh.me), bow: countItem('m2_bow'), rep: repOf('dawn'), hist: m2S().hist.slice(-1)[0], prize: c.prize, log: S.log.slice(-6).map(l => l.t).join('｜') };
  });
  ok(r.done && r.rank[0] === 'me' && r.me === 54, '九箭遠線全中卻不是第一 ' + JSON.stringify(r));
  ok(r.bow === 1 && /柳葉弓/.test(r.prize), '頭名沒拿到柳葉弓 ' + r.prize);
  ok(r.hist && r.hist[1] === 'sl' && r.hist[2] === 1, '名次沒記下 ' + r.hist);
  ok(/唱名/.test(r.log), '沒唱名 ' + r.log);
  await ev(() => { closePanel(); headClose(); m2Board('sl'); }); await shot('sl_board');
  await ev(() => { closePanel(); const e = m2E('np_huo'); P.x = e.x + 1; P.y = e.y; if (e) say(e, '「頭名，你！柳葉弓拿去。」'); draw(performance.now()); }); await shot('sl_award');
  // 墊底：全部脫靶
  r = await ev(() => { const c = { y: 0, ord: ['0', '1', 'me', '2', '3'], sh: { 0: [[2, 2]], 1: [[1, 1]], 2: [[0, 1]], 3: [[0, 0], [1, 1]], me: Array(9).fill([2, 0]) } }; window.M2_FORCE = { hit: 0 }; return m2SlRank(c).map(x => x.w); });
  ok(r[r.length - 1] === 'me', '九箭脫靶卻不是最後 ' + r);
  r = await ev(() => { const c = { y: 0, ord: ['0', 'me'], sh: { 0: [[2, 2]], me: [[2, 2]] } }; window.M2_FORCE = { hit: 1 }; const L = m2SlRank(c); return { w: L.map(x => x.w), tb: c.tb }; });
  ok(r.tb && r.tb.length >= 2, '同分沒加射 ' + JSON.stringify(r));
  // 隔天收場
  await go('guandao', 74, 15, at(0, 26, 9), 2);
  r = await ev(() => ({ deco: M2.sl.deco.filter(([x, y, o]) => OB[K(x, y)] === o).length, npc: S.ents.filter(e => /^m2_sl/.test(e.def)).length }));
  ok(r.deco === 0 && r.npc === 0, '隔天沒收場 ' + JSON.stringify(r));

  // ===== 4. 賽廚：公告、佈場、報名（缺料）=====
  await ev(() => { delete window.M2_FORCE; });
  await go('wild', 83, 23, at(2, 11, 10), 1);
  r = await ev(() => ({ card: $('c-date').textContent, note: m2Note() }));
  ok(/再 2 天是賽廚/.test(r.card), '前兩天日期卡沒寫賽廚 ' + r.card); ok(r.note && r.note[0] === '賽廚', '告示沒貼賽廚');
  await ev(() => { window.M2_FORCE = { topic: 0, judge: 'niu' }; });
  await go('wild', 83, 23, at(2, 13, 7.5), 25); await shot('sc_pre');
  r = await ev(() => {
    for (let i = 0; i < 3 && M2_KS.length < M2.sc.deco.length; i++) { endTurn(); festSync(); }
    const o = { deco: M2_KS.length, want: M2.sc.deco.length, cooks: S.ents.filter(e => /^m2_sc\d/.test(e.def)).length, judges: S.ents.filter(e => /^m2_j_/.test(e.def)).map(e => e.def) };
    o.hint = [O.M2_STOVE, O.M2_TABLE, O.M2_BOARD].every(ob => { const k = M2_KS.find(q => q[1] === ob); const h = k && objHint(k[0]); return !!(h && h.act); });
    const keep = P.inv; P.inv = []; const h = m2E('m2_sch'); P.x = h.x + 1; P.y = h.y; UI.interact(h); HEAD.on.m2_scsign.call(HEAD); o.noMat = HEAD.line; headClose(); P.inv = keep;
    P.inv = P.inv.filter(i => !CK.peng.mats[i.id]); addItem('river_fish', 2); addItem('ginger', 2); addItem('chili', 1); addItem('meat', 2);
    UI.interact(h); HEAD.on.m2_scsign.call(HEAD); o.rule = HEAD.line; headClose(); o.in = m2Cur('sc').in;
    const j = m2E('m2_j_qian'); P.x = j.x; P.y = j.y - 1; UI.interact(j); HEAD.on.m2_ask.call(HEAD, j); o.ask = HEAD.line; headClose(); o.kn = !!m2S().kn.qian;
    return o;
  });
  ok(r.deco === r.want, `賽廚擺設沒擺齊 ${r.deco}/${r.want}`); ok(r.cooks === 4, '四個廚子沒到 ' + r.cooks);
  ok(r.judges.length === 3 && r.judges.includes('m2_j_niu'), '評判不是三位或第三位不對 ' + r.judges);
  ok(r.hint, '賽廚的物件沒有 objHint'); ok(/料自己帶/.test(r.noMat), '沒帶料時沒說 ' + r.noMat);
  ok(r.in === 1 && /一道魚/.test(r.rule), '報名沒講題目 ' + r.rule); ok(/湯/.test(r.ask) && r.kn, '打聽口味沒說或沒記下 ' + r.ask);

  // ===== 5. 賽廚的玩法：合題、評判偏好 =====
  r = await ev(() => {
    const y = flYear(S.t), fish = m2ScDishOf('r_ck_fish', 'white'), lazi = m2ScDishOf('r_ck_lazi', 'white'), xun = m2ScDishOf('r_ck_xun', 'white');
    const st = (d, j) => m2ScStars(d, j, y, 9, 0);
    return { topic: [m2ScTopic().n, st(fish, 'du'), st(xun, 'du')], niu: [st(lazi, 'niu'), st(lazi, 'zhou')], qian: [st(fish, 'qian'), st(Object.assign({}, fish, { meth: 'kao' }), 'qian')] };
  });
  ok(r.topic[0] === '一道魚' && r.topic[1] > r.topic[2], '合題的菜沒比不合題的星多 ' + r.topic);
  ok(r.niu[0] >= r.niu[1] && r.qian[0] > r.qian[1], '評判的偏好沒有作用 ' + JSON.stringify(r));
  // 在賽場的灶上用烹食面板做一道魚湯（良品），交上去
  r = await ev(() => {
    if (!learned().includes('r_ck_fish')) learned().push('r_ck_fish');
    const k = M2_KS.find(q => q[1] === O.M2_STOVE && (OVAR[q[0]] | 0) === 1)[0], x = k % MW, y = (k / MW) | 0;
    P.x = x; P.y = y + 1; interactObj(x, y); const o = { panel: PANEL && PANEL.c && PANEL.c.place }; closePanel();
    const c = craftNew('peng', 'm2'); craftFill(c, 'r_ck_fish'); const pl = craftPlan(c); o.why = pl.why; o.st = pl.st.name;
    const r0 = Math.random; Math.random = () => 0.99; try { craftMake(c); } finally { Math.random = r0; }
    const d = m2Cur('sc').dish; o.dish = d && d.id;
    if (d) { const it = P.inv.find(i => i.id === d.id); it.q = 'rare'; d.q = 'rare'; }   // 測試：當成稀有品
    const h = m2E('m2_sch'); P.x = h.x + 1; P.y = h.y; UI.interact(h); HEAD.on.m2_scsub.call(HEAD); o.sub = HEAD.line; headClose(); o.subd = !!m2Cur('sc').sub;
    return o;
  });
  ok(r.panel === 'm2', '撞自己的灶沒打開烹食面板 ' + r.panel); ok(!r.why.length && r.st === '賽場的灶', '賽場的灶做不了 ' + r.why);
  ok(r.dish === 'r_ck_fish' && r.subd, '做的菜沒記下或交不上 ' + JSON.stringify(r));
  // 對手的菜一道一道上桌、評判一道一道嚐
  r = await ev(() => {
    const c = m2Cur('sc'), revs = [];
    for (let i = 0; i < 120 && !c.done; i++) { festSync(); endTurn(); P.fat = 0; P.sat = 90; revs.push(c.rev || 0); if (c.rev === 2 && !window.__m2s) { window.__m2s = 1; P.x = 85; P.y = 28; break; } }
    return { revs: [...new Set(revs)], t: SHL_TIME.minOfDay(S.t) };
  });
  ok(r.revs.join() === '0,1,2', '評判沒一道一道嚐 ' + r.revs);
  await ev(() => { closePanel(); headClose(); draw(performance.now()); }); await shot('sc_mid');
  r = await ev(() => {
    const c = m2Cur('sc'), revs = [];
    for (let i = 0; i < 120 && !c.done; i++) { festSync(); endTurn(); P.fat = 0; revs.push(c.rev); }
    const R = m2ScRank(c, m2ScEntries(c));
    return { done: c.done, rank: c.rank, pts: R.map(x => x.w + ':' + x.pts), knife: countItem('m2_knife'), prize: c.prize, hist: m2S().hist.slice(-1)[0], revs: [...new Set(revs)] };
  });
  ok(r.done && r.rank[0] === 'me', '稀有、合題、合口味的魚湯不是第一 ' + JSON.stringify(r));
  ok(r.knife === 1 && /庖丁刀/.test(r.prize), '頭名沒拿到庖丁刀 ' + r.prize);
  ok(r.hist && r.hist[1] === 'sc' && r.hist[2] === 1, '賽廚名次沒記下 ' + r.hist);
  r = await ev(() => { const h = m2E('m2_sch'); P.x = h.x + 1; P.y = h.y; const near = S.ents.filter(e => e.k === 'npc' && !e.dead && !DEF[e.def].m2 && mdist(e, P) <= 6); const a0 = near.map(e => e.aff || 0);
    UI.interact(h); HEAD.on.m2_scshare.call(HEAD); headClose(); return { n: near.length, up: near.every((e, i) => (e.aff || 0) > a0[i] || e.aff === 100), again: (UI.interact(h), HEAD.rows()[0].find(b => b.act === 'm2_scshare').dis) }; });
  await ev(() => headClose());
  ok(r.n > 0 && r.up && r.again, '分菜沒加好感或可以分兩次 ' + JSON.stringify(r));
  await ev(() => { closePanel(); headClose(); m2Board('sc'); }); await shot('sc_board');
  await ev(() => { closePanel(); P.x = 81; P.y = 26; const e = m2E('m2_sch'); if (e) say(e, '「頭名，你！這把庖丁刀拿去。」'); draw(performance.now()); }); await shot('sc_award');
  // 墊底：不合題的雜燴
  r = await ev(() => { const c = { y: flYear(S.t), sub: { id: 'cf_food', q: 'white', m: { cabbage: 1 }, meth: 'kao', named: false, dry: false, mq: 0 } }; return m2ScRank(c, m2ScEntries(c)).map(x => x.w); });
  ok(r[r.length - 1] === 'me', '不合題的雜燴卻不是最後 ' + r);
  // 庖丁刀：烹食品級機率往上挪
  r = await ev(() => { const c = craftNew('peng', 'hy_inn'); craftFill(c, 'r_ck_fish'); const a = craftPlan(c).odds; const n = countItem('m2_knife'); takeItems('m2_knife', n); const b = craftPlan(c).odds; addItem('m2_knife', n); return [a.white || 0, b.white || 0]; });
  ok(r[0] < r[1], '庖丁刀沒讓品級變好 ' + r);
  // 隔天收場
  await go('wild', 83, 23, at(2, 14, 9), 2);
  r = await ev(() => ({ deco: M2.sc.deco.filter(([x, y, o]) => OB[K(x, y)] === o).length, npc: S.ents.filter(e => /^m2_(sc|j_)/.test(e.def)).length }));
  ok(r.deco === 0 && r.npc === 0, '賽廚隔天沒收場 ' + JSON.stringify(r));

  // ===== 6. 停辦（隔年：大事件那幾天）=====
  r = await ev(() => {
    window.M2_FORCE = { busy: true }; const o = {};
    S.t = (120 + 22 - 1) * 1440 + 600; if (mapId() !== 'guandao') gotoMap('guandao', 74, 15); P.x = 74; P.y = 15; festSync(); o.off = m2Off('sl'); o.log = S.log.slice(-3).map(l => l.t).join('｜');
    delete window.M2_FORCE; S.t = (120 + 25 - 1) * 1440 + 600; festSync(); endTurn(); festSync(); refreshHUD();
    o.deco = M2_KS.length; o.npc = S.ents.filter(e => /^m2_sl/.test(e.def)).length; o.card = $('c-date').textContent; o.note = m2Note();
    return o;
  });
  ok(r.off && /停辦/.test(r.log), '大事件沒停辦或沒貼告示 ' + JSON.stringify(r));
  ok(r.deco === 0 && r.npc === 0, '停辦那年還是佈了場 ' + JSON.stringify(r));
  ok(/停辦/.test(r.card) || (r.note && /停辦/.test(r.note[1])), '停辦沒寫在日期卡或告示 ' + r.card);

  // ===== 7. 存讀檔、舊檔 =====
  r = await ev(() => {
    const o = {}; save(); o.kept = loadState(localStorage.getItem(SAVE_KEY)) && !!S.m2 && S.m2.hist.length >= 2;
    const old = JSON.parse(serialize()); delete old.m2; o.load = loadState(old);
    S.t = (240 + 25 - 1) * 1440 + 600; if (mapId() !== 'guandao') gotoMap('guandao', 74, 15); festSync(); endTurn(); festSync();
    o.fresh = !!S.m2 && Array.isArray(S.m2.hist) && !!S.m2.off && !!S.m2.kn; o.deco = M2_KS.length;
    return o;
  });
  ok(r.kept, '存檔讀回來名次不見了'); ok(r.load && r.fresh, '舊檔（沒有 m2）讀不進來或沒補預設 ' + JSON.stringify(r)); ok(r.deco > 0, '舊檔讀進來射柳那天沒佈場 ' + r.deco);

  const bad = errs.filter(e => !/favicon|net::ERR/.test(e));
  if (bad.length) fail.push('頁面錯誤：' + bad.slice(0, 3).join(' | '));
  await b.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('meet2 OK');
})().catch(e => { console.error(e); process.exit(1); });
