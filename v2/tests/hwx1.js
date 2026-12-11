// 海內・海外（V2-UF）地城：千機試煉塔（奇肱國）五層、廢料井（三身國）三層與兩個結局、委託、存讀檔
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const peace = () => { closePanel(); headClose(); S.over = 0; S.arrest = null; P.wanted = 0; P.hp = maxHp(); P.fat = 0; P.sat = 90; };
    const npc = (id) => S.ents.find(e => e.def === id && !e.dead);
    const btn = (e, act) => { let o = []; for (const f of WK_TALK) o = o.concat(f(e) || []); return o.find(x => x.act === act); };
    const say = (e, act) => { const c = { line: '' }; WK_ON[act].call(c, e); return c.line; };
    peace(); S.t = 9 * 1440 + 600; P.gold = 500;
    gotoMap('qigong', 66, 25); peace();
    // 1. 塔在總閣旁邊；沒鑰匙鎖著
    ok(OB[K(66, 23)] === O.HWX_TOWER && OB[K(69, 24)] === O.HWX_BOARD, '塔或銅榜沒擺上');
    ok(ODEF[O.HWX_TOWER].hint().off, '沒鑰匙塔門該鎖著');
    // 2. 閣主給委託與鑰匙
    const boss = npc('qg_boss'); ok(boss && btn(boss, 'hwx_tq'), '閣主沒有試煉塔的按鈕');
    out.tq = say(boss, 'hwx_tq'); ok(hwxS().key && hwxQ('tower') && hwxQ('tower').status === 'active', '委託沒接到');
    ok(!ODEF[O.HWX_TOWER].hint().off, '有鑰匙還鎖著');
    // 3. 一層：推銅塊、解開
    hwxTEnter(); peace(); ok(mapId() === 'hwx_t1', '進不了塔 ' + mapId());
    ok(/視野 12/.test(lightTags ? lightTags() : ''), '塔裡該是亮的：' + (lightTags && lightTags()));
    const st1 = hwxTSt(1), b0 = st1.blk[0].slice(); P.x = b0[0] - 1; P.y = b0[1]; ODEF[O.HWX_BLOCK].use(b0[0], b0[1], K(b0[0], b0[1]));
    ok(st1.blk[0][0] === b0[0] + 1 && OB[K(b0[0] + 1, b0[1])] === O.HWX_BLOCK, '銅塊推不動');
    window.HWX_FORCE = { grade: 2 }; hwxSolve(1);
    ok(hwxAt(1, 'G').every(([x, y]) => !OB[K(x, y)]) && hwxAt(1, 'g').every(([x, y]) => OB[K(x, y)] === O.HWX_IDLE) && !hwxGuardsUp(), '一層解得漂亮：閘該開、守關的該停擺');
    // 4. 二層：踩錯地磚會響警報；解得還行 → 守關的弱一截；打倒才上得去
    hwxTGo(2, 'D'); peace(); ok(mapId() === 'hwx_t2', '上不了二層');
    const st2 = hwxTSt(2), hp0 = P.hp, bad = hwxAt(2, '1')[0]; P.x = bad[0]; P.y = bad[1]; hwxTileStep();
    ok(st2.alarm === 1 && P.hp < hp0, '踩錯沒警報');
    window.HWX_FORCE = { grade: 1 }; hwxSolve(2);
    const g2 = S.ents.filter(e => e.hwxG && !e.dead); ok(g2.length === 2 && g2.every(e => e.mhp === Math.round(FOE[e.mon].hp * 0.6)), '解得還行：兩隻、六成血 ' + g2.map(e => e.mon + e.mhp));
    const up2 = hwxAt(2, 'U')[0]; P.x = up2[0]; P.y = up2[1]; hwxTStepped(); ok(!PANEL, '守關的還站著不該上得去');
    for (const e of g2) killEnt(e, P); ok(!hwxGuardsUp(), '守關的沒倒');
    // 5. 三層：齒輪台有解（窮舉）、解開後斷橋接上
    hwxTGo(3, 'D'); peace(); const C = HWX_TC.gear, cells = []; C.g.forEach((r, y) => [...r].forEach((c, x) => { if (c === '.') cells.push([x, y]); }));
    const parts = []; for (const k in C.inv) for (let i = 0; i < C.inv[k]; i++) parts.push(k); let sol = null;
    const rec = (i, rows, used) => { if (sol) return; if (i === parts.length) { if (qgEval(rows, C.want, C.inv) === 'ok') sol = rows.slice(); return; }
      for (let j = 0; j < cells.length; j++) { if (used & (1 << j)) continue; const [x, y] = cells[j]; const rr = rows.slice(); rr[y] = rr[y].slice(0, x) + parts[i] + rr[y].slice(x + 1); rec(i + 1, rr, used | (1 << j)); } };
    rec(0, C.g.slice(), 0); ok(sol, '斷橋的齒輪台沒有解');
    window.HWX_FORCE = { grade: 0 }; hwxSolve(3); const X = hwxAt(3, 'X')[0];
    ok(GR[K(X[0], X[1])] === G.HWX_BRIDGE && !OB[K(X[0], X[1])], '斷橋沒接上');
    ok(S.ents.filter(e => e.hwxG && !e.dead).length === 3, '解得難看該多一隻守關的');
    for (const e of S.ents.filter(e => e.hwxG && !e.dead)) killEnt(e, P);
    // 6. 四層：學徒在門廳；扳銅鏡讓光落到受光座（四次以內 → 漂亮）
    window.HWX_FORCE = null; hwxTGo(4, 'D'); peace(); const ap = npc('hwx_appr'); ok(ap, '四層沒有學徒');
    if (ap) { say(ap, 'hwx_appr'); ok(hwxS().appr && !npc('hwx_appr'), '學徒帶不下去'); }
    const st4 = hwxTSt(4), M = HWX_MIRS[4]; let best = null;
    for (let s = 0; s < (1 << M.length); s++) { st4.mir = M.map((_, i) => (s >> i) & 1); if (hwxBeam(4).hit) { const d = M.filter((_, i) => ((s ^ HWX_TC.mir0) >> i) & 1).length; if (!best || d < best.d) best = { s, d }; } }
    st4.mir = M.map((_, i) => (HWX_TC.mir0 >> i) & 1); ok(best && best.d <= HWX_TC.mirPar, '銅鏡沒有四次以內的解 ' + JSON.stringify(best));
    if (best) M.forEach(([x, y], i) => { if (((best.s ^ HWX_TC.mir0) >> i) & 1) ODEF[O.HWX_MIRROR].use(x, y, K(x, y)); });
    ok(st4.done && st4.grade === 2, '銅鏡解了沒算漂亮 ' + JSON.stringify([st4.done, st4.grade, st4.flips]));
    // 7. 五層：千機鎖。扳錯挨打；照亮的那個在空檔扳，四個都扳下來就停、開箱
    hwxTGo(5, 'D'); peace(); const st5 = hwxTSt(5), V = hwxAt(5, 'V'); P.x = V[0][0] + 1; P.y = V[0][1] + 1;
    const wrong = V[st5.order[1]]; let hp1 = P.hp; ODEF[O.HWX_LEVER].use(wrong[0], wrong[1]); ok(P.hp < hp1 && st5.pulled === 0, '扳錯沒挨打');
    let guard = 0, hits = 0;
    while (!st5.done && guard++ < 400) {
      peace(); const ph = hwxLockPh(st5);
      if (ph === 'gap') { const v = V[st5.order[st5.pulled]]; P.x = v[0]; P.y = v[1] + 1; ODEF[O.HWX_LEVER].use(v[0], v[1]); }
      else { const sp = [[P.x, P.y], [P.x + 1, P.y], [P.x, P.y + 1], [P.x - 1, P.y], [P.x + 1, P.y + 1]].find(([x, y]) => passable(x, y) && !hwxStruck(st5, x, y)); if (sp) { P.x = sp[0]; P.y = sp[1]; } }
      hp1 = P.hp; hwxLockTick(); if (P.hp < hp1) hits++;
    }
    ok(st5.done, '千機鎖停不下來');
    out.lockHits = hits; ok(hits === 0, '躲開紅格還被打 ' + hits);
    const Cc = hwxAt(5, 'C')[0], ck = K(Cc[0], Cc[1]); ok(OB[ck] === O.CHEST && S.cont[ck].items.some(i => i.id === 'hwx_cog') && S.cont[ck].items.some(i => i.id === 'hwx_blue'), '千機鎖的箱子不對');
    ok(hwxQ('tower').status === 'done', '委託沒達成');
    // 8. 出塔、交委託；銅榜上有你
    hwxTOut(); peace(); ok(mapId() === 'qigong', '出不了塔'); const g0 = P.gold; say(npc('qg_boss'), 'hwx_tq');
    ok(P.gold === g0 + 70 && countItem('hwx_badge') === 1 && hwxS().badge, '交委託不對 ' + (P.gold - g0));
    ok(hwxBoardRows().some(r => r.me && r.fl === 5), '銅榜上沒有你');
    // 9. 下一旬重擺
    S.t += 10 * 1440; ok(hwxTReset() && !hwxTw().best && !hwxTw().f[5], '新的一旬沒重擺');

    // ---------- 廢料井 ----------
    gotoMap('sanshen', 24, 32); peace();
    ok(OB[K(24, 30)] === O.HWX_WELL, '井沒擺上');
    const smith = npc('ss3_smith'), old = npc('ss3_old'); ok(smith && old && btn(smith, 'hwx_wq') && btn(old, 'hwx_wq'), '老鉤、老鍾沒有井底的按鈕');
    say(smith, 'hwx_wq'); say(old, 'hwx_wq'); ok(hwxQ('wkill') && hwxQ('wrest') && countItem('hwx_wrap') === 2, '兩邊的委託沒接到');
    hwwEnter(); peace(); ok(mapId() === 'hwx_w1' && S.ents.some(e => e.k === 'mon' && !e.dead), '下不了井或井裡沒東西');
    // 動靜：碎瓷上響、滿了整層醒
    const t = hwwSt(); t.n = 0; hwwNoise(HWW_N.max, '測試'); ok(t.n === HWW_N.after && t.wake === 1, '動靜滿了沒醒');
    ok(/動靜/.test(stirTags()), '狀態列沒有動靜條');
    // 拼起來：打散一隻，散件爬去拼
    const mons = S.ents.filter(e => e.k === 'mon' && !e.dead && HWW_ASM.has(e.mon));
    if (mons.length >= 2) { const a = mons[0], c = mons[1]; killEnt(a, P); const bits = S.ents.find(e => e.hwxBits && !e.dead); ok(bits, '打散沒有散件');
      if (bits) { bits.x = c.x + 1; bits.y = c.y; if (!passable(bits.x, bits.y)) bits.x = c.x - 1; dunMonTurn(bits); ok(c.mon === 'hwx_heap', '散件沒拼上去 ' + c.mon); } }
    // 一層的聲音：拿扣子
    const F1 = hwwLayout(1); if (F1.voice) { const [vx, vy] = cellXY(F1.voice), vk = K(vx + 1, vy - 1); ok(OB[vk] === O.HWX_VOICE, '一層沒有還會說話的'); }
    hwwGo(2, 'up'); peace(); const F2 = hwwLayout(2); ok(F2.voice, '二層沒有還會說話的');
    // 照面板的「收下」做（UI.choice 的第一個）
    { const [vx, vy] = cellXY(F2.voice), vk = K(vx + 1, vy - 1); const C0 = UI.choice; UI.choice = (t1, b1, o) => o[0][1](); ODEF[O.HWX_VOICE].use(vx + 1, vy - 1, vk); UI.choice = C0; }
    ok(hwwSt().name === 1 && countItem('hwx_letter') === 1, '二層的信、名字沒拿到');
    hwwGo(3, 'up'); peace(); const F3 = hwwLayout(3), [bx, by] = cellXY(F3.bossAt); ok(OB[K(bx, by - 1)] === O.HWX_FIRSTO, '井底沒有第一個換的人');
    // 結局一：叫名字、讓他歇著
    const save0 = JSON.stringify(S.hwx), q0 = JSON.stringify(S.quests), inv0 = JSON.stringify(P.inv);
    hwwRest(K(bx, by - 1)); ok(hwwSt().end === 'rest' && hwxQ('wrest').status === 'done' && countItem('hwx_notes') === 1, '歇著的結局不對');
    hwwOut(); peace(); const g1 = P.gold; say(npc('ss3_old'), 'hwx_wq'); ok(P.gold === g1 + 30, '老鍾沒付錢');
    const l1 = say(npc('ss3_smith'), 'hwx_wq'); ok(hwxQ('wkill') === undefined && /歇著/.test(l1), '老鉤那邊的委託該落空：' + l1);
    let lordRest = ''; for (let i = 0; i < 30 && !/季鳴|名字/.test(lordRest); i++) lordRest = talkLine(npc('ss3_lord')); ok(/季鳴|名字/.test(lordRest), '樓主沒說歇著的話：' + lordRest);
    out.lordRest = lordRest;
    // 讀書：樓主的筆記進見聞
    const ni = P.inv.findIndex(i => i.id === 'hwx_notes'); useItem(ni); ok(jwCx().includes('c_hwx_lord'), '筆記沒進見聞');
    // 結局二：回到打之前、動手打倒
    S.hwx = JSON.parse(save0); S.quests = JSON.parse(q0); P.inv = JSON.parse(inv0); HWWF[3] = null; delete S.maps.hwx_w3;
    gotoMap('hwx_w3', ...cellXY(F3.up)); peace(); hwwBossWake('測試'); const fb = S.ents.find(e => e.mon === 'hwx_first' && !e.dead); ok(fb && fb.clear === 'hwx_well', '打的結局沒生出頭目');
    if (fb) killEnt(fb, P); ok(hwwSt().end === 'kill' && hwxQ('wkill').status === 'done', '打倒的結局不對');
    hwwOut(); peace(); const g2b = P.gold; say(npc('ss3_smith'), 'hwx_wq'); ok(P.gold === g2b + 45, '老鉤沒付錢');
    let lordKill = ''; for (let i = 0; i < 30 && !/倒下|收拾/.test(lordKill); i++) lordKill = talkLine(npc('ss3_lord')); ok(/倒下|收拾/.test(lordKill), '樓主沒說打倒的話：' + lordKill);
    // 信交給啞姑
    const mute = npc('ss3_mute'); if (mute && countItem('hwx_letter')) { say(mute, 'hwx_give'); ok(!countItem('hwx_letter') && countItem('qg_jade'), '信交不出去'); }
    // 舊件護手
    P.inv = P.inv.filter(i => i.id !== 'hwx_oldpart'); addItem('hwx_oldpart', 2); P.gold = 100; say(npc('ss3_limb'), 'hwx_brace'); ok(countItem('hwx_brace') === 1, '肢娘打不出護手');
    // 說明頁接在現成那一頁
    const hp = helpPages(); ok(hp.filter(x => x[0] === '奇肱國').length === 1 && /試煉塔/.test(hp.find(x => x[0] === '奇肱國')[1]) && /廢料井/.test(hp.find(x => x[0] === '三身國')[1]), '說明頁沒接上');
    // 存檔
    gotoMap('hwx_w1', ...cellXY(hwwLayout(1).up)); peace(); out.at = [P.x, P.y]; save();
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); return { okk, map: mapId(), at: [P.x, P.y], end: S.hwx && S.hwx.well && S.hwx.well.end, badge: S.hwx && S.hwx.badge, wall: OB[K(0, 0)] === O.HWX_WWALL }; });
  if (!(r2.okk && r2.map === 'hwx_w1' && r2.at.join() === r.out.at.join() && r2.end === 'kill' && r2.badge && r2.wall)) r.fail.push('讀檔後不對 ' + JSON.stringify(r2));
  console.log(JSON.stringify(r.out)); console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs); console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'hwx1 ok'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
