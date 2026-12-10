// V2-Y 生計行會：加入、差事、升階、好處、師承（祝、版型、良樣）、兼任、退會、存讀檔、面板。用法：node v2/tests/guild.js
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); P.gold = 500;
    const npc = (id) => S.ents.find(e => e.def === id);
    const nextDay = () => { S.t += 1440; };
    // 交幾天的供料差事，直到聲望到 n（每天看兩張，挑供料的接、補齊、交差）
    const grind = (f, rep) => { for (let i = 0; i < 60 && gd(f).rep < rep; i++, nextDay()) for (const j of guildOffers(f)) if (j.kind === 'supply' && !guildTake(f, j.id)) { addItem(j.item, j.n); ok(guildTurnIn(f, j.id) === '', '交差失敗 ' + lastLog()); } };

    // 1. 沒入會：沒有 P.guild 也不會壞；條件不夠不能入；夠了能入、扣掉入會的東西
    ok(guildRank('xuanhu') === -1 && guildIn().length === 0, '開局不該在任何行會');
    ok(guildJoin('xuanhu').includes('還差') && guildRank('xuanhu') === -1, '止血草不夠也能入懸壺社');
    addItem('herb_zx', 7); ok(guildJoin('xuanhu') === '' && guildRank('xuanhu') === 0 && countItem('herb_zx') === 1, '交了止血草 ×6 沒入成懸壺社');
    ok(gd('xuanhu').since === day() && guildRankName('xuanhu', 0) === '採藥人', '入會日或階名不對');

    // 2. 差事：每天兩張、同一天一樣；領一張供料，交差拿銀兩與聲望；不夠不能交；同時上限 2 張；逾期作廢
    const o1 = guildOffers('xuanhu'); ok(o1.length === 2 && JSON.stringify(o1) === JSON.stringify(guildOffers('xuanhu')), '每天的差事應固定兩張');
    let sj = null; for (let i = 0; i < 20 && !sj; i++) { sj = guildOffers('xuanhu').find(j => j.kind === 'supply'); if (!sj) nextDay(); }
    ok(sj && guildTake('xuanhu', sj.id) === '', '接不下供料差事');
    ok(guildTake('xuanhu', sj.id) !== '', '同一張差事接了兩次');
    takeItems(sj.item, 99); ok(guildTurnIn('xuanhu', sj.id).includes('還差'), '東西不夠也能交差');
    addItem(sj.item, sj.n); const g0 = P.gold, want = Math.round(SHL_DATA.PRICES.huiyao[sj.item] * sj.n * 1.4) + 4;
    ok(guildTurnIn('xuanhu', sj.id) === '' && P.gold - g0 === want && countItem(sj.item) === 0 && gd('xuanhu').rep > 0, `供料報酬不對：得 ${P.gold - g0}、應 ${want}`);
    out.supply = { item: sj.item, n: sj.n, pay: want, rep: gd('xuanhu').rep };
    ok(!S.quests.some(q => q.title === sj.title), '差事不該上委託榜');
    // 逾期
    let ej = null; for (let i = 0; i < 20 && !ej; i++) { nextDay(); ej = guildOffers('xuanhu').find(j => j.kind === 'supply'); }
    guildTake('xuanhu', ej.id); S.t += 1440 * 4; guildExpire(); ok(!gd('xuanhu').jobs.length, '逾期的差事沒作廢');

    // 3. 訂製只收自己做的：店裡買的不算；在藥鋪的藥爐煉出來的算
    const bz = npc('np_baizhu'); S.t = Math.floor(S.t / 1440) * 1440 + 600; bz.x = 66; bz.y = 33; bz.st = 'n'; bz._path = null;
    addItem('herb_zx', 2); const c = craftNew('yao', 'hy_apoth'); craftFill(c, 'r_hp'); craftMake(c);
    out.made = (P.made || {}).pot_hp; ok(out.made >= 1, '自己煉的金創藥水沒記下來 ' + lastLog());
    addItem('pot_hp', 3); ok(madeOf('pot_hp') === out.made, '買來的也算成自己做的');

    // 4. 升階：聲望、功績（訂製交 10 份）、煉藥熟練 10 都到了才升；升社徒時教止血散、祛瘴丸
    grind('xuanhu', 12); out.repDays = day(); ok(gd('xuanhu').rep >= 12, '供料做不到聲望 12');
    ok(rankWhy('xuanhu').includes('功績'), '功績沒做也能升');
    gd('xuanhu').n.order = 10; P.prof.yao.lv = 9; ok(rankWhy('xuanhu').includes('煉藥'), '煉藥不到 10 也能升');
    P.prof.yao.lv = 10; ok(guildRankUp('xuanhu') === '' && guildRank('xuanhu') === 1, '條件都到了還升不了 ' + rankWhy('xuanhu'));
    ok(S.log.slice(-3).some(m => m.t.includes('升為懸壺社的社徒')) && learned().includes('r_zx') && learned().includes('r_zhang'), '升階沒有訊息或沒教方子');
    ok(rankWhy('xuanhu').includes('在會'), '升藥師應該要在會 30 日');

    // 5. 好處：懸壺社社徒在藥鋪買九折、收藥材 +15%、看診半價
    const buyNow = (e, id) => buyPrice(e, id);
    gd('xuanhu').rank = -1; const pb = buyNow(bz, 'pot_hp'), ps = sellPrice(bz, { id: 'herb_zx', n: 1 });
    gd('xuanhu').rank = 1; const pb2 = buyNow(bz, 'pot_hp'), ps2 = sellPrice(bz, { id: 'herb_zx', n: 1 });
    out.xuanhu = { buy: [pb, pb2], sell: [ps, ps2] }; ok(pb2 < pb, '懸壺社買價沒打折 ' + JSON.stringify(out.xuanhu));
    ok(sellPrice(bz, { id: 'vine_du', n: 1 }) > Math.floor(4 * priceBonus() * 1.15), '懸壺社收購藥材沒加價');
    sickFix(); P.sick.cur = { fenghan: { sev: 'light', day: day() } }; out.diag = sickFee(); ok(out.diag === 4, '社徒看診應半價 4 兩，得 ' + out.diag);
    P.sick.cur = {};

    // 6. 兼任：同時入窯幫；窯幫好處：鐵鋪收礦 +10%；窯頭挖礦疲累 −20%
    const sg = npc('np_shigan');
    const ore0 = sellPrice(sg, { id: 'ore_cu', n: 1 });
    addItem('ore_fe', 6); ok(guildJoin('yaobang') === '' && guildIn().length === 2, '不能兼任窯幫');
    ok(sellPrice(sg, { id: 'ore_cu', n: 1 }) > ore0, '窯幫收礦沒加價');
    const f0 = gatherFat('ore'); gd('yaobang').rank = 2; ok(Math.abs(gatherFat('ore') - f0 * 0.8) < 1e-9 && guildRockSafe(), '窯頭挖礦疲累或落石不對'); gd('yaobang').rank = 0;
    // 祝火：啞伯不教；窯幫窯工也學不到，把頭學得到（找老礦工）；止血祝要懸壺社社徒（白朮大夫）
    ok(ZHU_TEACH.np_yabo.join() === 'zhangdeng' && ZHU_TEACH.np_miner.join() === 'zhuhuo' && ZHU_TEACH.np_baizhu.join() === 'zhixue', '師承表不對');
    ok(teachZhu('zhuhuo').includes('把頭') && !knows('zhuhuo'), '窯工不該學到祝火');
    gd('yaobang').rank = 1; ok(teachZhu('zhuhuo') === '' && knows('zhuhuo'), '把頭學不到祝火');
    P.prof.zhufa.lv = 10; ok(teachZhu('zhixue') === '' && knows('zhixue'), '社徒學不到止血祝');
    interactPanel(npc('np_yabo')); out.yabo = [...hmEl.querySelectorAll('.hb')].map(b => b.dataset.tip).join(); ok(out.yabo.includes('請教') && out.yabo.includes('掌燈祝') && !out.yabo.includes('祝火'), '啞伯的選項不對');
    closePanel();

    // 7. 洪爐會：入會要交料並幫工 4 小時；匠徒才學得到良樣；爐匠鍛爐免費、買價八折
    const ss = craftNew('duan', 'hy_smith'); ok(!craftTeachable(ss).length, '沒入洪爐會也能學良樣');
    addItem('ore_fe', 4); addItem('ore_cu', 2); const t0 = S.t; ok(guildJoin('honglu') === '' && S.t - t0 === 240 && gd('honglu').n.work === 4, '洪爐會入會沒幫工 4 小時');
    gd('honglu').rank = 1; ok(craftTeachable(craftNew('duan', 'hy_smith')).some(R => R.id === 'p_saber'), '匠徒學不到良樣');
    const sb = buyNow(sg, 'blade_short'); ok(craftStation({ sk: 'duan', place: 'hy_smith' }).fee === 3, '爐火費應 3 兩');
    gd('honglu').rank = 2; ok(craftStation({ sk: 'duan', place: 'hy_smith' }).fee === 0 && buyNow(sg, 'blade_short') < sb, '爐匠的爐火費或買價不對');
    // 幫工差事
    let wj = null; for (let i = 0; i < 20 && !wj; i++) { nextDay(); wj = guildOffers('honglu').find(j => j.kind === 'work'); }
    ok(wj && guildTake('honglu', wj.id) === '' && guildTurnIn('honglu', wj.id) !== '', '還沒幫工就能交');
    const t1 = S.t; guildWork('honglu', wj.id); ok(S.t - t1 === 240 && guildTurnIn('honglu', wj.id) === '' && gd('honglu').n.work === 8, '幫工差事不對');

    // 8. 山獵盟：獵殺差事只算接下之後殺的；賣皮加價
    addItem('hide', 4); ok(guildJoin('shanlie') === '', '入不了山獵盟');
    let kj = null; for (let i = 0; i < 30 && !kj; i++) { nextDay(); kj = guildOffers('shanlie').find(j => j.kind === 'kill' && !(j.min > gd('shanlie').rank)); }   // 赤鬃異豬那種要老獵（min 2），剛入會接不了
    const kjr = kj && guildTake('shanlie', kj.id); ok(kjr === '', '接不下獵殺差事 ' + JSON.stringify(kj) + ' ' + kjr);
    for (let i = 0; i < kj.n; i++) killEnt(spawnFoe(kj.item, P.x + 30, P.y + i), P);
    const g2 = P.gold; ok(guildTurnIn('shanlie', kj.id) === '' && P.gold - g2 === 20, '獵殺差事應得 20 兩 ' + lastLog());
    const pj = npc('np_pijiang'); gd('shanlie').rank = -1; const h0 = sellPrice(pj, { id: 'hide', n: 1 }); gd('shanlie').rank = 0;
    ok(sellPrice(pj, { id: 'hide', n: 1 }) > h0, '山獵盟賣皮沒加價');

    // 9. 皮匠行：沒入會不能用皮架；皮匠教凡樣，老師傅才教行旅皮囊、皮架免費
    ok(craftStation({ sk: 'pi', place: 'hy_leather' }).why.includes('皮匠'), '沒入皮匠行也能用皮架');
    addItem('hide', 4); ok(guildJoin('pijiang') === '' && gd('pijiang').n.pelt === 4, '皮匠行入會沒記皮');
    gd('pijiang').rep = 12; gd('pijiang').n.pelt = 12; ok(guildRankUp('pijiang') === '' && learned().includes('v_leather') && !learned().includes('v_bag_travel'), '升皮匠教的版型不對');
    ok(rankWhy('pijiang').includes('良樣皮件'), '升老師傅應要交良樣皮件');

    // 10. 退會：聲望保留、差事作廢、好處沒了；再入要重交
    const rep = gd('xuanhu').rep; let lj = guildOffers('xuanhu').find(j => j.kind === 'supply'); if (lj) guildTake('xuanhu', lj.id);
    ok(guildLeave('xuanhu') === '' && guildRank('xuanhu') === -1 && gd('xuanhu').rep === rep && !gd('xuanhu').jobs.length, '退會不對');
    ok(buyNow(bz, 'pot_hp') === pb, '退會後還有折扣');
    ok(guildJoin('xuanhu').includes('還差'), '再入不用重交');

    // 11. 存讀檔：身分還在；舊存檔沒有 P.guild 也讀得進來、補上
    const ranks = GKEYS.map(guildRank).join();
    save(); ok(loadState(localStorage.getItem(SAVE_KEY)) && GKEYS.map(guildRank).join() === ranks, '存讀檔後身分不見了');
    const o = JSON.parse(serialize()); delete o.player.guild; delete o.player.made;
    ok(loadState(o) && guildIn().length === 0 && guildOffers('honglu').length === 2 && gd('honglu').rank === -1 && P.guild.honglu, '舊存檔補不上行會欄位');

    // 12. 面板：跟石師傅說話有「行會」，數字鍵打開；入會、身分頁
    newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon');
    const sg2 = npc('np_shigan'); P.x = sg2.x - 1; P.y = sg2.y; interactPanel(sg2); const btn = [...hmEl.querySelectorAll('.hb')].findIndex(b => b.textContent.includes('行會'));   // 頭上按鈕（act.js）
    ok(btn >= 0, '石師傅沒有行會選項');
    dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit' + (btn + 1) })); out.panel = panelEl.textContent;
    ok(out.panel.includes('洪爐會的三階') && out.panel.includes('爐丁') && out.panel.includes('入會'), '行會面板沒打開 ' + out.panel.slice(0, 80));
    addItem('ore_fe', 4); addItem('ore_cu', 2); renderPanel(); panelEl.querySelector('[data-act="join"]').click();
    ok(guildRank('honglu') === 0 && panelEl.textContent.includes('接：'), '面板入會後沒有差事可接 ' + guildRank('honglu') + PANEL + panelEl.textContent.slice(0, 200));
    closePanel(); charPanel(); [...panelEl.querySelectorAll('.tab')].find(t => t.textContent === '身分').click();
    ok(panelEl.textContent.includes('洪爐會・爐丁') && panelEl.textContent.includes('升匠徒'), '身分頁不對');
    closePanel();
    return { fail, out };
  });
  console.log(JSON.stringify(r.out).slice(0, 600));
  if (errs.length) r.fail.push('頁面錯誤：' + errs.join(' | '));
  await b.close();
  if (r.fail.length) { console.log('失敗：\n' + r.fail.join('\n')); process.exit(1); }
  console.log('guild：全部通過');
})();
