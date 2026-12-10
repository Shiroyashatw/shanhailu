// V2-YA 釣魚大賽（魚會、冰釣會）：告示、當天佈場與隔天收場、報名、位子有差、限時內在號樁上釣的才算、對手的成績隨時間出現、
// 名次（玩家第一／墊底）、頒獎、停辦、舊檔、冰釣會。截圖存 /tmp/claude-0/s/256272881378/scratchpad/ya/（環境變數 YA_SHOTS 可改）。失敗結束碼 1。
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html'), SHOTS = process.env.YA_SHOTS || '/tmp/claude-0/s/256272881378/scratchpad/ya';
(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.NO_TUT = 1; window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const fail = [], ev = (f, a) => p.evaluate(f, a);
  const shot = async (n) => { await p.waitForTimeout(300); await p.screenshot({ path: path.join(SHOTS, `${n}.png`) }); };
  // 共用：到某時刻、某格，走幾步讓人到齊
  await ev(() => {
    window.T = (y, s, d, h) => ((y * 4 + s) * 30 + d - 1) * 1440 + Math.round(h * 60);
    window.GO = (t, x, y, n) => {
      for (const s of SAYS.slice()) sayDrop(s); closePanel(); headClose(); S.over = 0; S.arrest = null; P.wanted = 0; P.hp = maxHp(); P.fat = 0; P.sat = 90; P.cold = 0;
      S.t = t; if (mapId() !== 'wild') gotoMap('wild', x, y); P.x = x; P.y = y; P._path = null; S.t = t;
      for (let i = 0; i < (n || 0); i++) { festSync(); npcSync(); endTurn(); }
      S.t = t; P.x = x; P.y = y; festSync(); npcSync(); closePanel(); headClose(); draw(performance.now()); refreshHUD();
    };
    window.YU_OFF = false;
  });

  // 1. 告示：前三天起南門外與橋頭貼告示、日期卡有提示；前四天沒有
  let r = await ev(() => {
    const o = {};
    GO(T(0, 1, 21, 10), 45, 39, 1); o.d4 = YU_NOTICE_AT.map(([x, y]) => OB[K(x, y)] === O.YU_NOTICE);
    GO(T(0, 1, 22, 10), 45, 39, 1); o.d3 = YU_NOTICE_AT.map(([x, y]) => OB[K(x, y)] === O.YU_NOTICE);
    o.date = $('c-date').textContent; o.hint = objHint(K(45, 37)); o.gossip = yuGossip();
    o.cal = fjCal().some(e => e.id === 'yuhui') && fjCal().some(e => e.id === 'binghui');
    o.help = helpPages().some(g => g[0] === '賽事' && String(g[1]).includes('魚會'));
    return o;
  });
  if (r.d4.some(Boolean)) fail.push('前四天就貼了告示');
  if (!r.d3.every(Boolean)) fail.push('前三天沒貼告示 ' + r.d3);
  if (!/魚會/.test(r.date)) fail.push('日期卡沒提魚會 ' + r.date);
  if (!r.hint || !r.hint.act) fail.push('告示沒有 objHint');
  if (!/魚會/.test(r.gossip)) fail.push('前幾天的閒話沒提魚會 ' + r.gossip);
  if (!r.cal || !r.help) fail.push('歲時表或說明頁沒有魚會');

  // 2. 當天佈場（秤台、號樁、攤子、人），開賽前全景
  await ev(() => { userZoom = -1; resize(); });
  r = await ev(() => {
    GO(T(0, 1, 25, 6.3), 35, 27, 4);
    const M = yuMeet(), o = { M: !!M, seats: M && M.seats };
    o.deco = OB[K(31, 32)] === O.YU_BOARD && OB[K(32, 32)] === O.YU_TABLE && OB[K(34, 32)] === O.YU_SCALE && YU_STAKE_AT.every(([x, y]) => OB[K(x, y)] === O.YU_STAKE);
    o.npc = YU_NPC.filter(id => S.ents.some(e => e.def === id)).length;
    o.foeSeat = M.seats.every((si, i) => { const e = S.ents.find(x => x.def === 'yu_f' + i); return e && e.x === YU_SEATS[si][0] && e.y === YU_SEATS[si][1]; });
    // 撞上去有事的物件都有說明
    o.hints = [O.YU_BOARD, O.YU_TABLE, O.YU_SCALE, O.YU_RACK, O.YU_FLAG, O.YU_STAKE, O.YU_STALL, O.YU_NOTICE].map(ob => { const k = [...Array(MW * MH).keys()].find(q => OB[q] === ob); const h = k !== undefined && objHint(k); return h && h.act ? '' : ODEF[ob].n; }).filter(Boolean);
    o.bait = FL_GOODS.yu_bait.length && FL_GOODS.yu_food.length;
    return o;
  });
  if (!r.M || !r.deco) fail.push('魚會當天沒佈場 ' + JSON.stringify(r));
  if (r.npc !== 8) fail.push('魚會的人沒到齊 ' + r.npc);
  if (!r.foeSeat) fail.push('對手沒坐在號樁上');
  if (r.hints.length) fail.push('這些物件沒有 objHint：' + r.hints);
  await shot('ya_1_before');

  // 3. 報名（規矩用說的）、位子有差
  r = await ev(() => {
    const o = {}, M = yuMeet(), h = S.ents.find(e => e.def === 'yu_host'); P.gold = 100;
    P.x = h.x; P.y = h.y + 1; UI.interact(h); o.btn = HEAD.rows()[0].map(b => b.act);
    HEAD.on.yu_sign.call(HEAD); o.line = HEAD.line; o.paid = 100 - P.gold; o.tag = countItem('yu_tag'); o.sign = yuCur(M).sign;
    HEAD.on.yu_seat.call(HEAD); o.seatLine = HEAD.line; headClose();
    o.panel = !!PANEL; closePanel();
    // 位子：深水比淺灘咬得慢、斤兩倍數大；大魚位子 10 點也上得來肥鯉，淺灘不行
    const vs = fishSpots().filter(s => s.yu !== undefined), sh = vs.find(s => YU_SEATS[s.yu][2] === 'shen'), qi = vs.find(s => YU_SEATS[s.yu][2] === 'qian');
    S.t = M.d0 + 600; o.bite = [fishBiteP(sh, 'worm'), fishBiteP(qi, 'worm')];
    o.carp = [FISH_KINDS.fish_carp.ok(fishCtx(sh)), FISH_KINDS.fish_carp.ok(fishCtx(qi))];
    o.hintDiff = objHint(K(...YU_STAKE_AT[sh.yu])).st !== objHint(K(...YU_STAKE_AT[qi.yu])).st;
    S.t = M.d0 + 400;
    return o;
  });
  if (!r.btn.includes('yu_sign') || r.paid !== 5 || r.tag !== 1 || !r.sign) fail.push('報名不對 ' + JSON.stringify(r));
  if (!/規矩/.test(r.line) || !/空著/.test(r.seatLine)) fail.push('主事沒講規矩或位子');
  if (r.panel) fail.push('報名跳了面板');
  if (!(r.bite[0] < r.bite[1])) fail.push('深水沒比淺灘咬得慢 ' + r.bite);
  if (!(r.carp[0] && !r.carp[1])) fail.push('大魚位子的肥鯉不對 ' + r.carp);
  if (!r.hintDiff) fail.push('號樁看不出位子的差別');

  // 4. 限時、號樁上的才算；對手的成績隨時間出現；比賽中全景、角落的前三名
  r = await ev(() => {
    const o = {}, M = yuMeet(), C = yuCur(M), free = [0, 1, 2, 3, 4, 5].filter(i => !M.seats.includes(i)), [sx, sy] = YU_SEATS[free[0]];
    addItem('rod_bamboo', 1); addItem('worm', 20);
    const cast = () => { window.FISH_FORCE = { bite: 1, id: 'river_fish' }; tryMove(-1, 0); window.FISH_FORCE = null; P.x = sx; P.y = sy; };
    P.x = sx; P.y = sy; S.t = M.s - 30; cast(); o.early = C.c.length;
    // 不在號樁上：號樁北邊一格的岸
    S.t = M.s + 10; P.x = sx; P.y = sy - 1; if (passable(sx, sy - 1) && fishWaterAt(sx - 1, sy - 1)) { window.FISH_FORCE = { bite: 1, id: 'river_fish' }; tryMove(-1, 0); window.FISH_FORCE = null; } o.off = C.c.length;
    P.x = sx; P.y = sy; S.t = M.s + 20; cast(); cast(); o.inTime = C.c.length;
    o.foe = [M.s + 5, M.s + 120, M.e].map(t => { S.t = t; return yuRows(M, C).filter(x => !x.me).reduce((s, x) => s + x.c.length, 0); });
    S.t = M.s + 130; const mid = free.slice().sort((a, b) => Math.abs(YU_SEATS[a][1] - 27) - Math.abs(YU_SEATS[b][1] - 27))[0]; GO(S.t, YU_SEATS[mid][0], YU_SEATS[mid][1], 2); P.fx = -1; draw(performance.now());
    o.mini = !document.getElementById('yu-mini').hidden && document.querySelectorAll('#yu-mini .ym').length >= 3;
    o.seat = sx + ',' + sy;
    return o;
  });
  if (r.early !== 0) fail.push('開鑼前釣的也算了');
  if (r.off !== 0) fail.push('不在號樁上釣的也算了');
  if (r.inTime !== 2) fail.push('限時內在號樁上釣的沒算 ' + r.inTime);
  if (!(r.foe[0] <= r.foe[1] && r.foe[1] <= r.foe[2] && r.foe[2] > r.foe[0])) fail.push('對手的成績沒隨時間出現 ' + r.foe);
  if (!r.mini) fail.push('比賽中沒有角落的前三名');
  await shot('ya_2_during');

  // 秤台近景、名次牌面板
  await ev(() => { userZoom = 1; resize(); GO(S.t, 33, 34, 0); });
  await shot('ya_3_scale');
  await ev(() => { userZoom = 0; resize(); P.x = 31; P.y = 33; interactObj(31, 32); });
  r = await ev(() => ({ panel: !!PANEL && PANEL.render().title.includes('名次牌'), rows: document.querySelectorAll('.yup .yrow').length }));
  if (!r.panel || r.rows !== 10) fail.push('名次牌面板不對 ' + JSON.stringify(r));
  await shot('ya_4_board');

  // 5. 收竿後過秤：玩家第一（帳上最大一尾改成 15 斤）→ 唱名、頒獎（好竿子、銀兩、魚湯），之後收竿鑼後釣的不算
  r = await ev(() => {
    closePanel(); const o = {}, M = yuMeet(), C = yuCur(M);
    S.t = M.e + 20; P.x = YU_SEATS[C.c[0][3]][0]; P.y = YU_SEATS[C.c[0][3]][1]; window.FISH_FORCE = { bite: 1, id: 'river_fish' }; const n0 = C.c.length; tryMove(-1, 0); window.FISH_FORCE = null; o.late = C.c.length - n0;
    C.c[0][1] = 240; const g0 = P.gold, h = S.ents.find(e => e.def === 'yu_host'); P.x = h.x; P.y = h.y + 1; UI.interact(h);
    o.weighBtn = HEAD.rows()[0].some(b => b.act === 'yu_weigh'); HEAD.on.yu_weigh.call(HEAD);
    const H = yuS().hist[yuS().hist.length - 1]; o.rank = H && H.rank; o.gold = P.gold - g0;
    o.rod = P.inv.some(i => i.id === 'rod_good' && i.by === YU.ROD_BY); o.rodName = afName(P.inv.find(i => i.id === 'rod_good') || {});
    o.soup = countItem('yu_soup'); o.got = document.querySelectorAll('.yup .ygot span').length; o.best = yuS().best;
    // 再唱名一次不會再給
    o.again = yuAward(M, C);
    return o;
  });
  if (r.late !== 0) fail.push('收竿後釣的也算了');
  if (!r.weighBtn) fail.push('收竿後主事沒有「過秤」');
  if (r.rank !== 1 || !r.rod || r.rodName !== '青篾竿' || r.gold < 30 || r.soup !== 1 || r.best !== 1) fail.push('玩家第一的頒獎不對 ' + JSON.stringify(r));
  if (!r.got) fail.push('頒獎面板沒列出拿到的東西');
  if (r.again) fail.push('唱名兩次');
  await shot('ya_5_award');

  // 6. 隔天收場；鎮上幾天內的閒話提到名次；見聞錄、一生走過的路
  r = await ev(() => {
    closePanel(); GO(T(0, 1, 26, 10), 40, 36, 2);
    return { board: OB[K(31, 32)] === O.YU_BOARD, stake: YU_STAKE_AT.some(([x, y]) => OB[K(x, y)] === O.YU_STAKE), npc: S.ents.some(e => /^yu_/.test(e.def)),
      gossip: yuGossip(), lore: jwCx().includes('c_yu_jiang'), mile: GDATA.MILE.live_yu2.ok() };
  });
  if (r.board || r.stake || r.npc) fail.push('隔天沒收場 ' + JSON.stringify(r));
  if (!/頭名/.test(r.gossip)) fail.push('事後閒話沒提名次 ' + r.gossip);
  if (!r.lore || !r.mile) fail.push('見聞錄或一生走過的路沒記 ' + JSON.stringify(r));

  // 7. 墊底：第二年報了名一尾沒釣，睡過收竿，自動唱名，只拿魚湯
  r = await ev(() => {
    const M = yuMeetOf('yuhui', 1); GO(M.d0 + 400, 34, 34, 2);
    const h = S.ents.find(e => e.def === 'yu_host'); P.x = h.x; P.y = h.y + 1; UI.interact(h); HEAD.on.yu_sign.call(HEAD); headClose();
    const soup = countItem('yu_soup'), g0 = P.gold; S.t = M.aw + 5; npcSync();
    const H = yuS().hist[yuS().hist.length - 1];
    return { key: H.key, rank: H.rank, of: H.of, soup: countItem('yu_soup') - soup, gold: P.gold - g0 };
  });
  if (r.key !== 'yuhui:1' || r.rank !== 5 || r.of !== 5 || r.soup !== 1 || r.gold !== 0) fail.push('墊底的唱名不對 ' + JSON.stringify(r));

  // 8. 停辦：獸潮那幾天、灰窯有大事件；停辦當天只貼告示、沒人來、主事不收報名
  r = await ev(() => {
    window.YU_OFF = undefined; const M = yuMeetOf('yuhui', 2), o = {};
    S.tide = { start: Math.floor(M.d0 / 1440) + 1, end: Math.floor(M.d0 / 1440) + 3 };
    GO(M.d0 + 480, 36, 34, 3);
    o.off = yuOff('yuhui'); o.board = OB[K(31, 32)] === O.YU_BOARD; o.notice = OVAR[K(33, 32)] === 2 && OB[K(33, 32)] === O.YU_NOTICE; o.npc = S.ents.some(e => /^yu_/.test(e.def));
    o.today = FL_STR.today.yuhui; o.spots = fishSpots().some(s => s.yu !== undefined);
    S.tide = null; o.stay = yuOff('yuhui');   // 當天定了就不變
    o.evt = typeof evtBusy === 'function';
    window.YU_OFF = false; return o;
  });
  if (!r.off || r.board || !r.notice || r.npc || r.spots) fail.push('獸潮沒停辦 ' + JSON.stringify(r));
  if (!/停辦/.test(r.today) || !r.stay) fail.push('停辦的公告或當天定下來不對 ' + JSON.stringify(r));

  // 9. 舊檔：沒有 S.yu 的存檔讀得進來；比賽中存讀檔帳還在
  r = await ev(() => {
    const o = JSON.parse(serialize()); delete o.yu; const ok = loadState(o); GO(T(3, 1, 25, 8), 34, 34, 2);
    const M = yuMeet(), C = yuCur(M); C.sign = 1; C.c.push(['river_fish', 12, S.t, 0]);
    const ok2 = loadState(serialize()); npcSync();
    return { ok, ok2, yu: !!S.yu && Array.isArray(S.yu.hist), kept: yuCur(yuMeet()).c.length };
  });
  if (!r.ok || !r.ok2 || !r.yu || r.kept !== 1) fail.push('舊檔或存讀檔不對 ' + JSON.stringify(r));

  // 10. 冰釣會：冬第 20 日，同一處號樁換成冰洞、擺火盆、穿棉襖；在冰洞釣的算數
  await ev(() => { userZoom = -1; resize(); });
  r = await ev(() => {
    const o = {}; GO(T(0, 3, 20, 8.2), 35, 27, 4);
    const M = yuMeet(); o.ice = M && M.ice;
    o.holes = YU_SEATS.every(([x, y]) => OB[K(x - 1, y)] === O.YU_HOLE); o.fire = [...Array(MW * MH).keys()].some(k => OB[k] === O.YU_FIRE);
    o.coat = DEF.yu_f0.look.body === 'robe'; o.npc = YU_NPC.filter(id => S.ents.some(e => e.def === id)).length;
    const h = S.ents.find(e => e.def === 'yu_host'); P.x = h.x; P.y = h.y + 1; UI.interact(h); HEAD.on.yu_sign.call(HEAD); headClose();
    const free = [0, 1, 2, 3, 4, 5].filter(i => !M.seats.includes(i)), [sx, sy] = YU_SEATS[free[0]];
    o.hint = objHint(K(sx - 1, sy)); P.x = sx; P.y = sy; addItem('rod_bamboo', 1);
    window.FISH_FORCE = { bite: 1, id: 'river_fish' }; tryMove(-1, 0); window.FISH_FORCE = null;
    o.n = yuCur(M).c.length; o.where = yuCur(M).c[0] && yuCur(M).c[0][3] === free[0];
    GO(S.t, 35, 27, 0); return o;
  });
  if (!r.ice || !r.holes || !r.fire || !r.coat || r.npc !== 8) fail.push('冰釣會沒佈場 ' + JSON.stringify(r));
  if (!r.hint || !r.hint.act) fail.push('冰洞沒有 objHint');
  if (r.n !== 1 || !r.where) fail.push('冰洞釣的沒算 ' + JSON.stringify(r));
  await shot('ya_6_ice');

  const bad = errs.filter(e => !/favicon|net::ERR_FILE_NOT_FOUND|Failed to load resource/.test(e));
  if (bad.length) fail.push('主控台錯誤：' + bad.slice(0, 3).join(' | '));
  console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'PASS fishmeet');
  await b.close(); process.exit(fail.length ? 1 : 0);
})();
