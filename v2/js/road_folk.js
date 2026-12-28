'use strict';
/* V2-1G 路上的人：各區過路的行旅（docs/specs/batch41/b41_1G.md）。
 * 從圖邊的出口、鎮的城門、渡口進來，照路走到另一頭出去或進鎮；只有一個出口的圖走到遠處的路邊歇個腳再回頭。
 * 什麼時候有人上路：每 10 分鐘照「圖＋時刻」的雜湊擲一次（wr，不吃 rnd、讀檔重算一樣）：清晨多、正午少、黃昏趕著進鎮、夜裡幾乎沒有；雨雪天少；節慶與大賽前後多。
 * 走的路：照 ROAD 格找（路一步算 1、鎮裡的街 2、路外 5；田、屋裡、門不走），每個目的地一張「離目的地多遠」的表，從哪一格都能往下走（被野獸嚇跑離了路也走得回來）。
 * 臨時的人：e.rf = { o 起點, d 終點, t0, i 說到第幾句, rest 歇到幾時, back 回頭了, lead 跟著誰, prev, dir, w 等了幾步 }。同時最多 RF_CAP 個；存檔不留（serialize、換圖時拿掉），回到圖上、讀檔後照時辰重新生。
 * 遇到野獸會跑、被追上會喊；你在旁邊把野獸打死，他道謝給一點銀子（一天一次，S.flags.rfThx）。撞他：從哪來往哪去、路上聽來的事（現成的傳聞、獸潮、遊方市集…）、他自己的話。
 * 自動化瀏覽器底下（navigator.webdriver）預設不生，舊測試照舊；window.LIVE_TEST 或 window.RF_TEST 打開。手上牽的、推的、拖的畫在 art_road_folk.js。 */

const RF_CAP = 7;   // 一張圖同時最多幾個（同行的也算）
const RF_SLOT = 10, RF_BASE = 0.3, RF_FILL = 300;   // 每 10 分鐘擲一次；回到圖上時把前五個小時上路、還沒走完的補上
// 每個時辰上路的多寡（0–23 時）：清晨出門的多、正午少、黃昏趕著進鎮、夜裡幾乎沒有
const RF_HOUR = [.02, .02, .02, .02, .03, .5, 1, 1, .8, .6, .45, .25, .2, .25, .4, .55, .7, .8, .6, .3, .12, .03, .03, .02];
const RF_WX = { rain: .5, downpour: .2, fog: .8, heavyfog: .5, snow: .5, blizzard: .1 };
const RF_HY = ['wild', 'guandao', 'fuzhao', 'nanhuang'];   // 灰窯原、官道這一帶；其餘沒寫大區的圖都算西山
const rfGroup = (m) => (RF_HY.includes(m) ? 'hy' : { beishan: 'bei', nanshan: 'nan', dongshan: 'dong', kunlun: 'kun', haine: 'hw', haiwai: 'hw' }[MAPS[m] && MAPS[m].region] || 'xi');
const rfLive = () => !navigator.webdriver || !!window.LIVE_TEST || !!window.RF_TEST;

/* ---------- 各區的人：照現成的人物零件組合（lookAsIs：照給的樣子畫）；prop 是牽著、推著、拖著的（art_road_folk.js） ---------- */
// g 哪一區、m 只在哪幾張圖、spd 一步走幾格（0.5＝走一步歇一步）、pair 帶著誰（同一個代號＝同袍、結伴）、hours 只在這幾個時辰上路、bow 一步一拜
const RF_LK = (o) => Object.assign({ hair: '#2e2620', skin: 2, pants: '#3a3430' }, o);
const RF_KINDS = {
  rf_peddler: { g: 'hy', n: '過路貨郎', look: RF_LK({ head: 'douli', hat: '#a8885a', body: 'short', cloth: '#6a7a5a', back: 'pole' }),
    lines: ['擔子沉，歇口氣就走。', '針頭線腦，到了鎮上才開擔。', '這一路的茶攤，我閉著眼都數得出來。'] },
  rf_kiln: { g: 'hy', n: '推車窯工', prop: 'cart', look: RF_LK({ head: 'kerchief', hat: '#8a7a6a', body: 'short', cloth: '#7a6a5a', dirty: 1 }),
    lines: ['一車碗盞，顛碎一個就白跑了。', '窯裡出的貨，往驛站送。', '路上坑多，推車的最怕下雨。'] },
  rf_donkey: { g: 'hy', n: '趕驢的', prop: 'donkey', look: RF_LK({ head: 'band', hat: '#5a4a3a', body: 'vest', cloth: '#8a6a4a', hand: 'cane' }),
    lines: ['這驢脾氣倔，走走停停。', '驢背上是兩袋鹽，別碰。', '驢比人還認得路。'] },
  rf_courier: { g: 'hy', n: '驛卒', spd: 2, look: RF_LK({ head: 'cap', hat: '#3a3a4a', body: 'leather', cloth: '#5a4a3a', waist: 'token' }),
    lines: ['公文要緊，讓一讓！', '趕在天黑前送到下一站。', '跑了一整天，腿都不是自己的了。'] },
  rf_home: { g: 'hy', n: '返鄉的漢子', pair: 'rf_homekid', look: RF_LK({ head: 'topknot', body: 'short', cloth: '#6a5a4a', back: 'bundle' }),
    lines: ['出門三年，總算回家了。', '家裡的田不知荒成什麼樣。', '孩子長高了，娘怕是認不得。'] },
  rf_camel: { g: 'xi', n: '趕駝的', prop: 'camel', look: RF_LK({ head: 'turban', hat: '#c8b890', body: 'cloak', cloth: '#8a6a4a', trim: '#5a4a3a' }),
    lines: ['駝隊走得慢，可是走得遠。', '駝鈴一響，就知道快到了。', '沙裡來的貨，到鎮上換鹽。'] },
  rf_shep: { g: 'xi', n: '牧羊人', prop: 'sheep', look: RF_LK({ head: 'furcap', hat: '#6e5a3a', body: 'leather', cloth: '#7a5a3a', hand: 'staff' }),
    lines: ['羊群吃到哪，我就走到哪。', '別嚇著羊，牠們膽子小。', '今年草好，羊都肥了。'] },
  rf_baihu: { g: 'xi', n: '白虎巡邊兵', pair: 'rf_baihu', look: RF_LK({ head: 'helmet', body: 'armor', cloth: '#d8d4c8', hand: 'spear' }),
    lines: ['巡邊，閒人別往關口靠。', '這一帶近來不太平。', '走路看著點，別往溝裡走。'] },
  rf_hide: { g: 'xi', n: '收皮子的', look: RF_LK({ head: 'douli', hat: '#7a6a4a', body: 'vest', cloth: '#6a5040', back: 'pack', waist: 'pouch' }),
    lines: ['有好皮子嗎？價錢好說。', '狼皮最搶手，入冬前收得多。', '皮子要曬乾了才值錢。'] },
  rf_sled: { g: 'bei', n: '拉雪橇的', prop: 'sled', look: RF_LK({ head: 'furcap', hat: '#5a4a3a', body: 'furcoat', cloth: '#7a6a5a' }),
    lines: ['雪厚的時候，雪橇比車好使。', '繩子勒得肩膀生疼。', '這一橇是凍肉，送進城去。'] },
  rf_xuanwu: { g: 'bei', n: '玄武營兵', pair: 'rf_xuanwu', look: RF_LK({ head: 'helmet', body: 'armor', cloth: '#3a4a5a', hand: 'saber', back: 'shield' }),
    lines: ['換防了，回營裡烤火去。', '北邊的冰牆又裂了一道。', '站了一夜的崗，腳都凍麻了。'] },
  rf_icefish: { g: 'bei', n: '背冰魚的', look: RF_LK({ head: 'kerchief', hat: '#5a6a7a', body: 'furcoat', cloth: '#5a5a6a', back: 'basket' }),
    lines: ['冰洞裡撈的魚，凍得硬邦邦。', '趁魚還新鮮，趕早市。', '鑿冰鑿得手都裂了。'] },
  rf_hunter: { g: 'bei', n: '拖獵物的', prop: 'carcass', look: RF_LK({ head: 'furcap', hat: '#6a5a3a', body: 'leather', cloth: '#6a4a2a', hand: 'bow', waist: 'knife' }),
    lines: ['這頭鹿拖了半座山。', '雪地裡跟了牠兩天。', '肉分一半給村裡。'] },
  rf_lychee: { g: 'nan', n: '挑荔枝的', look: RF_LK({ head: 'douli', hat: '#c8a868', skin: 3, body: 'short', cloth: '#a85a4a', back: 'pole' }),
    lines: ['荔枝離枝三天就變味，得快。', '這一擔是要進城的。', '嚐一顆？不行，數過的。'] },
  rf_incense: { g: 'nan', n: '進香的', look: RF_LK({ head: 'kerchief', hat: '#c2402e', body: 'gown', cloth: '#8a5a6a', hand: 'lantern' }),
    lines: ['去朱雀廟上香，求家裡平安。', '香要趕在日出前燒才靈。', '走了兩天，腳底都起泡了。'] },
  rf_herbs: { g: 'nan', n: '採藥的', look: RF_LK({ head: 'douli', hat: '#8a7a4a', skin: 3, body: 'vest', cloth: '#5a6a4a', back: 'basket', hand: 'hoe' }),
    lines: ['山裡的藥，雨後最好採。', '這株草是退熱的。', '走山路，記著看腳下的蛇。'] },
  rf_miao: { g: 'nan', n: '趕集的苗家', look: RF_LK({ head: 'turban', hat: '#3a3a5a', skin: 3, body: 'short', cloth: '#2a3a5a', trim: '#c2402e', back: 'basket' }),
    lines: ['趕集去，換些鹽和針。', '背簍裡是自家織的布。', '集上熱鬧，去晚了就散了。'] },
  rf_fox: { m: ['qingqiu'], hours: [18, 24], n: '戴狐面的', mask: 1, look: RF_LK({ head: 'bun', hair: '#3a2a2a', body: 'gown', cloth: '#a8483a', hand: 'lantern' }),
    lines: ['夜市要開了，去晚了沒位子。', '狐面是青丘的規矩，夜裡戴著。', '月亮出來，路就好認了。'] },
  rf_seafood: { g: 'dong', n: '挑海貨的', look: RF_LK({ head: 'band', hat: '#4a6a7a', body: 'short', cloth: '#4a6a7a', back: 'pole' }),
    lines: ['蝦乾、海帶，往山裡送。', '海邊的貨，越往裡走越值錢。', '這擔子腥味大，你站遠些。'] },
  rf_scholar: { g: 'dong', n: '書院學子', pair: 'rf_scholar', look: RF_LK({ head: 'topknot', body: 'gown', cloth: '#5a6a8a', hand: 'book' }),
    lines: ['先生說今天要背完這一篇。', '進城買紙墨，順道看看榜。', '走路也在背書，別笑我。'] },
  rf_monk: { g: 'dong', n: '行腳僧', look: RF_LK({ head: 'tonsure', body: 'kasaya', cloth: '#b8783a', hand: 'staff' }),
    lines: ['施主安好，貧僧路過。', '雲遊到此，化一口齋飯。', '路遠不怕，心定就好。'] },
  rf_salt: { g: 'dong', n: '鹽販', look: RF_LK({ head: 'band', hat: '#6a6a6a', body: 'vest', cloth: '#8a8a7a', back: 'pack' }),
    lines: ['鹽是官家的買賣，我有鹽引。', '海鹽白，山裡人搶著要。', '一包鹽，換一隻雞。'] },
  rf_pilgrim: { g: 'kun', n: '轉山的', spd: 0.5, bow: 1, look: RF_LK({ head: 'kerchief', hat: '#8a3a2a', skin: 3, body: 'cloak', cloth: '#7a3a2a', trim: '#d9b45a' }),
    lines: ['轉山一圈，消一年的罪過。', '一步一拜，不能省。', '山神看著呢，走慢點不要緊。'] },
  rf_sutra: { g: 'kun', n: '背經的', look: RF_LK({ head: 'tonsure', body: 'kasaya', cloth: '#8a2a2a', back: 'box' }),
    lines: ['經卷要送到上頭的廟裡。', '背上這箱比我還老。', '經不能沾雪，得包好。'] },
  rf_yak: { g: 'kun', n: '趕犛牛的', prop: 'yak', look: RF_LK({ head: 'furcap', hat: '#4a3a2a', skin: 3, body: 'furcoat', cloth: '#6a4a3a', hand: 'cane' }),
    lines: ['犛牛走高山，比馬穩。', '牛背上是茶磚和鹽巴。', '牠喘一口，我也喘一口。'] },
  rf_jade: { g: 'kun', n: '採玉的', look: RF_LK({ head: 'band', hat: '#5a6a5a', skin: 3, body: 'short', cloth: '#5a5a4a', back: 'basket', hand: 'hammer' }),
    lines: ['河床裡撿的玉，十塊九塊是石頭。', '崑崙的玉，外頭肯出高價。', '水冷，手都沒知覺了。'] },
  rf_merchant: { g: 'hw', n: '下船的客商', look: RF_LK({ head: 'cap', hat: '#2a2a3a', body: 'gown', cloth: '#3a5a6a', back: 'box' }),
    lines: ['船晃了三天，腳底還發飄。', '貨在後頭，先來看看行情。', '海上的風浪，比傳的還大。'] },
  rf_porter: { g: 'hw', n: '扛貨的船夫', look: RF_LK({ head: 'kerchief', hat: '#4a5a6a', skin: 3, body: 'bare', back: 'bundle' }),
    lines: ['貨扛到貨棧，就能領工錢。', '潮水不等人，得趕。', '這包是什麼，我也不知道。'] },
  rf_qgsmith: { g: 'hw', n: '奇肱匠人', prop: 'parts', look: RF_LK({ head: 'band', hat: '#8a6a3a', body: 'leather', cloth: '#5a4a3a', waist: 'keys' }),
    lines: ['飛車的骨架，拆開了才推得動。', '這個輪子歪一分，車就飛不穩。', '奇肱的手藝，海外數一數二。'] },
  rf_pearl: { g: 'hw', n: '採珠的', look: RF_LK({ head: 'kerchief', hat: '#6a8a9a', skin: 3, body: 'short', cloth: '#4a7a8a', back: 'basket' }),
    lines: ['珠蚌要趁退潮撈。', '一簍蚌，開不出一顆好珠。', '海水鹹，眼睛都泡紅了。'] }
};
// 跟著大人的孩子：只說孩子話（沒有自己的家，不送回家）
const RF_KID = { n: '跟著的孩子', look: RF_LK({ head: 'twin', hair: '#3a2a22', body: 'kid', cloth: '#a8683a', kid: 1 }), lines: ['爹，還要走多久？', '我走得動！', '前面有一隻蝴蝶！'] };
for (const id in RF_KINDS) {
  const k = RF_KINDS[id];
  DEF[id] = { id, n: k.n, role: '過路的人', job: 'drifter', temper: 'frank', lvl: 2, look: k.look, lookAsIs: 1, pos: [0, 0], sched: [[0, 0, 0, 0]], lines: k.lines, rf: 1 };
  AFF_GIFT[id] = GIFT_JOB.drifter;
}
DEF.rf_homekid = { id: 'rf_homekid', n: RF_KID.n, role: '過路的孩子', job: 'kid', temper: 'frank', lvl: 1, look: RF_KID.look, lookAsIs: 1, sched: [[0, 0, 0, 0]], lines: RF_KID.lines, rf: 1 };
AFF_GIFT.rf_homekid = GIFT_JOB.kid;

/* ---------- 圖上的出入口與路 ---------- */
// 出入口：{ x, y, k: 'ex' 出口｜'gate' 城門｜'dock' 渡口、山口（沒有出口的圖從哪裡來）｜'rest' 歇腳的路邊, n 叫什麼 }
let RF_MAP = null;   // { m, d, ends, cost, fields: Map(格 → 離那一格多遠) }；換圖、換日重算
const RF_INF = 0xffffffff;
function rfMap() {
  if (RF_MAP && RF_MAP.m === CUR_MAP && RF_MAP.d === day()) return RF_MAP;
  const M = MAPS[mapId()], cost = new Uint8Array(MW * MH), W = { k: 'npc' };
  for (let k = 0; k < MW * MH; k++) {
    const x = k % MW, y = (k / MW) | 0;
    if (BIN[k] >= 0 || GR[k] === G.FIELD || OB[k] === O.DOOR || OB[k] === O.EXIT || !passable(x, y, W)) continue;
    cost[k] = ROAD[k] ? 1 : inTown(x, y) ? 2 : 5;
  }
  RF_MAP = { m: CUR_MAP, d: day(), cost, fields: new Map(), ends: [] };
  const E = RF_MAP.ends, near = (x, y, r) => E.some(e => Math.abs(e.x - x) + Math.abs(e.y - y) <= r);
  for (const ex of M.exits || []) { const [x, y] = exitIn(ex); if (cost[K(x, y)]) E.push({ x, y, k: 'ex', n: MAPS[ex.to].name }); }
  if (M.town) for (const g of M.town.gates) { const c = M.town.gates.filter(h => Math.abs(h[0] - g[0]) + Math.abs(h[1] - g[1]) <= 2), [x, y] = c[c.length >> 1]; if (!near(x, y, 3) && cost[K(x, y)]) E.push({ x, y, k: 'gate', n: M.town.name }); }
  if (!E.length && M.entry) {   // 沒有出口的圖（海外靠船、山裡的村子）：從你上岸、進山的那一格附近來
    let b = -1; for (let r = 0; r <= 5 && b < 0; r++) for (let dy = -r; dy <= r && b < 0; dy++) for (let dx = -r; dx <= r; dx++) { const x = M.entry[0] + dx, y = M.entry[1] + dy; if (inb(x, y) && cost[K(x, y)]) { b = K(x, y); break; } }
    if (b >= 0) E.push({ x: b % MW, y: (b / MW) | 0, k: 'dock', n: rfGroup(mapId()) === 'hw' ? '船上' : '山外' });
  }
  if (E.length && E.length < 2) {   // 只有一頭：走到遠處的路邊歇個腳再回頭（離得最遠的那一段路、再挑一處離它也遠的）
    const D = rfField(E[0].x, E[0].y), road = [];
    for (let k = 0; k < MW * MH; k++) if (ROAD[k] && D[k] !== RF_INF && !OB[k] && ZN[k] < 0 && !inTown(k % MW, (k / MW) | 0)) road.push(k);
    road.sort((a, b) => D[b] - D[a]);
    const a = road[0]; if (a !== undefined && D[a] >= 20) {
      E.push({ x: a % MW, y: (a / MW) | 0, k: 'rest' });
      const b = road.find(k => D[k] >= 20 && Math.abs(k % MW - a % MW) + Math.abs(((k / MW) | 0) - ((a / MW) | 0)) >= 25); if (b !== undefined) E.push({ x: b % MW, y: (b / MW) | 0, k: 'rest' });
    }
  }
  return RF_MAP;
}
// 離 (tx, ty) 多遠（照路的步數）；同一張圖記著
function rfField(tx, ty) {
  const R0 = RF_MAP, t = K(tx, ty); if (R0.fields.has(t)) return R0.fields.get(t);
  const C = R0.cost, D = new Uint32Array(MW * MH).fill(RF_INF), B = [[], [], [], [], [], []]; let cur = 0, left = 1;
  D[t] = 0; B[0].push(t);
  while (left > 0) {
    const b = B[cur % 6]; if (!b.length) { cur++; continue; }
    const k = b.pop(); left--; if (D[k] !== cur) continue;
    const x = k % MW, y = (k / MW) | 0;
    for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const nk = K(nx, ny), c = C[nk]; if (!c) continue; const nd = cur + c; if (nd < D[nk]) { D[nk] = nd; B[nd % 6].push(nk); left++; } }
  }
  R0.fields.set(t, D); return D;
}

/* ---------- 什麼時候有人上路 ---------- */
const rfH = (t, i) => wr('rf:' + mapId(), t, i);
function rfWx(t) {
  const ev = SHL_TIME.wxEventAt(t); if (ev && ev.phase === 'strike') return 0.2;   // 颶風、獸潮、紅霧來襲
  return RF_WX[SHL_TIME.weatherHere(t)] || 1;
}
// 節慶、大賽的前一天到當天（含好幾天的節）：往這裡來的人多一倍，而且多半進鎮
let RF_FK = '', RF_FV = 1;
function rfFest() {
  const key = mapId() + ':' + day(); if (RF_FK === key) return RF_FV; RF_FK = key; RF_FV = 1;
  const Y = SHL_DATA.TIME.YEAR_DAYS, d = SHL_TIME.seasonOf(S.t) * SHL_DATA.TIME.SEASON_DAYS + SHL_TIME.dayOfSeason(S.t);
  const near = (at, days) => { let k = at[0] * SHL_DATA.TIME.SEASON_DAYS + at[1] - d; if (k < -Y / 2) k += Y; if (k > Y / 2) k -= Y; return k >= -(days || 1) && k <= 1; };
  const L = (typeof fjCal === 'function' ? fjCal() : []).filter(E => (E.map ? E.map === mapId() : !!townHere() && festTown() !== 'none'));
  for (const id of typeof CUP_IDS !== 'undefined' ? CUP_IDS : []) if (CUP[id].map === mapId()) L.push({ at: CUP[id].at, days: 1 });
  if (L.some(E => near(E.at, E.days))) RF_FV = 2;
  return RF_FV;
}
const rfKindsHere = (h) => Object.keys(RF_KINDS).filter(id => { const k = RF_KINDS[id]; return (k.m ? k.m.includes(mapId()) : k.g === rfGroup(mapId())) && (!k.hours || (h >= k.hours[0] && h < k.hours[1])); });
// 這個時刻（10 分鐘一格）有沒有人上路：{ o 起點, d 終點, kind } 或 null。只看圖與時刻，不吃亂數
function rfPlan(t) {
  const E = rfMap().ends; if (E.length < 2) return null;
  const h = Math.floor(t / 60) % 24, nightK = rfKindsHere(h).filter(id => RF_KINDS[id].hours);
  const p = nightK.length ? 0.25 * rfWx(t) : RF_BASE * RF_HOUR[h] * rfWx(t) * rfFest();
  if (rfH(t, 0) >= p) return null;
  const pickW = (L, u) => { const s = L.reduce((a, x) => a + x[1], 0); if (!s) return -1; let v = u * s; for (const [i, w] of L) if ((v -= w) < 0) return i; return L[L.length - 1][0]; };
  const fest = rfFest() > 1, morn = h >= 5 && h < 10, eve = h >= 15 && h < 20;
  const o = pickW(E.map((e, i) => [i, e.k === 'rest' ? 0 : e.k === 'gate' ? (morn ? 3 : 1) : 1]), rfH(t, 1)); if (o < 0) return null;
  const d = pickW(E.map((e, i) => [i, i === o || mdist(e, E[o]) < 8 ? 0 : e.k === 'gate' ? (eve ? 6 : fest ? 4 : 1) : 1]), rfH(t, 2)); if (d < 0) return null;
  const ks = nightK.length ? nightK : rfKindsHere(h).filter(id => !RF_KINDS[id].hours); if (!ks.length) return null;
  return { o, d, kind: ks[Math.floor(rfH(t, 3) * ks.length)] };
}
const rfIs = (e) => !!(e.rf || e.yb);   // e.yb：外區地點、路上的事裡的人（dyn2.js）
const rfCount = () => S.ents.reduce((n, e) => n + (e.rf && !e.dead ? 1 : 0), 0);
const RF_DONE = new Set();   // 這一趟在圖上走完了的（換圖、讀檔清掉）：同一個時刻不再生一次
// 生一隊：站在 at（沒給就起點）；帶著的人站在旁邊
function rfSpawn(t, pl, at) {
  const id = 'rf_' + t, K0 = RF_KINDS[pl.kind], E = rfMap().ends;
  if (RF_DONE.has(id) || S.ents.some(e => e.id === id) || rfCount() + (K0.pair ? 2 : 1) > RF_CAP) return null;
  const free = (x, y) => passable(x, y, { k: 'npc', rf: 1 }) && !entAt(x, y) && !(P.x === x && P.y === y);
  const [x, y] = at || [E[pl.o].x, E[pl.o].y]; if (!free(x, y)) return null;
  const mk = (def, eid, x, y, o) => { const d = DEF[def], hp = 10 + d.lvl * 6; return Object.assign({ id: eid, k: 'npc', def, x, y, hp, mhp: hp, lvl: d.lvl, gold: 0, inv: [], aff: 0, st: 'n', anger: 0, fx: 1, rf: Object.assign({ o: pl.o, d: pl.d, t0: t, i: 0 }, o) }); };
  const e = mk(pl.kind, id, x, y); S.ents.push(e);
  if (K0.pair) { const s = DIRS.map(([dx, dy]) => [x + dx, y + dy]).find(([a, b]) => free(a, b)); if (s) S.ents.push(mk(K0.pair, id + 'b', s[0], s[1], { lead: id })); }
  return e;
}
// 回到圖上（換圖、讀檔、時間跳過去）：前幾個小時上路、照腳程算還在半路上的，放到他現在該走到的地方
function rfRefill() {
  RF_DONE.clear(); const t1 = Math.floor(S.t / RF_SLOT) * RF_SLOT;
  for (let t = t1; t > S.t - RF_FILL; t -= RF_SLOT) {
    const pl = rfPlan(t); if (!pl) continue;
    const E = rfMap().ends, dst = E[pl.d], D = rfField(dst.x, dst.y), K0 = RF_KINDS[pl.kind];
    let k = K(E[pl.o].x, E[pl.o].y), n = Math.floor((S.t - t) / 2 * (K0.spd || 1)), gone = D[k] === RF_INF;
    for (; n > 0 && !gone; n--) {
      const x = k % MW, y = (k / MW) | 0; let nk = -1;
      for (const [dx, dy] of DIRS) { const q = K(x + dx, y + dy); if (inb(x + dx, y + dy) && D[q] < (nk < 0 ? D[k] : D[nk])) nk = q; }
      if (nk < 0 || D[nk] === 0) gone = true; else k = nk;
    }
    if (!gone && t < S.t) rfSpawn(t, pl, [k % MW, (k / MW) | 0]);
  }
}

/* ---------- 每一步（mapTick）：該上路的上路；走完的、倒在路上太久的、走太久的收掉 ---------- */
let RF_S = null, RF_M = null;
function rfTick() {
  if (!rfLive() || !outdoors() || P._away) return;
  if (RF_S !== S || RF_M !== mapId()) { RF_S = S; RF_M = mapId(); rfRefill(); }
  if (S.t % RF_SLOT === 0) { const pl = rfPlan(S.t); if (pl) rfSpawn(S.t, pl); }
  const busy = (e) => (HEAD && HEAD.e === e) || (PANEL && PANEL.e === e);
  for (let i = S.ents.length - 1; i >= 0; i--) {
    const e = S.ents[i]; if (!e.rf || busy(e)) continue;
    const age = S.t - e.rf.t0;
    if ((e.dead && S.t - e.deadT > 120) || age > 720 || (age > 600 && mdist(e, P) > 14)) { RF_DONE.add(e.id); S.ents.splice(i, 1); }
  }
}
{ const MT0 = mapTick; mapTick = function (o) { MT0(o); hookRun(rfTick); }; }

/* ---------- 走（npcTurn：醒著、沒被惹毛的過路人） ---------- */
function rfGone(e) {
  if ((HEAD && HEAD.e === e) || (PANEL && PANEL.e === e)) return;   // 你正跟他說話：等說完
  RF_DONE.add(e.id); const i = S.ents.indexOf(e); if (i >= 0) S.ents.splice(i, 1);
}
const rfFree = (x, y, e) => passable(x, y, e) && !entAt(x, y) && !(P.x === x && P.y === y);
// 附近最近的野獸（看得見、5 格內）
function rfFoe(e) {
  let best = null, bd = 6;
  for (const m of S.ents) { if (m.dead || m.k !== 'mon') continue; const d = mdist(m, e); if (d < bd && los(m.x, m.y, e.x, e.y)) { bd = d; best = m; } }
  return best;
}
// 往離 m 遠的那一格：回 [x, y]，沒有更遠的回 null（鎮民躲人躲獸也用，folk_see.js）
function awayFrom(e, m) {
  let best = null, bd = mdist(e, m);
  for (const [dx, dy] of DIRS) { const x = e.x + dx, y = e.y + dy; if (!rfFree(x, y, e)) continue; const d = Math.abs(x - m.x) + Math.abs(y - m.y); if (d > bd) { bd = d; best = [x, y]; } }
  return best;
}
// 遇到野獸：往離牠遠的那一格跑；被追上（貼著）喊救命
function rfFlee(e) {
  const m = rfFoe(e); if (!m) return false;
  if (!e.rf.scare || S.t - e.rf.scare > 30) UI.emote(e, '!');
  e.rf.scare = S.t; e.rf.foe = m.id;
  if (mdist(e, m) <= 1 && !(e.rf.yell > S.t)) { e.rf.yell = S.t + 10; say(e, DEF[e.def].job === 'kid' ? '哇——！' : '救命啊！野獸追上來了！'); }
  const best = awayFrom(e, m);
  if (best) { e.rf.dir = [best[0] - e.x, best[1] - e.y]; moveEnt(e, best[0], best[1]); }
  return true;
}
// 被野獸嚇過之後怎麼走（帶人的與跟著的算同一份）：牠還在附近就繞開牠 5 格走，繞不過去就原地等牠離開；
// 躲了 RF_DODGE.n 回、或等了 RF_DODGE.wait 步還過不去，就折回出發那頭（一趟只折一次）；折回也過不去、你又看不見他，就當他鑽小路走了
const RF_DODGE = { far: 12, keep: 6, ahead: 12, cells: 1500, n: 3, wait: 15 };
function rfGiveUp(e, T, L) {
  T.dodge = 0; T.hold = 0; delete T.aim;
  if (!T.turned) { T.turned = 1; T.rest = 0; T.back = T.back ? 0 : 1; if (mdist(e, P) <= 7 && los(e.x, e.y, P.x, P.y)) say(e, DEF[e.def].job === 'kid' ? '前面有野獸，我要回家！' : '那東西不走，今天過不去了。回頭吧。'); return; }
  if (mdist(L || e, P) > 14) rfGone(L || e);
}
// 繞路的下一格：只走離牠 keep 格以上的地方，找一段比現在近 ahead 的路；沒有回 null
function rfDetour(e, dst, m) {
  const T = e.rf, C = RF_MAP.cost, D = rfField(dst.x, dst.y), k0 = K(e.x, e.y), from = new Map([[k0, -1]]), q = [k0];
  if (T.aim === undefined) T.aim = Math.max(0, D[k0] - RF_DODGE.ahead);
  for (let i = 0; i < q.length && i < RF_DODGE.cells; i++) {
    const k = q[i]; if (i && D[k] <= T.aim) { let c = k; while (from.get(c) !== k0) c = from.get(c); return [c % MW, (c / MW) | 0]; }
    for (const [dx, dy] of DIRS) { const x = (k % MW) + dx, y = ((k / MW) | 0) + dy, nk = K(x, y); if (!inb(x, y) || from.has(nk) || !C[nk] || Math.abs(x - m.x) + Math.abs(y - m.y) < RF_DODGE.keep || OB[nk] === O.DOOR || !rfFree(x, y, e)) continue; from.set(nk, k); q.push(nk); }
  }
  return null;
}
function rfWary(e, dst, L) {   // 回 true：這一步已經決定好了
  const R0 = e.rf, T = (L || e).rf, m = R0.foe && S.ents.find(x => x.id === R0.foe && !x.dead);
  if (!m || mdist(e, m) > RF_DODGE.far) { if (R0.foe) { delete R0.foe; delete R0.aim; T.hold = 0; } if (T.dodge && S.t - (R0.scare || 0) > 120) T.dodge = 0; return false; }
  const D = rfField(dst.x, dst.y), k0 = K(e.x, e.y);
  let p = null;
  if (R0.aim === undefined) for (const [dx, dy] of DIRS) {   // 照原路走的下一格離牠還夠遠，或是越走越遠：照走（有兩格可走挑遠的）
    const x = e.x + dx, y = e.y + dy; if (!inb(x, y) || D[K(x, y)] >= D[k0] || !rfFree(x, y, e) || OB[K(x, y)] === O.DOOR) continue; const d = mdist({ x, y }, m);
    if ((d >= RF_DODGE.keep || d > mdist(e, m)) && (!p || d > mdist({ x: p[0], y: p[1] }, m))) p = [x, y];
  }
  p = p || rfDetour(e, dst, m);
  if (p) { T.hold = 0; R0.prev = [e.x, e.y]; R0.dir = [p[0] - e.x, p[1] - e.y]; moveEnt(e, p[0], p[1]); if (D[K(e.x, e.y)] <= R0.aim) delete R0.aim; }
  else { delete R0.aim; if ((T.hold = (T.hold || 0) + 1) > RF_DODGE.wait) rfGiveUp(e, T, L); }
  return true;
}
// 往終點走一格：照距離表往下走；擋著的是人就換位（等過一步；歇腳的路到底了，回頭時跟自己帶的人也換）；是你就等，等久了繞一下
function rfMove(e, dst) {
  const D = rfField(dst.x, dst.y), k0 = K(e.x, e.y), d0 = D[k0];
  if (d0 === RF_INF) { if (!stepTo(e, dst.x, dst.y)) e.rf.w = (e.rf.w || 0) + 1; return false; }   // 站在表上沒有的格：照一般的找路走回來（passable 對過路的人本來就不准進屋、踩田）
  let best = null, bd = d0, side = null, other = null;
  for (const [dx, dy] of DIRS) {
    const x = e.x + dx, y = e.y + dy; if (!inb(x, y)) continue; const nk = K(x, y);
    if (D[nk] === RF_INF || !passable(x, y, e) || OB[nk] === O.DOOR) continue;
    if (P.x === x && P.y === y) continue;
    const o = entAt(x, y);
    if (o) { if (D[nk] < bd && o.k !== 'mon' && o.st !== 's' && !o.down) other = o; continue; }
    if (D[nk] < bd) { bd = D[nk]; best = [x, y]; } else if (D[nk] <= d0 + 5 && !side) side = [x, y];
  }
  e.rf.w = best ? 0 : (e.rf.w || 0) + 1;
  // 前面那個過路人也正往同一邊走：不換位（換了兩個人原地互換、等待歸零，永遠輪不到下面的繞路）
  if (other && other.rf && !other.rf.rest && other.rf.dir && e.x + other.rf.dir[0] === other.x && e.y + other.rf.dir[1] === other.y) other = null;
  if (!best && other && e.rf.w >= 2) { e.rf.prev = [e.x, e.y]; e.rf.dir = [other.x - e.x, other.y - e.y]; swapEnt(e, other); other._path = null; e.rf.w = 0; return true; }
  if (!best && side && e.rf.w >= 4) best = side;   // 你站在路上擋著：等一會兒，往旁邊讓一步繞過去
  if (!best) return false;
  e.rf.prev = [e.x, e.y]; e.rf.dir = [best[0] - e.x, best[1] - e.y]; moveEnt(e, best[0], best[1]);
  return true;
}
function rfTurn(e) {
  const R0 = e.rf, L = R0.lead && S.ents.find(x => x.id === R0.lead && !x.dead);
  if (R0.lead && !L) return rfGone(e);   // 帶他的人走了（出了圖、進了鎮），他也走
  if (rfFlee(e)) { const T = (L || e).rf; if (!e.rf.run) { e.rf.run = 1; delete e.rf.aim; if ((T.dodge = (T.dodge || 0) + 1) > RF_DODGE.n) rfGiveUp(e, T, L); } return; }
  e.rf.run = 0;
  if (L && mdist(e, L) > 1 && rfWary(e, L, L)) return;
  if (L) {   // 跟著大人、同袍：貼在他走過的那一格後面
    if (mdist(e, L) <= 1) return;
    const p = L.rf.prev; if (p && mdist(e, { x: p[0], y: p[1] }) === 1 && rfFree(p[0], p[1], e)) { R0.dir = [p[0] - e.x, p[1] - e.y]; moveEnt(e, p[0], p[1]); } else stepTo(e, L.x, L.y);
    return;
  }
  if (R0.rest) { if (S.t < R0.rest) return; R0.rest = 0; R0.back = 1; }
  const E = rfMap().ends, dst = E[R0.back ? R0.o : R0.d], K0 = RF_KINDS[e.def];
  if (!dst) return rfGone(e);
  if (e.x === dst.x && e.y === dst.y) {
    if (dst.k === 'rest' && !R0.back) { R0.rest = S.t + 20 + Math.floor(rfH(R0.t0, 9) * 30); return; }   // 歇個腳再回頭
    return rfGone(e);
  }
  const f = S.ents.find(x => x.rf && x.rf.lead === e.id && !x.dead); if (f && mdist(e, f) > 3 && !R0.turned) return;   // 等等後面的（折回頭的往他們那邊走，不用等）
  if (K0.spd === 0.5 && (S.t / 2 + R0.t0 / 10) % 2) return;   // 一步一拜：走一步、拜一步
  for (let n = K0.spd > 1 ? K0.spd : 1; n > 0; n--) if (rfWary(e, dst, null) || !rfMove(e, dst) || (e.x === dst.x && e.y === dst.y)) break;
}
// 正被野獸嚇著的不閒聊（chatter.js 的泡泡不會說「哈哈」）
{ const CO0 = chatOk; chatOk = function (e, now) { return !(e.rf && e.rf.scare && S.t - e.rf.scare < 30) && CO0(e, now); }; }
{ const NT0 = npcTurn; npcTurn = function (e) { if (e.rf && !e.down && !e.follow && e.st === 'n') return rfTurn(e); return NT0(e); }; }

/* ---------- 存檔不留、換圖拿掉、時間跳過去重新生 ---------- */
{ const SER0 = serialize; serialize = function () {
  const es = S.ents; if (!es.some(rfIs)) return SER0();
  S.ents = es.filter(e => !rfIs(e)); try { return SER0(); } finally { S.ents = es; }
}; }
{ const GM0 = gotoMap; gotoMap = function () { S.ents = S.ents.filter(e => !rfIs(e)); RF_M = null; return GM0.apply(this, arguments); }; }
{ const OB0 = outBack; outBack = function () { S.ents = S.ents.filter(e => !rfIs(e)); RF_M = null; return OB0.apply(this, arguments); }; }

/* ---------- 撞他說兩句：從哪來往哪去、路上聽來的、他自己的話 ---------- */
function rfWay(e) {
  const E = rfMap().ends, R0 = e.rf, a = E[R0.back ? R0.d : R0.o], b = E[R0.back ? R0.o : R0.d]; if (!a || !b) return '';
  const from = a.k === 'gate' ? `打${a.n}出來` : a.k === 'rest' ? `在${regionName(a.x, a.y)}歇過腳` : `打${a.n}來`;
  const to = R0.rest ? '在這兒歇個腳，等會兒就回' : R0.back ? `這就回${b.n}去` : b.k === 'gate' ? `進${b.n}去` : b.k === 'rest' ? `到${regionName(b.x, b.y)}歇個腳` : `往${b.n}去`;
  return `${from}，${to}。`;
}
// 路上聽來的：你聽過的傳聞（五天內）、獸潮要來、灰窯原的遊方市集與流寇營、最近的人事；不另編消息
function rfNews(e) {
  const L = [], d = day(), N = S.npc;
  if (N) for (const r of N.heard.slice(-3)) if (d - r.d <= 5) L.push('路上聽人說，' + r.text.replace(/^聽說/, ''));
  if (typeof tideSoon === 'function' && tideSoon()) L.push(tideRumor());
  if (onWild() && typeof dySites === 'function') for (const s of dySites()) if (s.st === 'on' && ['fair', 'camp', 'den'].includes(s.kind)) L.push(`${dySlot(s).n}有${dyName(s)}，${s.kind === 'fair' ? '熱鬧得很' : '我是繞著走的'}。`);
  if (N) for (const r of N.chron.filter(r => d - r.d <= 7 && NPC_STR.ev[r.ev]).slice(-2)) L.push(`聽說${r.seat}${r.n}${NPC_STR.ev[r.ev]}了。`);
  return L.length ? L[(e.rf.t0 / RF_SLOT + e.rf.i) % L.length] : '';
}
function rfLine(e) {
  const d = DEF[e.def], i = e.rf.i++ % 3;
  if (d.job === 'kid' || e.rf.lead) return pick(d.lines);
  const s = i === 0 ? rfWay(e) : i === 1 ? rfNews(e) : '';
  return s ? `「${s}」` : pick(d.lines);
}
{ const TL0 = talkLine; talkLine = function (e) { return e.rf && !wgfHush() && P.karma > -30 ? rfLine(e) : TL0(e); }; }

/* ---------- 救了他：你在旁邊打死了追他的野獸，他道謝給一點銀子（一天一次） ---------- */
KILL_HOOKS.push(function rfSaved(m) {
  if (m.k !== 'mon') return;
  const e = S.ents.find(x => x.rf && !x.dead && !x.rf.lead && x.rf.scare && S.t - x.rf.scare <= 60 && mdist(x, m) <= 10); if (!e) return;
  e.rf.scare = 0;
  if (S.flags.rfThx === day()) { queueMicrotask(() => say(e, '多謝、多謝！')); return; }
  const n = 3 + Math.floor(rfH(e.rf.t0, 8) * 4); S.flags.rfThx = day(); P.gold += n;
  queueMicrotask(() => { say(e, '多虧你出手！一點心意，別嫌少。'); log(`${eName(e)}連聲道謝，塞給你 ${n} 兩。`, 'good'); });   // 等「倒下了」那一行先出來
});
