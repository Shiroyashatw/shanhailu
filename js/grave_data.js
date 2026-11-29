/* 《山海錄》盜墓第一批（DEV-GRAVE；依據 docs/specs/SPEC-GRAVE.md，第 16 節 Q-G1～Q-G8 照★甲）— 資料
 * 常數 D.GRAVE、字串 D.GRAVE_STR；另外在載入時補進：
 *   D.ITEMS：鐵鏟、古物三級（＋快撬損壞的「殘」三級）；D.PRICES 兩套行情；石記鐵鋪、軍械坊上架鐵鏟
 *   D.SITES：窯外墳場 YK-02（亂葬古窯的子場景）、沼地渡口 FZ-08（腐骨沼的子場景，收贓渠道）；都不接地圖邊
 *   D.LAW：tomb 記號解封、墳的 T（借 LAW.T 的對象係數）、grave_rob 解封、義莊歸還的善行
 *   D.EXPLORE.fuzhao 第 4 項 e_fz4（見到沼民＝渡口引薦）；D.ENEMIES.keeper（守墓人）
 * 須在 js/black_data.js 之後、js/sites.js 之前載入。 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D || !D.LAW) return;
  const L = D.LAW;

  D.GRAVE = {
    SITE: 'yk02', NODE: 'fenchang', FERRY: 'dukou', TOMB: 'guzhong',
    BURIED0: -360,                                   // 初始 16 座的下葬日（wday）
    INIT: [['nameless', 10, false], ['commoner', 2, false], ['commoner', 2, true], ['child', 2, null]], // [kind, 座數, kin（null＝隨機 0.5）]
    SLOTS: { nameless: 3, commoner: 3, fresh: 3, child: 2 },
    // 第 5 節陪葬表：[累積機率, 內容]；coin＝銅錢 [lo, hi] 兩
    LOOT: {
      nameless: [[0.40, 'coin', 4, 10], [0.90, 'relic_lo'], [1, 'dogtag']],
      commoner: [[0.35, 'coin', 5, 13], [0.70, 'relic_lo'], [0.95, 'relic_mid'], [1, 'dogtag']],
      child: [[0.60, 'coin', 1, 3], [1, 'relic_lo']],
    },
    VAL: { relic_lo: 12, relic_mid: 24, relic_hi: 48, dogtag: 10 }, // 探墳估陪葬等級用的行情（銅錢照面額）
    TIER: [15, 35],                                  // <15 寒薄、15–35 尋常、>35 豐厚
    T: { ancient: 0.25, plain: 1.0, kin: 1.5, child: 2.0 },
    FRESH_DAYS: 10,
    // 4.2／4.3 挖的時間與疲累
    DIG_H: 2.0, DIG_FAT: 20, NO_TOOL: 2, WINTER: 1.5, RAIN: 1.2, PROF_K: 0.004,
    OPEN: { quick: { h: 0.5, lam: 1.5, broke: 0.25, rise: 0.05, cor: 2 }, fine: { h: 1.0, lam: 0.7, broke: 0, rise: -0.03, cor: 1 } },
    PROBE_H: 0.5, FILL_H: 0.5, TAKE_MAX: 3, TAKE_CHILD: 2,
    // 7.1 目擊：逐小時危險率
    LAM: { day: { keeper: 0.15, passer: 0.03 }, dawn: { keeper: 0.10, passer: 0.02, kin: 0.10 }, dusk: { keeper: 0.10, passer: 0.02, kin: 0.10 }, night: { keeper: 0.25, passer: 0.01 } },
    WX: { rain: 0.8, downpour: 0.8, fog: 0.7, heavyfog: 0.7 }, FOG_FROM: 300, FOG_TO: 600,
    ALERT: 1.5, ALERT_DAYS: 7, PATROL: [[21, 22], [25, 26]], PATROL_DEAD: [21, 25, 27],
    BRIBE: 15, BRIBE_GRUDGE: 2, KEEPER_DEAD_DAYS: 7,
    W_REPORT: 10,
    GRUDGE_MAX: 5, GRUDGE_NOGRAVE: 3,
    // 8.1 屍變
    RISE: { base: 0.08, per: 0.10, nameless: 0.05, alert: 0.05, summer: 0.03, lo: 0.02, hi: 0.60, fightCor: 1 },
    // 6.2／6.3 沼地渡口
    FERRY_M: 0.65, FERRY_CAP: 100, FERRY_REP: 10,
    YZ_HOURS: [360, 1200],                           // 義莊窯邊廬 06:00–20:00（歸還、收買）
    // 第 9 節古塚
    HOLE_FEE: 10, TRAP_P: 0.15, TRAP_HP: 0.2, TRAP_COR: 1,
    RESTOCK: 7, MAIN_MAX: 4, MAIN_HI: 0.3, PIT_MID: 0.5, U_MAX: 3, U_HP: 0.15, U_DMG: 0.10, U_DECAY: 7,
    TOMB_ENEMIES: ['golem', 'tomblord'],
  };

  // ================= 物品（2.5） =================
  Object.assign(D.ITEMS, {
    shovel: { name: '鐵鏟', g: '鏟', ic: 'pickaxe', wt: 3, stack: 1, type: 'tool', desc: '挖墳用。沒有鐵鏟，挖的時間與疲累都加倍。' },
    relic_lo: { name: '銅簪', g: '簪', ic: 'r_copper', wt: 1, stack: 5, type: 'antique', desc: '古物・下。墓中物，灰窯的店不收。' },
    relic_mid: { name: '銅鏡', g: '鏡', ic: 'a_jade', wt: 1, stack: 5, type: 'antique', desc: '古物・中。墓中物，灰窯的店不收。' },
    relic_hi: { name: '青銅爵', g: '爵', ic: 'n_dyn_relic', wt: 1, stack: 3, type: 'antique', desc: '古物・上。只出在古塚主室。' },
    relic_lo_x: { name: '銅簪（殘）', g: '簪', ic: 'r_copper', wt: 1, stack: 5, type: 'antique', desc: '快撬時撬壞了，只值一半。' },
    relic_mid_x: { name: '銅鏡（殘）', g: '鏡', ic: 'a_jade', wt: 1, stack: 5, type: 'antique', desc: '快撬時撬壞了，只值一半。' },
    relic_hi_x: { name: '青銅爵（殘）', g: '爵', ic: 'n_dyn_relic', wt: 1, stack: 3, type: 'antique', desc: '撬壞了，只值一半。' },
  });
  const RP = { shovel: 12, relic_lo: 12, relic_mid: 24, relic_hi: 48, relic_lo_x: 6, relic_mid_x: 12, relic_hi_x: 24 };
  Object.assign(D.PRICES.huiyao, RP); Object.assign(D.PRICES.duyin, RP);
  ['hy_smith', 'dy_smith'].forEach((b) => { const B = D.BUILDINGS[b]; if (B && B.stock) B.stock.push(['shovel', 20, 3]); });

  // ================= 敵人：守墓人（逃兵的數值，名稱另取） =================
  if (D.ENEMIES.deserter) D.ENEMIES.keeper = Object.assign({}, D.ENEMIES.deserter, { name: '義莊守墓人', g: '守', silver: undefined, drop: undefined, pat: ['atk', 'guard', 'atk'] });

  // ================= 記號與善惡（6.1、第 3 節、第 11 節解封） =================
  if (L.MARK_TYPES && L.MARK_TYPES.tomb) Object.assign(L.MARK_TYPES.tomb, { name: '墓中物', by: ['checkpoint'], off: false });
  Object.assign(L.T, { g_ancient: D.GRAVE.T.ancient, g_plain: D.GRAVE.T.plain, g_kin: D.GRAVE.T.kin, g_child: D.GRAVE.T.child });
  if (L.DEEDS.grave_rob) Object.assign(L.DEEDS.grave_rob, { tmul: true, play: '已接（DEV-GRAVE；T＝墳的 T，第 3 節）' });
  // 義莊歸還：每件 +0.5×t，計入日常善上限；t 只有四種，各開一個善行
  Object.keys(D.GRAVE.T).forEach((k) => { L.DEEDS['grave_ret_' + k] = { cls: 'good_light', base: 0.5 * D.GRAVE.T[k], play: '義莊歸還（DEV-GRAVE）' }; if (D.LAW_STR) D.LAW_STR.deed['grave_ret_' + k] = '歸還墓中物'; });

  // ================= 地點（Q-G3 甲：子場景、不加地圖邊） =================
  if (D.SITES) Object.assign(D.SITES, {
    'YK-02': { pack: 'grave', id: 'fenchang', look: 'bone', ic: 'n_tomb', attach: { none: true }, risk: '低', wood: '少',
      visit: '古窯外的坡地上，墓碑東倒西歪。坡腳一間窯邊廬，白布與棺木靠牆立著。' },
    'FZ-08': { pack: 'grave', id: 'dukou', look: 'water', ic: 'n_site_hut', attach: { none: true }, risk: '中', wood: '少', water: true,
      visit: '蘆葦裡泊著一艘平底小船，撐篙人不說話，只看你包袱裡的東西。',
      svc: [{ type: 'market', black: 'ferry', name: '沼地渡口', npc: { name: '撐篙人', title: '發丘門' }, buys: 'all', stock: [], hours: [1020, 480] }] },
  });
  // 6.3 引薦①：腐骨沼探查第 4 項（見到沼民）
  if (D.EXPLORE.fuzhao) D.EXPLORE.fuzhao.push({ id: 'e_fz4', kind: 'lore', codex: 'c_swamp' });
  const LO = window.SHL_LORE; if (LO && LO.EXPLORE) LO.EXPLORE.e_fz4 = { title: '沼民的船', text: '蘆葦深處泊著一艘平底船。撐篙的沼民說，夜裡這裡收「土裡出來的東西」。' };

  // ================= 字串 =================
  D.GRAVE_STR = {
    kind: { nameless: '無名碑', commoner: '手寫碑', child: '孩童墓', fresh: '新墳', ancient: '古塚' },
    freshTag: '新', tier: ['寒薄', '尋常', '豐厚'],
    state: { intact: '完好', dug: '挖過・已回填', open: '挖開未填', empty: '已挖空' },
    epi: { T0: '（碑上無字）', T1: '{name}之墓・{ym}卒', T2: '{name}之墓・{ym}卒・{erector}立', T1c: '{name}之墓・{ym}夭' },
    toYard: '窯外墳場', toYardNote: '亂葬古窯外的墳場・不花時間', back: '回亂葬古窯', backNote: '回到古窯口',
    toFerry: '沼地渡口', toFerryNote: '沼民的船・黃昏到清晨', ferryBack: '回腐骨沼',
    probe: '探墳', dig: '挖墳', open: '開棺', quick: '快撬', fine: '細撬', take: '取物', fill: '回填', leave: '不回填・離開',
    probed: '碑文：{epi}。陪葬看來{tier}。{kin}今晚夜巡：{w}。',
    kinSign: '碑前有新燒的紙灰，有人來掃墓。', noKin: '',
    patrolGuess: '大約 21–23 點、01–03 點有人巡', bribed: '守墓人收了錢，今晚不巡',
    dug: '挖到棺木了（{h} 小時）。', opened: '撬開了棺蓋。', took: '取出：{what}。', broke: '（撬壞了 {n} 件）',
    filled: '把土填回去了。', left: '沒有回填就走了。墳就這樣敞著。',
    seen: { keeper: '守墓人提著燈站在坡上，看見你了！', passer: '坡下有路人停住腳，看見你了！', kin: '來掃墓的人看見你了！' },
    report: '昨天看見你盜墓的人去報了官。', inspect: '義莊巡查發現有墳被挖開了：墳場警戒 {d} 天。',
    rise: '棺裡的東西坐了起來！（屍變）', noTool: '沒有鐵鏟，用手挖', empty: '這座墳已經挖空了。',
    yz: '義莊窯邊廬', yzShut: '窯邊廬 06:00–20:00 才有人。',
    ret: '歸還墓中物', retNote: '{n} 件・不收錢・善行', retDone: '守墓人把東西收下：「會替他們放回去。」義莊嫌隙 −1。', retNone: '你身上沒有墓中物。',
    bribe: '收買守墓人', bribeNote: '{n} 兩・今晚不巡', bribeDone: '守墓人把錢收進袖子：「今晚我睡得沉。」', bribeNo: '守墓人瞪著你：「你這種人的錢，我不收。」', bribeHave: '今晚已經打點過了',
    kill: '對守墓人下手', killNote: '殺良・墳場警戒 7 天', killDone: '守墓人倒在窯邊廬門口。', keeperDead: '守墓人已經死了，義莊巡丁頂著巡夜',
    grudge: '義莊嫌隙 {n}', alert: '墳場警戒中（到第 {d} 日）', keeper: '守墓人：{name}',
    // 古塚
    hole: '發丘門探洞', holeNote: '入洞費 {n} 兩・從俑坑開始', holeDone: '摸金頭收了錢，指了一條盜洞：「直通俑坑。」', holeTrap: '洞裡的機關翻了！（生命 −{hp}、侵蝕 +1）',
    ferryKnown: '摸金頭順口說：「出了貨，沼邊有船收。」（沼地渡口）', ferryLore: '沼民說夜裡在沼邊收墓中物。（沼地渡口）',
    slot: { niche: '墓道壁龕', pit: '俑坑陪葬坑', main: '主室槨' }, slotTake: '取古物', slotEmpty: '已取空', mainTake: '開槨取 {n} 件',
    unrest: '墓主不安 {u}', greed: '墓主不安了（{u}）。', calm: '古塚安靜了些（墓主不安 {u}）。',
    ferryCap: '撐篙人搖頭：「今天收夠了。」（今日已收 {got}/{cap} 兩）', ferryRefuse: '撐篙人把東西推回來：「只收土裡出來的。」',
    noGrave: '義莊不收你的屍。',
  };
})();
