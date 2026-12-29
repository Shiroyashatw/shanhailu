'use strict';
/* 第 43 批 3C 懸賞（說明 docs/specs/batch43/b43_3C.md；總設計 README.md「懸賞」）。
 * 只有「打倒」：指名的一個（有名有姓的成年匪首、逃兵頭、劫道的、邪派散人，或有綽號的異獸），帶 0–3 個跟班，站在野外真的地圖上。
 * 每 2–3 天清晨各大區擲一次，同區最多 2 張；玩家不在那張圖只記帳，進圖才生（離鎮遠、走得到）。不用接、不佔手上的張數：誰打倒誰領，
 * 打倒拿到信物（任務物品，名字帶對象的名字），帶到任何一塊委託榜領賞。過期撤榜、記傳聞；信物撤榜後 3 天內照樣能領，再過就是普通雜物。
 * 榜上：用 3A 的 qbRowAdd 加列（那一區與鄰區的榜；帶著信物到哪塊都有「領賞」那列）；被通緝時每塊榜置頂一張自己的懸賞令。
 * 存檔：S.bt = [{ id, region, m, x, y, ox, oy, k 'h'人／'b'獸, base 池子的鍵, foe 底子的怪, name, crime, n 跟班, hp, dm 倍率, reward, risk, t0, due, st 0 在外／1 打倒了／2 領了／3 撤了, tok 信物的物品代號, end 領或撤的那天, trk 追蹤 }]
 *       S.btx = { d 處理到第幾天的清晨, nx { 大區: 下次擲的日子 }, seq, n 領賞幾次, rec 精簡帳 }。領了、撤了的 BT.keep 天後清掉（連同牠的怪與信物的登記）。
 *       第 48 批 8L（bounty2.js）加：st 4 逃掉了（back 哪天再出現、from 上次在哪張圖）、fled 逃過了、hard 硬單、big 連環單、clue 打聽到幾條、ask 問過誰、loot 被摸走的銀兩。
 * 對象的怪照每張圖各一份存在那張圖的 ents（e.bt＝懸賞 id，跟班另有 e.btf）；怪的資料 FOE['bt_'+id]、信物 ITEMS[tok] 是執行時登記的，讀檔時照 S.bt 補。 */

const BT = { road: 6, per: 2, gap: [2, 3], life: [5, 8], keep: 3, pay: [60, 400], payK: 12, near: 1, see: 8, early: 7, margin: 12, far: 12, off: 5,
  mult: { h: [2, 1.2], b: [2.2, 1.25] } };   // 生命、傷害倍率
const BT_RK = { xishan: 'xs', beishan: 'bs', dongshan: 'ds', nanshan: 'ns', kunlun: 'kl', haine: 'hn', haiwai: 'hw' };   // farprice.js 的大區 → QB_BOARD 的 region
const BT_ADJ = { xs: ['bs', 'ns', 'ds', 'kl', 'hn'], bs: ['xs'], ns: ['xs'], ds: ['xs'], kl: ['xs'], hn: ['xs', 'hw'], hw: ['hn'] };   // 照 FAR.ADJ
const BT_MAIN = { xs: 'yx_zx', bs: 'yx_zb', ds: 'yx_zd', ns: 'yx_zn', kl: 'yx_kl', hn: 'yx_hs', hw: 'yx_qg' };   // 領賞加這塊榜的人緣（沒有人緣的鎮加那家勢力的聲望）
const BT_NICK = { h: ['黑鬚', '獨眼', '刀疤', '鐵臂', '禿頭', '跛腳', '花臉', '瘦猴', '大嗓', '鬼手'], b: ['獨眼', '斷尾', '白額', '血口', '老疤', '黑背', '缺耳', '鐵爪'] };
// 池子：[鍵, 底子, 人h／獸b, 出沒的圖, 跟班 [少, 多], 罪狀（12 字內）]
const BT_POOL = {
  xs: [['xs_kou', 'bandit', 'h', ['wild', 'guandao'], [1, 2], ['劫了三趟鹽車。', '燒了官道邊的驛棚。', '搶了窯上的工錢。']],
    ['xs_bing', 'deserter', 'h', ['guandao', 'wild'], [1, 2], ['帶頭逃營，砍傷伍長。', '偷了關倉的軍糧。', '夜裡搶過三家莊戶。']],
    ['xs_lu', 'bandit', 'h', ['nanhuang', 'fuzhao', 'xibei'], [0, 2], ['在荒路上劫道。', '盜了南荒的古墳。', '搶藥農的藥簍。']],
    ['xs_lang', 'wolf', 'b', ['wild', 'nanhuang'], [1, 2], ['咬死了牧戶的羊。', '夜裡撲傷過路人。', '叼走了窯上的狗。']],
    ['xs_zhu', 'boar', 'b', ['wild'], [0, 1], ['拱爛了三畝麥田。', '撞翻了運柴的車。', '頂傷了砍柴的人。']],
    ['xs_chan', 'zz_toad', 'b', ['zhangze', 'xibei'], [0, 2], ['毒水壞了一口井。', '噴傷了採藥人。', '瘴氣漫進了村口。']]],
  bs: [['bs_bing', 'zb_desert', 'h', ['zhenbei', 'danhu'], [1, 2], ['逃了烽燧，劫糧車。', '砍傷了巡牆的兵。', '偷了城上的弩。']],
    ['bs_ma', 'bandit', 'h', ['danhu', 'hanyuan'], [1, 3], ['搶了皮貨商的雪橇。', '燒了冰部的帳篷。', '劫了兩趟鯨脂。']],
    ['bs_lu', 'deserter', 'h', ['danhu', 'hanyuan'], [0, 2], ['在冰牆下劫道。', '搶了獵戶的皮子。', '偷了關口的馬。']],
    ['bs_lang', 'dh_wolf', 'b', ['danhu', 'hanyuan'], [1, 2], ['咬死了守台的狗。', '撲傷了送糧的兵。', '夜夜繞著村子叫。']],
    ['bs_hui', 'zb_shanhui', 'b', ['zhenbei'], [0, 1], ['扔石頭砸破城門。', '搶了城外的糧袋。', '砸傷了放牧的人。']],
    ['bs_yao', 'hyn_yao', 'b', ['hanyuan'], [0, 2], ['咬斷了冰部的網。', '撲傷了鑿冰的人。', '吃光了醃魚。']]],
  ds: [['ds_fei', 'zd_pirate', 'h', ['zhendong'], [1, 2], ['劫了三條漕船。', '燒了碼頭的貨棧。', '砍傷了巡河的兵。']],
    ['ds_dao', 'ds_thief', 'h', ['miaoqun'], [1, 2], ['盜了廟裡的供器。', '刨了三座古墳。', '砸了神像取金。']],
    ['ds_kou', 'bandit', 'h', ['fusang', 'miaoqun'], [0, 2], ['在坡上劫道。', '搶了香客的盤纏。', '燒了山腳的茶棚。']],
    ['ds_cong', 'ds_cong', 'b', ['miaoqun'], [1, 2], ['咬死了廟祝的雞。', '撲傷了掃廟的人。', '夜裡掘開了墳。']],
    ['ds_ru', 'ds_zhuru', 'b', ['miaoqun'], [0, 2], ['偷吃供品還傷人。', '撲倒了挑水的人。', '叫一聲就鬧瘟。']],
    ['ds_ling', 'zd_ling', 'b', ['zhendong'], [0, 1], ['踩爛了城外的田。', '頂翻了牛車。', '撞傷了犁田的人。']]],
  ns: [['ns_si', 'zn_smug', 'h', ['zhennan'], [1, 2], ['走私銅錠，傷了差役。', '燒了稅卡的棚子。', '偷挖了官家的銅。']],
    ['ns_shan', 'gy2_bandit', 'h', ['ganyuan'], [1, 3], ['在崖道上劫商隊。', '推石頭砸死了騾子。', '搶了採羽人的貨。']],
    ['ns_hai', 'zy_pirate', 'h', ['zhaoyao'], [1, 2], ['劫了兩條漁船。', '燒了港邊的網棚。', '搶了蜂農的蜜。']],
    ['ns_hu', 'qq2_fox', 'b', ['qingqiu'], [0, 2], ['迷了路人在林裡繞。', '咬死了雞舍的雞。', '偷走了晾的肉。']],
    ['ns_she', 'zn_snake', 'b', ['zhennan'], [0, 2], ['咬傷了插秧的人。', '盤在井裡不走。', '吞了農家的雞蛋。']],
    ['ns_qu', 'gy2_quru', 'b', ['ganyuan'], [1, 2], ['啄傷了採羽人。', '搶了崖上的乾糧。', '撲落了一頭騾子。']]],
  kl: [['kl_pil', 'sw3_pil', 'h', ['sanwei'], [0, 1], ['拜裂教的散人，燒了經堂。', '在山口攔路傳邪法。', '傷了巡山的人。']],
    ['kl_kou', 'bandit', 'h', ['kunlun'], [1, 2], ['搶了軍需的騾隊。', '劫了上山的香客。', '偷了營裡的藥。']],
    ['kl_bing', 'deserter', 'h', ['kunlun'], [1, 2], ['從破曉營逃出來。', '偷了營裡的刀。', '在山道上劫道。']],
    ['kl_qin', 'kl_qinyuan', 'b', ['kunlun', 'sanwei'], [0, 2], ['螫傷了站哨的兵。', '毀了一片藥圃。', '螫死了馱馬。']],
    ['kl_chi', 'sw3_chi', 'b', ['sanwei'], [0, 1], ['抓走了營裡的羊。', '啄傷了送信的兵。', '夜裡撲人。']],
    ['kl_lou', 'kl_tulou', 'b', ['kunlun'], [0, 1], ['頂翻了軍需車。', '撞傷了兩個兵。', '踩壞了營柵。']]],
  hn: [['hn_zei', 'hs2_pirate', 'h', ['heishui'], [1, 2], ['劫了三條渡船。', '搶了碼頭的稅銀。', '鑿沉了一條貨船。']],
    ['hn_kou', 'bandit', 'h', ['heishui'], [1, 2], ['在渡口劫客。', '搶了魚市的錢箱。', '燒了岸邊的草棚。']],
    ['hn_bing', 'deserter', 'h', ['heishui'], [0, 2], ['逃營躲在水邊。', '偷了船家的網。', '砍傷了擺渡人。']],
    ['hn_ling', 'hs2_ling', 'b', ['heishui'], [0, 2], ['掀翻了兩條小船。', '咬傷了洗衣的人。', '扯破了漁網。']],
    ['hn_zhi', 'hs2_leech', 'b', ['heishui'], [1, 2], ['爬上船吸人血。', '堵了渡口的水道。', '叮傷了船夫。']],
    ['hn_xie', 'hs2_crab', 'b', ['heishui'], [1, 2], ['夾斷了漁網。', '夾傷了拾貝的人。', '爬滿了碼頭。']]],
  hw: [['hw_hai', 'zy_pirate', 'h', ['qigong', 'sanshen'], [1, 2], ['劫了外國的商船。', '燒了碼頭的貨棚。', '搶了機關匠的料。']],
    ['hw_zei', 'hs2_pirate', 'h', ['sanshen'], [1, 2], ['在灘上劫客。', '偷了三身國的船。', '砍傷了守灘的人。']],
    ['hw_kou', 'bandit', 'h', ['qigong'], [0, 2], ['偷了城裡的機關。', '搶了碼頭的貨。', '在林裡劫道。']],
    ['hw_yi', 'qg_yi', 'b', ['qigong'], [0, 2], ['咬斷了船纜。', '撞翻了小舟。', '吃光了魚塘。']],
    ['hw_bing', 'qg_bing', 'b', ['qigong'], [0, 1], ['拱壞了機關田。', '撞傷了木匠。', '踩爛了果園。']],
    ['hw_ou', 'ss3_gull', 'b', ['sanshen'], [1, 2], ['搶光了曬的魚。', '啄傷了曬網的人。', '把灘上的蛋叼光了。']]]
};
const btPool = (r, key) => BT_POOL[r].find(p => p[0] === key);

/* ---------- 狀態 ---------- */
function btS() {
  if (!S.bt) S.bt = []; if (!S.btx) S.btx = { d: null, nx: {}, seq: 0 }; const X = S.btx;
  // 舊存檔沒有帳：用還留著的懸賞補（打倒的、領了的）
  if (!X.rec) { X.rec = {}; X.n = 0; for (const b of S.bt) if (b.st === 1 || b.st === 2) { btRec(b, b.st === 2 ? b.end : day()); if (b.st === 2) X.n++; } }
  return X;
}
// 精簡帳：池子的鍵 → { n 打倒幾次, d 最近一次哪天, nm 那次的名號, m 在哪張圖, c 罪狀 }
function btRec(b, d) { const R = S.btx.rec, r = R[b.base] || (R[b.base] = { n: 0 }); r.n++; r.d = d; r.nm = b.name; r.m = b.m; r.c = b.crime; }
const btGet = (id) => (S.bt || []).find(b => b.id === id);
const btFid = (b) => 'bt_' + b.id;
const btLeft = (b) => b.due - day();
const btDawnDay = () => Math.floor((S.t - 360) / 1440) + 1;   // 最近一次過了 06:00 的那天
const btRegion = (m) => BT_RK[regionOf(m)];
const btMapN = (m) => MAPS[m].name.split('・').pop();
// 信物還能領：打倒了（或打倒之後撤榜 3 天內）、信物在身上
const btCan = (b) => (b.st === 1 || (b.st === 3 && day() <= b.end + BT.keep)) && countItem(b.tok) > 0;

// 執行時登記：怪（照底子加倍率、改名）、信物（任務物品，名字帶對象的名字）
function btReg(b) {
  const B = FOE[b.foe], sc = (r) => r && [Math.max(1, Math.round(r[0] * b.dm)), Math.max(1, Math.round(r[1] * b.dm))];
  FOE[btFid(b)] = Object.assign({}, B, { name: b.name, hp: Math.round(B.hp * b.hp), dmg: sc(B.dmg), heavy: sc(B.heavy), base: b.foe, ic: B.ic || b.foe, prey: 0 },
    B.spell && B.spell.dmg ? { spell: Object.assign({}, B.spell, { dmg: sc(B.spell.dmg) }) } : {});
  FOE_SPR[btFid(b)] = FOE_SPR[b.foe];
  const n = b.name + (b.k === 'h' ? '的腰牌' : '的獸牙'), desc = `${b.name}身上取下的${b.k === 'h' ? '腰牌' : '牙'}。帶到任何一塊委託榜領賞。`;
  ITEMS[b.tok] = { n, t: 'quest', v: 0, w: 0, ic: b.k === 'h' ? 'bt_pai' : 'bt_ya', desc };
  SHL_DATA.ITEMS[b.tok] = { name: n, g: n[0], wt: 0, type: 'mat', desc };
}
function btUnreg(b) { delete FOE[btFid(b)]; delete FOE_SPR[btFid(b)]; delete ITEMS[b.tok]; delete SHL_DATA.ITEMS[b.tok]; }
// 清掉了的懸賞，信物變成普通雜物（還能賣幾兩）：沒登記的 bt_tk… 一律讀這一份
const BT_JUNK = { n: '舊信物', t: 'material', v: 4, w: 0, ic: 'bt_pai', desc: '一塊舊腰牌（或一顆獸牙）。懸賞早撤了，只能當雜物賣。' };
for (const [O0, J] of [[ITEMS, BT_JUNK], [SHL_DATA.ITEMS, { name: BT_JUNK.n, g: '舊', wt: 0, type: 'mat', desc: BT_JUNK.desc }]]) {
  Object.setPrototypeOf(O0, new Proxy(Object.getPrototypeOf(O0), { get: (t, k, r) => (typeof k === 'string' && k.startsWith('bt_tk') ? J : Reflect.get(t, k, r)), has: (t, k) => (typeof k === 'string' && k.startsWith('bt_tk')) || Reflect.has(t, k) }));
}

/* ---------- 險度、賞銀 ---------- */
const btMates = (b) => Array(b.n).fill(b.foe);
// 照 trip.js tpRisk 的算法，對這一個對象加跟班估（看你現在的身手）
function btRisk(b) { if (!FOE[btFid(b)]) btReg(b); const r = tpFight([btFid(b)].concat(btMates(b))) / Math.max(1, P.hp); return r < TP_N.RISK[0] ? 0 : r < TP_N.RISK[1] ? 1 : 2; }
// 賞銀照強弱（生命 × 平均傷害，跟班也算），60–400 兩
function btPay(b) {
  const E = FOE[b.foe], v = (h, d) => h * (d[0] + d[1]) / 2;
  const s = v(E.hp * b.hp, E.dmg.map(x => x * b.dm)) + b.n * v(E.hp, E.dmg);
  return clamp(Math.round((BT.pay[0] + s / BT.payK) / 10) * 10, BT.pay[0], BT.pay[1]);
}

/* ---------- 地點 ---------- */
// 這張圖的鎮框（有鎮的圖照 town.rect／ext，外區的鎮照 trip.js TP_TOWN）
const btRects = (m) => { const T = MAPS[m].town; return (T ? [T.rect].concat(T.ext || []) : []).concat(TP_TOWN[m] ? TP_TOWN[m].r : []); };
const btRectD = (r, x, y) => Math.max(r[0] - x, 0, x - r[2], r[1] - y, 0, y - r[3]);
const btTownD = (m, x, y) => Math.min(99, ...btRects(m).map(r => btRectD(r, x, y)));
// 貼榜時挑一個大概的位置（離鎮遠、不貼圖邊）；進圖時再找走得到的空地
function btAim(m) {
  for (const mg of [BT.margin, 4, 0]) {
    const c = []; for (let y = 6; y < MH - 6; y += 2) for (let x = 6; x < MW - 6; x += 2) if (btTownD(m, x, y) >= mg) c.push([x, y]);
    if (c.length) return pick(c);
  }
  return [MW >> 1, MH >> 1];
}
// 方位：照這張圖的中心
function btDir(x, y) { const dx = x - MW / 2, dy = y - MH / 2; return Math.abs(dx) < 14 && Math.abs(dy) < 10 ? '中間' : COMPASS[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8]; }
function btWhere(b) { const s = `${btMapN(b.m)}・${btDir(b.x, b.y)}`; return s.length > 7 ? s.replace('・', '') : s; }
// 進圖（或人就在這張圖）時生出來：從人站的地方走得到、離鎮遠、不在路上、離人有一段的空地，挑離大概位置最近的
function btSpot(b) {
  const N = MW * MH, seen = new Uint8Array(N), q = [K(P.x, P.y)], c = []; seen[q[0]] = 1;
  const road = (x, y) => { for (let dy = -BT.road; dy <= BT.road; dy++) for (let dx = -BT.road; dx <= BT.road; dx++) if (inb(x + dx, y + dy) && ROAD[K(x + dx, y + dy)]) return 1; return 0; };
  for (let h = 0; h < q.length; h++) {
    const k0 = q[h], x = k0 % MW, y = (k0 / MW) | 0;
    if (!ROAD[k0] && mdist({ x, y }, P) >= BT.far && btTownD(b.m, x, y) >= 4) c.push([Math.abs(x - b.x) + Math.abs(y - b.y), x, y]);
    for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const k = K(nx, ny); if (seen[k] || !passable(nx, ny)) continue; seen[k] = 1; q.push(k); }
  }
  // 從最近的看起，第一個合的就是（站不站得住、會不會堵路很貴，不必每格都問）
  c.sort((m, n) => m[0] - n[0]); let near = null;
  for (const [, x, y] of c) {
    const r = road(x, y); if (r && near) continue;   // 離路遠的優先：巡路的差役不會順手把他打了
    if (exitAt(x, y) || !passMon(x, y) || entAt(x, y) || safeAt(x, y) || inCamp(x, y) || btPlug(x, y)) continue;
    if (!r) return [x, y]; near = [x, y];
  }
  return near;
}
// 站在死巷口會把裡面的人堵一整天：這一格一堵，旁邊剩不到 60 格可走的就不站
function btPlug(x, y) {
  return DIRS.some(([dx, dy]) => {
    if (!passable(x + dx, y + dy)) return false; const seen = new Set([K(x, y), K(x + dx, y + dy)]), q = [[x + dx, y + dy]];
    for (let h = 0; h < q.length && q.length < 60; h++) for (const [a, c] of DIRS) { const nx = q[h][0] + a, ny = q[h][1] + c, k = K(nx, ny); if (inb(nx, ny) && !seen.has(k) && passable(nx, ny)) { seen.add(k); q.push([nx, ny]); } }
    return q.length < 60;
  });
}
function btSpawn(b) {
  const p = btSpot(b); if (!p) return false;
  b.x = p[0]; b.y = p[1]; if (!FOE[btFid(b)]) btReg(b);
  const put = (id, i) => { const e = spawnFoe(id, p[0] + [0, -1, 1, 0][i], p[1] + [0, 1, 1, -1][i]); e.id = 'bt' + b.id + '_' + i; e.bt = b.id; if (i) e.btf = 1; placeNear(e, e.x, e.y); e.hx = e.x; e.hy = e.y; return e; };
  put(btFid(b), 0); btMates(b).forEach((id, i) => put(id, i + 1));
  return true;
}
// 這張懸賞在哪張圖上的怪（all：連打倒了的、正在打的一起）
function btEntsOff(b, all) {
  const keep = (e) => e.bt !== b.id || (!all && !e.dead && e.aw && mapId() === b.m && mdist(e, P) < 10);
  if (mapId() === b.m) S.ents = S.ents.filter(keep);
  else { const M = S.maps && S.maps[b.m]; if (M && M.ents) M.ents = M.ents.filter(keep); }
}

/* ---------- 每天清晨：撤榜、清舊的、各區擲 ---------- */
function btNew(r, d, key) {
  const X = btS(), live = S.bt.filter(b => b.region === r && b.st === 0);
  for (let t = 0; t < 12; t++) {
    const pool = BT_POOL[r].filter(p => (key ? p[0] === key : !live.some(b => b.base === p[0]))), p = pick(pool.length ? pool : BT_POOL[r]);
    const [k0, foe, k, maps, nn, crimes] = p, m = pick(maps), [x, y] = btAim(m), M = BT.mult[k];
    const nick = pick(BT_NICK[k]), sur = pick(SHL_NPC_NAMES.SUR), E = FOE[foe].name.replace(/（.*）/, '');
    let name = k === 'b' ? `${nick}・${E}` : nick + sur;
    for (let i = 0; k === 'h' && rnd() < .5 && i < 9; i++) { const n = NPC_GEN.nameOf(`bt${X.seq + 1}_${t}_${i}`, 'drifter', 'm'); if (!/[小兒妹娘姑寶薯仔娃丫]/.test(n)) { name = n; break; } }   // 姓＋名：聽起來像孩子的不要
    const b = { id: 'b' + (X.seq + 1), region: r, m, x, y, ox: pick([-1, 1]) * ri(2, BT.off), oy: pick([-1, 1]) * ri(2, BT.off), k, base: k0, foe, name, crime: pick(crimes),
      n: ri(nn[0], nn[1]), hp: M[0], dm: M[1], t0: d, due: d + ri(BT.life[0], BT.life[1]), st: 0 };
    b.tok = 'bt_tk' + b.id; b.reward = btPay(b); btReg(b); b.risk = btRisk(b);
    if (r === 'xs' && d <= BT.early) { while (b.risk > 1 && b.n > 0) { b.n--; b.reward = btPay(b); b.risk = btRisk(b); } if (b.risk > 1) { btUnreg(b); continue; } }   // 開局前 7 天西山只出穩、吃力的
    X.seq++; S.bt.push(b); return b;
  }
  return null;
}
function btEnd(b, d, other) {
  const was = b.st, trk = b.trk; b.st = 3; b.end = d; b.trk = 0;
  if (was !== 0) return;
  btEntsOff(b, false);
  btRumor(other || wr('bt:end:' + b.id, d, 0) < .5 ? `聽說${b.name}被別處來的人收拾了，懸賞撤了。` : `聽說${b.name}跑出了${BT_RN[b.region]}，懸賞撤了。`, b, trk);
}
const BT_RN = { xs: '西山', bs: '北山', ds: '東山', ns: '南山', kl: '崑崙', hn: '海內', hw: '海外' };
function btRumor(text, b, trk) {
  const mine = !b || trk || countItem(b.tok);   // 自己追蹤的、身上有信物的、自己領賞的
  if (!mine && b.region !== btRegion(mapId())) return;   // 別區撤榜的不記
  if (S.npc && S.npc.heard) { const H = S.npc.heard, old = H.filter(h => h.kind === 'bt'); if (old.length >= 2) H.splice(H.indexOf(old[0]), 1);   // 懸賞的傳聞最多留兩則：每兩三天撤一張，不然會把聽來的傳聞（只留 30 則）洗掉
    H.push({ d: day(), kind: 'bt', text }); if (H.length > 30) H.shift(); }
  if (b && mine) log(text, 'sys');   // 沒追蹤的撤榜不佔訊息列
}
if (typeof RUMOR_NAME === 'object') RUMOR_NAME.bt = '懸賞';
function btDay(d) {
  const X = btS();
  for (const b of S.bt) if (b.st <= 1 && d > b.due) btEnd(b, d);
  S.bt = S.bt.filter(b => { if (b.st < 2 || b.st === 4 || d <= b.end + BT.keep) return true; btEntsOff(b, true); btUnreg(b); return false; });
  for (const r in BT_POOL) {
    if (X.nx[r] == null && r !== 'xs') { X.nx[r] = d + ri(1, 3); continue; }   // 開局第一天只有西山貼；別區錯開一到三天，不要七區同一個清晨一起貼
    if (X.nx[r] > d) continue; X.nx[r] = d + ri(BT.gap[0], BT.gap[1]);
    if (S.bt.filter(b => b.region === r && !b.big && (b.st === 0 || b.st === 4)).length < BT.per) btNew(r, d);
  }
}
// 補跑錯過的清晨（在地城裡、別張圖上過的日子），再把這張圖上該有的生出來
function btDays() {
  if (!S || !P) return; const X = btS(), D = btDawnDay();
  if (X.d == null) X.d = D - 1;
  while (X.d < D) btDay(++X.d);
  btSync();
}
function btSync() {
  if (!outdoors() || S.over) return;
  for (const b of S.bt) if (b.st === 0 && b.m === mapId() && !S.ents.some(e => e.bt === b.id && !e.btf)) btSpawn(b);
}
{ const D0 = dawn; dawn = function () { D0.apply(this, arguments); if (S && !S.over) btDays(); }; }
{ const G0 = gotoMap; gotoMap = function () { const r = G0.apply(this, arguments); btDays(); return r; }; }
{ const L0 = mapLoad; mapLoad = function () { if (S && S.bt) for (const b of S.bt) btReg(b); return L0.apply(this, arguments); }; }   // 讀檔：怪與信物的登記照存檔補

/* ---------- 打倒、領賞 ---------- */
function btDown(b) {
  btS(); b.st = 1; b.trk = 0; btRec(b, day()); addItem(b.tok, 1);
  log(`你從${b.name}身上取下了${ITEMS[b.tok].n}。帶回任何一塊委託榜領賞。`, 'good');
  if (b.k === 'h') lawDeed('clear_camp', true);   // 打流寇的那一條
  const T = tpCur(); if (T && !T.boss.includes(b.name)) T.boss.push(b.name);   // 行程：記一筆打倒的首領（存名字，怪的登記之後會清掉）
}
{ const K0 = killEnt; killEnt = function (e, by) {
  const b = e.bt && !e.btf ? btGet(e.bt) : null, mine = by === P || !!(by && by.follow), r = K0.apply(this, arguments);
  if (b && b.st === 0) { if (mine) btDown(b); else btEnd(b, day(), 1); }
  if (b && FOE[e.mon] && FOE[e.mon].base) e.mon = FOE[e.mon].base;   // 屍首照底子：登記清掉了也讀得到
  return r;
}; }
function btClaim(b) {
  if (!btCan(b)) return;
  btS().n++; takeItems(b.tok, 1); P.gold += b.reward; b.st = 2; b.end = day(); b.trk = 0;
  const B = QB_BOARD[BT_MAIN[b.region]];
  log(`領了「${b.name}」的賞銀 ${b.reward} 兩。`, 'good');
  if (B.town) favorAdd(1, '領懸賞', B.town); else fqRepAdd(B.fac, 1, '領懸賞');
  btRumor(`聽說${P.name}打倒了${b.name}，領了 ${b.reward} 兩賞銀。`);
  UI.refresh();
}

/* ---------- 委託榜上的列（3A qbRowAdd） ---------- */
const btIc = (b) => bustURL(foeLook(b.foe));   // 畫牠在地圖上的樣子（跟 qregion.js 一樣）
// 這塊榜貼哪幾張：自己這一區的、鄰區的最多 BT.near 張；帶著信物到哪塊都有
function btOn(bid) {
  const R = QB_BOARD[bid].region, live = S.bt.filter(b => b.st === 0);
  return live.filter(b => b.region === R).concat(live.filter(b => (BT_ADJ[R] || []).includes(b.region)).slice(0, BT.near)).concat(S.bt.filter(btCan));
}
function btRow(b) {
  const ready = btCan(b), risk = btRisk(b), left = btLeft(b), main = BT_MAIN[b.region], open = boardOpen();
  const cells = [{ ic: 'pin', n: '最後出沒', t: btWhere(b), tip: `${MAPS[b.m].name}・${btDir(b.x, b.y)}一帶。走近了才看得到人${b.n ? `，帶著 ${b.n} 個跟班` : ''}。` },
    { risk, n: '險度', t: TP_RISK_N[risk], tip: QB_RISK_TIP },
    { ic: 'due', n: '期限', t: qbDue(left), tip: `第 ${b.due} 日撤榜。信物在身上的，撤榜後 ${BT.keep} 天內照樣能領。` },
    { ic: 'pay', n: '賞銀', t: `${b.reward} 兩`, rep: qbRepIc(main), tip: `${b.reward} 兩・${qbRepN(main)} +1。信物帶到任何一塊委託榜都能領。` }];
  const btn = ready ? { label: '領賞', act: 'main', dis: !open, tip: open ? '收走信物，給賞銀。' : `${hhmm(Q_HOURS[0])} 開榜。`, go() { btClaim(b); } }
    : { label: b.trk ? '不追了' : '追蹤', act: 'main', dis: !open, tip: !open ? `${hhmm(Q_HOURS[0])} 開榜。` : b.trk ? '眼下那一列拿掉。' : '不用接：誰打倒誰領。眼下多一列指路。', go() { b.trk = b.trk ? 0 : 1; UI.refresh(); return 'bt:' + b.id; } };
  return { key: 'bt:' + b.id, type: 'bounty', ic: btIc(b), name: qbCut(b.name, 8), risk, due: ready ? '可領' : qbDue(left), pay: `${b.reward} 兩`, why: b.crime,
    cells, kb: ready ? null : { id: null, hours: KB.mapH }, btn, drop: null, held: !!b.trk && !ready, ready };
}
// 自己的懸賞令：通緝以上，置頂、沒有按鈕
function btMe() {
  const s = lawSt(), ch = Array.from(new Set(s.charges || [])).map(c => CHARGE_N[c] || c).join('、') || '—', n = BOUNTY(s.w);
  const fine = !s.felony && (P.wanted || 0) <= 2;
  return { key: 'bt:me', type: 'bounty', pin: 1, ic: faceURL(plook()), name: qbCut(P.name, 8), risk: null, due: '', pay: `${n} 兩`, why: '你自己的懸賞令。',
    cells: [{ ic: 'lock', n: '罪名', t: qbCut(ch, 10), tip: ch },
      { ic: 'pay', n: '賞金', t: `${n} 兩`, tip: '抓到你的人領這筆。' },
      { ic: 'prog', n: '怎麼消', t: fine ? '補罰金或自首' : '自首', tip: fine ? '到鎮衙補罰金（通緝以下、不是重罪），或自首。' : '重犯以上不收罰金，要到鎮衙自首、過堂。' }],
    btn: null, drop: null };
}
qbRowAdd((bid) => { if (!S || !P) return []; btDays(); return ((P.wanted || 0) >= 2 ? [btMe()] : []).concat(btOn(bid).map(btRow)); });

/* ---------- 追蹤：眼下多一列，指到出沒那一帶（不是精確的格子） ---------- */
TRK_LEAD.push(() => (S.bt || []).filter(b => b.trk && b.st === 0).map(b => ({ k: 'lbt' + b.id, text: `懸賞・${b.name}（剩 ${Math.max(0, btLeft(b))} 天）`,
  go: { m: b.m, x: clamp(b.x + b.ox, 2, MW - 3), y: clamp(b.y + b.oy, 2, MH - 3), n: `${btWhere(b)}（剩 ${Math.max(0, btLeft(b))} 天）` }, ic: 'bt_ic' })));

/* ---------- 頭上的懸賞令（走近了才看得到） ---------- */
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  DE0(e, p, now);
  if (!e.bt || e.btf || e.dead || e.charged || mdist(e, P) > BT.see) return;
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy);
  btMark(vg, sx + 1, sy - 18 - (((now / 400) | 0) % 2));
}; }
