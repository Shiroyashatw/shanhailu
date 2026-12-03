/* 《山海錄》生活系統合成引擎（DEV-CRAFT；依據 docs/specs/SPEC-CRAFT.md 第 8.1 節）
 * 引擎不認得「藥」：它只吃 js/craft_data.js 的一份技能資料表（性、相剋、材料、引子與形態、工法、器具、
 * 性→效果、圖譜、詞綴、圖鑑名）。加總與相剋、主性副性與強度、稀有度、變異與詞綴、圖譜比對與悟出、方向提示、
 * 隱藏性的發現、煉壞與炸爐、圖鑑紀錄、熟練成長、合成面板，都在這裡。
 * 遊戲狀態（行囊、時間、生命、日誌）一律透過 game.js 交進來的 host 介面操作，引擎不直接碰 SHL。
 * 新增一種生活技能＝在 SHL_CRAFT_DATA.SKILLS 多一份表（或 SHL_CRAFT.register），不用改這個檔。
 */
'use strict';

window.SHL_CRAFT = (function () {
  const CD = window.SHL_CRAFT_DATA;
  const D = window.SHL_DATA;
  let H = null; // host（game.js 綁上來）
  function bind(host) { H = host; }
  function K(id) { const k = CD.SKILLS[id]; if (!k) throw new Error('沒有這個生活技能：' + id); return k; }
  function skills() { return Object.keys(CD.SKILLS); }
  // 測試與之後的技能包：臨時註冊一份技能資料表
  function register(id, table) { table.id = id; CD.SKILLS[id] = table; return table; }
  function unregister(id) { delete CD.SKILLS[id]; }
  const r2 = (x) => Math.round(x * 100) / 100;
  const GM = (q) => (CD.GRADES[q || 'white'] || CD.GRADES.white).mult;
  const gName = (q) => (CD.GRADES[q || 'white'] || CD.GRADES.white).name;
  const gIdx = (q) => CD.GRADE_ORDER.indexOf(q || 'white');
  const leadsOf = (R) => (R.lead == null ? null : Array.isArray(R.lead) ? R.lead : [R.lead]);
  // DEV-CRAFT2：資料表可掛的處理器（hooks）與選填欄位一律從這裡取，煉藥表沒填就走原本的路
  const HK = (T, name) => (T.hooks && typeof T.hooks[name] === 'function' ? T.hooks[name] : null);
  const SX = (T, k, d) => (T.S && T.S[k] !== undefined ? T.S[k] : d); // 介面字串（沒填用煉藥原本的字）
  // 「不算件數」的輔料（打造的硬木、獸筋）：圖樣的最少用料只數其他材料
  const coreCount = (T, input) => (input || []).reduce((a, x) => a + (x && x.n && !(T.auxMats || []).includes(x.k) ? x.n : 0), 0);
  // 成品／圖譜的圖示：圖譜可指定 ic；有舊物品就用它的圖；否則「cf_形態_主性」
  function recipeIcon(T, R, form) {
    if (R.ic) return R.ic;
    if (R.out && D.ITEMS[R.out]) return D.ITEMS[R.out].ic || R.out;
    const L0 = leadsOf(R), M = R.method && T.methods[R.method];
    return 'cf_' + ((M && M.form) || form || (L0 && T.leads[L0[0]].form) || Object.keys(T.forms)[0]) + '_' + R.main;
  }

  // ================= 材料的性 =================
  function isMat(sk, k) { return !!(k && K(sk).mats[k]); }
  // 帶品級的性（傳奇多一種性）
  function matProps(sk, k, q) {
    const T = K(sk), base = (T.mats[k] || []).map((x) => x.slice());
    if (q === 'legend' && T.legendExtra) base.push(T.legendExtra.slice());
    return base;
  }
  // ================= 存檔欄位（缺欄位以預設補；不升 SCHEMA） =================
  function rec(sk) {
    const S = H.S();
    if (!S.crafts || typeof S.crafts !== 'object') S.crafts = {};
    let r = S.crafts[sk];
    if (!r || typeof r !== 'object') r = S.crafts[sk] = {};
    if (!r.know || typeof r.know !== 'object') r.know = {};
    if (!r.made || typeof r.made !== 'object') r.made = {};
    if (!Array.isArray(r.learned)) r.learned = [];
    if (!r.broken || typeof r.broken !== 'object') r.broken = {};
    if (typeof r.blasts !== 'number') r.blasts = 0;
    if (typeof r.tastes !== 'number') r.tastes = 0;
    if (typeof r.n !== 'number') r.n = 0;
    if (!Array.isArray(r.pages)) r.pages = [];
    if (!Array.isArray(r.wait)) r.wait = []; // DEV-CRAFT2：要隔日才能取的成品（醃）
    return r;
  }
  function knownList(sk) {
    const T = K(sk), S = H.S();
    if (T.recipesKey) { if (!Array.isArray(S[T.recipesKey])) S[T.recipesKey] = T.recipes.filter((r) => r.src && r.src.start).map((r) => r.id); return S[T.recipesKey]; }
    const r = rec(sk); if (!Array.isArray(r.recipes)) r.recipes = T.recipes.filter((x) => x.src && x.src.start).map((x) => x.id); return r.recipes;
  }
  function sess(sk) {
    const T = K(sk), S = H.S();
    let s;
    if (T.sessKey) { if (!S[T.sessKey] || typeof S[T.sessKey] !== 'object') S[T.sessKey] = {}; s = S[T.sessKey]; }
    else { const r = rec(sk); if (!r.sess) r.sess = {}; s = r.sess; }
    if (!Array.isArray(s.slots)) s.slots = [];
    while (s.slots.length < T.maxSlots) s.slots.push(null);
    if (s.slots.length > T.maxSlots) s.slots.length = T.maxSlots;
    if (s.lead === undefined) s.lead = null;
    if (!s.method || !T.methods[s.method]) s.method = T.defaultMethod || T.methodOrder[0];
    if (T.pickRecipe && s.pick === undefined) s.pick = null; // DEV-CRAFT2：先選圖樣再做的技能（打造）
    return s;
  }
  function fields(sk) { rec(sk); sess(sk); knownList(sk); }
  // 一樣材料目前已知的性（第一種一看就知道；傳奇多出的那一種也看得見）
  function knownProps(sk, k) {
    const T = K(sk), list = T.mats[k] || [], r = rec(sk), kn = r.know[k] || [];
    return list.map((x) => x[0]).filter((p, i) => i === 0 || kn.includes(p));
  }
  function unknownCount(sk, k) { return (K(sk).mats[k] || []).length - knownProps(sk, k).length; }
  function learnProp(sk, k, p) {
    const r = rec(sk); if (!r.know[k]) r.know[k] = [];
    if ((K(sk).mats[k] || []).some((x) => x[0] === p) && !knownProps(sk, k).includes(p)) { r.know[k].push(p); return true; }
    return false;
  }

  // ================= 合成計算（3.2） =================
  // input: [{k, q, n}]；lead／method 是資料表的 id；opts.known＝只算玩家已知的性（預覽用）
  function compute(sk, input, lead, method, opts) {
    const T = K(sk); opts = opts || {};
    const raw = {}, from = {};
    let count = 0, rareMats = 0, legendMat = false;
    const nOf = {}; // DEV-CRAFT2：每樣材料放了幾件（資料表的處理器要用，例如打造扣輔料的基準）
    input.forEach((x) => {
      if (!x || !x.n) return;
      count += x.n; nOf[x.k] = (nOf[x.k] || 0) + x.n;
      if (gIdx(x.q) >= 2) rareMats += x.n;
      if (x.q === 'legend') legendMat = true;
      const kn = opts.known ? knownProps(sk, x.k) : null;
      matProps(sk, x.k, x.q).forEach(([p, v], i) => {
        const legendX = x.q === 'legend' && i >= (T.mats[x.k] || []).length;
        if (kn && !kn.includes(p) && !legendX) return;
        raw[p] = (raw[p] || 0) + v * x.n * (legendX ? 1 : GM(x.q)); // 傳奇多出的那一種性不再乘品級倍率
        (from[p] = from[p] || []).push(x.k);
      });
    });
    const pts = Object.assign({}, raw);
    // DEV-CRAFT2：引子本身帶的性（烹食的酒＝暖 +2、打造的雪水＝鋒 +2；負值＝扣）
    const LD = lead && T.leads[lead];
    if (LD && LD.add && count) Object.keys(LD.add).forEach((p) => { pts[p] = (pts[p] || 0) + LD.add[p]; });
    // 相剋：依序兩兩相減，留下多的那邊
    (T.oppose || []).forEach(([a, b]) => { const m = Math.min(pts[a] || 0, pts[b] || 0); if (m > 0) { pts[a] -= m; pts[b] -= m; } });
    // 工法
    const M = method && T.methods[method];
    if (M) {
      if (M.all) Object.keys(pts).forEach((p) => { pts[p] *= M.all; }); // DEV-CRAFT2：各性一起乘（粗鍛 ×0.75、百鍛 ×1.25）
      Object.keys(M.boost || {}).forEach((p) => { if (pts[p]) pts[p] *= M.boost[p]; });
      Object.keys(M.add || {}).forEach((p) => { if (count) pts[p] = (pts[p] || 0) + M.add[p]; });
    }
    // 靈：其他性各 +boostPer／點
    const L = T.boostProp ? pts[T.boostProp] || 0 : 0;
    if (L > 0) Object.keys(pts).forEach((p) => { if (p !== T.boostProp) pts[p] *= 1 + L * T.boostPer; });
    Object.keys(pts).forEach((p) => { pts[p] = r2(pts[p]); if (pts[p] <= 0) delete pts[p]; });
    const eff = T.order.filter((p) => !(T.effectless || []).includes(p) && pts[p]);
    let main = null;
    eff.forEach((p) => { if (pts[p] >= T.mainMin && (main === null || pts[p] > pts[main])) main = p; });
    const subs = main ? eff.filter((p) => p !== main && pts[p] >= T.subMin).sort((a, b) => pts[b] - pts[a] || T.order.indexOf(a) - T.order.indexOf(b)).slice(0, T.subMax) : [];
    const L2 = leadsOf({ lead }) || [];
    // 形態：引子決定（煉藥）；工法有 form 時由工法決定（烹食：煮＝湯）
    const form = M && M.form ? M.form : lead && T.leads[lead] ? T.leads[lead].form || null : null;
    const res = { sk, raw, pts, main, subs, tier: main ? tierOf(T, pts[main]) : null, mixed: !main && count > 0, form, lead: L2[0] || null, method: method || null, count, rareMats, legendMat, from, core: coreCount(T, input), n: nOf };
    const th = HK(T, 'tier'); if (th) res.tier = th(res); // DEV-CRAFT2：強度另有算法的技能（打造看超過基準的點數）
    return res;
  }
  function tierOf(T, v) { let t = T.tiers[0].name; T.tiers.forEach((x) => { if (v >= x.min) t = x.name; }); return t; }

  // ================= 圖譜比對（4.1） =================
  // opts.picked：玩家指定了這張圖譜（打造的圖樣），不看主性，只看其他條件
  function misses(sk, R, res, input, opts) {
    const out = [], T = K(sk);
    if (!(opts && opts.picked) && R.main) {
      if (res.main !== R.main) out.push('main');
      else if ((res.pts[R.main] || 0) < R.min) out.push('min');
    }
    if ((R.subs || []).some((p) => !res.subs.includes(p) && !(res.pts[p] >= T.subMin))) out.push('subs');
    // DEV-CRAFT2：其他性的最低點數（山藥燉肉：補 ≥1）、最少用料件數、必要材料（弓要硬木、獸筋）
    if (R.props && Object.keys(R.props).some((p) => !((res.pts[p] || 0) >= R.props[p]))) out.push('props');
    if (R.minCount && coreCount(T, input) < R.minCount) out.push('count');
    if (R.items && Object.keys(R.items).some((k) => (input || []).reduce((a, x) => a + (x && x.k === k ? x.n : 0), 0) < R.items[k])) out.push('items');
    const L = leadsOf(R); if (L && !L.includes(res.lead)) out.push('lead');
    if (R.method && R.method !== res.method) out.push('method');
    if (R.jun && !(input || []).some((x) => x && x.k === R.jun && x.n > 0)) out.push('jun');
    return out;
  }
  // 符合全部條件的圖譜，條件越多、品級越高的排前面
  function matches(sk, res, input) {
    const T = K(sk), gi = (g) => Object.keys(T.recipeGrades).indexOf(g);
    const spec = (R) => 1 + (R.subs || []).length + (R.method ? 1 : 0) + (R.jun ? 1 : 0);
    return T.recipes.filter((R) => !misses(sk, R, res, input).length).sort((a, b) => spec(b) - spec(a) || gi(b.grade) - gi(a.grade));
  }
  function recipe(sk, rid) { return K(sk).recipes.find((r) => r.id === rid) || null; }
  // 圖譜的基準：照建議配方、材料的基本品級（大多是凡品），這張圖譜要求的工法（不拘的話用 method）算出來的主性點數
  function refPts(sk, R, method) {
    const T = K(sk), L = leadsOf(R) ? leadsOf(R)[0] : T.leadOrder.find((id) => T.leads[id].free === true) || null;
    const res = compute(sk, Object.keys(R.mats).map((k) => ({ k, q: (D.ITEMS[k] && D.ITEMS[k].grade) || 'white', n: R.mats[k] })), L, R.method || method);
    return res.pts[R.main] || R.min;
  }

  // ================= 成品（3.3、5） =================
  function modeOf(T, form, main) {
    const F = T.forms[form]; if (!F) return 'drink';
    if (F.mode === 'apply' && main && (T.hitProps || []).includes(main)) return 'throw';
    if (F.mode === 'coat' && !(main && (T.hitProps || []).includes(main))) return 'apply';
    return F.mode;
  }
  function addFx(o, k, v) { o[k] = (o[k] || 0) + v; }
  function roundFx(T, use, hit) {
    Object.keys(use).forEach((k) => {
      if (k === 'sleep') use[k] = Math.round(use[k] * 2) / 2;
      else if (k === 'corrupt') use[k] = use[k] > 0 ? Math.max(1, Math.round(use[k])) : Math.round(use[k]);
      else if (k === 'maxhpMins') use[k] = Math.round(use[k]);
      else if (k === 'unbleed' || k === 'cure' || k === 'oil') use[k] = use[k] ? 1 : 0;
      else use[k] = Math.round(use[k]);
      if (!use[k]) delete use[k];
    });
    Object.keys(hit).forEach((k) => {
      if (/Turns$/.test(k)) return;
      hit[k] = r2(Math.min(T.hitCap[k] || 0.95, hit[k]));
      if (!(hit[k] > 0)) delete hit[k];
    });
  }
  // 自由配的效果：主性＋副性（雜湯是所有性各三成）
  function freeFx(T, res, mode) {
    const use = {}, hit = {};
    const one = (p, v, mul) => {
      const E = T.effects[p] || {};
      if (mode === 'coat' || mode === 'throw') { Object.keys(E.hit || {}).forEach((k) => addFx(hit, k, E.hit[k] * v * mul)); return; }
      Object.keys(E.self || {}).forEach((k) => addFx(use, k, E.self[k] * v * mul));
      Object.keys(E.flag || {}).forEach((k) => { if (v >= T.subMin) use[k] = 1; });
      if (E.big && v >= E.big.at) { addFx(use, 'maxhp', E.big.maxhp * v * mul); use.maxhpMins = E.big.mins; }
    };
    if (res.mixed) Object.keys(res.pts).forEach((p) => { if (!(T.effectless || []).includes(p)) one(p, res.pts[p], T.N.mixed); });
    else { one(res.main, res.pts[res.main], 1); res.subs.forEach((p) => one(p, res.pts[p], 1)); }
    return { use, hit };
  }
  function valueOf(T, use, hit) {
    const C = T.N.priceCoef; let v = 0;
    Object.keys(use).forEach((k) => { if (C[k] !== undefined && k !== 'corrupt') v += Math.abs(use[k]) * C[k]; else if (k === 'corrupt' && use[k] > 0) v += use[k] * C.corrupt; });
    Object.keys(hit).forEach((k) => { const c = k === 'sleep' ? C.sleepHit : C[k]; if (c !== undefined && !/Turns$/.test(k)) v += hit[k] * c; });
    return Math.max(0, r2(v));
  }
  function hashStr(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); }
  function nameOf(T, res, R) {
    if (R) return R.name;
    const F = T.forms[res.form] || { name: '' };
    if (res.mixed || !res.main) return T.S.mixed + F.name;
    const P = T.props[res.main];
    return (res.subs.length ? T.props[res.subs[0]].c + P.c : P.solo) + F.name;
  }
  // 產出一份成品（決定性的部分）：res 已含煉壞後的點數；R＝照的圖譜（null＝自由配）；grade、aff 由 roll 決定
  function product(sk, res, R, grade, aff, uq) {
    const T = K(sk), F = T.forms[res.form];
    const mode = modeOf(T, res.form, R ? R.main : res.main);
    let use = {}, hit = {};
    const gf = T.gradeFx[grade] || 1, sha = aff.includes('shaqi') ? T.affixN.shaMul : 1;
    if (R) {
      const scale = (res.pts[R.main] || 0) / refPts(sk, R, res.method);
      Object.keys(R.use || {}).forEach((k) => { use[k] = ['oil', 'cure', 'unbleed'].includes(k) ? R.use[k] : R.use[k] * scale * gf * sha; });
      Object.keys(R.hit || {}).forEach((k) => { hit[k] = /Turns$/.test(k) ? R.hit[k] : R.hit[k] * scale * gf * sha; });
    } else {
      const fx = freeFx(T, res, mode);
      const mul = (F ? F.mult : 1) * T.N.free * gf * sha;
      Object.keys(fx.use).forEach((k) => { use[k] = k === 'maxhpMins' || ['unbleed', 'cure'].includes(k) ? fx.use[k] : fx.use[k] * mul; });
      Object.keys(fx.hit).forEach((k) => { hit[k] = fx.hit[k] * mul; });
      if (F && F.extra && (mode === 'drink' || mode === 'apply')) Object.keys(F.extra).forEach((k) => addFx(use, k, F.extra[k]));
    }
    if (mode === 'coat' && !use.oil) use.oil = 1;
    // 3.4：煞 ≥ sideAt 帶副作用（服用加侵蝕）
    const side = (res.pts.sha || 0) >= T.N.sideAt ? Math.floor(res.pts.sha / 2) : 0;
    if (side && mode !== 'coat' && mode !== 'throw') addFx(use, 'corrupt', side);
    roundFx(T, use, hit);
    Object.keys(T.hitTurns).forEach((k) => { if (hit[k] && !hit[k + 'Turns']) hit[k + 'Turns'] = T.hitTurns[k]; });
    const named = !!R;
    const spike = !!((R && R.spike) || (F && F.spike && res.main && F.spike.includes(res.main)));
    const val = r2(valueOf(T, use, hit) / gf);
    const plain = named && R.out && D.ITEMS[R.out] && grade === 'white' && !aff.length && !uq && !side && sameFx(use, D.ITEMS[R.out].use) && (!R.hit || sameFx(hit, Object.assign({ poisonTurns: T.hitTurns.poison }, R.hit)));
    const m = {
      sk, name: nameOf(T, res, R), rid: R ? R.id : null, named, grade, form: res.form, mode, main: res.main, subs: res.subs.slice(), tier: res.tier || (res.mixed ? '雜' : null),
      pts: {}, use, hit, aff: aff.slice(), uq: uq || null, side, spike, val,
      ic: R && (R.ic || (R.out && D.ITEMS[R.out])) ? recipeIcon(T, R, res.form) : 'cf_' + res.form + '_' + (res.main || 'za'),
      g: R ? R.g : res.main ? T.props[res.main].c : T.S.mixed,
    };
    [res.main].concat(res.subs).forEach((p) => { if (p) m.pts[p] = res.pts[p]; });
    const post = HK(T, 'post'), keep = post ? post(m, res, R) : false; // DEV-CRAFT2：成品的補充欄位（烹食：增益持續多久看強度）；回 true＝一定留 m（DEV-DARK-b：藥印）
    m.id = hashStr(JSON.stringify([m.name, m.grade, m.form, m.use, m.hit, m.aff, m.uq, m.side, m.spike].concat(m.sign ? [m.sign.f, m.sign.mark] : []))); // 打不打藥印的不疊在一起
    return { m, plain: plain && !keep, k: R && R.out ? R.out : F ? F.item : 'dregs' };
  }
  function sameFx(a, b) {
    a = a || {}; b = b || {};
    const ka = Object.keys(a).filter((k) => a[k]), kb = Object.keys(b).filter((k) => b[k]);
    return ka.length === kb.length && ka.every((k) => a[k] === b[k]);
  }
  // 稀有度（5.1）：基礎看強度；升一級看器具變異、稀有以上材料、靈；照圖譜不低於保底；傳奇只有古方或傳奇材料
  function rollGrade(sk, res, R, station, roll) {
    const T = K(sk);
    let grade = 'white';
    if (res.tier) { const dist = T.tierGrade[res.tier]; let u = roll('grade'), acc = 0; for (const g of Object.keys(dist)) { acc += dist[g]; if (u < acc) { grade = g; break; } } }
    // DEV-CRAFT2：推升稀有度的性可另指定（upProp；打造的靈不加數值、只推稀有度）；工法可讓升級機率加倍（upMul）或封頂（maxGrade）
    const M = res.method && T.methods[res.method];
    const up = ((station ? station.mut : 0) + res.rareMats * T.N.upRareMat + (res.pts[T.upProp || T.boostProp] || 0) * T.N.upLing) * (M && M.upMul ? M.upMul : 1);
    let maxG = R && R.grade === 'gu' || res.legendMat ? 'legend' : 'rare';
    if (T.maxGrade && gIdx(T.maxGrade) < gIdx(maxG)) maxG = T.maxGrade;
    if (M && M.maxGrade && gIdx(M.maxGrade) < gIdx(maxG)) maxG = M.maxGrade;
    if (gIdx(grade) > gIdx(maxG)) grade = maxG;
    if (roll('up') < up && gIdx(grade) < gIdx(maxG)) grade = CD.GRADE_ORDER[gIdx(grade) + 1];
    if (R) { const fl = T.recipeGrades[R.grade].floor; if (gIdx(fl) > gIdx(grade) && gIdx(fl) <= gIdx(maxG)) grade = fl; }
    if (res.legendMat && R && R.grade === 'gu' && maxG === 'legend') grade = 'legend';
    return grade;
  }
  function affixesFor(sk, res, mode, grade, roll, R) {
    const T = K(sk), F = T.forms[res.form] || {};
    const n = T.gradeAffix[grade] || 0; if (!n) return [];
    const present = [res.main].concat(res.subs).filter(Boolean);
    const fxKeys = R ? Object.keys(R.use || {}) : Object.keys(freeFx(T, res, mode).use);
    const spike = (R && R.spike) || (F.spike && F.spike.includes(res.main));
    const pool = Object.keys(T.affixes).filter((id) => {
      const nd = T.affixes[id].need || {};
      if (nd.modes && !nd.modes.includes(mode) && !(spike && nd.modes.includes('spike'))) return false;
      if (nd.keys && !nd.keys.some((k) => fxKeys.includes(k))) return false;
      if (nd.combat && !F.combat) return false;
      if (nd.sha && !((res.pts.sha || 0) >= nd.sha)) return false;
      return true;
    });
    const out = [];
    while (out.length < n && pool.length) {
      const w = pool.map((id) => ((T.affixes[id].bias || []).some((p) => present.includes(p) || (p === 'sha' && res.pts.sha >= 4) || (p === T.boostProp && res.pts[p] > 0)) ? T.affixN.biasW : 1));
      let u = roll('aff' + out.length) * w.reduce((a, b) => a + b, 0), i = 0;
      for (; i < w.length - 1; i++) { u -= w[i]; if (u < 0) break; }
      out.push(pool.splice(i, 1)[0]);
    }
    return out;
  }

  // ================= 器具（6.1） =================
  // DEV-CRAFT2：一個地方可能同時有好幾種器具（野外＝營火＋行腳鍋），先列出這裡有的，再依工法挑一個。
  // 器具欄位：item 隨身物品｜bld 城鎮設施種類（bids 限定哪幾棟）｜fire 營火本身（野外有火就能用）；
  //          needFire 要營火、fee 每次的費用、methods 能用的工法（沒填＝都能用）
  // stoveC：鎮上 gd11 灶台（peng）／藥爐（yao）的家具入口（js/sites.js atSite 記在 siteHome.fac）；野外 siteHome 是空的
  const facHere = (sk) => { const h = H.S().siteHome; return !!h && h.fac === sk; };
  const facKey = () => 'fac:' + H.S().siteHome.id;
  function stationsHere(sk) {
    const T = K(sk), f = H.facts(), X = D.CAMP_STR || {}, out = [];
    const broken = (st, key) => !!rec(sk).broken[key || st.id];
    if (f.scene === 'town') {
      T.stations.filter((s) => s.bld && f.bld && s.bld === f.bld.type && (!s.bids || s.bids.includes(f.bid))).forEach((st) => {
        const key = 'bld:' + f.bid, br = broken(st, key);
        const o = Object.assign({}, st, { src: 'bld', key, name: f.bld.name, sname: st.name, ok: f.open && !br, broken: br, why: !f.open ? SX(T, 'shut', X.stoveShut) : br ? T.S.broken : '' });
        if (HK(T, 'station') && o.ok) HK(T, 'station')(o); // DEV-FORGE：行會的階級限制與加成（js/route_forge.js：匠徒以上才能用爐、爐匠免爐火費）
        out.push(o);
      });
    } else if (f.scene === 'wild') {
      // stoveC：鎮上 gd11 的灶台／藥爐（facHere）＝設施：當作有火；這裡一件器具都沒有時，當作帶著最基本的那件隨身器具（表上最後一件，藥＝行腳藥爐）。數值照那件，不另訂
      const fac = facHere(sk), fire = f.fire || fac, has = (s) => (s.item && H.count(s.item) > 0) || s.fire;
      const base = fac && !T.stations.some(has) ? T.stations.filter((s) => s.item).pop() : null;
      T.stations.filter((s) => has(s) || s === base).forEach((st) => {
        // UIC-T1：鎮上家具有自己的壞損記號（fac:地點），炸了不寫到行囊的器具（item:stove）
        const key = fac ? facKey() : st.item ? 'item:' + st.item : 'fire', br = broken(st, key), needF = st.needFire || st.fire;
        out.push(Object.assign({}, st, { src: st.item ? 'pack' : 'fire', key, sname: st.name, ok: (!needF || fire) && !br, broken: br, why: br ? T.S.broken : needF && !fire ? SX(T, 'needFire', X.needFire) : '' }));
      });
    }
    return out;
  }
  function station(sk) {
    const T = K(sk), f = H.facts(), X = D.CAMP_STR || {}, list = stationsHere(sk);
    if (!list.length) {
      const fb = f.scene === 'wild' ? T.stations[T.stations.length - 1] : f.scene === 'town' ? T.stations[0] : { slots: 3, cap: 6 };
      return { ok: false, src: null, why: SX(T, 'noStation', X.needStove || ('要有' + T.station)), slots: fb.slots, cap: fb.cap };
    }
    if (!list.some((x) => x.methods)) return list[0]; // 煉藥：照原本，第一個就是
    const m = sess(sk).method;
    return list.find((x) => x.ok && (!x.methods || x.methods.includes(m))) || list.find((x) => x.ok) || list[0];
  }
  // 這裡能用的工法（所有能用的器具的工法聯集）
  function methodsHere(sk) {
    const T = K(sk), list = stationsHere(sk).filter((x) => x.ok);
    if (!list.length || !list.some((x) => x.methods)) return T.methodOrder.slice();
    return T.methodOrder.filter((id) => list.some((x) => !x.methods || x.methods.includes(id)));
  }
  // 藥引能不能用（水：城鎮設施一律有；野外看地點或水囊；stoveC：鎮上 gd11 灶台／藥爐入口當作有水，水囊不扣，本來就不會用完）
  function leadInfo(sk, id) {
    const T = K(sk), L = T.leads[id]; if (!L) return { ok: false, n: 0 };
    if (L.free) { const ok = L.free === true || H.freeLead(L.free) || facHere(sk); return { ok, n: ok ? Infinity : 0, free: true }; } // DEV-CRAFT2：free: true＝不用東西（烹食的「無」）
    const n = H.count(L.item); return { ok: n > 0, n };
  }

  // ================= 投料（合成面板的狀態） =================
  function sameMats(mats, input) {
    const a = {}; input.forEach((x) => { a[x.k] = (a[x.k] || 0) + x.n; });
    const ka = Object.keys(a), km = Object.keys(mats);
    return ka.length === km.length && km.every((k) => a[k] === mats[k]);
  }
  function slotKey(x) { return x ? x.k + '|' + (x.q || 'white') : ''; }
  function inputOf(sk) { return sess(sk).slots.filter(Boolean).map((x) => ({ k: x.k, q: x.q || 'white', n: x.n })); }
  function used(sk, k, q) { return sess(sk).slots.reduce((a, x) => a + (x && x.k === k && (x.q || 'white') === (q || 'white') ? x.n : 0), 0); }
  function total(sk) { return sess(sk).slots.reduce((a, x) => a + (x ? x.n : 0), 0); }
  function sync(sk) {
    const s = sess(sk), st = station(sk);
    s.slots.forEach((x, i) => {
      if (!x) return;
      const have = H.countMat(x.k, x.q || 'white');
      if (have <= 0 || i >= st.slots) s.slots[i] = null; else if (x.n > have) x.n = have;
    });
    if (s.lead && !T_lead(sk, s.lead)) s.lead = null;
    // DEV-CRAFT2：這裡的器具不會這個工法時，換成會的第一個
    const mh = methodsHere(sk); if (mh.length && !mh.includes(s.method)) s.method = mh[0];
  }
  function T_lead(sk, id) { return !!K(sk).leads[id]; }
  function defaultLead(sk) {
    const T = K(sk), s = sess(sk);
    if (s.lead && leadInfo(sk, s.lead).ok) return;
    const free = T.leadOrder.find((id) => T.leads[id].free && leadInfo(sk, id).ok);
    if (!s.lead && free) s.lead = free;
  }
  function add(sk, k, n, slot, q) {
    const T = K(sk), S = H.S(); if (S.dead || S.combat) return false;
    n = n === undefined ? 1 : n;
    if (!isMat(sk, k)) { H.log((k && D.ITEMS[k] ? D.ITEMS[k].name : '這樣東西') + '不是' + T.name + '的材料，不能放進' + T.station + '。', 'bad'); H.emit(); return false; }
    sync(sk);
    if (!q) q = CD.GRADE_ORDER.find((g) => H.countMat(k, g) - used(sk, k, g) > 0) || 'white';
    const st = station(sk), s = sess(sk), sl = s.slots;
    let i = sl.findIndex((x, j) => j < st.slots && x && x.k === k && (x.q || 'white') === q);
    if (i < 0) i = slot !== undefined && slot >= 0 && slot < st.slots && !sl[slot] ? slot : sl.findIndex((x, j) => j < st.slots && !x);
    if (i < 0) { H.log(st.slots + ' 個投料格都滿了。', 'bad'); H.emit(); return false; }
    const room = Math.min(st.cap - total(sk), H.countMat(k, q) - used(sk, k, q));
    const m = Math.min(n, room);
    if (m <= 0) { H.log(total(sk) >= st.cap ? T.station + '最多放 ' + st.cap + ' 件。' : '行囊裡的' + D.ITEMS[k].name + '都放進去了。', 'bad'); H.emit(); return false; }
    if (sl[i]) sl[i].n += m; else sl[i] = q === 'white' ? { k, n: m } : { k, q, n: m };
    defaultLead(sk);
    H.commit(); return true;
  }
  function take(sk, i) { const s = sess(sk), x = s.slots[i]; if (!x) return; x.n -= 1; if (x.n <= 0) s.slots[i] = null; H.commit(); }
  function clear(sk) { const s = sess(sk); s.slots = s.slots.map(() => null); H.commit(); }
  function setLead(sk, id) { const s = sess(sk); if (!K(sk).leads[id]) return; s.lead = id; H.commit(); }
  function setMethod(sk, id) { if (!K(sk).methods[id]) return; sess(sk).method = id; H.commit(); }
  // 圖譜缺什麼（建議配方的材料＋藥引）
  function lack(sk, R) {
    const T = K(sk), out = Object.keys(R.mats).filter((k) => H.count(k) < R.mats[k]).map((k) => D.ITEMS[k].name + ' ' + H.count(k) + '/' + R.mats[k]);
    const L = leadsOf(R);
    if (L && !L.some((id) => leadInfo(sk, id).ok)) { const L0 = T.leads[L[0]]; out.push(L0.free ? L0.name : D.ITEMS[L0.item].name + ' 0/1'); }
    return out;
  }
  function fill(sk, rid) {
    const T = K(sk), R = recipe(sk, rid);
    if (!R || !knownList(sk).includes(rid)) return false;
    const lk = lack(sk, R);
    if (lk.length) { H.log('材料不足：' + lk.join('、'), 'bad'); H.emit(); return false; }
    const s = sess(sk);
    s.slots = s.slots.map(() => null);
    // 先用凡品（凡品不夠才用好的）
    let i = 0;
    Object.keys(R.mats).forEach((k) => {
      let need = R.mats[k];
      CD.GRADE_ORDER.forEach((g) => { const m = Math.min(need, H.countMat(k, g)); if (m > 0 && i < T.maxSlots) { s.slots[i++] = g === 'white' ? { k, n: m } : { k, q: g, n: m }; need -= m; } });
    });
    const L = leadsOf(R); if (L) s.lead = L.find((id) => leadInfo(sk, id).ok) || L[0]; else defaultLead(sk);
    if (R.method) s.method = R.method;
    if (T.pickRecipe) s.pick = R.id;
    H.commit(); return true;
  }
  // DEV-CRAFT2：先選圖樣的技能（打造）：點圖樣＝選它（料夠就順便填料）；rid 空＝自由打
  function pick(sk, rid) {
    const T = K(sk), s = sess(sk);
    if (!T.pickRecipe) return fill(sk, rid);
    if (!rid) { s.pick = null; H.commit(); return true; }
    const R = recipe(sk, rid); if (!R || !knownList(sk).includes(rid)) return false;
    if (!lack(sk, R).length) return fill(sk, rid);
    s.pick = rid; H.log('選了圖樣「' + R.name + '」。材料不足：' + lack(sk, R).join('、'), 'bad'); H.commit(); return true;
  }
  // DEV-CRAFT2：在設施裡付錢學圖譜（R.src.teach = { at: [建築 id], type: 建築種類, cost }）
  function teachable(sk) {
    const T = K(sk), f = H.facts(), kl = knownList(sk);
    if (f.scene !== 'town' || !f.bld) return [];
    return T.recipes.filter((R) => { const t = R.src && R.src.teach; return t && !kl.includes(R.id) && ((t.at && t.at.includes(f.bid)) || (t.type && t.type === f.bld.type)); });
  }
  function learnAt(sk, rid) {
    const T = K(sk), S = H.S(); if (S.dead || S.combat) return false;
    const R = teachable(sk).find((x) => x.id === rid); if (!R) return false;
    if (!H.facts().open) { H.shopShut(); return false; }
    if (!H.pay(R.src.teach.cost)) return false;
    knownList(sk).push(R.id);
    H.gainProf(T.prof, T.N.xp.learn / 2);
    H.log('學會了' + T.recipeGrades[R.grade].name + '「' + R.name + '」（' + R.src.teach.cost + ' 兩，已記進' + T.dexName + '）', 'good');
    H.commit(); return true;
  }
  // DEV-CRAFT2：取出放著等的成品（醃：隔日才能取；在同一個器具取）
  function waiting(sk) {
    const r = rec(sk), st = station(sk), day = H.day();
    return r.wait.map((w, i) => Object.assign({ i, ready: w.ready <= day, here: w.key === st.key }, w));
  }
  function collect(sk) {
    const r = rec(sk), st = station(sk), day = H.day(), S = H.S(); if (S.dead || S.combat) return false;
    const got = r.wait.filter((w) => w.key === st.key && w.ready <= day);
    if (!got.length) { const w = r.wait.find((x) => x.key === st.key); H.log(w ? w.name + '還要等到第 ' + w.ready + ' 日才能取。' : '這裡沒有放著的東西。', 'bad'); H.emit(); return false; }
    r.wait = r.wait.filter((w) => got.indexOf(w) < 0);
    got.forEach((w) => { w.items.forEach((it) => H.addItem(it)); H.log('取出' + w.name + ' ×' + w.items.reduce((a, it) => a + (it.n || 1), 0) + '。', 'good'); });
    H.commit(); return true;
  }
  // 給介面與測試：器具、投料、藥引、火候、實際對上的圖譜（mode／recipe）與只用已知性的預覽（preview）
  function info(sk) {
    const T = K(sk);
    sync(sk);
    const s = sess(sk), st = station(sk), input = inputOf(sk), kl = knownList(sk);
    const res = compute(sk, input, s.lead, s.method);
    const pres = compute(sk, input, s.lead, s.method, { known: true });
    let actual, guess, pickMiss = [];
    if (T.pickRecipe) {
      // DEV-CRAFT2：先選圖樣的技能：只看選的那張圖樣（不看主性）；沒選＝自由打
      const PR = s.pick ? recipe(sk, s.pick) : null;
      pickMiss = PR && input.length ? misses(sk, PR, res, input, { picked: true }) : [];
      actual = PR && input.length && kl.includes(PR.id) && !pickMiss.length ? PR : null;
      guess = actual;
    } else {
      actual = input.length ? matches(sk, res, input).find((R) => kl.includes(R.id)) || null : null;
      // 預覽猜成品：投料正好是某張已會圖譜的建議配方（藥引、火候也合）就當作照圖譜；否則只用已知的性去比
      const canon = input.length && s.lead ? T.recipes.find((R) => kl.includes(R.id) && sameMats(R.mats, input) && (!leadsOf(R) || leadsOf(R).includes(s.lead)) && (!R.method || R.method === s.method)) : null;
      guess = canon || (input.length && s.lead ? matches(sk, pres, input).find((R) => kl.includes(R.id)) || null : null);
    }
    const unknown = input.some((x) => unknownCount(sk, x.k) > 0);
    const fname = (L) => (L.form && T.forms[L.form] ? T.forms[L.form].name : L.note || '');
    const leads = T.leadOrder.map((id) => Object.assign({ id, name: T.leads[id].name, form: fname(T.leads[id]), on: s.lead === id }, leadInfo(sk, id)));
    const mh = methodsHere(sk);
    const formName = res.form && T.forms[res.form] ? T.forms[res.form].name : s.lead ? fname(T.leads[s.lead]) || null : null;
    return {
      sk, name: T.name, station: st, slots: s.slots.slice(0, st.slots).map((x) => (x ? Object.assign({}, x) : null)), total: total(sk), max: st.cap,
      pick: T.pickRecipe ? s.pick : undefined, pickMiss, core: coreCount(T, input),
      lead: s.lead, method: s.method, leads, methods: T.methodOrder.filter((id) => mh.includes(id)).map((id) => ({ id, name: T.methods[id].name, on: s.method === id, note: T.methods[id].note || '' })),
      mode: !input.length ? 'empty' : actual ? 'brew' : 'free', recipe: actual,
      preview: { pts: pres.pts, main: pres.main, subs: pres.subs, tier: pres.tier, mixed: pres.mixed, form: formName, recipe: guess, unknown, mode: !input.length ? 'empty' : guess ? 'brew' : 'free' },
    };
  }

  // ================= 煉（brew）：合成一爐 =================
  function roller(sk) {
    const f = H.force && H.force(); let n = 0;
    return (tag) => { if (f && f[tag] !== undefined) return f[tag]; if (f && f.all !== undefined) return f.all; return H.crnd(tag, n++, sk); }; // DEV-CRAFT2：擲骰序號跟著各技能自己的爐數走
  }
  function brew(sk) {
    const T = K(sk), S = H.S(), N = T.N;
    if (S.dead || S.combat) return;
    const hm = window.SHL_MAGIC ? window.SHL_MAGIC.handMul(sk) : 1; if (!hm) { window.SHL_MAGIC.handNo(sk); return H.emit(); } // DEV-MAGIC-d：手廢了做不了或變慢
    const st = station(sk);
    if (!st.ok) { if (st.src === 'bld' && !st.broken && H.shopShut()) return; H.log(st.why + '。', 'bad'); return H.emit(); }
    sync(sk);
    const s = sess(sk), input = inputOf(sk);
    if (!input.length) { H.log(T.station + '裡還沒放材料。', 'bad'); return H.emit(); }
    if (!s.lead) { H.log(T.S.noLead + '。', 'bad'); return H.emit(); }
    const li = leadInfo(sk, s.lead);
    if (!li.ok) { H.log((T.leads[s.lead].free ? T.S.noWater : '身上沒有' + T.leads[s.lead].name) + '。', 'bad'); return H.emit(); }
    // DEV-CRAFT2：器具不會這個工法、先選圖樣的技能條件不足、自由製作的最少件數
    if (st.methods && !st.methods.includes(s.method)) { H.log(st.sname + '不能' + T.methods[s.method].name + '。', 'bad'); return H.emit(); }
    const kl = knownList(sk);
    const res = compute(sk, input, s.lead, s.method);
    let picked = null;
    if (T.pickRecipe && s.pick) {
      picked = recipe(sk, s.pick);
      const ms = picked ? misses(sk, picked, res, input, { picked: true }) : ['main'];
      if (!picked || !kl.includes(picked.id) || ms.length) { H.log((picked ? '照「' + picked.name + '」還差：' + ms.map((m) => T.S.part[m] || m).join('、') + '（' + condText(sk, picked) + '）' : '沒有這張圖樣') + '。', 'bad'); return H.emit(); }
    } else if (T.pickRecipe && T.N.freeMin && res.core < T.N.freeMin) { H.log(SX(T, 'freeMin', '自由製作至少要 ' + T.N.freeMin + ' 件材料') + '。', 'bad'); return H.emit(); }
    if (st.fee && !H.pay(st.fee)) return; // DEV-CRAFT2：爐火費、借灶費
    const roll = roller(sk), r = rec(sk);
    // 先選圖樣的技能：照選的那張；沒選＝自由製作，只看「還沒學過」的圖樣能不能悟出（已學過的不會自動套）
    const pre = T.pickRecipe ? (picked ? [picked] : matches(sk, res, input).filter((x) => !kl.includes(x.id)).sort((a, b) => (b.minCount || 0) - (a.minCount || 0))) : matches(sk, res, input);
    // 煉藥 25 省料、50 雙產（現況；用 S.rng，順序不變）
    const P = N.perks || {};
    const sv = input.find((x) => x.n > 1);
    const saved = P.save && H.perk(T.prof, P.save.lv) && !!sv && H.rnd() < P.save.p;
    const dbl = P.dbl && H.perk(T.prof, P.dbl.lv) && H.rnd() < P.dbl.p;
    input.forEach((x) => H.removeMat(x.k, x.q, x.n - (saved && x === sv ? 1 : 0)));
    if (!T.leads[s.lead].free) H.remove(T.leads[s.lead].item, 1);
    const M = T.methods[s.method] || {}; // DEV-CRAFT2：工法可自帶時數、疲累（燻 2 小時、百鍛 6 小時）
    H.passTime((M.hours != null ? M.hours : N.hours) * hm, { fat: M.fat != null ? M.fat : N.fat });
    if (S.dead) return H.commit();
    r.n++;
    // 3.4 炸爐
    const V = T.volatile;
    const hot = V && V.pairs.some(([a, b]) => (res.raw[a] || 0) >= V.hi && (res.raw[b] || 0) >= V.hi && Math.abs((res.raw[a] || 0) - (res.raw[b] || 0)) <= V.lo);
    if (hot && roll('blast') < V.p) {
      r.blasts++; r.broken[st.key] = true;
      s.slots = s.slots.map(() => null);
      H.hurt(N.blastHp, T.station + '炸了');
      H.gainProf(T.prof, N.xp.blast);
      H.log(T.S.blast + '材料全毀，受傷 ' + N.blastHp + '，' + st.sname + '要修（' + (st.src === 'bld' ? '賠給店家 ' + N.repairBld : '到藥鋪修 ' + N.repairPack) + ' 兩）。', 'bad');
      H.fx({ t: 'p_text', text: '炸爐', bad: true });
      note(sk, st, input, s, r, res, (M.hours != null ? M.hours : N.hours) * hm, { blast: true, out: null });
      return H.commit();
    }
    // 照圖譜：已會的優先；沒學過的（古方除外）＝悟出
    let R = pre.find((x) => kl.includes(x.id)) || null, learned = null;
    if (!R) { const L = pre.find((x) => x.grade !== 'gu' && !(x.src && x.src.learn === false)); if (L) { R = L; // DEV-CRAFT2：src.learn: false＝只能別人教
 learned = L; kl.push(L.id); r.learned.push(L.id); } }
    // 煉壞：熟練低、件數多；照圖譜減半
    const pRuin = Math.max(0, (res.count - N.ruinBase) * N.ruinPer - H.profLv(T.prof) * N.ruinLv) * (R ? 0.5 : 1) * (T.leads[s.lead].ruinMul || 1); // DEV-CRAFT2：油淬火煉壞減半
    let ruined = false;
    if (pRuin > 0 && roll('ruin') < pRuin && res.main) { ruined = true; res.pts[res.main] = r2(res.pts[res.main] * N.ruinMul); res.tier = tierOf(T, res.pts[res.main]); }
    const grade = rollGrade(sk, res, R, st, roll);
    const mode0 = modeOf(T, res.form, R ? R.main : res.main);
    const aff = affixesFor(sk, res, mode0, grade, roll, R);
    const uq = grade === 'legend' ? (R && R.unique) || Object.keys(T.unique)[0] : null;
    const F = T.forms[res.form], LD = T.leads[s.lead] || {};
    let it, items, outName, outSide, outTag = null;
    const outH = HK(T, 'output');
    if (outH) {
      // DEV-CRAFT2：成品不是消耗品的技能（打造＝裝備）由資料表的處理器產生；引擎只給它算好的點數、圖譜、稀有度與擲骰
      const O = outH({ sk, T, res, R, grade, roll, station: st, input, dbl, H, learned: !!learned });
      items = O.items; outName = O.name; outSide = O.side || 0; outTag = O.tag || null;
    } else {
      const P2 = product(sk, res, R, grade, aff, uq);
      const one = { k: P2.k, n: (dbl ? 2 : 1) * (M.yield || 1) }; // 醃：一次三份
      if (!P2.plain) one.m = P2.m;
      if (F && F.expire && !(R && R.keep) && !LD.keep) one.x = H.day() + F.expire; // 鹽：可久放
      items = [one]; outName = P2.m.name; outSide = P2.m.side;
    }
    it = items[0];
    if (M.delay) r.wait.push({ items, ready: H.day() + M.delay, key: st.key, name: outName, at: st.name }); // 醃：放著，隔日才能取
    else items.forEach((x) => H.addItem(x));
    // 2.4 煉過記錄：這一爐真的起作用的性（主性、副性、副作用的煞、推了一把的靈）
    const acted = [res.main].concat(res.subs).filter(Boolean);
    if (outSide) acted.push('sha');
    if (res.pts[T.boostProp] > 0) acted.push(T.boostProp);
    if (T.upProp && res.pts[T.upProp] > 0) acted.push(T.upProp);
    (T.alwaysLearn || []).forEach((p) => { if (res.pts[p] > 0 && !acted.includes(p)) acted.push(p); }); // 打造：用到的礦性都算起作用
    const newly = [];
    input.forEach((x) => matProps(sk, x.k, x.q).forEach(([p]) => { if (acted.includes(p) && learnProp(sk, x.k, p)) newly.push(D.ITEMS[x.k].name + '的' + T.props[p].name); }));
    // 圖鑑
    const md = r.made[outName] || (r.made[outName] = { n: 0, best: 'white', form: res.form, main: res.main, named: !!R, rid: R ? R.id : null });
    md.n += it.n; if (gIdx(grade) > gIdx(md.best)) md.best = grade;
    H.gainProf(T.prof, learned ? N.xp.learn : N.xp.brew);
    H.S().stats.crafts++;
    if (window.SHL_TIME) window.SHL_TIME.emit('craft.done', { sk, out: R ? R.id : it && it.k, q: grade, signed: !!(it && it.k === 'eq' && it.eq.sign && it.eq.sign.f && it.eq.sign.mark) }); // DEV-GUIDE-c（SPEC-GUIDE 4.3）：只發事件
    if (learned) { H.log(T.S.learn.replace('{name}', learned.name) + '（' + T.recipeGrades[learned.grade].name + '，已記進' + T.dexName + '）', 'good'); H.fx({ t: 'p_text', text: '悟出' }); }
    const tag = outTag !== null ? outTag : [grade !== 'white' ? gName(grade) : '', aff.map((a) => T.affixes[a].name).join('、'), uq ? T.unique[uq].name : ''].filter(Boolean).join('・');
    const nOut = items.reduce((a, x) => a + (x.n || 1), 0);
    H.log((M.delay ? SX(T, 'delayLine', '醃上了') : '製成') + outName + (nOut > 1 ? ' ×' + nOut : '') + (tag ? '（' + tag + '）' : '') + (saved ? '（省下 1 份材料）' : '') + (R || res.mixed || !res.main ? '' : '・' + T.props[res.main].name + '為主（' + res.tier + '）') + (M.delay ? '（第 ' + (H.day() + M.delay) + ' 日起到' + st.name + '取）' : ''), R || grade !== 'white' ? 'good' : '');
    if (ruined) H.log(T.S.ruin, 'bad');
    if (newly.length) H.log('記下了：' + newly.join('、') + '。');
    if (!R) { const h = hint(sk, res, input); if (h) H.log(h); }
    note(sk, st, input, s, r, res, (M.hours != null ? M.hours : N.hours) * hm, { out: { k: it.k, n: nOut, name: outName, grade, tag, item: JSON.parse(JSON.stringify(it)) }, rid: R ? R.id : null, learned: learned ? learned.name : null, ruined, saved, dbl, delay: M.delay ? H.day() + M.delay : 0 });
    // 剩下的材料還夠再煉一爐就留著投料，不夠就清空
    if (s.slots.some((x) => x && H.countMat(x.k, x.q || 'white') < x.n)) s.slots = s.slots.map(() => null);
    H.commit();
    return it;
  }
  // DEV-UI2-b（SPEC-UI2 6.4）：這一爐的結果記在 HOOKS.lastCraft，只給工作台的畫面重播讀；不擲骰、不參與結算。rn＝這個技能的爐數（畫面用來認出被撤回的那一爐）
  function note(sk, st, input, s, r, res, hours, o) {
    const HK0 = window.SHL && window.SHL._k && window.SHL._k.HOOKS; if (!HK0) return;
    HK0.lastCraft = Object.assign({ n: (HK0.lastCraft ? HK0.lastCraft.n : 0) + 1, sk, rn: r.n, station: { id: st.id, key: st.key, name: st.name, sname: st.sname, grade: st.grade, src: st.src }, input: input.map((x) => Object.assign({}, x)), lead: s.lead, method: s.method, hours, main: res.main, form: res.form, mixed: !!res.mixed,
      out: null, rid: null, learned: null, ruined: false, blast: false, saved: false, dbl: false, delay: 0 }, o);
  }
  // 4.5 方向提示：沒學過的圖譜（古方除外）主性對了、只差一項
  function hint(sk, res, input) {
    const T = K(sk), kl = knownList(sk), lv = H.profLv(T.prof), [l1, l2] = T.N.hintLv;
    for (const R of T.recipes) {
      if (R.grade === 'gu' || kl.includes(R.id) || res.main !== R.main || (R.src && R.src.learn === false)) continue;
      const ms = misses(sk, R, res, input);
      if (ms.length !== 1) continue;
      const part = T.S.part[ms[0]];
      if (lv < l1) return T.S.hint0;
      if (lv < l2) return T.S.hint1.replace('{part}', part);
      const L = leadsOf(R);
      const det = ms[0] === 'count' ? '料要 ' + R.minCount + ' 件以上' : ms[0] === 'items' ? '要有' + Object.keys(R.items).map((k) => D.ITEMS[k].name).join('、') : ms[0] === 'props' ? Object.keys(R.props).map((p) => T.props[p].name + ' ≥' + R.props[p]).join('、') : ms[0] === 'lead' ? '該用' + L.map((id) => T.leads[id].name).join('或') : ms[0] === 'method' ? '該用' + T.methods[R.method].name : ms[0] === 'subs' ? '要帶' + R.subs.map((p) => T.props[p].name).join('、') : ms[0] === 'min' ? T.props[R.main].name + '要 ' + R.min + ' 點以上' : ms[0] === 'jun' ? '要有' + D.ITEMS[R.jun].name : '';
      return T.S.hint2.replace('{name}', R.name).replace('{part}', part).replace('{detail}', det);
    }
    return '';
  }
  // 2.4 嚐一口：馬上知道一種沒發現的性；嚐到毒、迷、煞要付代價（N.taste）
  function taste(sk, k, q) {
    const T = K(sk), S = H.S(); if (S.dead || S.combat) return false;
    const MG = window.SHL_MAGIC; if (MG && MG.tasteless()) { H.log(D.MAGIC_STR.wuTasteNo, 'bad'); H.emit(); return false; } // DEV-MAGIC-d：失味
    if (!isMat(sk, k)) return false;
    q = q || CD.GRADE_ORDER.find((g) => H.countMat(k, g) > 0);
    if (!q || H.countMat(k, q) <= 0) { H.log('身上沒有' + D.ITEMS[k].name + '。', 'bad'); H.emit(); return false; }
    const p = (T.mats[k] || []).map((x) => x[0]).find((x) => !knownProps(sk, k).includes(x));
    if (!p) { H.log(D.ITEMS[k].name + '再嚐也嚐不出新東西了。'); H.emit(); return false; }
    H.removeMat(k, q, 1);
    learnProp(sk, k, p);
    const r = rec(sk); r.tastes++;
    H.gainProf(T.prof, T.N.xp.taste);
    H.log('你嚐了一口' + D.ITEMS[k].name + '：有' + T.props[p].name + '的' + T.propWord + '。（已記進' + T.dexName + '）', 'good');
    const C = T.N.taste;
    if (C.hp && C.hp[p]) H.hurt(C.hp[p], '亂嚐' + D.ITEMS[k].name);
    if (C.corrupt && C.corrupt[p]) H.corrupt(C.corrupt[p]);
    if (C.sleepH && C.sleepH[p]) { H.log('一陣昏沉，你打了個盹。', 'bad'); H.passTime(C.sleepH[p], { fat: 0 }); }
    H.commit(); return true;
  }
  // 2.4 行會、說書人、古書「直接告訴你」：目前先做成在有設施藥爐的地方「請教」（付錢，說出行囊裡一樣材料的一種沒發現的性）
  function teach(sk) {
    const T = K(sk), S = H.S(); if (S.dead || S.combat) return false;
    const st = station(sk);
    if (st.src !== 'bld' || !st.ok) { H.log('要在有' + T.station + '的店裡才能請教。', 'bad'); H.emit(); return false; }
    const m = H.mats(sk).find((x) => unknownCount(sk, x.k) > 0);
    if (!m) { H.log('身上的材料，你都認得了。'); H.emit(); return false; }
    if (!H.pay(T.N.teachCost)) return false;
    const p = (T.mats[m.k] || []).map((x) => x[0]).find((x) => !knownProps(sk, m.k).includes(x));
    learnProp(sk, m.k, p);
    H.log(st.name + '的人看了看你的' + D.ITEMS[m.k].name + '：「這東西還帶' + T.props[p].name + '。」（已記進' + T.dexName + '，' + T.N.teachCost + ' 兩）', 'good');
    H.commit(); return true;
  }
  // 修爐（最簡做法：停用到付一筆修理費）
  function repairInfo(sk) {
    const T = K(sk), r = rec(sk), f = H.facts(), st = station(sk), out = [];
    if (st.src === 'bld' && st.broken) out.push({ key: st.key, name: st.name, cost: T.N.repairBld });
    if (f.scene === 'town' && st.src === 'bld') T.stations.filter((x) => x.item && r.broken['item:' + x.item] && H.count(x.item) > 0).forEach((x) => out.push({ key: 'item:' + x.item, name: x.name, cost: T.N.repairPack }));
    // UIC-T1：鎮上家具（fac:地點）照原本炸爐訊息「到藥鋪修 repairPack」：在藥鋪修，不用帶器具；名稱寫「本鎮名＋藥爐」（假設：gd11 是稅卡節點，名字對玩家沒意義）
    if (f.scene === 'town' && st.src === 'bld') Object.keys(r.broken).filter((k) => /^fac:/.test(k) && r.broken[k]).forEach((k) => out.push({ key: k, name: D.NODES[H.S().loc].name + T.station, cost: T.N.repairPack }));
    return out;
  }
  function repair(sk, key) {
    const r = rec(sk), it = repairInfo(sk).find((x) => !key || x.key === key);
    if (!it) return false;
    if (!H.pay(it.cost)) return false;
    delete r.broken[it.key];
    H.log('修好了' + it.name + '（' + it.cost + ' 兩）。', 'good');
    H.commit(); return true;
  }

  // ================= 圖鑑（藥典） =================
  function dex(sk) {
    const T = K(sk), r = rec(sk), kl = knownList(sk);
    const mats = Object.keys(T.mats).map((k) => ({ k, name: D.ITEMS[k] ? D.ITEMS[k].name : k, props: T.mats[k].map(([p, v]) => ({ p, name: T.props[p].name, v, known: knownProps(sk, k).includes(p) })) }));
    const found = mats.reduce((a, m) => a + m.props.filter((x) => x.known).length, 0), all = mats.reduce((a, m) => a + m.props.length, 0);
    const recs = T.recipes.map((R) => ({ R, known: kl.includes(R.id), learned: r.learned.includes(R.id), grade: T.recipeGrades[R.grade].name }));
    const made = Object.keys(r.made).map((nm) => Object.assign({ name: nm }, r.made[nm]));
    return { name: T.dexName, mats, recs, made, found, all, recKnown: recs.filter((x) => x.known).length, recAll: recs.length, blasts: r.blasts, tastes: r.tastes, learned: r.learned.length };
  }
  // 圖譜的條件寫成一行字
  function condText(sk, R) {
    const T = K(sk), L = leadsOf(R);
    return [R.main && !T.pickRecipe ? T.props[R.main].name + ' ≥' + R.min : '', R.props ? Object.keys(R.props).map((p) => T.props[p].name + ' ≥' + R.props[p]).join('・') : '', R.minCount ? '料 ≥' + R.minCount + ' 件' : '', R.items ? Object.keys(R.items).map((k) => D.ITEMS[k].name + R.items[k]).join('・') : '', (R.subs || []).length ? '帶' + R.subs.map((p) => T.props[p].name).join('、') : '', L ? L.map((id) => T.leads[id].name).join('或') : '', R.method ? T.methods[R.method].name : '', R.jun ? '君藥' + D.ITEMS[R.jun].name : ''].filter(Boolean).join('・');
  }
  // 成品說明（介面與藥典用）：一行一條效果
  const FX_TXT = { hp: (v) => '命 ' + sg(v), fat: (v) => '疲 ' + sg(v), food: (v) => '食 ' + sg(v), cold: (v) => '寒 ' + sg(v), corrupt: (v) => '侵蝕 ' + sg(v), unbleed: () => '止血', cure: () => '解毒', ward: (v) => v + ' 分鐘不中毒', maxhp: (v) => '生命上限 +' + v, rest: (v) => '下次睡眠回復 +' + v + '%', sleep: (v) => '昏睡 ' + v + ' 小時' };
  function sg(v) { return (v > 0 ? '+' : '−') + Math.abs(v); }
  function fxLines(sk, m) {
    const T = K(sk), out = [];
    // DEV-CRAFT2：資料表可補自己的效果說明（fxText: { 鍵: '…{v}…' }，{h} 代入持續小時）
    const u = m.use || {}, FT = T.fxText || {};
    Object.keys(u).forEach((k) => { if (FT[k]) out.push(FT[k].replace('{v}', u[k]).replace('{h}', Math.round((u.mins || 0) / 6) / 10)); else if (FX_TXT[k]) out.push(FX_TXT[k](u[k])); });
    const h = m.hit || {};
    if (h.poison) out.push('命中 ' + Math.round(h.poison * 100) + '% 使敵中毒，持續 ' + (h.poisonTurns || 3) + ' 息');
    if (h.stag) out.push('命中 ' + Math.round(h.stag * 100) + '% 使敵失衡' + (h.stagTurns > 1 ? ' ' + h.stagTurns + ' 手' : ''));
    if (h.sleep) out.push('命中 ' + Math.round(h.sleep * 100) + '% 使敵昏睡 ' + (h.sleepTurns || 2) + ' 手');
    return out;
  }
  function modeText(sk, m) {
    const T = K(sk), F = T.forms[m.form] || {};
    const t = (T.modeText || {})[m.mode] || { drink: '內服', apply: '外敷', throw: '撒向敵人（戰鬥中）', coat: '塗刃（戰鬥中）' }[m.mode] || '';
    return (F.name || '') + '・' + t + (m.spike ? '・可下在酒食' : '');
  }

  // ================= 合成面板（引擎共用；介面只給畫圖的小工具 U：ico、esc、pos） =================
  // DEV-CRAFT2：面板裡會因技能不同的地方都改看資料表（拖放鍵、成品圖示、引子的形態字、工法清單、圖樣的選法、嚐一口、自由製作的說明）
  function panel(sk, U) {
    const T = K(sk), F = info(sk), st = F.station, P = F.preview;
    const ico = U.ico, esc = U.esc, pos = U.pos;
    const DK = T.dropKey || T.sessKey || 'craft.' + sk;
    let h = '<div class="cpan" data-testid="furnace" data-mode="' + P.mode + '" data-sk="' + sk + '">';
    // 第一列：投料格、藥引格、成品格、按鈕
    h += '<div class="cttl" style="left:0;top:0">投料（' + st.slots + ' 格・最多 ' + st.cap + ' 件・' + F.total + '/' + st.cap + '）' + (st.fee ? '<span class="gold">・每次 ' + st.fee + ' 兩</span>' : '') + '</div>';
    F.slots.forEach((x, i) => {
      const css = pos(i * 54, 16, 48, 48);
      h += x ? '<div class="cell click r-' + (x.q || 'white') + '" data-a="crTake" data-v="' + sk + ':' + i + '" data-drop="' + DK + ':' + i + '" data-testid="fslot-' + i + '" title="' + esc(D.ITEMS[x.k].name + (x.q && x.q !== 'white' ? '（' + gName(x.q) + '）' : '')) + '：點一下拿回一件" style="' + css + '">' + ico(x.k, D.ITEMS[x.k].g, 32) + '<span class="n">' + x.n + '</span></div>'
        : '<div class="cell empty" data-drop="' + DK + ':' + i + '" data-testid="fslot-' + i + '" style="' + css + '">投</div>';
    });
    const lx = 5 * 54 + 8;
    const L = F.lead && T.leads[F.lead];
    h += '<div class="cell clead' + (L ? '' : ' empty') + '" data-testid="flead" title="' + T.leadWord + '" style="' + pos(lx, 16, 48, 48) + '">' + (L ? (L.item ? ico(L.item, D.ITEMS[L.item].g, 32) : '<b class="cw">' + L.name + '</b>') : '引') + '</div>';
    h += '<div class="carr" style="left:' + (lx + 54) + 'px;top:30px">→</div>';
    const ox = lx + 74;
    if (P.recipe) { const R0 = P.recipe; h += '<div class="cell fout" data-testid="fout" title="' + esc(R0.name + '：' + R0.eff) + '" style="' + pos(ox, 16, 48, 48) + '">' + ico(recipeIcon(T, R0, null), R0.g, 32) + '</div>'; }
    else h += '<div class="cell empty fout' + (P.mode === 'free' ? ' q' : '') + '" data-testid="fout" style="' + pos(ox, 16, 48, 48) + '">' + (P.mode === 'free' ? '？' : '成') + '</div>';
    const can = st.ok && P.mode !== 'empty' && F.lead;
    h += '<button class="btn cbrew' + (can ? ' dark' : ' dis') + '" ' + (can ? '' : 'disabled') + ' data-a="crBrew" data-v="' + sk + '" data-testid="btn-brew" style="' + pos(ox + 56, 16, 76, 48) + '">' + T.verb + '</button>';
    h += '<button class="btn' + (F.total ? '' : ' dis') + '" ' + (F.total ? '' : 'disabled') + ' data-a="crClear" data-v="' + sk + '" data-testid="btn-fclear" style="' + pos(ox + 138, 16, 52, 48) + '">清空</button>';
    const rp = repairInfo(sk);
    if (rp.length) h += '<button class="btn gold" data-a="crRepair" data-v="' + sk + ':' + rp[0].key + '" data-testid="btn-repair" style="' + pos(ox + 196, 16, 116, 48) + '">修' + esc(rp[0].name.replace(/的.*$/, '')) + ' ' + rp[0].cost + '兩</button>';
    else {
      const wt = waiting(sk).filter((w) => w.here);
      if (wt.length) { const rd = wt.filter((w) => w.ready); h += '<button class="btn' + (rd.length ? ' gold' : ' dis') + '" ' + (rd.length ? '' : 'disabled') + ' data-a="crCollect" data-v="' + sk + '" data-testid="btn-collect" title="' + esc(wt.map((w) => w.name + '（第 ' + w.ready + ' 日起）').join('、')) + '" style="' + pos(ox + 196, 16, 116, 48) + '">' + (rd.length ? '取出' + esc(rd[0].name) : SX(T, 'delayWait', '醃著') + '・第 ' + wt[0].ready + ' 日') + '</button>'; }
    }
    // 第二列：藥引、火候
    h += '<div class="cttl" style="left:0;top:76px">' + T.leadWord + '</div>';
    F.leads.forEach((x, j) => {
      const dis = !x.ok, LL = T.leads[x.id];
      const how = LL.form && T.forms[LL.form] ? T.forms[LL.form].how : LL.desc || '';
      h += '<button class="btn cchip' + (x.on ? ' on' : '') + (dis ? ' off' : '') + '" data-a="crLead" data-v="' + sk + ':' + x.id + '" data-testid="flead-' + x.id + '" title="' + esc(x.name + (x.form ? '→' + x.form : '') + '：' + how) + '" style="' + pos(34 + j * 74, 70, 70, 26) + '">' + x.name + '<span>' + (x.form ? x.form + '・' : '') + (x.free ? (x.ok ? '有' : '無') : x.n) + '</span></button>';
    });
    const mw = F.methods.length > 2 ? 52 : 60, mx = F.methods.length > 2 ? 420 + T.methodWord.length * 13 + 8 : 454;
    h += '<div class="cttl" style="left:420px;top:76px">' + T.methodWord + '</div>';
    F.methods.forEach((x, j) => { h += '<button class="btn cchip' + (x.on ? ' on' : '') + '" data-a="crMethod" data-v="' + sk + ':' + x.id + '" data-testid="fmethod-' + x.id + '" title="' + esc(x.name + (x.note ? '：' + x.note : '')) + '" style="' + pos(mx + j * (mw + 4), 70, mw, 26) + '">' + x.name + '</button>'; });
    // 第三塊：預覽（只顯示玩家已知的性；未知的寫成「？」）
    const ks = T.order.filter((p) => P.pts[p]);
    const sums = ks.map((p) => T.props[p].name + ' ' + fmtN(P.pts[p])).join('・');
    h += '<div class="cprev" style="' + pos(0, 104, 676, 92) + '">';
    h += '<div data-testid="fknown">已知' + T.propWord + '：' + (sums || (F.total ? '（看不出來）' : '—')) + (P.unknown ? '・<b class="gold">？</b>' : '') + (P.unknown ? '<span class="sub">（還有沒發現的' + T.propWord + '）</span>' : '') + '</div>';
    const PR = T.pickRecipe && F.pick ? recipe(sk, F.pick) : null;
    const est = !F.total ? '' : PR ? '圖樣：' + PR.name + '（' + condText(sk, PR) + '）' + (F.pickMiss.length ? '・還差' + F.pickMiss.map((m) => T.S.part[m] || m).join('、') : '') : P.main ? '預計：' + T.props[P.main].name + '為主（' + P.tier + '）' + (P.subs.length ? '・副性 ' + P.subs.map((p) => T.props[p].name).join('、') : '') + (P.form ? '・' + P.form : '') : '預計：沒有' + T.propWord + '達到 ' + T.mainMin + ' 點，會是' + SX(T, 'mixedLine', '一鍋' + T.S.mixed + (P.form || '湯'));
    h += '<div data-testid="fest">' + esc(est) + '</div>';
    const R = P.recipe, M = T.methods[F.method] || {}, hrs = M.hours != null ? M.hours : T.N.hours;
    const tm = M.delay ? '隔日取' : hrs + ' 小時';
    const line = !F.total ? SX(T, 'emptyLine', '點下面的圖譜自動填料，或點材料放進去；選好' + T.leadWord + '與' + T.methodWord + '再' + T.verb)
      : !F.lead ? T.S.noLead + '：選一種' + T.leadWord + '才能' + T.verb
      : R ? '成品：' + R.name + '・' + R.eff + '（' + tm + '）'
      : SX(T, 'freeLine', '自由配：照算出來的效果做成無名' + (P.form || '') + '，效果少兩成半、賣七成') + '（' + tm + '）';
    h += '<div class="fline' + (R ? ' jade' : P.mode === 'free' ? ' gold' : '') + '" data-testid="fpreview">' + esc(line) + '</div>';
    const warn = [];
    if (!st.ok) warn.push(st.why);
    if (F.lead && !F.leads.find((x) => x.id === F.lead).ok) warn.push(T.leads[F.lead].free ? T.S.noWater : '身上沒有' + T.leads[F.lead].name);
    h += '<div class="red" data-testid="fwarn">' + esc(warn.filter(Boolean).join('；')) + '</div>';
    h += '</div>';
    // 第四塊：行囊裡的材料（點一下放一件；「嚐」＝嚐一口）
    const tasteOk = !T.noTaste;
    h += '<div class="cttl" style="left:0;top:204px">行囊裡的材料（點一下放一件，也可以把行囊格拖到投料格' + (tasteOk ? '；「嚐」嚐一口認' + T.propWord : '') + '）</div>';
    const mats = H.mats(sk);
    mats.slice(0, 28).forEach((x, j) => {
      const xx = (j % 14) * 48, yy = 222 + Math.floor(j / 14) * 62, left = x.n - used(sk, x.k, x.q), unk = unknownCount(sk, x.k);
      const kp = knownProps(sk, x.k).map((p) => T.props[p].name).join('、') + (unk ? '、？' : '');
      const tid = 'fherb-' + x.k + (x.q === 'white' ? '' : '-' + x.q);
      h += '<div class="cell click r-' + x.q + (left > 0 ? '' : ' fused') + '" data-a="crAdd" data-v="' + sk + ':' + x.k + ':' + x.q + '" data-testid="' + tid + '" title="' + esc(D.ITEMS[x.k].name + (x.q !== 'white' ? '（' + gName(x.q) + '）' : '') + '：' + kp + '。點一下放一件') + '" style="' + pos(xx, yy, 40, 40) + '">' + ico(x.k, D.ITEMS[x.k].g, 32) + '<span class="n">' + left + '</span></div>';
      if (tasteOk) h += '<button class="btn ctaste' + (unk ? '' : ' dis') + '" ' + (unk ? '' : 'disabled') + ' data-a="crTaste" data-v="' + sk + ':' + x.k + ':' + x.q + '" data-testid="taste-' + x.k + (x.q === 'white' ? '' : '-' + x.q) + '" title="' + (unk ? '嚐一口：馬上知道一種沒發現的' + T.propWord + '（耗 1 件；毒、迷、煞要付代價）' : '已經全認出來了') + '" style="' + pos(xx, yy + 42, 40, 16) + '">' + (unk ? '嚐' : '—') + '</button>';
    });
    if (!mats.length) h += '<div class="sub" style="position:absolute;left:0;top:226px">行囊裡沒有能用的材料。</div>';
    const pk = !!T.pickRecipe;
    if (st.src === 'bld' && !T.noTeach) h += '<button class="btn" data-a="crTeach" data-v="' + sk + '" data-testid="btn-teach" title="付 ' + T.N.teachCost + ' 兩，請店裡的人說出你身上一樣材料的一種沒發現的' + T.propWord + '" style="' + pos(pk ? 438 : 560, 346, 116, 22) + '">請教' + T.propWord + ' ' + T.N.teachCost + '兩</button>';
    // 第五塊：已會的圖譜（點一下填料；缺料的反灰寫缺什麼）；先選圖樣的技能：點一下＝選圖樣，另有「自由製作」；這裡能學的圖譜列在後面
    const cols = T.recCols || 3, cw = Math.floor(676 / cols) - 6, rh = 40;
    h += '<div class="cttl" style="left:0;top:352px">' + (pk ? SX(T, 'recTitle', '已會的圖樣（點一下選用；不選＝自由製作）') : '已會的圖譜（點一下填料）') + '</div>';
    if (pk) h += '<button class="btn cchip' + (F.pick ? '' : ' on') + '" data-a="crPick" data-v="' + sk + ':" data-testid="fpick-free" title="' + esc(SX(T, 'freeTip', '不照圖樣，自由製作')) + '" style="' + pos(560, 346, 116, 22) + '">' + SX(T, 'freeBtn', '自由製作') + '</button>';
    const kl = knownList(sk);
    const cards = T.recipes.filter((Rx) => kl.includes(Rx.id)).map((Rx) => ({ Rx, teach: null })).concat(teachable(sk).map((Rx) => ({ Rx, teach: Rx.src.teach })));
    cards.forEach(({ Rx, teach }, j) => {
      const lk = teach ? [] : lack(sk, Rx), x = (j % cols) * (cw + 6), y = 370 + Math.floor(j / cols) * rh;
      const mats2 = Object.keys(Rx.mats).map((k) => D.ITEMS[k].name + Rx.mats[k]).join(' ');
      const on = pk ? F.pick === Rx.id : R && R.id === Rx.id;
      const act = teach ? 'crLearn' : pk ? 'crPick' : 'crFill', tid = (teach ? 'flearn-' : 'frec-') + Rx.id;
      const sub = teach ? '學 ' + teach.cost + ' 兩' + (cols > 3 ? '' : '・' + condText(sk, Rx)) : lk.length ? '缺' + lk.map((l) => l.split(' ')[0]).join('、') : condText(sk, Rx);
      h += '<div class="frec' + (lk.length || teach ? ' dim' : '') + (on ? ' on' : '') + '" data-a="' + act + '" data-v="' + sk + ':' + Rx.id + '" data-testid="' + tid + '" title="' + esc(Rx.name + '（' + T.recipeGrades[Rx.grade].name + '）：' + Rx.eff + '。條件：' + condText(sk, Rx) + (Rx.note ? '。' + Rx.note : '') + (lk.length ? '。缺：' + lk.join('、') : '') + (teach ? '。點一下付 ' + teach.cost + ' 兩學' : '')) + '" style="' + pos(x, y, cw, rh - 4) + '"><b>' + Rx.name + '<i class="rg rg-' + Rx.grade + '">' + T.recipeGrades[Rx.grade].name + '</i></b><span' + (cols > 3 ? ' style="max-width:' + (cw - 14) + 'px"' : '') + '>' + esc(sub) + '</span>' + (cols > 3 ? '' : '<em>' + esc(mats2) + '</em>') + '</div>';
    });
    return h + '</div>';
  }
  function fmtN(v) { return Math.round(v * 10) / 10; }

  return {
    bind, register, unregister, skills, K, isMat, matProps, knownProps, unknownCount, learnProp, rec, sess, fields, knownList,
    compute, matches, misses, recipe, refPts, product, rollGrade, affixesFor, modeOf, freeFx, valueOf, nameOf, tierOf,
    station, stationsHere, methodsHere, pick, teachable, learnAt, waiting, collect, recipeIcon,
    leadInfo, add, take, clear, setLead, setMethod, fill, lack, info, brew, hint, taste, teach, repair, repairInfo, dex, condText, fxLines, modeText, panel,
    gName, GM,
  };
})();
