/* num-shl-steal-decay：tools/audit_agent.js 的複本（策略層改動只有兩處，標 HARNESS）：
 *   1) HERB_SELL 加 'ye_cai'（野菜，回春藥鋪收 herb 類）；環境變数 AGENT_SELL_ALL=1 時再加 CRAFT2 其他草（mint、mush_stone、red_zhi、ginger）作敏感度。
 *   2) require 改指 tools/audit_lib.js（載入清單照 tools，不改）。
 * 以下為原說明。
 * 《山海錄》數值抽查 1129：扮演玩家的驅動層（只呼叫遊戲對外的 API，跟按按鈕等價；不改任何遊戲狀態的規則）
 * 用法：const P = require('./audit_agent'); const p = new P.Player(seed, opts); p.run(strategy, days);
 * 策略（樸素、可重現；策略自己的隨機用另一條以種子決定的亂數，不吃 S.rng 以外的東西）：
 *   town   住鎮上：白天接委託、到野徑岔口與青霧藥林採集，傍晚回灰窯，喝湯、住客棧
 *   wild   露宿派：白天往外採集（岔口→藥林→獸徑），17:00 收工，21:00 前回得了鎮就回，不然就地露宿（自己撿柴、帶火折子）
 *   naive  不規劃：每天隨機挑一個野外地點，餓了才吃（飽食 < 30）、冷了才想生火（發冷後才去買火折子），收工一半機率露宿
 *   xiong  兇名：善惡固定在兇名段；店家不留不賣（照 law.js 的規則），只能靠天星的店與野外過活
 * opts：{ xiong:true（開局把善惡設成兇名）, karma:-150, prepTyphoon:true（看前兆進城、存糧）, noTyphoonPrep:true, westBase:true（紅霧題：在西側活動） }
 */
'use strict';
const A = require('../../../tools/audit_lib'); // HARNESS 2

function mulberry(seed) { let s = seed >>> 0; return () => { let t = (s = (s + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const FOODS = [['ration', 35], ['bread', 20], ['soup_qh', 10], ['tea', 5], ['meat_raw_never', 0]].filter((x) => x[1] > 0);
const HERB_SELL = ['herb_zx', 'leaf_qx', 'vine_du', 'blood_moss', 'leech_gland'].concat(process.env.AGENT_NO_YECAI ? [] : ['ye_cai']).concat(process.env.AGENT_SELL_ALL ? ['mint', 'mush_stone', 'red_zhi', 'ginger'] : []); // HARNESS 1
const OTHER_SELL = ['hide', 'hide_fine', 'meat', 'ore_fe', 'ore_cu', 'ore_xs', 'bog_iron', 'dogtag', 'beast_core', 'wood_wet'];
const TOWN_BLD = { huiyao: { inn: 'hy_inn', market: 'hy_market', apoth: 'hy_apoth', board: 'hy_board', smith: 'hy_smith' }, duyin: { inn: 'dy_inn', market: 'dy_market', apoth: 'dy_apoth', board: 'dy_board', smith: 'dy_smith' } };

class Player {
  constructor(seed, opts) {
    this.seed = seed; this.o = opts || {};
    const { W, G } = this.o.W ? { W: this.o.W, G: this.o.W.SHL } : A.fresh(seed); // opts.W：在瀏覽器頁面裡直接用頁面的 window（交叉驗證用）
    this.W = W; this.G = G; this.D = W.SHL_DATA; this.TM = W.SHL_TIME; this.LAW = W.SHL_LAW;
    this.r = mulberry(seed ^ 0x5eed1129);
    this.rec = { seed, spend: {}, income: {}, silverByDay: [], nights: { inn: 0, campFire: 0, campNoFire: 0, street: 0 }, woodUsed: 0, woodBought: 0, maxCold: 0, coldDays: 0, events: [],
      law: { pick: 0, pickN: 0, maxW: 0, tierUp: 0, karmaMin: 0, checks: 0 }, minHp: 999, corrupt: [], firstWinterCold: 0, fights: 0, retreats: 0, broke: 0, refused: 0, fireBlocked: 0, stoveDay: null, typhoon: [] };
    this.coldFlag = false;
    if (this.o.trace) { const L = this.S.log, full = (this.full = []); L.push = function (x) { full.push(x); return Array.prototype.push.call(this, x); }; }
    if (this.o.xiong) this.setKarma(this.o.karma === undefined ? -150 : this.o.karma);
    // 監聽：扒手與通緝升檔
    this.TM.on('pickpocket_victim', (e) => { this.rec.law.pick++; this.rec.law.pickN += e.n; });
    this.TM.on('law.tier', (e) => { if (e.to > e.from) this.rec.law.tierUp++; });
  }
  get S() { return this.G.state; }
  setKarma(k) { const kr = this.S.karma; kr.k = k; kr.minK = Math.min(kr.minK, k); kr.tier = k >= 100 ? 'yi' : k >= 30 ? 'good' : k >= -29 ? 'normal' : k >= -99 ? 'bad' : 'xiong'; }
  hour() { return (this.S.t % 1440) / 60; }
  day() { return Math.floor(this.S.t / 1440) + 1; }
  season() { return this.TM.seasonOf(this.S.t); }
  ev() { return this.G.wxEventAt(); }
  tag(bucket, k, n) { const b = this.rec[bucket]; b[k] = (b[k] || 0) + n; }
  dead() { return !!this.S.dead; }
  watch() {
    const S = this.S; if (!S) return;
    if ((S.cold || 0) >= 90 && this.rec.lastC90 !== this.day()) { this.rec.lastC90 = this.day(); const e = this.G.wxEventAt(); (this.rec.c90 = this.rec.c90 || []).push({ d: this.day(), h: Math.round(this.hour() * 10) / 10, wx: this.G.weatherAt(), wind: this.G.windAt().level, ev: e && e.phase === 'strike' ? e.kind : '', loc: S.loc, scene: S.scene, hp: S.hp }); }
    this.rec.maxCold = Math.max(this.rec.maxCold, S.cold || 0);
    this.rec.minHp = Math.min(this.rec.minHp, S.hp);
    const w = S.wanted || {}; Object.keys(w).forEach((j) => { this.rec.law.maxW = Math.max(this.rec.law.maxW, w[j].w || 0); });
    if (S.karma) this.rec.law.karmaMin = Math.min(this.rec.law.karmaMin, S.karma.k);
    if (this.o.xiong && S.karma && S.karma.k > -100) this.setKarma(this.o.karma === undefined ? -150 : this.o.karma); // 兇名段維持不變（不量洗白）
  }

  // ---------- 事件、戰鬥、戰利品：一律收尾到可以自由行動 ----------
  settle() {
    const G = this.G;
    for (let guard = 0; guard < 400; guard++) {
      const S = this.S; if (!S || S.dead) return;
      this.watch();
      if (S.scene === 'event') {
        const ev = S.event; if (!ev) { G.enterHere(); continue; }
        if (ev.result) { G.eventDone(); continue; }
        if (ev.law) { this.rec.law.checks++; const ops = (ev.dyn && ev.dyn.opts) || []; const pref = ['c_accept', 'g_fine', 'g_leave', 'h_surr', 'a_flee', 'a_fight']; const k = (pref.find((p) => ops.some((o) => o.k === p)) || (ops[0] && ops[0].k)); if (!k) { G.eventDone(); continue; } G.eventChoose(k); continue; }
        const pickE = { herbs: 'leave', bandit: S.silver >= 30 ? 'pay' : 'fight', tracks: 'detour', stele: 'leave', mine: 'leave', rumor: 'leave' }[ev.id] || 'leave';
        this.rec.events.push(ev.id);
        G.eventChoose(pickE); continue;
      }
      if (S.scene === 'combat') { this.fightRound(); continue; }
      if (S.scene === 'loot') { G.lootDone(); continue; }
      if (S.scene === 'map') { G.enterHere(); continue; }
      if (S.scene === 'law') { this.rec.lawScene = (this.rec.lawScene || 0) + 1; return; }
      return;
    }
  }
  fightRound() {
    const G = this.G, S = this.S, c = S.combat; if (!c) return;
    if (!c._n) { c._n = 0; this.rec.fights++; }
    c._n++;
    const mh = G.maxHp(), fr = S.hp / mh;
    const hasPot = G.countItem('pot_hp') > 0;
    if (c._n > 40) { this.rec.retreats++; G.combatAction('retreat'); return; }
    if (fr < 0.45 && hasPot) { G.combatAction('potion'); return; }
    if (fr < 0.25 && !hasPot && !c.ctx.noRetreat) { this.rec.retreats++; G.combatAction('retreat'); return; }
    const heavy = c.enemies.some((e) => e.hp > 0 && e.intent && e.intent.k === 'heavy');
    G.combatAction(heavy ? 'defend' : 'attack');
  }

  // ---------- 城鎮 ----------
  inTown() { return this.S.scene === 'town'; }
  bld(kind) { const T = TOWN_BLD[this.S.loc]; return T ? T[kind] : null; }
  enter(bid) { if (!bid) return false; this.G.setTab(bid); if (this.S.townTab !== bid) { this.rec.refused++; return false; } return true; }
  buy(kind, k, n, why) {
    const G = this.G, bid = this.bld(kind); if (!bid || !G.isOpen(bid)) return 0;
    if (!this.enter(bid)) return 0;
    if (!this.G._k.canAdd({ k, n: 1 })) this.freeSlotFor(k);
    let got = 0;
    for (let tries = 0; tries < 3 && got < n; tries++) {
      const rows = G.shopRows(), i = rows.findIndex((r) => r.it.k === k && r.stock > 0); if (i < 0) break;
      G.selectShop(i); if (!this.S.trade) break;
      const price = G.buyPrice(rows[i]), afford = Math.floor(this.S.silver / price), q = Math.min(n - got, rows[i].stock, afford);
      if (q <= 0) break;
      this.S.trade.qty = q;
      const before = G.countItem(k), s0 = this.S.silver; G.buy();
      const d = G.countItem(k) - before; if (d <= 0) break; got += d; this.tag('spend', why || k, s0 - this.S.silver);
    }
    this.G.setTab(null);
    return got;
  }
  sellAll(kind, keys, keep) {
    const G = this.G, bid = this.bld(kind); if (!bid || !G.isOpen(bid)) return 0;
    if (!this.enter(bid)) return 0;
    let tot = 0;
    for (let i = 0; i < this.S.pack.length; i++) {
      const it = this.S.pack[i]; if (!it || !keys.includes(it.k)) continue;
      const k = it.k, hold = (keep && keep[k]) || 0, have = G.countItem(k); if (have <= hold) continue;
      const qty = Math.min(it.n, have - hold); if (qty <= 0) continue;
      const s0 = this.S.silver; G.sell(i, qty); const d = this.S.silver - s0; if (d > 0) { tot += d; this.tag('income', 'sell_' + k, d); }
    }
    this.G.setTab(null);
    return tot;
  }
  innCost() { return this.G.innCost(); }
  rest() {
    const bid = this.bld('inn'); if (!bid) return false;
    if (!this.enter(bid)) return false;
    const c = this.innCost().rest; if (this.S.silver < c) { this.G.setTab(null); return false; }
    const s0 = this.S.silver; this.G.service('rest'); this.tag('spend', 'inn', s0 - this.S.silver);
    this.G.setTab(null); this.settle();
    this.rec.nights.inn++;
    return true;
  }
  soup() {
    const bid = this.bld('inn'); if (!bid || !this.enter(bid)) return false;
    if (this.S.silver < this.innCost().soup) { this.G.setTab(null); return false; }
    const s0 = this.S.silver; this.G.service('soup'); this.tag('spend', 'soup', s0 - this.S.silver); this.G.setTab(null); return true;
  }
  // 委託板：交付已備齊的；接收集單（止血草、清心葉）與獵狼／毒蟲單
  board(take) {
    const G = this.G, bid = this.bld('board'); if (!bid || !G.isOpen(bid)) return;
    if (!this.enter(bid)) return;
    G.questsHere().forEach((q) => { if (G.questReady(q)) { const s0 = this.S.silver; G.questAct(q.id); this.tag('income', 'quest', this.S.silver - s0); } });
    if (take) {
      const act = this.S.quests.filter((q) => q.status === 'active' && !q.fixed).length;
      G.questsHere().filter((q) => q.status === 'open' && !q.fixed && ((q.kind === 'collect' && ['herb_zx', 'leaf_qx'].includes(q.item)) || (q.kind === 'kill' && ['wolf', 'bug'].includes(q.enemy)))).slice(0, Math.max(0, 3 - act)).forEach((q) => G.questAct(q.id));
    }
    G.setTab(null);
  }
  questNeed() { const need = {}; this.S.quests.forEach((q) => { if (q.status === 'active' && q.kind === 'collect') need[q.item] = (need[q.item] || 0) + q.need; }); return need; }
  wantKill(e) { return this.S.quests.some((q) => q.status === 'active' && q.kind === 'kill' && ['wolf', 'bug'].includes(q.enemy) && (!e || q.enemy === e)); }
  waitPhase() { if (this.inTown() && this.S.food < 25) this.soup(); this.eat(20); const t0 = this.S.t; this.G.waitUntil('phase'); if (this.S.t === t0) this.G._debug.passTime(0.5, {}); this.settle(); }

  // ---------- 吃 ----------
  eat(thr) {
    const G = this.G;
    for (let g = 0; g < 8 && this.S.food < thr; g++) {
      const f = FOODS.find(([k]) => G.countItem(k) > 0); if (!f) return false;
      const i = this.S.pack.findIndex((x) => x && x.k === f[0]); G.useItem(i); G._k.emit && 0;
    }
    return true;
  }

  // ---------- 趕路 ----------
  hoursTo(dest) { const p = this.G.travelPreview(dest); return p.edges.length ? p.hours : Infinity; }
  go(dest, reckless) {
    const G = this.G; if (this.S.loc === dest) return true;
    if (this.S.scene === 'town') G.setTab(null);
    const p = G.travelPreview(dest);
    if (!p.edges.length) return false;
    if (p.surv.dead && !reckless) return false;
    G.selectDest(dest); G.travel();
    if (!this.S.dead && this.S.dest === dest && p.surv.dead) G.travel(); // 第二次按
    this.settle();
    return this.S.loc === dest && !this.S.dead;
  }

  // ---------- 野外 ----------
  gatherHere(kinds, untilHour) {
    const G = this.G; let n = 0;
    for (let g = 0; g < 14; g++) {
      if (this.dead() || this.S.scene !== 'wild') return n;
      if (this.hour() >= untilHour) return n;
      this.eat(this.o.eatAt || 40);
      const ns = G.nodeState(this.S.loc), pts = G.wildPoints(this.S.loc);
      const p = pts.find((x) => kinds.includes(x.kind) && ns.pts[x.id] > 0 && (x.kind !== 'track' || this.o.hunt || this.wantKill(x.enemy)));
      if (!p) return n;
      if (p.kind !== 'track' && !G._k.canAdd({ k: p.item, n: 2 })) return n;
      if (p.kind === 'ore' && this.S.fat > 70) return n;
      if (this.S.fat > 85) return n;
      G.gather(p.kind, p.id); this.settle(); n++;
    }
    return n;
  }
  // 行囊騰一格給柴：丟掉最不值錢的一格（玩家會做的事：把東西拖到地上）
  freeSlotFor(k) {
    const S = this.S, st = this.D.ITEMS[k].stack;
    if (S.pack.some((x) => !x) || S.pack.some((x) => x && x.k === k && x.n < st)) return true;
    const keep = ['tinder', 'wood', 'pot_hp', 'ration', 'bread', 'tarp', 'bedroll', 'stove'];
    let bi = -1, bv = Infinity;
    S.pack.forEach((it, i) => { if (!it || keep.includes(it.k) || it.k === 'eq') return; const v = (this.G.sellPrice(it) || 0) * (it.n || 1); if (v < bv) { bv = v; bi = i; } });
    if (bi < 0) return false;
    this.rec.dropped = (this.rec.dropped || 0) + 1; this.rec.droppedVal = (this.rec.droppedVal || 0) + bv;
    S.pack[bi] = null; return true;
  }
  // 營火：照 sleepInfo 算缺幾根就添幾根；柴不夠先撿
  makeCamp(o) {
    const G = this.G; o = o || {};
    const wantFire = o.fire !== false;
    let lit = false;
    // 傍晚就紮營的話，守著火等到 20:00 才睡（不然半夜 1 點醒來摸黑上路）
    const waitH = this.hour() >= 12 && this.hour() < 20 ? Math.ceil(20 - this.hour()) : 0;
    if (wantFire) {
      const need = () => { const per = G.burnHours(); return Math.min(Math.ceil(12 / Math.max(0.25, per)), Math.ceil((9 + waitH) / Math.max(0.25, per))) + 1; }; // FIX-SURV：20:00 睡到 05:00 是 9 小時
      for (let g = 0; g < 3 && G.countItem('wood') + G.countItem('wood_wet') < need() && !this.dead(); g++) { if (!this.freeSlotFor(G.weatherAt() && this.D.WX.PRECIP.includes(G.weatherAt()) ? 'wood_wet' : 'wood')) this.rec.packFull = (this.rec.packFull || 0) + 1; const w0 = G.countItem('wood') + G.countItem('wood_wet'); G.gatherWood(); this.settle(); if (G.countItem('wood') + G.countItem('wood_wet') === w0 && g >= 1) break; }
      if (this.dead()) return;
      const li = G.lightInfo();
      if (li.block) this.rec.fireBlocked++;
      if (li.ok) {
        const w0 = G.countItem('wood') + G.countItem('wood_wet');
        G.lightFire(); this.settle();
        if (this.S.fire) {
          lit = true;
          for (let g = 0; g < 3 && G.countItem('meat') > 0 && this.S.fire && !this.dead(); g++) { G.craft('r_ra'); this.settle(); }
          this.rec.woodUsed += w0 - (G.countItem('wood') + G.countItem('wood_wet'));
        }
      }
    }
    if (this.dead()) return;
    // 等到 20:00（有火就守著火；每段都先把火添到撐得過這段）
    for (let i = 0; i < 4 && this.S.scene === 'wild' && this.hour() >= 12 && this.hour() < 20 && !this.dead(); i++) {
      if (this.S.fire) { const left = G.fireInfo().mins / 60, per = G.burnHours(); const nd = Math.ceil(Math.max(0, Math.min(12, 20 - this.hour() + 9) - left) / per); if (nd > 0) { const w0 = G.countItem('wood') + G.countItem('wood_wet'); G.addWood(nd); this.rec.woodUsed += w0 - (G.countItem('wood') + G.countItem('wood_wet')); } }
      this.eat(40); this.waitPhase();
      if (this.S.scene !== 'wild') { this.settle(); if (this.S.scene !== 'wild') break; }
    }
    if (this.dead() || this.S.scene !== 'wild') return;
    if (this.S.fire) { const si = G.sleepInfo(); if (si.short) { const w0 = G.countItem('wood') + G.countItem('wood_wet'); G.addWood(si.short); this.rec.woodUsed += w0 - (G.countItem('wood') + G.countItem('wood_wet')); } }
    this.eat(50);
    const t0 = this.S.t;
    G.campSleep(); if (!this.dead() && this.S.t === t0 && this.S.scene === 'wild') G.campSleep();
    if (this.S.t === t0 && !this.dead()) { this.rec.fallbackSleep = (this.rec.fallbackSleep || 0) + 1; this.G._debug.passTime(8, { food: 16, fat: -25 }); }
    if (lit) this.rec.nights.campFire++; else this.rec.nights.campNoFire++;
    this.settle();
  }

  // ---------- 一天開始：記帳 ----------
  dayMark() {
    const d = this.day();
    if (this.rec.silverByDay.length < d) { while (this.rec.silverByDay.length < d - 1) this.rec.silverByDay.push(this.rec.silverByDay[this.rec.silverByDay.length - 1] || 60); this.rec.silverByDay.push(this.S.silver); }
    if (!this.rec.stoveDay && this.S.silver >= 45 + 20) this.rec.stoveDay = d; // 買得起行腳藥爐（還留 20 兩生活費）的第一天
    if ((this.S.cold || 0) >= 30) this.rec.coldDays++;
    if (d === 31 && !this.rec.spend30) { this.rec.spend30 = Object.assign({}, this.rec.spend); this.rec.income30 = Object.assign({}, this.rec.income); }
    this.rec.maxCorrupt = Math.max(this.rec.maxCorrupt || 0, this.S.corrupt || 0);
  }

  // ---------- 城鎮的晚上：賣貨、交單、吃、睡 ----------
  townEvening() {
    const G = this.G;
    if (this.S.food < 40) this.soup();
    this.eat(25);
    // 太早回到鎮上：先賣貨，再在城裡待到黃昏才去睡（客棧最多睡 13 小時，下午就睡會半夜醒）
    if (this.hour() < 16 && this.hour() >= 7) { this.sellAll('apoth', HERB_SELL, this.questNeed()); this.board(false); for (let i = 0; i < 4 && this.hour() < 16 && this.hour() >= 7 && !this.dead(); i++) this.waitPhase(); }
    this.sellAll('apoth', HERB_SELL, this.questNeed());
    this.sellAll('market', OTHER_SELL);
    this.board(false);
    if (this.S.food < 70) this.soup();
    if (this.S.food < 50) this.soup();
    if (!this.rest()) {
      this.rec.broke++;
      this.eat(30);
      // 住不起：走到野徑岔口露宿（有柴有火折子才生火）
      if (this.go('chakou')) this.makeCamp({ fire: G.countItem('tinder') > 0 || G.profLv('ying') >= 10 });
      else { this.rec.nights.street++; for (let i = 0; i < 4 && !this.dead() && this.inTown(); i++) this.waitPhase(); }
    }
  }
  townMorning(take) {
    this.settle();
    if (this.dead() || !this.inTown()) return;
    this.dawnWait();
    this.dayMark();
    if (this.S.food < 60) this.soup();
    this.board(take);
    if (this.G.countItem('bread') < 2 && this.S.silver > 25) this.buy('market', 'bread', 2 - this.G.countItem('bread'), 'bread');
  }
  // 半夜醒來：在城裡等到天亮（07:00 開市）
  dawnWait() { for (let i = 0; i < 4 && this.inTown() && (this.hour() < 7 || this.hour() >= 20) && !this.dead(); i++) { const t0 = this.S.t; this.G.waitUntil('open:' + (this.bld('market') || 'hy_market')); if (this.S.t === t0) this.waitPhase(); this.settle(); } }
  stormDay() {
    const e = this.ev();
    if (e && e.kind === 'typhoon' && e.phase === 'strike') return true;
    if (this.o.prepTyphoon && e && e.kind === 'typhoon' && e.phase === 'omen') return true; // 照前兆準備：前兆日也留在城裡
    return false;
  }
  stayInTown() { for (let i = 0; i < 6 && !this.dead() && this.hour() < 18; i++) this.waitPhase(); }

  // ================= 策略 =================
  dayTown() {
    const G = this.G;
    this.townMorning(true);
    if (this.dead()) return;
    if (this.stormDay() || this.season() === 3 && G.weatherAt() === 'blizzard' && this.o.careful) { this.stayInTown(); this.townEvening(); return; }
    const plan = ['chakou', 'qingwu'];
    for (const n of plan) {
      if (this.dead() || this.hour() >= 15) break;
      if (!this.go(n)) break;
      this.gatherHere(['herb', 'track'], 15);
    }
    if (this.dead()) return;
    if (!this.go('huiyao')) { // 回不去（斷路、颶風、會死）：就地露宿
      if (this.S.scene === 'wild') this.makeCamp({ fire: G.countItem('tinder') > 0 });
      return;
    }
    this.townEvening();
  }
  dayWild() {
    const G = this.G;
    const LEGS = [['chakou', 'qingwu', 'kugu'], ['chakou', 'chishi'], ['fuzhao'], ['chakou', 'qingwu']];
    if (this.inTown()) {
      this.townMorning(true);
      if (this.dead()) return;
      if (G.countItem('tinder') < 2) this.buy('market', 'tinder', 2 - G.countItem('tinder'), 'tinder');
      const wantWood = this.o.woodStock === undefined ? 10 : this.o.woodStock; // 出門前把柴補到一格（10 根）
      if (G.countItem('wood') < wantWood) this.buy('market', 'wood', wantWood - G.countItem('wood'), 'wood');
      if (this.stormDay()) { this.stayInTown(); this.townEvening(); return; }
      this.trip = (this.trip || 0) + 1;
      this.leg = LEGS[this.trip % LEGS.length].slice();
    } else { this.dayMark(); for (let i = 0; i < 3 && this.S.scene === 'wild' && this.hour() < 5 && !this.dead(); i++) this.waitPhase(); }
    if (this.dead()) return;
    // 往外走、一路採；17:00 收工。20:00 前回得了鎮就回，不然就地露宿；隔天往回走
    if (!this.leg || !this.leg.length) this.leg = [];
    while (this.leg.length && !this.dead() && this.hour() < 16) {
      const n = this.leg.shift(); if (!this.go(n)) break;
      this.gatherHere(['herb', 'track', 'ore'], 17);
    }
    if (this.dead()) return;
    if (this.S.scene === 'wild' && this.hour() < 17) this.gatherHere(['herb', 'track', 'ore'], 17);
    if (this.dead()) return;
    if (this.S.scene === 'town') { this.townEvening(); return; }
    const h = this.hoursTo('huiyao');
    if (this.hour() + h <= 20 && this.go('huiyao')) { this.townEvening(); return; }
    if (this.S.scene === 'wild') { this.leg = this.S.loc === 'kugu' ? ['qingwu', 'chakou'] : []; this.makeCamp({ fire: true }); }
    else if (this.inTown()) this.townEvening();
  }
  dayNaive() {
    const G = this.G;
    if (this.inTown()) {
      this.settle(); this.dawnWait(); this.dayMark();
      if (this.S.food < 30) this.soup();
      if (this.coldFlag && G.countItem('tinder') < 1) this.buy('market', 'tinder', 2, 'tinder');
      if (this.S.food < 30 && G.countItem('bread') < 1) this.buy('market', 'bread', 2, 'bread');
    } else this.dayMark();
    if (this.dead()) return;
    const opts = ['chakou', 'qingwu', 'kugu', 'chishi', 'fuzhao'];
    const dest = opts[Math.floor(this.r() * opts.length)];
    if (this.go(dest)) this.gatherHere(['herb', 'track', 'ore'], 17);
    if (this.dead()) return;
    if (this.S.scene === 'wild' && (this.S.cold || 0) >= 30) this.coldFlag = true;
    const hungry = this.S.food < 30 && !FOODS.some(([k]) => G.countItem(k) > 0);
    const home = hungry || this.r() < 0.5; // 餓了又沒東西吃才一定回鎮
    if (home && this.go('huiyao')) {
      this.sellAll('apoth', HERB_SELL); this.sellAll('market', OTHER_SELL);
      if (this.S.food < 30) this.soup();
      if (this.S.food < 30) this.soup();
      if (!this.rest()) { this.rec.broke++; if (this.go('chakou')) this.makeCamp({ fire: false }); }
      return;
    }
    if (this.S.scene === 'wild') {
      const cold = (this.S.cold || 0) >= 30;
      if (cold) this.coldFlag = true;
      this.o.eatAt = 30;
      this.makeCamp({ fire: cold });
    } else if (this.inTown()) { if (!this.rest()) this.rec.broke++; }
  }
  // 兇名：住不了客棧、進不了藥鋪與鎮衙；天星的店照賣（×1.25）。白天採集打獵，晚上一律野外露宿
  dayXiong() {
    const G = this.G;
    if (this.inTown()) {
      this.settle(); this.dawnWait(); this.dayMark();
      if (G.countItem('tinder') < 2) this.buy('market', 'tinder', 2 - G.countItem('tinder'), 'tinder');
      if (G.countItem('bread') < 3 && this.S.silver > 15) this.buy('market', 'bread', 3 - G.countItem('bread'), 'bread');
      this.sellAll('market', HERB_SELL.concat(OTHER_SELL));
      this.leg = ['chakou', 'qingwu'];
    } else this.dayMark();
    if (this.dead()) return;
    if (!this.leg || !this.leg.length) this.leg = ['qingwu'];
    while (this.leg.length && !this.dead() && this.hour() < 16) { const n = this.leg.shift(); if (!this.go(n)) break; this.o.hunt = true; this.gatherHere(['herb', 'track'], 17); }
    if (this.dead()) return;
    // 每三天回鎮一次（賣貨、補火折子）；晚上一律野外
    if (this.day() % 3 === 0 && this.go('huiyao')) { this.sellAll('market', HERB_SELL.concat(OTHER_SELL)); if (G.countItem('tinder') < 2) this.buy('market', 'tinder', 2, 'tinder'); if (G.countItem('bread') < 3) this.buy('market', 'bread', 3, 'bread'); const r = this.rest(); if (r) this.rec.innOk = (this.rec.innOk || 0) + 1; else { this.go('chakou'); } }
    if (this.S.scene === 'wild') { this.leg = ['qingwu']; this.makeCamp({ fire: true }); }
    else if (this.inTown()) { if (!this.rest()) { if (this.go('chakou')) this.makeCamp({ fire: true }); } }
  }

  // 兇名（盡力版）：天星分號補足火折子 5、柴 10、乾餅；白天在岔口與藥林採集（不主動打獵），
  // 15:00 回鎮賣貨、在街上待到 19:00 退寒，再走 1 小時到野徑岔口生火露宿（岔口柴多）
  dayXiongCare() {
    const G = this.G;
    if (this.S.scene === 'wild') this.dayMark();
    if (this.inTown()) { this.settle(); this.dawnWait(); this.dayMark(); }
    if (this.dead()) return;
    // 兇名照前兆準備（prepTyphoon）：前兆日帶滿柴躲到赤石廢礦（礦坑口＝天然遮蔽，颶風裡唯一生得起火的野外地點），來襲結束前不離開
    const ev0 = this.ev();
    if (this.o.prepTyphoon && ev0 && ev0.kind === 'typhoon' && (ev0.phase === 'omen' || ev0.phase === 'strike')) {
      if (this.inTown()) { this.buy('market', 'wood', 20 - G.countItem('wood'), 'wood'); this.buy('market', 'tinder', 5 - G.countItem('tinder'), 'tinder'); this.buy('market', 'bread', 5 - G.countItem('bread'), 'bread'); }
      if (this.S.loc !== 'chishi') this.go('chishi');
      if (this.S.scene === 'wild') { for (let i = 0; i < 3 && this.hour() >= 5 && this.hour() < 12 && !this.dead(); i++) this.waitPhase(); this.makeCamp({ fire: true }); }
      return;
    }
    if (this.inTown() && this.stormDay()) { this.eat(60); this.buy('market', 'bread', 3, 'bread'); for (let i = 0; i < 8 && this.stormDay() && !this.dead(); i++) this.waitPhase(); return; } // 颶風：躲在城裡（不能睡）
    if (this.S.loc !== 'chakou' && this.S.scene === 'wild') this.go('chakou');
    if (this.S.scene === 'wild') { this.gatherHere(['herb'], 11); if (this.go('qingwu')) this.gatherHere(['herb'], 13.5); }
    if (this.dead()) return;
    if (!this.go('huiyao') && this.S.scene === 'wild') { this.makeCamp({ fire: true }); return; }
    if (this.dead()) return;
    this.sellAll('market', HERB_SELL.concat(OTHER_SELL));
    if (G.countItem('tinder') < 5) this.buy('market', 'tinder', 5 - G.countItem('tinder'), 'tinder');
    const ww = this.season() === 3 ? 16 : 10;
    if (G.countItem('wood') < ww) this.buy('market', 'wood', ww - G.countItem('wood'), 'wood');
    if (G.countItem('bread') < 4) this.buy('market', 'bread', 4 - G.countItem('bread'), 'bread');
    if (G.countItem('pot_hp') < 1 && this.S.loc === 'huiyao') { /* 藥鋪不賣：只有官道驛站行商可能有 */ }
    for (let i = 0; i < 4 && this.hour() < 19 && !this.dead(); i++) this.waitPhase();
    this.eat(60);
    if (this.stormDay()) return; // 颶風（含前兆）：留在城裡
    if (this.rest()) return; // 兇名住不了（照規則會被拒）；萬一住得了就住
    if (this.go('chakou')) this.makeCamp({ fire: true });
  }
  run(strategy, days) {
    const fn = { town: this.dayTown, wild: this.dayWild, naive: this.dayNaive, xiong: this.dayXiongCare, xiongNaive: this.dayXiong }[strategy].bind(this);
    const end = days * 1440 + 480;
    let guard = 0;
    while (!this.dead() && this.S.t < end && guard++ < days * 6) {
      const t0 = this.S.t;
      try { fn(); } catch (e) { this.rec.error = String(e && e.stack || e).slice(0, 300); break; }
      if (this.S.scene === 'law') break;
      // 保險：一天什麼都沒推進就等一個時段
      if (this.S.t === t0 && !this.dead()) this.waitPhase();
      if (this.rec.events.length > 4000) break;
    }
    const S = this.S;
    this.rec.dead = !!S.dead;
    this.rec.cause = S.dead ? S.dead.cause : null;
    this.rec.deathDay = S.dead ? S.dead.days : null;
    this.rec.deathEv = S.dead ? (() => { const e = this.G.wxEventAt(); return e ? e.kind + ':' + e.phase : null; })() : null;
    this.rec.deathWx = S.dead ? this.G.weatherAt() : null;
    this.rec.deathWhere = S.dead ? S.dead.where : null;
    this.rec.endDay = this.day();
    this.rec.silver = S.silver;
    this.rec.karma = S.karma ? S.karma.k : 0;
    this.rec.corruptEnd = S.corrupt || 0;
    this.rec.lawEnd = S.wanted ? Object.keys(S.wanted).map((j) => j + ':' + (S.wanted[j].w || 0)).join(',') : '';
    this.rec.ying = this.G.profLv('ying');
    return this.rec;
  }
}
function causeGroup(c) {
  if (!c) return '—';
  if (c.indexOf('凍死') >= 0) return '凍死';
  if (c.indexOf('餓死') >= 0) return '餓死';
  if (c.indexOf('力竭') >= 0) return '力竭';
  if (c.indexOf('雷') >= 0) return '雷擊';
  if (c.indexOf('野火') >= 0) return '野火';
  if (c.indexOf('崩塌') >= 0 || c.indexOf('墜崖') >= 0) return '落石／墜崖';
  if (c.indexOf('的攻擊') >= 0 || c.indexOf('的重擊') >= 0 || c.indexOf('流血') >= 0 || c.indexOf('毒發') >= 0) return '戰死';
  return c;
}
module.exports = { Player, causeGroup, mulberry, TOWN_BLD };
