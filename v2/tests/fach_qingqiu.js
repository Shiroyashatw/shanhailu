// V2-0C 青丘的勢「狐市」：狐帖在九尾石前、桂守成身上也有（排在買賣後面）；五件差事、兩件事件（一件兩家對上）；
// 擺的東西不擋路；19:00 掌燈一盞一盞亮、訊息列只提一次；引狐火真的接 qq2 的狐火；聲望 5 不使障眼法、10 多一攤紅繩攤；
// 紅繩斷了狐市停攤、接上就開；收攤租幫天星狐市扣聲望；送喜帖只在狐嫁女前；存讀檔聲望還在。
// 用法：node v2/tests/fach_qingqiu.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
const shots = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    newGame(); closePanel();
    const calm = () => { P.hp = maxHp(); P.sat = 100; P.fat = 0; S.over = null; S.arrest = null; P.wanted = 0; closePanel(); headClose(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const at = (h, m) => { S.t = Math.floor(S.t / 1440) * 1440 + h * 60 + (m || 0); };
    const logs = (l0) => S.log.slice(l0).map(l => l.t || l.text || l);
    const reach = (sx, sy) => { const seen = new Uint8Array(MW * MH), q = [K(sx, sy)]; seen[q[0]] = 1;
      while (q.length) { const k = q.pop(), x = k % MW, y = (k / MW) | 0; for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy, nk = K(nx, ny); if (inb(nx, ny) && !seen[nk] && passable(nx, ny)) { seen[nk] = 1; q.push(nk); } } } return seen; };
    // 1. 份量
    const T = Object.values(FQ_T).filter(T => T.f === 'huli'), E = Object.values(FE).filter(D => D.f.includes('huli'));
    ok(T.length >= 4 && T.length <= 5, '狐市差事不是四到五件 ' + T.length);
    ok(E.length >= 2 && E.some(D => D.f.length === 1) && E.some(D => D.f.length === 2), '狐市事件不是一件自己的、一件兩家對上');
    ok(fqBoardsOf('huli').some(B => B.x !== undefined) && fqBoardsOf('huli').some(B => B.who === 'qq2_winer'), '狐帖或桂守成的牌子沒登');
    out.n = [T.length, E.length];
    // 2. 樣子擺上、不擋路
    calm(); gotoMap('qingqiu', 56, 2); calm(); at(10); festSync();
    const cnt = (o) => Object.values(OB).filter(x => x === o).length;
    ok(cnt(O.HU_LAMP) === 2 && cnt(O.HU_FLAG) === 2 && cnt(O.HU_POST) === 1 && cnt(O.HU_MARK) === 2, '狐市的件沒擺齊 ' + [cnt(O.HU_LAMP), cnt(O.HU_FLAG), cnt(O.HU_POST), cnt(O.HU_MARK)]);
    ok(OB[K(...HU.board)] === O.FQ_BOARD, '九尾石前沒有狐帖');
    ok(OBJSPR[O.FQ_BOARD].v[FQ_BOARD_V.huli * 2] && OBJSPR[O.FQ_BOARD].v[FQ_BOARD_V.huli * 2 + 1], '狐帖沒有自己的樣子');
    const seen = reach(56, 2);
    ok(DIRS.some(([dx, dy]) => seen[K(HU.board[0] + dx, HU.board[1] + dy)]), '從北口走不到狐帖');
    for (const b of BLD) if (bldOn(b, 'qingqiu')) for (const [x, y] of b.doors) ok(DIRS.some(([dx, dy]) => seen[K(x + dx, y + dy)]), `${b.n} 的門口走不到`);
    for (const id in DEF) { const d = DEF[id]; if (d.map !== 'qingqiu' || /^fe_|^hu_fox/.test(id)) continue; for (const s of d.sched || []) if (!seen[K(s[1], s[2])] && passable(s[1], s[2])) ok(false, `${d.n} 的站位 ${s[1]},${s[2]} 走不到`); }
    ok(/狐帖/.test(SIGNS[K(53, 25)]), '鎮口路牌沒提狐帖');
    const wine = S.ents.find(e => e.def === 'qq2_winer'); const o = talkOpts(wine, 0), ti = o.findIndex(x => x.act === 'trade'), fi = o.findIndex(x => x.act === 'fq_open');
    ok(ti >= 0 && fi === ti + 1, '桂守成頭上的狐市差事不在買賣後面 ' + o.map(x => x.act));
    ODEF[O.FQ_BOARD].use(...HU.board); ok(PANEL && /狐市/.test(document.getElementById('panel').innerText), '撞狐帖沒開狐市的差事面板'); closePanel();
    // 3. 掌燈：白天暗著，19:00 起一盞一盞亮，訊息列一次
    at(18, 50); festSync(); ok(HU_LAMPS.every(([[x, y]]) => OB[K(x, y)] === O.HU_LANOFF), '入夜前燈籠就亮了');
    const lm = S.ents.find(e => e.def === 'qq2_lamp'); const l0 = S.log.length, litAt = [];
    for (let i = 0; i < 100; i++) { S.t++; mapTick({}); festSync(); litAt.push(HU_LAMPS.filter(([[x, y]]) => OB[K(x, y)] === O.QK_LANTERN).length); }
    ok(litAt[15] > 0 && litAt[15] < HU_LAMPS.length && litAt[99] === HU_LAMPS.length, '燈不是一盞一盞亮的 ' + [litAt[15], litAt[99]]);
    ok(logs(l0).filter(l => /一盞一盞亮起來/.test(l)).length === 1, '掌燈的訊息不是只提一次');
    ok(LIGHTS.some(L => L.o === O.HU_LAMP && L.c === FDS_SET.huli.light), '狐面燈柱沒有青白的光');
    out.lamp = [litAt[15], lm ? [lm.x, lm.y] : null];
    // 4. 引狐火：接 qq2 的狐火，不擲結果；帶回九尾石
    calm(); at(22); qq2S().wisp = {}; festSync(); MAPS.qingqiu.tick({});
    const force = (id) => { const T = FQ_T[id], X = fqS(); X.of.huli = [{ k: id + ':' + X.d, id, t: T.gen({ f: 'huli', d: X.d, r: () => 0, pick: (a) => a[0] }) }]; X.took.huli = []; return fqTake('huli', id + ':' + X.d, 'hu_stone'); };
    huS().rep = 3; force('hu_wisp'); const qw = fqMine('huli'); ok(qw && qw.fq === 'hu_wisp', '接不了引狐火');
    const ws = QQ2_WISPS.filter(([x, y]) => OB[K(x, y)] === O.QK_WISP); ok(ws.length >= 2, '夜裡林子裡沒有狐火');
    const px = [P.x, P.y]; qq2WispGo(...ws[0]); ok(qw.t.held === 1 && P.x === px[0] && P.y === px[1], '撞狐火沒跟上或被帶走了');
    ok(OB[K(...ws[0])] !== O.QK_WISP && qq2S().wisp[K(...ws[0])] === qq2NightId(), '引走的狐火還在原處');
    qq2WispGo(...ws[1]); ok(qw.t.held === 2, '第二團沒跟上');
    ok(/放下狐火/.test(ODEF[O.QK_STONE9].hint().act), '九尾石沒提示放下狐火');
    ODEF[O.QK_STONE9].use(); ok(qw.ok && qw.prog === 2, '帶回九尾石沒辦好');
    const g0 = P.gold; fqClaim(qw, 'hu_stone'); ok(!fqMine('huli') && P.gold > g0 && huRep() === 5, '交差沒拿到銀兩或聲望 ' + huRep());
    // 5. 聲望 5：不使障眼法；10：紅繩攤
    ok(logs(0).some(l => /不對你使障眼法/.test(l)), '聲望 5 沒說好處');
    window.QQ2_FAKE = 0; ok(!qq2Stock(0).some(x => ITEMS[x.id].qqFake), '聲望 5 還擺障眼貨'); huS().rep = 4; ok(qq2Stock(0).some(x => ITEMS[x.id].qqFake), '聲望不夠也不擺障眼貨'); delete window.QQ2_FAKE;
    huS().rep = 9; fqRepAdd('huli', 1); ok(logs(0).filter(l => /紅繩攤/.test(l)).length === 1, '聲望 10 沒說紅繩攤');
    festSync(); MAPS.qingqiu.tick({}); festSync();
    ok(cnt(O.QK_STALL) === 4 && S.ents.some(e => e.def === 'hu_fox4' && e.qqFox), '聲望 10 夜裡沒有第四攤 ' + cnt(O.QK_STALL));
    const red = S.ents.find(e => e.def === 'hu_fox4'); P.gold = 500; const ri = (S.shops.hu_red || []).findIndex(x => x.id === 'hu_rope');
    ok(ri >= 0 && buy(red, ri, 1) === '' && countItem('hu_rope') === 1, '紅繩攤買不到紅繩');
    qq2S().bless = -1; MAPS.qingqiu.tick({}); ok(qq2S().bless === qq2NightId(), '帶著紅繩狐火還會騙人');
    at(10); festSync(); MAPS.qingqiu.tick({}); festSync(); ok(!S.ents.some(e => e.def === 'hu_fox4') && cnt(O.QK_STALL) === 0, '白天紅繩攤沒收 ' + [S.ents.some(e => e.def === 'hu_fox4'), cnt(O.QK_STALL), !!HEAD, !!PANEL]);
    // 6. 紅繩斷了：停攤；一道一道接上就開
    calm(); S.face = null; at(21); qq2S().gone = {}; festSync(); MAPS.qingqiu.tick({}); festSync();
    const ev = feStart('fe_hu_rope', 'qingqiu'); festSync(); MAPS.qingqiu.tick({}); festSync();
    ok(cnt(O.QK_STALL) === 0 && !S.ents.some(e => e.qqFox && !e.dead), '紅繩斷了狐市還擺攤 ' + cnt(O.QK_STALL));
    const D = FE.fe_hu_rope, r0 = huRep();
    for (let i = 0; i < 3; i++) { const [dx, dy] = HU_ROPE_AT[i]; const [ax, ay] = D.at.qingqiu; ODEF[O.HU_PROP].use(ax + dx, ay + dy); HEAD.opts[0].fn(); headClose(); }
    ok(!feAt('qingqiu') && ev.res === 'tie' && huRep() === r0 + 3, '三道都接上沒了結 ' + [ev.res, huRep() - r0]);
    festSync(); MAPS.qingqiu.tick({}); festSync(); ok(cnt(O.QK_STALL) === 4, '接上了狐市沒開攤 ' + cnt(O.QK_STALL));
    const fox = S.ents.find(e => e.def === 'qq2_fox1'); ok(S.face.fx.some(x => x.shop === 'qq2_fox1' && x.mult < 1), '接上紅繩沒有便宜一成');
    // 不理：到期自己了結
    S.face = null; feStart('fe_hu_rope', 'qingqiu'); for (let i = 0; i < 4 && feAt('qingqiu'); i++) { S.t = (Math.floor(S.t / 1440) + 1) * 1440 + 7 * 60; feDawn(); }
    ok(!feAt('qingqiu') && /蘭姥/.test(S.face.hist[0].line), '紅繩斷了不理沒結束');
    // 7. 收攤租：幫天星，狐市扣聲望
    calm(); S.face = null; at(15); festSync(); feStart('fe_hu_rent', 'qingqiu'); festSync();
    const sx = S.ents.find(e => e.def === 'fe_husx_qingqiu'); interactPanel(sx); const row = headRows()[0].find(o => /^fe\d/.test(o.act));
    ok(row && /天星聲望 \+2/.test(row.extra) && /狐市聲望 −2/.test(row.extra), '收攤租沒寫明兩邊的聲望');
    const s0 = fqRepOf('star'), h0 = huRep(); HEAD.on[row.act].call(HEAD); headClose();
    ok(fqRepOf('star') > s0 && huRep() === h0 - 2 && !feAt('qingqiu'), '幫天星收租沒扣狐市聲望');
    // 8. 送喜帖只在狐嫁女前五天
    const s = flStart(FLX.nsa_huj), y0 = flYear(S.t) * SHL_DATA.TIME.YEAR_DAYS;
    S.t = (y0 + s - 2) * 1440 + 600; ok(FQ_T.hu_invite.ok(), '狐嫁女前兩天沒有送喜帖');
    S.t = (y0 + s + 3) * 1440 + 600; ok(!FQ_T.hu_invite.ok(), '狐嫁女過了還有送喜帖');
    // 9. 存讀檔、說明頁、勢力面板
    huS().rep = 7; const sv = serialize(); newGame(); ok(huRep() === 0, '新局聲望沒歸零'); ok(loadState(sv) && huRep() === 7, '讀檔後狐市聲望不見了');
    delete S.hu; ok(huRep() === 0 && S.hu.perk === 0, '舊檔沒有 S.hu 補不上');
    ok(helpPages().some(x => x && x[0] === '狐市'), '說明頁沒有狐市');
    fqS().seen.huli = fqS().d; ok(/狐市/.test(facTabRep()), '勢力面板沒有狐市');
    return { fail, out };
  });
  if (shots) {
    const fs = require('fs'); fs.mkdirSync(shots, { recursive: true });
    for (const [n, x, y, h] of [['stone_day', 19, 34, 10], ['stone_night', 19, 34, 22], ['plaza_night', 56, 33, 22]]) {
      await p.evaluate(([x, y, h]) => { closePanel(); gotoMap('qingqiu', x, y); S.t = (Math.floor(S.t / 1440) + 1) * 1440 + h * 60; festSync(); closePanel(); }, [x, y, h]);
      await p.waitForTimeout(400); await p.screenshot({ path: path.join(shots, `hu_${n}.png`) });
    }
  }
  console.log(JSON.stringify(r.out));
  await b.close();
  const all = r.fail.concat(errs);
  if (all.length) { console.log('FAIL\n' + all.join('\n')); process.exit(1); }
  console.log('fach_qingqiu OK');
})();
