// V2-UA 北山的節與活動：大閱（列陣擺設、圍觀、配給多一塊、宵禁延後、演武三場全勝有賞與輸了不能再打、舉石鎖）、
// 長夜火（單狐：守火、暴風雪擋風、講古見聞、熱湯、守到天亮得「長夜不寒」、火滅了就沒有；寒淵：冰燈陣沒點燈沒有）、冰釣會（報名、只算自己的洞、唱名、贏了替的那邊聲望加、輸了沒有）
const { chromium } = require('playwright'); const path = require('path');
const SHOT = process.env.SHOT || '';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (n, fn) => { if (!SHOT) return; await p.evaluate(fn || (() => { closePanel(); headClose(); })); await p.waitForTimeout(500); await p.screenshot({ path: SHOT + '/' + n + '.png' }); };
  const fail = [];
  const ev = async (f, a) => { const r = await p.evaluate(f, a); if (r && r.fail) fail.push(...r.fail); return r; };
  await p.evaluate(() => {
    window.T = { fail: [], ok(c, m) { if (!c) T.fail.push(m); }, peace() { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; },
      at(se, d, m) { return (se * 30 + d - 1) * 1440 + m; }, h: { line: '' },
      talk(id, act) { const e = S.ents.find(x => x.def === id && !x.dead); if (!e) return null; T.h.line = ''; WK_ON[act].call(T.h, e); return T.h.line; } };
    headClose(); closePanel(); P.hp = maxHp(); P.sat = 100; P.fat = 0; P.gold = 200;
    window.REVT_FORCE = { id: 'bsx_seal', day: 1 };   // 北山的事照世界種子排，可能剛好斷糧（配給減半）；這支只測節，把北山的事固定成不相干的那件
  });

  /* ---------- 大閱 ---------- */
  let r = await ev(() => {
    const out = {}; T.fail = [];
    S.t = T.at(2, 20, 600); gotoMap('zhenbei', 66, 62); T.peace(); festSync();
    const n = (o) => FL_KS.filter(z => z[1] === o && OB[z[0]] === o).length;
    out.deco = [n(O.BSX_RANK), n(O.BSX_FLAG), n(O.BSX_DRUM), n(O.BSX_STONE), FL_KS.filter(z => z[1] === O.FL_STALL && OVAR[z[0]] === 10).length];
    T.ok(out.deco[0] >= 5 && out.deco[1] >= 3 && out.deco[2] && out.deco[3] && out.deco[4], '大閱擺設不齊 ' + out.deco);
    T.ok(S.ents.some(e => e.def === 'bsx_dyoff'), '沒有點將的校尉');
    const folk = Object.values(DEF).filter(d => /^zb_/.test(d.id) && d.sched && !d.shop && !d.guard).map(d => anchorOf(d, 10)).filter(a => a && Math.hypot(a[1] - 64, a[2] - 61) <= 3);
    out.crowd = folk.length; T.ok(folk.length >= 2, '城裡的人沒出來看 ' + folk.length);
    T.ok(ZB.shut[0] === 23, '宵禁沒延後 ' + ZB.shut[0]);
    addItem('zb_pai', 1); const z0 = countItem('zb_zhuan'); zbS().ration = -1; zbRation(); out.ration = countItem('zb_zhuan') - z0; T.ok(out.ration === 3, '配給沒多一塊 ' + out.ration);
    T.ok(UD_DO.bsx_dayue && FL_STR.today.bsx_dayue, '日期卡沒有大閱');
    // 演武三場：校尉開場、進圈、打到兩成
    const rep0 = repOf('xuanwu'), g0 = P.gold; out.lines = [];
    for (let i = 0; i < 3; i++) {
      out.lines.push(T.talk('bsx_dyoff', 'bsx_dy'));
      const f = tnFight(), e = tnFightEnt(); if (!f || !e) { T.ok(0, '第 ' + (i + 1) + ' 場沒開打'); break; }
      P.x = 70; P.y = 62; tnFightTick(); T.ok(f.on, '進圈沒開打'); e.hp = 1; tnFightTick();
    }
    out.won = [bsxDyS().r, bsxDyS().prize, countItem('zb_nu'), repOf('xuanwu') - rep0, P.gold - g0];
    T.ok(bsxDyS().r === 3 && countItem('zb_nu') === 1 && repOf('xuanwu') - rep0 >= 8, '演武全勝沒賞 ' + out.won);
    T.ok(T.talk('bsx_dyoff', 'bsx_dy').includes('三場都贏了'), '全勝了還能再打');
    // 舉石鎖（小遊戲直接給結果）
    window.MG_TEST = '好'; const g1 = P.gold, r1 = repOf('xuanwu'); P.x = 74; P.y = 61; const st = FL_KS.find(z => z[1] === O.BSX_STONE); ODEF[O.BSX_STONE].use(st[0] % MW, (st[0] / MW) | 0, st[0]);
    out.lift = [P.gold - g1, repOf('xuanwu') - r1]; T.ok(P.gold - g1 === 6 && repOf('xuanwu') > r1, '舉石鎖沒賞 ' + out.lift);
    T.ok(bsxLiftWhy() === '今天舉過了', '石鎖一天能舉兩次'); delete window.MG_TEST;
    // 看列陣
    const rk = FL_KS.find(z => z[1] === O.BSX_RANK); ODEF[O.BSX_RANK].use(rk[0] % MW, (rk[0] / MW) | 0, rk[0]); T.ok(jwCx().includes('c_bsx_dayue'), '看列陣沒見聞');
    // 隔年：輸一場就不能再打
    S.t = T.at(2, 20, 600) + 120 * 1440; festSync(); T.talk('bsx_dyoff', 'bsx_dy'); P.x = 70; P.y = 62; tnFightTick(); P.hp = 1; tnFightTick();
    out.lose = [bsxDyS().lost, bsxDyWhy()]; T.ok(bsxDyS().lost && bsxDyWhy().includes('輸過'), '輸了還能打 ' + out.lose); P.hp = maxHp();
    // 節過了：擺設收掉、宵禁回 21
    S.t = T.at(2, 22, 600) + 120 * 1440; festSync(); T.ok(!FL_KS.some(z => z[1] === O.BSX_RANK) && ZB.shut[0] === 21, '大閱過了擺設沒收或宵禁沒回');
    console.log(JSON.stringify(out)); return { fail: T.fail };
  });
  if (SHOT) { await p.evaluate(() => { S.t = T.at(2, 20, 600); gotoMap('zhenbei', 68, 63); T.peace(); festSync(); passTime(45, { safe: 1 }); P.x = 66; P.y = 62; festSync(); }); await shot('fest_dayue'); }
  if (SHOT) { await p.evaluate(() => { const st = FL_KS.find(z => z[1] === O.BSX_STONE); P.x = 74; P.y = 61; ODEF[O.BSX_STONE].use(st[0] % MW, (st[0] / MW) | 0, st[0]); bsxDyS().lift = -1; renderPanel(); }); await p.waitForTimeout(300); await p.screenshot({ path: SHOT + '/fest_dayue_lift.png' }); }

  /* ---------- 長夜火：寒淵冰燈陣（沒點燈→沒有）、單狐（守火→有；熱湯、講古、擋風） ---------- */
  r = await ev(() => {
    const out = {}; T.fail = [];
    const night = (m, x, y, each, y0) => { const t0 = T.at(3, 15, 1080) + (y0 || 0); S.t = t0; gotoMap(m, x, y); T.peace(); festSync(); for (let i = 0; i <= 12; i++) { S.t = t0 + i * 60; if (each) each(i); S.t = t0 + i * 60; P.x = x; P.y = y; bsxLnHour(); } };
    delete bsxS().buff.ln;
    night('hanyuan', 34, 68);
    out.lnl = [Object.keys(bsxLnS('hanyuan').h).length, bsxLnS('hanyuan').lamp, bsxS().buff.ln];
    T.ok(bsxS().buff.ln === undefined, '寒淵沒點燈也有長夜不寒 ' + out.lnl);
    // 冰燈陣的擺設、自己的燈
    S.t = T.at(3, 15, 1200); gotoMap('hanyuan', 34, 68); festSync(); const lp = FL_KS.find(z => z[1] === O.BSX_LAMPS);
    T.ok(lp && FL_KS.filter(z => z[1] === O.BSX_LAMPS).length >= 3, '冰燈陣沒擺');
    if (lp) { addItem('hyn_fat', 1); P.x = 34; P.y = 67; ODEF[O.BSX_LAMPS].use(lp[0] % MW, (lp[0] / MW) | 0, lp[0]); festSync(); out.lamp = [bsxLnS('hanyuan').lamp, OVAR[lp[0]]]; T.ok(bsxLnS('hanyuan').lamp && OVAR[lp[0]] === 1, '點不了自己的冰燈 ' + out.lamp); }
    T.ok(T.talk('bsx_ll2', 'bsx_story') && jwCx().includes('c_bsx_ln4'), '冰部老人講古沒見聞');
    // 單狐：火堆、講古、熱湯
    S.t = T.at(3, 15, 1080); gotoMap('danhu', 101, 73); T.peace(); festSync();
    const fp = BSX_DK_LN('bsx_lnf'); T.ok(fp, '單狐沒有長夜的火'); out.fire = fp;
    T.ok(S.ents.filter(e => /^bsx_ln\d/.test(e.def)).length === 4, '火邊的人不齊');
    for (const id of ['bsx_ln1', 'bsx_ln2', 'bsx_ln3']) T.talk(id, 'bsx_story');
    T.ok(['c_bsx_ln0', 'c_bsx_ln1', 'c_bsx_ln2'].every(c => jwCx().includes(c)), '三段講古沒進見聞');
    const t0 = countItem('bsx_tang'); T.talk('bsx_ln0', 'bsx_bowl'); T.talk('bsx_ln0', 'bsx_bowl'); T.ok(countItem('bsx_tang') - t0 === 1, '熱湯不是一碗');
    const w0 = warmPts(); useItem(P.inv.findIndex(i => i.id === 'bsx_tang')); out.tang = warmPts() - w0; T.ok(out.tang === 2, '熱湯沒禦寒 ' + out.tang);
    // 暴風雪：火掉兩格；擋風就不掉
    window.BSX_FORCE = { blizzard: true }; const s = bsxLnS('danhu'); s.fire = 6; S.t = T.at(3, 15, 1200); P.x = fp[0]; P.y = fp[1] + 2; bsxLnHour(); out.bz = [s.fire];
    bsxShield(); bsxLnHour(); out.bz.push(s.fire); T.ok(out.bz[0] === 4 && out.bz[1] === 4, '暴風雪或擋風不對 ' + out.bz);
    delete window.BSX_FORCE;
    // 添柴（撞火堆的選單）
    addItem('wood', 10); s.fire = 2; ODEF[O.BSX_FIRE].use(fp[0], fp[1], K(...fp)); HEAD && HEAD.opts && HEAD.opts[0].fn && HEAD.opts[0].fn(); headClose(); out.wood = s.fire; T.ok(s.fire === 5, '添柴沒加火 ' + s.fire);
    // 守一整夜：火小了就添
    s.h = {}; night('danhu', fp[0], fp[1] + 2, () => { if (s.fire <= 2) bsxAddWood(); });
    out.lnf = [Object.keys(s.h).length, s.out, bsxS().buff.ln, flYear(S.t)];
    T.ok(bsxS().buff.ln === flYear(S.t), '守到天亮沒有長夜不寒 ' + out.lnf);
    S.t = T.at(3, 18, 600); gotoMap('danhu', 70, 50); const wa = warmPts(); delete bsxS().buff.ln; const wb = warmPts(); out.buff = wa - wb; T.ok(wa - wb === 1, '長夜不寒沒禦寒 +1 ' + out.buff);
    // 火滅了：沒有
    S.t = T.at(3, 15, 1080) + 120 * 1440; gotoMap('danhu', 101, 73); festSync(); const s2 = bsxLnS('danhu'); night('danhu', fp[0], fp[1] + 2, null, 120 * 1440);
    out.out = [s2.out, bsxS().buff.ln]; T.ok(s2.out && bsxS().buff.ln === undefined, '火滅了還有長夜不寒 ' + out.out);
    console.log(JSON.stringify(out)); return { fail: T.fail };
  });
  if (SHOT) { await p.evaluate(() => { S.t = T.at(3, 15, 1320); gotoMap('danhu', 101, 74); T.peace(); festSync(); bsxLnS('danhu').fire = 7; festSync(); }); await shot('fest_lnf'); }
  if (SHOT) { await p.evaluate(() => { S.t = T.at(3, 15, 1320); gotoMap('hanyuan', 34, 69); T.peace(); festSync(); bsxLnS('hanyuan').lamp = 1; festSync(); }); await shot('fest_lnl'); }

  /* ---------- 冰釣會 ---------- */
  r = await ev(() => {
    const out = {}; T.fail = [];
    S.t = T.at(0, 5, 480); gotoMap('danhu', 58, 34); T.peace(); festSync();
    T.ok(S.ents.some(e => e.def === 'bsx_ice_j') && S.ents.some(e => e.def === 'bsx_ice_cook'), '冰釣會的人沒來');
    T.ok(BSX_DK.ice && BSX_DK.ice.ks.some(z => z[1] === O.BSX_SCALE), '沒有秤');
    out.sign = T.talk('bsx_ice_j', 'bsx_ice_xw'); T.ok(bsxIceS().sign && bsxIceS().side === 'xw', '報不了名');
    addItem('rod_bamboo', 1); addItem('dh_pick', 1);
    // 開竿前釣的不算
    P.x = 50; P.y = 27; S.t = T.at(0, 5, 500); window.FISH_FORCE = { bite: true, id: 'dh_zun' }; window.BSX_FORCE = { iceW: 999 };
    T.ok(dhPermitWhy('bb') === '', '報了名還不讓在冰部漁場下竿'); dhFish(K(50, 26), 1); T.ok(bsxIceS().best === 0, '開竿前釣的也算了');
    S.t = T.at(0, 5, 560); window.BSX_FORCE = { iceW: 300 }; dhFish(K(50, 26), 1); out.best = bsxIceS().best; T.ok(bsxIceS().best === 300, '比賽時辰釣的沒上秤 ' + out.best);
    // 別的洞不算
    P.x = 76; P.y = 39; window.BSX_FORCE = { iceW: 900 }; fishLand('dh_zun', null); T.ok(bsxIceS().best === 300, '別的洞釣的也算了');
    delete window.FISH_FORCE; delete window.BSX_FORCE;
    const r0 = repOf('xuanwu'), pk = countItem('dh_pick');
    S.t = T.at(0, 5, 665); P.x = 58; P.y = 34; festSync(); out.rank = bsxIceS().ranks; out.win = [repOf('xuanwu') - r0, countItem('dh_pick') - pk];
    T.ok(bsxIceS().aw && bsxIceS().ranks[0][0] === '你' && repOf('xuanwu') - r0 >= 3 && countItem('dh_pick') - pk === 1, '頭名沒獎或沒加聲望 ' + JSON.stringify(out.win));
    out.board = T.talk('bsx_ice_j', 'bsx_ice_res'); T.ok(out.board.includes('1. 你'), '名次牌沒有你');
    // 下一季：替冰部、輸了
    S.t = T.at(1, 5, 480); festSync(); T.talk('bsx_ice_j', 'bsx_ice_bb'); P.x = 50; P.y = 27; S.t = T.at(1, 5, 560); window.FISH_FORCE = { bite: true, id: 'fish_small' }; window.BSX_FORCE = { iceW: 3 }; dhFish(K(50, 26), 1);
    delete window.FISH_FORCE; delete window.BSX_FORCE;
    const b0 = repOf('beihai'); S.t = T.at(1, 5, 665); festSync(); out.lose = [bsxIceS().ranks.findIndex(x => x[0] === '你'), repOf('beihai') - b0];
    T.ok(out.lose[0] > 2 && out.lose[1] === 0, '輸了還加聲望 ' + out.lose);
    // 不是那天：沒人
    S.t = T.at(1, 6, 600); festSync(); T.ok(!S.ents.some(e => e.def === 'bsx_ice_j') && !(BSX_DK.ice), '不是冰釣會也擺著');
    // 說明
    const hp = helpPages(), pg = (n) => (hp.find(x => x[0] === n) || [, ''])[1];
    T.ok(pg('鎮北城').includes('大閱') && pg('單狐與冰牆').includes('長夜火') && pg('鎮北城').includes('冰燈陣') && pg('單狐與冰牆').includes('冰釣會'), '說明頁沒寫');
    console.log(JSON.stringify(out)); return { fail: T.fail };
  });
  if (SHOT) { await p.evaluate(() => { S.t = T.at(2, 5, 580); gotoMap('danhu', 50, 27); T.peace(); festSync(); for (const e of S.ents) if (e.def === 'dh_bbfish') { e.x = 62; e.y = 27; } }); await shot('act_icefish'); }

  for (const e of errs) fail.push('頁面錯誤：' + e);
  await b.close();
  if (fail.length) { console.log('FAIL\n' + fail.filter(Boolean).join('\n')); process.exit(1); }
  console.log('bsx2 ok');
})();
