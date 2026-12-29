// 第 52 批 M1 情緣：說話、送禮四種與生辰、心事、場景只播一次、邀約走完與婉拒、表白成與不成、有對象時別人封頂、分開與冷卻、
// 動手下藥威嚇歸零且不再是對象、目擊扣情、太久沒說話、不死、孩子與非對象沒有按鈕、六位資料齊全走得到、存讀檔、LY_OFF；紀巖用真鍵盤走到交往
// 用法：node love.js [--shot 資料夾]
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html'), SHOT = process.argv.includes('--shot') ? process.argv[process.argv.indexOf('--shot') + 1] : '';
const init = () => { window.NO_TUT = 1; window.ACT_FAST = true; window.CHAT_OFF = 1; };
(async () => {
  const b = await chromium.launch(), errs = []; let p;
  // 每一段一個新的瀏覽環境（不讀到上一段的存檔）
  const boot = async () => { if (p) await p.context().close(); p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage(); await p.addInitScript(init);
    p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errs.push('CONSOLE ' + m.text()); });
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 }); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof lypMain === 'function');
    // 到他旁邊：清掉流浪貓狗與路上的怪，白天、晴天、沒有節
    await p.evaluate(() => {
      npcDawn = () => {}; /* 不讓人調走、病故 */ lnFests = () => window.FEST || []; SHL_TIME.weatherHere = (t) => window.WX || 'clear';
      window.at = (def, h) => { headClose(); closePanel(); const d = DEF[def], m = LY_WHO[def].map || d.map || 'wild'; if (mapId() !== m) gotoMap(m, d.pos[0], d.pos[1] + 1); if (h !== undefined) S.t = Math.floor(S.t / 1440) * 1440 + h * 60;
        S.ents = S.ents.filter(e => e.k !== 'mon'); if (S.pw && S.pw.list) S.pw.list = [];
        const e = lyEnt(def); Object.assign(e, { st: 'n', down: null, anger: 0, follow: 0, _whC: null, _whW: null, _whF: null }); if (h !== undefined) { e.x = d.pos[0]; e.y = d.pos[1]; }
        const q = DIRS.map(([x, y]) => [e.x + x, e.y + y]).find(([x, y]) => passable(x, y) && !entAt(x, y)); if (!q) throw new Error('站不到 ' + def); P.x = q[0]; P.y = q[1]; P.hp = maxHp(); P.sat = 90; P.fat = 0; return e; };
      window.nextDay = (n) => { S.t += 1440 * (n || 1); };
      window.acts = (e) => { headClose(); interactPanel(e); const a = HEAD ? headRows()[0].map(o => o.act) : []; return a; };
    }); };
  await boot();
  const F = process.env.LOVE_KEYS ? [] : await p.evaluate(() => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); };
    ok(Object.keys(LY_WHO).filter(d => LY_WHO[d].sex === 'm').length >= 3 && Object.keys(LY_WHO).filter(d => LY_WHO[d].sex === 'f').length >= 3, '男女不到各三');
    // 六位的資料、道具拿得到、地點走得到
    const sold = new Set(['lyp_hua', 'mist_orchid', 'red_zhi']); for (const s in SHOPS) for (const r of SHOPS[s].stock || []) sold.add(r[0]);
    for (const id of ['xk_hunter', 'np_yan', 'fz_daughter', 'zd_doctor', 'zn_shiling', 'zx_clerk']) {
      const W = LY_WHO[id]; if (!W) { ok(false, '少了 ' + id); continue; }
      ok(lyIs(id) && W.love.length === 3 && W.like.length === 4 && W.hate.length === 2, id + ' 不是對象或喜好數目不對');
      for (const i of [...W.love, ...W.like, ...W.hate, ...W.give]) ok(ITEMS[i], id + ' 沒有這樣東西 ' + i); for (const i of [...W.love, ...W.like]) ok(sold.has(i), id + ' 買不到 ' + i);
      for (const k of ['0', '4', 'dating', 'engaged', 'wed']) ok(W.say[k].length >= 3 && W.say[k].length <= 5, id + ' say.' + k);
      for (const k of [2, 4, 6, 8]) ok(W.ev[k] && W.ev[k].t && W.ev[k].lines.length <= 6 && W.ev[k].pick.length === 2 && W.ev[k].pick[0][1] === 20, id + ' ev.' + k);
      ok(W.date.length === 3 && W.gift.love && W.gift.hate && W.tell.yes && W.tell.no && W.wed.yes && W.wed.no && W.wed.vow && W.wed.feast && ['morn', 'eve', 'back', 'miss'].every(k => W.home[k].length), id + ' 欄位沒寫滿');
      const d = DEF[id]; gotoMap(W.map || d.map || 'wild', d.pos[0], d.pos[1] + 1); ok(!!lyEnt(id), id + ' 不在那張圖');
      const seen = new Set([K(d.pos[0], d.pos[1])]), Q = [[d.pos[0], d.pos[1]]]; for (let i = 0; i < Q.length; i++) for (const [a, c] of DIRS) { const x = Q[i][0] + a, y = Q[i][1] + c, k = K(x, y); if (!inb(x, y) || seen.has(k) || !(passable(x, y) || OB[k] === O.DOOR)) continue; seen.add(k); Q.push([x, y]); }
      for (const [x, y, n] of W.spot) ok(passable(x, y) && seen.has(K(x, y)), id + ' 走不到 ' + n);
    }
    // 說話
    const A = 'xk_hunter', B = 'zx_clerk'; delete S.ly; let e = at(A, 10); S.heart = {}; ok(!acts(e).some(a => /^lyp/.test(a)) && lyPts(A) === LYP.TALK, '頭一次說話沒加 8 或零顆心就有按鈕 ' + lyPts(A));
    ok(LY_WHO[A].say['0'].some(s => HEAD._src === chQuote(s)), '頭一句不是 say.0：' + HEAD._src); interactPanel(e); ok(lyPts(A) === LYP.TALK, '同一天加了兩次');
    ok((hmEl.querySelector('.lyph') || {}).textContent === '♥'.repeat(10), '名字旁不是十格心');
    // 送禮
    const give = (id) => { addItem(id, 1); const p0 = lyPts(A), a0 = e.aff; giveGift(e, P.inv.findIndex(i => i.id === id)); return [lyPts(A) - p0, e.aff - a0]; };
    for (const [k, id, n] of [['love', 'hunt_knife', 60], ['like', 'sinew', 30], ['plain', 'bread', 10], ['hate', 'poison_oil', -20]]) {
      nextDay(); e = at(A, 10); lyAdd(A, 100); const [d, aff] = give(id); ok(d === n && lastLog().includes(LY_WHO[A].gift[k]), `${k} 情 ${d}、話：${lastLog()}`); ok(aff > 0, k + ' 好感沒照舊加');
      ok(give(id)[0] === 0, k + ' 一天算了兩次'); lyAdd(A, -400);
    }
    ok(e.know.poison_oil < 0 && likeWord(e.know.poison_oil) === '不喜歡', '討厭的沒記住');
    const [bs, bd] = LY_WHO[A].born, t0 = S.t; for (let i = 0; i < 480 && !(SHL_TIME.seasonOf(S.t) === bs && SHL_TIME.dayOfSeason(S.t) === bd); i++) S.t += 1440;
    ok(lypBorn(A), '找不到生辰那天'); lyRec(A).p = 0; lypDaily(); ok(give('hunt_knife')[0] === 120 && /生辰/.test(lastLog()), '生辰沒加倍'); S.t = t0; delete lyRec(A).lypG; delete lyRec(A).lypT;
    // 心事
    lyRec(A).p = 0; S.heart = { [A]: { st: 2 } }; lypMeet(e); lypMeet(e); nextDay(); lypMeet(e); ok(lyPts(A) === 100 + 16, '心事不是 +100 一次 ' + lyPts(A));
    // 過節
    nextDay(); window.FEST = [{ id: 'x1', n: '試節', st: 'on' }]; let p0 = lyPts(A); lypMeet(e); nextDay(); lypMeet(e); ok(lyPts(A) - p0 === 66, '過節不是一節 +50 一次 ' + (lyPts(A) - p0)); window.FEST = null;
    // 場景：兩顆心播一次
    nextDay(); e = at(A, 10); lyRec(A).p = 200; interactPanel(e); ok(headRows()[0].map(o => o.act).join() === 'lyp_p0,lyp_p1' && HEAD._src.includes('左腳重'), '兩顆心沒播場景');
    headClose(); ok(!lyRec(A).lypE, '沒選就算看過'); interactPanel(e); p0 = lyPts(A); headDo('lyp_p0'); ok(lyPts(A) - p0 === 20 && lyRec(A).lypE[2] && HEAD && HEAD._src.includes('看久了'), '選了沒加、沒記、沒回話'); nextDay(); e = at(A, 10); ok(!acts(e).includes('lyp_p0'), '場景播了兩次');
    nextDay(); e = at(A, 10); lyRec(A).p = 400; e._whC = { u: S.t + 99 }; ok(!lypScene(e), '在忙也播'); e._whC = null; window.FEST = [{ id: 'x1', n: '試節', st: 'on' }]; S.t += 8 * 60; ok(!lypScene(e), '節的傍晚也播'); window.FEST = null; ok(lypScene(e) === 4, '四心的場景沒排到');
    lyRec(A).lypE = { 2: 1, 4: 1 };
    // 邀約：婉拒
    nextDay(); e = at(A, 10); ok(acts(e).includes('lyp_go'), '四顆心沒有邀約'); headDo('lyp_go'); ok(HEAD.sub === 5 && headActive().filter(o => o.act === 'lyp_date').length === 2, '展開沒有兩處'); ok(eyesOn() === false, '邀約畫了眼睛');
    headDo('lyp_date', 1); ok(/傍晚/.test(HEAD._src) && !lypOut(), '時段不對沒婉拒 ' + HEAD._src);
    window.WX = 'downpour'; ok(/大的雨/.test(lypWhy(e, 0)), '大雨沒婉拒'); window.WX = null; P.wanted = 1; ok(/差役/.test(lypWhy(e, 0)), '通緝沒婉拒'); P.wanted = 0; ok(!lypWhy(e, 0), '能去的說不能去 ' + lypWhy(e, 0));
    { const y = at('np_yan', 10); lyAdd('np_yan', 400); ok(/鋪子.*20:00/.test(lypWhy(y, 0)), '顧店沒婉拒 ' + lypWhy(y, 0)); S.t += 11 * 60; ok(!lypWhy(y, 0), '關店了還不能 ' + lypWhy(y, 0)); }
    // 超過兩小時、離太遠、換圖
    p0 = lyPts(A); for (const how of ['late', 'far', 'map']) { nextDay(); e = at(A, 10); lypGo(e, 0); ok(e.follow === 1 && lypOut(), '沒跟著走');
      if (how === 'late') { S.t += 121; lypStep(); } else if (how === 'far') { P.x = 60; P.y = 50; lypStep(); } else gotoMap('wild', 57, 45); ok(!lypOut() && !e.follow && lyPts(A) === p0 && !lypDateLeft(A), how + ' 沒自己回去或扣了情'); }
    // 走完
    nextDay(); e = at(A, 10); lyRec(A).p = 400; lyRec(A).lypT = day(); const at0 = LY_WHO[A].spot[0]; lypGo(e, 0); let g = 0; for (; g < 60 && lypOut() && !lypOut().at; g++) { const pa = findPath(P, P.x, P.y, at0[0], at0[1], 9000); if (pa && pa.length) { const k = pa[pa.length - 1], x = k % MW, y = (k / MW) | 0, o = entAt(x, y); if (o) swapEnt(P, o); else { P.x = x; P.y = y; } } endTurn(); }
    ok(HEAD && lypOut() && lypOut().at && headRows()[0][0].act === 'lyp_p0', '走到了沒說話 ' + g); headDo('lyp_p0'); ok(lyPts(A) === 460 && !e.follow && lypDateLeft(A) === 3, `走完不對 ${lyPts(A)} ${lypDateLeft(A)}`);
    headClose(); interactPanel(e); headDo('lyp_go'); ok(headActive().filter(o => o.act === 'lyp_date').every(o => o.dis), '三天內還能約'); headClose(); { const near = () => mdist(e, { x: DEF[A].pos[0], y: DEF[A].pos[1] }) < 3; for (let i = 0; i < 90 && !near(); i++) endTurn(); ok(near(), '沒有自己回去'); }   // 回到了就算（之後他照常會去串門子）
    // 同心結：聽過才買得到
    gotoMap('guandao', 26, 22); const I = S.ents.find(lypInn); I.st = 'n'; P.x = I.x; P.y = I.y + 1; ok(!WK_TALK.flatMap(f => f(I) || []).some(o => o.act === 'lyp_buy'), '沒聽過就能買'); S.heart = {}; I.aff = 0; interactPanel(I);
    ok(S.flags.lypKnot && /同心結/.test(HEAD._src), '客棧老闆沒提'); P.gold = 100; ok(headRows()[0].some(o => o.act === 'lyp_buy') || (headRows()[1] || []).some(o => o.act === 'lyp_buy') || WK_TALK.flatMap(f => f(I) || []).some(o => o.act === 'lyp_buy'), '沒有同心結可買'); headDo('lyp_buy'); ok(countItem('lyp_knot') === 1 && P.gold === 70, '買不到'); headClose();
    { const n = P.inv.findIndex(i => i.id === 'lyp_knot'); e = at(A, 10); giveGift(e, n); ok(countItem('lyp_knot') === 1, '同心結被當禮物送掉'); }
    // 表白：不成 → 七天；成
    lyRec(A).p = 500; interactPanel(e); headDo('lyp_go'); ok(headActive().some(o => o.act === 'lyp_tell'), '沒有表白'); headDo('lyp_tell'); ok(!lyCur() && HEAD._src.includes(LY_WHO[A].tell.no) && lyPts(A) === 500 && countItem('lyp_knot') === 1 && lypTellWait(A) === 7, '婉拒不對'); lyRec(A).p = 600; lyRec(A).lypE[6] = 1; ok(!lypTell(e), '七天內又問了');
    for (const f of [() => { P.wanted = 1; }, () => { P.karma = -60; }]) { delete lyRec(A).lypN; f(); lypTell(e); ok(!lyCur(), '通緝或惡名也答應'); P.wanted = 0; P.karma = 0; }
    lyRec(A).lypN = day() - 7; ok(lypMain(e).act === 'lyp_tell', '那一顆沒換成表白'); interactPanel(e); headDo('lyp_tell'); ok(lyStage(A) === 1 && !countItem('lyp_knot') && HEAD._src.includes('刀鞘'), '表白不成'); headClose();
    // 有對象：別人封頂、沒有表白與場景
    { const c = at(B, 10); lyAdd(B, 900); ok(lyPts(B) === 500, '別人沒封頂'); ok(!lypScene(c) && !acts(c).some(a => /^lyp/.test(a)), '有對象時別人還有場景或按鈕'); }
    ok(!WK_TALK.flatMap(f => f(S.ents.find(x => lypInn(x)) || lyEnt(B)) || []).some(o => o.act === 'lyp_buy'), '有對象了還賣同心結');
    // 存讀檔
    { const s = serialize(); ok(loadState(s) && lyStage(A) === 1 && lyRec(A).lypE[6] && lyRec(A).lypC === 1, '存讀檔掉了東西'); }
    // 十天沒說話
    e = at(A, 10); lyRec(A).p = 700; lyRec(A).lypT = day(); S.ly.lypDay = day(); for (let i = 1; i <= 12; i++) { nextDay(); lypDaily(); if (i === 9) ok(lyPts(A) === 700, '九天就掉'); } ok(lyPts(A) === 685, '十天沒說話不是一天 −5 ' + lyPts(A)); nextDay(200); lypDaily(); ok(lyPts(A) === 400, '掉破四顆心 ' + lyPts(A)); lyRec(A).lypT = day();
    // 不死
    e = at(A, 10); killEnt(e, null); ok(!e.dead && e.hurt >= day() + 3 && lyStage(A) === 1, '在一起的人死了'); e.hurt = 0; knockDown(e, 'fight'); ok(!e.down, '在一起的人被打倒'); e.hurt = 0; { const s = S.npc && SEAT[B] && S.npc.seats[B]; if (s) { lyRec(B).p = 400; seatLeave(B, 'migrate'); ok(s.p, '四顆心的人自己搬走了'); lySet(A, 0); S.ly.cool = 0; lySet(B, 1); seatLeave(B, 'death', 'old'); ok(s.p, '在一起的人被換掉'); lySet(B, 0); S.ly.cool = 0; lySet(A, 1); } }
    // 分開
    e = at(A, 10); lyRec(A).lypEd = day(); lyRec(A).p = 700; interactPanel(e); headDo('lyp_go'); headDo('lyp_part'); ok(lyStage(A) === 1, '按一次就分開'); headDo('lyp_part'); ok(!lyCur() && lyPts(A) === 400 && !lyFree(), '分開不對 ' + lyPts(A)); headClose(); S.ly.cool = 0;
    // 當他的面、偷他
    lyRec(A).p = 600; crime('steal', { seenBy: [e] }); ok(lyPts(A) === 550, '當面偷不是 −50 ' + lyPts(A)); crime('assault', { seenBy: [e] }); ok(lyPts(A) === 450, '當面打人不是 −100'); crime('steal', { seenBy: [e], victim: e }); ok(lyPts(A) === 250, '偷他不是 −200 ' + lyPts(A)); calmTown(); P.wanted = 0; S.arrest = null;
    // 動手、下藥、威嚇、法術
    for (const [n, f] of [['動手', (x) => provoke(x)], ['威嚇', (x) => threaten(x)], ['下藥', (x) => { addItem('r_mh', 1); drugIt(x, 1); }], ['法術', (x) => spellFx(Object.keys(SP).find(k => SP[k].fx.some(q => q.k === 'dmg')), x)]]) {
      e = at(A, 10); delete S.ly; lyAdd(A, 600); lySet(A, 1); f(e); ok(!lyCur() && lyPts(A) === 0 && lyRec(A).lypX && !lypIs(A), n + ' 沒有歸零分開'); lyAdd(A, 300); ok(lyPts(A) === 0, n + ' 之後還加得上'); calmTown(); P.wanted = 0; S.arrest = null; e = at(A, 10); ok(!acts(e).some(a => /^lyp/.test(a)) && !hmEl.querySelector('.lyph'), n + ' 之後還有心或按鈕'); headClose(); e.aff = 0;
    }
    ok(!/情緣/.test(PW_TABS.map(f => f()).join('')), '不再是對象還列在一覽');
    // 孩子、非對象、開關
    delete S.ly; for (const x of S.ents.filter(x => x.k === 'npc' && !LY_WHO[x.def] && x.st === 'n' && !x.down).slice(0, 12)) { P.x = x.x; P.y = x.y + 1; interactPanel(x); if (HEAD) ok(!headRows().flat().some(o => /^lyp/.test(o.act)) && !hmEl.querySelector('.lyph'), x.def + ' 不是對象卻有'); headClose(); closePanel(); }
    { const kid = Object.keys(DEF).find(id => !childOk(id)); LY_WHO[kid] = { n: DEF[kid].n }; ok(!lypIs(kid), '孩子算對象'); delete LY_WHO[kid]; }
    ok(!S.ly, '跟不是對象的人說話建了存檔欄位');
    window.LY_OFF = 1; e = at(A, 10); ok(!acts(e).some(a => /^lyp/.test(a)) && !hmEl.querySelector('.lyph') && !S.ly, 'LY_OFF 關不掉'); window.LY_OFF = 0; headClose(); return F;
  });
  if (F.length) console.log('前半：\n' + F.join('\n'));
  // ---- 真鍵盤：紀巖從認識走到交往 ----
  await boot();
  const shot = async (n, el) => { if (!SHOT) return; await p.waitForTimeout(400); await (el ? p.locator(el).first() : p).screenshot({ path: `${SHOT}/${n}.png` }); };
  const press = async (act, arg) => { await p.waitForTimeout(60); for (let i = 0; i < 12 && await p.evaluate(() => headWait()); i++) { await p.keyboard.press('Space'); await p.waitForTimeout(420); }
    const i = await p.evaluate(([a, g]) => headActive().findIndex(o => o.act === a && (g === undefined || o.arg === g)), [act, arg]); if (i < 0) { F.push('鍵盤：沒有 ' + act + '，有 ' + await p.evaluate(() => (HEAD ? headActive().map(o => o.act).join() : '沒開'))); return; } await p.keyboard.press(String((i + 1) % 10)); await p.waitForTimeout(80); };
  const face = () => p.evaluate(() => { const e = lyEnt('xk_hunter'), dx = e.x - P.x, dy = e.y - P.y; return dx > 0 ? 'ArrowRight' : dx < 0 ? 'ArrowLeft' : dy > 0 ? 'ArrowDown' : 'ArrowUp'; });
  const open = async () => { for (let i = 0; i < 4 && !(await p.evaluate(() => !!HEAD)); i++) { await p.keyboard.press(await face()); await p.waitForTimeout(160); } };
  const day2 = (h) => p.evaluate((h) => { nextDay(); at('xk_hunter', h || 10); }, h);
  await p.evaluate(() => { at('xk_hunter', 10); lyEnt('xk_hunter').aff = 0; addItem('hunt_knife', 6); }); await open(); await shot('01_heart');
  // 送禮：按送禮 → 點格子裡的獵刀 → Enter
  for (let i = 0; i < 6; i++) {
    if (i) { await day2(); await open(); if (await p.evaluate(() => !!HEAD && headRows()[0][0].act === 'lyp_p0')) { if (i === 3 || i === 2) await shot('03_scene'); await press('lyp_p0'); } }
    await press('gift'); const g = await p.evaluate(() => PANEL && PANEL.list && PANEL.list().findIndex(x => x.id === 'hunt_knife')); if (!(g >= 0)) { F.push('鍵盤：送禮面板沒開 ' + i); break; }
    await p.evaluate(() => { PANEL.sel = P.inv.indexOf(PANEL.list().find(x => x.id === 'hunt_knife')); if (!P.inv[PANEL.sel]) PANEL.sel = null; }); const c = p.locator('#panel [data-tip], #panel .gc').nth(g); await c.dblclick({ timeout: 3000 }).catch(e => F.push('鍵盤：點不到 ' + e.message.slice(0, 80))); await p.waitForTimeout(150);
    await p.mouse.move(5, 400); if (i === 0) await shot('02_gift'); await p.keyboard.press('Escape'); await p.waitForTimeout(60);
  }
  F.push(...await p.evaluate(() => (lyPts('xk_hunter') >= 380 && (lyRec('xk_hunter').lypE || {})[2] ? [] : ['鍵盤：六天送禮說話只有 ' + lyPts('xk_hunter')])));
  if (F.length) console.log('送禮後：\n' + F.join('\n'));
  // 邀約
  await p.evaluate(() => { nextDay(); lyRec('xk_hunter').p = 400; lyRec('xk_hunter').lypE = { 2: 1, 4: 1 }; at('xk_hunter', 10); }); await open(); await press('lyp_go'); await shot('04_date_ring'); await press('lyp_date', 0);
  const DIR = { '1,0': 'ArrowRight', '-1,0': 'ArrowLeft', '0,1': 'ArrowDown', '0,-1': 'ArrowUp' };
  for (let i = 0; i < 60; i++) { const k = await p.evaluate(() => { const o = lypOut(); if (!o || o.at || HEAD) return null; const a = LY_WHO.xk_hunter.spot[0], q = findPath(P, P.x, P.y, a[0], a[1], 9000); if (!q || !q.length) return 'wait'; const n = q[q.length - 1]; return [n % MW - P.x, ((n / MW) | 0) - P.y].join(); }); if (!k) break; await p.keyboard.press(DIR[k] || '.'); await p.waitForTimeout(130); if (i === 5) await shot('05_walk'); }
  await shot('06_date'); await press('lyp_p0'); F.push(...await p.evaluate(() => (lyPts('xk_hunter') >= 460 && !lypOut() ? [] : ['鍵盤：邀約沒走完 ' + lyPts('xk_hunter')])));
  // 六心場景 → 同心結 → 表白
  await p.keyboard.press('Escape'); await p.evaluate(() => { nextDay(); lyRec('xk_hunter').p = 600; at('xk_hunter', 10); }); await open(); await press('lyp_p0'); await p.keyboard.press('Escape');
  await p.evaluate(() => { nextDay(); at('xk_hunter', 10); addItem('lyp_knot', 1); }); await open(); for (let i = 0; i < 8 && await p.evaluate(() => headWait()); i++) { await p.keyboard.press('Space'); await p.waitForTimeout(420); } await shot('07_tell'); await press('lyp_tell'); await shot('08_yes');
  F.push(...await p.evaluate(() => (lyStage('xk_hunter') === 1 ? [] : ['鍵盤：沒有交往'])));
  await p.evaluate(() => { headClose(); for (const [d, n] of [['np_yan', 340], ['fz_daughter', 210], ['zd_doctor', 60]]) lyAdd(d, n); });
  if (SHOT) { await p.keyboard.press('Escape'); await p.evaluate(() => { closePanel(); if (typeof charPanel === 'function') charPanel(); if (PANEL && 'tab' in PANEL) { PANEL.tab = 'pw'; renderPanel(); } }); await shot('09_list'); await p.evaluate(() => { closePanel(); helpPanel(); }); await p.waitForTimeout(200); }
  const fails = F.concat(errs); console.log(fails.length ? 'FAIL\n' + fails.join('\n') : 'love ok');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
