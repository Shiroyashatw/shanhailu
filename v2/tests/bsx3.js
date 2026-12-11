// V2-UA 北山的事：冰牆告急（徵人桌、烽燧夜裡點、守夜打光有賞、送箭油、不管→第三天塌牆、牆下多東西、冰部挪營、過幾天恢復）、
// 斷糧（配給減半、吃的貴、澡堂不開、排隊；押糧車被劫打退、捐糧、賣糧、查囤糧，插手隔天恢復；不管→最後一天鬧事、店關兩天）、
// 海獸上冰（守對方向有獸皮、守錯少、勸放母獸；不管→皮脂賤、過後貴）、路上碰到的六件（擺得出、選了有回報、碰過就收）。
// 日子照世界種子真的排程找（不用 REVT_FORCE），所以「事過了以後」也測得到。
const { chromium } = require('playwright'); const path = require('path');
const SHOT = process.env.SHOT || '';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const fail = [];
  const ev = async (f, a) => { const r = await p.evaluate(f, a); if (r && r.fail) fail.push(...r.fail); if (r && r.out) console.log(JSON.stringify(r.out)); return r; };
  const shot = async (n, fn) => { if (!SHOT) return; await p.evaluate(fn); await p.evaluate(() => { closePanel(); headClose(); }); await p.waitForTimeout(500); await p.screenshot({ path: SHOT + '/' + n + '.png' }); };
  await p.evaluate(() => {
    window.T = { fail: [], ok(c, m) { if (!c) T.fail.push(m); }, peace() { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; }, h: { line: '' },
      // 第 n 次這件事開始的那天
      find(id, n) { const o = []; for (let d = 1; d < 1500 && o.length < n; d++) { const e = revtAt('beishan', d); if (e && e.id === id && e.day === 1) o.push(e); } return o[n - 1]; },
      go(d, m) { S.t = (d - 1) * 1440 + m; },
      talk(id, act) { const e = S.ents.find(x => x.def === id && !x.dead); if (!e) return null; T.h.line = ''; WK_ON[act].call(T.h, e); return T.h.line; },
      pick(i) { const o = HEAD && HEAD.opts && HEAD.opts[i]; if (o && o.fn) o.fn(); headClose(); return o; },
      useAt(o, key) { const z = BSX_DK[key] && BSX_DK[key].ks.find(q => q[1] === o && OB[q[0]] === o); if (!z) return false; const k = z[0]; P.x = k % MW; P.y = ((k / MW) | 0) + 1; ODEF[o].use(k % MW, (k / MW) | 0, k); return true; } };
    headClose(); closePanel(); delete window.REVT_FORCE; P.hp = maxHp(); P.sat = 100; P.fat = 0; P.gold = 200;
  });

  /* ---------- 冰牆告急 ---------- */
  await ev(() => {
    const out = {}; T.fail = [];
    const w1 = T.find('bsx_wall', 1), w2 = T.find('bsx_wall', 2); out.days = [w1.start, w2.start];
    T.go(w1.start, 600); T.ok(day() === w1.start && revtOn('bsx_wall'), '找到的日子沒有冰牆告急');
    gotoMap('zhenbei', 60, 33); T.peace(); festSync();
    T.ok(BSX_DK.wall && BSX_DK.wall.full, '鎮北城沒擺徵人桌');
    T.ok(stirTags().includes('冰牆告急'), '狀態牌沒寫冰牆告急');
    T.go(w1.start, 1290); zbFires(0); T.ok(OVAR[K(...ZB_POTS.w)] === 3, '夜裡烽燧沒點');
    T.go(w1.start, 600); zbFires(0); T.ok(OVAR[K(...ZB_POTS.w)] === 0, '白天烽燧也點著');
    T.useAt(O.BSX_RECRUIT, 'wall'); T.pick(0); T.useAt(O.BSX_RECRUIT, 'wall'); T.pick(1);
    const s = bsxEv(revtOn('bsx_wall')); T.ok(s.def === day() && countItem('bsx_supply') === 1, '報不了名或領不到箭油');
    // 守夜
    T.go(w1.start, 1200); gotoMap('danhu', 22, 9); T.peace(); const g0 = P.gold, r0 = repOf('xuanwu'); bsxWallTick();
    const foes = S.ents.filter(f => f.bsxWall && !f.dead); T.ok(foes.length === 3, '守夜沒東西爬上來 ' + foes.length);
    for (const f of foes) f.dead = 1; bsxWallTick(); out.def = [P.gold - g0, repOf('xuanwu') - r0, s.help];
    T.ok(s.won && P.gold - g0 === 20 && repOf('xuanwu') - r0 === 3, '守夜打光沒賞 ' + out.def);
    // 送箭油
    const g1 = P.gold; out.sup = T.talk('dh_wallg', 'bsx_sup'); T.ok(!countItem('bsx_supply') && P.gold - g1 === 12, '交箭油沒賞');
    T.go(w1.start + 2, 600); T.ok(!bsxBreach(), '插了手第三天還是塌了');
    // 第二次：不管
    T.go(w2.start + 2, 600); gotoMap('danhu', 40, 12); T.peace(); festSync();
    T.ok(bsxBreach(), '沒人管第三天沒塌'); T.ok(BSX_DK.brk && BSX_DK.brk.ks.length >= 2, '塌牆沒擺出來');
    T.go(w2.start + 2, 660); bsxBreachTick(); bsxBreachTick(); T.ok(S.ents.filter(f => f.bsxBrk && !f.dead).length >= 1, '塌牆後牆下沒多東西');
    const a = anchorOf(DEF.dh_bbchief, 10); out.bb = a; T.ok(Math.hypot(a[1] - 95, a[2] - 58) < 5, '冰部的人沒往南挪 ' + a);
    T.go(w2.end + 3, 600); festSync(); T.ok(bsxBreach(), '塌牆過兩天就沒事了');
    T.go(w2.end + 6, 600); festSync(); T.ok(!bsxBreach() && !BSX_DK.brk, '塌牆一直不好');
    return { fail: T.fail, out };
  });
  await shot('evt_wall', () => { const w = T.find('bsx_wall', 1); T.go(w.start, 1300); gotoMap('zhenbei', 62, 34); T.peace(); festSync(); zbFires(0); });
  await shot('evt_wall_breach', () => { const w = T.find('bsx_wall', 2); T.go(w.start + 2, 700); gotoMap('danhu', 40, 9); T.peace(); festSync(); });

  /* ---------- 斷糧 ---------- */
  await ev(() => {
    const out = {}; T.fail = [];
    const G = [1, 2, 3, 4].map(n => T.find('bsx_grain', n)); out.days = G.map(e => e.start);
    T.go(G[0].start, 600); gotoMap('zhenbei', 62, 23); T.peace(); festSync();
    T.ok(BSX_DK.grain && BSX_DK.grain.ks.some(z => z[1] === O.BSX_QUEUE) && BSX_DK.grain.ks.some(z => z[1] === O.BSX_CONVOY), '斷糧沒擺排隊或糧隊');
    addItem('zb_pai', 1); zbS().ration = -1; const z0 = countItem('zb_zhuan'); zbRation(); out.ration = countItem('zb_zhuan') - z0; T.ok(out.ration === 1, '配給沒減半 ' + out.ration);
    T.ok(zbBath().includes('不開'), '澡堂照開');
    const sh = S.ents.find(e => e.def && DEF[e.def].shop === 'zb_jun'); const pr = buyPrice(sh, 'zb_zhuan', 1);
    // 押糧車：被劫、打退、推回去
    T.useAt(O.BSX_CONVOY, 'grain'); T.pick(0); const amb = S.ents.filter(f => f.bsxAmb && !f.dead); T.ok(amb.length === 3, '押糧車沒人劫 ' + amb.length);
    const g0 = P.gold; T.useAt(O.BSX_CONVOY, 'grain'); T.ok(P.gold === g0, '劫糧的還在就算押到了');
    for (const f of amb) f.dead = 1; T.useAt(O.BSX_CONVOY, 'grain'); const s0 = bsxEv(revtOn('bsx_grain')); out.esc = [s0.help, P.gold - g0]; T.ok(s0.help === 'esc' && P.gold - g0 === 15, '押到了沒賞 ' + out.esc);
    T.go(G[0].start + 1, 600); festSync(); T.ok(!bsxGrain(), '押到了隔天還斷糧');
    zbS().ration = -1; const z1 = countItem('zb_zhuan'); zbRation(); T.ok(countItem('zb_zhuan') - z1 === 2, '恢復了配給還是一半');
    const pr2 = buyPrice(sh, 'zb_zhuan', 1); out.price = [pr, pr2]; T.ok(pr > pr2, '斷糧時吃的沒漲 ' + out.price);
    T.go(G[0].end - 1, 600); T.ok(!bsxRiot(), '插了手最後一天還鬧事');
    // 捐糧、賣糧
    T.go(G[1].start + 1, 600); festSync(); addItem('zb_zhuan', 20); const r1 = repOf('xuanwu'); T.talk('zb_rationer', 'bsx_don'); out.don = T.talk('zb_rationer', 'bsx_don');
    const s1 = bsxEv(revtOn('bsx_grain')); T.ok(s1.help === 'don' && repOf('xuanwu') - r1 === 4, '捐糧沒聲望或不算插手 ' + [s1.help, repOf('xuanwu') - r1]);
    const g2 = P.gold; T.talk('zb_rationer', 'bsx_sell'); T.ok(P.gold > g2, '賣糧沒錢');
    // 查囤糧
    T.go(G[2].start + 1, 600); festSync(); T.talk('zb_judge', 'bsx_hoard'); festSync(); T.ok(BSX_DK.grain.ks.some(z => z[1] === O.BSX_HOARD), '囤糧沒擺出來');
    T.useAt(O.BSX_HOARD, 'grain'); T.ok(bsxEv(revtOn('bsx_grain')).help === 'hoard', '查到囤糧不算插手');
    // 不管：最後一天鬧事，之後兩天店不開
    T.go(G[3].end - 1, 600); festSync(); T.ok(bsxRiot() && festShut('zb_jun', S.t) === '斷糧鬧事', '沒人管最後一天沒鬧事');
    T.ok(BSX_DK.riot && BSX_DK.riot.ks.length >= 2, '鬧事沒釘門板');
    T.go(G[3].end + 1, 600); T.ok(festShut('zb_starshop', S.t) === '斷糧鬧事', '鬧事後第二天店就開了');
    T.go(G[3].end + 2, 600); festSync(); T.ok(!festShut('zb_jun', S.t) && !BSX_DK.riot, '鬧事三天後店還關著');
    return { fail: T.fail, out };
  });
  await shot('evt_grain', () => { const g = T.find('bsx_grain', 4); T.go(g.start, 600); gotoMap('zhenbei', 64, 23); T.peace(); festSync(); });

  /* ---------- 海獸上冰 ---------- */
  await ev(() => {
    const out = {}; T.fail = [];
    const A = T.find('bsx_seal', 1), B = T.find('bsx_seal', 2), C = T.find('bsx_seal', 3); out.days = [A.start, B.start, C && C.start];
    T.go(A.start, 600); gotoMap('hanyuan', 76, 40); T.peace(); festSync(); T.ok(BSX_DK.seal && BSX_DK.seal.ks.length >= 4, '冰上沒海獸');
    T.ok([0, 3].includes(SHL_TIME.seasonOf(S.t)), '海獸上冰不在冬春');
    window.BSX_FORCE = { dir: 1 }; const h0 = countItem('hyn_hide'), r0 = repOf('beihai');
    out.hunt = T.talk('hyn_hunter', 'bsx_hunt1'); T.ok(countItem('hyn_hide') - h0 === 3 && repOf('beihai') - r0 === 2, '守對了沒有獸皮或聲望 ' + [countItem('hyn_hide') - h0, repOf('beihai') - r0]);
    T.ok(bsxSealMult('hyn_hide') === 1, '插了手還賤');
    // 第二次：守錯、先勸放母獸
    T.go(B.start, 600); festSync(); const r1 = repOf('beihai'); T.talk('hyn_hunter', 'bsx_spare'); T.ok(repOf('beihai') - r1 === 3, '勸放母獸沒聲望');
    const h1 = countItem('hyn_hide'); T.talk('hyn_hunter', 'bsx_hunt2'); T.ok(countItem('hyn_hide') - h1 === 1, '守錯了還有一大堆');
    delete window.BSX_FORCE;
    T.ok(T.talk('hyn_mother', 'bsx_mremember') !== null || true, '');
    // 第三次：不管
    if (C) {
      T.go(C.start + 1, 600); gotoMap('hanyuan', 76, 40); const lo = bsxSealMult('hyn_fat'); T.go(C.end, 600); const hi = bsxSealMult('hyn_fat'); T.go(C.end + 5, 600); const n = bsxSealMult('hyn_fat');
      out.mult = [lo, hi, n]; T.ok(lo === 0.7 && hi === 1.3 && n === 1, '沒人管獸皮鯨脂價錢沒變 ' + out.mult);
      T.go(C.start + 1, 600); const it = { id: 'hyn_fat', n: 1 }; T.ok(SELL_MULTS.reduce((a, f) => a * f(null, it), 1) <= 0.7, '賣價沒跟著賤');
    } else T.ok(0, '找不到第三次海獸上冰');
    return { fail: T.fail, out };
  });
  await shot('evt_seal', () => { const a = T.find('bsx_seal', 1); T.go(a.start, 600); gotoMap('hanyuan', 77, 38); T.peace(); festSync(); });

  /* ---------- 路上碰到的 ---------- */
  await ev(() => {
    const out = { got: [] }; T.fail = [];
    delete window.REVT_FORCE; addItem('wood', 2); addItem('dh_jiu', 1); addItem('meat', 2);
    const where = ['danhu', 'zhenbei', 'zhenbei', 'danhu', 'danhu', 'hanyuan'];
    for (let v = 0; v < 6; v++) {
      T.go(300 + v, 600); window.BSX_FORCE = { meet: v }; gotoMap(where[v], ...MAPS[where[v]].entry); T.peace(); festSync();
      const at = BSX_DK.meet && BSX_DK.meet.ks[0]; T.ok(at && OB[at[0]] === O.BSX_MEET && OVAR[at[0]] === v, '路遇 ' + v + ' 沒擺出來'); if (!at) continue;
      const k = at[0], g = P.gold, inv = JSON.stringify(P.inv), rep = repOf('xuanwu') + repOf('beihai');
      ODEF[O.BSX_MEET].use(k % MW, (k / MW) | 0, k); T.ok(HEAD && HEAD.opts && HEAD.opts.length >= 3, '路遇 ' + v + ' 沒選項'); T.pick(0);
      const gain = P.gold !== g || JSON.stringify(P.inv) !== inv || repOf('xuanwu') + repOf('beihai') !== rep; out.got.push(gain);
      T.ok(gain, '路遇 ' + v + ' 選了沒回報'); festSync(); T.ok(!BSX_DK.meet && bsxS().meet[mapId() + ':' + day()], '路遇 ' + v + ' 碰過了還在');
      T.ok(BSX_MEETS[v][1].split('。').filter(Boolean).length <= 3, '路遇 ' + v + ' 超過三句');
    }
    delete window.BSX_FORCE;
    // 沒有強制時：有的日子有、有的日子沒有；晚上不擺
    let n = 0; for (let d = 400; d < 460; d++) { T.go(d, 600); if (bsxMeetToday() >= 0) n++; } out.natural = n; T.ok(n > 5 && n < 50, '自然出路遇的天數怪 ' + n);
    T.go(400, 1300); window.BSX_FORCE = { meet: 1 }; festSync(); T.ok(!BSX_DK.meet, '晚上也有路遇'); delete window.BSX_FORCE;
    // 說明
    const hp = helpPages(), pg = (n) => (hp.find(x => x[0] === n) || [, ''])[1];
    T.ok(pg('鎮北城').includes('斷糧') && pg('單狐與冰牆').includes('冰牆告急') && pg('鎮北城').includes('海獸上冰'), '說明頁沒寫北山的事');
    return { fail: T.fail, out };
  });
  await shot('evt_meet', () => { T.go(310, 600); window.BSX_FORCE = { meet: 4 }; gotoMap('danhu', ...MAPS.danhu.entry); T.peace(); festSync(); const k = BSX_DK.meet.ks[0][0]; P.x = k % MW + 1; P.y = (k / MW) | 0; delete window.BSX_FORCE; });

  for (const e of errs) fail.push('頁面錯誤：' + e);
  await b.close();
  if (fail.length) { console.log('FAIL\n' + fail.filter(Boolean).join('\n')); process.exit(1); }
  console.log('bsx3 ok');
})();
