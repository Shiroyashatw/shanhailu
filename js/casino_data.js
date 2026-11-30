/* 《山海錄》賭場的資料（DEV-CASINO-a；依據 docs/specs/SPEC-CASINO.md 第 3、4、6、7、9.1 節；待定題 Q1–Q6 全取甲）
 * D.CASINO：骰坊（每一間一組欄位；第一批只有渡陰關後巷 dy）。D.CASINO_STR：字串。D.CASINO_WAYS：門路條目（SPEC-GUIDE 4.6；guide.js 上線後讀）。
 * 建築 hx_dice 直接掛在 D.BUILDINGS（place＝後巷 houxiang，不走 D.SITES 的 svc 編號，免得跟別包加在後巷的那幾棟搶位置）。
 * 規則在 js/casino.js、畫面在 js/ui_casino.js。須在 js/data.js 之後、js/npc_data.js 之前載入（骰爺的職位要讀這棟建築）。
 * 搖錢匣（slot、an_slot）是 DEV-CASINO-b 加的（SPEC-CASINO 第 5 節）；鎮西骰坊（zx）是之後的事，這裡不放。 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D) return;

  D.CASINO = {
    dy: {
      site: 'GD-35', alias: 'GD-39', bld: 'hx_dice', name: '鬼市骰坊', seat: 'seat_hx_dice', host: 'heishui',
      hours: [1200, 300], refuseH: true, exposeShut: true,
      bj: {
        decks: 2, h17: true, bjPay: 1.2, dbl: 'any', split: false, ins: false, bet: [2, 20], betRep: [10, 50],
        hands: 40, mins: 5, me: 2, mix: [['town', 0.5], ['hs', 0.25], ['road', 0.25]],
        styles: ['steady', 'rash', 'timid'], npcBet: [2, 5], npcStack: [20, 60], chatP: 0.3, chatMet: 5,
      },
      // 搖錢匣（第 5 節；DEV-CASINO-b）：每拉 cost 兩、mins 分鐘、一晚 pulls 拉；三輪一樣、每輪 20 格；pay＝三個一樣拿回幾兩（fei 三個＝累積獎）、mix＝雜三獸退本
      slot: {
        cost: 1, mins: 2, pulls: 100,
        reel: [['fei', 1], ['dijiang', 2], ['xuangui', 3], ['dangkang', 4], ['wenyao', 5], ['gear', 5]],
        pay: { dijiang: 80, xuangui: 30, dangkang: 15, wenyao: 8, mix: 1 },
        pot: { base: 200, add: 0.05, night: 3, cap: 600, other: 1 / 150 },
      },
      // 大贏（7.1）：一晚淨贏 ≥ net；之後 days 日身上 ≥ cash 兩離開渡陰關，每次 p 被兩個 bandit 攔下（打，或交出身上銀兩 toll）
      watch: { net: 150, days: 3, cash: 100, p: 0.25, foes: ['bandit', 'bandit'], toll: 0.2, fam: 5 },
    },
  };

  // 後巷第五棟：鬼市骰坊（box 是後巷場景上的位置；via：從渡陰關街上進後巷，GD-39 別名靠它）
  D.BUILDINGS.hx_dice = { place: 'houxiang', type: 'dice', name: '鬼市骰坊', npc: 'np_diye', hours: [1200, 300], via: 'duyin', box: [300, 236, 170, 96] };
  D.NPCS.np_diye = { name: '骰爺', title: '黑水盟' };

  D.CASINO_STR = {
    day: '骰坊白天不開。',
    expose: '風頭緊，今晚不開。',
    hostile: '門口的夥計把你擋下：「你跟黑水的帳還沒清，桌子不給你坐。」',
    full: '荷官收牌：今晚這桌散了。',
    noMoney: '銀兩不夠下這一注。',
    noDouble: '銀兩不夠加倍。',
    table: '牌桌', tableNote: '湊廿一・一桌四家', pit: '下樓・鬥坑', pitNote: '鬥坑在樓下',
    title: '鬼市骰坊・湊廿一', tonight: '今晚 {n}/{max} 把', net: '今晚輸贏 {v} 兩',
    rules: '莊家軟 17 要補・天生一賠一點二・不能分牌、不能保險',
    dealer: '荷官', you: '你', seatName: ['一家', '二家', '三家', '四家'],
    hs: '黑水的夥計', road: ['趕腳的行商', '掉隊的兵'],
    style: { steady: '穩手', rash: '莽手', timid: '縮手' },
    bet: '押注', silver: '銀兩', up: '明牌',
    deal: '發牌', hit: '要牌', stand: '停牌', double: '加倍',
    res: { win: '贏', lose: '輸', push: '平', bj: '天生', bust: '爆' },
    left: '{name}輸光了，起身走了。',
    dealtLog: '湊廿一第 {n} 把，押 {bet} 兩。',
    settleLog: '這把{how}：拿回 {ret} 兩（今晚 {net} 兩）。',
    dealerBJ: '荷官翻開暗牌：天生廿一。',
    chat: '同桌的{name}邊理牌邊說：「{text}」',
    big: '骰坊的人都轉頭看你。骰爺把這張臉記住了。',
    chron: '在鬼市骰坊一晚大贏，骰爺記住了這張臉',
    watchTitle: '盯梢',
    watchText: '出了渡陰關沒多遠，兩個人一前一後跟上來。前面那個咧嘴笑：「骰坊那晚手氣不錯啊。」',
    watchFight: '動手', watchFightNote: '兩個盜匪', watchPay: '交錢', watchPayNote: '交出身上銀兩兩成（{n} 兩）',
    watchPaid: '你交出 {n} 兩。兩人掂了掂，讓開了路。',
    boss: '明晚再來。',
    rep: '黑水聲望 {rep}・上限 {max} 兩',
    // 搖錢匣（DEV-CASINO-b）
    slot: '搖錢匣', slotNote: '千機閣造・一拉 1 兩', slotTitle: '鬼市骰坊・搖錢匣（千機閣造）', slotTonight: '今晚 {n}/{max} 拉',
    sym: { fei: '飛車', dijiang: '帝江', xuangui: '旋龜', dangkang: '當康', wenyao: '文鰩', gear: '空齒' },
    pot: '累積獎：三飛車 {n} 兩', payLine: '三帝江 80・三旋龜 30・三當康 15・三文鰩 8・雜三獸 1',
    pull: '拉一次 1 兩', pull10: '連拉十次', lastPull: '上一拉：{what}', mix: '雜三獸', none: '沒中',
    three: '三{name}', back: '拿回 {n}',
    slotFull: '匣子燙手，骰爺把它蓋上了。',
    pullLog: '搖錢匣第 {n} 拉：{syms}，{what}（今晚 {net} 兩）。',
    pull10Log: '連拉 {k} 次：拿回 {ret} 兩（今晚 {net} 兩）。',
    jackpot: '三輛飛車一字排開，匣子噴出一地銀子：累積獎 {n} 兩！',
    potOther: '骰坊裡有人開了飛車，整條巷子都聽見了。',
    chronPot: '在鬼市骰坊的搖錢匣開了飛車',
  };

  // SPEC-CASINO 7.2 門路（SPEC-GUIDE 4.1 格式）
  D.CASINO_WAYS = {
    an_bj: {
      life: 'an', sys: 'casino', pack: 'DEV-CASINO-a', dark: true,
      text: '後巷骰坊夜裡開，一桌四個人。', go: { node: 'houxiang', bld: 'hx_dice' },
      how: { rumor: ['骰坊那張桌子，莊家軟十七還要補，黑得很，大家還是去。'], see: { node: 'houxiang' } },
      done: { ev: 'casino.bj' },
    },
    an_seat: {
      life: 'an', sys: 'casino', pack: 'DEV-CASINO-a', dark: true,
      text: '牌桌上坐熟的人，會跟你講鎮上的事。', go: { node: 'houxiang', bld: 'hx_dice' },
      need: { did: ['an_bj'] },
      how: { see: { fn: 'casino.seat3' }, talk: { line: '你也常來啊。我跟你說，最近關樓那邊……' } },
      done: { ev: 'casino.seatRumor' },
    },
    // DEV-CASINO-b：鬼市牙郎（後巷第一棟）上門；知道後巷、第 10 日後
    an_slot: {
      life: 'an', sys: 'casino', pack: 'DEV-CASINO-b', dark: true,
      text: '骰坊角落有台千機閣的匣子，一拉一兩。', go: { node: 'houxiang', bld: 'hx_dice' },
      need: { known: 'houxiang', day: 10 },
      how: { visit: { who: 'bld:houxiang_0', line: '骰坊新進了台機關，叮叮噹噹的，去拉一下就知道。' } },
      done: { ev: 'casino.slot' },
    },
  };
  if (D.GUIDE && D.GUIDE.WAYS) Object.assign(D.GUIDE.WAYS, D.CASINO_WAYS);
})();
