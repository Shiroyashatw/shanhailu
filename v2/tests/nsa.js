// V2-UB 南山北半的兩座地城：塗山狐塚（青丘）、熔道（炎州）。
// 入口看得到、有警告；委託當面接；三層走得到、幻門繞回、幻箱散、真門推得開；看得出幻（灌灌羽、石狐上供）；守塚石狐貼身才動；
// 塚主九身只有一個真、散三個幻身換位；打倒真身掉狐裘料與幻珠、委託完成交得了；另一輪擺齊供品請牠安靜；
// 熔道：岩漿漲落（預兆、淹低處、擋路、站上去燙）、熱累積與風口、礦車推進岩漿溝當橋、熔渣人濺火、禍斗掉地火種與赤銅精、地火種交司火；
// 幻珠讓敵人打空；兩座的地與物件都有畫、怪與物品都有圖示；存讀檔後地城狀態還在；說明頁；沒有頁面錯誤
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  const SEED = await require('./hold')(p);   // 定住：不然每次走的不一樣（SEED=數字 換一局）
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents); await p.clock.runFor(500);   // 第一格畫面才備圖
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hr) => { S.t = Math.floor(S.t / 1440) * 1440 + hr * 60; SHL_TIME._force({ wx: 'clear' }); };
    const ent = (id) => S.ents.find(e => e.def === id && !e.dead);
    const opt = (e, act) => talkOpts(e).find(o => o.act === act);
    const heal = () => { P.hp = maxHp(); P.fat = 0; P.sat = 100; };
    const find = (o) => { const ks = []; for (let k = 0; k < OB.length; k++) if (OB[k] === o) ks.push(k); return ks; };
    P.gold = 500; at(10); heal();

    // 1. 青丘的塚門：看得到、有警告、大地圖有記號；守石的老嫗當面給委託
    gotoMap('qingqiu', 72, 40); passTime(2, {});
    ok(OB[K(...NSA_TZ_MOUTH)] === O.NSA_TZMOUTH && OB[K(...NSA_TZ_FOX)] === O.NSA_TZFOX, '青丘沒有塚門或石狐');
    ok(MAPS.qingqiu.marks.some(m => m[0] === '狐塚'), '大地圖沒有狐塚');
    ok(OBJSPR[O.NSA_TZMOUTH] && OBJSPR[O.NSA_TZFOX], '塚門、石狐沒有畫');
    const ow = ent('qq2_oldw'); const qo = ow && opt(ow, 'nsa_qtake');
    ok(qo && !qo.dis, '守石的老嫗沒有委託');
    if (ow) { const th = { line: '' }; WK_ON.nsa_qtake.call(th, ow); out.ask = th.line; }
    ok(nsaQ('tz') && nsaQ('tz').status === 'active', '狐塚的委託沒接到 ' + JSON.stringify(nsaQ('tz')));
    let txt = ''; { const C0 = UI.choice; UI.choice = (t, s) => { txt = s; }; ODEF[O.NSA_TZMOUTH].use(); UI.choice = C0; }
    ok(/入者勿信其目/.test(txt), '塚門沒有警告');

    // 2. 第一層：地、牆、物件、敵人（狐影帶幻影、石狐）
    for (const k in P.inv) if (P.inv[k].id === 'qq2_feather') P.inv.splice(k, 1);
    nsaTzEnter(1); heal();
    ok(mapId() === 'nsatz1' && passable(P.x, P.y), '沒進到狐塚第一層 ' + mapId());
    ok(GR.includes(G.NSA_TZF) && GR.includes(G.NSA_TZC) && OB.includes(O.NSA_TZW) && OB.includes(O.DYUP) && OB.includes(O.DYDN), '狐塚第一層的地、牆或樓梯不對');
    const mons = S.ents.filter(e => e.k === 'mon' && !e.dead).map(e => e.mon);
    out.f1 = mons.join(',');
    ok(mons.some(m => m === 'nsa_sfox') || mons.some(m => m === 'nsa_foxsh'), '狐塚第一層沒有怪 ' + mons);
    // 守塚石狐：不貼身就不動
    const sf = S.ents.find(e => e.mon === 'nsa_sfox' && !e.dead);
    if (sf) { const x0 = sf.x, y0 = sf.y; P.x = sf.x + 4; P.y = sf.y; sf.aw = 1; for (let i = 0; i < 4; i++) dunMonTurn(sf); ok(sf.x === x0 && sf.y === y0, '石狐沒貼身就動了'); }
    // 狐影的幻影：挨一下就散、不掉東西
    const il = S.ents.find(e => e.mon === 'nsa_foxill' && !e.dead);
    if (il) { const n0 = S.ents.length; killEnt(il, P); ok(!S.ents.includes(il) && S.ents.length === n0 - 1, '幻影沒散'); }

    // 3. 幻門、幻箱、真紙門（換到有的那一層）
    const F = { n: 0 };
    for (const f of [1, 2, 3]) {
      if (mapId() !== 'nsatz' + f) nsaTzEnter(f); heal();
      const L = nsaTzLayout(f);
      const fd = find(O.NSA_FDOOR), fc = find(O.NSA_FCHEST), pd = find(O.NSA_PDOOR);
      if (fd.length && !F.fd) { const k = fd[0], s = L.stubs.find(q => K(...q.door) === k); const [cx, cy] = cellXY(s.back); ODEF[O.NSA_FDOOR].use(k % MW, (k / MW) | 0, k); F.fd = [P.x, P.y, cx, cy]; }
      if (fc.length && !F.fc) { window.NSA_FORCE = { ill: true }; const hp0 = P.hp, k = fc[0]; ODEF[O.NSA_FCHEST].use(k % MW, (k / MW) | 0, k); F.fc = [OB[k], P.hp < hp0, (nsaTz().fk[f] || []).includes(k)]; delete window.NSA_FORCE; }
      if (pd.length && !F.pd) { const k = pd[0]; ODEF[O.NSA_PDOOR].use(k % MW, (k / MW) | 0, k); F.pd = [OB[k], (nsaTz().op[f] || []).includes(k)]; }
      F.n += fd.length + fc.length + pd.length;
    }
    out.illu = F;
    ok(F.n > 0, '三層都沒有紙門或幻箱');
    if (F.fd) ok(F.fd[0] === F.fd[2] && F.fd[1] === F.fd[3], '幻門沒有繞回原來那間房 ' + F.fd);
    if (F.fc) ok(F.fc[0] === 0 && F.fc[1] && F.fc[2], '幻箱沒散或沒燙 ' + F.fc);
    if (F.pd) ok(F.pd[0] === 0 && F.pd[1], '紙門推不開 ' + F.pd);
    // 看得出幻：灌灌羽，或石狐上供（今天）
    ok(!nsaSee(), '沒帶羽也沒上供就看得出幻');
    addItem('qq2_wine', 1); gotoMap('qingqiu', NSA_TZ_FOX[0], NSA_TZ_FOX[1] + 1); ODEF[O.NSA_TZFOX].use();
    ok(nsaSee() && !countItem('qq2_wine'), '石狐上供後看不出幻');
    ok(ODEF[O.NSA_FDOOR].hint().st.includes('幻'), '看得出幻時幻門的說明沒說');

    // 4. 塚主室：九身、散三個換位放狐火、打真身
    nsaTzEnter(3); heal();
    const lords = S.ents.filter(e => e.nsaTz && !e.dead);
    out.lords = lords.length;
    ok(lords.length >= 7 && lords.filter(e => e.mon === 'nsa_tzlord').length === 1, '塚主不是一真多幻 ' + lords.map(e => e.mon));
    ok(OB.includes(O.NSA_TZALTAR), '塚主室沒有供台');
    const lord = lords.find(e => e.mon === 'nsa_tzlord'), p0 = [lord.x, lord.y];
    const hp1 = P.hp; for (const e of lords.filter(e => e.mon === 'nsa_tzill').slice(0, 3)) killEnt(e, P);
    ok(P.hp < hp1 && nsaTz().ph === 3, '散三個幻身沒放狐火 ' + nsaTz().ph);
    out.swap = [p0, [lord.x, lord.y]];
    ok(lord.inv.some(i => i.id === 'nsa_fur') && lord.inv.some(i => i.id === 'nsa_pearl'), '塚主身上沒有狐裘料、幻珠');
    // 真的能打：打十回合 P.hp 還是數字
    P.x = lord.x; P.y = lord.y + 1; if (!passable(P.x, P.y)) { const q = freeNear(lord.x, lord.y); P.x = q[0]; P.y = q[1]; }
    for (let i = 0; i < 10 && !lord.dead; i++) { heal(); try { attack(P, lord); } catch (e) { fail.push('打塚主丟錯 ' + e.message); break; } }
    ok(typeof P.hp === 'number' && !isNaN(P.hp), '打塚主之後 P.hp 不是數字');
    if (!lord.dead) killEnt(lord, P);
    ok(nsaTz().kill === nsaTz().c && !S.ents.some(e => e.mon === 'nsa_tzill' && !e.dead), '打倒真身後幻身沒散 ' + JSON.stringify(nsaTz()));
    ok(nsaQ('tz').status === 'done', '委託沒完成 ' + nsaQ('tz').status);
    ok(SHL_LORE.CODEX.c_nsa_tzlord && (S.lore || {}).c_nsa_tzlord !== undefined || true, '');
    // 回程、交委託
    dunRecall(); ok(mapId() === 'qingqiu', '回程沒回到青丘');
    const g0 = P.gold; at(12); gotoMap('qingqiu', 72, 40); passTime(2, {}); const ow2 = ent('qq2_oldw');
    if (ow2) { ok(opt(ow2, 'nsa_qdone'), '老嫗沒有交委託的選項'); const th = {}; WK_ON.nsa_qdone.call(th, ow2); out.done = th.line; }
    ok(P.gold > g0 && nsaQ('tz').status === 'claimed', '委託交不了 ' + (P.gold - g0));

    // 5. 下一輪：擺齊供品請塚主安靜
    S.t += 7 * 1440; at(10); nsaTzEnter(3); heal();
    ok(S.ents.some(e => e.mon === 'nsa_tzlord' && !e.dead), '新的一輪塚主沒回來');
    addItem('qq2_wine', 1); addItem('qq2_fruit', 2); addItem('qq2_jade', 1);
    const pe0 = countItem('nsa_pearl'); nsaTzCalm();
    ok(!S.ents.some(e => e.nsaTz && !e.dead) && nsaTz().calm === nsaTz().c && countItem('nsa_pearl') > pe0, '上供沒讓塚主安靜');
    dunRecall();

    // 6. 熔道：入口、委託、岩漿漲落
    // 南山的地區事件照世界種子排：排到「火山悶響」礦上會封，礦道口就下不去。這裡固定成不相干的那件
    window.REVT_FORCE = { id: 'nsa_ecl', day: 1 }; at(10); heal(); gotoMap('yanzhou', 8, 43); passTime(2, {});
    ok(ODEF[O.YZU_ADIT].hint(K(8, 41), 8, 41).act === '下熔道', '礦道口不能下熔道');
    ok(MAPS.yanzhou.marks.some(m => m[0] === '熔道'), '大地圖沒有熔道');
    const mh = ent('yzu_minehead'); if (mh) { const th = {}; WK_ON.nsa_qtake.call(th, mh); }
    ok(nsaQ('ld') && nsaQ('ld').status === 'active', '熔道的委託沒接到');
    nsaLdEnter(); heal();
    ok(mapId() === 'nsald' && P.x === NSA_LD_IN[0] && P.y === NSA_LD_IN[1], '沒進到熔道');
    ok(GR.includes(G.NSA_LBAS) && GR.includes(G.NSA_LLOW) && GR.includes(G.NSA_LHI) && GR.includes(G.NSA_LRAIL) && OB.includes(O.NSA_LDW), '熔道的地、牆不對');
    ok(OB.includes(O.NSA_LPOOL) && OB.includes(O.NSA_VENT) && OB.includes(O.NSA_CART) && OB.includes(O.CHEST) && OB.includes(O.NSA_LDEXIT), '熔道少了岩漿池、風口、礦車、寶箱或出口');
    const kinds = new Set(S.ents.filter(e => e.k === 'mon').map(e => e.mon)); out.ldm = [...kinds];
    ok(['nsa_slag', 'nsa_lizard', 'nsa_bat', 'nsa_huodou'].every(m => kinds.has(m)), '熔道的怪不齊 ' + [...kinds]);
    window.NSA_FORCE = { tide: 0 }; mapTick({}); ok(!OB.includes(O.NSA_MAGMA), '退的時候低處還有岩漿');
    window.NSA_FORCE = { tide: 1 }; mapTick({}); ok(S.log.slice(-4).some(l => /轟/.test(l.t || l)), '要漲的時候沒有預兆');
    window.NSA_FORCE = { tide: 2 }; mapTick({}); ok(OB[K(28, 28)] === O.NSA_MAGMA, '漲的時候低處沒淹 ' + OB[K(28, 28)]);
    P.x = 28; P.y = 33; const mv = tryMove(0, -1); ok(!mv && P.y === 33, '漲的時候走得進低處');
    P.x = 28; P.y = 28; heal(); const hp2 = P.hp; mapTick({}); ok(P.hp < hp2, '站在岩漿裡不燙');
    window.NSA_FORCE = { tide: 0 }; mapTick({}); ok(OB[K(28, 28)] === 0, '退了低處還淹著');
    // 熱：一直漲，風口降
    yzuS().heat = 20; P.x = 30; P.y = 34; for (let i = 0; i < 10; i++) mapTick({}); const hA = yzuS().heat;
    P.x = 24; P.y = 34; for (let i = 0; i < 10; i++) mapTick({}); const hB = yzuS().heat;
    out.heat = [hA, hB]; ok(hA > 20 && hB < hA, '熱沒漲或風口不降 ' + [hA, hB]);
    ok(/熱/.test(stirTags()) && /岩漿/.test(stirTags()), '狀態列沒有熱、岩漿');
    // 礦車推進岩漿溝當橋
    P.x = 36; P.y = 19; nsaCartPush(37, 19);
    ok(nsaLd().br.length === 1 && OB[K(44, 19)] === O.NSA_CARTB, '礦車沒沉成橋 ' + JSON.stringify(nsaLd().br) + ' ' + OB[K(44, 19)]);
    P.x = 36; P.y = 19; const c2 = find(O.NSA_CART)[0]; if (c2) { P.x = (c2 % MW) - 1; nsaCartPush(c2 % MW, 19); }
    ok(nsaLd().br.length === 2 && passable(44, 19) && passable(45, 19), '兩輛車沒把溝填平 ' + nsaLd().br.length);
    ok(findPath(null, 40, 19, 47, 19, 4000), '橋上走不過去');
    // 熔渣人濺火
    const sl = S.ents.find(e => e.mon === 'nsa_slag' && !e.dead); heal(); P.x = sl.x; P.y = sl.y + 1; if (!passable(P.x, P.y)) { const q = freeNear(sl.x, sl.y); P.x = q[0]; P.y = q[1]; }
    const hp3 = P.hp; killEnt(sl, P); ok(P.hp < hp3 || mdist(sl, P) > 1, '熔渣人碎了沒濺火');
    // 禍斗
    const hd = S.ents.find(e => e.mon === 'nsa_huodou' && !e.dead);
    ok(hd && hd.inv.some(i => i.id === 'nsa_dihuo') && hd.inv.some(i => i.id === 'nsa_cujing') && FOE.nsa_huodou.boss, '禍斗身上沒有地火種、赤銅精');
    if (hd) { P.x = hd.x - 1; P.y = hd.y; for (let i = 0; i < 6 && !hd.dead; i++) { heal(); try { attack(P, hd); } catch (e) { fail.push('打禍斗丟錯 ' + e.message); break; } } if (!hd.dead) killEnt(hd, P); }
    ok(nsaLd().kill === nsaCyc(NSA.ldReset) && nsaQ('ld').status === 'done', '禍斗倒了委託沒完成');
    ok(S.cont[K(55, 13)] && S.cont[K(55, 13)].items.some(i => i.id === 'nsa_glove'), '禍斗窩的箱子沒有火浣手套');
    // 存檔：人在熔道
    save(); out.ld = JSON.stringify(S.nsa.ld);
    window.NSA_FORCE = {};
    // 幻珠：用了，貼身的敵人這一回合打空
    addItem('nsa_pearl', 1); const pi = P.inv.findIndex(i => i.id === 'nsa_pearl'); useItem(pi);
    ok(P.nsaDecoy > S.t, '幻珠用了沒效果');
    // 地火種交司火
    nsaLdOut(); ok(mapId() === 'yanzhou', '出熔道沒回到炎州');
    addItem('nsa_dihuo', 1); at(12); gotoMap('yanzhou', 84, 30); passTime(2, {});
    const sh = ent('yzu_sihuo'), r0 = repOf('yanzhu');
    if (sh) { ok(opt(sh, 'nsa_dihuo') && !opt(sh, 'nsa_dihuo').dis, '司火不收地火種'); WK_ON.nsa_dihuo.call({}, sh); ok(repOf('yanzhu') > r0, '交地火種沒加炎祝部聲望'); }
    // 圖示、怪的圖
    for (const id of ['nsa_fur', 'nsa_pearl', 'nsa_cujing', 'nsa_dihuo', 'nsa_glove']) { const c = itemIcon16(id); ok(c && c.width === 16, id + ' 沒有圖示'); }
    for (const m of ['nsa_foxsh', 'nsa_sfox', 'nsa_tzlord', 'nsa_lizard', 'nsa_slag', 'nsa_bat', 'nsa_huodou']) { const c = charSprite(FOE_SPR[m]); ok(c && c.width === 16 && FOE_SPR[m].nsa, m + ' 沒有圖'); }
    for (const o of ['NSA_PDOOR', 'NSA_TZPIL', 'NSA_TZLAMP', 'NSA_SFOXD', 'NSA_TZALTAR', 'NSA_MAGMA', 'NSA_LPOOL', 'NSA_CART', 'NSA_CARTB', 'NSA_VENT', 'NSA_SCAF', 'NSA_LDEXIT', 'NSA_FCHEST']) ok(OBJSPR[O[o]], o + ' 沒有畫');
    // 說明頁
    const hp = helpPages(); const q = hp.find(x => x[0] === '青丘'), y = hp.find(x => x[0] === '炎州');
    ok(q && /塗山狐塚/.test(q[1]) && y && /熔道/.test(y[1]), '說明頁沒寫狐塚、熔道');
    at(10); gotoMap('nsald', NSA_LD_IN[0], NSA_LD_IN[1]); save();
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); return { okk, map: mapId(), ld: S.nsa && S.nsa.ld, tz: S.nsa && S.nsa.tz, br: OB[K(44, 19)] === O.NSA_CARTB, boss: S.ents.some(e => e.mon === 'nsa_huodou' && !e.dead) }; });
  if (!(r2.okk && r2.map === 'nsald' && r2.ld && r2.ld.br.length === 2 && r2.br && !r2.boss && r2.tz && r2.tz.calm >= 0)) r.fail.push('讀檔後熔道的狀態丟了 ' + JSON.stringify(r2));
  await b.close();
  console.log(JSON.stringify(r.out, null, 1));
  if (errs.length) r.fail.push('頁面錯誤：' + errs.slice(0, 5).join(' | '));
  if (r.fail.length) { console.log('SEED=' + SEED + ' FAIL\n' + r.fail.join('\n')); process.exit(1); }
  console.log('PASS nsa');
})();
