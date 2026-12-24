'use strict';
/* V2-TB 大事件兩件（斷路幫火併、白虎軍換防）的畫（俯視、左上受光、不畫屋頂；筆法照 art_evt2.js、art_dyn.js）。物件 1310–1329：
 * 1310 幫旗（變體 0 雷豹的紅旗、1 魏九的黃旗）、1311 營棚（0／1 同上）、1312 燒掉的棚子、1313 蓋著草蓆的屍首（兩種）、
 * 1314 立威的木牌（0 紅、1 黃、2 官府的剿匪告示）、1315 路口的哨架；
 * 1320 營帳（換防的新軍）、1321 軍旗（0 舊軍黑旗、1 新軍黑底紅邊）、1322 長桌（0 酒食、1 名冊）、1323 軍需箱。
 * 不要血腥特寫：屍首只畫草蓆底下露出的一雙鞋，立威只畫一面旗與木牌。 */
Object.assign(O, { FEUD_FLAG: 1310, FEUD_SHED: 1311, FEUD_BURN: 1312, FEUD_BODY: 1313, FEUD_SIGN: 1314, FEUD_POST: 1315,
  ROTA_TENT: 1320, ROTA_FLAG: 1321, ROTA_TABLE: 1322, ROTA_CRATE: 1323 });
ODEF[O.FEUD_FLAG] = { n: '幫旗', b: true, s: false, l: 0, t: '插在營地前的旗，斷路幫兩個頭目各打各的旗號。' };
ODEF[O.FEUD_SHED] = { n: '營棚', b: true, s: false, l: 0, t: '兩根木樁撐著一張油布，底下堆著搶來的貨與酒罈。' };
ODEF[O.FEUD_BURN] = { n: '燒掉的棚子', b: true, s: false, l: 0, t: '燒得只剩兩根焦黑的樁子，灰還冒著一縷煙。' };
ODEF[O.FEUD_BODY] = { n: '蓋著草蓆的人', b: false, s: false, l: 0, t: '草蓆底下露出一雙沾泥的鞋。火併死的，沒人收。' };
ODEF[O.FEUD_SIGN] = { n: '立威的木牌', b: true, s: false, l: 0, t: '路口新立的木牌，掛著一面旗：從今天起這條路歸誰管。' };
ODEF[O.FEUD_POST] = { n: '哨架', b: true, s: false, l: 0, t: '三根竹竿綁成的哨架，上頭掛一面銅鑼，有人來就敲。' };
ODEF[O.ROTA_TENT] = { n: '營帳', b: true, s: false, l: 0, t: '新來的白虎軍搭的營帳，帳門上縫著一塊白布條。' };
ODEF[O.ROTA_FLAG] = { n: '軍旗', b: true, s: false, l: 0, t: '白虎軍的旗。換防那天舊軍把旗交到新軍手上。' };
ODEF[O.ROTA_TABLE] = { n: '長桌', b: true, s: false, l: 0, t: '' };
ODEF[O.ROTA_CRATE] = { n: '軍需箱', b: true, s: false, l: 0, t: '釘死的木箱，貼著白虎軍的封條，舊軍交給新軍的軍需。' };

function buildEv3Sprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.24)', x, y, w, 2); };
  const SIDE = [['#5a1c18', '#8e2c22', '#c2402e', '#e0705a'], ['#5a4414', '#8e6c1c', '#c89a2c', '#ecc85a']];   // 雷豹紅、魏九黃（暗→亮）
  const WOOD = ['#3e2a1a', '#5a3c24', '#7a5434', '#9a6e44'];
  const pole = (g, x, y0, h) => { R(g, OUT, x, y0, 3, h); R(g, WOOD[2], x + 1, y0 + 1, 1, h - 2); R(g, WOOD[3], x + 1, y0 + 1, 1, 4); };
  // 幫旗：竹竿、方旗；紅旗上一道黑爪痕，黃旗上一枚黑銅錢
  defObj(O.FEUD_FLAG, 16, 26, 2, 2, XGD.FEUD_FLAG);
  // 營棚：兩根樁撐一張斜油布（只畫布的下緣與樁，看得到底下的東西），布邊縫一條自家的顏色
  defObj(O.FEUD_SHED, 20, 18, 2, 1, DDD.FEUD_SHED);
  // 燒掉的棚子：兩根焦樁、一堆灰燼、一縷煙
  defObj(O.FEUD_BURN, 20, 18, 1, 2, XGD.FEUD_BURN);
  // 蓋著草蓆的屍首：只看得到草蓆與一雙鞋
  defObj(O.FEUD_BODY, 16, 12, 2, 1, (g, v) => {
    sh(g, 0, 10, 16);
    const x0 = v ? 2 : 0; R(g, OUT, x0, 2, 13, 8); R(g, '#a89060', x0 + 1, 3, 11, 6); R(g, '#c9b78a', x0 + 1, 3, 11, 1);
    for (let x = x0 + 2; x < x0 + 12; x += 2) R(g, '#8a7448', x, 4, 1, 5);   // 草蓆的編紋
    R(g, OUT, x0 + 12, 3, 4, 3); R(g, '#3a3028', x0 + 13, 4, 2, 1); R(g, OUT, x0 + 12, 6, 4, 3); R(g, '#3a3028', x0 + 13, 7, 2, 1);   // 一雙鞋
  });
  // 立威的木牌：木樁上一塊牌，頂上一面小旗；官府的是貼著白紙告示、插一面紅邊的令旗
  defObj(O.FEUD_SIGN, 16, 26, 3, 2, XGD.FEUD_SIGN);
  // 哨架：三腳竹架、頂上一塊小台、掛一面銅鑼
  defObj(O.FEUD_POST, 16, 26, 1, 1, XGD.FEUD_POST);

  const BLK = ['#1c1c24', '#2a2a34', '#3e3e4a', '#5a5a68'];
  // 營帳：黑灰的軍帳，帳門掀開一角，杆頂一條白布
  defObj(O.ROTA_TENT, 20, 20, 2, 2, XGD.ROTA_TENT);
  // 軍旗：舊軍黑底白條；新軍黑底、紅邊、白虎紋
  defObj(O.ROTA_FLAG, 16, 28, 2, 2, XGD.ROTA_FLAG);
  // 長桌：酒食（酒罈、碗、一盤饅頭）／名冊（攤開的冊子、筆架）
  defObj(O.ROTA_TABLE, 16, 16, 2, 1, XGD.ROTA_TABLE);
  // 軍需箱：兩口疊著，貼一道白封條
  defObj(O.ROTA_CRATE, 16, 18, 1, 1, XGD.ROTA_CRATE);
}

/* ---------- 火併的人（V2-UF）：look.fd = { w 兵器, f 背上令旗 0 紅 1 黃, big 1 肩甲／2 富態 }，畫在 charSprite 的人上面 ---------- */
const FD_SPR = new Map();
function fdGear(g, F, look) {
  const ST = ['#8e92a3', '#c3c7d4', '#e8ecf2'], WD = ['#3e2a1a', '#6b4424', '#8a5c34'];
  if (F.big === 1) for (const x of [1, 12]) { R(g, OUT, x, 9, 3, 3); R(g, ST[0], x + 1, 10, 1, 1); R(g, ST[1], x, 9, 3, 1); R(g, OUT, x, 9, 1, 1); }   // 肩甲
  if (F.big === 2) { const c = look.cloth || '#888', C = shade(c, .76); for (const [x, o] of [[1, 0], [14, 15]]) { R(g, OUT, o, 12, 1, 4); R(g, x === 1 ? c : C, x, 12, 1, 4); } }   // 富態：袍子兩邊鼓出來
  if (F.f !== undefined) {   // 背上一面小令旗
    const C = F.f ? ['#8e6c1c', '#c89a2c', '#ecc85a'] : ['#8e2c22', '#c2402e', '#e0705a'];
    R(g, OUT, 0, 0, 1, 13); R(g, WD[2], 0, 1, 1, 11);
    R(g, OUT, 1, 0, 4, 4); R(g, C[1], 1, 0, 3, 3); R(g, C[2], 1, 0, 1, 3); R(g, C[0], 1, 2, 3, 1);
  }
  const w = F.w;
  if (w === 'saber') { R(g, OUT, 13, 1, 3, 11); R(g, ST[0], 14, 2, 2, 9); R(g, ST[2], 15, 2, 1, 8); R(g, '#d9b45a', 12, 11, 4, 1); R(g, OUT, 13, 12, 3, 3); R(g, '#5a1c18', 14, 12, 1, 3); R(g, '#c2402e', 15, 13, 1, 2); }   // 鬼頭大刀
  if (w === 'dao') { R(g, OUT, 13, 5, 3, 7); R(g, ST[0], 14, 6, 2, 5); R(g, ST[2], 15, 6, 1, 4); R(g, OUT, 13, 12, 3, 1); R(g, WD[1], 14, 13, 1, 2); }   // 大刀
  if (w === 'knife') { R(g, OUT, 13, 10, 3, 5); R(g, ST[1], 14, 10, 1, 2); R(g, ST[2], 14, 10, 1, 1); R(g, '#d9b45a', 13, 12, 3, 1); R(g, WD[1], 14, 13, 1, 1); }   // 短刀
  if (w === 'nu') { R(g, OUT, 8, 11, 8, 3); R(g, WD[2], 9, 12, 6, 1); R(g, OUT, 13, 8, 3, 8); R(g, WD[1], 14, 9, 1, 6); R(g, '#e6dfcf', 13, 10, 1, 4); R(g, ST[1], 9, 11, 2, 1); }   // 弩：橫托、弓臂、弦、箭頭
  if (w === 'abacus') { R(g, OUT, 1, 12, 6, 4); R(g, WD[0], 2, 13, 4, 2); for (const [x, y] of [[2, 13], [4, 13], [3, 14], [5, 14]]) R(g, '#f0c040', x, y, 1, 1); }   // 腰上的金算盤
}
{ const CS0 = charSprite; charSprite = function (look, back) {
  const c0 = CS0(look, back); if (!look || !look.fd) return c0;
  const key = caDir(back) + JSON.stringify(look); if (FD_SPR.has(key)) return FD_SPR.get(key);
  const [c, g] = mkc(16, 16); g.drawImage(c0, 0, 0); c.legs = c0.legs; fdGear(g, look.fd, look); FD_SPR.set(key, c); return c;
}; }
