// 第 42 批 2F 深入與回來（deep.js）：
// 一、每座地城：洞口那一句（進去是〈名字〉（險度））；第 1 層往下的樓梯那一句（再往下是第 2 層…），數字照 kbLeft，暗的才提光；最底層不出；收穫、重傷那半句
// 二、說一次：回程卷軸（生命低於一半）、休息房；過了就不再說
// 三、回到鎮上：空手、滿載、帶傷、清了各一，撞到人那一句；清了的傳聞與人緣同一輪只一次；帶重傷大夫頭上亮記號、訊息列說在哪
// 四、DP_TALK：每個鎮的人都在那張圖上、四種都有、五個字內的名字、30 字內、同圖不重複
// 五、實走：真的按鍵走到窯口、進去、走到往下的樓梯旁看提示列；回鎮撞柳三娘。截圖存 SHOTS_2F（沒給就 /tmp/v2deep）
const { mk } = require('./keylib');
const fs = require('fs');
const OUT = process.env.SHOTS_2F || '/tmp/v2deep'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  process.env.SHOTS = '0';
  const T = mk('deep', OUT), ok = T.ok; T.limit(900);
  const p = await T.open();
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (n) => { await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/${n}.jpg`, type: 'jpeg', quality: 72 }); };
  const calm = () => ev(() => { SHL_TIME.weatherHere = () => 'clear'; window.CHAT_RNG = () => 0; if (PANEL) closePanel(); headClose(); S.over = null; S.arrest = null; P.hp = maxHp(); P.sat = 90; P.fat = 0; P.wanted = 0; P.wounds = []; });
  await calm();

  // 一、每座地城
  const ENTER = { yug_bei: "yugEnter('bei')", yug_dong: "yugEnter('dong')", yug_nan: "yugEnter('nan')", yug_hai: "yugEnter('hai')", guyao: 'dunEnter()', tomb: 'tombEnter(1)', jiku: 'jkEnter()', rift: 'rkEnter()', bsxd: 'bsxdEnter(1)', bsxz: 'bsxzEnter()', dsxsd: 'sdEnter()', dsxsf: 'sfEnter()',
    nsatz: 'nsaTzEnter(1)', nsald: 'nsaLdEnter()', nsbwb: "nsbEnter('wb')", nsbcu: "nsbEnter('cu')", klxd: 'klxdEnter()', klxnest: 'klxnEnter()', hwxt: 'hwxTEnter()', hwxw: 'hwwEnter()',
    dyrelic: "dyEnter(dynSpawn('relic', {}) || dySites().find(s => s.kind === 'relic'))", dyruin: "dyEnter(dynSpawn('ruin', {}) || dySites().find(s => s.kind === 'ruin'))" };
  const duns = await ev(() => Object.keys(TP_DUN));
  for (const id of duns) {
    await calm();
    const r = await ev(([id, enter]) => {
      const D = TP_DUN[id], o = { id, floors: D.floors };
      try {
        addItem('bread', 3); addItem('pot_hp', 2);
        gotoMap(D.map, ...(D.at || [GATE_X, TOWN[3] + 10])); S.ents = S.ents.filter(e => e.k !== 'mon');
        (0, eval)(enter); S.ents = S.ents.filter(e => e.k !== 'mon');
        const L = kbLeft(), want = `吃的 ${dpH(L.food)}`;
        if (D.floors > 1) {
          if (id === 'dsxsd') mapSet(K(...sdGateAt(1).door), O.DYDN);   // 第一道石門要先過守關的神像才推得開
          let at = null; for (let k = 0; k < MW * MH && !at; k++) if (DP_DN.includes(OB[k])) at = [k % MW, (k / MW) | 0];
          o.stair = !!at;
          if (at) { P.x = at[0]; P.y = at[1]; DP_MEMO = ['', '']; const h = hintText(); o.h1 = h.slice(h.indexOf('再往下'));
            o.ok1 = h.includes(`再往下是第 2 層（${TP_RISK_N[tpRisk(id)]}）`) && h.includes(want) && h.includes(`傷藥 ${L.med} 份`) && h.includes('光') === D.dark; }
          gotoMap(D.maps[D.floors - 1], P.x, P.y); for (let k = 0; k < MW * MH; k++) if (DP_DN.includes(OB[k])) { P.x = k % MW; P.y = (k / MW) | 0; break; }
          DP_MEMO = ['', '']; o.bottom = !hintText().includes('再往下');
        }
        gotoMap(D.map, 1, 1); const a = D.at;
        o.at = a;
        if (a) { const n = DIRS.map(([dx, dy]) => [a[0] + dx, a[1] + dy]).find(([x, y]) => passable(x, y)) || a; P.x = n[0]; P.y = n[1]; DP_MEMO = ['', ''];
          const h = hintText(); o.h0 = h.slice(h.indexOf('進去是')); o.ok0 = h.includes(`進去是${D.n}（${TP_RISK_N[tpRisk(id)]}）`) && h.includes(want); }
      } catch (e) { o.err = e.message + e.stack.split('\n')[1]; }
      return o;
    }, [id, ENTER[id]]);
    ok(!r.err && r.ok0 && (r.floors === 1 || (r.stair && r.ok1 && r.bottom)), `地城 ${id}（${r.floors} 層）：洞口「${r.h0}」${r.floors > 1 ? `；樓梯「${r.h1}」；最底層不出 ${r.bottom}` : ''} ${r.err || ''}`);
  }
  // 收穫與重傷那半句、不暗的不提光
  await calm();
  const stake = await ev(() => {
    gotoMap('wild', GATE_X, TOWN[3] + 12); UI.refresh(); addItem('ore_fe', 3); P.wounds = [{ k: 'cut', s: 2, t: S.t, by: '', b: 0 }];
    const s = dpStake(TP_DUN.jiku), s2 = dpStake(TP_DUN.nsald); P.wounds = [];
    return { s, s2, v: tpHaulVal() };
  });
  ok(stake.v > 0 && stake.s.includes(`收穫值 ${stake.v} 兩`) && stake.s.includes('你身上有重傷') && /解毒/.test(stake.s), '賭注：收穫、重傷、有毒的提解毒「' + stake.s + '」');
  ok(!/光/.test(stake.s2) && !/解毒/.test(stake.s2), '熔道是亮的、沒毒：不提光、不提解毒「' + stake.s2 + '」');

  // 二、說一次
  await calm();
  const once = await ev(() => {
    const o = {}; delete S.flags.dpScroll; delete S.flags.dpRest;
    gotoMap('wild', ...GY_MOUTH); dunEnter(); S.ents = S.ents.filter(e => e.k !== 'mon'); addItem('scroll_back', 1); addItem('lantern', 1); addItem('veg_oil', 3);
    UI.refresh(); DP_MEMO = ['', '']; o.a = !hintText().includes('回程卷軸');
    P.hp = Math.floor(maxHp() * 0.3); UI.refresh(); DP_MEMO = ['', '']; o.b = hintText().includes('回程卷軸') && !!S.flags.dpScroll;
    S.t += DP.ONCE + 1; UI.refresh(); DP_MEMO = ['', '']; o.c = !hintText().includes('回程卷軸');
    P.hp = maxHp(); UI.refresh(); P.hp = 5; UI.refresh(); DP_MEMO = ['', '']; o.d = !hintText().includes('回程卷軸');
    P.hp = maxHp();
    // 休息房：古窯兩層哪一層有
    let f = [1, 2].find(f => dunLayout(f).rest);
    if (f) { if (f === 2) dunStairs(2); const F = dunLayout(f), bx = DOX + F.rest[0] * DCW, by = DOY + F.rest[1] * DCH_; P.x = bx + 2; P.y = by + 3; o.inRest = dunInRest(); }
    else { const R0 = dunInRest; dunInRest = () => true; o.inRest = 'stub'; setTimeout(() => {}, 0); UI.refresh(); DP_MEMO = ['', '']; o.e = hintText().includes('這間能歇'); dunInRest = R0; }
    if (f) { UI.refresh(); DP_MEMO = ['', '']; o.e = hintText().includes('這間能歇'); }
    S.t += DP.ONCE + 1; UI.refresh(); DP_MEMO = ['', '']; o.f = !hintText().includes('這間能歇');
    return o;
  });
  ok(once.a && once.b && once.c && once.d, '回程卷軸：生命夠時不說、低於一半說一次、一小時後收起、再低也不再說 ' + JSON.stringify(once));
  ok(once.inRest && once.e && once.f, '休息房：走進去說一次、過了不再說 ' + JSON.stringify(once));

  // 三、回到鎮上
  await calm();
  const back = await ev(() => {
    const o = {}, out = () => { gotoMap('wild', GATE_X, TOWN[3] - 3); UI.refresh(); delete S.trip; P.x = GATE_X; P.y = TOWN[3] + 12; UI.refresh(); }, home = () => { P.x = GATE_X; P.y = TOWN[3] - 3; UI.refresh(); };
    const liu = () => S.ents.find(e => e.def === 'np_liu'), say = () => { const e = liu(); e.st = 'n'; P.x = e.x; P.y = e.y + 1; interactPanel(e); const l = HEAD && HEAD.line; headClose(); P.x = GATE_X; P.y = TOWN[3] - 3; return l; };
    const B0 = TP_DUN.guyao.boss;
    // 空手
    out(); S.trip.kills = 2; S.trip.t0 = S.t - 300; home(); o.e = [S.dp.back && S.dp.back.k, say(), say(), say()]; o.teach = Object.values(TEACH).some(T => T.say === o.e[1]); if (o.teach) o.e.splice(1, 1);
    // 滿載
    out(); for (let i = 0; i < 200 && tpHaulVal() < DP.RICH; i++) addItem('ore_fe', 3); S.trip.t0 = S.t - 300; home(); o.r = [S.dp.back && S.dp.back.k, say()];
    // 帶傷（重傷：大夫的記號）
    out(); S.trip.kills = 1; S.trip.t0 = S.t - 300; P.wounds = [{ k: 'bone', s: 2, t: S.t, by: '', b: 0 }]; const n0 = S.log.length; home();
    const doc = S.ents.find(e => e.def === 'np_baizhu'); o.w = [S.dp.back && S.dp.back.k, say(), doc && doc._mk && doc._mk.c, S.log.slice(n0).map(l => l.t).find(t => t.includes('白朮'))]; P.wounds = [];
    // 清了
    TP_DUN.guyao.boss = () => true; const h0 = S.npc.heard.length, f0 = fvState('huiyao').v;
    out(); S.trip.dun = { guyao: 2 }; S.trip.t0 = S.t - 300; home(); o.c = [S.dp.back && S.dp.back.k, say(), S.npc.heard.length - h0, fvState('huiyao').v - f0, (S.npc.heard[S.npc.heard.length - 1] || {}).text];
    out(); S.trip.dun = { guyao: 2 }; S.trip.t0 = S.t - 300; home(); o.c2 = [S.npc.heard.length - h0, fvState('huiyao').v - f0];
    TP_DUN.guyao.boss = B0;
    // 隔天不說；別張圖不說
    out(); S.trip.kills = 2; S.trip.t0 = S.t - 300; home(); S.dp.back.d = day() - 1; o.next = say() !== DP_TALK.wild.np_liu.e;
    // 存讀檔與舊存檔
    const raw = serialize(); loadState(raw); o.save = !!S.dp && !!S.dp.clr.guyao !== undefined; delete S.dp; o.old = !!dpS().clr;
    return o;
  });
  const W = await ev(() => DP_TALK.wild.np_liu);
  ok(back.e[0] === 'e' && back.e[1] === W.e && back.e[2] !== W.e, `空手回來：柳三娘說空手那句（新手教的那段${back.teach ? '先講、這次不算' : '沒出'}）、下一次撞照常 ` + JSON.stringify(back.e));
  ok(back.r[0] === 'r' && back.r[1] === W.r, '滿載回來 ' + JSON.stringify(back.r));
  ok(back.w[0] === 'w' && back.w[1] === W.w && back.w[2] === 'dpdoc' && !!back.w[3], '帶重傷回來：那句、白朮頭上亮記號、訊息列說在哪 ' + JSON.stringify(back.w));
  ok(back.c[0] === 'c' && back.c[1] === W.c.replace('{dun}', '亂葬古窯') && back.c[2] === 1 && back.c[3] === 1 && /亂葬古窯/.test(back.c[4]), '清了古窯：那句說得出名字、一條傳聞、人緣 +1 ' + JSON.stringify(back.c));
  ok(back.c2[0] === 1 && back.c2[1] === 1, '同一輪再清一次回來：傳聞、人緣不再加 ' + JSON.stringify(back.c2));
  ok(back.next && back.old, '隔天不說；舊存檔沒有 S.dp 照讀');

  // 四、DP_TALK
  await calm();
  const tk = await ev(() => {
    const bad = [], cnt = {};
    for (const m in DP_TALK) {
      gotoMap(m, 2, 2); const seen = new Set(), ids = Object.keys(DP_TALK[m]);
      if (ids.length < 3 || ids.length > 5) bad.push(m + ' 人數 ' + ids.length);
      for (const id of ids) {
        const e = S.ents.find(x => x.def === id); if (!e) { bad.push(m + ' 沒有 ' + id); continue; }
        if (lnKid(e)) bad.push(id + ' 是小孩');
        for (const k of ['e', 'r', 'w', 'c']) { const s = DP_TALK[m][id][k]; if (!s) { bad.push(id + ' 缺 ' + k); continue; }
          const t = s.replace('{dun}', '沉淵祭窟'); if (t.length > 30) bad.push(id + ' ' + k + ' 太長 ' + t.length); if (seen.has(t)) bad.push(m + ' 重複 ' + t); seen.add(t);
          if (k === 'c' && !s.includes('{dun}')) bad.push(id + ' 清了那句沒說是哪一座'); }
      }
      cnt[m] = ids.length;
    }
    gotoMap('wild', GATE_X, TOWN[3] - 3); return { bad, cnt };
  });
  ok(!tk.bad.length && Object.keys(tk.cnt).length === 12, `回鎮的話：12 個鎮各 3–5 人、不是小孩、四種都有、30 字內、同圖不重複 ${tk.bad.join('；')}`);

  // 五、實走：灰窯鎮南門外 → 窯口 → 進去 → 往下的樓梯旁；回鎮撞柳三娘
  await calm();
  await ev(() => { gotoMap('wild', GY_MOUTH[0], GY_MOUTH[1] + 4); delete S.flags.dpScroll; S.ents = S.ents.filter(e => e.k !== 'mon' || mdist(e, P) > 20); addItem('lantern', 1); addItem('veg_oil', 2); UI.refresh(); });
  const GM = await ev(() => GY_MOUTH);
  await T.walkTo(GM, true);
  const hb0 = await ev(() => $('hintbar').textContent);
  ok(/^F [^・]+・進去是亂葬古窯（(穩|吃力|凶險)）：/.test(hb0), '實走：走到窯口邊，提示列帶著按鍵與那一句（2J）「' + hb0 + '」');
  await shot('f1mouth');
  await T.press(T.KEY[await ev(() => (GY_MOUTH[0] - P.x) + ',' + (GY_MOUTH[1] - P.y))] || 'ArrowUp');
  const go = p.locator('#onmap .opt:not([disabled])', { hasText: '走進窯口' }).first();
  await go.waitFor({ timeout: 15000 }); await go.click(); await T.idle();
  await p.waitForFunction(() => mapId() === 'guyao1', null, { timeout: 15000 });
  const dn = await ev(() => { S.ents = S.ents.filter(e => e.k !== 'mon'); for (let k = 0; k < MW * MH; k++) if (OB[k] === O.DSTAIR_DN) return [k % MW, (k / MW) | 0]; return null; });
  await T.walkTo(dn, true);
  const hb1 = await ev(() => $('hintbar').textContent);
  ok(/^F [^・]+・再往下是第 2 層（(穩|吃力|凶險)）：光還撐 .*吃的 .*傷藥/.test(hb1), '實走：走到往下的樓梯旁，提示列帶著按鍵與那一句（2J）「' + hb1 + '」');
  await shot('f2stair');
  // 回鎮：在南門外放好這一趟，按鍵走進鎮，撞柳三娘
  await ev(() => { gotoMap('wild', GATE_X, TOWN[3] + 6); S.ents = S.ents.filter(e => e.k !== 'mon'); UI.refresh(); S.trip.t0 = S.t - 600; S.trip.kills = 5; P.wounds = [{ k: 'cut', s: 2, t: S.t, by: '', b: 0 }]; });
  await T.walkTo(await ev(() => [GATE_X, TOWN[3] - 2]));
  const bk = await ev(() => ({ k: S.dp.back && S.dp.back.k, log: S.log.slice(-4).map(l => l.t).join('｜') }));
  ok(bk.k === 'w' && /白朮/.test(bk.log), '實走：帶重傷走進南門，訊息列說大夫在哪「' + bk.log + '」');
  await shot('f3back');
  for (let i = 0; i < 6 && !await ev(() => !!HEAD); i++) {   // 人會走動：每次照他現在站的那一格
    const liu = await ev(() => { const e = S.ents.find(e => e.def === 'np_liu'); e.st = 'n'; return [e.x, e.y]; });
    await T.walkTo(liu, true);
    const dir = await ev(() => { const e = S.ents.find(e => e.def === 'np_liu'); return (e.x - P.x) + ',' + (e.y - P.y); });
    if (T.KEY[dir]) await T.press(T.KEY[dir]);
  }
  await p.waitForFunction(() => !!HEAD, null, { timeout: 15000 }).catch(() => {});
  const line = await ev(() => HEAD && HEAD.line);
  ok(line === W.w, '實走：撞柳三娘，她照這一趟說「' + line + '」');
  await shot('f4liu');
  await T.esc();

  ok(!T.errs.length, '沒有頁面錯誤 ' + T.errs.slice(0, 3).join(' | '));
  await T.close();
  console.log(T.fail ? `FAIL deep：${T.fail} 項` : `deep 全過（${T.checks} 項）`);
  process.exit(T.fail ? 1 : 0);
})().catch(e => { console.log('FAIL 例外 ' + e.stack); process.exit(1); });
