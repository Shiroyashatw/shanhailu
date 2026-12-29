'use strict';
/* V2-N3 人跟人（第 51 批）：招呼、站著聊兩句、結伴走一段、圍觀鎮上的動靜、讓路不堵門。規則在 docs/specs/batch51/b51_N3.md。
 * 接線：npcActAdd(20, …)；game.js stepTo（遇到人先繞：whmPass）、wander（不停在門口：whmFront）；chatter.js chatTick（一搭一唱先挑正在聊的：whmPair）。
 * 每拍全圖只算一次（whmTick：把閒人擺進格子、只看右邊與下面那格），每個人自己那一次只看記號。
 * 記號都是底線開頭的 e._wh…，不進存檔；誰跟誰合得來、愛不愛聊由代號、世界種子、第幾天算（wr），不擲骰。
 * window.WH_OFF = 1 整支關掉。 */
const WHM = { NOD: 2, NODGAP: 60, TALK: 120, SOLO: 10, FEUD: .08, DOOR: 2, SEE: 10, FAR: 6, MATE: 10, WATCH: [5, 20], WAVE: 180 };
// 愛不愛聊（兩個人平均）；寡言的只點頭
const WHM_WANT = { frank: .9, mild: .8, muddle: .6, hot: .5, alert: .45, timid: .4, stingy: .4, quiet: 0 };
const WHM_HI = { alert: ['早看見你了。', '往哪去？'], muddle: ['哎，是你啊。', '欸，那個……早。'], timid: ['啊……你好。', '忙、忙著呢？'], hot: ['喲，走這麼急！', '讓讓，是我！'],
  frank: ['嘿，來啦！', '改天喝兩杯！'], stingy: ['嗯，忙著呢。', '生意還行？'], mild: ['出門啦？', '慢走啊。'], quiet: ['……嗯。'] };
// 灰窯鎮那幾件裡哪些有熱鬧看（難民、缺藥這種不去圍；野豬歸看見野獸的反應）；外區的（xp_）都算
const WHM_SHOW = ['brawl', 'quack', 'fire'];
const whmOff = () => !!(window.WN_OFF || window.WH_OFF);

/* ---------- 誰跟誰：同一家（床在同一間）、同僚（做事在同一間、都是差役）、鄰居（床挨得近） ---------- */
let WHM_RL = new Map();
const whmKey = (a, b) => (a.def < b.def ? a.def + '>' + b.def : b.def + '>' + a.def);
function whmRel(a, b) {
  const k = whmKey(a, b); let r = WHM_RL.get(k); if (r !== undefined) return r;
  const A = DEF[a.def], B = DEF[b.def], z = (p) => (p ? BIN[K(p[0], p[1])] : -1), ha = z(A.bed), wa = z(A.pos);
  r = ha >= 0 && ha === z(B.bed) ? 'home' : (wa >= 0 && wa === z(B.pos)) || (A.guard && B.guard) ? 'mate' : A.bed && B.bed && Math.abs(A.bed[0] - B.bed[0]) + Math.abs(A.bed[1] - B.bed[1]) <= 10 ? 'near' : '';
  // shortcut: ties.js 只記玩家跟人的仇，鎮民之間的嫌隙用種子定；以後有真的資料改這一行
  if (r !== 'home' && !childIs(a) && !childIs(b) && wr('whmfeud:' + k, 0, 0) < WHM.FEUD) r = 'feud';
  WHM_RL.set(k, r); return r;
}

/* ---------- 門格與門外一格 ---------- */
let WHM_DR = null, WHM_DK = '';
function whmFronts() {
  const k = CUR_MAP + '|' + day(); if (WHM_DK === k) return WHM_DR;
  WHM_DK = k; WHM_DR = new Uint8Array(MW * MH);
  for (let i = 0; i < WHM_DR.length; i++) if (OB[i] === O.DOOR) { WHM_DR[i] = 1; const x = i % MW, y = (i / MW) | 0; for (const [dx, dy] of DIRS) if (inb(x + dx, y + dy) && BIN[K(x + dx, y + dy)] < 0) WHM_DR[K(x + dx, y + dy)] = 1; }
  return WHM_DR;
}
const whmFront = (e, k) => e.k === 'npc' && !whmOff() && !!whmFronts()[k];

/* ---------- 小動作 ---------- */
function whmFace(e, dx, dy) { if (dx) e.fx = dx > 0 ? 1 : -1; const lat = Math.abs(dx) >= Math.abs(dy); e.up = !lat && dy < 0 ? 1 : 0; CA_LAST.set(e, lat); }
// 聊天、圍觀時手上的事先停、臉朝著對方（anim2.js：有得看的人不演做事的動作）
{ const L0 = yaLookAt; yaLookAt = function (e, now) {
  const c = e._whC, w = e._whW, o = c && c.u > S.t && mdist(c.w, e) === 1 ? c.w : w && w.n < 0 && w.u > S.t ? w.s : null;
  return o && e.st === 'n' && !ANIM.has(e.id) && !(HEAD && HEAD.e === e) && !whmOff() ? [o.x - e.x, o.y - e.y] : L0(e, now);
}; }
const whmNear = (e) => !P._away && mdist(e, P) <= WHM.SEE;
const whmFree = (x, y, e) => inb(x, y) && passable(x, y, e) && OB[K(x, y)] !== O.DOOR && OB[K(x, y)] !== O.BED && !entAt(x, y) && !(P.x === x && P.y === y);
const whmGap = (e, a) => Math.abs(e.x - a[1]) + Math.abs(e.y - a[2]);
const whmSleep = (d) => !!d.sleep && inHours(folkHour(d), d.sleep);
const whmBusy = (e) => [e._whC, e._whW, e._whF].some(q => q && q.u > S.t);
// 雨雪大霧颶風（folk_day.js 的那一套）：在戶外的不聊、不圍觀、不結伴，正在做的散掉，去避雨
let WHM_WET = false;
const whmOut = (q) => WHM_WET && BIN[K(q.x, q.y)] < 0;
// 正在反應的人（folk_see.js 的 e._rx）不拉來聊
const whmRx = (e) => !!e._rx && e._rx.until > S.t;
const whmShop = (d) => !!d.shop && isOpen(d.shop);
// 現在該在哪；閒著＝已經在那裡
const whmAt = (e, d) => (e._whA = anchorOf(d, folkHour(d)));
const whmIdle = (e, d) => { if (whmSleep(d)) return false; const a = whmAt(e, d); return whmGap(e, a) <= a[3]; };

/* ---------- 遇到人（game.js stepTo）：他正往別處走就等一拍讓他先過；不然繞開，前面兩三格接得回原來的路、最多多走兩步才算。回 false＝照舊換位 ---------- */
function whmPass(e, o) {
  if (whmOff()) return false;
  const p = e._path, n = p.length, nk = p[n - 1], q = o._path;
  if (q && q.length && q[q.length - 1] !== K(e.x, e.y)) { if (!(S.t - e._whB <= 6)) e._whB = S.t; if (S.t - e._whB < 4) return true; }
  // 兩個人要站同一格：先到的站著，後到的站旁邊，不輪流擠
  if (n === 1 && o._pt === nk && !(q && q.length)) return true;
  for (let j = 2; j <= 4 && j <= n; j++) {
    const t = p[n - j], tx = t % MW, ty = (t / MW) | 0; if (entAt(tx, ty) || (P.x === tx && P.y === ty)) continue;
    // 旁邊站著的人全當牆（findPath 的 _vis 先標成「這一次已走過」，同 live_fix.js ljStep）
    for (const q of S.ents) if (!q.dead && q !== e && Math.abs(q.x - e.x) + Math.abs(q.y - e.y) <= 6) _vis[K(q.x, q.y)] = _stamp + 1;
    _vis[K(P.x, P.y)] = _stamp + 1;
    const r = findPath(e, e.x, e.y, tx, ty, 60); if (!r || !r.length || r.length > j + 2) continue;
    e._path = p.slice(0, n - j).concat(r); const k = e._path.pop(); e._wait = 0; e._pw = 0; moveEnt(e, k % MW, (k / MW) | 0); return true;
  }
  return false;
}

/* ---------- 碰面 ---------- */
let WHM_PR = new Map();   // 每一對今天點過幾次頭：{ d, n, t }
function whmMeet(a, b) {
  const da = DEF[a.def], db = DEF[b.def], dx = b.x - a.x, dy = b.y - a.y, k = whmKey(a, b), rel = whmRel(a, b), ka = childIs(a), kb = childIs(b);
  a._whN = b._whN = S.t + WHM.SOLO;
  let q = WHM_PR.get(k); if (!q || q.d !== day()) WHM_PR.set(k, q = { d: day(), n: 0, t: -1e9 });
  const ia = whmIdle(a, da), ib = whmIdle(b, db);
  if (rel === 'feud') { if (q.n < WHM.NOD && S.t - q.t >= WHM.NODGAP) { q.n++; q.t = S.t; whmFace(a, -dx, -dy); whmFace(b, dx, dy); if (ia) a._whP = S.t; if (ib) b._whP = S.t; } return; }
  if (ia && ib && ka === kb && !(a._whCt > S.t) && !(b._whCt > S.t)) {
    const ta = folkTemper(da), tb = folkTemper(db), ha = folkHobby(da), hb = folkHobby(db);
    if (ha === 'loner' || hb === 'loner') {   // 孤僻的往旁邊挪一步，挪得開就不打招呼
      const e = ha === 'loner' ? a : b, o = e === a ? b : a, A = e._whA;
      const s = A[3] > 0 && DIRS.map(([x, y]) => [e.x + x, e.y + y]).find(([x, y]) => Math.abs(x - o.x) + Math.abs(y - o.y) > 1 && Math.abs(x - A[1]) + Math.abs(y - A[2]) <= A[3] && whmFree(x, y, e) && !whmFronts()[K(x, y)]);
      if (s) { moveEnt(e, s[0], s[1]); e._whP = S.t; return; }
    } else if (ta !== 'quiet' && tb !== 'quiet') {
      const p = (WHM_WANT[ta] + WHM_WANT[tb]) / 2 * (rel ? 1.2 : .8) + (ha === 'crowd' ? .15 : 0) + (hb === 'crowd' ? .15 : 0);
      if (wr('whmc:' + k, day(), (S.t % 1440) / 120 | 0) < p) {
        // w 不列舉：兩人互指會繞成一圈，直接 JSON.stringify(S) 的地方（測試）就丟錯
        const u = S.t + 6 + 2 * Math.floor(wr('whmn:' + k, day(), 1) * 5), cw = (w) => Object.defineProperty({ u }, 'w', { value: w }); a._whC = cw(b); b._whC = cw(a); a._whCt = b._whCt = S.t + WHM.TALK;
        for (const e of [a, b]) { e._path = null; e._whn = e._whn && e._whn.d === day() ? { d: day(), n: e._whn.n + 1 } : { d: day(), n: 1 }; }
        whmDots(a, b, 0); return;
      }
    }
  }
  if (q.n >= WHM.NOD || S.t - q.t < WHM.NODGAP) return;
  // 點個頭：兩人停這一拍轉過來；熟人才出聲（你在旁邊、沒有別的話在說）
  q.n++; q.t = S.t; a._whP = b._whP = S.t; whmFace(a, dx, dy); whmFace(b, -dx, -dy);
  if (!whmNear(a)) return;
  yaPut(a, 'greet', dx, dy); yaPut(b, 'greet', -dx, -dy);
  if (!rel) return; yaEmote(b, 'note');
  if (window.CHAT_OFF || ka || a._whSay > S.t || SAYS.length || HEAD || PANEL || !chatOk(a, performance.now())) return;
  const L = WHM_HI[folkTemper(da)], l = chQuote(L[Math.floor(wr('whmh:' + a.def, day(), S.t / 120 | 0) * L.length)]); if (chBusy(l)) return;
  a._whSay = S.t + WHM.TALK; CH_LAST.set(a, performance.now()); chSay(a, l);
}
function whmDots(a, b, i) { const e = i % 2 ? b : a; if (whmNear(e) && !SAYS.some(s => s.at === a || s.at === b)) UI.emote(e, '…'); }
// 還在聊：面對面站著；對方走開、被叫走、到點就散
function whmTalk(e, d) {
  const c = e._whC, w = c.w;
  if (c.u <= S.t || w.dead || w.st !== 'n' || !w._whC || w._whC.w !== e || mdist(e, w) !== 1 || whmSleep(d)) { e._whC = null; e._whN = S.t + WHM.SOLO; return false; }
  whmFace(e, w.x - e.x, w.y - e.y); if (e.def < w.def && (c.u - S.t) % 6 === 0) whmDots(e, w, (c.u - S.t) / 6); return true;
}
// 給 chatter.js：你旁邊正在聊的那一對
const whmPair = (cand) => { if (whmOff()) return null; const a = cand.find(e => e._whC && e._whC.u > S.t && cand.includes(e._whC.w)); return a ? [a, a._whC.w] : null; };

/* ---------- 結伴：要出門的人找附近同一家、同僚、這一小時內也要去那邊的，他跟在後面走 ---------- */
function whmSeek(e, d) {
  const a = e._whA, h = folkHour(d); if (WHM_WET || d.guard || childIs(e) || (e._whFd || 0) === day()) return;
  for (const c of WHM_L) {
    if (c === e || mdist(c, e) > WHM.FAR || whmBusy(c) || (c._whFd || 0) === day() || childIs(c)) continue;
    const r = whmRel(e, c), dc = DEF[c.def]; if ((r !== 'home' && r !== 'mate') || dc.guard || whmShop(dc) || whmSleep(dc)) continue;
    const b = [folkHour(dc), (folkHour(dc) + 1) % 24].map(q => anchorOf(dc, q)).find(b => Math.abs(b[1] - a[1]) + Math.abs(b[2] - a[2]) <= WHM.MATE && whmGap(c, b) > b[3] + WHM.FAR); if (!b) continue;
    c._whF = { w: e, u: S.t + 60 }; c._whFd = e._whFd = day(); c._path = null; return;
  }
}
function whmFollow(e, d) {
  const f = e._whF, w = f.w, a = w._whA;
  if (f.u <= S.t || w.dead || w.st !== 'n' || !a || whmGap(w, a) <= a[3] + 1 || mdist(e, w) > 8 || whmSleep(d)) { e._whF = null; e._path = null; return false; }
  if (mdist(e, w) > 1) { const k = w._whx0; if (k !== undefined && k !== K(e.x, e.y)) stepTo(e, k % MW, (k / MW) | 0); else stepTo(e, w.x, w.y); }
  return true;
}

/* ---------- 圍觀 ---------- */
let WHM_SC = [], WHM_SN = {}, WHM_ST = -1;   // 現在的熱鬧、每一波去了幾個、上次看是幾點
function whmScenes() {
  const out = [], T = (k, t0, cast, o) => { const c = cast[0], away = c && !inTown(c.x, c.y);
    // 鎮外的不看，除了鎮上自己的事剛好出在關門外（渡陰的車隊堵關）：大人走出去看，孩子不去
    if (c && (!away || (o && o.gate))) out.push(Object.assign({ k, t0, x: c.x, y: c.y, cast, r: 2, away }, o)); };
  for (const ev of (S.stir && S.stir.ev) || []) {
    if (stMap(ev) !== mapId() || !(STIR[ev.id].xp || WHM_SHOW.includes(ev.id))) continue;
    T(ev.key, ev.t0, S.ents.filter(e => e.sev === ev.key && !e.dead && !e.hid && !['leave', 'crowd'].includes(e.sr)).concat((Array.isArray(STIR[ev.id].obj) ? STIR[ev.id].obj : []).map(([x, y]) => ({ x, y }))), { fight: ev.id === 'brawl', gate: STIR[ev.id].xp });
  }
  const d0 = day() * 1440, f = tnFight(), b = tnBouts(), id = flHere();
  T('tale', d0, S.ents.filter(e => e.k === 'npc' && !e.dead && !e.sev && /說書|賣藝|雜耍/.test(DEF[e.def].role)));
  // 圈裡比武（你下場的、別人在比的）：站在圈外
  if (f && f.on) T('duel', f.t0, [{ x: f.ring[0], y: f.ring[1] }], { fight: 1, r: 4 }); else if (b.length) T('duel', d0, b, { fight: 1, r: 4 });
  // 當地的節：FLX.crowd 那幾個本來就會聚過去（fest_local.js），沒有的才從這裡去
  if (id && !FLX[id].crowd) T('fl_' + id, d0, S.ents.filter(e => e.k === 'npc' && !e.dead && DEF[e.def].flF === id));
  return out;
}
function whmGather() {
  if (WHM_ST > S.t || S.t - WHM_ST >= WHM.SOLO) {
    WHM_ST = S.t; WHM_SC = whmScenes();
    // 打架旁邊的孩子回家去（child.js 會走）
    for (const s of WHM_SC) if (s.fight) for (const e of S.ents) if (childIs(e) && !e.dead && !e.follow && mdist(e, s) <= 8) e.kidHome = S.t + 60;
  }
  // 一拍只派一個人（找路最多一個）；站著做事的（作息半徑 0）不離崗
  // 大鎮的人住得散：肯走多遠照鎮的大小（長＋寬的三分之一），至少 WATCH[1]
  const R = (MAPS[mapId()].town || {}).rect || (mapId() === 'wild' ? TOWN : [0, 0, 0, 0]), far = Math.max(WHM.WATCH[1], Math.floor((R[2] - R[0] + R[3] - R[1]) / 3));
  for (const s of WHM_SC) {
    if (whmOut(s)) continue;
    const id = s.k + '|' + Math.floor((S.t - s.t0) / WHM.WAVE), h = strH(id), n = WHM_SN[id] || 0;
    if (n >= 3 + h % 3 || S.t < (s.no || 0) || WHM_L.filter(e => e._whW && e._whW.s.k === s.k).length >= 5) continue;
    let best = null, bs = -1;
    for (const e of WHM_L) {
      const d = DEF[e.def], q = mdist(e, s); if (q < WHM.WATCH[0] || q > far || whmBusy(e) || whmRx(e) || e._whWk === id || !e._whA || !e._whA[3] || d.guard || d.shop || d.pwV || folkHobby(d) === 'loner' || ((s.fight || s.away) && childIs(e)) || (s.fight && folkTemper(d) === 'timid') || whmSleep(d) || stirAnchor(d)) continue;
      const v = (folkHobby(d) === 'crowd' ? 2 : 0) + (d.lively ? 1 : 0) + wr('whmw:' + d.id, day(), h % 9973); if (v > bs) { bs = v; best = e; }
    }
    const at = best && whmSpot(best, s); if (!at) { s.no = S.t + WHM.SOLO; continue; }
    WHM_SN[id] = n + 1; best._whWk = id; best._path = null; best._whW = { x: at[0], y: at[1], s, u: S.t + 90, n: 0, m: 20 + 2 * Math.floor(wr('whmm:' + best.def, day(), h % 9973) * 11) }; return;
  }
}
// 站外圈：離場子裡的人兩格以上、看得到、不佔門口、同一間屋裡外
function whmSpot(e, s) {
  const F = whmFronts(), z = BIN[K(s.x, s.y)], used = WHM_L.filter(o => o._whW).map(o => o._whW); let best = null, bs = 1e9;
  for (let y = s.y - s.r - 3; y <= s.y + s.r + 3; y++) for (let x = s.x - s.r - 3; x <= s.x + s.r + 3; x++) {
    const q = Math.hypot(x - s.x, y - s.y); if (q < s.r || q > s.r + 2.3 || !whmFree(x, y, e) || OB[K(x, y)] || F[K(x, y)] || BIN[K(x, y)] !== z || s.cast.some(c => mdist(c, { x, y }) < 2) || used.some(u => u.x === x && u.y === y) || !los(x, y, s.x, s.y)) continue;
    const v = mdist(e, { x, y }) + (used.some(u => mdist(u, { x, y }) <= 1) ? 4 : 0); if (v < bs) { bs = v; best = [x, y]; }
  }
  return best;
}
function whmWatch(e, d) {
  const w = e._whW;
  if (w.u <= S.t || whmSleep(d) || !WHM_SC.some(s => s.k === w.s.k)) { e._whW = null; e._path = null; return false; }
  if (e.x !== w.x || e.y !== w.y) { if (!stepTo(e, w.x, w.y) && ++w.n > 8) { e._whW = null; e._path = null; return false; } return true; }
  if (w.n >= 0) { w.n = -1; w.u = S.t + w.m; }
  whmFace(e, w.s.x - e.x, w.s.y - e.y); if (whmNear(e) && S.t % 10 === 0) yaEmote(e, w.s.fight ? 'bang' : 'note'); return true;
}

/* ---------- 不堵門 ---------- */
// 走得到、最近、不在門口的一格（四步內）；圈子裡的優先
function whmAside(e, a) {
  const F = whmFronts(), seen = new Set([K(e.x, e.y)]), Q = [[e.x, e.y, 0]]; let alt = null;
  for (let i = 0; i < Q.length; i++) for (const [dx, dy] of DIRS) {
    const x = Q[i][0] + dx, y = Q[i][1] + dy, k = K(x, y); if (!inb(x, y) || seen.has(k) || Q[i][2] > 3 || !passable(x, y, e) || OB[k] === O.BED) continue; seen.add(k); Q.push([x, y, Q[i][2] + 1]);
    if (F[k] || entAt(x, y) || (P.x === x && P.y === y)) continue;
    if (Math.abs(x - a[1]) + Math.abs(y - a[2]) <= a[3]) return [x, y]; alt = alt || [x, y];
  }
  return alt;
}
function whmUnblock(e, d) {
  if (whmSleep(d)) return; const a = whmAt(e, d); if (whmGap(e, a) > a[3]) return;
  const s = whmAside(e, a); if (!s) return; const inr = Math.abs(s[0] - a[1]) + Math.abs(s[1] - a[2]) <= a[3];
  // 圈子外的只挪照作息站的；節慶、事件指定的位置不動
  if (!inr && !d.sched.includes(a)) return;
  e._whS = { x: s[0], y: s[1], a, u: inr ? S.t + 8 : 0, n: 0 }; e._path = null;
}
// 站到挪開的那一格；作息點就在門口的，這一段作息都站這裡
function whmHold(e, d) {
  const s = e._whS;
  if ((s.u && s.u <= S.t) || whmSleep(d) || (!s.u && whmAt(e, d) !== s.a)) { e._whS = null; e._path = null; return false; }
  if (e.x !== s.x || e.y !== s.y) { if (!stepTo(e, s.x, s.y) && ++s.n > 5) { e._whS = null; return false; } return true; }
  if (s.u) { e._whS = null; return false; } return true;
}

/* ---------- 讓你先過：你正朝窄道、門口的閒人走 ---------- */
let WHM_PX = -1;
function whmYield() {
  const k0 = WHM_PX, k = K(P.x, P.y), f = P.face; WHM_PX = k; if (k0 === k || !f || P.stance || HEAD || PANEL || P._away) return;
  for (let i = 1; i <= 3; i++) {
    const x = P.x + f[0] * i, y = P.y + f[1] * i; if (!inb(x, y) || !(passable(x, y) || OB[K(x, y)] === O.DOOR)) return;
    const e = whmGet(K(x, y)); if (!e) continue;
    const d = DEF[e.def], nar = !passable(x + f[1], y + f[0]) && !passable(x - f[1], y - f[0]); if (!(nar || whmFronts()[K(x, y)]) || d.guard || whmShop(d) || e._whY > S.t || !whmIdle(e, d) || !e._whA[3]) return;
    const s = [[f[1], f[0]], [-f[1], -f[0]], f].map(([a, b]) => [x + a, y + b]).find(([a, b]) => whmFree(a, b, e)); if (!s) return;
    e._whC = null; if (s[0] === x + f[0] && s[1] === y + f[1]) e._whY = 0; else e._whY = S.t + 10;
    moveEnt(e, s[0], s[1]); e._path = null; e._whP = S.t + 2; return;
  }
}

/* ---------- 每拍一次 ---------- */
const WHM_G = new Uint32Array(MW * MH);
let WHM_L = [], WHM_N = 0, WHM_T = -1, WHM_M = '';
const whmGet = (k) => { const v = WHM_G[k]; return v > WHM_N * 256 ? WHM_L[v - WHM_N * 256 - 1] : null; };
function whmTick() {
  if (WHM_T === S.t && WHM_M === CUR_MAP) return; WHM_T = S.t;
  if (WHM_M !== CUR_MAP) { WHM_M = CUR_MAP; WHM_RL = new Map(); WHM_PR = new Map(); WHM_SC = []; WHM_SN = {}; WHM_ST = -1; }
  WHM_N++; WHM_L = []; WHM_WET = !window.WF_OFF && wfdWet(); const F = whmFronts(), B = WHM_N * 256, ani = [];
  for (const e of S.ents) {
    if (e.k === 'ani') { if (!e.dead) ani.push(e); continue; }
    if (e.k !== 'npc' || e.dead || e.st !== 'n' || e.follow || e.down || e.rf || e.xam || e.twk || e.sev || e.hurt >= day() || WHM_L.length > 250) continue; const d = DEF[e.def]; if (!d || d.stir || d.road || d.twd || !d.sched || !d.sched.length) continue;
    const k = K(e.x, e.y); WHM_L.push(e); WHM_G[k] = B + WHM_L.length;
    // 時間往回跳過（記號比現在能設的還晚）：整組丟掉，不然會一直站著等
    if (e._whP > S.t + 2 || e._whQ > S.t + 20) for (const q in e) if (q.startsWith('_wh')) delete e[q];
    if (WHM_WET && (e._whC || e._whW || e._whF) && (whmOut(e) || (e._whW && whmOut(e._whW.s)))) { e._whC = e._whW = e._whF = null; e._path = null; }
    if (e._whx !== k) { e._whx0 = e._whx; e._whx = k; e._whD = 0; } else if (F[k] && ++e._whD >= WHM.DOOR && !e._whS && !whmBusy(e)) { e._whD = -3; whmUnblock(e, d); }
  }
  whmYield();
  for (const a of WHM_L) {
    if (a._whN > S.t || whmBusy(a) || a._whP >= S.t || whmRx(a) || whmOut(a)) continue;
    for (const o of [1, MW]) { const b = whmGet(a._whx + o); if (b && !(b._whN > S.t) && !whmBusy(b) && !(b._whP >= S.t) && !whmRx(b) && !whmOut(b)) { whmMeet(a, b); break; } }
  }
  // 經過貓狗停一拍，一天一次
  for (const c of S.pw ? ani.concat(S.pw.list) : ani) {
    if (c.k === 'ani' && !/cat|dog/.test(DEF[c.def].spr || '')) continue;
    for (const [dx, dy] of DIRS) { const e = inb(c.x + dx, c.y + dy) && whmGet(K(c.x + dx, c.y + dy)); if (!e || e._whPet === day() || whmBusy(e) || whmRx(e) || whmOut(e)) continue; const d = DEF[e.def]; if (folkHobby(d) !== 'crowd' && folkTemper(d) !== 'mild') continue; e._whPet = day(); e._whP = S.t; whmFace(e, -dx, -dy); }
  }
  whmGather();
}

// 登記與讓路每拍都要跑：放在最前面，不讓「看見與反應」先接走那個人就漏掉。剛讓開的人這一拍不再動（_whP 只有讓路時比現在晚）
npcActAdd(5, function whmFirst(e) { if (window.WH_OFF || P._away) return false; whmTick(); return e._whP > S.t; });
npcActAdd(20, function whmAct(e, d) {
  if (window.WH_OFF || P._away) return false;
  if (e.st !== 'n' || e._whx === undefined) return false;
  if (e._whW) return whmWatch(e, d);
  if (e._whC) return whmTalk(e, d);
  if (e._whF) return whmFollow(e, d);
  if (e._whP >= S.t) return true;
  if (e._whS && whmHold(e, d)) return true;
  // 每 20 分鐘看一次要不要出門，要就找個伴
  if (!(e._whQ > S.t)) {
    e._whQ = S.t + (e._whQ === undefined ? 2 + 2 * (strH(e.def) % 10) : 20);
    if (!whmSleep(d)) { const a = whmAt(e, d), go = whmGap(e, a) > a[3] + WHM.FAR; if (go && !e._whGo && !e.rf && !e.xam && !e.twk && !e.sev && !d.twd) whmSeek(e, d); e._whGo = go; }
  }
  return false;
});
