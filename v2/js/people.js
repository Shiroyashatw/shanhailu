'use strict';
/* 灰窯鎮的居民、動物、野獸。名字、職位、台詞讀舊資料(SHL_DATA、SHL_LORE、SHL_NPC_NAMES) */

const NPC_GEN = {};   // 換人時產生新的人用（npcs.js）：姓名、台詞
const NPCS = (function () {
  const D = SHL_DATA, LORE = SHL_LORE.NPC, FL = D.FOLK.LINES, NM = SHL_NPC_NAMES;
  const npName = (s) => s.replace(/\{np:(\w+)\}/g, (_, k) => (D.NPCS[k] || { name: '' }).name);
  const folkLines = (job, temper) => [].concat(...Object.values((job && FL.job[job]) || {}), temper ? FL.temper[temper] : []);
  // 有舊資料的人:名字讀 NPCS、職位讀 SEATS、台詞讀 lore.js(沒有台詞的照職業與性情)
  const old = (id, temper, o) => {
    const seat = D.SEATS[D.SEAT_OF[id]], L = LORE[id];
    return Object.assign({ id, n: D.NPCS[id].name, role: seat.title, job: seat.smell, temper,
      lines: L ? L.greet.concat(L.chat).map(npName) : folkLines(seat.smell, temper),
      warm: L && L.greetFav ? [L.greetFav.known, L.greetFav.grace] : undefined }, o);
  };
  // 沒有舊資料的人:姓名從舊版姓名表照代號挑(同一代號永遠同一個名字),避開禁用與重名
  const used = new Set(Object.values(D.NPCS).map(n => n.name));
  const hs = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
  // sur：指定姓（世襲的接任者照前任的姓）
  const nameOf = (id, job, sex, kid, sur) => {
    const G = NM.GIVEN[job] || NM.GIVEN.drifter, pool = G[sex].concat(G.n);
    // 名字用光了（同一頁一直重開局；指定姓時只有幾十個）：試過 2000 次就重用一個，不可以卡在這裡
    for (let i = 0; ; i++) {
      const giv = pool[hs(id + 'g' + i) % pool.length], n = kid ? '小' + giv : (sur || NM.SUR[hs(id + 's' + i) % NM.SUR.length]) + giv;
      if ((!used.has(n) || i >= 2000) && !NM.BAN_FULL.includes(n) && !NM.BAN_IN.some(w => n.includes(w))) { used.add(n); return n; }
    }
  };
  Object.assign(NPC_GEN, { nameOf, folkLines, used });
  const folk = (id, role, job, sex, temper, o) => Object.assign({ id, n: nameOf(id, job, sex, o.look.kid), role, job: o.look.kid ? 'kid' : job, temper, lines: folkLines(o.look.kid ? null : job, temper) }, o);
  const dep = (id, seat, sex, temper, o) => folk(id, D.SEATS[seat].title, D.SEATS[seat].smell, sex, temper, o);
  const GUARD = { head: 'helmet', hair: '#333', body: 'armor', cloth: '#5a4a3a' };
  // job 職業（背包、回禮照 SHL_DATA.FOLK）、temper 性情（0＝照世界種子抽，見 folk.js）；身上的東西與銀兩由 folk.js 產生
  const P = (lvl, per, o) => Object.assign({ lvl, per }, o);

  return [
    // 七位有店或有職的:睡在自己店裡
    old('np_qian', 0, P(2, 5, { look: { head: 'short', hair: '#2e2a38', skin: 0, body: 'tunic', cloth: '#2f4a6a', pants: '#2a2733' },
      pos: [66, 11], bed: [72, 9], sleep: [22, 6], sched: [[6, 66, 11, 1], [20, 96, 17, 1]], shop: 'hy_market' })),
    old('np_liu', 0, P(3, 6, { look: { head: 'bun', hair: '#3a2a22', skin: 0, body: 'dress', cloth: '#8a3a34' },
      pos: [104, 15], bed: [105, 9], sleep: [1, 8], sched: [[8, 104, 15, 1]], shop: 'hy_inn', inn: 1 })),
    old('np_baizhu', 0, P(3, 3, { look: { head: 'beard', hair: '#d7d2c8', skin: 3, body: 'robe', cloth: '#5d7a3a', trim: '#3f5a2a' },
      pos: [66, 33], bed: [71, 32], sleep: [21, 5], sched: [[5, 66, 33, 1], [17, 70, 41, 1], [19, 66, 33, 1]], shop: 'hy_apoth' })),
    old('np_shigan', 0, P(8, 3, { look: { head: 'beard', hair: '#2e2a28', skin: 2, body: 'apron', cloth: '#4a3a32' },
      pos: [100, 25], bed: [105, 23], sleep: [22, 5], sched: [[5, 100, 25, 1]], shop: 'hy_smith', brave: 1 })),
    old('np_zhou', 0, P(4, 5, { look: { head: 'hat', hair: '#888', skin: 1, body: 'robe', cloth: '#3d4a6a', trim: '#d9b45a', hat: '#2a2733' },
      pos: [85, 12], bed: [89, 12], sleep: [22, 6], sched: [[7, 85, 12, 0], [12, 83, 26, 3], [14, 85, 12, 0], [18, 96, 15, 1]] })),
    old('np_yabo', 0, P(3, 4, { look: { head: 'bald', hair: '#888', skin: 3, body: 'robe', cloth: '#6b5a4a', trim: '#8a7a5a' },
      pos: [66, 22], bed: [63, 26], sleep: [21, 5], sched: [[5, 66, 22, 2]], priest: 1 })),
    old('np_pijiang', 'quiet', P(4, 3, { look: { head: 'hat', hair: '#5b4636', skin: 1, body: 'apron', cloth: '#7a5a3a', hat: '#6b4424' },
      pos: [77, 34], bed: [75, 37], sleep: [22, 6], sched: [[7, 77, 34, 1]], shop: 'hy_leather' })),
    // 各店夥計、學徒與鎮衙書吏:住棚戶
    dep('hy_star_dep', 'seat_hy_star_dep', 'm', 'stingy', P(2, 4, { look: { head: 'short', hair: '#333', skin: 1, body: 'tunic', cloth: '#3f5a7a' },
      pos: [69, 14], bed: [88, 34], sleep: [22, 6], sched: [[7, 69, 14, 1], [19, 84, 27, 2]] })),
    dep('hy_inn_dep', 'seat_hy_inn_dep', 'f', 'frank', P(2, 4, { look: { head: 'long', hair: '#2e2a28', skin: 0, body: 'apron', cloth: '#a8683f' },
      pos: [98, 15], bed: [89, 34], sleep: [23, 7], sched: [[7, 98, 15, 2]] })),
    dep('hy_apoth_dep', 'seat_hy_apoth_dep', 'm', 'timid', P(1, 3, { look: { head: 'short', hair: '#4a3a2a', skin: 3, body: 'tunic', cloth: '#6f8f4a' },
      pos: [70, 41], bed: [91, 34], sleep: [21, 5], sched: [[6, 70, 41, 1], [9, 70, 36, 1], [17, 84, 22, 2]] })),
    dep('hy_smith_dep', 'seat_hy_smith_dep', 'm', 'hot', P(4, 2, { look: { head: 'short', hair: '#2a2622', skin: 2, body: 'apron', cloth: '#5a4a42' },
      pos: [98, 25], bed: [92, 34], sleep: [22, 5], sched: [[5, 98, 25, 1], [18, 96, 18, 1]], brave: 1 })),
    dep('hy_clerk', 'seat_hy_clerk', 'm', 'alert', P(2, 6, { look: { head: 'hat', hair: '#2e2a38', skin: 0, body: 'robe', cloth: '#4a5a6a', trim: '#c9c2b0', hat: '#2a2733' },
      pos: [86, 12], bed: [96, 34], sleep: [22, 6], sched: [[7, 86, 12, 0], [17, 81, 20, 1]] })),
    // 街上的人
    old('np_miner', 0, P(3, 3, { look: { head: 'bald', hair: '#aaa', skin: 2, body: 'tunic', cloth: '#5a5560', pants: '#3a3540' },
      pos: [79, 25], bed: [97, 34], sleep: [21, 5], sched: [[6, 79, 25, 2], [18, 101, 15, 1]] })),
    old('np_keeper', 'quiet', P(4, 4, { look: { head: 'hood', hair: '#555', skin: 3, body: 'robe', cloth: '#3a3a48', trim: '#55556a' },
      pos: [84, 6], bed: [99, 34], sleep: [21, 4], sched: [[4, 84, 6, 2], [19, 95, 16, 1]] })),
    // 差役:南門兩名站崗(不睡),兩名巡街(一日一夜),床在鎮衙
    folk('guard_g1', '差役', 'soldier', 'm', 'alert', P(9, 5, { look: Object.assign({ skin: 0 }, GUARD), pos: [82, 42], sched: [[0, 82, 42, 0]], guard: 1, brave: 1 })),
    folk('guard_g2', '差役', 'soldier', 'm', 'hot', P(9, 5, { look: Object.assign({ skin: 2 }, GUARD), pos: [85, 42], sched: [[0, 85, 42, 0]], guard: 1, brave: 1 })),
    folk('guard_g3', '差役', 'soldier', 'm', 'frank', P(9, 6, { look: Object.assign({ skin: 1 }, GUARD), pos: [83, 26], bed: [78, 15], sleep: [22, 6], guard: 1, brave: 1,
      sched: [[6, 83, 26, 4], [9, 68, 29, 3], [12, 103, 30, 3], [15, 80, 6, 3], [18, 84, 36, 3]] })),
    folk('guard_g4', '差役', 'soldier', 'f', 'alert', P(9, 6, { look: Object.assign({ skin: 3 }, GUARD), pos: [84, 36], bed: [78, 17], sleep: [8, 16], guard: 1, brave: 1,
      sched: [[2, 84, 36, 3], [5, 70, 30, 3], [16, 83, 26, 4], [20, 94, 25, 2], [23, 103, 30, 3]] })),
    // V2-RE 巡路的差役兩名：白天在南門→官道→岔口這一段來回走（一個往南、一個往北，錯開一小時），20 點後縮回南門外站崗；不睡。看到野獸、逃兵、流寇會上前打（safe.js）
    folk('guard_p1', '巡路的差役', 'soldier', 'm', 'alert', P(9, 6, { look: Object.assign({}, GUARD, { skin: 1, cloth: '#4a5a3a' }), pos: [82, 45], patrolHy: 1, guard: 1, brave: 1,
      sched: [[0, 82, 45, 0], [6, 83, 47, 1], [7, 83, 55, 2], [8, 83, 47, 1], [9, 83, 55, 2], [10, 83, 47, 1], [11, 83, 55, 2], [12, 83, 47, 1], [13, 83, 55, 2], [14, 83, 47, 1], [15, 83, 55, 2], [16, 83, 47, 1], [17, 83, 55, 2], [18, 83, 47, 1], [19, 83, 55, 2], [20, 82, 45, 0]],
      lines: ['南門到岔口這一段歸我們管，白天有事就喊。', '天一黑我們就收回門口，再往外走自己當心。'] })),
    folk('guard_p2', '巡路的差役', 'soldier', 'm', 'hot', P(9, 6, { look: Object.assign({}, GUARD, { skin: 2, cloth: '#4a5a3a' }), pos: [85, 45], patrolHy: 1, guard: 1, brave: 1,
      sched: [[0, 85, 45, 0], [6, 84, 55, 2], [7, 84, 47, 1], [8, 84, 55, 2], [9, 84, 47, 1], [10, 84, 55, 2], [11, 84, 47, 1], [12, 84, 55, 2], [13, 84, 47, 1], [14, 84, 55, 2], [15, 84, 47, 1], [16, 84, 55, 2], [17, 84, 47, 1], [18, 84, 55, 2], [19, 84, 47, 1], [20, 85, 45, 0]],
      lines: ['狼敢跑到官道上來，我就剝了牠的皮。', '出了岔口就不歸我們管了。'] })),
    // 窯工與早市小攤(菜、魚、肉)
    folk('kiln_w1', '窯工', 'miner', 'm', 'quiet', P(4, 2, { look: { head: 'short', hair: '#222', skin: 2, body: 'tunic', cloth: '#4a4650', pants: '#2a2733' },
      pos: [70, 6], bed: [100, 34], sleep: [21, 5], sched: [[5, 70, 6, 2], [18, 80, 27, 2]] })),
    folk('kiln_w2', '窯工', 'miner', 'm', 'hot', P(4, 2, { look: { head: 'bald', hair: '#444', skin: 1, body: 'tunic', cloth: '#5a4a42', pants: '#3a3540' },
      pos: [90, 6], bed: [88, 37], sleep: [21, 5], sched: [[5, 90, 6, 2], [18, 101, 17, 1]] })),
    folk('kiln_w3', '窯工', 'miner', 'f', 'mild', P(3, 3, { look: { head: 'bun', hair: '#2a2622', skin: 0, body: 'dress', cloth: '#5a5560' },
      pos: [99, 6], bed: [99, 37], sleep: [21, 5], sched: [[5, 99, 6, 2], [17, 103, 36, 1]] })),
    folk('stall_veg', '菜販', 'herb', 'f', 'mild', P(1, 4, { look: { head: 'long', hair: '#3a2a22', skin: 1, body: 'dress', cloth: '#7a8f4a' },
      pos: [77, 20], bed: [89, 37], sleep: [21, 5], sched: [[5, 77, 20, 0], [10, 104, 36, 1]] })),
    folk('stall_fish', '魚販', 'trader', 'm', 'stingy', P(2, 4, { look: { head: 'hat', hair: '#444', skin: 2, body: 'tunic', cloth: '#4a7a9a', hat: '#8a6a4a' },
      pos: [78, 20], bed: [91, 37], sleep: [21, 5], sched: [[5, 78, 20, 0], [10, 84, 40, 2]] })),
    folk('stall_meat', '屠戶', 'hunter', 'm', 'frank', P(5, 3, { look: { head: 'beard', hair: '#3a2a22', skin: 1, body: 'apron', cloth: '#8a5a4a' },
      pos: [88, 20], bed: [92, 37], sleep: [21, 5], sched: [[5, 88, 20, 0], [10, 79, 41, 2]], brave: 1 })),
    // 孩童
    folk('kid_1', '孩子', 'miner', 'm', 'muddle', P(1, 1, { look: { head: 'short', hair: '#3a2a22', skin: 1, body: 'kid', cloth: '#a8683f', kid: 1 },
      pos: [83, 26], bed: [96, 37], sleep: [20, 7], lively: 1, sched: [[7, 83, 26, 5], [12, 104, 36, 2], [17, 103, 41, 2]] })),
    folk('kid_2', '孩子', 'miner', 'f', 'timid', P(1, 1, { look: { head: 'long', hair: '#2a2622', skin: 0, body: 'kid', cloth: '#7a6a9a', kid: 1 },
      pos: [86, 25], bed: [97, 37], sleep: [20, 7], lively: 1, sched: [[8, 86, 25, 4], [13, 68, 30, 3], [17, 92, 42, 2]] })),
    // 野徑岔口的黑攤攤主（V2-O，攤子與規則在 stall.js）：舊版 black_data.js 只叫他「攤主」、頭銜「斷路幫的人」，名字照姓名表取；
    // 台詞：行商的話，加上舊版 BLACK_STR 裡攤主說過的一句。白天守在攤後，夜裡睡攤後的鋪蓋
    folk('stall_heitan', '斷路幫的人', 'trader', 'm', 0, P(5, 6, { look: { head: 'beard', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#8a4a3a', pants: '#3a3430' },
      pos: [80, 54], bed: [79, 53], sleep: [22, 5], sched: [[5, 80, 54, 0]], shop: 'heitan_0', fence: 1, brave: 1, lines: folkLines('trader').concat(['懂規矩。']) }))
  ];
})();

const ANIMALS = [
  { id: 'cat', n: '花貓', role: '客棧的貓', spr: 'cat', fur: '#8a6a4a', lvl: 1, pos: [95, 15], rad: 4, lines: ['喵。', '花貓瞇起眼睛，尾巴掃過爐邊的灰。', '花貓舔了舔沾了煤灰的爪子。'] },
  { id: 'dog', n: '黃狗', role: '野狗', spr: 'dog', fur: '#c9955a', lvl: 3, pos: [84, 27], rad: 6, pet: 1, lines: ['汪！', '黃狗搖著尾巴，盯著你的背包。', '黃狗在你腳邊轉圈。'] },
  { id: 'hen1', n: '母雞', role: '家禽', spr: 'hen', lvl: 1, pos: [104, 36], rad: 2, hen: 1, lines: ['咯咯。'] },
  { id: 'hen2', n: '母雞', role: '家禽', spr: 'hen', lvl: 1, pos: [105, 36], rad: 2, hen: 1, lines: ['咯咯咯。'] },
  { id: 'hen3', n: '母雞', role: '家禽', spr: 'hen', lvl: 1, pos: [105, 40], rad: 2, hen: 1, lines: ['咯。'] }
];

// 敵人數值讀舊版 SHL_DATA.ENEMIES(hp、dmg、heavy、spd、armor、pat…);FOE_SPR 是代號對到第二版的畫
const FOE = SHL_DATA.ENEMIES;
// 野獸是字串（側身像，畫在 art_beast.js）或帶毛色的物件；人形敵人直接給人物外觀
const FOE_SPR = {
  wolf: 'wolf', boar: { spr: 'boar', fur: '#6e5444' }, redboar: { spr: 'redboar', fur: '#4e3a33' }, bug: { spr: 'bug', fur: '#5a3f6a' },
  deserter: { head: 'beard', hair: '#3a3530', skin: 2, body: 'armor', cloth: '#5f6650', pants: '#4a4438' },   // 鬍子沒刮、破舊軍衣
  bandit: { head: 'hood', hair: '#2a2622', skin: 1, body: 'tunic', cloth: '#4a4038', pants: '#3a3430', mask: 1 }       // 蒙面
};

const GENERIC = {
  scared: ['別、別過來！差爺——！', '救命啊！', '離我遠一點！'],
  disgust: ['……我跟你這種人沒什麼好說的。', '鎮上的人都在傳你的事。走開。'],
  woke: ['嗯……？大半夜的做什麼啦……', '呼啊……有什麼事不能明天說嗎？'],
  thief: ['有小偷！', '抓賊啊！', '你的手在摸哪裡！'],
  murder: ['殺人啦！', '差爺！快來人啊！'],
  guardChase: ['站住！', '奉鎮衙之命，束手就擒！', '別想跑！']
};
const EPITAPHS = [
  '「這裡躺著老麵包師。他的麵包比這塊石頭還硬。」', '「我早就說過我不舒服。」', '「欠酒館的帳，來世再還。」',
  '「偷了隊長的午餐。安息吧。」', '「生於霧中，歸於霧中。」', '「此人曾試圖撫摸灰狼。」'
];
const SONGS = [
  '♪ 東門外，綠果凍，一蹦一跳撞樹叢 ♪', '♪ 男爵的箱子七道鎖，鎖不住的是寂寞 ♪',
  '♪ 夜巡的燈，晃呀晃，照不到屋後那扇窗 ♪', '♪ 河水長，橋板響，過橋別回頭張望 ♪'
];
