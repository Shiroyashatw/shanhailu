// V2-YB 指路與讓路：教學外的黃箭頭（人／門／另一張圖、人走動跟著變、戰鬥與面板不畫、小地圖黃點、委託；V2-BB 起只指打了勾的列）、
//   借過（客棧門口擋著，裡面的人幾回合內出得來；不換的情況）、走道面對面、兩位師父走過去（不瞬移）、教學的箭頭照舊。
// 用法：node v2/tests/wayfind.js（截圖放 $SHOT，預設 /tmp/v2yb）
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const SHOT = process.env.SHOT || '/tmp/v2yb'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.NO_TUT = 1; window.ACT_FAST = true; window.GUIDE_FORCE = 1; });
  const errs = [], fail = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const ev = (f, a) => p.evaluate(f, a);
  const chk = (r) => { for (const m of r) fail.push(m); };
  const shot = async (n) => { await p.waitForTimeout(250); await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  // 畫面上畫了哪些黃箭頭：攔 tutArrow 記一格的量
  await ev(() => { const a0 = tutArrow; window.ARW = []; tutArrow = function (x, y, dx, dy) { ARW.push([x, y, dx, dy]); return a0(x, y, dx, dy); }; });
  await ev(() => { const raf = () => new Promise(r => requestAnimationFrame(r));   // 等一格畫完再清、再等一格：拿到的就是那一格畫的
    window.arrows = async () => { await raf(); ARW.length = 0; await raf(); return ARW.slice(); };
    window.pscr = () => [P.x * 16 + 8 - camx, P.y * 16 + 6 - camy];
    // V2-BB：箭頭只指勾著的列。測試掛一列「要到某個地方的事」（track.js TRK_LEAD；第一次出現就勾著），tgo(去處) 換它要去的地方
    window.TGO = null; TRK_LEAD.push(() => (TGO ? [{ k: 'lybt', text: '測試去處', go: TGO, ic: 'ui_quest' }] : []));
    window.tgo = (g) => { TGO = g; WF_C = null; UI.refresh(); }; });

  // 1. 眼下目標是人：在畫面外 → 玩家身邊指過去；他走到另一邊 → 箭頭跟著轉；走近 → 只剩他頭上那個
  chk(await ev(async () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    newGame(); closePanel(); S.t = (day() - 1) * 1440 + 10 * 60;
    const e = S.ents.find(x => x.def === 'np_liu'); e.st = 'n'; e.awake = S.t + 9999;
    let a = await arrows(); ok(!a.length, '沒勾任何一列還在畫 ' + JSON.stringify(a));
    gdSetTgt({ who: 'np_liu' }); a = await arrows(); ok(!a.length, '只是點了眼下（地圖上標目的地）也畫了箭頭 ' + JSON.stringify(a)); S.guide.tgt = null;
    tgo({ who: 'np_liu' }); ok(gdWhere(TGO).e === e && trkOn('lybt'), '目標是人：gdWhere 沒找到他、或那一列沒勾上');
    // 玩家在他西邊 30 格（畫面外）
    let x0 = e.x - 30; while (!passable(x0, e.y) || entAt(x0, e.y)) x0++; P.x = x0; P.y = e.y; UI.refresh();
    a = await arrows(); const [px, py] = pscr();
    ok(a.length === 1 && a[0][2] > 0 && Math.abs(a[0][3]) < Math.abs(a[0][2]) && Math.hypot(a[0][0] - px, a[0][1] - py) < 34, '人在畫面外（東邊）：玩家身邊沒有指向東的箭頭 ' + JSON.stringify(a) + ' p ' + [px, py]);
    // 他走到玩家西邊
    const ex = e.x, ey = e.y; e.x = P.x - 25; e.y = P.y; while (!passable(e.x, e.y, e)) e.x++;
    a = await arrows(); ok(a.length === 1 && a[0][2] < 0, '人走到西邊，箭頭沒跟著轉 ' + JSON.stringify(a));
    // 走近（三格內）：只剩頭上朝下的那一個
    e.x = P.x + 3; e.y = P.y; if (!passable(e.x, e.y, e)) { e.x = ex; e.y = ey; P.x = ex - 3; P.y = ey; }
    a = await arrows(); const hx = e.x * 16 + 8 - camx;
    ok(a.length === 1 && a[0][2] === 0 && a[0][3] === 1 && Math.abs(a[0][0] - hx) < 2 && a[0][1] < e.y * 16 - camy, '人在眼前：沒有只畫他頭上的箭頭 ' + JSON.stringify(a) + ' hx ' + hx);
    e.x = ex; e.y = ey;
    return fail;
  }));
  // 截圖：灰窯鎮裡指向畫面外的人、目標在眼前
  await ev(() => { const e = S.ents.find(x => x.def === 'np_liu'); let x0 = e.x - 24; while (!passable(x0, e.y + 6) || entAt(x0, e.y + 6)) x0++; P.x = x0; P.y = e.y + 6; UI.refresh(); });
  await shot('yb_offscreen_person');
  await ev(() => { const e = S.ents.find(x => x.def === 'np_liu'); for (const [dx, dy] of [[-3, 0], [3, 0], [0, 3], [-2, 1], [2, 1]]) if (passable(e.x + dx, e.y + dy) && !entAt(e.x + dx, e.y + dy)) { P.x = e.x + dx; P.y = e.y + dy; break; } UI.refresh(); });
  await shot('yb_target_near');

  // 2. 眼下目標是門（委託榜）、3. 在另一張圖（往渡陰關的出口）
  chk(await ev(async () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    tgo({ b: 'hy_board' }); const d = gdWhere(TGO);
    P.x = d.x; P.y = d.y + 30; while (!passable(P.x, P.y) || entAt(P.x, P.y)) P.y--; UI.refresh();
    let a = await arrows(); ok(a.length === 1 && a[0][3] < 0 && Math.abs(a[0][2]) < Math.abs(a[0][3]), '門在北邊畫面外：沒有指向北的箭頭 ' + JSON.stringify(a));
    P.y = d.y + 4; while (!passable(P.x, P.y) || entAt(P.x, P.y)) P.y++; UI.refresh();
    a = await arrows(); ok(a.length === 1 && a[0][3] === 1 && Math.abs(a[0][0] - (d.x * 16 + 8 - camx)) < 2, '門在眼前：沒有畫在門上 ' + JSON.stringify(a));
    tgo({ m: 'guandao', x: 30, y: 30, n: '渡陰關' }); const ex = MAPS.wild.exits.find(x => x.to === 'guandao');
    ok(gdMapAt(TGO)[0] === ex.x, '另一張圖：gdMapAt 沒指出口');
    UI.refresh(); a = await arrows(); const [px, py] = pscr(), ang = (u, v) => Math.atan2(v, u);
    ok(a.length === 1 && Math.abs(ang(a[0][2], a[0][3]) - ang(ex.x * 16 + 8 - camx - px, ex.y * 16 - 10 - camy - py)) < .15, '另一張圖：箭頭沒指往出口 ' + JSON.stringify(a) + ' exit ' + [ex.x, ex.y] + ' P ' + [P.x, P.y]);
    return fail;
  }));
  await ev(() => { const ex = MAPS.wild.exits.find(x => x.to === 'guandao'); P.x = ex.x + 26; P.y = ex.y - 8; while (!passable(P.x, P.y) || entAt(P.x, P.y)) P.x++; UI.refresh(); });
  await shot('yb_exit');

  // 4. 不畫：戰鬥中、開著面板；點掉勾不畫；引導「安靜」也照勾畫；5. 眼下、委託：勾了才指；小地圖黃點
  chk(await ev(async () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    tgo({ b: 'hy_board' }); const d = gdWhere(TGO); P.x = d.x; P.y = d.y + 20; while (!passable(P.x, P.y) || entAt(P.x, P.y)) P.y--; UI.refresh();
    ok((await arrows()).length === 1, '前提：該有箭頭');
    let fx = P.x + 2; while (!passable(fx, P.y) || entAt(fx, P.y)) fx++; const w = spawnFoe('wolf', fx, P.y);
    ok(dangerNear() && (await arrows()).length === 0, '戰鬥中還在畫'); S.ents.splice(S.ents.indexOf(w), 1);
    invPanel(); ok(!!PANEL && (await arrows()).length === 0, '開著面板還在畫'); closePanel();
    trkSet('lybt', 0); ok((await arrows()).length === 0, '點掉勾還在畫'); trkSet('lybt', 1);
    guideKey().opt = 1; ok((await arrows()).length === 1, '引導「安靜」時勾著的沒畫'); guideKey().opt = 0;
    ok((await arrows()).length === 1, '開回來沒畫');
    // 眼下：沒勾不指，勾了才指那一列的去處
    tgo(null); S.guide.tgt = null; gX().plan = 0; const n = gdNow().find(x => x.go && gdWhere(x.go) && x.k);
    ok(n && !wfList().length, '眼下沒勾就在指 ' + JSON.stringify(wfList()));
    trkSet(n.k, 1); ok(wfList().length === 1 && JSON.stringify(wfList()[0].go) === JSON.stringify(n.go), '勾了眼下那一列沒照它指 ' + JSON.stringify(wfList()) + ' 眼下 ' + JSON.stringify(gdNow()));
    trkSet(n.k, 0);
    // 委託：眼下退場後，「委託」框那一件勾了才指；私人委託做好了回去找交代的人
    S.guide.ret = 1; WF_C = null;
    S.quests.push({ id: 'ybq', town: 'huiyao', giver: 'np_qian', kind: 'collect', item: 'wood', need: 1, prog: 0, status: 'active', taken: day(), reward: 5, fm: 1, title: '測試' }); addItem('wood', 2);
    UI.refresh(); ok(!wfList().length, '委託沒勾就在指'); document.querySelector('#qhud [data-trk="qybq"]').click();
    ok(wfList().length === 1 && JSON.stringify(wfList()[0].go) === '{"who":"np_qian"}', '私人委託交差沒指交代的人 ' + JSON.stringify(wfList()));
    const q = S.ents.find(x => x.def === 'np_qian'); P.x = q.x; P.y = q.y + 20; while (!passable(P.x, P.y) || entAt(P.x, P.y)) P.y--; UI.refresh();
    const t = wfAt()[0], px = t ? mctx.getImageData(t.x, t.y, 1, 1).data : [];
    ok(t && t.e === q && px[0] > 200 && px[1] > 180 && px[2] < 120, '小地圖沒有黃點 ' + JSON.stringify(t && [t.x, t.y]) + ' ' + Array.from(px));
    S.quests.pop(); delete S.guide.ret; WF_C = null;
    return fail;
  }));

  // 6. 借過：晚上十一點，客棧的副手要出門回家睡；玩家站在客棧門外不動
  const yb = await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    // 只看讓路：每個人自己的鐘點（副手可能還不想睡）、路上聊天先關掉
    window.WN_OFF = 1;
    newGame(); closePanel(); gX().tgt = null;
    const inn = BLD[BIDX.hy_inn], d = inn.doors[0], z = BIDX.hy_inn, e = S.ents.find(x => x.def === 'hy_inn_dep');
    S.t = (day() - 1) * 1440 + 23 * 60 - 2; P.x = d[0]; P.y = d[1] + 1; e.x = d[0]; e.y = d[1] - 3; e._path = null; e.st = 'n';
    for (const o of S.ents) if (o !== e && !o.dead && Math.abs(o.x - d[0]) <= 1 && o.y > d[1]) o.x += 5;   // 門外別再有人擋著
    // 握著兵器（P.stance）時不換
    P.stance = 1; for (let i = 0; i < 12; i++) passTime(2);
    ok(ZN[K(e.x, e.y)] === z, '握著兵器時還是換了位');
    P.stance = 0; let n = 0, said = '';
    for (; n < 12 && ZN[K(e.x, e.y)] === z; n++) { const s0 = SAYS.length; passTime(2); if (SAYS.length) said = SAYS.map(s => s.el.textContent).join(); }
    ok(ZN[K(e.x, e.y)] !== z && n <= YB.wait + 1, `客棧的人 ${n} 回合還沒出來（${e.x},${e.y}）`);
    ok(Object.values(YB_SAY).some(t => said.includes(t)), '借過沒冒泡泡：' + said);
    ok(P.x === d[0] && P.y === d[1], '借過後玩家不在門上 ' + [P.x, P.y]);
    ok(e._yb > S.t, '換過沒記冷卻');
    return { fail, n, said };
  });
  chk(yb.fail); console.log(`     借過：${yb.n} 回合出門，說「${yb.said}」`);
  await shot('yb_excuse');

  // 7. 走道面對面：兩個人各要往對方身後走，幾回合內都走得過去
  chk(await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    newGame(); closePanel();
    let y = 0, x = 0; outer: for (y = 30; y < MH - 2; y++) for (x = 60; x < MW - 12; x++) { let all = true; for (let i = 0; i < 10; i++) if (!passable(x + i, y) || entAt(x + i, y)) { all = false; break; } if (all) break outer; }
    const [a, c] = S.ents.filter(e => e.k === 'npc' && !e.dead && !DEF[e.def].guard).slice(0, 2);
    a.x = x + 4; a.y = y; c.x = x + 5; c.y = y; a._path = c._path = null; P.x = x; P.y = y + 3;
    let n = 0; for (; n < 12 && !(a.x === x + 9 && c.x === x); n++) { if (a.x !== x + 9) stepTo(a, x + 9, y); if (c.x !== x) stepTo(c, x, y); }
    ok(a.x === x + 9 && c.x === x, `面對面 ${n} 回合還沒走開 ${[a.x, a.y, c.x, c.y]}`);
    return fail;
  }));

  // 8. 兩位師父：你在渡陰關時換地方是走過去（一回合最多一格），你不在時直接到位
  chk(await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    gotoMap('guandao', 24, 60); S.t = (day() - 1) * 1440 + 22 * 60 + 40; MAPS.guandao.tick({});
    const lq = S.ents.find(e => e.def === 'xa_laoquan'); ok(lq.x === XA_ALLEY[0] && lq.y === XA_ALLEY[1], '老拳師晚上沒在後巷 ' + [lq.x, lq.y]);
    S.black = S.black || {}; S.black.intro = 1; dyS().rn = -1;
    let n = 0, jump = 0, px = lq.x, py = lq.y, opened = 0;
    for (; n < 120 && mdist(lq, { x: XA_PIT[0], y: XA_PIT[1] }) > 1; n++) { ebDoorSync(); passTime(2);   // 鬥坑的門跟著畫面每一格對（festSync）；這裡沒有畫面，自己對
      if (casOpen()) opened++; if (Math.abs(lq.x - px) + Math.abs(lq.y - py) > 1) jump++; px = lq.x; py = lq.y; }
    ok(opened > 0, '鬥坑沒開門');
    ok(!jump && mdist(lq, { x: XA_PIT[0], y: XA_PIT[1] }) <= 1, `老拳師沒走到坑邊（${n} 回合、跳了 ${jump} 次、在 ${lq.x},${lq.y}）`);
    // 不在這張圖：回來時直接在該在的地方（刀客：比武大會不在，伙房）
    gotoMap('wild', 50, 50); S.t += 600; gotoMap('guandao', 24, 60); MAPS.guandao.tick({});
    const dk = S.ents.find(e => e.def === 'xa_daoke'), sp = xaSpot('xa_laoquan')[0];
    ok(mdist(lq, { x: sp[0], y: sp[1] }) <= 1 && mdist(dk, { x: XA_REST[0], y: XA_REST[1] }) <= 1, '不在這張圖時回來沒到位 ' + [lq.x, lq.y, dk.x, dk.y]);
    return fail;
  }));

  // 9. 教學（newGame({ tut: 1 })）：要找的人頭上、畫面外指過去，跟原本一樣
  chk(await ev(async () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    window.NO_TUT = 0; newGame({ tut: 1 }); closePanel(); window.NO_TUT = 1; tutToVillage(); S.tut.i = tutAt('sell'); S.tut.ph = 'go'; UI.refresh();   // 溪口村「去找雜貨郎」那一步
    const e = tutNpc('xk_peddler'); ok(tutTargets().e === e, '教學找人那一步不是找雜貨郎');
    P.x = Math.min(MW - 2, e.x + 40); P.y = e.y;   // 7Q 改過教學的站位：這裡要驗的是「人在畫面外（西邊）會指過去」，直接站到他東邊 40 格
    let a = await arrows(); const [px, py] = pscr();
    ok(a.length === 1 && Math.hypot(a[0][0] - px, a[0][1] - py) < 34 && a[0][2] < 0, '教學：雜貨郎（在西邊）在畫面外沒指過去 ' + JSON.stringify(a));
    P.x = e.x - 2; P.y = e.y; if (!passable(P.x, P.y)) P.x = e.x - 3; UI.refresh(); a = await arrows();
    ok(a.length === 1 && a[0][3] === 1 && Math.abs(a[0][0] - (e.x * 16 + 8 - camx)) < 2, '教學：雜貨郎頭上沒箭頭 ' + JSON.stringify(a));
    trkSet('tut', 0); a = await arrows(); ok(!a.length, '教學那一列點掉了還在畫 ' + JSON.stringify(a)); trkSet('tut', 1);
    return fail;
  }));

  if (errs.length) fail.push('頁面錯誤：' + errs.join(' / '));
  if (fail.length) { console.log('失敗：\n' + fail.join('\n')); process.exitCode = 1; } else console.log('wayfind：全部通過');
  await b.close();
})();
