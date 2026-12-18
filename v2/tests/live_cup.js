// V2-1H 大賽與節慶照時間現場演：
// 1. 十三場大賽各從賽前站到散場（世界鐘開著、一拍一拍走）：賽前沒人、對手與圍觀的人從遠處走來；每一輪場上有人在動；訊息列每輪一句、演完才寫；
//    唱名跟 cup.js 自己直接結算的一樣（淘汰賽、競速賽逐場比對；籌碼賽看唱名的人是不是 c.champ）；頭上的話一輪不超過六句；散場後場上沒人。
// 2. 中途離開那張圖再回來：不壞、每一輪那一句都寫了一次、散場收乾淨。 3. 世界鐘關著、人不在場邊：照舊當下結算當下寫。
// 4. 七個節：攤子一攤一攤擺、一攤一攤收；節目到點演員動起來、人聚過去、演完散；前半小時預告一句。灰窯的祭攤節開始後才擺。
// 5. 照玩家的方式實走：走到酒王會的榜前撞一下看榜、關掉、站著看八強（同一處隔半秒連拍）。截圖到 LOGDIR/v2live_cup（SHOTS_1H 給資料夾另存 jpg）。
const { chromium } = require('playwright');
const fs = require('fs');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = (process.env.LOGDIR || '/tmp') + '/v2live_cup'; fs.mkdirSync(SHOT, { recursive: true });
const OUT = process.env.SHOTS_1H || '';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.NO_TUT = 1; window.LIVE_TEST = 1; });
  const errs = []; let fails = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (n, keep) => { await p.screenshot({ path: `${SHOT}/${n}.png` }); if (OUT && keep) await p.screenshot({ path: `${OUT}/${n}.jpg`, type: 'jpeg', quality: 70 }); };
  const run = async (name, fn, arg) => { const r = await ev(fn, arg); console.log(name, JSON.stringify(r.out || {})); fails = fails.concat(r.fail.map(f => name + '：' + f)); return r; };
  await p.goto(url);
  await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof lcTick === 'function', null, { timeout: 60000 });
  await ev(() => {
    closePanel(); LV_PAUSE = 1; window.CHAT_OFF = 1;
    // 頭上的話：記下每一句（時刻、字）
    sjAt = function () { return [1, 8]; };   // 曬經（雅集跟著它）的日子照那一年的天氣挪：測試釘在夏 8 日，不然撥時間會差幾天
    window.LCL = []; const l0 = log; log = function (t, c) { LCL.push([S.t, t]); return l0.apply(this, arguments); };   // 訊息列：S.log 只留 90 條，另外記
    window.LCQ = []; const s0 = say; say = function (at, t, o) { if (at && at.k) LCQ.push([S.t, t, !!(o && o.chat), at.def]); return s0.apply(this, arguments); };
    // 一拍：人別餓別累，野獸清掉，然後走一拍
    window.lcqBeat = () => { P.sat = 80; P.fat = 0; P.hp = maxHp(); P.cold = 0; S.arrest = 0; S.ents = S.ents.filter(e => e.k !== 'mon'); for (const e of S.ents) { e._law = 0; if (e.st === 'h') e.st = 'n'; } festSync(); return lvTick(); };
    // 走到某一刻（一拍一拍）；最多 n 拍
    window.lcqTo = (t, f, n) => { for (let i = 0; i < (n || 1200) && S.t < t; i++) { lcqBeat(); if (f) f(); } };
  });

  // 1. 十三場：先撥時間直接結算一次當對照，再世界鐘開著一拍一拍走一次
  const ids = process.env.LC_ONLY ? [] : await ev(() => CUP_IDS.slice());   // LC_ONLY=1：只跑後面幾段（除錯用）
  for (const id of ids) {
    await run('大賽 ' + id, (id) => {
      const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
      const D = CUP[id], R = D.rounds, s = BX.S[D.site], at = (s.at && s.at[0]) || D.board;
      const day = () => { S.t += 5 * 1440 - 240; cupCur(D, 1).chk = 1; };   // 從貼榜那天 10 點走到比賽日 6 點（cupGo 跨年那一次會差幾天，不用它撥 'day'）   // 下雨、出大事會停辦（cupBusy 一天看一次）：這裡要看辦得成的那一屆
      const reset = () => { S.cup = undefined; LC_DONE.clear(); LC_GONE.clear(); LC_Q.length = 0; S.ents = S.ents.filter(e => !e.cupC); };
      // 對照：人在別張圖，撥到那一天、跳到收場後
      reset(); gotoMap(D.map === 'wild' ? 'guandao' : 'wild', 50, 40);
      cupGo(id, 'post'); cupGo(id, 'post'); mapTick({}); day(); mapTick({}); S.t += cupLast(D) - 360; mapTick({});
      const c0 = JSON.parse(JSON.stringify(cupS().cur[id] || {})), ref = { W: c0.W, O: c0.O, champ: c0.champ };
      // 現場：站在場邊，世界鐘開著
      reset(); gotoMap(D.map, at[0], at[1] + 2); placeNear(P, at[0], at[1] + 2);
      cupGo(id, 'post'); cupGo(id, 'post'); mapTick({}); day(); S.t += R[0] - 360 - 70; LC_T = S.t; mapTick({});
      const d0 = S.t - cupMin(), end = Math.min(d0 + 1439, d0 + lcLast(D) + LC.raise + LC.go + 6), L0 = LCL.length, Q0 = LCQ.length;
      const seen = R.map(() => 0), pos = new Map(); let pre = 0, walk = 0, mid = '', hint = '', c = null;
      lcqTo(end, () => {
        const m = cupMin(), E = S.ents.filter(e => e.cupC === id);
        if (m < R[0] - LC.arr - 1 && E.length) pre++;
        if (m < R[0]) for (const e of E) { const q = pos.get(e); if (q && (q[0] !== e.x || q[1] !== e.y)) walk++; pos.set(e, [e.x, e.y]); }
        const r = lcRound(D, m); if (r >= 0 && E.some(e => e.lcA && !/^lc_(sad|raise)$/.test(e.anim))) seen[r]++;
        if (r === 0 && !mid) { mid = lcNow(D); if (D.board) { const h = objHint(K(...D.board)); hint = h ? hintLine(h) : ''; } }
        if (cupS().cur[id]) c = cupS().cur[id];
      }, 1500);
      const logs = LCL.slice(L0).map(([t, s]) => [t - d0, s]); out.done = c && c.done;
      if (!c || !c.done) { fail.push('沒打完 ' + JSON.stringify(c && { E: c.E, off: c.off })); return { fail, out }; }
      const mine = logs.filter(([, t]) => t.startsWith(D.n + '・'));
      out.logs = mine.length; out.seen = seen; out.walk = walk; out.mid = mid; out.hint = hint;
      ok(!pre, '開賽前四十五分鐘之前場上就有人');
      ok(walk >= 3, '賽前沒有人走過來 ' + walk);
      ok(seen.every(n => n > 0), '有一輪場上沒人在動 ' + JSON.stringify(seen));
      ok(mine.length === (D.fmt === 'chip' ? 1 : R.length), '訊息列不是一輪一句 ' + JSON.stringify(mine));
      ok(mine.every(([m], i) => m >= lcEnd(D, D.fmt === 'chip' ? 0 : i)), '結果在演完之前就寫了 ' + JSON.stringify(mine.map(x => x[0])));
      ok(/唱名：/.test((mine[mine.length - 1] || [])[1] || '') && mine[mine.length - 1][1].includes(cupEName(D, c, c.champ) + '奪冠'), '唱名不是 c.champ');
      if (D.fmt !== 'chip') ok(JSON.stringify({ W: c.W, O: c.O, champ: c.champ }) === JSON.stringify(ref), '跟直接結算的結果不一樣 ' + JSON.stringify(ref.champ) + '/' + c.champ);
      ok(/進行中/.test(mid), '演到一半榜上沒寫進行中 ' + mid);
      if (D.board) ok(/進行中/.test(hint), '榜的提示列沒寫現在第幾輪 ' + hint);
      const bubbles = LCQ.slice(Q0).filter(q => String(q[3]).startsWith('cup_' + D.id + '_c') || D.foes.some(f => f.id === q[3]) || (BX.S[D.site] && BX.S[D.site].npc && BX.S[D.site].npc.id === q[3]));   // 只數這場大賽的人：更夫、過路人、掌櫃的話不算
      out.bub = bubbles.length;
      R.forEach((T, r) => { const n = bubbles.filter(([t]) => t - d0 >= T - LC.lead && t - d0 < lcEnd(D, r) + 2).length; ok(n <= 6, `${CUP_RN[D.fmt][r]}頭上冒了 ${n} 句`); });
      ok(bubbles.some(([, t]) => /奪冠/.test(t)), '東道主沒喊唱名');
      ok(!S.ents.some(e => e.cupC === id && e.lcHome && e.x === e.lcHome[0] && e.y === e.lcHome[1]), '散場後場上還有人站在原位');
      if (S.t < d0 + 1440) ok(!S.ents.some(e => e.cupC === id), '散場後場上還有人 ' + S.ents.filter(e => e.cupC === id).length);
      return { fail, out };
    }, id);
  }

  // 2. 中途離開再回來（大閱角抵：八強演到一半回鎮外，四強時回來）
  await run('離開再回來', () => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const id = 'cb_jd', D = CUP[id], R = D.rounds, w = D.wait[0]; S.cup = undefined; LC_DONE.clear(); LC_GONE.clear();
    gotoMap(D.map, w[0], w[1] + 2); placeNear(P, w[0], w[1] + 2); S.cup = undefined; cupGo(id, 'post'); cupGo(id, 'post'); mapTick({}); S.t += 5 * 1440 - 240; cupCur(D, 1).chk = 1; S.t += R[0] - 360 - 60; LC_T = S.t; mapTick({});
    const d0 = S.t - cupMin(), L0 = LCL.length;
    lcqTo(d0 + R[0] + 25); out.q = LC_Q.length; ok(LC_Q.length >= 1, '八強那一句沒有壓著等演完');
    gotoMap('guandao', 50, 40); ok(!LC_Q.length, '離開時壓著的那一句沒寫出來');
    lcqTo(d0 + R[1] + 10);
    gotoMap(D.map, w[0], w[1] + 2); placeNear(P, w[0], w[1] + 2); lcqTo(d0 + lcLast(D) + LC.raise + LC.go + 6);
    const L = LCL.slice(L0).map(l => l[1]).filter(t => t.startsWith(D.n + '・'));
    out.L = L.length; ok(L.filter(t => /八強/.test(t)).length === 1 && L.filter(t => /決賽/.test(t)).length === 1, '離開又回來，結果少寫或寫了兩次 ' + JSON.stringify(L));
    ok(cupS().cur[id] && cupS().cur[id].done && !S.ents.some(e => e.cupC === id), '回來後沒打完或沒散場');
    return { fail, out };
  });

  // 3. 世界鐘關著、人不在場邊：照舊一到時刻就寫
  await run('世界鐘關著', () => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    window.LIVE_TEST = 0; const id = 'jw', D = CUP[id], R = D.rounds; S.cup = undefined; LC_DONE.clear(); LC_GONE.clear();
    gotoMap('wild', 60, 60); ok(!lcLive(D), '人不在場邊、世界鐘關著卻在演');
    S.cup = undefined; cupGo(id, 'post'); cupGo(id, 'post'); mapTick({}); S.t += 5 * 1440 - 240; cupCur(D, 1).chk = 1; S.t += R[0] - 360 - 10; LC_T = S.t; mapTick({});
    const d0 = S.t - cupMin(), L0 = LCL.length; let at = -1;
    for (let i = 0; i < 30 && at < 0; i++) { P.sat = 80; P.fat = 0; passTime(2, {}); if (LCL.slice(L0).some(l => /酒王會・八強：/.test(l[1]))) at = cupMin(); }
    out.at = at; ok(at >= R[0] && at <= R[0] + 2, '世界鐘關著，八強沒有一到時刻就寫 ' + at);
    ok(!LC_Q.length, '世界鐘關著還壓著訊息');
    window.LIVE_TEST = 1; void d0;
    return { fail, out };
  });

  // 3b. 你下場：輪到你之前東道主喊你、世界鐘會停（live.js lvDue）；你那一場打完立刻寫，別的場照演完才寫
  await run('你下場', () => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const id = 'cdsj', D = CUP[id], R = D.rounds, w = D.wait[0]; S.cup = undefined; LC_DONE.clear(); LC_GONE.clear();
    gotoMap(D.map, w[0], w[1] + 2); placeNear(P, w[0], w[1] + 2); S.cup = undefined; cupGo(id, 'post'); cupGo(id, 'post'); mapTick({}); P.gold = 500;   // 跨年那一次 cupGo 會差幾天，撥兩次
    const why = cupSignWhy(D, cupCur(D, 1)); ok(cupSign(id), '報不了名：' + why);
    S.t += 5 * 1440 - 240; cupCur(D, 1).chk = 1; S.t += R[0] - 360 - 70; LC_T = S.t; mapTick({});
    const d0 = S.t - cupMin(), Q0 = LCQ.length, L0 = LCL.length; lcqTo(d0 + R[0] - 30);
    out.call = LCQ.slice(Q0).filter(x => /輪到你上場/.test(x[1])).map(x => x[1]); ok(out.call.length === 1, '輪到你時東道主沒喊你（或喊了不只一次）');
    ok(/^上場/.test(lvDue()), '輪到你時世界鐘不停 ' + lvDue());
    lcqTo(d0 + R[0] + 4); cupMine(id, true); out.mine = LCL.slice(L0).map(l => l[1]).filter(t => /曬經雅集・八強：你贏了/.test(t)).length; ok(out.mine === 1, '你那一場打完沒有立刻寫');
    ok(!LCL.slice(L0).some(l => /曬經雅集・八強：/.test(l[1]) && !/你/.test(l[1])), '別的場還沒演完就寫了');
    lcqTo(d0 + lcEnd(D, 0) + 2); ok(LCL.slice(L0).filter(l => /曬經雅集・八強：/.test(l[1]) && !/你/.test(l[1])).length === 1, '別的場演完沒寫');
    return { fail, out };
  });

  // 4. 七個節：擺攤、節目、收攤
  const progs = (await ev(() => LC_PROG.map(q => q.f))).filter(f => !process.env.LC_F || f === process.env.LC_F);   // LC_F：只跑一個節（除錯用）
  for (const f of progs) {
    await run('節 ' + f, (f) => {
      const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
      const q = LC_PROG.find(x => x.f === f), F = FLX[f], [h0, h1] = F.hours, a = lcProgAt(q), YD = SHL_DATA.TIME.YEAR_DAYS;
      gotoMap(F.map, a[0], a[1] + 4); placeNear(P, a[0], a[1] + 4); LC_DONE.clear();
      const y = flYear(S.t) + 1, d = (y * YD + flStart(F)) * 1440, abs = (m) => d + (m < h0 && h1 < h0 ? m + 1440 : m);
      const nSt = () => (FLX[f].deco || []).filter(x => LC_STALLO.has(x[2])).filter(x => [[0, 0], [0, 1], [-1, 0], [1, 0], [0, -1]].some(([dx, dy]) => FL_KS.some(([k, o]) => o === x[2] && k === K(x[0] + dx, x[1] + dy)))).length;
      const J = (F.deco || []).filter(x => LC_STALLO.has(x[2])).length;
      // 擺攤
      const L0 = LCL.length; S.t = abs(h0) - 10; mapTick({}); festSync(); festSync(); lcqBeat();
      const open = []; lcqTo(abs(h0) + J * LC.stall + 12, () => { const n = nSt(); if (open[open.length - 1] !== n) open.push(n); });
      out.open = open; ok(flIs(f), '那天不是節');
      if (J) ok(open[0] === 0 && open[open.length - 1] === J && (J < 2 || open.length > 2), '攤子不是一攤一攤擺出來 ' + JSON.stringify(open));
      // 節目
      const near = () => S.ents.filter(e => e.k === 'npc' && !e.dead && !DEF[e.def].flF && Math.abs(e.x - a[0]) + Math.abs(e.y - a[1]) <= 3).length;
      const who = () => S.ents.filter(e => e.k === 'npc' && !e.dead && !DEF[e.def].flF && JSON.stringify(anchorOf(DEF[e.def], hour())) === JSON.stringify([0, a[0], a[1], 2]));
      const dist = (L) => L.reduce((s, e) => s + Math.abs(e.x - a[0]) + Math.abs(e.y - a[1]), 0);
      S.t = abs(q.at) - 130; mapTick({}); festSync(); lcqTo(abs(q.at) - 40); const Q0 = LCQ.length, n0 = near(); let acted = 0, n1 = 0, W = null, w0 = 0;
      lcqTo(abs(q.at) + q.dur + 2, () => { if (S.ents.some(e => q.act.test(e.def) && e.anim === q.anim)) acted++; if (!W && SHL_TIME.minOfDay(S.t) >= q.at - LC.prog) { W = who(); w0 = dist(W); } if (SHL_TIME.minOfDay(S.t) >= q.at + q.dur - 6) n1 = Math.max(n1, near()); if (W && SHL_TIME.minOfDay(S.t) === q.at + q.dur - 2) out.w1 = dist(W); if (SHL_TIME.minOfDay(S.t) === q.at + q.dur) { const h = S.ents.find(e => e.def === q.host); out.hd = h ? mdist(h, P) : -1; } });
      const after = S.ents.filter(e => q.act.test(e.def) && e.lcA).length;
      out.prog = { hd: out.hd, acted, n0, n1, after, who: W && W.length, w0, w1: out.w1, bub: LCQ.slice(Q0).map(x => x[1]) };
      ok(LCL.slice(L0).some(l => l[1].includes(q.n)), '節目前沒有預告');
      ok(acted >= 5, '節目時演員沒在動 ' + acted);
      ok(W && W.length >= 2 && out.w1 < w0 && n1 >= n0, '節目時人沒聚過去 ' + JSON.stringify([n0, n1, W && W.length, w0, out.w1]));
      ok(!after, '演完演員還在演');
      ok(LCQ.slice(Q0).some(x => x[1] === q.open) && LCQ.slice(Q0).some(x => x[1] === q.end), '開場、收場那一句沒說');
      // 收攤
      if (J) {
        S.t = d + (h1 < h0 ? h1 + 1440 : h1) - J * LC.stall - 12; mapTick({}); festSync(); festSync(); lcqBeat();
        const close = []; lcqTo(S.t + J * LC.stall + 14, () => { const n = nSt(); if (close[close.length - 1] !== n) close.push(n); });
        out.close = close; ok(close[0] === J && close[close.length - 1] === 0 && (J < 2 || close.length > 2), '攤子不是一攤一攤收 ' + JSON.stringify(close));
      }
      return { fail, out };
    }, f);
  }
  // 灰窯的祭攤（fest.js）：節開始以後才擺、結束前收
  await run('灰窯祭攤', () => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    gotoMap('wild', 80, 30); const L = festsOf(S.t + 1440 * 200, 'huiyao'); void L;
    let t = S.t, f = null; for (let i = 0; i < 400 && !f; i++, t += 1440) { const L2 = festsOf(t, 'huiyao'); f = L2.length === 1 && !DECO_OF[L2[0].F.id] && L2[0].e - L2[0].s >= 60 ? L2[0] : null; }
    ok(f, '找不到灰窯的節'); if (!f) return { fail, out };
    const has = () => FEST_KS.some(([, o]) => o === O.FSTALL) && OB[K(86, 27)] === O.FSTALL;
    S.t = f.s - 30; festSync(); festSync(); const a = has(); S.t = f.s + 2; festSync(); festSync(); const b2 = has(); S.t = f.s + 20; festSync(); festSync(); const c = has(); S.t = f.e - 2; festSync(); festSync(); const d = has();
    out.st = [f.F.id, a, b2, c, d]; ok(!b2 && c && !d, '祭攤不是節開始後擺、結束前收 ' + JSON.stringify(out.st));
    return { fail, out };
  });

  // 5. 照玩家的方式：酒王會那天傍晚走到榜前撞一下、關榜、站著看
  await ev(() => {
    window.CHAT_OFF = 0; S.cup = undefined; LC_DONE.clear(); LC_GONE.clear(); closePanel();
    const D = CUP.jw; gotoMap('wild', 96, 23); placeNear(P, 96, 23); S.cup = undefined; cupGo('jw', 'post'); cupGo('jw', 'post'); mapTick({}); S.t += 5 * 1440 - 240; cupCur(D, 1).chk = 1; S.t += D.rounds[0] - 360 - 50; LC_T = S.t; mapTick({}); lcqBeat();
    for (let i = 0; i < 20; i++) lcqBeat(); LV_PAUSE = 0; LV_IN = performance.now(); lvSet({ sp: 2 }); UI.refresh();
  });
  await p.waitForTimeout(800); await shot('lc1_before', 1);
  for (let i = 0; i < 6 && !(await ev(() => !!(PANEL && PANEL.cupBoard))); i++) { await p.keyboard.press(await ev(() => (P.y < 23 ? 'ArrowDown' : P.y > 23 ? 'ArrowUp' : 'ArrowLeft'))); await p.waitForTimeout(300); }
  const pan = await p.waitForFunction(() => PANEL && PANEL.cupBoard, null, { timeout: 8000 }).then(() => true, () => false);
  if (!pan) fails.push('實走：撞榜沒開'); await shot('lc2_board', 1);
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await ev(() => { lcqTo(S.t - cupMin() + CUP.jw.rounds[0] + 2); LV_IN = performance.now(); });
  const q0w = await ev(() => LCQ.length);
  const live = await p.waitForFunction(() => S.ents.some(e => e.cupC === 'jw' && e.lcA && e.anim === 'lc_fist'), null, { timeout: 40000, polling: 200 }).then(() => true, () => false);
  if (!live) fails.push('實走：站著等，場上沒人出拳');
  for (let i = 0; i < 3; i++) { await shot('lc3_live' + i, i === 0); await p.waitForTimeout(500); }
  const hint = await ev(() => { const h = objHint(K(...CUP.jw.board)); return h ? hintLine(h) : ''; });
  console.log('實走 提示列', hint);
  const end = await p.waitForFunction((q0) => LCQ.slice(q0).some(x => /晉級/.test(x[1])), q0w, { timeout: 60000, polling: 200 }).then(() => true, () => false);
  await shot('lc4_result', 1);
  if (!end) fails.push('實走：八強演完東道主沒喊結果');
  const logL = await ev(() => LCL.slice(-30).map(l => l[1]));
  console.log('實走 訊息列', JSON.stringify(logL));
  if (!logL.some(t => /酒王會・八強/.test(t))) fails.push('實走：八強那一句沒寫在訊息列');
  await ev(() => { LV_PAUSE = 1; lvSet({ sp: 1 }); });

  for (const e of errs) fails.push('主控台：' + e);
  await b.close();
  for (const f of fails) console.log('FAIL ' + f);
  console.log(fails.length ? `live_cup：${fails.length} 項失敗` : 'live_cup：全部通過');
  process.exit(fails.length ? 1 : 0);
})();
