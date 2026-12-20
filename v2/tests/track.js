// V2-BB 追蹤與指路：右邊「眼下」「委託」每一列前面的勾；勾了才畫箭頭與小地圖黃點、可以勾好幾列（圖示不同）、存檔記得、事情了結清掉；
//   教學那一步預設勾著、點掉換下一步仍關著；迷路的藥農答應時講明地名與方位、眼下多一列（勾著）、箭頭指對、帶到了那一列消失；舊存檔。
// 用法：node v2/tests/track.js（截圖放 $SHOT，預設 /tmp/v2bb）
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const SHOT = process.env.SHOT || '/tmp/v2bb'; fs.mkdirSync(SHOT, { recursive: true });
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
  const shot = async (n) => { await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  // 攔箭頭、小地圖黃點、箭頭旁的圖示：記一格畫了什麼
  const hook = () => ev(() => {
    const a0 = tutArrow, d0 = wayDot, i0 = wayIco; window.ARW = []; window.DOT = []; window.ICO = [];
    tutArrow = function (x, y, dx, dy) { ARW.push([x, y, dx, dy]); return a0(x, y, dx, dy); };
    wayDot = function (x, y) { DOT.push([x, y]); return d0(x, y); };
    wayIco = function (x, y, u) { if (u) ICO.push(u); return i0(x, y, u); };
    const raf = () => new Promise(r => requestAnimationFrame(r));
    window.marks = async () => { await raf(); ARW.length = DOT.length = ICO.length = 0; await raf(); drawMini(); return { a: ARW.slice(), d: DOT.slice(), i: ICO.slice() }; };   // 小地圖不是每一格都重畫：自己叫一次
  });
  await hook();
  const marks = () => ev(() => marks());
  const boxes = () => ev(() => [...document.querySelectorAll('#gnow .trk, #qhud .trk')].map(b => (b.tagName === 'BUTTON' ? b.dataset.trk + (b.classList.contains('on') ? '+' : '-') : '_')));

  // 1. 預設都沒勾：眼下、委託各有一列，畫面上沒有任何指路箭頭與小地圖點
  await ev(() => { newGame(); closePanel(); S.t = (day() - 1) * 1440 + 9 * 60; gX().tgt = null;
    const B = gdWhere({ b: 'hy_board' }); P.x = B.x; P.y = B.y + 26; while (!passable(P.x, P.y) || entAt(P.x, P.y)) P.y--;
    S.quests.push({ id: 'bbq', town: 'huiyao', kind: 'deliver', to: 'duyin', need: 1, prog: 0, status: 'active', taken: day(), reward: 5, fm: 1, title: '送貨至渡陰關', due: day() + 2 });
    UI.refresh(); });
  let m = await marks(), bx = await boxes();
  if (m.a.length || m.d.length) fail.push('沒勾還在畫箭頭或黃點 ' + JSON.stringify(m));
  if (!bx.some(x => /^g1-$/.test(x)) || !bx.includes('qbbq-') || bx.some(x => x.endsWith('+'))) fail.push('預設的勾不對 ' + bx);
  await shot('none');

  // 2. 勾一列（真的用滑鼠點）：出現；取消：消失
  await p.click('#gnow [data-trk="g1"]'); m = await marks();
  if (m.a.length !== 1 || m.d.length !== 1 || m.i.length !== 1) fail.push('勾一列沒出現一個箭頭、一個黃點 ' + JSON.stringify(m));
  await shot('one');
  await p.click('#gnow [data-trk="g1"]'); m = await marks();
  if (m.a.length || m.d.length) fail.push('取消了還在畫 ' + JSON.stringify(m));
  // 鍵盤：Tab 到勾上按 Enter 也能切換
  await p.focus('#gnow [data-trk="g1"]'); await p.keyboard.press('Enter'); m = await marks();
  if (m.a.length !== 1) fail.push('鍵盤 Enter 沒勾上 ' + JSON.stringify(m));

  // 3. 勾兩列（眼下的小目標＋委託）：兩個箭頭、圖示不同
  await p.click('#qhud [data-trk="qbbq"]'); m = await marks();
  if (m.a.length !== 2 || m.d.length !== 2 || new Set(m.i).size !== 2) fail.push('勾兩列沒有兩個不同圖示的箭頭 ' + JSON.stringify({ a: m.a.length, d: m.d.length, i: m.i.map(u => u.slice(-20)) }));
  await shot('two');

  // 4. 存檔重載：勾還在、箭頭還在
  await ev(() => save()); await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S && P); await hook();
  await ev(() => { closePanel(); UI.refresh(); });
  bx = await boxes(); m = await marks();
  if (!bx.includes('g1+') || !bx.includes('qbbq+') || m.a.length !== 2) fail.push('重載後勾不見了 ' + bx + ' ' + m.a.length);

  // 5. 事情結束：委託交了、小目標做到 → 那一鍵清掉、箭頭沒了
  chk(await ev(async () => {
    const fail = [], ok = (c, msg) => { if (!c) fail.push(msg); };
    S.quests.find(q => q.id === 'bbq').status = 'claimed'; gX().ev.bed = 1; gdTick(); UI.refresh();
    ok(!('qbbq' in S.trkq) && !('g1' in S.trkq), '做完了勾沒清掉 ' + JSON.stringify(S.trkq));
    ok((await marks()).a.length === 0, '做完了還在畫');
    return fail;
  }));

  // 6. 迷路的藥農：答應時講明地名與方位；眼下多一列、勾著；箭頭指對；帶到了那一列消失
  chk(await ev(async () => {
    const fail = [], ok = (c, msg) => { if (!c) fail.push(msg); };
    window.BB_LOST = null; newGame(); closePanel(); S.t = (day() - 1) * 1440 + 9 * 60; gX().tgt = null;
    const v = dynEvent('herb', [60, 60]), e = dyEvEnt(v); P.x = e.x; P.y = e.y + 1; if (!passable(P.x, P.y)) P.y = e.y - 1; UI.refresh();
    UI.interact(e); HEAD.on.dv_go.call(HEAD);
    const said = SAYS.map(s => s.el.textContent).join('|'); window.LOST_SAID = said;
    ok(/青霧藥林/.test(said) && /往(東|南|西|北|東南|西南|西北|東北)走/.test(said) && said.length <= 30, '答應時沒講去哪 ' + said);
    UI.refresh();
    const row = gdNow()[0]; ok(row && row.text === '帶迷路的藥農到青霧藥林口' && trkOn(row.k), '眼下第一列不是帶藥農、或沒勾 ' + JSON.stringify(row));
    ok(document.querySelector(`#gnow [data-trk="${row.k}"].on`), '眼下那一列的勾沒打上');
    const t = wfAt(); ok(t.length === 1 && t[0].x === DYE_TO.herb[0] && t[0].y === DYE_TO.herb[1], '箭頭沒指到藥林口 ' + JSON.stringify(t));
    const m = await marks(); ok(m.a.length === 1 && m.a[0][2] < 0, '藥林口在西邊，箭頭沒朝西 ' + JSON.stringify(m.a));
    window.BB_LOST = [v.id, row.k];
    return fail;
  }));
  await shot("lost_ask");
  await ev(() => { const e = dyEvEnt(S.dyn.ev[0]); for (const s of SAYS.slice()) if (s.el) s.el.remove(); SAYS.length = 0; P.x -= 6; while (!passable(P.x, P.y)) P.x++; e.x = P.x + 1; e.y = P.y; UI.refresh(); });
  await shot('lost_track');
  chk(await ev(async () => {
    const fail = [], ok = (c, msg) => { if (!c) fail.push(msg); };
    const [id, k] = BB_LOST, v = S.dyn.ev.find(x => x.id === id), e = dyEvEnt(v);
    // 點掉也記住：不會被再勾回去
    trkSet(k, 0); UI.refresh(); ok(S.trkq[k] === 0 && !wfAt().length, '點掉藥農那一列還在指');
    trkSet(k, 1); P.x = 31; P.y = 57; e.x = 30; e.y = 57; dynTick(); UI.refresh();
    ok(!S.dyn.ev.includes(v) && !(k in S.trkq) && !gdNow().some(x => x.k === k), '帶到了那一列沒消失 ' + JSON.stringify(S.trkq));
    // 逃兵：押送時講南門與方位，眼下一列
    const d = dynEvent('deserter', [70, 58]), de = dyEvEnt(d); P.x = de.x; P.y = de.y + 1; if (!passable(P.x, P.y)) P.y = de.y - 1;
    UI.interact(de); HEAD.on.dv_seize.call(HEAD); const s2 = SAYS.map(s => s.el.textContent).join('|');
    ok(/灰窯南門/.test(s2) && /往(東|南|西|北|東南|西南|西北|東北)/.test(s2), '押逃兵沒講去哪 ' + s2); UI.refresh();
    ok(gdNow()[0] && gdNow()[0].text === '把逃兵押到灰窯南門' && trkOn(gdNow()[0].k), '眼下沒有押逃兵那一列');
    UI.interact(de); HEAD.on.dv_leave.call(HEAD); UI.refresh(); ok(!gdNow().some(x => /逃兵/.test(x.text)), '放棄了那一列沒消失');
    return fail;
  }));

  // 7. 教學：那一步預設勾著（找人的箭頭），點掉後沒有箭頭，換下一步仍然關著
  chk(await ev(async () => {
    const fail = [], ok = (c, msg) => { if (!c) fail.push(msg); };
    window.NO_TUT = 0; newGame({ tut: 1 }); closePanel(); window.NO_TUT = 1; UI.refresh();
    ok(trkOn('tut') && document.querySelector('#gnow [data-trk="tut"].on'), '教學那一列沒預設勾著');
    ok((await marks()).a.length === 1, '教學勾著沒有箭頭');
    return fail;
  }));
  await shot('tut_on');
  await p.click('#gnow [data-trk="tut"]');
  m = await marks(); if (m.a.length || m.d.length) fail.push('教學點掉了還在畫 ' + JSON.stringify(m));
  await shot('tut_off');
  chk(await ev(async () => {
    const fail = [], ok = (c, msg) => { if (!c) fail.push(msg); };
    S.tut.did.sign = 1; UI.refresh();   // 西山道第一步：撞了路牌就換步
    ok(S.tut.i === 1 && !trkOn('tut') && (await marks()).a.length === 0, '換下一步又勾回來了');
    // 點整列也是切換
    document.querySelector('#gnow [data-gn="0"]').click(); ok(trkOn('tut') && (await marks()).a.length === 1, '點教學那一列沒勾上');
    return fail;
  }));

  // 8. 舊存檔：沒有 trk 欄位 → 讀得進來、都沒勾、沒箭頭；教學中的舊存檔照樣勾著
  chk(await ev(async () => {
    const fail = [], ok = (c, msg) => { if (!c) fail.push(msg); };
    newGame(); closePanel(); delete S.trk; delete S.trkq; const s = JSON.stringify(S);
    ok(loadState(s), '舊存檔讀不進來'); UI.refresh();
    ok(!document.querySelector('.trk.on') && (await marks()).a.length === 0, '舊存檔有勾或箭頭');
    window.NO_TUT = 0; newGame({ tut: 1 }); closePanel(); window.NO_TUT = 1; delete S.trk; delete S.trkq; ok(loadState(JSON.stringify(S)), '教學中的舊存檔讀不進來'); UI.refresh();
    ok(trkOn('tut') && (await marks()).a.length === 1, '教學中的舊存檔沒勾著');
    return fail;
  }));

  // 9. 勾不跟著圖走：換圖、追獸跡都不會把勾清掉；舊存檔存在 S.trk 的勾搬得過來
  chk(await ev(() => {
    const fail = [], ok = (c, msg) => { if (!c) fail.push(msg); };
    newGame(); closePanel(); trkX().zz = 1;
    gotoMap('guandao', 60, 40); ok(trkX().zz === 1, '換圖後勾沒了');
    S.trk = { lair: 0, until: S.t + 180 }; ok(trkX().zz === 1 && S.trk.lair === 0, '追獸跡把勾蓋掉了');
    gotoMap('wild', 100, 20); ok(trkX().zz === 1, '換回來勾沒了');
    delete S.trkq; S.trk = { zz: 1 }; ok(trkX().zz === 1 && !S.trk, '舊存檔的勾沒搬過來');
    return fail;
  }));

  const said = await ev(() => window.LOST_SAID);
  if (errs.length) fail.push('頁面錯誤：' + errs.join(' / '));
  console.log('藥農答應時說：' + said);
  if (fail.length) { console.log('失敗：\n' + fail.join('\n')); process.exitCode = 1; } else console.log('track：全部通過');
  await b.close();
})();
