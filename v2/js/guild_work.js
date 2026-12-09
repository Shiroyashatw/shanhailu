'use strict';
/* V2-ED 行會專屬玩法（正路）：共用的存檔、每格同步、頭上的按鈕、行會面板的動作；窯幫探脈、山獵盟設陷／留陷／追獵、洪爐會軍械與落款、皮匠行硝皮。
 * 懸壺社行醫在 guild_heal.js；畫在 art_work.js。數字照舊版 js/route_kiln.js、route_hunt.js、route_forge.js、route_leather.js（D.ROUTE.PROBE／HUNT／FORGE／TAN）。
 * 存檔：S.work = { heal, res, veins, probe, snares, trail, sign, guan }，舊存檔沒有就由 wkX 補；S.v 不變。
 * 落款記在物品的 lk 欄位（1 匠印、−1 自己打的不落款、−2 摻水的藥 guild_dark.js；game.js addItem 第五個參數），跟贓物記號 st 分開。 */

/* ---------- 共用 ---------- */
function wkX() {
  const x = S.work || (S.work = {}), D = { heal: { d: -1, pt: {} }, res: {}, veins: [], probe: {}, snares: [], trail: null, sign: 1, guan: { d: -1, n: 0 } };
  for (const k in D) if (x[k] === undefined) x[k] = D[k];
  return x;
}
const WK_SYNC = [], WK_TALK = [], WK_ON = {}, WK_GUILD = [], WK_GDO = {}, WK_DRAW = [], WK_FX = [];
// 每格畫面同步一次（npcs.js npcSync 每格叫）：病人、新礦脈、留陷、腳印
{ const NS0 = npcSync; npcSync = function () { NS0(); if (S && P && !S.over) for (const f of WK_SYNC) f(); }; }
// 鎮民頭上的按鈕：插在「下手…」前面；按下去的處理補進 on
{ const TO0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = TO0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's') return o;
  const add = [].concat(...WK_TALK.map(f => f(e) || [])); if (add.length) { const i = o.findIndex(x => x.act === 'crime'); o.splice(i < 0 ? o.length : i, 0, ...add); }
  return o; }; }
{ const HO0 = headOpen; headOpen = function (def) { if (def.kind === 'ent' && def.on) for (const k in WK_ON) if (!def.on[k]) def.on[k] = function (a) { WK_ON[k].call(this, def.e, a); }; return HO0(def); }; }
Object.assign(HB, { wk_med: ['pot_hp', '下藥'], wk_bye: ['a_retreat', '走開'], wk_res: ['herb_zx', '留貨'], wk_arms: ['w_blade', '交軍械'], wk_guan: ['ui_coin', '官單'] });
// 行會面板（panel_guild.js）多出來的動作：f(行會) → [{ act: 'wk', arg, label, extra, dis }]
function workGuildOpts(f) { return guildRank(f) < 0 ? [] : [].concat(...WK_GUILD.map(g => g(f) || [])); }
function workGuildDo(f, a) { const h = WK_GDO[a]; return h ? h(f) || '' : ''; }
// 畫：人（病人）、地上的東西（光影前：腳印、硝皮缸）、閃光（光影後）
{ const DE0 = drawEnt; drawEnt = function (e, p, now) { for (const f of WK_DRAW) if (f(e, p, now)) return; DE0(e, p, now); }; }
{ const SF0 = stirFx; stirFx = function (now, x0, y0, x1, y1) { SF0(now, x0, y0, x1, y1); for (const f of WK_FX) f(now, x0, y0, x1, y1); }; }
{ const DS0 = drawSparks; drawSparks = function (now, dn) { DS0(now, dn); wkBursts(now); }; }
const wkTxt = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));

// 每階多出來的好處（guild.js 的三階表照樣列出來）
const WK_PERKS = {
  xuanhu: [[{ t: '行醫：在藥鋪看得到病人的症狀' }], [{ t: '行醫：替病人下藥（灰窯藥鋪、渡陰關藥攤）' }], [{ t: '行醫：看得出重症' }, { t: '藥鋪每天替你留一份稀有藥材' }]],
  yaobang: [[], [{ t: '探脈：撞赤石廢礦的岩壁找新礦脈' }], [{ t: '新礦脈留 20 日；可把礦脈位置賣回窯幫' }]],
  honglu: [[{ t: '落款：打的兵甲打不打匠印（不落款店家只出八成）' }], [{ learn: ['p_batch'], t: '圖樣：制式刀槍（一爐三件）；渡陰關軍械坊收（官單）' }], [{ t: '軍械差事：制式刀槍 ×3 送渡陰關軍械坊' }]],
  shanlie: [[], [{ t: '設陷：踩到夾子的野獸站不穩' }, { t: '追獵：從獸跡跟著腳印摸過去，先手' }, { t: '獵到異獸一定取得內丹' }], [{ t: '留陷：夾子放著過夜，隔天來收' }, { t: '追蹤、剝皮熟練成長 +25%' }, { t: '問得到下一次獸潮的日子' }]],
  pijiang: [[], [], [{ t: '用完整獸皮做的皮件必為良品' }]]
};
for (const f in WK_PERKS) WK_PERKS[f].forEach((ps, i) => GUILD[f].perks[i].push(...ps));
// 舊存檔已經是匠徒以上的：補教制式刀槍
WK_SYNC.push(() => { if (guildRank('honglu') >= 1 && !learned().includes('p_batch')) learned().push('p_batch'); });

/* ================= 窯幫・探脈（舊版 route_kiln.js、D.ROUTE.PROBE） ================= */
const PROBE = { hours: 2, cd: 5, life: [10, 20], p: [0.30, 0.005, 0.80], scrap: 0.35, xp: 7, cap: { 赤石廢礦: 3, 青霧藥林: 2 }, w: { ore_xs: 1, _: 3 }, sellRep: 2, rank: 1 };
const probeArea = (x, y) => { const a = areaAt(x, y); return a && (LAYOUT[a[0]] || []).some(([o]) => GN[o] && GN[o].kind === 'ore') ? a[0] : null; };
// 撞得到的岩壁：赤岩、北邊一格是空地（礦脈露在岩壁面上，照 gather.js placeNodes 的 cliff）
const probeFace = (x, y) => OB[K(x, y)] === O.CLIFF && !OB[K(x, y - 1)] && passable(x, y - 1) && !!probeArea(x, y);
const probeP = () => clamp(PROBE.p[0] + PROBE.p[1] * profLv('kuang'), PROBE.p[0], PROBE.p[2]);
function probeWhy(x, y) {
  const rk = guildRank('yaobang'); if (rk < PROBE.rank) return rk < 0 ? '窯幫把頭才會探脈' : '升到把頭才學得會探脈';
  const a = probeArea(x, y), X = wkX(), last = X.probe[a];
  if (last !== undefined && day() - last < PROBE.cd) return `這一帶 ${PROBE.cd - (day() - last)} 日內才探過，石頭還沒「醒」`;
  if (X.veins.filter(v => v.m === mapId() && v.a === a).length >= (PROBE.cap[a] || 2)) return '這一帶的新礦脈已經夠多了';
  return '';
}
function probeAt(x, y, go) {
  if (S.over || S.arrest) return;
  const why = probeWhy(x, y); if (why) return log(why + '。', 'bad');
  if (dangerNear()) return log('附近有敵人，沒辦法專心聽石頭。', 'bad');
  if (!go) return actRing(PROBE.hours * 60, '探脈', () => probeAt(x, y, 1));
  const a = probeArea(x, y), X = wkX();
  if (!passTime(PROBE.hours * 60, { fat: gatherFat('ore') / PROBE.hours })) { if (!S.over && !S.arrest) log('你被打斷了，這趟沒探完。', 'bad'); return; }
  X.probe[a] = day();
  const u = rnd(), pv = probeP(), ores = [...new Set(LAYOUT[a].map(([o]) => GN[o]).filter(d => d && d.kind === 'ore').map(d => d.item))];
  if (u < pv) {
    const w = ores.map(k => PROBE.w[k] !== undefined ? PROBE.w[k] : PROBE.w._); let r = rnd() * w.reduce((s, v) => s + v, 0), item = ores[ores.length - 1];
    for (let i = 0; i < ores.length; i++) { r -= w[i]; if (r < 0) { item = ores[i]; break; } }
    const life = PROBE.life[guildRank('yaobang') >= 2 ? 1 : 0], o = +Object.keys(GN).find(k => GN[k].item === item && GN[k].kind === 'ore');
    X.veins.push({ m: mapId(), x, y, a, o, item, until: day() + life - 1 }); veinSync();
    if (S.nodes) delete S.nodes[K(x, y)];
    WK_BURST.push({ x, y, t0: performance.now() }); UI.float(x, y, ITEMS[item].n, '#f2b441');
    log(`敲到一處空響，順著石縫鑿開——新礦脈：${ITEMS[item].n}（${life} 日後枯竭）。`, 'good');
  } else if (u < pv + Math.min(PROBE.scrap, 1 - pv)) { addItem('ore_fe', 1); log('沒有脈，只敲下一些碎礦：粗鐵 ×1。'); }
  else log('敲了半天，石頭悶悶的，沒有脈。');
  gainProf('kuang', PROBE.xp, Math.max(0, ...ores.map(k => (SHL_DATA.ITEMS[k] || {}).dl || 0)));
  gatherMishap(a, 'ore');   // 赤石廢礦落石（窯頭不傷，guild.js）
  UI.refresh();
}
// 新礦脈寫進地圖：岩壁那一格換成礦點（gather.js 的 NODE_AT，挖法照舊）；過期換回岩壁
function veinSync() {
  const X = wkX(), d = day();
  X.veins = X.veins.filter(v => {
    if (v.until >= d) return true;
    if (v.m === mapId()) { const k = K(v.x, v.y); if (NODE_AT[k] && NODE_AT[k].wk) { delete NODE_AT[k]; OB[k] = O.CLIFF; } }
    log(`${v.a}岩壁上的那處${ITEMS[v.item].n}枯竭了。`); return false;
  });
  for (const v of X.veins) if (v.m === mapId()) { const k = K(v.x, v.y); if (!NODE_AT[k]) { OB[k] = v.o; delete OVAR[k]; NODE_AT[k] = { o: v.o, i: 0, n: 1, a: v.a, cliff: 1, wk: 1 }; } }
}
WK_SYNC.push(veinSync);
ODEF[O.CLIFF].use = (x, y) => { if (probeFace(x, y)) probeAt(x, y); };
ODEF[O.CLIFF].hint = (k, x, y) => {
  if (!probeFace(x, y)) return null;
  const why = probeWhy(x, y);
  return { how: '撞上去', act: '探脈', t: `${PROBE.hours} 小時・找到新礦脈 ${Math.round(probeP() * 100)}%`, st: why, off: !!why };
};
// 窯頭：把探到的礦脈位置賣回窯幫（最早探到的先賣），聲望 +2
WK_GUILD.push((f) => f === 'yaobang' && guildRank(f) >= 2 ? [{ act: 'wk', arg: 'vein_sell', label: '賣礦脈位置', extra: wkX().veins.length ? `${wkX().veins[0].a}的${ITEMS[wkX().veins[0].item].n}・聲望 +${PROBE.sellRep}` : '手上沒有探到的礦脈', dis: !wkX().veins.length }] : []);
WK_GDO.vein_sell = () => {
  const X = wkX(), v = X.veins.shift(); if (!v) return '手上沒有探到的礦脈。';
  if (v.m === mapId()) { const k = K(v.x, v.y); if (NODE_AT[k] && NODE_AT[k].wk) { delete NODE_AT[k]; OB[k] = O.CLIFF; } }
  gd('yaobang').rep += PROBE.sellRep; log(`把${v.a}那處${ITEMS[v.item].n}的位置賣給窯幫，聲望 +${PROBE.sellRep}。`, 'good'); return '';
};

/* ================= 山獵盟・設陷、留陷、追獵（舊版 route_hunt.js、D.ROUTE.HUNT） ================= */
const HUNT = { keep: { hours: 1, fat: 3, xp: 3, after: 1, life: 2, take: 0.5, gain: [['meat', 1], ['hide', 1]] }, track: { hours: 1, fat: 3, p: [0.4, 0.01, 0.9], xp: 5, mins: 240 }, grow: 1.25 };
const stalkP = () => clamp(HUNT.track.p[0] + HUNT.track.p[1] * profLv('zong'), HUNT.track.p[0], HUNT.track.p[2]);
// 設陷（獵手）：踩到夾子的野獸站不穩（開場失衡）
{ const TS0 = trapStep; trapStep = function (e) {
  const w = e.trapW; TS0(e);
  if (!(w > 0) && e.trapW > 0 && guildRank('shanlie') >= 1) { stagger(e); UI.float(e.x, e.y - 0.6, '站不穩', '#f2b441'); }
}; }
// 獸跡的選單：追蹤、下夾、追獵、留陷；不夠格的也列出來（灰掉，寫為什麼）
trackPrompt = function (x, y) {
  const i = LAIRS.findIndex(l => l.tr && l.tr[0] === x && l.tr[1] === y), l = LAIRS[i]; if (!l) return;
  const rk = guildRank('shanlie'), n = countItem('trap'), opts = [{ label: '追蹤（1 小時・疲累 +3）', fn: () => trackLair(i) }];
  if (n) opts.push({ label: `先在獸跡旁下捕獸夾（身上 ${n} 個）`, fn: () => trapLay(P.inv.findIndex(it => it.id === 'trap'), [x, y]) });
  opts.push({ label: rk >= 1 ? `追獵：跟著腳印摸過去先手（${Math.round(stalkP() * 100)}%・1 小時）` : '追獵（山獵盟獵手才會）', dis: rk < 1, fn: () => huntStalk(i) });
  const kept = wkX().snares.some(s => s.lair === i && s.m === mapId());
  opts.push({ label: rk < 2 ? '留陷（山獵盟老獵才會）' : kept ? '留陷（這裡已經留了一個）' : n ? '留陷：夾子放著過夜，隔天來收（1 小時）' : '留陷（身上沒有捕獸夾）', dis: rk < 2 || kept || !n, fn: () => huntKeep(i) });
  headOpen({ kind: 'obj', at: ACT_AT || [x, y], title: l.label, text: `地上有${FOE[l.m].name}的爪印和刨過的土，往四下散開。`, opts });
};
// 追獵：跑條一小時；成了地上出現一串腳印通到最近那隻，牠不會發覺你，先動手就是伏擊（beast.js monTurn 的失衡）
function huntStalk(i, go) {
  if (S.over || S.arrest) return;
  if (!go) return actRing(HUNT.track.hours * 60, '追獵', () => huntStalk(i, 1));
  const l = LAIRS[i], E = FOE[l.m], A = HUNT.track, hit = rnd() < stalkP(), pack = S.ents.filter(e => !e.dead && e.lair === i && !e.aw);
  if (hit) for (const e of pack) e.stalk = S.t + A.hours * 60 + A.mins;   // 順著風、踩著牠們的腳印走：這一窩跑條時不會發覺你
  passTime(A.hours * 60, { safe: 1 }); if (S.over) return;
  P.fat = clamp(P.fat + A.fat, 0, 100); gainProf('zong', A.xp, E.lv);
  const es = pack.filter(e => !e.dead && !e.aw).sort((a, b) => mdist(a, P) - mdist(b, P));
  if (!es.length) return log(`你循著${l.label}找了一陣，這一帶今天沒有${E.name}。`);
  if (!hit) return log('腳印被別的獸踩亂了，跟丟了。', 'bad');
  const e = es[0], pts = trailPath(l.tr, e); if (!pts) { for (const o of pack) o.stalk = 0; return log('腳印進了亂石，斷了。', 'bad'); }
  for (const o of pack) if (o !== e) o.stalk = 0;
  e.stalk = S.t + A.mins; wkX().trail = { m: mapId(), pts, id: e.id, until: S.t + A.mins };
  log(`地上一串${E.name}的腳印，斷斷續續往前去。跟到盡頭，趁牠還沒發覺先動手。`, 'good'); UI.refresh();
}
// 腳印：從獸跡走到那隻野獸（野獸走得過的格子，最多 80 步）
function trailPath(from, e) {
  const s = K(from[0], from[1]), goal = K(e.x, e.y), prev = new Map([[s, -1]]), q = [s];
  while (q.length) {
    const c = q.shift(); if (c === goal) break; const x = c % MW, y = (c / MW) | 0;
    for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy, k = K(nx, ny); if (prev.has(k) || !inb(nx, ny) || (k !== goal && !passMon(nx, ny))) continue; prev.set(k, c); if (Math.abs(nx - from[0]) + Math.abs(ny - from[1]) <= 80) q.push(k); }
  }
  if (!prev.has(goal)) return null;
  const out = []; for (let c = goal; c !== -1; c = prev.get(c)) out.unshift([c % MW, (c / MW) | 0]);
  return out.slice(1, -1);
}
// 被追獵的野獸：還沒挨打就原地低頭吃草，不察覺你（挨了打照 monTurn 的伏擊失衡）
{ const MT0 = monTurn; monTurn = function (e) {
  if (e.stalk && !e.aw && !e.dun) { if (e.stalk < S.t || e.hp < (e._hp === undefined ? e.mhp : e._hp)) e.stalk = 0; else return; }
  return MT0(e);
}; }
WK_SYNC.push(() => {
  const T = wkX().trail; if (!T) return;
  const e = S.ents.find(x => x.id === T.id);
  if (T.until < S.t || !e || e.dead || e.aw || !e.stalk) wkX().trail = null;
});
WK_FX.push((now, x0, y0, x1, y1) => { const T = S.work && S.work.trail; if (T && T.m === mapId()) wkPrints(now, x0, y0, x1, y1, T.pts); });
// 留陷（老獵）：獸跡旁放一個夾子過夜；隔天起收得到生肉、獸皮，超過兩日沒收就被別的東西吃了
function huntKeep(i, go) {
  if (S.over || S.arrest) return;
  const l = LAIRS[i], A = HUNT.keep;
  const at = DIRS.map(([dx, dy]) => [l.tr[0] + dx, l.tr[1] + dy]).sort((a, b) => mdist({ x: a[0], y: a[1] }, P) - mdist({ x: b[0], y: b[1] }, P)).find(([x, y]) => trapSpotOk(x, y));
  if (!at) return log('獸跡旁沒有空地放夾子。');
  if (!go) return actRing(A.hours * 60, '留陷', () => huntKeep(i, 1));
  if (!countItem('trap')) return log('身上沒有捕獸夾。', 'bad');
  takeItems('trap', 1); passTime(A.hours * 60, {}); if (S.over) return;
  P.fat = clamp(P.fat + A.fat, 0, 100); gainProf('zong', A.xp);
  wkX().snares.push({ m: mapId(), x: at[0], y: at[1], d: day(), lair: i }); snareSync();
  log(`在${l.label}旁埋了一個夾子，拴好木樁。明天起來收，${A.life} 日內沒收就被別的東西吃了。`, 'good'); UI.refresh();
}
function snareSync() {
  const X = wkX(), d = day();
  X.snares = X.snares.filter(s => {
    if (d - s.d <= HUNT.keep.life) return true;
    if (s.m === mapId() && OB[K(s.x, s.y)] === O.WK_SNARE) OB[K(s.x, s.y)] = 0;
    log('留在獸跡旁的夾子太久沒收，獵物被別的東西吃了，只剩一截斷鍊。', 'bad'); return false;
  });
  for (const s of X.snares) if (s.m === mapId()) { const k = K(s.x, s.y); if (!OB[k] || OB[k] === O.WK_SNARE) { OB[k] = O.WK_SNARE; OVAR[k] = d - s.d >= HUNT.keep.after ? 1 : 0; } }
}
WK_SYNC.push(snareSync);
const snareAt = (x, y) => wkX().snares.find(s => s.m === mapId() && s.x === x && s.y === y);
ODEF[O.WK_SNARE].hint = (k, x, y) => { const s = snareAt(x, y), ready = s && day() - s.d >= HUNT.keep.after; return { how: '撞上去', act: '收陷', t: '半小時', st: s && !ready ? '夾子還張著，明天再來' : '', off: !ready }; };
ODEF[O.WK_SNARE].use = (x, y, k, go) => {
  const s = snareAt(x, y); if (!s) return;
  if (day() - s.d < HUNT.keep.after) return log('夾子還張著，什麼也沒有。明天再來。');
  if (!go) return actRing(HUNT.keep.take * 60, '收陷', () => ODEF[O.WK_SNARE].use(x, y, k, 1));
  passTime(HUNT.keep.take * 60, {}); if (S.over) return;
  const X = wkX(); X.snares = X.snares.filter(o => o !== s); if (OB[K(x, y)] === O.WK_SNARE) OB[K(x, y)] = 0;
  for (const [id, n] of HUNT.keep.gain) addItem(id, n); addItem('trap', 1);
  log(`收了留下的夾子：${HUNT.keep.gain.map(([id, n]) => ITEMS[id].n + ' ×' + n).join('、')}，夾子收回來了。`, 'good'); UI.refresh();
};
// 獵手以上剝異獸：一定取得內丹（剝皮取肉時，skin.js）
SKIN_HOOKS.push((e) => {
  if (e.k !== 'mon' || !FOE[e.mon].beast || !FOE[e.mon].rare || guildRank('shanlie') < 1 || e.inv.some(i => i.id === 'beast_core')) return;
  e.inv.push({ id: 'beast_core', n: 1 }); log('山獵盟的手法：異獸的內丹完完整整取了出來。', 'good');
});
// 老獵：追蹤、剝皮熟練成長 +25%
{ const GP0 = gainProf; gainProf = function (id, base, dl) { return GP0(id, (id === 'zong' || id === 'bo') && guildRank('shanlie') >= 2 ? base * HUNT.grow : base, dl); }; }
// 老獵：問下一次獸潮
WK_GUILD.push((f) => f === 'shanlie' && guildRank(f) >= 2 ? [{ act: 'wk', arg: 'tide', label: '問獸潮', extra: '下一次還有幾天' }] : []);
WK_GDO.tide = () => { const w = S.tide; log(tideOn() ? '「獸潮正在鬧，這幾天別往獸徑深處走。」' : w && w.next ? `「照山裡的動靜，下一次獸潮大約還有 ${Math.max(1, w.next - day())} 天。」` : '「最近山裡還算平靜，看不出獸潮要來。」'); return ''; };

/* ================= 洪爐會・軍械與落款（舊版 route_forge.js、D.ROUTE.FORGE） ================= */
ITEMS.zhishi = { n: '制式刀槍', t: 'goods', v: 22, w: 3, ic: 'w_blade', desc: '照軍規打的制式刀槍，一律落款。軍械坊收。' };
{ const R = CK.duan.recipes.find(r => r.id === 'p_batch'); if (R) Object.assign(R, { grade: 'fan', outItem: 'zhishi', yield: 3, minCount: 6, mats: { ore_fe: 6 }, name: '制式刀槍', g: '制', ic: 'w_blade', eff: '一次 3 件凡品・軍械差事用', src: { learn: false, guild: 'honglu' } }); }
// 軍械：送到哪裡（兩處都收）
const ARMS = { item: 'zhishi', n: 3, pay: 52, rep: 3, to: [{ shop: 'dy_smith', n: '渡陰關軍械坊', dawn: 1 }, { shop: 'px_quarter', n: '破曉營軍需帳', dawn: 1 }], guan: { shop: 'dy_smith', price: 14.5, max: 6 }, smiths: ['hy_smith', 'dy_smith'], unsigned: 0.8, signed: 1.1 };
GUILD.honglu.jobs.push(['arms', 'zhishi', ARMS.n, 2, 2]);
{ const JT0 = jobTitle; jobTitle = function (j) { return j.kind === 'arms' ? `軍械：${ITEMS[j.item].n} ×${j.n} 送${ARMS.to.map(t => t.n).join('或')}` : JT0(j); }; }
{ const JP0 = jobPay; jobPay = function (f, j) { return j.kind === 'arms' ? { g: ARMS.pay, rep: ARMS.rep } : JP0(f, j); }; }
{ const JR0 = jobReadyWhy; jobReadyWhy = function (j) { return j.kind === 'arms' ? `要把${ITEMS[j.item].n} ×${j.n} 送到${ARMS.to.map(t => t.n).join('或')}（身上 ${countItem(j.item)}）` : JR0(j); }; }
// 打造時落不落款（craft.js craftMake 呼叫）：洪爐會的人打的兵甲；制式刀槍一律落款
function workSign(c, out) {
  if (c.sk !== 'duan' || guildRank('honglu') < 0 || !(SHL_DATA.BASES[out] || out === ARMS.item)) return 0;
  return out === ARMS.item || wkX().sign ? 1 : -1;
}
SELL_MULTS.push((e, it) => !it.lk || it.lk === -2 || it.id === ARMS.item ? 1 : it.lk < 0 ? ARMS.unsigned : gIdx(gradeOf(it)) >= gIdx('blue') && ARMS.smiths.includes(shopOf(e)) ? ARMS.signed : 1);
WK_GUILD.push((f) => f === 'honglu' ? [{ act: 'wk', arg: 'sign', label: wkX().sign ? '落款：打匠印' : '落款：不打匠印', extra: '點一下切換・不落款店家只出八成、有匠印的良品在鐵鋪多一成' }] : []);
WK_GDO.sign = () => { const X = wkX(); X.sign = X.sign ? 0 : 1; log(X.sign ? '之後打的兵甲都打上匠印。' : '之後打的兵甲不打匠印。'); return ''; };
// 交軍械、官單：在收貨那家店的掌櫃頭上
const armsJob = () => (gd('honglu').jobs || []).find(j => j.kind === 'arms');
WK_TALK.push((e) => {
  const sh = DEF[e.def].shop, o = [], to = ARMS.to.find(t => t.shop === sh);
  if (to && armsJob()) { const n = countItem(ARMS.item); o.push({ act: 'wk_arms', label: '交軍械', extra: `${ITEMS[ARMS.item].n} ${n}/${ARMS.n}・${ARMS.pay} 兩`, dis: n < ARMS.n }); }
  if (sh === ARMS.guan.shop && countItem(ARMS.item)) { const X = wkX(), left = X.guan.d === day() ? ARMS.guan.max - X.guan.n : ARMS.guan.max; o.push({ act: 'wk_guan', label: '官單', extra: `收${ITEMS[ARMS.item].n}・一件 ${ARMS.guan.price} 兩・今天還收 ${left}`, dis: left <= 0 }); }
  return o;
});
WK_ON.wk_arms = function (e) {
  const j = armsJob(); if (!j) return;
  if (countItem(ARMS.item) < j.n) { this.line = `「${ITEMS[ARMS.item].n}要 ${j.n} 件，你這不夠數。」`; return; }
  const g = gd('honglu'), to = ARMS.to.find(t => t.shop === DEF[e.def].shop) || ARMS.to[0];
  takeItems(ARMS.item, j.n); g.jobs.splice(g.jobs.indexOf(j), 1); P.gold += j.pay.g; g.rep = Math.round((g.rep + j.pay.rep) * 100) / 100; tally('honglu', 'jobs', 1);
  log(`把${ITEMS[ARMS.item].n} ×${j.n} 交給${to.n}，得銀 ${j.pay.g} 兩、洪爐會聲望 +${j.pay.rep}。`, 'good');
  if (to.dawn && typeof facRep === 'function') facRep('dawn', 1, '軍械');
  UI.float(e.x, e.y, '+' + j.pay.g + ' 兩', '#ffe27a'); this.line = '「點過了，件件有印。辛苦。」'; UI.refresh();
};
WK_ON.wk_guan = function (e) {
  const X = wkX(); if (X.guan.d !== day()) X.guan = { d: day(), n: 0 };
  const n = Math.min(countItem(ARMS.item), ARMS.guan.max - X.guan.n); if (n <= 0) { this.line = '「今天的官單收滿了，明天再來。」'; return; }
  const g = Math.floor(n * ARMS.guan.price); takeItems(ARMS.item, n); X.guan.n += n; P.gold += g;
  log(`${ITEMS[ARMS.item].n} ×${n} 照官單賣給軍械坊，得銀 ${g} 兩。`, 'good'); UI.float(e.x, e.y, '+' + g + ' 兩', '#ffe27a'); this.line = '「收了，官價。」'; UI.refresh();
};

/* ================= 皮匠行・硝皮（舊版 route_leather.js；硝皮本身在 craft.js craftTan） ================= */
// 撞鞣皮桶：跑條一小時，缸裡的皮子翻動；老師傅用完整獸皮做的皮件必為良品
let WK_TAN = null;
tanPrompt = function () {
  const at = ACT_AT || [P.x, P.y], why = tanWhy();
  UI.choice('鞣皮桶', `桶裡泡著皮子，味道衝得很。三張獸皮硝成一張熟皮，皮架上才用得到。${why ? '\n（' + why + '）' : ''}`,
    [[`硝皮：獸皮 ${countItem('hide')}/${TAN.n} → 熟皮（${TAN.hours} 小時・疲累 +${TAN.fat}）`, () => tanGo(at)], ['離開']]);
};
function tanGo(at) {
  const why = tanWhy(); if (why) return log(why + '。', 'bad');
  if (dangerNear()) return log('附近有敵人，沒辦法做。', 'bad');
  WK_TAN = at; return actRing(TAN.hours * 60, '硝皮', () => { WK_TAN = null; const ok = craftTan(); if (ok) UI.float(at[0], at[1], '熟皮 +1', '#c99562'); return ok; });
}
WK_FX.push((now) => { if (WK_TAN && ACT && ACT.label === '硝皮') wkVat(now, WK_TAN[0], WK_TAN[1]); else if (!ACT) WK_TAN = null; });
{ const CO0 = craftOdds; craftOdds = function (c, st, res, R, out) {
  const o = CO0(c, st, res, R, out);
  if (c.sk !== 'pi' || guildRank('pijiang') < 2 || !o.white || !Object.keys(c.input || {}).some(k => c.input[k] > 0 && matOf(k)[0] === 'hide_fine')) return o;
  o.blue = (o.blue || 0) + o.white; delete o.white; return o;
}; }
