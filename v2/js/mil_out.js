'use strict';
/* V2-9T 從軍：外區三座鎮城的駐軍——鎮北玄武軍（xw）、鎮東青龍軍（ql）、鎮南朱雀軍（zq）；十二件當地軍令；五軍共用的新軍階「隊正」；調防。
 * 軍餉、當值、期滿、擅離、逃兵、對帳全用 mil.js 那一套：S.mil.f 多三個值，階記在 S.mil.yr。
 * 存檔（都在 S.mil，用到才長出來，舊存檔缺的補預設）：yr 三軍的階、ym 軍功、yn 交過幾件、yban 逃兵不再收、yo 手上的軍令、yx 正要調去哪、yt0 上次調防時服過幾期、
 *   s3 當什長交過幾件（隊正的門檻）、yasg 這一期分派過幾次、ybook 上次看小帳的軍日、ymr 兩個兵哪一天在包紮、yug 哪一次大事叫過急令。
 * 不寫走失、找人、護送人、拐帶；軍令只有守、巡、修、運東西、打害獸、對帳、操練。畫在 art_mil_out.js。 */
const YT = { REP: [0, 10, 25, 45, 65], MERIT: [0, 0, 6, 16, 0], TERMS: [0, 0, 1, 2, 3], S3: 5, CAUGHT: .5, MOVE: 10, ASG: 3, BOOK: 10, URG: { rep: 1, gold: 15 },
  RACE_FOOD: 15, LOOP: 300, CART: { hp: 120,  stick: .05, push: 15, wolf: .5 }, SEEP: { dry: .35, wet: .8 }, GEAR: { hold: 3, due: 240, ok: 6 }, BLUR: .6 };
// 每一軍：在哪、找誰、隊列、營裡的東西放哪
const YT_A = {
  xw: { n: '玄武軍', t: '鎮北', map: 'zhenbei', fac: 'xuanwu', bai: 'zb_captain', home: '牆下', where: '冰牆中關前場', rect: [58, 4, 72, 11], row: [[61, 6], [62, 6], [63, 6]], slot: [64, 6], sg: [66, 5], door: [63, 10], off: 8,
    board: [67, 6], pot: [71, 8], flag: [67, 9], gate: [62, 10], bunk: 'zb_b_bar', jail: () => ZB_JAIL, look: (o) => ZB_LOOK.xw(Object.assign({ mail: YT_MAIL.xw }, o)), join: '先到配給所找軍需官入籍', mem: () => zbS().mem,
    grant() { zbS().mem = 1; for (const i of ['zb_pai', 'zb_yaopai']) if (!countItem(i)) addItem(i, 1); }, race: ['kuafu'], raceT: '「夸父的弟兄，碗給大的。牆根那幾塊石頭，就是你們的人扛來的。」', food: '酸菜羊肉湯',
    flagT: '黑布青邊，繡著龜蛇。風雪再大，這面旗不收。', gateT: '兩根包鐵的黑木柱，橫額上一塊龜蛇牌。' },
  // 隊列、大灶避開勢力事件擺東西的格子（大考 70,28／74,28、火藥庫走水 72,65／74,65；tests/face.js）
  ql: { n: '青龍軍', t: '鎮東', map: 'zhendong', fac: 'qinglong', bai: 'zd_duwei', home: '青龍營', where: '青龍營校場', rect: [65, 21, 78, 33], row: [[66, 28], [67, 28], [68, 28]], slot: [69, 28], sg: [70, 26], door: [71, 31], off: 8,
    board: [66, 33], pot: [76, 28], flag: [66, 31], gate: [69, 32], bunk: 'zd_b_bar', jail: () => ZD_JAIL, look: (o) => ZD_LOOK.ql(Object.assign({ mail: YT_MAIL.ql }, o)), join: '先過經閣考校、找將軍投軍', mem: () => zdS().mem,
    grant() { Object.assign(zdS(), { exam: 1, mem: 1 }); if (!countItem('zd_pai')) addItem('zd_pai', 1); }, race: ['maomin'], raceT: '「毛民的弟兄看天比我們準。這碗多擱了海菜，拿去。」', food: '海菜魚粥',
    flagT: '青綠的燕尾長旗。下雨前要先收，濕了就捲不動。', gateT: '青漆圓柱，橫額翹著兩個角，掛一塊游龍牌。' },
  zq: { n: '朱雀軍', t: '鎮南', map: 'zhennan', fac: 'zhuque', bai: 'zn_xiaowei', home: '朱雀營', where: '朱雀營東場', rect: [66, 60, 80, 68], row: [[71, 64], [72, 64], [73, 64]], slot: [74, 64], sg: [76, 64], door: [73, 61], off: 18,
    board: [69, 61], pot: [77, 66], flag: [78, 61], gate: [71, 62], bunk: 'zn_b_barr', jail: () => ZN2_JAIL, look: (o) => ZN2_LOOK.zq(Object.assign({ mail: YT_MAIL.zq }, o)), join: '先到將軍府投朱雀軍', mem: () => znS().mem,
    grant() { znS().mem = 1; if (!countItem('zn_pai')) addItem('zn_pai', 1); }, race: ['yanhuo', 'fox'], raceT: '「南山自己的人，辣子隨便加。灶邊那個暖位子留給你。」', food: '辣子燜飯',
    flagT: '朱紅的三角旗，金邊。天越熱，旗越紅。', gateT: '兩根紅柱箍著銅，柱頂各一朵銅火。' }
};
const YT_BYMAP = {}; for (const a in YT_A) { YT_BYMAP[YT_A[a].map] = a; MIL_ARMY[a] = YT_A[a].n; MIL_SITE[a] = { bai: YT_A[a].bai, home: YT_A[a].home, duty: `到${YT_A[a].t}${YT_A[a].where}點卯，再交一件${YT_A[a].n}令` }; }
const YT_ARMY5 = ['dawn', 'wl', 'xw', 'ql', 'zq'];
function ytX() {
  const X = milS();
  if (!X.yr) Object.assign(X, { yr: { xw: -1, ql: -1, zq: -1 }, ym: { xw: 0, ql: 0, zq: 0 }, yn: { xw: 0, ql: 0, zq: 0 }, yban: {}, yo: null, yx: null, s3: {} });
  return X;
}
const ytIn = (a) => milIn() && milF() === a;
const ytWx = (a) => { const w = SHL_TIME.weatherHere(S.t, YT_A[a].map); return { snow: /snow|blizzard/.test(w), fog: /fog|mist|miasma/.test(w), rain: a === 'ql' ? zdRain() : /rain|storm|downpour/.test(w) }; };
// 那一區的大事正熱著：對應的軍令變急令
const YT_URG = { xw: ['bai', ['shovel', 'cart']], ql: ['mei', ['sea', 'gear']], zq: ['zhang', ['well', 'road']] };
function ytUrg(op) { const [id, L] = YT_URG[YT_OPS[op].a], e = L.includes(op) && ygOf(YT_A[YT_OPS[op].a].map); return !!(e && e.id === id && e.main); }

/* ---------- 十二件軍令：名字、怎麼做、聲望、敷衍時做的事與被看見時的一句 ---------- */
const YT_OPS = {
  snow: { a: 'xw', n: '巡雪線', rep: 2, d: '西邊雪地五根巡樁，換上新旗，5 小時內走完。下雪、起霧一根要多花 10 分鐘。', lazy: '你在背風的石頭後坐了半天，回去說五根都換了。', got: '伍長指著你乾淨的靴子：「雪線上回來的，靴子這麼乾？」' },
  fire: { a: 'xw', n: '守烽台', rep: 2, d: '夜裡 19:00 到 02:00 上西烽燧，看遠處三盆火號，記四回。左＝平安、中＝缺柴、左右＝有獸、全亮＝來人。', lazy: '你把冊子一口氣填滿「平安」，裹著毯子睡了。', got: '校尉翻開冊子：「昨夜東燧報了獸，你這本寫平安？」' },
  shovel: { a: 'xw', n: '鏟城頭雪', rep: 2, d: '冰牆上八堆雪，6 小時內鏟完；還在下雪就會再積。下雪、入冬或鬧白災才派。', lazy: '你把雪推到垛口後面，看著像是鏟過了。', got: '一塊雪從垛口滑下來，正好落在校尉肩上。' },
  cart: { a: 'xw', n: '押糧去單狐', rep: 3, min: 1, d: '帶糧車從西路出城，走到單狐山邊春村外的卸糧處。雪天車輪會陷，路上可能有狼。', lazy: '你讓糧車停在路口，回去說送到了。', got: '卸糧處的人先一步回來了：「糧呢？」' },
  sea: { a: 'ql', n: '巡海堤', rep: 2, d: '東岸五段石堤，一段一段看。滲水的堵上沙袋（20 分鐘），沒事的記一筆。雨天滲得多。', lazy: '你站在城門口望了一眼海，回去說堤好好的。', got: '都尉指著地圖：「第三段的牌子，你掛了沒？」' },
  gear: { a: 'ql', n: '收旗械', rep: 2, d: '下雨、打雷時派：把營裡淋著的八樣旗鼓器械搬進收械棚，一趟拿三樣，4 小時內收完。', lazy: '你搬了兩樣，剩下的拿草蓆一蓋。', got: '草蓆底下淌出水來，都尉掀開一角，沒說話。' },
  beast: { a: 'ql', n: '清林裡害獸', rep: 3, min: 1, d: '北坡竹林與茶林裡的峳峳踩壞了苗圃：打退三頭。', lazy: '你在林子口撿了幾根毛，拿回去交差。', got: '都尉捻了捻那撮毛：「這是貓毛。」' },
  ship: { a: 'ql', n: '對船稅', rep: 2, d: '東岸三條船，數清船上的貨，再到稅桌把帳上對不起來的那一筆挑出來。', lazy: '你沒去數貨，把帳照著抄了一遍。', got: '帳房翻了翻：「連寫錯的字都照抄？」' },
  road: { a: 'zq', n: '巡銅道', rep: 2, d: '東邊運銅的路上五根巡樁，換上新旗。起霧、鬧瘴時常有私銅幫埋伏。', lazy: '你在茶攤喝到太陽偏西，回去說路上太平。', got: '茶攤的帳送到營裡來了，上面寫著你的名字。' },
  well: { a: 'zq', n: '清瘴後的井', rep: 2, d: '城裡城外四口井，先驗水再處置：黃泥要撈、綠膜撒石灰、飄灰加蓋。弄錯兩口算沒辦成。', lazy: '你往每口井裡丟了把鹽，說清過了。', got: '伙房端上來的湯鹹得沒人喝，校尉看著你。' },
  depot: { a: 'zq', n: '守倉', rep: 2, d: '夜裡 19:00 到 02:00 點亮火器庫前的燈。四個角落會有動靜，趕過去看；漏掉兩回算沒守住。', lazy: '你靠著燈柱睡到換班。', got: '校尉把你的帽子還給你：「掛在燈柱上的。」' },
  drill: { a: 'zq', n: '操練新兵', rep: 2, min: 2, d: '東場的鼓旁，照操練單喊五個口令。喊錯兩個就亂了。白天才練，夏天正午太熱不練。', lazy: '你讓新兵自己站著，躲到樹蔭下。', got: '三個新兵站成了三個方向，校尉全看見了。' }
};
const YT_PT = {
  snow: [[24, 9], [25, 18], [21, 22], [10, 24], [7, 31]], sig: [[14, 6], [16, 6], [18, 6]], fdesk: [17, 10], shovel: [[41, 2], [44, 1], [47, 2], [50, 1], [53, 2], [59, 1], [63, 2], [67, 1]], cart: [27, 35], grain: [84, 68],
  sea: [[103, 47], [103, 50], [102, 54], [103, 57], [102, 61]], gear: [[66, 22], [69, 21], [66, 27], [68, 30], [73, 30], [75, 31], [78, 25], [74, 26]], shed: [77, 28], ship: [[103, 33], [103, 38], [103, 43]], sdesk: [99, 34], beast: [14, 12],
  road: [[85, 32], [92, 36], [97, 32], [103, 36], [106, 32]], well: [[90, 61], [80, 72], [50, 73], [36, 66]], lamp: [66, 60], depot: [[69, 68], [58, 67], [70, 63], [59, 63]], drum: [70, 67]
};
const YT_SIGN = [['平安', [1, 0, 0]], ['缺柴', [0, 1, 0]], ['有獸', [1, 0, 1]], ['來人', [1, 1, 1]]], YT_CMD = ['左轉', '右轉', '前進', '蹲下'];
const YT_CARGO = [['鹹魚', '簍', 2], ['茶葉', '包', 3], ['瓷罈', '口', 5]], YT_NOI = [['一隻橘貓蹲在箱子上，瞇著眼看你。', 5], ['油布讓風掀開了，你重新綁緊。', 10], ['老鼠咬破了一個米袋，你趕走牠，把洞塞上。', 10], ['一個黑影扒在牆頭。你喊了一聲，他掉頭就跑。', 5]];

/* ---------- 人：每軍一個伍長、三個點卯的兵；隊正帶的兩個兵（五軍各一對）；糧車 ---------- */
(function () {
  const S1 = (id, role, temper, map, look, pos, sched, lines, o) => { DEF[id] = Object.assign({ id, n: NPC_GEN.nameOf(id, 'soldier', 'm'), role, job: 'soldier', temper, lvl: 9, per: 5, map, brave: 1, look, pos, sched, lines }, o); AFF_GIFT[id] = GIFT_JOB.soldier; };
  const T = {
    xw: ['玄武軍', [{ head: 'furcap', hat: '#2a2a34' }, { build: 'stout', beardStyle: 'full' }, { head: 'hood', build: 'thin' }], { head: 'beard', hair: '#8a8a90', build: 'stout', hand: 'lantern' },
      ['「牆頭風大，帽子繫緊。」', '「昨夜的雪又積到膝蓋了。」', '「灶上那鍋湯，聞著就暖。」'], ['「站直。雪化了也得站直。」', '「牌子上有活，自己挑。」'], ['「牆外那排腳印，不像狼的。」', '「隊正，這邊風小些。」']],
    ql: ['青龍軍', [{}, { head: 'band', build: 'thin' }, { head: 'hat', hat: '#8a7a52', build: 'stout' }], { head: 'beard', hair: '#3a3a34', hand: 'scroll' },
      ['「雲壓下來了，旗得收。」', '「堤上那條縫，我昨天就看見了。」', '「甲片又鏽了一塊，得上油。」'], ['「先唸一遍營規，再出門。」', '「旗乾人才乾。」'], ['「竹葉響，不是風。」', '「隊正，沙袋我來扛。」']],
    zq: ['朱雀軍', [{ head: 'band' }, { build: 'stout', beardStyle: 'goatee' }, { head: 'short', build: 'thin' }], { head: 'beard', hair: '#5a2a1a', build: 'tall', hand: 'hammer' },
      ['「地都是燙的，鞋底要黏住了。」', '「鼓一響我就分不清左右。」', '「今天的辣子放得真兇。」'], ['「聽鼓！不是聽我！」', '「火器庫的燈不能滅。」'], ['「前頭有人把路上的樁拔了。」', '「隊正，你喊，我們動。」']]
  };
  for (const a in T) {
    const [n, L, g, ls, lg, lm] = T[a], A = YT_A[a], off = [A.off, A.door[0], A.door[1], 0];
    A.row.forEach((p, i) => S1(`yt_${a}${i + 1}`, `${n}的兵`, ['frank', 'quiet', 'hot'][i], A.map, A.look(Object.assign({ skin: i }, L[i])), p, [[5, p[0], p[1], 0], off], [ls[i]]));
    S1(`yt_${a}g`, `${n}伍長`, 'alert', A.map, A.look(Object.assign({ skin: 2 }, g)), A.sg, [[5, A.sg[0], A.sg[1], 0], off], lg, { lvl: 12 });
    for (const i of [1, 2]) S1(`yt_m${a}${i}`, `${n}的兵`, i === 1 ? 'hot' : 'quiet', A.map, A.look({ skin: i, hand: i === 1 ? 'spear' : undefined, back: i === 2 ? 'shield' : undefined }), A.sg, [[0, A.sg[0], A.sg[1], 0]], [lm[i - 1]]);
  }
  for (const i of [1, 2]) {
    S1('yt_mdawn' + i, '破曉的兵', i === 1 ? 'hot' : 'quiet', 'guandao', LINE_LOOK(i), [75, 26], [[0, 75, 26, 0]], [['「隊正，走官道還是走坡上？」', '「拒馬那邊我熟。」'][i - 1]]);
    S1('yt_mwl' + i, '白虎軍的兵', i === 1 ? 'hot' : 'quiet', 'guandao', BH_LOOK(i), [18, 27], [[0, 18, 27, 0]], [['「隊正發話，我們照辦。」', '「關外我走過兩趟。」'][i - 1]]);
  }
  S1('yt_cart', '押糧車', 'quiet', 'zhenbei', { head: 'short', hair: '#333', body: 'tunic', cloth: '#2c2c3a', skin: 1 }, YT_PT.cart, [[0, ...YT_PT.cart, 0]], ['（騾子噴了一口白氣。）'], { n: '糧車', job: 'drifter', lvl: 6 });
})();
const YT_DESK = {}; for (const a in YT_A) { YT_DESK[YT_A[a].bai] = a; YT_DESK[`yt_${a}g`] = a; }
const ytWho = (id) => S.ents.find(e => e.def === id && !e.dead);
const ytDrop = (f) => { for (let i = S.ents.length - 1; i >= 0; i--) if (f(S.ents[i])) S.ents.splice(i, 1); };
function ytSpawn(id, x, y) { const e = mkNpc(DEF[id]); placeNear(e, x, y); S.ents.push(e); return e; }

/* ---------- 入伍、升階、逃兵、關禁閉 ---------- */
const ytDes = () => { const Y = S.mil && S.mil.yban; return !!Y && Object.keys(Y).length > 0; };   // 當過外區的逃兵
function ytWhy(a, r) {
  const X = ytX(), A = YT_A[a], rep = Math.floor(repOf(A.fac)), have = X.yr[a];
  if (X.yban[a]) return `${A.n}不收逃兵`;
  if ((X.ban || X.wdes || ytDes()) && K_ORDER.indexOf(kTier(P.karma)) < 3) return '別軍的逃兵，要善名以上才收';
  if (r === 0) return A.mem() ? '' : A.join;
  if (X.svc && milF() !== a) return `已經是${armyName().replace('軍團', '')}的正式兵（正式兵只能在一邊）`;
  if (r === 1) return have >= 1 ? '' : rep < YT.REP[1] ? `${A.n}聲望要 ${YT.REP[1]}（現在 ${rep}）` : X.yn[a] < 1 ? `要先交過一件${A.n}令` : (P.wanted || 0) >= 2 ? '被通緝的不收' : '';
  if (!ytIn(a) || X.awol !== null) return '要在役（入伍、沒擅離）才能升';
  if (r === 4) return ytCapWhy(rep, A.n);
  return rep < YT.REP[r] ? `${A.n}聲望要 ${YT.REP[r]}（現在 ${rep}）` : X.ym[a] < YT.MERIT[r] ? `軍功要 ${YT.MERIT[r]}（現在 ${X.ym[a]}）` : X.terms < YT.TERMS[r] ? `要服滿 ${YT.TERMS[r]} 期（現在 ${X.terms} 期）` : '';
}
// 隊正：五軍同一道門檻
function ytCapWhy(rep, n) {
  const X = ytX(), s = X.s3[milF()] || 0; rep = Math.floor(rep);
  return rep < YT.REP[4] ? `${n}聲望要 ${YT.REP[4]}（現在 ${rep}）` : X.terms < YT.TERMS[4] ? `要服滿 ${YT.TERMS[4]} 期（現在 ${X.terms} 期）` : s < YT.S3 ? `當什長時要交 ${YT.S3} 件軍令（現在 ${s} 件）` : '';
}
function ytJoin(a) { const X = ytX(), w = ytWhy(a, 0); if (w) return log(w + '。', 'bad'); X.yr[a] = Math.max(0, X.yr[a]); log(`你在${YT_A[a].n}的名冊上寫了名字：鄉勇。不簽約、不當值、不領餉；可以接軍令。`, 'good'); facBanner(`${YT_A[a].n}・鄉勇`); UI.refresh(); }
function ytEnlist(a) {
  const X = ytX(), w = ytWhy(a, 1), A = YT_A[a]; if (w) return log(w + '。', 'bad');
  const d = mDay(), r = Math.max(1, X.yr[a]); X.yr[a] = r;
  Object.assign(X, { svc: 1, f: a, since: d, termStart: d, due: 0, tn: 0, missed: 0, awol: null, payNext: d + MIL.PAY_EVERY, fine: 0, leave: { used: 0, from: 0, to: 0 }, roll: {}, turned: {}, circ: 0, skims: 0, skimmed: 0, lies: 0, led: [], yt0: null });
  const g = milIssue(gearFor(r));
  log(`在${A.n}簽了一期（${MIL.TERM} 日）：成為${milRankName()}。換上${A.n}的軍服，領了制式裝備：${g}。每 ${MIL.DUTY_EVERY} 日當值一次，${MIL_SITE[a].duty}。`, 'good'); facBanner(`入伍・${A.n}${milRankName()}`); UI.refresh();
}
function ytPromote(a) {
  const X = ytX(), r = X.yr[a] + 1, w = ytWhy(a, r); if (r > 4 || w) return log((w || '已經是隊正了') + '。', 'bad');
  X.yr[a] = r; log(`升為${YT_A[a].n}${MIL.YRANKS[r]}。`, 'good'); facBanner(`升階・${YT_A[a].n}${MIL.YRANKS[r]}`);
  if (r === 3) log(`另發${milIssue(MIL.GEAR[3])}。`, 'good'); UI.refresh();
}
PRICE_MULTS.push((e) => (['zb_jun', 'zd_jun', 'zn_s_ars'][['xw', 'ql', 'zq'].indexOf(milF())] === shopOf(e) && milIn() ? MIL.DISC[milRank()] : 1));
// 退伍、逃兵（mil.js 叫）：手上那一軍的軍令、調令、跟著的兵都收掉
function ytGone(f) { const X = ytX(); X.yx = null; if (X.yo && X.yo.a === f) ytClear(); ytDrop(e => e._ym); }
function ytBrig() {
  const a = milF(), A = YT_A[a]; if (mapId() !== A.map) return;
  const [x, y] = A.jail(); headClose(); closePanel(); P.x = x; P.y = y; P._path = null; UI.stopAuto();
  say(P, '……'); log('你被關進禁閉房，門上落了鎖。', 'bad');
  P._away = 1; passTime(MIL.BRIG_H * 60, { safe: 1 }); P._away = 0; if (S.over) return;
  P.sat = Math.max(P.sat, 40); placeP(...A.slot); log('禁閉一日。門開了，你回到隊列旁邊。', 'bad'); UI.refresh();
}
function placeP(x, y) { const p = [[x, y], [x, y + 1], [x - 1, y + 1], [x + 1, y], [x, y - 1]].find(([a, b]) => passable(a, b) && !entAt(a, b)) || [x, y]; P.x = p[0]; P.y = p[1]; P._path = null; unstick(); }

/* ---------- 調防：服滿一期可以請調；階帶著走，那邊的聲望從頭看 ---------- */
const ytMoveWhy = () => { const X = ytX(); return !milIn() ? '不在役' : X.awol !== null ? '擅離中' : X.ord || X.wo || X.yo ? '手上還有軍令' : X.tn - ((X.yt0 && X.yt0.s === X.since && X.yt0.n) || 0) < 1 ? '要在這一軍服滿一期' : ''; };
const ytBanned = (f) => { const X = ytX(); return f === 'dawn' ? X.ban : f === 'wl' ? X.wban : X.yban[f]; };
const YT_PLACE = { dawn: '破曉營的韓百夫長', wl: '渡陰關關樓' }; for (const a in YT_A) YT_PLACE[a] = `${YT_A[a].t}城${YT_A[a].home === '牆下' ? '冰牆下' : YT_A[a].home}`;
function ytMoveAsk() {
  const w = ytMoveWhy(); if (w) return log(w + '。', 'bad'); closePanel();
  UI.choice('請調', `調到哪一軍？${YT.MOVE} 日內去報到，階帶著走。`, YT_ARMY5.filter(f => f !== milF() && !ytBanned(f)).map(f => [MIL_ARMY[f], () => ytMove(f)]));
}
function ytMove(to) {
  const X = ytX(), w = ytMoveWhy(); if (w || to === milF()) return;
  X.yx = { to, from: milF(), until: mDay() + YT.MOVE }; X.post = null; X.missed = 0;
  log(`調令下來了：調到${MIL_ARMY[to]}。第 ${X.yx.until} 日前到${YT_PLACE[to]}報到，路上不用當值。`, 'good'); facBanner(`調令・${MIL_ARMY[to]}`); UI.refresh();
}
function ytReport(f) {
  const X = ytX(), Q = X.yx; if (!Q || Q.to !== f) return; const r = milRank(), d = mDay(), n0 = MIL_ARMY[Q.from];
  if (YT_A[f]) YT_A[f].grant();
  Object.assign(X, { f, yx: null, since: d, termStart: d, due: 0, missed: 0, awol: null, payNext: d + MIL.PAY_EVERY, leave: { used: 0, from: 0, to: 0 }, roll: {}, turned: {}, circ: 0, line: null, wtax: 0, skims: 0, skimmed: 0, lies: 0, led: [], yt0: { s: d, n: X.tn } });
  milSetRank(r); ytDrop(e => e._ym);
  log(`報到了：從${n0}調到${armyName()}，還是${milRankName()}。要再往上升，得看這邊的聲望（現在 ${Math.floor(repOf(YT_A[f] ? YT_A[f].fac : f === 'wl' ? 'warlord' : 'dawn'))}）。`, 'good'); facBanner(`報到・${armyName()}${milRankName()}`); UI.refresh();
}

/* ---------- 隊正：帶兩個兵、分派當值、看小帳 ---------- */
const ytCap = () => milIn() && milRank() >= 4;
const ytMenOn = () => S.ents.some(e => e._ym && !e.dead && mdist(e, P) <= 8);
const ytMins = (n) => (ytMenOn() ? Math.ceil(n / 2) : n);
function ytMen() {
  const X = S.mil, busy = X.yo || X.ord || (X.wo && !/tax|smuggle/.test(X.wo.op)), L = S.ents.filter(e => e._ym), want = ytCap() && busy && X.awol === null && outdoors() && X.ymr !== mDay();
  if (want && !L.length && !P._away) {
    for (const i of [1, 2]) { const e = ytSpawn(`yt_m${milF()}${i}`, P.x, P.y); e._ym = 1; e.follow = 1; }
    if (!busy.men) { busy.men = 1; log('兩個兵跟了上來：「隊正，走哪邊？」有他們幫手，活快一半。', 'good'); }
  } else if (!want && L.length) ytDrop(e => e._ym);
}
function ytCrew() {
  const f = milF(); if (YT_A[f]) return [1, 2, 3].map(i => `yt_${f}${i}`); if (f === 'wl') return ['bh_r1', 'bh_r2', 'bh_r3'];
  return MIL_NPCS.filter(d => CAMP_FORM.some(([x, y]) => d.pos[0] === x && d.pos[1] === y)).slice(0, 3).map(d => d.id);
}
const ytAsgDay = () => { const X = milS(), d = nextDuty(); if (d !== mDay() || !(X.roll[d] && X.turned[d])) return d; for (let i = d + 1; i < d + 12; i++) if (isDuty(i)) return i; return null; };
function ytAsgWhy() { const X = ytX(), G = X.yasg; return X.awol !== null ? '擅離中' : X.due ? '期滿了' : G && G.t === X.termStart && G.n >= YT.ASG ? `這一期分派滿 ${YT.ASG} 次了` : !ytAsgDay() ? '最近沒有當值' : ''; }
function ytAsk() {
  if (ytAsgWhy()) return; const d = ytAsgDay(); closePanel();
  UI.choice('分派當值', `第 ${d} 日誰替你站？連著派同一個人，大家會說話。`, ytCrew().map(id => [DEF[id].n, () => {
    const X = ytX(), G = X.yasg && X.yasg.t === X.termStart ? X.yasg : (X.yasg = { t: X.termStart, n: 0, last: X.yasg && X.yasg.last }), same = G.last === id; G.n++; G.last = id; X.roll[d] = 1; X.turned[d] = 1;
    log(`第 ${d} 日的當值派給了${DEF[id].n}（這一期 ${G.n}／${YT.ASG} 次）。`, 'good'); if (same) facRep(ytFac(), -1, '老派同一個人'); UI.refresh();
  }]));
}
const ytFac = (f = milF()) => (YT_A[f] ? YT_A[f].fac : f === 'wl' ? 'warlord' : 'dawn');
const ytBookWhy = () => { const X = ytX(), n = X.ybook ? X.ybook + YT.BOOK - mDay() : 0; return n > 0 ? `${n} 日後才有新的一頁` : ''; };
function ytBook() {
  if (ytBookWhy()) return; const G = [['米', '袋'], ['炭', '簍'], ['箭', '捆'], ['油', '罐'], ['布', '匹']], bad = ri(0, 4); closePanel(); milS().ybook = mDay();
  const rows = G.map(([n, u], i) => { const a = ri(2, 6), b = ri(3, 9); return `${n} ${b} 隊・每隊 ${a} ${u}・共 ${a * b + (i === bad ? pick([-2, -1, 1, 2]) : 0)} ${u}`; });
  UI.choice('營裡的小帳', '五筆裡有一筆加錯了。挑出來。', rows.map((t, i) => [t, () => {
    passTime(20, { safe: 1 }); if (S.over) return;
    if (i === bad) { log(`${G[i][0]}那一筆不對，你拿筆圈了出來。帳房紅著臉改了。`, 'good'); facRep(ytFac(), 2, '對出小帳'); } else log(`你圈了${G[i][0]}那一筆，帳房重算一遍：沒錯。真正算錯的是${G[bad][0]}。`, 'bad');
  }]));
}
// 三塊名冊面板（破曉、白虎、外區）共用的幾列與按鈕
function ytExtra(st, acts, f) {
  const X = ytX(), Q = X.yx;
  if (Q && (Q.to === f || Q.from === f)) st.push(['調防', `第 ${Q.until} 日前到${YT_PLACE[Q.to]}報到`]);
  if (Q && Q.to === f) acts.unshift(optHTML({ act: 'yt_rep', arg: f, label: '報到', extra: `從${MIL_ARMY[Q.from]}調來・階照舊` }));
  if (milF() !== f || !milIn() || Q) return;
  if (milRank() >= 4) {
    const w = ytAsgWhy(), b = ytBookWhy(); st.push(['隊正', '接軍令時帶兩個兵、活快一半']);
    acts.push(optHTML({ act: 'yt_asg', label: '分派當值', extra: w || `下次當值叫別人站・一期 ${YT.ASG} 次`, dis: !!w }), optHTML({ act: 'yt_book', label: '看小帳', extra: b || '挑出算錯的一筆・聲望 +2', dis: !!b }));
  }
  const m = ytMoveWhy(); if (X.tn > 0) acts.push(optHTML({ act: 'yt_move', label: '請調', extra: m || '換到別軍・階帶著走', dis: !!m }));
}
const YT_ON = { yt_rep(f) { ytReport(f); }, yt_asg() { ytAsk(); }, yt_book() { ytBook(); }, yt_move() { ytMoveAsk(); } };
// 什長在自己那一軍交差的件數
const ytS3 = (f) => { if (milIn() && milF() === f && milRank() === 3) { const s = ytX().s3; s[f] = (s[f] || 0) + 1; } };
{ const F0 = ordDone; ordDone = function (op) { ytS3('dawn'); return F0(op); }; }
{ const F0 = bhDone; bhDone = function (op, rep) { const o = milS().wo; if (!(o && o.lead)) ytS3('wl'); return F0(op, rep); }; }

/* ---------- 接軍令、交差、沒辦成、敷衍 ---------- */
function ytOrdWhy(op) {
  const X = ytX(), D = YT_OPS[op], a = D.a, w = ytWx(a), h = hour(), r = X.yr[a];
  if (r < 0) return '先報名當鄉勇'; if (X.yban[a]) return '逃兵不派軍令'; if (X.svc && milF() !== a) return '你是別軍的兵'; if (X.yo) return '手上還有一件軍令'; if (X.awol !== null) return '擅離中'; if (X.yx) return '要調走了';
  if (r < (D.min || 0)) return `${MIL.YRANKS[D.min]}以上才派`;
  if (op === 'shovel' && !w.snow && SHL_TIME.seasonOf(S.t) !== 3 && !ytUrg(op)) return '城頭沒有雪';
  if (op === 'gear' && !w.rain) return '沒下雨';
  if (op === 'drill' && (h < 8 || h >= 17)) return '白天 08:00–17:00 才練';
  if (op === 'drill' && SHL_TIME.seasonOf(S.t) === 1 && h >= 11 && h < 15) return '夏天正午太熱';
  return '';
}
const YT_DUE = { snow: 1440, fire: 1440, shovel: 360, cart: 2880, sea: 1440, gear: YT.GEAR.due, beast: 2880, ship: 1440, road: 1440, well: 1440, depot: 1440, drill: 480 };
function ytTake(op) {
  const w = ytOrdWhy(op), X = ytX(), D = YT_OPS[op]; if (w) return log(w + '。', 'bad');
  const W = ytWx(D.a), u = ytUrg(op), o = X.yo = { op, a: D.a, day: mDay(), due: S.t + YT_DUE[op], u: u ? 1 : 0 };
  if (op === 'snow' || op === 'road') { o.d = [0, 0, 0, 0, 0]; o.amb = op === 'road' && (W.fog || u || rnd() < .5) ? 1 : 0; }
  if (op === 'fire') { o.r = 0; o.bad = 0; }
  if (op === 'shovel') { o.d = Array(8).fill(0); o.re = S.t + 60; }
  if (op === 'cart') { o.amb = rnd() < YT.CART.wolf || W.fog ? 1 : 0; o.stk = 0; }
  if (op === 'sea') { o.k = YT_PT.sea.map(() => (u || rnd() < (W.rain ? YT.SEEP.wet : YT.SEEP.dry) ? 1 : 0)); o.d = [0, 0, 0, 0, 0]; o.lz = 0; }
  if (op === 'gear') { o.d = Array(8).fill(0); o.hold = 0; o.in = 0; }
  if (op === 'beast') o.n = 0;
  if (op === 'ship') { o.n = [0, 1, 2].map(() => ri(9, 18)); o.bad = ri(0, 2); o.cut = ri(2, 4); o.d = [0, 0, 0]; }
  if (op === 'well') { o.k = YT_PT.well.map(() => pick(u ? [1, 2, 4] : [1, 2, 4, 5])); o.d = [0, 0, 0, 0]; o.bad = 0; }
  if (op === 'depot') { o.r = -1; o.miss = 0; }
  if (op === 'drill') { o.seq = [0, 1, 2, 3, 4].map(() => ri(0, 3)); o.r = 0; o.bad = 0; }
  log(`接下${YT_A[D.a].n}${u ? '急令' : '令'}：${D.n}。${D.d}`, 'good'); ytTick(); ev2SyncObj(); UI.refresh();
}
// 收場：物件、糧車、跟著的兵都收回去
function ytClear() { ytX().yo = null; const f = e => e.def === 'yt_cart' || e._yf; ytDrop(f); for (const m in S.maps || {}) if (S.maps[m].ents) S.maps[m].ents = S.maps[m].ents.filter(e => !f(e)); ev2SyncObj(); }
function ytEnd(res, why) {
  const X = ytX(), o = X.yo; if (!o) return; const D = YT_OPS[o.op], a = o.a, A = YT_A[a], md = mDay(), on = ytIn(a), n = `${A.n}令・${D.n}`; ytClear();
  if (res === 'ok') {
    X.yn[a]++; X.ym[a] += o.u ? 4 : 2; if (on) X.turned[md] = 1; ytS3(a); milLed(`${D.n}・交差`);
    log(`${why || ''}交差：${D.n}，軍功 +${o.u ? 4 : 2}。${on && isDuty(md) ? (X.roll[md] ? '今天的當值辦完了。' : '今天還沒點卯。') : ''}`, 'good');
    if (o.u) { P.gold += YT.URG.gold; log(`急令辦得及時，賞銀 ${YT.URG.gold} 兩。`, 'good'); }
    facRep(A.fac, D.rep + (o.u ? YT.URG.rep : 0), n);
  } else if (res === 'fail') { log(`${why}${D.n}沒辦成。`, 'bad'); facRep(A.fac, -1, `${D.n}沒辦成`); }
  else {
    const hit = window.YT_FORCE && YT_FORCE.lazy !== undefined ? YT_FORCE.lazy : rnd() < YT.CAUGHT; log(why, 'crime');
    if (hit) { X.ym[a] = Math.max(0, X.ym[a] - 1); if (on) X.fine++; log(`${D.got}軍功 −1${on ? '、罰餉一旬' : ''}。`, 'bad'); facRep(A.fac, -2, '偷懶被看見'); facBanner('偷懶被看見了'); }
    else { X.yn[a]++; X.lies++; if (on) X.turned[md] = 1; milLed(`${D.n}・敷衍`, 'lie'); log('沒人多問，這件算你交了。期滿對帳時會不會翻出來，就難說了。'); }
  }
  UI.refresh();
}
function ytLazy() { const o = ytX().yo; if (!o) return; closePanel(); actRing(30, '敷衍交差', () => { passTime(30, { safe: 1 }); if (S.over || !ytX().yo) return; ytEnd('lazy', YT_OPS[o.op].lazy); }); }
const ytWork = (mins, label, fn) => actRing(mins, label, () => { passTime(mins, {}); if (S.over || !ytX().yo) return; fn(); ev2SyncObj(); UI.refresh(); });
const ytLeft = (d) => d.filter(x => !x).length;
function ytNote(o) {
  const L = o.d ? ytLeft(o.d) : 0;
  return { snow: () => `還有 ${L} 根巡樁。${o.t0 ? `${hhmm((o.t0 + YT.LOOP) % 1440)} 前走完。` : ''}`, fire: () => `到西烽燧的桌子看火號，記了 ${o.r}／4 回。左＝平安、中＝缺柴、左右＝有獸、全亮＝來人。`, shovel: () => `牆頭還有 ${L} 堆，${hhmm(o.due % 1440)} 前鏟完。`,
    cart: () => (o.stk ? '車輪陷進雪裡了：撞一下糧車推出來。' : '糧車在西路邊等你，帶到單狐山邊春村外的卸糧處。'), sea: () => `還有 ${L} 段堤沒看。`, gear: () => `收進棚 ${o.in}／8，手上 ${o.hold} 樣，${hhmm(o.due % 1440)} 前收完。`,
    beast: () => `打退 ${o.n}／3 頭峳峳。`, ship: () => (L ? `還有 ${L} 條船沒數。` : '貨都數過了，到稅桌挑帳。') + o.n.map((n, i) => (o.d[i] ? `${YT_CARGO[i][0]} ${n} ${YT_CARGO[i][1]}。` : '')).join(''),
    road: () => `還有 ${L} 根巡樁。`, well: () => `還有 ${L} 口井。${o.bad ? '弄錯過一口。' : ''}`, depot: () => (o.r < 0 ? '夜裡到火器庫前點燈。' : `看了 ${o.r}／4 回，漏了 ${o.miss} 回。`), drill: () => '到東場的鼓旁喊口令。' }[o.op]();
}

/* ---------- 地上的東西：這件軍令要用到的才擺出來（evt_flood.js 的 EV2_OBJ 會收、會還原） ---------- */
EV2_OBJ.push(() => {
  const o = S.mil && S.mil.yo; if (!o) return [];
  const m = mapId(), T = YT_PT, at = (p, k, v) => [p[0], p[1], O['YT_' + k], v || 0];
  if (o.op === 'cart' && m === 'danhu') return [at(T.grain, 'DEPOT')];
  if (m !== YT_A[o.a].map) return [];
  if (o.op === 'snow' || o.op === 'road') return T[o.op].map((p, i) => at(p, 'STAKE', (o.op === 'road' ? 4 : 0) + o.d[i]));
  if (o.op === 'fire') return [at(T.fdesk, 'DESK')].concat(T.sig.map((p, i) => at(p, 'SIG', o.s === undefined ? 0 : o.blur ? 2 : YT_SIGN[o.s][1][i])));
  if (o.op === 'shovel') return T.shovel.map((p, i) => (o.d[i] ? null : at(p, 'SNOW', i & 1))).filter(Boolean);
  if (o.op === 'sea') return T.sea.map((p, i) => at(p, 'SEEP', o.d[i] ? (o.d[i] === 2 ? 2 : 3) : o.k[i]));
  if (o.op === 'gear') return [at(T.shed, 'SHED', o.in ? 1 : 0)].concat(T.gear.map((p, i) => (o.d[i] ? null : at(p, 'GEAR', i))).filter(Boolean));
  if (o.op === 'ship') return [at(T.sdesk, 'DESK', 1)].concat(T.ship.map((p, i) => at(p, 'HULL', i)));
  if (o.op === 'well') return T.well.map((p, i) => at(p, 'WELL', o.d[i] === 2 ? (o.k[i] === 4 ? 3 : 5) : o.d[i] ? o.k[i] : 0));
  if (o.op === 'depot') return [at(T.lamp, 'LAMP')].concat(o.nz ? [at(T.depot[o.nz.i], 'NOISE', o.nz.v)] : []);
  if (o.op === 'drill') return [at(T.drum, 'DRUM')];
  return [];
});
const ytIdx = (L, x, y) => L.findIndex(p => p[0] === x && p[1] === y);
const ytNight = () => { const h = hour(); return h >= 19 || h < 2; };
function ytUse(k, x, y) {
  const a = YT_BYMAP[mapId()], A = YT_A[a], o = S.mil && S.mil.yo, T = YT_PT;
  if (k === 'BOARD') return ytPanel(a); if (k === 'POT') return ytMeal(a);
  if (k === 'FLAG') return UI.info('軍旗', A.flagT); if (k === 'GATE' || k === 'POST') return UI.info('營門', A.gateT);
  if (!o) return;
  if (k === 'STAKE') {
    const i = ytIdx(T[o.op], x, y), w = ytWx(o.a); if (i < 0 || o.d[i]) return UI.info('巡樁', '新旗綁好了。');
    return ytWork(ytMins(o.op === 'snow' && (w.snow || w.fog) ? 20 : 10), '換旗', () => {
      if (!o.t0) o.t0 = S.t; o.d[i] = 1; const n = ytLeft(o.d); if (!n) return ytEnd('ok', '最後一根旗綁好了。'); log(`舊旗拆下，新旗綁上。還有 ${n} 根。`, 'good');
      if (o.amb && n === 2) { o.amb = 0; ytFoes('zn_smug', 2, '路邊的石堆後頭跳出兩個私銅幫的人！'); }
    });
  }
  if (k === 'DESK') return o.op === 'fire' ? ytFire(o) : ytTax(o);
  if (k === 'SIG') return UI.info('火號盆', '照著遠處燧台的火擺的樣子。到桌子那邊記。');
  if (k === 'SNOW') { const i = ytIdx(T.shovel, x, y); return ytWork(ytMins(10), '鏟雪', () => { o.d[i] = 1; const n = ytLeft(o.d); if (!n) ytEnd('ok', '牆頭露出黑石來了。'); else log(`一堆雪推下了牆。還有 ${n} 堆。`, 'good'); }); }
  if (k === 'SEEP') {
    const i = ytIdx(T.sea, x, y); if (o.d[i]) return UI.info('海堤', '這一段看過了。');
    const fin = (v, t) => { o.d[i] = v; const n = ytLeft(o.d); if (n) return log(`${t}還有 ${n} 段。`, 'good'); if (o.lz) ytEnd('lazy', '五段都掛了牌，有一段底下還在滴水。'); else ytEnd('ok', '五段海堤都看過了。'); };
    if (!o.k[i]) return ytWork(5, '看堤', () => fin(1, '石縫是乾的，記了一筆。'));
    const n = ytMins(20); return UI.choice('滲水的堤', '石縫裡一股海水往外冒。', [[`堵上沙袋（${n} 分）`, () => ytWork(n, '堵沙袋', () => fin(2, '沙袋壓實，水停了。'))], ['掛個牌就走', () => ytWork(5, '掛牌', () => { o.lz = 1; fin(1, '你掛了牌，沒看那股水。'); })]]);
  }
  if (k === 'GEAR') { const i = ytIdx(T.gear, x, y), c = YT.GEAR.hold + (ytMenOn() ? 2 : 0); if (o.hold >= c) return say(P, `「抱不下了（${c} 樣），先送進棚。」`); return ytWork(2, '收起來', () => { o.d[i] = 1; o.hold++; log(`抱起一樣，手上 ${o.hold} 樣。`); }); }
  if (k === 'SHED') { if (!o.hold) return UI.info('收械棚', `收進來 ${o.in}／8 樣。`); return ytWork(5, '擺上架', () => { o.in += o.hold; o.hold = 0; if (o.in >= 8) ytEnd('ok', '八樣都進了棚，旗還是乾的。'); else log(`擺上架，收了 ${o.in}／8 樣。`, 'good'); }); }
  if (k === 'HULL') { const i = ytIdx(T.ship, x, y), C = YT_CARGO[i]; if (o.d[i]) return UI.info('船貨', `數過了：${C[0]} ${o.n[i]} ${C[1]}。`); return ytWork(ytMins(10), '數貨', () => { o.d[i] = 1; log(`數清楚了：${C[0]} ${o.n[i]} ${C[1]}。${ytLeft(o.d) ? '' : '三條都數過，去稅桌對帳。'}`, 'good'); }); }
  if (k === 'WELL') return ytWell(o, ytIdx(T.well, x, y));
  if (k === 'LAMP') { if (o.r >= 0) return UI.info('守倉的燈', `看了 ${o.r}／4 回，漏了 ${o.miss} 回。`); if (!ytNight()) return UI.info('守倉的燈', '天黑再點（19:00 到 02:00）。'); return ytWork(5, '點燈', () => { o.r = 0; o.nx = S.t + 10; o.due = S.t + 600; log('燈亮了。你站在火器庫前，聽著四周。'); }); }
  if (k === 'NOISE') { const N = o.nz && YT_NOI[o.nz.v]; if (N) return ytWork(N[1], '察看', () => { log(N[0], 'good'); ytNoise(o, 0); }); }
  if (k === 'DRUM') return ytDrill(o);
}
function ytHint(k, x, y) {
  const o = S && S.mil && S.mil.yo, T = YT_PT, H = (act, t, st, off) => ({ how: '撞上去', act, t: t || '', st: st || '', off: !!off }), m = (n) => ytMins(n) + ' 分鐘';
  if (k === 'BOARD') return H('看軍令'); if (k === 'POT') return H('打飯', '30 分鐘', mealOpen() ? '' : '08:00、18:00 開飯', !mealOpen());
  if (!o || /FLAG|GATE|POST|SIG|DEPOT/.test(k)) return H('看');
  const i = T[o.op] ? ytIdx(T[o.op], x, y) : -1;
  if (k === 'STAKE') return o.d[i] ? H('看', '', '換過了', 1) : H('換旗', m(10)); if (k === 'SNOW') return H('鏟雪', m(10));
  if (k === 'DESK') return o.op === 'fire' ? H('看火號', '', `${o.r}／4`) : H('對帳', '', ytLeft(o.d) ? '船還沒數完' : '');
  if (k === 'SEEP') return o.d[i] ? H('看', '', '看過了', 1) : o.k[i] ? H('堵沙袋', m(20)) : H('看堤', '5 分鐘');
  if (k === 'GEAR') return H('收起來', '', `手上 ${o.hold} 樣`); if (k === 'SHED') return H('擺上架', '5 分鐘', `${o.in}／8`); if (k === 'HULL') return H('數貨', m(10), o.d[i] ? '數過了' : '', o.d[i]);
  if (k === 'WELL') return o.d[i] === 2 ? H('看', '', '清好了', 1) : o.d[i] ? H('清井') : H('驗水', '5 分鐘');
  if (k === 'LAMP') return H(o.r < 0 ? '點燈' : '看', '', o.r < 0 && !ytNight() ? '天黑才點' : ''); if (k === 'NOISE') return H('察看'); if (k === 'DRUM') return H('喊口令', '1 小時');
  return H('看');
}
// 冒出敵人：離你四到七格、走得到的空地
function ytFoes(mon, n, text, at) {
  const c = at || [P.x, P.y]; let k = 0;
  for (const [dx, dy] of [[-4, -2], [5, 1], [-5, 2], [4, -3], [3, 4], [-3, 4], [6, 0], [-6, 0], [0, 5], [0, -5], [1, 3], [-2, -3]]) {
    const x = c[0] + dx, y = c[1] + dy; if (k >= n) break; if (!passMon(x, y) || entAt(x, y)) continue;
    const e = spawnFoe(mon, x, y); Object.assign(e, { _yf: 1, hx: x, hy: y }); if (!at) { e.aw = 1; e.seen = S.t; UI.emote(e, '！'); } k++;
  }
  if (k) { UI.stopAuto(); log(text, 'bad'); } return k;
}
// 守烽台：四回，每一回看三盆火怎麼亮；霧雪天先糊成一團，可以等
function ytFire(o) {
  if (!ytNight() && o.s === undefined) return UI.info('值夜的桌子', '天黑才看得見火號（19:00 到 02:00）。');
  if (o.s === undefined) { const w = ytWx('xw'), F = window.YT_FORCE || {}; o.s = ri(0, 3); o.blur = F.blur !== undefined ? F.blur : w.fog || (w.snow && rnd() < YT.BLUR) ? 1 : 0; if (!o.r) o.due = S.t + 480; ev2SyncObj(); }
  const ans = (i) => ytWork(60, '守著燧台', () => {
    const ok = i === o.s; if (!ok) o.bad++; log(ok ? `記下「${YT_SIGN[i][0]}」。下一座燧台回了火：沒錯。` : `你記了「${YT_SIGN[i][0]}」，下一座燧台問了回來——是「${YT_SIGN[o.s][0]}」。`, ok ? 'good' : 'bad'); o.r++; delete o.s;
    if (o.bad >= 2) return ytEnd('fail', '記錯兩回，換了人來看。'); if (o.r >= 4) ytEnd('ok', '四回都記進了冊子。'); });
  UI.choice(`火號（第 ${o.r + 1}／4 回）`, o.blur ? '霧雪裡只見一團一團的光。' : '遠處的火照這樣亮著：左平安、中缺柴、左右有獸、全亮來人。',
    (o.blur ? [['等看清（20 分）', () => ytWork(20, '等著', () => { o.blur = 0; log('風停了一下，火看得清了。'); })]] : []).concat(YT_SIGN.map((s, i) => [s[0], () => ans(i)])));
}
function ytTax(o) {
  if (ytLeft(o.d)) return UI.info('稅桌', `還有 ${ytLeft(o.d)} 條船沒數。`);
  const rows = YT_CARGO.map((C, i) => { const n = o.n[i] - (i === o.bad ? o.cut : 0); return [`${C[0]} ${n} ${C[1]}・稅 ${n * C[2]} 兩`, () => ytWork(10, '對帳', () => (i === o.bad ? ytEnd('ok', `${C[0]}少報了 ${o.cut} ${C[1]}，補了 ${o.cut * C[2]} 兩。`) : ytEnd('fail', `你挑了${C[0]}，船家當場打開艙給你看：一${C[1]}不少。`)))]; });
  UI.choice('船稅的帳', '哪一筆跟你數的對不起來？', rows.concat([['收 15 兩，照抄', () => { P.gold += 15; ytEnd('lazy', '船家塞來 15 兩，你把帳照抄了一遍。'); }]]));
}
function ytWell(o, i) {
  if (i < 0) return; if (o.d[i] === 2) return UI.info('營裡的井', '這口清好了。');
  const T = { 1: '水底翻著黃泥。', 2: '水面浮著一層綠膜。', 4: '井口沒蓋，灰直往裡飄。' }, K1 = o.k[i], fin = (t) => { o.d[i] = 2; const n = ytLeft(o.d.map(v => v === 2)); if (!n) ytEnd('ok', '四口井都清了。'); else log(`${t}還有 ${n} 口。`, 'good'); };
  if (!o.d[i]) return ytWork(5, '驗水', () => { if (K1 === 5) return fin('打上來一桶，水清清的。'); o.d[i] = 1; log(T[K1]); });
  const fix = (v, mins, l) => [`${l}（${ytMins(mins)} 分）`, () => ytWork(ytMins(mins), l, () => { if (v === K1) return fin(`${l}，這口好了。`); o.bad++; if (o.bad >= 2) return ytEnd('fail', '又弄錯了一口，井邊的人把你請開了。'); log(`${l}——沒用。${T[K1]}`, 'bad'); })];
  UI.choice('營裡的井', T[K1], [fix(1, 20, '撈泥'), fix(2, 10, '撒石灰'), fix(4, 5, '蓋上木蓋')]);
}
// 守倉：一回一個角落，照距離給時間
const YT_CORN = ['東南角', '西南角', '東北角', '西北角'];
function ytNoise(o, miss) {
  if (miss) { o.miss++; log(`${YT_CORN[o.nz.i]}的聲音沒了，你沒趕上。`, 'bad'); }
  o.nz && (o.last = o.nz.i); o.nz = null; o.r++;
  if (o.miss >= 2) return ytEnd('fail', '漏了兩回，倉裡少了一捆箭。'); if (o.r >= 4) return ytEnd('ok', '四回都看過，倉裡一樣沒少。'); o.nx = S.t + 10;
}
function ytDrill(o) {
  if (ytOrdWhyNow()) return UI.info('操練鼓', ytOrdWhyNow());
  const crew = () => S.ents.filter(e => /^yt_zq[123]$/.test(e.def) && !e.dead), say3 = (t) => crew().forEach(e => say(e, t));
  const go = () => UI.choice(`口令（第 ${o.r + 1}／5 個）`, '照操練單的次序喊。', YT_CMD.map((c, i) => [c, () => ytWork(12, '操練', () => {
    const ok = o.seq[o.r] === i; if (!ok) o.bad++; say(P, `「${c}！」`); say3(ok ? '「嘿！」' : '「啊？」'); o.r++;
    if (o.bad >= 2) return ytEnd('fail', '三個新兵撞成一團。'); if (o.r >= 5) return ytEnd('ok', '三個新兵站成一條線，鼓聲剛好停。'); setTimeout(() => { if (ytX().yo === o && !HEAD && !PANEL && !ACT) go(); }, window.ACT_FAST ? 0 : 500);
  })]));
  if (o.r) return go();
  UI.choice('操練單', o.seq.map(i => YT_CMD[i]).join('、') + '。', [['記住了，擊鼓', go], ['再看一會兒', () => {}]]);
}
const ytOrdWhyNow = () => { const h = hour(); return h < 6 || h >= 19 ? '天黑了，明天再練。' : SHL_TIME.seasonOf(S.t) === 1 && h >= 11 && h < 15 ? '正午太熱，過了未時再練。' : ''; };

/* ---------- 每一步：點卯的兵、跟著的兵、軍令走到哪了 ---------- */
function ytForm(a) {
  const A = YT_A[a], h = hour(), want = h >= 5 && h < A.off;
  for (const id of [1, 2, 3].map(i => `yt_${a}${i}`).concat(`yt_${a}g`)) {
    const e = S.ents.find(x => x.def === id), D = DEF[id];
    if (want && !e) { const far = h !== 5 || Math.abs(P.x - D.pos[0]) + Math.abs(P.y - D.pos[1]) > 14 || P._away, p = far ? D.pos : A.door; ytSpawn(id, p[0], p[1]); }   // 看得到的時候從營門走進來
    else if (e && !want && (h >= A.off + 1 || h < 5 || mdist(e, { x: A.door[0], y: A.door[1] }) <= 1) && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  }
}
function ytTick() {
  if (!S || S.over || !S.mil) return; const X = ytX(), a = YT_BYMAP[mapId()];
  if (X.yx && mDay() > X.yx.until) { const Q = X.yx; X.yx = null; X.since = X.termStart = mDay(); X.due = 0; log(`過了報到的日子，調令作廢，你還是${MIL_ARMY[Q.from]}的人。`, 'bad'); facRep(ytFac(), -2, '沒去報到'); }
  if (a) ytForm(a);
  ytMen(); if (X.yo) ytOrdTick(X.yo);
}
{ const F0 = milTick; milTick = function () { F0(); ytTick(); }; }
{ const F0 = npcSync; npcSync = function () { F0(); if (S && S.ents && YT_BYMAP[mapId()]) ytForm(YT_BYMAP[mapId()]); }; }   // 一進圖就站好，不必先走一步
function ytOrdTick(o) {
  if (o.op === 'snow' && o.t0 && S.t > o.t0 + YT.LOOP) return ytEnd('fail', '天色不等人，剩下的樁沒走到。');
  if (S.t > o.due) return o.op === 'gear' && o.in >= YT.GEAR.ok ? ytEnd('ok', `收進 ${o.in} 樣，剩下的淋濕了。`) : ytEnd('fail', '過了時候。');
  const m = mapId();
  if (o.op === 'shovel' && S.t >= o.re) { o.re = S.t + 60; const i = o.d.indexOf(1); if (m === 'zhenbei' && ytWx('xw').snow && i >= 0) { o.d[i] = 0; ev2SyncObj(); log('雪還在下，牆頭又積起一堆。'); } }
  if (o.op === 'cart') {
    let e = ytWho('yt_cart');
    if (!e && (m === 'zhenbei' || o.on)) { e = ytSpawn('yt_cart', ...(o.on || mapId() !== 'zhenbei' ? [P.x, P.y] : YT_PT.cart)); if (e) e.hp = e.mhp = YT.CART.hp; }   // 營兵拿制式短刃打兩頭狼約 18 回合，車要撐得到
    if (e && !o.on && mdist(e, P) <= 3) { o.on = 1; e.follow = 1; log('騾子認出了腰牌，跟著你走了。'); }
    if (e && m === 'danhu' && o.amb && P.x <= 104) { o.amb = 0; ytFoes('dh_wolf', 2, '雪坡上竄下兩頭狼，盯上了糧車！'); }
    if (e && ytGrain(e)) return;
  }
  if (o.op === 'beast' && m === 'zhendong' && !o.sp && Math.abs(P.x - YT_PT.beast[0]) + Math.abs(P.y - YT_PT.beast[1]) <= 12) { o.sp = 1; ytFoes('zd_you', 3, '林子裡有蹄聲，苗圃被踩得東倒西歪。', YT_PT.beast); }
  if (o.op === 'depot' && o.r >= 0) {
    if (o.nz && S.t > o.nz.until) return ytNoise(o, 1);
    if (!o.nz && S.t >= o.nx) { const i = pick([0, 1, 2, 3].filter(x => x !== o.last)), p = YT_PT.depot[i]; o.nz = { i, v: ri(0, 3), until: S.t + (Math.abs(P.x - p[0]) + Math.abs(P.y - p[1])) * 2 + 30 }; ev2SyncObj(); log(`${YT_CORN[i]}有動靜！趕過去看看。`, 'bad'); }
  }
}
KILL_HOOKS.push((e) => { const o = S.mil && S.mil.yo; if (!o || o.op !== 'beast' || e.mon !== 'zd_you') return; if (++o.n >= 3) ytEnd('ok', '林子靜了下來，苗圃保住了。'); else log(`打退 ${o.n}／3 頭。`, 'good'); });
// 車到了卸糧處沒有（車自己走完一步也查，不必再等一回合）
function ytGrain(e) { return mapId() === 'danhu' && mdist(e, { x: YT_PT.grain[0], y: YT_PT.grain[1] }) <= 4 && (ytEnd('ok', '村裡的人把糧袋一袋袋卸下，在單子上畫了押。'), true); }
// 糧車：跟著你走；雪地裡會陷；有野獸盯著就縮著不動
function ytCartTurn(e) {
  const o = S.mil && S.mil.yo; if (!o || o.op !== 'cart') return ytDrop(x => x === e);
  if (!o.on || o.stk || P._away || mdist(e, P) <= 1) return; if (mdist(e, P) > 7) { if (rnd() < .05) UI.emote(e, '…'); return; }
  if (S.ents.some(x => x.k === 'mon' && !x.dead && x.aw && mdist(x, e) <= 6)) return;
  const x0 = e.x, y0 = e.y; stepTo(e, P.x, P.y); if (e.x !== x0) e.fx = e.x > x0 ? 1 : -1; if (ytGrain(e)) return;
  if ((e.x !== x0 || e.y !== y0) && /snow|blizzard/.test(SHL_TIME.weatherHere(S.t)) && rnd() < YT.CART.stick) { o.stk = 1; UI.emote(e, '！'); UI.stopAuto(); log('車輪陷進雪裡了。撞一下糧車，推它出來。', 'bad'); }
}
{ const F0 = npcTurn; npcTurn = function (e) { if (e.def === 'yt_cart') return ytCartTurn(e); return F0(e); }; }
{ const F0 = UI.interact; UI.interact = (e) => {
  if (e.def !== 'yt_cart') return F0(e); const o = S.mil && S.mil.yo; if (!o) return;
  if (!o.stk) return say(e, o.on ? '（騾子蹭了蹭你的袖子，跟著你。）' : '（騾子抬頭看你。）');
  ytWork(ytMenOn() ? 5 : YT.CART.push, '推車', () => { o.stk = 0; log('一、二、三！車輪滾出了雪坑。', 'good'); });
}; }
// 糧車翻了＝這件沒辦成；跟著的兵被打退就回營包紮，明天再來
{ const F0 = killEnt; killEnt = function (e, by) {
  if (e.def === 'yt_cart') { e.dead = 1; return ytEnd('fail', '糧車翻了，袋子散了一地。'); }
  if (e._ym) { e.dead = 1; ytX().ymr = mDay(); log(`${eName(e)}撐不住，另一個扶著他先回營包紮。`, 'bad'); return ytDrop(x => x._ym); }
  return F0(e, by);
}; }
// 接了鏟雪的人上得了牆頭
{ const F0 = zbBlockWhy; zbBlockWhy = function (x, y) { const w = F0(x, y), o = S.mil && S.mil.yo; return w && o && o.op === 'shovel' && w[0] === '守階梯的兵' ? null : w; }; }

/* ---------- 點卯、大灶、營房 ---------- */
const ytInRect = (a) => { const r = YT_A[a].rect; return P.x >= r[0] && P.x <= r[2] && P.y >= r[1] && P.y <= r[3]; };
function ytStepped() {
  if (!S || S.over || S.arrest || ACT || PANEL) return; const a = YT_BYMAP[mapId()]; if (!a || !ytIn(a)) return; const X = milS(), A = YT_A[a];
  if (X.awol !== null && ytInRect(a)) return milReturn();
  if (P.x === A.slot[0] && P.y === A.slot[1] && rollOpen() && !X.roll[mDay()] && X.awol === null && !X.yx) ytRoll(a);
}
{ const F0 = mapStepped; mapStepped = function () { F0(); ytStepped(); }; }
{ const F0 = waitTurn; waitTurn = function () { F0(); ytStepped(); }; }
function ytRoll(a) {
  const X = milS(), sg = ytWho(`yt_${a}g`), md = mDay(), line = [1, 2, 3].map(i => ytWho(`yt_${a}${i}`)).filter(Boolean), gap = 520, ms = window.ACT_FAST ? 0 : 1, tP = (line.length + 1) * gap;
  if (sg) say(sg, '「點卯！」');
  line.forEach((e, i) => { setTimeout(() => { if (sg) say(sg, `「${eName(e)}！」`); }, (i + 1) * gap * ms); setTimeout(() => say(e, '「到！」'), ((i + 1) * gap + 260) * ms); });
  setTimeout(() => { if (sg) say(sg, `「${P.name}！」`); }, tP * ms);
  actRing(30, '點卯', () => { say(P, '「到！」'); passTime(30, { safe: 1 }); if (S.over) return; X.roll[md] = 1; X.circ = 0; log(`${YT_A[a].n}伍長唱到你的名字，你挺胸喊了一聲「到！」。點卯了。${X.turned[md] || !isDuty(md) ? '' : `今天還要交一件${YT_A[a].n}令。`}`, 'good'); wjmRoll(); UI.refresh(); });
  if (ACT && !window.ACT_FAST) ACT.dur = tP + 500;
}
const ytKin = (a) => YT_A[a].race.includes(raceOf(P));
function ytMeal(a) {
  const X = milS(), key = mDay() + ':' + hour(), A = YT_A[a];
  if (!ytIn(a)) return UI.info('大灶', `鍋裡是${A.food}。${A.n}在役的兵才有份。`); if (!mealOpen()) return UI.info('大灶', '08:00、18:00 開飯，鍋還沒掀。'); if (X.meal === key) return UI.info('大灶', '這一頓領過了。');
  actRing(30, '排隊打飯', () => { passTime(30, { safe: 1 }); if (S.over) return; const kin = ytKin(a), n = MIL.MEAL.food + (milRank() >= 3 ? MIL.MEAL.meat : 0) + (kin ? YT.RACE_FOOD : 0); X.meal = key; P.sat = Math.min(100, P.sat + n);
    const sg = ytWho(`yt_${a}g`); if (kin) { if (sg) say(sg, A.raceT); log(`${A.n}的伍長：${A.raceT}`, 'npc'); } log(`一碗${A.food}${milRank() >= 3 ? '，多一塊肉' : ''}。飽食 +${n}。`, 'good'); UI.refresh(); });
}
const ytBunk = (k) => { const a = milF(), i = BIN[k]; return !!YT_A[a] && mapId() === YT_A[a].map && milIn() && milS().awol === null && i >= 0 && BLD[i].id === YT_A[a].bunk; };
{ const F0 = useBed; useBed = function (k) { if (!ytBunk(k)) return F0(k); log(`${YT_A[milF()].n}的鋪，你睡靠門那一張。`); sleepUntilMorning({ bunk: 1 }); }; }
{ const F0 = objHint; objHint = function (k) { return OB[k] === O.BED && ytBunk(k) ? { how: '撞上去', act: '睡到天亮', t: '', st: '營裡的鋪', off: false, need: '' } : F0(k); }; }

/* ---------- 營裡固定的東西 ---------- */
for (const a in YT_A) {
  const A = YT_A[a], v = ['xw', 'ql', 'zq'].indexOf(a), b0 = MAPS[A.map].build;
  MAPS[A.map].build = function () {
    b0(); const put = (p, o, w) => { const k = K(p[0], p[1]); OB[k] = o; if (w !== undefined) OVAR[k] = w; };
    put(A.gate, O.YT_GATE, v); put([A.gate[0] + 3, A.gate[1]], O.YT_POST, 0); put(A.flag, O.YT_FLAG, v); put(A.board, O.YT_BOARD, v); put(A.pot, O.YT_POT, v); put(A.slot, O.FOOT);
  };
}

/* ---------- 頭上的按鈕、名冊面板 ---------- */
Object.assign(HB, { yt: ['dogtag', '從軍'] });
{ const F0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = F0(e, sub, atk), a = e.k === 'npc' && YT_DESK[e.def]; if (sub || e.st === 's' || !a) return o;
  const X = ytX(), r = X.yr[a], i = o.findIndex(x => x.act === 'gift' || x.act === 'crime');
  o.splice(i < 0 ? o.length : i, 0, { act: 'yt', label: `投${YT_A[a].n}`, extra: X.yban[a] ? '逃兵・不收' : r < 0 ? '報名、入伍、軍令' : MIL.YRANKS[r] + (ytIn(a) ? '・在役' : '') + (X.yo ? `・${YT_OPS[X.yo.op].n}` : '') }); return o;
}; }
{ const F0 = interactPanel; interactPanel = function (e, line) { F0(e, line); if (HEAD && HEAD.e === e && HEAD.on && YT_DESK[e.def]) HEAD.on.yt = function () { ytPanel(YT_DESK[e.def], e); }; }; }
function ytPanel(a, e) {
  const Z = milS().aud; if (Z && !Z.seen && Z.f === a) return milAuditPanel(() => ytPanel(a, e));
  const A = YT_A[a];
  openPanel({ live: 1, e,
    render() {
      const X = ytX(), r = X.yr[a], d = mDay(), nd = nextDuty(), mine = ytIn(a), st = [], acts = [], o = X.yo;
      st.push(['軍階', r < 0 ? '還沒報名' : MIL.YRANKS[r] + (X.yban[a] ? '（逃兵）' : mine ? '・在役' : r >= 1 ? '・退伍' : '')], ['聲望、軍功', `${Math.floor(repOf(A.fac))}、${X.ym[a]}（交過 ${X.yn[a]} 件）`]);
      if (mine) {
        st.push(['這一期', X.due ? '服滿了：辦退伍或續役' : `第 ${d - X.termStart + 1}／${MIL.TERM} 日・第 ${X.terms + 1} 期`]);
        st.push(['當值', onLeave() ? `請假中，到第 ${X.leave.to} 日` : nd ? `第 ${nd} 日${nd === d ? (X.roll[d] && X.turned[d] ? '（今天，辦完了）' : '（今天：06:00–08:00 站上隊列空位、交一件軍令）') : ''}` : '—']);
        if (X.awol !== null) st.push(['擅離', `第 ${X.awol + MIL.AWOL_DAYS - 1} 日前回${A.home}，罰餉一旬、禁閉一日；過了就是逃兵`]);
        st.push(['軍餉', `每 ${MIL.PAY_EVERY} 日 ${MIL.PAY[r]} 兩・下次第 ${X.payNext} 日${X.fine ? `（罰餉 ${X.fine} 旬）` : ''}`], ['吃住', `08:00、18:00 開飯，睡鋪免費，軍需 ${Math.round(MIL.DISC[r] * 100) / 10} 折`]);
      }
      if (X.aud && X.aud.f === a) acts.push(optHTML({ act: 'book', label: '看上一期的帳', extra: `第 ${X.aud.d} 日對的帳` }));
      if (r < 0) { const w = ytWhy(a, 0); acts.push(optHTML({ act: 'join', label: '報名當鄉勇', extra: w || '不簽約、不當值、不領餉；可以接軍令', dis: !!w })); }
      if (r >= 0 && !mine && !(X.yx && X.yx.to === a)) { const w = ytWhy(a, 1); acts.push(optHTML({ act: 'enlist', label: r >= 1 ? `再入伍（${MIL.YRANKS[r]}）` : '入伍：營兵', extra: w || `一期 ${MIL.TERM} 日・發${gearFor(Math.max(1, r)).map(id => ITEMS[id].n).join('、')}`, dis: !!w })); }
      if (mine && r < 4) { const w = ytWhy(a, r + 1); acts.push(optHTML({ act: 'promote', label: `升${MIL.YRANKS[r + 1]}`, extra: w || `軍餉 ${MIL.PAY[r + 1]} 兩${r === 2 ? '・另發鐵盔' : r === 3 ? '・帶兩個兵' : ''}`, dis: !!w })); }
      if (mine && !X.yx) {
        if (X.due) acts.push(optHTML({ act: 'renew', label: '續役', extra: `再簽一期 ${MIL.TERM} 日` }), optHTML({ act: 'discharge', label: '退伍', extra: `退伍銀 ${MIL.DISCHARGE[r] * X.tn} 兩・繳回制式裝備` }));
        else if (onLeave()) acts.push(optHTML({ act: 'unleave', label: '銷假' }));
        else { const w = milLeaveWhy(); acts.push(optHTML({ act: 'leave', label: '請假', extra: w || `${MIL.LEAVE.days} 日・不當值`, dis: !!w })); }
        if (r >= 2) { const f = MIL.SWAP.find(id => X.gear[id]); if (f) acts.push(optHTML({ act: 'swap', label: '換兵器', extra: `${ITEMS[f].n} → ${ITEMS[MIL.SWAP[(MIL.SWAP.indexOf(f) + 1) % 3]].n}` })); }
      }
      ytExtra(st, acts, a);
      let ord = '';
      if (o && o.a === a) ord = `<div class="dt-h"><b>手上的${o.u ? '急令' : '軍令'}：${YT_OPS[o.op].n}</b></div><p class="note">${esc(ytNote(o))}</p><div class="acts">${optHTML({ act: 'lazy', label: '敷衍交差', cls: 'crime', extra: '一半機會被看見' })}${optHTML({ act: 'drop', label: '繳回軍令', cls: 'danger', extra: '算沒辦成' })}</div>`;
      else if (r >= 0 && !X.yban[a]) ord = `<div class="dt-h"><b>${A.n}令</b><small>一次一件，辦完當場交差</small></div><div class="acts">` + Object.keys(YT_OPS).filter(op => YT_OPS[op].a === a).sort((p, q) => ytUrg(q) - ytUrg(p)).map(op => { const w = ytOrdWhy(op), D = YT_OPS[op], u = ytUrg(op); return optHTML({ act: 'take', arg: op, label: (u ? '急令・' : '') + D.n, extra: w || (u ? `聲望 +${D.rep + 1}・軍功 +4・賞 ${YT.URG.gold} 兩` : `聲望 +${D.rep}・軍功 +2`) + `・${wjmMealText(op)}`, dis: !!w }); }).join('') + '</div>';
      return { title: `${A.n}<small>${A.t}・${A.where}</small>`, cls: 'wide',
        body: `<p class="note">${e ? `${esc(DEF[e.def].n)}翻開${A.n}的名冊。` : '軍令牌旁邊掛著名冊。'}正式兵只能在一軍。</p><div class="stats qst">${st.map(([p, q]) => `<div><span>${p}</span><b>${esc(String(q))}</b></div>`).join('')}</div>${wjmGateHTML(mine ? r + 1 : r < 0 || X.yx ? 0 : 1, a)}${acts.length ? `<div class="acts">${acts.join('')}</div>` : ''}${ord}` };
    },
    on: { join() { ytJoin(a); }, enlist() { ytEnlist(a); }, promote() { ytPromote(a); }, renew() { milRenew(); }, discharge() { milDischarge(); }, leave() { milLeave(); }, unleave() { milUnleave(); }, swap() { milSwap(); },
      ...YT_ON, take(op) { closePanel(); ytTake(op); }, drop() { ytEnd('fail', '你把軍令繳了回去。'); }, lazy() { ytLazy(); }, book() { milAuditPanel(() => ytPanel(a, e)); } } });
}

/* ---------- 急令、人事的位子、右欄、狀態牌、說明 ---------- */
{ const F0 = milNewDay; milNewDay = function (d) {
  F0(d); const X = ytX(); for (const a in YT_A) { const e = ygOf(YT_A[a].map); if (X.yr[a] < 0 || !e || e.id !== YT_URG[a][0] || !e.main || X.yug === e.id + e.start) continue; X.yug = e.id + e.start; log(`${YT_A[a].n}傳來急令：${YT_URG[a][1].map(op => YT_OPS[op].n).join('、')}，辦成多給聲望、軍功和賞銀。`, 'bad'); }
}; }
// 三個副手的位子（npcs_out.js 的職位）：要是那一軍的隊正，而且上頭正在交接（剩不到十天、或新任十二天內）
Object.assign(YHO_JOB, {
  yt_xw: { yt: 'xw', n: '牆頭副尉', boss: 'zb_captain', t: 'zhenbei', pay: 70, what: '每十天到牆下清點器械 2 小時', mins: 120, act: '清點器械', hi: '牆上的事，得有個人替我記著。你來。', ok: '一件不少。工錢收著。' },
  yt_ql: { yt: 'ql', n: '屯田副尉', boss: 'zd_tunwei', t: 'zhendong', pay: 70, what: '每十天量一回田水 2 小時', mins: 120, act: '量田水', hi: '田跟兵一樣，要天天看。你來幫我。', ok: '水位記得清楚。工錢收著。' },
  yt_zq: { yt: 'zq', n: '火器監副手', boss: 'zn_huoqi', t: 'zhennan', pay: 70, what: '每十天擦一回火器 2 小時', mins: 120, act: '擦火器', hi: '手要穩，話要少。你可以。', ok: '擦得能照人。工錢收著。' }
});
const ytVac = (id) => { const s = yhoSt(id); return !s || !s.p || yhoLeft(id) <= 10 || !!(s.p.n && day() - s.since <= 12); };
{ const F0 = yhoJobNeed; yhoJobNeed = function (k) { const L = F0(k), J = YHO_JOB[k]; if (!J.yt) return L; if (!(ytIn(J.yt) && milRank() >= 4)) L.push(`要是${YT_A[J.yt].n}的隊正`); if (!ytVac(J.boss)) L.push('位子還沒空出來'); return L; }; }
TRK_LEAD.push(() => {
  const o = S.mil && S.mil.yo; if (!o) return []; const T = YT_PT, D = YT_OPS[o.op], m = YT_A[o.a].map; let p;
  if (o.op === 'fire') p = T.fdesk; else if (o.op === 'cart') p = o.on ? T.grain : T.cart; else if (o.op === 'gear') p = o.hold >= YT.GEAR.hold || !ytLeft(o.d) ? T.shed : T.gear[o.d.indexOf(0)]; else if (o.op === 'beast') p = T.beast;
  else if (o.op === 'ship') p = ytLeft(o.d) ? T.ship[o.d.indexOf(0)] : T.sdesk; else if (o.op === 'depot') p = o.nz ? T.depot[o.nz.i] : T.lamp; else if (o.op === 'drill') p = T.drum; else p = T[o.op][o.op === 'well' ? o.d.findIndex(v => v !== 2) : o.d.indexOf(0)];
  return p ? [{ k: 'lyt', text: `軍令・${D.n}`, go: { m: o.op === 'cart' && o.on ? 'danhu' : m, x: p[0], y: p[1], n: D.n }, ic: 'dogtag' }] : [];
});
{ const F0 = stirTags; stirTags = function () {
  let t = F0(); const X = S.mil; if (!X || !X.yr) return t; const duty = milIn() && isDuty(mDay()) && !(X.roll[mDay()] && X.turned[mDay()]);
  for (const a in YT_A) { const s = YT_A[a].n.slice(0, 2); if (X.yban[a]) t += `<span class="tag wanted"${tipAt('mil:' + a)}>${s}逃兵</span>`; else if (X.yr[a] >= 0) t += `<span class="tag"${tipAt('mil:' + a)} style="color:${{ xw: '#9ad8c0', ql: '#8ae0c0', zq: '#ff9a7a' }[a]}">${s}・${MIL.YRANKS[X.yr[a]]}${milF() !== a ? '' : X.awol !== null ? '・擅離' : X.yx ? '・調防' : duty ? '・當值' : ''}</span>`; }
  return t;
}; }
{ const F0 = TIPS.mil; TIPS.mil = (a) => {
  if (!YT_A[a]) return F0(a); const X = ytX(), A = YT_A[a], nd = nextDuty(), mine = ytIn(a);
  return { t: `${A.n}・${MIL.YRANKS[X.yr[a]] || ''}`, what: mine ? `一期 ${MIL.TERM} 日，每 ${MIL.DUTY_EVERY} 日當值：06:00–08:00 到${A.t}${A.where}點卯、交一件${A.n}令。` : X.yban[a] ? `逃兵：通緝中，${A.n}不再收你。` : '不簽約、不當值、不領餉，可以接軍令。',
    now: !mine ? '' : X.awol !== null ? `擅離中：第 ${X.awol + MIL.AWOL_DAYS - 1} 日前回${A.home}。` : X.yx ? `調防：第 ${X.yx.until} 日前到${YT_PLACE[X.yx.to]}報到。` : nd === mDay() ? '今天當值。' : nd ? `下次當值第 ${nd} 日。` : '', fix: X.yo && X.yo.a === a ? `手上的軍令：${YT_OPS[X.yo.op].n}。${ytNote(X.yo)}` : '' };
}; }
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), ops = (a) => Object.values(YT_OPS).filter(D => D.a === a).map(D => D.n).join('、');
  p.push(['外區從軍', kv([['三支軍', `鎮北玄武軍（${DEF.zb_captain.n}）、鎮東青龍軍（${DEF.zd_duwei.n}）、鎮南朱雀軍（${DEF.zn_xiaowei.n}）：先入籍投軍，再找他們或營裡的軍令牌。正式兵只能在一軍`],
    ['升階', `鄉勇 → 營兵（聲望 ${YT.REP[1]}、交過一件）→ 伍長（${YT.REP[2]}、軍功 ${YT.MERIT[2]}、服滿 ${YT.TERMS[2]} 期）→ 什長（${YT.REP[3]}、${YT.MERIT[3]}、${YT.TERMS[3]} 期）→ 隊正`],
    ['隊正', `五軍都有：聲望 ${YT.REP[4]}、服滿 ${YT.TERMS[4]} 期、當什長時交過 ${YT.S3} 件。軍餉 ${MIL.PAY[4]} 兩；接令時帶兩個兵、活快一半；分派當值（一期 ${YT.ASG} 次）；每 ${YT.BOOK} 日看一次小帳`],
    ['玄武軍令', ops('xw')], ['青龍軍令', ops('ql')], ['朱雀軍令', ops('zq')], ['天候', '霧雪天火號看不清、巡樁慢；下雪才鏟雪；雨天海堤多滲水、才收旗械；霧瘴裡銅道有埋伏。當地鬧大事時變急令，賞得多'],
    ['敷衍', '一半會被看見：扣軍功、聲望，罰餉一旬。沒被看見也算謊報，期滿對帳可能翻出來'], ['請調', `在一軍服滿一期可以請調，${YT.MOVE} 日內去報到；階帶著走，那邊的聲望從頭看`],
    ['吃住', '在役的兵 08:00、18:00 到大灶打飯，營房的鋪免費睡。' + wjmPayText]])]); return p;
}; }
HELP_CAT['外區從軍'] = 3; HELP_LEAD['外區從軍'] = '鎮北、鎮東、鎮南的駐軍：怎麼投、每天做什麼、怎麼升到隊正。';
