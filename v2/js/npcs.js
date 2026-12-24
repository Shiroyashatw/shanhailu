'use strict';
/* V2-BB 人事與傳聞：職位與坐在上面的人分開；人會老、病死、遷走、被殺；空位由副手代理，過幾天補新人；死了的人在窯神廟旁的墳地立墳；世間誌；傳聞。
 * 機率與天數照舊版 js/npc_data.js 的 D.NPC（RATE、CAUSE、AGE_MULT、VAC、FRESH_DAYS；一年 120 天），規則照舊版 js/npc.js 的 seatRoll、leave、vacate、fill、grave、chron。
 * 傳聞照舊版 data.js 的 RUMOR（價錢、幾天）與 game.js 的 newRumor、hearRumor；第二版的傳聞都是真的（舊版的真假與查證沒搬）。
 * 職位的代號＝NPCS 的 id（e.def）：店、行會師承、教祝、鎮衙這些掛在職位上的東西換人後照常；名字、長相、性情、台詞、背包跟著人。
 * 換人的做法：DEF 裡那一筆就地換成現任的人（seatApply）。存檔 S.npc：
 *   seats[id] = { p 現任（{ pid, n, sex, look, temper, lines, born }；開局那一位只有 born）或 null, last 上一任, pv 上一任的名字, since 上任日, until 補人日, act 代理的副手 id }
 * shortcut: 傳聞沒有舊版的真假、查證、最多記 3 則；教祝的台詞（skill_teach.js WC_SAY）與行會好處的說明還寫死啞伯、白朮的名字，換人後照舊——要做時改成讀 DEF[id].n
 *   graves[] ={ id, n, seat, born, died, cause, x, y, dug 盜墓：0＝沒被挖過, goods 陪葬的檔次 }；chron[] 世間誌；heard[] 聽過的傳聞；fx[] 傳聞放到地圖上的東西 */
const NPCD = SHL_DATA.NPC, NPC_STR = SHL_DATA.NPC_STR, RM = SHL_DATA.RUMOR, YEAR = SHL_DATA.TIME.YEAR_DAYS;
// 有職位的人：灰窯鎮的鎮民（NPCS）；V2-DA 渡陰關六個有名字的位子由 duyin.js seatAdd 加進來（d.map 是他在哪張圖、town 哪個鎮）
const SEAT_DEFS = [], NPC_BASE = {}, SEAT = {};
// 每個人的職位：舊版 D.SEATS 有的照它（tier 換人率、succession 怎麼補、deputy 副手），沒有的（差役、窯工、攤販）當街頭位，從居民池補
function seatAdd(d, town) {
  const s = SHL_DATA.SEATS[SHL_DATA.SEAT_OF[d.id]] || SHL_DATA.SEATS['seat_' + d.id] || {};
  SEAT_DEFS.push(d); NPC_BASE[d.id] = Object.assign({}, d);
  SEAT[d.id] = { town, tier: s.tier || 'street', succ: s.succession || 'pool', dep: s.deputy && DEF[s.deputy.slice(5)] ? s.deputy.slice(5) : null, age: s.ageBand || [25, 60], kid: !!d.look.kid };
}
NPCS.forEach(d => seatAdd(d, 'huiyao'));
// 墳地：窯神廟西邊、鎮牆外，一格隔一格排（舊版墳場上限 40，這裡先排 20 個位子）
const GRAVE_AT = []; for (const y of [19, 21, 23, 25, 27]) for (const x of [58, 56, 54, 52]) GRAVE_AT.push([x, y]);
const NPC_HEADS = { m: ['short', 'beard', 'bald', 'hat', 'hood'], f: ['bun', 'long'] }, NPC_HAIRS = ['#2e2a28', '#3a2a22', '#4a3a2a', '#2a2622', '#555', '#888', '#5b4636'];

const wildEnts = () => onWild() ? S.ents : S.maps.wild.ents;
const mapEnts = (m) => mapId() === m ? S.ents : ((S.maps || {})[m] || { ents: [] }).ents;   // 那張圖的人（沒去過的圖是空的）
const seatEnt = (id) => mapEnts(DEF[id].map || 'wild').find(e => e.k === 'npc' && e.def === id);
const ageOf = (p) => Math.floor((day() - p.born) / YEAR);

/* ---------- 開局、讀檔 ---------- */
function npcFix() {
  const fresh = !S.npc; if (fresh) S.npc = {};
  const N = S.npc; for (const k of ['graves', 'chron', 'heard', 'fx']) if (!N[k]) N[k] = []; if (!N.seats) N.seats = {}; if (!N.next) N.next = 1;
  for (const d of SEAT_DEFS) if (!N.seats[d.id]) {   // 開局那一位（舊存檔沒有渡陰關的位子：照樣補）：歲數照職位的年紀區間抽（世界種子）
    const a = SEAT[d.id].age, age = a[0] + Math.floor(wr('age:' + d.id, 0, 0) * (a[1] - a[0] + 1));
    N.seats[d.id] = { p: { born: 1 - age * YEAR - Math.floor(wr('age:' + d.id, 0, 1) * YEAR) }, since: 0 };
  }
  // 舊存檔：死了的鎮民（舊規則兩天後原人復活）改成出缺，明天補人
  if (fresh && S.ents) for (const e of wildEnts()) if (e.k === 'npc' && e.dead && N.seats[e.def].p) Object.assign(N.seats[e.def], { last: N.seats[e.def].p, pv: DEF[e.def].n, p: null, until: day() + 1 });
  seatApply();
}
// DEF 就地換成現任的人；代理的副手帶上主位的店、作息（站到主位的地方顧店）
function seatApply() {
  for (const d of SEAT_DEFS) {
    const b = NPC_BASE[d.id]; for (const k in d) if (!(k in b)) delete d[k]; Object.assign(d, b);
    const st = S.npc.seats[d.id], p = st.p || st.last;
    if (p && p.n) { Object.assign(d, { n: p.n, look: p.look, temper: p.temper, lines: p.lines, pid: p.pid }); delete d.warm; NPC_GEN.used.add(p.n); }
  }
  for (const d of SEAT_DEFS) {
    const st = S.npc.seats[d.id]; if (!st.act) continue; const a = DEF[st.act];
    Object.assign(a, { act: d.id, role: a.role + '・代理' + d.role, sched: d.sched, bed: d.bed, sleep: d.sleep });
    for (const k of ['shop', 'inn', 'priest']) if (d[k]) a[k] = d[k];
  }
}
// 新任三天內不給熟客折扣（舊版 FRESH_DAYS；favor.js favorPrice 用）
function seatFresh(e) { const st = S.npc && e && S.npc.seats[e.def]; return !!(st && st.p && st.since && day() - st.since < NPCD.FRESH_DAYS); }

/* ---------- 新的人 ---------- */
function newPerson(id, sur) {
  const d = NPC_BASE[id], pid = S.npc.next++, L = d.look, sex = L.body === 'dress' ? 'f' : rnd() < .5 ? 'm' : 'f', temper = pick(SHL_DATA.FOLK.TEMPERS);
  const look = Object.assign({}, L, L.head === 'helmet' ? {} : { head: pick(NPC_HEADS[sex]) }, { hair: pick(NPC_HAIRS), skin: ri(0, 3) });
  const a = SEAT[id].age, age = ri(a[0], a[1]);
  return { pid, n: NPC_GEN.nameOf(id + '#' + pid + '#' + wseed(), d.job, sex, 0, sur), sex, look, temper, lines: NPC_GEN.folkLines(d.job, temper), born: day() - age * YEAR - ri(0, YEAR - 1) };
}
const surOf = (n) => (n && SHL_NPC_NAMES.SUR.find(s => s.length > 1 && n.startsWith(s))) || (n ? n[0] : null);
// 實體換成這個人：清掉前一個人的交情、背包，keep 是跟著人走的交情（副手升上來時帶著）
function seatEntReset(e, keep) {
  const pos = e.dead ? null : [e.x, e.y], d = DEF[e.def];
  for (const k of Object.keys(e)) delete e[k];
  Object.assign(e, mkNpc(d), keep && keep.v);
  if (pos) { e.x = pos[0]; e.y = pos[1]; }
  else if (entAt(e.x, e.y) || (P.x === e.x && P.y === e.y)) { const n = DIRS.map(([dx, dy]) => [e.x + dx, e.y + dy]).find(([x, y]) => passable(x, y, e) && !entAt(x, y) && !(P.x === x && P.y === y)); if (n) { e.x = n[0]; e.y = n[1]; } }
  refreshBag(e);
}
const PERSON_KEYS = ['aff', 'know', 'gifted', 'talkDay', 'tradeDay', 'giftDay'];

/* ---------- 世間誌、墳 ---------- */
function chron(id, ev, cause, seat) {
  const C = S.npc.chron, town = SEAT[seat || id].town; C.push(Object.assign({ d: day(), n: DEF[id].n, seat: NPC_BASE[seat || id].role, ev, cause: cause || null }, town !== 'huiyao' && { town }));
  if (C.length > NPCD.CHRON_KEEP) C.shift();
}
function chronText(r) {
  const ev = NPC_STR.ev[r.ev].replace('{seat}', r.seat);
  return (r.town && !r.seat.startsWith(townName(r.town)) ? townName(r.town) + '・' : '') + (r.ev === 'appoint' || r.ev === 'acting' ? r.n + ev : r.seat + r.n + ev) + (r.cause && NPC_STR.cause[r.cause] ? '（' + NPC_STR.cause[r.cause] + '）' : '')
    + (r.town === 'duyin' && (r.ev === 'death' || r.ev === 'killed') ? '，葬在關外' : '');   // 渡陰關沒有墳地
}
function graveAdd(id, p, cause) {
  const G = S.npc.graves, d = NPC_BASE[id], at = SEAT[id].town === 'huiyao' ? graveSpot(G) : null;   // 渡陰關的人葬在關外：記在存檔、不立碑
  const g = { id: 'g' + (G.length + 1), n: DEF[id].n, seat: d.role, born: p.born, died: day(), cause, dug: 0, goods: d.shop ? 'rich' : d.guard ? 'official' : SEAT[id].tier === 'street' ? 'poor' : 'common' };
  // shortcut: 墳地只排 20 個位子，滿了的照樣記在存檔但地圖上不立碑；墳多了再擴墳地或照舊版送沼邊義莊
  if (at) { g.x = at[0]; g.y = at[1]; }
  G.push(g); graveCap(G); return g;
}
// 沒立碑的墳（墳地滿了、葬在關外）只留最近 40 筆，存檔才不會越玩越大；立了碑的都留著
function graveCap(G) { const off = G.filter(g => g.x === undefined); for (const g of off.slice(0, Math.max(0, off.length - 40))) G.splice(G.indexOf(g), 1); }
// 下一座碑立在哪（GRAVE_AT 照立了碑的數目排）
const graveSpot = (G) => GRAVE_AT[G.filter(g => g.x !== undefined).length];
const graveAt = (k) => S.npc && CUR_MAP === 'wild' ? S.npc.graves.find(g => g.x !== undefined && K(g.x, g.y) === k) : null;
const yearName = (d) => { const y = Math.floor((d - 1) / YEAR); return y < 0 ? `元年前 ${-y} 年` : (SHL_DATA.YEAR_NAMES[y] || y + 1) + '年'; };
const dateName = (d) => yearName(d) + SHL_DATA.SEASONS[Math.floor(((d - 1) % YEAR) / 30)] + ' ' + (((d - 1) % 30) + 1) + ' 日';
function graveText(g) { return `${g.n}\n${g.seat}\n生於${yearName(g.born)}，卒於${dateName(g.died)}，享年 ${Math.floor((g.died - g.born) / YEAR)} 歲。${NPC_STR.cause[g.cause] ? '\n' + NPC_STR.cause[g.cause] + '。' : ''}`; }

/* ---------- 出缺、代理、補人（舊版 leave、vacate、fill） ---------- */
// why：death、migrate、promote、replace；cause：old 病故、player 死在你手上、world 死於非命
function seatLeave(id, why, cause) {
  const N = S.npc, st = N.seats[id], p = st.p; if (!p) return;
  chron(id, why === 'death' && (cause === 'player' || cause === 'world') ? 'killed' : why, why === 'death' ? cause : null);
  if (why === 'death') graveAdd(id, p, cause);
  for (const k in N.seats) if (N.seats[k].act === id) N.seats[k].act = null;   // 他正在代理的位子沒人代理了，等補人
  Object.assign(st, { p: null, last: p, pv: DEF[id].n, act: null });
  const e = seatEnt(id); if (e && !e.dead) { e.dead = 1; e.deadT = S.t; e.inv = []; e.gold = 0; e.follow = 0; }   // 病故、遷走：人就不見了
  if (why === 'promote' || why === 'replace' || why === 'retire') { seatFill(id); return; }
  const T = SEAT[id].tier === 'street' ? 'field' : SEAT[id].tier, v = NPCD.VAC[why === 'migrate' ? 'migrate' : 'death'][T];
  st.until = day() + ri(v[0], v[1]);
  const dep = SEAT[id].dep, de = dep && seatEnt(dep);
  if (dep && N.seats[dep].p && de && !de.dead) { st.act = dep; chron(dep, 'acting', null, id); }
  seatApply();
}
function seatFill(id) {
  const N = S.npc, st = N.seats[id], S0 = SEAT[id], dep = S0.dep, de = dep && seatEnt(dep);
  const up = (S0.succ === 'internal' || S0.succ === 'master') && dep && N.seats[dep].p && de && !de.dead;   // 師徒、內部升任：副手接；世襲：同姓的新人；其餘外派或居民池（第二版都是新的人）
  const keep = up ? { v: Object.fromEntries(PERSON_KEYS.filter(k => de[k] !== undefined).map(k => [k, de[k]])) } : null;
  if (up && !N.seats[dep].p.n) { const b = NPC_BASE[dep]; Object.assign(N.seats[dep].p, { pid: N.next++, n: b.n, look: b.look, temper: temperKey(b), lines: b.lines }); }   // 開局那一位副手：把他的樣子寫進存檔
  Object.assign(st, { p: up ? N.seats[dep].p : newPerson(id, S0.succ === 'hereditary' ? surOf(st.pv) : null), since: day(), until: null, act: null });
  if (up) Object.assign(N.seats[dep], { p: null, last: st.p, pv: st.p.n });
  seatApply();
  const e = seatEnt(id); if (e) seatEntReset(e, keep);
  chron(id, 'appoint');
  if (up) { seatFill(dep); }   // 副手位即時補（舊版升遷鏈）
}
/* ---------- 每天清晨（dawn） ---------- */
// town：只換這個鎮的位子（每張圖的換日各跑一次）
function npcDawn(town) {
  if (!S.npc) return; const N = S.npc, defs = SEAT_DEFS.filter(d => SEAT[d.id].town === (town || 'huiyao'));
  for (const d of defs) { const st = N.seats[d.id]; if (!st.p && st.until <= day()) seatFill(d.id); }
  // 舊版 seatRoll：每天 RATE[tier] 的機率有事，原因照 CAUSE 分；病故 × AGE_MULT（歲數）÷ 同層的平均（所以總數不變、老的多死）
  const live = defs.filter(d => { const e = seatEnt(d.id); return N.seats[d.id].p && !SEAT[d.id].kid && e && !e.dead && !e.follow; }), E = {};
  for (const d of live) { const T = SEAT[d.id].tier; E[T] = E[T] || [0, 0]; E[T][0] += NPCD.AGE_MULT(ageOf(N.seats[d.id].p)); E[T][1]++; }
  for (const d of live) {
    const T = SEAT[d.id].tier, h = NPCD.RATE[T], C = NPCD.CAUSE, u = rnd();
    const w = [['death', C.death * NPCD.AGE_MULT(ageOf(N.seats[d.id].p)) / (E[T][0] / E[T][1]) * (typeof festWinter === 'function' ? festWinter(ageOf(N.seats[d.id].p)) : 1)], ['migrate', C.migrate], ['replace', C.replace], ['promote', C.promote]];
    let acc = 0; for (const [why, wt] of w) { acc += h * wt; if (u < acc) { seatLeave(d.id, why, why === 'death' ? 'old' : null); break; } }
  }
}
// game.js killEnt：鎮民被殺
function npcKilled(e, mine) { if (S.npc && S.npc.seats[e.def] && S.npc.seats[e.def].p) seatLeave(e.def, 'death', mine ? 'player' : 'world'); }

/* ---------- 地圖上的墳與富脈（每格畫面呼叫；地圖陣列換圖時重蓋，照存檔補回） ---------- */
function npcSync() {
  if (!S || !S.npc || CUR_MAP !== 'wild') return;
  const free = (x, y) => !entAt(x, y) && !(P.x === x && P.y === y), G0 = S.npc.graves, F0 = S.npc.fx;
  // 開新局、讀別的檔不會重蓋地圖：上一局的墳與富脈收掉
  GRAVE_AT.forEach(([x, y]) => { if (OB[K(x, y)] === O.TOMB && !G0.some(g => g.x === x && g.y === y)) OB[K(x, y)] = 0; });
  for (const k in NODE_AT) if (NODE_AT[k].rich && !F0.some(f => f.k === 'vein' && K(f.x, f.y) === +k)) { OB[k] = 0; delete NODE_AT[k]; }
  for (const g of G0) {
    if (g.x === undefined) continue; const k = K(g.x, g.y), o = OB[k];
    if (o !== O.TOMB && !(o >= O.WALL_H && o <= O.WALL_R) && GR[k] !== G.WATER && free(g.x, g.y)) { OB[k] = O.TOMB; delete OVAR[k]; }
  }
  for (const f of S.npc.fx) if (f.k === 'vein' && !NODE_AT[K(f.x, f.y)] && free(f.x, f.y)) { const k = K(f.x, f.y); OB[k] = f.o; NODE_AT[k] = { o: f.o, i: 0, n: 1, a: f.a, rich: 1 }; }
}

/* ---------- 傳聞 ---------- */
const RUMOR_NAME = { vein: RM.kinds.vein.name, beast: RM.kinds.beast.name, tide: '獸潮', people: '人事' };
const areaOfId = (id) => AREAS.find(a => AREA_ID[a[0]] === id);
// 地點裡挑一格（ok 判斷），隨機起點
function areaSpot(a, ok) {
  const cs = []; for (let y = a[2] - a[4]; y <= a[2] + a[4]; y++) for (let x = a[1] - a[3]; x <= a[1] + a[3]; x++) if (inb(x, y) && areaAt(x, y) === a && ok(x, y)) cs.push([x, y]);
  return cs.length ? pick(cs) : null;
}
const openCell = (x, y) => { const k = K(x, y); return !OB[k] && GR[k] !== G.WATER && GR[k] !== G.BRIDGE && !ROAD[k] && ZN[k] < 0 && !NODE_AT[k] && !entAt(x, y) && !(P.x === x && P.y === y); };
// 四周八格都走得到：擺一個點不會截斷路
const veinOk = (x, y) => openCell(x, y) && [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].every(([dx, dy]) => passable(x + dx, y + dy) && !NODE_AT[K(x + dx, y + dy)]);
const tideSoon = () => { const w = S.tide; return tideOn() || !!(w && !w.end && w.next - day() <= 3); };
// 擲一則：題材照舊版權重（富脈 30、異獸 30；獸潮、人事是第二版補的各 20，有得說才擲）。同時只放一處富脈、一頭異獸
function rumorNew() {
  const N = S.npc, ks = [], d = day(), ch = N.chron.filter(r => d - r.d <= 7 && r.ev !== 'acting');
  if (onWild() && !N.fx.some(f => f.k === 'vein')) ks.push(['vein', 30]);   // 富脈、異獸放在灰窯原：人在別張圖（腐骨沼的閒聊）不擲
  if (onWild() && !N.fx.some(f => f.k === 'beast')) ks.push(['beast', 30]);
  if (tideSoon()) ks.push(['tide', 20]);
  if (ch.length) ks.push(['people', 20]);
  while (ks.length) {
    const kind = pickWt(ks); ks.splice(ks.findIndex(x => x[0] === kind), 1);
    let text = null, a = null;
    if (kind === 'vein' || kind === 'beast') {
      const id = pick(RM.kinds[kind].nodes.filter(areaOfId)); a = id && areaOfId(id); if (!a) continue;
      if (kind === 'vein') {
        const p = areaSpot(a, veinOk); if (!p) continue;
        N.fx.push({ k: 'vein', x: p[0], y: p[1], o: pick([O.GN_FE, O.GN_CU]), a: a[0], until: d + RM.days }); npcSync();
      } else {
        const p = areaSpot(a, (x, y) => passMon(x, y) && openCell(x, y) && mdist({ x, y }, P) > 10); if (!p) continue;
        const e = spawnFoe('redboar', p[0], p[1]); e.core = 1;
        N.fx.push({ k: 'beast', id: e.id, a: a[0], until: d + RM.days });
      }
      text = RM.kinds[kind].text[0].replace('{n}', a[0]);
    } else if (kind === 'tide') text = tideRumor();
    else { const r = pick(ch); text = r.ev === 'appoint' ? `聽說${r.n}接任了${r.seat}。` : `聽說${r.seat}${r.n}${NPC_STR.ev[r.ev]}了。`; }
    const r = { d, kind, text, a: a && a[0] }; N.heard.push(r); if (N.heard.length > 30) N.heard.shift();
    return r;
  }
  return null;
}
// 過期：富脈收掉、異獸沒人看見時走掉
function rumorDawn() {
  const N = S.npc;
  N.fx = N.fx.filter(f => {
    if (f.until > day()) return true;
    if (f.k === 'vein') { const k = K(f.x, f.y); if (NODE_AT[k] && NODE_AT[k].rich) { OB[k] = 0; delete NODE_AT[k]; } }
    else { const e = S.ents.find(x => x.id === f.id); if (e && !e.dead && !e.aw) S.ents.splice(S.ents.indexOf(e), 1); }
    return false;
  });
}
// 異獸（傳聞放的）必掉內丹：山獵盟升老獵要的
KILL_HOOKS.push((e) => { if (e.core) { e.inv.push({ id: 'beast_core', n: 1 }); log(`你從${eName(e)}的腹中剖出一顆${ITEMS.beast_core.n}。`, 'good'); } });
// 客棧打聽（舊版 hearRumor）：一則 5 兩（熟面以上 3 兩、探聞 50 減半）；每天第一則請客的喝了就說（冷淡、仇視沒有），仇視不賣
const rumorCost = () => { const b = perk('tan', 50) ? Math.ceil(RM.cost / 2) : RM.cost, c = fvHere(FV.RUMOR_COST); return c === undefined ? b : Math.min(b, c); };
// 探聞 25 聽話聽音：傳聞後面多一句你自己的判斷（這幾類都是真的，判斷說得出為什麼像真的）
const RUMOR_JUDGE = { vein: `聽著像真的——說的是哪一片、挖到什麼都對得上，${RM.days} 天內去還趕得上。`, beast: `聽著像真的——說得出在哪一帶出沒，${RM.days} 天內去還找得到。`, tide: '聽著像真的——山裡的獸這幾天確實躁。', people: '聽著像真的——衙門口貼過告示。' };
const rumorJudge = (r) => (hasSk('tan_25') && RUMOR_JUDGE[r.kind] ? `（${RUMOR_JUDGE[r.kind]}）` : '');
const rumorFree = () => !['cold', 'hate'].includes(favorTier()) && S.npc.rfree !== day();
function hearRumor(e) {
  if (townHere() && favorTier() === 'hate') return log(FV_STR.noRumor.replace('{name}', eName(e)), 'bad');
  const free = rumorFree(), c = free ? 0 : rumorCost();
  if (P.gold < c) return log('銀兩不夠，請不起酒。', 'bad');
  const r = rumorNew(); if (!r) return log(`${eName(e)}：「這兩天沒什麼新鮮事。」`, 'npc');
  P.gold -= c; const sh = tillOf(e); S.cash[sh] = shopCash(sh) + c; if (free) S.npc.rfree = day();
  gainProf('tan', 6);
  log((c ? `請了一輪酒（${c} 兩）。` : '') + `聽來一則${RUMOR_NAME[r.kind]}傳聞：${r.text}${rumorJudge(r)}`, 'good');
  endTurn(30);
}
// 閒聊（對話面板「交談」）：一天最多聽到一則，一成機會
function rumorChat() {
  if (S.npc.cday === day() || rnd() >= 0.1) return null;
  const r = rumorNew(); if (!r) return null;
  S.npc.cday = day(); gainProf('tan', 3); log(`閒聊中聽到一則${RUMOR_NAME[r.kind]}傳聞：${r.text}${rumorJudge(r)}`, 'good');
  return r.text;
}

/* ---------- 共用走位（第 37 批 7N）---------- */
// 鎮民找路改成整張圖找：原本的 3000 步在大圖上不夠（扶桑一趟要一百多格，空地一展開就超過），人就站在半路一整個時辰。
// 下一步躺著睡覺的人、站著不走的怪（換不了位；怪擋到第二回合才算）：繞開他找路，不然重找還是同一條路、一站幾個時辰；繞不過去就算了，等下一回合。
{ const ST0 = stepTo; stepTo = function (e, tx, ty, maxN) {
  if (e.k !== 'npc' || maxN) return ST0(e, tx, ty, maxN);
  const nk = e._path && e._path.length && e._pt === K(tx, ty) ? e._path[e._path.length - 1] : -1, o = nk >= 0 && entAt(nk % MW, (nk / MW) | 0);
  if (o && o !== e && (o.st === 's' || (o.k === 'mon' && e._wait))) { FP_AVOID = nk; const alt = findPath(e, e.x, e.y, tx, ty, MW * MH); FP_AVOID = -1; if (alt && alt.length) e._path = alt; }
  return ST0(e, tx, ty, MW * MH);
}; }
// 床被別人先躺了（兩個人登記同一張床、或床邊擠著人）：走到床邊三格內就地睡下，不在屋裡站一整夜
{ const NT0 = npcTurn; npcTurn = function (e) {
  const d = DEF[e.def];
  if (e.k === 'npc' && !e.follow && !e.down && e.st !== 'h' && e.st !== 'f' && d && d.sleep && !d.road && !(d.stir) && inHours(hour(), d.sleep) && !(e.awake > S.t)) {
    const b = d.bed || d.pos, o = entAt(b[0], b[1]), k = K(e.x, e.y);
    if (o && o !== e && Math.abs(e.x - b[0]) + Math.abs(e.y - b[1]) <= 3 && OB[k] !== O.DOOR && !ROAD[k]) { e.st = 's'; return; }
  }
  return NT0(e);
}; }
