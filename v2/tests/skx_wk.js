// V2-WK 術：祝法、咒法的新本事與咒、引歸咒的師承（SPEC-V2-SKILL 7.5、7.6）。
// 用法：node v2/tests/skx_wk.js
const { chromium } = require('playwright');
const path = require('path');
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
    const clear = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const fresh = () => { newGame(); closePanel(); clear(); P.gold = 999; window.WK_ROLL = undefined; };
    const spot = () => { for (let y = 60; y < MH - 3; y++) for (let x = 3; x < 40; x++) if (!inTown(x, y) && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [3, 0], [4, 0]].every(([dx, dy]) => passMon(x + dx, y + dy) && !OB[K(x + dx, y + dy)] && !entAt(x + dx, y + dy))) { P.x = x; P.y = y; return; } };
    const foe = (id, dx, dy) => { const e = spawnFoe(id, P.x + dx, P.y + (dy || 0)); e.bar = 0; e.hp = e.mhp = 999; return e; };
    const lv = (pf, n) => { P.prof[pf].lv = n; };
    const logs = (n) => S.log.slice(-(n || 6)).map(l => l.t).join('｜');
    const done = () => { let n = 0; while (P._chant && n++ < 50) chantStep(); };

    // 1. 登記：新本事都在、學法與師父對得到人、書有 bk、咒與引歸咒有人教
    const NEW = ['zhufa_jingshui', 'zhufa_qiuyu', 'zhufa_anhun', 'zhufa_xianghuo', 'zhufa_h1', 'zhufa_h2', 'zhoufa_fuying', 'zhoufa_xuedai', 'zhoufa_zhang', 'zhoufa_h1', 'zhoufa_h2'];
    for (const id of NEW) ok(SKT[id] && SKT[id].n && SKT[id].d && SKT[id].ic && /^sk_/.test(SKT[id].ic), '登記不完整 ' + id);
    for (const id of ['zhufa_h1', 'zhufa_h2', 'zhoufa_h1', 'zhoufa_h2']) ok(SKT[id].hid && SKT[id].way === 'luck' && SKT[id].luck.hint, '隱藏本事沒登記 luck ' + id);
    for (const id of ['yingui', 'liegu', 'jieming', 'zhufa_jingshui', 'zhufa_qiuyu', 'zhufa_anhun', 'zhoufa_fuying'])
      ok(SKT[id].way === 'teach' && SKT[id].teach.length && SKT[id].teach.every(t => DEF[t.who] && t.fee > 0 && typeof t.why === 'function'), '師承不完整 ' + id);
    for (const id of ['liegu', 'jieming', 'zhoufa_zhang']) ok(SKT[id].bk && SKT[id].bk.at.includes('bailie') && SKT[id].bk.drop, '書沒登記 ' + id);
    for (const id of ['zhufa_anhun', 'zhoufa_fuying', 'zhoufa_zhang']) ok(SHL_DATA.ATB.ACT[id] && SHL_DATA.ATB.ACT[id].w === SP[id].W, 'ATB W 表缺 ' + id);
    ok(skHowOf('zhufa').length >= 4 && skHowOf('zhoufa').length >= 2, 'skHow 沒補');

    // 2. 裂骨咒、借命咒、縛影咒：沼民寨主——好感、替他清掉三隻沼屍
    fresh(); gotoMap('fuzhao', 56, 2); clear();
    const kp = S.ents.find(e => e.def === 'fz_keeper');
    ok(kp, '水寨沒有寨主');
    kp.aff = 0; ok(/好感/.test(SKT.liegu.teach[0].why()), '好感不夠沒說 ' + SKT.liegu.teach[0].why());
    ok(talkOpts(kp).some(o => o.act === 'wks_fz'), '寨主沒有「問咒」');
    ok(/不熟/.test(wksFzAsk(kp)) && !wksS().fz.st, '好感不夠就接了事');
    kp.aff = 20; ok(/辦一件事/.test(SKT.liegu.teach[0].why()), '沒說要替他辦事');
    wksFzAsk(kp); ok(wksS().fz.st === 1 && /0／3/.test(SKT.liegu.teach[0].why()), '問咒沒接到差事 ' + SKT.liegu.teach[0].why());
    for (let i = 0; i < 3; i++) { const c = spawnFoe('bogcorpse', P.x + 2 + i, P.y + 3); killEnt(c, P); }
    ok(wksS().fz.n === 3, '沼屍沒記數 ' + wksS().fz.n);
    wksFzAsk(kp); ok(wksS().fz.st === 2 && SKT.liegu.teach[0].why() === '', '辦完了還不能學 ' + SKT.liegu.teach[0].why());
    ok(/先會裂骨咒/.test(SKT.jieming.teach[0].why()) && !learnSk('jieming', 'book') && !hasSk('jieming'), '借命咒沒擋「要先會裂骨咒」');
    ok(learnSk('liegu', 'teach') && hasSk('liegu') && onBar('sp:liegu'), '裂骨咒學不會');
    ok(SKT.jieming.teach[0].why() === '' && learnSk('jieming', 'teach'), '借命咒學不會');
    ok(SKT.zhoufa_fuying.teach[0].why() === '' && !SKT.zhoufa_fuying.teach.some(t => t.who === 'cult_wz'), '縛影咒的師承條件不對');   // V2-XA：添炭的巫祝是怪、請教不到，那一條拿掉了

    // 3. 引歸咒、安魂祝：撿骨師——南荒遺骸翻過以後安葬
    fresh(); gotoMap('nanhuang', 40, 2); clear();
    ok(/安葬 3 具/.test(SKT.yingui.teach[0].why()), '引歸咒沒說要安葬');
    const rem = []; for (let k = 0; k < MW * MH; k++) if (OB[k] === O.NH_REMAINS) rem.push(k);
    ok(rem.length >= 5, '遺骸不夠五具 ' + rem.length);
    ok(objHint(rem[0]).act === '翻找', '沒翻過的遺骸不該是安葬');
    for (const k of rem.slice(0, 5)) { nhSt().ruin[k] = 1; P.x = k % MW; P.y = (k / MW | 0) + 1; }
    ok(objHint(rem[0]).act === '安葬', '翻過的遺骸沒有安葬');
    for (const k of rem.slice(0, 3)) wksBury(k);
    wksBury(rem[0]);   // 同一具不算兩次
    ok(S.nh.bury === 3 && SKT.yingui.teach[0].why() === '' && /3／5/.test(SKT.zhufa_anhun.teach[0].why()), '安葬三具沒算到 ' + S.nh.bury);
    lv('zhufa', 20); ok(learnSk('yingui', 'teach') && hasSk('yingui'), '引歸咒學不會');
    for (const k of rem.slice(3, 5)) wksBury(k);
    ok(SKT.zhufa_anhun.teach[0].why() === '', '安葬五具還不能學安魂祝');
    lawDeed('fl_bury', true); DEED.fl_bury.base = 1; lawDeed('fl_bury', true); ok(S.nh.bury === 8, '收骨祭交軍牌沒算安葬 ' + S.nh.bury);

    // 4. 求雨：祈雨那天獻過水才肯教；設壇一個時辰，成了這張圖下三天雨；一天一次、一季兩回
    fresh(); spot(); SHL_TIME._force({ wx: 'clear' });
    ok(/獻過水/.test(SKT.zhufa_qiuyu.teach[0].why()), '求雨沒說要獻水');
    addItem('fl_water', 1); flOffer('w'); ok(wksS().qyw === 1 && SKT.zhufa_qiuyu.teach[0].why() === '', '獻水沒記');
    lv('zhufa', 30); learnSk('zhufa_qiuyu', 'teach'); P.qi = maxQi();
    window.WK_ROLL = 0.99; let t0 = S.t; castSpell('zhufa_qiuyu');
    ok(S.t - t0 >= 60 && !(S.fl.rain && S.fl.rain.until > S.t) && /一絲雲/.test(logs()), '求雨失敗不對 ' + logs());
    ok(/今天設過壇/.test(spellWhy('zhufa_qiuyu')), '一天設一次壇沒擋');
    S.t += 1440; P.qi = maxQi(); window.WK_ROLL = 0; castSpell('zhufa_qiuyu');
    ok(S.fl.rain && S.fl.rain.m === 'wild' && S.fl.rain.until - S.t > 2 * 1440 && wxHere() === 'rain', '求雨成了沒下雨 ' + JSON.stringify(S.fl.rain) + wxHere());
    ok(/在下了/.test(spellWhy('zhufa_qiuyu')), '下著雨還能求');
    S.fl.rain = null; WXT = -1; S.t += 1440; P.qi = maxQi(); castSpell('zhufa_qiuyu'); S.fl.rain = null; WXT = -1; S.t += 1440;
    ok(wksS().rainN === 2 && /這一季/.test(spellWhy('zhufa_qiuyu')), '一季限兩回沒擋 ' + spellWhy('zhufa_qiuyu'));
    // 旱年：在灰窯原求成就是那場雨
    S.t += 120 * 1440; P.qi = maxQi(); const dr = evtStart('drought', 'huiyao'); dr.st = 1; spot(); SHL_TIME._force({ wx: 'clear' });
    castSpell('zhufa_qiuyu'); ok(droRained(dr) && dr.d.rainBy === 'self', '旱年求雨沒解旱 ' + spellWhy('zhufa_qiuyu'));
    window.WK_ROLL = undefined;

    // 5. 淨水祝：水邊淨水能喝、盛一碗；疫時淨井，疫輕一檔，一場一回
    fresh(); lv('zhufa', 20);
    ok(/還沒學會/.test(spellWhy('zhufa_jingshui')), '沒學會就能放淨水祝');
    gotoMap('zhangze', 56, 2); clear();
    ok(/瘴艾/.test(SKT.zhufa_jingshui.teach[0].why()) || /好感/.test(SKT.zhufa_jingshui.teach[0].why()), '淨水祝師承條件不對');
    S.ents.find(e => e.def === 'zz_smoker').aff = 12; addItem('zhang_ai', 3);
    ok(SKT.zhufa_jingshui.teach[0].why() === '', '好感與三把艾夠了還不能學 ' + SKT.zhufa_jingshui.teach[0].why());
    P.gold = Math.max(P.gold, 50); P.skAsk = {}; wcTeach(S.ents.find(e => e.def === 'zz_smoker'), 'zhufa_jingshui'); ok(hasSk('zhufa_jingshui') && !countItem('zhang_ai'), '請教成了沒收走瘴艾');   // V2-XA：要交的東西改由 wcTeach 學成時扣
    P.qi = maxQi(); P.fat = 30;
    let wt = null; for (let k = 0; k < MW * MH && !wt; k++) { const x = k % MW, y = k / MW | 0; if (GR[k] === G.WATER || wetGround(GR[k])) for (const [dx, dy] of DIRS) if (passMon(x + dx, y + dy) && !entAt(x + dx, y + dy)) { wt = [x + dx, y + dy]; break; } }
    if (wt) { P.x = wt[0]; P.y = wt[1]; }
    ok(wt && spellWhy('zhufa_jingshui') === '', '水邊放不了淨水祝 ' + spellWhy('zhufa_jingshui'));
    const sk0 = JSON.stringify(P.sick && P.sick.cur || {}); castSpell('zhufa_jingshui');
    ok(countItem('fl_water') === 1 && P.fat < 30 && JSON.stringify(P.sick && P.sick.cur || {}) === sk0, '淨水祝沒淨水 ' + logs());
    gotoMap('wild', 83, 27); clear();
    const pg = evtStart('plague', 'huiyao'); pg.st = 1; pg.d.sick = 8; P.x = 83; P.y = 25; P.qi = maxQi();
    const m0 = pgMult(pg.d);
    ok(spellWhy('zhufa_jingshui') === '', '疫時井邊放不了淨水祝 ' + spellWhy('zhufa_jingshui'));
    castSpell('zhufa_jingshui');
    ok(pg.d.wksJing === 1 && pg.d.sick === 6 && Math.abs(pgMult(pg.d) - m0 * 0.8) < 1e-9, '淨井沒讓疫輕一檔 ' + pg.d.sick + ' ' + pgMult(pg.d));
    ok(spellWhy('zhufa_jingshui') !== '', '一場疫淨了兩回井');

    // 6. 安魂祝：只打屍鬼；對活人無效
    fresh(); spot(); lv('zhufa', 35); learnSk('zhufa_anhun', 'teach'); P.qi = maxQi();
    const wf = foe('wolf', 1);
    ok(/屍、鬼/.test(spellWhy('zhufa_anhun')), '只有活物時沒擋安魂祝');
    const cp = foe('corpse', 0, 1);
    ok(spellWhy('zhufa_anhun') === '', '有屍還放不了 ' + spellWhy('zhufa_anhun'));
    castSpell('zhufa_anhun', wf); done();
    ok(cp.hp < 999 && wf.hp === 999, '安魂祝沒轉去打屍或打到了活人 ' + cp.hp + ' ' + wf.hp);
    out.anhun = 999 - cp.hp;
    spellFx('zhufa_anhun', wf); ok(wf.hp === 999, '安魂祝對活人有傷害');
    ok(/還要/.test(spellWhy('zhufa_anhun')), '安魂祝沒冷卻');

    // 7. 縛影咒：定住兩息、反噬；瘴咒：全體中毒、反噬高
    fresh(); spot(); lv('zhoufa', 45); learnSk('liegu', 'old'); learnSk('zhoufa_fuying', 'teach'); learnSk('zhoufa_zhang', 'book'); P.qi = maxQi();
    const w1 = foe('wolf', 1), w2 = foe('wolf', 0, 1);
    castSpell('zhoufa_fuying', w1);
    ok(w1.wksHold === 2 && P.curse && P.curse.bk > 0, '縛影咒沒定住或沒反噬 ' + w1.wksHold + JSON.stringify(P.curse));
    const b0 = w1.bar; foeTicks(w1, 50); ok(w1.bar === b0, '定住了條還在走');
    combatBeat(); combatBeat(); ok(!w1.wksHold, '兩息後沒鬆開'); foeTicks(w1, 10); ok(w1.bar > b0, '鬆開了條還不走');
    ok(/還要/.test(spellWhy('zhoufa_fuying')), '縛影咒沒冷卻');
    const bk0 = P.curse.bk; castSpell('zhoufa_zhang');
    ok(w1.poison > 0 && w2.poison > 0 && /中毒了（3 息）/.test(logs(12)) && P.curse.bk - bk0 >= 25, '瘴咒沒讓全體中毒或反噬不高 ' + w1.poison + w2.poison + ' ' + (P.curse.bk - bk0));

    // 8. 香火：廟、壇、墳前祝的氣耗減半
    fresh(); lv('zhufa', 39);
    let tomb = -1; for (let k = 0; k < MW * MH; k++) if (OB[k] === O.ALTAR) { tomb = k; break; }   // 窯神廟的香案
    const c0 = spCost('zhuhuo'); P.x = tomb % MW; P.y = (tomb / MW | 0) + 1;
    ok(spCost('zhuhuo') === c0, '沒學香火就減了'); lv('zhufa', 40);
    learnSk('zhufa_xianghuo', 'self'); ok(spCost('zhuhuo') === Math.round(c0 / 2) && spCost('liegu') === SP.liegu.use.qi, '廟裡壇前祝沒減半或咒也減了 ' + spCost('zhuhuo'));
    spot(); ok(spCost('zhuhuo') === c0, '離開墳還在減');

    // 9. 以血代氣：氣不夠拿生命補
    fresh(); spot(); lv('zhoufa', 39); learnSk('liegu', 'old'); P.qi = 0;
    foe('wolf', 1);
    ok(/氣不夠/.test(spellWhy('liegu')), '沒學以血代氣就能放');
    lv('zhoufa', 40); learnSk('zhoufa_xuedai', 'self'); P.qi = 0; P.hp = maxHp(); const h0 = P.hp;
    ok(spellWhy('liegu') === '', '以血代氣了還放不了 ' + spellWhy('liegu'));
    castSpell('liegu'); ok(h0 - P.hp >= 8 && /拿血補/.test(S.log.map(l => l.t).join('｜')), '以血代氣沒扣命 ' + (h0 - P.hp));
    P.cds = {}; P.qi = 0; P.hp = 5; ok(/氣不夠/.test(spellWhy('liegu')), '命不夠還讓拿血補');

    // 10. 隱藏：福至、潮退之夜、以咒養咒、裂口前
    fresh(); spot(); lv('zhufa', 60); learnSk('zhixue', 'old'); P.qi = maxQi(); P.hp = 10; window.WK_ROLL = 0;
    castSpell('zhixue'); const q1 = maxQi() - P.qi;
    learnSk('zhufa_h1', 'luck'); P.qi = maxQi(); P.hp = 10; castSpell('zhixue');
    ok(q1 >= 7 && maxQi() - P.qi < 1, '福至沒免氣 ' + q1 + ' ' + (maxQi() - P.qi));
    window.WK_ROLL = undefined;
    P.corrupt = 0; corruptAdd(2); const cr0 = P.corrupt;
    learnSk('zhufa_h2', 'luck'); P.corrupt = 0; corruptAdd(2); corruptAdd(1); corruptAdd(1);
    ok(cr0 === 2 && P.corrupt === 2, '潮退之夜侵蝕沒減半 ' + cr0 + ' ' + P.corrupt);
    P.qi = maxQi(); castSpell('zhixue'); ok(P.wksClear > S.t, '施祝後霧沒散');
    P.mistAcc = 7; mistTick({}); ok(P.mistAcc === 7, '霧散時紅霧還在累積');
    fresh(); P.curse = { bk: 50, lend: null }; magicTick({}); const dk = 50 - P.curse.bk;
    learnSk('zhoufa_h1', 'luck'); P.curse.bk = 50; magicTick({}); ok(dk > 0 && Math.abs((50 - P.curse.bk) - 2 * dk) < 1e-6, '以咒養咒沒加倍 ' + dk + ' ' + (50 - P.curse.bk));
    fresh(); spot(); lv('zhoufa', 50); learnSk('liegu', 'old'); const bu0 = burstAt();
    let e1 = foe('wolf', 1); spellFx('liegu', e1); const d0 = 999 - e1.hp;
    learnSk('zhoufa_h2', 'luck'); e1.hp = 999; spellFx('liegu', e1); const d1 = 999 - e1.hp;
    ok(burstAt() === bu0 + 10 && d1 > d0 && SP.liegu.fx[0].base === 7, '裂口前沒加威力或門檻 ' + d0 + ' ' + d1 + ' ' + burstAt());

    // 11. 術的面板：新術看得到、放得上技能列；技能列的格子畫得出來
    fresh(); for (const id of ['zhufa_jingshui', 'zhufa_qiuyu', 'zhufa_anhun', 'zhoufa_fuying', 'zhoufa_zhang']) learnSk(id, 'old');
    // 會的術改到熟練頁看（panel_skill.js）：這裡驗登記表裡看得到、技能列鍵對
    const wkIds = [...skOf('zhufa'), ...skOf('zhoufa')].map(D => D.id), html = '';
    ok(['zhufa_jingshui', 'zhufa_qiuyu', 'zhufa_anhun', 'zhoufa_fuying', 'zhoufa_zhang'].every(id => wkIds.includes(id) && hasSk(id)) && skBarKey(SKT.zhoufa_zhang) === 'sp:zhoufa_zhang', '熟練頁看不到新術');
    P.bar = []; barToggle('sp:zhufa_anhun'); barToggle('sp:zhufa_qiuyu');
    for (const s of barSlots()) { const v = magicSlotView(s); ok(v.url && v.name && v.tip, '技能列格子畫不出來 ' + s.id); }

    // 12. 書：大潮遺跡的咒書殘頁、巨蟾骨架的瘴經（物品由 WC 生；這裡沒有就補一件假的）
    fresh();
    for (const [it, n] of [['bk_liegu', '咒書殘頁・裂骨'], ['bk_zhoufa_zhang', '瘴經']]) if (!ITEMS[it]) ITEMS[it] = { n, t: 'goods', v: 1, w: 0, ic: 'scroll' };
    window.WK_ROLL = 0; window.EVT_ROLL = 0.99; ODEF[O.TD_RUIN].go(5, 5);
    ok(countItem('bk_liegu') === 1, '大潮遺跡沒掉咒書殘頁 ' + logs());
    wksToad(); ok(countItem('bk_zhoufa_zhang') === 1 && wksS().toad, '巨蟾骨架沒掉瘴經');
    window.WK_ROLL = undefined; window.EVT_ROLL = undefined;

    // 13. 舊檔：沒有 P.wks、S.nh.bury 的照樣跑
    fresh(); delete P.wks; ok(wksS().fz.st === 0 && wksBuryWhy(3) !== '', '舊檔補不上預設');
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  const bad = r.fail.concat(errs);
  if (bad.length) { console.log('FAIL\n' + bad.join('\n')); process.exitCode = 1; } else console.log('skx_wk OK');
  await b.close();
})();
