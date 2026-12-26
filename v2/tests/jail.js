// V2-BA 牢房重做：被抓不跳面板、左上小框、牢裡照常走動；撞床睡、撞牢門（逃獄／買通／贖罪／跟柵外的人說話）；
// 刑滿＝這一案了結（通緝 0、沒有自首鈕、之後三天不再被抓）；每次被抓日誌都寫為什麼；讀檔在牢裡不跳面板；舊存檔照新規矩。
// 用法：node v2/tests/jail.js [截圖資料夾]（給了資料夾才截圖：cell_huiyao、cell_duyin、cell_zhenxi、door_menu、bed_menu、visitor、released，1280×800）
process.env.SHOTS = '0';   // keylib 不截它自己的圖（它會開 2 倍解析度），這裡自己照 1280×800 截
const { mk } = require('./keylib');
const T = mk('jail', '/tmp/v2jail'), ok = T.ok, DIR = process.argv[2];

(async () => {
  const t0 = Date.now(); const p = await T.open();
  const shot = async (n) => { if (!DIR) return; await p.waitForTimeout(400); await p.screenshot({ path: `${DIR}/${n}.png` }); };
  const ev = (fn, a) => p.evaluate(fn, a);
  const helpers = () => ev(() => {
    closePanel();
    window.at = (h, d) => { S.t = ((d || 4) - 1) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); };
    window.fresh = (m) => { newGame(); closePanel(); headClose(); at(10); P.law = null; lawSt(); S.rep = {}; P.hp = maxHp(); P.sat = 60; P.gold = 0; P.karma = 0;
      if (m === 'guandao') gotoMap('guandao', 30, 30); else if (m === 'zhenxi') gotoMap('zhenxi', 50, 40); else { P.x = 90; P.y = 25; } UI.refresh(); };
    window.light = (m, w) => { fresh(m); const s = lawSt(); s.w = w || 23; s.charges = ['steal']; P.wanted = tierRaw(s.w, false); lawArrest({}); return lawSt().case; };
    window.felony = (m) => { fresh(m); const s = lawSt(); s.w = 40; s.felony = true; s.charges = ['kill_innocent']; P.wanted = 4; lawArrest({}); return lawSt().case; };
    window.boxTxt = () => { const b = document.getElementById('jailbox'); return b.hidden ? '' : b.innerText.replace(/\s+/g, ' '); };
    window.yieldShown = () => getComputedStyle(document.getElementById('a-yield')).display !== 'none';
    // 牢裡走得到的格子（不過門）、旁邊的床
    window.cellInfo = () => {
      const seen = new Set([K(P.x, P.y)]), q = [[P.x, P.y]], beds = [];
      while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy, k = K(nx, ny); if (seen.has(k)) continue;
        if (OB[k] === O.BED && !beds.some(b => b[0] === nx && b[1] === ny)) beds.push([nx, ny]);
        if (passable(nx, ny) && OB[k] !== O.DOOR) { seen.add(k); q.push([nx, ny]); } } }
      const free = (x, y) => seen.has(K(x, y)) && !OB[K(x, y)];
      let sq = false; for (const k of seen) { const x = k % MW, y = (k / MW) | 0; if ([0, 1, 2].every(i => [0, 1, 2].every(j => free(x + i, y + j)))) sq = true; }
      const near = (o) => [...seen].some(k => DIRS.some(([dx, dy]) => OB[k + dx + dy * MW] === o));
      return { n: seen.size, sq, beds, cells: [...seen].map(k => [k % MW, (k / MW) | 0]), pail: near(O.JL_PAIL), win: near(O.WIN_S) };
    };
    window.menu = () => (HEAD && HEAD.kind === 'obj' ? { title: HEAD.title, text: HEAD.text, opts: HEAD.opts.map(o => (o.dis ? '×' : '') + o.label) } : null);
  });
  await helpers();

  // 1. 三個鎮的牢：被抓不跳面板、左上的框、走得動（真按鍵走到三個不同的格子）、草床便桶高窗、3×3 空地
  for (const [m, nm] of [['wild', 'huiyao'], ['guandao', 'duyin'], ['zhenxi', 'zhenxi']]) {
    const r = await ev((m) => { const C = light(m, 23); return { panel: !!PANEL, box: boxTxt(), C: { days: C.days, stage: C.stage }, jail: jailName(), log: S.log.slice(-3).map(l => l.t), info: cellInfo(), door: [jailDoor().x, jailDoor().y] }; }, m);
    ok(!r.panel && r.box, `${nm}：被抓沒跳面板、左上有框（${r.box}）`);
    ok(r.box.includes(r.jail) && /罪名 ?偷竊/.test(r.box) && /坐牢 3 天/.test(r.box) && /還剩 3 天/.test(r.box) && /牢飯 18:00/.test(r.box), `${nm}：框裡有牢名、罪名、判決、還剩多久、下一頓`);
    ok(r.log.some(l => /把你拿下：罪名「偷竊」/.test(l)) && r.log.some(l => l.includes(r.jail) && /坐牢 3 天/.test(l)), `${nm}：日誌講明為什麼、關在哪、判多久：${r.log.slice(-2).join('｜')}`);
    ok(r.info.n >= 9 && r.info.sq && r.info.beds.length >= 1 && r.info.pail && r.info.win, `${nm}：牢房 ${r.info.n} 格、有 3×3 空地、草床、便桶、高窗`);
    const seen = new Set([(await T.st()).x + ',' + (await T.st()).y]);
    const far = r.info.cells.slice().sort((a, b) => (Math.abs(b[0] - r.door[0]) + Math.abs(b[1] - r.door[1])) - (Math.abs(a[0] - r.door[0]) + Math.abs(a[1] - r.door[1])));
    for (const c of [far[0], far[far.length - 1], far[(far.length / 2) | 0]]) { await T.walkTo(c); const s = await T.st(); seen.add(s.x + ',' + s.y); }
    ok(seen.size >= 3 && await ev(() => inCell() && !PANEL), `${nm}：用方向鍵在牢裡走到 ${seen.size} 個不同的格子`);
    await T.press('Space'); ok(await ev(() => !PANEL && !!lawSt().case), `${nm}：空白鍵等一回合，照常`);
    await shot('cell_' + nm);
  }

  // 2. 撞床：睡到下一件事（牢飯）、睡到出獄；出獄＝通緝 0、沒有自首鈕、牢門開著自己走出去
  await ev(() => { light('wild', 23); });
  const bed = await ev(() => cellInfo().beds[0]);
  ok(await T.bumpObj(bed) && await ev(() => !!menu() && menu().opts.length === 2), '撞床出小選單：' + JSON.stringify(await ev(() => menu())));
  await shot('bed_menu');
  const sat0 = await ev(() => P.sat); await T.press('Digit1');
  ok(await ev(() => hour() === 18 && !!lawSt().case && !PANEL), `睡到下一件事：停在牢飯 18:00（現在 ${(await T.st()).hh}，飽食 ${Math.round(sat0)}→${(await T.st()).sat}）`);
  await T.bumpObj(bed); await T.press('Digit2');
  const rel = await ev(() => ({ case: !!lawSt().case, w: lawSt().w, t: P.wanted, ch: lawSt().charges.length, yield: yieldShown(), open: !!(S.doors[jailDoor().k] && S.doors[jailDoor().k].o), box: boxTxt(), log: S.log.slice(-4).map(l => l.t) }));
  ok(!rel.case && rel.w === 0 && rel.t === 0 && !rel.ch, `睡到出獄：案子了結，通緝 ${rel.w}、罪名清空`);
  ok(rel.log.some(l => /刑滿，案子了了/.test(l)) && rel.open && !rel.box, '日誌「刑滿，案子了了」、牢門開著、左上的框收了');
  ok(!rel.yield, '剛放出來沒有「向差役自首」鈕');
  const outDoor = await ev(() => { const d = BLD[BIDX[jailOf().b]].doors.find(x => !x[2].inner); return [d[0], d[1] + 1]; });
  ok(await T.walkTo(outDoor), '自己走出牢門、走出鎮衙');
  await shot('released');
  // 在鎮上有差役的地方過三天：不會再為同一案被抓
  const three = await ev(() => {
    const g = S.ents.find(e => e.def === 'guard_g1'); P.x = g.x; P.y = g.y - 2; unstick(); let caught = 0;
    for (let h = 0; h < 72; h++) { passTime(60, {}); if (S.arrest || lawSt().case || PANEL) caught++; if (PANEL) closePanel(); S.arrest = null; P.hp = maxHp(); P.sat = 80; P.fat = 0; }
    return { caught, w: lawSt().w, yield: yieldShown() };
  });
  ok(!three.caught && three.w === 0 && !three.yield, `出獄後在差役旁邊過三天沒被抓（${JSON.stringify(three)}）`);

  // 3. 渡陰關夜裡放人：營房夜裡鎖門、守關兵在裡面，自己走出去不算擅闖
  await ev(() => { const C = light('guandao', 8); at(22); C.hk = Math.floor(S.t / 60); C.end = S.t + 60; jailWait(true); });
  const nOut = await ev(() => { const d = BLD[BIDX[jailOf().b]].doors.find(x => !x[2].inner); return [d[0], d[1] + 1]; }), l3 = await ev(() => S.log.length);
  ok(await ev(() => !lawSt().case && isNight()), '渡陰關夜裡刑滿');
  ok(await T.walkTo(nOut), '夜裡自己走出守關營房');
  const tr = await ev((l3) => ({ w: lawSt().w, pend: !!lawSt().pend, log: S.log.slice(l3).map(l => l.t).filter(t => /怎麼進來|擅闖/.test(t)) }), l3);
  ok(tr.w === 0 && !tr.pend && !tr.log.length, '走出營房沒被當成擅闖：' + JSON.stringify(tr));

  // 4. 撞牢門：輕罪三個都灰；重罪白天不能逃獄、夜裡顯示成功率；三個選項的結果跟原本的規則一樣
  await ev(() => { light('wild', 23); });
  const dxy = await ev(() => [jailDoor().x, jailDoor().y]);
  await T.bumpObj(dxy); let mm = await ev(() => menu());
  ok(mm && /牢門/.test(mm.title) && mm.opts.length === 3 && mm.opts.every(o => o.startsWith('×')) && mm.opts.filter(o => /輕罪/.test(o)).length === 2 && /缺：只有重罪待決的能贖/.test(mm.opts[2]), '輕罪：撞牢門三個選項都灰掉並寫原因 ' + JSON.stringify(mm));
  await T.esc();
  await ev(() => { felony('wild'); P.gold = 300; });
  await T.bumpObj(dxy); mm = await ev(() => menu());
  ok(mm && /^×撬鎖逃獄・10%（黑夜才能試）/.test(mm.opts[0]) && /^買通獄卒・100 兩・70%$/.test(mm.opts[1]) && /^×贖罪改判（缺：近 30 天一件重善或三件中善）/.test(mm.opts[2]), '重罪白天：逃獄灰、買通 100 兩 70%、贖罪寫缺什麼 ' + JSON.stringify(mm.opts));
  await shot('door_menu');
  // 買通失敗：扣錢、一案一次
  await ev(() => { window._bp = LAW.BRIBE_GUARD.p; LAW.BRIBE_GUARD.p = 0; }); await T.press('Digit2'); await ev(() => { LAW.BRIBE_GUARD.p = _bp; });
  const br = await ev(() => ({ bribed: lawSt().case.bribed, gold: P.gold }));
  await T.bumpObj(dxy); mm = await ev(() => menu());
  ok(br.bribed && br.gold === 200 && /^×買通獄卒.*這一案買通過了/.test(mm.opts[1]), '買通失敗扣 100 兩，第二次灰掉 ' + JSON.stringify(br));
  await T.esc();
  // 夜裡逃獄：成功率照 escapeP；成功＝逃犯、人在牢那一棟的門外
  await ev(() => { at(23); UI.refresh(); window._lo = LAW.ESCAPE.lo; LAW.ESCAPE.lo = 1; });
  await T.bumpObj(dxy); mm = await ev(() => menu());
  ok(/^撬鎖逃獄・100%$/.test(mm.opts[0]), '夜裡逃獄亮著、成功率照 escapeP：' + mm.opts[0]);
  await T.press('Digit1'); await ev(() => { LAW.ESCAPE.lo = _lo; });
  const es = await ev(() => ({ case: !!lawSt().case, fug: lawSt().fugitive, w: lawSt().w, in: inCell() }));
  ok(!es.case && es.fug && es.w >= 60 && !es.in, '逃獄成功：成了逃犯、人在外面 ' + JSON.stringify(es));
  // 贖罪：近 30 天有重善、350 兩 → 改坐牢 7 天，通緝 5
  await ev(() => { felony('wild'); P.gold = 400; lawSt().good30 = [{ wday: wday(), cls: 'heavy' }]; });
  await T.bumpObj(dxy); mm = await ev(() => menu());
  ok(/^贖罪改判・350 兩・改坐牢 7 天$/.test(mm.opts[2]), '條件夠：贖罪亮著 ' + mm.opts[2]);
  await T.press('Digit3');
  const pa = await ev(() => { const C = lawSt().case; return { st: C.stage, d: C.days, w: lawSt().w, g: P.gold, box: boxTxt() }; });
  ok(pa.st === 'jail' && pa.d === 7 && pa.w === 5 && pa.g === 50 && /坐牢 7 天/.test(pa.box), '贖罪改判坐牢 7 天、框跟著換 ' + JSON.stringify(pa));

  // 5. 重罪待決的框：之後會怎樣、會客的時辰；R＝睡一小時
  const fb = await ev(() => { felony('wild'); return boxTxt(); });
  ok(/待決 ?2 天後押送前線/.test(fb) && /之後 ?押送前線 10 天/.test(fb) && /會客 明早 08:00/.test(fb), '重罪待決的框：' + fb);
  const h0 = await ev(() => S.t); await T.press('KeyR');
  ok(await ev((h0) => S.t - h0 === 60 && !!lawSt().case && !PANEL, h0), '牢裡按 R 睡一小時');
  ok(await ev(() => /判決分數 J/.test(statTip('jail'))), '「？」的說明卡有判決分數');

  // 6. 柵外的訪客：08:00 來，撞牢門跟他說話（頭上答應／不必）
  await ev(() => { const C = felony('wild'); S.rep = { dawn: 20 }; at(7); C.hk = Math.floor(S.t / 60); jailWait(true); });
  const vb = await ev(() => ({ vis: lawSt().case.vis, box: boxTxt() }));
  ok(vb.vis.includes('r_dawn') && /柵外有人等你：破曉的校尉/.test(vb.box), '08:00 訪客來了，框上寫著 ' + vb.box);
  await T.bumpObj(dxy); mm = await ev(() => menu());
  ok(mm && /^跟破曉的校尉說話/.test(mm.opts[0]), '撞牢門第一項是跟柵外的人說話 ' + JSON.stringify(mm && mm.opts));
  await T.press('Digit1');
  ok(await ev(() => !!(HEAD && HEAD.kind === 'ent' && HEAD.e.def === 'jv_dawn' && HEAD.rows()[0][0].act === 'jv_yes')), '撞得到訪客：頭上答應／不必');
  await shot('visitor');
  await T.hb('答應');
  ok(await ev(() => lawSt().case && lawSt().case.verdict === 'front' && lawSt().case.dawn === 1 && !PANEL), '答應破曉：改判押前線，沒跳面板');

  // 7. 每次被抓，日誌都講明哪一條罪、誰來拿人
  const why = await ev(() => {
    const out = {}, last = () => S.log.slice(-4).map(l => l.t).join('｜'), adj = (def) => { const g = S.ents.find(e => e.def === def); g.st = 'n'; P.x = g.x; P.y = g.y + 1; unstick(); if (mdist(g, P) > 1) { P.x = g.x + 1; P.y = g.y; } return g; };
    // 盤查時接受搜查（重罪）
    fresh(); let g = adj('guard_g3'); Object.assign(lawSt(), { w: 30, felony: true, charges: ['rob'] }); P.wanted = 2; lawSt().mode = 'check'; lawChoose('accept', g); out.accept = [eName(g), last()];
    // 重犯被拿：束手就擒
    fresh(); g = adj('guard_g3'); Object.assign(lawSt(), { w: 60, charges: ['assault', 'steal'] }); P.wanted = 3; lawSt().mode = 'arrest'; lawChoose('submit', g); out.submit = [eName(g), last()];
    // 逃跑失手
    fresh(); g = adj('guard_g3'); Object.assign(lawSt(), { w: 60, charges: ['assault'] }); P.wanted = 3; lawSt().mode = 'arrest'; const F = LAW.CHECK.flee, hi = F.hi, lo = F.lo; F.hi = F.lo = 0; lawChoose('flee', g); F.hi = hi; F.lo = lo; out.flee = [eName(g), last()];
    // 自首
    fresh(); g = adj('guard_g3'); Object.assign(lawSt(), { w: 12, charges: ['steal'] }); P.wanted = 1; surrender(); closePanel(); lawChoose('surr', g); out.surr = ['你向差役自首', last()];
    // 倒下時身上有案
    fresh(); Object.assign(lawSt(), { w: 25, charges: ['assault'] }); P.wanted = 2; S.over = { cause: '野狼', wanted: 2, day: day() }; revive(); out.revive = ['你倒下時身上還背著「通緝」', last()];
    return out;
  });
  for (const [k, [who, l]] of Object.entries(why)) ok(l.includes(who) && /罪名「[^」]+」/.test(l), `被抓（${k}）：日誌寫明誰、哪一條罪：${l.split('｜').filter(x => /罪名/.test(x)).join('')}`);

  // 8. 讀檔：人在牢裡不跳面板（重新載入頁面）
  await ev(() => { felony('zhenxi'); save(); });
  await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof PANEL !== 'undefined'); await helpers();
  const ld = await ev(() => ({ panel: !!PANEL, box: boxTxt(), in: inCell(), map: mapId() }));
  ok(!ld.panel && ld.in && ld.map === 'zhenxi' && /鎮西大牢/.test(ld.box), '讀檔在牢裡：沒跳面板、左上有框 ' + JSON.stringify(ld));
  const st8 = await T.st(); const c8 = await ev(() => cellInfo().cells.find(c => Math.abs(c[0] - P.x) + Math.abs(c[1] - P.y) >= 2));
  await T.walkTo(c8); ok((await T.st()).x !== st8.x || (await T.st()).y !== st8.y, '讀檔後在牢裡走得動');

  // 9. 舊存檔：(a) 關在渡陰關舊的 2×2 牢房那一格；(b) 剛刑滿、通緝 5（舊規矩）；(c) 通緝 5 但之後又犯了事的照舊
  await ev(() => { felony('guandao'); P.x = 14; P.y = 21; save(); });
  await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof PANEL !== 'undefined'); await helpers();
  const oa = await ev(() => ({ panel: !!PANEL, in: inCell(), n: cellInfo().n, box: !!boxTxt() }));
  ok(!oa.panel && oa.in && oa.n >= 9 && oa.box, '舊存檔（渡陰關牢裡）載入：在新的牢房裡、沒跳面板 ' + JSON.stringify(oa));
  const old5 = async (extra) => {
    await ev((extra) => { fresh(); const s = lawSt(); delete s.r2; Object.assign(s, { w: 5, charges: ['steal', 'steal'] }); P.wanted = 1; log('刑滿出獄。王法通緝設為 5。', 'good'); if (extra) log('有人報了官：王法記下「偷竊」。', 'bad'); P.law = JSON.parse(JSON.stringify(P.law)); delete P.law.r2; save(); }, extra);
    await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof PANEL !== 'undefined'); await helpers();
    return ev(() => { UI.refresh(); return { w: lawSt().w, t: P.wanted, y: yieldShown(), ch: lawSt().charges.length }; });
  };
  const ob = await old5(false); ok(ob.w === 0 && ob.t === 0 && !ob.y && !ob.ch, '舊存檔（剛刑滿、通緝 5）：照新規矩案子了結、沒有自首鈕 ' + JSON.stringify(ob));
  const oc = await old5(true); ok(oc.w === 5 && oc.t === 1 && oc.y, '舊存檔（出獄後又犯了事）：通緝照舊 ' + JSON.stringify(oc));

  ok(!T.errs.length, '沒有錯誤 ' + T.errs.join(' | '));
  console.log(`jail ${T.fail ? 'FAIL' : 'ok'}（${T.checks} 條，${((Date.now() - t0) / 1000).toFixed(1)} 秒）`);
  await T.close(); process.exit(T.fail ? 1 : 0);
})().catch(e => { console.log('FAIL 丟出 ' + (e.stack || e)); process.exit(1); });
