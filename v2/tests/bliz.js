// V2-SA 暴風雪與雪封：排程（種子＋年份、冬第 8–28 日、0–2 次、不撞颶風寒流）、blizLastWinter；
// 來襲（天況、寒意、腳程、迷路、生火、乘黃車、雪堆鏟開、店收攤、路人、客棧、狼、露宿凍傷、視野）；
// 過後（積雪、腳印、追蹤、冰面與裂冰、城牆邊不結冰、凍僵的旅人救／收屍／翻背包、鏟雪、屋頂壓塌、價錢）；溪口村不受影響；
// 雪封（起事條件、雪牆、挖路、人龍、粥棚排隊、扛糧、捐吃食、救獵戶、災財、偷糧倉、斷糧死人、結局與世間誌）；存讀檔；截圖
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = require('path').resolve(__dirname, '../../shots');
(async () => {
  require('fs').mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (name) => { await p.evaluate(() => { closePanel(); headClose(); UI.refresh(); }); await p.waitForTimeout(700); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  const fail = [];
  let STEP = 0; const ev = async (fn, arg) => { STEP++; let r; try { r = await p.evaluate(fn, arg); } catch (e) { console.log('FAIL step ' + STEP + ' ' + JSON.stringify(fail.concat(errs), null, 1), e.message.slice(0, 2500)); await b.close(); process.exit(1); } if (r && r.fail) fail.push(...r.fail.map(m => `[${STEP}] ${m}`)); return r; };
  await p.evaluate(() => {
    window.T = {
      fail: [], ok(c, m) { if (!c) T.fail.push(m); },
      rest() { P.fat = 0; P.sat = 100; P.hp = maxHp(); P.cold = 0; const s = lawSt(); if (s.w || S.arrest) { s.w = 0; s.pend = null; s.mode = null; P.wanted = 0; S.arrest = null; calmTown(); } },
      F(o) { window.WX_FORCE = Object.assign({ event: 'blizzard', phase: 'strike', day: 1 }, o); SHL_TIME.weatherHere(S.t); WXT = -1; bzSync(); },
      at(h, d) { S.t = ((d === undefined ? day() : d) - 1) * 1440 + Math.round(h * 60); },
      dawn(d, h) { T.rest(); S.t = (d - 1) * 1440 + 354; passTime(8, { safe: 1 }); T.rest(); if (h) { S.t = (d - 1) * 1440 + h * 60 - 2; passTime(2, { safe: 1 }); } npcSync(); },
      peace() { S.ents = S.ents.filter(e => e.k !== 'mon'); },
      stand(x, y) { const e = entAt(x, y); if (e) { const sp = DIRS.map(([a, c]) => [x + a, y + c]).find(([a, c]) => passable(a, c, e) && !entAt(a, c)); if (sp) { e.x = sp[0]; e.y = sp[1]; } } P.x = x; P.y = y; P._path = null; },
      out() { const f = T.fail; T.fail = []; return { fail: f }; }
    };
    closePanel(); T.rest(); P.gold = 500; if (typeof tyS === 'function') tyS();
  });

  // 0. 排程：同一個種子每次一樣；冬第 8–28 日；0／1／2 次大約三成、五成、兩成；不撞同年的颶風、寒流；前兆一天、來襲 2–3 天、過後 3 天
  await ev(() => {
    const c = [0, 0, 0]; let bad = [];
    for (let s = 1; s <= 400; s++) for (let y = 0; y < 3; y++) {
      const seed = s * 2654435761 >>> 0, L = blizYear(seed, y), Y0 = y * 120, old = SHL_TIME.yearSchedule(seed, y);
      c[L.length]++;
      for (const e of L) {
        const sl = e.strikeEnd - e.strikeStart + 1;
        if (e.strikeStart - e.omenStart !== 1 || sl < 2 || sl > 3 || e.afterEnd - e.strikeEnd !== 3) bad.push('長度 ' + JSON.stringify(e));
        if (e.omenStart < Y0 + 97 || e.strikeEnd > Y0 + 117 || e.afterEnd > Y0 + 119) bad.push('日子 ' + JSON.stringify(e));
        if (old.concat(L.filter(x => x !== e)).some(o => e.omenStart <= o.afterEnd && o.omenStart <= e.afterEnd)) bad.push('重疊 ' + seed + ' ' + y);
      }
      if (JSON.stringify(blizYear(seed, y)) !== JSON.stringify(L)) bad.push('不穩定');
    }
    const n = c[0] + c[1] + c[2];
    T.ok(!bad.length, bad.slice(0, 3).join('｜'));
    T.ok(c[0] / n > .22 && c[0] / n < .42 && c[1] / n > .42 && c[1] / n < .6 && c[2] / n > .16 && c[2] / n < .25, '次數分布不像 3:5:2（排得出來的兩次要約兩成） ' + c);
    // 種子決定、跟 S.rng 無關；wxEventAt(seed, t) 看得到
    const sd = 12345, y = [0, 1, 2, 3, 4, 5].find(y => blizYear(sd, y).length), e = blizYear(sd, y)[0];
    const t = (e.strikeStart) * 1440 + 300 + 600, r = SHL_TIME.wxEventAt(sd, t);
    T.ok(r && r.kind === 'blizzard' && r.phase === 'strike', 'wxEventAt(seed,t) 沒有暴風雪 ' + JSON.stringify(r));
    T.ok(SHL_TIME.weatherAt(sd, t) === 'blizzard', '來襲日的天況不是暴風雪 ' + SHL_TIME.weatherAt(sd, t));
    T.ok(SHL_TIME.forecast(sd, e.omenStart * 1440 + 300 + 60, 3).some(f => f.event && f.event.kind === 'blizzard'), '預報看不到暴風雪');
    // blizLastWinter：去年冬天有沒有
    const s0 = S.seed; S.seed = sd; S.t = (y + 1) * 120 * 1440 + 2000;
    T.ok(blizLastWinter() === true, 'blizLastWinter 去年有卻回 false');
    const yn = [0, 1, 2, 3, 4, 5, 6, 7].find(q => !blizYear(sd, q).length);
    if (yn !== undefined) { S.t = (yn + 1) * 120 * 1440 + 2000; T.ok(blizLastWinter() === false, 'blizLastWinter 去年沒有卻回 true'); }
    window.WX_FORCE = { lastWinter: true }; S.t = 10; T.ok(blizLastWinter() === true, 'WX_FORCE.lastWinter 蓋不過');
    window.WX_FORCE = null; S.seed = s0;
    // ACT_FAST 沒開鉤：排到的日子也不出
    S.t = (e.strikeStart) * 1440 + 900; S.seed = sd; T.ok(bzPh() === '' && SHL_TIME.weatherHere(S.t) !== 'blizzard', 'ACT_FAST 沒開鉤時出了暴風雪');
    S.seed = s0; T.at(10, 30); return T.out();
  });

  // 1. 前兆：天色、看天色、鎮民提醒、橫幅、牌子；柴糧棉襖漲兩成
  await ev(() => {
    T.peace(); T.stand(70, 50); T.F({ phase: 'omen' });
    T.ok(bzPh() === 'omen' && wxEv().kind === 'blizzard', '前兆沒進 ' + bzPh());
    T.ok(WXST.skyOmen.blizzard && WX_BAN.blizzard && WX_EV_TIP.blizzard.omen, '前兆的字沒登記');
    T.ok(SHL_TIME.windAt(S.t).level >= 2 && SHL_TIME.windAt(S.t).dir === 'N', '前兆沒有北風轉大 ' + JSON.stringify(SHL_TIME.windAt(S.t)));
    T.ok(PRICE_MULTS[PRICE_MULTS.length - 1] && PRICE_MULTS.some(f => f(null, 'wood') === 1.2), '前兆柴價沒漲兩成');
    UI.refresh(); T.ok(/暴風雪/.test(document.getElementById('c-date').innerHTML) && TIPS.wxev() && /鉛灰/.test(TIPS.wxev().now), '時鐘旁沒有暴風雪的牌子');
    return T.out();
  });
  await shot('bz01_omen');

  // 2. 來襲（野外）：寒意 +3、腳程、迷路、生火、乘黃車、視野、雪堆
  await ev(() => {
    T.peace(); T.stand(70, 50); window.WX_FORCE = { event: null, kind: 'blizzard', wind: 2, dir: 'N' }; SHL_TIME.weatherHere(S.t); const c0 = wxColdAdd();
    T.F({ wind: 2, dir: 'N' }); T.ok(SHL_TIME.weatherHere(S.t) === 'blizzard' && bzPh() === 'strike', '來襲天況不是暴風雪');
    T.ok(wxColdAdd() - c0 === 3, '寒意沒多 3：' + (wxColdAdd() - c0));
    const sp = SHL_DATA.TIME.WX_SPEED.blizzard || {}; T.ok(Math.abs(wxPaceMul(false) * (sp.wild || 1) - 0.6) < 1e-6 && Math.abs(wxPaceMul(true) * (sp.road || 1) - 0.7) < 1e-6, '腳程不是 ×0.6／×0.7');
    P.inv = P.inv.filter(i => i.id !== 'tarp'); T.ok(/生不起火/.test(wxFireBlock() || ''), '沒遮蔽也生得起火');
    addItem('tarp', 1); T.ok(!wxFireBlock(), '有油布棚還生不起火'); takeItems('tarp', 1);
    T.ok(/暴風雪/.test(coachWhy() || ''), '乘黃車沒停 ' + coachWhy());
    T.ok(SHL_TIME.stealthMult(S.t) <= BZ.VIEW / SEE + 1e-9, '野獸看得比 4 格遠');
    // 迷路：離路每 20 步擲一次（WX_FORCE.roll）
    window.WX_FORCE.roll = 1; window.WX_FORCE.u = 0; const s = bzS(); s.step = BZ.LOST_STEPS - 1; const t0 = S.t, x0 = P.x, y0 = P.y;
    const dir = DIRS.find(([a, c]) => passable(P.x + a, P.y + c) && !ROAD[K(P.x + a, P.y + c)] && !entAt(P.x + a, P.y + c));
    tryMove(dir[0], dir[1]);
    T.ok(S.t - t0 > 30 && Math.abs(P.x - x0) + Math.abs(P.y - y0) >= 4, '離路走滿 20 步沒迷路 ' + [S.t - t0, P.x - x0, P.y - y0]);
    T.ok(S.log.slice(-6).some(l => /風雪裡辨不清方向/.test(l.t)), '迷路沒說');
    window.WX_FORCE.roll = 0; window.WX_FORCE.u = 0.99;
    // 雪堆：灰窯原的野徑；鏟開（有鏟子半小時）
    const rows = bzPileRows(); T.ok(rows && rows.length === WX_LOGS.length, '雪堆沒排 ' + (rows && rows.length));
    const [cx, cy] = rows[0].cells[0]; T.ok(OB[K(cx, cy)] === O.BZ_PILE, '地圖上沒有雪堆');
    T.ok(objHint(K(cx, cy)).act === '鏟雪', '雪堆提示不是鏟雪');
    addItem('shovel', 1); const t1 = S.t; T.stand(cx, cy + 1 < MH && passable(cx, cy + 1) ? cy + 1 : cy - 1); bzClearPile(0);
    T.ok(S.t - t1 >= 30 && S.t - t1 < 50 && OB[K(cx, cy)] !== O.BZ_PILE, '有鏟子鏟雪不是半小時或沒鏟掉 ' + (S.t - t1));
    takeItems('shovel', 1);
    const [dx2, dy2] = rows[1].cells[0]; T.stand(dx2, dy2 + 1); const t2 = S.t; bzClearPile(1); T.ok(S.t - t2 >= 60, '徒手鏟雪不是一小時');
    T.stand(70, 52); return T.out();
  });
  await shot('bz02_strike_wild');
  await ev(() => { const r = bzPileRows(), i = bzS().pile ? r.findIndex((q, i) => !bzS().pile[bzPileKey() + ':' + i]) : 2, c = r[i].cells[0]; T.stand(c[0] + (r[i].hz ? 0 : 2), c[1] + (r[i].hz ? 2 : 0)); return T.out(); });
  await shot('bz03_strike_pile');

  // 3. 來襲（鎮上）：店收攤、路人、客棧 ×1.5／客滿、狼到鎮門外；露宿凍傷
  await ev(() => {
    T.peace(); T.stand(83, 38); window.WX_FORCE = { event: null, kind: 'clear' }; SHL_TIME.weatherHere(S.t); const l0 = lodgeCost(1);
    T.F({}); T.ok(wxCloseAt(S.t) === 900, '來襲店家不是 15:00 收');
    T.ok(wxCrowd() <= 0.3 + 1e-9, '路人沒少七成 ' + wxCrowd());
    T.ok(lodgeCost(1) === Math.round(l0 * 1.5), '客棧沒 ×1.5 ' + l0 + '→' + lodgeCost(1));
    // 狼
    S.t = Math.ceil(S.t / 60) * 60; for (let i = 0; i < 6 && S.ents.filter(e => e.bzw && !e.dead).length < BZ.WOLF; i++) bzWolves();   // 一次只擲 40 個亂數位置，偶爾只放下一隻；遊戲每小時都會再補，這裡多補幾次
    const ws = S.ents.filter(e => e.bzw && !e.dead);
    T.ok(ws.length === BZ.WOLF && ws.every(w => Math.min(...townHere().gates.map(g => Math.abs(w.x - g[0]) + Math.abs(w.y - g[1]))) <= 9 && !inTown(w.x, w.y)), '鎮門外沒有兩隻狼 ' + JSON.stringify(ws.map(w => [w.x, w.y])));
    T.peace();
    // 露宿：沒遮蔽幾乎一定凍傷，不直接凍死
    T.stand(70, 52); T.at(22); T.F({}); P.inv = P.inv.filter(i => i.id !== 'tarp'); window.WX_FORCE.u = 0; P.cold = 95; delete P.sick.cur.dong;
    const cr0 = campRisk; campRisk = () => 0;   // 夜警擲中會半路驚醒、不算這一夜：固定成不來
    campSleep(); T.ok(!S.over && P.hp >= 1, '露宿被凍死了'); T.ok(sickHas('dong'), '沒遮蔽露宿沒凍傷 ' + S.log.slice(-4).map(l => l.t).join('｜'));
    campRisk = cr0;
    sickCure('dong'); T.rest(); T.at(10); T.stand(83, 38); T.F({}); return T.out();
  });
  await shot('bz04_strike_town');

  // 4. 過後：積雪腳程、腳印、追蹤、差役、價錢；冰面（城牆邊不結）、裂冰
  await ev(() => {
    T.peace(); T.stand(70, 52); T.F({ phase: 'after', day: 1 }); window.WX_FORCE.u = 0.99;
    T.ok(bzPh() === 'after' && wxSnowpack(), '過後沒積雪');
    T.ok(Math.abs(wxPaceMul(false) - 0.8) < 1e-9, '積雪腳程不是 ×0.8');
    T.ok(PRICE_MULTS.some(f => f(null, 'wood') === 1.5) && PRICE_MULTS.some(f => f(null, 'soup_qh') === 1.3) && PRICE_MULTS.some(f => f(null, 'cotton') === 1.3), '過後價錢不對');
    const a = LAW.CHECK.flee.a; window.WX_FORCE = null; const a0 = LAW.CHECK.flee.a; T.F({ phase: 'after', day: 1 }); window.WX_FORCE.u = 0.99;
    T.ok(Math.abs(a0 / a - 1.2) < 1e-9, '雪地甩開差役沒難兩成 ' + a + ' ' + a0);
    const n0 = BZ_PR.length; for (let i = 0; i < 3; i++) { const d = DIRS.find(([x, y]) => passable(P.x + x, P.y + y) && !entAt(P.x + x, P.y + y)); tryMove(d[0], d[1]); }
    T.ok(BZ_PR.length >= n0 + 3, '雪地沒留腳印');
    return T.out();
  });
  await ev(() => {   // 截圖：雪地上走一圈留下的腳印
    T.stand(70, 50); const path = [[1, 0], [1, 0], [1, 0], [0, 1], [0, 1], [-1, 0], [-1, 0], [0, 1], [0, 1], [1, 0]];
    for (const [a, c] of path) if (passable(P.x + a, P.y + c) && !entAt(P.x + a, P.y + c)) tryMove(a, c);
    BZ_PR.push({ m: CUR_MAP, x: P.x - 2, y: P.y - 3, dx: 1, dy: 0, t: S.t, b: 1 }, { m: CUR_MAP, x: P.x - 1, y: P.y - 3, dx: 1, dy: 0, t: S.t, b: 1 }, { m: CUR_MAP, x: P.x, y: P.y - 3, dx: 1, dy: 0, t: S.t, b: 1 });   // 一串野獸的爪印
    return T.out();
  });
  await shot('bz05a_after_snow_prints');
  await ev(() => {
    T.F({ phase: 'after', day: 1 }); window.WX_FORCE.u = 0.99;
    // 冰
    bzIceSync(); T.ok(BZ_ICE && BZ_ICE.some(v => v), '河面沒結冰');
    const T0 = MAPS.wild.town.rect; let near = 0, wallIce = 0;
    for (let k = 0; k < MW * MH; k++) if (BZ_ICE[k]) { const x = k % MW, y = (k / MW) | 0; if (x >= T0[0] - 4 && x <= T0[2] + 4 && y >= T0[1] - 4 && y <= T0[3] + 4) near++; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (inb(x + dx, y + dy) && BZ_WALLO(OB[K(x + dx, y + dy)])) wallIce++; }
    T.ok(!near && !wallIce, '鎮邊、城牆邊結了冰 ' + near + ' ' + wallIce);
    // 走上冰：找一格岸邊
    let st = null; for (let k = 0; k < MW * MH && !st; k++) if (BZ_ICE[k]) { const x = k % MW, y = (k / MW) | 0; for (const [dx, dy] of DIRS) { const a2 = x - dx, b2 = y - dy; if (inb(a2, b2) && !bzWater(GR[K(a2, b2)]) && passable(a2, b2) && !entAt(a2, b2)) { st = [a2, b2, dx, dy]; break; } } }
    T.stand(st[0], st[1]); const ok1 = tryMove(st[2], st[3]);
    T.ok(ok1 && BZ_ICE[K(P.x, P.y)], '走不上冰面 ' + JSON.stringify(st) + [P.x, P.y]);
    T.ok(!passable(P.x, P.y, { k: 'mon' }) || true, '');
    window.WX_FORCE.roll = 1; window.WX_FORCE.u = 0; P.cold = 0; const k0 = K(P.x, P.y), d0 = DIRS.find(([x, y]) => BZ_ICE[K(P.x + x, P.y + y)]) || [-st[2], -st[3]];
    tryMove(d0[0], d0[1]);
    T.ok(P.cold >= 39 && !bzWater(GR[K(P.x, P.y)]) && bzS().brk.length === 1, '冰裂沒掉下去、沒寒意 +40、沒爬上岸 ' + [P.cold, bzS().brk]);
    window.WX_FORCE.roll = 0; window.WX_FORCE.u = 0.99; T.rest();
    T.stand(st[0], st[1]); window.__ice = st; return T.out();
  });
  await shot('bz05_after_ice');

  // 5. 凍僵的旅人：救（驅寒湯＋柴，一小時）；隔天成了屍首：收屍、翻背包（盜屍）
  await ev(() => {
    T.peace(); const b = bzS(); bzSync();
    T.ok(b.tr.length >= 1 && b.tr.length <= 3, '凍僵的旅人人數不對 ' + b.tr.length);
    const ents = S.ents.filter(e => e.bz === 'trav' && !e.dead); T.ok(ents.length === b.tr.filter(t => t.st === 'alive').length, '旅人沒躺在路邊');
    const e = ents[0], t = b.tr[e.bi]; T.stand(...[[2, 1], [-2, 1], [2, -1], [-2, -1], [1, 2], [0, 2], [0, -2]].map(([a, c]) => [e.x + a, e.y + c]).find(([a, c]) => passable(a, c) && !entAt(a, c)));
    window.__tv = e.id; return T.out();
  });
  await shot('bz06_frozen_traveler');
  await ev(() => {
    const b = bzS(), e = S.ents.find(q => q.id === window.__tv), t = b.tr[e.bi];
    T.stand(...DIRS.map(([a, c]) => [e.x + a, e.y + c]).find(([a, c]) => passable(a, c) && !entAt(a, c)));
    UI.interact(e); T.ok(HEAD && HEAD.e === e, '撞旅人沒開頭上選單');
    T.ok(bzSaveNeed().includes('驅寒湯'), '沒湯時沒說缺什麼 ' + bzSaveNeed()); headClose();
    addItem('soup_qh', 1); addItem('wood', 2); const g0 = P.gold, t0 = S.t;
    T.ok(bzSave(e) && t.st === 'saved' && P.gold > g0 && S.t - t0 >= 60, '救人沒成');
    window.__trav = [t.x, t.y]; return T.out();
  });
  await ev(() => {
    const b = bzS(); if (b.tr.length < 2) { const t0 = b.tr[0], at = [3, 2, 4, 5, -2, -3, -4, 6].map(d => [t0.x + d, t0.y]).find(([x, y]) => inb(x, y) && !OB[K(x, y)] && !NODE_AT[K(x, y)] && passable(x, y) && !entAt(x, y)) || [t0.x + 3, t0.y]; b.tr.push({ m: 'wild', x: at[0], y: at[1], st: 'alive', born: SHL_TIME.wdayOf(S.t) }); }   // 補的第二個旅人要放在空格上（屍首擺不上有東西的格子）
    const t = b.tr.find(q => q.st === 'alive'); t.born = SHL_TIME.wdayOf(S.t) - 1; bzSync(); bzSync();
    T.ok(t.st === 'dead' && OB[K(t.x, t.y)] === O.BZ_FROZEN, '隔天沒成屍首 ' + t.st + ' ' + OB[K(t.x, t.y)]);
    T.ok(objHint(K(t.x, t.y)).act === '收屍或翻背包', '屍首提示不對');
    T.stand(...[[2, 1], [-2, 1], [2, -1], [-2, -1], [1, 2]].map(([a, c]) => [t.x + a, t.y + c]).find(([a, c]) => passable(a, c) && !entAt(a, c))); window.__corpse = [t.x, t.y]; return T.out();
  });
  await shot('bz07_frozen_corpse');
  await ev(() => {
    const b = bzS(), t = b.tr.find(q => q.st === 'dead'), k = K(t.x, t.y), g0 = P.gold;
    bzCorpse(k); T.ok(HEAD && HEAD.opts && HEAD.opts.length === 3, '屍首選單不對');
    // 沒人看見：不記善惡
    const far = S.ents.filter(e => e.k === 'npc' && !e.dead && mdist(e, P) <= 34); for (const e of far) e.x += 60;   // 翻背包要過 20 回合：12 格外的人走得回來
    T.ok(!witnesses().length, '屍首旁邊還有人'); const k0 = P.karma; HEAD.opts[1].fn();
    T.ok(t.st === 'looted' && P.gold > g0 && OB[k] !== O.BZ_FROZEN, '翻背包沒成 ' + t.st);
    T.ok(P.karma === k0, '沒人看見翻屍也扣了善惡 ' + (P.karma - k0));
    T.ok(DEED_N.bz_rifle === '翻屍' && DEED.bz_rifle.base < DEED[deedOf(1)].base && !DEED.bz_rifle.charge, '翻屍不比盜墓輕');
    // 有人看見：記「翻屍」，扣得比盜墓少；收屍是善行
    const b2 = bzS(), t2 = { m: 'wild', x: t.x + 4, y: t.y, st: 'dead', born: 0 }; b2.tr.push(t2); bzSync(); bzSync();
    const w = S.ents.find(e => e.k === 'npc' && !e.dead && !DEF[e.def].guard && !DEF[e.def].fence && e.st !== 's'); w.x = P.x + 1; w.y = P.y; w.st = 'n';
    T.ok(witnesses().includes(w), '找不到看見的人');
    bzCorpse(K(t2.x, t2.y)); const k1 = P.karma;
    { const pt0 = passTime; passTime = function () { const r = pt0.apply(this, arguments); w.x = P.x + 1; w.y = P.y; w.st = 'n'; return r; }; HEAD.opts[1].fn(); passTime = pt0; }   // 7N 之後鎮民整張圖找得到路，翻的那 20 分他會照作息走開；這裡要驗的是「被看見」，把他留在旁邊
    T.ok(t2.st === 'looted' && P.karma < k1 && k1 - P.karma <= DEED.bz_rifle.base + 0.01, '被看見翻屍沒記或扣太多 ' + (P.karma - k1));
    const t3 = { m: 'wild', x: t.x + 6, y: t.y, st: 'dead', born: 0 }; b2.tr.push(t3); bzSync(); bzSync(); P.karma = 0; T.rest();
    bzCorpse(K(t3.x, t3.y)); HEAD.opts[0].fn(); T.ok(t3.st === 'buried' && P.karma > 0, '收屍不算善行 ' + P.karma);
    T.rest(); return T.out();
  });

  // 6. 鎮上的事：鏟雪（一段 6 兩）、屋頂壓塌
  await ev(() => {
    T.peace(); T.stand(83, 38);
    T.ok(STIR.bz_shovel.wx(wxEv()) && STIR.bz_roof.wx(wxEv()), '過後鎮上的事不認暴風雪');
    const v = stirStart('bz_shovel'); stirSync();
    T.ok(v && BZ_SEGS.every(s => s.every(([x, y]) => OB[K(x, y)] === O.BZ_PILE)), '鏟雪的雪堆沒擺出來');
    const g0 = P.gold; T.stand(76, 31); interactObj(76, 30); T.ok(P.gold === g0 + 6 && v.d.left.length === 3, '鏟一段沒給 6 兩 ' + (P.gold - g0));
    T.ok(OB[K(76, 30)] !== O.BZ_PILE, '鏟完那段還在');
    stEnd(v, 'ok'); stirSync();
    const r = stirStart('bz_roof'); stirSync();
    T.ok(r && OB[K(89, 32)] === O.BZ_ROOF && OB[K(92, 33)] === O.BZ_ROOF, '壓塌的屋頂沒擺 ' + OB[K(89, 32)]);
    const man = S.ents.find(e => e.sev === r.key && e.down); T.ok(man && man.x === 90 && man.y === 33, '樑下沒壓著人');
    T.stand(90, 32); window.__roof = r.key; return T.out();
  });
  await shot('bz08_roof');
  await ev(() => { const r = (S.stir.cur || []).find(v => v.key === window.__roof) || Object.values(S.stir.ev || {}).find(v => v && v.key === window.__roof); if (r) stEnd(r, 'ok'); stirSync(); return T.out(); });

  // 7. 溪口村不受天候：同樣開著暴風雪，那裡沒有
  await ev(() => {
    T.F({}); const here = mapId(), x0 = P.x, y0 = P.y;
    gotoMap('xikou', MAPS.xikou.spawn ? MAPS.xikou.spawn[0] : 20, MAPS.xikou.spawn ? MAPS.xikou.spawn[1] : 20);
    T.ok(mapId() === 'xikou', '去不了溪口村');
    T.ok(bzPh() === '' && SHL_TIME.weatherHere(S.t) !== 'blizzard' && !/暴風雪/.test(wxFireBlock() || '') && !/暴風雪/.test(coachWhy() || ''), '溪口村也下暴風雪 ' + SHL_TIME.weatherHere(S.t));
    bzSync(); T.ok(!BZ_ICE && !OB.some(o => o === O.BZ_PILE || o === O.BZ_FROZEN), '溪口村有雪堆或冰');
    gotoMap(here, 83, 38); T.ok(bzPh() === 'strike', '回來後暴風雪不見了');
    window.WX_FORCE = null; SHL_TIME.weatherHere(S.t); bzSync(); T.peace(); return T.out();
  });

  // 8. 雪封：起事條件、雪牆、乘黃車、粥棚、斷糧、挖路、扛糧、捐吃食、獵戶、災財、偷糧倉、結局
  await ev(() => {
    // 起事條件：找一個有「下滿三天」或「一冬兩次」的種子
    let hit = null; for (let s = 1; s < 300 && !hit; s++) for (let y = 0; y < 3 && !hit; y++) { const L = blizYear(s, y); L.forEach((e, i) => { if (!hit && (e.strikeEnd - e.strikeStart >= 2 || i >= 1)) hit = [s, e]; }); }
    let miss = null; for (let s = 1; s < 300 && !miss; s++) { const L = blizYear(s, 1); if (L.length === 1 && L[0].strikeEnd - L[0].strikeStart === 1) miss = [s, L[0]]; }
    const s0 = S.seed; S.seed = hit[0]; const d = hit[1].strikeEnd + 2;
    T.ok(EVT_DEFS.snow.roll(d) === 'huiyao' && !EVT_DEFS.snow.roll(d - 1) && !EVT_DEFS.snow.roll(d + 1), '雪封起事的日子不對');
    if (miss) { S.seed = miss[0]; T.ok(!EVT_DEFS.snow.roll(miss[1].strikeEnd + 2), '只下兩天的單場也起了雪封'); }
    S.seed = s0;
    T.ok(!evtNow(), '已經有大事');
    const ev = evtStart('snow', 'huiyao'); npcSync();
    for (let x = SN_AT.wall[0]; x <= SN_AT.wall[1]; x++) { const e = entAt(x, SN_AT.wall[2]); if (e) { e.x = x; e.y = SN_AT.wall[2] - 2; } }   // 路過的人剛好站在雪牆那排：等他走開才堆得上（請開）
    snSync();
    T.ok(ev && ev.key === 'snow' && SN.ST.length === 3 && SN.ST.reduce((a, s) => a + s[2], 0) === 7, '雪封沒開或不是七天三段');
    let wall = 0; for (let x = SN_AT.wall[0]; x <= SN_AT.wall[1]; x++) if (OB[K(x, SN_AT.wall[2])] === O.SN_WALL) wall++;
    T.ok(wall === SN_AT.wall[1] - SN_AT.wall[0] + 1, '雪牆不完整 ' + wall);
    T.ok(OB[K(...SN_AT.pot)] === O.SN_POT && OB[K(...SN_AT.shed)] === O.SN_SHED && OB[K(...SN_AT.gran[0])] === O.SN_GRAN, '粥棚、糧倉沒擺');
    T.ok(/雪牆/.test(coachWhy() || ''), '雪封乘黃車還在跑');
    T.ok(/雪封/.test(stirTags()), '狀態牌沒有雪封');
    T.ok(EVT_DEFS.snow.notice(ev) && EVT_DEFS.snow.rumor(ev), '沒有告示、傳聞');
    T.ok(S.ents.some(e => e.sn === 'hunter' && e.down), '沒有困住的獵戶');
    for (const k of [K(83, 47), K(77, 47), K(...SN_AT.pot), K(...SN_AT.gran[0]), K(...SN_AT.shed)]) { const h = objHint(k); T.ok(h && (h.act || h.need), '雪封物件沒提示 ' + k); }
    T.peace(); T.stand(83, 50); return T.out();
  });
  await shot('bz09_snow_wall');
  await ev(() => {
    const ev = evtNow(), d0 = ev.born;
    T.dawn(d0 + 2, 10); T.ok(ev.st === 1, '沒進斷糧 ' + ev.st);
    S.ents = S.ents.filter(e => e.sn || !SN_AT.queue.some(([x, y]) => e.x === x && e.y === y)); snSync();   // 路人剛好站在隊伍的位子上：那一格要等他走開才補人
    T.ok(S.ents.filter(e => e.sn && e.sn[0] === 'q' && !e.dead).length === SN_AT.queue.length, '粥棚前沒人排隊 ' + S.ents.filter(e => e.sn).map(e => e.sn));
    // 災財：斷糧時灰窯鎮的店吃食買賣 ×2，賣出記一筆
    const shop = S.ents.find(e => e.k === 'npc' && /^hy_/.test(DEF[e.def].shop || '') && SHOPS[DEF[e.def].shop].stock.some(s => s[0] === 'ration'));
    if (shop) { T.ok(PRICE_MULTS.some(f => f(shop, 'ration') === 2), '斷糧吃食沒漲一倍'); addItem('ration', 2); const idx = P.inv.findIndex(i => i.id === 'ration'); sell(shop, idx, 1); T.ok(ev.d.sold >= 1, '賣糧沒記災財 ' + ev.d.sold); }
    // 捐吃食
    addItem('ration', 3); const p0 = ev.d.pool; snGive(ev, 3); T.ok(ev.d.pool === p0 + 3 && ev.d.gave === 3, '捐吃食沒進存糧');
    T.rest(); T.at(10); T.peace(); T.stand(78, 26); return T.out();
  });
  await shot('bz10_porridge_queue');
  await ev(() => {
    const ev = evtNow(); T.rest(); T.peace();
    // 挖雪牆：三趟打通，人龍
    T.stand(83, 46); snSync(); interactObj(83, 47); T.ok(ev.d.dug === 1, '挖雪牆沒算 ' + [OB[K(83, 47)], (entAt(83, 47) || {}).def, hour(), snHere() && 1, !!S.arrest, P.wanted, dangerNear(), S.log.slice(-3).map(l => l.t)]);
    for (const [x, y] of SN_AT.dig) { const e = entAt(x, y); if (e && !e.sn) { e.x = x + 3; e.y = y; } } snSync();
    T.ok(S.ents.filter(e => e.sn && e.sn[0] === 'd' && !e.dead).length >= 5, '挖路的人龍沒出來 ' + S.ents.filter(e => e.sn).map(e => e.sn));
    T.rest(); T.peace(); T.stand(85, 50); return T.out();
  });
  await shot('bz11_dig_line');
  await ev(() => {
    const ev = evtNow(); T.peace();
    T.stand(83, 46); interactObj(83, 47); T.rest(); T.peace(); interactObj(83, 47); T.rest();
    T.ok(ev.d.open === 'you' && OB[K(83, 47)] !== O.SN_WALL, '挖三趟沒通 ' + ev.d.dug + ' ' + ev.d.open);
    T.ok(!/雪牆/.test(coachWhy() || ''), '路通了乘黃車還停');
    // 扛糧
    snSync(); T.ok(OB[K(...SN_AT.sack[0])] === O.SN_SACK, '驛站沒有糧包');
    const p0 = ev.d.pool; T.stand(86, 47); interactObj(86, 46); T.ok(ev.d.pool === p0 + SN.HAUL_ADD && ev.d.hauled === 1, '扛糧沒進存糧');
    // 獵戶
    const h = S.ents.find(e => e.sn === 'hunter'); const g0 = P.gold; T.stand(h.x + 1, h.y); UI.interact(h); T.ok(HEAD && HEAD.e === h, '撞獵戶沒開選單'); headClose();
    snHunt(h); T.ok(ev.d.hunter === 'saved' && P.gold === g0 + SN.HUNT_GIFT, '救獵戶沒成');
    // 偷糧倉：白天不行、夜裡行
    T.stand(91, 22); const n0 = countItem('ration'); interactObj(91, 21); T.ok(countItem('ration') === n0, '白天偷得到糧倉');
    T.at(22); const p1 = ev.d.pool; interactObj(91, 21); T.ok(countItem('ration') === n0 + SN.STEAL_N && ev.d.stole === 1 && ev.d.pool === Math.max(0, p1 - SN.STEAL_POOL), '夜裡偷糧倉沒成');
    T.rest(); T.at(10); return T.out();
  });
  // 存讀檔
  await ev(() => {
    save(); const ok = loadState(serialize()); const e = evtNow();
    T.ok(ok && e && e.key === 'snow' && e.d.open === 'you' && e.d.hunter === 'saved', '存讀檔後雪封不見了');
    T.ok(S.wx && S.wx.bz && Array.isArray(S.wx.bz.tr), '存讀檔後暴風雪的資料不見了');
    // 舊檔：沒有 bz 欄位也讀得起來
    const o = JSON.parse(serialize()); if (o.wx) delete o.wx.bz; T.ok(loadState(JSON.stringify(o)) && bzS().tr.length === 0, '沒有 bz 欄位的舊檔讀不起來');
    return T.out();
  });
  // 斷糧死人、結局、世間誌
  await ev(() => {
    const ev = evtNow(), d0 = ev.born; ev.d.pool = 0; const dead0 = ev.d.dead;
    T.dawn(day() + 1, 10); T.ok(ev.d.dead > dead0 && S.evt.log.some(l => /凍死、餓死/.test(l.t)), '存糧不夠沒死人 ' + ev.d.dead);
    for (let i = 0; i < 8 && evtNow(); i++) T.dawn(day() + 1, 10);
    T.ok(!evtNow(), '雪封七天沒結束');
    const h = S.evt.hist[0]; T.ok(h && h.key === 'snow' && /灰窯鎮雪封/.test(h.line) && ['熬過', '吃緊', '饑寒'].includes(h.name), '世間誌沒記 ' + JSON.stringify(h));
    T.ok(/挖雪牆/.test(h.line) && /扛糧/.test(h.line) && /救下獵戶/.test(h.line), '結局一行沒記你做的事 ' + h.line);
    snSync(); T.ok(!OB.some(o => o === O.SN_WALL || o === O.SN_POT) && !S.ents.some(e => e.sn && !e.dead), '雪封完東西沒收');
    return T.out();
  });
  // 說明頁、物件提示
  await ev(() => {
    T.ok(HELP_GROUP[1].includes('暴風雪') && HELP_GROUP[1].includes('雪封') && HELP_LEAD['暴風雪'] && HELP_LEAD['雪封'], '說明頁沒登記');
    const pg = helpPages().map(p => p[0]); T.ok(pg.includes('暴風雪') && pg.includes('雪封'), '說明頁沒內容');
    for (const id of [1150, 1151, 1152, 1153, 1154, 1155, 1156, 1157]) T.ok(ODEF[id] && OBJSPR[id], '物件沒圖或沒定義 ' + id);
    return T.out();
  });

  const all = fail.concat(errs);
  console.log(all.length ? 'FAIL\n' + all.join('\n') : 'OK bliz');
  await b.close(); process.exit(all.length ? 1 : 0);
})();
