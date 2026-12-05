/* 《山海錄》生活系統資料表：皮件（DEV-HUNT；依據 docs/specs/SPEC-CRAFT-2.md 第 3 節「比照打造」、SPEC-FAC.md 4.2）
 * 同一套合成引擎（js/craft.js）多一份技能表 SKILLS.pi；成品是裝備，所以成品怎麼產生掛在 hooks.output（照 js/craft_forge.js 的做法）。
 * 皮匠行的階級限制、硝皮、老師傅的良品保證在 js/route_leather.js（只用資料表的 hooks.station／hooks.output 接）。
 * 數字是手算初值，比照打造的量級：一件皮件用 max(1, round(基底價 ÷ 30)) 件皮料（一張熟皮＝三張獸皮，所以比打造的 ÷12 少）。
 * 和 SPEC-CRAFT-2 第 3 節不同的地方（見回報）：
 *   - 生的獸皮不能直接上皮架：要先硝成熟皮（SPEC-FAC 4.2），不然硝皮沒有用處；材料表的「獸皮 厚1 柔1」改成「熟皮 厚2」（同燻皮，基準配方才會與店售品相同）。
 *   - 樹皮、獸腦不做撿柴、剝皮的副產（會動到既有的擲骰序列），先由皮匠鋪、獵棚賣。
 *   - 「輕」沒有材料帶，只留在表裡（之後的材料用）；不做自由做（皮件一定要先選版型）。
 * 新基底皮手套、裘衣標 noLoot：不進地城掉寶池（不改既有掉寶的抽法）。
 */
'use strict';

(function () {
  const C = window.SHL_CRAFT_DATA, D = window.SHL_DATA;

  // ================= 新物品與新基底 =================
  const ITEMS = {
    leather_t: { name: '熟皮', g: '革', ic: 'hide', wt: 2, stack: 5, type: 'mat', desc: '硝過的皮，軟而不爛。皮匠鋪的皮架上才用得到。' },
    beast_hide: { name: '異獸皮', g: '鬣', ic: 'hide_fine', wt: 3, stack: 5, type: 'mat', grade: 'blue', desc: '異獸身上剝下來的厚皮，帶著一股熱氣。' },
    bark: { name: '樹皮', g: '樹', ic: 'wood', wt: 1, stack: 10, type: 'goods', desc: '鞣料：皮更厚（厚 +1）。皮匠鋪有賣。' },
    beast_brain: { name: '獸腦', g: '腦', wt: 1, stack: 5, type: 'goods', desc: '鞣料：皮更柔（柔 +2）。獵棚有賣。' },
  };
  const BASES = {
    gloves_lt: { name: '皮手套', slot: 'gloves', g: '手', ic: 'g_cloth', ac: 'light', wt: 1, armor: 3, val: 14, noLoot: true },
    qiu: { name: '裘衣', slot: 'chest', g: '裘', ic: 'c_leather', ac: 'light', wt: 5, armor: 7, warm: 2, val: 60, noLoot: true }, // 暖 2＝禦寒點數 2（上限 4，SPEC-TIME）
  };
  const PRICES = { // 初值：熟皮賣不過三張獸皮（硝皮不是拿來賣的）
    huiyao: { leather_t: 14, beast_hide: 30, bark: 1, beast_brain: 2 },
    duyin: { leather_t: 10, beast_hide: 24, bark: 1, beast_brain: 2 },
  };
  const ITEM_CLASS = { leather_t: 'beast', beast_hide: 'beast', beast_brain: 'beast' };
  const PROF = { id: 'zhipi', grp: 'gong', attr: 'wu', name: '製皮', how: '做皮件', perks: {} };

  // ================= 技能資料表：皮件 =================
  const pi = {
    id: 'pi', name: '皮件', prof: 'zhipi', station: '皮架', verb: '做', dexName: '皮譜', propWord: '皮性', leadWord: '鞣料', methodWord: '工法',
    overlay: 'leather', dropKey: 'craft.pi', pickRecipe: true, recCols: 4, maxGrade: 'rare', noTaste: true, noTeach: true, defaultMethod: 'shu',
    auxMats: ['sinew'], // 獸筋不算皮料件數（柔 1 是多出來的）
    props: {
      hou: { name: '厚', c: '厚', solo: '厚', col: ['#2b1d12', '#4d3420', '#7a5232', '#a87a4e', '#d8b48a'] },
      rou: { name: '柔', c: '柔', solo: '柔', col: ['#3a2a1a', '#5f4630', '#8f6e4c', '#bd9c74', '#ecd8b8'] },
      qing: { name: '輕', c: '輕', solo: '輕', col: ['#2a3428', '#43553e', '#6a8660', '#9cb890', '#d8ecd0'] },
      nuan: { name: '暖', c: '暖', solo: '暖', col: ['#5a2a0c', '#8a4414', '#e07a2a', '#f4a552', '#fbe0b0'] },
    },
    order: ['hou', 'rou', 'qing', 'nuan'],
    mixCol: ['#1c1a16', '#3a3630', '#6a6458', '#9c958a', '#d8cfbd'],
    oppose: [],
    volatile: null, boostProp: null, boostPer: 0, upProp: null,
    effectless: [], alwaysLearn: ['hou', 'rou', 'qing', 'nuan'],
    mainMin: 2, subMin: 2, subMax: 2,
    tiers: [{ min: 0, name: '弱' }, { min: 4, name: '中' }, { min: 8, name: '強' }, { min: 12, name: '極' }], // 看超過基準的點數（同打造）
    mats: {
      leather_t: [['hou', 2]],                    // 熟皮（硝皮做的；灰窯鎮這一頭）＝燻皮（渡陰關買的）
      smoked: [['hou', 2]],                       // 燻皮（現有物品，渡陰關賣）
      hide_fine: [['hou', 2], ['rou', 2]],        // 完整獸皮：不用硝
      beast_hide: [['hou', 3], ['nuan', 2]],
      sinew: [['rou', 1]],
    },
    legendExtra: ['hou', 1],
    leads: {
      salt: { name: '鹽', item: 'salt', desc: '標準' },
      bark: { name: '樹皮', item: 'bark', add: { hou: 1 }, desc: '厚 +1' },
      beast_brain: { name: '獸腦', item: 'beast_brain', add: { rou: 2 }, desc: '柔 +2' },
    },
    leadOrder: ['salt', 'bark', 'beast_brain'],
    forms: { pijian: { name: '皮件', item: null, mode: 'equip', mult: 1, combat: false, how: '' } },
    hitProps: [],
    methods: {
      sheng: { name: '生鞣', form: 'pijian', all: 0.75, hours: 1, fat: 3, maxGrade: 'white', boost: {}, note: '1 小時；各皮性 −25%；不會出良品以上' },
      shu: { name: '熟鞣', form: 'pijian', hours: 1, fat: 3, delay: 1, boost: {}, note: '1 小時；放在皮架上，隔日才能取；標準' },
    },
    methodOrder: ['sheng', 'shu'],
    effects: {}, hitCap: {}, hitTurns: {},
    N: {
      free: 0.8, freePrice: 0.8, mixed: 0.3, sideAt: 99, freeMin: 99, // 不做自由做
      ruinBase: 6, ruinPer: 0.05, ruinLv: 0.003, ruinMul: 0.7,
      upRareMat: 0.08, upLing: 0,
      blastHp: 0, repairPack: 0, repairBld: 0,
      hours: 1, fat: 3, xp: { brew: 8, learn: 20, taste: 0, blast: 0 }, hintLv: [15, 40], jianCount: 99, teachCost: 2, taste: {}, priceCoef: {}, perks: {},
      per: { hou: 0.04, rou: 0.05 }, cap: 0.3, wtFloor: 0.5, // 初值同打造：厚 1 點護甲 +4%；柔 1 點重量 −5%；上限 +30%，重量下限一半
      base: { hou: 2 },  // 每件皮料先扣掉熟皮（燻皮）的厚 2：基準配方的加成是零，成品與店售品相同
      warmPer: 2, warmMax: 2, // 暖 2 點＝禦寒 1，最多 2
      valGain: 0.5, biasW: 3,
    },
    tierGrade: { 弱: { white: 1 }, 中: { white: 0.6, blue: 0.4 }, 強: { blue: 1 }, 極: { rare: 1 } },
    gradeFx: { white: 1, blue: 1, rare: 1, legend: 1 },
    gradeAffix: { white: 0, blue: 0, rare: 0, legend: 0 },
    // 器具：皮匠鋪的皮架（良品 4 格；野外不能做）；費用初值比照爐火費 3 兩（老師傅免）
    stations: [{ id: 'rack', bld: 'leather', bids: ['hy_leather'], name: '皮架', grade: 'blue', slots: 4, cap: 8, mut: 0, fee: 3 }],
    maxSlots: 4,
    affixes: {}, affixN: {}, unique: {},
    eqBias: { hou: ['armor', 'hp'], rou: ['fatred', 'cap'], qing: ['spd'], nuan: ['hp', 'bleedres'] },
    recipes: [],
    recipeGrades: { fan: { name: '凡樣', floor: 'white' }, liang: { name: '良樣', floor: 'white' }, mi: { name: '秘樣', floor: 'white' } },
    dex: { name: '皮譜', cat: '皮譜' },
    S: {
      mixed: '無名', unknown: '？', hint0: '', hint1: '', hint2: '',
      part: { main: '版型不對', min: '料性還差一點', subs: '少了一種皮性', props: '少了一種皮性', lead: '鞣料', method: '工法', jun: '少了主料', count: '皮料不夠', items: '少了必要的料' },
      learn: '你摸出了門道：記下版型「{name}」！', blast: '', ruin: '鞣得不夠勻，皮性打了折。',
      noLead: '還沒選鞣料', noWater: '', broken: '皮架壞了',
      noStation: '皮件要到灰窯鎮皮匠鋪的皮架', needFire: '', shut: '皮匠鋪打烊了',
      mixedLine: '一件無名皮件', emptyLine: '先點下面的版型（料夠會自動填），選好鞣料與工法再做',
      freeLine: '皮件要先選版型', recTitle: '已會的版型（點一下選用並填料）', freeBtn: '不選版型', freeTip: '皮件一定要照版型做', freeMin: '皮件要先選版型',
      delayLine: '鞣上了', delayWait: '鞣著', patWord: '版型',
    },
    hooks: {},
  };
  const N = pi.N;
  // 版型：base＝對到的 BASES；minCount＝皮料件數（不含獸筋）；src.guild＝皮匠行升階時教（js/route_leather.js 的好處表）
  const need = (val) => Math.max(1, Math.round(val / 30));
  function pat(id, grade, base, o) {
    const B = Object.assign({}, D.BASES[base] || {}, BASES[base] || {}), cnt = need(B.val);
    return Object.assign({ id, grade, base, name: B.name, g: B.g, ic: B.ic, main: 'hou', min: 2, minCount: cnt, items: null, lead: null, method: null,
      mats: { leather_t: cnt }, use: {}, src: { learn: false, guild: 'pijiang' },
      eff: (B.armor ? '甲 ' + B.armor : B.bag ? B.bag + ' 格' : B.cap ? '負重 +' + B.cap : '') + (B.warm ? '・禦寒 ' + B.warm : '') + '・重 ' + B.wt }, o || {});
  }
  pi.recipes = [
    // 凡樣（皮匠）：皮甲、行旅靴、皮腰帶、粗布小包
    pat('v_leather', 'fan', 'leather'), pat('v_boots', 'fan', 'boots'), pat('v_belt', 'fan', 'belt'), pat('v_bag_cloth', 'fan', 'bag_cloth'),
    // 良樣：寬腰帶、皮手套（皮匠）；行旅皮囊（老師傅，SPEC-FAC 4.2「可做行囊」）
    pat('v_belt_wide', 'liang', 'belt_wide'), pat('v_gloves', 'liang', 'gloves_lt'), pat('v_bag_travel', 'liang', 'bag_travel'),
    // 秘樣：商旅背簍、裘衣（老師傅；裘衣要異獸皮）
    pat('v_bag_trade', 'mi', 'bag_trade'), pat('v_qiu', 'mi', 'qiu', { items: { beast_hide: 1 }, mats: { leather_t: 1, beast_hide: 1 } }),
  ];

  // ================= 處理器 =================
  const r1 = (x) => Math.round(x * 10) / 10;
  // 超過基準的皮性：每件皮料先扣厚 2（負的當 0）
  function over(res) { const p = res.pts; return { hou: Math.max(0, (p.hou || 0) - N.base.hou * (res.core || 0)), rou: p.rou || 0, qing: p.qing || 0, nuan: p.nuan || 0 }; }
  function net(res) { const p = res.pts; return (p.hou || 0) - N.base.hou * (res.core || 0) + (p.rou || 0) + (p.qing || 0) + (p.nuan || 0); }
  function stats(B, ov) {
    const fx = {}; let gain = 0, gn = 0;
    if (B.armor) { const g = Math.min(N.cap, ov.hou * N.per.hou), a = Math.min(Math.round(B.armor * (1 + g)), Math.floor(B.armor * (1 + N.cap) + 1e-9)); if (a !== B.armor) fx.armor = a; gain += g; gn++; }
    if (B.wt) { const m = Math.max(N.wtFloor, 1 - ov.rou * N.per.rou), w = Math.max(r1(B.wt * N.wtFloor), r1(B.wt * m)); if (w !== B.wt) fx.wt = w; if (m < 1) gain += (1 - m) / 2; }
    const wm = Math.min(N.warmMax, (B.warm || 0) + Math.floor(ov.nuan / N.warmPer)); if (wm !== (B.warm || 0)) fx.warm = wm;
    const g = gn ? gain / gn : gain;
    if (g > 0) { const v = Math.round(B.val * (1 + g * N.valGain)); if (v !== B.val) fx.val = v; }
    return fx;
  }
  // 詞綴：沿用裝備的 AFFIXES 與條數區間；皮性偏移種類（背包不帶詞綴，照現有）
  function affixes(B, grade, ov, roll) {
    if (B.slot === 'bag') return [];
    const [lo, hi] = D.RARITY[grade].affix, n = lo + Math.min(hi - lo, Math.floor(roll('affn') * (hi - lo + 1)));
    const pool = Object.keys(D.AFFIXES).filter((k) => !(k === 'dmg' && B.slot !== 'gloves'));
    const bias = {}; Object.keys(pi.eqBias).forEach((p) => { if (ov[p] > 0) pi.eqBias[p].forEach((a) => { bias[a] = true; }); });
    const out = [];
    for (let i = 0; i < n && pool.length; i++) {
      const w = pool.map((k) => (bias[k] ? N.biasW : 1)), tot = w.reduce((a, b) => a + b, 0);
      let u = roll('aff' + i) * tot, j = 0; for (; j < w.length - 1; j++) { u -= w[j]; if (u < 0) break; }
      const k = pool.splice(j, 1)[0], r = D.AFFIXES[k].r;
      out.push({ id: k, v: Math.min(r[1], r[0] + Math.floor(roll('affv' + i) * (r[1] - r[0] + 1))) });
    }
    return out;
  }
  pi.hooks.tier = function (res) { const s = net(res); let t = pi.tiers[0].name; pi.tiers.forEach((x) => { if (s >= x.min) t = x.name; }); return t; };
  pi.hooks.output = function (ctx) {
    const { res, R, grade, roll, H } = ctx;
    const base = R.base, B = D.BASES[base], ov = over(res);
    const it = H.newEq(base, 'white'), eq = it.eq; // 先照店裡的凡品開一件，再把皮性的差別疊上去
    const fx = stats(B, ov); if (Object.keys(fx).length) eq.fx = fx;
    if (grade !== 'white') {
      eq.rarity = grade;
      eq.affixes = affixes(Object.assign({}, B, fx), grade, ov, roll);
      if (grade === 'rare') eq.name = (ov.nuan > 0 ? '暖' : ov.rou > ov.hou ? '柔' : '厚') + '韌' + eq.name;
    }
    const pts = {}; Object.keys(ov).forEach((k) => { if (ov[k] > 0) pts[k] = Math.round(ov[k] * 10) / 10; });
    if (eq.fx || grade !== 'white') eq.forged = { pts, rid: R.id, sk: 'pi' };
    const tag = [grade !== 'white' ? D.RARITY[grade].name : '', eq.affixes.map((a) => D.AFFIXES[a.id].t.replace('{v}', a.v)).join('、')].filter(Boolean).join('・');
    return { items: [it], name: eq.name, side: 0, tag };
  };
  pi.over = over; pi.stats = stats; pi.net = net;

  // ---- 併進共用資料 ----
  Object.keys(ITEMS).forEach((k) => { if (!C.ITEMS[k]) C.ITEMS[k] = ITEMS[k]; if (!D.ITEMS[k]) D.ITEMS[k] = ITEMS[k]; });
  Object.keys(BASES).forEach((k) => { if (!D.BASES[k]) D.BASES[k] = BASES[k]; });
  Object.keys(PRICES).forEach((t) => Object.keys(PRICES[t]).forEach((k) => { if (D.PRICES[t] && D.PRICES[t][k] === undefined) D.PRICES[t][k] = PRICES[t][k]; }));
  Object.keys(ITEM_CLASS).forEach((k) => { if (!D.ITEM_CLASS[k]) D.ITEM_CLASS[k] = ITEM_CLASS[k]; });
  if (!D.PROFS.find((p) => p.id === PROF.id)) D.PROFS.push(PROF);
  if (D.BUILDINGS.hy_leather) D.BUILDINGS.hy_leather.stock = D.BUILDINGS.hy_leather.stock.concat([['bark', 2, 8]]); // 鞣料：樹皮
  // layout80（ask-dev-gather.txt 收購定版）：皮匠也收樹皮（基準 1，專門店 ×1.15 取整仍 1）；賣出頁寫「這家收獸類與樹皮」
  if (!D.ITEM_CLASS.bark) D.ITEM_CLASS.bark = 'bark';
  if (D.BUILDINGS.hy_leather) Object.assign(D.BUILDINGS.hy_leather, { buys: D.BUILDINGS.hy_leather.buys.concat(['bark']), buyText: '這家收獸類與樹皮' });
  C.SKILLS.pi = pi;
})();
