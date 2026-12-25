// 第 48 批 9E 勢力加深：十八家都有三級以上的好處、據點的便利真的有用；改過做法的差事各走一次（查驗對錯、調停三選、籌辦缺料與料錢、巡看三處、比試三回合、盯梢看與被看見）；
// 六個外區的名聲加減與三級的影響（招呼、店價、信得過才有的差事）；兩邊都熟的六對各來一次；據點裡屬於你的東西；存讀檔、舊檔；文字紅線。
// 用法：node v2/tests/fac2.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.FQ_AMBUSH = 0; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof S !== 'undefined' && S && S.player);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    newGame(); closePanel(); P.gold = 5000;
    try {
    const calm = () => { P.hp = maxHp(); P.sat = 100; P.fat = 0; S.over = null; S.arrest = null; P.wanted = 0; closePanel(); headClose(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const at = (h) => { S.t = Math.floor(S.t / 1440) * 1440 + h * 60; };
    const go = (m, x, y) => { if (mapId() !== m) gotoMap(m, x || 5, y || 5); calm(); };
    const setRep = (f, v) => { if (f === 'hs') hsS().rep = v; else if (!FAC_IDS.includes(f)) fqRepAdd(f, v - fqRepOf(f)); else facS()[f] = v; };
    at(9);

    // ---- 一、三級好處 ----
    const ALL = [...FAC_IDS, 'hs']; out.fac = ALL.length;
    const L = (f) => f === 'hs' ? YE_PERK.hs : FAC_PERK[f];
    ok(ALL.length === 18, '不是十八家 ' + ALL.length);
    for (const f of ALL) { ok(L(f).length >= 3 && new Set(L(f).map(p => p[0])).size >= 3, `${f} 好處不到三級`); ok(L(f).every(p => p[2] && p[3] && icoURL(p[1])), `${f} 好處缺字`); }
    { const nm = ALL.flatMap(f => L(f).map(p => [p[2], f])); for (const f of ALL) ok(L(f).some(p => p[2] !== '熟客' && nm.filter(x => x[0] === p[2]).length === 1), `${f} 沒有自己獨有的好處`); }
    // 據點的便利：聲望不夠按不了、夠了按得動、一天一次
    const svc = (f, i) => { const B = fqBoardsOf(f)[0], T = yeSvs(f)[i]; go(B.m); setRep(yeF(f), 0); fqPanel(B.id); ok(/disabled/.test((document.querySelector(`#panel [data-act="yesv"][data-arg="${i}"]`) || {}).outerHTML || ''), `${f} 聲望 0 也按得動 ${T[2]}`);
      setRep(yeF(f), T[0]); renderPanel(); const btn = document.querySelector(`#panel [data-act="yesv"][data-arg="${i}"]`); ok(btn, `${f} 牌子上沒有 ${T[2]}`); return () => { PANEL.on.yesv(i); }; };
    const again = (f, i) => { ok(/今天用過/.test(yeSvWhy(f, yeSvs(f)[i])), `${f} 第 ${i} 項一天能用兩次`); };
    { const u = svc('dawn', 0); P.hp = 10; u(); ok(P.hp >= 10 + Math.floor(maxHp() / 2), '破曉包紮沒回血'); again('dawn', 0); }
    { const u = svc('star', 0); addItem('fsg_tea', 1); u(); ok(yeSvs('star')[0], ''); closePanel(); const s0 = S.log.length; yeQuote(); ok(SAYS.some(s => /扶桑葉茶/.test(s.text || s.t || (s.el && s.el.textContent) || '')) || document.getElementById('onmap').textContent.includes('扶桑葉茶'), '天星行情沒說話'); }
    { const u = svc('shikui', 0); at(21); const d0 = S.t; u(); ok(S.t > d0 + 300 && P.fat === 0, '空棺沒睡到天亮'); }
    { svc('shikui', 1); at(12); ok(/入夜/.test(yeSvWhy('shikui', yeSvs('shikui')[1])), '白天也有送靈隊'); at(21); calm(); yeSvs('shikui')[1][4].do(); HEAD.opts[0].fn(); ok(mapId() === 'guandao' && passable(P.x, P.y), '送靈隊沒到渡陰關 ' + mapId()); }
    { const u = svc('gumu', 0); P.fat = 60; sickFix(); P.sick.cur.zhang = { sev: 'light', day: day(), how: '' }; u(); ok(!sickHas('zhang') && P.fat <= 40, '蠱浴沒用'); again('gumu', 0); }
    { const u = svc('gumu', 1); u(); go('zhangze'); festSync(); const M = MAPS.zhangze.marks.filter(a => a.ye); ok(M.length >= 3 && M.length <= 5, '尋草蟲沒標 ' + M.length); S.t += 1500; festSync(); ok(!MAPS.zhangze.marks.some(a => a.ye), '尋草蟲過期沒收'); }
    { const u = svc('qiongqi', 0); P.sat = 40; P.fat = 50; u(); ok(P.sat > 55 && P.fat < 35, '寨酒沒用'); again('qiongqi', 0); }
    { svc('qiongqi', 1); calm(); yeSvs('qiongqi')[1][4].do(); HEAD.opts[0].fn(); ok(mapId() === 'xibei', '快馬沒到'); }
    { const u = svc('heshou', 0); u(); festSync(); ok(MAPS.kunlun.marks.filter(a => a.ye).length === LAIRS.length, '獸跡沒標'); S.ye.mk = null; festSync(); }
    { svc('heshou', 1); takeItems('hide', countItem('hide')); ok(/三張/.test(yeSvWhy('heshou', yeSvs('heshou')[1])), '沒皮也能鞣'); addItem('hide', 3); const n = countItem('hide_fine'); yeSvs('heshou')[1][4].do(); ok(countItem('hide_fine') === n + 1 && !countItem('hide'), '鞣皮沒換'); again('heshou', 1); }
    { const u = svc('yinwu', 0); P.corrupt = 20; u(); ok(P.corrupt <= 6, '淨霧沒用 ' + P.corrupt); again('yinwu', 0); }
    { const u = svc('yinwu', 1); P.shadow = 0; u(); ok(P.shadow === 30, '影霧沒用'); P.shadow = 0; }
    { const u = svc('hs', 0); at(22); const d0 = S.t; u(); ok(S.t > d0 + 300, '藏身鋪沒睡'); }
    { svc('hs', 1); at(21); calm(); yeSvs('hs')[1][4].do(); ok(HEAD.opts.length === 2, '夜船去處不對'); HEAD.opts[0].fn(); ok(mapId() !== 'guandao', '夜船沒走'); }
    { at(9); const e = { def: 'gs_ya' }; hsS().rep = 0; const m0 = PRICE_MULTS.map(f => { try { return f(e, 'bread'); } catch (x) { return 1; } }).reduce((a, c) => a * c, 1); hsS().rep = 5; const sh = shopOf(e); if (sh === 'gui_dy') { const m1 = PRICE_MULTS.map(f => { try { return f(e, 'bread'); } catch (x) { return 1; } }).reduce((a, c) => a * c, 1); ok(m1 < m0, '鬼市沒便宜'); } }

    // ---- 二、改過做法的差事 ----
    const TS = Object.values(FQ_T).filter(T => T.ye), cnt = {}; for (const T of TS) cnt[T.ye.k] = (cnt[T.ye.k] || 0) + 1; out.modes = cnt;
    ok(TS.filter(T => !T.extra).length >= 30 && Object.keys(cnt).length === 6, '改寫不到三十件或六種不齊');
    const take = (id) => { const T = FQ_T[id], X = fqS(), B = fqBoardsOf(T.f)[0]; for (const q of fqAll()) S.quests.splice(S.quests.indexOf(q), 1); for (const f of [T.f, ...Object.keys(T.foe || {})]) setRep(yeF(f) === 'tiangong' ? 'tiangong' : yeF(f), 30);
      X.of[T.f] = [{ k: id + ':' + X.d, id, t: T.gen({ f: T.f, d: X.d, r: (j) => wr('t:' + id, X.d, j), pick: (a) => a[0] }) }]; X.took[T.f] = []; const w = fqTake(T.f, id + ':' + X.d, B.id); ok(!w, `${id} 接不了 ${w}`); return fqMine(T.f); };
    const stand = (a) => { const s = fqSpot(a); if (!s) return; const n = DIRS.map(([dx, dy]) => [s[0] + dx, s[1] + dy]).find(([x, y]) => passable(x, y) && !entAt(x, y)); if (n) { P.x = n[0]; P.y = n[1]; } return n; };
    const cost = {};
    for (const T of TS) {
      const id = T.id, k = T.ye.k; at(T.ye.k === 'watch' ? 21 : 10); calm(); const q = take(id); if (!q) continue; if (q.t.night) at(21);
      go(q.t.at.m); at(q.t.night ? 21 : 10); festSync(); ok(stand(q.t.at), `${id} 站不到記號旁`); const t0 = S.t, pay0 = q.reward;
      if (k === 'verify') {
        fqUse(q); ok(HEAD && HEAD.opts.length === 4, `${id} 不是三樣加再看`); ok(S.t - t0 >= 60, `${id} 沒花時間`);
        HEAD.opts[3].fn(); ok(HEAD && HEAD.opts.length === 2, `${id} 再看一遍沒排除一樣`);
        const S0 = T.ye.sets.find(s => HEAD.text.startsWith(s[0])), bad = S0[1], o = HEAD.opts.slice(); o.find(x => x.label === bad).fn(); ok(q.ok && q.reward === pay0, `${id} 挑對了沒辦好`);
        const q2 = take(id); q2.t.seen = 1; go(q2.t.at.m); festSync(); fqUse(q2); HEAD.opts.find(x => !T.ye.sets.some(s => s[1] === x.label)).fn(); ok(q2.ok && q2.reward === Math.round(pay0 / 2), `${id} 挑錯沒有少一半`);
      } else if (k === 'mediate') {
        for (let i = 0; i < 3; i++) { const qq = i ? take(id) : q; go(qq.t.at.m); festSync(); const E = [T.ye.a[3], T.ye.b[3], T.ye.mid[1]][i], rp = Object.fromEntries(Object.keys(E.rep || {}).map(f => [f, fqRepOf(f)])), af = Object.fromEntries(Object.keys(E.aff || {}).map(d => { const e = S.ents.find(x => x.def === d); ok(e, `${id} 找不到人 ${d}`); return [d, e ? e.aff || 0 : 0]; })), t1 = S.t;
          fqUse(qq); ok(HEAD && HEAD.opts.length === 3, `${id} 不是三個選法`); HEAD.opts[i].fn(); ok(qq.ok, `${id} 第 ${i} 個選法沒辦好`);
          for (const f in rp) ok(Math.abs(fqRepOf(f) - rp[f] - E.rep[f]) < .02, `${id} 聲望沒照寫的變 ${f}`); for (const d in af) { const e = S.ents.find(x => x.def === d); ok(e && e.aff === af[d] + E.aff[d], `${id} 好感沒變 ${d}`); } if (i === 2) ok(S.t - t1 >= 120, `${id} 折衷沒花兩小時`); calm(); at(10); }
      } else if (k === 'gather') {
        for (const [i] of T.ye.mats) takeItems(i, countItem(i)); fqUse(q); ok(!q.ok && /還缺/.test(S.log[S.log.length - 1].t), `${id} 沒料也做得了`); ok(/還缺/.test(objHint(K(q.t.at.x, q.t.at.y)).st), `${id} 提示沒寫缺什麼`);
        for (const [i, n] of T.ye.mats) addItem(i, n); fqUse(q); const c = T.ye.mats.reduce((s, [i, n]) => s + ITEMS[i].v * n, 0); ok(q.ok && q.t.bonus === c && T.ye.mats.every(([i]) => !countItem(i)), `${id} 料沒收或料錢沒還`); cost[id] = c;
      } else if (k === 'patrol') {
        // 鬼市有幾晚守關兵會來突查、當場搜身（duyin.js raidStart），那是照設計打斷；這裡量的是巡邏，先當今晚查過了
        ok(q.need === 3, `${id} 不是三處`); let evn = 0; for (let i = 0; i < 3; i++) { festSync(); if (q.t.at.m === 'guandao') dyS().rn = nightOf(S.t); const a = q.t.ss.find(x => !x.done); ok(stand(a) && OB[K(a.x, a.y)] === O.FQ_MARK, `${id} 第 ${i + 1} 處到不了`); headClose(); ODEF[O.FQ_MARK].use(a.x, a.y); if (HEAD) { evn++; HEAD.opts[i % HEAD.opts.length].fn(); } headClose(); if (q.t.night) at(21); }
        ok(q.ok && evn === 1, `${id} 走完三處：好了 ${q.ok}、小事 ${evn}`);
      } else if (k === 'bout') {
        const win = (qq, right) => { fqUse(qq); let n = 0; while (HEAD && n++ < 5) { const i = T.ye.tells.findIndex(x => x[0] === HEAD.text), j = T.ye.tells[i][1], r0 = window.rnd; HEAD.opts[right ? j : (j + 1) % 3].fn(); if (qq.ok) headClose(); } return n; };
        ok(T.ye.tells.length >= 6 && T.ye.mv.length === 3, `${id} 招不夠`); ok(win(q, 1) === 3 && q.ok && q.reward === pay0, `${id} 全對沒贏`);
        P.prof && (P.prof[T.prof || 'zong'] = Object.assign(P.prof[T.prof || 'zong'] || {}, { lv: 0 })); const q2 = take(id); go(q2.t.at.m); festSync(); win(q2, 0); ok(q2.ok && q2.reward <= pay0, `${id} 全錯沒收場`);
      } else {
        at(14); fqUse(q); ok(!q.t.w, `${id} 白天也能盯`); at(21); fqUse(q); const e = yeEnt(q); ok(q.t.w && e, `${id} 人沒出來`); if (!e) continue;
        const near = (d) => { for (const [dx, dy] of [[-d, 0], [d, 0], [0, d], [0, -d], [-d, 1], [d, 1], [1, d], [1, -d]]) { const x = e.x + dx, y = e.y + dy; if (inb(x, y) && passable(x, y) && los(x, y, e.x, e.y) && !((x - e.x) * e.fx > 0)) return [x, y]; } return null; };
        let n = 0; while (q.t.w && n++ < 400) { S.t = Math.floor(S.t / 1440) * 1440 + 21 * 60 + n % 60 * 2; npcTurn(e); const c = near(5) || near(4) || near(6); if (c) { P.x = c[0]; P.y = c[1]; yeWatchTick(); } }
        ok(q.ok && !yeEnt(q), `${id} 保持距離盯不完 ${JSON.stringify(q.t.w)}`);
        const q2 = take(id); go(q2.t.at.m); at(21); festSync(); fqUse(q2); const e2 = yeEnt(q2); for (let i = 0; i < 8 && q2.t.w; i++) { P.x = e2.x; P.y = e2.y + 1; yeWatchTick(); } ok(!q2.ok && !q2.t.w && q2.t.wd === fqDay() && !yeEnt(q2), `${id} 貼著也沒被看見`);
        fqUse(q2); ok(!q2.t.w, `${id} 被看見當晚又出來`); S.t += 1440; fqUse(q2); ok(q2.t.w, `${id} 隔天沒再出來`); calm(); fqFail(q2, '測試'); 
      }
    }
    out.cost = cost;
    // 望風：在哪塊牌子接就在哪區
    for (const m of ['heishui', 'zhaoyao']) { const t = fqLocal(JSON.parse(JSON.stringify(FQ_T.h_watch.gen({ f: 'hs', d: 1, r: () => 0, pick: a => a[0] }))), m); ok(t.at.m === m && t.ss.every(a => a.m === m), '望風沒跟著牌子'); go(m); const s = t.ss[0]; for (const a of t.ss.slice(1)) { const c = fqSpot(a); ok(c && findPath(null, s.x, s.y, c[0], c[1], 9000), `望風 ${m} ${a.n} 走不到`); } }

    // 舊檔接到一半的巡看只有一處，照樣辦得完
    { const q = take('s_route'); delete q.t.ss; q.need = 1; go(q.t.at.m); festSync(); fqUse(q); ok(q.ok, '舊檔的巡看辦不完'); }

    // ---- 三、外區名聲 ----
    S.quests = S.quests.filter(q => !q.fq); S.ye.reg = {};
    const D = [0]; const home = { beishan: 'zhenbei', dongshan: 'zhendong', nanshan: 'zhennan', kunlun: 'sanwei', haine: 'heishui', haiwai: 'qigong' };
    for (const r of YE_REGS) {
      go(home[r]); at(10); S.ye.reg[r] = 0; ok(yeReg() === r, `${home[r]} 不是 ${r}`);
      ok(YE_HI[r].slice(1).every(a => a.length >= 3) && YE_HI[r].flat().length >= 8 && new Set(YE_HI[r].flat()).size === YE_HI[r].flat().length, `${r} 招呼不夠`);
      ok(yePrice() === 1, `${r} 生面孔就便宜`); const e = S.ents.find(e => e.k === 'npc' && !e.dead && !isKid(e) && !DEF[e.def].guard && !qgGarbled(e)); P.karma = 0;
      const seen = []; for (const v of [-5, 10, 25, 50]) { S.ye.reg[r] = v; let hit = 0; for (let d = 0; d < 14 && !hit; d++) { const t = S.t; S.t += d * 1440; if (YE_HI[r][v < 0 ? 0 : yeTier(r)].includes(greetLine(e))) hit = 1; S.t = t; } seen.push(hit); }
      ok(!e || seen.join('') === '1111', `${r} 招呼沒照級數 ${seen}`);
      S.ye.reg[r] = -5; const p0 = yePrice(); const ps = [10, 25, 50].map(v => { S.ye.reg[r] = v; return yePrice(); }); ok(p0 > 1 && ps[0] < 1 && ps[1] < ps[0] && ps[2] < ps[1] && ps[2] >= .9, `${r} 店價不對`);
      const gid = YE_GOOD[r], gf = FQ_T[gid].f; S.fq.of = {}; S.ye.reg[r] = 24; ok(!fqOffers(gf).some(o => o.id === gid), `${r} 還不熟就有好差事`); S.fq.of = {}; S.ye.reg[r] = 25; ok(fqOffers(gf).some(o => o.id === gid) && fqOffers(gf).length === 3, `${r} 信得過了沒有好差事`); S.fq.of = {}; S.ye.reg[r] = 0;
      crime('steal', { seenBy: [e || P] }); ok(yeRep(r) === -3, `${r} 偷東西沒扣 ${yeRep(r)}`); crime('assault', { seenBy: [e || P] }); ok(yeRep(r) === -7, `${r} 打人沒扣`); crime('steal', { seenBy: [] }); ok(yeRep(r) === -7, `${r} 沒人看見也扣`); calm(); S.ye.reg[r] = 0;
      const bid = Object.keys(QB_BOARD).find(b => regionOf(QB_BOARD[b].m) === r);
      if (bid) ok(xqbBid({ id: 'yt', town: 'qb', bd: bid, kind: 'kill' }) === bid, `${r} 委託認不出是哪塊榜`);
      const T = Object.values(FQ_T).find(T => T.ye && T.gen({ f: T.f, d: 1, r: () => 0, pick: a => a[0] }).at && regionOf(T.gen({ f: T.f, d: 1, r: () => 0, pick: a => a[0] }).at.m) === r); const q = take(T.id); q.ok = 1; const v0 = yeRep(r); fqClaim(q, fqBoardsOf(T.f)[0].id); ok(yeRep(r) === v0 + 2, `${r} 交差沒加名聲 ${T.id} ${yeRep(r)}`);
    }
    // 委託、動靜、捐修、懸賞、欠債各一次（走真的函式）
    { S.ye.reg = {}; go('zhenbei'); at(10); const q = { id: 'ytq', town: 'qb', bd: 'yx_zb', kind: 'kill', status: 'done', need: 1, prog: 1, reward: 10, title: '測試', target: 'dh_wolf' }; S.quests.push(q); try { questClaim(q); } catch (e) { fail.push('委託交不了 ' + e.message); } ok(q.status === 'claimed' && yeRep('beishan') === 2, '委託沒加名聲 ' + yeRep('beishan') + q.status); S.quests = S.quests.filter(x => x !== q);
      const v = yeRep('beishan'); const ev = Object.keys(STIR).find(k => STIR[k].xp && STIR[k].at === 'zhenbei' && STIR[k].ends && STIR[k].ends.ok); ok(ev, '鎮北沒有動靜'); if (ev) { xpApply({ id: ev, d: {} }, 'ok'); ok(yeRep('beishan') === v + 3, '動靜沒加名聲'); xpApply({ id: ev, d: {} }, 'ok', 1); ok(yeRep('beishan') === v + 3, '人不在也加名聲'); }
      const v2 = yeRep('beishan'); P.gold = 5000; xvGive('zhenbei', 0); ok(yeRep('beishan') === v2 + 2, '捐修沒加名聲'); P.gold = 0; xvGive('zhenbei', 1); ok(yeRep('beishan') === v2 + 2, '沒錢也加名聲'); P.gold = 5000;
      const v3 = yeRep('dongshan'); addItem('bread', 1); const bt = { id: 1, name: '測試', region: 'ds', tok: 'bread', reward: 1, st: 1, base: 'x' }; try { btClaim(bt); } catch (e) { out.bt = e.message; } ok(bt.st === 2 && yeRep('dongshan') === v3 + 3, '懸賞沒加名聲 ' + bt.st);
      const who = Object.values(DEF).find(d => d.map === 'zhennan' && d.shop); tyS().debt[who.id] = { n: 5, due: day() - 1 }; const v4 = yeRep('nanshan'); dawn(); ok(!S.ties.debt[who.id] && yeRep('nanshan') === v4 - 3, '欠債逾期沒扣名聲 ' + yeRep('nanshan')); }
    { S.ye.reg = { beishan: 25, haiwai: -4 }; const h = facTabRep(); ok(YE_REGS.every(r => h.includes(`<b>${FAR.NAME[r]}</b>`)) && /信得過・25，下一級 50/.test(h) && /壞名聲・-4/.test(h), '勢力面板沒有外區名聲'); S.ye.reg.beishan = 9; const n0 = S.log.length; yeRepAdd('beishan', 200); ok(yeRep('beishan') === 100, '名聲沒封頂'); yeRepAdd('beishan', -999); ok(yeRep('beishan') === -20, '名聲沒封底'); }

    // ---- 四、對頭與兩邊都熟 ----
    for (const f in YE_RIVAL) ok(Object.values(FQ_T).filter(T => T.f === f).every(T => T.foe && Object.keys(T.foe).length), `${f} 有差事不得罪人`);
    window.YE_BOTH = 1; S.ye.both = {}; for (const f of ALL) setRep(f, 0); const came = [];
    const map = { star_hs: 'guandao', warlord_qiongqi: 'zhenxi', wanshen_huangu: 'zhennan', zhuque_hs: 'zhennan', xuanwu_beihai: 'zhenbei', heshou_yinwu: 'kunlun' };
    for (const pr of YE_PAIR) { const k = pr.join('_'); for (const f of ALL) setRep(f, 0); setRep(pr[0], 8); go(map[k], 50, 50); at(10); ok(!yeBothNext(), `${k} 只熟一邊就來`); setRep(pr[1], 8); const said = [];
      for (let n = 0; n < 2; n++) { S.t += 1440; at(10); calm(); const nx = yeBothNext(); if (!nx) { fail.push(`${k} 第 ${n + 1} 個沒來`); break; } const c = findPath && freeNear(P.x, P.y); yeBothTick(); let e = yeMsg(); if (!e) { const L = Object.keys(new Int8Array(0)); for (const [x, y] of [[41, 14], [84, 42], [60, 48], [62, 40], [40, 52], [64, 70], [30, 48], [80, 36], [70, 40]]) { if (passable(x, y) && ZN[K(x, y)] < 0) { P.x = x; P.y = y; yeBothTick(); if ((e = yeMsg())) break; } } }
        ok(e && e.yeF === nx[1], `${k} 沒有人走過來 ${mapId()}`); if (!e) break; for (let i = 0; i < 40 && !e.yeSaid; i++) npcTurn(e); ok(e.yeSaid && HEAD && HEAD.kind === 'obj', `${k} 走到了沒開口`); if (!HEAD) break; said.push(HEAD.text); const r0 = yeLv(nx[1]); HEAD.opts[0].fn(); ok(yeLv(nx[1]) > r0, `${k} 回了話聲望沒動`); came.push(nx[1]); S.ents = S.ents.filter(x => !x.yeMsg); headClose(); ok(!yeBothNext(), `${k} 同一天來兩個`); }
      ok(said.length === 2 && said[0] !== said[1], `${k} 兩邊說的一樣`); S.t += 1440; at(10); ok(!yeBothNext(), `${k} 說過了又來`); }
    out.came = came.length; window.YE_BOTH = 0;

    // ---- 五、據點裡屬於你的東西 ----
    ok(Object.keys(YE_KEEP).length === 18 && ALL.every(f => YE_KEEP[f] && YE_KEEP_V.includes(f)), '不是一家一件');
    for (const f of ALL) { const [m, x, y] = YE_KEEP[f]; go(m); setRep(f, yeTop(f) - 1); festSync(); ok(OB[K(x, y)] !== O.YE_KEEP, `${f} 還沒到頂就擺了`); const cut = fdsCuts()[K(x, y)]; ok(!OB[K(x, y)] && !ROAD[K(x, y)] && !cut, `${f} 位置擋路`); setRep(f, yeTop(f)); festSync(); ok(OB[K(x, y)] === O.YE_KEEP, `${f} 到頂了沒擺 ${OB[K(x, y)]}`); ODEF[O.YE_KEEP].use(x, y); ok(S.log[S.log.length - 1].t.includes(P.name), `${f} 沒寫你的名字`); setRep(f, 0); festSync(); }

    // ---- 六、存讀檔、舊檔、紅線 ----
    { S.ye.reg = { beishan: 12 }; go('zhenbei'); const sv = serialize(); newGame(); ok(!S.ye || !S.ye.reg || !S.ye.reg.beishan, '新局還有舊名聲'); loadState(sv); ok(yeRep('beishan') === 12, '名聲沒存'); delete S.ye; ok(yeRep('beishan') === 0 && yeTier('beishan') === 0, '舊檔不是從 0 開始'); facTabRep(); festSync(); yeRepAdd('beishan', 2); ok(yeRep('beishan') === 2, '舊檔加不了'); }
    { const txt = JSON.stringify(TS.map(T => [T.n, T.say, T.note, T.doneLine, T.ye, T.gen({ f: T.f, d: 1, r: () => 0, pick: a => a[0] })])) + JSON.stringify([YE_HI, YE_BOTH, YE_PERK, YE_KEEP]), m = txt.match(/護送|押送|救出|失蹤|走失|人口|拐|擄|賣身/g); ok(!m, '文字踩紅線 ' + m); }
    } catch (e) { fail.push('中斷：' + e.stack.slice(0, 300)); }
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  await b.close();
  const all = r.fail.concat(errs);
  if (all.length) { console.log('FAIL\n' + all.join('\n')); process.exit(1); }
  console.log('fac2 OK');
})();
