// V2-SD 各地的節：開窯日、圍獵、鬼市大開、白虎校閱、驅瘴（日期、擺設、人、休市、只有這天的事與貨、暗路、存讀檔、說明頁）。
// 截圖存 ../../shots/festloc_*.png（git 忽略）。失敗結束碼 1。
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html'), SHOTS = path.resolve(__dirname, '../../shots');
(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const fail = [], out = {};
  // 到某節的場子、某時刻，走幾步讓人聚過來，畫一幀
  const go = (m, x, y, t, steps) => p.evaluate(([m, x, y, t, steps]) => {
    closePanel(); headClose(); S.over = 0; S.arrest = null; P.wanted = 0; P.hp = maxHp(); P.fat = 0; P.sat = 90;
    S.t = t; if (mapId() !== m) gotoMap(m, x, y); P.x = x; P.y = y; P._path = null; S.t = t;
    for (let i = 0; i < steps; i++) { festSync(); endTurn(); }
    P.x = x; P.y = y; festSync(); closePanel(); headClose(); draw(performance.now()); refreshHUD();
  }, [m, x, y, t, steps || 0]);
  const shot = async (n) => { await p.waitForTimeout(250); await p.screenshot({ path: path.join(SHOTS, `festloc_${n}.png`) }); };
  const ev = (f, a) => p.evaluate(f, a);
  const at = (s, d, h) => (s * 30 + d - 1) * 1440 + Math.round(h * 60);

  // 0. 日期與登記
  out.date = await ev(() => {
    const a = (s, d, h) => (s * 30 + d - 1) * 1440 + Math.round(h * 60), r = {};
    r.ky = [flIs('kaiyao', a(0, 8, 10)), flIs('kaiyao', a(0, 9, 10)), flOn('kaiyao', a(0, 8, 3))];
    r.wl = [flIs('weilie', a(2, 19, 10)), flIs('weilie', a(2, 20, 10)), flIs('weilie', a(2, 22, 10)), flIs('weilie', a(2, 23, 10))];
    r.gs = [flOn('guishi', a(1, 10, 21)), flOn('guishi', a(1, 13, 2)), flOn('guishi', a(1, 13, 21)), flOn('guishi', a(1, 10, 12)), flOn('guishi', a(1, 10, 2))];
    r.yr2 = flIs('baihu', a(0, 20, 10) + 120 * 1440);
    r.extra = typeof FEST_EXTRA === 'undefined' ? 'none' : FEST_EXTRA.filter(f => FLX[f.id]).length === FL_IDS.length ? 'ok' : FEST_EXTRA.filter(f => FLX[f.id]).length;
    r.help = helpPages().some(pg => pg[0] === '各地的節') && HELP_GROUP[6].includes('各地的節') && !!HELP_LEAD['各地的節'];
    return r;
  });
  const D = out.date;
  if (D.ky.join() !== 'true,false,false') fail.push('開窯日的日子不對 ' + D.ky);
  if (D.wl.join() !== 'false,true,true,false') fail.push('圍獵的日子不對 ' + D.wl);
  if (D.gs.join() !== 'true,true,false,false,false') fail.push('鬼市大開的夜不對 ' + D.gs);
  if (!D.yr2) fail.push('第二年沒有白虎校閱');
  if (D.extra !== 'none' && D.extra !== 'ok') fail.push('FEST_EXTRA 沒登記齊 ' + D.extra);
  if (!D.help) fail.push('說明頁沒有「各地的節」');

  // 1. 開窯日：擺設、人、休市、日期卡、聚人、搬煤、押注與結算、打聽火候、打造品級、開窯餅
  await go('wild', 80, 7, at(0, 8, 10), 40); await shot('kaiyao_scene');
  let r = await ev(() => {
    const o = {}, ok = [];
    o.deco = OB[K(79, 4)] === O.FL_FIRE && OB[K(85, 5)] === O.FL_COAL && OB[K(71, 5)] === O.FL_STALL;
    o.npc = ['fl_kbet', 'fl_kfire'].every(id => S.ents.some(e => e.def === id));
    o.shut = !isOpen('hy_market', S.t + 300) && isOpen('hy_market', S.t) && isOpen('hy_smith', S.t + 300);
    o.date = $('c-date').textContent.includes('開窯日');
    o.crowd = S.ents.filter(e => e.k === 'npc' && !/^fl_/.test(e.def) && e.y <= 8 && Math.abs(e.x - 80) <= 6).length;
    o.hint = ['FL_FIRE', 'FL_COAL', 'FL_STALL', 'FL_FLAG'].every(n => { const k = [...Array(MW * MH).keys()].find(q => OB[q] === O[n]); return k !== undefined && objHint(k) && objHint(k).act; });
    return o;
  });
  out.kaiyao = r;
  if (!r.deco || !r.npc) fail.push('開窯日沒擺設或沒人 ' + JSON.stringify(r));
  if (!r.shut) fail.push('開窯日天星分號沒早收（或鐵鋪也關了）');
  if (!r.date) fail.push('日期卡沒寫開窯日');
  if (r.crowd < 3) fail.push('鎮民沒聚到窯場 ' + r.crowd);
  if (!r.hint) fail.push('開窯日的物件沒有提示');
  r = await ev(() => {
    const o = {}; P.gold = 200; window.FL_KILN = true;
    // 搬煤：窯幫聲望（沒入會記在 gpend）
    const g0 = (P.gpend && P.gpend.yaobang) || 0; P.x = 84; P.y = 5; interactObj(85, 5);
    o.coal = ((P.gpend && P.gpend.yaobang) || 0) - g0 + (guildRank('yaobang') >= 0 ? 2 : 0);
    o.coal2 = objHint(K(85, 5)).off;
    // 押注
    S.t = (7) * 1440 + 660; const e = S.ents.find(x => x.def === 'fl_kbet'); P.x = e.x + 1; P.y = e.y; UI.interact(e);
    o.btn = HEAD && HEAD.rows()[0].map(b => HB[b.act] ? HB[b.act][0] : '?');
    const gb = P.gold; HEAD.on.fl_bety.call(HEAD); o.paid = gb - P.gold; headClose();
    const f = S.ents.find(x => x.def === 'fl_kfire'); P.x = f.x + 1; P.y = f.y; UI.interact(f); HEAD.on.fl_peek.call(HEAD); o.peek = HEAD.line; headClose();
    S.t = 7 * 1440 + 1030; festSync(); o.won = P.gold - (gb - o.paid - 10); o.done = flS().bet.done;
    delete window.FL_KILN;
    // 打造品級：開窯日最低那一級挪一成二
    const c = { sk: 'duan', input: {}, method: Object.keys(CK.duan.methods)[0] }, st = {}, res = { tier: '中', rareMats: 0, pts: {} }, outId = 'blade_short';
    S.t = 7 * 1440 + 600; const a = craftOdds(c, st, res, null, outId); S.t = 9 * 1440 + 600; const b0 = craftOdds(c, st, res, null, outId);
    o.odds = [a, b0];
    // 開窯餅
    S.t = 7 * 1440 + 600; festSync(); P.x = 72; P.y = 5; interactObj(71, 5); hmEl.querySelector('[data-act="c"][data-arg="0"]').click(); o.cake = countItem('fl_kcake'); closePanel(); headClose();
    return o;
  });
  out.kaiyao2 = r;
  if (r.coal !== 2 || !r.coal2) fail.push('搬煤添柴沒記窯幫聲望或可以重做 ' + r.coal);
  if (r.paid !== 10) fail.push('押注沒收錢');
  if (new Set(r.btn || []).size !== (r.btn || []).length) fail.push('把頭那一圈圖示重複 ' + r.btn);
  if (!/錯不了/.test(r.peek || '')) fail.push('打聽火候沒說 ' + r.peek);
  if (!r.done || r.won !== 14) fail.push('頭一窯沒結算或賠錯 ' + r.won);
  { const [a, b0] = r.odds, lo = (o) => o.white || 0; if (!(lo(a) < lo(b0) - 0.1)) fail.push('開窯日打造品級沒變好 ' + JSON.stringify(r.odds)); }
  if (r.cake !== 1) fail.push('買不到開窯餅');
  await ev(() => { S.fl.bet = null; P.gold = 60; S.t = 7 * 1440 + 600; const e = S.ents.find(x => x.def === 'fl_kbet'); e.x = 76; e.y = 6; P.x = 77; P.y = 6; draw(performance.now()); UI.interact(e); });
  await shot('kaiyao_bet');
  await ev(() => headClose());

  // 2. 圍獵：交獵物、偷、唱名
  await go('wild', 86, 60, at(2, 20, 10), 6); await shot('weilie_scene');
  r = await ev(() => {
    const o = {}; o.deco = OB[K(86, 58)] === O.FL_SCALE && OB[K(89, 57)] === O.FL_GAME;
    o.npc = ['fl_hj', 'fl_h1', 'fl_h2', 'fl_h3'].every(id => S.ents.some(e => e.def === id));
    addItem('meat', 10); addItem('beast_meat', 2);
    const e = S.ents.find(x => x.def === 'fl_hj'); P.x = e.x + 1; P.y = e.y; UI.interact(e);
    o.btn = HEAD.rows()[0].map(b => HB[b.act] ? HB[b.act][0] : '?'); HEAD.on.fl_hgive.call(HEAD); headClose();
    o.me = flHunt().me;
    // 偷：沒人看見的情況（把旁人都挪開）
    const keep = S.ents.filter(x => x.k === 'npc'); const pos = keep.map(x => [x.x, x.y]); keep.forEach(x => { x.x = 2; x.y = 2; });
    P.x = 89; P.y = 58; interactObj(89, 57); hmEl.querySelector('[data-act="c"][data-arg="0"]').click(); closePanel(); headClose();
    keep.forEach((x, i) => { x.x = pos[i][0]; x.y = pos[i][1]; });
    o.stole = flHunt().me - o.me; o.hint = objHint(K(89, 57)).st;
    // 第三天傍晚唱名
    S.t = (60 + 21) * 1440 + 1090; const b0 = countItem('bow') + countItem('fl_trapmap') + countItem('trap'); festSync();
    o.done = flHunt().done; o.prize = countItem('bow') + countItem('fl_trapmap') + countItem('trap') - b0; o.rank = flHuntRank().findIndex(x => x.me);
    return o;
  });
  out.weilie = r;
  if (!r.deco || !r.npc) fail.push('圍獵沒擺設或沒人');
  if (r.me !== 10 * 8 + 2 * 15) fail.push('交獵物斤兩不對 ' + r.me);
  if (r.stole !== 10) fail.push('偷獵物沒充數 ' + r.stole);
  if (!r.done || r.rank > 2 || r.prize < 1) fail.push('唱名沒給獎 ' + JSON.stringify(r));
  // 被看見就除名
  r = await ev(() => {
    S.fl.hunt = { y: flYear(S.t), me: 5, lost: [0, 0, 0] }; S.t = (60 + 20) * 1440 + 600; delete S.fl.did.fl_steal; festSync();
    const w = S.ents.find(x => x.def === 'fl_h3'); w.x = 89; w.y = 59; w.st = 'n'; P.x = 90; P.y = 58; const sp0 = spotted; spotted = () => [w];
    try { interactObj(89, 57); hmEl.querySelector('[data-act="c"][data-arg="0"]').click(); } finally { spotted = sp0; }
    closePanel(); headClose(); return { out: flHunt().out };
  });
  if (!r.out) fail.push('偷獵物被看見沒除名');
  await ev(() => { S.fl.hunt = null; P.wanted = 0; S.arrest = null; closePanel(); const e = S.ents.find(x => x.def === 'fl_hj'); P.x = e.x + 1; P.y = e.y; addItem('meat', 2); UI.interact(e); });
  await shot('weilie_give');
  await ev(() => headClose());

  // 3. 鬼市大開：擺設、蒙面商人、黑水折扣、來路不明的刀、突查加緊、店早收
  await go('guandao', 26, 58, at(1, 10, 21), 4); await shot('guishi_scene');
  r = await ev(() => {
    const o = {}; o.deco = FLX.guishi.deco.filter(([x, y, ob]) => OB[K(x, y)] === ob).length;
    o.npc = S.ents.filter(e => /^fl_gm/.test(e.def)).length;
    o.shut = !isOpen('dy_market', (30 + 9) * 1440 + 1100) && isOpen('dy_market', (30 + 9) * 1440 + 1000);
    P.gold = 500; const e = S.ents.find(x => /^fl_gm/.test(x.def)); P.x = e.x; P.y = e.y - 1; if (!passable(P.x, P.y)) { P.x = e.x - 1; P.y = e.y; }
    UI.interact(e); o.btn = HEAD.rows()[0].map(b => HB[b.act] ? HB[b.act][0] : '?'); HEAD.on.fl_gmbuy.call(HEAD);
    const i = FL_GM.findIndex(g => g[3]), g0 = P.gold; hmEl.querySelector(`[data-act="c"][data-arg="${i}"]`).click(); closePanel();
    o.paid = g0 - P.gold; o.mark = P.inv.some(it => it.id === FL_GM[i][0] && it.st);
    o.hsP = (() => { const E = evS(), h0 = E.in; E.in = 'hs'; const v = flGmPrice(100); E.in = h0; return v; })();
    // 三夜裡，總有幾夜多出來的突查
    let n = 0; for (let k = 0; k < 200; k++) if (flRaidAt(k) !== null) n++; o.raid = n;
    return o;
  });
  out.guishi = r;
  if (r.deco < 5 || r.npc !== 2) fail.push('鬼市沒加攤子或沒蒙面商人 ' + JSON.stringify(r));
  if (!r.shut) fail.push('關市沒早收');
  if (!(r.paid > 0)) fail.push('跟蒙面商人買不到東西');
  if (!r.mark) fail.push('來路不明的兵器沒帶記號');
  if (r.hsP !== 80) fail.push('黑水盟沒打折 ' + r.hsP);
  if (r.raid < 50 || r.raid > 90) fail.push('突查加緊的機率不像三成五 ' + r.raid);
  await ev(() => { const e = S.ents.find(x => /^fl_gm/.test(x.def)); UI.interact(e); HEAD.on.fl_gmbuy.call(HEAD); });
  await shot('guishi_buy');
  await ev(() => { closePanel(); headClose(); });

  // 4. 白虎校閱：列陣、聚人、休市、圍觀（見聞）、點卯、東口關不查
  await go('zhenxi', 33, 26, at(0, 20, 9), 30); await shot('baihu_scene');
  r = await ev(() => {
    const o = {}; o.deco = FLX.baihu.deco.filter(([x, y, ob]) => OB[K(x, y)] === ob).length;
    o.npc = S.ents.filter(e => /^fl_b/.test(e.def)).length;
    o.shut = !isOpen('zx_market') && isOpen('zx_market', S.t + 240);
    o.crowd = S.ents.filter(e => e.k === 'npc' && !/^fl_/.test(e.def) && Math.abs(e.x - FLX.baihu.crowd[0]) <= 4 && Math.abs(e.y - FLX.baihu.crowd[1]) <= 4).length;
    P.x = 33; P.y = 23; const cx0 = (S.codex || []).length; interactObj(32, 23); o.lore = (S.codex || []).includes('c_bh_review') && S.codex.length === cx0 + 1;
    const e = S.ents.find(x => x.def === 'fl_bhoff'); P.x = e.x + 1; P.y = e.y; UI.interact(e); o.noRoll = HEAD.rows()[0].find(b => b.act === 'fl_roll').dis; headClose();
    milS().wr = 0; S.t = 19 * 1440 + 600; UI.interact(e); const g0 = P.gold; HEAD.on.fl_roll.call(HEAD); o.pay = P.gold - g0; headClose();
    o.gate = (() => { P.wanted = 1; const r0 = zxLawGate(); P.wanted = 0; return r0; })();
    milS().wr = -1;
    return o;
  });
  out.baihu = r;
  if (r.deco < 7 || r.npc !== 9) fail.push('校閱沒擺設或沒列陣 ' + JSON.stringify(r));
  if (!r.shut) fail.push('校閱時城裡的店沒休市');
  if (r.crowd < 3) fail.push('鎮民沒聚到校場邊 ' + r.crowd);
  if (!r.lore) fail.push('圍觀沒記見聞');
  if (!r.noRoll || !(r.pay >= 8)) fail.push('點卯不對 ' + JSON.stringify(r));
  if (r.gate !== false) fail.push('校閱那天東口關照查');
  await ev(() => { closePanel(); P.x = 33; P.y = 24; S.t = 19 * 1440 + 560; festSync(); interactObj(32, 23); });   // 圍觀的跑條收尾那一刻
  await ev(() => { closePanel(); const e = S.ents.find(x => x.def === 'fl_bhoff'); P.x = e.x + 1; P.y = e.y; UI.interact(e); });
  await shot('baihu_roll');
  await ev(() => headClose());

  // 5. 驅瘴：擺設、聚人、早收、採蠱草、交蠱草、香囊、瘴氣減半、摘門口的蠱草
  await go('zhangze', 56, 14, at(1, 5, 10), 30); await shot('quzhang_scene');
  r = await ev(() => {
    const o = {}; o.deco = FLX.quzhang.deco.filter(([x, y, ob]) => OB[K(x, y)] === ob).length;
    o.npc = S.ents.some(e => e.def === 'fl_zwu');
    o.shut = !isOpen('zz16_0', S.t + 180) && isOpen('zz16_0', S.t);
    o.crowd = S.ents.filter(e => e.k === 'npc' && !/^fl_/.test(e.def) && Math.abs(e.x - 57) <= 4 && Math.abs(e.y - 16) <= 4).length;
    const g = FLX.quzhang.deco.find(d => d[2] === O.FL_GUBUSH && OB[K(d[0], d[1])] === O.FL_GUBUSH); P.x = g[0] + 1; P.y = g[1]; interactObj(g[0], g[1]); o.gu = countItem('fl_gucao');
    const e = S.ents.find(x => x.def === 'fl_zwu'); P.x = e.x + 1; P.y = e.y; UI.interact(e); const g0 = P.gold; HEAD.on.fl_zgive.call(HEAD); o.give = [P.gold - g0, countItem('fl_gucao')]; headClose();
    P.gold += 50; P.x = 53; P.y = 12; interactObj(52, 12); hmEl.querySelector('[data-act="c"][data-arg="0"]').click(); closePanel(); o.sachet = countItem('fl_sachet');
    // 瘴氣：在柵外同一處待一步，驅瘴那天（帶香囊）比平常少
    const step = (t) => { S.t = t; P.x = 56; P.y = 30; P.eq.head = null; const z = mzSt(); z.p = 0; z.ward = 0; z.off = 0; miasmaTick({}); return mzSt().p; };
    const sp = sickCatch; sickCatch = () => true;
    try { o.mz = [step((30 + 4) * 1440 + 600), step((30 + 6) * 1440 + 600)]; takeItems('fl_sachet', 1); o.mz.push(step((30 + 6) * 1440 + 600)); }
    finally { sickCatch = sp; }
    S.t = (30 + 4) * 1440 + 600; festSync();
    P.x = 52; P.y = 6; interactObj(51, 6); hmEl.querySelector('[data-act="c"][data-arg="0"]').click(); closePanel(); o.stolen = countItem('fl_gucao');
    return o;
  });
  out.quzhang = r;
  if (r.deco < 10 || !r.npc) fail.push('驅瘴沒擺設或沒老巫 ' + JSON.stringify(r));
  if (!r.shut) fail.push('村口雜貨沒早收');
  if (r.crowd < 2) fail.push('村民沒聚到村口 ' + r.crowd);
  if (r.gu !== 2 || r.give[0] !== 6 || r.give[1] !== 0) fail.push('採蠱草或交蠱草不對 ' + JSON.stringify(r));
  if (r.sachet !== 1) fail.push('買不到避瘴香囊');
  { const [a, b0, c] = r.mz; if (!(a > 0 && Math.abs(a - b0 * 0.5) < 1e-9 && Math.abs(b0 - c * 0.75) < 1e-9)) fail.push('瘴氣沒減半或香囊沒作用 ' + r.mz); }
  if (r.stolen !== 1) fail.push('摘門口的蠱草沒拿到');
  await ev(() => { P.x = 41; P.y = 9; closePanel(); headClose(); S.t = (30 + 4) * 1440 + 600; festSync(); draw(performance.now()); });
  await ev(() => { addItem('fl_gucao', 4); const e = S.ents.find(x => x.def === 'fl_zwu'); P.x = e.x - 1; P.y = e.y; draw(performance.now()); UI.interact(e); });
  await shot('quzhang_give');
  await ev(() => headClose());

  // 6. 節過了擺設收掉、地上原本的東西回來；存讀檔
  r = await ev(() => {
    S.t = (30 + 5) * 1440 + 600; festSync(); const o = {};
    o.gone = !FLX.quzhang.deco.some(([x, y, ob]) => OB[K(x, y)] === ob) && OB[K(50, 5)] === O.ZZ_AIRACK && !S.ents.some(e => e.def === 'fl_zwu');
    save(); const raw = localStorage.getItem(SAVE_KEY); loadState(raw); o.kept = !!S.fl && S.fl.did && typeof S.fl.pk === 'object';
    S.fl = undefined; o.fresh = !!flS().did;
    return o;
  });
  if (!r.gone) fail.push('節過了擺設沒收掉或沒還原');
  if (!r.kept || !r.fresh) fail.push('存讀檔不對');

  const e2 = errs.filter(e => !/favicon|ERR_FILE_NOT_FOUND/.test(e));
  if (e2.length) fail.push('console 錯誤：' + e2.slice(0, 3).join(' / '));
  console.log(JSON.stringify(out, null, 1).slice(0, 3000));
  console.log(fail.length ? '失敗：\n' + fail.join('\n') : 'festloc 全部通過');
  await b.close(); process.exit(fail.length ? 1 : 0);
})();
