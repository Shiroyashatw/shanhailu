// V2-NA 九幽殿、販人四階與九尾樓：硬規矩（強制湊 100 單沒有未成年、直接叫硬規矩的函式被擋、CHILD_HURT 是空的）、入殿與升階（契印）、
// 把風（入夜、三班、有人過來）、押手（接單、帶出、牽著走、被鎮民看見、被兵盤查、交接、放人、過期）、掌帳（議價、抽成）、分櫃（雇人押、隔天結帳）、
// 自帶單、九尾樓（門、交接、贖身、留宿、打聽）、被抓、揭發與退線、後巷的門與鹽道沒壞、舊存檔、說明頁
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2na';
(async () => {
  require('fs').mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (name, keep) => { await p.evaluate((k) => { if (!k) UI.refresh(); }, keep); await p.waitForTimeout(400); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  const fail = [];
  const ev = async (fn, arg) => { let r; try { r = await p.evaluate(fn, arg); } catch (e) { const f = await p.evaluate(() => T.fail).catch(() => []); console.log('FAIL ' + JSON.stringify(fail.concat(f, errs, [e.message.split('\n')[0]]), null, 1)); await b.close(); process.exit(1); } if (r && r.fail) fail.push(...r.fail); return r; };
  // 慢動作：跑條要畫出來（ACT_FAST 關掉一下），截圖後等它跑完
  const slow = async (fn, name, arg) => { await p.evaluate(() => { window.ACT_FAST = false; }); await ev(fn, arg); await p.evaluate(() => { if (ACT) { ACT.dur = 1e9; ACT.t0 = performance.now() - 4e8; } }); await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}/${name}.png` }); await p.waitForTimeout(800); await p.evaluate(() => { window.ACT_FAST = true; if (ACT) actEnd(); }); };
  await p.evaluate(() => {
    window.T = {
      fail: [], ok(c, m) { if (!c) T.fail.push(m); },
      at(h, d) { S.t = (d === undefined ? day() - 1 : d - 1) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); },
      rest() { P.fat = 0; P.sat = 100; P.hp = maxHp(); P.thirst = 0; const s = lawSt(); if (s.w || S.arrest || s.pend) { s.w = 0; s.resist = 0; s.pend = null; s.mode = null; s.felony = false; s.charges = []; P.wanted = 0; S.arrest = null; calmTown(); } if (S.renlu) S.renlu.hunt = 0; },
      run(mins) { for (let i = 0; i < mins / 2; i++) { T.rest(); passTime(2, { safe: 1 }); if (S.over) break; } },
      ent: (id) => S.ents.find(e => e.def === id && !e.dead && !e.rlGone),
      rec: (id) => S.renlu.ppl.find(r => r.id === id),
      out() { const f = T.fail; T.fail = []; return { fail: f }; },
      stand(x, y) { const e = entAt(x, y); if (e) { const sp = DIRS.map(([a, c]) => [x + a, y + c]).find(([a, c]) => passable(a, c, e) && !entAt(a, c)); if (sp) { e.x = sp[0]; e.y = sp[1]; } } P.x = x; P.y = y; P._path = null; },
      k(t) { P.karma = t === 'xiong' ? -100 : LAW.K_TIERS.find(x => x[0] === t)[1] + 1; T.ok(kTier(P.karma) === t, '善惡設不到 ' + t); },
      head(e) { interactPanel(e); return HEAD && HEAD.e === e ? HEAD.rows()[0].map(x => x.act) : []; },
      press(act) { if (!HEAD || !HEAD.on[act]) { T.fail.push('沒有按鈕 ' + act); return; } HEAD.on[act].call(HEAD); },
      // 跟著的人走幾步（npcTurn）
      steps(n) { for (let i = 0; i < n; i++) { T.rest(); passTime(2, { safe: 1 }); } },
      lead: () => S.jy.esc && S.jy.esc.ids.map(id => rlOf('rl_p' + id)).filter(Boolean),
      pend(list) { S.jy.pend = { wd: wday(), list: list.map(([buyer, n]) => ({ buyer, n, took: 0 })) }; S.jy.pool = 24; S.jy.poolWd = wday(); }
    };
    closePanel(); T.rest(); P.gold = 2000;
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); T.at(10, 2); outBack(S.t); passTime(2);
  });

  // 0. 後巷：九尾樓的門在崖上，牙行、寄魂鋪、骰坊、鬥坑、暗診的門與鹽道沒動
  await ev(() => {
    T.ok(OB[K(34, 60)] === O.QLDOOR && OB[K(31, 60)] === O.YHDOOR && OB[K(26, 60)] === O.GDOOR && OB[K(29, 60)] === O.GDOOR, '後巷崖上的門不對');
    T.ok([16, 19, 22].every(x => OB[K(x, 60)] && OB[K(x, 60)] !== O.CLIFF), '骰坊、鬥坑、黑水的門不見了 ' + [16, 19, 22].map(x => OB[K(x, 60)]));
    T.ok(SALT_PATH.every(([x, y]) => OB[K(x, y)] === O.CLIFF || OB[K(x, y)] === O.SALTPATH) && passable(33, 59) && passable(34, 59), '鹽道口被擋了');
    T.ok(BIDX.dy_jiuwei >= 0 && OB[K(42, 69)] === O.JYSTEP && T.ent('yh_ql'), '九尾樓屋裡沒蓋好');
    T.ok(RL.BUY.qinglou && RL.BUY.qinglou.P === 40, '九尾樓沒列為買主');
    return T.out();
  });

  // 1. 硬規矩：強制湊 100 單，名單上沒有未成年；候選人塞孩子進來也被擋；直接叫自帶單、贖身、掌帳用孩子都不行
  await ev(() => {
    S.jy.pool = 1e6; window.JY_BLOCKED = [];
    let i = 0; window.JY_FORCE = { cand: () => { const r = rlNew('jyw'); i++; if (i % 3 === 0) r.age = 9 + (i % 8); return r; } };
    const all = []; for (let k = 0; k < 100; k++) all.push(...jyFill(4, 'jyw'));
    T.ok(all.length > 200 && all.every(id => { const r = T.rec(id); return r && r.age >= 18 && childOk(r); }), '湊人的名單上有未成年 ' + all.map(T.rec).filter(r => !r || r.age < 18).length);
    T.ok(window.JY_BLOCKED.length > 50 && window.JY_BLOCKED.every(a => a < 18), '塞進來的孩子沒被擋下');
    T.ok(!S.renlu.ppl.some(r => r.age < 18), '孩子留在人路的名單上');
    S.renlu.ppl = S.renlu.ppl.filter(r => !all.includes(r.id)); window.JY_FORCE = {}; S.jy.pool = 6;
    // 不用 cand 的正常湊人也跑 100 單
    S.jy.pool = 1e6; const nor = []; for (let k = 0; k < 100; k++) nor.push(...jyFill(5, 'jyw'));
    T.ok(nor.length === 500 && nor.every(id => T.rec(id).age >= 18), '正常湊人有未成年'); S.renlu.ppl = S.renlu.ppl.filter(r => !nor.includes(r.id)); S.jy.pool = 6;
    // 直接叫：孩子裝不進袋子、記不進帳、不在贖身名冊、掌帳不收
    const kid = Object.keys(DEF).find(id => DEF[id].job === 'kid' && SEAT[id]);
    T.ok(kid && !sackAdult(kid) && !sackNew(kid), '孩子裝得進麻布袋');
    S.renlu.tier = 4; S.sack.bags.push({ id: 9999, def: kid, n: '孩子', at: 'back', doses: [], t0: S.t, wake: S.t + 999 }); const g0 = P.gold;
    T.stand(36, 69); T.ok(!jySelfIn('bing') && P.gold === g0 && sackBack(), '孩子的袋子記進了帳本'); S.sack.bags = S.sack.bags.filter(x => x.id !== 9999);
    const r = rlNew('held'); Object.assign(r, { age: 12, by: 'qinglou', until: 9999, hd: day() }); T.ok(!jyRoster().includes(r) && !jyRedeem(r.id), '孩子在九尾樓的名冊上');
    S.renlu.o = { id: 999, buyer: 'bing', n: 2, ids: [r.id], d: day(), st: 'gather', clue: 0, vis: [], cap: [] }; T.ok(!jyKeepable(), '掌帳收了有孩子的單');
    S.renlu.o = null; S.renlu.ppl = S.renlu.ppl.filter(q => q !== r); S.renlu.tier = 0;
    T.ok(rlOrder && childPick([{ age: 10 }, { age: 30 }]).length === 1, 'childPick 沒篩');
    return T.out();
  });

  // 2. 入九幽殿：惡名才有門路；投名狀收兩塊遺屬軍牌（不是販人）；交材料、升獄使烙契印
  await ev(() => {
    T.k('normal'); T.stand(33, 76); passTime(2); const po = T.ent('jh_po');
    T.stand(po.x - 1, po.y); T.ok(!T.head(po).includes('jy_join'), '善惡普通也有入殿'); headClose();
    T.k('bad'); T.ok(T.head(po).includes('jy_join'), '惡名沒有入殿');
    return T.out();
  });
  await shot('n01_join');
  await ev(() => {
    const po = T.ent('jh_po'); T.press('jy_join'); T.ok(evS().oath && evS().oath.id === 'jy', '沒有投名狀');
    T.ok(!/人|押|販/.test(EVIL.jy.oath.label.replace('遺屬', '')), '投名狀扯到販人');
    T.head(po); T.ok(HEAD.rows()[0].find(x => x.act === 'jy_oath').dis, '沒軍牌也能交'); addItem('dogtag', 2, 'family'); T.head(po); T.press('jy_oath');
    T.ok(jyIn() && evS().rank === 0 && countItem('dogtag') === 0, '交了軍牌沒入殿');
    for (let i = 0; i < 3; i++) { addItem('bone_relic', 1); addItem('blood_moss', 3); T.head(po); T.press('jy_mat'); }
    T.ok(S.jy.mats === 3 && evS().feat['jy:mat3'] && evS().merit === 4.5, '交材料沒記門功 ' + evS().merit);
    evS().merit = 12; T.k('xiong'); const w0 = lawSt().w; T.head(po); T.press('jy_rank');
    T.ok(evS().rank === 1 && S.jy.seal && lawSt().w >= w0 + 15 && evMarkOf() === 'jy', '升獄使沒烙契印、沒記通邪');
    T.rest(); headClose(); return T.out();
  });

  // 3. 入線、把風（入夜三個點、三班、有人過來時打暗號或不出聲）
  await ev(() => {
    T.stand(33, 69); passTime(2); const ban = T.ent('yh_ban'); T.stand(ban.x, ban.y - 1); if (mdist(P, ban) !== 1) T.stand(ban.x - 1, ban.y);
    T.ok(T.head(ban).includes('jy_book'), '領班頭上沒有帳本'); T.press('jy_book');
    T.ok(PANEL && /帳本/.test(PANEL.render().title), '帳本沒開'); PANEL.on.up.call(PANEL, '1');
    T.ok(S.renlu.tier === 1 && rlTier() === 1 && rlTouched(), '沒入線'); closePanel();
    // 白天不能把風
    T.stand(33, 56); T.ok(jySpotHere() && /入夜/.test(jyShiftWhy()), '白天也能把風');
    T.at(22); const k0 = P.karma, g0 = P.gold; window.JY_FORCE = { near: 0 };
    jyShift(); T.ok(S.jy.shifts === 1 && P.gold === g0 + 12 && P.karma <= k0 - 24 + 0.01, '把風一班沒照算（12 兩、−20 −4） ' + [P.gold - g0, P.karma - k0]);
    const k1 = P.karma; window.JY_FORCE = { near: 1 }; jyShift();
    T.ok(HEAD && HEAD.kind === 'obj' && /把風/.test(HEAD.title) && S.ents.some(e => e.jyPat), '有人過來時沒出選擇、沒有巡夜的兵');
    const t0 = S.jy.turned, g1 = P.gold; HEAD.opts[1].fn(); T.ok(S.jy.turned === t0 + 1 && P.gold === g1 + 6, '不出聲沒減半、沒記反水');
    T.ok(Math.abs(P.karma - (k1 - 4)) < 0.01, '第二班又扣了頭一回的 −20');
    window.JY_FORCE = { near: 0 }; jyShift(); T.ok(S.jy.shiftN.n === 3, '第三班沒算'); T.at(2); T.ok(/一夜最多/.test(jyShiftWhy()), '一夜超過三班 ' + jyShiftWhy());
    T.stand(12, 24); T.ok(jySpotHere() && jySpotHere().n === '關內難民棚', '關內難民棚不是把風點');
    T.rest(); return T.out();
  });
  await ev(() => { T.at(22, day() + 1); T.stand(33, 56); passTime(2); S.jy.shiftN = null; window.JY_FORCE = { near: 0 }; return T.out(); });
  await slow(() => { jyShift(); const e = mkNpc(DEF.jy_pat); e.id = 'jy_patshot'; e.jyPat = S.t + 300; placeNear(e, P.x + 3, P.y + 1); S.ents.push(e); for (const q of SAYS.slice()) sayDrop(q); }, 'n02_watch_patrol');
  await ev(() => { for (let i = S.ents.length - 1; i >= 0; i--) if (S.ents[i].jyPat) S.ents.splice(i, 1); T.rest(); return T.out(); });

  // 4. 押手：接單（帳本）→ 等在牙行 → 帶出 → 牽著走（換位、不能出遠門、腳程）→ 被鎮民看見 → 被兵盤查（說是長工）→ 交接
  await ev(() => {
    S.jy.shifts = 9; T.k('xiong'); T.at(10, day() + 1); T.stand(33, 69); passTime(2);
    const ban = T.ent('yh_ban'); T.stand(ban.x, ban.y - 1); if (mdist(P, ban) !== 1) T.stand(ban.x - 1, ban.y);
    T.head(ban); T.press('jy_book'); PANEL.on.up.call(PANEL, '2'); T.ok(S.renlu.tier === 2, '升不了押手');
    T.pend([['huangu', 3], ['qinglou', 2]]); renderPanel();
    T.ok(panelEl.querySelectorAll('.jyc[data-act="take"]').length === 2, '帳本上沒有兩張押手單');
    return T.out();
  });
  await shot('n03_ledger_take', 1);
  await ev(() => {
    PANEL.on.take.call(PANEL, '0'); const o = S.jy.esc;
    T.ok(o && o.st === 'wait' && o.ids.length === 3 && o.ids.every(id => jyAdult(T.rec(id)) && T.rec(id).at === 'jyw'), '接了單人沒等在牙行 ' + JSON.stringify(o));
    const es = T.lead(); T.ok(es.length === 3 && es.every(e => e.hood && inYH(e.x, e.y)), '等著的人沒蒙頭、不在牙行');
    T.ok(!PANEL, '接了單帳本沒收起來');
    passTime(2); T.ok(T.lead().every(e => inYH(e.x, e.y)), '等著的人自己走掉了');
    const w = es[0]; T.stand(w.x, w.y - 1); if (mdist(P, w) !== 1) T.stand(w.x + 1, w.y); T.ok(T.head(w).includes('jy_out'), '等著的人頭上沒有帶出'); headClose();
    return T.out();
  });
  await slow(() => { const w = T.lead()[0]; interactPanel(w); HEAD.on.jy_out.call(HEAD); }, 'n04_take_out');
  await ev(() => {
    const o = S.jy.esc; T.ok(o && o.st === 'lead' && o.ids.every(id => T.rec(id).at === 'jy'), '帶出後沒牽著 ' + JSON.stringify(o));
    const es = T.lead(); T.ok(es[0].rope === 'P' && es[1].rope === es[0].id && es.every(e => e.jyEsc && e.hood), '繩子沒一個牽一個');
    { const bk = entAt(31, 59); if (bk) { bk.x = 28; bk.y = 58; bk._path = null; } }   // 石階外偶爾站著路人
    const by0 = S.ents.find(e => e !== entAt(31, 58) && !e.dead && !DEF[e.def].rl && !DEF[e.def].guard && e.k !== 'mon' && !inYH(e.x, e.y)); const by = entAt(31, 58) || by0; if (by === by0) { by.x = 31; by.y = 58; by._path = null; } const ntB = npcTurn; npcTurn = e => (e === by ? undefined : ntB(e));   // 石階外唯一能站的一格被佔了：人還是要跟出來
    interactObj(33, 68); T.ok(P.x === 31 && P.y === 59, '石階沒帶回後巷 ' + JSON.stringify([P.x, P.y, !!ACT, !!PANEL, HEAD && HEAD.kind, lastLog()]));
    for (let i = 0; i < 10 && !T.lead().every(e => !inYH(e.x, e.y) && mdist(e, P) <= 4); i++) T.steps(1);
    npcTurn = ntB; T.ok(!by || (by.x === 31 && by.y === 58), '擋路的人走開了');
    T.ok(T.lead().every(e => !inYH(e.x, e.y) && mdist(e, P) <= 4), '人沒跟出牙行 ' + T.lead().map(e => [e.x, e.y]));
    const g0 = S.t; exitGo(MAPS.guandao.exits[0]); T.ok(mapId() === 'guandao' && /走不了遠路/.test(lastLog()), '押著人還能出遠門');
    P.pace = 0; let m = 0; for (let i = 0; i < 10; i++) m += stepMins(); T.ok(m > 10, '押著人腳程沒變慢（V2-PH：空手 10 步 10 分）' + m);
    T.ok(sackVisible() && sackShowing().lead, '押著人旁人看不到');
    // 撞到身後的人：換位，不開選單
    const e0 = T.lead()[0], dx = Math.sign(e0.x - P.x), dy = dx ? 0 : Math.sign(e0.y - P.y); if (mdist(e0, P) === 1) { const px = P.x, py = P.y; tryMove(dx, dy, false); T.ok(P.x === e0.x - 0 || (e0.x === px && e0.y === py), '撞身後的人沒換位'); }
    T.ok(!HEAD, '撞押著的人開了選單'); T.ok(/押著人/.test(campTags()), '狀態牌沒寫押著人');
    return T.out();
  });
  // 被鎮民看見：起疑（黃「？」）、說一句；有時跑去報官
  await ev(() => {
    T.stand(24, 50); T.steps(3); T.lead().forEach((e, i) => { e.x = 23 - i; e.y = 50; e._path = null; }); window.JY_FORCE = { rep: 1 };
    const f = S.ents.find(e => e.k === 'npc' && !e.dead && e.st !== 's' && sackKind(e) === 'folk' && !childIs(e) && !DEF[e.def].rl && !e.jyEsc);
    T.ok(f, '鎮上沒有鎮民'); f.x = P.x + 3; f.y = P.y + 1; f._path = null; f._skT = 0; f.st = 'n';
    sackSeen(); T.ok(f._mk && (f._mk.c === 'sus' || f._mk.c === 'warn') && f._rep, '鎮民看見押著人沒起疑、沒去報官 ' + JSON.stringify(f._mk));
    window.JY_FORCE = {}; window.__folk = f.id;
    return T.out();
  });
  await shot('n05_lead_seen_folk');
  // 被兵盤查：走過來、頭上出選項（讓他看、說是長工、塞錢、放人、動手）；說是長工過了
  await ev(() => {
    const f = S.ents.find(e => e.id === window.__folk); if (f) { f._rep = 0; f.st = 'n'; f.x = 8; f.y = 50; }
    for (const e of S.ents) if (DEF[e.def] && DEF[e.def].guard) { e._call = null; e._skGo = 0; }
    const g = S.ents.find(e => !e.dead && DEF[e.def].guard && DEF[e.def].role === '守關兵' && e.st !== 's');
    T.ok(g, '關上沒有守關兵'); g.x = P.x + 3; g.y = P.y; g._path = null; g._skT = 0; g._skOK = 0;
    sackSeen(); T.ok(g._skGo, '守關兵看見押著人沒走過來');
    for (let i = 0; i < 10 && !(HEAD && HEAD.e === g); i++) passTime(2, { safe: 1 });
    T.ok(HEAD && HEAD.e === g, '守關兵沒盤查');
    const acts = HEAD ? HEAD.rows()[0].map(x => x.act) : []; T.ok(['jy_show', 'jy_talk', 'jy_bribe', 'jy_free', 'jy_fight'].every(a => acts.includes(a)), '盤查的選項不對 ' + acts);
    window.__g = g.id; return T.out();
  });
  await shot('n06_lead_checked');
  await ev(() => {
    window.JY_FORCE = { talk: 1 }; T.press('jy_talk'); T.ok(!HEAD && S.jy.esc && S.jy.esc.st === 'lead', '說是長工過了還被扣');
    window.JY_FORCE = {};
    // 守關兵是白虎軍：送白虎軍的單不查
    const g = S.ents.find(e => e.id === window.__g); g._skOK = 0; g._skT = 0; S.jy.esc.buyer = 'bing'; sackSeen(); T.ok(!g._skGo, '送白虎軍的單守關兵還查'); S.jy.esc.buyer = 'huangu';
    T.rest(); return T.out();
  });
  // 交接：換骨暗診的門口
  await ev(() => {
    T.at(21); T.stand(29, 58); T.steps(3); T.ok(jyNearHand(), '到了暗診門口不算到');
    return T.out();
  });
  await slow(() => { jyLeadMenu(); HEAD.opts[0].fn(); }, 'n07_handover');
  await ev(() => {
    const ids = S.jy.book.slice(-1)[0];
    T.ok(!S.jy.esc && S.jy.ordersDone === 1 && ids.st === 'paid' && ids.mine === jyEscPay('huangu', 3) && ids.mine === 15, '交接帳不對 ' + JSON.stringify(ids));
    const held = S.renlu.ppl.filter(r => r.at === 'held' && r.by === 'huangu'); T.ok(held.length >= 3 && held.every(r => r.hood && r.age >= 18), '交接後的人沒記在換骨樓');
    T.ok(!S.ents.some(e => e.jyEsc), '交接後地圖上還牽著人');
    T.ok(S.renlu.sold >= 3 && S.jy.supply.huangu === 3, '經手人數沒記');
    return T.out();
  });

  // 5. 放人：押送中隨時能放；他們跟著你回難民棚（破曉賞銀）；九幽殿記仇（還在殿裡：先記著）
  await ev(() => {
    T.at(10, day() + 1); T.stand(33, 69); passTime(2); T.pend([['qinglou', 2]]); jyTake(0); jyOut();
    T.ok(jyLead(), '第二單沒牽上'); interactObj(33, 68); T.steps(3); T.stand(30, 57); T.steps(4);
    const g0 = S.jy.grudge, t0 = S.jy.turned; jyLeadMenu(); HEAD.opts.find(x => x.label === '放人').fn();
    T.ok(!S.jy.esc && S.jy.turned === t0 + 1 && S.jy.grudge === g0 + 20 && !(S.evil.host.jy > 0), '放人沒記反水、仇記錯地方');
    const fr = S.renlu.ppl.filter(r => r.at === 'free'); T.ok(fr.length === 2 && fr.every(r => !r.hood), '放了的人沒扯下頭套');
    fr.map(r => rlOf('rl_p' + r.id)).forEach((e, i) => { if (e) { e.x = P.x - 1 - i; e.y = P.y; e._path = null; } });
    window.__fr = fr.map(r => r.id); return T.out();
  });
  await shot('n08_release');
  await ev(() => {
    const g0 = P.gold; T.stand(12, 26); T.steps(60);
    T.ok(window.__fr.every(id => { const r = T.rec(id); return !r || ['camp', 'home'].includes(r.at); }), '放了的人沒回難民棚 ' + JSON.stringify(window.__fr.map(T.rec)));
    T.ok(P.gold > g0, '救回人沒賞銀');
    return T.out();
  });

  // 6. 過期：接了單不交，第三天人就散了；押著人被押走（換圖）也算過期
  await ev(() => {
    T.at(10, day() + 1); T.stand(33, 69); passTime(2); T.pend([['bing', 4]]); jyTake(0); const o = S.jy.esc;
    T.at(7, day() + JY.DUE + 1); T.run(4); T.ok(!S.jy.esc && jyPageOf(o.id).st === 'cut' && o.ids.every(id => { const r = T.rec(id); return !r || ['camp', 'home'].includes(r.at); }), '過期的單人沒散');
    return T.out();
  });

  // 7. 自帶單：押手以上，背上麻布袋裡的成年人記進帳本（契價 × 0.6）
  await ev(() => {
    T.at(10, day() + 1); T.stand(36, 69); passTime(2);
    const v = (S.ents.find(e => e.k === 'npc' && !e.dead && !e.follow && !DEF[e.def].rl && !DEF[e.def].guard && sackAdult(e.def)) || {}).def;
    const bg = sackNew(v, { how: 'knock' }); T.ok(bg && sackBack(), '裝不了袋'); const g0 = P.gold, s0 = S.renlu.sold;
    T.ok(jySelfIn('jipin') && P.gold === g0 + Math.round(44 * 0.6) && !sackBack() && S.renlu.sold === s0 + 1 && Math.abs(S.jy.ordersDone - 1.2) < 1e-9, '自帶單帳不對 ' + [P.gold - g0, S.jy.ordersDone]);
    T.rest(); return T.out();
  });

  // 8. 掌帳：帳上湊人中的單，議價（抬價）、抽一成；一天三單
  await ev(() => {
    S.jy.ordersDone = 10; T.k('xiong'); S.renlu.tier = 2; T.ok(!jyUpLack(3).length, '升掌帳的條件不對 ' + jyUpLack(3)); jyUp(); T.ok(jyTier() === 3 && S.jy.ledgerHeld, '升不了掌帳');
    window.RL_FORCE = { order: 1, buyer: 'bing', n: 3, k: 1 }; S.renlu.o = null; S.renlu.dd = day() - 1; T.at(8); rlStep(); window.RL_FORCE = {};
    T.ok(jyKeepable(), '帳上沒有可掌的單'); T.stand(36, 69); const ban = T.ent('yh_ban'); T.stand(ban.x, ban.y - 1); if (mdist(P, ban) !== 1) T.stand(ban.x - 1, ban.y);
    T.head(ban); T.press('jy_book'); window.JY_FORCE = { haggle: 1, expose: 0 }; const g0 = P.gold;
    PANEL.on.keep.call(PANEL);
    T.ok(S.renlu.o.kept && P.gold === g0 + Math.round(0.1 * 3 * 33) && S.jy.keep.n === 1, '掌帳抽成不對 ' + (P.gold - g0));
    T.ok(PANEL && /抬價/.test(PANEL.msg), '帳本上沒寫議價結果');
    return T.out();
  });
  await shot('n09_ledger_haggle', 1);
  await ev(() => { closePanel(); window.JY_FORCE = {}; T.rest(); return T.out(); });

  // 9. 暴露：交接後擲中，一個時辰後記上販人罪；這期間被抓 = 渡陰關好感 −40
  await ev(() => {
    window.JY_FORCE = { expose: 1 }; const s = lawSt(); T.ok(jyExpose(0.05, 'huangu') && s.pend && s.pend.c.some(c => c.id === 'traffick') && S.jy.hot === S.t, '暴露沒記');
    window.JY_FORCE = {}; s.pend = null; S.jy.hot = -1; return T.out();
  });

  // 10. 分櫃：一天一單，雇人押隔天結帳；自己押照押手的流程
  await ev(() => {
    evS().merit = 36; evS().day = day() - 31; for (let i = 0; i < 2; i++) { addItem('bone_relic', 1); addItem('blood_moss', 3); jyMatGive(); } T.k('xiong');
    T.ok(evPromote() && evS().rank === 2, '升不了獄將 ' + JSON.stringify(evNext()));
    S.jy.periodsOk = 6; T.ok(!jyUpLack(4).length && jyUp() && jyTier() === 4, '升不了分櫃 ' + jyUpLack(4));
    T.stand(36, 69); S.jy.pool = 24; S.jy.poolWd = wday(); const g0 = P.gold;
    T.ok(jyOwn('bing', 'hire') && S.jy.hire.length === 1 && !jyOwn('huangu', 'hire'), '分櫃一天開了兩單或開不了');
    const h = S.jy.hire[0], n = h.ids.length; T.ok(h.ids.every(id => jyAdult(T.rec(id))), '分櫃的名單有未成年');
    T.at(7, day() + 1); window.JY_FORCE = { expose: 0 }; T.run(4);
    const want = Math.round(n * 30 * 0.85) - jyEscPay('bing', n) - 24;
    T.ok(!S.jy.hire.length && P.gold === g0 + want && h.ids.every(id => T.rec(id).at === 'held' && T.rec(id).by === 'bing'), '雇人押的單沒隔天結帳 ' + [P.gold - g0, want]);
    window.JY_FORCE = {}; return T.out();
  });

  // 11. 九尾樓：白天閂著、入夜開門；進去；押人交給掌櫃；名冊、贖身；留宿；打聽
  await ev(() => {
    const E = evS(), id = E.in; E.in = null; T.at(14, day() + 1); T.stand(34, 59); passTime(2);
    interactObj(34, 60); T.ok(!inQL(P.x, P.y), '白天九尾樓的門開著'); E.in = id;
    T.at(21); passTime(2); T.ok(OVAR[K(34, 60)] === 1, '入夜九尾樓的門沒開');
    T.stand(34, 58); return T.out();
  });
  await shot('n10_jiuwei_outside');
  await ev(() => {
    T.stand(34, 59); interactObj(34, 60); T.ok(inQL(P.x, P.y), '入夜進不了九尾樓');
    const q = T.ent('yh_ql'); T.ok(q && inQL(q.x, q.y), '掌櫃不在');
    T.stand(q.x, q.y + 1); const acts = T.head(q); T.ok(['jy_redeem', 'jy_stay', 'rl_ask'].every(a => acts.includes(a)), '掌櫃頭上的按鈕不對 ' + acts);
    return T.out();
  });
  await shot('n11_jiuwei_inside');
  await ev(() => {
    headClose(); interactObj(42, 69); T.ok(P.x === 34 && P.y === 59, '九尾樓的石階沒帶回後巷');
    // 押人進九尾樓交給掌櫃（自己押的單）
    T.stand(36, 69); S.jy.ownDay = -1; T.ok(jyOwn('qinglou', 'self') && S.jy.esc.own === 'self', '分櫃自己押開不了'); jyOut();
    interactObj(33, 68); T.steps(2); T.stand(34, 59); interactObj(34, 60); T.steps(3);
    T.ok(T.lead().every(e => inQL(e.x, e.y)), '牽著的人沒跟進九尾樓 ' + T.lead().map(e => [e.x, e.y]));
    const q = T.ent('yh_ql'); T.stand(q.x, q.y + 1); T.ok(T.head(q).includes('jy_hand'), '掌櫃頭上沒有交接');
    const n = S.jy.esc.ids.length, g0 = P.gold; window.JY_FORCE = { expose: 0 }; T.press('jy_hand');
    T.ok(!S.jy.esc && P.gold === g0 + Math.round(n * 40 * 0.85) - 24, '九尾樓交接帳不對 ' + (P.gold - g0));
    T.ok(jyRoster().filter(r => r.hd === day()).length === n, '名冊上沒有交到九尾樓的人');
    window.JY_FORCE = {}; T.head(q); T.press('jy_redeem'); T.ok(PANEL && /名冊/.test(PANEL.render().title), '贖身的名冊沒開');
    return T.out();
  });
  await shot('n12_redeem', 1);
  await ev(() => {
    const r = jyRoster()[0], g0 = P.gold; PANEL.on.rd.call(PANEL, String(r.id));
    T.ok(g0 - P.gold >= 80 - RL.REWARD.silver - RL.REWARD.kin[1] && ['camp', 'home'].includes(r.at) && !jyRoster().includes(r), '贖身不對 ' + [g0 - P.gold, r.at]);
    r.hd = 0; const r2 = jyRoster()[0]; if (r2) { r2.hd = day() - 31; T.ok(jyRedeemCost(r2) === 120, '三十天後贖身價不是 120'); }
    closePanel();
    // 留宿：30 兩、睡到五更、醒來 12 小時不容易累（不選人）
    const q = T.ent('yh_ql'); T.head(q); const g1 = P.gold; T.press('jy_stay');
    T.ok(hour() === 5 && P.gold === g1 - lodgeCost(30) && S.jy.qlBuff === S.t + 720 && P.fat === 0, '留宿不對 ' + [hour(), g1 - P.gold]);
    const f0 = P.fat; tickBody({}); const d1 = P.fat - f0; S.jy.qlBuff = 0; const f1 = P.fat; tickBody({}); const d2 = P.fat - f1;
    T.ok(d1 > 0 && Math.abs(d1 / d2 - 0.8) < 0.01, '舒坦沒讓疲累 ×0.8 ' + [d1, d2]);
    T.ok(!/挑|陪|姑娘/.test(lastLog() + JSON.stringify(helpPages().find(x => x[0] === '九幽殿與人路'))), '留宿寫到了人');
    T.rest(); return T.out();
  });

  // 12. 另一面：破曉的兵在巷口攔押送；讓他看 = 販人罪、當場拿人、渡陰關好感 −40；人回難民棚
  await ev(() => {
    T.at(10, day() + 1); T.stand(33, 69); passTime(2); T.pend([['jipin', 3]]); jyTake(0);
    window.JY_FORCE = { cut: 1 }; jyOut(); window.JY_FORCE = {}; interactObj(33, 68); T.stand(30, 57);
    T.steps(15); const px = S.ents.find(e => e.def === 'jy_px'); T.ok(px, '破曉的兵沒來攔 ' + JSON.stringify([S.jy.cutAt, S.t, jyLead(), P.x, P.y]));
    for (let i = 0; i < 15 && !(HEAD && HEAD.e === px); i++) passTime(2, { safe: 1 });
    T.ok(HEAD && HEAD.e === px, '破曉的兵沒盤查 ' + JSON.stringify([px.x, px.y, px.st, px.ai, P.x, P.y, S.ents.includes(px), HEAD && HEAD.e && HEAD.e.def, T.lead().map(e => [e.x, e.y])]));
    return T.out();
  });
  await shot('n13_caught_check');
  await ev(() => {
    const ids = S.jy.esc.ids.slice(), L = [], l0 = log; log = (t, c) => { L.push(t); return l0(t, c); };
    T.press('jy_show'); log = l0;
    T.ok(lawSt().charges.includes('traffick') || (lawSt().case && lawSt().case.charges.includes('traffick')), '被抓沒記販人罪');
    T.ok(lawSt().case, '破曉的兵沒當場拿人');
    T.ok(ids.every(id => { const r = T.rec(id); return !r || ['camp', 'home'].includes(r.at); }), '被抓後人沒回難民棚');
    T.ok(!S.jy.esc && !S.ents.some(e => e.jyEsc), '被抓後還牽著人');
    T.ok(L.some(t => /販人的事傳開/.test(t)), '被抓沒有傳開的後果');
    return T.out();
  });
  await shot('n14_caught');

  // 13. 回頭：說清楚、脫離、斷四條線 → 退線；揭發自己的單（撕帳頁）；端窩放回自己交出去的人
  await ev(() => {
    const s = lawSt(); s.case = null; S.arrest = null; T.rest(); if (mapId() !== 'guandao') gotoMap('guandao', 30, 45); T.at(10, day() + 1); passTime(2);
    T.ok(jyTear() && countItem('ledger_page') === 1, '帳本撕不下一頁');
    T.ok(jyBackLack().length >= 3, '退線的條件太鬆 ' + jyBackLack());
    const han = S.ents.find(e => e.def === 'np_han' && !e.dead); T.ok(han, '募兵處沒有韓校尉');
    T.stand(han.x, han.y + 1); if (mdist(P, han) !== 1) T.stand(han.x + 1, han.y); T.ok(T.head(han).includes('jy_conf'), '韓校尉頭上沒有說清楚'); T.press('jy_conf');
    T.ok(S.jy.confessed && !S.jy.ledgerHeld && S.jy.grudge >= 40, '說清楚沒算 ' + S.jy.grudge);
    const g = S.jy.grudge; evLeave(false); T.ok(!jyIn() && S.evil.host.jy === 50 + g && S.jy.grudge === 0, '脫離時九幽殿的仇沒算進追殺 ' + S.evil.host.jy);
    for (const b of Object.keys(JY.BUY)) jyCut(b);
    T.ok(!jyBackLack().length && jyBack() && jyTier() === 0, '退不了線 ' + jyBackLack());
    // 端窩：自己交出去、還在窗口裡的人也放回來
    const held = S.renlu.ppl.filter(r => r.at === 'held').map(r => r.id); T.ok(held.length, '沒有被押著的人可測');
    S.renlu.raid = { d: day(), st: 2 }; rlRaidEnd(false); T.ok(held.every(id => { const r = T.rec(id); return !r || ['camp', 'home'].includes(r.at); }), '端窩沒放回自己交出去的人');
    S.evil.host.jy = 0; return T.out();
  });

  // 14. 舊存檔：沒有 S.jy、沒有 tier 的檔讀得進來，九尾樓長回來
  await ev(() => {
    const o = JSON.parse(JSON.stringify(S)); delete o.jy; if (o.renlu) delete o.renlu.tier;
    T.ok(loadState(o), '舊存檔讀不進來'); T.ok(S.jy && S.jy.book && jyTier() === 0, '舊存檔沒補 S.jy');
    if (mapId() !== 'guandao') gotoMap('guandao', 30, 45);
    T.ok(OB[K(34, 60)] === O.QLDOOR && OB[K(42, 69)] === O.JYSTEP, '舊存檔沒有九尾樓');
    T.ok(S.v === 3, 'S.v 改了');
    return T.out();
  });
  // 15. 說明頁、CHILD_HURT
  await ev(() => {
    T.ok(HELP_CAT['九幽殿與人路'] === 4, '說明頁不在暗的一面');
    helpPanel(); const tab = [...panelEl.querySelectorAll('.tab')].find(t => t.textContent === '九幽殿與人路'); T.ok(tab, '說明沒有九幽殿與人路頁'); if (tab) tab.click();
    T.ok(!window.CHILD_HURT.length, 'CHILD_HURT 不是空的：' + window.CHILD_HURT.join('；'));
    return T.out();
  });
  await shot('n15_help', 1);
  const fin = fail.concat(errs);
  console.log(fin.length ? 'FAIL ' + JSON.stringify(fin, null, 1) : 'jy ok');
  await b.close(); process.exit(fin.length ? 1 : 0);
})();
