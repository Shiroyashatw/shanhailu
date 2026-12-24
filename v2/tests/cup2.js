// V2-8Y 大賽生涯：四階升階與換人、輸了不降、宿敵在鎮上與三種話、衛冕（開場、多兩成、連冠稱號）、年度榜（加總、公布、前三的獎、沒跑到的補跑）、
// 大賽錄那一頁、舊存檔（有奪冠紀錄的、沒有的、比到一半的）、選手有族。後半照玩家的方式按鍵走去撞宿敵、按 J 翻到大賽錄。截圖到 LOGDIR/v2cup2。
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const SHOT = (process.env.LOGDIR || '/tmp') + '/v2cup2'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND/.test(m.text())) errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  let fails = []; const run = async (n, fn) => { const t0 = Date.now(), r = await p.evaluate(fn); console.log(n, JSON.stringify(r.out || {}), ((Date.now() - t0) / 1000).toFixed(0) + ' 秒'); fails = fails.concat(r.fail.map(f => n + '：' + f)); };
  await p.evaluate(() => {
    closePanel(); cupBusy = () => ''; SHL_TIME._force({ wx: 'clear' });
    // 比完一屆：你報名、照名次塞結果（淘汰賽 win 贏到底、否則第一場輸）
    window.t2Play = (id, win) => {
      const D = CUP[id]; let c = cupGo(id, 'post'); mapTick({}); c = cupCur(D, 1); P.gold += 100; if (!cupSign(id)) return null;
      for (let r = 0; r < 3 && !c.done; r++) { S.t = Math.floor((S.t + cupUntil(D) * 1440) / 1440) * 1440 + D.rounds[r]; mapTick({}); cupStep(D, c); { const t = cupTurn(D); if (t) cupMine(id, D.fmt === 'race' ? (win ? t.H : t.H.slice().reverse()) : win); } }
      c.t2 = c.F.slice(); return c;
    };
    window.t2Next = () => { S.t += 1440 * 2; mapTick({}); };
  });

  await run('四階', () => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    for (const id of CUP_IDS) {
      const D = CUP[id], R = XY_RIV[id]; ok(XY_SUBS[id].length === 6 && D.foes.every(f => f.n.length <= 5 && f.say && f.look && DEF[f.id]), id + ' 候補不夠或缺名字、樣子、一句話');
      ok(D.foes.filter(f => DEF[f.id].race && DEF[f.id].race !== 'human').length >= D.foes.length / 3 && D.foes.every(f => !DEF[f.id].race || f.look.race === DEF[f.id].race), id + ' 選手沒分族或樣子沒跟著');
      let pv = null, sum0 = 0;
      for (let w = 0; w <= 5; w++) {
        cupS().won[id] = w; xyS().hit = w; delete S.cup.cur[id]; const c = S.cup.cur[id] = cupNew(D, 3), T = Math.min(4, w), sum = D.foes.reduce((a, f) => a + f.s, 0);
        ok(c.tk === T && c.F.length === D.size && new Set(c.F).size === D.size, `${id} ${w} 冠：階或人數不對`); ok(c.F.includes(R.i) && (D.host < 0 || c.F.includes(D.host)), `${id} ${w} 冠：宿敵或地主沒來`); ok(c.F[0] !== R.i, id + ' 宿敵排最弱，報名會把他擠掉');
        ok(w ? c.nw.length >= 2 && c.nw.length <= 3 && c.nw.every(n => c.F.some(i => D.foes[i].n === n)) : !c.nw.length, `${id} ${w} 冠：換的人不是兩三個 ${c.nw}`);
        if (w && w <= 4) ok(sum > sum0, `${id} ${w} 階沒比較強`); if (w === 5) ok(sum === sum0, id + ' 過了四階還在長');
        if (pv) ok(c.nw.every(n => !pv.includes(n)), `${id} ${w} 冠：換進來的上一回就在`);
        pv = xyRoster(D, w).L.map(i => D.foes[i].n); sum0 = sum;
      }
      delete S.cup.cur[id];
    }
    S.cup.won = {}; S.cup.xy = null; delete S.cup.xy; S.cup.cur = {};
    // 籌碼賽：你每手押大（單）一成五、最後三手追領先的；四階比零階難，還是贏得了
    const chip = (id, tk) => { const D = CUP[id]; let w = 0; S.cup.won[id] = tk; for (let n = 0; n < 400; n++) { const c = cupNew(D, n % 60); c.sign = 1; cupE(D, c); cupChipNew(c); const me = c.E.indexOf('me'), N = c.ch.n;
      while (!cupChipOver(c)) { const m = N[me], top = Math.max(...N.filter((_, k) => k !== me)); cupChipHand(D, c, id === 'dw' ? 'big' : 'odd', !m ? 0 : c.ch.h < 9 ? Math.max(1, Math.round(m * 0.15)) : m > top ? 1 : Math.min(m, top - m + 5)); } w += c.ch.rank[0] === me; } S.cup.won = {}; return Math.round(w / 4); };
    out.chip = { dw: [0, 1, 2, 3, 4].map(t => chip('dw', t)), cnft: [0, 1, 2, 3, 4].map(t => chip('cnft', t)) };
    for (const k in out.chip) ok(out.chip[k][4] < out.chip[k][0] - 5 && out.chip[k][4] > 1, k + ' 四階沒變難或贏不了 ' + out.chip[k]);
    // 競速賽：照「催對了」跑，進前二的次數（一階比一階難，還是贏得了）
    const D = CUP.yz; out.yz = [0, 1, 2, 3, 4].map(w => { S.cup.won.yz = w; const c = S.cup.cur.yz = cupNew(D, 1); let k = 0; for (let n = 0; n < 150; n++) { const H = [cupYzMe(), ...[1, 3, 6].map(j => D.foes[c.F[(j + n) % 8]])].map(cupYzH); CUPR.mi = 0; CUPR.auto = 'smart'; if (rcRun(H, false, rcRng(900 + n), cupRunUrge).order.indexOf(0) < 2) k++; } CUPR.mi = -1; CUPR.auto = null; delete S.cup.cur.yz; return k; });
    S.cup.won = {}; ok(out.yz[4] < out.yz[0] && out.yz[4] > 5, '驛傳四階沒變難或根本贏不了 ' + out.yz);
    return { fail, out };
  });

  await run('連冠', () => {
    const fail = [], out = [], ok = (c, m) => { if (!c) fail.push(m); }, D = CUP.jw; gotoMap('wild', 93, 24); mapTick({});
    for (let k = 1; k <= 5; k++) {
      const g = P.gold, c = t2Play('jw', true); if (!c) { fail.push('報不了名'); break; }
      ok(c.done && c.place === 1 && c.tk === Math.min(4, k - 1) && c.df === k - 1, `第 ${k} 屆：階或連冠不對 ${JSON.stringify([c.done, c.place, c.tk, c.df])}`);
      const want = 100 - D.fee + D.prize.gold[0] * (k > 1 ? 1.2 : 1); ok(Math.abs(P.gold - g - want) < 0.01, `第 ${k} 屆：獎金 ${P.gold - g} 不是 ${want}`);
      if (k > 1) ok(S.log.some(l => /來衛冕/.test(l.t)) && S.log.slice(-12).some(l => /衛冕成功/.test(l.t)), `第 ${k} 屆：沒有衛冕的開場或結果`);
      out.push(cupTitleOf(D)); ok(xyS().riv.jw.r === 'w' && xyS().riv.jw.w === k, '宿敵的交手沒記'); t2Next();
    }
    ok(out.join() === '酒王,二連酒王,三連酒王,三連酒王,五連酒王', '稱號 ' + out);
    const c = t2Play('jw', false); ok(c.place > 1 && xyS().st.jw === 0 && c.tk === 4, '輸了連冠沒斷'); t2Next();
    ok(xyTier('jw') === 4 && cupNew(D, 99).tk === 4, '輸了降階'); ok(cupGo('jw', 'post').df === 0, '輸了還算衛冕');
    return { fail, out: { title: out, riv: xyS().riv.jw } };
  });

  await run('宿敵', () => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }; S.cup = {}; cupS();
    const G = { jw: ['guandao', 26, 26, 19], cb_jd: ['zhenbei', 45, 30, 16], cdsj: ['zhendong', 41, 50, 18] };
    for (const id of CUP_IDS) {
      const R = XY_RIV[id], f = xyRiv(CUP[id]), a = R.at ? [R.at[0], R.at[1] + 1, R.at[2] + 1, 11] : G[id]; for (const k of 'wln') ok(R[k].length >= 3 && new Set(R[k]).size === R[k].length, id + ' 話不夠三句');
      S.t = 1440 * 46 + a[3] * 60; gotoMap(a[0], a[1], a[2]); mapTick({}); const e = S.ents.find(q => q.def === f.id); ok(e, `${f.n}平日不在${a[0]}`); if (!e) continue;
      const day0 = e.xyR; for (const k of 'wln') { xyS().riv[id] = { r: k, w: 0, l: 0, d: 0 }; interactPanel(e); ok(HEAD && R[k].includes(HEAD.line), `${id} 撞他沒提上一屆（${k}）：${HEAD && HEAD.line}`); headClose(); }
      xyS().riv[id] = { r: 'd', w: 0, l: 0, d: 1 }; interactPanel(e); ok(HEAD && XY_DRAW.includes(HEAD.line), id + ' 平手沒話'); headClose();
      if (day0) { S.t += 12 * 60; mapTick({}); ok(!S.ents.some(q => q.def === f.id), f.n + '夜裡還站著'); }
    }
    // 比賽日不會站在鎮上、也不會有兩個
    gotoMap('guandao', 60, 40); cupGo('yz', 0); mapTick({}); mapTick({}); ok(S.ents.filter(e => e.def === 'cup_yz_f2').length === 1 && S.ents.find(e => e.def === 'cup_yz_f2').cupC, '比賽日宿敵不在場邊或有兩個');
    gotoMap('wild', 93, 24); ok(!S.ents.some(e => e.xyR), '換了圖還帶著');
    return { fail, out };
  });

  await run('年度榜', () => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }; S.cup = {}; cupS(); const Y = flYear(S.t) + 1, YD = 1440 * 120; S.t = Y * YD + 600; mapTick({}); xyS().py = Y - 1; xyS().yrs = [];
    cupGo('yz', 'post'); mapTick({}); xyS().res[Y] = xyS().res[Y] || {};
    // 你的名次直接記三場：冠、亞、棄權
    const R = xyS().res[Y]; R.jw = [['me', 1], ['cup_xy_t0', 2]]; R.dw = [['me', 2], ['cup_dw_f0', 1], ['cup_xy_t0', 5]]; R.cb_cy = [['me', 0], ['cup_cb_cy_f0', 1]]; delete R.yz;
    const T = Object.fromEntries(xyTally(Y).map(t => [t[0], t[1]])); ok(T.me === 16 && T.cup_xy_t0 === 7 && T.cup_dw_f0 === 10, '加總不對 ' + JSON.stringify(T));
    S.t = Y * YD + 116 * 1440 + 600; mapTick({}); ok(xyS().py === Y - 1, '還沒冬末就公布了');
    let full = null; const T0 = xyTally; xyTally = (y) => { if (y === Y && xyS().res[y]) full = JSON.parse(JSON.stringify(xyS().res[y])); return T0(y); };
    const g = P.gold, n0 = S.log.length; S.t += 1440; mapTick({}); xyTally = T0; const X = xyS(), t = X.top; ok(X.py === Y && t && t.y === Y && t.L.length === 10, '冬末沒公布前十');
    ok(full && CUP_IDS.every(id => full[id] && full[id].length), '沒跑到的屆沒有補跑');
    // 榜上每一個人的分數從各屆名次重算
    const PT = { 1: 10, 2: 6, 3: 4, 4: 3 }; for (const [w, p] of t.L) { let q = 0; for (const id in full) for (const [v, k] of full[id]) if (v === w && k > 0) q += PT[k] || 1; ok(q === p, `${w} 榜上 ${p}、重算 ${q}`); }
    ok(t.L.every((r, i) => !i || r[1] <= t.L[i - 1][1]), '沒照分數排'); const k = t.L.findIndex(r => r[0] === 'me') + 1; out.top = t.L.map(r => xyName(r[0]) + r[1]); out.k = k;
    ok(X.yrs.length === 1 && X.yrs[0][1] === k && X.yrs[0][2] === 16, '歷年名次沒記 ' + JSON.stringify(X.yrs)); ok(k && k <= 3 ? P.gold - g === XY_N.gold[k - 1] && X.yt.n === XY_N.title[k - 1] && (countItem('xy_t_year') || homeFurnOwned()) : !X.yt, '前三的獎不對');
    ok(S.log.some(l => /年度榜/.test(l.t)), '訊息列沒說'); gotoMap('ganyuan', 60, 50); if (X.yt) ok(cupCall() === X.yt.n && chRepHTML().includes(X.yt.n), '一年的稱號沒叫');
    gotoMap('guandao', 26, 33); boardPanel(); ok(panelEl.querySelectorAll('.xynote .gc').length === 10, '告示牌上沒有前十'); closePanel();
    S.t += 1440 * 13; mapTick({}); boardPanel(); ok(!panelEl.querySelector('.xynote'), '告示一直沒撤'); closePanel();
    S.t = (Y + 1) * YD + 118 * 1440; mapTick({}); ok(xyS().yrs.length === 2 && !xyS().yt, '下一年沒接著公布或稱號沒到期'); ok(Object.keys(xyS().res).length === 0, '公布過的還留著');
    return { fail, out };
  });

  await run('舊存檔', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; S.t = 120 * 1440 * 5 + 600;
    S.cup = { cur: {}, hist: [{ id: 'jw', y: 2, place: 3 }, { id: 'jw', y: 3, place: 1 }, { id: 'jw', y: 4, place: 1 }, { id: 'yz', y: 4, place: 5 }], won: { jw: 2, dw: 6 } };
    const s = serialize(); ok(!JSON.parse(s).cup || !JSON.parse(s).cup.xy, '還沒用到就建'); mapTick({});
    ok(xyTier('jw') === 2 && xyTier('dw') === 4 && xyTier('yz') === 0, '階沒照奪冠紀錄'); ok(xyS().st.jw === 2 && cupTitleOf(CUP.jw) === '二連酒王', '連冠沒數回來'); ok(!xyS().yrs.length, '一讀檔就公布去年的榜');
    // 比到一半的舊檔：沒有 tk、名單是舊的
    let c = cupGo('yz', 'post'); c.F = [6, 3, 1, 4, 5, 0, 7, 2]; delete c.tk; delete c.df; delete c.nw; cupGo('yz', 'day'); S.t += 1440; mapTick({}); ok(!S.cup.cur.yz && xyS().res[5].yz.length === 8, '比到一半的舊檔走不完');
    S.cup = undefined; mapTick({}); ok(CUP_IDS.every(id => xyTier(id) === 0), '沒有大賽紀錄的舊檔'); facPanel('cup'); ok(/奪冠 0 次/.test(panelEl.textContent), '空的大賽錄打不開'); closePanel();
    return { fail };
  });

  await run('大賽錄', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; S.cup = { cur: {}, won: { dw: 2 }, hist: [] }; for (let y = 0; y < 3; y++) S.cup.hist.push({ id: 'dw', y, place: [4, 1, 1][y] }, { id: 'cnsr', y, place: 0 });
    xyS().riv.dw = { r: 'w', w: 2, l: 1, d: 0 }; xyS().yrs = [[1, 2, 23]];
    facPanel('cup'); const tx = () => panelEl.querySelector('.tx').textContent; panelEl.querySelector('[data-arg="dw"]').click();
    for (const w of ['銀牙老六', '3 屆', '第 1 名', '2 次，正連冠 2 屆', '2 勝 1 敗', '強 2 階']) ok(tx().includes(w), '賭王會那一格沒寫 ' + w);
    panelEl.querySelector('[data-arg="cnsr"]').click(); ok(tx().includes('棄權') && tx().includes('還沒有名次'), '棄權的寫錯'); panelEl.querySelector('[data-arg="cdfc"]').click(); ok(tx().includes('押冠軍'), '飛車會沒寫押注');
    panelEl.querySelector('[data-arg="year"]').click(); ok(tx().includes('第 2 年 第 2 名（23 分）'), '歷年名次沒寫 ' + tx()); closePanel();
    ok(helpPages().find(q => q[0] === '大賽')[1].includes('年度積分榜'), '說明頁沒寫');
    gotoMap('guandao', 25, 34); S.t = 1440 * (120 * 3 + 70) + 660; S.ents = S.ents.filter(e => e.k !== 'mon'); mapTick({}); UI.refresh(); return { fail };
  });
  // 真的按鍵：走上去撞銀牙老六、Esc、J、點到大賽錄
  await p.waitForTimeout(300); await p.evaluate(() => { const e = S.ents.find(q => q.def === 'cup_dw_f0'); P.x = e.x; P.y = e.y + 2; S.ents = S.ents.filter(q => q === e || Math.abs(q.x - e.x) + Math.abs(q.y - e.y) > 3); });
  for (let i = 0; i < 4 && !(await p.evaluate(() => !!HEAD && HEAD.e && HEAD.e.def === 'cup_dw_f0')); i++) { await p.keyboard.press('ArrowUp'); await p.waitForTimeout(350); }
  if (!(await p.evaluate(() => !!HEAD && XY_RIV.dw.w.includes(HEAD.line)))) fails.push('按鍵撞宿敵沒聽到那句話'); await p.screenshot({ path: SHOT + '/rival.png' });
  await p.keyboard.press('Escape'); await p.waitForTimeout(200); await p.keyboard.press('KeyJ'); await p.waitForTimeout(300);
  await p.click('.tabs button:has-text("大賽錄")'); await p.waitForTimeout(200); if (!(await p.isVisible('.xybk'))) fails.push('J 翻不到大賽錄'); await p.screenshot({ path: SHOT + '/book.png' });
  if (errs.length) fails.push('主控台錯誤 ' + errs.slice(0, 5).join(' | '));
  console.log(fails.length ? '失敗：\n' + fails.join('\n') : '大賽生涯 OK'); await b.close(); process.exit(fails.length ? 1 : 0);
})();
