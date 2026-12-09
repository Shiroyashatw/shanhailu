// V2-Q 換地圖與亂葬古窯：進窯生成第一層且入口走得到下樓梯、下樓首領在、出來鎮民與時間對得上、同一天同格局隔天換、地城裡存讀檔、舊存檔、黑暗視野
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
    const sig = () => Array.from(OB).join(',');
    const enter = () => { P.x = GY_MOUTH[0]; P.y = GY_MOUTH[1]; dunEnter(); closePanel(); };
    S.t = 1440 + 10 * 60;   // 第 2 日 10:00

    // 0. 地表：古窯在、從南門走得到窯口，岔口路牌寫了
    ok(OB[K(41, 15)] === O.KMOUTH && regionName(41, 18) === '亂葬古窯', '地表沒有古窯窯口');
    ok(findPath(null, GATE_X, TOWN[3] + 1, 41, 16, 9000), '南門走不到窯口');
    ok(Object.values(SIGNS).some(s => s.includes('西北：亂葬古窯')), '岔口路牌沒寫古窯');
    const st = SHOPS.hy_market.stock; ok(st.some(r => r[0] === 'lantern' && r[2] === 24) && st.some(r => r[0] === 'veg_oil') && st.some(r => r[0] === 'tinder') && st.some(r => r[0] === 'scroll_back' && r[1] === 1 && r[2] === 60), '天星分號沒賣提燈 24 兩、油、火折子、回程卷軸 ' + JSON.stringify(st));

    // 1. 進窯：第一層，入口走得到下樓梯；換圖要快
    const shop0 = S.shops.hy_market[0].n; S.shops.hy_market[0].n = 0;
    let t0 = performance.now(); enter(); out.enterMs = Math.round(performance.now() - t0);
    const F1 = dunLayout(1), up = cellXY(F1.up), dn = cellXY(F1.down);
    ok(S.map === 'guyao1' && P.x === up[0] && P.y === up[1] && OB[K(...up)] === O.DSTAIR_OUT, '進窯沒到第一層入口');
    ok(OB[K(...dn)] === O.DSTAIR_DN && findPath(null, P.x, P.y, dn[0], dn[1], 9000), '入口走不到下樓梯');
    ok(S.ents.some(e => e.k === 'mon' && e.dun) && !S.ents.some(e => e.k === 'npc'), '第一層沒怪或混進鎮民');
    ok(S.maps.wild && S.maps.wild.ents.some(e => e.k === 'npc'), '地表的人沒收起來');
    const sig1 = sig();

    // 2. 黑暗視野：沒光只看得到身邊兩格（V2-RE，舊版一格）；點提燈變大；牆擋視線
    const nVis = () => VIS.reduce((a, v) => a + v, 0);
    ok(lightVal() === 0, '一開始就有光');
    let far = 0; for (let k = 0; k < VIS.length; k++) if (VIS[k] && Math.max(Math.abs(k % MW - P.x), Math.abs(((k / MW) | 0) - P.y)) > SAFE.DARK_SIGHT) far++;
    ok(far === 0 && nVis() >= 1, '沒光看得到兩格以外 ' + far);
    const v0 = nVis();
    addItem('lantern', 1); addItem('veg_oil', 1); useItem(P.inv.findIndex(i => i.id === 'lantern')); closePanel();
    ok(lightVal() === 2 && countItem('veg_oil') === 0 && P.lights.lantern, '提燈點不起來');
    const v1 = nVis(); ok(v1 > v0, '點燈視野沒變大 ' + v0 + '→' + v1);
    // 找一格旁邊有牆擋著的地方站（窯道口），再看牆後的格子
    const R2 = 3, behind = (x0, y0) => { let n = 0; for (let dy = -R2; dy <= R2; dy++) for (let dx = -R2; dx <= R2; dx++) if (inb(x0 + dx, y0 + dy) && dx * dx + dy * dy <= R2 * R2 + R2 && !los(x0, y0, x0 + dx, y0 + dy)) n++; return n; };
    let stand = [P.x, P.y]; for (let y = DOY; y < DOY + 28 && stand[0] === P.x; y++) for (let x = DOX; x < DOX + 56; x++) if (passable(x, y) && !OB[K(x, y)] && behind(x, y) > 0) { stand = [x, y]; break; }
    const back = [P.x, P.y]; P.x = stand[0]; P.y = stand[1]; dunSee();
    let blocked = 0, leak = 0;
    for (let dy = -R2; dy <= R2; dy++) for (let dx = -R2; dx <= R2; dx++) {
      const x = P.x + dx, y = P.y + dy; if (!inb(x, y) || dx * dx + dy * dy > R2 * R2 + R2) continue;
      if (!los(P.x, P.y, x, y)) { blocked++; if (VIS[K(x, y)]) leak++; }
    }
    ok(blocked > 0 && leak === 0, '牆沒擋視線 blocked=' + blocked + ' leak=' + leak);
    P.x = back[0]; P.y = back[1]; dunSee();
    ok(lightTags().includes('照明 2') && lightTags().includes('提燈 剩'), '狀態列沒顯示照明與剩餘時間');
    const corpse = S.ents.find(e => e.mon === 'corpse') || { mon: 'corpse', elite: 0 };
    const sLit = dunSense(corpse); lightAdd('lantern', 0, 0); ok(dunSense(corpse) === sLit - 1, '亮燈時怪沒有早一格發現');
    lightAdd('lantern', 2, 240);

    // 3. 存讀檔（在地城裡）
    const sv = serialize(), pos = [P.x, P.y];
    newGame(); ok(onWild() && CUR_MAP === 'wild' && OB[K(41, 15)] === O.KMOUTH, '新遊戲沒回地表');
    ok(loadState(sv) && S.map === 'guyao1' && CUR_MAP === 'guyao1' && sig() === sig1 && P.x === pos[0] && P.y === pos[1], '地城裡讀檔不對');
    ok(SEEN[K(P.x, P.y)] && VIS[K(P.x, P.y)], '讀檔後見過的格子沒回來');

    // 4. 下樓：首領房有首領
    t0 = performance.now(); P.x = dn[0]; P.y = dn[1]; dunStairs(2); out.stairMs = Math.round(performance.now() - t0);
    const F2 = dunLayout(2), boss = S.ents.find(e => e.boss);
    ok(S.map === 'guyao2' && boss && boss.mon === 'corpse_king', '第二層沒有窯屍王');
    const bc = cellXY(F2.boss); ok(boss.hx === bc[0] && boss.hy === bc[1], '窯屍王不在首領房');
    ok(findPath(null, P.x, P.y, boss.x, boss.y, 9000), '第二層入口走不到首領房');
    // 委託：接了古窯清理，殺掉窯屍王就算完成
    const q = S.quests.find(x => x.id === 'b_guyao'); q.status = 'active';
    boss.hp = 0; boss.dead = 1; for (const h of KILL_HOOKS) h(boss);
    ok(q.status === 'done' && S.flags.guyaoKing === 1, '殺了窯屍王委託沒完成');
    dunStairs(1); ok(S.map === 'guyao1' && sig() === sig1, '回第一層格局變了');
    // 同一天出去再進來：同一座，打過的首領不回來
    P.x = up[0]; P.y = up[1]; dunOut(); enter(); ok(sig() === sig1, '同一天再進去格局變了');
    dunStairs(2); ok(!S.ents.some(e => e.boss && !e.dead), '同一天打過的首領又活了'); dunStairs(1);

    // 5. 出窯：跨過 06:00，回來補跑換日；鎮民照作息站好；時間照走
    S.t = 2 * 1440 + 11 * 60;   // 第 3 日 11:00
    P.x = up[0]; P.y = up[1]; dunOut();
    ok(S.map === 'wild' && P.x === GY_MOUTH[0] && P.y === GY_MOUTH[1] + 1 && S.t >= 2 * 1440 + 11 * 60 + 10, '出窯位置或時間不對');
    ok(S.shops.hy_market[0].n === shop0, '回地表沒補換日（店沒補貨）');
    const h = hour(); let off = 0;
    for (const e of S.ents) { if (e.k !== 'npc' || e.dead || e.follow || e.down || !NPCS.some(d => d.id === e.def)) continue; const d = DEF[e.def], a = e.st === 's' ? [0, ...(d.bed || d.pos)] : anchorOf(d, h); if (e.x !== a[1] || e.y !== a[2]) off++; }
    ok(off <= 1, '鎮民沒站到作息位置 ' + off);
    ok(!S.ents.some(e => e.dun), '地城的怪跑到地表');

    // 6. 隔天（過了 06:00）再進去：換一座，首領也回來了
    enter(); ok(sig() !== sig1 && S.ents.length, '隔天格局沒換'); dunStairs(2); ok(S.ents.some(e => e.boss && !e.dead), '隔天首領沒回來'); dunStairs(1); dunOut();

    // 7. 舊存檔（沒有 S.map）照讀
    const old = JSON.parse(serialize()); delete old.map; delete old.maps;
    ok(loadState(JSON.stringify(old)) && S.map === 'wild' && CUR_MAP === 'wild' && OB[K(41, 15)] === O.KMOUTH, '舊存檔讀不進來');

    // 8. 在地城裡倒下：抬回鎮上
    enter(); P.hp = 0; S.over = { by: 'test' }; revive && revive(); ok(S.map === 'wild', '地城裡倒下沒回地表');
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  console.log(`換地圖：進窯 ${r.out.enterMs} ms、下樓 ${r.out.stairMs} ms（只記錄；毫秒看機器快慢，不當門檻）`);
  console.log(r.fail.length ? 'FAIL\n' + r.fail.join('\n') : 'PASS');
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  await b.close();
  if (r.fail.length || errs.length) process.exit(1);
})();
