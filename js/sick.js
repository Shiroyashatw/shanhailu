/* 《山海錄》生病與生吃（DEV-SICK；依據 docs/specs/SPEC-SICK.md v0.1 第 1、3 節；待定題取 ★）
 * 資料在 js/sick_data.js（SHL_SICK_DATA）；這一檔只寫規則與畫面片段，掛進 game.js 的方式：
 *   1. 持續的影響一律掛在 Time.mod 修正器上（fatMult、foodMult、coldGainAdd，以及本包在 settle 加的 hpDrainAdd、regenMult、fatCapAdd），
 *      所以 previewSurvival 的預測也算得到病；不另寫一套結算。
 *   2. 得病條件在 Time.on('time.slice') 逐片累積（寒意、淋雨雪、沼地、熱旱、重甲趕路、戰後的傷口）。
 *   3. 一律用世界擲骰（game.js 的 wrnd：種子＋標籤＋日期＋序號），不消耗 S.rng：既有測試的亂數序列不變。
 *   4. 生命上限、腳程、命中、吃東西、趕路、用藥、睡覺、戰後、看診是 game.js 的小掛點（_attachSick）。
 * 判斷一份藥治不治得了一種病，看藥的主性、副性與強度（煉藥引擎 js/craft.js 的 tierOf、refPts），不認物品 id；
 * 懸壺社行醫（js/route_heal.js）用同一個 medOf／cureTier。
 *
 * 存檔欄位 S.sick（缺欄位讀檔時以預設補；第一次寫才建立，不升 SCHEMA）：
 *   { cur: { 病id: { sev: 'light'|'severe', day, how } }, imm: { 病id: 到第幾日為止不會再得 }, acc: { 條件: 累積小時 },
 *     om: { 條件: true＝已給過預兆 }, wound: null | { at, until, om }, hist: [ { id, how, day, sev, cure, cday } ],
 *     sleeping, lastSleep: { kind, end }, pending: 待處理的「早上」那一天, worse: { 病id: 最後一次因條件重複而加重的日 } }
 * 測試用開關（只給測試、不存檔）：G._debug.noSick(true) 關掉得病（既有測試的重設步驟用，比照 _debug.calmWx）。
 */
'use strict';

window.SHL_SICK = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, CR = window.SHL_CRAFT, SD = window.SHL_SICK_DATA;
  if (!G || !SD || !CR) return null;
  const K = G._k, L = SD.LIST, C = SD.COND, STR = SD.STR, SK = 'yao';
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let OFF = false; // 測試用：關掉得病（不存檔）
  let busy = false; // 昏倒時自己呼叫 passTime，不要再進來

  // ================= 存檔欄位：讀用預設、寫才建立 =================
  function blank() { return { cur: {}, imm: {}, acc: {}, om: {}, wound: null, hist: [], sleeping: null, lastSleep: null, pending: null, worse: {} }; }
  function X(write) {
    const s = K.S; if (!s) return blank();
    if (!write) return s.sick ? Object.assign(blank(), s.sick) : blank();
    if (!s.sick) s.sick = blank();
    const b = blank(); Object.keys(b).forEach((k) => { if (s.sick[k] === undefined) s.sick[k] = b[k]; });
    return s.sick;
  }
  const day = () => K.dayOf(K.S.t);
  const cur = () => X().cur;
  function has(id, sev) { const c = cur()[id]; return !!c && (!sev || c.sev === sev); }
  function list() { return SD.ORDER.filter((id) => cur()[id]).map((id) => Object.assign({ id }, cur()[id])); }
  function nm(id) { return L[id].name; }
  function rank() { const R = window.SHL_ROUTE; try { return R && R.rankOf ? R.rankOf('xuanhu') : -1; } catch (e) { return -1; } }
  function roll(tag, i) { return K.wrnd('sick:' + tag, day(), (i === undefined ? K.S.t : i) | 0); }
  // 影響（重症＝輕症的全部，再加重症的）
  function fxOf(id, sev) { return Object.assign({}, L[id].light, sev === 'severe' ? L[id].severe : {}); }
  function eachFx(fn) { list().forEach((c) => fn(fxOf(c.id, c.sev), c)); }
  function fxText(id, sev) { return L[id].lightTxt + (sev === 'severe' ? '；' + L[id].severeTxt : ''); }

  // ================= 修正器（持續的影響） =================
  TM.mod('fatMult', () => { let m = 1; if (K.S) eachFx((f) => { if (f.fatMult) m *= f.fatMult; }); return m; });
  TM.mod('foodMult', () => { let m = 1; if (K.S) eachFx((f) => { if (f.foodMult) m *= f.foodMult; }); return m; });
  TM.mod('coldGainAdd', (c) => { let a = 0; if (K.S && c.exposure === 'outdoor') eachFx((f) => { if (f.coldAdd) a += f.coldAdd; }); return a; });
  // 重症掉血：整數部分走修正器（預覽看得到）；不足 1 點的部分（化膿 0.75）在 time.slice 累積、滿 1 點才扣（見下方）
  TM.mod('hpDrainAdd', () => { let a = 0; if (K.S) eachFx((f) => { if (f.drain) a += Math.floor(f.drain); }); return a; });
  function fracDrain() { let a = 0; eachFx((f) => { if (f.drain) a += f.drain - Math.floor(f.drain); }); return a; }
  TM.mod('regenMult', () => { let m = 1; if (K.S) eachFx((f) => { if (f.noRegen) m = 0; }); return m; });
  TM.mod('fatCapAdd', () => { let a = 0; if (K.S) eachFx((f) => { if (f.fatCap) a -= f.fatCap; }); return a; });
  // game.js 直接問的
  function hpMult() { let m = 1; eachFx((f) => { if (f.maxHp) m += f.maxHp; }); return Math.max(0.1, m); }
  function speedMult() { let m = 1; eachFx((f) => { if (f.pace) m *= f.pace; }); return m; }
  function hitAdd() { let a = 0; eachFx((f) => { if (f.hit) a += f.hit; }); return a; }
  function eatMult() { let m = 1; eachFx((f) => { if (f.eat) m = Math.min(m, f.eat); }); return m; }
  function travelBlock(hours) { let lim = Infinity; eachFx((f) => { if (f.travelMax) lim = Math.min(lim, f.travelMax); }); return hours > lim ? tx(STR.noTravel, { h: lim }) : null; }

  // ================= 1.2 抵抗 =================
  function chance(id, base) {
    const R = SD.RESIST, s = K.S; if (!(base > 0)) return 0;
    let p = base;
    p -= Math.max(0, G.attrVal('ti') - 10) * R.tiPer;
    if (s.food >= R.fedAt && s.fat < R.tiredAt) p += R.fedOk;
    if (s.food < R.hungryAt || s.fat >= R.exhaustAt) p += R.hungry;
    if (L[id].camp && G.profLv('ying') >= R.campLv) p += R.camp;
    if (list().some((c) => c.id !== id)) p += R.other;
    if (rank() >= R.guildRank) p += R.guild;
    return clamp(p, R.min, R.max);
  }
  // 達到條件時擲一次。已經有這種病：只會加重（輕→重，同一種病一天最多因條件加重一次）；剛好過的 3 日內不會再得
  function trigger(id, how, base, opt) {
    if (OFF || !K.S || K.S.dead) return false;
    opt = opt || {};
    const x = X(), d = day(), c = x.cur[id];
    if (!c && (x.imm[id] || 0) >= d) return false;
    if (c && (c.sev === 'severe' || c.day === d || (X().worse[id] || 0) === d)) return false; // 得病當天不會因條件重複而加重
    const p = chance(id, base) * (opt.mul || 1), u = roll(id + ':' + how, opt.i); // opt.mul：DEV-EVT-b 祛瘴丸讓時疫的機率減半（抵抗算完再乘）
    if (!(u < p)) return false;
    const w = X(true);
    if (c) { c.sev = 'severe'; w.worse[id] = d; K.log(tx(STR.worse, { name: nm(id), fx: fxText(id, 'severe') }), 'bad'); clampHp(); return true; }
    give(id, how, opt.severeP && roll(id + ':sev', opt.i) < opt.severeP ? 'severe' : 'light');
    return true;
  }
  // 直接得病（不擲骰；DEV-MAGIC-b 咒傷）：已經有這種病就加重成重症
  function give(id, how, sev) {
    const w = X(true), d = day(), c = w.cur[id];
    if (c) { if (c.sev !== 'severe') { c.sev = 'severe'; K.log(tx(STR.worse, { name: nm(id), fx: fxText(id, 'severe') }), 'bad'); clampHp(); } return; }
    sev = sev || 'light';
    w.cur[id] = { sev, day: d, how };
    w.hist.push({ id, how, day: d, sev, cure: null, cday: null });
    if (w.hist.length > 40) w.hist.shift();
    K.log(tx(STR.onset, { name: nm(id), sev: STR.sev[sev], fx: fxText(id, sev) }), 'bad');
    TM.emit('sick.onset', { id, sev, how });
    clampHp();
  }
  function clampHp() { const s = K.S; s.hp = Math.min(s.hp, K.maxHp()); }
  function cure(id, how, med) {
    const w = X(true); if (!w.cur[id]) return;
    delete w.cur[id];
    w.imm[id] = day() + SD.COURSE.immune;
    const h = w.hist.slice().reverse().find((e) => e.id === id && !e.cure);
    if (h) { h.cure = how === 'med' ? tx(STR.cure.med, { med }) : STR.cure[how]; h.cday = day(); }
    TM.emit('sick.cured', { id, how });
  }

  // ================= 預兆（條件累積到一半） =================
  const ACC_OF = { cold: 'fenghan', wet: 'fenghan', swamp: 'zhang', heat: 're', armor: 're', wound: 'nong', yi: 'yi' };
  function omen(key) {
    const x = X(true); if (x.om[key]) return; x.om[key] = true;
    const id = ACC_OF[key]; if (x.cur[id] && x.cur[id].sev === 'severe') return;
    if ((x.imm[id] || 0) >= day() && !x.cur[id]) return;
    if (x.worse['om:' + id] === K.S.t) return; // 同一刻兩個條件（凍、淋）都到一半，只說一次
    x.worse['om:' + id] = K.S.t;
    K.log(L[id].omen + (rank() >= SD.DIAG.seeRank ? tx(STR.omenSee, { name: nm(id) }) : ''), 'bad');
  }
  function accAdd(key, dt, lim, id, how, base, opt) {
    const x = X(true); x.acc[key] = (x.acc[key] || 0) + dt;
    if (x.acc[key] >= lim * C.omenAt) omen(key);
    if (x.acc[key] >= lim) { x.acc[key] = 0; x.om[key] = false; trigger(id, how, base, opt); }
  }
  function zhangLv(loc) { return (C.zhangLv && C.zhangLv[loc]) || 0; }
  function zhangMul(wx) { const s = K.S, h = s.equip && s.equip.head, m = h && G.eqBase ? G.eqBase(h).zhangMask || 1 : 1; return (wx === 'fog' || wx === 'heavyfog' ? C.zhangFog : 1) * m; }
  function accReset(key) { const x = K.S && K.S.sick; if (x && (x.acc[key] || x.om[key])) { x.acc[key] = 0; x.om[key] = false; } }

  // ================= 條件：逐片累積 =================
  let WALK = false;
  function evNow(t, kind) { const e = TM.wxEventAt(t); return !!(e && e.phase === 'strike' && e.kind === kind); }
  TM.on('time.slice', (e) => {
    const s = K.S; if (!s || s.dead) return;
    // 重症掉血的小數部分：逐片累積，滿 1 點扣 1（在客棧、營房睡覺時最低留 1，同睡眠保護）
    const fd = s.sick ? fracDrain() : 0;
    if (fd > 0) {
      const x = X(true); x.hpAcc = (x.hpAcc || 0) + fd * (e.t1 - e.t0) / 60;
      while (x.hpAcc >= 1) { x.hpAcc -= 1; s.hp = x.sleeping === 'bed' ? Math.max(Math.min(s.hp, 1), s.hp - 1) : s.hp - 1; }
      if (s.hp <= 0) s.stats.cause = D.TIME_STR.cause.sick;
    }
    if (OFF) return;
    const dt = (e.t1 - e.t0) / 60, out = e.exposure === 'outdoor' || e.exposure === 'camp';
    // 風寒：寒意在「發冷」以上持續 4 小時（寒流來襲時機率加倍）
    const cw = evNow(e.t0, 'cold') ? C.coldWaveMul : 1;
    if ((s.cold || 0) >= C.coldStage) accAdd('cold', dt, C.coldH, 'fenghan', 'cold', L.fenghan.base * cw); else accReset('cold');
    // 風寒：沒有蓑衣淋雨、淋雪 3 小時（有天然遮蔽或搭了油布棚不算淋）
    // （淋雨這條每個天候日最多擲一次、機率 C.wetP，見 sick_data.js 的說明）
    const wd = TM.wdayOf(e.t0), wetDone = C.wetOncePerDay && s.sick && s.sick.wetDay === wd;
    if (out && !wetDone && C.wetWx.includes(e.weather) && !G.rainCoat() && !TM.sheltered(s)) { const before = s.sick && s.sick.acc.wet || 0; accAdd('wet', dt, C.wetH, 'fenghan', 'wet', C.wetP * cw); if (before + dt >= C.wetH) X(true).wetDay = wd; } else accReset('wet');
    // 瘴病：在沼地停留超過 6 小時
    // DEV-REGION2（F13）：有瘴氣濃度的地點（js/region_*.js 的 zhang）：深處 3 小時擲一次；霧天 ×1.5、蒙面巾 ×0.5、祛瘴丸藥力內不累積（腐骨沼照舊）
    const zl = zhangLv(s.loc), sw = zl > 0 || C.swampLocs.includes(s.loc);
    if (sw && e.exposure !== 'indoor' && e.exposure !== 'town' && !X().sleeping) { if (!zl) accAdd('swamp', dt, C.swampH, 'zhang', 'swamp', L.zhang.base); else if (!((s.wardUntil || 0) > e.t0)) accAdd('swamp', dt * zhangMul(e.weather), C.zhangH[zl] || C.swampH, 'zhang', 'swamp', L.zhang.base); } else if (!sw) accReset('swamp');
    // 熱症：熱旱期間白天在野外活動超過 6 小時（當天累計）；夏季穿重甲趕路
    if (out && e.phase === 'day' && evNow(e.t0, 'drought')) accAdd('heat', dt, C.heatH, 're', 'heat', L.re.base);
    if (WALK && e.season === 1 && G.eqBase && s.equip.chest && G.eqBase(s.equip.chest).ac === 'heavy') accAdd('armor', dt, C.armorHeatH, 're', 'armor', L.re.base);
    // DEV-EVT-b 時疫：在疫區每待滿 8 小時擲一次（base 由 js/evt_plague.js 回答；當天吃過帶「防」的藥 ×0.5），每日最多一次
    const yb = TM.modOverride('sick.yiZone', { loc: s.loc, t: e.t0 });
    if (yb > 0) yiAdd(dt, yb);
    // 創口化膿：戰後生命低於四成，12 小時內沒處理
    const w = s.sick && s.sick.wound;
    if (w) {
      if (!w.om && e.t1 >= w.at + (w.until - w.at) * C.omenAt) { w.om = true; omen('wound'); }
      if (e.t1 >= w.until) { s.sick.wound = null; s.sick.om.wound = false; trigger('nong', 'wound', L.nong.base, { i: w.at }); }
    }
  });
  function yiAdd(dt, yb) {
    if (yb === undefined) yb = TM.modOverride('sick.yiZone', { loc: K.S.loc, t: K.S.t });
    if (!(yb > 0) || OFF) return;
    const x = X(true), d = day(); if (x.yiDay === d) return;
    const b0 = x.acc.yi || 0;
    accAdd('yi', dt, C.yiH, 'yi', 'plague', yb, { mul: x.wardDay === d ? C.yiWard : 1 });
    if (b0 + dt >= C.yiH) x.yiDay = d;
  }
  // 熱旱的累計每個天候日（05:00）歸零；早上的病程在行動結束（或醒來）時處理
  TM.on('time.phase', (e) => {
    if (!K.S || e.to !== 'dawn') return;
    accReset('heat'); accReset('armor');
    if (K.S.sick && Object.keys(K.S.sick.cur || {}).length) X(true).pending = K.dayOf(e.t);
  });
  // 瘴病重症：每日侵蝕 +1
  TM.on('time.newDay', () => { const s = K.S; if (!s || s.dead) return; let n = 0; eachFx((f) => { if (f.corruptDay) n += f.corruptDay; }); if (n) G._debug.addCorrupt(n); });

  // ================= 1.3 病程：每天早上擲一次 =================
  function morning() {
    const x = X(true), d = x.pending; x.pending = null; if (!d) return;
    const S0 = K.S, CO = SD.COURSE, ls = x.lastSleep;
    const kind = ls && S0.t - ls.end <= CO.sleepWithin ? ls.kind : null;
    list().forEach((c) => {
      if (c.sev === 'light') {
        let p = kind === 'bed' ? CO.healBed : kind === 'camp' ? CO.healCamp : 0;
        if (p > 0 && S0.food >= CO.fedAt) p += CO.healFed;
        if (p > 0 && K.wrnd('sick:am:' + c.id, d, 0) < p) { cure(c.id, 'self'); K.log(tx(STR.selfHeal, { name: nm(c.id) }), 'good'); return; }
        if (d - c.day >= CO.worsenDay && K.wrnd('sick:worse:' + c.id, d, 0) < CO.worsen) { x.cur[c.id].sev = 'severe'; K.log(tx(STR.worse, { name: nm(c.id), fx: fxText(c.id, 'severe') }), 'bad'); clampHp(); }
      } else {
        // FIX-SURV：重症睡過一晚會慢慢減輕（見 COURSE.easeBed）；減輕當天重新起算轉重的日數
        let p = kind === 'bed' ? CO.easeBed : kind === 'camp' ? CO.easeCamp : 0;
        if (p > 0 && S0.food >= CO.fedAt) p += CO.healFed;
        if (p > 0 && K.wrnd('sick:ease:' + c.id, d, 0) < p) { Object.assign(x.cur[c.id], { sev: 'light', day: d }); K.log(tx(STR.lighter, { name: nm(c.id) }), 'good'); }
      }
    });
    x.lastSleep = null;
  }
  function beginSleep(kind) { if (K.S) X(true).sleeping = kind; }
  function endSleep() {
    const s = K.S; if (!s) return; const x = X(true), kind = x.sleeping; x.sleeping = null;
    if (!kind || s.dead) return;
    x.lastSleep = { kind, end: s.t };
    if (kind === 'camp' && (C.swampLocs.includes(s.loc) || (zhangLv(s.loc) && !((s.wardUntil || 0) > s.t)))) { accReset('swamp'); trigger('zhang', 'swampNight', L.zhang.base); } // DEV-REGION2：祛瘴丸藥力還在，過夜不擲
    if (x.pending) morning();
  }
  // passTime 結束時（game.js）：處理早上的病程；熱症重症在野外可能昏倒（世界擲骰，每小時一次）
  function afterPass(t0) {
    const s = K.S; if (!s || s.dead || busy) return;
    const x = s.sick; if (!x) return;
    if (x.pending && !x.sleeping) morning();
    const f = has('re', 'severe') ? L.re.severe.faint : 0;
    if (!f || OFF || x.sleeping || s.scene === 'town' || s.scene === 'dungeon') return;
    for (let h = Math.ceil(t0 / 60) * 60; h < s.t; h += 60) {
      if (!SD.FAINT.phases.includes(K.phaseOf(h))) continue;
      if (K.wrnd('sick:faint', K.dayOf(h), h % 1440) < f) {
        busy = true; K.log(tx(STR.faint, { h: SD.FAINT.h }), 'bad');
        try { K.passTime(SD.FAINT.h, { fat: 0 }); } finally { busy = false; }
        return;
      }
    }
  }

  // ================= 1.4 治法：看藥性與強度（行醫共用） =================
  const refCache = {};
  // 一份藥的主性、副性、主性點數、效果（只讀成品實例；沒有實例的舊物品＝照圖譜、凡品材料做的那一份）
  function medOf(it) {
    if (!it || it.k === 'eq') return null;
    if (it.m) {
      if (it.m.sk !== SK) return null;
      const main = it.m.main || null;
      return { main, pts: main ? (it.m.pts || {})[main] || 0 : 0, subs: (it.m.subs || []).slice(), named: !!it.m.named, use: it.m.use || {}, grade: it.m.grade || 'white' };
    }
    const R = CR.K(SK).recipes.find((r) => r.out === it.k); if (!R) return null;
    if (refCache[R.id] === undefined) refCache[R.id] = CR.refPts(SK, R);
    return { main: R.main, pts: refCache[R.id], subs: (R.subs || []).slice(), named: true, use: D.ITEMS[it.k].use || {}, grade: it.q || 'white' };
  }
  function tierIdx(pts) { const T = CR.K(SK); return pts >= T.mainMin ? SD.TIERS.indexOf(CR.tierOf(T, pts)) : -1; }
  function fxOk(fx, use) { return !!fx && Object.keys(fx).every((k) => { const v = use[k] || 0, w = fx[k]; return w > 0 ? v >= w : v <= w; }); }
  // 對某種病的強度：-1＝不對症；0 弱、1 中、2 強、3 極。主性對＝照主性的強度；要的性只在副性裡＝低一檔；
  // 規格 1.4 對照表的名藥（主性不對、效果對）看成品效果（例：祛瘴丸主性提神、但解毒防瘴；金創藥水主性止血、但回 30 命）
  function cureTier(id, med) {
    if (!med || !L[id]) return -1;
    const c = L[id].cure, need = c.all || [c.main], props = [med.main].concat(med.subs || []);
    let best = -1;
    if (med.main && need.every((p) => props.includes(p))) { const t = tierIdx(med.pts); best = med.main === c.main ? t : t - 1; }
    (L[id].fx || []).forEach((f) => { if (fxOk(f.fx, med.use)) best = Math.max(best, SD.TIERS.indexOf(f.tier)); });
    return best;
  }
  function minTier(id) { return L[id].cure.min ? SD.TIERS.indexOf(L[id].cure.min) : 0; }
  // 一份藥對一個（玩家或病患的）病的結果：'cure' 治好、'light' 重症降回輕症、'weak' 對症但藥力不夠、'no' 不對症
  function treat(id, sev, med) {
    const t = cureTier(id, med); if (t < 0) return 'no';
    const lo = minTier(id);
    if (sev === 'severe') return t >= Math.max(2, lo) ? 'cure' : t >= Math.max(1, lo) ? 'light' : 'weak';
    return t >= lo ? 'cure' : 'weak';
  }
  function wouldTreat(it) {
    const m = medOf(it); if (!m) return false;
    if (list().some((c) => cureTier(c.id, m) >= 0)) return true;
    return rank() >= SD.DIAG.seeRank && omenPending().some((id) => cureTier(id, m) >= 0);
  }
  function omenPending() { const x = X(); return Object.keys(x.om).filter((k) => x.om[k]).map((k) => ACC_OF[k]); }
  // useItem 用掉一份藥之後（game.js）：對症的病照強度處理；帶生肌、止血的藥把戰後的傷口處理掉；藥師先吃藥擋掉快要得的病
  function medUsed(it) {
    const s = K.S; if (!s || !it) return;
    const I = D.ITEMS[it.k] || {};
    // 吃到壞掉的湯（湯劑最後一天）：可能腹疾
    if (it.k === 'food_tang' && it.x && it.x <= day()) trigger('fuji', 'soup', SD.BAD_SOUP);
    const m = medOf(it); if (!m) return;
    if (m.use && m.use.ward && TM.modOverride('sick.yiZone', { loc: null })) X(true).wardDay = day(); // DEV-EVT-b：時疫期間吃了帶「防」的藥，當天染疫機率減半
    const name = G.itemName(Object.assign({}, it, { n: 1 })) || I.name;
    if (s.sick && s.sick.wound && [m.main].concat(m.subs).some((p) => C.woundProps.includes(p))) { s.sick.wound = null; s.sick.om.wound = false; }
    if (rank() >= SD.DIAG.seeRank) {
      Object.keys(X().om).filter((k) => X().om[k] && ACC_OF[k] && !has(ACC_OF[k]) && cureTier(ACC_OF[k], m) >= 0).forEach((k) => { X(true).acc[k] = 0; X(true).om[k] = false; if (k === 'wound') s.sick.wound = null; K.log(tx(STR.blocked, { med: name, name: nm(ACC_OF[k]) }), 'good'); });
    }
    const L0 = list(); if (!L0.length) return;
    let any = false;
    L0.forEach((c) => {
      const r = treat(c.id, c.sev, m); if (r === 'no') return; any = true;
      if (r === 'cure') { cure(c.id, 'med', name); K.log(tx(STR.medOk, { med: name, name: nm(c.id), res: '好了' }), 'good'); }
      else if (r === 'light') { X(true).cur[c.id].sev = 'light'; K.log(tx(STR.medHalf, { med: name, name: nm(c.id) }), 'good'); }
      else K.log(tx(STR.medWeak, { med: name, name: nm(c.id), need: c.sev === 'severe' ? '強' : SD.TIERS[minTier(c.id)] }), 'bad');
    });
    if (!any) K.log(tx(STR.medNo, { med: name }));
  }

  // ================= 1.5 生吃、喝生水、方子抄本（useItem 對非消耗品的掛點） =================
  function rawOf(k) { return SD.RAW[k] || null; }
  function rawFoods() { return K.S.pack.filter((it) => it && rawOf(it.k)).map((it) => it.k).filter((k, i, a) => a.indexOf(k) === i); }
  function useOther(i, inCombat) {
    const s = K.S, it = s.pack[i]; if (!it) return undefined;
    const I = D.ITEMS[it.k];
    if (I.type === 'rx') return readRx(i);
    const R = rawOf(it.k); if (!R) return undefined;
    if (inCombat || s.combat) { K.log('戰鬥中沒空生吃東西。', 'bad'); return false; }
    return rawEat(i, R);
  }
  function rawEat(i, R) {
    const s = K.S, it = s.pack[i], I = D.ITEMS[it.k];
    it.n -= 1; if (it.n <= 0) s.pack[i] = null;
    const f = Math.round(R.food * eatMult());
    s.food = clamp(s.food + f, 0, 100);
    K.log(tx(STR.rawEat, { name: I.name, food: f }));
    TM.emit('sick.raw', { k: it.k, food: f });
    K.passTime(SD.RAW_H);
    if (s.dead) return true;
    if (R.taste) tasteRaw(it.k);
    if (s.dead) return true;
    let p = R.p; if (R.camp && G.profLv('ying') >= SD.RESIST.campLv) p -= R.camp;
    if (p > 0) trigger('fuji', 'raw:' + it.k, p, { severeP: R.severe || 0 });
    return true;
  }
  // 來路不明的蕈：等於嚐一口（照它的藥性發作：毒扣命、迷昏睡、煞侵蝕；認出一種沒發現的性）
  function tasteRaw(k) {
    const T = CR.K(SK), N = T.N.taste, s = K.S, props = (T.mats[k] || []).map((x) => x[0]);
    const p = props.find((x) => !CR.knownProps(SK, k).includes(x));
    if (p) { CR.learnProp(SK, k, p); CR.rec(SK).tastes++; K.log('嚐出來了：' + D.ITEMS[k].name + '有' + T.props[p].name + '的藥性。（已記進' + T.dexName + '）', 'good'); }
    props.forEach((x) => {
      if (N.hp && N.hp[x]) { s.hp -= N.hp[x]; K.log('腹中絞痛，生命 −' + N.hp[x] + '。', 'bad'); s.stats.cause = '亂吃' + D.ITEMS[k].name; K.checkDeath('亂吃' + D.ITEMS[k].name); }
      if (N.corrupt && N.corrupt[x]) G._debug.addCorrupt(N.corrupt[x]);
    });
    if (s.dead) return;
    props.forEach((x) => { if (N.sleepH && N.sleepH[x] && !s.dead) { K.log('一陣昏沉，你打了個盹。', 'bad'); K.passTime(N.sleepH[x], { fat: 0 }); } });
  }
  function readRx(i) {
    const s = K.S, it = s.pack[i], I = D.ITEMS[it.k], R = CR.recipe(SK, I.rx); if (!R) return false;
    const kl = CR.knownList(SK);
    if (kl.includes(R.id)) { K.log('「' + R.name + '」你已經會了。'); return false; }
    kl.push(R.id); it.n -= 1; if (it.n <= 0) s.pack[i] = null;
    K.log('你讀了抄本，學會「' + R.name + '」（' + R.eff + '）。', 'good');
    return true;
  }
  function canDrink() { const s = K.S, W = D.WILDS[s.loc]; return s.scene === 'wild' && !!(W && W.water) && W.water !== 'boiled'; } // DEV-NODE：沼民水寨有煮過的水，不必喝生水
  function drink() {
    const s = K.S; if (!canDrink() || s.dead || s.combat) return;
    K.passTime(SD.DRINK.h, { fat: SD.DRINK.fat });
    if (!s.dead) { K.log(tx(STR.drink, { fat: SD.DRINK.fat })); trigger('fuji', 'drink', SD.DRINK.p); }
    K.commit();
  }

  // ================= 戰後、看診 =================
  // 戰後傷口判定；地城的落石、機關弩也用（SHL_SICK.woundCheck，DEV-DUN-c）
  function combatEnd() {
    const s = K.S; if (!s || s.dead || OFF) return;
    if (s.hp < K.maxHp() * C.woundHp && !(s.sick && s.sick.wound)) X(true).wound = { at: s.t, until: s.t + C.woundH * 60, om: false };
  }
  function patched() { if (K.S && K.S.sick) { K.S.sick.wound = null; K.S.sick.om.wound = false; } }
  function diagFee() {
    const L0 = list(); if (!L0.length) return 0;
    const g = rank() >= SD.DIAG.guildRank ? SD.DIAG.guildMul : 1;
    return Math.ceil(L0.reduce((a, c) => a + (c.sev === 'severe' ? SD.DIAG.severe : SD.DIAG.light), 0) * g);
  }
  function diagHere() { const B = G.bld(); return !!(B && K.S.scene === 'town' && B.place === K.S.loc && SD.DIAG.at.includes(B.type)); }
  function service(k) {
    if (k !== 'diag') return false;
    const s = K.S;
    if (!diagHere()) { K.log(STR.diagShut, 'bad'); return true; }
    const L0 = list();
    if (!L0.length) { K.log(STR.diagNone); patched(); return true; }
    const fee = diagFee();
    if (s.silver < fee) { K.log('銀兩不足，看診要 ' + fee + ' 兩。', 'bad'); return true; }
    s.silver -= fee;
    K.passTime(SD.DIAG.h, { fat: 0 });
    L0.forEach((c) => cure(c.id, 'diag'));
    patched();
    K.log(tx(STR.diagLog, { list: L0.map((c) => nm(c.id)).join('、'), fee }) + (rank() >= SD.DIAG.guildRank ? STR.diagGuild : ''), 'good');
    return true;
  }

  // ================= 畫面片段（ui.js 掛點） =================
  // 右欄病牌：病名＋輕／重；擠的時候只留一個字
  function chips(tight) {
    return list().map((c) => {
      const L1 = L[c.id], tip = L1.name + '・' + STR.sev[c.sev] + '：' + fxText(c.id, c.sev) + '。治法：' + L1.cureTxt + '；看診 ' + (c.sev === 'severe' ? SD.DIAG.severe : SD.DIAG.light) + ' 兩' + (c.sev === 'light' ? '；睡一晚可能自己好' : '；重症不會自己好');
      return '<span class="stc skc sk-' + c.sev + (tight ? ' tight' : '') + '" data-testid="st-sick-' + c.id + '" title="' + esc(tip) + '"><b>' + (tight ? L1.g : L1.short || L1.name) + '</b><i>' + STR.sevShort[c.sev] + '</i></span>';
    }).join('');
  }
  // 建築標頭的「看診」鈕（藥鋪、藥攤、傷兵帳）
  function bldBtn(S0, B) {
    if (!B || !SD.DIAG.at.includes(B.type)) return '';
    const L0 = list(), fee = diagFee();
    const sub = L0.length ? fee + ' 兩' : '沒病';
    return '<button class="btn skdiag' + (L0.length ? ' gold' : '') + '" data-a="svc" data-v="diag" data-testid="svc-diag" title="大夫看過開藥，當場治好：輕症 ' + SD.DIAG.light + ' 兩、重症 ' + SD.DIAG.severe + ' 兩；懸壺社社徒以上半價">' + STR.diagBtn + '・' + sub + '</button>';
  }
  // 野外：餓到警示階段時提醒可以生吃；有水的地方可以喝生水
  function wildHtml(S0) {
    let h = '';
    const st = G.stageOf('food', S0.food), foods = rawFoods();
    if (st.color && foods.length) h += '<div class="skraw" data-testid="raw-hint" title="' + esc(STR.rawTip) + '">' + esc(tx(STR.rawHint, { list: foods.slice(0, 2).map((k) => D.ITEMS[k].name).join('、') + (foods.length > 2 ? '等' : '') })) + '</div>';
    return h;
  }
  function drinkBtn() {
    if (!canDrink()) return '';
    return '<button class="btn skdrink" data-a="sick" data-v="drink" data-testid="btn-drink" title="喝野外沒煮過的水：疲累 ' + SD.DRINK.fat + '，15 分鐘；可能吃壞肚子（腹疾）">喝生水</button>';
  }
  function tipHint(it) { return it && rawOf(it.k) ? '點＝生吃' : it && D.ITEMS[it.k] && D.ITEMS[it.k].type === 'rx' ? '點＝讀' : ''; }
  // 記事「病」頁：現在的病、得過哪些、怎麼得的、用什麼治好
  function tabName() { const n = list().length; return STR.tabName + (n ? ' ' + n : ''); }
  function journalHtml() {
    const x = X(); let h = '<h3>' + STR.tabCur + '</h3>';
    const L0 = list();
    if (!L0.length) h += '<p class="sub">現在沒病。</p>';
    L0.forEach((c) => { const L1 = L[c.id]; h += '<div class="jrow skrow" data-testid="sick-cur-' + c.id + '"><span class="stc skc sk-' + c.sev + '"><b>' + L1.g + '</b></span><div><b>' + L1.name + '・' + STR.sev[c.sev] + '</b>　<span class="sub">第 ' + c.day + ' 日得的（' + howText(c.how) + '）</span><p>' + esc(fxText(c.id, c.sev)) + '</p><p class="jade">治法：' + esc(L1.cureTxt) + '；或到藥鋪、藥攤、傷兵帳看診' + (c.sev === 'light' ? '；在客棧或營房睡一晚可能自己好' : '；重症不會自己好') + '</p></div></div>'; });
    h += '<h3>' + STR.tabHist + '</h3>';
    if (!x.hist.length) h += '<p class="sub">' + STR.tabNone + '</p>';
    x.hist.slice().reverse().forEach((e, i) => { h += '<div class="skhist" data-testid="sick-hist-' + i + '"><b>' + L[e.id].name + '</b><span>第 ' + e.day + ' 日・' + howText(e.how) + '・' + STR.sev[e.sev] + '</span><span class="' + (e.cure ? 'jade' : 'red') + '">' + (e.cure ? '第 ' + e.cday + ' 日' + e.cure : '還沒好') + '</span></div>'; });
    return h;
  }
  function howText(how) { const [k, a] = String(how).split(':'); return tx(STR.how[k] || k, { item: a && D.ITEMS[a] ? D.ITEMS[a].name : '' }); }
  function uiAct(v) { if (v === 'drink') return drink(); return false; }

  const api = {
    // 規則
    list, has, trigger, give, cure, chance, medOf, cureTier, treat, wouldTreat, medUsed, useOther, rawOf, rawFoods, drink, canDrink,
    hpMult, speedMult, hitAdd, eatMult, travelBlock, combatEnd, woundCheck: combatEnd, patched, service, diagFee, beginSleep, endSleep, afterPass, morning,
    walk: (on) => { WALK = !!on; }, X, fxOf, yiAdd, // yiAdd：時疫疫區的累積（給病人下藥一次算 1 小時，js/evt_plague.js）
    // 畫面
    chips, bldBtn, wildHtml, drinkBtn, tipHint, tabName, journalHtml, howText, uiAct,
    off: (on) => { OFF = on !== false; }, isOff: () => OFF,
  };
  G._attachSick(api);
  G._debug.noSick = api.off; // 測試用（不存檔）：比照 _debug.calmWx
  return api;
})();
