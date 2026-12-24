'use strict';
/* V2-YD 射柳與賽廚（第 27 批）：把平常會做的事拿出來比——射柳用弓弩的命中（熟練、身法、弓的好壞、〈先射〉〈百步〉〈穿楊〉〈聽風〉、風），賽廚用原本的烹食面板。
 *   射柳（官道・破曉營校場，春第 25 日 07–13 時；09:00 開射）：校場東邊插一排削白的柳枝、三道射線（近 3 格、中 6 格、遠 9 格）、箭垛、鼓、隨風飄的旗、記籌的木牌。
 *     報名找霍教頭（要有弓）；四個對手與你輪流上場，每人三輪、每輪三箭；你撞射線的木樁（或跟教頭說站哪一道）射一箭。
 *     射斷白的那段算全中、擦到算半中：近 2／1、中 4／2、遠 6／3 分。同分的加射一箭（中線）。前三名有獎、破曉聲望。
 *   賽廚（灰窯鎮水井廣場，秋第 13 日 07–13 時，秋收剛完）：一排五口灶、評判的長桌、出題牌。當天早上出題（一道魚／山裡的東西／冷天暖身／今年秋收的，按年輪著出）。
 *     報名找胡保正（要帶料），在自己那口灶上用原本的烹食面板做一道，11:30 以前交；四個對手同時在灶前切、炒；11:30 起三位評判一道一道嚐，各給一到五顆星。
 *     星數＝品級＋合不合題＋料稀不稀罕、新不新鮮＋那位評判的偏好（跟評判「打聽口味」或聽閒話知道）。前三名有獎；交過菜的可以把菜分給圍觀的人。
 *   共用的骨架：日子由日期推（照 fest_local.js 的 flDayOf）、前三天起日期卡、委託榜告示、閒話；當天佈場（地圖格寫回、隔天還原）、放人、圍觀的人；
 *     報名、名次牌（圖示面板）、頒獎、見聞錄與「一生走過的路」；那一帶有大事件（evtBusy；射柳另看獸潮）就停辦一年並貼告示。
 *   不放進 FLX／FL_IDS：舊測試數過各地的節有幾個；歲時頁照樣登記（FEST_EXTRA，id 不在 FLX）。
 * 物件 1580–1588（畫在 art_meet2.js）。存檔 S.m2 = { sl 射柳這一屆, sc 賽廚這一屆, off { 種: 停辦的年 }, hist [[年, 種, 名次]], kn { 評判: 1 } }，缺了補。
 * 測試鉤：window.M2_FORCE = { hit: 0／1（你那一箭中不中）, full: 0／1, topic: 0–3, judge: 'niu'|'sun'|'zhou', busy: true }。 */

Object.assign(O, { M2_WILLOW: 1580, M2_LINE: 1581, M2_CHALK: 1582, M2_BUTT: 1583, M2_DRUM: 1584, M2_FLAG: 1585, M2_BOARD: 1586, M2_STOVE: 1587, M2_TABLE: 1588 });
(function () {
  const d = (id, n, t, b, mini) => { ODEF[id] = { n, b: b !== false, s: false, l: 0, t: t || '', mini }; };
  d(O.M2_WILLOW, '柳枝', '插在土裡的一根柳條，中間削白了一段：射斷白的那段才算數。', true, '#9ab86a');
  d(O.M2_LINE, '射線木樁', '', true, '#a87a54'); d(O.M2_CHALK, '白灰線', '地上用白灰畫的一道線。', false);
  d(O.M2_BUTT, '箭垛', '草捆疊起來的箭垛，扎滿了沒射中的箭。', true, '#c8a450'); d(O.M2_DRUM, '鼓', '架子上一面紅鼓，一輪開射敲三下。', true, '#b8392f');
  d(O.M2_FLAG, '風旗', '竹竿上一面破曉的小旗，看它往哪邊飄就知道風。', true, '#b8392f'); d(O.M2_BOARD, '名次牌', '', true, '#e6dcc0');
  d(O.M2_STOVE, '賽廚的灶', '土磚壘的灶，一口鐵鍋、一塊砧板、一捆柴。', true, '#8a5a3a'); d(O.M2_TABLE, '評判的長桌', '鋪了藍布的長桌，菜端上來擺這裡。', true, '#4a6a8a');
})();

/* ---------- 兩個賽事 ---------- */
// at [季, 日]；hours 人來的時段；town 停辦看哪一鎮的大事；deco [x, y, 物件, 樣子]
const M2 = {
  sl: { n: '射柳', where: '官道・破曉營校場', near: '破曉營', map: 'guandao', town: 'duyin', at: [0, 25], days: 1, hours: [420, 780],
    deco: [[80, 11, O.M2_WILLOW], [80, 13, O.M2_WILLOW], [80, 15, O.M2_WILLOW], [81, 11, O.M2_BUTT], [81, 12, O.M2_BUTT], [81, 13, O.M2_BUTT], [81, 14, O.M2_BUTT], [81, 15, O.M2_BUTT],
      [71, 12, O.M2_LINE, 2], [74, 12, O.M2_LINE, 1], [77, 12, O.M2_LINE, 0], ...[11, 13, 14].flatMap(y => [[71, y, O.M2_CHALK, 2], [74, y, O.M2_CHALK, 1], [77, y, O.M2_CHALK, 0]]),
      [68, 10, O.M2_DRUM], [78, 16, O.M2_FLAG], [71, 16, O.M2_BOARD, 0]] },
  sc: { n: '賽廚', where: '灰窯鎮水井廣場', near: '灰窯鎮', map: 'wild', town: 'huiyao', at: [2, 13], days: 1, hours: [420, 780],
    deco: [[78, 22, O.M2_STOVE], [80, 22, O.M2_STOVE], [82, 22, O.M2_STOVE, 1], [86, 22, O.M2_STOVE], [88, 22, O.M2_STOVE], [84, 26, O.M2_TABLE, 0], [85, 26, O.M2_TABLE, 1], [86, 26, O.M2_TABLE, 2],
      [79, 25, O.M2_BOARD, 1]] }
};
const M2_KEYS = ['sl', 'sc'];
for (const k of M2_KEYS) { const F = M2[k]; if (typeof FEST_EXTRA !== 'undefined') FEST_EXTRA.push({ id: 'm2_' + k, local: 1, n: F.n, where: F.where, map: F.map, at: F.at, days: 1, night: false }); }
const M2F = () => window.M2_FORCE || {};
const m2Min = () => SHL_TIME.minOfDay(S.t);
const m2On = (k, t) => flDayOf(M2[k], t === undefined ? S.t : t) >= 0 && !m2Off(k);   // 賽事那一天（沒停辦）
const m2Live = (k) => m2On(k) && m2Min() >= M2[k].hours[0] && m2Min() < M2[k].hours[1];
const m2Until = (k) => (flStart(M2[k]) - flDoy(S.t) + SHL_DATA.TIME.YEAR_DAYS) % SHL_DATA.TIME.YEAR_DAYS;   // 再幾天（當天 0）

/* ---------- 存檔 ---------- */
function m2S() { const s = S.m2 || (S.m2 = {}); for (const [k, v] of [['off', {}], ['hist', []], ['kn', {}]]) if (!s[k]) s[k] = v; return s; }
// 這一屆（今年的）；沒有就開一個新的
function m2Cur(k) { const s = m2S(), y = flYear(S.t); if (!s[k] || s[k].y !== y) s[k] = { y }; return s[k]; }
const m2Off = (k) => m2S().off[k] === flYear(S.t);
// 停辦：賽前三天到當天，那一鎮有大事（射柳另看獸潮）就整年停
const m2Busy = (k) => !!M2F().busy || (typeof evtBusy === 'function' && evtBusy(M2[k].town)) || (k === 'sl' && typeof tideOn === 'function' && tideOn());
function m2CheckOff(k) {
  const s = m2S(), c = m2Cur(k); if (s.off[k] === flYear(S.t) || m2Until(k) > 3 || c.ord || c.jt || !m2Busy(k)) return;
  s.off[k] = flYear(S.t); if (!P._away && regionOf(mapId()) === 'xishan') log(M2_STR.off[k], 'sys');   // 第 37 批 7M：人在別的大區不報
}

/* ---------- 擺設：寫回地圖；當天才擺，過了還原（照 fest_local.js flDeco） ---------- */
let M2_KS = [], M2_KEY = '';
function m2Deco() {
  const k = M2_KEYS.find(q => M2[q].map === mapId() && m2On(q)), key = k ? mapId() + k : '';
  if (key === M2_KEY && M2_KS.every(([q, o]) => OB[q] === o)) return;
  for (const [q, o, p, pv] of M2_KS) if (OB[q] === o) { OB[q] = p; if (pv === undefined) delete OVAR[q]; else OVAR[q] = pv; }
  M2_KS = []; M2_KEY = key; if (!k) return;
  for (const [x, y, o, v] of M2[k].deco) {
    const q = K(x, y); if (!FL_OVER.has(OB[q]) || NODE_AT[q] || (ODEF[o].b && (entAt(x, y) || (P.x === x && P.y === y)))) continue;   // 白灰線踩得過去，有人站著照畫
    M2_KS.push([q, o, OB[q], OVAR[q]]); OB[q] = o; OVAR[q] = v || 0;
  }
  if (M2_KS.length < M2[k].deco.length) M2_KEY = '';   // 有人站著的那格，下一格再試
}
const m2At = (o, v) => { const r = M2_KS.find(([q, ob]) => ob === o && (v === undefined || (OVAR[q] | 0) === v)); return r ? [r[0] % MW, (r[0] / MW) | 0] : null; };

/* ---------- 人 ---------- */
const m2L = (o) => Object.assign({ hair: '#2a2622', skin: 2, body: 'tunic', pants: '#2a2622' }, o);
// [賽事, 名字, 身分, job, 脾氣, 位置, 樣子, 話]
const M2_NPC = {
  m2_sl0: ['sl', '陶百川', '破曉營的神射手', 'soldier', 'quiet', [64, 12], m2L({ head: 'helmet', hair: '#333', skin: 1, body: 'armor', cloth: '#9aa2ae' }), ['「站遠一點，分才多。」', '「看柳條，別看人。」']],
  m2_sl1: ['sl', '莽三', '愛現的獵戶', 'hunter', 'hot', [65, 12], m2L({ head: 'hood', hair: '#4a3a2a', skin: 3, cloth: '#6a4a2a' }), ['「近線？那是給娃娃射的。」', '「風大？風大才看得出本事！」']],
  m2_sl2: ['sl', '小石頭', '手抖的新兵', 'soldier', 'mild', [66, 12], m2L({ head: 'helmet', hair: '#333', skin: 2, body: 'armor', cloth: '#8a929e' }), ['「我、我站近線就好……」', '「手怎麼一直抖……」']],
  m2_sl3: ['sl', '柳青', '走鏢的女弓手', 'trader', 'frank', [67, 12], m2L({ head: 'bun', hair: '#1a1a1a', skin: 1, body: 'dress', cloth: '#3a5a6a', trim: '#c8a040' }), ['「風往哪邊走，箭就往哪邊偏。」', '「我只射中線，穩。」']],
  m2_sch: ['sc', '胡保正', '賽廚的主事', 'trader', 'frank', [80, 25], m2L({ head: 'hat', hat: '#3a3a44', hair: '#8a847a', cloth: '#5a4a3a' }), ['「題目貼在牌子上了。」', '「料自己帶，灶我們出。」']],
  m2_sc0: ['sc', '韓大勺', '老窯客棧的廚子', 'trader', 'hot', [78, 21], m2L({ head: 'bald', hair: '#555', skin: 3, cloth: '#e6e2d6', pants: '#4a4034' }), ['「客棧的灶我燒了二十年。」']],
  m2_sc1: ['sc', '阿蓮', '漁家的媳婦', 'herb', 'mild', [80, 21], m2L({ head: 'bun', hair: '#2a2420', skin: 2, body: 'dress', cloth: '#4a6a7a' }), ['「魚要現殺的才鮮。」']],
  m2_sc2: ['sc', '廖瘸子', '伙房的老兵', 'soldier', 'stingy', [86, 21], m2L({ head: 'beard', hair: '#6a645a', skin: 3, cloth: '#5a5a4a' }), ['「伙房一鍋三十人，還怕你們幾個？」']],
  m2_sc3: ['sc', '秦嫂', '茶棚的老闆娘', 'trader', 'frank', [88, 21], m2L({ head: 'long', hair: '#3a2a22', skin: 1, body: 'dress', cloth: '#8a4a3a' }), ['「秋收的瓜最甜。」']],
  m2_j_du: ['sc', '杜主簿', '鎮衙的主簿・評判', 'trader', 'quiet', [84, 25], m2L({ head: 'hat', hat: '#2a2a30', skin: 0, body: 'robe', cloth: '#3a4a5a', trim: '#8a9aaa' }), ['「做菜跟寫字一樣，照規矩來。」']],
  m2_j_qian: ['sc', '錢三爺', '嘴刁的老饕・評判', 'trader', 'stingy', [85, 25], m2L({ head: 'beard', hair: '#c8c2b8', skin: 2, body: 'robe', cloth: '#6a3a2a', trim: '#d9b45a' }), ['「（咂嘴）」']],
  m2_j_niu: ['sc', '牛大', '鎮衙的差役・評判', 'soldier', 'hot', [86, 25], m2L({ head: 'hat', hat: '#1a1a1a', skin: 3, cloth: '#2a2a3a' }), ['「快點，餓了。」']],
  m2_j_sun: ['sc', '孫大娘', '洗衣的・評判', 'herb', 'mild', [86, 25], m2L({ head: 'bun', hair: '#8a847a', skin: 2, body: 'dress', cloth: '#6a5a4a' }), ['「慢慢來，別燙著。」']],
  m2_j_zhou: ['sc', '老周', '挑夫・評判', 'miner', 'frank', [86, 25], m2L({ head: 'short', hair: '#3a3028', skin: 3, cloth: '#5a5040' }), ['「有肉沒有？」']]
};
for (const id in M2_NPC) {
  const [k, n, role, job, temper, pos, look, lines] = M2_NPC[id];
  DEF[id] = { id, n, role, job, temper, lvl: job === 'soldier' ? 8 : 3, per: 4, look, pos, sched: [[0, pos[0], pos[1], 0]], lines, m2: k };
  AFF_GIFT[id] = GIFT_JOB[job] || GIFT_JOB.drifter;
}
const M2_HOST = { sl: 'np_huo', sc: 'm2_sch' };   // 射柳的主事是營裡的教頭霍青（map_camp.js），這天站到射線邊
// 這一刻該不該在：賽事那天的時段、在那張圖；第三位評判一年換一個
const m2Want = (id) => { const [k] = M2_NPC[id]; return M2[k].map === mapId() && m2Live(k) && (!/^m2_j_(niu|sun|zhou)$/.test(id) || id === 'm2_j_' + m2ScJudge3()); };
function m2Ents() {
  const at = ydByDef();
  for (const id in M2_NPC) {
    const e = at.get(id), want = m2Want(id);
    if (want && !e) { const m = mkNpc(DEF[id]); placeNear(m, DEF[id].pos[0], DEF[id].pos[1]); S.ents.push(m); }
    else if (e && !want && !(PANEL && PANEL.e === e) && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  }
}
const m2E = (id) => S.ents.find(e => e.def === id && !e.dead) || null;
// 站位：射手輪到時走到射線；圍觀：破曉的兵排在校場南邊、鎮民圍在廣場南邊（店照開的守店）
const M2_SLWATCH = ['px_s1', 'px_s2', 'px_s3', 'px_s4', 'px_s5', 'px_s6', 'np_recruit', 'px_s7', 'px_s8'];
{ const A0 = anchorOf; anchorOf = function (d, h) {
  if (S && P) {
    if (d.m2 === 'sl' && m2On('sl')) { const c = m2Cur('sl'), up = m2SlUp(c); if (up && up.who === d.id.slice(-1)) return [0, M2L[up.line].x, 13, 0]; }
    if (d.id === M2_HOST.sl && m2Live('sl') && mapId() === 'guandao') return [0, 69, 12, 0];
    const k = M2_KEYS.find(q => M2[q].map === mapId() && m2Live(q));
    if (k === 'sl' && M2_SLWATCH.includes(d.id)) { const i = M2_SLWATCH.indexOf(d.id); return [0, 66 + i + (i >= 4 ? 2 : 0), 17, 0]; }
    if (k === 'sc' && !d.m2 && !d.flF && !d.guard && !d.inn && !d.tower && !(d.shop && isOpen(d.shop)) && inTown(d.pos[0], d.pos[1]) && strH(d.id) % 4) return [[0, 77, 24, 1], [0, 90, 24, 1], [0, 85, 28, 1]][strH(d.id) % 3];   // 兩邊與長桌南邊，不擋灶與長桌之間
  }
  return A0(d, h);
}; }

/* ---------- 每格畫面：擺設、人、進度（festSync 後面） ---------- */
{ const fs0 = festSync; festSync = function () { fs0(); if (!S || !P || S.over) return; for (const k of M2_KEYS) m2CheckOff(k); m2Deco(); m2Ents(); m2SlStep(); m2ScStep(); }; }

/* ---------- 公告：日期卡、委託榜、換日的日誌、閒話 ---------- */
const M2_STR = {
  off: { sl: '【告示】出了大事，今年破曉營的射柳停辦。', sc: '【告示】出了大事，今年灰窯鎮的賽廚停辦。' },
  note: { sl: '春第 25 日破曉營校場射柳：自帶弓弩，09:00 開射，每人三輪九箭，前三名有賞（頭名一把好弓）。報名找霍教頭。',
    sc: '秋第 13 日水井廣場賽廚：自帶料，灶由鎮上出，當天早上出題，11:30 前交菜，三位評判嚐了打星。頭名一把好菜刀。報名找胡保正。' },
  today: { sl: '今天破曉營射柳：校場東邊插了一排柳枝，九點開射。', sc: '今天灰窯鎮賽廚：水井廣場擺了一排灶，題目貼在牌子上。' },
  eve: { sl: '明天破曉營射柳，營裡的兵在削柳條。', sc: '明天水井廣場賽廚，客棧的廚子在磨刀。' },
  talk: { sl: ['射柳要自己帶弓，鐵鋪有賣獵弓。', '陶百川那手箭，去年九箭斷了七根柳。', '莽三每回都站最遠那道，風再大也一樣。', '看旗子跟柳條往哪邊歪，就知道風。'],
    sc: ['秋收完了，鎮上要賽廚，題目當天早上才貼。', '韓大勺年年都去，今年怕是又要拿頭名。'] }
};
function m2Note() {
  for (const k of M2_KEYS) { const u = m2Until(k); if (u > 3) continue; return [M2[k].n, m2Off(k) ? M2_STR.off[k].replace('【告示】', '') : M2_STR.note[k]]; }
  return null;
}
{ const BP0 = boardPanel; boardPanel = function () {
  BP0(); if (!PANEL || !m2Note()) return;
  const r0 = PANEL.render; PANEL.render = function () { const r = r0.call(this), n = m2Note(); if (n) r.body = `<div class="evnote"><img src="${icoURL('ui_rumor')}" alt=""><div><b>告示・${esc(n[0])}</b><br><span>${hl(n[1])}</span></div></div>` + r.body; return r; };
  renderPanel();
}; }
{ const H0 = hudClock; hudClock = function () {
  H0(); if (!S) return;
  const k = M2_KEYS.find(q => m2Until(q) <= 3 && (typeof udNear !== 'function' || udNear(M2[q].map))); if (!k) return;
  const u = m2Until(k), F = M2[k];
  $('c-date').insertAdjacentHTML('beforeend', `<b class="fest${u ? ' soon' : ''}"${tipAt('m2:' + k)}>・${m2Off(k) ? `今年${F.n}停辦` : u ? `${u === 1 ? '明天' : `再 ${u} 天`}是${F.n}・${F.near}` : F.n}</b>`);
}; }
TIPS.m2 = (k) => { const F = M2[k]; return F && { t: `${F.n}・${F.where}`, what: `${SHL_DATA.SEASONS[F.at[0]]}第 ${F.at[1]} 日。`, now: m2Off(k) ? M2_STR.off[k] : M2_STR.note[k], left: '', fix: F.map === mapId() ? '就在這張圖上。' : '在鄰近的地方，要過去才趕得上。' }; };
{ const D0 = festDawn; festDawn = function () {
  D0(); if (P._away) return;
  for (const k of M2_KEYS) { if (M2[k].map !== mapId() || m2Off(k)) continue; const u = m2Until(k); if (u === 0) log(M2_STR.today[k] + (k === 'sc' ? `題目：${m2ScTopic().n}。` : ''), 'good'); else if (u === 1) log(M2_STR.eve[k], 'sys'); }
}; }
// 閒話：前三天起；賽廚的閒話會漏評判的口味（聽到就記下）
{ const T0 = festTalk; festTalk = function () {
  const k = M2_KEYS.find(q => m2Until(q) <= 3 && !m2Off(q) && M2[q].map === mapId());
  if (k && rnd() < 0.35) {
    if (k === 'sc' && rnd() < 0.6) { const j = pick(m2ScJudges()); m2S().kn[j] = 1; return M2_SCJUDGE[j].gossip; }
    return pick(M2_STR.talk[k]);
  }
  return T0();
}; }

/* ---------- 東西：頭名的彩頭 ---------- */
Object.assign(ITEMS, {
  m2_bow: Object.assign({}, ITEMS.bow, { n: '柳葉弓', v: 60, dmg: [6, 11], ic: 'm2_bow', desc: '破曉營射柳頭名的彩頭：弓臂貼了牛角，弓梢刻著一片柳葉。比軍械坊的獵弓勁，也準一點。' }),
  m2_knife: { n: '庖丁刀', t: 'tool', v: 40, w: 1, ic: 'm2_knife', desc: '灰窯鎮賽廚頭名的彩頭：刀背厚、刀口薄，切什麼都順。帶在身上烹食，成品品級略高。' }
});
// 庖丁刀：烹食時最低那一級的機率挪一成到上一級（照 fest_local.js 開窯日的做法）
{ const CO0 = craftOdds; craftOdds = function (c, st, res, R, out) {
  const o = CO0(c, st, res, R, out);
  if (c.sk !== 'peng' || !countItem('m2_knife') || !out || o.white === 1 && !res.count) return o;
  const g = GRADE_ORDER.find(x => o[x]), up = GRADE_ORDER[GRADE_ORDER.indexOf(g) + 1];
  if (!up || up === 'legend') return o;
  const m = Math.min(0.1, o[g]); o[g] -= m; o[up] = (o[up] || 0) + m; if (o[g] <= 1e-9) delete o[g]; return o;
}; }
// 見聞錄、一生走過的路
Object.assign(SHL_LORE.CODEX, {
  c_m2_sl: { cat: '勢力', title: '射柳', text: '破曉營每年春天在校場插柳：柳條削白一段，射斷白的那段才算數，擦到只算一半。站得越遠分越多，可風一起，遠的那道誰也說不準。老兵說這是西征以前就有的規矩，射斷的柳條拿回去插在營門口，一年平安。' },
  c_m2_sc: { cat: '地理', title: '賽廚', text: '灰窯鎮秋收一完，水井廣場擺一排灶比做菜。題目當天早上才貼，料自己帶，三個評判一人一雙筷子。韓大勺說評判嘴裡的星星，比客棧一年的帳還難算。' }
});
const m2Rank = (k) => m2S().hist.filter(h => h[1] === k).reduce((b, h) => Math.min(b, h[2]), 99);
if (typeof GDATA !== 'undefined') Object.assign(GDATA.MILE, { jun_m2sl: { n: '射柳上了名次牌前三', ok: () => !!S.m2 && m2Rank('sl') <= 3 }, live_m2sc: { n: '賽廚上了名次牌前三', ok: () => !!S.m2 && m2Rank('sc') <= 3 } });
function m2Hist(k, place) { const h = m2S().hist; h.push([flYear(S.t), k, place]); if (h.length > 20) h.shift(); }

/* ======================================================================= 射柳 */
const M2L = [{ n: '近', x: 77, add: -0.10, pts: [1, 2] }, { n: '中', x: 74, add: -0.30, pts: [2, 4] }, { n: '遠', x: 71, add: -0.50, pts: [3, 6] }];
const M2_SL = { start: 540, signEnd: 540, gap: 4, wait: 40, rep: [3, 2, 1] };
// 對手：[本事（同 hitChance 的底）, 全中的機會, 站哪一道（看風）]；索引 0–3 對 m2_sl0–3
const M2_SLFOE = [[0.97, 0.7, (w) => (w.level >= 3 ? 1 : 2)], [0.9, 0.5, () => 2], [0.8, 0.3, () => 0], [0.92, 0.55, (w) => (w.level >= 2 ? 0 : 1)]];
const m2Wind = () => (typeof wxLive === 'function' && wxLive() && typeof wxWind === 'function' ? wxWind() : { level: 0, dir: 'E' });
// 命中：本事＋射線＋風（風級照弓弩減命中，往遠加重，側風——往東射時的南北風——再重一點）；聽風不吃風
function m2SlHitP(base, line, w, ting) {
  const lv = w.level || 0, cross = w.dir === 'N' || w.dir === 'S';
  const wind = ting ? 0 : WXW.BOW[lv] * (1 + line * (cross ? 0.5 : 0.25));
  return clamp(base + M2L[line].add + wind, 0.03, 0.97);
}
// 你的那一箭：hitChance 扣掉它自己算的風（這裡另算）＋弓的品級（柳葉弓再好一點）＋〈先射〉每輪頭一箭、〈百步〉遠線少扣一半
function m2SlMyP(line, a) {
  const main = P.eq.main ? slotIt('main') : null, bow = main && ITEMS[main.id] && ITEMS[main.id].wtype === 'gong' ? main : null;
  let base = hitChance() - (typeof wxBowAdd === 'function' ? wxBowAdd() : 0) + (bow ? gIdx(gradeOf(bow)) * 0.03 + (bow.id === 'm2_bow' ? 0.04 : 0) : 0);
  if (a === 0 && hasSk('gong_first')) base += 0.05;
  if (line === 2 && hasSk('gong_bai')) base += 0.25;
  return m2SlHitP(base, line, m2Wind(), hasSk('gong_ting'));
}
const m2SlMyFull = () => clamp(0.4 + profLv('gong') * 0.006 + (hasSk('gong_h1') ? 0.15 : 0), 0.2, 0.9);
const m2SlHasBow = () => isBow() || countItem('bow') > 0 || countItem('m2_bow') > 0;
// 順序：[0, 1, 你, 2, 3]（沒報名就四個）；第 q 箭是哪一輪、誰、第幾箭
function m2SlSlot(c, q) { const n = c.ord.length, r = Math.floor(q / (n * 3)), s = Math.floor(q / 3) % n; return { r, s, a: q % 3, who: c.ord[s] }; }
const m2SlTotal = (c) => c.ord.length * 9;
// 現在輪到誰、站哪一道（對手照他的打法；你的不知道）
function m2SlUp(c) {
  if (!c.ord || c.done || c.q >= m2SlTotal(c)) return null;
  const u = m2SlSlot(c, c.q); if (u.who === 'me') return Object.assign(u, { line: null });
  return Object.assign(u, { line: M2_SLFOE[+u.who][2](m2Wind()) });
}
const m2SlPts = (sh) => sh.reduce((s, [l, r]) => s + (r > 0 ? M2L[l].pts[r - 1] : 0), 0);
function m2SlStep() {
  if (!m2On('sl') && !(S.m2 && S.m2.sl && S.m2.sl.ord && !S.m2.sl.done)) return;
  const c = m2Cur('sl'); if (c.done || m2Off('sl')) return;
  if (!c.ord) { if (!m2On('sl') || m2Min() < M2_SL.start) return; c.ord = c.in ? ['0', '1', 'me', '2', '3'] : ['0', '1', '2', '3']; c.q = 0; c.sh = {}; c.tN = S.t + M2_SL.gap; m2SlAnnounce(c); }
  let guard = 200;
  while (c.q < m2SlTotal(c) && guard-- > 0) {
    const u = m2SlSlot(c, c.q);
    if (u.who === 'me') {
      if (!c.wt) { c.wt = S.t; m2SlMyTurn(c, u); }
      if (S.t - c.wt <= M2_SL.wait && mapId() === 'guandao' && m2On('sl')) return;
      m2SlRec(c, 'me', [1, -1]); c.q++; c.wt = 0; c.tN = S.t + M2_SL.gap; if (!P._away) log('你沒上場，這一箭記脫靶。', 'bad'); continue;
    }
    if (S.t < c.tN) return;
    m2SlFoeShot(c, u); c.q++; c.tN += M2_SL.gap; if (c.tN < S.t - 60) c.tN = S.t;   // 人不在時補跑
  }
  if (c.q >= m2SlTotal(c)) m2SlFinish(c);
}
function m2SlRec(c, who, s) { (c.sh[who] || (c.sh[who] = [])).push(s); }
function m2SlAnnounce(c) {
  if (mapId() !== 'guandao' || P._away) return;
  const h = m2E(M2_HOST.sl); if (h) say(h, '「咚咚咚——開射！」'); log('【射柳】鼓響三聲，開射了。每人三輪、每輪三箭。', 'good'); loreAdd('c_m2_sl', '看了射柳');
}
function m2SlMyTurn(c, u) {
  if (mapId() !== 'guandao' || P._away) return;
  const h = m2E(M2_HOST.sl); const t = `輪到你了（第 ${u.r + 1} 輪）。撞射線的木樁就射，或跟我說站哪一道。`;
  if (h) say(h, `「${t}」`); log(`【射柳】${t}`, 'good'); UI.stopAuto && UI.stopAuto();
}
// 一箭的結果：2 全中、1 半中、0 脫靶
const m2SlRoll = (p, full, u1, u2) => (u1 >= p ? 0 : u2 < full ? 2 : 1);
function m2SlFoeShot(c, u) {
  const i = +u.who, [base, full, how] = M2_SLFOE[i], line = how(m2Wind()), p = m2SlHitP(base, line, m2Wind(), false), e = m2E('m2_sl' + i);
  if (e && (e.x !== M2L[line].x || e.y !== 13) && !entAt(M2L[line].x, 13) && !(P.x === M2L[line].x && P.y === 13)) { e.x = M2L[line].x; e.y = 13; e._path = null; }   // 還沒走到線上就先站上去
  const r = m2SlRoll(p, full, wr('m2sl', c.y * 64 + c.q, 0), wr('m2sl', c.y * 64 + c.q, 1));
  m2SlRec(c, u.who, [line, r]); m2SlFx(e, line, u.a + u.r, r, c);
}
// 你射一箭（撞木樁或跟教頭說）
function m2SlShoot(line) {
  const c = m2Cur('sl'), u = m2SlUp(c), w = m2SlWhy();
  if (w) { log(w + '。', 'bad'); return false; }
  const at = [M2L[line].x, 13]; if ((P.x !== at[0] || P.y !== at[1]) && !entAt(at[0], at[1])) { P.x = at[0]; P.y = at[1]; P._path = null; }
  const F = M2F(), p = m2SlMyP(line, u.a), full = m2SlMyFull();
  const r = m2SlRoll(p, full, F.hit !== undefined ? (F.hit ? 0 : 1) : rnd(), F.full !== undefined ? (F.full ? 0 : 1) : rnd());
  m2SlRec(c, 'me', [line, r]); c.q++; c.wt = 0; c.tN = S.t + M2_SL.gap;
  gainProf('gong', r ? 3 : 1);
  log(`你站上${M2L[line].n}線，拉弓——${['脫靶', '擦到柳枝，半中', '柳枝應聲斷了，全中'][r]}（${r ? '+' + M2L[line].pts[r - 1] : '0'}，共 ${m2SlPts(c.sh.me)}）。`, r ? 'good' : '');
  m2SlFx(P, line, u.a + u.r, r, c); passTime(M2_SL.gap, { safe: 1 }); UI.refresh(); return true;
}
const m2SlWhy = () => { const c = m2Cur('sl'), u = m2SlUp(c); return !m2On('sl') ? '今天不射柳' : !c.in ? '你沒報名' : !u || u.who !== 'me' ? (c.done ? '射完了' : '還沒輪到你') : !isBow() ? '先把弓拿在手上' : ''; };
// 同分加射：前三名有人同分，同分的每人再射一箭中線（不加總分，只排先後）
function m2SlRank(c) {
  const L = c.ord.map(w => ({ w, n: w === 'me' ? '你' : DEF['m2_sl' + w].n, pts: m2SlPts(c.sh[w] || []), tb: 0 }));
  for (let round = 0; round < 3; round++) {
    L.sort((a, b) => b.pts - a.pts || b.tb - a.tb);
    const tie = L.filter((x, i) => i < 3 && L.some((y, j) => j !== i && y.pts === x.pts && y.tb === x.tb));
    if (!tie.length) break;
    for (const x of tie) {
      const r = x.w === 'me' ? m2SlRoll(m2SlMyP(1, 1), m2SlMyFull(), M2F().hit !== undefined ? (M2F().hit ? 0 : 1) : rnd(), rnd()) : m2SlRoll(m2SlHitP(M2_SLFOE[+x.w][0], 1, m2Wind(), false), M2_SLFOE[+x.w][1], wr('m2tb', c.y * 8 + round, +x.w), wr('m2tb', c.y * 8 + round, 9 + +x.w));
      x.tb = x.tb * 3 + r; (c.tb || (c.tb = [])).push([x.w, r]);
    }
  }
  return L.sort((a, b) => b.pts - a.pts || b.tb - a.tb);
}
function m2SlFinish(c) {
  c.done = 1; const L = m2SlRank(c); c.rank = L.map(x => x.w);
  const here = mapId() === 'guandao' && !P._away, h = m2E(M2_HOST.sl);
  if (c.tb && c.tb.length && here) log('【射柳】有人同分，加射一箭定先後。', 'sys');
  if (here) { log(`【射柳】唱名：${L.slice(0, 3).map((x, i) => `${i + 1}. ${x.n} ${x.pts} 分`).join('、')}。`, 'sys'); if (h) say(h, `「頭名，${L[0].n}！」`); loreAdd('c_m2_sl', '看了射柳'); }
  const i = c.rank.indexOf('me'); if (i < 0) return;
  m2Hist('sl', i + 1);
  if (i > 2) return log(`射柳你排第 ${i + 1}，沒進前三。`, 'bad');
  const G = [() => { addItem('m2_bow', 1, 0, 'blue'); addItem('s3_arrow', 10); return '一把柳葉弓、十支翎羽箭'; }, () => { addItem('s3_arrow', 6); P.gold += 20; return '六支翎羽箭、20 兩'; }, () => { addItem('s3_arrow', 3); P.gold += 10; return '三支翎羽箭、10 兩'; }][i]();
  log(`【射柳】你是第 ${i + 1} 名！霍教頭把${G}交到你手上。`, 'good'); facRep('dawn', M2_SL.rep[i], '射柳'); c.prize = G; UI.refresh();
}
// 報名
function m2SlSignWhy() { const c = m2Cur('sl'); return !m2Live('sl') ? '今天不射柳' : c.in ? '報過名了' : c.ord ? '已經開射了，明年請早' : ''; }
function m2SlSign() {
  const w = m2SlSignWhy(); if (w) { this.line = `「${w}。」`; return; }
  if (!m2SlHasBow()) { const pr = listPrice('hy_smith', 'bow') || ITEMS.bow.v; this.line = `「沒弓射什麼柳？灰窯的石記鐵鋪、關城的軍械坊都有獵弓，${pr} 兩上下。」`; return; }
  m2Cur('sl').in = 1; this.line = '「記上了。每人三輪、每輪三箭；近線三丈、中線六丈、遠線九丈，越遠分越多。射斷白的那段算全中，擦到算半中。看旗子跟柳條，風大就別逞強。」';
  log('你報名了射柳：九點開射，輪到你時撞射線的木樁射一箭。', 'good'); loreAdd('c_m2_sl', '報名射柳'); UI.refresh();
}
// 箭飛過去：畫在 art_meet2.js（M2_FX）；全中的那根柳枝斷一陣子
const M2_FX = [], M2_BROKE = new Map();
function m2SlFx(e, line, wi, r, c) {
  if (!e || mapId() !== 'guandao' || P._away) return;
  const wy = 11 + (wi % 3) * 2, now = performance.now();
  M2_FX.push({ k: 'arrow', x0: e.x + 0.6, y0: e.y - 0.6, x1: r ? 80.5 : 81.3, y1: wy - (r ? 0.4 : 0.9), t0: now, r });
  if (e !== P) { UI.bump(e, 1, 0); e.fx = 1; }
  if (r === 2) M2_BROKE.set(K(80, wy), now + 2600);
  UI.float(r ? 80 : 81, wy, ['脫靶', '半中', '全中'][r], ['#cfd8dc', '#f2d45c', '#ffb347'][r]);
  if (e !== P && rnd() < 0.5) say(e, r === 2 ? '「斷了！」' : r ? '「擦到了……」' : '「嘖。」');
}

/* ======================================================================= 賽廚 */
const M2_SC = { signEnd: 600, judge: 690, per: 6, dish: 660, prize: [30, 15, 8], aff: 3 };
const M2_SCFISH = ['river_fish', 'fish_small', 'fish_carp', 'fish_eel', 'fish_silver', 'fish_red', 'dry_fish', 'dry_salted'];
const M2_SCMTN = ['yam', 'mush_stone', 'red_zhi', 'ye_cai', 'beast_meat', 'se_shoot', 'se_mush_ok', 's3_snake_meat', 's3_bird', 'che_qian', 'shuang_ling', 'gu_rong', 'mint'];
const M2_SCFIELD = ['sweet_potato', 'corn', 'millet', 'soybean', 'pumpkin', 'radish', 'cabbage'];
const M2_SCRARE = ['red_zhi', 'fish_red', 'fish_silver', 'fish_eel', 'beast_meat', 's3_bird', 's3_snake_meat', 'se_mush_ok', 'gu_rong'];
const M2_SCDRY = ['dry_jerky', 'dry_larou', 'dry_larou_w', 'dry_fish', 'dry_salted', 'smoked', 'bread'];
const m2ScHas = (d, L) => L.some(i => d.m[i]);
const M2_SCTOPIC = [
  { n: '一道魚', ic: 'river_fish', ok: (d) => m2ScHas(d, M2_SCFISH) },
  { n: '用山裡的東西', ic: 'mush_stone', ok: (d) => m2ScHas(d, M2_SCMTN) },
  { n: '冷天暖身的', ic: 'chili', ok: (d) => (ITEMS[d.id].cold || 0) < 0 || !!(d.m.ginger || d.m.chili) },
  { n: '用今年秋收的', ic: 'pumpkin', ok: (d) => m2ScHas(d, M2_SCFIELD) }];
const m2ScTopicI = (y) => { const F = M2F(); return F.topic !== undefined ? F.topic : (y + Math.floor(wr('m2topic', 0, 0) * 4)) % 4; };
const m2ScTopic = (y) => M2_SCTOPIC[m2ScTopicI(y === undefined ? flYear(S.t) : y)];
// 評判：like 愛的、tag 名次牌上的口味字、gossip 閒話、ask 打聽口味時他自己說的
const M2_SCJUDGE = {
  du: { id: 'm2_j_du', tag: '規矩', like: (d) => d.named && gIdx(d.q) >= 1, gossip: '杜主簿講規矩，照方子做、手藝好的菜他才看得上。', ask: '「照方子做，火候做足了，就是好菜。亂燉的雜燴我不吃。」' },
  qian: { id: 'm2_j_qian', tag: '湯', like: (d) => d.meth === 'zhu' && !d.dry, gossip: '錢三爺嘴刁，只認一碗湯，乾貨醃貨端上去他碰都不碰。', ask: '「我就認一碗湯。乾貨、醃貨、燻的，別端上來。」' },
  niu: { id: 'm2_j_niu', tag: '辣', like: (d) => !!(d.m.chili || d.m.ginger), gossip: '今年評判裡有差役牛大，他愛辣，辣得冒汗才叫菜。', ask: '「要辣！辣椒、老薑，辣得冒汗才叫菜。」' },
  sun: { id: 'm2_j_sun', tag: '甜', like: (d) => m2ScHas(d, ['pumpkin', 'sweet_potato', 'corn', 'millet']), gossip: '今年請了洗衣的孫大娘當評判，她牙不好，愛甜口軟和的。', ask: '「甜口的、軟和的，南瓜番薯那種，老人孩子都吃得。」' },
  zhou: { id: 'm2_j_zhou', tag: '肉', like: (d) => m2ScHas(d, ['meat', 'beast_meat', 'dry_larou', 'dry_larou_w', 's3_snake_meat', 's3_bird']), gossip: '今年評判有挑夫老周，他說沒肉的不算菜。', ask: '「有肉沒有？沒肉吃不飽，吃不飽算什麼菜。」' }
};
const m2ScJudge3 = (y) => M2F().judge || ['niu', 'sun', 'zhou'][Math.floor(wr('m2judge', y === undefined ? flYear(S.t) : y, 0) * 3)];
const m2ScJudges = (y) => ['du', 'qian', m2ScJudge3(y)];
// 對手：[本事（良、稀有的機會）, 兩道拿手菜（先挑合題的）]
const M2_SCFOE = [[[0.45, 0.1], ['r_ck_luobo', 'r_ck_stew']], [[0.35, 0.05], ['r_ck_fish', 'r_ck_xianyu']], [[0.25, 0.03], ['r_ck_lazi', 'r_ck_xun']], [[0.3, 0.05], ['r_ck_nangua', 'r_ck_mush']]];
// 一道菜的底細：{ id 成品, q 品級, m 用了哪些料, meth 工法, named 照方子, dry 用了乾貨醃貨, mq 料有比本來好的 }
function m2ScDishOf(rid, q) {
  const R = CK.peng.recipes.find(x => x.id === rid), m = Object.assign({}, R.items || R.mats);
  for (const g of R.anyOf || []) m[g[0]] = 1;
  return { id: craftOut('peng', R), q, m, meth: R.method || 'kao', named: true, dry: m2ScHas({ m }, M2_SCDRY), mq: 0 };
}
function m2ScFoeDish(i, y) {
  const [sk, L] = M2_SCFOE[i], T = m2ScTopic(y), rid = L.find(r => T.ok(m2ScDishOf(r, 'white'))) || L[0], u = wr('m2cook', y, i);
  return m2ScDishOf(rid, u < sk[1] ? 'rare' : u < sk[0] + sk[1] ? 'blue' : 'white');
}
// 一位評判給幾顆星：底 1.5＋品級＋照方子＋合題＋稀罕（料好）−乾貨＋偏好＋手氣（世界種子擲）
function m2ScStars(d, j, y, who, q) {
  const T = m2ScTopic(y), rare = Object.keys(d.m).filter(i => M2_SCRARE.includes(i)).length + (d.mq ? 1 : 0);
  const v = 1.5 + gIdx(d.q) * 0.6 + (d.named ? 0 : -1) + (T.ok(d) ? 1 : -1) + Math.min(1, rare * 0.5) - (d.dry ? 0.5 : 0) + (M2_SCJUDGE[j].like(d) ? 1.2 : 0) + (wr('m2star', y * 16 + who, q) - 0.5) * 0.8;
  return clamp(Math.round(v), 1, 5);
}
// 上桌的順序：四個對手，交了菜的你排最後
function m2ScEntries(c) { const L = [0, 1, 2, 3].map(i => ({ w: '' + i, n: DEF['m2_sc' + i].n, d: m2ScFoeDish(i, c.y) })); if (c.sub) L.push({ w: 'me', n: '你', d: c.sub }); return L; }
const m2ScScore = (c, x) => m2ScJudges(c.y).map((j, q) => m2ScStars(x.d, j, c.y, x.w === 'me' ? 9 : +x.w, q));
// 對手在灶前：08:30 起切、09:30 起炒（anim.js 的動作），11:00 起一道一道端上長桌
function m2ScAnim() {
  if (mapId() !== 'wild' || !m2On('sc')) return; const m = m2Min();
  for (let i = 0; i < 4; i++) { const e = m2E('m2_sc' + i); if (e) e.anim = m >= 510 && m < 570 ? 'skin' : m >= 570 && m < M2_SC.dish ? 'cook' : null; }
}
function m2ScStep() {
  m2ScAnim();
  if (!m2On('sc') && !(S.m2 && S.m2.sc && S.m2.sc.jt && !S.m2.sc.done)) return;
  const c = m2Cur('sc'); if (c.done || m2Off('sc')) return;
  if (!c.jt) { if (!m2On('sc') || m2Min() < M2_SC.judge) return; c.jt = S.t; c.ord = m2ScEntries(c).map(x => x.w); c.rev = 0; if (mapId() === 'wild' && !P._away) { log(`【賽廚】收菜了：${c.ord.length} 道菜擺上長桌，評判開始嚐。`, 'good'); loreAdd('c_m2_sc', '看了賽廚'); } }
  const L = m2ScEntries(c);
  while (c.rev < L.length && S.t >= c.jt + (c.rev + 1) * M2_SC.per) { m2ScReveal(c, L[c.rev]); c.rev++; }
  if (c.rev >= L.length) m2ScFinish(c, L);
}
const M2_SCSAY = [null, ['「……（放下筷子）」', '「這也叫菜？」'], ['「火候差了點。」', '「味道沒出來。」'], ['「還行，中規中矩。」', '「吃得。」'], ['「有點意思。」', '「這一口不錯。」'], ['「好！這一口值了。」', '「這手藝，難得。」']];
function m2ScReveal(c, x) {
  const st = m2ScScore(c, x); if (mapId() !== 'wild' || P._away) return;
  m2ScJudges(c.y).forEach((j, i) => { const e = m2E(M2_SCJUDGE[j].id); if (e) say(e, M2_SCSAY[st[i]][(x.w.length + i) % 2]); });
  log(`【賽廚】${x.n}的${itemName({ id: x.d.id, q: x.d.q })}：${m2ScJudges(c.y).map((j, i) => `${DEF[M2_SCJUDGE[j].id].n} ${'★'.repeat(st[i])}`).join('、')}。`);
}
function m2ScRank(c, L) {
  return L.map((x, i) => ({ w: x.w, n: x.n, d: x.d, st: m2ScScore(c, x), i })).map(x => Object.assign(x, { pts: x.st.reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.pts - a.pts || gIdx(b.d.q) - gIdx(a.d.q) || a.i - b.i);
}
function m2ScFinish(c, L) {
  c.done = 1; const R = m2ScRank(c, L); c.rank = R.map(x => x.w);
  if (mapId() === 'wild' && !P._away) { log(`【賽廚】唱名：${R.slice(0, 3).map((x, i) => `${i + 1}. ${x.n} ${x.pts} 顆星`).join('、')}。`, 'sys'); const h = m2E('m2_sch'); if (h) say(h, `「頭名，${R[0].n}！」`); }
  const i = c.rank.indexOf('me'); if (i < 0) return;
  m2Hist('sc', i + 1);
  if (i > 2) return log(`賽廚你排第 ${i + 1}，沒進前三。交過菜的，可以把菜分給圍觀的人。`, 'bad');
  if (i === 0) addItem('m2_knife', 1); P.gold += M2_SC.prize[i]; c.prize = (i === 0 ? '一把庖丁刀、' : '') + M2_SC.prize[i] + ' 兩';
  log(`【賽廚】你是第 ${i + 1} 名！胡保正把${c.prize}交到你手上。`, 'good'); UI.refresh();
}
// 報名、灶、交菜、分菜
const m2ScMats = () => Object.keys(CK.peng.mats).filter(id => countItem(id) > 0);
function m2ScSignWhy() { const c = m2Cur('sc'); return !m2Live('sc') ? '今天不賽廚' : c.in ? '報過名了' : m2Min() >= M2_SC.signEnd ? '十點以後不收了，明年請早' : ''; }
function m2ScSign() {
  const w = m2ScSignWhy(); if (w) { this.line = `「${w}。」`; return; }
  if (!m2ScMats().length) { this.line = '「空手來比廚藝？料自己帶：市集有菜有肉，河裡有魚，山裡有菇。」'; return; }
  m2Cur('sc').in = 1; const T = m2ScTopic();
  this.line = `「今年的題目是『${T.n}』。中間那口灶是你的，用自己帶的料做一道，十一點半以前端給我。三位評判各給星，合題、手藝、料好都加分；評判各有各的口味，去問問。」`;
  log(`你報名了賽廚。題目：${T.n}。中間那口灶是你的，11:30 前交菜。`, 'good'); loreAdd('c_m2_sc', '報名賽廚'); UI.refresh();
}
const m2ScCookWhy = () => { const c = m2Cur('sc'); return !m2Live('sc') ? '賽廚收了' : !c.in ? '先找胡保正報名' : c.sub ? '菜已經交了' : m2Min() >= M2_SC.judge ? '收菜了' : ''; };
function m2ScSubWhy() { const c = m2Cur('sc'); return m2ScCookWhy() || (!c.dish ? '還沒在賽場的灶上做出菜' : !countItem(c.dish.id, c.dish.q) ? '做好的那道菜不在身上' : ''); }
function m2ScSubmit() {
  const w = m2ScSubWhy(); if (w) { this.line = `「${w}。」`; return; }
  const c = m2Cur('sc'); takeItems(c.dish.id, 1, c.dish.q); c.sub = c.dish;
  this.line = '「好，擺上長桌。十一點半評判開嚐。」'; log(`你把${itemName({ id: c.sub.id, q: c.sub.q })}交上長桌。`, 'good'); UI.refresh();
}
function m2ScShare() {
  const c = m2Cur('sc'); if (!c.sub || !c.done || c.gave) { this.line = c.gave ? '「分過了。」' : '「評完了再分。」'; return; }
  c.gave = 1; let n = 0;
  for (const e of S.ents) if (e.k === 'npc' && !e.dead && !DEF[e.def].m2 && mdist(e, P) <= 6) { e.aff = Math.min(100, (e.aff || 0) + M2_SC.aff); n++; }
  this.line = '「分吧分吧，大家都嚐嚐。」'; log(`你把鍋裡剩下的${ITEMS[c.sub.id].n}一勺一勺分給圍觀的人（${n} 個人好感 +${M2_SC.aff}）。`, 'good'); UI.refresh();
}
// 賽場的灶：借客棧灶的那一套（四格、品級略高），不收錢、不醃；做出來的那道記下來（交菜要交這一道）
PLACE_ST.peng.m2 = 'inn';
{ const CS0 = craftStation; craftStation = function (c) {
  if (c.place !== 'm2') return CS0(c);
  const st = CS0(Object.assign({}, c, { place: 'hy_inn' }));
  return Object.assign(st, { name: '賽場的灶', fee: 0, methods: ['kao', 'zhu', 'xun'], why: m2ScCookWhy() });
}; }
{ const CM0 = craftMake; craftMake = function (c) {
  if (c.place !== 'm2') return CM0(c);
  const m = inputIds(c.input), mq = Object.keys(c.input).some(k => k.includes(':')), meth = c.method, A0 = addItem; let got = null;
  addItem = function (id, n, st, q) { if (!got) got = { id, q: gradeOf({ id, q }) }; return A0.apply(this, arguments); };
  let r; try { r = CM0(c); } finally { addItem = A0; }
  if (got && ITEMS[got.id] && ITEMS[got.id].t === 'food') {
    const d = Object.assign(got, { m, meth, mq, named: !['cf_food', 'cf_bu'].includes(got.id), dry: m2ScHas({ m }, M2_SCDRY) });
    m2Cur('sc').dish = d; log(`這道${itemName(d)}可以端去給胡保正了${m2ScTopic().ok(d) ? '' : `（不合「${m2ScTopic().n}」的題）`}。`, 'sys');
  }
  return r;
}; }

/* ---------- 物件 ---------- */
Object.assign(ODEF[O.M2_LINE], {
  use(x, y, k) { const l = OVAR[k] | 0; if (m2On('sl') && m2SlUp(m2Cur('sl')) && m2SlUp(m2Cur('sl')).who === 'me') return m2SlShoot(l); UI.info('射線木樁', `${M2L[l].n}線：離柳枝 ${[3, 6, 9][l]} 格。全中 ${M2L[l].pts[1]} 分、半中 ${M2L[l].pts[0]} 分。`); },
  hint(k) { const l = OVAR[k] | 0, w = m2On('sl') ? m2SlWhy() : '今天不射柳'; return { how: '撞上去', act: `站${M2L[l].n}線射一箭`, t: '', st: w || `命中 ${Math.round(m2SlMyP(l, 0) * 100)}%・全中 ${M2L[l].pts[1]} 分`, off: !!w }; }
});
Object.assign(ODEF[O.M2_CHALK], { hint(k) { return { how: '看', act: `${M2L[OVAR[k] | 0].n}線`, t: '', st: '射的時候站在線上', off: true }; } });
Object.assign(ODEF[O.M2_WILLOW], { use() { UI.info('柳枝', ODEF[O.M2_WILLOW].t + `\n${m2WindTxt()}`); }, hint() { return { how: '撞上去', act: '看柳枝', t: '', st: m2WindTxt(), off: false }; } });
Object.assign(ODEF[O.M2_FLAG], { use() { UI.info('風旗', m2WindTxt()); }, hint() { return { how: '撞上去', act: '看風', t: '', st: m2WindTxt(), off: false }; } });
Object.assign(ODEF[O.M2_BUTT], { use() { UI.info('箭垛', ODEF[O.M2_BUTT].t); }, hint() { return { how: '撞上去', act: '看箭垛', t: '', st: '', off: false }; } });
Object.assign(ODEF[O.M2_DRUM], { use() { UI.info('鼓', ODEF[O.M2_DRUM].t); }, hint() { return { how: '撞上去', act: '看鼓', t: '', st: '九點開射', off: false }; } });
Object.assign(ODEF[O.M2_BOARD], { use(x, y, k) { m2Board((OVAR[k] | 0) ? 'sc' : 'sl'); }, hint(k) { return { how: '撞上去', act: (OVAR[k] | 0) ? '看題目與名次' : '看名次', t: '', st: '', off: false }; } });
Object.assign(ODEF[O.M2_TABLE], { use() { UI.info('評判的長桌', ODEF[O.M2_TABLE].t + '\n菜交給胡保正，他替你擺上來。'); }, hint() { return { how: '撞上去', act: '看長桌', t: '', st: '交菜找胡保正', off: false }; } });
Object.assign(ODEF[O.M2_STOVE], {
  use(x, y, k) { if (!(OVAR[k] | 0)) return UI.info('賽廚的灶', '別人的灶，正忙著。'); const w = m2ScCookWhy(); if (w) return log(needLine('賽場的灶', w), 'bad'); craftPanel('peng', 'm2'); },
  hint(k) { if (!(OVAR[k] | 0)) return { how: '撞上去', act: '看別人的灶', t: '', st: '', off: false }; const w = m2ScCookWhy(); return { how: '撞上去', act: '烹食（賽場的灶）', t: '', st: w || `題目：${m2ScTopic().n}`, off: !!w }; }
});
function m2WindTxt() { const w = m2Wind(); return w.level ? `${WXW.NAMES[w.level]}，${WXW.DIR_NAMES[w.dir]}${w.dir === 'N' || w.dir === 'S' ? '：側風，遠線難射' : '：順著射線，影響小一點'}。` : '沒風，柳條直直的。'; }

/* ---------- 名次牌（圖示面板） ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
.m2b .m2top { display: flex; align-items: center; gap: 10px; margin: 0 0 8px; color: var(--muted); } .m2b .m2top img { width: 32px; height: 32px; image-rendering: pixelated; }
.m2b .m2top b { color: #f1e6cf; font-size: 16px; }
.m2b img.m2f { width: 32px; height: 32px; image-rendering: pixelated; vertical-align: middle; margin: -8px 6px -8px 0; }   /* 半身像（art_bust.js） */
.m2b table { border-collapse: collapse; width: 100%; } .m2b td, .m2b th { padding: 4px 6px; border-bottom: 1px solid rgba(255,255,255,.08); text-align: left; white-space: nowrap; }
.m2b th { font-weight: 400; color: var(--muted); font-size: 12px; } .m2b tr.me td { background: rgba(242,180,65,.12); } .m2b .rk { font-size: 18px; width: 28px; text-align: center; }
.m2b .sh { display: inline-block; width: 14px; height: 14px; border-radius: 50%; margin-right: 3px; vertical-align: middle; border: 2px solid #2a2620; }
.m2b .sh.l0 { width: 10px; height: 10px; } .m2b .sh.l2 { width: 18px; height: 18px; }
.m2b .sh.r2 { background: #f2b441; } .m2b .sh.r1 { background: linear-gradient(90deg, #f2b441 50%, #5a5448 50%); } .m2b .sh.r0 { background: #5a5448; } .m2b .sh.rx { background: transparent; border-style: dashed; border-color: #6a6458; }
.m2b .gap { display: inline-block; width: 8px; } .m2b .tot { font-size: 18px; font-weight: 700; color: #f2d45c; text-align: right; }
.m2b .dish img { width: 24px; height: 24px; image-rendering: pixelated; vertical-align: middle; margin-right: 4px; } .m2b .st { color: #f2b441; letter-spacing: -2px; } .m2b .st i { color: #4a453c; font-style: normal; }
.m2b .lg { margin-top: 8px; font-size: 12px; color: var(--muted); } .m2b .lg .sh { margin-left: 8px; }
</style>`);
const M2_MEDAL = ['🥇', '🥈', '🥉'];
function m2Board(k) {
  openPanel({ render() { return k === 'sl' ? m2SlBoardHTML() : m2ScBoardHTML(); } });
}
function m2SlBoardHTML() {
  const c = m2Cur('sl'), ord = c.ord || (c.in ? ['0', '1', 'me', '2', '3'] : ['0', '1', '2', '3']), w = m2Wind(), up = m2SlUp(c);
  const rows = ord.map(x => ({ x, n: x === 'me' ? '你' : DEF['m2_sl' + x].n, sh: (c.sh && c.sh[x]) || [] })).map(r => Object.assign(r, { pts: m2SlPts(r.sh) }));
  const sorted = c.rank ? c.rank.map(x => rows.find(r => r.x === x)) : rows;
  const mark = (s) => (s ? `<span class="sh l${s[0]} ${s[1] < 0 ? 'rx' : 'r' + s[1]}" title="${M2L[s[0]].n}線・${s[1] < 0 ? '沒上場' : ['脫靶', '半中', '全中'][s[1]]}"></span>` : '<span class="sh rx"></span>');
  const body = sorted.map((r, i) => `<tr class="${r.x === 'me' ? 'me' : ''}"><td class="rk">${c.rank && i < 3 ? M2_MEDAL[i] : c.rank ? i + 1 : ''}</td><td><img class="m2f" src="${faceURL(r.x === 'me' ? plook() : DEF['m2_sl' + r.x].look)}" alt="">${esc(r.n)}${up && up.who === r.x ? ' ◀' : ''}</td><td>${[0, 1, 2].map(g => [0, 1, 2].map(a => mark(r.sh[g * 3 + a])).join('')).join('<span class="gap"></span>')}</td><td class="tot">${r.pts}</td></tr>`).join('');
  return { title: `射柳・名次牌`, cls: 'wide m2b', body: `<div class="m2top"><img src="${itemIconURL('bow')}" alt=""><b>${m2Off('sl') ? '今年停辦' : c.done ? '射完了' : c.ord ? `第 ${m2SlSlot(c, Math.min(c.q, m2SlTotal(c) - 1)).r + 1} 輪` : '九點開射'}</b><span>風：${w.level ? WXW.NAMES[w.level] + WXW.DIR_NAMES[w.dir] : '無'}</span></div>`
    + `<table><tr><th></th><th></th><th>第一輪　　　第二輪　　　第三輪</th><th>分</th></tr>${body}</table>`
    + `<div class="lg">小點近線・中點中線・大點遠線<span class="sh r2"></span>全中<span class="sh r1"></span>半中<span class="sh r0"></span>脫靶</div>` };
}
function m2ScBoardHTML() {
  const c = m2Cur('sc'), T = m2ScTopic(c.y), js = m2ScJudges(c.y), L = m2ScEntries(c), kn = m2S().kn;
  const shown = (x, i) => c.jt && i < (c.rev || 0);
  const R = c.rank ? m2ScRank(c, L) : L.map((x, i) => ({ w: x.w, n: x.n, d: x.d, st: m2ScScore(c, x), i, pts: 0 }));
  const star = (n) => `<span class="st">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
  const body = R.map((x, k) => { const i = L.findIndex(q => q.w === x.w), on = c.rank || shown(x, i), up = c.jt || x.w === 'me';
    return `<tr class="${x.w === 'me' ? 'me' : ''}"><td class="rk">${c.rank && k < 3 ? M2_MEDAL[k] : c.rank ? k + 1 : ''}</td><td><img class="m2f" src="${faceURL(x.w === 'me' ? plook() : DEF['m2_sc' + x.w].look)}" alt="">${esc(x.n)}</td><td class="dish">${up ? `<img src="${itemIconURL(x.d.id)}" alt="">${esc(itemName({ id: x.d.id, q: x.d.q }))}` : '<span class="st"><i>…</i></span>'}</td>`
      + js.map((j, q) => `<td>${on ? star(x.st[q]) : ''}</td>`).join('') + `<td class="tot">${on ? x.st.reduce((a, b) => a + b, 0) : ''}</td></tr>`; }).join('');
  const head = js.map(j => `<th>${esc(DEF[M2_SCJUDGE[j].id].n)}${kn[j] ? `・愛${M2_SCJUDGE[j].tag}` : ''}</th>`).join('');
  const sub = c.in && !c.sub ? (c.dish ? `<tr class="me"><td></td><td>你</td><td class="dish"><img src="${itemIconURL(c.dish.id)}" alt="">${esc(itemName(c.dish))}（還沒交）</td><td colspan="4"></td></tr>` : '<tr class="me"><td></td><td>你</td><td class="dish">（還在做）</td><td colspan="4"></td></tr>') : '';
  return { title: '賽廚・名次牌', cls: 'wide m2b', body: `<div class="m2top"><img src="${itemIconURL(T.ic)}" alt=""><b>題目：${esc(T.n)}</b><span>${m2Off('sc') ? '今年停辦' : c.done ? '評完了' : c.jt ? '評判在嚐' : '11:30 收菜'}</span></div>`
    + `<table><tr><th></th><th></th><th>菜</th>${head}<th>星</th></tr>${body}${sub}</table>` };
}

/* ---------- 跟人：輪盤上的動作 ---------- */
Object.assign(HB, { m2_slsign: ['w_bow', '報名射柳'], m2_sl0: ['ui_rumor', '站近線'], m2_sl1: ['scroll', '站中線'], m2_sl2: ['dogtag', '站遠線'], m2_board: ['ui_rep', '看名次牌'],
  m2_scsign: ['pot_walk', '報名賽廚'], m2_scsub: ['ck_fish', '交菜'], m2_scshare: ['ui_coin', '分菜'], m2_ask: ['ui_rumor', '打聽口味'] });
WK_TALK.push((e) => {
  const d = e.def;
  if (d === M2_HOST.sl && m2Live('sl') && mapId() === 'guandao') {
    const c = m2Cur('sl'), w = m2SlWhy(), out = [];
    if (!c.ord) { const sw = m2SlSignWhy(); out.push({ act: 'm2_slsign', label: '報名射柳', extra: sw || (m2SlHasBow() ? '九點開射・三輪九箭' : '要有弓'), dis: !!sw }); }
    else if (c.in && !c.done) for (const l of [0, 1, 2]) out.push({ act: 'm2_sl' + l, label: `站${M2L[l].n}線射一箭`, extra: w || `命中 ${Math.round(m2SlMyP(l, m2SlUp(c).a) * 100)}%・全中 ${M2L[l].pts[1]} 分`, dis: !!w });
    out.push({ act: 'm2_board', label: '看名次牌', extra: c.done ? '射完了' : c.ord ? '射到一半' : '九點開射' });
    return out;
  }
  if (d === 'm2_sch') {
    const c = m2Cur('sc'), out = [];
    if (!c.in) { const sw = m2ScSignWhy(); out.push({ act: 'm2_scsign', label: '報名賽廚', extra: sw || (m2ScMats().length ? `題目：${m2ScTopic().n}` : '要自己帶料'), dis: !!sw }); }
    else if (!c.sub) { const sw = m2ScSubWhy(); out.push({ act: 'm2_scsub', label: '交菜', extra: sw || itemName(c.dish), dis: !!sw }); }
    if (c.sub) out.push({ act: 'm2_scshare', label: '把菜分給圍觀的人', extra: c.gave ? '分過了' : c.done ? `圍觀的好感 +${M2_SC.aff}` : '評完了再分', dis: !c.done || !!c.gave });
    out.push({ act: 'm2_board', label: '看名次牌', extra: `題目：${m2ScTopic().n}` });
    return out;
  }
  const j = Object.keys(M2_SCJUDGE).find(q => M2_SCJUDGE[q].id === d);
  if (j) return [{ act: 'm2_ask', label: '打聽口味', extra: m2S().kn[j] ? `愛${M2_SCJUDGE[j].tag}` : '評判各有各的口味' }];
  return [];
});
Object.assign(WK_ON, {
  m2_slsign() { m2SlSign.call(this); }, m2_scsign() { m2ScSign.call(this); }, m2_scsub() { m2ScSubmit.call(this); }, m2_scshare() { m2ScShare.call(this); },
  m2_sl0() { headClose(); m2SlShoot(0); }, m2_sl1() { headClose(); m2SlShoot(1); }, m2_sl2() { headClose(); m2SlShoot(2); },
  m2_board(e) { headClose(); m2Board(e && e.def === 'm2_sch' ? 'sc' : 'sl'); },
  m2_ask(e) { const j = Object.keys(M2_SCJUDGE).find(q => M2_SCJUDGE[q].id === (e && e.def)); if (!j) return; m2S().kn[j] = 1; this.line = M2_SCJUDGE[j].ask; }
});

/* ---------- 說明頁 ---------- */
HELP_CAT['賽事'] = 4; HELP_GROUP[6].push('賽事'); HELP_LEAD['賽事'] = '把平常會做的事拿出來比：射柳比弓弩、賽廚比烹食、魚會比釣魚。對手就站在場上，名次牌即時寫。沒報名也能去看熱鬧。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['賽事', kv([
    ['射柳', `破曉營校場，春第 25 日，09:00 開射。找霍教頭報名（要有弓，鐵鋪有賣）。每人三輪、每輪三箭；輪到你時撞射線的木樁（或跟教頭說）：近線全中 2、半中 1；中線 4／2；遠線 6／3。命中照弓弩：熟練、身法、弓的好壞、〈先射〉每輪頭一箭、〈百步〉遠線、〈穿楊〉全中、〈聽風〉不吃風；風大時遠線更難，南北的側風最難（看旗子與柳條）。同分加射一箭。頭名柳葉弓與十支翎羽箭，二名六支箭與 20 兩，三名三支箭與 10 兩，都加破曉聲望`],
    ['賽廚', `灰窯鎮水井廣場，秋第 13 日。找胡保正報名（要帶料），10:00 前；題目當天早上貼。在中間那口灶用烹食面板做一道，11:30 前交。三位評判各給一到五顆星：成品品級、照方子、合不合題、料稀不稀罕（乾貨醃貨扣分）、合不合他的口味（跟評判打聽，或聽閒話）。頭名庖丁刀（帶著烹食品級略高）與 30 兩，二名 15 兩，三名 8 兩；評完可以把菜分給圍觀的人`],
    ...(typeof YU_HELP !== 'undefined' ? [YU_HELP] : []),
    ['停辦', '前三天起日期卡、告示都會貼；那一帶出了大事（獸潮、時疫…；冰釣會另看暴風雪）就停辦一年']])]);
  return p;
}; }
