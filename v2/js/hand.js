'use strict';
/* V2-I 下手：扒竊、威嚇、動手、下藥、打倒之後，以及扒竊、潛行、開鎖的機率。
   算式照舊版 js/black.js stealP、steal，js/hand.js threatP、drugP、menu、downMenu、choose；
   舊版「有沒有人在場」的機率換成真的目擊者（witnesses() 的視線），跟人有關的係數（身法、偷竊熟練度、性情、黑夜、睡著）照舊。 */

// 舊版常數。black_data.js 要先有 LAW、hand_data.js 會把麻布袋加進物品與店（第一版不做擄人），兩個檔都沒載入，用到的數字照抄
const STEAL = { a: 0.3, kShen: 0.03, kTou: 0.006, lo: 0.05, hi: 0.85, drug: 0.35, drugDetect: 0.5 };   // black_data.js STEAL
const HAND = {   // hand_data.js D.HAND
  THREAT: { a: 0.35, kKou: 0.05, kShuo: 0.008, lo: 0.05, hi: 0.95 },
  DRUG: { a: 0.45, kShen: 0.03, kTou: 0.004, asleep: 0.20, lo: 0.10, hi: 0.90, seeYou: 0.5 },
  ROB_ITEM: 0.3, WAKE: { drug: 4, knock: 2 }, HURT_DAYS: 3
};
const DETECT = { ok: 0.3, night: 0.7 };   // law_data.js P_DETECT 的 STEAL_OK_MULT（得手）、NIGHT_MULT（黑夜）
const INFORMER = 0.25;                    // black_data.js INFORMER：在灰窯鎮賣贓被拒時，有人去報官
const FIGHT_DOWN = 30;                    // 第二版自訂：打倒後躺多久（分鐘），走開之後他會自己爬起來
// 字照 hand_data.js D.HAND_STR、black_data.js D.BLACK_STR、folk_data.js FOLK.STR
const HS = {
  threat: '威嚇', threatNote: '交出錢來', fight: '動手', fightNote: '打一場', drug: '下藥', drugNote: '蒙汗藥 ×1', drugNone: '沒有蒙汗藥', leave: '算了',
  gave: '{name}把錢交了出來：{n} 兩{item}。', item: '、{what}',
  threatFail: '{name}不吃這一套，拔腿要喊。', drugFail: '{name}察覺水裡不對，大喊起來！',
  drugOk: '{name}喝下了水，晃了兩下，倒了。', knocked: '{name}倒在地上，不省人事。',
  downTitle: '打倒了・{name}', downText: '{name}躺在地上，起不來了。',
  search: '搜身', searchNote: '拿走錢財，放他走', knock: '打昏', knockNote: '昏 2 小時', kill: '殺', killNote: '殺良・重罪', walk: '走開', walkNote: '讓他躺著',
  searched: '你從{name}身上搜出 {n} 兩{item}。', walked: '你走開了。',
  stole: '你順手摸走了{what}。', stoleFail: '手伸出去，被人一把抓住！', done: '今天對他下過手了',
  informer: '店裡有個人多看了你兩眼，轉身出去了。（有人報了官）', kid: '他還小。'
};
const tx = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));

// 蒙汗藥：舊版是秘方 r_mh（craft_data.js，鬼面蕈 ×2、酒引）煉出來的成品，不在物品表裡。價值取後巷黑水盟的收價 34 兩（route_heal.js）
// shortcut: 重量照 0 算、圖示用舊版「迷・酒」成品圖；第一版沒有煉藥，也沒有地方買，要等煉藥或黑市搬過來才拿得到
ITEMS.r_mh = { n: '蒙汗藥', t: 'drug', v: 34, w: 0, ic: 'cf_jiu_mi' };

const isKid = (e) => e.k === 'npc' && DEF[e.def].job === 'kid';
const stealDay = () => SHL_TIME.wdayOf(S.t);   // 每人每天一次，跟背包同一天（05:00 起算）

/* ---------- 機率 ---------- */
// 舊版 stealP：0.3＋身法、偷竊熟練度；睡著照舊版「下藥再偷」+0.35（上限 0.95）
function stealP(sleeping) {
  const p = clamp(STEAL.a + STEAL.kShen * (attrVal('shen') - 10) + STEAL.kTou * profLv('tou'), STEAL.lo, STEAL.hi);
  return sleeping ? Math.min(0.95, p + STEAL.drug) : p;
}
// 對這個人下手的得手率（%）：再乘他的性情係數，上限 FOLK.P_CAP
function stealChance(e) { return Math.round(Math.min(SHL_DATA.FOLK.P_CAP, stealP(e.st === 's') * folkMul(e, 'p')) * 100); }
// shortcut: 舊版城鎮沒有門鎖（只有地城寶箱看膂力），這裡借扒竊的 stealP 再扣鎖的等級；要照規格另訂時改這一行
function lockChance(L) { return Math.round(clamp(stealP(false) + 0.3 - L * 0.15, 0.05, 0.95) * 100); }
function threatP() { const T = HAND.THREAT; return clamp(T.a + T.kKou * (attrVal('kou') - 10) + T.kShuo * profLv('shuo'), T.lo, T.hi); }
// shortcut: 舊版熟人（交情 ≥5）+0.25 沒搬，第二版的個人交情歸 V2-J，定案後再接
function drugP(e) { const R = HAND.DRUG; return clamp(R.a + R.kShen * (attrVal('shen') - 10) + R.kTou * profLv('tou') + (e.st === 's' ? R.asleep : 0), R.lo, R.hi); }

/* ---------- 誰看見 ---------- */
// 看得到你的人各自擲一次：舊版 pDetect 的得手 ×0.3、黑夜 ×0.7、對方睡著或被下藥 ×0.5，乘看的人的性情 d；影行藥水是第二版的 ×0.5
function spotted(o) {
  o = o || {}; const f = (o.loud ? 1 : DETECT.ok) * (isNight() ? DETECT.night : 1) * (o.drug ? STEAL.drugDetect : 1) * (P.shadow > 0 ? 0.5 : 1);
  // 看見＝會報官：舊版偷竊的發現率是 P_DETECT × STEAL_OK_MULT 一次擲；原本這裡擲 0.3、law.js 再擲一次報不報，看見了卻有四成「裝作沒看見」
  return witnesses().filter((w) => w !== o.victim && rnd() < f * folkMul(w, 'd') * (jurHere() === 'wang' ? reportP(w) * favorCover() : 1) && (w._saw = S.t));   // _saw：law.js 不再擲第二次；鎮外沒人可報，看見照舊
}
// 翻別人屋裡的箱櫃：同一屋裡睡著的人各自擲一次會不會被吵醒（同上的 0.3 × 0.7，乘性情 d）；醒了又看得到你的算看見
function wakeRoll(z) {
  const out = [];
  for (const e of S.ents) {
    if (e.dead || e.k !== 'npc' || e.st !== 's' || e.ko > S.t || BIN[K(e.x, e.y)] !== z) continue;
    if (rnd() >= DETECT.ok * DETECT.night * (P.shadow > 0 ? 0.5 : 1) * folkMul(e, 'd')) continue;
    e.st = 'n'; e.awake = S.t + 120; UI.emote(e, '!'); log(`${eName(e)}被吵醒了。`, 'bad');
    if (mdist(e, P) <= 9 && los(e.x, e.y, P.x, P.y)) out.push(e);
  }
  return out;
}
const sleepersIn = (z) => S.ents.some((e) => !e.dead && e.k === 'npc' && e.st === 's' && !(e.ko > S.t) && BIN[K(e.x, e.y)] === z);

/* ---------- 扒竊（舊版 steal：每人每天一次，一次拿一列） ---------- */
// go：跑條跑完（act.js actRing）才真的伸手
function stealAttempt(e, idx, go) {
  if (e.stoleDay === stealDay()) { log(HS.done + '。'); return 'done'; }
  if (!go) return actRing(2, '扒竊', () => stealAttempt(e, idx, 1), { crime: 1 });
  e.stoleDay = stealDay();
  const it = idx < 0 ? null : e.inv[idx], sleeping = e.st === 's', val = it ? ITEMS[it.id].v * it.n : e.gold; let res;
  if (rnd() * 100 < stealChance(e)) {
    let what;
    if (it) { e.inv.splice(idx, 1); addItem(it.id, it.n, it.st || 1); noteTake(e, it.id, it.n); what = ITEMS[it.id].n + (it.n > 1 ? ' ×' + it.n : ''); }
    else { e.gold = 0; P.gold += val; noteTake(e, 'gold', val); what = `一個錢袋（${val} 兩）`; }
    S.stats.stolen += val; gainProf('tou', 5, 20); log(tx(HS.stole, { what }), 'crime');
    // 他本人沒察覺，所以不傳 victim（crime 會把醒著的受害人算成目擊者）；沒人看見也照樣叫，DEED_HOOKS 才聽得到
    crime('steal', { value: val, seenBy: spotted({ drug: sleeping, victim: e }) });
    res = 'ok';
  } else {
    // 舊版失手一定被發現；睡著的人照「下藥再偷」的發現率 ×0.5（乘性情）才會醒
    const woke = !sleeping || rnd() < STEAL.drugDetect * folkMul(e, 'd'), seen = spotted({ loud: 1, drug: sleeping, victim: e });
    if (!woke) { log('手伸到一半，他翻了個身。你縮回了手，他沒有醒。'); crime('steal', { value: val, seenBy: seen }); res = 'fail'; }
    else {
      if (sleeping) { e.st = 'n'; e.awake = S.t + 120; }
      log(HS.stoleFail, 'bad');
      if (e.k === 'ani') { e.st = 'f'; e.anger = 15; log(`${eName(e)}大聲叫了起來！`, 'bad'); crime('steal', { value: val, seenBy: seen }); }
      else {
        const d = DEF[e.def];   // 苦主記仇在 favor.js（DEED_HOOKS）
        if (d.guard || d.brave) { e.st = 'h'; e.anger = 40; } else { e.st = 'f'; e.anger = 30; }
        crime('steal', { victim: e, value: val, seenBy: seen.concat([e]) });
      }
      res = 'caught';
    }
  }
  endTurn(); return res;
}

/* ---------- 威嚇、下藥 ---------- */
function rob(e) {   // 舊版 loot：錢財，三成機率再一件；第二版拿的是他身上真的錢與背包的一列
  const n = e.gold; e.gold = 0; P.gold += n; noteTake(e, 'gold', n); let item = '', val = n;
  if (e.inv.length && rnd() < HAND.ROB_ITEM) { const it = e.inv.shift(); addItem(it.id, it.n, it.st || 1); noteTake(e, it.id, it.n); val += ITEMS[it.id].v * it.n; item = tx(HS.item, { what: ITEMS[it.id].n + (it.n > 1 ? ' ×' + it.n : '') }); }
  e.hurt = day() + HAND.HURT_DAYS; S.stats.stolen += val;
  return { n, item, val };
}
// 回傳要顯示的一句話；ok 表示對方把錢交出來了
function threaten(e) {
  if (rnd() < threatP()) {
    const g = rob(e), t = tx(HS.gave, { name: eName(e), n: g.n, item: g.item });
    log(t, 'crime'); crime('rob', { victim: e, value: g.val }); endTurn();
    return { ok: 1, t };
  }
  const t = tx(HS.threatFail, { name: eName(e) }); log(t, 'bad'); endTurn();
  return { ok: 0, t };
}
function drugIt(e, go) {
  const i = P.inv.findIndex((x) => x.id === 'r_mh'); if (i < 0) return false;
  if (!go) return actRing(10, HS.drug, () => drugIt(e, 1), { crime: 1, still: 1 });
  removeItem(i, 1);
  if (rnd() < drugP(e)) { log(tx(HS.drugOk, { name: eName(e) }), 'crime'); knockDown(e, 'drug', rnd() < HAND.DRUG.seeYou); endTurn(); return true; }
  if (e.st === 's') { e.st = 'n'; e.awake = S.t + 120; }
  log(tx(HS.drugFail, { name: eName(e) }), 'bad');
  crime('drug_spiked', { victim: e }); endTurn(); return false;
}

/* ---------- 動手、打倒之後 ---------- */
// 打到 0 的鎮民先倒下（差役照舊打死）；倒著再打就是殺
const downable = (e) => e.k === 'npc' && !DEF[e.def].guard && !(e.ko > S.t);
function knockDown(e, how, knew) {
  const mins = how === 'drug' ? HAND.WAKE.drug * 60 : how === 'knock' ? HAND.WAKE.knock * 60 : FIGHT_DOWN;
  e.hp = Math.max(1, e.hp); e.st = 's'; e.anger = 0; e._path = null; e.ko = S.t + mins;
  e.down = { how, knew: knew ? 1 : 0, fought: how === 'fight' || (e.down && e.down.fought) ? 1 : 0 };
  e.hurt = day() + HAND.HURT_DAYS;
  UI.down(e);
}
function searchDown(e, go) {
  if (!go) return actRing(10, HS.search, () => searchDown(e, 1), { crime: 1, still: 1 });
  const g = { n: e.gold, items: e.inv.slice() };
  P.gold += e.gold; noteTake(e, 'gold', e.gold); e.gold = 0;
  for (const it of g.items) { addItem(it.id, it.n, it.st || 1); noteTake(e, it.id, it.n); }
  e.inv = [];
  const val = g.n + g.items.reduce((s, it) => s + ITEMS[it.id].v * it.n, 0), what = g.items.map((it) => ITEMS[it.id].n + (it.n > 1 ? ' ×' + it.n : '')).join('、');
  S.stats.stolen += val;
  const t = tx(HS.searched, { name: eName(e), n: g.n, item: what ? tx(HS.item, { what }) : '' }); log(t, 'crime');
  // 舊版 choose('search')：打過的算傷人（第二版第一拳就記了，不重記）；被迷倒的算搶，他看見你的臉才算他本人看見
  if (!e.down.fought) crime('rob', { value: val, seenBy: spotted({ drug: 1 }).concat(e.down.knew ? [e] : []) });
  endTurn(); return t;
}
function knockOut(e) { e.down.how = 'knock'; e.down.knew = 1; e.ko = S.t + HAND.WAKE.knock * 60; log(tx(HS.knocked, { name: eName(e) }), 'crime'); endTurn(); }
function killDown(e) { gainProf(weaponType(), 4, e.lvl); killEnt(e, P); endTurn(); }

/* ---------- 打倒之後：他身上冒出按鈕（act.js headOpen） ---------- */
function downPanel(e) {
  const dn = e.down || {}, text = dn.how === 'fight' ? HS.downText : dn.how === 'drug' ? HS.drugOk : HS.knocked;
  closePanel();
  headOpen({ kind: 'ent', e, crime: 1, line: tx(text, { name: eName(e) }) + (dn.knew ? '他看見了你的臉。' : '他沒看清你是誰。'),
    rows() {
      const o = [{ act: 'search', label: HS.search, extra: HS.searchNote, cls: 'crime' }];
      if ((e.down || {}).how === 'fight') o.push({ act: 'knock', label: HS.knock, extra: HS.knockNote, cls: 'crime' });
      o.push({ act: 'kill', label: HS.kill, extra: HS.killNote, cls: 'danger' }, { act: 'walk', label: HS.walk, extra: HS.walkNote });
      return [o];
    },
    on: {
      search() { searchPanel(e); },   // 先看他身上有什麼（panels.js），按「搜身」才跑條
      knock() { knockOut(e); this.line = lastLog(); },
      kill() { headClose(); killDown(e); },
      walk() { headClose(); log(HS.walked); }
    } });
}
UI.down = downPanel;
