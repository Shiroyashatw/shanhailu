'use strict';
/* V2-N4 孩子與動物（docs/specs/batch51/b51_N4.md）。登記在 folk_act.js：npcActAdd(40, wikKid)、npcActAdd(40, wikAni, 1)；流浪貓狗包 pet.js 的 pwWander。
 * 孩子：下午湊在一塊空地玩（追、繞圈、蹲著看）；下雨下雪、天黑、野獸、打架、亮兵器一律走 e.kidHome 回家（這條最先）；看見寵物或少見的坐騎跟幾步。
 * 動物：日夜、天氣、對人、對怪、對彼此；性子照代號（懶、黏人、怕生）。只會自己跑開、躲、叫。
 * 全圖的事（怪、打架的人、天氣、玩家的樣子）每拍只算一次（wikNow）；整張圖的地形每張圖掃一次（wikMap）。
 * 狀態全放底線開頭的欄位（serialize 不存）；亂數用 pwRnd（不吃 Math.random）。開關 window.WI_OFF＝1 全關。
 * 字首用 wik：wi、WI 是 skx_wi.js 的。 */
const WIKN = {
  // 孩子：怪、打架、亮兵器或惡名在幾格內回家；事情過了再待幾分鐘
  MON: 8, FIGHT: 11, ARM: 8, SAFE: 60,
  // 天黑、下午玩、幾點起各玩各的
  DARK: [19, 6], PLAY: [14, 17], SOLO: 16,
  // 離家最遠＝作息半徑＋這麼多格
  ROAM: 8,
  // 好奇：幾格內看見、最多跟幾格
  LOOK: 4, FOLLOW: 6,
  // 動物：怪幾格內跑開；跑開後躲幾分鐘
  AMON: 6, HIDE: 30,
  // 夜裡趴著的時段（貓夜裡出來走）
  REST: { hen: [18, 5], dog: [21, 5], cow: [20, 5] }
};
const WIK = { s: null, t: -1, ob: null, px: -1, py: -1, pt: 0, q: -1, bark: 0, mon: [], fit: [], ani: [], kid: [] };
const wikOff = () => window.WI_OFF || window.WN_OFF;

/* ---------- 每拍一次：怪、打架的人、孩子、動物、天氣、玩家 ---------- */
function wikNow() {
  const W = WIK; if (W.t === S.t && W.s === S && W.ob === OB) return W;
  if (W.s !== S || W.ob !== OB) { W.M = W.spot = W.it = null; W.itT = 0; W.px = -1; W.bark = 0; }
  W.s = S; W.t = S.t; W.ob = OB; W.h = hour(); W.meat = undefined;
  if (W.px !== P.x || W.py !== P.y || W.pt > S.t) { W.px = P.x; W.py = P.y; W.pt = S.t; }
  W.wx = outdoors() ? SHL_TIME.weatherHere(S.t) : 'clear'; W.wet = /rain|downpour|snow|blizzard/.test(W.wx);
  W.dark = W.h >= WIKN.DARK[0] || W.h < WIKN.DARK[1];
  W.foul = !P._away && (P.wanted > 0 || /bad|xiong/.test(kTier(P.karma)));
  W.mon.length = W.fit.length = W.ani.length = W.kid.length = 0;
  for (const e of S.ents) {
    if (e.dead || e.down) continue;
    if (e.k === 'mon') { if (!FOE[e.mon].prey) W.mon.push(e); }
    else if (e.k === 'ani') { if (e.def === 'stir_boar') W.mon.push(e); else if (!e.follow && !e.s3Tag) W.ani.push(e); }
    else if (wikIsKid(e)) { if (e.st === 'n' && DEF[e.def].bed) W.kid.push(e); }
    else if (e.st === 'h' || e.st === 'f' || e.sr === 'brawl') W.fit.push(e);
  }
  if (S.pw) { const m = mapId(); for (const e of S.pw.list) if (e.ps === 'stray' && e.m === m) W.ani.push(e); }
  return W;
}
const wikIsKid = (e) => (e._wk === undefined ? (e._wk = childIs(e)) : e._wk);
const wikD = (e, x, y) => Math.abs(e.x - x) + Math.abs(e.y - y);
// 最近的一隻怪：鎮裡的、盯上人的、看得見的才算（牆外頭逛的不算）
function wikMonNear(e, r) { let b = null, bd = r + 1; for (const m of WIK.mon) { const d = mdist(e, m); if (d < bd && (m.aw || inTown(m.x, m.y) || los(e.x, e.y, m.x, m.y))) { bd = d; b = m; } } return b; }
const wikIn = (e) => BIN[K(e.x, e.y)] >= 0;
const wikSee = (e, r) => !P._away && mdist(e, P) <= r && wikIn(e) === wikIn(P) && los(e.x, e.y, P.x, P.y);
// 頭上的小圖示：同一種隔 mins 分鐘；離玩家遠的不冒
function wikEm(e, t, mins) { const L = e._wem || (e._wem = {}); if (P._away || L[t] > S.t || mdist(e, P) > 16) return; L[t] = S.t + (mins || 120); UI.emote(e, t); }
const wikFace = (e, o) => { if (o.x !== e.x) e.fx = o.x > e.x ? 1 : -1; };

/* ---------- 整張圖掃一次：屋邊的格子、孩子不去的地方、魚攤 ---------- */
// 鎮裡；村子（圖上沒有鎮的框）不分，靠離家的距離管
const wikTown = (x, y) => !MAPS[mapId()].town || inTown(x, y);
function wikMap() {
  if (WIK.M && WIK.M.ob === OB) return WIK.M;
  const M = WIK.M = { ob: OB, sh: [], no: new Uint8Array(MW * MH), fish: [] }, bad = new Set(), fish = new Set();
  for (const k in ODEF) { const n = ODEF[k].n || ''; if (/賭|骰|酒|牌桌|番攤|鬥雞|押注/.test(n)) bad.add(+k); if (/魚攤|魚架|掛魚|掛凍魚/.test(n)) fish.add(+k); }
  const ban = (x0, y0) => { for (let y = y0 - 5; y <= y0 + 5; y++) for (let x = x0 - 5; x <= x0 + 5; x++) if (inb(x, y)) M.no[K(x, y)] = 1; };
  for (const b of BLD) if (/酒|賭|骰|鬥/.test(b.n) && b.doors && BIN[K(b.doors[0] ? b.doors[0][0] : 0, b.doors[0] ? b.doors[0][1] : 0)] === BLD.indexOf(b)) for (const [x, y, o] of b.doors) if (!o.inner) ban(x, y);
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
    const k = K(x, y), o = OB[k]; if (o && bad.has(o)) ban(x, y); if (o && fish.has(o)) M.fish.push([x, y]);
    // 屋簷下、屋子的影子裡：南牆根的空格，門口不算
    if (!o && BIN[k] < 0 && BIN[k - MW] >= 0 && isWallObj(OB[k - MW]) && OB[k - MW] !== O.DOOR && OB[k - MW - 1] !== O.DOOR && OB[k - MW + 1] !== O.DOOR && wikTown(x, y) && passable(x, y)) M.sh.push([x, y]);
  }
  return M;
}

/* ---------- 走 ---------- */
const wikKidCell = (e, x, y) => inb(x, y) && wikTown(x, y) && BIN[K(x, y)] < 0 && passable(x, y, e) && OB[K(x, y)] !== O.DOOR && !wikMap().no[K(x, y)];
// 被鎮民換位換進（換出）屋子的動物：認門回家，不然會一直關在別人屋裡
const wikLost = (e) => { if (e.pw || e.k !== 'ani') return false; const p = DEF[e.def].pos; return BIN[K(e.x, e.y)] !== BIN[K(p[0], p[1])]; };
function wikFree(e, x, y) {
  if (!inb(x, y) || OB[K(x, y)] === O.BED) return false;
  if (wikLost(e)) return passable(x, y, e) && !entAt(x, y) && !(P.x === x && P.y === y);
  if (OB[K(x, y)] === O.DOOR) return false;
  if (e.pw) return wikTown(x, y) && BIN[K(x, y)] < 0 && pwFree(x, y, e);
  if (entAt(x, y) || (P.x === x && P.y === y)) return false;
  return e.k === 'npc' ? passable(x, y, e) && (wikIn(e) || wikKidCell(e, x, y)) : passable(x, y, e) && BIN[K(x, y)] === BIN[K(e.x, e.y)];
}
const wikMv = (e, x, y) => (e.pw ? pwMove(e, x, y) : moveEnt(e, x, y));
// 往分數最低的那一格走一步；lim＝那一格可不可以去；沒有比站著好的就不動
function wikStep(e, score, lim) {
  let b = null, bs = score(e.x, e.y);
  for (const [dx, dy] of DIRS) { const x = e.x + dx, y = e.y + dy; if (!wikFree(e, x, y) || (lim && !lim(x, y))) continue; const s = score(x, y) - pwRnd() * .4; if (s < bs) { bs = s; b = [x, y]; } }
  if (!b) return false; wikMv(e, b[0], b[1]); return true;
}
const wikTo = (e, o, lim) => wikStep(e, (x, y) => Math.abs(x - o.x) + Math.abs(y - o.y), lim);
const wikAway = (e, o, lim) => wikStep(e, (x, y) => -Math.abs(x - o.x) - Math.abs(y - o.y), lim);
function wikStray(e, cx, cy, r) { const [dx, dy] = DIRS[Math.floor(pwRnd() * 4)], x = e.x + dx, y = e.y + dy, d = Math.abs(x - cx) + Math.abs(y - cy); if ((d <= r || d < wikD(e, cx, cy)) && wikFree(e, x, y)) wikMv(e, x, y); }
// 找路每拍全圖一次（排隊）；找不到的一小時不再試。鎮民用 stepTo（借過、換位），動物自己走
function wikGo(e, x, y) {
  if (e.x === x && e.y === y) return true;
  const k = K(x, y), npc = e.k === 'npc', path = npc ? '_path' : '_wp', tk = npc ? '_pt' : '_wt';
  if (!(e[path] && e[path].length && e[tk] === k)) {
    if (WIK.q === S.t || (e._wno === k && e._wnoT > S.t)) return false;
    // 上回被擋住：近旁的都當牆（_vis 先標成「下一次找路已走過」，同 live_fix.js ljStep）。只避那一格的話，兩隻並排睡的雞能讓狗在中間來回一整夜
    if (!npc && e._wav) for (const q of S.ents.concat(S.pw ? S.pw.list : [])) if (q !== e && !q.dead && mdist(q, e) <= 6 && K(q.x, q.y) !== k && inb(q.x, q.y) && (!q.pw || q.m === mapId())) _vis[K(q.x, q.y)] = _stamp + 1;
    WIK.q = S.t; e[path] = findPath(e, e.x, e.y, x, y, MW * MH); e._wav = 0; e[tk] = k;
    // 動物不開門、不出鎮：路上有這種格子就當作沒有路，六小時內不再試；流浪的把家改認在這裡
    if (!npc && e._wp && !wikLost(e) && e._wp.some(q => OB[q] === O.DOOR || (e.pw ? BIN[q] >= 0 || !wikTown(q % MW, (q / MW) | 0) : BIN[q] !== BIN[K(e.x, e.y)]))) { e._wp = null; }
    if (!e[path] || !e[path].length) {
      e._wno = k; e._wnoT = S.t + (npc ? 60 : 360); if (e._whm && e._whm[0] === x && e._whm[1] === y) e._whm = [e.x, e.y, 8, mapId()]; return false;
    }
  }
  if (npc) { stepTo(e, x, y); return false; }
  const nk = e._wp[e._wp.length - 1], nx = nk % MW, ny = (nk / MW) | 0;
  if (Math.abs(nx - e.x) + Math.abs(ny - e.y) !== 1) { e._wp = null; return false; }
  // 有人站著不走：下次繞開那一格，連著不行就隔久一點再試
  if (wikFree(e, nx, ny)) { wikMv(e, nx, ny); e._wp.pop(); e._ww = 0; if (!e._wp.length) e._wnc = 0; } else if ((e._ww = (e._ww || 0) + 1) > 3) { e._wp = null; e._ww = 0; e._wav = nk; e._wno = k; e._wnc = Math.min(6, (e._wnc || 0) + 1); e._wnoT = S.t + 20 * e._wnc; }
  return false;
}

/* ---------- 孩子 ---------- */
// 性子：膽小的貼著家門、膽大的跑得遠、愛熱鬧的去看說書賣藝
function wikTrait(d) {
  const t = folkTemper(d); if (t === 'timid' || t === 'quiet') return 'timid'; if (folkHobby(d) === 'crowd') return 'crowd';
  return /hot|frank|alert/.test(t) ? 'bold' : ['bold', 'crowd', 'plain'][strH('kid:' + d.id) % 3];
}
// 離家最遠幾格：作息最遠的那一點＋它的半徑＋WIKN.ROAM
const wikReach = (d) => Math.max(...d.sched.map(s => Math.abs(s[1] - d.bed[0]) + Math.abs(s[2] - d.bed[1]) + s[3])) + WIKN.ROAM;
const wikNear = (e, d) => { const r = e._wr || (e._wr = wikReach(d)); return (x, y) => Math.abs(x - d.bed[0]) + Math.abs(y - d.bed[1]) <= r; };
// 該回家的事：近旁的怪、打架的人、亮兵器或惡名的玩家
function wikScare(e) {
  // 躲回家的要等事情離得更遠才算過去
  const more = e._wsafe > S.t ? 6 : 0, m = WIK.mon.length ? wikMonNear(e, WIKN.MON + more) : null; if (m) return m;
  for (const f of WIK.fit) if (mdist(e, f) <= WIKN.FIGHT + more) return f;
  return (P.stance || WIK.foul) && mdist(e, P) <= WIKN.ARM && wikSee(e, WIKN.ARM) ? P : null;
}
function wikKid(e, d) {
  if (!wikIsKid(e) || wikOff() || e.st === 's') return false;
  const W = wikNow(), sc = wikScare(e); e._sq = 0;
  // 市集上逛的（沒有家）：走遠一點
  if (!d.bed) { if (!sc || !e.xam) return false; wikAway(e, sc); return true; }
  if (sc) { if (!(e._wsafe > S.t)) wikEm(e, '！', 60); e._wsafe = S.t + WIKN.SAFE; }
  if (W.wet || W.dark || e._wsafe > S.t) {
    const [bx, by] = d.bed, o = entAt(bx, by), far = wikD(e, bx, by);
    // 到家：待著；該睡了照平常睡
    if (!far || (far <= 2 && o && o !== e)) return !(d.sleep && inHours(folkHour(d), d.sleep));
    // 就在身邊：先跑開幾步；擋在路上的不來回躲，照樣往家跑
    if (!sc) e._wbo = 0; else if (mdist(e, sc) <= 2 && (e._wbo = (e._wbo || 0) + 1) <= 4 && wikAway(e, sc)) return true;
    e.kidHome = S.t + 4; e._bed = K(bx, by); if (!wikGo(e, bx, by) && sc && !(e._path && e._path.length)) wikAway(e, sc);
    return true;
  }
  if (wikCurious(e, d)) return true;
  if (W.h < WIKN.PLAY[0] || W.h >= WIKN.PLAY[1] || festAnchor(d) || stirAnchor(d)) return false;
  const slot = Math.floor((S.t / 2 + strH(e.id) % 5) / 5);
  if (e._wsl !== slot) { e._wsl = slot; e._wpl = wikPlan(e, d); }
  return e._wpl ? wikPlay(e, d, e._wpl) : false;
}
// 好奇：帶著寵物、騎著少見的坐騎經過，跟著看幾步。不出鎮、不進屋、一天一次
const wikShow = () => (mountRiding() && !/^(horse|donkey|mule|yema)$/.test(S.mount.k || 'horse')) || (typeof pwCur === 'function' && !!pwCur() && pwCur().m === mapId() && !pwCur().wait);
function wikCurious(e, d) {
  let c = e._wcu;
  if (!c || c.d !== day()) { if (P._away || mdist(e, P) > WIKN.LOOK || wikIn(e) || wikIn(P) || !wikShow() || !los(e.x, e.y, P.x, P.y)) return false; c = e._wcu = { d: day(), n: 0, t: S.t + 24, x: e.x, y: e.y }; wikEm(e, '！', 60); }
  if (c.n >= WIKN.FOLLOW || S.t >= c.t || P._away || wikIn(P) || mdist(e, P) > 9) { c.t = 0; return false; }
  const near = wikNear(e, d);
  if (mdist(e, P) > 2 && wikTo(e, P, (x, y) => Math.abs(x - c.x) + Math.abs(y - c.y) <= WIKN.FOLLOW && near(x, y) && wikKidCell(e, x, y))) c.n++;
  else wikFace(e, P);
  return true;
}
// 一起玩的空地（一張圖一天算一次）：每個孩子都離家不太遠、離平常待的地方近、旁邊空
function wikSpot() {
  const W = WIK; if (W.spot && W.spot.d === day()) return W.spot; W.spot = { d: day(), at: null };
  const ks = S.ents.filter(e => !e.dead && wikIsKid(e) && DEF[e.def].bed && e.st !== 'h').map(e => ({ d: DEF[e.def], r: wikReach(DEF[e.def]) - 5 })); if (ks.length < 2) return W.spot;
  const no = wikMap().no, sd = (wseed() + day()) % 9973; let bs = 1e9;
  // 隔一格看一格就夠
  for (let y = 2; y < MH - 2; y += 2) for (let x = 2; x < MW - 2; x += 2) {
    if (OB[K(x, y)] || !wikTown(x, y) || BIN[K(x, y)] >= 0 || no[K(x, y)]) continue; let s = h2(x, y, sd) * 2;
    for (const { d, r } of ks) { if (Math.abs(x - d.bed[0]) + Math.abs(y - d.bed[1]) > r) { s = 1e9; break; } let m = 999; for (const q of d.sched) m = Math.min(m, Math.abs(q[1] - x) + Math.abs(q[2] - y)); s += m; }
    if (s >= bs) continue; let n = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (BIN[K(x + i, y + j)] < 0 && passable(x + i, y + j)) n++;
    s += (25 - n) * 1.5; if (n >= 19 && s < bs) { bs = s; W.spot.at = [x, y]; }
  }
  return W.spot;
}
// 家門外那一格
function wikDoor(e, d) {
  if (e._wdo) return e._wdo; const b = BLD[BIN[K(d.bed[0], d.bed[1])]];
  for (const [x, y, o] of (b && b.doors) || []) if (!o.inner) for (const [dx, dy] of DIRS) if (wikKidCell(e, x + dx, y + dy)) return (e._wdo = [x + dx, y + dy]);
  return (e._wdo = d.pos);
}
function wikPlan(e, d) {
  const W = WIK, near = wikNear(e, d), tr = wikTrait(d), ok = (x, y) => near(x, y) && wikKidCell(e, x, y);
  if (W.h < WIKN.SOLO) { const s = wikSpot().at; if (s && !(e._wno === K(s[0], s[1]) && e._wnoT > S.t)) return { m: 'all', x: s[0], y: s[1], r: tr === 'timid' ? 3 : 4 }; }
  const v = wr('kid:' + d.id, day() * 48 + Math.floor(S.t / 30) % 48, 0), [x, y] = wikDoor(e, d);
  if (tr === 'crowd') { const a = S.ents.find(o => !o.dead && o.k === 'npc' && o.st === 'n' && /說書|賣藝|雜耍|猴戲|唱戲|糖人/.test((DEF[o.def].role || '') + DEF[o.def].n) && ok(o.x, o.y + 2)); if (a) return { m: 'see', o: a, x: a.x, y: a.y + 2, r: 1 }; }
  if (tr !== 'timid' && v < .6) { const a = W.ani.filter(o => ok(o.x, o.y) && !o._wz).sort((p, q) => mdist(e, p) - mdist(e, q))[0]; if (a) return { m: 'ani', o: a, x: a.x, y: a.y, r: 3 }; }
  if (tr === 'bold') { const s = d.sched[Math.floor(v * 97) % d.sched.length]; if (ok(s[1], s[2])) return { m: 'run', x: s[1], y: s[2], r: s[3] + 5 }; }
  return { m: 'door', x, y, r: 2 };
}
function wikPlay(e, d, p) {
  const near = wikNear(e, d), ring = (x, y) => near(x, y) && Math.abs(x - p.x) + Math.abs(y - p.y) <= p.r;
  // 跟在貓狗後面跑
  if (p.m === 'ani') {
    if (p.o.dead || !near(p.o.x, p.o.y)) { e._wpl = null; return true; }
    if (mdist(e, p.o) > 10) { wikGo(e, p.x, p.y); return true; }
    if (mdist(e, p.o) > 1) wikTo(e, p.o, near); else { wikFace(e, p.o); wikEm(e, '♪'); } return true;
  }
  if (wikD(e, p.x, p.y) > p.r) { wikGo(e, p.x, p.y); return true; }
  if (p.m === 'see') { wikFace(e, p.o); return true; }
  if (p.m !== 'all') { if (pwRnd() < (p.m === 'run' ? .9 : .35)) wikStray(e, p.x, p.y, p.r); return true; }
  const ks = WIK.kid.filter(k => k._wpl && k._wpl.m === 'all' && wikD(k, p.x, p.y) <= 6), i = ks.indexOf(e); if (ks.length < 2 || i < 0) { if (pwRnd() < .3) wikStray(e, p.x, p.y, 2); return true; }
  const g = Math.floor(wr('game:' + mapId(), Math.floor(S.t / 20), 0) * 3);
  // 蹲著看地上的東西
  if (g === 2) {
    const [x, y] = [[p.x - 1, p.y], [p.x + 1, p.y], [p.x, p.y + 1]][i % 3];
    if ((e.x === x && e.y === y) || (!wikTo(e, { x, y }, near) && wikD(e, x, y) <= 2)) { e._sq = 1; wikFace(e, p); if (!i) wikEm(e, '？'); } return true;
  }
  // 繞圈跑：五乘五的外圈十六格
  if (g === 1) {
    const n = (S.t / 2 + Math.round(i * 16 / ks.length)) % 16, s = n >> 2, q = n % 4 - 2, [x, y] = [[q, -2], [2, q], [-q, 2], [-2, -q]][s];
    wikTo(e, { x: p.x + x, y: p.y + y }, near); return true;
  }
  // 你追我跑：追到了換人追，被追到的先數三拍
  let it = ks.find(k => k === WIK.it); if (!it) it = WIK.it = ks[Math.floor(S.t / 20) % ks.length];
  if (it !== e) { if (!wikAway(e, it, ring)) wikStray(e, p.x, p.y, p.r); return true; }
  if (WIK.itT > S.t) return true;
  const o = ks.filter(k => k !== e).sort((a, b) => mdist(e, a) - mdist(e, b))[0];
  if (mdist(e, o) === 1) { WIK.it = o; WIK.itT = S.t + 6; wikEm(o, '♪'); }
  // 中間站著人，直直追不過去：先往旁邊挪，不然兩個都站著
  else if (!wikTo(e, o, near)) wikStray(e, p.x, p.y, p.r); return true;
}
npcActAdd(40, wikKid);
// 回家那一段要排在所有人前面：別項的反應、招呼、插曲、族的習慣（pri 5–30）不能把該回家的孩子留在外頭
npcActAdd(4, function wikKidFirst(e, d) { if (!wikIsKid(e) || wikOff() || e.st === 's' || !d.bed) return false; const W = wikNow(), sc = wikScare(e); if (!(W.wet || W.dark || e._wsafe > S.t || sc)) return false;
  const x = e.x, y = e.y, r = wikKid(e, d); if (r && sc && e.x === x && e.y === y && wikD(e, d.bed[0], d.bed[1]) > 0) wikAway(e, sc);   // 回家的路被堵住也不站在事情旁邊：先跑開
  return r; });
// 蹲著：矮三像素（腳收起來）
{ const D0 = drawEnt; drawEnt = function (e, p, now) {
  if (!e || !e._sq || wikOff()) return D0.apply(this, arguments);
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy); R(vg, 'rgba(20,16,30,.28)', sx + 3, sy + 13, 10, 2);
  vg.save(); vg.beginPath(); vg.rect(sx - 16, sy - 40, 48, 54); vg.clip(); try { return D0.call(this, e, [p[0], p[1] + 3 / 16, p[2]], now); } finally { vg.restore(); }
}; }

/* ---------- 動物 ---------- */
const wikKind = (e) => { const s = e.pw ? e.kind : DEF[e.def].spr || ''; return /cat/.test(s) ? 'cat' : /dog/.test(s) ? 'dog' : /hen|duck/.test(s) ? 'hen' : 'cow'; };
// 懶的、黏人的、怕生的
const wikNat = (e) => ['lazy', 'cling', 'shy'][strH('ani:' + e.id) % 3];
// 常餵牠的
const wikKnown = (e, cat) => (e.pw ? e.fd.length >= (cat ? 1 : 2) : e.aff >= 20);
// 自己的地方：鎮上的照 pos；流浪的照代號認一處牆根
function wikHome(e) {
  if (!e.pw) { const d = DEF[e.def]; return [d.pos[0], d.pos[1], d.rad]; }
  if (!e._whm || e._whm[3] !== mapId()) { const L = wikMap().sh, p = L.length ? L[strH(e.id + mapId()) % L.length] : [e.x, e.y]; e._whm = [p[0], p[1], 8, mapId()]; }
  return e._whm;
}
// 最近的屋邊（躲怪的要離怪 7 格以上）；一小時找一次，雞不走遠
function wikShel(e, m, hen) {
  if (wikIn(e)) return [e.x, e.y];
  if (e._wsh && e._wshT > S.t && !(m && wikD(m, e._wsh[0], e._wsh[1]) < 7) && ((e.x === e._wsh[0] && e.y === e._wsh[1]) || wikFree(e, e._wsh[0], e._wsh[1]))) return e._wsh;
  const h = wikHome(e); let b = null, bd = 25;
  for (const c of wikMap().sh) { const d = wikD(e, c[0], c[1]); if (d >= bd || (hen && Math.abs(c[0] - h[0]) + Math.abs(c[1] - h[1]) > h[2] + 10) || (m && wikD(m, c[0], c[1]) < 7) || (d && !wikFree(e, c[0], c[1]))) continue; bd = d; b = c; }
  e._wshT = S.t + 60; return (e._wsh = b || [h[0], h[1]]);
}
// 走過去趴下
function wikLie(e, x, y) {
  // 位子有人站著、被擋住：就地趴
  if (wikD(e, x, y) <= 3 && !(e.x === x && e.y === y) && (!wikFree(e, x, y) || (e._wno === K(x, y) && e._wnoT > S.t))) x = e.x, y = e.y;
  if (wikGo(e, x, y)) { e._wz = 1; if (e.pw) e._slT = performance.now(); } return true;
}
const wikDir = (e, m) => COMPASS[(Math.round(Math.atan2(m.y - e.y, m.x - e.x) / (Math.PI / 4)) + 8) % 8];
// 6 格內有怪：狗先朝那邊叫一聲，然後跑開、躲到屋邊
function wikFlee(e, kind) {
  const m = WIK.mon.length ? wikMonNear(e, WIKN.AMON) : null; if (!m) return false;
  e._whide = S.t + WIKN.HIDE; e._wm = m;
  if (kind === 'dog' && !(e._wbk > S.t)) {
    e._wbk = S.t + 120; wikFace(e, m); wikEm(e, '汪汪！', 60);
    if (!P._away && mdist(e, P) <= 16 && S.t >= WIK.bark) { WIK.bark = S.t + 60; log(`${eName(e)}朝${wikDir(e, m)}邊叫個不停。`, 'bad'); }
    return true;
  }
  wikAway(e, m); return true;
}
function wikMeat() { if (WIK.meat === undefined) WIK.meat = P.inv.some(i => pwEats('cat', i.id)); return WIK.meat; }
// 對人（跟上來的狗：你走遠幾格還追一段）
function wikToP(e, kind, nat) {
  const r = mdist(e, P), go = kind === 'dog' && e._wfo > 0; if (P._away || r > (go ? 10 : 5) || !(go || wikSee(e, 5))) return false;
  const still = S.t - WIK.pt >= 6;
  if (kind === 'hen') return r <= 2 && WIK.pt === S.t && wikAway(e, P);
  if (kind === 'cat') {
    if (r > 2 || still || wikKnown(e, 1) || e._wcf > S.t || wikMeat()) return false;
    if ((e._wcn = (e._wcn || 0) + 1) >= (nat === 'shy' ? 5 : 3)) { e._wcn = 0; e._wcf = S.t + 20; } return wikAway(e, P);
  }
  if (kind !== 'dog') return false;
  // 認得你：一天迎上來一次
  if (wikKnown(e)) {
    if (e._whi !== day()) { e._whi = day(); e._wfo = 5; wikEm(e, '♥', 600); }
  // 低吼：盯著你不動
  } else if (WIK.foul) {
    if (r <= 4 && !(e._wgr > S.t)) { e._wgr = S.t + 120; e._wgh = S.t + 8; wikEm(e, '！'); }
    if (e._wgh > S.t) { wikFace(e, P); return true; } return false;
  } else if (r <= 4 && !(e._wmt > S.t) && wikMeat()) { e._wmt = S.t + 180; e._wfo = nat === 'cling' ? 8 : 5; wikEm(e, '？'); }
  if (!(e._wfo > 0)) return false;
  if (r > 1) { e._wfo--; wikTo(e, P); } else { wikFace(e, P); if (still) e._wfo = 0; } return true;
}
// 對彼此：雞躲追來的狗；狗一個鐘頭最多追一次、兩步就停；兩隻狗碰面繞一圈
function wikMate(e, kind) {
  if (kind === 'hen') { const o = WIK.ani.find(o => o._wrun && o._wrun.n > 0 && mdist(o, e) <= 3); return !!o && wikAway(e, o); }
  if (kind !== 'dog') return false;
  if (e._wring) { const g = e._wring, n = g.i % 8; if (S.t >= g.t) { e._wring = null; return false; } g.i++; const [x, y] = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]][n]; wikTo(e, { x: g.x + x, y: g.y + y }); return true; }
  if (e._wrun && e._wrun.n > 0) { e._wrun.n--; wikTo(e, e._wrun.o); return true; }
  const b = Math.floor(S.t / 60);
  for (const o of WIK.ani) {
    if (o === e || mdist(e, o) > 4) continue; const k = wikKind(o);
    if (k === 'hen' && e._wcb !== b) { e._wcb = b; if (wr('chase:' + e.id, b, 0) < .4) { e._wrun = { o, n: 2 }; return true; } }
    if (k === 'dog' && mdist(e, o) <= 2 && !(e._wmeet > S.t) && !(o._wmeet > S.t) && !o._wz) {
      const x = (e.x + o.x) >> 1, y = (e.y + o.y) >> 1; [e, o].forEach((q, i) => { q._wmeet = S.t + 240; q._wring = { x, y, t: S.t + 18, i: i * 4 }; }); wikEm(e, '…'); return true;
    }
  }
  return false;
}
// 接下來十分鐘在哪、做什麼：{ x, y, r, m }，m 'lie' 趴著、'watch' 蹲著看
function wikAim(e, kind, nat) {
  const [x, y, r] = wikHome(e), W = WIK, v = wr('ani:' + e.id, day() * 12 + (W.h >> 1), 0), nap = (nat === 'lazy' ? .5 : .2) + (kind === 'cat' && !W.dark ? .2 : 0), at = { x, y, r, m: '' };
  if (kind === 'hen' || kind === 'cow') return at;
  // 夜裡走遠一點：灰窯那隻住處東邊是一條一格寬的巷，圈子剛好切在巷裡，有人站在巷口牠就整夜困在三格裡
  if (kind === 'cat' && W.dark) { at.r = r + 9; return at; }
  if (v < nap) return Object.assign(at, { m: 'lie' });
  if (v < nap + .3 && !wikIn(e)) {
    if (kind === 'cat') {
      const bird = typeof AT !== 'undefined' && AT.map === mapId() ? AT.flocks.filter(f => !f.fly).map(f => [Math.floor(f.x / 16), Math.floor(f.y / 16)]) : [];
      const o = wikMap().fish.concat(bird, W.ani.filter(o => wikKind(o) === 'hen').map(o => [o.x, o.y])).filter(c => wikD(e, c[0], c[1]) <= 16).sort((a, b) => wikD(e, a[0], a[1]) - wikD(e, b[0], b[1]))[0];
      if (o) return { x: o[0], y: o[1], r: 3, m: 'watch' };
    } else { const L = W.ani.filter(o => o !== e && wikKind(o) !== 'cat' && !wikIn(o) && wikD(o, x, y) <= (e.pw ? 14 : 34)); if (L.length) { const o = L[Math.floor(v * 991) % L.length]; return { x: o.x, y: o.y, r: 4, m: '' }; } }
  }
  return at;
}
function wikBeast(e) {
  const W = wikNow(), kind = wikKind(e), nat = wikNat(e); e._wz = 0; if (e.pw) e._slT = 0; W.rush = 0;
  if (HEAD && HEAD.e === e) return true;
  if (wikFlee(e, kind)) { W.rush = 1; return true; }
  if (e._whide > S.t && !wikLost(e)) {
    const c = wikShel(e, e._wm), k = e._wp && e._wp.length && e._wt === K(c[0], c[1]) ? e._wp[e._wp.length - 1] : -1; W.rush = 1;
    // 去屋邊的路要經過怪旁邊：先站著等
    if (k < 0 || e._wm.dead || wikD(e._wm, k % MW, (k / MW) | 0) > WIKN.AMON) wikGo(e, c[0], c[1]); return true;
  }
  if (wikLost(e)) { const h = wikHome(e); wikGo(e, h[0], h[1]); return true; }
  if (wikToP(e, kind, nat)) return true;
  const rest = WIKN.REST[kind] && inHours(W.h, WIKN.REST[kind]), [hx, hy] = wikHome(e);
  if (W.wet) { const c = wikShel(e, null, kind === 'hen'); if (rest || kind === 'dog') return wikLie(e, c[0], c[1]); wikGo(e, c[0], c[1]); return true; }
  if (rest) return wikLie(e, hx, hy);
  // 大太陽：趴在影子裡
  if (kind === 'dog' && W.wx === 'clear') { const s = SHL_TIME.seasonOf(S.t); if (s !== 3 && inHours(W.h, s === 1 ? [11, 16] : [12, 14])) { const c = wikShel(e); return wikLie(e, c[0], c[1]); } }
  if (wikMate(e, kind)) return true;
  const slot = Math.floor((S.t / 2 + strH(e.id) % 5) / 5); if (e._wsl !== slot || !e._wpl) { e._wsl = slot; e._wpl = wikAim(e, kind, nat); }
  const p = e._wpl, far = wikD(e, p.x, p.y);
  if (p.m === 'lie') return wikLie(e, p.x, p.y);
  if (far > p.r + 1) { if (!wikGo(e, p.x, p.y) && e._wno === K(p.x, p.y)) wikStep(e, (x, y) => Math.abs(x - p.x) + Math.abs(y - p.y)); return true; }
  if (p.m === 'watch') { wikFace(e, p); return true; }
  if (nat === 'cling' && kind !== 'hen' && kind !== 'cow' && !W.foul && mdist(e, P) > 2 && wikSee(e, 6) && pwRnd() < .3) { wikTo(e, P, (x, y) => Math.abs(x - p.x) + Math.abs(y - p.y) <= p.r + 2); return true; }
  if (pwRnd() < (e.pw || (kind === 'cat' && W.dark) ? .5 : nat === 'lazy' ? .15 : .3)) {
    // 夜裡的貓撞到牆就再換兩次方向，不然在死巷底會窩一整夜
    const x = e.x, y = e.y; for (let i = kind === 'cat' && W.dark ? 3 : 1; i-- && e.x === x && e.y === y;) wikStray(e, p.x, p.y, p.r);
  } return true;
}
function wikAni(e, d) { if (wikOff() || d.stir || e.sev || e.s3Tag) { e._wz = 0; return false; } return wikBeast(e); }
npcActAdd(40, wikAni, 1);
// 放牲的牛羊（season3.js 自己管走動）：只加「怪近了就跑開」
{ const T0 = stirTurn; stirTurn = function (e) {
  if (e.k === 'ani' && e.seAt && !e.follow && e.st === 'n' && !wikOff()) { wikNow(); if (wikFlee(e, 'cow')) return true; }
  return T0.apply(this, arguments);
}; }
// 流浪的三拍才輪到一次：逃的時候一次走兩格；人就在旁邊的照舊站著（餵得到）
{ const W0 = pwWander; pwWander = function (e) {
  if (e.ps !== 'stray' || wikOff()) { e._wz = 0; return W0.apply(this, arguments); }
  if (HEAD && HEAD.e === e) return; wikNow(); if (mdist(e, P) <= 1 && !wikMonNear(e, WIKN.AMON)) return;
  const x = e.x, y = e.y; wikBeast(e); if (WIK.rush) { wikBeast(e); if (wikD(e, x, y) === 2) UI.anim(e, x, y); }
}; }
// 趴著的樣子（art_beast2.js 的睡姿）；e.st 不動，免得對牠講話變成「叫醒」
{ const C0 = cbPoseOf; cbPoseOf = function (e, look, D, now) { if (e._wz && !window.WKL_STILL && !CB_GRAZE[look.spr]) { const a = ANIM.get(e.id); if (!a || a.type !== 'move') return 'z0'; } return C0.apply(this, arguments); }; }
