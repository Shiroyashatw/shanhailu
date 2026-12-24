// V2-GC：人情與仇、四種介入（殺、告發、送禮、舉薦）、空缺。用法：node v2/tests/ties.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const shots = process.argv[2];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    const who = (id) => S.ents.find(x => x.def === id && !x.dead);
    const at = (d, h) => { S.t = (d - 1) * 1440 + h * 60; };
    const fresh = () => { newGame(); closePanel(); headClose(); at(4, 10); window.TIE_FORCE = {}; P.gold = 500; };
    const near = (e) => { for (const [dx, dy] of DIRS) if (passable(e.x + dx, e.y + dy) && !entAt(e.x + dx, e.y + dy)) { P.x = e.x + dx; P.y = e.y + dy; return; } };
    const ticks = (n) => { for (let i = 0; i < n && !S.over; i++) passTime(2); };

    // ---------- 熟識、人情、仇的效果：店價、口氣、頭上記號、不賣傳聞 ----------
    fresh(); const smith = who('np_shigan'), sp = (x) => buyPrice(smith, 'spear');
    smith.aff = 0; const base = sp(); smith.aff = 16; const known = sp(); smith.aff = 32; const old = sp();
    ok(known < base && old < known, '熟人、老交情沒有折扣：' + [base, known, old]);
    out.price = [base, known, old];
    near(smith); interactPanel(smith); ok(/笑著迎上來/.test(HEAD.line), '老交情的口氣不對：' + HEAD.line); ok(smith._mk && smith._mk.c === 'ty_old', '老交情頭上沒有記號');
    ok(HEAD.rows()[0].some(o => o.act === 'ties'), '頭上沒有「人情…」');
    HEAD.on.ties.call(HEAD); const row = HEAD.rows()[1].map(o => o.act); ok(row.includes('ty_small') && row.includes('ty_big'), '人情那一排沒有送禮：' + row);
    headClose();
    tyAddC('np_shigan', 3, '測試'); ok(sp() > base, '結怨沒加價'); interactPanel(smith); ok(/冷冷地/.test(HEAD.line), '結怨的口氣不對：' + HEAD.line); ok(smith._mk.c === 'ty_feud', '結怨的記號不對'); headClose();
    const inn = who('np_liu'); tyAddC('np_liu', 1, '測試'); const l0 = S.log.length; hearRumor(inn); ok(S.log.slice(l0).some(l => /不肯跟你多說/.test(l.t)), '有仇還賣傳聞');
    // 被看見偷東西：旁人（有職位）記仇
    fresh(); const veg = who('stall_veg'), fish = who('stall_fish'); crime('steal', { victim: fish, seenBy: [veg] });
    ok(tyC('stall_veg') === 2 && tyC('stall_fish') === 3, '被看見偷東西的仇不對：' + [tyC('stall_veg'), tyC('stall_fish')]);
    // 告發盤查：結怨、被通緝時找上他
    P.wanted = 1; lawSt().w = 12; window.TIE_FORCE.inform = true; tyAddC('stall_veg', 2, '測試'); near(veg); interactPanel(veg);
    ok(S.ents.some(g => g._call), '結怨的人沒叫差役'); headClose(); P.wanted = 0; lawSt().w = 0;
    // 血仇攔路：出鎮
    fresh(); tyAddC('np_shigan', 6, '測試'); window.TIE_FORCE.revenge = true; P.x = 40; P.y = 30; const n0 = S.ents.length; tyRevenge();
    ok(S.ents.filter(m => m.tyBy === 'np_shigan').length === 2, '血仇沒派人攔路'); ok(S.ents.length === n0 + 2, '攔路的人數不對');

    // V2-9H 外區：能記人情、仇；接任的接下人情一半、仇六成；兩本帳互不相干
    fresh(); tyAddQ('zn_star', 4, '測試'); tyAddC('zn_tong', 5, '測試'); yhoRetire('zn_star'); yhoRetire('zn_tong');
    ok(tyQ('zn_star') === 2 && tyC('zn_star') === 0 && tyC('zn_tong') === 3 && tyQ('zn_tong') === 0, '外區接任的人情、仇不對：' + [tyQ('zn_star'), tyC('zn_tong')]);

    // ---------- 賒帳、借宿、引薦、作保 ----------
    fresh(); const s2 = who('np_shigan'); s2.aff = 35; near(s2); at(4, 10);
    const i0 = S.shops.hy_smith.findIndex(x => x.n > 0), pr = buyPrice(s2, S.shops.hy_smith[i0].id); P.gold = pr - 6;
    ok(buy(s2, i0, 1) === '', '老交情不能賒帳'); ok(S.ties.debt.np_shigan && S.ties.debt.np_shigan.n === 6, '賒帳沒記：' + JSON.stringify(S.ties.debt));
    for (let i = 0; i < 11; i++) { S.t += 1440; dawn(); }
    ok(!S.ties.debt.np_shigan && tyC('np_shigan') === 2 && tyQ('np_shigan') === -1, '賒帳逾期沒記仇：' + [tyC('np_shigan'), tyQ('np_shigan')]);
    fresh(); const liu = who('np_liu'); liu.aff = 35; P.fat = 60; at(4, 21); tyLodge(liu); ok(P.fat === 0 && S.ties.lodge.np_liu, '老交情借宿沒睡成');
    const l1 = S.log.length; at(5, 21); tyLodge(liu); ok(S.log.slice(l1).some(l => /不方便/.test(l.t)), '三日內又借宿');
    fresh(); const bz = who('np_baizhu'); bz.aff = 20; tyAddQ('np_baizhu', 1, '測試'); tyIntro(bz);
    ok(S.ties.intro.xuanhu === 'np_baizhu' && tyQ('np_baizhu') === 0, '引薦沒花人情'); addItem('herb_zx', 3); ok(guildJoin('xuanhu') === '' && guildRank('xuanhu') === 0, '引薦後入門的東西沒減半');
    ok(GUILD.xuanhu.join.herb_zx === 6, '入門的東西被改掉了');
    const zhou = who('np_zhou'); zhou.aff = 20; tyAddQ('np_zhou', 1, '測試'); tyVouch(zhou); ok(S.ties.vouch && S.ties.vouch.who === 'np_zhou' && tyQ('np_zhou') === -1, '作保不對：' + tyQ('np_zhou'));

    // ---------- 送禮 ----------
    fresh(); const qian = who('np_qian'); qian.aff = 0; near(qian); tyGift(qian, 0); ok(qian.aff === 2 && P.gold === 495, '小禮不對');
    tyGift(qian, 0); ok(P.gold === 495, '十日內又送小禮');
    window.TIE_FORCE.gift = true; tyGift(qian, 1); ok(tyQ('np_qian') === 1 && P.gold === 475, '大禮收了沒記人情：' + P.gold);
    window.TIE_FORCE = { gift: false, report: true, temper: { hy_smith_dep: 'lian' } }; const dep = who('hy_smith_dep'); near(dep); const w0 = lawSt().w; tyGift(dep, 1);
    ok(tyC('hy_smith_dep') === 1 && lawSt().w > w0 && P.gold === 475, '廉的人退禮、報官不對');

    // ---------- 把柄與告發：跟蹤他收錢 → 鎮衙遞狀子 → 差役上門押人 ----------
    fresh(); window.TIE_FORCE = { temper: { np_keeper: 'tan', np_yabo: 'tan' }, noticed: false }; const kp = who('np_keeper'); at(4, 18); near(kp);
    interactPanel(kp); HEAD.on.ties.call(HEAD); ok(HEAD.rows()[1].some(o => o.act === 'ty_tail'), '傍晚沒有「跟蹤」'); headClose();
    tyTail(kp); ok(tyDirt('np_keeper'), '跟蹤貪的人沒拿到把柄'); ok(S.ents.some(m => m.def === 'ty_payer'), '沒看到送錢的人');
    at(5, 10); const z2 = who('np_zhou'); near(z2); interactPanel(z2); HEAD.on.ties.call(HEAD);
    const ex = HEAD.rows()[1].find(o => o.act === 'ty_expose'); ok(ex && ex.arg === 'np_keeper', '鎮衙沒有「告發」'); headClose();
    window.TIE_FORCE.expose = true; const name0 = DEF.np_keeper.n, k0 = P.karma; tyExpose('np_zhou', 'np_keeper');
    ok(S.ties.arrest && S.ents.filter(m => m.tyArr).length === 2, '告成了沒有差役上門'); out.arrestAt = S.ties.arrest && S.ties.arrest.j;
    ok(P.karma > k0 && tyC('np_keeper') === 4, '告發的善惡或仇不對');
    let guard = 0; while (S.ties.arrest && guard++ < 200) ticks(1);
    ok(!S.ties.arrest && DEF.np_keeper.n !== name0, '押走之後沒換人：' + DEF.np_keeper.n);
    ok(S.npc.chron.some(c => c.cause === 'exposed_jail' || c.cause === 'exposed_wanted'), '世間誌沒寫被告發');
    out.arrestTicks = guard;
    // 告不成：反咬
    window.TIE_FORCE = { temper: { np_yabo: 'tan' }, expose: false, bite: true }; tyGotDirt('np_yabo', '測試'); const w1 = lawSt().w; tyExpose('np_zhou', 'np_yabo');
    ok(tyC('np_yabo') === 6 && lawSt().w > w1 && tyHeld('np_yabo'), '告不成沒有反咬或仇不對：' + tyC('np_yabo'));
    // 問他的仇家（同處當差的人）、翻帳
    fresh(); window.TIE_FORCE = { temper: { hy_apoth_dep: 'tan', np_baizhu: 'tan' } }; const bz2 = who('np_baizhu'); bz2.aff = 20;
    ok(tyAskables(bz2).includes('hy_apoth_dep'), '藥師沒能打聽學徒'); tyAsk(bz2, 'hy_apoth_dep'); ok(tyDirt('hy_apoth_dep'), '打聽沒拿到把柄');
    const ab = BLD[BIDX.hy_apoth]; let ck = -1; for (let y = ab.y; y < ab.y + ab.h; y++) for (let x = ab.x; x < ab.x + ab.w; x++) if (OB[K(x, y)] === O.COUNTER) ck = K(x, y);
    at(5, 23); for (const e of S.ents) if (ZN[K(e.x, e.y)] === BIDX.hy_apoth) { e.x = 90; e.y = 30; }
    tyLedger(ck % MW, (ck / MW) | 0); ok(tyDirt('np_baizhu') && countItem('ledger') === 1, '翻帳沒拿到帳冊');

    // ---------- 殺：夜裡上門 ----------
    fresh(); window.TIE_FORCE = { present: true }; at(6, 23); const pj = who('np_pijiang'), bed = DEF.np_pijiang.bed; pj.x = bed[0]; pj.y = bed[1]; pj.st = 's';
    const lb = BLD[BIDX.hy_leather], dk = K(lb.doors[0][0], lb.doors[0][1]); P.x = lb.doors[0][0]; P.y = lb.doors[0][1] + 1;
    UI.lockPrompt('door', dk, 2); const nv = HEAD && HEAD.opts && HEAD.opts.find(o => /夜裡上門/.test(o.label)); ok(nv, '打烊的門沒有「夜裡上門」');
    if (nv) nv.fn(); ok(mdist(P, pj) === 1 && HEAD && HEAD.e === pj && HEAD.sub === 1, '摸進去沒到他床邊、沒展開下手');
    headClose(); crime('assault', { victim: pj, seenBy: [pj] }); ok(tyC('np_pijiang') === 6, '上門沒殺成，仇不是 6：' + tyC('np_pijiang'));
    fresh(); window.TIE_FORCE = { present: false }; at(6, 23); const sm = who('np_shigan'), sb = DEF.np_shigan.bed; sm.x = sb[0]; sm.y = sb[1]; sm.st = 's';
    const db = BLD[BIDX.hy_smith], dk2 = K(db.doors[0][0], db.doors[0][1]); tyNightVisit('np_shigan', dk2, 1);
    ok(S.ties.out.np_shigan > S.t && anchorOf(DEF.np_shigan, 23)[1] === innOf().pos[0], '不在家的人沒去客棧過夜');
    ok(isKid(who('kid_1')) && !talkOpts(who('kid_1'), 0).some(o => o.act === 'ties'), '孩童頭上出現「人情」');

    // ---------- 空缺與舉薦 ----------
    fresh(); seatLeave('np_pijiang', 'migrate'); ok(!isOpen('hy_leather') && tyVacant('hy_leather'), '店主出缺店沒關'); out.vacantLine = festShutLine('hy_leather');
    seatLeave('np_baizhu', 'migrate'); ok(S.npc.seats.np_baizhu.act === 'hy_apoth_dep' && isOpen('hy_apoth') !== false, '藥鋪沒有副手代理');
    P.guild = {}; gd('xuanhu').rank = 0; const gw = guildTake('xuanhu', 0); ok(/不派新差事/.test(gw || ''), '代理的副手照樣派差事：' + gw);
    seatLeave('np_zhou', 'migrate'); const q = S.quests.find(x => x.status === 'open' && qTown(x) === 'huiyao'); if (q) { questTake(q); ok(q.status === 'open', '代理的書吏照樣簽委託'); }
    fresh(); seatLeave('np_keeper', 'migrate'); const sv = who('stall_veg'); sv.aff = 20; const z3 = who('np_zhou'); near(z3);
    interactPanel(z3); HEAD.on.ties.call(HEAD); ok(HEAD.rows()[1].some(o => o.act === 'ty_rec' && !o.dis), '里正那裡沒有「舉薦」'); headClose();
    tyRecommend('np_zhou', 'np_keeper', 'stall_veg', 0); ok(S.ties.rec.np_keeper && S.ties.rec.np_keeper.who === 'stall_veg', '舉薦沒記');
    const vn = DEF.stall_veg.n; window.TIE_FORCE = { rec: true }; S.npc.seats.np_keeper.until = day(); npcDawn('huiyao');
    ok(DEF.np_keeper.n === vn && tyQ('np_keeper') === 2, '舉薦的人沒接任：' + DEF.np_keeper.n + '/' + vn);
    ok(!S.npc.seats.stall_veg.p, '舉薦的人原本的位子沒空出來');

    // ---------- 交委託記人情；世間誌的三格小圖示；說明頁 ----------
    fresh(); at(4, 10); const cq = S.quests.find(x => x.status === 'open' && qTown(x) === 'huiyao' && x.kind === 'collect');
    if (cq) { questTake(cq); addItem(cq.item, cq.need); questClaim(cq); ok(tyQ('np_zhou') === 1, '交委託沒記里正的人情'); }
    who('np_qian').aff = 18; tyAddQ('np_qian', 2, '測試');
    charPanel(); PANEL.tab = 'chron'; renderPanel(); out.icons = document.querySelectorAll('.npc-seats .tyi').length; ok(out.icons >= 20, '世間誌的小圖示太少：' + out.icons);
    const tip = statTip('tieq:np_qian'); ok(/他欠你 2 份/.test(tip), '人情的說明卡不對');
    closePanel(); helpPanel(); ok([...panelEl.querySelectorAll('.tab')].some(t => t.textContent === '人情與位子'), '說明沒有「人情與位子」'); closePanel();
    save(); loadState(localStorage.getItem(SAVE_KEY)); ok(S.ties && S.ties.p.np_qian && S.ties.p.np_qian.q === 2, '存讀檔後人情不見了');
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  // 截圖：頭上「人情…」那一排、世間誌的小圖示、出缺掛牌、差役上門
  if (shots) {
    const snap = async (name, fn) => { await p.evaluate(fn); await p.waitForTimeout(400); await p.screenshot({ path: path.join(shots, name) }); };
    await snap('ties_head.png', () => { newGame(); closePanel(); S.t = 3 * 1440 + 600; const e = S.ents.find(x => x.def === 'np_shigan'); e.aff = 33; tyAddQ('np_shigan', 1, 't'); P.x = e.x - 1; P.y = e.y; interactPanel(e); HEAD.on.ties.call(HEAD); headRender(); });
    await snap('ties_panel.png', () => { headClose(); S.ents.find(x => x.def === 'np_liu').aff = 20; tyAddC('np_qian', 3, 't'); charPanel(); PANEL.tab = 'chron'; renderPanel(); });
    await snap('ties_vacant.png', () => { closePanel(); seatLeave('np_pijiang', 'migrate'); const b = BLD[BIDX.hy_leather]; P.x = b.doors[0][0]; P.y = b.doors[0][1] + 2; });
    await snap('ties_arrest.png', () => { window.TIE_FORCE = { temper: { np_keeper: 'tan' }, expose: true }; tyGotDirt('np_keeper', 't'); tyExpose('np_zhou', 'np_keeper'); for (let i = 0; i < 40 && S.ties.arrest && S.ties.arrest.st === 'go'; i++) passTime(2); const e = S.ents.find(x => x.def === 'np_keeper'); P.x = e.x + 2; P.y = e.y + 1; });
  }
  await b.close();
  const fail = r.fail.concat(errs);
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('OK');
})();
