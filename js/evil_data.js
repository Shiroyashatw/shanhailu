/* 《山海錄》邪派共用框架（DEV-EVIL-a；依據 docs/specs/SPEC-EVIL.md v0.2 第 4、10.1、11 節）— 資料表
 * 載入時掛到 window.SHL_DATA（不改 data.js）：D.EVIL（共用數字）、D.EVIL_STR（字串），以及三派各一筆最小的 D.ROUTES（讓框架可測）。
 * 規則在 js/evil.js。各派的內容（差事、好處、專屬玩法、入口職位）由 DEV-EVIL-QQ、DEV-EVIL-HS、DEV-14 各自的檔補上。
 * 黑水盟（DEV-EVIL-HS）已填：heishui 的 gates、rules、perks、jobs，以及 D.EVIL_HS（數字）、D.EVIL_HS_STR、四件委託物、三個行為、三條門路；規則在 js/evil_hs.js。
 *
 * ── 一個邪派＝一份 D.ROUTES[f]（格式見 js/route_data.js 檔頭）＋一個 evil 區塊 ──
 *   slot 'main'；leave.rejoin 'never'（4.8）；gates[0].trial 用 kind 'oath'（投名狀，4.3）：
 *     { kind: 'oath', do: { 行為id: 次數 }, give: { silver: n | marked: n | 物品id: n, alt: { 同格式（第二種交法）} }, days, alt: { do, give, label }（第二種做法）, label }
 *     do 的行為 id 照 js/law_data.js 的 DEEDS（SHL_LAW.act 發出的 law.deed）；販人（renlu_*）不得出現（noHuman，載入時檢查）
 *   evil: {
 *     stance   '邪'｜'偏邪'（記號被認出時：邪＝通邪、偏邪＝通匪；同夥供出的通緝量）
 *     contact  門路 { any: [條件…] }：{ tally: key, n }（S.ident.tally）｜{ black: 'stall'|'deals'|'guishi', n?, rep? }（S.black）｜
 *              { deed: 行為id, n }（加入框架後做過幾次）｜{ karma: [段] }｜{ sect: 勢力, rank }（鄰派牽線）｜{ heard: true }（聽到口信：EVIL.learn(f)）
 *     mark     { id, kind: 'body'|'token'|'ledger', at: 升到第幾階給（0 外圍、1 正式）, name }（4.7.1；body＝收不起來、token＝可收、ledger＝帳上的）
 *     hunt     追殺（4.8）{ key: S.hostility 的鍵（省略＝勢力 id）, start, extra: { noFlag }, where: 'night'|'leave'|'wild', p: [≥30, ≥60], foes: [[≥30], [≥60]], pay: 每點賠幾兩, word: 死因, title, text }
 *     rescue   撈人 id（js/law_data.js 的 EVIL_RESCUE；S.sects 的鍵照 D.EVIL.SECT_KEY）
 *     power    勢頭：'regionB'（窮奇寨＝匪勢）或 S.world.evil.power 的鍵
 *     noRenlu  碰過人口（renluTouched）的人不收、在派的不能升階（黑水）
 *   }
 */
'use strict';

(function () {
  const D = window.SHL_DATA;

  D.EVIL = {
    // 4.1：勢力 id → S.sects 的鍵（給 law.js 的邪派撈人）；值 'outer'｜'formal'｜'core'
    SECT_KEY: { cult: 'cult', jiuyou: 'jiuyou', heishui: 'black', qiongqi: 'qiqi', huangu: 'bone', shikui: 'corpse', gumu: 'gu', heshou: 'beast', yinwu: 'mist' },
    RANK_KEY: ['outer', 'formal', 'core'],
    // 10.1 勢頭：每日往 50 靠 1；黑水推 influence.black = max(0, 勢頭 − 50) × 2（起手 0）
    POWER0: { heishui: 50, jiuyou: 50, cult: 50 }, POWER_DRIFT: 1, POWER_BLACK: { base: 50, k: 2 },
    POWER_DEED: { expose_hs: { heishui: -10 } },     // 揭發鬼市：黑水勢頭 −10（10.1）
    // 4.7.2 ③ 目擊者：人在他住的鎮，每個 wday 0.15 告發；最多 20 人、60 日後忘；沒通緝時王法嫌疑 +5
    WITNESS: { p: 0.15, keep: 60, cap: 20, dw: 5 },
    // 4.7.3 身分已曝：那鎮好感 −10（隱性記號被揭穿 −15）；④ 同夥被抓 0.3 供出：邪 通邪 +15、偏邪 嫌疑 +8
    OUTED: { favor: -10, favorHidden: -15, leakP: 0.3, leakEvil: 15, leakGrey: 8 },
    LEAK_DEED: { clear_camp: 'qiongqi' },             // 斷路幫據點被端（人手歸 0）＝窮奇寨同夥被抓（5.1.4）
    // 4.7.2 ① 進城：顯性記號 P_DETECT × 1.25（law.js 的 explicit）；中則 邪：通邪 +10、寨旗：通匪 +8（只有王法辦）
    MARK_GATE: { consort: 10, banditKin: 8 },
    // 4.7.2 ② 正派的門口：身上有顯性記號（或身分已曝）一律認出、不讓進。義莊還沒做
    // 取值：破曉營裡只擋校場、軍需帳、傷兵帳（軍令牌是自首、繳罰金的地方，不擋）；救苦棚＝灰窯窯神廟（SHELTER_AT.jiuku）；懸壺社三個入口
    RIGHTEOUS: ['px_drill', 'px_quarter', 'px_medic', 'hy_shrine', 'hy_apoth', 'dy_apoth'],
    // 4.8 追殺：被正派保（破曉聲望 ≥10 且善惡不是兇名、或鴉衛聲望 ≥6）時遭遇率 ×0.5
    HUNT: { cover: 0.5, dawn: 10, crow: 6 },
    // 4.8 回頭：脫離＋交帳（鴉巢、破曉募兵處），身分已曝對正派的效果解除；對黑水算報官 H +30
    CONFESS_AT: ['yc_nest', 'dy_board'], CONFESS_H: 30,
    // 4.4 差事的共通數字（各派的差事表用；外圍／正式／核心）
    JOB: { rep: [1.5, 2, 3], expire: [1, 1, 2] },
    OATH_DAYS: 3,
  };

  // 追殺的敵人（4.8）：窮奇寨追兵＝劫匪 ×1.3、九幽殿契債人＝逃兵 ×1.6（數值同黑水殺手、黑水精銳；不掛 law 標籤，殺了不加黑水 H）
  const E = D.ENEMIES, A = E.assassin, AE = E.assassin_elite;
  E.qq_hunter = Object.assign({}, A, { name: '寨裡的追兵', law: undefined, evilF: 'qiongqi' });
  E.jy_hunter = Object.assign({}, AE, { name: '契債人', law: undefined, evilF: 'jiuyou' });

  // ================= 三派的最小資料（框架測試用；內容包照第 5 節補齊 perks、jobs、入口職位） =================
  const KG = ['good', 'normal', 'bad', 'xiong'], KN = ['normal', 'bad', 'xiong'];
  Object.assign(D.ROUTES, {
    // 窮奇寨（5.1）。入口暫用岔口黑攤（攤主是斷路幫的人）；DEV-EVIL-QQ 換成斷路幫窩、岔口路障
    qiongqi: {
      faction: 'qiongqi', slot: 'main', short: '窮奇寨',
      ranks: ['嘍囉', '小頭目', '當家'],
      gates: [
        { trial: { kind: 'oath', label: '劫一趟過路的貨，再把買路錢交給幫裡', do: { rob: 1 }, give: { silver: 15, alt: { marked: 3 } }, days: 3 }, karma: KG },
        { rep: 12, feat: { id: 'qq_gate', label: '守卡拿到上評', count: { key: 'qq:top', n: 1 } }, karma: KG },
        { rep: 36, days: 30, feat: { id: 'qq_bond', label: '替寨裡擋過一次剿', count: { key: 'qq:guard', n: 1 } }, karma: KN },
      ],
      entries: ['heitan_0'],
      enemies: ['dawn', 'chenghuang'],
      leave: { anytime: true, rejoin: 'never' },
      expireRep: 1,
      evil: {
        stance: '偏邪',
        contact: { any: [{ tally: 'toll:luzhang', n: 3 }, { black: 'stall', n: 1 }, { deed: 'aid_bandit', n: 1 }, { heard: true }] },
        mark: { id: 'zhaiqi', kind: 'token', at: 1, name: '寨旗' },
        hunt: { start: 40, extra: { noFlag: 10 }, where: 'wild', p: [0.25, 0.40], foes: [['qq_hunter'], ['qq_hunter', 'qq_hunter']], pay: 8, word: '餵怪',
          title: '寨裡的追兵', text: '路邊的草叢裡站起幾個人，腰上掛著獨眼旗。窮奇寨不放叛寨的人。' },
        rescue: 'e_qiqi',
        power: 'regionB',
      },
      perks: [[], [], []],
      jobs: [],
    },
    // 黑水盟（5.2）。門功直接讀黑水聲望（repFrom，js/route.js）；差事、水票、規矩在 js/evil_hs.js（DEV-EVIL-HS）
    heishui: {
      faction: 'heishui', slot: 'main', short: '黑水盟', repFrom: 'black.rep',
      ranks: ['跑腿', '水客', '水頭'],
      gates: [
        { trial: { kind: 'oath', label: '一單一認：把鬼市封好的水封包，2 日內送到鹽驢棚或驛站行商（不拆、不賣、不報官）', do: { hs_seal: 1 }, give: {}, days: 2 }, karma: KG },
        { rep: 12, feat: { id: 'hs_run', label: '押暗貨 3 趟無失手', count: { key: 'hs:run', n: 3 } }, karma: KG },
        // 「兩個入口各交一趟核心差事」：核心差事要先是核心才接得到，改成兩個入口各交一趟正式（水客）差事（收帳、疏通人情）
        { rep: 36, days: 30, feat: { id: 'hs_bond', label: '鬼市管事與鹽頭都點頭（兩個入口各交一趟水客的差事）', count: { key: 'hs:bond', n: 2 } }, karma: KN },
      ],
      entries: ['houxiang_0', 'yanlupeng_0'],
      // 5.2.4 黑水規矩（RT.breakRule：除名＋追殺）；拆封、報官、碰人口
      rules: [{ id: 'hs_seal', text: '不得拆封', punish: { expel: true } }, { id: 'hs_rat', text: '不得報官', punish: { expel: true } }, { id: 'hs_renlu', text: '不得碰人口', punish: { expel: true } }],
      enemies: ['jiuyou'],
      leave: { anytime: true, rejoin: 'never' },
      expireRep: 1,
      evil: {
        stance: '偏邪', noRenlu: true,
        contact: { any: [{ black: 'guishi', rep: 5 }] },
        mark: { id: 'shuipiao', kind: 'ledger', at: 0, name: '水票' },
        hunt: { key: 'black', start: 30, where: 'night', p: [0.35, 0.55], foes: [['assassin'], ['assassin', 'assassin_elite']], pay: 8, word: '沉江' },
        rescue: 'e_black',
        power: 'heishui',
      },
      // 5.2.3（kind 'hs'＝效果在 js/evil_hs.js 的修正器，這裡只放好處欄的字）
      perks: [
        [{ kind: 'hs', id: 'cut', text: '鬼市收贓的抽成再少兩分' }, { kind: 'hs', id: 'toll', text: '私鹽道過路費每件 0.3 兩（原 0.5）' }],
        [{ kind: 'hs', id: 'wash', text: '鬼市洗貨 1 日就好、費率少三分' }, { kind: 'hs', id: 'loan', text: '在鬼市、骰坊放水票' }],
        [{ kind: 'hs', id: 'road', text: '管一截暗路：私鹽道的過路費由你定，每日分成' }],
      ],
      // 5.2.1（種類在 js/evil_hs.js 登記；水頭的「管一截暗路」是好處，不是差事）
      jobs: [
        { kind: 'hsrun', at: ['yanlupeng_0'], w: 2 },
        { kind: 'hswatch', at: ['yanlupeng_0'] },
        { kind: 'hswash', at: ['houxiang_0'] },
        { kind: 'hscollect', min: 1 },
        { kind: 'hsfix', min: 1 },
      ],
    },
    // 九幽殿（5.3）。入口：後巷的牙行、寄魂鋪（現在是偵察；DEV-14 換成入口）
    jiuyou: {
      faction: 'jiuyou', slot: 'main', short: '九幽殿',
      ranks: ['雜役', '獄使', '獄將'],
      gates: [
        { trial: { kind: 'oath', label: '替寄魂鋪收 2 塊帶遺屬記號的軍牌', do: {}, give: { family: 2 }, days: 3,
          alt: { label: '辦一張殺手單', do: { kill_innocent: 1 }, give: {} } }, karma: ['bad', 'xiong'] },
        { rep: 12, feat: { id: 'jy_hit', label: '辦成一張殺手單，或交 3 份邪物材料', count: { key: 'jy:hit', n: 1 } }, karma: ['xiong'] },
        { rep: 36, days: 30, feat: { id: 'jy_hit3', label: '辦成殺手單 3 張，或交 5 份邪物材料', count: { key: 'jy:hit', n: 3 } }, karma: ['xiong'] },
      ],
      entries: ['houxiang_1', 'houxiang_2'],
      enemies: ['heishui', 'dawn', 'xuanhu', 'yizhuang'],
      leave: { anytime: true, rejoin: 'never' },
      expireRep: 1,
      evil: {
        stance: '邪',
        contact: { any: [{ karma: ['bad', 'xiong'], at: 'houxiang' }, { sect: 'cult', rank: 1 }, { heard: true }] },
        mark: { id: 'qiyin', kind: 'body', at: 1, name: '契印' },
        hunt: { start: 50, where: 'leave', p: [0.35, 0.55], foes: [['jy_hunter'], ['jy_hunter', 'jy_hunter']], pay: 10, word: '契滿',
          title: '契債人', text: '城門外有人等著你，袖口露出和你身上一樣的印。九幽殿來收契了。' },
        rescue: 'e_jiuyou',
        power: 'jiuyou',
      },
      perks: [[], [], []],
      jobs: [],
    },
  });

  // ================= 黑水盟（DEV-EVIL-HS；SPEC-EVIL 5.2、9.7、10.1）：數字與字串；規則在 js/evil_hs.js =================
  D.EVIL_HS = {
    SEAL: { item: 'hs_seal', to: ['yanlupeng_0', 'yz_peddler'], h: 30 },                       // 投名狀：拆了、報官＝壞規矩 H +30
    RUN: { item: 'hs_goods', n: 8, to: 'houxiang_0', silver: 30, fail: 30, failH: 10 },        // 押暗貨：8 件封貨（算違禁）鹽驢棚 → 後巷；失手賠 30，不賠 H +10
    WATCH: { at: 'duyin', hours: 3, silver: 15, days: 2, raid: 0.5 },                           // 盯稅卡：之後 2 日鬼市突查 ×0.5
    WASH: { item: 'hs_bundle', to: 'yz_peddler', silver: 8 },                                   // 洗貨跑腿：抽 10%（一包約 80 兩的貨）
    FIX: { item: 'hs_letter', to: 'dy_tower', silver: 15 },                                     // 疏通人情：跑關樓一趟，行賄輕惡
    COLLECT: { cut: 0.2, hours: 1 },                                                           // 收帳：帳的 20%
    REP: [1.5, 2, 3],                                                                          // 差事門功（D.EVIL.JOB.rep）
    POWER_JOB: 0.3, HI: 70, LO: 30, LO_HOURS: [1320, 180],                                     // 10.1 勢頭：差事 +0.3；≥70 稅卡突查 ×LAW_WEAK；≤30 鬼市 22:00–03:00
    PERK: { cut: -0.02, toll: 0.6, wash: -0.03, washDays: -1 },
    ROAD: { fees: [0.3, 0.5, 0.7, 1.0], fee0: 1, flow: 20, share: 0.5 },                      // 管一截暗路：每日 流量 × 費 × 0.5（3–10 兩）
    PART: 100,                                                                                 // 散夥錢：沒壞過規矩、付 100 兩 → 追殺值 0
    // 5.2.2 水票。perDay、cap、actDay 是取值（規格只寫每 wday 0–2 個借戶）：同時最多 6 張、每日最多收 2 筆（收抵押、交給打手）
    LOAN: { at: ['houxiang_0', 'hx_dice'], towns: ['huiyao', 'duyin'], per: 2, amts: [20, 30, 50], rate: 0.2, days: 10, cut: 0.3,
      fail: 0.15, P0: 50, failCap: 0.95, grace: { days: 10, rate: 0.1, mul: 1.5 }, pawn: 0.5, seen: 0.5, O: -0.3, kinChou: 3, cap: 6, actDay: 2 },
    DEBT: { per: 2, rate: 0.2 },                                                               // 盟裡自己的借據（收帳差事、替人還帳的對象），每 wday 0–2 張
    PAYOFF: { h: 5, favor: 3, qing: 1 },                                                       // 9.7 替人還帳：中善、H +5、家鄉好感 +3、人情 +1
    WHY: ['欠了藥鋪的錢', '在骰坊輸了一晚', '交不出這季的稅', '鋪子周轉不過來', '家裡辦喪事'],
    PAWN: ['一匹布', '一口鐵鍋', '鋪子半個月的進帳', '一副銀鐲', '兩擔糧'],
  };
  D.EVIL_HS_STR = {
    seal: '交水封包', sealGot: '牙郎把一包封得嚴嚴實實的水封包塞給你：「{to}收。封口別碰。」', sealFull: '行囊沒有空格放水封包。',
    sealTake: '領水封包', sealDone: '收貨的人驗過封口，點點頭：「回去跟牙郎說，貨到了。」', sealGone: '投名狀作廢，水封包被黑水的人收了回去。',
    open: '拆開水封包', openNote: '壞規矩・黑水追殺', opened: '你拆開了封口。裡面是什麼已經不重要了：黑水知道了。',
    line: '水封包：{state}', inBag: '在身上', sent: '已送到', lost: '不在身上',
    job: { run: '押 {n} 件封貨到{to}', watch: '在渡陰關城門外盯稅卡 {h} 小時', wash: '把洗好的貨送到{to}', fix: '替人疏通，跑{to}一趟', collect: '替盟裡上門收帳（帳的兩成）', collectWho: '替盟裡向{who}（{town}）收 {n} 兩' },
    act: { watch: '盯稅卡', collect: '上門收帳' },
    full: '行囊沒有空格。', runLack: '封貨少了：{have}/{n}。', wrong: '要送到{to}。', notTown: '要在{town}。', noDebt: '今天沒有到期的帳要收。',
    runFail: '押暗貨失了手，黑水要你賠貨款 {n} 兩。', runFailH: '押暗貨失了手又賠不出錢，黑水記下了這筆（追殺值 +{n}）。',
    watched: '你在城門外蹲了 {h} 個時辰，把查驗的時辰記在心裡。', collected: '{who}把欠黑水的 {n} 兩湊了出來。', collectGone: '{who}已經不在了，帳收不回來。',
    ledger: '黑水的帳', ledgerNote: '水票・借據', where: '要在鬼市或骰坊。', shut: '還沒開門。',
    offHead: '今天來借錢的', offNone: '今天沒有人來借。', offRank: '水客才能放水票。', lend: '借 {n} 兩',
    mineHead: '你放出去的水票 {n}/{cap}', mineNone: '還沒放出水票。', due: '到期第 {d} 日', late: '到期沒還',
    late4: { grace: '寬限 10 日', pawn: '收抵押', enforce: '交給打手', forgive: '銷帳' },
    late4Note: { grace: '利息再加一成', pawn: '拿回本金一半', enforce: '拿回全額・傷人中惡', forgive: '認賠' },
    debtHead: '牆上的借據', debtNone: '牆上沒有借據。', payoff: '替他還清 {n} 兩', payoffNote: '借據燒掉・黑水不高興',
    lent: '你借給{who} {n} 兩，水票十日到期（{why}）。', repaid: '{who}還了水票：本利 {all} 兩，盟裡抽走 {cut} 兩，你拿到 {got} 兩。',
    unpaid: '{who}的水票到期，還不出來。', loanGone: '{who}不在了，水票 {n} 兩收不回來。',
    graced: '你給{who}寬限十日，利息再加一成。', pawned: '{who}拿{what}抵了帳，折銀 {n} 兩。', enforced: '打手上門走了一趟。{who}東拼西湊，把 {n} 兩還清了。',
    forgiven: '你把{who}的水票撕了。他愣了半天，說會記著這份情。', paidOff: '你替{who}還清了 {n} 兩。借據當著你的面燒了。',
    actCap: '今天已經收過 {n} 筆帳了。', capFull: '同時最多放 {n} 張水票。', noMoney: '銀兩不足。', cant: '這個人不行。',
    renluBreak: '黑水的人找上門：「碰了人口的，盟裡不留。」', ratBreak: '黑水知道是你報的官。',
    part: '散夥', partNote: '付 {n} 兩・好聚好散', partBroke: '壞過規矩的人，黑水不讓你好聚好散。', partH: '黑水還在追你。', parted: '你付了散夥錢。牙郎收起銀子：「以後見面，就當不認得。」',
    road: '暗路過路費：每件 {fee} 兩', roadNote: '點一下換一檔', roadSet: '私鹽道的過路費定在每件 {fee} 兩。', roadPay: '管的那截暗路分成：{n} 兩。',
    hostile: '黑水在追你（追殺值 {h}），不談。',
  };
  // 物品（12 節：沿用既有圖示）；委託物，不能賣
  Object.assign(D.ITEMS, {
    hs_seal: { name: '水封包', g: '封', ic: 'parcel', wt: 1, stack: 1, type: 'quest', desc: '黑水封好的一包貨，封口蓋著水紋印。規矩是不拆、不賣、不報官。' },
    hs_goods: { name: '封貨', g: '貨', ic: 'parcel', wt: 1, stack: 8, type: 'quest', desc: '黑水從鹽驢棚發出的封貨，算違禁品。送到後巷的鬼市。' },
    hs_bundle: { name: '洗好的貨', g: '貨', ic: 'parcel', wt: 2, stack: 1, type: 'quest', desc: '記號已經洗掉的一包貨。送到驛站的行商那裡賣掉。' },
    hs_letter: { name: '打點的封包', g: '封', ic: 'parcel', wt: 0, stack: 1, type: 'quest', desc: '一封信夾著銀票。送到渡陰關關樓。' },
  });
  // 行為（SPEC-02 照既有格式；不改 law_data.js）
  Object.assign(D.LAW.DEEDS, {
    hs_bribe: { cls: 'evil', base: 1, play: '已接：黑水「疏通人情」跑關樓（js/evil_hs.js）' },
    loan_forgive: { cls: 'good_light', base: 0.5, play: '已接：水票銷帳（js/evil_hs.js）' },
    loan_payoff: { cls: 'good_mid', base: 1.5, play: '已接：替人還帳（SPEC-EVIL 9.7，js/evil_hs.js）' },
  });
  Object.assign(D.LAW_STR.deed, { hs_seal: '送到水封包', hs_bribe: '行賄', loan_forgive: '銷帳', loan_payoff: '替人還帳' });
  Object.assign(D.ROUTE_STR.kind, { hsrun: '押暗貨', hswatch: '盯稅卡', hswash: '洗貨跑腿', hscollect: '收帳', hsfix: '疏通' });
  // 門路（SPEC-GUIDE 4.6）：黑水盟兩條暗的；替人還帳一條不是暗的。暗路只寫聽說與指向
  D.EVIL_HS_WAYS = {
    an_hs_join: {
      life: 'an', sys: 'evil', pack: 'DEV-EVIL-HS', dark: true,
      text: '後巷鬼市的牙郎收跑腿的人，先替他送一包貨。', go: { node: 'houxiang', bld: 'houxiang_0' },
      need: { known: 'houxiang' },
      how: { rumor: ['鬼市在找手腳乾淨的人跑腿，規矩多，錢不多。'] },
      done: { ev: 'route.join', where: { f: 'heishui' } },
      next: ['an_hs_loan'],
    },
    an_hs_loan: {
      life: 'an', sys: 'evil', pack: 'DEV-EVIL-HS', dark: true,
      text: '黑水的水客在鬼市放水票，借錢給周轉不過來的人。', go: { node: 'houxiang', bld: 'houxiang_0' },
      need: { rank: ['heishui', 1] },
      how: { visit: { who: 'bld:houxiang_0', line: '你手上有閒錢的話，鬼市每天都有人來借。' } },
      done: { ev: 'hs.lend' },
    },
    roam_hs_payoff: {
      life: 'roam', sys: 'evil', pack: 'DEV-EVIL-HS',
      text: '骰坊牆上釘著欠黑水錢的人的借據，有人替他還清，借據當場就燒。', go: { node: 'houxiang', bld: 'hx_dice' },
      need: { known: 'houxiang' },
      how: { rumor: ['骰坊牆上那排借據，欠的都是鎮上的人。'] },
      done: { ev: 'hs.payoff' },
    },
  };
  if (D.GUIDE && D.GUIDE.WAYS) Object.assign(D.GUIDE.WAYS, D.EVIL_HS_WAYS);

  D.EVIL_STR = {
    oathKind: '投名狀',
    oathTitle: '投名狀：{label}',
    oathDo: '{deed} {have}/{n}',
    oathGive: { silver: '交銀 {n} 兩', marked: '帶記號的貨 {n} 件', family: '帶遺屬記號的軍牌 {n} 塊' },
    oathOr: '或',
    oathTake: '立投名狀', oathTakeAlt: '立投名狀（{label}）',
    oathTook: '{name}給了你投名狀：{label}。{d} 日內辦好來交。',
    oathLapse: '{name}的投名狀過期作廢了。要入夥，得重新來。',
    oathNone: '還沒立投名狀',
    oathOther: '已經在替{name}辦投名狀',
    oathLeft: '期限到第 {d} 日',
    oathDone: '投名狀辦妥了。',
    oathHuman: 'SPEC-EVIL 4.3：投名狀不得是販人（{f}）',
    noContact: '沒有門路：{name}的人不認得你',
    contactLog: { qiongqi: '守路的人收了錢，多看你一眼：「想吃這碗飯，去找幫裡的人。」', heishui: '鬼市的牙郎記住了你的臉：「規矩懂的話，可以來跑跑腿。」', jiuyou: '後巷的門房自己開了口：「你身上的味道，殿裡聞得到。」', _: '{name}的人開始認得你了。' },
    contactNeed: '門路：{list}',
    contactWays: { tally: '在路障繳過 {n} 次買路錢', stall: '在黑攤成交過', deals: '在黑市成交過', guishi: '鬼市認得你、黑水聲望 ≥{rep}', deed: '{deed}過', karma: '善惡段是{list}', sect: '{name}的人牽線', heard: '聽到口信' },
    renlu: '碰過人口的人，{name}不收',
    markGot: '你拿到了{mark}。',
    markShow: '亮出{mark}', markHide: '收起{mark}', markShown: '亮著', markHidden: '收著',
    markLog: { show: '你把{mark}亮了出來。', hide: '你把{mark}收進行囊。' },
    markLine: '記號：{mark}（{state}）',
    gateSeen: '城門的兵盯著你的{mark}看了半天。',
    refuse: '{name}看見你身上{why}，不讓你進門。',
    refuseOuted: '的事',
    witness: '{who}認出了你，跑去報了官。',
    outed: '你是{name}的人，這件事在{town}傳開了。',
    outedRumor: '街上有人在傳：「聽說{who}是{name}的人。」',
    leak: '{name}有人被抓，把你供了出來。',
    hostLine: '{name}追殺：{h}',
    hostPay: '賠錢了結', hostPayNote: '{n} 兩・追殺值歸 0',
    hostPaid: '你賠了 {n} 兩，{name}不再追你。',
    leaveHunt: '{name}不會放過叛門的人（追殺值 {h}）。',
    leaveFlag: '寨旗沒交回去。',
    confess: '交帳', confessNote: '把{name}的事交出來',
    confessed: '你把{name}的事一五一十交了出來。正派不再把你當他們的人看。',
    exLabel: '曾屬{name}',
    epiSold: '經他手賣出的，有 {n} 人。',
    epiRescued: '經他手救回的，有 {n} 人。',
    noMoney: '銀兩不足。',
  };
})();
