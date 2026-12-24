// V2-9B 外區野外：24 種地點都放得上、位置合法（空地、走得到、不擋路、不壓別的東西、存檔再讀還在）、季節天氣時辰對了才有、過幾天會收；
// 18 件路上的事各走一條選擇（另一條也點得到）；六處主打走完得見聞、歇十二天再來；30 種過路人分六區、照路走、買得到一樣；舊存檔讀得進；文字紅線。
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const url = 'file://' + path.resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && S.ents);
  const fail = [], out = {};
  const run = async (name, f, arg) => { const t0 = Date.now(), r = await p.evaluate(f, arg); out[name] = r.out; if (process.env.T) console.log(name, Date.now() - t0, r.fail.slice(0, 12)); for (const m of r.fail) fail.push(name + '：' + m); };
  // 紅線：三個檔的文字裡不出現這幾個字
  for (const f of ['dyn2.js', 'road_folk2.js', 'art_dyn2.js']) { const s = fs.readFileSync(path.resolve(__dirname, '../js/' + f), 'utf8').match(/走失|走散|失蹤|迷路|救|護送|拐|孩子|小孩/g); if (s) fail.push(f + ' 有紅線字 ' + s); }

  await p.evaluate(() => {
    closePanel(); S.tut = 0; window.CHAT_OFF = 1; SHL_TIME.wxEventAt = () => null;
    window.__y = {
      calm() { if (PANEL) closePanel(); headClose(); S.arrest = null; P.wanted = 0; P.karma = 0; P.hp = maxHp(); P.sat = 60; P.fat = 40; P.thirst = 0; P.cold = 40; P.gold = 500; S.ents = S.ents.filter(e => e.k !== 'mon'); },
      // 到那張圖；季、時、天氣照種類的條件給
      go(m, D) { const s = D && D.ssn ? D.ssn[0] : 1, h = D && D.hrs ? (D.hrs[0] + 1) % 24 : 11, y = SHL_DATA.TIME.SEASON_DAYS;
        SHL_TIME._force({ wx: !D || !D.sky ? 'clear' : ['clear', 'fog', 'rain', 'snow'].find(w => D.sky.test(w)) }); S.t = (y * 8 + s * y + 9) * 1440 + h * 60;
        if (mapId() !== m) gotoMap(m, ...MAPS[m].entry); this.calm(); },
      // 從入口走得到的格子
      reach() { const [x0, y0] = MAPS[CUR_MAP].entry, q = [[x0, y0]], R = new Uint8Array(MW * MH); R[K(x0, y0)] = 1; while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of DIRS) { const a = x + dx, c = y + dy; if (inb(a, c) && !R[K(a, c)] && passable(a, c, { k: 'npc' })) { R[K(a, c)] = 1; q.push([a, c]); } } } return R; },
      // 同一張圖、同一季只整張掃一次；擺上東西以後拿掃過的表扣掉那幾格再走一遍
      B: {}, base(m) { const k = m + SHL_TIME.seasonOf(S.t); return this.B[k] || (this.B[k] = this.reach()); },
      cut(B0, cells) { const [x0, y0] = MAPS[CUR_MAP].entry, q = [K(x0, y0)], R = new Uint8Array(MW * MH); R[q[0]] = 1; while (q.length) { const k = q.pop(); for (const n of [k - 1, k + 1, k - MW, k + MW]) if (B0[n] && !R[n] && !cells.includes(n)) { R[n] = 1; q.push(n); } } return R; },
      sync() { mapTick({}); npcSync(); },
      stand(x, y) { for (let r = 1; r < 5; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (passable(x + i, y + j) && !entAt(x + i, y + j)) { P.x = x + i; P.y = y + j; return; } }
    };
  });

  // 1. 數量與表：六區各四種地點、三件事、五種人、一處主打；三分之一以上看時節；名字八字內
  await run('table', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, R = Object.keys(YB_RN), n = (T, r) => Object.values(T).filter(D => D.r === r).length;
    for (const r of R) { ok(n(YB_KIND, r) === 4, r + ' 地點不是四種'); ok(n(YB_EV, r) === 3, r + ' 事不是三件'); ok(YB_MAIN[r].steps.length === 3, r + ' 主打不是三步'); const ms = Object.keys(YB_REG).filter(m => YB_REG[m] === r); ok(Object.values(YB_FOLK).filter(k => k.m.some(m => ms.includes(m))).length === 5, r + ' 路人不是五種'); }
    const cond = Object.values(YB_KIND).filter(D => D.ssn || D.hrs || D.sky).length; ok(cond >= 8, '看時節的太少 ' + cond);
    for (const D of Object.values(YB_KIND).concat(Object.values(YB_EV), Object.values(YB_MAIN))) { ok([...D.n].length <= 8, '名字太長 ' + D.n);
      for (const o of D.opts || D.steps) { ok(!o.get || o.get.every(([i]) => ITEMS[i]), D.n + ' 給的東西不存在'); ok(!o.give || ITEMS[o.give[0]], D.n + ' 要的東西不存在'); ok(!o.p || o.miss, D.n + ' 沒寫沒成那一句'); ok(D.steps || D.npc === undefined || !o.ic || HB && [...(o.s || '')].length === 2, D.n + ' 圓鈕不是兩個字'); ok([...o.l].length <= 8, '選項太長 ' + o.l); } }
    for (const id in YB_FOLK) ok(ITEMS[YB_FOLK[id].good], id + ' 的貨不存在');
    for (const m in YB_SLOT) ok(YB_SLOT[m].length >= 2 && YB_SLOT[m].length <= 4, m + ' 空位數不對');
    return { out: { cond }, fail };
  });

  // 2. 每張圖：每一種擺在每個放得下的空位：原本是空地、不是路、離出口門口遠、擺了以後其他地方照樣走得到、旁邊站得到人；收掉以後原樣
  await run('place', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, done = {}; let put = 0;
    for (const m in YB_SLOT) {
      for (const k of ybKinds(m).concat(ybKinds(m, 1))) { const D = YB_KIND[k];
        __y.go(m, D); [P.x, P.y] = MAPS[m].entry; S.yb = undefined; __y.sync(); const base = __y.base(m), ob0 = Array.from(OB).join();
        for (let i = 0; i < YB_SLOT[m].length; i++) { const [x, y, tag] = YB_SLOT[m][i]; if (D.tag && D.tag !== tag) continue;
          ok(!inTown(x, y) && GR[K(x, y)] !== G.FIELD && BIN[K(x, y)] < 0, `${m} ${x},${y} 在鎮裡或田裡`);
          for (const e of MAPS[m].exits || []) ok(mdist({ x: exitIn(e)[0], y: exitIn(e)[1] }, { x, y }) > 3, `${m} ${x},${y} 太靠近出口`);
          ok(ybFree(m, k, day()).includes(i), `${m} 第 ${i} 個空位放不下 ${k}`);
          const cells = D.o.flatMap(ybWideCells).map(([dx, dy]) => K(x + dx, y + dy)); ok(cells.every(c => !OB[c] && !ROAD[c] && !NODE_AT[c]), `${m} ${k} 壓到東西或路`);
          const s = ybPut(k, m, i); ybFolk(); npcSync(); put++; done[k] = 1;
          ok(cells.every(c => OB[c]), `${m} ${k} 沒擺上`); const R = __y.cut(base, cells); let cut = 0; for (let c = 0; c < R.length; c++) if (base[c] && !R[c] && !cells.includes(c)) cut++; ok(!cut, `${m} ${k} 擋住了 ${cut} 格`);
          ok(DIRS.some(([dx, dy]) => cells.some(c => R[c + dx + dy * MW])), `${m} ${k} 走不到`);
          if (D.npc) { const e = S.ents.find(e => e.id === 'yb' + s.id); ok(e && passable(e.x, e.y, { k: 'npc' }), `${m} ${k} 沒有人`); }
          S.yb.s = []; dySyncNow(); ybFolk(); npcSync(); ok(!S.ents.some(e => e.yb), `${m} ${k} 收了人還在`); }
        ok(Array.from(OB).join() === ob0, `${m} ${k} 收掉以後地圖不一樣`); }
    }
    ok(Object.keys(done).length === 24, '只放過 ' + Object.keys(done).length + ' 種');
    return { out: { put }, fail };
  });

  // 3. 自己會出來、會收：跑四季，24 種都出過；季節、時辰、天氣不對的不會有；同一張圖不超過上限；同一天重擲一樣
  await run('spawn', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, seen = {}, evs = {}, Y = SHL_DATA.TIME.SEASON_DAYS; window.DYN2_TEST = 1; S.yb = undefined; let max = 0, gone = 0, sum = 0, cnt = 0;
    for (const m in YB_SLOT) { __y.go(m); for (let d = 0; d < Y * 4; d++) for (const [h, w] of [[11, ['clear', 'rain', 'fog', 'snow'][d % 4]], [22, d % 3 ? 'clear' : 'fog']]) {
      if (w === 'snow' && SHL_TIME.seasonOf(d * 1440) !== 3 && YB_REG[m] !== 'kun') SHL_TIME._force({ wx: 'clear' }); else SHL_TIME._force({ wx: w });
      S.t = (Y * 8 + d) * 1440 + h * 60; P.x = MAPS[m].entry[0]; P.y = MAPS[m].entry[1]; YB_AT = ''; const n0 = ybS().s.length; ybTick(); const L = S.yb.s.filter(s => s.m === m); gone += Math.max(0, n0 - S.yb.s.length);
      for (const s of L) { const D = YB_KIND[s.k]; seen[s.k] = (seen[s.k] || 0) + 1; if (D.now) ok(ybOk(D, S.t), `${s.k} 時候不對還在 ${h} 點`); else ok(s.until >= day() || mdist(ybSlot(s), P) <= 8, s.k + ' 過期沒收'); if (D.ssn && s.d === day()) ok(ybOk({ ssn: D.ssn }, S.t), s.k + ' 季節不對'); }
      max = Math.max(max, L.length); sum += L.length; cnt++; ok(new Set(L.map(s => s.i)).size === L.length, m + ' 兩個地點疊在一起'); if (S.yb.ev) evs[S.yb.ev.k] = 1; } }
    ok(Object.keys(seen).length === 24, '沒出過：' + Object.keys(YB_KIND).filter(k => !seen[k])); ok(Object.keys(evs).length >= 15, '路上的事只出過 ' + Object.keys(evs)); ok(max <= 4, '一張圖太多 ' + max); ok(gone > 50, '不會收 ' + gone);
    __y.go('hanyuan'); S.yb = undefined; YB_AT = ''; ybTick(); const a = JSON.stringify(S.yb.s.map(s => [s.k, s.i, s.until])); S.yb = undefined; YB_AT = ''; ybTick(); ok(a === JSON.stringify(S.yb.s.map(s => [s.k, s.i, s.until])), '重擲不一樣');
    window.DYN2_TEST = 0; S.yb = undefined; return { out: { max, avg: +(sum / cnt).toFixed(2), gone, ev: Object.keys(evs).length }, fail };
  });

  // 4. 每種地點的每個選項：東西給夠、一定成，做得完；做過就灰掉；人在頭上有按鈕
  await run('site', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; window.STIR_ROLL = 0; let n = 0;
    for (const k in YB_KIND) { const D = YB_KIND[k], m = D.m ? D.m[0] : D.tag === 'b' ? 'heishui' : Object.keys(YB_REG).find(m => YB_REG[m] === D.r); __y.go(m, D); S.yb = undefined;
      const i = YB_SLOT[m].findIndex(s => !D.tag || s[2] === D.tag), s = ybPut(k, m, i), [x, y] = YB_SLOT[m][i]; P.x = x; P.y = y + 2; __y.sync(); ybSee(); ok(s.known === 2 && S.yb.seen[k], k + ' 走近沒記下來');
      const c = +Object.keys(YB_OBJS).find(c => YB_OBJS[c] === s); ok(objHint(c) && !objHint(c).off, k + ' 沒有說明');
      for (let j = 0; j < D.opts.length; j++) { const o = D.opts[j]; __y.calm(); if (o.give) addItem(o.give[0], o.give[1]); const g0 = P.gold, inv = o.get ? countItem(o.get[0][0]) : 0; S.yb.s.includes(s) || S.yb.s.push(s); __y.sync();
        interactObj(c % MW, (c / MW) | 0); if (!HEAD) { fail.push(k + ' 撞了沒有選單'); break; } const b = HEAD.opts[j]; ok(!b.dis, `${k} 選不了 ${b.label}`); if (b.dis) continue; const t0 = S.t; b.fn(); n++;
        ok(s.u[j] === 1, `${k} ${o.l} 沒做`); if (o.gold) ok(P.gold <= g0 - o.gold + 5, `${k} ${o.l} 沒付錢`); if (o.get) ok(countItem(o.get[0][0]) >= inv + (o.give && o.give[0] === o.get[0][0] ? 0 : 1), `${k} ${o.l} 沒拿到`); if (o.mins) ok(S.t - t0 >= o.mins, `${k} ${o.l} 沒過時間`);
        if ((o.max || 1) === 1 && S.yb.s.includes(s)) { __y.calm(); if (o.give) addItem(o.give[0], o.give[1]); __y.sync(); interactObj(c % MW, (c / MW) | 0); ok(HEAD && HEAD.opts[j].dis, `${k} ${o.l} 可以重複做`); } }
      const e = S.ents.find(e => e.id === 'yb' + s.id); if (D.npc && e) { __y.calm(); UI.interact(e); ok(HEAD && HEAD.e === e && HEAD.rows()[0].length === D.opts.length + 1, k + ' 人頭上的按鈕不對'); headClose(); } else ok(!D.npc, k + ' 人不見了'); }
    ok(n === 48, '選項只做了 ' + n); window.STIR_ROLL = undefined; return { out: { n }, fail };
  });

  // 5. 路上的事：18 件各擺得出來、不擋路、不壓路；兩條都走得完；做完「！」沒了，傍晚收掉
  await run('event', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; let n = 0;
    for (const k in YB_EV) { const D = YB_EV[k], m = Object.keys(YB_REG).find(m => YB_REG[m] === D.r);
      for (let j = 0; j < D.opts.length; j++) { const o = D.opts[j]; __y.go(m, D); S.yb = undefined; S.t += j * 1440; YB_AT = m; window.STIR_ROLL = 0; __y.sync();
        const R0 = __y.base(m), ev = ybEvPut(k); if (!ev) { fail.push(k + ' 找不到路邊的位置'); break; } const cs = ybWideCells([0, 0, D.o[0]]).map(([i]) => K(ev.x + i, ev.y)); ok(cs.every(c => !OB[c] && !ROAD[c]), k + ' 壓到路或東西'); __y.sync();
        const R1 = __y.cut(R0, cs); ok(R0.every((v, c) => !v || R1[c] || cs.includes(c)), k + ' 擋住了路'); __y.stand(ev.x, ev.y); ybSee(); ok(ev.known, k + ' 走近沒報');
        const e = S.ents.find(e => e.yb); ok(!!D.npc === !!e && (!e || ybBang(e)), k + ' 人或驚嘆號不對'); __y.calm(); window.STIR_ROLL = o.p ? 0 : undefined; if (o.give) addItem(o.give[0], o.give[1]); const g0 = P.gold, inv = o.get ? countItem(o.get[0][0]) : 0;
        if (e) { UI.interact(e); const b = HEAD.rows()[0][j]; ok(!b.dis, `${k} 選不了 ${b.label} ${b.extra}`); HEAD.on['yb' + j].call(HEAD); } else { interactObj(ev.x, ev.y); ok(!HEAD.opts[j].dis, k + ' 選不了'); HEAD.opts[j].fn(); }
        n++; ok(ev.done, `${k} ${o.l} 沒了結`); if (o.get) ok(countItem(o.get[0][0]) > inv - (o.give && o.give[0] === o.get[0][0] ? 1 : 0), `${k} ${o.l} 沒拿到`); if (o.goldget) ok(P.gold >= g0 + o.goldget, `${k} ${o.l} 沒拿到錢`); ok(!e || !ybBang(e), k + ' 做完還有驚嘆號');
        S.t = Math.floor(S.t / 1440) * 1440 + 19 * 60; P.x = MAPS[m].entry[0]; P.y = MAPS[m].entry[1]; if (mdist(ev, P) > 9) { __y.sync(); ok(!S.yb.ev && !OB[cs[0]] && !S.ents.some(e => e.yb), k + ' 傍晚沒收'); } } }
    // 沒成的那一次：不了結，可以再試
    __y.go('danhu', YB_EV.sled); S.yb = undefined; YB_AT = 'danhu'; const ev = ybEvPut('sled'); __y.sync(); __y.stand(ev.x, ev.y); window.STIR_ROLL = 1; const e = S.ents.find(e => e.yb); if (e && ev) { UI.interact(e); HEAD.on.yb0.call(HEAD); ok(!ev.done && !ybOpt(YB_EV.sled.opts[0], 0, ev.u, e).dis, '沒成就不能再試'); }
    window.STIR_ROLL = undefined; return { out: { n }, fail };
  });

  // 6. 主打：三步走完、時候不到做不了、得見聞與特產、只給一次頭一回的、歇十二天再來
  await run('main', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; window.STIR_ROLL = 0;
    for (const r in YB_MAIN) { const M = YB_MAIN[r]; __y.go(M.m); S.yb = undefined; __y.sync(); const [x, y] = M.at, c = K(x - 1, y); ok(OB[c] === O[M.o] && !ROAD[c], r + ' 沒擺上'); ok([0, 1, 2].some(i => __y.base(M.m)[K(x - 1 + i, y + 1)]), r + ' 走不到');
      P.x = x; P.y = y + 1; ybSee(); ok(S.yb.mn[r] && S.yb.mn[r].known, r + ' 走近沒記'); const cx0 = (S.codex || []).length, f0 = countItem(M.first[0][0]);
      for (let i = 0; i < 3; i++) { const o = M.steps[i], w = o.when && (o.when.any || o.when);
        const at = (h, wx) => { S.t = Math.floor(S.t / 1440) * 1440 + 1440 + h * 60; SHL_TIME._force({ wx }); __y.calm(); if (o.give) while (countItem(o.give[0]) < o.give[1]) addItem(o.give[0], 1); __y.sync(); interactObj(x - 1, y); };
        if (w) { at((w.hrs[1] + 2) % 24, 'overcast'); ok(HEAD.opts[0].dis, `${r} 第 ${i + 1} 步時候不到也能做`); }
        at(w ? (w.hrs[0] + 1) % 24 : 11, 'clear'); ok(HEAD && !HEAD.opts[0].dis, `${r} 第 ${i + 1} 步做不了 ${HEAD && HEAD.opts[0].label}`); HEAD.opts[0].fn(); }
      __y.sync(); ok(S.yb.mn[r].end !== undefined && OVAR[c] === 1, r + ' 走完沒亮'); ok(S.codex.length === cx0 + 1 && S.codex.includes(M.lore[0]), r + ' 沒得見聞'); ok(countItem(M.first[0][0]) > f0, r + ' 沒得東西');
      S.t += 2 * 1440; __y.sync(); headClose(); interactObj(x - 1, y); ok(!HEAD && OVAR[c] !== 1, r + ' 沒有歇'); S.t += 12 * 1440; __y.calm(); interactObj(x - 1, y); ok(HEAD && S.yb.mn[r].n === 0, r + ' 歇完沒有再來'); headClose(); }
    window.STIR_ROLL = undefined; return { out: {}, fail };
  });

  // 7. 過路的人：每張圖生得出自己那區的五種、帶族的有族、會沿路走；買一樣扣錢給貨、只賣一次；聽得到還沒去過的地點
  await run('folk', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; window.RF_TEST = 1; const got = {}, races = {};
    for (const m in YB_REG) { __y.go(m); __y.stand(YB_SLOT[m][0][0], YB_SLOT[m][0][1] + 1); if (rfMap().ends.length < 2) continue; let e = null;
      for (const id in YB_FOLK) { if (!YB_FOLK[id].m.includes(m)) continue; ok(rfKindsHere(9).includes(id), m + ' 少了 ' + id); S.ents = S.ents.filter(e => !e.rf); RF_DONE.clear(); S.t += 10 - S.t % 10; e = rfSpawn(S.t, { o: 0, d: 1, kind: id }); if (!e) { fail.push(m + ' 生不出 ' + id); continue; } got[id] = 1; if (YB_FOLK[id].race) { races[YB_FOLK[id].race] = 1; ok(DEF[id].race === YB_FOLK[id].race, id + ' 沒有族'); }
        const D = rfField(rfMap().ends[1].x, rfMap().ends[1].y), d0 = D[K(e.x, e.y)]; for (let i = 0; i < 12; i++) { S.t += 2; rfTurn(e); } ok(D[K(e.x, e.y)] < d0, `${m} ${id} 不走`); }
      if (e) { __y.calm(); const g = P.gold, k = YB_FOLK[e.def], n = countItem(k.good); UI.interact(e); const b = HEAD.rows().flat().find(b => b.act === 'yb_buy'); ok(b && !b.dis, m + ' 沒得買'); WK_ON.yb_buy.call(HEAD, e); ok(countItem(k.good) === n + 1 && P.gold < g, m + ' 買了沒拿到'); ok(WK_TALK.flatMap(f => f(e) || []).find(b => b.act === 'yb_buy').dis, '可以一直買'); headClose();
        S.yb = undefined; const s = ybPut(ybKinds(m)[0] || ybKinds(m, 1)[0], m, YB_SLOT[m].length - 1); e.rf.i = 1; const t = rfNews(e); ok(s.known === 1 && t.includes(YB_KIND[s.k].n), m + ' 沒提起地點'); S.yb = undefined; } }
    ok(Object.keys(got).length === 30, '只走過 ' + Object.keys(got).length); ok(Object.keys(races).length >= 6, '族太少'); S.ents = S.ents.filter(e => !e.rf); window.RF_TEST = 0; return { out: { races: Object.keys(races) }, fail };
  });

  // 8. 存檔：人不進存檔、地點與進度留著；沒有 S.yb 的舊存檔讀得進；地圖記號、風物頁、說明頁畫得出來
  await run('save', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; __y.go('hanyuan'); S.yb = undefined; const s = ybPut('rack', 'hanyuan', 1); ybEvPut('deer'); ybMainSt('bei').n = 2; __y.sync(); ok(S.ents.filter(e => e.yb).length === 2, '人沒出來');
    const j = serialize(), o = JSON.parse(j); ok(!/"yb":1/.test(JSON.stringify(o.S ? o.S.ents : o.ents || [])), '人進了存檔'); ok(/"mn"/.test(j), '進度沒存');
    s.known = 2; S.yb.seen.rack = 1; S.yb.mn.bei.known = 1; drawMini(); ok(bigMapURL().length > 1000, '大地圖畫不出來'); ok(/獵人的肉架/.test(wjPageHTML()) && /十身魚/.test(wjPageHTML()), '風物頁沒有'); ok(helpPages().some(p => p[0] === '風物' && /會變的地點/.test(p[1])), '說明頁沒有');
    delete S.yb; const old = serialize(); ok(!/"yb":/.test(old), '舊存檔不乾淨'); ybTick(); ok(S.yb && S.yb.s.length === 0, '舊存檔讀不進'); gotoMap('wild', GATE_X, TOWN[3] + 1); npcSync(); ok(!S.ents.some(e => e.yb) && !LIGHTS.some(l => l.yb), '回灰窯原還留著'); return { out: { len: j.length }, fail };
  });
  await p.waitForTimeout(300);
  console.log(JSON.stringify(out)); for (const e of [...new Set(errs)]) fail.push(e);
  if (fail.length) { console.log('FAIL\n' + fail.slice(0, 40).join('\n')); process.exitCode = 1; } else console.log('OK'); await b.close();
})();
