// V2-8C 西市（鎮西城）與暖市（鎮北城）：推出去的那塊算城裡、封得住、從舊街走得進去；攤位五格空著、走得到、擋住也不斷路；
// 新鋪三間有掌櫃買得到東西、收得到貨、不能轉手賺差價；市集人家有床、有作息；舊存檔補人、把卡在新牆裡的人與東西挪開；真鍵盤走一遍
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const fail = await p.evaluate(() => {
    closePanel(); headClose(); window.CHAT_OFF = 1; const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    const at = (h) => { S.t = Math.floor(S.t / 1440) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); };
    const flood = (sx, sy, ban) => { const seen = new Set([K(sx, sy)]), q = [[sx, sy]]; while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of DIRS) { const a = x + dx, c = y + dy, k = K(a, c); if (!inb(a, c) || seen.has(k) || (ban && ban.has(k)) || !(passable(a, c) || OB[k] === O.DOOR)) continue; seen.add(k); q.push([a, c]); } } return seen; };
    for (const [m, D, home, area, out] of [['zhenxi', XC_ZX, [40, 40], '西市', [20, 40]], ['zhenbei', XC_ZB, [60, 35], '暖市', [78, 31]]]) {
      at(10); gotoMap(m, ...home); const T = MAPS[m].town, MK = T.market;
      ok(MK && T.ext.length > D.ext.length, m + ' 沒有接上新區');
      // 放大：不在原本範圍裡的格數夠 18×14
      let n = 0; for (const [x0, y0, x1, y1] of D.ext) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const R = T.rect; if (!(x >= R[0] && x <= R[2] && y >= R[1] && y <= R[3])) n++; ok(inTown(x, y), m + ' 不算城裡 ' + [x, y]);
        if ((x === x0 || x === x1 || y === y0 || y === y1) && !(x >= R[0] && x <= R[2] && y >= R[1] && y <= R[3])) ok(!passable(x, y), m + ' 外圍有缺口 ' + [x, y]); }
      ok(n >= 252, m + ' 只多了 ' + n + ' 格');
      ok(T.where(...MK.spots[0]) === area, m + ' 地名不對 ' + T.where(...MK.spots[0]));
      // 攤位：每級三個以上；五格空、走得到；全部攤子都擺上（攤面與攤主都擋著）街還是通的
      const all = flood(...home), lv = {}, used = new Set(), solid = new Set();
      for (const [x, y, l, tag] of MK.slots) { lv[l] = (lv[l] || 0) + 1; ok(['food', 'goods', 'fresh', 'any'].includes(tag), m + ' 類不對 ' + tag);
        for (const [a, c] of [[x, y], [x + 1, y], [x, y - 1], [x, y + 1], [x + 1, y + 1]]) { const k = K(a, c); ok(!OB[k] && all.has(k) && ZN[k] < 0, `${m} 攤位 ${x},${y} 的 ${a},${c} 不空`); ok(!used.has(k), `${m} 攤位重疊 ${a},${c}`); used.add(k); }
        solid.add(K(x, y)); solid.add(K(x + 1, y)); solid.add(K(x, y - 1)); }
      for (const l of [1, 2, 3, 4]) ok(lv[l] >= 3, `${m} 第 ${l} 級只有 ${lv[l]}`);
      const left = flood(...home, solid);
      for (const [x, y] of MK.slots) ok(left.has(K(x, y + 1)) && left.has(K(x + 1, y + 1)), `${m} 攤子擺滿後走不到 ${x},${y} 前面`);
      ok(MK.spots.length >= 10, m + ' 逛的點不夠'); for (const [x, y] of MK.spots) ok(passable(x, y) && !used.has(K(x, y)) && left.has(K(x, y)), `${m} 逛的點 ${x},${y} 不能站`);
      for (const [x, y] of MK.slots) for (const [a, c] of [[x, y + 1], [x + 1, y + 1], [x, y - 1]]) { const f = flood(...home, new Set([K(x, y), K(x + 1, y), K(x, y - 1), K(x, y + 1), K(x + 1, y + 1)])); ok(all.size - f.size === 5, `${m} 攤位 ${x},${y} 是唯一通道 ${all.size - f.size}`); break; }
      // 屋、人、店
      for (const B of D.blds) { let f = 0; for (let y = B.y + 1; y < B.y + B.h - 1; y++) for (let x = B.x + 1; x < B.x + B.w - 1; x++) if (OB[K(x, y)]) f++; ok(f >= 3, m + ' ' + B.id + ' 太空'); ok(left.has(K(...B.doors[0])), m + ' 走不到門 ' + B.id); }
      const names = new Map(); for (const id in DEF) if (DEF[id].map === m && DEF[id].n) names.set(DEF[id].n, (names.get(DEF[id].n) || 0) + 1);
      const lines = new Map(); for (const id in DEF) if (DEF[id].map === m) for (const s of [].concat(DEF[id].lines || [], DEF[id].warm || [])) if (typeof s === 'string') lines.set(s, (lines.get(s) || new Set()).add(id));
      for (const d of D.npcs) { ok(S.ents.some(e => e.def === d.id), m + ' 沒有 ' + d.id); ok(OB[K(...d.bed)] === O.BED, d.id + ' 沒有床'); ok(d.n.length <= 5 && names.get(d.n) === 1, d.id + ' 名字重複 ' + d.n);
        for (const s of d.sched) ok(left.has(K(s[1], s[2])) && passable(s[1], s[2]), `${d.id} 作息點走不到 ${s}`);
        for (const s of d.lines.concat(d.warm)) { ok(s.length <= 30 && !/—/.test(s), d.id + ' 句子不對 ' + s); ok(lines.get(s).size === 1, '同一句兩人說 ' + s); } }
      ok(new Set(D.npcs.map(d => d.bed.join())).size === D.npcs.length, m + ' 兩人睡一張床');
      for (const sh in D.shops) {
        ok(isOpen(sh) && !isOpen(sh, S.t + 11 * 60 + 30), sh + ' 時段不對'); const k = S.ents.find(e => DEF[e.def] && DEF[e.def].shop === sh); at(10); k.x = DEF[k.def].pos[0]; k.y = DEF[k.def].pos[1];
        ok(S.shops[sh].filter(r => !r.q).length === D.shops[sh].stock.length, sh + ' 貨架缺貨 ' + S.shops[sh].map(r => r.id)); P.gold = 999; const g0 = P.gold; ok(buy(k, 0, 1) === '' && P.gold < g0, sh + ' 買不到');
        for (const r of SHOPS[sh].stock) for (const o in SHOPS) { if (o !== sh && !Object.values(DEF).some(d => d.shop === o && d.map === m)) continue; const v = buysMult(o, { id: r[0] }) * (SHL_DATA.BASES[r[0]] ? .6 : 1) * (((SHOPS[o].prices || {})[r[0]]) || ITEMS[r[0]].v); if (v > r[2]) fail.push(`${sh} 的 ${r[0]} ${r[2]} 兩，轉手賣給 ${o} 有 ${v.toFixed(1)}`); }
        for (const id of D.shops[sh].only) ok(ITEMS[id], sh + ' 收的東西不存在 ' + id);
        // 櫃檯：站在店裡隔著櫃檯跟掌櫃說得上話
        ok(DIRS.some(([dx, dy]) => OB[K(k.x + dx, k.y + dy)] === O.COUNTER && passable(k.x + 2 * dx, k.y + 2 * dy)), sh + ' 櫃檯前面站不了人');
      }
      // 小地圖、大地圖不出錯；民居沒有名字
      ok(bigMapURL().length > 100 && BLD.filter(x => x.map === m && x.house).every(x => x.n), m + ' 大地圖');
      // 舊存檔：沒有這幾個人，卡在新牆與新屋裡的人、東西、玩家都挪開
      const ids = new Set(D.npcs.map(d => d.id)); S.ents = S.ents.filter(e => !ids.has(e.def)); delete S.xc[m]; const w = D.blds[0], bad = [w.x, w.y];
      S.gitems.push({ x: bad[0], y: bad[1], id: 'bread', n: 1 }); P.x = bad[0]; P.y = bad[1]; const wolf = spawnFoe('wolf', bad[0] + 1, bad[1]); for (const id in D.shops) delete S.shops[id];
      MAPS[m].tick(); ok(D.npcs.every(d => S.ents.filter(e => e.def === d.id).length === 1), m + ' 舊存檔沒補人');
      ok(passable(P.x, P.y) && passable(wolf.x, wolf.y, wolf) && passable(S.gitems.at(-1).x, S.gitems.at(-1).y), m + ' 還卡在牆裡'); ok(Object.keys(D.shops).every(id => S.shops[id]), m + ' 舊存檔沒補店');
      const nn = S.ents.length; MAPS[m].tick(); ok(S.ents.length === nn, m + ' 補了兩次');
      S.ents = S.ents.filter(e => e.def !== D.npcs[0].id); MAPS[m].tick(); ok(!S.ents.some(e => e.def === D.npcs[0].id), m + ' 死掉的人又補回來'); S.ents = S.ents.filter(e => e !== wolf);
      // 夜裡鎖門
      at(23); P.x = home[0]; P.y = home[1]; for (const B of D.blds) ok(lockFor(K(...B.doors[0])) > 0, B.id + ' 夜裡沒鎖'); at(10);
    }
    return fail;
  });
  // 擋在下一步的人挪到身後，不是拿掉：拿掉的話攤主、閒逛的鎮民會馬上在原位補一個回來，鍵還沒按到人又在了
  // 真鍵盤：從舊街走進去、繞一圈、進三間鋪子、再走出城門（路線由 findPath 給，一步一鍵）
  for (const [m, stops] of [['zhenxi', [[40, 40], [9, 40], [5, 25], [11, 25], [5, 39], [4, 49], [10, 49], [86, 40], [92, 40]]], ['zhenbei', [[70, 35], [85, 17], [91, 17], [92, 29], [82, 31], [80, 21], [84, 51], [90, 51], [57, 40], [84, 35]]]]) {
    await p.evaluate(([m, s]) => { headClose(); S.t = Math.floor(S.t / 1440) * 1440 + 540; gotoMap(m, ...s); if (m === 'zhenxi') zxS().paid = day(); P.fat = 0; P.sat = 90; S.ents = S.ents.filter(e => e.k === 'npc'); }, [m, stops[0]]);
    for (const [x, y] of stops.slice(1)) {
      let n = 0, last = null;
      for (; n < 260; n++) {
        const k = await p.evaluate(([x, y]) => { headClose(); if (S.pw) S.pw.list = S.pw.list.filter(e => !(e.m === mapId() && e.ps === 'stray')); P.fat = 0; P.thirst = 0; P.sat = 90; S.t = Math.floor(S.t / 1440) * 1440 + 540 + S.t % 60; if (P.x === x && P.y === y) return null; const r = findPath(P, P.x, P.y, x, y, 20000); if (!r || !r.length) return 'none:' + [P.x, P.y]; const s = r.at(-1), dx = s % MW - P.x, dy = (s / MW | 0) - P.y; const e = entAt(P.x + dx, P.y + dy); if (e) placeNear(e, P.x - dx * 2, P.y - dy * 2); return dx > 0 ? 'ArrowRight' : dx < 0 ? 'ArrowLeft' : dy > 0 ? 'ArrowDown' : 'ArrowUp'; }, [x, y]);
        if (!k) break; if (k.startsWith('none')) { fail.push(`${m} 走不到 ${x},${y}：${k}`); break; }
        // 流浪的貓狗不在 S.ents 裡（pet.js 的 S.pw.list）：碰到是先開對話、對話開著再走一步才換位；這裡每步都關對話，所以先把牠們拿掉
      // 等人真的動了才按下一步（機器忙的時候上一步還沒走完，鍵會被吃掉，260 步就白按了）
        const was = await p.evaluate(() => [P.x, P.y]);
        await p.keyboard.press(k); await p.waitForFunction(([x, y]) => P.x !== x || P.y !== y, was, { timeout: 1500 }).catch(() => {}); last = k;
      }
      if (n >= 260) fail.push(`${m} 走了 260 步還沒到 ${x},${y}（${last}）` + await p.evaluate(() => [P.x, P.y]));
    }
  }
  if (errs.length) fail.push('頁面錯誤 ' + errs.slice(0, 3).join('；'));
  if (fail.length) { console.log('FAIL', fail.length); fail.slice(0, 40).forEach(f => console.log(' FAIL ' + f)); } else console.log('OK 西市、暖市');
  await b.close(); process.exit(fail.length ? 1 : 0);
})();
