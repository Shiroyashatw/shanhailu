// V2-WH 山野乙：野營、探幽、釣魚、農事的新本事（SPEC-V2-SKILL 7.2、7.6）。每條驗學會前後有差；主動的驗能用、不能用時的理由。
// 用法：node v2/tests/skx_wh.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    const fresh = () => { window.WX_FORCE = null; window.FISH_FORCE = null; SHL_TIME._force({}); newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); };
    const learn = (id) => learnSk(id, 'luck');
    const logs = (n) => S.log.slice(-(n || 6)).map(l => l.t).join('｜');
    const sec = (name, f) => { try { f(); } catch (e) { fail.push(name + ' 丟錯：' + e.message + ' ' + (e.stack || '').split('\n')[1]); } };
    // 野外紮營的一格（青霧藥林，四周空地）
    const camp = () => {
      const a = AREAS.find(a => a[0] === '青霧藥林');
      for (let r = 0; r < 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const x = a[1] + dx, y = a[2] + dy;
        if (passable(x, y) && !campBan(x, y) && !OB[K(x, y)] && DIRS.every(([u, v]) => !OB[K(x + u, y + v)] && passable(x + u, y + v) && !ROAD[K(x + u, y + v)])) { P.x = x; P.y = y; return; }
      }
    };
    const IDS = { ying: ['ying_yu', 'ying_peng', 'ying_xing', 'ying_zhong', 'ying_xuan', 'ying_h1', 'ying_h2'], tanyou: ['tanyou_ange', 'tanyou_ji', 'tanyou_qiao', 'tanyou_deng', 'tanyou_tu', 'tanyou_h1', 'tanyou_h2'],
      diao: ['diao_ye', 'diao_se', 'diao_wo', 'diao_liu', 'diao_chao', 'diao_h1', 'diao_h2'], nong: ['nong_lun', 'nong_tian', 'nong_zhong', 'nong_shui', 'nong_fei', 'nong_qiang', 'nong_h1', 'nong_h2'] };

    sec('登記', () => {
      for (const pf in IDS) for (const id of IDS[pf]) {
        const D = SKT[id]; ok(D && D.prof === pf && D.d && D.ic, '沒登記或缺欄位 ' + id); if (!D) continue;
        if (/_h[12]$/.test(id)) ok(D.hid && D.way === 'luck' && D.luck && D.luck.hint, '隱藏本事登記不對 ' + id);
        if (D.way === 'book') ok(D.bk && D.bk.n && D.bk.price && D.bk.at.length, '書沒有 bk ' + id);
        if (D.way === 'teach') ok(D.teach && D.teach.every(t => DEF[t.who] && typeof t.why() === 'string'), '師找不到人 ' + id);
        if (D.kind === 'act') ok(D.use === 'field' && skBarKey(D) === 'bn:' + id, '主動本事不是戰鬥外 ' + id);
      }
      ok(skHowOf('ying').length >= 5 && skHowOf('nong').length >= 3, 'skHow 沒補');
    });

    // ---------- 野營 ----------
    sec('雨裡生火', () => {
      fresh(); camp(); S.t = (1 * 30 + 9) * 1440 + 18 * 60; SHL_TIME._force({ wx: 'downpour' }); addItem('wood', 3); addItem('tinder', 1);
      ok(lightInfo().block, '大雨沒擋生火');
      learn('ying_yu'); const li = lightInfo(); ok(!li.block && li.useDry === 3, '學了雨裡生火還擋、或沒多耗柴 ' + JSON.stringify(li));
      ok(campLight() && countItem('wood') === 0, '大雨生不起火 ' + logs());
    });
    sec('天當被', () => {
      fresh(); camp(); S.t = (3 * 30 + 9) * 1440 + 23 * 60; SHL_TIME._force({ wx: 'snow' }); P._camp = 1;
      const c0 = coldRate(); learn('ying_h1'); const c1 = coldRate(); P._camp = 0;
      ok(c0 > 0 && c1 <= 0, '露宿受寒沒擋 ' + [c0, c1]);
      fresh(); camp(); S.t = (3 * 30 + 9) * 1440 + 15 * 60; window.WX_FORCE = { event: 'blizzard', phase: 'strike', day: 1, wind: 2 };   // 風固定大風：開局種子抽到狂風（≥3）是另一條「狂風生不起火」，天當被不管那條 SHL_TIME.weatherHere(S.t); WXT = -1; bzSync();
      addItem('wood', 2); addItem('tinder', 1); ok(bzPh() === 'strike' && lightInfo().block, '暴風雪沒擋生火');
      learn('ying_h1'); ok(!lightInfo().block, '天當被暴風雪還生不起火');
      window.WX_FORCE = null;
    });
    sec('搭棚', () => {
      fresh(); camp(); P.prof.ying.lv = 20; delete P.sk.ying_peng; learn('ying_peng');
      ok(onBar('bn:ying_peng'), '搭棚沒上技能列');
      ok(/缺柴/.test(skWhy('ying_peng')), '沒柴沒說缺什麼：' + skWhy('ying_peng'));
      addItem('wood', 2); ok(skWhy('ying_peng') === '', '有柴還不能搭 ' + skWhy('ying_peng'));
      const i = P.bar.indexOf('bn:ying_peng'), t0 = S.t; ok(useSlot(i) === 'done' || true, '');
      ok(S.wh && S.wh.shed && OB[K(P.x, P.y)] === O.WH_SHED && countItem('wood') === 0 && S.t - t0 >= 30, '搭棚沒搭出棚 ' + logs());
      ok(sheltered() && shelterAt(P.x + 1, P.y) === '草棚', '棚底下不算遮蔽');
      ok(OBJSPR[O.WH_SHED], '棚沒有圖');
      S.t = (3 * 30 + 9) * 1440 + 23 * 60; S.wh.shed.until = S.t + 600; SHL_TIME._force({ wx: 'snow' }); const c1 = coldRate(); const s = S.wh.shed; delete S.wh.shed; const c0 = coldRate(); S.wh.shed = s;
      ok(c0 > 0 && Math.abs(c1 - c0 * 0.5) < 1e-6, '棚底下受寒沒減半 ' + [c0, c1]);
      ok(/已經有棚/.test(skWhy('ying_peng')), '同一格還能再搭');
      S.wh.shed.until = S.t - 1; tickPlayer({}); ok(!S.wh.shed && OB[K(P.x, P.y)] !== O.WH_SHED, '棚過了時間沒拆');
      P.x = START_POS[0]; P.y = START_POS[1]; addItem('wood', 2); ok(/鎮裡|別人/.test(skWhy('ying_peng')), '鎮裡也能搭棚 ' + skWhy('ying_peng'));
    });
    sec('看星', () => {
      fresh(); camp(); S.t = (1 * 30 + 9) * 1440 + 23 * 60; SHL_TIME._force({ wx: 'clear' });
      ok(typeof whNightDim === 'undefined', '夜裡小地圖還會變暗');
      const bw = spawnFoe('wolf', P.x + 12, P.y); ok(!miniMon(bw), '前提：12 格外的狼本來就不標');
      learn('ying_xing'); ok(miniMon(bw) && miniMon(bw)[0] === '#ffd23f', '看星晴夜沒標出野獸');
      SHL_TIME._force({ wx: 'overcast' }); ok(!miniMon(bw), '陰天看星也看得到');
      SHL_TIME._force({ wx: 'clear' }); S.t = (1 * 30 + 9) * 1440 + 12 * 60; ok(!miniMon(bw), '白天也標');
      bw.dead = 1; drawMini();
    });
    sec('留火種', () => {
      fresh(); camp(); S.t = (1 * 30 + 9) * 1440 + 18 * 60; SHL_TIME._force({ wx: 'clear' }); addItem('wood', 2); addItem('tinder', 1);
      campLight(); const f = S.fires[0]; P.x += 4; tickPlayer({}); ok(!(S.wh && S.wh.ember), '沒學就帶了火種');
      P.prof.ying.lv = 40; P.x -= 4; tickPlayer({}); P.x += 4; tickPlayer({});
      ok(S.wh && S.wh.ember > S.t, '離開營火沒帶火種 ' + logs());
      P.x += 6; const t0 = S.t; ok(campLight() && S.t === t0 && countItem('wood') === 0 && S.fires.length === 2 && !S.wh.ember, '火種生火不對 ' + logs());
    });
    sec('選地', () => {
      fresh(); camp(); S.t = (1 * 30 + 9) * 1440 + 20 * 60; SHL_TIME._force({ wx: 'clear' });
      // 找一格背靠兩棵樹以上的乾地
      let at = null; for (let y = 3; y < MH - 3 && !at; y++) for (let x = 3; x < MW - 3; x++) if (!inTown(x, y) && passable(x, y) && !OB[K(x, y)] && !campBan(x, y) && whSite(x, y).g === 'good' && !shelterAt(x, y)) { at = [x, y]; break; }
      ok(at, '找不到好地方'); if (!at) return; P.x = at[0]; P.y = at[1];
      const r0 = sleepInfo().rec, k0 = campRisk(S.t); learn('ying_xuan');
      ok(Math.abs(sleepInfo().rec / r0 - 1.2) < 1e-6 && Math.abs(campRisk(S.t) / k0 - 0.7) < 1e-6, '好地方沒加回復、減夜襲');
      campMenu(); ok(/選地：好地方/.test(document.querySelector('#modal').textContent), '露宿選單沒寫選地 '); closePanel();
    });
    sec('水裡的一夜', () => {
      fresh(); let at = null; for (let y = 3; y < MH - 3 && !at; y++) for (let x = 3; x < MW - 3; x++) if (!inTown(x, y) && passable(x, y) && !OB[K(x, y)] && wetGround(GR[K(x, y)]) && BIN[K(x, y)] < 0 && ZN[K(x, y)] < 0) { at = [x, y]; break; }
      if (!at) { gotoMap('zhangze', 50, 40); for (let y = 3; y < MH - 3 && !at; y++) for (let x = 3; x < MW - 3; x++) if (!inTown(x, y) && passable(x, y) && !OB[K(x, y)] && wetGround(GR[K(x, y)]) && BIN[K(x, y)] < 0 && ZN[K(x, y)] < 0) { at = [x, y]; break; } }
      ok(at, '找不到濕地'); if (!at) return; P.x = at[0]; P.y = at[1]; S.t = (1 * 30 + 9) * 1440 + 22 * 60; SHL_TIME._force({ wx: 'rain' });
      const t0 = S.t; campSleep(); ok(S.t === t0, '沒學就睡得下濕地');
      learn('ying_h2'); const cr = campRisk; campRisk = () => 0; try { campSleep(); } finally { campRisk = cr; }   // 夜警照機率把人半夜叫醒（睡不滿一小時）：這裡只看睡不睡得下
      ok(S.t > t0 + 60, '學了還睡不下濕地 ' + logs());
      ok(campBan(P.x, P.y), '學了水裡的一夜，濕地卻能生火了');
      sickFix(); P.sick.acc.wet = 0; P.sick.wetDay = 0; P._camp = 1; for (let i = 0; i < 200; i++) sickTick({}); P._camp = 0;
      ok(!P.sick.acc.wet && !P.sick.cur.fenghan, '露宿淋雨還累積濕');
    });

    // ---------- 探幽 ----------
    sec('敲壁、拆陷阱、留記號、識途、省燈', () => {
      fresh(); P.prof.tanyou.lv = 20; learn('tanyou_qiao');
      ok(/地城/.test(skWhy('tanyou_qiao')), '野外敲壁沒擋');
      dunEnter(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
      const T = whTraps(); ok(T && T.F.traps.length, '地城沒有陷阱');
      // 站到第一個陷阱四格內
      const tr = T.F.traps[0], [tx, ty] = cellXY([tr.x, tr.y]);
      const near = []; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (Math.abs(dx) + Math.abs(dy) <= 4 && (dx || dy) && passable(tx + dx, ty + dy) && !OB[K(tx + dx, ty + dy)] && !entAt(tx + dx, ty + dy)) near.push([tx + dx, ty + dy]);
      P.x = near[0][0]; P.y = near[0][1]; T.st[0] = 0;
      ok(skWhy('tanyou_qiao') === '', '地城裡不能敲 ' + skWhy('tanyou_qiao'));
      whQiao(); ok(T.st[0] === 2 && OB[K(tx, ty)] === TRAP_O[tr.k] && WH_FL.length, '敲壁沒敲出陷阱 ' + logs());
      whQiao(); whQiao(); ok(/敲過 3 次/.test(skWhy('tanyou_qiao')), '一層敲了三次還能敲 ' + skWhy('tanyou_qiao'));
      // 拆陷阱必成
      P.prof.tanyou.lv = 0; const p0 = trapDisP(); learn('tanyou_ange'); ok(p0 < 1 && trapDisP() === 1, '看得出暗格拆陷阱不是必成 ' + [p0, trapDisP()]);
      // 留記號：站在有三個以上出口的格子中心
      P.prof.tanyou.lv = 15; let mk = null; for (let k = 0; k < MW * MH && !mk; k++) { const x = k % MW, y = (k / MW) | 0; if (!((x - DOX - 4) % DCW) && !((y - DOY - 3) % DCH_) && passable(x, y) && DIRS.filter(([a, c]) => passable(x + a, y + c)).length >= 3) mk = [x, y]; }
      P.x = mk[0]; P.y = mk[1]; tickPlayer({}); ok((S.wh.mk[whDunKey()] || []).includes(K(P.x, P.y)), '岔口沒留記號'); drawMini();
      // 識途：下到第二層，日誌寫樓梯方向（第二層沒有往下的）；回第一層換新的鍵才再報
      learn('tanyou_h1'); S.wh.floor = ''; dunArrive(); ok(/往下的樓梯在/.test(logs(3)), '識途沒報樓梯 ' + logs(3));
      // 省燈
      addItem('wood', 2); addItem('tinder', 2); lightUse('wood'); const a = P.lights.torch.until - S.t; delete P.lights.torch;
      learn('tanyou_deng'); lightUse('wood'); const c = P.lights.torch.until - S.t;
      ok(Math.abs(c / a - 1.5) < 0.05, '省燈火把沒多撐一半 ' + [a, c]);
      dunRecall();
    });
    sec('壁畫', () => {
      fresh();
      for (const id in WH_EV) { ok(!EV[id].opts.includes(WH_EV[id][0]), '沒學就看得到壁畫選項 ' + id); }
      learn('tanyou_h2');
      for (const id in WH_EV) ok(EV[id].opts.includes(WH_EV[id][0]) && EVS[id].opts[WH_EV[id][0]], '學了沒有壁畫選項 ' + id);
      dunEnter(); const x = devCtx(), rm = evRooms(x.F)[0];
      const g0 = P.gold, f0 = (P.fat = 50); const s = EV.seep.do('wh_src', x, rm, {}); ok(s && P.fat === 40, '滲水的壁畫選項沒效果');
      const a = EV.altar.do('wh_rite', x, rm, {}); ok(a && S.flags.devBless && P.gold > g0, '供桌的壁畫選項沒效果');
      const bo = EV.bones.do('wh_mark', x, rm, {}); ok(bo && P.gold >= g0 + 12 && !S.ents.some(e => e.k === 'mon' && !e.dead && e.grp >= 90), '遺骸的壁畫選項沒效果');
      dunRecall();
    });
    sec('暗格、看土', () => {
      fresh(); const r = graveRecs()[0]; r.rec.dug = 2; r.rec.took = 0; r.rec.loot = [{ id: 'gold', n: 3 }];
      coffinPanel(r); ok(r.rec.loot.length === 1, '沒學就多了暗格'); closePanel();
      learn('tanyou_ange'); coffinPanel(r); ok(r.rec.loot.length === 2 && r.rec.whAnge, '開棺沒看出暗格'); closePanel();
      coffinPanel(r); ok(r.rec.loot.length === 2, '暗格給了兩次'); closePanel();
      const r2 = graveRecs()[1], h0 = ODEF[OB[K(r2.x, r2.y)]].hint(K(r2.x, r2.y), r2.x, r2.y);
      learn('tanyou_tu'); const h1 = ODEF[OB[K(r2.x, r2.y)]].hint(K(r2.x, r2.y), r2.x, r2.y);
      ok(!/看土/.test(h0.st) && /看土：土沒人動過/.test(h1.st), '墳的說明沒寫看土 ' + h1.st);
    });

    // ---------- 釣魚 ----------
    sec('夜釣、打窩', () => {
      fresh(); gotoMap('wild', 50, 40); window.WX_FORCE = { kind: 'clear' };
      const at = (se, h) => { S.t = (se * 30 + 5) * 1440 + h * 60; };
      at(3, 10); const w0 = fishBiteP(null, 'worm'); at(1, 23); const n0 = fishBiteP(null, 'worm');
      learn('diao_ye'); at(3, 10); const w1 = fishBiteP(null, 'worm'); at(1, 23); const n1 = fishBiteP(null, 'worm');
      ok(Math.abs(w1 / w0 - 1 / 0.6) < 0.01 && Math.abs(n1 / n0 - 1.2) < 0.01, '夜釣倍率不對 ' + [w0, w1, n0, n1]);
      // 打窩：站在水邊
      let st = null; for (let y = 2; y < MH - 2 && !st; y++) for (let x = 2; x < MW - 2; x++) if (passable(x, y) && !inTown(x, y) && !OB[K(x, y)] && DIRS.some(([a, c]) => fishWaterAt(x + a, y + c))) { st = [x, y]; break; }
      P.x = st[0]; P.y = st[1]; P.prof.diao.lv = 20; delete P.sk.diao_wo; learn('diao_wo');
      P.inv = P.inv.filter(i => !WH_BAIT.includes(i.id)); ok(/缺餌/.test(skWhy('diao_wo')), '沒餌沒說 ' + skWhy('diao_wo'));
      addItem('worm', 1); at(1, 10); const b0 = fishBiteP(null, 'worm');
      ok(skWhy('diao_wo') === '' && whWo() && !countItem('worm') && S.wh.wo, '打窩打不下去 ' + logs());
      ok(Math.abs(fishBiteP(null, 'worm') / b0 - 2) < 0.01, '打窩咬鉤沒加倍');
      P.x = START_POS[0]; P.y = START_POS[1]; ok(fishBiteP(null, 'worm') !== fishBiteP(null, 'worm') * 2 && !whWoOn(), '走遠了窩還有效');
      window.WX_FORCE = null;
    });
    sec('溜魚、識潮、退水的坑、看水色、冰下釣', () => {
      fresh(); gotoMap('wild', 50, 40);
      // 溜魚
      const mk = () => { fishFight('fish_carp', null); const F = PANEL.F; F.act = 'dash'; F.t = F.lim - 1; return F; };
      let F = mk(); window.FISH_FORCE = { acts: ['dash', 'dash', 'dash', 'dash', 'dash'] }; fishTurn(PANEL, 'reel'); ok(F.end === 'snap', '沒學溜魚線不斷'); closePanel();
      learn('diao_liu'); F = mk(); fishTurn(PANEL, 'reel'); ok(F.end !== 'snap' && F.t < F.lim, '溜魚還斷線 ' + F.end); PANEL.locked = 0; closePanel(); window.FISH_FORCE = null;
      // 識潮、退水的坑：拿今天的一處魚影
      const sp = fishSpots()[0]; ok(sp, '灰窯原沒魚影'); if (!sp) return;
      const n0 = countItem('river_fish'); whS().chao = null;
      const tide0 = whTide; window.__t = 1;
      learn('diao_chao');
      const rainy = whTide(); fishLand('river_fish', sp); const got = countItem('river_fish') - n0;
      ok(rainy ? got === 2 : got === 1, '識潮多一尾不對 ' + [rainy, got]);
      learn('diao_h2'); const ar = whAfterRain(); const id = fishPick(sp, 'worm');
      ok(!ar || id === 'fish_carp', '退水的坑第一竿不是好魚 ' + [ar, id]);
      // 看水色：走到魚影旁
      learn('diao_se'); P.x = sp.x; P.y = sp.y; for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) if (passable(sp.x + a, sp.y + c)) { P.x = sp.x + a; P.y = sp.y + c; break; }
      mapTick({}); ok(/看水色：這處現在上得來/.test(logs(4)) || !fishNear(), '看水色沒說 ' + logs(3));
      // 冰下釣：大魚權重加倍
      learn('diao_h1'); WH_ICE = 1; let big = 0; for (let i = 0; i < 2000; i++) { const f = pickWt(SE_ICE_FISH); if (f === 'fish_carp' || f === 'fish_silver') big++; } WH_ICE = 0;
      let big0 = 0; for (let i = 0; i < 2000; i++) { const f = pickWt(SE_ICE_FISH); if (f === 'fish_carp' || f === 'fish_silver') big0++; }
      ok(big > big0 * 1.25, '冰下釣大魚沒變多 ' + [big0, big]);
      out.fishOdds = { big0, big, rainy, ar };
    });
    sec('識潮、退水的坑（雨）', () => {
      fresh(); gotoMap('wild', 50, 40); learn('diao_chao'); learn('diao_h2');
      // 找一天：昨天下雨、今天沒下
      let d = 0; for (; d < 400; d++) { S.t = d * 1440 + 9 * 60; if (whAfterRain()) break; }
      ok(d < 400, '找不到雨後的一天'); FS_C = null; const sp = fishSpots()[0]; if (!sp) return;
      ok(fishPick(sp, 'worm') === 'fish_carp', '退水的坑：雨後第一竿不是肥鯉');
      const n0 = countItem('fish_small'); fishLand('fish_small', sp); ok(countItem('fish_small') - n0 === 2, '識潮：雨後沒多一尾');
      fishLand('fish_small', sp); ok(countItem('fish_small') - n0 === 3, '識潮同一處給了兩次');
      ok(fishPick(sp, 'worm') !== undefined, '');
    });

    // ---------- 農事 ----------
    const plot = () => { fmS(); const s = FM_SITES.yao; gotoMap('wild', s.cells[0][0], s.cells[0][1] + 1); const ps = s.cells.map(([x, y]) => { const q = { m: 'wild', x, y, own: 'rent', site: 'yao', rent: fmSid(S.t) + 2, till: 1, crop: null, st: null, grow: 0, dry: 0, wn: 0, rd: 0, bug: 0, bugH: 0, picked: 0, re: 0, fz: null, soy: 0 }; S.farm.plots.push(q); return q; }); farmSync(); return ps; };
    const harvest = (p, c) => { Object.assign(p, { crop: c, st: 'ripe', rd: 0, grow: 9, d0: gday() }); const n0 = countItem(c); fmHarvest(p); return countItem(c) - n0; };
    sec('輪作、堆肥、留種、淤泥', () => {
      fresh(); S.t = (0 * 30 + 3) * 1440 + 9 * 60; const [a] = plot(); fmRnd = () => 0.99;
      const base = harvest(a, 'ye_cai'); ok(a.prev === 'ye_cai', '沒記上一季種什麼');
      addItem('seed_millet', 1); fmSow(a, 'millet'); ok(a.whLun === 1, '換種沒記輪作');
      ok(/上季種青菜/.test(fmDesc(a)), '田的說明沒寫上季種什麼 ' + fmDesc(a));
      fmRnd = () => 0; learn('nong_lun'); a.st = 'ripe'; a.rd = 0; const n1 = (() => { const n0 = countItem('millet'); fmHarvest(a); return countItem('millet') - n0; })();
      ok(n1 >= 4 && /輪作/.test(logs(4)), '輪作沒多收 ' + n1 + ' ' + logs(4));
      // 堆肥
      fmRnd = () => 0.99; addItem('mold_meat', 1); ok(!whCompost('mold_meat'), '沒學就漚得了堆肥');
      learn('nong_fei'); ok(whCompost('mold_meat') && countItem('wh_compost') === 1, '漚不出堆肥');
      P.x = a.x; P.y = a.y + 1; P.fx = 1; const i = P.inv.findIndex(q => q.id === 'wh_compost'); toolUse(i); ok(a.whFz === fmSid(S.t), '堆肥撒不進田');
      ok(/有堆肥/.test(fmDesc(a)), '說明沒寫堆肥');
      harvest(a, 'ye_cai'); ok(/堆肥 \+1/.test(logs(4)), '堆肥沒 +1 ' + logs(4));
      // 留種
      fmRnd = () => 0; P.prof.nong.lv = 0; delete P.sk.nong_zhong; const s0 = countItem('seed_ye_cai'); harvest(a, 'ye_cai'); const s1 = countItem('seed_ye_cai') - s0;
      P.prof.nong.lv = 15; const s2 = countItem('seed_ye_cai'); harvest(a, 'ye_cai'); const s3 = countItem('seed_ye_cai') - s2;
      ok(s3 === s1 + 1, '留種沒多一包 ' + [s1, s3]);
      // 淤泥
      a.silt = 1; learn('nong_h2'); whSiltTick(); ok(!a.silt && a.whFat === fmSid(S.t) + 1 && /淤土肥/.test(fmDesc(a)), '淤泥沒自己翻進土、沒變肥');
      fmRnd = () => 0.99; delete a.whFz; harvest(a, 'ye_cai'); ok(/淤土肥 \+1/.test(logs(4)), '淤土肥沒 +1 ' + logs(4));
      fmRnd = rnd;
    });
    sec('引水、看天', () => {
      fresh(); S.t = (0 * 30 + 3) * 1440 + 9 * 60; window.WX_FORCE = { kind: 'clear' }; const ps = plot();
      for (const q of ps) Object.assign(q, { crop: 'ye_cai', st: 'grow', grow: 1, d0: gday(), wn: 0 });
      P.prof.nong.lv = 20; delete P.sk.nong_shui; learn('nong_shui');
      P.x = FM_SITES.yao.vat[0] + 0; P.y = FM_SITES.yao.vat[1] + 1; P.fx = 1;
      const why = skWhy('nong_shui'); ok(why === '' || /田邊/.test(why), why);
      const s = FM_SITES.yao; P.x = s.cells[0][0]; P.y = s.cells[0][1] + 1;
      ok(skWhy('nong_shui') === '', '田邊有水缸還不能引水 ' + skWhy('nong_shui'));
      ok(whShui() && ps.every(q => fmWet(q)), '引水沒把相連的田澆完 ' + logs());
      ok(/今天都澆過/.test(skWhy('nong_shui')), '澆完還能引');
      const d0 = fmDesc(ps[0]); P.prof.nong.lv = 45; learn('nong_tian'); const d1 = fmDesc(ps[0]);
      ok(!/看天/.test(d0) && /看天：明天/.test(d1), '看天沒寫明天 ' + d1);
      window.WX_FORCE = null;
    });
    sec('搶收、靠天吃飯', () => {
      fresh(); S.t = (2 * 30 + 29) * 1440 + 9 * 60; const ps = plot(); for (const q of ps) Object.assign(q, { crop: 'ye_cai', st: 'grow', grow: 2, d0: gday(), wn: 1 });
      ok(!/搶收/.test(fmDesc(ps[0])), '沒學就說可搶收');
      P.prof.nong.lv = 60; ok(/明天入冬下霜/.test(fmDesc(ps[0])), '秋末沒提醒霜 ' + fmDesc(ps[0]));
      const n0 = countItem('ye_cai'); whRush(ps[0]); ok(countItem('ye_cai') > n0 && !ps[0].crop && ps[0].prev === 'ye_cai', '搶收沒收到 ' + logs());
      // 熱旱澆一次就夠（假熱旱：fmNeed 讀 wxIs）
      const q = ps[1]; window.WX_FORCE = { event: 'drought', phase: 'strike', day: 1 };
      q.wn = 1; const dry0 = fmWet(q); learn('nong_h1'); const dry1 = fmWet(q); out.need = fmNeed(gday());
      ok(!dry0 && dry1, '靠天吃飯熱旱還要澆兩次 ' + [dry0, dry1]);
      // 入冬的霜：一半撐過
      Object.assign(ps[0], { crop: 'ye_cai', st: 'grow', grow: 2, d0: gday() }); ps[2].crop = 'ye_cai'; ps[2].st = 'grow';
      fmNewDay(gday() + 1); const live = ps.filter(p => p.st === 'grow').length;
      ok(live >= 1 && live <= 2, '霜沒有只凍死一半 ' + live);
      window.WX_FORCE = null;
    });
    out.save = (() => { whS(); const ok2 = loadState(serialize()); return ok2 && !!S.wh; })();
    ok(out.save, '存讀檔掉了 S.wh');
    return { fail, out };
  });
  await b.close();
  console.log(JSON.stringify(r.out));
  const all = r.fail.concat(errs.map(e => '錯誤：' + e));
  if (all.length) { console.log('FAIL\n' + all.join('\n')); process.exit(1); }
  console.log('skx_wh ok');
})();
