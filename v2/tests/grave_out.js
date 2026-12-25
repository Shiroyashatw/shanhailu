// V2-9U 外區的四處墓：進入條件、機關、守墓的、拿東西；三十二件鑑定後有來歷；三條去路；嫌隙升降與反應；被看見的後果；換輪；心事；舊存檔；紅線文字。
// 用法：node v2/tests/grave_out.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const shots = process.argv[2], b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  await p.evaluate(() => {
    const T = window.T = { fail: [], out: {} }; T.ok = (c, m) => { if (!c) T.fail.push(m); };
    T.choice = null; const C0 = UI.choice; UI.choice = (t, x, o) => { T.choice = { t, x, o: o.filter(z => z[0]) }; return C0(t, x, o); };
    T.pick = (re) => { const r = T.choice && T.choice.o.find(z => re.test(z[0])); closePanel(); headClose(); if (!r || !r[1]) return false; r[1](); return true; };
    T.clock = (h) => { S.t = Math.floor(S.t / 1440) * 1440 + 1440 + h * 60; };
    // 站到墓門口；alone：旁邊沒有人
    T.at = (q, h, alone) => { T.clock(h); closePanel(); headClose(); P.hp = maxHp(); P.fat = 0; P.sat = 100; P.cold = 0; gotoMap(YUG[q].map, ...YUG[q].out); S.ents = S.ents.filter(e => e.k !== 'mon'); npcSync(); if (alone) S.ents = S.ents.filter(e => e.k !== 'npc'); };
    T.use = (o) => { const k = OB.indexOf(o); ODEF[o].use(k % MW, (k / MW) | 0, k); };
    T.ready = () => { lightAdd('lantern', DLT.lantern.add, 9999); if (!countItem('shovel')) addItem('shovel', 1); window.WX_FORCE = null; };
    T.clear = () => { S.ents = S.ents.filter(e => e.k !== 'mon'); };
  });
  let sec = 0; const run = async (f) => { sec++; try { await p.evaluate(f); } catch (e) { errs.push(`EVAL 第 ${sec} 段 ` + e.message.slice(0, 600)); } };

  // 1. 表：四處、三十二件、名字不重複、來歷兩三句、四位管事、紅線文字
  await run(() => {
    const { ok } = T; newGame(); closePanel(); const ids = Object.keys(YUG_BY), names = new Map(); for (const id in ITEMS) names.set(ITEMS[id].n, (names.get(ITEMS[id].n) || 0) + 1);
    ok(YUG_IDS.length === 4 && ids.length === 32, '不是四處三十二件：' + ids.length);
    for (const id of ids) { const r = YUG_BY[id], n = r.t.split(/[。！？]/).filter(Boolean).length; ok(names.get(r.n) === 1, '名字撞了：' + r.n); ok(n >= 2 && n <= 4 && r.t.length >= 30 && r.t.length <= 90, `${r.n} 的來歷長短不對（${n} 句 ${r.t.length} 字）`); ok(EBI[id], r.n + ' 沒圖示'); }
    const all = [...ids.map(id => YUG_BY[id].n + YUG_BY[id].t), ...YUG_IDS.map(q => YUG[q].n + YUG[q].text + YUG[q].stele + SHL_LORE.CODEX['yug_c_' + q].text + DEF[YUG[q].who].lines.join('') + DEF[YUG[q].who].warm.join('') + YUG_HT[q].join(''))];
    for (const t of all) ok(!/[孩童嬰娃]|走失|失蹤|拐|擄|買賣人|屍|腐|血|殺|虐|女兒|兒子|小囝/.test(t.replace('桃木拐', '').replace('拐杖', '')), '紅線的字：' + t.slice(0, 40));
    const nn = Object.values(DEF).map(d => d.n); for (const q of YUG_IDS) { const d = DEF[YUG[q].who]; ok(d.n.length <= 5 && nn.filter(x => x === d.n).length === 1, '管事名字撞了 ' + d.n); ok(!childIs({ k: 'npc', def: d.id }), d.n + ' 被算成小孩'); ok(DEF[YUG[q].deal], '收古物的不存在 ' + YUG[q].deal); }
    ok(Object.keys(O).filter(k => k.startsWith('YUG_')).every(k => O[k] >= 9820 && O[k] <= 9869), '物件代號出界');
  });
  // 2. 格局：每處六十輪都走得到所有東西；封門前到不了主室、開了就到得了；龕坑主室都有
  await run(() => {
    const { ok } = T, bad = []; let n = 0;
    const flood = (F, f, q) => { const seen = new Uint8Array(MW * MH), [x, y] = cellXY(F.up), Q = [K(x, y)]; seen[Q[0]] = 1; for (let i = 0; i < Q.length; i++) for (const d of [1, -1, MW, -MW]) { const k = Q[i] + d; if (seen[k]) continue; seen[k] = 1; if (OB[k] === 0 || OB[k] === O.DYDN || OB[k] === O.DYUP) Q.push(k); } return seen; };
    for (const q of YUG_IDS) { const t = yugSi(q), keep = JSON.stringify(t);
      for (let c = 0; c < 60; c++) { Object.assign(t, { c, tr: {}, gate: 0, v: [], slots: {} });
        for (const f of [1, 2]) { yugBuild(q, f); const F = yugLayout(q, f); let s = flood(F, f, q); n++;
          const kinds = F.rooms.filter(r => r.k === 'slot').map(r => r.d.slot).sort().join(); if (kinds !== (f === 1 ? 'niche' : 'main,pit')) bad.push(`${q}${c}.${f} 陪葬 ${kinds}`);
          if (F.mons.length < (f === 2 ? 2 : 1)) bad.push(`${q}${c}.${f} 沒怪`);
          for (const r of F.rooms) if (!(r.k === 'slot' && r.d.slot === 'main') && !s[chestK(r)]) bad.push(`${q}${c}.${f} 走不到 ${r.k}`);
          for (const p of [F.winch, ...(F.vents || []), ...F.gates].filter(Boolean)) if (!s[K(...p)] && !F.gates.includes(p)) bad.push(`${q}${c}.${f} 走不到機關`);
          if (f === 1) { if (!s[K(...cellXY(F.down))]) bad.push(`${q}${c} 走不到樓梯`); continue; }
          if (!F.gates.length || !F.gates.some(p => s[K(...p)])) bad.push(`${q}${c} 摸不到封門`); if (s[K(...cellXY(F.boss))]) bad.push(`${q}${c} 沒開門就進主室`);
          t.gate = 1; yugBuild(q, 2); s = flood(F, 2, q); if (!s[chestK(F.rooms.find(r => r.d && r.d.slot === 'main'))]) bad.push(`${q}${c} 開了門也到不了主室`); t.gate = 0; } }
      S.yug.si[q] = JSON.parse(keep); }
    for (const k in YUGF) delete YUGF[k]; ok(!bad.length, `格局 ${bad.length} 處不對：` + bad.slice(0, 5).join('；')); T.out.layouts = n; buildWorld && gotoMap('wild', 43, 28);
  });
  // 3. 滑冰的房：從每個路口走都出得去（滑到哪算哪）
  await run(() => {
    const { ok } = T, t = yugSi('bei'), keep = JSON.stringify(t); let n = 0, bad = 0;
    for (let c = 0; c < 40; c++) { t.c = c; for (const f of [1, 2]) { t.gate = 1; yugBuild('bei', f); const F = yugLayout('bei', f), pass = (k) => OB[k] === 0;
      for (const ce of F.plain) { n++; const bx = DOX + (ce % F.w) * DCW, by = DOY + ((ce / F.w) | 0) * DCH_, ex = [[bx, by + 3], [bx + 7, by + 3], [bx + 4, by], [bx + 4, by + 6]].filter(p => pass(K(...p)));
        const go = (s) => { const seen = new Set([K(...s)]), Q = [s]; for (let i = 0; i < Q.length; i++) for (const [dx, dy] of DIRS) { let [x, y] = Q[i]; if (!pass(K(x + dx, y + dy))) continue; x += dx; y += dy; while (GR[K(x, y)] === G.BSX_SLICK && pass(K(x + dx, y + dy))) { x += dx; y += dy; } const k = K(x, y); if (x < bx || x > bx + 7 || y < by || y > by + 6) continue; if (!seen.has(k)) { seen.add(k); Q.push([x, y]); } } return seen; };
        for (const a of ex) { const s = go(a); if (!ex.every(z => s.has(K(...z)))) bad++; } } } }
    ok(n > 20 && !bad, `滑冰的房 ${n} 間、${bad} 處會困住`); S.yug.si.bei = JSON.parse(keep); for (const k in YUGF) delete YUGF[k]; gotoMap('wild', 43, 28); T.out.ice = n;
  });
  // 元素物件不佔滑冰房四角、不壓在陷阱上（擋住就繞不過去）
  await run(() => {
    const { ok } = T; newGame(); closePanel(); let bad = 0, seen = 0;
    for (let i = 0; i < 6; i++) { T.at('bei', 20, 1); T.ready(); yugEnter('bei'); for (const f of [1, 2]) { if (f === 2) gotoMap('yugbei2', ...cellXY(yugLayout('bei', 2).up)); T.clear(); const F = yugLayout('bei', f); seen += F.plain.length;
      for (const c of F.plain) for (const x of [1, 6]) for (const y of [1, 5]) if (OB[K(DOX + (c % F.w) * DCW + x, DOY + ((c / F.w) | 0) * DCH_ + y)]) bad++; if (F.traps.some(t => { const o = OB[K(...cellXY([t.x, t.y]))]; return o && o !== O.YUG_TRAP; })) bad++; } yugOut('bei'); S.t += 7 * 1440; }
    ok(seen && !bad, `滑冰房四角或陷阱上被擺了東西 ${bad} 處`);
  });
  // 4. 四處各走一遍
  for (const q of ['bei', 'dong', 'nan', 'hai']) {
    await p.evaluate((q) => { window.Q = q; }, q);
    await run(() => {
      const { ok } = T, q = Q; newGame(); closePanel(); T.at(q, q === 'hai' ? 13 : 20, 1); const s = yugS(), k0 = P.karma, C = YUG[q];
      ok(OB[K(...C.root)] === C.o && passable(...C.out), q + ' 墓沒擺好'); ok(regionName(P.x, P.y) === C.n, q + ' 地名不對：' + regionName(P.x, P.y));
      // 進入條件
      P.lights = {}; P.inv = P.inv.filter(i => !['shovel', 'pickaxe'].includes(i.id)); P.eq.main = null; const R0 = SHL_TIME.weatherHere;
      if (q === 'bei') { ok(/火把/.test(yugDoor(q)[2]), '沒火也進得去'); lightAdd('torch', DLT.torch.add, 600); ok(!yugDoor(q)[2], '有火還進不去'); }
      if (q === 'dong') { SHL_TIME.weatherHere = () => 'rain'; ok(/雨/.test(yugDoor(q)[2]), '下雨還能爬'); SHL_TIME.weatherHere = () => 'clear'; const M0 = S.mount; S.mount = Object.assign({}, M0, { own: { k: 'horse' }, ride: 1 }); ok(/坐騎/.test(yugDoor(q)[2]), '騎著還能爬'); S.mount = M0; ok(!yugDoor(q)[2], '晴天爬不上去：' + yugDoor(q)[2]); }
      if (q === 'nan') { ok(/鐵鏟/.test(yugDoor(q)[2]), '空手也撬得開'); addItem('shovel', 1); ok(!yugDoor(q)[2], '有鏟還撬不開'); P.inv = P.inv.filter(i => i.id !== 'shovel'); P.eq.main = 'hammer'; ok(!yugDoor(q)[2], '鐵鎚撬不開'); }
      if (q === 'hai') { T.at(q, 9, 1); ok(/退潮/.test(yugDoor(q)[2]), '滿潮還進得去'); T.at(q, 13, 1); ok(!yugDoor(q)[2], '退潮進不去'); }
      T.ready(); T.use(C.o); ok(T.choice && T.choice.t === C.n, q + ' 沒出選單');
      if (q === 'dong') { const H = P.hp; YUG_N.CLIMB[0] = -9; let i = 0; for (; i < 40 && P.hp >= H; i++) { if (i) T.use(C.o); T.pick(/爬/); if (yugIn()) yugOut('dong'); } ok(mapId() === 'miaoqun' && P.hp < H, '摔了沒事'); T.clear(); S.ents = S.ents.filter(e => e.k !== 'npc'); YUG_N.CLIMB[0] = 9; P.hp = maxHp(); T.use(C.o); T.fail.push(...(yugClimbP() < .95 ? ['身手沒算進爬壁'] : [])); }
      T.pick(/走|烤|爬|撬|鑽|石門/); ok(mapId() === 'yug' + q + 1, q + ' 沒進去：' + mapId()); if (mapId() !== 'yug' + q + 1) yugEnter(q);
      if (q === 'dong') YUG_N.CLIMB[0] = .5; SHL_TIME.weatherHere = R0;
      ok(!s.rep && yugG(q) === 0, q + ' 沒人看見也算被看見'); ok(S.ents.filter(e => e.k === 'mon').length >= 1, q + ' 第一層沒怪');
      const slot = (kind) => { const f = yugF(), rm = yugLayout(q, f).rooms.find(r => r.k === 'slot' && r.d.slot === kind), k = chestK(rm); return [k % MW, (k / MW) | 0, k]; };
      const take = (kind, n) => { ODEF[O.YUG_SLOT].use(...slot(kind)); if (!PANEL) return ok(0, q + kind + ' 沒開面板'); for (let i = 0; i < n; i++) { PANEL.sel = 0; PANEL.on.take.call(PANEL); } closePanel(); };
      T.clear(); take('niche', 1); const it = P.inv.find(yugOf); ok(it && it.u === 1 && it.q && it.st === 'tomb', q + ' 龕裡的東西不對 ' + JSON.stringify(it)); ok(itemName(it).includes('一件舊東西') && !itemTipHTML(it).includes(YUG_BY[it.id].n), q + ' 沒鑑定就看得到名字');
      ok(P.karma < k0, q + ' 拿了不扣善惡'); const k1 = P.karma;
      // 陷阱
      const F1 = yugLayout(q, 1); ok(F1.traps.length && F1.traps.every(t => t.k === C.trap), q + ' 陷阱不對'); const h0 = P.hp; [P.x, P.y] = cellXY([F1.traps[0].x, F1.traps[0].y]); yugSi(q).tr[1] = []; mapStepped(); ok(P.hp < h0 && yugSi(q).tr[1][0] === 3, q + ' 踩了陷阱沒事');
      gotoMap('yug' + q + 2, ...cellXY(yugLayout(q, 2).up)); const F2 = yugLayout(q, 2), boss = S.ents.find(e => e.boss); ok(boss && boss.mon === C.lord, q + ' 沒有守墓的'); ok(FOE[boss.mon].hp >= 100 && FOE['yug_' + q[0] + 1].name, '守墓的太弱');
      ODEF[O.YUG_SLOT].use(...slot('main')); ok(!(PANEL && PANEL.sel !== undefined && P.inv.filter(yugOf).length > 1), q + ' 守墓的還在就拿得到'); closePanel(); T.clear();
      const g = F2.gates[0], gk = K(...g); ok(OB[gk] === O.YUG_GATE, q + ' 沒有封門');
      if (q === 'nan') { const v = F2.vents[0]; ok(miasmaAt(...v) === 2, '瘴口不冒瘴'); ODEF[O.YUG_VENT].use(...v, K(...v)); ok(yugSi(q).v[0] === 1 && OVAR[K(...v)] === 1, '瘴口封不住'); F2.vents.slice(1).forEach(z => ODEF[O.YUG_VENT].use(...z, K(...z))); ok(miasmaAt(...v) === 0, '封了還有瘴'); }
      if (q === 'bei') ok(coldRate() >= 6, '冰葬崖不冷 ' + coldRate());
      if (q === 'dong') { ODEF[O.YUG_WINCH].use(...F2.winch, K(...F2.winch)); }
      else { ODEF[O.YUG_GATE].use(...g, gk); if (q === 'hai') { const H = P.hp; T.pick(/滿/); ok(P.hp < H && OB[gk] === O.YUG_GATE, '答錯了沒事'); ODEF[O.YUG_GATE].use(...g, gk); T.pick(new RegExp('「' + YUG_TIDES[hs2Tide()] + '」')); } else T.pick(/烤|撬/); }
      ok(yugSi(q).gate === 1 && F2.gates.every(z => OB[K(...z)] === 0), q + ' 門沒開');
      T.clear(); take('pit', 1); take('main', 2); ok(P.inv.filter(yugOf).length === 4, q + ' 沒拿到四件：' + P.inv.filter(yugOf).length); ok(P.karma === k1, q + ' 一趟扣了兩次善惡'); ok(Object.keys(s.got).length === 4, q + ' 沒記拿過');
      const j = JSON.stringify(S.yug); ok(JSON.parse(j).si[q].trip.length === 4, '這趟的帳不對'); dunRecall(); ok(mapId() === C.map, q + ' 出不來');
      (T.out.trip = T.out.trip || {})[q] = P.inv.filter(yugOf).map(i => ITEMS[i.id].n).join('、');
    });
  }
  // 5. 慢辦法：沒火沒工具也開得了門；潮水回來把人沖出去、東西回墓裡
  await run(() => {
    const { ok } = T; newGame(); closePanel();
    for (const q of ['bei', 'dong', 'nan']) { T.at(q, 20, 1); yugEnter(q); gotoMap('yug' + q + 2, ...cellXY(yugLayout(q, 2).up)); T.clear(); P.lights = {}; P.inv = []; P.eq.main = null; P.fat = 0; const g = yugLayout(q, 2).gates[0], f0 = P.fat; ODEF[O.YUG_GATE].use(...g, K(...g)); ok(T.choice.o.length === 1, q + ' 空手的選項不對'); T.pick(/1 小時/); ok(yugSi(q).gate === 1 && P.fat > f0, q + ' 空手開不了門'); yugOut(q); }
    T.at('hai', 17, 1); yugEnter('hai'); T.clear(); const t = yugSi('hai'), it = t.slots.niche.shift(); addItem(it.id, 1, it.st, it.q, 0, ixOf(it)); t.trip.push(it.id); yugS().got[it.id] = day(); const h = P.hp;
    passTime(20, {}); ok(t.warn === 1, '潮來前沒警告'); passTime(60, { safe: 1 }); ok(mapId() === 'heishui' && P.hp < h, '漲潮沒被沖出去 ' + mapId()); ok(!countItem(it.id) && !S.yug.got[it.id] && t.slots.main.some(x => x.id === it.id), '沖走的東西沒回墓裡');
  });
  // 6. 三十二件鑑定後都有來歷；一處認齊多一則見聞
  await run(() => {
    const { ok } = T; newGame(); closePanel(); let n = 0;
    for (const id in YUG_BY) { const it = { id, n: 1, st: 'tomb', q: YUG_BY[id].g, u: 1 }, v = itemValue(it); P.inv.push(it); ok(idNeed(it) !== undefined && itemFx(it) === YUG_DIRT, id + ' 沒鑑定就有說明'); delete it.u; identDone(it); ok(itemName(it).includes(YUG_BY[id].n) && itemTipHTML(it).includes(YUG_BY[id].t.slice(0, 10)) && itemValue(it) > v, id + ' 鑑定後沒來歷'); n++; }
    ok(n === 32 && YUG_IDS.every(q => jwCx().includes('yug_c_' + q)), '認齊了沒有見聞'); T.out.val = [Math.min(...P.inv.filter(yugOf).map(itemValue)), Math.max(...P.inv.filter(yugOf).map(itemValue))];
    const q = P.inv.filter(yugOf).slice(0, 1)[0]; q.u = 1; P.gold = 999; const f = idFee(q); ok(f > 0 && q.u, '鑑定費不對');
    P.prof = P.prof || {}; ok(homeShowFits({ show: 3, showKind: 'any' }, q), '架上擺不了');
  });
  // 擺家裡：博古架放得上、訪客看得出來
  await run(() => {
    const { ok } = T; newGame(); closePanel(); P.gold = 20000; S.t = 600; P.x = 54; P.y = 44; homeBuy('hy'); homeRec('hy').f.push(['zx_shelf', 5, 3, 0]); loadState(serialize()); P.x = 52; P.y = 40;
    const k = [...HM_AT.keys()].find(k => { const A = homeShowAt(k); return A && A[0].id === 'zx_shelf'; }); ok(k !== undefined, '架子沒擺出來'); addItem('yug_dong5', 1, 'tomb', 'rare', 0, null); const [D, L] = homeShowAt(k); homeShowPut(L, D, P.inv.find(yugOf));
    ok(L.some(yugOf) && !P.inv.some(yugOf), '架上擺不上去'); ok(xuSays(HOME_BY.hy).some(x => /墓裡來的/.test(x[1])), '訪客沒看出來');
  });
  // 7. 三條去路、嫌隙升降、鋪子與說話、各族看法
  await run(() => {
    const { ok } = T; newGame(); closePanel(); T.at('dong', 10); const s = yugS(), give = (id) => addItem(id, 1, 'tomb', YUG_BY[id].g, 0, null), who = S.ents.find(e => e.def === 'yug_teng'); ok(who, '白天管事不在');
    const act = (e, a) => { const o = WK_TALK.flatMap(f => f(e) || []).find(x => x.act === a); return o; }, H = { line: '' };
    give('yug_dong2'); give('yug_dong3'); s.g.dong = 3; const k0 = P.karma; ok(act(who, 'yug_ret') && !act(who, 'yug_ret').dis, '不能還'); WK_ON.yug_ret.call(H, who); ok(yugG('dong') === 1 && s.ret.yug_dong2 && !P.inv.some(yugOf) && P.karma >= k0 && H.line, '還了沒用 ' + yugG('dong'));
    P.gold = 100; WK_ON.yug_mend.call(H, who); ok(P.gold === 70 && yugG('dong') === 0 && yugMendIn('dong') === 7, '修墓園沒用'); ok(act(who, 'yug_mend').dis, '七天內又能修');
    // 當地脫手：貴一點，但會傳開；沼地渡口便宜、沒人知道
    give('yug_dong5'); const it = P.inv.find(yugOf), deal = { k: 'npc', def: 'xd_shu' }, g0 = P.gold, loc = yugLocalP(it), fer = Math.floor(ITEMS[it.id].v * gradeMult(it) * stallBuys(it, 'fz_ferry')); ok(act(deal, 'yug_sell'), '當地不收'); WK_ON.yug_sell.call(H, deal); ok(P.gold === g0 + loc && loc > fer && yugG('dong') === 1, `當地賣 ${loc}、渡口 ${fer}、嫌隙 ${yugG('dong')}`); T.out.price = [loc, fer];
    ok(stallBuys({ id: 'yug_dong5', n: 1, st: 'tomb' }, 'dark_0') > 0, '黑市不收');
    // 被認出來
    gotoMap('zhendong', 50, 46); S.ents = S.ents.filter(e => e.k !== 'mon'); give('yug_dong6'); s.g.dong = 0; s.seen = {}; YUG_N.SEEN_P = 1; const a = S.ents.find(e => e.k === 'npc' && !yugOpen(e) && !childIs(e) && e.st !== 's'); [a.x, a.y] = [P.x + 1, P.y]; T.clock(11); a.st = 'n'; yugTown(); ok(yugG('dong') === 1, '帶進鎮沒被認出來'); yugTown(); ok(yugG('dong') === 1, '一天認了兩次'); YUG_N.SEEN_P = .4;
    // 鋪子與說話
    const shop = Object.values(DEF).filter(d => d.shop && !d.rf && SHOPS[d.shop] && !SHOPS[d.shop].fence && !SHOPS[d.shop].dark && !yugOpen({ def: d.id })), hum = { k: 'npc', def: shop.find(d => raceOf({ def: d.id }) === 'human').id }, mao = { k: 'npc', def: hum.def, race: 'maomin' }, yan = { k: 'npc', def: hum.def, race: 'yanhuo' };
    const no = (e) => /不賣|壁上住的/.test(canTrade(e)); s.g.dong = 2; ok(!no(hum) && no(mao) && !no(yan), '嫌隙二：各族不對'); s.g.dong = 3; ok(no(hum) && no(mao) && !no(yan), '嫌隙三：各族不對'); s.g.dong = 4; ok(no(yan), '嫌隙四：厭火民還賣');
    const mute = S.ents.filter(e => e.k === 'npc' && !yugOpen(e) && !childIs(e) && raceOf(e) === 'human').filter(e => /把臉轉開|沒話說|把東西還了/.test(talkLine(e))); ok(mute.length >= 1, '嫌隙四沒人不理你'); s.g.nan = 0; gotoMap('zhaoyao', 60, 40); ok(!no(hum), '東山的嫌隙傳到南山了');
  });
  // 8. 被看見：嫌隙、天亮報官；晚上管事不在
  await run(() => {
    const { ok } = T; newGame(); closePanel(); T.ready(); T.at('nan', 10); const s = yugS(), w0 = lawSt().w; yugGo('nan'); ok(s.rep && yugG('nan') === 1, '白天當著管事的面沒被看見'); ok(mapId() === 'yugnan1', '沒進去 ' + mapId()); yugOut('nan'); yugCaught('nan', S.ents.filter(e => e.def === 'yug_lu').slice(0, 1).concat(S.ents.filter(e => e.k === 'npc')).slice(0, 1)); ok(yugG('nan') === 1, '同一天記了兩次');
    S.t = (Math.floor(S.t / 1440) + 1) * 1440 + 360; dawn(); ok(lawSt().w > w0 && !s.rep, '天亮沒報官'); T.at('nan', 21); ok(!S.ents.some(e => e.def === 'yug_lu'), '晚上管事還在');
  });
  // 9. 換輪：七天後補新的四件、還回去的不再出現；拿完放一般古物
  await run(() => {
    const { ok } = T; newGame(); closePanel(); T.at('hai', 13, 1); const got = new Set(); let c = 0;
    for (let i = 0; i < 3; i++) { yugEnter('hai'); const t = yugSi('hai'), L = Object.values(t.slots).flat(); ok(L.length === 4, '一輪不是四件'); if (i < 2) { for (const it of L) { ok(yugOf(it) && !got.has(it.id), '同一件又出現'); got.add(it.id); yugS().got[it.id] = 1; } } else ok(L.every(it => !yugOf(it) && it.id.startsWith('relic_')), '拿完了還有具名的'); c = t.c; t.gate = 1; yugOut('hai'); yugEnter('hai'); ok(yugSi('hai').c === c && yugSi('hai').gate === 1, '同一輪又重排'); yugOut('hai'); S.t += 7 * 1440; }
    ok(got.size === 8, '兩輪沒放完八件');
  });
  // 10. 心事：東西在手上才開口，還了嫌隙 −2；存讀檔與舊存檔；說明
  await run(() => {
    const { ok } = T; newGame(); closePanel(); T.at('bei', 10); const e = S.ents.find(x => x.def === 'yug_shuang'); e.aff = 20; ok(!htOpen(e), '沒拿就開口'); addItem('yug_bei7', 1, 'tomb', 'rare', 0, null); ok(htOpen(e), '拿了不開口'); yugS().g.bei = 3; HEART.yug_shuang.fn(e); ok(yugG('bei') === 1 && S.yug.ret.yug_bei7, '還了沒消嫌隙');
    const j = JSON.parse(JSON.stringify(S)); ok(j.yug.g.bei === 1, '存不下來'); delete S.yug; npcSync(); yugTown(); ok(yugG('bei') === 0, '舊存檔出錯'); T.at('hai', 13); ok(yugS().si, '舊存檔沒補'); const h = helpPages().find(x => x[0] === '盜墓'); ok(h && /外區四處/.test(h[1]) && /窯外墳場/.test(h[1]), '說明頁沒接上'); ok(Object.keys(TP_DUN).filter(k => k.startsWith('yug_')).length === 4, '地城表沒登記');
    ok(Object.values(YX_B).every(b => !b.duns.some(d => d.startsWith('yug_'))), '遠行榜接了外區的墓');
  });
  const r = await p.evaluate(() => T).catch(() => ({ fail: ['頁面掛了'], out: {} }));
  if (shots) { for (const q of ['bei', 'dong', 'nan', 'hai']) { await p.evaluate((q) => { newGame(); closePanel(); T.ready(); T.at(q, 13); }, q); await p.waitForTimeout(700); await p.screenshot({ path: path.join(shots, `out_${q}.png`) }); } }
  await b.close(); console.log(JSON.stringify(r.out)); const F = r.fail.concat(errs);
  console.log(F.length ? 'FAIL\n' + F.join('\n') : 'grave_out OK'); process.exit(F.length ? 1 : 0);
})();
