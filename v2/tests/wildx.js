// V2-JC 野外地點的吸引力：主打四樣（前兆、出現、動手／不打、退水地面換了又淹回來）、暗記與暗徑、追到大的、
// 野外分店的本地委託（木牌與面板、接、交、找）、四件本地事件（處理與不管的後果）、風物頁、大地圖記號、今天這裡、存讀檔。
// 截圖存到 /tmp/v2jc/
const { chromium } = require('playwright');
const fs = require('fs');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2jc'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.STIR_OFF = true; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (name) => { await p.waitForTimeout(350); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  await ev(() => {
    closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); P.gold = 500; S.t = 3 * 1440 + 11 * 60;
    window.T = {
      at(map, x, y) { headClose(); closePanel(); if (CUR_MAP !== map) gotoMap(map, x, y); P.x = x; P.y = y; P._path = null; mapTick(); },
      noon() { S.t = Math.floor(S.t / 1440) * 1440 + 11 * 60; },
      kill: (re) => { for (const e of S.ents.filter(e => e.wjk && re.test(e.wjk) && !e.dead)) killEnt(e, P); },
      foes: (re) => S.ents.filter(e => e.wjk && re.test(e.wjk) && !e.dead),
      who: (id) => S.ents.find(e => e.wjid === id && !e.dead),
      obj(x, y, re) { headClose(); ACT_AT = [x, y]; interactObj(x, y); ACT_AT = null; if (!HEAD || HEAD.kind !== 'obj') return 'direct'; const o = HEAD.opts.find(o => re.test(o.label)); if (!o) return 'noopt:' + HEAD.opts.map(o => o.label).join('|'); headClose(); o.fn(); return o.label; },
      press(e, re) { headClose(); UI.interact(e); if (!HEAD) return 'nohead'; const r = HEAD.rows()[0], bt = r.find(o => re.test(o.label)); if (!bt) return 'nobtn:' + r.map(o => o.label).join('|'); if (bt.dis) return 'dis'; HEAD.on[bt.act].call(HEAD); return HEAD ? HEAD.line : 'closed'; },
      lastLog: (n) => S.log.slice(-(n || 6)).map(l => l.t || l.text || l[0] || String(l)).join('／'),
      cnt: (id) => countItem(id)
    };
  });

  // 1. ACT_FAST 下自己不會排；WILDX_FORCE 打開後照冷卻 → 前兆 → 出現 → 冷卻走，事件跟主打錯開
  let r = await ev(() => { T.at('wild', 40, 56); const d0 = day(); S.t += 40 * 1440; mapTick(); const X = S.wj; return { st: WJ_LOCS.map(l => X.flag[l].st), ev: WJ_LOCS.filter(l => X.ev[l].on != null).length, d: X.d === day(), d0 }; });
  ok(r.st.every(s => s === 'cool') && r.ev === 0 && r.d, 'ACT_FAST 下主打或事件自己出現了 ' + JSON.stringify(r));
  r = await ev(() => {
    window.WILDX_FORCE = {}; const seen = {}, clash = [];
    for (let i = 0; i < 120; i++) { S.t += 1440; mapTick(); for (const l of WJ_LOCS) { const f = S.wj.flag[l], e = S.wj.ev[l]; seen[l + f.st] = 1; if (e.on != null) { seen[l + 'ev'] = 1; if (f.st !== 'cool') clash.push(l); } } }
    for (const l of WJ_LOCS) { wjFlagSet(l, 'cool'); const e = S.wj.ev[l]; e.on = null; e.bad = 0; e.next = day() + 99; }
    return { seen: Object.keys(seen).sort(), clash };
  });
  ok(['chakou', 'qingwu', 'kugu', 'fuzhao'].every(l => ['omen', 'on', 'ev'].every(s => r.seen.includes(l + s))), '120 天裡有地點沒輪到 ' + r.seen.join(','));
  ok(!r.clash.length, '本地事件跟主打撞在一起 ' + r.clash);

  // 2. 枯骨獸徑：前兆（爪痕、死狼）、出現（大獸帶群）、遠遠跟著、動手打贏拿獸王牙
  await ev(() => { T.noon(); WILDX_FORCE.roll = 0; wjFlagSet('kugu', 'omen'); T.at('wild', 12, 64); });
  await shot('01_kugu_omen');
  r = await ev(() => ({ paw: WJ_KS.filter(([k, o]) => o === O.WJ_PAW).length, carcass: WJ_KS.some(([k, o]) => o === O.WJ_CARCASS), log: T.lastLog() }));
  ok(r.paw >= 4 && r.carcass && /大爪痕/.test(r.log), '獸徑前兆沒擺出來 ' + JSON.stringify(r));
  await ev(() => { wjFlagSet('kugu', 'on', 3); T.at('wild', 12, 64); });
  await shot('02_kugu_on');
  r = await ev(() => { const f = T.foes(/f:kugu/); const pr = WJ_SPOT.prey; return { n: f.length, big: f.filter(e => e.wjBig).length, aw: f.filter(e => e.aw).length, pr, hide0: T.cnt('hide'), opt: T.obj(pr[0], pr[1], /遠遠跟著/), hide: T.cnt('hide'), st: S.wj.flag.kugu.st, left: T.foes(/f:kugu/).length }; });
  ok(r.n === 3 && r.big === 1 && r.aw === 0, '獸徑沒有帶群的大獸 ' + JSON.stringify(r));
  ok(/遠遠跟著/.test(r.opt) && r.hide === r.hide0 + 3 && r.st === 'cool' && r.left === 0, '遠遠跟著沒拿到皮或沒結束 ' + JSON.stringify(r));
  r = await ev(() => { wjFlagSet('kugu', 'on', 1); mapTick(); const pr = WJ_SPOT.prey, o = T.obj(pr[0], pr[1], /動手/), aw = T.foes(/f:kugu/).every(e => e.aw); T.kill(/f:kugu/); const g = S.gitems.filter(i => ['king_fang', 'beast_core'].includes(i.id)).map(i => i.id + i.n); return { o, aw, g, st: S.wj.flag.kugu.st }; });
  ok(r.aw && r.g.includes('king_fang1') && r.g.includes('beast_core1') && r.st === 'cool', '打贏異獸沒掉獸王牙 ' + JSON.stringify(r));

  // 3. 青霧藥林：霧心芝與守著的；只採外圈失手就驚動
  await ev(() => { wjFlagSet('qingwu', 'omen'); T.at('wild', 12, 52); });
  await shot('03_qingwu_omen');
  await ev(() => { wjFlagSet('qingwu', 'on', 3); T.at('wild', 12, 51); });
  await shot('04_qingwu_on');
  r = await ev(() => { WILDX_FORCE.roll = 1; const z = WJ_SPOT.zhi, o = T.obj(z[0], z[1], /只採外圈/), aw = T.foes(/f:qingwu/).filter(e => e.aw).length; T.kill(/f:qingwu/); WILDX_FORCE.roll = 0; return { z, o, aw, wx: S.gitems.some(i => i.id === 'wu_xin_zhi'), light: LIGHTS.some(l => l.wj) }; });
  ok(r.aw === 3 && r.wx, '藥林失手沒驚動或打贏沒有霧心芝 ' + JSON.stringify(r));

  // 4. 腐骨沼：退水前後、骨層、只撿岸邊的；淹回來地面復原
  const g0 = await ev(() => { T.noon(); T.at('fuzhao', 84, 52); return Array.from(GR).join(''); });
  await shot('05_fuzhao_before');
  await ev(() => { wjFlagSet('fuzhao', 'omen'); mapTick(); });
  await shot('06_fuzhao_omen');
  await ev(() => { wjFlagSet('fuzhao', 'on', 2); mapTick(); });
  await shot('07_fuzhao_on');
  r = await ev(() => { const mk = WJ_SPOT.marker, bone = WJ_GKS.filter(([k, g]) => g === G.BONEG).length, f = T.foes(/f:fuzhao/).length, iron = T.cnt('bog_iron'), o = T.obj(mk[0], mk[1], /只撿岸邊/); return { mk, bone, f, o, got: T.cnt('bog_iron') - iron, st: S.wj.flag.fuzhao.st }; });
  ok(r.bone > 10 && r.f === 2 && r.got === 4 && r.st === 'cool', '骨層、守著的或岸邊撿的不對 ' + JSON.stringify(r));
  const g1 = await ev(() => { mapTick(); return Array.from(GR).join(''); });
  ok(g0 === g1, '腐骨沼淹回來後地面沒復原');
  await shot('08_fuzhao_after');

  // 5. 野徑岔口：前兆（車轍、探路的人）、商隊（買、賣有上限、不講價）、護送
  await ev(() => { T.at('wild', 72, 57); wjFlagSet('chakou', 'omen'); mapTick(); });
  await shot('09_chakou_omen');
  r = await ev(() => ({ rut: WJ_KS.filter(([k, o]) => o === O.WJ_RUT).length, scout: !!T.who('wj_scout') }));
  ok(r.rut >= 5 && r.scout, '岔口前兆沒有車轍或探子 ' + JSON.stringify(r));
  await ev(() => { wjFlagSet('chakou', 'on', 3); T.at('wild', 70, 57); });
  await shot('10_chakou_on');
  r = await ev(() => {
    const bo = T.who('wj_cvboss'), out = { wag: WJ_KS.filter(([k, o]) => o === O.WJ_WAGON).length, mule: WJ_KS.filter(([k, o]) => o === O.WJ_MULE).length, guards: ['wj_cvg1', 'wj_cvg2'].filter(T.who).length };
    out.stock = SHOPS.wj_caravan.stock.length; out.buy = S.wj.cvBuy.slice();
    const id = out.buy[0]; addItem(id, 12); const it = P.inv.find(i => i.id === id);
    out.left0 = stallLeft('wj_caravan', it, 0); stallSold('wj_caravan', it, 2, 0); out.left1 = stallLeft('wj_caravan', it, 0);
    out.sm = SELL_MULTS.reduce((m, f) => m * f(bo, it), 1); out.pm = PRICE_MULTS.reduce((m, f) => m * f(bo, SHOPS.wj_caravan.stock[0][0]), 1);
    out.btn = T.press(bo, /看貨/); out.panel = !!PANEL; closePanel(); return out;
  });
  ok(r.wag === 3 && r.mule === 3 && r.guards === 2 && r.stock >= 3 && r.buy.length === 2, '商隊不全 ' + JSON.stringify(r));
  ok(r.left0 === 8 && r.left1 === 6 && r.sm > 1 && r.panel, '商隊收購上限或買賣不對 ' + JSON.stringify(r));
  r = await ev(() => { const g = P.gold; wjEscort(1); const n = T.foes(/esc/).length; T.kill(/esc/); return { n, got: P.gold - g, esc: S.wj.flag.chakou.esc }; });
  ok(r.n === 3 && r.got === 60 && r.esc, '護送沒攔路或沒給 60 兩 ' + JSON.stringify(r));

  // 6. 暗記、暗徑：追蹤 50 才看得到；追蹤 75 追到大的
  r = await ev(() => {
    const ks = (o) => Object.keys(NODE_AT).filter(k => NODE_AT[k] && NODE_AT[k].o === o).map(Number);
    const km = ks(O.GN_MARK)[0], kt = ks(O.GN_TRAIL)[0], h0 = [nodeShown(km), nodeShown(kt)];
    P.prof.zong = { lv: 50, xp: 0 }; S.nodes = S.nodes || {}; delete S.nodes[km]; delete S.nodes[kt];
    const h1 = [nodeShown(km), nodeShown(kt)];
    S.ents = S.ents.filter(e => e.k !== 'mon'); P.x = km % MW; P.y = (km / MW) | 0; doGather(km, 1);
    const pack = P.inv.find(i => i.id === 'road_pack' && i.q === 'blue');
    P.x = kt % MW; P.y = (kt / MW) | 0; S.ents = S.ents.filter(e => e.k !== 'mon'); doGather(kt, 1); const big = S.ents.find(e => e.wjBig && !e.dead && !e.wjk);
    const out = { h0, h1, pack: !!pack, big: big && FOE[big.mon].name, aw: big && big.aw };
    if (big) killEnt(big, P);
    if (pack) { const g = P.gold, n = P.inv.length; openPack(P.inv.indexOf(pack)); out.open = T.lastLog(1); }
    P.prof.zong = { lv: 75, xp: 0 }; WILDX_FORCE.big = 0; S.ents = S.ents.filter(e => e.k !== 'mon');
    const li = LAIRS.findIndex(l => FOE[l.m].beast); lairFill(false); trackLair(li, 1);
    out.trk = S.ents.some(e => e.lair === li && e.wjBig); out.bigP = [wjBigP(24), wjBigP(25), wjBigP(50), wjBigP(75)];
    return out;
  });
  ok(r.h0.every(v => !v) && r.h1.every(v => v), '暗記暗徑的追蹤門檻不對 ' + JSON.stringify(r));
  ok(r.pack && /^大/.test(r.big) && r.aw && /良品|包袱/.test(r.open), '暗記或暗徑沒東西 ' + JSON.stringify(r));
  ok(r.trk && r.bigP.join() === '0,0.1,0.2,0.3', '追蹤 75 沒追到大的 ' + JSON.stringify(r));
  await ev(() => { S.ents = S.ents.filter(e => !e.wjBig); WILDX_FORCE.big = undefined; });

  // 7. 本地委託：黑攤門口的木牌（紅籤＝有新單）、面板、接、交、好感；找的
  await ev(() => { T.noon(); wjFlagSet('chakou', 'cool'); T.at('wild', 77, 56); });
  await shot('11_wq_board');
  r = await ev(() => { const bp = WJ_SPOT.board_heitan_0, v0 = OVAR[K(bp[0], bp[1])], list = wjBoard('heitan_0'); T.obj(bp[0], bp[1], /x/); return { bp, v0, n: list.length, sts: list.map(s => s.st + ':' + s.item + ':' + s.pay), panel: PANEL && /本地委託/.test(document.querySelector('#panel, .panel') ? document.body.innerText : '') }; });
  ok(r.v0 === 2 && r.n >= 1, '木牌沒有新單記號 ' + JSON.stringify(r));
  await shot('12_wq_panel');
  r = await ev(() => {
    closePanel(); const out = {}, list = wjBoard('heitan_0'), col = list.find(s => s.st === 'collect'), fd = list.find(s => s.st === 'find');
    out.sts = list.map(s => s.st);
    if (col) { wjTake('heitan_0', col.key); const q = S.quests[S.quests.length - 1]; addItem(q.item, q.need); const g = P.gold, f = S.wj.fav.heitan_0 || 0; wjClaim(q); out.col = [P.gold - g === q.reward, (S.wj.fav.heitan_0 || 0) - f, q.status, q.reward]; }
    if (fd) { wjTake('heitan_0', fd.key); mapTick(); const sp = WJ_SPOT.find_chakou, q = S.quests[S.quests.length - 1]; out.fspot = sp && OB[K(sp[0], sp[1])] === O.WJ_FIND; P.x = sp[0]; P.y = sp[1] + 1; mapTick(); wjFind('chakou', 1); out.fd = q.status; wjClaim(q); out.fd2 = q.status; mapTick(); out.fgone = OB[K(sp[0], sp[1])] !== O.WJ_FIND; }
    out.v1 = OVAR[K(...WJ_SPOT.board_heitan_0)]; out.kin = wjBoard('heitan_0').length;
    S.wj.fav.heitan_0 = 45; S.wj.wq.heitan_0 = {}; out.kinN = wjBoard('heitan_0').filter(s => s.kin).length;
    S.t += 3 * 1440; mapTick(); out.fresh = wjFresh2('heitan_0'); return out;
  });
  ok(!r.col || (r.col[0] && r.col[1] === 2 && r.col[2] === 'claimed'), '交收的委託報酬或好感不對 ' + JSON.stringify(r));
  ok(!r.fd2 || (r.fspot && r.fd === 'done' && r.fd2 === 'claimed' && r.fgone), '找的委託不對 ' + JSON.stringify(r));
  ok(r.col || r.fd2, '這一輪沒有可做的委託 ' + JSON.stringify(r));
  ok(r.kinN === 1 && r.fresh, '熟人沒多一張或新一輪沒新單 ' + JSON.stringify(r));
  r = await ev(() => { wjFlagSet('chakou', 'on', 2); const l = wjBoard('heitan_0'), f = l.find(s => s.key === 'f'); wjFlagSet('chakou', 'cool'); return f && f.item; });
  ok(r === 'snake_skin', '主打期間沒有收主打貨的那張 ' + r);

  // 8. 四件本地事件
  // 岔口設卡：繳錢；不管的話後果留 4 天，進岔口就被攔
  await ev(() => { T.noon(); T.at('wild', 80, 58); wjEvStart('chakou'); mapTick(); });
  await shot('13_ev_gate');
  r = await ev(() => { const g = T.who('wj_gang1'), gold = P.gold, l = T.press(g, /^繳錢/); return { l, paid: gold - P.gold, on: S.wj.ev.chakou.on, log: !!WJ_KS.find(([k, o]) => o === O.WJ_LOG) }; });
  ok(r.paid === 3 && r.on === null, '繳買路錢不對 ' + JSON.stringify(r));
  r = await ev(() => {
    headClose(); T.at('wild', 50, 56); wjEvStart('chakou'); S.wj.ev.chakou.heard = 1; S.t += 2 * 1440; mapTick(); const e = S.wj.ev.chakou, out = { bad: e.bad - day(), on: e.on };
    P.x = 80; P.y = 57; mapTick(); out.head = HEAD && HEAD.title; const gold = P.gold; const o = HEAD && HEAD.opts.find(o => /繳錢/.test(o.label)); if (o) { headClose(); o.fn(); } out.paid = gold - P.gold;
    P.x = 50; P.y = 56; mapTick(); P.x = 80; P.y = 57; mapTick(); out.again = !!HEAD;
    S.t += 1440; mapTick(); P.x = 50; mapTick(); P.x = 80; mapTick(); out.next = !!HEAD; headClose(); mapTick(); out.force = S.wj.ev.chakou.fight; T.kill(/e:chakou/); out.after = S.wj.ev.chakou.bad;
    return out;
  });
  ok(r.bad === 3 && /設卡|有卡/.test(r.head || '') && r.paid === 3 && !r.again && r.next && r.force === 1 && r.after === 0, '設卡不管的後果不對 ' + JSON.stringify(r));
  // 藥林勒索藥農：調停
  await ev(() => { T.noon(); T.at('wild', 25, 56); wjEvStart('qingwu'); mapTick(); });
  await shot('14_ev_extort');
  r = await ev(() => { const g = P.gold, l = T.press(T.who('wj_thug1'), /調停/); return { l, paid: g - P.gold, on: S.wj.ev.qingwu.on }; });
  ok(r.paid === 5 && r.on === null, '調停不對 ' + JSON.stringify(r));
  r = await ev(() => { wjEvStart('qingwu'); S.t += 2 * 1440; mapTick(); const it = { id: 'herb_zx', n: 1 }, ap = S.ents.find(e => shopOf(e) === 'hy_apoth') || { def: 'x' }; return { bad: wjBad('qingwu'), m: SELL_MULTS.reduce((m, f) => m * f({ shop: 'hy_apoth', def: 'hy_apoth' }, it), 1) }; });
  ok(r.bad, '勒索不管沒有後果 ' + JSON.stringify(r));
  // 獸群夜襲獵戶的營：夜裡、幫忙守、打贏分一份
  await ev(() => { S.t = Math.floor(S.t / 1440) * 1440 + 22 * 60; T.at('wild', 24, 70); wjEvStart('kugu'); mapTick(); });
  await shot('15_ev_beast');
  r = await ev(() => { const n = T.foes(/e:kugu/).length, l = T.press(T.who('wj_hunter'), /幫忙守/), aw = T.foes(/e:kugu/).every(e => e.aw); T.kill(/e:kugu/); return { n, l, aw, on: S.wj.ev.kugu.on, tent: WJ_KS.some(([k, o]) => o === O.TENT) }; });
  ok(r.n >= 2 && r.aw && r.on === null, '獸群夜襲不對 ' + JSON.stringify(r));
  // 水寨的人陷在沼裡：去找
  await ev(() => { T.noon(); T.at('fuzhao', 55, 50); wjEvStart('fuzhao'); mapTick(); });
  await shot('16_ev_lost');
  r = await ev(() => { const a = T.cnt('antidote'), l = T.press(T.who('wj_caller'), /去找/); mapTick(); return { l, got: T.cnt('antidote') - a, fav: S.wj.fav.fz06_0, lost: !!T.who('wj_lost'), on: S.wj.ev.fuzhao.on }; });
  ok(r.got === 2 && r.fav === 5 && r.lost && r.on === null, '找人不對 ' + JSON.stringify(r));
  r = await ev(() => { wjEvStart('fuzhao'); S.t += 2 * 1440; mapTick(); restock(); return { bad: wjBad('fuzhao'), anti: (S.shops.fz06_0 || []).some(x => x.id === 'antidote') }; });
  ok(r.bad && !r.anti, '水寨不管沒停賣解毒 ' + JSON.stringify(r));
  // V2-LC：熟面多賣一樣（舊版 extraRow）——水寨貨棚熟面那天頭一次買賣多拿出蛇皮
  r = await ev(() => {
    T.noon(); S.t += 3 * 1440; T.at('fuzhao', 50, 43); restock(); const e = S.ents.find(x => x.def === 'fz_keeper' && !x.dead), n = () => (S.shops.fz06_0.find(x => x.id === 'snake_skin') || { n: 0 }).n;
    S.wj.fav.fz06_0 = 0; ksX().xr = {}; tradePanel(e); const a = n(); closePanel(); S.wj.fav.fz06_0 = FV.TIERS.find(t => t[0] === 'known')[1]; tradePanel(e); const b = n(); closePanel(); return { a, b, p: buyPrice(e, 'snake_skin') };
  });
  ok(r.a === 0 && r.b === 2 && r.p > 0, '水寨貨棚熟面沒多賣蛇皮 ' + JSON.stringify(r));

  // 9. 今天這裡、風物頁、大地圖記號、傳聞、說明
  r = await ev(() => { T.noon(); S.t += 1440; T.at('wild', 40, 56); P.x = 70; P.y = 57; mapTick(); return S.log.slice(-4).map(l => l.t || l.text || String(l)).find(t => /今天這裡/.test(t)); });
  ok(/今天這裡：/.test(r || ''), '進岔口沒有「今天這裡」 ' + r);
  await ev(() => { wjFlagSet('kugu', 'omen'); P.x = 12; P.y = 64; mapTick(); wjFlagSet('chakou', 'on', 2); P.x = 70; P.y = 57; mapTick(); S.wj.wq.heitan_0 = {}; S.wj.found.qingwu = S.wj.found.qingwu || {}; facPanel('wild'); });
  await shot('17_fengwu_page');
  r = await ev(() => ({ tab: FAC_TABS.join(), last: FAC_TABS[FAC_TABS.length - 1], txt: document.body.innerText.includes('枯骨獸徑') && document.body.innerText.includes('風物') }));
  ok(r.last === '門派' && /風物,(歲時,)?門派/.test(r.tab) && r.txt, '風物頁不對 ' + JSON.stringify(r));
  await ev(() => { closePanel(); mapPanel(); });
  await shot('18_bigmap_marks');
  r = await ev(() => { closePanel(); const m = {}; for (const l of WJ_LOCS) m[l] = wjMarks(l).map(x => x[0]).join(''); return m; });
  ok(Object.values(r).join('').includes('季') && Object.values(r).join('').includes('主') && Object.values(r).join('').includes('單'), '大地圖少了季／主／單 ' + JSON.stringify(r));
  r = await ev(() => { S.wj.flag.kugu.rh = null; const x = rumorNew(); return x && x.text; });
  ok(/爪痕|異獸|商隊/.test(r || ''), '主打沒有傳聞 ' + r);
  r = await ev(() => helpPages().some(p => p[0] === '風物') && HELP_CAT['風物'] === 1);
  ok(r, '說明沒有風物頁');

  // 10. 存讀檔：主打、商隊貨表、委託留著；ACT_FAST 下讀檔不會自己跑
  r = await ev(() => {
    const s = serialize(), o = JSON.parse(s); o.wj = undefined; delete o.wj; loadState(JSON.stringify(o)); mapTick(); const fresh = !!S.wj && S.wj.flag.chakou.st === 'cool';
    loadState(s); SHOPS.wj_caravan.stock = []; restock(); mapTick(); return { fresh, v: S.v, st: S.wj.flag.chakou.st, stock: SHOPS.wj_caravan.stock.length, boss: !!T.who('wj_cvboss') };
  });
  ok(r.fresh && r.v === 3 && r.st === 'on' && r.stock >= 3 && r.boss, '存讀檔不對 ' + JSON.stringify(r));

  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no console errors');
  console.log(fail.length ? 'FAIL:\n' + fail.join('\n') : 'wildx: all ok');
  await b.close(); process.exit(fail.length || errs.length ? 1 : 0);
})();
