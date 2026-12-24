// 第 44 批 4E 連起來：
// 一、野外的寵物三種（貂、猴、鷹）的出沒條件、抓、馴的回合、養不下不套；十二條詞綴逐條（有、悶悶不樂時沒有）；貓狗攤最下面「野外的」一排
// 二、「夥伴」頁列坐騎（現在這一匹、寄著的）
// 三、反應逐條：寵物不踩火、不吃狀態、狗為你身上的火叫（一天一次）、貓不下水、膽小的雷雨天貼腳邊；坐騎不踩火、火到腳邊會摔（旄牛不摔）、
//     冰面騎著滑一格（旄牛不滑）、冰化連人帶馬落水、旄牛背上不發冷、精精涉水不濕、沒騎的坐騎旁邊起火跑回驛站
// 四、說明頁「夥伴」「元素」兩頁開得起來、一頁不超過 8 行
// 五、全線實走（真的按鍵、點滑鼠，每一步截圖）：灰窯買狗 → 驛站打聽 → 抓野馬 → 騎出去 → 火把燒草趕狼 → 下雨火滅 → 冰面過河 → 回鎮開「夥伴」頁
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = process.env.SHOT || '/tmp/beast_walk'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    closePanel(); headClose(); window.CHAT_OFF = 1; SHL_TIME.weatherHere = () => 'clear';
    const at = (h, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + h * 60; };
    const rest = () => { P.fat = 0; P.sat = 90; P.thirst = 0; P.hp = maxHp(); P.wanted = 0; P.bleed = P.poison = 0; P.cold = 0; delete P.el; };
    const spot = () => { for (let y = 10; y < MH - 10; y += 3) for (let x = 10; x < MW - 10; x += 3) { P.x = x; P.y = y; if (passable(x, y) && !ROAD[K(x, y)] && exposure() === 'outdoor' && !inTown(x, y) && !safeAt(x, y) && !rideBlock(x, y) && mtFree(x, y) && DIRS.concat([[2, 0], [3, 0]]).every(([dx, dy]) => passable(x + dx, y + dy) && !elWater(K(x + dx, y + dy)) && !entAt(x + dx, y + dy))) return [x, y]; } return null; };
    const go = (m) => { gotoMap(m, 50, 40); const s = spot(); P._path = null; headClose(); closePanel(); for (const e of S.ents) if (e.k === 'mon' && mdist(e, P) < 16) e.dead = e.hid = 1; return s; };
    const noPets = () => { S.pw.list = S.pw.list.filter(e => e.ps === 'stray'); };
    const noWild = () => { S.ents.filter(e => e.zq).forEach(e => { e.dead = e.hid = 1; }); S.zq.cd = {}; };
    const last = () => S.log[S.log.length - 1].t, mark = () => S.log[S.log.length - 1], since = (m) => S.log.slice(S.log.lastIndexOf(m) + 1).map(l => l.t).join('｜');   // 訊息有上限，用最後一筆當記號
    const ride = (k) => { S.mount = { own: 1, k, n: '試', map: mapId(), x: P.x, y: P.y, d: 3, ride: 1, tie: 0, since: S.t, lost: null, acc: 0 }; mountSync(); };
    const hourOf = (ph) => [...Array(24).keys()].find(h => SHL_TIME.phaseOf(Math.floor(S.t / 1440) * 1440 + h * 60) === ph);
    rest(); at(10, 6); P.gold = 5000; zqS();

    // 一、出沒：對的圖、時段、天氣才出來；冷卻中不出來；不列進驛站「野外的坐騎」
    for (const [id, m, ph, bad] of [['diao', 'danhu', 'night', 'day'], ['hou', 'qingqiu', 'dawn', 'night'], ['ying', 'kunlun', 'day', 'night']]) {
      out['spot_' + id] = go(m); ok(out['spot_' + id], m + ' 找不到空地');
      noWild(); at(hourOf(ph)); for (let i = 0; i < 5 && !zqHere(); i++) zqHour(); const e = zqHere(); ok(e && e.zq === id, `${id} 在 ${m} 的 ${ph} 沒出來 ${e && e.zq}`);
      noWild(); at(hourOf(bad)); zqHour(); ok(!(zqHere() && zqHere().zq === id), `${id} 在不對的時段（${bad}）也出來`);
      noWild(); at(hourOf(ph)); S.zq.cd[id] = S.t + 600; zqHour(); ok(!(zqHere() && zqHere().zq === id), `${id} 冷卻中還出來`);
      ok(!ZQ_CATCH[id].card && ZQ_CATCH[id].bait && ITEMS[ZQ_CATCH[id].bait], id + ' 列進了驛站卡或沒有餌');
    }
    { SHL_TIME.weatherHere = () => 'overcast'; go('kunlun'); noWild(); at(hourOf('day')); zqHour(); ok(!(zqHere() && zqHere().zq === 'ying'), '鷹陰天也出來'); SHL_TIME.weatherHere = () => 'clear'; }

    // 抓：套索、馴（貂 3、猴 4、鷹 5 回合）、成了就是寵物（一顆心）、馴服面板用牠自己的臉
    out.need = {};
    for (const id of ['diao', 'hou', 'ying']) {
      go(ZQ_CATCH[id].maps[0]); noPets(); noWild(); rest();
      const e = zqSpawn(ZQ_CATCH[id], [P.x + 2, P.y]); addItem('zq_lasso', 1); window.ZQ_HIT = 1; window.ZQ_SEQ = Array(9).fill('好');
      useItem(P.inv.findIndex(i => i.id === 'zq_lasso'));
      out.need[id] = ZQ_T && ZQ_T.need; ok(PANEL && PANEL.zq && ZQ_T.need === { diao: 3, hou: 4, ying: 5 }[id], id + ' 馴的回合不對 ' + out.need[id]);
      ok(PANEL && panelEl.querySelector('.who img').src === syFaceURL(id), id + ' 馴服面板不是牠的臉');
      PANEL.on.go.call(PANEL); PANEL.on.done.call(PANEL);
      const f = pwCur(); ok(f && f.kind === id && SY_KIND[id].names.includes(f.n) && pwHearts(f) === 1 && e.dead && !PANEL, id + ' 馴好了沒變成寵物 ' + (f && f.kind));
      ok(S.zq.got[id] === 1, id + ' 沒記抓到');
    }
    // 沒房子已經有一隻：套索不丟、說原因
    { const e = zqSpawn(ZQ_CATCH.ying, [P.x + 2, P.y]); addItem('zq_lasso', 1); const n0 = countItem('zq_lasso'); useItem(P.inv.findIndex(i => i.id === 'zq_lasso'));
      ok(!PANEL && countItem('zq_lasso') === n0 && /只能養一隻/.test(last()), '養不下還套 ' + last()); e.dead = e.hid = 1; }
    window.ZQ_HIT = undefined; window.ZQ_SEQ = undefined;
    // 貓狗攤：最下面「野外的」七張（8M 多四種）（沒見過是剪影，抓過的寫「抓過」）
    { gotoMap('wild', 95, 21); P.x = 95; P.y = 21; at(10); mapTick({}); pwShop('wild');
      const cs = panelEl.querySelectorAll('.sywcard'); ok(cs.length === 7 && /抓過/.test(cs[0].textContent) && /黃昏、夜裡/.test(cs[0].textContent) && /河魚/.test(cs[0].textContent) && /崑崙丘/.test(cs[2].textContent), '貓狗攤沒有「野外的」那一排 ' + cs.length);
      ok(panelEl.querySelectorAll('.pwcard').length === 3, '貓狗攤原本的三張不見了'); closePanel(); }

    // 詞綴逐條（12 條）：有作用；悶悶不樂時沒有
    ok(Object.keys(SY_AF).length === 12 && Object.keys(SY_AF).every(k => PW_AF[k].n.length <= 4 && PW_AF[k].d.length <= 14 && SHL_ICONS.has('pwa_' + k)), '詞綴名、說明長度或圖示不對');
    const fld = go('wild'); at(12); rest();
    const mk = (code) => { noPets(); const kind = Object.keys(SY_KIND).find(k => SY_KIND[k].pool.includes(code)); const e = pwNew(kind, { af: [code], xp: 30 }); e.ps = 'follow'; e.m = mapId(); const q = pwNear(P.x, P.y, e); e.x = q[0]; e.y = q[1]; S.pw.list.push(e); return e; };
    const both = (code, f) => { const e = mk(code); e.full = S.t + 2880; const a = f(e); e.full = S.t - 1; const c = f(e); out['af_' + code] = [a, c]; return [a, c]; };
        { let wd = day(); while (SHL_TIME.seasonOf(wd * 1440 + 120) !== 3) wd++; at(2, wd); const [a, c] = both('sy_nj', () => coldRate()); ok(c > 0 && Math.abs(a / c - SY_N.NJ) < 0.01, '暖頸沒作用 ' + [a, c]); at(12, 6); }
    { SHL_TIME.weatherHere = () => 'snow'; const [a, c] = both('sy_xx', () => wxPace()); SHL_TIME.weatherHere = () => 'clear'; ok(a === 1 && c < 1, '雪行沒作用 ' + [a, c]); }
    { const d0 = dryRnd; dryRnd = () => 0; const [a, c] = both('sy_tun', () => { const rk = { m: 'wild', own: 'wild', x: P.x, y: P.y, slots: [{ id: 'meat' }, { id: 'meat' }] }; try { dryNight(rk, S.t); } catch (er) { return 'err ' + er.message; } return rk.slots.length; }); dryRnd = d0; ok(a === 2 && c < 2, '囤食沒作用 ' + [a, c]); }
    // 鑽洞、摘果：各採 400 次，多給的那一份約兩成五（SY_N.ZD／ZG）
    for (const [code, kind, item] of [['sy_zd', 'ore', 'yzu_ore'], ['sy_zg', 'herb', 'herb_zx']]) { const [a, c] = both(code, (e) => { let n = 0; const L0 = log; log = function (t, cl) { if (String(t).startsWith(e.n) && /扒出|又摘來/.test(t)) n++; return L0.apply(this, arguments); }; try { for (let i = 0; i < 400; i++) gatherYield({ kind, item }); } finally { log = L0; } P.inv = P.inv.filter(it => it.id !== item); return n; }); ok(a > 70 && a < 130 && c === 0, code + ' 沒作用 ' + [a, c]); }
    { const [a, c] = both('sy_xy', () => { const st = P.prof.cai, x0 = st.xp, l0 = st.lv; st.lv = 1; st.xp = 0; gainProf('cai', 1); const v = st.xp; st.lv = l0; st.xp = x0; return Math.round(v * 1000); }); ok(c > 0 && Math.abs(a / c - SY_N.XY) < 0.02, '學樣沒作用 ' + [a, c]); }
    { at(23); const [a, c] = both('sy_wf', () => campRisk(S.t)); ok(c > 0 && Math.abs(a / c - SY_N.WF) < 0.01, '望風沒作用 ' + [a, c]); at(12); }
    { const [a, c] = both('sy_fb', () => { const n0 = S.gitems.filter(g => g.id === 'gold').reduce((s, g) => s + g.n, 0); const w = mkMon('bandit', P.x + 1, P.y, 'syT' + S.uid++); w.gold = 0; w.inv = []; S.ents.push(w); killEnt(w, P); const n = S.gitems.filter(g => g.id === 'gold').reduce((s, g) => s + g.n, 0) - n0; S.gitems = S.gitems.filter(g => g.id !== 'gold'); return n; }); ok(a >= SY_N.FB[0] && a <= SY_N.FB[1] && c === 0, '翻包沒作用 ' + [a, c]); }
    { const [a, c] = both('sy_yy', () => { const w = mkMon('wolf', P.x + 12, P.y, 'syT' + S.uid++); S.ents.push(w); const v = !!miniMon(w); w.dead = w.hid = 1; return v; }); ok(a && !c, '鷹眼沒作用 ' + [a, c]); }
    { const [a, c] = both('sy_fc', () => { const w = mkMon('wolf', P.x + 3, P.y, 'syT' + S.uid++); S.ents.push(w); let m = []; const H = hitOn; hitOn = (t, o) => { m.push(o.mult); return 0; }; try { playerShoot(w); w.hp = w.mhp - 1; playerShoot(w); } finally { hitOn = H; } w.dead = w.hid = 1; return m.join(); }); ok(a === SY_N.FC + ',1' && c === '1,1', '俯衝沒作用 ' + [a, c]); }
    { const [a, c] = both('sy_bx', () => { const bt = { id: 'syT', trk: 1, st: 0, m: 'wild', x: 40, y: 40, ox: 8, oy: -6, name: '測試', d: day(), days: 5 }; S.bt = (S.bt || []).concat(bt); let g = null; for (const f of TRK_LEAD) for (const l of f() || []) if (l.k === 'lbtsyT') g = l.go; S.bt.pop(); return g ? [g.x, g.y].join() : 'none'; }); ok(a === '44,37' && c === '48,34', '報信沒作用 ' + [a, c]); }
    { const [a, c] = both('sy_xt', () => { noWild(); const n = mark(); const e = zqSpawn(ZQ_CATCH.yema, [P.x + 20, P.y]); const s = /盤旋/.test(since(n)); if (e) e.dead = e.hid = 1; return s; }); ok(a && !c, '巡天沒作用 ' + [a, c]); }

    // 二、「夥伴」頁列坐騎
    { noPets(); pwAdd('dog', { af: ['xiu'] }); ride('horse'); S.zq.herd = [{ k: 'maoniu', n: '墨團', at: 'hy', d: day() }];
      charPanel(); PANEL.tab = 'pw'; renderPanel();
      const cs = panelEl.querySelectorAll('.pwc, .symc'), zq = panelEl.querySelectorAll('.symc .syzq'), t = panelEl.textContent;
      ok(cs.length === 3 && zq.length === 2 && /坐騎/.test(t) && /騎著/.test(t) && t.includes('寄在' + COACH_STOPS.hy.n) && /不怕冷/.test(t), '夥伴頁沒列坐騎 ' + [cs.length, zq.length]);
      closePanel(); S.zq.herd = []; S.mount = { own: 0 }; mountSync(); }

    // 三、反應
    go('wild'); rest(); noPets(); at(12);
    const fire = (x, y) => elAdd({ k: K(x, y), f: 'fire', u: S.t + 60 }), unfire = () => { for (const c of S.elg.slice()) elDel(c); };
    // 寵物：不踩火、不吃狀態、不在 S.ents
    { const d = pwAdd('dog', { af: ['xiu'] }); pwPlace(d); fire(d.x, d.y); pwStep(); ok(!syFire(d.x, d.y) && mdist(d, P) <= 2, '狗站在火上不讓開');
      for (let i = 0; i < 5; i++) { pwStep(); ok(!syFire(d.x, d.y), '狗走上火格'); }
      for (const k of ['fire', 'ice', 'water', 'thunder', 'oil']) elHit(d.x, d.y, k);
      ok(!d.el && !S.ents.includes(d), '寵物吃到元素的狀態 ' + JSON.stringify(d.el)); unfire();
      // 狗：你著火時叫，一天一次
      rest(); S.pw.syBark = 0; let n = mark(); elOn(P, 'fire'); pwStep(); ok(/汪汪直叫/.test(since(n)), '你著火狗沒叫 ' + JSON.stringify([P.el, S.pw.syBark, pwCur() && pwCur().ps, since(n)])); n = mark(); pwStep(); ok(!/汪汪直叫/.test(since(n)), '狗一天叫兩次'); rest(); }
    // 貓：不下水；你上岸了跟上
    let fl = go('wild'), sh = [];
    const dig = () => { sh = [1, 2, 3].map(i => [K(fl[0] + i, fl[1]), GR[K(fl[0] + i, fl[1])]]); sh.forEach(([k]) => { GR[k] = G.SHALLOW; }); }, undig = () => sh.forEach(([k, g]) => { GR[k] = g; });   // 空地上挖三格淺水（測完還原）
    dig();
    { const W = [fl[0] + 1, fl[1]]; P.x = fl[0]; P.y = fl[1];
      out.shallow = W; ok(elWater(K(W[0], W[1])) && passable(W[0], W[1]), '挖的淺水不是水');
      if (W) { noPets(); const c = pwAdd('cat', { af: ['ye'] }); P.x = W[0] - 1; P.y = W[1]; pwPlace(c); let wet = 0;
        P.x = W[0]; pwStep(); P.x = W[0] + 1; pwStep(); if (syWater(c.x, c.y)) wet++; pwStep(); if (syWater(c.x, c.y)) wet++;
        ok(!wet && !(c.x === P.x && c.y === P.y), '貓下水了 ' + [c.x, c.y, P.x, P.y]);
        P.x = W[0] - 1; pwStep(); pwStep(); ok(mdist(c, P) <= 2 && !syWater(c.x, c.y), '上岸了貓沒跟上'); delete P.el; } }
    undig();
    // 膽小的：雷雨天貼在你腳邊
    { noPets(); const e = pwAdd('dog', { af: ['xiu', 'hu'], bad: 'dan' }); go('wild'); pwPlace(e); e.x = P.x - 2; e.y = P.y; SHL_TIME.weatherHere = () => 'downpour'; pwStep(); const d1 = mdist(e, P); SHL_TIME.weatherHere = () => 'clear'; e.x = P.x - 2; e.y = P.y; pwStep(); ok(d1 === 1, '膽小的雷雨天沒貼腳邊 ' + d1); noPets(); rest(); }
    // 坐騎：不肯踩火；旄牛的字換成旄牛
    go('wild'); rest();
    { ride('horse'); fire(P.x + 1, P.y); const x0 = P.x; tryMove(1, 0); ok(P.x === x0 && SAYS.some(s => /馬怕火，不肯踩/.test(s.t || s.text || '')), '馬踩上火格');
      ride('maoniu'); tryMove(1, 0); ok(P.x === x0 && SAYS.some(s => /旄牛怕火/.test(s.t || s.text || '')), '旄牛的字沒換');
      // 火到腳邊：馬會摔（MT_FALL 1）；旄牛不摔
      window.MT_FALL = 1; ride('maoniu'); passTime(2, {}); ok(mountRiding(), '旄牛被火甩下來');
      ride('horse'); let n = mark(); passTime(2, {}); ok(!mountRiding() && /一驚/.test(since(n)) && !/被打得/.test(since(n)), '火到腳邊馬沒摔或字不對 ' + since(n)); window.MT_FALL = 0;
      // 沒騎的坐騎旁邊起火：跑回最近的驛站
      unfire(); rest(); S.mount = { own: 1, k: 'horse', n: '棗兒', map: 'wild', x: P.x + 2, y: P.y, d: 3, ride: 0, tie: 1, since: S.t, lost: null, acc: 0 }; mountSync(); fire(P.x + 3, P.y); n = mark(); passTime(2, {});
      ok(S.mount.lost === 'hy' && S.mount.tie === 1 && /跑回了/.test(since(n)), '拴著的馬旁邊起火沒跑回驛站 ' + JSON.stringify(S.mount)); unfire(); S.mount = { own: 0 }; mountSync(); }
    // 旄牛不發冷；精精涉水不濕（淋雨照濕）
    { rest(); ride('maoniu'); ok(elOn(P, 'ice') === '' && !elHas(P, 'chill'), '旄牛背上還發冷'); ride('horse'); ok(elOn(P, 'ice') === 'chill', '馬背上不發冷'); rest();
      fl = go('wild'); dig(); { P.x = fl[0] + 1; P.y = fl[1]; ride('jingjing'); elOn(P, 'wet', null, { quiet: 1 }); ok(!elHas(P, 'wet'), '精精涉水人濕了'); elOn(P, 'wet', null, { quiet: 1, rain: 1 }); ok(elHas(P, 'wet'), '精精背上淋雨不濕');
        rest(); ride('horse'); elOn(P, 'wet', null, { quiet: 1 }); ok(elHas(P, 'wet'), '騎馬涉水不濕'); rest(); }
      S.mount = { own: 0 }; mountSync(); undig(); }
    // 冰面：騎著滑一格、旄牛不滑；冰化連人帶馬落水
    { const R = (() => { for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 6; x++) { const ks = [0, 1, 2, 3, 4].map(i => K(x + i, y)); if (!elWater(ks[0]) && passable(x, y) && !rideBlock(x, y) && !inTown(x, y) && elWater(ks[1]) && elWater(ks[2]) && elWater(ks[3]) && !elWater(ks[4]) && passable(x + 4, y) && !rideBlock(x + 4, y) && !entAt(x, y)) return [x, y]; } })();
      out.river = R; ok(R, '灰窯原找不到三格寬的水');
      if (R) {
        const ice = () => { for (let i = 1; i <= 3; i++) elHit(R[0] + i, R[1], 'ice'); };
        rest(); P.x = R[0]; P.y = R[1]; ice(); ride('horse'); tryMove(1, 0); ok(P.x === R[0] + 2, '騎馬上冰沒滑 ' + (P.x - R[0]));
        P.x = R[0]; P.y = R[1]; ride('maoniu'); tryMove(1, 0); ok(P.x === R[0] + 1, '旄牛上冰滑了');
        P.x = R[0]; ride('horse'); for (let i = 0; i < 6 && P.x < R[0] + 4; i++) tryMove(1, 0); ok(P.x === R[0] + 4 && mountRiding(), '騎馬過不了冰面 ' + (P.x - R[0]));
        P.x = R[0]; ride('maoniu'); tryMove(1, 0); tryMove(1, 0); const n = mark(); elMelt(elCell(K(P.x, P.y)));
        ok(!mountRiding() && elHas(P, 'wet') && S.mount.map === 'wild' && !elWater(K(S.mount.x, S.mount.y)) && /游上了岸/.test(since(n)), '冰化了沒連人帶馬落水 ' + JSON.stringify([mountRiding(), elHas(P, 'wet'), S.mount.map, elWater(K(S.mount.x, S.mount.y)), S.mount.x, S.mount.y, P.x, P.y]));
        unfire(); rest(); S.mount = { own: 0 }; mountSync();
      } }

    // 四、說明頁兩頁
    { const hp = helpPages(), a = hp.find(x => x[0] === '夥伴'), e = hp.find(x => x[0] === '元素');
      ok(a && e && (a[1].match(/class="syhr"/g) || []).length <= 8 && (e[1].match(/class="syhr"/g) || []).length === 8 && HELP_LEAD['夥伴'] && HELP_LEAD['元素'], '說明頁兩頁不對');
      ok(/火.*草|草、田/.test(e[1]) && /濕的人直接凍住/.test(e[1]) && /下雨/.test(e[1]), '元素頁少了反應'); }
    noPets(); rest();
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  const fail = r.fail.slice(), ok = (c, m) => { if (!c) fail.push(m); }, ev = (f, a) => p.evaluate(f, a);
  const shot = async (n) => { await p.waitForTimeout(250); await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  const key = async (k, n) => { for (let i = 0; i < (n || 1); i++) { await p.keyboard.press(k); await p.waitForTimeout(60); } };

  // 五、全線實走
  // 1. 灰窯買狗：撞攤子、點第一張、帶走
  await ev(() => { newGame(); closePanel(); headClose(); window.CHAT_OFF = 1; SHL_TIME.weatherHere = () => 'clear'; S.t = 6 * 1440 + 10 * 60; P.gold = 600; gotoMap('wild', 95, 21); P.x = 95; P.y = 21; mapTick({}); pwStep(); refreshHUD(); });
  await key('ArrowUp'); await p.waitForFunction(() => PANEL && PANEL.m === 'wild' && document.querySelector('.pwcard'));
  await shot('walk1_shop');
  await p.click('.pwcard[data-arg="0"]'); await p.click('[data-act="buy"]');
  ok(await ev(() => !!pwCur() && pwCur().kind === 'dog' && !PANEL), '實走：沒買到狗');
  // 2. 驛站打聽：撞驛丞，頭上按「馬」，再按「野外的坐騎」
  const headPick = async (re) => { const i = await ev((s) => { if (!HEAD) return -1; const L = (HEAD.opts && HEAD.opts.length ? HEAD.opts : headRows().flat()).map(o => o.label || ''); return L.findIndex(l => new RegExp(s).test(l)); }, re); if (i >= 0) await key('Digit' + ((i + 1) % 10)); return i; };
  await ev(() => { const d = COACH_STOPS.hy.drv; P.x = d[0]; P.y = d[1] + 1; pwPlace(pwCur()); mapTick({}); coachSync(); refreshHUD(); });
  await key('ArrowUp'); await p.waitForFunction(() => HEAD, null, { timeout: 5000 }).catch(() => {});
  const asked = [await headPick('^馬$')]; await p.waitForTimeout(150); asked.push(await headPick('野外的坐騎'));
  await p.waitForFunction(() => PANEL && document.querySelector('.zqcs'), null, { timeout: 5000 }).catch(() => {});
  ok(await ev(() => !!document.querySelector('.zqcs') && document.querySelectorAll('.zqc').length === 7), '實走：驛站沒開「野外的坐騎」 ' + asked);
  await shot('walk2_ask'); await ev(() => closePanel());
  // 3. 抓野馬：放餌、退開等牠吃、三格內丟套索、照預告按鍵馴
  const fld = await ev(() => {
    // 人會走動：找不到 24 格內沒人的空地就放寬
    const sp = (() => { for (const far of [24, 16, 10]) for (let y = 58; y > 20; y -= 2) for (let x = 20; x < 90; x += 2) { P.x = x; P.y = y; if (passable(x, y) && !ROAD[K(x, y)] && exposure() === 'outdoor' && !inTown(x, y) && !safeAt(x, y) && !rideBlock(x, y) && [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6].every(d => passable(x + d, y) && !elWater(K(x + d, y)) && !OB[K(x + d, y)]) && !S.ents.some(e => !e.dead && e.k !== 'ani' && mdist(e, P) < far)) return [x, y]; } })();
    for (const e of S.ents) if (e.zq || (e.k === 'mon' && mdist(e, P) < 30)) e.dead = e.hid = 1;
    S.zq.cd = {}; const e = zqSpawn(ZQ_CATCH.yema, [sp[0] + 6, sp[1]]); e.told = 1; pwPlace(pwCur());
    addItem('soybean', 2); addItem('zq_lasso', 1); P.bar = ['soybean', 'zq_lasso']; P.face = [1, 0]; P.fx = 1; window.ZQ_HIT = 1; P.sat = 90; P.fat = 0; refreshHUD(); return sp;
  });
  await shot('walk3_wild');
  await key('Digit1');   // 放餌在面前
  ok(await ev(() => S.gitems.some(g => g.id === 'soybean')), '實走：餌沒放下');
  await key('ArrowLeft', 4);   // 退開四格
  for (let i = 0; i < 30 && !(await ev(() => { const e = zqHere(); return !!e && e.eat > S.t; })); i++) await key('Space');
  ok(await ev(() => { const e = zqHere(); return !!e && e.eat > S.t; }), '實走：野馬沒來吃餌');
  for (let i = 0; i < 6 && await ev(() => mdist(zqHere(), P) > 3); i++) await key('ArrowRight');
  await shot('walk3_bait');
  await ev(() => { const e = zqHere(); P.face = [Math.sign(e.x - P.x), 0]; });
  await key('Digit2');
  if (process.env.DBG) console.log('lasso', JSON.stringify(await ev(() => [S.log.slice(-4).map(l => l.t), mdist(zqHere() || P, P), P.bar, countItem('zq_lasso'), !!PANEL])));
  await p.waitForFunction(() => PANEL && PANEL.zq, null, { timeout: 5000 }).catch(() => {});
  ok(await ev(() => !!(PANEL && PANEL.zq)), '實走：套索沒套中');
  let shotT = 0;
  for (let i = 0; i < 12 && await ev(() => ZQ_T && !ZQ_T.res); i++) {
    if (!(await ev(() => !!MGAME))) await key('Space');
    await p.waitForFunction(() => MGAME || (ZQ_T && ZQ_T.res), null, { timeout: 5000 }).catch(() => {});
    if (!shotT) { shotT = 1; await shot('walk3_tame'); }
    const a = await ev(() => (MGAME ? MGAME.a : -1)); if (a >= 0) await key('Digit' + (a + 1));
    if (process.env.DBG) console.log('tame', a, JSON.stringify(await ev(() => [ZQ_T && ZQ_T.ok, ZQ_T && ZQ_T.miss, ZQ_T && ZQ_T.msg, MGAME && MGAME.res, MGAME && MGAME.pick, !!PANEL])));
    await p.waitForFunction(() => !MGAME || MGAME.res, null, { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(900);
  }
  ok(await ev(() => ZQ_T && ZQ_T.res === 'ok'), '實走：野馬沒馴下來');
  await shot('walk3_tamed'); await key('Enter');
  ok(await ev(() => zqCur() === 'yema' && !PANEL), '實走：野馬沒成為坐騎');
  // 4. 騎上去：走到旁邊按 V
  await ev(() => { const M = S.mount, s = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => passable(M.x + dx, M.y + dy) && !OB[K(M.x + dx, M.y + dy)] && !entAt(M.x + dx, M.y + dy)) || [1, 0]; P.x = M.x + s[0]; P.y = M.y + s[1]; if (OB[K(P.x, P.y)]) delete OB[K(P.x, P.y)]; pwPlace(pwCur()); refreshHUD(); });
  await key('KeyV'); await p.waitForFunction(() => mountRiding(), null, { timeout: 5000 }).catch(() => {});
  ok(await ev(() => mountRiding()), '實走：上不了野馬');
  await key('ArrowLeft', 3); await shot('walk4_ride');
  // 5. 火把燒草趕狼：三隻狼在面前的草上，按 Y 點最前面那隻
  const burn = await ev(() => {
    const g = (x, y) => AM_GCAT[GR[K(x, y)]] === AM_C.GRASS && passable(x, y) && !OB[K(x, y)] && !ROAD[K(x, y)] && !inTown(x, y) && !entAt(x, y);
    let s = null; for (let y = 60; y > 15 && !s; y -= 1) for (let x = 15; x < 95; x++) if (g(x, y) && g(x - 1, y) && [1, 2, 3, 4].every(d => g(x + d, y)) && g(x + 2, y - 1) && g(x + 2, y + 1) && !rideBlock(x - 1, y)) { s = [x, y]; break; }
    P.x = s[0] - 1; P.y = s[1]; P.face = [1, 0]; P.fx = 1; pwPlace(pwCur());
    for (const e of S.ents) if (e.k === 'mon' && mdist(e, P) < 20) e.dead = e.hid = 1;
    const ws = [[s[0], s[1]], [s[0] + 1, s[1]], [s[0] + 2, s[1] - 1]].map(([x, y], i) => { const w = mkMon('wolf', x, y, 'syW' + i + '_' + S.uid++); w.syT = 1; S.ents.push(w); return w; });
    P.lights = P.lights || {}; P.lights.torch = { until: S.t + 600 }; P.hp = maxHp(); refreshHUD(); return { s, ids: ws.map(w => w.id) };
  });
  await key('KeyY');
  ok(await ev(() => EL_NF > 0 && S.ents.some(e => e.syT && elHas(e, 'fire'))), '實走：火把沒點著狼和草 ' + JSON.stringify(await ev(() => [EL_NF, S.ents.filter(e => e.syT).map(e => [e.x - P.x, e.y - P.y, e.el, e.dead]), S.log.slice(-3).map(l => l.t)])));
  await shot('walk5_fire'); await ev(() => S.ents.forEach(e => { if (e.syT && elHas(e, 'fire')) e.syF = 1; }));
  for (let i = 0; i < 6; i++) { await key('Space'); await ev(() => { P.hp = maxHp(); }); }
  const burnt = await ev(() => ({ fire: EL_NF, ash: S.elg.filter(c => c.f === 'ash').length, burned: S.ents.filter(e => e.syF).length, away: S.ents.filter(e => e.syT && !e.dead).map(e => mdist(e, P)), riding: mountRiding() }));
  ok(burnt.burned >= 1, '實走：狼沒著火');
  console.log('burn', JSON.stringify(burnt));
  await shot('walk5_run');
  // 6. 下雨：燒著的 10 分鐘內滅
  await ev(() => { SHL_TIME.weatherHere = () => 'downpour'; });
  for (let i = 0; i < 7; i++) await key('Space');
  ok(await ev(() => EL_NF === 0), '實走：下雨火沒滅');
  await shot('walk6_rain');
  // 7. 冰面過河：直接把水凍上，騎著走過去（會滑）
  const riv = await ev(() => {
    SHL_TIME.weatherHere = () => 'clear'; for (const e of S.ents) if (e.k === 'mon') e.dead = e.hid = 1; delete P.el; P.hp = maxHp();
    for (let y = 30; y < MH - 2; y++) for (let x = 2; x < MW - 6; x++) { const ks = [0, 1, 2, 3, 4].map(i => K(x + i, y)); if (!elWater(ks[0]) && passable(x, y) && !rideBlock(x, y) && !inTown(x, y) && elWater(ks[1]) && elWater(ks[2]) && elWater(ks[3]) && !elWater(ks[4]) && passable(x + 4, y) && !rideBlock(x + 4, y) && !entAt(x, y)) {
      P.x = x; P.y = y; pwPlace(pwCur()); for (let i = 1; i <= 3; i++) elHit(x + i, y, 'ice'); refreshHUD(); return [x, y]; } }
  });
  ok(riv, '實走：找不到河');
  await shot('walk7_ice');
  for (let i = 0; i < 4 && await ev((r) => P.x < r[0] + 4, riv); i++) await key('ArrowRight');
  ok(await ev((r) => P.x >= r[0] + 4 && mountRiding(), riv), '實走：騎不過冰面');
  await shot('walk7_cross');
  // 8. 回鎮：到南門外下馬（V），走進城，按 C 開「夥伴」頁
  await ev(() => { const s = STN.hy.park[0]; P.x = s[0]; P.y = s[1] - 1; pwPlace(pwCur()); refreshHUD(); });
  await key('KeyV'); await p.waitForFunction(() => !mountRiding(), null, { timeout: 5000 }).catch(() => {});
  await key('KeyC'); await p.waitForFunction(() => PANEL && document.querySelector('.tabs .tab'), null, { timeout: 5000 }).catch(() => {});
  await p.click('.tabs .tab[data-arg="pw"]').catch(async () => { await ev(() => { PANEL.tab = 'pw'; renderPanel(); }); });
  await p.waitForTimeout(200);
  const pg = await ev(() => ({ pets: document.querySelectorAll('.pwc').length + document.querySelectorAll('.symc').length, zq: document.querySelectorAll('.symc .syzq').length, t: (document.querySelector('.panel') || {}).textContent || '' }));
  ok(pg.pets === 2 && pg.zq === 1 && /野馬/.test(pg.t), '實走：夥伴頁沒看到狗與野馬 ' + JSON.stringify([pg.pets, pg.zq]));
  await shot('walk8_partner');
  // 說明頁：按 H，切到「夥伴」「元素」
  await ev(() => closePanel()); await key('KeyH'); await p.waitForFunction(() => PANEL && document.querySelector('.hcat'));
  await p.click('.hcat[data-arg="2"]'); await p.click('.tab:has-text("夥伴")'); await shot('help_pet');
  await p.click('.hcat[data-arg="3"]'); await p.click('.tab:has-text("元素")'); await shot('help_elem');
  ok(await ev(() => document.querySelectorAll('.syhr').length === 8), '說明頁「元素」不是 8 行');
  for (const e of errs) fail.push(e);
  await b.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('PASS beast_walk');
})();
