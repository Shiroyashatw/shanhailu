// V2-8V：市集第二輪（趕集日、夜市、自己擺攤、出錢修市集、攤前讓路、新市區貓狗、節慶不撞攤、舊存檔）。用法：node v2/tests/market2.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.STIR_OFF = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND/.test(m.text())) errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {}, W0 = SHL_TIME.weatherHere, clear = () => { SHL_TIME.weatherHere = () => 'clear'; }; clear();
    closePanel(); headClose(); window.CHAT_OFF = 1;
    const go = window.GO = (t, d, h, v) => { const m = xamMap(t), M = MAPS[m].town.market; S.t = (d - 1) * 1440 + h * 60; if (mapId() !== m) gotoMap(m, ...M.spots[1]); else [P.x, P.y] = M.spots[1];
      P.hp = maxHp(); P.sat = 100; P.fat = 0; if (XAM_P[t]) xamS().p[t] = { v, d: day() }; else twOf(t).P = v; delete xamS().lv[t]; S.ents = S.ents.filter(e => !e.xam); npcSync(); return M; };
    const V = [0, 30, 50, 63, 75], act = (f) => S.ents.filter(e => e.xam && !e.dead && !e.xam.bye && f.test(e.def)), stands = () => S.ents.filter(e => e.xam && !e.dead && !e.xam.bye && e.xam.i !== undefined), logs = (n = 6) => S.log.slice(-n).map(l => l.t).join('|');

    // 趕集日：一旬一到兩天、六鎮錯開、壞天氣順延最多兩天、多開一級、客商一定來、有限定貨
    newGame(); closePanel();
    for (let d = 1; d <= 30; d++) ok(XAM_TOWNS.filter(t => xvFair(t, d)).length === 1, `第 ${d} 天趕集的鎮不是剛好一個`);
    for (const t of XAM_TOWNS) { const n = [...Array(10)].filter((_, i) => xvFair(t, i + 11)).length; ok(n >= 1 && n <= 2, t + ' 一旬趕集 ' + n + ' 天'); }
    SHL_TIME.weatherHere = (t) => (Math.floor(t / 1440) + 1 === 15 ? 'downpour' : 'clear'); ok(!xvFair('huiyao', 15) && xvFair('huiyao', 16) && !xvFair('huiyao', 17), '大雨沒改到隔天');
    go('huiyao', 15, 9, V[2]); ok(/集改到明天/.test(logs()), '改期沒說一聲 ' + logs()); ok(xvNext('huiyao') === 16 && /明天趕集/.test(festLabel()), '改期後看不到下次哪天');
    SHL_TIME.weatherHere = (t) => (Math.floor(t / 1440) + 1 <= 17 ? 'blizzard' : 'clear'); ok(![15, 16, 17, 18, 19].some(d => xvFair('huiyao', d)), '連三天壞天氣還在辦'); clear();
    for (const t of XAM_TOWNS) {
      const d = 10 + (XV_DAY[t][0] || 10); if (S.xv) S.xv.d = {}; const want = (lv) => MAPS[xamMap(t)].town.market.slots.filter(s => s[2] <= lv).length;
      for (const lv of [1, 2, 3, 4]) {
        go(t, d + 2, 10, V[lv]); const a = act(/_w\d+$/).length; ok(!xvFair(t), t + ' 隔兩天還在趕集'); ok(stands().length === want(lv), `${t} 平日 ${lv} 級攤數 ${stands().length}`);
        go(t, d, 10, V[lv]); const c = act(/_w\d+$/).length, h = act(/_h3$/)[0]; ok(stands().length === want(Math.min(4, lv + 1)), `${t} 趕集 ${lv} 級沒多開一級 ${stands().length}`); ok(c > a, `${t} 趕集 ${lv} 級人沒變多 ${a}→${c}`);
        ok(h && XV_GOODS[t].every(id => S.shops[h.def].some(q => q.id === id) && buyPrice(h, id) > 1), `${t} 趕集 ${lv} 級沒客商或沒限定貨`); ok(S.xam.lv[t] === lv, t + ' 趕集把市況記高了');
      }
      ok(/趕集/.test(festLabel()) && /今天趕集/.test(logs(12)), t + ' 趕集看不到 ' + logs());
      const h = act(/_h3$/)[0]; for (const s in SHOPS) if (s.startsWith('xam_' + t) && s !== h.def) ok(!SHOPS[s].stock.some(q => XV_GOODS[t].includes(q[0])), t + ' 限定貨平常也有 ' + s);
      S.shops[h.def].shift(); S.t += 30; npcSync(); ok(S.shops[h.def].filter(q => XV_GOODS[t].includes(q.id)).length === 1, '賣完的限定貨當天又補了');
      const day0 = d + 5 + (t === 'huiyao' || t === 'zhennan' ? 5 : 0); S.xam.sd = {}; for (let k = day0 + 1; k < day0 + 4; k++) { go(t, k, 10, 75); const q = act(/_h3$/)[0]; if (q && !xvFair(t)) ok(!S.shops[q.def].some(i => XV_GOODS[t].includes(i.id)), t + ' 平日客商也帶限定貨'); }
    }

    // 夜市：熱鬧以上、吃食為主、逛的人換一批；鎮北沒有
    out.night = {};
    for (const t of XAM_TOWNS) for (const lv of [2, 3, 4]) {
      go(t, 12, 20, V[lv]); const n = stands(), w = act(/_w\d+$/), food = n.filter(e => XAM[e.def.replace(/^.*_|\d$/g, '')].tag === 'food').length;
      if (lv === 2 || t === 'zhenbei') { ok(!n.length && !w.length && !xvNightOn(townHere()).length, `${t} ${lv} 級不該有夜市`); continue; }
      (out.night[t] = out.night[t] || []).push([n.length, food, w.length]); ok(n.length >= 3 && food * 2 >= n.length, `${t} 夜市攤 ${n.length}、吃食 ${food}`);
      ok(w.length >= 4 && w.every(e => +e.def.match(/\d+$/)[0] >= XV_W0 && !isKid(e)), t + ' 夜裡逛的人沒換一批'); ok(LIGHTS.filter(l => l.xv).length >= n.length && LIGHTS.filter(l => l.xam).length === n.length, t + ' 夜攤沒亮'); draw(performance.now());
      S.t = 11 * 1440 + 23 * 60; npcSync(); ok(!stands().length && !LIGHTS.some(l => l.xv), t + ' 二十三點沒收');
    }

    // 告示牌、燈柱的位置：空的、不壓攤位與站點、全放滿也走得通
    for (const t of XAM_TOWNS) {
      const M = go(t, 12, 10, V[4]), A = XV_AT[t], blk = new Set(), five = new Set();
      for (const [x, y] of M.slots) { for (const q of [[x, y], [x + 1, y], [x, y - 1], [x, y + 1], [x + 1, y + 1]]) five.add(K(...q)); blk.add(K(x, y)); blk.add(K(x + 1, y)); }
      ok(OB[K(...A.b)] === O.XV_BOARD, t + ' 沒有告示牌'); for (const q of [A.b, ...A.l]) { ok(!five.has(K(...q)) && !M.spots.some(s => s[0] === q[0] && s[1] === q[1]) && inTown(...q), `${t} 牌子或燈柱 ${q} 佔了位子`); blk.add(K(...q)); }
      ok(A.l.every(q => !OB[K(...q)]), t + ' 燈柱的位子不是空的');
      const flood = (ban) => { const seen = new Set([K(...M.spots[0])]), Q = [...seen]; for (let i = 0; i < Q.length; i++) for (const [dx, dy] of DIRS) { const x = Q[i] % MW + dx, y = (Q[i] / MW | 0) + dy, k = K(x, y); if (inb(x, y) && !seen.has(k) && !ban.has(k) && (passable(x, y) || OB[k] === O.DOOR || k === K(...A.b))) { seen.add(k); Q.push(k); } } return seen; };
      const free = new Set(blk); for (const q of [A.b, ...A.l]) free.delete(K(...q)); ok(flood(blk).size === flood(free).size - 4, t + ' 牌子與燈柱擋住了路');
      // 捐修：三項三級、錢、繁榮、看得出來、招呼不一樣
      P.gold = 0; ODEF[O.XV_BOARD].use(); ok(HEAD && HEAD.opts.length === 3 && HEAD.text.includes(xvWhen(t)), t + ' 告示牌選單不對'); headClose(); xvGive(t, 0); ok(!S.xv || !S.xv.fix[t], '沒錢也捐成了');
      const st = stands()[0], g0 = greetLine(st); ok(!XV_HI.includes(g0), '沒捐就謝了');
      for (let j = 0; j < 3; j++) for (let l = 0; l < 3; l++) { P.gold = 1000; S.xam.push = {}; if (XAM_P[t]) S.xam.pu[t] = 0; xvGive(t, j); ok(P.gold === 1000 - XV_FIX[j].c[l] && xvFix(t)[j] === l + 1, `${t} 捐 ${j} 第 ${l + 1} 級不對`); ok(S.xam.push[t].n === XV_PUSH[l] && (!XAM_P[t] || S.xam.pu[t] === XV_PUSH[l]), t + ' 捐了沒推繁榮'); if (!j && !l) ok(XV_HI.includes(greetLine(st)), t + ' 捐了招呼沒變'); }
      P.gold = 1000; xvGive(t, 0); ok(P.gold === 1000, '修滿了還收錢'); ok(A.l.every(q => OB[K(...q)] === O.XV_LAMP) && LIGHTS.filter(l => l.xv && l.o === O.XV_LAMP).length === 3, t + ' 三根燈柱沒立');
      const area = [1, 2, 3].map(l => { S.xv.fix[t] = [l, l, l]; return xvPaveOf(townHere()).on.size; }); ok(area[0] < area[1] && area[1] < area[2], t + ' 鋪路三級沒越鋪越大 ' + area); draw(performance.now());
    }
    const px = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; };
    for (let t = 0; t < 6; t++) { const n = [1, 2, 3].map(l => px(xvTrim(t, l))); ok(n[0] > 50 && n[0] < n[1] && n[1] < n[2], '棚飾三級看不出差別 ' + n); }
    P.gold = 1000; S.xv.fix.huiyao = [0, 0, 0]; S.xam.push = {}; for (let j = 0; j < 3; j++) for (let l = 0; l < 3; l++) xvGive('huiyao', j); ok(S.xam.push.huiyao.n <= XAM_CAP, '一天推過頭');

    // 攤前兩格：每鎮鼎盛時走 200 步，逛街的不會停在那裡超過一下；玩家走過去會讓
    out.stuck = {};
    for (const t of XAM_TOWNS) {
      const M = go(t, 12, 9, V[4]), F = xvFronts(M), last = new Map(); let worst = 0; P.x = MAPS[mapId()].town.gates[0][0]; P.y = MAPS[mapId()].town.gates[0][1];
      for (let i = 0; i < 200; i++) { S.t += 2; for (const e of S.ents.slice()) if (!e.dead) npcTurn(e); npcSync(); mapTick({}); for (const e of S.ents) { if (!e.xam || !xvStroll(e)) continue; const k = K(e.x, e.y), q = last.get(e); last.set(e, F.has(k) && q && q[0] === k ? [k, q[1] + 1] : [k, 0]); worst = Math.max(worst, last.get(e)[1]); } }
      out.stuck[t] = worst; ok(worst <= 1, `${t} 有人在攤前停了 ${worst} 下`);
      // 鋪子門口：逛街的人站在門前那一格，玩家從門裡走出來他會讓（不是開對話把人堵在屋裡）
      { const R = M.rect; let d = null; for (let y = R[1]; y <= R[3] && !d; y++) for (let x = R[0]; x <= R[2] && !d; x++) if (OB[K(x, y)] === O.DOOR) for (const [dx, dy] of DIRS) if (!d && passable(x + dx, y + dy) && passable(x - dx, y - dy) && !entAt(x + dx, y + dy)) d = [x, y, dx, dy];
        const w = S.ents.find(e => e.xam && e.xam.i === undefined && !e.xvB);
        if (d && w) { ok(F.has(K(d[0] + d[2], d[1] + d[3])), `${t} 門口那一格沒算進去`); moveEnt(w, d[0] + d[2], d[1] + d[3]); P.x = d[0]; P.y = d[1]; headClose(); tryMove(d[2], d[3]); ok(P.x === d[0] + d[2] && P.y === d[1] + d[3] && !HEAD, `${t} 逛街的人堵在門口不讓（${[P.x, P.y]}）`); headClose(); }
        else if (t === 'zhenxi') ok(0, 'zhenxi 找不到門或逛街的人來測門口'); }
      const s = M.slots.find(([x, y]) => passable(x, y + 2) && !entAt(x, y + 2) && !F.has(K(x, y + 2))), e = act(/_w\d+$/).find(q => xvStroll(q)); const o = entAt(s[0], s[1] + 1); if (o && o !== e) placeNear(o, ...M.spots[3]); e.x = s[0]; e.y = s[1] + 1; P.x = s[0]; P.y = s[1] + 2; S.ents.filter(q => q.x === P.x && q.y === P.y).forEach(q => placeNear(q, ...M.spots[4])); headClose();
      // 流浪貓狗在 S.pw.list、不在 S.ents：剛好站在這一格會開頭上對話而不是換位（market_xb 查到的同一件事），先請走
      if (S.pw) S.pw.list = S.pw.list.filter(q => !(q.m === mapId() && q.ps === 'stray'));
      headClose(); tryMove(0, -1); ok(P.x === s[0] && P.y === s[1] + 1, t + ' 玩家走過去他沒讓');
    }

    // 新市區有流浪貓狗；舊存檔（只放過舊城區）補一隻，不會越補越多
    for (const t of XAM_TOWNS) { const m = xamMap(t), R = MAPS[m].town.market.rect, inM = () => pwS().list.filter(e => e.ps === 'stray' && e.m === m && inR4(R, e.x, e.y)).length; go(t, 12, 10, V[3]); pwS().list = pwS().list.filter(e => e.m !== m); pwS().sg[m] = 1; pwSpawnMap(); ok(inM() === 1, t + ' 新市區沒有流浪貓狗'); pwSpawnMap(); ok(inM() === 1, t + ' 越補越多'); }
    // 節慶、當地的事：一整年掃過去，擺設不佔攤位的五格，也不把攤子擠掉
    for (const t of XAM_TOWNS) {
      const M = go(t, 2, 11, V[4]), five = M.slots.flatMap(([x, y]) => [[x, y - 1], [x, y + 1], [x + 1, y + 1]]), Y = SHL_DATA.TIME.SEASON_DAYS * 4, bad = new Set();
      for (let d = 1; d <= Y; d++) for (const h of [8, 20]) { S.t = (d - 1) * 1440 + h * 60; if (XAM_P[t]) xamS().p[t] = { v: 75, d }; S.ents = S.ents.filter(e => !e.xam); festSync(); stirSync(); npcSync(); for (const [x, y] of five) { const o = OB[K(x, y)]; if (o && ODEF[o].b) bad.add(`${x},${y} ${ODEF[o].n}`); } M.slots.forEach(([x, y], i) => { if (!xamMine(OB[K(x, y)])) bad.add(`${i} ${(ODEF[OB[K(x, y)]] || {}).n}`); }); }
      ok(!bad.size, t + ' 有東西跟攤位同格 ' + [...bad]);
    }

    // 自己擺攤
    newGame(); closePanel(); clear(); const M = go('huiyao', 13, 9, V[3]), i = M.slots.findIndex(s => OB[K(s[0], s[1])] === O.XAM_RACK), [x, y] = M.slots[i], k = K(x, y), T = townHere(); ok(i >= 0, '熱鬧時沒有空攤位');
    out.rent = V.slice(1).map((v) => { go('huiyao', 13, 9, v); return xvRent(T); }); ok(out.rent.every((q, j) => !j || q > out.rent[j - 1]), '攤租沒跟著繁榮 ' + out.rent); go('huiyao', 13, 9, V[3]);
    P.inv = []; addItem('ration', 30); P.gold = 0; ODEF[O.XAM_RACK].use(x, y, k); HEAD.opts[0].fn(); ok(OB[k] === O.XAM_RACK && !(S.xv && S.xv.st), '沒錢也租到了');
    P.gold = 100; ODEF[O.XAM_RACK].use(x, y, k); HEAD.opts[0].fn(); ok(S.xv.st && P.gold === 100 - out.rent[2] && OB[k] === O.XV_MY && P.x === x && P.y === y - 1, '租不到攤位 ' + JSON.stringify([S.xv, P.gold, P.x, P.y]));
    ODEF[O.XV_MY].use(x, y, k); ok(HEAD.opts.length === 3, '沒貨時的選單不對'); HEAD.opts[0].fn(); ok(PANEL, '擺貨沒開面板'); closePanel(); putInto(k, 0); for (let n = 0; n < 29; n++) putInto(k, 0); const inv0 = S.cont[k].items.reduce((a, q) => a + q.n, 0); ok(inv0 === 30, '貨沒擺上去 ' + inv0);
    draw(performance.now());
    // 人不在：一整個早上賣不掉；回來就賣得掉
    [P.x, P.y] = [80, 24]; const g1 = P.gold; for (let n = 0; n < 60; n++) { S.t += 2; mapTick({}); for (const e of S.ents.slice()) if (!e.dead) npcTurn(e); npcSync(); } ok(S.xv.st.sold === 0 && P.gold === g1, '人不在也賣掉了');
    const back = entAt(x, y - 1); if (back) placeNear(back, x, y + 2); P.x = x; P.y = y - 1; const seen = new Set(); xvWatch(S.xv.st.end - S.t); const lg = S.log.slice(-60).map(l => l.t); out.sale = lg.filter(l => /買走|收攤了/.test(l)); const sum = lg.find(l => /收攤了/.test(l));
    ok(!S.xv.st && sum && /賣出 \d+ 件，進帳 \d+ 兩/.test(sum), '收攤沒總結或沒賣出 ' + lg.slice(-5)); const sold = +(sum || '').replace(/^.*賣出 (\d+).*$/, '$1'); ok(sold >= 3 && sold < 30 && countItem('ration') === 30 - sold && P.gold > g1, `賣出 ${sold}、剩 ${countItem('ration')}`); ok(!S.cont[k] && xamMine(OB[k]), '收攤後攤位沒還');
    // 算式：便宜好賣、貴難賣、當地行情高的好賣；街上有賣的不能轉手賺；贓物不賣
    const it = { id: 'ration', n: 1 }; ok(xvChance('huiyao', it, 0) > xvChance('huiyao', it, 1) && xvChance('huiyao', it, 1) > xvChance('huiyao', it, 2) && xvPrice('huiyao', it, 2) >= xvPrice('huiyao', it, 0), '開價不影響');
    for (const e of S.ents) { const sh = shopOf(e); if (!sh || !SHOPS[sh].stock) continue; for (const [id] of SHOPS[sh].stock) if (listPrice(sh, id) > 1) ok(xvPrice('huiyao', { id, n: 1 }, 2) <= buyPrice(e, id), '同一條街買了轉手會賺 ' + id); }
    ok(!xvOk({ id: 'ration', st: 1 }) && !xvOk({ id: CONTRA[0] }), '贓物違禁也賣'); const kou = xvChance('huiyao', it, 1), pb = priceBonus(); P.attr && (P.attr.kou = (P.attr.kou || 10) + 10); if (priceBonus() > pb) ok(xvChance('huiyao', it, 1) > kou, '口才沒用');
    // 離開鎮、存讀檔、過了時辰才回來：貨退回來
    P.gold = 100; go('huiyao', 14, 9, V[3]); const j = M.slots.findIndex(s => OB[K(s[0], s[1])] === O.XAM_RACK); xvRentGo(T, j); P.inv = []; addItem('ration', 5); for (let n = 0; n < 5; n++) putInto(K(M.slots[j][0], M.slots[j][1]), 0);
    ok(loadState(serialize()), '擺攤時存不了檔'); npcSync(); ok(OB[K(M.slots[j][0], M.slots[j][1])] === O.XV_MY && S.xv.st, '讀檔後攤子不見了');
    gotoMap('guandao', 60, 40); npcSync(); ok(S.xv.st, '換圖就把攤收了'); S.t += 1440; gotoMap('wild', 84, 40); npcSync(); ok(!S.xv.st && countItem('ration') === 5, '隔天回來貨沒退 ' + countItem('ration')); npcSync(); ok(OB[K(M.slots[j][0], M.slots[j][1])] !== O.XV_MY, '隔天攤子還在');
    // 舊存檔：沒有 S.xv；沒用到就不建
    const o = JSON.parse(serialize()); delete o.xv; ok(loadState(JSON.stringify(o)), '舊存檔讀不進來'); npcSync(); draw(performance.now()); ok(!S.xv || !Object.keys(S.xv.fix).length, '舊存檔多了捐修');
    SHL_TIME.weatherHere = W0; return { out, fail };
  });
  // 真鍵盤：走到空攤架前撞上去租、擺貨、顧攤、收攤；撞告示牌捐修
  const F = r.fail, ck = (c, m) => { if (!c) F.push(m); }, st = () => p.evaluate(() => ({ x: P.x, y: P.y, gold: P.gold, head: HEAD ? HEAD.title : '', panel: !!PANEL, st: S.xv && S.xv.st ? [S.xv.st.sold, S.t] : 0, fix: S.xv ? xvFix('huiyao').join() : '' }));
  const until = async (k, f) => { for (let i = 0; i < 12; i++) { await p.keyboard.press(k); for (let j = 0; j < 6; j++) { await p.waitForTimeout(100); const s = await st(); if (f(s)) return s; } } return st(); };
  await p.evaluate(() => { newGame(); closePanel(); headClose(); S.tut = null; SHL_TIME.weatherHere = () => 'clear'; const M = GO('huiyao', 13, 9, 63), s = M.slots.find(s => OB[K(s[0], s[1])] === O.XAM_RACK); S.ents = S.ents.filter(e => e.xam && e.xam.i !== undefined); window.XVSL = s; P.x = s[0] - 1; P.y = s[1] + 1; if (!passable(P.x, P.y)) P.x = s[0]; P.gold = 100; P.inv = []; addItem('ration', 3); UI.refresh(); });
  const go1 = await p.evaluate(() => P.x === XVSL[0]); if (!go1) await until('ArrowRight', s => s.x !== undefined && s.x > 0); await p.evaluate(() => { P.x = XVSL[0]; P.y = XVSL[1] + 1; });
  let s = await until('ArrowUp', s => s.head === '空攤位'); ck(s.head === '空攤位', '鍵盤撞空攤架沒選單 ' + JSON.stringify(s)); s = await until('1', s => s.st); ck(s.st && s.gold < 100, '鍵盤沒租到 ' + JSON.stringify(s));
  s = await until('ArrowDown', s => s.head === '你的攤子'); ck(s.head === '你的攤子', '站在攤後撞不到自己的攤子 ' + JSON.stringify(s)); s = await until('1', s => s.panel); ck(s.panel, '鍵盤開不了擺貨'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  s = await until('ArrowDown', s => s.head === '你的攤子'); s = await until('3', s => !s.st); ck(!s.st, '鍵盤收不了攤 ' + JSON.stringify(s));
  await p.evaluate(() => { headClose(); closePanel(); const [x, y] = XV_AT.huiyao.b, d = DIRS.find(([a, c]) => passable(x + a, y + c) && !entAt(x + a, y + c)); P.x = x + d[0]; P.y = y + d[1]; window.KEY = d[0] === 1 ? 'ArrowLeft' : d[0] === -1 ? 'ArrowRight' : d[1] === 1 ? 'ArrowUp' : 'ArrowDown'; P.gold = 100; });
  s = await until(await p.evaluate(() => KEY), s => s.head === '市集告示牌'); ck(s.head === '市集告示牌', '鍵盤撞告示牌沒選單 ' + JSON.stringify(s)); s = await until('1', s => s.fix === '1,0,0'); ck(s.fix === '1,0,0' && s.gold === 60, '鍵盤沒捐成 ' + JSON.stringify(s));
  console.log(JSON.stringify(r, null, 1)); console.log('ERRS', JSON.stringify(errs));
  if (r.fail.length || errs.length) process.exit(1);
  console.log('market2 ok'); await b.close();
})();
