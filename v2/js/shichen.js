'use strict';
/* V2-1E 時辰的聲與景：各聚落照時辰報時（短音＋訊息列一句＋看得到的動靜）、更夫與點燈人巡街、開市收市、飯點。
 * 報時掛在 mapTick（每一步都叫：世界鐘的拍、玩家自己走路推過去都會演）；玩家在那張圖才演，不在不補；睡覺、趕路（P._away）不演。
 * 一天同一樣只說一次：時刻只會被跨過一次，不另外記存檔。
 * 更夫、點燈人是真的人（DEF.scw）：白天在住處睡，入夜照 SC_WALK 的時段沿固定路線走一圈、走到點停一下報更或點燈、走完回住處。
 *   路線進度記在人身上 e.sc = { w 這一圈從哪一刻起, i 走到第幾點, p 在這點停下的時刻（-1 在走）, t 上一點走完的時刻 }。
 *   鎮南的點燈人：包一層 1D 的 atLampOn，燈照他走到的那一點才亮（每盞燈歸最近的一點）。
 * 開市收市：會上鎖的店，06:00 前後掌櫃走到門口吆喝一句；20:50 起走到門口、21:00 上門板（門板只是畫的，照 bldClosed）。
 * 飯點：12:00、18:00 客店那邊一句。音是自己合成的小聲短音（照 SND 的音量、靜音），遠了更小。
 * 給別項：SC_BELL[圖] 加一條 [分鐘, 音, 一句, 物件名, 人的代號, 動作] 就多一樣報時；SC_LOG 收最近的報時（測試看）。 */

/* ---------- 報時表：[一天裡第幾分鐘（偶數）, 音, 訊息列一句, 響的物件（O 的名字，'|' 分隔挑第一個有的；'ani:hen' 雞、'ani:dog' 狗）, 動手的人, 動作 beat 敲・blow 吹・bow 拜] ---------- */
const SC_VILLAGE = [[330, 'rooster', '村裡的雞叫了，天邊發白。', 'ani:hen', '', ''], [1200, 'dog', '遠處幾聲狗叫，村子靜下來了。', 'ani:dog', '', '']];
const SC_WATER = (a, b, c) => [[330, 'conch', a[0], a[1], a[2], 'blow'], [1166, 'chime', b[0], b[1], '', ''], [1380, 'clap', c[0], c[1], c[2], '']];
const SC_BELL = {
  wild: [[370, 'plate', '窯頭那邊噹噹噹敲起鐵板：開窯了。', 'BIGKILN|KILN', 'yb_head', 'beat'], [1080, 'clap', '收工的梆子響了，窯工三三兩兩往棚戶走。', 'KILNGOD', 'kiln_w1', 'beat']],
  zhenxi: [[350, 'horn', '白虎營吹起號角，城門開了。', 'ZX_DRUM', 'zx_sol1', 'blow'], [1080, 'drum', '鐘鼓樓擂起收操的鼓，操練的兵收隊回營。', 'ZX_DRUM', 'zx_sol2', 'beat'], [1320, 'clap', '營門換哨，口令聲隔兩條街都聽得見。', '', 'zx_fg1', '']],
  zhenbei: [[330, 'drum', '烽台上擂起晨鼓，冰牆上的哨換了班。', 'ZB_DRUM', '', ''], [1110, 'drum', '暮鼓響了，城頭的烽火盆一個個點起來。', 'ZB_DRUM', '', ''], [1380, 'clap', '哨樓上敲了三下梆子：平安。', '', 'zb_p1', 'beat']],
  zhennan: [[360, 'bell', '朱雀廟的晨鐘響了，一聲一聲傳過街口。', 'ZN2_SHRINE', '', '']],
  zhendong: [[340, 'cloud', '經閣敲起雲板，書院的人起身讀書。', '', 'zd_dianji', 'beat'], [1140, 'bell', '寺鐘響了，鐘聲慢慢散到城外的田裡。', 'ZD_BELL', 'zd_bellman', 'beat']],
  hanyuan: [[390, 'chant', '冰面上喊起鑿冰的號子，一聲高一聲低。', '', 'hyn_oiler', 'beat'], [1050, 'gong', '岸上敲鑼了：收網，人回火塘屋。', '', 'hyn_barter', 'beat']],
  kunlun: [[360, 'conch', '營上吹起法螺，聲音順著山谷傳下去。', '', 'kl_tower', 'blow'], [1140, 'drum', '營裡敲起經鼓，一下一下很慢。', '', 'kl_clerk', 'beat']],
  sanwei: [[360, 'conch', '觀霧台上吹了一聲法螺，鴉群一下子全飛起來。', 'SW3_ALTAR', 'sw3_seer', 'blow'], [1140, 'drum', '寮房那邊敲起經鼓，霧慢慢合攏。', '', 'sw3_cook', 'beat']],
  ganyuan: [[350, 'bell', '射日宗的弟子站上崖頭，對著日出一拜。', 'GN_GY2_SUN', 'gy2_disc', 'bow'], [1110, 'drum', '崖上擂起落日鼓，送太陽下山。', 'GN_GY2_HORN', '', '']],
  heishui: SC_WATER(['渡口吹起開船的螺號，第一條船離岸了。', 'HS2_FERRY', 'hs2_fw'], ['河上的漁燈一盞一盞點起來。', 'HS2_LAMP'], ['碼頭守夜的提著燈走過棧橋。', '', 'hs2_porter']),
  zhangze: SC_WATER(['撐篙的老船工吹了一聲螺號，第一篙下水了。', 'ZZ_BOAT', 'zz_ferry'], ['澤上的漁燈點起來了，一點一點浮在霧裡。', 'YZH_LAMP'], ['村口的守夜燈還亮著，偶爾有人咳一聲。', '', 'zz_smoker']),
  zhaoyao: SC_WATER(['港裡吹起螺號，海船一條條解纜。', 'ZY_SHIP', 'zy_boat'], ['碼頭的漁燈點起來了，一路亮到海邊。', 'ZY_LAMP'], ['守夜的燈晃過貨棧門口。', '', 'zy_tax']),
  danhu: SC_WATER(['凍魚行敲鑼開船，漁人推著冰橇上了海。', 'DH_STALL', 'dh_fishboss'], ['冰牆下的漁燈點起來了。', ''], ['漁場守夜的燈籠還亮著。', '', 'dh_xwsold']),
  fusang: [[360, 'bell', '扶桑坡的鐘樓撞了三下：迎日。', 'FSG_BELLT', '', '']],
  qigong: [[420, 'whirr', '千機閣拉開風門，整條街的風車一起轉起來。', 'QG_LAMP', 'qg_test', 'beat']],
  qingqiu: [[1200, 'chime', '空場上叮叮響起鈴聲：狐市開了。', 'HU_POST|QK_LANTERN', '', '']],
  sanshen: [[360, 'chime', '碼頭的銅鈴響了，驗身官開了關。', 'SS3_FERRY', 'ss3_check', 'beat']],
  yanzhou: [[360, 'bell', '祝火台添了柴，守火人敲了一下銅磬。', 'YZU_ALTAR', 'yzu_taihuo', 'beat'], SC_VILLAGE[1]]
};
for (const m of ['xikou', 'xishan', 'xibei', 'front', 'guandao', 'miaoqun', 'nanhuang', 'fuzhao']) SC_BELL[m] = SC_VILLAGE;

/* ---------- 更夫、點燈人：每鎮一位 ---------- */
// wins：[幾分鐘起, 'watch' 報更・'light' 點燈]；route：走的點（第一點在門外）；home：住處（白天睡的那格）
const SC_DUR = { watch: 118, light: 170 };   // 一圈最多走多久（分鐘）：走不完也回家，下一更重走
const SC_WATCH = [[1260, 'watch'], [1380, 'watch'], [60, 'watch'], [180, 'watch']];   // 二更到五更
const SC_WALK = {
  wild: { id: 'sc_hy_watch', wins: SC_WATCH, route: [[98, 41], [84, 41], [84, 29], [72, 29], [72, 21], [90, 21], [86, 30]],
    say: ['小心火燭——', '門窗關好——', '窯火看緊——', '平安無事——'] },
  zhendong: { id: 'sc_zd_watch', wins: SC_WATCH, route: [[66, 37], [57, 36], [57, 25], [45, 25], [45, 36], [57, 46], [57, 37]],
    say: ['小心火燭——', '水缸挑滿——', '早睡早起——', '平安無事——'] },
  zhennan: { id: 'sc_zn_lamp', wins: [[1130, 'light'], [1380, 'watch'], [120, 'watch']], route: [[71, 31], [77, 34], [66, 34], [57, 34], [45, 34], [45, 47], [57, 47], [69, 48], [82, 46], [82, 36]],
    say: ['小心火燭——', '燈籠莫碰——', '鞭炮收好——', '平安無事——'], light: ['「一盞。」', '「紅的亮了。」', '「這串點齊了。」', '「風小點，風小點。」', '「還差兩條街。」'] }
};
const SC_NPCS = (() => {
  const robe = (cloth, hair, skin, o) => Object.assign({ head: 'hat', hair, skin, body: 'robe', cloth, trim: '#d8d0bc', pants: '#3a3440', hat: '#5a4a34', hand: 'lantern' }, o);
  const P_ = (id, map, n, role, home, bed, sleep, look, lines, warm) => ({ id, n, role, job: 'drifter', temper: 'quiet', lvl: 2, per: 5, map, look, pos: home, bed, sleep, sched: [[0, home[0], home[1], 0]], lines, warm, scw: 1 });
  return [
    P_('sc_hy_watch', 'wild', '韓守更', '更夫', [99, 38], [100, 37], [7, 18], robe('#5a5a6a', '#6a6a6a', 1),
      ['白天睡覺，夜裡走街，二十年了。', '梆子兩下是二更，三下是三更。', '窯火最怕風，夜裡我多看兩眼。', '棚戶那幾家孩子，聽到梆子就不哭了。'],
      ['你夜裡也不睡？跟我走一段吧。', '這燈是我爹傳下來的，罩子換過三回。']),
    P_('sc_zd_watch', 'zhendong', '魯長夜', '更夫', [66, 40], [65, 41], [7, 18], robe('#4a5a5a', '#3a3a3a', 2),
      ['鎮東夜裡安靜，只有渠水響。', '我敲梆子，青龍營的人聽了換崗。', '經閣的燈常常亮到三更。', '下雨天的梆子聲傳不遠。'],
      ['你也是夜裡做事的人吧？', '天亮前那一更最冷。']),
    P_('sc_zn_lamp', 'zhennan', '紅燭三', '點燈人', [71, 27], [72, 27], [8, 17], robe('#8a3a2e', '#2a2420', 0, { hat: '#3a2a1a' }),
      ['入夜我先點燈，半夜再出來打更。', '鎮南的燈籠全是紅的，一盞都不能少。', '點燈竿長一丈二，夠得著二樓的簷。', '賭坊門口那串最費油。'],
      ['你要走夜路？我給你多點一盞。', '夜市散了，燈還得亮到天明。'])
  ];
})();
for (const d of SC_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
const SC_DEF = (id) => SC_NPCS.find(d => d.id === id);

/* ---------- 共用 ---------- */
const SCX = { fx: [], anim: new WeakMap(), shops: null, shopMap: '', lamps: null, lampMap: '', ms: 0, frames: 0 };
const SC_LOG = [];   // 最近演過的：{ id 流水號, map, t, n（第幾條）, k 種類 }（測試看；只留 60 筆）
const scMin = () => S.t % 1440;
const scGeng = (t) => { const h = Math.floor(((t === undefined ? S.t : t) % 1440) / 60); return h >= 19 && h < 21 ? '一更' : h >= 21 && h < 23 ? '二更' : h >= 23 || h < 1 ? '三更' : h < 3 ? '四更' : h < 5 ? '五更' : ''; };
const scHash = (a, b) => (h2(a, b, 1940) * 1e6) | 0;
const scPickH = (L, a, b) => L[scHash(a, b) % L.length];   // 不用 rnd()：同一刻同一人說的固定
let SC_SEQ = 0;
function scNote(k, n) { SC_LOG.push({ id: ++SC_SEQ, map: mapId(), t: S.t, n, k }); if (SC_LOG.length > 60) SC_LOG.shift(); }
// 一個物件名（'A|B'）在這張圖上離 near 最近的那一格
function scFindObj(spec, near) {
  if (!spec) return null;
  for (const n of spec.split('|')) {
    const o = O[n]; if (o === undefined) continue; let best = null, bd = 1e9;
    for (let k = 0; k < MW * MH; k++) if (OB[k] === o) { const x = k % MW, y = (k / MW) | 0, d = Math.abs(x - near.x) + Math.abs(y - near.y); if (d < bd) { bd = d; best = { x, y, k }; } }
    if (best) return best;
  }
  return null;
}
const scEnt = (id) => id && S.ents.find(e => e.def === id && !e.dead);
// 響一下：聲波、物件晃、動手的人做動作，短音照距離小聲
function scPerform(src, who, act, snd) {
  const now = performance.now();
  if (who && who.st !== 's' && !who.down) {
    if (act === 'beat' || act === 'light') SCX.anim.set(who, { a: act === 'light' ? 'sc_light' : 'forge', until: now + 3200 });
    if (act) UI.emote(who, act === 'bow' ? '…' : '♪');
  }
  const at = src || (who ? { x: who.x, y: who.y, k: -1 } : null);
  if (at) { SCX.fx.push({ x: at.x, y: at.y, k: at.k, t0: now, col: snd === 'chime' || snd === 'bell' ? '255,236,170' : '236,226,206' }); if (SCX.fx.length > 6) SCX.fx.shift(); }
  scSnd(snd, at ? Math.abs(at.x - P.x) + Math.abs(at.y - P.y) : 20);
}
function scBellRun(row, i) {
  const [, snd, msg, objs, whoId, act] = row;
  let who = scEnt(whoId);
  if (!who && objs.startsWith('ani:')) { const kind = objs.slice(4); who = S.ents.find(e => e.k === 'ani' && !e.dead && (kind === 'hen' ? DEF[e.def].hen || /hen/.test(e.def) : e.def.includes(kind))); }
  const src = objs.startsWith('ani:') ? null : scFindObj(objs, who || P);
  scPerform(src, who && (!src || mdist(who, src) <= 4) ? who : (src ? null : who), act, snd);
  log(msg, 'sys'); scNote('bell', i);
}

/* ---------- 每一步（mapTick 之後）：報時、巡街、開市收市、飯點 ---------- */
function scTick() {
  if (!S || !P || P._away || S.over || !outdoors()) return;
  const id = mapId(), m = scMin(), L = SC_BELL[id];
  if (L) L.forEach((row, i) => { if (row[0] === m) scBellRun(row, i); });
  const W = SC_WALK[id]; if (W && !S.ents.some(e => e.def === W.id)) scSpawn(W);
  scShopTick(m); scMealTick(m);
}
function scSpawn(W) {
  const d = DEF[W.id], e = mkNpc(d), h = hour(); S.ents.push(e); refreshBag(e);
  const sl = inHours(h, d.sleep), a = sl ? d.bed : (scTarget(d) || d.pos); e.x = a[0]; e.y = a[1];
  if (S.ents.some(o => o !== e && !o.dead && o.x === e.x && o.y === e.y) || (P.x === e.x && P.y === e.y)) placeNear(e, d.pos[0], d.pos[1]);
  if (sl && e.x === d.bed[0] && e.y === d.bed[1]) e.st = 's';
}
{ const F0 = mapTick; mapTick = function () { try { return F0.apply(this, arguments); } finally { hookRun(scTick); } }; }

/* ---------- 巡街：這一圈走到哪 ---------- */
function scWin(W) {   // 現在在哪一圈裡：{ a 起點的 S.t, kind }；不在任何一圈回 null
  const m = scMin(), d0 = S.t - m;
  for (const [s, kind] of W.wins) { let a = d0 + s; if (a > S.t) a -= 1440; if (S.t - a < SC_DUR[kind]) return { a, kind }; }
  return null;
}
const scWalkOf = (d) => SC_WALK[d.map];
// 這個人現在該往哪一點走（不在巡街、走完了回 null＝照作息回住處）
function scTarget(d) {
  const W = scWalkOf(d); if (!W || mapId() !== d.map) return null;
  const e = S.ents.find(x => x.def === d.id && !x.dead); if (!e) return null;
  const w = scWin(W); if (!w) return null;
  if (!e.sc || e.sc.w !== w.a) e.sc = { w: w.a, i: 0, p: -1, t: S.t };
  return e.sc.i < W.route.length ? W.route[e.sc.i] : null;
}
// 到了一點：停一下（報更、點燈）；停夠了往下一點。卡住太久（被人擋著）跳過這一點
function scArrive(e) {
  const d = DEF[e.def], W = scWalkOf(d), tg = scTarget(d); if (!tg || !e.sc) return;
  const S0 = e.sc, w = scWin(W);
  if (S0.p < 0 && Math.abs(e.x - tg[0]) + Math.abs(e.y - tg[1]) <= 1) {
    S0.p = S.t; if (P._away) return;
    const lit = w.kind === 'light', near = mdist(e, P) <= 24;
    if (lit) { say(e, scPickH(W.light, S0.i, day())); scPerform(null, e, 'light', 'light'); }
    else { say(e, `「${scGeng()}天——${scPickH(W.say, S0.i, day())}」`); scPerform(null, e, 'beat', 'clap'); }
    if (S0.i === 0) {
      if (lit) { log(`${d.n}扛著點燈竿出了門，沿街一盞一盞點起紅燈籠。`, 'sys'); scNote('light', 0); }
      else if (near) { log(`梆、梆——${d.n}提著燈走過街口：「${scGeng()}了，小心火燭。」`, 'sys'); scNote('watch', 0); }
    }
    return;
  }
  if (S0.p >= 0 && S.t - S0.p >= 2) { S0.i++; S0.p = -1; S0.t = S.t; return; }
  if (S0.p < 0 && S.t - S0.t > 50) { S0.i++; S0.t = S.t; }
}
{ const A0 = anchorOf; anchorOf = function (d, h) {
  if (d && d.scw) { const tg = scTarget(d); if (tg) return [0, tg[0], tg[1], 0]; }
  if (d && d.shop) { const s = scShopDoor(d); if (s) return [0, s.in[0], s.in[1], 0]; }
  return A0.apply(this, arguments);
}; }
// 巡街的人一步走兩格（一圈不到兩個小時）；走完一步看到了沒
{ const N0 = npcTurn; npcTurn = function (e) {
  const d = e && e.k === 'npc' && DEF[e.def];
  if (!d || !d.scw) return N0.apply(this, arguments);
  const r = N0.apply(this, arguments), tg = scTarget(d);
  if (tg && !e.dead && e.st !== 's' && e.st !== 'h' && e.st !== 'f' && !e.down && !e.follow && Math.abs(e.x - tg[0]) + Math.abs(e.y - tg[1]) > 1) N0.apply(this, arguments);
  scArrive(e);
  return r;
}; }
// 撞他說話：夜裡報現在幾更、今晚有沒有事
function scTonight() {
  if (typeof mistPhase === 'function' && mistPhase()) return '紅霧在附近，今晚別出鎮。';
  if (S.ents.some(e => !e.dead && e._law)) return '差役在追人，街上不太平。';
  const w = wxNow(); if (/rain|downpour|thunder/.test(w)) return '下雨，梆子聲傳不遠，你早點回去。';
  if (/snow|blizzard/.test(w)) return '雪大，屋簷下的冰溜子當心。';
  if (/fog/.test(w)) return '霧大，看不清人，我多喊兩聲。';
  return '今晚太平，沒什麼事。';
}
{ const T0 = talkLine; talkLine = function (e) {
  const d = e && e.k === 'npc' && DEF[e.def];
  if (!d || !d.scw || e.st === 's' || P.wanted || P.karma <= -30) return T0.apply(this, arguments);
  const g = scGeng();
  return g ? `「現在${g}。${scTonight()}」` : hour() >= 17 && hour() < 19 ? `「還沒起更，天黑了我才出門。${scTonight()}」` : T0.apply(this, arguments);
}; }

/* ---------- 鎮南的燈：點燈人走到哪一點，那一帶的燈才亮 ---------- */
function scLampIdx(L) {
  const W = SC_WALK.zhennan;
  if (SCX.lampMap !== CUR_MAP + BLD.length) { SCX.lampMap = CUR_MAP + BLD.length; SCX.lamps = new Map(); }
  const key = Math.round(L.x) + ',' + Math.round(L.y); let i = SCX.lamps.get(key);
  if (i === undefined) { let bd = 1e9; W.route.forEach(([x, y], j) => { const dd = Math.abs(x - L.x) + Math.abs(y - L.y); if (dd < bd) { bd = dd; i = j; } }); SCX.lamps.set(key, i); }
  return i;
}
// 今晚點到第幾點（之前的都亮）；點燈人不在、這一圈還沒輪到回 null（照 1D 原本的時刻）
function scLitN() {
  const W = SC_WALK.zhennan, e = S.ents.find(x => x.def === W.id && !x.dead); if (!e) return null;
  const a = S.t - scMin() + W.wins[0][0]; if (S.t < a) return 0;
  if (S.t - a >= SC_DUR.light) return Infinity;
  return e.sc && e.sc.w === a ? e.sc.i + (e.sc.p >= 0 ? 1 : 0) : 0;
}
{ const F0 = atLampOn; atLampOn = function (L, hh) {
  const r = F0.apply(this, arguments);
  if (CUR_MAP !== 'zhennan' || hh < 17) return r;
  const n = scLitN(); return n === null ? r : scLampIdx(L) < n;
}; }

/* ---------- 開市收市：會上鎖的店，掌櫃到門口；關著時門口上門板 ---------- */
function scShops() {
  const key = CUR_MAP + ':' + BLD.length; if (SCX.shopMap === key) return SCX.shops;
  SCX.shopMap = key; SCX.shops = [];
  for (const e of S.ents) {
    const d = DEF[e.def]; if (e.k !== 'npc' || !d || !d.shop || !d.pos) continue;
    const z = BIN[K(d.pos[0], d.pos[1])]; if (z === undefined || z < 0 || !BLD[z]) continue;
    const dr = BLD[z].doors.find(([, , o]) => !o.inner && o.night); if (!dr) continue;
    const inn = DIRS.map(([dx, dy]) => [dr[0] + dx, dr[1] + dy]).find(([x, y]) => inb(x, y) && BIN[K(x, y)] === z && passable(x, y, e) && !OB[K(x, y)]);
    if (inn) SCX.shops.push({ id: d.id, z, door: [dr[0], dr[1]], in: inn });
  }
  return SCX.shops;
}
const scOpenWin = (m) => (m >= 356 && m < 384 ? 'open' : m >= 1250 && m < 1260 ? 'close' : '');
function scShopDoor(d) {
  if (!S || !outdoors() || !scOpenWin(scMin()) || (typeof festAnchor === 'function' && festAnchor(d))) return null;
  return scShops().find(s => s.id === d.id) || null;
}
function scShopTick(m) {
  const w = scOpenWin(m); if (!w) return;
  const L = scShops(); if (!L.length) return;
  const near = L.some(s => Math.abs(s.door[0] - P.x) + Math.abs(s.door[1] - P.y) <= 30);   // 附近有會上鎖的店才說
  if (near && m === 360) { log('街上的鋪子卸下門板，開市了。', 'sys'); scNote('open', 0); }
  if (near && m === 1250) { log('鋪子在上門板了，要買東西趁早。', 'sys'); scNote('close', 0); }
  for (const s of L) {
    const e = scEnt(s.id), key = day() * 2 + (w === 'open' ? 0 : 1);
    if (!e || e.st === 's' || e._scD === key || e.x !== s.in[0] || e.y !== s.in[1]) continue;
    e._scD = key; say(e, chQuote(scPickH(CHAT[w], s.z, day()))); scNote(w + 'say', s.z);
  }
}

/* ---------- 飯點：客店那邊有人聲 ---------- */
function scMealTick(m) {
  if (m !== 720 && m !== 1080) return;
  let b = null, bd = 1e9;
  for (const z of new Set(BIN)) { if (z < 0 || !BLD[z] || !AT_SHOPB(BLD[z])) continue; const B = BLD[z], dd = Math.abs(B.x + B.w / 2 - P.x) + Math.abs(B.y + B.h / 2 - P.y); if (dd < bd) { bd = dd; b = B; } }
  if (!b || bd > 60) return;
  log(m === 720 ? `${b.n}的灶上開了鍋，飯菜香飄到街上。` : `${b.n}裡傳來划拳聲，吃晚飯的人坐滿了。`, 'sys'); scNote('meal', m);
  const z = BLD.indexOf(b), k = S.ents.find(e => e.k === 'npc' && !e.dead && e.st !== 's' && DEF[e.def] && (DEF[e.def].inn || DEF[e.def].shop) && BIN[K(e.x, e.y)] === z);
  if (k) say(k, m === 720 ? '「熱湯熱飯，進來坐——」' : '「晚飯有了，裡頭還有位子——」');
}

/* ---------- 畫面：門板、聲波、巡街的燈（包 lighting：門板在光影前，聲波與燈火在光影後） ---------- */
const SC_TMP = [];
{ const F0 = lighting; lighting = function (now) {
  if (!S || !P) return F0.apply(this, arguments);
  let t0 = performance.now(), t1 = 0;
  const x0 = camx - 20, x1 = camx + VW + 20, y0 = camy - 20, y1 = camy + VH + 20, inV = (x, y) => x * 16 > x0 && x * 16 < x1 && y * 16 > y0 && y * 16 < y1;
  for (const s of scShops()) { const [x, y] = s.door; if (!inV(x, y) || !bldClosed(s.z) || entAt(x, y) || (P.x === x && P.y === y)) continue; scPlankDraw(vg, x * 16 - camx, y * 16 - camy); }
  const na = nightAlpha();
  if (na > .2) for (const e of S.ents) {
    if (e.dead || e.st === 's' || !DEF[e.def] || !DEF[e.def].scw || !inV(e.x, e.y)) continue;
    const [ax, ay] = rpos(e, now); LIGHTS.push({ x: ax, y: ay, r: 3, o: 0 }); SC_TMP.push([Math.round(ax * 16 + 12 - camx), Math.round(ay * 16 + 6 - camy)]);
  }
  SCX.ms += performance.now() - t0;
  try { return F0.apply(this, arguments); } finally {
    t1 = performance.now();
    if (SC_TMP.length) LIGHTS.splice(LIGHTS.length - SC_TMP.length, SC_TMP.length);
    for (const [sx, sy] of SC_TMP) scLampDraw(vg, sx, sy, 1); SC_TMP.length = 0;
    SCX.fx = SCX.fx.filter(f => now - f.t0 < 3200);   // now 是這一格開始的時刻，可能比記下的 t0 早一點
    for (const f of SCX.fx) {
      const t = Math.max(0, now - f.t0) / 3200; if (!inV(f.x, f.y)) continue;
      scRippleDraw(vg, f.x * 16 + 8 - camx, f.y * 16 + 2 - camy, t, f.col);
      if (f.k >= 0 && t < .6 && ((now / 240) | 0) % 2 === 0 && NOW - TA_JOLT.t > 110) TA_JOLT = { k: f.k, t: now, dx: ((now / 480) | 0) % 2 ? 1 : -1, flash: 0 };   // 鐘、鼓、船晃一下
    }
    SCX.ms += performance.now() - t1; SCX.frames++;
  }
}; }
// 手上的動作：敲（打鐵那一套）、點燈（竿子舉高）只演幾秒，不存檔
TA_ANIM.sc_light = { tool: () => ({ id: 'brush', tint: 'fe' }), f: [[0, 12, 6, 0, 0, 380], [0, 12, 3, 0, -1, 420, 1], [0, 12, 4, 0, -1, 300]] };
{ const F0 = taNpc; taNpc = function (e) {
  const a = SCX.anim.get(e); if (!a || performance.now() > a.until || e.anim) return F0.apply(this, arguments);
  e.anim = a.a; try { return F0.apply(this, arguments); } finally { delete e.anim; }
}; }

/* ---------- 音：自己合成的小聲短音（照「聲音」頁的總音量×音效、靜音；遠了更小） ---------- */
// 一段：[波形, 起頻, 終頻, 長度秒, 音量, 晚幾秒]，跟 sound.js 的寫法一樣
const SC_FX = {
  bell: [['sine', 523, 520, 1.4, 1], ['sine', 1310, 1300, 0.7, 0.35], ['sine', 523, 520, 1.2, 0.6, 1.1]],
  plate: [['triangle', 1800, 1750, 0.15, 0.8], ['triangle', 1800, 1750, 0.15, 0.8, 0.28], ['triangle', 1800, 1750, 0.2, 0.8, 0.56]],
  clap: [['square', 900, 860, 0.05, 0.5], ['noise', 1400, 1200, 0.04, 0.6], ['square', 900, 860, 0.05, 0.5, 0.32], ['noise', 1400, 1200, 0.04, 0.6, 0.32]],
  drum: [['sine', 110, 60, 0.35, 1], ['noise', 220, 120, 0.08, 0.6], ['sine', 110, 60, 0.35, 1, 0.55], ['sine', 110, 60, 0.5, 1, 1.1]],
  horn: [['sawtooth', 220, 232, 1.0, 0.35], ['sine', 440, 452, 1.0, 0.5]],
  conch: [['sine', 300, 330, 1.1, 0.9], ['triangle', 600, 640, 0.9, 0.25]],
  cloud: [['triangle', 1200, 1150, 0.25, 0.7], ['triangle', 1200, 1150, 0.3, 0.7, 0.4]],
  gong: [['sine', 300, 280, 1.3, 0.9], ['noise', 600, 400, 0.4, 0.4]],
  chant: [['sawtooth', 200, 260, 0.4, 0.3], ['sawtooth', 260, 200, 0.45, 0.3, 0.55]],
  rooster: [['triangle', 700, 1100, 0.12, 0.6], ['triangle', 1100, 1300, 0.1, 0.6, 0.12], ['triangle', 1300, 800, 0.4, 0.6, 0.22]],
  dog: [['square', 520, 340, 0.08, 0.4], ['noise', 700, 400, 0.06, 0.5], ['square', 500, 330, 0.08, 0.4, 0.2]],
  chime: [['sine', 2000, 2000, 0.35, 0.45], ['sine', 2600, 2600, 0.3, 0.35, 0.14], ['sine', 2000, 2000, 0.35, 0.45, 0.3]],
  whirr: [['noise', 700, 1300, 0.7, 0.7]],
  light: [['noise', 900, 2400, 0.18, 0.5]]
};
let SC_AC = null, SC_OUT = null;
const scVolOK = () => SND && !SND.state().off && !SND.vol.muted && SND.vol.sfx > 0;
function scUnlock() { if (SC_AC || !scVolOK()) return; try { SC_AC = new (window.AudioContext || window.webkitAudioContext)(); SC_OUT = SC_AC.createGain(); SC_OUT.connect(SC_AC.destination); if (SC_AC.resume) SC_AC.resume(); } catch (e) { SC_AC = null; } }
addEventListener('pointerdown', scUnlock, true); addEventListener('keydown', scUnlock, true);
document.addEventListener('visibilitychange', () => { if (SC_AC) try { document.hidden ? SC_AC.suspend() : SC_AC.resume(); } catch (e) { /* 不支援就照放 */ } });
const SC_SNDLOG = [];   // 最近叫過的 [名字, 距離, 音量]（測試看）
function scSnd(name, dist) {
  const L = SC_FX[name]; if (!L) return;
  const g = 0.16 * Math.max(0.2, 1 - dist / 70) * (SND ? SND.vol.master * SND.vol.sfx / 0.35 : 1);   // 音效滑桿在預設 0.35 時是 0.16
  SC_SNDLOG.push([name, dist, +g.toFixed(3)]); if (SC_SNDLOG.length > 40) SC_SNDLOG.shift();
  if (!SC_AC || SC_AC.state !== 'running' || !scVolOK() || document.hidden) return;
  try {
    const c = SC_AC, t0 = c.currentTime + 0.01; SC_OUT.gain.value = g;
    for (const [w, f0, f1, d, v, dl] of L) {
      const t = t0 + (dl || 0), gn = c.createGain(); gn.connect(SC_OUT);
      gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(v, t + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
      let src;
      if (w === 'noise') {
        src = c.createBufferSource(); const b = c.createBuffer(1, Math.ceil(c.sampleRate * d) + 1, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; src.buffer = b;
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2; bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + d); src.connect(bp); bp.connect(gn);
      } else { src = c.createOscillator(); src.type = w; src.frequency.setValueAtTime(f0, t); src.frequency.exponentialRampToValueAtTime(f1, t + d); src.connect(gn); }
      src.onended = () => gn.disconnect(); src.start(t); src.stop(t + d + 0.02);
    }
  } catch (e) { /* 出不了聲就算了 */ }
}
