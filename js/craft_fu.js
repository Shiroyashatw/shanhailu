/* 《山海錄》DEV-MAGIC-c 製符：合成引擎的第五份技能表 SKILLS.fu（依據 docs/specs/SPEC-MAGIC.md v0.2 第 6.1、8.3、8.4、9.1–9.3 節；Q3 甲、Q7 甲）
 * 引擎（js/craft.js）不改：成品怎麼產生掛在 hooks.output（照 js/craft_forge.js、js/craft_leather.js 的做法）。
 * 成品是符紙：帶作者名與強度（m.use = { spell, tier, by }）；用法在 js/magic.js（useFu：戰鬥中當道具、瞬發、不耗氣、誰都能用）。
 * 熟練度「製符」zhifu 放「百工」（Q3）：10 起可以臨摹（拿著一張符、不會它的符譜時，戰外點它＝臨摹學會）；25 一爐多 1 張；50 強度 +1 檔（不超過極）。
 * 和規格不同的地方（見回報）：
 *   - 規格的符筆匣 2 格、符案 3 格放不下三張圖譜的建議配方（3–4 種材料），改成符筆匣 3 格、符案 4 格；歸途符只能在符案畫。
 *   - 黃紙、墨、朱砂、符筆匣、定魄符、護身符全放窯神廟（啞伯）一處賣：不動天星分號、市集的貨架（e2e-devroute 每家店每列買一次的掃描不位移）；
 *     窯神廟不收東西，所以「同店買進賣回」掃不到它，跨店的轉賣看 tools/audit_econ.js 第 2 部分。朱砂的新採集點（赤石廢礦）先不做。
 *   - 工法只做「描」；「刻」（刻在骨上、品級往上）先不做：符紙沒有稀有度（tierGrade 全凡品），強度只看主性點數。
 *   - 驅獸符（第二批）不放圖譜。義莊不收購歸途符（窯外墳場沒有店）。
 */
'use strict';

(function () {
  const C = window.SHL_CRAFT_DATA, D = window.SHL_DATA;

  // ================= 新物品（圖示借現有的） =================
  const ITEMS = {
    huangzhi: { name: '黃紙', g: '紙', ic: 'gu_page', wt: 0, stack: 20, type: 'mat', desc: '畫符用的黃紙（符性：護）。' },
    zhusha: { name: '朱砂', g: '砂', ic: 'ore_cu', wt: 0, stack: 10, type: 'mat', desc: '研粉調墨畫符（符性：鎮、明）。' },
    ink: { name: '墨', g: '墨', ic: 'veg_oil', wt: 0, stack: 10, type: 'goods', desc: '畫符用的墨，不加符性。' },
    fubi: { name: '符筆匣', g: '筆', ic: 'ui_codex', wt: 2, stack: 1, type: 'tool', desc: '帶在身上，野外也能畫符（3 格）。' },
    fu_dingpo: { name: '定魄符', g: '定', ic: 'st_stagger', wt: 0, stack: 5, type: 'use', use: { spell: 'dingpo', tier: '中' }, desc: '戰鬥中用：敵人失衡，打斷蓄力與吟唱。' },
    fu_hushen: { name: '護身符', g: '護', ic: 'st_guard', wt: 0, stack: 5, type: 'use', use: { spell: 'hushen', tier: '中' }, desc: '戰鬥中用：擋 16 點傷害，3 息。' },
    fu_fei: { name: '廢符', g: '廢', ic: 'dregs', wt: 0, stack: 10, type: 'goods', desc: '畫壞的符，沒有用。' },
  };
  // 收購（鎮上的行情；店價是窯神廟的貨架）：符紙半價收，朱砂、符筆匣也收；黃紙、墨、廢符不收
  const PRICES = {
    huiyao: { fu_dingpo: 6, fu_hushen: 6, zhusha: 3, fubi: 12 },
    duyin: { fu_dingpo: 6, fu_hushen: 6, zhusha: 3, fubi: 12 },
  };
  const SHOP = [['fu_dingpo', 12, 2], ['fu_hushen', 12, 2], ['huangzhi', 1, 10], ['ink', 1, 10], ['zhusha', 6, 4], ['fubi', 25, 1]];
  const PROF = { id: 'zhifu', grp: 'gong', attr: 'wu', name: '製符', how: '畫符、臨摹', perks: { 10: '可以臨摹', 25: '一爐多 1 張', 50: '自己畫的符強度 +1 檔' } };

  // ================= 技能資料表：製符 =================
  const fu = {
    id: 'fu', name: '製符', prof: 'zhifu', station: '符案', verb: '畫', dexName: '符譜', propWord: '符性', leadWord: '墨', methodWord: '筆法',
    overlay: 'fu', dropKey: 'craft.fu', recCols: 3, maxGrade: 'white', noTaste: true, noTeach: true, defaultMethod: 'miao',
    noJournal: true, dexAt: '在「人物」頁', // 記事分頁列已滿：符譜放人物頁的「術」一欄（js/magic.js charHtml），之後合進 SPEC-GUIDE 的「圖譜」頁
    props: {
      gui: { name: '歸', c: '歸', solo: '歸', col: ['#1c2430', '#2e3c52', '#4a6488', '#7a98bc', '#c4d4ea'] },
      hu: { name: '護', c: '護', solo: '護', col: ['#3a2a10', '#6a4c18', '#a87a28', '#d8a848', '#f4dca0'] },
      zhen: { name: '鎮', c: '鎮', solo: '鎮', col: ['#3a1210', '#6e2018', '#b5382c', '#dc6350', '#f4b0a0'] },
      ming: { name: '明', c: '明', solo: '明', col: ['#3a3410', '#6a5e18', '#b0a030', '#e0d060', '#fbf0b0'] },
      qu: { name: '驅', c: '驅', solo: '驅', col: ['#1c3018', '#2e5228', '#4a8840', '#7abc6a', '#c4eab0'] },
      sha: { name: '煞', c: '煞', solo: '煞', col: ['#1a0c14', '#3a1428', '#6a2448', '#a04878', '#d890b8'] },
    },
    order: ['gui', 'hu', 'zhen', 'ming', 'qu', 'sha'], // 同點時排前面的當主性（歸途符的歸 6、鎮 6 → 歸）
    mixCol: ['#1c1a16', '#3a3630', '#6a6458', '#9c958a', '#d8cfbd'],
    oppose: [['ming', 'sha'], ['hu', 'sha']],
    volatile: null, boostProp: null, boostPer: 0, upProp: null,
    effectless: [], alwaysLearn: [],
    mainMin: 3, subMin: 2, subMax: 2,
    tiers: [{ min: 0, name: '弱' }, { min: 5, name: '中' }, { min: 8, name: '強' }, { min: 11, name: '極' }], // 看主性點數（照圖譜的建議配方＝中）
    mats: {
      huangzhi: [['hu', 1]],
      zhusha: [['zhen', 2], ['ming', 1]],
      leaf_qx: [['ming', 1]],
      bone_dust: [['gui', 2], ['zhen', 1]],
      ye_vine: [['zhen', 1], ['gui', 1]],
      snake_skin: [['hu', 2]],
      blood_moss: [['qu', 1], ['sha', 1]],
      beast_blood: [['qu', 2], ['sha', 1]],
      mist_orchid: [['ming', 2], ['gui', 1]],
      bone_relic: [['gui', 2], ['ming', 2], ['sha', 1]],
    },
    legendExtra: null,
    leads: {
      mo: { name: '墨', item: 'ink', desc: '不加符性' },
      xuemo: { name: '血墨', item: 'beast_blood', add: { qu: 1, sha: 1 }, desc: '驅 +1、煞 +1' },
    },
    leadOrder: ['mo', 'xuemo'],
    forms: { fu: { name: '符', item: 'fu_fei', mode: 'fu', mult: 1, combat: true, how: '' } },
    modeText: { fu: '戰鬥中用' }, fxText: { tier: '強度 {v}', by: '{v} 畫' },
    hitProps: [],
    methods: { miao: { name: '描', form: 'fu', hours: 0.5, fat: 1, boost: {}, note: '半小時' } },
    methodOrder: ['miao'],
    effects: {}, hitCap: {}, hitTurns: {},
    N: {
      free: 0.8, freePrice: 0.8, mixed: 0.3, sideAt: 99, freeMin: 0,
      ruinBase: 4, ruinPer: 0.05, ruinLv: 0.003, ruinMul: 0.7,
      upRareMat: 0, upLing: 0, blastHp: 0, repairPack: 0, repairBld: 0,
      hours: 0.5, fat: 1, xp: { brew: 8, learn: 20, taste: 0, blast: 0 }, hintLv: [10, 30], jianCount: 99, teachCost: 2, taste: {}, priceCoef: {}, perks: {},
      copyLv: 10, copyH: 0.5, moreLv: 25, upLv: 50,
    },
    tierGrade: { 弱: { white: 1 }, 中: { white: 1 }, 強: { white: 1 }, 極: { white: 1 } },
    gradeFx: { white: 1 }, gradeAffix: { white: 0 },
    // 器具：窯神廟的符案（借用 2 兩，24 小時都開）、隨身的符筆匣（野外）
    stations: [
      { id: 'fuan', bld: 'shrine', bids: ['hy_shrine'], name: '符案', grade: 'white', slots: 4, cap: 8, mut: 0, fee: 2 },
      { id: 'fubi', item: 'fubi', name: '符筆匣', grade: 'white', slots: 3, cap: 6, mut: 0 },
    ],
    maxSlots: 4,
    affixes: {}, affixN: {}, unique: {},
    recipeGrades: { fan: { name: '凡譜', floor: 'white' } },
    dex: { name: '符譜', cat: '符譜' },
    // 圖譜：spell＝畫出來的符；n＝一爐幾張；src.teach＝窯神廟（啞伯）教；src.yz＝義莊窯邊廬教（js/magic.js 的按鈕）
    recipes: [
      { id: 'r_dingpo', grade: 'fan', name: '定魄符', g: '定', out: 'fu_dingpo', spell: 'dingpo', n: 2, main: 'zhen', min: 5, subs: ['ming'], lead: ['mo', 'xuemo'], method: null,
        mats: { huangzhi: 1, zhusha: 2, ye_vine: 1 }, use: {}, eff: '一爐 2 張・敵人失衡、打斷蓄力與吟唱', src: { learn: true, teach: { at: ['hy_shrine'], cost: 15 } } },
      { id: 'r_hushen', grade: 'fan', name: '護身符', g: '護', out: 'fu_hushen', spell: 'hushen', n: 2, main: 'hu', min: 5, subs: ['zhen'], lead: ['mo', 'xuemo'], method: null,
        mats: { huangzhi: 1, snake_skin: 2, zhusha: 1 }, use: {}, eff: '一爐 2 張・擋傷害（弱 10／中 16／強 24／極 32），3 息', src: { learn: true, teach: { at: ['hy_shrine'], cost: 15 } } },
      { id: 'r_guitu', grade: 'fan', name: '歸途符', g: '歸', out: 'scroll_back', spell: 'guitu', n: 1, main: 'gui', min: 6, subs: ['zhen'], lead: ['mo', 'xuemo'], method: null,
        mats: { huangzhi: 1, bone_dust: 2, ye_vine: 2, zhusha: 1 }, use: {}, eff: '一爐 1 張・在地城裡念 2 步回到地面', src: { learn: true, yz: 40 } },
    ],
    S: {
      mixed: '廢', unknown: '？', hint0: '筆意像是哪一道符，只是少了點什麼。', hint1: '這像是一道符，只差在{part}。', hint2: '這像是「{name}」，只差在{part}：{detail}。',
      part: { main: '主性不對', min: '主性還差一點', subs: '少了一種符性', props: '少了一種符性', lead: '墨', method: '筆法', jun: '少了主料', count: '料不夠', items: '少了必要的料' },
      learn: '你畫出了門道：記下符譜「{name}」！', blast: '', ruin: '筆下一抖，符性散了一些。',
      noLead: '還沒選墨', noWater: '', broken: '符案壞了',
      noStation: '製符要到灰窯鎮窯神廟的符案，或帶著符筆匣到野外', needFire: '', shut: '窯神廟關了',
      mixedLine: '一張廢符', emptyLine: '點下面的符譜（料夠會自動填），或點材料放進去；選好墨再畫',
      freeLine: '自由畫：對不上符譜就是一張廢符', freeTag: '廢符',
    },
    hooks: {},
  };
  const TI = ['弱', '中', '強', '極'];
  // 成品：照圖譜＝符紙（帶強度與作者名）；對不上圖譜＝廢符
  fu.hooks.output = function (ctx) {
    const { res, R, H } = ctx;
    if (!R) return { items: [{ k: 'fu_fei', n: 1 }], name: '廢符', side: 0, tag: '' };
    const lv = H.profLv('zhifu'), N = fu.N;
    let tier = res.tier || '弱'; if (lv >= N.upLv) tier = TI[Math.min(TI.length - 1, TI.indexOf(tier) + 1)];
    const G = window.SHL, by = G && G._k ? G._k.fullName() : '', I = D.ITEMS[R.out];
    const m = { sk: 'fu', name: R.name, rid: R.id, named: true, grade: 'white', form: 'fu', mode: 'fu', main: R.main, subs: [], tier, pts: {},
      use: { spell: R.spell, tier, by }, hit: {}, aff: [], uq: null, side: 0, spike: false, val: 0, ic: I.ic || R.out, g: I.g, id: R.id + '.' + tier + '.' + by };
    const n = (R.n || 1) + (lv >= N.moreLv ? 1 : 0);
    return { items: [{ k: R.out, n, m }], name: R.name, side: 0, tag: tier + '・' + by + ' 畫' };
  };

  // ---- 併進共用資料 ----
  Object.keys(ITEMS).forEach((k) => { if (!C.ITEMS[k]) C.ITEMS[k] = ITEMS[k]; if (!D.ITEMS[k]) D.ITEMS[k] = ITEMS[k]; });
  Object.keys(PRICES).forEach((t) => Object.keys(PRICES[t]).forEach((k) => { if (D.PRICES[t] && D.PRICES[t][k] === undefined) D.PRICES[t][k] = PRICES[t][k]; }));
  if (!D.PROFS.find((p) => p.id === PROF.id)) D.PROFS.push(PROF);
  if (D.BUILDINGS.hy_shrine && !D.BUILDINGS.hy_shrine.stock) D.BUILDINGS.hy_shrine.stock = SHOP; // 窯神廟（啞伯）：不收東西，只賣
  C.SKILLS.fu = fu;
})();
