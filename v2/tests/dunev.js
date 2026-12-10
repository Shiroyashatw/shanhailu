// V2-EC 地城事件（三座共用十件）：亂葬古窯的六件、沉淵祭窟的供桌／回聲／刻痕／斷橋（與滲水）、無名古塚生成時補的兩件。
// 驗：遠遠看得到（小地圖記上）、探幽不到只看得出「異樣」、撞上去出選項、結果寫出來、做過不能再做、同一輪同一間結果固定（存讀檔也一樣）。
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
    const calm = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    S.t = 1440 + 10 * 60; P.hp = maxHp(); P.fat = 30; addItem('lantern', 1); lightAdd('lantern', 2, 9999);
    P.prof.tanyou = { lv: 0, xp: 0 };
    // 這一層第一間事件房改成 id（敲牆找一面實牆），狀態清掉、重蓋；站到房心左邊一格，撞上去
    const room = () => { const x = devCtx(); return [x, evRooms(x.F)[0]]; };
    const reset = (rs) => { for (const k of ['ev', 'met', 'v', 'wall', 'tries']) delete rs[k]; if ('ev' in dst0()) Object.assign(rs, { ev: 0, met: 0, wall: 0 }); };
    const dst0 = () => (mapId().startsWith('guyao') ? dst(curF()) : {});
    const setEv = (id) => {
      const [x, rm] = room(); rm.d = { id };
      if (id === 'wall') {   // 要一面實牆：沒有就把事件房挪到旁邊有實牆的空房
        const F = x.F, solid = (cx, cy) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [cx + dx, cy + dy]).find(([a, b]) => a >= 0 && b >= 0 && a < F.w && b < F.h && F.cell[b * F.w + a] === '0' && !(F.next && F.next[0] === a && F.next[1] === b));
        const busy = new Set([...F.rooms.filter(q => q !== rm), ...F.traps].map(q => q.x + ',' + q.y).concat([F.up, F.down, F.boss, F.rest].filter(Boolean).map(c => c.join())));
        if (!solid(rm.x, rm.y)) for (let c = 0; c < F.w * F.h; c++) { const cx = c % F.w, cy = (c / F.w) | 0; if (F.cell[c] === '2' && !busy.has(cx + ',' + cy) && solid(cx, cy)) { rm.x = cx; rm.y = cy; break; } }
        rm.d.wall = solid(rm.x, rm.y); rm.d.mon = ['corpse'];
      }
      reset(x.rs(rm)); dunRebuild(); calm();
      const k = roomK(rm); P.x = k % MW - 1; P.y = (k / MW) | 0; return { x, rm, k, rs: x.rs(rm) };
    };
    const bump = (e) => { closePanel(); headClose(); tryMove(1, 0); return PANEL; };
    const choose = (o) => { PANEL.on.c.call(PANEL, o); const m = PANEL && PANEL.msg; renderPanel && PANEL && renderPanel(); return m; };
    const done = (e, id) => { closePanel(); const n = S.log.length; tryMove(1, 0); ok(!PANEL && S.log.at(-1).t === DS.desc.eventDone, id + ' 做過還能再做'); };

    /* ---------- 亂葬古窯：六件 ---------- */
    P.x = GY_MOUTH[0]; P.y = GY_MOUTH[1]; dunEnter(); closePanel(); calm();
    ok(mapId() === 'guyao1', '進不了古窯');
    // 探幽不到：異樣；撞過一次就看得出是哪件
    let e = setEv('bones');
    ok(OB[e.k] === O.DEVENT, '探幽 0 卻看得出是哪件事件');
    ok(objHint(e.k) && objHint(e.k).act === '察看', '事件沒有提示');
    // 遠遠看得到：看得到那個方向、視野外也記在小地圖上
    SEEN[e.k] = 0; P.x = e.k % MW - 1; draw(performance.now()); ok(SEEN[e.k] === 1, '事件沒在小地圖上記上');
    ok(bump(e) && panelEl.textContent.includes('遺骸') && OB[e.k] === O.EV_BONES, '撞上遺骸沒出面板或沒換成遺骸');
    ok(panelEl.textContent.includes('搜身') && panelEl.textContent.includes('不碰'), '遺骸沒有兩個選項');
    let g0 = P.gold, t0 = S.t, msg = choose('search'); const got = P.gold - g0;
    ok(got >= 3 && got <= 10 && S.t >= t0 + 30 && msg.includes('摸出') && e.rs.ev === 1 && OVAR[e.k] === 1, '搜身結果不對 ' + got + ' ' + msg);
    ok(panelEl.textContent.includes('離開') && panelEl.textContent.includes('摸出'), '面板沒寫出結果');
    done(e, '遺骸');
    // 同一輪同一間：重來一次結果一樣
    e = setEv('bones'); bump(e); g0 = P.gold; choose('search'); ok(P.gold - g0 === got, `同一間的遺骸結果不固定 ${got}/${P.gold - g0}`);
    out.bones = got;
    // 不碰：還能再來
    e = setEv('bones'); bump(e); choose('leave'); ok(!e.rs.ev, '不碰也算做過了');
    // 困住的撿骨人：跟著走
    e = setEv('picker'); bump(e); ok(panelEl.textContent.includes('撿骨人'), '撿骨人面板不對'); choose('take');
    const pk = S.ents.find(o => o.dpk && !o.dead);
    ok(pk && S.dun.esc === 1 && OB[e.k] === 0, '撿骨人沒跟上');
    pk.x = e.k % MW + 2; pk.y = (e.k / MW) | 0; for (let i = 0; i < 4; i++) followTurn(pk); ok(mdist(pk, P) <= 1, '撿骨人沒跟著走 ' + [pk.x, pk.y, P.x, P.y]);
    closePanel(); S.ents = S.ents.filter(o => !o.dpk); S.dun.esc = 0;
    // 滲水
    e = setEv('seep'); bump(e); P.fat = 30; choose('drink'); ok(P.fat === 25 && e.rs.ev, '喝滲水沒疲累 −5'); done(e, '滲水');
    // 舊營火：歇一下
    e = setEv('oldfire'); bump(e); P.fat = 30; t0 = S.t; choose('rest'); out.rest = P.fat; ok(P.fat <= 25 && S.t >= t0 + 30, '舊營火歇了沒疲累 −6 ' + P.fat);
    // 背包
    e = setEv('pack'); bump(e); const inv0 = JSON.stringify(P.inv); msg = choose('open'); ok(JSON.stringify(P.inv) !== inv0 && msg.includes('背包裡有') && OB[e.k] === 0, '背包沒拿到東西');
    // 牆後的動靜：敲開、小室連上、裡面一口箱子、還守著窯屍
    e = setEv('wall'); bump(e); msg = choose('knock');
    const ck = chestK({ x: e.rm.d.wall[0], y: e.rm.d.wall[1] });
    ok(OB[ck] === O.CHEST && S.cont[ck] && S.cont[ck].items.length === 2 && msg.includes('箱子'), '敲牆沒有箱子 ' + msg);
    ok(findPath(null, P.x, P.y, ck % MW + 1, (ck / MW) | 0, 9000) || findPath(null, P.x, P.y, ck % MW, ((ck / MW) | 0) + 1, 9000), '敲開的小室走不到');
    ok(msg.includes('守著') && S.ents.some(o => !o.dead && o.mon === 'corpse' && mdist(o, { x: ck % MW, y: (ck / MW) | 0 }) <= 4), '小室裡沒有守著的怪');
    out.wall = { at: [ck % MW, (ck / MW) | 0], me: [P.x, P.y] };
    closePanel(); calm();
    // 存讀檔：敲開的牆還在
    let sv = serialize(); newGame(); ok(loadState(sv) && OB[ck] === O.CHEST, '讀檔後敲開的牆不見了');

    /* ---------- 沉淵祭窟：供桌、回聲、刻痕、斷橋、滲水 ---------- */
    S.jk = { s: 4242, c: jkCycle(), pass: jkDawn(), st: {} }; gotoMap('jiku1', ...cellXY(jkLayout(1).up)); calm();
    ok(JK_TH.events.join() === 'altar,seep,bridge,echo,marks', '祭窟的事件表不對');
    ok(evRooms(jkLayout(1)).length === JK_CNT.event, '祭窟一層的事件數不對');
    P.prof.tanyou = { lv: 30, xp: 0 };   // 看得出是哪件
    e = setEv('seep'); ok(OB[e.k] === O.JK_SEEP, '祭窟的滲水不是祭窟的樣子'); bump(e); ok(panelEl.textContent.includes('石壁上滲出'), '祭窟的滲水字不對');
    // 供桌：沒線香不能上香；上香後下一群發現你的怪站不穩
    e = setEv('altar'); ok(OB[e.k] === O.EV_ALTAR, '供桌物件不對'); bump(e);
    while (countItem('incense')) takeItems('incense', 1);
    choose('incense'); ok(!e.rs.ev && !S.flags.devBless && PANEL && !PANEL.msg, '沒線香也上了香');
    addItem('incense', 1); renderPanel(); choose('incense'); ok(S.flags.devBless === 1 && !countItem('incense') && e.rs.v === 1 && OVAR[e.k] === 1, '上香沒記上');
    closePanel();
    const far = (n) => { const F = jkLayout(1), c = cellXY(F.down), es = []; for (let i = 0; i < n; i++) { const q = i ? freeNear(c[0], c[1]) : c; es.push(dunFoe('leech', q, 1)); es.at(-1).grp = 77; } return es; };
    let fs = far(2); dunAlert(fs[0]); ok(fs.every(o => o.sb) && !S.flags.devBless, '上了香，發現你的那群沒站不穩');
    out.bless = S.log.slice(-3).map(l => l.t);
    calm();
    // 拿走供品：銀 8–15、這一層的怪都追過來
    e = setEv('altar'); bump(e); fs = far(3); g0 = P.gold; msg = choose('take');
    ok(P.gold - g0 >= 8 && P.gold - g0 <= 15 && fs.every(o => o.aw && o.lost === -30) && e.rs.v === 2 && OVAR[e.k] === 2, '拿供品沒驚動整層');
    done(e, '供桌'); calm();
    // 回聲：整層見過、小地圖亮；怪追過來
    e = setEv('echo'); fs = far(2); for (let k = 0; k < SEEN.length; k++) SEEN[k] = 0; bump(e); t0 = S.t; choose('follow');
    const seen = SEEN.reduce((a, v) => a + v, 0), open = GR.reduce((a, v) => a + (v !== G.DROCK ? 1 : 0), 0);
    ok(seen >= open && S.t >= t0 + 15 && fs.every(o => o.aw) && e.rs.ev, `回聲沒讓整層見過 ${seen}/${open}`);
    done(e, '回聲'); calm();
    // 刻痕：見聞一條條給（給完就說看過了）
    S.codex = [];
    e = setEv('marks'); bump(e); msg = choose('look'); ok(S.codex.length === 1 && msg.includes('【見聞・'), '刻痕沒給見聞 ' + msg);
    out.codex = msg.split('\n').pop().slice(0, 40);
    S.codex = Object.keys(SHL_LORE.CODEX); e = setEv('marks'); bump(e); msg = choose('look'); ok(msg === EVS.marks.known, '見聞給完了還給');
    // 斷橋：身法高跳過去落在對面；身法低摔回來、生命 −10%，可以再跳
    const sh0 = P.attr.shen;
    P.attr.shen = 40; e = setEv('bridge'); bump(e); choose('jump');
    ok(e.rs.ev === 1 && P.x === e.k % MW + 1 && OVAR[e.k] === 1, '身法高沒跳過斷橋 ' + [P.x, P.y, e.k % MW]);
    closePanel(); P.x = e.k % MW - 1; done(e, '斷橋');
    P.attr.shen = -40; P.hp = maxHp(); e = setEv('bridge'); bump(e); choose('jump');
    ok(!e.rs.ev && P.hp === maxHp() - Math.round(maxHp() * 0.1) && P.x < e.k % MW, '身法低摔回來不對 ' + [P.hp, P.x, e.k % MW]);
    closePanel(); P.x = e.k % MW - 1; ok(bump(e) && panelEl.textContent.includes('跳過去'), '摔回來之後不能再跳');
    closePanel(); P.attr.shen = sh0; P.hp = maxHp();
    // 存讀檔：事件狀態留著、結果一樣
    e = setEv('altar'); bump(e); g0 = P.gold; choose('take'); const take1 = P.gold - g0; closePanel(); calm();
    sv = serialize(); newGame(); ok(loadState(sv) && mapId() === 'jiku1' && OVAR[e.k] === 2 && jkCtx().rs(evRooms(jkLayout(1))[0]).ev === 1, '讀檔後祭窟事件狀態不見');
    e = setEv('altar'); bump(e); g0 = P.gold; choose('take'); ok(P.gold - g0 === take1, '讀檔後同一間結果變了'); closePanel(); calm();

    /* ---------- 無名古塚：每層補兩件（遺骸、刻痕、供桌、回聲之二），同一輪固定 ---------- */
    tombEnter(1); calm();
    const T1 = tombLayout(1), tev = evRooms(T1);
    out.tomb = tev.map(r => r.d.id);
    ok(tev.length === 2 && tev.every(r => ['bones', 'marks', 'altar', 'echo'].includes(r.d.id)), '古塚的事件不對 ' + out.tomb);
    ok(tev.every(r => isEvObj(OB[roomK(r)])), '古塚的事件沒放物件');
    const sig = JSON.stringify(tev.map(r => [r.x, r.y, r.d.id]));
    tombOut(); tombEnter(1); ok(JSON.stringify(evRooms(tombLayout(1)).map(r => [r.x, r.y, r.d.id])) === sig, '古塚同一輪事件變了');
    calm(); const tr = evRooms(tombLayout(1))[0], tk = roomK(tr); P.x = tk % MW - 1; P.y = (tk / MW) | 0;
    if (!passable(P.x, P.y)) { P.x = tk % MW + 1; tryMove(-1, 0); } else tryMove(1, 0);
    ok(PANEL && panelEl.textContent.includes(EVS[tr.d.id].title), '古塚的事件撞上去沒面板');
    choose(EV[tr.d.id].opts[0]); ok(devCtx().rs(tr).ev === 1 || tr.d.id === 'altar', '古塚的事件做了沒記上'); closePanel();
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'dunev ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
