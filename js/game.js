/* 《山海錄》灰盒 v0.3 — 遊戲邏輯（狀態、存檔、時間、背包、戰鬥、事件） */
'use strict';

window.SHL = (function () {
  const D = window.SHL_DATA;
  const V2 = typeof location !== 'undefined' && /[?&]art=3e/.test(location.search);   // v2 前置（D12 飽食疲累累加器、連偷擲骰序號）只在 ?art=3e：不帶時規則與 main 一模一樣
  const CR = window.SHL_CRAFT, CD = window.SHL_CRAFT_DATA; // DEV-CRAFT：生活系統引擎與資料表（js/craft.js、js/craft_data.js）
  const SAVE_KEY = 'shanhailu.save';
  const SCHEMA = 3;
  const DAY_START = 8 * 60; // 第 1 日 08:00
  const START_AGE = 20;

  let S = null; // 目前狀態
  let listeners = [];
  // DEV-LAW（SPEC-02）：善惡、通緝、判決的規則在 js/law.js，載入時呼叫 _attachLaw 掛進來；沒載入時一切照舊
  let LAW = null;
  function perkOk(f, th) { return repOk(f, th) && (!LAW || LAW.accessOpen(f)); } // 3.6 perkActive：聲望門檻＋善惡段
  // DEV-ROUTE（SPEC-ROUTE）：身分與行會的規則在 js/route.js，載入時呼叫 _attachRoute 掛進來；沒入會時一切照舊
  let ROUTE = null;
  // DEV-DYN（SPEC-DYN）：動態地點與動態事件的規則在 js/dyn.js、js/dyn_events.js，載入時呼叫 _attachDyn 掛進來；沒載入時一切照舊
  let DYN = null;
  // DEV-SICK（SPEC-SICK）：生病與生吃的規則在 js/sick.js，載入時呼叫 _attachSick 掛進來；沒載入或沒生病時一切照舊
  let SICK = null;
  // DEV-MAGIC-a（SPEC-MAGIC）：氣與術在 js/magic.js（在本檔之後載入）；沒學過術時那邊一律不動
  const MG = () => window.SHL_MAGIC || null;
  const WILD = () => window.SHL_WILD || null; // DEV-WILD-a：野外地點的特產、分店、風物冊（js/wild.js，在本檔之後載入）
  const MM0 = { attr: {}, maxhp: 0, pace: 1 }, MM = () => (MG() && S ? MG().mods() : MM0); // DEV-MAGIC-d：年齡門檻、霧蝕、手廢的查表（SPEC-MAGIC 13.2，各處只呼叫這一個）
  // DEV-MIL：外掛玩法的事件、戰鬥結束與每次 commit 前的掛點（ev.ext／ctx.ext 指名處理器；沒登記時一切照舊）
  const EXT = {};
  // DEV-MIL：制式裝備、軍需這類綁定物品不能丟、不能賣（eq.bound 或物品表 bound）
  function boundIt(it) { return !!(it && (it.k === 'eq' ? it.eq && it.eq.bound : D.ITEMS[it.k] && D.ITEMS[it.k].bound)); }
  // DEV-NODE（SPEC-NODE）：地點模板 js/sites.js 在 game.js 之前載入；過路費、別名、拆邊後的路線權重都經過它
  const SITES = window.SHL_SITES || null;
  // DEV-SEASON（SPEC-SEASON）：季節表 js/season_data.js 與讀表的 js/season.js 在 game.js 之前載入；產出、市價、伏擊、獸潮間隔從這裡讀
  const SEASON = window.SHL_SEASON || null;
  function seasonMul(it, other) { return SEASON ? SEASON.priceMult(it, S.loc, S.t, other) : 1; }
  // DEV-NPC（SPEC-NPC）：職位與人事在 js/npc.js，載入時呼叫 _attachNpc 掛進來；沒載入時一切照舊
  let NPC = null;
  // DEV-BLACK（SPEC-BLACK）：黑市、記號、偷竊、劫道、暗藥在 js/black.js，載入時呼叫 _attachBlack 掛進來；沒載入時一切照舊
  let BLACK = null;
  // DEV-FAVOR（SPEC-FAVOR）：地方好感在 js/favor.js（window.SHL_FAVOR）；沒載入時一切照舊
  const FAVOR = () => window.SHL_FAVOR;

  // ================= 亂數（可指定種子，方便自動化驗證） =================
  function rnd() {
    let t = (S.rng = (S.rng + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  function pickW(w) {
    const ks = Object.keys(w);
    let tot = 0; ks.forEach((k) => (tot += w[k]));
    let r = rnd() * tot;
    for (const k of ks) { r -= w[k]; if (r <= 0) return k; }
    return ks[ks.length - 1];
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r2 = (x) => Math.round(x * 100) / 100; // SPEC-01 §3：浮點值存兩位小數
  // 世界擲骰（SPEC-01 §9 E4）：以 S.seed、標籤、日期、序號混合出 [0,1)，不消耗 S.rng。
  // 假設：對齊 sim/lib/world.js（numbers/num-shl-b1-sim 的 sim/lib/util.js wrnd：FNV-1a 標籤雜湊＋混合後取 mulberry32 第一個輸出；Q-0 定案照驗算程式）。
  function hashStr(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return h >>> 0;
  }
  function wrnd(tag, day, i) {
    let h = (S.seed >>> 0) ^ hashStr(tag);
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
    h = (h ^ Math.imul((day | 0) + 0x632be5ab, 0x9e3779b1)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
    h = (h ^ Math.imul((i | 0) + 0x1b873593, 0x27d4eb2f)) >>> 0;
    h = (h ^ (h >>> 16)) >>> 0;
    let t = (h + 0x6d2b79f5) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const wri = (tag, day, i, a, b) => a + Math.floor(wrnd(tag, day, i) * (b - a + 1));
  // numbers.md 3（v2 前置，只在 ?art=3e 由 js/black.js 用）：被發現的世界擲骰，鍵＝'sight:'＋罪名＋目標＋k（k＝這個目標被犯這條罪的第幾次，記在 S.crimeK[目標][罪名]，舊存檔沒有＝0）；
  //   日序、目擊者另帶。同一分鐘連犯也是各自一個 u（舊的 (標籤, S.t, 目擊者) 會共用）。一次行動 k 只加一；回傳 n 個目擊者各一個 u
  function crimeU(cid, tid, n) {
    const R = S.crimeK || (S.crimeK = {}), o = R[tid] || (R[tid] = {}), k = o[cid] || 0; o[cid] = k + 1;
    const out = []; for (let i = 0; i < (n || 1); i++) out.push(wrnd('sight:' + cid + ':' + tid + ':' + k, dayOf(S.t), i)); return out;
  }

  // ================= 時間：一律 24 小時制 =================
  function fmtClock(t) {
    const m = ((t % 1440) + 1440) % 1440;
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  }
  function fmtTime(t) { return '第 ' + (Math.floor(t / 1440) + 1) + ' 日 ' + fmtClock(t); }
  // SPEC-TIME 2.2／2.3：曆法與時段一律呼叫 js/time.js（SHL_TIME），不在這裡另算鐘點
  const TM = window.SHL_TIME;
  const dayOf = TM.dayOf, phaseOf = TM.phaseOf, minOfDay = TM.minOfDay, dayOfSeason = TM.dayOfSeason, dayOfYear = TM.dayOfYear;
  // 相容：isNight ≡ phaseOf(t) === 'night'（即 h ≥ 20 || h < 5，行為與舊判定相同）
  function isNight(t) { return phaseOf(t) === 'night'; }
  // SPEC-TIME 3.2：天候是純函式，只看 S.seed 與時刻，不吃 S.rng、不存檔。
  // DEV-WX：天況、風、連日天象一律呼叫 js/time.js 的接口（目前存檔種子由這裡註冊）；人在哪裡就看哪裡的「當地」天況
  // （SPEC-WX 7.5 地點的 wxOverride）。測試要固定天候用 _debug.forceWeather／forceWind／forceWxEvent／calmWx（只在 time.js、不存檔）。
  TM.setSeedSource(() => (S ? S.seed : 0));
  function weatherAt(t) { if (t === undefined) t = S.t; return TM.weatherHere(t, S ? S.loc : null); }
  function windAt(t) { return TM.windAt(t === undefined ? S.t : t); }
  function wxEvent(t) { return TM.wxEventAt(t === undefined ? S.t : t); }
  // wxSince 也照測試強制走（強制「沒有天象」時回 Infinity；強制某天象的過後第 n 天時回 n）
  function wxSince(kind, t) {
    if (t === undefined) t = S.t;
    const f = TM._forced(); if ('ev' in f) return f.ev && f.ev.kind === kind && f.ev.phase === 'after' ? f.ev.day || 1 : Infinity;
    return TM.wxSince(kind, t);
  }
  function fmtPhase(t) { return D.TIME_STR.phase[phaseOf(t)]; }
  // 右欄時間：元年春・第 12 日・白天 14:30（時段名為主、鐘點為次級）
  function fmtStamp(t) { return D.TIME_STR.stamp.replace('{date}', fmtDate(t)).replace('{day}', dayOf(t)).replace('{phase}', fmtPhase(t)).replace('{clock}', fmtClock(t)); }
  // SPEC-TIME 7.1b briefDanger 用的當下倍率 (1 + w_now) × wxRisk(當下)
  function dangerMult(t, wx) { return (1 + D.TIME.DARK[phaseOf(t)]) * D.TIME.WX_RISK[wx || weatherAt(t)]; }
  // SPEC-TIME 7.1 行走倍率 (1 + mean(w)) × wxRisk：取行走期間 [t0, t0+mins)，mean(w) 按每段分鐘數加權，
  // wxRisk 取期間最大值。時段邊界都在整點，逐整點切片即可（每片落在單一時段內）。
  function darkStats(t0, mins) {
    let t = t0, sumW = 0, wx = 0;
    while (t < t0 + mins) {
      const next = Math.min(t0 + mins, Math.floor(t / 60) * 60 + 60);
      sumW += D.TIME.DARK[phaseOf(t)] * (next - t);
      wx = Math.max(wx, D.TIME.WX_RISK[weatherAt(t)]);
      t = next;
    }
    return { mean: mins > 0 ? sumW / mins : 0, wx: wx || 1 };
  }
  function walkMult(t0, mins) { const d = darkStats(t0, mins); return (1 + d.mean) * d.wx; }
  // SPEC-TIME 7.1／AC 24 露宿遇險：0.12 + (0.25 − 0.12) × mean(w)（睡眠 8 小時按切片時長加權）；
  // 再乘 低險地 ×0.6、野營詞綴 ×0.6、獸潮 ×1.5、wxRisk（睡眠期間最大值）、Time.mod('riskMul')，0.85 封頂只做一次。
  // opts.bare：只回公式本體（AC 24 測點不加任何乘項）。取代舊式「起點或終點是黑夜就算 0.25」。
  function campRisk(t, opts) {
    const o = opts || {}, C = D.TIME.CAMP_RISK, d = darkStats(t, 8 * 60);
    const base = C.lo + (C.hi - C.lo) * d.mean;
    if (o.bare) return base;
    const W = D.WILDS[S.loc] || {};
    const r = base * (W.risk === '低' ? 0.6 : 1) * (perk('ying', 25) ? 0.6 : 1) * (tideOn() ? 1.5 : 1) * d.wx * TM.modMul('riskMul', { t, loc: S.loc, exposure: 'camp', kind: 'camp' });
    return Math.min(D.WORLD.RISK_CAP, r);
  }
  // 曆法：一季 30 天、一年 120 天；開局元年春第 1 日、20 歲
  const seasonOf = TM.seasonOf, yearOf = TM.yearOf;
  function ageOf(t) { return START_AGE + yearOf(t) + ((S && S.ageAdd) || 0); } // DEV-MAGIC-d：禁術加上去的歲數
  function fmtDate(t) { return (D.YEAR_NAMES[yearOf(t)] || (yearOf(t) + 1)) + '年' + D.SEASONS[seasonOf(t)]; }

  // ================= 物品工具 =================
  function newEq(baseId, rarity, unid) {
    const b = D.BASES[baseId];
    rarity = rarity || 'white';
    const eq = { uid: ++S.uid, base: baseId, rarity, name: b.name, affixes: [], unique: null, unid: !!unid && rarity !== 'white' };
    if (b.slot !== 'bag' && !(b.plain && rarity === 'white')) {
      const [lo, hi] = D.RARITY[rarity].affix;
      const n = ri(lo, hi);
      const pool = Object.keys(D.AFFIXES).filter((k) => !(k === 'dmg' && !b.dmg && b.slot !== 'ring' && b.slot !== 'amulet' && b.slot !== 'gloves'));
      for (let i = 0; i < n && pool.length; i++) {
        const k = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
        const r = D.AFFIXES[k].r;
        eq.affixes.push({ id: k, v: ri(r[0], r[1]) });
      }
      if (rarity === 'legend') {
        const L = D.LEGENDS[b.slot] || D.LEGENDS.amulet;
        eq.unique = D.LEGENDS[b.slot] ? L.unique : 'sure_retreat';
        eq.name = D.LEGENDS[b.slot] ? L.name : '遺物・' + b.name;
      } else if (rarity === 'rare') {
        eq.name = pick(['霧紋', '赤石', '枯骨', '淵紋']) + b.name;
      }
    }
    return { k: 'eq', eq };
  }
  // DEV-CRAFT2：自己打的裝備（eq.fx）把數值疊在基底上（同一件裝備只合一次）；店裡、撿到的裝備沒有 fx，照舊直接回基底
  const EQFX = new WeakMap();
  function eqBase(eq) {
    const B = D.BASES[eq.base]; if (!eq.fx) return B;
    let m = EQFX.get(eq); if (!m) { m = Object.assign({}, B, eq.fx); EQFX.set(eq, m); } return m;
  }
  function eqValue(eq) { return Math.round(eqBase(eq).val * D.RARITY[eq.rarity].mult * (eq.unid ? 0.4 : 1)); }
  function itemWt(it) {
    if (!it) return 0;
    if (it.k === 'eq') return eqBase(it.eq).wt;
    return D.ITEMS[it.k].wt * it.n * (it.m && it.m.aff && it.m.aff.includes('xingliang') ? 0.5 : 1); // DEV-CRAFT2 行糧：重量減半
  }
  // DEV-CRAFT：堆疊物品多了三個選填欄位（舊存檔沒有＝凡品、無詞綴、不會壞）：
  //   q＝品級（white／blue／rare／legend；材料與成品共用，省略＝凡品）
  //   m＝合成成品的實例資料（名字、效果、詞綴…；見 js/craft.js product()）；x＝第幾日之後會壞（湯劑）
  // 只有 k、q、m、x 都相同才疊在一起（skey）；不同品級、詞綴、到期日分開堆疊
  function itemName(it) {
    if (it.k === 'eq') return (it.eq.unid ? '未鑑定的' + eqBase(it.eq).name : it.eq.name) + markTag(it);
    const nm = it.m ? it.m.name : D.ITEMS[it.k].name, q = gradeOf(it);
    return (q !== 'white' ? nm + '（' + D.RARITY[q].name + '）' : nm) + markTag(it);
  }
  function itemIcon(it) { return it.k === 'eq' ? eqBase(it.eq).ic : it.m ? it.m.ic : (D.ITEMS[it.k].ic || it.k); }
  function itemGlyph(it) { return it.k === 'eq' ? eqBase(it.eq).g : it.m ? it.m.g : D.ITEMS[it.k].g; }
  function gradeOf(it) { return !it || it.k === 'eq' ? (it && it.eq ? it.eq.rarity : 'white') : (it.m ? it.m.grade : it.q) || 'white'; }
  function skey(it) {
    if (!it || it.k === 'eq') return null;
    return [it.k, it.q && it.q !== 'white' ? it.q : '', it.m ? 'm' + it.m.id : '', it.x ? 'x' + it.x : '', it.mark ? 'k' + it.mark.o + it.mark.day : '', it.washed ? 'w' : ''].filter(Boolean).join('-'); // DEV-BLACK：記號物各自成格
  }
  function sameStack(a, b) { return !!a && !!b && a.k !== 'eq' && skey(a) === skey(b); }
  // 新物品實例：只帶有值的欄位（凡品不寫 q）
  function stackOf(it, n) { const o = { k: it.k, n }; if (it.q && it.q !== 'white') o.q = it.q; if (it.m) o.m = it.m; if (it.x) o.x = it.x; if (it.mark) o.mark = it.mark; if (it.washed) o.washed = true; return o; }
  // DEV-BLACK：贓物（SPEC-03 2.1 mark＝{o, day}；洗過 washed）的名字後綴
  function markOf(it) { return (it && (it.k === 'eq' ? it.eq && it.eq.mark : it.mark)) || null; }
  function markTag(it) { const mk = markOf(it), T = D.LAW && D.LAW.MARK_TYPES; return mk ? '（贓・' + (T && T[mk.o] ? T[mk.o].name : mk.o) + '）' : it && (it.washed || (it.eq && it.eq.washed)) ? '（洗過）' : ''; }

  // ================= 衍生數值 =================
  function allEquipped() {
    const out = [];
    D.EQ_SLOTS.forEach((s) => { if (S.equip[s]) out.push(S.equip[s]); });
    return out;
  }
  function affixSum(id) {
    let v = 0;
    allEquipped().forEach((eq) => eq.affixes.forEach((a) => { if (a.id === id) v += a.v; }));
    return v;
  }
  function hasUnique(u) { return allEquipped().some((eq) => eq.unique === u); }

  // ---------- 素質與熟練度 ----------
  function attrVal(id) { return S.attr[id] + affixSum('a_' + id) + (MM().attr[id] || 0); } // DEV-MAGIC-d：年齡門檻
  function attrNeed(id) { return Math.max(20, 50 + (S.attr[id] - 10) * 12); }
  function attrProgress(id) { return clamp(S.attrXp[id] / attrNeed(id), 0, 1); }
  const PROF = {}; D.PROFS.forEach((p) => (PROF[p.id] = p));
  function profLv(id) { return S.prof[id] ? S.prof[id].lv : 0; }
  function profNeed(lv) { return 4 + lv * 0.6; }
  function profProgress(id) { const p = S.prof[id]; return p.lv >= 100 ? 1 : clamp(p.xp / profNeed(p.lv), 0, 1); }
  function perk(id, th) { return profLv(id) >= th; }
  // 行為累積：base＝這次行為的基礎經驗；dl＝難度（熟練度高出 15 以上開始遞減，高出 40 歸零）
  function gainProf(id, base, dl) {
    const P = PROF[id]; const st = S.prof[id];
    if (!P || P.locked || st.lv >= 100) return 0;
    let f = 1;
    if (dl !== undefined) { const over = st.lv - dl; f = over <= 15 ? 1 : over >= 40 ? 0 : 1 - (over - 15) / 25; }
    const mult = (1 + (attrVal(P.attr) - 10) * 0.03 + (attrVal('wu') - 10) * 0.03) * TM.modMul('prof.gain', { id }); // DEV-HUNT：老獵追蹤、剝皮成長 +25%
    const xp = base * f * Math.max(0.4, mult);
    if (xp <= 0) return 0;
    st.xp += xp;
    while (st.lv < 100 && st.xp >= profNeed(st.lv)) {
      st.xp -= profNeed(st.lv); st.lv++;
      const pk = P.perks[st.lv];
      if (pk) { log(P.name + ' ' + st.lv + '：領悟「' + pk + '」', 'good'); S.attr[P.attr]++; log(attrName(P.attr) + ' +1（' + S.attr[P.attr] + '）', 'good'); }
      else if (st.lv % 25 === 0) { S.attr[P.attr]++; log(P.name + ' ' + st.lv + '，' + attrName(P.attr) + ' +1（' + S.attr[P.attr] + '）', 'good'); }
      else if (st.lv % 5 === 0) log(P.name + '熟練度 ' + st.lv, 'good');
    }
    // 練熟練度順便練素質（20%）
    S.attrXp[P.attr] += xp * 0.2;
    while (S.attrXp[P.attr] >= attrNeed(P.attr)) { S.attrXp[P.attr] -= attrNeed(P.attr); S.attr[P.attr]++; log(attrName(P.attr) + '增長至 ' + S.attr[P.attr], 'good'); }
    return xp;
  }
  function attrName(id) { return D.ATTRS.find((a) => a.id === id).name; }

  function maxHp() {
    const v = Math.max(10, 50 + attrVal('ti') * 3 + affixSum('hp') - (S.corrupt || 0) + medBuffSum('maxhp') + (MG() ? MG().hpAdd() : 0) + MM().maxhp); // DEV-MAGIC-d：年齡門檻、霧蝕 // DEV-CRAFT：補藥的暫時生命上限；DEV-MAGIC-b：借命咒
    const m = (SICK && S ? SICK.hpMult() : 1) * (MG() && S ? MG().hpMult() : 1); // DEV-SICK：重症的生命上限下降（沒病時不動原值）；DEV-MAGIC-b：咒噬・重
    return m === 1 ? v : Math.max(10, Math.round(v * m));
  }
  // ---------- 地點、建築、世界觀文本 ----------
  function LORE() { return window.SHL_LORE || { CODEX: {}, NPC: {}, EXPLORE: {}, VISIT: {}, MISS: ['一無所獲。'] }; }
  // DEV-REGION2（F7）：大城分坊時，place() 給目前這一坊（平面圖、建築、路人換成坊的；其餘欄位照城）
  function place() { const P = D.PLACES[S.loc] || null; if (!P || !P.wards) return P; const w = P.wards.find((x) => x.id === S.ward) || P.wards[0]; return w.view || (w.view = Object.assign(Object.create(P), { plan: w.plan, buildings: w.buildings, street: w.street || [], ward: w.id })); }
  function setWard(id) { const P = D.PLACES[S.loc]; if (S.scene !== 'town' || !P || !P.wards || !P.wards.some((w) => w.id === id)) return; S.ward = id; S.townTab = null; S.trade = null; S.say = null; S.street = null; emit(); }
  function bld() { return S.townTab ? D.BUILDINGS[S.townTab] || null : null; }
  function inBld(type) { const b = bld(); return !!(b && S.scene === 'town' && b.place === S.loc && b.type === type); }
  function priceTable() { const P = place(), N = D.NODES[S.loc]; return D.PRICES[P ? P.price : (N && N.price) || 'duyin']; } // DEV-NODE：地點的小攤用最近那個鎮的行情
  function known(id) { const N = D.NODES[id]; return !!N && !N.sub && (!N.hidden || !!S.known[id]) && !(window.SHL_ISO && window.SHL_ISO.hides(id)); } // DEV-GRAVE：sub＝子場景（墳場、渡口），不是目的地
  function repOf(f) { return S.rep[f] || 0; }
  function repOk(f, th) { return repOf(f) >= th; }
  // 已知的勢力：沒有 reveal 的一開始就知道；有 reveal 的要讀到那條見聞
  function knownFactions() { return Object.keys(D.FACTIONS).filter((f) => !D.FACTIONS[f].reveal || S.codex.includes(D.FACTIONS[f].reveal)); }
  function addRep(f, n) {
    const before = repOf(f); S.rep[f] = Math.round((before + n) * 100) / 100;
    D.FACTIONS[f].perks.forEach(([th, txt]) => { if (before < th && S.rep[f] >= th) log(D.FACTIONS[f].name + '聲望 ' + th + '：' + txt, 'good'); });
  }
  function addCodex(id, how) {
    if (!id || S.codex.includes(id)) return false;
    S.codex.push(id);
    const L = LORE().CODEX[id];
    log('見聞錄新增「' + (L ? L.title : id) + '」' + (how ? '（' + how + '）' : ''), 'good');
    Object.keys(D.FACTIONS).forEach((f) => { if (D.FACTIONS[f].reveal === id) log('你知道了一個勢力：' + D.FACTIONS[f].name + '。', 'good'); });
    return true;
  }
  function addCorrupt(n) {
    if (n > 0 && medBuffSum('calm')) n = Math.max(1, Math.round(n * CR.K('yao').affixN.calmMul)); // DEV-CRAFT 定心：侵蝕減半
    const before = S.corrupt; S.corrupt = clamp(S.corrupt + n, 0, 30);
    if (S.corrupt > before) { log('紅霧侵蝕 +' + (S.corrupt - before) + '（生命上限 −' + S.corrupt + '）', 'bad'); S.hp = Math.min(S.hp, maxHp()); }
  }
  const BAG_CAP = 25; // UI-D：行囊固定 25 格（5×5），包囊不再加格子
  function bagCap() { return BAG_CAP; }
  function carryCap() {
    const capOf = (k) => (S.equip[k] ? eqBase(S.equip[k]).cap || 0 : 0); // 腰帶 +5／+10、包囊 +6／+12／+18／+28
    return Math.round((40 + attrVal('ti') * 4) * (1 + profLv('fuz') * 0.005)) + capOf('belt') + capOf('bag') + affixSum('cap');
  }
  function eqWt(eq) { const B = eqBase(eq); return B.ac === 'light' && perk('qing', 25) ? B.wt / 2 : B.wt; }
  function totalWt() {
    let w = 0;
    allEquipped().forEach((eq) => (w += eqWt(eq)));
    if (S.equip.bag) w += eqBase(S.equip.bag).wt;
    S.pack.forEach((it) => (w += itemWt(it)));
    return w;
  }
  function loadBand(w) {
    const r = (w === undefined ? totalWt() : w) / carryCap();
    if (r <= 0.4) return { id: 'light', name: '輕裝', mult: 1, fat: 1 };
    if (r <= 0.75) return { id: 'normal', name: '常態重負', mult: perk('fuz', 25) ? 0.91 : 0.82, fat: 1.2 };
    if (r <= 1) return { id: 'heavy', name: '超載', mult: perk('fuz', 50) ? 0.7 : 0.6, fat: 1.5 };
    return { id: 'over', name: '超載（過量）', mult: 0.4, fat: 2 };
  }
  // SPEC-TIME 6.1：生存條所在的警示階（D.SURVIVAL_STAGES；UI 與日誌共用）
  function stageOf(stat, v) {
    const L = D.SURVIVAL_STAGES[stat];
    if (stat === 'food') return L.find((x) => (x.open ? v > x.from : v >= x.from)) || L[L.length - 1];
    return L.find((x) => v < x.to) || L[L.length - 1];
  }
  function coldFx(v) {
    const fx = stageOf('cold', v === undefined ? S.cold || 0 : v).fx || {};
    if (!(S && fAt('f_gut', S.t))) return fx;
    // DEV-CRAFT2 暖胃：增益期間寒意警示階段的懲罰減半
    const o = {}; Object.keys(fx).forEach((k) => { const x = fx[k]; o[k] = typeof x !== 'number' ? x : k === 'hit' ? x / 2 : 1 + (x - 1) / 2; }); return o;
  }
  function speedMult() {
    let m = loadBand().mult * (1 + affixSum('spd') / 100);
    if (S.fat >= 80) m *= 0.85;
    const cf = coldFx(); if (cf.speed) m *= cf.speed; // 寒顫 ×0.9、凍僵 ×0.8（6.1）
    const gr = fAt('f_greasy', S.t); if (gr) m *= 1 - gr / 100; // DEV-CRAFT2 膩：一段時間內腳程略降
    if (SICK) m *= SICK.speedMult(); // DEV-SICK：風寒重症腳程降一檔
    m *= MM().pace || 1; // DEV-MAGIC-d：60 歲起腳程 ×0.9
    return m;
  }
  // SPEC-TIME 7.2 腳程：M 以整數百分點 half-up 取兩位，判檔與算時間都用這個值（倍率公式本身不變）
  function paceMult() { return Math.floor(speedMult() * 100 + 0.5 + 1e-9) / 100; }
  // 單一邊的有效腳程 M_i：雪天野徑 ×0.85、官道 ×0.925 與左欄 M 相乘後再 half-up 取兩位（3.1、7.2）
  // 假設：雪的倍率取「出發當下」的天候（行走途中跨 05:00 換天候日不重算）。
  // DEV-WX：大雨、大霧、大雪的速度（D.TIME.WX_SPEED）；大雪隔天積雪仍比照雪慢一日；颶風來襲官道再 ×0.7
  // DEV-BAL1：颶風來襲時野徑再 ×0.6（原本封死不能走）
  function edgeMult(e, t) {
    if (t === undefined) t = S.t;
    const sp = D.TIME.WX_SPEED[weatherAt(t)];
    let f = sp ? (e.road ? sp.road : sp.wild) : 1;
    if (snowpack(t)) f = Math.min(f, e.road ? D.WX.SNOWPACK.road : D.WX.SNOWPACK.wild);
    if (evStrike('typhoon', t)) f *= e.road ? D.WX.TYPHOON.ROAD_SPEED : D.WX.TYPHOON.WILD_SPEED;
    return Math.floor(speedMult() * f * 100 + 0.5 + 1e-9) / 100;
  }
  function paceName(m) {
    const k = Math.round((m === undefined ? paceMult() : m) * 100), cuts = D.TIME.PACE_CUTS; let i = 0;
    while (i < cuts.length && k < Math.round(cuts[i] * 100)) i++;
    return D.TIME.PACE_NAMES[i];
  }
  function armor() {
    let a = 0;
    allEquipped().forEach((eq) => {
      const B = eqBase(eq); let v = B.armor || 0;
      if (B.ac === 'light') v *= 1 + profLv('qing') / 200;
      if (B.ac === 'heavy') v *= 1 + profLv('zhong') / 200;
      a += v;
    });
    return Math.round(a + affixSum('armor'));
  }
  // 目前武器對應的熟練度：無主手＝拳腳
  function weaponType() { return S.equip.main ? eqBase(S.equip.main).wtype || 'dao' : 'quan'; }
  function weaponDmg() {
    const wt = weaponType(), kick = MM().noHands, lv = kick ? 0 : profLv(wt); // DEV-MAGIC-d：兩手都廢＝踢，不吃拳腳熟練
    const m = S.equip.main ? eqBase(S.equip.main).dmg : kick ? D.MAGIC.FORBID.kick : [1 + Math.floor(lv / 8), 3 + Math.floor(lv / 6)];
    const o = S.equip.off && eqBase(S.equip.off).dmg ? eqBase(S.equip.off).dmg : [0, 0];
    const src = wt === 'gong' ? 'shen' : 'li';
    const flat = affixSum('dmg') + Math.floor((attrVal(src) - 10) / 2) + Math.floor(lv / 12);
    const pct = 1 + affixSum('dmgp') / 100;
    return [Math.max(1, Math.round((m[0] + o[0] + flat) * pct)), Math.max(1, Math.round((m[1] + o[1] + flat) * pct))];
  }
  function hitChance() {
    let h = 0.86 + affixSum('acc') / 100 + profLv(weaponType()) * 0.0015 + (attrVal('shen') - 10) * 0.005;
    if (S.fat >= 80) h -= 0.15;
    if (S.food < 20) h -= 0.05;
    const cf = coldFx(); if (cf.hit) h += cf.hit; // 寒顫 −10%、凍僵 −15%（6.1；命中相加後夾 0.3–0.98）
    h += wxHitAdd(); // DEV-WX：弓弩受風與大霧影響（地城不看天候）
    if (SICK) h += SICK.hitAdd(); // DEV-SICK：瘴病命中 −5%
    if (MG()) h += MG().hitAdd(); // DEV-MAGIC-b：咒噬命中 −5%
    return clamp(h, 0.3, 0.98);
  }
  function dodgeChance() { return clamp(0.1 + profLv('shan') * 0.002 + (attrVal('shen') - 10) * 0.01, 0.02, 0.45); }
  function priceBonus() { return clamp(1 + profLv('yi') * 0.0015 + (attrVal('kou') - 10) * 0.01, 0.7, 1.4); }
  function tideOn() { return !!(S.world.tide && dayOf(S.t) >= S.world.tide.start && dayOf(S.t) <= S.world.tide.end); }

  // ================= 紀錄 =================
  function log(text, cls) {
    S.log.push({ t: S.t, text, cls: cls || '' });
    if (S.log.length > 200) S.log.shift();
  }

  // ================= 新局／存檔（永久死亡＋城鎮檢查點雙模式預留） =================
  function newGame(seed, originId) {
    const attr = {}, attrXp = {}, prof = {};
    D.ATTRS.forEach((a) => { attr[a.id] = 10; attrXp[a.id] = 0; });
    D.PROFS.forEach((p) => (prof[p.id] = { lv: 0, xp: 0 }));
    S = {
      schema: SCHEMA,
      seed: seed >>> 0, rng: seed >>> 0, uid: 0,
      meta: { saveMode: 'permadeath', createdAt: Date.now() },
      name: null, origin: null, // name 由取名頁確定後寫入 { sur, given }（UI-01 §1）
      t: DAY_START, loc: 'huiyao', scene: 'origin', overlay: null,
      hp: 80, food: 80, fat: 10, silver: 60, corrupt: 0,
      attr, attrXp, prof, profTab: 'ye',
      skills: [],
      equip: { main: null, off: null, head: null, chest: null, gloves: null, boots: null, amulet: null, ring1: null, ring2: null, belt: null, bag: null, cart: null, cartLocked: true },
      pack: [], ground: { node: 'huiyao', items: [] },
      nodes: {}, fire: false, fireUntil: 0, cold: 0, // SPEC-TIME 10.1：營火熄滅時刻、寒意（缺欄位的舊存檔以 0 補，見 timeFields）
      quests: [], rumors: [], freeRumor: {},
      world: { tide: null, next: 0, hurt: {} },
      // SPEC-01 §1／§3.3 預留欄位（只存、不做介面；內容由 SPEC-02 定）
      wanted: {}, hostility: {}, jurisdiction: null, influence: {},
      known: {}, found: {}, visited: {}, codex: [], reported: [], rep: { dawn: 0, star: 0, crow: 0 },
      talk: {}, say: null, street: null, journalTab: 'quest', mapView: 'region',
      combat: null, event: null, loot: null,
      townTab: null, trade: null, dest: null, retreatSel: [],
      log: [], stats: { kills: 0, gathers: 0, crafts: 0, hours: 0, maxSilver: 60, bounties: 0, rumors: 0, finds: 0, cause: '' },
      shops: {}, dead: null,
    };
    campFields(S); // DEV-CAMP：已會的方子、藥爐投料、祛瘴藥力（缺欄位的舊存檔讀檔時一樣以預設補）
    wxFields(S); // DEV-WX：油布棚、紅霧與烤柴累積、看天色、已清的斷路（缺欄位讀檔時以預設補）
    if (DYN) DYN.fields(S); // DEV-DYN：S.dyn（缺欄位讀檔時以預設補，不升 SCHEMA）
    initTownWorld(S);
    if (NPC) NPC.fields(S); // DEV-NPC：職位現任、各鎮人口（S.world.np／people／chron）
    // 獸潮首次日程改用世界擲骰（SPEC-01 E4；對齊 sim/lib/world.js 的 'tide-first'）
    S.world.next = wri('tide-first', 0, 0, D.TIDE.first[0], D.TIDE.first[1]);
    S.equip.bag = newEq('bag_cloth').eq;
    padPack();
    if (originId) applyOrigin(originId, D.NAME_DEFAULT); // 開局捷徑（?origin=…）：跳過標題與取名頁，用預設名
    else emit();
  }
  // ================= 取名（DEV-01／UI-01） =================
  // 硬規則（UI-01 §4）：姓 1–2 字、名 1–2 字，合計 2–4 個中文字；只收 CJK 統一漢字；不收空白、符號、英數。
  // 自訂名只再擋「整名（姓＋名）與 NAME_TAKEN 完全相同」（取名禁字規則定稿 v1.0 §3；2026-11-28 17:52 mumi 拍板）。
  // 不攔單字、不攔「包含」，不做其他字面檢查：滿、衡、單獨數字字、姓釋、悟X、性別輩分字、難字、勢力特徵單字都放行；預設「沈衡」合法。
  const CJK = /^[\u3400-\u4DBF\u4E00-\u9FFF\u{20000}-\u{2A6DF}\u{2A700}-\u{2EBEF}\u{30000}-\u{3134F}]$/u;
  function nameErrors(sur, given) {
    const a = Array.from(String(sur == null ? '' : sur)), b = Array.from(String(given == null ? '' : given));
    const errs = [];
    if (!a.concat(b).every((ch) => CJK.test(ch))) errs.push('chars');
    if (a.length < 1 || a.length > 2 || b.length < 1 || b.length > 2) errs.push('length');
    if (!errs.length && D.NAME_TAKEN.includes(a.join('') + b.join(''))) errs.push('taken');
    return errs;
  }
  // 全名：S.name = { sur, given }
  function fullName(n) { n = n === undefined ? (S && S.name) : n; return n && n.sur && n.given ? n.sur + n.given : ''; }
  // 身分：開局一律「平民」；找不到對應卡（例如舊存檔的已移除出身）時也顯示平民（假設）
  function identity() { return (D.ORIGINS.find((o) => o.id === S.origin) || D.ORIGINS[0]).name; }
  // 懸賞令只預留名字欄（UI-01 §2／§4；通緝令畫面不在本包）。告示榜、判決書、獵令之後一律從這裡讀 S.name。
  function wantedPoster(silver) { return { name: fullName(), text: '緝拿 ' + fullName() + '，賞銀 ' + silver + ' 兩，死活不論' }; }
  // 隨機鈕：整池 60 組抽一組，不依身分、性別或風格篩選。
  // 假設：UI 層的隨機不使用 S.rng（避免改動遊戲內亂數序列），用 Math.random。
  function randomName() { const p = D.NAME_POOL[Math.floor(Math.random() * D.NAME_POOL.length)]; return { sur: p[0], given: p[1] }; }
  // 舊存檔後備名：固定「沈衡」（製作人 16:46 裁決第 2 項；living-world v0.2 §6、UI-01）。名池只給新開局「隨機」鈕用。
  function fallbackName() { return { sur: D.NAME_DEFAULT.sur, given: D.NAME_DEFAULT.given }; }
  function hasNameStruct(n) { return !!(n && typeof n === 'object' && typeof n.sur === 'string' && typeof n.given === 'string' && n.sur && n.given); }
  // 標題頁點「平民」卡 → 中欄取名頁
  function chooseOrigin(id) {
    if (S.scene !== 'origin') return;
    S.origin = (D.ORIGINS.find((o) => o.id === id) || D.ORIGINS[0]).id;
    S.scene = 'naming';
    emit();
  }
  // 返回標題：不寫入名字
  function backToTitle() {
    if (S.scene !== 'naming') return;
    S.origin = null; S.scene = 'origin';
    emit();
  }
  function confirmName(sur, given) {
    if (S.scene !== 'naming' || nameErrors(sur, given).length) return false;
    applyOrigin(S.origin, { sur, given });
    return true;
  }
  function applyOrigin(id, name) {
    S.name = { sur: name.sur, given: name.given };
    const O = D.ORIGINS.find((o) => o.id === id) || D.ORIGINS[0];
    S.origin = O.id;
    Object.keys(O.attr).forEach((k) => (S.attr[k] = O.attr[k]));
    Object.keys(O.prof).forEach((k) => (S.prof[k].lv = O.prof[k]));
    O.gear.forEach((b) => { const eq = newEq(b).eq; const slot = eqBase(eq).slot; S.equip[slot] = eq; });
    S.silver = O.silver; S.stats.maxSilver = O.silver;
    S.pack = [{ k: 'pot_hp', n: 2 }, { k: 'bread', n: 2 }];
    padPack();
    (O.items || []).forEach(([k, n]) => addItem({ k, n }));
    S.hp = maxHp();
    S.scene = 'town'; S.townTab = null; S.visited.huiyao = true;
    restockShops();
    D.BOUNTIES.forEach((b) => S.quests.push(fixedQuest(b)));
    genQuests();
    log(fullName() + '（' + O.name + '）在灰窯鎮醒來。鎮衙的「灰髯狼 ×3」已揭下。');
    log(window.SHL_ISO && window.SHL_ISO.on() ? 'WASD 或點空地走動，走到門口就進去；能互動的人和東西走近或滑鼠指到會描黃邊、出名字，點它或按 E。左下角是小地圖。' : '點建築進去辦事，點路人交談。離鎮後每個地點都能探查。');   // 斜視角場景：建築不能點（SPEC-ART4 v0.6）
    save();
    emit();
  }
  function fixedQuest(b) { return { id: b.id, town: b.town, g: b.g, ic: b.enemy || b.item || D.NODES[b.dungeon].ic, title: b.title, kind: b.kind, enemy: b.enemy, item: b.item, dungeon: b.dungeon, need: b.need, reward: b.reward, due: null, fixed: true, giver: b.giver || null, prog: 0, status: b.giver ? 'hidden' : b.start ? 'active' : 'open', taken: b.start ? dayOf(S.t) : null }; }
  // 貨架：每棟有貨的建築各自補貨；行商每天換貨；撿骨師賣未鑑定的撿來裝備
  function stockRow(row) {
    const [k, price, extra, rep] = row;
    if (D.BASES[k]) return { it: newEq(k, typeof extra === 'string' ? extra : 'white'), price, stock: 1, rep: rep || null };
    return { it: { k, n: 1 }, price, stock: extra || 5, rep: rep || null };
  }
  function restockShops() {
    const fill = (bid) => {
      const B = D.BUILDINGS[bid];
      if (B.stock) {
        // 獸潮沒擊退：城鎮受創，貨架剩一半
        const hurt = townHurt(B.place);
        S.shops[bid] = B.stock.filter((row, i) => !hurt || i % 2 === 0).map(stockRow);
      } else if (B.pool) {
        const pool = B.pool.slice(); const out = []; const n = B.rotate + (perkOk('star', 10) ? 2 : 0);
        while (out.length < n && pool.length) out.push(stockRow(pool.splice(Math.floor(rnd() * pool.length), 1)[0]));
        (B.fixed || []).forEach((row) => out.push(stockRow(row))); // DEV-CAMP：常備貨（柴、火折子）排在輪換貨後面
        S.shops[bid] = out;
      } else if (B.gamble) {
        S.shops[bid] = [];
        for (let i = 0; i < B.gamble; i++) { const it = lootEq(pickW({ blue: 64.5, rare: 35, legend: 0.5 })); /* SPEC-DUN 7.4：傳奇每件 0.5% */ S.shops[bid].push({ it, price: Math.round(eqBase(it.eq).val * 0.9 + 12), stock: 1, rep: null }); }
        (B.fixed || []).forEach((row) => S.shops[bid].push(stockRow(row))); // DEV-CRAFT：撿骨師常備骨粉（SPEC-CRAFT 2.3）
      }
    };
    const ids = Object.keys(D.BUILDINGS);
    ids.filter((bid) => !D.BUILDINGS[bid].reg).forEach(fill);
    // DEV-REGION2：其他大區的店最後補，S.rng 與裝備編號另算（硬性要求：灰窯原的種子結果不變）
    const r0 = S.rng, u0 = S.uid; S.uid = S.uidR || 1e7;
    ids.filter((bid) => D.BUILDINGS[bid].reg).forEach(fill);
    S.uidR = S.uid; S.uid = u0; S.rng = r0;
    if (SEASON) ids.forEach((bid) => SEASON.stockAdd(bid, S.t).forEach((row) => (S.shops[bid] = S.shops[bid] || []).push(stockRow(row)))); // DEV-SEASON-2：季節貨架（棉襖），加在貨架最後
    delete S.shopDeg; degSync(); // UIC-T1：降級店補到降級後上限（貨架剛從基準重建，旗標重算一次＝只乘一次 0.7）
    if (DYN) DYN.afterRestock(); // DEV-DYN：事件的少上架（失竊沒追回）
    // DEV-BAL2：記下今天每家店上架過哪些貨（只記非裝備的 k、品級、標價），賣光之後收購價上限仍照算（見 resaleCap）
    S.listed = {};
    // 裝備也記（mumi 12:55 Q6：同店轉賣上限也套裝備）：只記裝備身分 base＋品級，不記編號
    Object.keys(S.shops).forEach((bid) => { S.listed[bid] = (S.shops[bid] || []).map((r) => ({ it: r.it.k === 'eq' ? { k: 'eq', eq: { base: r.it.eq.base, rarity: r.it.eq.rarity } } : { k: r.it.k, q: r.it.q }, price: r.price, rep: r.rep })); });
    S.shopDay = dayOf(S.t);
  }
  function townHurt(tid) { return (S.world.hurt[tid] || 0) >= dayOf(S.t); }
  function save() {
    if (!S) return;
    // 純永久死亡：死後不再寫回存檔
    if (S.dead && S.meta.saveMode === 'permadeath') { wipeSave(); return; }
    const back = NPC ? NPC.split(S) : null; // DEV-NPC：人與世間誌拆鍵另存（有變動才寫）
    try {
      const wrap = { schema: SCHEMA, saveMode: S.meta.saveMode, state: S, checkpoint: null };
      const prev = readRaw();
      if (prev && prev.checkpoint) wrap.checkpoint = prev.checkpoint;
      localStorage.setItem(SAVE_KEY, JSON.stringify(wrap));
    } catch (e) { if (NPC && typeof localStorage !== 'undefined' && e && /quota/i.test(e.name + e.message)) log(D.NPC_STR.saveWarn, 'bad'); /* 無痕或停用儲存時忽略；存不下要警告（SPEC-NPC 5.7） */ } finally { if (back) back(); }
  }
  function readRaw() {
    try { const raw = localStorage.getItem(SAVE_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  // 城鎮檢查點快照：僅 saveMode === 'checkpoint' 時寫入（MVP 介面只跑純永久死亡）
  function checkpointSnapshot() {
    if (S.meta.saveMode !== 'checkpoint') return;
    try {
      const wrap = readRaw() || { schema: SCHEMA };
      wrap.checkpoint = JSON.parse(JSON.stringify(S));
      localStorage.setItem(SAVE_KEY, JSON.stringify(wrap));
    } catch (e) { /* ignore */ }
  }
  function wipeSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } if (NPC) NPC.wipe(); }
  function load() {
    const w = readRaw();
    if (!w || w.schema !== SCHEMA || !w.state || w.state.dead) return false;
    S = w.state;
    // SPEC-01 AC-J5／§2：讀到沒有 world.towns 的存檔，以起手值補、不回補過去（DEV-02 完成標準明文要求的唯一初始化例外，不是舊檔遷移）
    if (!S.world.towns) initTownWorld(S);
    // DEV-REGION2（F12）：新開的大區：缺的鎮以起手值補、缺的固定懸賞補上（存檔不做舊檔相容，這裡只顧同一局的資料完整）
    D.WORLD.TOWNS.forEach((tid) => { if (!S.world.towns[tid]) S.world.towns[tid] = newTown(tid); });
    D.BOUNTIES.forEach((b) => { if (!S.quests.some((q) => q.id === b.id)) S.quests.push(fixedQuest(b)); });
    // DEV-01 舊存檔後備名（本批唯一的舊檔例外）：沒有姓名結構時，寫入固定「沈衡」並寫回
    if (!hasNameStruct(S.name)) { S.name = fallbackName(); save(); }
    // DEV-CAMP：缺欄位以預設補（不升 SCHEMA）；舊檔裡燒著的營火 S.fire／fireUntil 原樣保留，照剩餘時間繼續燒（AC 13）
    campFields(S);
    padPack(); // UI-D：行囊固定 25 格；舊檔（10／14／16／24 格）讀進來只補空格、不丟東西，裝著的包囊照新的負重上限算
    wxFields(S); // DEV-WX：缺欄位以預設補（不升 SCHEMA）
    if (DYN) DYN.fields(S); // DEV-DYN：缺 S.dyn 的舊檔補空物件、不回補過去（SPEC-DYN 12.2）
    if (NPC) NPC.load(S); // DEV-NPC：讀回拆出去的人與世間誌（對不上就重建，不做舊檔相容）
    return true;
  }

  // ================= 行囊 =================
  function padPack() { while (S.pack.length < BAG_CAP) S.pack.push(null); }
  function countItem(k) { let n = 0; S.pack.forEach((it) => { if (it && it.k === k) n += it.n; }); return n; }
  // 只數某一品級的「材料」（不含成品實例）
  function countMat(k, q) { let n = 0; S.pack.forEach((it) => { if (it && it.k === k && !it.m && (it.q || 'white') === (q || 'white')) n += it.n; }); return n; }
  function canAdd(it) {
    if (it.k === 'eq') return S.pack.some((x) => !x);
    let left = it.n; const st = D.ITEMS[it.k].stack;
    S.pack.forEach((x) => { if (!x) left -= st; else if (sameStack(x, it)) left -= st - x.n; });
    return left <= 0;
  }
  // UI-D：放不下時的提示「行囊滿，缺 {n} 格」（n＝還差幾個空格）
  function fullMsg(it) {
    if (it.k === 'eq') return '行囊滿，缺 1 格';
    let left = it.n; const st = D.ITEMS[it.k].stack;
    S.pack.forEach((x) => { if (!x) left -= st; else if (sameStack(x, it)) left -= st - x.n; });
    return '行囊滿，缺 ' + Math.max(1, Math.ceil(left / st)) + ' 格';
  }
  // 加入行囊；放不下的部分落到地面，回傳落地數量
  function addItem(it) {
    if (it.k === 'eq') {
      const i = S.pack.findIndex((x) => !x);
      if (i >= 0) { S.pack[i] = it; return 0; }
      return dropToGround(it) ? 1 : 1;
    }
    const st = D.ITEMS[it.k].stack;
    let left = it.n;
    S.pack.forEach((x) => { if (left > 0 && sameStack(x, it) && x.n < st) { const m = Math.min(st - x.n, left); x.n += m; left -= m; } });
    for (let i = 0; i < S.pack.length && left > 0; i++) {
      if (!S.pack[i]) { const m = Math.min(st, left); S.pack[i] = stackOf(it, m); left -= m; }
    }
    if (left > 0) dropToGround(stackOf(it, left));
    return left;
  }
  // 扣掉某種物品 n 件（不分品級；先扣凡品與沒有實例資料的，再扣好的，避免用掉玩家的好東西）
  function removeItem(k, n) {
    for (let pass = 0; pass < 2 && n > 0; pass++) {
      for (let i = S.pack.length - 1; i >= 0 && n > 0; i--) {
        const x = S.pack[i];
        if (x && x.k === k && (pass === 1 || (!x.m && !x.q && !x.mark))) { const m = Math.min(x.n, n); x.n -= m; n -= m; if (x.n <= 0) S.pack[i] = null; }
      }
    }
  }
  // 只扣某一品級的材料（藥爐投料用）
  function removeMat(k, q, n) {
    for (let i = S.pack.length - 1; i >= 0 && n > 0; i--) {
      const x = S.pack[i];
      if (x && x.k === k && !x.m && (x.q || 'white') === (q || 'white')) { const m = Math.min(x.n, n); x.n -= m; n -= m; if (x.n <= 0) S.pack[i] = null; }
    }
  }
  function ensureGround() { if (S.ground.node !== S.loc) { S.ground = { node: S.loc, items: [] }; } }
  function dropToGround(it) {
    ensureGround();
    if (it.k !== 'eq') {
      const same = S.ground.items.find((x) => sameStack(x, it));
      if (same) { same.n += it.n; return true; }
    }
    if (S.ground.items.length >= 10) { log(itemName(it) + ' 散落遺失（地面已滿）', 'bad'); return false; }
    S.ground.items.push(it);
    return true;
  }
  function pickupGround(i, toIdx) {
    ensureGround();
    const it = S.ground.items[i];
    if (!it) return;
    if (it.k === 'eq') {
      if (!canAdd(it)) { log(fullMsg(it), 'bad'); return emit(); }
      S.ground.items.splice(i, 1);
      if (toIdx !== undefined && S.pack[toIdx] === null) S.pack[toIdx] = it; else addItem(it);
    } else {
      // 盡量撿：能放多少放多少
      const st = D.ITEMS[it.k].stack; let room = 0;
      S.pack.forEach((x) => { if (!x) room += st; else if (sameStack(x, it)) room += st - x.n; });
      const m = Math.min(room, it.n);
      if (m <= 0) { log(fullMsg(it), 'bad'); return emit(); }
      addItem(stackOf(it, m)); it.n -= m;
      if (it.n <= 0) S.ground.items.splice(i, 1);
    }
    log('撿起 ' + itemName(it));
    commit();
  }

  // ================= 時間流逝與生存（SPEC-TIME 第 5、6 節：按整點切片結算） =================
  // 10.1：缺欄位（舊存檔）讀到時以預設補（寒意 0、營火熄滅時刻 0）；不寫舊檔遷移、不升 SCHEMA
  function timeFields(st) {
    if (typeof st.cold !== 'number') st.cold = 0;
    if (typeof st.fireUntil !== 'number') st.fireUntil = 0;
  }
  // 5.3 exposure：opts.exposure 可覆寫；否則依場景推導。
  // 假設：在地圖畫面（S.scene='map'）時依所在節點種類推導（城鎮→town、地城→dungeon、荒野→有火 camp／無火 outdoor）。
  function exposureOf() {
    if (S.scene === 'dynsite') return S.fire ? 'camp' : 'outdoor'; // DEV-DYN：人在野外的動態點
    if (S.scene === 'town') { const B = bld(); return B && B.place === S.loc ? 'indoor' : 'town'; }
    if (S.scene === 'dungeon' || S.dunAt) return 'dungeon'; // DEV-FIX-PLAY：動態地城（S.dunAt）裡打仗也算地城
    const N = D.NODES[S.loc];
    if (N && N.kind === 'town') return 'town';
    if (N && N.kind === 'dungeon') return 'dungeon';
    return S.fire ? 'camp' : 'outdoor';
  }
  // 地點寒冷差異（10.1 coldOffset，預設 0；數值歸 SPEC-SEASON，本包不填）
  function coldOffsetOf(id) { const N = D.NODES[id] || {}, X = D.WILDS[id] || D.DUNGEONS[id] || {}; return N.coldOffset || X.coldOffset || (SEASON ? SEASON.coldOffset(id) : 0); } // DEV-SEASON-2：地點沒寫時用分區預設
  // 禦寒點數 S.warm = min(4, Σ裝備.warm)（裝備數值歸 SPEC-SEASON，目前全為 0）
  function warmPts() { let w = 0; allEquipped().forEach((eq) => (w += eqBase(eq).warm || 0)); return Math.min(D.TIME.COLD.WARM_MAX, w); }
  // 6.4 寒意每小時變化。outdoor：g = max(OUT_FLOOR, S_eff + P + W + coldOffset − warm)；其餘為緩解或地城的 coldOffset
  // DEV-BAL2（數值抽查 1129 問題 3）：野外下限 0 → −2，g 為負（春夏秋晴天的白天）時照負值退寒、每小時最多退 2；冬季 g 恆正，數字不變
  function coldRate(exposure, t, wx, loc) {
    const C = D.TIME.COLD;
    if (exposure === 'outdoor') {
      const add = TM.modAdd('coldGainAdd', { t, loc, exposure, weather: wx });
      return Math.max(C.OUT_FLOOR, TM.sEff(t) + C.PHASE[phaseOf(t)] + C.WX[wx] + coldOffsetOf(loc) - warmPts() + add);
    }
    if (exposure === 'dungeon') return Math.max(0, coldOffsetOf(loc));
    if (exposure === 'camp') return C.RELIEF.camp[wx];
    return C.RELIEF[exposure] || 0;
  }
  // ---- 切片邊界：每個整點 ∪ S.fireUntil（5.1）；另把營業邊界與關前 30 分（8.1）、曆法事件起訖（9.3）也當邊界，
  // 讓 shop.*／cal.event 的處理器看到的 S.t 就是該時刻（假設：規格 5.1 只列整點與 fireUntil，多切的點只讓切片更細，速率結果不變）。
  let SHOP_CUTS = null;
  function shopCuts() {
    if (SHOP_CUTS) return SHOP_CUTS;
    const set = new Set();
    Object.keys(D.BUILDINGS).forEach((bid) => { const h = TM.hoursOf(D.BUILDINGS[bid]); if (h) { set.add(h[0]); set.add(h[1]); set.add(((h[1] - D.TIME.SHOP_WARN) % 1440 + 1440) % 1440); } });
    return (SHOP_CUTS = Array.from(set).filter((m) => m % 60 !== 0));
  }
  // 曆法事件（9.3）在某日的開始與結束時刻；dayOfSeason／startMin／durationH 任一為 null 即不觸發（十二神祭空殼）
  function calSpans(dayLo, dayHi) {
    const out = [];
    D.CAL_EVENTS.forEach((E) => {
      if (E.dayOfSeason == null || E.startMin == null || E.durationH == null) return;
      for (let d = dayLo; d <= dayHi; d++) {
        const t = (d - 1) * 1440;
        if ((E.season == null || seasonOf(t) === E.season) && dayOfSeason(t) === E.dayOfSeason) out.push({ E, start: t + E.startMin, end: t + E.startMin + Math.round(E.durationH * 60) });
      }
    });
    return out;
  }
  function calLookback() { let h = 0; D.CAL_EVENTS.forEach((E) => { if (E.durationH) h = Math.max(h, E.durationH); }); return Math.ceil(h / 24) + 1; }
  function nextCut(st, t, tEnd) {
    let n = Math.floor(t / 60) * 60 + 60;
    if (st.fire && st.fireUntil > t && st.fireUntil < n) n = st.fireUntil;
    const base = t - minOfDay(t);
    shopCuts().forEach((m) => [base + m, base + m + 1440].forEach((x) => { if (x > t && x < n) n = x; }));
    calSpans(dayOf(t) - calLookback(), dayOf(t) + 1).forEach((s) => [s.start, s.end].forEach((x) => { if (x > t && x < n) n = x; }));
    return Math.min(n, tEnd);
  }
  // 切片內線性變化 v(s) = a + (b − a)·s（s ∈ [0, 1]）時，條件成立的區段：ge＝v ≥ X，否則 v < X
  function span(a, b, X, ge) {
    const ok0 = ge ? a >= X : a < X, ok1 = ge ? b >= X : b < X;
    if (ok0 && ok1) return [0, 1];
    if (!ok0 && !ok1) return [0, 0];
    const s = clamp((X - a) / (b - a), 0, 1);
    return ok0 ? [0, s] : [s, 1];
  }
  // ---- 5.2 切片結算核心：live＝真的推進（寫 S、發事件、日誌、死亡）；否則只在副本上算（previewSurvival 用，純函式）
  function settle(st, mins, opts, live) {
    const tEnd = st.t + mins, base = opts.exposure || exposureOf(), DR = D.TIME.DRAIN, mh = maxHp();
    const fatBase = (opts.fatMult || 1) * (1 - affixSum('fatred') / 100) * clamp(1 - (attrVal('xin') - 10) * 0.02, 0.6, 1.3);
    while (st.t < tEnd) {
      const t0 = st.t, t1 = nextCut(st, t0, tEnd), dm = t1 - t0, f = dm / 60;
      // 1. 時段、季節、天候、exposure 一律取切片起點
      const phase = phaseOf(t0), season = seasonOf(t0), wx = weatherAt(t0);
      // DEV-WX：雷陣雨（沒遮蔽）、颶風來襲（沒天然遮蔽）把營火澆熄；熄火後這一片就算 outdoor
      if (st.fire && st.fireUntil > t0 && fireDoused(t0)) { st.fire = false; if (live) log(D.WX_STR.doused, 'bad'); }
      const exposure = base === 'camp' && !st.fire ? 'outdoor' : base;
      if (live) wxSlice(t0, dm, exposure);
      const ctx = { t: t0, loc: S.loc, exposure, phase, season, weather: wx };
      // 2. 營火：到時熄滅（B4：熄火時刻是切片邊界，之後的切片視為 outdoor）
      if (st.fire && t1 >= st.fireUntil) { st.fire = false; if (live) log(D.TIME_STR.fireOut); }
      const pre = { food: st.food, fat: st.fat, cold: st.cold };
      // 3. 飽食：opts.food 為整個行動的總量，按切片分鐘比例攤派；沒給就 4／小時。
      //    季節倍率取切片起點；睡眠（opts.foodSeasonAt）依 6.2 裁定以起床時刻判定、整段同一倍率
      const fs = D.TIME.FOOD_MULT[opts.foodSeasonAt !== undefined ? seasonOf(opts.foodSeasonAt) : season] * TM.modMul('foodMult', ctx);
      const rawFood = st.food - (opts.food !== undefined ? (opts.food * dm) / mins : 4 * f) * fs;
      st.food = clamp(rawFood, 0, 100);
      // 4. 疲累：沒給就 2／小時；只乘正值（恢復量不乘）；寒意 ≥30（切片起點）再 ×1.2
      const df = opts.fat !== undefined ? (opts.fat * dm) / mins : 2 * f;
      const fm = fatBase * (coldFx(pre.cold).fatMult || 1) * TM.modMul('fatMult', ctx);
      const fCap = 100 + TM.modAdd('fatCapAdd', ctx); // DEV-SICK：瘴病疲累上限 −15（沒有修正器時就是 100）
      const rawFat = st.fat + (df > 0 ? df * fm : df);
      st.fat = clamp(rawFat, 0, fCap);
      // 5. 寒意
      const rawCold = st.cold + coldRate(exposure, t0, wx, S.loc) * f;
      st.cold = clamp(rawCold, 0, 100);
      // 6. 生命：切片內食、疲、寒都是線性變化，扣血與回復只算「條件成立的那一段」的時間
      //    （AC 23：飽食 5、每小時 1.25，第 4.0 小時歸零，其後 9 小時才扣 3×9＝27；不論就寢是否在整點都一樣）
      const len = (a, b) => Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0]));
      const zFood = span(-pre.food, -rawFood, 0, true), fat100 = span(pre.fat, rawFat, fCap, true);
      const c90 = span(pre.cold, rawCold, 90, true), c100 = span(pre.cold, rawCold, 100, true), cLt100 = span(pre.cold, rawCold, 100, false);
      const dr = { cold: (DR.cold90 * len(c90, cLt100) + DR.cold100 * len(c100, [0, 1])) * f, food: DR.food * len(zFood, [0, 1]) * f, fat: DR.fat * len(fat100, [0, 1]) * f };
      dr.sick = TM.modAdd('hpDrainAdd', ctx) * f; // DEV-SICK：重症每小時掉血（腹疾、化膿）；和三項生存扣血一起受上限 6／小時
      const drain = Math.min(dr.cold + dr.food + dr.fat + dr.sick, (DR.cap + TM.modAdd('hpDrainCap', ctx)) * f);
      const hp0 = st.hp;
      // 自然回復：飽食 ≥30 且 寒意 <60（6.5）
      const rg = len(span(pre.food, rawFood, 30, true), span(pre.cold, rawCold, 60, false));
      if (!opts.noRegen && rg > 0) st.hp = Math.min(mh, st.hp + D.TIME.REGEN * f * rg * TM.modMul('regenMult', ctx)); // DEV-SICK：化膿時不自然回復
      st.hp -= drain;
      // 睡眠保護（6.5、Q7）：hpFloor 只由客棧 rest／營帳 bunk 傳入，生存扣血最低留到此值；露宿與一般行動不傳
      if (opts.hpFloor !== undefined && st.hp < opts.hpFloor) st.hp = opts.hpFloor;
      if (drain > 0) {
        // 死因：本切片扣血最大的一項，同值時 凍 > 餓 > 力竭
        const k = ['cold', 'food', 'fat', 'sick'].reduce((a, b) => (dr[b] > dr[a] ? b : a), 'cold'); // DEV-SICK：病的扣血最大時死因「病重不起」
        st.cause = D.TIME_STR.cause[k];
      }
      st.t = t1;
      // 7. 致死：中止後續切片，S.t 停在該切片終點
      if (st.hp <= 0) { st.deadAt = t1; break; }
      if (!live) continue;
      // 8. 跨階與結算事件
      ['food', 'fat', 'cold'].forEach((k) => { const a = stageOf(k, pre[k]), b = stageOf(k, st[k]); if (a !== b) TM.emit('survival.stage', { stat: k, from: a.id, to: b.id }); });
      TM.emit('survival.settle', { drain: { food: dr.food, fat: dr.fat, cold: dr.cold }, hpDelta: st.hp - hp0 });
      TM.emit('time.slice', { t0, t1, phase, season, weather: wx, exposure, rest: opts.rest, frac: dm / mins }); // DEV-MAGIC-a：rest＝睡床／露宿／打坐（回氣按切片攤）
      // 9. 邊界事件（固定順序）
      boundaryEvents(t0, t1);
    }
  }
  function boundaryEvents(t0, t1) {
    const E = TM.emit;
    if (t1 % 60 === 0) E('time.hour', { t: t1, hour: minOfDay(t1) / 60 });
    const p0 = phaseOf(t0), p1 = phaseOf(t1); if (p0 !== p1) E('time.phase', { from: p0, to: p1, t: t1 });
    const w0 = weatherAt(t0), w1 = weatherAt(t1); if (w0 !== w1) E('time.weather', { from: w0, to: w1, t: t1 });
    wxBoundary(t1); // DEV-WX：05:00 換天候日時發 wx.day／wx.phase／wx.aftermath
    if (minOfDay(t1) === 0) {
      E('time.newDay', { day: dayOf(t1) });
      const s0 = seasonOf(t1 - 1), s1 = seasonOf(t1);
      if (s0 !== s1) E('time.season', { from: s0, to: s1 });
      if (dayOfSeason(t1) === D.TIME.EVE_DAY) E('time.seasonEve', { season: s1, next: (s1 + 1) % 4, daysLeft: D.TIME.SEASON_DAYS - D.TIME.EVE_DAY + 1 });
      if (yearOf(t1) !== yearOf(t1 - 1)) E('time.year', { year: yearOf(t1) });
    }
    calSpans(dayOf(t1) - calLookback(), dayOf(t1)).forEach((s) => {
      if (s.start === t1) E('cal.event', { id: s.E.id, kind: s.E.kind, stage: 'start' });
      if (s.end === t1) E('cal.event', { id: s.E.id, kind: s.E.kind, stage: 'end' });
    });
    shopEvents(t1);
  }
  // 8.1：營業邊界與關前 30 分發 shop.open／shop.close；「X 快打烊了」日誌只寫人所在城鎮的店，合成一行
  function shopEvents(t) {
    const m = minOfDay(t), soon = [];
    Object.keys(D.BUILDINGS).forEach((bid) => {
      const B = D.BUILDINGS[bid], h = TM.hoursOf(B); if (!h) return;
      if (m === h[0]) TM.emit('shop.open', { bid, t, soon: false });
      if (m === h[1]) TM.emit('shop.close', { bid, t, soon: false });
      if (m === ((h[1] - D.TIME.SHOP_WARN) % 1440 + 1440) % 1440) { TM.emit('shop.close', { bid, t, soon: true }); if (S.scene === 'town' && B.place === S.loc && isOpen(bid, t)) soon.push(B.name); }
    });
    if (soon.length) log(D.TIME_STR.soon.replace('{names}', soon.join('、')));
  }
  // B10：0 小時直接返回、不發事件；負數視為錯誤，不回溯時間
  function passTime(hours, opts) {
    opts = opts || {};
    if (!(hours > 0)) { if (hours < 0) console.assert(false, 'passTime：時數不可為負', hours); return; }
    const mins = Math.round(hours * 60); if (mins <= 0) return;
    if (GUARD) guardCheck(hours, opts); // DEV-FEEL：危險行動先攔
    timeFields(S);
    const t0 = S.t;
    if (V2 && S.frac) { S.food += S.frac.food || 0; S.fat += S.frac.fat || 0; }   // D12：上一次四捨五入留下的餘數加回來
    WXACC = { camp: 0, storm: 0, mist: 0 };
    settle(S, mins, opts, true);
    const acc = WXACC; WXACC = null;
    S.stats.hours += (S.t - t0) / 60;
    // 內部數值切片中保留小數，passTime 結束才四捨五入存回（6.2 裁定：飽食整數儲存，P-01 低優先不處理）
    const f0 = S.food, a0 = S.fat;
    S.food = Math.round(S.food); S.fat = Math.round(S.fat); S.cold = Math.round(S.cold); S.hp = Math.round(S.hp);
    // D12（v2 前置，只在 ?art=3e）：小數累加器——飽食、疲累照舊整數存，捨掉的餘數記在 S.frac（舊存檔沒有＝0）；切片結果剛好卡在 0 或 100（被夾住）就清掉，不讓餘數拖慢見底／滿格
    if (V2) S.frac = { food: f0 > 0 && f0 < 100 ? f0 - S.food : 0, fat: a0 > 0 && a0 < 100 ? a0 - S.fat : 0 };
    if (S.cause) { S.stats.cause = S.cause; delete S.cause; }
    delete S.deadAt;
    wxAfterPass(acc); // DEV-WX：烤乾濕柴、紅霧潮侵蝕、雷擊（只在那種天候裡才擲 S.rng）
    checkDeath();
    if (SICK) SICK.afterPass(t0); // DEV-SICK：早上的病程、熱症重症昏倒（世界擲骰）
  }
  // 6.5 預覽：純函式，不改 S、不用 S.rng；回傳預測的食、疲、寒、hp 與是否致死（deathIn＝距今幾小時）
  function previewSurvival(hours, opts) {
    opts = opts || {};
    const st = { t: S.t, food: S.food, fat: S.fat, cold: S.cold || 0, hp: S.hp, fire: S.fire, fireUntil: S.fireUntil || 0 };
    const mins = Math.round((hours || 0) * 60);
    if (mins > 0) settle(st, mins, opts, false);
    const dead = st.hp <= 0;
    return { food: Math.round(st.food), fat: Math.round(st.fat), cold: Math.round(st.cold), hp: Math.max(0, Math.round(st.hp)), dead, deathIn: dead ? (st.deadAt - S.t) / 60 : null, cause: dead ? st.cause : null };
  }
  // DEV-FEEL（SPEC-TIME 6.7）：危險行動先攔。UI 的一次點擊用 guarded 包起來；其中任何一次 passTime 照固定消耗推算（previewSurvival，不擲骰）
  // 會讓飽食歸零並扣到生命、或會死，就撤回整個行動（S 換回點擊前的快照），回傳推算結果給 UI 出確認框。ack＝玩家選了「照走」。
  // 戰鬥中、死後、設定「危險行動不再提醒」（S.meta.noGuard）時不攔；直接呼叫遊戲函式（測試、模擬）不經過這裡
  let GUARD = null;
  const GUARD_STOP = { guard: true };
  function guardCheck(hours, opts) {
    if (GUARD.ack || GUARD.trip) return;
    const pv = previewSurvival(hours, opts);
    if (!pv.dead && !(pv.food <= 0 && pv.hp < Math.round(S.hp))) return;
    GUARD.trip = { hours, food: Math.round(S.food), hp: Math.round(S.hp), pv };
    throw GUARD_STOP;
  }
  function guarded(fn, ack) {
    if (!S || S.dead || S.combat || GUARD || (S.meta && S.meta.noGuard)) { fn(); return null; } // 巢狀（環裡代按的鈕）不能把 fn 的回傳當成攔下
    let snap; try { snap = structuredClone(S); } catch (e) { return fn(); }
    const g = (GUARD = { ack: !!ack, trip: null });
    try { fn(); } catch (e) { if (e !== GUARD_STOP) throw e; } finally { GUARD = null; }
    if (!g.trip) return null;
    S = snap; save(); emit(); // 撤回（攔下時若被 Time.on 吞掉例外、行動已跑完，也一樣換回）
    return g.trip;
  }
  // 預測會死時的二次確認（6.5、B15）：同一個行動在同一時刻按第二次才執行；不存檔
  // DEV-BAL1：warn（選填）＝不會死但很冒險時的提醒（颶風來襲走野徑），同一套「按第二次才動身」
  let deathAck = null;
  function deathConfirm(key, pv, warn) {
    if (!pv.dead && !warn) { deathAck = null; return true; }
    if (GUARD && !warn) { deathAck = null; return true; } // DEV-FEEL：點擊的行動由確認框攔，不再「按第二次」
    if (deathAck === key) { deathAck = null; return true; }
    deathAck = key;
    if (warn) log(warn, 'bad');
    if (pv.dead) log(D.TIME_STR.deathWarn.replace('{h}', Math.max(1, Math.ceil(pv.deathIn))), 'bad');
    emit();
    return false;
  }
  function newDay(day) {
    if (day === undefined) day = dayOf(S.t);
    S.nodes = {}; // 採集點每日回復
    log(fmtTime(S.t) + '，新的一天：採集點與貨架已回補。');
    // DEV-04：§5.6 用「昨日結束值」的 Ō、P̄；townTick 會先改寫 P、O，所以在它之前記下（DEV-02 流程順序不變）
    const ySnap = townSnap();
    worldTick(day);
    townTick(day);
    regionTick(day, ySnap);
    if (DYN) DYN.tick(day); // DEV-DYN 5.1：動態地點與事件的日結（讀本次日結後的城況；算出的偏移從明天的 townTick 起生效）
    restockShops();
    questTick(day);
    rumorTick(day);
  }
  // ---- 本包自己掛的預設處理器（9.1）：newDay 改由 time.newDay 事件呼叫（內容不變）；其餘只寫日誌 ----
  TM.on('time.newDay', (e) => newDay(e.day));
  TM.on('time.season', (e) => { const l = SEASON && SEASON.changeLine(e.to); if (l && S.scene === 'town') log(l); }); // DEV-SEASON 7.5：換季一行（人在鎮上）
  TM.on('time.seasonEve', (e) => log(e.next === 3 ? D.TIME_STR.winterEve : D.TIME_STR.seasonEve.replace('{next}', D.SEASONS[e.next]), e.next === 3 ? 'bad' : ''));
  TM.on('survival.stage', (e) => {
    const L = D.SURVIVAL_STAGES[e.stat], a = L.findIndex((x) => x.id === e.from), b = L.findIndex((x) => x.id === e.to), st = L[b];
    const worse = b > a, txt = (worse ? D.TIME_STR.stageUp : D.TIME_STR.stageDown).replace('{stat}', D.TIME_STR.stat[e.stat]).replace('{stage}', st.name);
    // 升到「橘」以上要有明顯提示（6.1）：日誌標紅；畫面上的狀態牌另由右欄顯示
    log(txt, worse && (st.color === 'orange' || st.color === 'red') ? 'bad' : '');
  });
  // ================= 店鋪營業（SPEC-TIME 第 8 節） =================
  // isOpen(bid, t)：minOfDay 落在 [開, 關)；再過 Time.mod('shopHours') 覆寫（後註冊者優先）。純函式
  function isOpen(bid, t) {
    const B = D.BUILDINGS[bid]; if (!B) return false;
    if (t === undefined) t = S.t;
    const open = TM.inHours(TM.hoursOf(B), t);
    const o = TM.modOverride('shopHours', { bid, t, loc: B.place, open });
    return o === undefined ? open : !!o;
  }
  // 下一次開門的時刻（≥ t）；24 小時營業回傳 t
  function nextOpen(bid, t) {
    if (t === undefined) t = S.t;
    for (let x = t, n = 0; n <= 4 * 48; n++, x = Math.floor(x / 30) * 30 + 30) if (isOpen(bid, x)) return x;
    return null;
  }
  function closedTag(bid) { const x = nextOpen(bid); return D.TIME_STR.closedTag.replace('{time}', x === null ? '—' : fmtClock(x)); }
  // 服務只在行動開始時檢查（做到一半跨過關門時間不中斷）；打烊只停用服務，不踢人（B7）
  function shopShut() {
    if (S.scene !== 'town' || !S.townTab || isOpen(S.townTab)) return false;
    const B = D.BUILDINGS[S.townTab], x = nextOpen(S.townTab);
    log(D.TIME_STR.closedLine.replace('{name}', B.name).replace('{time}', x === null ? '—' : fmtClock(x)), 'bad'); emit();
    return true;
  }
  // 7.2 等待：waitUntil('phase'＝下一個時段，或 'open:<bid>'＝該店開門)；最短 30 分、最長 12 小時；exposure 依場景推導
  function waitUntil(target) {
    if (!S || S.dead || S.combat || S.scene === 'event' || S.scene === 'loot') return;
    let to = null;
    if (target === 'phase') { const P = [300, 480, 1020, 1200], m = minOfDay(S.t); const nx = P.find((x) => x > m); to = S.t - m + (nx === undefined ? 1440 + P[0] : nx); }
    else if (typeof target === 'string' && target.indexOf('open:') === 0) { to = nextOpen(target.slice(5)); if (to === S.t) return; }
    if (to === null) return;
    const W = D.TIME.WAIT, mins = clamp(to - S.t, W.min, W.max);
    if (!deathConfirm('wait:' + target + ':' + S.t, previewSurvival(mins / 60))) return;
    passTime(mins / 60);
    commit();
  }
  function nodeState(id) {
    if (!S.nodes[id]) {
      const W = D.WILDS[id]; const pts = {};
      const tide = tideOn();
      if (W) W.points.concat(extraPoints(id), wxPoints(id)).forEach((p) => {
        let m = p.max + (ROUTE ? ROUTE.ptBonus(id, p.id) : 0); // DEV-ROUTE：窯幫「土法探礦」鐵脈上限 +1
        if (SEASON) m += SEASON.yieldAdd(p, id, S.t); // DEV-SEASON：春藥 +1、冬藥 −1、秋獸跡 +1、冬山豬／沼蛭 −1、點自己的 s（js/season_data.js）
        if (p.kind === 'herb' && !p.wx) m = wxHerbMax(m); // DEV-WX：雨後、熱旱、颶風（SPEC-WX 第 5 節；集中在 wxHerbMax）
        if (p.kind === 'track' && tide) m += 1; // 獸潮獸跡多
        if (p.every && SITES) m = SITES.ptMax(id, p, m); // DEV-NODE：每幾日才補一次的點（沼底骨層）
        pts[p.id] = Math.max(0, m);
      });
      S.nodes[id] = { pts };
    }
    // DEV-WX：當天才冒出來的天象採集點（紅霧潮過後的血苔叢）補進今天的狀態
    wxPoints(id).forEach((p) => { if (!(p.id in S.nodes[id].pts)) S.nodes[id].pts[p.id] = p.max; });
    return S.nodes[id];
  }

  function checkDeath(cause) {
    if (S.hp > 0 || S.dead) return false;
    S.hp = 0;
    die(cause || S.stats.cause || '不明');
    return true;
  }
  // B6：行走途中死亡時，死亡地點顯示為「甲往乙的途中」（travel() 設定，passTime 結束即清掉）
  let enRoute = null;
  let walkPreview = false; // DEV-BAL1：travelPreview 預覽趕路的生存時為 true（人在路上，不算擋風處）
  function die(cause) {
    if (LAW) cause = LAW.deathCause(cause); // 伏法／死於前線／死於拒捕／沉江（SPEC-02 12.2）
    const N = D.NODES[S.loc];
    const where = enRoute ? D.TIME_STR.enRoute.replace('{from}', D.NODES[enRoute.from].name).replace('{to}', D.NODES[enRoute.to].name) : (window.SHL_DUN && window.SHL_DUN.where()) || N.name; // DEV-DUN-a：死在新制地城裡寫「地城名・第 N 層」
    S.dead = {
      cause, where, when: fmtTime(S.t),
      days: dayOf(S.t), hours: Math.round(S.stats.hours),
      name: fullName(), origin: identity(), age: ageOf(S.t), date: fmtDate(S.t),
      // SPEC-02 §12.2 墓誌銘接口：本包只寫 name（玩家自取名字）；善惡、所屬、終局等欄位屬之後的包
      epitaph: Object.assign({ name: fullName(), cause }, LAW ? LAW.epitaph(cause) : {}),
      attrs: D.ATTRS.map((a) => a.name + ' ' + S.attr[a.id]).join('・'),
      profs: D.PROFS.filter((p) => profLv(p.id) > 0).sort((a, b) => profLv(b.id) - profLv(a.id)).slice(0, 5).map((p) => p.name + ' ' + profLv(p.id)).join('・') || '一事無成',
      rumors: S.stats.rumors, finds: S.stats.finds, codex: S.codex.length,
      rep: Object.keys(D.FACTIONS).filter((f) => S.rep[f] >= 1).map((f) => D.FACTIONS[f].name + ' ' + Math.floor(S.rep[f])).join('・'),
      kills: S.stats.kills, gathers: S.stats.gathers, crafts: S.stats.crafts, maxSilver: S.stats.maxSilver,
      bounties: S.stats.bounties, skills: S.skills.map((k) => D.SKILLS[k].name),
      fame: window.SHL_FAME ? window.SHL_FAME.epitaph() : null, // DEV-FAME-a 9.3
      wu: MG() ? MG().epitaph() : null, // DEV-MAGIC-d：用過禁術
      ident: ROUTE ? ROUTE.epitaph() : null,
      guide: window.SHL_GUIDE_NOW ? window.SHL_GUIDE_NOW.epitaph() : null, // DEV-GUIDE-b：一生走過的路、墓前句（SPEC-GUIDE 3.6） // DEV-ROUTE：最後的正式身分與階名、最高階的行會（SPEC-ROUTE 第 4 節）
    };
    S.combat = null; S.event = null; S.loot = null; S.overlay = null;
    S.scene = 'dead';
    log(fullName() + '死於' + where + '：' + cause, 'bad');
    // 純永久死亡：刪檔（檢查點模式則保留 checkpoint 快照，本版介面不開放）
    if (S.meta.saveMode === 'permadeath') wipeSave();
  }

  // ================= 物品使用／裝備 =================
  function useItem(i, inCombat) {
    const it = S.pack[i];
    if (!it) return false;
    if (it.k === 'eq') {
      if (it.eq.unid) { identify(i, false); return false; }
      if (inCombat) { log('戰鬥中不能換裝。', 'bad'); return false; }
      return equipTo(i, slotFor(it.eq));
    }
    const I = D.ITEMS[it.k];
    if (I.type === 'scroll' && I.spell) return MG() ? MG().readPage(i) : false; // DEV-MAGIC-a：術的殘頁
    if (I.type === 'scroll') {
      if (S.skills.includes(I.skill)) { log('已習得「' + D.SKILLS[I.skill].name + '」。'); return false; }
      S.skills.push(I.skill); S.pack[i] = null;
      log('研讀殘卷，習得「' + D.SKILLS[I.skill].name + '」', 'good');
      return true;
    }
    if (I.open && WILD()) return WILD().open(i); // DEV-WILD-a：打開無主包袱
    if (I.type !== 'use') { if (SICK) { const r = SICK.useOther(i, inCombat); if (r !== undefined) return r; } log(I.name + '：' + I.desc); return false; } // DEV-SICK：生吃、方子抄本
    const U = useOf(it), u = U.use, c = S.combat, nm = itemName(it), A = (id) => U.aff.includes(id);
    if (u.spell) return MG() ? MG().useFu(i, inCombat) : false; // DEV-MAGIC-c：符紙（戰鬥中瞬發、不耗氣；戰外＝臨摹）
    // DEV-CRAFT 塗刃（3.3 油）：舊淬毒油照舊 c.oil = true；合成的油帶藥效機率、透骨、無味
    if (U.mode === 'coat') {
      if (!inCombat || !c) { log(nm + '要在戰鬥中塗上武器。'); return false; }
      if (c.oil) { log('刀上已經有毒了。'); return false; }
      if (!it.m) { c.oil = true; log('你把毒油抹上兵刃。', 'good'); fx({ t: 'p_text', text: '淬毒' }); }
      else { c.oil = Object.assign({}, U.hit, { name: nm, pierce: A('tougu'), first: A('wuwei') || !!U.uq, sure: !!U.uq }); log('你把' + nm + '抹上兵刃。', 'good'); fx({ t: 'p_text', text: '塗刃' }); }
      return spendUse(i, it, U);
    }
    // 撒向敵人（3.3 散：麻、迷、毒）
    if (U.mode === 'throw') {
      if (!inCombat || !c) { log(nm + '要在戰鬥中撒向敵人。'); return false; }
      const e = c.enemies[c.target] && c.enemies[c.target].hp > 0 ? c.enemies[c.target] : c.enemies.find((x) => x.hp > 0);
      if (!e) return false;
      const land = A('wuwei') || !!U.uq || rnd() < CD.USE.throwHit;
      if (!land) { log('你撒出' + nm + '，' + e.name + '躲開了。'); fx({ t: 'e_text', i: e.idx, text: '落空' }); }
      else { log('你把' + nm + '撒向' + e.name + '。'); medHit(e, U.hit, true); }
      return spendUse(i, it, U);
    }
    const onlyCure = Object.keys(u).every((k) => k === 'cure');
    if (u.cure && !u.ward && onlyCure) {
      // DEV-SICK：沒中毒但有對症的病（腹疾）時照樣吃得下去
      if ((!c || !c.poison) && !(SICK && !c && SICK.wouldTreat(it))) { log('你沒有中毒。'); return false; }
      if (c && c.poison) { c.poison = 0; log('吞下' + (it.k === 'antidote' ? '解毒丸' : nm) + '，毒解了。', 'good'); fx({ t: 'p_text', text: '解毒' }); }
    } else if (u.cure && c && c.poison) { c.poison = 0; fx({ t: 'p_text', text: '解毒' }); log('毒解了。', 'good'); }
    // DEV-CAMP 祛瘴丸（SPEC-CAMP 2.3）：解毒（中毒時），並在之後 N 分鐘內不中沼毒；沒中毒也能先吃
    if (u.ward) {
      if (c && c.poison) { c.poison = 0; fx({ t: 'p_text', text: '解毒' }); }
      S.wardUntil = Math.max(S.wardUntil || 0, S.t + u.ward); log('服下' + nm + '，之後 ' + Math.round(u.ward / 6) / 10 + ' 小時不中沼毒。', 'good');
    }
    // DEV-CAMP 止血散：解除流血（戰鬥中）
    if (u.unbleed && c && c.bleed > 0) { c.bleed = 0; log('敷上' + nm + '，血止住了。', 'good'); if (inCombat) fx({ t: 'p_text', text: '止血' }); }
    // 煉藥熟練加成只給金創藥水（現況唯一回血藥；新藥照規格固定值，假設）
    if (u.hp > 0) {
      let heal = u.hp + (it.k === 'pot_hp' ? Math.round(profLv('yao') * 0.3) : 0);
      // 綿長：總量多三成，先發四成，其餘分三回（戰鬥中每回合、平時每小時）
      if (A('mianchang')) { const tot = Math.round(heal * U.AN.mianTotal), now = Math.round(tot * U.AN.mianNow); medBuff(inCombat && c ? 'regenR' : 'regenH', Math.ceil((tot - now) / U.AN.mianTicks), U.AN.mianTicks); heal = now; log(nm + '的藥力慢慢化開（綿長）。', 'good'); }
      S.hp = Math.min(maxHp(), S.hp + heal); log('飲下' + nm + '，生命 +' + heal); if (inCombat) fx({ t: 'p_heal', d: heal, php: S.hp });
    }
    if (u.hp < 0) { // 內服的毒（3.4：主性是毒＝毒藥，自己喝了會中毒）
      if (c) { c.poison = Math.max(c.poison, 3); log('你喝下' + nm + '，中毒了。', 'bad'); }
      else { S.hp += u.hp; log('你喝下' + nm + '，腹中絞痛，生命 ' + u.hp + '。', 'bad'); S.stats.cause = '誤服' + nm; checkDeath('誤服' + nm); }
    }
    if (u.fat) { S.fat = clamp(S.fat + u.fat, 0, 100); log('服下' + nm + '，疲累 ' + (u.fat > 0 ? '+' : '') + u.fat); if (inCombat && !u.hp) fx({ t: 'p_text', text: '疲累 ' + u.fat }); }
    if (u.food) { let f = u.food + (it.k === 'ration' ? Math.round(profLv('peng') * 0.2) : 0); if (A('mianchang') && !(u.hp > 0)) { const tot = Math.round(f * U.AN.mianTotal); f = tot; } if (SICK && SICK.eatMult() < 1) f = Math.round(f * SICK.eatMult()); /* DEV-SICK：腹疾只補七成 */ S.food = clamp(S.food + f, 0, 100); log('吃下' + nm + '，飽食 +' + f); if (inCombat && !u.fat) fx({ t: 'p_text', text: '飽食 +' + f }); }
    // SPEC-TIME 10.1：物品 use.cold（暖身，負值＝降寒意）
    if (u.cold) { S.cold = clamp((S.cold || 0) + u.cold, 0, 100); log(nm + '下肚，' + D.TIME_STR.stat.cold + ' ' + u.cold); }
    // DEV-CRAFT 新效果：生命上限、安神、侵蝕、昏睡
    if (u.maxhp) { medBuff('maxhp', u.maxhp, 0, (u.maxhpMins || 480)); log('一股暖流，生命上限暫時 +' + u.maxhp + '。', 'good'); }
    if (u.rest) { medBuff('rest', u.rest, 0, CD.USE.restMins); log('心神安定下來，之後一段時間不容易累。', 'good'); }
    if (u.corrupt < 0) { S.corrupt = clamp((S.corrupt || 0) + u.corrupt, 0, 30); log('侵蝕 ' + u.corrupt + '。', 'good'); }
    if (u.corrupt > 0) addCorrupt(u.corrupt);
    foodUse(u, U, nm); // DEV-CRAFT2：食物的增益與詞綴
    if (A('huigan')) { S.fat = clamp(S.fat + U.AN.huigan, 0, 100); log('回甘，疲累 ' + U.AN.huigan + '。', 'good'); }
    if (A('dingxin')) { medBuff('calm', 1, 0, U.AN.calmMins); log('心神定了（' + U.AN.calmMins / 60 + ' 小時內侵蝕減半、不會被迷倒）。', 'good'); }
    if (A('shaqi')) addCorrupt(U.AN.shaCorrupt);
    if (U.uq === 'tongling' && S.corrupt > 0) { S.corrupt = 0; log('通靈：侵蝕全清。', 'good'); }
    if (u.sleep && !c) {
      if (medBuffSum('calm')) log('一陣睏意湧上來，你定住了心神（定心）。', 'good');
      else { log('你喝下' + nm + '，眼前一黑，昏睡了 ' + u.sleep + ' 小時。', 'bad'); const cp = Object.assign({}, it, { n: 1 }); spendUse(i, it, U); if (SICK) SICK.medUsed(cp); passTime(u.sleep, { fat: -u.sleep * 4 }); return true; }
    }
    if (MG() && !c) MG().medUsed(Object.assign({}, it, { n: 1 }), u); // DEV-MAGIC-b：凝神丸回氣、安神（中以上）的藥退反噬值
    if (SICK && !c) SICK.medUsed(Object.assign({}, it, { n: 1 })); // DEV-SICK：對症的藥看藥性與強度治病（戰鬥中不看）
    return spendUse(i, it, U);
  }
  // DEV-CRAFT：一份用掉（靈潤＝一份可以用兩次）
  function spendUse(i, it, U) {
    if (U && U.aff.includes('lingrun') && !it.half) { it.half = true; return true; }
    if (it.half) delete it.half;
    it.n -= 1; if (it.n <= 0) S.pack[i] = null;
    return true;
  }
  // ---------- 鑑定：鑑物夠高自己來，否則城鎮付費 ----------
  const ID_NEED = { blue: 0, rare: 25, legend: 50 };
  const ID_FEE = { blue: 4, rare: 12, legend: 30 };
  function identifyFee(eq) { return Math.ceil((ID_FEE[eq.rarity] || 0) * (perkOk('star', 25) ? 0.5 : 1)); }
  function identify(i, pay) {
    const it = S.pack[i]; if (!it || it.k !== 'eq' || !it.eq.unid) return false;
    const eq = it.eq; const need = ID_NEED[eq.rarity] || 0;
    if (pay) {
      const B = bld(); if (!B || !B.identify || S.scene !== 'town') return false;
      if (shopShut()) return false;
      const fee = identifyFee(eq);
      if (S.silver < fee) { log('銀兩不足，鑑定要 ' + fee + ' 兩。', 'bad'); emit(); return false; }
      S.silver -= fee; addRep('star', fee / 50);
    } else if (profLv('jian') < need) {
      log('看不出門道（需鑑物 ' + need + '）。可到天星商號付 ' + identifyFee(eq) + ' 兩鑑定。', 'bad'); emit(); return false;
    } else gainProf('jian', 8, need);
    eq.unid = false;
    log('鑑定出' + D.RARITY[eq.rarity].name + '「' + eq.name + '」' + (eq.affixes.length ? '：' + eq.affixes.map((a) => D.AFFIXES[a.id].t.replace('{v}', a.v)).join('、') : ''), 'good');
    if (S.trade && S.trade.mode === 'sell' && S.trade.slot === i) S.trade = null;
    commit(); return true;
  }
  function slotFor(eq) {
    const s = eqBase(eq).slot;
    if (s === 'ring') return !S.equip.ring1 ? 'ring1' : !S.equip.ring2 ? 'ring2' : 'ring1';
    return s;
  }
  function slotFits(eq, slot) { const s = eqBase(eq).slot; return s === 'ring' ? slot === 'ring1' || slot === 'ring2' : s === slot; }
  function reqUnmet(eq) {
    const rq = eqBase(eq).req; if (!rq) return null;
    const k = Object.keys(rq).find((a) => attrVal(a) < rq[a]);
    return k ? attrName(k) + ' ' + rq[k] : null;
  }
  function equipTo(i, slot) {
    const it = S.pack[i]; if (!it || it.k !== 'eq') return false;
    const eq = it.eq; const B = eqBase(eq);
    if (S.combat) { log('戰鬥中不能換裝。', 'bad'); emit(); return false; }
    if (eq.unid) { log('未鑑定的裝備不能穿。', 'bad'); emit(); return false; }
    if (!slotFits(eq, slot)) { log(eq.name + '不能放在' + D.SLOT_NAMES[slot] + '。', 'bad'); emit(); return false; }
    const miss = reqUnmet(eq);
    if (miss) { log('穿不上' + eq.name + '：需要' + miss + '。', 'bad'); emit(); return false; }
    const hb = MG() ? MG().handBlock(slot, B) : ''; if (hb) { log(hb, 'bad'); emit(); return false; } // DEV-MAGIC-d：廢掉的手拿不了東西
    S.pack[i] = null;
    const back = [];
    if (S.equip[slot]) back.push(S.equip[slot]);
    if (slot === 'main' && B.twoHanded && S.equip.off) { back.push(S.equip.off); S.equip.off = null; }
    if (slot === 'off' && S.equip.main && eqBase(S.equip.main).twoHanded) { back.push(S.equip.main); S.equip.main = null; }
    S.equip[slot] = eq;
    if (slot === 'bag') padPack();
    back.forEach((e, n) => { if (n === 0 && !S.pack[i] && i < S.pack.length) S.pack[i] = { k: 'eq', eq: e }; else addItem({ k: 'eq', eq: e }); });
    S.hp = Math.min(S.hp, maxHp());
    log('裝備' + eq.name);
    commit(); return true;
  }
  function unequip(slot, toIdx) {
    const eq = S.equip[slot];
    if (!eq || slot === 'bag' || S.combat) return false;
    if (toIdx !== undefined && S.pack[toIdx] === null) { S.equip[slot] = null; S.pack[toIdx] = { k: 'eq', eq }; }
    else {
      if (!S.pack.some((x) => !x)) { log('行囊滿，缺 1 格', 'bad'); emit(); return false; }
      S.equip[slot] = null; addItem({ k: 'eq', eq });
    }
    S.hp = Math.min(S.hp, maxHp());
    log('卸下' + eq.name);
    commit(); return true;
  }
  // ---------- 拖拉：from／to 形如 pack:3、slot:main、ground:0、ground、shop:2、sell ----------
  function drag(from, to) {
    if (S.dead || S.scene === 'origin' || S.scene === 'naming' || from === to) return false;
    const [fz, fv] = from.split(':'); const [tz, tv] = to.split(':');
    if (LAW && tz === 'ground' && LAW.noDrop(from)) { log(D.LAW_STR.front.noDrop, 'bad'); emit(); return false; } // SPEC-03 2.1 第 10 條
    if (tz === 'ground' && boundIt(fz === 'pack' ? S.pack[+fv] : fz === 'slot' && S.equip[fv] ? { k: 'eq', eq: S.equip[fv] } : null)) { log(D.LAW_STR.front.noDrop, 'bad'); emit(); return false; } // DEV-MIL：制式裝備、軍需
    const inShop = S.scene === 'town' && !!S.shops[S.townTab]; const inMarket = S.scene === 'town' && !!(bld() && bld().buys);
    if (fz === 'pack') {
      const i = +fv; const it = S.pack[i]; if (!it) return false;
      if (tz === 'pack') {
        const j = +tv; if (j >= S.pack.length) return false;
        const o = S.pack[j];
        if (o && o.k !== 'eq' && sameStack(o, it) && o.n < D.ITEMS[o.k].stack) {
          const m = Math.min(D.ITEMS[o.k].stack - o.n, it.n); o.n += m; it.n -= m; if (it.n <= 0) S.pack[i] = null;
        } else { S.pack[i] = o; S.pack[j] = it; }
        S.trade = null; S.retreatSel = [];
        commit(); return true;
      }
      if (S.combat) { log('戰鬥中只能整理行囊。', 'bad'); emit(); return false; }
      if (tz.indexOf('craft.') === 0) return it.m || it.k === 'eq' ? false : CR.add(tz.slice(6), it.k, it.n, +tv, it.q || 'white'); // DEV-CRAFT2：拖進其他技能的投料格
      if (tz === 'furnace') return it.m ? false : furnaceAdd(it.k, it.k === 'eq' ? 0 : it.n, +tv, it.q || 'white'); // DEV-CAMP：拖進藥爐投料格（DEV-CRAFT：帶品級）
      if (tz === 'slot') return it.k === 'eq' ? equipTo(i, slotFits(it.eq, tv) ? tv : slotFor(it.eq)) : false;
      if (tz === 'ground') { S.pack[i] = null; S.trade = null; dropToGround(it); log('放下' + itemName(it) + '。'); commit(); return true; }
      if (tz === 'sell' && inMarket) { sell(i, it.k === 'eq' ? 1 : it.n); return true; }
      return false;
    }
    if (S.combat) return false;
    if (fz === 'slot') {
      if (tz === 'pack') {
        const j = +tv; const o = S.pack[j]; const eq = S.equip[fv];
        if (o && o.k === 'eq' && eq && slotFits(o.eq, fv)) return equipTo(j, fv);
        return unequip(fv, o === null ? j : undefined);
      }
      if (tz === 'ground') {
        const eq = S.equip[fv]; if (!eq || fv === 'bag') return false;
        S.equip[fv] = null; dropToGround({ k: 'eq', eq }); S.hp = Math.min(S.hp, maxHp());
        log('放下' + eq.name + '。'); commit(); return true;
      }
      return false;
    }
    if (fz === 'ground') { if (tz === 'pack' || tz === 'slot') { pickupGround(+fv, tz === 'pack' ? +tv : undefined); return true; } return false; }
    if (fz === 'shop' && inShop && (tz === 'pack' || tz === 'slot')) { S.trade = { mode: 'buy', idx: +fv, qty: 1 }; buy(); return true; }
    return false;
  }
  function clickPack(i) {
    if (S.dead) return;
    const it = S.pack[i]; if (!it) return;
    if (S.scene === 'town' && bld() && bld().buys) { S.trade = { mode: 'sell', slot: i, qty: it.k === 'eq' ? 1 : it.n }; return emit(); }
    if (S.combat) return combatAction('item', i);
    useItem(i, false); commit();
  }

  // ================= 地圖與移動：每個地點都能走、都能探查 =================
  // ok：邊可不可以走（DEV-WX：颶風過後被擋的那條野徑；route() 傳入，自動繞路。DEV-BAL1：來襲時的野徑不再封死）
  function neighbors(id, ok) {
    const out = [];
    D.EDGES.forEach((e) => { if (!known(e.a) || !known(e.b) || (ok && !ok(e))) return; if (e.a === id) out.push([e.b, e]); else if (e.b === id) out.push([e.a, e]); });
    return out;
  }
  function route(from, to, roadOnly) {
    // Dijkstra 先求（總時數, 野徑段數）字典序最短，只走已知的地點；再在所有並列最短路線中依序比
    // (3) 路線險值 risk3(routeRisk)（以呼叫當下出發的整段路程、負重、獸潮、R 計）較低者，(4) 節點 id 序列字典序較小者。
    // SPEC-TIME 7.1b／AC 20、數值 18:14 裁定：結果不隨 NODES／EDGES 的排列順序或邊的端點寫法改變。
    const ok = edgeOpenFn(S.t);
    const dist = {}, wild = {}, Q = Object.keys(D.NODES).filter(known);
    Q.forEach((k) => { dist[k] = Infinity; wild[k] = Infinity; }); dist[from] = 0; wild[from] = 0;
    const better = (h1, w1, h2, w2) => h1 < h2 || (h1 === h2 && w1 < w2);
    const ww = (e) => (SITES ? SITES.wildW(e) : e.road ? 0 : 1); // DEV-NODE：被拆開的野徑照原本一條算
    const left = new Set(Q);
    while (left.size) {
      let u = null; left.forEach((k) => { if (u === null || better(dist[k], wild[k], dist[u], wild[u])) u = k; });
      left.delete(u);
      neighbors(u, ok).forEach(([v, e]) => {
        if (roadOnly && !e.road) return;
        const h = dist[u] + e.h, w = wild[u] + ww(e);
        if (better(h, w, dist[v], wild[v])) { dist[v] = h; wild[v] = w; }
      });
    }
    // 由終點倒推所有並列最短路線（只沿「剛好達到最短值」的邊）
    const paths = [];
    const walk = (c, edges, nodes) => {
      if (c === from) { paths.push({ edges, nodes: [from].concat(nodes) }); return; }
      neighbors(c, ok).forEach(([u, e]) => {
        if ((roadOnly && !e.road) || nodes.includes(u) || dist[u] + e.h !== dist[c] || wild[u] + ww(e) !== wild[c]) return;
        walk(u, [e].concat(edges), [c].concat(nodes));
      });
    };
    if (from !== to && dist[to] < Infinity) walk(to, [], []);
    const seq = (x, y) => { for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1; return x.length - y.length; };
    paths.forEach((p) => (p.r = risk3(routeRisk(p.edges, S.t))));
    paths.sort((x, y) => x.r - y.r || seq(x.nodes, y.nodes));
    const edges = paths.length ? paths[0].edges : [];
    edges.stops = paths.length ? paths[0].nodes.slice(1) : [];
    return edges;
  }
  // risk_base：全程官道 0.04、含野徑單段 0.22、含野徑多段 0.30（遇襲、顯示、簡報、委託單共用）
  function riskBase(edges) { return edges.some((e) => !e.road) ? ((SITES ? SITES.origCount(edges) : edges.length) > 1 ? 0.3 : 0.22) : 0.04; } // DEV-NODE：拆開的邊照原本一條算
  // 趕路時數（SPEC-TIME 7.2「野外步行」與腳程檔第 2 條）：T = ceil(2·Σ(h_i ÷ M_i)) ÷ 2，至少 0.5 小時。
  // M_i 為該邊的有效腳程（含雪天，見 edgeMult），以整數百分點相除避免 6÷0.6 這類浮點誤差多進 0.5 小時。
  // （DEV-TIME 前的實作是 ceil(Σh ÷ M) 整小時、至少 1；規格 v0.3 起已改 0.5 小時進位）
  function walkHours(edges, t) { return walkHoursOf(edges.map((e) => [e.h, edgeMult(e, t)])); }
  // 純公式：[[h_i, M_i], …] → 小時（M_i 已取兩位）
  function walkHoursOf(list) {
    const x = list.reduce((a, [h, m]) => a + (h * 100) / Math.round(m * 100), 0);
    return Math.max(0.5, Math.ceil(2 * x - 1e-9) / 2);
  }
  // 路線險值（唯一公式；遇襲判定、travelPreview、route() 第三層都只呼叫這一個）：
  // SPEC-TIME 7.1：risk_base × (1 + mean(w)) × wxRisk（整段路程），再乘超載、輕功、獸潮、R（SPEC-01 §4.8），
  // 0.85 封頂在所有乘項之後只做一次。t0＝出發時刻；不再看出發當下 isNight（SPEC-01 第 2 節）。
  function routeRisk(edges, t0) {
    const band = loadBand();
    const wild = edges.some((e) => !e.road);
    let risk = riskBase(edges) * walkMult(t0, walkHours(edges, t0) * 60) * TM.modMul('riskMul', { t: t0, loc: S.loc, exposure: 'outdoor', kind: 'walk', edges }); // DEV-DYN：ctx 帶路線的邊（局部路險）
    if (band.id === 'heavy' || band.id === 'over') risk *= 1.4;
    if (wild && perk('jiao', 25)) risk *= 0.8;
    if (tideOn() && hyWild(edges)) risk *= 1.5;
    risk *= wxWalkRisk(edges, t0); // DEV-WX：颶風來襲 ×1.6、狂風含野徑 ×1.15（封頂仍在所有乘項之後只做一次）
    return Math.min(D.WORLD.RISK_CAP, risk * riskR(wild, edges));
  }
  function hyWild(edges) { return edges.some((e) => !e.road && !e.reg); } // DEV-REGION2（F9）：獸潮 ×1.5 只乘灰窯原的野徑
  // SPEC-TIME 7.1b：先封頂 RISK_CAP，再 half-up 取三位，回傳千分位整數（防浮點：0.1495 → 150）
  function risk3(risk) { return Math.floor(Math.min(D.WORLD.RISK_CAP, risk) * 1000 + 0.5 + 1e-9); }
  // 依 D.TIME.RISK_CUTS 半開區間分四檔。所有用到路程險級的地方都走這一個函式。
  function riskTier(risk) {
    const k = risk3(risk), cuts = D.TIME.RISK_CUTS; let i = 0;
    while (i < cuts.length && k >= Math.round(cuts[i] * 1000)) i++;
    return D.TIME.RISK_TIERS[i];
  }
  function travelPreview(to) {
    const edges = route(S.loc, to);
    // 地圖趕路列用該路線的有效 M（含雪天；7.2 第 5 條）。假設：官道與野徑混走時取較低（較慢）的那個 M 顯示
    const sm = edges.length ? Math.min.apply(null, edges.map((e) => edgeMult(e))) : paceMult();
    const hours = walkHours(edges);
    const band = loadBand();
    const xingRed = clamp(1 - profLv('jiao') * 0.003 - (S.skills.includes('jixing') ? 0.1 : 0), 0.4, 1);
    const fat = Math.round(3 * hours * band.fat * xingRed * (1 - affixSum('fatred') / 100));
    const food = 4 * hours;
    const wild = edges.some((e) => !e.road);
    const R = riskR(wild, edges);
    const risk = routeRisk(edges, S.t); // 畫面險級與 travel() 遇襲判定用同一個值
    const riskName = riskTier(risk);
    // DEV-NODE：「經」寫第一個不是新地點的中途站（拆邊後的中途地點不算）；路線上的過路費總額
    const mids = (edges.stops || []).slice(0, -1).filter((n) => !(SITES && SITES.isSite(n)));
    const via = mids.length ? D.NODES[mids[0]].name : (edges[0] && edges[0].road ? '官道' : '野徑');
    const toll = SITES ? SITES.tollTotal(edges) : 0;
    // 6.5：行走前預覽生存（travel() 用同一組參數真的走）；passOpts.fat 先扣回 fatred，因為 passTime 會再乘一次
    const passOpts = { fat: fat / ((1 - affixSum('fatred') / 100) || 1), food, exposure: 'outdoor' };
    let surv; walkPreview = true; try { surv = previewSurvival(hours, passOpts); } finally { walkPreview = false; } // DEV-BAL1：預覽趕路時不算擋風處
    // DEV-WX：路不通（斷路且沒得繞）時 edges 為空；大霧走野徑可能迷路（DEV-BAL1：颶風來襲的野徑不再封死）
    const blocked = !edges.length && to !== S.loc, lostP = wild && weatherAt() === 'heavyfog' ? D.WX.HEAVYFOG.LOST_P : 0;
    const stormWild = wild && evStrike('typhoon'); // DEV-BAL1：颶風來襲時走野徑＝冒險，趕路要按第二次
    return { edges, hours, fat, food, risk, riskName, mult: sm, pace: paceName(sm), via, toll, wild, R, weather: weatherAt(), wind: windAt(), passOpts, surv, blocked, lostP, stormWild };
  }
  // SPEC-TIME 7.1b briefDanger「出城路險」：本鎮到每個已知目的地照 route() 的路線各算一次，取最高。
  // risk_base × R × (1 + w_now) × wxRisk × 獸潮 1.5（只乘含野徑的路線）；不含超載、詞綴；封頂後取三位分檔。
  // opts.t／opts.wx／opts.tide 只給測試覆寫，省略即當下。
  function briefDanger(tid, opts) {
    const o = opts || {}, t = o.t === undefined ? S.t : o.t, tide = o.tide === undefined ? tideOn() : o.tide;
    const all = [];
    Object.keys(D.NODES).filter((id) => id !== tid && known(id)).forEach((id) => {
      const e = route(tid, id); if (!e.length) return;
      const wild = e.some((x) => !x.road);
      // DEV-DYN（Q6 甲）：出城路險加 riskMul（局部路險），封頂與分檔不變
      const risk = Math.min(D.WORLD.RISK_CAP, riskBase(e) * riskR(wild, e) * dangerMult(t, o.wx) * (tide && hyWild(e) ? 1.5 : 1) * TM.modMul('riskMul', { t, loc: tid, exposure: 'outdoor', kind: 'brief', edges: e }));
      all.push({ dest: id, wild, risk: risk3(risk) / 1000 });
    });
    const top = all.reduce((a, b) => (!a || b.risk > a.risk ? b : a), null);
    return top && { risk: top.risk, tier: riskTier(top.risk), dest: top.dest, all };
  }
  // 地點險級 siteTier（7.1b）：舊稱「中高」在畫面一律顯示「高」
  function siteTier(r) { return r === '中高' ? '高' : r; }
  function tierMax(a, b) { const T = D.TIME.RISK_TIERS; return T[Math.max(T.indexOf(a), T.indexOf(b))]; }
  // 委託單基準路程級（7.1b）：白天（w=0）、不超載、無獸潮、天候取當日、R 取現值
  function baseRouteTier(edges) {
    const wild = edges.some((e) => !e.road);
    return riskTier(riskBase(edges) * riskR(wild) * D.TIME.WX_RISK[weatherAt(S.t)]);
  }
  // 收集單「已知來源」只算採集點與獸跡產地（SPEC-01 4.9、Q-v5-3）；獵殺單看 QUEST_GEN.where 與該獸的獸跡
  function questSources(q) {
    const out = [];
    Object.keys(D.WILDS).filter((id) => !D.WILDS[id].site && !D.WILDS[id].reg).forEach((id) => D.WILDS[id].points.forEach((p) => { // DEV-NODE（Q8 甲）：新地點第一批不當委託來源
      const E = p.kind === 'track' && D.ENEMIES[p.enemy];
      const hit = q.kind === 'collect' ? p.item === q.item || (E && ((q.item === 'hide' && E.skin && E.skin[1] > 0) || (q.item === 'meat' && E.meat && E.meat[1] > 0) || E.extra === q.item))
        : q.kind === 'kill' && p.kind === 'track' && p.enemy === q.enemy;
      if (hit && !out.includes(id)) out.push(id);
    }));
    if (q.kind === 'kill') {
      const names = (D.QUEST_GEN.where[q.enemy] || '').split('・');
      Object.keys(D.NODES).forEach((id) => { if (names.includes(D.NODES[id].name) && !out.includes(id)) out.push(id); });
    }
    return out.filter(known);
  }
  // questTier = max(routeTier, siteTier)（SPEC-01 4.9）；多個來源取最低者；送貨只走官道（即使野徑更短）
  function questTier(q) {
    if (q.kind === 'deliver') { const e = route(q.town, q.to, true); return e.length ? baseRouteTier(e) : null; }
    const nodes = q.near ? [q.near] : q.kind === 'clear' ? [q.dungeon] : q.kind === 'collect' || q.kind === 'kill' ? questSources(q) : [];
    const T = D.TIME.RISK_TIERS; let best = null;
    nodes.forEach((id) => {
      const e = route(q.town, id); if (!e.length) return;
      const site = siteTier((D.WILDS[id] || D.DUNGEONS[id] || {}).risk) || '低';
      const t = tierMax(baseRouteTier(e), site);
      if (!best || T.indexOf(t) < T.indexOf(best)) best = t;
    });
    return best;
  }
  function selectDest(id) {
    const al = D.SITE_ALIAS && D.SITE_ALIAS[id]; // DEV-NODE 3.7：鎮內點別名＝前往那個鎮，到了直接打開那棟建築
    if (al) id = al[0];
    if (S.dead || !known(id)) return;
    S.dest = id === S.loc ? null : id; S.destBld = al ? al[1] : null;
    if (al && id === S.loc && S.scene === 'map') return enterHere();
    emit();
  }
  function travel() {
    let to = S.dest;
    if (!to || S.combat || S.dead || !known(to)) return;
    let p = travelPreview(to);
    if (!p.edges.length) return;
    if (SICK) { const why = SICK.travelBlock(p.hours); if (why) { log(why, 'bad'); return emit(); } } // DEV-SICK：腹疾重症不能趕路超過 4 小時
    if (window.SHL_PLAGUE && window.SHL_PLAGUE.depart(to, p)) return commit(); // DEV-EVT-b：時疫設卡（有病的不准出城、沒病的驗身 0.5 小時）
    // DEV-NODE 3.5：路上有關口要繳過路費；錢不夠出「硬闖／回頭」；被通緝改走到稅卡就停下（到了照城門盤查）
    const toll = SITES ? SITES.beforeTravel(to, p) : null;
    if (toll && toll.event) { S.dest = null; HOOKS.lastTrip = { n: tripN(), from: S.loc, to: S.loc, edges: p.edges, stops: p.edges.stops || [], hours: p.hours, t0: S.t, t1: S.t, tollStop: S.event && S.event.dest !== S.loc ? S.event.dest : null }; return commit(); } // DEV-ART2-c：過路費不夠，小人走到稅卡停下（只記給畫面看）
    if (toll && toll.stop && toll.stop !== to) { to = toll.stop; p = travelPreview(to); }
    if (!deathConfirm('travel:' + to + ':' + S.t, p.surv, p.stormWild ? wxTx(D.WX_STR.stormWild, { kind: kindName('typhoon'), spd: D.WX.TYPHOON.WILD_SPEED, risk: D.WX.TYPHOON.WALK_RISK }) : null)) return; // 預測會死、或颶風來襲走野徑：二次確認（6.5；DEV-BAL1）
    if (BLACK) { const st = BLACK.depart(to, p); if (st) { to = st; p = travelPreview(to); } } // DEV-BLACK：暗路過路費、稅卡查記號物（查到就停在稅卡）
    const from = S.loc, fromName = D.NODES[from].name;
    if (S.ground.items.length && S.ground.node === S.loc) log('留在' + fromName + '地面的東西沒帶走。');
    S.fire = false; S.tarpAt = null; // DEV-WX：離開就收棚
    S.dest = null;
    if (toll) SITES.paid(toll);
    const bandId = loadBand().id;
    // B6：先 passTime（exposure 明確為 outdoor），走完才改 S.loc；途中死亡時死亡地點記為「途中」
    enRoute = { from, to }; const t0 = S.t; // DEV-ART2-c：趕路重播從這個時刻起
    if (SICK) SICK.walk(true); // DEV-SICK：夏季穿重甲趕路（熱症）
    passTime(p.hours, p.passOpts);
    if (SICK) SICK.walk(false);
    // DEV-WX：大霧裡走野徑可能迷路，多走 1–2 小時（只在大霧時擲 S.rng）
    if (!S.dead && p.lostP && rnd() < p.lostP) { const h = ri(D.WX.HEAVYFOG.LOST_H[0], D.WX.HEAVYFOG.LOST_H[1]); passTime(h, { exposure: 'outdoor' }); log(wxTx(D.WX_STR.lost, { h }), 'bad'); }
    enRoute = null;
    HOOKS.lastTrip = { n: tripN(), from, to, edges: p.edges, stops: p.edges.stops || [to], hours: p.hours, t0, t1: S.t, tollStop: toll && toll.stop ? toll.stop : null, fromName, via: p.via };   // fromName、via：layout80 A6 進場旅行時間（只給畫面） // DEV-ART2-c（SPEC-ART2 6.1）：只給畫面重播，不參與結算；遇事、死在路上由畫面照結算完的狀態判斷
    if (S.dead) return commit();
    S.loc = to; S.ground = { node: to, items: [] };
    gainProf('jiao', 3 * p.hours);
    // 負重訓練：常態重負以上趕路才會漲
    if (bandId !== 'light') gainProf('fuz', (bandId === 'normal' ? 4 : 6) * p.hours);
    log('自' + fromName + '出發，經' + p.via + '，' + p.hours + ' 小時後抵達' + D.NODES[to].name + '。');
    HOOKS.lastEncRisk = p.risk; // 只給測試讀：本趟遇襲判定實際用的 risk
    if (DYN) DYN.passed(p.edges.stops || [to]); // DEV-DYN 6.2：路線經過的近點判跡象（世界擲骰，不吃 S.rng）
    // SPEC-02 5.5／4.3：重犯以上先判賞金獵人、黑夜出城判黑水殺手（沒案時不擲骰、不動 S.rng）
    if (LAW && LAW.travelHook(from, to, p)) return commit();
    if (NPC && NPC.relTravel && NPC.relTravel(from, to, p)) return commit(); // DEV-NPC-B1：血仇找人攔路（沒有血仇時不擲骰）
    if (window.SHL_CASINO && window.SHL_CASINO.travelHook(from, to, p)) return commit(); // DEV-CASINO 7.1：大贏之後 3 日離開渡陰關被盯梢（世界擲骰）
    if (!(SITES && SITES.areaWalk(from, p.edges)) && rnd() < p.risk) { startEvent(to, p.edges); return commit(); } // DEV-ART2-a（Q2 甲）：區內走動不擲路上事件
    arrive(to);
    commit();
  }
  // 抵達一個地點：城鎮先過城門（SPEC-02 第 7 節）；城門接手時回 true
  const tripN = () => (HOOKS.lastTrip ? HOOKS.lastTrip.n : 0) + 1; // DEV-ART2-c：第幾趟（畫面看到新的一筆才播）
  function arrive(id) { if (BLACK && BLACK.arrive(id)) return; if (LAW && LAW.gate(id)) return; enterNode(id); if (SITES && SITES.arrived(id)) return; if (DYN) DYN.arrived(id); } // DEV-REGION2-B：夜閉城門
  function enterNode(id) {
    S.loc = id;
    const N = D.NODES[id];
    S.event = null; S.loot = null; S.combat = null; S.say = null; S.street = null;
    if (!S.visited[id]) { S.visited[id] = true; const v = LORE().VISIT[id]; if (v) log(v); }
    if (N.kind === 'town') { S.scene = 'town'; S.townTab = null; S.trade = null; S.ward = null; if (NPC) NPC.enter(id); checkpointSnapshot(); } // DEV-NPC：進鎮補算人事、放路人
    else if (N.kind === 'wild' || N.kind === 'site') { S.scene = 'wild'; nodeState(id); const zl = SITES && SITES.zhangLv(id); if (zl && D.REGION_STR) log(D.REGION_STR.zhangIn[zl], 'bad'); if (WILD()) WILD().entered(id); } // DEV-WILD-a：記去過、今天這裡有什麼 // DEV-NODE：新地點照野外畫面；DEV-REGION2：有瘴氣的地點記一行
    if (S.destBld) { const b = S.destBld, B = D.BUILDINGS[b]; S.destBld = null; if (N.kind === 'town' && B && B.place === id) setTab(b); else if (N.kind === 'town' && B && B.via === id) { enterNode(B.place); setTab(b); } } // DEV-CASINO：via＝從這個鎮的街上進（GD-39 渡陰關→後巷→骰坊）
    if (N.kind === 'dungeon') { // DEV-FIX-PLAY：跟 destBld 分開判，身上帶著要去的建築時走到地城也要進得了（原本是 else if，畫面卡住）
      S.scene = 'dungeon';
      if (window.SHL_DUN && window.SHL_DUN.on(id)) window.SHL_DUN.enter(id); // DEV-DUN：地城一律新制（網格，js/dun.js）
    }
    if (N.kind === 'town' && FAVOR()) FAVOR().entered(id); // DEV-FAVOR 4.4：冷淡、仇視的地方有人告發（只在有通緝時擲）
    if (N.kind === 'town' && window.SHL_EVIL) window.SHL_EVIL.entered(id); // DEV-EVIL-a：記號進城、目擊者告發（SPEC-EVIL 4.7.2）
  }
  function toMap() { if (S.combat || S.dead) return; if (BLACK) BLACK.toMap(); if (window.SHL_GRAVE) window.SHL_GRAVE.toMap(); // DEV-GRAVE：墳場、渡口回母節點
    S.scene = 'map'; S.mapView = 'region'; S.event = null; S.loot = null; S.townTab = null; S.say = null; S.street = null; emit(); }
  function enterHere() { if (S.combat || S.dead) return; if (S.scene === 'map') arrive(S.loc); else enterNode(S.loc); commit(); }
  function setMapView(v) { S.mapView = v; emit(); }

  // ================= 城鎮：點建築進去，每棟各有老闆與服務 =================
  function townPrice(k) { return priceTable()[k]; }
  function avgPrice(k) { const T = D.PRICE_TOWNS || ['huiyao', 'duyin']; return T.reduce((a, t) => a + D.PRICES[t][k], 0) / T.length; } // DEV-REGION2（F8）
  function isPotion(k) { return k === 'pot_hp' || k === 'pot_ft'; }
  // 這棟建築收不收這樣東西：回傳價格倍率，0＝不收
  function buysHere(it) {
    const B = bld(); if (!B || !B.buys || S.scene !== 'town') return 0;
    if (it.k !== 'eq' && D.ITEMS[it.k].type === 'quest') return 0;
    if (boundIt(it)) return 0; // DEV-MIL：制式裝備不能賣
    const m = buysBase(B, it);
    return WILD() ? WILD().buyMult(B, it, m) : m; // DEV-WILD-a：分店的本地貨 ×1.3、同類非本地 ×0.9
  }
  function buysBase(B, it) {
    if (BLACK) { const bm = BLACK.buysHere(B, it); if (bm !== null) return bm; } // DEV-BLACK：黑市渠道倍率；一般店拒收記號物與暗藥
    if (B.buys === 'all') return B.buyMult || 1;
    if (it.k === 'eq') return B.buys.includes('eq') ? 1 : 0;
    if (B.buyOnly && !B.buyOnly.includes(it.k)) return 0; // DEV-NODE：只收指定物品（沼民水寨只收沼鐵）
    return B.buys.includes(D.ITEM_CLASS[it.k]) ? B.buyMult || 1.15 : 0;
  }
  // 在店裡＝這家店的收購價（不收則 0）；不在店裡＝照本地行情的估價
  function sellPrice(it, noDark) {
    const B = bld(); const inShop = S.scene === 'town' && B && B.buys;
    const m = inShop ? buysHere(it) : 1; if (!m) return 0;
    if (inShop && !noDark && BLACK && BLACK.darkPrice) { const dp = BLACK.darkPrice(it, B); if (dp !== null) return WILD() && WILD().isLocal(it) ? Math.max(dp, sellPrice(it, true)) : dp; } // DEV-DARK-a：黑買主的固定黑價；DEV-WILD-a：本地貨取黑價與 ×1.3 高的那個
    const bonus = priceBonus();
    if (it.k === 'eq') { // DEV-FORGE：落款的價差（js/route_forge.js）；mumi 12:55：同店轉賣上限也套裝備（F4）
      const ve = Math.floor(eqValue(it.eq) * 0.6 * bonus * m * (inShop && ROUTE ? ROUTE.sellMult(it, B) : 1));
      const ce = inShop ? resaleCap(it) : null;
      return Math.max(1, ce === null ? ve : Math.min(ve, ce));
    }
    let p = priceTable()[it.k];
    // DEV-CRAFT（第 9 節物價）：材料與成品乘品級倍率 RARITY.mult；無名成品（自由配）以效果估價、只值七成
    if (it.m) { const N = CR.K(it.m.sk).N; p = (it.m.named && p ? p : it.m.val) * D.RARITY[gradeOf(it)].mult * (it.m.named ? 1 : N.freePrice); }
    else if (it.q && it.q !== 'white' && p) p *= D.RARITY[it.q].mult;
    const dm = inShop && DYN ? DYN.sellMult(S.townTab, it.k) : 1, rm = (inShop && ROUTE ? ROUTE.sellMult(it, B) : 1) * dm * seasonMul(it, dm); // DEV-ROUTE：行會的收購價加成（只在自家店）；DEV-DYN：事件的收購加價
    const lm = inShop ? TM.modMul('shop.sellMult', { bid: S.townTab, k: it.k }) : 1; // DEV-NPC-B3：窯首的礦價（石記鐵鋪，js/npcb3.js）
    if (!p) return 0;
    let v = Math.floor(p * bonus * m * rm * (isPotion(it.k) && tideOn() ? D.TIDE.potMult : 1));
    if (lm !== 1) v = Math.round(v * lm); // 窯首礦價在取整之後四捨五入：便宜的礦不會因為 ×0.95 往下取整就少兩成
    if (inShop) { const cap = resaleCap(it); if (cap !== null) v = Math.min(v, cap); }
    return Math.max(1, v);
  }
  // DEV-BAL2（數值抽查 1129 問題 8）：同一家店若自己也上架這件貨，收購價不得高於它的售價 × 0.8
  // （售價＝玩家當下實際的買價 buyPrice，含議價、聲望、善惡、行會、事件、獸潮之後的價）。封掉「同店買進立刻賣回」。
  // 「這件貨」＝同一種東西（同 k），且賣的這件品級不高於架上那件（架上是凡品時，良品以上的自煉成品不受限）；
  // 今天上架過但已賣光的也算（S.listed，restockShops 記下），否則買光最後一件就能原價賣回。沒上架的貨不受影響。
  const RESALE_CAP = 0.8;
  // 裝備：同一件＝同裝備身分（eq.base，貨架上可能叫 bag_trade 之類），架上品級不低於賣的這件
  function shelfGrade(row) { return row.it.k === 'eq' ? row.it.eq.rarity : row.it.q || D.ITEMS[row.it.k].grade || 'white'; }
  function resaleCap(it) {
    if (!S.townTab) return null;
    const listed = (S.listed && S.listed[S.townTab]) || [], rows = shopRows().concat(listed);
    const g = D.RARITY[gradeOf(it)].mult;
    let cap = null;
    rows.forEach((row) => {
      if (!row || !row.it || row.it.k !== it.k || (it.k === 'eq' && (!row.it.eq || row.it.eq.base !== it.eq.base)) || D.RARITY[shelfGrade(row)].mult < g) return;
      const c = Math.floor(buyPrice(row) * RESALE_CAP);
      cap = cap === null ? c : Math.min(cap, c);
    });
    return cap;
  }
  // 買價：議價與口才打折；天星聲望 10 再九五折；獸潮期間藥水漲價
  function buyPrice(row) {
    const B = bld();
    let p = row.price / priceBonus();
    if (B && B.faction === 'star' && perkOk('star', 10) && !(NPC && NPC.fresh(B.npc))) p *= 0.95; // DEV-NPC：新任前 3 日聲望折扣不生效
    if (LAW && B) p *= LAW.priceMult(B); // SPEC-02 3.6、5.3：善惡段與通緝加價（加法疊加，上限 ×1.5）
    if (ROUTE && B) p *= ROUTE.buyMult(row, B); // DEV-ROUTE：行會的買價折扣
    if (DYN && B) p *= DYN.priceMult(S.townTab, row.it.k); // DEV-DYN：事件的漲價（缺藥、囤糧、春耕缺人…）
    p *= seasonMul(row.it, DYN && B ? DYN.priceMult(S.townTab, row.it.k) : 1); // DEV-SEASON：季節市價（與事件的乘積夾 0.75–1.5）
    if (row.it.k !== 'eq' && isPotion(row.it.k) && tideOn()) p *= D.TIDE.potMult;
    return Math.max(1, Math.round(p));
  }
  function rowLocked(row) { return !!row.rep && Object.keys(row.rep).some((f) => !repOk(f, row.rep[f])); }
  // 台詞模板：{sur}＝玩家姓（S.name.sur；MVP 稱呼「{姓}客官」，製作人 17:04 (6)）
  // DEV-NPC-B1（SPEC-NPC-B 第 8 節）：{np:np_*}＝該職位現任的稱呼（NPC.callName）；空缺或沒有 NPC 系統時換成職位名
  function npName(id) { const p = NPC && NPC.holderOf(id), s = D.SEAT_OF && D.SEATS[D.SEAT_OF[id]]; return p ? NPC.callName(p) : s ? s.title : (D.NPCS[id] || {}).name || ''; }
  function fillLine(t) { return t ? String(t).replace(/\{sur\}/g, (S && S.name && S.name.sur) || '').replace(/\{np:(\w+)\}/g, (m, id) => npName(id)) : t; }
  function npcLine(npc, kind) { const L = LORE().NPC[npc]; if (!L) return ''; const a = L[kind]; const t0 = Array.isArray(a) ? (a.length ? pick(a) : '') : a || ''; const t = fillLine((kind === 'greet' && L.greetFav && FAVOR() && FAVOR().greet(L.greetFav)) || t0); return kind === 'greet' && window.SHL_FAME ? window.SHL_FAME.greet(npc, t) : t; } // DEV-FAME-a：有名時招呼前面加稱呼；DEV-FAVOR-b 2.4：招呼語依地方好感換一句（greetFav；原句照抽，不動 S.rng 的序列）
  // 進建築（null＝回到街上）
  function setTab(t) {
    // DEV-NODE：新地點的建築從野外畫面進出（借用城鎮的建築面板；離開回到野外畫面）
    const site = SITES && SITES.isSite(S.loc);
    if (site && !t && S.scene === 'town') { S.scene = 'wild'; S.townTab = null; S.trade = null; S.say = null; return emit(); }
    const fromWild = site && t && S.scene === 'wild';
    if ((S.scene !== 'town' && !fromWild) || S.combat) return;
    if (t && (!D.BUILDINGS[t] || D.BUILDINGS[t].place !== S.loc)) return;
    // SPEC-02 3.6／5.3：兇名、通緝檔拒絕的店不讓進；5.7 城內扒手在進店前判定
    if (t && BLACK && BLACK.enterBld(t)) return commit(); // DEV-BLACK：鬼市沒引薦進不去、突查；懸壺社除名後拒賣
    if (t && LAW) { const why = LAW.refuse(t); if (why) { log(why, 'bad'); return emit(); } LAW.pickpocket(); }
    if (fromWild) S.scene = 'town';
    const WP = t && D.PLACES[S.loc] && D.PLACES[S.loc].wards; if (WP) S.ward = (WP.find((w) => w.buildings.includes(t)) || WP[0]).id; // DEV-REGION2：別名打開的建築先切到它所在的坊
    S.townTab = t || null; S.trade = null; S.street = null; if (S.overlay === 'trade') S.overlay = null; // UIC-T1：離開建築＝買賣視窗關掉
    S.say = t ? { npc: D.BUILDINGS[t].npc, text: npcLine(D.BUILDINGS[t].npc, 'greet') } : null;
    if (t) omenSay(D.BUILDINGS[t].npc); // DEV-WX：前兆日茶攤、客棧主動講
    if (t) TM.emit('bld.enter', { bid: t }); // DEV-SICK：進店的掛點（流浪商人的傳聞）；處理器只記日誌
    emit();
  }
  function shopRows() { return S.shops[S.townTab] || []; }
  function selectShop(i) { const row = shopRows()[i]; if (!row) return; S.trade = { mode: 'buy', idx: i, qty: 1 }; emit(); }
  function setQty(d) {
    if (!S.trade) return;
    let max = 1;
    if (S.trade.mode === 'buy') { const row = shopRows()[S.trade.idx]; max = row ? row.stock : 1; }
    else { const it = S.pack[S.trade.slot]; max = it ? (it.k === 'eq' ? 1 : it.n) : 1; }
    S.trade.qty = clamp(S.trade.qty + d, 1, Math.max(1, max));
    emit();
  }
  function tradeRep(v) { const B = bld(); if (B && B.faction === 'star') addRep('star', v / 50); }
  function buy() {
    const tr = S.trade; if (!tr || tr.mode !== 'buy') return;
    const rows = shopRows(); const row = rows[tr.idx]; if (!row || row.stock <= 0) return;
    if (shopShut()) return;
    if (BLACK && BLACK.noSale()) return emit(); // DEV-BLACK：懸壺社除名，三處入口 30 日不賣
    if (rowLocked(row)) { log('這件貨不賣生客：' + Object.keys(row.rep).map((f) => D.FACTIONS[f].name + '聲望 ' + row.rep[f]).join('、') + '。', 'bad'); return emit(); }
    const qty = row.it.k === 'eq' ? 1 : Math.min(tr.qty, row.stock);
    const cost = buyPrice(row) * qty;
    // 銀兩不夠時賒帳：DEV-NPC-B1 老交情（他的店）、DEV-FAVOR-b 地方好感（自己人以上，地方的店）。確定買得成才記帳（舊版先給錢，行囊放不下時帳仍記著）
    const broke = () => { const B = bld(), short = cost - S.silver; if (short <= 0 || (NPC && NPC.relCredit && NPC.relCredit(B, short)) || (FAVOR() && FAVOR().credit(B, short))) return false; log('銀兩不足。', 'bad'); emit(); return true; };
    if (row.it.k === 'eq') {
      const eq = row.it.eq;
      if (eqBase(eq).slot === 'bag') {
        if (broke()) return;
        // 背包商品化：買下即換上，舊包落入行囊／地面
        const old = S.equip.bag;
        S.equip.bag = eq; padPack();
        if (old) addItem({ k: 'eq', eq: old });
        log('買下並換上' + eq.name + '（行囊負重上限 +' + eqBase(eq).cap + '），舊包收進行囊。', 'good');
      } else {
        if (!canAdd(row.it)) { log(fullMsg(row.it), 'bad'); return emit(); }
        if (broke()) return;
        addItem(row.it); log('買下' + itemName(row.it));
      }
      if (window.SHL_FAME) window.SHL_FAME.sign(eq, { bid: S.townTab }); // DEV-FAME-b：店貨的作者＝成交那一刻的現任匠人
      S.silver -= cost; row.stock = 0;
      if (DYN) DYN.bought(S.townTab, row); // DEV-DYN：撿骨人遇困救下後「下一次賭貨免費」用掉
      rows.splice(tr.idx, 1); S.trade = null;
    } else {
      const it = { k: row.it.k, n: qty };
      if (D.ITEMS[it.k].grade) it.q = D.ITEMS[it.k].grade; // DEV-CRAFT：基本品級不是凡品的材料（骨粉）買來就是那個品級
      if (!canAdd(it)) { log(fullMsg(it), 'bad'); return emit(); }
      if (broke()) return;
      addItem(it); S.silver -= cost; row.stock -= qty;
      log('買下' + D.ITEMS[it.k].name + ' ×' + qty + '，' + cost + ' 兩');
      if (row.stock <= 0) { rows.splice(tr.idx, 1); S.trade = null; } else tr.qty = 1;
    }
    gainProf('yi', clamp(1 + cost / 12, 1, 6)); tradeRep(cost);
    TM.emit('shop.trade', { bid: S.townTab, n: cost }); // DEV-NPC-B1：當天在他的店買賣過
    commit();
  }
  function sell(slot, qty) {
    if (slot === undefined && S.trade && S.trade.mode === 'sell') { slot = S.trade.slot; qty = S.trade.qty; }
    const it = S.pack[slot]; if (!it) return;
    const B = bld();
    if (!B || !B.buys || S.scene !== 'town') { log('要進店裡才能賣。', 'bad'); return emit(); }
    if (shopShut()) return;
    if (BLACK) { const r = BLACK.beforeSell(it, B); if (r) return r === 'emit' ? emit() : commit(); } // DEV-BLACK：認出贓物、眼線、暗藥拒收
    const p = sellPrice(it); let got = p;
    if (!p) { log(B.name + '不收' + itemName(it) + '。', 'bad'); return emit(); }
    if (WILD() && WILD().full(it, p)) return emit(); // DEV-WILD-a：分店今天收夠了
    // 交易稅 5%（SPEC-01 §5.7）：在 sell() 內扣，日誌附「（交易稅 X 兩）」；熟練與聲望仍以行情所得計（沿用現況）
    const taxNote = (x) => (x > 0 ? '（交易稅 ' + x + ' 兩）' : '');
    if (it.k === 'eq') { S.pack[slot] = null; const x = tradeTax(p); S.silver += p - x; log('賣出' + itemName(it) + '，得銀 ' + (p - x) + ' 兩' + taxNote(x)); if (BLACK) BLACK.afterSell(it, 1, p, B); if (window.SHL_FAME) window.SHL_FAME.sold(it.eq, S.townTab); } // DEV-FAME-b：作品數、店家認出作者
    else {
      const n = capN(it, Math.min(qty || it.n, it.n), p); // DEV-BLACK：黑市只收超量的那幾件違禁品；DEV-WILD-a：分店每日上限
      it.n -= n; if (it.n <= 0) S.pack[slot] = null;
      got = p * n;
      const x = tradeTax(got);
      S.silver += got - x; log('賣出' + itemName(it) + ' ×' + n + '，得銀 ' + (got - x) + ' 兩' + taxNote(x));
      if (it.k === 'dogtag' && B.faction === 'dawn') addRep('dawn', n);
      if (BLACK) BLACK.afterSell(it, n, got, B);
      if (WILD()) WILD().afterSell(it, n, got);
      if (window.SHL_FAME && it.m) window.SHL_FAME.soldFu(it, n); // DEV-FIX-PLAY：自己畫的符算匠名
    }
    gainProf('yi', clamp(1 + got / 12, 1, 6)); tradeRep(got);
    S.stats.maxSilver = Math.max(S.stats.maxSilver, S.silver);
    S.trade = null;
    TM.emit('shop.trade', { bid: S.townTab, n: got }); // DEV-NPC-B1
    commit();
  }
  function capN(it, n, p) { if (BLACK) n = BLACK.capQty(it, n); return WILD() ? WILD().capQty(it, n, p) : n; }
  function pay(n) { if (S.silver < n) { log('銀兩不足。', 'bad'); emit(); return false; } S.silver -= n; return true; }
  // ================= UIC-T1：買賣視窗的引擎（SPEC-UI-C v1.0 §4、§5；數值設計師 ask-uiux-dev-shop／ask-dev-steal） =================
  // 視窗只呼叫這裡；價錢、稅、賒帳一律走既有的 buyPrice／sellPrice／tradeTax／relCredit／FAVOR.credit，不另算一份。
  const UIC_SHOPS = ['hy_market', 'hy_apoth', 'hy_smith', 'hy_leather', 'gd12_0'];   // 灰窯有買賣視窗的店（客棧是服務窗，下輪）
  const DEG = { stock: 0.7, close: 120 };   // 降級（定版 mumi 11:31）：非裝備列 max(1, floor(基準×0.7))、打烊提前 2 小時；價格不變
  const withTab = (bid, f) => { const t = S.townTab; S.townTab = bid; try { return f(); } finally { S.townTab = t; } };
  // 櫃檯：掌櫃在＝keeper；掌櫃位子空了、學徒代理＝app（同掌櫃規則，交情算店主本人）；都沒有＝none（店裡沒人）
  function shopStaff(bid) {
    const B = D.BUILDINGS[bid], sid = B && D.SEAT_OF && D.SEAT_OF[B.npc], s = sid && D.SEATS[sid], L = NPC && s && NPC.label(B.npc);
    const np = (B && D.NPCS[B.npc]) || {};
    if (!L) return { who: 'keeper', name: np.name || '', role: np.title || '', two: false, n: 1 };   // 沒有職位（棚戶小攤）或沒有人事系統：照掌櫃
    const dep = s.deputy ? NPC.holderOf(s.deputy) : null, kp = !L.vacant && !L.acting;
    const who = kp ? 'keeper' : L.acting ? 'app' : 'none', ds = s.deputy && D.SEATS[s.deputy];
    return { who, name: who === 'app' ? dep.sur + dep.given : L.full || L.role, role: who === 'app' ? ds.short : s.short, two: !!s.deputy, n: (kp ? 1 : 0) + (dep ? 1 : 0) };
  }
  // 降級＝S 內旗標（來源：兩人店的掌櫃不在、學徒／夥計代理；SHOP-PRICES §6「掌櫃死了…升正並降級」）。學徒座空著、掌櫃在＝不降級
  function degSync() {
    // 直接讀人事存檔（seats[座].act＝學徒／夥計代理中），不經 NPC.label：label 會跑 ensure() 寫存檔（野外動作的結束狀態要跟舊版逐字相同，e2e-v2stoveC (1)）
    if (!S) return; const was = S.shopDeg || {}, now = {}, seats = S.world && S.world.np && S.world.np.seats;
    if (seats) UIC_SHOPS.concat('hy_inn').forEach((bid) => { const sid = D.SEAT_OF && D.SEAT_OF[(D.BUILDINGS[bid] || {}).npc], s = sid && D.SEATS[sid]; if (s && s.deputy && seats[sid] && seats[sid].act) now[bid] = true; });
    if (Object.keys(now).length) S.shopDeg = now; else delete S.shopDeg;   // 沒有降級店就不寫進存檔
    Object.keys(now).forEach((bid) => { if (!was[bid]) (S.shops[bid] || []).forEach((r) => { r.stock = Math.min(r.stock, rowMax(bid, r)); }); });
  }
  const degMax = (base) => Math.max(1, Math.floor(base * DEG.stock));
  // 日上限（stockMax）：不存檔，從店的貨單推（裝備＝1、其他＝第 3 欄或 5）；降級店非裝備列再壓 0.7。找不到貨單（季節貨、撿骨師）＝照裝備 1／其他 5
  const rowKey = (r) => (r.it.k === 'eq' ? r.it.eq.base : r.it.k);
  function rowMax(bid, r) {
    if (r.it.k === 'eq') return 1;
    const B = D.BUILDINGS[bid] || {}, k = rowKey(r), def = [].concat(B.stock || [], B.pool || [], B.fixed || []).find((x) => x[0] === k);
    const base = (def && typeof def[2] === 'number' && def[2]) || 5;
    return S.shopDeg && S.shopDeg[bid] ? degMax(base) : base;
  }
  // npc.death／npc.gone 在 vacate（學徒代理）之前就發，當下看不到少一人；改在每次 commit（存檔前）與整點對一次（degSync 只在新轉成降級時壓一次）
  TM.on('time.hour', () => degSync());
  // 降級店提前 2 小時打烊（客棧全天，不動）
  TM.mod('shopHours', (c) => { if (!c.open || !S || !S.shopDeg || !S.shopDeg[c.bid]) return undefined; const h = TM.hoursOf(D.BUILDINGS[c.bid]); return h && minOfDay(c.t) >= h[1] - DEG.close ? false : undefined; });
  function shopInfo(bid) {
    const B = D.BUILDINGS[bid]; if (!B) return null;
    const h = TM.hoursOf(B), deg = !!(S.shopDeg && S.shopDeg[bid]), st = shopStaff(bid);
    return { bid, name: B.name, staff: st, degraded: deg, openTier: h ? { open: h[0], close: h[1] - (deg ? DEG.close : 0) } : null, open: isOpen(bid),
      shelf: !!(BLACK && BLACK.shelfShut && BLACK.shelfShut(bid)), rows: (S.shops[bid] || []).map((r) => ({ stock: r.stock, stockMax: rowMax(bid, r) })) };
  }
  // 賒帳預覽（不改狀態）：先店主（老交情，本店 10）、再地方（自己人 20／恩人 50）；天星、破曉不賒
  function creditPreview(bid, short) {
    const B = D.BUILDINGS[bid], no = { ok: false, n: short, due: null, used: 0, limit: 0, parts: [] };
    if (!B || short <= 0 || B.faction === 'star' || B.faction === 'dawn') return no;
    const a = NPC && NPC.relCreditInfo ? NPC.relCreditInfo(B) : null, b = FAVOR() && FAVOR().creditInfo ? FAVOR().creditInfo(B) : null, parts = [];
    let left = short;
    [a, b].forEach((x) => { if (!x || left <= 0) return; const c = Math.min(left, x.limit - x.used); if (c > 0) { parts.push(Object.assign({ c }, x)); left -= c; } });
    if (left > 0) return Object.assign(no, { used: (a ? a.used : 0) + (b ? b.used : 0), limit: (a ? a.limit : 0) + (b ? b.limit : 0) });
    return { ok: true, n: short, due: Math.min.apply(null, parts.map((x) => x.due)), used: parts.reduce((s, x) => s + x.used, 0), limit: parts.reduce((s, x) => s + x.limit, 0), parts };
  }
  // 賣不了的原因：nosell（任何店都不收：任務物、制式裝備）、stolen（贓物）、kind（這家不收）
  function sellWhy(it) {
    if (it.k !== 'eq' && D.ITEMS[it.k].type === 'quest') return 'nosell';
    if (boundIt(it)) return 'nosell';
    if (markOf(it)) return 'stolen';
    return sellPrice(it) > 0 ? null : 'kind';
  }
  const lineKey = (it) => (it.k === 'eq' ? 'eq:' + it.eq.base : it.k);
  // 籃（純函式，不改狀態）：basket＝{ buy: [{ i 貨架列, n }], sell: [{ slot 行囊格, n }] }
  function canBasket(bid, basket) {
    return withTab(bid, () => {
      const B = D.BUILDINGS[bid], rows = S.shops[bid] || [], reasons = [], bl = basket.buy || [], sl = basket.sell || [];
      const info = shopInfo(bid);
      if (!info.open) reasons.push({ k: 'closed' });
      if (info.staff.who === 'none') reasons.push({ k: 'nobody' });
      if (info.shelf) reasons.push({ k: 'shelf' });
      let buyTotal = 0, sellTotal = 0, gear = false;
      const keys = {};
      bl.forEach((l) => { const r = rows[l.i]; if (!r) return reasons.push({ k: 'gone' }); const n = r.it.k === 'eq' ? 1 : l.n; if (n > r.stock) reasons.push({ k: 'stock' }); if (rowLocked(r)) reasons.push({ k: 'locked' });
        if (r.it.k === 'eq') gear = true; buyTotal += buyPrice(r) * n; keys[lineKey(r.it)] = 1; });
      sl.forEach((l) => { const it = S.pack[l.slot]; if (!it) return reasons.push({ k: 'gone' }); const why = sellWhy(it); if (why) return reasons.push({ k: why });
        if (keys[lineKey(it)]) reasons.push({ k: 'samekey' });
        const n = it.k === 'eq' ? 1 : Math.min(l.n, it.n), p = sellPrice(it), cn = it.k === 'eq' ? n : capN(it, n, p); if (!cn && p) reasons.push({ k: 'cap' }); sellTotal += p * cn; }); // DEV-WILD-a：分店今天收夠了
      const tax = tradeTax(sellTotal, true), net = buyTotal - (sellTotal - tax), short = net - S.silver;
      const credit = short > 0 ? creditPreview(bid, short) : null;
      if (short > 0 && !credit.ok) reasons.push({ k: 'money', n: short });
      const missingSlots = packMiss(rows, bl, sl);
      if (missingSlots > 0) reasons.push({ k: 'full', n: missingSlots });
      const any = bl.length + sl.length > 0;
      return { ok: any && !reasons.length, reasons, buyTotal, sellTotal, tax, net, pay: Math.max(0, net), recv: Math.max(0, -net), before: S.silver, after: short > 0 && credit && credit.ok ? 0 : S.silver - net,
        missingSlots, credit, confirm: gear ? 'gear' : buyTotal >= 50 ? 'big' : null };
    });
  }
  // 缺格：在行囊副本上先賣（清掉的格空出來）、再買（先補既有堆疊、再佔空格）；背簍換上時舊的要一格
  function packMiss(rows, bl, sl) {
    const P = S.pack.map((x) => (x ? Object.assign({}, x) : null));
    sl.forEach((l) => { const x = P[l.slot]; if (!x) return; if (x.k === 'eq') P[l.slot] = null; else { x.n -= Math.min(l.n, x.n); if (x.n <= 0) P[l.slot] = null; } });
    let miss = 0;
    bl.forEach((l) => { const r = rows[l.i]; if (!r) return;
      if (r.it.k === 'eq') { if (eqBase(r.it.eq).slot === 'bag' && !S.equip.bag) return; const i = P.indexOf(null); if (i >= 0) P[i] = { k: 'eq' }; else miss++; return; }
      const it = { k: r.it.k, n: l.n }; if (D.ITEMS[it.k].grade) it.q = D.ITEMS[it.k].grade;
      const st = D.ITEMS[it.k].stack; let left = it.n;
      P.forEach((x) => { if (left > 0 && sameStack(x, it) && x.n < st) { const m = Math.min(st - x.n, left); x.n += m; left -= m; } });
      for (let i = 0; i < P.length && left > 0; i++) if (!P[i]) { const m = Math.min(st, left); P[i] = stackOf(it, m); left -= m; }
      while (left > 0) { miss++; left -= st; } });
    return miss;
  }
  // 成交：先賣後買，只賒差額；稅照整籃賣出合計算一次。回傳「剛才」那一行要的資料（日誌寫同一句，字由視窗給）
  function dealBasket(bid, basket, fmt) {
    if (S.townTab !== bid || S.dead || S.combat) return null;
    const c = canBasket(bid, basket); if (!c.ok) return null;
    const B = bld(), rows = shopRows(), sold = [], bought = [];
    for (const l of basket.sell || []) { const it = S.pack[l.slot]; if (BLACK) { const r = BLACK.beforeSell(it, B); if (r) { if (r === 'emit') emit(); else commit(); return null; } } }
    let got = 0;
    (basket.sell || []).slice().sort((a, b) => b.slot - a.slot).forEach((l) => {
      const it = S.pack[l.slot], p = sellPrice(it);
      if (it.k === 'eq') { S.pack[l.slot] = null; got += p; sold.push({ it, n: 1 }); if (BLACK) BLACK.afterSell(it, 1, p, B); if (window.SHL_FAME) window.SHL_FAME.sold(it.eq, S.townTab); }
      else { const n = capN(it, Math.min(l.n, it.n), p); it.n -= n; if (it.n <= 0) S.pack[l.slot] = null; got += p * n; sold.push({ it, n });
        if (it.k === 'dogtag' && B.faction === 'dawn') addRep('dawn', n); if (BLACK) BLACK.afterSell(it, n, p * n, B); if (WILD()) WILD().afterSell(it, n, p * n); if (window.SHL_FAME && it.m) window.SHL_FAME.soldFu(it, n); }
    });
    const tax = tradeTax(got); S.silver += got - tax;
    if (got) { gainProf('yi', clamp(1 + got / 12, 1, 6)); tradeRep(got); TM.emit('shop.trade', { bid: S.townTab, n: got }); }
    const cost = c.buyTotal, short = cost - S.silver, cr = [];
    if (short > 0) c.credit.parts.forEach((x) => { const ok = x.src === 'npc' ? NPC.relCredit(B, x.c) : FAVOR().credit(B, x.c); if (ok) cr.push({ src: x.src, who: x.who, c: x.c, due: x.due }); });
    (basket.buy || []).slice().sort((a, b) => b.i - a.i).forEach((l) => {
      const row = rows[l.i], qty = row.it.k === 'eq' ? 1 : l.n, p = buyPrice(row) * qty;
      if (row.it.k === 'eq') {
        const eq = row.it.eq;
        if (eqBase(eq).slot === 'bag') { const old = S.equip.bag; S.equip.bag = eq; padPack(); if (old) addItem({ k: 'eq', eq: old }); } else addItem(row.it);
        if (window.SHL_FAME) window.SHL_FAME.sign(eq, { bid: S.townTab });
        row.stock = 0; if (DYN) DYN.bought(S.townTab, row); rows.splice(l.i, 1);
      } else { const it = { k: row.it.k, n: qty }; if (D.ITEMS[it.k].grade) it.q = D.ITEMS[it.k].grade; addItem(it); row.stock -= qty; if (row.stock <= 0) rows.splice(l.i, 1); }
      S.silver -= p; bought.push({ it: row.it, n: qty });
      gainProf('yi', clamp(1 + p / 12, 1, 6)); tradeRep(p); TM.emit('shop.trade', { bid: S.townTab, n: p });
    });
    S.stats.maxSilver = Math.max(S.stats.maxSilver, S.silver); S.trade = null;
    const out = { bought: bought.reverse(), sold, buyTotal: cost, got, tax, net: c.net, credit: cr };
    if (fmt) log(fmt(out));
    commit(); return out;
  }
  // 歇息起床時刻（SPEC-TIME v0.4 §11 B1、§12 E11；Q-T7 乙）：wake = min(max(now+6h, 下一個 08:00), now+13h)
  // 舊式 dayOf(now)*1440+480 的 dayOf 從 1 起算，永遠是「次日」08:00（00:00 就寢睡 32 小時）。
  // 假設：「下一個 08:00」含當下（恰 08:00 就寢＝08:00 本身），對齊 sim/lib/time.js 的 wakeNew（n8 < now 才加一天）。
  // 13 小時上限為建議值、未經模擬（SPEC-TIME §17 T7 待重驗）。純函式，不改 S。
  function wakeTime(now) {
    let n8 = Math.floor(now / 1440) * 1440 + D.SLEEP.wakeMin;
    if (n8 < now) n8 += 1440;
    return Math.min(Math.max(now + D.SLEEP.minH * 60, n8), now + D.SLEEP.maxH * 60);
  }
  // SPEC-TIME §6.2：睡眠（客棧、傷兵帳）飽食 1.25／小時（取代整夜固定 10）；冬季 ×1.25 仍由 passTime 照現況套用
  // 客棧按鈕字「睡到 {wake}」：與 sleepToMorning 同一個 wakeTime；起床在隔天用「睡到明日 {wake}」
  function wakeLabel(now) {
    if (now === undefined) now = S.t;
    const w = wakeTime(now), I = D.TEXT.inn;
    return (dayOf(w) > dayOf(now) ? I.sleepNext : I.sleep).replace('{wake}', fmtClock(w));
  }
  function sleepFoodCost(hours) { return 1.25 * hours; }
  function sleepToMorning(opts) {
    const now = S.t; const hours = (wakeTime(now) - now) / 60; // 起床公式不變（wakeTime）
    // 6.2 裁定：跨季睡眠以起床時刻判定冬季 ×1.25，整段同一倍率（foodSeasonAt）；exposure 為 indoor（客棧、傷兵帳）
    passTime(hours, Object.assign({ food: sleepFoodCost(hours), fat: 0, noRegen: true, foodSeasonAt: now + hours * 60, exposure: 'indoor', rest: 'bed' }, opts || {}));
  }
  function innCost() {
    const m = townHurt(S.loc) ? 2 : 1;
    // SPEC-02 3.6：客棧、茶攤的價格依善惡段與通緝加價；鴉衛（偏正）對惡名要價 ×1.5、見聞換錢 ×0.8。沒案時倍率皆 1
    const mi = LAW ? LAW.priceMult({ type: 'inn' }) : 1, mt = LAW ? LAW.priceMult({ type: 'tea' }) : 1, mc = LAW ? LAW.crowMult() : { price: 1, report: 1 };
    const r = (x) => Math.round(x), B = bld(); // DEV-NODE：借宿價、茶價讀目前所在建築（聚落 5–6 兩、難民營一碗 1 兩）
    const FV = FAVOR(), lg = (n) => (FV ? FV.lodge(n) : n); // DEV-FAVOR 4.1：借宿依地方好感（仇視 ×1.5、熟面以上 −1 兩）
    return { rest: lg(r((B && B.rest ? B.rest : 8) * m * mi)), soup: r(3 * m * mi), rumor: FV ? FV.rumor(perk('tan', 50) ? Math.ceil(D.RUMOR.cost / 2) : D.RUMOR.cost).cost : perk('tan', 50) ? Math.ceil(D.RUMOR.cost / 2) : D.RUMOR.cost, tea: r((B && B.tea !== undefined ? B.tea : 2) * mt), nap: r(2 * mt), heal: ROUTE ? Math.ceil(6 * ROUTE.svcMult('heal')) : 6, cleanse: 15, bunk: repOk('dawn', 5) ? 0 : 4, lodge: FV && FV.freeLodge(B) ? 0 : lg(B && B.lodge ? B.lodge : D.BUILDINGS.sg_tent.lodge), drill: 15, pozhen: 30, judge: r(8 * mc.price), yaying: r(40 * mc.price), report: 8 * mc.report };
  }
  // UIC-T1：降級的客棧熱湯、柴各每日 10 份（定版 mumi 11:31）；賣完回 true（已記日誌）
  function innSold(k, cost) {
    if (!S.shopDeg || !S.shopDeg[S.townTab] || S.silver < cost) return false; // 錢不夠照原本由 pay 擋
    const d = dayOf(S.t); if (!S.innDay || S.innDay.d !== d) S.innDay = { d, soup: 0, wood: 0 };
    if (S.innDay[k] >= 10) { log((k === 'soup' ? '熱湯' : '柴') + '售完。', 'bad'); emit(); return true; }
    S.innDay[k]++; return false;
  }
  // 建築服務：一律先檢查人在不在那種建築裡
  function service(k, arg) {
    if (S.scene !== 'town' || S.dead) return;
    if (shopShut()) return; // 8.1：打烊時服務停用（客棧、傷兵帳、神廟、關樓 24 小時）
    const c = innCost();
    switch (k) {
      case 'rest': if (!inBld('inn') || !pay(c.rest)) return;
        // 6.4：客棧睡一夜寒意歸 0（與疲累同步）；侵蝕 −10（v0.3 既有；DEV-TIME 合併時這段被接到註解後面而失效，1129 數值抽查發現後修回）
        if (SICK) SICK.beginSleep('bed'); // DEV-SICK：在客棧、營房睡過一晚，輕症比較容易自己好
        sleepToMorning({ hpFloor: 1 }); S.fat = 0; S.cold = 0; if (S.corrupt) S.corrupt = Math.max(0, S.corrupt - 10); S.hp = maxHp();
        if (SICK) SICK.endSleep();
        log('歇了一夜，疲累清零、生命回滿。', 'good'); break;
      // DEV-CAMP（SPEC-CAMP 3）：兩間客棧賣柴，1 兩 1 根
      case 'wood': if (!inBld('inn')) return; if (!canAdd({ k: 'wood', n: 1 })) { log(fullMsg({ k: 'wood', n: 1 }), 'bad'); return emit(); } const iw = Math.max(1, Math.round(D.CAMP.INN_WOOD * seasonMul('wood'))); if (innSold('wood', iw) || !pay(iw)) return; // DEV-SEASON：冬天柴價
        addItem({ k: 'wood', n: 1 }); log('跟掌櫃買了 1 根柴，' + iw + ' 兩。'); break;
      case 'soup': if (!inBld('inn') || innSold('soup', c.soup) || !pay(c.soup)) return;
        // Q3：熱湯 +30 → +35（價格不變）；10.2：寒意 −15
        S.food = clamp(S.food + D.TIME.SOUP.food, 0, 100); S.cold = clamp((S.cold || 0) + D.TIME.SOUP.cold, 0, 100); passTime(0.5, { food: 0, fat: 0 }); log('喝了碗熱湯，飽食 +' + D.TIME.SOUP.food + '、寒意 ' + D.TIME.SOUP.cold); break;
      case 'tea': if (!inBld('tea') || !pay(c.tea)) return;
        S.fat = clamp(S.fat - 10, 0, 100); S.food = clamp(S.food + 10, 0, 100); passTime(0.5, { food: 0, fat: 0 }); log('喝了碗粗茶，疲累 −10、飽食 +10'); break;
      case 'nap': if (!inBld('tea') || !pay(c.nap)) return;
        passTime(2, { fat: -20 }); log('在茶攤的長凳上歇了兩個小時，疲累 −20'); break;
      case 'heal': if (!inBld('medic')) return; if (S.hp >= maxHp()) { log('破曉醫官看了你一眼：「沒傷。」'); return emit(); } if (!pay(c.heal)) return;
        passTime(1, { fat: 0 }); S.hp = maxHp(); log('傷口重新包過，生命回滿。', 'good'); if (SICK) SICK.patched(); break; // DEV-SICK：包過傷口＝看過診，不會化膿
      case 'cleanse': if (!inBld('medic')) return; if (!S.corrupt) { log('你身上沒有侵蝕。'); return emit(); } if (!pay(c.cleanse)) return;
        passTime(2, { fat: 5 }); S.corrupt = 0; log('放血、敷藥、灌湯。侵蝕退了。', 'good'); break;
      case 'bunk': if (!inBld('medic') || !pay(c.bunk)) return;
        if (SICK) SICK.beginSleep('bed');
        sleepToMorning({ hpFloor: 1 }); S.fat = 0; S.cold = 0; S.hp = Math.min(maxHp(), S.hp + 30); log('在營帳的通鋪睡了一夜，疲累清零、生命 +30。', 'good');
        if (SICK) SICK.endSleep(); break;
      // DEV-BAL2（數值抽查 1129 問題 4）：撿骨師營地借宿，6 兩一夜，睡法照通鋪（疲累清零、寒意歸 0、生命 +30）。
      // 撿骨師不屬於任何勢力，不看善惡段、不看通緝；LAW.refuse 本來就不擋 bone 型的店，這裡也不另加門檻
      case 'lodge': { const B = bld(); if (!inBld('bone') || !B.lodge || !pay(c.lodge)) return;
        if (FAVOR()) FAVOR().lodged(); // DEV-FAVOR-b：恩人的聚落每 3 日免費一晚，睡下前記日
        if (SICK) SICK.beginSleep('bed');
        sleepToMorning({ hpFloor: 1 }); S.fat = 0; S.cold = 0; S.hp = Math.min(maxHp(), S.hp + 30);
        log((B.npc === 'np_bone' ? '撿骨師朝帳子角落的草蓆抬了抬下巴，沒問你是誰。' : ((D.NPCS[B.npc] || {}).name || '主人家') + '在' + B.name + '裡給你讓出一個鋪位。') + '睡了一夜，疲累清零、寒意退盡、生命 +30。', 'good'); // DEV-FIX-PLAY：聚落借宿照地點換話
        if (SICK) SICK.endSleep(); break; }
      case 'drill': {
        const P = PROF[arg]; if (!inBld('drill') || !P || P.grp !== 'wu') return; if (!pay(c.drill)) return;
        passTime(4, { fat: 20 }); if (S.dead) return commit();
        gainProf(arg, 30); addRep('dawn', 0.5); log('在校場操練' + P.name + ' 4 小時。', 'good'); break;
      }
      case 'pozhen': if (!inBld('drill') || S.skills.includes('pozhen')) return;
        if (!perkOk('dawn', 10)) { log(D.NPCS.np_huo.name + '：「先替軍團辦幾件事再說。」（破曉軍團聲望 10）', 'bad'); return emit(); } if (!pay(c.pozhen)) return;
        passTime(4, { fat: 15 }); S.skills.push('pozhen'); log(D.NPCS.np_huo.name + '傳你〈破陣〉。', 'good'); break;
      case 'offer': if (!inBld('shrine')) return;
        if (countItem('incense') < 1) { log('身上沒有線香。天星分號有賣。', 'bad'); return emit(); }
        removeItem('incense', 1); passTime(0.5, { fat: 0 });
        log('你把線香插進冷灰裡，點了三次。香點不著。'); addCodex('c_question', '祭祀'); break;
      case 'look': {
        if (!inBld('tower')) return; passTime(0.5, { fat: 1 });
        const d = S.world.next - dayOf(S.t);
        log(tideOn() ? '登樓遠望：獸群就在山腳下，黑壓壓一片。' : d <= 1 ? '登樓遠望：山裡的鳥全飛起來了。獸潮就在這一兩天。' : '登樓遠望：山裡還算安靜，看樣子獸潮還有 ' + d + ' 天。', tideOn() || d <= 1 ? 'bad' : '');
        break;
      }
      case 'report': {
        if (!inBld('crow')) return;
        const fresh = S.codex.filter((x) => !S.reported.includes(x));
        if (!fresh.length) { log('鴉首：「沒有新的，就別佔我的火。」'); return emit(); }
        fresh.forEach((x) => S.reported.push(x));
        const got = Math.round(fresh.length * c.report); S.silver += got; S.stats.maxSilver = Math.max(S.stats.maxSilver, S.silver);
        addRep('crow', fresh.length * 2); log('向鴉首回報 ' + fresh.length + ' 條見聞，得銀 ' + got + ' 兩。', 'good'); break;
      }
      case 'judge': {
        const r = S.rumors.find((x) => x.id === arg); if (!inBld('crow') || !r) return;
        if (!perkOk('crow', 6)) { log('鴉首：「我不替生人看路。」（鴉衛聲望 6）', 'bad'); return emit(); } if (!pay(c.judge)) return;
        r.hint = D.RUMOR.hint[r.truth]; r.traced = true; r.judged = true;
        log('鴉首看了一眼：「' + D.RUMOR.trace[r.truth] + '」', 'good'); break;
      }
      // DEV-WX（SPEC-WX 第 4 節）：鴉衛聲望夠的人可以問未來 3 日（一定準）
      case 'wxask': {
        if (!inBld('crow')) return;
        const C = D.WX.CROW, X = D.WX_STR;
        if (!repOk('crow', C.rep)) { log(wxTx(X.crowNeed, C), 'bad'); return emit(); }
        if (!pay(C.cost)) return;
        log(X.crowHead);
        TM.forecast(S.t, C.days).forEach((f) => log(wxTx(X.crowDay, { d: '第 ' + f.day + ' 日', weather: wxDayName(f), wind: windName(f.wind), ev: f.event ? '・' + evName(f.event) : '' })));
        break;
      }
      case 'yaying': if (!inBld('crow') || S.skills.includes('yaying')) return;
        if (!perkOk('crow', 14)) { log('鴉首沒有回答。（鴉衛聲望 14）', 'bad'); return emit(); } if (!pay(c.yaying)) return;
        passTime(3, { fat: 10 }); S.skills.push('yaying'); log('鴉首教了你怎麼把自己藏進影子裡。習得〈鴉影〉。', 'good'); break;
      default: if (SICK && SICK.service(k, arg)) break; if (LAW && LAW.service(k, arg)) break; return; // DEV-SICK：看診；SPEC-02：銷過、繳罰金、自首、疏通
    }
    commit();
  }
  function innRest() { service('rest'); }
  function innSoup() { service('soup'); }
  // 交談：閒談依序講，講到有見聞的那句就記進見聞錄
  function talk(npc) {
    const N = D.NPCS[npc]; const L = LORE().NPC[npc]; if (!N || S.scene !== 'town') return;
    const GD = window.SHL_GUIDE; if (GD && GD.talkLine(npc)) return commit(); // DEV-GUIDE-a：門路的插句（條件成立時插在最前面，講一次就回到原本的輪替）
    const chat = (L && L.chat) || []; const i = S.talk[npc] || 0;
    const FO = window.SHL_TOWNSFOLK, fo = !chat.length && FO && FO.who(npc); // DEV-FOLK2：沒寫台詞的人照 DEV-FOLK 的搭話（職業、性情）回一句
    S.say = { npc, text: chat.length ? fillLine(chat[i % chat.length]) : fo ? FO.line(fo) : '……' }; // DEV-NPC-B1：閒談也換 {np:…} 記號
    S.talk[npc] = i + 1;
    if (i < chat.length) gainProf('tan', 2);
    if (N.codex && i < N.codex.length) addCodex(N.codex[i], N.name);
    if (GD && chat.length) GD.talked(npc, i % chat.length); // DEV-GUIDE-a：既有的第 i 句登記成門路的來源
    commit();
  }
  function streetTalk(npc) {
    const N = D.NPCS[npc]; const P = place(); if (!N || !P || !P.street.includes(npc) || S.townTab || (SEASON && !SEASON.present(npc, S.t))) return; // DEV-SEASON-2：不在街上的人找不到
    S.street = npc; S.say = { npc, text: npcLine(npc, 'greet') };
    if (NPC) NPC.meet(npc); // DEV-NPC：見面次數
    omenSay(npc); // DEV-WX：老礦工
    emit();
  }
  function streetClose() { S.street = null; S.say = null; emit(); }

  // ================= 委託（任務板） =================
  function questReward(q) { return Math.round(q.reward * (perk('yi', 25) ? 1.1 : 1) * (perkOk('dawn', 20) ? 1.15 : 1) * (FAVOR() ? FAVOR().questMult(q) : 1)); } // DEV-FAVOR：當地委託板的賞金依好感（承接時定價）
  function boardTowns() { return Object.keys(D.PLACES).filter((p) => D.PLACES[p].board); }
  // DEV-04（SPEC-01 §4.9）：委託板種類權重。deliver ×clamp(P/50, 0.4, 1.6)；P 用該鎮最近一次日結後的值（假設：questTick 在 townTick 之後）
  function questKinds(town) {
    const base = D.QUEST_GEN.kinds[town] || { kill: 100 }; const t = townOf(town);
    if (!t || base.deliver === undefined) return base;
    return Object.assign({}, base, { deliver: base.deliver * clamp(t.P / 50, 0.4, 1.6) });
  }
  function genQuests() {
    const day = dayOf(S.t); const G = D.QUEST_GEN;
    boardTowns().forEach((town) => {
      let n = S.quests.filter((q) => q.town === town && !q.fixed && !q.extra && q.status === 'open').length; // DEV-DYN：剿匪單、收拾廢墟單另列，不佔每日 3 張
      let guard = 0;
      const max = FAVOR() ? FAVOR().questMax(town, G.perTown) : G.perTown; // DEV-FAVOR Q8：熟面以上每日多 1 張（上限 4），仇視只給 1 張
      while (n < max && guard++ < 16) {
        const kind = pickW(questKinds(town));
        const q = { id: 'q' + (++S.uid), town, kind, fixed: false, prog: 0, status: 'open' };
        if (kind === 'collect') {
          const [item, cnt] = pick(G.collect.pool);
          if (S.quests.some((x) => x.town === town && x.kind === 'collect' && x.item === item && x.status !== 'claimed')) continue;
          Object.assign(q, { item, need: cnt, g: D.ITEMS[item].g, ic: item, title: '收購' + D.ITEMS[item].name + ' ×' + cnt, reward: Math.round(D.PRICES[D.PLACES[town].price][item] * cnt * 1.8) + 6, due: day + G.collect.days });
        } else if (kind === 'kill') {
          // DEV-04（§4.9 v0.5 18:19）：剿匪單延後到第 4 期匪窩；kill 類只從既有 8 張獵殺模板抽
          const [enemy, cnt, reward] = pick(G.kill.pool);
          if (S.quests.some((x) => x.kind === 'kill' && x.enemy === enemy && (x.status === 'open' || x.status === 'active'))) continue;
          Object.assign(q, { enemy, need: cnt, g: D.ENEMIES[enemy].g, ic: D.ENEMIES[enemy].ic || enemy, title: '獵殺' + D.ENEMIES[enemy].name + ' ×' + cnt, reward, due: day + G.kill.days });
        } else {
          if (S.quests.some((x) => x.town === town && x.kind === 'deliver' && x.status !== 'claimed')) continue;
          const to = pick(boardTowns().filter((t) => t !== town));
          Object.assign(q, { to, need: 1, g: '包', ic: 'parcel', title: '送貨至' + D.NODES[to].name, reward: G.deliver.reward, deposit: G.deliver.deposit, due: day + G.deliver.days });
        }
        S.quests.push(q); n++;
      }
    });
  }
  // SPEC-01 4.9 長期委託軟期限：固定懸賞（非私人委託）報酬 <100 兩 30 日、≥100 兩 60 日；其餘回 0（不適用）
  function longDays(q) { const L = D.TIME.LONGQUEST; return q.fixed && !q.giver && q.kind !== 'tide' ? (q.reward < L.cut ? L.short : L.long) : 0; }
  // 接單日 d：第 d+N 日 00:00 日結仍未完成即逾期（d+N−1 日仍可完成）；回傳剩餘天數（含今日），不適用回 null
  function longLeft(q, day) { const N = longDays(q); return N && q.status === 'active' && q.taken ? q.taken + N - (day === undefined ? dayOf(S.t) : day) : null; }
  // 遊戲事件（SPEC-02 3.2 事件 ID）：目前只有 longquest_expire；監聽者不存檔
  const evFns = [];
  function onEvent(f) { evFns.push(f); }
  function gameEvent(id, data) { evFns.forEach((f) => f(id, data)); }
  function longquestExpire(q) {
    // 破曉聲望 −1，下限 0 且不跌破已達門檻（10／20）；不罰銀、K 0、W 0
    const rep = repOf('dawn'), floor = D.TIME.LONGQUEST.repFloors.find((th) => rep >= th) || 0;
    S.rep.dawn = Math.max(rep - 1, floor);
    log('長期委託「' + q.title + '」逾期，已被撕榜。破曉聲望 ' + rep + ' → ' + S.rep.dawn + '。', 'bad');
    gameEvent('longquest_expire', { id: q.id, k: 0, w: 0, rep: [rep, S.rep.dawn] });
  }
  function questTick(day) {
    S.quests = S.quests.filter((q) => {
      if (longDays(q) && q.status === 'active') {
        if (!q.taken) q.taken = day; // 舊存檔沒有接單日：從今天起算，不回溯
        else if (day >= q.taken + longDays(q)) { longquestExpire(q); return false; }
      }
      if (q.status === 'claimed' && !q.fixed) return false;
      if (q.due && day > q.due && (q.status === 'open' || q.status === 'active')) {
        if (q.status === 'active') {
          log('委託「' + q.title + '」逾期' + (q.kind === 'deliver' ? '，押金沒收。' : '，已被撕榜。'), 'bad');
          if (q.kind === 'deliver') removeItem('parcel', 1);
        }
        return false;
      }
      return true;
    });
    genQuests();
  }
  // 委託板在此地列出的委託：本地發的＋要送到這裡的（路人給的私人委託不上板）
  function questsHere() { return S.quests.filter((q) => !q.giver && (q.town === S.loc || (q.kind === 'deliver' && q.to === S.loc && q.status === 'active'))); }
  function questReady(q) {
    if (q.status === 'done') return q.town === S.loc;
    if (q.status !== 'active') return false;
    if (q.kind === 'collect') return q.town === S.loc && countItem(q.item) >= q.need;
    if (q.kind === 'deliver') return q.to === S.loc && countItem('parcel') > 0;
    return false;
  }
  function questAct(id) {
    const q = S.quests.find((x) => x.id === id); if (!q || S.scene !== 'town') return;
    if (q.giver ? S.street !== q.giver : !inBld('board')) return;
    if (!q.giver && shopShut()) return; // 委託板（board）08:00–17:00
    if (q.status === 'open' || q.status === 'hidden') {
      const who = q.giver || (bld() && bld().npc); // DEV-NPC（SPEC-NPC 5.3）：代理期不簽新委託
      if (NPC && who && !NPC.canSign(who)) { log(D.NPC_STR.noSign.replace('{who}', D.NPCS[who].name), 'bad'); return emit(); }
      if (NPC && who && NPC.relNoSign && NPC.relNoSign(who)) { log(D.REL_STR.rumorNo.replace('{who}', D.NPCS[who].name), 'bad'); return emit(); } // DEV-NPC-B1：仇家不簽委託給你
      if (q.kind === 'deliver') {
        if (S.silver < q.deposit) { log('押金不足（' + q.deposit + ' 兩）。', 'bad'); return emit(); }
        if (!canAdd({ k: 'parcel', n: 1 })) { log('行囊沒有空格放包裹。', 'bad'); return emit(); }
        S.silver -= q.deposit; addItem({ k: 'parcel', n: 1 });
      }
      q.status = 'active'; q.taken = dayOf(S.t); q.tier = questTier(q);
      if (FAVOR()) FAVOR().questTaken(q); // DEV-FAVOR：承接當下定下好感的賞金倍率
      log('接下委託：' + q.title + (q.due ? '（第 ' + q.due + ' 日前）' : '') + (q.kind === 'deliver' ? '，押金 ' + q.deposit + ' 兩' : ''));
      return commit();
    }
    if (!questReady(q)) return;
    if (q.kind === 'collect') removeItem(q.item, q.need);
    if (q.kind === 'deliver') removeItem('parcel', 1);
    const r = questReward(q) + (q.deposit || 0);
    q.status = 'claimed'; S.silver += r; S.stats.bounties++;
    S.stats.maxSilver = Math.max(S.stats.maxSilver, S.silver);
    gainProf('yi', 4);
    if (!q.giver) addRep('dawn', q.rep !== undefined ? q.rep : q.kind === 'clear' ? 4 : q.kind === 'tide' ? 5 : 2); // DEV-DYN：剿匪單 +3、收拾廢墟 +1
    if (q.kind === 'deliver') addRep('star', 2);
    if (LAW && q.id === 'b_refugee') LAW.act('return_tag_kin', { seen: true }); // SPEC-02 3.2：替遺屬找回軍牌（重善）
    log('交付委託「' + q.title + '」，得銀 ' + r + ' 兩' + (q.deposit ? '（含退還押金）' : ''), 'good');
    TM.emit('quest.claimed', { id: q.id, seen: true, kind: q.kind, town: q.town, loc: S.loc, giver: q.giver || null, reward: r }); // SPEC-FAVOR 3.2、SPEC-EVT 9.5
    commit();
  }
  function questProgress(kind, key) {
    S.quests.forEach((q) => {
      if (q.status !== 'active' || (q.at && q.at !== S.loc)) return; // DEV-WILD-c：分店的獵單只算在那個地點打的
      const hit = (kind === 'kill' && q.kind === 'kill' && q.enemy === key) || (kind === 'clear' && q.kind === 'clear' && q.dungeon === key) || (kind === 'beast' && q.kind === 'tide');
      if (!hit) return;
      q.prog = Math.min(q.need, q.prog + 1);
      if (q.prog >= q.need && q.kind !== 'tide') { q.status = 'done'; q.due = null; log('委託「' + q.title + '」已達成，回' + D.NODES[q.town].name + '交付。', 'good'); }
    });
  }
  function trackedQuest() { return S.quests.find((x) => x.status === 'done') || S.quests.find((x) => x.status === 'active') || null; }
  function activeQuests() { return S.quests.filter((x) => x.status === 'active' || x.status === 'done'); }
  function questWhere(q) {
    if (q.where) return q.where; // DEV-DYN：剿匪單、收拾廢墟單寫明近點
    if (q.kind === 'kill') return D.QUEST_GEN.where[q.enemy] || '荒野';
    if (q.kind === 'clear') return D.NODES[q.dungeon].name;
    if (q.kind === 'deliver') return '送到' + D.NODES[q.to].name;
    if (q.kind === 'tide') return '期間獵殺任何野獸';
    return '帶回' + D.NODES[q.town].name;
  }

  // ================= 傳聞 =================
  function addRumor(kind, node, truth, free) {
    const K = D.RUMOR.kinds[kind];
    const r = { id: 'r' + (++S.uid), kind, node, truth, day: dayOf(S.t), text: pick(K.text).replace('{n}', D.NODES[node].name), hint: null, traced: false };
    if (perk('tan', 25)) r.hint = D.RUMOR.hint[truth];
    S.rumors.push(r);
    return r;
  }
  // DEV-04（SPEC-01 §4.9）：「有人盤踞」權重 ×min(crew, 4)/4，其餘真相權重不變（起手 crew 4 ＝ 現況；crew 0 → 0）。
  // 假設：乞兒傳聞（盤踞 20）同樣按比例縮放。
  function truthW(w) {
    const R = S.world.region; if (!R) return w;
    return Object.assign({}, w, { guard: w.guard * Math.min(R.crew, D.WORLD.GUARD_CREW_FULL) / D.WORLD.GUARD_CREW_FULL });
  }
  // 查探當下的真相：盤踞而據點人手 < 1 → 當作「已被取走」（〔既有〕gone 結果；A-03 規則本身不改）
  function liveTruth(r) { if (r.kind === 'site') return DYN && DYN.siteAlive(r.site) ? r.truth : 'gone'; const R = S.world.region; return r.truth === 'guard' && R && R.crew < 1 ? 'gone' : r.truth; } // DEV-DYN：點消失後查探當作「已被取走」
  function newRumor(weights) {
    // DEV-DYN 6.2：有 known = 0 的動態點時，題材權重加一項 site 40（先講最舊的點）；沒有時與既有完全相同
    const site = DYN ? DYN.rumorSite() : null;
    const evr = window.SHL_EVT ? window.SHL_EVT.rumorOf() : null; // DEV-EVT（SPEC-EVT 4.7）：進行中的大事件多一項 evt 題材（前兆 ×3）；沒有時與既有完全相同
    const way = window.SHL_GUIDE ? window.SHL_GUIDE.rumorOf() : null; // DEV-GUIDE-a（SPEC-GUIDE 3.3）：還有沒聽說的門路時多一項 way 題材（不佔 3 格）；沒有時與既有完全相同
    const kind = pickW(Object.assign(site ? { cache: 40, vein: 30, beast: 30, site: D.DYN.RUMOR_W } : { cache: 40, vein: 30, beast: 30 }, evr ? { evt: evr.w } : {}, way ? { way: way.w } : {}));
    if (kind === 'way') return window.SHL_GUIDE.rumor(way);
    if (kind === 'site') return DYN.siteRumor(site, addRumor);
    if (kind === 'evt') return window.SHL_EVT.rumor(evr, addRumor);
    const K = D.RUMOR.kinds[kind];
    const free2 = K.nodes.filter((n) => !S.rumors.some((r) => r.node === n && r.kind === kind));
    const node = pick(free2.length ? free2 : K.nodes);
    return addRumor(kind, node, pickW(weights));
  }
  function hearRumor() {
    if (!inBld('inn') && !inBld('tea')) return;
    if (shopShut()) return;
    const fr = FAVOR() ? FAVOR().rumor(0) : null; // DEV-FAVOR 4.1：仇視不賣傳聞、冷淡取消每日免費那則
    if (fr && fr.none) { log(D.FAVOR_STR.noRumor.replace('{name}', D.NPCS[bld().npc].name), 'bad'); return emit(); }
    const rr = NPC && NPC.relRumor ? NPC.relRumor(bld().npc) : null; // DEV-NPC-B1：仇家不賣傳聞；熟人茶攤主每日多一則免費
    if (rr && rr.none) { log(D.REL_STR.rumorNo.replace('{who}', rr.who), 'bad'); return emit(); }
    const day = dayOf(S.t); const xr = !!(rr && rr.extra && S.freeRumor[S.loc] === day); const free = (S.freeRumor[S.loc] !== day || xr) && (!fr || fr.free); const drink = S.fDrink && S.fDrink.loc === S.loc && S.fDrink.day === day; // DEV-CRAFT2 下酒：當天半價
    const cost = free ? 0 : drink ? Math.ceil(innCost().rumor / 2) : innCost().rumor;
    const way = S.rumors.length >= D.RUMOR.max && window.SHL_GUIDE ? window.SHL_GUIDE.rumorOf() : null; // DEV-GUIDE-a 3.3：滿格時有可講的門路照樣賣這一則
    if (S.rumors.length >= D.RUMOR.max && !way) { log('傳聞記得太多了，先去查證幾則再說。', 'bad'); return emit(); }
    if (S.silver < cost) { log('銀兩不足，請不起酒。', 'bad'); return emit(); }
    S.silver -= cost; S.freeRumor[S.loc] = day; if (xr && free) NPC.relRumorUsed(bld().npc);
    const r = way ? window.SHL_GUIDE.rumor(way) : newRumor(truthW(D.RUMOR.truth));
    passTime(0.5, { food: 0, fat: 0 });
    gainProf('tan', 6);
    log((cost ? '請了一輪酒（' + cost + ' 兩）。' : '') + '聽來一則' + D.RUMOR.kinds[r.kind].name + '傳聞：' + r.text);
    if (r.hint) log('（探聞）' + r.hint, 'good');
    S.say = { npc: bld().npc, text: r.text };
    commit();
  }
  // 街上的乞兒：一文錢一則，但多半是別人講剩的
  function cheapRumor() {
    if (S.scene !== 'town' || !S.street || D.NPCS[S.street].act !== 'rumor') return;
    const way = S.rumors.length >= D.RUMOR.max && window.SHL_GUIDE ? window.SHL_GUIDE.rumorOf() : null; // DEV-GUIDE-a 3.3：滿格時有可講的門路照樣講
    if (S.rumors.length >= D.RUMOR.max && !way) { log('傳聞記得太多了，先去查證幾則再說。', 'bad'); return emit(); }
    const rr = NPC && NPC.relRumor ? NPC.relRumor(S.street) : null; // DEV-NPC-B1：熟人乞兒每日一則不收錢
    if (rr && rr.extra) NPC.relRumorUsed(S.street); else if (!pay(1)) return;
    const r = way ? window.SHL_GUIDE.rumor(way) : newRumor(truthW({ true: 20, guard: 20, strong: 10, gone: 35, bait: 15 }));
    gainProf('tan', 3);
    log('給了一文錢。' + D.NPCS[S.street].name + '說：' + r.text);
    if (r.hint) log('（探聞）' + r.hint, 'good');
    S.say = { npc: S.street, text: r.text };
    commit();
  }
  function rumorTick(day) {
    S.rumors = S.rumors.filter((r) => {
      if (day - r.day >= D.RUMOR.days) { log('「' + D.NODES[r.node].name + '的' + D.RUMOR.kinds[r.kind].name + '」已無人再提。'); return false; }
      // 時間會改變真相：屬實與有人盤踞的，每天 20% 被人取走
      if (r.kind !== 'site' && (r.truth === 'true' || r.truth === 'guard') && rnd() < D.RUMOR.decay) r.truth = 'gone'; // DEV-DYN：動態點的傳聞看點還在不在
      return true;
    });
  }
  function rumorsHere() { return S.rumors.filter((r) => r.node === S.loc); }
  function traceRumor(id) {
    const r = S.rumors.find((x) => x.id === id); if (!r || r.node !== S.loc || r.traced || !perk('zong', 25)) return;
    passTime(0.5, { fat: 1 }); if (S.dead) return commit();
    r.traced = true; gainProf('zong', 5, 30);
    log('（辨痕）' + D.RUMOR.trace[liveTruth(r)], 'good');
    commit();
  }
  function rumorReward(r, tier) {
    const gains = []; let silver = 0;
    if (r.kind === 'cache') {
      silver = ri(20, 40) * tier;
      gains.push(lootEq(tier > 1 ? pickW({ rare: 95, legend: 5 }) /* SPEC-DUN 7.4：強敵鎮守 5% 傳奇 */ : pickW({ blue: 30, rare: 70 })));
    } else if (r.kind === 'vein') {
      if (r.node === 'chishi') { gains.push({ k: 'ore_xs', n: 2 * tier }, { k: 'ore_cu', n: 2 }); }
      else { gains.push({ k: 'vine_du', n: 3 * tier }, { k: 'leaf_qx', n: 3 }, { k: 'herb_zx', n: 3 }); }
    } else { gains.push({ k: 'beast_core', n: tier }, { k: 'hide_fine', n: 2 }); }
    return { gains, silver };
  }
  function grantRumor(r, tier) {
    const rw = rumorReward(r, tier); const names = [];
    rw.gains.forEach((g) => { names.push(itemName(g) + (g.k === 'eq' ? '' : ' ×' + g.n)); addItem(g); });
    S.silver += rw.silver; S.stats.maxSilver = Math.max(S.stats.maxSilver, S.silver); S.stats.rumors++;
    S.rumors = S.rumors.filter((x) => x.id !== r.id);
    addRep('crow', 1);
    return (rw.silver ? '銀兩 +' + rw.silver + '；' : '') + names.join('、');
  }
  function investigate(id) {
    const r = S.rumors.find((x) => x.id === id); if (!r || r.node !== S.loc || S.combat || S.dead) return;
    passTime(1, { fat: 3 }); if (S.dead) return commit();
    if (WILD() && WILD().rumor(r)) return commit(); // DEV-WILD-b：這個地點的主打正在出現中，傳聞併成同一件事（開主打的事件視窗，不另外出一頭）
    const K = D.RUMOR.kinds[r.kind];
    const ev = { id: 'rumor', rid: r.id, dest: S.loc, result: null, dyn: { title: '查探傳聞・' + K.name, text: '', opts: [] } };
    S.event = ev; S.scene = 'event';
    const done = (t, cls) => { ev.result = t; log(t, cls); };
    const truth = liveTruth(r);
    TM.emit('rumor.done', { kind: r.kind, truth }); // DEV-GUIDE-c（SPEC-GUIDE 4.3）：查證一則傳聞，只發事件（在任何擲骰之前，不動 S.rng）
    if (truth === 'true' && r.kind === 'site') { ev.dyn.text = DYN.investigated(r); S.rumors = S.rumors.filter((x) => x.id !== r.id); done(ev.dyn.text, 'good'); } // DEV-DYN：靠近即標
    else if (truth === 'true') {
      if (r.kind === 'beast') {
        ev.dyn.text = '循著血跡找到了那頭異獸，牠身上帶著舊傷，正伏在石後喘息。';
        ev.dyn.opts = [{ k: 'r_hunt', label: '趁牠帶傷動手', note: '入戰・敵方半血' }, { k: 'r_leave', label: '放過牠', note: '傳聞保留' }];
      } else { ev.dyn.text = '傳聞是真的，東西就在那裡，四下無人。'; done('到手：' + grantRumor(r, 1), 'good'); }
    } else if (truth === 'gone') {
      ev.dyn.text = '來晚了。地上只剩翻開的土和一口空箱。';
      S.rumors = S.rumors.filter((x) => x.id !== r.id);
      if (rnd() < 0.3 && S.rumors.length < D.RUMOR.max) {
        const k2 = pick(Object.keys(D.RUMOR.kinds).filter((k) => k !== 'site' && D.RUMOR.kinds[k].nodes.some((n) => n !== r.node))); const n2 = pick(D.RUMOR.kinds[k2].nodes.filter((n) => n !== r.node)); // DEV-DUN-d：只有這一個地點的題材不抽（不然 n2 落空）
        const r2 = addRumor(k2, n2, 'true');
        done('箱底壓著半張字條：' + r2.text, 'good');
      } else done('一無所獲。');
    } else if (truth === 'guard') {
      ev.dyn.text = '已經有人先到了：兩個劫匪守在那裡，還沒把東西搬走。';
      ev.dyn.opts = [{ k: 'r_fight', label: '動手搶', note: '入戰・劫匪 ×2' }, { k: 'r_talk', label: '開口談分帳', note: '說服檢定・成則付 10 兩' }, { k: 'r_leave', label: '退走', note: '傳聞保留' }];
    } else if (truth === 'strong') {
      ev.dyn.text = '洞口蹲著一頭山魈，正啃著上一個來查探的人。牠還沒發現你。';
      ev.dyn.opts = [{ k: 'r_boss', label: '硬闖', note: '入戰・山魈' }, { k: 'r_sneak', label: '悄悄退走', note: '身法檢定' }];
    } else {
      // 根本是餌：靈覺與追蹤決定能不能先察覺
      const p = clamp(0.15 + (attrVal('ling') - 10) * 0.05 + profLv('zong') * 0.004 + (r.traced ? 0.5 : 0), 0.05, 0.95);
      if (rnd() < p) {
        ev.dyn.text = '你察覺兩側草叢裡有人蹲伏。這則傳聞是個餌。';
        ev.dyn.opts = [{ k: 'r_strike', label: '先下手', note: '入戰・開戰時敵人還要多等一會' }, { k: 'r_leave2', label: '不動聲色退走', note: '傳聞作廢' }];
      } else {
        S.rumors = S.rumors.filter((x) => x.id !== r.id);
        S.event = null;
        log('中計了！放消息的人就是劫匪，兩側殺出人來。', 'bad');
        startCombat(['bandit', 'bandit'], { type: 'wild', node: S.loc }, { ambush: true });
      }
    }
    commit();
  }
  function rumorChoose(k) {
    const ev = S.event; const r = S.rumors.find((x) => x.id === ev.rid);
    const res = (t, cls) => { ev.result = t; ev.dyn.opts = []; log(t, cls); };
    if (!r) { res('這裡已經沒什麼可查的了。'); return commit(); }
    const node = S.loc;
    switch (k) {
      case 'r_leave': res('你退了出去，這則傳聞還記著。'); break;
      case 'r_leave2': S.rumors = S.rumors.filter((x) => x.id !== r.id); res('你裝作路過，慢慢退開。'); break;
      case 'r_hunt': S.event = null; startCombat(['redboar'], { type: 'rumor', node, rid: r.id, tier: 1 }, { hpMult: 0.5 }); break;
      case 'r_fight': S.event = null; startCombat(['bandit', 'bandit'], { type: 'rumor', node, rid: r.id, tier: 1 }); break;
      case 'r_boss': S.event = null; startCombat(['xiao'], { type: 'rumor', node, rid: r.id, tier: 2 }); break;
      case 'r_strike': S.rumors = S.rumors.filter((x) => x.id !== r.id); S.event = null; startCombat(['bandit', 'bandit'], { type: 'wild', node }, { stun: 1 }); break;
      case 'r_talk': {
        const p = clamp(0.25 + profLv('shuo') * 0.007 + (attrVal('kou') - 10) * 0.05, 0.05, 0.92);
        gainProf('shuo', 8, 20);
        if (rnd() < p && S.silver >= 10) { S.silver -= 10; res('你說動了他們，付 10 兩分了一份：' + grantRumor(r, 1), 'good'); }
        else { S.event = null; log('話不投機，劫匪拔刀了。', 'bad'); startCombat(['bandit', 'bandit'], { type: 'rumor', node, rid: r.id, tier: 1 }); }
        break;
      }
      case 'r_sneak': {
        const p = clamp(0.5 + (attrVal('shen') - 10) * 0.06 + profLv('shan') * 0.004, 0.1, 0.95);
        if (rnd() < p) res('你屏住呼吸退了出來。山魈還在那裡，這則傳聞還記著。');
        else { S.event = null; log('腳下踩斷了枯枝，山魈轉過頭來。', 'bad'); startCombat(['xiao'], { type: 'rumor', node, rid: r.id, tier: 2 }); }
        break;
      }
    }
    commit();
  }

  // ================= 世界事件：獸潮 =================
  function worldTick(day) {
    const W = S.world; const T = D.TIDE;
    repelToday = null; // DEV-04：只代表「本次日結」的擊退（townTick 末尾也會清）
    if (W.tide && day > W.tide.end) {
      const td = W.tide; const q = S.quests.find((x) => x.kind === 'tide');
      // DEV-04（§5.4）：玩家殺滿，或守軍自衛擊退（wrnd('tide', day) < P_DEF[昨日 Geff]，不吃 S.rng）
      const tw = townOf(td.town); const gY = tw ? tw.Geff : 0;
      if (td.kills >= td.need) {
        if (q) { q.status = 'done'; q.due = null; }
        repelToday = td.town;
        if (LAW && td.kills > 0) LAW.act('hold_tide', { seen: true }); // SPEC-02 3.2：擊退獸潮並在場出力（重善）
        log('獸潮退了。' + D.NODES[td.town].name + '守住了，委託板可領「擊退獸潮」的賞。', 'good');
      } else if (tw && wrnd('tide', day, 0) < Math.min(0.95, D.WORLD.P_DEF[clamp(gY, 0, 3)] + (DYN ? DYN.defBonus(td.town) : 0) + TM.modAdd('tide.def', { town: td.town, day, tide: td }))) { // DEV-MIL：守線參戰、通敵（修正器 tide.def，沒掛時加 0） // DEV-DYN F3：軍械急單有交的鎮 +0.15（封頂 0.95，一次有效）
        S.quests = S.quests.filter((x) => x.kind !== 'tide'); // 玩家沒殺滿不領賞，賞金委託照〔既有〕撕榜
        repelToday = td.town;
        if (LAW && td.kills > 0) LAW.act('hold_tide', { seen: true }); // 守軍擋下、玩家期間有出力：一樣算擋下獸潮
        log('守軍擋下了獸潮。', 'good');
      } else {
        S.quests = S.quests.filter((x) => x.kind !== 'tide');
        const hd = tw && gY >= 2 ? D.WORLD.HURT_DAYS_G2 : T.hurtDays; // §4.7：駐軍 ≥ 2 檔受創縮為 1 天
        W.hurt[td.town] = day + hd - 1;
        log('獸潮沖進了' + D.NODES[td.town].name + '。城鎮受創 ' + hd + ' 天：貨架剩一半、客棧漲價。', 'bad');
        if (DYN) DYN.onTide('hurt', day, td.town); // DEV-DYN：受創日判災後廢墟（與城內事件）
      }
      // E4：不吃 S.rng。DEV-DYN（SPEC-01 E17、SPEC-DYN 11）：gap = max(3, round(rawGap × tideGapMult))；倍率 1 時與原值相同
      const rawGap = wri('tide-gap', day, 0, T.gap[0], T.gap[1]), gm = (HOOKS.tideGapMult || 1) * (DYN ? DYN.off().tideGap : 1) * (SEASON ? SEASON.tideGap((day - 1) * 1440) : 1); // DEV-SEASON：季節間隔倍率
      W.tide = null; W.next = day + (gm === 1 ? rawGap : Math.max(D.DYN ? D.DYN.TIDE_GAP_MIN_DAYS : 3, Math.round(rawGap * gm)));
    }
    if (!W.tide && day === W.next - 1) log('山裡的獸群躁動不安，城裡人說明天怕有獸潮。', 'bad');
    if (!W.tide && day >= W.next) {
      // E4：目標鎮用 wrnd；DEV-04（§4.7）權重 w = 1 + max(0, O − 80)/20（用昨日 O；兩鎮皆 ≤ 80 時與現況各 1/2 相同）
      const town = tideTarget(day);
      W.tide = { town, start: day, end: day + T.days - 1, kills: 0, need: T.need };
      S.quests.push({ id: 'tide' + day, town, kind: 'tide', g: '潮', ic: 'wolf', title: '擊退獸潮', need: T.need, reward: T.reward, due: W.tide.end, fixed: false, prog: 0, status: 'active' });
      log('獸潮來了，直撲' + D.NODES[town].name + '！為期 ' + T.days + ' 天：獸跡變多、野徑更險、藥水漲價。殺滿 ' + T.need + ' 頭野獸可領賞。', 'bad');
      if (DYN) DYN.onTide('start', day, town); // DEV-DYN：開始日判獸潮源頭
    }
  }
  // ================= 兩鎮循環（SPEC-01 v0.4 §3、§5.1–5.3、5.5、§7.6；DEV-02） =================
  // 雜訊旗標：測試用 NOISE=0（_debug.setNoise(false)）關閉 PNOISE；不存檔。
  let NOISE = true;
  // SPEC-SEASON 鉤子（SPEC-01 §9 E17），預設全中性；本包不填值。taxMult 也供 AC-A4「Inc 設 0」測試使用。
  // DEV-DYN（SPEC-DYN 11、16 節第 4 條）：補 O*、B* 的目標偏移與獸潮間隔倍率，與 pTargetOffset、taxMult 同一套（預設中性）。
  // 動態地點自己的偏移與一次性變動（pulse）不寫進這裡，由 DYN.off／DYN.takePulse 另外加（測試設的 HOOKS 不會被蓋掉）。
  const HOOKS = { pTargetOffset: {}, taxMult: {}, oTargetOffset: {}, bTargetOffset: 0, tideGapMult: 1 };
  // 本次 newDay 中玩家擊退獸潮的鎮（只給 whyCode 判斷，不存檔）；擊退對 P／O 的加成屬 §5.4（DEV-04），本包維持 0。
  let repelToday = null;
  function newTown(tid) {
    const st = D.WORLD.START[tid];
    return { P: st.P, T: st.T, O: st.O, Gnom: st.Gnom, Geff: st.Gnom, F: 0, Lpat: 0, debt: 0, rescueCd: 0, taxCut: 0, brief: {},
      // 假設：acc＝上次日結以來直接進出 T 的即時款（交易稅；罰金與賞金實付留給 SPEC-02），給 brief 的「今日」收支用（§7.2）
      acc: { tax: 0, fines: 0, bountyPaid: 0 },
      // 假設：上一次「上繳」日誌的日期（§4.3「日誌最多每 10 天提示一次」需要記住；規格 §3 未列此欄）
      remitLogDay: -99 };
  }
  // 建立本包的世界欄位（新局，或讀到沒有 world.towns 的存檔時）。§5.8–5.10 無人認領：heavyOps、refugee 只放預設值。
  function initTownWorld(st) {
    const W = st.world;
    W.towns = {}; D.WORLD.TOWNS.forEach((tid) => (W.towns[tid] = newTown(tid)));
    W.region = Object.assign({}, D.WORLD.REGION0);
    W.heavyOps = { season: 0, n: 0 };
    W.refugee = Object.assign({}, D.WORLD.REFUGEE0);
    if (st.wanted === undefined) st.wanted = {};
    if (st.hostility === undefined) st.hostility = {};
    if (st.jurisdiction === undefined) st.jurisdiction = null;
    if (st.influence === undefined) st.influence = {};
  }
  function townOf(id) { return S.world.towns ? S.world.towns[id] || null : null; }
  // ================= 路人與巡邏人數（SPEC-01 v0.5 §6，與 v0.4 同；DEV-03） =================
  // Nnamed＝該鎮街上有職位者數（PLACES[tid].street 的人數：灰窯 1、渡陰 1）；Npatrol＝Geff（0–3，每檔 1 名上街）；
  // Nanon＝min(round(P/10), 10 − Nnamed − Npatrol)，同屏活動 NPC ≤ 10。只讀最近一次日結後的 P、Geff，不改任何世界欄位。
  // 假設：round 用 Math.round（.5 進位）；下限夾 0；時段係數依 SPEC-TIME（本包不定，不乘）。
  const CROWD_MAX = 10;
  function crowd(tid) {
    const t = townOf(tid); const PL = D.PLACES[tid];
    if (!t || !PL) return null;
    const named = PL.street.length;
    const pf = D.WORLD.PATROL_FIXED && D.WORLD.PATROL_FIXED[tid], patrol = pf !== undefined ? pf : clamp(t.Geff | 0, 0, 3);   // layout80b (A)：80×96 灰窯夜巡固定人數（js/stage3d_e3_town.js 設）；其他鎮、其他版面照 Geff
    // DEV-WX：壞天氣路人變少（颶風來襲全躲起來；D.WX.CROWD）
    const anon = Math.max(0, Math.round(Math.min(Math.round(t.P / 10), CROWD_MAX - named - patrol) * wxCrowdMult()));
    return { P: t.P, Geff: t.Geff, named, patrol, anon, total: named + patrol + anon };
  }
  function garrisonName(g) { return D.WORLD.GARRISON_NAMES[clamp(g | 0, 0, 3)]; }
  // §4.10 治安修正（給 SPEC-02／03）：用最近一次日結後的 O、Geff
  function sPub(tid) {
    const t = townOf(tid); if (!t) return 1;
    const C = D.WORLD.S_PUB;
    return clamp(C.a + C.kO * t.O + C.kG * t.Geff, C.lo, C.hi) / C.norm;
  }
  // §4.8「套用」列的 R（rollout-plan DEV-02「只乘治安修正」）：路線全官道用 R_road，含野徑用 R_wild
  // DEV-REGION2（F9）：路線的終點在別的大區時，用那一區的鎮與固定匪勢 riskB
  function riskR(wild, edges) {
    const W = S.world, Wd = D.WORLD; if (!W.towns) return 1;
    const st = edges && edges.stops, R = st && st.length && D.regionDef ? D.regionDef(st[st.length - 1]) : null;
    const rt = R && R.riskB !== undefined ? R.towns.filter((t) => W.towns[t]) : null;
    const Obar = rt && rt.length ? rt.reduce((a, t) => a + W.towns[t].O, 0) / rt.length : (W.towns.huiyao.O + W.towns.duyin.O) / 2, B = rt && rt.length ? R.riskB : W.region.B;
    if (wild) return clamp(1 + Wd.R_WILD.kB * (B - Wd.B_REF) - Wd.R_WILD.kO * (Obar - Wd.O_MEAN), Wd.R_WILD.lo, Wd.R_WILD.hi);
    return clamp(1 - Wd.R_ROAD.kO * (Obar - Wd.O_MEAN), Wd.R_ROAD.lo, Wd.R_ROAD.hi);
  }
  // DEV-04（§4.7、§5.3、§5.4）：獸潮日、受創日、擊退當日對 P／O 的日結變動（之後才套 ±3 上限）
  function tideDelta(tid, day) {
    const Wd = D.WORLD; let p = 0, o = 0;
    if (inTide(tid, day)) { p += Wd.TIDE_DAY.p; o += Wd.TIDE_DAY.o; }
    if (townHurt(tid)) { p += Wd.HURT_DAY.p; o += Wd.HURT_DAY.o; }
    if (repelToday === tid) { p += Wd.REPEL.p; o += Wd.REPEL.o; }
    return { p, o };
  }
  function tideTarget(day) {
    const towns = D.TIDE.towns, Wd = D.WORLD;
    const w = towns.map((tid) => { const t = townOf(tid); return t ? 1 + Math.max(0, t.O - Wd.TIDE_W_O) / Wd.TIDE_W_SPAN : 1; });
    let u = wrnd('tide-town', day, 0) * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < towns.length; i++) { u -= w[i]; if (u < 0) return towns[i]; }
    return towns[towns.length - 1];
  }
  function inTide(tid, day) { const td = S.world.tide; return !!(td && td.town === tid && day >= td.start && day <= td.end); }
  // §5 第 2 步：每鎮依序 5.1 稅 → 5.2 軍費與實際駐軍 → 5.3 目標與更新 → 5.5 上繳；全部用「昨日結束時」的 P、O、B（同步更新）
  function townTick(day) {
    const W = S.world, Wd = D.WORLD; if (!W.towns) return;
    const snap = {}; Wd.TOWNS.forEach((tid) => (snap[tid] = { P: W.towns[tid].P, O: W.towns[tid].O }));
    const B0 = W.region.B;
    Wd.TOWNS.forEach((tid) => {
      const t = W.towns[tid], y = snap[tid], bs = Wd.BASE[tid], RB = D.regionDef ? D.regionDef(tid).riskB : undefined, B = RB === undefined ? B0 : RB; // DEV-REGION2：別的大區用固定匪勢
      const prevBrief = t.brief || {};
      // 5.1 稅（用目前 taxCut 算 Inc，之後才遞減計數器）
      const wxT = wxTownAdj(tid, day); // DEV-WX：颶風來襲與過後、大雨大雪天（SPEC-WX 3.1、第 5 節；幅度保守）
      const DO = DYN ? DYN.off(tid) : null; // DEV-DYN 8.1：動態偏移（上次 dynTick 算好的快取，已含總上限）
      const mult = (HOOKS.taxMult[tid] === undefined ? 1 : HOOKS.taxMult[tid]) * wxT.taxMult * (DO ? DO.tax : 1);
      const incFull = Wd.K_TAX[tid] * y.P * (Wd.TAX_O0 + Wd.TAX_O1 * y.O) * mult;
      const cut = t.taxCut > 0;
      const Inc = incFull * (cut ? Wd.TAX_CUT_MULT : 1);
      t.T += Inc;
      // 5.2 軍費與實際駐軍
      t.rescueCd = Math.max(t.rescueCd - 1, 0); t.taxCut = Math.max(t.taxCut - 1, 0);
      const need = Wd.UPKEEP[t.Gnom]; let paid = 0, debtToday = false, aidToday = false, rescueAmt = 0, d = 0;
      if (t.T >= need) {
        t.T -= need; paid = need; t.Geff = t.Gnom; t.debt = 0;
        d = Wd.UPKEEP[Math.min(t.Gnom + 1, 3)] - need;
        if (t.Gnom < 3 && t.F >= d) { t.F -= d; t.Geff = t.Gnom + 1; aidToday = true; }
      } else {
        t.Geff = Math.max(t.Gnom - 1, 0);
        paid = Math.min(t.T, Wd.UPKEEP[t.Geff]); t.T -= paid;
        t.debt += 1; debtToday = true; // F 不動（E2）
      }
      if (t.debt >= Wd.RESCUE_DEBT && t.rescueCd === 0) {
        rescueAmt = Wd.RESCUE_UPKEEP_DAYS * Wd.UPKEEP[t.Gnom];
        t.T += rescueAmt; t.debt = 0; t.taxCut = Wd.RESCUE_TAX_CUT; t.rescueCd = Wd.RESCUE_CD;
      }
      // 5.3 繁榮與治安（獸潮項 tideDelta 待 DEV-04；販人回饋 −0.2×soldToday 屬 §5.10，無人認領，恆 0）
      const Pcap = Wd.P_CAP;
      const Pstar = bs.P_base + Wd.P_OF_O * (y.O - bs.O_base) + (HOOKS.pTargetOffset[tid] || 0) + wxT.pOff + (DO ? DO.P : 0);
      const Ostar = bs.O_base + Wd.O_OF_P * (y.P - bs.P_base) - Wd.O_OF_B * (B - Wd.B_REF) + Wd.O_PER_G * (t.Geff - bs.G0) + Wd.PATROL[t.Lpat] + (HOOKS.oTargetOffset[tid] || 0) + (DO ? DO.O : 0);
      const td = tideDelta(tid, day);
      let eps = 0;
      if (NOISE) { const u = wrnd('pnoise-' + tid, day, 0); eps = (u < 1 / 3 ? -1 : u < 2 / 3 ? 0 : 1) * Wd.PNOISE; }
      const pu = DYN ? DYN.takePulse(tid) : null; // DEV-DYN 8.2：一次性變動加在 ±3 上限之前（每鎮每日已封頂 ±2）
      let dP = Wd.K_REG * (Pstar - y.P) + eps + td.p + (pu ? pu.P : 0);
      let dO = Wd.K_REG * (Ostar - y.O) + td.o + (pu ? pu.O : 0);
      dP = clamp(dP, -Wd.DAY_CAP, Wd.DAY_CAP); dO = clamp(dO, -Wd.DAY_CAP, Wd.DAY_CAP);
      if (dP > 0 && y.P > Wd.P_HIGH) dP *= Wd.P_HIGH_MULT;
      t.P = r2(clamp(y.P + dP, Wd.P_MIN, Pcap)); t.O = r2(clamp(y.O + dO, 0, 100));
      // 5.5 財庫上繳
      const TCAP = Wd.T_CAP_DAYS * need; let overflow = 0;
      if (t.T > TCAP) {
        overflow = t.T - TCAP; t.T = TCAP;
        if (day - t.remitLogDay >= Wd.REMIT_LOG_GAP) { t.remitLogDay = day; log(D.NODES[tid].name + '財庫滿了，多出的 ' + Math.round(overflow) + ' 兩上繳鎮西將軍府。'); }
      }
      t.T = r2(Math.max(0, t.T)); t.F = r2(t.F);
      if (debtToday) log(D.NODES[tid].name + '欠餉，駐軍降一檔。', 'bad');
      if (rescueAmt) log(D.NODES[tid].name + '求援：撥銀 ' + rescueAmt + ' 兩，往後 ' + Wd.RESCUE_TAX_CUT + ' 天稅收抽成。', 'bad');
      // §7 brief（每次日結覆寫；UI 只讀不算，畫面屬 DEV-05）
      const a = t.acc;
      const inSum = Inc + a.tax + a.fines + rescueAmt, outSum = paid + a.bountyPaid + overflow;
      const tIn = Math.round(inSum), tOut = Math.round(outSum);
      const realdP = r2(t.P - y.P), realdO = r2(t.O - y.O);
      const trend = Math.abs(realdP) < Wd.TREND_EPS ? 'flat' : realdP > 0 ? 'up' : 'down';
      const aidDaysLeft = aidToday ? 1 + Math.floor(t.F / d) : 0;
      let whyCode = null;
      if (trend !== 'flat') {
        const sgn = trend === 'up' ? 1 : -1;
        const pdO = prevBrief.dO || 0;
        const R = W.refugee || {};
        const rules = [
          [inTide(tid, day), -1, 'WHY_TIDE'], [townHurt(tid), -1, 'WHY_HURT'], [repelToday === tid, 1, 'WHY_REPEL'],
          [debtToday, -1, 'WHY_DEBT'], [B >= Wd.WHY_BANDIT_B, -1, 'WHY_BANDIT'], [tid === 'duyin' && (R.soldYday || 0) > 0, -1, 'WHY_RENLU'],
          [aidToday, 1, 'WHY_AID'], [pdO >= 1, 1, 'WHY_ORDER_UP'], [pdO <= -1, -1, 'WHY_ORDER_DOWN'],
        ];
        const hit = rules.find((r) => r[0] && r[1] === sgn);
        whyCode = hit ? hit[2] : (Math.sign(realdP) === Math.sign(Pstar - y.P) ? 'WHY_REVERT' : 'WHY_NONE');
      }
      t.brief = {
        day, dP: realdP, dO: realdO, trend, whyCode, T: t.T, dT: r2(inSum - outSum),
        treasuryIn: tIn, treasuryOut: tOut, treasuryNet: tIn - tOut,
        Inc: r2(Inc), tax: r2(a.tax), fines: r2(a.fines), rescueAmt: r2(rescueAmt), upkeepPaid: r2(paid), bountyPaid: r2(a.bountyPaid), overflow: r2(overflow),
        treasuryTier: debtToday ? 'debt' : need === 0 ? 'ok' : t.T >= TCAP ? 'full' : t.T < Wd.TIGHT_DAYS * need ? 'tight' : 'ok',
        Geff: t.Geff, debtToday, debtDays: t.debt, aidToday, aidDaysLeft, aidFund: t.F,
        rescueToday: rescueAmt > 0, taxCutDays: t.taxCut, taxCutAmt: r2(cut ? incFull - Inc : 0),
      };
      t.acc = { tax: 0, fines: 0, bountyPaid: 0 };
    });
    repelToday = null;
  }
  // ================= 斷路幫與匪勢（SPEC-01 v0.4 §4.8、§5.6、§5.7；DEV-04） =================
  // R 乘項與 0.85 封頂由 DEV-02 的 riskR／travelPreview 負責（16:46 裁決第 6 項），本段只更新它讀的 B 與 O。
  function townSnap() {
    const W = S.world; if (!W.towns) return null;
    const o = {}; D.WORLD.TOWNS.forEach((tid) => (o[tid] = { P: W.towns[tid].P, O: W.towns[tid].O })); return o;
  }
  // §5 第 3 步 regionTick（§5.6）：兩鎮結算完後，用昨日結束值算 B*，B 每日靠攏 10%（±3），人手每 5 天往 crewCap 靠 1
  function regionTick(day, ySnap) {
    const W = S.world, Wd = D.WORLD, R = W.region; if (!W.towns || !R) return;
    const y = ySnap || townSnap();
    const Ob = (y.huiyao.O + y.duyin.O) / 2, Pb = (y.huiyao.P + y.duyin.P) / 2;
    // DEV-DYN：B* 加 HOOKS.bTargetOffset 與動態偏移（clamp 後仍 0–100）；dB 先加 pulse.B 再套 ±3
    const Bstar = clamp(Wd.B_REF - Wd.B_OF_O * (Ob - Wd.O_MEAN) - Wd.B_OF_P * (Pb - Wd.P_MEAN) + Wd.B_HIGH_K * Math.max(0, Ob - Wd.B_HIGH_O) + Wd.B_PER_CREW * (R.crew - Wd.CREW_REF) + (HOOKS.bTargetOffset || 0) + (DYN ? DYN.off().B : 0), 0, 100);
    const pB = DYN ? DYN.takePulse('B') : 0;
    const dB = clamp(Wd.K_REG * (Bstar - R.B) + pB, -Wd.DAY_CAP, Wd.DAY_CAP);
    R.B = r2(clamp(R.B + dB, 0, 100));
    R.crewCtr += 1;
    if (R.crewCtr >= Wd.CREW_PERIOD) {
      R.crewCtr = 0;
      const cap = Ob >= Wd.CREW_CAP_O ? Wd.CREW_CAP[1] : Wd.CREW_CAP[0];
      if (R.crew < cap) R.crew = Math.min(cap, R.crew + 1);
      else if (R.crew > cap) R.crew = R.crew - 1;
    }
    if (R.crew >= 1) R.crewWiped = false;
  }
  // §4.8／§5.7：每殺 1 名劫匪 B −2.5、crew −0.5（下限 0，不受日結 ±3 限制）；crew 由 > 0 降到 0 時「據點被端」一次
  function banditKilled() {
    const R = S.world.region, Wd = D.WORLD; if (!R) return;
    const before = R.crew;
    R.B = r2(Math.max(0, R.B - Wd.KILL_B));
    R.crew = r2(Math.max(0, R.crew - Wd.KILL_CREW));
    if (before > 0 && R.crew <= 0 && !R.crewWiped) {
      R.crewWiped = true; addRep('dawn', Wd.WIPE_REP);
      log('斷路幫的據點被端了。破曉軍團聲望 +' + Wd.WIPE_REP + '。', 'good');
      if (LAW) LAW.act('clear_camp', { seen: true }); // SPEC-02 3.2：剿匪（清空匪巢）＝中善
      gameEvent('bandit.wiped', {}); // DEV-DARK-a：落款追查（js/dark.js）
    }
  }
  // §4.6／§5.7 資助巡邏：在委託板建築（灰窯鎮衙、渡陰破曉募兵處）捐 N 兩進 F（Fcap 500，超過只收到上限）；
  // 破曉聲望 +N/100，每日合計 ≤ 3。加派一檔在日結（DEV-02 §5.2）生效。投資巡邏所（Lpat）不在第一批，只留欄位。
  function aidInfo() {
    const t = S.scene === 'town' ? townOf(S.loc) : null; if (!t || !inBld('board')) return null;
    const Wd = D.WORLD; const day = dayOf(S.t); const ar = S.world.aidRep && S.world.aidRep.day === day ? S.world.aidRep.n : 0;
    const d = Wd.UPKEEP[Math.min(t.Gnom + 1, 3)] - Wd.UPKEEP[t.Gnom];
    return { town: S.loc, F: t.F, Fcap: Wd.F_CAP, room: Math.max(0, Wd.F_CAP - t.F), step: d, days: d > 0 ? Math.floor(t.F / d) : 0,
      Gnom: t.Gnom, Geff: t.Geff, can: t.Gnom < 3, repToday: r2(ar), repLeft: r2(Math.max(0, Wd.AID_REP_DAY - ar)), units: Wd.AID_UNITS };
  }
  function aidPatrol(n) {
    n = n | 0; const a = aidInfo(); if (!a || S.combat || S.dead) return;
    if (!D.WORLD.AID_UNITS.includes(n)) return;
    if (!a.can) { log('這裡的駐軍已是最高一檔，資助收不下。', 'bad'); return emit(); } // E3
    const take = Math.min(n, a.room);
    if (take <= 0) { log('指定軍費已滿（' + a.Fcap + ' 兩），先等它用掉一些。', 'bad'); return emit(); }
    if (S.silver < take) { log('銀兩不足。', 'bad'); return emit(); }
    const t = townOf(S.loc); const day = dayOf(S.t);
    S.silver -= take; t.F = r2(t.F + take);
    if (!S.world.aidRep || S.world.aidRep.day !== day) S.world.aidRep = { day, n: 0 };
    const rep = Math.min(take * D.WORLD.AID_REP_PER, Math.max(0, D.WORLD.AID_REP_DAY - S.world.aidRep.n));
    S.world.aidRep.n = r2(S.world.aidRep.n + rep);
    if (rep > 0) addRep('dawn', rep);
    const days = Math.floor(t.F / a.step);
    log('資助' + D.NODES[S.loc].name + '巡邏 ' + take + ' 兩' + (take < n ? '（軍費已到上限，只收 ' + take + ' 兩）' : '') + '。指定軍費 ' + Math.round(t.F) + ' 兩，約可加派一檔 ' + days + ' 天，從下次日結起。' + (rep > 0 ? '破曉軍團聲望 +' + rep + '。' : ''), 'good');
    commit();
  }
  // 交易稅（§4.3、§5.7，Q1 乙）：只在賣出時扣，floor(得銀 × 5%) 進該鎮 T；買價與 sellPrice 顯示值不變
  function tradeTax(got, peek) { // UIC-T1：peek＝只算不記（買賣視窗預覽）
    const t = townOf(S.loc); if (!t) return 0; // 假設：只有兩鎮（灰窯、渡陰）課稅；破曉營等非鎮地點不課
    const x = Math.floor(got * D.WORLD.TRADE_TAX);
    if (x > 0 && !peek) { t.T = r2(t.T + x); t.acc.tax += x; }
    return x;
  }
  // ================= 城況簡報（DEV-05；SPEC-01 §7） =================
  // 只讀 brief 與日結後的 P、O、B，照 §7.1 門檻（D.TEXT.city）對成檔名；不重算任何稅、收支、趨勢或主因。
  // 待裁：§7.6 brief 沒有 P、O、B 欄位，§7.1 卻要顯示繁榮／治安／匪勢的檔名與數字；本包讀 towns[tid].P／O 與 region.B
  // （UI-02 README §3 的資料來源欄同此），它們只在日結時更新，與同次 brief 一致。
  function tierIdx(tab, v) { const i = tab.findIndex((r) => v < r[0]); return i < 0 ? tab.length - 1 : i; }
  function cityView(tid) {
    const t = townOf(tid || S.loc); if (!t) return null;
    const C = D.TEXT.city, b = t.brief || {}, has = b.day !== undefined, B = S.world.region.B;
    const pi = tierIdx(C.prosperity, t.P), oi = tierIdx(C.order, t.O), bi = tierIdx(C.bandit, B);
    return {
      tid: tid || S.loc, has, brief: b,
      P: Math.round(t.P), O: Math.round(t.O), B: Math.round(B),
      pIdx: pi, pName: C.prosperity[pi][1], oIdx: oi, oName: C.order[oi][1], bIdx: bi, bName: C.bandit[bi][1],
      // 第一次日結前 brief 為空：駐軍檔讀起手的 Geff（＝Gnom），其餘收支不顯示
      gName: garrisonName(has ? b.Geff : t.Geff),
      danger: briefDanger(tid || S.loc), // 出城路險：即時算（不讀 brief）
    };
  }
  // 委託單風險塊（UI-02 wording-map §2）：險級＝questTier（接單後固定在 q.tier）；罰則：送貨押金、一般單撕榜、長期單撕榜＋聲望 −1
  function questRisk(q) {
    const lv = q.tier || questTier(q);
    const fail = q.kind === 'deliver' ? 'deposit' : q.due ? 'deadline' : longDays(q) ? 'long' : null;
    return { level: lv, high: lv === '高' || lv === '極高', fail };
  }
  function tideInfo() {
    const td = S.world.tide; if (!td || !tideOn()) return null;
    return { town: td.town, kills: td.kills, need: td.need, left: td.end - dayOf(S.t) + 1 };
  }

  // ================= 探查：每個地點固定幾樣發現，依序找到 =================
  function exploreInfo(id) { id = id || S.loc; return { found: S.found[id] || 0, total: (D.EXPLORE[id] || []).length }; }
  // DEV-ROUTE：再接上行會的門路採集點與臨時礦脈（ROUTE.extraPoints）
  function extraPoints(id) { return (D.EXPLORE[id] || []).slice(0, S.found[id] || 0).filter((e) => e.kind === 'point').map((e) => e.point).concat(ROUTE ? ROUTE.extraPoints(id) : [], WILD() ? WILD().extraPoints(id) : []); } // DEV-WILD-a：路邊、本事才看得到的點
  // DEV-CRAFT：加上只在特定季節、天候、時段才有的採集點（SPEC-CRAFT 2.3）；可採次數存在當日的 nodeState。DEV-WX 的天象採集點（wxPoints）併在基本點裡。
  function wildPoints(id) {
    const base = D.WILDS[id].points.concat(extraPoints(id), wxPoints(id)), sp = S ? spawnPoints(id) : [];
    if (sp.length) { const ns = nodeState(id); sp.forEach((p) => { if (ns.pts[p.id] === undefined) ns.pts[p.id] = p.max; }); }
    return base.concat(sp);
  }
  function localBeast(id) {
    // DEV-WX 3.5：紅霧潮來襲時，西側地點的夜警與遇險有機率換成紅霧妖（只在那時候擲 S.rng）
    if (D.WX.REDMIST.WEST.includes(id) && evStrike('redmist') && rnd() < D.WX.REDMIST.WRAITH_P) return 'wraith';
    if (D.DUNGEONS[id]) return D.DUNGEONS[id].floors[0][0];
    const W = D.WILDS[id]; const t = W && W.points.filter((x) => x.kind === 'track' && D.ENEMIES[x.enemy].beast && (!SEASON || SEASON.capOf(x, id, S.t) > 0)); // DEV-SEASON：只抽當季有跡的（冬天沒有山豬）
    return t && t.length ? pick(t).enemy : 'wolf';
  }
  function exploreChance(id) {
    id = id || S.loc; const n = S.found[id] || 0;
    if (n >= (D.EXPLORE[id] || []).length) return clamp(0.1 + (attrVal('ling') - 10) * 0.01, 0.05, 0.2);
    return clamp(0.55 + (attrVal('ling') - 10) * 0.04 + profLv('tanyou') * 0.006 - n * 0.08, 0.15, 0.95);
  }
  function explore() {
    if (S.combat || S.dead || S.scene === 'origin' || S.scene === 'naming' || S.scene === 'event' || S.scene === 'loot') return;
    const id = S.loc; const list = D.EXPLORE[id] || []; const n = S.found[id] || 0;
    const hours = perk('tanyou', 50) ? 0.5 : 1;
    const p = exploreChance(id);
    passTime(hours, { fat: 3 * hours }); if (S.dead) return commit();
    gainProf('tanyou', 7, n * 15);
    if (DYN && DYN.seek(id)) return commit(); // DEV-DYN 6.2／AC-DYN-14：動態點先判；判中則本次不推進 EXPLORE 清單
    if (n >= list.length || rnd() >= p) {
      log('探查' + D.NODES[id].name + '：' + pick(LORE().MISS));
      if (D.NODES[id].kind !== 'town' && !perk('tanyou', 25) && rnd() < 0.15) {
        const en = localBeast(id);
        log('動靜太大，驚動了' + D.ENEMIES[en].name + '。', 'bad');
        startCombat([en], { type: 'wild', node: id });
      }
      return commit();
    }
    const e = list[n]; S.found[id] = n + 1; S.stats.finds++;
    const T = LORE().EXPLORE[e.id] || { title: '有所發現', text: '' };
    const ev = { id: 'explore', dest: id, result: null, dyn: { title: '探查・' + T.title, text: T.text, opts: [] } };
    log('探查' + D.NODES[id].name + '：發現「' + T.title + '」', 'good');
    if (e.kind === 'fight') {
      log(T.text);
      startCombat(e.enemy, { type: 'wild', node: id, bonus: e.items || [] });
      return commit();
    }
    if (e.kind === 'lore') { addCodex(e.codex, '探查'); const L = LORE().CODEX[e.codex]; ev.result = '記入見聞錄：' + (L ? L.title : e.codex); }
    else if (e.kind === 'cache') {
      const names = [];
      (e.items || []).forEach(([k, c]) => { addItem({ k, n: c }); names.push(D.ITEMS[k].name + ' ×' + c); });
      if (e.eq) { const it = lootEq(e.eq); addItem(it); names.push(itemName(it)); }
      if (e.silver) { S.silver += e.silver; S.stats.maxSilver = Math.max(S.stats.maxSilver, S.silver); names.unshift('銀兩 +' + e.silver); }
      ev.result = '到手：' + names.join('、');
    } else if (e.kind === 'point') {
      if (S.nodes[id]) S.nodes[id].pts[e.point.id] = e.point.max;
      ev.result = '這裡從此多了一處「' + e.point.label + '」。';
    } else if (e.kind === 'node') {
      S.known[e.node] = true;
      ev.result = '地圖上多了一個地方：' + D.NODES[e.node].name + '。';
    }
    log(ev.result, 'good');
    TM.emit('explore.find', { node: id, what: e.kind === 'lore' ? 'codex' : e.kind }); // DEV-GUIDE-c（SPEC-GUIDE 4.3）：只發事件
    S.event = ev; S.scene = 'event'; S.townTab = null; S.say = null; S.street = null; S.trade = null;
    commit();
  }

  // ================= 製藥（SPEC-CAMP 第 2 節的藥爐；DEV-CRAFT 起改由 js/craft.js 的合成引擎算） =================
  // 存檔欄位（缺欄位的舊存檔讀檔時以預設補，不升 SCHEMA）：
  //   S.recipes   已會的藥方 id（開局＝凡方 4 張；資料在 SHL_CRAFT_DATA.SKILLS.yao.recipes）
  //   S.furnace   { slots: [ {k, q?, n} | null ×5 ], lead, method }：投料只是「預定」，東西仍在行囊裡，煉下去才扣
  //   S.crafts    { yao: { know 發現的性, made 做過的成品, learned 悟出的圖譜, broken 炸壞的爐, blasts, tastes, n } }
  //   S.wardUntil 祛瘴丸（與化毒的藥）藥力到這個時刻（分鐘）為止
  //   S.medfx     藥的持續效果 [{ k: maxhp／rest／calm／regenH／regenR, v, left?, until? }]
  const YAO = 'yao';
  function campFields(st) {
    if (typeof st.wardUntil !== 'number') st.wardUntil = 0;
    if (!Array.isArray(st.medfx)) st.medfx = [];
    if (st.prof) D.PROFS.forEach((p) => { if (!st.prof[p.id]) st.prof[p.id] = { lv: 0, xp: 0 }; }); // DEV-CRAFT2：新熟練度（打造）缺欄位以 0 補
    const keep = S; S = st; CR.skills().forEach((sk) => CR.fields(sk)); S = keep;
  }
  // 引擎的 host 介面：引擎只透過這裡碰遊戲狀態（js/craft.js 不直接用 SHL）
  let crForce = null; // 測試用：強制合成的擲骰（_debug.craftForce）；不存檔
  CR.bind({
    S: () => S, rnd, log, emit, commit, passTime, gainProf, profLv, perk, fx: (o) => fx(o),
    count: countItem, countMat, removeMat, remove: removeItem, addItem, day: () => dayOf(S.t),
    // DEV-CRAFT2：各技能自己的爐數（煉藥的種子不變）。DEV-HEAL：煉壞的擲骰經過修正器 craft.ruinMul（懸壺社社徒在藥鋪的藥爐煉壞機率減半）：u ÷ m < p 等於 u < p × m；沒掛修正器時與現況相同
    crnd: (tag, i, sk) => { const k = sk || YAO; const r = CR.rec(k); const u = wrnd((k !== YAO ? k + ':' : 'craft:') + tag, r.n, i + 17 * (S.stats.crafts || 0)); if (tag !== 'ruin' || !TM.hasMods('craft.ruinMul')) return u; const m = TM.modMul('craft.ruinMul', { sk: k, scene: S.scene, bid: S.townTab, B: bld() }); return m > 0 ? u / m : u; },
    newEq: (base, rarity) => newEq(base, rarity), ri: (a, b) => ri(a, b),
    force: () => crForce,
    hurt: (n, cause) => { S.hp -= n; if (S.hp <= 0) { S.stats.cause = cause; checkDeath(cause); } },
    corrupt: (n) => addCorrupt(n),
    pay: (n) => pay(n),
    shopShut: () => shopShut(),
    open: () => { if (S.overlay !== 'furnace') S.overlay = 'furnace'; },
    freeLead: (kind) => kind === 'water' && hasWater(),
    facts: () => { const B = bld(); return { scene: S.scene, bld: B && B.place === S.loc ? B : null, bid: S.townTab, open: !!(B && isOpen(S.townTab)), fire: !!S.fire }; },
    mats: (sk) => { const out = []; S.pack.forEach((it) => { if (it && it.k !== 'eq' && !it.m && CR.isMat(sk, it.k)) { const q = it.q || 'white'; const o = out.find((x) => x.k === it.k && x.q === q); if (o) o.n += it.n; else out.push({ k: it.k, q, n: it.n }); } }); return out; },
  });
  // 水（3.3）：城鎮設施一律有；野外看地點的 water 欄（沒標的當作沒有），或身上帶水囊
  function hasWater() {
    if (S.scene === 'town') return true;
    const W = D.WILDS[S.loc];
    return !!(W && W.water) || countItem('waterskin') > 0;
  }
  // 舊介面（DEV-CAMP）全部轉給引擎；行為照 SPEC-CRAFT
  function stoveInfo() { const st = CR.station(YAO); return { ok: st.ok, src: st.src, name: st.src === 'pack' ? st.sname : st.name, sname: st.sname || st.name, why: st.why, slots: st.slots, cap: st.cap, grade: st.grade, broken: !!st.broken }; }
  function furnaceInfo() { const f = CR.info(YAO); f.stove = stoveInfo(); return f; }
  function furnaceAdd(k, n, slot, q) { return CR.add(YAO, k, n, slot, q); }
  function furnaceTake(i) { return CR.take(YAO, i); }
  function furnaceClear() { return CR.clear(YAO); }
  function furnaceFill(rid) { return CR.fill(YAO, rid); }
  function furnaceBrew() { return CR.brew(YAO); }
  function furnaceLead(id) { return CR.setLead(YAO, id); }
  function furnaceMethod(id) { return CR.setMethod(YAO, id); }
  function furnaceTaste(k, q) { return CR.taste(YAO, k, q); }
  function furnaceRepair(key) { return CR.repair(YAO, key); }
  function furnaceTeach() { return CR.teach(YAO); }
  // 藥爐浮層能不能開：能用，或炸壞了（打開才看得到「修」）
  function furnaceOpenable() { const st = stoveInfo(); return st.ok || st.broken; }
  function openFurnace() { const st = stoveInfo(); if (!furnaceOpenable()) { log(st.why + '。', 'bad'); return emit(); } S.overlay = 'furnace'; emit(); }
  function medRecipes() { return CR.K(YAO).recipes; }
  // 已會的方子：烹食（一律會）＋已學的藥方（藥方標 kind: 'med'，給舊介面）
  function knownRecipes() { return D.RECIPES.filter((r) => r.kind === 'cook').concat(medRecipes().filter((r) => S.recipes.includes(r.id)).map((r) => Object.assign({ kind: 'med' }, r))); }
  function isHerb(k) { return CR.isMat(YAO, k); }
  function herbsInPack() {
    const out = [], sl = CR.sess(YAO).slots;
    S.pack.forEach((it) => { if (it && it.k !== 'eq' && !it.m && isHerb(it.k)) { const q = it.q || 'white'; const o = out.find((x) => x.k === it.k && x.q === q); if (o) o.n += it.n; else out.push({ k: it.k, q, n: it.n }); } });
    out.forEach((x) => { x.used = sl.reduce((a, y) => a + (y && y.k === x.k && (y.q || 'white') === x.q ? y.n : 0), 0); });
    return out;
  }
  function recipeLack(R) { return CR.lack(YAO, R); }
  function canCraftHere(R) {
    if (R.kind === 'cook') return S.scene === 'wild' && !!S.fire;
    return stoveInfo().ok && S.recipes.includes(R.id);
  }
  // 舊介面：craft(rid)。藥方＝點方子自動填料再煉；烹食＝只要營火（SPEC-CAMP 4.4，現況不變）
  function craft(rid) {
    const C = D.RECIPES.find((r) => r.id === rid && r.kind === 'cook');
    if (S.dead) return;
    if (C) return cook(C);
    const R = CR.recipe(YAO, rid);
    if (!R) return;
    if (!S.recipes.includes(rid)) { log('還不會「' + R.name + '」這個方子。', 'bad'); return emit(); }
    const st = stoveInfo();
    if (!st.ok) { if (st.src === 'bld' && !st.broken && shopShut()) return; log(st.why + '。', 'bad'); return emit(); }
    if (!furnaceFill(rid)) return;
    furnaceBrew();
  }

  // ================= DEV-CRAFT2 食物增益（SPEC-CRAFT-2 1.2、1.6） =================
  // 存在 S.medfx（與藥的持續效果同一張表，缺欄位的舊存檔已以 [] 補）：{ k, v, until }
  //   f_warm 暖：寒意累積每小時 −v（只在外面）｜f_cool 涼：熱旱白天疲累累積 −v%｜f_regen 補：每小時回 v 生命
  //   f_fresh 鮮：下一次露宿疲累回復 +v%（睡了就用掉；最多留一天）｜f_greasy 膩：腳程 −v%
  //   f_naiji 耐飢：飽食消耗 ×v｜f_gut 暖胃：寒意警示階段的懲罰減半
  // 同類增益不疊加，取強的（一樣強就延長到比較晚的那個）
  function fBuff(k, v, mins) {
    if (!S.medfx) S.medfx = [];
    const cur = S.medfx.find((x) => x.k === k && (x.until === undefined || x.until > S.t));
    if (cur && cur.v > v) return false;
    const until = Math.max(S.t + mins, cur && cur.v === v ? cur.until : 0);
    S.medfx = S.medfx.filter((x) => x.k !== k); S.medfx.push({ k, v, until }); return true;
  }
  function fAt(k, t) { if (!S || !S.medfx) return 0; let v = 0; S.medfx.forEach((x) => { if (x.k === k && x.until > (t === undefined ? S.t : t)) v = Math.max(v, x.v); }); return v; }
  // 目前身上的食物增益（右欄、測試用）
  function foodBuffs() { return (S.medfx || []).filter((x) => /^f_/.test(x.k) && x.until > S.t).map((x) => ({ k: x.k, v: x.v, left: x.until - S.t })); }
  function foodUse(u, U, nm) {
    if (!U.sk || !CR.K(U.sk).buffKeys || (MG() && MG().tasteless())) return; // DEV-MAGIC-d：失味，食物的增益不發作
    const T = CR.K(U.sk), AN = T.affixN, A = (id) => U.aff.includes(id), mins = u.mins || 120, got = [];
    if (u.bw && fBuff('f_warm', u.bw, mins)) got.push('身子暖起來了');
    if (u.bc && fBuff('f_cool', u.bc, mins)) got.push('一陣清涼');
    if (u.br && fBuff('f_regen', u.br, mins)) got.push('氣血慢慢補上來');
    if (u.bx && fBuff('f_fresh', u.bx, 1440)) got.push('今晚會睡得好');
    if (u.bn && fBuff('f_greasy', u.bn, mins)) log(nm + '太膩，腳步沉了些（腳程 −' + u.bn + '%）。', 'bad');
    if (A('naiji') && fBuff('f_naiji', AN.naijiMul, AN.naijiMins)) got.push('耐飢');
    if (A('nuanwei') && fBuff('f_gut', 1, mins)) got.push('暖胃');
    if (A('xingshen')) { S.fat = clamp(S.fat + AN.xingshen, 0, 100); got.push('醒神，疲累 ' + AN.xingshen); }
    if (A('xiajiu') && inBld('inn')) { S.fDrink = { loc: S.loc, day: dayOf(S.t) }; got.push('下酒：今天打聽傳聞半價'); }
    if (got.length) log(got.join('；') + '。', 'good');
  }
  TM.mod('coldGainAdd', (c) => (c.exposure === 'outdoor' && S ? -fAt('f_warm', c.t) : 0));
  TM.mod('fatMult', (c) => { const v = S ? fAt('f_cool', c.t) : 0; return v && droughtDay(c) ? Math.max(0.5, 1 - v / 100) : 1; });
  TM.mod('foodMult', (c) => (S && fAt('f_naiji', c.t)) || 1);
  TM.on('time.slice', (e) => { const v = fAt('f_regen', e.t0); if (v && S.hp > 0) S.hp = Math.min(maxHp(), S.hp + (v * (e.t1 - e.t0)) / 60); });
  // 烹食、打造的面板（浮層 id 看技能表的 overlay 欄）
  function craftSkOf(o) { return o ? CR.skills().find((sk) => CR.K(sk).overlay === o) || null : null; }
  function openCraft(sk) {
    const T = CR.K(sk); if (!T || !T.overlay) return;
    if (!CR.stationsHere(sk).length) { log(T.S.noStation + '。', 'bad'); return emit(); }
    S.overlay = T.overlay; emit();
  }

  // ================= DEV-CRAFT2 打造的異效（SPEC-CRAFT-2 2.6） =================
  // 煞達到 4 的兵甲多一條異效：吸血（命中回復傷害的 v%）、震懾（命中 v% 使敵失衡）；穿著時每日侵蝕 +1
  function oddSum(id) { return allEquipped().reduce((a, eq) => a + (eq.odd && eq.odd.id === id ? eq.odd.v : 0), 0); }
  function oddHit(e, d) {
    const xx = oddSum('x_xixue'); if (xx && S.hp > 0) { const h = Math.max(1, Math.round((d * xx) / 100)); S.hp = Math.min(maxHp(), S.hp + h); log('煞氣回流，生命 +' + h + '。', 'good'); }
    const zh = oddSum('x_zhen'); if (zh && !(e.stag > 0) && rnd() < zh / 100) { e.stag = 1; e.charged = false; log(e.name + '被震住了。', 'good'); fx({ t: 'e_text', i: e.idx, text: '震懾' }); }
  }
  TM.on('time.newDay', () => { if (!S || S.dead) return; const n = allEquipped().filter((eq) => eq.sha).length; if (n) { log('身上帶煞的兵甲又吸了一夜的氣。', 'bad'); addCorrupt(n); } });

  // ---------- 成品的效果（useItem、戰鬥行動列共用） ----------
  // 舊物品（沒有 m）照 ITEMS 的 use；油＝塗刃
  function useOf(it) {
    const I = D.ITEMS[it.k];
    if (it.m) {
      const T = CR.K(it.m.sk), F = T.forms[it.m.form] || {};
      return { use: it.m.use || {}, hit: it.m.hit || {}, mode: it.m.mode, aff: it.m.aff || [], uq: it.m.uq, combat: !!F.combat, AN: T.affixN, sk: it.m.sk };
    }
    const u = I.use || {};
    return { use: u, hit: u.oil ? { poison: 0.5, poisonTurns: 3 } : {}, mode: u.oil ? 'coat' : 'drink', aff: [], uq: null, combat: !!(u.hp || u.fat || u.oil || u.cure || u.unbleed), AN: CR.K(YAO).affixN, sk: null };
  }
  // 戰鬥中能不能用、要不要停用（給行動列）
  function combatUsable(it) {
    if (!it || it.k === 'eq' || D.ITEMS[it.k].type !== 'use') return false;
    const U = useOf(it), u = U.use;
    if (u.spell) return !!(MG() && MG().fuCombat(u)); // DEV-MAGIC-c：符紙（定魄、護身）
    if (!U.combat || u.sleep || u.hp < 0) return false;
    if (U.mode === 'coat' || U.mode === 'throw') return true;
    return !!(u.hp || u.fat || u.cure || u.unbleed || u.cold || u.ward);
  }
  function combatDisabled(it) {
    const c = S.combat, U = useOf(it), u = U.use;
    return !!((U.mode === 'coat' && c.oil) || (u.cure && !u.ward && Object.keys(u).every((k) => k === 'cure') && !c.poison));
  }
  // 藥效打在敵人身上（塗刃命中、撒出去）：毒、失衡、昏睡（昏睡＝失衡多回合）
  function medHit(e, h, sure) {
    if (!h || e.hp <= 0) return;
    if (h.poison && (sure || rnd() < h.poison)) { e.poison = Math.max(e.poison, h.poisonTurns || 3); log(e.name + '中毒了。', 'good'); fx({ t: 'e_text', i: e.idx, text: '中毒' }); }
    // 失衡、昏睡不疊加（敵人還沒站穩時不再上）；首領有一半機會穩住（同招式的失衡）
    const boss = D.ENEMIES[e.id].boss;
    if ((h.stag || h.sleep) && e.stag > 0) return;
    if ((h.stag || h.sleep) && boss && !sure && rnd() < 0.5) { log(e.name + '穩住了。'); return; }
    if (h.stag && (sure || rnd() < h.stag)) { e.stag = Math.max(e.stag, h.stagTurns || 1); e.charged = false; log(e.name + '腿一軟，失去平衡。', 'good'); fx({ t: 'e_text', i: e.idx, text: '失衡' }); }
    if (h.sleep && (sure || rnd() < h.sleep)) { e.stag = Math.max(e.stag, h.sleepTurns || 2); e.charged = false; log(e.name + '昏昏沉沉。', 'good'); fx({ t: 'e_text', i: e.idx, text: '昏睡' }); }
  }
  // 塗刃命中時：舊淬毒油（c.oil === true）照舊 50% 中毒 3 回合；合成的油照藥效，無味的第一下必定發作，通靈每下必定發作
  function oilHit(e) {
    const c = S.combat;
    if (c.oil === true) { if (rnd() < 0.5 * wxFxMult('oil')) { e.poison = 3; log(e.name + '中毒了。', 'good'); fx({ t: 'e_text', i: e.idx, text: '中毒' }); } return; }
    const sure = c.oil.sure || (c.oil.first && !c.oil.used);
    c.oil.used = true;
    const wm = wxFxMult('oil'); if (!sure && wm < 1 && rnd() >= wm) return; // DEV-WX：雨天塗刃的藥效打折（只在雨天才多擲一次）
    medHit(e, c.oil, sure);
  }
  // 藥的持續效果
  function medBuff(k, v, left, mins) { S.medfx = (S.medfx || []).filter((x) => x.k !== k || k === 'regenH' || k === 'regenR'); S.medfx.push(mins ? { k, v, until: S.t + mins } : { k, v, left }); }
  function medBuffSum(k) { return ((S && S.medfx) || []).filter((x) => x.k === k && (x.until === undefined || x.until > S.t) && (x.left === undefined || x.left > 0)).reduce((a, x) => a + x.v, 0); }
  // 綿長：每回合（戰鬥）回一次
  function medTickCombat() {
    (S.medfx || []).forEach((x) => { if (x.k === 'regenR' && x.left > 0 && S.hp > 0) { S.hp = Math.min(maxHp(), S.hp + x.v); x.left--; log('藥力化開，生命 +' + x.v, 'good'); fx({ t: 'p_heal', d: x.v, php: S.hp }); } });
    S.medfx = (S.medfx || []).filter((x) => x.left === undefined || x.left > 0);
  }
  // 每個時間切片：綿長（平時每小時回一次；戰鬥裡沒用完的也在戰後照小時發完）、到期的清掉
  TM.on('time.slice', (e) => {
    if (!S || !S.medfx || !S.medfx.length) return;
    S.medfx.forEach((x) => { if ((x.k === 'regenH' || x.k === 'regenR') && x.left > 0 && e.t1 - e.t0 >= 30) { S.hp = Math.min(maxHp(), S.hp + x.v); x.left--; } });
    S.medfx = S.medfx.filter((x) => (x.left === undefined || x.left > 0) && (x.until === undefined || x.until > S.t));
  });
  // 安神：藥力內疲累累積變少（Time.mod fatMult；見回報：規格寫「睡眠回復加成」，切片結算沒有睡眠的接口，先做成這樣）
  TM.mod('fatMult', () => { const v = medBuffSum('rest'); return v ? Math.max(1 - CD.USE.restCap, 1 - v / 100) : 1; });
  // 湯劑會壞（10 題 6 ★）：過了到期日的湯，在換日時變成藥渣
  TM.on('time.newDay', (e) => {
    if (!S) return;
    let n = 0;
    let melt = 0;
    const rot = (arr) => arr.forEach((it, i) => { if (it && it.x && it.x < e.day) { if (D.ITEMS[it.k].melt) { melt += it.n; arr[i] = null; return; } n += it.n; arr[i] = { k: 'dregs', n: it.n }; } }); // DEV-CRAFT2：雪水過季就化了
    rot(S.pack); if (S.ground && S.ground.items) rot(S.ground.items);
    if (n) log(n + ' 份湯藥放壞了，只剩藥渣。', 'bad');
    if (melt) log(melt + ' 份雪水過了季，化掉了。', 'bad');
  });

  // ---------- 採集：條件採集點與材料品級（SPEC-CRAFT 2.2、2.3） ----------
  function rainedYesterday() { return FORCE_WX ? FORCE_WX === 'rain' : TM.weatherBase(S.seed, TM.wdayOf(S.t) - 1) === 'rain'; }
  // 天候加深的接口：window.SHL_TIME.wxSince(kind, t) 回傳距離上次該天象結束過了幾天（沒發生過＝Infinity）；沒有這個函式就當作沒發生過
  function wxSince(kind) { const f = window.SHL_TIME && window.SHL_TIME.wxSince; try { return typeof f === 'function' ? f(kind, S.t) : Infinity; } catch (e) { return Infinity; } }
  function spawnOn(sp, loc) { // loc：DEV-WILD-a 風物冊、地圖問別的地點（天氣照那裡）；省略＝人在的地點
    const w = sp.when || {}, day = dayOf(S.t);
    if (w.season && !w.season.includes(seasonOf(S.t))) return false;
    if (w.phase && !w.phase.includes(phaseOf(S.t))) return false;
    if (w.wx && !w.wx.includes(loc ? TM.weatherHere(S.t, loc) : weatherAt(S.t))) return false;
    if (w.rainYesterday && !rainedYesterday()) return false;
    if (w.chance !== undefined && !(wrnd('spawn:' + sp.id, day, 0) < w.chance)) return false;
    if (w.after && !(wxSince(w.after.kind) <= w.after.days) && !(w.orChance !== undefined && wrnd('spawn:' + sp.id, day, 1) < w.orChance)) return false;
    return true;
  }
  function spawnPoints(id) {
    const all = CD.SPAWNS.filter((sp) => sp.at.includes(id)), pos = CD.SPAWN_POS[id] || [];
    const wx = weatherAt(S.t);
    return all.map((sp, i) => ({ sp, i })).filter((x) => pos[x.i] && spawnOn(x.sp)).map(({ sp, i }) => ({ id: sp.id, kind: 'herb', item: sp.item, max: (sp.wxMax && sp.wxMax[wx]) || sp.max, x: pos[i][0], y: pos[i][1], label: D.ITEMS[sp.item].name, one: true, spawn: true }));
  }
  // 採到的品級：材料的基本品級往上擲（世界擲骰，不吃 S.rng，舊的採集亂數不變）
  function gatherGrade(k, salt, sk) { // sk：DEV-WILD-a 礦石的品級看挖礦（kuang），另一條擲骰；藥材照舊
    const G = CD.GATHER_GRADE, base = D.ITEMS[k].grade || 'white';
    const pBlue = (G.blue + profLv(sk || 'cai') * G.perLv) * (rainedYesterday() ? G.rainMul : 1);
    let pRare = G.rare;
    const sp = G.special[k]; if (sp && wxSince(sp.after) <= sp.days) pRare = sp.rare;
    const u = wrnd((sk ? 'ograde:' : 'grade:') + k, dayOf(S.t), (S.stats.gathers || 0) * 31 + (salt || 0));
    if (base === 'white') return u < pRare ? 'rare' : u < pRare + pBlue ? 'blue' : 'white';
    if (base === 'blue') return u < pBlue / G.highDiv ? 'rare' : 'blue';
    return base;
  }
  function gradeItem(k, n, salt, sk) { const q = gatherGrade(k, salt, sk); return q === 'white' ? { k, n } : { k, n, q }; }
  // 剝皮時低機率（獸膽）
  // list 省略＝煉藥的剝皮副產（獸膽）；DEV-CRAFT2 打造的獸筋、獸血另一張表（CD.FORGE_SKIN），各擲各的
  function skinDrops(list, salt) {
    const out = [];
    (list || CD.SKIN_DROPS).forEach((d, j) => { j += salt || 0; if (wrnd('skin:' + d.item, dayOf(S.t), (S.stats.kills || 0) * 7 + j) < d.p) out.push(gradeItem(d.item, 1, j)); });
    return out;
  }
  // DEV-CRAFT2：烹食改由合成引擎做（js/craft_cook.js 的 SKILLS.peng）；舊介面 craft('r_ra') 照舊只認營火：
  // 自動填生肉 ×1、調味＝無、工法＝烤，成品與時間、疲累、熟練、雙產照現況（烤肉乾糧 食 +35）
  const PENG = 'peng';
  function cook(R) {
    if (!(S.scene === 'wild' && S.fire)) { log('需要先生起營火。', 'bad'); return emit(); }
    if (countItem(R.mat) < R.n) { log('材料不足：' + D.ITEMS[R.mat].name + ' ' + countItem(R.mat) + '/' + R.n, 'bad'); return emit(); }
    if (!CR.fill(PENG, R.id)) return;
    CR.sess(PENG).lead = 'none';
    CR.brew(PENG);
  }


  // ================= 荒野採集 =================
  function gather(kind, pid) {
    if (S.scene !== 'wild' || S.dead) return;
    const W = D.WILDS[S.loc]; const ns = nodeState(S.loc);
    const pts = wildPoints(S.loc);
    let p = pid ? pts.find((x) => x.id === pid) : pts.find((x) => x.kind === kind && !x.pick && ns.pts[x.id] > 0); // DEV-WILD-a：路邊、暗記要點名才撿
    if (!p) { log(kind === 'herb' ? '附近已無藥叢可採。' : kind === 'ore' ? '附近已無礦脈。' : '附近已無獸跡。', 'bad'); return emit(); }
    if (ns.pts[p.id] <= 0) { log(p.label + '已採盡。', 'bad'); return emit(); }
    kind = p.kind;
    if (p.pick && WILD()) return WILD().pick(p);
    if (kind === 'track') return track(p);
    const herb = kind === 'herb', hm = herb || !MG() ? 1 : MG().handMul('kuang'); // DEV-MAGIC-d：手廢了挖礦變慢或做不了
    if (!hm) { MG().handNo('kuang'); return emit(); }
    const hours = herb ? 1 : 2 * hm;
    const fat = gatherFat(kind);
    passTime(hours, { fat });
    if (S.dead) return commit();
    ns.pts[p.id] -= 1;
    gatherYield(p);
    // 偶發：毒蟲遇襲／崩塌
    const A = W.ambush;
    if (A && A.on === kind && rnd() < A.p * (SEASON ? SEASON.ambushMul(A.enemy, S.loc, S.t) : 1) && !(A.enemy && perk('cai', 75))) { // DEV-SEASON：夏毒蟲 ×1.5、冬 ×0.5
      if (A.enemy) { log('驚動了' + D.ENEMIES[A.enemy].name + '！', 'bad'); startCombat([A.enemy], { type: 'wild', node: S.loc }); }
      else if (ROUTE && ROUTE.rockSafe()) log(D.ROUTE_STR.probe.rockSafe); // DEV-ROUTE：窯頭落石不傷（不擲傷害，亂數序列與現況相同）
      else { const d = Math.ceil(ri(5, 9) * (perk('kuang', 25) ? 0.5 : 1)); S.hp -= d; log('坑道落石，生命 −' + d, 'bad'); checkDeath('礦坑崩塌'); }
    }
    commit();
  }
  // 採一個點的收成（份數、品級、熟練、日誌）；荒野與地城的採集點共用（DEV-DUN-c，SPEC-DUN 4b.5）
  function gatherYield(p) {
    const kind = p.kind, herb = kind === 'herb', sk = herb ? 'cai' : 'kuang';
    let n = herb ? (p.one ? 1 : ri(1, 2)) : 1; // DEV-CRAFT：條件採集點一次採 1 份
    const notes = [];
    if (herb && perk('cai', 50) && rnd() < 0.4) { n *= 2; notes.push('雙份'); }
    if (!herb && perk('kuang', 50) && rnd() < 0.35) { n += 1; notes.push('多挖一塊'); }
    if (rnd() < (attrVal('ling') - 10) * 0.02) { n += 1; notes.push('靈覺'); }
    if (rnd() < affixSum('gather') / 100) n += 1;
    const got = herb ? gradeItem(p.item, n) : WILD() && D.ITEM_CLASS[p.item] === 'ore' ? gradeItem(p.item, n, 0, 'kuang') : { k: p.item, n }; // DEV-CRAFT 2.2：藥材有品級（不同品級分開堆疊）；DEV-WILD-a：礦石也有（骨頭、骨粉不算礦）
    if (D.ITEMS[p.item].melt) { delete got.q; got.x = dayOf(S.t) + D.TIME.SEASON_DAYS - TM.dayOfSeason(S.t); } // DEV-CRAFT2：雪水放不過季
    if (got.q) notes.push(D.RARITY[got.q].name);
    let lost = addItem(got);
    if (herb && perk('cai', 25) && rnd() < 0.25) { lost += addItem({ k: 'vine_du', n: 1 }); notes.push('辨出毒藤 ×1'); }
    gainProf(sk, herb ? 6 : 7, D.ITEMS[p.item].dl); S.stats.gathers++;
    TM.emit('gather.done', { loc: S.loc, kind, item: p.item, n, pt: p.id }); // DEV-ROUTE：功績計數（在哪挖到什麼）
    log((herb ? '採得' : '挖得') + D.ITEMS[p.item].name + ' ×' + n + (notes.length ? '（' + notes.join('、') + '）' : '') + (lost ? '，行囊滿，' + lost + ' 份落在地面' : ''));
  }
  function gatherFat(kind) { return (kind === 'herb' ? 4 * (1 - profLv('cai') * 0.004) : 10 * (1 - profLv('kuang') * 0.004) * (countItem('pickaxe') > 0 ? CD.FORGE_N.pickaxeFat : 1)) * (ROUTE ? ROUTE.fatMult(kind) : 1); } // DEV-CRAFT2：帶礦鎬挖礦疲累 −15% // DEV-ROUTE：窯頭挖礦疲累 −20%
  function track(p) {
    const ns = nodeState(S.loc);
    passTime(1, { fat: 3 });
    if (S.dead) return commit();
    ns.pts[p.id] -= 1;
    gainProf('zong', 5, D.ENEMIES[p.enemy].lv);
    log('循著' + p.label + '追蹤，找到了' + D.ENEMIES[p.enemy].name + '。');
    // DEV-CRAFT2：帶捕獸夾就先下夾子（耗 1 個）：野獸第一回合動不了（同伏擊）
    const SL = S.ident && S.ident.x && S.ident.x.shanlie, laid = !!(SL && SL.traps && SL.traps[S.loc] !== undefined); // DEV-FIX-PLAY：這裡已設陷（route_hunt.js）就不再自動下夾子
    const trapped = D.ENEMIES[p.enemy].beast && !laid && countItem('trap') > 0;
    if (trapped) { removeItem('trap', 1); log('你先在獸徑上下了捕獸夾。', 'good'); }
    const ctx = { type: 'hunt', node: S.loc }; if (WILD() && WILD().big(p)) ctx.big = true; // DEV-WILD-a：追到「大的」
    startCombat([p.enemy], ctx, { stun: perk('zong', 50) || trapped ? 1 : 0 });
    commit();
  }
  // ================= 柴、營火、露宿（SPEC-CAMP 第 3、4 節；寒意速率與露宿風險公式照 SPEC-TIME，不改） =================
  // DEV-WX：每根柴燒多久再乘風的倍率（大風 ×0.75、狂風 ×0.5；SPEC-WX 第 2 節）
  // DEV-BAL1：人在擋風處（天然遮蔽、或已搭好且撐得住的油布棚）不乘風的倍率
  function burnHours(wx, t) { if (t === undefined) t = S.t; return D.CAMP.BURN[wx || weatherAt(t)] * (windShelter(S.loc, t) ? 1 : D.WX.WIND.BURN[windAt(t).level]); }
  function fireLeftMin() { return S.fire ? Math.max(0, (S.fireUntil || 0) - S.t) : 0; }
  // 營火剩幾小時（顯示用，往下取到半小時）
  function fireInfo() { const m = fireLeftMin(); return { lit: !!S.fire, mins: m, hours: Math.floor(m / 30) / 2, perWood: burnHours(), cap: D.CAMP.CAP_H, full: S.fire && m >= D.CAMP.CAP_H * 60 }; }
  // 生火條件（4.1）：柴 ×2＋火折子 ×1；沒有火折子時野營 ≥10 可鑽木取火（不耗火折子、多 0.5 小時）
  // DEV-WX：濕柴也能生火（乾柴不夠時才用，多花 0.5 小時）；大風以上多花 0.5 小時；大雨、狂風沒遮蔽、颶風來襲沒天然遮蔽生不起火（block）
  function lightInfo(o) {
    const sp = !!(o && o.spell); // DEV-MAGIC-a：祝火生火，不用火折子、不鑽木
    const L = D.CAMP.LIGHT, dry = countItem('wood'), wet = countItem('wood_wet'), wood = dry + wet, tinder = countItem('tinder'), useTinder = !sp && tinder >= L.tinder, drill = !sp && !useTinder && profLv('ying') >= L.drillLv;
    const lack = [];
    if (wood < L.wood) lack.push('柴 ' + wood + '/' + L.wood);
    if (!sp && !useTinder && !drill) lack.push('火折子');
    const useDry = Math.min(dry, L.wood), useWet = Math.min(wet, L.wood - useDry), block = fireBlock();
    const hours = L.h + (drill ? L.drillH : 0) + D.WX.WIND.LIGHT_H[windAt().level] + (useWet ? D.WX.WET_WOOD.LIGHT_H : 0);
    return { ok: !lack.length && !block, lack, block, blockText: block ? fireBlockText(block) : '', useTinder, drill, hours, useDry, useWet, pitch: !block && tarpNeeded(S.t) };
  }
  function lightFire(o) {
    if (S.scene !== 'wild' || S.dead) return;
    timeFields(S);
    if (S.fire) { log('營火已經燒著了。'); return emit(); }
    const li = lightInfo(o && o.spell ? o : null), L = D.CAMP.LIGHT;
    if (li.block) { log(li.blockText, 'bad'); return emit(); } // DEV-WX：天候生不起火（說明原因）
    if (!li.ok) { log('生不了火：缺' + li.lack.join('、') + '。', 'bad'); return emit(); }
    if (li.pitch && !pitchTarp()) return commit(); // DEV-WX：先搭油布棚（0.5 小時）
    removeItem('wood', li.useDry); if (li.useWet) removeItem('wood_wet', li.useWet);
    if (li.useTinder) removeItem('tinder', L.tinder);
    passTime(li.hours, { fat: 1 }); // 生火這段時間仍是 outdoor（SPEC-TIME 6.4）
    if (S.dead) return commit();
    // 4.2：生火用的 2 根柴算在內，每根依「放進去當下」的天候燒 2／1 小時（＝晴霧 4、雨雪 2 小時）；DEV-WX：再乘風，濕柴只燒一半
    const h = Math.min(D.CAMP.CAP_H, (li.useDry + li.useWet * D.WX.WET_WOOD.BURN) * burnHours(weatherAt(S.t)));
    S.fire = true; S.fireUntil = S.t + Math.round(h * 60);
    gainProf('ying', 4);
    log((li.drill ? '鑽木取火，' : '') + (li.useWet ? '拿濕柴硬生，' : '') + '生起營火，能燒 ' + Math.round(h * 10) / 10 + ' 小時。可以烤乾糧；帶著行腳藥爐也能煉藥。');
    wildfireCheck();
    commit();
  }
  // 添柴（4.2）：有火時隨時添、不花時間；每根照當下天候延長；一堆火最多蓄到 12 小時（超出的部分燒不進去）
  function addWood(n) {
    if (S.scene !== 'wild' || S.dead) return;
    n = Math.max(1, (n | 0) || 1);
    if (!S.fire) { log('還沒生火。', 'bad'); return emit(); }
    const dry = countItem('wood'), wet = countItem('wood_wet');
    if (dry + wet < 1) { log('身上沒有柴。', 'bad'); return emit(); }
    const cap = S.t + D.CAMP.CAP_H * 60;
    if (S.fireUntil >= cap) { log('火已經蓄滿 ' + D.CAMP.CAP_H + ' 小時，不用再添。'); return emit(); }
    // DEV-WX：先添乾柴，乾柴用完才添濕柴（只燒一半時間）；每根照當下天候與風
    const per = burnHours() * 60; let used = 0, usedWet = 0;
    while (used + usedWet < n && S.fireUntil < cap) {
      if (used < dry) { S.fireUntil = Math.min(cap, S.fireUntil + Math.round(per)); used++; }
      else if (usedWet < wet) { S.fireUntil = Math.min(cap, S.fireUntil + Math.round(per * D.WX.WET_WOOD.BURN)); usedWet++; }
      else break;
    }
    if (used) removeItem('wood', used);
    if (usedWet) removeItem('wood_wet', usedWet);
    log('添了 ' + (used + usedWet) + ' 根柴' + (usedWet ? '（濕柴 ' + usedWet + '）' : '') + '，營火還能燒 ' + fireInfo().hours + ' 小時' + (S.fireUntil >= cap ? '（已蓄滿）' : '') + '。');
    commit();
  }
  // 露宿前的檢查（4.3）：有火時看柴夠不夠燒到起床（FIX-SURV 起睡到天亮），不夠算出還差幾根（以當下天候計）；沒火疲累回復減半
  // FIX-SURV：露宿要睡幾小時（睡到天亮；見 D.CAMP.WAKE）。純函式
  function campHours(now) {
    const C = D.CAMP; let w = Math.floor(now / 1440) * 1440 + C.WAKE; if (w < now) w += 1440;
    const h = (w - now) / 60;
    return h > C.SLEEP_MAX ? C.SLEEP_H : Math.max(C.SLEEP_MIN, h);
  }
  function sleepInfo() {
    const C = D.CAMP, hours = campHours(S.t), need = hours * 60, lit = !!S.fire, left = fireLeftMin();
    const short = lit && left < need ? Math.ceil((need - left) / (burnHours() * 60)) : 0;
    // DEV-WX：大雨、大雪、狂風且沒有遮蔽（含身上的油布棚）回復 ×0.5；有鋪蓋回復 ×1.25（SPEC-WX 第 5、6 節）
    const harsh = harshWx(S.t) && !(sheltered() || hasTarp()), bedroll = countItem('bedroll') > 0;
    const rec = 50 * (S.skills.includes('xi') ? 1.25 : 1) * (perk('ying', 50) ? 1.25 : 1) * (lit ? 1 : C.NOFIRE_REC) * (harsh ? D.WX.CAMP.HARSH_REC : 1) * (bedroll ? D.WX.CAMP.BEDROLL_REC : 1) * (1 + fAt('f_fresh', S.t) / 100); // DEV-CRAFT2 鮮：下一次睡眠的疲累回復加成
    return { lit, short, rec, hours, wake: S.t + Math.round(need), opts: { food: 2 * hours, fat: -rec }, harsh, bedroll, pitch: tarpNeeded(S.t), riskMul: wxCampRiskMul(S.t, true) };
  }
  // 露宿：柴不夠或預測會死（SPEC-TIME B15）時，第一次按只提示，同一時刻再按一次才睡（可以照睡）
  let campAck = null;
  function campSleep() {
    if (S.scene !== 'wild' || S.dead) return;
    timeFields(S);
    const si = sleepInfo(), X = D.CAMP_STR, key = 'camp:' + S.t + ':' + (si.lit ? 1 : 0);
    const pv = previewSurvival(si.hours, si.opts);
    if (GUARD) pv.dead = false; // DEV-FEEL：會死改由確認框攔
    if ((si.short || pv.dead) && campAck !== key) {
      campAck = key;
      if (si.short) log(X.shortWood.replace('{n}', si.short) + '。' + (pv.dead ? '' : X.shortAgain), 'bad');
      if (pv.dead) log(D.TIME_STR.deathWarn.replace('{h}', Math.max(1, Math.ceil(pv.deathIn))), 'bad');
      return emit();
    }
    campAck = null;
    if (si.pitch && !pitchTarp()) return commit(); // DEV-WX：下雨下雪或大風，有油布棚就先搭（0.5 小時）
    // 夜警風險照 SPEC-TIME 7.1（有火沒火一樣）；DEV-WX 的遮蔽與颶風倍率經 Time.mod('riskMul') 進來
    const risk = campRisk(S.t);
    if (SICK) SICK.beginSleep('camp'); // DEV-SICK：露宿（輕症自己好的機率較低；沼地過夜有瘴病）
    passTime(si.hours, Object.assign({ rest: si.lit ? 'camp' : 'cold' }, si.opts));
    if (SICK) SICK.endSleep();
    S.medfx = (S.medfx || []).filter((x) => x.k !== 'f_fresh'); // 鮮用掉了
    if (S.dead) return commit();
    gainProf('ying', 8);
    log('露宿 ' + Math.round(si.hours * 10) / 10 + ' 小時，睡到 ' + fmtClock(S.t) + (si.lit ? '' : '（沒有火，睡得不安穩）') + '，疲累 −' + Math.round(si.rec) + '。');
    if (rnd() < risk) {
      log('夜警！' + (S.fire ? '營火外' : '黑暗裡') + '有東西逼近。', 'bad');
      startCombat([localBeast(S.loc)], { type: 'wild', node: S.loc });
    }
    commit();
  }
  // 舊介面：沒火＝生火、有火＝露宿（場景上的營火位、系統鈕沿用）
  function camp() {
    if (S.scene !== 'wild' || S.dead) return;
    return S.fire ? campSleep() : lightFire();
  }
  // 撿柴（3）：1 小時、疲累 +3；數量依地點 wood 欄均勻抽。
  // 假設：規格沒寫熟練量，照「生火」給野營熟練 4；缺 wood 欄的地點當「中」
  function gatherWood() {
    if (S.scene !== 'wild' || S.dead) return;
    const W = D.WILDS[S.loc] || {}, GW = D.CAMP.GATHER, rg = GW.yield[W.wood] || GW.yield['中'];
    passTime(GW.h, { fat: GW.fat });
    if (S.dead) return commit();
    // DEV-WX：颶風過後 3 日林地倒木，數量加倍；雨雪天撿到的是濕柴（以撿完時的天況算）
    const n = ri(rg[0], rg[1]) * woodMult(), wet = D.WX.PRECIP.includes(weatherAt()), k = wet ? 'wood_wet' : 'wood';
    gainProf('ying', 4);
    const lost = n ? addItem({ k, n }) : 0;
    // DEV-CRAFT2 2.3：林地撿柴時低機率撿到硬木（世界擲骰，不吃 S.rng）
    if (n && W.wood === '多' && wrnd('hardwood:' + S.loc, dayOf(S.t), S.t) < CD.FORGE_N.hardwoodP) { addItem({ k: 'wood_hard', n: 1 }); log('撿到一截硬木。', 'good'); }
    log(n ? '撿了 ' + n + ' 根' + (wet ? '濕柴' : '柴') + (lost ? '，行囊滿，' + lost + ' 根落在地面' : '') + '。' + (wet ? D.WX_STR.wetWood : '') : '附近找不到能燒的柴。', n ? '' : 'bad');
    commit();
  }

  // ================= DEV-WX 天候加深（SPEC-WX v0.1）：把風、新天況、連日天象接到各系統 =================
  // 純函式（天況、風、天象、預報、遮蔽、潛行倍率）都在 js/time.js；這裡只放要讀寫 S 的規則與修正器。
  // 數值全在 D.WX（〔規格〕／〔初值〕標在 data.js）。
  // 存檔欄位（缺欄位的舊存檔讀檔時以預設補，不升 SCHEMA）：
  //   S.tarpAt    油布棚搭在哪個地點（離開就收）
  //   S.wxMist    紅霧潮時在西側地點累積的分鐘（滿 4 小時侵蝕 +1）
  //   S.wxDry     守著營火烤濕柴累積的分鐘
  //   S.skyDay    上次看天色拿到野營熟練的曆日（一天一次）
  //   S.wxCleared 已清開的斷路 { 邊鍵: 那次颶風的 strikeEnd }
  function wxFields(st) {
    if (st.tarpAt === undefined) st.tarpAt = null;
    if (typeof st.wxMist !== 'number') st.wxMist = 0;
    if (typeof st.wxDry !== 'number') st.wxDry = 0;
    if (typeof st.skyDay !== 'number') st.skyDay = 0;
    if (!st.wxCleared || typeof st.wxCleared !== 'object') st.wxCleared = {};
  }
  function setForce(k, v) { const f = TM._forced(); if (v === undefined) delete f[k]; else f[k] = v; TM._force(f); }
  function wxTx(str, o) { return String(str).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] !== undefined ? o[k] : m)); }
  function kindName(k) { return D.WX_STR.kinds[k] || k; }
  function evName(e) { return e ? wxTx(D.WX_STR.evTag, { kind: kindName(e.kind), phase: D.WX_STR.phase[e.phase] }) : ''; }
  function windName(w) { w = w || windAt(); return D.WX.WIND.NAMES[w.level] + (w.level ? '・' + wxTx(D.WX_STR.windDir, { dir: D.WX.WIND.DIR_NAMES[w.dir] }) : ''); }
  function wxDayName(f) { return D.TIME_STR.weather[f.weather] + (f.storm ? '・午後' + D.WX_STR.storm : ''); }
  function evStrike(kind, t) { const e = wxEvent(t); return !!(e && e.phase === 'strike' && (!kind || e.kind === kind)); }
  function outdoorWx() { const N = D.NODES[S.loc]; return !S.dunAt && !(N && (N.kind === 'dungeon' || N.indoor)); } // 地城不看天候（SPEC-TIME B14）；indoor：DEV-ARENA-b 後巷（鬥坑在屋裡）
  function sheltered() { return TM.sheltered(S); }
  // DEV-BAL1（數值抽查 1129 問題 5）：擋風處——風對「每根柴燒多久」的倍率與風的寒意加成都不算。
  // 天然遮蔽處，或此地已搭好的油布棚；颶風來襲時油布棚撐不住（不算）；趕路途中不算（人不在棚裡）
  function windShelter(loc, t) {
    if (enRoute || walkPreview || !S) return false;
    if (TM.naturalShelter(loc)) return true;
    return !!S.tarpAt && S.tarpAt === loc && !evStrike('typhoon', t);
  }
  function hasTarp() { return countItem('tarp') > 0; }
  // 狠天氣：大雨、大雪、狂風（沒遮蔽時露宿回復大減、風險大增；SPEC-WX 第 5 節）
  function harshWx(t) { if (t === undefined) t = S.t; const wx = weatherAt(t); return wx === 'downpour' || wx === 'blizzard' || windAt(t).level >= D.WX.WIND.NO_FIRE; }
  // 要不要搭油布棚：在荒野、下雨下雪或大風以上、此地沒有天然遮蔽、還沒搭、身上有棚
  function tarpNeeded(t) {
    if (!hasTarp() || sheltered() || !D.WILDS[S.loc]) return false;
    return D.WX.PRECIP.includes(weatherAt(t)) || windAt(t).level >= 2;
  }
  function pitchTarp() {
    passTime(D.WX.CAMP.TARP_H, { fat: 1 });
    if (S.dead) return false;
    S.tarpAt = S.loc;
    log(wxTx(D.WX_STR.tarpUp, { h: D.WX.CAMP.TARP_H }));
    return true;
  }
  // 蓑衣斗笠：雨與大雨的寒意加成乘這個倍率（0.5＝減半）；沒穿回 0
  function rainCoat() { let c = 0; allEquipped().forEach((eq) => { const b = eqBase(eq); if (b.rainCoat) c = b.rainCoat; }); return c; }

  // ---- 生火：生不起火的原因（null＝可以）。油布棚在身上就算有遮蔽（生火前會先搭）；颶風來襲只有天然遮蔽處才行
  function fireBlock(t) {
    if (t === undefined) t = S.t;
    const ev = wxEvent(t), nat = TM.naturalShelter(S.loc), sh = nat || sheltered() || hasTarp();
    if (ev && ev.kind === 'typhoon' && ev.phase === 'strike') return nat ? null : 'typhoon';
    if (weatherAt(t) === 'downpour' && !sh) return 'rain';
    if (windAt(t).level >= D.WX.WIND.NO_FIRE && !sh) return 'wind';
    return null;
  }
  function fireBlockText(k, short) {
    const X = D.WX_STR, o = { kind: kindName('typhoon') };
    return wxTx(short ? X.noFireShort[k] : { wind: X.noFireWind, rain: X.noFireRain, typhoon: X.noFireTyphoon }[k], o);
  }
  // 營火被澆熄：雷陣雨時沒遮蔽、颶風來襲時沒天然遮蔽（SPEC-WX 3.1、3.4）。純判斷，settle 的預覽也用
  function fireDoused(t) {
    const ev = wxEvent(t); if (!ev || ev.phase !== 'strike') return false;
    if (ev.kind === 'typhoon') return !TM.naturalShelter(S.loc);
    return ev.kind === 'thunder' && weatherAt(t) === 'downpour' && !sheltered();
  }
  // 熱旱：在林地（柴多）生火有小機率燒起來，要逃（只在熱旱來襲時擲 S.rng）
  function wildfireCheck() {
    const W = D.WILDS[S.loc] || {}, C = D.WX.DROUGHT;
    if (!evStrike('drought') || W.wood !== '多' || TM.naturalShelter(S.loc) || rnd() >= C.FIRE_P) return;
    const d = ri(C.FIRE_DMG[0], C.FIRE_DMG[1]);
    S.fire = false; S.fireUntil = 0; S.hp -= d;
    log(wxTx(D.WX_STR.wildfire, { d }), 'bad');
    checkDeath('野火');
  }
  // 撿柴數量倍率：颶風過後 3 日，林地（柴多）倒木加倍
  function woodMult() { const W = D.WILDS[S.loc] || {}, C = D.WX.TYPHOON; return W.wood === '多' && wxSince('typhoon') <= C.WOOD_DAYS ? C.WOOD_MULT : 1; }

  // ---- 修正器（SPEC-TIME 9.2；純函式、不改狀態） ----
  // 寒意：風（＋高處）、寒流、夏季陰天白天 −1、蓑衣斗笠讓雨與大雨的加成減半。只加在 coldGainAdd，不改寒意速率公式本身
  TM.mod('coldGainAdd', (c) => {
    if (c.exposure !== 'outdoor' || !S) return 0;
    const X = D.WX, w = TM.windAt(c.t), L = D.WILDS[c.loc] || {}, ev = TM.wxEventAt(c.t);
    // DEV-BAL1：擋風處不算風的寒意加成（含高處大風的 +1）
    let a = windShelter(c.loc, c.t) ? 0 : X.WIND.COLD[w.level] + (L.high && w.level >= X.WIND.HIGH_FROM ? X.WIND.HIGH_COLD : 0);
    if (ev && ev.kind === 'cold' && ev.phase === 'strike') a += X.COLDWAVE.ADD + (phaseOf(c.t) === 'night' ? X.COLDWAVE.NIGHT : 0);
    if (c.weather === 'overcast' && seasonOf(c.t) === 1 && phaseOf(c.t) === 'day') a += X.OVERCAST_SUMMER_DAY;
    const coat = rainCoat(); if (coat && X.RAIN_KINDS.includes(c.weather)) a -= (D.TIME.COLD.WX[c.weather] || 0) * (1 - coat);
    return a;
  });
  // 熱旱來襲的白天：在外面疲累累積、飽食消耗加快
  function droughtDay(c) { return c.phase === 'day' && c.exposure !== 'indoor' && c.exposure !== 'dungeon' && !!S && (() => { const e = TM.wxEventAt(c.t); return !!(e && e.kind === 'drought' && e.phase === 'strike'); })(); }
  TM.mod('fatMult', (c) => (droughtDay(c) ? D.WX.DROUGHT.FAT : 1));
  TM.mod('foodMult', (c) => (droughtDay(c) ? D.WX.DROUGHT.FOOD : 1));
  // 露宿風險：颶風來襲沒天然遮蔽 ×3（DEV-BAL1：原 ×5）；大雨、大雪、狂風沒遮蔽 ×1.5（previewTarp＝把身上的油布棚算成會搭）
  function wxCampRiskMul(t, previewTarp) {
    if (!S) return 1;
    const ev = TM.wxEventAt(t), C = D.WX.CAMP;
    if (ev && ev.kind === 'typhoon' && ev.phase === 'strike' && !TM.naturalShelter(S.loc)) return C.TYPHOON_RISK;
    return harshWx(t) && !(sheltered() || (previewTarp && hasTarp())) ? C.HARSH_RISK : 1;
  }
  TM.mod('riskMul', (c) => (c.kind === 'camp' ? wxCampRiskMul(c.t) : 1));
  // 店鋪提早關門：颶風來襲 14:00、大雪 17:00（只對有營業時間的店；24 小時的不受影響）
  function earlyClose(t) {
    const ev = TM.wxEventAt(t);
    if (ev && ev.kind === 'typhoon' && ev.phase === 'strike') return D.WX.EARLY_CLOSE.typhoon;
    return TM.weatherAt(t) === 'blizzard' ? D.WX.EARLY_CLOSE.blizzard : null;
  }
  TM.mod('shopHours', (c) => {
    if (!c.open || !S) return undefined;
    const h = TM.hoursOf(D.BUILDINGS[c.bid]); if (!h) return undefined;
    const e = earlyClose(c.t); if (e === null) return undefined;
    const m = minOfDay(c.t); return m >= e && m < h[1] ? false : undefined;
  });
  TM.on('time.hour', (e) => {
    if (!S || S.scene !== 'town') return;
    const m = minOfDay(e.t), ev = TM.wxEventAt(e.t);
    if (ev && ev.kind === 'typhoon' && ev.phase === 'strike' && m === D.WX.EARLY_CLOSE.typhoon) log(wxTx(D.WX_STR.shopsEarly, { kind: kindName('typhoon') }), 'bad');
    else if (m === D.WX.EARLY_CLOSE.blizzard && TM.weatherAt(e.t) === 'blizzard') log(D.WX_STR.blizzardEarly, 'bad');
  });
  // 城況（townTick 用）：前一晚 23:59 的天候。颶風來襲與過後：P* −10、稅收 ×0.85（修繕支出）；大雨、大雪：P* −3
  function wxTownAdj(tid, day) {
    const t = (day - 1) * 1440 - 1, T0 = D.WX.TOWN; if (t < 0) return { pOff: 0, taxMult: 1 };
    const ev = TM.wxEventAt(t);
    if (ev && ev.kind === 'typhoon' && (ev.phase === 'strike' || ev.phase === 'after')) return { pOff: T0.TYPHOON_P, taxMult: T0.TYPHOON_TAX, why: 'typhoon' };
    return T0.BAD.includes(TM.weatherAt(t)) ? { pOff: T0.BAD_P, taxMult: 1, why: 'bad' } : { pOff: 0, taxMult: 1 };
  }
  // 路人倍率（crowd 用）：颶風來襲 0、大雨大雪 0.5、大霧 0.6、雨雪 0.8
  function wxCrowdMult(t) {
    if (!S) return 1; if (t === undefined) t = S.t;
    if (evStrike('typhoon', t)) return D.WX.CROWD.typhoon;
    const m = D.WX.CROWD[TM.weatherAt(t)]; return m === undefined ? 1 : m;
  }

  // ---- 趕路 ----
  function edgeKey(e) { return [e.a, e.b].sort().join('-'); }
  // 颶風過後被擋住的那條野徑（以種子＋颶風最後一天決定；過後 2 日內、還沒清開）；沒有就 null
  function blockedEdge(t) {
    if (t === undefined) t = S.t;
    const ev = wxEvent(t), C = D.WX.TYPHOON;
    if (!ev || ev.kind !== 'typhoon' || ev.phase !== 'after' || ev.day > C.BLOCK_DAYS) return null;
    const L = D.WX.BLOCK_EDGES, pair = L[Math.floor(TM.hashK(S.seed, ev.strikeEnd, 8) * L.length)], key = pair.slice().sort().join('-');
    if (S.wxCleared && S.wxCleared[key] === ev.strikeEnd) return null;
    return { key, a: pair[0], b: pair[1], strikeEnd: ev.strikeEnd, left: C.BLOCK_DAYS - ev.day + 1 };
  }
  // 這一刻每條邊能不能走（route() 一次算好傳給 neighbors）
  // DEV-BAL1（數值抽查 1129 問題 5）：颶風來襲時野徑不再封死（改由 edgeMult ×0.6、wxWalkRisk ×1.6 處理），只剩過後的斷路
  function edgeOpenFn(t) {
    // DEV-BAL1：颶風來襲時野徑不再封死（改成可冒險走）；只剩過後的斷路。DEV-DYN W3：紅霧潮戒嚴的封路
    const b = blockedEdge(t), dy = DYN ? DYN.edgeRule(t) : null;
    if (!b && !dy) return null;
    return (e) => !(b && b.key === (e.orig || edgeKey(e))) && (!dy || dy(e)); // DEV-NODE：斷路擋住被拆開的那條邊的每一段
  }
  function edgeOpen(e, t) { const f = edgeOpenFn(t === undefined ? S.t : t); return !f || f(e); }
  // 大雪隔天積雪（以「昨天同一個天候日起點」的天況判斷；測試強制天況時跟著強制）
  function snowpack(t) { const wd = TM.wdayOf(t); return wd >= 2 && weatherAt((wd - 1) * 1440 + D.TIME.WX_DAY_START) === 'blizzard'; }
  function wxWalkRisk(edges, t) {
    let m = 1;
    if (evStrike('typhoon', t)) m *= D.WX.TYPHOON.WALK_RISK; // 官道、野徑同一個倍率（DEV-BAL1：野徑來襲時可走）
    if (edges.some((e) => !e.road) && windAt(t).level >= D.WX.WIND.NO_FIRE) m *= D.WX.WIND.GALE_WILD_RISK;
    return m;
  }
  // 清路：站在被擋那條野徑的一端，花 3 小時把它清開
  function clearRoad() {
    if (S.scene !== 'wild' || S.dead) return;
    const b = blockedEdge(); if (!b || (b.a !== S.loc && b.b !== S.loc)) return;
    const C = D.WX.TYPHOON;
    passTime(C.CLEAR_H, { fat: C.CLEAR_FAT });
    if (S.dead) return commit();
    S.wxCleared[b.key] = b.strikeEnd;
    if (DYN) DYN.roadCleared(b); // DEV-DYN W4：清路，所屬鎮財庫付 15 兩、pulse O +0.5
    gainProf('ying', 4);
    log(wxTx(D.WX_STR.cleared, { h: C.CLEAR_H, b: D.NODES[b.a === S.loc ? b.b : b.a].name }), 'good');
    commit();
  }

  // ---- 戰鬥：命中與效果的倍率（不改戰鬥公式的結構） ----
  function wxHitAdd() {
    if (!S || weaponType() !== 'gong' || !outdoorWx()) return 0;
    return D.WX.WIND.BOW[windAt().level] + (weatherAt() === 'heavyfog' ? D.WX.HEAVYFOG.BOW : 0);
  }
  // 雨天（雨、大雨）淬毒油與火攻打折：wxFxMult('oil'|'fire')
  function wxFxMult(k) { return S && outdoorWx() && D.WX.RAIN_KINDS.includes(weatherAt()) ? D.WX.RAIN_FX[k] || 1 : 1; }

  // ---- 採集 ----
  function wdNoon(wd) { return wd * 1440 + D.TIME.WX_DAY_START + 420; }
  function rainedYesterday(t) { const wd = TM.wdayOf(t === undefined ? S.t : t) - 1; return wd >= 1 && D.WX.RAIN_KINDS.includes(weatherAt(wdNoon(wd))); }
  // 熱旱過後的第一場雨，隔日藥叢加倍
  function droughtRainBoom(t) {
    if (t === undefined) t = S.t;
    const wd = TM.wdayOf(t) - 1; if (wd < 1 || !rainedYesterday(t)) return false;
    const s = wxSince('drought', wdNoon(wd)); if (!(s <= D.WX.DROUGHT.RAIN_WITHIN)) return false;
    for (let d = wd - s + 1; d < wd; d++) if (D.WX.RAIN_KINDS.includes(weatherAt(wdNoon(d)))) return false;
    return true;
  }
  // 藥叢上限（nodeState 用）：熱旱過後第一場雨隔日 ×2；否則 雨後隔日 +1、熱旱來襲 −1、颶風過後 −1
  function wxHerbMax(m) {
    if (droughtRainBoom()) return m * 2;
    const ev = wxEvent(), X = D.WX;
    if (ev && ev.kind === 'drought' && ev.phase === 'strike') m += X.DROUGHT.HERB;
    if (ev && ev.kind === 'typhoon' && ev.phase === 'after') m += X.TYPHOON.HERB;
    if (rainedYesterday()) m += X.RAIN_HERB;
    return Math.max(0, m);
  }
  // 天象帶來的採集點：紅霧潮過後，枯骨獸徑多出血苔叢
  function wxPoints(id) {
    const M = D.WX.REDMIST.MOSS, ev = S ? wxEvent() : null;
    if (id !== M.at || !ev || ev.kind !== 'redmist' || ev.phase !== 'after') return [];
    return [{ id: 'wxmoss', kind: 'herb', item: 'blood_moss', max: M.max, x: M.x, y: M.y, label: '血苔', wx: true }];
  }

  // ---- passTime 的切片累積（只在真的推進時）與結算後的效果 ----
  let WXACC = null;
  function wxSlice(t0, dm, exposure) {
    if (!WXACC) return;
    if (exposure === 'camp') WXACC.camp += dm;
    const L = D.WILDS[S.loc];
    if (L && L.exposed && (exposure === 'outdoor' || exposure === 'camp') && evStrike('thunder', t0) && weatherAt(t0) === 'downpour') WXACC.storm += dm;
    if (D.WX.REDMIST.WEST.includes(S.loc) && evStrike('redmist', t0)) WXACC.mist += dm;
  }
  function wxAfterPass(acc) {
    if (!acc || S.dead || S.hp <= 0) return;
    wxFields(S);
    const X = D.WX;
    // 守著營火：每 30 分鐘烤乾 1 根濕柴（每小時 2 根）
    const wet = countItem('wood_wet');
    if (!wet) S.wxDry = 0;
    else if (acc.camp > 0) {
      S.wxDry += acc.camp;
      const per = 60 / X.WET_WOOD.DRY_PER_H, n = Math.min(wet, Math.floor(S.wxDry / per));
      if (n > 0) { S.wxDry -= n * per; removeItem('wood_wet', n); addItem({ k: 'wood', n }); log(wxTx(D.WX_STR.dried, { n })); }
    }
    // 紅霧潮：西側地點每待 4 小時侵蝕 +1
    if (acc.mist > 0) {
      S.wxMist += acc.mist;
      const per = X.REDMIST.CORRUPT_H * 60, n = Math.floor(S.wxMist / per);
      if (n > 0) { S.wxMist -= n * per; addCorrupt(n); }
    }
    // 雷雨：在空曠處淋到雷陣雨，每小時 3% 被雷打到
    if (acc.storm > 0 && rnd() < 1 - Math.pow(1 - X.THUNDER.STRIKE_P, acc.storm / 60)) {
      const d = ri(X.THUNDER.DMG[0], X.THUNDER.DMG[1]);
      S.hp -= d; S.stats.cause = '遭雷擊';
      log(wxTx(D.WX_STR.lightning, { d }), 'bad');
    }
  }
  // ---- 事件（Time.on）：05:00 換天候日時發 ----
  //   wx.day       { t, weather, wind, event }：每個天候日開始
  //   wx.phase     { kind, from, to: 'omen'|'strike'|'after'|'end', t, ev }：連日天象換段
  //   wx.aftermath { kind, t, strikeEnd, … }：進入「過後」的第一天（內容見 aftermathInfo）
  function aftermathInfo(ev) {
    const h = (k) => TM.hashK(S.seed, ev.strikeEnd, 20 + k), out = { kind: ev.kind, strikeEnd: ev.strikeEnd };
    if (ev.kind === 'typhoon') {
      const C = D.WX.TYPHOON, L = D.WX.BLOCK_EDGES, pair = L[Math.floor(TM.hashK(S.seed, ev.strikeEnd, 8) * L.length)];
      Object.assign(out, {
        blocked: pair.slice().sort().join('-'), blockDays: C.BLOCK_DAYS, // 斷路（可繞路或清路）
        bridge: h(1) < C.BRIDGE_P, // 官道河橋沖壞：鎮上該出修橋委託（委託系統接不上，只發事件）
        ruin: h(2) < C.RUIN_P, // 動態地點「災後廢墟」（SPEC-DYN，系統未做）
        vein: h(3) < C.VEIN_P, // 礦坑沖出新礦脈（接窯幫探脈，系統未做）
        patients: C.PATIENTS[0] + Math.floor(h(4) * (C.PATIENTS[1] - C.PATIENTS[0] + 1)), // 懸壺社行醫的病患增加（系統未做）
        woodDays: C.WOOD_DAYS, herb: C.HERB, demand: ['pot_hp', 'pig_iron'], // 行會需求：傷藥與修繕鐵件
      });
    } else if (ev.kind === 'redmist') Object.assign(out, { rift: h(5) < D.WX.REDMIST.RIFT_P, moss: D.WX.REDMIST.MOSS.at });
    else if (ev.kind === 'cold') Object.assign(out, { frostbite: true, pricier: ['wood', 'soup_qh'] }); // 柴與驅寒湯漲價、難民棚凍傷
    else if (ev.kind === 'drought') Object.assign(out, { rainBoom: true });
    return out;
  }
  function wxBoundary(t1) {
    if (minOfDay(t1) !== D.TIME.WX_DAY_START) return;
    const a = wxEvent(t1 - 1), b = wxEvent(t1), X = D.WX_STR;
    TM.emit('wx.day', { t: t1, weather: weatherAt(t1), wind: windAt(t1), event: b });
    const key = (e) => (e ? e.kind + ':' + e.phase + ':' + e.strikeStart : '');
    if (key(a) === key(b)) return;
    if (a && (!b || b.kind !== a.kind || b.strikeStart !== a.strikeStart)) TM.emit('wx.phase', { kind: a.kind, from: a.phase, to: 'end', t: t1, ev: a });
    if (!b) return;
    const same = a && a.kind === b.kind && a.strikeStart === b.strikeStart;
    TM.emit('wx.phase', { kind: b.kind, from: same ? a.phase : null, to: b.phase, t: t1, ev: b,
      // 紅霧潮來襲：破曉營收的軍需變多、拜裂教與飲霧宗的人往西走（那些系統還沒做，只放在事件裡）
      extra: b.kind === 'redmist' && b.phase === 'strike' ? { supplyDemand: true, pilgrimsWest: true } : null });
    if (b.phase !== 'omen') log(wxTx(X.phaseLog[b.phase], { kind: kindName(b.kind) }), b.phase === 'strike' ? 'bad' : '');
    if (b.phase === 'after') {
      const out = Object.assign({ t: t1 }, aftermathInfo(b));
      const be = b.kind === 'typhoon' ? blockedEdge(t1) : null;
      if (be) log(wxTx(X.blocked, { a: D.NODES[be.a].name, b: D.NODES[be.b].name, n: be.left }), 'bad');
      TM.emit('wx.aftermath', out);
    }
  }

  // ---- 預先知道（SPEC-WX 第 4 節） ----
  // 看天色：野營 0 只知道現在；25 起傍晚（17:00 後）看得出明天的天況大類；50 起再看得出明天的風級與連日天象的前兆。一定準
  function skyInfo(t) {
    if (t === undefined) t = S.t;
    const X = D.WX, lv = profLv('ying'), m = minOfDay(t);
    const out = { lv, now: { weather: weatherAt(t), wind: windAt(t), event: wxEvent(t) }, early: false, tomorrow: null, wind: null, omen: null, strike: null };
    if (lv < X.SKY.TOMORROW) return out;
    const f = TM.forecast(t, 1)[0], dusk = m >= X.SKY.DUSK || m < D.TIME.WX_DAY_START;
    if (!dusk) out.early = true;
    else out.tomorrow = f.storm || X.RAIN_KINDS.includes(f.weather) ? 'rain' : f.weather === 'snow' || f.weather === 'blizzard' ? 'snow' : 'dry';
    if (lv >= X.SKY.OMEN) {
      if (dusk) out.wind = f.wind;
      const e = out.now.event;
      if (e && e.phase === 'omen') out.omen = e.kind;
      else if (e && e.phase === 'strike') out.strike = e.kind;
      else if (dusk && f.event && f.event.phase === 'omen') out.omen = f.event.kind; // 傍晚看得出明天就是前兆
    }
    return out;
  }
  function lookSky() {
    if (S.scene !== 'wild' || S.dead) return;
    const X = D.WX_STR, I = skyInfo();
    log(wxTx(X.skyNow, { weather: D.TIME_STR.weather[I.now.weather], wind: windName(I.now.wind) }));
    if (I.lv < D.WX.SKY.TOMORROW) log(wxTx(X.skyLow, { lv: I.lv }));
    else {
      if (I.early) log(X.skyEarly); else log(wxTx(X.skyTomorrow, { cat: X.skyCat[I.tomorrow] }));
      if (I.wind) log(wxTx(X.skyWind, { wind: windName(I.wind) }));
      if (I.lv >= D.WX.SKY.OMEN) log(I.omen ? wxTx(X.skyOmen[I.omen], { kind: kindName(I.omen) }) : I.strike ? wxTx(X.skyStrike, { kind: kindName(I.strike) }) : X.skyNone, I.omen ? 'bad' : '');
    }
    if (S.skyDay !== dayOf(S.t)) { S.skyDay = dayOf(S.t); gainProf('ying', D.WX.SKY.XP); }
    commit();
  }
  // 茶攤、客棧、老礦工：前兆日主動講（偶爾漏講）；平常日子偶爾亂講（老人的話不保證準；第 8 節題 5 甲）。
  // 以種子＋天候日＋人決定，不吃 S.rng。回傳 { text, real } 或 null
  function omenLine(npc, t) {
    const C = D.WX.OMEN_TALK, i = C.npcs.indexOf(npc); if (i < 0) return null;
    if (t === undefined) t = S.t;
    const wd = TM.wdayOf(t), u = TM.hashK(S.seed, wd * 8 + i, 7), ev = wxEvent(t);
    if (ev && ev.phase === 'omen') return u < C.miss ? null : { text: wxTx(D.WX_STR.omenTalk[ev.kind], { kind: kindName(ev.kind) }), real: true, kind: ev.kind };
    if (!ev && u < C.falseAlarm) {
      const s = seasonOf(t), k = s === 1 ? 'thunder' : s === 2 ? 'typhoon' : s === 3 ? 'cold' : 'redmist';
      return { text: wxTx(D.WX_STR.omenTalk[k], { kind: kindName(k) }), real: false, kind: k };
    }
    return null;
  }
  function omenSay(npc) {
    const o = omenLine(npc); if (!o) return;
    S.say = { npc, text: o.text };
    log(D.NPCS[npc].name + '：「' + o.text + '」');
  }
  // 右欄、野外說明用的狀態摘要
  function wxStatus(t) {
    if (t === undefined) t = S.t;
    const w = windAt(t), ev = wxEvent(t);
    return { weather: weatherAt(t), wind: w, windName: windName(w), event: ev, evName: ev && ev.phase !== 'omen' ? evName(ev) : '', sheltered: sheltered(), tarp: S.tarpAt === S.loc, snowpack: snowpack(t), blocked: blockedEdge(t) };
  }

  // ================= 回合戰鬥（第一人稱、意圖預告、行動列、演出佇列、棄物撤退） =================
  // 演出佇列：規則層每做一件看得見的事就記一筆，介面依序演出（不進存檔）
  let FX = [];
  function fx(o) { FX.push(o); }
  function takeFx() { const q = FX; FX = []; return q; }

  function mkEnemy(id, idx) {
    const E = D.ENEMIES[id];
    return { id, idx, name: E.name, g: E.g, hp: E.hp, max: E.hp, spd: E.spd, armor: E.armor || 0, pi: ri(0, E.pat.length - 1), intent: null, guard: 0, charged: false, bleed: 0, poison: 0, brk: 0, stag: 0, raged: false, hitOnce: false };
  }
  // 意圖：atk 攻擊、heavy 重擊、bleed 流血、poison 下毒、drain 吸血、corrupt 侵蝕、charge 蓄力、guard 防禦
  function rollIntent(e) {
    const E = D.ENEMIES[e.id];
    let k; const ch = e.charged;
    if (e.charged) { k = e.charged === 'spell' ? 'spell' : 'heavy'; e.charged = false; } // DEV-MAGIC-e：吟唱之後必為施術
    else { k = E.pat[e.pi % E.pat.length]; e.pi++; if (k === 'heavy' && !E.heavy) k = 'atk'; }
    const m = (e.raged ? 1.3 : 1) * (e.dmgMul || 1); let range = null; // DEV-GRAVE：墓主不安的傷害倍率
    if (k === 'heavy') { const h = E.heavy || [E.dmg[0] * 2, E.dmg[1] * 2]; range = [Math.round(h[0] * m), Math.round(h[1] * m)]; }
    else if (k === 'spell') range = [Math.round(E.spell.dmg[0] * m), Math.round(E.spell.dmg[1] * m)];
    else if (k !== 'guard' && k !== 'charge' && k !== 'chant') range = [Math.round(E.dmg[0] * m), Math.round(E.dmg[1] * m)];
    e.intent = ch ? { k, range, ch: true } : { k, range }; // ch：蓄力換來的重擊、吟唱換來的施術（打斷時要重抽）
  }
  function startCombat(ids, ctx, opts) {
    opts = opts || {};
    const enemies = ids.map((id, i) => mkEnemy(id, i));
    if (opts.hpMult) enemies.forEach((e) => (e.hp = Math.max(1, Math.round(e.hp * opts.hpMult))));
    enemies.forEach((e) => (e.b = ri(0, D.ATB.START_MAX))); // DEV-ATB：一般開場敵人起始條（你 100）
    enemies.forEach(rollIntent);
    // atb：T 累計刻、beats 已結算的整拍、acts 你的出手次數（round = acts + 1）、you.b 你的條
    S.combat = { enemies, round: 1, target: 0, ctx, bleed: 0, poison: 0, cds: {}, defend: false, evade: 0, next: 1, shadow: false, oil: false, retreatBonus: 0, drops: [], retreatOpen: false, stun: opts.stun || 0, atb: { T: 0, beats: 0, acts: 0, you: { b: 100 } } };
    S.retreatSel = [];
    S.scene = 'combat'; S.townTab = null; S.say = null; S.street = null;
    S.stats.cause = '';
    FX = [];
    const c = S.combat;
    // DEV-WX：大霧時雙方先手各半（只在大霧時擲 S.rng）；DEV-ATB Q-R4 甲：「對方先」＝敵人條 100 各先出手一次、你的條仍 100
    if (ctx.type !== 'dungeon' && outdoorWx() && weatherAt() === 'heavyfog') { c.fogFirst = rnd() < 0.5 ? 'you' : 'foe'; log(c.fogFirst === 'you' ? '大霧裡你先看見了對方。' : '大霧裡對方先撲了上來。', c.fogFirst === 'you' ? 'good' : 'bad'); }
    if (c.stun) { log('你搶得先機，對方措手不及。', 'good'); enemies.forEach((e) => (e.b = -100 * c.stun)); } // 伏擊：敵人起始條 −100×stun
    // 弓弩 25：開戰前免費射一箭（不耗條）
    if (weaponType() === 'gong' && perk('gong', 25)) { log('先射！'); strike(enemies[0], { mult: 1, label: '先射' }); }
    // 遇伏：敵人條 100、你 0，敵人依速度高→低（同速依編號）各出手一次（§4.3）；大霧對方先同樣出手一次，但你的條維持 100
    if (opts.ambush || c.fogFirst === 'foe') {
      if (opts.ambush) c.atb.you.b = 0;
      enemies.slice().sort((a, b) => b.spd - a.spd || a.idx - b.idx).forEach((e) => { if (e.hp > 0 && S.hp > 0) { e.b = 100; enemyAct(e); e.b = 100 - D.ATB.FOE_W; if (e.hp > 0) rollIntent(e); } });
      if (sparLost() || checkDeath()) return;
    }
    TM.emit('combat.start', { ctx, enemies }); // DEV-HUNT：設陷（開場失衡）；DEV-GRAVE：墓主不安
    enemies.forEach((e) => { if (e.hp > 0) stagNow(e, true); });
    if (!atbSettle() && c.atb.you.b < 100) AT.advance(c.atb, ATB_H);
  }
  // ---------- DEV-ATB 行動條（規則在 js/atb.js；這裡只接出手效果） ----------
  const AT = window.SHL_ATB;
  function atbUnits() {
    const c = S.combat, us = [{ who: 'you', o: c.atb.you, v: AT.vOf(playerSpeed()) }];
    c.enemies.forEach((e, i) => { if (e.hp > 0) us.push({ who: i, no: i + 1, o: e, v: AT.vOf(e.spd) }); });
    return us;
  }
  // 失衡換成條；打斷（目標正在蓄力，或手上是蓄力換來的重擊）要重抽意圖（§5.3 第 10 列）
  function stagNow(e, open) { const it = e.intent; if (AT.stagger(e, open) && it && (it.k === 'charge' || it.k === 'chant' || it.ch)) rollIntent(e); }
  // 每件事之後：失衡換成條、首領狂怒（目前意圖立刻 ×1.3）、生死。回傳 true＝戰鬥結束
  function atbSettle() {
    const c = S.combat; if (!c) return true;
    c.enemies.forEach((e) => {
      if (e.hp <= 0) return; stagNow(e);
      if (D.ENEMIES[e.id].boss && !e.raged && e.hp <= e.max / 2) { e.raged = true; log(e.name + '狂怒了！', 'bad'); fx({ t: 'e_text', i: e.idx, text: '狂怒', bad: true }); if (e.intent && e.intent.range) e.intent.range = e.intent.range.map((x) => Math.round(x * 1.3)); }
    });
    if (sparLost() || checkDeath()) return true;
    if (c.enemies.every((e) => e.hp <= 0)) { victory(); return true; }
    return false;
  }
  // 比武不致死（SPEC-ATB R.2 第 9 項、SPEC-EVT 5.3.2）：扣你生命的三處（敵人出手、整拍的流血中毒、遇伏開場）之後都經過這裡；
  // ctx.spar 時生命低於上限兩成＝判輸，生命停在兩成、不死，用 endCombat('lose') 交給比武的出口
  function sparLost() {
    const c = S.combat, line = Math.ceil(maxHp() * 0.2);
    if (!c || !c.ctx.spar || S.hp >= line) return false;
    S.hp = line; S.stats.cause = ''; log('你撐不住了，這一場判輸。', 'bad'); // 【待本地化】
    endCombat('lose'); return true;
  }
  // 整拍結算（§5.3 第 16 列）：你的流血→你的中毒→各敵人流血／中毒→破甲倒數→調息、綿長
  function atbBeat() {
    const c = S.combat;
    if (c.bleed > 0 && S.hp > 0) { S.hp -= 2; c.bleed--; log('流血 −2'); fx({ t: 'p_dot', d: 2, php: Math.max(0, S.hp) }); if (S.hp <= 0) S.stats.cause = '流血不止'; }
    if (c.poison > 0 && S.hp > 0) { S.hp -= 3; c.poison--; log('毒發 −3'); fx({ t: 'p_dot', d: 3, php: Math.max(0, S.hp) }); if (S.hp <= 0) S.stats.cause = '毒發身亡'; }
    c.enemies.forEach((e) => {
      if (e.hp <= 0) return;
      let d = 0; if (e.bleed > 0) { d += 2; e.bleed--; } if (e.poison > 0) { d += 3; e.poison--; }
      if (e.brk > 0) e.brk--;
      if (d) { e.hp -= d; fx({ t: 'e_dot', i: e.idx, d, hp: Math.max(0, e.hp) }); if (e.hp <= 0) killEnemy(e); }
    });
    if (S.skills.includes('xi') && S.hp > 0) S.hp = Math.min(maxHp(), S.hp + 2);
    if (c.shield && --c.shield.beats <= 0) c.shield = null; // DEV-MAGIC-a：護盾按拍消失
    if (S.hp > 0) medTickCombat(); // DEV-CRAFT 綿長：按拍
    return atbSettle();
  }
  // 敵人出手：條歸 100 − W、立刻抽下一個意圖（§5.3 第 12 列）
  // DEV-ATB-UI：這一刻每個人的條，給畫面演「大家在跑」（只進演出佇列，不碰規則；fx=0 時畫面直接丟掉）
  function atbFx() { const c = S.combat; fx({ t: 'atb', you: c.atb.you.b, foes: c.enemies.map((e) => (e.hp > 0 ? e.b : null)) }); }
  function atbFoe(u) { const e = u.o; atbFx(); enemyAct(e); e.b = 100 - D.ATB.FOE_W; if (e.hp > 0) rollIntent(e); return atbSettle(); }
  const ATB_H = { units: atbUnits, beat: atbBeat, act: atbFoe };
  // 長兵 25 先制：第 1 手的 W −25（最低 50）
  function handW(w) { return !S.combat.atb.acts && weaponType() === 'qiang' && perk('qiang', 25) ? Math.max(D.ATB.FIRST_MIN, w - D.ATB.FIRST_CUT) : w; }
  // 你出完一手：條 = 100 − W、冷卻減 1、手數 +1，然後推進到你的條再次最先滿（§6.1 第 4–6 步）
  function atbHand(w) {
    const c = S.combat, X = c.atb;
    X.you.b = 100 - handW(w); atbFx();
    Object.keys(c.cds).forEach((k) => { if (c.cds[k] > 0) c.cds[k]--; });
    X.acts++; c.round = X.acts + 1;
    if (!atbSettle()) AT.advance(X, ATB_H);
    const C2 = S.combat;
    if (C2 && (!C2.enemies[C2.target] || C2.enemies[C2.target].hp <= 0)) { const e = C2.enemies.find((x) => x.hp > 0); if (e) C2.target = e.idx; }
    commit();
  }
  function playerSpeed() {
    let s = 10 * speedMult() + (attrVal('shen') - 10) * 0.4;
    if (S.combat && S.combat.ctx.type === 'hunt') s += profLv('zong') * 0.05;
    return Math.round(s * 10) / 10;
  }
  // 接下來的出手順序（§8.1 推演）：[{ who: 'you'｜敵人 idx, no, spd: 有效速度, t: 幾刻後, intent: 該敵人第一次出現時的意圖 }]
  // peekId：假設你這一手選這個行動（預演，不改狀態）；沒給＝普攻
  function combatOrder(peekId) {
    const c = S.combat; if (!c || !c.atb) return [];
    const seen = {};
    const pa = AT.act(peekId || 'attack'); // DEV-MAGIC-a：預演照算吟唱＋後搖
    return AT.predict(atbUnits(), peekId === 'quick' ? 0 : handW(pa.w + pa.cast)).map((o) => { // DEV-FIX-PLAY：速效藥不耗這一手（W＝0）
      const e = o.who === 'you' ? null : c.enemies[o.who], first = e && !seen[o.who]; if (e) seen[o.who] = 1;
      return { who: o.who, no: o.no, spd: o.v, t: o.t, intent: first && e.intent ? Object.assign({}, e.intent) : null };
    });
  }
  // DEV-ATB-UI 預演：選這個行動，出手後你的條落在哪（跟 combatOrder 用同一個 W）
  function handB(id) { if (id === 'quick') return S.combat.atb.you.b; const pa = AT.act(id || 'attack'); return 100 - handW(pa.w + pa.cast); }
  function quickItem(key) { const it = S.pack.find((x) => x && x.k !== 'eq' && skey(x) === key); return !!(it && it.k !== 'eq' && D.ITEMS[it.k].type === 'use' && !combatDisabled(it) && useOf(it).aff.includes('suxiao')); } // DEV-FIX-PLAY：預演用，同 combatAction 的速效判斷
  // 決策器介面（§12）：唯讀快照；combatDecide 每次輪到你呼叫 decider(view) → { kind, arg, target(編號 no) }，不經過畫面、不留演出
  function combatView() {
    const c = S.combat; if (!c) return null;
    const cp = (x) => JSON.parse(JSON.stringify(x));
    return {
      you: { hp: S.hp, max: maxHp(), fat: S.fat, b: c.atb.you.b, v: AT.vOf(playerSpeed()), cds: cp(c.cds), speedMult: speedMult(), bleed: c.bleed, poison: c.poison },
      foes: c.enemies.map((e, i) => ({ idx: i, no: i + 1, id: e.id, alive: e.hp > 0, hp: e.hp, max: e.max, b: e.b, v: AT.vOf(e.spd), intent: e.hp > 0 && e.intent ? cp(e.intent) : null, charged: e.charged, guard: e.guard, stag: !!e.sb, bleed: e.bleed, poison: e.poison, brk: e.brk, raged: e.raged })),
      order: combatOrder(), acts: cp(combatActions()), round: c.round, T: c.atb.T, noRetreat: !!c.ctx.noRetreat,
      peek: (id) => combatOrder(id),
    };
  }
  function combatDecide(decider, opts) {
    const max = (opts && opts.maxActs) || 200; let n = 0;
    while (S.combat && !S.dead && n < max) {
      const d = decider(combatView()); if (!d) break; n++;
      if (d.target) setTarget(d.target - 1);
      combatAction(d.kind, d.arg);
    }
    takeFx();
    return { how: S.dead ? 'dead' : S.combat ? 'open' : S.scene === 'loot' ? 'win' : 'left', acts: n };
  }
  function critChance(extra) { return clamp(0.05 + (attrVal('shen') - 10) * 0.01 + (extra || 0), 0, 0.6); }
  function retreatChance(dropWt) {
    const after = totalWt() - (dropWt || 0);
    const band = loadBand(after);
    let p = { light: 0.6, normal: 0.4, heavy: 0.18, over: 0.05 }[band.id];
    p += profLv('jiao') * 0.003 + (attrVal('shen') - 10) * 0.02 + (perk('shan', 25) ? 0.08 : 0);
    if (S.skills.includes('jixing')) p += 0.1;
    if (hasUnique('sure_retreat')) p += 0.25;
    if (S.combat) p += S.combat.retreatBonus || 0;
    if (dropWt) p += (dropWt / carryCap()) * 0.8;
    if (S.combat && S.combat.enemies.some((e) => e.hp > 0 && D.ENEMIES[e.id].boss)) p -= 0.15;
    return clamp(p, 0.02, 0.95);
  }
  function selWt() { let w = 0; S.retreatSel.forEach((i) => (w += itemWt(S.pack[i]))); return w; }
  function toggleRetreat(open) { if (!S.combat || (open && S.combat.ctx.noRetreat)) return; S.combat.retreatOpen = open; if (!open) S.retreatSel = []; emit(); }
  function toggleDrop(i) {
    if (!S.combat || !S.pack[i] || boundIt(S.pack[i])) return; // DEV-MIL：制式裝備撤退時也不能丟
    const j = S.retreatSel.indexOf(i);
    if (j >= 0) S.retreatSel.splice(j, 1); else S.retreatSel.push(i);
    emit();
  }
  function setTarget(i) { if (S.combat && S.combat.enemies[i] && S.combat.enemies[i].hp > 0) { S.combat.target = i; emit(); } }
  function chestAc() { return S.equip.chest ? eqBase(S.equip.chest).ac : null; }
  function hasShield() { return !!(S.equip.off && eqBase(S.equip.off).shield); }

  // ---------- 行動列：武器、招式、技能、防禦、道具放在一起 ----------
  function techList() {
    const wt = weaponType();
    return D.TECHS.filter((T) => (T.prof === wt && !MM().noHands) || (T.prof === 'dun' && hasShield()) || T.prof === 'shan'); // DEV-MAGIC-d：兩手都廢，擒拿與武器招式都不能用
  }
  function combatActions() {
    const c = S.combat; if (!c) return [];
    const wt = weaponType(); const A = [];
    A.push({ id: 'attack', kind: 'attack', name: MM().noHands ? D.MAGIC_STR.wuKick : wt === 'quan' ? '拳腳' : D.WTYPE_NAMES[wt], // DEV-MAGIC-d：兩手都廢＝踢
      ic: S.equip.main ? eqBase(S.equip.main).ic : 'a_attack', g: '攻', desc: '普通攻擊。傷害 ' + weaponDmg().join('–') + '，命中 ' + Math.round(hitChance() * 100) + '%。' });
    techList().forEach((T) => {
      const ok = profLv(T.prof) >= T.lv; const cd = c.cds[T.id] || 0;
      A.push({ id: T.id, kind: 'tech', name: T.name, ic: T.id, g: T.g, cd, cost: T.cost, locked: !ok, lockText: PROF[T.prof].name + ' ' + T.lv, disabled: !ok || cd > 0, desc: T.desc + '（疲累 +' + T.cost + '、冷卻 ' + T.cd + '）' });
    });
    S.skills.forEach((k) => {
      const K = D.SKILLS[k]; if (!K.active) return; const cd = c.cds[k] || 0;
      A.push({ id: k, kind: 'skill', name: K.name, ic: K.ic, g: K.g, cd, cost: K.cost, disabled: cd > 0, desc: K.desc + '（疲累 +' + K.cost + '、冷卻 ' + K.cd + '）' });
    });
    if (MG()) MG().combatActs().forEach((a) => A.push(a)); // DEV-MAGIC-a：會的術排在技能之後、防禦之前（沒學過＝沒有）
    A.push({ id: 'defend', kind: 'defend', name: '防禦', ic: hasShield() ? eqBase(S.equip.off).ic : 'a_defend', g: '防', desc: hasShield() ? '舉盾：受傷大減（到你下次出手前），不會流血、中毒。' : '架開：受傷減半以上（到你下次出手前），不會流血、中毒。' });
    // DEV-CRAFT：同一種東西的不同品級、詞綴、到期日分開列（行動 id＝item:<skey>）
    const seen = {};
    S.pack.forEach((it) => {
      if (!it || it.k === 'eq') return; const key = skey(it);
      if (seen[key] || !combatUsable(it)) return;
      seen[key] = 1; const I = D.ITEMS[it.k];
      const n = S.pack.reduce((a, x) => a + (x && skey(x) === key ? x.n : 0), 0);
      A.push({ id: 'item:' + key, kind: 'item', item: it.k, key, name: itemName(it), ic: itemIcon(it), g: itemGlyph(it), n, disabled: combatDisabled(it), desc: it.m ? CR.fxLines(it.m.sk, it.m).concat((it.m.aff || []).map((a) => CR.K(it.m.sk).affixes[a].name)).join('、') : I.desc });
    });
    TM.emit('combat.acts', { A, c }); // DEV-DARK-d：外掛的戰鬥動作（kind 'ext'，自帶 run(目標)；活捉在 js/dark_hunt.js）
    A.push({ id: 'wait', kind: 'wait', name: '待機', ic: 'a_wait', g: '等', desc: '調勻呼吸，疲累 −4。' });
    return A;
  }
  function spend(id, cost, cd) { S.fat = clamp(S.fat + cost, 0, 100); S.combat.cds[id] = cd + 1; }

  function killEnemy(e) {
    e.hp = 0; S.stats.kills++;
    const E = D.ENEMIES[e.id];
    log(e.name + '倒下了。', 'good');
    fx({ t: 'kill', i: e.idx });
    questProgress('kill', e.id);
    if (e.id === 'bandit') banditKilled();
    if (DYN && S.combat.ctx.dyn) DYN.killed(e, S.combat.ctx); // DEV-DYN：匪窩人手、剿匪單計數
    if (LAW && E.law) LAW.killed(e, S.combat.ctx); // 守衛、賞金獵人、黑水殺手（SPEC-02 第 6、5.5、4.3 節）
    if (E.beast) { questProgress('beast'); if (S.world.tide && tideOn()) S.world.tide.kills++; }
    if (E.drop && rnd() < E.drop[1]) S.combat.drops.push({ k: E.drop[0], n: 1 });
    if (hasUnique('kill_heal')) S.hp = Math.min(maxHp(), S.hp + 8);
  }
  // 出手一次。o: mult 倍率、label 名稱、pierce 無視防禦、noArmor 無視護甲、hit 命中修正、sure 必中、crit 會心加成
  function strike(e, o) {
    const c = S.combat; const wt = weaponType(); const lv = D.ENEMIES[e.id].lv;
    if (!o.sure && rnd() > clamp(hitChance() + (o.hit || 0), 0.2, 0.99)) { log('你的' + o.label + '落空了。'); gainProf(wt, 1, lv); fx({ t: 'p_miss', i: e.idx }); return 0; }
    const [a, b] = weaponDmg();
    let d = ri(a, b) * o.mult * (c.next || 1);
    let crit = rnd() < critChance(o.crit);
    if (hasUnique('crit_heavy') && e.intent && e.intent.k === 'heavy' && !e.hitOnce) { crit = true; log('鎮淵古刃：重擊破綻！', 'good'); }
    if (crit) d *= 1.6;
    e.hitOnce = true;
    if (!(o.noArmor || e.brk > 0 || (wt === 'fu' && perk('fu', 25)))) d -= (e.armor / 2) * (c.oil && c.oil.pierce ? CR.K('yao').affixN.pierce : 1); // DEV-CRAFT 透骨
    if (e.guard && !o.pierce) d *= 0.5;
    d = Math.max(1, Math.round(d));
    e.hp -= d;
    log('你以' + o.label + (crit ? '會心一擊，' : '') + '擊中' + e.name + '，造成 ' + d + ' 傷害', crit ? 'good' : '');
    gainProf(wt, 3, lv);
    fx({ t: 'p_hit', i: e.idx, d, crit, hp: Math.max(0, e.hp), kind: wt });
    if (e.hp > 0 && wt === 'dao' && perk('dao', 25) && rnd() < 0.2) { e.bleed = 3; log(e.name + '被劃開一道口子，開始流血。', 'good'); fx({ t: 'e_text', i: e.idx, text: '流血' }); }
    if (e.hp > 0) oddHit(e, d); // DEV-CRAFT2：自己打的兵甲帶的煞異效（吸血、震懾）
    if (e.hp > 0 && c.oil) oilHit(e); // DEV-CAMP 淬毒油照舊；DEV-CRAFT 合成的油照藥效；雨天打折在 oilHit 裡（DEV-WX）
    if (e.hp <= 0) { gainProf(wt, 4, lv); killEnemy(e); }
    return d;
  }
  function useTech(T, tgt) {
    const c = S.combat; spend(T.id, T.cost, T.cd);
    if (T.evade) { c.next = 1.3; log('你腳下一錯，身形游走。'); fx({ t: 'p_text', text: '遊身' }); gainProf('shan', 4); return; }
    if (T.shield) {
      const B = eqBase(S.equip.off);
      let d = Math.round((B.armor || 3) * 1.2 + (attrVal('li') - 10) + profLv('dun') / 10);
      d = Math.max(1, d - (tgt.brk > 0 ? 0 : Math.floor(tgt.armor / 2)));
      tgt.hp -= d; log('盾擊' + tgt.name + '，造成 ' + d + ' 傷害');
      fx({ t: 'p_hit', i: tgt.idx, d, hp: Math.max(0, tgt.hp), kind: 'fu' });
      gainProf('dun', 5, D.ENEMIES[tgt.id].lv);
      if (tgt.hp <= 0) return killEnemy(tgt);
      if (tgt.charged || (tgt.intent && (tgt.intent.k === 'charge' || tgt.intent.k === 'chant'))) { tgt.charged = false; tgt.stag = 1; log(tgt.name + '的蓄力被打斷。', 'good'); fx({ t: 'e_text', i: tgt.idx, text: '打斷' }); }
      return;
    }
    const times = T.times || 1;
    for (let n = 0; n < times; n++) {
      const targets = T.all ? c.enemies.filter((e) => e.hp > 0) : [tgt.hp > 0 ? tgt : c.enemies.find((e) => e.hp > 0)];
      targets.forEach((e) => {
        if (!e || e.hp <= 0) return;
        const d = strike(e, { mult: T.vsBleed && e.bleed > 0 ? T.vsBleed : T.mult, label: T.name, pierce: T.pierce, noArmor: T.noArmor, hit: T.hit, sure: T.sure, crit: T.crit });
        if (d <= 0 || e.hp <= 0) return;
        if (T.brk) { e.brk = T.brk; fx({ t: 'e_text', i: e.idx, text: '破甲' }); }
        if (T.stagger) {
          if (T.sureStagger || !D.ENEMIES[e.id].boss || rnd() < 0.5) { e.stag = 1; e.charged = false; log(e.name + '失去平衡。', 'good'); fx({ t: 'e_text', i: e.idx, text: '失衡' }); }
          else log(e.name + '穩住了。');
        }
      });
    }
    c.next = 1;
  }
  function useSkill(k, tgt) {
    const c = S.combat; const K = D.SKILLS[k]; spend(k, K.cost, K.cd);
    if (k === 'beng') { strike(tgt, { mult: 1.7, label: '崩岩擊', pierce: true }); c.next = 1; }
    else if (k === 'pozhen') {
      c.enemies.filter((e) => e.hp > 0).forEach((e) => {
        strike(e, { mult: 0.9, label: '破陣' });
        if (e.hp > 0 && (e.charged || (e.intent && (e.intent.k === 'charge' || e.intent.k === 'chant')))) { e.charged = false; e.stag = 1; fx({ t: 'e_text', i: e.idx, text: '打斷' }); }
      });
      c.next = 1;
    } else if (k === 'yaying') { log('你退進影子裡。', 'good'); fx({ t: 'p_text', text: '鴉影' }); }
  }
  function enemyAct(e) {
    const c = S.combat; const it = e.intent; e.guard = 0;
    const lv = D.ENEMIES[e.id].lv;
    if (!it) return;
    if (it.k === 'guard') { e.guard = 6; log(e.name + '架起防禦 +6'); fx({ t: 'e_text', i: e.idx, text: '防禦' }); return; }
    if (it.k === 'charge') { e.charged = true; log(e.name + ' 蓄力：下一次出手必為重擊', 'bad'); fx({ t: 'e_text', i: e.idx, text: '蓄力', bad: true }); return; }
    const SP = it.k === 'spell' ? D.ENEMIES[e.id].spell : null; // DEV-MAGIC-e：敵人吟唱（SPEC-MAGIC 10.1）
    if (it.k === 'chant') { e.charged = 'spell'; log(e.name + '開始吟唱〈' + D.ENEMIES[e.id].spell.name + '〉：下一次出手必為施術', 'bad'); fx({ t: 'e_text', i: e.idx, text: '吟唱', bad: true }); return; }
    gainProf('shan', 2, lv);
    fx({ t: 'e_act', i: e.idx });
    if (c.shadow || rnd() < clamp(dodgeChance() + (c.evade || 0), 0, 0.95)) { log('你閃過了' + e.name + '的攻擊。'); fx({ t: 'e_miss', i: e.idx }); return; }
    let d = ri(it.range[0], it.range[1]);
    const ar = armor(); const ac = chestAc();
    d = d * (1 - ar / (ar + 30));
    if (c.defend) {
      d *= hasShield() ? clamp(0.4 - profLv('dun') * 0.002, 0.2, 0.4) : 0.45;
      if (hasShield()) gainProf('dun', 4, lv);
    }
    if (it.k === 'heavy' && ac === 'heavy' && perk('zhong', 25)) d *= 0.85;
    if (!S.equip.main && perk('quan', 25)) d *= 0.85;
    d = Math.max(1, Math.round(d));
    if (c.shield && MG()) { d = MG().absorb(d, e); if (!d) return; } // DEV-MAGIC-a：護盾先扣（擋掉的不判打斷）
    S.hp -= d;
    if (c.chant && MG()) MG().hurt(d, it.k === 'heavy'); // DEV-MAGIC-a：吟唱中真的被扣到生命，判打斷
    if (ac === 'light') gainProf('qing', 2, lv); else if (ac === 'heavy') gainProf('zhong', 2, lv);
    const verb = SP ? '施〈' + SP.name + '〉' : { heavy: '重擊', bleed: '撕咬', poison: '毒咬', drain: '吸血', corrupt: '紅霧撲面' }[it.k] || '攻擊';
    log(e.name + verb + '，你受到 ' + d + ' 傷害', it.k === 'heavy' ? 'bad' : '');
    fx({ t: 'e_hit', i: e.idx, d, heavy: it.k === 'heavy', php: Math.max(0, S.hp) });
    if (S.hp <= 0) { S.stats.cause = e.name + (SP ? '的〈' + SP.name + '〉' : it.k === 'heavy' ? '的重擊' : '的攻擊'); return; }
    if (it.k === 'bleed' && !c.defend) {
      const res = affixSum('bleedres') + (attrVal('xin') - 10) * 3;
      if (rnd() * 100 >= res) { c.bleed = 3; log('你開始流血（3 息）', 'bad'); fx({ t: 'p_text', text: '流血', bad: true }); }
    }
    // DEV-CAMP 祛瘴丸藥力未退：不中沼毒（目前會下毒的只有腐骨沼的沼蛭、沼屍）
    if (it.k === 'poison' && !c.defend && (S.wardUntil || 0) > S.t) log('祛瘴丸的藥力還在，毒沒有入體。', 'good');
    else if (it.k === 'poison' && !c.defend) { c.poison = 3; log('你中毒了（3 息）', 'bad'); fx({ t: 'p_text', text: '中毒', bad: true }); }
    if (it.k === 'drain') { const h = Math.ceil(d / 2); e.hp = Math.min(e.max, e.hp + h); log(e.name + '吸了你的血，回復 ' + h); fx({ t: 'e_heal', i: e.idx, d: h, hp: e.hp }); }
    if (it.k === 'corrupt') { addCorrupt(c.defend ? 1 : 3); fx({ t: 'p_text', text: '侵蝕', bad: true }); }
    if (SP && SP.corrupt) { addCorrupt(c.defend ? SP.corrupt / 2 : SP.corrupt); fx({ t: 'p_text', text: '侵蝕', bad: true }); } // 防禦時減半
    if (c.defend && hasShield() && perk('dun', 25) && e.hp > 0) { const rf = ri(2, 4); e.hp -= rf; log('盾面反震，' + e.name + '受到 ' + rf + ' 傷害'); fx({ t: 'p_hit', i: e.idx, d: rf, hp: Math.max(0, e.hp), kind: 'fu' }); if (e.hp <= 0) killEnemy(e); }
  }
  // kind: attack／tech／skill／defend／item／wait／retreat／potion（舊鍵）／do（行動列 id）
  function combatAction(kind, arg) {
    const c = S.combat; if (!c || S.dead) return;
    const alive = c.enemies.filter((e) => e.hp > 0);
    if (!alive.length) return;
    if (!c.enemies[c.target] || c.enemies[c.target].hp <= 0) c.target = alive[0].idx;
    if (kind === 'do') {
      const a = combatActions().find((x) => x.id === arg); if (!a || a.disabled) return;
      if (a.kind === 'ext') { FX = []; c.defend = false; c.evade = 0; c.shadow = false; a.run(c.enemies[c.target]); return atbHand(AT.act(a.id).w); } // DEV-DARK-d：外掛動作（活捉）
      kind = a.kind; arg = a.kind === 'item' ? S.pack.findIndex((x) => x && skey(x) === a.key) : a.id;
    }
    if (kind === 'potion') { const i = S.pack.findIndex((x) => x && x.k === 'pot_hp'); if (i < 0) { log('身上沒有金創藥水。', 'bad'); return emit(); } arg = i; kind = 'item'; }
    let T = null;
    if (kind === 'tech') { T = techList().find((x) => x.id === arg); if (!T || profLv(T.prof) < T.lv || (c.cds[T.id] || 0) > 0) return; }
    if (kind === 'skill') { arg = arg || 'beng'; const K = D.SKILLS[arg]; if (!K || !K.active || !S.skills.includes(arg) || (c.cds[arg] || 0) > 0) return; }
    if (kind === 'spell' && !(MG() && MG().ready(arg))) return; // DEV-MAGIC-a：熟練門檻、冷卻、氣
    if (kind === 'spell' && MG().ask(arg)) return emit(); // DEV-MAGIC-d：禁術先開確認框
    if (kind === 'item') {
      const it = S.pack[arg]; if (!it || it.k === 'eq' || D.ITEMS[it.k].type !== 'use') return;
      if (combatDisabled(it)) { useItem(arg, true); return emit(); }
      // DEV-CRAFT 速效：戰鬥中使用不耗這一手
      if (useOf(it).aff.includes('suxiao')) { FX = []; if (useItem(arg, true)) log('（速效：不耗這一手）', 'good'); return commit(); }
    }
    FX = [];
    if (kind === 'retreat') {
      if (c.ctx.noRetreat) { log(D.LAW_STR.front.noRetreat, 'bad'); return emit(); } // SPEC-02 10.5：前線不可撤退
      if (c.ctx.spar) { S.retreatSel = []; c.retreatOpen = false; log('你認輸了。'); endCombat('yield'); return commit(); } // 比武：撤退＝認輸，不擲成功率、不丟東西、不扣條【待本地化】
      const dropWt = selWt();
      const p = retreatChance(dropWt);
      // 丟下勾選物品（落在地面）
      S.retreatSel.slice().sort((a, b) => b - a).forEach((i) => { const it = S.pack[i]; if (it) { S.pack[i] = null; dropToGround(it); } });
      const dropped = S.retreatSel.length; S.retreatSel = []; c.retreatOpen = false;
      if (rnd() < p) {
        log('棄物撤退成功' + (dropped ? '（丟下 ' + dropped + ' 格，落在地面）' : '') + '。', 'good');
        gainProf('jiao', 4);
        endCombat('retreat');
        return commit();
      }
      log('撤退失敗！你慢了一步。', 'bad');
      fx({ t: 'p_text', text: '撤退失敗', bad: true });
      c.defend = false; c.evade = 0; c.shadow = false;
      return atbHand(AT.act('retreat').w); // DEV-ATB：失敗＝你的條退到 −20，敵人條不動（§6.2）
    }
    const AA = AT.act(kind === 'tech' ? T.id : kind === 'skill' || kind === 'spell' ? arg : kind);
    c.defend = kind === 'defend';
    c.evade = T && T.evade ? 0.6 : 0;
    c.shadow = kind === 'skill' && arg === 'yaying';
    if (c.shadow) c.retreatBonus += 0.3;
    const tgt = c.enemies[c.target].hp > 0 ? c.enemies[c.target] : alive[0];
    if (kind === 'spell') return MG().cast(arg, tgt); // DEV-MAGIC-a：付 use、吟唱 cast（SPEC-MAGIC 5.4），結算後自己呼叫 atbHand
    if (kind === 'attack') { strike(tgt, { mult: 1, label: '普攻' }); c.next = 1; }
    else if (kind === 'tech') useTech(T, tgt);
    else if (kind === 'skill') useSkill(arg, tgt);
    else if (kind === 'item') useItem(arg, true);
    else if (kind === 'defend') { log(hasShield() ? '你舉起盾。' : '你架起兵器防禦。'); fx({ t: 'p_text', text: '防禦' }); }
    else if (kind === 'wait') { S.fat = clamp(S.fat - 4, 0, 100); const q = MG() ? MG().waitQi() : ''; log('你調勻呼吸，疲累 −4' + q); fx({ t: 'p_text', text: '調息' }); } // DEV-MAGIC-a：有氣條時氣 +2
    else return;
    atbHand(AA.w);
  }
  function victory() {
    const c = S.combat; const ctx = c.ctx;
    const gains = []; let silver = 0;
    S.fat = clamp(S.fat + 3, 0, 100);
    c.enemies.forEach((e) => {
      const E = D.ENEMIES[e.id];
      if (E.beast && !e.caught && !(MG() && !MG().handMul('bo'))) { // DEV-DARK-d：活捉的不剝皮 // DEV-MAGIC-d：兩手都廢，剝不了皮
        let sk = ri(E.skin[0], E.skin[1]); const mt = ri(E.meat[0], E.meat[1]);
        if (sk && perk('bo', 25) && rnd() < 0.5) sk += 1;
        if (sk && rnd() < affixSum('skin') / 100) sk += 1;
        // 剝皮 50：有機會剝出完整獸皮（異獸必出）
        let fine = 0;
        if (sk && perk('bo', 50) && (E.rare || rnd() < 0.5)) { fine = E.rare ? sk : 1; sk -= fine; }
        if (sk) gains.push({ k: 'hide', n: sk });
        if (fine) gains.push({ k: 'hide_fine', n: fine });
        if (mt) gains.push({ k: 'meat', n: mt });
        if (mt && E.rare && D.ITEMS.beast_meat) gains.push({ k: 'beast_meat', n: 1, q: 'blue' }); // DEV-CRAFT2 1.3：異獸肉（異獸掉落，良品起；不擲骰）
        if (E.extra) gains.push({ k: E.extra, n: 1 });
        if (sk || fine) skinDrops().forEach((g) => gains.push(g)); // DEV-CRAFT 2.3：剝皮時低機率得獸膽（世界擲骰，不吃 S.rng）
        if ((sk || fine) && CD.FORGE_SKIN) skinDrops(CD.FORGE_SKIN, 3).forEach((g) => gains.push(g)); // DEV-CRAFT2 2.3、2.4：獸筋、獸血
        if (perk('bo', 75) && (E.rare || rnd() < 0.15)) gains.push({ k: 'beast_core', n: 1 });
        if (sk || fine || mt || E.extra) gainProf('bo', 6, E.lv);
      }
      if (E.silver) silver += ri(E.silver[0], E.silver[1]);
    });
    c.drops.forEach((g) => gains.push(g));
    (ctx.bonus || []).forEach(([k, n]) => gains.push({ k, n }));
    TM.emit('combat.win', { ctx, enemies: c.enemies, gains }); // DEV-HUNT：獵殺計數、獸跡、異獸皮與內丹（處理器可往 gains 加東西）
    (ctx.bonusIt || []).forEach((g) => gains.push(g)); silver += ctx.bonusSilver || 0; // DEV-BLACK：劫道的貨（帶記號的實例）與銀兩
    let title = ctx.type === 'hunt' || c.enemies.some((e) => D.ENEMIES[e.id].beast) ? '狩獵剝皮' : '戰果';
    if (ctx.type === 'rumor') {
      const r = S.rumors.find((x) => x.id === ctx.rid);
      if (r) { const rw = rumorReward(r, ctx.tier || 1); rw.gains.forEach((g) => gains.push(g)); silver += rw.silver; S.stats.rumors++; S.rumors = S.rumors.filter((x) => x.id !== r.id); addRep('crow', 1); title = '傳聞到手'; }
    }
    S.silver += silver; S.stats.maxSilver = Math.max(S.stats.maxSilver, S.silver);
    const names = [];
    let grounded = 0;
    gains.forEach((g) => { names.push(itemName(g) + (g.k === 'eq' ? '' : ' ×' + g.n)); const before = S.ground.items.length; addItem(g); if (S.ground.items.length > before) grounded++; });
    S.loot = { title, items: names, silver, grounded, ctx };
    log('戰鬥勝利' + (silver ? '，得銀 ' + silver + ' 兩' : '') + (names.length ? '；' + names.join('、') : ''), 'good');
    S.combat = null; S.retreatSel = [];
    S.scene = 'loot';
    if (SICK) SICK.combatEnd(); // DEV-SICK：戰後生命低於四成，12 小時內沒處理會化膿
  }
  // 掉寶：良品以上未鑑定
  function lootEq(rarity) {
    const pool = Object.keys(D.BASES).filter((k) => D.BASES[k].slot !== 'bag' && k !== 'blade_rust' && k !== 'robe' && !D.BASES[k].noLoot && !D.BASES[k].reg); // DEV-HUNT：皮件的新基底不進掉寶池；DEV-REGION2：其他大區的基底也不進
    let base = pick(pool);
    if (rarity === 'legend') base = pick(['blade_short', 'saber', 'leather', 'mail', 'amulet']);
    const it = newEq(base, rarity, true);
    if (window.SHL_FAME) window.SHL_FAME.sign(it.eq, { loot: true }); // DEV-FAME-b：古匠、傳奇名匠（世界擲骰，不動 S.rng）
    return it;
  }
  function endCombat(how) {
    const c = S.combat, ctx = c.ctx;
    S.combat = null; S.retreatSel = [];
    if (SICK && !S.dead) SICK.combatEnd();
    if (ctx.type === 'law' && LAW) return LAW.combatEnd(ctx, how, c);
    if (ctx.ext && EXT[ctx.ext]) return EXT[ctx.ext].combatEnd(ctx, how, c); // DEV-MIL
    if (ctx.dyn && DYN && DYN.combatEnd(ctx, how)) return; // DEV-DYN：在動態點或動態事件裡的戰鬥
    if (ctx.type === 'event' && ctx.then) return arrive(ctx.then);
    enterNode(ctx.node);
  }
  function lootDone() {
    const ctx = S.loot && S.loot.ctx; S.loot = null;
    if (ctx && ctx.type === 'law' && LAW) LAW.combatEnd(ctx, 'win');
    else if (ctx && ctx.ext && EXT[ctx.ext]) EXT[ctx.ext].combatEnd(ctx, 'win'); // DEV-MIL
    else if (ctx && ctx.dyn && DYN && DYN.combatEnd(ctx, 'win')) { /* DEV-DYN 接手 */ }
    else if (ctx && ctx.type === 'event' && ctx.then) arrive(ctx.then); else enterNode(S.loc);
    commit();
  }

  // ================= 旅途事件 =================
  // DEV-DYN 10.2：不改遇襲次數。中了以後：獸潮的 60% 獸跡先判；若有合格的路上動態事件，40% 從動態池抽，
  // 否則照舊從 D.EVENTS 抽（流寇營、獸巢所在區塊「劫匪攔路」「異獸蹤跡」權重 ×2；沒有動態點時與現況完全相同）
  function startEvent(dest, edges) {
    if (tideOn() && rnd() < 0.6) { S.event = { id: 'tracks', dest, result: null }; S.scene = 'event'; return; }
    const pool = DYN && edges ? DYN.roadPool(edges, dest) : null;
    if (pool && pool.length && DYN.roadRoll()) { DYN.startRoad(pool, dest, edges); return; } // 40% 用世界擲骰（不吃 S.rng；沒抽中時後面的序列與現況相同）
    const w = DYN && edges ? DYN.evWeights(edges) : null;
    const wid = w ? pickW(w) : null;
    const ev = w ? D.EVENTS.find((e) => e.id === wid) : pick(D.EVENTS);
    S.event = { id: ev.id, dest, result: null };
    S.scene = 'event';
  }
  function eventChoose(k) {
    const ev = S.event; if (!ev || ev.result) return;
    if (ev.id === 'rumor') return rumorChoose(k);
    if (ev.id === 'dyn' && DYN) { DYN.choose(k); return commit(); } // DEV-DYN：動態事件與動態點的面板
    if (ev.ext && EXT[ev.ext]) { EXT[ev.ext].choose(k, ev); return commit(); } // DEV-MIL（盤查加選項時，不認得的選項交回 LAW）
    if (ev.id === 'site' && SITES) { SITES.choose(k); return commit(); } // DEV-NODE：過路費不夠（硬闖／回頭）
    if (ev.law && LAW) { LAW.choose(k); return commit(); }
    const payFee = perk('shuo', 25) ? 8 : 15;
    const res = (t, cls) => { ev.result = t; log(t, cls); };
    const FO = (D.regionDef && ev.dest && D.NODES[ev.dest] ? D.regionDef(ev.dest).foes : null) || {}, BD = FO.bandit || 'bandit'; // DEV-REGION2（F10）：終點在別的大區時換表
    switch (k) {
      case 'pick':
        if (rnd() < 0.45 + profLv('cai') * 0.01) { addItem({ k: 'herb_zx', n: 2 }); addItem({ k: 'leaf_qx', n: 1 }); gainProf('cai', 8, 15); res('採得止血草 ×2、清心葉 ×1', 'good'); }
        else { S.hp -= 6; res('腳下一滑，生命 −6', 'bad'); checkDeath('墜崖'); }
        break;
      case 'dig':
        if (rnd() < 0.4 + profLv('kuang') * 0.01) { const g = rnd() < 0.3 ? 'ore_xs' : 'ore_cu'; addItem({ k: g, n: 1 }); gainProf('kuang', 8, 20); res('搜刮到' + D.ITEMS[g].name + ' ×1', 'good'); }
        else { S.hp -= 8; res('礦口再度崩塌，生命 −8', 'bad'); checkDeath('礦坑崩塌'); }
        break;
      case 'pay':
        if (S.silver < payFee) { res('銀兩不夠，劫匪拔刀了！', 'bad'); startCombat([BD], { type: 'event', node: ev.dest, then: ev.dest }); S.event = null; return commit(); }
        S.silver -= payFee; res('交出 ' + payFee + ' 兩，劫匪放行。');
        break;
      case 'talk': {
        const p = clamp(0.3 + profLv('shuo') * 0.008 + (attrVal('kou') - 10) * 0.05, 0.05, 0.95);
        gainProf('shuo', 8, 15);
        if (rnd() < p) { res('你幾句話說得劫匪心裡發毛，他啐了一口，讓開了路。', 'good'); break; }
        S.event = null; log('話不投機，劫匪拔刀了。', 'bad'); startCombat([BD], { type: 'event', node: ev.dest, then: ev.dest }); return commit();
      }
      case 'fight': S.event = null; startCombat([BD], { type: 'event', node: ev.dest, then: ev.dest }); return commit();
      case 'hunt': S.event = null; gainProf('zong', 5, 10); startCombat([FO.beast || (rnd() < 0.5 ? 'boar' : 'wolf')], { type: 'event', node: ev.dest, then: ev.dest }); return commit();
      case 'drop': {
        let bi = -1, bw = -1; S.pack.forEach((it, i) => { if (it && !boundIt(it) && itemWt(it) > bw) { bw = itemWt(it); bi = i; } });
        if (bi >= 0) { const nm = itemName(S.pack[bi]); S.pack[bi] = null; res('丟下' + nm + '，趁亂逃脫。'); } else res('身無長物，劫匪啐了一口放你走。');
        break;
      }
      case 'detour': passTime(1, { exposure: 'outdoor' }); res('繞路多走了 1 小時。'); break;
      case 'study':
        passTime(1, { exposure: 'outdoor' }); gainProf('jiao', 12);
        if (!S.skills.includes('jixing')) { S.skills.push('jixing'); res('參悟口訣，習得「疾行」，腳力有所長進。', 'good'); }
        else res('參悟口訣，腳力有所長進。');
        break;
      default: res('你離開了。');
    }
    commit();
  }
  function eventDone() {
    const ev = S.event; const d = ev && ev.dest; S.event = null;
    if (ev && ev.ext && EXT[ev.ext]) { EXT[ev.ext].done(ev); return commit(); } // DEV-MIL
    if (ev && ev.law && LAW) { LAW.eventDone(ev); return commit(); }
    if (ev && ev.id === 'site' && SITES) { SITES.eventDone(ev); return commit(); }
    if (ev && ev.id === 'dyn' && DYN) { DYN.eventDone(ev); return commit(); }
    if (ev && !ev.dyn && d) arrive(d); else enterNode(d || S.loc); // 旅途事件結束後抵達城鎮也要過城門
    commit();
  }

  // ================= 介面雜項 =================
  function setOverlay(o) { S.overlay = S.overlay === o ? null : o; emit(); }
  function setProfTab(t) { S.profTab = t; emit(); }
  function setJournalTab(t) { S.journalTab = t; emit(); }
  function sysCamp() {
    if (S.scene === 'wild') return camp();
    log('紮營只能在荒野採集區。', 'bad'); emit();
  }

  // ================= 更新通知 =================
  function commit() { degSync(); if (LAW) LAW.afterAction(); Object.keys(EXT).forEach((k) => EXT[k].after && EXT[k].after()); save(); emit(); } // DEV-MIL：EXT.after
  function emit() {
    if (SITES && SITES.back && SITES.back()) return; // gdtown：鎮內入口——動作做到一半不重畫（畫面不閃到野外）、做完回到鎮上；沒用過鎮內入口時什麼都不做
    if (S && S.overlay === 'furnace' && !furnaceOpenable()) S.overlay = null; // DEV-CRAFT：離開有藥爐的地方，藥爐面板跟著關
    if (S && craftSkOf(S.overlay) && !CR.stationsHere(craftSkOf(S.overlay)).length) S.overlay = null; // DEV-CRAFT2：烹食、打造面板同理
    listeners.forEach((f) => f(S));
  }
  function on(f) { listeners.push(f); }
  function restart(seed, origin) { wipeSave(); newGame(seed === undefined ? (Date.now() & 0xffffffff) : seed, origin); }
  function init(opts) {
    opts = opts || {};
    if (opts.fresh || !load()) newGame(opts.seed !== undefined ? opts.seed : (Date.now() & 0xffffffff), opts.origin);
    else emit();
  }

  return {
    get state() { return S; },
    init, on, restart, save, wipeSave, readRaw, SAVE_KEY,
    fmtTime, fmtClock, fmtDate, dayOf, isNight, seasonOf, ageOf, wakeTime, garrisonName, sPub, riskR, crowd, cityView, questRisk, questTier, briefDanger, dangerMult, phaseOf, paceMult, paceName, wakeLabel, longLeft, onEvent,
    // DEV-TIME（SPEC-TIME 第 1 節共用介面）
    UIC_SHOPS, shopInfo, shopStaff, rowMax, creditPreview, canBasket, dealBasket, sellWhy, tradeTax, // UIC-T1：買賣視窗（js/ui_trade.js）
    Time: TM, weatherAt, isOpen, nextOpen, closedTag, fmtPhase, fmtStamp, minOfDay, dayOfSeason, dayOfYear, yearOf, previewSurvival, stageOf, waitUntil, campRisk, edgeMult, walkHours, walkHoursOf,
    maxHp, carryCap, totalWt, loadBand, speedMult, armor, weaponDmg, weaponType, hitChance, dodgeChance, critChance, bagCap,
    attrVal, attrProgress, profLv, profProgress, perk,
    eqBase, eqValue, itemWt, itemName, itemGlyph, itemIcon, countItem, affixSum, reqUnmet, slotFits,
    clickPack, unequip, useItem, pickupGround, drag, identify, identifyFee, chooseOrigin,
    backToTitle, confirmName, nameErrors, fullName, identity, randomName, fallbackName, wantedPoster,
    place, bld, inBld, known, repOk, repOf, knownFactions, LORE,
    selectDest, travel, travelPreview, riskTier, routeRisk, toMap, enterHere, route, setMapView,
    explore, exploreInfo, exploreChance, wildPoints,
    setTab, setWard, selectShop, setQty, buy, sell, sellPrice, buyPrice, buysHere, rowLocked, shopRows, townPrice, avgPrice, innRest, innSoup, innCost, townHurt, service,
    talk, streetTalk, streetClose, cheapRumor,
    questAct, questsHere, questReady, questReward, questWhere, trackedQuest, activeQuests,
    hearRumor, rumorsHere, traceRumor, investigate, tideInfo,
    aidInfo, aidPatrol,
    craft, canCraftHere, gather, gatherFat, camp, nodeState,
    // DEV-CAMP（SPEC-CAMP）
    stoveInfo, furnaceInfo, furnaceAdd, furnaceTake, furnaceClear, furnaceFill, furnaceBrew, knownRecipes, recipeLack, herbsInPack, isHerb,
    // DEV-CRAFT（SPEC-CRAFT）
    openCraft, craftSkOf, fAt, fBuff, foodBuffs, oddSum,
    furnaceLead, furnaceMethod, furnaceTaste, furnaceRepair, furnaceTeach, openFurnace, useOf, skey, gradeOf, countMat, hasWater, spawnPoints, medBuffSum, Craft: CR,
    lightFire, addWood, campSleep, gatherWood, fireInfo, lightInfo, sleepInfo, burnHours,
    // DEV-WX（SPEC-WX；純函式本體在 SHL_TIME）
    windAt, wxEventAt: wxEvent, wxSince, forecast: (t, n) => TM.forecast(t === undefined ? S.t : t, n), sheltered, stealthMult: (t) => TM.stealthMult(t === undefined ? S.t : t),
    skyInfo, lookSky, clearRoad, blockedEdge, fireBlock, fireBlockText, wxFxMult, wxHitAdd, omenLine, wxTownAdj, wxCampRiskMul, harshWx, aftermathInfo, edgeOpen, windName, evName, wxDayName, wxPoints, wxHerbMax, woodMult, snowpack, rainCoat, wxStatus,
    combatAction, combatActions, combatOrder, handB, quickItem, combatView, combatDecide, takeFx, toggleRetreat, toggleDrop, retreatChance, selWt, setTarget, playerSpeed, lootDone,
    eventChoose, eventDone, setOverlay, setProfTab, setJournalTab, sysCamp,
    guarded, // DEV-FEEL：js/feel.js 包住 UI 的點擊
    // DEV-LAW：js/law.js 用的內部介面（不給 UI 用）
    _attachLaw: (L) => { LAW = L; },
    _attachRoute: (R) => { ROUTE = R; }, // DEV-ROUTE：js/route.js
    _attachSick: (X) => { SICK = X; }, // DEV-SICK：js/sick.js
    _attachDyn: (X) => { DYN = X; }, // DEV-DYN：js/dyn.js
    _attachNpc: (X) => { NPC = X; }, // DEV-NPC：js/npc.js
    _attachBlack: (X) => { BLACK = X; }, markOf, // DEV-BLACK：js/black.js
    _k: { get S() { return S; }, fullMsg, log, rnd, ri, pick, clamp, r2, wrnd, crimeU, v2: V2, passTime, emit, commit, save, startCombat, die, checkDeath, addItem, removeItem, countItem, padPack, newEq, eqBase,
      maxHp, attrVal, profLv, gainProf, repOf, repOk, addRep, townOf, enterNode, retreatChance, fullName, fmtTime, fmtClock, dayOf, phaseOf, bld, inBld, place, known, HOOKS,
      canAdd, nodeState, gatherFat, gatherYield, perk, stackOf, gradeItem, spawnOn, // spawnOn：DEV-WILD-a // DEV-ROUTE 用；stackOf：DEV-BLACK；gradeItem：layout80 城外採集（js/stage3d_e3_outside.js）
      ext: (id, h) => { EXT[id] = h; }, boundIt, // DEV-MIL 用
      sleepToMorning, // DEV-NPC-B1：借宿
      cb: { hand: atbHand, settle: atbSettle, advance: () => AT.advance(S.combat.atb, ATB_H), kill: killEnemy, fx, hitChance, end: endCombat }, // DEV-MAGIC-a：術的戰鬥結算；end：DEV-MAGIC-e 比武用禁術判輸
      // DEV-DYN 用
      arrive, wri, pickW, gameEvent, itemName, lootEq, questProgress, riskR, walkMult, tideOn, inTide, townHurt, seasonOf, weatherAt, routeRisk, priceTable, avgPrice, localBeast, removeMat, newDay, worldTick, loadBand, buysHere, priceBonus, // priceBonus：DEV-SICK 流浪商人
      addRumor, newRumor, addCorrupt, fBuff }, // DEV-SEASON-2：節慶給的傳聞、侵蝕、暖身
    _debug: { season: (on) => SEASON && SEASON.set(on), passTime, sleepFoodCost, addItem, die, startCombat, newEq, gainProf, addRumor, worldTick, lootEq, addRep, addCodex, addCorrupt,
      townTick, newDay, wrnd, tradeTax, HOOKS, craftForce: (f) => { crForce = f || null; }, strike, gatherGrade, skinDrops, rainedYesterday, setNoise: (on) => { NOISE = !!on; }, rnd,
      regionTick, banditKilled, tideDelta, tideTarget, truthW, liveTruth, genQuests, killEnemy, victory,
      dyn: (on) => { if (DYN) DYN.setOn(on); }, // DEV-DYN：測試情境要「沒有動態地點」時明確關掉（不存檔）
      startEvent, // DEV-DYN：AC-DYN-43 直接量遇襲後的抽籤
      forceWeather: (wx) => setForce('wx', wx || undefined), coldRate, exposureOf,
      // DEV-WX 測試強制（不存檔）：forceWind(級, 向)、forceWxEvent({kind, phase, day} | null＝沒有天象 | undefined＝取消)、
      // calmWx(true)＝無風、無天象（SPEC-WX 7.3：舊的手算對照值在這個條件下要完全相同）；calmWx(false) 取消
      forceWind: (lv, dir) => { setForce('wind', lv == null ? undefined : lv); setForce('dir', dir || undefined); },
      forceWxEvent: (ev) => setForce('ev', ev),
      calmWx: (on) => { setForce('wind', on === false ? undefined : 0); setForce('ev', on === false ? undefined : null); },
      wxReset: () => TM._force({}), wxAfterPass, wxBoundary,
      // 測試用：在副本上連續結算多段（不取整、不改 S），驗「一次結算＝分段結算」（AC 6）
      simulate: (pieces, opts) => { const st = { t: S.t, food: S.food, fat: S.fat, cold: S.cold || 0, hp: S.hp, fire: S.fire, fireUntil: S.fireUntil || 0 }; pieces.forEach((h) => settle(st, Math.round(h * 60), opts || {}, false)); return st; } },
  };
})();
