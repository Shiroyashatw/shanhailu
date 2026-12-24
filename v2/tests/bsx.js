// V2-UA 北山的兩座地城：凍兵道（單狐冰牆的裂隙；滑冰地、滑冰謎題可解、冰裡封著的東西、冰蝨怕火、凍將結冰推人、首領有獎、委託、存讀檔）、
// 子神裂口（大母開封、祀者勸、黑（冰燈比火把亮）、啃糧、鼠洞堵不完、子神殘影要照光才打得到、有獎、出得來）
const { chromium } = require('playwright'); const path = require('path');
const SHOT = process.env.SHOT || '';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (n) => { if (SHOT) { await p.evaluate(() => { closePanel(); headClose(); }); await p.waitForTimeout(400); await p.screenshot({ path: SHOT + '/' + n + '.png' }); } };
  const r1 = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }; headClose(); closePanel();
    const peace = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const pick = (i) => { const o = HEAD && HEAD.opts && HEAD.opts[i]; if (o && o.fn) o.fn(); return o; };
    P.hp = maxHp(); P.sat = 100; P.fat = 0; P.gold = 100;
    // 入口在單狐冰牆
    gotoMap('danhu', 70, 6); ok(OB[K(70, 4)] === O.BSX_CRACK && passable(70, 5), '單狐沒有冰牆裂隙或門口站不了');
    ok(findPath(null, 56, 60, 70, 5, 30000), '從單狐走不到裂隙');
    P.x = 70; P.y = 5; ODEF[O.BSX_CRACK].use(70, 4, K(70, 4));
    pick(0); out.m1 = mapId(); ok(mapId() === 'bsxd1', '進不了凍兵道 ' + mapId());
    // 三層都生得出、走得到下樓梯、有滑冰地；謎題房驗過
    let slick = 0, puz = 0;
    for (const f of [1, 2, 3]) {
      if (f > 1) gotoMap('bsxd' + f, ...cellXY(bsxdLayout(f).up));
      const F = bsxdLayout(f), up = cellXY(F.up), tgt = f < 3 ? cellXY(F.down) : cellXY(F.boss);
      for (let k = 0; k < MW * MH; k++) { if (GR[k] === G.BSX_SLICK) slick++; if (OB[k] === O.BSX_PILLAR) puz++; }
      const ex = S.ents.filter(e => e.k === 'mon' && !e.dead).map(e => e.mon);
      ok(ex.length >= 3, f + ' 層怪太少'); if (f === 3) ok(ex.includes('bsx_dongjiang'), '第三層沒有凍將');
      ok(GR[K(...up)] !== undefined && OB[K(...tgt)] !== O.BSX_WALL, f + ' 層樓梯或首領房不在地上');
    }
    out.slick = slick; out.pillars = puz; ok(slick > 20, '三層都沒有滑冰地 ' + slick);
    // 滑行：找一格滑冰地，西邊是走得到的非冰地，往東踩上去要一路滑
    let row = null; for (const f of [1, 2, 3]) { if (row) break; gotoMap('bsxd' + f, ...cellXY(bsxdLayout(f).up)); peace();
      for (let k = 0; k < MW * MH && !row; k++) { const x = k % MW, y = (k / MW) | 0; if (GR[k] === G.BSX_SLICK && !OB[k] && GR[K(x + 1, y)] === G.BSX_SLICK && !OB[K(x + 1, y)] && !OB[K(x - 1, y)] && GR[K(x - 1, y)] !== G.BSX_SLICK) row = [x - 1, y, f]; } }
    ok(row, '找不到可以踩上去的滑冰地'); if (row) { P.x = row[0]; P.y = row[1]; tryMove(1, 0); out.slide = [row, P.x, P.y]; ok(P.x > row[0] + 1, '踩上滑冰地沒有一路滑 ' + JSON.stringify(out.slide)); }
    // 謎題的驗證器：一間整片冰、出口只有一個，箱子在牆角要撞停才拿得到
    out.puzzleSelf = (() => { const cells = []; for (let y = 1; y <= 4; y++) for (let x = 1; x <= 4; x++) cells.push(K(100 + x, 60 + y)); const sv = cells.map(k => [GR[k], OB[k]]);
      for (let y = 60; y <= 65; y++) for (let x = 100; x <= 105; x++) { OB[K(x, y)] = O.BSX_WALL; } for (const k of cells) { OB[k] = 0; GR[k] = G.BSX_SLICK; } OB[K(100, 62)] = 0; GR[K(100, 62)] = G.BSX_DPATH;
      const goal = K(104, 61); OB[goal] = O.CHEST; const a = bsxPuzzleOk(cells.filter(k => k !== goal), goal); OB[K(102, 63)] = O.BSX_PILLAR; OB[K(103, 63)] = O.BSX_PILLAR; OB[K(103, 64)] = O.BSX_PILLAR; OB[K(102, 64)] = O.BSX_PILLAR; OB[K(101, 63)] = O.BSX_PILLAR; OB[K(101, 64)] = O.BSX_PILLAR; OB[K(101, 61)] = O.BSX_PILLAR; OB[K(102, 61)] = O.BSX_PILLAR; OB[K(103, 61)] = O.BSX_PILLAR;
      const bb = bsxPuzzleOk(cells.filter(k => k !== goal && OB[k] !== O.BSX_PILLAR), goal); cells.forEach((k, i) => { GR[k] = sv[i][0]; OB[k] = sv[i][1]; }); return [a, bb]; })();
    ok(out.puzzleSelf[0] === true, '謎題驗證器：該拿得到的說拿不到 ' + out.puzzleSelf);
    // 冰裡封著的東西：三種裡頭
    gotoMap('bsxd1', ...cellXY(bsxdLayout(1).up)); peace();
    const fz = bsxdFroze(bsxdLayout(1), 1); out.froze = fz.length;
    const tryFroze = (kind) => { const fk = []; for (let k = 0; k < MW * MH; k++) if (OB[k] === O.BSX_FROZE) fk.push(k); if (!fk.length) return null; const k = fk[0];
      window.BSX_FORCE = { froze: kind }; P.x = k % MW; P.y = ((k / MW) | 0) + 1; const s0 = countItem('bsx_sui'), n0 = S.ents.filter(e => e.mon === 'bsx_dongbing' && !e.dead).length;
      ODEF[O.BSX_FROZE].use(k % MW, (k / MW) | 0, k); pick(0); window.BSX_FORCE = null; return [OB[k] === 0, countItem('bsx_sui') - s0, S.ents.filter(e => e.mon === 'bsx_dongbing' && !e.dead).length - n0]; };
    if (!fz.length) { for (const f of [2, 3]) { gotoMap('bsxd' + f, ...cellXY(bsxdLayout(f).up)); if (bsxdFroze(bsxdLayout(f), f).length) break; } peace(); }
    const fr0 = tryFroze(0); out.fr0 = fr0; ok(fr0 && fr0[0] && fr0[1] === 1, '兵屍沒給冰髓 ' + JSON.stringify(fr0));
    // 上一塊敲開會吵醒附近的東西，有怪追著就敲不成第二塊：先清場
    peace(); const fr2 = tryFroze(2); out.fr2 = fr2; if (fr2) ok(fr2[2] === 1, '活的沒醒 ' + JSON.stringify(fr2)); peace();
    // 冰蝨怕火
    const lo = spawnFoe('bsx_shi', P.x, P.y); placeNear(lo, P.x + 1, P.y); lightAdd('torch', 1, 60); let fled = 0; for (let i = 0; i < 6; i++) { lo.x = P.x + 1; lo.y = P.y; monTurn(lo); if (lo.bsxScare > S.t) fled++; } ok(fled >= 1, '冰蝨不怕火'); lo.dead = 1;
    // 委託：鎮北將軍給
    gotoMap('zhenbei', 39, 18); const gen = S.ents.find(e => e.def === 'zb_general'); const o1 = talkOpts(gen).map(x => x.act);
    ok(o1.includes('bsx_q1'), '將軍沒有清凍兵道的委託 ' + o1); UI.interact(gen); HEAD.on.bsx_q1.call(HEAD); headClose();
    const q = S.quests.find(x => x.dun === 'bsx_dbd'); ok(q && q.status === 'active' && q.kind === 'clear' && q.enemy === 'bsx_dongjiang', '委託不對 ' + JSON.stringify(q));
    // 打凍將：結冰、推人；倒下有令旗與甲；委託達成
    gotoMap('bsxd2', ...cellXY(bsxdLayout(2).up)); delete S.maps.bsxd3; gotoMap('bsxd3', ...cellXY(bsxdLayout(3).up)); const boss = S.ents.find(e => e.mon === 'bsx_dongjiang' && !e.dead);
    for (const e of S.ents) if (e.k === 'mon' && e !== boss) e.dead = 1;
    P.x = boss.x - 1; P.y = boss.y; P.hp = maxHp(); const nI = bsxFreeze(boss); out.iced = BSX_ICED.size; ok(nI > 0 && BSX_ICED.size > 0, '凍將沒結冰');
    const px0 = P.x; bsxPush(boss); out.push = [px0, P.x]; ok(P.x !== px0 || !passable(px0 - 1, P.y), '凍將沒把人推開');
    for (let i = 0; i < 10; i++) { P.hp = maxHp(); boss.aw = 1; if (mdist(boss, P) > 1) { boss.x = P.x + 1; boss.y = P.y; } foeAct(boss); }
    ok(typeof P.hp === 'number' && !isNaN(P.hp), '凍將打十回合後生命不是數字');
    boss.hp = 1; P.hp = maxHp(); for (let i = 0; i < 30 && !boss.dead; i++) { if (mdist(boss, P) !== 1) { P.x = boss.x - 1; P.y = boss.y; } hitOn(boss, { mult: 5, label: '試', sure: 1 }); }
    ok(boss.dead, '凍將打不死'); const loot = S.gitems.filter(g => g.id === 'bsx_qi' || g.id === 'bsx_jia').map(g => g.id); out.loot = loot;
    ok(loot.includes('bsx_qi') && loot.includes('bsx_jia') || (countItem('bsx_qi') && countItem('bsx_jia')), '凍將沒掉令旗或甲 ' + loot);
    for (const g of S.gitems.slice()) if (g.id === 'bsx_qi' || g.id === 'bsx_jia') { addItem(g.id, g.n || 1); S.gitems.splice(S.gitems.indexOf(g), 1); }
    ok(q.status === 'done', '委託沒達成 ' + q.status);
    // 存讀檔：首領這一輪不再出現
    loadState(serialize()); ok(mapId() === 'bsxd3' && !S.ents.some(e => e.mon === 'bsx_dongjiang' && !e.dead), '存讀檔後凍將又回來了');
    // 出來、交差
    dunRecall(); ok(mapId() === 'danhu', '回程沒回單狐 ' + mapId());
    gotoMap('zhenbei', 39, 18); const g2 = S.ents.find(e => e.def === 'zb_general'); UI.interact(g2); const r0 = repOf('xuanwu'), gold0 = P.gold;
    HEAD.on.bsx_q1d.call(HEAD); HEAD.on.bsx_qi.call(HEAD); headClose(); ok(P.gold > gold0 && repOf('xuanwu') >= r0 + 8 && !countItem('bsx_qi'), '交差、交令旗不對 ' + [P.gold - gold0, repOf('xuanwu') - r0]);
    return { fail, out };
  });
  console.log(JSON.stringify(r1.out));
  // 截圖：入口與裡面
  if (SHOT) { await p.evaluate(() => { gotoMap('danhu', 70, 7); S.t = Math.floor(S.t / 1440) * 1440 + 600; }); await shot('dun1_gate');
    await p.evaluate(() => { const d = bsxS().dun; d.boss = -1; delete S.maps.bsxd3; gotoMap('bsxd3', ...cellXY(bsxdLayout(3).up)); const b = S.ents.find(e => e.mon === 'bsx_dongjiang'); P.x = b.x - 2; P.y = b.y; dunArrive(); lightAdd('torch', 2, 60); dunSee(); bsxFreeze(b); }); await shot('dun1_boss'); }
  const r2 = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }; headClose(); closePanel();
    const pick = (i) => { const o = HEAD && HEAD.opts && HEAD.opts[i]; if (o && o.fn) o.fn(); return o; };
    P.hp = maxHp(); P.sat = 100;
    // 封著：撞裂口只看得到封樁
    gotoMap('hanyuan', 84, 39); ODEF[O.HYN_RIFT].use(83, 37, K(83, 37)); ok(mapId() === 'hanyuan', '沒開封就下得去'); closePanel(); headClose();
    // 祀者勸
    const pr = S.ents.find(e => e.def === 'hyn_priest'); ok(pr && talkOpts(pr).some(x => x.act === 'bsx_warn'), '祀者沒有勸');
    // 大母：聲望不夠不開；夠了開封、給委託
    gotoMap('hyn_cave', 30, 22); const mo = S.ents.find(e => e.def === 'hyn_mother'); ok(mo && talkOpts(mo).some(x => x.act === 'bsx_q2'), '大母沒有問裂口的選項');
    UI.interact(mo); HEAD.on.bsx_q2.call(HEAD); ok(!bsxS().rift.open, '聲望不夠就開封'); headClose();
    facRep('beihai', 20, '測試'); UI.interact(mo); HEAD.on.bsx_q2.call(HEAD); headClose(); ok(bsxS().rift.open && S.quests.some(q => q.dun === 'bsx_zrift' && q.status === 'active'), '大母沒開封或沒給委託');
    gotoMap('hanyuan', 84, 39); ODEF[O.HYN_RIFT].use(83, 37, K(83, 37)); pick(0); ok(mapId() === 'bsxz', '開了封下不去 ' + mapId());
    // 黑：火把最多 1，冰燈 +2
    P.lights = {}; lightAdd('torch', 1, 60); lightAdd('lantern', 1, 60); const lt = lightVal(); P.lights = {}; lightAdd('hyn_lamp', 2, 60); const li = lightVal(); P.lights = {};
    out.light = [lt, li]; ok(lt === 1 && li === 2, '照明不對 ' + out.light);
    // 啃糧
    for (const e of S.ents) if (e.k === 'mon' && e.mon !== 'bsx_zishen') e.dead = 1;
    P.x = 30; P.y = 31; addItem('bread', 3); const b0 = countItem('bread');
    for (const [dx, dy] of [[1, 0], [-1, 0]]) { const e = spawnFoe('bsx_rats', P.x + dx, P.y + dy); e.aw = 0; }
    bsxzTick(); out.gnaw = [b0, countItem('bread')]; ok(countItem('bread') < b0, '被圍住沒少糧 ' + out.gnaw);
    for (const e of S.ents) if (e.mon === 'bsx_rats') e.dead = 1;
    // 鼠洞：會出鼠、堵得住
    ok(BSXZ_HOLES.length >= 12, '鼠洞太少 ' + BSXZ_HOLES.length);
    const n0 = S.ents.filter(e => e.mon === 'bsx_rats' && !e.dead).length; BSXZ_NEXT = 0; bsxzTick(); ok(S.ents.filter(e => e.mon === 'bsx_rats' && !e.dead).length === n0 + 1, '鼠洞沒出鼠');
    const hk = BSXZ_HOLES.find(k => mdist({ x: k % MW, y: (k / MW) | 0 }, P) <= 10); ODEF[O.BSX_RHOLE].use(hk % MW, (hk / MW) | 0, hk); ok(BSXZ_PLUG.has(hk) && OVAR[hk] === 1, '堵不了洞');
    // 子神殘影：暗處打不到，點燈台照到了才打得到
    const z = S.ents.find(e => e.mon === 'bsx_zishen' && !e.dead); ok(z, '沒有子神殘影');
    P.x = z.x; P.y = z.y + 1; const h0 = z.hp; strike(z, { mult: 1, label: '試', sure: 1 }); ok(z.hp === h0, '暗處也打得到');
    const st = BSXZ_STANDS.slice().sort((a, b) => mdist({ x: a[0], y: a[1] }, z) - mdist({ x: b[0], y: b[1] }, z))[0], sk = K(...st);
    z.x = st[0] + 1; z.y = st[1] + 1; P.x = z.x; P.y = z.y + 1;
    addItem('hyn_fat', 1); ODEF[O.BSX_LAMPST].use(st[0], st[1], sk); ok(bsxS().rift.lit[sk] && bsxzExposed(z), '燈台點不著或照不到殘影');
    strike(z, { mult: 1, label: '試', sure: 1 }); ok(z.hp < h0, '照到了還打不到');
    for (let i = 0; i < 10; i++) { P.hp = maxHp(); z.aw = 1; foeAct(z); } ok(!isNaN(P.hp), '殘影打完生命不是數字');
    z.hp = 1; hitOn(z, { mult: 5, label: '試', sure: 1 }); ok(z.dead && bsxS().rift.boss, '殘影打不死');
    for (const g of S.gitems.slice()) if (/^bsx_/.test(g.id)) { addItem(g.id, g.n || 1); S.gitems.splice(S.gitems.indexOf(g), 1); }
    ok(countItem('bsx_zigu') >= 2 && countItem('bsx_shumu'), '殘影沒掉骨片或鼠目石');
    // 鼠目石：照明 +1
    P.lights = {}; const l0 = lightVal(); useItem(P.inv.findIndex(i => i.id === 'bsx_shumu')); ok(P.eq.amulet === 'bsx_shumu' && lightVal() === l0 + 1, '鼠目石沒加照明');
    loadState(serialize()); ok(mapId() === 'bsxz' && bsxS().rift.boss && !S.ents.some(e => e.mon === 'bsx_zishen' && !e.dead), '存讀檔後殘影回來了');
    ODEF[O.BSX_UP].use(BSXZ_IN[0], BSXZ_IN[1] + 1); pick(0); ok(mapId() === 'hanyuan', '出不來 ' + mapId());
    gotoMap('hyn_cave', 30, 22); const m2 = S.ents.find(e => e.def === 'hyn_mother'); UI.interact(m2); ok(HEAD.on.bsx_q2d, '大母沒有交差'); HEAD.on.bsx_q2d.call(HEAD); headClose();
    ok(S.quests.find(q => q.dun === 'bsx_zrift').status === 'claimed', '子神委託沒交成');
    return { fail, out };
  });
  console.log(JSON.stringify(r2.out));
  if (SHOT) { await p.evaluate(() => { bsxS().rift.boss = 0; delete S.maps.bsxz; gotoMap('bsxz', 30, 12); bsxS().rift.lit = {}; const k = K(...BSXZ_STANDS[0]); bsxS().rift.lit[k] = 1; mapSet(k, O.BSX_LAMPST, 1); lightAdd('hyn_lamp', 2, 60); dunArrive(); }); await shot('dun2_boss');
    await p.evaluate(() => { gotoMap('hanyuan', 84, 40); S.t = Math.floor(S.t / 1440) * 1440 + 600; }); await shot('dun2_gate');
    // 新的敵人一字排開、新東西的小圖
    await p.evaluate(() => { gotoMap('danhu', 60, 30); S.t = Math.floor(S.t / 1440) * 1440 + 600; for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
      ['bsx_dongbing', 'bsx_shi', 'bsx_dongjiang', 'bsx_rats', 'bsx_mangyou', 'bsx_zishen'].forEach((m, i) => { const e = spawnFoe(m, 57 + i * 2, 28); e.x = 55 + i * 2; e.y = 28; e.aw = 0; e.st = 'sleep'; }); });
    await shot('enemies');
    await p.evaluate(() => { for (const id of ['bsx_jia', 'bsx_sui', 'bsx_qi', 'bsx_zigu', 'bsx_shumu', 'bsx_bing', 'bsx_tang', 'bsx_supply']) addItem(id, 1); closePanel(); invPanel(); });
    await p.waitForTimeout(400); await p.screenshot({ path: SHOT + '/items.png' }); await p.evaluate(() => closePanel()); }
  const hf = await p.evaluate(() => { const hp = helpPages(), pg = (n) => (hp.find(x => x[0] === n) || [, ''])[1]; return pg('單狐與冰牆').includes('凍兵道') && pg('鎮北城').includes('子神裂口') ? [] : ['說明頁沒寫兩座地城']; });
  const fail = r1.fail.concat(r2.fail, hf, errs); console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'bsx ok'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
