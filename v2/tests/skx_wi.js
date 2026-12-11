// V2-WI 百工的本事（SPEC-V2-SKILL 7.3、7.6）：煉藥、烹食、鑑物、打造、製符、製皮每一條學會前後有差；主動的能用、冷卻、不能用的理由。
// 用法：node v2/tests/skx_wi.js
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
    const fresh = () => { newGame(); closePanel(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; P.inv = []; P.made = {}; wiRnd = () => 0.99; };
    const spot = () => { for (let y = 60; y < MH - 3; y++) for (let x = 3; x < 40; x++) if (!inTown(x, y) && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [3, 0]].every(([dx, dy]) => passMon(x + dx, y + dy) && !OB[K(x + dx, y + dy)] && !entAt(x + dx, y + dy))) { P.x = x; P.y = y; return; } };
    const foe = (id, dx, dy) => { const e = spawnFoe(id, P.x + dx, P.y + (dy || 0)); e.bar = -500; return e; };
    const yl = (c) => { for (const id of CK.yao.leadOrder) { const Ld = CK.yao.leads[id]; if (Ld.item) give(Ld.item, 5); } c.lead = CK.yao.leadOrder.find(id => leadOk('yao', id)); };
    const L = (id) => learnSk(id, SKT[id].way === 'luck' ? 'luck' : SKT[id].way === 'self' ? 'self' : SKT[id].way);
    const give = (id, n, q, x) => { if (!ITEMS[id]) throw new Error('沒有物品 ' + id); addItem(id, n || 1, 0, q, 0, x); };
    const logs = (n) => S.log.slice(-(n || 6)).map(l => l.t).join('｜');
    const cs0 = craftStation; const stOn = () => { craftStation = (c) => Object.assign(cs0(c), { why: '' }); }, stOff = () => { craftStation = cs0; };
    const NEW = ['yao_bian', 'yao_wen', 'yao_h1', 'yao_shi', 'yao_zhi', 'yao_pei', 'yao_du', 'yao_h2', 'peng_jia', 'peng_nuan', 'peng_h1', 'peng_gan', 'peng_huo', 'peng_yan', 'peng_guo', 'peng_h2',
      'jian_zang', 'jian_h1', 'jian_dian', 'jian_kuan', 'jian_wei', 'jian_po', 'jian_h2', 'duan_cui', 'duan_zhe', 'duan_tie', 'duan_h1', 'duan_mo', 'duan_re', 'duan_hui', 'duan_gai', 'duan_ming', 'duan_h2',
      'zhifu_zhu', 'zhifu_h1', 'zhifu_yang', 'zhifu_lian', 'zhifu_xue', 'zhifu_h2', 'zhipi_rou', 'zhipi_xiang', 'zhipi_sheng', 'zhipi_h1', 'zhipi_bu', 'zhipi_kuai', 'zhipi_mi', 'zhipi_an', 'zhipi_h2'];

    // 0. 登記：48 條都在，欄位齊；隱藏的有 luck、書有 bk、師有 teach（who 是現有的人）
    for (const id of NEW) {
      const D = SKT[id]; ok(D && D.n && D.d && D.ic && PROF[D.prof], '沒登記或欄位不齊 ' + id); if (!D) continue;
      if (/_h[12]$/.test(id)) ok(D.hid && D.way === 'luck' && D.luck && D.luck.hint, '隱藏的 luck 不齊 ' + id);
      if (D.way === 'book') ok(D.bk && D.bk.n && D.bk.price && D.bk.at.length, '書沒有 bk ' + id);
      if (D.way === 'teach') ok(D.teach.length && D.teach.every(t => DEF[t.who] && typeof t.why === 'function' && t.fee), '師不齊 ' + id);
      if (D.kind === 'act') ok(D.use === 'ctx' || skBarKey(D) === 'bn:' + id, '主動的上不了技能列 ' + id);
    }
    for (const pf of ['yao', 'peng', 'jian', 'duan', 'zhifu', 'zhipi']) ok(skHowOf(pf).length >= 2, '怎麼練太少 ' + pf);
    out.n = Object.values(SKT).filter(D => /^(yao|peng|jian|duan|zhifu|zhipi)_/.test(D.id)).length;

    // 1. 煉藥
    fresh(); spot();
    // 辨藥性：嚐一口認兩種
    const mh = Object.keys(CK.yao.mats).filter(id => ITEMS[id] && CK.yao.mats[id].length >= 2).slice(0, 2), hid = () => mh.reduce((a, id) => a + propsHidden(id), 0);
    P.know = {}; give(mh[0], 4); give(mh[1], 4); let h0 = hid(); craftTaste(mh[0]); const d1 = h0 - hid();
    P.know = {}; L('yao_bian'); h0 = hid(); craftTaste(mh[0]); const d2 = h0 - hid();
    ok(d1 === 1 && d2 === 2, `辨藥性：嚐一口認出的性應 1 → 2（${d1} → ${d2}）`);
    ok(SKT.yao_bian.teach[0].why() !== '' || guildRank('xuanhu') >= 0, '辨藥性：白朮沒有條件');
    // 試藥：自己煉的金創藥多一成；買的不算
    P.hp = 5; give('pot_hp', 1); useItem(invPick('pot_hp')); const hBuy = P.hp - 5;
    P.hp = 5; give('pot_hp', 1); P.made.pot_hp = 1; useItem(invPick('pot_hp')); const hOwn0 = P.hp - 5;
    L('yao_shi'); P.hp = 5; give('pot_hp', 1); P.made.pot_hp = 1; useItem(invPick('pot_hp')); const hOwn = P.hp - 5;
    ok(hBuy === hOwn0 && hOwn === Math.round(ITEMS.pot_hp.heal * 1.1) + (hBuy - ITEMS.pot_hp.heal) && P.made.pot_hp === 0, `試藥：自己煉的應多一成（買 ${hBuy}、自煉沒學 ${hOwn0}、學了 ${hOwn}）`);
    // 配伍：有副性的方子，高一檔的機會 +20%
    const cy = craftNew('yao', 'hy_apoth'); give('herb_zx', 2); give('leech_gland', 1); craftFill(cy, 'r_zx'); yl(cy);
    const oy0 = craftPlan(cy).odds; L('yao_pei'); const oy1 = craftPlan(cy).odds;
    ok(craftPlan(cy).res.subs.length && Math.abs((oy1.white || 0) - ((oy0.white || 0) - 0.2)) < 1e-6, '配伍：凡品機率沒少兩成 ' + JSON.stringify([oy0, oy1]));
    // 穩爐：做的那一刻炸爐機率減半
    let seenP = []; const pt0 = passTime; stOn();
    passTime = function (m, o) { seenP.push(CK.yao.volatile.p); return pt0(m, o); };
    window.CRAFT_BLAST = false; give('herb_zx', 2); craftFill(cy, 'r_hp'); yl(cy); craftMake(cy); const pA = seenP[0];
    L('yao_wen'); seenP = []; give('herb_zx', 2); craftFill(cy, 'r_hp'); yl(cy); craftMake(cy); const pB = seenP[0];
    passTime = pt0; delete window.CRAFT_BLAST;
    ok(pA === 0.5 && pB === 0.25 && CK.yao.volatile.p === 0.5, `穩爐：炸爐機率 ${pA} → ${pB}，做完要回 0.5`);
    // 自成一家：亂配沒對上，順手悟出只差一處的方子
    fresh(); stOn(); const cz = craftNew('yao', 'hy_apoth'); yl(cz); cz.lead = 'water';   // 清水當藥引，亂配才差一處對上驅寒湯
    const tryFree = () => { give('herb_zx', 1); give('leech_gland', 1); cz.input = { herb_zx: 1, leech_gland: 1 }; const n = learned().length; craftMake(cz); return learned().length - n; };
    wiRnd = () => 0; const z0 = tryFree(); P.learned = P.learned.filter(x => x !== 'r_zx'); L('yao_h1'); const z1 = tryFree();
    ok(z0 === 0 && z1 === 1, `自成一家：亂配悟方 ${z0} → ${z1}｜${cz.lead}｜${hasSk('yao_h1')}｜${CK.yao.recipes.filter(x => !craftKnown('yao', x) && craftMisses('yao', x, craftPlan(cz).res, { herb_zx: 1, leech_gland: 1 }).length === 1).map(x => x.id)}｜${JSON.stringify(craftPlan(cz).why)}`);
    // 以毒入藥：兩張毒方、毒能下爐
    fresh(); spot();
    give('vine_du', 2); give('beast_gall', 1); give('poison_oil', 1);
    const cd = craftNew('yao', 'hy_apoth'); yl(cd); cd.input = { vine_du: 2, beast_gall: 1 };
    const outA = craftPlan(cd).out, matA = !!CK.yao.mats.poison_oil;
    L('yao_du'); const cd2 = craftNew('yao', 'hy_apoth'); yl(cd2); cd2.input = { vine_du: 2, beast_gall: 1 }; const outB = craftPlan(cd2).out;
    ok(outA !== 'wi_fenghou' && !matA && outB === 'wi_fenghou' && CK.yao.mats.poison_oil && learned().includes('r_wi_yan'), `以毒入藥：學會前 ${outA}/${matA}、學會後 ${outB}`);
    cd2.input = { vine_du: 2, ghost_mush: 1 }; ok(craftPlan(cd2).out === 'wi_duyan', '以毒入藥：毒煙丸對不上');
    ok(SKT.yao_du.teach[0].why() !== '', '以毒入藥：苦參沒條件就教');
    // 封喉膏塗刃：毒 5 息
    give('blade_short', 1); useItem(invPick('blade_short')); give('wi_fenghou', 1); useItem(invPick('wi_fenghou'));
    const ef = foe('wolf', 1); oilHit(ef); ok(P.oil && P.oil.b === 5 && ef.poison === 5, '封喉膏：命中沒毒 5 息 ' + (ef.poison));
    // 擲藥：3 格內丟毒；冷卻；沒藥不能用
    fresh(); spot(); const et = foe('wolf', 2); L('yao_zhi');
    ok(/沒有能丟/.test(skWhy('yao_zhi')), '擲藥：沒藥時沒說理由 ' + skWhy('yao_zhi'));
    give('r_dc', 1); ok(skWhy('yao_zhi') === '', '擲藥：有藥有敵人還不能用 ' + skWhy('yao_zhi'));
    wiRnd = () => 0; skUse('yao_zhi'); ok(et.poison >= 5 && !countItem('r_dc') && P.cds.yao_zhi > 0, '擲藥：沒中毒或沒冷卻 ' + logs());
    give('r_dc', 1); ok(/還要/.test(skWhy('yao_zhi')), '擲藥：冷卻中沒擋 ' + skWhy('yao_zhi'));
    // 疫裡的方子：自己煉的藥治病高一檔；染疫機會減半
    fresh(); sickFix(); P.sick.cur.fenghan = { sev: 'severe', day: day() - 2, how: 'x' };
    give('soup_qh', 1); P.made.soup_qh = 1; useItem(invPick('soup_qh')); const s0 = P.sick.cur.fenghan && P.sick.cur.fenghan.sev;
    P.sick.cur.fenghan = { sev: 'severe', day: day() - 2, how: 'x' }; L('yao_h2'); give('soup_qh', 1); P.made.soup_qh = 1; useItem(invPick('soup_qh'));
    ok(s0 === 'light' && !P.sick.cur.fenghan && SICK_MED.soup_qh.fenghan === 1, `疫裡的方子：自煉驅寒湯應從減輕變治好（${s0} → ${P.sick.cur.fenghan ? P.sick.cur.fenghan.sev : '好了'}）`);
    const sr0 = sickRoll; const pa = sickChance('yi', 0.6), pb = sickChance('yi', 0.3); sickRoll = () => (pa + pb) / 2;
    delete P.sk.yao_h2; P.sick.cur = {}; P.sick.imm = {}; const yA = sickCatch('yi', 0.6); P.sick.cur = {}; L('yao_h2'); const yB = sickCatch('yi', 0.6); sickRoll = sr0;
    ok(yA && !yB, `疫裡的方子：染疫機會沒減半（${yA}/${yB}）`);

    // 2. 烹食
    fresh(); spot();
    P.sat = 10; give('bread', 1); P.made.bread = 1; useItem(invPick('bread')); const f0 = P.sat - 10;
    L('peng_jia'); P.sat = 10; give('bread', 1); P.made.bread = 1; useItem(invPick('bread')); const f1 = P.sat - 10;
    ok(Math.abs(f1 - f0 - (Math.round(ITEMS.bread.sat * 1.1) - ITEMS.bread.sat)) < 0.5, `家常味：自己做的飽食應多一成（${f0} → ${f1}）`);
    give('r_ck_ginger', 1); P.made.r_ck_ginger = 1; useItem(invPick('r_ck_ginger')); const w0 = P.wiWarm || 0;
    L('peng_nuan'); give('r_ck_ginger', 1); P.made.r_ck_ginger = 1; useItem(invPick('r_ck_ginger'));
    ok(!(w0 > S.t) && P.wiWarm > S.t, '暖身湯：吃自己做的熱食沒記暖');
    { const cr = coldRate(); const ww = P.wiWarm; P.wiWarm = 0; const cr0 = coldRate(); P.wiWarm = ww; ok(cr0 <= 0 ? cr === cr0 : cr === cr0 / 2, `暖身湯：受寒沒減半 ${cr0} → ${cr}`); }
    const cp = { sk: 'peng', lead: 'none', method: 'zhu' }; const rx0 = soupRot(cp, null, 'cf_food').rx - day(); L('peng_yan'); const rx1 = soupRot(cp, null, 'cf_food').rx - day();
    ok(rx1 === rx0 * 2 && rx0 > 0, `醃：湯放的天數沒加倍 ${rx0} → ${rx1}`);
    const ck = craftNew('peng', 'hy_inn'); give('meat', 3); ck.input = { meat: 3 };
    const pk0 = craftPlan(ck); L('peng_huo'); L('peng_guo'); const pk1 = craftPlan(ck);
    ok(pk1.pOk === 1 && pk1.n === pk0.n + Math.ceil(pk0.n / 2), `火候、大鍋：成功 ${pk0.pOk}→${pk1.pOk}、份數 ${pk0.n}→${pk1.n}`);
    // 百味：曬架淋過雨的不發霉
    const rack = { m: 'wild', x: 1, y: 1, own: 'wild', slots: [{ id: 'meat', wet: 1, p: 0 }], news: [] }, dr0 = dryRnd; dryRnd = () => 0;
    dryDawn(rack, S.t); const mA = rack.slots[0].st; rack.slots[0] = { id: 'meat', wet: 1, p: 0 }; L('peng_h1'); dryDawn(rack, S.t); const mB = rack.slots[0].st; dryRnd = dr0;
    ok(mA === 'mold' && mB !== 'mold' && DRYC.mold > 0, `百味：曬架還是發霉（${mA}/${mB}）`);
    // 乾糧一口：一半的飽、每場一次
    fresh(); spot(); const eg = foe('wolf', 1); L('peng_gan');
    ok(/沒有熟食/.test(skWhy('peng_gan')), '乾糧一口：沒熟食沒說 ' + skWhy('peng_gan'));
    give('bread', 2); P.sat = 20; skUse('peng_gan'); ok(Math.abs(P.sat - 20 - Math.round(ITEMS.bread.sat / 2)) < 0.5 && countItem('bread') === 1, '乾糧一口：飽食不是一半 ' + P.sat);
    ok(/吃過/.test(skWhy('peng_gan')), '乾糧一口：一場吃了兩次');
    eg.dead = 1; tickPlayer({}); ok(!P.wiGan, '乾糧一口：打完沒重置');
    // 大鍋、百家飯：送自己做的菜
    fresh(); const nb = S.ents.find(e => e.k === 'npc' && DEF[e.def].shop === 'hy_market'); nb.aff = 0;
    give('bread', 2); P.made.bread = 2; giveGift(nb, invPick('bread')); const g0 = nb.aff;
    L('peng_guo'); L('peng_h2'); delete nb.giftDay; /* 7N：同一天第二份只加 1，這裡要比的是兩份「頭一份」 */ giveGift(nb, invPick('bread')); const g1 = nb.aff - g0;
    ok(g1 === g0 * 2 && nb.wiFed === day(), `大鍋、百家飯：送菜好感 ${g0} → ${g1}、記下 ${nb.wiFed}`);
    const bp1 = buyPrice(nb, S.shops.hy_market[0].id); delete P.sk.peng_h2; const bp0 = buyPrice(nb, S.shops.hy_market[0].id);
    ok(bp1 <= bp0 && Math.abs(bp1 - bp0 * 0.95) <= 1, `百家飯：買價沒便宜 ${bp0} → ${bp1}`);

    // 3. 鑑物
    fresh(); const sh = S.ents.find(e => e.k === 'npc' && DEF[e.def].shop === 'hy_smith');
    give('blade_short', 1, 'blue', { af: [['acc', 4]] }); const bl = P.inv[P.inv.length - 1];
    ok(!/掂一掂/.test(itemTipHTML(bl)), '掂：沒學就有');
    L('jian_dian'); const tip = itemTipHTML(bl); const v = +(/掂一掂：大概值 (\d+)/.exec(tip) || [])[1], real = Math.round(ITEMS.blade_short.v * 1.6 * 0.6);
    ok(v >= real * 0.8 - 1 && v <= real * 1.2 + 1, `掂：估價不在兩成內 ${v}／${real}`);
    ok(!SKT.jian_dian.run && skBarKey(SKT.jian_dian) === null, '掂：不該上技能列');
    ok(!/款：/.test(itemTipHTML(bl)), '認款：沒學就有');
    const sp0 = sellPrice(sh, bl); L('jian_kuan'); ok(/款：/.test(itemTipHTML(bl)) && sellPrice(sh, bl) > sp0, '認款：沒寫款或沒加價 ' + sp0 + '→' + sellPrice(sh, bl));
    const mk = sh; give('mail', 1); const hz = P.inv[P.inv.length - 1];
    const zp0 = sellPrice(mk, hz); L('jian_zang'); ok(sellPrice(mk, hz) >= Math.floor(zp0 * 1.05) && sellPrice(mk, hz) > zp0, `看贓：正路的貨沒多賣 ${zp0} → ${sellPrice(mk, hz)}`);
    give('herb_zx', 1, null); P.inv.push({ id: 'pot_hp', n: 1, st: 'star', sd: day() }); ok(/記號：天星貨/.test(itemTipHTML(P.inv[P.inv.length - 1])), '看贓：記號沒寫');
    P.inv.push({ id: 'mail', n: 1, q: 'rare', af: [['hp', 8], ['acc', 3]], u: 1 }); const ui = P.inv[P.inv.length - 1];
    ok(!/一眼看穿/.test(itemTipHTML(ui)), '打眼不過三：沒學就有'); L('jian_h1'); ok(/一眼看穿：稀有・\+8 最大生命/.test(itemTipHTML(ui)), '打眼不過三：沒看穿 ' + itemTipHTML(ui));
    // 墓裡的光：自己鑑定不看門檻
    selfIdent(P.inv.indexOf(ui)); const u0 = !!ui.u; L('jian_h2'); selfIdent(P.inv.indexOf(ui));
    ok(u0 && !ui.u && ID_NEED.rare === 25, `墓裡的光：鑑物 0 鑑不了稀有（${u0}/${!!ui.u}）`);
    P.inv.push({ id: 'pot_hp', n: 1, st: 'tomb', sd: day() }); ok(/明器：行情/.test(itemTipHTML(P.inv[P.inv.length - 1])), '墓裡的光：明器沒寫');
    // 辨偽：收贓的攤上藥水兩成兌水；看得出、不會買
    wiRnd = () => 0; restock(); const fr = Object.keys(SHOPS).filter(k => SHOPS[k].fence).flatMap(k => S.shops[k] || []).find(r => r.fk);
    ok(fr && ITEMS[fr.id].t === 'potion', '辨偽：黑攤沒有假藥');
    ok(!/假藥/.test(itemTipHTML({ id: 'pot_ft', n: 1, fk: 1 })), '辨偽：沒學就看得出'); L('jian_wei'); ok(/假藥/.test(itemTipHTML({ id: 'pot_ft', n: 1, fk: 1 })), '辨偽：學了看不出');
    WI_FAKE = 1; give('pot_ft', 1); WI_FAKE = 0; ok(P.inv[P.inv.length - 1].lk === -2, '辨偽：買到的假藥不是兌水的');
    ok(WI.fake <= 0.1, '假藥太常見 ' + WI.fake);
    { const fe = S.ents.find(e => e.k === 'npc' && DEF[e.def] && shopOf(e) && SHOPS[shopOf(e)].fence && S.shops[shopOf(e)]),
        fr = fe && (S.shops[shopOf(fe)].find(r => ITEMS[r.id] && ITEMS[r.id].t === 'potion') || (S.shops[shopOf(fe)].push({ id: 'pot_ft', n: 1 }), S.shops[shopOf(fe)].slice(-1)[0]));
      if (fr) { fr.fk = 1; const p1 = buyPrice(fe, fr.id); fr.fk = 0; const p0 = buyPrice(fe, fr.id); fr.fk = 1; ok(p1 < p0 * 0.7, `假藥沒比較便宜（${p0}→${p1}）`);
        const n0 = S.log.length; fe.wiFkSay = 0; tradePanel(fe); closePanel(); ok(S.log.slice(n0).some(l => /六成價/.test(l.t)), '攤主沒露破綻'); }
      else ok(false, '找不到這張圖上賣藥的黑攤 ' + (fe && fe.def)); }
    // 看破綻：3 息內會心 +15%、冷卻、要對著人
    fresh(); spot(); const ep = foe('wolf', 1); ep.hp = ep.mhp = 99999; ep.st = 'a'; L('jian_po');
    ok(skNeedsFoe('jian_po'), '看破綻：不用選人');
    skUse('jian_po', ep); ok(ep.wiPo === WI.poBeats && P.cds.jian_po > 0 && /還要/.test(skWhy('jian_po')), '看破綻：沒記破綻或沒冷卻');
    const wdF = weaponDmg; weaponDmg = () => [10, 10];   // 傷害固定，會心看掉血多寡（log 相同句子會合併，不能數）
    const crits = (po) => { const ds = []; for (let i = 0; i < 500; i++) { ep.wiPo = po; ep.hp = 99999; P.next = 0; strike(ep, { mult: 1, label: '試', sure: 1 }); ds.push(99999 - ep.hp); } const lo = Math.min(...ds); return ds.filter(d => d > lo * 1.3).length; };
    const cA = crits(0), cB = crits(3); weaponDmg = wdF; ok(cB - cA > 40, `看破綻：會心沒變多 ${cA} → ${cB}`);
    ep.wiPo = 2; combatBeat(); ok(ep.wiPo === 1, '看破綻：息數沒倒數');

    // 4. 打造
    fresh(); stOn();
    const cdn = craftNew('duan', 'hy_smith'); give('ore_fe', 20); craftFill(cdn, 'p_blade_short');
    const od0 = craftPlan(cdn).odds; L('duan_cui'); const od1 = craftPlan(cdn).odds;
    ok(Math.abs(((od0.white || 0) - (od1.white || 0)) - 0.1) < 1e-6 || ((od0.white || 0) < 0.1 && !od1.white), '淬火：好成色沒 +10% ' + JSON.stringify([od0, od1]));
    const oh0 = Object.assign({}, craftPlan(cdn).odds); L('duan_h2'); const oh1 = craftPlan(cdn).odds;
    ok((oh1.rare || 0) > (oh0.rare || 0) || !oh0.blue, '劍會：稀有沒變多 ' + JSON.stringify([oh0, oh1]));
    // 趁熱
    P.wiHot = null; const hr0 = craftPlan(cdn).hours; L('duan_re'); P.wiHot = S.t; const hr1 = craftPlan(cdn).hours;
    ok(hr1 === r2(hr0 * 0.75), `趁熱：時間 ${hr0} → ${hr1}`);
    // 省鐵：扣鐵時三成省一份（擲到）
    WI_C = cdn; WI_SAVED = {}; wiRnd = () => 0; let fe = countItem('ore_fe'); takeItems('ore_fe', 3); const s1 = fe - countItem('ore_fe');
    L('duan_tie'); WI_SAVED = {}; fe = countItem('ore_fe'); takeItems('ore_fe', 3); takeItems('ore_fe', 1); const s2 = fe - countItem('ore_fe'); WI_C = null;
    ok(s1 === 3 && s2 === 3, `省鐵：扣鐵 ${s1} → ${s2}（3＋1 省一份）`);
    // 摺鋼、名器、款
    WI_C = cdn; wiRnd = () => 0.99; const a0 = afCraft('duan', 'blade_short', 'white', craftPlan(cdn).res);
    wiRnd = () => 0; L('duan_zhe'); L('duan_ming'); const a1 = afCraft('duan', 'blade_short', 'white', craftPlan(cdn).res); WI_C = null;
    ok(a0 && a0.by === P.name && !a0.af && a1.af && a1.af.length === 2 && a1.af.some(a => a[0] === 'wi_m_dmgp'), '摺鋼、名器：詞綴不對 ' + JSON.stringify([a0, a1]));
    addItem('blade_short', 1, 0, 'white', 0, { af: [['wi_m_dmgp', 20]], by: P.name }); const mi = P.inv[P.inv.length - 1];
    const wd0 = weaponDmg(); useItem(P.inv.indexOf(mi)); const wd1 = weaponDmg();
    ok(P.eq.main === 'blade_short' && affixSum('dmgp') === 20 && wd1[1] > wd0[1], '名器：詞綴沒算進傷害 ' + JSON.stringify([wd0, wd1]));
    ok(/你親手做的/.test(itemTipHTML(mi)), '款：自己打的沒寫');
    // 落款：賣價 +20%、送人好感加倍
    const ls0 = sellPrice(sh, mi); L('duan_h1'); ok(sellPrice(sh, mi) > ls0 && /落了你的款/.test(itemTipHTML(mi)), `落款：賣價 ${ls0} → ${sellPrice(sh, mi)}`);
    give('ring', 1, null, { by: P.name }); sh.aff = 0; const ga = (() => { const it = P.inv[P.inv.length - 1]; giveGift(sh, P.inv.indexOf(it)); return sh.aff; })();
    delete P.sk.duan_h1; give('ring', 1, null, { by: P.name }); sh.aff = 0; delete sh.giftDay; giveGift(sh, P.inv.length - 1); ok(ga === sh.aff * 2, `落款：送人好感沒加倍 ${sh.aff} → ${ga}`);
    // 回火：打壞了退一半
    wiRnd = () => 0.99; const cpl = craftPlan; craftPlan = (c) => Object.assign(cpl(c), { pOk: 0 });
    craftFill(cdn, 'p_blade_short'); const need = cdn.input.ore_fe; let o0 = countItem('ore_fe'); craftMake(cdn); const lostA = o0 - countItem('ore_fe');
    L('duan_hui'); craftFill(cdn, 'p_blade_short'); o0 = countItem('ore_fe'); craftMake(cdn); const lostB = o0 - countItem('ore_fe'); craftPlan = cpl;
    ok(lostA === need && lostB === need - Math.floor(need / 2), `回火：打壞了損失 ${lostA} → ${lostB}（${need}）`);
    // 磨刃（野）：要磨石或鐵砧；一天內傷害 +1
    fresh(); spot(); give('blade_short', 1); useItem(invPick('blade_short')); L('duan_mo');
    ok(/磨石/.test(skWhy('duan_mo')), '磨刃：沒磨石沒說 ' + skWhy('duan_mo'));
    give('wi_whet', 1); const e0 = weaponDmg(); ok(skWhy('duan_mo') === '', '磨刃：有磨石還不能 ' + skWhy('duan_mo')); skUse('duan_mo'); const e1 = weaponDmg();
    ok(e1[0] === e0[0] + 1 && !countItem('wi_whet'), '磨刃：傷害沒 +1 ' + JSON.stringify([e0, e1]) + logs());
    S.t += WI.day + 1; ok(weaponDmg()[0] === e0[0], '磨刃：過一天沒退');
    const ef2 = foe('wolf', 1); ok(/戰鬥外/.test(skWhy('duan_mo')), '磨刃：打鬥中能用 ' + skWhy('duan_mo')); ef2.dead = 1;
    // 改：在鐵砧洗一條
    fresh(); stOn(); give('ore_fe', 4); P.gold = 100; give('mail', 1, 'blue', { af: [['hp', 8], ['acc', 3]] }); const gm = P.inv[P.inv.length - 1];
    craftPanel('duan', 'hy_smith'); ok(!/改詞綴/.test(panelEl.innerHTML), '改：沒學就有入口'); closePanel();
    L('duan_gai'); craftPanel('duan', 'hy_smith'); ok(/data-act="wi_gai"/.test(panelEl.innerHTML), '改：鐵砧面板沒有入口');
    PANEL.on.wi_gai.call(PANEL); renderPanel(); ok(/改詞綴/.test(panelEl.innerHTML) && panelEl.querySelectorAll('.gc img').length >= 1 && /粗鐵/.test(panelEl.innerHTML), '改：面板沒有圖示格或料');
    PANEL.on.pick.call(PANEL, P.inv.indexOf(gm)); PANEL.on.line.call(PANEL, '0'); renderPanel(); ok(/洗掉：\+8 最大生命/.test(panelEl.innerHTML), '改：看不到洗哪一條');
    PANEL.on.go.call(PANEL); closePanel(); ok(gm.af[0][0] !== 'hp' && gm.af[1][0] === 'acc' && countItem('ore_fe') === 4 - WI.gai.ore && P.gold === 100 - WI.gai.fee, '改：詞綴沒換或料沒扣 ' + JSON.stringify(gm.af) + logs());
    stOff();

    // 5. 製符
    fresh(); stOn(); const cf = craftNew('fu', 'hy_shrine'); give('huangzhi', 3); give('zhusha', 4); give('ye_vine', 2); give('ink', 5); craftFill(cf, 'r_dingpo');
    const fo0 = craftPlan(cf).odds; delete P.sk.zhifu_50; P.prof.zhifu.lv = 0; const fo1 = craftPlan(cf).odds; L('zhifu_50'); const fo2 = craftPlan(cf).odds;
    ok(fo1.white === 1 && fo2.blue === 1, '筆力：符沒高一檔 ' + JSON.stringify([fo1, fo2]));
    delete P.sk.zhifu_50; L('zhifu_h2'); window.WI_THUNDER = false; const ft0 = craftPlan(cf).odds; window.WI_THUNDER = true; const ft1 = craftPlan(cf).odds; delete window.WI_THUNDER;
    ok(ft0.white === 1 && ft1.blue === 1, '雷打木：雷雨天沒高一檔 ' + JSON.stringify([ft0, ft1]));
    cf.input.huangzhi = 3; const yp0 = craftPlan(cf).pOk; L('zhifu_yang'); P.wiPen = day(); const yp1 = craftPlan(cf).pOk;
    ok(yp0 < 1 && Math.abs(yp1 - Math.min(1, yp0 + 0.1)) < 1e-9, `養筆：成功率 ${yp0} → ${yp1}`);
    // 省朱砂、血符
    WI_C = cf; WI_SAVED = {}; wiRnd = () => 0; let zs = countItem('zhusha'); takeItems('zhusha', 2); const z1a = zs - countItem('zhusha');
    L('zhifu_zhu'); WI_SAVED = {}; zs = countItem('zhusha'); takeItems('zhusha', 2); const z1b = zs - countItem('zhusha'); WI_C = null;
    ok(z1a === 2 && z1b === 0, `省朱砂：扣朱砂 ${z1a} → ${z1b}`);
    takeItems('zhusha', countItem('zhusha')); give('zhusha', 1); const cb = craftNew('fu', 'hy_shrine'); craftFill(cb, 'r_dingpo');
    const bw0 = craftPlan(cb).why.join(), b1 = cb.input.zhusha; L('zhifu_xue'); craftFill(cb, 'r_dingpo'); const pb2 = craftPlan(cb);
    ok(bw0 === '' && b1 === 1 && cb.input.zhusha === 2 && !pb2.why.some(w => /朱砂/.test(w)) && pb2.blood === WI.blood, '血符：缺朱砂時只放得進 1 份、學會後補成 2 份用血 ' + bw0 + '｜' + b1 + '｜' + pb2.why);
    wiRnd = () => 0.99; P.hp = maxHp(); WI_C = cb; WI_SAVED = {}; takeItems('zhusha', 2); WI_C = null; ok(P.hp === maxHp() - WI.blood && !countItem('zhusha'), '血符：沒扣血 ' + P.hp);
    stOff();
    // 符的檔、信手、連符
    fresh(); spot(); const efu = foe('wolf', 1);
    give('fu_hushen', 1, 'blue'); useFu(invPick('fu_hushen')); ok(P.shield && P.shield.v === 24, '筆力：良品護身符沒擋 24 ' + JSON.stringify(P.shield));
    P.shield = null; const bar = () => { efu.bar = -2000; give('fu_hushen', 1); useFu(invPick('fu_hushen')); return efu.bar + 2000; };
    const wA = bar(); L('zhifu_h1'); const wB = bar(); ok(wB > 0 && Math.abs(wB - wA / 2) <= 1, `信手：用符的後搖沒減半（敵人條 ${wA} → ${wB}）`);
    P.shield = null; L('zhifu_lian'); ok(/不到兩張/.test(skWhy('zhifu_lian')), '連符：沒符沒說');
    give('fu_hushen', 2); skUse('zhifu_lian'); ok(P.shield && P.shield.v === 16 + Math.round(16 * 0.7) && !countItem('fu_hushen') && P.cds.zhifu_lian > 0, '連符：護身沒疊或沒冷卻 ' + JSON.stringify(P.shield));
    give('fu_hushen', 2); ok(/還要/.test(skWhy('zhifu_lian')), '連符：冷卻中能用');

    // 6. 製皮
    fresh(); stOn();
    const tanT = () => { give('hide', 4); const t = S.t, h = countItem('hide'); craftTan(); return [S.t - t, h - countItem('hide')]; };
    wiRnd = () => 0; const [t0, u0h] = tanT(); L('zhipi_rou'); L('zhipi_kuai'); const [t1, u1h] = tanT();
    ok(t1 === t0 / 2 && u0h === 3 && u1h === 2, `熟皮快、鞣得勻：時間 ${t0}→${t1}、耗皮 ${u0h}→${u1h}（沒學照原本三張，學了兩成只吃兩張）`);
    wiRnd = () => 0.99; ok(tanT()[1] === 3, '鞣得勻：沒擲中也省了皮');
    // 鑲邊、縫得密、物盡其用、王皮
    const cpi = craftNew('pi', 'hy_leather'); give('beast_hide', 1, 'rare'); give('leather_t', 2); cpi.input = { leather_t: 1, 'beast_hide:rare': 1 };
    WI_C = cpi; wiRnd = () => 0.99; const p0 = afCraft('pi', 'leather', 'white', { pts: {}, rareMats: 1 });
    L('zhipi_xiang'); L('zhipi_mi'); L('zhipi_h1'); L('zhipi_h2'); const p1 = afCraft('pi', 'leather', 'white', { pts: {}, rareMats: 1 }); WI_C = null;
    const ak = (p1.af || []).map(a => a[0]);
    ok(!p0.af && ak.includes('armor') && ak.filter(k => k === 'wi_warm').length <= 1 && ak.includes('wi_warm') && p1.af.length >= 3, '鑲邊、縫得密、物盡其用、王皮：詞綴不對 ' + JSON.stringify(p1));
    addItem('leather', 1, 0, 'white', 0, { af: [['wi_warm', 1]] }); const wp0 = warmPts(); useItem(P.inv.length - 1); ok(warmPts() === wp0 + 1 + (SHL_DATA.BASES.leather.warm || 0), '縫得密：禦寒沒算 ' + wp0 + '→' + warmPts());
    // 省皮
    WI_C = cpi; WI_SAVED = {}; wiRnd = () => 0; let lt = countItem('leather_t'); takeItems('leather_t', 1); const lA = lt - countItem('leather_t');
    L('zhipi_sheng'); WI_SAVED = {}; lt = countItem('leather_t'); takeItems('leather_t', 1); const lB = lt - countItem('leather_t'); WI_C = null;
    ok(lA === 1 && lB === 0, `省皮：扣皮 ${lA} → ${lB}`);
    // 做鞍：配方、負重
    ok(!learned().includes('v_wi_an'), '做鞍：沒學就有配方'); L('zhipi_an'); wiSync();
    ok(craftRecipes('pi').some(R => R.id === 'v_wi_an' && craftKnown('pi', R)) && craftRecipes('pi').some(R => R.id === 'v_wi_tuo'), '做鞍：皮架上沒有鞍囊、馱袋');
    S.mount = { own: 1, ride: 1, map: mapId(), x: P.x, y: P.y }; const cc0 = carryCap(); give('wi_an', 1); give('wi_tuo', 1); const cc1 = carryCap(); S.mount.ride = 0; const cc2 = carryCap(); S.mount = { own: 0 };
    ok(cc1 === cc0 + 9 && cc2 === cc0 - MOUNT.cap, `做鞍：騎馬負重 ${cc0} → ${cc1}（不騎 ${cc2}）`);
    stOff();
    // 補甲（野）
    fresh(); spot(); give('leather', 1); useItem(invPick('leather')); L('zhipi_bu');
    ok(/熟皮或獸皮/.test(skWhy('zhipi_bu')), '補甲：沒皮沒說 ' + skWhy('zhipi_bu'));
    give('leather_t', 1); const ar0 = armorVal(); skUse('zhipi_bu'); ok(armorVal() === ar0 + 1 && !countItem('leather_t'), '補甲：護甲沒 +1 ' + logs());
    unequip('chest'); ok(/輕甲/.test(skWhy('zhipi_bu')), '補甲：沒穿甲沒擋');

    // 7. 舊檔：新欄位缺了照樣跑
    try { fresh(); delete P.wiHot; delete P.wiPen; delete P.wiWarm; P.made = undefined; give('bread', 1); useItem(invPick('bread')); craftPlan(craftNew('duan', 'hy_smith')); } catch (e) { ok(0, '缺欄位出錯 ' + e.message); }
    out.fail = fail; return out;
  }).catch(e => ({ fail: ['evaluate 丟錯：' + e.message] }));
  const fail = (r.fail || []).concat(errs);
  console.log(JSON.stringify({ n: r.n }, null, 0));
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exitCode = 1; } else console.log('OK skx_wi');
  await b.close();
})();
