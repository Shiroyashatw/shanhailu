// V2-8T 魚譜與外區田：記錄、破紀錄、集滿得釣具、舊存檔、三級竿的差別、深水魚影、魚拓做得出掛得上、三處田走得到不壓市集、當地作物只在當地活、連作。用法：node v2/tests/fishbook.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(500);
  const ev = async (f, a) => { const r = await p.evaluate(f, a); (r.f || []).forEach(m => fail.push(m)); return r; };
  await p.evaluate(() => { SHL_TIME.weatherHere = () => 'clear'; window.ok2 = (f) => (c, m) => { if (!c) f.push(m); }; });

  // 1. 魚譜：第一尾、共幾尾、破紀錄、沒破不動；雜物不記；各區集滿一次、三區得長竿；舊存檔讀得進來從現在記
  await ev(() => {
    newGame(); closePanel(); const f = [], ok = ok2(f), land = (id, len) => { window.FISH_FORCE = { len }; fishLand(id, null); window.FISH_FORCE = null; };
    ok(!S.fish || !S.fish.bk, '還沒釣就有魚譜');
    const old = JSON.parse(serialize()); old.S && delete old.S.fish; ok(loadState(typeof serialize() === 'string' ? JSON.stringify(old) : old), '舊存檔讀不進來'); if (S.fish) delete S.fish.bk;
    land('river_fish', 80); let o = S.fish.bk.river_fish; ok(o.l === 80 && o.n === 1 && o.d === day() && o.m === mapId(), '第一尾沒記對 ' + JSON.stringify(o));
    land('river_fish', 60); ok(o.l === 80 && o.n === 2, '沒破紀錄卻改了'); ok(!o.tuo, '小魚不該能拓');
    S.t += 1440; land('river_fish', 125); ok(o.l === 125 && o.ld === day() && o.d === day() - 1 && o.tuo === 125, '破紀錄沒記'); ok(S.log.some(l => /破紀錄！河魚 1 尺 2 寸/.test(l.t)), '破紀錄沒說');
    land('old_boot', 9); ok(!S.fish.bk.old_boot, '破靴記進魚譜');
    for (let i = 0; i < 300; i++) { const l = xtRoll('fish_carp', null); if (l < 100 || l > 260) { ok(0, '長度超出範圍 ' + l); break; } }
    const o2 = serialize(); loadState(o2); ok(S.fish.bk.river_fish.l === 125, '讀檔後魚譜不見');
    let n = 0; for (const r in XT_BOOK) { n++; for (const id in XT_BOOK[r].f) { ok(FISH_KINDS[id] && ITEMS[id], id + ' 不是魚'); fishLand(id, null); fishLand(id, null); }
      ok(countItem(XT_BOOK[r].g) === 1, r + ' 集滿沒得釣具或給了兩次'); ok(countItem('xt_rod') === (n >= 3 ? 1 : 0), `集滿 ${n} 區長竿 ${countItem('xt_rod')}`); }
    ok(xtLenT(85) === '8 寸 5 分' && xtLenT(210) === '2 尺 1 寸' && xtLenT(305) === '3 尺', '長度寫法不對');
    return { f };
  });
  // 魚譜頁：沒釣過是剪影、釣過的點得開；分頁列不爆
  const pg = await ev(() => {
    newGame(); closePanel(); const f = []; window.FISH_FORCE = { len: 200 }; fishLand('fish_carp', null); window.FISH_FORCE = null; facPanel('fish');
    const el = document.querySelector('#panel'), g = [...el.querySelectorAll('.xlbk .gc')];
    if (g.filter(x => !x.classList.contains('dim')).length !== 1) f.push('亮的格子不是一格'); if (g.length !== XT_ALL.length + 6) f.push('格數不對 ' + g.length);
    if (!/最大2 尺/.test(el.textContent.replace(/\n/g, ''))) f.push('沒寫最大幾尺'); if (!/魚譜 1／34/.test(el.textContent)) f.push('頁名沒數字');
    const t = [...el.querySelectorAll('.tabs button, .tabs .tab')], tops = new Set(t.map(x => Math.round(x.getBoundingClientRect().top))); return { f, rows: tops.size, n: t.length };
  });
  ok(pg.rows <= 1, '分頁列折成 ' + pg.rows + ' 行');

  // 2. 三級竿：線、回合、等魚時間、大魚、深水；釣具
  await ev(() => {
    const f = [], ok = ok2(f); newGame(); closePanel(); S.t = 10 * 1440 + 600; S.ents = S.ents.filter(e => e.k !== 'mon');
    const fight = (rod, gear) => { P.inv = P.inv.filter(i => !/rod_|xt_/.test(i.id)); addItem(rod, 1); if (gear) addItem(gear, 1); fishFight('fish_carp', null); const F = PANEL.F, r = [F.lim, F.rMax, F.d]; PANEL.locked = 0; closePanel(); return r.join(); };
    ok(fight('rod_bamboo') === '3,4,3', '竹竿不對 ' + fight('rod_bamboo')); ok(fight('rod_good') === '4,4,3', '好竿不對'); ok(fight('xt_rod') === '5,5,3', '長竿不對 ' + fight('xt_rod'));
    ok(fight('rod_bamboo', 'xt_sixian') === '4,4,3', '青絲線沒用'); ok(fight('rod_bamboo', 'xt_guogou') === '3,5,3', '骨鉤沒用'); ok(fight('rod_bamboo', 'xt_chaowang') === '3,4,2', '抄網沒用');
    const at = (far) => { FS_C = null; for (const s of fishSpotsLive()) { if (far !== !!s.deep) continue; for (const [dx, dy] of DIRS) { const n = far ? 3 : 1, x = s.x - dx * n, y = s.y - dy * n; if (passable(x, y) && !fishWaterAt(x, y) && (!far || fishWaterAt(x + dx, y + dy) && fishWaterAt(x + dx * 2, y + dy * 2))) { P.x = x; P.y = y; return [s, dx, dy]; } } } return null; };
    const mins = (rod, gear) => { P.inv = P.inv.filter(i => !/rod_|xt_/.test(i.id)); addItem(rod, 1); if (gear) addItem(gear, 1); S.t = 10 * 1440 + 600; const q = at(false); window.FISH_FORCE = { bite: 0 }; const t = S.t; fishCast(q[1], q[2]); window.FISH_FORCE = null; return S.t - t; };
    const a = mins('rod_bamboo'), b2 = mins('xt_rod'), c = mins('rod_bamboo', 'xt_ling'); ok(b2 < a * 0.75, `長竿等魚沒比較快 ${a}→${b2}`); ok(c < a, '銅鈴沒用');
    // 深水：換幾張圖找，竹竿看不到、長竿看得到搆得到、只出大魚
    let deep = 0; for (const m of ['wild', 'guandao', 'xibei', 'zhaoyao']) { if (mapId() !== m) gotoMap(m, ...(MAPS[m].entry || [50, 40])); S.ents = S.ents.filter(e => e.k !== 'mon');
      P.inv = P.inv.filter(i => !/rod_|xt_/.test(i.id)); addItem('rod_good', 1); FS_C = null; if (fishSpots().some(s => s.deep)) ok(0, m + ' 好竿也看得到深水'); const n0 = fishSpots().length;
      addItem('xt_rod', 1); FS_C = null; const L = fishSpots().filter(s => s.deep); ok(fishSpots().length === n0 + L.length && L.length <= 2, m + ' 深水處數不對'); if (!L.length) continue; deep++;
      const q = at(true); ok(q && fishSpotAt(P.x + q[1], P.y + q[2], q[1], q[2]), m + ' 深水搆不到');
      const big = Object.keys(FISH_KINDS).some(id => FISH_KINDS[id].w > 0 && FISH_KINDS[id].big && (!FISH_KINDS[id].ok || FISH_KINDS[id].ok(fishCtx(q[0])))); if (big) for (let i = 0; i < 60; i++) { const id = fishPick(q[0], 'worm'); if (FISH_KINDS[id] && !FISH_KINDS[id].big) { ok(0, m + ' 深水出了小魚 ' + id); break; } } }
    ok(deep >= 3, '有深水的圖只有 ' + deep); ok(SHOPS.zy_fish.stock.some(s => s[0] === 'xt_rod'), '魚市沒賣長竿');
    return { f, deep };
  });

  // 3. 魚拓：缺料不做、做了魚還在、名字帶魚與長度、掛得上框、拿下來一樣、讀檔還在
  await ev(() => {
    const f = [], ok = ok2(f); newGame(); closePanel(); window.FISH_FORCE = { len: 230 }; fishLand('fish_carp', null); window.FISH_FORCE = null;
    ok(itemActs(P.inv.find(i => i.id === 'fish_carp')).some(a => a[0] === 'xt_tuo'), '背包沒有做魚拓'); ok(!xtMakeTuo('fish_carp'), '沒紙墨也做得出'); addItem('huangzhi', 1); addItem('ink', 1); ok(xtMakeTuo('fish_carp') && countItem('fish_carp') === 1, '魚拓沒做成或少了魚'); ok(!xtMakeTuo('fish_carp'), '同一尾拓兩次');
    const it = P.inv.find(i => i.id === 'xt_tuo'); ok(it && itemName(it) === '肥鯉魚拓（2 尺 3 寸）', '名字 ' + (it && itemName(it)));
    const D = HOME_FURN.xt_tuo, L = []; ok(homeShowFits(D, it) && !homeShowFits(D, P.inv.find(i => i.id === 'fish_carp')), '框收錯東西'); ok(!homeShowFits(HOME_FURN.armor_rack, it), '甲架收了魚拓');
    homeShowPut(L, D, it); ok(L.length === 1 && !countItem('xt_tuo'), '掛不上去'); homeShowTake(L, D, 0); const q = P.inv.find(i => i.id === 'xt_tuo'); ok(q && q.by === 'fish_carp:230', '拿下來變了');
    loadState(serialize()); ok(P.inv.some(i => i.by === 'fish_carp:230'), '讀檔魚拓不見'); return { f };
  });

  // 4. 三處田：從那張圖的入口走得到、不壓市集與城、離官道與驛站有距離、地主在、租得到、代澆、當地種子有賣；當地作物只在當地活
  const r4 = await ev(() => {
    const f = [], ok = ok2(f), out = {}; newGame(); closePanel(); P.gold = 3000; S.t = 1 * 1440 + 600; fmRnd = () => 0.99;
    for (const s in XT_SITES) {
      const T = XT_SITES[s], M = MAPS[T.m], [x0, y0, x1, y1] = T.box; gotoMap(T.m, ...M.entry); npcSync(); S.ents = S.ents.filter(e => e.k !== 'mon');
      const seen = new Uint8Array(MW * MH), q = [[P.x, P.y]]; seen[K(P.x, P.y)] = 1; while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of DIRS) { const a = x + dx, b = y + dy; if (inb(a, b) && !seen[K(a, b)] && passable(a, b)) { seen[K(a, b)] = 1; q.push([a, b]); } } }
      for (const [x, y] of T.cells) { ok(OB[K(x, y)] === O.FARM, s + ' 田沒擺上'); ok(seen[K(x, y + 1)], `${s} 田邊走不到 ${x},${y + 1}`); }
      const near = (r, x, y) => r && x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3], mk = M.town && M.town.market;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { ok(!inTown(x, y), `${s} 壓到城 ${x},${y}`); ok(!ROAD[K(x, y)], s + ' 壓到路'); ok(!NODE_AT[K(x, y)], s + ' 裡長了採集點'); if (mk) { ok(!near(mk.rect, x, y), s + ' 壓到市集'); ok(![...mk.slots, ...mk.spots].some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < 2), s + ' 壓到攤位'); } }
      const e = S.ents.find(e => e.def === T.def); ok(e && seen[K(e.x, e.y)], s + ' 地主不在或走不到'); if (!e) continue;
      const g0 = P.gold; WK_ON.fm_rent.call({}, e); ok(g0 - P.gold === T.price && fmMine(s).length === 1, s + ' 租不到'); ok(WK_TALK.flatMap(k => k(e) || []).some(o => o.act === 'fm_hire'), s + ' 不能代澆'); WK_ON.fm_hire.call({}, e); ok(fmHired(fmMine(s)[0], gday()), s + ' 代澆沒生效');
      ok(/鎮/.test(SIGNS[K(...T.sign)] || ''), s + ' 沒有牌子'); ok(SHOPS[DEF[T.def].shop].stock.some(([i]) => /^seed_(bsx|zd|dsx|nsb)/.test(i)), s + ' 地主不賣當地種子');
      const p = fmMine(s)[0]; p.till = 1;
      for (const c in XT_CROP) { const C = XT_CROP[c]; S.t = (C.ss[0] * 30 + 1) * 1440 + 600; fmReset(p); addItem('seed_' + c, 1); const n0 = countItem('seed_' + c); fmSow(p, c); ok((p.crop === c) === (C.map === T.m), `${c} 在 ${T.m} ${p.crop ? '種得活' : '種不活'}`); if (C.map !== T.m) ok(countItem('seed_' + c) === n0, '種不活還吃種子'); else { ok(S.log.some(l => l.t.includes(C.n)), c); const v = OBJSPR[O.FARM].v[(FM_STAGES + FM_ORDER.indexOf(c)) * 2]; ok(v && v[0], c + ' 沒有圖'); } }
      ok(['zhenbei', 'zhendong', 'zhennan'].includes(T.m) && [0, 1, 2, 3].filter(q => Object.values(XT_CROP).some(C => C.map === T.m && C.ss.includes(q))).length >= 3, s + ' 當地作物季節太少');
      // 當地有店收（含市集攤）
      for (const c in XT_CROP) if (XT_CROP[c].map === T.m) { const shops = Object.keys(DEF).filter(d => DEF[d].map === T.m && DEF[d].shop && SHOPS[DEF[d].shop]).map(d => DEF[d].shop); ok(shops.some(sh => buysMult(sh, { id: c, n: 1 }) > 0) || XAM_BUYS.veg(c), c + ' 當地沒人收'); }
      out[s] = [e.x, e.y];
    }
    ok(FM_ORDER.slice(0, 17).join() === 'ye_cai,herb_zx,mint,leaf_qx,ginger,yam,mafei,shuang_ling,sweet_potato,corn,millet,soybean,pumpkin,radish,cabbage,scallion,chili', '舊作物的順序變了（圖號會錯）');
    return { f, out };
  });

  // 5. 連作：第三次起少一成、換種就回來；說明寫得出
  await ev(() => {
    const f = [], ok = ok2(f); newGame(); closePanel(); S.t = 1440 + 420; const p = { m: mapId(), x: P.x, y: P.y - 1, own: 'wild', till: 1 }; fmReset(p); fmS().plots.push(p);
    const go = (c, u) => { fmRnd = () => 0.99; addItem('seed_' + c, 1); fmSow(p, c); p.st = 'ripe'; const d = fmDesc(p); fmRnd = () => u; const r0 = Math.random; const n0 = countItem(c); fmHarvest(p); return [countItem(c) - n0, d, S.log.some(l => /連種少一成/.test(l.t))]; };
    const a = go('ye_cai', 0.25), b2 = go('ye_cai', 0.25); ok(!a[2] && !b2[2], '前兩次就減'); ok(/再種收成少一成/.test(fmDesc(p)), '空田沒提示 ' + fmDesc(p));
    const c = go('ye_cai', 0.25); ok(c[2] && /連種太多次/.test(c[1]), '第三次沒減或沒寫 ' + c[1]); ok(c[0] <= 3, '第三次沒少');
    S.log.length = 0; const d = go('mint', 0.25); ok(!d[2] && p.xtn === 1, '換種沒回來'); const e = go('ye_cai', 0.25); ok(!e[2] && p.xtn === 1, '換回來沒重算');
    const o = { m: mapId(), x: 1, y: 1, own: 'wild', till: 1, crop: 'ye_cai', st: 'grow', d0: gday(), grow: 1 }; ok(!/連種/.test(fmDesc(o)), '舊存檔的田說連種'); fmRnd = rnd; return { f };
  });
  await b.close();
  console.log(JSON.stringify({ errs, fail, r4: r4.out, pg }, null, 1)); process.exit(errs.length || fail.length ? 1 : 0);
})();
