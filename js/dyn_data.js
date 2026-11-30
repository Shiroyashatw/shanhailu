/* 《山海錄》動態地點與動態事件的資料表（DEV-DYN；依據 docs/specs/SPEC-DYN.md v0.1）
 * 數字全部是規格的「初值」（【手算】、未驗算；模擬結果見 tools/sim_dyn.js），集中放在這裡，規則在 js/dyn.js、js/dyn_events.js。
 * 空位的衍生欄位（區塊、近點、時數、所屬鎮）是產生檔 js/dyn_slots.js（tools/build_dyn_slots.js 重算），不在這裡手抄。
 * 載入順序：js/data.js 之後、js/game.js 之前（曆法事件要在 game.js 第一次切片前填好）。
 * 硬性寫法（SPEC-DYN 檔頭）：本包所有事件都不掛九尾樓或任何青樓設施；選項裡沒有迷藥、綁人、販人。
 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D) return;

  // ================= 常數（SPEC-DYN 12.1；全部初值） =================
  const DYN = {
    BLOCKS: { gd: { name: '官道帶', cap: 3 }, yj: { name: '野徑藥林', cap: 2 }, yk: { name: '窯礦坡', cap: 3 }, fz: { name: '腐沼塚地', cap: 3 }, sj: { name: '獸徑裂口', cap: 3 } },
    BLOCK_ORDER: ['gd', 'yj', 'yk', 'fz', 'sj'],
    // 3.1：節點的區塊（局部路險用）
    NODE_BLOCK: { huiyao: 'gd', yizhan: 'gd', duyin: 'gd', poxiao: 'gd', chakou: 'yj', qingwu: 'yj', yachao: 'yj',
      guyao: 'yk', chishi: 'yk', fuzhao: 'fz', jiku: 'fz', guzhong: 'fz', kugu: 'sj', shigu: 'sj', liekou: 'sj' },
    PAGES: ['Z2-A1', 'Z2-A2', 'Z2-A3', 'Z2-A4'], // 題 7 甲
    REGION_CAP: 8, DAILY_P_CAP: 0.5,
    OFF_CAP: { P: [-4, 3], O: [-4, 2], B: [0, 9] }, PULSE_CAP: { town: 2, B: 3 },
    TIDE_GAP_FLOOR: 0.75, TIDE_GAP_MIN_DAYS: 3, LOCAL_RISK_CAP: 1.3,
    SLOT_CD: 5, SLOT_CD_CLEARED: 10, CLEARED_BLOCK_DAYS: 10, CLEARED_BLOCK_MULT: 0.5,
    ALTAR_HOLD_DAYS: 5,
    CAMP_DRY: { after: 15, mult: 3 },  // FIX-DYN：灰窯原連續 15 日沒生流寇營，流寇營機率 ×3，直到生出一座（tools/sim_dyn.js 驗 AC-DYN-25／30）
    FIRST_SITE: { by: 3, week: 7 },    // FIX-DYN：到第 3 日還沒有任何動態地點就保底生一個；第 7 日後不再保底
    SIGN: { base: 0.30, zong: 0.005, ling: 0.02, lo: 0.10, hi: 0.80, night: 1.5, day: 1.5 },
    SEEK: { base: 0.35, zong: 0.006, ling: 0.03, lo: 0.10, hi: 0.90 },
    RUMOR_W: 40, CROW_REP: 14,
    RUMOR_AREA_PAD: 2,         // FIX-DYN：地圖上傳聞範圍的半徑＝近點到最遠空位的距離＋2（Z0 原生單位）
    // SEASON（獸巢、市集、遺跡的季節倍率）搬到 js/season_data.js 的 D.SEASON.REGION.default.DYN，載入時引用回這裡
    WILD_SEG: 0.22,            // 6.3：前往動態點算一段野徑單段
    ROAD_DYN_P: 0.4,           // 10.2：遇襲中了以後，有合格的路上動態事件時從動態池抽的比例
    FEST_DAY: 15,              // 7.3：十二神祭各季第 15 日（SPEC-SEASON 定案；js/season_data.js 的 D.SEASON.FEST 載入時回寫這裡）
    FEST_NEAR: 2,              // 市集「祭前後 2 日 ×2」
    KILN_RITE: { season: 3, day: 5 }, // C1 窯神祭：冬第 5 日（同上，以 D.SEASON.FEST 為準）
    KINDS: {
      camp: { slot: 'C', v1: true, cap: 3, w: { gd: 0.6, yj: 1.5, yk: 1.0, fz: 0.8, sj: 0.3 },
        p: { base: 0.03, kB: 0.002, kO: -0.002, lo: 0.01, hi: 0.10 }, life: [8, 12],
        gov: { base: 0.02, kG: 0.02 }, big: { k: 1 / 40, lo: 0.2, hi: 0.7 }, men: { small: 2, big: 4, max: 5 },
        off: { B: { small: 2, big: 3 }, P: -1, O: -1 }, risk: 1.15, evW: { bandit: 2 },
        expire: { gone: 0.5, warlord: 0.25, black: 0.25 }, held: [3, 5],
        raid: { postAfter: 2, reward: { 2: 35, 4: 59 }, hPerHead: 2, rep: 3, karma: 'clear_camp' },
        owners: { gd: 'duanlu', yj: 'duanlu', yk: 'duanlu', fz: 'qiongqi', sj: 'qiongqi' }, qiongqiB: 50,
        warlordBlocks: ['gd', 'yk'], blackBlocks: ['yj', 'fz', 'sj'], warlordO: 1,
        scoutH: 1, sneakH: 2, stormH: 0.5, lootH: 1, talkH: 0.5, loot: { silver: [10, 20], goodsP: 0.5 } },
      den: { slot: 'C', v1: true, cap: 2, w: { gd: 0, yj: 0.8, yk: 0.6, fz: 0.5, sj: 1.5 }, p: { base: 0.02 },
        life: [6, 10], lifeAutumn: [8, 12], gov: { base: 0.04 }, off: { O: -0.5 }, tideGap: 0.9,
        risk: 1.1, riskHeld: 1.2, riskPhases: ['dusk', 'night'], evW: { tracks: 2 }, source: { p: 0.5, extra: 2, needCut: 2 },
        // 清巢一場戰（Q9 甲：借現有敵人數值）
        foes: { yj: ['boar', 'wolf'], yk: ['boar'], fz: ['leech', 'leech'], sj: ['wolf', 'wolf'], source: ['redboar', 'wolf'] }, clearH: 1, heldDays: 5 },
      fair: { slot: 'E', v1: true, cap: 2, w: { gd: 1.0, yj: 0.3, yk: 0.3 }, p: { base: 0.06, kP: 0.004, hi: 0.12 },
        need: { P: 40, O: 40 }, life: [2, 3], open: [420, 1020], off: { P: 1.5 }, taxMult: 1.1,
        pulseOpen: { P: 1 }, pulseRobbed: { P: -2 }, raidP: 0.15, rainMult: 0.5,
        shop: { n: 6, sellMult: 0.9, buyMult: 1.05 },
        // 6 樣貨（從這張表依日期與點 id 抽，不吃 S.rng）；收購只收藥材、獸材、礦
        // 只放日用品（DEV-DYN 取值：不放鹽、生鐵、山藥、燻皮這些跑商貨，免得與兩鎮價差疊成穩賺倒賣，D-8）
        goods: ['pot_hp', 'pot_ft', 'antidote', 'tea', 'ration', 'bread', 'poison_oil', 'leaf_qx', 'herb_zx'], buys: ['herb', 'beast', 'ore'],
        robFoe: ['deserter'], robSilver: [20, 40] },
      relic: { slot: 'D', v1: true, enter: 'dun', cap: 2, w: { gd: 0.3, yj: 0.3, yk: 0.8, fz: 1.0, sj: 1.5 },
        p: { base: 0.008 }, life: [4, 7], redfog: { mult: 5, days: 3, blocks: ['sj', 'yk'] }, autumnFest: { mult: 2, days: 3, blocks: ['sj'] },
        cult: { p: 0.05, blocks: ['sj', 'fz'], held: 3 }, probeH: 1, drops: [['bone_relic', 1], ['blood_moss', 2]], reportPay: 8,
        // DEV-FIX-PLAY（SPEC-DUN 8.4）：小型 2 層、不重置、掉落甲1–甲2；敵人池照分區（同獸巢 foes 的寫法），裂隙借裂口的主題與背景
        dun: { core: 2, loot: ['t1', 't2'], theme: 'tomb', bg: 'dg_guzhong', boss: ['corpse_king'],
          pool: { gd: { 1: [['corpse'], ['wolf']], 2: [['corpse', 'corpse'], ['boar']] }, yj: { 1: [['corpse'], ['wolf']], 2: [['corpse', 'corpse'], ['boar']] },
            yk: { 1: [['corpse'], ['bug', 'bug']], 2: [['corpse', 'corpse'], ['corpse', 'bug']] }, fz: { 1: [['leech', 'leech'], ['corpse']], 2: [['bogcorpse'], ['leech', 'corpse']] },
            sj: { 1: [['wolf', 'wolf'], ['corpse']], 2: [['wraith'], ['corpse', 'wolf']] } },
          by: { sj: { theme: 'rift', bg: 'dg_liekou' } } } },
      ruin: { slot: 'D', v1: true, enter: 'dun', cap: 2, spawnOnly: true, life: [5, 8], off: { P: -1, O: -1 },
        from: { tideHurt: 0.4, typhoon: 0.6, robbed: 0.3, clash: 0.3 }, typhoonW: { gd: 1, yk: 1, fz: 0.5 }, pulseClean: { P: 1 },
        quest: { reward: 20, rep: 1 }, scavH: 1, buryH: 1, cleanFoe: ['corpse'],
        scav: [['pig_iron', 1], ['ore_fe', 1], ['bread', 1], ['salt', 1]],
        // DEV-FIX-PLAY（SPEC-DUN 8.4）：小型 1 層；王＝啃屍首的那群（cleanFoe），打倒才算收拾完（委託達成）
        dun: { core: 1, loot: ['t1'], theme: 'ruin', bg: 'dg_guyao', boss: ['corpse', 'corpse'], pool: { all: { 1: [['corpse'], ['wolf'], ['bug', 'bug']] } } } },
      altar: { slot: 'A', v1: true, scheduled: true, before: 2, after: 1, off: { P: 1, O: 1 },
        wildSlots: ['Z2-A1-S01', 'Z2-A3-S01', 'Z2-A4-S01'], fixed: ['hy_shrine'], prefer: 'YJ-02',
        helpH: 2, helpIncense: 2, offerH: 0.5, offerIncense: 1 },
      hideout: { slot: 'C', v1: false, cap: 2, off: { B: 1, O: -1 } },        // 接口（4.2；第一版不生成）
      lair: { slot: 'D', v1: false, cap: 1, off: { P: -0.5, O: -1 } },     // 接口（4.2；第一版不生成）
    },
    // 每日擲骰的類型順序（累加區間照這個順序）
    ROLL: ['camp', 'den', 'fair', 'relic'],
  };

  // ================= 顯示字串（暫名，待 LOC-DYN） =================
  const DYN_STR = {
    kind: { camp: '流寇營', den: '獸巢', source: '獸潮源頭', fair: '遊方市集', relic: '遺跡', relicSj: '裂隙', ruin: '災後廢墟', altar: '野壇', patch: '臨時採集點', hideout: '要犯藏處', lair: '怪化者巢' },
    owner: { duanlu: '斷路幫', qiongqi: '窮奇寨流匪', wuqi: '無旗流匪', warlord: '白虎軍哨', black: '黑水暗樁', cult: '拜裂教', hes: '合獸門', beast: '獸群', star: '天星行商', none: '' },
    big: '大營', small: '小營',
    near: '{near}一帶的{kind}',
    goBtn: '前往{name}', goSub: '{h} 小時・野徑',
    leave: '回{near}（{h} 小時）',
    status: { gone: '可能已散', held: '已易手' },
    // 跡象（6.2）
    sign: { camp: '入夜看見山坳裡有火光，像是有人紮營。', den: '路邊有新鮮的獸糞和拖拽痕，往{near}外頭去。', fair: '遠遠聽見吆喝聲，像是有攤子。', relic: '地面裂開一道縫，冒著涼氣。', ruin: '風裡有焦味。', altar: '有人在路邊插了香。' },
    signLog: '（跡象）{near}一帶：{text}',
    found: '在{near}附近找到了{name}，已記在地圖上。',
    nearLog: '路過{near}：照著先前的傳聞與跡象找到了{name}，已記在地圖上。',
    notice: { fair: '鎮上在傳：{near}一帶來了遊方市集，擺 {n} 天。', altar: '{name}的祭期快到了：窯神廟設祭場，{near}一帶另起一座野壇。' },
    rumor: { camp: '有人在{n}一帶看見一夥人紮營，來路不明。', den: '{n}外頭夜裡獸嚎不斷，像是有窩。', fair: '{n}一帶來了遊方攤子，貨色新鮮。', relic: '{n}那邊塌出個洞，有人說底下有東西。', ruin: '{n}那邊燒了一片，沒人收拾。' },
    gone: '{name}已經散了。',
    raidTitle: '剿匪・{near}流寇營 ×{n}', raidWhere: '{near}一帶的流寇營', raidTorn: '剿匪單撕下了：{near}的流寇營已經不在了。',
    raidPost: '{town}委託板貼出剿匪單：{near}一帶的流寇營。',
    ruinTitle: '收拾廢墟・{near}', ruinWhere: '清理{near}一帶的災後廢墟',
    cleared: '{name}清乾淨了。', camptalk: '你說動了他們。這夥人散了。',
    acts: {
      scout: ['摸營', '1 小時・看人手與來路'], sneak: ['清剿', '2 小時・摸掉 1 人'], storm: ['強攻', '0.5 小時・剩下全部一起上・對方先手'],
      loot: ['搜營', '1 小時・搜窩藏'], talk: ['談', '0.5 小時・說服檢定・只限無旗流匪'],
      clearDen: ['清巢', '1 小時・入戰'], trade: ['交易', '07:00–17:00 開攤'], rob: ['洗劫', '入戰・中惡'],
      probe: ['探查', '1 小時・只能一次'], scav: ['拾荒', '1 小時'], bury: ['收屍', '1 小時・中善'], clean: ['清理', '入戰・打掉食腐的屍物'], enter: ['進去', '小型地城・打倒最裡面的才算清空'],
      help: ['協助祭禮', '線香 ×2・2 小時'], offer: ['上供', '線香 ×1・0.5 小時'],
    },
    men: '人手 {n}', menUnknown: '人手不明（先摸營）', left: '還有約 {n} 天',
    noEnter: '入口還封著，進不去（第 6 期）。',
    fairShut: '還沒開攤（07:00–17:00）。',
    crowSvc: '問動靜', crowSub: '鴉衛聲望 {rep}・每日一次', crowNone: '鴉首搖頭：近來沒什麼新動靜。', crowGot: '鴉首說：{near}一帶有{kind}。',
    reportRelic: '回報遺跡', reportSub: '{n} 處・每處 {pay} 兩',
    returnGoods: '歸還天星貨', returnSub: '持有天星貨 {n} 件・天星聲望 +1／件',
    q: '？',
  };

  // DEV-BLACK（SPEC-BLACK 第 3 節 Q3 甲）：天星貨包不再是獨立物品，改成帶 star 記號的實際貨物（js/black.js loot）

  // ================= 傳聞第 4 題材 site（6.2；nodes 空：不參加既有題材的抽點） =================
  if (D.RUMOR && !D.RUMOR.kinds.site) D.RUMOR.kinds.site = { name: '動靜', nodes: [], text: ['聽說{n}一帶有動靜。'] };

  // ================= 曆法事件（7.3、10.5；日期以 js/season_data.js 的 D.SEASON.FEST 為準，載入時覆寫這裡） =================
  // 十二神祭 4 筆空殼補日期：各季第 15 日 08:00 起 12 小時；hooks 加 'dynEvent'
  (D.CAL_EVENTS || []).forEach((E) => {
    if (/^fest_12_/.test(E.id) && E.dayOfSeason == null) { E.dayOfSeason = DYN.FEST_DAY; E.startMin = 480; E.durationH = 12; if (!E.hooks.includes('dynEvent')) E.hooks.push('dynEvent'); }
  });
  if (D.CAL_EVENTS && !D.CAL_EVENTS.some((E) => E.id === 'rit_kiln')) {
    D.CAL_EVENTS.push({ id: 'rit_kiln', kind: 'ritual', season: 3, dayOfSeason: 5, startMin: 480, durationH: 12, name: '窯神祭', gods: null, hooks: ['dynEvent'] });
    D.CAL_EVENTS.push({ id: 'cal_spring_hands', kind: 'other', season: 0, dayOfSeason: 1, startMin: 480, durationH: 240, name: '春耕缺人', gods: null, hooks: ['dynEvent'] });
  }

  // ================= 動態事件（第 10 節；共用九欄格式，處理器在 js/dyn_events.js） =================
  // src：town 城內／road 路上／cal 曆法季節／wx 天象／fac 勢力糾葛。where：城內＝既有建築 id（熱區），不新開格。
  const DYN_EVENTS = [
    // ---- 10.4 路上（併入旅途事件抽籤；權重是動態池內的相對權重） ----
    { id: 'ev_caravan', tier: 's', src: 'road', name: '商隊求援', blocks: ['gd', 'yj'], w: { site: 3, B35: 1 }, reward: { silver: 20, rep: { star: 2 }, escortSilver: 5, escortH: 1 }, foes: { bandit: ['bandit', 'bandit'], beast: ['wolf', 'wolf'] },
      lose: { pulse: { P: -0.5 }, fairMult: 0.5, days: 10, ruinP: 0.3 } },
    { id: 'ev_escort_raid', tier: 's', src: 'road', name: '鏢車遇劫', roadOnly: true, w: { hot: 2 }, B: 40, foes: ['bandit', 'bandit', 'bandit'], reward: { silver: 25 },
      lose: { menAdd: 1, campP: 0.5, ruinP: 0.3 } },
    { id: 'ev_deserter', tier: 's', src: 'road', name: '逃兵', w: { hot: 2, base: 0.5 }, escortH: 2, escortPay: 10, foes: ['deserter'], joinB: 40, joinP: 0.5 },
    { id: 'ev_lost_herbalist', tier: 's', src: 'road', name: '迷路的藥農', blocks: ['yj'], w: { base: 1, fog: 2, autumn: 1.5 }, escortH: 1, gift: [['herb_zx', 2], ['leaf_qx', 1]], zong: 25, ignoreP: 0.3, priceMult: 1.2, days: 3 },
    { id: 'ev_collapsed', tier: 's', src: 'road', name: '路倒的人', w: { base: 0.5, hot: 2 }, meds: ['soup_qh', 'pot_hp'], carryH: 1, favor: 2, neglect: -1, seenP: 0.5, deadP: 0.3 }, // DEV-EVT-d S2；deadP：不管的話三成那鎮多一座墳（定案九 25，DEV-FIX-PLAY）
    { id: 'ev_bonepicker', tier: 's', src: 'road', name: '撿骨人遇困', blocks: ['sj'], w: { base: 1 }, foes: { redmist: ['wraith'], other: ['wolf'] } },
    // ---- 10.5 曆法與季節（C2–C5 的祭壇日程在 js/dyn.js，這裡只登錄介入與影響） ----
    { id: 'rit_kiln', tier: 'm', src: 'cal', name: '窯神祭', where: { huiyao: 'hy_shrine' }, offerH: 0.5, offerIncense: 1, helpH: 2, P: 1, days: 3, fairMult: 2 },
    { id: 'fest_12', tier: 'm', src: 'cal', name: '十二神祭', where: { huiyao: 'hy_shrine' }, helpH: 2, helpIncense: 2, offerH: 0.5, offerIncense: 1, rep: 2, fairMult: 2 },
    { id: 'cal_winter_stock', tier: 'm', src: 'cal', name: '入冬囤糧', where: { huiyao: 'hy_board', duyin: 'dy_board' }, days: 5, foods: ['meat', 'ration', 'smoked', 'bread', 'yam'], mult: 1.3, perDay: 5, goal: 10, breadMult: 1.2, winterDays: 10, P: 1, theftMult: 1.5 },
    { id: 'cal_spring_hands', tier: 's', src: 'cal', name: '春耕缺人', where: { huiyao: 'hy_board' }, days: 10, h: 4, silver: 12, gift: [['herb_zx', 2]], need: 2, priceMult: 1.15 },
  ];
  // 曆法事件字串
  const DYN_EV_STR = {
    road: {
      ev_caravan: { title: '商隊求援', text: '一隊天星的騾車被堵在路上，夥計朝你揮手：「好漢幫個忙！」', opts: { fight: ['助戰', '入戰'], leave: ['退走', '商隊被劫'], steal: ['趁亂摸貨', '中惡・劫道'] },
        win: '商隊得救，掌櫃塞給你 {silver} 兩。', escortQ: '掌櫃問你肯不肯護送到下一站（多 1 小時，再 5 兩）。', escort: ['護送到下一站', '多 1 小時'], noEscort: ['就此別過', ''], escorted: '你護著騾車走到下一站。掌櫃又給了 5 兩。', fled: '你退開了。身後傳來騾子的嘶叫。', stole: '你趁亂摸走一包貨。' },
      ev_escort_raid: { title: '鏢車遇劫', text: '前頭一輛鏢車被三個劫匪圍住，鏢師快撐不住了。', opts: { fight: ['助鏢', '入戰・劫匪 ×3'], leave: ['旁觀', '鏢車被劫'], rob: ['劫鏢', '中惡・劫道'] },
        win: '鏢師喘著氣道謝，硬塞給你 {silver} 兩。', watched: '鏢車被劫走了。', robbed: '你搶在劫匪前頭動了手。' },
      ev_deserter: { title: '逃兵', text: '路邊樹下縮著一個穿破號衣的逃兵，看見你就跪下了：「別抓我……」', opts: { free: ['放走並指路', '無善惡'], escort: ['押送關樓', '多 2 小時・渡陰付 10 兩'], fight: ['動手', '入戰'] },
        freed: '你給他指了條小路。他磕了個頭跑了。', escorted: '你把他押到關樓，渡陰關付了 10 兩。' },
      ev_lost_herbalist: { title: '迷路的藥農', text: '一個背簍的藥農在林子裡兜圈子，霧裡找不著路。', opts: { escort: ['護送到岔口', '多 1 小時・中善'], guide: ['指路', '追蹤 25 或說服檢定'], leave: ['不管', ''] },
        escorted: '藥農到了岔口，塞給你一把藥草。', guided: '你給他指了方向，他千恩萬謝走了。', guideFail: '你說了半天他也聽不明白，只好帶他走一段。', ignored: '你沒停步。' },
      ev_collapsed: { title: '路倒的人', text: '路邊倒著一個人，臉色發青，叫也叫不太醒。', opts: { med: ['給藥', '驅寒湯或金創藥水 ×1'], carry: ['背去最近的鎮', '多 1 小時'], leave: ['不管', ''] },
        saved: '一碗藥灌下去，他緩過氣來，說是{town}的人，一定回去替你說好話。', carried: '你把他背到{town}，交給街坊照看。', ignored: '你沒停步。', noMed: '身上的藥用完了。' }, // DEV-EVT-d S2
      ev_bonepicker: { title: '撿骨人遇困', text: '一個撿骨人被困在亂石後頭，外面有東西在轉。', opts: { save: ['救', '入戰'], leave: ['不管', ''] },
        saved: '撿骨人爬出來，說回棚子給你免一次賭貨。', ignored: '你繞開了。' },
    },
    cal: {
      rit_kiln: { title: '窯神祭', notice: '窯神廟在辦窯神祭，廟祝在找人幫忙。', offer: ['上供', '線香 ×1・0.5 小時'], help: ['幫廟祝打點', '2 小時'], done: '你在窯神像前上了香。' },
      fest_12: { title: '{name}', notice: '{name}：窯神廟設了祭場，{near}一帶另起一座野壇。', help: ['協助祭禮', '線香 ×2・2 小時'], offer: ['上供', '線香 ×1・0.5 小時'], done: '你幫著祭社把祭禮辦完了。' },
      cal_winter_stock: { title: '入冬囤糧', notice: '入冬前鎮衙收糧，價錢比平常好（×1.3）。', sell: ['交糧', '每日每鎮最多 5 件'], sold: '交了 {n} 件糧，得 {silver} 兩。', none: '身上沒有可交的糧。', full: '今天這裡收滿了。' },
      cal_spring_hands: { title: '春耕缺人', notice: '鎮衙貼了外勤：到青霧藥林幫藥田，一天 12 兩。', work: ['幫藥田', '4 小時・12 兩'], worked: '你在藥田忙了一個上午。', already: '今天已經去過了。' },
    },
  };

  D.DYN = DYN; D.DYN_STR = DYN_STR; D.DYN_EVENTS = DYN_EVENTS; D.DYN_EV_STR = DYN_EV_STR;
})();
