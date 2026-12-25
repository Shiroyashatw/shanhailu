// V2-9R 系統連動巡檢：換了人之後的名字、三座驛站的斷路、趕集日接到城外、說明頁與消息、貨單。用法：node v2/tests/link9r.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const shots = process.argv[2], b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [], fail = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && S.ents);
  const run = async (name, f, arg) => { try { for (const m of await p.evaluate(f, arg)) fail.push(name + '：' + m); } catch (e) { errs.push(name + ' EVAL ' + e.message.slice(0, 400)); } };
  const pic = async (n) => { if (shots) await p.screenshot({ path: path.join(shots, n + '.png') }); };

  // 1. 名字：沒換人時一字不動；全部換過以後，消息、請教、心事、路過說的話、說明頁都是現任的名字；重開一局就回來
  await run('名字', () => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); }; newGame(); closePanel();
    ok(GDATA.WAYS.live_sick.text.includes('白朮') && !yrOld('白朮') && yrNow('白朮、丁老七') === '白朮、丁老七', '沒換人就動了字');
    const duo = CHAT_DUO.length, n0 = {}; for (const id of YR_IDS) n0[id] = DEF[id].n;
    for (const id of YR_IDS) { seatLeave(id, 'retire'); if (!S.npc.seats[id].p) seatFill(id); } seatApply();
    const old = YR_IDS.filter(id => DEF[id].n !== n0[id]); ok(old.length > 60, '沒換到人 ' + old.length);
    const now = YR_IDS.map(id => DEF[id].n).join('|'), bad = (s) => { const t = String(s).replace(new RegExp(now + '|石敢當', 'g'), ''); return old.some(id => t.includes(n0[id])); };
    const walk = (o, at) => { if (typeof o === 'string') { if (bad(o)) F.push(at + '：' + o.slice(0, 30)); } else if (o && typeof o === 'object') for (const k in o) if (k !== 'n') walk(o[k], at + '.' + k); };
    walk(GDATA.WAYS, 'WAYS'); walk(TEACH, 'TEACH'); walk(DP_TALK, 'DP_TALK'); walk(HEART, 'HEART'); walk(STR, 'STR');
    ok(GDATA.WAYS.live_sick.text.includes(DEF.np_baizhu.n) && TEACH.live_sick.goal.t.includes(DEF.np_baizhu.n), '沒換成現任的名字');
    ok(!CHAT_DUO.some(q => bad(q[1]) || bad(q[2])) && CHAT_DUO.length > 100, '兩人的閒聊還提到離任的人 ' + CHAT_DUO.length);
    for (const id in DEF) if (!SEAT[id]) for (const s of DEF[id].lines || []) if (bad(s)) F.push(id + ' 的話：' + s);
    // 站在他旁邊聽得到的話
    let heard = 0; for (const e of S.ents.filter(e => e.k === 'npc').slice(0, 60)) for (const x of lnLines(e, lnCtx())) { heard++; if (bad(x.s)) F.push(e.def + ' 說：' + x.s); } ok(heard > 30, '沒收到話 ' + heard);
    for (const [t, h] of helpPages()) if (bad(h.replace(/<[^>]+>/g, ''))) F.push('說明頁 ' + t);
    const o = serialize(); newGame(); loadState(o); ok(yrOld('白朮') && GDATA.WAYS.live_sick.text.includes(DEF.np_baizhu.n), '讀檔後沒換');
    newGame(); closePanel(); ok(GDATA.WAYS.live_sick.text.includes('白朮') && CHAT_DUO.length === duo, '重開一局名字沒回來');
    return F.slice(0, 12);
  });

  // 2. 驛站：白災、霉雨、瘴潮各堵一站（領、叫都不通），做滿三處就通；別的站照常；沒事的時候不擋
  await run('驛站', () => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); };
    for (const [id, m, st, other] of [['bai', 'zhenbei', 'bei', 'nan'], ['mei', 'zhendong', 'dong', 'nan'], ['zhang', 'zhennan', 'nan', 'dong']]) {
      newGame(); closePanel(); P.gold = 900; gotoMap(m, ...MAPS[m].entry); const why = YR_CUT[id][3];
      const herd = (at) => { zqS().herd = [{ k: 'horse', n: '試', at, d: 1 }]; };
      window.YG_FORCE = { id, day: YG_EV[id].len ? 4 : 1 }; const d = [1, 2, 3, 4, 5, 6, 7].find(d => { window.YG_FORCE = { id, day: d }; const e = ygAt(id, day()); return e && e.p === 1; }); ok(d, id + ' 沒有正日');
      herd(other); ok(xrHaul(0, st) === why, id + ' 沒擋領'); herd(st); ok(xrHaul(0, other) === why, id + ' 沒擋從那一站運出'); ok(zqS().herd.length === 1 && P.gold === 900, id + ' 擋了還扣錢');
      ok(xrCall(st) === why, id + ' 沒擋叫'); herd('hy'); ok(xrHaul(0, other) !== why, id + ' 別的路也擋了');
      const e = ygAt(id, day()); S.yg = S.yg || {}; S.yg.r = Object.assign(S.yg.r || {}, { [id]: { st: e.start, dn: Object.fromEntries([1, 2, 3].map(i => [`${m}:${YR_CUT[id][2]}:${i}`, 1])) } }); herd('hy'); ok(ygDone(e, YR_CUT[id][2], m) === 3 && xrHaul(0, st) !== why, id + ' 做滿三處還擋'); S.yg.r = {};
      window.YG_FORCE = null; herd('hy'); ok(xrHaul(0, st) !== why, '平常也擋');
      ok(JSON.stringify(YG_EV[id].acts).includes(YR_CUT[id][2]), id + ' 沒有這件事可做');
    } return F;
  });

  // 3. 趕集日：那一天城外的攤子八折、路上的人多、會提起；平常日子原價；崑崙、海外沒有鎮就不動
  await run('趕集', () => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); }; newGame(); closePanel(); window.DYN2_TEST = 1; SHL_TIME.wxEventAt = () => null; SHL_TIME._force({ wx: 'clear' });
    const m = Object.keys(YB_REG).find(k => YB_REG[k] === 'dong' && YB_SLOT[k]); gotoMap(m, ...MAPS[m].entry); const kind = Object.keys(YB_KIND).find(k => YB_KIND[k].r === 'dong' && YB_KIND[k].opts.some(o => o.gold && o.get && o.who));
    const t0 = S.t, at = (fair, h = 11) => { for (let d = 40; d < 80; d++) { S.t = d * 1440 + h * 60; if (xvFair('zhendong') === fair) return true; } return false; };
    const slot = ybPut(kind, m, 0), price = () => ybCtx(slot).list.find(([o]) => o.gold && o.get);
    ok(at(false) && !yrFair(), '平常也算趕集'); let a, w0; try { a = price(); } catch (e) { F.push('ybCtx ' + e.message); return F; }
    ok(at(true) && yrFair() === 'zhendong', '趕集日沒認出來'); const c = price(), w1 = rfWx(S.t), f0 = yrFair; yrFair = () => ''; w0 = rfWx(S.t); yrFair = f0;
    ok(c[0].gold === Math.ceil(a[0].gold * .8) && /趕集價/.test(c[0].l) && !/趕集價/.test(a[0].l) && c[1] === a[1], `價不對 ${a[0].gold}→${c[0].gold}`); ok(Math.abs(w1 / w0 - 1.5) < .01, '路上沒變多 ' + w0 + '→' + w1);
    ok(/趕集/.test(rfNews({ rf: { i: 2, t0: 0 } })), '路人沒提起'); ok(at(true, 20) && !yrFair(), '散了還算'); S.t = t0;
    const k = Object.keys(YB_REG).find(k => YB_REG[k] === 'kun'); gotoMap(k, ...MAPS[k].entry); ok(!yrFair(), '崑崙也算'); SHL_TIME._force({}); return F;
  });

  // 4. 消息：六則聽得到、出得來、做到會打勾；沒做到不會自己打勾
  await run('消息', () => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); }; newGame(); closePanel();
    for (const id of ['yr_fair', 'yr_buddy', 'yr_bounty', 'yr_mount', 'yr_fog', 'yr_race']) { const w = GW[id]; ok(w && w.text && w.rumor.length && !w.done(), id + ' 一開始就算做到'); if (w.go && w.go.b) ok(BIDX[w.go.b] !== undefined, id + ' 去處不存在'); w.need(); }
    SHL_TIME._force({ wx: 'fog' }); gotoMap('wild', 86, 46); S.t = 3 * 1440 + 7 * 60; mapStepped(); ok(GW.yr_fog.done(), '走在霧裡沒記'); SHL_TIME._force({});
    S.t = 10 * 1440 + 600; ok(['yr_fair', 'yr_bounty', 'yr_mount', 'yr_fog', 'yr_race'].every(id => GW[id].need()), '日子到了還聽不到'); return F;
  });

  // 5. 貨單：釣得到魚的鎮買得到竿和餌；六座鎮城都有油罐；渡陰關買得到項圈
  await run('貨單', () => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); }, has = (s, i) => SHOPS[s].stock.filter(q => q[0] === i).length === 1;
    for (const s of ['dy_market', 'zx_market', 'zb_starshop', 'zd_starshop']) for (const i of [s === 'dy_market' ? 'rod_good' : s === 'zb_starshop' ? 'worm' : 'rod_bamboo', 'worm', 'ex_oil']) ok(has(s, i), s + ' 沒有 ' + i);
    for (const s of ['xk_shop', 'zy_fish', 'qq2_fish']) ok(has(s, 'worm'), s + ' 沒有蚯蚓'); ok(has('zn_s_star', 'ex_oil') && has('hy_market', 'ex_oil') && has('dy_xbche', 'xm_quan'), '油罐或項圈');
    newGame(); closePanel(); for (const [s, i] of [['zd_starshop', 'worm'], ['dy_xbche', 'xm_quan']]) ok(S.shops[s].some(q => q.id === i), s + ' 開局貨架上沒有 ' + i); return F;
  });

  // 6. 說明頁：真的按 H 打開，新的三頁與改過的幾頁都不用捲；寫的鍵真的有用
  await p.evaluate(() => { newGame(); closePanel(); }); await p.keyboard.press('KeyH'); if (!await p.evaluate(() => !!PANEL)) fail.push('按 H 沒開說明');
  for (const [n, want] of [['基本操作', /拿火把點面前/], ['生活', /那一區最近的鎮/], ['市集', /日數的尾數/], ['同行', /他不會死/], ['委託與懸賞', /追痕人/], ['製作與術', /外區另有 14 種/], ['外區的大事', /點艾盆滿三處/], ['勢力與城況', /鎮上的繁榮/], ['馬與驛站', /坐騎最多 6 匹/]]) {
    await run(n, ([n, src]) => { const F = [], j = helpPages().findIndex(q => q[0] === n); if (j < 0) return ['沒有這頁']; PANEL.on.pg.call(PANEL, j); renderPanel(); const E = document.querySelector('#panel') || document.body;
      if (!new RegExp(src).test(document.body.innerText)) F.push('字沒出來'); if (!HELP_GROUP.some(g => g.includes(n)) && !(n in HELP_CAT)) F.push('沒有分到組');
      if (n !== '馬與驛站') for (const e of E.querySelectorAll('*')) if (/auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 2) F.push(`要捲 ${e.scrollHeight}/${e.clientHeight}`); return F; }, [n, want.source]);
    await pic('help_' + { 基本操作: 'keys', 生活: 'life', 市集: 'market', 同行: 'buddy', 委託與懸賞: 'board', 製作與術: 'craft', 外區的大事: 'event', 勢力與城況: 'city', 馬與驛站: 'mount' }[n]);
  }
  await p.keyboard.press('Escape');
  console.log(JSON.stringify({ fail, errs })); await b.close(); if (fail.length || errs.length) process.exit(1); console.log('LINK9R OK');
})().catch(e => { console.error(e); process.exit(1); });
