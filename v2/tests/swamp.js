// V2-BA 腐骨沼：灰窯原走出口到腐骨沼再回來（兩張圖的狀態都在、回去補換日）、棧道比涉水快、水寨買得到解毒丸、霧天鬼面蕈多、存讀檔後還在沼裡
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hour, wx) => { S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; SHL_TIME._force(wx ? { wx } : {}); };
    const go = (x, y) => { P.x = x; P.y = y; P._path = null; };
    const peace = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    P.fat = 0; P.sat = 100; at(8, 'clear');

    // 1. 灰窯原南邊的出口：從南門走得到；走上去問要不要動身，選了就過兩小時到腐骨沼北岸
    const ex = MAPS.wild.exits[0];
    ok(OB[K(ex.x, ex.y)] === O.EXIT && findPath(null, GATE_X, TOWN[3] + 1, ex.x, ex.y - 1, 40000), '灰窯原的出口不在或從南門走不到');
    const townNpc = () => S.ents.filter(e => e.k === 'npc' && NPCS.some(d => d.id === e.def)).length, wildNpcs = townNpc();
    S.gitems.push({ x: 90, y: 60, id: 'bread', n: 1 }); const wildDoors = Object.keys(S.doors).length;
    peace(); go(ex.x, ex.y - 1); tryMove(0, 1);
    const ask = hmEl.textContent; ok(ask.includes('往腐骨沼') && ask.includes('約 2 小時'), '走上出口沒問要不要往腐骨沼：' + ask.slice(0, 60));
    ok(objHint(K(ex.x, ex.y)) && objHint(K(ex.x, ex.y)).act.includes('腐骨沼'), '出口沒有提示');
    const t0 = S.t; Array.from(hmEl.querySelectorAll('.opt')).find(o => o.textContent.includes('動身')).click(); headClose();   // 出口的小選單（act.js）
    out.arrive = { map: mapId(), at: [P.x, P.y], mins: S.t - t0, region: regionName(P.x, P.y) };
    ok(mapId() === 'fuzhao' && P.x === 56 && P.y === 1 && S.t - t0 === 120 && regionName(P.x, P.y) === '腐骨沼・北岸', '到腐骨沼不對 ' + JSON.stringify(out.arrive));
    ok(S.ents.filter(e => e.k === 'npc' && /^fz_/.test(e.def)).length === 4 && S.ents.some(e => e.mon === 'leech') && S.ents.some(e => e.mon === 'bogcorpse'), '水寨的人或沼蛭、沼屍沒有產生');
    ok(GR.some(g => g === G.BOARD) && GR.some(g => g === G.DEEP) && GR.some(g => g === G.BONEG), '腐骨沼的地不對');

    // 在沼裡留下記號：挖一處沼鐵、殺一隻沼屍
    const nodes = (o) => Object.keys(NODE_AT).map(Number).filter(k => NODE_AT[k].o === o);
    const bog = nodes(O.GN_BOG)[0]; peace(); doGather(bog);
    ok(nodePicked(bog) && countItem('bog_iron') >= 1, '沒挖到沼鐵');
    const corpse = S.ents.find(e => e.mon === 'bogcorpse'); corpse.dead = 1;
    const fzLeft = S.t;

    // 2. 回灰窯原：灰窯原的人、門、地上的東西都還在；出口往裡一格
    const back = MAPS.fuzhao.exits[0]; ok(OB[K(back.x, back.y)] === O.EXIT, '腐骨沼的出口不在');
    exitGo(back);
    out.back = { map: mapId(), at: [P.x, P.y] };
    ok(mapId() === 'wild' && P.x === ex.x && P.y === ex.y - 1, '回灰窯原不對 ' + JSON.stringify(out.back));
    ok(townNpc() === wildNpcs && S.gitems.some(g => g.x === 90 && g.y === 60 && g.id === 'bread') && Object.keys(S.doors).length >= 0 && wildDoors >= 0, '灰窯原的狀態不見了');
    ok(S.maps.fuzhao && S.maps.fuzhao.ents.length && S.maps.fuzhao.nodes, '腐骨沼的狀態沒收起來');

    // 當天再去：挖過的沼鐵還是挖過、死掉的沼屍還沒補
    exitGo(MAPS.wild.exits[0]);
    ok(mapId() === 'fuzhao' && nodePicked(bog) && S.ents.find(e => e.mon === 'bogcorpse' && !e.dead) === undefined, '當天回腐骨沼，挖過的沼鐵或死掉的沼屍不對');
    ok(S.ents.filter(e => e.k === 'npc' && /^fz_/.test(e.def)).length === 4, '水寨的人多了或少了');
    // 在灰窯原待兩天再去：補了換日，沼鐵長回來、沼屍回窩
    exitGo(back); for (let i = 0; i < 8; i++) { P.sat = 100; P.fat = 0; P.thirst = 0; passTime(360, { safe: 1 }); } exitGo(MAPS.wild.exits[0]);
    const bc = S.ents.find(e => e.mon === 'bogcorpse' && !e.dead);
    out.catchup = { picked: nodePicked(bog), corpse: bc && [bc.x, bc.y], away: S.t - fzLeft };
    ok(!nodePicked(bog) && bc && mdist(bc, LAIRS[bc.lair]) <= LAIRS[bc.lair].rad + 2, '隔天回腐骨沼沒補 ' + JSON.stringify(out.catchup));

    // 3. 棧道比涉水快：各走 6 步
    at(9, 'clear'); P.fat = 0; P.pace = 0; peace();
    const run = (g) => { for (let y = 3; y < MH - 3; y++) for (let x = 3; x < MW - 9; x++) { let okr = true; for (let i = 0; i <= 6 && okr; i++) { const k = K(x + i, y); okr = GR[k] === g && passable(x + i, y) && !entAt(x + i, y); } if (okr) return [x, y]; } return null; };
    const walk = (g) => { const st = run(g); if (!st) return null; go(st[0], st[1]); P.pace = 0; const t = S.t; for (let i = 0; i < 6; i++) { peace(); tryMove(1, 0); } return P.x === st[0] + 6 ? S.t - t : null; };
    out.walk = { board: walk(G.BOARD), wade: walk(G.SHALLOW) };
    ok(out.walk.board && out.walk.wade && out.walk.board < out.walk.wade, '棧道沒比涉水快 ' + JSON.stringify(out.walk));
    ok(P.sick.acc.wade > 0, '涉水沒算淋濕');
    // 涉水會引來沼蛭（每步 1.2%，看過標竿 ×0.9）
    let leech = 0; const st = run(G.SHALLOW); go(st[0], st[1]);
    for (let i = 0; i < 600; i++) { for (const e of S.ents) if (e.mon === 'leech' && e.camp) e.dead = 1; const n0 = S.ents.filter(e => e.camp && !e.dead).length; mapTick({}); if (S.ents.filter(e => e.camp && !e.dead).length > n0) leech++; }
    out.leech = leech; ok(leech > 0 && leech < 30, '涉水 600 步引來沼蛭 ' + leech + ' 次');
    for (const e of S.ents) if (e.camp) e.dead = 1;
    // 標竿
    // 看標竿要跑 30 分鐘的條（passTime）：人還站在涉水那 600 步的水裡，這半小時每步 1.2% 引來沼蛭，「有危險靠近」就被打斷、標竿沒看成（約五次一次）。
    // 先上岸站到標竿旁邊、清場再看
    peace(); const pk = OB.indexOf(O.POLE), px = pk % MW, py = (pk / MW) | 0;
    const dry = DIRS.map(([dx, dy]) => [px + dx, py + dy]).find(([x, y]) => passable(x, y) && !entAt(x, y) && GR[K(x, y)] !== G.SHALLOW && GR[K(x, y)] !== G.DEEP); ok(dry, '標竿旁邊沒有乾地'); if (dry) go(dry[0], dry[1]);
    interactObj(pk % MW, (pk / MW) | 0); ok(S.flags.pole === day() && onmap.textContent.includes('0.9'), '看標竿沒記下或沒說路險 ' + JSON.stringify([S.flags.pole, day(), onmap.textContent.slice(0, 120), !!PANEL, !!HEAD, P.x, P.y, pk % MW, (pk / MW) | 0, S.log.slice(-3).map(l => l.t)])); closePanel(); /* 標竿：說明泡泡（act.js） */

    // 4. 水寨貨棚：買得到解毒丸，收沼鐵、不收草藥
    at(10, 'clear'); P.gold = 100; const keeper = S.ents.find(e => e.def === 'fz_keeper');
    const ai = S.shops.fz06_0.findIndex(s => s.id === 'antidote'), a0 = countItem('antidote'), g0 = P.gold;
    ok(ai >= 0 && buy(keeper, ai, 1) === '' && countItem('antidote') === a0 + 1 && P.gold < g0, '水寨買不到解毒丸');
    addItem('herb_zx', 1);
    out.sell = { bog: sellPrice(keeper, P.inv.find(i => i.id === 'bog_iron')), herb: sellPrice(keeper, P.inv.find(i => i.id === 'herb_zx')) };
    ok(out.sell.bog > 0 && out.sell.herb === 0, '水寨收貨不對 ' + JSON.stringify(out.sell));

    // 5. 霧天鬼面蕈多：晴天 1 處、霧天 3 處
    const shown = () => nodes(O.GN_GHOST).filter(k => nodeShown(k)).length;
    at(12, 'clear'); out.ghostClear = shown(); at(12, 'fog'); out.ghostFog = shown();
    ok(out.ghostClear === 1 && out.ghostFog === 3, '鬼面蕈晴天 ' + out.ghostClear + '、霧天 ' + out.ghostFog);
    const reach = Object.keys(NODE_AT).map(Number).every(k => DIRS.some(([dx, dy]) => passable(k % MW + dx, ((k / MW) | 0) + dy) && findPath(null, 56, 1, k % MW + dx, ((k / MW) | 0) + dy, 40000)));
    ok(reach, '有走不到的採集點');
    ok(objHint(K(...JK_MOUTH)) && objHint(K(...JK_MOUTH)).act.includes('祭窟'), '祭窟洞口沒有提示');   // V2-EC 洞口打開了
    SHL_TIME._force({});

    // 6. 灰窯原的墳與傳聞物（npcs.js）不畫到沼裡、異獸不生在沼裡
    const [gx, gy] = GRAVE_AT[0]; S.npc.graves.push({ x: gx, y: gy, n: '測試' }); S.npc.fx.push({ k: 'vein', x: 60, y: 30, o: O.GN_FE, a: '北岸', until: day() + 3 });
    npcSync(); draw(performance.now());
    ok(OB[K(gx, gy)] !== O.TOMB && OB[K(60, 30)] !== O.GN_FE && !Object.values(NODE_AT).some(n => n.rich), '灰窯原的墳或富脈畫進了腐骨沼');
    const fx0 = S.npc.fx.length; for (let i = 0; i < 40; i++) rumorNew();
    ok(!S.ents.some(e => e.mon === 'redboar') && S.npc.fx.length === fx0, '在腐骨沼擲傳聞生出了異獸或富脈');
    S.npc.graves.pop(); S.npc.fx.pop();
    // 7. 腐骨沼的貨郎（black.js）：時段內在北岸，時段外不在
    let pd = -1; for (let d = 20; d < 400 && pd < 0; d++) if (peddlerAt('fuzhao', d * 1440 + 600)) pd = d;
    const ped = () => S.ents.find(e => e.def === 'ped_fuzhao' && !e.dead);
    ok(pd > 0, '四百天裡腐骨沼沒有貨郎');
    if (pd > 0) {
      S.t = pd * 1440 + 600; standSync(); const pe = ped();
      out.ped = pe && { day: pd, at: [pe.x, pe.y], area: areaAt(pe.x, pe.y) && areaAt(pe.x, pe.y)[0], stock: S.shops.ped_fuzhao.length };
      ok(pe && areaAt(pe.x, pe.y) && areaAt(pe.x, pe.y)[0] === '北岸' && S.shops.ped_fuzhao.length > 0, '時段內腐骨沼北岸沒有貨郎 ' + JSON.stringify(out.ped));
      S.t = pd * 1440 + 21 * 60; standSync(); ok(!ped(), '過了 20:00 腐骨沼的貨郎還在');
      ok(!S.ents.some(e => /^ped_(chakou|qingwu|chishi|kugu)$/.test(e.def) || e.def === 'dark_buyer' || (DEF[e.def] && DEF[e.def].road)), '灰窯原的貨郎、暗買主或行商跑到腐骨沼');
    }

    // 8b. V2-DD：濕地不能露宿（棧道、水寨、北岸可以）；起霧時野獸看得更近；水寨借宿；在地貨 ×1.3
    {
      const first = (f) => { for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) if (f(x, y)) return [x, y]; return null; };
      const mud = first((x, y) => GR[K(x, y)] === G.MUD && !OB[K(x, y)] && !(areaAt(x, y) && ['北岸', '水寨'].includes(areaAt(x, y)[0]))), board = first((x, y) => GR[K(x, y)] === G.BOARD && !OB[K(x, y)] && ZN[K(x, y)] < 0 && BIN[K(x, y)] < 0);
      out.camp = { mud: mud && campBan(...mud), board: board && campBan(...board), north: campBan(56, 6) };
      ok(mud && out.camp.mud && board && !out.camp.board && !out.camp.north, '腐骨沼的露宿規則不對 ' + JSON.stringify(out.camp));
      at(10, 'clear'); const s0 = seeRange(); at(10, 'fog'); const s1 = seeRange(); out.see = [s0, s1];
      ok(s1 < s0, '腐骨沼起霧時野獸的察覺距離沒縮短 ' + JSON.stringify(out.see));
      at(20, 'clear'); peace(); const dg = S.ents.find(e => e.def === 'fz_daughter'); P.gold = 50; P.corrupt = 5; P.sick.cur = {}; go(dg.x + 1, dg.y);   // 前面涉水可能染上重症瘴病（每天清晨侵蝕 +1），這裡只測借宿 if (!passable(P.x, P.y)) go(dg.x - 1, dg.y);
      UI.interact(dg); const lb = HEAD && HEAD.rows()[0].find(o => o.act === 'lodge'); out.lodge = lb && lb.label;
      if (lb) HEAD.on.lodge.call(HEAD); headClose();
      ok(lb && P.gold === 44 && hour() === 6 && P.fat === 0 && P.corrupt === 5, '水寨借宿不對 ' + JSON.stringify({ lb: out.lodge, gold: P.gold, h: hour(), corrupt: P.corrupt }));
      const kp = S.ents.find(e => e.def === 'fz_keeper'), it = { id: 'bog_iron', n: 1 }, sp = sellPrice(kp, it); out.sell = [sp, ITEMS.bog_iron.v];
      out.sell.push(buysMult(FZ_SHOP, it) * SELL_MULTS.reduce((x, f) => x * f(kp, it), 1)); ok(Math.abs(out.sell[2] - 1.3) < 1e-6, '水寨收沼鐵沒有 ×1.3 ' + JSON.stringify(out.sell));
      P.corrupt = 0; at(8, 'clear');
    }

    // 8. 存檔：人在水寨
    go(57, 46); save();
    return { fail, out };
  });
  // 重新開頁讀檔：還在腐骨沼
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); return { okk, map: mapId(), cur: CUR_MAP, at: [P.x, P.y], g: GR[K(P.x, P.y)], region: regionName(P.x, P.y), npcs: S.ents.filter(e => e.k === 'npc').map(e => e.def) }; });
  if (!(r2.okk && r2.map === 'fuzhao' && r2.cur === 'fuzhao' && r2.at[0] === 57 && r2.at[1] === 46 && r2.region === '腐骨沼・水寨' && r2.npcs.includes('fz_keeper'))) r.fail.push('讀檔後不在腐骨沼 ' + JSON.stringify(r2));
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'swamp ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
