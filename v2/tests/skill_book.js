// V2-WC 書（SPEC-V2-SKILL 5.2）：書從登記表生、上架（13 個鋪子代號）、去處的字、讀懂／看不懂／之後自動讀通、同名的書、種子書退下、方子抄本、說明卡、鎮西書攤。
// 用法：node v2/tests/skill_book.js（截圖放 $SHOT，預設 /tmp/v2wc）
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const SHOT = process.env.SHOT || '/tmp/v2wc'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    const logs = (n) => S.log.slice(-(n || 6)).map(l => l.t).join('｜');
    // 假本事：每個鋪子代號一條（別人的登記檔合併前），一對同名的書，一條頂替種子《食單》
    const codes = Object.keys(WC_AT);
    ok(codes.length === 13, '鋪子代號不是 13 個');
    for (const c of codes) if (!SKT['wct_' + c]) skDef({ id: 'wct_' + c, prof: 'dao', lv: 20, n: '假本事' + c, d: '測試用。', way: 'book', bk: { n: '假書' + c, price: 77, at: [c], drop: '古墓寶箱' } });
    if (!SKT.wct_two1) { skDef({ id: 'wct_two1', prof: 'quan', lv: 0, n: '同名甲', d: '甲。', way: 'book', bk: { n: '同名書', price: 30, at: ['shutan'] } }); skDef({ id: 'wct_two2', prof: 'quan', lv: 10, n: '同名乙', d: '乙。', way: 'book', bk: { n: '同名書', price: 30, at: ['shutan'] } }); }
    if (!SKT.wct_shidan) skDef({ id: 'wct_shidan', prof: 'peng', lv: 15, n: '家常味', d: '自己做的熟食多飽一成。', way: 'book', bk: { n: '食單', price: 40, at: ['kezhan'] } });
    newGame(); closePanel(); P.gold = 2000;

    // 1. 生物品、D.book、上架、去處的字
    const shelf = (sh) => (S.shops[sh] || []).map(x => x.id);
    for (const c of codes) {
      const id = 'bk_wct_' + c, I = ITEMS[id], D = SKT['wct_' + c];
      ok(I && I.t === 'book' && I.n === '假書' + c && I.v === 77, '書沒生出來 ' + c);
      ok([].concat(D.book).includes(id), 'D.book 沒補 ' + c);
      const A = WC_AT[c];
      if (A.fest) ok(A.fest.every(v => FL_GOODS[v].some(g => g[0] === id)), '節攤沒上架');
      for (const sh of A.shops || []) ok(SHOPS[sh] && SHOPS[sh].stock.some(x => x[0] === id) && shelf(sh).includes(id), `沒上架 ${c} ${sh}`);
      ok(skLack(D.id).includes(`要讀《假書${c}》・${A.n}有賣・77 兩・古墓寶箱`), '去處的字不對 ' + skLack(D.id));
    }
    out.map = Object.fromEntries(codes.map(c => [c, (WC_AT[c].shops || []).map(sh => SHOPS[sh].n + (DEF[WC_NEW[sh] && WC_NEW[sh].who] ? '（' + DEF[WC_NEW[sh].who].n + '）' : '')).concat((WC_AT[c].fest || []).map(v => FL_STALL_N[v])).join('、')]));
    ok(DEF.gs_k1.shop === 'wc_guishi' && DEF.fz_mojin.shop === 'wc_faqiu', '鬼市、摸金頭沒有攤子');
    // 同名的書：只上架第一本；三本種子書都有人登記了（家常味、雨裡生火、採不傷根），種子那本退下、架上換成登記的
    ok(shelf('wc_shutan').includes('bk_wct_two1') && !shelf('wc_shutan').includes('bk_wct_two2'), '同名的書上架了兩本');
    ok(!shelf('hy_inn').some(x => /^bk_wc_/.test(x)) && shelf('hy_inn').includes('bk_peng_jia') && shelf('hy_inn').includes('bk_ying_yu') && shelf('hy_apoth').includes('bk_cai_gen') && !shelf('hy_apoth').includes('bk_wc_bencao'), '種子書上下架不對 ' + shelf('hy_inn'));
    ok(ITEMS.bk_wc_shidan && wcSkOf('bk_wc_shidan').includes(SKT.peng_jia), '種子書的物品沒留著、沒改教登記的那條');
    // 讀檔：架上補書
    S.shops.hy_inn = S.shops.hy_inn.filter(x => !/^bk_/.test(x.id)); const sv = serialize(); loadState(sv); ok(shelf('hy_inn').includes('bk_wct_kezhan'), '讀檔後架上沒補書');

    // 2. 看不懂：只花半個時辰，記進 P.skRead；說明卡
    P.prof.dao = { lv: 0, xp: 0 }; delete P.sk.wct_shutan; addItem('bk_wct_shutan', 1);
    let card = itemFx({ id: 'bk_wct_shutan', n: 1 });
    ok(card.includes('教〈假本事shutan〉（刀劍）') && card.includes('要刀劍 20 級・你現在 0 級——還看不懂（差 20 級）') && !card.includes('讀過'), '說明卡不對 ' + card);
    let t0 = S.t; useItem(P.inv.findIndex(x => x.id === 'bk_wct_shutan'));
    ok(S.t - t0 === WC_SKIM && !hasSk('wct_shutan') && P.skRead.bk_wct_shutan && /看不懂——刀劍還差 20 級/.test(logs()), '看不懂不對 ' + (S.t - t0) + logs());
    ok(/讀過，還看不懂/.test(skLack('wct_shutan')), 'skLack 沒寫讀過看不懂');
    // 3. 熟練到了：身上有書就自動讀通，第一次讀通給一筆經驗
    let n = 0; while (profLv('dao') < 20 && n++ < 3000) gainProf('dao', 3);
    ok(hasSk('wct_shutan') && /讀通了：〈假本事shutan〉/.test(S.log.map(l => l.t).join('｜')) && P.bkDone['假書shutan'], '熟練到了沒自動讀通 ' + logs());
    ok(countItem('bk_wct_shutan') === 1 && itemFx({ id: 'bk_wct_shutan', n: 1 }).includes('已經學會') && itemFx({ id: 'bk_wct_shutan', n: 1 }).includes('讀過'), '讀通後書沒留著或卡上沒寫讀過');
    // 書不在身上：不自動讀通
    delete P.sk.wct_shidan; P.prof.peng = { lv: 0, xp: 0 }; addItem('bk_wc_shidan', 1); useItem(P.inv.findIndex(x => x.id === 'bk_wc_shidan'));
    ok(P.skRead.bk_wct_shidan && P.skRead.bk_wc_shidan, '同名的書沒一起記讀過');
    takeItems('bk_wc_shidan', 1); n = 0; while (profLv('peng') < 15 && n++ < 3000) gainProf('peng', 3);
    ok(!hasSk('wct_shidan'), '書不在身上也讀通了');

    // 4. 熟練夠：兩個時辰、學會、經驗、書留著；同名的書一次教兩條（夠的那條），乙之後自動
    delete P.sk.wct_two1; delete P.sk.wct_two2; P.prof.quan = { lv: 0, xp: 0 }; addItem('bk_wct_two2', 1);
    const xp0 = P.prof.quan.xp + P.prof.quan.lv * 100; t0 = S.t; useItem(P.inv.findIndex(x => x.id === 'bk_wct_two2'));
    ok(S.t - t0 === WC_READ && hasSk('wct_two1') && !hasSk('wct_two2') && /讀通了《同名書》：〈同名甲〉/.test(logs()), '讀懂不對 ' + (S.t - t0) + logs());
    ok(P.prof.quan.xp + P.prof.quan.lv * 100 > xp0 && countItem('bk_wct_two2') === 1, '第一次讀通沒給經驗或書不見了');
    n = 0; while (profLv('quan') < 10 && n++ < 3000) gainProf('quan', 3); ok(hasSk('wct_two2'), '同名書的乙沒自動讀通');
    useItem(P.inv.findIndex(x => x.id === 'bk_wct_two2')); ok(/都會了/.test(logs(1)), '全會了還在讀');

    // 5. 方子抄本：讀了學會那張方子；會了的說會了
    P.learned = (P.learned || []).filter(x => x !== 'r_qh'); addItem('rx_r_qh', 1);
    ok(ITEMS.rx_r_qh.t === 'book' && /還不會/.test(itemFx({ id: 'rx_r_qh', n: 1 })), '抄本不是書');
    useItem(P.inv.findIndex(x => x.id === 'rx_r_qh'));
    ok(P.learned.includes('r_qh') && countItem('rx_r_qh') === 1 && /方子記熟了/.test(logs()), '抄本沒學會方子 ' + logs());
    useItem(P.inv.findIndex(x => x.id === 'rx_r_qh')); ok(/這張方子你會了/.test(logs(1)) && /會了/.test(itemFx({ id: 'rx_r_qh', n: 1 })), '抄本重讀不對');
    // 6. 殘卷照舊能讀，說明卡同一個樣子
    delete P.sk.beng; P.skills = (P.skills || []).filter(k => k !== 'beng'); addItem('scroll_beng', 1);
    ok(/教〈崩岩擊〉（斧錘）/.test(itemFx({ id: 'scroll_beng', n: 1 })), '殘卷的卡不對');
    useItem(P.inv.findIndex(x => x.id === 'scroll_beng')); ok(hasSk('beng'), '殘卷讀不了');
    // 7. 種子書（舊檔留下的那本）：讀了教登記的那條
    delete P.sk.ying_yu; P.prof.ying = { lv: 35, xp: 0 }; addItem('bk_wc_xinglv', 1); ok(/雨裡生火/.test(itemFx({ id: 'bk_wc_xinglv', n: 1 })), '種子書的卡不對 ' + itemFx({ id: 'bk_wc_xinglv', n: 1 }));
    useItem(P.inv.findIndex(x => x.id === 'bk_wc_xinglv')); ok(hasSk('ying_yu'), '種子書讀了沒學會');
    // 8. 存檔欄位
    delete P.bkDone; skFix(); ok(P.bkDone && typeof P.bkDone === 'object', '舊檔沒補 P.bkDone');
    out.fail = fail; return out;
  });
  console.log(JSON.stringify(r.map, null, 1));

  // 9. 鎮西書攤：攤、攤主、交易面板、書的說明卡
  const R2 = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); outBack(S.t); exitGo(MAPS.guandao.exits.find(e => e.to === 'zhenxi')); outBack(S.t);
    S.t = day() * 1440 + 10 * 60; npcSync();
    const man = S.ents.find(e => e.def === 'wc_shutan');
    ok(OB[K(...WC_STALL)] === O.WC_SHUTAN && man, '書攤或攤主不在');
    man.x = WC_MAN[0]; man.y = WC_MAN[1]; P.x = WC_MAN[0] + 1; P.y = WC_MAN[1]; P.gold = 500; UI.refresh();
    ok(!canTrade(man), '書攤不能買賣 ' + canTrade(man));
    const i = S.shops.wc_shutan.findIndex(x => x.id === 'bk_wct_shutan'); ok(i >= 0, '書攤沒有書');
    const g0 = P.gold; ok(buy(man, i, 1) === '' && P.gold < g0, '書攤買不了書');
    ok(sellPrice(man, P.inv.find(x => x.id === 'rx_r_qh')) > 0, '書攤不收抄本');
    tradePanel(man); return fail;
  });
  await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}/wc_book_stall_trade.png` });
  const cell = await p.$('.panel .grid .gc[data-arg="b2"]'); if (cell) { await cell.hover(); await p.waitForTimeout(250); await p.screenshot({ path: `${SHOT}/wc_book_card.png` }); }
  await p.evaluate(() => { closePanel(); P.y = WC_MAN[1] + 1; P.x = WC_MAN[0]; UI.refresh(); });
  await p.waitForTimeout(400); await p.screenshot({ path: `${SHOT}/wc_book_stall.png` });

  const fail = r.fail.concat(R2);
  if (errs.length) fail.push('頁面錯誤：' + errs.join(' / '));
  if (fail.length) { console.log('失敗：\n' + fail.join('\n')); process.exitCode = 1; } else console.log('skill_book：全部通過');
  await b.close();
})();
