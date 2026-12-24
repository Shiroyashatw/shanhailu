'use strict';
/* V2-SA 暴風雪：冬天的連日天象（前兆一天、來襲二到三天、過後三天；SPEC-V2-CAL 第 1 節、第 7 節第 1、2 條），接在 wx.js 那一套上。
 * 排程：舊版 time.js 不能改，這裡用世界種子＋年份自己排（blizYear：純函式，同一個存檔每次一樣），冬第 8–28 日、一個冬天 0–2 次，
 *   不跟同一年舊版排的颶風、寒流（yearSchedule）重疊。包 SHL_TIME 的 wxEventAt、weatherHere、weatherAt、windAt、forecast，
 *   wx.js 的看天色、鎮民提醒、橫幅、時鐘旁的牌子、說明卡、眼下就都認得「暴風雪」。溪口村（map_xikou.js）照舊不吃天象。
 * 來襲：野外看不遠（畫面發白、小地圖只畫身邊、野獸也只看得到 4 格）、腳程、離路每 20 步擲迷路、寒意 +3、沒遮蔽生不起火、乘黃車停駛、
 *   野徑與官道的雪堆、店 15:00 收攤、路人少七成、客棧 ×1.5 可能客滿、灰髯狼到鎮門外、露宿沒遮蔽幾乎一定凍傷（不直接凍死）。
 * 過後三天：積雪腳程、雪地腳印（你追獸、差役追你都 +20%）、河面淺水結冰（3% 裂，城牆、城門一帶不結）、凍僵的旅人、
 *   鎮上的事「鏟雪」「屋頂壓塌」、柴 ×1.5、驅寒湯與棉襖 ×1.3。
 * 存檔 S.wx.bz = { pile { 'se:圖:排': 1 } 清掉的雪堆, tse 擺旅人的那一場, tr [{ m, x, y, st, born }] 旅人, brk ['圖:格'] 裂開的冰, brkE 那是哪一場, step 離路走了幾步 }，缺了就補。
 * 對外：blizYear(seed, y)、blizAtW(seed, wday)、blizLastWinter(t)、bzPh()（ACT_FAST 沒開鉤時是 ''）。
 * 測試鉤照 wx.js：window.WX_FORCE = { event: 'blizzard', phase, day, roll, u }；另有 lastWinter: true/false 蓋過 blizLastWinter。 */
Object.assign(O, { BZ_PILE: 1150, BZ_FROZEN: 1151, BZ_ROOF: 1152 });
ODEF[O.BZ_PILE] = { n: '雪堆', b: true, s: false, l: 0, t: '風颳來的雪堆得齊腰高，把路整個埋了。' };
ODEF[O.BZ_FROZEN] = { n: '凍死的旅人', b: true, s: false, l: 0, t: '蜷在路邊的人，身上蓋了一層雪，已經硬了。' };
ODEF[O.BZ_ROOF] = { n: '壓塌的屋頂', b: false, s: false, l: 0, t: '積雪把屋頂壓垮了，樑和茅草連雪一起塌在屋裡。' };
const BZ = {
  COUNT: [0.27, 0.44, 0.29], FROM: 97, TO: 116, STRIKE: [2, 3], AFTER: 3,   // 一年第幾個天候日（冬＝90–119）：前兆最早冬第 8 日、來襲最晚到冬第 27 日
  VIEW: 4, PACE: { wild: 0.6, road: 0.7 }, PACK: { wild: 0.8, road: 0.9 }, LOST_STEPS: 20, LOST_P: 0.3, COLD: 3, CLOSE: 900, CROWD: 0.3, INN: 1.5, FULL_P: 0.4,
  DIG: [30, 60], DIG_FAT: 6, ICE_P: 0.03, ICE_LOAD: [1, 1, 2, 3], ICE_COLD: 40, TRACK: 1.2, FROST_P: 0.9, FROST_TARP: 0.3, WOLF: 2, TRAV: [1, 3], GIFT: [8, 16],
  PRICE: { omen: { wood: 1.2, ration: 1.2, cotton: 1.2 }, strike: { wood: 1.2, ration: 1.2, cotton: 1.2 }, after: { wood: 1.5, wood_wet: 1.5, soup_qh: 1.3, cotton: 1.3 } }
};
// COUNT 是擲到幾次；擲到兩次時約三成排不進第二場（同年的寒流、颶風占掉日子），所以兩次擲 0.29，排出來一冬兩次約兩成、一次約五成、沒有約三成
const BZ_YD = SHL_DATA.TIME.YEAR_DAYS;
Object.assign(WXST.kinds, { blizzard: '暴風雪' });
WXST.skyOmen.blizzard = '北風轉大，天色鉛灰，雁往南飛——{kind}要來了，怕是要封山。';
WXST.omenTalk.blizzard = '北風轉大了，雲壓得跟鉛一樣，鳥都往南飛。要封山了——明天起怕是一連幾天{kind}，柴、乾糧、棉襖趁今天備齊。';
WX_OMEN_LOG.blizzard = '天色有變：暴風雪的前兆。北風轉成大風，天色鉛灰，鳥往南飛。明天起要連下幾天，店裡的柴、乾糧、棉襖已經有人在搶。';
WX_STRIKE_LOG.blizzard = '暴風雪來了！野外看不出四格遠，離了路容易迷；寒意每小時多 +3，沒遮蔽生不起火；乘黃車停駛，路上積起雪堆；店家 15:00 收攤。';
WX_AFTER_LOG.blizzard = '雪停了，積雪沒化。地上留得住腳印；河面、淺水結了冰，走得過去但會裂；路邊可能有凍僵的人。';
WX_BAN.blizzard = '暴風雪明天要來：囤柴糧、備棉襖，別往野地去';
WX_EV_TIP.blizzard = {
  omen: '北風轉大、天色鉛灰、鳥往南飛。明天起暴風雪，柴、乾糧、棉襖漲兩成。',
  strike: `野外視野 ${BZ.VIEW} 格；腳程野外 ×${BZ.PACE.wild}、路上 ×${BZ.PACE.road}；離路每走 ${BZ.LOST_STEPS} 步可能迷路；寒意每小時 +${BZ.COLD}；沒遮蔽生不起火；乘黃車停駛；野徑、官道有雪堆；店 15:00 收攤，客棧 ×${BZ.INN} 可能客滿；灰髯狼到鎮門外；露宿沒遮蔽幾乎一定凍傷。`,
  after: `積雪：野外腳程 ×${BZ.PACK.wild}；雪地有腳印（追蹤 +20%，差役追你也是）；河面與淺水結冰能走（每格 3% 裂）；路邊有凍僵的旅人；柴 ×1.5、驅寒湯與棉襖 ×1.3。`
};
const BZ_STR = {
  noFire: '暴風雪颳得睜不開眼，沒有遮蔽（油布棚、洞、礦坑口）生不起火。',
  full: '「客官，真對不住，風雪封了路，客房全住滿了。」', lost: '風雪裡辨不清方向，你被帶到了別處。',
  crack: '腳下的冰「喀」一聲裂開，你整個人掉進冰水裡！寒意 +{n}。', frostbite: '風雪裡露宿沒有遮蔽，手腳都凍傷了。', hard: '風雪颳了一夜，棚子裡守著火，難熬，但撐過來了。'
};

/* ---------- 排程：世界種子＋年份（不吃 S.rng、不存檔） ---------- */
const BZ_MEMO = new Map();
function blizYear(seed, y) {
  seed >>>= 0; const key = seed + '|' + y; if (BZ_MEMO.has(key)) return BZ_MEMO.get(key);
  const T = SHL_TIME, Y0 = y * BZ_YD, out = [];
  if (y >= 0) {
    const old = T.yearSchedule(seed, y), u = T.hashK(seed, y, 90), n = u < BZ.COUNT[0] ? 0 : u < BZ.COUNT[0] + BZ.COUNT[1] ? 1 : 2;
    for (let i = 0; i < n; i++) {   // 先擲長度，再在排得進去的起點裡用雜湊挑一個；都排不進去才換長度、再不行就少一次
      const r = y * 64 + i * 16, L0 = BZ.STRIKE[0] + Math.floor(T.hashK(seed, r, 91) * (BZ.STRIKE[1] - BZ.STRIKE[0] + 1));
      for (const len of [L0].concat(BZ.STRIKE.filter(v => v !== L0))) {
        const ok = [];
        for (let s0 = Y0 + BZ.FROM + 1; s0 + len - 1 <= Y0 + BZ.TO; s0++) {
          const e = { kind: 'blizzard', omenStart: s0 - 1, strikeStart: s0, strikeEnd: s0 + len - 1, afterEnd: s0 + len - 1 + BZ.AFTER };
          if (e.afterEnd < Y0 + BZ_YD && !old.concat(out).some(o => e.omenStart <= o.afterEnd + 1 && o.omenStart <= e.afterEnd + 1)) ok.push(e);   // 兩件之間至少隔一日
        }
        const room = (e) => { const L = BZ.STRIKE[0], busy = old.concat(out, [e]); for (let s0 = Y0 + BZ.FROM + 1; s0 + L + BZ.AFTER - 1 < Y0 + BZ_YD && s0 + L - 1 <= Y0 + BZ.TO; s0++) if (!busy.some(o => s0 - 1 <= o.afterEnd + 1 && o.omenStart <= s0 + L - 1 + BZ.AFTER + 1)) return true; return false; };
        const pick = i < n - 1 && ok.some(room) ? ok.filter(room) : ok;   // 還要排第二次：先挑留得下第二次的起點
        if (pick.length) { out.push(pick[Math.floor(T.hashK(seed, r, 92) * pick.length)]); break; }
      }
    }
    out.sort((a, b) => a.omenStart - b.omenStart);
  }
  BZ_MEMO.set(key, out); return out;
}
function blizAtW(seed, wd) {
  if (wd < 0) return null;
  const e = blizYear(seed, Math.floor(wd / BZ_YD)).find(x => wd >= x.omenStart && wd <= x.afterEnd); if (!e) return null;
  const ph = wd < e.strikeStart ? 'omen' : wd <= e.strikeEnd ? 'strike' : 'after';
  return Object.assign({}, e, { phase: ph, day: ph === 'omen' ? wd - e.omenStart + 1 : ph === 'strike' ? wd - e.strikeStart + 1 : wd - e.strikeEnd });
}
// 上一個冬天（去年的冬天）有沒有下過暴風雪：春汛用
function blizLastWinter(t) {
  const f = window.WX_FORCE; if (f && f.lastWinter != null) return !!f.lastWinter;
  if (!S) return false; const y = SHL_TIME.yearOf(t === undefined ? S.t : t) - 1;
  return y >= 0 && blizYear(S.seed, y).length > 0;
}

/* ---------- 包 SHL_TIME：連日天象、天況、風、預報 ---------- */
const bzLive = () => !window.ACT_FAST || !!window.WX_FORCE;   // 同 wx.js：ACT_FAST 沒開鉤時不出暴風雪（舊測試的日子不受影響）
const bzOff = () => !S || mapId() === 'xikou' || !bzLive();   // 溪口村不吃天象（map_xikou.js）
const bzForced = (k) => k in SHL_TIME._forced();
const bzWx = (w, e) => !e || e.kind !== 'blizzard' ? w : e.phase === 'strike' ? 'blizzard' : e.phase === 'omen' ? (/snow|blizzard|rain|downpour/.test(w) ? 'overcast' : w === 'clear' ? 'overcast' : w) : /snow|blizzard|rain|downpour/.test(w) ? 'overcast' : w;   // 前兆鉛灰；過後雪停了
const bzWind = (w, e) => { if (e && e.kind === 'blizzard' && e.phase !== 'after') { w.level = Math.max(w.level, 2); w.dir = 'N'; } return w; };   // 前兆北風轉大風、來襲大風以上
{ const E0 = SHL_TIME.wxEventAt; SHL_TIME.wxEventAt = function (a, b) {
  const r = E0.apply(this, arguments), old = r && r.kind !== 'redmist' ? r : null;   // 季節性的天象優先；紅霧潮讓給暴風雪
  if (b !== undefined) return old || blizAtW(a >>> 0, SHL_TIME.wdayOf(b)) || r;   // 指定種子的問法是純函式：不看 ACT_FAST
  if (bzOff() || bzForced('ev')) return r;
  return old || blizAtW(S.seed >>> 0, SHL_TIME.wdayOf(a)) || r;
}; }
{ const W0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = function (t, loc) {
  const w = W0.apply(this, arguments); if (bzOff() || bzForced('wx')) return w;
  return bzWx(w, SHL_TIME.wxEventAt(t));
}; }
{ const A0 = SHL_TIME.weatherAt; SHL_TIME.weatherAt = function (a, b) {
  const w = A0.apply(this, arguments);
  if (b !== undefined) return bzWx(w, SHL_TIME.wxEventAt(a, b));
  return bzOff() || bzForced('wx') ? w : bzWx(w, SHL_TIME.wxEventAt(a));
}; }
{ const N0 = SHL_TIME.windAt; SHL_TIME.windAt = function (a, b) {
  const w = N0.apply(this, arguments);
  if (b !== undefined) return bzWind(w, SHL_TIME.wxEventAt(a, b));
  if (bzOff()) return w; const f = SHL_TIME._forced(), lv = w.level, dir = w.dir; bzWind(w, SHL_TIME.wxEventAt(a));
  if (f.wind != null) w.level = lv; if (f.dir) w.dir = dir; return w;
}; }
{ const F0 = SHL_TIME.forecast; SHL_TIME.forecast = function (a, b, c) {
  const r = F0.apply(this, arguments), seed = c !== undefined ? a >>> 0 : S ? S.seed >>> 0 : 0; if (c === undefined && bzOff()) return r;
  for (const f of r) {
    if (f.event && f.event.kind !== 'redmist') continue;
    const e = blizAtW(seed, f.wday); if (!e) continue;
    f.event = e; f.weather = bzWx(f.weather, e); f.wind = bzWind(Object.assign({}, f.wind), e);
  }
  return r;
}; }

/* ---------- 查詢與存檔 ---------- */
const bzPh = () => { const e = wxEv(); return e && e.kind === 'blizzard' ? e.phase : ''; };
const bzWild = () => outdoors() && !inTown(P.x, P.y);
function bzS() { const x = wxS(); if (!x.bz) x.bz = {}; const b = x.bz; if (!b.pile) b.pile = {}; if (!b.tr) b.tr = []; if (!b.brk) b.brk = []; if (!b.step) b.step = 0; return b; }
const bzU = () => wxU();

/* ---------- 來襲：寒意、腳程、生火、乘黃車、店、路人、客棧 ---------- */
{ const c0 = wxColdAdd; wxColdAdd = function () { return c0() + (bzPh() === 'strike' && outdoors() ? BZ.COLD : 0); }; }
{ const p0 = wxPaceMul; wxPaceMul = function (road) {
  const ph = bzPh(), k = road ? 'road' : 'wild';
  if (ph === 'strike') return BZ.PACE[k] / ((SHL_DATA.TIME.WX_SPEED[SHL_TIME.weatherHere(S.t)] || {})[k] || 1);   // 合起來剛好 ×0.6（大雪本身的慢算在裡面）
  if (ph === 'after') return BZ.PACK[k];
  return p0(road);
}; }
{ const s0 = wxSnowpack; wxSnowpack = function () { return bzPh() === 'after' || s0(); }; }
{ const f0 = wxFireBlock; wxFireBlock = function () {
  const r = f0(); if (r || bzPh() !== 'strike' || !outdoors() || wxNat() || sheltered() || hasTarp()) return r;
  return BZ_STR.noFire;
}; }
{ const c0 = coachWhy; coachWhy = function () { return bzPh() === 'strike' ? '暴風雪封了路，今天不跑車' : c0(); }; }
{ const c0 = wxCloseAt; wxCloseAt = function (t) { const e = wxLive() && SHL_TIME.wxEventAt(t); return e && e.kind === 'blizzard' && e.phase === 'strike' ? BZ.CLOSE : c0(t); }; }
{ const s0 = wxShut; wxShut = function (sh, t) { const r = s0(sh, t); return r && bzPh() === 'strike' ? '暴風雪' : r; }; }
{ const w0 = wxCrowd; wxCrowd = function () { const m = w0(); return bzPh() === 'strike' ? Math.min(m, BZ.CROWD) : m; }; }
{ const l0 = lodgeCost; lodgeCost = function (n) { const c = l0(n); return bzPh() === 'strike' && townHere() ? Math.round(c * BZ.INN) : c; }; }
const bzFull = () => bzPh() === 'strike' && !!townHere() && !(P.room > S.t) && SHL_TIME.hashK(S.seed >>> 0, day() * 8 + townHere().id.length, 95) < BZ.FULL_P;   // 客滿：一個鎮一天擲一次
{ const r0 = rentRoom; rentRoom = function (e) { if (bzFull()) { log(BZ_STR.full, 'npc'); return false; } return r0(e); }; }
// 插在最前面：時疫的測試認定它那一條是最後一條
PRICE_MULTS.unshift((e, id) => { const ph = bzPh(), T = ph && BZ.PRICE[ph]; return T && T[id] ? T[id] : 1; });
// 露宿：沒遮蔽幾乎一定凍傷；有棚子（或天然遮蔽）加火只是難熬；不直接凍死
SICK_IDS.push('dong'); SICK_MED.soup_qh.dong = 1; SICK_MED.r_ck_ginger.dong = 0;
SKL.dong = { name: '凍傷', g: '凍', base: 0, cure: { main: 'nuan' }, fx: [], light: { pace: 0.85, coldAdd: 1 }, severe: { maxHp: -0.15, hit: -0.1 },
  lightTxt: '腳程降一檔、寒意累積 +1／小時', severeTxt: '生命上限 −15%、命中 −10%', omen: '手指腳趾凍得沒了知覺。', cureTxt: '暖：驅寒湯、薑做的暖藥' };
{ const cs0 = campSleep; campSleep = function () {
  const on = bzPh() === 'strike' && outdoors(), cover = sheltered() || wxNat() || hasTarp(), t0 = S.t;
  cs0();
  if (!on || S.over || S.t - t0 < 120) return;
  const lit = !!fireNear(P.x, P.y);
  if (!cover ? bzU() < BZ.FROST_P : !lit && bzU() < BZ.FROST_TARP) { sickCatch('dong', 1, 'camp'); log(BZ_STR.frostbite, 'bad'); }
  else log(BZ_STR.hard, cover && lit ? 'sys' : 'bad');
}; }
{ const pd0 = playerDie; playerDie = function (cause) { if (P._camp && cause === '嚴寒' && bzPh() === 'strike') { P.hp = 1; return; } return pd0(cause); }; }

/* ---------- 來襲：迷路；過後：腳印、冰面 ---------- */
let BZ_PR = [];   // 腳印 [{ m, x, y, dx, dy, t, b 野獸 }]（只是畫面，不存檔）
function bzPrint(e, x0, y0) {
  if (!outdoors() || (e.x === x0 && e.y === y0)) return;
  BZ_PR.push({ m: CUR_MAP, x: x0, y: y0, dx: e.x - x0, dy: e.y - y0, t: S.t, b: e.k === 'mon' ? 1 : 0 }); if (BZ_PR.length > 240) BZ_PR.shift();
}
{ const tm0 = tryMove; tryMove = function (dx, dy, atk) {
  const x0 = P.x, y0 = P.y, r = tm0(dx, dy, atk);
  if (r && !atk && !S.over && (P.x !== x0 || P.y !== y0)) bzStepped(x0, y0);
  return r;
}; }
{ const mt0 = monTurn; monTurn = function (e) { const x0 = e.x, y0 = e.y; mt0(e); if (BZ_SNOW && !e.dun) bzPrint(e, x0, y0); }; }
function bzStepped(x0, y0) {
  const ph = bzPh(); if (!ph || ph === 'omen') return;
  bzPrint(P, x0, y0);
  const x = bzS(), k = K(P.x, P.y);
  if (ph === 'strike' && bzWild() && !ROAD[k] && mapId() !== 'xikou') {
    x.step++; if (x.step % BZ.LOST_STEPS === 0 && wxRoll(BZ.LOST_P)) bzLost();
  }
  if (ph === 'after' && BZ_ICE && BZ_ICE_M === CUR_MAP && BZ_ICE[k] && wxRoll(BZ.ICE_P * BZ.ICE_LOAD[loadTier()])) bzFall(k);
}
function bzLost() {
  wxLost(); if (S.over) return;
  const c = [];
  for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) {
    const x = P.x + dx, y = P.y + dy, d = Math.abs(dx) + Math.abs(dy); if (d < 5 || d > 9 || !inb(x, y)) continue;
    if (passable(x, y) && !inTown(x, y) && !ROAD[K(x, y)] && !entAt(x, y) && !(BZ_ICE && BZ_ICE[K(x, y)])) c.push([x, y]);
  }
  if (c.length) { const p = c[Math.floor(bzU() * c.length) % c.length]; P.x = p[0]; P.y = p[1]; P._path = null; }
  log(BZ_STR.lost, 'bad'); UI.refresh();
}
// 冰面：過後三天，河與淺水結冰（玩家與同伴走得過）；鎮的外框四格內、城牆三格內不結（不能繞過城門進城）
let BZ_ICE = null, BZ_ICE_M = '', BZ_ICEK = '';
const BZ_WALLO = (o) => (o >= O.WALL_H && o <= O.WALL_R) || o === O.WIN_H || o === O.WIN_S || o === O.PALISADE || o === O.DOOR;
const bzWater = (g) => g === G.WATER || (G.SHALLOW !== undefined && g === G.SHALLOW) || (G.FORD !== undefined && g === G.FORD);
function bzIceSync() {
  const on = S && P && bzPh() === 'after' && outdoors() && mapId() !== 'xikou';
  if (!on) { BZ_ICE = null; BZ_ICE_M = ''; BZ_ICEK = ''; return; }
  const b = bzS(), key = CUR_MAP + ':' + b.brk.length; if (key === BZ_ICEK && BZ_ICE_M === CUR_MAP) return;
  const A = new Uint8Array(MW * MH), T = MAPS[CUR_MAP].town, brk = new Set(b.brk.filter(s => s.startsWith(CUR_MAP + ':')).map(s => +s.split(':')[1]));
  for (let k = 0; k < MW * MH; k++) {
    if (!bzWater(GR[k]) || BIN[k] >= 0 || brk.has(k)) continue;
    const x = k % MW, y = (k / MW) | 0;
    if (T && [T.rect].concat(T.ext || []).some(r => x >= r[0] - 4 && x <= r[2] + 4 && y >= r[1] - 4 && y <= r[3] + 4)) continue;
    let wall = false; for (let dy = -3; dy <= 3 && !wall; dy++) for (let dx = -3; dx <= 3; dx++) if (inb(x + dx, y + dy) && BZ_WALLO(OB[K(x + dx, y + dy)])) { wall = true; break; }
    if (!wall) A[k] = 1;
  }
  BZ_ICE = A; BZ_ICE_M = CUR_MAP; BZ_ICEK = key;
}
{ const p0 = passable; passable = function (x, y, e) {
  if (BZ_ICE && BZ_ICE_M === CUR_MAP && (!e || e.follow) && x >= 0 && y >= 0 && x < MW && y < MH && BZ_ICE[y * MW + x]) { const o = OB[y * MW + x]; return !o || !ODEF[o] || !ODEF[o].b; }
  return p0(x, y, e);
}; }
{ const tm0 = tryMove; tryMove = function (dx, dy, atk) {   // game.js 撞水先擋了「水太深」：冰面上不擋
  const k = K(P.x + dx, P.y + dy), ice = BZ_ICE && BZ_ICE_M === CUR_MAP && inb(P.x + dx, P.y + dy) && BZ_ICE[k] && !entAt(P.x + dx, P.y + dy);
  if (!ice) return tm0(dx, dy, atk);
  const g = GR[k]; GR[k] = G.SAND; try { return tm0(dx, dy, atk); } finally { GR[k] = g; }
}; }
{ const w0 = wxPace; wxPace = function () { const v = w0(), k = K(P.x, P.y), g = GPACE[GR[k]]; return BZ_ICE && BZ_ICE_M === CUR_MAP && BZ_ICE[k] && g ? v / g : v; }; }   // 冰上不算涉水
function bzFall(k) {
  const b = bzS(); b.brk.push(CUR_MAP + ':' + k); bzIceSync();
  P.cold = clamp((P.cold || 0) + BZ.ICE_COLD, 0, 100);
  UI.float(P.x, P.y, '喀啦！', '#bfe4ff'); edgeFlash('rgba(150,200,240,.7)'); UI.emote(P, '!'); UI.stopAuto();
  log(BZ_STR.crack.replace('{n}', BZ.ICE_COLD), 'bad');
  let best = null;
  for (let r = 1; r <= 8 && !best; r++) for (let dy = -r; dy <= r && !best; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = P.x + dx, y = P.y + dy; if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !inb(x, y) || bzWater(GR[K(x, y)]) || !passable(x, y) || entAt(x, y)) continue;
    best = [x, y]; break;
  }
  if (best) { P.x = best[0]; P.y = best[1]; P._path = null; log('你手腳並用爬上了岸，渾身濕透。', 'bad'); }
  passTime(20, {}); UI.refresh();
}

/* ---------- 過後：追蹤、差役追你 +20% ---------- */
const bzSnowNow = () => bzPh() === 'after' && bzWild();
{ const t0 = trackLair; trackLair = function (i, go) {
  const r = t0(i, go); if (go && bzSnowNow() && S.trk && S.trk.until > S.t && !S.trk.bz) { S.trk.until = S.t + Math.round((S.trk.until - S.t) * BZ.TRACK); S.trk.bz = 1; log('雪地上的腳印一路清清楚楚，好追得多。', 'good'); }
  return r;
}; }
{ const m0 = miniMon; miniMon = function (e) { const r = m0(e); return r || !bzSnowNow() || mdist(e, P) > Math.round(8 * BZ.TRACK) ? r : ['#ff5a4a', 1]; }; }
{ const F = LAW.CHECK.flee, a0 = F.a; Object.defineProperty(F, 'a', { get() { return S && P && bzPh() === 'after' && outdoors() ? a0 / BZ.TRACK : a0; }, configurable: true }); }   // 雪地留腳印：甩開差役的底子少兩成
{ const g0 = guardTurn; guardTurn = function (e) {
  const r = g0(e); if (r || !e._law || P.wanted < 1 || !(bzPh() === 'after' && outdoors())) return r;
  const d = mdist(e, P); if (d > 14 && d <= Math.round(14 * BZ.TRACK)) { stepTo(e, P.x, P.y); e._law = 1; return true; }   // 照著腳印多追一段
  return r;
}; }

/* ---------- 雪堆（來襲與過後；跟颶風的倒木同一套）：灰窯原五處野徑、官道兩處 ---------- */
const BZ_PILES = { wild: WX_LOGS, guandao: [[[66, 38], [66, 39], [66, 40]], [[96, 38], [96, 39], [96, 40]]] };
const BZ_PILE_AT = { wild: WX_LOG_AT, guandao: ['官道（驛站西邊）', '官道（往十里亭）'] };
let BZ_ROWS = null, BZ_ROWK = '';
const bzPileKey = () => { const e = wxEv(); return e && e.kind === 'blizzard' && e.phase !== 'omen' && BZ_PILES[CUR_MAP] ? e.strikeEnd + ':' + CUR_MAP : ''; };
const bzFree = (x, y) => { if (!inb(x, y)) return false; const k = K(x, y), o = OB[k]; return (!o || o === O.BZ_PILE || (ODEF[o] && ODEF[o].b === false && !NODE_AT[k])) && passable(x, y) && !ROAD[k] && BIN[k] < 0 && !bzWater(GR[k]); };
function bzPileRows() {
  const key = bzPileKey(); if (!key) return null; if (BZ_ROWK === key && BZ_ROWS) return BZ_ROWS;
  BZ_ROWK = key;
  BZ_ROWS = BZ_PILES[CUR_MAP].map(L0 => {
    const L = L0.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), hz = L.every(c => c[1] === L[0][1]), row = L.slice();
    for (const s of [-1, 1]) { const end = s < 0 ? L[0] : L[L.length - 1]; for (let n = 1; n <= WX_LOG_EXT; n++) { const x = end[0] + (hz ? s * n : 0), y = end[1] + (hz ? 0 : s * n); if (!bzFree(x, y)) break; row.push([x, y]); } }
    return { hz, cells: row.sort((a, b) => a[0] - b[0] || a[1] - b[1]) };
  });
  return BZ_ROWS;
}
const bzPileIdx = (k) => (BZ_ROWS || []).findIndex(r => r.cells.some(([x, y]) => K(x, y) === k));
function bzClearPile(i) {
  const key = bzPileKey(); if (!key || S.over) return;
  const sh = countItem('shovel') || countItem('hoe'), m = BZ.DIG[sh ? 0 : 1];
  if (!passTime(m, { fat: BZ.DIG_FAT * 60 / m })) { log('鏟到一半有東西靠近，先停了手。', 'bad'); return; }
  bzS().pile[key + ':' + i] = 1; bzSync(); gainProf('fuz', 2);
  log(`${sh ? '拿鏟子' : '徒手'}花了${m === 60 ? ' 1 小時' : '半小時'}，把${(BZ_PILE_AT[CUR_MAP] || [])[i] || '路'}上的雪堆鏟開了。`, 'good'); UI.float(P.x, P.y, '路通了', '#9fe07f'); UI.refresh();
}
Object.assign(ODEF[O.BZ_PILE], {
  use(x, y, k) { const i = bzPileIdx(k); if (i < 0) return; const sh = countItem('shovel') || countItem('hoe'); actRing(BZ.DIG[sh ? 0 : 1], '鏟雪', () => bzClearPile(i)); },
  hint() { const sh = countItem('shovel') || countItem('hoe'); return { how: '撞上去', act: '鏟雪', t: sh ? '半小時' : '1 小時（徒手）', st: sh ? '' : '有鏟子只要半小時・' + (whereBuy('shovel') || '天星分號有賣'), off: false }; }
});
ITEMS.shovel = { n: '鏟子', t: 'tool', v: 4, w: 3, ic: 'fm_hoe', desc: '鐵頭木柄的鏟子。暴風雪後鏟雪堆、鏟雪的活，有它只要一半的時間。' };
SHOPS.hy_market.stock.push(['shovel', 2, 8]); if (SHOPS.dy_market) SHOPS.dy_market.stock.push(['shovel', 2, 9]);

/* ---------- 凍僵的旅人（過後第一天，灰窯原的路邊 1–3 位） ---------- */
DEF.bz_trav = { id: 'bz_trav', n: '凍僵的旅人', role: '趕路的人', job: 'drifter', temper: 'quiet', lvl: 1, look: { head: 'hat', hair: '#3a3028', skin: 2, body: 'robe', cloth: '#6a5e50', trim: '#4a4038', hat: '#8a7a5a' }, pos: [0, 0], sched: [[0, 0, 0, 0]], lines: ['……冷……'] };
function bzTravPlan() {
  const b = bzS(), e = wxEv(); if (!e || e.kind !== 'blizzard' || e.phase !== 'after' || CUR_MAP !== 'wild' || b.tse === e.strikeEnd) return;
  b.tse = e.strikeEnd; b.tr = [];
  const seed = (S.seed >>> 0) ^ e.strikeEnd, gate = [GATE_X, TOWN[3]], cand = [];
  for (let k = 0; k < MW * MH; k++) {
    if (!ROAD[k] || OB[k]) continue; const x = k % MW, y = (k / MW) | 0; if (inTown(x, y) || Math.abs(x - gate[0]) + Math.abs(y - gate[1]) < 14) continue;
    const side = DIRS.map(([dx, dy]) => [x + dx, y + dy]).find(([a, c]) => inb(a, c) && !ROAD[K(a, c)] && !OB[K(a, c)] && !NODE_AT[K(a, c)] && passable(a, c) && !bzWater(GR[K(a, c)]) && !inTown(a, c));
    if (side) cand.push([SHL_TIME.hashK(seed, k, 96), side]);
  }
  cand.sort((a, b) => a[0] - b[0]);
  const n = BZ.TRAV[0] + Math.floor(SHL_TIME.hashK(seed, 1, 97) * (BZ.TRAV[1] - BZ.TRAV[0] + 1));
  for (const [, [x, y]] of cand) { if (b.tr.length >= n) break; if (b.tr.some(t => Math.abs(t.x - x) + Math.abs(t.y - y) < 15)) continue; b.tr.push({ m: 'wild', x, y, st: 'alive', born: SHL_TIME.wdayOf(S.t) }); }
}
function bzTravTick() {   // 隔天（下一個天候日）還沒人救：成了屍首；屍首擺到過後再五天
  const b = bzS(), wd = SHL_TIME.wdayOf(S.t);
  for (const t of b.tr) { if (t.st === 'alive' && wd > t.born) { t.st = 'dead'; if (CUR_MAP === 'wild' && !P._away) log('路邊那個凍僵的人，沒能熬過這一夜。', 'bad'); } }
  if (b.tr.length && b.tse !== undefined && wd > b.tse + BZ.AFTER + 5) b.tr = b.tr.filter(t => t.st === 'alive');
}
function bzTravEnts() {
  if (CUR_MAP !== 'wild') return;
  const b = bzS(), now = performance.now();
  for (const e of S.ents) if (e.bz === 'trav' && !e.dead) { const t = b.tr[e.bi]; if (!t || t.st !== 'alive' || t.x !== e.at[0] || t.y !== e.at[1]) { if (!(e.bzT && now - e.bzT < 2400)) e.dead = 1; } }
  S.ents = S.ents.filter(e => !(e.bz === 'trav' && e.dead));
  b.tr.forEach((t, i) => {
    if (t.st !== 'alive' || S.ents.some(e => e.bz === 'trav' && e.bi === i)) return;
    if (P.x === t.x && P.y === t.y) return;
    const m = mkNpc(DEF.bz_trav); Object.assign(m, { id: 'bzt' + i + '_' + b.tse, bz: 'trav', bi: i, at: [t.x, t.y], x: t.x, y: t.y, gold: 0, inv: [], down: { how: 'frost' }, ko: 1e9 });
    S.ents.push(m);
  });
}
{ const ob0 = outBack; outBack = function (t0) { const keep = S.ents.filter(e => e.bz).map(e => [e, e.x, e.y]); ob0(t0); for (const [e, x, y] of keep) { e.x = x; e.y = y; } }; }
HB.bz_save = ['soup_qh', '救人']; HB.bz_bye = ['a_retreat', '走開'];
const bzSaveNeed = () => { const s = countItem('soup_qh'), w = countItem('wood') + countItem('wood_wet') >= 2 || !!fireNear(P.x, P.y); return !s ? needItem('soup_qh', '客棧的熱湯不能帶走，藥鋪、自己煮') : !w ? '缺柴 2 根・撿柴或客棧買' : ''; };
function bzTravHead(e) {
  closePanel(); const need = bzSaveNeed();
  headOpen({ kind: 'ent', e, line: '他蜷在雪裡，嘴唇發紫，眼睛半睜著：「……冷……」',
    rows() { return [[{ act: 'bz_save', label: '救人', extra: need || '生火＋驅寒湯・1 小時', dis: !!need }, { act: 'bz_bye', label: '走開' }]]; },
    on: { bz_save() { if (!bzSaveNeed()) actRing(60, '救人', () => bzSave(e)); }, bz_bye() { headClose(); } } });
}
function bzSave(e) {
  const b = bzS(), t = b.tr[e.bi]; if (!t || t.st !== 'alive' || bzSaveNeed()) return false;
  if (!fireNear(P.x, P.y)) { if (countItem('wood') >= 2) takeItems('wood', 2); else { const d = Math.min(2, countItem('wood')); if (d) takeItems('wood', d); takeItems('wood_wet', 2 - d); } }
  takeItems('soup_qh', 1); passTime(60, {}); if (S.over) return false;
  t.st = 'saved'; e.down = null; e.ko = 0; e.st = 'n'; e.bzT = performance.now();
  const g = ri(BZ.GIFT[0], BZ.GIFT[1]); P.gold += g; lawDeed('alms', true); favorAdd(2, 'bliz');
  say(e, '「……救命之恩……這點錢您收下。」'); log(`你生起火，餵他喝下熱湯。他緩過來了，硬塞給你 ${g} 兩謝禮。`, 'good'); UI.refresh(); return true;
}
if (!FV_STR.why.bliz) FV_STR.why.bliz = '風雪裡救人';
// 屍首：收屍（1 小時，善行）或翻他的背包（翻屍：比盜墓輕，被看見才記）
DEED.bz_rifle = { cls: 'evil', base: 2 }; DEED_N.bz_rifle = '翻屍';
function bzCorpse(k) {
  const b = bzS(), t = b.tr.find(q => q.st === 'dead' && K(q.x, q.y) === k); if (!t) return;
  ACT_AT = [t.x, t.y];
  headOpen({ kind: 'obj', title: '凍死的旅人', text: '蜷在路邊，身上蓋著一層雪，已經硬了。', opts: [
    { label: '收屍（1 小時）', fn: () => actRing(60, '收屍', () => { passTime(60, {}); if (S.over) return; t.st = 'buried'; lawDeed('bury_corpse', true); favorAdd(FV.DEED.bury_corpse, 'bury_corpse'); bzSync(); log('你把他挪到路邊，用雪和石塊蓋好，插了根樹枝當記號。', 'good'); UI.refresh(); }) },
    { label: '翻他的背包（被看見算翻屍）', cls: 'crime', fn: () => actRing(20, '翻背包', () => { passTime(20, {}); if (S.over) return; t.st = 'looted'; const g = ri(3, 12); P.gold += g; addItem('ration', 1); const ws = witnesses(); if (ws.length) crime('bz_rifle', { seenBy: ws }); bzSync(); log(`你從他的背包裡翻出 ${g} 兩和一塊乾糧。${ws.length ? '路過的人看見了。' : '四下沒有人。'}`, 'crime'); UI.refresh(); }, { crime: 1 }) },
    { label: '離開', fn: () => headClose() }] });
}
Object.assign(ODEF[O.BZ_FROZEN], { use(x, y, k) { bzCorpse(k); }, hint: () => ({ how: '撞上去', act: '收屍或翻背包', t: '1 小時／20 分鐘', st: '收屍是善行・翻背包被看見算翻屍', off: false }) });
{ const ui0 = UI.interact; UI.interact = (e) => { if (e.bz === 'trav' && e.down) return bzTravHead(e); return ui0(e); }; }

/* ---------- 灰髯狼到鎮門外（來襲；有鎮的戶外圖，鎮門外 4–9 格） ---------- */
function bzWolves() {
  const T = townHere(), on = bzPh() === 'strike' && T && outdoors() && mapId() !== 'xikou', ws = S.ents.filter(e => e.bzw && !e.dead);
  if (!on) { for (const e of ws) if (!e.aw && !(mdist(e, P) < 12 && los(e.x, e.y, P.x, P.y))) e.dead = 1; return; }
  for (let n = ws.length, i = 0; n < BZ.WOLF && i < 40; i++) {
    const g = T.gates[i % T.gates.length], x = g[0] + Math.round((rnd() - .5) * 18), y = g[1] + Math.round((rnd() - .5) * 18), d = Math.abs(x - g[0]) + Math.abs(y - g[1]);
    if (d < 4 || d > 9 || !inb(x, y) || inTown(x, y) || !passMon(x, y) || entAt(x, y) || (P.x === x && P.y === y) || (mdist({ x, y }, P) < 10 && los(x, y, P.x, P.y))) continue;
    const e = spawnFoe('wolf', x, y); e.bzw = 1; n++;
  }
}

/* ---------- 每步：說話以外的事（wx.js 的 wxTick 先跑：階段的話、橫幅） ---------- */
let BZ_SNOW = false;
function bzSync() {
  if (!S || !OB || !P) return;
  if (!OBJSPR[O.BZ_PILE]) bzSprites();
  const ph = bzPh(); BZ_SNOW = !!ph && ph !== 'omen' && outdoors();
  bzIceSync();
  if (ph === 'after') { const e = wxEv(), b = bzS(); if (b.brkE !== e.strikeEnd) { b.brkE = e.strikeEnd; b.brk = []; } bzTravPlan(); }   // 新的一場：上一場裂開的冰不算
  bzTravTick(); bzTravEnts();
  const want = new Map(), rows = bzPileRows(), key = bzPileKey(), b = bzS();
  if (rows) rows.forEach((r, i) => { if (b.pile[key + ':' + i]) return; r.cells.forEach(([x, y], j) => want.set(K(x, y), [O.BZ_PILE, r.cells.length === 1 ? 3 : j === 0 ? 0 : j === r.cells.length - 1 ? 2 : 1])); });
  if (CUR_MAP === 'wild') for (const t of b.tr) if (t.st === 'dead') want.set(K(t.x, t.y), [O.BZ_FROZEN, (t.x + t.y) % 2]);
  bzPlace(want);
}
let BZ_KS = [];   // 寫進地圖的格：[k, o, 原本的 o, 原本的 OVAR, 圖]
function bzPlace(want, KS) {   // KS：這一套寫過的格（雪封 evt_snow.js 也用）
  KS = KS || BZ_KS;
  for (let i = KS.length - 1; i >= 0; i--) {
    const [k, o, o0, v0, m] = KS[i];
    if (m !== CUR_MAP) { KS.splice(i, 1); continue; }
    const w = want.get(k);
    if (w && w[0] === o && OB[k] === o) { OVAR[k] = w[1]; want.delete(k); continue; }
    if (OB[k] === o) { OB[k] = o0; if (v0 === undefined) delete OVAR[k]; else OVAR[k] = v0; }
    KS.splice(i, 1);
  }
  for (const [k, [o, v]] of want) {
    const o0 = OB[k]; if (o0 && o0 !== o && !(ODEF[o0] && ODEF[o0].b === false && !NODE_AT[k])) continue;
    if (ODEF[o].b && (entAt(k % MW, (k / MW) | 0) || K(P.x, P.y) === k)) continue;   // 有人站著：等他走開
    KS.push([k, o, o0 === o ? 0 : o0, OVAR[k], CUR_MAP]); OB[k] = o; OVAR[k] = v;
  }
}
function bzTick(o) {
  if (!S || S.over || !P) return;
  bzSync();
  if (S.t % 60 === 0) bzWolves();
}
{ const tp0 = tickPlayer; tickPlayer = function (o) { tp0(o); bzTick(o || {}); }; }
// 眼下：來襲時那一句
{ const gn0 = gdNow; gdNow = function () { const r = gn0(); if (bzPh() === 'strike') for (const x of r) if (/^暴風雪來襲中/.test(x.text)) x.text = '暴風雪來襲中：待在鎮上，出城別離路'; return r; }; }

/* ---------- 畫：雪堆、凍死的旅人、壓塌的屋頂 ---------- */
function bzSprites() {
  const sn = (g, x, y, w, h) => { R(g, '#a8b8cc', x, y + h - 1, w, 1); R(g, '#e8eef6', x, y, w, h - 1); R(g, '#ffffff', x + 1, y, Math.max(1, w - 3), 1); };
  // 雪堆：0 左端、1 中間、2 右端、3 單獨一堆；一團團起伏的白，南緣藍影
  defObj(O.BZ_PILE, 16, 18, 4, 1, (g, v) => {
    R(g, 'rgba(60,80,120,.25)', 0, 15, 16, 3);
    const L = v === 0 || v === 3 ? 3 : 0, Rr = v === 2 || v === 3 ? 3 : 0;
    for (let x = L; x < 16 - Rr; x++) {   // 起伏的雪：兩端圓下去、中間一高一低（拼起來的地方高度一樣）
      const e = Math.min(L ? x - L : 9, Rr ? 15 - Rr - x : 9), top = 9 + Math.round(1.6 * Math.sin(Math.PI * x / 15 * (v === 1 ? 2 : 1))), h = Math.min(3 + e * 2, top);
      R(g, OUT, x, 15 - h, 1, h + 1); R(g, '#b8c8da', x, 16 - h, 1, h); R(g, '#e4ecf6', x, 16 - h, 1, Math.max(1, h - 4)); R(g, '#ffffff', x, 16 - h, 1, 1);
    }
    if (v === 1) { R(g, '#5a4a3a', 7, 4, 1, 4); R(g, '#eef3fa', 6, 4, 3, 1); }   // 埋在雪裡的路標樁
  });
  // 凍死的旅人：雪下面一個人形，露出斗笠邊與一隻手
  defObj(O.BZ_FROZEN, 16, 14, 2, 1, (g, v) => {
    R(g, 'rgba(60,80,120,.25)', 1, 11, 14, 3);
    for (let x = 1; x < 15; x++) { const h = Math.min(2 + Math.min(x - 1, 14 - x) * 2, 6 + (x > 5 && x < 10 ? 1 : 0)); R(g, OUT, x, 11 - h, 1, h + 1); R(g, '#c8d6e6', x, 12 - h, 1, h - 1); R(g, '#eef3fa', x, 12 - h, 1, Math.max(1, h - 3)); }   // 人形的雪丘
    R(g, '#6a5e50', 4 + v, 9, 7, 2); R(g, '#4a4038', 4 + v, 10, 7, 1);   // 雪沒蓋住的衣角
    const hx = v ? 11 : 1; R(g, OUT, hx, 3, 4, 3); R(g, '#8a7a5a', hx, 3, 4, 2); R(g, '#eef3fa', hx + 1, 3, 2, 1);   // 斗笠
    R(g, '#d8c0b0', v ? 2 : 12, 10, 2, 1); R(g, '#a8b8d0', v ? 2 : 12, 11, 2, 1);   // 發青的手
  });
  // 壓塌的屋頂：斷樑、茅草、一堆雪
  defObj(O.BZ_ROOF, 16, 18, 2, 1, (g, v) => {
    R(g, 'rgba(20,16,30,.3)', 0, 14, 16, 4);
    R(g, '#8a7048', 1, 9, 14, 6); R(g, '#b8a070', 2, 9, 12, 4); for (let x = 2; x < 14; x += 2) R(g, '#9a8050', x, 10 + (x % 4 ? 1 : 0), 1, 3);   // 塌下來的茅草一大片
    const beam = (x0, y0, x1, y1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); R(g, OUT, x - 1, y - 1, 3, 4); } for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); R(g, '#7a4e2a', x, y, 1, 2); R(g, '#a06a3a', x, y, 1, 1); } };
    if (v) { beam(1, 3, 14, 12); beam(2, 13, 13, 6); } else { beam(0, 10, 15, 4); beam(3, 2, 11, 14); }   // 兩根斷樑交叉
    sn(g, 1, 12, 7, 3); sn(g, 9, 11, 6, 4); sn(g, v ? 9 : 4, v ? 4 : 3, 4, 2);   // 連雪一起塌下來
    R(g, '#d8c090', v ? 4 : 11, 7, 2, 1); R(g, '#d8c090', v ? 12 : 3, 14, 2, 1);   // 碎木屑
  });
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); bzSprites(); }; }

/* ---------- 畫：積雪（來襲與過後整片鋪）、冰面、腳印、凍僵的人、來襲的白茫茫與斜雪、小地圖 ---------- */
{ const f0 = wxFrame; wxFrame = function (now) { f0(now); if (!S || !P) return; bzSync(); if (BZ_SNOW && WXR.on) WXR.snow = 1; BZR.on = 1; }; }
const BZR = { on: 0 };
{ const DO0 = drawObj; drawObj = function (o, x, y, k, fr) {
  if (BZR.on) { BZR.on = 0; if (WXR.snow) { const d = WXR.snow === 2; WXR.snow = 0; wxSnowDraw(d); } if (BZ_SNOW) bzGround(); }   // 先鋪雪，冰面與腳印畫在雪上
  return DO0(o, x, y, k, fr);
}; }
function bzGround() {
  const x0 = Math.max(0, camx >> 4), x1 = Math.min(MW - 1, (camx + VW) >> 4), y0 = Math.max(0, camy >> 4), y1 = Math.min(MH - 1, (camy + VH) >> 4);
  if (BZ_ICE && BZ_ICE_M === CUR_MAP) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!BZ_ICE[K(x, y)]) continue; const sx = x * 16 - camx, sy = y * 16 - camy;
    R(vg, 'rgba(196,222,238,.86)', sx, sy, 16, 16);
    R(vg, 'rgba(236,246,252,.7)', sx + ((h2(x, y, 1151) * 8) | 0), sy + 3, 6, 1); R(vg, 'rgba(236,246,252,.55)', sx + 2, sy + 10 + ((h2(x, y, 1152) * 4) | 0), 9, 1);   // 冰面的反光
    if (h2(x, y, 1153) < .35) { const cx = sx + 3 + ((h2(x, y, 1154) * 9) | 0), cy = sy + 4 + ((h2(x, y, 1155) * 7) | 0); for (let i = 0; i < 5; i++) R(vg, 'rgba(110,150,180,.7)', cx + i, cy + ((i * 3 + x) % 3) - 1, 1, 1); }   // 冰紋
    if (!BZ_ICE[K(x, y - 1)] && !bzWater(GR[K(x, y - 1)])) R(vg, 'rgba(120,150,180,.6)', sx, sy, 16, 1);   // 岸邊一線影
  }
  if (bzS().brk.length) for (const s of bzS().brk) { const [m, kk] = s.split(':'); if (m !== CUR_MAP) continue; const x = +kk % MW, y = (+kk / MW) | 0, sx = x * 16 - camx, sy = y * 16 - camy; if (sx < -16 || sy < -16 || sx > VW || sy > VH) continue;
    R(vg, 'rgba(20,40,70,.55)', sx + 2, sy + 3, 12, 10); for (const [a, c] of [[1, 2], [12, 3], [3, 12], [11, 11]]) R(vg, '#dcecf6', sx + a, sy + c, 3, 2); }   // 裂開的冰窟窿與碎冰
  const fresh = bzPh() === 'strike' ? 90 : 1440 * 3;   // 來襲時腳印一下就被新雪蓋掉
  for (const p of BZ_PR) {
    if (p.m !== CUR_MAP || S.t - p.t > fresh) continue; const sx = p.x * 16 - camx, sy = p.y * 16 - camy; if (sx < -16 || sy < -16 || sx > VW || sy > VH) continue;
    const a = Math.max(.3, .8 * (1 - (S.t - p.t) / fresh)), c = `rgba(70,88,122,${a})`, hz = p.dx !== 0;
    if (p.b) { for (const [u, w] of hz ? [[2, 5], [7, 9], [12, 5]] : [[5, 2], [9, 7], [5, 12]]) { R(vg, c, sx + u, sy + w, 2, 2); R(vg, c, sx + u - 1, sy + w - 1, 1, 1); R(vg, c, sx + u + 2, sy + w - 1, 1, 1); } }   // 獸爪：一團帶兩點
    else for (const [u, w] of hz ? [[1, 5], [6, 9], [11, 5]] : [[5, 1], [9, 6], [5, 11]]) R(vg, c, sx + u, sy + w, hz ? 3 : 2, hz ? 2 : 3);   // 靴印：左右交錯
  }
}
// 凍僵的人：照被打倒的橫躺畫，身上撒一層雪、臉發青
WK_DRAW.push((e, p, now) => {
  if (e.bz !== 'trav' || !e.down) return false;
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy);
  R(vg, 'rgba(60,80,120,.3)', sx + 1, sy + 12, 14, 2);
  vg.save(); vg.translate(sx + 8, sy + 5); vg.rotate(-Math.PI / 2); vg.drawImage(charSprite(eLook(e)), -8, -8); vg.restore();
  R(vg, 'rgba(200,220,245,.35)', sx + 1, sy + 4, 14, 7);
  for (const [a, c] of [[2, 4], [6, 5], [10, 4], [13, 6], [4, 8], [9, 9], [12, 9]]) R(vg, '#ffffff', sx + a, sy + c, 2, 1);
  if (((now / 900) | 0) % 2) R(vg, 'rgba(230,240,255,.8)', sx + 14, sy + 2, 1, 1);   // 一縷白氣：還有氣
  return true;
});
// 來襲：密的斜雪、白茫茫（野外只看得到身邊 4 格，鎮上淡一些），畫面邊緣發白
{ const P0 = wxParticles; wxParticles = function (now, na, wx) {
  P0(now, na, wx);
  if (bzPh() === 'omen' && outdoors()) { vg.fillStyle = 'rgba(62,72,92,.18)'; vg.fillRect(0, 0, VW, VH); }   // 前兆：天色鉛灰
  if (bzPh() !== 'strike' || !outdoors()) return;
  const wild = bzWild(), s0 = typeof wxSlant === 'function' ? wxSlant() : 0, s = Math.abs(s0) > 1 ? s0 : 1.9, SW = VW + 60, SH = VH + 40;
  for (let i = 0; i < 520; i++) {   // 一道道被風拉長的雪
    const near = h2(i, 4, 1160) < .3, sp = (.11 + h2(i, 3, 1160) * .06) * (near ? 1.5 : 1), fy = h2(i, 2, 1160) * SH + now * sp, y = Math.round(((fy - camy) % SH + SH) % SH - 20);
    const x = Math.round(((h2(i, 1, 1160) * SW - camx - fy * s) % SW + SW) % SW - 30), len = near ? 5 : 3, dx = -Math.sign(s);
    vg.fillStyle = `rgba(255,255,255,${near ? .85 : .55})`;
    for (let j = 0; j < len; j++) vg.fillRect(x + dx * j * 2, y - j, near ? 2 : 1, 1);
  }
  const cx = Math.round(rpos(P, now)[0] * 16 + 8 - camx), cy = Math.round(rpos(P, now)[1] * 16 + 6 - camy), r0 = (wild ? BZ.VIEW : 7) * 16, r1 = r0 + (wild ? 40 : 90);
  const gr = vg.createRadialGradient(cx, cy, r0 * .55, cx, cy, r1), a = wild ? .97 : .55;
  gr.addColorStop(0, 'rgba(232,238,246,0)'); gr.addColorStop(.6, `rgba(232,238,246,${a * .7})`); gr.addColorStop(1, `rgba(236,242,248,${a})`);
  vg.fillStyle = gr; vg.fillRect(0, 0, VW, VH);
  for (let i = 0; i < 14; i++) {   // 一團團被風捲過去的雪霧
    const w = 60 + h2(i, 1, 1161) * 80, xx = ((h2(i, 2, 1161) * (VW + w) - now * (.05 + h2(i, 3, 1161) * .04) * Math.sign(s) * -1) % (VW + w) + VW + w) % (VW + w) - w, yy = h2(i, 4, 1161) * VH;
    vg.save(); vg.translate(xx, yy); vg.scale(2.2, .5); const g2 = vg.createRadialGradient(0, 0, 0, 0, 0, w / 2); g2.addColorStop(0, 'rgba(244,248,252,.42)'); g2.addColorStop(1, 'rgba(244,248,252,0)'); vg.fillStyle = g2; vg.fillRect(-w / 2, -w / 2, w, w); vg.restore();
  }
}; }
// 小地圖：來襲時在野外只畫得出身邊
{ const dm0 = drawMini; drawMini = function () {
  dm0(); const on = !!S && !!P && bzPh() === 'strike' && bzWild();
  if (MINILAB) MINILAB.style.visibility = on ? 'hidden' : '';   // 鎮上建築的字（see.js）也看不到
  if (!on) return;
  const r = BZ.VIEW + 1; mctx.save(); mctx.fillStyle = 'rgba(226,232,240,.94)'; mctx.beginPath(); mctx.rect(0, 0, mini.width, mini.height); mctx.rect(P.x + r + 1, P.y - r, -(2 * r + 1), 2 * r + 1); mctx.fill('evenodd'); mctx.restore();
}; }
// 野獸也只看得到 4 格（seeRange ＝ 6 × stealthMult）
{ const sm0 = SHL_TIME.stealthMult; SHL_TIME.stealthMult = function (a, b) { const v = sm0(a, b); return b === undefined && S && P && bzPh() === 'strike' && bzWild() ? Math.min(v, BZ.VIEW / SEE) : v; }; }

/* ---------- 鎮上的事：鏟雪（鎮衙出錢，一段 6 兩）、屋頂壓塌（救人、搬貨） ---------- */
const BZ_SEGS = [[[76, 30], [77, 30], [78, 30]], [[91, 29], [92, 29], [93, 29]], [[95, 42], [96, 42], [97, 42]], [[64, 41], [65, 41], [66, 41]]];
DEF.bz_trap = stDef('bz_trap', '壓在樑下的人', '窯工', { head: 'short', hair: '#2a2622', skin: 2, body: 'tunic', cloth: '#6a5e50', pants: '#3a3430' }, ['……救……救命……', '腿……動不了……']);
DEF.bz_owner = stDef('bz_owner', '棚戶主人', '急得團團轉的人', { head: 'bun', hair: '#3a3028', skin: 1, body: 'dress', cloth: '#7a6050' }, ['樑塌了！我家那口子還在底下！', '屋裡的東西……全泡在雪水裡了。']);
DEF.stir_clerk = stDef('stir_clerk', '鎮衙書吏', '發鏟雪工錢的', { head: 'hat', hair: '#2a2622', skin: 1, body: 'robe', cloth: '#4a5a6a', trim: '#2a3440', hat: '#2a2a30' }, ['鏟一段六兩，鏟完來領。', '街上這雪再不鏟，車都進不來。'], { pos: [83, 40] });
const bzAfter = (w) => wxLive() && !!w && w.kind === 'blizzard' && w.phase === 'after';
Object.assign(STIR, {
  bz_shovel: { n: '鏟雪', tier: 's', src: 'wx', bld: 'board', days: BZ.AFTER, wx: bzAfter,
    start(ev) { ev.d.left = BZ_SEGS.map((s, i) => i); stSpawn(ev, 'stir_clerk', 83, 40, { sr: 'stand' }); },
    want: (ev) => ev.d.left.flatMap(i => BZ_SEGS[i].map(([x, y], j) => [x, y, O.BZ_PILE, j === 0 ? 0 : j === 2 ? 2 : 1])),
    obj(ev, x, y, o) {
      if (o !== O.BZ_PILE) return false; const i = BZ_SEGS.findIndex(s => s.some(([a, b]) => a === x && b === y)); if (i < 0 || !ev.d.left.includes(i)) return false;
      const sh = countItem('shovel') || countItem('hoe'), m = BZ.DIG[sh ? 0 : 1];
      actRing(m, '鏟雪', () => {
        if (!passTime(m, { fat: BZ.DIG_FAT * 60 / m })) return;
        ev.d.left = ev.d.left.filter(j => j !== i); ev.d.ok = 1; P.gold += 6; gainProf('fuz', 2); stirSync();
        stWin(null, `這一段鏟乾淨了，鎮衙給了 6 兩工錢${ev.d.left.length ? `（還有 ${ev.d.left.length} 段）` : '。街上的雪都鏟完了'}。`, '+6 兩');
        if (!ev.d.left.length) stEnd(ev, 'ok');
      });
      return true;
    },
    btn(ev, e) { return e.def === 'stir_clerk' ? [{ ic: 'ui_coin', label: '問工錢', extra: `一段 6 兩・還有 ${ev.d.left.length} 段`, fn: () => '「街上那幾堆雪，鏟開一段給六兩，鏟完就給。有鏟子快得多。」' }] : []; },
    neglect() { shift('P', -0.5); log('街上的雪沒人鏟，結成了冰，好幾天車都進不來。', 'bad'); },
    what: '暴風雪過後，街上積了好幾段雪。撞雪堆鏟開（有鏟子半小時、徒手 1 小時），一段鎮衙給 6 兩。', bad: '繁榮微降。', rumor: '鎮衙在招人鏟雪，一段給六兩。' },
  bz_roof: { n: '屋頂壓塌', tier: 'm', src: 'wx', bld: 'hut1', days: BZ.AFTER, wx: bzAfter,
    start(ev) { stSpawn(ev, 'bz_trap', 90, 33, { sr: 'lie', down: { how: 'frost' }, ko: 1e9 }); stSpawn(ev, 'bz_owner', 90, 30, { sr: 'stand' }); },
    want: () => [[89, 32, O.BZ_ROOF, 0], [91, 32, O.BZ_ROOF, 1], [92, 33, O.BZ_ROOF, 1]],   // 棚戶裡頭（門 90,31 → 90,32 → 壓著的人 90,33 留一條路）
    btn(ev, e) {
      if (e.down) return [{ ic: 'w_hammer', label: '搬開樑救人', extra: '1 小時', fn: () => actRing(60, '救人', () => { passTime(60, { fat: 8 }); if (S.over) return; e.down = null; e.ko = 0; e.st = 'n'; e.sr = 'leave'; e.to = [90, 29]; ev.d.ok = 1; lawDeed('alms', true); gainProf('fuz', 3); stWin(e, '你把壓著他的樑撬開，把人拖了出來。腿傷了，命保住了。', '救出來了'); if (ev.d.goods) stEnd(ev, 'ok'); }) }];
      if (e.def === 'bz_owner' && !ev.d.goods) return [{ ic: 'bag', label: '幫忙搬貨', extra: '1 小時・8 兩', fn: () => actRing(60, '搬貨', () => { passTime(60, { fat: 6 }); if (S.over) return; ev.d.goods = 1; P.gold += 8; stWin(e, '「多謝！屋裡的家當總算搶出來了。」他塞給你 8 兩。', '+8 兩'); if (ev.d.ok) stEnd(ev, 'ok'); }) }];
      return [];
    },
    neglect(ev) { shift('O', -1); log(ev.d.ok ? '壓塌的棚戶沒人幫著搬，家當泡在雪水裡全毀了。' : '壓在樑下的人等不到人救，凍了一夜，人沒了。', 'bad'); },
    what: '積雪把窯工棚戶的屋頂壓塌了，有人壓在樑下，主人在門口急得團團轉。撞躺著的人救人、撞主人幫忙搬貨。', bad: '秩序 −1；沒人救的那位可能熬不過去。', rumor: '棚戶那邊屋頂叫雪壓塌了，有人壓在底下！' }
});

/* ---------- 說明頁 ---------- */
HELP_CAT['暴風雪'] = 1;
HELP_GROUP[1].splice(HELP_GROUP[1].indexOf('天候') + 1, 0, '暴風雪');
HELP_LEAD['暴風雪'] = '冬天最兇的連日天象：連下幾天、路會斷，過後積雪還要好幾天才化。右上日期旁看得到，鎮外按 R「看天色」看前兆。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['暴風雪', kv([
    ['時節', '冬第 8–28 日，一個冬天 0–2 次。前兆一天、來襲兩到三天、過後三天'],
    ['前兆', '北風轉大、天色鉛灰、鳥往南飛；柳三娘、老礦工、白朮、啞伯會說「要封山了」；野營 50 看天色看得出；前一天有橫幅。柴、乾糧、棉襖當天起漲兩成'],
    ['來襲・野外', `視野只剩 ${BZ.VIEW} 格（畫面發白、小地圖只畫身邊，野獸也一樣看不遠）；腳程野外 ×${BZ.PACE.wild}、路上 ×${BZ.PACE.road}；離了路每走 ${BZ.LOST_STEPS} 步可能迷路（被帶到附近別處）；寒意每小時再 +${BZ.COLD}；沒有油布棚、洞、礦坑口這類遮蔽生不起火`],
    ['來襲・路', '乘黃車停駛；灰窯原五條野徑、官道兩處積起雪堆擋路：撞上去鏟（有鏟子半小時、徒手 1 小時；鏟子天星分號 8 兩）'],
    ['來襲・鎮上', `店家 15:00 收攤、街上人少七成；客棧 ×${BZ.INN}，而且可能客滿；灰髯狼下山，鎮門外幾格內就碰得到`],
    ['露宿', '來襲時在野外睡：沒遮蔽幾乎一定凍傷（腳程慢、寒意多；驅寒湯治）；有棚子再生火只是難熬。不會直接凍死'],
    ['過後', `積雪：野外腳程 ×${BZ.PACK.wild}；雪地留腳印：追蹤獸跡追得更久、小地圖看得更遠，差役追你也更難甩掉（+20%）`],
    ['冰面', `河面與淺水結冰，走得過去，是只有這幾天的捷徑；每走一格 ${Math.round(BZ.ICE_P * 100)}% 裂開（背得越重越容易），掉下去寒意 +${BZ.ICE_COLD}。只通到野外的對岸，城牆、城門一帶不結冰`],
    ['凍僵的旅人', '過後第一天，灰窯原路邊有 1–3 個凍僵的人：撞上去救（驅寒湯一碗＋柴兩根或身邊的營火，1 小時），得人緣與謝禮。不管的話隔天成了屍首：收屍安葬是善行；翻他的背包被看見算「翻屍」（比盜墓輕）'],
    ['鎮上的事', '過後灰窯鎮有「鏟雪」（鎮衙出錢，一段 6 兩）與「屋頂壓塌」（救人、幫忙搬貨）'],
    ['價錢', '過後柴 ×1.5、驅寒湯與棉襖 ×1.3，到積雪化完'],
    ['雪封', '暴風雪一個冬天連來兩次、或一次下滿三天，灰窯鎮會被雪封（大事件，見「雪封」頁）']])]);
  return p;
}; }
