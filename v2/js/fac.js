'use strict';
/* V2-DC 勢力聲望（破曉、天星、鴉衛）、名聲（武名、匠名、醫名）與鴉巢。
   聲望存 S.rep，名聲存 P.fame；門檻、來源、名聲的數字照舊版 SHL_DATA.FACTIONS、js/fame_data.js（原樣載入）、js/fame.js。
   行會聲望照 P.guild 不動。城況在 towns.js，畫面在 panel_fac.js，圖在 art_fac.js。 */

/* ---------- 聲望 ---------- */
const FAC = SHL_DATA.FACTIONS, FAC_IDS = ['dawn', 'star', 'crow'];
const FAC_COL = { dawn: '#f2b04a', star: '#7fb6f0', crow: '#b9a6d8' };
// 門檻：[聲望, 小圖示, 名稱, 說明]
const FAC_PERK = {
  dawn: [[10, 'w_spear', '撈人與疏通', '坐牢時託破曉的人撈你改判輕刑；在告示牌前疏通通緝（善惡平常以上、十天一次，通緝值 −30）；紅霧潮戒嚴時拒馬放你過去。'], [20, 'ui_coin', '委託報酬 +15%', '鎮上委託榜的賞金多一成半。']],
  star: [[10, 'ui_coin', '九五折', '天星的店（天星分號、天星關市、天星騾車）九五折；貨郎多拿 2 件貨給你挑。'], [25, 'bag', '精工大囊', '灰窯鎮的天星分號肯賣精工大囊（隔天上架）。']],
  crow: [[6, 'ui_rumor', '辨傳聞', '鴉衛線人替你辨聽來的傳聞是真是假。'], [8, 'ui_explore', '問天候', '線人告訴你往後兩天的天候。'], [14, 's_yaying', '〈鴉影〉', '線人傳授〈鴉影〉：一時之間敵人的攻擊必定落空。']]
};
// 怎麼漲：[小圖示, 短字]
const FAC_HOW = {
  dawn: [['ui_quest', '委託 +2'], ['w_spear', '端營 +2'], ['a_bone', '清窟 +4'], ['w_blade', '獸潮 +5'], ['ui_coin', '資助巡邏']],
  star: [['ui_coin', '天星買賣 ÷50'], ['bag', '商隊求援 +2'], ['parcel', '追回貨 +2']],
  crow: [['ui_rumor', '回報傳聞 +2'], ['ui_explore', '查證 +1']]
};
const facS = () => S.rep || (S.rep = { dawn: 0, star: 0, crow: 0 });
const repOf = (f) => (S && S.rep && S.rep[f]) || 0;
// quiet：零頭（付費鑑定一次 +0.08）不每次寫一行，跨過整數才寫
function facRep(f, n, why, quiet) {
  if (!FAC[f] || !n) return 0;
  const R = facS(), v0 = R[f] || 0; R[f] = r2(Math.max(0, v0 + n)); n = r2(R[f] - v0); if (!n) return 0;
  if (quiet && Math.floor(R[f]) === Math.floor(v0)) return n;
  if (n > 0) FLOATS.push({ ent: P, x: P.x, y: P.y, text: '+' + n, ic: 'fac_' + f, color: FAC_COL[f], t0: performance.now() + 120, dur: 1500 });
  log(`${FAC[f].name}聲望 ${n > 0 ? '+' : ''}${n}（${Math.floor(R[f])}）${why ? '・' + why : ''}。`, n > 0 ? 'good' : 'bad');
  for (const p of FAC_PERK[f]) if (v0 < p[0] && R[f] >= p[0] && typeof facCard === 'function') facCard(f, p);
  return n;
}
// 跌不破已到的門檻（舊版長期委託逾期）
function facLose(f, n, why) { const v = repOf(f), floor = Math.max(0, ...FAC_PERK[f].map(p => p[0]).filter(t => v >= t)); return facRep(f, -Math.min(n, Math.max(0, v - floor)), why); }

/* ---------- 破曉：委託、逾期、端營、清窟、獸潮、軍牌、撈人與疏通 ---------- */
{ const Q0 = questReward; questReward = function (q) { return Math.round(Q0(q) * (repOf('dawn') >= 20 ? 1.15 : 1)); }; }
{ const C0 = questClaim; questClaim = function (q) {
  const s0 = q.status; C0(q); if (s0 === q.status || q.status !== 'claimed') return;
  facRep('dawn', 2, '交了委託');
  if (q.kind === 'deliver') facRep('star', 2, '送貨');   // 送貨委託是 V2-DA 的，有才接
}; }
{ const T0 = questTick; questTick = function () {
  const n = S.quests.filter(q => q.status === 'active' && longDays(q) && day() >= q.taken + longDays(q)).length;
  T0(); if (n) facLose('dawn', n, '長期委託逾期');
}; }
{ const D0 = dyCleared; dyCleared = function (s) { const on = s.st === 'on' && s.kind === 'camp'; D0(s); if (on) { facRep('dawn', 2, '端掉流寇營'); fameSrc('clear_camp'); } }; }
// 獸潮：一波裡在灰窯原打倒 4 隻野獸＝擊退（舊版 TIDE.need），破曉 +5、武名、鎮衙從財庫賞 50 兩，隔天的城況 +3/+2
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon' || !FOE[e.mon] || !FOE[e.mon].beast || !onWild() || typeof tideOn !== 'function' || !tideOn()) return;
  const X = facX(), T = SHL_DATA.TIDE; if (X.tide.s !== S.tide.start) X.tide = { s: S.tide.start, n: 0 };
  if (++X.tide.n !== T.need) return;
  facRep('dawn', 5, '擊退獸潮'); fameSrc('hold_tide');
  const W = twS(); W.repel = day(); const t = W.huiyao, pay = Math.min(T.reward, Math.floor(t.T)); t.T = r2(t.T - pay); P.gold += pay;
  log(`這一波獸潮叫你擋下來了。鎮衙從財庫撥了 ${pay} 兩謝你。`, 'good'); twNews('huiyao', '有人擋下了這一波獸潮。');
});
// 古窯的王：破曉「清窟」+4、武名照古窯的風險分三檔
KILL_HOOKS.push((e) => {
  if (e.boss && e.dun && !e.deep) { facRep('dawn', 4, { jiku: '清了沉淵祭窟', liekou: '清了酉神裂口' }[e.clear] || '清了古窯'); fameSrc(SHL_DATA.FAME.BOSS[(e.clear ? SHL_DATA.DUNGEONS[e.clear] : GY).risk] || 'boss_s'); }
  if (e.core) fameSrc('beast_rare');   // 傳聞放的異獸
});
// 軍牌（V2-DB）：ITEMS 裡名字有「軍牌」的東西，告示牌前上繳，每塊 +1
const facTagId = () => Object.keys(ITEMS).find(k => /軍牌/.test(ITEMS[k].n));
function facTagIn() { const id = facTagId(), n = id ? countItem(id) : 0; if (!n) return; takeItems(id, n); facRep('dawn', n, `上繳軍牌 ${n} 塊`); UI.refresh(); }
// 疏通：破曉 10、善惡平常以上、十天一次、通緝值 −30
const facShuWhy = () => repOf('dawn') < 10 ? '要破曉聲望 10' : K_ORDER.indexOf(kTier(P.karma)) < 2 ? '善惡要平常以上' : !(lawSt().w > 0) ? '沒有通緝' : lawSt().case ? '人在牢裡' : facX().shu > day() ? `還要等 ${facX().shu - day()} 天` : '';
function facShu() { if (facShuWhy()) return log(facShuWhy() + '。', 'bad'); const s = lawSt(); s.w = r2(Math.max(0, s.w - 30)); facX().shu = day() + 10; stepTier(); if (!s.w) clearW(0); log('破曉的人替你在衙門裡打點了一番，通緝值 −30。', 'good'); UI.refresh(); }
// 撈人：破曉 10，坐牢時託人改判輕刑（一案一次）
function facBail() {
  const s = lawSt(), C = s.case; if (!C || C.dawn || repOf('dawn') < 10) return;
  C.dawn = 1; C.stage = 'jail'; s.felony = false; C.days = Math.min(C.days, LAW.JAIL.parole.days); C.end = Math.min(C.end, S.t + C.days * 1440);
  log('破曉軍團的人來衙門說了幾句話，你的案子改判輕刑。', 'good'); save(); UI.refresh();
}
{ const J0 = UI.jail; UI.jail = () => {
  J0(); const p = PANEL; if (!p) return; const r0 = p.render, c0 = p.on.c;
  p.render = function () { const o = r0.call(this), C = lawSt().case; if (C && !C.dawn && repOf('dawn') >= 10) o.body = o.body.replace(/<\/div>$/, optHTML({ act: 'c', arg: 'dawn', label: '託破曉的人撈你', extra: `破曉聲望 10・改判輕刑（最多 ${LAW.JAIL.parole.days} 天）` }) + '</div>'); return o; };
  p.on.c = function (a) { if (a === 'dawn') { facBail(); if (!lawSt().case) closePanel(); return; } return c0.call(this, a); };
  renderPanel();
}; }

/* ---------- 天星：店裡買賣、九五折、貨郎、精工大囊、歸還天星貨 ---------- */
const facStar = (e) => { const sh = e && shopOf(e), B = sh && SHL_DATA.BUILDINGS[sh]; return !!(B && B.faction === 'star'); };
{ const B0 = buy, S0 = sell;
  buy = function (e, i, n) { const g = P.gold, r = B0(e, i, n); if (facStar(e) && g > P.gold) facRep('star', r2((g - P.gold) / 50), '天星買賣', 1); return r; };
  sell = function (e, idx, n) {
    const it = P.inv[idx], own = it && (P.made || {})[it.id] > 0 && ITEMS[it.id] && ITEMS[it.id].t === 'fu', g = P.gold, r = S0(e, idx, n);
    if (P.gold > g) { if (facStar(e)) facRep('star', r2((P.gold - g) / 50), '天星買賣', 1); if (own) fameSrc('fu_sold', { v: .1 * (n || 1) }); }
    return r;
  }; }
PRICE_MULTS.push((e) => (facStar(e) && repOf('star') >= 10 ? 0.95 : 1));
{ const P0 = pedStock; pedStock = function (loc, d) {
  const out = P0(loc, d); if (repOf('star') < 10) return out;
  const more = PED_ROWS.filter(r => !out.some(o => o.id === r[0])).sort((a, b) => strH(d + loc + a[0]) - strH(d + loc + b[0])).slice(0, 2);
  return out.concat(more.map(([id, n]) => ({ id, n })));
}; }
if (ITEMS.bag_fine && SHOPS.hy_market) SHOPS.hy_market.stock.push(['bag_fine', 1, 180]);   // 放天星分號：關市刻意不上架精製行囊（tests/road.js）
{ const F0 = shelfOk; shelfOk = function (sh, id, t) { return id === 'bag_fine' && sh === 'hy_market' ? repOf('star') >= 25 : F0(sh, id, t); }; }
// 帶天星記號的貨（劫來的）拿去天星的店主：歸還，+2
function facGive(e) { const its = P.inv.filter(it => it.st === 'star'); if (!its.length) return; for (const it of its.slice()) removeItem(P.inv.indexOf(it), it.n); facRep('star', 2, '追回天星的貨'); lawDeed('return_item', true); say(e, '「這是我們的貨！好漢有心了。」'); UI.refresh(); }

/* ---------- 名聲 ---------- */
const FM = SHL_DATA.FAME, FMS = SHL_DATA.FAME_STR, FM_LINES = FM.LINES;
const fameS = () => P.fame || (P.fame = { v: {}, peak: {}, last: {}, by: {}, title: null, titleN: 0, ht: 0, dd: 0, dy: 0, rd: 0 });
const fameOf = (l) => (P && P.fame && P.fame.v[l]) || 0;
const fmTier = (v) => { let t = 0; FM.TIERS.forEach(([lo], i) => { if (v >= lo) t = i; }); return t; };
function fameTop() { let b = { line: 'wu', v: 0, tier: 0 }; for (const l of FM_LINES) { const v = fameOf(l); if (v > b.v) b = { line: l, v, tier: fmTier(v) }; } return b; }
const fmBest = (l) => { const b = (P.fame && P.fame.by[l]) || {}; let id = null; for (const k in b) if (id === null || b[k] > b[id]) id = k; return id; };
const fameTitle = () => (P.fame && P.fame.title ? FM.TITLE[P.fame.title.id] || FM.TITLE_DEF[P.fame.title.line] : null);
// shortcut: 名聲只記一區（灰窯原，渡陰關也算），沒有舊版大區的遠近折扣（同山 ×0.5、別山 ×0.25）；開第二大區時照 fame.js get() 分區記
function fameAdd(line, v, o) {
  o = o || {}; if (!v || !FM.NAMES[line]) return 0;
  const f = fameS(), cur = fameOf(line);
  if (!o.big) {   // 小事的天花板
    let out = 0, c = cur, raw = v;
    for (const [hi, m] of FM.SMALL_CAP) { if (c >= hi) continue; if (raw <= 0 || !m) break; const take = Math.min(raw, (hi - c) / m); out += take * m; c += take * m; raw -= take; }
    v = out;
    const cap = FM.DAY_CAP[line]; if (cap !== undefined) { if (f.dd !== day()) { f.dd = day(); f.dy = 0; } v = Math.min(v, cap - f.dy); if (v > 0) f.dy = r2(f.dy + v); }
  }
  v = r2(v); if (v <= 0) return 0;
  const t0 = fmTier(cur); f.v[line] = r2(Math.min(FM.MAX, cur + v)); f.last[line] = day(); f.peak[line] = Math.max(f.peak[line] || 0, f.v[line]);
  if (o.src) { const b = f.by[line] = f.by[line] || {}; b[o.src] = r2((b[o.src] || 0) + v); }
  const t1 = fmTier(f.v[line]);
  if (t1 > t0) {
    if (t1 >= 2 && t1 > f.ht) { f.ht = t1; if (f.titleN < 3) { f.title = { id: fmBest(line), line, d: day() }; f.titleN++; } }
    const how = FMS.how[t1].replace('{title}', fameTitle() || FM.TITLE_DEF[line]);
    log(`灰窯原的人開始${how}了。（${FM.NAMES[line]}・${FM.TIERS[t1][1]}）`, 'good');
    if (typeof facBanner === 'function') facBanner(`你在灰窯原${FM.TIERS[t1][1]}（${FM.NAMES[line]}）`, 'fame');
  }
  return v;
}
function fameSrc(id, o) { const s = FM.SRC[id]; return s ? fameAdd(s[0], (o && o.v) || s[1], Object.assign({ src: id, big: s[2] === 'L' }, o)) : 0; }
// 淡：30 天沒進帳後每 10 天 ×0.98，不低於最高值的一半（不掉檔的橫幅，只寫紀錄）
function fameDaily() {
  if (!P.fame) return; const Q = FM.DECAY, f = P.fame;
  for (const l of FM_LINES) {
    const v = f.v[l], idle = day() - (f.last[l] || day()); if (!v || !(idle > Q.idle && (idle - Q.idle) % Q.every === 0)) continue;
    const nv = r2(Math.max(v * Q.k, Math.min(v, (f.peak[l] || 0) * Q.floor))); if (fmTier(nv) < fmTier(v)) log(`灰窯原的人漸漸${FMS.how[0]}了。（${FM.NAMES[l]}・${FM.TIERS[fmTier(nv)][1]}）`); f.v[l] = nv;
  }
}
// 風評（現算）：榜上有名／人人怕他／名聲不好／有口碑
function fameRepute() {
  const W = P.wanted || 0, Fv = fameTop().tier, Kt = kTier(P.karma);
  const R = FM.REPUTE.find(r => (r.W !== undefined ? W >= r.W : Fv >= r.F && r.K.includes(Kt)));
  return R ? { id: R.id, name: R.name, call: typeof R.call === 'string' ? R.call : R.call[fameTop().line] } : { id: null, name: '', call: '' };
}
function fameCall() {
  const tp = fameTop(), rp = fameRepute(), t = tp.tier >= 2 ? fameTitle() : null;
  if (rp.id === 'bounty') return t ? FMS.bountyAfter.replace('{title}', t) : rp.call;
  if (rp.id === 'dread' || rp.id === 'bad') return rp.call;
  if (!tp.tier) return null;
  const base = t ? (tp.tier >= 4 ? FMS.calledTop : FMS.called).replace('{title}', t) : FMS.known.replace('{what}', FM.KNOWN[fmBest(tp.line)] || FM.NAMES[tp.line] + '響亮');
  return rp.id === 'good' ? base + (t ? '的' : '') + rp.call : base;
}
// 招呼帶稱呼（泡泡）
{ const G0 = greetLine; greetLine = function (e) { const g = G0(e), c = !P.wanted && fameTop().tier ? fameCall() : null; return c ? FMS.greet.replace('{call}', c) + '，' + g : g; }; }
// 匠名：自己做的東西賣價 ×1–1.20
SELL_MULTS.push((e, it) => ((P.made || {})[it.id] > 0 ? FM.EFFECT.worth[fmTier(fameOf('jiang'))] : 1));
// 有通緝時更容易被認出
{ const R0 = reportP; reportP = function (e) { const p = R0(e); return P.wanted >= 1 && P.fame ? clamp(p * FM.EFFECT.detect[fameTop().tier], LAW.P_DETECT.lo, LAW.P_DETECT.hi) : p; }; }
// 打出良品、稀有（兵甲）；行會訂製單
{ const M0 = craftMake; craftMake = function (c) {
  const n0 = {}; for (const it of P.inv) n0[it.id + '|' + it.q] = (n0[it.id + '|' + it.q] || 0) + it.n;
  const r = M0(c);
  for (const it of P.inv) { if (!SHL_DATA.BASES[it.id] || !(it.n > (n0[it.id + '|' + it.q] || 0))) continue; if (it.q === 'blue') fameSrc('forge_blue'); else if (it.q === 'rare' || it.q === 'legend') fameSrc('forge_rare'); }
  return r;
}; }
{ const G0 = guildTurnIn; guildTurnIn = function (f, id) { const j = gd(f).jobs.find(x => x.id === id), r = G0(f, id); if (r === '' && j && j.kind === 'order') fameSrc('order'); return r; }; }

/* ---------- 鴉衛：查證、回報、辨傳聞、問天候、鴉影 ---------- */
const facX = () => S.facx || (S.facx = { nest: 0, tide: { s: 0, n: 0 }, shu: 0, judge: 0 });
// 查證：聽過的傳聞，自己走到那個地方看過（獸潮傳聞等到獸潮真的來了）＝ +1；之後找鴉衛線人回報 +2
{ const M0 = mapTick; mapTick = function (o) {
  M0(o);
  if (!S.npc || !onWild() || S.t % 10) return;
  const here = regionName(P.x, P.y);
  for (const r of S.npc.heard) if (!r.chk && ((r.a && r.a === here) || (r.kind === 'tide' && tideOn()))) { r.chk = 1; facRep('crow', 1, '查證了一則傳聞'); }
}; }
RUMOR_NAME.crow = '怪事'; RUMOR_NAME.fame = '名人';
{ const R0 = rumorNew; rumorNew = function () {
  const tp = fameTop(), f = P.fame;
  if (tp.tier >= 2 && f && f.rd !== day() && onWild()) {   // 一方知名以上：客棧、茶攤一天多一句談你的
    f.rd = day(); const r = { d: day(), kind: 'fame', text: FMS.rumor.replace('{who}', '酒客').replace('{name}', P.name || '你').replace('{what}', FM.KNOWN[fmBest(tp.line)] || '').replace('{title}', fameTitle() || FM.TITLE_DEF[tp.line]).replace(/^酒客說：/, '') };
    S.npc.heard.push(r); if (S.npc.heard.length > 30) S.npc.heard.shift(); return r;
  }
  const r = R0(); if (r || facX().nest || !onWild()) return r;
  facX().nest = 1; const c = { d: day(), kind: 'crow', text: '岔口北邊那座塌了的烽燧，烏鴉特別多，天黑了還有人站在底下。' }; S.npc.heard.push(c); if (S.npc.heard.length > 30) S.npc.heard.shift();
  return c;
}; }
// 岔口路牌「細看」
const FORK_SIGN = [FORK[0] + 2, FORK[1] - 1];
{ const IO0 = interactObj; interactObj = function (x, y) {
  if (onWild() && x === FORK_SIGN[0] && y === FORK_SIGN[1]) return UI.choice('路牌', SIGNS[K(x, y)], [['細看', () => { log(facX().nest ? '路牌背面那隻炭畫的烏鴉，指著北邊的烽燧。' : '路牌背面有人用炭畫了一隻烏鴉，鴉嘴朝北——指著北邊那座塌了半邊的烽燧。', 'good'); facX().nest = 1; }]]);
  if (onWild() && OB[K(x, y)] === O.YC_TOWER) return UI.info('烽燧', facX().nest ? '塌了半邊的烽燧。夯土台上一個冷掉的火盆，木梯斷了兩截。烏鴉在這裡進進出出，黃昏以後台腳站著一個戴斗笠的人。' : '塌了半邊的烽燧，夯土台上一個冷掉的火盆。烏鴉特別多。');
  return IO0(x, y);
}; }
const NEST = { x: 77, y: 47, tower: [76, 46], trees: [[74, 48], [79, 48]], man: [77, 48] };
DEF.yc_crow = { id: 'yc_crow', n: '戴斗笠的人', role: '鴉衛線人', job: 'drifter', temper: 'quiet', lvl: 8, look: { head: 'hat', hair: '#222', skin: 1, body: 'robe', cloth: '#2e2a36', trim: '#4a4458', hat: '#3a3226' },
  pos: NEST.man.slice(), sched: [[0, NEST.man[0], NEST.man[1], 0]], lines: ['……烏鴉看得比人多。', '聽到什麼，說來聽聽。', '天亮之前我都在。'], brave: 1, twd: 1 };
const ycHere = () => onWild() && facX().nest && (hour() >= 17 || hour() < 6);
function ycSync() {
  const e = S.ents.find(x => x.def === 'yc_crow' && !x.dead);
  if (ycHere() && !e) { const n = mkNpc(DEF.yc_crow); n.id = 'yc_crow'; S.ents.push(n); placeNear(n, NEST.man[0], NEST.man[1]); }
  else if (!ycHere() && e && (mdist(e, P) > 10 || P._away)) S.ents = S.ents.filter(x => x !== e);
}
{ const NS0 = npcSync; npcSync = function () { NS0(); if (S && S.ents) ycSync(); }; }
const ycTold = () => (S.npc ? S.npc.heard.filter(r => r.chk && !r.told) : []);
function ycPanel(e) {
  closePanel();
  const wx = (d) => SHL_DATA.TIME_STR.weather[SHL_TIME.weatherHere(Math.floor(S.t / 1440 + d) * 1440 + 720)] || '—';
  headOpen({ kind: 'ent', e, line: pick(DEF.yc_crow.lines), on: {
    yc_tell() { const rs = ycTold(); rs.forEach(r => (r.told = 1)); facRep('crow', 2 * rs.length, `回報 ${rs.length} 則查證過的見聞`); this.line = '「記下了。」他把一張紙條塞進鴉腿上的竹管。'; },
    yc_judge() { const r = S.npc.heard.filter(x => !x.judged).pop(); if (!r) { this.line = '「你最近沒聽到什麼。」'; return; } r.judged = 1; this.line = `「『${r.text.slice(0, 14)}…』——是真的。」`; },
    yc_wx() { this.line = `「明天${wx(1)}，後天${wx(2)}。」`; },
    yc_learn() { P.skills.push('yaying'); if (!onBar('sk:yaying')) barToggle('sk:yaying'); log(`習得「${SHL_DATA.SKILLS.yaying.name}」：${SHL_DATA.SKILLS.yaying.desc}`, 'good'); this.line = '「看好了。影子往哪邊走，你就往另一邊。」'; UI.refresh(); } },
  rows() {
    const c = repOf('crow'), n = ycTold().length;
    return [[{ act: 'yc_tell', label: '回報見聞', extra: n ? `${n} 則查證過的` : '還沒有查證過的傳聞', dis: !n },
      { act: 'yc_judge', label: '辨傳聞', extra: c >= 6 ? '' : '鴉衛聲望 6', dis: c < 6 },
      { act: 'yc_wx', label: '問天候', extra: c >= 8 ? '後兩天' : '鴉衛聲望 8', dis: c < 8 },
      { act: 'yc_learn', label: '學藝', extra: hasSkill('yaying') ? '已學會〈鴉影〉' : c >= 14 ? '〈鴉影〉' : '鴉衛聲望 14', dis: c < 14 || hasSkill('yaying') }]];
  } });
}
Object.assign(HB, { yc_tell: ['ui_rumor', '回報'], yc_judge: ['ui_codex', '辨傳'], yc_wx: ['ui_explore', '天候'], yc_learn: ['s_yaying', '學藝'] });
{ const UI0 = UI.interact; UI.interact = (e) => {
  if (e.def === 'yc_crow' && !isHostile(e)) return ycPanel(e);
  UI0(e);
  if (HEAD && HEAD.e === e && facStar(e) && P.inv.some(it => it.st === 'star')) { const r0 = HEAD.rows; HEAD.on.fac_give = () => { facGive(e); headClose(); }; HEAD.rows = function () { const r = r0.call(this); r[0] = [{ act: 'fac_give', label: '歸還天星的貨', extra: '天星 +2' }].concat(r[0]); return r; }; headRender(); }
}; }
HB.fac_give = ['parcel', '歸還'];
// 〈鴉影〉：舊版技能資料，敵人的攻擊必定落空（combat.js 的閃避：P.evade ≥ 1 必閃）
if (SHL_DATA.SKILLS.yaying) { const Y = SHL_DATA.SKILLS.yaying; SKILL_TECH.yaying = { id: 'yaying', name: Y.name, cost: Y.cost, cd: Y.cd, evade: 1, eva: 1 }; }
// 鴉巢：野徑岔口北邊十格，烽燧（寬兩格）與兩棵枯樹；不佔動態地點的位子、不擋路
function nestBuild() {
  for (let y = NEST.y - 2; y <= NEST.y + 2; y++) for (let x = NEST.x - 3; x <= NEST.x + 2; x++) { const k = K(x, y); if (!ROAD[k] && !CONT_INIT[k] && OB[k] !== O.SIGN) OB[k] = 0; }
  const [tx, ty] = NEST.tower; OB[K(tx, ty)] = O.YC_TOWER; OB[K(tx + 1, ty)] = O.WIDE;
  NEST.trees.forEach(([x, y], i) => { OB[K(x, y)] = O.DEADTREE; OVAR[K(x, y)] = i; });
}
{ const B0 = buildWorld; buildWorld = function () { const r = B0.apply(this, arguments); nestBuild(); return r; }; MAPS.wild.build = buildWorld; }
// 每天清晨（game.js dawn）：城況日結、名聲淡
function facDawn() { townsDawn(); fameDaily(); }
