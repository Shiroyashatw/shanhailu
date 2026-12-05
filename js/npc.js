/* 《山海錄》NPC 人事（DEV-NPC；依據 docs/specs/SPEC-NPC.md v0.1；第 12 節 Q-N1～Q-N5 照★甲）
 * 資料：js/npc_data.js（D.SEATS 職位、D.NPC 常數）、js/npc_names.js（名庫，產生檔）。掛進 game.js 的方式（_attachNpc）：
 *   新局建世界、讀檔、存檔拆鍵、進鎮補算、街上交談算見面、代理期不簽新委託、新任 3 日不給天星折扣；營業時段走 Time.mod('shopHours')。
 * 一律用世界擲骰（game.js 的 wrnd：種子＋標籤＋序號），不消耗 S.rng；同一個種子生成同一批人。
 *
 * 存檔：S.world.np（核心：職位現況、各鎮 latent、墳）留在主存檔；S.world.people（人）與 S.world.chron（世間誌）拆成
 *   shanhailu.save.people／shanhailu.save.chron 兩個鍵，只在有變動時寫，寫不下會在日誌警告（5.7）。編碼照 3.1（短鍵、索引、空欄省略；
 *   有種子的人只寫跟種子重算結果不同的欄位＝輕記錄）。
 * 人：{ pid, k（種子序號，可無）, sur, given, nick:{word,form}|null, rank, smell, pres, face, traits, born, town, faction, seat, status,
 *   bio:[[day,ev,town]], met, tie, kin, grave, seen（最後見面日）, ref（難民身分）, og（開局那位，用既有頭像）, rec（被舉薦） }
 * latent：每鎮按出生年（cohort＝floor(born/120)）記人數，難民另記 'r'+cohort；被看見（進鎮放路人、補位）才實體化。
 */
'use strict';

window.SHL_NPC = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, NM = window.SHL_NPC_NAMES;
  if (!G || !G._attachNpc || !D.SEATS || !NM) return null;
  const K = G._k, C = D.NPC, STR = D.NPC_STR, SEATS = D.SEATS;
  const KEY_P = G.SAVE_KEY + '.people', KEY_C = G.SAVE_KEY + '.chron';
  const SEAT_IDS = Object.keys(SEATS).filter((id) => !SEATS[id].fixed);
  const TRAITS = Object.keys(NM.NICK);
  const BAN_FULL = new Set(NM.BAN_FULL), BAN_EQ = new Set(NM.BAN_EQ);
  const POOL = {};
  C.SMELLS.forEach((s) => { const g = NM.GIVEN[s]; POOL[s] = { m: g.m.concat(g.n), f: g.f.concat(g.n) }; });
  const LIVE = { on: 1, acting: 1, res: 1 };
  let dirty = true, saveWarned = false;

  // ================= 小工具 =================
  const S = () => K.S;
  const W = () => S().world;
  const NP = () => W().np;
  const PPL = () => W().people;
  const today = () => K.dayOf(S().t);
  function stream(tag, a) { let i = 0; return () => K.wrnd('npc:' + tag, a | 0, i++); }
  function pickW(list, u) { let tot = 0; list.forEach((x) => (tot += x[1])); let r = u * tot; for (const x of list) { r -= x[1]; if (r < 0) return x[0]; } return list[list.length - 1][0]; }
  function poisson(mean, u) { let p = Math.exp(-mean), c = p, k = 0; while (u > c && k < 50) { k++; p *= mean / k; c += p; } return k; }
  const full = (p) => p.sur + p.given;
  const ageOf = (p, d) => Math.floor(((d === undefined ? today() : d) - p.born) / 120);
  const alive = (p) => !!p && !!LIVE[p.status];
  const isKid = (p, d) => ageOf(p, d) < C.AGE_TIER.youth; // SPEC-CHILD：未滿 16 歲（孩童另外記帳，成人的人口帳一律排除）
  const tierOf = (s) => (s.tier === 'street' ? 'field' : s.tier);
  function touch() { dirty = true; }

  // ================= 生成（第 4 節） =================
  function townSmell(town, r) { const w = C.TOWN_SMELL[town] || C.TOWN_SMELL.other; return pickW(C.SMELLS.map((s, i) => [s, w[i]]), r()); }
  function nameOk(sur, given, noPlayer) {
    const f = sur + given;
    if (BAN_FULL.has(f) || BAN_EQ.has(f) || BAN_EQ.has(given) || NM.BAN_IN.some((w) => given.includes(w))) return false;
    const pn = !noPlayer && S() && S().name ? K.fullName() : '';
    return f !== pn; // 4.8：與玩家全名相同就重抽
  }
  function drawGiven(r, smell, pres) { const P = POOL[smell][pres]; return P[Math.floor(r() * P.length)]; }
  function nickStr(p) {
    if (!p.nick) return '';
    return p.nick.form === 'bare' ? p.nick.word : p.nick.form === 'word+sur' ? p.nick.word + p.sur : p.sur + C.RANKS[p.rank - 1];
  }
  // o：{ town, kind: 'res'|'seat'|'street', seat, sur（世襲沿用）, smell（世襲固定味）, pres, notGiven:[...], age:[lo,hi]（三角）| dist }
  function genPerson(r, o) {
    const pres = o.pres || (r() < 0.5 ? 'm' : 'f');
    const primary = o.seat && o.seat.smell ? o.seat.smell : o.faction && C.FACTION_SMELL[o.faction] ? C.FACTION_SMELL[o.faction] : townSmell(o.town, r);
    const smell = o.smell || (r() < C.PRIMARY ? primary : townSmell(o.town, r));
    let sur, given;
    for (let i = 0; i < 60; i++) {
      sur = o.sur || NM.SUR[Math.floor(r() * NM.SUR.length)];
      given = drawGiven(r, smell, pres);
      if (nameOk(sur, given, o.raw) && !(o.notGiven || []).includes(given) && !(o.taken && o.taken(sur + given, sur))) break;
    }
    const traits = [], n = r() < C.TRAIT3 ? 3 : 2, pool = TRAITS.slice();
    while (traits.length < n) traits.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    let nick = null, rank = null;
    if (r() < C.NICK_P[o.kind]) {
      const tag = traits[Math.floor(r() * traits.length)], words = NM.NICK[tag];
      let form = pickW(C.NICK_FORM, r());
      if (sur.length > 1 && form !== 'bare') form = 'bare'; // 複姓不接排行、不接詞＋姓
      nick = { word: words[Math.floor(r() * words.length)], form, tag };
      if (form === 'sur+rank') rank = 1 + pickW(C.RANK_W.map((w, i) => [i, w]), r());
    }
    const face = Math.floor(r() * 4294967296);
    const p = { sur, given, nick, rank, smell, pres, face, traits };
    if (o.age || o.dist) {
      let a;
      if (o.age) a = Math.floor(o.age[0] + (o.age[1] - o.age[0]) * (r() + r()) / 2);
      else { const b = pickW(o.dist.map((x) => [x, x[2]]), r()); a = b[0] + Math.floor(r() * (b[1] - b[0] + 1)); }
      p.born = (o.day || 0) - a * 120 - Math.floor(r() * 120);
    }
    return p;
  }
  // 居民的種子：世界種子＋鎮＋序號（3.2）；同一組永遠算出同一個人的名字、臉、特徵、綽號、氣味（不含年齡與撞名修正）
  const rawMemo = new Map();
  function genRaw(town, k) {
    const key = S().seed + '|' + town + '|' + k;
    let p = rawMemo.get(key);
    if (!p) { p = genPerson(stream('r:' + town, k), { town, kind: 'res', raw: true }); rawMemo.set(key, p); if (rawMemo.size > 4000) rawMemo.clear(); }
    return JSON.parse(JSON.stringify(p));
  }

  // ================= 唯一性（4.4、4.8、第 10 節 14） =================
  function strict(p) { return !!p.seat || p.met > 0; }
  function strictTaken(name, except) { const P = PPL(); for (const id in P) { const q = P[id]; if (q !== except && alive(q) && strict(q) && full(q) === name) return true; } return false; }
  function townTaken(name, town, except) { const P = PPL(); for (const id in P) { const q = P[id]; if (q !== except && alive(q) && q.town === town && full(q) === name) return true; } return false; }
  function rename(p, why) {
    const r = stream('rn:' + why, p.pid);
    for (let i = 0; i < 60; i++) {
      const g = drawGiven(r, p.smell, p.pres);
      if (nameOk(p.sur, g) && !strictTaken(p.sur + g, p) && !townTaken(p.sur + g, p.town, p)) { p.given = g; break; }
    }
    NP().stat.renamed++;
  }
  // 路人首次見面、被補上職位：與任何在世的有職位者／見過面的人撞名，見面前改名（玩家還沒看過這名字）
  function ensureStrict(p) { if (strictTaken(full(p), p) || (S().name && full(p) === K.fullName())) rename(p, 'strict'); }
  function nickTaken(town, str, except) {
    if (!str) return false;
    const dead = NP().nickDead[town]; if (dead && dead[str] !== undefined) return true;
    const P = PPL(); for (const id in P) { const q = P[id]; if (q !== except && alive(q) && q.town === town && q.nick && !isKid(q) && nickStr(q) === str) return true; }
    return false;
  }
  // 同鎮在世完整綽號不重複：bare → word+sur → 同標籤下一個詞 → 放棄（4.4）
  function resolveNick(p) {
    if (!p.nick || !nickTaken(p.town, nickStr(p), p)) return;
    const n = p.nick, words = NM.NICK[n.tag] || [n.word], i0 = Math.max(0, words.indexOf(n.word));
    const forms = n.form === 'sur+rank' ? ['sur+rank'] : p.sur.length > 1 ? ['bare'] : n.form === 'bare' ? ['bare', 'word+sur'] : ['word+sur'];
    NP().stat.nickFix++;
    for (let j = 0; j < words.length; j++) {
      for (const f of forms) {
        if (j === 0 && f === n.form) continue;
        const t = { word: words[(i0 + j) % words.length], form: f, tag: n.tag };
        if (!nickTaken(p.town, nickStr({ nick: t, sur: p.sur, rank: p.rank }), p)) { p.nick = t; return; }
      }
      if (n.form === 'sur+rank') break;
    }
    p.nick = null; p.rank = null; NP().stat.nickGiveUp++;
  }

  // ================= 人的建立 =================
  function addPerson(p) {
    p.pid = NP().next++;
    p.bio = p.bio || []; p.met = p.met || 0; p.tie = !!p.tie;
    PPL()[p.pid] = p; touch();
    return p;
  }
  function bio(p, d, ev) { p.bio.push([d, ev, p.town]); if (p.bio.length > 5) p.bio.shift(); }
  function seatKind(s) { return s.tier === 'street' ? 'street' : 'seat'; }
  // 有職位的新人（開局、外派、世襲）
  // 同場景不同姓（3.2）：同一個地方的街頭位彼此避開
  function streetSurs(s) {
    const out = new Set(); if (s.tier !== 'street') return out;
    SEAT_IDS.forEach((id) => { const x = SEATS[id], st = NP().seats[id]; if (x !== s && x.tier === 'street' && x.place === s.place && st) { const q = PPL()[st.p]; if (q) out.add(q.sur); } });
    return out;
  }
  function newSeatPerson(s, d, o) {
    o = o || {};
    const r = stream('p', NP().next), avoid = o.sur ? new Set() : streetSurs(s);
    const q = genPerson(r, Object.assign({ town: s.town, kind: seatKind(s), seat: s, faction: s.faction, day: d, taken: (n, sur) => strictTaken(n) || (NP().used[n] !== undefined) || avoid.has(sur) },
      s.ageBand ? { age: s.ageBand } : { dist: o.start ? C.AGE_START : C.AGE_IN }, o));
    q.town = s.town; q.faction = s.faction || null; q.status = 'on'; q.seat = s.id; q.ref = !!s.ref; q.kin = o.kin || null;
    if (!o.start) makeRoom(s.town);
    const p = addPerson(q);
    resolveNick(p);
    return p;
  }
  // 從 latent 實體化一個居民（3.2）：取序號 k，用種子生成；同場景撞姓就換下一個序號
  function latCount(town) { let n = 0; const L = NP().pop[town].lat; for (const c in L) n += L[c]; return n; }
  function materialize(town, avoidSur) {
    const P = NP().pop[town]; if (!latCount(town)) return null;
    let k, raw;
    for (let i = 0; i < 30; i++) { k = P.k++; raw = genRaw(town, k); if (!avoidSur || !avoidSur.has(raw.sur)) break; }
    const keys = Object.keys(P.lat).sort(), c = pickW(keys.map((x) => [x, P.lat[x]]), K.wrnd('npc:coh:' + town, k, 0));
    if (!--P.lat[c]) delete P.lat[c];
    const ref = c[0] === 'r', coh = +(ref ? c.slice(1) : c);
    const p = Object.assign(raw, { k, town, born: coh * 120 + Math.floor(K.wrnd('npc:coh:' + town, k, 1) * 120), status: 'res', seat: null, faction: null, ref });
    addPerson(p);
    if (townTaken(full(p), town, p)) rename(p, 'town');
    resolveNick(p);
    NP().stat.materialized++;
    return p;
  }
  // 外來的人搬進滿額的鎮：latent 裡少一個（當作那人搬走），鎮人口不超過上限
  function makeRoom(town) {
    if (popCount(town) < C.CAP[town] || !latCount(town)) return;
    const L = NP().pop[town].lat, keys = Object.keys(L).sort(), c = pickW(keys.map((x) => [x, L[x]]), K.wrnd('npc:room:' + town, NP().next, 0));
    if (!--L[c]) delete L[c];
  }
  function addLatent(town, born, ref) { const L = NP().pop[town].lat, c = (ref ? 'r' : '') + Math.floor(born / 120); L[c] = (L[c] || 0) + 1; }

  // ================= 新局 =================
  function build(st) {
    const w = st.world, d = K.dayOf(st.t);
    w.people = {}; w.chron = [];
    w.np = { next: 1, stamp: String(st.seed >>> 0), // 對得上主存檔的記號（不放開局時刻：同種子同操作的狀態要完全相同，e2e-dev02 AC-J3）
      seats: {}, pop: {}, used: {}, nickDead: {}, graves: [], graveOver: 0, chronQ: {}, pn: false, scene: null,
      stat: { deaths: 0, resDeaths: 0, seatDeaths: 0, graves: 0, turnover: {}, renamed: 0, nickFix: 0, nickGiveUp: 0, materialized: 0, settled: 0, immig: 0 } };
    fillAll(w, d);
    console.assert(C.TOWNS.reduce((a, t) => a + C.CAP[t], 0) <= C.POP_CAP, 'NPC 人口上限超過 8,000');
    dirty = true;
  }
  // 開局：每個職位一位、各鎮人口生滿；DEV-REGION2：同一局裡缺的職位與鎮（新開的大區）也照開局方式一次補滿
  function fillAll(w, d) {
    const held = {}, fresh = C.TOWNS.filter((t) => !w.np.pop[t]);
    SEAT_IDS.forEach((id) => {
      if (w.np.seats[id]) return;
      const s = SEATS[id];
      const k = s.kinSeat && w.np.seats[s.kinSeat] && PPL()[w.np.seats[s.kinSeat].p]; // DEV-FOLK2：寨主的女兒跟寨主同姓
      const p = newSeatPerson(s, d, Object.assign({ start: true, pres: s.npc ? s.pres0 || 'm' : undefined, smell: s.byJob ? s.smell : undefined }, k ? { sur: k.sur, kin: k.pid } : {}));
      if (s.npc) p.og = 1;
      bio(p, 0, 'appoint');
      w.np.seats[id] = { p: p.pid, act: null, until: null, why: null, since: 0, pv: null };
      if (!s.kid) held[s.town] = (held[s.town] || 0) + 1; // 孩童位（乞兒）不占成人名額
    });
    fresh.forEach((t) => {
      w.np.pop[t] = { lat: {}, k: 0, last: d };
      const n = C.CAP[t] - (held[t] || 0);
      for (let i = 0; i < n; i++) { const r = stream('lat0:' + t, i); const q = genPerson(r, { town: t, kind: 'res', dist: C.AGE_START, day: d }); addLatent(t, q.born, false); }
    });
    if (fresh.length) dirty = true;
  }
  function ensure() {
    const st = S(); if (!st || !st.world) return false;
    if (!st.world.np || !st.world.people) build(st);
    Object.keys(st.world.np.seats).forEach((id) => { if (SEATS[id]) return; const p = PPL()[st.world.np.seats[id].p]; if (p && p.seat === id) { p.seat = null; p.status = 'res'; } delete st.world.np.seats[id]; }); // 舊存檔裡已拿掉的職位（灰窯說書人、乞兒）：坐的人改當居民
    if (SEAT_IDS.some((id) => !st.world.np.seats[id]) || C.TOWNS.some((t) => !st.world.np.pop[t])) fillAll(st.world, K.dayOf(st.t));
    // 開局時還沒取名：取名後補查一次與玩家同名（4.8）
    if (!NP().pn && st.name) { NP().pn = true; const P = PPL(); for (const id in P) if (alive(P[id]) && full(P[id]) === K.fullName()) rename(P[id], 'player'); }
    return true;
  }

  // ================= 世間誌（5.6） =================
  function chron(p, ev, d, o) {
    o = o || {};
    if (!(p.seat || p.met > 0 || p.tie || o.seat)) return; // 只寫有職位者、見過面或有牽連的人
    W().chron.push({ day: d, pid: p.pid, name: full(p), seat: o.seat || p.seat || null, ev, cause: o.cause || null, by: o.by || null });
    touch();
  }
  // 死亡、遷出搬出活人表（有牽連者完整保留）
  function archive(p) { TM.emit('npc.gone', { p }); if (!p.tie) delete PPL()[p.pid]; touch(); } // npc.gone：DEV-NPC-B1 關係的繼承（js/npcb.js）

  // ================= 死亡與墳（第 7 節） =================
  function hasGrave(p, cause) { return p.status !== 'merged' && cause !== 'taken_by_corpse_sect'; }
  function goodsTier(p) {
    const s = p.seat && SEATS[p.seat]; if (!s || s.tier === 'street') return 'poor';
    if (s.faction === 'star' || s.faction === 'chenghuang') return 'rich';
    if (s.faction === 'dawn' || s.id === 'seat_dy_gate') return 'official';
    return 'common';
  }
  function grave(p, cause, by, d) {
    if (!hasGrave(p, cause) || !C.GRAVE_TOWNS.includes(p.town)) return null;
    const np = NP(); np.stat.graveIn = (np.stat.graveIn || 0) + 1;
    if (np.graves.length >= C.GRAVE_CAP) { np.graveOver++; return null; } // 滿了改送沼邊義莊（FZ-19，第二批）
    const s = p.seat && SEATS[p.seat], kinP = p.kin && PPL()[p.kin];
    const g = { id: 'ng' + (np.stat.graves + 1), day: d, npcRef: {
      pid: p.pid, seatId: p.seat || null, name: full(p), cause, deathDay: d,
      renowned: !!(s && ['field', 'mid', 'head'].includes(s.tier)),
      kinAlive: kinP ? alive(kinP) : !s && K.wrnd('npc:kin', d, p.pid) < C.KIN_ALIVE,
      buriedBy: by === 'player' && cause === 'buried' ? 'player' : 'yizhuang',
      goodsTier: goodsTier(p) } };
    np.graves.push(g); np.stat.graves++;
    p.grave = g.id;
    return g;
  }
  function die(p, cause, by, d) {
    const killed = by === 'player' || cause === 'player';
    p.status = 'dead'; bio(p, d, killed ? 'killed' : 'death');
    if (killed) p.tie = true;
    if (p.nick) { const nd = NP().nickDead; (nd[p.town] = nd[p.town] || {})[nickStr(p)] = d; }
    chron(p, killed ? 'killed' : 'death', d, { cause, by });
    grave(p, cause, by, d);
    NP().stat.deaths++; if (p.seat) NP().stat.seatDeaths++; else NP().stat.resDeaths++;
    TM.emit('npc.death', { pid: p.pid, cause, by: by || null, day: d, town: p.town, seat: p.seat || null, grave: p.grave || null });
    archive(p);
  }
  // latent 的死亡：只減計數、不寫世間誌；墳照樣長（給名字，墓碑要刻）
  function latentDie(town, d) {
    const P = NP().pop[town], k = P.k++, raw = genRaw(town, k);
    const p = Object.assign(raw, { pid: NP().next++, k, town, status: 'res', seat: null, met: 0, tie: false, bio: [] });
    die(p, 'old', null, d);
  }

  // 一位潛在人口過世並立墳（u：呼叫端的世界擲骰，挑哪個年齡層）；沒有潛在人口回 null。時疫、DEV-FIX-PLAY 路倒沒人管（定案九 25）共用
  function latentGone(town, d, cause, u) {
    if (!ensure() || !NP().pop[town] || !latCount(town)) return null;
    const L = NP().pop[town].lat, keys = Object.keys(L).sort(), c = pickW(keys.map((x) => [x, L[x]]), u);
    if (!--L[c]) delete L[c];
    const P = NP().pop[town], k = P.k++, p = Object.assign(genRaw(town, k), { pid: NP().next++, k, town, status: 'res', seat: null, met: 0, tie: false, bio: [] });
    die(p, cause, null, d);
    return p;
  }
  // DEV-EVT-b 時疫的死者（SPEC-EVT 5.1.6，Q2 甲）：70% latent、25% 已實體化的居民（60 歲以上 ×2）、5% 有職位的人
  //   （o.seatOk 由時疫判：一次最多 1 位、該鎮死者 ≥ 6 之後；不挑 fixed 的職位）；挑不到就退回 latent。墳多一個 plague: true。
  //   SPEC-CHILD 的 NPC.canTarget 上線前不篩年齡；在了就先問（latent 沒有年齡，不問）
  function plagueDeath(town, d, o) {
    if (!ensure() || !NP().pop[town]) return null;
    o = o || {}; const P0 = C.PLAGUE_PICK, u = K.wrnd('npc:plague:' + town, d, o.i | 0), ok = (p) => !api.canTarget || api.canTarget('plague_death', p).ok;
    let p = null;
    if (u >= P0.lat && u < P0.lat + P0.res) {
      const list = []; const P = PPL();
      for (const id in P) { const q = P[id]; if (q.status === 'res' && q.town === town && ok(q)) list.push([q, ageOf(q, d) >= P0.old ? P0.oldW : 1]); }
      if (list.length) p = pickW(list, K.wrnd('npc:plague:r:' + town, d, o.i | 0));
    } else if (u >= P0.lat + P0.res && o.seatOk) {
      const list = SEAT_IDS.filter((id) => SEATS[id].town === town && !SEATS[id].hidden).map((id) => seatHolder(id)).filter((q) => alive(q) && q.status === 'on' && ok(q));
      if (list.length) p = list[Math.floor(K.wrnd('npc:plague:s:' + town, d, o.i | 0) * list.length)];
    }
    let g;
    if (p && p.seat) { leave(SEATS[p.seat], p, 'death', d, { cause: 'plague' }); g = p.grave; }
    else if (p) { die(p, 'plague', null, d); g = p.grave; }
    else {
      p = latentGone(town, d, 'plague', K.wrnd('npc:plague:c:' + town, d, o.i | 0)); if (!p) return null;
      g = p.grave;
    }
    const gr = g && NP().graves.find((x) => x.id === g); if (gr) gr.plague = true;
    return p;
  }

  // ================= 職位：出缺、代理、補位（5.2、5.3） =================
  function seatHolder(id) { const st = NP().seats[id]; return st && (st.act ? PPL()[st.act] : PPL()[st.p]) || null; }
  function vacUntil(why, s, d, r) { const v = C.VAC[why === 'migrate' ? 'migrate' : 'death'][tierOf(s)]; return d + v[0] + Math.floor(r * (v[1] - v[0] + 1)); }
  function vacate(s, why, d) {
    const st = NP().seats[s.id];
    st.why = why;
    st.until = vacUntil(why, s, d, K.wrnd('npc:vac:' + s.id, d, 0));
    if (s.deputy) {
      const dst = NP().seats[s.deputy], dp = dst && PPL()[dst.p];
      if (dp && dp.status === 'on') { st.act = dp.pid; dp.status = 'acting'; chron(dp, 'acting', d, { seat: s.id }); bio(dp, d, 'acting'); }
    }
    touch();
  }
  // ③ 居民池：在世的已實體化居民（被舉薦 ×3）＋latent 人數；都沒有就外派
  function poolPick(s, d) {
    const P = PPL(), list = [];
    for (const id in P) { const q = P[id]; if (q.status === 'res' && q.town === s.town && !isKid(q)) list.push([q, q.rec ? 3 : 1]); }
    const lat = latCount(s.town);
    if (lat) list.push(['lat', lat]);
    if (!list.length) return null;
    const avoid = streetSurs(s);
    for (let i = 0; i < 8; i++) {
      const x = pickW(list, K.wrnd('npc:pool:' + s.id, d, i));
      if (x === 'lat') { const p = materialize(s.town, avoid); if (p) return p; continue; }
      if (!avoid.has(x.sur)) return x;
    }
    return null;
  }
  // DEV-NPC-B2（SPEC-NPC-B 4.5）：外派位補位時，該鎮被舉薦的居民 50%（每花上級 1 份人情 +15%）改用他；沒人被舉薦時不擲（世界自己跑不變）
  function recPick(s, d) {
    const RC = D.LEAD && D.LEAD.REC; if (!RC || s.hidden) return null;
    const P = PPL(); let q = null;
    for (const id in P) { const x = P[id]; if (x.rec && x.status === 'res' && x.town === s.town && !isKid(x) && (!q || x.rec > q.rec)) q = x; }
    return q && K.wrnd('npc:rec:' + s.id, d, 0) < RC.p + RC.per * (q.rec - 1) ? q : null;
  }
  // next：換人事件指定的接任者（DEV-NPC-B2）；沒給就照 5.3
  function fill(s, d, next) {
    if (!next && s.kid && api.kidFill && api.kidFill(s, d)) return; // SPEC-CHILD Q3：乞兒位由該鎮孩童補（js/child.js）
    const st = NP().seats[s.id], prev = st.pv || null;
    if (s.succession === 'none') { st.until = null; touch(); return; } // DEV-FOLK2：親屬稱呼的職位不接任，空著就是那個人不在了
    const dep = s.deputy ? NP().seats[s.deputy] : null, depP = dep ? PPL()[dep.p] : null;
    const depOk = depP && (depP.status === 'on' || depP.status === 'acting');
    let p = null, fromDep = false;
    if (next) { p = next; fromDep = p === depP; }
    else if (s.succession === 'hereditary') {
      // 4.7：同姓（找不到 kin 視為遠親，姓照沿用），名 100% 職位味；名不得與前任及前任的 kin 相同
      p = prev ? newSeatPerson(s, d, { sur: prev.sur, smell: s.smell, kin: prev.pid, notGiven: [prev.given, prev.kinGiven] }) : newSeatPerson(s, d);
    } else if ((s.succession === 'internal' || s.succession === 'master') && depOk) { p = depP; fromDep = true; }
    else if (s.succession === 'appoint') p = recPick(s, d) || newSeatPerson(s, d); // 上級外派：外來的新人（被舉薦的居民有機會頂掉，DEV-NPC-B2）
    if (!p) p = poolPick(s, d) || newSeatPerson(s, d); // internal／master 沒有副手、pool、或居民池空 → 外派
    if (s.succession === 'master' && prev) p.kin = p.kin || prev.pid;
    if (depP && depP.status === 'acting' && !fromDep) depP.status = 'on'; // 代理的副手回原位
    if (fromDep) { dep.p = null; dep.pv = { pid: p.pid, sur: p.sur, given: p.given, kinGiven: null }; }
    st.p = p.pid; st.act = null; st.until = null; st.why = null; st.since = d;
    if (p.seat !== s.id && p.status === 'res') ensureStrict(p);
    p.status = 'on'; p.seat = s.id; p.town = s.town; p.faction = s.faction || p.faction || null;
    NP().used[full(p)] = d;
    bio(p, d, 'appoint'); chron(p, 'appoint', d);
    if (p.rec) { p.rec = 0; TM.emit('npc.recWin', { pid: p.pid, seat: s.id }); } // DEV-NPC-B2：你舉薦的人當上了
    touch();
    if (fromDep) fill(SEATS[s.deputy], d); // 升遷鏈式：副手位即時補
  }
  // 前任離開的事件（5.2 原因分配）；被取代、升遷即時補位
  function leave(s, p, why, d, o) {
    o = o || {};
    const st = NP().seats[s.id], kinP = p.kin && PPL()[p.kin];
    st.pv = { pid: p.pid, sur: p.sur, given: p.given, kinGiven: kinP ? kinP.given : null }; // 世襲要前任的姓名（前任可能已搬出活人表）
    if (why === 'death') { die(p, o.cause || 'old', o.by || null, d); }
    else if (why === 'migrate' || why === 'promote') { p.status = 'gone'; bio(p, d, why); chron(p, why, d); archive(p); }
    else if (why === 'replace') {
      p.status = o.to || 'wanted'; bio(p, d, p.status === 'merged' ? 'merge' : 'replace'); chron(p, p.status === 'merged' ? 'merge' : 'replace', d, { cause: o.cause || p.status, by: o.by });
      if (p.status === 'res') { p.seat = null; p.faction = null; } else if (p.status === 'gone') archive(p); // DEV-NPC-B2：換人事件落選的留下當居民或遷走
    }
    // 代理人走了：主位重新起算空缺（第 11 節）
    SEAT_IDS.forEach((id) => { const x = NP().seats[id]; if (x.act === p.pid) { x.act = null; x.until = vacUntil(why, SEATS[id], d, K.wrnd('npc:vac2:' + id, d, 0)); } });
    st.p = null; NP().stat.turnover[s.id] = (NP().stat.turnover[s.id] || 0) + 1;
    if (why === 'replace' || why === 'promote') fill(s, d, o.next); else vacate(s, why, d);
    touch();
  }
  function emult(tier) {
    let a = 0, n = 0;
    SEAT_IDS.forEach((id) => { const s = SEATS[id]; if (s.tier !== tier) return; const p = PPL()[NP().seats[id].p]; if (alive(p) && !isKid(p)) { a += C.AGE_MULT(ageOf(p)); n++; } });
    return n ? a / n : 1;
  }
  function townDebt(town) { const t = K.townOf(town); return !!(t && t.brief && t.brief.treasuryTier === 'debt'); }
  function seatRoll(s, a, b, E) {
    const st = NP().seats[s.id], p = PPL()[st.p]; if (!alive(p) || isKid(p, b)) return; // 孩童不死、不換人（SPEC-CHILD Q1；滿 16 由 js/child.js 處理）
    const n = b - a, h = C.RATE[s.tier], age = ageOf(p, b);
    const w = [['death', C.CAUSE.death * C.AGE_MULT(age) / E * (K.inTide(s.town, b) ? C.TIDE_DEATH : 1) * winterMul(age, a, b)],
      ['migrate', C.CAUSE.migrate * (townDebt(s.town) ? C.DEBT_MIGRATE : 1) * TM.modMul('npc.migrateMult', { town: s.town, day: b })], ['replace', C.CAUSE.replace], ['promote', C.CAUSE.promote]]; // npc.migrateMult：DEV-EVT-b 時疫「慘」的遷出 ×1.3
    let u = K.wrnd('npc:seat:' + s.id, b, 0), acc = 0;
    for (const [why, wt] of w) {
      acc += 1 - Math.pow(1 - h * wt, n);
      if (u < acc) {
        const d = a + 1 + Math.floor(K.wrnd('npc:seat:' + s.id, b, 1) * n);
        const to = why === 'replace' ? pickW(C.REPLACE_TO, K.wrnd('npc:seat:' + s.id, b, 2)) : null;
        leave(s, p, why, d, { cause: why === 'death' && K.inTide(s.town, d) ? 'tide' : 'old', to });
        return;
      }
    }
  }

  // ================= 居民動態（5.4）與兩檔精度（5.5） =================
  function popCount(town) { let n = latCount(town); const P = PPL(); for (const id in P) { const q = P[id]; if (alive(q) && q.town === town && !isKid(q) && !(q.seat && SEATS[q.seat].kid)) n++; } return n; } // 孩童位（乞兒）不占成人名額
  function yearP(r, n) { return 1 - Math.pow(1 - r, n / 120); }
  const winterMul = (age, a, b) => (window.SHL_SEASON ? window.SHL_SEASON.npcDeathMul(age, a, b) : 1); // DEV-SEASON-2（SPEC-SEASON 7.4）：冬天 60 歲以上 ×1.3
  function step(town, a, b) {
    const n = b - a, E = {}, mm = TM.modMul('npc.migrateMult', { town, day: b });
    SEAT_IDS.forEach((id) => {
      const s = SEATS[id]; if (s.town !== town) return;
      const st = NP().seats[id];
      if (!st.p && st.until !== null && st.until <= b) fill(s, Math.max(a + 1, st.until));
    });
    SEAT_IDS.forEach((id) => {
      const s = SEATS[id], st = NP().seats[id]; if (s.town !== town || !st.p || st.since > a) return;
      if (E[s.tier] === undefined) E[s.tier] = emult(s.tier); // 死亡年齡倍率：按當下該 tier 在任者正規化（第 10 節 15）
      seatRoll(s, a, b, E[s.tier]);
    });
    // 已實體化的居民
    const P = PPL();
    Object.keys(P).forEach((id) => {
      const p = P[id]; if (!p || p.status !== 'res' || p.town !== town || isKid(p, b)) return; // !p：遷出時孩子跟著走（js/child.js）會一起搬出活人表
      const age = ageOf(p, b), pd = yearP(C.RES_DEATH(age) * winterMul(age, a, b), n), pm = yearP(C.RES_MIGRATE, n) * mm, u = K.wrnd('npc:res', b, p.pid);
      const d = a + 1 + Math.floor(K.wrnd('npc:res', b, p.pid + 0x10000) * n);
      if (u < pd) die(p, 'old', null, d);
      else if (u < pd + pm) { p.status = 'gone'; bio(p, d, 'migrate'); chron(p, 'migrate', d); archive(p); }
    });
    // latent：只減計數
    const L = NP().pop[town].lat;
    Object.keys(L).sort().forEach((c) => {
      const coh = +(c[0] === 'r' ? c.slice(1) : c), age = Math.floor((b - (coh * 120 + 60)) / 120);
      const pd = yearP(C.RES_DEATH(age) * winterMul(age, a, b), n), pm = yearP(C.RES_MIGRATE, n) * mm, cnt = L[c];
      let gone = 0;
      for (let i = 0; i < cnt; i++) {
        const u = K.wrnd('npc:lat:' + town + ':' + c, b, i);
        if (u < pd) { gone++; latentDie(town, a + 1 + Math.floor(K.wrnd('npc:latd:' + town + ':' + c, b, i) * n)); }
        else if (u < pd + pm) gone++;
      }
      if (gone >= L[c]) delete L[c]; else L[c] -= gone;
    });
    // 外來：鎮人口 < 上限時 Poisson(0.05 × 上限 / 120 × 天數)
    // SPEC-CHILD 3.2（Q4 甲）：滿 16 歲的孩子（pop.gw，出生年）有缺額就留下，頂掉外來名額（外來 Poisson 少算留下的人數）；沒缺額的出外謀生
    const lack = C.CAP[town] - popCount(town), gw = NP().pop[town].gw;
    let use = 0;
    if (lack > 0) {
      const x = poisson(C.IN_RATE * C.CAP[town] / 120 * n, K.wrnd('npc:in:' + town, b, 0));
      use = gw ? Math.min(gw.length, lack) : 0;
      const m = Math.min(lack, Math.max(x, use)); // 沒有孩子長大時＝min(缺額, Poisson)，跟原本一樣
      for (let i = 0; i < use; i++) addLatent(town, gw[i] * 120 + 60, false);
      for (let i = use; i < m; i++) { const q = genPerson(stream('in:' + town + ':' + b, i), { town, kind: 'res', dist: C.AGE_IN, day: b }); addLatent(town, q.born, false); }
      NP().stat.immig += m - use;
    }
    if (gw) { NP().stat.grownIn = (NP().stat.grownIn || 0) + use; NP().stat.grownOut = (NP().stat.grownOut || 0) + gw.length - use; delete NP().pop[town].gw; }
  }
  function settle(town, d) {
    if (!NP().pop[town]) return;
    const P = NP().pop[town];
    let from = P.last;
    while (from < d) { const to = Math.min(d, from + 30); step(town, from, to); from = to; } // 補算超過 1 年也分季結算（第 11 節）
    P.last = Math.max(P.last, d);
    touch();
  }
  // 難民安頓：全域每天 floor(camp/20)，分到缺額最多的鎮；沒有缺額不跨日排隊（5.4）
  function refugees(d) {
    const R = W().refugee || {}; const cap = Math.floor((R.camp === undefined ? 60 : R.camp) / 20);
    const lack = {}; C.TOWNS.forEach((t) => (lack[t] = C.CAP[t] - popCount(t)));
    for (let i = 0; i < cap; i++) {
      const t = C.TOWNS.reduce((a, x) => (lack[x] > (a ? lack[a] : 0) ? x : a), null); if (!t) break;
      const q = genPerson(stream('ref:' + i, d), { town: t, kind: 'res', dist: C.AGE_IN, day: d });
      addLatent(t, q.born, true); lack[t]--; NP().stat.settled++;
    }
  }
  function townOfLoc(loc) { return C.TOWNS.includes(loc) && loc !== 'other' ? loc : null; }
  // 久未見（met>0 且 240 日沒見）搬回 latent；世間誌只留近 480 日逐行，更早壓成每季各職位換了幾任；名字與綽號的冷卻
  function prune(d) {
    const P = PPL(), np = NP();
    Object.keys(P).forEach((id) => {
      const p = P[id];
      if (p.status === 'res' && p.met > 0 && !p.tie && d - (p.seen || 0) > C.ARCHIVE_UNSEEN) {
        chron(p, 'archive', d);
        if (isKid(p, d)) { const KL = NP().pop[p.town].kid; if (KL) { const c = Math.floor(p.born / 120); KL[c] = (KL[c] || 0) + 1; } } else addLatent(p.town, p.born, p.ref); // 孩童回孩童帳
        delete P[id];
      }
    });
    const ch = W().chron, cut = d - C.CHRON_KEEP;
    while (ch.length && ch[0].day < cut) { const r = ch.shift(); if (r.ev === 'appoint' && r.seat) { const q = Math.floor((r.day - 1) / 30), Q = (np.chronQ[q] = np.chronQ[q] || {}); Q[r.seat] = (Q[r.seat] || 0) + 1; } }
    Object.keys(np.used).forEach((n) => { if (d - np.used[n] > C.NAME_REUSE) delete np.used[n]; });
    Object.keys(np.nickDead).forEach((t) => Object.keys(np.nickDead[t]).forEach((n) => { if (d - np.nickDead[t][n] > C.NICK_REUSE) delete np.nickDead[t][n]; }));
  }
  // 每日結算：玩家所在鎮每日一次；其他鎮每 30 日（季界）一次；進鎮補算到今天
  function tick(d) {
    if (!ensure()) return;
    refugees(d);
    const here = townOfLoc(S().loc);
    if (here) settle(here, d);
    if ((d - 1) % 30 === 0) C.TOWNS.forEach((t) => settle(t, d));
    prune(d);
  }
  TM.on('time.newDay', (e) => tick(e.day));

  // ================= 進鎮：補算、放路人（3.2） =================
  function enter(id) {
    if (!ensure() || !townOfLoc(id)) return;
    settle(id, today());
    const c = G.crowd(id), need = c ? c.anon : 0, surs = new Set(), pids = [];
    (D.PLACES[id] ? D.PLACES[id].street : []).forEach((npc) => { const p = holderOf(npc); if (p) surs.add(p.sur); });
    const P = PPL();
    Object.keys(P).forEach((k) => { const p = P[k]; if (pids.length < need && p.status === 'res' && p.town === id && !surs.has(p.sur) && !isKid(p)) { surs.add(p.sur); pids.push(p.pid); } });
    while (pids.length < need) { const p = materialize(id, surs); if (!p) break; surs.add(p.sur); pids.push(p.pid); }
    NP().scene = { town: id, pids };
  }

  // ================= 給畫面與其他系統 =================
  function seatOf(x) { const id = SEATS[x] ? x : D.SEAT_OF[x]; return id ? SEATS[id] : null; }
  function holderOf(npc) { const s = seatOf(npc); if (!s || s.fixed || !S() || !W().np) return null; return seatHolder(s.id); }
  // Q-N1 甲：職位名在前；DEV-FOLK2：位子上有人就寫姓名（首領、匿名、不接姓的也寫）
  function label(npc) {
    const s = seatOf(npc); if (!s || s.fixed || !ensure()) return null;
    const st = NP().seats[s.id], p = seatHolder(s.id), me = st.p === 0; // DEV-NPC-B3：pid 0＝玩家坐這個位子（SPEC-NPC-B 7.7）
    return { role: s.title, full: me ? K.fullName() : p ? full(p) : '', nick: p && p.met >= 3 && p.nick ? nickStr(p) : '', vacant: !p && !me, acting: !!st.act, pid: p ? p.pid : null };
  }
  function labelText(npc) {
    const L = label(npc); if (!L) return null;
    return L.role + (L.full ? '　' + L.full : '') + (L.acting ? '（' + STR.acting + '）' : '') + (L.vacant ? '（' + STR.vacant + '）' : '') + (L.nick ? '・' + STR.nick.replace('{nick}', L.nick) : '') + (L.pid && api.relMark ? api.relMark(L.pid) : ''); // DEV-NPC-B1：熟、老、嫌、怨、仇
  }
  function vacant(npc) { const s = seatOf(npc); return !!(s && !s.fixed && S() && W().np && !seatHolder(s.id) && NP().seats[s.id].p !== 0); }
  function canSign(npc) { const s = seatOf(npc); return !(s && !s.fixed && S() && W().np && NP().seats[s.id].act); }
  function fresh(npc) { const s = seatOf(npc); if (!s || s.fixed || !S() || !W().np) return false; const st = NP().seats[s.id]; return !!st.p && st.since > 0 && today() - st.since < C.FRESH_DAYS; }
  // 臉：開局那一位用既有頭像；後來的人用既有的路人圖（不畫新圖），依外貌傾向與年紀
  function faceId(npc) {   // DEV-FOLK：也收人的記錄（街上的居民，沒有 np_* id）
    const rec = !!npc && typeof npc === 'object', p = rec ? npc : holderOf(npc); if (!p || (p.og && !rec)) return npc;
    if (isKid(p)) return 'fig_child';
    return ageOf(p) >= 55 ? 'fig_elder' : p.pres === 'f' ? 'fig_woman' : p.smell === 'soldier' ? 'fig_soldier' : 'fig_man';
  }
  function meet(npc) { const p = holderOf(npc); if (p) meetP(p); }
  function meetP(p) {
    const d = today(); if (p.seen === d) return;
    if (!p.met) ensureStrict(p);
    p.met++; p.seen = d; touch();
    TM.emit('npc.meet', { pid: p.pid }); // DEV-NPC-B1：見面算熟識
  }
  TM.on('bld.enter', (e) => { const B = D.BUILDINGS[e.bid]; if (B && B.npc) meet(B.npc); });
  // 4.5 親暱稱
  function callName(p) {
    const age = ageOf(p), single = p.sur.length === 1, last = p.given.slice(-1);
    if ('兒子頭'.includes(last)) return age <= 25 && single ? '小' + p.sur : full(p);
    if (p.smell === 'drifter' || p.ref) return p.given[0] === '阿' ? p.given : '阿' + last;
    if (age >= 50 && single) return '老' + p.sur;
    if (age <= 25 && single) return '小' + p.sur;
    const s = p.seat && SEATS[p.seat];
    return s && s.takesSurname && !s.anon ? p.sur + s.short : full(p);
  }
  function findP(x) { if (typeof x === 'number') return PPL()[x] || null; return holderOf(x); }
  // ================= SPEC-CHILD 3.5：對人的動作的共用判定 =================
  // act：動作 id（沒在 D.NPC.ACT 登記的＝normal）；who：pid｜'np_*'（查現任）｜人記錄｜{ age }｜null（抽象對象，視為成人）
  // 孩童只能 care；少年（16–17）care＋normal；adult 只限 18 歲以上
  function actCls(act) { return C.ACT[act] || 'normal'; }
  function ageTier(who) {
    let a = null;
    if (who === null || who === undefined) return 'adult';
    if (typeof who === 'object' && who.born === undefined) a = who.age;
    else { const p = typeof who === 'object' ? who : S() && W() && W().people ? findP(who) : null; a = p ? ageOf(p) : null; }
    if (a === null || a === undefined) return 'adult';
    return a < C.AGE_TIER.youth ? 'child' : a < C.AGE_TIER.adult ? 'youth' : 'adult';
  }
  function canTarget(act, who) {
    const cls = actCls(act), tier = ageTier(who);
    const ok = cls === 'care' || (cls === 'normal' ? tier !== 'child' : tier === 'adult');
    return { ok, cls, tier, text: ok ? '' : (D.CHILD_STR && D.CHILD_STR.deny) || '他還小。' };
  }
  const pickable = (act, list) => list.filter((x) => canTarget(act, x).ok);
  // NEVER_CARE：有人把對人下手的動作登記成 care，載入時直接報錯（e2e 收 console.error 判失敗）
  function checkActs() { const bad = C.NEVER_CARE.filter((a) => C.ACT[a] === 'care'); if (bad.length) console.error('SPEC-CHILD：這些動作不得登記成 care：' + bad.join('、')); return bad; }
  checkActs();
  // 第 6 節：玩家介入的接口（殺良的善惡與通緝由呼叫端照 SPEC-02 走，T 1.5）
  function kill(x, o) {
    if (!ensure()) return false; o = o || {};
    const p = findP(x); if (!alive(p) || !canTarget('kill', p).ok) return false;
    const d = today(), s = p.seat && SEATS[p.seat];
    if (s) leave(s, p, 'death', d, { cause: o.cause || 'player', by: o.by || 'player' });
    else die(p, o.cause || 'player', o.by || 'player', d);
    return true;
  }
  function expose(x, to, by) { if (!ensure()) return false; const p = findP(x); if (!alive(p) || !p.seat || !canTarget('expose', p).ok) return false; p.tie = true; leave(SEATS[p.seat], p, 'replace', today(), { to: to || 'wanted', by: by || null }); return true; }
  function bribe(x) { const p = ensure() && findP(x); if (!p || !canTarget('bribe', p).ok) return false; p.tie = true; touch(); return true; }
  // n：為這次舉薦在上級那裡花了幾份人情（DEV-NPC-B2 4.5；花人情由呼叫端做）
  function recommend(x, n) { const p = ensure() && findP(x); if (!p || p.met < 3 || !canTarget('recommend', p).ok) return false; p.rec = Math.max(p.rec || 0, 1 + (n | 0)); p.tie = true; touch(); return true; }

  // ================= 世間誌頁（記事） =================
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function chronText(r) {
    const s = r.seat && SEATS[r.seat], ev = STR.ev[r.ev].replace('{seat}', s ? s.title : '');
    return (s && r.ev !== 'appoint' && r.ev !== 'acting' ? s.title + ' ' : '') + r.name + ' ' + ev + (r.cause && STR.cause[r.cause] && r.ev !== 'replace' ? '（' + STR.cause[r.cause] + '）' : r.ev === 'replace' && STR.cause[r.cause] ? '（' + STR.cause[r.cause] + '）' : '');
  }
  function journalHtml() {
    if (!ensure()) return '';
    let h = (window.SHL_EVT ? window.SHL_EVT.histHtml() : '') + '<h3>' + STR.seatsHead + '</h3><div class="npcseats" data-testid="npc-seats">';
    SEAT_IDS.forEach((id) => {
      const s = SEATS[id]; if (s.hidden) return;
      const p = seatHolder(id), st = NP().seats[id];
      h += '<div class="cx" data-testid="seat-' + id + '"><b>' + esc(s.title) + '</b>　' + (p ? esc(full(p)) + (st.act ? '（' + STR.acting + '）' : '') : st.p === 0 ? esc(K.fullName()) : '<span class="sub">' + STR.vacant + '</span>') + '</div>';
    });
    h += '</div><h3>' + STR.chronHead + '</h3><div data-testid="npc-chron">';
    const ch = W().chron.slice(-40).sort((a, b) => b.day - a.day);
    if (!ch.length) h += '<p class="sub">' + STR.empty + '</p>';
    ch.forEach((r) => (h += '<div class="jrow"><div><span class="sub">第 ' + r.day + ' 日</span>　' + esc(chronText(r)) + '</div></div>'));
    return h + '</div>';
  }

  // ================= 存檔（3.1 編碼、5.7 拆鍵） =================
  const IX = (arr) => { const m = {}; arr.forEach((x, i) => (m[x] = i)); return m; };
  const TWI = IX(C.TOWNS), SMI = IX(C.SMELLS), TRI = IX(TRAITS), STI = IX(C.STATUS), EVI = IX(C.EVS), FMI = IX(['bare', 'word+sur', 'sur+rank']);
  const FORMS = ['bare', 'word+sur', 'sur+rank'];
  function encP(p) {
    const twn = p.town in TWI ? TWI[p.town] : 4;
    const o = { pid: p.pid, sd: p.k, sur: p.sur, gv: p.given, nk: p.nick ? [p.nick.word, FMI[p.nick.form], TRI[p.nick.tag]] : p.k !== undefined && p.k !== null ? 0 : null /* 有種子卻沒有綽號：寫 0，免得讀回時套上種子的綽號 */, rk: p.rank, sm: SMI[p.smell], pr: p.pres === 'f' ? 1 : 0,
      fc: p.face, tr: p.traits.map((t) => TRI[t]), bn: p.born, tw: twn, fa: p.faction, se: p.seat, st: STI[p.status], bio: p.bio.map((b) => [b[0], EVI[b[1]], b[2] in TWI ? TWI[b[2]] : 4]),
      mt: p.met, tie: p.tie ? 1 : 0, kn: p.kin, gvz: p.grave, ls: p.seen, rf: p.ref ? 1 : 0, og: p.og ? 1 : 0, rc: p.rec ? +p.rec : 0, rl: p.rl }; // rl：個人關係（DEV-NPC-B1）
    // 輕記錄：有種子、沒深入互動的，只寫跟種子重算不同的欄位（3.1）；綽號與排行一起比
    if (p.k !== undefined && p.k !== null && p.met < 3 && !p.tie) {
      const r = encP(Object.assign(genRaw(C.TOWNS[twn], p.k), { pid: 0, bio: [], met: 0, born: 0, status: 'res' }));
      const same = (k) => JSON.stringify(o[k]) === JSON.stringify(r[k]);
      ['sur', 'gv', 'sm', 'pr', 'fc', 'tr'].forEach((k) => { if (same(k)) delete o[k]; });
      if (JSON.stringify(o.nk || null) === JSON.stringify(r.nk || null) && same('rk')) { delete o.nk; delete o.rk; }
    }
    Object.keys(o).forEach((k) => { const v = o[k]; if (v === null || v === undefined || (Array.isArray(v) && !v.length && k !== 'tr') || ((v === 0 || v === false) && ['mt', 'tie', 'rf', 'og', 'rc', 'ls', 'rk'].includes(k))) delete o[k]; });
    return o;
  }
  function decP(o) {
    const tw = C.TOWNS[o.tw || 0];
    const b = o.sd !== undefined ? genRaw(tw, o.sd) : {};
    const nk = o.nk !== undefined ? o.nk || null : b.nick ? [b.nick.word, FMI[b.nick.form], TRI[b.nick.tag]] : null;
    return {
      pid: o.pid, k: o.sd, sur: o.sur !== undefined ? o.sur : b.sur, given: o.gv !== undefined ? o.gv : b.given,
      nick: nk ? { word: nk[0], form: FORMS[nk[1]], tag: TRAITS[nk[2]] } : null, rank: o.rk !== undefined ? o.rk : o.nk === undefined ? b.rank || null : null,
      smell: o.sm !== undefined ? C.SMELLS[o.sm] : b.smell, pres: o.pr !== undefined ? (o.pr ? 'f' : 'm') : o.sd !== undefined ? b.pres : 'm',
      face: o.fc !== undefined ? o.fc : b.face, traits: o.tr ? o.tr.map((i) => TRAITS[i]) : b.traits || [], born: o.bn || 0, town: tw, faction: o.fa || null, seat: o.se || null,
      status: C.STATUS[o.st || 0], bio: (o.bio || []).map((x) => [x[0], C.EVS[x[1]], C.TOWNS[x[2]]]), met: o.mt || 0, tie: !!o.tie, kin: o.kn || null, grave: o.gvz || null,
      seen: o.ls || 0, ref: !!o.rf, og: o.og ? 1 : 0, rec: o.rc || 0, rl: o.rl,
    };
  }
  const encC = (r) => [r.day, r.pid, r.name, r.seat, EVI[r.ev], r.cause, r.by];
  const decC = (a) => ({ day: a[0], pid: a[1], name: a[2], seat: a[3], ev: C.EVS[a[4]], cause: a[5], by: a[6] });
  function encodeAll(w) { return { p: JSON.stringify({ stamp: w.np.stamp, list: Object.keys(w.people).map((k) => encP(w.people[k])) }), c: JSON.stringify({ stamp: w.np.stamp, list: w.chron.map(encC) }) }; }
  function warn() { if (saveWarned) return; saveWarned = true; try { K.log(STR.saveWarn, 'bad'); } catch (e) { /* ignore */ } }
  // game.js 的 save() 先呼叫這裡：人與世間誌拆出去另存（有變動才寫），回傳放回去的函式
  function split(st) {
    const w = st.world; if (!w || !w.people) return null;
    const ppl = w.people, ch = w.chron;
    if (dirty) {
      try { const e = encodeAll(w); localStorage.setItem(KEY_P, e.p); localStorage.setItem(KEY_C, e.c); dirty = false; }
      catch (err) { if (typeof localStorage !== 'undefined') warn(); }
    }
    delete w.people; delete w.chron;
    return () => { w.people = ppl; w.chron = ch; };
  }
  function load(st) {
    const w = st.world; let ok = false;
    try {
      const p = JSON.parse(localStorage.getItem(KEY_P) || 'null'), c = JSON.parse(localStorage.getItem(KEY_C) || 'null');
      if (w.np && p && c && p.stamp === w.np.stamp && c.stamp === w.np.stamp) {
        w.people = {}; p.list.forEach((o) => { const q = decP(o); w.people[q.pid] = q; });
        w.chron = c.list.map(decC); ok = true;
      }
    } catch (e) { ok = false; }
    if (!ok) { delete w.np; build(st); } // 存檔不做舊檔相容：對不上就重建
    dirty = false;
    ensure(); // DEV-FOLK2：舊存檔缺的職位讀檔時就補人（不留到重畫時才補）
  }
  function wipe() { try { localStorage.removeItem(KEY_P); localStorage.removeItem(KEY_C); } catch (e) { /* ignore */ } }

  // 空缺期功能關閉：店打烊、入口暫關（5.3）
  TM.mod('shopHours', (c) => { const B = D.BUILDINGS[c.bid]; if (B && B.npc && vacant(B.npc)) return false; return undefined; });

  // 已綁職位的 NPC：名字跟著現任的人走（日誌、委託、建築提示都讀 D.NPCS[*].name）；沒綁職位的照舊
  // 這是句子裡的稱呼（「找某某」）：匿名、不接姓、首領照舊只寫頭銜（DEV-FOLK2 只改名牌 label）
  Object.keys(D.SEAT_OF).forEach((npc) => {
    const N = D.NPCS[npc], s = SEATS[D.SEAT_OF[npc]]; if (!N || s.fixed) return;
    const named = s.takesSurname && !s.anon && s.tier !== 'head';
    Object.defineProperty(N, 'name', { configurable: true, enumerable: true, get() { const L = S() && S().world && S().world.np ? label(npc) : null; return L && L.full && (named || NP().seats[s.id].p === 0) ? L.full : s.title; } });
  });

  const api = {
    fields: (st) => build(st), load, split, wipe, enter, meet, tick, settle, ensure,
    label, labelText, vacant, canSign, fresh, faceId, seatOf, holderOf, callName, nickStr, ageOf, hasGrave,
    kill, expose, bribe, recommend, plagueDeath, latentGone, journalHtml, tabName: () => STR.tab,
    canTarget, pickable, ageTier, actCls, isKid, checkActs, // SPEC-CHILD（孩童本身在 js/child.js）
    // 測試與模擬用
    _t: { genRaw, genPerson, materialize, encP, decP, encodeAll, popCount, latCount, stream, nameOk, fill, vacate, poolPick, people: () => PPL(), np: () => NP(), touch, emult, meetP, leave,
      addPerson, bio, chron, archive, resolveNick, ensureStrict, townTaken, rename, seatHolder, makeRoom, pickW, poisson, yearP },
  };
  G._attachNpc(api);
  return api;
})();
