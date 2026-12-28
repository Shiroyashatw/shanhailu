// V2-UC 南山南半的節、活動、事件：朱雀燈會（燈謎、換獎、天燈、火龍、攤子打折）、開洋祭（搶頭香與近路、龍舟小遊戲與渡船退錢、送船出海、牌樓好一成）、
// 海市拍賣（標下、讓人標走、交自己的東西上拍）、三件動態事件（看得到、兩種插手、不管的後果、中途進來、過了收乾淨）、六件路上的小事、存讀檔、無頁面錯誤。
// 截圖存 NSB_SHOTS（預設 ../../shots，git 忽略）。失敗結束碼 1。
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html'), SHOTS = process.env.NSB_SHOTS || path.resolve(__dirname, '../../shots');
(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const fail = [], out = {};
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (n, keep) => { if (!keep) await ev(() => { closePanel(); headClose(); }); await ev(() => { draw(performance.now()); refreshHUD(); }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(SHOTS, `nsb_${n}.png`) }); };
  await ev(() => {
    window.T = (d, h) => (d - 1) * 1440 + Math.round(h * 60);
    window.reset = () => { closePanel(); headClose(); S.over = 0; S.arrest = null; P.wanted = 0; P.hp = maxHp(); P.fat = 0; P.sat = 90; P.gold = 2000; };
    window.go = (m, x, y, t, steps) => { reset(); S.t = t; if (mapId() !== m) gotoMap(m, x, y); P.x = x; P.y = y; P._path = null; S.t = t; for (let i = 0; i < (steps || 0); i++) { draw(performance.now()); endTurn(); P.x = x; P.y = y; } draw(performance.now()); };
    window.choose = (i) => { if (HEAD && HEAD.kind === 'obj') headDo('c', i); };
    window.talk = (def, act) => { const e = S.ents.find(x => x.def === def) || { def, k: 'npc', x: P.x, y: P.y }; const o = {}; WK_ON[act].call(o, e); return o.line || ''; };
    window.opts = (def) => { const e = S.ents.find(x => x.def === def) || { def, k: 'npc', x: P.x, y: P.y }; return WK_TALK.flatMap(f => f(e) || []); };
    window.decoAt = (x, y, o) => [[x, y], [x, y + 1], [x - 1, y], [x + 1, y], [x, y - 1]].find(([a, b]) => OB[K(a, b)] === o) || null;
    window.hit = (x, y, o) => { const a = decoAt(x, y, o) || [x, y]; const q = freeNear(a[0], a[1]) || a; P.x = q[0]; P.y = q[1]; interactObj(a[0], a[1]); return a; };
    window.sellM = (e, id) => SELL_MULTS.reduce((m, f) => m * f(e, { id, n: 1 }), 1);
    window.buyM = (e, id) => PRICE_MULTS.reduce((m, f) => m * f(e, id), 1);
    window.REVT0 = revtAt;
    // 假排程：某件事從 start 起 len 天（往回掃也算得到）
    window.fake = (id, start) => { const len = REVT[id].len; revtAt = (region, d) => (region === 'nanshan' && d >= start && d < start + len ? { id, start, end: start + len, day: d - start + 1, left: start + len - d } : null); };
    window.unfake = () => { revtAt = () => null; };
  });

  /* ---------- 0. 日期、登記、說明 ---------- */
  let r = await ev(() => {
    const o = {};
    o.deng = [flIs('nsb_dengh', T(15, 20)), flIs('nsb_dengh', T(15, 10)), flIs('nsb_dengh', T(18, 1)), flIs('nsb_dengh', T(18, 20))];
    o.kaiy = [flOn('nsb_kaiy', T(3, 10)), flOn('nsb_kaiy', T(3, 21)), flIs('nsb_kaiy', T(4, 10))];
    o.extra = ['nsb_dengh', 'nsb_kaiy'].every(id => FEST_EXTRA.some(f => f.id === id)) && !!UD_AT.nsb_dengh && !!UD_DO.nsb_kaiy;
    const pg = helpPages(), g = (n) => (pg.find(x => x[0] === n) || [0, ''])[1];
    o.help = /朱雀燈會/.test(g('鎮南城')) && /開洋祭/.test(g('招搖鎮')) && /私銅地道/.test(g('鎮南城')) && /沉船灣/.test(g('招搖鎮')) && /海市拍賣/.test(g('招搖鎮'));
    return o;
  });
  out.date = r;
  if (r.deng.join() !== 'true,false,true,false') fail.push('燈會的日子不對 ' + r.deng);
  if (r.kaiy.join() !== 'true,false,false') fail.push('開洋祭的日子不對 ' + r.kaiy);
  if (!r.extra) fail.push('節沒登記到 FEST_EXTRA／日期卡');
  if (!r.help) fail.push('說明頁沒加列 ' + JSON.stringify(r));

  /* ---------- 1. 朱雀燈會 ---------- */
  await ev(() => { unfake(); go('zhennan', 56, 47, T(15, 19.5), 20); });
  r = await ev(() => {
    const o = {}; o.riddles = NSB_RIDDLE_AT.filter(([x, y]) => decoAt(x, y, O.NSB_RIDDLE)).length; o.skyt = !!decoAt(51, 44, O.NSB_SKYT); o.stall = !!decoAt(60, 45, O.FL_STALL);
    o.npc = S.ents.some(e => e.def === 'nsb_dgzs'); o.nRiddle = NSB_RIDDLES.length;
    // 猜謎：猜對拿花燈，同一盞今晚不能再猜
    const [q, op, ans] = nsbRiddleOf(0), n0 = countItem('nsb_huadeng'); hit(38, 45, O.NSB_RIDDLE); o.ask = !!HEAD && HEAD.text.includes(q); choose(ans); o.got = countItem('nsb_huadeng') - n0;
    hit(38, 45, O.NSB_RIDDLE); o.again = !HEAD || HEAD.kind !== 'obj'; headClose();
    const [, , a1] = nsbRiddleOf(1); hit(48, 45, O.NSB_RIDDLE); choose((a1 + 1) % 3); o.wrong = countItem('nsb_huadeng') - n0;
    // 換獎
    addItem('nsb_huadeng', 6); talk('nsb_dgzs', 'nsb_prize'); choose(2); o.qlamp = countItem('nsb_qlamp');
    // 天燈：許「財」，賣價 +3%
    const crier = { def: 'zn_tong', k: 'npc' }, s0 = sellM(crier, 'zn_mirror'); hit(51, 44, O.NSB_SKYT); choose(0); o.wish = S.nsb.fl.wish && S.nsb.fl.wish.k; o.sell = +(sellM(crier, 'zn_mirror') / s0).toFixed(3);
    return o;
  });
  out.deng = r;
  if (r.riddles !== 4 || !r.skyt || !r.stall || !r.npc) fail.push('燈會佈置、主事不齊 ' + JSON.stringify(r));
  if (r.nRiddle < 15) fail.push('燈謎不到 15 題');
  if (!r.ask || r.got !== 1 || !r.again || r.wrong !== 1) fail.push('猜燈謎不對 ' + JSON.stringify(r));
  if (r.qlamp !== 1) fail.push('花燈沒換到走馬燈');
  if (r.wish !== 'cai' || r.sell !== 1.03) fail.push('天燈的願沒作用 ' + r.wish + ' ' + r.sell);
  await shot('denghui');
  // 火龍：跟在龍頭旁跑完，龍頭三格內的攤七折
  r = await ev(() => {
    const o = {}; S.nsb.fl.drag = {}; go('zhennan', 33, 47, T(15, 19.95)); const v = S.ents.find(e => /^zn_v_/.test(e.def) && e.k === 'npc');
    for (let i = 0; i < 70 && SHL_TIME.minOfDay(S.t) < 1302; i++) { const x = nsbDragX(); if (x !== null) { P.x = Math.round(x); P.y = 47; } if (v && x !== null && !o.cheap) { v.x = Math.round(x); v.y = 46; o.cheap = buyM(v, 'zn_candy'); } endTurn(); if (SHL_TIME.minOfDay(S.t) === 1210 && !o.mid) o.mid = 1; }
    o.scale = countItem('nsb_dscale'); o.drag = S.nsb.fl.drag; return o;
  });
  out.dragon = r;
  if (r.scale !== 1) fail.push('跟完火龍沒拿到龍鱗 ' + JSON.stringify(r.drag));
  if (!(r.cheap <= 0.71)) fail.push('龍頭經過的攤沒打七折 ' + r.cheap);
  await ev(() => { go('zhennan', 50, 47, T(16, 20.9)); P.x = Math.round(nsbDragX()) - 1; P.y = 48; });
  await shot('firedragon');

  /* ---------- 2. 開洋祭 ---------- */
  await ev(() => go('zhaoyao', 84, 47, T(3, 5.5), 15));
  r = await ev(() => {
    const o = {}; o.deco = [[84, 44, O.NSB_ALTAR], [87, 45, O.NSB_DRUM], [100, 50, O.NSB_DBOAT], [44, 9, O.NSB_INCENSE], [51, 30, O.NSB_ROPE]].every(([x, y, ob]) => decoAt(x, y, ob));
    o.npc = ['nsb_kyold', 'nsb_kyrow'].every(id => S.ents.some(e => e.def === id));
    o.opt = opts('nsb_kyold').some(x => x.act === 'nsb_race' && !x.dis); talk('nsb_kyold', 'nsb_race'); o.race = S.nsb.fl.race.L;
    hit(51, 30, O.NSB_ROPE); choose(0); o.top = mdist(P, { x: 45, y: 12 }) <= 2;
    hit(44, 9, O.NSB_INCENSE); o.win = S.nsb.fl.race.win; o.xiang = countItem('nsb_xiang');
    // 走大路的話：三個人先到，頭香沒了
    S.nsb.fl.race = { y: nsbYear(), t0: S.t - 400, L: o.race, done: 0, win: 0, told: 0 }; mapTick({}); o.lose = S.nsb.fl.race.done && !S.nsb.fl.race.win;
    S.nsb.fl.race = { y: nsbYear(), done: 1, win: 1 };
    return o;
  });
  out.kaiy = r;
  if (!r.deco || !r.npc) fail.push('開洋祭佈置、人不齊 ' + JSON.stringify(r));
  if (!r.opt || !(r.race > 40)) fail.push('搶頭香開不了跑 ' + r.race);
  if (!r.top || r.win !== 1 || r.xiang !== 1) fail.push('走近路沒搶到頭香 ' + JSON.stringify(r));
  if (!r.lose) fail.push('慢了沒輸');
  await ev(() => go('zhaoyao', 85, 47, T(3, 8), 4));
  await shot('kaiyang');
  // 龍舟：小遊戲本身（按在鼓點上就是好）、贏了渡船退兩成
  r = await ev(() => {
    const o = {}, K0 = MGK.nsb_row, g = { k: 'nsb_row' }; K0.init(g); for (const b of g.beats) K0.key(g, 'Space', b + 0.02); o.good = g.res;
    const g2 = { k: 'nsb_row' }; K0.init(g2); K0.tick(g2, 5); o.bad = g2.res;
    talk('nsb_kyrow', 'nsb_boat'); o.panel = !!PANEL; window.NSB_FORCE = { row: '好' }; PANEL.on.go.call(PANEL); window.NSB_FORCE = {}; o.boat = S.nsb.fl.boat === nsbYear(); closePanel();
    window.FERRY_FORCE = 'calm'; S.t = T(3, 9); const fare = ferryLeg('zy', 'hs').fare, g0 = P.gold; ferryGo('zy', 'hs'); o.paid = g0 - P.gold; o.fare = fare; window.FERRY_FORCE = null;
    return o;
  });
  out.boat = r;
  if (r.good !== '好' || r.bad !== '差') fail.push('龍舟小遊戲判定不對 ' + r.good + r.bad);
  if (!r.panel || !r.boat) fail.push('龍舟贏了沒記');
  if (r.paid !== r.fare - Math.round(r.fare * 0.2)) fail.push('渡船沒退兩成 ' + JSON.stringify(r));
  await ev(() => { go('zhaoyao', 90, 45, T(3, 10.2)); });
  await shot('kaiyang_ships');
  r = await ev(() => {
    const o = {}; go('zhaoyao', 90, 45, T(3, 11.5)); o.gone = [OB[K(94, 40)], OB[K(97, 48)], OB[K(92, 54)], OB[K(98, 33)]].map(v => v === O.ZY_SHIP ? 1 : 0).join('');
    const crier = S.ents.find(e => e.def === 'zy_crier') || { def: 'zy_crier', k: 'npc' }; const m1 = sellM(crier, 'zy_scallop'), at0 = FLX.nsb_kaiy.at; FLX.nsb_kaiy.at = [1, 3]; const m0 = sellM(crier, 'zy_scallop'); FLX.nsb_kaiy.at = at0; o.board = +(m1 / m0).toFixed(3);
    go('zhaoyao', 90, 45, T(4, 11.5)); o.back = [OB[K(94, 40)], OB[K(97, 48)], OB[K(92, 54)], OB[K(98, 33)]].every(v => v === O.ZY_SHIP);
    o.decoGone = !decoAt(84, 44, O.NSB_ALTAR) && !S.ents.some(e => e.def === 'nsb_kyold');
    return o;
  });
  out.ships = r;
  if (r.gone !== '0001') fail.push('送船出海不對 ' + r.gone);
  if (Math.abs(r.board - 1.1) > 0.02) fail.push('開洋祭牌樓沒好一成 ' + r.board);
  if (!r.back || !r.decoGone) fail.push('開洋祭過了沒收乾淨 ' + JSON.stringify(r));

  /* ---------- 3. 海市拍賣 ---------- */
  r = await ev(() => {
    const o = {}; window.NSB_FORCE = { au: true }; go('zhaoyao', 64, 41, T(25, 16.5), 2); festSync();
    o.table = OB[K(64, 42)] === O.NSB_AUCT; o.npc = S.ents.some(e => e.def === 'nsb_auct');
    const lots = nsbAuLots(); o.n = lots.length; interactObj(64, 42); if (!PANEL) return o; o.panel = PANEL && /海市拍賣/.test(PANEL.render().title);
    // 標下第一件
    const n0 = countItem(lots[0]), g0 = P.gold; PANEL.on.lot(0); PANEL.on.open(); for (let i = 0; i < 30 && countItem(lots[0]) === n0; i++) { PANEL.on.bid(); }
    o.won = countItem(lots[0]) - n0; o.paid = g0 - P.gold;
    // 第二件不跟：讓買家標走（或流拍）
    const n1 = countItem(lots[1]); PANEL.on.lot(1); PANEL.on.open(); PANEL.on.bid(); PANEL.on.pass(); o.lost = countItem(lots[1]) === n1 && nsbAuS().sold.includes(1);
    o.say = PANEL.render().body.includes('木槌') || PANEL.render().body.includes('流拍');
    PANEL.on.lot(2); PANEL.on.open(); PANEL.on.bid(); renderPanel();
    return o;
  });
  out.auction = r;
  if (!r.table || !r.npc || !r.panel || r.n < 3 || r.n > 5) fail.push('拍賣台、拍賣人、面板不對 ' + JSON.stringify(r));
  if (r.won !== 1 || !(r.paid > 0)) fail.push('標不下東西 ' + JSON.stringify(r));
  if (!r.lost || !r.say) fail.push('讓人標走不對 ' + JSON.stringify(r));
  await shot('auction', 1);
  r = await ev(() => {
    const o = {}; closePanel(); addItem('kl_jade', 1); addItem('zn_mirror', 1); const g0 = P.gold; nsbConsign('kl_jade'); o.gain = P.gold - g0; o.left = countItem('kl_jade'); o.once = nsbAuS().mine;
    window.NSB_FORCE = {}; S.t = T(26, 16.5); draw(performance.now()); o.gone = OB[K(64, 42)] !== O.NSB_AUCT && !S.ents.some(e => e.def === 'nsb_auct');
    return o;
  });
  out.consign = r;
  if (!(r.gain > 0) || r.left !== 0 || r.once !== 1) fail.push('交東西上拍不對 ' + JSON.stringify(r));
  if (!r.gone) fail.push('拍賣散了沒收');

  /* ---------- 4. 大船隊進港 ---------- */
  r = await ev(() => {
    const o = {}; fake('nsb_fleet', 30); go('zhaoyao', 86, 45, T(31, 10), 3);
    o.on = !!revtOn('nsb_fleet') && revtOn('nsb_fleet').day === 2; o.ship = OB[K(92, 29)] === O.NSB_BIGSHIP; o.npc = ['nsb_fboss', 'nsb_fs1', 'nsb_clerk'].every(id => S.ents.some(e => e.def === id));
    o.tag = stirTags().includes('大船隊');
    const crier = { def: 'zy_crier', k: 'npc' }; o.mults = [...new Set(zyRegs().map(rg => { const id = Object.keys(ITEMS).find(i => specHome(i) === rg && ITEMS[i].v); return id ? nsbFleetMult(id) : 1; }))].sort().join(',');
    const g0 = P.gold; talk('nsb_fboss', 'nsb_unload'); o.unload = P.gold - g0;
    talk('nsb_clerk', 'nsb_clerkb'); o.clerk = S.nsb.ev.nsb_fleet.clerk; draw(performance.now()); o.clerkGone = !S.ents.some(e => e.def === 'nsb_clerk');
    return o;
  });
  out.fleet = r;
  if (!r.on || !r.ship || !r.npc || !r.tag) fail.push('大船隊看不出來 ' + JSON.stringify(r));
  if (r.mults !== '0.7,1,1.4') fail.push('大船隊時牌樓價沒亂 ' + r.mults);
  if (r.unload !== 20) fail.push('幫卸貨沒拿到錢 ' + r.unload);
  if (r.clerk !== 'back' || !r.clerkGone) fail.push('勸賬房回去不對');
  await ev(() => { P.x = 92; P.y = 34; draw(performance.now()); });
  await shot('evt_fleet');
  r = await ev(() => {
    const o = {}; fake('nsb_fleet', 40); go('zhaoyao', 86, 45, T(41, 10), 2); talk('nsb_clerk', 'nsb_clerkf'); o.free = S.nsb.ev.nsb_fleet.clerk;
    // 不管：另一次，賬房沒找；船隊走後三天有尋人告示、天星貴一成；之後收乾淨
    fake('nsb_fleet', 50); go('zhaoyao', 60, 40, T(54, 10), 2); o.sign = OB[K(58, 39)] === O.SIGN && /尋人/.test(SIGNS[K(58, 39)] || ''); o.ship = OB[K(92, 29)] === O.NSB_BIGSHIP;
    o.star = buyM({ def: 'zy_star', k: 'npc' }, 'ration'); go('zhaoyao', 60, 40, T(57, 10), 2); o.clean = OB[K(58, 39)] !== O.SIGN && !S.ents.some(e => /^nsb_f/.test(e.def));
    return o;
  });
  out.fleet2 = r;
  if (r.free !== 'free') fail.push('放賬房走不對');
  if (!r.sign || r.ship || !(r.star > 1.05)) fail.push('大船隊不管的後果不對 ' + JSON.stringify(r));
  if (!r.clean) fail.push('大船隊過了沒收乾淨');

  /* ---------- 5. 海盜封港 ---------- */
  r = await ev(() => {
    const o = {}; fake('nsb_pirate', 60); go('zhaoyao', 83, 43, T(62, 21), 2);
    o.ship = OB[K(100, 36)] === O.NSB_PSHIP; o.navy = S.ents.some(e => e.def === 'nsb_navy'); o.ferry = ferryNo('zy', 'hs'); o.net = zyNet();
    const fish = S.ents.find(e => e.def === 'zy_fish') || { def: 'zy_fish', k: 'npc' }; o.food = buyM(fish, 'zy_scallop'); unfake(); o.food = +(o.food / buyM(fish, 'zy_scallop')).toFixed(3); fake('nsb_pirate', 60);
    // 中途進來（第三天）：鎮南也聽得到、吃的貴兩成
    go('zhennan', 56, 47, T(62, 21)); o.znFood = buyM({ def: 'zn_v_chuan', k: 'npc' }, 'zn_candy'); unfake(); o.znFood = +(o.znFood / buyM({ def: 'zn_v_chuan', k: 'npc' }, 'zn_candy')).toFixed(3); fake('nsb_pirate', 60); o.znTag = stirTags().includes('海盜');
    go('zhaoyao', 83, 43, T(62, 21)); talk('nsb_navy', 'nsb_raid'); const cap = S.ents.find(e => e.mon === 'nsb_pcap' && !e.dead); o.raid = !!cap && S.ents.filter(e => e.mon === 'zy_pirate' && !e.dead).length >= 3;
    // 第 50 批起海盜一回合可能打死人：這裡只驗打得贏之後的事，倒下就扶起來
    if (cap) { P.x = cap.x - 1; P.y = cap.y; for (let i = 0; i < 10; i++) { P.hp = maxHp(); S.over = null; endTurn(); } S.over = null; o.hpOk = Number.isFinite(P.hp); const g0 = P.gold; killEnt(cap, P); o.pay = P.gold - g0; }
    o.ok = S.nsb.ev.nsb_pirate.ok; o.ferry2 = ferryNo('zy', 'hs'); npcSync(); o.shipGone = OB[K(100, 36)] !== O.NSB_PSHIP;
    S.ents = S.ents.filter(e => e.k !== 'mon');
    return o;
  });
  out.pirate = r;
  if (!r.ship || !r.navy || !/海盜/.test(r.ferry) || !/海盜/.test(r.net) || !(r.food >= 1.45)) fail.push('海盜封港看不出來 ' + JSON.stringify(r));
  if (!(r.znFood >= 1.15) || !r.znTag) fail.push('鎮南沒受海盜影響 ' + JSON.stringify(r));
  if (!r.raid || !r.hpOk || r.ok !== 'navy' || r.pay < 40 || r.ferry2 === r.ferry || !r.shipGone) fail.push('夜襲海盜不對 ' + JSON.stringify(r));
  await ev(() => { fake('nsb_pirate', 70); go('zhaoyao', 95, 39, T(71, 15), 2); });
  await shot('evt_pirate');
  r = await ev(() => {
    const o = {}; talk('zy_ghost', 'nsb_bribe'); o.ok = S.nsb.ev.nsb_pirate.ok; const gh = { def: 'zy_ghost', k: 'npc' }, g1 = sellM(gh, 'kl_jade'), pg = S.nsb.pirGhost; S.nsb.pirGhost = 0; o.ghost = +(g1 / sellM(gh, 'kl_jade')).toFixed(3); S.nsb.pirGhost = pg;
    // 不管：另一次，過後碼頭有燒焦的貨、託運晚三天
    fake('nsb_pirate', 80); S.zy = S.zy || {}; S.zy.ship = [{ to: 'heishui', items: [['kl_jade', 1]], ready: 86 }];
    go('zhaoyao', 86, 50, T(84, 10), 2); S.t = T(85, 6); dawn(); draw(performance.now()); o.late = S.zy.ship[0].ready; o.burnt = OB[K(86, 52)] === O.NSB_BURNT;
    go('zhaoyao', 86, 50, T(90, 10), 2); o.clean = OB[K(86, 52)] !== O.NSB_BURNT && OB[K(100, 36)] !== O.NSB_PSHIP && !S.ents.some(e => e.def === 'nsb_navy');
    return o;
  });
  out.pirate2 = r;
  if (r.ok !== 'ghost' || !(r.ghost < 0.95)) fail.push('託牙人說和不對 ' + JSON.stringify(r));
  if (r.late !== 89 || !r.burnt) fail.push('海盜不管的後果不對 ' + JSON.stringify(r));
  if (!r.clean) fail.push('海盜過了沒收乾淨');
  await ev(() => { go('zhaoyao', 86, 50, T(85, 10), 2); });
  await shot('evt_pirate_after');

  /* ---------- 6. 城裡大搜 ---------- */
  r = await ev(() => {
    const o = {}; fake('nsb_search', 100); go('zhennan', 33, 34, T(101, 21), 2);
    o.check = OB[K(32, 32)] === O.NSB_CHECK; o.guards = ['nsb_sg1', 'nsb_sg2', 'nsb_sg3'].every(id => S.ents.some(e => e.def === id)); o.shut = festShut('zn_s_vtong', S.t);
    addItem('nsb_cbox', 1); P.x = 31; P.y = 34; mapTick({}); o.frisk = countItem('nsb_cbox');
    const ev0 = revtOn('nsb_search'), ans = Math.floor(h2(ev0.start, 1, 6285) * 3); talk('zn_shiling', 'nsb_ident'); choose(ans); o.a = S.nsb.ev.nsb_search.a;
    return o;
  });
  out.search = r;
  if (!r.check || !r.guards || !/大搜/.test(r.shut)) fail.push('大搜看不出來 ' + JSON.stringify(r));
  if (r.frisk !== 0) fail.push('城門沒搜走私銅');
  if (r.a !== 1) fail.push('幫市令認人不對');
  await ev(() => { go('zhennan', 33, 35, T(101, 15), 2); });
  await shot('evt_search');
  r = await ev(() => {
    const o = {}; fake('nsb_search', 110); go('zhennan', 46, 47, T(111, 21), 2);
    talk('zn_v_tong', 'nsb_box'); o.box = countItem('nsb_hidebox');
    // 走地道（清過了）到枯井
    gotoMap('zhaoyao', 60, 40); gotoMap('zhennan', 24, 33); P.x = 24; P.y = 33; const g0 = P.gold; interactObj(24, 32); o.paid = P.gold - g0; o.b = S.nsb.ev.nsb_search.b;
    const vt = S.nsb.vtong, c1 = buyM({ def: 'zn_v_tang', k: 'npc' }, 'zn_candy'); S.nsb.vtong = 0; o.cheap = +(c1 / buyM({ def: 'zn_v_tang', k: 'npc' }, 'zn_candy')).toFixed(3); S.nsb.vtong = vt;
    // 兩邊都插手：穿幫
    const ev0 = revtOn('nsb_search'), ans = Math.floor(h2(ev0.start, 1, 6285) * 3), g1 = P.gold; talk('zn_shiling', 'nsb_ident'); choose(ans); o.both = S.nsb.ev.nsb_search.caught; o.fine = g1 - P.gold;
    // 不管：另一次，過了那一夜大夜市八五折
    S.nsb.vtong = 0; fake('nsb_search', 120); go('zhennan', 46, 47, T(123, 21), 2); o.after = buyM({ def: 'zn_v_tang', k: 'npc' }, 'zn_candy'); unfake(); o.after = +(o.after / buyM({ def: 'zn_v_tang', k: 'npc' }, 'zn_candy')).toFixed(3); fake('nsb_search', 120); go('zhennan', 46, 47, T(126, 21), 2);
    o.clean = OB[K(32, 32)] !== O.NSB_CHECK && !S.ents.some(e => /^nsb_sg/.test(e.def));
    return o;
  });
  out.search2 = r;
  if (r.box !== 1 || r.paid !== 40 || r.b !== 2 || !(r.cheap <= 0.91)) fail.push('替攤主帶包袱不對 ' + JSON.stringify(r));
  if (r.both !== 1 || r.fine < 20 - 15) fail.push('兩邊都插手沒穿幫 ' + JSON.stringify(r));
  if (!(r.after <= 0.86) || !r.clean) fail.push('大搜不管的後果、收乾淨不對 ' + JSON.stringify(r));

  /* ---------- 7. 路上的小事 ---------- */
  r = await ev(() => {
    const o = []; unfake();
    NSB_RB.forEach((R, i) => { go(R.map, R.map === 'zhennan' ? 56 : 60, R.map === 'zhennan' ? 40 : 41, T(130 + i, 14)); window.NSB_FORCE = { rb: i }; mapTick({});
      const ok = !!HEAD && HEAD.title === R.who && S.ents.some(e => e.def === 'nsb_rbnpc'); const l0 = lastLog(); choose(0); o.push([i, ok, lastLog() !== l0, HEAD ? 1 : 0]); });
    window.NSB_FORCE = {}; return o;
  });
  out.rb = r;
  if (r.length !== 6 || !r.every(x => x[1] && x[2])) fail.push('路上的小事不對 ' + JSON.stringify(r));
  await ev(() => { go('zhennan', 56, 40, T(140, 14)); window.NSB_FORCE = { rb: 1 }; mapTick({}); window.NSB_FORCE = {}; });
  await shot('roadside', 1);

  /* ---------- 8. 存讀檔 ---------- */
  r = await ev(() => { headClose(); save(); loadState(localStorage.getItem(SAVE_KEY)); return { kept: !!(S.nsb && S.nsb.fl && S.nsb.fl.wish && S.nsb.fl.boat !== undefined && S.nsb.ev.nsb_search) }; });
  if (!r.kept) fail.push('存讀檔後節、事件的紀錄沒了');
  // 新東西的圖示：背包裡擺一排
  await ev(() => { headClose(); P.inv = P.inv.filter(it => !/^nsb_/.test(it.id)); for (const id of Object.keys(ITEMS).filter(i => /^nsb_/.test(i))) addItem(id, 1); invPanel(); });
  await shot('items', 1);
  await ev(() => { closePanel(); revtAt = REVT0; });

  const e2 = errs.filter(e => !/favicon|ERR_FILE_NOT_FOUND/.test(e));
  if (e2.length) fail.push('console 錯誤：' + e2.slice(0, 3).join(' / '));
  console.log(JSON.stringify(out, null, 1).slice(0, 5000));
  console.log(fail.length ? '失敗：\n' + fail.join('\n') : 'nsb2 全部通過');
  await b.close(); process.exit(fail.length ? 1 : 0);
})();
