/* 《山海錄》DEV-SICK 待驗算（SPEC-SICK 第 5 節 S-1～S-5）＋兇名玩家 120 天存活率重跑
 * 做法照數值抽查（tools/audit_lib.js、tools/audit_agent.js；不改那些腳本）：在 Node 裡載入遊戲邏輯，
 * 用 audit_agent 的樸素策略扮演玩家。這支腳本另外把 DEV-SICK 的檔案（js/sick_data.js、js/sick.js、js/peddler.js）
 * 與現在 index.html 有的 js/craft_cook.js、js/craft_forge.js、js/route_heal.js 加進載入清單。
 *
 * 用法（repo 根目錄）：
 *   node tools/sim_sick.js s1 [種子數=200]        S-1 一般玩家（住鎮）一季、120 天得病幾次；也跑露宿派、不規劃
 *   node tools/sim_sick.js s2 [種子數=200]        S-2 冬季露宿（露宿派）得風寒的頻率；與「關掉生病」的同一批種子比死亡
 *   node tools/sim_sick.js s3                     S-3 重症從得到死的時間（固定情境，每種病 × 三種處境）
 *   node tools/sim_sick.js s4 [種子數=200] [天數=120]  S-4 流浪商人遇到的頻率、貨、套利掃描
 *   node tools/sim_sick.js s5 [種子數=200]        S-5 生吃划不划算（固定情境：野外、沒火、手上有生肉）
 *   node tools/sim_sick.js xiong [種子數=200] [天數=120]  兇名 120 天存活：關掉生病（＝原本）／開生病但策略不理／開生病＋流浪商人＋生吃＋自己治
 *   node tools/sim_sick.js ac8 [種子數=200]       驗收 8：兇名、野營 0、沒有火折子，只靠生吃與流浪商人在野外過 10 日的比例（開生病／關生病）
 *   node tools/sim_sick.js all [種子數=200]       全部
 * 種子清單同數值抽查：第 i 個＝(i×2654435761＋1129) mod 2³²。
 */
'use strict';
const A = require('./audit_lib');
// 載入清單：照 index.html 的順序補上之後的包（audit_lib 的清單是 1129 抽查當時的）
(function () {
  const F = A.FILES; const ins = (after, list) => { const i = F.indexOf(after); F.splice(i + 1, 0, ...list.filter((x) => !F.includes(x))); };
  ins('craft_data.js', ['craft_cook.js', 'craft_forge.js']);
  ins('craft.js', ['sick_data.js']);
  ins('law.js', ['sick.js']);
  ins('route_kiln.js', ['route_heal.js', 'peddler.js']);
})();
const P = require('./audit_agent');

const SICK_IDS = ['fenghan', 'fuji', 'zhang', 'nong', 're'];
const pct = A.pct, quant = A.quant, mean = A.mean;
const r1 = (x) => (x === null || x === undefined ? '—' : Math.round(x * 10) / 10);
function hook(p) {
  // 記每一次得病、加重、治好（Time.on 事件只記，不改規則）
  const rec = (p.rec.sick = { on: [], cure: [] });
  p.TM.on('sick.onset', (e) => rec.on.push({ id: e.id, sev: e.sev, how: e.how, day: p.day(), season: p.season(), loc: p.S.loc }));
  p.TM.on('sick.cured', (e) => rec.cure.push({ id: e.id, how: e.how, day: p.day() }));
  return p;
}
function noSick(p) { p.G._debug.noSick(true); return p; }

// ================= 擴充策略：會用流浪商人、生吃、自己治病的兇名玩家 =================
class SickPlayer extends P.Player {
  get SK() { return this.W.SHL_SICK; }
  get PD() { return this.W.SHL_PEDDLER; }
  // 野外碰到商人：補火折子、柴、乾餅、金創藥水；行囊滿就先賣藥草給他
  peddle() {
    const PD = this.PD, G = this.G; if (!PD || !PD.here()) return;
    this.rec.peddlerMet = (this.rec.peddlerMet || 0) + 1;
    const want = { tinder: 3, wood: this.season() === 3 ? 14 : 10, bread: 4, pot_hp: 2, antidote: 1 };
    // 先賣藥草換錢（他什麼都收，七成）
    this.S.pack.forEach((it, i) => { if (it && ['herb_zx', 'leaf_qx', 'vine_du', 'leech_gland', 'hide'].includes(it.k)) { for (let n = 0; n < it.n && PD.capLeft() > 0; n++) { const s0 = this.S.silver; if (!PD.sell(i, 1)) break; this.tag('income', 'ped_sell', this.S.silver - s0); } } });
    Object.keys(want).forEach((k) => {
      for (let g = 0; g < 12 && G.countItem(k) < want[k]; g++) {
        const rows = PD.rows(), i = rows.findIndex((r) => r.k === k); if (i < 0) break;
        if (this.S.silver < rows[i].price + 5) break;
        if (!G._k.canAdd({ k, n: 1 })) this.freeSlotFor(k);
        const s0 = this.S.silver; if (!PD.buy(i, 1)) break; this.tag('spend', 'ped_' + k, s0 - this.S.silver); this.rec.pedBuy = (this.rec.pedBuy || 0) + 1;
      }
    });
    if (this.S.overlay) this.S.overlay = null;
  }
  // 餓了沒熟食：生吃（生肉、河魚、山藥、石菇、野菜）
  rawEat(thr) {
    const G = this.G, SK = this.SK; if (!SK) return;
    for (let g = 0; g < 6 && this.S.food < thr && !this.dead(); g++) {
      const i = this.S.pack.findIndex((x) => x && SK.rawOf(x.k) && x.k !== 'ghost_mush'); if (i < 0) return;
      G.useItem(i); this.rec.raw = (this.rec.raw || 0) + 1; this.settle();
    }
  }
  eat(thr) { const ok = super.eat(thr); if (this.S.food < thr) this.rawEat(thr); return ok; }
  // 有病就找對症的藥吃
  treat() {
    const G = this.G, SK = this.SK; if (!SK || !SK.list().length || this.S.combat) return;
    for (let i = 0; i < this.S.pack.length; i++) { const it = this.S.pack[i]; if (it && SK.wouldTreat(it)) { G.useItem(i); this.rec.selfTreat = (this.rec.selfTreat || 0) + 1; this.settle(); if (!SK.list().length) return; } }
  }
  settle() { super.settle(); if (this.S && !this.S.dead && this.S.scene === 'wild') { this.peddle(); } }
}
// run('xiong') 會呼叫 dayXiongCare；擴充版把治病接在前後
SickPlayer.prototype.dayXiongCare = function () { this.treat(); P.Player.prototype.dayXiongCare.call(this); if (!this.dead()) this.treat(); };

// ================= S-1：一般玩家一季得病幾次 =================
function s1(n) {
  const seeds = A.seeds(n), out = {};
  ['town', 'wild', 'naive'].forEach((st) => {
    const per = [], perSeason = [], byId = {}, byHow = {}, first = [];
    let deaths = 0, deathsSick = 0;
    seeds.forEach((sd) => {
      const p = hook(new P.Player(sd, {})); const r = p.run(st, 120);
      const on = r.sick.on.filter((e) => e.how !== 'worse');
      per.push(on.length);
      for (let s = 0; s < 4; s++) perSeason.push(on.filter((e) => e.day > s * 30 && e.day <= (s + 1) * 30).length);
      on.forEach((e) => { byId[e.id] = (byId[e.id] || 0) + 1; const h = e.how.split(':')[0]; byHow[h] = (byHow[h] || 0) + 1; });
      first.push(on.length ? on[0].day : null);
      if (r.dead) { deaths++; if (/病/.test(r.cause || '')) deathsSick++; }
    });
    const s30 = perSeason.filter((x, i) => i % 4 === 0); // 第一季（春）
    out[st] = { seeds: n, per120: { mean: r1(mean(per)), p50: quant(per, 0.5), p90: quant(per, 0.9), max: Math.max(...per) }, perSeason: { mean: r1(mean(perSeason)), p90: quant(perSeason, 0.9), le1: pct(perSeason.filter((x) => x <= 1).length, perSeason.length) },
      spring: { mean: r1(mean(s30)), le1: pct(s30.filter((x) => x <= 1).length, s30.length) }, byId, byHow, never: pct(per.filter((x) => !x).length, n), deaths, deathsSick };
  });
  return out;
}
// ================= S-2：冬季露宿得風寒 =================
function s2(n) {
  const seeds = A.seeds(n), res = { on: { dead: 0, causes: {} }, off: { dead: 0, causes: {} } };
  let winterNights = 0, fenghan = 0, fhSevere = 0, fhSeeds = 0, winterSeeds = 0, sickDeathsWinter = 0;
  seeds.forEach((sd) => {
    const p = hook(new P.Player(sd, {})); const r = p.run('wild', 120);
    const camp = r.nights.campFire + r.nights.campNoFire;
    // 冬季（第 91–120 日）露宿夜數：重跑一次只到第 90 天不划算，用每晚記錄推估——直接在 Player 外掛計數
    const fh = r.sick.on.filter((e) => e.id === 'fenghan' && e.season === 3);
    winterNights += r.winterCamp || 0;
    fenghan += fh.filter((e) => e.how !== 'worse').length; fhSeeds += fh.length ? 1 : 0;
    if (r.endDay > 90) winterSeeds++;
    if (r.dead) { res.on.dead++; const c = P.causeGroup(r.cause); res.on.causes[c] = (res.on.causes[c] || 0) + 1; if (r.deathDay > 90 && /病/.test(r.cause)) sickDeathsWinter++; }
    const q = noSick(new P.Player(sd, {})); const r2 = q.run('wild', 120);
    if (r2.dead) { res.off.dead++; const c = P.causeGroup(r2.cause); res.off.causes[c] = (res.off.causes[c] || 0) + 1; }
    void camp;
  });
  return { seeds: n, winterSeeds, fenghanWinter: fenghan, fenghanPerSeed: r1(fenghan / Math.max(1, winterSeeds)), seedsWithFenghanWinter: pct(fhSeeds, winterSeeds), sickDeathsWinter, survive120: { sickOn: pct(n - res.on.dead, n), sickOff: pct(n - res.off.dead, n) }, causes: res };
}
// 固定情境：冬季、野徑岔口、每晚生火露宿、白天採集，連 30 晚，數得風寒的晚數（天候照種子）
function s2fixed(n) {
  const seeds = A.seeds(n); let nights = 0, onsets = 0, severe = 0, dead = 0, firstDay = [];
  seeds.forEach((sd) => {
    const { W, G } = A.fresh(sd); const S = G.state, K = G._k;
    let got = null;
    W.SHL_TIME.on('sick.onset', (e) => { if (e.id === 'fenghan') { onsets++; if (got === null) got = Math.floor(S.t / 1440) - 90; } });
    S.t = 90 * 1440 + 8 * 60; K.enterNode('chakou'); S.pack = S.pack.map(() => null); S.silver = 999;
    for (let d = 0; d < 30 && !S.dead; d++) {
      // 白天：採集 8 小時（照常吃）
      for (let h = 0; h < 8 && !S.dead; h++) { if (S.food < 40) S.food += 35; G._debug.passTime(1, { fat: 3 }); }
      // 傍晚：生火（給柴與火折子）、守火到 20:00、露宿 8 小時
      G._debug.addItem({ k: 'wood', n: 10 }); G._debug.addItem({ k: 'tinder', n: 1 });
      if (S.food < 60) S.food += 35;
      G.lightFire(); const left = 20 * 60 - (S.t % 1440); if (left > 0) G._debug.passTime(left / 60, { fat: 1 });
      const si = G.sleepInfo(); if (S.fire && si.short) G.addWood(si.short);
      G.campSleep(); if (S.scene === 'combat' || S.combat) { S.combat = null; K.enterNode('chakou'); }
      nights++;
      // 天亮到 08:00
      const m = S.t % 1440; if (m < 480) G._debug.passTime((480 - m) / 60);
      S.pack = S.pack.map((x) => (x && (x.k === 'wood' || x.k === 'wood_wet' || x.k === 'tinder') ? x : null));
    }
    if (S.dead) dead++;
    firstDay.push(got);
    if (S.sick && S.sick.cur.fenghan && S.sick.cur.fenghan.sev === 'severe') severe++;
  });
  const fd = firstDay.filter((x) => x !== null);
  return { seeds: n, nights, onsets, perNight: r1((onsets / nights) * 100) + '%', seedsSick: pct(fd.length, n), firstDayP50: quant(fd, 0.5), severeAtEnd: pct(severe, n), dead: pct(dead, n) };
}
// ================= S-3：重症從得到死 =================
function s3() {
  const out = {};
  const scen = {
    // 野外、有吃的、每晚生火露宿（春季晴天）：最常見的「拖著不治」
    wild: (G, S, K) => { K.enterNode('chakou'); G._debug.forceWeather('clear'); G._debug.calmWx(true); },
    // 同上但夏季熱旱（熱症的情境）
    summer: (G, S, K) => { S.t = 30 * 1440 + 8 * 60; K.enterNode('chakou'); G._debug.forceWeather('clear'); G._debug.calmWx(true); },
    // 住客棧（睡眠保護 hp 最低 1）
    inn: (G, S, K) => { K.enterNode('huiyao'); G._debug.forceWeather('clear'); G._debug.calmWx(true); },
  };
  SICK_IDS.forEach((id) => {
    out[id] = {};
    Object.keys(scen).forEach((sc) => {
      const { W, G } = A.fresh(A.seeds(1)[0]); const S = G.state, K = G._k, SK = W.SHL_SICK;
      scen[sc](G, S, K); S.food = 80; S.fat = 10; S.cold = 0; S.hp = G.maxHp();
      SK.X(true).cur[id] = { sev: 'severe', day: G.dayOf(S.t), how: 'test' }; S.hp = Math.min(S.hp, G.maxHp());
      const t0 = S.t; let minHp = S.hp;
      for (let h = 0; h < 24 * 20 && !S.dead; h++) {
        const hr = (S.t % 1440) / 60;
        if (S.food < 35) { S.food = Math.min(100, S.food + Math.round(35 * SK.eatMult())); }
        if (sc === 'inn' && hr >= 21) { G.setTab('hy_inn'); G.service('rest'); G.setTab(null); }
        else if (sc !== 'inn' && hr >= 21) { S.fire = true; S.fireUntil = S.t + 8 * 60; G.campSleep(); if (S.combat) { S.combat = null; K.enterNode('chakou'); } }
        else G._debug.passTime(1, { fat: sc === 'inn' ? 1 : 3 });
        SK.X(true).cur[id] = { sev: 'severe', day: G.dayOf(S.t), how: 'test' }; // 不讓它好（重症本來就不會自己好；這裡也擋掉治療以外的變化）
        minHp = Math.min(minHp, S.hp);
      }
      out[id][sc] = { deadAfterH: S.dead ? Math.round((S.t - t0) / 60) : null, deadDays: S.dead ? r1((S.t - t0) / 1440) : '> 20 日', cause: S.dead ? S.dead.cause : '', minHp, maxHp: G.maxHp() };
    });
  });
  return out;
}
// ================= S-4：流浪商人 =================
function s4(n, days) {
  const seeds = A.seeds(n), D0 = A.load().SHL_DATA;
  let dayAny = 0, dayTot = 0, locDays = {}, outBlocked = 0, rolledTot = 0; const rare = {}, often = {}, nPer = [];
  seeds.forEach((sd) => {
    const { W, G } = A.fresh(sd); const PD = W.SHL_PEDDLER; const S = G.state;
    for (let d = 1; d <= days; d++) {
      const noon = (d - 1) * 1440 + 12 * 60; let any = 0, cnt = 0;
      Object.keys(D0.WILDS).forEach((loc) => {
        if (PD.rolled(loc, d)) { rolledTot++; if (!PD.outOk(noon)) { outBlocked++; return; } any = 1; cnt++; locDays[loc] = (locDays[loc] || 0) + 1;
          PD.stockOf(loc, d).forEach((r) => { if (r.rare) rare[r.rare] = (rare[r.rare] || 0) + 1; else if (!['wood', 'tinder', 'bread', 'salt'].includes(r.k)) often[r.k] = (often[r.k] || 0) + 1; }); }
      });
      dayAny += any; dayTot++; nPer.push(cnt);
    }
    void S;
  });
  // 套利掃描：(1) 跟貨郎買、進城賣（最高的收購價：店裡 ×1.15、議價上限 1.4、懸壺社核心 ×1.2）；(2) 城裡買、賣給貨郎；(3) 貨郎自己買賣
  const { W, G } = A.fresh(seeds[0]); const PD = W.SHL_PEDDLER, D = W.SHL_DATA;
  const arb = [];
  const allK = new Set(); D.BUILDINGS && Object.keys(D.BUILDINGS).forEach((b) => [].concat(D.BUILDINGS[b].stock || [], D.BUILDINGS[b].pool || [], D.BUILDINGS[b].fixed || []).forEach((r) => allK.add(r[0])));
  W.SHL_SICK_DATA.PEDDLER.fixed.concat(W.SHL_SICK_DATA.PEDDLER.often.rows).forEach((r) => allK.add(r[0]));
  W.SHL_SICK_DATA.PEDDLER.rare.rows.forEach((R) => R.pool.forEach((k) => allK.add(k)));
  [1, 1.4].forEach((bonus) => {
    G._k.priceBonus = () => bonus; // 只改這次掃描（議價 1 與上限 1.4）
    allK.forEach((k) => {
      if (!D.ITEMS[k] || D.BASES[k]) return;
      const pedBuy = PD.price(k), pedSell = PD.sellPrice({ k, n: 1 });
      const cls = D.ITEM_CLASS[k], apo = cls === 'herb' || cls === 'potion';
      const townSell = Math.max(D.PRICES.huiyao[k] || 0, D.PRICES.duyin[k] || 0) * bonus * 1.15 * (apo ? 1.2 : 1) * 0.95; // 收購最高（類別店 ×1.15、懸壺社核心的藥鋪 ×1.2、扣稅 5%）
      const trade = cls === 'goods'; // 跑商貨（粗鹽、生鐵、山藥、燻皮…）兩鎮本來就有價差，標出來另看
      let townBuy = Infinity; Object.keys(D.BUILDINGS).forEach((b) => [].concat(D.BUILDINGS[b].stock || [], D.BUILDINGS[b].pool || [], D.BUILDINGS[b].fixed || []).forEach((r) => { if (r[0] === k && typeof r[1] === 'number') townBuy = Math.min(townBuy, (r[1] / bonus) * 0.8 * 0.95); })); // 最便宜（懸壺社 ×0.8、天星 ×0.95）
      if (pedBuy && townSell > pedBuy) arb.push({ bonus, k, how: '貨郎買→城裡賣', buy: pedBuy, sell: Math.floor(townSell), trade, beatsTown: townBuy < Infinity ? pedBuy < townBuy : true });
      if (pedSell && townBuy < Infinity && pedSell > townBuy) arb.push({ bonus, k, how: '城裡買→賣貨郎', buy: Math.round(townBuy * 10) / 10, sell: pedSell, trade });
      if (pedSell && pedBuy && pedSell >= pedBuy) arb.push({ bonus, k, how: '貨郎自己買賣', buy: pedBuy, sell: pedSell, trade });
    });
  });
  const P0 = W.SHL_SICK_DATA.PEDDLER;
  return { seeds: n, days, dayWithAny: pct(dayAny, dayTot), meanPerDay: r1(mean(nPer)), perLoc: Object.fromEntries(Object.keys(locDays).map((l) => [l, pct(locDays[l], n * days)])), blockedByWx: pct(outBlocked, rolledTot),
    expectAny: pct(1 - (1 - P0.pRoad) ** 2 * (1 - P0.pOther) ** 3, 1), often, rare, arbitrage: arb,
    prices: ['wood', 'tinder', 'bread', 'salt', 'pot_hp', 'waterskin', 'ginger', 'tarp', 'snow_herb', 'rx_r_qh', 'gu_page'].map((k) => k + ' ' + PD.shopPrice(k) + '→' + Math.round(PD.shopPrice(k) * 1.4) + '／兇名 ' + Math.round(PD.shopPrice(k) * 1.8)).join('；') };
}
// ================= S-5：生吃划不划算 =================
// 情境：春季晴天、野徑岔口、沒火、身上沒別的吃的、飽食 25（餓了），手上 4 份同一種生食；飽食 < 30 就生吃一份，其餘照常活動（每小時疲累 +2）。
// 比：(a) 不吃（硬撐）、(b) 生吃、(c) 生吃且一得腹疾就吃一顆解毒丸（自己煉的、或跟貨郎買的）。看撐多久才死（上限 120 小時）、每口實得飽食、得腹疾的比例。
function s5(n) {
  const seeds = A.seeds(n), res = {};
  const run = (sd, k, mode) => {
    const { W, G } = A.fresh(sd); const S = G.state, K = G._k, SK = W.SHL_SICK;
    K.enterNode('chakou'); G._debug.forceWeather('clear'); G._debug.calmWx(true);
    S.pack = S.pack.map(() => null); if (mode !== 'none') G._debug.addItem(k === 'beast_meat' ? { k, n: 4, q: 'blue' } : { k, n: 4 });
    if (mode === 'anti') G._debug.addItem({ k: 'antidote', n: 1 });
    S.food = 25; const t0 = S.t; let got = 0, sev = 0, bites = 0, gain = 0;
    for (let h = 0; h < 120 && !S.dead; h++) {
      if (S.food < 30 && mode !== 'none') { const i = S.pack.findIndex((x) => x && x.k === k); if (i >= 0) { const f0 = S.food; G.useItem(i); gain += S.food - f0 + 1; bites++; } }
      if (SK.has('fuji')) { if (!got) { got = 1; if (SK.has('fuji', 'severe')) sev = 1; } if (mode === 'anti') { const a = S.pack.findIndex((x) => x && x.k === 'antidote'); if (a >= 0) G.useItem(a); } }
      if (!S.dead) G._debug.passTime(1, { fat: 2 });
    }
    return { h: S.dead ? (S.t - t0) / 60 : 120, got, sev, bites, gain };
  };
  ['meat', 'river_fish', 'beast_meat', 'yam'].forEach((k) => {
    res[k] = {};
    ['none', 'raw', 'anti'].forEach((mode) => {
      const L = seeds.map((sd) => run(sd, k, mode));
      res[k][mode] = { surviveH: r1(mean(L.map((x) => x.h))), fuji: pct(L.filter((x) => x.got).length, n), severe: pct(L.filter((x) => x.sev).length, n), perBite: r1(L.reduce((a, x) => a + x.gain, 0) / Math.max(1, L.reduce((a, x) => a + x.bites, 0))) };
    });
  });
  // 一口的得病機率（抵抗照 1.2：平民體魄 10；餓著 +15%、吃飽且不累 −10%）
  const { W, G } = A.fresh(seeds[0]); const SK = W.SHL_SICK, S = G.state;
  res.perBiteChance = {};
  [['hungry', 25], ['ok', 50], ['fed', 80]].forEach(([lab, f]) => { S.food = f; S.fat = 10; res.perBiteChance[lab] = Object.fromEntries(['meat', 'river_fish', 'beast_meat', 'yam'].map((k) => [k, Math.round(SK.chance('fuji', W.SHL_SICK_DATA.RAW[k].p) * 100) + '%'])); });
  return res;
}
// ================= 兇名 120 天存活 =================
function xiong(n, days) {
  const seeds = A.seeds(n), out = {};
  const mk = { off: (sd) => noSick(new P.Player(sd, { xiong: true })), on: (sd) => hook(new P.Player(sd, { xiong: true })), help: (sd) => hook(new SickPlayer(sd, { xiong: true })) };
  Object.keys(mk).forEach((m) => {
    const alive = { 30: 0, 60: 0, 90: 0, 120: 0 }, dd = [], causes = {}; let met = 0, buy = 0, raw = 0, treat = 0, sick = 0;
    seeds.forEach((sd) => {
      const p = mk[m](sd); const r = p.run('xiong', days);
      const end = r.dead ? r.deathDay : days + 1;
      [30, 60, 90, 120].forEach((d) => { if (end > d) alive[d]++; });
      if (r.dead) { dd.push(r.deathDay); const c = P.causeGroup(r.cause); causes[c] = (causes[c] || 0) + 1; }
      met += r.peddlerMet ? 1 : 0; buy += r.pedBuy || 0; raw += r.raw || 0; treat += r.selfTreat || 0; sick += r.sick ? r.sick.on.length : 0;
    });
    out[m] = { alive: Object.fromEntries(Object.keys(alive).map((d) => [d, pct(alive[d], n)])), deathDay: { p10: quant(dd, 0.1), p50: quant(dd, 0.5), p90: quant(dd, 0.9) }, causes, sickPerSeed: r1(sick / n), metPeddlerSeeds: pct(met, n), pedBuyPerSeed: r1(buy / n), rawPerSeed: r1(raw / n), selfTreatPerSeed: r1(treat / n) };
  });
  return out;
}

// ================= 驗收 8：兇名、野營 0、沒有火折子，只靠生吃與流浪商人在野外過 10 日 =================
// 開局：春季第 1 日 06:00 在野徑岔口；兇名；野營 0；身上 120 兩、生肉 ×3、平民起手的鏽刃與布包（金創藥水、乾餅拿掉）；不進城（策略見 tools/sick_agent10.js）
const agent10 = require('./sick_agent10');
function ac8Setup(G, opt) {
  const S = G.state, K = G._k, kr = S.karma; kr.k = -150; kr.minK = -150; kr.tier = 'xiong';
  S.t = ((opt && opt.startDay) || 1) * 1440 - 1440 + 6 * 60; K.enterNode('chakou'); S.pack = S.pack.map(() => null); S.silver = 120; S.prof.ying = { lv: 0, xp: 0 };
  G._debug.addItem({ k: 'meat', n: 3 });
}
function ac8(n, opt) {
  const seeds = A.seeds(n), out = { seeds: n, alive: 0, causes: {}, days: [], alive2: [] };
  seeds.forEach((sd) => {
    const { W, G } = A.fresh(sd); ac8Setup(G, opt); if (opt && opt.off) G._debug.noSick(true);
    const r = agent10(W, 10);
    if (!r.dead) { out.alive++; out.alive2.push(sd); } else { const c = P.causeGroup(r.cause); out.causes[c] = (out.causes[c] || 0) + 1; out.days.push(r.days); }
  });
  out.aliveP = pct(out.alive, n); out.deathDayP50 = r1(quant(out.days, 0.5)); delete out.days; out.alive2 = out.alive2.slice(0, 8);
  return out;
}

const cmd = process.argv[2] || 'all', N = +process.argv[3] || 200, DAYS = +process.argv[4] || 120;
const quiet = console.error; console.error = () => {};
const R = {};
const t0 = Date.now();
if (cmd === 's1' || cmd === 'all') R.s1 = s1(N);
if (cmd === 's2' || cmd === 'all') { R.s2 = s2(N); R.s2fixed = s2fixed(N); }
if (cmd === 's3' || cmd === 'all') R.s3 = s3();
if (cmd === 's4' || cmd === 'all') R.s4 = s4(N, DAYS);
if (cmd === 's5' || cmd === 'all') R.s5 = s5(N);
if (cmd === 'xiong' || cmd === 'all') R.xiong = xiong(N, DAYS);
if (cmd === 'ac8' || cmd === 'all') { R.ac8 = ac8(N); R.ac8off = ac8(N, { off: true }); }
console.error = quiet;
R.secs = Math.round((Date.now() - t0) / 1000);
console.log(JSON.stringify(R, null, 1));
