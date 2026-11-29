/* 《山海錄》時間骨幹（DEV-TIME；依據 docs/specs/SPEC-TIME.md v0.5 第 2–4、8、9 節）
 * 這裡只放「不碰遊戲狀態」的純函式、事件匯流排與修正器：
 *   曆法（minOfDay／phaseOf／dayOf／seasonOf／dayOfSeason／dayOfYear／yearOf）、
 *   天候（weatherAt，種子由呼叫端傳入，不吃 S.rng）、換季寒意基準 sEff、營業時段判定、
 *   Time.on(event, fn)／Time.emit、Time.mod(kind, fn)。
 * 切片結算（passTime）要改 S，放在 game.js；game.js 一律呼叫這裡，不另寫第二份鐘點或天氣邏輯。
 */
'use strict';

window.SHL_TIME = (function () {
  const D = window.SHL_DATA;
  const T = D.TIME;

  // ================= 曆法（2.2、2.3） =================
  function minOfDay(t) { return ((t % 1440) + 1440) % 1440; }
  function phaseOf(t) {
    const m = minOfDay(t);
    return m >= 300 && m < 480 ? 'dawn' : m >= 480 && m < 1020 ? 'day' : m >= 1020 && m < 1200 ? 'dusk' : 'night';
  }
  function dayOf(t) { return Math.floor(t / 1440) + 1; }
  function seasonOf(t) { return Math.floor((dayOf(t) - 1) / T.SEASON_DAYS) % 4; }
  function dayOfSeason(t) { return ((dayOf(t) - 1) % T.SEASON_DAYS) + 1; }
  function dayOfYear(t) { return ((dayOf(t) - 1) % T.YEAR_DAYS) + 1; }
  function yearOf(t) { return Math.floor((dayOf(t) - 1) / T.YEAR_DAYS); }

  // 4 換季過渡：每季第 26–30 日 S_eff = floor((S_cur + S_next)/2 + 0.5)；其餘 S_cur
  function sEff(t) {
    const s = seasonOf(t), cur = T.SEASON_COLD[s];
    if (dayOfSeason(t) < T.EVE_DAY) return cur;
    return Math.floor((cur + T.SEASON_COLD[(s + 1) % 4]) / 2 + 0.5);
  }

  // ================= 天候（3.2） =================
  // 天候日從 05:00 起算（向負無限取整）：00:00–05:00 仍屬前一個天候日
  function wdayOf(t) { return Math.floor((t - T.WX_DAY_START) / 1440); }
  // mulberry32(seed ⊕ imul(wday, 0x9E3779B1)) 的第一個輸出 ÷ 2^32；與 S.rng 完全無關
  function hash01(seed, wday) {
    let a = ((seed >>> 0) ^ Math.imul(wday | 0, 0x9e3779b1)) >>> 0;
    let t = (a = (a + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // ================= DEV-WX：天況 8 種、風、連日天象（SPEC-WX 第 1–4、7 節） =================
  // 全部是「種子＋天候日」的純函式：不吃 S.rng、不存檔、不改任何遊戲狀態；讀檔重算結果相同（SPEC-WX 7.1）。
  // （內部的 memo 只是快取：同樣的輸入永遠算出同樣的值。）
  // 對外有兩種呼叫法，用參數個數分辨：
  //   帶種子：weatherAt(seed, t)、windAt(seed, t)、wxEventAt(seed, t)、wxSince(seed, kind, t)、forecast(seed, t, days)
  //   不帶種子：weatherAt(t)、windAt(t)、wxEventAt(t)、wxSince(kind, t)、forecast(t, days)、stealthMult(t)
  //     → 用 setSeedSource 註冊的目前存檔種子（game.js 註冊 () => S.seed），並套用只給測試的 _force（不存檔）。
  // SPEC-TIME 原有的 weatherAt(seed, t) 寫法與結果意義不變（多了連日天象的覆蓋）。
  const X = D.WX || {};
  // 與天況無關的另一條雜湊串流：stream 不同就是不同的骰子（仍是 mulberry32 第一個輸出）
  function hashK(seed, a, stream) { return hash01(((seed >>> 0) ^ Math.imul((stream | 0) + 1, 0x85ebca6b)) >>> 0, a); }
  function seasonOfW(wday) { return (((Math.floor(wday / T.SEASON_DAYS)) % 4) + 4) % 4; }
  function pickIdx(w, u) {
    const tot = w.reduce((a, b) => a + b, 0); let acc = 0; u *= tot;
    for (let i = 0; i < w.length; i++) { acc += w[i]; if (u < acc) return i; }
    for (let i = w.length - 1; i >= 0; i--) if (w[i] > 0) return i; // 只有浮點誤差會走到這裡：取最後一個權重 > 0 的
    return 0;
  }
  // ---- 第 1 節：抽到的天況（8 種，SPEC-TIME 3.2 的 hash01 骰子不變）。
  // 陰天隔天降水權重 ×1.5，其餘日子 ×k（多出、少掉的給晴），使一季的降水期望天數與權重表相同（D.WX.OVERCAST_RAIN）。
  // 這一條改掉了 SPEC-TIME「逐日獨立」（SPEC-WX 第 8 節題 1 甲）：今天只看「昨天抽到的是不是陰」。
  const baseMemo = new Map(); // seed → [wday 0..n 抽到的天況]；wxWeight 修正器變動時清空（見 mod／unmod）
  function weightsFor(wday, prevOvercast) {
    const season = seasonOfW(wday), ctx = { wday, season };
    const w = T.WX_WEIGHT[season].map((x, i) => x * modMul('wxWeight', Object.assign({ wx: T.WX_ORDER[i] }, ctx)));
    const B = X.OVERCAST_RAIN || 1; if (B === 1) return w;
    const iOc = T.WX_ORDER.indexOf('overcast'), tot = w.reduce((a, b) => a + b, 0), pOc = tot && iOc >= 0 ? w[iOc] / tot : 0;
    const m = prevOvercast ? B : (1 - pOc * B) / (1 - pOc || 1);
    let moved = 0;
    (X.PRECIP || []).forEach((k) => { const i = T.WX_ORDER.indexOf(k); if (i >= 0) { moved += w[i] * (1 - m); w[i] *= m; } });
    w[0] = Math.max(0, w[0] + moved); // WX_ORDER[0]＝晴
    return w;
  }
  function weatherBase(seed, wday) {
    if (wday <= 0) return 'clear'; // B8：開局那一天固定晴
    let arr = baseMemo.get(seed);
    if (!arr) { arr = ['clear']; baseMemo.set(seed, arr); }
    for (let d = arr.length; d <= wday; d++) arr.push(T.WX_ORDER[pickIdx(weightsFor(d, arr[d - 1] === 'overcast'), hash01(seed, d))]);
    return arr[wday];
  }
  // ---- 第 2 節：抽到的風（級與向），每個天候日另外抽一次，跟天況分開
  function windDraw(seed, wday) {
    const W = X.WIND; if (!W || wday <= 0) return { level: 0, dir: 'E' }; // 開局那天無風
    const s = seasonOfW(wday);
    return { level: pickIdx(W.LEVEL_W[s], hashK(seed, wday, 1)), dir: W.DIRS[pickIdx(W.DIR_W[s], hashK(seed, wday, 2))] };
  }
  // ---- 第 3 節：季節性的連日天象（颶風、寒流、雷雨季、熱旱），每年排一次程（同種子同年永遠同一張表）
  const KIND_ID = { typhoon: 0, cold: 1, thunder: 2, drought: 3, redmist: 4 };
  const schedMemo = new Map();
  function yearSchedule(seed, y) {
    const key = seed + '|' + y; if (schedMemo.has(key)) return schedMemo.get(key);
    const out = [], Y0 = y * T.YEAR_DAYS, Y1 = Y0 + T.YEAR_DAYS - 1;
    (X.ORDER || []).forEach((kind) => {
      const C = X.EVENTS[kind], k = KIND_ID[kind], n = pickIdx(C.count, hashK(seed, y, 10 + k * 4));
      for (let i = 0; i < n; i++) {
        for (let a = 0; a < 12; a++) { // 最多試 12 個起點，排不進去就這一年少一次
          const r = y * 64 + i * 16 + a;
          const len = C.strike[0] + Math.floor(hashK(seed, r, 11 + k * 4) * (C.strike[1] - C.strike[0] + 1));
          const s0 = Y0 + C.from + Math.floor(hashK(seed, r, 12 + k * 4) * (C.to - C.from));
          const e = { kind, omenStart: s0 - C.omen, strikeStart: s0, strikeEnd: s0 + len - 1, afterEnd: s0 + len - 1 + C.after };
          if (e.omenStart < Math.max(Y0, X.NO_EVENT_BEFORE || 0) || e.afterEnd > Y1) continue;
          if (out.some((o) => e.omenStart <= o.afterEnd + 1 && o.omenStart <= e.afterEnd + 1)) continue; // 兩件之間至少隔 1 日
          out.push(e); break;
        }
      }
    });
    out.sort((a, b) => a.omenStart - b.omenStart);
    schedMemo.set(key, out);
    return out;
  }
  function seasonalAt(seed, wday) {
    if (wday < 0) return null;
    return yearSchedule(seed, Math.floor(wday / T.YEAR_DAYS)).find((e) => wday >= e.omenStart && wday <= e.afterEnd) || null;
  }
  function phaseIn(e, wday) {
    const ph = wday < e.strikeStart ? 'omen' : wday <= e.strikeEnd ? 'strike' : 'after';
    const day = ph === 'omen' ? wday - e.omenStart + 1 : ph === 'strike' ? wday - e.strikeStart + 1 : wday - e.strikeEnd;
    return { kind: e.kind, phase: ph, day, omenStart: e.omenStart, strikeStart: e.strikeStart, strikeEnd: e.strikeEnd, afterEnd: e.afterEnd };
  }
  // ---- 3.5 紅霧潮：灰窯原連續 2 日以上吹西風（有風以上）。第 1 個西風日＝前兆，其後每個西風日都在來襲，
  // 風一轉向就結束，再留 2 日過後。季節性天象的前兆到過後期間不算（那幾天的風被蓋過了）。
  function westy(seed, wday) {
    if (wday < (X.NO_EVENT_BEFORE || 0) || seasonalAt(seed, wday)) return false;
    const w = windDraw(seed, wday); return w.dir === 'W' && w.level >= 1;
  }
  // DEV-BAL1（數值抽查 1129 問題 6）：頻率上限。一年最多 maxPerYear 次（以來襲第 1 天所在的年算；超過的那幾段西風不起紅霧）、
  // 每次來襲最多 maxStrike 天（之後還在吹的西風日改算過後，過後 2 日從封頂的最後一天算起）。
  // 仍只看種子（風與季節性排程），不吃 S.rng、不存檔；schedMemo 同款的快取只為了快，讀檔重算結果相同。
  // 每件：omenStart＝第 1 個西風日、strikeStart＝隔天、strikeEnd＝min(連續西風的最後一天, strikeStart＋maxStrike−1)、
  //   afterEnd＝strikeEnd＋after；until＝實際生效的最後一天（過後期間只要「這段西風之後」又起西風就提早結束，同原規則）
  const rmMemo = new Map();
  function redmistYear(seed, y) {
    const key = seed + '|' + y; if (rmMemo.has(key)) return rmMemo.get(key);
    const C = X.EVENTS && X.EVENTS.redmist, out = [];
    if (C && y >= 0) {
      const Y0 = y * T.YEAR_DAYS, Y1 = Y0 + T.YEAR_DAYS - 1;
      const maxN = C.maxPerYear == null ? Infinity : C.maxPerYear, maxS = C.maxStrike == null ? Infinity : C.maxStrike;
      let d = Y0 - 1; // 前兆日 d、來襲第 1 天 d+1 落在 [Y0, Y1] 的算這一年
      if (westy(seed, d - 1)) while (westy(seed, d)) d++; // 更早起頭的那段西風算去年的
      for (; d <= Y1 - 1; d++) {
        if (!westy(seed, d)) continue;
        let b = d; while (westy(seed, b + 1)) b++; // [d, b]＝一段連續西風
        if (b > d && out.length < maxN) { // 只吹一天不算
          const s0 = d + 1, e0 = Math.min(b, s0 + maxS - 1);
          let nx = b + 1; while (nx <= e0 + C.after && !westy(seed, nx)) nx++; // 下一個西風日（過後在它前一天結束）
          out.push({ kind: 'redmist', omenStart: d, strikeStart: s0, strikeEnd: e0, afterEnd: e0 + C.after, until: Math.min(e0 + C.after, nx - 1) });
        }
        d = b;
      }
    }
    rmMemo.set(key, out);
    return out;
  }
  function redmistAt(seed, wday) {
    if (wday < 0 || seasonalAt(seed, wday)) return null;
    const y = Math.floor(wday / T.YEAR_DAYS);
    for (const yy of [y, y - 1]) {
      const e = redmistYear(seed, yy).find((x) => wday >= x.omenStart && wday <= x.until);
      if (e) return phaseIn(e, wday);
    }
    return null;
  }
  // 某天候日的連日天象（季節性優先於紅霧潮）；沒有就 null
  function eventAtWday(seed, wday) { const e = seasonalAt(seed, wday); return e ? phaseIn(e, wday) : redmistAt(seed, wday); }
  // 3.4 雷雨季的午後雷陣雨：當天 [開始分, 結束分)（14:00 起 2–3 小時）
  function stormWindow(seed, wday) { const C = X.THUNDER; const h = C.HOURS[0] + Math.floor(hashK(seed, wday, 4) * (C.HOURS[1] - C.HOURS[0] + 1)); return [C.FROM, C.FROM + h * 60]; }
  function inStorm(seed, t, ev) {
    if (!ev || ev.kind !== 'thunder' || ev.phase !== 'strike') return false;
    const w = stormWindow(seed, wdayOf(t)), m = minOfDay(t); return m >= w[0] && m < w[1];
  }
  // 7.5 地點的天候差異（SPEC-TIME 預留欄位 wxOverride）：from 列的天況以機率 p 改成 to；只用在玩家所在地點（weatherHere）
  function localOverride(seed, wday, wx, loc) {
    const L = loc && D.WILDS && D.WILDS[loc]; const O = L && L.wxOverride;
    if (!O || !O.from.includes(wx)) return wx;
    return hashK(seed, wday, 6) < O.p ? O.to : wx;
  }
  // 天況：連日天象來襲時蓋過抽到的天況（颶風＝大雨、熱旱＝晴、雷雨季午後＝大雨、寒流不起霧）；霧只在 05:00–10:00（大霧整日）
  function wxWith(seed, t, ev, loc) {
    const wd = wdayOf(t); let w = localOverride(seed, wd, weatherBase(seed, wd), loc);
    if (ev && ev.phase === 'strike') {
      if (ev.kind === 'typhoon') w = 'downpour';
      else if (ev.kind === 'drought') w = 'clear';
      else if (ev.kind === 'cold' && (w === 'fog' || w === 'heavyfog')) w = 'clear';
      else if (ev.kind === 'thunder' && inStorm(seed, t, ev)) w = 'downpour';
    } else if (ev && ev.phase === 'omen' && ev.kind === 'typhoon') w = 'overcast'; // 颶風前兆：悶熱、怪雲
    if (w !== 'fog') return w;
    const m = minOfDay(t);
    return m >= T.WX_DAY_START && m < T.FOG_END ? 'fog' : 'clear';
  }
  // 風：連日天象來襲時蓋過抽到的風（颶風＝狂風、寒流＝北風、熱旱最多有風、紅霧潮＝西風）；寒流前兆日 17:00 起轉北
  function windWith(seed, t, ev) {
    const wd = wdayOf(t), w = windDraw(seed, wd); let lv = w.level, dir = w.dir;
    if (ev && ev.phase === 'strike') {
      if (ev.kind === 'typhoon') { lv = 3; dir = hashK(seed, wd, 5) < 0.5 ? 'E' : 'S'; }
      else if (ev.kind === 'cold') { lv = Math.max(lv, X.COLDWAVE.WIND_MIN); dir = 'N'; }
      else if (ev.kind === 'drought') lv = Math.min(lv, 1);
      else if (ev.kind === 'redmist') { lv = Math.max(lv, 1); dir = 'W'; }
      else if (ev.kind === 'thunder' && inStorm(seed, t, ev)) lv = Math.max(lv, 1);
    } else if (ev && ev.phase === 'omen') {
      if (ev.kind === 'typhoon') lv = 0; // 悶熱無風
      else if (ev.kind === 'cold') { const m = minOfDay(t); if (m >= 1020 || m < T.WX_DAY_START) { dir = 'N'; lv = Math.max(lv, 1); } }
    }
    return { level: lv, dir };
  }
  // ---- 測試用強制（只給 _debug；不存檔；正常遊戲永遠沒有）：wx＝天況、wind＝風級、dir＝風向、ev＝連日天象（null＝沒有）
  let seedSrc = null; const FORCE = {};
  function setSeedSource(fn) { seedSrc = fn; }
  function curSeed() { return seedSrc ? seedSrc() >>> 0 : 0; }
  function force(o) { Object.keys(FORCE).forEach((k) => delete FORCE[k]); Object.assign(FORCE, o || {}); }
  function forced() { return Object.assign({}, FORCE); }
  function evBound(t) { return 'ev' in FORCE ? (FORCE.ev ? Object.assign({ day: 1 }, FORCE.ev) : null) : eventAtWday(curSeed(), wdayOf(t)); }

  // ---------- 對外：接口純函式（其他包請用這些查天氣） ----------
  // weatherAt(seed, t)／weatherAt(t)：該時刻的天況 id（D.TIME.WX_ORDER 之一），已含連日天象的覆蓋與霧的時段
  function weatherAt(a, b) { return b !== undefined ? wxWith(a, b, eventAtWday(a, wdayOf(b))) : weatherHere(a); }
  // weatherHere(t, loc)：玩家所在地點的「當地」天況（多套該地點的 wxOverride）；不帶種子、會套測試強制
  function weatherHere(t, loc) { return FORCE.wx || wxWith(curSeed(), t, evBound(t), loc); }
  // windAt(seed, t)／windAt(t) → { level: 0–3（無風、有風、大風、狂風）, dir: 'E'|'S'|'W'|'N' }
  function windAt(a, b) {
    if (b !== undefined) return windWith(a, b, eventAtWday(a, wdayOf(b)));
    const w = windWith(curSeed(), a, evBound(a));
    if (FORCE.wind != null) w.level = FORCE.wind;
    if (FORCE.dir) w.dir = FORCE.dir;
    return w;
  }
  // wxEventAt(seed, t)／wxEventAt(t) → null 或 { kind, phase: 'omen'|'strike'|'after', day（該段第幾天，1 起算）,
  //   omenStart, strikeStart, strikeEnd, afterEnd（都是天候日 wday，天候日 05:00 換）}
  function wxEventAt(a, b) { return b !== undefined ? eventAtWday(a, wdayOf(b)) : evBound(a); }
  // wxSince(seed, kind, t)／wxSince(kind, t)：距離上一次該天象「來襲」結束過了幾個天候日（來襲最後一天的隔天＝1）；
  // 正在來襲時回報的是「再上一次」；從沒發生過回傳 Infinity。kind：'typhoon'|'cold'|'drought'|'thunder'|'redmist'
  function wxSince(a, b, c) {
    const seed = c !== undefined ? a : curSeed(), kind = c !== undefined ? b : a, t = c !== undefined ? c : b;
    const wd = wdayOf(t); if (wd < 1) return Infinity;
    const cur = eventAtWday(seed, wd); const lim = cur && cur.kind === kind && cur.phase === 'strike' ? cur.strikeStart : wd;
    if (kind === 'redmist') { // DEV-BAL1：照有上限的紅霧潮排程找上一次來襲的最後一天
      for (let y = Math.floor(wd / T.YEAR_DAYS); y >= 0; y--) {
        const L = redmistYear(seed, y).filter((e) => e.strikeEnd < lim);
        if (L.length) return wd - L[L.length - 1].strikeEnd;
      }
      return Infinity;
    }
    for (let y = Math.floor(wd / T.YEAR_DAYS); y >= 0; y--) {
      const L = yearSchedule(seed, y).filter((e) => e.kind === kind && e.strikeEnd < lim);
      if (L.length) return wd - L[L.length - 1].strikeEnd;
    }
    return Infinity;
  }
  // forecast(seed, t, days)／forecast(t, days)：明天起幾個天候日的 [{ wday, day（曆日）, weather（該日 05:00 的天況）,
  //   storm（午後有雷陣雨）, wind（正午的 {level, dir}）, event（同 wxEventAt）}]；看天色與鴉巢用，一定準（第 8 節題 5 甲）
  function forecast(a, b, c) {
    const seed = c !== undefined ? a : curSeed(), t = c !== undefined ? b : a, days = c !== undefined ? c : b;
    const out = [], wd0 = wdayOf(t);
    for (let i = 1; i <= (days | 0); i++) {
      const wd = wd0 + i, t5 = wd * 1440 + T.WX_DAY_START, ev = eventAtWday(seed, wd);
      out.push({ wday: wd, day: dayOf(t5), weather: wxWith(seed, t5, ev), storm: !!(ev && ev.kind === 'thunder' && ev.phase === 'strike'), wind: windWith(seed, t5 + 420, ev), event: ev });
    }
    return out;
  }
  // 潛行接口（SPEC-WX 第 5 節「潛行與壞事」）：被看見的機率倍率＝大霧 0.6、大雨 0.75，黑夜再 ×0.7（初值 D.WX.STEALTH）。
  // 只提供查詢，本包不改任何現有判定。stealthMult(seed, t)／stealthMult(t)
  function stealthMult(a, b) {
    const t = b !== undefined ? b : a, wx = b !== undefined ? weatherAt(a, b) : weatherHere(a), C = X.STEALTH || {};
    return (C[wx] || 1) * (phaseOf(t) === 'night' ? C.night || 1 : 1);
  }
  // sheltered(st)：st.loc 有天然遮蔽（D.WILDS／DUNGEONS 的 shelter 欄：礦坑口、古窯、祭窟外），或已在此地搭了油布棚（st.tarpAt === st.loc）
  function naturalShelter(loc) { const L = (D.WILDS && D.WILDS[loc]) || (D.DUNGEONS && D.DUNGEONS[loc]) || {}; return !!L.shelter; }
  function sheltered(st) { return !!st && (naturalShelter(st.loc) || (!!st.tarpAt && st.tarpAt === st.loc)); }

  // ================= 營業（8.1） =================
  // 回傳 [開, 關]（分鐘）；24 小時營業回傳 null
  function hoursOf(B) { if (!B) return null; return B.hours || T.HOURS[B.type] || null; }
  // 基本判定：minOfDay 落在 [開, 關)；跨午夜用 m ≥ 開 || m < 關
  function inHours(h, t) {
    if (!h) return true;
    const m = minOfDay(t), o = h[0], c = h[1];
    return o <= c ? m >= o && m < c : m >= o || m < c;
  }

  // ================= 事件（9.1） =================
  const subs = {};
  function on(ev, fn) { (subs[ev] = subs[ev] || []).push(fn); return fn; }
  function off(ev, fn) { if (subs[ev]) subs[ev] = subs[ev].filter((f) => f !== fn); }
  // 同一事件按註冊順序呼叫；v0.1 處理器不得中斷 passTime（例外只記在主控台，不往外丟）
  function emit(ev, data) {
    (subs[ev] || []).slice().forEach((f) => { try { f(data, ev); } catch (e) { console.error('[Time.on ' + ev + ']', e); } });
  }

  // ================= 修正器（9.2） =================
  // 純函式，回傳值疊加：加法類相加、乘法類相乘；shopHours 為覆寫類（後註冊者優先，回傳 undefined 表示不覆寫）
  const mods = {};
  function mod(kind, fn) { (mods[kind] = mods[kind] || []).push(fn); if (kind === 'wxWeight') baseMemo.clear(); return fn; }
  function unmod(kind, fn) { if (mods[kind]) mods[kind] = mods[kind].filter((f) => f !== fn); if (kind === 'wxWeight') baseMemo.clear(); }
  function modMul(kind, ctx) { let v = 1; (mods[kind] || []).forEach((f) => { const r = f(ctx); if (typeof r === 'number') v *= r; }); return v; }
  function modAdd(kind, ctx) { let v = 0; (mods[kind] || []).forEach((f) => { const r = f(ctx); if (typeof r === 'number') v += r; }); return v; }
  function modOverride(kind, ctx) { let v; (mods[kind] || []).forEach((f) => { const r = f(ctx); if (r !== undefined) v = r; }); return v; }
  function hasMods(kind) { return !!(mods[kind] && mods[kind].length); }

  return { minOfDay, phaseOf, dayOf, seasonOf, dayOfSeason, dayOfYear, yearOf, sEff, wdayOf, hash01, hashK, weatherBase, weatherAt, hoursOf, inHours,
    on, off, emit, mod, unmod, modMul, modAdd, modOverride, hasMods,
    // DEV-WX 接口（SPEC-WX；說明見上方各函式註解）
    windAt, wxEventAt, wxSince, forecast, stealthMult, sheltered, naturalShelter, weatherHere, windDraw, yearSchedule, redmistYear, stormWindow,
    setSeedSource, _force: force, _forced: forced };
})();
