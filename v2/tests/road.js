// V2-CA 官道西段：灰窯原西邊的出口到官道再回來、茶攤的茶與小睡、天星騾車每天換貨、渡陰關六個人與店的時段、客房、鹽在渡陰賣得比灰窯貴、
// 在渡陰關偷東西被看見會被追、被抓、關進守關營房；灰窯的通緝在渡陰照算；乘黃車三段都坐得到、通緝不載；動線（門、候車處、出口互通，街上沒有一格寬的夾道）；存讀檔後還在這張圖
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  const SEED = await require('./hold')(p);   // 定住：不然每次走的不一樣（SEED=數字 換一局）
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hour, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + hour * 60; SHL_TIME._force({ wx: 'clear' }); };
    const who = (id) => S.ents.find(e => e.def === id && !e.dead);
    const rest = () => { P.fat = 0; P.sat = 100; P.thirst = 0; P.hp = maxHp(); };
    rest(); at(8, 2); P.gold = 500;

    // 1. 灰窯原西邊的出口：南門走得到；走上去問要不要往官道西段，一個時辰到東段荒坡
    const ex = MAPS.wild.exits.find(e => e.to === 'guandao');
    ok(OB[K(ex.x, ex.y)] === O.EXIT && findPath(null, GATE_X, TOWN[3] + 1, ex.x + 1, ex.y, 40000), '灰窯原西邊的出口不在或從南門走不到');
    ok(SIGNS[K(3, 36)] && SIGNS[K(3, 36)].includes('官道西段'), '出口旁沒有路牌');
    P.x = ex.x + 1; P.y = ex.y; P._path = null; tryMove(-1, 0);
    ok(hmEl.textContent.includes('往官道西段') && hmEl.textContent.includes('約 1 小時'), '走上出口沒問要不要往官道西段：' + hmEl.textContent.slice(0, 60));
    const t0 = S.t; Array.from(hmEl.querySelectorAll('.opt')).find(o => o.textContent.includes('動身')).click(); headClose();
    out.arrive = { map: mapId(), at: [P.x, P.y], mins: S.t - t0, region: regionName(P.x, P.y) };
    ok(mapId() === 'guandao' && S.t - t0 === 60 && P.x === 110 && P.y === 39 && regionName(P.x, P.y) === '官道西段・東段荒坡', '到官道不對 ' + JSON.stringify(out.arrive));
    ok(S.ents.filter(e => e.k === 'npc').length >= 20, '官道上的人沒有產生');

    // 2. 動線：店門、候車處、出口互相走得到；渡陰關的街上沒有一格寬的夾道；人站的格子走得到
    const W = { k: 'npc' }, pass = (x, y) => passable(x, y, W), blk = (x, y) => !pass(x, y);
    const spots = { exit: [110, 39], yz: COACH_STOPS.yz.arr, dy: COACH_STOPS.dy.arr, tea: [71, 36], mule: [73, 41] };
    for (const b0 of BLD) if (b0.map === 'guandao') { const d = b0.doors.find(q => !q[2].inner); if (d) spots[b0.id] = [d[0], d[1] + 1]; }
    const names = Object.keys(spots), bad = [];
    for (const a of names) for (const c of names) if (a < c && !findPath(W, spots[a][0], spots[a][1], spots[c][0], spots[c][1], 40000)) bad.push(a + '→' + c);
    ok(!bad.length, '走不到：' + bad.join(' '));
    const narrow = [], R0 = MAPS.guandao.town.rect;
    for (let y = R0[1] + 1; y < R0[3]; y++) for (let x = R0[0]; x < R0[2]; x++) {
      if (!pass(x, y) || BIN[K(x, y)] >= 0) continue;
      const h = blk(x - 1, y) && blk(x + 1, y), v = blk(x, y - 1) && blk(x, y + 1);
      if ((h && !v && pass(x, y - 1) && pass(x, y + 1)) || (v && !h && pass(x - 1, y) && pass(x + 1, y))) narrow.push(x + ',' + y);
    }
    ok(!narrow.length, '渡陰關街上有一格寬的夾道：' + narrow.join(' '));
    const lost = GD_NPCS.filter(d => d.map === 'guandao').flatMap(d => [d.pos].concat(d.sched.map(s => [s[1], s[2]])).filter(q => !findPath(W, 110, 39, q[0], q[1], 40000)).map(q => d.id + '@' + q));
    ok(!lost.length, '人站的格子走不到：' + lost.join(' '));
    for (const k in DOORS) { const x = k % MW, y = (k / MW) | 0, d = DOORS[k]; if (d.inner) continue; const cells = [[x - 1, y + 1], [x, y + 1], [x + 1, y + 1], [x, y + 2]]; if (cells.some(([a, c]) => !pass(a, c))) bad.push('門口擋住 ' + BLD[d.b].id); }
    ok(!bad.length, bad.join(' '));

    // 3. 驛站茶攤：粗茶 2 兩、疲累 −10、飽食 +10；長凳小睡 2 兩、兩個時辰、疲累 −20；晚上收攤
    at(10); outBack(S.t); const zh = who('np_zhang'); P.x = zh.x; P.y = zh.y + 1;
    P.fat = 50; P.sat = 50; let g0 = P.gold; teaDrink(zh);
    out.tea = { gold: g0 - P.gold, fat: P.fat, sat: P.sat };
    ok(g0 - P.gold === 2 && P.fat <= 40.5 && P.fat >= 39 && P.sat >= 59, '喝茶不對 ' + JSON.stringify(out.tea));
    P.fat = 60; g0 = P.gold; const tn = S.t; ok(teaNap(zh) && S.t - tn === 120 && P.fat === 40 && g0 - P.gold === 2, '小睡不對 ' + [S.t - tn, P.fat]);
    at(22); g0 = P.gold; teaDrink(zh); ok(P.gold === g0, '晚上茶攤還賣茶');
    ok(talkOpts(zh, 0).some(o => o.act === 'tea') && talkOpts(zh, 0).some(o => o.act === 'nap'), '茶攤主沒有喝茶、小睡的按鈕');

    // 4. 天星騾車：常備柴、火折、金創藥水；輪換的貨每天不一樣；九折收貨；兇名也賣
    const day1 = (at(9, 5), SHOPS.yz_peddler.daily()), day2 = (at(9, 6), SHOPS.yz_peddler.daily());
    const ids = (l) => l.map(r => r.id).join(',');
    out.mule = [ids(day1), ids(day2)];
    ok(day1.length === 8 && ['wood', 'tinder', 'pot_hp'].every(i => day1.some(r => r.id === i)) && ids(day1) !== ids(day2), '騾車的貨不對 ' + out.mule);
    const ma = who('np_ma'); at(10); const kk = P.karma; P.karma = -200;
    ok(!lawRefuse(ma) && teaCheck(zh), '騾車不賣兇名或茶攤賣兇名'); P.karma = kk;
    ok(SHOPS.yz_peddler.buyMul === 0.9 && sellPrice(ma, { id: 'hide', n: 1 }) < sellPrice(ma, { id: 'hide', n: 1 }) / 0.9 + 1, '騾車收貨不是九折');

    // 5. 渡陰關的六個人都在；店照時段開關
    const six = ['np_jia', 'np_ge', 'np_kushen', 'np_ding', 'np_yan', 'np_han'];
    ok(six.every(who) && who('np_refugee'), '渡陰關的人不齊：' + six.filter(i => !who(i)));
    at(10); outBack(S.t);
    out.where = six.map(i => regionName(who(i).x, who(i).y));
    ok(out.where[0] === '天星關市' && out.where[1] === '關下酒肆' && out.where[2] === '關市廣場' && out.where[3] === '關樓' && out.where[4] === '軍械坊' && out.where[5] === '破曉募兵處', '六個人不在店裡 ' + out.where);
    const hrs = (sh) => [6, 7, 12, 19, 21, 3].map(h => { at(h); return isOpen(sh) ? 1 : 0; }).join('');
    out.hours = { market: hrs('dy_market'), apoth: hrs('dy_apoth'), smith: hrs('dy_smith'), inn: hrs('dy_inn') };
    ok(out.hours.market === '011100' && out.hours.apoth === '011100' && out.hours.smith === '011100' && out.hours.inn === '111111', '營業時段不對 ' + JSON.stringify(out.hours));
    at(12); ok(talkOpts(who('np_ding'), 0).some(o => o.act === 'tide') && talkOpts(who('np_ding'), 0).some(o => o.act === 'law') && tideAsk().includes('丁老七'), '丁老七不能問獸潮或繳罰金');
    ok(talkOpts(who('np_ge'), 0).some(o => o.act === 'rumor') && SHOPS.dy_market.stock.every(r => r[0] !== 'bag_fine'), '老葛不能打聽或關市賣了精製背包');
    ok(craftSkAt(12, 42, O.FURNACE) === 'duan' || craftSkAt(14, 42, O.ANVIL) === 'duan', '軍械坊的爐、鐵砧不能打造');

    // 6. 客房：老葛 8 兩，睡到天亮、房門開著
    at(21); outBack(S.t); const ge = who('np_ge'); P.x = ge.x; P.y = ge.y + 1; rest(); g0 = P.gold;
    ok(rentRoom(ge) && g0 - P.gold === 8 && P.room > S.t && hour() === 6 && lockFor(K(31, 22)) === 0 && regionName(P.x, P.y) === '關下酒肆', '客房不對 ' + [g0 - P.gold, hour(), P.x, P.y]);

    // 7. 鹽：渡陰關收得比灰窯貴
    at(10); outBack(S.t); const saltDy = sellPrice(who('np_jia'), { id: 'salt', n: 1 });

    // 8. 在渡陰關偷東西被看見：守關兵追上來、拿下、關進守關營房
    const jia = who('np_jia'); P.x = 20; P.y = 34; P.wanted = 0; P.law = null; lawSt(); rest();
    const rp = reportP; reportP = () => 1; crime('steal', { value: 30, seenBy: [jia] }); reportP = rp;
    ok(lawSt().w > 0 && P.wanted >= 1 && jurHere() === 'wang', '渡陰關偷東西沒記罪');
    lawSt().w = 40; P.wanted = 3;   // 重犯：見了就拿人
    let caught = null; for (let i = 0; i < 200 && !S.arrest; i++) { endTurn(); }
    caught = S.arrest && S.ents.find(e => e.id === S.arrest);
    ok(caught && DEF[caught.def].guard && DEF[caught.def].map === 'guandao', '守關兵沒追上來');
    if (caught) { closePanel(); lawChoose('submit', caught); }
    out.jail = { at: [P.x, P.y], region: regionName(P.x, P.y), map: mapId(), name: jailName() };
    ok(mapId() === 'guandao' && P.x === DY_JAIL[0] && P.y === DY_JAIL[1] && out.jail.region === '守關營房' && out.jail.name === '守關營房的牢房' && lawSt().case, '沒關進守關營房 ' + JSON.stringify(out.jail));
    closePanel(); P.law = null; lawSt(); P.wanted = 0; S.arrest = null; P.x = 30; P.y = 38;

    // 9. 灰窯的通緝在渡陰照算：回灰窯原記罪，再過來，守關兵要拿人、店不賣、乘黃車不載
    exitGo(MAPS.guandao.exits[0]); ok(mapId() === 'wild', '回不了灰窯原');
    at(10); outBack(S.t); const saltHy = sellPrice(who('np_qian'), { id: 'salt', n: 1 }); out.salt = [saltDy, saltHy];
    ok(saltDy > saltHy, '鹽在渡陰關沒有比灰窯貴 ' + out.salt);
    P.x = 90; P.y = 25; reportP = () => 1; crime('steal', { value: 30, seenBy: [who('stall_veg')] }); reportP = rp;
    const w1 = P.wanted; ok(w1 >= 1, '灰窯沒記罪');
    ok(coachGo('hy', 'yz') === false && mapId() === 'wild', '通緝還載');
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); at(10); outBack(S.t);
    ok(P.wanted === w1, '到了官道通緝不見了'); P.wanted = 3; P.x = 30; P.y = 38;
    ok(guardMode(who('dy_g1')) === 'arrest' && lawRefuse(who('np_jia')), '灰窯的通緝在渡陰關不算');
    P.law = null; lawSt(); P.wanted = 0;

    // 10. 乘黃車：驛站→渡陰、渡陰→灰窯、灰窯→驛站；颶風天、收車後不跑
    const ev0 = SHL_TIME.wxEventAt; SHL_TIME.wxEventAt = () => null;   // 這一天剛好有颶風、紅霧潮會停駛：先當作沒有
    at(10); g0 = P.gold; let t1 = S.t;
    ok(coachGo('yz', 'dy') && mapId() === 'guandao' && P.x === COACH_STOPS.dy.arr[0] && P.y === COACH_STOPS.dy.arr[1] && g0 - P.gold === 6 && S.t - t1 === 60, '驛站→渡陰不對');
    g0 = P.gold; t1 = S.t; ok(coachGo('dy', 'hy') && mapId() === 'wild' && P.x === COACH_STOPS.hy.arr[0] && P.y === COACH_STOPS.hy.arr[1] && g0 - P.gold === 10 && S.t - t1 === 120, '渡陰→灰窯不對');
    const drv = who('coach_hy'); ok(drv && mdist(drv, P) <= 4 && talkOpts(drv, 0).some(o => o.act === 'coach'), '灰窯南門外沒有車把式');
    g0 = P.gold; t1 = S.t; ok(coachGo('hy', 'yz') && mapId() === 'guandao' && g0 - P.gold === 6 && S.t - t1 === 60 && regionName(P.x, P.y) === '官道西段・官道驛站', '灰窯→驛站不對');
    at(18); ok(!coachGo('yz', 'dy') && coachNote().includes('收車'), '收車後還跑 ' + coachNote());
    at(10); SHL_TIME.wxEventAt = () => ({ kind: 'typhoon', phase: 'strike' });
    ok(!coachGo('yz', 'dy') && coachNote().includes('颶風'), '颶風天還跑車'); SHL_TIME.wxEventAt = ev0;
    coachMenu(who('coach_yz')); ok(PANEL && panelEl.textContent.includes('渡陰關') && panelEl.textContent.includes('灰窯鎮'), '乘黃車的選單不對'); closePanel();

    // 11. 存讀檔：還在官道上
    P.x = 30; P.y = 38; save(); const ents = S.ents.length;
    loadState(localStorage.getItem(SAVE_KEY)); out.load = { map: mapId(), at: [P.x, P.y], ents: S.ents.length, ground: GR[K(56, 39)] };
    ok(mapId() === 'guandao' && P.x === 30 && P.y === 38 && S.ents.length === ents && GR[K(56, 39)] === G.FLAG, '讀檔後不在官道 ' + JSON.stringify(out.load));
    return { out, fail };
  });
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 5)));
  if (r.fail.length || errs.length) { console.log('SEED=' + SEED + ' FAIL\n' + r.fail.join('\n')); process.exit(1); }
  console.log('road ok');
  await b.close();
})();
