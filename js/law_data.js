/* 《山海錄》善惡、通緝、判決（DEV-LAW；依據 docs/specs/SPEC-02.md v0.5）— 常數表 D.LAW 與字串 D.LAW_STR
 * 規格第 2 節要求 D.LAW 放在 js/data.js；為了不和同時進行的其他工作包搶改 data.js，本檔在載入時把
 * D.LAW、D.LAW_STR 掛到 window.SHL_DATA 上（執行期一樣是 D.LAW）。數值一律照規格，不自訂；
 * 規格沒給、必須取值的地方，在該行留「取值：」註解，並列在回報。
 */
'use strict';

(function () {
  const D = window.SHL_DATA;

  // ================= 常數（第 2 節） =================
  const LAW = {
    K_MIN: -200, K_MAX: 150,
    // 五段下界（沒有遲滯區間）：義名 ≥100｜良善 ≥30｜常人 ≥−29｜惡名 ≥−99｜兇名 ≤−100
    K_TIERS: [['yi', 100], ['good', 30], ['normal', -29], ['bad', -99], ['xiong', -Infinity]],
    W_MAX: 100, W_MAX_LIGHT: 79,              // 非重罪 W 上限 79，死罪檔只留給有重罪的人
    W_TIERS: [1, 20, 50, 80],                 // 嫌疑、通緝、重犯、死罪 的下界
    TIER_GAP_MIN: 720,                        // 升檔最短間隔（分鐘）；第一檔立即
    GATE_FINE: 0.20, PAYOFF: 0.50,
    P_DETECT: { a: 0.25, kO: 0.004, kG: 0.10, lo: 0.15, hi: 0.95 },
    NIGHT_MULT: 0.7, ROAD_MULT: 0.6, EXPLICIT_MULT: 1.25, S_PUB_NORM: 0.57,
    STEAL_OK_MULT: 0.3, SILENCE_MULT: 0.3,
    LAW_WEAK_K: 0.003,                        // LAW_WEAK(I) = 1 − 0.003·I；MVP influence 為空，恆 1
    DECAY: { a: 2.5, k: 0.5 },                // DECAY_LEAVE(G) = 2.5 − 0.5·Gmax；留在管轄內減半
    JUN_GMAX: 1,                              // 軍規 Gmax 固定 1（規格 2 節 DECAY_LEAVE 說明）
    FELONY_CLEAR_W: 19,                       // W ≤ 19 時清除 felony
    GOOD_CAP: [[0, 0.25], [30, 1.2], [100, 0.5], [Infinity, 0.25]], // [K 上界(不含), 上限]：K<0 0.25｜0–29 1.2｜30–99 0.5｜≥100 0.25
    HEAVY_GOOD: 12, HEAVY_PER_SEASON: 2, HEAVY_GAP_WDAY: 15, HEAVY_SEASON_DAYS: 30,
    SIN_REMOVE: { dk: 3, perSeason: 2, cost: 30, hours: 1 },
    UNSEEN: 0.5,
    SINGLE_EVIL_MIN: -100,                    // 單件 ΔK(惡) 下限
    GOOD30_DAYS: 30, LOG_MAX: 20,
    PEND_H: { wang: { death: 120, front: 48 }, jun: { death: 48, front: 24 } },
    FRONT: { days: 10, waves: [3, 6, 9], daysDawn: 7, wavesDawn: [2, 4, 6], waveMin: 17 * 60, potions: 4, gear: ['blade_short', 'buckler', 'leather'], meals: [8, 18], meal: 35, fatMult: 1.25,
      // 三波（v0.3 定案、平民補跑已驗）
      wave: [['corpse', 'corpse'], ['soldier_dead', 'corpse'], ['wraith', 'soldier_dead']] },
    // sleepFood／sleepRest：取值（牢內、前線的黑夜鐘點當睡覺；SPEC-TIME 6.2 睡眠飽食 1.25／小時、露宿 8 小時疲累 −50）
    JAIL: { meals: [8, 18], meal: 35, visitHour: 8, notice: [24, 6, 1], parole: { days: 7, w: 5 }, releaseW: 5, labourDays: 5, sleepFood: 1.25, sleepRest: 50 / 8 },
    JUDGE_J_DEATH: 5,
    PAROLE: { mult: 1.75, add: 40 },          // PAROLE_COST = round(1.75 × (BOUNTY(Wcase) + 40))
    HUNTER: { div: 800, lo: 0.10, hi: 0.60, wildMult: 0.5, badMult: 1.2, n3: 3, n4: 4, elite4: 1, awayDays: 7, refillWday: 15,
      talk: { a: 0.3, kShuo: 0.008, kKou: 0.05, kW: 0.005, lo: 0.05, hi: 0.90 }, bribe: 0.25, bribeP: 0.85, xiongBribe: 1.5, wuqiKill: 30 },
    H_TIERS: [1, 30, 60], H_PAY: 8, H_JOB: 10, H_KILL: 10, H_BREACH: 30,
    H_ASSASSIN: { 30: 0.35, 60: 0.55 },
    // 盤查（第 6 節）
    CHECK: { talk: { a: 0.3, kShuo: 0.008, kKou: 0.05, kW: 0.004, felony: 0.15, lo: 0.05, hi: 0.90 }, bribe: 1.5, bribeP: 0.85,
      flee: { a: 0.35, kShen: 0.03, kShan: 0.004, night: 0.10, lo: 0.10, hi: 0.75 }, felonyFlee: 15, patrolMax: 2, guardMax: 3, p1: 0.5, p1Felony: 1.0, p1Patrol: 0.15 },
    // 潛入（7.2）
    SNEAK: { a: 0.25, kShen: 0.03, kShan: 0.004, night: 0.20, lo: 0.10, hi: 0.70, deathMult: 0.5, spot3: 0.15, spot4: 0.30 },
    // 逃獄、買通（10.4）
    ESCAPE: { a: 0.10, kShen: 0.04, kShan: 0.004, lo: 0.05, hi: 0.60, failHp: 0.10, wAdd: 20, wMin: 50 },
    BRIBE_GUARD: { min: 100, mult: 0.5, p: 0.70 },
    FIX: { dawn: { rep: 10, dw: 30, cd: 10 }, star: { mult: 0.8, half: 25, xiong: 2, dw: 30 }, black: { rep: 10, rep2: 20, mult: 0.5, mult2: 0.4, dw: 60, due: 10 } },
    MERIT: { junMaxW: 50, wang: 10 },
    SPREAD: 0.5,
    PICKPOCKET: { O: 35, p: 0.05, lo: 10, hi: 20, maxPct: 0.25 },
    MASSACRE: { n: 5, mins: 24 * 60 },
    // 撈人（11.1）
    RESCUE: { star: { mult: 1.5, half: 25, xiong: 2, dw: 60 }, crow: { rep: 6, dw: 60, due: 15 }, shrine: { cost: 100 }, wuqi: { w: 40, hostile: 30, due: 20, jobs: 3 },
      black: { rep: 10, rep2: 20, mult: 0.4, mult2: 0.3 }, dawn: { rep: 10 } },
    // 4.1 管轄表：建築（子地點）優先，再查城鎮與路段
    JUR_BLD: { dy_board: 'jun', px_drill: 'jun', px_quarter: 'jun', px_medic: 'jun', px_board: 'jun' },
    JUR_NODE: { huiyao: 'wang', yizhan: 'wang', duyin: 'wang', poxiao: 'jun' },
    // 官道四段中現有的三段（road:true）；duyin–poxiao 在抵達破曉營前仍算王法
    JUR_ROAD: [['huiyao', 'yizhan'], ['yizhan', 'duyin'], ['duyin', 'poxiao']],
    // 黑水管轄（鬼市、後巷、黑攤）的地點與建築都還沒做（SPEC-03）；清單留空，之後一行補上
    JUR_BLACK: [],
    // 取值：驛站（yizhan）沒有 SPEC-01 的城鎮紀錄（O、Geff），發現率比照「官道段」取灰窯、渡陰兩鎮平均 × ROAD_MULT
    YIZHAN_ROAD: ['huiyao', 'duyin'],
    // 取值：破曉營沒有 O、Geff；發現率用灰窯起手值（O 55、Geff 1 → 0.57），與軍規 Gmax 固定 1 一致
    JUN_OG: { O: 55, Geff: 1 },
    // 牢的位置（10.1）：王法＝鎮衙牢（灰窯）、渡陰關被捕則守關營房牢；軍規＝破曉營牢
    JAIL_AT: { wang: 'huiyao', jun: 'poxiao' },
    // 取值：「前線哨」規格沒有指定地點；暫掛渡陰關（邊關，牆外就是紅霧）
    FRONT_AT: 'duyin',
    // 自首（9.4）與繳罰金（8.1）的地點；疏通（8.4）
    SURRENDER_BLD: { hy_board: 'wang', dy_tower: 'wang', px_board: 'jun' },
    FINE_BLD: ['hy_board', 'dy_tower'],
    FIX_BLD: { dawn: ['dy_board', 'px_board'], star: ['hy_market', 'dy_market'], crow: ['yc_nest'] },
    SHRINE_BLD: ['hy_shrine'],
    // 3.6 勢力立場（灰窯原代表）；與 js/world.js 的 stance 一致，world.js 沒載入時用這裡
    STANCE: { dawn: '正派', star: '中立', crow: '偏正', warlord: '偏邪', cult: '邪' },
    // 3.6 價格與服務（加法疊加，總倍率上限 1.5）；null＝不賣／不留
    PRICE: {
      star: { yi: 0.95, good: 1, normal: 1, bad: 1.10, xiong: 1.25 },
      shop: { yi: 0.95, good: 1, normal: 1, bad: 1.15, xiong: null },
      inn: { yi: 0.95, good: 1, normal: 1, bad: 1.15, xiong: null },
    },
    PRICE_CAP: 1.5, WANTED_ADD: 0.10, CROW_BAD: { price: 1.5, report: 0.8 },
  };

  // ================= 罪（5.1）：王法／軍規 ΔW、是否重罪 =================
  // smuggle 的 ΔW 由 ctx.q_excess 算（min(30, 12 + 0.5·q_excess)）；stolen 被原主認出時 max(8, 原罪 ΔW)
  LAW.CHARGES = {
    steal: { wang: 6, jun: 0 },
    evade_tax: { wang: 8, jun: 0 },
    smuggle: { wang: 'smuggle', jun: 0 },
    stolen: { wang: 8, jun: 0 },               // 持贓（family 記號：軍規 15 傷人級）
    rob: { wang: 20, jun: 15, spread: false },  // 多次劫道殺傷（同案 ≥3 次）算重罪
    grave_rob: { wang: 10, jun: 0 },
    assault: { wang: 15, jun: 15, spread: true },                  // Q-K6 甲：傷人不列重罪
    hurt_officer: { wang: 30, jun: 30, felony: true, spread: true, guard: true },
    kill_officer: { wang: 40, jun: 40, felony: true, spread: true, guard: true },
    kill_innocent: { wang: 40, jun: 40, hi: 50, felony: true, spread: true }, // T ≥ 1.5 → 50
    massacre: { wang: 30, jun: 30, felony: true, spread: true },
    blood_rite: { wang: 40, jun: 40, felony: true, spread: true },
    consort: { wang: 15, jun: 15, spread: true },                  // 通邪
    traffick: { wang: 30, jun: 30, felony: true, spread: true },   // 販人
    refuse: { wang: 10, jun: 0 },                                   // 拒檢
    obstruct: { wang: 5, jun: 0 },                                  // 妨礙
    jailbreak: { wang: 20, jun: 20 },
    desert: { wang: 0, jun: 0 },                                    // 臨陣脫逃（只做旗標：軍規再被捕判斬）
    break_quarantine: { wang: 6, jun: 6 },                          // DEV-EVT-b 偷出疫城（SPEC-EVT 5.1.7；盤查流程照 openCheck）
    bandit_kin: { wang: 8, jun: 0 },                                // 通匪（DEV-EVIL-a；SPEC-EVIL 4.7.2：寨旗被認出，只有王法辦）
    abduct: { wang: 25, jun: 15, felony: true, spread: true },      // DEV-HAND 擄人（SPEC-EVIL 6.4.6、題 4 甲：重罪、不能賄賂）
  };

  // ================= 行為表（3.2 事件 ID 對照） =================
  // cls：evil／good_light／good_mid／good_heavy／fixed（固定 ΔK，不乘 T、V）／none
  // base：基礎值；heavy：|ΔK| 計入 karma.heavy；charge：被發現時加的罪；noUnseen：不套「沒人看見輕一半」
  // play：目前遊戲裡有沒有實際玩法接上（只給回報與測試看）
  LAW.DEEDS = {
    steal: { cls: 'evil', base: 2, charge: 'steal', mark: true, play: '偷竊（等偷竊玩法）' },
    evade_tax: { cls: 'evil', base: 2, charge: 'evade_tax', caughtOnly: true, play: '逃稅（等 SPEC-03 稅卡）' },
    smuggle: { cls: 'evil', base: 2, charge: 'smuggle', caughtOnly: true, play: '走私（等 SPEC-03 稅卡）' },
    rob: { cls: 'evil', base: 8, charge: 'rob', mark: true, play: '劫道（等劫道玩法）' },
    grave_rob: { cls: 'evil', base: 8, charge: 'grave_rob', play: '盜墓（等 SPEC-GRAVE）' },
    assault: { cls: 'evil', base: 8, tmul: true, charge: 'assault', play: '傷人（盤查／拒捕戰鬥中打傷守衛）' },
    kill_innocent: { cls: 'evil', base: 50, tmul: true, heavy: true, charge: 'kill_innocent', play: '殺良（盤查／拒捕戰鬥中殺守衛）' },
    massacre: { cls: 'fixed', dk: -30, heavy: true, charge: 'massacre', play: '屠殺（殺良第 5 人自動觸發）' },
    blood_rite: { cls: 'evil', base: 50, tmul: true, heavy: true, charge: 'blood_rite', play: '血祭（等 SPEC-04）' },
    fence_sell: { cls: 'fixed', dk: -1, dkFamily: -4, play: '收贓成交（等 SPEC-03 黑市）' },
    contra_sell: { cls: 'fixed', dk: -1, play: '違禁成交（等 SPEC-03 黑市）' },
    wash: { cls: 'fixed', dk: -1, play: '洗貨（等 SPEC-03 黑市）' },
    return_dogtag: { cls: 'good_light', base: 0.5, play: '贓軍牌交軍需帳（等 SPEC-03 記號）' },
    expose_hs: { cls: 'good_mid', base: 1.5, h: 30, play: '揭發黑市（等 SPEC-03）' },
    renlu_enter: { cls: 'fixed', dk: -20, heavy: true, once: true, play: '第一次把風（等 SPEC-03 販人）' },
    renlu_shift: { cls: 'fixed', dk: -4, heavy: true, play: '把風每班（等 SPEC-03 販人）' },
    renlu_order: { cls: 'fixed', dk: -5, perN: true, heavy: true, play: '押送每單（等 SPEC-03 販人）' },
    rescue_sold: { cls: 'good_heavy', play: '救下被賣的人（等 SPEC-03）' },
    rescue_captive: { cls: 'good_heavy', play: '救援委託（等 SPEC-01 5.9 救援委託）' },
    return_tag_kin: { cls: 'good_heavy', once: true, play: '已接：渡陰關難民婦人「丈夫的軍牌」交付' },
    hold_tide: { cls: 'good_heavy', play: '已接：獸潮被擋下且玩家期間殺過野獸' },
    escort_done: { cls: 'good_mid', base: 1.5, play: '護送完成（等護送委託）' },
    clear_camp: { cls: 'good_mid', base: 1.5, play: '已接：斷路幫據點被端（人手歸 0）' },
    bury_corpse: { cls: 'good_mid', base: 1.5, play: '收屍（等義莊玩法）' },
    expose_trader: { cls: 'good_mid', base: 1.5, play: '揭發牙行（等 SPEC-03）' },
    alms: { cls: 'good_light', base: 0.25, play: '施捨（等施捨玩法）' },
    give_potion: { cls: 'good_light', base: 0.25, play: '送藥（等送藥玩法）' },
    breach_for_rescue: { cls: 'good_heavy', play: '為救人闖關（等救援玩法）' },
    longquest_expire: { cls: 'none', play: '已接：長期委託逾期（K 0、W 0，只走破曉聲望罰）' },
    break_quarantine: { cls: 'evil', base: 2, play: '已接：時疫設卡時偷出城（js/evt_plague.js；罪名由盤查加）' },
    profiteer: { cls: 'evil', base: 2, play: '已接：疫期把清瘟散賣給黑市（js/evt_plague.js）' },
    extort: { cls: 'evil', base: 2, play: '勒索（DEV-EVIL-a 接口 SHL_EVIL.extort；守卡、收帳等 DEV-EVIL-QQ／HS）' },
    kidnap: { cls: 'evil', base: 15, heavy: true, charge: 'abduct', play: '已接：裝進麻布袋綁走（js/hand.js；有人看見 −15、沒人看見 −7.5，計入重罪債）' }, // DEV-HAND
    pit_kill: { cls: 'evil', base: 4, play: '已接：鬥坑打死鬥士（js/pit.js；呼叫端一律 seen，不加通緝）' }, // DEV-ARENA-b（SPEC-ARENA 6.4）
  };

  // 3.1 T 對象係數（取適用者的最大值，上限 2.0）
  LAW.T = { innocent: 1.0, post: 1.5, weak: 2.0, guard: 0.7, enemy: 0, dawn: 1.0 };
  LAW.T_MAX = 2.0;

  // 9.3 Jrenlu 與 11.2 邪派撈人（欄位名以 SPEC-04 為準，這裡用語意名）
  LAW.EVIL_RESCUE = {
    e_cult: { massacre: 'formal', normal: 'formal', arrestOnly: true },
    e_jiuyou: { massacre: 'formal', normal: 'formal' },
    e_black: { massacre: null, normal: 'formal' },
    e_qiqi: { massacre: null, normal: 'formal' },
    e_bone: { massacre: 'core', normal: 'formal' },
    e_corpse: { massacre: null, normal: 'formal' },
    e_gu: { massacre: 'core', normal: 'formal' },
    e_beast: { massacre: 'core', normal: 'formal' },
    e_mist: { massacre: 'core', normal: 'formal' },
  };

  // ================= 新增敵人（數值照規格【暫】值） =================
  // 巡邏兵（第 6 節選項 5）：生命 32、傷害 5–7、護甲 3、速度 10；圖沿用逃兵
  // 賞金獵人（5.5）：重犯檔 生命 45、傷害 6–9、護甲 3、速度 11；死罪精銳 生命 70、傷害 8–11、護甲 5（速度取值：沿用遠征亡卒 8）
  // 黑水殺手（4.3）：bandit 數值 ×1.3；精銳殺手 deserter 數值 ×1.6（四捨五入）
  const E = D.ENEMIES;
  const scale = (src, m, extra) => Object.assign({}, src, { hp: Math.round(src.hp * m), dmg: src.dmg.map((x) => Math.round(x * m)), heavy: src.heavy ? src.heavy.map((x) => Math.round(x * m)) : undefined, silver: undefined, drop: undefined }, extra);
  E.patrol = { name: '巡邏兵', g: '兵', ic: 'deserter', lv: 20, hp: 32, dmg: [5, 7], heavy: [10, 14], spd: 10, armor: 3, pat: ['atk', 'guard', 'charge', 'atk'], law: 'guard' };
  E.hunter = { name: '賞金獵人', g: '獵', ic: 'deserter', lv: 30, hp: 45, dmg: [6, 9], heavy: [12, 18], spd: 11, armor: 3, pat: ['atk', 'charge', 'atk', 'guard'], law: 'hunter' };
  E.hunter_elite = { name: '精銳獵人', g: '獵', ic: 'soldier_dead', lv: 50, hp: 70, dmg: [8, 11], heavy: [18, 24], spd: 8, armor: 5, pat: ['atk', 'guard', 'charge', 'atk'], law: 'hunter' };
  E.assassin = scale(E.bandit, 1.3, { name: '黑水殺手', g: '殺', ic: 'bandit', law: 'assassin' });
  E.assassin_elite = scale(E.deserter, 1.6, { name: '黑水精銳', g: '殺', ic: 'deserter', law: 'assassin' });

  // ================= 字串（第 16 節名詞；所有玩家看得到的字集中在這裡） =================
  const STR = {
    karma: { yi: '義名', good: '良善', normal: '常人', bad: '惡名', xiong: '兇名' },
    tier: ['清白', '嫌疑', '通緝', '重犯', '死罪'],
    htier: ['', '警告', '追殺', '沉江令'],
    jur: { wang: '王法', jun: '軍規', black: '黑水規矩', none: '無管轄' },
    charge: { steal: '偷竊', evade_tax: '逃稅', smuggle: '走私', stolen: '持贓', rob: '劫道', grave_rob: '盜墓', assault: '傷人', hurt_officer: '傷官', kill_officer: '傷官（殺）', kill_innocent: '殺良', massacre: '屠殺', blood_rite: '血祭', consort: '通邪', traffick: '販人', refuse: '拒檢', obstruct: '妨礙', jailbreak: '逃獄', desert: '臨陣脫逃', break_quarantine: '偷出疫城', bandit_kin: '通匪' },
    deed: { steal: '扒竊', evade_tax: '逃稅', smuggle: '走私', rob: '劫道', grave_rob: '盜墓', assault: '傷人', kill_innocent: '殺良', massacre: '屠殺', blood_rite: '血祭', fence_sell: '收贓成交', contra_sell: '違禁成交', wash: '洗貨', return_dogtag: '歸還軍牌', expose_hs: '揭發黑市', renlu_enter: '把風', renlu_shift: '把風', renlu_order: '押送', rescue_sold: '救下被賣的人', rescue_captive: '救回被擄的人', return_tag_kin: '替遺屬找回軍牌', hold_tide: '擋下獸潮', escort_done: '護送完成', clear_camp: '剿匪', bury_corpse: '收屍', expose_trader: '揭發牙行', alms: '施捨', give_potion: '送藥', breach_for_rescue: '為救人闖關', longquest_expire: '長期委託逾期', break_quarantine: '偷出疫城', profiteer: '發疫財', sin: '銷過', extort: '勒索' },
    verdict: { jail: '坐牢', front: '押前線', death: '死刑', labour: '勞役' },
    rescue: { r_dawn: '破曉軍團・改判', r_star: '天星商會・買命', r_crow: '鴉衛・撈人', r_shrine: '十二祀社・請命', r_wuqi: '無旗營・收編', r_black: '黑水盟・劫囚' },
    // 預兆（5.3：升到這一檔時發出）
    omen: ['', '守衛多看了你兩眼。', '告示榜上出現了你的名字：懸賞令貼出來了。', '驛站與城門貼出了你的重犯告示；無旗營接了榜。', '懸賞令改標「死罪」。守軍開始搜捕你。'],
    tierUp: '{jur}：你成了「{tier}」。',
    tierDown: '{jur}：通緝降為「{tier}」。',
    pendingUp: '約 {h} 小時後升為「{tier}」',
    karmaUp: '善惡段：{from} → {to}。',
    deedLog: '{deed}：善惡 {dk}{seen}。',
    unseen: '（沒人看見）',
    seenTag: '（有人看見）',
    detected: '有人報了官：{jur}記下「{charge}」。',
    notDetected: '這件事暫時沒人報官。',
    spreadLog: '乞兒把消息傳開了：{jur}也記下「{charge}」。',
    poster: '緝拿 {name}，{charges}。賞銀 {bounty} 兩',
    posterDeath: '死罪・緝拿 {name}，{charges}。賞銀 {bounty} 兩',
    pickpocket: '人擠人的時候，錢袋輕了 {n} 兩。這鎮的治安差。',
    refuse: { inn: '{name}：「客官請回，咱們這不留{why}的人。」', shop: '{name}搖頭：「不做{why}的生意。」', official: '{name}：「官府不辦{why}的事。」', dawn: '{name}：「破曉不收{why}。」', crow: '{name}沒有見你。', board: '委託板上沒有給{why}的差事。', closed: '{name}關著門。' },
    why: { xiong: '兇名', t2: '被通緝', t3: '重犯', t4: '死罪', hunt: '遭獵' },
    gate: {
      title: '城門盤查・{town}', titleCamp: '營門盤查・{town}',
      t1: '守衛攔下你：「站住，包袱打開。」', t1pass: '巡邏攔下你盤問幾句，看你身上沒東西，揮手放行。',
      t2: '城門口貼著你的懸賞令。守衛：「補了罰金才准進。」罰金 {fine} 兩。',
      t3: '城門口貼著你的重犯告示。守衛不放你進去。', t4: '守衛一眼認出你：「死罪犯人！拿下！」',
      hunt: '城門緊閉。破曉與山獵盟的獵令貼在門上。',
      payFine: '補罰金', payFineNote: '{n} 兩，進城', bribe: '塞錢', bribeNote: '{n} 兩，成功率 {p}%', sneak: '潛入', sneakNote: '成功率 {p}%', leave: '離開', leaveNote: '回地圖',
      surrender: '自首', surrenderNote: '判決 J −3', submit: '束手就擒', submitNote: '入牢候審', resist: '拒捕', resistNote: '入戰・守衛 ×{n}', flee: '逃跑', fleeNote: '成功率 {p}%',
      paid: '補了 {n} 兩罰金，守衛讓開了路。', bribed: '塞了 {n} 兩，守衛把頭轉開。', bribeFail: '守衛把錢收了，還是不讓你進。（妨礙 +5）', sneaked: '你趁人不注意混了進去。', sneakFail: '翻牆時被巡邏看見了。',
      left: '你轉身離開。', fled: '你甩開了追兵。', fleeFail: '沒跑掉，被按倒在地。', noMoney: '銀兩不夠。',
    },
    check: {
      title: '盤查', text: '巡邏攔下你搜身。這次會成立的罪：{charges}（約 {dw} 點）。',
      accept: '接受搜查', acceptNote: '沒收、記罪', talk: '說服', talkNote: '成功率 {p}%', bribe: '賄賂', bribeNote: '{n} 兩，成功率 {p}%', flee: '拋貨逃走', fleeNote: '成功率 {p}%', fight: '動手', fightNote: '入戰・巡邏兵 ×{n}',
      accepted: '東西被沒收了，罪也記上了。', talked: '你幾句話說得巡邏擺擺手，放你走了。', talkFail: '說不通。（妨礙 +5）', bribed: '巡邏收了錢，放你走了。', bribeFail: '巡邏收了錢，還是搜了你。（妨礙 +5）', fled: '你把東西一拋，趁亂跑了。（拒檢 +10）', fleeFail: '沒跑掉。',
    },
    hunter: {
      title: '賞金獵人', text: '一個{kind}攔在路中間，手裡拿著你的懸賞令。賞銀 {bounty} 兩。', elite: '精銳獵人', normal: '賞金獵人',
      talk: '談判', talkNote: '成功率 {p}%', bribe: '收買', bribeNote: '{n} 兩，成功率 {p}%', fight: '迎戰', fightNote: '入戰', flee: '逃跑', fleeNote: '成功率 {p}%', surrender: '投降', surrenderNote: '被押回牢裡',
      talked: '獵人想了想，收起懸賞令：「七天內別讓我再看見你。」', talkFail: '獵人冷笑一聲，拔出了刀。', bribed: '獵人掂了掂錢袋，讓開了路。', bribeFail: '獵人收了錢，還是拔出了刀。', fled: '你甩掉了獵人。', fleeFail: '沒甩掉，獵人追上來了。',
      killed: '你殺了賞金獵人。無旗營會記住這筆帳。', beaten: '獵人退走了。',
    },
    assassin: { title: '黑水殺手', text: '天黑出城，路邊的影子動了。黑水盟的人來收帳了。', fight: '迎戰', fightNote: '入戰', flee: '逃跑', fleeNote: '成功率 {p}%', fled: '你甩掉了殺手。', fleeFail: '沒甩掉。' },
    svc: {
      sin: '銷過', sinNote: '{cost} 兩・{h} 小時・本季還能 {n} 次', sinNone: '功過簿上沒有能銷的輕罪。', sinDone: '祭祀處替你銷過：善惡 +{dk}。', sinXiong: '廟祝讓你進來，但功過簿不替你翻。', sinSeason: '這一季已經銷過兩次了。',
      book: '功過簿', fine: '繳罰金', fineNote: '{n} 兩・王法通緝歸零', fined: '繳了 {n} 兩罰金。王法的案銷了。', fineNo: '你沒有可以用罰金了結的案。', fineFelony: '重罪不收罰金，要過堂。',
      surrender: '自首', surrenderNote: '判決 J −3', surrenderNo: '你身上沒有案。',
      fixDawn: '破曉疏通', fixDawnNote: '王法通緝 −30', fixStar: '天星疏通', fixStarNote: '{n} 兩・王法通緝 −30', fixCrow: '鴉衛疏通', fixCrowNote: '交 1 則見聞・洗掉擴散來的通緝', fixBlack: '黑水疏通', fixBlackNote: '{n} 兩・王法通緝 −60・欠人情',
      fixed: '{who}替你疏通了：王法通緝降了。', fixCd: '破曉軍團最近才替你疏通過（{n} 天後再來）。', fixNo: '{who}不辦這件事。', fixNothing: '你身上沒有王法的案。',
      crowFixed: '鴉首收下見聞，替你把傳過來的通緝壓下去了。',
    },
    jail: {
      title: '判決書', name: '犯人', charges: '罪名', verdict: '判決', when: '執行', J: '判決分數 J', noExit: '無退路', fugitive: '逃犯',
      jailIn: '你被押進{jail}。', pend: '待決', front: '押前線', labour: '勞役', released: '刑滿出獄。{jur}通緝設為 {w}。',
      wait: '等一小時', waitNext: '等到下一件事', notice: '距{what}還有 {h} 小時。', exec: '行刑', toFront: '押送前線', release: '出獄',
      meal: '牢飯送來了。飽食 +{n}。', visitor: '有訪客：{who}。', noVisitor: '今天沒有人來看你。',
      escape: '逃獄', escapeNote: '黑夜才能試・成功率 {p}%', escapeDay: '白天守得緊，要等天黑。', escapeTried: '今晚已經試過了。', escaped: '你翻出了牢牆。案卷作廢，但你成了逃犯。', escapeFail: '被抓回來打了一頓。生命 −{n}。',
      bribe: '買通獄卒', bribeNote: '{n} 兩・成功率 {p}%', bribed: '獄卒收了錢，半夜沒鎖門。', bribeFail: '獄卒把錢收了，什麼也沒做。', bribeUsed: '這個案子已經買通過一次了。',
      parole: '贖罪', paroleNote: '{n} 兩・改判坐牢 7 天', paroled: '贖罪金繳了。判決改為坐牢 7 天。', paroleNo: '非兇名、非屠殺、近 30 天有善行',
      rescue: '撈人', rescued: '{who}把你撈了出去。', rescueFail: '條件不合，撈不出去。',
      noExitTip: '兇名、屠村、沒有人保：不會有人來撈你，也逃不出去。', crowLapse: '答應鴉衛的事沒辦：案子又翻出來了。', blackLapse: '黑水盟的人情沒還：你成了壞規矩的人。',
    },
    front: {
      title: '押前線', day: '前線第 {d}／{n} 天', next: '下一波：第 {d} 天黃昏', done: '三波都撐過了。', wait: '等到下一波', desert: '逃離前線', desertNote: '臨陣脫逃：再被捕判斬',
      start: '你被押到前線哨。行囊封存，發下短刃、木盾、皮甲與四瓶金創藥水。', wave: '第 {n} 波獸潮壓上來了！', heal: '營中醫官把你包紮好，生命回滿。', meal: '軍糧送來了。飽食 +{n}。',
      released: '前線期滿。歸還裝備，{jur}的案銷了。', deserted: '你趁亂逃離前線。破曉會記得這筆帳。', noRetreat: '前線不能撤退。', noDrop: '這是制式裝備，不能丟棄。',
    },
    death: { exec: '伏法', front: '死於前線', resist: '死於拒捕', sink: '沉江', hunt: '遭獵' },
    countdown: '{what}倒數 {h} 小時',
    panel: { title: '善惡與通緝', karma: '善惡', wanted: '通緝', bounty: '賞金', none: '清白', log: '最近的事', book: '功過簿（近 30 天善行）', hostility: '黑水', btn: '善惡・通緝', here: '此地可辦', lawBtn: '官府・善惡' },
    strip: { karma: '善惡', wanted: '通緝', up: '升{to}{h}時' },
  };
  Object.assign(STR.charge, { abduct: '擄人' }); Object.assign(STR.deed, { kidnap: '擄人' }); // DEV-HAND
  // DEV-NPC-B2（SPEC-NPC-B 4.3）：告發有把柄的職位，照 expose_trader 同級（中善 +1.5）；帳冊（ledger）帶 steal 記號，持贓照舊
  LAW.DEEDS.expose_post = { cls: 'good_mid', base: 1.5, play: '已接：向上級告發有把柄的職位（js/npcb2.js）' };
  STR.deed.expose_post = '告發';
  D.LAW = LAW;
  D.LAW_STR = STR;
})();
