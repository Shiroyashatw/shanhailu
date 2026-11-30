/* 《山海錄》邪派共用框架（DEV-EVIL-a；依據 docs/specs/SPEC-EVIL.md v0.2 第 4、10.1、11 節）— 資料表
 * 載入時掛到 window.SHL_DATA（不改 data.js）：D.EVIL（共用數字）、D.EVIL_STR（字串），以及三派各一筆最小的 D.ROUTES（讓框架可測）。
 * 規則在 js/evil.js。各派的內容（差事、好處、專屬玩法、入口職位）由 DEV-EVIL-QQ、DEV-EVIL-HS、DEV-14 各自的檔補上。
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
    // 黑水盟（5.2）。門功直接讀黑水聲望（repFrom，DEV-EVIL-HS 接）
    heishui: {
      faction: 'heishui', slot: 'main', short: '黑水盟', repFrom: 'black.rep',
      ranks: ['跑腿', '水客', '水頭'],
      gates: [
        { trial: { kind: 'oath', label: '一單一認：替鬼市銷一筆貨', do: { fence_sell: 1 }, give: {}, days: 2 }, karma: KG },
        { rep: 12, feat: { id: 'hs_run', label: '押暗貨 3 趟無失手', count: { key: 'hs:run', n: 3 } }, karma: KG },
        { rep: 36, days: 30, feat: { id: 'hs_bond', label: '鬼市管事與鹽頭都點頭', count: { key: 'hs:bond', n: 2 } }, karma: KN },
      ],
      entries: ['houxiang_0', 'yanlupeng_0'],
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
      perks: [[], [], []],
      jobs: [],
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
