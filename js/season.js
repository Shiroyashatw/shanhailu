/* 《山海錄》讀季節表（DEV-SEASON-1；依據 docs/specs/SPEC-SEASON.md 3.2）
 * 全部是純函式：只讀 D.SEASON、曆法與天候排程，不吃 S.rng、不存檔。
 * 測試開關 set(false)（_debug.season(false)）：表回到「只有既有三條規則」（春藥 +1、冬藥 −1、秋獸跡 +1；DYN 倍率照舊），
 *   其餘中性：市價、伏擊、獸潮間隔都是 1，沒有山豬／沼蛭的冬季 −1，也不看採集點自己的 s。
 * 在 js/time.js、js/sites.js、js/season_data.js 之後，js/game.js 之前載入。 */
'use strict';

window.SHL_SEASON = (function () {
  const D = window.SHL_DATA, TM = window.SHL_TIME, SD = D.SEASON;
  if (!SD) return null;
  let on = true;
  const DEF = () => SD.REGION.default;
  function region(loc) { const S = window.SHL_SITES; return (loc && S && S.blockOf(loc)) || 'gd'; } // 城鎮、驛站都是 gd
  // 先查分區，沒有就查 default；回傳該季那一格（path 例 'YIELD.herb'）
  function cell(path, loc, t) {
    const get = (R) => path.split('.').reduce((o, k) => (o ? o[k] : undefined), R);
    const R = SD.REGION[region(loc)], a = (R && get(R)) || get(DEF());
    return a ? a[TM.seasonOf(t)] : undefined;
  }
  // 每點每日上限的加減：點自己的 s 取代類的加減；獸跡再加依敵人的 TRACK
  function yieldAdd(p, loc, t) {
    if (!on) return (DEF().YIELD[p.kind] || [0, 0, 0, 0])[TM.seasonOf(t)];
    if (p.s) return p.s[TM.seasonOf(t)];
    return (cell('YIELD.' + p.kind, loc, t) || 0) + (p.kind === 'track' && p.enemy ? cell('TRACK.' + p.enemy, loc, t) || 0 : 0);
  }
  function capOf(p, loc, t) { return p.max + yieldAdd(p, loc, t); } // 這季的基本上限（不含天象、獸潮、行會加成）
  function catOf(it) {
    const k = it.k, C = SD.CAT;
    return Object.keys(C).find((c) => (C[c].list && C[c].list.includes(k)) || (C[c].sk && it.m && C[c].sk.includes(it.m.sk))) ||
      Object.keys(C).find((c) => C[c].cls && C[c].cls.includes(D.ITEM_CLASS[k])) || null;
  }
  // 寒流過後 days 日（天候日）
  function coldAfter(t) {
    const A = SD.COLD_AFTER, w = TM.wdayOf(t);
    for (let k = 0; k <= A.days; k++) { const e = TM.wxEventAt(t - k * 1440); if (e && e.kind === 'cold' && w > e.strikeEnd && w <= e.strikeEnd + A.days) return true; }
    return false;
  }
  // 市價倍率（買賣同乘）。第 BLEND_FROM–30 日取本季與下季的平均；other＝同一處已乘的事件倍率，乘積夾 CLAMP（回傳的是季節這一項）
  function priceMult(it, loc, t, other) {
    if (!on) return 1;
    if (typeof it === 'string') it = { k: it };
    if (!it || it.k === 'eq') return 1;
    const c = catOf(it); let m = 1;
    if (c) {
      const R = SD.REGION[region(loc)], a = (R && R.PRICE && R.PRICE[c]) || DEF().PRICE[c], s = TM.seasonOf(t);
      m = TM.dayOfSeason(t) >= SD.BLEND_FROM ? (a[s] + a[(s + 1) % 4]) / 2 : a[s];
    }
    if (SD.COLD_AFTER.k.includes(it.k) && coldAfter(t)) m *= SD.COLD_AFTER.mult;
    if (m === 1) return 1;
    const o = other || 1;
    return Math.max(SD.CLAMP[0], Math.min(SD.CLAMP[1], m * o)) / o;
  }
  function ambushMul(enemy, loc, t) { return on && enemy ? cell('AMBUSH.' + enemy, loc, t) || 1 : 1; }
  function tideGap(t) { return on ? cell('TIDE_GAP', null, t) || 1 : 1; }
  // 換季日誌（UI-SEASON 沒做時的退路，7.5）：只列倍率不是 1、加減不是 0 的類
  const CAT_NAME = { food: '糧', med: '藥', pelt: '皮', fuel: '柴', iron: '鐵', salt: '鹽' }, YIELD_NAME = { herb: '藥叢', ore: '礦脈', track: '獸跡' };
  function changeLine(s) {
    if (!on) return '';
    const t = s * D.TIME.SEASON_DAYS * 1440 + 480, P = DEF().PRICE, up = [], dn = [], more = [];
    Object.keys(P).forEach((c) => { const m = P[c][s]; if (m > 1) up.push(CAT_NAME[c] + '價'); else if (m < 1) dn.push(CAT_NAME[c] + '價'); });
    Object.keys(DEF().YIELD).forEach((k) => { const v = cell('YIELD.' + k, null, t); if (v) more.push(YIELD_NAME[k] + (v > 0 ? '多了' : '少了')); });
    const left = (e) => Object.keys(D.WILDS).some((id) => D.WILDS[id].points.some((p) => p.kind === 'track' && p.enemy === e && capOf(p, id, t) > 0));
    Object.keys(DEF().TRACK).forEach((e) => { const v = cell('TRACK.' + e, null, t); if (v < 0) more.push(D.ENEMIES[e].name + (left(e) ? '的蹤跡少了' : '沒了蹤影')); });
    const a = [up.length ? up.join('、') + '漲了' : '', dn.length ? dn.join('、') + '跌了' : ''].filter(Boolean).join('，');
    return '入' + D.SEASONS[s] + '了' + (a || more.length ? '：' + [a, more.join('，')].filter(Boolean).join('；') + '。' : '。');
  }
  // 店裡價格旁的小字：季名＋貴／便宜（不看過渡、不看寒流，只看當季這類的倍率）
  function tag(it, loc, t) {
    if (!on || !it || it.k === 'eq') return '';
    const c = catOf(it); if (!c) return '';
    const m = cell('PRICE.' + c, loc, t);
    return m > 1 ? D.SEASONS[TM.seasonOf(t)] + '貴' : m < 1 ? D.SEASONS[TM.seasonOf(t)] + '便宜' : '';
  }
  // ================= DEV-SEASON-2：作息（第 7 節） =================
  const festDef = (id) => SD.FEST.find((F) => F.id === id);
  // 某場節慶在 t 時進行中的那一次：回傳 { start, end, day }（day＝祭日 00:00）；不在就 null。祭最長 31 小時，往回看 2 日
  function festSpan(id, t) {
    const F = festDef(id); if (!F) return null;
    for (let k = 0; k <= 2; k++) {
      const day = (TM.dayOf(t) - 1 - k) * 1440;
      if (TM.seasonOf(day) !== F.season || TM.dayOfSeason(day) !== F.dayOfSeason) continue;
      const start = day + F.startMin, end = start + F.durationH * 60;
      if (t >= start && t < end) return { start, end, day };
    }
    return null;
  }
  const hasHours = (B) => { const h = TM.hoursOf(B); return !!h && !B.black && h[0] < h[1]; }; // 黑市、跨午夜、24 小時的不管
  // 7.1＋7.2：這時段關門回傳 false；其餘 undefined（不回傳 true，跟颱風提早關、出缺、黑市的覆寫不衝突）
  function hours(B, t, bid) {
    if (!on || !B || !hasHours(B)) return undefined;
    const m = TM.minOfDay(t), s = TM.seasonOf(t);
    if (SD.HOURS.some((r) => r.season.includes(s) && r.types.includes(B.type) && m >= TM.hoursOf(B)[0] && m < r.open)) return false;
    return closed(B, t, bid) ? false : undefined;
  }
  function closed(B, t, bid) {
    if (!D.regionOf || D.regionOf(B.place) !== 'hy') return false; // 這一包只做灰窯原
    return SD.CLOSED.some((c) => {
      if (!(c.bid ? c.bid.includes(bid) : c.types.includes(B.type))) return false;
      if (!c.day) return !!festSpan(c.fest, t);
      const F = festDef(c.fest); return TM.seasonOf(t) === F.season && TM.dayOfSeason(t) === F.dayOfSeason;
    });
  }
  // 7.3：街上的人在不在（純函式）。歲除夜全部在
  function present(npc, t) {
    if (!on) return true;
    const R = SD.STREET[npc]; if (!R) return true;
    const A = SD.STREET_ALL, sp = festSpan(A.fest, t); if (sp && t < sp.day + A.to) return true;
    const ph = TM.phaseOf(t), s = TM.seasonOf(t);
    return !R.away.some((a) => a.phase.includes(ph) && (!a.season || a.season.includes(s)));
  }
  // 4.4：該店今天多上架的列（照 stock 格式，加在貨架最後）
  function stockAdd(bid, t) {
    if (!on) return [];
    const k = (s, d) => s * 100 + d, now = k(TM.seasonOf(t), TM.dayOfSeason(t)), out = [];
    SD.STOCK.forEach((r) => { if (r.bid.includes(bid) && now >= k(r.from[0], r.from[1]) && now <= k(r.to[0], r.to[1])) for (let i = 0; i < (r.n || 1); i++) r.rows.forEach((x) => out.push(x)); });
    return out;
  }
  // 7.4：冬天老人死亡倍率；a、b＝日結區間（a, b] 的日號，跨季時取各日的平均
  function npcDeathMul(age, a, b) {
    const N = SD.NPC_DEATH; if (!on || age < N.minAge) return 1;
    let v = 0; const n = Math.max(1, b - a);
    for (let d = b - n + 1; d <= b; d++) v += N.mult[TM.seasonOf((d - 1) * 1440)];
    return v / n;
  }
  // 地點寒冷差異的分區預設（SPEC-TIME 6.4）：地點自己沒寫時用
  function coldOffset(loc) { if (!on) return 0; const R = SD.REGION[region(loc)]; return R && R.COLD_OFFSET !== undefined ? R.COLD_OFFSET : DEF().COLD_OFFSET || 0; }
  TM.mod('shopHours', (c) => hours(D.BUILDINGS[c.bid], c.t, c.bid));

  let hidden = []; // 關掉時收起本表新加的節慶（D.CAL_EVENTS 回到只有既有的那幾筆）
  function set(v) {
    on = v !== false; const C = D.CAL_EVENTS;
    if (!on && !hidden.length) { hidden = C.filter((E) => E.src === 'season'); hidden.forEach((E) => C.splice(C.indexOf(E), 1)); }
    if (on && hidden.length) { hidden.forEach((E) => C.push(E)); hidden = []; }
    return on;
  }
  return { cell, region, yieldAdd, capOf, catOf, coldAfter, priceMult, ambushMul, tideGap, changeLine, tag, set, isOn: () => on,
    festSpan, hours, closed, present, stockAdd, npcDeathMul, coldOffset };
})();
