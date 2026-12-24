'use strict';
/* V2-UD 節慶打磨（第 25 批）：
 *   村子也過神墜日：枯柳村、鹽井村（map_xibei.js XB_HOUSES，關房除外）、瘴口村的四間高腳屋、鎮西城東郊雜居巷的棚屋，入夜家家門口一盞門燈（fest2.js O.FDOORLAMP，
 *     光照照 FEST_LIGHT）；村口的小供桌整天擺著（擺一把素燭，一人一支，好去門燈下默哀）；雜糧攤、鹽攤、掛艾的攤 06–18 時歇市；村民有應景的話。
 *   鎮西城的放燈從東市後街的池塘移到南門外的小河：地圖生成後補一條橫過全圖的小河（不用亂數；南門大路過河處是橋），漂燈橫著流（fest2.js FJ_FD.h），
 *     岸邊蹲著兩個放燈的人（udTemp：過了就收）。
 *   日期卡：各地的節在「同一片地區」（那張圖，或人在戶外圖時與它相鄰的圖）節前三天起寫「再 N 天是某節・某地」、當天寫節名；滑鼠移上去說在哪、什麼時辰、能做什麼。
 * 物件沒有新編號（1470–1489 留著沒用）；存檔沒有新欄位（素燭拿過記在 S.fest.did.ud_candle，照 fest.js markDid）。 */

/* ---------- 村子的神墜日 ---------- */
// 各圖村子的住家門：[門 x, 門 y, 朝外 dx, dy]
const UD_DOORS = {
  xibei: () => Object.keys(XB_HOUSES).filter(h => h !== 'K').map(h => { const [x, y, w, hh] = XB_HOUSES[h]; return [x + (w >> 1), y + hh - 1, 0, 1]; }),
  zhangze: () => [[49, 6, 1, 0], [63, 6, -1, 0], [49, 15, 1, 0], [63, 15, -1, 0]],
  zhenxi: () => BLD.filter(b => b.map === 'zhenxi' && /^zx_s/.test(b.id)).map(b => { const [x, y] = b.doors[0]; return [x, y, 0, y === b.y ? -1 : 1]; })
};
// 門外那一格的旁邊（不擋門口），擠不下再往外一格
function udLamps() {
  const out = [];
  for (const [x, y, dx, dy] of (UD_DOORS[CUR_MAP] || (() => []))()) {
    const ox = x + dx, oy = y + dy;
    for (const s of [1, -1, 2, -2]) { const lx = ox + dy * s, ly = oy + dx * s; if (inb(lx, ly) && !OB[K(lx, ly)] && passable(lx, ly)) { out.push([lx, ly, O.FDOORLAMP]); break; } }
  }
  return out;
}
const UD_TABLES = { xibei: [[75, 59, O.FTABLE, 2], [30, 38, O.FTABLE, 2]], zhangze: [[59, 10, O.FTABLE, 2]] };   // 跟十二神祭同一張小供桌
for (const m in UD_TABLES) FEST_DECO[m].sz = (night) => UD_TABLES[m].concat(night ? udLamps() : []);
{ const Z0 = FEST_DECO.zhenxi.sz; FEST_DECO.zhenxi.sz = (night, f) => Z0(night, f).concat(night ? udLamps() : []); }   // 東郊雜居巷在城外，不算鎮裡
// 村子的供桌：神墜日擺香、白燈，一把素燭給村裡人拿
const udSzCun = () => festTown() === 'cun' && !!fjOn('fest_shenzhui');
{ const T0 = festTable; festTable = function () {
  if (!udSzCun()) return T0();
  UI.choice(ODEF[O.FTABLE].n, '神墜日的小供桌：一爐香、一盞白燈，不擺果子。桌角放著一把素燭，入夜誰家門燈下要站一會兒，就拿一支。', [
    [didToday('ud_candle') ? '拿一支素燭（拿過了）' : '拿一支素燭（一人一支）', () => { if (didToday('ud_candle')) return log('你今天拿過了。'); markDid('ud_candle'); addItem('fs_candle', 1); log('你從供桌上拿了一支素燭。'); UI.refresh(); }],
    ['離開']]);
}; }
// 村裡的攤子歇市（06–18 時，跟鎮上一樣）；村攤不在 BUILDINGS 裡，festShut 照不到
const UD_CUN_SHOP = ['xb_grain', 'xb_salt', ZZ_SHOP];
{ const F0 = festShut; festShut = function (sh, t) {
  const r = F0(sh, t); if (r || !UD_CUN_SHOP.includes(sh)) return r;
  const f = festsOf(t, 'cun').find(f => f.F.id === 'fest_shenzhui'), m = SHL_TIME.minOfDay(t);
  return f && t >= f.s && t < f.e && m >= 360 && m < 1080 ? f.name : '';
}; }
const UD_CUN_TALK = ['村裡就這幾戶，門燈一盞也不能少。', '攤子今天不擺，神墜日哪有做買賣的。', '供桌上有素燭，自己拿一支，入夜到門燈下站一會兒。', '我娘說，那天晚上天全黑了，是門口一盞燈把我爹領回來的。'];
{ const T0 = festTalk; festTalk = function () { const r = T0(); return r && udSzCun() && rnd() < .5 ? pick(UD_CUN_TALK) : r; }; }

/* ---------- 鎮西城南門外的小河（放燈） ---------- */
// 寬兩格、緩緩彎的小河，南門大路過河處鋪橋（ROAD 的格子）；橋兩邊各八格拉直，放燈處與放燈的人在北岸
const udRiverTop = (x) => (Math.abs(x - 50) <= 8 || Math.sin(x / 7) <= .2 ? 76 : 77);
{ const B0 = MAPS.zhenxi.build; MAPS.zhenxi.build = function () {
  B0();
  for (let x = 0; x < MW; x++) for (let y = udRiverTop(x); y <= udRiverTop(x) + 1; y++) { const k = K(x, y); if (ROAD[k]) GR[k] = G.BRIDGE; else { GR[k] = G.WATER; OB[k] = 0; } }
  if (S && P && S.map === 'zhenxi' && GR[K(P.x, P.y)] === G.WATER) { P.y = udRiverTop(P.x) - 1; OB[K(P.x, P.y)] = 0; }   // 舊存檔站在現在的河上：挪到北岸
}; }
// 岸邊蹲著放燈的人（放燈夜入夜；festAnchor 對 map 有寫的人會在十二神祭聚到鐘鼓樓前，站位離那裡超過 40 格就不去）
const UD_FD_NPC = [['ud_fd1', [42, 75], '「替我爹放一盞。他是那年冬天走的。」'], ['ud_fd2', [58, 75], '「燈漂得越遠，人走得越安心。」']];
for (const [id, pos, line] of UD_FD_NPC) DEF[id] = { id, n: '放燈的人', role: '放燈夜', job: 'herb', temper: 'quiet', lvl: 2, per: 3, map: 'zhenxi', flKneel: 1,
  look: { head: id === 'ud_fd1' ? 'bun' : 'short', hair: '#2a2622', skin: id === 'ud_fd1' ? 1 : 2, body: id === 'ud_fd1' ? 'dress' : 'tunic', cloth: id === 'ud_fd1' ? '#d9d2c8' : '#8a8478', pants: '#3a3630' },
  pos, sched: [[0, ...pos, 0]], lines: [line, '「（把燈輕輕推出去）」'] };
function udFdSync() {
  const f = mapId() === 'zhenxi' && CUR_MAP === 'zhenxi' && fjFd(), want = !!f && S.t >= f.s && S.t < f.e;
  for (let i = S.ents.length - 1; i >= 0; i--) if (S.ents[i].udTemp && !want) S.ents.splice(i, 1);
  if (want) for (const [id, pos] of UD_FD_NPC) if (!S.ents.some(e => e.def === id)) { const m = mkNpc(DEF[id]); m.udTemp = 1; placeNear(m, ...pos); S.ents.push(m); }
}
{ const FS0 = festSync; festSync = function () { FS0(); if (S && P) udFdSync(); }; }

/* ---------- 各地的節：守在固定位置的人（收注的把頭、秤手…）被看熱鬧的人佔了位子，就跟那人換位 ---------- */
{ const E0 = flEnts; flEnts = function () {
  E0(); const at = ydByDef();
  for (const id in FL_NPC) {
    const e = at.get(id), [px, py] = DEF[id].pos; if (!e || e.dead || DEF[id].sched[0][3] || (e.x === px && e.y === py)) continue;
    const o = entAt(px, py); if (!o || o.k !== 'npc' || DEF[o.def].flF || o.follow || (PANEL && PANEL.e === o)) continue;
    [o.x, o.y, e.x, e.y] = [e.x, e.y, px, py]; o._path = e._path = null;
  }
}; }

/* ---------- 日期卡：各地的節，同一片地區都看得到 ---------- */
// 聽得到消息：人在那張圖，或人在戶外圖、那張圖跟這裡相鄰（出口連著）
const udNear = (m) => m === mapId() || (!!MAPS[mapId()].out && (MAPS[mapId()].exits || []).some(e => e.to === m));
const UD_AT = { kaiyao: '灰窯窯場', weilie: '野徑岔口', guishi: '渡陰關', baihu: '鎮西城', quzhang: '瘴口村', kaicheng: '鹽井村', qiyu: '枯柳村', shougu: '撿骨師營地', jiqi: '破曉營' };
const UD_DO = {
  kaiyao: '搬煤添柴（窯幫聲望）、押頭一窯成不成、這天打造品級略高；開窯餅。', weilie: '三天裡交獵物給秤手比斤兩，第三天傍晚唱名、前三名有獎；獵人炙肉。',
  guishi: '蒙面商人賣平常買不到的貨（黑水盟八折）；守關兵這三夜突查多。', baihu: '圍觀校閱（見聞）；白虎軍名冊上的人點卯操演有賞；白虎小旗。城裡的店休市。',
  quzhang: '採蠱草交給老巫、買避瘴香囊；這天瘴氣累積減半。', kaicheng: '秤台邊買便宜粗鹽（限量）、挑鹽賺工錢；井邊鹽攤不開。',
  qiyu: '壇前獻水、獻牲得村民好感；會祝術的可以求雨。', shougu: '沒記號的軍牌交老撿骨師安葬（善名）；引魂香；聽墳的來歷。',
  jiqi: '在役的破曉兵到場祭旗，平民捐錢糧（破曉聲望）；祭旗酒。' };
const udHm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
// 最近的一個：{ id, k }（k 0＝節期內，1–3＝再幾天）
function udSoon() {
  const d = flDoy(S.t), Y = SHL_DATA.TIME.YEAR_DAYS; let best = null;
  for (const id of FL_IDS) {
    const F = FLX[id]; if (!udNear(F.map)) continue;
    const k = flDayOf(F, S.t) >= 0 ? 0 : (flStart(F) - d + Y) % Y;
    if (k <= 3 && (!best || k < best.k || (k === best.k && F.map === mapId()))) best = { id, k };
  }
  return best;
}
{ const H0 = hudClock; hudClock = function () {
  H0(); const s = S && udSoon(); if (!s) return; const F = FLX[s.id];
  $('c-date').insertAdjacentHTML('beforeend', `<b class="fest${s.k ? ' soon' : ''}"${tipAt('fl:' + s.id)}>・${s.k ? `${s.k === 1 ? '明天' : `再 ${s.k} 天`}是${F.n}・${UD_AT[s.id]}` : F.n}</b>`);
}; }
TIPS.fl = (id) => {
  const F = FLX[id]; if (!F) return null;
  const s = udSoon(), k = s && s.id === id ? s.k : null, [a, b] = F.hours;
  return { t: `${F.n}・${F.where}`, what: `${SHL_DATA.SEASONS[F.at[0]]}第 ${F.at[1]} 日${F.days > 1 ? `起 ${F.days} 天` : ''}，${udHm(a)}–${udHm(b)}。`, now: UD_DO[id],
    left: k ? `再 ${k} 天。` : flOn(id) ? '正在過。' : '今天，時辰還沒到或已經過了。', fix: F.map === mapId() ? '就在這張圖上。' : '在鄰近的地方，要過去才趕得上。' };
};
document.head.insertAdjacentHTML('beforeend', '<style>#c-date { max-width: 20em; display: flex; flex-wrap: wrap; justify-content: flex-end; white-space: nowrap; } #c-date .fest { cursor: help; }</style>');
