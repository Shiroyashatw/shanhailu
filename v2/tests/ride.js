// V2-0B 騎術：熟練登記（行走組、舊存檔補 0、沒馬也有 rideLv）、每十點一檔的數字（rideFx：摔馬、上下馬、口哨、下場的馬）、
// 騎著趕路照路程長（原地來回一天有上限、走路不長）、摔馬長、下場跑完長；口哨與上馬時間照騎術；熟練頁說明欄寫「現在」；
// 驛丞、馬夫照騎術說話；說明頁；賽馬的 BOXI_FIX 人不在鎮西不拿。截圖到 LOGDIR
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = (process.env.LOGDIR || '/tmp') + '/v2ride'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (h, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); };
    const setLv = (lv) => { P.prof.qima = { lv, xp: 0 }; };
    P.gold = 500; at(9, 2);
    // 1. 登記、舊存檔、沒有馬
    ok(PROF.qima && PROF.qima.grp === 'xing' && SHL_DATA.PROFS.some(x => x.id === 'qima') && P.prof.qima, '騎術沒登記');
    const o0 = JSON.parse(serialize()); delete o0.player.prof.qima; delete o0.player.rd;
    ok(loadState(JSON.stringify(o0)) && P.prof.qima && P.prof.qima.lv === 0, '舊存檔沒補騎術');
    delete S.mount; ok(rideLv() === 0, '沒有馬 rideLv 不是 0'); S.mount = { own: 0 };
    // 2. 每十點一檔
    const f0 = rideFx(0), f5 = rideFx(50), fA = rideFx(100); out.fx = [f0, rideFx(25), f5, rideFx(75), fA];
    ok(f0.fall === MOUNT.fall && f0.on === MOUNT.onMins && f0.off === MOUNT.offMins && f0.whistle === MOUNT.whistle, '生手那一檔不是 MOUNT 的數字');
    ok(rideFx(25).on === 2 && f5.off === 0 && rideFx(75).whistle === 51 && rideFx(75).spd === 3 && f5.tmp < f0.tmp, '跟本事寫的對不上');
    ok(fA.fall === 0.05 && fA.on === 2 && fA.off === 0 && fA.whistle === 60 && fA.spd === 5 && fA.tmp === 0, '宗師那一檔不對');
    for (let lv = 10; lv <= 100; lv += 10) { const a = rideFx(lv - 10), c = rideFx(lv); ok(c.fall < a.fall && c.on <= a.on && c.whistle > a.whistle && c.spd >= a.spd, '第 ' + lv + ' 沒比前一檔好'); }
    ok(['qima_25', 'qima_50', 'qima_75'].every(id => SKT[id] && SKT[id].prof === 'qima'), '騎術的本事沒登記');
    // 3. 騎著趕路長：走 12 格長一段；原地來回一天到上限就停；走路不長
    gotoMap('wild', 60, 40); setLv(0); P.rd = null;
    const field = (() => { for (let y = 20; y < 75; y++) for (let x = 40; x < 90; x++) { let g = true; for (let i = 0; i <= 13; i++) if (!passable(x + i, y) || rideBlock(x + i, y) || entAt(x + i, y) || OB[K(x + i, y)]) g = false; if (g) return [x, y]; } return null; })();
    ok(field, '找不到空地');
    P.x = field[0]; P.y = field[1]; S.mount = { own: 1, n: '棗兒', map: 'wild', x: 0, y: 0, d: 0, ride: 1, tie: 0, acc: 0 };
    tryMove(0, 0); const x0 = P.prof.qima.xp; for (let i = 0; i < 13; i++) tryMove(1, 0);
    ok(P.prof.qima.xp > x0 && P.rd.n === RD_RIDE.xp, '騎了 13 格騎術沒長 ' + JSON.stringify(P.rd));
    for (let n = 0; n < 40; n++) { for (let i = 0; i < 13; i++) tryMove(-1, 0); for (let i = 0; i < 13; i++) tryMove(1, 0); P.hp = maxHp(); P.fat = 0; P.sat = 80; }
    ok(P.rd.n === RD_RIDE.cap, '原地來回沒到上限就停 ' + P.rd.n);
    const lv1 = P.prof.qima.lv, xp1 = P.prof.qima.xp; for (let i = 0; i < 13; i++) tryMove(-1, 0); ok(P.prof.qima.lv === lv1 && P.prof.qima.xp === xp1, '到上限還在長');
    out.dayLv = lv1;
    mountOff(); const xp2 = P.prof.qima.xp; P.rd.d = -1; for (let i = 0; i < 13; i++) tryMove(1, 0); ok(P.prof.qima.xp === xp2, '走路也長騎術');
    // 4. 上馬的分鐘、口哨多遠照騎術
    setLv(50); const M = S.mount; P.x = M.x; P.y = M.y - 1; if (!passable(P.x, P.y)) P.y = M.y + 1;
    let t0 = S.t; ok(mountOn() && S.t - t0 === rideFx(50).on, '騎術 50 上馬不是 2 分 ' + (S.t - t0));
    t0 = S.t; mountOff(); ok(S.t === t0, '騎術 50 下馬還花時間 ' + (S.t - t0)); setLv(0); mountOn(); t0 = S.t; mountOff(); ok(S.t - t0 === MOUNT.offMins, '生手下馬時間不對'); setLv(50);
    M.x = field[0] + 13; M.y = field[1]; P.x = field[0] - 25; P.y = field[1]; mountSync();
    setLv(0); ok(mtDist(M) > rideFx(0).whistle && !mountWhistle(), '生手口哨叫得到 ' + mtDist(M));
    setLv(100); ok(mtDist(M) <= rideFx(100).whistle && (mountWhistle() || /過不來/.test(S.log.slice(-1)[0].t)), '宗師口哨叫不到');
    // 5. 摔馬也長
    setLv(0); P.x = M.x; P.y = M.y - 1; if (!passable(P.x, P.y)) P.y = M.y + 1; mountOn(); const xf = P.prof.qima.xp; window.MT_FALL = 1; UI.flash(P); window.MT_FALL = 0;
    ok(!mountRiding() && P.prof.qima.xp > xf, '摔馬沒長騎術'); P.hp = maxHp();
    ok(/騎術 0/.test(TIPS.mount() ? '' : '騎術 0') && helpPages().some(pg => pg[0] === '馬與驛站' && /騎術/.test(pg[1])), '說明頁沒寫騎術');
    // 6. 下場的馬：騎術高跑得好
    const avg = (lv) => { setLv(lv); let s = 0; for (let n = 0; n < 300; n++) { const H = rcField(n * 7 + 3).slice(0, 5).map(i => RC_H[i]).concat([rdHorse('棗兒')]), st = rcRun(H, false, rcRng(500 + n), (i, x) => i === 5 && RC_AUTO.smart(x)); s += st.order.indexOf(5) + 1; } return s / 300; };
    out.avg = { lv0: avg(0), lv50: avg(50), lv100: avg(100) };
    ok(out.avg.lv0 > out.avg.lv50 && out.avg.lv50 > out.avg.lv100 && out.avg.lv0 - out.avg.lv100 > 1, '騎術高的馬沒跑得比較好 ' + JSON.stringify(out.avg));
    setLv(0); ok(Math.abs(avg(0) - out.avg.lv0) < 1e-9 && rdHorse().spd === RC_ME.spd, '生手的馬跟原本的不一樣');
    // 7. 跑馬場下場跑完長騎術
    gotoMap('zhenxi', RC_BOOTH[0], RC_BOOTH[1] + 1); at(11, day() + 1); mapTick({}); S.mount = { own: 1, n: '棗兒', map: 'zhenxi', x: P.x, y: P.y, d: 0, ride: 1 };
    setLv(0); window.BOXI_RIDE = 'smart'; ok(raceRide() && raceRide(), '下不了場'); delete window.BOXI_RIDE;
    ok(P.prof.qima.xp >= 5 || P.prof.qima.lv > 0, '下場跑完騎術沒長'); closePanel();
    // 8. 熟練頁：總覽有騎術、說明欄寫現在與下一檔
    setLv(34); ok(/騎術/.test(wbOverHTML({ tab: 'xing' })), '行走那一頁沒有騎術');
    const info = wbInfoOver({ sp: 'qima' }); ok(/現在/.test(info) && /摔馬 19%/.test(info) && /到 40/.test(info) && /摔馬 17%/.test(info), '說明欄沒寫現在多了什麼');
    ok(!/到 110/.test(wbInfoOver((setLv(100), { sp: 'qima' }))), '宗師還寫下一檔');
    // 9. 驛丞、馬夫照騎術說話
    mapTick({}); const gr = S.ents.find(e => e.def === 'zx_groom'); const said = new Set(); setLv(5); for (let i = 0; i < 40; i++) said.add(greetLine(gr));
    ok([...said].some(t => RD_TALK[0][1].includes(t)), '馬夫沒照騎術說話'); setLv(80); said.clear(); for (let i = 0; i < 40; i++) said.add(greetLine(gr));
    ok([...said].some(t => RD_TALK[3][1].includes(t)) && ![...said].some(t => RD_TALK[0][1].includes(t)), '騎術高了還說生手的話');
    S.mount = { own: 0 }; said.clear(); for (let i = 0; i < 20; i++) said.add(greetLine(gr)); ok(![...said].some(t => RD_TALK.some(x => x[1].includes(t))), '沒馬也說騎術的話');
    out.lines = RD_TALK.flatMap(x => x[1]).map(s => s.length);
    // 10. 賽馬的塞結果：人不在鎮西不拿（留給別的玩法）
    gotoMap('wild', 60, 40); window.BOXI_FIX = [[0, 1, 2, 3, 4, 5]]; rcResult(rcKeyNext(S.t) + 40); ok(window.BOXI_FIX.length === 1, '人在別張圖賽馬還拿走塞的結果');
    window.BOXI_FIX = [['win']]; gotoMap('zhenxi', 95, 40); rcResult(rcKeyNext(S.t) + 41); ok(window.BOXI_FIX.length === 1, '不是名次表也拿'); delete window.BOXI_FIX;
    // 11. 存讀檔
    setLv(42); P.rd = { a: ['wild', 1, 1], d: day(), n: 6 }; save(); loadState(localStorage.getItem(SAVE_KEY)); ok(rideLv() === 42 && P.rd.n === 6, '讀檔後騎術不對');
    return { fail, out };
  });
  // 熟練頁截圖（真的開角色面板）
  await p.evaluate(() => { closePanel(); P.prof.qima = { lv: 34, xp: 10 }; });
  await p.keyboard.press('KeyC'); await p.waitForTimeout(300);
  const opened = await p.evaluate(() => { if (!PANEL) return false; const pn = PANEL; if (typeof wbOpen === 'function') { pn.tab = 'xing'; wbOpen(pn, 'qima'); } return /騎術/.test(panelEl.textContent); });
  await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}/熟練頁騎術.png` });
  const fail = [].concat(r.fail, opened ? [] : ['角色面板打不開騎術頁'], errs);
  console.log(JSON.stringify(r.out));
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'ride ok'); process.exitCode = fail.length ? 1 : 0;
  await b.close();
})();
