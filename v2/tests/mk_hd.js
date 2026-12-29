// 第 48 批 8B：灰窯鎮窯市、渡陰關關前市。攤位與站點走得到、不堵路、新區圍得密、門與床走得到、
// 掌櫃的作息與店的開關、買一樣賣一樣、舊存檔補人補貨挪出牆、夜裡進屋睡、地名與巡邏認得、換圖回來還在；最後用鍵盤走進兩個市集。
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const SEED = await require('./hold')(p);   // 定住：鐘停著，下面用 clock.runFor 讓畫面跑，機器忙不忙走的都一樣（SEED=數字 換一局）
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; headClose(); closePanel();
    const at = (h) => { S.t = Math.floor(S.t / 1440) * 1440 + h * 60; };
    const T = { wild: { start: [82, 40], name: '窯市', size: [23, 10], bld: ['hy_xbtao', 'hy_xbcha'], homes: ['hy_xbh1', 'hy_xbh2'], n: '灰窯鎮' }, guandao: { start: [30, 38], name: '關前市', size: [25, 16], bld: ['dy_xbche', 'dy_xbcang'], homes: ['dy_xbh1', 'dy_xbh2', 'dy_xbh3'], n: '渡陰關' } };
    const flood = (s, block) => { const seen = new Set([K(...s)]), q = [s]; while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of DIRS) { const a = x + dx, c = y + dy, k = K(a, c); if (!inb(a, c) || seen.has(k) || (block && block.has(k))) continue; const o = OB[k]; if (o && ODEF[o].b && o !== O.DOOR && o !== O.BED) continue; seen.add(k); q.push([a, c]); } } return seen; };
    for (let round = 0; round < 2; round++) for (const m in T) {   // 第二輪：換圖回來
      const C = T[m]; if (mapId() !== m) gotoMap(m, ...C.start); P.x = C.start[0]; P.y = C.start[1]; at(12); npcSync();
      const M = MAPS[m].town.market, [x0, y0, x1, y1] = M.rect, R = flood(C.start), used = new Set();
      ok(M.slots.length >= 8, m + ' 攤位不到八個'); for (const lv of [1, 2, 3, 4]) ok(M.slots.filter(s => s[2] === lv).length >= 2, `${m} 等級 ${lv} 的攤位不到兩個`);
      const stand = new Set();   // 攤子與攤主佔住的格子
      for (const [x, y, lv, tag] of M.slots) {
        ok(['food', 'goods', 'fresh', 'any'].includes(tag), m + ' 貨類不對 ' + tag);
        for (const [a, c] of [[x, y], [x + 1, y], [x, y - 1], [x, y + 1], [x + 1, y + 1]]) { const k = K(a, c), st = c === y && (xamMine(OB[k]) || OB[k] === O.WIDE);   // 攤子擺出來以後，攤子那兩格是攤子
          ok((st || !OB[k] && R.has(k)) && BIN[k] < 0 && a > x0 && a < x1 && c >= y0 && c < y1, `${m} 攤位 ${x},${y} 的 ${a},${c} 不空或走不到`); ok(!used.has(k), `${m} 攤位的 ${a},${c} 重疊`); used.add(k); }
        for (const [a, c] of [[x, y], [x + 1, y], [x, y - 1]]) stand.add(K(a, c));
      }
      const R2 = flood(C.start, stand), lost = [...R].filter(k => !stand.has(k) && !R2.has(k)); ok(!lost.length, `${m} 攤子擺滿以後走不到 ${lost.map(k => [k % MW, k / MW | 0])}`);
      ok(M.spots.length >= 10 && M.spots.every(([x, y]) => R2.has(K(x, y)) && !OB[K(x, y)] && !used.has(K(x, y))), m + ' 站點不夠或走不到'); ok(M.night.every(i => M.slots[i]), m + ' 夜市索引不對');
      const ext = MAPS[m].town.ext.slice(1); ok(ext.some(e => e[2] - e[0] - 1 >= C.size[0] - 1 && e[3] - e[1] - 1 >= C.size[1] - 2) || m === 'wild', m + ' 不夠大');
      let n = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inTown(x, y) && !isWallObj(OB[K(x, y)])) n++; ok(n >= 14 * 12, m + ' 新區只有 ' + n + ' 格');
      for (const [a0, b0, a1, b1] of ext) for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) for (const [dx, dy] of DIRS) if (inb(x + dx, y + dy) && !inTown(x + dx, y + dy)) ok(!passable(x, y), `${m} 圍牆 ${x},${y} 有洞`);
      ok(regionName(...M.spots[0]) === C.name, m + ' 地名 ' + regionName(...M.spots[0]));
      for (const id of C.bld.concat(C.homes)) { const B = BLD[BIDX[id]], [dx, dy] = B.doors[0]; ok(OB[K(dx, dy)] === O.DOOR && R2.has(K(dx, dy)), id + ' 的門走不到'); }
      ok(C.bld.every(id => miniMarks().some(q => q[3] && q[3].id === id)), m + ' 小地圖沒有新鋪'); ok(LIGHTS.some(l => l.o === O.XBK_LAMP), m + ' 沒有燈');
      ok(TW_PAT[MAPS[m].town.id].some(s => floInRect(M.rect, s[1], s[2])), m + ' 巡邏沒到'); ok(TW_PAT[MAPS[m].town.id].every((s, i, a) => !i || s[0] > a[i - 1][0]), m + ' 巡邏時刻亂了');
      const F = XBK_FOLK.filter(id => DEF[id].map === m); ok(F.length === 3, m + ' 人數 ' + F.length);
      for (const id of F) { const d = DEF[id], e = S.ents.find(x => x.def === id); ok(e, id + ' 不在'); ok(d.lines.length >= 4 && d.lines.length <= 6 && !lnKid(e), id + ' 的話不對'); ok(OB[K(...d.bed)] === O.BED && BLD[BIN[K(...d.bed)]].house, id + ' 沒有床'); for (const s of d.sched) ok(R.has(K(s[1], s[2])) && passable(s[1], s[2], e), `${id} 的 ${s} 走不到`); }
      for (const sh of C.bld) { const h = SHL_DATA.BUILDINGS[sh].hours; at(12); ok(isOpen(sh), sh + ' 中午沒開'); at(2); ok(!isOpen(sh), sh + ' 半夜還開'); ok(SHOPS[sh].stock.every(x => ITEMS[x[0]] && Math.floor(x[2] * .8) >= ITEMS[x[0]].v) && h[0] < h[1], sh + ' 的貨不對'); }
      // 舊存檔：沒有這些人、沒有貨架、人站在新牆上
      at(12); S.ents = S.ents.filter(e => !XBK_FOLK.includes(e.def)); for (const sh of C.bld) { delete S.shops[sh]; delete S.cash[sh]; }
      const wall = m === 'wild' ? [66, 54] : [25, 17]; P.x = wall[0]; P.y = wall[1]; P._path = null; npcSync();
      ok(R.has(K(P.x, P.y)) && passable(P.x, P.y), m + ' 卡在新牆裡'); ok(F.every(id => S.ents.filter(e => e.def === id).length === 1), m + ' 舊存檔沒補人'); ok(C.bld.every(sh => S.shops[sh] && S.cash[sh] === SHOP_CASH[sh]), m + ' 舊存檔沒補貨');
    }
    // 淹水：堤守住了窯市不淹，沒守住才淹
    ok(!floZone('wild', 66, 47, 'rise', { held: 0 }) && !floZone('wild', 66, 47, 'breach', { held: 1 }) && floZone('wild', 66, 47, 'breach', { held: 0 }), '淹水範圍不對'); ok(FLO_AT.dike.every(([x]) => x > 71), '沙包壓到新柵');
    // 夜裡都進屋睡（照遊戲的時間走）
    for (const m in T) { if (mapId() !== m) gotoMap(m, ...T[m].start); P.x = T[m].start[0]; P.y = T[m].start[1]; at(18); passTime(7 * 60, {}); const F = XBK_FOLK.filter(id => DEF[id].map === m); for (const id of F) { const e = S.ents.find(x => x.def === id), d = DEF[id]; ok(e.x === d.bed[0] && e.y === d.bed[1], `${id} 半夜在 ${e.x},${e.y}，不在床上`); } passTime(11 * 60, {}); for (const id of F.filter(i => DEF[i].shop)) { const e = S.ents.find(x => x.def === id), d = DEF[id]; ok(e.x === d.pos[0] && e.y === d.pos[1], `${id} 中午在 ${e.x},${e.y}，沒顧店`); } }
    return fail;
  });
  // 鍵盤：從街上走進市集、進鋪子、撞掌櫃的櫃台、買一樣賣一樣
  const st = () => p.evaluate(() => [P.x, P.y]);
  // 這一段每一步都該走得動。逛街的人（market.js 會一直補）剛好站在路上，撞到會開對話、吃掉一步；
  // 所以每一步等到位置真的變了才按下一步；一秒沒動就把不是鋪子的人請走、關掉對話再按一次
  const go = async (keys) => { for (const [k, n] of keys) for (let i = 0; i < n; i++) {
    for (let t = 0; t < 4; t++) {
      const was = await st(); await p.keyboard.press(k);
      let moved = 0; for (let j = 0; j < 20 && !moved; j++) { await p.clock.runFor(50); moved = (await st()).join() !== was.join(); }
      await p.clock.runFor(120); if (moved) break;
      // 街上的貓狗在 S.pw.list，不在 S.ents：牠擋在一格寬的路上，撞到一直開牠的對話，也要請走；住在市集邊的那幾個（沒開鋪子的）也會剛好走到路上
      await p.evaluate(() => { S.ents = S.ents.filter(e => XBK_FOLK.includes(e.def) && DEF[e.def].shop); if (S.pw) S.pw.list = []; headClose(); closePanel(); });
    }
  } };
  const L = 'ArrowLeft', R = 'ArrowRight', U = 'ArrowUp', D = 'ArrowDown';
  for (const [m, x, y, keys, want, who, sell] of [
    ['wild', 65, 40, [[D, 7], [R, 2], [D, 3], [D, 1], [R, 1]], [68, 51], 'xbk_tao', 'wood'],
    ['guandao', 34, 28, [[U, 20], [U, 2], [L, 1]], [33, 6], 'xbk_che', 'wood']]) {
    await p.evaluate(([m, x, y]) => { if (mapId() !== m) gotoMap(m, x, y); headClose(); closePanel(); P.x = x; P.y = y; P._path = null; S.t = Math.floor(S.t / 1440) * 1440 + 600; npcSync(); S.ents = S.ents.filter(e => XBK_FOLK.includes(e.def)); for (const e of S.ents) { const d = DEF[e.def]; e.x = d.pos[0]; e.y = d.pos[1]; e.st = 'n'; } P.gold = 300; addItem('wood', 3); UI.refresh(); }, [m, x, y]);
    await go(keys); const got = await st(); if (got.join() !== want.join()) r.push(`${m} 鍵盤走到 ${got}，應該是 ${want}`);
    const t = await p.evaluate(([who, sell]) => { const e = S.ents.find(x => x.def === who); interactPanel(e); const o = HEAD && talkOpts(e, 0).find(q => q.act === 'trade'); if (!o || o.dis) return ['不能買賣', o]; tradePanel(e); return [document.body.innerText.includes(SHOPS[DEF[who].shop].n), canTrade(e)]; }, [who, sell]);
    if (!t[0] || t[1]) r.push(`${m} 買賣面板 ${JSON.stringify(t)}`);
    const purse = () => p.evaluate(id => [P.gold, countItem(id)], sell), press = async (k) => { await p.keyboard.press(k); await p.clock.runFor(150); };
    const g0 = await purse(); await press('ArrowRight'); await press('Enter'); const g1 = await purse(); if (!(g1[0] < g0[0])) r.push(`${m} 買不到 ${g0} → ${g1}`);
    await press('Tab'); let g2 = g1; for (let i = 0; i < 12 && g2[1] === g1[1]; i++) { await press('ArrowRight'); await press('Enter'); g2 = await purse(); } if (!(g2[0] > g1[0] && g2[1] === g1[1] - 1)) r.push(`${m} 賣不掉 ${g1} → ${g2}`);
    await p.evaluate(() => closePanel());
  }
  await b.close();
  if (errs.length) r.push('主控台錯誤 ' + errs.join(' | ')); if (r.length) { console.log('SEED=' + SEED + ' FAIL\n' + r.join('\n')); process.exit(1); }
  console.log('mk_hd OK');
})().catch(e => { console.error(e); process.exit(1); });
