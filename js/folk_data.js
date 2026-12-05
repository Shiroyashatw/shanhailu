/* 《山海錄》DEV-FOLK 街上的人：稱呼、性情、背包、搭話的表（docs/specs/handoff/DEV-FOLK.md）
 * 規則在 js/folk.js（SHL_TOWNSFOLK）。數字都是初值。
 * BAG：職業 × 時段（dawn 清晨、day 午後、dusk 傍晚、night 深夜；時段照 js/time.js 的 phaseOf）→ { s: 銀兩 [下, 上], it: [[物品, 機率, 數量下, 數量上], …] }；
 *   same＝跟那一個時段抽同一份（「午後不在意，身上跟清晨差不多」）；'$season'＝當季的藥（SHL_CRAFT_DATA.SPAWNS 的時令表，DEV-WILD-a）。
 */
'use strict';
(function () {
  const D = window.SHL_DATA;
  D.FOLK = {
    JOB: { hunter: '獵戶', herb: '採藥人', miner: '礦工', soldier: '兵丁', trader: '行商', drifter: '流民' },
    PHASES: ['dawn', 'day', 'dusk', 'night'],
    TEMPERS: ['alert', 'muddle', 'timid', 'hot', 'frank', 'stingy', 'mild', 'quiet'],
    TEMPER: { alert: '警覺', muddle: '糊塗', timid: '膽小', hot: '暴躁', frank: '爽快', stingy: '小氣', mild: '和氣', quiet: '寡言' },
    // 外貌特徵裡有性子的詞：對到這個性情（其餘照 face 抽）
    TRAIT_TEMPER: { 愛笑: 'mild', 沉默: 'quiet', 冷臉: 'quiet', 膽小: 'timid', 精於算計: 'stingy', 眼耳靈: 'alert' },
    // 性情係數（初值）：p＝對他下手的成功率、d＝被發現的機率、s＝身上的銀兩
    MUL: { alert: { p: 0.75, d: 1.3 }, muddle: { p: 1.25, d: 0.7 }, timid: { d: 0.6 }, hot: { d: 1.2 }, frank: { s: 1.3 }, stingy: { p: 0.8, s: 1.3 } },
    P_CAP: 0.95,      // 性情乘上去之後的成功率上限（跟下藥再偷同一個上限）
    PATROL_D: 2,      // 對巡邏兵下手：被發現再 ×2
    MAX_ITEMS: 4, KID_ITEMS: 2,
    // 錢袋寫大概：銀兩 ≤ 第一欄就是那個字
    PURSE: [[3, '癟的'], [8, '尋常'], [1e9, '鼓鼓的']],
    // 沒有人事記錄的固定人物：職業寫在這裡（沒寫的當行商）
    FIXED: { np_hy_butcher: 'hunter', np_hy_veg: 'herb', np_hy_fish: 'trader', np_bone: 'drifter', np_chiya: 'drifter', np_kushen: 'herb', np_ma: 'trader', np_zhang: 'trader', np_pijiang: 'hunter', np_lietou: 'hunter' },
    BAG: {
      hunter: {
        dawn: { s: [0, 2], it: [['bread', 0.7, 1, 2], ['trap', 0.5, 1, 1], ['ration', 0.3, 1, 1]] },
        day: { same: 'dawn' },
        dusk: { s: [0, 2], it: [['hide', 0.6, 1, 1], ['meat', 0.6, 1, 2], ['sinew', 0.3, 1, 1]] },
        night: { s: [2, 6], it: [['wine', 0.3, 1, 1]] },
      },
      herb: {
        dawn: { s: [1, 3], it: [['bread', 0.6, 1, 1], ['sack', 0.5, 1, 1]] },
        day: { s: [1, 3], it: [['sack', 0.5, 1, 1], ['herb_zx', 0.4, 1, 2]] },
        dusk: { s: [1, 3], it: [['$season', 0.8, 1, 2], ['herb_zx', 0.3, 1, 2], ['leaf_qx', 0.2, 1, 1]] },
        night: { s: [2, 5], it: [['tea', 0.3, 1, 1]] },
      },
      miner: {
        dawn: { s: [1, 3], it: [['bread', 0.7, 1, 2], ['pickaxe', 0.2, 1, 1]] },
        day: { same: 'dawn' },
        dusk: { s: [1, 3], it: [['ore_fe', 0.7, 1, 2], ['ore_cu', 0.2, 1, 1]] },
        night: { s: [2, 6], it: [['wine', 0.4, 1, 1]] },
      },
      soldier: {
        dawn: { s: [1, 3], it: [['ration', 0.6, 1, 1], ['pot_hp', 0.2, 1, 1]] },
        day: { same: 'dawn' },
        dusk: { s: [1, 3], it: [['ration', 0.5, 1, 1], ['pot_hp', 0.3, 1, 1]] },
        night: { s: [1, 4], it: [['wine', 0.3, 1, 1], ['pot_hp', 0.2, 1, 1]] },
      },
      trader: {
        dawn: { s: [8, 10], it: [['salt', 0.6, 1, 1], ['tea', 0.5, 1, 2], ['honey', 0.4, 1, 1]] },
        day: { s: [8, 12], it: [['salt', 0.4, 1, 1], ['jiang', 0.4, 1, 1], ['veg_oil', 0.4, 1, 1]] },
        dusk: { s: [8, 10], it: [['tea', 0.4, 1, 1], ['honey', 0.3, 1, 1]] },
        night: { s: [8, 11], it: [] },
      },
      drifter: {
        dawn: { s: [0, 1], it: [['bark', 0.3, 1, 2]] },
        day: { s: [0, 2], it: [['relic_lo_x', 0.08, 1, 1], ['bread', 0.15, 1, 1]] },
        dusk: { s: [0, 2], it: [['road_pack', 0.1, 1, 1], ['bark', 0.2, 1, 1]] },
        night: { s: [0, 1], it: [] },
      },
      kid: {
        dawn: { s: [0, 1], it: [['bark', 0.4, 1, 1], ['ye_cai', 0.3, 1, 2], ['bread', 0.2, 1, 1]] },
        day: { same: 'dawn' }, dusk: { same: 'dawn' }, night: { same: 'dawn' },
      },
    },
    SEASON_HERB: ['mint', 'ginger'],   // 時令表這一季沒有藥時，採藥人傍晚帶的
    // 搭話：每種性情 3 句（說話的口氣）＋每種職業每個時段 1–2 句（他正在做的事，聽得出身上大概有什麼）
    SAY_JOB_P: 0.6,   // 抽到職業那幾句的機率（其餘講性情那幾句）
    LINES: {
      temper: {
        alert: ['看什麼？', '有事說事，別靠太近。', '你哪來的？沒見過你。'],
        muddle: ['哎，今兒初幾來著？', '我那串鑰匙……算了，你剛說什麼？', '窯神廟後頭那棵樹，去年倒的還是前年？'],
        timid: ['我、我什麼都沒看見。', '別找我，我就是路過。', '天黑前得回去，外頭不太平。'],
        hot: ['擋路了，讓開！', '有話快說，忙著呢。', '再盯著看，眼珠子給你挖出來。'],
        frank: ['有什麼要幫的，開口！', '走，喝一碗去，我請。', '鎮上的事問我就對了。'],
        stingy: ['打聽事？那得看你出多少。', '一文錢也是錢。', '別跟我借，我自己都不夠。'],
        mild: ['外地來的吧？慢慢逛。', '天涼了，多穿點。', '有什麼不懂的，問一聲就是。'],
        quiet: ['嗯。', '……', '不知道。'],
      },
      job: {
        hunter: { dawn: ['趁露水沒乾，上山看繩套。'], day: ['上午收了一圈，空的。下午再去。'], dusk: ['今天運氣好，整張的皮。等會兒去皮鋪。', '扛了一路，肩膀都麻了。'], night: ['皮子賣了，今晚喝兩口。'] },
        herb: { dawn: ['霧還沒散，正好進林子。'], day: ['山上能採的都採過一輪了。'], dusk: ['背簍滿了，藥鋪還收不收？', '挖到幾棵當季的，賣得上價。'], night: ['藥都送去藥鋪了，手上就剩幾個錢。'] },
        miner: { dawn: ['下坑。'], day: ['坑裡悶，上來透口氣。'], dusk: ['一身煤灰，袋裡幾塊礦，明兒拿去鐵鋪。'], night: ['工錢結了。睡覺。'] },
        soldier: { dawn: ['換崗了，別在街上逗留。'], day: ['巡街。沒事別惹事。'], dusk: ['天要黑了，早點回去。'], night: ['夜裡巡街，看見可疑的就報。'] },
        trader: { dawn: ['貨點過了，趁早出發。'], day: ['看可以，別摸。摸壞了你賠不起。', '這價已經是賠本賣你了。'], dusk: ['今天出了幾樣，還剩一些。'], night: ['帳算完了，明兒往渡陰去。'] },
        drifter: { dawn: ['昨夜睡在窯口邊，暖和。'], day: ['有活嗎？什麼都幹。'], dusk: ['撿了點東西，能換幾個錢就好。'], night: ['找個避風的地方。'] },
      },
    },
    STR: {
      patrol: '巡邏兵', kid: '孩子', look: '外貌', temper: '性情', unknown: '？', none: '—',
      bag: '背包', bagNone: '身上沒什麼東西。', purse: '錢袋（{w}）', steal: '偷',
      talk: '搭話', talkNote: '聽他說兩句・不花時間',
      noTown: '這裡下不了手', counter: '隔著櫃台，摸不到', done: '今天對他下過手了', gone: '他身上已經沒有這個了',
      drugOn: '下藥：開（蒙汗藥 {n} 份）', drugOff: '下藥：關（蒙汗藥 {n} 份）',
      noPurse: '街上沒有今天還沒下過手的人', pickNote: '找個還沒下過手的路人，摸他的錢袋',
    },
  };
})();
