'use strict';
/* V2-0A 大賽的底：小遊戲一年一屆辦成大賽。登記一場 cupDef(id, {...})（介面與三種賽制的完整例子：docs/specs/batch40/api_0A.md；頭三場在 cup_base.js，畫在 art_cup.js）。
 * 一屆：開賽前五天在場子旁立大賽榜（撞上去：日子、怎麼比、對手、獎、報名、押冠軍、看進度），訊息列一句、放一條傳聞（只講一次）
 *   → 報名（付報名費、資格；報了不退）→ 比賽日：插彩旗、對手與圍觀的人到場；該你上場的時刻前後各一小時，撞榜或撞場子上場，人不在算棄權；
 *   對手之間的勝負照強度擲（world 種子，誰都改不了），你在場就在訊息列唱出來 → 唱名發獎（冠軍：銀兩、獎盃家具、稱號到下一屆、聲望或人緣；亞軍季軍銀兩；傳聞）→ 隔天收榜。
 *   那張圖當天有大事件（西山的大事 evtBusy、各區的事 revtOfMap、場子自己的 off()）就停辦一屆，退報名費與押注。
 * 三種賽制：ko 淘汰賽（八人三輪；你那一場叫玩法的 cupDuel(對手, done, ctx)）、race 競速賽（兩組預賽各取前二、四人決賽；你那一組叫 cupRun(場上的人, done, ctx)）、
 *   chip 籌碼賽（一百枚籌碼、六人一桌、十二手；底自己叫玩法的 play 算每一手，cupFix(out) 讓同桌開同一個結果）。
 * 押冠軍：沒報名的人開賽前押一注（照強度算勝率，莊家抽一成，上限照場子平常的大注），一屆一注。
 * 稱號：當地人招呼時叫你（cupCall 一個入口：大賽的、鍛劍大會的 tnTitle、角抵手都走這裡）。
 * 存檔 S.cup { cur { 大賽: 這一屆的進度 }, hist [{ id, y 哪一年, place 名次（0 棄權）}]（上限 260：十三場二十年）, won { 大賽: 冠軍幾次 } }；缺了補。一屆收榜只留 hist，進度清掉。
 * 測試鉤：cupGo(id, 'post'|'day'|輪次 0–2) 把時間撥到那一刻；cupMine(id, 結果) 塞你那一場；window.CUP_WIN(a, b, 輪) 指定對手之間誰贏、window.CUP_ORDER = [[名次]…] 指定預賽名次；
 *   window.CUP_OFF = true 停辦；window.CUP_RUN = 'smart'|'mash'|'idle' 自己跑不用真的按（cup_base.js）。 */
const CUP = {}, CUP_IDS = [];
const CUP_N = { post: 5, win: 60, hist: 260, cut: 0.9, mc: 300, chips: 100, hands: 12, stay: 180 };
const CUP_FMT = { ko: '淘汰賽', race: '競速賽', chip: '籌碼賽' };
const CUP_RN = { ko: ['八強', '四強', '決賽'], race: ['預賽一組', '預賽二組', '決賽'], chip: ['開桌'] };
const cupHM = (m) => `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`;
const cupDate = (D) => `${SHL_DATA.SEASONS[D.at[0]]} ${D.at[1]} 日`;
const cupMin = () => S.t % 1440;
function cupS() { const c = S.cup || (S.cup = {}); if (!c.cur || typeof c.cur !== 'object') c.cur = {}; if (!Array.isArray(c.hist)) c.hist = []; if (!c.won || typeof c.won !== 'object') c.won = {}; return c; }

/* ---------- 登記 ---------- */
// 欄位見 api_0A.md：n, map, where, site（boxiSite 代號）, game（boxiGame 代號）, at [季, 日], fest（同一天的節，有就不登記日曆）, fee, need() → '' 或原因,
//   fmt 'ko'|'race'|'chip', rounds [分鐘…], foes [{ n, look, s 強度 1–9, say, style, site 他平常在哪個場子（大賽那天不在）, id 用現成的人 …玩法自己要的 }],
//   host 地主那一位（foes 的序號：你報名就讓出位子）, prize { gold [冠, 亞, 季], cup 家具代號, title, rep [勢力, n], fav [鎮, n] },
//   board [x, y], flags [[x, y, 色]], crowd [[x, y, 名字, 一句話]], wait [[x, y]…] 對手等著的地方, calls [圖…] 叫你稱號的地方, off() 另外的停辦理由, betMax, meS() 你的強度（算賠率用）
const cupLk = (o) => Object.assign({ hair: '#2a2622', skin: 2, body: 'tunic', pants: '#2a2622' }, o);
// 一位對手：沒給 id 就開一個人物；cup2.js 的候補也走這裡
function cupFoeAdd(D, f, i) {
  f.i = i;
  if (!f.id) { f.id = `cup_${D.id}_f${i}`; DEF[f.id] = { id: f.id, n: f.n, role: `${D.n}・對手`, job: 'drifter', temper: 'frank', lvl: 4, map: D.map, look: cupLk(f.look), pos: [0, 0], sched: [[0, 0, 0, 0]], lines: [f.say] }; AFF_GIFT[f.id] = GIFT_JOB.drifter; }
  if (f.site && BX.S[f.site] && i !== D.host) { const s = BX.S[f.site], w0 = s.why; s.why = function () { return cupAway(f.id) || (w0 ? w0.apply(this, arguments) : ''); }; }
}
function cupDef(id, d) {
  const D = Object.assign({ fee: 5, rounds: [600], foes: [], crowd: [], flags: [], wait: [], prize: { gold: [0, 0, 0] }, host: -1 }, d, { id });
  D.size = D.fmt === 'chip' ? 6 : 8; D.calls = D.calls || [D.map];
  CUP[id] = D; CUP_IDS.push(id);
  D.foes.forEach((f, i) => cupFoeAdd(D, f, i));
  D.crowd.forEach(([x, y, n, line, look], i) => { const cid = `cup_${id}_c${i}`; DEF[cid] = { id: cid, n, role: `來看${D.n}的`, job: 'drifter', temper: 'quiet', lvl: 3, map: D.map, look: cupLk(look || {}), pos: [x, y], sched: [[0, x, y, 0]], lines: [line] }; AFF_GIFT[cid] = GIFT_JOB.drifter; });
  if (!D.fest && typeof FEST_EXTRA !== 'undefined') FEST_EXTRA.push({ id: 'cup_' + id, local: 1, n: D.n, where: D.where, map: D.map, at: D.at, days: 1, night: D.rounds[0] >= 1080 });
  return D;
}
const cupG = (D) => BX.G[D.game];
const cupFoeOf = (D, c, e) => (c.E[e] === 'me' ? null : D.foes[c.E[e]]);
const cupEName = (D, c, e) => (c.E[e] === 'me' ? '你' : D.foes[c.E[e]].n);
const cupS9 = (D, f) => (f === 'me' ? (D.meS ? D.meS() : 5) : D.foes[f].s);

/* ---------- 日子 ---------- */
const cupUntil = (D, t) => (D.at[0] * SHL_DATA.TIME.SEASON_DAYS + D.at[1] - 1 - flDoy(t === undefined ? S.t : t) + SHL_DATA.TIME.YEAR_DAYS) % SHL_DATA.TIME.YEAR_DAYS;
const cupLast = (D) => D.rounds[D.rounds.length - 1] + CUP_N.win + (D.fmt === 'chip' ? (D.stay ?? CUP_N.stay) : 0);   // 最晚收場
const cupHere = (D) => !!S && mapId() === D.map && !P._away;
// 這一屆（貼榜到比賽日）：沒有就開；上一屆沒收的先收
function cupCur(D, mk) {
  const C = cupS().cur, u = cupUntil(D), y = flYear(S.t + u * 1440);
  if (C[D.id] && (C[D.id].y !== y || u > CUP_N.post)) cupClose(D, C[D.id]);
  if (!C[D.id] && mk && u <= CUP_N.post) { C[D.id] = cupNew(D, y); cupPost(D, C[D.id]); }
  return C[D.id] || null;
}
function cupNew(D, y) {
  const r = (k) => wr('cup:' + D.id, y, k), L = D.foes.map(f => f.i).filter(i => i !== D.host);
  for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r(i) * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
  const F = D.host >= 0 ? L.slice(0, D.size - 1).concat([D.host]) : L.slice(0, D.size);
  return { y, F: F.sort((a, b) => D.foes[a].s - D.foes[b].s), sign: 0, bet: null, off: '', said: 0 };
}
// 貼榜：訊息列一句（人在同一大區）、一條傳聞；只講一次
function cupPost(D, c) {
  if (c.said) return; c.said = 1;
  const t = `${D.where}立了大賽榜：${cupDate(D)}${D.n}，比${cupG(D).n}（${CUP_FMT[D.fmt]}），報名 ${D.fee} 兩。`;
  if (regionOf(mapId()) === regionOf(D.map)) log('【大賽】' + t, 'sys');
  if (S.npc) { S.npc.heard.push({ d: day(), kind: 'people', text: `聽說${t}` }); if (S.npc.heard.length > 30) S.npc.heard.shift(); }
}
// 收榜：沒跑完的照時間跑完（人不在＝棄權），名次進 hist，進度清掉
function cupClose(D, c) {
  if (!c.off && !c.done) { cupE(D, c); cupStep(D, c, 1440 * 2); }
  delete cupS().cur[D.id];
}
function cupHist(D, c, place) { const H = cupS().hist; H.push({ id: D.id, y: c.y, place }); if (H.length > CUP_N.hist) H.splice(0, H.length - CUP_N.hist); }
// 停辦：比賽日那張圖有大事件
function cupBusy(D) {
  if (window.CUP_OFF) return '出了大事';
  const M = MAPS[D.map], tw = M && M.town && M.town.id;
  if (tw && typeof evtBusy === 'function' && evtBusy(tw)) return `${evtDef(evtNow()).n}`;
  if (typeof revtOfMap === 'function') { const e = revtOfMap(D.map); if (e) return REVT[e.id].n; }
  return D.off ? D.off() || '' : '';
}
// 這一位這幾天在大賽那裡（不在自己的店裡）
function cupAway(defId) {
  for (const id of CUP_IDS) { const D = CUP[id], c = cupS().cur[id]; if (!c || c.off || cupUntil(D) !== 0) continue; const f = D.foes.find(q => q.id === defId); if (f && (c.E ? c.E.includes(f.i) : c.F.includes(f.i))) return `${DEF[defId].n.replace(/^.*・/, '')}去${D.where}比${D.n}了。`; }
  return '';
}

/* ---------- 排表與進度 ---------- */
// 排表（第一輪前一小時）：報名的你排在最前，對手照強度排（淘汰賽：你先碰最弱的，一輪比一輪強；競速賽蛇形分兩組；籌碼賽六人一桌）
function cupE(D, c) {
  if (c.E) return;
  let F = c.F.slice(); if (c.sign) { const h = F.indexOf(D.host); F.splice(h >= 0 ? h : 0, 1); }
  const L = (c.sign ? ['me'] : []).concat(F);
  if (D.fmt === 'race') { const d = (c.sign ? ['me'] : []).concat(F.slice().reverse()); c.E = [0, 3, 4, 7, 1, 2, 5, 6].map(i => d[i]); c.O = []; }
  else if (D.fmt === 'ko') { c.E = L; c.A = [[0, 1, 2, 3, 4, 5, 6, 7]]; c.W = []; }
  else c.E = L;
}
// 兩個對手誰贏：照強度（a 的勝率 sa／(sa＋sb)）
function cupNpcWin(D, c, a, b, r, p) {
  const F = window.CUP_WIN && window.CUP_WIN(a, b, r); if (F === a || F === b) return F;
  const sa = cupS9(D, c.E[a]), sb = cupS9(D, c.E[b]); return wr('cupw:' + D.id, c.y * 8 + r, p) < sa / (sa + sb) ? a : b;
}
// 一組人跑出名次：玩法給了 cupSim 用它（場上的人、亂數 → 名次）；沒給照強度加運氣
function cupSimOrder(D, c, H, r) {
  const F = window.CUP_ORDER && window.CUP_ORDER.length ? window.CUP_ORDER.shift() : null; if (F) return F.slice();
  const rng = rcRng(strH('cup:' + D.id) + c.y * 131 + r * 17), G = cupG(D);
  if (G.cupSim) { const o = G.cupSim(H.map(e => cupFoeOf(D, c, e)), rng); return o.map(i => H[i]); }
  return H.map(e => [cupS9(D, c.E[e]) * (0.6 + rng() * 0.8), e]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
}
const cupRaceField = (c, r) => (r < 2 ? [0, 1, 2, 3].map(i => i + r * 4) : c.O[0].slice(0, 2).concat(c.O[1].slice(0, 2)));
// 照時間往前推：輪到的對手場次擲出來；你的那場過了時刻一小時還沒打算棄權；最後一場完了發獎。m：今天的分鐘（收榜時給一個很大的數，一口氣跑完）
function cupStep(D, c, m) {
  if (!c || c.off || c.done) return;
  if (m === undefined) { if (cupUntil(D) !== 0) return; m = cupMin(); }
  if (!c.chk && m >= 0) { c.chk = 1; const w = cupBusy(D); if (w) return cupCancel(D, c, w); }
  if (m < D.rounds[0] - CUP_N.win) return;
  cupE(D, c);
  const said = [], me = c.E.indexOf('me');
  if (D.fmt === 'ko') for (;;) {
    const r = c.A.length - 1, A = c.A[r]; if (A.length === 1) { cupAward(D, c, A[0], said); return; }
    const T = D.rounds[r], W = c.W[r] || (c.W[r] = A.filter((_, i) => !(i % 2)).map(() => null));
    for (let p = 0; p < W.length; p++) {
      if (W[p] !== null) continue; const a = A[2 * p], b = A[2 * p + 1];
      if (a === me || b === me) { if (m >= T + CUP_N.win) { W[p] = a === me ? b : a; said.push(`你沒到場，${CUP_RN.ko[r]}算棄權`); } continue; }
      if (m < T) continue;
      W[p] = cupNpcWin(D, c, a, b, r, p); said.push(`${CUP_RN.ko[r]}：${cupEName(D, c, W[p])}${D.beat || '贏了'}${cupEName(D, c, W[p] === a ? b : a)}`);
    }
    if (W.includes(null)) break;
    c.A.push(W.slice());
  }
  else if (D.fmt === 'race') for (;;) {
    const r = c.O.length; if (r === 3) { cupAward(D, c, c.O[2][0], said); return; }
    const T = D.rounds[r], H = cupRaceField(c, r);
    if (H.includes(me)) { if (m < T + CUP_N.win) break; c.O[r] = cupSimOrder(D, c, H.filter(e => e !== me), r).concat([me]); said.push(`你沒到場，${CUP_RN.race[r]}算棄權`); continue; }
    if (m < T) break;
    c.O[r] = cupSimOrder(D, c, H, r); said.push(`${CUP_RN.race[r]}：${c.O[r].map(e => cupEName(D, c, e)).join('、')}`);
  }
  else {
    const T = D.rounds[0], ch = c.ch;
    if (!ch && (me < 0 ? m >= T : m >= T + CUP_N.win)) { cupChipNew(c); if (me >= 0) { c.ch.n[me] = 0; c.ch.out.push(me); said.push('你沒到場，算棄權'); } }
    if (c.ch && (me < 0 || !c.ch.n[me] || cupChipOver(c) || m >= T + CUP_N.win + (D.stay ?? CUP_N.stay))) { while (!cupChipOver(c)) cupChipHand(D, c, null, 0); cupAward(D, c, c.ch.rank[0], said); return; }
  }
  if (said.length && (cupHere(D) || said.some(t => t[0] === '你'))) log(`${D.n}・${said.join('；')}。`, 'sys');
}
function cupCancel(D, c, why) {
  c.off = why; let back = 0;
  if (c.sign) { back += D.fee; c.sign = 0; } if (c.bet) { back += c.bet.n; c.bet = null; }
  if (back) P.gold = bxR2(P.gold + back);
  if (back || regionOf(mapId()) === regionOf(D.map)) log(`【大賽】${D.where}${why}，今年的${D.n}停辦${back ? `，退回 ${back} 兩` : ''}。`, 'sys');
}
// 名次：淘汰賽看撐到第幾輪（冠 1、亞 2、四強 3、八強 5）；競速賽決賽照名次、預賽第三第四是 5、7；籌碼賽照籌碼
function cupPlaceOf(D, c, e) {
  if (D.fmt === 'ko') { const n = c.A.filter(A => A.includes(e)).length; return [0, 5, 3, 2, 1][n]; }
  if (D.fmt === 'race') { const f = c.O[2] && c.O[2].indexOf(e); if (f >= 0) return f + 1; const h = c.O.slice(0, 2).find(o => o.includes(e)); return h ? [1, 2, 5, 7][h.indexOf(e)] : 8; }
  return c.ch.rank.indexOf(e) + 1;
}
// 唱名發獎
function cupAward(D, c, champ, said) {
  c.done = 1; c.champ = champ; const me = c.E.indexOf('me'), pz = D.prize;
  said.push(`唱名：${cupEName(D, c, champ)}奪冠`);
  if (cupHere(D) || me >= 0 || c.bet) log(`${D.n}・${said.join('；')}！`, me === champ ? 'good' : 'sys');
  said.length = 0;
  if (me >= 0) {
    const place = c.pl ? cupPlaceOf(D, c, me) : 0, g = (pz.gold || [])[place - 1] || 0; c.place = place; cupHist(D, c, place);
    if (g) { P.gold = bxR2(P.gold + g); log(`你拿了第 ${place} 名，領 ${g} 兩。`, 'good'); } else log(place ? `你拿了第 ${place} 名。` : `${D.n}你一場都沒上，算棄權。`, place ? '' : 'bad');
    if (place === 1) {
      const W = cupS().won; W[D.id] = (W[D.id] || 0) + 1;
      if (pz.cup) cupGiveTrophy(pz.cup);
      if (pz.title) log(`從今天起到下一屆，${D.calls.map(m => (MAPS[m] && MAPS[m].town && MAPS[m].town.name) || D.where).filter((v, i, a) => a.indexOf(v) === i).join('、')}的人叫你「${pz.title}」。`, 'good');
      if (pz.rep && typeof fqF === 'function') fqF(pz.rep[0]).add(pz.rep[1], `${D.n}奪冠`);
      if (pz.fav && typeof favorAdd === 'function') favorAdd(pz.fav[1], `${D.n}奪冠`, pz.fav[0]);
      cupCheer(D);
    }
  }
  if (c.bet) { const hit = c.E[champ] === c.bet.f, ret = hit ? bxR2(c.bet.n * c.bet.o) : 0; P.gold = bxR2(P.gold + ret); log(`押冠軍：你押${D.foes[c.bet.f].n}，${hit ? `中了，拿回 ${ret} 兩` : '沒中'}。`, hit ? 'good' : 'bad'); c.bet.ret = ret; }
  if (S.npc) { S.npc.heard.push({ d: day(), kind: 'people', text: me === champ ? `聽說今年的${D.n}讓一個生面孔拿了冠軍，${D.where}的人都在說。` : `聽說今年的${D.n}，${cupEName(D, c, champ)}奪冠。` }); if (S.npc.heard.length > 30) S.npc.heard.shift(); }
  save();
}
// 圍觀的人叫好
function cupCheer(D) { if (!cupHere(D)) return; const L = ['「好！」', '「漂亮！」', '「服了！」']; S.ents.filter(e => e.cupC === D.id).slice(0, 3).forEach((e, i) => { UI.emote(e, '！'); say(e, L[i], { ms: 1800 }); }); }

/* ---------- 你上場 ---------- */
// 現在是不是輪到你：回 { r 第幾輪, T 時刻, foe 淘汰賽的對手, H 競速賽那一組 }
function cupTurn(D) {
  const c = cupCur(D); if (!c || c.off || c.done || cupUntil(D) !== 0) return null;
  cupStep(D, c); if (!c.E || c.done) return null;
  const m = cupMin(), me = c.E.indexOf('me'); if (me < 0) return null;
  const inWin = (T, x) => m >= T - CUP_N.win && m < T + CUP_N.win + (x || 0);
  if (D.fmt === 'ko') { const r = c.A.length - 1, A = c.A[r], i = A.indexOf(me); if (i < 0 || (c.W[r] && c.W[r][i >> 1] !== null)) return null; return inWin(D.rounds[r]) ? { r, T: D.rounds[r], foe: c.E[A[i ^ 1]] } : null; }
  if (D.fmt === 'race') { const r = c.O.length; if (r > 2) return null; const H = cupRaceField(c, r); return H.includes(me) && inWin(D.rounds[r]) ? { r, T: D.rounds[r], H } : null; }
  if (c.ch && !c.ch.n[me]) return null;
  return inWin(D.rounds[0], c.ch ? (D.stay ?? CUP_N.stay) : 0) ? { r: 0, T: D.rounds[0] } : null;
}
// 下一場你什麼時候上（給榜上那一句）
function cupNext(D, c) {
  if (!c.sign && !(c.E && c.E.includes('me'))) return '';
  if (cupUntil(D) !== 0) return `你報了名：${cupDate(D)} ${cupHM(D.rounds[0])}前後一小時到${D.where}。`;
  const t = cupTurn(D); if (t) return `輪到你了（${CUP_RN[D.fmt][t.r]}）：撞${D.fmt === 'chip' ? '桌子' : '場子'}或按「上場」。`;
  if (!c.E || c.done) return '';
  const me = c.E.indexOf('me');
  if (D.fmt === 'ko') { const r = c.A.length - 1; return c.A[r].includes(me) ? `你下一場：${CUP_RN.ko[r]}，${cupHM(D.rounds[r])}，前後一小時內上場。` : '你已經出局了。'; }
  if (D.fmt === 'race') { const r = c.O.length; return r < 3 && cupRaceField(c, r).includes(me) ? `你下一場：${CUP_RN.race[r]}，${cupHM(D.rounds[r])}。` : r < 3 && c.O[0] && c.O[0].indexOf(me) >= 2 ? '你沒進決賽。' : ''; }
  return c.ch && !c.ch.n[me] ? '你輸光了，出局。' : `${cupHM(D.rounds[0])}開桌，前後一小時內入座。`;
}
function cupPlay(id) {
  const D = CUP[id], t = cupTurn(D); if (!t) return log('現在不是你上場的時候。', 'bad'), false;
  if (!cupHere(D)) return log(`你不在${D.where}。`, 'bad'), false;
  if (D.need) { const w = D.need('play'); if (w) return log(w, 'bad'), false; }
  const c = cupCur(D), G = cupG(D), ctx = { D, c, r: t.r, rn: CUP_RN[D.fmt][t.r] };
  if (D.fmt === 'ko') { G.cupDuel(D.foes[t.foe], (won) => cupMine(id, won), ctx); return true; }
  if (D.fmt === 'race') { G.cupRun(t.H.map(e => (c.E[e] === 'me' ? { me: 1, n: '你' } : D.foes[c.E[e]])), (o) => cupMine(id, o.map(i => t.H[i])), ctx); return true; }
  if (!c.ch) cupChipNew(c);
  cupChipPanel(D); return true;
}
// 你那一場的結果：淘汰賽 true／false；競速賽那一組的名次（E 的序號）
function cupMine(id, res) {
  const D = CUP[id], c = cupS().cur[id]; if (!c || !c.E || c.done) return;
  const me = c.E.indexOf('me'); c.pl = 1;
  if (D.fmt === 'ko') { const r = c.A.length - 1, A = c.A[r], i = A.indexOf(me); if (i < 0) return; const W = c.W[r] || (c.W[r] = A.filter((_, k) => !(k % 2)).map(() => null)); W[i >> 1] = res ? me : A[i ^ 1];
    log(`${D.n}・${CUP_RN.ko[r]}：你${res ? `${D.beat || '贏了'}` : `輸給了`}${cupEName(D, c, A[i ^ 1])}${res && r < 2 ? '，晉級' : ''}。`, res ? 'good' : 'bad'); }
  else if (D.fmt === 'race') { const r = c.O.length; c.O[r] = res.slice(); log(`${D.n}・${CUP_RN.race[r]}：${res.map(e => cupEName(D, c, e)).join('、')}。你跑第 ${res.indexOf(me) + 1}${r < 2 ? (res.indexOf(me) < 2 ? '，進決賽' : '，沒進決賽') : ''}。`, res.indexOf(me) < 2 ? 'good' : ''); }
  cupStep(D, c); save();
}

/* ---------- 籌碼賽 ---------- */
const cupChipNew = (c) => { c.ch = { h: 0, n: c.E.map(() => CUP_N.chips), out: [], last: null }; };
const cupChipOver = (c) => c.ch.h >= CUP_N.hands || c.ch.n.filter(n => n > 0).length <= 1;
// 對手這一手押什麼、押多少：穩的押大小一成、猛的什麼都押三到六成、跟風的跟著籌碼最多的那家押
function cupChipBet(D, c, i, ids) {
  const f = D.foes[c.E[i]], n = c.ch.n[i], L = c.ch.last || [], R = (a) => a[Math.floor(rnd() * a.length)];
  const bs = ids.filter(p => p === 'big' || p === 'small'), safe = bs.length ? bs : ids;
  let pk = R(safe), b = Math.max(5, Math.round(n * 0.1 / 5) * 5);
  if (f.style === 'wild') { pk = R(ids); b = Math.round(n * (0.3 + rnd() * 0.3)); }
  else if (f.style === 'follow') { const lead = c.ch.n.map((v, k) => [v, k]).filter(([, k]) => k !== i && L[k]).sort((a, b) => b[0] - a[0])[0]; pk = lead ? L[lead[1]].pk : pk; b = Math.round(n * 0.2); }
  return [pk, n <= 10 ? n : clamp(b, 1, n)];
}
// 一手：同桌每家押、開一次（玩法的 play；cupFix 讓大家開同一個結果）、照賠率收付籌碼；輸光的出局
function cupChipHand(D, c, pick, bet) {
  const G = cupG(D), s = BX.S[D.site], st = bxSt(D.site), ch = c.ch, ids = G.picks ? G.picks({ s }).map(p => p.id) : [null], res = [];
  let fix = null;
  c.E.forEach((e, i) => {
    if (ch.n[i] <= 0) return;
    let pk, b;
    if (e === 'me') { if (!bet) return; pk = pick; b = Math.min(bet, ch.n[i]); } else [pk, b] = cupChipBet(D, c, i, ids);
    if (fix !== null) (window.BOXI_FIX || (window.BOXI_FIX = [])).unshift(fix);
    const r = G.play({ s, st, pick: pk, bet: b });
    if (fix === null && G.cupFix) fix = G.cupFix(r.out);
    ch.n[i] = Math.max(0, Math.round(ch.n[i] - b + r.ret)); res[i] = { pk, b, ret: r.ret, out: r.out, txt: r.txt };
    if (!ch.n[i]) ch.out.push(i);
  });
  ch.h++; ch.last = res;
  if (cupChipOver(c)) { const alive = c.E.map((_, i) => i).filter(i => ch.n[i] > 0).sort((a, b) => ch.n[b] - ch.n[a]); ch.rank = alive.concat(ch.out.slice().reverse()); }
  return res;
}
const CUPA = { res: null, t0: 0, done: true, pick: null, bet: 10, id: '' };
// 桌上每家的籌碼：搖盅、數錢的時候還寫開之前的，開完才換
const cupChipN = (c) => (!CUPA.done && CUPA.n0) || c.ch.n;
function cupChipPanel(D) {
  const G = cupG(D), s = BX.S[D.site], P0 = G.picks ? G.picks({ s }) : null;
  if (CUPA.id !== D.id) Object.assign(CUPA, { id: D.id, res: null, pick: P0 ? P0[0].id : null, bet: 10 }); CUPA.done = true;
  const mine = () => { const c = cupS().cur[D.id]; return c && c.ch ? cupChipN(c)[c.E.indexOf('me')] : 0; };
  casOpenPanel({
    cas: 1, cupChip: D.id,
    draw(g, W, H, now) {
      const c = cupS().cur[D.id]; if (!c || !c.ch) return;
      const top = 230, me = c.E.indexOf('me'), r = CUPA.res && CUPA.res[me];
      G.draw(g, W, top, now, { res: r ? { ret: r.ret, out: r.out, txt: r.txt } : CUPA.res ? { ret: 0, out: (CUPA.res.find(x => x) || {}).out, txt: '' } : null, t0: CUPA.t0, done: CUPA.done, pick: CUPA.pick, bet: r ? r.b : CUPA.bet, sid: D.site, gid: D.game, unit: '枚' });
      if (!CUPA.done && now - CUPA.t0 >= (G.ms || 1200)) { CUPA.done = true; if (CUPA.show) CUPA.show(); renderPanel(); }
      eeSeats(g, W, H, top);
      const w = W / c.E.length;
      c.E.forEach((e, i) => {
        const x = i * w, f = e === 'me' ? null : D.foes[e], out = !cupChipN(c)[i], L = CUPA.done && CUPA.res && CUPA.res[i];
        g.globalAlpha = out ? 0.4 : 1; portrait(g, f ? f.look : plook(), x + w / 2 - 24, top + 8, 3, !f, 'calm'); g.globalAlpha = 1;
        ctext(g, f ? f.n : '你', x + w / 2, top + 66, { al: 'center', b: 1, sz: 13, c: f ? '#efe6cf' : '#f2d27a' });
        ctext(g, out ? '出局' : `籌碼 ${cupChipN(c)[i]}`, x + w / 2, top + 84, { al: 'center', b: 1, sz: 14, c: out ? '#ee6a5c' : '#f2d27a' });
        if (L) ctext(g, `押${typeof sbName === 'function' && L.pk ? sbName(L.pk) : ''} ${L.b}・${L.ret > L.b ? '+' + Math.round(L.ret - L.b) : '−' + Math.round(L.b - L.ret)}`, x + w / 2, top + 102, { al: 'center', sz: 12, c: L.ret > L.b ? '#8fd07f' : '#c8b898' });
        else if (f) ctext(g, { steady: '穩', wild: '猛', follow: '跟風' }[f.style] || '', x + w / 2, top + 102, { al: 'center', sz: 12, c: '#c8b898' });
      });
    },
    render() {
      const c = cupS().cur[D.id], ch = c && c.ch, n = mine(), busy = !CUPA.done, over = !busy && (!ch || cupChipOver(c) || !n);
      const chips = [5, 10, 20, 50].filter(v => v < n).concat(n ? [n] : []); if (!chips.includes(CUPA.bet)) CUPA.bet = chips[Math.min(1, chips.length - 1)] || 0;
      const me = c ? c.E.indexOf('me') : -1, r = CUPA.res && CUPA.res[me];
      const msg = busy ? '……' : over ? (c && c.done ? `打完了：你第 ${c.place} 名。` : '你輸光了，出局。') : r ? `${r.txt}；${r.ret > r.b ? `贏 ${Math.round(r.ret - r.b)} 枚` : `輸 ${r.b - Math.round(r.ret)} 枚`}。` : `選押什麼、押多少枚，按 Enter。籌碼不是銀兩，打完就收回去。`;
      return { title: `${esc(D.n)}・${G.n}籌碼賽 <small>第 ${ch ? Math.min(ch.h + (busy ? 0 : 1), CUP_N.hands) : 1}／${CUP_N.hands} 手・你的籌碼 ${n}・打完籌碼最多的贏${qHTML(`報名費換 ${CUP_N.chips} 枚籌碼，不是銀兩、帶不走。\n同桌五家各有打法：穩的、猛的、跟風的。\n${CUP_N.hands} 手打完籌碼最多的奪冠；中途輸光出局。\n${G.rule.join('\n')}`)}</small>`, cls: 'cas bxp',
        body: `${cvHTML(880, 340)}`
          + (P0 && !over ? `<div class="bxrow"><span>押什麼</span>${cellsHTML(P0.map(p => ({ ic: p.ic, n: p.n, tip: p.tip, act: 'pick', arg: p.id, sel: p.id === CUPA.pick, br: p.odds })), 0)}</div>` : '')
          + (!over ? `<div class="bxrow"><span>押幾枚</span>${cellsHTML(chips.map(v => ({ ic: bxChipURL(Math.min(v, 100)), n: v === n ? `全押 ${v} 枚` : `押 ${v} 枚`, act: 'bet', arg: v, sel: v === CUPA.bet, br: v })), 0)}</div>` : '')
          + `<p class="note bxres">${esc(msg)}</p><div class="row">${optHTML({ act: 'go', label: `押下去・${CUPA.bet} 枚`, extra: 'Enter', cls: 'hot', dis: busy || over })}${optHTML({ act: 'leave', label: over ? '離開' : '先離桌', extra: over ? 'Esc' : `${cupHM(D.rounds[0] + CUP_N.win + (D.stay ?? CUP_N.stay))}前回來`, dis: busy })}</div>` };
    },
    on: {
      pick(id) { if (CUPA.done) CUPA.pick = id; }, bet(v) { if (CUPA.done) CUPA.bet = +v; },
      go() {
        const c = cupS().cur[D.id]; if (!CUPA.done || !c || !c.ch || cupChipOver(c) || !mine()) return;
        c.pl = 1; const n0 = c.ch.n.slice(), g0 = bxR2(P.gold); CUPA.res = cupChipHand(D, c, CUPA.pick, CUPA.bet); Object.assign(CUPA, { n0, t0: performance.now(), done: !casAnimOn() });
        CUPA.show = xfHold((G.ms || 1200) + 400, () => { passTime(G.mins || 10, { safe: 1 });
        const me = c.E.indexOf('me');
        if (!c.ch.n[me] || cupChipOver(c)) { if (!c.ch.n[me]) log(`${D.n}：你輸光了籌碼，出局。`, 'bad'); cupStep(D, c, Math.max(cupMin(), D.rounds[0] + CUP_N.win + (D.stay ?? CUP_N.stay))); } });
        save(); UI.refresh(); if (!CUPA.done) $('s-gold').textContent = g0;
      },
      leave() { if (CUPA.done) closePanel(); }
    },
    key(k) { if (!CUPA.done) return true; if (k === 'Enter' || k === 'Space') { this.on.go(); renderPanel(); return true; } return false; }
  });
}

/* ---------- 押冠軍 ---------- */
const CUPO = new Map();
// 各對手奪冠的機率（照排表的規矩跑幾百回）→ 賠率：1＋(1／勝率－1)×0.9
function cupOdds(D, c) {
  const key = [D.id, c.y, c.tk || 0, c.F].join(':'); if (CUPO.has(key)) return CUPO.get(key);
  const rng = rcRng(strH('cupo:' + key)), F = c.F, w = F.map(() => 0), s = (f) => D.foes[f].s;
  const race = (L) => L.map(f => [s(f) * (0.6 + rng() * 0.8), f]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  for (let n = 0; n < CUP_N.mc; n++) {
    let ch;
    if (D.fmt === 'ko') { let A = F.slice(); while (A.length > 1) { const B = []; for (let i = 0; i < A.length; i += 2) B.push(rng() < s(A[i]) / (s(A[i]) + s(A[i + 1])) ? A[i] : A[i + 1]); A = B; } ch = A[0]; }
    else if (D.fmt === 'race') { const d = F.slice().reverse(), a = race([0, 3, 4, 7].map(i => d[i])), b = race([1, 2, 5, 6].map(i => d[i])); ch = race(a.slice(0, 2).concat(b.slice(0, 2)))[0]; }
    else ch = race(F)[0];
    w[F.indexOf(ch)]++;
  }
  const o = w.map(k => clamp(Math.round((1 + (CUP_N.mc / Math.max(1, k) - 1) * CUP_N.cut) * 10) / 10, 1.1, 50));
  CUPO.set(key, o); if (CUPO.size > 20) CUPO.delete(CUPO.keys().next().value); return o;
}
const cupBetMax = (D) => D.betMax || (BX.S[D.site] && BX.S[D.site].bet ? BX.S[D.site].bet[1] : 20);
function cupBetWhy(D, c) {
  if (!c || c.off) return '停辦了'; if (c.sign) return '下場的人不能押';
  if (c.E || (cupUntil(D) === 0 && cupMin() >= D.rounds[0] - CUP_N.win)) return '開賽了，不收注';
  if (c.bet) return '這一屆押過了';
  return '';
}
function cupBet(id, f, n) {
  const D = CUP[id], c = cupCur(D, 1), w = cupBetWhy(D, c); if (w) return log(w + '。', 'bad'), false;
  const j = c.F.indexOf(f); if (j < 0 || !(n >= 1 && n <= cupBetMax(D))) return false;
  if (P.gold < n) return log('銀兩不夠。', 'bad'), false;
  const o = cupOdds(D, c)[j]; P.gold = bxR2(P.gold - n); c.bet = { f, n, o };
  log(`押了${D.foes[f].n}奪冠 ${n} 兩（中了拿回 ${bxR2(n * o)} 兩）。`); save(); return true;
}

/* ---------- 報名 ---------- */
function cupSignWhy(D, c) {
  if (!c || c.off) return '停辦了'; if (c.sign) return '報過名了'; if (c.bet) return '押了冠軍就不能下場';
  if (c.E || (cupUntil(D) === 0 && cupMin() >= D.rounds[0] - CUP_N.win)) return '已經排表，不收報名';
  if (D.need) { const w = D.need('sign'); if (w) return w; }
  if (P.gold < D.fee) return '銀兩不夠';
  return '';
}
function cupSign(id) {
  const D = CUP[id], c = cupCur(D, 1), w = cupSignWhy(D, c); if (w) return log(w + '。', 'bad'), false;
  P.gold = bxR2(P.gold - D.fee); c.sign = 1;
  log(`報名了${D.n}（${D.fee} 兩，不退）：${cupDate(D)} ${cupHM(D.rounds[0])}前後一小時到${D.where}。`, 'good'); save(); return true;
}

/* ---------- 獎盃：家具；沒有家放在身上，買了家自動收進庫房 ---------- */
function cupGiveTrophy(fid) {
  const H = homeFurnOwned(); const F = HOME_FURN[fid];
  if (H) { const R = homeRec(H.id); R.st = R.st || {}; R.st[fid] = (R.st[fid] || 0) + 1; log(`${F.n}送到你${H.place}的家裡了（佈置的「有的」那一頁）。`, 'good'); }
  else { addItem(F.item, 1); log(`得了一座${F.n}。你還沒有自己的家，先揹在身上；買了宅子會收進家裡。`, 'good'); }
}
const homeFurnOwned = () => (typeof HOME_SITES !== 'undefined' ? HOME_SITES.find(s => homeMine(s.id)) : null);
function cupTrophyHome(sid) {
  const R = homeRec(sid); if (!R) return;
  for (const D of Object.values(HOME_FURN)) if (D.item && countItem(D.item)) { const n = countItem(D.item); takeItems(D.item, n); R.st = R.st || {}; R.st[D.id] = (R.st[D.id] || 0) + n; log(`身上的${D.n}收進家裡了（佈置的「有的」那一頁）。`, 'good'); }
}
{ const B0 = homeBuy; homeBuy = function (sid) { const r = B0.apply(this, arguments); if (r === '') cupTrophyHome(sid); return r; }; }
// 一種大賽一座：家具（買不到）＋背包裡的那件
function cupTrophyDef(fid, item, d) {
  ITEMS[item] = { n: d.n, t: 'goods', v: 0, w: 2, ic: item, desc: `${d.t}。買了宅子會收進家裡，佈置時擺出來。` };
  return homeFurn(Object.assign({ price: 0, comfort: 3, cat: 'decor', where: 'in', item }, d, { id: fid }));
}

/* ---------- 稱號：一個入口（大賽的、鍛劍大會的、角抵手） ---------- */
const CUP_CALLS = [];
const cupCallAdd = (fn) => { CUP_CALLS.push(fn); };
// 大賽的稱號：拿冠軍那一屆起，到下一屆比賽日為止
function cupTitleOf(D) {
  const h = cupS().hist.filter(x => x.id === D.id && x.place === 1).pop(); if (!h || !D.prize.title) return '';
  const YD = SHL_DATA.TIME.YEAR_DAYS, d0 = D.at[0] * SHL_DATA.TIME.SEASON_DAYS + D.at[1];
  return day() < (h.y + 1) * YD + d0 ? D.prize.title : '';
}
const cupTitles = () => (S && S.cup ? CUP_IDS.map(id => [CUP[id], cupTitleOf(CUP[id])]).filter(x => x[1]) : []);
cupCallAdd(() => { const t = cupTitles().find(([D]) => D.calls.includes(mapId())); return t ? t[1] : ''; });
cupCallAdd(() => (typeof tnTitle === 'function' && typeof TN !== 'undefined' && TN && [TN.rmap, TN.fmap].includes(mapId()) ? tnTitle() : ''));
cupCallAdd(() => (mapId() === 'zhenbei' && S.boxi && S.boxi.bei && S.boxi.bei.jd && S.boxi.bei.jd.title ? '角抵手' : ''));
function cupCall() { for (const f of CUP_CALLS) { const t = f(); if (t) return t; } return ''; }
{ const G0 = greetLine; greetLine = function (e) { const g = G0(e), t = e && e.k === 'npc' && S ? cupCall() : ''; return t ? t + '，' + g : g; }; }
{ const R0 = chRepHTML; chRepHTML = function () { return R0() + cupTitles().map(([D, t]) => `<span class="rchip"${chTip(`<b>${t}</b>\n${D.n}的冠軍，到下一屆為止${D.calls.map(m => (MAPS[m] && MAPS[m].town && MAPS[m].town.name) || '').filter(Boolean).join('、') ? '，當地人這樣叫你' : ''}。`)}><img src="${bxTokURL(t[0])}" alt=""><span>${t}</span></span>`).join(''); }; }

/* ---------- 地圖上：榜、彩旗、對手與圍觀的人 ---------- */
let CUP_KS = [];   // [格子, 物件, 原物件, 原變體]
const cupLive = (D, c) => !!c && !c.off && cupUntil(D) === 0 && cupMin() >= D.rounds[0] - 120 && cupMin() < cupLast(D) + 60;
function cupDeco() {
  const want = [];
  for (const id of CUP_IDS) {
    const D = CUP[id]; if (D.map !== mapId()) continue; const c = cupCur(D, 1); if (!c) continue;
    if (D.board) want.push([K(...D.board), O.CUP_BOARD, 0]);
    if (cupLive(D, c)) for (const [x, y, v] of D.flags) want.push([K(x, y), O.CUP_FLAG, v || 0]);
  }
  for (let i = CUP_KS.length - 1; i >= 0; i--) { const [k, o, p, pv] = CUP_KS[i]; if (!want.some(w => w[0] === k)) { if (OB[k] === o) { OB[k] = p; if (pv === undefined) delete OVAR[k]; else OVAR[k] = pv; } CUP_KS.splice(i, 1); } }
  for (const [k, o, v] of want) {
    if (OB[k] === o) continue; const x = k % MW, y = (k / MW) | 0;
    if (OB[k] || entAt(x, y) || (P.x === x && P.y === y)) continue;
    const i = CUP_KS.findIndex(q => q[0] === k); if (i >= 0) CUP_KS.splice(i, 1);
    CUP_KS.push([k, o, OB[k], OVAR[k]]); OB[k] = o; OVAR[k] = v;
  }
}
function cupEnts() {
  const keep = new Set();
  for (const id of CUP_IDS) {
    const D = CUP[id]; if (D.map !== mapId()) continue; const c = cupS().cur[id]; if (!cupLive(D, c)) continue;
    const who = D.crowd.map(([x, y], i) => [`cup_${id}_c${i}`, x, y]), F = c.E ? c.E.filter(e => e !== 'me') : c.F.filter(f => !(c.sign && f === D.host));
    F.forEach((f, i) => { if (D.wait[i]) who.push([D.foes[f].id, ...D.wait[i]]); });
    for (const [def, x, y] of who) {
      keep.add(def); if (S.ents.some(e => e.def === def && !e.dead)) continue;
      if (typeof lcSkip === 'function' && lcSkip(D, def)) continue;   // live_cup.js：還沒走到、或散場走掉了
      const e = mkNpc(DEF[def]); if (!entAt(x, y) && !(P.x === x && P.y === y) && passable(x, y)) { e.x = x; e.y = y; } else placeNear(e, x, y);
      e.cupC = id; e.cupAt = [x, y]; S.ents.push(e);
    }
  }
  S.ents = S.ents.filter(e => !e.cupC || keep.has(e.def) || (PANEL && PANEL.e === e));
}
// 對手與圍觀的人：站在自己的格子，面朝場子
{ const nt0 = npcTurn; npcTurn = function (e) { if (e.cupAt) { if (e.x !== e.cupAt[0] || e.y !== e.cupAt[1]) stepTo(e, e.cupAt[0], e.cupAt[1], 4000); else { const D = CUP[e.cupC], s = D && BX.S[D.site]; if (s && s.at[0]) e.fx = s.at[0][0] < e.x ? -1 : 1; } return; } return nt0(e); }; }
function cupTick() { if (!S || S.over) return; for (const id of CUP_IDS) { const D = CUP[id], c = cupCur(D, 1); if (c) cupStep(D, c); } cupDeco(); cupEnts(); }
{ const T0 = mapTick; mapTick = function (o) { T0(o); cupTick(); }; }
{ const g0 = gotoMap; gotoMap = function () { S.ents = S.ents.filter(e => !e.cupC); CUP_KS = []; return g0.apply(this, arguments); }; }

/* ---------- 撞上去：榜、輪到你的時候撞場子 ---------- */
const cupAtBoard = (x, y) => CUP_IDS.map(id => CUP[id]).find(D => D.map === mapId() && D.board && D.board[0] === x && D.board[1] === y) || null;
const cupAtSite = (x, y) => { const s = boxiSiteAt(x, y); return s ? CUP_IDS.map(id => CUP[id]).find(D => D.site === s.id && cupTurn(D)) || null : null; };
ODEF[O.CUP_BOARD].use = (x, y) => { const D = cupAtBoard(x, y); if (D) cupBoard(D.id); };
ODEF[O.CUP_BOARD].hint = (k, x, y) => { const D = cupAtBoard(x, y); if (!D) return null; const c = cupCur(D), t = cupTurn(D); return { how: '撞上去', act: t ? `上場・${D.n}` : `看大賽榜・${D.n}`, t: cupDate(D), st: c && c.off ? '今年停辦' : t ? '輪到你了' : c && c.sign ? '你報了名' : CUP_FMT[D.fmt], off: false }; };
ODEF[O.CUP_FLAG].hint = () => null;
{ const U0 = boxiUse, H0 = boxiHint;
  boxiUse = function (x, y) { const D = cupAtSite(x, y); if (D) return void cupPlay(D.id); return U0.apply(this, arguments); };
  boxiHint = function (k, x, y) { const D = cupAtSite(x, y); if (D) { const t = cupTurn(D); return { how: '撞上去', act: `上場・${D.n}`, t: CUP_RN[D.fmt][t.r], st: '輪到你了', off: false }; } return H0.apply(this, arguments); };
  for (const o in ODEF) { if (ODEF[o].use === U0) ODEF[o].use = boxiUse; if (ODEF[o].hint === H0) ODEF[o].hint = boxiHint; } }

/* ---------- 大賽榜（面板） ---------- */
const CUPB = { sel: 0, bet: 5, id: '' };
const cupStars = (s) => '★'.repeat(Math.ceil(s / 2)) + '☆'.repeat(5 - Math.ceil(s / 2));
function cupBoard(id) {
  const D = CUP[id], G = cupG(D); if (CUPB.id !== id) Object.assign(CUPB, { id, sel: 0, bet: Math.min(5, cupBetMax(D)) });
  casOpenPanel({
    cas: 1, cupBoard: id, draw: (g, W, H) => cupBoardDraw(g, W, H, D),
    render() {
      const c = cupCur(D, 1); if (!c) return { title: D.n, body: '<p class="note">榜收了。</p>' };
      cupStep(D, c);
      const L = c.E ? c.E.filter(e => e !== 'me') : c.F, bw = cupBetWhy(D, c), sw = cupSignWhy(D, c), t = cupTurn(D), od = bw ? null : cupOdds(D, c);
      CUPB.sel = clamp(CUPB.sel, 0, L.length - 1);
      const foes = cellsHTML(L.map((f, j) => ({ ic: cupFace(D.id + f, D.foes[f].look), n: D.foes[f].n, tip: `${cupStars(D.foes[f].s)}\n「${D.foes[f].say.replace(/^「|」$/g, '')}」${od ? `\n押 1 兩中了拿回 ${od[c.F.indexOf(f)]} 兩` : ''}`, act: 'sel', arg: j, sel: !bw && j === CUPB.sel, br: od ? od[c.F.indexOf(f)] : '' })).concat(c.sign || (c.E && c.E.includes('me')) ? [{ ic: cupMeFace(), n: '你', tip: '你報了名。' }] : []), 0);
      const chips = [1, 2, 5, 10, 20, 50].filter(n => n <= cupBetMax(D));
      const pz = D.prize, F = HOME_FURN[pz.cup];
      const note = c.off ? `今年停辦：${c.off}。` : c.done ? `今年冠軍：${cupEName(D, c, c.champ)}。${c.place ? `你第 ${c.place} 名。` : ''}${c.bet ? `你押${D.foes[c.bet.f].n}，${c.bet.ret ? `拿回 ${c.bet.ret} 兩` : '沒中'}。` : ''}` : cupNext(D, c) || (c.bet ? `你押了${D.foes[c.bet.f].n}奪冠 ${c.bet.n} 兩（中了拿回 ${bxR2(c.bet.n * c.bet.o)} 兩）。` : `報名 ${D.fee} 兩下場；不下場的可以押冠軍。`);
      return { title: `${esc(D.n)}・大賽榜 <small>${cupDate(D)}・${esc(D.where)}・${G.n}${CUP_FMT[D.fmt]}${qHTML(cupRule(D))}</small>`, cls: 'cas bxp',
        body: `${cvHTML(880, 250)}<div class="bxrow"><span>對手</span>${foes}</div>`
          + (!bw ? `<div class="bxrow"><span>押冠軍</span>${cellsHTML(chips.map(n => ({ ic: bxChipURL(n), n: `押 ${n} 兩`, act: 'bet', arg: n, sel: n === CUPB.bet, br: n, dim: P.gold < n })), 0)}</div>` : '')
          + `<p class="note bxres">${esc(note)}${F ? `　冠軍：${esc(F.n)}${pz.title ? `、稱號「${esc(pz.title)}」` : ''}、${pz.gold[0]} 兩。` : ''}</p><div class="row">`
          + (t ? optHTML({ act: 'play', label: `上場・${CUP_RN[D.fmt][t.r]}`, extra: 'Enter', cls: 'hot' }) : optHTML({ act: 'sign', label: `報名・${D.fee} 兩`, extra: sw || '報了不退', cls: sw ? '' : 'hot', dis: !!sw }))
          + optHTML({ act: 'gobet', label: `押冠軍・${CUPB.bet} 兩`, extra: bw || `押${D.foes[L[CUPB.sel]].n}`, dis: !!bw })
          + optHTML({ act: 'leave', label: '離開', extra: 'Esc' }) + '</div>' };
    },
    on: {
      sel(j) { CUPB.sel = +j; }, bet(n) { CUPB.bet = +n; },
      sign() { cupSign(id); UI.refresh(); }, play() { closePanel(); cupPlay(id); },
      gobet() { const c = cupCur(D), L = c.E ? c.E.filter(e => e !== 'me') : c.F; cupBet(id, L[CUPB.sel], CUPB.bet); UI.refresh(); },
      leave() { closePanel(); }
    },
    key(k) { if (k === 'Enter') { const b = panelEl.querySelector('[data-act="play"],[data-act="sign"]'); if (b && !b.disabled) b.click(); return true; } return false; }
  });
}
function cupRule(D) {
  const G = cupG(D), R = D.rounds.map((m, i) => `${CUP_RN[D.fmt][i]} ${cupHM(m)}`).join('、');
  return [`${cupDate(D)}在${D.where}，${R}；該你上場的時刻前後一小時內到，人不在算棄權。`,
    { ko: `八個人三輪淘汰，用${G.n}原本的玩法一對一，賽裡不押錢。`, race: '八個人分兩組預賽，各取前兩名進決賽。', chip: `報名費換 ${CUP_N.chips} 枚籌碼（不是銀兩），六人一桌打 ${CUP_N.hands} 手，籌碼最多的贏；中途輸光出局。` }[D.fmt],
    `報名 ${D.fee} 兩，報了不退；不下場的可以在開賽前押冠軍（一屆一注，莊家抽一成）。`,
    `冠軍 ${D.prize.gold[0]} 兩、亞軍 ${D.prize.gold[1]} 兩、季軍 ${D.prize.gold[2]} 兩；冠軍另有獎盃${D.prize.title ? `、稱號「${D.prize.title}」到下一屆` : ''}。`].join('\n');
}
// 榜上那塊畫：左邊獎盃、中間日子與賽程、右邊進度（對戰表、預賽名次、籌碼）
function cupBoardDraw(g, W, H, D) {
  eeBoardBg(g, W, H, '#9a2e30');
  const c = cupS().cur[D.id], pz = D.prize, F = HOME_FURN[pz.cup];
  if (F) { const im = OBJSPR[F.o] && OBJSPR[F.o].v[0][0]; if (im) { g.imageSmoothingEnabled = false; g.drawImage(im, 40, 150 - im.height * 6, im.width * 6, im.height * 6); } ctext(g, F.n, 88, 176, { al: 'center', b: 1, sz: 15, c: '#f2d27a' }); if (pz.title) ctext(g, `稱號「${pz.title}」`, 88, 198, { al: 'center', sz: 13 }); ctext(g, `${pz.gold[0]}／${pz.gold[1]}／${pz.gold[2]} 兩`, 88, 220, { al: 'center', sz: 13 }); }
  ctext(g, D.n, 300, 40, { al: 'center', b: 1, sz: 26, c: '#f2d27a' });
  ctext(g, `${cupDate(D)}・${D.where}`, 300, 74, { al: 'center', b: 1, sz: 15 });
  ctext(g, `${cupG(D).n}・${CUP_FMT[D.fmt]}・報名 ${D.fee} 兩`, 300, 98, { al: 'center', sz: 14 });
  D.rounds.forEach((m, i) => ctext(g, `${CUP_RN[D.fmt][i]}　${cupHM(m)}`, 300, 130 + i * 24, { al: 'center', sz: 14, c: '#efe6cf' }));
  if (c && c.off) ctext(g, `今年停辦：${c.off}`, 300, 216, { al: 'center', b: 1, sz: 16, c: '#ffd0a0' });
  else if (c && !c.E) { const u = cupUntil(D); ctext(g, u ? `還有 ${u} 天` : `今天 ${cupHM(D.rounds[0] - CUP_N.win)}排表`, 300, 216, { al: 'center', b: 1, sz: 16, c: '#f2d27a' }); }
  // 右邊：進度
  const X = 470, nm = (e) => (c.E[e] === 'me' ? '你' : D.foes[c.E[e]].n), col = (e, win) => (c.E[e] === 'me' ? '#f2d27a' : win ? '#efe6cf' : '#c8a090');
  eeTile(g, X, 24, W - X - 24, H - 48, '#5a2030', '#c8a860');
  if (!c || !c.E) { ctext(g, '對手', X + 16, 44, { b: 1, sz: 14, c: '#f2d27a' }); (c ? c.F : []).forEach((f, i) => ctext(g, `${D.foes[f].n}　${cupStars(D.foes[f].s)}`, X + 16 + (i % 2) * 190, 74 + Math.floor(i / 2) * 26, { sz: 13 })); return; }
  if (D.fmt === 'ko') {
    const y0 = 40, colX = [X + 12, X + 140, X + 262, X + 360];
    c.A.forEach((A, r) => A.forEach((e, i) => { const gap = (H - 80) / A.length, y = y0 + gap * (i + 0.5); const won = c.A[r + 1] && c.A[r + 1].includes(e); ctext(g, nm(e), r === 3 ? W - 36 : colX[r], y, { al: r === 3 ? 'right' : 'left', sz: r === 3 ? 16 : 13, b: won || r === 3, c: r === 3 ? '#f2d27a' : col(e, won || !c.A[r + 1]) }); }));
    for (let r = 0; r < 3; r++) ctext(g, CUP_RN.ko[r], colX[r], 36, { sz: 12, c: '#c8b898' });
  } else if (D.fmt === 'race') {
    [0, 1, 2].forEach(r => { const H4 = c.O[r] || (r < 2 || (c.O[0] && c.O[1]) ? cupRaceField(c, r) : []), x = X + 12 + r * 130; ctext(g, CUP_RN.race[r] + (c.O[r] ? '' : `・${cupHM(D.rounds[r])}`), x, 44, { b: 1, sz: 13, c: '#f2d27a' }); H4.forEach((e, i) => ctext(g, `${c.O[r] ? i + 1 + '. ' : ''}${nm(e)}`, x, 72 + i * 26, { sz: 13, b: !!c.O[r] && i < (r < 2 ? 2 : 1), c: col(e, !c.O[r] || i < 2) })); });
  } else {
    ctext(g, c.ch ? `第 ${Math.min(c.ch.h, CUP_N.hands)}／${CUP_N.hands} 手` : `${cupHM(D.rounds[0])}開桌`, X + 16, 44, { b: 1, sz: 14, c: '#f2d27a' });
    c.E.forEach((e, i) => ctext(g, `${nm(i)}　${c.ch ? (c.ch.n[i] ? c.ch.n[i] + ' 枚' : '出局') : CUP_N.chips + ' 枚'}`, X + 16 + (i % 2) * 190, 74 + Math.floor(i / 2) * 30, { sz: 14, c: col(i, c.ch ? c.ch.n[i] : 1) }));
  }
}

/* ---------- 說明頁：博戲那一組多一頁「大賽」 ---------- */
HELP_GROUP[1].splice(HELP_GROUP[1].indexOf('博戲') + 1, 0, '大賽'); HELP_LEAD['大賽'] = '有些小遊戲一年辦一屆大賽：有榜、有報名、有對手、有圍觀的人，冠軍有獎盃與稱號。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), best = (id) => { const L = (S && S.cup ? S.cup.hist : []).filter(h => h.id === id && h.place > 0).map(h => h.place); return L.length ? `你最好第 ${Math.min(...L)} 名` : (S && S.cup && S.cup.hist.some(h => h.id === id) ? '你棄權過' : '還沒比過'); };
  p.push(['大賽', kv([
    ['怎麼比', '開賽前五天，場子旁邊立一塊大賽榜：撞上去看日子、怎麼比、對手、獎；報名、押冠軍、看進度也在榜上。報了不退，一次可以報好幾場，到不了算棄權'],
    ['比賽日', '場子插彩旗，對手和看熱鬧的人都來了。該你上場的時刻前後一小時內，撞榜或撞場子上場；人不在算棄權'],
    ['三種賽制', `淘汰賽八人三輪，一對一用原本的玩法；競速賽兩組預賽各取前二進決賽；籌碼賽報名費換 ${CUP_N.chips} 枚籌碼，六人一桌 ${CUP_N.hands} 手，籌碼最多的贏`],
    ['押冠軍', '沒下場的可以在開賽前押誰奪冠，一屆一注；賠率照強度，莊家抽一成'],
    ['獎', '冠軍：銀兩、一座獎盃（家具，擺在自己家裡；沒有家先揹著）、一個稱號（當地人招呼時這樣叫你，到下一屆）、當地人緣或那一家的聲望。亞軍、季軍：銀兩'],
    ['停辦', '那一帶當天出了大事，停辦一屆，報名費和押的注都退'],
    ...CUP_IDS.map(id => { const D = CUP[id]; return [D.n, `${cupDate(D)} ${cupHM(D.rounds[0])}起・${D.where}・${cupG(D).n}${CUP_FMT[D.fmt]}・報名 ${D.fee} 兩・${best(id)}`]; })])]);
  return p;
}; }

/* ---------- 測試鉤 ---------- */
// 把時間撥到一屆的某一刻：'post' 貼榜那天 10 點、'day' 比賽日 6 點、0–2 第幾輪的時刻
// 日子每年會挪的（曬經雅集），撥過年之後對不上就再撥一次
function cupGo(id, at, n = 0) {
  const D = CUP[id], u = cupUntil(D), d0 = Math.floor(S.t / 1440) + u;
  S.t = at === 'post' ? (d0 - CUP_N.post) * 1440 + 600 : d0 * 1440 + (at === 'day' ? 360 : D.rounds[at]);
  return cupCur(D, 1) || (n < 4 ? cupGo(id, at, n + 1) : null);
}
