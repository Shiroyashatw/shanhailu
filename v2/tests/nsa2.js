// V2-UB 南山北半的節、活動、事件、路上遇到的人。
// 狐嫁女：只有那一夜、隊伍照路走、戴面具跟上、回頭時動了被趕、落後跟丟、撞狐被趕、跟到喜宴喝喜酒得狐的祝福（青丘九折、狐火不騙）、節後紅燈還在；
// 祝火節：熄火半個時辰、接火把、點火盆、火把會熄、續火、結算給聲望與賞錢、點六盆以上一年九折；
// 射日祭：九個紙日、照時辰射下、主祭三箭、中一箭抽一籤、全中摸巨弓、沒中沒獎；月射：只在十五下午、分數板、前三有賞、連三回第一得名號、輸了斷連勝；
// 三個節都登記進各地的節（日期卡、說明頁、節攤 15–17）；
// 火山悶響：落灰、礦上封了、路被漫過、四種出手都加分、結束照分數擲；噴了基山村埋灰、吃的貴；只是悶響就沒事；
// 狐火引路：只在夜裡、桂枝掛滿三個林口就散、跟到底兩種真相（墮狐打掉、老狐陪牠）、不管就少兩頭羊（沒有孩子）、棪木果貴；
// 天狗食日：只在夏天、白天變暗、夜裡的東西出來、射中黑影日頭回來與賞、不管整天暗；事件收掉後擺設清乾淨；
// 路上遇到五種人／東西；圖示；沒有頁面錯誤
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(async () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const D = SHL_DATA.TIME, setT = (season, d, hr, min) => { S.t = (season * D.SEASON_DAYS + d - 1) * 1440 + hr * 60 + (min || 0); SHL_TIME._force({ wx: 'clear' }); };
    const ent = (id) => S.ents.find(e => e.def === id && !e.dead);
    const opt = (e, act) => talkOpts(e).find(o => o.act === act);
    const heal = () => { P.hp = maxHp(); P.fat = 0; P.sat = 100; };
    // 只算這個工作加的價錢乘數（遠地加價、別的事件另外算）
    const pm = (id) => PRICE_MULTS.filter(f => /nsa/.test(f.toString())).reduce((m, f) => m * f({}, id), 1); const cnt = (o) => OB.filter(x => x === o).length;
    const sync = () => { festSync(); };
    const wait = (ms) => new Promise(r => setTimeout(r, ms));
    const shoot = async (pts) => { window.NSA_FORCE = { shot: pts.slice() }; await wait(20); for (let i = 0; i < pts.length; i++) PANEL.on.go.call(PANEL); const m = NSA_SH.msg; closePanel(); window.NSA_FORCE = {}; return m; };
    P.gold = 1000; heal();
    // 大區事件的自然排程看世界種子：這支測試只測強制出來的事（REVT_FORCE），把自然排的關掉，免得哪一局剛好排到而疊在一起
    REVT_CFG.p = -1; _rvC.clear();

    // 0. 登記
    for (const id of ['nsa_huj', 'nsa_zhuhuo', 'nsa_sheri']) {
      ok(FL_IDS.includes(id) && FEST_EXTRA.some(f => f.id === id) && FL_STR.today[id] && FL_STR.eve[id] && FL_STR.talk[id] && UD_AT[id] && UD_DO[id], id + ' 沒登記齊');
    }
    ok(FL_STALL_FOR[15] === 'nsa_huj' && FL_STALL_FOR[16] === 'nsa_zhuhuo' && FL_STALL_FOR[17] === 'nsa_sheri' && FL_GOODS[15] && FL_GOODS[16] && FL_GOODS[17], '節攤 15–17 沒登記');
    ok(OBJSPR[O.FL_STALL].v.length >= 18, '節攤 15–17 沒有畫');
    ok(FL_HELP2.some(r => r[0] === '狐嫁女') && FL_HELP2.some(r => r[0] === '祝火節') && FL_HELP2.some(r => r[0] === '射日祭'), '各地的節的說明沒寫');
    const hpg = helpPages(); const fp = hpg.find(x => x[0] === '各地的節'); ok(fp && /狐嫁女/.test(fp[1]), '說明頁各地的節沒有狐嫁女');

    // 1. 狐嫁女
    setT(1, 6, 21); gotoMap('qingqiu', 95, 47); passTime(2, {}); sync();
    ok(!flIs('nsa_huj') && !ent('nsa_hjpo'), '狐嫁女前一天就有了');
    setT(1, 7, 20, 10); passTime(2, {}); sync();
    ok(flIs('nsa_huj') && ent('nsa_hjpo') && ent('nsa_hjbride') && S.ents.filter(e => DEF[e.def] && DEF[e.def].nsaProc).length === 8, '狐嫁女那一夜隊伍沒來');
    ok(cnt(O.NSA_HJFEAST) === 1 && cnt(O.NSA_HJLAN) >= 4, '喜宴桌、紅燈沒擺');
    const R = nsaHjRoute(); out.route = R.length; ok(R.length > 40, '迎親隊的路太短 ' + R.length);
    // 隊伍照路走
    window.NSA_FORCE = { hjStep: 30 }; const pr = S.ents.find(e => e.def === 'nsa_hj0'); npcTurn(pr); const L30 = nsaHjLead(30);
    ok(pr.x === R[L30.idx][0] && pr.y === R[L30.idx][1], '隊頭沒照路走');
    // 沒戴面具：站在隊尾也跟不上
    let [tx, ty] = nsaHjTail(30); P.x = tx; P.y = ty + 1; if (!passable(P.x, P.y)) { P.x = tx + 1; P.y = ty; }
    nsaHjCheck(); ok(nsaHj().st === '', '沒戴面具也跟上了');
    // 買狐面、戴上
    addItem('nsa_mask', 1); useItem(P.inv.findIndex(i => i.id === 'nsa_mask')); ok(nsaS().mask, '狐面戴不上');
    nsaHjCheck(); ok(nsaHj().st === 'on', '戴了面具走到隊尾沒跟上 ' + nsaHj().st);
    // 回頭時動了：被趕
    let st = 30; while (!nsaHjLead(st).look) st++;
    window.NSA_FORCE.hjStep = st; [tx, ty] = nsaHjTail(st); nsaHj().last = K(P.x, P.y); P.x = tx; P.y = ty + 1; if (!passable(P.x, P.y)) P.x++; nsaHjCheck();
    ok(nsaHj().st === 'out' && !nsaS().mask, '回頭時動了沒被趕 ' + nsaHj().st);
    // 落後跟丟
    nsaS().hj = { y: nsaYear(), st: 'on', lag: 0, last: -1 };
    window.NSA_FORCE.hjStep = 40; P.x = 60; P.y = 60; nsaS().mask = true; for (let i = 0; i < 5; i++) { nsaHj().last = K(P.x, P.y); window.NSA_FORCE.hjStep = 40 + (i % 2 ? 0 : 0); if (nsaHjLead(40).look) window.NSA_FORCE.hjStep = 37; nsaHjCheck(); }
    ok(nsaHj().st === 'out', '落後很遠沒跟丟 ' + nsaHj().st);
    // 撞到狐：被趕
    nsaS().hj = { y: nsaYear(), st: 'on', lag: 0, last: -1 }; nsaS().mask = true;
    window.NSA_FORCE.hjStep = 20; for (const e of S.ents) if (DEF[e.def] && DEF[e.def].nsaProc) npcTurn(e);
    const tail = S.ents.find(e => DEF[e.def] && DEF[e.def].nsaProc === 8); P.x = tail.x + 1; P.y = tail.y; if (!passable(P.x, P.y)) { P.x = tail.x; P.y = tail.y + 1; }
    tryMove(Math.sign(tail.x - P.x), Math.sign(tail.y - P.y)); ok(nsaHj().st === 'out', '撞到抬轎的狐沒被趕 ' + nsaHj().st);
    // 一路跟到喜宴（每一步都站在隊尾後面一格；回頭時不動）
    nsaS().hj = { y: nsaYear(), st: '', lag: 0, last: -1 }; nsaS().mask = true;
    let s2 = 0; window.NSA_FORCE.hjStep = 0; [tx, ty] = nsaHjTail(0); P.x = tx; P.y = ty; nsaHjCheck();
    for (s2 = 1; s2 < 400 && nsaHj().st === 'on'; s2++) {
      window.NSA_FORCE.hjStep = s2; const Ld = nsaHjLead(s2);
      if (!Ld.look && !Ld.end) { const ti = Math.max(0, Ld.idx - 7 * NSA_HJ.gap - 1), q = R[ti]; P.x = q[0]; P.y = q[1]; }
      nsaHjCheck();
    }
    out.follow = [s2, nsaHj().st]; ok(nsaHj().st === 'feast', '一路跟著沒走到喜宴 ' + out.follow);
    const po = ent('nsa_hjpo'); ok(po && opt(po, 'nsa_hjdrink') && !opt(po, 'nsa_hjdrink').dis, '喜婆不給跟到的人喝酒');
    const th = {}; WK_ON.nsa_hjdrink.call(th, po); ok(nsaFxOn() && nsaHj().st === 'done', '喝了喜酒沒有狐的祝福');
    // 祝福：青丘九折、狐火不騙
    setT(1, 9, 22); gotoMap('qingqiu', 72, 40); passTime(2, {}); sync();
    ok(pm('qq2_wine') <= 0.91, '狐的祝福青丘沒打折');
    ok(qq2S().bless === qq2NightId(), '狐的祝福夜裡狐火還會騙');
    gotoMap('yanzhou', 50, 33); ok(!nsaFxOn() || pm('yzu_cake') / (nsaVoRes() && nsaVoRes().res === 'erupt' ? NSA_VO.food : 1) > 0.95, '狐的祝福在炎州也打折');
    // 節後紅燈還在
    gotoMap('qingqiu', 90, 36); passTime(2, {}); sync(); ok(cnt(O.NSA_HJLAN) >= 2 && !flIs('nsa_huj'), '節後喜宴的紅燈沒留下');
    setT(1, 15, 12); passTime(2, {}); sync(); ok(cnt(O.NSA_HJLAN) === 0, '節後十天紅燈還在');

    // 2. 祝火節
    { const z0 = S.nsa.zh; S.nsa.zh = {}; setT(3, 17, 12); gotoMap('yanzhou', 62, 42); let e = ''; try { festSync(); } catch (x) { e = x.message; } ok(!e, '沒參加過祝火節，節後在炎州每格丟錯（V2-7J）' + e); S.nsa.zh = z0; }
    setT(3, 15, 18, 10); gotoMap('yanzhou', 62, 42); passTime(2, {}); sync();
    ok(flIs('nsa_zhuhuo') && nsaZhDark() && cnt(O.NSA_ZBRAZ) === NSA_ZH_BRAZ.length, '祝火節熄火的時辰或火盆不對 ' + cnt(O.NSA_ZBRAZ));
    ok(ent('nsa_zhap0'), '祝火學徒沒來');
    const sh = ent('yzu_sihuo') || (() => { const m = mkNpc(DEF.yzu_sihuo); S.ents.push(m); return m; })();
    ok(opt(sh, 'nsa_zhtorch').dis, '熄火的時辰就能接火把');
    const braz = []; for (let k = 0; k < OB.length; k++) if (OB[k] === O.NSA_ZBRAZ) braz.push(k);
    { const b0 = braz[0]; P.x = (b0 % MW) - 1; P.y = (b0 / MW) | 0; ODEF[O.NSA_ZBRAZ].use(b0 % MW, (b0 / MW) | 0, b0); ok(!nsaZh().lit.length, '沒火把也點得著'); }
    setT(3, 15, 19); sync(); ok(!opt(sh, 'nsa_zhtorch').dis, '傳火的時辰接不到火把');
    WK_ON.nsa_zhtorch.call({}, sh); ok(nsaTorchOn(), '火把沒點著');
    for (const k of braz.slice(0, 6)) { P.x = (k % MW) - 1; P.y = (k / MW) | 0; nsaZh().tu = S.t + 60; ODEF[O.NSA_ZBRAZ].use(k % MW, (k / MW) | 0, k); }
    ok(nsaZh().lit.length === 6, '點了六盆不是六 ' + nsaZh().lit.length);
    // 火把會熄、熄了點不著、從點著的盆續火
    nsaZh().tu = S.t - 1; const k7 = braz[6]; ODEF[O.NSA_ZBRAZ].use(k7 % MW, (k7 / MW) | 0, k7); ok(nsaZh().lit.length === 6, '火把熄了還點得著');
    ODEF[O.NSA_ZBRAZ].use(braz[0] % MW, (braz[0] / MW) | 0, braz[0]); ok(nsaTorchOn(), '點著的火盆續不了火');
    ok(/火把/.test(stirTags()), '狀態列沒有火把');
    const g0 = P.gold, r0 = repOf('yanzhu'); setT(3, 15, 22, 2); mapTick({});
    ok(nsaZh().done && P.gold - g0 === 6 * NSA_ZH.gold && repOf('yanzhu') > r0 && nsaZhDeal(), '祝火節結算不對 ' + [P.gold - g0, repOf('yanzhu') - r0, nsaZhDeal()]);
    ok(pm('yzu_cake') / (nsaVoRes() && nsaVoRes().res === 'erupt' ? NSA_VO.food : 1) < 0.95, '點六盆炎州沒打折');
    setT(3, 16, 20); passTime(2, {}); sync(); ok(cnt(O.NSA_ZBRAZ) >= 5, '節後點著的火盆沒留下 ' + cnt(O.NSA_ZBRAZ));

    // 3. 射日祭
    setT(1, 15, 6, 10); gotoMap('ganyuan', 76, 15); passTime(2, {}); sync();
    ok(flIs('nsa_sheri') && cnt(O.NSA_PSUN) === 9 && nsaSrDown() <= 1, '射日祭早上沒有九個紙日');
    setT(1, 15, 12); passTime(2, {}); sync(); out.down = nsaSrDown();
    ok(nsaSrDown() === 8 && nsaSunKs().length === 9 && nsaSunKs().filter(k => OVAR[k] === 1).length === 8, '午時沒射下八個 ' + nsaSrDown() + ' ' + JSON.stringify(NSA_SR_SUNS.map(([x, y]) => [OB[K(x, y)] === O.NSA_PSUN ? 1 : OB[K(x, y)], OVAR[K(x, y)]])));
    const host = ent('nsa_srhost'); ok(host && opt(host, 'nsa_srshoot') && !opt(host, 'nsa_srshoot').dis, '主祭不讓人射');
    WK_ON.nsa_srshoot.call({}, host); await wait(30); ok(PANEL && PANEL.nsaSh, '射紙日的面板沒開');
    const it0 = P.inv.reduce((a, i) => a + i.n, 0) + P.gold; const m1 = await shoot([10, 6, 3]); out.sr = m1;
    ok(nsaSr().hit === 3 && P.inv.reduce((a, i) => a + i.n, 0) + P.gold > it0, '三箭全中沒抽到籤');
    ok(opt(host, 'nsa_srshoot').dis, '射過了還能再射');
    const rt = repOf('tiangong'); ODEF[O.GY2_BIGBOW].use(0, 0, 0); ok(nsaSr().bow && repOf('tiangong') > rt, '三箭全中摸不了巨弓');
    // 下一年：都沒中就沒獎、摸不了弓
    S.t += D.YEAR_DAYS * 1440; setT(1, 15, 9); S.t += Math.floor(S.t / 1440 / D.YEAR_DAYS) * 0; passTime(2, {}); sync();
    { const y0 = flYear(S.t); S.t = ((y0 + 1) * D.YEAR_DAYS + D.SEASON_DAYS + 14) * 1440 + 9 * 60; passTime(2, {}); sync(); }
    const host2 = ent('nsa_srhost'); if (host2) { WK_ON.nsa_srshoot.call({}, host2); await wait(30); const v0 = P.gold; await shoot([0, 0, 0]); ok(nsaSr().hit === 0 && P.gold === v0, '沒中也有獎'); }
    ok(!(ODEF[O.GY2_BIGBOW].hint(0, 0, 0).act === '摸巨弓'), '沒全中也能摸巨弓');

    // 4. 月射
    setT(0, 14, 15); gotoMap('ganyuan', 57, 52); passTime(2, {}); sync();
    ok(!nsaYsOn() && !ent('nsa_ysj'), '不是十五也有月射');
    setT(0, 15, 13); passTime(2, {}); sync(); ok(!nsaYsOn(), '十五上午就有月射');
    setT(0, 15, 15); passTime(2, {}); sync();
    ok(nsaYsOn() && ent('nsa_ysj') && S.ents.filter(e => DEF[e.def] && DEF[e.def].nsaYs).length === 5 && cnt(O.NSA_YSBOARD) === 1, '十五下午月射的人或看板沒來');
    let txt = ''; { const I0 = UI.info; UI.info = (t, s) => { txt = s; }; ODEF[O.NSA_YSBOARD].use(); UI.info = I0; } ok(/分/.test(txt) && txt.split('\n').length >= 5, '看板沒分數');
    const wins = []; for (let i = 0; i < 3; i++) {
      setT(i, 15, 15); passTime(2, {}); sync(); const j = ent('nsa_ysj'); WK_ON.nsa_ysshoot.call({}, j); await wait(30); const g1 = P.gold; await shoot([10, 10, 10]); wins.push([nsaYs().win, P.gold - g1]);
    }
    out.ys = wins; ok(wins.every(w => w[1] >= 30) && nsaYs().win === 3 && nsaYs().title, '連三回第一沒得名號 ' + JSON.stringify(wins));
    setT(3, 15, 15); passTime(2, {}); sync(); WK_ON.nsa_ysshoot.call({}, ent('nsa_ysj')); await wait(30); await shoot([0, 0, 0]);
    ok(nsaYs().win === 0, '輸了沒斷連勝');
    setT(3, 15, 19); passTime(2, {}); sync(); ok(!ent('nsa_ysj') && cnt(O.NSA_YSBOARD) === 0, '月射完了人跟看板沒收');
    const gp = helpPages().find(x => x[0] === '甘淵'); ok(gp && /月射/.test(gp[1]) && /天狗/.test(gp[1]), '甘淵說明頁沒寫月射、天狗');

    // 5. 火山悶響
    setT(1, 10, 10); window.REVT_FORCE = { id: 'nsa_volc', day: 1 }; gotoMap('yanzhou', 50, 33); passTime(2, {}); sync();
    ok(SHL_TIME.weatherHere(S.t) !== 'heavyfog', '測試強制的晴天被火山悶響蓋掉 ' + JSON.stringify([SHL_TIME.weatherHere(S.t), SHL_TIME._forced()])); SHL_TIME._force({});   // 不強制天候：落灰
    ok(nsaVo() && SHL_TIME.weatherHere(S.t) === 'heavyfog' && cnt(O.NSA_FLOW) >= 5 && cnt(O.NSA_CARGO) === 1 && cnt(O.NSA_COPPER) === 2 && cnt(O.NSA_PRAYALT) === 1, '火山悶響的擺設不對');
    ok(ODEF[O.YZU_ADIT].hint(K(8, 41), 8, 41).off, '火山悶響礦上沒封');
    ok(!findPath(null, 41, 46, 41, 55, 300) || OB[K(41, 50)] === O.NSA_FLOW, '岩漿沒漫過往基山村的路');
    const rec = nsaVoRec(); const k1 = OB.findIndex(o => o === O.NSA_CARGO); ODEF[O.NSA_CARGO].use(k1 % MW, (k1 / MW) | 0, k1);
    ok(countItem('nsa_cargo') === 1, '撿不到救急的貨');
    const vw = ent('yzu_villw') || ent('yzu_elder') || (() => { const m = mkNpc(DEF.yzu_villw); S.ents.push(m); return m; })(); WK_ON.nsa_cargo.call({}, vw); ok(rec.pts === 1 && !countItem('nsa_cargo'), '交貨沒加分');
    const ka = OB.findIndex(o => o === O.NSA_PRAYALT); window.ACT_FAST = true; ODEF[O.NSA_PRAYALT].use(ka % MW, (ka / MW) | 0, ka); await wait(50); ok(rec.pts === 2, '上香沒加分 ' + rec.pts);
    for (const it of ['yzu_bone', 'yzu_sulfur', 'yzu_coal']) addItem(it, 1);
    const bz = ent('yzu_buzhu') || (() => { const m = mkNpc(DEF.yzu_buzhu); S.ents.push(m); return m; })(); WK_ON.nsa_div.call({}, bz); ok(rec.pts === 4, '大卜沒加二分 ' + rec.pts);
    const kc = OB.findIndex(o => o === O.NSA_COPPER); ODEF[O.NSA_COPPER].use(kc % MW, (kc / MW) | 0, kc); await wait(50); ok(rec.pts === 5, '推礦車沒加分 ' + rec.pts);
    out.volcChance = nsaVoChance(rec.pts);
    // 結束：噴（強制）→ 埋灰、吃的貴；再一次只是悶響 → 沒事
    delete window.REVT_FORCE; window.NSA_FORCE = { after: { id: 'nsa_volc', start: rec.start, end: day() }, volc: false }; sync();
    ok(cnt(O.NSA_FLOW) === 0 && cnt(O.NSA_CARGO) === 0 && cnt(O.NSA_PRAYALT) === 0, '火山悶響完了擺設沒收');
    ok(nsaVoRes().res === 'erupt' && cnt(O.NSA_ASHPILE) >= 6 && pm('yzu_cake') / (nsaZhDeal() ? 0.9 : 1) > 1.2, '噴了沒埋灰或吃的沒貴');
    nsaS().ro.nsa_volc = null; window.NSA_FORCE = { after: { id: 'nsa_volc', start: rec.start, end: day() }, volc: true }; sync();
    ok(nsaVoRes().res === 'rumble' && cnt(O.NSA_ASHPILE) === 0, '只是悶響也埋灰');
    window.NSA_FORCE = {}; nsaS().ro.nsa_volc = null;

    // 6. 狐火引路
    setT(1, 20, 12); window.REVT_FORCE = { id: 'nsa_fox', day: 1 }; gotoMap('qingqiu', 82, 46); passTime(2, {}); sync();
    ok(nsaFx() && cnt(O.NSA_GUIZHI) === 3 && cnt(O.NSA_LURE) === 0, '狐火引路白天就有狐火，或沒有林口的木樁');
    setT(1, 20, 21); passTime(2, {}); sync(); ok(cnt(O.NSA_LURE) === 3, '狐火引路夜裡沒有狐火 ' + cnt(O.NSA_LURE));
    ok(!/孩|童|小孩|孩子/.test(REVT.nsa_fox.what + REVT.nsa_fox.rumor) || /不引小孩/.test(REVT.nsa_fox.what), '狐火引路寫了引小孩');
    const fm = ent('qq2_farmer') || (() => { const m = mkNpc(DEF.qq2_farmer); S.ents.push(m); return m; })(); ok(opt(fm, 'nsa_guizhi'), '果農不給桂枝'); WK_ON.nsa_guizhi.call({}, fm); ok(countItem('nsa_guizhi') === 3, '桂枝沒拿到');
    const posts = []; for (let k = 0; k < OB.length; k++) if (OB[k] === O.NSA_GUIZHI) posts.push(k);
    for (const k of posts.slice(0, 2)) ODEF[O.NSA_GUIZHI].use(k % MW, (k / MW) | 0, k); sync(); ok(cnt(O.NSA_LURE) === 1, '掛了兩枝還有不只一團狐火');
    ODEF[O.NSA_GUIZHI].use(posts[2] % MW, (posts[2] / MW) | 0, posts[2]); sync(); ok(nsaFxRec().done === 'guard' && cnt(O.NSA_LURE) === 0, '三個林口掛滿狐火沒散');
    // 另一次：跟到底，墮狐
    window.REVT_FORCE = { id: 'nsa_fox', day: 2 }; nsaS().ev = {}; window.NSA_FORCE = { fox: 'bad' }; sync();
    nsaFxFollow(); const cf = S.ents.find(e => e.mon === 'nsa_corfox' && !e.dead); ok(cf && FOE.nsa_corfox && charSprite(FOE_SPR.nsa_corfox), '跟到底沒有墮狐');
    if (cf) killEnt(cf, P); ok(nsaFxRec().done === 'kill', '打掉墮狐事沒了');
    // 再一次：老狐
    nsaS().ev = {}; window.NSA_FORCE = { fox: 'old' }; nsaFxFollow(); sync(); ok(cnt(O.NSA_OLDFOX) === 1, '跟到底沒有老狐');
    { const C0 = UI.choice; let go = null; UI.choice = (t, s, opts) => { go = opts[0][1]; }; ODEF[O.NSA_OLDFOX].use(); UI.choice = C0; if (go) go(); } ok(nsaFxRec().done === 'old', '陪老狐事沒了');
    // 不管：少兩頭羊、棪木果貴
    const frec = nsaFxRec(); frec.done = 0; delete window.REVT_FORCE; window.NSA_FORCE = { after: { id: 'nsa_fox', start: frec.start, end: day() } }; nsaS().ro.nsa_fox = null; const ln = S.log.length; sync();
    ok(nsaFxRes().res === 'lost' && pm('qq2_fruit') / (nsaFxOn() ? 0.9 : 1) > 1.2, '不管狐火棪木果沒貴');
    ok(S.log.slice(-3).some(l => /兩頭羊/.test(l.t) && !/孩/.test(l.t)), '不管狐火沒說少了羊');
    ok(cnt(O.NSA_GUIZHI) === 0 && cnt(O.NSA_LURE) === 0 && cnt(O.NSA_OLDFOX) === 0, '狐火引路完了擺設沒收');
    window.NSA_FORCE = {}; nsaS().ro.nsa_fox = null;

    // 7. 天狗食日
    ok(REVT.nsa_ecl.season && REVT.nsa_ecl.season.length === 1 && REVT.nsa_ecl.len === 1, '天狗食日不是只在夏天的一天');
    setT(1, 21, 10); window.REVT_FORCE = { id: 'nsa_ecl', day: 1 }; gotoMap('ganyuan', 79, 12); passTime(2, {}); sync();
    ok(nsaEcDark() && cnt(O.NSA_TIANGOU) === 1, '天狗食日白天沒變暗或沒有黑影');
    S.t = Math.floor(S.t / 60) * 60 + 58; for (let i = 0; i < 3; i++) mapTick({}), (S.t += 2); S.t -= S.t % 60; for (let i = 0; i < 3; i++) { mapTick({}); S.t += 60; }
    ok(S.ents.some(e => e.nsaEc && !e.dead), '天狗食日夜裡的東西沒出來');
    const gm = ent('gy2_master') || (() => { const m = mkNpc(DEF.gy2_master); S.ents.push(m); return m; })();
    ok(opt(gm, 'nsa_ecl'), '宗主沒有射天狗');
    const ge = P.gold, rg = repOf('tiangong'); WK_ON.nsa_ecl.call({}, gm); await wait(30); await shoot([0, 6, 0]);
    ok(!nsaEcDark() && P.gold > ge && countItem('nsa_sunstone') && repOf('tiangong') > rg && !S.ents.some(e => e.nsaEc), '射中天狗日頭沒回來或沒賞');
    sync(); ok(cnt(O.NSA_TIANGOU) === 0, '日頭回來黑影還在');
    delete window.REVT_FORCE; sync();

    // 8. 路上遇到
    const enc = {};
    for (const [k, m, act] of [['picker', 'qingqiu', 'nsa_e1'], ['con', 'qingqiu', 'nsa_e2'], ['elder', 'yanzhou', 'nsa_e1'], ['thief', 'yanzhou', 'nsa_e2']]) {
      setT(2, 3, 11); gotoMap(m, m === 'qingqiu' ? 60 : 30, m === 'qingqiu' ? 60 : 47); passTime(2, {});
      // 進圖那兩分鐘可能已經自然遇到一個（三成的日子、10–15 時）：先收掉，再強制要測的那一個
      { const pre = nsaEncEnt(); if (pre) { (out.pre = out.pre || []).push(k + ':' + DEF[pre.def].nsaEnc); S.ents.splice(S.ents.indexOf(pre), 1); } }
      nsaS().enc = {}; window.NSA_FORCE = { enc: k }; mapTick({});
      const e = nsaEncEnt(); enc[k] = !!e; if (!e) { fail.push('沒遇到 ' + k); continue; }
      ok(talkOpts(e).some(o => o.act === act), k + ' 沒有選項'); const inv0 = JSON.stringify(P.inv) + P.gold; WK_ON[act].call({}, e); ok(JSON.stringify(P.inv) + P.gold !== inv0 || k === 'con', k + ' 做了沒結果');
      S.t += 10; mapTick({}); ok(!nsaEncEnt(), k + ' 做完人沒走');
    }
    { // 做完一件之後，同一天同一張圖不會再出第二件；做長工作（passTime 超過一步）中途也不跳
      const t0 = S.t; for (let i = 0; i < 60; i++) { S.t += 4; mapTick({}); } ok(!nsaEncEnt(), '同一天同一張圖又遇到第二件'); S.t = t0;
      let busy = 0, idle = 0; const T0 = MAPS.yanzhou.tick; MAPS.yanzhou.tick = function (o) { T0.call(this, o); if (NSA_BUSY) busy++; else idle++; };
      passTime(120, { safe: 1 }); const b1 = busy; busy = 0; passTime(2, {}); MAPS.yanzhou.tick = T0; const hit = !(b1 > 0 && busy === 0);
      ok(!hit, '做長工作的中途跳了路遇'); const e2 = nsaEncEnt(); if (e2) S.ents.splice(S.ents.indexOf(e2), 1); }
    ok(nsaS().thief, '攔下小偷沒記'); const mh = ent('yzu_minehead') || (() => { const m = mkNpc(DEF.yzu_minehead); S.ents.push(m); return m; })(); if (countItem('yzu_ore') >= 3) { const g2 = P.gold; WK_ON.nsa_ore.call({}, mh); ok(P.gold > g2, '礦交回礦工頭沒賞'); }
    setT(2, 3, 11); gotoMap('ganyuan', 40, 40); passTime(2, {}); if (nsaS().arrow) (out.pre = out.pre || []).push('arrow');   // 進圖時自然落下的那支會被新的換掉
    nsaS().enc = {}; window.NSA_FORCE = { enc: 'arrow' }; mapTick({});
    ok(cnt(O.NSA_ARROW) === 1, '射偏的箭沒落下來'); { const k = OB.findIndex(o => o === O.NSA_ARROW); ODEF[O.NSA_ARROW].use(k % MW, (k / MW) | 0, k); } ok(countItem('nsa_letter') === 1, '拔箭沒拿到信');
    const dc = ent('gy2_disc') || (() => { const m = mkNpc(DEF.gy2_disc); S.ents.push(m); return m; })(); WK_ON.nsa_letter.call({}, dc); ok(!countItem('nsa_letter'), '信交不出去');
    out.enc = enc;
    // 圖示
    for (const id of ['nsa_mask', 'nsa_candy', 'nsa_zhcake', 'nsa_fxiang', 'nsa_suncake', 'nsa_papersun', 'nsa_torch', 'nsa_guizhi', 'nsa_cargo', 'nsa_letter', 'nsa_foxtail', 'nsa_sunstone']) { const c = itemIcon16(id); ok(c && c.width === 16, id + ' 沒有圖示'); }
    for (const o of ['NSA_HJLAN', 'NSA_HJFEAST', 'NSA_ZBRAZ', 'NSA_PSUN', 'NSA_YSBOARD', 'NSA_ASHPILE', 'NSA_FLOW', 'NSA_CARGO', 'NSA_GUIZHI', 'NSA_LURE', 'NSA_TIANGOU', 'NSA_PRAYALT', 'NSA_COPPER', 'NSA_OLDFOX', 'NSA_ARROW']) ok(OBJSPR[O[o]], o + ' 沒有畫');
    for (const k of ['hjfox', 'hjlamp', 'hjpo', 'hjbride', 'corfox']) ok(NSA_SPR[k] && nsaSprite(k, 0).width === 16, k + ' 沒有圖');
    window.NSA_FORCE = {};
    return { fail, out };
  });
  await b.close();
  console.log(JSON.stringify(r.out));
  if (errs.length) r.fail.push('頁面錯誤：' + errs.slice(0, 5).join(' | '));
  if (r.fail.length) { console.log('FAIL\n' + r.fail.join('\n')); process.exit(1); }
  console.log('PASS nsa2');
})();
