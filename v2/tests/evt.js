// V2-HA 大事件框架：測試環境預設不隨機開、EVT_RAND 才擲、EVT_OFF、大會期間不開、一次一件、階段推進、結束後 20 日空檔、
// evtBusy / evtLog、傳聞每階段一條、狀態牌、「大事」頁（門派仍是最後一頁）、存讀檔補預設
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const fail = await p.evaluate(() => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); };
    closePanel(); tyS();   // ties.js 的 tyRecFill 沒先建 S.ties，跳很多天碰上選舉會炸（不是這裡的事）
    const rest = () => { P.fat = 0; P.sat = 100; P.hp = maxHp(); };
    // 跳到第 d 天清晨之後（讓 dawn 跑）
    const go = (d) => { rest(); S.t = (d - 1) * 1440 + 354; passTime(8, { safe: 1 }); rest(); };
    // 測試用的小事件：兩個階段各 2 天；只在 TST_ROLL 時擲中
    const seen = { enter: [], day: 0 };
    const R0 = {}; for (const k in EVT_DEFS) { R0[k] = EVT_DEFS[k].roll; EVT_DEFS[k].roll = () => null; }   // 只擲測試用的小事件（V2-SB 加了春汛、旱年、獸王）
    EVT_DEFS.tst = { n: '試驗', stages: [{ k: 'a', n: '甲', days: 2 }, { k: 'b', n: '乙', days: 2 }],
      roll: () => window.TST_ROLL ? 'duyin' : null, start() {}, enter: (ev, i) => seen.enter.push(i), day: () => seen.day++,
      end: (ev) => ({ res: 'held', name: '平', line: `${TW_NAME[ev.town]}試驗止。` }),
      towns: (ev) => [ev.town], tag: (ev) => `試驗・${evtStage(ev).n}`, what: () => '試驗', rumor: (ev) => `試驗${evtStage(ev).n}`, notice: () => null, view: () => '<p>試驗頁</p>' };
    window.TST_ROLL = 1;
    // ACT_FAST：擲中了也不開
    let d = Math.max(day(), EVT_FIRST); go(d + 3); ok(!evtNow(), 'ACT_FAST 下隨機開了大事');   // 第 37 批 7M：頭七天不擲
    ok(S.evt && Array.isArray(S.evt.hist) && S.evt.day === day(), 'S.evt 沒建好');
    // EVT_OFF 蓋過 EVT_RAND
    window.EVT_RAND = 1; window.EVT_OFF = 1; go(day() + 1); ok(!evtNow(), 'EVT_OFF 沒擋住');
    window.EVT_OFF = 0;
    // 大會期間不開
    const tour0 = window.tournOn; window.tournOn = () => true; go(day() + 1); ok(!evtNow(), '大會期間開了大事');
    if (tour0) window.tournOn = tour0; else delete window.tournOn;
    // EVT_RAND：開一件
    go(day() + 1); const e = evtNow(); ok(e && e.key === 'tst' && e.town === 'duyin' && e.st === 0 && seen.enter[0] === 0, '打開隨機沒開 ' + JSON.stringify(e));
    ok(evtBusy('duyin') && !evtBusy('huiyao') && evtBusy(), 'evtBusy 不對');
    ok(stirTags().includes('大事：試驗・甲'), '狀態牌沒有大事');
    // 傳聞：同一階段只一條
    const r1 = rumorNew(), r2 = rumorNew(); ok(r1 && r1.kind === 'evt' && r1.text === '試驗甲' && !(r2 && r2.kind === 'evt'), '傳聞不是每階段一條');
    // 一次一件
    ok(evtStart('tst', 'huiyao') === null && evtNow() === e, '同時開了兩件');
    // evtLog 記下且上日誌；cls false 只記不印
    evtLog('測試一行'); evtLog('只記', false); ok(S.evt.log[0].t === '只記' && S.evt.log[1].t === '測試一行', 'evtLog 沒記');
    // 「大事」頁
    facPanel('evt'); ok(PANEL && PANEL.fac && FAC_TABS[PANEL.pg] === '大事' && document.querySelector('#panel, .panel') && document.body.innerHTML.includes('試驗頁'), '大事頁沒開');
    ok(!FAC_TABS.includes('門派') || FAC_TABS[FAC_TABS.length - 1] === '門派', '門派不是最後一頁');
    closePanel();
    // 階段推進：2 天後進乙，再 2 天結束
    const d0 = e.born; go(d0 + 2); ok(e.st === 1 && seen.enter[1] === 1, '沒進第二階段');
    const r3 = rumorNew(); ok(r3 && r3.text === '試驗乙', '換階段沒有新傳聞');
    go(d0 + 4); ok(!evtNow() && S.evt.hist[0].key === 'tst' && S.evt.hist[0].d1 === d0 + 4 && S.evt.gap === d0 + 4 + EVT_GAP, '結束沒記或空檔不對 ' + JSON.stringify(S.evt.hist[0]) + S.evt.gap);
    ok(seen.day >= 3, '每天的 day() 沒跑');
    // 空檔內不開，過了才開
    go(d0 + 4 + EVT_GAP - 1); ok(!evtNow(), '空檔內開了大事');
    go(d0 + 4 + EVT_GAP); ok(evtNow() && evtNow().key === 'tst', '空檔過了沒開');
    // 存讀檔：舊檔沒有 S.evt 也能補上；有事件的檔讀回來接著跑
    const s1 = serialize(); loadState(s1); ok(evtNow() && evtNow().key === 'tst', '讀檔後事件不見');
    const o = JSON.parse(s1); delete o.evt; loadState(o); ok(!evtNow(), '舊檔讀進來有事件');
    window.TST_ROLL = 0; go(day() + 1); ok(S.evt && S.evt.day === day() && Array.isArray(S.evt.log), '舊檔沒補 S.evt 預設');
    ok(S.v === 3, '存檔版本變了');
    delete EVT_DEFS.tst; for (const k in R0) EVT_DEFS[k].roll = R0[k]; window.EVT_RAND = 0;
    return F;
  });
  const all = fail.concat(errs);
  if (all.length) { console.log('FAIL evt\n' + all.join('\n')); await b.close(); process.exit(1); }
  console.log('PASS evt'); await b.close();
})();
