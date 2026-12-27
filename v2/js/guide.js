'use strict';
/* V2-HC 引導：消息（沒聽說→聽說→做過）、眼下（紅字提醒＞委託可交＞有人交代的小目標（teach.js）＞小目標＞進行中的委託＞打算＞聽說過的消息）、目的地標記、上門、里程碑。
 * V2-RF：GDATA.WAYS 分機制（kind 'mech'，teach.js 由人教，不經聽說）與消息（去處與機會，下面這些來源）；畫面上「門路」一律改叫「消息」。
 * 照舊版 js/guide.js、js/guide_now.js 的規則重寫；資料在 guide_data.js，畫面在 panel_guide.js。
 * 消息的來源：做到（done 輪詢）、看見（see）、閒談帶一句（talk，包 headOpen 的「交談」）、傳聞帶路（rumor，包 rumorNew）、
 *   做到前一條（next）、上門（visit：那人頭上黃色「！」走過來，到你面前冒泡泡說那句話；節流照舊版）。
 * 存檔 S.guide = { h 聽說 {id: [日, 來源]}, d 做過 {id: 日}, ev 做過的事 {bed, camp, diag, alley, map_<圖>}, mile 里程碑 {id: 日},
 *   gd 小目標做到的日 {1..4}, rm 紅字提醒 {k: 日（正＝開著、負＝那天出過已解除）}, plan 醒來時點的活法（WAKE.lives 序號）, tgt 地圖上標的目的地 { go, n },
 *   fold 眼下收起, ret 眼下退場, last 上次上門的時刻, vd [日, 當日上門次數], vis 正在走過來的上門 { id, e, until }, mx 手上最多有過的銀兩 }，缺了就補。
 * 三檔（guideKey().opt，存 localStorage）：0 全開、1 安靜（不出醒來面板與眼下）、2 只留頁（另外沒人上門、傳聞不帶路）。 */
const GW = GDATA.WAYS;
const gdOpt = () => guideKey().opt || 0;
function gX() {
  const g = S.guide || (S.guide = {});
  for (const k of ['h', 'd', 'ev', 'mile', 'rm']) if (!g[k]) g[k] = {};
  if (!g.gd) g.gd = day() === 1 && S.t < 600 ? {} : { 1: 0 };   // 舊存檔（第一天早上以後才補的）跳過小目標 1
  if (g.last === undefined) Object.assign(g, { last: -1e9, vd: [0, 0], mx: P.gold });
  return g;
}
const gdNeed = (w) => !w.need || !!w.need();
const gdOpen = (id) => !gX().d[id] && gdNeed(GW[id]);
const gdMech = (id) => !!(GW[id] && GW[id].kind === 'mech');
// 聽說：記下來源；寫一行日誌、出一條「消息」小橫幅（消息頁看得到）。機制不經聽說（teach.js 由人教），只記下來源、有給句子才寫日誌
function gdHear(id, from, line) {
  const g = gX(), w = GW[id]; if (!w || g.h[id] || g.d[id]) return false;
  g.h[id] = [day(), from];
  if (w.kind === 'mech') { if (line) feelSay(line, 'good'); return true; }
  feelSay(line || `消息：${w.text}`, 'good');
  if (typeof facBanner === 'function') facBanner(gdBan(w), 'town');
  return true;
}
const gdBan = (w) => `消息・${GDATA.LIFE[w.life][0]}：${w.t}`;
function gdDone(id) {
  const g = gX(); if (!GW[id] || g.d[id]) return;
  g.d[id] = day(); if (!g.h[id]) g.h[id] = [day(), 'self'];
  for (const n of GW[id].next || []) if (gdNeed(GW[n])) gdHear(n, 'next');
}

/* ---------- 去哪：{ b } { a } { m, x, y, n } → { m 圖, x, y, n 名字 } ---------- */
function gdWhere(go) {
  if (!go) return null;
  if (go.b) { const B = BLD[BIDX[go.b]]; if (!B) return null; const d = B.doors[0], m = B.map || 'wild';
    if (Q_TOWNS.some(t => Q_BOARD[t] === go.b) && m === mapId()) for (let dy = -2; dy <= 2; dy++) for (let dx = -4; dx <= 4; dx++) { const o = OB[K(d[0] + dx, d[1] + dy)]; if (o === O.BOARD || o === O.DBOARD) return { m, x: d[0] + dx, y: d[1] + dy, n: '委託榜（' + B.n + '門口）', b: go.b }; }   // V2-7A：箭頭指到門口那塊榜，不是門
    return { m, x: d[0], y: d[1], n: B.n, b: go.b }; }
  if (go.who) { const d = DEF[go.who], e = S.ents.find(x => x.def === go.who && !x.dead); if (!d) return null; return e ? { m: mapId(), x: e.x, y: e.y, n: eName(e), e } : { m: d.map || 'wild', x: d.pos[0], y: d.pos[1], n: d.n }; }   // 人（V2-YB）：在這張圖上就是他現在站的地方
  if (go.a) { for (const k in MAPS) { const a = (MAPS[k].areas || []).find(x => x[0] === go.a); if (a) return { m: k, x: a[1], y: a[2], n: a[0], a: 1 }; } return null; }
  return { m: go.m, x: go.x, y: go.y, n: go.n || '' };
}
// 在現在這張圖上標哪一格：同一張圖就是那裡；別張圖標該走的那個出口或渡口
function gdMapAt(go) {
  const w = gdWhere(go); if (!w || !outdoors()) return null;
  if (w.m === mapId()) return [w.x, w.y, w.n];
  const f = wmFirst(w.m); return f ? [f[0], f[1], f[2] + (w.n && w.n !== MAPS[w.m].name ? '（' + w.n + '）' : '')] : null;   // 隔好幾張圖也指第一步（worldmap.js）
}
const gdNearB = (kind) => {
  if (kind === 'inn' || kind === 'eat') { const d = (b) => mdist({ x: b.doors[0][0], y: b.doors[0][1] }, P), bs = BLD.filter(b => (b.map || 'wild') === mapId() && /_innb?$/.test(b.id) && b.doors && b.doors[0]).sort((a, b) => d(a) - d(b)); if (bs.length) return bs[0].id; }   // V2-7A：外區有客店的指這張圖最近的那間（原本一律指灰窯老窯客棧）；這張圖沒有才照鎮別
  const T = townHere(); return (GDATA.NEAR[T ? T.id : 'huiyao'] || GDATA.NEAR.huiyao)[kind];
};
// 第 37 批 7M：外區（沒有鎮、沒有客棧的圖）指借宿的人家，沒人家回 null（字後面接「搭營」那句，guide_data.js NEAR）
const gdNearGo = (kind) => { const sp = outdoors() && !townHere() && !BLD.some(b => (b.map || 'wild') === mapId() && /_innb?$/.test(b.id)) && (kind === 'eat' ? [] : GDATA.NEAR.sleep[mapId()]);
  if (!sp) return { b: gdNearB(kind) }; const e = S.ents.filter(x => sp.includes(x.def) && !x.dead).sort((a, b) => mdist(a, P) - mdist(b, P))[0]; return e ? { who: e.def } : null; };
const gdNearT = (t, go, kind) => (go ? t : t + (kind === 'eat' ? GDATA.NEAR.eat : GDATA.NEAR.camp));
function gdSetTgt(go) {
  const w = gdWhere(go); if (!w) return;
  gX().tgt = { go, n: w.n }; UI.refresh();
  feelSay(`目的地：${w.n}。小地圖和大地圖（M）上標著黃框。`, 'sys');
}
function gdArrive() {
  const g = gX(); if (!g.tgt) return;
  const w = gdWhere(g.tgt.go); if (!w) { g.tgt = null; return; }
  if (w.m !== mapId()) return;
  if (w.b ? gdIn(w.b) || mdist(P, w) <= 1 : mdist(P, w) <= (w.a ? 5 : w.e ? 1 : 2)) { g.tgt = null; feelSay(`到了：${w.n}。`, 'sys'); }
}

/* ---------- 每次結算：做過、看見、小目標、提醒、里程碑、上門 ---------- */
const gdLive = () => !!(S && P && !S.over);
function gdSee(s) {
  if (s.b) return gdIn(s.b);
  if (s.a) { const a = outdoors() && areaAt(P.x, P.y); return !!a && a[0] === s.a; }
  return !!(s.fn && s.fn());
}
function gdTick() {
  if (!gdLive()) return;
  const g = gX();
  g.ev['map_' + mapId()] = 1; if (typeof inAlley === 'function' && inAlley(P.x, P.y)) g.ev.alley = 1;
  if (P.gold > (g.mx || 0)) g.mx = P.gold;
  for (const id in GW) {
    const w = GW[id];
    if (!g.d[id] && w.done && w.done()) gdDone(id);
    else if (!g.h[id] && !g.d[id] && w.see && gdNeed(w) && gdSee(w.see)) gdHear(id, 'see');
  }
  if (!S.tut) for (const id in GDATA.MILE) if (!g.mile[id] && GDATA.MILE[id].ok()) { g.mile[id] = day(); const t = `一生走過的路・${GDATA.MILE[id].n}`; feelSay(t, 'good'); facBanner(t, 'mile'); }   // 教學裡不跳（7Q：「活過第一夜」在溪口村半夜跳出來），走完再補
  gdArrive();
  if (g.ret) return;
  const goal = (i) => { if (g.gd[i] === undefined) { g.gd[i] = day(); const L = GDATA.GOALS[i - 1]; if (gdOpt() === 0) feelSay(L.doneDay && (hour() < 5 || hour() >= 11) ? L.doneDay : L.done, 'good'); } };   // 白天睡醒不說「天亮了」
  if (g.ev.bed || g.ev.camp) goal(1);
  if ((S.stats.bounties || 0) >= 1 || (typeof GKEYS !== 'undefined' && GKEYS.some(f => guildRank(f) >= 0)) || gdMil() >= 0) goal(2);
  if (P.inv.filter(it => ITEMS[it.id] && ITEMS[it.id].t === 'food' && !FEEL_RAW.includes(it.id)).reduce((s, it) => s + it.n, 0) >= 10 && countItem('wood') >= 5 && gdWarm()) goal(3);
  if (day() >= 121) { goal(4); gdRetire(g); return; }
  // 任一行會到正式以上，而且做過 6 條、跨 3 個活法的門路：眼下退場
  const did = Object.keys(g.d).filter(i => GW[i]);
  if (typeof GKEYS !== 'undefined' && GKEYS.some(f => guildRank(f) >= 1) && did.length >= 6 && new Set(did.map(i => GW[i].life)).size >= 3) return gdRetire(g);
  for (const k in GDATA.WARN) {
    const r = g.rm[k] || 0, c = gdWarnOn(k), d = day();
    if (c && r <= 0 && -r !== d) g.rm[k] = d; else if (!c && r > 0) g.rm[k] = -r;
  }
  if (S.t % 60 === 0) gdVisitTry();
}
function gdRetire(g) { g.ret = 1; for (const k of ['gd', 'rm', 'plan', 'fold']) delete g[k]; g.gd = { 1: 0, 2: 0, 3: 0, 4: 0 }; g.rm = {}; }
function gdWarnOn(k) {
  if (k === 'food') return feelLv('food') >= 1 && feelFoodIdx() < 0;
  if (k === 'cold') return feelLv('cold') >= 1;
  if (k === 'bed') return hour() >= 17 && P.gold < INN.rest && countItem('wood') < 2 && P.room <= S.t && !(typeof homeGuideGo === 'function' && homeGuideGo());   // 這張圖上有自己的家（home.js）就不愁
  return day() >= 3 && P.gold < 15 && !(typeof GKEYS !== 'undefined' && GKEYS.some(f => guildRank(f) >= 0)) && !activeQuests().length;
}

/* ---------- 眼下：挑兩件 ---------- */
const gdNowOn = () => gdLive() && gdOpt() === 0 && feelTest() && !gX().ret;
// 這樣東西是哪種獸身上的（榜上會叫你打的那幾種）
const gdFoeOf = (it) => Object.keys(QG.where || {}).find(k => { const E = FOE[k]; return E && ((E.meat && (E.meatId || 'meat') === it) || E.extra === it || (E.drop && E.drop[0] === it)); });
function gdQuestGo(q) {
  if (q.kind === 'deliver') return { b: Q_BOARD[q.to] };
  if (q.kind === 'kill') {   // 「甲・乙」兩個地名取第一個找得到的；寫的是別張圖（腐骨沼、瘴澤）就指那張圖上最近的窩
    const w = [q.where, QG.where && QG.where[q.enemy]].filter(Boolean).join('・'), a = w.split('・').find(n => gdWhere({ a: n })); if (a) return { a };
    const m = Object.keys(MAPS).find(k => w.includes(MAPS[k].name) && qrLairs(k, q.enemy).length), l = m && qrLairs(m, q.enemy).sort((x, y) => mdist(x, P) - mdist(y, P))[0];
    return l ? { m, x: l.x, y: l.y, n: MAPS[m].name } : null;
  }
  if (q.kind === 'clear') return { a: '亂葬古窯' };
  if (q.kind === 'collect') {   // V2-7A：收購的東西哪裡採得到（灰窯原的採集點最多的那一處）；原本眼下不列，榜上只寫「帶回灰窯鎮」
    const L = MAPS.wild.layout || {}, n = (a) => L[a].filter(([o]) => GN[o] && GN[o].item === q.item).reduce((s, x) => s + x[1], 0);
    const now = {}; if (mapId() === 'wild') for (const k in NODE_AT) { const o = NODE_AT[k].o, ar = GN[o] && GN[o].item === q.item && canGather(+k) && areaAt(k % MW, (k / MW) | 0); if (ar) now[ar[0]] = (now[ar[0]] || 0) + 1; }   // 這會兒採得到的優先（一處採光了就指下一處）
    const a = Object.keys(L).filter(n).sort((x, y) => (now[y] || 0) - (now[x] || 0) || n(y) - n(x))[0]; if (a && gdWhere({ a })) return { a };
    // 灰窯原採不到：別張圖的採集點，再不然是身上掉這樣東西的獸
    for (const m in MAPS) for (const b in MAPS[m].layout || {}) if (m !== 'wild' && MAPS[m].layout[b].some(([o]) => GN[o] && GN[o].item === q.item && !GN[o].skill) && gdWhere({ a: b })) return { a: b };
    const f = gdFoeOf(q.item);
    return f ? gdQuestGo({ kind: 'kill', enemy: f }) : null;
  }
  return null;
}
function gdNow() {
  if (!gdNowOn()) return [];
  const g = gX(), out = [];
  const wk = Object.keys(GDATA.WARN).find(k => g.rm[k] > 0);
  const wgo = wk && gdNearGo(GDATA.WARN[wk].near);
  if (wk) out.push({ k: 'w' + wk, text: gdNearT(GDATA.WARN[wk].text, wgo, GDATA.WARN[wk].near), go: wgo, warn: 1, ic: { food: 'ui_food', cold: 'ui_fire', bed: 'bedroll', money: 'ui_coin' }[wk] });
  const rq = S.quests.find(q => q.status !== 'claimed' && feelReady(q));
  const rqL = rq && { k: 'q' + rq.id, text: `交「${rq.title.replace(/ ×\d+/, '')}」`, by: rq.giver || boardOpen() ? '' : `${hhmm(Q_HOURS[0])} 開榜`,   // V2-7A：榜收了說幾點開（寫在第二行，不跟長標題搶位子）
    go: rq.giver && DEF[rq.giver] ? { who: rq.giver } : { b: Q_BOARD[qTown(rq)] || 'hy_board' }, ic: 'ui_quest' }, rqWait = rqL && !rq.giver && !boardOpen();
  if (rqL && !rqWait) out.push(rqL);   // 私人委託回去找交代的人
  const gd = g.gd, d = day(), goals = [], late = hour() >= 18;   // 18 點以後才睡得到天亮（更早住店，睡八個時辰半夜就醒）
  const goal = (i) => { const L = GDATA.GOALS[i - 1]; const go = L.near ? (L.near === 'inn' && typeof homeGuideGo === 'function' && homeGuideGo()) || gdNearGo(L.near) : null; out.push({ k: 'g' + i, text: L.near ? gdNearT(L.text, go, L.near) : L.text, tip: L.tip, go, ic: ['bedroll', 'ui_coin', 'wood', 'ui_fire'][i - 1] }); };
  if (gd[1] === undefined && late) goal(1);   // V2-7A：「找地方睡」傍晚排在人交代的小事前面，白天排最後（先賺錢、做手上的事）
  if (typeof tcNowLines === 'function') out.push(...tcNowLines());   // 有人教的小目標（teach.js）
  if (gd[2] === undefined && (gd[1] !== undefined || g.plan === undefined) && !activeQuests().length) goals.push(2);   // V2-7A：頭一天就說錢從哪來（挑了打算的，打算就是那條路）
  if (gd[3] === undefined && (d >= 31 || (gd[2] !== undefined && d >= gd[2] + 10))) goals.push(3);
  if (gd[4] === undefined && d >= 86) goals.push(4);
  goals.forEach(goal);
  const aq = activeQuests().find(q => !feelReady(q) && gdQuestGo(q));
  if (aq) out.push({ k: 'q' + aq.id, text: aq.title.replace(/ ×\d+/, '') + (aq.kind === 'kill' ? ` ${aq.prog}/${aq.need}` : aq.kind === 'collect' ? ` ${questHave(aq)}/${aq.need}` : ''), go: gdQuestGo(aq), ic: 'ui_quest' });
  const W = GDATA.WAKE.lives[g.plan];
  if (W && gd[2] === undefined) out.push({ k: 'p' + g.plan, text: `打算：${W.plan}`, tip: W.text, go: W.go, ic: W.ic });
  const wid = Object.keys(g.h).filter(i => GW[i] && !g.d[i] && !GW[i].dark && !gdMech(i) && GW[i].go && gdNeed(GW[i])).sort((a, b) => g.h[b][0] - g.h[a][0])[0];
  if (wid) out.push({ k: 'y' + wid, text: GW[wid].t, tip: GW[wid].text, go: GW[wid].go, ic: GDATA.LIFE[GW[wid].life][1] });
  if (rqWait) out.push(rqL);   // 榜收了：今晚先顧睡覺吃飯，明早再交
  if (gd[1] === undefined && !late) goal(1);
  const under = MAPS[mapId()] && !MAPS[mapId()].out && !townHere();   // 地城、塔、井裡：指向外頭的那幾條先不列（7O：古窯裡叫人去鎮衙揭榜）
  return trkTop(under ? out.filter(x => !x.go || (gdWhere(x.go) || {}).m === mapId()) : out);   // 前兩條，勾著的多留一條（track.js）
}

/* ---------- 上門 ---------- */
const gdInHr = (h, r) => (r[0] <= r[1] ? h >= r[0] && h < r[1] : h >= r[0] || h < r[1]);
function gdVisitTry() {
  const g = gX(), V = GDATA.VISIT, d = day();
  if (gdOpt() === 2 || !feelTest() || g.vis || P.stance || S.arrest || ACT || gdInHr(hour(), V.quiet) || S.t - g.last < V.gapMin) return;
  if ((g.vd[0] === d ? g.vd[1] : 0) >= (d <= V.earlyDays ? V.perDayEarly : V.perDay) || dangerNear()) return;
  const c = [];
  for (const id in GW) {
    const v = GW[id].visit; if (!v || g.h[id] || !gdOpen(id)) continue;
    const e = S.ents.find(x => x.def === v.who && !x.dead && x.st === 'n' && !x.follow && mdist(x, P) >= 2 && mdist(x, P) <= V.range);
    if (e) c.push([id, e]);
  }
  if (!c.length) return;
  const [id, e] = pick(c);
  g.vis = { id, e: e.id, until: S.t + 90 }; g.last = S.t; g.vd = [d, (g.vd[0] === d ? g.vd[1] : 0) + 1];
}
const gdVisitor = (e) => !!(S && S.guide && S.guide.vis && S.guide.vis.e === e.id);
// 上門的人這一步：走向你；到了面前說那句話（冒泡泡），你就聽說了
function gdVisitStep(e) {
  const g = gX(), v = g.vis;
  if (S.t > v.until || e.dead || e.st !== 'n') { g.vis = null; return false; }
  if (mdist(e, P) > 1) { stepTo(e, P.x, P.y, 1200); return true; }
  const w = GW[v.id]; g.vis = null;
  say(e, w.visit.line); UI.emote(e, '!');
  gdHear(v.id, 'visit:' + e.def, `${eName(e)}：「${w.visit.line}」`);
  return true;
}

/* ---------- 掛點 ---------- */
{ const nt0 = npcTurn; npcTurn = function (e) { if (gdVisitor(e) && gdVisitStep(e)) return; return nt0(e); }; }
{ const am0 = actMarks; actMarks = function (e, sx, dy, now) {
  if (gdVisitor(e)) { const r = GLYPH.warn[0]; glyph(r, ((now / 300) | 0) % 2 ? '#ffe7a0' : '#f2c94d', sx + 8 - (r[0].length >> 1), dy - r.length - 3); return; }
  return am0(e, sx, dy, now);
}; }
// 閒談帶一句：交談時那人有還沒講過的門路，就講那一句
{ const ho0 = headOpen; headOpen = function (def) {
  if (def.kind === 'ent' && def.on && def.on.talk && def.e && def.e.k === 'npc') {
    const t0 = def.on.talk, e = def.e;
    def.on.talk = function (a) {
      t0.call(this, a);
      const id = gdLive() && Object.keys(GW).find(i => GW[i].talk && GW[i].talk.npc === e.def && !gX().h[i] && gdOpen(i));
      if (id) { this.line = GW[id].talk.line; gdHear(id, 'talk:' + e.def, `${eName(e)}：「${GW[id].talk.line}」`); }
    };
  }
  return ho0(def);
}; }
// 傳聞帶路：跟別的題材一起擲；講過就記成聽說，不佔傳聞的格
RUMOR_NAME.way = '消息';
{ const rn0 = rumorNew; rumorNew = function () {
  if (gdLive() && gdOpt() < 2 && feelTest()) {   // 測試（ACT_FAST）不擲，免得改了別支測試的亂數
    const g = gX(), d = day(), R = GDATA.RUMOR;
    const ids = Object.keys(GW).filter(i => GW[i].rumor && !gdMech(i) && !g.h[i] && gdOpen(i) && (!GW[i].dark || d >= R.darkFrom));
    if (ids.length && rnd() < (d <= R.earlyDays ? R.early : R.late)) {
      const id = pick(ids), r = { d, kind: 'way', text: pick(GW[id].rumor) };
      g.h[id] = [d, 'rumor']; S.npc.heard.push(r); if (S.npc.heard.length > 30) S.npc.heard.shift(); if (typeof facBanner === 'function') facBanner(gdBan(GW[id]), 'town');
      return r;
    }
  }
  return rn0();
}; }
{ const sm0 = sleepUntilMorning; sleepUntilMorning = function (o) { const r = sm0(o); if (gdLive()) gX().ev.bed = 1; return r; }; }
{ const cs0 = campSleep; campSleep = function () { const t0 = S.t, r = cs0(); if (gdLive() && S.t > t0) gX().ev.camp = 1; return r; }; }
{ const sd0 = sickDiag; sickDiag = function (e) { const g0 = P.gold, r = sd0(e); if (gdLive() && P.gold < g0) gX().ev.diag = 1; return r; }; }
{ const tp0 = tickPlayer; tickPlayer = function (o) { tp0(o); if (S.t % 30 === 0 && !PT_LAST) gdTick(); }; }   // 最後一步交給緊接著的 refreshHUD
// 小地圖、大地圖：目的地的黃框
{ const dm0 = drawMini; drawMini = function () {
  dm0(); const g = S && S.guide, at = g && g.tgt && gdMapAt(g.tgt.go); if (!at) return;
  mctx.fillStyle = '#0d141a'; mctx.fillRect(at[0] - 3, at[1] - 3, 7, 7); mctx.fillStyle = '#ffd84a'; mctx.fillRect(at[0] - 2, at[1] - 2, 5, 5); mctx.fillStyle = '#0d141a'; mctx.fillRect(at[0] - 1, at[1] - 1, 3, 3);
}; }
if (typeof dynBigMap === 'function') { const db0 = dynBigMap; dynBigMap = function (g, at, sc, label) {
  db0(g, at, sc, label); const G0 = S.guide, p = G0 && G0.tgt && gdMapAt(G0.tgt.go); if (!p) return;
  const [x, y] = at(p[0], p[1]); g.lineWidth = 3; g.strokeStyle = '#0d141a'; g.strokeRect(x - sc * 3, y - sc * 3, sc * 6, sc * 6); g.lineWidth = 2; g.strokeStyle = '#ffd84a'; g.strokeRect(x - sc * 3, y - sc * 3, sc * 6, sc * 6);
  label('目的地：' + p[2], x, y + sc * 5, 13, '#ffd84a');
}; }
