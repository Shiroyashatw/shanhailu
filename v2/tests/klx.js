// V2-UE 崑崙丘的兩座地城：帝之下都（五層、紅霧一層重一級、清明台、開明獸開門、陸吾兩種結局、不死樹葉、木牌委託）、
// 鴟巢穴（繩梯的風、俯衝與岩凹、亮東西堆、鴟王、烏七的委託與卷筒）；新怪打十回合不出 NaN；存讀檔；截圖
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOTS = process.env.SHOTS || '/tmp/claude-0/s/256272881378/scratchpad/ue';
(async () => {
  require('fs').mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (n) => { await ev(() => { closePanel(); headClose(); if (!outdoors()) dunSee(); draw(performance.now()); refreshHUD(); }); await p.waitForTimeout(200); await p.screenshot({ path: path.join(SHOTS, n + '.png') }); };
  await ev(() => {
    window.T = {
      fail: [], out: {},
      ok(c, m) { if (!c) T.fail.push(m); },
      rest() { S.over = null; S.arrest = null; P.fat = 0; P.sat = 100; P.thirst = 0; P.hp = maxHp(); },
      peace() { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; },
      pick(s) { const i = HEAD && HEAD.opts ? HEAD.opts.findIndex(o => o.label.includes(s)) : -1; if (i < 0) return false; headDo('c', i); return true; },
      kill(e) { for (let i = 0; i < 400 && !e.dead; i++) { e.x = P.x + 1; e.y = P.y; P.hp = 9999; P.next = 0; e.hp = Math.min(e.hp, 1); playerAttack(e); } return e.dead; },
      mons: () => S.ents.filter(e => e.k === 'mon' && !e.dead)
    };
  });

  // 1. 入口：崑崙丘口後的青銅門；聲望不夠進不去，夠了進得去
  await ev(() => {
    const { ok, rest } = T; closePanel(); rest(); S.t = 3 * 1440 + 600; SHL_TIME._force({ wx: 'clear' });
    gotoMap('kunlun', 30, 21); T.peace();
    ok(OB[K(27, 19)] === O.KLX_DOOR && OB[K(28, 19)] === O.WIDE, '丘口後沒有青銅門');
    ok(findPath(null, KL_ENTRY[0], KL_ENTRY[1], 27, 20, 60000), '從東口走不到青銅門');
    ok(!klxGateOk(), '聲望不夠也能進');
    const i0 = UI.info; let said = ''; UI.info = (t, x) => { said = t + x; }; P.x = 27; P.y = 20; interactObj(27, 19); UI.info = i0; ok(/破曉聲望/.test(said), '門沒說要什麼才能進'); headClose(); closePanel();
    facRep('dawn', 10, '測試'); ok(klxGateOk(), '聲望夠了還是進不去');
  });
  await ev(() => { P.x = 29; P.y = 20; T.peace(); });
  await shot('klx_dun_door');
  // 2. 下都：五層、清明台、紅霧一層重一級、視野、木牌、霧引
  await ev(() => {
    const { ok, rest } = T; rest(); P.x = 27; P.y = 20; interactObj(27, 19); ok(T.pick('推門進去'), '門沒有「推門進去」');
    ok(mapId() === 'klxd1' && OB[K(P.x, P.y)] === O.KLX_UP, '沒進到第一層 ' + mapId());
    ok(S.cont && Object.keys(S.cont).length > 0, '第一層沒有箱子');
    const L = []; for (let f = 1; f <= 5; f++) { const F = klxdLayout(f); L.push(!!F.rest, !!F.tag); ok(F.rest && OB.length, `第 ${f} 層沒有清明台`); }
    // 走得到：入口到清明台、木牌、往下的階
    const F1 = klxdLayout(1), [ux, uy] = cellXY(F1.up), [rx, ry] = cellXY(F1.rest), dn = cellXY(F1.down);
    ok(findPath(null, ux, uy, rx, ry, 60000) && findPath(null, ux, uy, dn[0], dn[1], 60000), '第一層走不到清明台或往下的階');
    // 紅霧：第一層侵蝕慢、清明台上不漲
    T.peace(); const c0 = P.corrupt || 0; klSt().cor = 0; rest(); P.x = ux; P.y = uy; for (let i = 0; i < 30; i++) { passTime(1, {}); rest(); }
    const cr1 = (P.corrupt || 0) - c0 + klSt().cor; ok(cr1 > 0, '下都裡紅霧不侵蝕');
    const v1 = lightVal(); P.x = rx; P.y = ry; ok(dunInRest(), '站在清明台上不算清明台'); const cor0 = klSt().cor, cp0 = P.corrupt || 0; for (let i = 0; i < 30; i++) { passTime(1, {}); rest(); }
    ok(klSt().cor === cor0 && (P.corrupt || 0) === cp0, '清明台上侵蝕還在漲'); ok(lightVal() > v1, '清明台上沒有亮一點');
    // 木牌
    const tk = klxdTagK(F1); ok(OB[tk] === O.KLX_TAG, '第一層沒有上一隊的木牌'); P.x = tk % MW - 1; P.y = (tk / MW) | 0; interactObj(tk % MW, (tk / MW) | 0); ok(countItem('klx_tag') === 1 && OB[tk] !== O.KLX_TAG, '撿不到木牌');
    // 往下：走上階、選「下到」
    P.x = dn[0]; P.y = dn[1]; mapStepped(); ok(T.pick('下到'), '往下的階沒有選項'); ok(mapId() === 'klxd2', '沒下到第二層');
    T.out.light = [v1];
    // 侵蝕速度：第二層比第一層快
    T.peace(); klSt().cor = 0; const [x2, y2] = cellXY(klxdLayout(2).up); P.x = x2; P.y = y2; const pc2 = P.corrupt || 0; for (let i = 0; i < 30; i++) { passTime(1, {}); rest(); } ok((P.corrupt || 0) - pc2 + klSt().cor > cr1, '第二層的霧沒比第一層重');
    T.out.light.push(lightVal());
  });
  // 3. 第三層：開明獸守門，倒下才開往下的路；霧裡的怪多一手
  await ev(() => {
    const { ok, rest } = T; rest(); klxdGo(3); ok(mapId() === 'klxd3', '沒到第三層');
    ok(!OB.includes(O.KLX_DN), '第三層開明獸還在就有往下的階');
    const km = T.mons().find(e => e.mon === 'klx_kaiming'); ok(km && km.boss, '第三層沒有開明獸');
    ok(T.mons().some(e => /_klm$/.test(e.mon) && FOE[e.mon].pat.includes('corrupt') && /^霧・/.test(FOE[e.mon].name)), '第三層的怪沒有多一手霧噬');
    T.out.light.push(lightVal());
    window.__km = km;
  });
  await ev(() => { const km = window.__km; P.x = km.x - 2; P.y = km.y; for (const e of T.mons()) if (e !== km) e.dead = 1; km.aw = 0; T.rest(); });
  await shot('klx_dun_kaiming');
  await ev(() => {
    const { ok, rest } = T; const km = window.__km; const inv = km.inv.map(i => i.id); ok(inv.includes('klx_jade'), '開明獸身上沒有下都的玉');
    const r0 = repOf('dawn'); P.x = km.x - 1; P.y = km.y; T.kill(km); rest();
    ok(km.dead && klxdFS(3).open === 1 && OB.includes(O.KLX_DN), '開明獸倒下沒開往下的路'); ok(repOf('dawn') > r0, '開明獸倒下沒有聲望');
  });
  // 4. 第四層：沒有霧引會被推偏；有霧引不會。第五層：陸吾
  await ev(() => {
    const { ok, rest } = T; rest(); klxdGo(4); ok(mapId() === 'klxd4', '沒到第四層'); T.peace();
    const F = klxdLayout(4), [x, y] = cellXY(F.up); P.x = x; P.y = y; window.KLX_FORCE = { shove: 0 }; passTime(1, {}); ok(P.x !== x || P.y !== y, '第四層沒霧引沒被推偏');
    P.x = x; P.y = y; addItem('wg3_lead', 1); passTime(1, {}); ok(P.x === x && P.y === y, '帶著霧引還被推偏'); window.KLX_FORCE = null;
    T.out.light.push(lightVal());
    klxdGo(5); ok(mapId() === 'klxd5', '沒到第五層');
    const L = klxLuwu(); ok(L && L.klxCalm, '第五層沒有陸吾或牠先動手'); ok(OB.includes(O.KLX_ALTAR), '第五層沒有玉台');
    window.__lu = L;
  });
  await ev(() => { const L = window.__lu; P.x = L.x - 3; P.y = L.y; for (const e of T.mons()) if (e !== L) e.dead = 1; T.rest(); });
  await shot('klx_dun_luwu');
  await ev(() => {
    const { ok, rest } = T; const L = window.__lu; rest();
    // 陸吾不先動手
    const h0 = P.hp; P.x = L.x - 1; P.y = L.y; for (let i = 0; i < 6; i++) { monTurn(L); } ok(P.hp === h0 && L.klxCalm, '陸吾先動手了');
    // 結局一：答三問（身上沒有玉）
    const jade = countItem('klx_jade'); if (jade) takeItems('klx_jade', jade);
    tryMove(1, 0); ok(HEAD && T.pick('答牠三問'), '撞陸吾沒有三問'); ok(T.pick('帝的'), '第一問沒有選項'); ok(T.pick('不是，是牆'), '第二問沒有選項'); ok(T.pick('沒有'), '第三問沒有選項');
    ok(klxS().luwu === 1 && klxS().dun.luwu === 2 && countItem('klx_leaf') === 1 && !klxLuwu(), '答對三問沒得到認可、不死樹葉');
    headClose(); closePanel();
    // 認可：崑崙丘的紅霧淡一級（最西那堵不變）
    const f = klMistF.toString(); T.out.lw = f.length;
    // 不死樹葉：倒下一次
    rest(); P.hp = 1; playerDie('測試'); ok(!S.over && P.hp > 0 && countItem('klx_leaf') === 0, '不死樹葉沒保命'); rest();
  });
  // 結局二：拔刀打倒陸吾（新一輪）；結局三：把玉放回去
  await ev(() => {
    const { ok, rest } = T; rest();
    const d = klxS().dun; d.c = -5; klxdEnter(); ok(mapId() === 'klxd1' && d.luwu === 0 && !(d.st[3] && d.st[3].open), '新一輪沒重排');
    klxdGo(2); klxdGo(3); klxdFS(3).open = 1; klxdGo(4); klxdGo(5);
    let L = klxLuwu(); ok(L && L.klxCalm, '新一輪沒有陸吾'); T.peace(); L.dead = 0;
    addItem('klx_jade', 1); P.x = L.x - 1; P.y = L.y; tryMove(1, 0); ok(T.pick('放回玉台'), '有玉卻不能放回玉台'); headClose(); closePanel();
    ok(klxS().dun.luwu === 2 && klxS().dun.jade === 1 && countItem('klx_leaf') === 1, '放回玉沒得到認可');
    takeItems('klx_leaf', 1);
    // 再一輪：打
    d.c = -6; klxdEnter(); klxdGo(2); klxdGo(3); klxdFS(3).open = 1; klxdGo(4); klxdGo(5); L = klxLuwu(); T.peace(); L.dead = 0;
    P.x = L.x - 1; P.y = L.y; tryMove(1, 0); ok(T.pick('拔刀'), '撞陸吾沒有拔刀'); headClose(); closePanel(); ok(!L.klxCalm && d.luwu === 1, '拔刀後陸吾沒動');
    const inv = L.inv.map(i => i.id); ok(inv.includes('klx_jade') && inv.includes('klx_leaf'), '陸吾身上沒有下都的玉或不死樹葉');
    T.kill(L); rest(); ok(L.dead && d.luwu === 3, '陸吾打不倒');
    // 回程卷軸、走出去
    addItem('scroll_back', 1); dunScroll(); ok(mapId() === 'kunlun' && Math.abs(P.x - 27) <= 1, '回程卷軸沒回到丘口 ' + [mapId(), P.x, P.y]);
  });
  // 5. 校尉的委託：五塊木牌
  await ev(() => {
    const { ok, rest } = T; rest(); T.peace();
    const c = S.ents.find(e => e.def === 'kl_capt'); ok(c, '找不到校尉');
    const o = WK_TALK.flatMap(f => f(c) || []).filter(x => x.act === 'klx_q'); ok(o.length === 1 && /木牌/.test(o[0].label), '校尉沒有木牌的委託 ' + JSON.stringify(o));
    const ctx = {}; WK_ON.klx_q.call(ctx, c); ok(klxQ('tags') && /五個人/.test(ctx.line), '接不到木牌委託');
    const q = klxQ('tags'); addItem('klx_tag', 5 - countItem('klx_tag')); ok(klxQReady(q), '木牌夠了委託還沒好');
    const g0 = P.gold, r0 = repOf('dawn'); WK_ON.klx_q.call(ctx, c); ok(q.status === 'claimed' && P.gold === g0 + 150 && repOf('dawn') > r0 && countItem('klx_tag') === 0, '交木牌沒拿到賞');
  });
  // 6. 鴟巢穴：入口、風、俯衝、岩凹、亮東西、鴟王、委託
  await ev(() => {
    const { ok, rest } = T; rest(); S.t = 10 * 1440 + 600; gotoMap('sanwei', 84, 25); T.peace();
    ok(OB[K(...KLX.nestAt)] === O.KLX_NEST, '東峰腳下沒有鴟巢穴的洞口');
    ok(findPath(null, SW3_ENTRY[0], SW3_ENTRY[1], KLX.nestAt[0], KLX.nestAt[1] + 1, 60000), '從三危入口走不到鴟巢穴');
    const w = S.ents.find(e => e.def === 'sw3_post'); ok(w, '三危沒有烏七');
    if (w) { const ctx = {}; WK_ON.klx_q.call(ctx, w); ok(klxQ('nest') && klxQ('nest').kind === 'klxclear', '烏七沒給鴟巢穴的委託'); }
    P.x = KLX.nestAt[0]; P.y = KLX.nestAt[1] + 1; interactObj(...KLX.nestAt); ok(T.pick('鑽進去'), '洞口沒有選項'); ok(mapId() === 'klxnest', '沒進到鴟巢穴');
    ok(findPath(null, P.x, P.y, 56, 9, 60000), '巢穴底走不到頂');
    ok(T.mons().map(e => e.mon).sort().join() === 'klx_chick,klx_chick,klx_chick,klx_chiwang,klx_marten,klx_marten,sw3_chi,sw3_chi', '巢穴裡的怪不對 ' + T.mons().map(e => e.mon));
  });
  await ev(() => { const k = T.mons().find(e => e.mon === 'klx_chiwang'); P.x = 52; P.y = 7; k.aw = 0; for (const e of T.mons()) if (e !== k && e.mon !== 'klx_chick') e.dead = 1; T.rest(); window.KLX_FORCE = { wind: 'up' }; });
  await shot('klx_nest_boss');
  await ev(() => {
    const { ok, rest } = T; rest(); const alive = T.mons(); T.peace();
    // 風
    P.x = 46; P.y = 67; window.KLX_FORCE = { wind: 'down' }; tryMove(0, -1); ok(P.y === 67, '逆風還爬得上去');
    window.KLX_FORCE = { wind: 'up' }; tryMove(0, -1); ok(P.y === 65, '順風沒有一步兩格 ' + P.y);
    window.KLX_FORCE = null; klxS().nest.n = 0; ok(klxWind() === 'up', '風一開始不是往上'); klxS().nest.n = 6; ok(klxWind() === 'down', '六步後風沒換向');
    // 俯衝：要有鴟活著
    for (const e of alive) e.dead = 0;
    window.KLX_FORCE = { dive: 1 }; P.x = 48; P.y = 69; rest(); const h0 = P.hp; passTime(1, {}); window.KLX_FORCE = null; ok(klxDiveWarn(), '俯衝前沒有預警'); passTime(1, {}); ok(P.hp < h0, '沒躲進岩凹也沒被撲到');
    window.KLX_FORCE = { dive: 1 }; P.x = 42; P.y = 57; rest(); passTime(1, {}); window.KLX_FORCE = null; passTime(1, {}); ok(P.hp === maxHp(), '躲在岩凹裡還被撲到');
    T.peace();
    // 亮東西堆：第一堆有卷筒
    const [sx, sy] = KLXN.shiny[0]; P.x = sx - 1; P.y = sy; const n0 = P.inv.length; interactObj(sx, sy); ok(countItem('klx_scroll') === 1 && P.inv.length > n0 + 1 && OVAR[K(sx, sy)] === 1, '亮東西堆翻不出東西或卷筒');
    interactObj(sx, sy); ok(countItem('klx_scroll') === 1, '亮東西堆翻兩次');
    // 鴟王
    const k = S.ents.find(e => e.mon === 'klx_chiwang'); k.dead = 0; ok(k.clear === 'klxnest' && k.inv.some(i => i.id === 'klx_plume'), '鴟王沒有翎或委託標記');
    const r0 = repOf('crow'); P.x = 55; P.y = 8; T.kill(k); rest(); ok(k.dead && klxQ('nest').status === 'done' && repOf('crow') > r0, '鴟王倒下委託沒好或沒聲望');
    // 出去、交委託與卷筒
    P.x = KLXN.out[0]; P.y = KLXN.out[1] - 1; tryMove(0, 1); mapStepped(); T.pick('出去'); ok(mapId() === 'sanwei', '鴟巢穴走不出去 ' + mapId());
    T.peace(); const w = S.ents.find(e => e.def === 'sw3_post'); const ctx = {}; const g0 = P.gold; WK_ON.klx_q.call(ctx, w); ok(klxQ('nest') === undefined && P.gold === g0 + 120, '交不了鴟巢穴的委託');
    const o = WK_TALK.flatMap(f => f(w) || []).find(x => x.act === 'klx_scroll'); ok(o, '烏七沒有收卷筒的選項'); WK_ON.klx_scroll.call(ctx, w); ok(!countItem('klx_scroll') && countItem('sw3_ink') >= 1, '交卷筒沒有謝禮');
  });
  await ev(() => { P.x = KLX.nestAt[0]; P.y = KLX.nestAt[1] + 2; T.peace(); T.rest(); });
  await shot('klx_nest_door');
  // 7. 新怪打十回合：P.hp 一直是數字
  await ev(() => {
    const { ok, rest } = T; for (const id of ['klx_tai', 'klx_kaiming', 'klx_luwu', 'klx_chick', 'klx_marten', 'klx_chiwang', 'klx_tai_klm', 'kl_dead_klm']) {
      if (!FOE[id]) { ok(0, '沒有 ' + id); continue; } gotoMap('klxd2', ...cellXY(klxdLayout(2).up)); T.peace(); rest(); P.hp = 9999;
      const e = spawnFoe(id, P.x + 1, P.y); placeNear(e, P.x + 1, P.y); e.aw = 1; e.dun = 1; e.klxCalm = 0;
      for (let i = 0; i < 10; i++) { monTurn(e); P.hp = Math.max(P.hp, 500); }
      ok(Number.isFinite(P.hp) && Number.isFinite(e.hp), id + ' 打出 NaN');
      ok(OBJSPR && zzSprite && FOE_SPR[id] && FOE_SPR[id].zz, id + ' 沒有畫');
    }
  });
  // 8. 存讀檔
  await ev(() => {
    const { ok } = T; klxdEnter(); klxdFS(1).tag = 1; const sv = serialize(); newGame(); ok(loadState(sv) && mapId() === 'klxd1' && klxdFS(1).tag === 1 && klxS().luwu === 1, '讀檔後下都的進度不見');
    const old = JSON.parse(sv); delete old.klx; old.map = 'kunlun'; old.px = 76; old.py = 32; newGame(); ok(loadState(JSON.stringify(old)) && mapId() === 'kunlun' && klxS().dun.c === -1, '舊存檔沒補上 S.klx');
    // 說明頁
    const hp = helpPages(), k = hp.find(x => x[0] === '崑崙丘'), s = hp.find(x => x[0] === '三危');
    ok(k && k[1].includes('帝之下都') && s && s[1].includes('鴟巢穴'), '說明頁沒寫兩座地城');
  });
  // 新敵人與物品的圖示
  await ev(() => {
    closePanel(); const ids = ['klx_tai', 'klx_kaiming', 'klx_luwu', 'klx_chick', 'klx_marten', 'klx_chiwang', 'klx_shade'], its = Object.keys(ITEMS).filter(id => /^klx_/.test(id));
    const div = document.createElement('div'); div.id = 'klxsheet'; div.style.cssText = 'position:fixed;left:0;top:0;width:1280px;height:800px;background:#2a2630;z-index:99999;padding:20px;display:flex;flex-wrap:wrap;gap:16px;align-content:flex-start;color:#eee;font:14px sans-serif';
    for (const id of ids) { const c = zzSprite(FOE_SPR[id].zz, 0) || null; const w = document.createElement('div'); w.style.cssText = 'text-align:center;width:120px'; if (c) { c.style.cssText = 'width:96px;height:auto;image-rendering:pixelated'; w.appendChild(c.cloneNode ? (() => { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; d.getContext('2d').drawImage(c, 0, 0); d.style.cssText = c.style.cssText + ';display:block;margin:auto'; return d; })() : c); } w.appendChild(document.createTextNode(FOE[id].name)); div.appendChild(w); }
    const br = document.createElement('div'); br.style.width = '100%'; div.appendChild(br);
    for (const id of its) { const w = document.createElement('div'); w.style.cssText = 'text-align:center;width:96px'; const im = document.createElement('img'); im.src = itemIconURL(id); im.style.cssText = 'width:48px;height:48px;image-rendering:pixelated;display:block;margin:auto'; w.appendChild(im); w.appendChild(document.createTextNode(ITEMS[id].n)); div.appendChild(w); }
    document.body.appendChild(div);
  });
  await p.waitForTimeout(300); await p.screenshot({ path: path.join(SHOTS, 'klx_sheet.png') });
  await ev(() => document.getElementById('klxsheet').remove());
  const r = await ev(() => ({ fail: T.fail, out: T.out }));
  console.log(JSON.stringify(r.out));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'klx ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
