'use strict';
/* V2-Q 換地圖：一張圖＝一個 id＋一支生成函式（MAPS）。每張都是 MW×MH，用不到的地方填實心。
 * S.map 現在在哪張（沒有＝wild，舊存檔照讀）；S.maps 收著不在的那幾張的狀態（MAP_KEYS 那幾樣＋left 離開的時刻）。
 * 地圖陣列（GR、OB、ZN、BIN、ROAD、LIGHTS、DOORS、SIGNS、CONT_INIT、NODE_AT、OVAR）只放現在這張。
 * 不在的圖不跑回合；回到戶外圖時補跑錯過的換日（dawn 在地城裡不跑），鎮民直接站到作息表上的位置。
 * V2-BA 戶外圖（out: 1）各自帶 areas（地點）、lairs（野獸的窩）、layout（採集點）、exits（圖邊的出口 { to, x, y, hours }），
 * 換圖時換成全域的 AREAS、LAIRS、LAYOUT；選填 name、desc（出口問話）、wx（天候地點，SHL_DATA.WILDS 的代號）、entry（採集點從哪裡算走得到）、
 * tick（每步）、fx（畫面上的特效）、ground（地表的逐像素）、fog（起霧的濃度倍率）、dawn（天亮那一句）。 */
/* V2-CA 有鎮的圖帶 town：{ id 鎮代號（SHL_DATA.PLACES）, name, rect 外框（含柵）, gates 城門的格, jail { pos 牢裡站哪、b 牢房在哪棟（BLD 代號）、evid 證物箱的格 },
 * inn { pos 客房門內、bed 客房床 }, where(x, y) 鎮內的小地名 }。律法（目擊、追捕、坐牢）跟著現在這張圖的鎮；通緝（P.law）兩鎮共用。 */
const MAPS = { wild: { build: buildWorld, out: 1, name: '灰窯原', areas: AREAS, lairs: LAIRS, layout: LAYOUT,
  town: { id: 'huiyao', name: TOWN_NAME, rect: TOWN, ext: TOWN_EXT, gates: [[GATE_X, TOWN[3]], [GATE_X + 1, TOWN[3]]], jail: { pos: JAIL_POS, b: 'hy_board', evid: EVID_KEY }, inn: { pos: ROOM_POS, bed: ROOM_BED } },
  exits: [{ to: 'fuzhao', x: 97, y: 79, hours: 2 }, { to: 'guandao', x: 0, y: 38, hours: 1 }] } };   // dun.js 登記 guyao1、guyao2：{ build, init, name }；map_fuzhao.js 登記 fuzhao；map_guandao.js 登記 guandao
const MAP_KEYS = ['ents', 'cont', 'gitems', 'doors', 'fires', 'seen', 'nodes', 'trk', 'tarp', 'plants'];   // plants：採過的格子（V2-KE 起每張圖各一份）
let CUR_MAP = 'wild';   // 地圖陣列現在是哪一張（start 先 buildWorld）
const mapId = () => (S && S.map) || 'wild';
const onWild = () => mapId() === 'wild';   // 灰窯原（委託榜、地方好感、節慶、人事、獸潮、官道行商只在這裡）
const townHere = () => MAPS[mapId()].town || null;   // 這張圖的鎮（律法、門鎖、客棧、坐牢；V2-CA）
const outdoors = () => !!MAPS[mapId()].out;   // 戶外圖（天候、日夜、露宿、採集、野獸、撿柴）
// 地點的天候差異（舊版 wxOverride：腐骨沼三成的晴、陰天改成霧）：第二版一律問 weatherHere(t)，這裡補上現在這張圖的地點。
// shortcut: SHL_TIME 裡面自己叫的 weatherHere（stealthMult 的察覺距離）不吃地點，沼地的霧不縮短野獸的視野；要算時把 stealthMult 也包一層
const WX_HERE0 = SHL_TIME.weatherHere;
SHL_TIME.weatherHere = (t, loc) => WX_HERE0(t, loc || MAPS[mapId()].wx);

// 把地圖陣列換成 id 那張
function mapArrays(id) {
  if (CUR_MAP === id) return;
  for (const o of [DOORS, CONT_INIT, SIGNS, OVAR, NODE_AT]) for (const k in o) delete o[k];
  const m = MAPS[id]; AREAS = m.areas || []; LAIRS = m.lairs || []; LAYOUT = m.layout || {};
  m.build(); CUR_MAP = id;
  if (typeof mapRedraw === 'function') mapRedraw();   // render.js：換地表畫面、小地圖
}
function gotoMap(id, x, y) {
  const from = mapId(); if (!S.maps) S.maps = {};
  const pals = S.ents.filter(e => e.follow && !e.dead);   // 同伴跟著走
  S.ents = S.ents.filter(e => !pals.includes(e));
  const fs = S.fires; S.fires = []; fireSync();   // 營火從這張圖的陣列上拿掉，狀態跟著這張圖收起來
  const st = S.maps[from] = { left: S.t }; for (const k of MAP_KEYS) st[k] = k === 'fires' ? fs : S[k];
  S.map = id; const m = S.maps[id]; delete S.maps[id];
  // 新圖蓋到一半丟錯（例如沒有地城狀態就直接換到地城）：換回原來那張再丟出去。以前門的清單已經清空、牆與門還是舊圖的，之後每一幀都錯（reading 'b'）
  try { mapArrays(id); }
  catch (e) { for (const k of MAP_KEYS) S[k] = st[k]; S.ents.push(...pals); delete S.maps[from]; if (m) S.maps[id] = m; S.map = from; CUR_MAP = ''; mapArrays(from); fireSync(); throw e; }
  if (m) for (const k of MAP_KEYS) S[k] = m[k];
  else { S.ents = []; S.cont = {}; S.gitems = []; S.doors = {}; S.fires = []; for (const k of ['seen', 'nodes', 'trk', 'tarp', 'plants']) delete S[k]; MAPS[id].init(); }
  if (!S.plants) S.plants = {};   // 沒去過、或舊存檔收起來的圖沒有這份
  FLOATS = FLOATS.filter(f => f.ent === P); for (const s of SAYS.slice()) sayDrop(s); headClose();   // 上一張圖的飄字（跟著你的留著）、對白泡泡不帶過來
  P.x = x; P.y = y; P._path = null;
  for (const e of pals) {
    const p = DIRS.map(([dx, dy]) => [x + dx, y + dy]).find(([nx, ny]) => passable(nx, ny, e) && !entAt(nx, ny));
    if (p) { e.x = p[0]; e.y = p[1]; } else { e.x = x; e.y = y; }
    e._path = null; S.ents.push(e);
  }
  if (MAPS[id].out) outBack(m ? m.left : S.t);
  fireSync(); if (id === 'wild') questMark();
  if (typeof dunArrive === 'function') dunArrive();
  unstick(); UI.refresh();
}
// 回到戶外圖：補跑錯過的 06:00 換日（這張圖的，見 game.js dawn）；鎮民照作息表站好（睡覺時間就躺在床上）；野外的敵人回窩
function outBack(t0) {
  P._away = 1;
  for (let d = Math.floor((t0 - 360) / 1440) + 1; d * 1440 + 360 <= S.t; d++) dawn();   // 灰窯原的換日含鎮上的人事、傳聞（npcDawn）
  beastHour();   // 夜裡出沒的窩（逃兵）照現在的天色補上或收起（beast.js，每張戶外圖）
  P._away = 0;
  const h = hour(), taken = new Set([K(P.x, P.y)]);
  for (const e of S.ents) {
    e._path = null;
    if (e.dead) continue;
    if (e.k === 'mon') { const sp = LAIRS[e.lair] && lairSpot(LAIRS[e.lair], false); if (sp) { e.x = sp[0]; e.y = sp[1]; } e.aw = e.ret = 0; }   // 回窩旁的空格（不疊在窩那一格上）
    if (e.k !== 'npc' || e.follow || e.down) { taken.add(K(e.x, e.y)); continue; }
    const d = DEF[e.def], sl = d.sleep && inHours(folkHour(d), d.sleep) && !(e.awake > S.t);
    const a = sl ? [0, ...(d.bed || d.pos)] : e.hurt >= day() ? [0, ...(d.bed || d.pos)] : anchorOf(d, h), k = K(a[1], a[2]);
    if (taken.has(k)) { taken.add(K(e.x, e.y)); continue; }   // 那一格已經有人：原地不動，自己會走過去
    e.x = a[1]; e.y = a[2]; taken.add(k);
    if (sl) { e.st = 's'; e._bed = k; } else if (e.st === 's') e.st = 'n';
  }
}
// 讀檔（loadState）：舊存檔沒有 S.map 就是在地表；地圖陣列換成存檔那張
function mapLoad() {
  if (!S.map) S.map = 'wild'; if (!S.maps) S.maps = {};
  const w = S.maps.wild; if (w && !w.plants) { w.plants = S.plants || {}; S.plants = {}; }   // 舊存檔的 S.plants 只有一份：歸灰窯原
  if (!S.plants) S.plants = {};
  if (S.map !== 'wild') CUR_MAP = null;   // 地城每輪格局不同：同一張 id 也要照這份存檔重蓋
  mapArrays(S.map); if (typeof dunArrive === 'function') dunArrive(); if (typeof coachSync === 'function') coachSync(); }

/* ---------- 地圖出口（V2-BA）：圖邊的路口格子（O.EXIT），走上去問要不要動身；路上過 hours 小時，到對面那張圖通回來的出口往裡一格 ---------- */
const exitAt = (x, y) => (MAPS[mapId()].exits || []).find(e => e.x === x && e.y === y);
// 生成函式叫：出口格放上路口
function exitPlace(id) { for (const e of MAPS[id].exits || []) OB[K(e.x, e.y)] = O.EXIT; }
const exitIn = (e) => [clamp(e.x, 1, MW - 2), clamp(e.y, 1, MH - 2)];
// 那張圖的說明（desc）是照「從正門進去」寫的（路程、方向）：從別的出口過去就不帶，免得說錯路
function exitDesc(e) {
  const T = MAPS[e.to], back = (T.exits || []).find(b => b.to === mapId()), at = back && exitIn(back);
  return T.desc && (!at || !T.entry || mdist({ x: at[0], y: at[1] }, { x: T.entry[0], y: T.entry[1] }) <= 3) ? T.desc + '\n\n' : '';
}
function exitAsk(x, y) {
  const e = exitAt(x, y); if (!e) return;
  const T = MAPS[e.to];
  UI.choice(`往${T.name}`, exitDesc(e) + `往${T.name}（約 ${e.hours} 小時${mountRiding() ? '，騎馬快三成' : ''}）。`, [[`動身（約 ${e.hours} 小時）`, () => exitGo(e)], ['留下']]);
}
function exitGo(e) {
  if (S.over || S.arrest) return;
  P._away = 1; passTime(e.hours * 60, { safe: 1 }); P._away = 0;   // 路上不跑這張圖的戰鬥
  if (S.over || S.arrest) return;
  const from = mapId(), back = (MAPS[e.to].exits || []).find(b => b.to === from);
  gotoMap(e.to, ...exitIn(back || e));
  log(`走了約 ${e.hours} 小時，到了${regionName(P.x, P.y)}。`, 'sys'); save();
}
// 小地圖上的出口箭頭（render.js drawMini）：尖端在出口，朝圖外
function miniExits(g) {
  g.fillStyle = '#ffd84a';
  for (const e of MAPS[CUR_MAP].exits || []) {
    const [dx, dy] = e.y >= MH - 1 ? [0, 1] : e.y <= 0 ? [0, -1] : e.x <= 0 ? [-1, 0] : [1, 0];
    for (let i = 0; i < 5; i++) g.fillRect(e.x - dx * i, e.y - dy * i, 1, 1);
    for (let i = 1; i <= 2; i++) { g.fillRect(e.x - dx * i + dy * i, e.y - dy * i + dx * i, 1, 1); g.fillRect(e.x - dx * i - dy * i, e.y - dy * i - dx * i, 1, 1); }
  }
  // 小地圖底下寫出口通哪（第 37 批 7F）：箭頭照出口在哪一邊
  const el = $('c-exits'), t = MAPS[CUR_MAP].out ? (MAPS[CUR_MAP].exits || []).map(e => `<span>${exitArrow(e)}${MAPS[e.to].name} ${e.hours}時</span>`).join('') : '';
  if (el && el.innerHTML !== t) el.innerHTML = t;
}
const exitSide = (e) => (e.y <= 0 ? '北' : e.y >= MH - 1 ? '南' : e.x <= 0 ? '西' : '東');
const exitArrow = (e) => '↑↓←→'['北南西東'.indexOf(exitSide(e))];
// 每步（game.js tickPlayer）：這張圖自己的規則（腐骨沼的涉水）
function mapTick(o) { const m = MAPS[mapId()]; if (m.tick) m.tick(o); if (typeof coachSync === 'function') coachSync(); }   // 乘黃車的車把式（map_guandao.js）
