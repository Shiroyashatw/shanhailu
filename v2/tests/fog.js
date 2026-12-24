// V2-8E 起霧：濃度隨時間升降、「起霧了」「霧散了」各一次、換圖與讀檔不重播、室內沒霧、遠處淡出的距離與名牌、晴天晨靄只在有水的圖、大霧的玩法、霧天的話
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.CHAT_OFF = 1; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const D = 40 * 1440; let from = D + 600, to = D + 720, kind = 'heavyfog';
    window.WX_FORCE = { wind: 0, dir: 'W', event: null };
    // 照時刻給天況：from–to 之間是霧
    const wh0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = (t) => (t >= from && t < to ? kind : 'clear');
    const said = (w) => S.log.filter(l => l.t === w).length, peace = () => { S.ents = S.ents.filter(e => e.k !== 'mon'); };
    const at = (t) => { S.t = t; WXT = -1; };
    peace(); P.x = 60; P.y = 56; P.sat = 100; P.fat = 0; P.hp = maxHp(); S.log.length = 0;

    // 1. 濃度：慢慢升、慢慢降；訊息各一次
    at(from - 5); const v = [];
    for (let i = 0; i < 80; i++) { passTime(2); v.push(+xeDens().toFixed(2)); }
    out.ramp = [v[0], v[5], v[10], v[20], v[65], v[70], v[79]];
    ok(v[0] === 0 && v[5] > .1 && v[10] > v[5] && v[20] === 1 && v[65] < 1 && v[65] > 0 && v[79] === 0, '濃度沒有慢慢升降 ' + out.ramp);
    ok(v.every((a, i) => !i || Math.abs(a - v[i - 1]) <= .09), '濃度有跳一大階的');
    ok(said('起霧了。') === 1 && said('霧散了。') === 1, `訊息不是各一次 ${said('起霧了。')}／${said('霧散了。')}`);

    // 2. 換圖、讀檔：直接是該有的濃度，不重播
    at(from + 60); S.log.length = 0; const s0 = xeDens(); gotoMap('fuzhao', 40, 40); peace(); passTime(2); out.map = [s0, xeDens()];
    ok(xeDens() >= 1, '換圖後濃度不對 ' + out.map); gotoMap('wild', 60, 56); peace(); at(from + 12); const d1 = xeDens(); ok(loadState(serialize()), '讀檔失敗'); peace(); WXT = -1; ok(xeDens() === d1 && d1 > .3 && d1 < 1, '讀檔後不是該有的濃度 ' + d1);
    passTime(2); ok(!said('起霧了。') && !said('霧散了。'), '換圖或讀檔重播了訊息');

    // 3. 看得多遠：薄霧 11、大霧 7、晴天不限；名牌跟著
    at(from + 60); const far = xeSight(); kind = 'fog'; WXT = -1; const thin = xeSight(); const mk = (dx) => ({ x: P.x + dx, y: P.y });
    ok(far === 7 && thin === 11, `看得清楚的距離不是 7／11：${far}／${thin}`); ok(seeVis(mk(11)) && !seeVis(mk(12)), '薄霧的名牌距離不對');
    kind = 'heavyfog'; WXT = -1; ok(seeVis(mk(7)) && !seeVis(mk(8)), '大霧的名牌距離不對'); at(from - 60); ok(xeSight() === Infinity && seeVis(mk(20)), '晴天不該限制距離');

    // 4. 遠處的白：越遠越濃，身邊是透明的
    const im = xeVeil(1), al = (d) => { const g = im.getContext('2d'), x = Math.round(VW / 2 + d * 16 / XE.BLOCK), q = g.getImageData(x, VH / 2 - 20, 1, 40).data; let s = 0; for (let i = 3; i < q.length; i += 4) s += q[i]; return s / 40 / 255; };
    out.veil = [0, 2, 7, 12].map(d => +al(d).toFixed(2)); ok(out.veil[0] < .05 && out.veil[1] < .15 && out.veil[2] > .3 && out.veil[3] > .7, '遠處泛白的濃淡不對 ' + out.veil);

    // 5. 室內沒有霧：霧那張畫布在自己待的屋裡是空的；地城濃度 0
    at(from + 60); const B0 = BLD[BIDX.hy_inn]; P.x = B0.x + 3; P.y = B0.y + 3; while (!passable(P.x, P.y)) P.x++; ANIM.clear(); draw(performance.now());
    { const g = XE_C.getContext('2d'), a = (x, y) => { const q = g.getImageData(x * 16 - camx, y * 16 - camy, 16, 16).data; let s = 0; for (let i = 3; i < q.length; i += 4) s += q[i]; return s; };
      ok(BIN[K(P.x, P.y)] >= 0 && a(P.x, P.y) === 0, '屋裡有霧'); let s = 0; for (let i = 0; i < XE_C.width; i += 16) s += g.getImageData(i, XE_C.height - 1, 1, 1).data[3]; ok(s > 0, '屋外沒霧'); }
    const was = MAPS.wild.out; MAPS.wild.out = 0; XE_K = ''; ok(xeDens() === 0, '室內圖有霧'); MAPS.wild.out = was; XE_K = '';

    // 6. 晴天的晨靄：春秋清晨、有水的圖才有
    const dawnAt = (m, day, h) => { if (mapId() !== m) gotoMap(m, 40, 40); peace(); at((day - 1) * 1440 + h * 60); draw(performance.now()); return xeDawn('clear'); };
    from = to = 0; out.dawn = { wild: dawnAt('wild', 15, 6), danhu: dawnAt('danhu', 15, 6), fuzhao: dawnAt('fuzhao', 75, 6), noon: dawnAt('danhu', 15, 9), summer: dawnAt('danhu', 45, 6), dry: dawnAt('zhennan', 15, 6) };
    ok(out.dawn.wild > 0 && out.dawn.danhu > 0 && out.dawn.fuzhao > 0, '有水的圖春秋清晨沒有晨靄 ' + JSON.stringify(out.dawn)); ok(!out.dawn.noon && !out.dawn.summer && !out.dawn.dry, '不該有晨靄的有了 ' + JSON.stringify(out.dawn));
    ok(xeDens() === 0, '晨靄算成了起霧');

    // 7. 玩法：大霧裡野獸看得近、差役與路人看得近
    gotoMap('wild', 60, 56); at(D + 660); const c0 = seeRange(); ok(!xeThick(), '晴天算成大霧'); SHL_TIME.weatherHere = wh0; window.WX_FORCE = { wind: 0, dir: 'W', event: null, kind: 'heavyfog' }; WXT = -1; xeThick();
    out.see = [c0, seeRange()]; ok(seeRange() < c0 && xeThick(), '大霧沒有縮短察覺距離 ' + out.see);
    { const o = [-1, 1].map(s => ({ x: P.x + s * 6, y: P.y })).filter(e => los(e.x, e.y, P.x, P.y)); ok(o.length && !o.some(sees), '大霧裡 6 格外還看得清你'); window.WX_FORCE = { wind: 0, event: null, kind: 'clear' }; ok(o.some(sees), '晴天 6 格應該看得見'); }

    // 8. 霧天的話：六座鎮每座霧、大霧都有，30 字內不重複
    const all = []; for (const m of ['wild', 'guandao', 'zhenxi', 'zhenbei', 'zhendong', 'zhennan']) { const L = (LN_REG[m]['wx.fog'] || []).concat(LN_REG[m]['wx.heavyfog'] || []); ok(L.length >= 6, m + ' 的霧天話不到 6 句'); all.push(...L); }
    ok(all.every(s => s.length <= 30) && new Set(all).size === all.length, '霧天的話太長或重複'); out.talk = all.length;
    return { fail, out };
  });
  console.log(JSON.stringify(r.out)); await b.close();
  if (r.fail.length || errs.length) { console.error('FAIL', r.fail, errs); process.exit(1); }
  console.log('ok fog');
})();
