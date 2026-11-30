/* 《山海錄》生活系統資料表：打造（DEV-CRAFT2；依據 docs/specs/SPEC-CRAFT-2.md 第 2 節、SPEC-CRAFT.md 第 8 節）
 * 引擎（js/craft.js）照舊算礦性的加總、相剋、工法、主性、稀有度、圖樣比對與悟出；
 * 打造的成品是裝備（有稀有度、詞綴、數值加成），所以「成品怎麼產生」掛在這份表的 hooks.output（引擎不判斷技能 id）。
 * 標「初值」的數字都是手算初值（SPEC-CRAFT-2 第 6 節 M-1、M-2、M-4 待驗；列舉見 tools/craft_enum.js --skill duan）。名稱都是暫名。
 * 待定題取 ★（第 5 節）：題 1 行會上線前付爐火費任何人可用；題 2 自由打做，成品是八成的無名兵器。
 * 範圍外：洪爐會的階級限制、落款（匠印）、訂製差事、皮件。秘樣與古樣只放資料。
 *
 * 裝備實例多了幾個選填欄位（舊存檔與店裡的裝備都沒有；game.js 的 eqBase 會把 fx 疊在基底上）：
 *   eq.fx     { dmg, armor, wt, val }：自己打的數值（只寫跟基底不同的）
 *   eq.forged { pts, rid }：打的時候超過基準的礦性、照哪張圖樣（null＝自由打）
 *   eq.odd    { id, v }：煞的異效詞綴；eq.sha＝穿著時每日侵蝕 +1
 * 基準配方（凡樣＋剛好用料的凡品粗鐵＋水＋細鍛）三個欄位都不寫，成品與店售凡品逐項相同（2.7）。
 */
'use strict';

(function () {
  const C = window.SHL_CRAFT_DATA, D = window.SHL_DATA;

  // ================= 新物品 =================
  const ITEMS = {
    wood_hard: { name: '硬木', g: '檀', wt: 2, stack: 5, type: 'mat', desc: '林地撿柴時偶爾撿到的硬木。槍桿、弓身要用。' },
    sinew: { name: '獸筋', g: '筋', wt: 1, stack: 5, type: 'mat', desc: '剝皮時抽出來的筋。做弓弦要用。' },
    silver_sand: { name: '銀砂', g: '銀', wt: 1, stack: 5, type: 'mat', grade: 'rare', desc: '帶靈性的銀色細砂。礦坑深處才有（之後開放）。' },
    meteor: { name: '隕鐵', g: '隕', wt: 4, stack: 3, type: 'mat', grade: 'legend', desc: '天上掉下來的鐵，又硬又利（之後開放）。' },
    beast_blood: { name: '獸血', g: '血', wt: 1, stack: 5, type: 'mat', desc: '剝皮時接的血。拿來淬火：煞 +2、靈 +1。' },
    snow_water: { name: '雪水', g: '雪', wt: 1, stack: 5, type: 'mat', melt: true, desc: '下雪天才接得到的雪水。拿來淬火：鋒 +2。過了這一季就化了。' },
    pickaxe: { name: '礦鎬', g: '鎬', wt: 3, stack: 1, type: 'tool', desc: '帶在身上，挖礦的疲累 −15%。' },
    trap: { name: '捕獸夾', g: '夾', wt: 2, stack: 5, type: 'tool', desc: '追蹤獸跡時先下夾子：野獸開場失衡，要晚一些才出得了手。用一次就壞。' },
    // DEV-DARK-c（SPEC-DARK 4.2）：照秘樣〈機骨胚〉打的鐵骨架子；沒有行情，只有後巷的換骨暗診收
    jigu: { name: '機骨胚', g: '機', wt: 3, stack: 1, type: 'goods', desc: '照換骨樓的圖樣打的鐵骨架子，關節處留著穿筋的孔。只有後巷的換骨暗診收。' },
  };
  Object.keys(ITEMS).forEach((k) => { if (!C.ITEMS[k]) C.ITEMS[k] = ITEMS[k]; if (!D.ITEMS[k]) D.ITEMS[k] = ITEMS[k]; }); // 先併進來，下面的圖樣要查得到礦鎬、捕獸夾
  const PRICES = { // 初值
    huiyao: { wood_hard: 3, sinew: 4, silver_sand: 20, meteor: 60, beast_blood: 2, snow_water: 1, pickaxe: 12, trap: 6 },
    duyin: { wood_hard: 3, sinew: 4, silver_sand: 25, meteor: 80, beast_blood: 2, snow_water: 1, pickaxe: 14, trap: 7 },
  };
  const ITEM_CLASS = { wood_hard: 'ore', silver_sand: 'ore', meteor: 'ore', sinew: 'beast', beast_blood: 'beast' };
  // 雪水：冬季下雪時在野外接（2.4）；畫在原本空著的位置
  const SPAWNS = [{ id: 'cs_snowwater', item: 'snow_water', at: ['chishi', 'chakou'], max: 2, when: { wx: ['snow', 'blizzard'] } }];
  const SPAWN_POS = { chishi: [[440, 260]], chakou: [[270, 170]] };
  // 剝皮時的機率（2.3、2.4；初值）
  const SKIN_DROPS = [{ item: 'sinew', p: 0.3 }, { item: 'beast_blood', p: 0.25 }];
  // 熟練度：打造（新；百工）
  const PROF = { id: 'duan', grp: 'gong', attr: 'li', name: '打造', how: '打造兵甲', perks: {} };

  // ================= 技能資料表：打造 =================
  const duan = {
    id: 'duan', name: '打造', prof: 'duan', station: '鍛爐', verb: '打', dexName: '兵譜', propWord: '礦性', leadWord: '淬火', methodWord: '工法',
    overlay: 'forge', dropKey: 'craft.duan', pickRecipe: true, recCols: 4, maxGrade: 'rare', noTaste: true, defaultMethod: 'xi',
    auxMats: ['wood_hard', 'sinew'], // 不算用料件數的輔料
    // ---- 2.2 礦性
    props: {
      jian: { name: '堅', c: '堅', solo: '堅', col: ['#2b2723', '#4b4640', '#736d64', '#9c958a', '#c6bfb1'] },
      feng: { name: '鋒', c: '鋒', solo: '鋒', col: ['#2a3944', '#3f5866', '#587888', '#8fb0bc', '#d8eef6'] },
      ren: { name: '韌', c: '韌', solo: '韌', col: ['#4a2414', '#7a3f22', '#b26a3a', '#dd9a5e', '#f4d2b0'] },
      chen: { name: '沉', c: '沉', solo: '沉', col: ['#15131a', '#221f2b', '#383248', '#6d4c80', '#a384bc'] },
      ling: { name: '靈', c: '靈', solo: '靈', col: ['#3a3628', '#6a6450', '#b8b090', '#e4dcbc', '#fffbe8'] },
      sha: { name: '煞', c: '煞', solo: '煞', col: ['#120808', '#2e1010', '#5a1a1a', '#8a2a24', '#c45a48'] },
    },
    order: ['jian', 'feng', 'ren', 'chen', 'ling', 'sha'],
    mixCol: ['#1c1a16', '#3a3630', '#6a6458', '#9c958a', '#d8cfbd'],
    oppose: [['feng', 'chen']],
    volatile: null, boostProp: null, boostPer: 0, upProp: 'ling', // 靈：不加數值，把稀有度往上推、詞綴數值偏高
    effectless: ['ling', 'sha'], alwaysLearn: ['jian', 'feng', 'ren', 'chen', 'ling', 'sha'],
    mainMin: 3, subMin: 2, subMax: 2,
    tiers: [{ min: 0, name: '弱' }, { min: 4, name: '中' }, { min: 8, name: '強' }, { min: 12, name: '極' }], // 看「超過基準的點數」（hooks.tier）
    // ---- 2.3 材料（第一個看得見；括號裡的要發現）
    mats: {
      ore_fe: [['jian', 2]],
      pig_iron: [['jian', 1], ['ren', 1]],
      ore_cu: [['ren', 2], ['ling', 1]],
      bog_iron: [['feng', 2], ['sha', 1]],
      ore_xs: [['chen', 2], ['ling', 2]],
      bone_relic: [['ling', 2], ['sha', 2]],
      wood_hard: [['ren', 2]],
      sinew: [['ren', 1], ['feng', 1]],
      silver_sand: [['ling', 3]],
      meteor: [['jian', 3], ['feng', 3]],
    },
    legendExtra: ['ling', 2],
    // ---- 2.4 淬火（引子）
    leads: {
      water: { name: '水', free: 'water', desc: '標準（鋪裡就有）' },
      veg_oil: { name: '油', item: 'veg_oil', add: { ren: 1 }, ruinMul: 0.5, desc: '韌 +1；打壞的機率減半' },
      snow_water: { name: '雪水', item: 'snow_water', add: { feng: 2 }, desc: '鋒 +2（冬季下雪才接得到）' },
      beast_blood: { name: '獸血', item: 'beast_blood', add: { sha: 2, ling: 1 }, desc: '煞 +2、靈 +1' },
    },
    leadOrder: ['water', 'veg_oil', 'snow_water', 'beast_blood'],
    forms: { bing: { name: '兵甲', item: null, mode: 'equip', mult: 1, combat: false, how: '' } },
    hitProps: [],
    // ---- 2.4 工法（all＝各礦性一起乘；maxGrade＝最多出到哪級；upMul＝升級機率倍數）
    methods: {
      cu: { name: '粗鍛', form: 'bing', all: 0.75, hours: 1, fat: 3, maxGrade: 'white', boost: {}, note: '1 小時；各礦性 −25%；不會出良品以上' },
      xi: { name: '細鍛', form: 'bing', hours: 2, fat: 5, boost: {}, note: '2 小時；標準' },
      bai: { name: '百鍛', form: 'bing', all: 1.25, hours: 6, fat: 20, upMul: 2, boost: {}, note: '6 小時、很累；各礦性 +25%；升級機率加倍（之後歸洪爐會爐匠才會）' },
    },
    methodOrder: ['cu', 'xi', 'bai'],
    effects: {}, hitCap: {}, hitTurns: {},
    N: {
      free: 0.8, freePrice: 0.8, mixed: 0.3, sideAt: 4, freeMin: 2,
      ruinBase: 6, ruinPer: 0.05, ruinLv: 0.003, ruinMul: 0.7,
      upRareMat: 0.08, upLing: 0.05, // 初值：每件稀有以上材料、每點靈，升一級的機率
      blastHp: 0, repairPack: 0, repairBld: 0,
      hours: 2, fat: 5, xp: { brew: 8, learn: 20, taste: 0, blast: 0 }, hintLv: [15, 40], jianCount: 99, teachCost: 2, taste: {}, priceCoef: {}, perks: {},
      // 2.2 每 1 點對應的幅度（初值）：堅、鋒 +4%；韌 重量 −5%；沉 重量 +6%、鎚斧傷害 +3%、護甲 +3%。單一數值加成上限 +30%，重量下限原重一半
      per: { jian: 0.04, feng: 0.04, ren: 0.05, chenWt: 0.06, chenDmg: 0.03, chenArmor: 0.03 }, cap: 0.3, wtFloor: 0.5,
      base: { jian: 2 }, // 2.7：每件主料先扣掉「凡品粗鐵」的堅 2，基準配方的加成是零
      baseAux: { wood_hard: { ren: 2 }, sinew: { ren: 1, feng: 1 } }, // 輔料的性也算基準（見 over）
      valGain: 0.5, // 賣價跟著數值加成走：加成的一半（初值 1 → 0.5：列舉看到買生鐵打鐵甲穩賺，見回報 M-2）
      oddAt: 4, lingVal: 0.3, biasW: 3,
    },
    tierGrade: { 弱: { white: 1 }, 中: { white: 0.6, blue: 0.4 }, 強: { blue: 1 }, 極: { rare: 1 } },
    gradeFx: { white: 1, blue: 1, rare: 1, legend: 1 }, // 裝備的稀有度不改基礎數值（照現有裝備），只多詞綴、賣價
    gradeAffix: { white: 0, blue: 0, rare: 0, legend: 0 }, // 裝備詞綴由 hooks.output 照 RARITY.affix 抽
    // ---- 2.1 器具：石記鐵鋪、軍械坊的鍛爐（題 1 ★：付爐火費 3 兩任何人可用；行會上線後改回限匠徒以上）
    //      變異 0：鍛爐不額外推稀有度，基準配方才會與店售品相同（2.7）；古鍛台只放資料（之後的動態地點）
    stations: [
      { id: 'forge', bld: 'smith', bids: ['hy_smith', 'dy_smith'], name: '鍛爐', grade: 'blue', slots: 4, cap: 8, mut: 0, fee: 3 },
      { id: 'forge_gu', bld: 'ruin_forge', name: '古鍛台', grade: 'rare', slots: 5, cap: 10, mut: 0.08 },
    ],
    maxSlots: 5,
    affixes: {}, affixN: {}, unique: {},
    // 2.6 礦性偏移詞綴種類（AFFIXES 的 id）
    eqBias: { feng: ['dmg', 'dmgp', 'acc'], jian: ['armor', 'hp'], ren: ['fatred', 'spd'], chen: ['cap'] },
    // 2.6 煞的異效詞綴（另列；煞 ≥4 多一條，穿著時每日侵蝕 +1）
    odd: {
      x_xixue: { name: '吸血', t: '命中時回復傷害的 {v}% 生命', r: [10, 20] },
      x_zhen: { name: '震懾', t: '命中時 {v}% 使敵失衡', r: [8, 15] },
    },
    // 2.5 自由打：主性決定胚型（鋒→刃、沉→鎚、堅→盾、韌→槍），基礎數值是該類凡樣的八成
    classes: { feng: { base: 'blade_short', name: '刃' }, chen: { base: 'hammer', name: '鎚' }, jian: { base: 'buckler', name: '盾' }, ren: { base: 'spear', name: '槍' } },
    rarePrefix: { jian: '鐵骨', feng: '寒鋒', ren: '柔鋼', chen: '重嶽', none: '百煉' },
    // ---- 2.5 圖樣：base＝對到的 BASES；outItem＝打出來是物品（礦鎬、捕獸夾）；minCount＝最少用料（不含硬木、獸筋）；items＝必要材料
    //      main／min：自由打時「剛好」滿足這張圖樣就悟出（主性、點數；良樣要比用凡品粗鐵多一截才悟得出）
    //      src：start 會打造就會；teach 在哪學（軍械坊）；learn: false＝不能悟出；guild 行會（之後）；pages 殘圖
    recipes: [],
    recipeGrades: { fan: { name: '凡樣', floor: 'white' }, liang: { name: '良樣', floor: 'white' }, mi: { name: '秘樣', floor: 'white' }, gu: { name: '古樣', floor: 'white' } },
    dex: { name: '兵譜', cat: '兵譜' },
    S: {
      mixed: '無名', unknown: '？', hint0: '這塊料像是能打成什麼，只是少了點什麼。',
      hint1: '這像是一張圖樣，只差在{part}。', hint2: '這像是「{name}」，只差在{part}：{detail}。',
      part: { main: '胚型不對', min: '料性還差一點', subs: '少了一種礦性', props: '少了一種礦性', lead: '淬火', method: '工法', jun: '少了主料', count: '料不夠', items: '少了必要的料' },
      learn: '你打出了門道：記下圖樣「{name}」！', blast: '', ruin: '火候沒拿捏好，鍛得不夠勻。',
      noLead: '還沒選淬火', noWater: '這裡取不到水', broken: '鍛爐壞了',
      noStation: '打造要到鐵鋪的鍛爐（石記鐵鋪、軍械坊）', needFire: '', shut: '鐵鋪打烊了，爐火也熄了',
      mixedLine: '一把無名兵器',
      emptyLine: '先點下面的圖樣（料夠會自動填），或不選圖樣自由打；選好淬火與工法再打',
      freeLine: '自由打：看主性決定胚型（鋒刃、沉鎚、堅盾、韌槍），做成八成的無名兵器',
      recTitle: '已會的圖樣（點一下選用並填料；不選＝自由打）', freeBtn: '自由打', freeTip: '不照圖樣：看主性決定胚型，做成八成的無名兵器',
      freeMin: '自由打至少要 2 件礦料', freeTag: '無名',
    },
    hooks: {},
  };
  const N = duan.N;
  // 用料（初值）＝max(2, round(基底價 ÷ 12)) 件礦料（2.5；跟 SPEC-FAC 3.3 一致）
  const need = (val) => Math.max(2, Math.round(val / 12));
  function pat(id, grade, base, main, extra, src, o) {
    const B = D.BASES[base] || null, I = !B ? D.ITEMS[base] || null : null, cnt = (o && o.minCount) || need(B ? B.val : (o && o.val) || 20);
    const items = (extra && Object.keys(extra).length) ? extra : null;
    const min = grade === 'fan' ? 3 : 2 * cnt + 4; // 良樣：主性要比凡品粗鐵多 4 點才悟得出（初值）
    const R = Object.assign({ id, grade, name: B ? B.name : I ? I.name : (o && o.name) || id, g: B ? B.g : I ? I.g : '?', main, min, minCount: cnt, items, lead: null, method: null,
      mats: Object.assign({ ore_fe: cnt }, extra || {}), use: {}, src }, B ? { base, ic: B.ic } : I ? { outItem: base, ic: I.ic || base } : {}, o || {});
    const st = B ? (B.dmg ? '傷 ' + B.dmg[0] + '–' + B.dmg[1] : '') + (B.armor ? '甲 ' + B.armor : '') + '・重 ' + B.wt : I ? I.desc.replace(/。.*$/, '') : (o && o.eff) || '';
    if (!R.eff) R.eff = st;
    return R;
  }
  const DY = { teach: { at: ['dy_smith'], cost: 12 } }; // 良樣：軍械坊教（初值 12 兩）；洪爐會匠徒之後再接
  duan.recipes = [
    // 凡樣：石記鐵鋪貨架上有的；會打造就會
    pat('p_blade_short', 'fan', 'blade_short', 'feng', null, { start: true }),
    pat('p_hammer', 'fan', 'hammer', 'chen', null, { start: true }),
    pat('p_spear', 'fan', 'spear', 'ren', { wood_hard: 1 }, { start: true }),
    pat('p_buckler', 'fan', 'buckler', 'jian', null, { start: true }),
    pat('p_pickaxe', 'fan', 'pickaxe', 'chen', null, { start: true }, { val: 12 }),
    pat('p_trap', 'fan', 'trap', 'feng', null, { start: true }, { val: 12, yield: 2 }),
    // 良樣：軍械坊；可悟出
    pat('p_saber', 'liang', 'saber', 'feng', null, Object.assign({ learn: true }, DY)),
    pat('p_bow', 'liang', 'bow', 'ren', { wood_hard: 1, sinew: 1 }, Object.assign({ learn: true }, DY)),
    pat('p_axe2h', 'liang', 'axe2h', 'chen', null, Object.assign({ learn: true }, DY)),
    pat('p_helm', 'liang', 'helm', 'jian', null, Object.assign({ learn: true }, DY)),
    pat('p_mail', 'liang', 'mail', 'jian', null, Object.assign({ learn: true }, DY)),
    pat('p_ironshield', 'liang', 'ironshield', 'jian', null, Object.assign({ learn: true }, DY)),
    pat('p_gauntlet', 'liang', 'gauntlet', 'jian', null, Object.assign({ learn: true }, DY)),
    pat('p_ironboots', 'liang', 'ironboots', 'jian', null, Object.assign({ learn: true }, DY)),
    // 秘樣：洪爐會爐匠；黑水、換骨樓（只放資料，這一包拿不到）
    pat('p_offblade', 'mi', 'offblade', 'feng', null, { learn: false, guild: 'honglu' }),
    pat('p_stove_bronze', 'mi', 'stove_bronze', 'ren', null, { learn: false, guild: 'honglu' }, { minCount: 6, val: 40 }),
    pat('p_jigu', 'mi', 'jigu', 'chen', null, { learn: false, black: 'huangu' }, { minCount: 4, eff: '換骨暗診收・一件 70 兩' }),
    pat('p_batch', 'mi', 'zhishi', 'jian', null, { learn: false, guild: 'honglu' }, { name: '制式刀槍（成批）', g: '批', minCount: 8, eff: '一次打一批（之後）' }),
    // 古樣：現在沒有的新基底，數值高於同類（殘圖；只放資料，不併進 BASES）
    pat('p_gu_huanshou', 'gu', 'gu_huanshou', 'feng', null, { pages: 3 }, { name: '環首刀', g: '環', minCount: 4, newBase: { name: '環首刀', slot: 'main', g: '環', ic: 'w_saber', wtype: 'dao', wt: 4, dmg: [8, 13], val: 60 }, eff: '傷 8–13・重 4' }),
    pat('p_gu_yulin', 'gu', 'gu_yulin', 'jian', null, { pages: 3 }, { name: '魚鱗甲', g: '鱗', minCount: 6, newBase: { name: '魚鱗甲', slot: 'chest', g: '鱗', ic: 'c_mail', ac: 'heavy', wt: 10, armor: 19, req: { ti: 12 }, val: 80 }, eff: '甲 19・重 10' }),
  ];
  duan.recipes.forEach((R) => { if (R.grade === 'mi' || R.grade === 'gu') R.ic = R.ic || 'w_blade'; if (R.base === 'blade_short' || R.base === 'buckler' || R.base === 'hammer' || R.base === 'spear') R.note = '石記鐵鋪架上的同款'; if (R.id === 'p_trap') R.eff = '一次兩個・追蹤時用'; if (R.id === 'p_pickaxe') R.eff = '挖礦疲累 −15%'; });

  // ================= 處理器 =================
  const r1 = (x) => Math.round(x * 10) / 10;
  // 超過基準的礦性（2.7：每件主料先扣堅 2；負的當 0）
  // 輔料（硬木、獸筋）是圖樣規定要放的，它們的性也當基準扣掉（長槍、獵弓的基準配方才會跟店售品相同）
  const STAT = ['jian', 'feng', 'ren', 'chen'];
  function baseOf(res) {
    const b = {}; STAT.forEach((k) => { b[k] = (N.base[k] || 0) * (res.core || 0); });
    Object.keys(N.baseAux).forEach((m) => { const n = (res.n && res.n[m]) || 0; Object.keys(N.baseAux[m]).forEach((k) => { b[k] += N.baseAux[m][k] * n; }); });
    return b;
  }
  function over(res) {
    const p = res.pts, o = {}, b = baseOf(res);
    STAT.forEach((k) => { o[k] = Math.max(0, (p[k] || 0) - b[k]); });
    return o;
  }
  // 強度（稀有度的基礎）：四種礦性加總 − 基準加總（淨值；用便宜料堆出一種性，扣掉沒達到的堅以後不一定有剩）
  function net(res) { const p = res.pts, b = baseOf(res); return STAT.reduce((a, k) => a + (p[k] || 0) - b[k], 0); }
  // 礦性 → 數值（2.2）
  function stats(B, ov) {
    const P = N.per, cap = N.cap, fu = B.wtype === 'fu', fx = {};
    let gain = 0, gn = 0;
    if (B.dmg) {
      const gl = Math.min(cap, ov.jian * P.jian + (fu ? ov.chen * P.chenDmg : 0)), gh = Math.min(cap, ov.feng * P.feng + (fu ? ov.chen * P.chenDmg : 0));
      const lim = (v, g) => Math.min(Math.round(v * (1 + g)), Math.floor(v * (1 + cap) + 1e-9)); // 四捨五入也不超過 +30%
      const lo = lim(B.dmg[0], gl), hi = Math.max(lo, lim(B.dmg[1], gh));
      if (lo !== B.dmg[0] || hi !== B.dmg[1]) fx.dmg = [lo, hi];
      gain += (gl + gh) / 2; gn++;
    }
    if (B.armor) {
      const ga = Math.min(cap, ov.jian * P.jian + ov.chen * P.chenArmor), a = Math.min(Math.round(B.armor * (1 + ga)), Math.floor(B.armor * (1 + cap) + 1e-9));
      if (a !== B.armor) fx.armor = a;
      gain += ga; gn++;
    }
    if (B.wt) {
      const m = Math.max(N.wtFloor, Math.min(1 + cap, 1 - ov.ren * P.ren + ov.chen * P.chenWt)), w = Math.max(r1(B.wt * N.wtFloor), r1(B.wt * m));
      if (w !== B.wt) fx.wt = w;
      if (m < 1) gain += (1 - m) / 2;
    }
    const g = gn ? gain / gn : gain;
    if (g > 0) { const v = Math.round(B.val * (1 + g * N.valGain)); if (v !== B.val) fx.val = v; }
    return fx;
  }
  // 詞綴：沿用現有裝備的 AFFIXES 與 newEq 的抽法（同一個池、同一個條數區間、區間直骰），但礦性偏移種類、靈讓數值偏高
  function affixes(B, grade, ov, ling, roll) {
    const [lo, hi] = D.RARITY[grade].affix, n = lo + Math.min(hi - lo, Math.floor(roll('affn') * (hi - lo + 1)));
    const pool = Object.keys(D.AFFIXES).filter((k) => !(k === 'dmg' && !B.dmg && B.slot !== 'ring' && B.slot !== 'amulet' && B.slot !== 'gloves'));
    const bias = {}; Object.keys(duan.eqBias).forEach((p) => { if (ov[p] > 0) duan.eqBias[p].forEach((a) => { bias[a] = true; }); });
    const out = [];
    for (let i = 0; i < n && pool.length; i++) {
      const w = pool.map((k) => (bias[k] ? N.biasW : 1)), tot = w.reduce((a, b) => a + b, 0);
      let u = roll('aff' + i) * tot, j = 0; for (; j < w.length - 1; j++) { u -= w[j]; if (u < 0) break; }
      const k = pool.splice(j, 1)[0], r = D.AFFIXES[k].r;
      const uv = 1 - Math.pow(1 - roll('affv' + i), 1 + ling * N.lingVal);
      out.push({ id: k, v: Math.min(r[1], r[0] + Math.floor(uv * (r[1] - r[0] + 1))) });
    }
    return out;
  }
  duan.hooks.tier = function (res) {
    const s = net(res);
    let t = duan.tiers[0].name; duan.tiers.forEach((x) => { if (s >= x.min) t = x.name; }); return t;
  };
  duan.hooks.output = function (ctx) {
    const { res, R, grade, roll, H, dbl } = ctx, gName = (q) => D.RARITY[q].name;
    if (R && R.outItem) { // 礦鎬、捕獸夾：物品
      const n = (R.yield || 1) * (dbl ? 2 : 1);
      return { items: [{ k: R.outItem, n }], name: D.ITEMS[R.outItem].name, tag: '' };
    }
    const ov = over(res), ling = res.pts.ling || 0;
    let base, B, cls = null;
    if (R) { base = R.base; B = D.BASES[base]; }
    else {
      cls = duan.classes[res.main] || duan.classes.feng; base = cls.base;
      const B0 = D.BASES[base];
      B = Object.assign({}, B0, { val: Math.round(B0.val * N.free) });
      if (B0.dmg) B.dmg = [Math.max(1, Math.round(B0.dmg[0] * N.free)), Math.max(1, Math.round(B0.dmg[1] * N.free))];
      if (B0.armor) B.armor = Math.max(1, Math.round(B0.armor * N.free));
    }
    const it = H.newEq(base, 'white'), eq = it.eq; // 先照店裡的凡品開一件（同一個 newEq），再把打出來的差別疊上去
    let fx = stats(B, ov);
    if (!R) fx = Object.assign({ val: B.val }, B.dmg ? { dmg: B.dmg } : {}, B.armor ? { armor: B.armor } : {}, fx);
    if (Object.keys(fx).length) eq.fx = fx;
    if (!R) eq.name = '無名' + cls.name;
    if (grade !== 'white') {
      eq.rarity = grade;
      eq.affixes = affixes(Object.assign({}, D.BASES[base], fx), grade, ov, ling, roll);
      if (grade === 'rare') { const top = ['jian', 'feng', 'ren', 'chen'].filter((k) => ov[k] > 0).sort((a, b) => ov[b] - ov[a])[0]; eq.name = duan.rarePrefix[top || 'none'] + eq.name; }
    }
    if ((res.pts.sha || 0) >= N.oddAt) {
      const ids = Object.keys(duan.odd), id = ids[Math.min(ids.length - 1, Math.floor(roll('odd') * ids.length))], r = duan.odd[id].r;
      eq.odd = { id, v: Math.min(r[1], r[0] + Math.floor(roll('oddv') * (r[1] - r[0] + 1))) }; eq.sha = 1;
    }
    const pts = {}; Object.keys(ov).forEach((k) => { if (ov[k] > 0) pts[k] = Math.round(ov[k] * 10) / 10; });
    if (ling > 0) pts.ling = ling; if (res.pts.sha > 0) pts.sha = res.pts.sha;
    if (eq.fx || eq.odd || grade !== 'white' || !R) eq.forged = { pts, rid: R ? R.id : null };
    const items = [it];
    if (dbl) items.push(H.newEq(base, 'white'));
    const tag = [grade !== 'white' ? gName(grade) : '', eq.affixes.map((a) => D.AFFIXES[a.id].t.replace('{v}', a.v)).join('、'), eq.odd ? duan.odd[eq.odd.id].name : ''].filter(Boolean).join('・');
    return { items, name: eq.name, side: eq.sha ? 1 : 0, tag };
  };
  duan.over = over; duan.stats = stats; duan.net = net; // 列舉腳本、測試用

  // ---- 併進共用資料 ----
  Object.keys(PRICES).forEach((t) => Object.keys(PRICES[t]).forEach((k) => { if (D.PRICES[t] && D.PRICES[t][k] === undefined) D.PRICES[t][k] = PRICES[t][k]; }));
  Object.keys(ITEM_CLASS).forEach((k) => { if (!D.ITEM_CLASS[k]) D.ITEM_CLASS[k] = ITEM_CLASS[k]; });
  SPAWNS.forEach((sp) => C.SPAWNS.push(sp));
  Object.keys(SPAWN_POS).forEach((id) => { C.SPAWN_POS[id] = (C.SPAWN_POS[id] || []).concat(SPAWN_POS[id]); });
  C.FORGE_SKIN = SKIN_DROPS;
  if (!D.PROFS.find((p) => p.id === PROF.id)) D.PROFS.push(PROF);
  C.FORGE_N = { hardwoodP: 0.15, pickaxeFat: 0.85 }; // 撿柴（林地）撿到硬木的機率、礦鎬讓挖礦疲累 ×0.85（初值）
  C.SKILLS.duan = duan;
})();
