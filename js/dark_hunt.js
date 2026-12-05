/* 《山海錄》山獵盟的暗路（DEV-DARK-d；依據 docs/specs/SPEC-DARK.md 4.3、5.3、第 6 節的馴獸棚與沼蠱草棚、7.2 的 live／track）
 * 這包的對象是獸：不新增對人的動作，活獸也不能放進鎮裡害人。
 *   1. 活捉：狩獵戰裡野獸命 ≤ 30%、身上有捕獸夾 → 戰鬥動作「活捉」（game.js 的 combat.acts 掛點，kind 'ext'）。耗夾子 ×1，那頭獸退出戰鬥，
 *      不算殺、不剝皮；打完得「籠中獸」（live_<敵人>，重 8、不能疊、一般店不收）。3 日內沒賣掉就咬破籠子跑了。不擲骰。
 *   2. 黑買主（資料在 js/route_hunt.js 的 buyers）：馴獸棚收籠中獸 36／54／160（2 頭／日、sell_live、盟規 sl_live 0.15）；
 *      寄魂鋪收異獸內丹 82（1 顆／日、aid_jiuyou、流向 core；被檢舉時山獵盟聲望 −3，不除名）；
 *      黑攤收獸跡（手上還沒做完的 sl_mark 差事，在黑攤的「動靜」裡賣：15 兩、1 張／日、sell_track、盟規 sl_poach 0.20、差事當場作廢不扣聲望）。
 *   3. 兩個新點的解開：馴獸棚＝獸巢事件選「助合獸門活捉」，或在黑攤成交 3 次以上（攤主說一句），或黑水聲望 ≥ 10；
 *      沼蠱草棚＝在沼民水寨竹樓打聽〈沼蠱師〉（請酒，照客棧傳聞價）。第一次在馴獸棚賣出時記合獸門的引薦旗標（S.dark.intro.heshou）。
 *   4. 流向帳的效果：live（獸徑的狩獵戰 min(0.3, 0.1 × 頭數) 換成「縫過的獸」＝赤鬃異豬的數值；縫過的獸不能活捉）、track（賣過獸跡的地點 3 日內狩獵戰 0.3 換成搶獵的匪 ×2；
 *      那裡的獸跡差事不出，在 js/route_hunt.js 的 markLocs）。
 *   5. 記仇（5.3）：被山獵盟除名後 30 日（js/dark.js 記 S.dark.grudge），進枯骨獸徑一帶 0.2 遇「山獵盟的獵手」（懸賞獵人的數值，先手、不加通緝）；
 *      殺了他，記仇 +15 日。記仇期間獵棚不收不賣、不能重新入盟（js/route.js expelWhy）。
 * 擲骰一律世界擲骰（K.wrnd 加 dark-* 標籤），不吃 S.rng。
 * 存檔：S.dark.cage [{ k, d }]（籠中獸是第幾日抓的，照最早抓的先跑）、S.dark.grudgeDay（記仇的遭遇一天最多擲一次）；其餘用 js/dark.js 的欄位。
 * 須在 js/dark.js 之後載入（要用黑市、動態事件、暗路引擎的接口）。
 */
'use strict';

(function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, DK = window.SHL_DARK, RT = window.SHL_ROUTE, BK = window.SHL_BLACK, DY = window.SHL_DYN;
  if (!G || !DK || !RT || !BK || !D.ROUTES.shanlie) return;
  const K = G._k, F = 'shanlie', HUT = 'liepeng_0', XS = 'xunshou_0';
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const S = () => K.S;
  const day = () => K.dayOf(S().t);

  // ================= 數字 =================
  const C = {
    LIVE: ['wolf', 'boar', 'redboar'],            // 能活捉的獸（有黑價的三種）
    HP: 0.3, CAGE_DAYS: 3, WT: 8,                 // 命 ≤ 30%；3 日沒賣就跑；籠子重 8
    TRACK: { days: 3, p: 0.3, foe: 'bandit', n: 2 },
    SEWN: { per: 0.1, cap: 0.3, at: ['kugu', 'sj02', 'sj05'], foe: 'redboar' }, // 枯骨獸徑、獸群東逃路、獸潮道口
    INTRO: { stall: 3, rep: 10 },
    CORE_REP: -3,
    GRUDGE_AT: ['kugu', 'sj02', 'sj05', 'liepeng'],
    FOE: 'sl_hunter',
  };
  const STR = {
    cap: { name: '活捉', desc: '用捕獸夾套住牠帶走（耗 1 個）：不算殺、不剝皮，打完得籠中獸。', notBeast: '這不是能活捉的獸。', hp: '牠還太有力氣：命要打到三成以下。', trap: '身上沒有捕獸夾。', sewn: '這頭是合獸門縫過的獸，馴獸棚不會再收。', done: '你把夾子套上{name}的腿，連拖帶捆塞進籠裡。' },
    item: '用粗木籠關著的活獸。合獸門的馴獸棚收；一般店不收。3 日內沒賣掉，牠會咬破籠子跑掉。',
    escaped: '籠子裡的{name}咬斷了木條，跑了。',
    sewn: '縫過的獸', sewnFirst: '獸徑上那頭豬，背上有一道粗線縫過的疤。',
    track: '搶獵的匪', trackFirst: '你賣出去的獸跡上蹲著斷路幫的人：他們也在等這頭獸。',
    trackBtn: '賣獸跡・{name}（{loc}）', trackNote: '{p} 兩・輕惡・差事作廢', trackDone: '攤主把你畫的獸跡收進袖子，丟過來 {p} 兩：「這地方我們的人會去。」（獸跡差事作廢）',
    trackFull: '攤主擺擺手：「獸跡一天一張就夠了。」',
    gumuBtn: '打聽〈沼蠱師〉', gumuNote: '請酒 {n} 兩', gumuNo: '銀兩不足，請不起酒。',
    gumuDone: '寨主的女兒壓低聲音：「沼子邊那座草棚，住著戴手套的人。毒藤、蛭腺，他們什麼都收。別跟他們握手。」（沼蠱草棚那邊有人替你引薦過了）',
    introHes: '合獸門的人記住了你：「枯骨獸徑底下有座木柵，帶活的來，報我的名字。」（馴獸棚那邊有人替你引薦過了）',
    introStall: '黑攤攤主多看了你一眼：「手腳利索。獸徑底下有座馴獸棚，帶活的去，他們出價比我高。就說是我讓你去的。」（馴獸棚那邊有人替你引薦過了）',
    introRep: '黑水的牙郎順口提了一句：獸徑底下的馴獸棚收活獸，他替你打過招呼了。（馴獸棚那邊有人替你引薦過了）',
    coreEye: '有人把你往寄魂鋪送內丹的事傳回了獵棚。山獵盟聲望 {n}。',
    grudge: '林子裡一支箭擦著你的耳朵釘進樹幹。是山獵盟的獵手：「盟裡記著你。」',
    grudgeKill: '你殺了山獵盟的獵手。這筆仇，盟裡又記長了 15 日。',
    hutBan: '獵頭把帳本一合：「盟裡記著你的仇，這裡不跟你做買賣。」',
  };
  D.DARK_HUNT = { C, STR };

  // ================= 物品與敵人 =================
  C.LIVE.forEach((id) => { const E = D.ENEMIES[id]; D.ITEMS['live_' + id] = { name: '籠中獸・' + E.name, g: '籠', ic: E.ic || id, wt: C.WT, stack: 1, type: 'goods', desc: STR.item }; });
  // 山獵盟的獵手：懸賞獵人的數值，沒有王法身分（打贏、殺了都不加通緝，也不算殺賞金獵人）
  if (D.ENEMIES.hunter && !D.ENEMIES[C.FOE]) { D.ENEMIES[C.FOE] = Object.assign({}, D.ENEMIES.hunter, { name: '山獵盟的獵手' }); delete D.ENEMIES[C.FOE].law; }

  const X = (w) => DK.X(w);
  const graceOf = () => { const g = X().grudge[F]; return g >= day() ? g : -1; };
  const TRK = D.ROUTES[F].buyers.mark[0]; // 獸跡的買主（不帶 at，不進登記表；收量、黑價、善惡照引擎算）

  // ================= 1. 活捉（戰鬥動作） =================
  function capWhy(e) {
    const c = S().combat;
    if (!c || !c.ctx || c.ctx.type !== 'hunt' || !e || e.hp <= 0 || !C.LIVE.includes(e.id)) return STR.cap.notBeast;
    if (e.sewn) return STR.cap.sewn;                     // 擋「賣活獸 → 縫過的獸變多 → 活捉赤鬃異豬 160」的迴圈
    if (e.hp > e.max * C.HP) return STR.cap.hp;
    if (K.countItem('trap') < 1) return STR.cap.trap;
    return '';
  }
  function capture(e) {
    if (capWhy(e)) return;
    K.removeItem('trap', 1);
    e.hp = 0; e.caught = true; e.stag = 0;
    K.log(tx(STR.cap.done, { name: e.name }), 'good');
  }
  TM.on('combat.acts', (o) => {
    const c = o.c; if (!c.ctx || c.ctx.type !== 'hunt' || !c.enemies.some((e) => e.hp > 0 && C.LIVE.includes(e.id))) return;
    const t = c.enemies[c.target] && c.enemies[c.target].hp > 0 ? c.enemies[c.target] : c.enemies.find((e) => e.hp > 0), why = capWhy(t);
    o.A.push({ id: 'sl_cap', kind: 'ext', name: STR.cap.name, ic: 'trap', g: '捉', n: K.countItem('trap'), disabled: !!why, desc: why || STR.cap.desc, run: capture });
  });
  TM.on('combat.win', (e) => {
    (e.enemies || []).forEach((en) => {
      if (en.caught) { const k = 'live_' + en.id; e.gains.push({ k, n: 1 }); (X(true).cage = X(true).cage || []).push({ k, d: day() }); }
      if (en.id === C.FOE && en.hp <= 0 && !en.caught) { const x = X(true); x.grudge[F] = Math.max(x.grudge[F] || 0, day()) + D.DARK.GRUDGE.killAdd; K.log(STR.grudgeKill, 'bad'); }
    });
  });
  // 籠中獸 3 日沒賣掉就跑了：籠子分不出誰是誰，先賣掉、丟掉的照最早抓的算
  function cageAll(k) { const s = S(); return s.pack.concat((s.ground && s.ground.items) || []).filter((it) => it && it.k === k); }
  TM.on('time.newDay', (e) => {
    const s = S(), x = s && s.dark; if (!x || !x.cage || !x.cage.length) return;
    const keep = [];
    C.LIVE.forEach((id) => {
      const k = 'live_' + id, recs = x.cage.filter((r) => r.k === k).sort((a, b) => a.d - b.d);
      while (recs.length > cageAll(k).length) recs.shift();
      recs.forEach((r) => {
        if (e.day - r.d < C.CAGE_DAYS) return keep.push(r);
        const i = s.pack.findIndex((it) => it && it.k === k);
        if (i >= 0) s.pack[i] = null; else { const g = s.ground.items, j = g.findIndex((it) => it && it.k === k); if (j >= 0) g.splice(j, 1); }
        K.log(tx(STR.escaped, { name: D.ENEMIES[id].name }), 'bad');
      });
    });
    x.cage = keep;
  });

  // ================= 2. 寄魂鋪的內丹：被檢舉扣聲望（sl_core 不是盟規，不除名） =================
  TM.on('route.rule', (e) => { if (e.f === F && e.id === 'sl_core' && !e.expelled) { RT.gainRep(F, C.CORE_REP); K.log(tx(STR.coreEye, { n: C.CORE_REP }), 'bad'); } });

  // ================= 3. 解開兩個新點 =================
  function openXs(line) { const s = S(); if (!s || s.known.xunshou) return false; s.known.xunshou = true; K.log(line, 'good'); return true; }
  const repOk = () => BK.X().rep >= C.INTRO.rep;
  G.onEvent((id, e) => { if (id === 'dyn.ev.end' && e && e.result === 'catch') openXs(STR.introHes); });
  TM.on('shop.trade', (e) => {
    const s = S(); if (!s) return;
    if (e.bid === 'heitan_0' && s.black && BK.X().stats.stall >= C.INTRO.stall) openXs(STR.introStall);
    if (s.black && repOk()) openXs(STR.introRep);
    if (e.bid === XS && s.dark && s.dark.cap['xunshou:live']) s.dark.intro.heshou = true; // 第一次賣出活獸：合獸門的引薦旗標（給 SPEC-EVIL）
  });
  TM.on('time.newDay', () => { const s = S(); if (s && s.black && repOk()) openXs(STR.introRep); });

  // 動靜：沼民水寨竹樓打聽〈沼蠱師〉；黑攤賣獸跡
  function sellTrack(j) {
    const b = TRK, s = S();
    if (DK.capLeft(b) < 1) { K.log(STR.trackFull, 'bad'); return STR.trackFull; }
    const p = DK.price(b, { k: 'track', n: 1 }), loc = j.loc;
    s.jobs = s.jobs.filter((x) => x !== j);                      // 差事當場作廢，不扣聲望
    s.silver += p;
    X(true).flow.track[loc] = day() + C.TRACK.days - 1;
    DK.sold(b, { k: 'track', n: 1 }, 1);                        // 輕惡 sell_track、同行檢舉 0.20（sl_poach）、收量
    const t = tx(STR.trackDone, { p }); K.log(t, 'bad'); return t;
  }
  if (DY && DY.bldActs) DY.bldActs.push((bid) => {
    const s = S(), out = [];
    if (bid === 'fz06_1' && !s.known.gucao) {
      const n = D.RUMOR.cost;
      out.push({ k: 'dk_gumu', label: STR.gumuBtn, note: tx(STR.gumuNote, { n }), off: s.silver < n, run: () => {
        if (s.silver < n) return STR.gumuNo;
        s.silver -= n; K.passTime(0.5, { fat: 0 }); s.known.gucao = true; X(true).intro.gumu = true;
        K.log(STR.gumuDone, 'good'); return STR.gumuDone;
      } });
    }
    if (bid === 'heitan_0' && RT.rankOf(F) >= 0) {
      const b = TRK, p = DK.price(b, { k: 'track', n: 1 });
      RT.myJobs(F).filter((j) => j.kind === 'sl_mark' && !j.killed).forEach((j) => out.push({
        k: 'dk_track:' + j.id, label: tx(STR.trackBtn, { name: D.ENEMIES[j.enemy].name, loc: D.NODES[j.loc].name }), note: tx(STR.trackNote, { p }), off: DK.capLeft(b) < 1, run: () => sellTrack(j) }));
    }
    return out;
  });

  // ================= 4. 流向帳：狩獵戰換敵人（combat.start） =================
  function swap(e, id, name) {
    const E = D.ENEMIES[id], k = E.pat[0];
    Object.assign(e, { id, name, g: E.g, hp: E.hp, max: E.hp, spd: E.spd, armor: E.armor || 0, pi: 1, intent: { k, range: k === 'guard' || k === 'charge' ? null : E.dmg.slice() } });
  }
  TM.on('combat.start', (ev) => {
    const ctx = ev.ctx, s = S(); if (!ctx || ctx.type !== 'hunt' || !ctx.node || !s.dark) return;
    const node = ctx.node, d = day(), u = s.t % 1440, en = ev.enemies;
    if (s.dark.flow.track[node] >= d && K.wrnd('dark-track:' + node, d, u) < C.TRACK.p) {
      en.forEach((e) => swap(e, C.TRACK.foe, STR.track));
      while (en.length < C.TRACK.n) en.push(Object.assign({}, en[0], { idx: en.length, intent: Object.assign({}, en[0].intent) }));
      DK.first('track', STR.trackFirst);
      return;
    }
    const n = DK.n('live');
    if (n > 0 && C.SEWN.at.includes(node) && K.wrnd('dark-sewn:' + node, d, u) < Math.min(C.SEWN.cap, C.SEWN.per * n)) {
      en.forEach((e) => { if (D.ENEMIES[e.id].beast) { swap(e, C.SEWN.foe, STR.sewn); e.sewn = true; } });
      DK.first('live', STR.sewnFirst);
    }
  });

  // ================= 5. 記仇：進獸徑一帶遇獵手；獵棚不收不賣 =================
  const arrive0 = BK.arrive;
  BK.arrive = (id) => {
    if (arrive0(id)) return true;
    const s = S(); if (!C.GRUDGE_AT.includes(id) || graceOf() < 0 || s.combat || s.dark.grudgeDay === day()) return false;
    if (K.wrnd('dark-grudge:' + id, day(), s.t % 1440) >= D.DARK.GRUDGE.p) return false;
    s.dark.grudgeDay = day(); K.log(STR.grudge, 'bad');
    K.startCombat([C.FOE], { type: 'event', node: id, then: id }, { ambush: true }); // 先手；旅途事件的戰鬥沒有說服
    return true;
  };
  const hutBan = () => S().townTab === HUT && RT.rankOf(F) < 0 && graceOf() >= 0;
  const noSale0 = BK.noSale, before0 = BK.beforeSell;
  BK.noSale = () => noSale0() || (hutBan() ? (K.log(STR.hutBan, 'bad'), true) : false);
  BK.beforeSell = (it, b) => (hutBan() ? (K.log(STR.hutBan, 'bad'), 'emit') : before0(it, b));

  window.SHL_DARK_HUNT = { C, STR, capWhy, capture, sellTrack, openXs, swap };
})();
