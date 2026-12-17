// V2-9A 博戲的底：三種純運氣的玩法各用固定種子模擬一萬局（回收落在 85–95%）、骰寶各押法逐格列舉、
// 灰窯客棧的骰寶桌（傍晚才開、搖盅的人、提示列寫「可以玩」、塞骰子結算、銀兩不夠、收攤上限、大贏傳聞、記錄、角色面板與說明頁）、
// 鬼市骰坊的搖錢匣改走共用面板（規則、累積獎照舊）、別的場子的機台累積獎各算各的、聚賭的判斷、存讀檔。截圖到 LOGDIR 或 /tmp/v2boxi
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = (process.env.LOGDIR || '/tmp') + '/v2boxi'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (n) => { await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}/${n}.png` }); };

  // 1. 機率：骰寶逐格列舉；三種純運氣的玩法各一萬局（固定種子）
  const sim = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    S.seed = 20261217; RCO.clear();   // 賽馬的賠率照存檔種子：固定下來
    const D = []; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) D.push([a, b, c]);
    out.sb = {}; for (const pk of SB_PICKS) { out.sb[pk] = D.reduce((s, d) => s + sbRet(d, pk), 0) / 216; ok(out.sb[pk] >= 0.85 && out.sb[pk] <= 0.95, `骰寶押${sbName(pk)}回收 ${out.sb[pk]}`); }
    // 骰寶一萬局：每局隨機挑一種押法押 1 兩
    let r = rcRng(9001), bet = 0, ret = 0;
    for (let n = 0; n < 10000; n++) { window.BOXI_FIX = [[0, 0, 0].map(() => 1 + Math.floor(r() * 6))]; const pk = SB_PICKS[Math.floor(r() * SB_PICKS.length)]; ret += BX.G.sicbo.play({ pick: pk, bet: 1 }).ret; bet++; }
    out.sicbo = ret / bet;
    // 拉霸（別的場子的機台）一萬拉：輪帶照骰坊、累積獎照這一台自己的
    r = rcRng(9002); const st = {}; bet = 0; ret = 0;
    for (let n = 0; n < 10000; n++) { if (n % 150 === 149) st.potD--; window.CAS_REELS = [[0, 1, 2].map(() => SHL_SLOT.sym(SL.reel, r()))]; ret += BX.G.slot.play({ s: BX.S.zx_race_slot, st, bet: 1 }).ret; bet++; }   // 一天約一百五十拉：每隔這麼多拉過一天
    out.slot = ret / bet;
    // 賽馬一萬注：每場六匹各押 1 兩（獨贏、位置各一萬注）；真的跑用另一個種子
    let bw = 0, rw = 0, bp = 0, rp = 0;
    for (let k = 0; bw < 10000; k++) { const o = rcOdds(k), s0 = rcRun(rcField(k).map(i => RC_H[i]), rcMud(k), rcRng(77000 + k)); bw += 6; rw += o.win[s0.order[0]]; bp += 6; rp += o.place[s0.order[0]] + o.place[s0.order[1]]; }
    out.race = [rw / bw, rp / bp];
    for (const [n, v] of [['骰寶', out.sicbo], ['拉霸', out.slot], ['賽馬獨贏', out.race[0]], ['賽馬位置', out.race[1]]]) ok(v >= 0.85 && v <= 0.95, `${n}一萬局回收 ${(v * 100).toFixed(2)}% 不在 85–95%`);
    delete window.BOXI_FIX; delete window.CAS_REELS;
    return { fail, out };
  });

  // 2. 灰窯客棧的骰寶桌
  const r2 = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (h, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); };
    P.gold = 300; P.x = 100; P.y = 17; P._path = null;
    at(15); mapTick({});
    ok(OB[K(100, 18)] === O.BX_SBT && OB[K(101, 18)] === O.WIDE, '客棧裡沒有骰寶桌');
    ok(!S.ents.some(e => e.def === 'hy_sbman'), '下午搖盅的人就在');
    out.h15 = hintLine(objHint(K(101, 18))); ok(/17–24 點才開/.test(out.h15) && objHint(K(100, 18)).off, '還沒開桌提示列沒寫幾點開 ' + out.h15);
    at(18); mapTick({});
    ok(S.ents.some(e => e.def === 'hy_sbman' && !e.dead), '傍晚搖盅的人沒來');
    out.h18 = hintLine(objHint(K(100, 18))); ok(/玩骰寶/.test(out.h18) && /可以玩/.test(out.h18), '開桌了提示列沒寫可以玩 ' + out.h18);
    ODEF[O.BX_SBT].use(100, 18); ok(PANEL && PANEL.boxi && PANEL.boxi.g === 'sicbo', '撞骰寶桌沒開面板');
    ok(panelEl.textContent.includes('大小通殺'), '第一次玩面板上沒寫規則');
    // 塞骰子：大中了 1.9 倍、圍骰大小通殺、任一圍骰、指定圍骰、點數
    const cases = [['big', [4, 5, 6], 19], ['small', [1, 2, 3], 19], ['big', [5, 5, 5], 0], ['any3', [2, 2, 2], 320], ['t3', [3, 3, 3], 1910], ['t3', [2, 2, 2], 0], ['s9', [2, 3, 4], 80], ['s4', [1, 1, 2], 630]];
    for (const [pk, d, want] of cases) { const s = bxSt('hy_inn_sb'); s.net = 0; const g0 = P.gold, t0 = S.t; window.BOXI_FIX = [d]; const r = boxiPlay('hy_inn_sb', 'sicbo', pk, 10);
      ok(r && r.ret === want && Math.abs(P.gold - (g0 - 10 + want)) < 0.01 && S.t - t0 === 10, `押${sbName(pk)}開 ${d} 該拿回 ${want}：${r && r.ret}` ); }
    const R = S.boxi.st.sicbo; out.rec = R; ok(R.n === cases.length && R.w === 6, '骰寶記錄不對 ' + JSON.stringify(R));
    ok(S.npc.heard.some(h => /老窯客棧的骰寶上一把贏了/.test(h.text)), '大贏沒傳出去');
    // 面板：Enter 開一局，結果寫在面板上
    S.boxi.site.hy_inn_sb.net = 0; closePanel(); ODEF[O.BX_SBT].use(100, 18); BXA.pick = 'small'; BXA.bet = 5; window.BOXI_FIX = [[1, 1, 2]];
    PANEL.key('Enter'); renderPanel(); ok(/開 1・1・2/.test(panelEl.textContent) && /再來一局/.test(panelEl.textContent), '按 Enter 沒開局或沒寫結果');
    // 銀兩不夠、注太大、收攤
    const g0 = P.gold; P.gold = 3; ok(boxiPlay('hy_inn_sb', 'sicbo', 'big', 5) === null && S.log.slice(-1)[0].t === '銀兩不夠。', '銀兩不夠沒擋');
    P.gold = g0; ok(boxiPlay('hy_inn_sb', 'sicbo', 'big', 50) === null && /押 1–20 兩/.test(S.log.slice(-1)[0].t), '注太大沒擋');
    bxSt('hy_inn_sb').net = 120; ok(/莊家今天收攤/.test(boxiWhy('hy_inn_sb', 'sicbo', 1)) && boxiPlay('hy_inn_sb', 'sicbo', 'big', 1) === null, '贏到上限沒收攤');
    ok(/莊家今天收攤/.test(hintLine(objHint(K(100, 18)))), '收攤了提示列沒寫');
    at(18, Math.floor(S.t / 1440) + 1); ok(!boxiWhy('hy_inn_sb', 'sicbo', 1), '隔天沒重新開桌');
    // 半夜收桌
    at(1); mapTick({}); ok(!S.ents.some(e => e.def === 'hy_sbman') && /才開/.test(boxiWhy('hy_inn_sb', 'sicbo')), '半夜還開著');
    // 角色面板一行、說明頁
    closePanel(); charPanel(); ok(/博戲/.test(panelEl.innerHTML) && /淨/.test(panelEl.innerHTML), '角色面板沒有博戲那一行'); closePanel();
    ok(helpPages().some(pg => pg[0] === '博戲'), '說明頁沒有博戲');
    // 聚賭的判斷：鎮上街頭算、客棧的桌邊不算、鎮外不算
    ok(boxiIllegal(84, 30) && !boxiIllegal(99, 17) && !boxiIllegal(30, 60), '聚賭的判斷不對');
    return { fail, out };
  });
  await p.evaluate(() => { closePanel(); S.t = Math.floor(S.t / 1440) * 1440 + 19 * 60; P.x = 100; P.y = 17; mapTick({}); bxSt('hy_inn_sb').net = 0; endTurn(); UI.refresh(); });
  await shot('客棧骰寶桌');

  // 3. 鬼市骰坊的搖錢匣走共用面板；跑馬場那一台累積獎各算各的
  const r3 = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    P.gold = 300; S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 21 * 60; SHL_TIME._force({ wx: 'clear' });
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); S.t = Math.floor(S.t / 1440) * 1440 + 21 * 60; while (raidAt(nightOf(S.t)) !== null) S.t += 1440;
    blk().intro = 2; dyTick(); dyMapSync(); MAPS.guandao.tick({});
    P.x = 10; P.y = 63; interactObj(10, 62);
    ok(PANEL && PANEL.boxi && PANEL.boxi.s === 'gm_dice' && PANEL.boxi.g === 'slot', '撞搖錢匣沒開共用面板');
    const c = casX(), sn = c.sn, pot = c.pot; window.CAS_REELS = [['dijiang', 'dijiang', 'dijiang']]; const g0 = P.gold;
    PANEL.on.go(); ok(c.sn === sn + 1 && P.gold === g0 + 79 && Math.abs(c.pot - (pot + SL.pot.add)) < 0.001 && BXA.res && BXA.res.out.r[0] === 'dijiang', '面板拉一把不照骰坊的規則');
    ok(S.boxi.st.slot && S.boxi.st.slot.n === 1 && S.boxi.st.slot.net === 79, '搖錢匣沒記進博戲記錄');
    out.hint = hintLine(objHint(K(11, 62))); ok(/拉搖錢匣/.test(out.hint) && /一拉 1 兩/.test(out.hint), '搖錢匣的提示列不對 ' + out.hint);
    casPanelSlot(2); ok(PANEL && PANEL.boxi && BXA.v === 2, '舊的開法沒接到共用面板');
    // 跑馬場那一台
    closePanel(); gotoMap('zhenxi', 92, 24); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 11 * 60;
    const st = bxSt('zx_race_slot'); window.CAS_REELS = [['fei', 'fei', 'fei']]; const pot0 = c.pot;
    const r = boxiPlay('zx_race_slot', 'slot', null, 1); ok(r && r.out.jp && r.ret === Math.floor(SL.pot.base + SL.pot.add) && st.pot === SL.pot.base && c.pot === pot0, '跑馬場的機台累積獎跟骰坊混在一起 ' + JSON.stringify([r, st.pot, c.pot, pot0]));
    ok(OB[K(...RC_SLOT)] === O.SLOTM && /拉搖錢匣/.test(hintLine(objHint(K(...RC_SLOT)))), '跑馬場沒有機台');
    S.t = Math.floor(S.t / 1440) * 1440 + 20 * 60; ok(/才開/.test(boxiWhy('zx_race_slot', 'slot', 1)), '跑馬場的機台晚上還能拉');
    delete window.CAS_REELS;
    // 存讀檔：缺了補
    save(); loadState(localStorage.getItem(SAVE_KEY)); ok(S.boxi && S.boxi.st.sicbo && S.boxi.st.slot.n >= 1, '讀檔後博戲記錄不見了');
    delete S.boxi; ok(bxS().st && bxS().site && bxS().seen && rcS().bets, '舊存檔沒有 S.boxi 補不起來');
    return { fail, out };
  });
  await p.evaluate(() => { closePanel(); gotoMap('wild', 100, 17); S.t = Math.floor(S.t / 1440) * 1440 + 19 * 60; SHL_TIME._force({ wx: 'clear' }); mapTick({}); window.CAS_ANIM = true; P.gold = 100; ODEF[O.BX_SBT].use(100, 18); BXA.pick = 'big'; BXA.bet = 5; window.BOXI_FIX = [[2, 5, 6]]; PANEL.on.go(); renderPanel(); });
  await p.waitForTimeout(600); await shot('骰寶搖盅');
  await p.waitForTimeout(2200); await shot('骰寶開盅');
  const fail = [].concat(sim.fail, r2.fail, r3.fail, errs);
  console.log(JSON.stringify({ sicbo: (sim.out.sicbo * 100).toFixed(2) + '%', slot: (sim.out.slot * 100).toFixed(2) + '%', race: sim.out.race.map(x => (x * 100).toFixed(2) + '%'),
    sb: Object.fromEntries(Object.entries(sim.out.sb).map(([k, v]) => [k, (v * 100).toFixed(1)])), h15: r2.out.h15, h18: r2.out.h18, rec: r2.out.rec }));
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'boxi ok'); process.exitCode = fail.length ? 1 : 0;
  await b.close();
})();
