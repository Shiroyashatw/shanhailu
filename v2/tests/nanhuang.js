// V2-FA 南荒：灰窯原枯骨獸徑南端的出口、營地與裂口邊的擺設、撿骨師（作息、姿勢、買賣、借宿、問裂口）、賭貨拆開、軍牌與木牌、
// 遺屬軍牌八折、別的記號不收、救人記一筆（借宿免費、回程卷軸八折）、遺骸翻一次、土堆、紅霧牆與紅霧潮的侵蝕、蓋布、紅霧妖的窩、存讀檔、說明頁
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); save = () => {}; const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const pickL = (s) => { const i = HEAD && HEAD.kind === 'obj' ? HEAD.opts.findIndex(o => o.label.includes(s)) : -1; if (i < 0) return false; headDo('c', i); return true; };
    const calm = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const at = (h, d) => { S.t = (d === undefined ? day() : d) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); outBack(S.t); };
    const rest = () => { P.fat = 0; P.sat = 100; P.thirst = 0; P.hp = maxHp(); P.cold = 0; };
    const cnt = (o) => { let n = 0; for (let k = 0; k < OB.length; k++) if (OB[k] === o) n++; return n; };
    rest(); P.gold = 1000; S.t = 1440 * 2 + 10 * 60;

    // 1. 出口：灰窯原枯骨獸徑南端 → 南荒北口；路牌；回去
    const ex = MAPS.wild.exits.find(e => e.to === 'nanhuang');
    ok(ex && ex.x === 20 && ex.y === 79, '灰窯原沒有往南荒的出口');
    ok(OB[K(22, 76)] === O.SIGN && SIGNS[K(22, 76)].includes('南荒'), '灰窯原沒有往南荒的路牌');
    exitGo(ex); calm();
    ok(mapId() === 'nanhuang' && mdist(P, { x: NH_ENTRY[0], y: NH_ENTRY[1] }) <= 2, '沒到南荒北口 ' + [mapId(), P.x, P.y]);
    ok(MAPS.nanhuang.wx === 'kugu' && areaAt(...NH_ENTRY)[0] === '北口', '南荒的天氣或北口區域不對');

    // 2. 擺設：營地、裂口、遺跡、霧牆
    const C = NH_CAMP;
    ok(OB[K(...C.shed)] === O.NH_SHED && OB[K(...C.plaque)] === O.NH_PLAQUE && OB[K(...C.fire)] === O.NH_FIRE && OB[K(...C.mound)] === O.NH_MOUND && OB[K(...C.weap)] === O.NH_WEAP && OB[K(...C.gear)] === O.NH_GEAR, '營地少東西');
    ok(cnt(O.NH_BROW) === 21, '三排骨頭不是 21 格 ' + cnt(O.NH_BROW));
    ok(OB[K(...NH_GATE_AT)] === O.NH_GATE && OB[K(NH_OUT[0] + 2, NH_OUT[1])] === O.NH_STELE && passable(...NH_OUT), '裂口的棧道頭或石碑不對');
    ok(cnt(O.NH_PIT) > 80 && cnt(O.NH_MIST) > 150 && cnt(O.NH_PILLAR) === 3, '裂口、霧牆或殘柱不對');
    ok(cnt(O.NH_REMAINS) >= 4 && cnt(O.NH_WAGON) >= 3, '遺跡少遺骸或輜重車');
    ok(!passable(2, 40) && !passable(...[38, nhRimN(38) + 1]), '霧牆或裂口走得過去');
    out.at = { gate: NH_GATE_AT, out: NH_OUT, rim: NH_RIM };

    // 3. 撿骨師：清晨揹籃子、中午跪著排骨頭、傍晚坐火邊、夜裡睡棚子
    let e = nhPicker(); ok(e && DEF.np_bone.shop === NH_SHOP, '沒有撿骨師');
    at(6); e = nhPicker(); ok(nhPose(e) === 'basket' && mdist(e, { x: NH_RIM[0], y: NH_RIM[1] }) <= 3, '清晨沒揹籃子去裂口邊 ' + [e.x, e.y, nhPose(e)]);
    at(12); e = nhPicker(); out.noon = [e.x, e.y];
    ok(nhPose(e) === 'kneel' && C.kneel.some(([x, y]) => x === e.x && y === e.y), '中午沒跪在骨頭邊 ' + [e.x, e.y]);
    at(17); e = nhPicker(); ok(nhPose(e) === 'sit' && e.x === C.seat[0] && e.y === C.seat[1], '傍晚沒坐在火邊 ' + [e.x, e.y]);
    at(23); e = nhPicker(); ok(e.st === 's', '夜裡沒睡');
    at(10); e = nhPicker(); calm();

    // 4. 頭上按鈕：借宿、問裂口
    const to = talkOpts(e).map(o => o.label);
    ok(to.includes('借宿') && to.includes('問裂口') && to.some(l => l.includes('交易') || l.includes('買賣')), '撿骨師頭上的按鈕不對 ' + to);
    ok(nhAdvice().includes('回去'), '兵器熟練低時沒叫你回去');

    // 5. 買賣：三件賭貨、價 = 底價 ×0.9 + 12；買了拆開
    S.shops[NH_SHOP] = nhDaily(); const sh = S.shops[NH_SHOP];
    ok(sh.filter(x => x.id.startsWith('nh_wrap')).length === 3 && sh.some(x => x.id === 'bone_dust' && x.n === 3) && sh.some(x => x.id === 'scroll_back'), '撿骨師的貨不對');
    ok(sh.filter(x => x.gid).every(x => x.p === Math.round(ITEMS[x.gid].v * .9 + 12) && ['blue', 'rare', 'legend'].includes(x.gq)), '賭貨的價或品級不對');
    const w = sh.find(x => x.id === 'nh_wrap0'), g0 = P.gold;
    ok(buyPrice(e, 'nh_wrap0') === w.p, '賭貨標價不對');
    ok(buy(e, sh.indexOf(w), 1) === '' && g0 - P.gold === w.p && P.inv.some(i => i.id === w.gid && (i.q || 'white') === w.gq) && !P.inv.some(i => i.id.startsWith('nh_wrap')) && !sh.includes(w), '買賭貨沒拆開 ' + JSON.stringify(w));
    const qs = {}; for (let i = 0; i < 2000; i++) { const g = lootEq(NH_GAMBLE.w); qs[g.q] = (qs[g.q] || 0) + 1; }
    out.gamble = qs; ok(qs.blue > 1100 && qs.rare > 550 && !qs.white, '賭貨品級分布不像 64.5／35／0.5');
    // 軍牌：收、木牌加一；遺屬軍牌八折；別的記號不收也不報官
    const plaque0 = nhPlaqueNo(); addItem('dogtag', 2);
    const di = P.inv.findIndex(i => i.id === 'dogtag' && !i.st), pPlain = sellPrice(e, P.inv[di]);
    ok(pPlain > 0 && sell(e, di, 2) === '' && nhPlaqueNo() === plaque0 + 2 && nhSt().tags === 2, '賣軍牌木牌沒加 ' + [plaque0, nhPlaqueNo()]);
    P.inv.push({ id: 'dogtag', n: 1, st: 'family' }); const fi = P.inv.length - 1, pF = sellPrice(e, P.inv[fi]);
    out.price = [pPlain, pF];
    ok(Math.abs(pF - Math.floor(pPlain * 0.8)) <= 1, '遺屬軍牌不是八折 ' + out.price);
    const deeds = []; const ld0 = lawDeed; lawDeed = (k, g) => { deeds.push(k); return ld0(k, g); };
    ok(sell(e, fi, 1) === '' && deeds.includes('fence_family') && nhPlaqueNo() === plaque0 + 3, '賣遺屬軍牌沒記銷贓或木牌沒加');
    lawDeed = ld0;
    P.inv.push({ id: 'dogtag', n: 1, st: 'tomb' }); const ti = P.inv.length - 1, crimes = []; const cr0 = crime; crime = (...a) => crimes.push(a[0]);
    let gg = P.gold; for (let i = 0; i < 20; i++) sell(e, ti, 1);
    crime = cr0; ok(sellPrice(e, P.inv[ti]) === 0 && P.gold === gg && P.inv[ti].st === 'tomb' && !crimes.length, '有別的記號的也收了或報官了');
    P.inv.splice(ti, 1);
    // 回程卷軸：救過四個人打八折
    const sb0 = buyPrice(e, 'scroll_back'); nhSt().fav = 4; const sb4 = buyPrice(e, 'scroll_back'); nhSt().fav = 0;
    ok(Math.abs(sb4 - sb0 * 0.8) <= 1, '救過四個回程卷軸沒打八折 ' + [sb0, sb4]);

    // 6. 借宿：6 兩、睡到天亮、疲累寒意清零；救過兩個不收錢
    at(20); e = nhPicker(); P.fat = 60; P.cold = 30; gg = P.gold; const c6 = lodgeCost(6);
    ok(fzLodge(e) !== false && gg - P.gold === c6 && P.fat === 0 && P.cold === 0 && hour() < 12, '借宿不對 ' + [gg - P.gold, c6, P.fat, hour()]);
    closePanel(); nhSt().fav = 2; at(20); e = nhPicker(); gg = P.gold; fzLodge(e);
    ok(P.gold === gg, '救過兩個借宿還收錢');
    closePanel(); nhSt().fav = 0; at(10); calm();

    // 7. 木牌（見聞）、土堆（兩塊軍牌，一次）、遺骸（軍牌，翻一次）、石碑
    S.codex = (S.codex || []).filter(c => c !== 'c_bonepicker'); ODEF[O.NH_PLAQUE].use(); closePanel();
    ok(S.codex.includes('c_bonepicker'), '看木牌沒記見聞');
    let t0 = countItem('dogtag'); const mk = K(...C.mound); P.x = C.mound[0] - 1; P.y = C.mound[1]; headClose(); ODEF[O.NH_MOUND].use(...C.mound, mk);
    ok(pickL('挖開') && countItem('dogtag') === t0 + 2 && nhSt().cache === 1 && OVAR[mk] === 1, '挖土堆沒拿到兩塊軍牌');
    t0 = countItem('dogtag'); headClose(); ODEF[O.NH_MOUND].use(...C.mound, mk); closePanel(); ok(countItem('dogtag') === t0, '土堆挖了兩次');
    let rk = -1; for (let k = 0; k < OB.length; k++) if (OB[k] === O.NH_REMAINS) { rk = k; break; }
    P.x = rk % MW; P.y = ((rk / MW) | 0) - 1; if (!passable(P.x, P.y)) P.y += 2; calm(); t0 = countItem('dogtag'); const tm = S.t;
    ODEF[O.NH_REMAINS].use(rk % MW, (rk / MW) | 0, rk);
    ok(countItem('dogtag') === t0 + 1 && nhSt().ruin[rk] === 1 && OVAR[rk] === 1 && S.t - tm >= 30, '翻遺骸沒給軍牌或沒記 ' + [countItem('dogtag') - t0, S.t - tm]);
    t0 = countItem('dogtag'); ODEF[O.NH_REMAINS].use(rk % MW, (rk / MW) | 0, rk); closePanel(); ok(countItem('dogtag') === t0, '遺骸翻了兩次');
    const inf0 = UI.info; let inf = ''; UI.info = (t, x) => { inf = t + x; }; ODEF[O.NH_STELE].use(); UI.info = inf0; ok(inf.includes('酉神裂口') && inf.includes('三百一十二'), '石碑沒字');

    // 8. 紅霧牆：三格內每兩小時侵蝕 +1；紅霧潮來襲時整片南荒都有；遠離沒事
    SHL_TIME._force({ wx: 'clear', ev: null });   /* 這一局那天偶爾本來就是紅霧潮：整片南荒都在侵蝕、布也不掀，先強制沒有天候事件 */
    const y0 = 40, cor0 = P.corrupt || 0; P.x = Math.ceil(nhWallX(y0)) + 1; P.y = y0; nhSt().cor = 0;
    for (let i = 0; i < 120; i++) nanhuangTick({});
    ok((P.corrupt || 0) === cor0 + 1, '霧牆邊待四小時沒侵蝕 +1 ' + [cor0, P.corrupt]);
    P.x = 70; P.y = 40; nhSt().cor = 0; for (let i = 0; i < 300; i++) nanhuangTick({}); ok((P.corrupt || 0) === cor0 + 1, '遠離霧牆還在侵蝕');
    const mp0 = mistPhase; window.mistPhase = () => 'strike';
    for (let i = 0; i < 120; i++) nanhuangTick({}); ok((P.corrupt || 0) === cor0 + 2, '紅霧潮來襲時南荒沒侵蝕');
    // 紅霧潮：骨頭蓋布、紅霧妖的窩多兩隻
    nhShroud(); const bk = K(C.rowX[0], C.rows[0]);
    ok(OVAR[bk] >= 3 && NH_LAIRS[2].max === 4, '紅霧潮來襲時沒蓋布或紅霧妖沒變多');
    window.mistPhase = mp0; nhShroud(); ok(OVAR[bk] === 0 && NH_LAIRS[2].max === 2, '紅霧潮過了沒掀布'); SHL_TIME._force({ wx: 'clear' });
    P.corrupt = cor0;
    // 夜裡裂口北緣的紅霧妖
    P.x = 80; P.y = 10; at(23); const wr = S.ents.filter(m => m.k === 'mon' && !m.dead && m.mon === 'wraith');
    out.wraith = wr.length; ok(wr.length >= 1 && wr.every(m => mdist(m, { x: 24, y: 53 }) <= 8), '夜裡裂口邊沒有紅霧妖');
    at(10); P.x = 70; P.y = 40;

    // 9. 救人記一筆：別的地城帶出撿骨人也算
    const f0 = nhSt().fav; nhRescued(); ok(nhSt().fav === f0 + 1, '救出撿骨人沒記一筆');

    // 10. 存讀檔：S.nh 留著；舊存檔沒有 S.nh → 補預設，撿骨師的貨架補上
    const sv = serialize(); newGame(); ok(loadState(sv) && mapId() === 'nanhuang' && nhSt().tags === 3 && nhSt().cache === 1 && nhSt().ruin[rk] === 1 && OVAR[rk] === 1, '讀檔後南荒狀態不見');
    ok(nhPlaqueNo() === 4110, '讀檔後木牌號碼不對 ' + nhPlaqueNo());
    const old = JSON.parse(sv); delete old.nh; if (old.shops) delete old.shops[NH_SHOP];
    newGame(); ok(loadState(JSON.stringify(old)) && S.v === 3, '舊存檔讀不進來');
    nanhuangTick({}); ok(nhSt().tags === 0 && nhSt().fav === 0 && S.shops[NH_SHOP] && S.shops[NH_SHOP].length >= 4, '舊存檔沒補南荒預設');
    exitGo(MAPS.nanhuang.exits[0]); ok(mapId() === 'wild' && mdist(P, { x: 20, y: 78 }) <= 3, '北口回不到灰窯原 ' + [mapId(), P.x, P.y]);

    // 11. 說明頁
    const hp = helpPages(), i = hp.findIndex(x => x[0] === '南荒');
    ok(i > 0 && hp[i - 1][0] === '祭窟' && hp[i][1].includes('紅霧牆') && hp[i][1].includes('撿骨師'), '說明沒有南荒頁');
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'nanhuang ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
