'use strict';
/* V2-2E 行囊：撐多久、行囊單、照單補齊（第 42 批，總設計 docs/specs/batch42/README.md「行囊」）
 * kbLeft()：身上的東西撐多久 { food 小時, light 小時, fire 夜, med 份, anti 份, warm { ok, pts }, from { 欄: [{ id, n }] } }。
 *   吃的照 feel.js 的算法（飽食＋背包裡熟食的飽食）÷ 每小時掉的飽食（char.js satRate）；光：點著的燈與火把剩的、提燈裡的油（P.lamp）、
 *   有提燈時每份油 4 小時、柴＋火折子一對紮一支火把 3 小時（dun.js DLT、safe.js TORCH_H）；生火：一夜 KB.nightWood 根柴＋1 個火折子（camp.js）。
 * kbNeed({ id 地城（TP_DUN 的鍵，可不給）, hours 來回路程 })：行囊單 [{ k 欄, id 建議買的, need, have, n 建議買幾份, off 用不到, why }]，數字在 KB。
 * kbDest()：現在的目的地 { id, hours, n }：先問 kbDestAdd 登記的（第二波遠行狀），再看勾著追蹤的委託，都沒有＝當天來回（12 小時）。
 * 畫面：背包面板上方一排（kbRowHTML）、買賣面板「照單補齊（N 兩）」（kbFill）、出鎮那一問多兩句（包 feel.js feelRisk）。
 * 2A 的 TP_DUN、tpRisk 與 2C 的 wnBad 還沒合併時一律 typeof 擋著：沒有地城資料照「不暗、不冷、沒毒」、險度照「穩」。 */
const KB = {
  margin: 1.3,        // 吃的、光照算出來的時數再多帶三成（總設計）
  floorH: 2,          // 地城每層大約待多久（小時）。總設計起算 1.5；2J 實走四座暗地城第 1 層待了 1.8～6 小時，兩趟光在半路燒完，改 2
  dayH: 24,           // 在外每滿 24 小時要過一夜
  nightWood: 4,       // 一夜燒幾根柴：露宿睡 8 小時 ÷ 晴天一根燒 2 小時（camp.js CAMP.BURN）
  med: [1, 2, 3],     // 傷藥幾份：穩／吃力／凶險
  anti: 1,            // 有毒的地城帶幾份解毒
  coldWarm: 2,        // 冷的地方身上要有幾點禦寒（裘衣 +2，舊資料唯一一件有禦寒的穿戴）
  freezeH: 12,        // 沒有目的地：照現在的天候在野外待這麼久會不會凍僵（feel.js 出鎮那一問也是 12 小時）
  mapH: 2,            // 目的地就在這張圖上：來回算 2 小時
  defH: 12,           // 沒有目的地：當天來回，不過夜（主線定：開局生火那格不該一上來就紅）
  anti_ids: ['antidote', 'pill_zhang'],   // 解得了毒的（sick.js SICK_MED 裡治腹疾的那兩樣成藥）
  warm_ids: ['qiu']
};
const KB_K = ['food', 'light', 'fire', 'med', 'anti', 'warm'];
const KB_N = { food: '吃的', light: '光', fire: '生火', med: '傷藥', anti: '解毒', warm: '禦寒' };
const KB_IC = { food: 'bread', light: 'lantern', fire: 'wood', med: 'pot_hp', anti: 'antidote', warm: 'qiu' };
const kbLampH = () => DLT.lantern.steps * DSTEP / 60, kbTorchH = () => DLT.torch.steps * DSTEP / 60;
const kbFoodOk = (id) => { const I = ITEMS[id]; return !!I && I.t === 'food' && I.sat > 0 && !FEEL_RAW.includes(id); };
const kbMedOk = (id) => { const I = ITEMS[id]; return !!I && I.t === 'potion' && I.heal > 0; };
const kbAntiOk = (id) => KB.anti_ids.includes(id);
const kbList = (f) => { const m = {}; for (const it of P.inv) if (f(it.id)) m[it.id] = (m[it.id] || 0) + it.n; return Object.entries(m).map(([id, n]) => ({ id, n })); };

/* ---------- 撐多久 ---------- */
function kbLeft() {
  const from = {}, wood = countItem('wood') + countItem('wood_wet'), tinder = countItem('tinder'), drill = typeof perk === 'function' && perk('ying', SHL_DATA.CAMP.LIGHT.drillLv);
  from.food = kbList(kbFoodOk);
  const food = (P.sat + feelFoodSum()) / Math.max(0.1, satRate({}));
  // 光：點著的（分鐘）＋燈裡剩的油＋背包裡的油（有燈才算）＋柴與火折子紮的火把
  let lm = 0; for (const k in P.lights || {}) lm += Math.max(0, P.lights[k].until - S.t);
  if (!(P.lights && P.lights.lantern) && P.lamp > 0) lm += P.lamp;
  const lamp = countItem('lantern') > 0, oil = countItem(DLT.lantern.oil), torch = Math.min(countItem('wood'), tinder);
  const light = lm / 60 + (lamp ? oil * kbLampH() : 0) + torch * kbTorchH();
  from.light = kbList(id => id === 'lantern' || (lamp && id === DLT.lantern.oil) || (torch > 0 && (id === 'wood' || id === 'tinder')));
  const fire = Math.min(Math.floor(wood / KB.nightWood), drill ? 99 : tinder);
  from.fire = kbList(id => id === 'wood' || id === 'wood_wet' || id === 'tinder');
  from.med = kbList(kbMedOk); from.anti = kbList(kbAntiOk);
  from.warm = EQ_SLOTS.filter(s => P.eq[s] && SHL_DATA.BASES[P.eq[s]] && SHL_DATA.BASES[P.eq[s]].warm).map(s => ({ id: P.eq[s], n: 1 }));
  const sum = (a) => a.reduce((s, x) => s + x.n, 0);
  return { food, light, fire, med: sum(from.med), anti: sum(from.anti), warm: { ok: feelFreezeH(KB.freezeH) > KB.freezeH, pts: warmPts() }, from };
}

/* ---------- 目的地 ---------- */
const KB_DEST = [];
function kbDestAdd(fn) { KB_DEST.push(fn); }
// 地城名冊（2A TP_DUN）讀成 { n, floors, dark, cold, poison }；欄位名照 api_2A 定案前的猜法多認幾種
function kbDun(id) {
  const d = id && typeof TP_DUN !== 'undefined' && TP_DUN[id]; if (!d) return null;
  const v = (x) => (typeof x === 'function' ? x() : x);
  return { n: v(d.n || d.name) || id, floors: +v(d.floors || d.depth || d.nf) || 1, dark: !!v(d.dark), cold: !!v(d.cold), poison: !!v(d.poison || d.tox) };
}
function kbQuestDest() {
  if (typeof activeQuests !== 'function' || typeof trkOn !== 'function') return null;
  const q = activeQuests().find(x => trkOn('q' + x.id) && !feelReady(x)); if (!q) return null;
  let w = null; try { w = gdWhere(trkQGo(q)); } catch (err) { w = null; }
  if (!w) return null;
  const r = w.m !== mapId() && wmRoute(mapId(), w.m);
  return { id: null, hours: w.m === mapId() ? KB.mapH : r ? r.hours * 2 : KB.defH, n: q.title.replace(/ ×\d+/, '') };
}
function kbDest() {
  for (const f of KB_DEST) { let d = null; try { d = f(); } catch (err) { d = null; } if (d) return d; }
  return kbQuestDest() || { id: null, hours: KB.defH, n: '當天來回' };
}

/* ---------- 該帶多少 ---------- */
function kbNeed(dest) {
  dest = dest || kbDest();
  const L = kbLeft(), d = kbDun(dest.id), inH = d ? d.floors * KB.floorH : 0, tot = (+dest.hours || 0) + inH;
  const risk = dest.id && typeof tpRisk === 'function' ? clamp(tpRisk(dest.id) | 0, 0, 2) : 0;
  const nights = Math.floor(tot / KB.dayH);
  // 光與生火共用柴和火折子：先留夠過夜生火的，剩下的才算紮火把（2J：兩欄各算各的會讓人以為一捆柴兩頭用）
  let lightHave = L.light;
  if (d && d.dark && nights) {
    const wood = countItem('wood'), tin = countItem('tinder'), drill = typeof perk === 'function' && perk('ying', SHL_DATA.CAMP.LIGHT.drillLv);
    const fw = Math.max(0, Math.min(wood + countItem('wood_wet'), nights * KB.nightWood) - countItem('wood_wet')), ft = drill ? 0 : Math.min(tin, nights);
    lightHave -= (Math.min(wood, tin) - Math.max(0, Math.min(wood - fw, tin - ft))) * kbTorchH();
  }
  const out = [
    { k: 'food', need: Math.ceil(tot * KB.margin), have: Math.floor(L.food), why: `來回 ${Math.round(dest.hours)} 小時${inH ? `＋裡面 ${inH} 小時` : ''}，多帶三成` },
    d && d.dark ? { k: 'light', need: Math.ceil(inH * KB.margin), have: Math.floor(lightHave), why: `${d.n}是暗的：${d.floors} 層，每層約 ${KB.floorH} 小時，多帶三成` }
      : { k: 'light', need: 0, have: Math.floor(L.light), off: 1, why: d ? `${d.n}不暗，用不到` : '不進暗的地城就用不到' },
    { k: 'fire', need: nights, have: L.fire, off: !nights, why: nights ? `要在外面過 ${nights} 夜，一夜 ${KB.nightWood} 根柴、1 個火折子` : '當天來回，不用過夜' },
    { k: 'med', need: KB.med[risk], have: L.med, why: `險度${['穩', '吃力', '凶險'][risk]}，帶 ${KB.med[risk]} 份` },
    { k: 'anti', need: d && d.poison ? KB.anti : 0, have: L.anti, off: !(d && d.poison), why: d && d.poison ? `${d.n}有毒` : '沒有毒的地方用不到' }
  ];
  const cold = d ? d.cold : !L.warm.ok;
  out.push(d && d.cold ? { k: 'warm', need: KB.coldWarm, have: L.warm.pts, why: `${d.n}冷，身上要有 ${KB.coldWarm} 點禦寒` }
    : { k: 'warm', need: cold ? 1 : 0, have: cold ? 0 : 1, off: 0, why: cold ? `照現在的天候，${KB.freezeH} 小時內會凍僵：穿暖或帶柴生火` : '照現在的天候不會凍僵' });
  for (const r of out) { r.ok = r.off || r.have >= r.need; const p = kbPlan(r, null); r.id = p.length ? p[0][0] : KB_IC[r.k]; r.n = p.length ? p[0][1] : 0; }
  return out;
}
// 這一欄差的，用買得到的東西補：[[id, 份數]…]。price(id)：這裡賣的價錢，不賣回 null；給 null＝不管哪裡賣（取最常見的那一樣）
function kbPlan(r, price) {
  if (r.off || r.have >= r.need) return [];
  const has = price || ((id) => ITEMS[id] ? ITEMS[id].v || 1 : null), gap = r.need - r.have;
  const best = (ids, val) => { let b = null, bv = 0; for (const id of ids) { const p = has(id); if (p == null) continue; const v = val(id) / p; if (v > bv) { bv = v; b = id; } } return b; };
  if (r.k === 'food') {
    const ids = price ? Object.keys(ITEMS).filter(kbFoodOk) : ['bread'], id = best(ids, (x) => ITEMS[x].sat);
    return id ? [[id, Math.ceil(gap * satRate({}) / ITEMS[id].sat)]] : [];
  }
  if (r.k === 'light') {
    const oil = DLT.lantern.oil, k = Math.ceil(gap / kbLampH());
    if (countItem('lantern') && has(oil) != null) return [[oil, k]];
    if (!countItem('lantern') && has('lantern') != null && has(oil) != null) return [['lantern', 1], [oil, k]];
    const t = Math.ceil(gap / kbTorchH()), a = [];
    if (has('wood') != null && has('tinder') != null) { a.push(['wood', t], ['tinder', t]); }
    return a;
  }
  if (r.k === 'fire') {
    const w = Math.max(0, r.need * KB.nightWood - countItem('wood') - countItem('wood_wet')), t = Math.max(0, r.need - countItem('tinder')), a = [];
    if (w && has('wood') != null) a.push(['wood', w]); if (t && has('tinder') != null) a.push(['tinder', t]);
    return a;
  }
  const ids = r.k === 'med' ? (price ? Object.keys(ITEMS).filter(kbMedOk) : ['pot_hp']) : r.k === 'anti' ? KB.anti_ids : KB.warm_ids;
  const id = best(ids, () => 1); return id ? [[id, r.k === 'warm' ? 1 : gap]] : [];
}
// 這張圖上開著的鋪子：[{ e, sh }]
const kbShops = () => (S.ents || []).filter(e => !e.dead && shopOf(e) && S.shops[shopOf(e)]).map(e => ({ e, sh: shopOf(e) }));
const kbShelf = (e) => { const sh = shopOf(e); return (id) => (S.shops[sh] || []).some(s => s.id === id && !s.q && s.n > 0) && canTrade(e) === '' ? buyPrice(e, id) : null; };
// 這家鋪子照單補齊：[[id, 份數]…]（同一樣合起來）
function kbFillPlan(e) {
  const pr = kbShelf(e), m = {};
  for (const r of kbNeed()) for (const [id, n] of kbPlan(r, pr)) m[id] = (m[id] || 0) + n;   // 光與生火都要柴、火折子：光那一欄已經先扣了生火要留的，兩邊加起來
  return Object.entries(m).filter(([, n]) => n > 0);
}
function kbFillCost(e) { const sh = shopOf(e); return kbFillPlan(e).reduce((s, [id, n]) => { const st = S.shops[sh].filter(x => x.id === id && !x.q).reduce((a, x) => a + x.n, 0); return s + Math.min(n, st) * buyPrice(e, id); }, 0); }
// 一份一份照現成的 buy() 買；回訊息列那一句
function kbFill(e) {
  const sh = shopOf(e), plan = kbFillPlan(e); if (!plan.length) return '';
  const add = plan.reduce((s, [id, n]) => s + (ITEMS[id].w || 0) * n, 0);
  if (carryNow() + add > carryCap()) log(`照單買齊要多背 ${Math.round(add)} 斤，會超過負重：走得慢、累得快。`, 'bad');
  const got = [], miss = []; let short = 0, spent = 0;
  for (const [id, n] of plan) {
    let k = 0;
    for (; k < n; k++) {
      const i = S.shops[sh].findIndex(s => s.id === id && !s.q && s.n > 0); if (i < 0) break;
      const p = buyPrice(e, id), g0 = P.gold;
      if (P.gold < p) { short += (n - k) * p; break; }   // 買不起這一樣：記下差多少，接著看下一樣便宜的
      if (buy(e, i, 1)) break; spent += g0 - P.gold;
    }
    if (k) got.push(`${ITEMS[id].n} ×${k}`);
    if (k < n && P.gold >= buyPrice(e, id)) miss.push(`${ITEMS[id].n}還缺 ${n - k} 份`);
  }
  const msg = (got.length ? `照單買了：${got.join('、')}，花了 ${spent} 兩。` : '一樣也沒買成。') + (short ? `銀兩不夠，還差 ${short} 兩。` : '') + (miss.length ? `這家的貨不夠：${miss.join('、')}。` : '');
  log(msg, got.length && !short && !miss.length ? 'good' : 'sys'); UI.refresh();
  return msg;
}

/* ---------- 背包面板上方那一排 ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
.kbrow { display: flex; align-items: center; gap: 6px; margin: 0 0 6px; padding: 4px 8px; background: #0f1a20; border: 1px solid #2c3d45; }
.kbrow .kbd { font-size: 13px; color: var(--muted); margin-right: 4px; max-width: 9em; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.kbrow .kbd b { color: var(--paper); font-weight: 600; }
.kbc { display: flex; flex-direction: column; align-items: center; width: 40px; cursor: help; }
.kbc img { width: 24px; height: 24px; image-rendering: pixelated; }
.kbc small { font-size: 11px; line-height: 1.1; color: #f2f2f2; white-space: nowrap; }
.kbc.short small { color: #ff6a5a; font-weight: 700; } .kbc.short img { filter: drop-shadow(0 0 2px #ff4a3a); }
.kbc.off { opacity: .35; }
button.kbfill { margin: -2px 0 0 8px; padding: 0 10px; font: inherit; line-height: inherit; height: 18px; vertical-align: top; color: #1a1410; background: #e8c25a; border: 1px solid #ffd84a; cursor: pointer; }
button.kbfill:hover { background: #ffd84a; }
</style>`);
const kbShort = (k, v) => (k === 'food' ? (v >= 24 ? `${Math.floor(v / 24)} 天` : `${Math.floor(v)} 時`) : k === 'light' ? `${Math.floor(v)} 時` : k === 'fire' ? `${v} 夜` : String(v));
const kbUnit = (k, v) => (k === 'food' || k === 'light' ? `${v} 小時` : k === 'fire' ? `${v} 夜` : k === 'warm' ? `${v} 點` : `${v} 份`);
function kbWhere(r) {
  const ids = new Set(kbPlan(r, (id) => 1).concat(kbPlan(r, null)).map(x => x[0])), at = [];
  for (const { e, sh } of kbShops()) { const s = (S.shops[sh] || []).filter(x => (ids.has(x.id) || (r.k === 'food' && kbFoodOk(x.id)) || (r.k === 'med' && kbMedOk(x.id))) && x.n > 0); if (s.length && !at.includes(SHOPS[sh].n)) at.push(SHOPS[sh].n); }
  return at.slice(0, 3);
}
function kbTip(r, L) {
  const fr = (L.from[r.k] || []).map(x => `${ITEMS[x.id].n} ×${x.n}`).join('、') || '沒有';
  const a = [`<b>${KB_N[r.k]}</b>`, r.why];
  a.push(r.k === 'warm' && !kbDun(kbDest().id) ? (r.ok ? '夠' : '不夠') : `要 ${kbUnit(r.k, r.need)}，身上 ${kbUnit(r.k, r.have)}`);
  a.push('算進去的：' + fr);
  if (!r.ok) { const p = kbPlan(r, null); if (p.length) a.push('還差：' + p.map(([id, n]) => `${ITEMS[id].n} ${n} 份`).join('、')); const w = kbWhere(r); if (w.length) a.push('這裡買得到：' + w.join('、')); }
  return a.join('\n');
}
function kbRowHTML() {
  const d = kbDest(), L = kbLeft(), rows = kbNeed(d);
  const cells = rows.map(r => {
    const v = r.k === 'warm' ? (r.ok ? '夠' : '不夠') : kbShort(r.k, r.k === 'food' ? L.food : r.have);
    return `<span class="kbc${r.off ? ' off' : r.ok ? '' : ' short'}" data-kb="${r.k}" data-g="${GTIP.push([null, kbTip(r, L)]) - 1}"><img src="${itemIconURL(KB_IC[r.k])}" alt="${KB_N[r.k]}"><small>${v}</small></span>`;
  }).join('');
  return `<div class="kbrow" data-testid="kbrow"><span class="kbd" data-g="${GTIP.push([null, '<b>行囊單</b>\n照目的地算身上的東西夠不夠：白的夠、紅的不夠、暗的用不到。只是建議，不擋你出門。\n在賣這些東西的鋪子裡，買賣面板上可以「照單補齊」。']) - 1}">行囊單・<b>${esc(d.n)}</b></span>${cells}</div>`;
}
{ const ip0 = invPanel; invPanel = function () {
  ip0(); if (!PANEL || PANEL.kbWrap) return; const r0 = PANEL.render; PANEL.kbWrap = 1;
  PANEL.render = function () { const r = r0.call(this); r.body = kbRowHTML() + r.body; return r; };
  renderPanel();
}; }

/* ---------- 買賣面板：照單補齊（N 兩） ---------- */
{ const tp0 = tradePanel; tradePanel = function (e) {
  const r = tp0.apply(this, arguments);
  if (PANEL && PANEL.e === e && !PANEL.kbWrap && !SHOPS[shopOf(e)].dark) {
    const r0 = PANEL.render; PANEL.kbWrap = 1;
    PANEL.render = function () {
      const o = r0.call(this), plan = kbFillPlan(e);
      if (plan.length) { const c = kbFillCost(e), tip = `<b>照單補齊</b>\n行囊單（${esc(kbDest().n)}）上缺的、這家有賣的：${plan.map(([id, n]) => `${ITEMS[id].n} ${n} 份`).join('、')}`;
        o.body = o.body.replace('</p>', `<button class="kbfill" type="button" data-act="kbfill" data-g="${GTIP.push([null, tip]) - 1}">照單補齊（${c} 兩）</button></p>`); }
      return o;
    };
    PANEL.on.kbfill = function () { this.msg = ''; kbFill(e); this.sel = null; this.bump = performance.now(); };
    renderPanel();
  }
  return r;
}; }

/* ---------- 出鎮那一問多看兩樣（feel.js feelRisk 只在會出事時回一句；露宿那一問不加） ---------- */
{ const fr0 = feelRisk; feelRisk = function (hours, camp) {
  const m = fr0.apply(this, arguments); if (camp) return m;
  const a = [], d = kbDest(), dn = kbDun(d.id);
  if (dn && dn.dark && kbLeft().light <= 0) a.push(`要去的${dn.n}是暗的，身上沒有光：天星分號有提燈和油，或帶柴和火折子紮火把。`);
  if (typeof wnBad === 'function' && wnBad()) a.push('你身上有重傷，在外面不會自己好：先去看大夫，或在床上睡一夜。');
  return m + a.join('');
}; }
