'use strict';
/* V2-9A 博戲的底：登記玩法（boxiGame）、登記場子（boxiSite）、開一局（boxiPlay）、共用面板（boxiOpen）、記錄與規矩。
 * 介面寫在 docs/specs/batch39/api_9A.md（第二波照它加玩法與場子）。畫在 art_boxi.js；賽馬與跑馬場在 boxi_race.js。
 * 規矩：每個場子有營業時辰、最小最大注、每天淨贏上限（到了「莊家今天收攤」）；一把淨贏到場子的 big 兩，傳出一則傳聞（一個場子一天一則）。
 *   純運氣的玩法長期一定略虧（骰寶各押法 86–93%、拉霸照骰坊那三台的輪帶 85–88%、賽馬見 boxi_race.js）；結果在按下去那一刻就定了，畫面只是演出來。
 *   世界時間：面板開著不走，按下去那一刻照這一局花的分鐘走（passTime）。
 * 測試：window.BOXI_FIX＝[結果…]（骰寶是 [1,2,3] 這種三顆骰，一局拿一個）；拉霸照舊用 window.CAS_REELS；ACT_FAST 下動畫跳到底（CAS_ANIM 打開）。
 * 存檔 S.boxi { st: {玩法: {n 局數, w 贏的局數, net 淨輸贏}}, site: {場子: {d 哪一天, net 今天淨贏, n 今天幾局, big 傳過傳聞的那天, pot 累積獎}}, seen: {玩法: 1}, race: 見 boxi_race.js }，缺了補。
 * 物件 7000–7049（骰寶桌 7000；其餘在 art_boxi.js、boxi_race.js）。 */
const BX = { G: {}, S: {} };
const bxS = () => { const b = S.boxi || (S.boxi = {}); for (const k of ['st', 'site', 'seen']) if (!b[k] || typeof b[k] !== 'object') b[k] = {}; return b; };
function bxSt(sid) {
  const s = bxS().site, o = s[sid] || (s[sid] = { d: -1, net: 0, n: 0, big: -1 });
  if (o.d !== day()) { o.d = day(); o.net = 0; o.n = 0; }
  return o;
}
const bxFix = () => (window.BOXI_FIX && window.BOXI_FIX.length ? window.BOXI_FIX.shift() : null);
const bxR2 = (x) => Math.round(x * 100) / 100;
const bxSign = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(bxR2(n));

/* ---------- 登記 ---------- */
// 一種玩法。def：{ n 名字, verb 動詞（預設「玩」）, luck 純運氣 1／靠手藝 0, mins 一局幾分鐘, bet [最小, 最大] 預設注, rule [三行以內],
//   picks(A) → [{ id, n, ic 圖, tip, odds 賠率字 }] 押什麼（沒有就是只押錢）, play({ s, st, pick, bet }) → { ret 拿回幾兩（含本）, txt 一句結果, out 給畫面的東西 },
//   draw(g, W, H, now, A) 面板上那塊畫, ms 一局演多久（毫秒）, cv [寬, 高] }
function boxiGame(id, def) { def.id = id; BX.G[id] = def; return def; }
// 一個場子。def：{ n 名字, map 圖, at [[x,y]…] 撞哪幾格開這個場子, games [玩法…], hours [開, 收]（收可 >24 表示過半夜；沒給＝整天）,
//   bet [最小, 最大]（沒給照玩法）, cap 每天淨贏上限（0＝不限）, big 一把淨贏多少傳出去（0＝不傳）, lic 有牌照（預設有）,
//   put [[x,y,物件,變體]…] 蓋圖後擺上去, npc { id, n, role, look, pos, fx, lines } 營業時辰站在那裡的人,
//   why(gid) 另外的「不能玩」理由, own { 玩法: (bet, pick) → { ret, out, txt } } 這個場子自己管錢與時間（鬼市骰坊的搖錢匣） }
function boxiSite(id, def) {
  def.id = id; BX.S[id] = def;
  if (def.put) {
    const put = () => { for (const [x, y, o, v] of def.put) { const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; else delete OVAR[k]; } }, M = MAPS[def.map], b0 = M.build;
    M.build = function () { const r = b0.apply(this, arguments); put(); return r; };
    if (def.map === 'wild') { const W0 = buildWorld; buildWorld = function () { const r = W0.apply(this, arguments); put(); return r; }; }   // 開局直接叫 buildWorld（input.js），換回灰窯叫 MAPS.wild.build
  }
  if (def.npc) {
    const n = def.npc; DEF[n.id] = Object.assign({ job: 'trader', temper: 'quiet', lvl: 4, sched: [[0, n.pos[0], n.pos[1], 0]], lines: [] }, n);
    AFF_GIFT[n.id] = GIFT_JOB[DEF[n.id].job] || GIFT_JOB.drifter;
  }
  return def;
}
const boxiSiteAt = (x, y) => Object.values(BX.S).find(s => s.map === mapId() && (s.at || []).some(([ax, ay]) => ax === x && ay === y)) || null;

/* ---------- 規矩 ---------- */
const bxOpenAt = (s, t) => { if (!s.hours) return true; const m = (t === undefined ? S.t : t) % 1440, [a, b] = s.hours; return (m >= a * 60 && m < Math.min(b, 24) * 60) || (b > 24 && m < (b - 24) * 60); };
const bxHoursTxt = (s) => `${s.hours[0]}–${s.hours[1] % 24 || 24} 點`;
const bxBets = (s, g) => s.bet || g.bet || [1, 20];
// 能不能玩：回空字串＝可以；不然是一句寫給人看的話
function boxiWhy(sid, gid, bet) {
  const s = BX.S[sid], st = bxSt(sid);
  if (mapId() !== s.map) return `你不在${s.n}。`;
  if (s.why) { const w = s.why(gid); if (w) return w; }
  if (!bxOpenAt(s)) return `這裡 ${bxHoursTxt(s)}才開。`;
  if (s.npc && !S.ents.some(e => e.def === s.npc.id && !e.dead)) return `${s.npc.n}不在。`;
  if (s.cap && st.net >= s.cap) return `莊家今天收攤了：你今天在這裡淨贏 ${Math.floor(st.net)} 兩，明天再來。`;
  if (bet !== undefined && P.gold < bet) return '銀兩不夠。';
  return '';
}
// 有律法的城裡，在場子以外開賭算「聚賭」（輕罪）：這一格是不是（第二波做街頭賭局時用；這一項不判罪）
const boxiIllegal = (x, y) => inTown(x, y) && !Object.values(BX.S).some(s => s.map === mapId() && s.lic !== false && (s.at || []).some(([ax, ay]) => Math.abs(ax - x) + Math.abs(ay - y) <= 6));

/* ---------- 開一局 ---------- */
// 回 { ret, txt, out }；不能玩回 null（理由寫在訊息列）
function boxiPlay(sid, gid, pick, bet) {
  const s = BX.S[sid], g = BX.G[gid], [lo, hi] = bxBets(s, g);
  let w = boxiWhy(sid, gid, bet); if (!w && !(bet >= lo && bet <= hi)) w = `這裡押 ${lo}–${hi} 兩。`;
  if (!w && g.picks && !g.picks({ s }).some(p => p.id === pick)) w = '先選押什麼。';
  if (w) { log(w, 'bad'); return null; }
  let r;
  if (s.own && s.own[gid]) { r = s.own[gid](bet, pick); if (!r) return null; }   // 場子自己扣錢、走時間、寫訊息
  else {
    P.gold = bxR2(P.gold - bet);
    r = g.play({ s, st: bxSt(sid), pick, bet });
    P.gold = bxR2(P.gold + r.ret);
    log(`${g.n}：${r.txt}${r.ret > 0 ? `，拿回 ${r.ret} 兩` : `，輸了 ${bet} 兩`}。`, r.ret > bet ? 'good' : r.ret < bet ? 'bad' : '');
    passTime(g.mins, { safe: 1 });
  }
  boxiRec(sid, gid, bet, r.ret);
  save(); return r;
}
// 一局的帳：記錄、場子今天的淨贏、大贏傳出去（別的場子自己結算的，例如賽馬，也叫這個）
function boxiRec(sid, gid, bet, ret, say) {   // say：要壓住的訊息（例如賽馬跑完才寫）自己給一個寫訊息的函式
  const B = bxS(), s = BX.S[sid], g = BX.G[gid], st = bxSt(sid), r = B.st[gid] || (B.st[gid] = { n: 0, w: 0, net: 0 }), d = bxR2(ret - bet);
  r.n++; if (d > 0) r.w++; r.net = bxR2(r.net + d); B.seen[gid] = 1;
  st.n++; st.net = bxR2(st.net + d);
  if (s.big && d >= s.big && st.big !== day()) {
    st.big = day(); (say || ((t) => log(t, 'sys')))(`${s.n}裡的人都轉頭看你。這一把贏得大，明天就會有人說起。`);
    if (S.npc) { S.npc.heard.push({ d: day(), kind: 'people', text: `聽說有個生面孔在${s.n}的${g.n}上一把贏了 ${Math.floor(d)} 兩。` }); if (S.npc.heard.length > 30) S.npc.heard.shift(); }
  }
}

/* ---------- 場子的人與每一步 ---------- */
function boxiTick() {
  for (const s of Object.values(BX.S)) {
    if (!s.npc || s.map !== mapId()) continue;
    const e = S.ents.find(x => x.def === s.npc.id), on = bxOpenAt(s) && (!s.why || !s.why());
    if (on && !e) { const n = mkNpc(DEF[s.npc.id]); placeNear(n, s.npc.pos[0], s.npc.pos[1]); n.fx = s.npc.fx || n.fx; S.ents.push(n); }
    else if (!on && e && !(PANEL && PANEL.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  }
  if (typeof raceSync === 'function') raceSync();
}
{ const T0 = mapTick; mapTick = function (o) { T0(o); boxiTick(); }; }

/* ---------- 撞上去 ---------- */
function boxiUse(x, y) { const s = boxiSiteAt(x, y); if (!s) return; const w = boxiWhy(s.id, s.games[0]); if (w) return log(w, 'bad'); boxiOpen(s.id, s.games[0], OVAR[K(x, y)] || 0); }
function boxiHint(k, x, y) {
  const s = boxiSiteAt(x, y); if (!s) return null; const g = BX.G[s.games[0]], [lo, hi] = bxBets(s, g), w = boxiWhy(s.id, g.id);
  return { how: '撞上去', act: (g.verb || '玩') + g.n, t: lo === hi ? `一${g.verb === '拉' ? '拉' : '局'} ${lo} 兩` : `押 ${lo}–${hi} 兩`, st: w ? w.replace(/[。：].*$/, '') : '可以玩', off: !!w };
}
for (const o of [O.BX_SBT, O.SLOTM]) Object.assign(ODEF[o], { use: boxiUse, hint: boxiHint });   // 搖錢匣（casino.js 的機台）也照場子開

/* ---------- 共用面板 ---------- */
const BXA = { res: null, t0: 0, pick: null, bet: 0, done: true, gid: '', sid: '' };   // 這一局的演出
const bxBusy = () => !BXA.done;
// 演出還沒完：結果先不寫進訊息列、標題與銀兩先照剛押下去的樣子（錢其實已經算好、存好了），演完一起露
function bxHold(fn) { const L0 = log, held = []; log = (...a) => { held.push(a); }; try { return [fn(), held]; } finally { log = L0; } }
// 別的面板（大賽）要一樣的收法：回傳「補寫」那一下，最晚 ms 毫秒後自己補（面板被叉掉也不會漏）
function xfHold(ms, fn) { let L = bxHold(fn)[1]; const f = () => { const a = L; L = null; if (a) { for (const x of a) log(...x); UI.refresh(); } }; if (casAnimOn()) setTimeout(f, ms); else f(); return f; }
function bxFlush() { const L = BXA.held || []; BXA.held = null; for (const a of L) log(...a); }
function bxShow() { BXA.done = true; bxFlush(); UI.refresh(); }
function boxiOpen(sid, gid, v) {
  const s = BX.S[sid], g = BX.G[gid], [lo, hi] = bxBets(s, g), [W, H] = g.cv || [880, 300];
  if (BXA.sid !== sid || BXA.gid !== gid) Object.assign(BXA, { res: null, pick: g.picks ? g.picks({ s })[0].id : null, bet: lo, sid, gid });
  if (BXA.held) bxShow(); BXA.done = true; BXA.v = v || 0; BXA.bet = clamp(BXA.bet, lo, hi);
  casOpenPanel({
    cas: 1, boxi: { s: sid, g: gid }, draw: (c, w, h, now) => { g.draw(c, w, h, now, BXA); if (!BXA.done && (now - BXA.t0 >= (g.ms || 1200) || !casAnimOn())) { bxShow(); renderPanel(); } },
    render() {
      const st = bxSt(sid), w = boxiWhy(sid, gid, BXA.bet), busy = bxBusy(), seen = bxS().seen[gid], goL = g.verb ? `${BXA.res ? '再' : ''}${g.verb}一把` : BXA.res ? '再來一局' : '押下去', P0 = g.picks ? busy && BXA.res && BXA.P0 || g.picks({ s }) : null,
        nx = P0 && !busy && BXA.res && BXA.P0 && P0.some((p, i) => p.tip !== (BXA.P0[i] || {}).tip || p.odds !== (BXA.P0[i] || {}).odds);   // 演著的時候格子照這一場；演完換成下一場的（鬥雞、賽腳力）就寫明
      const chips = BX_CHIPS.filter(n => n >= lo && n <= hi); if (!chips.includes(lo)) chips.unshift(lo); if (!chips.includes(hi)) chips.push(hi);
      const rule = `<p class="note">${g.rule.map(esc).join('<br>')}</p>`;
      const res = BXA.res && BXA.done ? `<b style="color:${BXA.res.ret > BXA.rb ? 'var(--good)' : BXA.res.ret < BXA.rb ? 'var(--danger)' : 'var(--paper)'}">${esc(BXA.res.txt)}${BXA.res.ret > 0 ? `，拿回 ${BXA.res.ret} 兩` : `，輸了 ${BXA.rb} 兩`}。</b>` : '';
      const msg = busy ? '……' : (res ? res + (w ? ' ' + w : '') : w || `${g.verb ? '' : '押好'}按「${goL}」。`);
      return { title: `${esc(s.n)}・${g.n} <small>身上 ${busy ? BXA.gold0 : bxR2(P.gold)} 兩・今天這裡 ${bxSign(busy ? BXA.net0 : st.net)} 兩・一局 ${g.mins} 分鐘${seen ? qHTML(g.rule.join('\n')) : ''}</small>`, cls: 'cas bxp',
        body: `${cvHTML(W, H)}${seen ? '' : rule}`
          + (P0 ? `<div class="bxrow"><span>${nx ? '下一場' : '押什麼'}</span>${cellsHTML(P0.map(p => ({ ic: p.ic, n: p.n, tip: p.tip, act: 'pick', arg: p.id, sel: p.id === BXA.pick, br: p.odds })), 0)}</div>` : '')
          + (chips.length > 1 ? `<div class="bxrow"><span>押多少</span>${cellsHTML(chips.map(n => ({ ic: bxChipURL(n), n: `押 ${n} 兩`, act: 'bet', arg: n, sel: n === BXA.bet, br: n, dim: P.gold < n })), 0)}</div>` : '')
          + `<p class="note bxres">${msg}</p><div class="row">${optHTML({ act: 'go', label: `${goL}・${BXA.bet} 兩`, extra: 'Enter', cls: 'hot', dis: busy || !!w })}${optHTML({ act: 'leave', label: '離開', extra: 'Esc', dis: busy })}</div>` };
    },
    on: {
      pick(id) { if (!bxBusy()) set('pick', id); }, bet(n) { if (!bxBusy()) set('bet', clamp(+n, lo, hi)); },
      go() { if (bxBusy()) return; BXA.P0 = g.picks ? g.picks({ s }) : null; const gold0 = bxR2(P.gold - BXA.bet), net0 = bxSt(sid).net, [r, held] = bxHold(() => boxiPlay(sid, gid, BXA.pick, BXA.bet));
        Object.assign(BXA, { held, gold0, net0, rb: BXA.bet }); if (!r) return bxFlush();   // 沒押成，或手藝玩法自己記帳（bdStart）
        Object.assign(BXA, { res: r, t0: performance.now(), done: false }); if (!casAnimOn()) return bxShow();
        UI.refresh(); $('s-gold').textContent = gold0; setTimeout(() => { if (BXA.held === held) bxShow(); }, (g.ms || 1200) + 400); },   // 面板被叉掉也會補寫
      leave() { if (!bxBusy()) closePanel(); }
    },
    key(c) {
      if (bxBusy()) return true;
      if (c === 'Enter' || c === 'Space') { this.on.go(); renderPanel(); return true; }
      if (c === 'ArrowLeft' || c === 'ArrowRight') { const i = chipsOf().indexOf(BXA.bet), L = chipsOf(); set('bet', L[clamp(i + (c === 'ArrowLeft' ? -1 : 1), 0, L.length - 1)]); renderPanel(); return true; }
      if ((c === 'ArrowUp' || c === 'ArrowDown') && g.picks) { const L = g.picks({ s }).map(p => p.id), i = L.indexOf(BXA.pick); set('pick', L[(i + (c === 'ArrowUp' ? -1 : 1) + L.length) % L.length]); renderPanel(); return true; }
      return false;
    }
  });
  // 換押法、換注：上一局的結果收起來（不然會寫成「輸了」新押的那個數）；匣子留著，鎖輪要看上一把
  function set(k, v) { if (BXA[k] !== v && !g.verb) BXA.res = null; BXA[k] = v; }
  function chipsOf() { const L = BX_CHIPS.filter(n => n >= lo && n <= hi); if (!L.includes(lo)) L.unshift(lo); if (!L.includes(hi)) L.push(hi); return L; }
}
const BX_CHIPS = [1, 2, 5, 10, 20, 50, 100];
(function () {
  const st = document.createElement('style');
  st.textContent = `.panel.bxp .bxrow { display: flex; align-items: center; gap: 8px; } .panel.bxp .bxrow > span { flex: 0 0 52px; font: 13px var(--f-ui); color: var(--muted); }
.panel.bxp .bxrow .cellrow { flex-wrap: wrap; } .panel.bxp .bxres { min-height: 1.4em; }`;
  document.head.appendChild(st);
})();

/* ---------- 記錄：角色面板「名聲」那一排多一顆籤；說明頁一頁「博戲」 ---------- */
{ const R0 = chRepHTML; chRepHTML = function () {
  const st = (S.boxi && S.boxi.st) || {}, ids = Object.keys(st).filter(id => BX.G[id] && st[id].n); if (!ids.length) return R0();
  const net = bxR2(ids.reduce((a, id) => a + st[id].net, 0)), col = net >= 0 ? 'var(--good)' : 'var(--danger)';
  const tip = chTip(`<b>博戲</b>\n${ids.map(id => `${BX.G[id].n}：${st[id].n} 局、贏 ${st[id].w} 局、淨 ${bxSign(st[id].net)} 兩`).join('\n')}`);
  return R0() + `<span class="rchip"${tip}><img src="${bxChipURL(5)}" alt=""><span>博戲</span><b style="color:${col}">淨 ${bxSign(net)} 兩</b></span>`;
}; }
HELP_GROUP[1].push('博戲'); HELP_LEAD['博戲'] = '賭場、客棧、夜市、跑馬場裡的小賭：撞桌子、機台或押注的棚子玩。純看運氣的長期一定略虧。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['博戲', kv([
    ['怎麼玩', '撞骰寶桌、搖錢匣、跑馬場押注的棚子：上面看演出，下面選押什麼、押多少，按 Enter。一局花的時間寫在面板上'],
    ['規矩', '每個場子有開的時辰、最小最大注；你在一個場子一天淨贏到上限，莊家就收攤。一把贏得大會傳出去'],
    ['骰寶', '灰窯鎮老窯客棧，傍晚到半夜。三顆骰：押大小 1 賠 1（贏了抽一成水，圍骰通殺）、任一圍骰 1 賠 31、指定圍骰 1 賠 190、點數照難易 1 賠 6 到 62'],
    ['搖錢匣', '鬼市骰坊三台，第二波會擺到別處；一拉 1 兩，各個場子的累積獎各算各的'],
    ['賽馬', '鎮西東口關外的跑馬場：10、12、14、16 點各一場，下雨跑泥地、下雪停賽。看近五場、馬夫的話、合不合泥地，押獨贏或位置（前二）。自己有馬，一天能報名下場一次'],
    ['長期', '純看運氣的玩法莊家抽一到一成五，玩久了一定輸一點；自己下場靠本事，跑得好能小賺'],
    ['記錄', '角色面板「名聲」那一排的「博戲」：滑過去看每種玩過幾局、贏幾局、淨輸贏'],
    ['律法', '城裡的賭在賭坊、客棧、夜市、跑馬場這些地方玩；街上聚賭被巡丁撞見是輕罪']])]);
  return p;
}; }

/* ================= 骰寶（押大小） ================= */
// 賠率（1 賠幾）：大小贏了抽一成水、圍骰通殺；其餘照出現的難易定，莊家長期抽一成左右（各押法回收 86–93%，測試逐格列舉）
const SB = { cut: 0.1, any3: 31, tri: 190, sum: { 4: 62, 5: 31, 6: 18, 7: 12, 8: 8, 9: 7, 10: 6, 11: 6, 12: 7, 13: 8, 14: 12, 15: 18, 16: 31, 17: 62 } };
const sbRoll = () => bxFix() || [0, 0, 0].map(() => 1 + Math.floor(rnd() * 6));
// 押 pick 一兩、開出 d：拿回幾兩（含本）
function sbRet(d, pick) {
  const t = d[0] + d[1] + d[2], tri = d[0] === d[1] && d[1] === d[2];
  if (pick === 'big') return !tri && t >= 11 ? 2 - SB.cut : 0;
  if (pick === 'small') return !tri && t <= 10 ? 2 - SB.cut : 0;
  if (pick === 'any3') return tri ? 1 + SB.any3 : 0;
  if (pick[0] === 't') return tri && d[0] === +pick.slice(1) ? 1 + SB.tri : 0;
  return t === +pick.slice(1) ? 1 + SB.sum[t] : 0;
}
const sbName = (p) => p === 'big' ? '大' : p === 'small' ? '小' : p === 'any3' ? '任一圍骰' : p[0] === 't' ? `圍骰 ${p.slice(1)}` : `${p.slice(1)} 點`;
const SB_PICKS = ['big', 'small', 'any3', 't1', 't2', 't3', 't4', 't5', 't6'].concat(Object.keys(SB.sum).map(n => 's' + n));
boxiGame('sicbo', {
  n: '骰寶', luck: 1, mins: 10, bet: [1, 20], ms: 2300, cv: [880, 280],
  rule: ['三顆骰搖盅開盅。押大（11–17）、小（4–10）1 賠 1，贏了抽一成水；三顆一樣叫圍骰，大小通殺。', '任一圍骰 1 賠 31，指定圍骰 1 賠 190；押總點數照難易 1 賠 6 到 62。', '純看運氣：玩久了莊家贏一成左右。'],
  picks: () => SB_PICKS.map(id => ({ id, n: sbName(id), ic: bxSbIcon(id), tip: id === 'big' || id === 'small' ? '1 賠 1，贏了抽一成水；圍骰通殺' : `1 賠 ${id === 'any3' ? SB.any3 : id[0] === 't' ? SB.tri : SB.sum[id.slice(1)]}`,
    odds: id === 'big' || id === 'small' ? '' : id === 'any3' ? SB.any3 : id[0] === 't' ? SB.tri : SB.sum[id.slice(1)] })),
  play({ pick, bet }) {
    const d = sbRoll(), t = d[0] + d[1] + d[2], tri = d[0] === d[1] && d[1] === d[2], ret = bxR2(sbRet(d, pick) * bet);
    return { ret, out: { d, pick }, txt: `開 ${d.join('・')}，${tri ? '圍骰' : `${t} 點${t >= 11 ? '大' : '小'}`}；你押${sbName(pick)}${ret ? '，中了' : '，沒中'}` };
  },
  draw: (g, W, H, now, A) => bxDrawSicbo(g, W, H, now, A)
});
// 第一個場子：灰窯鎮老窯客棧大堂進門右手邊靠南牆一張骰寶桌、桌子東頭一個搖盅的人（傍晚到半夜）。位置避開鎮民固定站的格子、內門前一格，也不跟牆夾出一格寬的走道（town 測試）
boxiSite('hy_inn_sb', {
  n: '老窯客棧', map: 'wild', at: [[100, 18]], games: ['sicbo'], hours: [17, 24], bet: [1, 20], cap: 120, big: 60,
  put: [[100, 18, O.BX_SBT], [101, 18, O.WIDE]],
  npc: { id: 'hy_sbman', n: '搖盅的老蔡', role: '老窯客棧・骰寶桌', job: 'trader', look: { head: 'short', hair: '#3a3028', skin: 1, body: 'tunic', cloth: '#5a4030', pants: '#2a2622' },
    pos: [102, 18], fx: -1, lines: ['「買定離手，開！」', '「大小一賠一，圍骰通殺，規矩寫在桌上。」', '「小賭怡情，輸光了可別賴在這裡。」', '「孩子回家去，這桌不是你玩的。」'] }
});

/* ================= 拉霸（搖錢匣）：骰坊那三台的規則抽成機台；鬼市骰坊照舊由 casino.js 自己結算 ================= */
// 別的場子：一拉 1 兩、輪帶同骰坊；累積獎各場子各算（底 200、每拉 +0.05、每天 +3、上限 600，天天有一點機會被別人開走）。
// 賠率：鬼市那三台照舊（三當康 15、三文鰩 8，回收 84.5–89.5%，沒開累積獎的時候只有八成二）；擺在明處的機台三當康 18、三文鰩 10（回收約 88–90%），場子給 slotPay 可以再改
const SLOT_PAY = Object.assign({}, SL.pay, { dangkang: 18, wenyao: 10 });
const slotPayOf = (sid) => sid === 'gm_dice' ? SL.pay : Object.assign({}, SLOT_PAY, (BX.S[sid] || {}).slotPay);
function slotPot(st) {
  const Q = SL.pot; if (st.pot === undefined) { st.pot = Q.base; st.potD = day(); }
  for (; st.potD < day(); st.potD++) { st.pot = Math.min(Q.cap, st.pot + Q.night); if (rnd() < Q.other) st.pot = Q.base; }
  return st;
}
boxiGame('slot', {
  n: '搖錢匣', verb: '拉', luck: 1, mins: SL.mins, bet: [SL.cost, SL.cost], ms: 1900, cv: [880, 300],
  rule: ['一拉 1 兩，三個輪一個一個停：三帝江、三旋龜、三當康、三文鰩照左邊的賠率，雜三獸退本，有空齒就沒了。', '三飛車開這一台的累積獎（每拉加一點，別人也會開走）。', '純看運氣：玩久了莊家贏一成多。'],
  play({ s, st }) {
    slotPot(st); st.pot = Math.min(SL.pot.cap, bxR2(st.pot + SL.pot.add));
    const r = slotRoll(), ret = SHL_SLOT.pay(r, { pay: slotPayOf(s && s.id) }, st.pot), jp = SHL_SLOT.jack(r); if (jp) st.pot = SL.pot.base;
    return { ret, out: { r, jp }, txt: `${r.map(k => CSTR.sym[k]).join('・')}，${jp ? '三飛車，開了累積獎' : ret ? (r[0] === r[1] && r[1] === r[2] ? fill(CSTR.three, { name: CSTR.sym[r[0]] }) : CSTR.mix) : CSTR.none}` };
  },
  pot: (sid) => sid === 'gm_dice' ? casX().pot : slotPot(bxSt(sid)).pot,
  draw: (g, W, H, now, A) => bxDrawSlot(g, W, H, now, A)
});
boxiSite('gm_dice', {
  n: CASD.name, map: 'guandao', at: DICE.slots, games: ['slot'], cap: 0, big: 0, lic: false,
  why: () => casWhy() || (casNight().sn >= SL.pulls ? CSTR.slotFull : ''),
  own: { slot() { const r = slotPull(); return r && { ret: r.ret, out: r, txt: r.r.map(k => CSTR.sym[k]).join('・') + '，' + (r.jp ? '三飛車，開了累積獎' : r.ret ? '中了' : CSTR.none) }; } }
});
const casPanelSlot = (i) => boxiOpen('gm_dice', 'slot', i);   // 舊的開法（測試、說明頁）：開共用面板
