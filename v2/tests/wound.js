// V2-2C 傷勢：怎麼來（一下掉四分之一、見底又挨打、種類、灰窯原只輕皮肉、新手前 3 天、鬥坑不算）、影響與上限、包紮、三種治法、最多 4 處、存讀檔；
// 後半照玩家的方式實走：真的按鍵打一場受傷、看訊息與狀態牌、背包裡包紮、回客棧睡一夜、找白朮治傷。用法：node v2/tests/wound.js
const { mk } = require('./keylib');
(async () => {
  const T = mk('wound', process.env.SHOTDIR || '/tmp/v2wound'); T.limit(600);
  const p = await T.open(), ok = T.ok;
  const r = await p.evaluate(() => {
    const fail = [], out = {}, chk = (c, m) => { if (!c) fail.push(m); };
    SHL_TIME.weatherHere = () => 'clear';
    const reset = (d) => { newGame(); closePanel(); S.t = (d - 1) * 1440 + 10 * 60; P.wounds = []; P.hp = maxHp(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const R0 = wnRoll; let roll = null; wnRoll = function () { return roll === null ? R0() : roll; };
    // 找一塊野外空地放怪：玩家站好，旁邊一格是怪
    const foeNext = (id) => { for (const [dx, dy] of DIRS) if (passMon(P.x + dx, P.y + dy) && !entAt(P.x + dx, P.y + dy)) { const e = spawnFoe(id, P.x + dx, P.y + dy); e.aw = 1; return e; } };
    const spotOut = () => { const ox = P.x, oy = P.y; for (let r = 0; r < 40; r++) for (let y = oy - r; y <= oy + r; y++) for (let x = ox - r; x <= ox + r; x++) if (inb(x, y) && !inTown(x, y) && passMon(x, y) && !OB[K(x, y)] && !entAt(x, y) && DIRS.every(([a, b]) => passMon(x + a, y + b) && !entAt(x + a, y + b))) { P.x = x; P.y = y; return; } };
    const hitBy = (e, k, dmg) => { e.pi = 0; e.charged = 0; FOE[e.mon].pat = [k]; const d0 = FOE[e.mon].dmg; FOE[e.mon].dmg = [dmg, dmg]; P.defend = P.evade = 0; P.shield = null; const dd = dodgeChance; dodgeChance = () => 0; foeAct(e); dodgeChance = dd; FOE[e.mon].dmg = d0; };
    const keep = JSON.stringify(FOE.wolf.pat), keepB = JSON.stringify(FOE.bandit.pat), keepG = JSON.stringify(FOE.golem.pat);

    // 1. 新手前 3 天：一下掉一大半也不受傷
    reset(2); spotOut(); let w = foeNext('bandit'); hitBy(w, 'atk', 40);
    chk(!(P.wounds || []).length, '前 3 天受了傷');
    chk(wnAdd('cut', 1) === false, '前 3 天 wnAdd 加成了');
    // 2. 一下掉 ≥ 生命上限四分之一 → 一處輕傷；種類照打你的：刀＝皮肉、守墓俑＝筋骨、撕咬＝皮肉、毒＝內傷
    reset(10); spotOut(); out.map = mapId();
    const big = Math.ceil(maxHp() / 4 / hurtMult()) + 1;
    gotoMap('guandao', 95, 32); spotOut();   // 官道不是最弱的一圈
    w = foeNext('bandit'); hitBy(w, 'atk', big); chk(P.wounds.length === 1 && P.wounds[0].k === 'cut' && P.wounds[0].s === 1 && P.wounds[0].by === '劫匪', '劫匪一刀沒有留下輕皮肉傷 ' + JSON.stringify(P.wounds));
    chk(S.log.slice(-3).some(l => /皮肉傷。包紮起來/.test(l.t)), '受傷沒有訊息');
    P.hp = maxHp(); w.dead = 1; w = foeNext('golem'); hitBy(w, 'atk', big); chk(P.wounds[1] && P.wounds[1].k === 'bone', '守墓俑沒有打出筋骨傷');
    P.hp = maxHp(); w.dead = 1; w = foeNext('bogcorpse'); hitBy(w, 'poison', big); chk(P.wounds[2] && P.wounds[2].k === 'inner', '毒沒有打出內傷');
    P.hp = maxHp(); P.wounds = []; w.dead = 1; w = foeNext('bandit'); hitBy(w, 'atk', 3); chk(!P.wounds.length, '小傷也留了傷');
    // 3. 生命 < 兩成又挨打：照機率把輕傷變重；沒有輕傷就加一處輕傷
    P.hp = maxHp() * 0.15; roll = 0; hitBy(w, 'atk', 2); chk(P.wounds.length === 1 && P.wounds[0].s === 1, '見底挨打沒有加一處輕傷');
    P.hp = maxHp() * 0.15; hitBy(w, 'atk', 2); chk(P.wounds.length === 1 && P.wounds[0].s === 2, '見底再挨打輕傷沒有變重');
    P.hp = maxHp() * 0.15; P.wounds = []; roll = 0.99; hitBy(w, 'atk', 2); chk(!P.wounds.length, '沒擲中也受了傷');
    roll = null;
    // 4. 灰窯原（最弱的一圈）：只會輕皮肉傷，守墓俑砸也一樣
    reset(10); spotOut(); w = foeNext('golem'); hitBy(w, 'atk', big); P.hp = maxHp() * 0.15; roll = 0; hitBy(w, 'atk', 2); hitBy(w, 'atk', 2); roll = null;
    out.wild = JSON.stringify(P.wounds.map(x => x.k + x.s));
    chk(P.wounds.length === 1 && P.wounds[0].k === 'cut' && P.wounds[0].s === 1, '灰窯原留下了輕皮肉傷以外的傷 ' + out.wild);
    // 5. 鬥坑、比武的對手不留傷
    P.wounds = []; P.hp = maxHp(); w.pitMe = 1; hitBy(w, 'atk', big); chk(!P.wounds.length, '鬥坑裡受了傷'); w.pitMe = 0; w.tnMe = 1; hitBy(w, 'atk', big); chk(!P.wounds.length, '比武受了傷');
    // 6. 陷阱：筋骨傷
    reset(10); gotoMap('guandao', 95, 32); const hp0 = P.hp; P.hp = maxHp(); TRAPS.zz_t = { name: '試驗用的落石', hp: Math.ceil(maxHp() / 3) }; trapSpring('zz_t'); delete TRAPS.zz_t;
    chk(P.wounds.length === 1 && P.wounds[0].k === 'bone', '陷阱沒有留下筋骨傷 ' + JSON.stringify(P.wounds));
    FOE.wolf.pat = JSON.parse(keep); FOE.bandit.pat = JSON.parse(keepB); FOE.golem.pat = JSON.parse(keepG);

    // 7. 影響：疊加、有上限；char.js 讀進去
    reset(10); const m0 = maxHp(), c0 = carryCap(), h0 = hitChance();
    wnAdd('cut', 1); chk(maxHp() === Math.round(m0 * 0.92), '輕皮肉傷生命上限沒有 −8% ' + maxHp());
    wnAdd('bone', 2); chk(carryCap() < c0 && hitChance() < h0 && wnFx().pace === 0.7, '重筋骨傷沒有降負重、命中、腳程');
    wnAdd('inner', 1); chk(wnFx().noRegen && wnFx().fatMult > 1, '內傷沒有不回血、累得快');
    const hpR = P.hp = maxHp() - 10; passTime(60, { safe: 1 }); chk(P.hp <= hpR, '內傷還在自然回血');
    P.wounds = []; for (let i = 0; i < 4; i++) wnAdd('cut', 2); out.capHp = [m0, maxHp()]; chk(maxHp() === Math.round(m0 * 0.6), '生命上限最多降四成 ' + out.capHp);
    // 8. 最多 4 處：滿了最輕的那一處變重；都是重傷不再加
    reset(10); for (let i = 0; i < 4; i++) wnAdd('cut', 1); wnAdd('bone', 1); chk(P.wounds.length === 4 && P.wounds.filter(x => x.s === 2).length === 1, '滿了沒有把一處變重');
    for (let i = 0; i < 5; i++) wnAdd('cut', 1); chk(P.wounds.length === 4 && P.wounds.every(x => x.s === 2) && wnAdd('cut', 1) === false && wnBad(), '都是重傷還加得上');
    // 9. 流血：沒包紮每小時掉 1（最少留 1）；包紮（乾淨布條）就停，並清掉 sick.js 的傷口
    // 吃飽時本來就會慢慢回血（一小時約 1，剛好跟輕傷流的一樣多）：先量沒傷的兩小時，再比有傷的少多少
    reset(10); gotoMap('guandao', 95, 32); P.hp = 30; P.sat = 80; passTime(120, { safe: 1 }); const heal9 = P.hp - 30;
    wnAdd('cut', 1); P.hp = 30; P.sat = 80; const t9 = S.t; passTime(120, { safe: 1 });
    out.bleed = 30 + heal9 - P.hp; chk(out.bleed > 1.5, '沒包紮的皮肉傷沒有流血');
    chk(P.sick && P.sick.wound, '沒包紮的皮肉傷沒有接上 sick.js 的傷口（化膿那一擲）');
    addItem('wn_strip', 1); useItem(P.inv.findIndex(i => i.id === 'wn_strip')); chk(P.wounds[0].b === 1 && !countItem('wn_strip') && !P.sick.wound, '乾淨布條沒有包紮好、沒清傷口');
    const h9 = P.hp; passTime(120, { safe: 1 }); chk(P.hp >= h9, '包紮了還在流血');
    P.hp = 1; P.wounds[0].b = 0; passTime(120, { safe: 1 }); chk(P.hp >= 1, '流血把人流死了');
    // 金創藥水喝下去順手紮；止血草也能紮；內傷紮不了
    reset(10); wnAdd('cut', 1); addItem('pot_hp', 1); useItem(P.inv.findIndex(i => i.id === 'pot_hp')); chk(P.wounds[0].b === 1, '金創藥水沒有順手包紮');
    wnAdd('cut', 1); addItem('herb_zx', 1); useItem(P.inv.findIndex(i => i.id === 'herb_zx')); chk(P.wounds[1].b === 1 && !countItem('herb_zx'), '止血草沒有包紮');
    reset(10); wnAdd('inner', 1); addItem('wn_strip', 1); useItem(P.inv.findIndex(i => i.id === 'wn_strip')); chk(countItem('wn_strip') === 1 && /內傷包紮沒用/.test(lastLog()), '內傷包紮沒說沒用');
    // 夾板：乾淨布條＋木柴，影響減半；沒木柴說要什麼
    reset(10); wnAdd('bone', 2); addItem('wn_strip', 1); useItem(P.inv.findIndex(i => i.id === 'wn_strip')); chk(!P.wounds[0].b && /木柴/.test(lastLog()), '沒木柴沒說要木柴');
    addItem('wood', 1); useItem(P.inv.findIndex(i => i.id === 'wn_strip')); chk(P.wounds[0].b === 1 && !countItem('wood') && !countItem('wn_strip') && wnFx().pace === 0.85, '夾板沒綁上或影響沒減半 ' + wnFx().pace);
    // 鋪子買得到乾淨布條
    chk(SHOPS.hy_apoth.stock.some(r => r[0] === 'wn_strip') && SHOPS.dy_apoth.stock.some(r => r[0] === 'wn_strip'), '藥鋪沒賣乾淨布條');

    // 10. 三種治法：床上睡一夜每處好一級；露宿只有包紮過的輕皮肉傷；大夫當場好一級、收錢
    reset(10); wnAdd('cut', 1); wnAdd('bone', 2); wnAdd('inner', 1); P.sat = 80; P.hp = 20;
    sleepUntilMorning(); out.bed = JSON.stringify(P.wounds.map(x => x.k + x.s));
    chk(P.wounds.length === 1 && P.wounds[0].k === 'bone' && P.wounds[0].s === 1 && P.hp === maxHp(), '床上睡一夜沒有每處好一級 ' + out.bed);
    chk(S.log.slice(-3).some(l => /傷好了一些/.test(l.t)), '傷好了沒有訊息');
    reset(10); spotOut(); campRisk = () => 0; wnAdd('cut', 1); wnAdd('cut', 1); wnAdd('bone', 1); P.wounds[0].b = 1; S.t = (10 - 1) * 1440 + 21 * 60; addItem('wood', 6); addItem('tinder', 1); campLight();
    campSleep(); out.camp = JSON.stringify(P.wounds.map(x => x.k + x.s + (x.b ? 'b' : '')));
    chk(P.wounds.length === 2 && !P.wounds.some(x => x.b), '露宿應該只好包紮過的輕皮肉傷 ' + out.camp);
    reset(10); wnAdd('cut', 2); wnAdd('bone', 1); P.gold = 100; S.t = (10 - 1) * 1440 + 10 * 60;
    const doc = S.ents.find(e => e.def === 'np_baizhu'); doc.st = 'w';
    const opts = talkOpts(doc, 0); chk(opts.some(o => o.act === 'wn_doc' && /28 兩/.test(o.extra)), '白朮沒有「治傷」或價錢不對 ' + JSON.stringify(opts.map(o => o.act + ':' + o.extra)));
    chk(opts.findIndex(o => o.act === 'wn_doc') > opts.findIndex(o => o.act === 'trade'), '治傷沒有排在買賣後面');
    const isO = canTrade; canTrade = () => ''; wnDoc(doc); canTrade = isO;
    chk(P.gold === 72 && P.wounds.length === 1 && P.wounds[0].k === 'cut' && P.wounds[0].s === 1 && P.wounds[0].b === 1, '治傷沒有收錢、好一級、紮好 ' + P.gold + JSON.stringify(P.wounds));
    P.gold = 3; wnDoc(doc); chk(/銀兩不夠/.test(lastLog()) && P.wounds.length === 1, '錢不夠也治了');
    chk(talkOpts(S.ents.find(e => e.def === 'np_kushen') || { def: 'np_kushen', k: 'npc' }, 0).some(o => o.act === 'wn_doc') || !S.ents.find(e => e.def === 'np_kushen'), '苦參沒有治傷');
    // 11. 看得見：狀態牌、提示框、角色面板
    reset(10); wnAdd('cut', 2); wnAdd('bone', 1); refreshHUD();
    const tag = document.querySelector('#tags [data-tip="wn"]'); chk(tag && /傷 2/.test(tag.textContent) && /danger/.test(tag.getAttribute('style')), '狀態牌沒有「傷 2」或重傷不是紅的');
    const tip = statTip('wn'); chk(/傷勢 2 處/.test(tip) && /生命上限/.test(tip) && /睡一夜/.test(tip), '提示框沒寫傷與怎麼治 ' + tip.slice(0, 80));
    chk(/筋骨傷/.test(statTip('wn:1')), '單處的提示框不對');
    chk(/傷勢/.test(sickCharHTML()) && (sickCharHTML().match(/data-wn=/g) || []).length === 2, '角色面板沒有列傷');
    // 12. 存讀檔；舊存檔沒有 P.wounds 也讀得進來
    const sv = serialize(); P.wounds = []; chk(loadState(sv) && P.wounds.length === 2 && P.wounds[0].s === 2, '存讀檔掉了傷');
    const old = JSON.parse(sv); delete old.player.wounds; chk(loadState(JSON.stringify(old)) && !wnList().length && wnFx().maxHp === 0 && maxHp() > 10, '舊存檔讀不進來');
    wnRoll = R0;
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  for (const m of r.fail) ok(false, m);
  ok(!r.fail.length, `規矩：${r.fail.length} 條不對`);

  // ---------- 實走：灰窯南門外打一隻狼（血快見底），受傷、看訊息與狀態牌 → 背包裡包紮 → 回客棧睡 → 又帶傷，找白朮治傷 ----------
  await p.evaluate(() => {
    newGame(); closePanel(); SHL_TIME.weatherHere = () => 'clear'; S.t = 9 * 1440 + 9 * 60; P.wounds = []; P.gold = 200; addItem('wn_strip', 2);
    for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
    const g = MAPS.wild.town.gates[0]; let s = null;
    for (let r = 4; r < 12 && !s; r++) for (let dx = -r; dx <= r && !s; dx++) { const x = g[0] + dx, y = g[1] + r; if (passMon(x, y) && !OB[K(x, y)] && !entAt(x, y) && passMon(x + 1, y) && !entAt(x + 1, y)) s = [x, y]; }
    P.x = s[0]; P.y = s[1]; P.hp = Math.round(maxHp() * 0.15); WN.WORSE_P = 1;   // 這一場一定擲中（規矩那段量過機率）
    const e = spawnFoe('wolf', s[0] + 1, s[1]); e.aw = 1; e.hp = e.mhp = 60; e.pi = 0; FOE.wolf.pat = ['atk']; dodgeChance = () => 0; UI.refresh();
  });
  await T.shot('before');
  for (let i = 0; i < 12 && !(await p.evaluate(() => (P.wounds || []).length)); i++) { await T.alive(); await T.press('ArrowRight'); }
  const hurt = await p.evaluate(() => ({ w: P.wounds.map(w => w.k + w.s), log: S.log.slice(-6).map(l => l.t).join('｜'), tag: (document.querySelector('#tags [data-tip="wn"]') || {}).textContent || '' }));
  ok(hurt.w.join() === 'cut1', '打狼受了一處輕皮肉傷：' + hurt.w);
  ok(/狼撕開了你的/.test(hurt.log) && /包紮起來/.test(hurt.log), '訊息列說了受傷與怎麼辦：' + hurt.log.slice(-90));
  ok(/傷 1/.test(hurt.tag), '狀態那一排有「傷 1」');
  await p.evaluate(() => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; FOE.wolf.pat = ['atk', 'bleed', 'atk', 'guard']; WN.WORSE_P = 0.3; UI.refresh(); });
  await p.hover('#tags [data-tip="wn"]'); await p.waitForSelector('#stip', { state: 'visible' });
  ok(/怎麼|解除/.test(await p.textContent('#stip')) && /包紮/.test(await p.textContent('#stip')), '滑上狀態牌看得到怎麼治');
  await T.shot('hurt_tip');
  await p.mouse.move(640, 300);
  // 背包裡點乾淨布條 → 包紮
  ok(await T.useItem('wn_strip', '包紮'), '背包裡的乾淨布條有「包紮」');
  ok(await p.evaluate(() => P.wounds[0].b === 1 && /包紮好了/.test(S.log.slice(-3).map(l => l.t).join())), '包紮好了，訊息列說了');
  // 角色面板看傷
  await p.keyboard.press('KeyC'); await p.waitForFunction(() => !!PANEL);
  ok(await p.locator('#panel .schip[data-wn]').count() === 1, '角色面板列出一處傷');
  await p.hover('#panel .schip[data-wn="0"]'); await T.shot('char_panel');
  await p.keyboard.press('Escape');
  // 回客棧：撞掌櫃、住一晚
  const inn = await p.evaluate(() => S.ents.find(e => e.k === 'npc' && DEF[e.def].inn).id);
  ok(await T.bumpEnt(inn), '走到客棧撞到掌櫃');
  ok(await T.hb('住宿'), '頭上有「住宿」');
  await T.idle(); await p.waitForFunction(() => !(P.wounds || []).length || S.t % 1440 >= 360 && S.t % 1440 < 600, null, { timeout: 20000 }).catch(() => {});
  ok(await p.evaluate(() => !P.wounds.length && /傷好了一些/.test(S.log.slice(-5).map(l => l.t).join())), '客棧睡一夜，輕傷好了，訊息列說了：' + await T.lastLog());
  await T.shot('slept');
  // 又帶著一處重筋骨傷（設定）→ 找白朮治傷
  // 睡醒可能已經傍晚，走到藥鋪剛好打烊：撥到隔天早上再去
  await p.evaluate(() => { S.t += (1440 + 540 - S.t % 1440) % 1440; wnAdd('bone', 2, '山豬'); UI.refresh(); });
  ok(await T.waitFor(() => { const e = S.ents.find(e => e.def === 'np_baizhu'); return e && !canTrade(e); }, 40, null, 'KeyR'), '回春藥鋪開門了');
  const doc = await p.evaluate(() => S.ents.find(e => e.def === 'np_baizhu').id);
  ok(await T.bumpEnt(doc), '走到藥鋪撞到白朮');
  await T.shot('doctor');
  const g0 = await p.evaluate(() => P.gold);
  ok(await T.hb('治傷'), '白朮頭上有「治傷」');
  await T.idle();
  const after = await p.evaluate(() => ({ w: P.wounds.map(w => w.k + w.s + (w.b ? 'b' : '')), gold: P.gold, log: S.log.slice(-3).map(l => l.t).join('｜') }));
  ok(after.w.join() === 'bone1b' && g0 - after.gold === 20, '治傷：重筋骨傷轉輕、綁好，收 20 兩：' + JSON.stringify(after));
  await T.shot('treated');
  ok(!T.errs.length, '沒有錯誤：' + T.errs.slice(0, 3).join(' / '));
  await T.close();
  console.log(T.fail ? `FAIL ${T.fail} 條` : `全部通過（${T.checks} 條）`);
  process.exit(T.fail ? 1 : 0);
})();
