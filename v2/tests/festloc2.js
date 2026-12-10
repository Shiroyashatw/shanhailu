// V2-TD 各地的節其餘四個：開秤、祈雨、收骨祭、祭旗（日期、擺設、人、休市、聚人、只有這天的事與貨、暗路、求來的雨、旱年、歲時頁、存讀檔）。
// 截圖存 ../../shots/festloc2_*.png（git 忽略）。失敗結束碼 1。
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
  const go = (m, x, y, t, steps) => p.evaluate(([m, x, y, t, steps]) => {
    closePanel(); headClose(); S.over = 0; S.arrest = null; P.wanted = 0; P.hp = maxHp(); P.fat = 0; P.sat = 90;
    S.t = t; if (mapId() !== m) gotoMap(m, x, y); P.x = x; P.y = y; P._path = null; S.t = t;
    for (let i = 0; i < steps; i++) { festSync(); endTurn(); }
    P.x = x; P.y = y; festSync(); closePanel(); headClose(); draw(performance.now()); refreshHUD();
  }, [m, x, y, t, steps || 0]);
  const shot = async (n) => { await p.waitForTimeout(250); await p.screenshot({ path: path.join(SHOTS, `festloc2_${n}.png`) }); };
  const ev = (f, a) => p.evaluate(f, a);
  const at = (s, d, h) => (s * 30 + d - 1) * 1440 + Math.round(h * 60);
  // 擺設原位有人站著會擺到旁邊一格（fest_local.js flDeco）：flAt 找它真正擺在哪；flHit 連人一起挪過去再撞
  await ev(() => {
    window.flAt = (x, y) => { const d = FLX[flHere()].deco.find(q => q[0] === x && q[1] === y);
      return [[x, y], [x, y + 1], [x - 1, y], [x + 1, y], [x, y - 1]].find(([a, b]) => FL_KS.some(([k, o]) => k === K(a, b) && o === d[2] && OB[k] === o)) || null; };
    window.flHit = (x, y) => { const a = flAt(x, y) || [x, y]; P.x += a[0] - x; P.y += a[1] - y; interactObj(a[0], a[1]); return a; };
  });
  // 撞物件、按選單第 i 項
  await ev(() => { window.flPick = (x, y, i) => { flHit(x, y); const b0 = hmEl.querySelector(`[data-act="c"][data-arg="${i}"]`); window.FLP = (window.FLP || []).concat([[x, y, i, !!b0, hmEl.textContent.slice(0, 40), lastLog()]]); if (b0) b0.click(); closePanel(); }; });

  // 0. 日期、登記、說明頁
  out.date = await ev(() => {
    const a = (s, d, h) => (s * 30 + d - 1) * 1440 + Math.round(h * 60), r = {};
    r.kc = [flIs('kaicheng', a(0, 12, 10)), flIs('kaicheng', a(0, 13, 10)), flOn('kaicheng', a(0, 12, 5))];
    r.qy = [flIs('qiyu', a(1, 18, 10)), flIs('qiyu', a(1, 17, 10))];
    r.sg = [flOn('shougu', a(2, 28, 20)), flOn('shougu', a(2, 28, 12)), flOn('shougu', a(2, 29, 1))];
    r.jq = [flOn('jiqi', a(0, 12, 8)), flOn('jiqi', a(0, 12, 13))];
    r.extra = FEST_EXTRA.filter(f => FLX[f.id]).length - FL_IDS.length + 9;   // 之後加的地方節（V2-YA 魚會、冰釣會）不算在這九個裡
    const pg = helpPages().find(g => g[0] === '各地的節'); r.help = !!pg && ['開秤', '祈雨', '收骨祭', '祭旗'].every(n => pg[1].includes(n));
    return r;
  });
  const D = out.date;
  if (D.kc.join() !== 'true,false,false') fail.push('開秤的日子不對 ' + D.kc);
  if (D.qy.join() !== 'true,false') fail.push('祈雨的日子不對 ' + D.qy);
  if (D.sg.join() !== 'true,false,false') fail.push('收骨祭的時段不對 ' + D.sg);
  if (D.jq.join() !== 'true,false') fail.push('祭旗的時段不對 ' + D.jq);
  if (D.extra !== 9) fail.push('FEST_EXTRA 沒登記九個 ' + D.extra);
  if (!D.help) fail.push('說明頁沒有四個新節');

  // 1. 開秤
  await go('xibei', 33, 41, at(0, 12, 10), 30); await shot('kaicheng_scene');
  let r = await ev(() => {
    const o = {}; o.deco = FLX.kaicheng.deco.filter(([x, y]) => flAt(x, y)).length;
    o.npc = ['fl_sweigh', 'fl_sm0', 'fl_sm1', 'fl_sm2', 'fl_ssm'].every(id => S.ents.some(e => e.def === id));
    o.shut = !isOpen('xb_salt') && isOpen('xb_salt', S.t + 1440);
    o.date = $('c-date').textContent.includes('開秤');
    o.crowd = S.ents.filter(e => e.k === 'npc' && !/^fl_/.test(e.def) && Math.abs(e.x - 33) <= 4 && Math.abs(e.y - 40) <= 4).length;
    o.hint = ['FL_SSCALE', 'FL_SALTLOAD', 'FL_STALL'].every(n => { const k = [...Array(MW * MH).keys()].find(q => OB[q] === O[n]); return k !== undefined && objHint(k) && objHint(k).act; });
    // 便宜粗鹽
    P.gold = 200; const s0 = countItem('salt'), g0 = P.gold; P.x = 26; P.y = 39; flPick(25, 39, 0); o.salt = [countItem('salt') - s0, g0 - P.gold];
    // 挑鹽
    const g1 = P.gold; P.x = 39; P.y = 40; const c = flHit(39, 39); o.carry = [P.gold - g1, objHint(K(c[0], c[1])).off];
    // 私鹽販（把旁人挪開，沒人看見）
    const sm = S.ents.find(e => e.def === 'fl_ssm'); P.x = sm.x + 1; P.y = sm.y; const sp0 = spotted; spotted = () => [];
    try { UI.interact(sm); o.btn = HEAD.rows()[0].map(b => HB[b.act] ? HB[b.act][0] : '?'); const g2 = P.gold, k0 = P.karma; HEAD.on.fl_ssell.call(HEAD); o.ss = [P.gold - g2, countItem('salt'), P.karma < k0]; headClose(); }
    finally { spotted = sp0; }
    return o;
  });
  out.kaicheng = r;
  if (r.deco < 5 || !r.npc) fail.push('開秤沒擺設或沒人 ' + JSON.stringify(r));
  if (!r.shut) fail.push('井邊鹽攤沒休市');
  if (!r.date) fail.push('日期卡沒寫開秤');
  if (r.crowd < 2) fail.push('鹽井村的人沒聚到秤台 ' + r.crowd);
  if (!r.hint) fail.push('開秤的物件沒有提示');
  if (r.salt.join() !== '1,1') fail.push('買不到一兩的粗鹽 ' + r.salt);
  if (r.carry[0] !== 10 || !r.carry[1]) fail.push('挑鹽沒工錢或可以重做 ' + r.carry);
  if (!(r.ss[0] === 5 && r.ss[1] === 0 && r.ss[2])) fail.push('賣私鹽不對 ' + r.ss);
  if (new Set(r.btn).size !== r.btn.length) fail.push('私鹽販那一圈圖示重複 ' + r.btn);
  await ev(() => { closePanel(); headClose(); P.x = 40; P.y = 40; S.t = (11) * 1440 + 600; delete S.fl.did.fl_carry; festSync(); flHit(39, 39); draw(performance.now()); });
  await shot('kaicheng_carry');
  await p.waitForTimeout(1600); await ev(() => { closePanel(); headClose(); });

  // 2. 祈雨：擺設、跪著的村民、休市、獻水獻牲、求雨（成）、下雨、旱年提前加大、偷供品
  await go('xibei', 66, 64, at(1, 18, 10), 30); await shot('qiyu_scene');
  r = await ev(() => {
    const o = {}; o.deco = FLX.qiyu.deco.filter(([x, y]) => flAt(x, y)).length;
    o.npc = S.ents.filter(e => /^fl_rk/.test(e.def)).length;
    o.shut = !isOpen('xb_grain') && isOpen('xb_grain', S.t + 1440);
    o.crowd = S.ents.filter(e => FL_KULIU.includes(e.def) && Math.abs(e.x - 66) <= 4 && Math.abs(e.y - 63) <= 4).length;
    P.gold = 200; P.x = 63; P.y = 64; flPick(62, 63, 0); flPick(62, 63, 1);
    const v = S.ents.find(e => e.def === 'xb_wife'), a0 = v.aff || 0; P.x = 66; P.y = 60;
    flPick(66, 59, 0); flPick(66, 59, 1); o.aff = (v.aff || 0) - a0;
    o.noZhu = /祝術/.test(flRainWhy());
    // 會祝、有氣：求雨必成
    P.spells = (P.spells || []).concat(['zhuhuo']).filter((x, i, A) => A.indexOf(x) === i); P.qi = maxQi(); window.FL_RAIN = true;
    const a1 = v.aff; flPick(66, 59, 2); delete window.FL_RAIN;
    o.rain = [SHL_TIME.weatherHere(S.t), SHL_TIME.weatherAt(S.t + 1440), flS().rainY === flYear(S.t), v.aff - a1];
    o.chron = (S.npc.chron || []).some(c => /祈雨/.test(c.evt || ''));
    o.again = /求過/.test(flRainWhy());
    return o;
  });
  out.qiyu = r;
  if (r.deco < 4 || r.npc !== 4) fail.push('祈雨沒擺設或沒跪著的村民 ' + JSON.stringify(r));
  if (!r.shut) fail.push('雜糧攤沒休市');
  if (r.crowd < 2) fail.push('枯柳村的人沒聚到壇前 ' + r.crowd);
  if (r.aff !== 9) fail.push('獻水獻牲沒加好感 ' + r.aff);
  if (!r.noZhu) fail.push('不會祝也能求雨');
  if (r.rain[0] !== 'rain' || r.rain[1] !== 'rain' || !r.rain[2] || r.rain[3] < 25) fail.push('求雨成了卻沒下雨或沒記 ' + r.rain);
  if (!r.chron) fail.push('求雨沒進世間誌');
  if (!r.again) fail.push('一年能求兩次雨');
  await ev(() => { closePanel(); headClose(); P.x = 66; P.y = 60; draw(performance.now()); });
  await shot('qiyu_rain');
  r = await ev(() => { const b0 = countItem('bread'); P.x = 66; P.y = 60; flPick(66, 59, 3); return countItem('bread') > b0; });
  if (!r) fail.push('偷供品沒拿到');
  // 旱年：日子提前、多四個村民；求成推旱年
  r = await ev(() => {
    const o = {}; S.fl.rain = null; S.fl.rainY = -1;
    const born = 30 + 3 + 1;   // 夏第 4 日起旱
    S.t = (born - 1) * 1440 + 600; evtS().cur = null; const e = evtStart('drought', 'huiyao', born);
    o.at = FLX.qiyu.at.join(); o.big = flQyBig();
    e.st = 1; e.sd = born + 4; S.t = (born + 4 - 1) * 1440 + 600; festSync();
    o.on = flIs('qiyu'); o.npc = S.ents.filter(x => /^fl_rk/.test(x.def)).length;
    P.qi = maxQi(); window.FL_RAIN = true; const w0 = e.d.water; P.x = 66; P.y = 60; flPick(66, 59, 2); delete window.FL_RAIN;
    o.water = e.d.water - w0;
    evtS().cur = null; S.evt.hist = []; S.fl.rain = null; return o;
  });
  out.drought = r;
  if (r.at !== '1,8' || !r.big || !r.on || r.npc !== 8) fail.push('旱年祈雨沒提前或沒加大 ' + JSON.stringify(r));
  if (r.water !== 2) fail.push('旱年求成了沒推進度 ' + r.water);

  // 3. 收骨祭
  await go('nanhuang', 78, 43, at(2, 28, 20), 30); await shot('shougu_scene');
  r = await ev(() => {
    const o = {}; o.deco = FLX.shougu.deco.filter(([x, y]) => flAt(x, y)).length;
    o.npc = S.ents.filter(e => /^fl_bp/.test(e.def)).length;
    o.shut = !isOpen('sg_tent') && isOpen('sg_tent', S.t - 1440 * 1 - 360);
    o.light = LIGHTS.some(l => l.fl && l.o === O.FL_BTOWER);
    addItem('dogtag', 3); addItem('dogtag', 1, 'family');
    const e = S.ents.find(x => x.def === 'fl_bpold'); P.x = e.x + 1; P.y = e.y; UI.interact(e);
    o.btn = HEAD.rows()[0].map(b => HB[b.act] ? HB[b.act][0] : '?');
    const k0 = P.karma; HEAD.on.fl_bgive.call(HEAD); o.give = [P.inv.filter(i => i.id === 'dogtag' && !i.st).length, countItem('dogtag'), P.karma > k0];
    HEAD.on.fl_btale.call(HEAD); o.tale = HEAD.line; headClose();
    const c = flS().clue, g = c && graveRecs().find(q => q.x === c[0] && q.y === c[1]); o.clue = !!g && g.rec.probed === 1 && lootVal(g.rec.loot) >= GV.TIER[0];
    UI.interact(e); HEAD.on.fl_btale.call(HEAD); o.tale2 = HEAD.line; headClose();
    P.gold += 20; P.corrupt = 3; P.x = 84; P.y = 38; flPick(84, 37, 0); const i = P.inv.findIndex(x => x.id === 'fl_hunxiang'); if (i >= 0) useItem(i); o.cor = P.corrupt;
    return o;
  });
  out.shougu = r;
  if (r.deco < 2 || r.npc !== 5 || !r.light) fail.push('收骨祭沒擺設、沒撿骨師或骨塔沒火 ' + JSON.stringify(r));
  if (!r.shut) fail.push('撿骨師的棚子沒收');
  if (new Set(r.btn).size !== r.btn.length) fail.push('老撿骨師那一圈圖示重複 ' + r.btn);
  if (r.give.join() !== '0,1,true') fail.push('交軍牌不對 ' + r.give);
  if (!/墳場/.test(r.tale || '') || !r.clue) fail.push('墳的來歷沒指到一座有東西的墳 ' + r.tale);
  if (!/說過/.test(r.tale2 || '')) fail.push('一年能聽兩條墳的來歷');
  if (r.cor !== 2) fail.push('引魂香沒減侵蝕 ' + r.cor);
  await ev(() => { closePanel(); headClose(); addItem('dogtag', 2); const e = S.ents.find(x => x.def === 'fl_bpold'); P.x = e.x + 1; P.y = e.y; draw(performance.now()); UI.interact(e); });
  await shot('shougu_give');
  await ev(() => headClose());

  // 4. 祭旗
  await go('guandao', 74, 16, at(0, 12, 8), 30); await ev(() => { P.x = 74; P.y = 12; draw(performance.now()); }); await shot('jiqi_scene');
  r = await ev(() => {
    const o = {}; o.deco = FLX.jiqi.deco.filter(([x, y]) => flAt(x, y)).length;
    o.shut = !isOpen('px_quarter') && isOpen('px_quarter', S.t + 300);
    o.form = S.ents.filter(e => DEF[e.def] && DEF[e.def].drill && e.x === DEF[e.def].pos[0] && e.y === DEF[e.def].pos[1]).length;
    P.gold = 100; P.x = 74; P.y = 11; const r0 = repOf('dawn');
    flPick(74, 10, 0); o.civRoll = repOf('dawn') - r0;
    flPick(74, 10, 1); o.civ = repOf('dawn') - r0;
    // 在役：到場祭旗
    delete S.fl.did.fl_jq; const X = milS(), sv = [X.svc, X.rank, X.f]; X.svc = 1; X.rank = 1; X.f = 'dawn'; const r1 = repOf('dawn'), l0 = X.led.length;
    flPick(74, 10, 0); o.roll = [repOf('dawn') - r1, X.led.length - l0]; [X.svc, X.rank, X.f] = sv;
    // 祭旗酒：喝了，下一波獸潮命中 +5%
    P.x = 80; P.y = 16; flPick(80, 15, 0); const i = P.inv.findIndex(x => x.id === 'fl_qijiu'); useItem(i);
    const w0 = S.tide; S.tide = { start: day() + 3, end: day() + 4, next: 0 }; const h0 = hitChance();
    S.t += 3 * 1440; festSync(); o.hit = Math.round((hitChance() - h0) * 100); S.t -= 3 * 1440; S.tide = w0; festSync();
    P.x = 74; P.y = 11; flPick(74, 10, 3); o.stole = P.inv.some(x => x.id === 'fl_qijiu' && x.st);
    return o;
  });
  out.jiqi = r;
  if (r.deco < 4) fail.push('祭旗沒擺設 ' + r.deco);
  if (!r.shut) fail.push('軍需帳沒休市');
  if (r.form < 4) fail.push('兵沒列隊 ' + r.form);
  if (r.civRoll !== 0 || r.civ !== 2) fail.push('平民祭旗或捐錢不對 ' + r.civRoll + ' ' + r.civ);
  if (r.roll.join() !== '3,1') fail.push('在役到場沒記軍功 ' + r.roll);
  if (r.hit !== 5) fail.push('祭旗酒在獸潮裡沒加命中 ' + r.hit);
  if (!r.stole) fail.push('摸不到祭桌的酒');
  await ev(() => { closePanel(); headClose(); delete S.fl.did.fl_jq; P.x = 74; P.y = 11; flHit(74, 10); draw(performance.now()); });
  await shot('jiqi_table');
  await ev(() => { closePanel(); headClose(); });

  // 5. 歲時頁（九個地方節）
  r = await ev(() => { closePanel(); S.t = 600; facPanel(); PANEL.pg = FAC_TABS.indexOf('歲時'); renderPanel(); const h = panelEl.innerHTML; return FL_IDS.filter(id => h.includes(FLX[id].n)).length - FL_IDS.length + 9; });
  if (r !== 9) fail.push('歲時頁沒列出九個地方節 ' + r);
  await shot('suishi');
  await ev(() => closePanel());

  // 6. 存讀檔、節過了收掉
  r = await ev(() => {
    S.t = (2 * 30 + 28) * 1440 + 600; festSync(); const o = {};
    o.gone = !S.ents.some(e => /^fl_bp/.test(e.def));
    save(); loadState(localStorage.getItem(SAVE_KEY)); o.kept = !!S.fl && S.fl.clueY !== undefined;
    S.fl = undefined; o.fresh = !!flS().did; return o;
  });
  if (!r.gone) fail.push('節過了撿骨師沒散');
  if (!r.kept || !r.fresh) fail.push('存讀檔不對');

  const e2 = errs.filter(e => !/favicon|ERR_FILE_NOT_FOUND/.test(e));
  if (e2.length) fail.push('console 錯誤：' + e2.slice(0, 3).join(' / '));
  console.log(JSON.stringify(out, null, 1).slice(0, 3000));
  if (process.env.DBG) console.log(JSON.stringify(await ev(() => window.FLP)));
  console.log(fail.length ? '失敗：\n' + fail.join('\n') : 'festloc2 全部通過');
  await b.close(); process.exit(fail.length ? 1 : 0);
})();
