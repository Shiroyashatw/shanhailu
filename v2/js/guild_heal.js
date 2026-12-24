'use strict';
/* V2-ED 懸壺社・行醫（舊版 js/route_heal.js、route_data.js D.ROUTE.HEAL）：藥鋪每天來幾個病人，坐在長凳或躺在草蓆上。
 * 撞病人＝看診：頭上跳出症狀（不到藥師，重症只看到「？」）；社徒以上從背包挑藥餵（跑條半小時）。
 * 對症：站起來作揖、付診金（當地價 × 品級 × 1.5）、行會聲望與醫名；不對症：臉色更差地走了，藥也沒了。
 * 病人照世界種子與日子決定（同一天看幾次都一樣），看過的記在 S.work.heal.pt；畫在 art_work.js。 */
const HEAL = {
  hours: 0.5, treatRank: 1, severeRank: 2, feeMul: 1.5, rep: 1, repBoth: 1, repSevere: 3, freeRep: 0.7, pTwo: 0.25, pSevere: 0.3, max: 8,
  symW: { wound: 3, poison: 1, fenghan: 2, fuji: 2, zhang: 1, nong: 2, re: 1 }, winterFenghan: 6, tideDays: 2, tideWound: 3,
  look: { wound: '傷口還在滲血', poison: '吐了兩回、手腳發黑', fenghan: '鼻塞發燒、直打哆嗦', fuji: '上吐下瀉、按著肚子', zhang: '臉色發青、喘不上氣', nong: '傷口紅腫流膿', re: '渾身發燙、汗出不來' },
  severe: '氣若游絲', reserve: { pool: [['blood_moss', 'white'], ['red_zhi', 'rare'], ['snow_herb', 'rare'], ['mist_orchid', 'rare']], mark: 1.8, at: ['hy_apoth', 'dy_apoth'] }
};
// 看病的地方：shop 那家開門時才有人；at 病人坐或躺的格子；w 症狀權重的倍率；tide 獸潮時與之後兩日人數 ×2、外傷 ×3
const HEAL_SPOTS = [
  { shop: 'hy_apoth', map: 'wild', n: 2, pose: 'sit', at: [[64, 36], [65, 36], [69, 36], [70, 36]], w: {}, who: ['挑夫', '窯工', '老嫗', '貨郎', '牧童', '腳夫', '鐵匠學徒', '洗衣婦'] },
  { shop: 'dy_apoth', map: 'guandao', n: 1, pose: 'lie', at: [[25, 35], [30, 35], [29, 37]], w: { poison: 3, zhang: 3 }, who: ['沼民', '關卒', '商隊夥計', '採蘆人', '流民', '老兵'] },
  // 破曉營傷兵帳（草蓆位置見 map_camp.js 的 MIL_MEDIC）；不是店，診金照軍需帳的行情
  { shop: 'px_medic', map: 'guandao', n: 3, pose: 'lie', tide: 1, at: [[84, 12], [84, 14], [84, 16], [87, 12], [87, 14], [87, 16]], w: {}, who: ['傷兵', '斥候', '輔兵', '火頭軍', '民夫', '傳令兵'] }
];
const HEAL_SICK = ['fenghan', 'fuji', 'zhang', 'nong', 're'];
const healSymName = (s) => s === 'wound' ? '外傷流血' : s === 'poison' ? '中毒' : SKL[s].name;
const healLooks = [
  { head: 'short', hair: '#2a2420', skin: 2, body: 'tunic', cloth: '#6a5a44', pants: '#3a3430' }, { head: 'hood', hair: '#888', skin: 1, body: 'robe', cloth: '#5a4a5a', trim: '#3a3040' },
  { head: 'hat', hair: '#3a3028', skin: 3, body: 'tunic', cloth: '#7a6a4a', pants: '#4a4038', hat: '#a8885a' }, { head: 'long', hair: '#1a1614', skin: 0, body: 'apron', cloth: '#5a6a7a' },
  { head: 'short', hair: '#4a3a2a', skin: 2, body: 'armor', cloth: '#5f5040', pants: '#3a3430' }, { head: 'hood', hair: '#222', skin: 3, body: 'robe', cloth: '#4a5a3a', trim: '#2a3a20' }
];
const healSpotDefs = (sp) => sp.who.forEach((n, i) => { const id = 'wk_pt_' + n; if (!DEF[id]) DEF[id] = { id, n, role: '病人', job: 'drifter', temper: 'quiet', lvl: 1, look: healLooks[(i + sp.n) % healLooks.length], pos: sp.at[0], sched: [[0, ...sp.at[0], 0]], lines: ['哎喲……'] }; });
HEAL_SPOTS.forEach(healSpotDefs);

const tideNear = (d) => { const w = S.tide; return !!(w && w.end && d >= w.start && d <= w.end + HEAL.tideDays); };
// 今天這個地方的病人（決定性）：{ id, at, who, syms, severe }
function healPats(sp, d) {
  const fame = SHL_DATA.FAME && SHL_DATA.FAME.EFFECT ? SHL_DATA.FAME.EFFECT.patients[fmTier(fameOf('yi'))] || 0 : 0;
  const n = Math.min(sp.at.length, HEAL.max, (sp.n + fame) * (sp.tide && tideNear(d) ? 2 : 1)), out = [];
  const winter = SHL_TIME.seasonOf(S.t) === 3, W = {};
  for (const s in HEAL.symW) W[s] = HEAL.symW[s] * (sp.w[s] || 1) * (s === 'fenghan' && winter ? HEAL.winterFenghan : 1) * (s === 'wound' && sp.tide && tideNear(d) ? HEAL.tideWound : 1);
  // add：這個地方才有（或沒有，0）的病；hrs：不是店的地方幾點看診
  Object.assign(W, sp.add);
  const drawSym = (u, skip) => { const ks = Object.keys(W).filter(k => k !== skip), tot = ks.reduce((a, k) => a + W[k], 0); let r = u * tot; for (const k of ks) { r -= W[k]; if (r < 0) return k; } return ks[ks.length - 1]; };
  for (let i = 0; i < n; i++) {
    const r = (j) => wr('heal:' + sp.shop, d, i * 8 + j), s0 = drawSym(r(0)), syms = [s0];
    if (r(1) < HEAL.pTwo) syms.push(drawSym(r(2), s0));
    const severe = syms.length === 1 && HEAL_SICK.includes(s0) && r(3) < HEAL.pSevere;
    out.push({ id: sp.shop + ':' + d + ':' + i, sp, at: sp.at[i], who: sp.who[Math.floor(r(4) * sp.who.length)], syms, severe });
  }
  return out;
}
const healSt = (pid) => { const H = wkX().heal; return H.pt[pid] || (H.pt[pid] = { got: [], lit: 0, fee: 0, rep: 0, free: 0, seen: 0 }); };
const healPatOf = (e) => { if (!e.pat) return null; const [sh, d] = e.pat.split(':'), sp = HEAL_SPOTS.find(s => s.shop === sh); return sp ? healPats(sp, +d).find(p => p.id === e.pat) || null : null; };
// 每格：開門時把病人放上長凳；看完（治好、氣走）的作揖或變臉之後收掉；關門、換日收掉
function healSync() {
  const X = wkX(), d = day(), now = performance.now(); if (X.heal.d !== d) { X.heal = { d, pt: {} }; S.ents = S.ents.filter(e => !e.pat); }   // 換日先清掉昨天的，不然佔著位子、今天的要晚一格才坐得上
  const want = new Set();
  for (const sp of HEAL_SPOTS) if (sp.map === mapId() && isOpen(sp.shop) && (!sp.hrs || (hour() >= sp.hrs[0] && hour() < sp.hrs[1]))) for (const p of healPats(sp, d)) {
    const s = X.heal.pt[p.id]; if (s && (s.done || s.fail)) continue;
    const id = 'pt' + p.id; want.add(id); if (S.ents.some(e => e.id === id)) continue;
    if (entAt(p.at[0], p.at[1]) || (P.x === p.at[0] && P.y === p.at[1])) continue;   // 位子上有人：下一格再放
    const m = mkNpc(DEF['wk_pt_' + p.who]); Object.assign(m, { id, pat: p.id, pose: p.sp.pose, x: p.at[0], y: p.at[1], gold: 0, inv: [], fx: 1 }); S.ents.push(m);
  }
  if (S.ents.some(e => e.pat && !want.has(e.id) && !(e.wkA && Math.abs(now - e.wkA.t0) < 2600))) S.ents = S.ents.filter(e => !e.pat || want.has(e.id) || (e.wkA && Math.abs(now - e.wkA.t0) < 2600));
}
WK_SYNC.push(healSync);
// 病人原地不動（被惹毛、逃跑才照原本的走）；回到地圖時不送回作息的位置
{ const NT0 = npcTurn; npcTurn = function (e) { if (e.pat && e.st !== 'h' && e.st !== 'f') return; return NT0(e); }; }
{ const OB0 = outBack; outBack = function (t0) { const keep = S.ents.filter(e => e.pat).map(e => [e, e.x, e.y]); OB0(t0); for (const [e, x, y] of keep) { e.x = x; e.y = y; } }; }
// 畫：坐著、躺著、作揖、變臉；看過診的頭上有症狀（還沒治好的）；重症不到藥師只看到「？」
WK_DRAW.push((e, p, now) => {
  if (!e.pat || e.st === 'h' || e.st === 'f' || e.down) return false;
  const pt = healPatOf(e), s = pt && wkX().heal.pt[pt.id];
  const syms = pt && s && s.seen ? pt.syms.filter(x => !s.got.includes(x)).map(x => pt.severe && x === pt.syms[0] && !s.lit && guildRank('xuanhu') < HEAL.severeRank ? 'hide' : x) : null;
  wkDrawPat(e, p, now, syms); return true;
});
// 撞病人：看診的按鈕
function healLine(pt, s) {
  const rk = guildRank('xuanhu'), sev = pt.severe && !s.lit;
  const look = pt.syms.filter(x => !s.got.includes(x)).map((x, i) => (sev && x === pt.syms[0] && rk >= HEAL.severeRank ? HEAL.severe + '、' : '') + HEAL.look[x]).join('，');
  return `${pt.who}${look}。`;
}
function healHead(e) {
  const pt = healPatOf(e); if (!pt) return;
  const rk = guildRank('xuanhu'), s = healSt(pt.id), hidden = pt.severe && !s.lit && rk < HEAL.severeRank;
  if (rk >= 0) s.seen = 1;
  const rows = () => {
    if (rk < 0) return [{ act: 'wk_bye', label: '走開' }];
    const left = pt.syms.filter(x => !s.got.includes(x)).map(x => (pt.severe && x === pt.syms[0] && !s.lit ? (hidden ? '？' : '重症・') : '') + (hidden && x === pt.syms[0] ? '' : healSymName(x))).join('、');
    const why = rk < HEAL.treatRank ? '要社徒以上才能下藥' : hidden ? '看不出病根（要藥師）' : '';
    return [{ act: 'wk_med', label: '下藥', extra: why || `${left}・半小時`, dis: !!why }, { act: 'wk_bye', label: '走開' }];
  };
  headOpen({ kind: 'ent', e, line: rk < 0 ? '哎喲……懸壺社的人才看得了。' : healLine(pt, s), rows() { return [rows()]; },
    on: { wk_med() { healPick(e); }, wk_bye() { headClose(); } } });
}
{ const UI0 = UI.interact; UI.interact = (e) => (e.pat && e.st !== 'h' && e.st !== 'f' && !e.down ? healHead(e) : UI0(e)); }

// 挑藥：背包裡的藥（傷藥、解毒、治病的、其餘藥水也列，餵錯就是錯）
const healMedOk = (id) => SICK_WOUND_MED.includes(id) || !!SICK_MED[id] || !!ITEMS[id].cure || ['potion', 'drug'].includes(ITEMS[id].t);
function healOut(sym, id, sev) {
  if (sym === 'wound') return SICK_WOUND_MED.includes(id) ? 'cure' : 'no';
  if (sym === 'poison') return ITEMS[id].cure ? 'cure' : 'no';
  const t = (SICK_MED[id] || {})[sym]; if (t === undefined) return 'no';
  const lo = SKL[sym].cure.min ? SKD.TIERS.indexOf(SKL[sym].cure.min) : 0;
  return t >= (sev ? Math.max(2, lo) : lo) ? 'cure' : sev && t >= Math.max(1, lo) ? 'light' : 'weak';
}
const healFee = (sh, it) => Math.round((((SHOPS[sh] || SHOPS.px_quarter).prices || {})[it.id] || ITEMS[it.id].v) * gradeMult(it) * HEAL.feeMul);
function healPick(e) {
  const pt = healPatOf(e); if (!pt) return;
  openPanel({ live: 1, e, sel: null,
    list() { return P.inv.filter(it => healMedOk(it.id) && !it.st); },
    render() {
      const it = this.sel === null ? null : P.inv[this.sel];
      const g = gridHTML(this.list(), { act: 'pick', arg: (x) => P.inv.indexOf(x), sel: (x) => x === it, mark: bagMark, rows: 4, tip: (x) => `診金 ${healFee(pt.sp.shop, x)} 兩（對症才收）` });
      const btn = optHTML({ act: 'give', label: '給藥（半小時）', dis: !it }) + optHTML({ act: 'back', label: '返回' });
      const note = this.list().length ? (it ? esc(itemFx(it)) : '點一格選藥；雙擊直接餵') : '背包裡沒有藥。';
      return { title: whoHTML(e), body: `<p class="say">${hl(healLine(pt, healSt(pt.id)))}</p>${g}${gbarHTML(it, btn, note)}` };
    },
    dbl() { this.on.give.call(this); },
    on: { pick(i) { this.sel = +i; }, give() { if (this.sel === null) return; const i = this.sel; actRing(HEAL.hours * 60, '下藥', () => healGive(e, i)); }, back() { healHead(e); } } });
}
function healGive(e, idx) {
  const pt = healPatOf(e), it = P.inv[idx]; if (!pt || !it || !validEnt(e)) return false;
  const s = healSt(pt.id), id = it.id, name = itemName(it), now = performance.now(), fee = healFee(pt.sp.shop, it), free = id.startsWith('cf_'), fk = it.lk === -2;   // 摻水的藥沒用（guild_dark.js）
  removeItem(idx, 1); passTime(HEAL.hours * 60, {}); if (S.over) return false;
  const pending = pt.syms.filter(x => !s.got.includes(x)), sevOf = (x) => pt.severe && x === pt.syms[0] && !s.lit;
  const hit = !fk && pending.find(x => healOut(x, id, sevOf(x)) === 'cure');
  if (!hit) {
    const half = !fk && pending.find(x => sevOf(x) && healOut(x, id, true) === 'light');
    if (half) { s.lit = 1; say(e, '……喘得順一點了。'); log(`${name}下去，${pt.who}的${healSymName(half)}緩了下來，轉成輕症，還得再一帖。`, 'good'); UI.refresh(); return true; }
    const weak = pending.find(x => healOut(x, id, sevOf(x)) === 'weak');
    s.fail = 1; e.wkA = { k: 'worse', t0: now }; say(e, '……越吃越難受，我還是去別處看吧。');
    log(fk ? `${name}灌下去像喝了水，${pt.who}臉色更差，走了。` : weak ? `${name}藥力不夠，壓不住${pt.who}的${healSymName(weak)}。人臉色更差，走了。` : `${name}不對症。${pt.who}臉色更差，扶著牆走了。`, 'bad'); UI.refresh(); return false;
  }
  s.got.push(hit); s.fee += fee; if (free) s.free = 1;
  s.rep = Math.round((s.rep + (pt.severe && hit === pt.syms[0] ? HEAL.repSevere : HEAL.rep) * (free ? HEAL.freeRep : 1)) * 100) / 100;
  if (s.got.length < pt.syms.length) { say(e, '這個好多了……'); log(`${name}對症，${pt.who}的${healSymName(hit)}好了；還有${pt.syms.filter(x => !s.got.includes(x)).map(healSymName).join('、')}。`, 'good'); UI.refresh(); return true; }
  const rep = Math.round((s.rep + (pt.syms.length > 1 ? HEAL.repBoth * (s.free ? HEAL.freeRep : 1) : 0)) * 100) / 100, g = gd('xuanhu');
  s.done = 1; P.gold += s.fee; g.rep = Math.round((g.rep + rep) * 100) / 100; tally('xuanhu', 'cure', 1); if (pt.severe) tally('xuanhu', 'cureSevere', 1);
  e.wkA = { k: 'bow', t0: now }; say(e, '多謝大夫！');
  FLOATS.push({ x: e.x, y: e.y - 1, text: `懸壺社 +${rep}`, color: '#7fd0a0', t0: now + 700, dur: 1400 });   // 銀兩的飄字 HUD 自己會出
  log(`${name}對症。${pt.who}站起來作了個揖，付了診金 ${s.fee} 兩；懸壺社聲望 +${rep}（${Math.floor(g.rep)}）${s.free ? '（無名藥只算七成）' : ''}。`, 'good');
  if (typeof fameSrc === 'function') fameSrc(pt.severe ? 'heal_sev' : 'heal');
  lawDeed('give_potion', true);
  UI.refresh(); return true;
}

// 藥師：藥鋪每天替你留一份稀有藥材（價 = 當地價 × 品級 × 1.8，再照你在這家的買價折扣）
function healRes(sh) {
  const pool = HEAL.reserve.pool.filter(([k]) => ITEMS[k]), [id, q] = pool[Math.floor(wr('heal:reserve:' + sh, day(), 0) * pool.length)];
  const e = S.ents.find(x => x.k === 'npc' && DEF[x.def].shop === sh);
  const price = Math.max(1, Math.round(((SHOPS[sh].prices || {})[id] || ITEMS[id].v) * gradeMult({ id, q }) * HEAL.reserve.mark * PRICE_MULTS.reduce((m, f) => m * f(e, id), 1)));
  return { id, q, price, got: wkX().res[sh] === day() };
}
WK_TALK.push((e) => {
  const sh = DEF[e.def].shop; if (!HEAL.reserve.at.includes(sh) || guildRank('xuanhu') < HEAL.severeRank) return [];
  const r = healRes(sh); return [{ act: 'wk_res', label: '買留貨', extra: r.got ? '今天的留貨已經買了' : `${itemName({ id: r.id, q: r.q })}・${r.price} 兩`, dis: r.got || P.gold < r.price }];
});
WK_ON.wk_res = function (e) {
  const sh = DEF[e.def].shop, r = healRes(sh); if (r.got) { this.line = '「今天的留貨你已經拿走了。」'; return; }
  if (P.gold < r.price) { this.line = `「留貨要 ${r.price} 兩。」`; return; }
  P.gold -= r.price; wkX().res[sh] = day(); addItem(r.id, 1, 0, r.q);
  log(`買下藥鋪替你留的${itemName({ id: r.id, q: r.q })}，${r.price} 兩。`, 'good'); this.line = '「替你留著的，收好。」'; UI.refresh();
};
