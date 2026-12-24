// 第 48 批 8D 鎮東城「東市」、鎮南城「南市」：圍牆封得住、門接得上、攤位的五格空著而且人走得到、攤子擺滿也不擋路、
// 三間新鋪子買得到也賣得掉、掌櫃有床有作息、城裡的判斷（inTown、where、城門）認得新區、舊存檔補人補店而且不會卡在新牆裡
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents, null, { timeout: 60000 });
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    closePanel(); window.CHAT_OFF = 1;
    const at = (h) => { S.t = Math.floor(S.t / 1440) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); P.sat = 100; P.fat = 0; P.hp = maxHp(); };
    const CASE = {
      zhendong: { from: [57, 36], gate: [[85, 35], [85, 36], [85, 37]], out: [90, 36], where: '東市', shops: { xd_shu: ['xd_s_shu', 10, null], xd_zhi: ['xd_s_zhi', 10, null], xd_gan: ['xd_s_gan', 10, 'river_fish'] } },
      zhennan: { from: [56, 45], gate: [[84, 33], [84, 34], [84, 35]], out: [90, 34], where: '南市', shops: { xd_guo: ['xd_s_guo', 10, 'nsb_jiao'], xd_tong: ['xd_s_tong', 14, 'yzu_ore'], xd_xiang: ['xd_s_xiang', 16, 'ginger'] } }
    };
    for (const m in CASE) {
      const C = CASE[m]; at(10); gotoMap(m, C.from[0], C.from[1]); at(10); MAPS[m].build();   // 重蓋一次：攤販（market.js）擺上去的不算，只看地圖本身
      const T = MAPS[m].town, M = T.market, R = M.rect, o = out[m] = { slots: M.slots.length, spots: M.spots.length, night: M.night.length };
      // 量體
      ok(R[2] - R[0] + 1 >= 18 && R[3] - R[1] + 1 >= 14, m + ' 市集不夠大'); ok(M.slots.length >= 12 && M.spots.length >= 10, m + ' 攤位或逛的點不夠');
      for (let lv = 1; lv <= 4; lv++) ok(M.slots.filter(s => s[2] === lv).length === 3, `${m} 第 ${lv} 級不是三個攤`);
      ok(M.night.every(i => M.slots[i]), m + ' 夜攤的號碼不對');
      // 五格：空的、不重疊、看得到地面
      const used = new Set(), five = ([x, y]) => [[x, y], [x + 1, y], [x, y - 1], [x, y + 1], [x + 1, y + 1]];
      for (const s of M.slots) for (const [x, y] of five(s)) { const k = K(x, y); ok(!OB[k] && ZN[k] < 0 && GR[k] !== G.WATER && inR4(R, x, y), `${m} 攤 ${s} 的 ${x},${y} 不是空地`); ok(!used.has(k), `${m} 攤 ${s} 的 ${x},${y} 跟別攤重疊`); used.add(k); }
      // 走得到：從城中心灌水；攤子（台面兩格＋攤主一格）全擺上去再灌一次。門當作開著
      const flood = (block) => { const seen = new Uint8Array(MW * MH), q = [K(...C.from)]; seen[q[0]] = 1; while (q.length) { const k = q.pop(), x = k % MW, y = (k / MW) | 0; for (const [dx, dy] of DIRS) { const X = x + dx, Y = y + dy, j = K(X, Y); if (!inb(X, Y) || seen[j] || block.has(j) || !(passable(X, Y) || OB[j] === O.DOOR)) continue; seen[j] = 1; q.push(j); } } return seen; };
      const F0 = flood(new Set()), blk = new Set(M.slots.flatMap(s => [K(s[0], s[1]), K(s[0] + 1, s[1]), K(s[0], s[1] - 1)])), F1 = flood(blk);
      for (const [x, y] of M.spots) ok(F1[K(x, y)] && !used.has(K(x, y)), `${m} 逛的點 ${x},${y} 走不到或壓在攤位上`);
      for (const s of M.slots) { ok(F0[K(s[0], s[1] - 1)] && F1[K(s[0], s[1] + 1)] && F1[K(s[0] + 1, s[1] + 1)], `${m} 攤 ${s} 走不到`); }
      for (const r1 of XD_MAPS[m].ext) for (let y = r1[1]; y <= r1[3]; y++) for (let x = r1[0]; x <= r1[2]; x++) { const k = K(x, y); if (F0[k] && !blk.has(k)) ok(F1[k], `${m} 攤子擺滿後 ${x},${y} 走不到`); if (!OB[k] && ZN[k] < 0 && GR[k] !== G.WATER) ok(F0[k], `${m} 有走不進去的空地 ${x},${y}`); }
      // 不能只剩一格寬的路：攤子擺滿後隨便哪一格站了人，逛的點都還走得到
      for (const r1 of XD_MAPS[m].ext) for (let y = r1[1]; y <= r1[3] + 2; y++) for (let x = r1[0] - 3; x <= r1[2]; x++) { const k = K(x, y); if (!F1[k] || ZN[k] >= 0) continue; const F2 = flood(new Set(blk).add(k)); for (const q of M.spots) if (K(...q) !== k) ok(F2[K(...q)], `${m} ${x},${y} 站一個人就走不到 ${q}`); }
      // 最擠的時候：逛的點站滿、每攤前也站一個客人，每個攤前另一格、每間鋪子門口還是走得到
      { const F3 = flood(new Set([...blk, ...M.spots.map(q => K(...q)), ...M.slots.map(s => K(s[0], s[1] + 1))])); for (const s of M.slots) ok(F3[K(s[0] + 1, s[1] + 1)], `${m} 站滿後走不到攤 ${s}`);
        for (const id in C.shops) { const b = BLD[BIN[K(...DEF[id].pos)]]; ok(F3[K(b.doors[0][0], b.doors[0][1])], `${m} 站滿後進不了 ${b.n}`); } }
      // 圍牆：把城門堵起來，城裡走不到城外
      const FG = flood(new Set(T.gates.map(([x, y]) => K(x, y)))); ok(F0[K(...C.out)] && !FG[K(...C.out)], m + ' 城牆有破口，或東門出不去');
      for (const g of C.gate) ok(T.gates.some(t => t[0] === g[0] && t[1] === g[1]) && passable(...g), m + ' 城門不對 ' + g);
      // 城裡的判斷
      const [cx, cy] = M.spots[0]; ok(inTown(cx, cy) && T.where(cx, cy) === C.where && regionName(cx, cy).includes(C.where), `${m} 不認得新區 ${regionName(cx, cy)}`); o.region = regionName(cx, cy);
      ok(m === 'zhendong' ? /東市/.test(ZD_BOARD_T[K(61, 34)]) : /南市/.test(SIGNS[K(48, 25)]), m + ' 城裡的路牌沒指到市集');
      // 晚上有燈
      ok(LIGHTS.filter(l => inR4(R, l.x, l.y)).length >= 6, m + ' 市集的燈太少'); ok(LIGHTS.every(l => !inR4(R, l.x, l.y) || OB[K(l.x, l.y)] === l.o), m + ' 有燈沒有燈柱');
      // 鋪子：掌櫃在、有床、買一樣賣一樣
      for (const id in C.shops) {
        const [sh, h, want] = C.shops[id], d = DEF[id], e = S.ents.find(x => x.def === id && !x.dead);
        ok(e && d.lines.length >= 4 && d.lines.length <= 6 && d.lines.concat(d.warm).every(s => s.length <= 30), id + ' 不在或話不對'); if (!e) continue;
        ok(OB[K(...d.bed)] === O.BED && BLD[BIN[K(...d.bed)]].house, id + ' 沒有家裡的床'); ok(BIN[K(...d.pos)] >= 0 && passable(d.pos[0], d.pos[1], e), id + ' 站的地方不對');
        for (const s of d.sched) ok(F0[K(s[1], s[2])] || passable(s[1], s[2], e), `${id} 作息的點走不到 ${s}`);
        ok(SHOPS[sh].stock.length >= 5 && S.shops[sh], sh + ' 沒貨 ' + SHOPS[sh].stock.length);
        at(h); e.x = d.pos[0]; e.y = d.pos[1]; e.st = 'n'; P.gold = 500; const no = canTrade(e); ok(!no, `${id} 開店時間不賣：${no}`);
        const it = S.shops[sh][0].id, n0 = countItem(it), g0 = P.gold; buy(e, 0, 1); ok(countItem(it) === n0 + 1 && P.gold < g0, `${id} 買不到 ${it}`);
        if (want) { addItem(want, 1); const g1 = P.gold, i = P.inv.findIndex(q => q && q.id === want); sell(e, i, 1); ok(P.gold > g1, `${id} 不收 ${want}`); }
        at(XD_HOURS[sh][1] % 24 + 1); ok(/還沒開門/.test(canTrade(e) || ''), id + ' 打烊了還在賣'); at(10);
      }
      // 舊存檔：拿掉新的人、店、記號，玩家與一件東西丟在新牆裡
      const ids = Object.keys(C.shops); S.ents = S.ents.filter(e => !ids.includes(e.def)); for (const id of ids) delete S.shops[C.shops[id][0]]; delete S.xd;
      const wl = [R[2], R[1] + 6]; P.x = wl[0]; P.y = wl[1]; S.gitems.push({ x: wl[0], y: wl[1], id: 'bread', n: 1, z: -1 });
      ok(loadState(JSON.stringify(S)) !== false, m + ' 舊存檔讀不了');
      ok(passable(P.x, P.y) && inTown(P.x, P.y) && !S.gitems.some(g => g.x === wl[0] && g.y === wl[1]), m + ' 舊存檔的人或東西卡在牆裡 ' + [P.x, P.y]);
      ok(ids.every(id => S.ents.filter(e => e.def === id).length === 1 && S.shops[C.shops[id][0]]), m + ' 舊存檔沒補人補店');
      mapTick({}); ok(ids.every(id => S.ents.filter(e => e.def === id).length === 1), m + ' 補了兩次人');
    }
    return { fail, out };
  }).catch(e => ({ fail: ['丟錯 ' + e.message.split('\n').slice(0, 4).join(' | ')], out: {} }));
  console.log(JSON.stringify(r.out)); await b.close();
  const f = r.fail.concat(errs); if (f.length) { console.log('失敗 ' + f.length + '\n' + f.slice(0, 40).join('\n')); process.exit(1); } console.log('OK');
})();
