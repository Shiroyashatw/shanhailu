// V2-B8 內容接線：外區探查、大會與大事件、官道的魚、首領掉的料、殘頁、竹箭、獠牙、鴉衛見聞、直達船。用法：node v2/tests/link50.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path'), SHOT = process.argv[2];
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  if (errs.length) console.log('LOAD', errs);
  const ev = async (f, a) => { const r = await p.evaluate(f, a); (r.f || []).forEach(m => fail.push(m)); return r; };
  const shot = async (n) => { if (SHOT) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(SHOT, n + '.jpg'), type: 'jpeg', quality: 80 }); } };
  await p.evaluate(() => {
    SHL_TIME.weatherHere = () => 'clear';
    window.fresh = () => { newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); };
    // 站到地點裡一格城外的空地
    window.stand = (nm) => { const a = AREAS.find(a => a[0] === nm); if (!a) return null; S.ents = S.ents.filter(e => e.k !== 'mon');
      for (let y = a[2] - a[4]; y <= a[2] + a[4]; y++) for (let x = a[1] - a[3]; x <= a[1] + a[3]; x++) if (areaAt(x, y) === a && !inTown(x, y) && passable(x, y) && !OB[K(x, y)] && !entAt(x, y)) { P.x = x; P.y = y; return a; } return null; };
  });

  // 1. 探查：十九張圖各三到六處、每處真的翻得到、隔七天；沒東西的地方不花時間
  const r1 = await ev(() => {
    const f = [], ok = (c, m) => { if (!c) f.push(m); }, n = {}; fresh(); S.t = 5 * 1440 + 600; window.JW_FORCE = { hit: true };
    for (const m in VH_SPOTS) {
      gotoMap(m, ...MAPS[m].entry); let k = 0, cx = 0, empty = 0;
      for (const nm in VH_SPOTS[m]) {
        const V = VH_SPOTS[m][nm]; S.t = 5 * 1440 + 600; P.fat = 0; if (!stand(nm)) { f.push(`${m} ${nm} 站不進去`); continue; }
        for (const id in V[1]) if (!ITEMS[id]) f.push(`${nm} 沒有物品 ${id}`); if (V[3]) { cx++; ok(SHL_LORE.CODEX[V[3]], `${nm} 沒有見聞 ${V[3]}`); }
        const id = Object.keys(V[1])[0], c0 = id ? countItem(id) : 0, g0 = P.gold, t0 = S.t;
        ok(jwWhy() === '', `${nm} 按不下去 ${jwWhy()}`);
        // 路過的東西會打斷：清掉再按
        for (let i = 0; i < 9 && !vhDone(); i++) { S.ents = S.ents.filter(e => e.k !== 'mon'); S.t = t0; jwExplore(); }
        ok(S.t === t0 + 60 && P.gold >= g0 + V[2] && (!id || countItem(id) === c0 + V[1][id]) && (!V[3] || S.codex.includes(V[3])), `${nm} 沒翻到東西 ${lastLog()}`); if (P.gold > g0 || id) k++;
        const t1 = S.t, f1 = P.fat, g1 = P.gold; jwExplore(); ok(S.t === t1 && P.fat === f1 && P.gold === g1, `${nm} 同一天翻得到兩次`);
        S.t += 7 * 1440; S.ents = S.ents.filter(e => e.k !== 'mon'); ok(jwWhy() === '', `${nm} 七天後還不行 ${jwWhy()}`);
      }
      for (const a of AREAS) if (!VH_SPOTS[m][a[0]] && stand(a[0])) { const t = S.t, q = P.fat; jwExplore(); empty++; ok(S.t === t && P.fat === q && /沒什麼好翻/.test(lastLog()), `${m} ${a[0]} 沒東西還花時間 ${lastLog()}`); }
      n[m] = `${k}/${empty}`; ok(k >= 3 && k <= 6, `${m} 只有 ${k} 處`); ok(cx >= 1, m + ' 沒有見聞');
    }
    ok(Object.keys(VH_SPOTS).length === 19, '不是十九張圖'); delete window.JW_FORCE;
    const J = JSON.stringify(S.jw.vh); loadState(serialize()); ok(JSON.stringify(S.jw.vh) === J, '讀檔後忘了翻過哪裡');
    delete S.jw.vh; gotoMap('danhu', ...MAPS.danhu.entry); stand('冰牆下'); ok(jwWhy() === '', '舊存檔不能探查'); return { f, n };
  });
  console.log('探查 有東西/沒東西', JSON.stringify(r1.n));

  // 2. 大會：報名期擲大事件，比試那幾天不擲；事件跟大會撞在一起兩邊都走得完
  const r2 = await ev(() => {
    const f = [], ok = (c, m) => { if (!c) f.push(m); }; fresh(); window.EVT_RAND = 1; let c = null;
    for (let i = 0; i < 200 && !(c = tnNow()); i++) { S.t += 1440; tnClock(); } if (!c || !c.D) return { f: ['等不到大會'] };
    const r0 = Object.fromEntries(Object.keys(EVT_DEFS).map(k => [k, EVT_DEFS[k].roll])); let n = 0; for (const k in EVT_DEFS) EVT_DEFS[k].roll = () => { n++; return null; };
    const at = (d) => { S.t = d * 1440 - 1440 + 600; while (day() < d) S.t += 1440; while (day() > d) S.t -= 1440; const X = evtS(); X.cur = null; X.gap = 0; n = 0; evtDay(day()); return n; }, out = [];
    for (let d = c.D - TN.notice; d <= tnDuelEnd(c); d++) { const k = at(d), st = tnStage(c); out.push(st[0] + k); ok(st === 'notice' ? k > 0 : k === 0, `${st} 第 ${d} 日擲了 ${k} 次`); }
    for (const k in r0) EVT_DEFS[k].roll = r0[k]; window.EVT_RAND = 0; return { f, out: out.join(' ') };
  });
  console.log('大會每天', r2.out);

  // 3. 官道釣得到溪石斑、溪蝦；別的河沒有；魚譜每一格都寫哪裡釣、不說名字
  await ev(() => {
    const f = [], ok = (c, m) => { if (!c) f.push(m); }; fresh(); gotoMap('guandao', 70, 40); S.ents = S.ents.filter(e => e.k !== 'mon'); addItem('rod_bamboo', 1);
    const can = (h) => { S.t = 3 * 1440 + h * 60; const s = {}; for (let i = 0; i < 400; i++) s[fishPick({ k: 1 }, 'worm')] = 1; return s; };
    const e = can(6), n = can(23), d = can(14); ok(e.xsb_shiban && !d.xsb_shiban, '官道清早的溪石斑不對 ' + Object.keys(e)); ok(n.xsb_xia && !d.xsb_xia, '官道夜裡的溪蝦不對 ' + Object.keys(n));
    gotoMap('wild', 83, 50); ok(!can(6).xsb_shiban && !can(23).xsb_xia, '灰窯的河也釣得到');
    for (const id of XT_ALL) ok(VH_FISH[id] && !VH_FISH[id].includes(ITEMS[id].n), id + ' 沒寫哪裡釣或說破了名字');
    facPanel('fish'); ok((panelEl.innerHTML + GTIP.join()).includes(VH_FISH.xsb_shiban), '魚譜沒寫去哪釣'); return { f };
  });
  if (SHOT) { await p.evaluate(() => { const i = XT_ALL.indexOf('xsb_shiban'); [...document.querySelectorAll('#panel .xlbk .gc')][i].dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); }); }
  await shot('4_fishbook');

  // 4. 首領掉的料：四樣各有一條做法，真的做得出來；雪膽、瘴夜蘭當藥料；畢方羽畫火符
  await ev(() => {
    const f = [], ok = (c, m) => { if (!c) f.push(m); }; fresh(); const st0 = craftStation; craftStation = (c) => Object.assign(st0(c), { why: '', fee: 0, slots: 9, cap: 99 });
    const make = (sk, place, id, out) => { const c = craftNew(sk, place), n0 = P.inv.filter(i => i.id === out).reduce((a, i) => a + i.n, 0); for (let i = 0; i < 40; i++) { const R = CK[sk].recipes.find(r => r.id === id); for (const m of [R.mats, R.items || {}]) for (const k in m) if (countItem(k) < 9) addItem(k, 9); if (!craftFill(c, id)) break; const q = craftPlan(c); if (q.why.length) { f.push(id + ' ' + q.why.join()); return; } craftMake(c); if (PANEL) { PANEL.locked = 0; closePanel(); } if (P.inv.filter(i => i.id === out).reduce((a, i) => a + i.n, 0) > n0) return; } f.push(id + ' 做不出 ' + out + ' ' + lastLog()); };
    for (const [id, pl] of [['vh_qiu', 'zb_armor'], ['vh_gufu', 'zb_armor'], ['vh_shoujia', 'kl_smith']]) {
      P.gold = 500; ok(craftTeachable({ sk: 'duan', place: pl }).some(R => R.id === 'p_' + id), id + ' 當地學不到'); ok(!craftTeachable({ sk: 'duan', place: 'hy_smith' }).some(R => R.id === 'p_' + id), id + ' 灰窯也教');
      learned().push('p_' + id); make('duan', pl, 'p_' + id, id); }
    const w0 = armorVal(); addItem('vh_shoujia', 1); equip('vh_shoujia'); addItem('vh_gufu', 1); equip('vh_gufu'); ok(armorVal() > w0 && xxSum('gd') >= 8 && xxSum('dod') >= 3, '穿上沒有效果');
    addItem('klx_plume', 1); takeItems('wood', countItem('wood')); ok(!vhFletch() && countItem('klx_plume') === 1, '沒柴也做箭'); addItem('wood', 2); const a0 = countItem('gy2_pierce'); ok(itemActs(P.inv.find(i => i.id === 'klx_plume')).some(a => a[0] === 'vh_fletch') && vhFletch() && countItem('gy2_pierce') === a0 + 20 && !countItem('klx_plume'), '長翎做不出箭');
    addItem(CK.fu.leads.mo.item || 'ink', 9); make('fu', 'hy_shrine', 'r_vh_bifang', 'ex_fu_fire');
    const y = (inp, lead, m) => craftMisses('yao', CK.yao.recipes.find(r => r.id === (lead === 'honey' ? 'r_zhang' : 'r_wen')), craftCompute('yao', inp, lead, m), inp); ok(!y({ yg_bing: 2 }, 'water', 'wen').length, '雪膽配不出清瘟散 ' + y({ yg_bing: 2 }, 'water', 'wen')); ok(!y({ yg_lan: 1 }, 'honey', 'wu').length, '瘴夜蘭配不出祛瘴丸 ' + y({ yg_lan: 1 }, 'honey', 'wu'));

    // 5. 殘頁：不到三張不行，三張一張古方，三次三張不重複；學會以後做得出來
    P.learned = []; ok(!craftRecipes('duan').some(R => /p_gu/.test(R.id)), '沒讀就看得到古樣'); addItem('gu_page', 2); ok(!vhStudy() && countItem('gu_page') === 2, '兩張也讀得成'); addItem('gu_page', 7);
    for (let i = 1; i <= 3; i++) ok(vhStudy() && learned().filter(x => VH_GU[x]).length === i && countItem('gu_page') === 9 - 3 * i, `第 ${i} 次研讀不對`); addItem('gu_page', 3); ok(!vhStudy() && !itemActs({ id: 'gu_page', n: 3 }).some(a => a[0] === 'vh_study'), '都會了還讀');
    P.prof.yao.lv = 60; make('duan', 'hy_smith', 'p_gu_huanshou', 'gu_huanshou'); make('duan', 'hy_smith', 'p_gu_yulin', 'gu_yulin'); make('yao', 'hy_apoth', 'r_gu_hun', 'r_gu_hun');
    P.hp = 5; useItem(P.inv.findIndex(i => i.id === 'r_gu_hun')); ok(P.hp > 60, '還魂湯沒用 ' + P.hp); craftStation = st0; ok(!XAM_RARE.includes('jigu'), '貨郎還賣機骨胚'); return { f };
  });

  // 6. 竹箭、獠牙、說明、見聞、直達船
  await ev(() => {
    const f = [], ok = (c, m) => { if (!c) f.push(m); }; fresh(); addItem('bow', 1); equip('bow'); addItem('ds_arrow', 5); addItem('s3_arrow', 1); ok(ITEMS.ds_arrow.t === 'tool', '竹箭還是貨物');
    gotoMap('wild', 83, 50); S.ents = S.ents.filter(e => e.k !== 'mon'); const e = spawnFoe('wolf', P.x + 3, P.y); e.hp = 9999; P.hp = 9999; const h0 = hitOn, m = []; hitOn = function (x, o) { m.push((o && o.mult) || 1); return h0.apply(this, arguments); };
    playerShoot(e); ok(countItem('ds_arrow') === 5 && countItem('s3_arrow') === 0, '先用了竹箭'); for (let i = 0; i < 20 && countItem('ds_arrow') === 5; i++) playerShoot(e); hitOn = h0; ok(countItem('ds_arrow') === 4, '竹箭射不出去');
    for (let i = 0; i < 30; i++) { P.hp = 9999; addItem('ds_arrow', 1); const v = VH_ARW; playerShoot(e); ok(!VH_ARW && !v, '竹箭的記號沒清'); }
    // 狼：走遠一格一格量察覺得到的最遠距離
    const far = (mon) => { S.ents = S.ents.filter(x => x.k !== 'mon'); let b = 0; const l0 = los; los = () => true; for (let d = 1; d < 20; d++) if (notices({ k: 'mon', mon, x: P.x + d, y: P.y })) b = d; los = l0; return b; };
    S.t = 3 * 1440 + 720; const a = far('wolf'), z = far('boar'); addItem('bk_fang', 1); const b2 = far('wolf'); ok(a > 3 && b2 === Math.max(1, Math.floor(a / 2)) && far('boar') === z, `獠牙 狼 ${a}→${b2} 豬 ${z}→${far('boar')}`);
    for (const id of ['nsb_dscale', 'nsb_xiang']) ok(ITEMS[id].desc.startsWith('老人家說') && SHL_DATA.ITEMS[id].desc === ITEMS[id].desc, id + ' 說明沒改');
    // 見聞：線人、老礦工真的講得到
    S.codex = []; const mk = mkNpc(DEF.yc_crow); mk.id = 'yc_crow'; mk.x = P.x + 1; mk.y = P.y; S.ents.push(mk); for (let i = 0; i < 80; i++) { UI.interact(mk); headClose(); } ok(S.codex.includes('c_crow') && S.codex.includes('c_chiya'), '線人沒講鴉衛 ' + S.codex);
    const mi = S.ents.find(x => x.def === 'np_miner'); for (let i = 0; i < 600; i++) { mi.talkDay = 0; talkLine(mi); } ok(S.codex.includes('c_geo'), '老礦工沒講山海圖');
    // 直達船：沒去過沒有，去過才有
    ok(!ferryLeg('he', 'ss'), '沒去過就有直達船'); S.maps = Object.assign({}, S.maps, { sanshen: {} }); const L = ferryLeg('he', 'ss'); ok(L && L.fare === 100 && L.hours === 20, '直達票價不對 ' + JSON.stringify(L)); delete S.maps.sanshen;
    return { f, far: [a, b2] };
  });
  if (SHOT) {
    await p.evaluate(() => { fresh(); S.t = 5 * 1440 + 600; gotoMap('danhu', ...MAPS.danhu.entry); stand('冰湖漁場'); window.JW_FORCE = { hit: true }; refreshHUD(); jwExplore(); delete window.JW_FORCE; }); await shot('1_explore');
    await p.evaluate(() => { P.x = MAPS.danhu.entry[0]; stand('單狐') || stand('冰部營帳'); jwExplore(); refreshHUD(); }); await shot('2_explore_empty');
    await p.evaluate(() => { addItem('gu_page', 3); addItem('klx_plume', 1); addItem('vh_qiu', 1); addItem('vh_gufu', 1); addItem('vh_shoujia', 1); addItem('gu_huanshou', 1); addItem('gu_yulin', 1); addItem('r_gu_hun', 1); addItem('ds_arrow', 9); invPanel(); PANEL.sel = invKey(P.inv.find(i => i.id === 'gu_page')); renderPanel(); }); await shot('3_study');
    await p.evaluate(() => { PANEL.sel = invKey(P.inv.find(i => i.id === 'vh_qiu')); renderPanel(); }); await shot('5_new_gear');
  }
  console.log('ERRS', errs); fail.push(...errs);
  if (fail.length) { console.log('FAIL', JSON.stringify(fail, null, 1)); process.exitCode = 1; } else console.log('link50 ok');
  await b.close();
})();
