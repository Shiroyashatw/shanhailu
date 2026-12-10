// V2-WF 武藝乙：盾防、閃躲、輕甲、重甲的新本事（skx_wf.js）。每條驗效果；主動的驗能用、冷卻、不能用的理由。
// 用法：node v2/tests/skx_wf.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; window.WFSEQ = null; const R0 = Math.random; Math.random = () => (window.WFSEQ ? (window.WFSEQ.length ? window.WFSEQ.shift() : 0.5) : R0()); });   // game.js 的 rnd 是載入時抓的 Math.random
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    const logs = (n) => S.log.slice(-(n || 6)).map(l => l.t).join('｜');
    const spot = () => { for (let y = 60; y < MH - 3; y++) for (let x = 3; x < 40; x++) if (!inTown(x, y) && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [3, 0], [4, 0]].every(([dx, dy]) => passMon(x + dx, y + dy) && !OB[K(x + dx, y + dy)] && !entAt(x + dx, y + dy))) { P.x = x; P.y = y; return; } };
    const fresh = () => { newGame(); closePanel(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; spot(); unequip('chest'); P.hp = maxHp(); P.fat = 10; S.t = 1440 + 600; };
    const foe = (id, dx, dy) => { const e = spawnFoe(id, P.x + dx, P.y + (dy || 0)); e.bar = 0; e.aw = 1; e.seen = S.t; return e; };
    const wear = (s, id) => { addItem(id, 1); equip(id); };
    const learn = (id) => learnSk(id, 'luck');
    const forget = (id) => delete P.sk[id];
    // rnd 固定：回傳一串，用完回 0.5
    window.WFSEQ = [];   // 擲骰照這一串，用完回 0.5
    // 打一下：intent 固定成 k；回傳受的傷
    const hitMe = (e, k, rolls) => { e.charged = k === 'heavy' ? 1 : 0; FOE[e.mon].pat = [k === 'heavy' ? 'atk' : k]; e.pi = 0; window.WFSEQ = (rolls || [0.99]).concat([0]); const h = P.hp; foeAct(e); return h - P.hp; };
    const avg = (f, n) => { let t = 0; for (let i = 0; i < (n || 1); i++) t += f(); return t / (n || 1); };
    const pat0 = {}; for (const k in FOE) pat0[k] = FOE[k].pat.slice(); const dm0 = FOE.wolf.dmg; FOE.wolf.dmg = [40, 40];

    // 0. 登記：26 條、門檻、學法、隱藏、圖示與說明；鴉影門檻 30
    const ids = ['dun_jia', 'dun_tui', 'dun_lidun', 'dun_hu', 'dun_bi', 'dun_h1', 'dun_h2', 'shan_ce', 'shan_dian', 'shan_gun', 'shan_tuo', 'shan_qing', 'shan_h1', 'shan_h2',
      'qing_shu', 'qing_shou', 'qing_xie', 'qing_tie', 'qing_ye', 'qing_h2', 'zhong_zhan', 'zhong_tie', 'zhong_xing', 'zhong_zhuang', 'zhong_dun', 'zhong_h2'];
    for (const id of ids) { const D = SKT[id]; ok(D && D.ic && D.d && D.n, '沒登記或缺圖示、說明 ' + id); if (D && /_h\d$/.test(id)) ok(D.hid && D.way === 'luck' && D.luck && D.luck.hint, '隱藏本事登記不對 ' + id); }
    for (const id of ['dun_lidun', 'dun_hu', 'shan_gun', 'qing_ye', 'zhong_xing', 'zhong_zhuang']) ok(SKT[id].way === 'teach' && SKT[id].teach.every(t => DEF[t.who]), '師父找不到 ' + id);
    ok(SKT.qing_tie.way === 'book' && SKT.qing_tie.bk.at.includes('pipu'), '貼身的書沒登記');
    ok(SKT.yaying.lv === 30 && SKT.yaying.prof === 'shan', '鴉影門檻不是閃躲 30');
    ok(skHowOf('qing').some(t => /趕路/.test(t)) && skHowOf('zhong').some(t => /趕路/.test(t)), '輕甲重甲沒寫怎麼練');
    for (const id of ['dun_tui', 'dun_lidun', 'dun_hu', 'shan_dian', 'qing_shou', 'zhong_tie', 'zhong_zhuang']) ok(SHL_DATA.ATB.ACT[id] && SHL_DATA.ATB.ACT[id].w === SKT[id].hv, 'W 表缺 ' + id);

    // 1. 架擋：持盾防禦時多擋一成
    fresh(); wear('off', 'buckler'); let w = foe('wolf', 1);
    const blk = () => { P.defend = 1; P.hp = maxHp(); return hitMe(w, 'atk', [0.99, 0.99]); };
    forget('dun_jia'); P.prof.dun.lv = 0; const b0 = avg(blk, 1); learn('dun_jia'); const b1 = avg(blk, 1);
    out.jia = [b0, b1]; ok(b1 < b0, '架擋沒多擋 ' + out.jia);

    // 2. 推盾：沒盾不能用；能用、冷卻、對方條歸零
    fresh(); learn('dun_tui'); ok(/要持盾/.test(skWhy('dun_tui')), '沒盾推盾沒寫理由 ' + skWhy('dun_tui'));
    wear('off', 'buckler'); w = foe('wolf', 1); w.bar = 80; w.hp = w.mhp = 999; window.WFSEQ = [0, 0.99];
    skUse('dun_tui', w); ok(/頂了出去/.test(logs()) && w.hp < 999, '推盾沒把條推回去或沒打中 ' + w.bar + ' ' + logs());
    ok(/還要/.test(skWhy('dun_tui')), '推盾沒冷卻');

    // 3. 立盾：受傷減半、後搖 200、沒盾不能用
    fresh(); learn('dun_lidun'); foe('wolf', 3).bar = -9999; ok(/要持盾/.test(skWhy('dun_lidun')), '沒盾立盾沒寫理由'); wear('off', 'buckler'); w = foe('wolf', 1);
    P.defend = 1; P.hp = maxHp(); const l0 = hitMe(w, 'atk', [0.99, 0.99]);
    w.bar = -9999; skUse('dun_lidun'); ok(P.defend && P.wfLi, '立盾沒舉起來'); P.hp = maxHp(); const l1 = hitMe(w, 'atk', [0.99, 0.99]);
    out.li = [l0, l1]; ok(l1 < l0, '立盾沒減半 ' + out.li); ok(/還要/.test(skWhy('dun_lidun')), '立盾沒冷卻');

    // 4. 護人：沒同行的人變暗；有的話替他擋
    fresh(); learn('dun_hu'); wear('off', 'buckler'); foe('wolf', 3);
    ok(/同行的人/.test(skWhy('dun_hu')), '沒同行的人護人沒寫理由 ' + skWhy('dun_hu'));
    const mate = S.ents.find(e => e.k === 'npc' && !e.dead && !isKid(e)); mate.follow = 1; mate.x = P.x; mate.y = P.y + 1; mate.hp = mate.mhp = 50;
    ok(skWhy('dun_hu') === '', '有同行的人護人還是不能用 ' + skWhy('dun_hu'));
    skUse('dun_hu'); w = foe('wolf', 0, 2); window.WFSEQ = [0, 0.99]; const ph = P.hp, mh = mate.hp; attack(w, mate);
    ok(mate.hp === mh && P.hp < ph && /替/.test(logs()), '護人沒替同伴擋 ' + logs()); mate.follow = 0;

    // 5. 盾不離臂、滾地：陷阱與坑道落石
    fresh(); P.hp = 500; const trap = () => { const h = P.hp; trapSpring('rock'); return h - P.hp; };
    const tr0 = trap(); wear('off', 'buckler'); learn('dun_bi'); const tr1 = trap(); learn('shan_gun'); const tr2 = trap();
    out.trap = [tr0, tr1, tr2]; ok(tr1 < tr0 && tr2 < tr1, '落石陷阱沒減 ' + out.trap);
    const area = Object.keys(AREA_ID).find(a => { const W = SHL_DATA.WILDS[AREA_ID[a]]; return W && W.ambush && !W.ambush.enemy && W.ambush.p > 0; });
    if (area) { const A = SHL_DATA.WILDS[AREA_ID[area]].ambush; window.WFSEQ = [0, 0.99]; const h = P.hp; gatherMishap(area, A.on); out.rock = h - P.hp; ok(out.rock > 0 && out.rock <= 4, '坑道落石沒減 ' + out.rock + ' ' + logs()); }
    else ok(false, '找不到坑道落石的地方');
    // 弩箭：盾不離臂
    w = foe('fd_nu', 3); const nu = () => { P.hp = 500; return hitMe(w, 'spell', [0.99, 0.99]); };
    const n1 = nu(); forget('dun_bi'); const n0 = nu(); ok(n1 < n0, '盾不離臂沒減弩箭 ' + [n0, n1]);

    // 6. 不動：首領重擊震開防禦；學會不會
    fresh(); wear('off', 'buckler'); const bs = foe('corpse_king', 1); bs.hp = bs.mhp = 9999;
    P.defend = 1; hitMe(bs, 'heavy', [0.99, 0.99]); ok(P.wfStag === 1, '首領重擊沒震開防禦');
    ok(/退開一步/.test(logs(3)), '第一次失衡沒說怎麼避 ' + logs(3));
    P.wfStag = 0; P.defend = 1; hitMe(bs, 'heavy', [0.99, 0.99]); ok(!P.wfStag, '一場裡失衡了第二次');
    P.wfStagN = 0; learnSk('qiang_zha', 'luck'); P.defend = 1; hitMe(bs, 'heavy', [0.99, 0.99]); ok(!P.wfStag, '紮馬沒擋住震開'); forget('qiang_zha');
    P.wfStagN = 0; P.defend = 1; bs.charged = 0; FOE.corpse_king.pat = ['heavy']; window.WFSEQ = [0.99, 0.99, 0]; foeAct(bs); ok(!P.wfStag, '沒蓄力（沒預兆）的重擊也震開了');
    P.wfStag = P.wfStagN = 0; learn('dun_h1'); P.defend = 1; hitMe(bs, 'heavy', [0.99, 0.99]); ok(!P.wfStag, '不動沒擋住震開');
    // 失衡：下一手後搖 +30
    P.wfStag = 1; let wn = 0; { const H0 = handStart; handStart = function (o, n) { wn = o && o.w; handStart = H0; return H0(o, n); }; } endTurn(); ok(wn === 130 && !P.wfStag, '失衡沒拖慢下一手 ' + wn);
    // 刀不離手：失衡時防禦不慢
    addItem('blade_short', 1); equip('blade_short'); learnSk('dao_buli', 'luck'); P.wfStag = 1; wn = 0; { const H0 = handStart; handStart = function (o, n) { wn = o && o.w; handStart = H0; return H0(o, n); }; } defendTurn();
    ok(wn === 80 && !P.wfStag && /刀不離手/.test(logs(3)), '刀不離手：失衡時防禦還是慢了 ' + wn); P.wfStag = 1; wn = 0; { const H0 = handStart; handStart = function (o, n) { wn = o && o.w; handStart = H0; return H0(o, n); }; } endTurn(); ok(wn === 130, '刀不離手連出手的失衡也免了 ' + wn); forget('dao_buli');

    // 7. 城頭：三個敵人以上護甲 +2
    fresh(); const a0 = armorVal(); learn('dun_h2'); foe('wolf', 2); foe('wolf', 3); ok(armorVal() === a0, '兩個敵人城頭就加了'); foe('wolf', 4); ok(armorVal() === a0 + 2, '城頭沒加護甲 ' + armorVal());

    // 8. 側步：蓄過力的重擊閃避 +10%；身輕、料敵：閃過之後
    fresh(); const bo = foe('boar', 1); bo.hp = bo.mhp = 999; const dc = dodgeChance();
    window.WFSEQ = [dc + 0.05]; P.hp = 500; let h = P.hp; bo.charged = 1; FOE.boar.pat = ['atk']; foeAct(bo); ok(P.hp < h, '沒側步也閃過了');
    learn('shan_ce'); window.WFSEQ = [dc + 0.05]; bo.charged = 1; h = P.hp; foeAct(bo); ok(P.hp === h, '側步沒加閃避 ' + logs());
    learn('shan_qing'); learn('shan_h1'); P.fat = 50; window.WFSEQ = [0]; hitMe(bo, 'atk', [0]); ok(P.fat === 47 && P.wfRead, '身輕、料敵沒觸發 ' + P.fat);
    window.WFSEQ = [0, 0.99]; bo.hp = 999; strike(bo, { mult: 1, label: '普攻' }); ok(/會心/.test(logs(2)) && !P.wfRead, '料敵下一擊沒會心 ' + logs(2));

    // 9. 墊步：能用、閃避 +30%、後搖 70、冷卻
    fresh(); learn('shan_dian'); foe('wolf', 1); ok(skWhy('shan_dian') === '', '墊步打鬥中不能用 ' + skWhy('shan_dian'));
    { const P0 = passTime; passTime = function (m, o) { wn = o; passTime = P0; return P0(m, o); }; } skUse('shan_dian');
    ok(wn.w === 70 && wn.eva === 0.3, '墊步的後搖或閃避不對 ' + JSON.stringify(wn)); ok(/還要/.test(skWhy('shan_dian')), '墊步沒冷卻');

    // 10. 脫身：祭蛇纏住兩手；學會一手
    fresh(); const sp = foe('serpent', 1); sp.hp = sp.mhp = 999; P.hp = 500; P.defend = 1; hitMe(sp, 'bleed', [0.99, 0.99]); ok(!P.wfHeld, '防禦時還被纏住'); P.defend = 0;
    hitMe(sp, 'bleed', [0.99, 0.99]); ok(P.wfHeld === 2, '祭蛇沒纏住 ' + P.wfHeld);
    const x0 = P.x; tryMove(-1, 0); ok(P.x === x0 && P.wfHeld === 1, '被纏還走得開 ' + P.wfHeld);
    P.wfHeld = 0; hitMe(sp, 'bleed', [0.99, 0.99]); ok(!P.wfHeld, '同一隻纏了第二次');
    sp.dead = 1; foe('wolf', 4).bar = -9999; P.wfHeld = 2; learn('shan_tuo'); tryMove(-1, 0); ok(P.wfHeld === 0, '脫身沒快一倍 ' + P.wfHeld);

    // 11. 霧裡：夜裡閃避 +10%
    fresh(); learn('shan_h2'); S.t = 1440 + 600; const d0 = dodgeChance(); S.t = 1440 + 23 * 60; ok(Math.abs(dodgeChance() - d0 - 0.1) < 1e-9, '霧裡夜裡沒加閃避');

    // 12. 束緊：疲累 82 不拖慢
    fresh(); wear('chest', 'robe'); P.fat = 82; const s0 = playerSpeed(), hc0 = hitChance(); learn('qing_shu'); ok(playerSpeed() > s0 && hitChance() > hc0, '束緊沒效果');

    // 13. 收束：沒輕甲不能用；下一次被打中 −40%
    fresh(); learn('qing_shou'); w = foe('wolf', 1); w.bar = -9999; ok(/輕甲/.test(skWhy('qing_shou')), '沒輕甲收束沒寫理由');
    wear('chest', 'robe'); P.hp = 500; const q0 = hitMe(w, 'atk', [0.99, 0.99]); w.bar = -9999; skUse('qing_shou'); ok(P.wfBrace, '收束沒扣上');
    const q1 = hitMe(w, 'atk', [0.99, 0.99]); ok(q1 < q0 && !P.wfBrace, '收束沒減傷或沒用掉 ' + [q0, q1]); ok(/還要/.test(skWhy('qing_shou')), '收束沒冷卻');

    // 14. 順勢卸：重擊 −25%
    fresh(); wear('chest', 'robe'); const bd = foe('bandit', 1); bd.hp = bd.mhp = 999; FOE.bandit.heavy = [20, 20];
    P.hp = 500; const x1 = hitMe(bd, 'heavy', [0.99, 0.99]); learn('qing_xie'); P.hp = 500; const x2 = hitMe(bd, 'heavy', [0.99, 0.99]); ok(x2 < x1, '順勢卸沒減重擊 ' + [x1, x2]);

    // 15. 貼身：輕甲扒竊扣分；學會不扣。夜行：夜裡野獸看得近
    fresh(); P.prof.tou.lv = 50; learn('qing_tie'); forget('qing_tie'); const st0 = stealP(false); wear('chest', 'leather'); const st1 = stealP(false); P.sk.qing_tie = day(); ok(st1 < st0 && stealP(false) === st0, '貼身沒效果 ' + [st0, st1, stealP(false)]);
    forget('qing_tie'); unequip('chest'); P.attr.ti = 14; wear('chest', 'mail'); ok(stealP(false) === st1, '重甲扒竊扣了分 ' + [stealP(false), st1]);
    { const wf = foe('wolf', seeRange()); wf.aw = 0; const n0 = notices(wf); wf.x++; ok(!notices(wf) || n0, '穿重甲野獸看得更遠'); wf.dead = 1; } unequip('chest'); wear('chest', 'leather');
    S.t = 1440 + 23 * 60; const far = seeRange(); w = foe('wolf', far); w.aw = 0; ok(notices(w) || !los(w.x, w.y, P.x, P.y), '夜裡邊上的狼沒看見（前提）');
    learn('qing_ye'); ok(!notices(w), '夜行沒縮短被看見的距離');

    // 16. 蛇蛻：瘴氣累積少四分之一
    fresh(); wear('chest', 'robe'); mzSt(); S.zz.p = 0; { const MA = MAPS[mapId()].miasma, OUT = MAPS[mapId()].out; MAPS[mapId()].miasma = () => 2; MAPS[mapId()].out = 1;
      miasmaTick({}); const z0 = S.zz.p; S.zz.p = 0; learn('qing_h2'); miasmaTick({}); const z1 = S.zz.p; MAPS[mapId()].miasma = MA; MAPS[mapId()].out = OUT; ok(z1 > 0 && Math.abs(z1 - z0 * 0.75) < 1e-9, '蛇蛻沒減瘴氣 ' + [z0, z1]); }

    // 17. 站得住：山豬重擊撲倒；穿重甲學會不會
    fresh(); bo.dead = 1; const bo1 = foe('boar', 1); bo1.hp = bo1.mhp = 999; P.hp = 500; hitMe(bo1, 'heavy', [0.99, 0.99]); ok(!P.wfStag, '山豬（新手會遇到的）也撲倒人'); bo1.dead = 1;
    const bo2 = foe('redboar', 1); bo2.hp = bo2.mhp = 999; P.hp = 500; hitMe(bo2, 'heavy', [0.99, 0.99]); ok(P.wfStag === 1 && /撲倒/.test(logs()), '大獸重擊沒撲倒');
    P.wfStag = P.wfStagN = 0; learnSk('qiang_zha', 'luck'); hitMe(bo2, 'heavy', [0.99, 0.99]); ok(!P.wfStag, '紮馬沒擋住撲倒'); forget('qiang_zha');
    P.wfStag = P.wfStagN = 0; P.attr.ti = 14; wear('chest', 'mail'); learn('zhong_zhan'); hitMe(bo2, 'heavy', [0.99, 0.99]); ok(!P.wfStag, '站得住沒效果');

    // 18. 鐵壁：沒重甲不能用；護甲 +4、速度 ×0.8、三息後散
    fresh(); learn('zhong_tie'); w = foe('wolf', 1); ok(/重甲/.test(skWhy('zhong_tie')), '沒重甲鐵壁沒寫理由');
    P.attr.ti = 14; wear('chest', 'mail'); const ar0 = armorVal(), sp0 = playerSpeed(); w.bar = -9999; skUse('zhong_tie');
    ok(armorVal() === ar0 + 4 && playerSpeed() < sp0, '鐵壁沒加護甲或沒變慢'); ok(/還要/.test(skWhy('zhong_tie')), '鐵壁沒冷卻');
    combatBeat(); combatBeat(); combatBeat(); ok(armorVal() === ar0, '鐵壁三息後沒散');

    // 19. 撞：傷害看護甲、失衡；沒重甲不能用
    fresh(); learn('zhong_zhuang'); w = foe('wolf', 1); ok(/重甲/.test(skWhy('zhong_zhuang')), '沒重甲撞沒寫理由'); P.attr.ti = 14; wear('chest', 'mail');
    w.hp = w.mhp = 999; window.WFSEQ = [0, 0.99, 0.5]; skUse('zhong_zhuang', w); ok(w.hp < 999 && /撞得失去平衡/.test(logs()), '撞沒打中或沒失衡 ' + logs()); ok(/還要/.test(skWhy('zhong_zhuang')), '撞沒冷卻');

    // 20. 鈍人兵刃：兩成讓下一擊 −20%
    fresh(); P.attr.ti = 14; wear('chest', 'mail'); learn('zhong_dun'); w = foe('wolf', 1); w.hp = w.mhp = 999; P.hp = 500;
    const u0 = hitMe(w, 'atk', [0.99, 0.99, 0]); ok(w.wfDull, '鈍人兵刃沒觸發'); const u1 = hitMe(w, 'atk', [0.99, 0.99, 0.99]); ok(u1 < u0 && !w.wfDull, '鈍人兵刃沒減下一擊 ' + [u0, u1]);

    // 21. 鐵人：生命不到一半護甲 +2
    fresh(); P.attr.ti = 14; wear('chest', 'mail'); learn('zhong_h2'); const t0 = armorVal(); P.hp = maxHp() * 0.4; ok(armorVal() === t0 + 2, '鐵人沒加護甲');

    // 22. 負甲行軍：重甲重量算一半
    fresh(); P.attr.ti = 14; wear('chest', 'mail'); const c0 = carryNow(); learn('zhong_xing'); ok(carryNow() === c0 - ITEMS.mail.w / 2, '負甲行軍沒減重 ' + [c0, carryNow()]);

    // 23. 穿甲趕路會長熟練
    fresh(); wear('chest', 'robe'); const qx = P.prof.qing.xp + P.prof.qing.lv * 100; P.wfMarch = WF.MARCH - 1; stepMins(); ok(P.prof.qing.xp + P.prof.qing.lv * 100 > qx, '穿輕甲趕路沒長熟練');

    window.WFSEQ = null; for (const k in pat0) FOE[k].pat = pat0[k]; FOE.wolf.dmg = dm0;
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  if (errs.length) console.log('頁面錯誤：', errs.slice(0, 5));
  if (r.fail.length || errs.length) { console.log('失敗：\n' + r.fail.join('\n')); process.exit(1); }
  console.log('skx_wf：全部通過');
  await b.close();
})();
