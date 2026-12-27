// 第 50 批 V2-B1 新手指路與提示：十六條各一個斷言，出口再問那條真的按鍵。用法：node v2/tests/new50.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; window.GUIDE_FORCE = 1; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); }, ev = (f, a) => p.evaluate(f, a);
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof newGame === 'function' && typeof vaForge === 'function' && S && P);
  const fresh = () => ev(() => { newGame(); closePanel(); headClose(); SHL_TIME.weatherHere = () => 'clear'; S.t = 1440 * 4 + 600; S.ents = S.ents.filter(e => e.k !== 'mon'); UI.refresh(); });

  // 1. 倒下醒來：架勢收起來、說明三行裡一定看得到誰救的；啞伯不開口
  await fresh();
  let r = await ev(async () => {
    P.stance = 1; P.gold = 31; await null; playerDie('測試的狼'); revive(); await null; UI.log();
    const box = logEl.innerText, e = S.ents.find(x => x.def === 'np_yabo'); const o = { st: P.stance, box };
    S.t = 1440 * 5 + 600; if (e) { const c = DIRS.find(d => passable(e.x + d[0], e.y + d[1]) && !entAt(e.x + d[0], e.y + d[1])); P.x = e.x + c[0]; P.y = e.y + c[1]; P.stance = 1; tryMove(-c[0], -c[1]); o.say = SAYS.filter(s => s.at === e || s.e === e || s.ent === e).map(s => s.text).join() || SAYS.map(s => s.text).join(); P.stance = 0; }
    return o;
  });
  ok(r.st === 0, '醒來架勢沒收 ' + r.st);
  ok(/醒來。.*代為保管/.test(r.box) && /都還在/.test(r.box), '倒下的說明被折掉 ' + r.box);
  ok(/^（/.test(r.say || ''), '啞伯開口了 ' + r.say);

  // 2. 討伐指路：榜上每一種、鎮西兩張固定的
  await fresh();
  r = await ev(() => ({ k: Object.keys(QG.where).filter(e => { const w = gdWhere(gdQuestGo({ kind: 'kill', enemy: e })); return !w || !w.n; }), wolf: gdQuestGo({ kind: 'kill', enemy: 'wolf' }),
    fix: S.quests.filter(q => q.kind === 'kill' && q.fixed && !gdWhere(gdQuestGo(q))).map(q => q.title) }));
  ok(!r.k.length && r.wolf.a === '枯骨獸徑' && !r.fix.length, '討伐沒指路 ' + JSON.stringify(r));

  // 3. 鐵鋪：選到打得出的兵器寫「自己打」，照寫的料真的打得出；打不出的不寫
  r = await ev(() => {
    const e = S.ents.find(x => DEF[x.def] && DEF[x.def].shop === 'hy_smith'); tradePanel(e); const st = S.shops.hy_smith, pick = (id) => { PANEL.sel = ['b', st.findIndex(x => x.id === id)]; renderPanel(); return panelEl.querySelector('.gbar').innerText; };
    const a = pick('blade_short'), b = pick('yq_banfu'); closePanel();
    P.inv = []; addItem('pig_iron', 2); const c = craftNew('duan', 'hy_smith'); craftFill(c, 'p_blade_short');
    return { a, b, why: craftPlan(c).why, say: TEACH.jiang_forge.say };
  });
  ok(/自己打：生鐵 ×2.*工錢 3 兩/.test(r.a) && !/自己打/.test(r.b) && !r.why.length && /兩塊生鐵/.test(r.say), '鐵鋪自己打 ' + JSON.stringify(r));

  // 4. 提燈：說明第一句寫要另買油、燒多久；第一盞附油，第二盞不附
  r = await ev(() => {
    const e = S.ents.find(x => DEF[x.def] && DEF[x.def].shop === 'hy_market'), st = S.shops.hy_market; P.gold = 200; st.splice(0, st.length, { id: 'lantern', n: 2 });
    e.x = P.x; e.y = P.y - 1; const oil = () => countItem('veg_oil'), a = [oil()]; const why = buy(e, 0, 1); a.push(oil()); buy(e, 0, 1); a.push(oil()); return { a, why, fx: itemFx({ id: 'lantern' }) };
  });
  ok(r.a.join() === '0,1,1' && /^要另買油.*4 小時/.test(r.fx), '提燈附油 ' + JSON.stringify(r));

  // 5. 住店：寫的時刻就是醒來的時刻；半夜醒多一句
  await fresh();
  r = await ev(() => [9, 14, 21].map(h => { const e = S.ents.find(x => DEF[x.def] && DEF[x.def].inn); e.st = 'n'; S.t = 1440 * 6 + h * 60 + 20; P.gold = 99; const x = talkOpts(e, 0).find(o => o.act === 'room').extra; sleepUntilMorning(); return [h, x, clockOf(S.t)]; }));
  ok(r.every(([h, x, c]) => x.includes('睡到 ' + c) && /半夜醒/.test(x) === (h === 14)), '住店醒來時刻 ' + JSON.stringify(r));

  // 6. 空手挖礦寫多久；鶴嘴鎬不算礦鎬
  r = await ev(() => { P.inv = []; const a = gatherFat('ore'); addItem('yq_hezui', 1); const b = gatherFat('ore'); return { a, b, n: needPick(), fx: itemFx({ id: 'yq_hezui' }) }; });
  ok(/約 2 小時/.test(r.n) && r.a === r.b && /不算礦鎬/.test(r.fx), '挖礦提示 ' + JSON.stringify(r));

  // 7. 教學走完：眼下頭一條勾上；重走的不勾
  r = await ev(() => { const o = {}; for (const re of [0, 1]) { tutStart(); if (re) S.tut.re = 1; gotoMap('xikou', 52, 35); tutBoard(); closePanel(); o[re] = [trkOn((gdNow().find(x => x.go) || {}).k), S.flags.tutDone]; } return o; });
  ok(r[0][0] && !r[1][0] && r[0][1], '教學結束自動勾 ' + JSON.stringify(r));

  // 8. 榜：每張收購有去處、每一列有險度
  await fresh();
  r = await ev(() => { const o = { go: [], risk: [], n: 0 }; for (const it of QG.collect.pool.map(c => c[0])) { if (!ITEMS[it]) continue; o.n++;
      const R = qbQRow({ id: 'z' + it, town: 'huiyao', kind: 'collect', item: it, need: 2, title: '收購', reward: 9, due: day() + 3, status: 'open', prog: 0 }, 'yx_hy'); if (!R.cells.some(c => c.n === '去哪' && c.t)) o.go.push(it); }
    for (const b in QB_BOARD) for (const x of qbRows(b)) if (x.risk == null) o.risk.push(x.name); return o; });
  ok(r.n >= 5 && !r.go.length && !r.risk.length, '榜的去處與險度 ' + JSON.stringify(r));

  // 9. 皮全割爛：頭一次提獵刀，之後不提；肉寫誰收、真的收
  r = await ev(() => { P.inv = []; P.eq = {}; const go = () => { const w = spawnFoe('wolf', P.x + 1, P.y); w.dead = 1; skinDone(w); return S.log[S.log.length - 1].t; }; const a = go(), b = go(); return { a, b, m: itemFx({ id: 'meat' }), s: ['hy_market', 'hy_leather'].map(s => buysMult(s, { id: 'meat', n: 1 }) > 0 && itemFx({ id: 'meat' }).includes(SHOPS[s].n)) }; });
  ok(/割爛了，天星分號有獵刀/.test(r.a) && !/獵刀/.test(r.b) && r.s.every(Boolean), '獵刀與肉 ' + JSON.stringify(r));

  // 10. 出口：選「留下」再往外按，又問一次（真的按鍵）
  await fresh();
  const dir = await ev(() => { const e = MAPS.wild.exits.find(x => x.x === 0 || x.y === 0 || x.x === MW - 1 || x.y === MH - 1); P.x = e.x; P.y = e.y; UI.refresh(); return e.x === 0 ? 'ArrowLeft' : e.x === MW - 1 ? 'ArrowRight' : e.y === 0 ? 'ArrowUp' : 'ArrowDown'; });
  const asked = () => ev(() => { return { on: /動身/.test(document.body.innerText) && !!HEAD, t: S.t }; });
  await p.keyboard.press(dir); await p.waitForTimeout(200); const a1 = await asked();
  await p.keyboard.press('Escape'); await p.waitForTimeout(200); const a2 = await asked();
  await p.keyboard.press(dir); await p.waitForTimeout(200); const a3 = await asked();
  ok(a1.on && !a2.on && a3.on && a1.t === a3.t, '出口再問 ' + JSON.stringify([dir, a1, a2, a3]));

  // 11. 教學三處字
  await fresh();
  r = await ev(() => { const T = (id) => TUT.find(s => s.id === id); tutStart(); gotoMap('xikou', 52, 35); const e = S.ents.find(x => x.def === 'xk_peddler'), o = { roast: T('roast').done, ask: T('buy').ask, p: buyPrice(e, 'bread'), no: T('wolf').praise }; defendTurn(); o.yes = T('wolf').praise; return o; });
  ok(!/下肚/.test(r.roast) && r.ask.includes(` ${r.p} 兩`) && !/漂亮/.test(r.no) && /Z/.test(r.no) && /漂亮/.test(r.yes), '教學的字 ' + JSON.stringify(r));

  // 12、13. 送貨聲望一次；不到 1 的不進訊息列（照加、過門檻照給）
  await fresh();
  r = await ev(() => { const q = { id: 'zd', town: 'huiyao', kind: 'deliver', to: 'huiyao', need: 1, title: '送貨', reward: 9, deposit: 0, due: day() + 3, status: 'active', prog: 0 }; S.quests.push(q); const B = QB_BOARD.yx_hy; P.x = B.x; P.y = B.y + 1; addItem('parcel', 1); const v = repOf('star'); questClaim(q); const w = repOf('star'), n = S.log.length; facRep('star', .08, '天星買賣'); return { st: q.status, d: w - v, s: +(repOf('star') - w).toFixed(2), n: S.log.length - n }; });
  ok(r.st === 'claimed' && r.d === 2 && r.s === .08 && r.n === 0, '聲望 ' + JSON.stringify(r));

  // 14. 老葛付錢那顆不叫打聽、圖示不同；柳三娘說的是鈕上的字
  r = await ev(() => ({ y: HB.yanlu, q: HB.tc_q, r: HB.rumor, say: TEACH.roam_rumor.say + TEACH.live_bed.say, room: HB.room[1] }));
  ok(r.y[0] !== r.q[0] && r.q[0] !== r.r[0] && r.y[1] !== '打聽' && r.say.includes(`「${r.r[1]}」`) && r.say.includes(`「${r.room}」`), '對話鈕 ' + JSON.stringify(r));

  // 15. 榜關著：鎖旁邊寫幾點開；列表底下露出半列；眼下的開榜時間在第二行、沒被截
  r = await ev(() => { S.t = 1440 * 6 + 22 * 60; for (let i = 0; i < 8; i++) S.quests.push({ id: 'zl' + i, town: 'huiyao', kind: 'collect', item: 'ore_fe', need: 4, title: '收購粗鐵 ×4', reward: 28, due: day() + 3, status: i ? 'open' : 'active', prog: 0 });
    addItem('ore_fe', 4); qbPanel('yx_hy'); const L = panelEl.querySelector('.qbp .list, .list'), b = L.getBoundingClientRect(), h = L.children[0].getBoundingClientRect().height, cut = [...L.children].map(c => (b.bottom - c.getBoundingClientRect().top) / h).find(v => v > 0 && v < 1);
    const o = { t: panelEl.querySelector('h2').innerText, cut, n: L.children.length }; closePanel(); gX().ret = 0; refreshHUD(); const s = [...gnowEl.querySelectorAll('small')].find(x => /開榜/.test(x.innerText)); o.now = s && [s.innerText, s.scrollWidth <= s.clientWidth + 1]; return o; });
  ok(/08:00 開/.test(r.t) && r.cut > .3 && r.cut < .7 && r.now && /^08:00 開榜/.test(r.now[0]), '榜關著 ' + JSON.stringify(r));

  // 16. 傷口：滿血不說發燙、說還沒化膿；血少照舊。路程寫明圖上走路另算
  r = await ev(() => { const f = (hp) => { P.hp = hp; P.sick.om.nong = false; P.sick.wound = { until: S.t + 60 }; sickOmen('nong'); return S.log[S.log.length - 1].t; }; sickFix(); return { a: f(maxHp()), b: f(20), x: qbRoad(2, false), y: qbRoad(2, true) }; });
  ok(!/發燙/.test(r.a) && /還沒化膿/.test(r.a) && /發燙/.test(r.b) && /圖上走路另算/.test(r.x) && !/另算/.test(r.y), '傷口與路程 ' + JSON.stringify(r));

  await b.close();
  if (errs.length) fail.push('頁面錯誤 ' + errs.slice(0, 5).join('｜'));
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('new50 OK');
})();
