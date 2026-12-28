/* 一天的差異（第 51 批 N1）：各人的鐘點、今天的插曲、避雨。全部由「代號＋世界種子＋日子」算，不存檔、讀檔重來一樣。
 * 接法：換掉 folkHour（folk_act.js）；anchorOf 最外面包一層。過節、鎮上的動靜、比武、開收市這些「另外安排」的錨點不是作息表裡的那幾列，原樣放行。
 * 一天從 03:00 算起（那時候大家都睡著，換日的抖動看不出來）。關掉：window.WF_OFF = 1（或 WN_OFF）。 */
const WFD = {
  OFF: 40, JIT: 10, SHOP: [420, 1200], KEEP: 40,
  TEMPER: { alert: 25, frank: -25, muddle: -25 },
  // 插曲：[代號, 一天裡哪幾段（分鐘）, 平常的份量]。lunch 午飯、home 回家吃、well 打水、pray 上香、visit 串門、market 買菜、wash 河邊洗衣、sun 曬太陽（夏天乘涼）、drink 收工喝一杯
  DO: [['lunch', [[660, 780]], 3], ['home', [[660, 780]], 1], ['well', [[300, 540], [900, 1020]], 2], ['pray', [[300, 600], [960, 1200]], 1], ['visit', [[540, 690], [840, 1290]], 2],
    ['market', [[450, 660], [840, 1020]], 2], ['wash', [[450, 660]], 1], ['sun', [[600, 960]], 1.2], ['drink', [[1020, 1290]], 2]],
  HOBBY: { pious: { pray: 6 }, food: { lunch: 3, drink: 2, market: 2 }, crowd: { market: 3, drink: 3, visit: 2, lunch: 2, home: 0 }, loner: { visit: 0, market: 0, drink: 0, lunch: .3, home: 3, wash: 2 }, plain: {} },
  TEMP: { stingy: { lunch: 0, drink: 0, home: 3 }, mild: { visit: 3 }, quiet: { visit: .5 } },
  WALK: 36, FAR: 22,   // 插曲最多走幾步、避雨最遠幾格（直線）
  WET: /^(rain|downpour|blizzard|heavyfog|snow)$/
};
const wfdOffAll = () => !!(window.WF_OFF || window.WN_OFF);
const wfdDay = () => Math.floor((S.t - 180) / 1440) + 1;

/* ---------- 誰照這一套：0 都不套（差役、更夫、賭桌與賽場的主持、為了某件事才在的人——他們沒有床也沒有睡覺的時段）、1 只有鐘點與避雨（孩子、開整天的客棧）、2 全部、3 只避雨（路人） ---------- */
const WFD_CLS = new WeakMap();
function wfdCls(d) {
  let c = WFD_CLS.get(d); if (c !== undefined) return c;
  const shift = d.sleep && d.sleep[0] >= 3 && d.sleep[0] < 15 && !wfdStall(d);   // 白天睡的（守夜、巡夜）
  c = !d.sched || !d.pos || d.guard || d.xam || d.xamw || d.scw || d.stir || d.road || d.coach || d.fence || d.ped || d.rl || d.rf || d.camp || d.tower || d.tyTemp || d.flF !== undefined || LN_TEMP.test(d.id) || /^(yh|jh|rd|rl)_|^tw_p/.test(d.id) || shift ? 0
    : d.twd ? 3 : !d.bed && !d.sleep && (d.shop || d.fx || !wfdStall(d)) ? 0 : d.inn || d.job === 'kid' || (d.look && d.look.kid) ? 1 : 2;
  WFD_CLS.set(d, c); return c;
}
// 守著攤子、櫃台的人：有店的，加上招牌寫明是攤主、師傅、大夫的
function wfdStall(d) { return !!d.shop || /攤|掌櫃|老闆|師傅|大夫|郎中/.test(d.role || ''); }
const WFD_H = new WeakMap();   // 人 → 店的營業時段（資料是死的，只查一次）
// 這一刻要不要顧店：照店的營業時段；沒寫時段的當 07–20，白天睡的夜市攤是睡醒兩小時後到半夜
function wfdOpen(d, t) {
  if (d.inn) return true;
  let h = WFD_H.get(d); if (h === undefined) WFD_H.set(d, h = SHL_TIME.hoursOf(SHL_DATA.BUILDINGS[d.shop]) || null); if (h) return SHL_TIME.inHours(h, t);
  const m = ((t % 1440) + 1440) % 1440, s = d.sleep && d.sleep[0] >= 2 && d.sleep[0] < 15 ? [d.sleep[1] * 60 + 120, 1440] : WFD.SHOP;
  return m >= s[0] && m < s[1];
}

/* ---------- 一、各人的鐘點 ---------- */
const WFD_P = new WeakMap();   // 人 → { 哪一天, 種子, off 早（正）晚（負）幾分, stall, plan }
function wfdRec(d) {
  let r = WFD_P.get(d); if (r && r.now === S.t && r.seed === S.seed && r.m === CUR_MAP) return r;   // 同一拍問第二次
  const D = wfdDay();
  if (r && r.D === D && r.seed === S.seed && r.m === CUR_MAP) { r.now = S.t; return r; }
  const k = 'hr:' + d.id, tp = folkTemper(d);
  r = { D, seed: S.seed, now: S.t, m: CUR_MAP, stall: wfdStall(d), plan: null, t: -1, h: 0 };
  r.off = Math.round((wr(k, 0, 0) * 2 - 1) * WFD.OFF + (WFD.TEMPER[tp] || 0) + (wr(k, D, 1) * 2 - 1) * WFD.JIT * (tp === 'muddle' ? 2 : 1));
  WFD_P.set(d, r); return r;
}
// 這個人在 t 這一刻的早晚：顧店的人開店時段照世界的鐘點，開店前只會早、打烊後只會晚
function wfdShift(d, r, t) {
  if (!r.stall) return r.off;
  if (wfdOpen(d, t)) return 0;
  const o = Math.min(WFD.KEEP, Math.abs(r.off)); return wfdOpen(d, t + 150) ? o : -o;
}
folkHour = function (d) {
  if (wfdOffAll()) return hour(); const c = wfdCls(d); if (c !== 1 && c !== 2) return hour();
  const r = wfdRec(d); if (r.t !== S.t) { r.t = S.t; r.h = Math.floor((S.t + wfdShift(d, r, S.t)) / 60) % 24; }
  return r.h;
};
const wfdSched = (d, h) => { let a = d.sched[d.sched.length - 1]; for (const s of d.sched) if (s[0] <= h) a = s; else break; return a; };

/* ---------- 二、地點：每張圖進來時掃一次 ---------- */
let WFD_M = null;
function wfdPlaces() {
  if (WFD_M && WFD_M.m === CUR_MAP && WFD_M.s === S) return WFD_M;
  const M = WFD_M = { m: CUR_MAP, s: S, t: S.t, pass: null, from: new Map(), inn: [], dry: [], well: [], pray: [], market: [], wash: [], sun: [], shade: [], eave: [] }, q = { k: 'npc', def: Object.keys(DEF).find(i => wfdCls(DEF[i]) === 2) };   // 拿一個普通鎮民去問走不走得過（家門那層要看 def）
  const T = MAPS[mapId()].town, near = new Uint8Array(MW * MH), door = new Uint8Array(MW * MH), pass = new Uint8Array(MW * MH);
  for (let k = 0; k < MW * MH; k++) {
    pass[k] = passable(k % MW, (k / MW) | 0, q) || OB[k] === O.ZB_GATE ? 1 : 0;   // 鎮北城門夜裡關、白天開：當作開的，什麼時候掃都一樣
    if (OB[k] === O.DOOR) for (const [dx, dy] of DIRS) if (inb(k % MW + dx, ((k / MW) | 0) + dy)) door[k + dx + dy * MW] = 1;
    // 沒有鎮的框的村子：離屋子四格內算村裡
    if (!T && BIN[k] >= 0) { const x = k % MW, y = (k / MW) | 0; for (let j = Math.max(0, y - 4); j <= Math.min(MH - 1, y + 4); j++) near.fill(1, j * MW + Math.max(0, x - 4), j * MW + Math.min(MW - 1, x + 4) + 1); }
  }
  // 走得到的地方：從住著人的那一片灌出去（城外、鎖著的後巷不算）
  const R = Object.values(DEF).filter(d => (d.map || 'wild') === mapId() && wfdCls(d) === 2 && (!T || inTown(d.pos[0], d.pos[1])) && pass[K(d.pos[0], d.pos[1])]); let reach = null, n = 0; const done = [];
  M.folk = R.slice().sort((a, b) => (a.id < b.id ? -1 : 1));
  for (const d of M.folk) { const k = K(d.pos[0], d.pos[1]); if (n > R.length / 2) break; if (done.some(r => r[k])) continue; const r = wfdFlood(d.pos[0], d.pos[1], pass), c = R.filter(o => r[K(o.pos[0], o.pos[1])]).length; done.push(r); if (c > n) { n = c; reach = r; } }
  M.reach = reach; M.pass = pass; if (!reach) return M;
  const fr = T && T.market ? new Set(T.market.slots.flatMap(([x, y]) => [-1, 0, 1].flatMap(j => [K(x, y + j), K(x + 1, y + j)]))) : new Set();
  const taken = new Set(R.map(d => K(d.pos[0], d.pos[1])));   // 櫃台後面、人家做事的那一格不去站
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
    const k = y * MW + x; if (!reach[k] || OB[k] || door[k] || fr.has(k) || taken.has(k) || !(T ? inTown(x, y) : near[k])) continue;
    const z = BIN[k], nb = DIRS.map(([dx, dy]) => K(x + dx, y + dy)), nm = nb.map(i => (OB[i] && ODEF[OB[i]] ? ODEF[OB[i]].n || '' : '')), c = [x, y];
    if (z >= 0) {
      const b = BLD[z], inn = b && (AT_SHOPB(b) || /茶/.test(b.n || ''));
      if (inn && (ZN[k] === z || ZN[k] === undefined)) { if (nb.some(i => YA_SEATS.has(OB[i]))) c.seat = 1; M.inn.push(c); }
      if (inn || (b && !b.house && (SHOPS[b.id] || /廟|祠|殿/.test(b.n || '')))) M.dry.push(c);
      if (nm.some(s => /香案|神像|神龕|香爐|祭壇|祝火/.test(s))) M.pray.push(c);
      continue;
    }
    if (GR[k] === G.FIELD || GR[k] === G.BRIDGE || GR[k] === G.SHALLOW) continue;
    let open = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) open += pass[k + i + j * MW];
    if (open < 6) continue;   // 窄巷不站人
    if (nm.some(s => /井$/.test(s) && !/枯|乾/.test(s))) M.well.push(c);
    if (nm.some(s => /香案|神像|神龕|香爐|祭壇/.test(s))) M.pray.push(c);
    if (nb.some(i => GR[i] === G.WATER)) M.wash.push(c);
    if (nb.some(i => YA_SEATS.has(OB[i]))) M.sun.push(c);
    if (nm.some(s => /樹$|^柳|垂柳/.test(s) && !/枯/.test(s))) M.shade.push(c);
    if (nb.some(i => BIN[i] >= 0 && isWallObj(OB[i]))) M.eave.push(c);
  }
  if (M.inn.some(c => c.seat)) { const s = M.inn.filter(c => c.seat); if (s.length >= 4) M.inn = s; }   // 有凳子的優先
  if (T && T.market) M.market = T.market.spots.filter(([x, y]) => reach[K(x, y)] && !OB[K(x, y)]);
  return M;
}
// 從一格灌出去：每格離那裡走幾步（起點記 1，走不到是 0）
function wfdFlood(x, y, pass) {
  const r = new Uint16Array(MW * MH), Q = new Int32Array(MW * MH); let n = 1; Q[0] = K(x, y); r[Q[0]] = 1;
  for (let i = 0; i < n; i++) { const c = Q[i], cx = c % MW, v = r[c] + 1; for (const [dx, dy] of DIRS) { const nx = cx + dx, k = c + dx + dy * MW; if (nx >= 0 && nx < MW && k >= 0 && k < MW * MH && pass[k] && !r[k]) { r[k] = v; Q[n++] = k; } } }
  return r;
}
// 同一個作息點只灌一次（換圖就丟掉）
function wfdFrom(M, x, y) { const k = K(x, y); let F = M.from.get(k); if (!F) M.from.set(k, F = wfdFlood(x, y, M.pass)); return F; }
const wfdDist = (c, a) => Math.abs(c[0] - a[0]) + Math.abs(c[1] - a[1]);
// 清單裡走過去近的十個挑一個（F：從他那裡灌出來的步數；u：0–1 的雜湊）；超過 WALK 步的不去
function wfdNear(L, F, u, n) { const f = (c) => F[K(c[0], c[1])], N = L.filter(c => f(c) && f(c) <= WFD.WALK).sort((p, q) => f(p) - f(q) || p[1] - q[1] || p[0] - q[0]).slice(0, n || 10); return N.length ? N[Math.floor(u * N.length)] : null; }
// 自己屋裡、床邊站得住的一格
function wfdHome(d) {
  const b = d.bed || d.pos, z = BIN[K(b[0], b[1])]; if (!(z >= 0)) return null;
  for (let r = 1; r <= 2; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = b[0] + dx, y = b[1] + dy, k = K(x, y); if (inb(x, y) && BIN[k] === z && !OB[k] && passable(x, y)) return [x, y]; }
  return null;
}
function wfdSpot(M, kind, d, a, F, u) {
  if (kind === 'home') { const h = BIN[K(a[0], a[1])] >= 0 ? null : wfdHome(d); return h && wfdNear([h], F, 0); }
  if (kind === 'lunch' || kind === 'drink') return wfdNear(M.inn, F, u);
  if (kind === 'sun') return wfdNear((SHL_TIME.seasonOf(S.t) === 1 ? M.shade : M.sun).concat(M.eave), F, u, 14);
  if (kind !== 'visit') return wfdNear(M[kind], F, u);
  const L = M.folk.filter(o => { const n = F[K(o.pos[0], o.pos[1])]; return o !== d && n > 5 && n <= WFD.WALK - 5; }); if (!L.length) return null;
  const t = L[Math.floor(u * L.length)], o = t.pos, z = BIN[K(o[0], o[1])];
  // 店裡進得去；人家裡只到門前的牆邊
  if (!(z >= 0 && wfdStall(t))) return M.eave.concat(M.sun).filter(c => F[K(c[0], c[1])]).sort((p, q) => wfdDist(p, o) - wfdDist(q, o))[0] || null;
  for (let r = 2; r <= 3; r++) for (const [dx, dy] of DIRS) { const x = o[0] + dx * r, y = o[1] + dy * r; if (inb(x, y) && BIN[K(x, y)] === z && !OB[K(x, y)] && F[K(x, y)] && !DIRS.some(([i, j]) => OB[K(x + i, y + j)] === O.DOOR)) return [x, y]; }
  return null;
}

/* ---------- 三、今天的插曲：每人每天抽 1–2 件 ---------- */
function wfdPlan(d, r) {
  if (r.plan) return r.plan; const M = wfdPlaces(); if (M.t !== S.t && !wfdGo(1)) return [];   // 剛進圖全部排好；換日的一拍排一個人
  const P0 = r.plan = []; if (!M.reach || !M.reach[K(d.pos[0], d.pos[1])]) return P0;
  const D = r.D, key = 'do:' + d.id, hb = folkHobby(d), H = WFD.HOBBY[hb] || {}, T = WFD.TEMP[folkTemper(d)] || {}, day0 = (D - 1) * 1440, still = d.sched.length === 1 || r.stall;
  let want = still ? 2 : hb === 'loner' ? 1 : 1 + (wr(key, D, 0) < .5), wt = WFD.DO.map(([k, , w]) => w * (H[k] === undefined ? 1 : H[k]) * (T[k] === undefined ? 1 : T[k]));
  const hAt = (t) => Math.floor((t + wfdShift(d, r, t)) / 60) % 24;
  // 這十分鐘有沒有空：醒著、不用顧店、不是開市收市（shichen.js 掌櫃到門口）、沒排別的事
  const free = (t) => !(r.stall && !d.inn && (t % 1440 > 340 && t % 1440 < 390 || t % 1440 > 1240 && t % 1440 < 1265)) && !(d.sleep && inHours(hAt(t), d.sleep)) && !(r.stall && wfdOpen(d, t)) && !P0.some(p => t >= p.s - 20 && t < p.e + 20);
  for (let i = 0; i < 9 && want > 0; i++) {
    const sum = wt.reduce((x, y) => x + y, 0); if (sum <= 0) break;
    let u = wr(key, D, 10 + i * 4) * sum, j = 0; while (j < wt.length - 1 && (u -= wt[j]) >= 0) j++;
    const [kind, wins] = WFD.DO[j]; wt[j] = 0;
    const st = []; for (const [a, b] of wins) for (let m = a; m < b; m += 10) if (free(day0 + m) && free(day0 + m + 40)) st.push(day0 + m);
    if (!st.length) continue;
    const s = st[Math.floor(wr(key, D, 11 + i * 4) * st.length)], a = wfdSched(d, hAt(s)), F = wfdFrom(M, a[1], a[2]), c = wfdSpot(M, kind, d, [a[1], a[2]], F, wr(key, D, 12 + i * 4)); if (!c) continue;
    if (wfdDist(c, a.slice(1)) <= a[3] + 1) continue;
    const n = F[K(c[0], c[1])], dur = 40 + Math.floor(wr(key, D, 13 + i * 4) * 3) * 10 + (hb === 'food' && kind === 'lunch' ? 20 : 0) + n * 2;   // 走過去的路上另算
    let e = s; while (e < s + dur && free(e)) e += 10;
    if (e - s < 30 + n * 2) continue;
    P0.push({ k: kind, s, e, a: [0, c[0], c[1], 1] }); want--;
    if (kind === 'lunch') wt[1] = 0; if (kind === 'home') wt[0] = 0;
  }
  return P0;
}
// 一拍只放幾個人動身（找路攤開）：插曲一個；避雨三個（路短，雨裡排太久不像話），各算各的
let WFD_GO = [-1, 0, 0];
function wfdGo(n, wet) { if (WFD_GO[0] !== S.t) WFD_GO = [S.t, 0, 0]; return WFD_GO[wet ? 2 : 1]++ < n; }
function wfdNow(d) {
  const r = wfdRec(d), t = S.t; for (const p of wfdPlan(d, r)) if (t >= p.s && t < p.e) return p.go || (p.go = wfdGo(1)) ? p.a : null;
  return null;
}

/* ---------- 四、避雨、避雪、避霧 ---------- */
let WFD_W = { t: -1, on: false, at: new Map(), used: new Set() };
// 北山的人看慣了小雪，大雪才躲
function wfdWet() {
  const W = WFD_W; if (W.t === S.t && W.m === CUR_MAP && W.f === window.WX_FORCE) return W.on;
  const w = wxLive() && outdoors() ? wxNow() : '', on = !!w && (wxIs('typhoon', 'strike') || (WFD.WET.test(w) && !(w === 'snow' && MAPS[mapId()].region === 'beishan')));
  if (on !== W.on || W.m !== CUR_MAP || W.s !== S || S.t < W.t) { W.at = new Map(); W.used = new Set(); }
  Object.assign(W, { t: S.t, m: CUR_MAP, f: window.WX_FORCE, s: S, on }); return on;
}
function wfdShelter(d, a) {
  if (!(BIN[K(a[1], a[2])] < 0) || !wfdWet()) return null;
  const tp = folkTemper(d), kid = wfdCls(d) === 1 && !d.inn; if (tp === 'muddle' && !kid) return null;   // 糊塗的照淋
  if (d.inn || (wfdStall(d) && wfdOpen(d, S.t))) return null;
  const W = WFD_W; let c = W.at.get(d.id); if (c) return c.a;
  if (c === undefined) {
    const M = wfdPlaces(), u = strH('wet:' + d.id), home = d.twd ? null : wfdHome(d), at = [a[1], a[2]];
    const pick1 = (L, n) => { const N = L.filter(q => !W.used.has(K(q[0], q[1])) && wfdDist(q, at) <= WFD.FAR).sort((p, q) => wfdDist(p, at) - wfdDist(q, at)).slice(0, n); return N.length ? N[u % N.length] : null; };
    // 暴躁的直接回家；十二個裡一個站在屋簷下，其餘三分之一回家（近的才回）、三分之二就近進客棧、鋪子、廟裡（夜裡鋪子關著，只去客棧）
    const inn = () => pick1(isNight() ? M.inn : M.dry, 12), near = home && wfdDist(home, at) <= WFD.FAR ? home : null;
    const way = kid ? [home] : tp === 'hot' ? [near, inn()] : u % 12 === 0 ? [pick1(M.eave, 6), near] : u % 3 === 0 ? [near, inn()] : [inn(), near];
    if (!wfdGo(3, 1)) return null;
    const p = way.find(q => q) || (kid ? null : pick1(M.eave, 6) || home);
    if (!p) { W.at.set(d.id, null); return null; }
    W.used.add(K(p[0], p[1])); W.at.set(d.id, c = { a: [0, p[0], p[1], p === home ? 1 : 0] }); return c.a;
  }
  return null;
}

/* ---------- 接上：anchorOf 最外面一層 ---------- */
{ const A0 = anchorOf; anchorOf = function (d, h) {
  if (wfdOffAll() || !S || !P || !d) return A0.apply(this, arguments);
  const c = wfdCls(d); if (!c) return A0.apply(this, arguments);
  const w = hour(); if (Math.floor(h) !== w && h !== folkHour(d)) return A0.apply(this, arguments);   // 問的不是現在
  let a = A0.call(this, d, w); if (!d.sched.includes(a)) return a;   // 過節、鎮上有事、開收市：照那邊的
  if (c !== 3) a = wfdSched(d, folkHour(d));
  if (c === 2) a = wfdNow(d) || a;
  return wfdShelter(d, a) || a;
}; }
