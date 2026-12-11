'use strict';
/* V2-EB 鬼市的骰坊：後巷 x16 那扇門（V2-DA 的 GDOORS）後面一間點油燈的窄屋。牌桌（湊廿一，一桌四家、你坐三家）、三台搖錢匣、櫃後的骰爺。
 * 數字照舊版：SHL_DATA.CASINO.dy、CASINO_STR（../js/casino_data.js）；牌局與輪帶的純函式 SHL_BJ、SHL_SLOT（../js/casino.js，碰存檔的 SHL_CASINO 在第二版是 null）。
 * 跟舊版不同：牌序、三輪用 rnd()（測試用 window.CAS_DECK 塞牌堆、window.CAS_REELS 塞三輪、window.CAS_ROLL 固定盯梢的骰子），種子存在手牌裡，重開網頁接著打同一疊。
 * 開門＝鬼市開著（duyin.js gmOpen：夜裡、黑攤兩筆、沒被突查）且黑水沒在追你（S.black.hunt，第二版還沒有這個數，有了就接上）。突查那一夜 gmOpen 變假：客人散、門閂上。
 * 屋子與鬥坑（pit.js）都是從渡陰關地圖南崖往下挖的 BLD（map_guandao.js DY_BLD），不另開地圖；門開時崖上那格換成 O.EBDOOR，人走得過去。
 * 大贏（一晚淨贏 ≥ 150 或開累積獎）：傳聞一則、骰爺熟識 +5；之後三日身上 ≥ 100 兩待在關裡，一天擲一次，兩個人遠遠跟著，出了關才圍上來（打、交兩成、或在關裡甩掉）。
 * 存檔 S.eb.cas { wd 計數屬於哪一夜, n 今晚幾把, sn 今晚幾拉, seats[三家], hand, pot, potWd, net, big, watch, tailD, tail }，缺了補。物件 280–294。 */
Object.assign(O, { EBDOOR: 280, CURTAIN: 281, CTABLE: 282, STOOL: 283, SLOTM: 284, OLAMP: 285, PITF: 287, PFENCE: 288, PGATE: 289, PTORCH: 290, ROSTERB: 291, PIT_DAIS: 292, PIT_CAGE: 293, BETDESK: 294 });
(function () {
  const d = (id, n, b, l, t) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; };
  d(O.EBDOOR, '後巷的門', 0); d(O.CURTAIN, '破布簾', 0); d(O.CTABLE, '牌桌', 1); d(O.STOOL, '凳子', 1); d(O.SLOTM, '搖錢匣', 1); d(O.OLAMP, '油燈', 1, 0, '一盞豆油燈，燈芯剪得很短。');
  d(O.PITF, '坑底', 0); d(O.PFENCE, '木柵', 1, 0, '一圈齊胸的木柵，柵頭被人抓得發亮。'); d(O.PGATE, '閘門', 1); d(O.PTORCH, '火把', 1, 0, '插在柵角的火把，油脂滋滋作響。');
  d(O.ROSTERB, '名冊牌', 1); d(O.PIT_DAIS, '高台', 0); d(O.PIT_CAGE, '獸籠', 1); d(O.BETDESK, '收注的桌子', 1);
})();
const CASD = SHL_DATA.CASINO.dy, CSTR = SHL_DATA.CASINO_STR, BJ = CASD.bj, SL = CASD.slot, WT = CASD.watch;
const casR = () => window.CAS_ROLL ?? rnd();

/* ---------- 屋子（接在 duyin.js 包過的 MAPS.guandao.build 後面） ---------- */
const EB_BLD = [
  { id: 'dy_dice', n: CASD.name, x: 8, y: 61, w: 10, h: 8, wall: O.WALL_S, floor: G.WOOD, doors: [], wins: [] },
  { id: 'dy_pit', n: SHL_DATA.PITS.dy.name, x: 18, y: 61, w: 14, h: 15, wall: O.WALL_S, floor: G.TAMP, doors: [], wins: [] }
];
for (const b of EB_BLD) { b.map = 'guandao'; BIDX[b.id] = BLD.length; BLD.push(b); DY_BLD.push(b); }
const EB_DOOR = { 16: 'dy_dice', 19: 'dy_pit' };   // 後巷崖上那兩扇門的 x → 進哪一間
const inRoom = (id, x, y) => mapId() === 'guandao' && ZN[K(x === undefined ? P.x : x, y === undefined ? P.y : y)] === BIDX[id];
const DICE = { seat: [[11, 65, 1], [12, 64, 0], [13, 66, 0], [14, 65, -1]], slots: [[9, 62], [10, 62], [11, 62]], diye: [16, 65], door: [16, 62] };   // 四家：一家西、二家北、三家（你）南、四家東
const casBuilders = [];   // 鬥坑（pit.js）也往這裡加
function casBuild() {
  const put = (x, y, o, v) => { OB[K(x, y)] = o; if (v !== undefined) OVAR[K(x, y)] = v; };
  for (const x in EB_DOOR) put(+x, 61, O.CURTAIN);
  for (const [x, y] of DICE.slots) put(x, y, O.SLOTM, x - 9);
  put(12, 65, O.CTABLE); put(13, 65, O.WIDE);
  DICE.seat.forEach(([x, y], i) => put(x, y, O.STOOL, i));
  put(15, 64, O.COUNTER); put(16, 64, O.COUNTER); put(14, 62, O.OLAMP); put(9, 67, O.BARREL); put(16, 67, O.OLAMP, 1);
  for (const f of casBuilders) f(put);
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].eb) LIGHTS.splice(i, 1);
  for (let y = 61; y < 77; y++) for (let x = 8; x < 32; x++) { const o = OB[K(x, y)]; if (o === O.OLAMP || o === O.PTORCH) LIGHTS.push({ x, y, r: o === O.OLAMP ? 3.4 : 4.2, o: O.LAMP, eb: 1 }); }
  LIGHTS.push({ x: 24, y: 69, r: 4.6, o: O.LAMP, eb: 1 }, { x: 26, y: 71, r: 3.6, o: O.LAMP, eb: 1 });   // 坑頂吊的兩盞大油燈：照亮坑底
  if (S) ebDoorSync();
}
{ const b0 = MAPS.guandao.build; MAPS.guandao.build = function () { b0(); casBuild(); }; }

/* ---------- 開門與門 ---------- */
const casHostile = () => !!(S.black && S.black.hunt > 0);
const casOpen = () => typeof gmOpen === 'function' && gmOpen() && !casHostile();
function ebDoorSync() {
  if (!S || CUR_MAP !== 'guandao') return;
  const op = casOpen();
  for (const x in EB_DOOR) { const k = K(+x, 60), want = op ? O.EBDOOR : O.GDOOR; if (OB[k] !== want) { OB[k] = want; OVAR[k] = 0; } }
}
{ const ds0 = dyMapSync; dyMapSync = function () { ds0(); ebDoorSync(); }; }
{ const u0 = ODEF[O.GDOOR].use, h0 = ODEF[O.GDOOR].hint;
  ODEF[O.GDOOR].use = function (x, y) {
    if (EB_DOOR[x] && P.y > y) {   // 從裡面推門出去（打烊了、突查了也出得去）
      if (entAt(x, y - 1)) return log('門外有人擋著。');
      P.x = x; P.y = y - 1; P._path = null; log('你拔開門閂，閃身出了門。'); return endTurn();
    }
    if (EB_DOOR[x] && typeof gmOpen === 'function' && gmOpen() && casHostile()) return UI.info(GDOORS[x][0], CSTR.hostile);
    if (EB_DOOR[x] && !(S.black && S.black.intro)) return u0.call(this, x, y);
    if (EB_DOOR[x]) return UI.info(GDOORS[x][0], `門閂著。${GDOORS[x][0]}跟著鬼市開，二十點到隔天五點；突查的晚上不開。`);
    return u0.call(this, x, y);
  };
  ODEF[O.GDOOR].hint = function (k, x) { const h = h0.call(this, k, x); if (EB_DOOR[x] && P.y > 60) return { how: '撞上去', act: '出門', t: '', st: '', off: false }; if (EB_DOOR[x] && typeof gmOpen === 'function' && gmOpen() && casHostile()) h.st = '黑水不讓你進'; else if (EB_DOOR[x] && S.black && S.black.intro) h.st = '入夜才開'; return h; };
}
ODEF[O.EBDOOR].hint = (k, x) => ({ how: '走進去', act: x === 16 ? '進骰坊' : '下鬥坑', t: '', st: '', off: false });
ODEF[O.EBDOOR].use = () => {};

/* ---------- 存檔 ---------- */
function casX() {
  const E = S.eb || (S.eb = {}), c = E.cas || (E.cas = {});
  const d0 = { wd: -1, n: 0, sn: 0, seats: null, hand: null, pot: SL.pot.base, potWd: -1, net: 0, big: -1, watch: -1, tailD: -1, tail: null };
  for (const k in d0) if (c[k] === undefined) c[k] = d0[k];
  return c;
}
// 換一夜：打到一半的那把照停牌收掉，計數歸零
function casNight() {
  const c = casX(), n = nightOf(S.t); if (c.wd === n) return c;
  if (c.hand && !c.hand.done) { c.hand.acts += 'S'; bjSettle(bjView()); }
  c.wd = n; c.n = 0; c.sn = 0; c.net = 0; c.hand = null;
  return c;
}
const casRep = () => (S.black && S.black.rep) || 0;   // 黑水聲望：第二版還沒有，有了就接上（≥ 10 上限 50）
const betMax = () => (casRep() >= BJ.betRep[0] ? BJ.betRep[1] : BJ.bet[1]);

/* ---------- 同桌三家：真的鎮民（還醒著、不當差的渡陰人，走進來坐下）、黑水的夥計、過路客（從門口進來） ---------- */
const PATRON_LOOK = [
  { head: 'hood', hair: '#222', skin: 2, body: 'robe', cloth: '#1e2a2e', trim: '#3a5a5e' }, { head: 'short', hair: '#2a2622', skin: 1, body: 'tunic', cloth: '#2e3a3e', pants: '#1a1a1a' },
  { head: 'beard', hair: '#3a3028', skin: 3, body: 'tunic', cloth: '#2a3434', pants: '#222' }, { head: 'hat', hair: '#333', skin: 2, body: 'tunic', cloth: '#6a5a3a', hat: '#8a7a52', pants: '#3a3430' },
  { head: 'short', hair: '#3a3028', skin: 0, body: 'armor', cloth: '#5f6650', pants: '#4a4438' }, { head: 'bald', hair: '#777', skin: 1, body: 'apron', cloth: '#5a4a3a' }];
const PATRON_LINES = ['「別催，我在算。」', '「今晚手氣不錯。」', '「再一把，就一把。」', '「莊家今晚怎麼這麼旺？」'];
for (let i = 0; i < 3; i++) DEF['cas_s' + i] = { id: 'cas_s' + i, n: '', role: '骰坊的客人', job: 'drifter', temper: 'quiet', lvl: 3, look: PATRON_LOOK[i], pos: DICE.door, sched: [[0, DICE.door[0], DICE.door[1], 0]], lines: PATRON_LINES };
DEF.eb_diye = { id: 'eb_diye', n: SHL_DATA.NPCS.np_diye.name, role: '鬼市骰坊・黑水盟', job: 'trader', temper: 'quiet', lvl: 6, fence: 1, look: { head: 'beard', hair: '#9a948a', skin: 2, body: 'robe', cloth: '#3a1e1e', trim: '#c8a050' }, pos: DICE.diye, sched: [[0, DICE.diye[0], DICE.diye[1], 0]],
  lines: ['「機關不會出千，所以客人信它。」', '「下注離手，輸贏天定。」', '「骰子灌不灌鉛？你猜。」', CSTR.boss] };
for (const id of ['cas_s0', 'cas_s1', 'cas_s2', 'eb_diye']) AFF_GIFT[id] = GIFT_JOB.drifter;
const SEAT_POS = [0, 1, 3];   // 三家 NPC 坐哪個位子（第 2 位是你）
// 渡陰關的人誰能上桌：大人、不當差（守關兵、車把式、難民棚以外的都行）、沒倒下、不在別的位子上
function townGamblers(skip) {
  return S.ents.filter(e => e.k === 'npc' && !e.dead && !e.down && !e.follow && !e.casSeat && !skip.includes(e.def) && DEF[e.def].map === 'guandao' && DEF[e.def].pos[0] <= 36
    && !DEF[e.def].guard && !DEF[e.def].coach && !DEF[e.def].tea && !DEF[e.def].tower && !DEF[e.def].inn && DEF[e.def].job !== 'kid' && !DEF[e.def].look.kid && e.st !== 'h' && e.st !== 'f');
}
function casSeatNew(i) {
  const c = casX(), u = casR(), others = (c.seats || []).filter((s, j) => s && j !== i), used = others.map(s => s.name);
  const kind = u < 0.5 ? 'town' : u < 0.75 && !others.some(s => s.kind === 'hs') ? 'hs' : 'road';   // 黑水的夥計一桌最多一個
  const style = kind === 'hs' ? 'steady' : pick(BJ.styles), bet = ri(BJ.npcBet[0], BJ.npcBet[1]), stack = ri(BJ.npcStack[0], BJ.npcStack[1]);
  let def = 'cas_s' + i, name = kind === 'hs' ? CSTR.hs : pick(CSTR.road.concat(['押貨的鏢師', '趕夜路的腳夫', '關外來的皮貨商']).filter(n => !used.includes(n))), look = PATRON_LOOK[(i * 2 + ri(0, 5)) % PATRON_LOOK.length];
  if (kind === 'town') { const L = townGamblers(others.map(s => s.def)); if (L.length) { const e = pick(L); def = e.def; name = DEF[def].n; } }
  return { def, name, look, style, bet, stack, kind: def.startsWith('cas_s') ? (kind === 'town' ? 'road' : kind) : 'town' };
}
const casEnt = (s) => s && S.ents.find(e => e.def === s.def && !e.dead && !e.casGone);
function casSeatDef(s) { if (s && s.def.startsWith('cas_s')) Object.assign(DEF[s.def], { n: s.name, role: s.kind === 'hs' ? '黑水的夥計' : '過路客', look: s.look }); }
// 坐上去：渡陰關的人自己走過來（npcTurn 接手），外地人從門口進來
function casSeatTake(i, s) {
  const c = casX(); c.seats[i] = s; casSeatDef(s);
  let e = casEnt(s);
  if (!e && s.def.startsWith('cas_s')) { e = mkNpc(DEF[s.def]); placeNear(e, DICE.door[0], DICE.door[1]); S.ents.push(e); }
  if (e) { e.casSeat = DICE.seat[SEAT_POS[i]].slice(0, 2); e._path = null; if (s.kind === 'town' && e.talkDay !== day()) { e.talkDay = day(); e.aff = Math.min(REL.SRC.meet[1], e.aff + REL.SRC.meet[0]); } }   // 同桌算見面（舊版 meetP）
}
function casSeatLeave(i, why) {
  const c = casX(), s = c.seats && c.seats[i]; if (!s) return; const e = casEnt(s);
  if (e) { delete e.casSeat; e._path = null; if (s.def.startsWith('cas_s')) e.casGone = 1; if (why) say(e, why); }
  c.seats[i] = null;
}
const casSeated = (s) => { const e = casEnt(s); return !!(e && e.casSeat && e.x === e.casSeat[0] && e.y === e.casSeat[1]); };
// 客人的腳步（接在 npcTurn 前面）：走去位子、坐著不動；散場的外地人走到門口就不見
function casTurn(e) {
  if (e.casGone) { if (mdist(e, { x: DICE.door[0], y: DICE.door[1] - 1 }) <= 1 || !inRoom('dy_dice', e.x, e.y)) { e.dead = 1; e.gone = 1; } else stepTo(e, DICE.door[0], DICE.door[1] - 1, 4000); return true; }
  if (!e.casSeat) return false;
  if (e.x === e.casSeat[0] && e.y === e.casSeat[1]) { const seat = DICE.seat.find(s => s[0] === e.x && s[1] === e.y); if (seat && seat[2]) e.fx = seat[2]; e.up = 0; e.st = 'n'; return true; }
  stepTo(e, e.casSeat[0], e.casSeat[1], 20000); return true;
}
{ const nt0 = npcTurn; npcTurn = function (e) { if (e.k === 'npc' && (e.casSeat || e.casGone) && casTurn(e)) return; return nt0(e); }; }

/* ---------- 每一步（MAPS.guandao.tick）：開門關門、客人、骰爺、累積獎、盯梢 ---------- */
function casTick() {
  const c = casNight(), op = casOpen();
  S.ents = S.ents.filter(e => !(e.gone && e.dead && (e.def || '').startsWith('cas_s')));
  const dy = S.ents.find(e => e.def === 'eb_diye');
  if (!op) {
    if (c.seats) { const raid = typeof dyS === 'function' && dyS().rn === nightOf(S.t); c.seats.forEach((s, i) => casSeatLeave(i, raid ? '「官兵！」' : null)); c.seats = null; if (c.hand && !c.hand.done) { c.hand.acts += 'S'; bjSettle(bjView()); } if (raid && inRoom('dy_dice')) log('門外一陣亂，客人推開凳子跑了。骰爺吹熄了燈：「今晚散了。」', 'bad'); }
    if (dy && !(PANEL && PANEL.e === dy)) S.ents.splice(S.ents.indexOf(dy), 1);
    for (const e of S.ents) if (e.k === 'npc' && !e.dead && (inRoom('dy_dice', e.x, e.y) || inRoom('dy_pit', e.x, e.y)) && !(e.def || '').startsWith('eb_') && !e.pitW && !e.sp) { e.x = 17; e.y = 59; e._path = null; delete e.casSeat; }   // 打烊：還在屋裡的鎮民送到門外，自己走回家
  } else {
    if (!dy) { const e = mkNpc(DEF.eb_diye); e.x = DICE.diye[0]; e.y = DICE.diye[1]; S.ents.push(e); }
    if (!c.seats) { c.seats = [null, null, null]; for (let i = 0; i < 3; i++) casSeatTake(i, casSeatNew(i)); }
    c.seats.forEach((s, i) => { if (s && !casEnt(s)) casSeatTake(i, s); });   // 讀檔回來、人被叫走：再坐一次
  }
  casPotSync(c); tailTick(c);
}
{ const t0 = MAPS.guandao.tick; MAPS.guandao.tick = function (o) { t0(o); casTick(); }; }

/* ---------- 湊廿一 ---------- */
function bjDeck(h) { return h.deck ? h.deck.slice() : SHL_BJ.shuffle(h.seed, BJ.decks); }
function bjView() { const h = casX().hand; if (!h) return null; return SHL_BJ.run(bjDeck(h), h.seats.map(s => s && { style: s.style, bet: s.bet }), h.bet, h.acts, BJ); }
const casWhy = () => !casOpen() ? (typeof gmOpen === 'function' && gmOpen() ? CSTR.hostile : CSTR.day) : !inRoom('dy_dice') ? '你不在骰坊裡。' : S.over ? '…' : '';
function bjDeal(bet) {
  const c = casNight(), w = casWhy(); if (w) { log(w, 'bad'); return false; }
  if (c.hand && !c.hand.done) return false;
  if (c.n >= BJ.hands) { log(CSTR.full, 'bad'); return false; }
  bet = Math.round(+bet); if (!(bet >= BJ.bet[0] && bet <= betMax())) return false;
  if (P.gold < bet) { log(CSTR.noMoney, 'bad'); return false; }
  P.gold -= bet; c.n++;
  const deck = window.CAS_DECK ? window.CAS_DECK.slice() : null;
  c.hand = { bet, acts: '', seed: (rnd() * 4294967296) >>> 0, deck, seats: (c.seats || [null, null, null]).map(s => s && casSeated(s) ? { def: s.def, name: s.name, style: s.style, bet: s.bet } : null), done: false };
  log(fill(CSTR.dealtLog, { n: c.n, bet }));
  passTime(BJ.mins, { safe: 1 });
  const v = bjView(); if (v.done) bjSettle(v);
  save(); return true;
}
function bjAct(a) {
  const c = casNight(), h = c.hand; if (!h || h.done || casWhy()) return false;
  const v0 = bjView(); if (!v0.turn) return false;
  if (a === 'D') { if (v0.H[2].length !== 2) return false; if (P.gold < h.bet) { log(CSTR.noDouble, 'bad'); return false; } P.gold -= h.bet; }
  h.acts += a;
  const v = bjView(); if (v.done) bjSettle(v);
  save(); return true;
}
// 一把結束：你的錢、今晚輸贏；同桌的籌碼（只是畫面上的數）不夠下一注就起身走人，換人
const BJ_SAY = { win: ['「嘿！」', '「收錢收錢。」', '「莊家也有今天。」'], bj: ['「天生廿一！」'], lose: ['「嘖。」', '「再來。」', '「邪門。」'], bust: ['「又爆了……」', '「手賤，不該要那張。」'], push: ['「白忙一場。」'] };
function bjSettle(v) {
  const c = casX(), h = c.hand; if (!h || h.done) return;
  h.done = true; const ret = v.ret[2], st = v.stake[2];
  P.gold = Math.round((P.gold + ret) * 100) / 100; c.net = Math.round((c.net + ret - st) * 100) / 100;
  if (v.dBJ) log(CSTR.dealerBJ);
  log(fill(CSTR.settleLog, { how: CSTR.res[v.how[2]], ret, net: (c.net > 0 ? '+' : '') + c.net }), ret > st ? 'good' : ret < st ? 'bad' : '');
  h.say = []; h.left = [];
  if (c.seats && c.wd === nightOf(S.t)) SEAT_POS.forEach((p, i) => {
    const s = c.seats[i], hs = h.seats[i]; if (!s || !hs || s.def !== hs.def) return;
    s.stack += v.ret[p] - v.stake[p]; h.say[i] = pick(BJ_SAY[v.how[p]] || BJ_SAY.push);
    const e = casEnt(s); if (e && rnd() < 0.5) say(e, h.say[i], { ms: 1800 });
    if (s.stack >= s.bet) return;
    h.left[i] = s.name; log(fill(CSTR.left, { name: s.name })); casSeatLeave(i, '「……不玩了。」'); casSeatTake(i, casSeatNew(i));
  });
  casBig(c);
}

/* ---------- 搖錢匣 ---------- */
// 累積獎補算到最近開過門的那一夜；每夜先 +3、再擲別人開走。逐夜照順序，隔幾夜再來跟每夜都來一樣
function casPotSync(c) {
  const to = nightOf(S.t) - (SHL_TIME.inHours(DARK.hours, S.t) ? 0 : 1), Q = SL.pot;
  if (c.potWd < 0) c.potWd = to - 1;
  let hit = -1; for (let w = c.potWd + 1; w <= to; w++) { c.pot = Math.min(Q.cap, c.pot + Q.night); if (casR() < Q.other) { c.pot = Q.base; hit = w; } }
  if (to > c.potWd) c.potWd = to;
  if (hit === nightOf(S.t) && (inAlley(P.x, P.y) || inRoom('dy_dice'))) log(CSTR.potOther, 'sys');
}
const slotRoll = () => (window.CAS_REELS && window.CAS_REELS.length ? window.CAS_REELS.shift() : [0, 1, 2].map(() => SHL_SLOT.sym(SL.reel, rnd())));
// 拉一次：扣錢、轉、結算；回 { r 三輪, ret 拿回, jp 開了累積獎 }，不能拉回 null（原因寫在訊息列）
function slotPull() {
  const c = casNight(), w = casWhy(); if (w) { log(w, 'bad'); return null; }
  if (c.sn >= SL.pulls) { log(CSTR.slotFull, 'bad'); return null; }
  if (P.gold < SL.cost) { log(CSTR.noMoney, 'bad'); return null; }
  casPotSync(c);
  P.gold -= SL.cost; c.sn++; c.pot = Math.min(SL.pot.cap, Math.round((c.pot + SL.pot.add) * 100) / 100);
  const r = slotRoll(), ret = SHL_SLOT.pay(r, SL, c.pot), jp = SHL_SLOT.jack(r);
  P.gold = Math.round((P.gold + ret) * 100) / 100; c.net = Math.round((c.net + ret - SL.cost) * 100) / 100;
  const what = jp ? '' : ret ? (r[0] === r[1] && r[1] === r[2] ? fill(CSTR.three, { name: CSTR.sym[r[0]] }) + '，' : CSTR.mix + '，') + fill(CSTR.back, { n: ret }) : CSTR.none;
  log(fill(CSTR.pullLog, { n: c.sn, syms: r.map(k => CSTR.sym[k]).join('・'), what, net: (c.net > 0 ? '+' : '') + c.net }), ret > SL.cost ? 'good' : '');
  if (jp) { c.pot = SL.pot.base; log(fill(CSTR.jackpot, { n: ret }), 'good'); }
  passTime(SL.mins, { safe: 1 });
  casBig(c, jp); save();
  return { r, ret, jp };
}

/* ---------- 大贏與盯梢 ---------- */
function casBig(c, jp) {
  if (!jp && (c.net < WT.net || c.big === c.wd)) return;
  c.big = c.wd; c.watch = day() + WT.days;
  log(CSTR.big, 'bad');
  if (S.npc) { S.npc.heard.push({ d: day(), kind: 'people', text: jp ? '聽說鬼市骰坊的搖錢匣叫人開了飛車，銀子噴了一地。' : `聽說有個生面孔在鬼市骰坊一晚贏了 ${Math.round(c.net)} 兩，骰爺把那張臉記住了。` }); if (S.npc.heard.length > 30) S.npc.heard.shift(); }
  const dy = S.ents.find(e => e.def === 'eb_diye'); if (dy) { dy.aff = Math.min(100, dy.aff + WT.fam); UI.emote(dy, '！'); }
}
const TAIL_LOOK = [{ head: 'hood', hair: '#1a1a1a', skin: 1, body: 'tunic', cloth: '#2a2a30', pants: '#1a1a1e', mask: 1 }, { head: 'hat', hair: '#222', skin: 3, body: 'tunic', cloth: '#3a3226', hat: '#3a3a3a', pants: '#222' }];
for (let i = 0; i < 2; i++) { DEF['eb_t' + i] = { id: 'eb_t' + i, n: ['陰著臉的漢子', '戴斗笠的'][i], role: '跟著你的人', job: 'drifter', temper: 'quiet', lvl: 6, look: TAIL_LOOK[i], pos: [17, 58], sched: [[0, 17, 58, 0]], lines: ['「……看什麼？走你的路。」', '「我們順路。」'] }; AFF_GIFT['eb_t' + i] = GIFT_JOB.drifter; }
const tails = () => S.ents.filter(e => (e.def === 'eb_t0' || e.def === 'eb_t1') && !e.dead);
// 每天一次：大贏後三日內、身上 ≥ 100 兩、人在渡陰關城裡（不在骰坊鬥坑裡）時擲；中了兩個人遠遠跟上
function tailTick(c) {
  const T = c.tail, ts = tails();
  if (T && (!ts.length || c.watch < day())) { for (const e of ts) S.ents.splice(S.ents.indexOf(e), 1); c.tail = null; return; }
  if (T) return;
  if (c.watch < day() || c.tailD === day() || P.gold < WT.cash || !inTown(P.x, P.y) || inAlley(P.x, P.y) || inRoom('dy_dice') || inRoom('dy_pit') || S.over || S.arrest) return;
  c.tailD = day(); if (casR() >= WT.p) return;
  const spots = []; for (let r = 7; r <= 10 && spots.length < 2; r++) for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r], [r - 3, 3], [3 - r, -3]]) { const x = P.x + dx, y = P.y + dy; if (inTown(x, y) && passable(x, y) && !entAt(x, y) && ZN[K(x, y)] < 0 && !spots.some(s => s[0] === x && s[1] === y)) spots.push([x, y]); if (spots.length >= 2) break; }
  if (spots.length < 2) return;
  spots.forEach(([x, y], i) => { const e = mkNpc(DEF['eb_t' + i]); e.x = x; e.y = y; e.ebTail = 1; S.ents.push(e); });
  c.tail = { st: 'follow', lost: 0, d: day() };
  log('你覺得背後有人。回頭看，兩個生面孔遠遠吊著，你停他們也停。', 'bad');
}
// 跟著走：保持四五格，看不到你或被甩開二十步就放棄；你出了關（城外）就圍上來，頭上出選項
function tailTurn(e) {
  const c = casX(), T = c.tail; if (!T) { e.dead = 1; return true; }
  if (P._away || S.over) return true;
  const d = mdist(e, P), out = !inTown(P.x, P.y) && mapId() === 'guandao' && !inRoom('dy_dice') && !inRoom('dy_pit');
  if (e.def === 'eb_t0') { T.lost = d > 11 || !los(e.x, e.y, P.x, P.y) ? T.lost + 1 : 0; if (T.lost >= 24) { tailGone('lost'); return true; } }
  if (out && d <= 8) T.st = 'close';
  if (T.st === 'close') {
    if (!out) { T.st = 'follow'; return true; }
    if (d > 1) stepTo(e, P.x, P.y, 6000);
    else if (!T.met && e.def === 'eb_t0') tailMeet(e);
    return true;
  }
  if (d > 5) stepTo(e, P.x, P.y, 6000); else if (d < 3) fleeStep(e);
  if (!e._eye || S.t - e._eye >= 16) { e._eye = S.t; UI.emote(e, '…'); }   // 頭上不時冒個「…」：看得出是在跟你
  return true;
}
{ const nt1 = npcTurn; npcTurn = function (e) { if (e.ebTail && !e.dead) return void tailTurn(e); return nt1(e); }; }
function tailGone(why) {
  const c = casX(); for (const e of tails()) { e.dead = 1; e.gone = 1; }
  S.ents = S.ents.filter(e => !(e.ebTail && e.dead)); c.tail = null;
  if (why === 'lost') log('你在關裡繞了幾圈，再回頭時，那兩個一直吊在後頭的人不見了。', 'good');
}
function tailMeet(e) {
  const c = casX(); c.tail.met = 1; UI.stopAuto(); stopHold();
  const n = Math.floor(P.gold * WT.toll);
  log(CSTR.watchText, 'bad'); say(e, '「骰坊那晚手氣不錯啊。」');
  headOpen({ kind: 'ent', e, sub: 0, line: '「留下兩成，大家好聚好散。」',
    rows() { return [[{ act: 'eb_fight', label: CSTR.watchFight, extra: CSTR.watchFightNote, cls: 'danger' }, { act: 'eb_pay', label: CSTR.watchPay, extra: fill(CSTR.watchPayNote, { n: Math.floor(P.gold * WT.toll) }) }]]; },
    on: {
      eb_fight() { headClose(); for (const t of tails()) { const m = spawnFoe(WT.foes[0], t.x, t.y); m.aw = 1; m.seen = S.t; m.hx = t.x; m.hy = t.y; t.dead = 1; t.gone = 1; } S.ents = S.ents.filter(x => !(x.ebTail && x.dead)); c.tail = null; log('兩人抽出短刀撲了上來！', 'bad'); },
      eb_pay() { const m = Math.floor(P.gold * WT.toll); P.gold -= m; headClose(); log(fill(CSTR.watchPaid, { n: m }), 'bad'); for (const t of tails()) { delete t.ebTail; t.casGone = 1; t.dead = 1; t.gone = 1; } S.ents = S.ents.filter(x => !(x.gone && x.dead && (x.def || '').startsWith('eb_t'))); c.tail = null; UI.refresh(); }
    } });
  void n;
}
{ const ip0 = interactPanel; interactPanel = function (e, line) { if (e.ebTail && casX().tail && casX().tail.st === 'close') return tailMeet(e); return ip0(e, line); }; }

/* ---------- 撞物件：凳子、牌桌入座，搖錢匣 ---------- */
function casSit() {
  const w = casWhy(); if (w) return log(w, 'bad');
  const [x, y] = DICE.seat[2]; if (entAt(x, y)) return log('那張凳子有人坐了。');
  P.x = x; P.y = y; P._path = null; P.fx = 1; P.up = 1;
  if (typeof casPanelBJ === 'function') casPanelBJ();
}
Object.assign(ODEF[O.STOOL], { use(x, y) { if (OVAR[K(x, y)] !== 2) { const e = entAt(x, y); return log(e ? `${eName(e)}坐在那裡。` : '那是別家的位子；你的位子在南邊那張凳子。'); } casSit(); },
  hint(k) { return OVAR[k] === 2 ? { how: '撞上去', act: '入座', t: '湊廿一', st: casWhy(), off: !!casWhy() } : null; } });
Object.assign(ODEF[O.CTABLE], { use() { casSit(); }, hint() { return { how: '撞上去', act: '入座', t: '湊廿一・一桌四家', st: casWhy(), off: !!casWhy() }; } });
Object.assign(ODEF[O.SLOTM], { use(x, y) { const w = casWhy(); if (w) return log(w, 'bad'); if (typeof casPanelSlot === 'function') casPanelSlot(OVAR[K(x, y)] || 0); },
  hint() { return { how: '撞上去', act: '拉搖錢匣', t: '一拉 1 兩', st: casWhy(), off: !!casWhy() }; } });
ODEF[O.CURTAIN].hint = () => null; ODEF[O.OLAMP].hint = () => null;

/* ---------- 讀檔：同桌外地人的名字、樣子照存檔放回 DEF ---------- */
function casFix() { if (!S || !S.eb || !S.eb.cas) return; const c = casX(); (c.seats || []).forEach(casSeatDef); }
{ const l0 = loadState; loadState = function (o) { const r = l0(o); if (r) { casFix(); if (typeof pitFix === 'function') pitFix(); } return r; }; }
