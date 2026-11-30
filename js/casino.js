/* 《山海錄》鬼市骰坊與湊廿一（DEV-CASINO-a；依據 docs/specs/SPEC-CASINO.md 第 3、4、6、7.1 節；Q1–Q6 全取甲）
 * 資料在 js/casino_data.js（D.CASINO、D.CASINO_STR）；畫面在 js/ui_casino.js。
 * 牌局本體 SHL_BJ 是純函式（tools/sim_casino.js 也直接載這一檔用它）；下面的 SHL_CASINO 才碰存檔。
 *
 * 防刷（第 6 節）：第 n 把的牌序＝wrnd('bj:dy', 這一晚, n) 當種子洗兩副牌；同桌第 k 位＝wrnd('bj-seat', 這一晚, k×8＋j)。
 *   n、k 存檔只增不減；按「發牌」當下扣錢、n＋1、commit。手牌只存押注與做過的動作（hand.acts），重開網頁照同一疊牌重算。
 *   一律世界擲骰，不吃 S.rng（同桌聊天的傳聞內容走 newRumor，那是新動作才會擲，不插進既有序列）。
 * 鬥坑（DEV-ARENA-b）共用：open(bid) 營業判定、deckSeed(tag, wd, n) 定結果、X() 的「下注即存檔」寫法；骰坊面板的「下樓・鬥坑」鈕呼叫 SHL_PIT.open()。
 *
 * 搖錢匣（DEV-CASINO-b，第 5 節）：第 n 拉的三輪＝wrnd('slot:dy', 這一晚, n×3＋輪)；拉的當下扣錢、n＋1、commit。
 *   累積獎：別的客人每晚 +3（開門時）、wrnd('slot-pot', 那一晚, 0) < 1/150 被別人開走歸底；進骰坊時把沒來的晚上照順序補算（potSync）。
 *
 * 存檔：S.casino.dy = { wd 計數屬於哪一晚, bj: { n, k, seats: [[k, 帶多少, pid|0]×3], hand: { bet, acts, seats, done } | null },
 *   slot: { n 今晚拉了幾次 }, pot 累積獎, potWd 累積獎補算到哪一晚, net 今晚淨輸贏, seen { pid: 同桌坐過幾晚 }（≤ 20 筆）, mt 今晚見過面的 pid, big 大贏的那一晚, watch 盯梢到第幾日, wn 盯梢擲過幾次, rig: null }
 */
'use strict';

// ================= 牌局本體（純函式） =================
window.SHL_BJ = (function () {
  const RANK = ['么', '二', '三', '四', '五', '六', '七', '八', '九', '十', '吏', '將', '王'], SUIT = ['錢', '索', '萬', '貫'];
  // mulberry32：同 game.js rnd 的算法，只是狀態自己帶
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // 牌＝0..51（點 c % 13、門 c / 13）；兩副洗在一起
  function shuffle(seed, decks) {
    const r = rng(seed), d = [];
    for (let i = 0; i < 52 * (decks || 2); i++) d.push(i % 52);
    for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), x = d[i]; d[i] = d[j]; d[j] = x; }
    return d;
  }
  const val = (c) => Math.min(10, (c % 13) + 1);
  const name = (c) => RANK[c % 13] + SUIT[Math.floor(c / 13) % 4];
  function tot(h) { let t = 0, a = false; h.forEach((c) => { t += val(c); if (c % 13 === 0) a = true; }); const soft = a && t + 10 <= 21; return { t: soft ? t + 10 : t, soft }; }
  const nat = (h) => h.length === 2 && tot(h).t === 21;
  // 同桌三種打法（4.3）；回 H 要、S 停、D 加倍
  function npcAct(h, up, style) {
    const { t, soft } = tot(h), u = val(up), two = h.length === 2;
    if (style === 'timid') return t >= 12 ? 'S' : 'H';
    if (style === 'rash') { if (two && !soft && t >= 9 && t <= 11) return 'D'; return t < 17 || (soft && t <= 18) ? 'H' : 'S'; }
    if (two && !soft && (t === 10 || t === 11)) return 'D';
    if (soft) return t <= 17 ? 'H' : 'S';
    if (t <= 11) return 'H';
    if (t <= 16) return u >= 2 && u <= 6 ? 'S' : 'H';
    return 'S';
  }
  // 一把牌：seats＝[一家, 二家, 四家] 的 { style, bet }（null＝空位）；你坐三家，acts 是你做過的動作。
  // 回：H 四家手牌、D 莊、dbl、turn（輪到你）、done、dBJ（莊明牌么或十點、先看暗牌就是天生）、ret 各家拿回、how 各家結果
  function run(deck, seats, bet, acts, cfg) {
    let i = 0; const draw = () => deck[i++];
    const pos = [seats[0], seats[1], { bet }, seats[2]], H = pos.map(() => []), Dl = [];
    for (let r = 0; r < 2; r++) { pos.forEach((p, k) => { if (p) H[k].push(draw()); }); Dl.push(draw()); }
    const up = Dl[0], st = { H, D: Dl, up, dbl: [false, false, false, false], turn: false, done: false, dBJ: (val(up) === 1 || val(up) === 10) && nat(Dl) };
    const npc = (k) => {
      const p = pos[k], h = H[k]; if (!p || nat(h)) return;
      while (tot(h).t < 21) { const a = npcAct(h, up, p.style); if (a === 'S') break; h.push(draw()); if (a === 'D') { st.dbl[k] = true; break; } }
    };
    if (!st.dBJ) {
      npc(0); npc(1);
      const h = H[2]; let open = !nat(h);
      for (const a of String(acts || '')) {
        if (!open) break;
        if (a === 'S') { open = false; continue; }
        if (a === 'D' && h.length !== 2) continue;
        h.push(draw());
        if (a === 'D') { st.dbl[2] = true; open = false; }
        if (tot(h).t >= 21) open = false;
      }
      if (open) { st.turn = true; return st; }
      npc(3);
      for (;;) { const { t, soft } = tot(Dl); if (t > 17 || (t === 17 && !(cfg.h17 && soft))) break; Dl.push(draw()); }
    }
    st.done = true;
    const dt = tot(Dl).t, dn = nat(Dl);
    st.how = []; st.ret = pos.map((p, k) => {
      if (!p) { st.how.push(''); return 0; }
      const h = H[k], b = p.bet * (st.dbl[k] ? 2 : 1), pt = tot(h).t;
      const o = nat(h) ? (dn ? ['push', p.bet] : ['bj', Math.floor(p.bet * (1 + cfg.bjPay) * 2) / 2])
        : dn ? ['lose', 0] : pt > 21 ? ['bust', 0] : dt > 21 || pt > dt ? ['win', b * 2] : pt === dt ? ['push', b] : ['lose', 0];
      st.how.push(o[0]); return o[1];
    });
    st.stake = pos.map((p, k) => (p ? p.bet * (st.dbl[k] ? 2 : 1) : 0));
    return st;
  }
  return { RANK, SUIT, rng, shuffle, val, name, tot, nat, npcAct, run };
})();

// ================= 搖錢匣本體（純函式；tools/sim_casino.js slot 也用它） =================
window.SHL_SLOT = (function () {
  // 輪帶 reel＝[[圖樣, 格數]…]；u∈[0,1) 落在第 floor(u×總格數) 格
  function sym(reel, u) { let i = Math.floor(u * reel.reduce((a, r) => a + r[1], 0)); for (const [k, w] of reel) { if (i < w) return k; i -= w; } return reel[reel.length - 1][0]; }
  const jack = (s) => s[0] === 'fei' && s[1] === 'fei' && s[2] === 'fei';
  // 三輪拿回幾兩：三個一樣照賠率（三飛車＝累積獎取整兩、三空齒 0）；不全一樣、又沒有空齒＝雜三獸退本
  function pay(s, cfg, pot) { if (s[0] === s[1] && s[1] === s[2]) return jack(s) ? Math.floor(pot) : cfg.pay[s[0]] || 0; return s.includes('gear') ? 0 : cfg.pay.mix; }
  return { sym, jack, pay };
})();

// ================= 骰坊（碰存檔的部分） =================
window.SHL_CASINO = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, BJE = window.SHL_BJ;
  if (!G || !D.CASINO || !D.BUILDINGS.hx_dice) return null;
  const K = G._k, C = D.CASINO.dy, BJ = C.bj, SL = C.slot, SLT = window.SHL_SLOT, WT = C.watch, STR = D.CASINO_STR, BID = C.bld;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const S = () => K.S;
  const wday = () => TM.wdayOf(S().t);
  const day = () => K.dayOf(S().t);
  const NPX = () => window.SHL_NPC, BKX = () => window.SHL_BLACK;

  // SPEC-CHILD：同桌名單登記 adult（canTarget 只放 18 歲以上）；世間誌多一種記事（npc.js 載入前補，存檔用索引編碼）
  if (D.NPC) { D.NPC.ACT.casino_seat = 'adult'; ['casino_big', 'casino_pot'].forEach((e) => { if (!D.NPC.EVS.includes(e)) D.NPC.EVS.push(e); }); }
  if (D.NPC_STR) { D.NPC_STR.ev.casino_big = STR.chron; D.NPC_STR.ev.casino_pot = STR.chronPot; }

  // ================= 存檔 =================
  function X() {
    const s = S(); if (!s.casino || typeof s.casino !== 'object') s.casino = {};
    const c = s.casino.dy = s.casino.dy || {};
    const d = { wd: -1, bj: null, slot: null, pot: SL.pot.base, potWd: -1, net: 0, seen: {}, mt: [], big: -1, watch: -1, wn: 0, rig: null };
    Object.keys(d).forEach((k) => { if (c[k] === undefined) c[k] = d[k]; });
    if (!c.bj) c.bj = { n: 0, k: 0, seats: null, hand: null };
    if (!c.slot) c.slot = { n: 0 };
    return c;
  }
  // 換一晚：打到一半的那把照「停牌」收掉，計數歸零
  function night() {
    const c = X(), wd = wday(); if (c.wd === wd) return c;
    if (c.bj.hand && !c.bj.hand.done) { c.bj.hand.acts += 'S'; settle(c, view(c)); }
    c.wd = wd; c.bj = { n: 0, k: 0, seats: null, hand: null }; c.slot = { n: 0 }; c.net = 0; c.mt = [];
    return c;
  }

  // ================= 營業、進場 =================
  const exposed = () => { const b = BKX(); return !!(C.exposeShut && b && b.X().exposeUntil >= wday()); };
  TM.mod('shopHours', (o) => (o.bid === BID && exposed() ? false : undefined)); // 揭發鬼市後歇業（3）
  const hostile = () => !!(C.refuseH && S().hostility && S().hostility.black > 0);
  const here = () => S().scene === 'town' && S().townTab === BID;
  // 不能玩的原因（null＝可以）；鬥坑可以照用
  function why(bid) { bid = bid || BID; if (!G.isOpen(bid)) return exposed() ? STR.expose : STR.day; if (hostile()) return STR.hostile; return null; }
  const open = (bid) => !why(bid);
  const repOf = () => (BKX() ? BKX().X().rep : 0);
  const betMax = () => (repOf() >= BJ.betRep[0] ? BJ.betRep[1] : BJ.bet[1]);
  function deckSeed(tag, wd, n) { return Math.floor(K.wrnd(tag, wd, n) * 4294967296) >>> 0; }

  // ================= 同桌（4.3） =================
  const PPL = () => (NPX() && NPX().ensure() ? NPX()._t.people() : {});
  // 渡陰居民：活著、不在牢裡（status on／acting／res）、過 canTarget('casino_seat') 且 ≥ 18 歲、不是骰爺本人、不在別的座位上
  function townList(skip) {
    const N = NPX(); if (!N || !N.pickable) return [];
    const P = PPL(), boss = N.holderOf('np_diye'), live = { on: 1, acting: 1, res: 1 };
    const pit = window.SHL_PIT && window.SHL_PIT.tonight ? window.SHL_PIT.tonight() || [] : []; // 今晚下坑的鬥士不上牌桌（DEV-ARENA-c 公開的 pid 陣列）
    const L = Object.keys(P).map((k) => P[k]).filter((p) => p.town === 'duyin' && live[p.status] && N.ageOf(p) >= 18 && p !== boss && !(skip || []).includes(p.pid) && !pit.includes(p.pid));
    return N.pickable('casino_seat', L);
  }
  function newSeat(c, wd) {
    const k = c.bj.k++, u = (j) => K.wrnd('bj-seat', wd, k * 8 + j);
    let pid = 0;
    if (kindU(u(0)) === 'town') { const L = townList((c.bj.seats || []).map((s) => s && s[2])); if (L.length) pid = L[Math.floor(u(1) * L.length)].pid; }
    return [k, BJ.npcStack[0] + Math.floor(u(4) * (BJ.npcStack[1] - BJ.npcStack[0] + 1)), pid];
  }
  function kindU(x) { let acc = 0; for (const [k, w] of BJ.mix) { acc += w; if (x < acc) return k; } return BJ.mix[BJ.mix.length - 1][0]; }
  // 座位說明：打法、押注（照 k 重算）、稱呼
  function seatOf(s, wd) {
    if (!s) return null;
    const [k, , pid] = s, u = (j) => K.wrnd('bj-seat', wd, k * 8 + j), kind = pid ? 'town' : kindU(u(0)) === 'hs' ? 'hs' : 'road';
    const style = kind === 'hs' ? 'steady' : BJ.styles[Math.floor(u(2) * BJ.styles.length)];
    const bet = BJ.npcBet[0] + Math.floor(u(3) * (BJ.npcBet[1] - BJ.npcBet[0] + 1));
    const p = pid ? PPL()[pid] : null;
    const label = p ? NPX().callName(p) : kind === 'hs' ? STR.hs : STR.road[Math.floor(u(5) * STR.road.length)];
    return { k, pid, kind, style, bet, label, p, stack: s[1] };
  }
  function seatList(wd) { const c = X(); return (c.bj.seats || []).map((s) => seatOf(s, wd === undefined ? c.wd : wd)); }

  // ================= 一把牌 =================
  function view(c) {
    const h = c.bj.hand; if (!h) return null;
    const seats = h.seats.map((s) => seatOf(s, c.wd));
    return BJE.run(BJE.shuffle(deckSeed('bj:dy', c.wd, c.bj.n), BJ.decks), seats, h.bet, h.acts, BJ);
  }
  function guard() {
    if (!here() || S().dead || S().combat) return null;
    const w = why(); if (w) { K.log(w, 'bad'); K.emit(); return null; }
    return night();
  }
  function deal(bet) {
    const c = guard(); if (!c) return false;
    if (c.bj.hand && !c.bj.hand.done) return false;
    if (c.bj.n >= BJ.hands) { K.log(STR.full, 'bad'); K.emit(); return false; }
    bet = Math.round(+bet); if (!(bet >= BJ.bet[0] && bet <= betMax())) return false;
    const s = S(); if (s.silver < bet) { K.log(STR.noMoney, 'bad'); K.emit(); return false; }
    if (!c.bj.seats) c.bj.seats = [newSeat(c, c.wd), newSeat(c, c.wd), newSeat(c, c.wd)];
    s.silver -= bet; c.bj.n++; c.bj.hand = { bet, acts: '', seats: c.bj.seats.map((x) => x.slice()), done: false };
    K.log(tx(STR.dealtLog, { n: c.bj.n, bet }));
    meetSeats(c);
    TM.emit('shop.trade', { bid: BID, n: bet }); // 骰爺：當晚賭過一把算交易（7.1）
    K.passTime(BJ.mins / 60);
    const v = view(c); if (v.done) settle(c, v);
    K.commit(); return true;
  }
  function act(a) {
    const c = guard(); if (!c) return false;
    const h = c.bj.hand; if (!h || h.done) return false;
    const v0 = view(c); if (!v0.turn) return false;
    if (a === 'D') { if (v0.H[2].length !== 2) return false; if (S().silver < h.bet) { K.log(STR.noDouble, 'bad'); K.emit(); return false; } S().silver -= h.bet; }
    h.acts += a;
    const v = view(c); if (v.done) settle(c, v);
    K.commit(); return true;
  }
  function settle(c, v) {
    const s = S(), h = c.bj.hand, ret = v.ret[2], first = !c.bj.hand.done && c.bj.n === 1;
    h.done = true; s.silver = Math.round((s.silver + ret) * 100) / 100;
    c.net = Math.round((c.net + ret - v.stake[2]) * 100) / 100;
    if (v.dBJ) K.log(STR.dealerBJ);
    K.log(tx(STR.settleLog, { how: STR.res[v.how[2]], ret, net: (c.net > 0 ? '+' : '') + c.net }), ret > v.stake[2] ? 'good' : ret < v.stake[2] ? 'bad' : '');
    // 同桌的錢只是畫面數字；不夠下一注就起身，換下一位（k＋1）
    if (c.wd === wday()) [0, 1, 3].forEach((p, i) => {
      const seat = c.bj.seats[i]; if (!seat) return; seat[1] += v.ret[p] - v.stake[p];
      const o = seatOf(seat, c.wd); if (seat[1] >= o.bet) return;
      K.log(tx(STR.left, { name: o.label })); c.bj.seats[i] = newSeat(c, c.wd);
    });
    TM.emit('casino.bj', { n: c.bj.n, bet: h.bet, ret });
    if (first) chat(c);
    bigWin(c);
  }

  // 同桌的渡陰居民：每晚算一次見面（4.3）；坐過幾晚記著（an_seat）
  function meetSeats(c) {
    const N = NPX(); if (!N) return;
    c.bj.seats.forEach((s) => {
      const pid = s[2], p = pid && PPL()[pid]; if (!p || c.mt.includes(pid)) return;
      c.mt.push(pid); N._t.meetP(p); c.seen[pid] = (c.seen[pid] || 0) + 1;
      if (c.seen[pid] === 3) TM.emit('casino.seat3', { pid });
    });
    const ks = Object.keys(c.seen); if (ks.length > 20) delete c.seen[ks.sort((a, b) => c.seen[a] - c.seen[b])[0]];
  }
  // 熟識 ≥ 5 的同桌：每晚第一把結束時 30% 說一句鎮上的事（等於免費打聽一次）
  function chat(c) {
    const N = NPX(); if (!N || !N.rel || S().rumors.length >= D.RUMOR.max) return;
    const o = seatList().find((x) => x && x.p && N.rel(x.pid).fam >= BJ.chatMet); if (!o) return;
    if (K.wrnd('bj-chat', c.wd, 0) >= BJ.chatP) return;
    const r = K.newRumor(D.RUMOR.truth);
    K.log(tx(STR.chat, { name: o.label, text: r.text }));
    TM.emit('casino.seatRumor', { pid: o.pid });
  }
  // ================= 搖錢匣（第 5 節） =================
  const reels = (wd, n) => [0, 1, 2].map((r) => SLT.sym(SL.reel, K.wrnd('slot:dy', wd, n * 3 + r)));
  // 累積獎補算到「最近開過門的那一晚」（白天還沒開門，今晚不算）；每晚先 +3、再擲別人中。逐晚照順序，所以隔幾晚再來跟每晚都來一樣
  function potSync(c) {
    c = c || X(); const P = SL.pot, m = S().t % 1440, to = wday() - (m >= C.hours[0] || m < C.hours[1] ? 0 : 1);
    if (c.potWd < 0) c.potWd = to - 1;
    let hit = -1;
    for (let w = c.potWd + 1; w <= to; w++) { c.pot = Math.min(P.cap, c.pot + P.night); if (K.wrnd('slot-pot', w, 0) < P.other) { c.pot = P.base; hit = w; } }
    if (to > c.potWd) c.potWd = to;
    if (hit === wday() && S().loc === 'houxiang') K.log(STR.potOther); // 你在後巷時才聽見
    return c;
  }
  TM.on('bld.enter', (e) => { if (e && e.bid === BID) potSync(); });
  const symTxt = (r) => r.map((k) => STR.sym[k]).join('・');
  // 拉 times 次（1 或 10）：逐拉扣錢、n＋1、結算；開累積獎就停。最後一次 commit
  function pull(times) {
    const c = guard(); if (!c) return false;
    potSync(c);
    const s = S(), sl = c.slot; let k = 0, back = 0;
    for (let i = 0; i < (times === 10 ? 10 : 1); i++) {
      if (sl.n >= SL.pulls) { K.log(STR.slotFull, 'bad'); break; }
      if (s.silver < SL.cost) { K.log(STR.noMoney, 'bad'); break; }
      s.silver -= SL.cost; sl.n++; k++;
      c.pot = Math.min(SL.pot.cap, Math.round((c.pot + SL.pot.add) * 100) / 100);
      const r = reels(c.wd, sl.n), ret = SLT.pay(r, SL, c.pot), jp = SLT.jack(r);
      back += ret; s.silver = Math.round((s.silver + ret) * 100) / 100; c.net = Math.round((c.net + ret - SL.cost) * 100) / 100;
      TM.emit('casino.slot', { n: sl.n, syms: r, ret });
      if (times !== 10) K.log(tx(STR.pullLog, { n: sl.n, syms: symTxt(r), what: jp ? '' : ret ? tx(STR.back, { n: ret }) : STR.none, net: (c.net > 0 ? '+' : '') + c.net }), ret > SL.cost ? 'good' : '');
      if (jp) { c.pot = SL.pot.base; K.log(tx(STR.jackpot, { n: ret }), 'good'); TM.emit('casino.jackpot', { n: sl.n, ret }); bigWin(c, 'casino_pot'); break; }
      bigWin(c);
    }
    if (!k) { K.emit(); return false; }
    if (times === 10) K.log(tx(STR.pull10Log, { k, ret: back, net: (c.net > 0 ? '+' : '') + c.net }), back > k ? 'good' : '');
    TM.emit('shop.trade', { bid: BID, n: k }); // 骰爺：當晚賭過算交易（7.1）
    K.passTime(k * SL.mins / 60);
    K.commit(); return true;
  }

  // 大贏（7.1）：一晚淨贏 ≥ 150，或開累積獎（ev＝'casino_pot'，不看淨贏）：世間誌一行、骰爺熟識 +5、之後 3 日盯梢
  function bigWin(c, ev) {
    if (!ev && (c.net < WT.net || c.big === c.wd)) return;
    c.big = c.wd; c.watch = day() + WT.days;
    K.log(STR.big, 'bad');
    const N = NPX();
    if (N && N.ensure()) { const s = S(); s.world.chron.push({ day: day(), pid: null, name: K.fullName(), seat: null, ev: ev || 'casino_big', cause: null, by: null }); N._t.touch(); }
    const boss = N && N.holderOf('np_diye'); if (boss && N.relAdd) N.relAdd(boss.pid, 'fam', WT.fam, 'trade', { big: true });
  }

  // ================= 盯梢（7.1）：game.js travel() 的掛點，回 true＝接手 =================
  function travelHook(from, to) {
    const c = X(); if (c.watch < day() || !['duyin', 'houxiang'].includes(from) || to === 'duyin' || to === 'houxiang' || S().silver < WT.cash) return false;
    if (K.wrnd('casino-watch', day(), c.wn++) >= WT.p) return false;
    const n = Math.floor(S().silver * WT.toll);
    S().event = { id: 'casino', ext: 'casino', road: true, dest: to, result: null, dyn: { title: STR.watchTitle, text: STR.watchText,
      opts: [{ k: 'fight', label: STR.watchFight, note: STR.watchFightNote }, { k: 'pay', label: STR.watchPay, note: tx(STR.watchPayNote, { n }) }] } };
    S().scene = 'event';
    return true;
  }
  function choose(k, ev) {
    if (k === 'fight') { S().event = null; K.startCombat(WT.foes.slice(), { type: 'event', node: ev.dest, then: ev.dest }); return; }
    const n = Math.floor(S().silver * WT.toll); S().silver -= n; ev.result = tx(STR.watchPaid, { n }); ev.dyn.opts = []; K.log(ev.result, 'bad');
  }
  K.ext('casino', { choose, done: (ev) => K.arrive(ev.dest), combatEnd: (ctx) => K.arrive(ctx.then) });

  // 舊存檔：沒有 S.casino 的照預設補（X 的時候），這裡不另寫遷移
  return { C, X, night, why, open, betMax, deckSeed, seatOf, seatList, townList, view, deal, hit: () => act('H'), stand: () => act('S'), double: () => act('D'), travelHook, here, reels, potSync, pull };
})();
