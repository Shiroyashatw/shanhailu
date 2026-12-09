// V2-T 地城內容：陷阱（位置、察覺率、踩中、三種效果、拆）、事件、休息房、採集點、回程卷軸、引歸咒、撿骨人、存讀檔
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
    const enter = () => { P.x = GY_MOUTH[0]; P.y = GY_MOUTH[1]; dunEnter(); closePanel(); };
    const calm = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };   // 這一層的怪先清掉，免得打斷
    const pickOpt = (i) => HEAD ? headDo('c', String(i)) : PANEL.on.c.call(PANEL, String(i));   // 小選單在物件旁（act.js），事件房還是面板
    // 先找右、下：房裡放東西那一格的右、下一定是房心（左、上可能被靠牆的擺設圍成死角）
    const near = (k) => [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([dx, dy]) => [k % MW + dx, ((k / MW) | 0) + dy]).find(([x, y]) => passable(x, y) && !OB[K(x, y)]);
    S.t = 1440 + 10 * 60; P.hp = maxHp(); P.fat = 20;
    addItem('scroll_back', 2);

    // 0. 地城外讀不了回程卷軸
    useItem(P.inv.findIndex(i => i.id === 'scroll_back'));
    ok(onWild() && countItem('scroll_back') === 2 && S.log.at(-1).t.includes('只能在地城裡'), '地城外讀了回程卷軸');

    // 1. 每層 2 陷阱、1 事件、1 採集，走得到；同一輪位置固定
    enter();
    const sig = {};
    for (const f of [1, 2]) {
      if (f === 2) { const dn = cellXY(dunLayout(1).down); P.x = dn[0]; P.y = dn[1]; dunStairs(2); }
      const F = dunLayout(f), up = cellXY(f === 1 ? F.up : F.up), ev = evRoom(F), gr = gRoom(F);
      ok(F.traps.length === 2 && ev && gr && ['ore_fe', 'bone_dust'].includes(gr.d.item), `第 ${f} 層陷阱、事件、採集數不對 ${F.traps.length}`);
      ok(EV_IDS.includes(ev.d.id), '事件不是窯的六件 ' + ev.d.id);
      ok(OB[roomK(ev)] === O.DEVENT || OB[roomK(ev)] >= O.EV_BONES, '事件房沒放物件');
      ok(OB[roomK(gr)] === O.VEIN_FE || OB[roomK(gr)] === O.BONEDUST, '採集點沒放物件');
      for (const t of F.traps) ok(OB[trapK(t)] === 0 && findPath(null, up[0], up[1], trapK(t) % MW, (trapK(t) / MW) | 0, 9000), '陷阱走不到或擋著');
      for (const k of [roomK(ev), roomK(gr)]) { const n = near(k); ok(n && findPath(null, up[0], up[1], n[0], n[1], 9000), `第 ${f} 層事件或採集點走不到 ${k % MW},${(k / MW) | 0} ${n} 從 ${up}`); }
      if (F.rest) { const n = near(roomK({ x: F.rest[0], y: F.rest[1] })); ok(OB[roomK({ x: F.rest[0], y: F.rest[1] })] === O.HEARTH && n, '休息房沒有舊火塘'); }
      ok(f === 2 || !F.rest, '第一層有休息房');
      sig[f] = JSON.stringify([F.traps, F.rooms.map(r => [r.x, r.y, r.k]), F.rest]);
    }
    dunStairs(1); P.x = cellXY(dunLayout(1).up)[0]; P.y = cellXY(dunLayout(1).up)[1]; dunOut(); enter();
    ok(JSON.stringify([dunLayout(1).traps, dunLayout(1).rooms.map(r => [r.x, r.y, r.k]), dunLayout(1).rest]) === sig[1], '同一輪再進去陷阱或房間位置變了');
    calm();

    // 2. 察覺率照公式
    P.attr.ling = 10; P.prof.tanyou = { lv: 0, xp: 0 }; lightAdd('lantern', 0); lightAdd('torch', 0);
    ok(Math.abs(trapDetP() - 0.125) < 1e-9, '摸黑、靈覺 10、探幽 0 的察覺率不是 0.125：' + trapDetP());
    P.attr.ling = 14; P.prof.tanyou = { lv: 20, xp: 0 }; lightAdd('lantern', 2, 240);
    ok(Math.abs(trapDetP() - 0.69) < 1e-9, '靈覺 14、探幽 20、照明 2 的察覺率不是 0.69：' + trapDetP());
    P.attr.ling = 30; P.prof.tanyou = { lv: 100, xp: 0 }; ok(trapDetP() === 0.95, '察覺率沒封頂 0.95');
    P.attr.ling = 10; P.prof.tanyou = { lv: 0, xp: 0 };
    out.det = [0.125, 0.69, 0.95];

    // 3. 三種效果（摸黑加倍）
    const F1 = dunLayout(1), st1 = dst(1), mh = maxHp();
    P.hp = mh; trapSpring('rock'); ok(P.hp === mh - Math.round(mh * 0.12), '落石沒扣生命上限 12%');
    lightAdd('lantern', 0); P.hp = mh; trapSpring('rock'); ok(P.hp === mh - Math.round(mh * 0.12) * 2, '摸黑落石沒加倍');
    lightAdd('lantern', 2, 240); P.hp = mh; P.poison = 0; trapSpring('spike'); ok(P.hp === mh - 6, '屍毒刺沒扣 6');
    P.fat = 20; lightAdd('torch', 1, 60); trapSpring('trip');
    ok(P.fat === 30 && lightVal() === 1 && P.lamp > 0 && !P.lights.lantern && P.lights.torch, '絆索沒加疲累 10、沒把提燈打翻或把火把弄熄了（V2-RE：火把不熄）');
    lightAdd('torch', 0); P.fat = 20; trapSpring('trip'); ok(P.fat === 40, '摸黑絆索疲累沒加倍');
    P.hp = mh; P.fat = 20; P.poison = 0; lightAdd('lantern', 2, 240);

    // 4. 沒察覺踩上去就中（陷阱判過沒察覺），之後就沒了
    const t0 = F1.traps[0], k0 = trapK(t0), n0 = near(k0) || DIRS.map(([dx, dy]) => [k0 % MW + dx, ((k0 / MW) | 0) + dy]).find(([x, y]) => passable(x, y));
    st1.tr[0] = 1; P.x = n0[0]; P.y = n0[1]; const hp1 = P.hp, fat1 = P.fat;
    tryMove(k0 % MW - P.x, ((k0 / MW) | 0) - P.y);
    ok(P.x === k0 % MW && P.y === ((k0 / MW) | 0) && st1.tr[0] === 3 && (P.hp < hp1 || P.fat > fat1), '沒察覺踩到沒中 ' + t0.k);
    P.hp = mh; P.fat = 20; P.poison = 0;

    // 自己一步一步走比點地面自動走容易察覺（×1.5；V2-AB）：提燈、靈覺 10，各判 400 次（應約 0.675 對 0.45）
    const tk = trapK(F1.traps[1]), rate = (a) => { let n = 0; for (let i = 0; i < 400; i++) { st1.tr[1] = 0; OB[tk] = 0; P.prof.tanyou = { lv: 0, xp: 0 }; P.attr.ling = 10; P.lights = { lantern: { add: 2, until: S.t + 9999 } }; const q = near(tk); P.x = q[0]; P.y = q[1]; dunSee(); auto = a; roomStepped(); auto = null; if (st1.tr[1] === 2) n++; } return n / 400; };
    out.careful = [rate(null), rate({ path: [] })]; st1.tr[1] = 0; OB[tk] = 0;
    ok(out.careful[0] > 0.5625 && out.careful[1] < 0.5625, '自己走沒有比自動走容易察覺陷阱 ' + out.careful);

    // 5. 察覺：走到 2 格內就判，察覺了畫在地上、擋路、撞上去出選單；拆成功與失敗都會遇到
    const t1 = F1.traps[1], k1 = trapK(t1), x1 = k1 % MW, y1 = (k1 / MW) | 0;
    P.attr.ling = 40; P.prof.tanyou = { lv: 100, xp: 0 };   // 察覺率封頂 0.95
    let spotted = false;
    for (let i = 0; i < 20 && !spotted; i++) { st1.tr[1] = 0; OB[k1] = 0; const n = near(k1); P.x = n[0]; P.y = n[1]; dunSee(); roomStepped(); spotted = st1.tr[1] === 2; }
    ok(spotted && OB[k1] === O['TRAP_' + t1.k.toUpperCase()] && !passable(x1, y1) && passable(x1, y1, { k: 'mon' }), '察覺了沒畫在地上，或擋到怪');
    tryMove(x1 - P.x, y1 - P.y);
    ok(HEAD && K(P.x, P.y) !== k1 && hmEl.textContent.includes('拆') && hmEl.textContent.includes('90%'), '撞上察覺的陷阱沒出拆除選單');   // 物件旁的小選單（act.js）
    out.trapMenu = hmEl.textContent.slice(0, 120); headClose();
    let okDis = 0, failDis = 0;
    for (let i = 0; i < 60 && !(okDis && failDis); i++) {
      st1.tr[1] = 2; OB[k1] = O['TRAP_' + t1.k.toUpperCase()]; P.prof.tanyou = { lv: 0, xp: 0 }; P.hp = mh; P.fat = 20; lightAdd('lantern', 2, 240);
      const t = S.t; trapPrompt(k1); pickOpt(0);
      ok(S.t >= t + 15 && st1.tr[1] === 3 && OB[k1] === 0, '拆完陷阱沒消失或沒花時間');
      if (P.hp === mh && P.fat <= 21) okDis++; else failDis++;
    }
    ok(okDis && failDis, `拆除沒有成功、失敗兩種結果 ${okDis}/${failDis}`);
    P.attr.ling = 10; P.prof.tanyou = { lv: 0, xp: 0 }; P.hp = mh; P.fat = 20; P.poison = 0;

    // 6. 事件：本層這件照選項做，做過不能再做；另外驗滲水、舊營火、撿骨人
    const ev = evRoom(F1), ek = roomK(ev), en = near(ek);
    P.x = en[0]; P.y = en[1]; const ev0 = ev.d.id;
    tryMove(ek % MW - P.x, ((ek / MW) | 0) - P.y);
    ok(PANEL && panelEl.textContent.includes(EVS[ev0].title), '撞上事件物件沒開面板');
    const opt = EV[ev0].opts.find(o => o !== 'leave');
    ok(panelEl.textContent.includes(EVS[ev0].opts[opt][0]), '事件面板沒有選項');
    PANEL.on.c.call(PANEL, opt); renderPanel();
    ok(st1.ev === 1 && PANEL && panelEl.textContent.includes('離開'), '事件選了沒做完 ' + ev0); closePanel();
    if (ev0 !== 'picker' && ev0 !== 'pack') { tryMove(ek % MW - P.x, ((ek / MW) | 0) - P.y); ok(!PANEL && S.log.at(-1).t === SHL_DATA.DUN_STR.desc.eventDone, '事件做過還能再做'); }
    calm(); S.dun.esc = 0;
    const tryEv = (id, o) => { st1.ev = 0; st1.met = 0; ev.d.id = id; dunRebuild(); P.x = en[0]; P.y = en[1]; dunObj(ek, OB[ek]); PANEL.on.c.call(PANEL, o); closePanel(); };
    P.fat = 30; tryEv('seep', 'drink'); ok(P.fat === 25 && st1.ev === 1, '喝滲水沒有疲累 −5');
    const w0 = countItem('wood'); tryEv('oldfire', 'dig'); ok(countItem('wood') === w0 + 2, '翻舊營火沒拿到柴 ×2');
    st1.ev = 0; ev.d.id = 'seep'; dunRebuild(); dunObj(ek, OB[ek]); PANEL.on.c.call(PANEL, 'leave'); closePanel(); ok(st1.ev === 0, '不喝也算做過了');
    tryEv('picker', 'take'); ok(S.dun.esc === 1 && OB[ek] === 0, '帶撿骨人沒記上');
    const sense = dunSense({ mon: 'wolf', elite: 0 }); S.dun.esc = 0; ok(dunSense({ mon: 'wolf', elite: 0 }) === sense - 1, '帶著撿骨人怪沒早一格發現'); S.dun.esc = 1;
    ev.d.id = ev0;

    // 7. 採集點：挖得到東西，挖空就沒了
    const gr = gRoom(F1), gk = roomK(gr), gn = near(gk), item = gr.d.item, c0 = countItem(item), left = st1.g;
    P.x = gn[0]; P.y = gn[1]; let tg = S.t;
    dunObj(gk, OB[gk]); ok(!PANEL && !HEAD, '採集點不該出選單（撞上去直接挖）');
    ok(countItem(item) > c0 && st1.g === left - 1 && S.t >= tg + 120, '挖了沒拿到東西或沒花 2 小時');
    while (st1.g > 0) dunObj(gk, OB[gk]);
    ok(OVAR[gk] === 1, '挖空的採集點沒換樣子'); const g2 = countItem(item); dunObj(gk, OB[gk]); ok(countItem(item) === g2, '挖空了還能挖');

    // 8. 存讀檔：察覺的陷阱、做過的事件、挖空的採集點都還在（第二個陷阱改回察覺了沒拆）
    st1.tr[1] = 2; OB[k1] = O['TRAP_' + t1.k.toUpperCase()]; st1.ev = 1;
    const sv = serialize(); newGame(); ok(loadState(sv) && S.map === 'guyao1', '讀檔沒回地城');
    ok(OB[k1] === O['TRAP_' + t1.k.toUpperCase()] && dst(1).tr[0] === 3 && dst(1).ev === 1 && OVAR[gk] === 1 && S.dun.esc === 1, '讀檔後陷阱、事件、採集點狀態不見');
    calm();

    // 9. 回程卷軸：被碰上就斷、卷軸還在；讀完 2 步（10 分鐘）回到窯口外，撿骨人給謝禮
    const foe = dunFoe('wolf', near(K(P.x, P.y)) || [P.x + 1, P.y], 1); foe.aw = 1;
    useItem(P.inv.findIndex(i => i.id === 'scroll_back'));
    ok(S.map === 'guyao1' && countItem('scroll_back') === 2, '被碰上卷軸沒斷或被扣了');
    foe.dead = 1; const g0 = P.gold, ts = S.t;
    useItem(P.inv.findIndex(i => i.id === 'scroll_back'));
    ok(S.map === 'wild' && P.x === GY_MOUTH[0] && P.y === GY_MOUTH[1] + 1 && countItem('scroll_back') === 1 && S.t === ts + 10, '讀完卷軸沒回窯口外 ' + (S.t - ts));
    ok(P.gold >= g0 + 8 && !S.dun.esc, '撿骨人帶出來沒給謝禮');

    // 10. 引歸咒：地城外唸不了；地城裡唸一個小時回到窯口外
    P.spells.push('yingui'); P.qi = 200;
    ok(spellWhy('yingui').includes('只能在地城裡'), '地城外也能唸引歸咒');
    enter(); calm(); castSpell('yingui');
    ok(S.map === 'wild' && P.x === GY_MOUTH[0] && P.y === GY_MOUTH[1] + 1, '引歸咒沒回窯口外');

    // 11. 休息房（第二層五成）：找一輪有的，歇腳扣疲累
    let found = false;
    for (let d = 0; d < 12 && !found; d++) {
      S.t += 1440; enter(); calm(); const dn = cellXY(dunLayout(1).down); P.x = dn[0]; P.y = dn[1]; dunStairs(2); calm();
      const F2 = dunLayout(2);
      if (F2.rest) {
        found = true; const hk = roomK({ x: F2.rest[0], y: F2.rest[1] }), hn = near(hk); P.x = hn[0]; P.y = hn[1];
        ok(dunInRest(), '站在休息房裡卻不算'); P.fat = 50; const th = S.t;
        dunObj(hk, OB[hk]); ok(HEAD && hmEl.textContent.includes('歇腳') && hmEl.textContent.includes('生火') && hmEl.textContent.includes('睡'), '舊火塘選單不對');
        pickOpt(0); ok(S.t === th + 60 && P.fat < 43, '歇腳沒扣疲累 ' + P.fat);
        addItem('wood', 2); addItem('tinder', 1); dunObj(hk, OB[hk]); pickOpt(1); ok(fireNear(P.x, P.y), '舊火塘生不了火 ' + S.log.slice(-3).map(l => l.t).join('|'));
        // 睡：照舊版 DUN_REST 睡 8 小時、有火疲累 −50（V2-AB；原本照露宿睡到 05:00）
        calm(); P.fat = 80; P.sat = 80; const ts = S.t; dunObj(hk, OB[hk]); pickOpt(2); out.dunSleep = { h: (S.t - ts) / 60, fat: Math.round(P.fat) };
        ok(out.dunSleep.h === 8 && out.dunSleep.fat === 30, '地城營地睡覺不是 8 小時、疲累 −50 ' + JSON.stringify(out.dunSleep));
      }
      dunStairs(1); P.x = cellXY(dunLayout(1).up)[0]; P.y = cellXY(dunLayout(1).up)[1]; dunOut();
    }
    ok(found, '12 輪都沒有休息房');
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  console.log(r.fail.length ? 'FAIL\n' + r.fail.join('\n') : 'PASS');
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  await b.close();
  if (r.fail.length || errs.length) process.exit(1);
})();
