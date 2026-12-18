'use strict';
/* V2-0C 青丘的勢「狐市」：青丘不歸二十家任何一家管，夜裡空場上的狐市就是這裡的勢。
 * 聲望自己記一本帳（S.hu.rep，照 9J 窯幫）；差事牌兩塊：九尾石前繫在石上的狐帖、桂酒坊掌櫃桂守成身上（頭上「狐市的差事」，排在買賣後面）。
 * 差事五件（9B fqTpl）：引狐火回九尾石（接著 qq2 的狐火玩法）、天亮前收回障眼貨、給九尾石上供、打退偷果園的白猿、狐嫁女前送喜帖（只在夏 7 日前五天出）。
 * 聲望的好處：5 以上狐市的攤主不對你使障眼法（那一夜的貨全是真的）；10 以上入夜空場多一攤「紅繩攤」，賣狐市紅繩（帶著它夜裡的狐火不騙你）。
 * 事件兩件（9B feDef）：紅繩斷了（狐市自己的；繩沒接上狐市停攤）、收攤租（天星商號對狐市，幫哪邊另一邊扣聲望）。都可以不理。
 * 樣子：九尾石兩側狐面燈柱、石前狐帖、路口石狐、空場西口立牌與幡、東邊狐面架、九條石尾的紅繩、石前到空場的狐爪印（圖在 art_fach_qingqiu.js）。
 * 定時的事：19:00 起糊燈籠的程月明沿街一盞一盞點燈（燈白天是暗的，他走到哪盞亮哪盞，邊點邊唸；訊息列提一次，不開面板）。
 * 存檔 S.hu = { rep 聲望, perk 說過的好處, lamp 提過掌燈的那天, nst 紅繩攤這一夜擺過貨 }（缺了補）。 */
const huS = () => { if (!S.hu) S.hu = {}; return Object.assign(S.hu, Object.assign({ rep: 0, perk: 0, lamp: -1, nst: -1 }, S.hu)); };
const huRep = () => (S ? huS().rep : 0);
const HU_PERK = [[5, '狐市的攤主認得你了：往後的夜裡，攤上不對你使障眼法。'], [10, '狐市多擺一攤給你：入夜空場南邊的紅繩攤，賣狐市紅繩。']];
function huPerk() { const X = huS(); HU_PERK.forEach(([n, t], i) => { if (X.rep >= n && X.perk <= i) { X.perk = i + 1; log('【狐市】' + t, 'good'); } }); }
fqFac('huli', { n: '狐市', ic: 'f_huli', rep: huRep,
  add: (n, why) => { const X = huS(), v0 = X.rep; X.rep = r2(Math.max(0, v0 + n)); n = r2(X.rep - v0); if (n) log(`狐市聲望 ${n > 0 ? '+' : ''}${n}（${Math.floor(X.rep)}）${why ? '・' + why : ''}。`, n > 0 ? 'good' : 'bad'); huPerk(); } });

/* ---------- 東西 ---------- */
Object.assign(ITEMS, {
  hu_rope: { n: '狐市紅繩', t: 'material', v: 12, w: 0, ic: 'hu_rope', desc: '一截繫著金穗的紅繩，狐市紅繩攤的貨。繫在手腕上，夜裡的狐火認得你，不會把你帶偏。' },
  hu_card: { n: '狐嫁女喜帖', t: 'quest', v: 0, w: 0, ic: 'hu_card', desc: '紅紙金字的喜帖，封口按著一個小小的爪印。狐嫁女那一夜，拿著帖的人可以在林子邊看熱鬧。' }
});

/* ---------- 地點 ---------- */
const HU = { board: [15, 30], lamps: [[16, 31], [20, 31]], fox: [21, 34], post: [39, 31], flags: [[39, 34], [76, 31]], rack: [76, 34], stall: [53, 34] };
// 程月明沿街點的燈：[燈籠, 他站的那格]（北口紅葉道往下，再繞空場一圈）
const HU_LAMPS = [[[57, 15], [56, 15]], [[54, 18], [55, 18]], [[57, 20], [56, 20]], [[54, 23], [55, 23]], [[57, 25], [56, 25]], [[54, 27], [54, 28]],
  [[41, 27], [41, 28]], [[41, 35], [41, 34]], [[57, 35], [57, 34]], [[74, 35], [74, 34]], [[74, 27], [74, 28]]];
// 第 i 盞幾點亮（一天裡的分鐘）：19:00 起，照兩盞之間的路走過去再點
const HU_LT = []; HU_LAMPS.reduce((t, [, s], i) => { const p = i ? HU_LAMPS[i - 1][1] : [56, 14]; t += Math.max(3, Math.abs(s[0] - p[0]) + Math.abs(s[1] - p[1]) + 1); HU_LT.push(t); return t; }, 1140);
const HU_LAMP_END = HU_LT[HU_LT.length - 1] + 5;
const huMin = () => (S ? S.t % 1440 : 0);
const huLighting = () => huMin() >= 1140 && huMin() < HU_LAMP_END;

/* ---------- 樣子：每次蓋好青丘就擺上 ---------- */
function huPut(x, y, o, v) { const k = K(x, y); OB[k] = o; if (v === undefined) delete OVAR[k]; else OVAR[k] = v; }
{ const B0 = MAPS.qingqiu.build; MAPS.qingqiu.build = function () {
  const r = B0.apply(this, arguments);
  for (let y = 29; y <= 33; y++) for (let x = 13; x <= 22; x++) { const k = K(x, y); if (OB[k] === O.QK_MAPLE || OB[k] === O.QK_MAPLES || OB[k] === O.ROCK) OB[k] = 0; }   // 石前讓出一塊：樹擋著看不見九尾石
  for (const [x, y] of HU.lamps) huPut(x, y, O.HU_LAMP);
  huPut(...HU.fox, O.HU_MARK, 0); huPut(...HU.rack, O.HU_MARK, 1); huPut(...HU.post, O.HU_POST);
  for (const [x, y] of HU.flags) huPut(x, y, O.HU_FLAG);
  const sk = K(53, 25); if (SIGNS[sk] && !/狐帖/.test(SIGNS[sk])) SIGNS[sk] += '\n九尾石前有狐帖：狐市的差事。';
  qq2Lights(); return r;
}; }
// 狐面燈柱的光是青白的（qq2Lights 每次重算整張圖的光）
{ const L0 = qq2Lights; qq2Lights = function () { L0.apply(this, arguments); for (const L of LIGHTS) if (L.o === O.HU_LAMP) L.c = FDS_SET.huli.light; }; }
MAPS.qingqiu.marks.push(['狐帖', HU.board[0], HU.board[1] - 1]);
Object.assign(ODEF[O.HU_MARK], {
  use(x, y, k) { const t = HU_MARK_T[OVAR[k] ? 1 : 0]; UI.info(t[0], t[1]); },
  hint(k) { return { how: '撞上去', act: '看' + HU_MARK_T[OVAR[k] ? 1 : 0][0], t: '', st: '', off: false }; }
});
for (const o of [O.HU_FLAG, O.HU_LAMP, O.HU_POST]) Object.assign(ODEF[o], { use() { UI.info(ODEF[o].n, ODEF[o].t); }, hint() { return { how: '撞上去', act: '看', t: '', st: '狐市', off: false }; } });
Object.assign(ODEF[O.HU_LANOFF], { use() { UI.info('燈籠柱', ODEF[O.HU_LANOFF].t); }, hint() { return { how: '撞上去', act: '看', t: '', st: '還沒點・19:00 掌燈', off: false }; } });

/* ---------- 差事牌 ---------- */
fqBoard('hu_stone', { f: 'huli', m: 'qingqiu', x: HU.board[0], y: HU.board[1], n: '九尾石前的狐帖' });
fqBoard('hu_wine', { f: 'huli', m: 'qingqiu', who: 'qq2_winer', n: '桂酒坊・桂守成' });
const huQ = (id) => fqAll().find(q => q.fq === id && !q.ok) || null;

/* ---------- 差事 ---------- */
// 引狐火：夜裡撞狐火，它跟著你；帶回九尾石（撞石頭或石邊的記號）就算一團
fqTpl('hu_wisp', { f: 'huli', n: '引狐火回石', kind: 'at', mk: 'lamp', w: 3, pay: 14, rep: 2, days: 2, need: 2,
  say: '「林子裡的狐火走散了兩團，夜路上的人跟著它們亂走。把它們引回九尾石。」', note: '入夜撞林子裡的狐火，它就跟著你（不會把你帶偏）；帶回九尾石，撞石頭或石邊的記號放下。天亮前沒帶回去就散了。',
  gen: () => ({ at: { m: 'qingqiu', x: 21, y: 30, n: '九尾石邊' }, night: 1, title: '引兩團狐火回九尾石' }),
  use(q) { huWispDrop(q); },
  tfin(q) { q.t.held = q.need; huWispDrop(q); } });
function huWispDrop(q) {
  const n = q.t.held || 0; if (!n) return log(`身邊沒有狐火。入夜去林子裡找藍火，撞上去它就跟著你。（已引回 ${q.prog}／${q.need}）`, 'sys');
  q.t.held = 0; q.prog = Math.min(q.need, q.prog + n); UI.float(P.x, P.y, `狐火 ${q.prog}／${q.need}`, '#9ad0ff');
  if (q.prog >= q.need) return fqDone(q, '兩團藍火繞著九尾石轉了三圈，鑽進石縫裡不見了。回狐帖交差。');
  log(`藍火貼著石頭停住，慢慢暗下去。（已引回 ${q.prog}／${q.need}）`, 'good'); UI.refresh();
}
{ const W0 = qq2WispGo; qq2WispGo = function (x, y) {
  const q = huQ('hu_wisp'); if (!q) return W0.apply(this, arguments);
  const st = qq2S(), k = K(x, y); st.wisp[k] = qq2NightId(); OB[k] = 0; qq2Lights(); passTime(10, { safe: 1 });
  q.t.held = (q.t.held || 0) + 1; UI.float(P.x, P.y, '狐火跟上了', '#9ad0ff');
  log(`藍火在你身邊轉了一圈，貼著你的肩膀飄。帶它回九尾石。（跟著你的 ${q.t.held} 團、已引回 ${q.prog}／${q.need}）`, 'good'); UI.refresh(); save();
}; }
{ const U0 = ODEF[O.QK_STONE9].use, H0 = ODEF[O.QK_STONE9].hint;
  ODEF[O.QK_STONE9].use = function () { const q = huQ('hu_wisp'); if (q && q.t.held) return huWispDrop(q); return U0.apply(this, arguments); };
  ODEF[O.QK_STONE9].hint = function () { const q = huQ('hu_wisp'); if (q && q.t.held) return { how: '撞上去', act: '放下狐火', t: '', st: `狐市的差事・跟著你 ${q.t.held} 團`, off: false }; return H0.apply(this, arguments); }; }
{ const H0 = ODEF[O.QK_WISP].hint; ODEF[O.QK_WISP].hint = function () { return huQ('hu_wisp') ? { how: '撞上去', act: '引它回九尾石', t: '10 分鐘', st: '狐市的差事', off: false } : H0.apply(this, arguments); }; }

fqTpl('hu_leaf', { f: 'huli', n: '天亮前收回障眼貨', kind: 'at', mk: 'stall', w: 3, pay: 12, rep: 2, days: 1, act: '收回障眼貨',
  say: '「昨夜青布攤賣了一件障眼貨給外地客，天一亮就是一把紅葉。狐市不做這種買賣砸招牌，天亮前換回來。」', note: '入夜（20:00 以後）到記號那裡找那位外地客。照原價退錢（狐市出的）要半小時；拿一塊生的水玉跟他換，馬上，狐市多給 10 兩。',
  pickText: '外地客坐在路邊，懷裡抱著一只青玉珮，越看越歡喜。',
  pick: [['照原價退錢・半小時', (q) => actRing(30, '退錢', () => { if (!passTime(30, {})) return; gainProf('shuo', 2); fqDone(q, '外地客嘀咕了兩句，收了錢，把玉珮還你。玉珮在你手裡一晃，變回一把紅葉。回狐帖交差。'); })],
    ['拿一塊生水玉跟他換・馬上・多給 10 兩', (q) => { if (!countItem('qq2_jade_raw')) return log('身上沒有生的水玉。', 'bad'); takeItems('qq2_jade_raw', 1); q.t.bonus = 10; fqDone(q, '外地客拿著水玉對著燈看了半天，歡歡喜喜換了。回狐帖交差。'); }]],
  gen: (c) => Object.assign(fqAt(c, [['qingqiu', 57, 24, '北口路邊・外地客'], ['qingqiu', 36, 31, '往九尾石的路口・外地客']], 'stall'), { night: 1, title: '天亮前收回障眼貨' }) });

const HU_OFFER = [['qq2_wine', 2], ['qq2_fruit', 4], ['qq2_ru', 1], ['qq2_jade', 1]];
fqTpl('hu_offer', { f: 'huli', n: '給九尾石上供', kind: 'give', w: 2, pay: 10, rep: 2, days: 3,
  say: '「這個月輪到狐市給九尾石上供。帖上寫什麼就擺什麼，拿別的頂不行。」', note: '湊齊了交到九尾石前的狐帖（或桂酒坊的桂守成）。',
  gen: (c) => { const [item, need] = c.pick(HU_OFFER.filter(([id]) => ITEMS[id])); return { item, need, title: `九尾石上供：${ITEMS[item].n} ×${need}`, where: '湊齊了交到九尾石前的狐帖' }; } });

fqTpl('hu_ape', { f: 'huli', n: '打退偷果的白猿', kind: 'kill', w: 2, min: 2, pay: 18, rep: 2, days: 3,
  say: '「白猿夜裡翻進堂庭村的果園，連狐市攤上擺的棪木果也偷。打退兩隻，牠們就知道怕。」', note: '白猿窩在堂庭村北邊的亂石裡。打倒兩隻白猿。',
  gen: () => ({ foes: ['qq2_ape'], m: 'qingqiu', need: 2, title: '打退兩隻白猿', go: fqLairGo('qingqiu', 'qq2_ape'), where: '青丘・白猿窩' }),
  doneLine: '兩隻白猿倒在亂石間，剩下的吱吱叫著逃了。回狐帖交差。' });

// 狐嫁女（夏 7 日夜）前五天才出
const huWedSoon = () => { const s = flStart(FLX.nsa_huj), d = flDoy(S.t); return d >= s - 5 && d < s; };
fqTpl('hu_invite', { f: 'huli', n: '送喜帖', kind: 'carry', mk: 'door', w: 4, pay: 12, rep: 3, days: 3, need: 1, ok: huWedSoon,
  say: '「林子東邊老槐家的閨女要出嫁了。這張帖送到鎮上，人家收了帖，那一夜才好在林邊看熱鬧，不會撞上轎子。」', note: '把喜帖放到記號那裡（收帖的人家門口），再回狐帖交差。',
  gen: (c) => { const [x, y, n] = c.pick([[51, 25, '青丘客店・蘇晚棠'], [76, 37, '民居・蘭姥'], [88, 48, '堂庭村・李棗生家']]); return { item: 'hu_card', at: { m: 'qingqiu', x, y, n }, title: `送喜帖到${n.split('・')[0]}` }; },
  doneLine: '喜帖壓在門縫下了。屋裡的人拿起來看了半天，笑了。回狐帖交差。' });

/* ---------- 聲望的好處 ---------- */
// 5 以上：那一夜狐市的貨全是真的
{ const S0 = qq2Stock; qq2Stock = function (i) { const r = S0.apply(this, arguments); return huRep() >= HU_PERK[0][0] ? r.map(x => (ITEMS[x.id] && ITEMS[x.id].qqFake ? { id: ITEMS[x.id].qqFake, n: x.n } : x)) : r; }; }
// 10 以上：入夜多一攤紅繩攤
SHOPS.hu_red = { n: '狐市・紅繩攤', stock: [['hu_rope', 0, 18], ['qq2_jade', 0, 28], ['qq2_feather', 0, 14], ['qq2_mask', 0, 12]].filter(r => ITEMS[r[0]]), daily: () => [] };
SHOP_CASH.hu_red = 0;
DEF.hu_fox4 = { id: 'hu_fox4', n: '阿九', role: '狐市・紅繩攤', job: 'trader', temper: 'mild', lvl: 6, per: 6, map: 'qingqiu', shop: 'hu_red', brave: 1,
  look: { head: 'hood', hair: '#e8a050', skin: 0, body: 'robe', cloth: '#7a2a2a', trim: '#f0c060', qqfox: 1, hand: 'lantern' }, pos: [HU.stall[0], HU.stall[1] - 1], sched: [[0, HU.stall[0], HU.stall[1] - 1, 0]],
  lines: ['「紅繩一截一個願，別貪多。」', '「你常來，我記得你的腳步。」', '「繫在左手，狐火才認得。」'] };
AFF_GIFT.hu_fox4 = GIFT_JOB.trader || GIFT_JOB.drifter;
const huRedOn = () => huRep() >= HU_PERK[1][0] && qq2Night() && !huRopeShut();
// 帶著紅繩：那一夜的狐火不騙你（跟上過供一樣）
const huRopeBless = () => { if (countItem('hu_rope') && qq2Night()) { const st = qq2S(), nid = qq2NightId(); if (st.bless !== nid) st.bless = nid; } };

/* ---------- 事件 ---------- */
const huP = (v) => [O.HU_PROP, HU_PROP_V[v]];
for (const k of ['use', 'hint']) ODEF[O.HU_PROP][k] = ODEF[O.FE_PROP][k];
const HU_FOXLK = { head: 'hood', hair: '#2a2228', skin: 1, body: 'robe', cloth: '#3a2e3a', trim: '#c8c0a8', qqfox: 1, hand: 'lantern' };
const huFoxShops = (mult, days) => QQ2_FOXES.concat(['hu_red']).map(shop => ({ k: 'price', shop, mult, days }));
// 狐市自己的：紅繩斷了——繩沒接上狐市不出攤
const HU_ROPE_AT = [[-4, -1], [-1, -1], [4, -3]];
feDef('fe_hu_rope', { f: ['huli'], n: '紅繩斷了', w: 2, days: 2,
  what: '夜裡一陣大風，九尾石上的紅繩斷了三道。狐市的攤主說繩不接上就不出攤。', rumor: '青丘九尾石上的紅繩斷了，狐市停了攤',
  at: { qingqiu: [18, 33] },
  props: (ev) => HU_ROPE_AT.map(([dx, dy], i) => ((ev.st.tied || 0) & (1 << i) ? null : [dx, dy, ...huP('rope')])),
  crew: [['hufx', 0, 0, { n: '守繩狐面人', role: '紅繩斷了', temper: 'quiet', look: HU_FOXLK, lines: ['「三道繩，斷了三道。今晚不擺。」', '「繩是石頭的尾巴，斷了它疼。」'] }]],
  acts: () => [{ label: '替他們把三道繩接上', extra: '1 小時半・狐市聲望 +3', fn: (ev) => { feBusy(ev, 90, '接紅繩', () => { ev.st.tied = 7; fqRepAdd('huli', 3, '接上九尾石的紅繩'); feEnd(ev, 'tie'); }); return '「……接得好。今晚照常擺。」'; } },
    { label: '捐 10 兩買新繩', extra: '馬上・狐市聲望 +1', dis: P.gold < 10, fn: (ev) => { P.gold -= 10; fqRepAdd('huli', 1, '替狐市買紅繩'); feEnd(ev, 'buy'); return '「也行。繩是新的，結我們自己打。」'; } }],
  use(ev, i) {   // 撞一處斷繩：接上這一道（半小時）
    if ((ev.st.tied || 0) & (1 << i)) return;
    UI.choice('斷了的紅繩', '一截紅繩掉在石腳下，斷頭散開了。九條石尾上空著一道。', [['接上這一道・半小時', () => feBusy(ev, 30, '接紅繩', () => {
      ev.st.tied = (ev.st.tied || 0) | (1 << i); fqRepAdd('huli', 1, '接上一道紅繩'); if (ev.st.tied === 7) feEnd(ev, 'tie'); else log(`接上一道。（還有 ${3 - [0, 1, 2].filter(j => ev.st.tied & (1 << j)).length} 道）`, 'good');
    })], ['不管']]);
  },
  hint: (ev, i) => ({ how: '撞上去', act: '接紅繩', t: '半小時', st: `紅繩斷了・還有 ${feLeft(ev)} 天`, off: false }),
  end: (ev) => { huRopeOpen(ev);
    return ev.res === 'tie' ? { line: '九尾石上的紅繩都接上了。狐市的攤主這幾夜算你便宜一成。', fx: huFoxShops(0.9, 3) }
      : ev.res === 'buy' ? { line: '新紅繩繫上了，狐市照常出攤。', fx: [] }
      : { line: '紅繩沒人接，狐市停了兩夜。最後是蘭姥拄著拐杖去接上的。', fx: [] }; } });
const huRopeShut = () => { const ev = S && feAt('qingqiu'); return !!(ev && ev.key === 'fe_hu_rope' && !ev.res); };
// 繩斷著：三個攤這一夜都不擺（記下是誰關的，了結時還原）
function huRopeClose() {
  if (!huRopeShut()) return; const ev = feAt('qingqiu'), st = qq2S(), nid = qq2NightId(); ev.st.shut = ev.st.shut || [];
  QQ2_FOXES.forEach((sh, i) => { if (st.gone[i] !== nid) { st.gone[i] = nid; ev.st.shut.push(i); } });
}
function huRopeOpen(ev) { const st = S.qq2; if (!st || !ev.st.shut) return; for (const i of ev.st.shut) if (st.gone[i] === qq2NightId()) delete st.gone[i]; ev.st.shut = []; }
// 天星對狐市：收攤租
feDef('fe_hu_rent', { f: ['huli', 'star'], n: '收攤租', w: 2, days: 3,
  what: '天星商號的管事帶著契書來青丘，說空場是天星買下的地，狐市的攤往後要按夜交租。', rumor: '天星要收青丘狐市的攤租',
  at: { qingqiu: [44, 30] },
  props: [[0, -1, ...huP('lease')], [-1, -1, ...feP('crate')]],
  crew: [['husx', 1, 0, { n: '天星的管事', role: '收攤租', temper: 'stingy', look: LK.star, lines: ['「地契在這兒，白紙黑字。」', '「一夜一攤三兩，不多。」'] }],
    ['hufz', -2, 1, { n: '狐市的攤頭', role: '收攤租', temper: 'quiet', look: HU_FOXLK, lines: ['「這片空場，狐比天星先到。」', '「租？我們連影子都不交。」'] }]],
  acts: (ev, e) => e.def.startsWith('fe_husx_') ? [
    { label: '替天星收租', extra: '天星聲望 +2・狐市聲望 −2・管事分你 10 兩', fn: (ev) => { P.gold += 10; fqRepAdd('star', 2, '替天星收狐市的攤租'); fqRepAdd('huli', -2, '你替天星收攤租'); feEnd(ev, 'star'); return '「明白人。這是你的一份。」'; } },
    { label: '說空場沒有地契', extra: '1 小時・狐市聲望 +2・天星聲望 −1', fn: (ev) => { feBusy(ev, 60, '講理', () => { gainProf('shuo', 3); fqRepAdd('huli', 2, '替狐市說話'); fqRepAdd('star', -1, '你攪了天星的買賣'); feEnd(ev, 'huli'); }); return '「……這張契，是在鎮西城立的。」'; } },
    { label: '替狐市湊 20 兩打發他', extra: '狐市聲望 +2・天星聲望 +1', dis: P.gold < 20, fn: (ev) => { P.gold -= 20; fqRepAdd('huli', 2, '替狐市出錢'); fqRepAdd('star', 1, '給了天星面子'); feEnd(ev, 'pay'); return '「茶錢收下了。這事往後再議。」'; } }] : [],
  end: (ev) => ev.res === 'star' ? { line: '狐市照夜交租給天星。攤上的貨這幾天都貴了一成半。', fx: huFoxShops(1.15, 5).concat([{ k: 'guard', f: 'star', m: ev.m, days: 3 }]) }
    : ev.res === 'huli' ? { line: '天星的管事拿不出空場的地契，收起契書走了。狐市這幾夜算你便宜一成。', fx: huFoxShops(0.9, 3) }
    : ev.res === 'pay' ? { line: '管事收了一筆茶錢，說這事往後再議。狐市照常出攤。', fx: [] }
    : { line: '沒人理天星的管事。他在空場站了三天，一文錢沒收到，回鎮西城去了。', fx: [] } });

/* ---------- 每格畫面：燈籠點了沒、紅繩攤、繩斷停攤 ---------- */
function huSync() {
  if (CUR_MAP !== 'qingqiu' || !S || !OB) return;
  huRopeClose();
  const m = huMin(); let ch = false;
  HU_LAMPS.forEach(([[x, y]], i) => {
    const k = K(x, y); if (OB[k] !== O.QK_LANTERN && OB[k] !== O.HU_LANOFF) return;
    const want = m >= 300 && m < HU_LT[i] ? O.HU_LANOFF : O.QK_LANTERN; if (OB[k] === want) return;
    OB[k] = want; ch = true;
    if (want === O.QK_LANTERN && huLighting() && !P._away) { const e = S.ents.find(q => q.def === 'qq2_lamp' && !q.dead); if (e && mdist(e, { x, y }) <= 3) say(e, HU_LAMP_SAY[i % HU_LAMP_SAY.length]); }
  });
  // 紅繩攤：入夜、聲望 10 以上
  const [sx, sy] = HU.stall, sk = K(sx, sy), on = huRedOn(), e = S.ents.find(q => q.def === 'hu_fox4');
  if (on && !OB[sk]) { OB[sk] = O.QK_STALL; OVAR[sk] = 0; ch = true; }
  else if (!on && OB[sk] === O.QK_STALL) { OB[sk] = 0; delete OVAR[sk]; ch = true; }
  if (on) {
    const X = huS(), nid = qq2NightId(); if (X.nst !== nid) { X.nst = nid; S.shops.hu_red = [{ id: 'hu_rope', n: 3 }, { id: 'qq2_jade', n: 2 }, { id: 'qq2_feather', n: 1 }, { id: 'qq2_mask', n: 1 }].filter(r => ITEMS[r.id]); S.cash = S.cash || {}; S.cash.hu_red = 0; }
    if (!e) { const n = mkNpc(DEF.hu_fox4); n.id = 'hu_fox4'; n.qqFox = 1; S.ents.push(n); placeNear(n, sx, sy - 1); }
  } else if (e && !(HEAD && HEAD.e === e) && !(PANEL && PANEL.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  if (ch) qq2Lights();
}
const HU_LAMP_SAY = ['「一盞。」', '「又一盞，亮了。」', '「風別吹，風別吹……」', '「這盞的紙薄，明天換。」', '「空場那頭還有三盞。」', '「最後一盞，娘那盞。」'];
{ const fs0 = festSync; festSync = function () { fs0(); huSync(); }; }
// 程月明 19:00 起照燈的順序走（他站在燈旁那格）
{ const A0 = anchorOf; anchorOf = function (d, h) {
  if (S && d && d.id === 'qq2_lamp' && huLighting()) { const m = huMin(), i = HU_LT.findIndex(t => m < t), s = HU_LAMPS[i < 0 ? HU_LAMPS.length - 1 : i][1]; return [0, s[0], s[1], 0]; }
  return A0.apply(this, arguments);
}; }
// 每刻：掌燈的訊息（一天一次）、帶著的狐火天亮就散、紅繩護身
{ const T0 = MAPS.qingqiu.tick; MAPS.qingqiu.tick = function (o) {
  if (T0) T0(o); if (!S || P._away) return;
  const X = huS(), q = fqAll().find(x => x.fq === 'hu_wisp' && x.t.held);
  if (q && !qq2Night()) { q.t.held = 0; log('天亮了，跟在你身邊的狐火一晃就散了。', 'bad'); }
  huRopeBless();
  if (huLighting() && X.lamp !== day() && S.ents.some(e => e.def === 'qq2_lamp' && !e.dead)) { X.lamp = day(); log('入夜了。程月明提著火引子從北口走下來，鎮上的紙燈籠一盞一盞亮起來。', 'sys'); }
}; }

/* ---------- 說明頁「狐市」 ---------- */
HELP_CAT['狐市'] = 4; HELP_LEAD['狐市'] = '青丘不歸哪一家管。夜裡空場上的狐市就是這裡的勢：聲望自己記一本，差事寫在九尾石前的狐帖上。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['狐市', kv([
    ['狐帖', '九尾石前繫在石上的木帖；桂酒坊的桂守成也收、也發。每天清晨換兩件，一次接一件'],
    ['差事', '引狐火回石、天亮前收回障眼貨、給九尾石上供、打退偷果的白猿；狐嫁女前五天另有送喜帖'],
    ['聲望', `${HU_PERK[0][0]} 以上：攤主不對你使障眼法。${HU_PERK[1][0]} 以上：入夜多一攤紅繩攤，紅繩帶在身上狐火不騙你`],
    ['掌燈', '每天 19:00 起，糊燈籠的程月明從北口往下，沿街一盞一盞點燈'],
    ['事', '紅繩斷了（繩沒接上狐市停攤）；天星來收攤租（幫哪邊，另一邊記你一筆）']])]);
  return p;
}; }
