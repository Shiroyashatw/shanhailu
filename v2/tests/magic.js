// V2-S 術與氣、殘卷。用法：node v2/tests/magic.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {}, near = (a, b, t) => Math.abs(a - b) <= (t || 0.2);
    newGame(); closePanel();
    for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
    // 野外空地
    const free = (x, y) => passMon(x, y) && !OB[K(x, y)] && !entAt(x, y);
    out: for (let y = 60; y < MH - 3; y++) for (let x = 3; x < 40; x++) if ([[0, 0], [1, 0], [-1, 0], [2, 0], [3, 0]].every(([dx, dy]) => free(x + dx, y + dy))) { P.x = x; P.y = y; break out; }
    const foe = (id, dx) => { const e = spawnFoe(id, P.x + dx, P.y); e.bar = 0; e.guard = 0; return e; };
    const clear = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; P._chant = null; P.cds = {}; };

    // 1. 氣：沒學術沒有氣條；學會第一個祝，上限 = 10 + 心志 + 悟性 + floor(祝法÷5)（+ 骨符 4），滿的
    ok(!qiOn() && P.qi === 0, '開局不該有氣');
    refreshHUD(); ok($('b-qi').classList.contains('off'), '沒學術時氣條該是暗的空條');
    P.gold = 200; ok(teachZhu('zhuhuo') !== '' && !knows('zhuhuo'), '沒入窯幫不該學到祝火（V2-Y：祝火由窯幫把頭以上學）');
    gd('yaobang').rank = 1; ok(teachZhu('zhuhuo') === '' && knows('zhuhuo') && P.gold === 180, '窯幫把頭向老礦工學祝火（20 兩）失敗');
    ok(teachZhu('zhixue') !== '' && !knows('zhixue'), '祝法 0 不該學得到止血祝（門檻 10）');
    // 學會本事主素質 +1（SPEC-V2-SKILL 5.1）：祝法靠心志，學會祝火心志 11
    out.max = maxQi(); ok(attrVal('xin') === 11 && out.max === 31 && P.qi === 31, '氣上限應為 31（心志 11）' + out.max + ' ' + P.qi);
    refreshHUD(); ok(!$('b-qi').classList.contains('off') && $('b-qi').textContent.includes('31/31'), '狀態卡氣條不對');
    P.prof.zhufa.lv = 12; addItem('amulet', 1); equip('amulet'); ok(maxQi() === 37, '祝法 12、骨符：上限應 37 ' + maxQi());
    unequip('amulet'); P.prof.zhufa.lv = 0;
    // 回復：醒著 1 小時 +0.5；打坐 1 小時 +25%；待機 +2；睡床回滿
    P.qi = 10; passTime(60, {}); ok(Math.abs(P.qi - 10.5) < 0.01, '醒著一小時應 +0.5 ' + P.qi);
    P.qi = 10; P.sat = 80; sitQi(); ok(Math.abs(P.qi - 17.75) < 0.1, '打坐一小時應 +7.75（31×25%）' + P.qi);
    P.qi = 10; idleTurn(); ok(P.qi >= 12 && P.qi < 12.1, '待機應 +2 ' + P.qi);
    P.qi = 0; sleepUntilMorning(); ok(P.qi === maxQi(), '睡床應回滿 ' + P.qi);

    // 2. 研讀：崩岩擊殘卷學會、上技能列；殘頁門檻不夠學不會、頁還在
    addItem('scroll_beng', 1); useItem(P.inv.findIndex(i => i.id === 'scroll_beng'));
    ok(hasSkill('beng') && !countItem('scroll_beng') && onBar('sk:beng'), '研讀崩岩擊殘卷沒學會');
    ok(barSlots().some(s => s.k === 'skill' && s.id === 'beng') && barSlots().some(s => s.k === 'spell' && s.id === 'zhuhuo'), '技能列沒排入崩岩擊、祝火');
    SHL_DATA.ITEMS.page_t = { spell: 'zhixue' }; ITEMS.page_t = { n: '止血祝殘頁', t: 'scroll', v: 1, w: 0, ic: 'scroll' };
    addItem('page_t', 1); useItem(P.inv.findIndex(i => i.id === 'page_t'));
    ok(!knows('zhixue') && countItem('page_t') === 1, '祝法 0 不該讀懂止血祝殘頁');
    P.prof.zhufa.lv = 10; useItem(P.inv.findIndex(i => i.id === 'page_t'));
    ok(knows('zhixue') && !countItem('page_t'), '祝法 10 應讀懂止血祝殘頁');
    P.prof.zhufa.lv = 0;
    addItem('page_wufen', 1); useItem(P.inv.findIndex(i => i.id === 'page_wufen')); ok(!knows('wufen') && countItem('page_wufen'), '霧經殘頁不該學得到');
    // 崩岩擊：170%，冷卻 5（第 37 批 7P：冷卻 3 → 5；打防禦中吃七成，不再全穿）
    const mt = monTurn; monTurn = () => {};
    const w0 = foe('wolf', 1); w0.hp = w0.mhp = 999;
    const bi = barSlots().findIndex(s => s.id === 'beng'); const used = useSlot(bi), cd = P.cds.beng; for (let i = 0; i < 8 && w0.hp === 999; i++) { P.cds.beng = 0; useSlot(bi); }   // 沒打中（命中約八成六）就再出幾次
    ok(used === 'done' && w0.hp < 999 && cd === 5, '崩岩擊沒打出去或冷卻不對 ' + JSON.stringify(P.cds));
    clear();

    // 3. 放祝火：扣 8 氣，吟唱中不生效，唸完才打中（9 + 術力 − 護甲/2），且不早於吟唱
    const w = foe('wolf', 3); w.hp = w.mhp = 999; P.qi = 30;
    const wh0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = () => 'clear';   // V2-9C：祝火接上元素，雨天會變弱，這裡固定晴天；打中後著火，後搖那一拍多燒 EL.FIRE.dmg
    const zi = barSlots().findIndex(s => s.id === 'zhuhuo');
    ok(useSlot(zi) === 'done' || P._chant, '祝火放不出去');
    ok(near(P.qi, 22), '祝火應扣 8 氣 ' + P.qi);
    ok(P._chant && w.hp === 999, '吟唱還沒完就生效了');
    out.steps = 1; while (P._chant) { chantStep(); out.steps++; }
    const want = Math.max(1, Math.round(9 + spPower('zhuhuo') - FOE.wolf.armor / 2)) + EL.FIRE.dmg;
    SHL_TIME.weatherHere = wh0; ok(elHas(w, 'fire'), '祝火沒讓敵人著火');
    out.dmg = 999 - w.hp; ok(out.steps === 3 && out.dmg === want, `祝火應唸 3 步、傷害 ${want}，實際 ${out.steps} 步 ${out.dmg}`);
    ok(P.prof.zhufa.xp > 0, '放祝沒練到祝法');
    clear();
    // 止血祝：打鬥中回生命並止血
    const w1 = foe('wolf', 4); w1.hp = w1.mhp = 999; P.hp = 30; P.bleed = 3; P.qi = 30;
    castSpell('zhixue'); while (P._chant) chantStep();
    ok(P.hp >= 30 + 12 - 2 && P.bleed === 0, '止血祝應回 12 以上並止血 ' + P.hp + ' ' + P.bleed);
    clear();

    // 4. 吟唱中挨重擊必斷，退一半氣
    const boar = foe('boar', 1); boar.hp = boar.mhp = 999; P.qi = 30; P.hp = 999;
    castSpell('zhuhuo', boar); ok(P._chant && near(P.qi, 22), '吟唱沒開始');
    for (let i = 0; i < 50 && P._chant; i++) { boar.charged = 1; foeAct(boar); }
    ok(!P._chant && near(P.qi, 26), '重擊沒打斷或沒退一半氣 ' + P.qi);
    // 吟唱中走開也散、退一半
    P.qi = 30; P.cds = {}; castSpell('zhuhuo', boar); tryMove(-1, 0); ok(!P._chant && near(P.qi, 26), '吟唱中走開應散掉並退一半氣 ' + P.qi);
    clear(); monTurn = mt;

    // 5. 咒：裂骨咒每次反噬 +15、命 −3、疲 +4；60 起咒噬・重（生命上限 ×0.85）；到 100 發作扣 20% 生命、回 60
    P.spells.push('liegu'); P.bar.push('sp:liegu');
    monTurn = () => {}; const w2 = foe('wolf', 2); w2.hp = w2.mhp = 999;
    P.qi = 30; P.hp = maxHp(); const hp0 = P.hp, fat0 = P.fat, h0 = hitChance();
    castSpell('liegu', w2); ok(near(P.curse.bk, 15) && near(P.hp, hp0 - 3) && Math.round(P.fat - fat0) >= 4 && w2.hp < 999 && !P._chant, '裂骨咒反噬或傷害不對 ' + JSON.stringify(P.curse) + ' ' + P.hp);
    P.cds = {}; P.curse.bk = 16; castSpell('liegu', w2); ok(P.curse.bk >= 30 && hitChance() < h0, '反噬 30 應命中 −5%');
    const mh = maxHp(); P.curse.bk = 60; ok(maxHp() === Math.round(mh * 0.85), '咒噬・重應生命上限 ×0.85');
    P.curse.bk = 90; P.hp = maxHp(); P.cds = {}; const mh2 = maxHp(), hp1 = P.hp;
    castSpell('liegu', w2); out.burst = hp1 - P.hp;
    ok(near(P.curse.bk, 60) && near(out.burst, 3 + Math.round(mh2 * 0.2), 0.5), '反噬到 100 應發作 ' + JSON.stringify(P.curse) + ' 扣 ' + out.burst + ' 上限 ' + mh2);
    clear(); P.curse.bk = 60; passTime(60, {}); ok(near(P.curse.bk, 55), '反噬值每小時應 −5 ' + P.curse.bk);
    clear(); monTurn = mt;

    // 6. 舊存檔沒有氣：補 0；有術沒氣：補滿
    const o = JSON.parse(serialize()); delete o.player.qi; delete o.player.spells; delete o.player.skills;
    ok(loadState(o) && P.qi === 0 && Array.isArray(P.spells) && Array.isArray(P.skills), '舊存檔沒補上氣 ' + P.qi);
    const o2 = JSON.parse(serialize()); o2.player.spells = ['zhuhuo']; delete o2.player.qi;
    ok(loadState(o2) && P.qi === maxQi(), '會術的舊存檔該補滿氣 ' + P.qi);
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  if (errs.length) r.fail.push('頁面錯誤：' + errs.join(' | '));
  await b.close();
  if (r.fail.length) { console.log('失敗：\n' + r.fail.join('\n')); process.exit(1); }
  console.log('magic：全部通過');
})();
