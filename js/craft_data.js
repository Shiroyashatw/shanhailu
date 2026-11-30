/* 《山海錄》生活系統資料表（DEV-CRAFT；依據 docs/specs/SPEC-CRAFT.md v0.1）
 * 引擎在 js/craft.js，只認得這裡的格式，不認得「藥」。煉藥是第一份技能資料表（SKILLS.yao）；
 * 之後的烹食、打造、皮件只要在 SKILLS 底下多填一份同格式的表（見檔尾的格式說明），再畫圖示，不用改引擎。
 * 標「初值」的數字都是手算初值，未驗算（SPEC-CRAFT 第 11 節 K-1～K-6 待驗）。名稱都是暫名，待本地化。
 * 本檔在 js/data.js 之後載入，會把新物品、價格、物品類別併進 SHL_DATA（ITEMS／PRICES／ITEM_CLASS），
 * 這樣行囊、買賣、重量都照舊系統走，不用另寫一套。
 */
'use strict';

window.SHL_CRAFT_DATA = (function () {
  // ================= 共用：材料品級（2.2；所有技能共用，物品實例的 q 欄位） =================
  // mult＝性的點數倍率（初值照規格）；price 沿用 RARITY.mult（第 9 節「物價」）
  const GRADES = {
    white: { name: '凡品', mult: 1 },
    blue: { name: '良品', mult: 1.5 },
    rare: { name: '稀有', mult: 2 },
    legend: { name: '傳奇', mult: 3, extra: true }, // 傳奇：×3 並多一種性（各技能的 legendExtra）
  };
  const GRADE_ORDER = ['white', 'blue', 'rare', 'legend'];

  // ================= 新物品（併進 SHL_DATA.ITEMS；欄位與舊物品相同） =================
  const ITEMS = {
    // 2.3 第一批 12 種新材料（grade＝基本品級：採到時至少是這一級）
    mush_stone: { name: '石菇', g: '菇', wt: 1, stack: 10, type: 'mat', dl: 5, desc: '長在林地朽木上，雨後隔日才冒出來。' },
    ginger: { name: '薑根', g: '薑', wt: 1, stack: 10, type: 'mat', dl: 5, desc: '野徑邊的老薑，秋冬才挖得到。' },
    mint: { name: '薄荷', g: '荷', wt: 1, stack: 10, type: 'mat', dl: 5, desc: '藥林裡的涼草，春夏才有。' },
    ye_vine: { name: '夜交藤', g: '交', wt: 1, stack: 10, type: 'mat', dl: 15, desc: '只在黑夜裡兩兩纏起來，白天認不出。' },
    ghost_mush: { name: '鬼面蕈', g: '蕈', wt: 1, stack: 10, type: 'mat', dl: 25, grade: 'blue', desc: '傘面像一張人臉。霧天的沼地比較多。' },
    mafei: { name: '麻沸花', g: '沸', wt: 1, stack: 10, type: 'mat', dl: 20, grade: 'blue', desc: '獸徑邊的夏花，嚼一瓣舌頭就麻了。' },
    snake_skin: { name: '蛇蛻', g: '蛻', wt: 1, stack: 10, type: 'mat', dl: 20, grade: 'blue', desc: '礦坑石縫裡撿的蛇皮，不是天天有。' },
    beast_gall: { name: '獸膽', g: '膽', wt: 1, stack: 5, type: 'mat', grade: 'blue', desc: '剝皮時偶爾取得的苦膽。' },
    snow_herb: { name: '雪見草', g: '雪', wt: 1, stack: 10, type: 'mat', dl: 35, grade: 'rare', desc: '高處的岩縫，只有下雪天才看得見。' },
    red_zhi: { name: '赤芝', g: '芝', wt: 1, stack: 5, type: 'mat', dl: 40, grade: 'rare', desc: '颱風過後倒在林子裡的古木，上頭會長這個。' },
    mist_orchid: { name: '霧蘭', g: '蘭', wt: 1, stack: 5, type: 'mat', dl: 40, grade: 'rare', desc: '紅霧潮退了以後，裂口附近才開。' },
    bone_dust: { name: '骨粉', g: '粉', wt: 1, stack: 10, type: 'mat', grade: 'rare', desc: '撿骨師磨的，不說是誰的骨頭。' },
    // 3.3 藥引（粗鹽 salt 已有；水不是物品）
    wine: { name: '酒', g: '酒', wt: 1, stack: 5, type: 'goods', desc: '藥引：配酒成「酒劑」。客棧、市集有賣。' },
    honey: { name: '蜜', g: '蜜', wt: 1, stack: 5, type: 'goods', desc: '藥引：配蜜成「丸」。市集有賣。' },
    veg_oil: { name: '油', g: '油', wt: 1, stack: 5, type: 'goods', desc: '藥引：配油成「油」，塗在兵器上。市集有賣。' },
    waterskin: { name: '水囊', g: '囊', wt: 1, stack: 1, type: 'tool', desc: '帶在身上，沒有水的野地也能拿水當藥引。不會用完。' },
    // 6.1 器具（行腳藥爐 stove 已有）；青銅藥爐、古丹爐目前沒有取得途徑，資料先放
    stove_bronze: { name: '青銅藥爐', g: '銅', ic: 'stove', wt: 7, stack: 1, type: 'tool', desc: '洪爐會打的爐子，4 格投料，可以隨身。' },
    stove_ancient: { name: '古丹爐', g: '丹', ic: 'stove', wt: 9, stack: 1, type: 'tool', desc: '古塚裡挖出來的丹爐，5 格投料，變異機率高。' },
    pill_wen: { name: '清瘟散', g: '瘟', ic: 'antidote', wt: 1, stack: 5, type: 'use', use: { fat: -15, cure: 1 }, desc: '涼為主、帶化毒的湯藥：治時疫（DEV-EVT-b）。' },
    // 4.3 古方殘頁（來源還沒有：古塚、遺跡、首領、撿骨師；資料先放）
    gu_page: { name: '古方殘頁', g: '頁', wt: 0, stack: 10, type: 'mat', desc: '看不懂的半張方子。集滿幾頁才拼得出來。' },
    // 成品的「形態底物品」：自由配與沒有舊物品對應的圖譜成品，都掛在這幾個 id 上，名字、效果、圖示看實例的 m 欄位
    yao_tang: { name: '湯', g: '湯', wt: 1, stack: 5, type: 'use', use: {}, desc: '一碗湯藥。' },
    yao_wan: { name: '丸', g: '丸', wt: 1, stack: 5, type: 'use', use: {}, desc: '一顆藥丸。' },
    yao_san: { name: '散', g: '散', wt: 1, stack: 5, type: 'use', use: {}, desc: '一包藥散。' },
    yao_you: { name: '油', g: '油', wt: 1, stack: 5, type: 'use', use: {}, desc: '一瓶藥油。' },
    yao_jiu: { name: '酒劑', g: '酒', wt: 1, stack: 5, type: 'use', use: {}, desc: '一壺藥酒。' },
  };
  // 白值行情（凡品）：實際價錢再乘品級的 RARITY.mult（初值）
  const PRICES = {
    // pot_zx／pill_zhang／dan_hc／soup_qh：DEV-CAMP 的四個新藥原本沒有行情（賣不掉），本包補上（初值）
    // DEV-BAL1：止血散 灰窯 5 → 12、渡陰 6 → 14（數值抽查 1129 問題 8：投料約 15 兩，原價成品只值 0.46 倍）
    huiyao: { pill_wen: 6, pot_zx: 12, pill_zhang: 7, dan_hc: 12, soup_qh: 5, mush_stone: 3, ginger: 3, mint: 3, ye_vine: 5, ghost_mush: 6, mafei: 5, snake_skin: 6, beast_gall: 7, snow_herb: 9, red_zhi: 12, mist_orchid: 12, bone_dust: 6, wine: 2, honey: 2, veg_oil: 2, waterskin: 4, stove_bronze: 40, stove_ancient: 80, gu_page: 10, dregs: 0 },
    duyin: { pill_wen: 7, pot_zx: 14, pill_zhang: 8, dan_hc: 14, soup_qh: 6, mush_stone: 4, ginger: 4, mint: 3, ye_vine: 6, ghost_mush: 8, mafei: 6, snake_skin: 7, beast_gall: 9, snow_herb: 11, red_zhi: 15, mist_orchid: 15, bone_dust: 8, wine: 3, honey: 3, veg_oil: 2, waterskin: 4, stove_bronze: 45, stove_ancient: 90, gu_page: 12, dregs: 0 },
  };
  const ITEM_CLASS = {
    mush_stone: 'herb', ginger: 'herb', mint: 'herb', ye_vine: 'herb', ghost_mush: 'herb', mafei: 'herb', snake_skin: 'herb', beast_gall: 'herb',
    snow_herb: 'herb', red_zhi: 'herb', mist_orchid: 'herb', bone_dust: 'relic',
    yao_tang: 'potion', yao_wan: 'potion', yao_san: 'potion', yao_you: 'potion', yao_jiu: 'potion',
    pot_zx: 'potion', pill_zhang: 'potion', dan_hc: 'potion', soup_qh: 'potion', pill_wen: 'potion',
  };
  // 店鋪上架（併進 BUILDINGS 的 stock／fixed；[物品, 價, 庫存]）
  const SHOP_ROWS = {
    hy_market: [['wine', 4, 5], ['honey', 3, 5], ['veg_oil', 3, 5], ['waterskin', 8, 2]],
    dy_market: [['wine', 4, 5], ['honey', 3, 5], ['veg_oil', 3, 5], ['waterskin', 8, 2]],
    sg_tent: [['bone_dust', 12, 3]], // 2.3：骨粉「撿骨師才賣」（常備）
  };
  // 有水的野外地點：在 js/data.js 的 WILDS 加 water: true（沒標的當作沒有）；城鎮設施一律有水

  // ================= 採集：只在特定條件出現的採集點（2.3 的「哪裡、什麼時候」） =================
  // when：season 季（0 春…3 冬）、phase 時段、wx 天候、rainYesterday 前一天下過雨、chance 每日機率（世界擲骰，不吃 S.rng）、
  //       after:{kind, days} 某天象結束後幾天內（接 SHL_TIME.wxSince；沒有這個接口就當作沒發生過），
  //       orChance：after 不成立時，每日這個機率也會出現（次要來源，免得永遠拿不到）
  // max＝可採次數；fogMax／wxMax：特定天候時的可採次數（霧天較多）；採一次固定 1 份
  const SPAWNS = [
    { id: 'cs_mush', item: 'mush_stone', at: ['qingwu', 'kugu'], max: 2, when: { rainYesterday: true } },
    { id: 'cs_ginger', item: 'ginger', at: ['chakou'], max: 2, when: { season: [2, 3] } },
    { id: 'cs_mint', item: 'mint', at: ['qingwu'], max: 2, when: { season: [0, 1] } },
    { id: 'cs_yevine', item: 'ye_vine', at: ['qingwu'], max: 1, when: { phase: ['night'] } },
    { id: 'cs_ghost', item: 'ghost_mush', at: ['fuzhao'], max: 1, wxMax: { fog: 3 }, when: {} },
    { id: 'cs_mafei', item: 'mafei', at: ['kugu'], max: 2, when: { season: [1] } },
    { id: 'cs_snake', item: 'snake_skin', at: ['chishi'], max: 1, when: { chance: 0.35 } },
    { id: 'cs_snow', item: 'snow_herb', at: ['chishi'], max: 1, when: { wx: ['snow'] } },
    { id: 'cs_zhi', item: 'red_zhi', at: ['qingwu'], max: 1, when: { after: { kind: 'typhoon', days: 3 }, orChance: 0.03 } },
    { id: 'cs_orchid', item: 'mist_orchid', at: ['kugu'], max: 1, when: { after: { kind: 'redmist', days: 3 }, orChance: 0.03 } },
  ];
  // 條件採集點畫在荒野畫面的哪裡（每個地點幾個空位，依序分配，不跟原有採集點與營火重疊）
  const SPAWN_POS = {
    qingwu: [[205, 170], [700, 215], [470, 300], [585, 110]],
    kugu: [[300, 120], [700, 320], [540, 110]],
    chakou: [[380, 175], [480, 300]],
    fuzhao: [[245, 140], [700, 150]],
    chishi: [[240, 300], [720, 230]],
  };
  // 採到的品級（2.2；初值）：良品＝基礎 + 採藥熟練 × perLv，前一天下雨 ×2；稀有很低機率；
  // 紅霧潮過後 3 日內，血苔稀有機率大增（例）。基本品級已是良品的材料，往上一級的機率 ÷4
  const GATHER_GRADE = { blue: 0.02, perLv: 0.003, rainMul: 2, rare: 0.004, highDiv: 4, special: { blood_moss: { after: 'redmist', days: 3, rare: 0.12 } } };
  // 剝皮時低機率取得（2.3 獸膽；初值）
  const SKIN_DROPS = [{ item: 'beast_gall', p: 0.08 }];
  // 成品使用的共通數值（game.js 的 useItem；初值）：撒出去的命中、安神的藥力時間
  const USE = { throwHit: 0.75, restMins: 720, restCap: 0.5 };

  // ================= 技能資料表：煉藥（SPEC-CRAFT 第 2–7 節） =================
  const yao = {
    id: 'yao', name: '煉藥', prof: 'yao', station: '藥爐', verb: '煉', dexName: '藥典', propWord: '藥性', leadWord: '藥引', methodWord: '火候',
    sessKey: 'furnace', recipesKey: 'recipes', // 舊存檔相容：投料放在 S.furnace、已會的方子放在 S.recipes（DEV-CAMP 已有的欄位）
    // ---- 2.1 性（13 種）：c＝取名用的單字；col＝成品圖示換色（暗、中、亮、反光）
    props: {
      zhixue: { name: '止血', c: '血', solo: '止血', col: ['#4a1610', '#6e2018', '#b5382c', '#dc6350', '#f3b9a8'] },
      shengji: { name: '生肌', c: '肌', solo: '生肌', col: ['#4a1a24', '#7a2c3c', '#c25a6c', '#e8909c', '#f8d2d6'] },
      tishen: { name: '提神', c: '神', solo: '提神', col: ['#1d3a2c', '#2f5a45', '#5f9a7a', '#93c9a8', '#d6efe0'] },
      bu: { name: '補', c: '補', solo: '大補', col: ['#4a3410', '#7d5f24', '#c9a24a', '#ecd684', '#faf0c4'] },
      nuan: { name: '暖', c: '暖', solo: '溫中', col: ['#5a2a0c', '#8a4414', '#e07a2a', '#f4a552', '#fbe0b0'] },
      liang: { name: '涼', c: '涼', solo: '清涼', col: ['#1c3040', '#2f5468', '#5f94b0', '#94c4d8', '#d8eef6'] },
      huadu: { name: '化毒', c: '解', solo: '化毒', col: ['#1f3412', '#34481f', '#64873a', '#98b85a', '#dbeab0'] },
      du: { name: '毒', c: '毒', solo: '烈毒', col: ['#1e1426', '#3b2a4a', '#6d4c80', '#a384bc', '#dccbe8'] },
      ma: { name: '麻', c: '麻', solo: '麻筋', col: ['#3a2a14', '#6b5030', '#a5865a', '#cfb488', '#efe2c8'] },
      mi: { name: '迷', c: '迷', solo: '迷魂', col: ['#2c1430', '#552a5c', '#9a5aa6', '#c890d0', '#f0d8f2'] },
      anshen: { name: '安神', c: '安', solo: '安神', col: ['#141c3a', '#263466', '#4e66a8', '#8a9ed4', '#d4dcf2'] },
      ling: { name: '靈', c: '靈', solo: '靈', col: ['#3a3628', '#6a6450', '#b8b090', '#e4dcbc', '#fffbe8'] },
      sha: { name: '煞', c: '煞', solo: '煞', col: ['#120808', '#2e1010', '#5a1a1a', '#8a2a24', '#c45a48'] },
    },
    order: ['zhixue', 'shengji', 'tishen', 'bu', 'nuan', 'liang', 'huadu', 'du', 'ma', 'mi', 'anshen', 'ling', 'sha'],
    mixCol: ['#1c1a16', '#3a3630', '#6a6458', '#9c958a', '#d8cfbd'], // 雜湯的顏色
    // 相剋（3.2 第 2 步），依序兩兩相減、留下多的那邊；提神同時剋安神與迷（先安神後迷）
    oppose: [['nuan', 'liang'], ['du', 'huadu'], ['tishen', 'anshen'], ['tishen', 'mi'], ['shengji', 'sha']],
    // 3.4 炸爐：這幾對「原本兩邊都很高、相減後剩很少」時有機率炸爐（初值：兩邊都 ≥ hi、差 ≤ lo、機率 p）
    volatile: { pairs: [['du', 'huadu']], hi: 6, lo: 2, p: 0.5 },
    boostProp: 'ling', boostPer: 0.1, // 3.2 第 4 步：每 1 點靈讓其他性各 +10%
    effectless: ['ling'],             // 不產生效果、不能當主性副性的性
    mainMin: 3, subMin: 2, subMax: 2,  // 3.2 第 5、6 步
    tiers: [{ min: 3, name: '弱' }, { min: 5, name: '中' }, { min: 8, name: '強' }, { min: 12, name: '極' }], // 3.2 第 7 步
    // ---- 2.1／2.3 材料的性（第一個是一看就知道的，其餘要發現；2.4）
    mats: {
      herb_zx: [['zhixue', 2], ['shengji', 1]],
      leaf_qx: [['tishen', 2], ['liang', 1]],
      vine_du: [['du', 2], ['ma', 1]],
      leech_gland: [['huadu', 4], ['du', 1]], // 初值調整：規格寫化毒 2；單件蛭腺要能做出解毒丸（主性 ≥3），改 4（見回報）
      blood_moss: [['shengji', 2], ['sha', 1]],
      meat: [['bu', 1]],
      yam: [['bu', 2], ['shengji', 1]],
      beast_core: [['ling', 3], ['nuan', 1]],
      bone_relic: [['ling', 2], ['sha', 2]],
      mush_stone: [['bu', 2], ['anshen', 1]],
      ginger: [['nuan', 2]],
      mint: [['liang', 2], ['tishen', 1]],
      ye_vine: [['anshen', 2]],
      ghost_mush: [['mi', 2], ['du', 1]],
      mafei: [['ma', 2], ['mi', 1]],
      snake_skin: [['huadu', 1], ['ling', 1]],
      beast_gall: [['liang', 2], ['du', 1]],
      snow_herb: [['nuan', 3], ['ling', 1]],
      red_zhi: [['bu', 3], ['shengji', 2]],
      mist_orchid: [['anshen', 3], ['sha', 2]],
      bone_dust: [['sha', 2], ['ling', 2]],
    },
    legendExtra: ['ling', 2], // 傳奇材料多一種性（初值：靈 2）
    // ---- 3.3 藥引與形態
    leads: {
      water: { name: '水', form: 'tang', free: 'water' }, // 水不是物品：城鎮設施一律有；野外看地點的 water 欄或身上的水囊
      wine: { name: '酒', form: 'jiu', item: 'wine' },
      veg_oil: { name: '油', form: 'you', item: 'veg_oil' },
      honey: { name: '蜜', form: 'wan', item: 'honey' },
      salt: { name: '鹽', form: 'san', item: 'salt' },
    },
    leadOrder: ['water', 'wine', 'veg_oil', 'honey', 'salt'],
    // mode：drink 內服、apply 外敷（主性是 hitProps 時改成撒向敵人）、coat 塗刃（主性不是 hitProps 時改成外抹）
    // mult＝效果倍率；expire＝幾日會壞；combat＝戰鬥中能不能用；extra＝這個形態額外附帶的效果
    forms: {
      tang: { name: '湯', item: 'yao_tang', mode: 'drink', mult: 1, expire: 3, combat: true, how: '馬上喝；效果最足，三日就壞' },
      wan: { name: '丸', item: 'yao_wan', mode: 'drink', mult: 0.9, combat: true, how: '隨身帶，戰鬥中可吃；效果九成' },
      san: { name: '散', item: 'yao_san', mode: 'apply', mult: 0.9, combat: true, how: '外敷；麻、迷、毒可以撒向敵人' },
      you: { name: '油', item: 'yao_you', mode: 'coat', mult: 1, combat: true, how: '塗在兵器上；毒、麻、迷走這條' },
      jiu: { name: '酒劑', item: 'yao_jiu', mode: 'drink', mult: 0.9, combat: false, extra: { cold: -5 }, spike: ['mi', 'du'], how: '自己喝有暖；迷、毒可以下在別人的酒食裡' },
    },
    hitProps: ['du', 'ma', 'mi'], // 對敵的性：散撒出去、油塗兵刃
    // ---- 3.2 第 3 步 工法（火候）
    methods: {
      wen: { name: '文火', boost: { shengji: 1.25, bu: 1.25, anshen: 1.25, nuan: 1.25 } },
      wu: { name: '武火', boost: { du: 1.25, ma: 1.25, mi: 1.25, tishen: 1.25 }, add: { sha: 1 } },
    },
    methodOrder: ['wen', 'wu'],
    // ---- 主性、副性 → 成品效果（自由配；每點；初值）。self＝自己用（喝、敷、抹）；hit＝對敵（塗刃、撒）
    //      flag：達到門檻就有的效果；harm：自己用會吃虧的性（主性是它＝毒藥、迷藥）
    effects: {
      zhixue: { self: { hp: 3 }, flag: { unbleed: 1 } },
      shengji: { self: { hp: 6 } },
      tishen: { self: { fat: -4 } },
      bu: { self: { food: 5 }, big: { at: 8, maxhp: 1, mins: 480 } }, // 補：高點數時 8 小時內生命上限 +點數
      nuan: { self: { cold: -5 } },
      liang: { self: { fat: -2 } }, // 涼：規格寫「解熱、熱旱時減疲累」；目前沒有熱，先做成一律減一點疲累
      huadu: { flag: { cure: 1 }, self: { ward: 20 } }, // 化毒：解毒，並在 20 分鐘 × 點數內不中毒
      du: { self: { hp: -2 }, harm: true, hit: { poison: 0.1 } },
      ma: { self: { fat: 3 }, harm: true, hit: { stag: 0.08 } },
      mi: { self: { sleep: 0.5 }, harm: true, hit: { sleep: 0.06 } },
      anshen: { self: { rest: 4, corrupt: -0.5 } }, // 安神：下一次睡眠疲累回復 +4%／點（上限 50%）；侵蝕 −0.5／點
      ling: {},
      sha: { self: { corrupt: 0.5 } },
    },
    hitCap: { poison: 0.9, stag: 0.5, sleep: 0.45 }, // 初值；列舉腳本（tools/craft_enum.js）看到麻沸花油每下 80% 失衡兩回合、等於把敵人鎖死，改低（K-1）
    hitTurns: { poison: 3, stag: 1, sleep: 2 },
    // ---- 4.2 與 5.2 的倍率
    N: {
      free: 0.8,          // 自由配（無名）效果：照圖譜是「照算再 +25%」，反過來看自由配＝0.8（第 10 節題 1 ★）
      freePrice: 0.7,     // 無名藥賣七成
      named: 1.25,        // 照圖譜 +25%（圖譜的 use 已含，這裡只給說明與列舉腳本用）
      mixed: 0.3,         // 雜湯：各性的效果只有三成
      sideAt: 4,          // 3.4：煞 ≥ 4 帶副作用（服用加侵蝕 = floor(煞 / 2)）
      ruinBase: 3, ruinPer: 0.05, ruinLv: 0.002, ruinMul: 0.7, // 煉壞：(件數 − 3) × 5% − 熟練 × 0.2%；照圖譜減半；強度 ×0.7
      upRareMat: 0.05, upLing: 0.03, // 5.1：每件稀有以上材料、每點靈，升一級的機率
      blastHp: 8, repairPack: 15, repairBld: 10, // 3.4 炸爐：受傷、修理費（行腳爐在藥鋪修；設施爐賠給店家）
      hours: 1, fat: 1,   // 煉一爐 1 小時、疲累 +1（現況）
      xp: { brew: 6, learn: 20, taste: 1, blast: 2 }, // 熟練：煉一爐 6（現況）、悟出大加 20
      hintLv: [20, 50],   // 4.5 方向提示：熟練 20 起說差在哪一類、50 起直接說名字與差什麼
      jianCount: 20,      // 2.4 鑑物熟練 20 起看得出「還有幾種」
      teachCost: 3,       // 2.4 請教（藥鋪、藥攤、傷兵帳）說出一種沒發現的性
      taste: { hp: { du: 5 }, sleepH: { mi: 1 }, corrupt: { sha: 2 } }, // 嚐一口的代價
      priceCoef: { hp: 0.16, fat: 0.2, food: 0.1, cold: 0.2, cure: 5, unbleed: 2, ward: 1 / 60, maxhp: 0.3, rest: 0.1, corrupt: -1, sleep: 1.5, poison: 12, stag: 12, sleepHit: 16 },
      perks: { save: { lv: 25, p: 0.3 }, dbl: { lv: 50, p: 0.25 } }, // 煉藥 25 省料、50 雙產（現況）
    },
    // ---- 5.1 成品稀有度：基礎看強度；mut 來自器具（6.1）
    tierGrade: { 弱: { white: 1 }, 中: { white: 0.7, blue: 0.3 }, 強: { blue: 1 }, 極: { rare: 1 } },
    gradeFx: { white: 1, blue: 1.25, rare: 1.5, legend: 2 }, // 5.2 效果數值
    gradeAffix: { white: 0, blue: 1, rare: 2, legend: 2 },   // 5.2 詞綴條數（傳奇另加獨有效果）
    // ---- 6.1 器具：item＝隨身器具（野外要營火）；bld＝城鎮設施的建築種類（營業中可用）
    stations: [
      { id: 'stove_ancient', item: 'stove_ancient', name: '古丹爐', grade: 'rare', slots: 5, cap: 10, mut: 0.18, needFire: true },
      { id: 'stove_bronze', item: 'stove_bronze', name: '青銅藥爐', grade: 'blue', slots: 4, cap: 8, mut: 0.1, needFire: true },
      { id: 'stove', item: 'stove', name: '行腳藥爐', grade: 'white', slots: 3, cap: 6, mut: 0.05, needFire: true },
      { id: 'apoth', bld: 'apoth', name: '藥鋪的藥爐', grade: 'blue', slots: 4, cap: 8, mut: 0.1 },
      { id: 'medic', bld: 'medic', name: '傷兵帳的藥爐', grade: 'white', slots: 3, cap: 6, mut: 0.05 },
    ],
    maxSlots: 5,
    // ---- 5.3 藥的詞綴（每條都接到實際效果：game.js 的 useItem 與戰鬥塗刃）
    //      bias＝偏向哪些性；need：modes 形態用法、keys 效果欄位、sha 煞點數
    affixes: {
      mianchang: { name: '綿長', desc: '效果分三回慢慢發，總量多三成', bias: ['shengji', 'bu'], need: { keys: ['hp', 'food'] } },
      suxiao: { name: '速效', desc: '戰鬥中使用不耗這一手', bias: ['zhixue', 'tishen'], need: { modes: ['drink', 'apply', 'throw'], combat: true } },
      huigan: { name: '回甘', desc: '用完另外疲累 −5', bias: ['bu', 'liang'], need: { modes: ['drink'] } },
      tougu: { name: '透骨', desc: '塗刃時無視一半護甲', bias: ['du', 'ma'], need: { modes: ['coat'] } },
      wuwei: { name: '無味', desc: '不被察覺：塗刃第一下必定發作、撒出必中', bias: ['mi', 'du'], need: { modes: ['coat', 'throw', 'spike'] } },
      dingxin: { name: '定心', desc: '4 小時內心神不亂：侵蝕減半、不會被迷倒', bias: ['anshen'], need: { modes: ['drink', 'apply'] } },
      shaqi: { name: '煞氣', desc: '效果 ×1.5，但用一次侵蝕 +2', bias: ['sha'], need: { sha: 4 } },
      lingrun: { name: '靈潤', desc: '一份可以用兩次', bias: ['ling'], need: {} },
    },
    affixN: { biasW: 3, mianTotal: 1.3, mianNow: 0.4, mianTicks: 3, huigan: -5, calmMins: 240, calmMul: 0.5, shaMul: 1.5, shaCorrupt: 2, pierce: 0.5 },
    unique: { tongling: { name: '通靈', desc: '用後侵蝕全清；塗刃、撒出時藥效必定發作' } }, // 傳奇的獨有效果（古方、傳奇材料才有）
    // ---- 4 圖譜（條件式）。grade：fan 凡方、liang 良方、mi 秘方、gu 古方
    //      main 主性、min 至少幾點、subs 需要的副性、lead 藥引（可陣列）、method 火候（null＝不拘）、jun 君藥
    //      out＝舊物品 id（有舊物品就成品掛在它上面，舊存檔、委託、行情都照舊）；use＝「照圖譜、凡品材料」的效果（圖譜的 +25% 已含）
    //      mats＝點一下填料用的建議配方，也是效果換算的基準（成品效果 × 實際主性點數 ÷ 這份配方的主性點數）
    //      keep：封存的藥水，不會壞（湯劑三日會壞的例外：金創藥水、提神湯藥是現成的瓶裝藥水，回春丹是丹）
//      src：怎麼取得（start 開局會；learn 可悟出；guild 行會教＋rank 第幾階教（0 外圍、1 正式、2 核心；DEV-HEAL 補）；black 鬼市／邪派；pages 古方要幾頁殘頁）
    recipes: [
      { id: 'r_hp', grade: 'fan', name: '金創藥水', g: '創', out: 'pot_hp', main: 'zhixue', min: 3, lead: 'water', method: null, mats: { herb_zx: 2 }, use: { hp: 30 }, keep: true, eff: '命 +30', src: { start: true, shop: true } },
      { id: 'r_ft', grade: 'fan', name: '提神湯藥', g: '神', out: 'pot_ft', main: 'tishen', min: 3, lead: 'water', method: null, mats: { leaf_qx: 2 }, use: { fat: -25 }, keep: true, eff: '疲 −25', src: { start: true, shop: true } },
      { id: 'r_oil', grade: 'fan', name: '淬毒油', g: '毒', out: 'poison_oil', main: 'du', min: 3, lead: 'veg_oil', method: null, mats: { vine_du: 2 }, use: { oil: 1 }, hit: { poison: 0.5 }, eff: '戰鬥塗刃', src: { start: true, shop: true } },
      { id: 'r_anti', grade: 'fan', name: '解毒丸', g: '解', out: 'antidote', main: 'huadu', min: 3, lead: 'honey', method: null, mats: { leech_gland: 1 }, use: { cure: 1 }, eff: '解毒', src: { start: true, shop: true } },
      { id: 'r_zx', grade: 'liang', name: '止血散', g: '散', out: 'pot_zx', main: 'zhixue', min: 3, subs: ['huadu'], lead: 'salt', method: null, mats: { herb_zx: 2, leech_gland: 1 }, use: { hp: 10, unbleed: 1 }, eff: '止血・命 +10', src: { learn: true, guild: 'xuanhu', rank: 1 } },
      { id: 'r_zhang', grade: 'liang', name: '祛瘴丸', g: '瘴', out: 'pill_zhang', main: 'tishen', min: 3, subs: ['du'], lead: 'honey', method: 'wu', mats: { vine_du: 1, leaf_qx: 2 }, use: { cure: 1, ward: 240 }, eff: '解毒・防沼毒', src: { learn: true, guild: 'xuanhu', rank: 1 } },
      { id: 'r_qh', grade: 'liang', name: '驅寒湯', g: '寒', out: 'soup_qh', main: 'nuan', min: 3, lead: 'water', method: 'wen', mats: { ginger: 2, meat: 1 }, use: { cold: -25, food: 10 }, eff: '寒 −25・食 +10', src: { learn: true, guild: 'xuanhu', rank: 2 } },
      // DEV-EVT-b 清瘟散（SPEC-EVT 5.1.5）：薄荷 3＋蛭腺 1＝涼 6、化毒 3（中）；薄荷 4 份涼 8（強）。只能學：疫期懸壺社社徒在藥鋪學，或疫期藥鋪賣抄本 30 兩
      //   藥引照規格用水（湯），但封存不會壞（keep；疫期要囤著用）
      { id: 'r_wen', grade: 'liang', name: '清瘟散', g: '瘟', out: 'pill_wen', main: 'liang', min: 5, subs: ['huadu'], lead: 'water', method: 'wen', mats: { mint: 3, leech_gland: 1 }, use: { fat: -15, cure: 1 }, keep: true, eff: '治時疫・疲 −15', src: { learn: false, plague: true } },
      { id: 'r_ruanjin', grade: 'liang', name: '軟筋散', g: '軟', main: 'ma', min: 4, lead: 'veg_oil', method: null, mats: { mafei: 2 }, use: {}, hit: { stag: 0.4, stagTurns: 2 }, eff: '塗刃・失衡', dark: true, src: { learn: true, black: true } },
      // 秘方保底良品（4.2）：回春丹 use 寫 48，良品 ×1.25 後正好是現值 60
      { id: 'r_hc', grade: 'mi', name: '回春丹', g: '春', out: 'dan_hc', main: 'shengji', min: 6, subs: ['zhixue'], lead: 'water', method: 'wen', mats: { blood_moss: 2, herb_zx: 3 }, use: { hp: 48 }, keep: true, eff: '命 +60', src: { learn: true, guild: 'xuanhu', rank: 2, black: true } },
      { id: 'r_mh', grade: 'mi', name: '蒙汗藥', g: '蒙', main: 'mi', min: 6, lead: 'wine', method: 'wu', mats: { ghost_mush: 2 }, use: { sleep: 4 }, spike: { sleep: 4 }, eff: '下在酒食：昏睡 4 小時', dark: true, src: { learn: true, black: true } },
      { id: 'r_dc', grade: 'mi', name: '斷腸散', g: '腸', main: 'du', min: 8, lead: ['salt', 'wine'], method: 'wu', mats: { vine_du: 4 }, use: {}, hit: { poison: 0.8, poisonTurns: 5 }, spike: { poison: 1 }, eff: '撒出或下在酒食：劇毒', dark: true, src: { learn: true, black: true } },
      // 古方（不能悟出，只有殘頁；殘頁的掉落地點還沒有，資料先放）
      { id: 'r_gu_hun', grade: 'gu', name: '還魂湯', g: '魂', main: 'bu', min: 12, subs: ['shengji'], lead: 'water', method: 'wen', jun: 'red_zhi', mats: { red_zhi: 2, blood_moss: 2, beast_core: 1 }, use: { hp: 120 }, unique: 'tongling', eff: '命 +120・侵蝕全清', src: { pages: 3 } },
      { id: 'r_gu_zhen', grade: 'gu', name: '鎮煞丹', g: '鎮', main: 'anshen', min: 8, subs: ['sha'], lead: 'honey', method: 'wen', jun: 'mist_orchid', mats: { mist_orchid: 2, ye_vine: 2 }, use: { rest: 40, corrupt: -10 }, unique: 'tongling', eff: '侵蝕 −10・安眠', src: { pages: 3 } },
    ],
    recipeGrades: { fan: { name: '凡方', floor: 'white' }, liang: { name: '良方', floor: 'white' }, mi: { name: '秘方', floor: 'blue' }, gu: { name: '古方', floor: 'rare' } },
    // ---- 摻水（SPEC-DARK 4.1 假藥、Q4 甲；DEV-DARK-b，做法在 js/route_heal.js）：1 份自己煉的湯（有 m、形態 tang）＋水，0.5 小時，得 2 份外觀相同的「摻水」藥（m.fake、效果 ×0.5）
    //      店貨、照方子的凡品（沒有 m）不能摻；行醫、差事不收。賣給一般店：當天同店第二份起每份 0.25 當場看穿；隔天 00:00 每份 0.15 被認出（賣 4 份約一半被抓）
    //      被看穿或認出：那家店 banDays 日不收你的藥、sell_fake 輕惡（有人看見）、懸壺社 xh_fake 除名；賣出的鎮 townDays 日內行醫的病患 notCured 機率沒好
    dilute: { form: 'tang', lead: 'water', hours: 0.5, n: 2, mult: 0.5, sameDay: 0.25, nextDay: 0.15, banDays: 7, townDays: 3, notCured: 0.1,
      S: { btn: '摻水', note: '自己煉的湯 1 份＋水→2 份・半小時', none: '身上沒有自己煉的湯藥可以摻（店裡買的、照方子的凡品不行）。', noWater: '這裡取不到水。',
        done: '你把一份{name}兌了水，分成兩份。看起來跟原來一模一樣。', seen: '{name}把藥水對著光看了看：「這是兌了水的。」把東西推了回來。',
        caught: '{name}托人帶話：你昨天賣的{what}是兌了水的。', ban: '{name}：「你的藥，我們不收了。」', notCured: '對症的藥灌下去了，{who}卻沒見好——前幾天喝過來路不明的藥水，拖壞了。' } },
    // ---- 7 藥典：見聞錄新分類
    dex: { name: '藥典', cat: '藥典' },
    // ---- 顯示字串（暫名，待 LOC）
    S: {
      mixed: '雜', unknown: '？', hint0: '這味道像是什麼名藥，只是少了點什麼。',
      hint1: '這味道像是一張方子，只差在{part}。', hint2: '這像是「{name}」，只差在{part}：{detail}。',
      part: { main: '主性不對', min: '藥力還差一點', subs: '少了一味副性', lead: '藥引', method: '火候', jun: '少了君藥' },
      learn: '你悟出了一張方子：「{name}」！', blast: '藥性互衝，藥爐炸了！', ruin: '火候沒拿捏好，藥力弱了一截。',
      noLead: '還沒選藥引', noWater: '這裡取不到水（野外要有水的地方，或帶水囊）', broken: '藥爐炸壞了，要修',
    },
  };

  // ================= 技能資料表的格式（給下一包：烹食、打造、皮件照著填） =================
  // SKILLS.<id> = {
  //   id, name, prof（熟練度 id）, station（器具名）, verb（按鈕字）, dexName（圖鑑名）, propWord／leadWord／methodWord（介面用字）,
  //   sessKey（存檔欄位，省略＝S.crafts[id].sess）, recipesKey（已會的圖譜，省略＝S.crafts[id].recipes）,
  //   props: { 性id: { name, c, solo, col[5] } }, order: [性id…], mixCol,
  //   oppose: [[a, b]…], volatile: { pairs, hi, lo, p }, boostProp, boostPer, effectless: [性id…], mainMin, subMin, subMax, tiers: [{min, name}…],
  //   mats: { 物品id: [[性id, 點數]…] }（第一個是看得見的）, legendExtra: [性id, 點數],
  //   leads: { 引子id: { name, form, item | free } }, leadOrder, forms: { 形態id: { name, item, mode, mult, expire?, combat?, extra?, spike? } }, hitProps,
  //   methods: { 工法id: { name, boost: {性id: 倍率}, add: {性id: 點數} } }, methodOrder,
  //   effects: { 性id: { self: {效果: 每點}, flag: {效果: 1}, hit: {效果: 每點}, harm?, big? } }, hitCap, hitTurns,
  //   N: { …數值… }, tierGrade, gradeFx, gradeAffix, stations: [{ id, item | bld, name, grade, slots, cap, mut, needFire? }], maxSlots,
  //   affixes: { 詞綴id: { name, desc, bias, need } }, affixN, unique, recipes: [...], recipeGrades, dex, S（字串）,
  // }
  // 效果欄位（game.js 認得的共通鍵）：hp fat food cold corrupt unbleed cure ward maxhp rest sleep；對敵：poison stag sleep（機率）
  const SKILLS = { yao };

  return { USE, GRADES, GRADE_ORDER, ITEMS, PRICES, ITEM_CLASS, SHOP_ROWS, SPAWNS, SPAWN_POS, GATHER_GRADE, SKIN_DROPS, SKILLS };
})();

// 併進 SHL_DATA（物品、行情、類別、店鋪上架、藥渣用字）
(function () {
  const D = window.SHL_DATA, C = window.SHL_CRAFT_DATA;
  Object.keys(C.ITEMS).forEach((k) => { if (!D.ITEMS[k]) D.ITEMS[k] = C.ITEMS[k]; });
  Object.keys(C.PRICES).forEach((t) => { if (D.PRICES[t]) Object.keys(C.PRICES[t]).forEach((k) => { if (D.PRICES[t][k] === undefined) D.PRICES[t][k] = C.PRICES[t][k]; }); });
  Object.keys(C.ITEM_CLASS).forEach((k) => { if (!D.ITEM_CLASS[k]) D.ITEM_CLASS[k] = C.ITEM_CLASS[k]; });
  Object.keys(C.SHOP_ROWS).forEach((bid) => {
    const B = D.BUILDINGS[bid]; if (!B) return;
    if (B.stock) B.stock = B.stock.concat(C.SHOP_ROWS[bid]);
    else B.fixed = (B.fixed || []).concat(C.SHOP_ROWS[bid]);
  });
  if (D.ITEMS.dregs) D.ITEMS.dregs.desc = '壞掉的湯藥、炸爐剩下的渣，賣不了錢。';
})();
