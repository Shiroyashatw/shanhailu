// V2-M 採集與季節天候：四個地點的採集點數量、採過不能再採且隔天補回、時令點的條件、產量與熟練、毒蟲意外、寒意升降、撿柴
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
    const at = (season, hour, wx) => { S.t = (season * 30 + 9) * 1440 + hour * 60; SHL_TIME._force(wx ? { wx } : {}); };
    const nodes = (area, o) => Object.keys(NODE_AT).filter(k => NODE_AT[k].a === area && NODE_AT[k].o === o);
    const shown = (area, o) => nodes(area, o).filter(k => nodeShown(+k)).length;

    // 1. 數量：照表擺；常駐藥叢多擺兩處，夏天沒下雨時只開表上的數量
    at(1, 12, 'clear');
    for (const area in LAYOUT) for (const [o, n] of LAYOUT[area]) {
      ok(nodes(area, o).length === n + (GN[o].many ? 2 : 0), `${area}${ODEF[o].n} 擺了 ${nodes(area, o).length} 處`);
      if (GN[o].many || GN[o].kind !== 'herb') ok(shown(area, o) === n, `${area}${ODEF[o].n} 夏天晴開了 ${shown(area, o)} 處，應為 ${n}`);
    }
    // 每一處都走得到：四鄰有一格從南門走得到（不算人）
    const bad = Object.keys(NODE_AT).filter(k => { const x = k % MW, y = (k / MW) | 0; return !DIRS.some(([dx, dy]) => passable(x + dx, y + dy) && findPath(null, GATE_X, TOWN[3] + 1, x + dx, y + dy, 20000)); });
    ok(!bad.length, '走不到的採集點 ' + bad.length);
    // 季節與雨後：春 +1、冬 −1、昨天下雨 +1（青霧藥林止血草叢 3）
    at(0, 12, 'clear'); out.zxSpring = shown('青霧藥林', O.GN_ZX);
    at(3, 12, 'clear'); out.zxWinter = shown('青霧藥林', O.GN_ZX);
    at(1, 12, 'rain'); out.zxRain = shown('青霧藥林', O.GN_ZX);
    at(0, 12, 'rain'); out.zxSpringRain = shown('青霧藥林', O.GN_ZX);
    ok(out.zxSpring === 4 && out.zxWinter === 2 && out.zxRain === 4 && out.zxSpringRain === 5, '藥叢上限的加減不對 ' + JSON.stringify(out));
    at(3, 12, 'clear'); ok(shown('赤石廢礦', O.GN_ZX) === 0, '冬天赤石廢礦的止血草叢應該沒有');

    // 2. 時令與條件
    const cond = {};
    for (const [nm, area, o, s, h, wx] of [['mint春', '青霧藥林', O.GN_MINT, 0, 12, 'clear'], ['mint秋', '青霧藥林', O.GN_MINT, 2, 12, 'clear'], ['霜苓冬', '青霧藥林', O.GN_SHUANG, 3, 12, 'clear'], ['霜苓夏', '青霧藥林', O.GN_SHUANG, 1, 12, 'clear'],
      ['夜交藤夜', '青霧藥林', O.GN_YEVINE, 1, 22, 'clear'], ['夜交藤午', '青霧藥林', O.GN_YEVINE, 1, 12, 'clear'], ['石菇雨後', '枯骨獸徑', O.GN_MUSH, 1, 12, 'rain'], ['石菇晴', '枯骨獸徑', O.GN_MUSH, 1, 12, 'clear'],
      ['雪堆雪', '野徑岔口', O.GN_SNOW, 3, 12, 'snow'], ['雪堆晴', '野徑岔口', O.GN_SNOW, 3, 12, 'clear'], ['雪見草雪', '赤石廢礦', O.GN_SNOWHERB, 3, 12, 'snow'], ['雪見草大雪', '赤石廢礦', O.GN_SNOWHERB, 3, 12, 'blizzard'],
      ['車前草夏', '野徑岔口', O.GN_CHE, 1, 12, 'clear'], ['車前草秋', '野徑岔口', O.GN_CHE, 2, 12, 'clear'], ['薑根冬', '野徑岔口', O.GN_GINGER, 3, 12, 'clear'], ['薑根春', '野徑岔口', O.GN_GINGER, 0, 12, 'clear'],
      ['麻沸花夏', '枯骨獸徑', O.GN_MAFEI, 1, 12, 'clear'], ['麻沸花春', '枯骨獸徑', O.GN_MAFEI, 0, 12, 'clear'], ['骨茸冬', '枯骨獸徑', O.GN_GURONG, 3, 12, 'clear'], ['野菜冬', '枯骨獸徑', O.GN_CAI, 3, 12, 'clear'], ['野菜秋', '枯骨獸徑', O.GN_CAI, 2, 12, 'clear']]) { at(s, h, wx); cond[nm] = shown(area, o); }
    out.cond = cond;
    const want = { mint春: 2, mint秋: 0, 霜苓冬: 2, 霜苓夏: 0, 夜交藤夜: 1, 夜交藤午: 0, 石菇雨後: 2, 石菇晴: 0, 雪堆雪: 2, 雪堆晴: 0, 雪見草雪: 1, 雪見草大雪: 0, 車前草夏: 2, 車前草秋: 0, 薑根冬: 2, 薑根春: 0, 麻沸花夏: 2, 麻沸花春: 0, 骨茸冬: 2, 野菜冬: 0, 野菜秋: 2 };
    for (const k in want) ok(cond[k] === want[k], `${k} 開了 ${cond[k]} 處，應為 ${want[k]}`);
    at(1, 12, 'clear'); const wy = nodes('青霧藥林', O.GN_WUYIN)[0];
    ok(!nodeShown(+wy) && passable(wy % MW, (wy / MW) | 0), '採藥不到 50 應該看不到霧隱草，而且可以走過去');
    P.prof.cai.lv = 50; ok(nodeShown(+wy), '採藥 50 應該看得到霧隱草'); P.prof.cai.lv = 0;
    let snake = 0; for (let d = 0; d < 200; d++) { S.t = (40 + d) * 1440 + 720; if (shown('赤石廢礦', O.GN_SNAKE)) snake++; }
    out.snakeRate = snake / 200; ok(snake > 40 && snake < 100, '蛇蛻每天 35% 出現，200 天出現 ' + snake);

    // 3. 採過不能再採，隔天天亮補回；採過的畫成另一個樣子
    at(1, 9, 'clear'); P.fat = 0; P.inv = P.inv.filter(i => i.id !== 'herb_zx');
    const zk = +nodes('青霧藥林', O.GN_ZX)[0]; P.x = zk % MW; P.y = ((zk / MW) | 0) - 1;
    if (!passable(P.x, P.y)) P.y += 2;
    const t0 = S.t, xp0 = P.prof.cai.xp + P.prof.cai.lv * 100, v0 = nodeVar(zk);
    doGather(zk); const got = countItem('herb_zx');
    out.once = { got, mins: S.t - t0, fat: +P.fat.toFixed(2), var: [v0, nodeVar(zk)] };
    ok(got >= 1 && got <= 3, '止血草叢採到 ' + got);
    ok(S.t - t0 === 30, '採藥應花半小時（V2-AB：舊版 1 小時），花了 ' + (S.t - t0));
    ok(P.prof.cai.xp + P.prof.cai.lv * 100 > xp0, '採藥熟練沒漲');
    ok(nodePicked(zk) && nodeVar(zk) === v0 + 1, '採過沒記下或沒換樣子');
    doGather(zk); ok(countItem('herb_zx') === got && S.t - t0 === 30, '採過還能再採');
    S.t = (Math.floor((S.t - 360) / 1440) + 1) * 1440 + 360; ok(!nodePicked(zk), '隔天天亮沒補回');
    // 挖礦：2 小時、挖礦熟練、疲累照舊版 10（礦鎬 ×0.85）
    const fk = +nodes('赤石廢礦', O.GN_FE)[0]; P.x = fk % MW; P.y = ((fk / MW) | 0) - 1; P.fat = 0; const t1 = S.t, ore0 = countItem('ore_fe'), hp0 = P.hp = maxHp();
    doGather(fk); out.ore = { mins: S.t - t1, got: countItem('ore_fe') - ore0, fat: +P.fat.toFixed(2), kuang: P.prof.kuang.xp };
    ok(S.t - t1 === 120 && countItem('ore_fe') > ore0 && P.prof.kuang.xp > 0, '挖礦不對 ' + JSON.stringify(out.ore));
    // 7H：挖到一半被打斷，進度留著；當天回來只花剩下的
    const fk2 = +nodes('赤石廢礦', O.GN_FE)[1]; P.x = fk2 % MW; P.y = ((fk2 / MW) | 0) - 1; const PT0 = passTime; passTime = function (m, o) { PT0(40, o); return false; };
    try { doGather(fk2); } finally { passTime = PT0; }
    const t3 = S.t; ok(!nodePicked(fk2) && gatherLeft(fk2, 120) === 80 && /進度留著/.test(lastLog()), '被打斷的進度沒留 ' + gatherLeft(fk2, 120) + ' ' + lastLog());
    doGather(fk2); ok(nodePicked(fk2) && S.t - t3 === 80, '接著挖沒照剩下的算 ' + (S.t - t3));
    P.prof.kuang.lv = 0; ok(Math.abs(gatherFat('ore') - 10) < 1e-9, '挖礦疲累應為 10'); addItem('pickaxe', 1); ok(Math.abs(gatherFat('ore') - 8.5) < 1e-9, '帶礦鎬應為 8.5'); takeItems('pickaxe', 1);

    // 4. 產量與熟練：採藥 50 有四成雙份，平均產量變多
    const avg = (lv) => { P.prof.cai.lv = lv; let s = 0; for (let i = 0; i < 600; i++) s += gatherYield(GN[O.GN_ZX]); return s / 600; };
    S.log.length = 0; out.yield0 = +avg(0).toFixed(2); out.yield50 = +avg(50).toFixed(2); P.prof.cai.lv = 0; P.inv = P.inv.filter(i => !['herb_zx', 'vine_du'].includes(i.id));
    ok(out.yield0 > 1.3 && out.yield0 < 1.7 && out.yield50 > out.yield0 * 1.25, '採藥熟練對產量沒有影響 ' + out.yield0 + ' / ' + out.yield50);

    // 5. 青霧藥林採藥驚動毒蟲（夏 ×1.5）；採藥 75 不怕；赤石廢礦挖礦落石
    at(1, 12, 'clear'); P.x = zk % MW; P.y = ((zk / MW) | 0) - 1; if (!passable(P.x, P.y)) P.y += 2;
    const n0 = S.ents.length; let tries = 0; while (S.ents.length === n0 && tries++ < 300) gatherMishap('青霧藥林', 'herb');
    const bug = S.ents[S.ents.length - 1]; out.bug = { tries, near: mdist(bug, P), mon: bug.mon };
    ok(S.ents.length === n0 + 1 && bug.mon === 'bug' && mdist(bug, P) === 1, '毒蟲沒冒出來 ' + JSON.stringify(out.bug));
    S.ents.pop(); P.prof.cai.lv = 75; learnSk('cai_bug', 'teach'); for (let i = 0; i < 300; i++) gatherMishap('青霧藥林', 'herb'); ok(S.ents.length === n0, '採藥 75 還會驚動毒蟲'); P.prof.cai.lv = 0;
    P.hp = maxHp(); let falls = 0; for (let i = 0; i < 300; i++) { const h = P.hp; gatherMishap('赤石廢礦', 'ore'); if (P.hp < h) { falls++; ok(h - P.hp >= 5 && h - P.hp <= 9, '落石傷害 ' + (h - P.hp)); P.hp = maxHp(); } }
    out.rockfall = falls / 300; ok(falls > 15 && falls < 50, '落石機率不對 ' + falls);

    // 6. 寒意：冬天野外上升、回屋裡下降；左上狀態卡發冷以上顯示階段；大雪每步多花時間
    at(3, 12, 'snow'); P.hp = maxHp(); P.sat = 100; P.fat = 0; P.cold = 0; P.x = 30; P.y = 60; while (!passable(P.x, P.y)) P.x++;
    passTime(240, {}); out.coldOut4h = +P.cold.toFixed(1);
    ok(P.cold > 10, '冬天雪天在野外 4 小時寒意只有 ' + P.cold);
    P.cold = 45; refreshHUD(); out.tag = $('tags').textContent; ok(out.tag.includes('發冷'), '狀態卡沒顯示發冷');
    P.x = 96; P.y = 17; passTime(120, {}); out.coldIn2h = +P.cold.toFixed(1); ok(Math.abs(P.cold - 33) < 0.01, '屋裡 2 小時應退 12，剩 ' + P.cold);
    P.x = 83; P.y = 30; passTime(60, {}); ok(Math.abs(P.cold - 30) < 0.01, '鎮上 1 小時應退 3');
    P.x = 30; P.y = 60; while (!passable(P.x, P.y)) P.x++; P.pace = 0; const st = []; for (let i = 0; i < 20; i++) st.push(stepMins()); out.snowStep = st.reduce((a, b) => a + b) / 20;
    SHL_TIME._force({ wx: 'clear' }); P.pace = 0; ok(stepMins() + stepMins() === 2 && Math.abs(out.snowStep - 1 / 0.85) < 0.15, '下雪野外每步應約 1.18 分（V2-PH：晴天一步 1 分），算出 ' + out.snowStep);
    // 凍僵扣血、不回血；疲累 ×1.2
    P.cold = 95; P.hp = 50; P.fat = 0; at(3, 23, 'blizzard'); passTime(60, {}); out.numb = { hp: +P.hp.toFixed(2), fat: +P.fat.toFixed(2) };
    ok(P.hp < 50, '凍僵沒扣血');

    // 7. 撿柴：撞樹兩下才撿（7Q：第一下只冒說明、不花時間；V2-UA：不出選單，跑條；測試開了 ACT_FAST 立刻跑完），1 小時、野營熟練、照地點柴多中少
    at(1, 10, 'clear'); P.cold = 0; P.hp = maxHp(); let tx = -1, ty = -1;
    for (const k in NODE_AT) { if (NODE_AT[k].a !== '青霧藥林') continue; const x0 = k % MW, y0 = (k / MW) | 0; for (let y = y0 - 6; y < y0 + 6 && tx < 0; y++) for (let x = x0 - 6; x < x0 + 6; x++) if (OB[K(x, y)] === O.TREE && passable(x, y + 1) && !entAt(x, y + 1)) { tx = x; ty = y; break; } if (tx >= 0) break; }
    S.ents = S.ents.filter(e => e.k !== 'mon');   // 藥林的狼走近會擋掉撿柴（dangerNear），這裡不驗牠
    P.x = tx; P.y = ty + 1; const woodN = () => countItem('wood') + countItem('wood_wet'), w0 = woodN(), t2 = S.t, y0 = P.prof.ying.lv * 100 + P.prof.ying.xp, ta = areaAt(tx, ty), rg = SHL_DATA.CAMP.GATHER.yield[(ta && SHL_DATA.WILDS[AREA_ID[ta[0]]] || {}).wood || '中']; tryMove(0, -1);
    const first = { mins: S.t - t2, got: woodN() - w0, bub: SAYS.some(s => s.info && /再撞一下或按 F：撿柴/.test(s.all)) }; ok(!first.mins && !first.got && first.bub && !ACT, '撞樹第一下只冒說明 ' + JSON.stringify(first));
    tryMove(0, -1);
    const btn = !PANEL && !HEAD;
    out.wood = { got: woodN() - w0, rg, mins: S.t - t2, ying: P.prof.ying.lv * 100 + P.prof.ying.xp - y0 };
    ok(btn && S.t - t2 === 60 && out.wood.got >= rg[0] && out.wood.got <= rg[1] && out.wood.ying > 0, '撿柴不對 ' + JSON.stringify(out.wood));

    // 8. 撞採集點直接採（不出選單）
    at(1, 9, 'clear'); S.nodes = {}; const qk = +nodes('枯骨獸徑', O.GN_QX)[0]; P.x = qk % MW; P.y = ((qk / MW) | 0) + 1; let dy = -1; if (!passable(P.x, P.y)) { P.y -= 2; dy = 1; }
    for (const e of S.ents) if (e.k === 'mon') e.dead = 1;   // 枯骨獸徑有狼，附近有敵人就不能採
    const q0 = countItem('leaf_qx'); tryMove(0, dy); ok(countItem('leaf_qx') === q0, '撞採集點第一下就採了'); tryMove(0, dy);
    ok(!PANEL && !HEAD && countItem('leaf_qx') > q0, '撞清心葉叢（兩下）沒採到');
    // 標示：沒採的點算採得到，採過就不算（畫面靠這個閃星、描黃邊）
    const gk1 = Object.keys(NODE_AT).find(k => nodePicked(+k)), gk0 = Object.keys(NODE_AT).find(k => nodeShown(+k) && !nodePicked(+k));
    ok(gk1 && !canGather(+gk1) && gk0 && canGather(+gk0), '採得到的標示不對');
    SHL_TIME._force({});
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'gather ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
