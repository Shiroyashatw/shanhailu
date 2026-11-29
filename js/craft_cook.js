/* 《山海錄》生活系統資料表：烹食（DEV-CRAFT2；依據 docs/specs/SPEC-CRAFT-2.md 第 1 節、SPEC-CRAFT.md 第 8 節）
 * 引擎（js/craft.js）不改用法：這裡只多填一份技能表 SKILLS.peng，格式見 js/craft_data.js 檔尾。
 * 標「初值」的數字都是手算初值，未驗算（SPEC-CRAFT-2 第 6 節 M-3）。名稱都是暫名，待本地化。
 * 本檔在 js/craft_data.js 之後、js/craft.js 之前載入；新物品、行情、類別、店鋪上架、採集點併進 SHL_DATA／SHL_CRAFT_DATA。
 * 待定題取 ★（SPEC-CRAFT-2 第 5 節）：生食材先不會壞，只有湯會壞（題 3）；釣魚不做，河魚先由市集賣（題 4）。
 *
 * 食物的效果鍵（game.js 的 useItem 與「食物增益」一節認得）：
 *   food 飽食、cold 當下寒意、fat 當下疲累；
 *   bw 暖：寒意累積每小時 −v（在外面時）；bc 涼：熱旱時疲累累積 −v%；br 補：每小時回 v 生命；
 *   bx 鮮：下一次露宿的疲累回復 +v%；bn 膩（副作用）：腳程 −v%；mins＝這些增益持續幾分鐘（看強度：弱 2、中 4、強 6、極 8 小時）
 */
'use strict';

(function () {
  const C = window.SHL_CRAFT_DATA, D = window.SHL_DATA;

  // ================= 新物品 =================
  const ITEMS = {
    pot_walk: { name: '行腳鍋', g: '鍋', wt: 3, stack: 1, type: 'tool', desc: '隨身的小鐵鍋，3 格投料。要架在燒著的營火上才能煮。' },
    jiang: { name: '醬', g: '醬', wt: 1, stack: 5, type: 'goods', desc: '調味：鮮 +2。市集有賣。' },
    ye_cai: { name: '野菜', g: '菜', wt: 1, stack: 10, type: 'mat', dl: 0, desc: '野地常見的菜，春夏秋才有。下鍋帶鮮、帶涼。' },
    river_fish: { name: '河魚', g: '魚', wt: 1, stack: 5, type: 'mat', desc: '河裡的魚。釣魚之後再做，先在市集買。' },
    beast_meat: { name: '異獸肉', g: '腱', wt: 2, stack: 5, type: 'mat', grade: 'blue', desc: '異獸身上割下來的肉，油厚，吃了長力氣。' },
    // 成品的形態底物品（名字、效果、圖示看實例的 m 欄位）
    food_kao: { name: '烤物', g: '烤', wt: 1, stack: 5, type: 'use', use: {}, desc: '一塊烤好的吃食。' },
    food_tang: { name: '湯', g: '湯', wt: 1, stack: 5, type: 'use', use: {}, desc: '一碗湯。三日就壞。' },
    food_xun: { name: '燻物', g: '燻', wt: 1, stack: 5, type: 'use', use: {}, desc: '燻過的吃食，放得久。' },
    food_yan: { name: '醃菜', g: '醃', wt: 1, stack: 5, type: 'use', use: {}, desc: '醃好的吃食，放得久。' },
  };
  const PRICES = { // 初值
    huiyao: { pot_walk: 12, jiang: 2, ye_cai: 1, river_fish: 3, beast_meat: 9 },
    duyin: { pot_walk: 12, jiang: 2, ye_cai: 1, river_fish: 3, beast_meat: 12 },
  };
  const ITEM_CLASS = { ye_cai: 'herb', river_fish: 'beast', beast_meat: 'beast' };
  const SHOP_ROWS = { // 1.1、1.3：行腳鍋 20 兩、醬、河魚（市集賣）
    hy_market: [['pot_walk', 20, 2], ['jiang', 3, 5], ['river_fish', 4, 4]],
    dy_market: [['pot_walk', 20, 2], ['jiang', 3, 5], ['river_fish', 4, 4]],
  };
  // 野菜：野地常見，春夏秋（1.3）；畫在原本空著的位置
  const SPAWNS = [{ id: 'cs_yecai', item: 'ye_cai', at: ['chakou', 'qingwu', 'kugu'], max: 2, when: { season: [0, 1, 2] } }];
  const SPAWN_POS = { qingwu: [[330, 140]], kugu: [[520, 280]] }; // chakou 用原本的第二個空位

  // ================= 技能資料表：烹食 =================
  const peng = {
    id: 'peng', name: '烹食', prof: 'peng', station: '灶', verb: '做', dexName: '食單', propWord: '味性', leadWord: '調味', methodWord: '工法',
    overlay: 'cook', dropKey: 'craft.peng', recCols: 3, maxGrade: 'rare',
    // ---- 1.2 味性（c＝取名用的單字；col＝成品圖示換色）
    props: {
      bao: { name: '飽', c: '飽', solo: '飽足', col: ['#40291a', '#75502f', '#a57a4a', '#cfa878', '#f3ecdb'] },
      nuan: { name: '暖', c: '暖', solo: '暖身', col: ['#5a2a0c', '#8a4414', '#e07a2a', '#f4a552', '#fbe0b0'] },
      liang: { name: '涼', c: '涼', solo: '清涼', col: ['#1c3040', '#2f5468', '#5f94b0', '#94c4d8', '#d8eef6'] },
      bu: { name: '補', c: '補', solo: '滋補', col: ['#4a3410', '#7d5f24', '#c9a24a', '#ecd684', '#faf0c4'] },
      xian: { name: '鮮', c: '鮮', solo: '鮮味', col: ['#1f3412', '#34481f', '#64873a', '#98b85a', '#dbeab0'] },
      ni: { name: '膩', c: '膩', solo: '油膩', col: ['#3a2a14', '#6b5030', '#a5865a', '#cfb488', '#efe2c8'] },
    },
    order: ['bao', 'nuan', 'liang', 'bu', 'xian', 'ni'],
    mixCol: ['#1c1a16', '#3a3630', '#6a6458', '#9c958a', '#d8cfbd'],
    oppose: [['nuan', 'liang'], ['bu', 'ni']], // 1.2 相剋
    volatile: null, boostProp: null, boostPer: 0, effectless: [],
    mainMin: 2, subMin: 2, subMax: 2, // 烤肉乾糧：飽為主性 ≥2
    tiers: [{ min: 2, name: '弱' }, { min: 5, name: '中' }, { min: 8, name: '強' }, { min: 12, name: '極' }],
    // ---- 1.3 材料的味性（第一個看得見；括號裡的要發現）。同一樣東西在藥爐看藥性、在鍋裡看味性，是兩張表
    mats: {
      meat: [['bao', 2], ['ni', 1]],
      yam: [['bao', 2], ['bu', 1]],
      bread: [['bao', 2]],
      mush_stone: [['xian', 2], ['bu', 1]],
      ginger: [['nuan', 2]],
      mint: [['liang', 2]],
      red_zhi: [['bu', 3], ['xian', 1]],
      ye_cai: [['xian', 1], ['liang', 1]],
      river_fish: [['bao', 1], ['xian', 2]],
      beast_meat: [['bao', 3], ['bu', 1], ['ni', 2]],
    },
    legendExtra: ['xian', 2],
    // ---- 1.4 調味（引子）：add＝帶的味性；keep＝成品不會壞。形態由工法決定（煮＝湯）
    leads: {
      none: { name: '無', free: true, desc: '照算' },
      salt: { name: '鹽', item: 'salt', keep: true, desc: '可久放（湯也不會壞）' },
      wine: { name: '酒', item: 'wine', add: { nuan: 2 }, desc: '暖 +2' },
      honey: { name: '蜜', item: 'honey', add: { bu: 1, ni: -1 }, desc: '補 +1、膩 −1' },
      jiang: { name: '醬', item: 'jiang', add: { xian: 2 }, desc: '鮮 +2' },
    },
    leadOrder: ['none', 'salt', 'wine', 'honey', 'jiang'],
    forms: {
      ck_kao: { name: '烤物', item: 'food_kao', mode: 'drink', mult: 1, combat: false, how: '烤好就能吃，不會壞' },
      ck_tang: { name: '湯', item: 'food_tang', mode: 'drink', mult: 1, expire: 3, combat: false, how: '湯三日就壞（加鹽不會）' },
      ck_xun: { name: '燻物', item: 'food_xun', mode: 'drink', mult: 1, combat: false, how: '可久放' },
      ck_yan: { name: '醃菜', item: 'food_yan', mode: 'drink', mult: 1, combat: false, how: '可久放' },
    },
    modeText: { drink: '吃' },
    hitProps: [],
    // ---- 1.4 工法：form＝做出來的形態；hours／fat＝花多久、多累；delay＝隔幾日才能取；yield＝一次幾份
    methods: {
      kao: { name: '烤', form: 'ck_kao', hours: 1, fat: 1, boost: {}, note: '標準' },
      zhu: { name: '煮', form: 'ck_tang', hours: 1, fat: 1, boost: { nuan: 1.25, bu: 1.25 }, note: '暖與補 +25%；成品是湯，3 日會壞' },
      xun: { name: '燻', form: 'ck_xun', hours: 2, fat: 2, boost: { bao: 0.9 }, note: '2 小時；可久放；飽 −10%' },
      yan: { name: '醃', form: 'ck_yan', hours: 0.5, fat: 1, boost: {}, delay: 1, yield: 3, note: '做好隔日才能取；可久放；一次三份' },
    },
    methodOrder: ['kao', 'zhu', 'xun', 'yan'],
    // ---- 味性 → 效果（自由配，每點；初值）。照食譜做的效果寫在食譜的 use
    effects: {
      bao: { self: { food: 14 } },
      nuan: { self: { cold: -4, bw: 0.5 } },
      liang: { self: { fat: -1, bc: 5 } }, // 涼：規格寫「當下解熱」；目前沒有熱，先做成減一點疲累（同煉藥的涼）
      bu: { self: { br: 0.5 } },
      xian: { self: { bx: 5 } },
      ni: { self: { bn: 2 }, harm: true },
    },
    hitCap: {}, hitTurns: {},
    fxText: { bw: '寒意累積每小時 −{v}（{h} 小時）', bc: '熱旱時疲累累積 −{v}%（{h} 小時）', br: '每小時生命 +{v}（{h} 小時）', bx: '下次露宿疲累回復 +{v}%', bn: '腳程 −{v}%（{h} 小時）' },
    buffMins: { 弱: 120, 中: 240, 強: 360, 極: 480, 雜: 120 }, // 1.2：增益的「一段時間」
    buffKeys: ['bw', 'bc', 'br', 'bx', 'bn'],
    N: {
      free: 0.8, freePrice: 0.7, named: 1.25, mixed: 0.3, sideAt: 99,
      ruinBase: 6, ruinPer: 0.04, ruinLv: 0.002, ruinMul: 0.8, // 初值：放很多樣才會失手
      upRareMat: 0.05, upLing: 0,
      blastHp: 0, repairPack: 0, repairBld: 0,
      hours: 1, fat: 1, // 現況：烤一次 1 小時、疲累 +1
      xp: { brew: 6, learn: 15, taste: 1, blast: 0 }, // 現況：烤一次烹食熟練 6
      hintLv: [15, 40], jianCount: 99, teachCost: 2, taste: {},
      priceCoef: { food: 0.08, cold: 0.15, fat: 0.2, bw: 1.2, bc: 0.05, br: 1.5, bx: 0.1 },
      perks: { dbl: { lv: 25, p: 0.3 } }, // 現況：烹食 25「30% 一肉兩糧」
    },
    tierGrade: { 弱: { white: 1 }, 中: { white: 0.8, blue: 0.2 }, 強: { blue: 1 }, 極: { rare: 1 } },
    gradeFx: { white: 1, blue: 1.25, rare: 1.5, legend: 2 },
    gradeAffix: { white: 0, blue: 1, rare: 2, legend: 2 },
    // ---- 1.1 器具（營火＝野外有火就能用；行腳鍋要營火；客棧的灶付 1 兩借用）。營火變異 0：烤肉乾糧照舊（凡品、食 +35）
    stations: [
      { id: 'fire', fire: true, name: '營火', grade: 'white', slots: 2, cap: 4, mut: 0, methods: ['kao', 'xun'] },
      { id: 'pot_walk', item: 'pot_walk', name: '行腳鍋', grade: 'white', slots: 3, cap: 6, mut: 0.03, needFire: true, methods: ['zhu'] },
      { id: 'inn', bld: 'inn', name: '客棧的灶', grade: 'blue', slots: 4, cap: 8, mut: 0.06, fee: 1, methods: ['kao', 'zhu', 'xun', 'yan'] },
    ],
    maxSlots: 4,
    // ---- 1.6 食物的詞綴（game.js 接上實際效果）
    affixes: {
      naiji: { name: '耐飢', desc: '之後 8 小時飽食消耗 −20%', bias: ['bao'], need: { keys: ['food'] } },
      nuanwei: { name: '暖胃', desc: '增益期間寒意警示階段的懲罰減半', bias: ['nuan'], need: { keys: ['bw', 'cold'] } },
      xingshen: { name: '醒神', desc: '吃完另減疲累 10', bias: ['liang', 'xian'], need: {} },
      xiajiu: { name: '下酒', desc: '在客棧吃，當天打聽傳聞半價', bias: ['xian'], need: {} },
      xingliang: { name: '行糧', desc: '重量減半', bias: ['bao'], need: {} },
    },
    affixN: { biasW: 3, naijiMins: 480, naijiMul: 0.8, xingshen: -10, nuanweiMul: 0.5 },
    unique: {},
    // ---- 1.5 食譜（初值）。use＝照食譜、凡品材料的效果；mats＝點一下填料的建議配方
    //      src：start 開局會；teach 在哪學（type 建築種類、cost）；learn 可悟出（false＝不能）；guild 行會（之後的包）
    recipes: [
      { id: 'r_ra', grade: 'fan', name: '烤肉乾糧', g: '乾', out: 'ration', main: 'bao', min: 2, lead: null, method: 'kao', mats: { meat: 1 }, use: { food: 35 }, eff: '食 +35', src: { start: true } },
      { id: 'r_ck_stew', grade: 'fan', name: '山藥燉肉', g: '燉', main: 'bao', min: 4, props: { bu: 1 }, lead: null, method: 'zhu', mats: { yam: 2, meat: 1 }, use: { food: 55, br: 2 }, eff: '食 +55・每時命 +2', src: { teach: { type: 'inn', cost: 4 }, learn: false } },
      { id: 'r_ck_ginger', grade: 'fan', name: '薑湯', g: '薑', main: 'nuan', min: 4, lead: null, method: 'zhu', mats: { ginger: 2 }, use: { cold: -25, bw: 3, food: 5 }, eff: '寒 −25・寒意累積變慢', src: { teach: { type: 'inn', cost: 4 }, learn: true } },
      { id: 'r_ck_mush', grade: 'liang', name: '菇肉湯', g: '菇', main: 'xian', min: 3, props: { bao: 2 }, lead: null, method: 'zhu', mats: { mush_stone: 2, meat: 1 }, use: { food: 30, bx: 25 }, eff: '食 +30・下次露宿回復 +25%', src: { learn: true, guild: 'jiusi' } },
      // 燻肉條：規格寫「山獵盟教」；行會還沒有，先讓它可以悟出（見回報）
      { id: 'r_ck_xun', grade: 'liang', name: '燻肉條', g: '條', main: 'bao', min: 4, lead: 'salt', method: 'xun', mats: { meat: 3 }, use: { food: 50 }, keep: true, eff: '食 +50・久放', src: { learn: true, guild: 'shanlie' } },
      { id: 'r_ck_zhi', grade: 'mi', name: '赤芝燉', g: '芝', main: 'bu', min: 6, lead: null, method: 'zhu', mats: { red_zhi: 2 }, use: { br: 5, food: 15 }, eff: '每時命 +5・食 +15', src: { learn: true, guild: 'xuanhu' } },
    ],
    recipeGrades: { fan: { name: '凡方', floor: 'white' }, liang: { name: '良方', floor: 'white' }, mi: { name: '秘方', floor: 'blue' }, gu: { name: '古方', floor: 'rare' } },
    dex: { name: '食單', cat: '食單' },
    S: {
      mixed: '雜燴', unknown: '？', hint0: '這味道像是哪道菜，只是少了點什麼。',
      hint1: '這像是一道菜，只差在{part}。', hint2: '這像是「{name}」，只差在{part}：{detail}。',
      part: { main: '主味不對', min: '份量還差一點', subs: '少了一味', props: '少了一味', lead: '調味', method: '工法', jun: '少了主料', count: '料不夠', items: '少了必要的料' },
      learn: '你琢磨出一道菜：「{name}」！', blast: '', ruin: '火候沒顧好，味道淡了。',
      noLead: '還沒選調味', noWater: '', broken: '壞了',
      noStation: '烹食要營火、行腳鍋或客棧的灶', needFire: '要先生起營火', shut: '客棧打烊了，灶也熄了',
      mixedLine: '一鍋雜燴',
      emptyLine: '點下面的食譜自動填料，或點材料放進去；選好調味與工法再做',
      freeLine: '自由做：照算出來的味性做成無名吃食，效果少兩成半、賣七成',
    },
    hooks: {
      // 成品的增益持續時間看強度（1.2）；沒有增益就不寫（烤肉乾糧照舊只有食 +35）
      post(m, res) {
        const T = peng;
        if (T.buffKeys.some((k) => m.use[k])) m.use.mins = T.buffMins[res.tier || '雜'] || 120;
      },
    },
  };
  peng.noTeach = true; // 「請教味性」不做（行會、酒肆行之後再接）

  // ---- 併進共用資料 ----
  Object.keys(ITEMS).forEach((k) => { if (!C.ITEMS[k]) C.ITEMS[k] = ITEMS[k]; if (!D.ITEMS[k]) D.ITEMS[k] = ITEMS[k]; });
  Object.keys(PRICES).forEach((t) => Object.keys(PRICES[t]).forEach((k) => { if (D.PRICES[t] && D.PRICES[t][k] === undefined) D.PRICES[t][k] = PRICES[t][k]; }));
  Object.keys(ITEM_CLASS).forEach((k) => { if (!D.ITEM_CLASS[k]) D.ITEM_CLASS[k] = ITEM_CLASS[k]; });
  Object.keys(SHOP_ROWS).forEach((bid) => {
    const B = D.BUILDINGS[bid]; if (!B) return;
    if (B.stock) B.stock = B.stock.concat(SHOP_ROWS[bid]); else B.fixed = (B.fixed || []).concat(SHOP_ROWS[bid]);
  });
  SPAWNS.forEach((sp) => C.SPAWNS.push(sp));
  Object.keys(SPAWN_POS).forEach((id) => { C.SPAWN_POS[id] = (C.SPAWN_POS[id] || []).concat(SPAWN_POS[id]); });
  C.SKILLS.peng = peng;
})();
