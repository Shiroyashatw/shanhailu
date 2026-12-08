// V2-Z 歲時：季節市價、棉襖、冬天晚開、節慶（日期卡、休市、擺設、互動、隔天收掉）、獸潮、存讀檔、地城裡跨過節慶與獸潮
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    closePanel(); const out = {}, fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    const at = (s, d, h) => (s * 30 + d - 1) * 1440 + Math.round(h * 60);   // 第 1 年某季某日某時
    const keeper = (sh) => S.ents.find(e => e.k === 'npc' && DEF[e.def].shop === sh);
    const frame = () => draw(performance.now());
    const PR = SHL_DATA.SEASON.REGION.default.PRICE;

    // 1. 季節市價：藥（回春藥鋪的止血草）春 1、冬 1.1；皮（皮匠鋪收獸皮）春 1、冬 1.2。買賣同乘
    const ap = keeper('hy_apoth'), lt = keeper('hy_leather'), mk = keeper('hy_market');
    const buyAt = (t, e, id) => { S.t = t; return buyPrice(e, id); }, sellAt = (t, e, id) => { S.t = t; return sellPrice(e, { id, n: 1 }); };
    const list = (sh, id) => SHOPS[sh].stock.find(x => x[0] === id)[2], bb = priceBonus(), pm = (e) => PRICE_MULTS.reduce((m, f) => m * f(e), 1);
    for (const [s, name] of [[0, '春'], [3, '冬']]) {
      const t = at(s, 10, 10), mMed = PR.med[s], mPelt = PR.pelt[s], mFuel = PR.fuel[s];
      ok(Math.abs(seasonMult('herb_zx', t) - mMed) < 1e-9, '藥的倍率 ' + name);
      ok(buyAt(t, ap, 'herb_zx') === Math.max(1, Math.round(list('hy_apoth', 'herb_zx') / bb * mMed * pm(ap))), '藥買價 ' + name);
      ok(buyAt(t, mk, 'wood') === Math.max(1, Math.round(list('hy_market', 'wood') / bb * mFuel * pm(mk))), '柴買價 ' + name);
      ok(sellAt(t, lt, 'hide') === Math.max(1, Math.floor(ITEMS.hide.v * bb * 1.15 * mPelt)), '皮賣價 ' + name);
      out['price' + name] = { herbBuy: buyAt(t, ap, 'herb_zx'), woodBuy: buyAt(t, mk, 'wood'), hideSell: sellAt(t, lt, 'hide') };
    }
    ok(out.price冬.woodBuy > out.price春.woodBuy && out.price冬.hideSell > out.price春.hideSell, '冬天柴、皮沒有變貴');
    S.t = at(2, 27, 10); ok(Math.abs(seasonMult('hide') - (PR.pelt[2] + PR.pelt[3]) / 2) < 1e-9, '秋 27 日皮價沒取兩季平均');
    S.t = at(3, 10, 10); ok(seasonTag('wood').includes('冬貴'), '交易面板沒有冬貴的小字');

    // 2. 棉襖只在冬天上架；穿上後同樣條件寒意累積變慢
    S.t = at(1, 10, 7); restock(); ok(!S.shops.hy_market.some(x => x.id === 'cotton'), '夏天就有棉襖');
    S.t = at(3, 10, 7); restock(); const row = S.shops.hy_market.find(x => x.id === 'cotton');
    ok(row && row.n === 2 && buyPrice(mk, 'cotton') === Math.round(24 / bb * pm(mk)), '冬天沒有棉襖或價錢不對');
    S.t = at(3, 10, 23); P.x = 30; P.y = 30; SHL_TIME._force({ wx: 'clear' });
    const r0 = coldRate(); addItem('cotton', 1); equip('cotton'); const r1 = coldRate();
    ok(r1 === r0 - 1, `穿棉襖寒意沒少 ${r0} → ${r1}`); out.cold = [r0, r1]; SHL_TIME._force({});
    P.eq.chest = null; takeItems('cotton', 1);

    // 3. 鐵鋪冬天 08:00 才開，夏天 07:00
    ok(isOpen('hy_smith', at(1, 10, 7.5)) && !isOpen('hy_smith', at(3, 10, 7.5)) && isOpen('hy_smith', at(3, 10, 8)), '冬天營業時段沒變');

    // 4. 十二神祭・春（春 15 日）：日期卡、廣場擺設、鎮民聚過去、上供
    P.x = 83; P.y = 24 + 2; S.t = at(0, 15, 10); frame(); refreshHUD();
    out.date = $('c-date').textContent;
    ok(out.date.includes('十二神祭'), '日期卡沒節名');
    ok(OB[K(87, 24)] === O.FTABLE && OB[K(86, 27)] === O.FSTALL && LIGHTS.some(L => L.fest), '廣場沒擺設');
    ok(JSON.stringify(festAnchor(DEF.kid_1)) === '[0,83,25,4]' && festAnchor(DEF.np_qian) === null, '鎮民沒聚到廣場或店主離店');
    addItem('incense', 3); const inc0 = countItem('incense'), k0 = P.karma; P.x = 83; P.y = 23;
    interactObj(87, 24); hmEl.querySelector('[data-act="c"][data-arg="0"]').click();
    ok(countItem('incense') === inc0 - 1 && P.karma > k0 && festSt().did.f12_offer === day(), '上供沒效果');
    out.offer = { incense: countItem('incense'), karma: P.karma };
    interactObj(86, 27); const g0 = P.gold; hmEl.querySelector('[data-act="c"][data-arg="0"]').click();
    ok(P.gold < g0, '祭攤買不到東西'); closePanel();
    // 隔天收掉
    S.t = at(0, 16, 10); frame(); refreshHUD();
    ok(OB[K(87, 24)] !== O.FTABLE && !LIGHTS.some(L => L.fest) && !$('c-date').textContent.includes('十二神祭'), '隔天擺設沒收');

    // 窯神祭（冬 5 日）：鐵鋪休市不能買賣；隔天恢復
    S.t = at(3, 5, 10); const sm = keeper('hy_smith'); P.x = sm.x; P.y = sm.y + 1;
    out.kiln = canTrade(sm); ok(!isOpen('hy_smith') && out.kiln.includes('窯神祭') && buy(sm, 0, 1) !== '', '窯神祭鐵鋪照開');
    ok(isOpen('hy_market'), '窯神祭天星也休了');
    S.t = at(3, 6, 10); ok(isOpen('hy_smith') && canTrade(sm) === '', '窯神祭隔天鐵鋪沒恢復');
    // 歲除：冬 30 日 17:00 起所有店休到春 1 日 24:00，客棧照開
    S.t = at(3, 30, 18); ok(!isOpen('hy_market') && !isOpen('hy_apoth') && isOpen('hy_inn'), '歲除沒休市');
    S.t = at(4, 1, 12); ok(!isOpen('hy_market'), '春 1 日沒休市');
    S.t = at(4, 2, 9); ok(isOpen('hy_market'), '春 2 日沒開');

    // 5. 獸潮：窩的數量變多，結束後恢復
    const beasts = () => S.ents.filter(e => e.k === 'mon' && !e.dead && e.lair !== undefined && FOE[e.mon].beast).length;
    P.x = 83; P.y = 26; S.t = at(0, 20, 6); S.tide = { next: day(), start: 0, end: 0 }; const n0 = beasts();
    dawn(); out.tide = { before: n0, during: beasts(), date: (refreshHUD(), $('c-date').textContent) };
    ok(tideOn() && out.tide.during > n0 && out.tide.date.includes('獸潮'), '獸潮沒讓窩變多');
    ok(S.log.slice(-8).some(l => l.t.includes('獸潮來了')), '鎮上沒提醒獸潮');
    // 6. 存讀檔：獸潮與節慶狀態還在
    const js = serialize(); loadState(js); ok(tideOn(), '讀檔後獸潮不見了');
    S.t = at(0, 22, 6); dawn(); out.tide.after = beasts(); ok(!tideOn() && out.tide.after === n0 && S.tide.next > day(), '獸潮結束沒恢復');
    S.t = at(1, 15, 10); festSt().did.f12_offer = day(); loadState(serialize()); frame(); refreshHUD();
    ok(festSt().did.f12_offer === day() && $('c-date').textContent.includes('十二神祭・夏') && OB[K(87, 24)] === O.FTABLE, '讀檔後節慶狀態不對');

    // 7. 在地城裡跨過節慶日與獸潮：出來後狀態正確
    S.t = at(1, 25, 12); S.tide = { next: day() + 1, start: 0, end: 0 }; P.x = GY_MOUTH[0]; P.y = GY_MOUTH[1]; dunEnter(); closePanel();
    ok(!onWild(), '沒進到地城');
    S.t = at(2, 8, 12); frame();   // 秋 8 日山神祭；獸潮應該在夏 26 日開始、已經結束並排了下一次
    gotoMap('wild', GY_MOUTH[0], GY_MOUTH[1] + 1); frame(); refreshHUD();
    out.dun = { tide: S.tide, date: $('c-date').textContent, fork: OB[K(85, 54)] === O.FTABLE };
    ok(S.tide.start >= at(1, 26, 6) / 1440 + 1 && (S.tide.end ? S.tide.next <= S.tide.start : S.tide.next > day()) && beasts() === LAIRS.reduce((a, l) => a + (FOE[l.m].beast ? lairCap(l) : 0), 0) && tideOn() === (S.tide.end > 0), '地城裡錯過的獸潮沒補跑或窩的數量不對');   // 夏 26 日起的每一次都要補跑；最後一次的狀態與窩數一致
    ok(out.dun.date.includes('山神祭') && out.dun.fork && OB[K(87, 24)] !== O.FTABLE, '出地城後節慶擺設不對');
    out.fail = fail; return out;
  });
  console.log(JSON.stringify(r));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const bad = r.fail.length || errs.length;
  console.log(bad ? 'FAIL ' + JSON.stringify(r.fail) : 'OK');
  await b.close();
  process.exit(bad ? 1 : 0);
})();
