// V2-WA 本事骨架（SPEC-V2-SKILL）：登記表、perk() 相容、升級自悟、舊檔轉換、補上的八條、技能列新規則、自帶 run 的主動本事、奇遇、熟練的修正。
// 用法：node v2/tests/skill.js
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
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
    const fresh = () => { newGame(); closePanel(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    // 野外一塊空地（不在鎮上、四周走得過）
    const spot = () => { for (let y = 60; y < MH - 3; y++) for (let x = 3; x < 40; x++) if (!inTown(x, y) && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [3, 0], [4, 0]].every(([dx, dy]) => passMon(x + dx, y + dy) && !OB[K(x + dx, y + dy)] && !entAt(x + dx, y + dy))) { P.x = x; P.y = y; return; } };
    const foe = (id, dx, dy) => { const e = spawnFoe(id, P.x + dx, P.y + (dy || 0)); e.bar = 0; return e; };
    const logs = (n) => S.log.slice(-(n || 8)).map(l => l.t).join('｜');

    // 1. 登記表完整：每條有 id、熟練、門檻、類、學法；規格標「舊」「補」的都在
    const all = Object.values(SKT);
    out.n = all.length;
    for (const D of all) ok(D.id && PROF[D.prof] && typeof D.lv === 'number' && ['act', 'pas'].includes(D.kind) && SK_WAY[D.way] && D.n, '登記不完整 ' + D.id);
    for (const D of all) if (D.kind === 'act') ok(D.use === 'ctx' || skBarKey(D), '主動本事上不了技能列 ' + D.id);
    for (const T of SHL_DATA.TECHS) ok(SKT[T.id] && SKT[T.id].tech === T.id && SKT[T.id].lv === T.lv, '招式沒登記 ' + T.id);
    for (const k of ['beng', 'xi', 'pozhen', 'yaying', 'zhangdeng', 'zhuhuo', 'zhixue', 'yingui', 'liegu', 'jieming']) ok(SKT[k], '殘卷、勢力技能、術沒登記 ' + k);
    for (const pf of SHL_DATA.PROFS) for (const th in pf.perks) if (!SHL_DATA.TECHS.some(T => T.prof === pf.id && T.lv === +th)) ok(SK_IX[pf.id + ':' + th], `熟練 perk 沒進表 ${pf.id} ${th}`);   // 招式那幾級是 TECHS
    for (const k of ['bo:25', 'bo:50', 'bo:75', 'diao:25', 'diao:50', 'diao:75', 'nong:25', 'nong:50', 'nong:75', 'ying:10', 'cai:30', 'zhifu:10', 'zhufa:15', 'zhoufa:50']) ok(SK_IX[k], 'perk 沒進表 ' + k);
    for (const k of ['qiang_first', 'gong_first', 'shan_flee', 'zong_trace', 'zong_ambush', 'jiao_25', 'tan_25', 'shuo_25']) ok(SKT[k] && SKT[k].way === 'self', '補上的八條沒登記 ' + k);
    let dup = ''; try { skDef({ id: 't_slash', prof: 'dao', lv: 1, n: 'x' }); } catch (e) { dup = e.message; }
    ok(/重複/.test(dup), '同一個 id 重複登記沒有丟錯');
    ok(PROF.tou.locked === false && !/下一版/.test(PROF.tou.how), '偷竊還寫著下一版開放');
    ok(profRank(0) === '生手' && profRank(10) === '入門' && profRank(25) === '熟手' && profRank(50) === '好手' && profRank(75) === '行家' && profRank(100) === '宗師', '境界名不對');
    ok(skHowOf('dao').some(t => /操練/.test(t)) && skHowOf('jiao').some(t => /40 步/.test(t)), 'skHow 沒登記');

    // 2. perk() 相容：門檻前 false、到了 true；對不到表的照舊看等級
    fresh();
    for (const k in SK_IX) {
      const [pf, th] = k.split(':'); P.prof[pf].lv = +th - 1; delete P.sk[SK_IX[k]];
      if (SKT[SK_IX[k]].way !== 'self') continue;
      ok(!perk(pf, +th), 'perk 門檻前就有 ' + k); P.prof[pf].lv = +th; ok(perk(pf, +th), 'perk 門檻到了沒有 ' + k);
    }
    P.prof.dao.lv = 98; ok(!perk('dao', 99), '對不到表的 perk 門檻前就有'); P.prof.dao.lv = 99; ok(perk('dao', 99), '對不到表的 perk 不照等級');

    // 3. 升級自悟：刀劍 0 → 30 學會橫斬、撩刀、流血刀法，各主素質 +1（25 那級不加兩次）；奪命改成師，不會自己會；挖礦 25 落石有數只加一次
    fresh();
    let n = 0; while (profLv('dao') < 30 && n++ < 2000) gainProf('dao', 30);
    out.daoSk = Object.keys(P.sk);
    ok(['t_slash', 'dao_bleed', 'dao_liao', 't_execute'].every(k => k in P.sk) && P.bar.join() === 'tc:t_slash,bn:dao_liao,tc:t_execute', '刀劍升到 30 沒學會或沒上列 ' + out.daoSk + ' ' + P.bar);
    const up = S.log.filter(l => /^膂力 \+1（/.test(l.t)).length;
    ok(up === 4, '刀劍 0→30 主素質 +1 應 4 次（每學會一條 +1：橫斬以外的流血刀法、撩刀、奪命……） ' + up);
    ok(/刀劍 25：領悟「流血刀法」/.test(S.log.map(l => l.t).join('｜')), '被動本事沒寫領悟');
    S.log.length = 0; n = 0; while (profLv('kuang') < 25 && n++ < 2000) gainProf('kuang', 30);
    ok(S.log.filter(l => /膂力 \+1/.test(l.t)).length === skOf('kuang').filter(D => D.way === 'self' && D.lv <= 25).length && 'kuang_rock' in P.sk, '挖礦 0→25 主素質 +1 不是每條悟一次 ' + logs());   // 第二段各項會補門檻 25 以下的悟
    S.log.length = 0; n = 0; while (profLv('yi') < 26 && n++ < 2000) gainProf('yi', 30);
    ok('yi_25' in P.sk && S.log.filter(l => /口才 \+1/.test(l.t)).length === Object.keys(P.sk).filter(k => SKT[k].prof === 'yi').length, '議價 25 主素質 +1 不是一條一次');   // 第二段在 25 以下加了自悟的本事，每條各 +1

    // 4. 舊檔轉換：沒有 P.sk 的檔讀進來一次轉好；技能列寫成當下看得到的八格
    fresh();
    Object.assign(P.prof.dao, { lv: 32 }); P.prof.shan.lv = 20; P.prof.ying.lv = 12; P.prof.qiang.lv = 30;
    P.spells = ['zhuhuo']; P.skills = ['beng', 'xi']; P.bar = ['pot_hp', 'sp:zhuhuo', 'sk:beng', 'bread', 'fu_hushen', 'fu_dingpo', 'tinder'];
    delete P.sk; delete P.skp; delete P.skh; delete P.skRead;
    const attr0 = JSON.stringify(P.attr), sv = serialize();
    ok(loadState(sv), '舊檔讀不進來');
    out.oldSk = Object.keys(P.sk).sort(); out.oldBar = P.bar;
    for (const k of ['t_slash', 't_execute', 'dao_bleed', 't_evade', 'ying_drill', 't_thrust', 't_sweep', 'qiang_first', 'zhuhuo', 'beng', 'xi']) ok(k in P.sk, '舊檔轉換少了 ' + k);
    ok(!('pozhen' in P.sk) && !('t_aim' in P.sk) && !('shan_flee' in P.sk), '舊檔轉換多給了');
    ok(P.bar.join() === 'tc:t_slash,tc:t_execute,tc:t_evade,pot_hp,sp:zhuhuo,sk:beng,bread,fu_hushen', '舊檔技能列不是當下看得到的八格 ' + P.bar);
    ok(JSON.stringify(P.attr) === attr0, '舊檔轉換不該加素質');
    ok(P.skp && P.skh && P.skRead, '舊檔沒補 P.skp、P.skh、P.skRead');
    const keep = P.bar.join(); ok(loadState(serialize()) && P.bar.join() === keep, '有 P.sk 的檔又被轉了一次');
    // 讀檔途中、skFix 之前就被問 hasSk（畫面先畫）：不能生出空的 P.sk 吃掉轉換
    { const M0 = magicFix; let asked = null; magicFix = function () { asked = [hasSk('t_slash'), hasSk('dao_bleed'), 'sk' in P]; return M0.apply(this, arguments); };
      try { ok(loadState(sv), '舊檔（先問 hasSk）讀不進來'); } finally { magicFix = M0; }
      ok(asked && asked[0] && asked[1] && !asked[2], 'skFix 前問 hasSk 答錯或生出了 P.sk ' + asked);
      for (const k of ['t_execute', 't_sweep', 'zhuhuo', 'beng', 'xi']) ok(k in P.sk, '先問過 hasSk 的舊檔轉換少了 ' + k);
      ok(P.bar.join() === keep, '先問過 hasSk 的舊檔技能列沒轉 ' + P.bar); }
    for (const D of Object.values(SKT)) if (D.kind === 'act' && D.run && (D.use === 'fight' || D.use === 'both')) ok(SHL_DATA.ATB.ACT[D.id] && SHL_DATA.ATB.ACT[D.id].w === (D.hv || 100), '行動條的表（ATB.ACT）缺或跟 hv 不一樣 ' + D.id);
    fresh(); ok(P.sk && !Object.keys(P.sk).length && Array.isArray(P.bar) && !P.bar.length, '新開局沒有空的 P.sk 或技能列');

    // 5. P.spells／P.skills 與 P.sk 一致：學會時兩邊都寫；陣列裡有的也當作會
    fresh(); P.gold = 200; gd('yaobang').rank = 1;
    ok(teachZhu('zhuhuo') === '' && hasSk('zhuhuo') && P.spells.includes('zhuhuo') && onBar('sp:zhuhuo') && qiOn(), '教祝沒走 learnSk');
    addItem('scroll_beng', 1); readScroll(P.inv.findIndex(i => i.id === 'scroll_beng'));
    ok(hasSk('beng') && hasSkill('beng') && P.skills.includes('beng') && onBar('sk:beng'), '殘卷沒走 learnSk');
    P.skills.push('xi'); ok(hasSk('xi') && 'xi' in P.sk, '陣列裡有的調息沒當作會');
    ok(!hasSk('pozhen') && !hasSkill('pozhen'), '沒學的破陣卻會');

    // 6. skState、skLack
    fresh(); P.prof.dao.lv = 26; P.prof.qiang.lv = 35;
    ok(skState('dao_bleed') === 'have' && skState('t_execute') === 'far' && /刀劍還差 4 級/.test(skLack('t_execute')), 'skState／skLack 不對 ' + skLack('t_execute'));
    ok(skState('pozhen') === 'ready' && /找/.test(skLack('pozhen')) && /破曉聲望/.test(skLack('pozhen')), '請教的差什麼沒寫 ' + skLack('pozhen'));
    if (!SKT.t_noteach) skDef({ id: 't_noteach', prof: 'zhoufa', lv: 0, way: 'teach', n: '沒人教的', teach: [] });   // 裂骨咒第二段有師父了（skx_wk.js），另補一條假的
    ok(/還沒有人教/.test(skLack('t_noteach')) && /找沼民寨主/.test(skLack('liegu')) && /要讀《/.test(skLack('beng')), '書、沒人教的差什麼不對 ' + skLack('liegu') + ' ' + skLack('beng'));

    // 7. 奇遇與聽說（測試用的假本事）：沒摸到 unknown；聽說、過半看得到；次數到了熟練不夠先記著，熟練到了那一刻領悟
    skDef({ id: 'dao_t1', prof: 'dao', lv: 28, hid: 1, way: 'luck', n: '測試奇遇', d: '測試', luck: { n: 4, hint: '測試提示' } });
    skDef({ id: 'dao_t2', prof: 'dao', lv: 0, hid: 1, way: 'luck', n: '測試際遇', d: '測試', luck: { kind: 'find', n: 9, hint: '找到一個地方' } });
    ok(SKT.dao_t2.luck.n === 1 && skState('dao_t1') === 'unknown', '奇遇沒預設或不是 unknown');
    skLuck('dao_t1'); ok(skState('dao_t1') === 'unknown', '一次就露了');
    skLuck('dao_t1'); ok(skState('dao_t1') === 'far' && /（2／4）/.test(skLack('dao_t1')), '過半沒露出來 ' + skLack('dao_t1'));
    skLuck('dao_t1', 2); ok(!hasSk('dao_t1') && P.skp.dao_t1 === 4, '熟練不夠卻領悟了');
    n = 0; while (profLv('dao') < 28 && n++ < 500) gainProf('dao', 30);
    ok(hasSk('dao_t1') && /忽然明白了——〈測試奇遇〉/.test(logs(12)), '熟練到了沒領悟奇遇 ' + logs());
    skHeard('dao_t2'); ok(skState('dao_t2') === 'ready', '聽說過的沒露出來');
    ok(skLuck('dao_t2') && hasSk('dao_t2'), '找到一處沒當場領悟');

    // 8. 技能列：P.bar 唯一來源、不插隊、滿了一句；兵器不對變暗
    fresh(); spot();
    P.bar = ['pot_hp', 'bread', 'fu_hushen', 'fu_dingpo', 'tinder', 'sp:zhuhuo', 'sk:beng', 'ration'];
    n = 0; while (profLv('dao') < 10 && n++ < 400) gainProf('dao', 30);
    ok(hasSk('t_slash') && !onBar('tc:t_slash') && P.bar.length === 8 && barSlots()[0].id === 'pot_hp', '技能列滿了還插隊 ' + P.bar);
    ok(/技能列滿了/.test(logs()), '技能列滿了沒說 ' + logs());
    P.bar = []; ok(barToggle('tc:t_slash') && barSlots()[0].k === 'tech', '招式放不回技能列');
    unequip('main'); const why = slotWhy(barSlots()[0]), v = slotView(barSlots()[0]);
    ok(/要拿刀劍/.test(why) && v.dim && /要拿刀劍/.test(v.tip), '兵器不對沒變暗或沒說 ' + why);
    renderSkillBar(); ok($('skills').querySelector('.sk.none') && barSlots().length === 1, '技能列上兵器不對的招式不見了或沒變暗');
    ok(useSlot(0) === '' && /要拿刀劍/.test(logs(1)), '兵器不對還用得出');

    // 9. 登記表自帶 run 的主動本事（測試用）：戰鬥中走命中、冷卻、疲累、後搖；戰鬥外才能用的；ctx 不上列
    fresh(); spot(); P.bar = [];
    skDef({ id: 'dao_test', prof: 'dao', lv: 0, kind: 'act', way: 'teach', n: '試刀', d: '測試', use: 'fight', cd: 3, fat: 5, hv: 80, run(ctx) { window.T_CTX = ctx; ctx.hit(ctx.tgt, 2, { sure: 1 }); } });
    skDef({ id: 'dao_test_f', prof: 'dao', lv: 0, kind: 'act', way: 'teach', n: '磨刀', d: '測試', use: 'field', run() { window.T_FIELD = (window.T_FIELD || 0) + 1; } });
    skDef({ id: 'dao_test_c', prof: 'dao', lv: 0, kind: 'act', way: 'teach', n: '討價', d: '測試', use: 'ctx' });
    learnSk('dao_test', 'teach'); learnSk('dao_test_f', 'teach'); learnSk('dao_test_c', 'teach');
    ok(P.bar.join() === 'bn:dao_test,bn:dao_test_f' && hasSk('dao_test_c'), '自帶 run 的本事上列不對 ' + P.bar);
    const w = foe('wolf', 1, 0); w.hp = w.mhp = 999; w.aw = 1; P.fat = 10;
    ok(useSlot(0) === 'done' && w.hp < 999 && P.cds.dao_test === 3 && Math.round(P.fat) === 15 && T_CTX.fight && T_CTX.tgt === w && T_CTX.foes.includes(w), '自帶 run 的本事打不出去 ' + [w.hp, JSON.stringify(P.cds), P.fat]);
    ok(useSlot(0) === '' && /還要/.test(slotWhy(barSlots()[0])), '冷卻中還能用');
    ok(/戰鬥外才能用/.test(slotWhy(barSlots()[1])) && slotView(barSlots()[1]).dim && useSlot(1) === '' && !window.T_FIELD, '戰鬥中戰鬥外的本事沒擋');
    w.dead = 1; ok(useSlot(1) === 'done' && window.T_FIELD === 1, '戰鬥外的本事按了沒動');

    // 10. 補上的八條
    // 長兵 25 先制：開打後第一手後搖 ×0.7（敵人的條少跑三成）
    const firstRun = (lv) => {
      fresh(); spot(); P.prof.qiang.lv = lv; addItem('spear', 1); equip('spear');
      const e = foe('wolf', 4, 0); e.aw = 0; monTurn(e); const has = !!P._first;
      e.bar = -500; endTurn(); const d1 = e.bar + 500; e.bar = -500; endTurn(); return [has, d1, e.bar + 500];   // 條從 −500 起，這兩手牠都不會出手，看條跑了多少
    };
    const f0 = firstRun(0), f1 = firstRun(25); out.first = [f0, f1];
    ok(!f0[0] && f1[0] && Math.abs(f0[1] - f0[2]) < 0.01 && Math.abs(f1[1] / f1[2] - 0.7) < 0.02, '先制不對 ' + JSON.stringify(out.first));
    // 弓弩 25 先射：敵人發覺你、還沒貼上來就先白射一箭
    const shotRun = (lv) => { fresh(); spot(); P.prof.gong.lv = lv; P.attr.shen = 11; addItem('bow', 1); equip('bow'); const e = foe('wolf', 4, 0); e.aw = 0; S.log.length = 0; monTurn(e); return /先射的一箭/.test(logs()); };
    ok(!shotRun(0) && shotRun(25), '先射沒有射');
    // 追蹤 50 伏擊：你先動手時，同一群其他的條從 −40 起算
    const ambRun = (lv) => { fresh(); spot(); P.prof.zong.lv = lv; const a = foe('wolf', 1, 0), c = foe('wolf', 3, 0); a.lair = c.lair = 0; a.aw = c.aw = 0; a.hp -= 1; monTurn(a); return [a.bar, c.bar]; };
    out.amb = [ambRun(0), ambRun(50)];
    ok(out.amb[0][1] === 0 && out.amb[1][1] === -40 && out.amb[1][0] <= -50, '伏擊不對 ' + JSON.stringify(out.amb));
    // 閃躲 25 走為上：甩掉追兵早 8%；逃離差役 +8%
    const fleeRun = (lv) => { fresh(); spot(); P.prof.shan.lv = lv; const e = foe('wolf', 0, 12); e.hx = e.x; e.hy = e.y; e.aw = 1; e.seen = S.t - 19; P._away = 0; monTurn(e); return [e.aw, fleeP()]; };
    const fl0 = fleeRun(0), fl1 = fleeRun(25); out.flee = [fl0, fl1];
    ok(fl0[0] === 1 && fl1[0] === 0 && Math.abs(fl1[1] - fl0[1] - 0.08 - LAW.CHECK.flee.kShan * 25) < 0.001, '走為上不對 ' + JSON.stringify(out.flee));
    // 追蹤 25 辨痕：獸跡看得出往哪、多久
    fresh(); beastInit(); const li = LAIRS.findIndex(l => l.tr && S.ents.some(e => !e.dead && e.lair === LAIRS.indexOf(l)));
    ok(li >= 0 && trackRead(li) === '', '沒辨痕卻看得出');
    P.prof.zong.lv = 25; out.trace = trackRead(li); ok(/辨痕：往.+邊去/.test(out.trace), '辨痕沒寫方向 ' + out.trace);
    // 腳力 25 眼觀六路：野外遇險 −20%（北坡劫道口用固定擲骰驗：0.27 沒本事被伏擊，有本事不會）
    fresh(); ok(jiaoRisk() === 1, '沒本事遇險就減了'); P.prof.jiao.lv = 25; ok(jiaoRisk() === 0.8, '眼觀六路沒 ×0.8');
    ok(0.27 < XB.amb && 0.27 >= XB.amb * jiaoRisk(), '北坡劫道口的機率沒乘到');
    // 探聞 25 聽話聽音：傳聞多一句判斷
    fresh(); ok(rumorJudge({ kind: 'vein' }) === '', '沒本事就有判斷'); P.prof.tan.lv = 25; ok(/像真的/.test(rumorJudge({ kind: 'vein' })) && /像真的/.test(rumorJudge({ kind: 'people' })), '聽話聽音沒有判斷');
    // 說服 25 好說話：買路錢減半
    fresh(); const fee = qqFee(); ok(qqToll() === fee, '沒本事買路錢就減了'); P.prof.shuo.lv = 25; ok(qqToll() === Math.ceil(fee / 2), '好說話買路錢沒減半 ' + qqToll() + '/' + fee);

    // 11. 熟練的修正：腳力有來源、操練到 40、卸力只算一次
    fresh(); spot(); S.t = 1440 + 12 * 60; const jx = JSON.stringify(P.prof.jiao); P.jiaoN = 0; for (let i = 0; i < 40 && P.jiaoN + 2 < 40; i++) jiaoStep(); ok(JSON.stringify(P.prof.jiao) === jx, '不到 40 步就長腳力');
    for (let i = 0; i < 2; i++) jiaoStep(); ok(JSON.stringify(P.prof.jiao) !== jx, '走滿 40 步腳力沒長');
    P.prof.dao.lv = 40; P.gold = 100; const g0 = P.gold; S.log.length = 0; milDrill(P.x, P.y);
    ok(P.gold === g0 && /教頭只教得了底子/.test(logs()), '刀劍 40 還在木人樁長 ' + logs());
    fresh(); spot(); unequip('main'); P.prof.quan.lv = 25; ok(Math.abs(hurtMult() / (1 - armorVal() / (armorVal() + 30)) - 0.85) < 1e-9, '卸力倍率不對');
    return { out, fail };
  });
  // 12. 原始碼：不再有 gainProf('li', …)（li 是素質不是熟練）
  const dir = path.resolve(__dirname, '../js'), bad = fs.readdirSync(dir).filter(f => f.endsWith('.js') && /gainProf\(\s*['"]li['"]/.test(fs.readFileSync(path.join(dir, f), 'utf8')));
  if (bad.length) r.fail.push('還有 gainProf(\'li\') ' + bad);
  console.log(JSON.stringify(r.out));
  if (errs.length) r.fail.push('頁面錯誤 ' + errs.slice(0, 3).join(' / '));
  console.log(r.fail.length ? 'FAIL ' + JSON.stringify(r.fail, null, 1) : 'skill ok');
  await b.close();
  process.exit(r.fail.length ? 1 : 0);
})();
