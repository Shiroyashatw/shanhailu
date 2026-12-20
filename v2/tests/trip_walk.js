// 第 42 批 2J 全區巡檢（出門一趟整條線；這支之後每次都跑）：
// 一、每塊遠行榜今天的每一張狀：接 → 指路指到洞口 → 傳到洞口（提示列那一句）→ 進去辦成 → 傳回榜（這一趟結一句）→ 交（得銀）；名冊上每一座地城至少走一次
// 二、每一區倒一次：醒在那一區的鎮、走得出去、收穫留成行囊、帶傷（灰窯原與古窯輕）→ 照「眼下」回去撿 → 那個鎮的大夫治傷 → 睡一夜
// 三、說明（H）「出門」頁、三個第一次各只說一次
// 四、世界鐘開著（LIVE_TEST）站在洞口、鎮外各掛一天：遠行狀逾期、行囊過期、傷口流血都照時間走，沒有錯誤
// 用法：node v2/tests/trip_walk.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); else if (process.env.VERBOSE) console.log('ok   ' + m); };
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof newGame === 'function' && typeof yxOffers === 'function' && typeof tjPage === 'function' && S && P);
  const ev = (f, a) => p.evaluate(f, a);
  const fresh = () => ev(() => { newGame(); closePanel(); headClose(); SHL_TIME.weatherHere = () => 'clear'; S.t = 1440 * 6 + 600; P.hp = maxHp(); P.gold = 0;
    for (const g in YX_GATE) YX_GATE[g][0] = () => true;   // 進門條件 yuanxing.js 另外查；這裡每座都要走
    if (!window.TW_HOOK) { window.TW_HOOK = 1; window.TW_ENDS = 0; tpEndAdd(() => { window.TW_ENDS++; }); }
    window.TW_ENTER = { guyao: 'dunEnter()', tomb: 'tombEnter(1)', jiku: 'jkEnter()', rift: 'rkEnter()', bsxd: 'bsxdEnter(1)', bsxz: 'bsxzEnter()', dsxsd: 'sdEnter()', dsxsf: 'sfEnter()',
      nsatz: 'nsaTzEnter(1)', nsald: 'nsaLdEnter()', nsbwb: "nsbEnter('wb')", nsbcu: "nsbEnter('cu')", klxd: 'klxdEnter()', klxnest: 'klxnEnter()', hwxt: 'hwxTEnter()', hwxw: 'hwwEnter()' };
    // 跳層的落點可能在牆裡：挪到最大的一片地板上（記下落腳的地方給「尋」查走不走得到）
    window.twFloor = () => { const seen = new Uint8Array(MW * MH); let best = null;
      for (let k0 = 0; k0 < MW * MH; k0++) { if (seen[k0] || !passable(k0 % MW, (k0 / MW) | 0)) continue; const q = [k0]; seen[k0] = 1;
        for (let h = 0; h < q.length; h++) for (const [dx, dy] of DIRS) { const x = q[h] % MW + dx, y = ((q[h] / MW) | 0) + dy; if (!inb(x, y) || seen[K(x, y)] || !passable(x, y)) continue; seen[K(x, y)] = 1; q.push(K(x, y)); }
        if (!best || q.length > best.length) best = q; }
      const st = dxStair(DX_UP); if (st) { P.x = st[0]; P.y = st[1]; } else if (!passable(P.x, P.y)) { P.x = best[0] % MW; P.y = (best[0] / MW) | 0; } };   // 跳層：站到這一層往上的樓梯上（照真的下樓落腳）
    // 站到榜前（地上的榜站旁邊一格；灰窯、渡陰關的委託榜站門口）
    window.twAtBoard = (bid) => { const B = YX_B[bid];
      if (B.q) { const w = gdWhere({ b: Q_BOARD[B.q] }); gotoMap(w.m, w.x, w.y); for (const [dx, dy] of DIRS) if (passable(w.x + dx, w.y + dy) && !entAt(w.x + dx, w.y + dy)) { P.x = w.x + dx; P.y = w.y + dy; break; } }
      else { gotoMap(B.m, B.x, B.y + 1); if (!passable(P.x, P.y) || entAt(P.x, P.y)) for (const [dx, dy] of DIRS) if (passable(B.x + dx, B.y + dy) && !entAt(B.x + dx, B.y + dy)) { P.x = B.x + dx; P.y = B.y + dy; break; } }
      UI.refresh(); };
  });

  try {
    // ---------- 一、每塊榜、每張狀；名冊上每一座至少一次 ----------
    await fresh();
    const plan = await ev(() => { const out = [], seen = new Set();
      for (const bid in YX_B) for (const o of yxOffers(bid)) { out.push([bid, o.k]); seen.add(o.dun); }
      // 今天沒上榜的地城：在發得到它的第一塊榜補一張（種類照它發得出的第一種）
      for (const id in TW_ENTER) if (!seen.has(id)) { const bid = Object.keys(YX_B).find(x => YX_B[x].duns.includes(id) && yxHours(YX_B[x].m, id)); if (!bid) continue;
        const k = bid + ':tw:' + id, kind = yxKinds(id)[0], D = TP_DUN[id], hrs = yxHours(YX_B[bid].m, id), o = { k, dun: id, kind, hrs, risk: tpRisk(id), why: 0, days: 9, need: 1 };
        if (kind === 'tan') o.N = 2; if (kind === 'xun') { o.N = 1; o.it = 'yx_x_' + id; } if (kind === 'qu') { o.it = yxQuIds(id)[0]; o.need = 1; }
        o.pay = yxPay(o.risk, hrs, kind, o.N, o.it, o.need); yxOffers(bid).push(o); out.push([bid, k]); }
      return out; });
    const done = {};
    for (const [bid, k] of plan) {
      const r = await ev(([bid, k]) => {
        const o = { bid, k }; try {
          S.quests = S.quests.filter(q => !q.yx); S.yx.took[bid] = []; S.over = null; P.hp = maxHp(); P.wounds = []; P.gold = 0; TP_G = null; delete S.trip;
          const off = yxOffers(bid).find(x => x.k === k), D = TP_DUN[off.dun]; o.dun = off.dun; o.kind = off.kind;
          twAtBoard(bid); S.t = Math.floor(S.t / 1440) * 1440 + 600;
          o.home0 = tpHome(); if (off.kind === 'qing' && D.boss()) { o.skip = 1; return o; }   // 前面幾張已經把這一輪的首領打倒了：榜上照規矩接不了
          const e0 = TW_ENDS; yxTake(bid, k); const q = yxAll()[0]; if (!q) { o.err = 'take'; return o; }
          const go = gdQuestGo(q); o.go = !!go && go.m === D.map && go.x === D.at[0] && go.y === D.at[1];
          o.kb = kbDest().id === off.dun;
          // 傳到洞口旁：提示列那一句
          gotoMap(D.map, D.at[0], D.at[1]); for (const [dx, dy] of DIRS) if (passable(D.at[0] + dx, D.at[1] + dy) && !entAt(D.at[0] + dx, D.at[1] + dy)) { P.x = D.at[0] + dx; P.y = D.at[1] + dy; break; }
          UI.refresh(); DP_MEMO = ['', '']; o.mouth = hintText().includes(`進去是${D.n}（`); o.out = tpOn() || tpHome();   // 私銅地道、試煉塔的入口在城裡
          if (off.kind === 'qu') addItem(q.it, q.need);
          else {
            S.ents = S.ents.filter(e => e.k !== 'mon'); (0, eval)(TW_ENTER[off.dun]); S.ents = S.ents.filter(e => e.k !== 'mon' || e.boss || D.lords.includes(e.mon));
            const fl = D.maps[(off.kind === 'qing' ? D.bossAt : q.N) - 1]; if (mapId() !== fl) { gotoMap(fl, P.x, P.y); twFloor(); }
            if (off.kind === 'qing') { if (off.dun === 'hwxt') hwxSolve(5); else { if (off.dun === 'hwxw') hwwBossWake('巡檢'); for (const e of S.ents.filter(e => !e.dead && e.k === 'mon' && (e.boss || D.lords.includes(e.mon)))) killEnt(e, P); } }
            UI.refresh(); festSync(); UI.refresh();
            if (off.kind === 'xun') { if (!q.xa) { o.err = '尋的東西沒擺'; return o; } interactObj(q.xa.x, q.xa.y); UI.refresh(); }
            o.dunAt = !!tpDun() && tpDun().id === off.dun;
          }
          UI.refresh(); o.ok = !!yxReady(q);
          // 傳回榜：這一趟結一句、指路指到榜
          o.trip0 = tpOn() || TW_ENDS > e0; S.t += 180; twAtBoard(bid); UI.refresh();   // 走回來要時間（不到 2 小時、沒打沒撿的一趟不算）
          o.ended = !tpOn() && (!o.trip0 || TW_ENDS > e0);   // 入口在城裡、沒下去的（取）不算出門
          const g2 = gdQuestGo(q); o.back = !!g2 && (g2.b ? g2.b === Q_BOARD[YX_B[bid].q] : g2.x === YX_B[bid].x);
          const g0 = P.gold; yxClaim(q, bid); o.paid = P.gold - g0 === q.reward && !yxAll().length;
        } catch (e) { o.err = e.message + ' ' + (e.stack || '').split('\n')[1]; }
        return o;
      }, [bid, k]);
      done[r.dun] = 1; if (r.skip) continue;
      ok(!r.err && r.home0 && r.go && r.kb && r.mouth && r.out && (r.kind === 'qu' || r.dunAt) && r.ok && r.ended && r.back && r.paid, `${r.bid} 的「${r.kind}」${r.dun}：接、指路、洞口那一句、辦成、回來結一句、交 ` + JSON.stringify(r));
    }
    const allDun = await ev(() => Object.keys(TW_ENTER));
    ok(allDun.every(id => done[id]), '名冊上每一座都走過：缺 ' + allDun.filter(id => !done[id]).join('、'));

    // ---------- 二、每一區倒一次 → 回去撿 → 治傷 → 睡一夜 ----------
    await fresh();
    const regions = await ev(() => { const o = {}; for (const m in DX_MAP) if (!o[DX_MAP[m]] && MAPS[m] && MAPS[m].out) o[DX_MAP[m]] = m; return o; });
    // 那一區有地城的，倒在地城第 1 層（更常見）；沒有的倒在野外
    const dunOf = await ev(() => { const o = {}; for (const id in TW_ENTER) { const k = DX_MAP[TP_DUN[id].map]; if (k && !o[k]) o[k] = id; } return o; });
    for (const key of Object.keys(regions)) {
      const r = await ev(([key, field, did]) => {
        const o = { key, where: did || field }; try {
          S.over = null; delete S.dxbag; delete S.trip; P.wounds = []; P.hp = maxHp(); P.gold = 100; TP_G = null; P.inv = P.inv.filter(i => i.id !== 'hide'); S.t = Math.floor(S.t / 1440) * 1440 + 600;
          if (did) { const D = TP_DUN[did]; gotoMap(D.map, ...D.at); (0, eval)(TW_ENTER[did]); twFloor(); }
          else { gotoMap(field, 1, 1); let best = null, bd = 1e9; for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) { const d = Math.abs(x - MW / 2) + Math.abs(y - MH / 2); if (d >= bd || !passable(x, y) || OB[K(x, y)] || entAt(x, y)) continue; P.x = x; P.y = y; if (tpHome()) continue; best = [x, y]; bd = d; } P.x = best[0]; P.y = best[1]; }
          S.ents = S.ents.filter(e => e.k !== 'mon'); UI.refresh();
          const fm = mapId(), easy = WN.EASY_MAPS.includes(fm); addItem('hide', 2); UI.refresh(); o.trip = tpOn();
          P.hp = 1; playerDie('巡檢的豺狼'); if (PANEL) closePanel(); revive(); UI.refresh();
          const A = DX_AT[key], bag = S.dxbag;
          o.wake = mapId() === A.m && tpHome();
          { const seen = new Uint8Array(MW * MH), q = [K(P.x, P.y)]; seen[q[0]] = 1; let outside = 0;   // 走得出去：走得到鎮外的格子
            for (let h = 0; h < q.length && !outside; h++) for (const [dx, dy] of DIRS) { const x = q[h] % MW + dx, y = ((q[h] / MW) | 0) + dy, k = K(x, y); if (!inb(x, y) || seen[k] || !(passable(x, y) || OB[k] === O.DOOR)) continue; seen[k] = 1; q.push(k);
              const px = P.x, py = P.y; P.x = x; P.y = y; if (!tpHome()) outside = 1; P.x = px; P.y = py; }
            o.walkOut = !!outside; }
          o.bag = !!bag && bag.m === fm && bag.items.some(i => i.id === 'hide') && countItem('hide') === 0;
          o.wn = easy ? wnList().length === 1 && !wnBad() : wnBad();
          o.lead = TRK_LEAD.flatMap(f => f()).some(x => x.k === 'ldxbag');
          // 回去撿：同一張戶外圖指得到；地城指洞口
          const go = dxGo(bag); o.go = !!go && (bag.d ? go.m === TP_DUN[bag.d].map : go.m === bag.m);
          gotoMap(bag.m, bag.x, bag.y); for (const [dx, dy] of DIRS) if (passable(bag.x + dx, bag.y + dy)) { P.x = bag.x + dx; P.y = bag.y + dy; break; }
          o.placed = OB[K(bag.x, bag.y)] === O.DX_BAG; interactObj(bag.x, bag.y); o.pick = !S.dxbag && countItem('hide') === 2;
          // 回醒來的鎮：大夫治傷、睡一夜
          gotoMap(A.m, A.at[0], A.at[1]); UI.refresh();
          const doc = S.ents.find(e => !e.dead && WN_DOC.includes(e.def)); o.doc = !!doc;
          if (doc) { const why = DEF[doc.def].shop ? canTrade(doc) : ''; if (why) { S.t = Math.floor(S.t / 1440) * 1440 + 720; UI.refresh(); } const n = wnList().length, s = wnList().reduce((a, w) => a + w.s, 0); wnDoc(doc); o.cured = wnList().reduce((a, w) => a + w.s, 0) < s || (n && !wnList().length); }
          wnAdd('bone', 1, '巡檢'); const n1 = wnList().reduce((a, w) => a + w.s, 0); sleepUntilMorning(); o.slept = wnList().reduce((a, w) => a + w.s, 0) < n1;
        } catch (e) { o.err = e.message + ' ' + (e.stack || '').split('\n')[1]; }
        return o;
      }, [key, regions[key], dunOf[key]]);
      ok(!r.err && r.trip && r.wake && r.walkOut && r.bag && r.wn && r.lead && r.go && r.placed && r.pick && r.doc && r.cured && r.slept, `倒在 ${r.where}（${key}）：醒來、走得出去、行囊、帶傷、回去撿、治傷、睡一夜 ` + JSON.stringify(r));
    }

    // ---------- 三、說明「出門」頁、三個第一次各一次 ----------
    await fresh();
    const tut = await ev(() => {
      const o = {}; helpPanel(); gdHelpTo('出門'); o.page = /一趟/.test(panelEl.textContent) && /行囊單/.test(panelEl.textContent) && /倒下/.test(panelEl.textContent) && panelEl.querySelectorAll('.keys img').length >= 8; closePanel();
      const said = (re) => S.log.filter(l => re.test(l.t)).length;
      gotoMap('zhenxi', YX_B.yx_zx.x, YX_B.yx_zx.y + 1); yxPanel('yx_zx'); closePanel(); yxPanel('yx_zx'); closePanel();
      twAtBoard('yx_hy'); boardPanel(); closePanel(); o.yx = said(/^委託榜：上面一排是類型/) === 1;
      P.wounds = []; wnAdd('cut', 1, '巡檢'); wnAdd('bone', 1, '巡檢'); o.wn = said(/^傷不會自己好/) === 1;
      for (let i = 0; i < 2; i++) { S.over = null; P.hp = maxHp(); TP_G = null; gotoMap('wild', 40, 70); S.ents = S.ents.filter(e => e.k !== 'mon'); UI.refresh(); addItem('hide', 1); UI.refresh(); P.hp = 1; playerDie('巡檢'); closePanel(); revive(); }
      o.bag = said(/^地城換了一輪，行囊會挪到/) === 1;
      return o;
    });
    ok(tut.page, '說明「出門」頁：圖示配短句'); ok(tut.yx, '第一次看到委託榜說一次'); ok(tut.wn, '第一次受傷說一次'); ok(tut.bag, '第一次留下行囊說一次');

    // ---------- 四、世界鐘開著：洞口掛一天、鎮外掛一天 ----------
    await fresh();
    const live = await ev(() => {
      const o = {}; window.LIVE_TEST = 1; lvSet({ on: 1 });
      // 洞口：手上一張今天到期的狀、身上一處沒包紮的皮肉傷、一只快過期的行囊
      twAtBoard('yx_hy'); const off = yxOffers('yx_hy')[0]; S.yx.took.yx_hy = []; S.quests = S.quests.filter(q => !q.yx); yxTake('yx_hy', off.k); const q = yxAll()[0]; q.due = day();
      const D = TP_DUN.guyao; gotoMap(D.map, D.at[0], D.at[1] + 1); S.ents = S.ents.filter(e => e.k !== 'mon'); P.hp = maxHp(); P.sat = 100; P.wounds = [{ k: 'cut', s: 1, t: S.t, by: '', b: 0 }];
      S.dxbag = { m: 'wild', x: 40, y: 70, t: S.t - 2.9 * 1440, n: '巡檢', v: 5, items: [{ id: 'hide', n: 1 }] };
      const d0 = day(), h0 = P.hp; let n = 0; while (!(day() > d0 && S.t % 1440 > 362) && n++ < 6000) { lvTick(); if (S.over) break; P.sat = 100; P.fat = 0; }
      o.n = n; o.day = day() === d0 + 1;   // 到隔天清晨換日（遠行狀照委託的規矩清晨撕）
      o.exp = !yxAll().length; o.bag = !S.dxbag; o.bleed = P.hp < h0 && P.hp >= 1; o.over = !!S.over;
      // 鎮外：再掛一天，傷包紮了、不再流血
      P.wounds[0] && (P.wounds[0].b = 1); gotoMap('wild', 40, 70); S.ents = S.ents.filter(e => e.k !== 'mon'); P.hp = maxHp(); const d1 = day(); n = 0;
      while (day() === d1 && n++ < 4000) { lvTick(); if (S.over) break; P.sat = 100; P.fat = 0; }
      o.day2 = day() === d1 + 1; o.noBleed = P.hp >= maxHp() - 2; o.hp = [Math.round(P.hp), maxHp(), JSON.stringify(P.wounds)]; o.trip = tpOn(); lvSet({ on: 0 });
      return o;
    });
    ok(live.day && live.exp && live.bag && live.bleed && !live.over, '世界鐘：洞口掛一天，狀逾期、行囊過期、傷口流血都照時間走 ' + JSON.stringify(live));
    ok(live.day2 && live.noBleed && live.trip, '世界鐘：鎮外再掛一天，包紮過的不流血、這一趟還在 ' + JSON.stringify(live));
  } catch (e) { fail.push('例外：' + e.message.split('\n')[0]); }
  console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 8).join('\n') : '');
  console.log(fail.length ? 'FAIL:\n' + fail.join('\n') : 'trip_walk OK');
  await b.close();
  process.exit(fail.length || errs.length ? 1 : 0);
})();
