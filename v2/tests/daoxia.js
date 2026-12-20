// 第 42 批 2D 倒下（daoxia.js）：
// 一、在哪醒：每張圖（含地城、室內）都有著落；每個醒來的地方站得住、走得出去、在鎮裡、這個鎮治得了傷
// 二、每個大區倒一次（野外、地城裡各一）：醒在那一區的鎮、收穫留成行囊、帶出門的與穿著的不動、帶一處重傷（灰窯原與古窯是輕傷，2J）、醒來那一句
// 三、行囊：撿回（手上有同一種）、過期、地城換輪挪到入口、地城沒了挪到洞口外、第二次倒下、存讀檔、追蹤那一列
// 四、不適用：開局前 3 天、身上有案、鬥坑、切磋木人、比武、沉船灣的潮
// 五、倒下的畫面寫著收穫會留下
// 六、實走：真的按鍵被打倒、看倒下畫面、醒來、照箭頭走回去撿。截圖存 SHOTS_2D（沒給就 /tmp/v2daoxia）
const { mk } = require('./keylib');
const fs = require('fs');
const OUT = process.env.SHOTS_2D || '/tmp/v2daoxia'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  process.env.SHOTS = '0';
  const T = mk('daoxia', OUT), ok = T.ok; T.limit(900);
  const p = await T.open();
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (n) => { await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/${n}.jpg`, type: 'jpeg', quality: 70 }); };
  await ev(() => {
    SHL_TIME.weatherHere = () => 'clear';
    window.dxCalm = () => { if (PANEL) closePanel(); headClose(); S.over = null; S.arrest = null; P.hp = maxHp(); P.sat = 90; P.fat = 0; P.wanted = 0; P.wounds = []; P.bleed = P.poison = 0; };
    // 這張圖上離中心最近、不在鎮裡的一格空地
    window.dxField = (m) => { gotoMap(m, 1, 1); let best = null, bd = 1e9;
      for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) { const d = Math.abs(x - MW / 2) + Math.abs(y - MH / 2); if (d >= bd || !passable(x, y) || OB[K(x, y)] || entAt(x, y)) continue; P.x = x; P.y = y; if (tpHome()) continue; best = [x, y]; bd = d; }
      P.x = best[0]; P.y = best[1]; S.ents = S.ents.filter(e => e.k !== 'mon'); return best; };
    window.dxDie = (cause) => { P.hp = 1; playerDie(cause || '測試的豺狼'); if (PANEL) closePanel(); revive(); };
    window.dxLog = (n0) => S.log.slice(S.log.indexOf(n0) + 1).map(l => l.t).join('｜');
    S.t = 10 * 1440 + 600; dxCalm();
  });

  // 一、每張圖都有著落；每個醒來的地方
  const w = await ev(() => {
    const keys = new Set(), bad = [];
    for (const m in MAPS) { const o = { cause: '測試', day: 9 }; const a = dxWake(o), k = DX_MAP[dxOut(m)]; if (!a || !k) bad.push(m); else keys.add(k); }
    const at = [];
    for (const k in DX_AT) {
      const A = DX_AT[k]; gotoMap(A.m, A.at[0], A.at[1]);
      const pass = passable(A.at[0], A.at[1]) && !OB[K(A.at[0], A.at[1])], home = tpHome(), doc = S.ents.some(e => WN_DOC.includes(e.def)), by = !!DEF[A.by];
      const seen = new Uint8Array(MW * MH), q = [K(A.at[0], A.at[1])]; seen[q[0]] = 1;
      for (let h = 0; h < q.length; h++) { const c = q[h]; for (const d of DIRS) { const nx = c % MW + d[0], ny = ((c / MW) | 0) + d[1], nk = K(nx, ny); if (inb(nx, ny) && !seen[nk] && (passable(nx, ny) || OB[nk] === O.DOOR)) { seen[nk] = 1; q.push(nk); } } }
      if (!(pass && home && doc && by && q.length > 300)) at.push([k, pass, home, doc, by, q.length]);
    }
    return { bad, keys: [...keys].sort(), at, n: Object.keys(MAPS).length };
  });
  ok(!w.bad.length && w.keys.length === Object.keys(await ev(() => DX_AT)).length, `每張圖（${w.n} 張）倒下都有著落，用到每個醒來的鎮 ` + JSON.stringify(w));
  ok(!w.at.length, '每個醒來的地方站得住、在鎮裡、這個鎮治得了傷、走得出去 ' + JSON.stringify(w.at));

  // 二、每個大區倒一次：野外、地城
  const ENTER = { guyao: 'dunEnter()', nsald: 'nsaLdEnter()', bsxd: 'bsxdEnter(1)', dsxsf: 'sfEnter()', klxnest: 'klxnEnter()', hwxt: 'hwxTEnter()', tomb: 'tombEnter(1)' };
  const CASES = [['wild', 'huiyao'], ['guandao', 'duyin'], ['zhangze', 'zhenxi'], ['ganyuan', 'qingqiu'], ['yanzhou', 'zhennan'], ['danhu', 'zhenbei'], ['fusang', 'zhendong'], ['sanwei', 'kunlun'], ['qigong', 'qigong'], ['sanshen', 'sanshen'],
    ['@guyao', 'huiyao'], ['@nsald', 'zhennan'], ['@bsxd', 'zhenbei'], ['@dsxsf', 'zhendong'], ['@klxnest', 'kunlun'], ['@hwxt', 'qigong']];
  for (const [where, key] of CASES) {
    const r = await ev(([where, key, enter]) => {
      dxCalm(); delete S.dxbag; const o = {};
      try {
        if (where[0] === '@') { const D = TP_DUN[where.slice(1)]; gotoMap(D.map, ...D.at); (0, eval)(enter); S.ents = S.ents.filter(e => e.k !== 'mon'); } else dxField(where);
        P.inv = P.inv.filter(i => i.id !== 'ore_fe' && i.id !== 'saber'); UI.refresh();
        addItem('ore_fe', 3); addItem('saber', 1); equip('saber'); o.trip = !!S.trip; const at = [mapId(), P.x, P.y], n0 = S.log[S.log.length - 1];
        dxDie('測試的豺狼');
        const b = S.dxbag, A = DX_AT[key];
        o.wake = mapId() === A.m && P.x === A.at[0] && P.y === A.at[1];
        o.bag = !!b && b.m === at[0] && Math.abs(b.x - at[1]) + Math.abs(b.y - at[2]) <= 2 && b.items.length === 1 && b.items[0].id === 'ore_fe' && b.items[0].n === 3;
        o.inv = countItem('ore_fe') === 0 && countItem('saber') === 1 && P.eq.main === 'saber';
        o.wn = WN.EASY_MAPS.includes(at[0]) ? wnList().length === 1 && !wnBad() : wnBad(); const L = dxLog(n0); o.line = /醒來。/.test(L) && L.includes(DEF[A.by].n) && /留在了.+3 天內回去撿得回來/.test(L) && /帶出門的東西都還在/.test(L) && !/身上的東西都還在/.test(L);
        o.dun = where[0] !== '@' || (b && b.d === where.slice(1));
        if (!(o.wake && o.bag && o.line)) o.L = L;
      } catch (e) { o.err = e.message + e.stack.split('\n')[1]; }
      return o;
    }, [where, key, ENTER[where.slice(1)]]);
    ok(!r.err && r.trip && r.wake && r.bag && r.inv && r.wn && r.line && r.dun, `倒在${where}：醒在 ${key}、收穫留成行囊、刀還在手上、帶傷（灰窯原與古窯輕、別處重）、醒來那一句 ` + JSON.stringify(r));
  }

  // 三、行囊：撿回（手上有同一種）、存讀檔、追蹤那一列、第二次倒下、過期
  const bag = await ev(() => {
    dxCalm(); delete S.dxbag; const o = {};
    gotoMap('wild', GATE_X, TOWN[3] - 3); P.inv = P.inv.filter(i => i.id !== 'ore_fe'); addItem('ore_fe', 5); UI.refresh();   // 鎮上帶出門的 5 份
    const f = dxField('wild'); UI.refresh(); addItem('ore_fe', 2); addItem('herb_zx', 1);
    dxDie();
    const b = S.dxbag; o.made = !!b && countItem('ore_fe') === 5 && b.items.reduce((s, r) => s + r.n, 0) === 3;
    o.lead = gdNow().some(x => x.k === 'ldxbag' && x.text === '撿回行囊' && /剩 [23] 天/.test(x.go.n)) && trkOn('ldxbag');
    // 存讀檔：行囊還在，回到那張圖擺在地上
    const s0 = JSON.stringify(S.dxbag); loadState(serialize()); o.save = JSON.stringify(S.dxbag) === s0;
    gotoMap('wild', b.x, b.y - 1); if (entAt(b.x, b.y - 1) || !passable(b.x, b.y - 1)) { P.x = b.x - 1; P.y = b.y; }
    o.placed = OB[K(b.x, b.y)] === O.DX_BAG; const h = objHint(K(b.x, b.y)); o.hint = !!h && h.act === '撿回行囊' && /還有 \d 天/.test(h.st);
    const n0 = S.log[S.log.length - 1]; tryMove(b.x - P.x, b.y - P.y);
    o.pick = !S.dxbag && countItem('ore_fe') === 7 && countItem('herb_zx') >= 1 && OB[K(b.x, b.y)] === 0 && /找回了遺落的行囊/.test(dxLog(n0));
    o.leadGone = !gdNow().some(x => x.k === 'ldxbag');
    // 第二次倒下：舊的那只沒了、說一句
    dxCalm(); dxField('wild'); UI.refresh(); addItem('wood', 2); dxDie(); const b1 = S.dxbag;
    dxCalm(); dxField('fuzhao'); UI.refresh(); addItem('herb_zx', 2); const n1 = S.log[S.log.length - 1]; dxDie();
    o.second = S.dxbag && S.dxbag.m === 'fuzhao' && S.dxbag !== b1 && /上一回留在.+這下沒人回去撿了/.test(dxLog(n1));
    // 過期：人不在場，下一次畫面更新就說
    const n2 = S.log[S.log.length - 1]; S.t += 3 * 1440; UI.refresh();
    o.expire = !S.dxbag && /過了 3 天，回去也找不到了/.test(dxLog(n2));
    // 收穫是空的：只說後半句
    dxCalm(); dxField('wild'); UI.refresh(); S.trip.kills = 1; const n3 = S.log[S.log.length - 1]; dxDie();
    o.empty = !S.dxbag && /帶出門的東西都還在/.test(dxLog(n3)) && !/留在了/.test(dxLog(n3));
    return o;
  });
  ok(bag.made && bag.lead, '鎮上帶的 5 份不動、行囊裡 3 份；「眼下」多一列「撿回行囊・剩 N 天」勾著 ' + JSON.stringify(bag));
  ok(bag.save && bag.placed && bag.hint, '存讀檔行囊還在、回到那張圖擺在地上、提示列寫撿回行囊與天數 ' + JSON.stringify(bag));
  ok(bag.pick && bag.leadGone, '撞上去撿回全部（跟手上同一種疊在一起）、那一列消掉 ' + JSON.stringify(bag));
  ok(bag.second && bag.expire && bag.empty, '第二次倒下舊的沒了、過了 3 天收掉並說一句、收穫是空的只說帶出門的還在 ' + JSON.stringify(bag));

  // 地城換輪：挪到那一層的入口；地城沒了：挪到洞口外面
  const cyc = await ev(() => {
    const o = {};
    dxCalm(); delete S.dxbag; gotoMap('wild', ...GY_MOUTH); dunEnter(); S.ents = S.ents.filter(e => e.k !== 'mon');
    let s = null; for (let y = 2; y < MH - 2 && !s; y++) for (let x = 2; x < MW - 2 && !s; x++) if (passable(x, y) && !OB[K(x, y)] && Math.abs(x - P.x) + Math.abs(y - P.y) > 12) s = [x, y];
    P.x = s[0]; P.y = s[1]; UI.refresh(); addItem('bone_dust', 2); dxDie();
    const b = S.dxbag; o.in = !!b && b.m === 'guyao1' && b.d === 'guyao';
    S.t += 1440; dxCalm(); gotoMap('wild', ...GY_MOUTH); const n0 = S.log[S.log.length - 1]; dunEnter();
    o.moved = S.dxbag.c === tpCyc(1) && Math.abs(S.dxbag.x - P.x) + Math.abs(S.dxbag.y - P.y) <= 3 && OB[K(S.dxbag.x, S.dxbag.y)] === O.DX_BAG && /換了一輪.+入口/.test(dxLog(n0));
    o.go = dxGo(S.dxbag).x === S.dxbag.x;   // 同一層：指行囊
    gotoMap('wild', GATE_X, TOWN[3] + 10); const g = dxGo(S.dxbag); o.goOut = g.m === 'wild' && g.x === GY_MOUTH[0] && g.y === GY_MOUTH[1];   // 在外面：指洞口
    // 灰窯原的遺跡沒了：行囊挪到洞口外面
    dxCalm(); delete S.dxbag; const site = dynSpawn('relic', {}) || dySites().find(q => q.kind === 'relic'); gotoMap('wild', GATE_X, TOWN[3] + 10); dyEnter(site); S.ents = S.ents.filter(e => e.k !== 'mon');
    UI.refresh(); addItem('bone_relic', 1); dxDie(); const b2 = S.dxbag; o.dy = !!b2 && b2.d === 'dyrelic';
    S.dyn.sites = S.dyn.sites.filter(q => q.id !== site.id); const n1 = S.log[S.log.length - 1]; UI.refresh();
    o.dyOut = !!S.dxbag && S.dxbag.m === 'wild' && !S.dxbag.d && /沒了，你的行囊被沖到了洞口外面/.test(dxLog(n1));
    return o;
  });
  ok(cyc.in && cyc.moved && cyc.go && cyc.goOut, '亂葬古窯換了一輪：行囊挪到那一層的入口邊、說一句；人在外面指洞口 ' + JSON.stringify(cyc));
  ok(cyc.dy && cyc.dyOut, '灰窯原的遺跡沒了：行囊挪到洞口外面 ' + JSON.stringify(cyc));

  // 四、不適用的
  const ex = await ev(() => {
    const o = {}, clean = () => !S.dxbag && !wnList().length;
    // 開局前 3 天
    dxCalm(); delete S.dxbag; const t0 = S.t; S.t = 1 * 1440 + 600; dxField('wild'); UI.refresh(); addItem('ore_fe', 2); const c0 = countItem('ore_fe'); let n = S.log[S.log.length - 1]; dxDie();
    o.early = clean() && countItem('ore_fe') === c0 && /身上的東西都還在/.test(dxLog(n)); S.t = t0;
    // 身上有案：抬進牢
    dxCalm(); delete S.dxbag; dxField('zhangze'); UI.refresh(); addItem('ore_fe', 2); Object.assign(lawSt(), { w: 25, charges: ['assault'] }); P.wanted = 2; P.hp = 1; playerDie('測試'); if (PANEL) closePanel(); revive();
    o.wanted = !S.dxbag && !wnList().length && /牢/.test(S.log.slice(-6).map(l => l.t).join()); if (PANEL) closePanel(); S.arrest = null; Object.assign(lawSt(), { w: 0, charges: [], case: null }); P.wanted = 0;
    // 鬥坑：抬回灰窯廟
    dxCalm(); delete S.dxbag; dxField('guandao'); UI.refresh(); addItem('ore_fe', 2); n = S.log[S.log.length - 1]; dxDie('坑王（鬥坑）');
    o.pit = clean() && mapId() === 'wild' && P.x === TEMPLE_POS[0] && P.y === TEMPLE_POS[1] && /身上的東西都還在/.test(dxLog(n));
    // 切磋木人（奇肱）：倒下也不留、不帶傷
    dxCalm(); delete S.dxbag; dxField('qigong'); UI.refresh(); addItem('ore_fe', 2);
    const e = spawnFoe('qg_spar', P.x + 1, P.y); e.qgSpar = 1; FOE.qg_spar.dmg = [999, 999]; FOE.qg_spar.heavy = [999, 999];
    for (let i = 0; i < 40 && !S.over; i++) { P.hp = 1; e.cd = 0; foeAct(e); }
    o.sparOver = !!S.over; if (PANEL) closePanel(); if (S.over) revive(); o.spar = clean(); FOE.qg_spar.dmg = [3, 5]; FOE.qg_spar.heavy = [8, 10];
    // 比武大會：倒下不算倒下
    dxCalm(); delete S.dxbag; dxField('wild'); UI.refresh(); addItem('ore_fe', 1); S.tourn = S.tourn || {}; S.tourn.chalF = { on: 1, kind: 'chal' };
    P.hp = 0; playerDie('對手'); o.tourn = !S.over && !S.tourn.chalF && !S.dxbag && P.hp >= 1;
    // 沉船灣的潮：被沖回灘上，不是倒下
    dxCalm(); delete S.dxbag; gotoMap('zhaoyao', ...NSB_WB_AT); nsbEnter('wb'); UI.refresh(); addItem('hs2_pearl', 2); nsbWash();
    o.tide = !S.over && !S.dxbag && mapId() === 'zhaoyao';
    return o;
  });
  ok(ex.early, '開局前 3 天：不留行囊、不帶傷 ' + JSON.stringify(ex));
  ok(ex.wanted, '身上有案：抬進牢、不留行囊 ' + JSON.stringify(ex));
  ok(ex.pit, '鬥坑：照舊抬回灰窯廟、不留行囊、不帶傷 ' + JSON.stringify(ex));
  ok(ex.sparOver && ex.spar, '切磋木人打倒你：不留行囊、不帶傷 ' + JSON.stringify(ex));
  ok(ex.tourn && ex.tide, '比武大會、沉船灣的潮：都不算倒下 ' + JSON.stringify(ex));

  // 六、實走：灰窯原南邊，被野狼真的打倒
  await ev(() => { dxCalm(); delete S.dxbag; delete S.trip; P.inv = P.inv.filter(i => !['ore_fe', 'hide', 'hs2_pearl', 'bone_dust', 'bone_relic', 'herb_zx', 'wood'].includes(i.id)); P.gold = 40; S.t = 13 * 1440 + 600; gotoMap('wild', GATE_X, TOWN[3] + 6); S.ents = S.ents.filter(e => e.k !== 'mon'); UI.refresh(); });
  const GX = await ev(() => GATE_X), TY = await ev(() => TOWN[3]);
  ok(await T.walkTo([GX, TY + 14]), '走出南門');
  await ev(() => { addItem('ore_fe', 3); addItem('hide', 2); P.hp = 6; const e = spawnFoe('wolf', P.x + 1, P.y); e.aw = 1; e.st = 'h'; UI.refresh(); });
  for (let i = 0; i < 40 && !await ev(() => !!S.over); i++) { await p.keyboard.press('ArrowRight'); await T.idle(); if (await ev(() => !S.over && !S.ents.some(e => e.mon === 'wolf' && !e.dead))) await ev(() => { const e = spawnFoe('wolf', P.x + 1, P.y); e.aw = 1; P.hp = 4; }); }
  await p.waitForFunction(() => !!PANEL && /倒下/.test(panelEl.textContent), null, { timeout: 30000 });
  const dn = await ev(() => panelEl.textContent);
  ok(/會留在這裡/.test(dn) && /3 天內回來撿得回去/.test(dn) && /帶出門的東西都還在/.test(dn) && /輕傷/.test(dn) && /窯神廟/.test(dn), '倒下的畫面寫著收穫會留在這裡、帶出門的都還在、會帶傷 ' + dn.slice(0, 200));
  await shot('d1death');
  await p.locator('#panel .opt', { hasText: '睜開眼睛' }).click();
  await p.waitForFunction(() => !PANEL && !S.over);
  const wk = await ev(() => ({ m: mapId(), x: P.x, y: P.y, log: S.log.slice(-8).map(l => l.t).join('｜'), bag: S.dxbag && [S.dxbag.x, S.dxbag.y], lead: $('gnow') ? $('gnow').textContent : '' }));
  ok(wk.m === 'wild' && /窯神廟醒來/.test(wk.log) && /留在了/.test(wk.log) && wk.bag && /撿回行囊/.test(wk.lead), '醒在窯神廟、說了行囊留在哪、「眼下」有撿回行囊 ' + JSON.stringify(wk));
  await shot('d2wake');
  await ev(() => { P.hp = maxHp(); P.wounds = []; S.ents = S.ents.filter(e => e.k !== 'mon'); });
  ok(await T.walkTo(wk.bag, 1), '照箭頭往行囊走');
  await shot('d3arrow');
  ok(await T.bumpObj(wk.bag), '撞上行囊');
  const got = await ev(() => ({ bag: !!S.dxbag, ore: countItem('ore_fe'), log: S.log.slice(-3).map(l => l.t).join('｜') }));
  ok(!got.bag && got.ore === 3 && /找回了遺落的行囊/.test(got.log), '撿回行囊 ' + JSON.stringify(got));
  await shot('d4pick');

  ok(!T.errs.length, '沒有錯誤 ' + T.errs.slice(0, 3).join(' | '));
  await T.close();
  console.log(T.fail ? `FAIL daoxia：${T.fail} 項` : `daoxia 全過（${T.checks} 項）`);
  process.exit(T.fail ? 1 : 0);
})().catch(e => { console.log('FAIL 例外 ' + e.stack); process.exit(1); });
