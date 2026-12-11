// 各大區的事（revt.js）：排程只看種子與日期、不重疊、各區錯開；狀態牌、打聽、天下圖記號；遠方的圖不過灰窯的節
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; headClose(); closePanel();
    // 測試自己登記三件（真的事件由各區的檔登記；這裡不靠它們）
    REVT.t_a = { n: '甲事', region: 'beishan', maps: ['danhu'], len: 3, what: '牆外有動靜，烽燧點了三夜。', rumor: '冰牆告急' };
    REVT.t_b = { n: '乙事', region: 'beishan', maps: ['danhu', 'zhenbei'], len: 5, season: [3], tag: (e) => '乙事第 ' + e.day + ' 天', what: '糧車沒到。' };
    REVT.t_c = { n: '丙事', region: 'nanshan', maps: ['qingqiu'], len: 2, what: '果林鬧蟲。' };
    // 排程用兩個測試專用的假區算（真的區裡已經有各區自己登記的事，混在一起算不準）
    REVT.t_s1 = { n: '排一', region: 'tst1', maps: [], len: 3 }; REVT.t_s2 = { n: '排二', region: 'tst1', maps: [], len: 5, season: [3] }; REVT.t_s3 = { n: '排三', region: 'tst2', maps: [], len: 2 };
    const days = { beishan: [], nanshan: [] }; let seen = new Set();
    for (let d = 1; d <= 480; d++) { const a = revtAt('tst1', d), c = revtAt('tst2', d); if (a) { days.beishan.push(d); seen.add(a.id); ok(a.day >= 1 && a.day <= REVT[a.id].len && a.left === a.end - d, '第幾天算錯 ' + d);
      ok(!REVT[a.id].season || REVT[a.id].season.includes(SHL_TIME.seasonOf((a.start - 1) * 1440)), '季節不對 ' + a.id + ' ' + a.start); } if (c) days.nanshan.push(d); }
    ok(days.beishan.length > 60 && days.beishan.length < 240 && days.nanshan.length > 30, '一年多下來事件太少或太多 ' + [days.beishan.length, days.nanshan.length]);
    ok(seen.has('t_s1') && seen.has('t_s2'), '兩件都要排到 ' + [...seen]);
    ok(!revtAt('tst1', 1) && !revtAt('tst1', 3), '開局頭三天不該有事');
    ok(JSON.stringify(revtAt('tst1', days.beishan[5])) === JSON.stringify(revtAt('tst1', days.beishan[5])), '排程不穩');
    const s0 = S.seed; S.seed = (s0 ^ 0x5bd1e995) >>> 0; const other = []; for (let d = 1; d <= 480; d++) if (revtAt('tst1', d)) other.push(d); S.seed = s0;
    ok(other.join() !== days.beishan.join(), '換種子排程沒變');
    ok(!revtAt('tst9', 100) && !revtOn('nope'), '沒登記的區與代號要回 null');
    delete REVT.t_s1; delete REVT.t_s2; delete REVT.t_s3;
    // 強制：甲事第 2 天
    window.REVT_FORCE = { id: 't_a', day: 2 }; const e = revtOn('t_a');
    ok(e && e.day === 2 && e.left === 2 && !revtOn('t_b') && revtOfMap('danhu') && !revtOfMap('zhenbei'), '強制甲事不對 ' + JSON.stringify(e));
    const news = tcNews(S.ents.find(x => x.k === 'npc')).map(x => x.t).join('');
    ok(/聽說北山那邊冰牆告急/.test(news), '在西山打聽不到北山的事：' + news);
    ok(wmMarks('danhu').length === 1 && wmMarks('danhu')[0].t === '事' && !wmMarks('zhenbei').length, '天下圖記號不對');
    S.maps = S.maps || {}; gotoMap('danhu', ...MAPS.danhu.entry || [56, 70]); ok(/這一帶：甲事，還有 2 天/.test(stirTags()), '狀態牌沒寫：' + stirTags());
    ok(/牆外有動靜/.test(tcNews(S.ents.find(x => x.k === 'npc') || {}).map(x => x.t).join('')), '在北山打聽不到本地的事');
    ok(festTown() === 'none', '單狐不該照灰窯的節曆：' + festTown());
    window.REVT_FORCE = { id: 't_b', day: 5 }; ok(/乙事第 5 天，今天過去/.test(stirTags()), '自訂的牌子字不對：' + stirTags());
    window.REVT_FORCE = null; mapPanel(1); const note = panelEl.querySelector('.note').textContent; closePanel();
    delete REVT.t_a; delete REVT.t_b; delete REVT.t_c;
    return { fail, n: days.beishan.length, m: days.nanshan.length, note: note.slice(0, 60) };
  });
  console.log(JSON.stringify(r)); console.log('ERRS', JSON.stringify(errs.slice(0, 6)));
  const fail = r.fail.concat(errs); console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'revt ok'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
