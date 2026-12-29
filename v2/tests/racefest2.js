// V2-R2b 族的節（js/race_fest2.js）：
// 每個節：那一天才有、擺設擺得出來、同族的人到得了該在的地方（不疊、不堵門）、時段推進、過後收乾淨；
// 你是那一族：狐民不戴面具提燈與喜結、厭火人火把多燒與送火、奇肱人參展、夸父坐圈添柴、毛民獻山貨；
// 月市：猜面具、對歌、買東西存貨、租席子；開山祭：山上多長、交頭山、唱名、頭把刀、分山貨、草繩、大雨延一天；
// 外地同族掛東西、閒話、說明頁；平常日 woNow 是 null、沒有擺設；存讀檔後還在、沒有底線欄位；沒有頁面錯誤
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const seed = await require('./hold')(p);
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P); await p.clock.runFor(500);
  await p.evaluate(() => {
    closePanel(); window.T = { yr: 2, fail: [], ok(c, m) { if (!c) T.fail.push(m); },
      heal() { P.hp = maxHp(); P.fat = 0; P.sat = 90; P.cold = 0; S.over = 0; S.ents = S.ents.filter(e => e.k !== 'mon'); if (S.pw && S.pw.list) S.pw.list = []; },
      // 去某張圖、某日某刻：doy 從 0 起（春 1 日）
      go(map, doy, m, x, y) { closePanel(); headClose(); S.t = (T.yr * 120 + doy) * 1440 + m; SHL_TIME._force({ wx: 'clear' }); if (mapId() === map) gotoMap(map === 'zhenxi' ? 'qingqiu' : 'zhenxi', 40, 40); gotoMap(map, x, y); T.heal(); festSync(); },
      run(to) { const z = S.t + ((to - S.t % 1440) + 1440) % 1440; while (S.t < z) { T.heal(); passTime(2, {}); festSync(); } },
      e(id) { return S.ents.find(e => e.def === id && !e.dead); }, w(...L) { return L.map(id => { const e = T.e(id); return e ? id + '@' + e.x + ',' + e.y + (e._wo ? 'w' : '') + (e._wop > S.t ? 'P' : '') + (e._path ? e._path.length : 'x') + (e.hurt >= day() ? '傷' : '') : id + ' 不在'; }).join(' '); }, at(id, x, y, r) { const e = T.e(id); return !!e && Math.max(Math.abs(e.x - x), Math.abs(e.y - y)) <= (r || 0); },
      n(o) { let c = 0; for (let k = 0; k < OB.length; k++) if (OB[k] === o) c++; return c; }, find(o) { return OB.indexOf(o); },
      opt(id, act) { const e = T.e(id); return e && talkOpts(e).find(o => o.act === act); }, on(id, act) { const q = { line: '' }; WK_ON[act].call(q, T.e(id)); return q.line; },
      pick(re) { const o = HEAD && HEAD.opts && HEAD.opts.find(o => re.test(o.label)); if (!o) return false; headClose(); o.fn(); return true; },
      // 站著的人不疊、不堵門
      clash() { const L = S.ents.filter(e => e._wo && !e.dead), ks = L.map(e => K(e.x, e.y)); return ks.length !== new Set(ks).size || L.some(e => OB[K(e.x, e.y)] === O.DOOR && e._wop > S.t); } };
    xiSet('human');
  });
  const sec = async (name, f) => { if (process.env.ONLY && !name.includes(process.env.ONLY)) return; const r = await p.evaluate(f).catch(e => ['丟例外 ' + e.message.slice(0, 300)]); const L = await p.evaluate(() => T.fail.splice(0)); const F = (Array.isArray(r) ? r : []).concat(L); console.log((F.length ? 'FAIL ' : 'ok   ') + name + (F.length ? '：' + F.join('；') : '')); if (F.length) process.exitCode = 1; };

  await sec('平常日：沒有節、沒有擺設', () => {
    for (const [m, x, y] of [['qingqiu', 69, 46], ['miaoqun', 46, 42], ['danhu', 100, 73]]) { T.go(m, 80, 600, x, y); T.run(640); T.ok(woNow() === null, m + ' 有節'); T.ok(!NSA_DK.wo && !S.ents.some(e => e._wo), m + ' 有擺設或有人'); }
    T.ok(WO_NEW.every(id => FL_IDS.includes(id) && FEST_EXTRA.some(f => f.id === id) && FL_STR.today[id] && FL_STR.eve[id] && UD_AT[id] && UD_DO[id]), '節沒登記齊');
    T.ok(Object.keys(WO_ST).every(v => WO_GOODS[v] && WO_GOODS[v].length), '有攤子沒貨');
  });

  await sec('狐嫁女：鎮民各有份、隊伍裡有名有姓的人', () => {
    T.go('qingqiu', 36, 1190, 90, 44); T.run(1320);
    T.ok(T.at('qq2_oldw', 88, 33), '蘭姥沒在喜宴'); T.ok(T.n(O.WO_DOOR) >= 4, '門口沒掛燈'); T.ok(T.at('qq2_jader', 86, 48, 3), '沒人撒花瓣');
    T.run(1420); const L = nsaHjLead(nsaHjStep()), R0 = nsaHjRoute(), on = (id) => { const e = T.e(id), i = R0.findIndex(([x, y]) => x === e.x && y === e.y); return i >= 0 && i < L.idx; };
    T.ok(on('qq2_winer') && on('qq2_fisher'), '迎親隊裡沒有桂守成、江浦 ' + ['qq2_winer', 'qq2_fisher'].map(id => { const e = T.e(id); return `${id}${e.x},${e.y}${e.st} 路${e._path ? e._path.length : -1} 等${(e._wop || 0) - S.t}`; }) + ' 隊頭' + L.idx); T.ok(T.n(O.WO_PETAL) === 3, '路上沒花瓣'); T.ok(LIGHTS.some(l => l.nsa === 'womv'), '提燈的沒有光'); T.ok(!T.clash(), '有人疊在一起');
    T.run(130); T.ok(woNow() === null && T.n(O.WO_DOOR) === 0, '過後沒收');
  });
  await sec('狐嫁女：你是狐民（不戴面具、提燈、喜結）；別族照舊要面具', () => {
    T.go('qingqiu', 36, 1300, 90, 44); const near = () => { const L = nsaHjLead(nsaHjStep()), q = nsaHjRoute()[Math.max(0, L.idx - 6)], s = nsaNearFree(q[0], q[1] + 1); P.x = s[0]; P.y = s[1]; };
    near(); nsaS().mask = false; nsaHjCheck(); T.ok(nsaHj().st === '', '人族沒面具也跟上了');
    xiSet('fox'); near(); nsaHjCheck(); T.ok(nsaHj().st === 'on', '狐民沒跟上'); nsaHjOut('x'); T.ok(nsaHj().st === 'on', '狐民碰一下就被趕');
    for (let i = 0; i < 140 && nsaHj().st === 'on'; i++) { T.heal(); passTime(2, {}); near(); nsaHjCheck(); } T.ok(nsaHj().st === 'feast', '沒跟到喜宴 ' + nsaHj().st);
    festSync(); const n = countItem('wo_xijie'), l = T.on('nsa_hjpo', 'nsa_hjdrink'); T.ok(countItem('wo_xijie') === n + 1 && /自家人/.test(l), '沒多給喜結'); T.on('nsa_hjpo', 'nsa_hjdrink'); T.ok(countItem('wo_xijie') === n + 1, '給了兩次'); xiSet('human');
  });

  await sec('月市：攤子、燈、四方的狐民、自己人也擺', () => {
    T.go('qingqiu', 72, 700, 69, 46); T.run(720); T.ok(T.n(O.WO_LAMP) === 4 && !flHere(), '前一天沒預備');
    T.go('qingqiu', 73, 1130, 69, 47); T.run(1290);
    T.ok(T.n(O.WO_STALL) === 8 && T.n(O.WO_MAT) === 2 && T.n(O.WO_LAMP) === 11, '攤子不齊 ' + [T.n(O.WO_STALL), T.n(O.WO_MAT), T.n(O.WO_LAMP)]);
    T.ok(LIGHTS.filter(l => l.o === O.WO_LAMP).length === 11, '月燈不亮'); T.ok([0, 1, 2, 3, 4, 5].every(i => { const e = T.e('wo_yf' + i); return e && raceOf(e) === 'fox'; }), '外地狐民沒到');
    T.ok(T.at('qq2_jader', 63, 50) && T.at('qq2_winer', 71, 50) && T.at('qq2_oldw', 66, 46), '自己人沒擺攤'); T.ok(!T.clash(), '有人疊在一起');
    P.gold = 200; const k = T.find(O.WO_LAMP); T.ok(ODEF[O.WO_LAMP].t && k >= 0, '月燈沒說明'); woStallBuy(0); T.ok(T.pick(/半面/) && countItem('wo_halfmask') === 1 && P.gold === 176, '買不到半面'); woStallBuy(0); T.pick(/半面/); woStallBuy(1); woStallBuy(0); const g = P.gold; T.pick(/半面/); T.ok(P.gold === g, '換一攤存貨就回來了'); headClose();
  });
  await sec('月市：猜面具、對歌、租席子', () => {
    const N = Object.fromEntries(WO_MQ.map(q => [q[0], q[1]])), n = countItem('wo_halfmask');
    woMask(); for (let i = 0; i < 3; i++) { const q = Object.keys(N).find(t => HEAD.text.startsWith(t)); T.ok(q && T.pick(new RegExp('^' + N[q] + '$')), '第 ' + i + ' 輪沒有對的選項'); } T.ok(countItem('wo_halfmask') === n + 1, '猜中三個沒給'); T.ok(T.opt('wo_yf0', 'wo_mask').dis, '一晚猜兩次');
    const s0 = SELL_MULTS.reduce((x, f) => x * f(null, { id: 'bread' }), 1); woSing(); for (let i = 0; i < 3; i++) { const q = WO_GE.find(q => HEAD.text.includes(q[0])); T.pick(new RegExp('^' + q[1].slice(0, 5))); } T.ok(woOn('yb'), '對滿三句沒記上'); T.ok(Math.abs(SELL_MULTS.reduce((x, f) => x * f(null, { id: 'bread' }), 1) / s0 - 1.1) < 1e-6, '賣價沒多一成');
    addItem('ring_jade', 3); addItem('bread', 3); P.gold = 100; const c0 = P.inv.reduce((a, it) => a + it.n, 0); woRent(); T.ok(T.pick(/玉戒/) && T.pick(/玉戒/) && T.pick(/開始賣/), '租席子選單不對'); const d = c0 - P.inv.reduce((a, it) => a + it.n, 0); T.ok(woS().d.rent === day() && d >= 0 && d <= 2, '沒擺成'); T.ok(d ? P.gold > 100 : P.gold === 95, '銀兩不對 ' + d + '/' + P.gold);
    const hi = woAsk({ id: 'ring_jade' }, 0), k0 = P.attr.kou; P.attr.kou = 20; T.ok(woAsk({ id: 'ring_jade' }, 0) > hi, '口才沒影響價'); P.attr.kou = k0; headClose();
    T.run(125); T.ok(!T.n(O.WO_STALL) && !T.e('wo_yf0'), '散了沒收');
    T.go('qingqiu', 75, 600, 69, 46); T.run(604); T.ok(T.n(O.WO_LAMP) === 4, '過後的燈竿沒留'); T.go('qingqiu', 78, 600, 69, 46); T.run(604); T.ok(T.n(O.WO_LAMP) === 0 && !NSA_DK.wo, '過後沒收乾淨');
  });

  await sec('祝火節：請火、一喊、大家一起點、吐火戲', () => {
    T.go('yanzhou', 104, 950, 80, 38); T.run(1108); const q = S.ents.filter(e => WO_ZQ[e.def] !== undefined && Math.abs(e.x - 83) <= 4 && Math.abs(e.y - 38) <= 5).length; T.ok(q >= 4, '請火的隊伍只有 ' + q); T.ok(T.n(O.WO_FIREPOT) === 4, '門口沒擺火盆 ' + T.n(O.WO_FIREPOT));
    let fl = 0; const f0 = UI.float; UI.float = function (x, y, t) { if (/火來/.test(t)) fl++; return f0.apply(this, arguments); }; T.run(1112); UI.float = f0; T.ok(fl >= 4, '沒有齊聲一喊 ' + fl);
    T.run(1160); T.ok(OVAR[woBraz(4)] === 1 && !nsaZh().lit.length, '別人點的火盆沒亮，或算到你頭上'); const w = S.ents.filter(e => e._wo && e._wo.it === 'fire').length; T.ok(w >= 4, '路上沒有小火光 ' + w);
    nsaZhTorch('x'); const tu = nsaZh().tu - S.t; T.ok(tu === 60, '人族的火把 ' + tu); const kb = woBraz(4); interactObj(kb % MW, kb / MW | 0); T.ok(nsaZh().lit.includes(kb), '別人點過的你點不算');
    T.run(1280); T.ok(T.at('yzu_menzhu', ...WO_ZSPIT[0]) && T.at('yzu_buzhu', ...WO_ZSPIT[1]), '吐火戲沒人 ' + T.w('yzu_menzhu', 'yzu_buzhu')); T.ok(WO_ZSPIT.every(([x, y], i) => i === 0 || Math.abs(x - WO_ZSPIT[i - 1][0]) >= 3), '離人不到兩格');
    P.x = 71; P.y = 41; T.ok(!woClear(T.e('yzu_buzhu')), '你站在旁邊還吐'); const lit = [...Array(OB.length).keys()].filter(k => OB[k] === O.WO_FIREPOT && OVAR[k] === 1).length; T.ok(lit >= 3, '送到家的火只有 ' + lit); T.ok(!T.clash(), '有人疊在一起');
  });
  await sec('祝火節：你是厭火人（火把久、送火一戶）', () => {
    xiSet('yanhuo'); T.yr++; T.go('yanzhou', 104, 1100, 80, 38); T.run(1114); nsaZhTorch('x'); T.ok(nsaZh().tu - S.t === 90, '火把沒多燒');
    const k = [...Array(OB.length).keys()].find(k => OB[k] === O.WO_FIREPOT && OVAR[k] === 0), n = countItem('nsa_zhcake'); ODEF[O.WO_FIREPOT].use(k % MW, k / MW | 0, k); festSync(); T.ok(woS().d.send && OVAR[k] === 1 && countItem('nsa_zhcake') === n + 1, '送火沒成');
    const k2 = [...Array(OB.length).keys()].find(k => OB[k] === O.WO_FIREPOT && OVAR[k] === 0); if (k2) ODEF[O.WO_FIREPOT].use(k2 % MW, k2 / MW | 0, k2); T.ok(countItem('nsa_zhcake') === n + 1, '送了兩戶'); xiSet('human');
  });

  await sec('飛車會：推出門口、挑毛病、孩子圍著；你參展', () => {
    T.go('qigong', 39, 470, 30, 22); T.run(700); T.ok(T.n(O.WO_GADG) >= 6, '門口沒東西 ' + T.n(O.WO_GADG)); T.ok(T.at('qg_test', 36, 21) && T.at('qg_shuang', 37, 22), '沒人挑毛病'); T.ok(T.at('wo_fk0', 36, 22, 3) && T.at('wo_fk1', 36, 22, 3) && T.at('wo_fcm', 36, 22, 3), '沒人圍著');
    T.ok(childIs(T.e('wo_fk0')), '孩子不受保護'); T.ok(!T.clash(), '有人疊在一起'); T.ok(!T.opt('hwx_fcoff', 'wo_expo'), '人族也能參展'); xiSet('qigong'); T.ok(T.opt('hwx_fcoff', 'wo_expo'), '奇肱人沒有參展');
    P.inv = P.inv.filter(it => !ITEMS[it.id].slot); woExpo(); T.ok(!woS().d.expo && !(HEAD && HEAD.opts), '買來的也能參展'); const id = Object.keys(ITEMS).find(i => ITEMS[i].t === 'weapon'); P.inv.push({ id, n: 1, q: 'legend', by: P.name || '你' }); P.gold = 0; woExpo(); T.ok(T.pick(/./) && woS().d.expo === 1, '參展沒成'); T.ok(countItem('wo_medal') === 1 && P.gold === 30 && woOn('qg') && P.inv.some(it => it.id === id), '傳說品沒拿頭名 ' + P.gold); woExpo(); T.ok(P.gold === 30, '參展兩次'); xiSet('human'); headClose();
    T.run(1100); T.go('qigong', 40, 600, 30, 22); T.ok(!T.n(O.WO_GADG) && !T.e('wo_fk0'), '隔天沒收');
  });

  await sec('長夜火：整夜圍著、輪流添柴、天亮朝東喊；你坐進圈子', () => {
    T.go('danhu', 104, 1080, 101, 74); T.run(1320); const seat = () => S.ents.filter(e => e._wo && raceOf(e) === 'kuafu' && Math.max(Math.abs(e.x - 101), Math.abs(e.y - 69)) <= 5).length; T.ok(seat() >= 5, '圈子裡只有 ' + seat());
    const f = bsxLnS('danhu').fire; T.ok(f === 1, '添了一回柴火應該是 1，是 ' + f); T.ok(!T.opt('bsx_ln0', 'wo_sit'), '人族也能坐圈'); xiSet('kuafu'); T.ok(T.opt('bsx_ln0', 'wo_sit'), '夸父坐不進去');
    for (let i = 0; i < 3; i++) { T.heal(); woSit(); T.heal(); } T.ok(S.wo.ln.n === 3 && bsxLnS('danhu').fire >= 1 && !bsxLnS('danhu').out, '坐三輪火還是滅了'); P.x = 101; P.y = 73; addItem('wood', 9);
    const z = S.t + ((352 - S.t % 1440) + 1440) % 1440; while (S.t < z) { T.heal(); if (bsxLnS('danhu').fire < 3) { addItem('wood', 1); bsxAddWood(); } passTime(2, {}); festSync(); } T.ok(seat() >= 5, '半夜跑掉了，剩 ' + seat()); T.ok(!T.clash(), '有人疊在一起');
    let cry = 0; const l0 = log; log = function (t) { if (/回來了/.test(t)) cry++; return l0.apply(this, arguments); }; T.run(362); log = l0; T.ok(cry === 1, '天亮沒喊 ' + cry); T.ok(bsxLnBuff(), '守夜沒得長夜不寒');
    const w = warmPts(); xiSet('human'); T.ok(warmPts() === w - 1, '夸父沒多一點禦寒 ' + w + '/' + warmPts()); T.run(420); T.ok(woNow() === null && !T.n(O.WO_DOOR), '天亮沒收');
    T.go('hanyuan', 104, 1080, 34, 70); T.run(1320); T.ok(T.at('hyn_barter', 33, 68, 1), '寒淵沒人守 ' + T.w('hyn_barter', 'hyn_campw'));
  });

  await sec('毛民趕廟會：席子、小棚、獻山貨', () => {
    T.go('miaoqun', 14, 400, 38, 38); T.run(660); T.ok(T.n(O.WO_OFFER) === 1 && T.n(O.WO_HUT) === 2, '席子小棚沒擺'); T.ok(S.ents.filter(e => e._wo && e._wo.it === 'grass').length >= 3, '沒人在樹下編東西'); T.ok(!T.clash(), '有人疊在一起');
    P.inv = P.inv.filter(it => !WO_WILD.has(it.id)); const use = () => ODEF[O.WO_OFFER].use(); use(); T.ok(!T.pick(/獻/), '沒山貨也能獻'); addItem('herb_zx', 12); use(); T.ok(T.pick(/獻 5/) && countItem('wo_braid') === 1 && countItem('herb_zx') === 7 && !woOn('gb'), '外族獻山貨不對'); use(); T.ok(!T.pick(/獻/), '一年獻兩次');
    T.yr++; T.go('fusang', 69, 400, 78, 49); T.run(660); T.ok(T.n(O.WO_OFFER) === 1 && T.n(O.WO_HUT) === 2, '萬神大會沒擺'); xiSet('maomin'); const a = affixSum('gather'); use(); T.pick(/獻 5/); T.ok(woOn('gb') && affixSum('gather') === a + 10, '毛民沒得採集祝福'); xiSet('human');
  });

  await sec('開山祭：祭山、進山、頭山、唱名、分山貨', () => {
    T.yr++; WO_KC[(S.seed || 0) + ':' + T.yr] = [0, 6]; delete S.wo; T.go('miaoqun', 4, 700, 46, 42); T.run(704); T.ok(T.n(O.WO_ROCK) === 1, '前一天沒預備'); T.go('miaoqun', 5, 355, 44, 41); T.run(462);
    T.ok(flHere() === 'wo_kai' && T.n(O.WO_ROCK) === 1 && T.n(O.WO_PILE) === 1 && T.n(O.WO_STALL) === 1, '沒擺上'); const near = (x, y, r) => S.ents.filter(e => e._wo && Math.max(Math.abs(e.x - x), Math.abs(e.y - y)) <= r).length; T.ok(near(41, 39, 5) >= 5, '祭山的人只有 ' + near(41, 39, 5));
    const herbs = Object.keys(NODE_AT).filter(k => GN[NODE_AT[k].o].kind === 'herb'), sh = herbs.filter(k => nodeShown(+k)).length; T.ok(sh >= herbs.length - herbs.filter(k => GN[NODE_AT[k].o].skill).length, '山上沒全開 ' + sh + '/' + herbs.length);
    P.inv = P.inv.filter(it => !WO_WILD.has(it.id)); addItem('herb_zx', 50); ODEF[O.WO_PILE].use(); T.ok(!T.pick(/倒/), '買來的也能交'); T.run(660); T.ok(near(48, 38, 6) <= 2, '沒人進山'); const n0 = woKd().got; gatherYield({ item: 'herb_zx', kind: 'herb' }); T.ok(woKd().got >= n0 + 2, '收成沒加');
    for (let i = 0; i < 14; i++) gatherYield({ item: 'herb_zx', kind: 'herb' }); const z = OVAR[T.find(O.WO_PILE)]; T.run(1000); T.ok(near(48, 40, 5) >= 5, '沒揹回來 ' + near(48, 40, 5));
    // 站住＝同一格連續六拍都有同一個人；剛好走過去的（往別處走的、巡路的差役）不算
    const hold = new Map([[48, 39], [47, 38], [49, 38]].map(([x, y]) => [K(x, y), entAt(x, y)])); for (let i = 1; i < 6; i++) { T.run(1000 + i * 2); for (const [k, e] of hold) if (entAt(k % MW, (k / MW) | 0) !== e) hold.set(k, null); }
    T.ok([...hold.values()].every(e => !e), '頭山前面被站住 ' + S.ents.filter(e => Math.abs(e.x - 48) + Math.abs(e.y - 38) === 1).map(e => e.def + (e._wo ? 'w' : '') + (e._pt % MW) + ',' + (e._pt / MW | 0))); T.ok(OVAR[T.find(O.WO_PILE)] > z, '頭山沒長高'); T.ok(!T.clash(), '有人疊在一起');
    ODEF[O.WO_PILE].use(); T.ok(T.pick(/全部/) && woOn('gb') && woOn('rp'), '交了沒繫草繩'); T.ok(T.opt('wo_ksh', 'wo_share').dis, '太早就能領'); T.run(1022); T.ok(woKd().rank === 1 && countItem('wo_knife') === 1, '沒唱名 ' + JSON.stringify(woKd())); T.run(1060); T.ok(countItem('wo_knife') === 1, '頭把刀給了兩把');
    const h = countItem('herb_zx'); T.on('wo_ksh', 'wo_share'); T.on('wo_ksh', 'wo_share'); T.ok(countItem('herb_zx') === h + 2, '分山貨不對'); T.run(1204); T.ok(!T.e('wo_ksh'), '散了人還在'); P.gold = 50; headClose(); woStallBuy(8); T.ok(!T.pick(/兩/) && P.gold === 50, '散了還在賣');
    T.go('miaoqun', 6, 600, 46, 42); T.ok(T.n(O.WO_PILE) === 1 && !flHere(), '隔天席子沒留'); T.go('miaoqun', 9, 600, 46, 42); T.ok(!T.n(O.WO_PILE) && !T.n(O.WO_ROCK), '沒收乾淨'); T.go('fusang', 5, 380, 70, 50); T.run(470); T.ok(T.n(O.WO_ROCK) === 1 && T.e('fsg_reeler')._wo, '扶桑坡沒有');
  });
  await sec('開山祭：大雨延一天、瘴氣少、頭把刀只算一把', () => {
    const y = T.yr + 50, w0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = (t, m) => (m === 'miaoqun' ? 'downpour' : w0(t, m)); const a = woKaiAt((y * 120 + 5) * 1440); SHL_TIME.weatherHere = () => 'rain'; const c = woKaiAt(((y + 1) * 120 + 5) * 1440); SHL_TIME.weatherHere = w0; T.ok(a.join() === '0,7' && c.join() === '0,6', '大雨沒延或小雨也延 ' + a + '|' + c);
    const g = affixSum('gather'); addItem('wo_knife', 3); T.ok(affixSum('gather') === g, '頭把刀疊加');
  });

  await sec('外地同族、閒話、說明頁、存讀檔', () => {
    const near = (doy) => { T.go('zhenxi', doy, 1202, 40, 40); T.run(1210); return woNow(); }; let F = near(36); T.ok(!F || F.away, '外地也開席'); T.go('zhenbei', 104, 1090, 40, 40); T.run(1210); F = woNow(); T.ok(F && F.away && ['kuafu', 'yanhuo'].includes(F.race), '外地同族沒動靜');
    const has = (r, f, i) => xoSay(r).includes(WO_SAY[f][i]); T.go('zhenxi', 35, 600, 40, 40); T.ok(has('fox', 'nsa_huj', 0), '前一天沒提'); T.go('zhenxi', 38, 600, 40, 40); T.ok(has('fox', 'nsa_huj', 2) && !has('maomin', 'wo_kai', 2), '過後的話不對');
    const h = helpPages().find(x => x[0] === '種族')[1]; T.ok(Object.values(RACES).every(r => h.includes(r.n)) && (h.match(/祭典：/g) || []).length === 8, '說明頁不是八族');
    T.go('miaoqun', 5, 600, 46, 42); T.run(620); const s = serialize(); T.ok(!/"_wo/.test(s) && /"wo":\{/.test(s), '存檔欄位不對'); loadState(s); festSync(); T.ok(woS().d && flHere() === 'wo_kai' && T.n(O.WO_PILE) === 1, '讀回來不見了'); const o = JSON.parse(s); delete o.wo; loadState(JSON.stringify(o)); woS(); T.ok(S.wo.d, '舊存檔讀不進來');
  });
  if (errs.length) { console.log('FAIL 頁面錯誤', errs.slice(0, 5)); process.exitCode = 1; }
  if (process.exitCode) console.log('SEED=' + seed);
  await b.close();
})();
