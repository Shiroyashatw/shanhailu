/* 《山海錄》DEV-GUIDE-a 引導與門路的資料（規格 docs/specs/SPEC-GUIDE.md 第 4 節）
 * D.GUIDE.WAYS：一條門路一筆（格式見 4.1）。之後各包在自己的資料檔登記：Object.assign(D.GUIDE.WAYS, {...}) 或 SHL_GUIDE.add({...})（4.6）。
 *   本檔要在 data.js 之後、各系統資料檔之前載入，讓它們載入時就找得到 D.GUIDE（例：casino_data.js 的 D.CASINO_WAYS）。
 * 第一批 56 條（DEV-GUIDE-c）在檔尾；a 包的 5 條測試用條目已併進去。
 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D) return;

  D.GUIDE = {
    // 3.4 的 8 組（順序固定；玩家碰過的組排前面）
    LIFE: { live: '過日子', roam: '闖蕩', yi: '行醫', jiang: '匠作', lie: '山獵', jun: '從軍', shang: '跑商', an: '暗路' },
    // 3.2 上門的節流【手算】
    VISIT: { perDay: 1, perDayEarly: 2, earlyDays: 3, gapMin: 480, darkEvery: 7, darkFrom: 7, quiet: [22, 5], town: [5, 20], again: 15, maxNo: 2, knownMult: 2, pastMult: 0.3, goodHalf: ['yi', 'good'], roadW: 2 },
    // 3.3 傳聞帶路的權重
    RUMOR: { early: 70, late: 35, earlyDays: 10, darkMult: 0.5, darkFrom: 7 },
    // 3.7 選單三檔：0 全開、1 安靜、2 只留頁；跨局鑰匙
    OPT: ['全開', '安靜', '只留頁'],
    KEY: 'shanhailu.guide',
    // 4.5 載入時檢查的字表
    NEVER_KID: ['孩', '童', '娃', '幼', '稚', '少年', '少女'],
    PREACH: ['不該', '良心', '造孽', '報應', '罪過', '天理', '回頭是岸'],
    NO_NAME: ['九尾樓', '青樓'],
    SYS: ['熟練度', '聲望', '好感', '門路', '里程碑', '善惡', '+', '−', '%'],
    STR: {
      tab: '門路',
      empty: '還沒聽說什麼門路。多跟人閒談、上客棧聽傳聞、到處走走。',
      hint: ['好像還有些門路沒聽人說起。', '這一行還有不少門道。'],
      from: { self: '自己摸到的', see: '自己看見的', wake: '醒來時想到的', said: '{who}說的' },
      day: '第 {d} 日', no: '回絕過',
      yes: '說來聽聽', nope: '沒興趣',
      yesRes: '你記下了。', noRes: '你搖搖頭，那人也不多說。',
      gift: '{who}塞給你{item} ×{n}。',
      go: '目的地設在{where}。',
      menu: '引導', menuNote: { 0: '上門、傳聞帶路、門路頁全開', 1: '少說話（開局提示不出）；上門與傳聞照舊', 2: '只留門路頁：沒人上門、傳聞不帶路' },
    },
    WAYS: {},
  };

  // ---- DEV-GUIDE-b 開局、眼下、里程碑（3.5、3.6、第 6 節）；畫面與判斷在 js/guide_now.js ----
  Object.assign(D.GUIDE, {
    // 第 6 節介紹詞（製作人還沒選）：換 pick 就換掉標題畫面的副標；三句話版與一句話版先放著，給說明頁或之後的商店頁用
    INTRO: {
      pick: 0,
      title: ['天裂後第三年。<br>你只有一條命，這一輩子最後會刻成一塊墓碑。<br>世界不等你。每條路都有另一面。',
        '神掉下來以後，日子還得過。<br>採藥、打鐵、從軍、跑商，或者走進後巷。<br>你只有一輩子。',
        '天裂後第三年，灰窯鎮。<br>一個平民，一條命，一塊墓碑。'],
      one: ['神墜落後的第三年，你是一個平民，只有一條命；怎麼活由你，最後都刻在一塊墓碑上。',
        '採藥、打鐵、從軍、盜墓——在一個自己會動的志怪亂世裡過完一輩子，死了只剩一塊墓碑。',
        '一個平民，一輩子，一塊墓碑：救人的藥也能迷倒人，看你怎麼用。'],
    },
    // 6.3 說明頁第一屏（放在原本的說明之前）
    HELP: [['你是誰', '天裂後第三年的一個平民。素質全是 10，什麼都不會，做什麼就長什麼本事。'],
      ['怎麼活', '沒有人規定。鎮上的人採藥、挖礦、打獵、打鐵、當兵、跑買賣，也有人偷、劫、收贓、挖墳。記事的「門路」頁會記下你聽說過的事。'],
      ['要擔心什麼', '吃、住、錢，還有冬天。右欄的「眼下」會提醒你眼前最要緊的一兩件事。'],
      ['世界', '不等你。獸潮會來，季節會變，人會老會死、會換人，你做過的事會被記住。'],
      ['死了', '就死了。存檔刪除，留下一塊墓碑，寫你這一輩子走過的路。']],
    // 3.5.2 醒來面板：三件事、六條活法的第一步（way＝門路編號，DEV-GUIDE-c 登記之前沒有的就只設目的地）；不放暗路
    WAKE: {
      worry: [
        { k: '吃', text: '乾餅撐不了幾天。客棧一碗熱湯三兩。', go: { node: 'huiyao', bld: 'hy_inn' } },
        { k: '住', text: '天黑以前找地方睡。客棧一晚八兩；野外要有柴。', go: { node: 'huiyao', bld: 'hy_inn' } },
        { k: '錢', text: '六十兩花得很快。鎮衙的委託一天補三張。', go: { node: 'huiyao', bld: 'hy_board' } },
      ],
      lives: [
        { way: 'yi_cai', life: 'yi', plan: '去藥林採藥', text: '進藥林採止血草，賣給回春藥鋪；藥鋪的藥爐也借人用。', go: { node: 'qingwu' } },
        { way: 'jiang_ore', life: 'jiang', plan: '去廢礦挖鐵', text: '去廢礦挖鐵，賣給石記鐵鋪；老礦工在找人。', go: { node: 'chishi' } },
        { way: 'lie_hunt', life: 'lie', plan: '去獸徑打獵', text: '在獸徑打狼，皮子拿去皮匠鋪。', go: { node: 'kugu' } },
        { way: 'roam_board', life: 'roam', plan: '揭鎮衙的委託', text: '揭鎮衙的委託，一天三張。', go: { node: 'huiyao', bld: 'hy_board' } },
        { way: 'jun_dawn', life: 'jun', plan: '去渡陰關從軍', text: '去渡陰關，破曉募兵處收人，管飯。', go: { node: 'duyin', bld: 'dy_board' } },
        { way: 'shang_run', life: 'shang', plan: '跑兩鎮的買賣', text: '把灰窯的鹽和鐵背到渡陰關賣。', go: { node: 'duyin', bld: 'dy_market' } },
      ],
    },
    // 3.5.3 「眼下」四個小目標（做到時日誌一行）；3.5.4 三件事的提醒（紅字，每種每日最多一次）
    GOALS: [
      { text: '天黑前找個地方睡。', done: '天亮了。昨晚總算沒睡在路邊。', near: 'inn' },
      { text: '找一條能吃飯的路。', done: '總算有一條能吃飯的路了。' },
      { text: '攢點過冬的底子。', tip: '乾糧十份、柴五根、一件厚衣，或一個過冬的地方', done: '過冬的底子攢下了。', near: 'market' },
      { text: '活過第一個冬天。', done: '第一個冬天過去了。' },
    ],
    WARN: {
      food: { text: '肚子空了，身上沒吃的。', near: 'inn' },
      cold: { text: '冷得發抖，得生火或進屋。', near: 'inn' },
      bed: { text: '天快黑了，今晚睡哪？', near: 'inn' },
      money: { text: '錢快見底了。', near: 'board' },
    },
    // 3.6 里程碑：on 是達成條件（ev 事件＋where／fn、rank [會, 階]、rep、stat、day、deed、fn）；名稱是現有的階名
    // 「活過一年（121 日）」跟「活過第一個冬天」同一天（一年 120 日、冬是第四季），所以不另設 live_4
    // 標「c」的事件或判斷由 DEV-GUIDE-c 補（craft.done、grave.dig、explore.find、tradeRun、tradeBig）；DEV-GUIDE-c 已補上
    MILE: {
      live_1: { name: '活過第一夜', on: { day: 2 } },
      live_2: { name: '第一次露宿', on: { ev: 'time.slice', fn: 'campRest' } },
      live_3: { name: '活過第一個冬天', on: { day: 121 } },
      live_5: { name: '活過三年', on: { day: 361 } },
      roam_1: { name: '交出第一張委託', on: { ev: 'quest.claimed' } },
      roam_2: { name: '找到地圖上沒畫的地方', on: { ev: 'explore.find', where: { what: 'node' } } }, // c
      roam_3: { name: '清掉一座地城', on: { fn: 'dunClear' } },
      roam_4: { name: '破曉軍團認得你了', on: { rep: ['dawn', 20] } },
      roam_5: { name: '守住一次獸潮', on: { deed: 'hold_tide' } }, // 獸潮被擋下時 game.js worldTick 本來就發 law.deed hold_tide（玩家期間殺過野獸）
      yi_1: { name: '煉出第一爐藥', on: { fn: 'yaoMade' } },
      yi_2: { name: '採藥人', on: { rank: [['xuanhu'], 0] } },
      yi_3: { name: '治好第一個病人', on: { ev: 'heal.cured' } },
      yi_4: { name: '社徒', on: { rank: [['xuanhu'], 1] } },
      yi_5: { name: '藥師', on: { rank: [['xuanhu'], 2] } },
      jiang_1: { name: '挖出第一塊礦', on: { ev: 'gather.done', where: { kind: 'ore' } } },
      jiang_2: { name: '窯工・爐丁', on: { rank: [['yaobang', 'honglu'], 0] } },
      jiang_3: { name: '打出第一件落款的東西', on: { ev: 'craft.done', where: { signed: true } } }, // c
      jiang_4: { name: '把頭・匠徒', on: { rank: [['yaobang', 'honglu'], 1] } },
      jiang_5: { name: '窯頭・爐匠', on: { rank: [['yaobang', 'honglu'], 2] } },
      lie_1: { name: '剝下第一張皮', on: { ev: 'combat.win', fn: 'gotHide' } },
      lie_2: { name: '跟獵・學徒', on: { rank: [['shanlie', 'pijiang'], 0] } },
      lie_3: { name: '獵到第一頭異獸', on: { ev: 'combat.win', fn: 'rareKill' } },
      lie_4: { name: '獵手・皮匠', on: { rank: [['shanlie', 'pijiang'], 1] } },
      lie_5: { name: '老獵・老師傅', on: { rank: [['shanlie', 'pijiang'], 2] } },
      jun_1: { name: '入伍', on: { rank: [['dawn', 'warlord'], 0] } },
      jun_2: { name: '做完第一件軍令', on: { ev: 'route.jobDone', fn: 'milJob' } },
      jun_3: { name: '兵卒・營兵', on: { rank: [['dawn', 'warlord'], 1] } },
      jun_4: { name: '伍長', on: { rank: [['dawn', 'warlord'], 2] } },
      jun_5: { name: '什長', on: { rank: [['dawn', 'warlord'], 3] } },
      shang_1: { name: '第一趟倒賣有賺', on: { fn: 'tradeRun' } }, // c
      shang_2: { name: '天星商會認得你了', on: { rep: ['star', 10] } },
      shang_3: { name: '手上有過三百兩', on: { stat: ['maxSilver', 300] } },
      shang_4: { name: '一趟賺了一百兩', on: { fn: 'tradeBig' } }, // c
      shang_5: { name: '手上有過一千兩', on: { stat: ['maxSilver', 1000] } },
      an_1: { name: '第一次得手', on: { ev: 'black.steal', where: { ok: true } } },
      an_2: { name: '鬼市開門', on: { fn: 'guishi' } },
      an_3: { name: '黑水盟記得你了', on: { fn: 'blackRep' } },
      an_4: { name: '挖開第一座墳', on: { ev: 'grave.dig' } }, // c
      an_5: { name: '洗過一件贓', on: { deed: 'wash' } },
    },
    // 3.6 墓前那句話：依走得最遠的活法
    QUOTE: { yi: '救過的人比他自己活得久。', jiang: '他打的東西，大概還會再用很多年。', lie: '山裡的路他都認得，最後一條沒走回來。', jun: '旗還在城上，人已經不在了。',
      shang: '帳算得清楚，命沒算到。', roam: '哪裡有傳聞，哪裡就有他。', an: '沒人知道他到底拿走了多少。', live: '他只想好好活著，也真的活了一陣子。' },
    NOW_STR: {
      now: '眼下', fold: '收', open: '眼下 ▸', plan: '打算：{p}', hand: '交「{t}」', quest: '{t}',
      wakeHead: '{date}，第 {d} 日。', wakeWho: '你是{name}，{ident}，在{where}醒來。身上{silver}兩、{items}，{gear}。',
      worry: '先想三件事：', lives: '鎮上的人是這樣過日子的：', free: '你也可以什麼都不做，走著看。', out: '出門看看',
      again: '又是新的一世。', outShort: '出門', start: '起手', path: '走過的路', mile: '一生走過的路・{name}', epi: '一生走過的路：{lines}',
    },
  });

  // 傳聞多一類「門路」（3.3）：不佔 3 格、不會過期、沒有真假；nodes 空＝不會被其他題材的抽法抽到
  D.RUMOR.kinds.way = { name: '門路', nodes: [], text: [] };

  // ================= DEV-GUIDE-c 第一批 56 條（規格 5.1、5.2；a 包的 5 條測試用條目併進來） =================
  // 對過現在的程式（第十一波之後）：建築、職位、閒談第幾句、事件、旗標都存在；跟規格不同的地方寫在各條旁邊。
  // fn 判斷登記在 js/guide.js 的 SHL_GUIDE.FN（DEV-GUIDE-c 區塊）；guide.buy／guide.sell 是 guide.js 從成交前後的行囊差算出來的。
  // 同一條有「做到前一條」又有「上門」的，只留 next（上門的人永遠等不到「沒聽說」的那一刻）。
  const P = 'DEV-GUIDE-c';
  Object.assign(D.GUIDE.WAYS, {
    // ---- 過日子 ----
    live_bed: {
      life: 'live', sys: 'survival', pack: P,
      text: '天黑前找地方睡：客棧八兩，撿骨師的棚子六兩，窯工棚戶也有通鋪。', go: { node: 'huiyao', bld: 'hy_inn' },
      how: { see: { bld: 'hy_inn' } },
      done: { ev: 'time.slice', where: { rest: 'bed' } },
    },
    live_camp: {
      life: 'live', sys: 'camp', pack: P,
      text: '野外撿柴生火也能睡；下雨要搭油布棚。',
      how: { see: { fn: 'inWild' }, rumor: ['野外過夜，柴要先撿夠，火一滅人就凍醒。'] },
      done: { ev: 'time.slice', where: { rest: ['camp', 'cold'] } },
    },
    live_cook: {
      life: 'live', sys: 'craft_cook', pack: P,
      text: '客棧借灶一兩一次；生肉烤過再吃，才不鬧肚子。', go: { node: 'huiyao', bld: 'hy_inn' },
      need: { have: ['meat', 1] },
      how: { visit: { who: 'seat_hy_inn', at: 'bld', line: '生肉別直接啃，上回有個啃了三天沒下床。灶借你，一兩。', line2: '灶還空著，一兩。' } },
      done: { ev: 'craft.done', where: { sk: 'peng' } },
    },
    live_sick: {
      life: 'live', sys: 'sick', pack: P,
      text: '病了去藥鋪看診，症狀對了藥才好得快。', go: { node: 'huiyao', bld: 'hy_apoth' },
      how: { see: { fn: 'sickNow' }, talk: { npc: 'np_baizhu', i: 3 } },
      done: { ev: 'sick.cured' },
    },
    live_winter: {
      life: 'live', sys: 'season', pack: P,
      text: '入冬前囤乾糧、柴和厚衣；冬天柴價會漲。', go: { node: 'huiyao', bld: 'hy_market' },
      need: { day: 70 },
      how: {
        visit: { who: 'seat_hy_star', at: 'bld', line: '入冬柴價要漲一半。現在砍的柴，冬天就是銀子。', line2: '柴的事，想好了沒有？' },
        rumor: ['入冬以後柴價要漲一半，現在囤柴的人，冬天就不愁了。'],
      },
      done: { ev: 'guide.sell', where: { k: 'wood', season: 3 } }, // 規格「或活過冬」交給「眼下」與里程碑，這裡只算冬天賣柴
    },
    live_season: {
      life: 'live', sys: 'season', pack: P,
      text: '藥叢、礦、獸跡隨季節多少不同；換季那幾天市價最亂。',
      how: { see: { fn: 'seasonSeen' } },
      done: { fn: 'seasonFlip' },
    },
    rel_favor: {
      life: 'live', sys: 'favor', pack: P,
      text: '在一個地方常做好事，店家就算你便宜，也肯借你地方睡。',
      how: { see: { fn: 'favorKnown' } }, // 規格的客棧老闆上門：看見與上門是同一刻，上門永遠輪不到，只留看見
      done: { fn: 'favorKnown' }, // 任一地方到「熟面」（規格寫 shu；地方好感的階名現在是 known）
    },
    rel_known: {
      life: 'live', sys: 'npcb', pack: P,
      text: '常照顧同一家店，老闆會讓你借宿、賒帳。',
      how: { see: { fn: 'relKnown' } },
      done: { fn: 'relLodge' },
      next: ['rel_intro'],
    },
    rel_intro: {
      life: 'live', sys: 'npcb', pack: P,
      text: '熟人肯替你引薦，入門那一關省一半。',
      done: { fn: 'relIntro' }, // 讀 S.world.np.rel.intro[f]（npcb.js 寫 F.intro 的同一刻）
      next: ['rel_teach'],
    },
    rel_teach: {
      life: 'live', sys: 'npcb', pack: P,
      text: '老交情又是同門的，肯把方子傳給你。',
      done: { ev: 'npc.rel', where: { why: 'teach' } }, // 傳方子那一刻花人情（npcb.js 同時寫 F.taught）
    },

    // ---- 闖蕩 ----
    roam_board: {
      life: 'roam', sys: 'quest', pack: P,
      text: '鎮衙的委託板一天補三張，過期就撕。', go: { node: 'huiyao', bld: 'hy_board' },
      how: { see: { bld: 'hy_board' }, talk: { npc: 'np_zhou', i: 0 } },
      done: { ev: 'quest.claimed' },
    },
    roam_rumor: {
      life: 'roam', sys: 'rumor', pack: P,
      text: '客棧每天第一則傳聞免費；真假自己判斷，查一查才知道。', go: { node: 'huiyao', bld: 'hy_inn' },
      how: { talk: { npc: 'np_liu', i: 0 } },
      done: { ev: 'rumor.done' },
    },
    roam_explore: {
      life: 'roam', sys: 'explore', pack: P,
      text: '每個地方都能翻找；有些地方不在地圖上，要找。',
      how: { see: { fn: 'inWild' }, rumor: ['岔口和腐骨沼那一帶，有些地方地圖上沒畫，得自己去翻。'] },
      done: { ev: 'explore.find', where: { what: 'node' } },
    },
    roam_dun: {
      life: 'roam', sys: 'dun', pack: P,
      text: '亂葬古窯的懸賞掛了半年，裡頭爬出來的都是鎮上的人。', go: { node: 'guyao' },
      how: { talk: { npc: 'np_zhou', i: 3 } },
      done: { fn: 'dunClear' },
    },
    roam_crow: {
      life: 'roam', sys: 'crow', pack: P,
      text: '見聞說給鴉首聽，鴉衛給賞；鴉巢在岔口枯樹那邊。', go: { node: 'yachao', bld: 'yc_nest' },
      how: {
        talk: { npc: 'np_yabo', i: 3 },
        visit: { who: '一個披鴉羽的人', at: 'road', line: '你身上有霧的味道，也有故事的味道。鴉首收這個，岔口枯樹往裡走。', line2: '鴉首還在等你的故事。' },
      },
      done: { fn: 'reported' },
    },
    roam_dyn: {
      life: 'roam', sys: 'dyn', pack: P,
      text: '流寇營、獸巢會自己冒出來；剿了有賞。',
      how: { see: { fn: 'dynSeen' } }, // 現有的 site 傳聞講到、或地圖上出現了，就算看見
      done: { ev: 'dyn.cleared', where: { by: 'player' } },
    },
    roam_beast: {
      life: 'roam', sys: 'rumor', pack: P,
      text: '異獸的皮和內丹值大錢。',
      how: { see: { fn: 'beastRumor' } }, // 現有的 beast 傳聞進了記事就算
      done: { fn: 'rareKill' },
    },
    roam_tide: {
      life: 'roam', sys: 'tide', pack: P,
      text: '獸潮來的時候鎮口要人，幫忙的有賞。',
      how: { talk: { npc: 'np_zhou', i: 2 }, rumor: ['獸潮一來，鎮口就要人；守住了，委託板有賞。'] }, // 規格的百夫長上門要「獸潮前一日」當條件，會連閒談一起擋掉；前一日的提醒交給現有的通風報信（rel_inform）
      done: { deed: 'hold_tide' },
    },
    roam_bone: {
      life: 'roam', sys: 'bone', pack: P,
      text: '撿骨師營地賣撿來的裝備，沒鑑定，便宜。', go: { node: 'shigu', bld: 'sg_tent' },
      how: { rumor: ['撿骨師那裡的刀，十把有一把是好的，看你眼力。'] },
      done: { ev: 'guide.buy', at: 'sg_tent' },
    },
    rel_inform: {
      life: 'roam', sys: 'npcb', pack: P,
      text: '跟里正、百夫長、酒保熟了，有事他們會先跟你說。',
      how: { see: { fn: 'informed' } },
      done: { fn: 'informed' },
    },

    // ---- 行醫（5.1） ----
    yi_cai: {
      life: 'yi', sys: 'gather', pack: P,
      text: '青霧藥林的止血草、清心葉，回春藥鋪收。', go: { node: 'qingwu', bld: 'hy_apoth' },
      how: { talk: { npc: 'np_baizhu', i: 0 }, see: { bld: 'hy_apoth' } },
      done: { ev: 'gather.done', where: { item: ['herb_zx', 'leaf_qx'] } },
    },
    yi_lu: {
      life: 'yi', sys: 'craft', pack: P,
      text: '藥鋪的藥爐借人用，兩株止血草熬一瓶金創藥水。', go: { node: 'huiyao', bld: 'hy_apoth' },
      need: { have: ['herb_zx', 2] },
      how: {
        visit: { who: 'seat_hy_apoth', at: 'bld', line: '草帶回來了？爐子空著，自己熬一瓶看看。火別太大。', line2: '爐子還空著。' },
        talk: { npc: 'np_baizhu', i: 2 },
      },
      done: { ev: 'craft.done', where: { sk: 'yao' } },
    },
    yi_she: {
      life: 'yi', sys: 'route', pack: P,
      text: '交六株止血草，入懸壺社；藥鋪收價好些，還能跟著看病人。', go: { node: 'huiyao', bld: 'hy_apoth' },
      need: { did: ['yi_lu'], notIn: 'xuanhu' },
      how: { visit: { who: 'seat_hy_apoth', at: 'bld', line: '手還算穩。社裡缺採藥的，六株止血草當見面禮，我替你記名。', line2: '社裡還缺人，止血草帶來就行。' } },
      done: { rank: ['xuanhu', 0] },
      next: ['yi_jiu'],
    },
    yi_jiu: {
      life: 'yi', sys: 'route_heal', pack: P,
      text: '社裡的人替病患下藥，收診金；看症狀挑藥性。', go: { node: 'huiyao', bld: 'hy_apoth' },
      need: { did: ['yi_lu'] },
      how: { rumor: ['回春藥鋪門口排了一早上的人，藥師一個人看不過來。'] },
      done: { ev: 'heal.cured' },
    },
    yi_jun: {
      life: 'yi', sys: 'route_heal', pack: P,
      text: '破曉營傷兵帳缺會包紮的人，獸潮那幾天更缺。', go: { node: 'poxiao', bld: 'px_medic' },
      need: { did: ['yi_lu'] },
      how: {
        rumor: ['破曉營缺會包紮的人，傷兵帳的醫官三天沒睡了。'],
        visit: { who: 'seat_px_medic', at: 'bld', line: '金創藥水？營裡有多少要多少。你會看傷的話，帳裡還有位子。', line2: '帳裡還缺人手。' },
      },
      done: { ev: 'heal.cured', at: 'px_medic' },
    },
    yi_hei: {
      life: 'yi', sys: 'black', pack: P, dark: true,
      text: '岔口黑攤收金創藥水，比藥鋪多給三成，不問來路。', go: { node: 'heitan', bld: 'heitan_0' },
      need: { did: ['yi_lu'], have: ['pot_hp', 3], day: 7 },
      how: {
        visit: { who: '一個攤主的夥計', at: 'road', line: '路邊一個人攔住你，眼睛看著你腰上的藥瓶：「這種的還有嗎？藥鋪給多少，岔口那邊多給三成。」', line2: '「岔口那邊還在收藥。話我帶到了。」' },
        rumor: ['岔口黑攤那個攤主，最近專收金創藥水，給的價藥鋪眼紅。'],
      },
      done: { ev: 'guide.sell', at: 'heitan_0', where: { k: 'pot_hp' } }, // 規格寫 fence_sell；黑攤收藥記的是 aid_bandit（在 black_data.js 載入時補進善惡表，tests/e2e-devfixplay.js [26] 有驗），這裡直接聽成交
    },
    yi_mh: {
      life: 'yi', sys: 'craft', pack: P, dark: true,
      text: '鬼面蕈配酒煉成，下在酒食裡，人睡四個時辰；後巷的鬼市收。', go: { node: 'houxiang', bld: 'houxiang_0' },
      need: { did: ['yi_lu'], day: 10 },
      how: { rumor: ['後巷有人收蒙汗藥，一份三十多兩，不問做什麼用。'] }, // 規格的「乞兒版」不寫：乞兒是孩童
      done: { ev: 'craft.done', where: { out: 'r_mh' } },
      next: ['yi_xia'],
    },
    yi_xia: {
      life: 'yi', sys: 'black', pack: P, dark: true,
      text: '偷東西、扒錢袋之前把蒙汗藥下在茶裡，手腳快得多。',
      how: { see: { btn: 'black-drug' } },
      done: { ev: 'black.steal', where: { ok: true, drug: true } },
    },

    // ---- 匠作 ----
    jiang_ore: {
      life: 'jiang', sys: 'gather', pack: P,
      text: '赤石廢礦挖粗鐵、赤銅；石記鐵鋪收得比商號高。', go: { node: 'chishi', bld: 'hy_smith' },
      how: { talk: { npc: 'np_shigan', i: 0 } },
      done: { ev: 'gather.done', where: { kind: 'ore' } },
    },
    jiang_kiln: {
      life: 'jiang', sys: 'route', pack: P,
      text: '老礦工那邊收人入窯幫，礦料差事不斷。', go: { node: 'huiyao' },
      need: { did: ['jiang_ore'], notIn: 'yaobang' },
      how: { visit: { who: 'seat_hy_miner', at: 'town', line: '手上的繭是新的。窯幫缺人，想跟就說一聲。', line2: '窯幫還缺人。' } },
      done: { rank: ['yaobang', 0] },
      next: ['jiang_vein'],
    },
    jiang_vein: {
      life: 'jiang', sys: 'route_kiln', pack: P,
      text: '窯幫的人會探新礦脈，好脈一挖好幾天。', go: { node: 'chishi' },
      done: { fn: 'probed' },
    },
    jiang_forge: {
      life: 'jiang', sys: 'route_forge', pack: P,
      text: '入洪爐會才能用鐵鋪的鍛爐，自己打兵器。', go: { node: 'huiyao', bld: 'hy_smith' },
      need: { notIn: 'honglu', have: ['ore_fe', 2] }, // 規格礦 ×4；挖一趟就有的量
      how: { visit: { who: 'seat_hy_smith', at: 'bld', line: '礦是好礦，賣給我可惜。入會，爐子給你用。', line2: '爐子還給你留著。' } },
      done: { rank: ['honglu', 0] },
    },
    jiang_sign: {
      life: 'jiang', sys: 'fame', pack: P,
      text: '自己打的東西可以刻上名字，名字越響越值錢。', go: { node: 'huiyao', bld: 'hy_smith' },
      need: { rank: ['honglu', 1] },
      how: { visit: { who: 'seat_hy_smith', at: 'bld', line: '打得不錯。刻個名字吧，往後有人認。' } },
      done: { ev: 'craft.done', where: { signed: true } },
    },
    jiang_rush: {
      life: 'jiang', sys: 'dyn_town', pack: P,
      text: '獸潮前軍械坊急收兵器，價錢好。', go: { node: 'huiyao', bld: 'hy_smith' },
      how: { see: { fn: 'armsRush' } },
      done: { fn: 'armsGiven' },
    },

    // ---- 山獵 ----
    lie_hunt: {
      life: 'lie', sys: 'hunt', pack: P,
      text: '獸徑的狼、山豬，皮子皮匠鋪收，肉軍需帳收。', go: { node: 'kugu' },
      how: { talk: { npc: 'np_suanpan', i: 0 } },
      done: { fn: 'gotHide' },
    },
    lie_meng: {
      life: 'lie', sys: 'route_hunt', pack: P,
      text: '獸徑邊上的獵棚收跟獵的。', go: { node: 'liepeng', bld: 'liepeng_0' },
      need: { notIn: 'shanlie' },
      how: {
        rumor: ['獸徑邊上有個獵棚，山獵盟的人在那裡收跟獵的。'],
        visit: { who: '一個背弓的獵戶', at: 'road', line: '一個人追獸容易被獸追。獵棚那邊在收人。', line2: '獵棚還在收人。' },
      },
      done: { rank: ['shanlie', 0] },
      next: ['lie_trap'],
    },
    lie_trap: {
      life: 'lie', sys: 'route_hunt', pack: P,
      text: '捕獸夾下在獸跡上，夾到的先失了腳步；獵棚有賣夾子。', go: { node: 'kugu' },
      done: { fn: 'trapSet' },
    },
    lie_skin: {
      life: 'lie', sys: 'route_leather', pack: P,
      text: '三張生皮硝一張熟皮；入皮匠行才能用皮架。', go: { node: 'huiyao', bld: 'hy_leather' },
      need: { notIn: 'pijiang' },
      how: {
        talk: { npc: 'np_pijiang', i: 0 },
        visit: { who: 'seat_hy_leather', at: 'bld', line: '皮放三天就臭。入行的話，皮架借你，硝的手藝我教。', line2: '皮架還空著。' },
      },
      done: { rank: ['pijiang', 0] },
    },
    lie_odd: {
      life: 'lie', sys: 'route_hunt', pack: P,
      text: '山獵盟有異獸獵單，內丹與異獸皮另有人收。', go: { node: 'liepeng', bld: 'liepeng_0' },
      need: { rank: ['shanlie', 1] },
      how: { visit: { who: 'bld:liepeng_0', at: 'bld', line: '有張單子，赤鬃的。你接不接得下？', line2: '赤鬃那張單子還掛著。' } },
      done: { fn: 'rareKill' },
    },

    // ---- 從軍 ----
    jun_dawn: {
      life: 'jun', sys: 'mil', pack: P,
      text: '渡陰關破曉募兵處收人，管飯，十日一餉。', go: { node: 'duyin', bld: 'dy_board' },
      need: { day: 3, notIn: 'main', fn: 'poor' },
      how: {
        visit: { who: 'seat_dy_recruit', at: 'bld', line: '吃不上飯？當兵管飯。名字報上來。', line2: '名冊還開著。' },
        rumor: ['渡陰關的破曉募兵處還在收人，吃不上飯的去了起碼有口飯。'], // 規格只有醒來面板與上門；加一句傳聞，不在渡陰關的人也聽得到
      },
      done: { rank: ['dawn', 0] },
      next: ['jun_line', 'jun_order'],
    },
    jun_tiger: {
      life: 'jun', sys: 'mil', pack: P,
      text: '鎮衙替白虎軍徵民伕，收稅查貨，餉不多，油水多。', go: { node: 'huiyao', bld: 'hy_board' },
      how: { see: { bld: 'hy_board' }, rumor: ['白虎軍的民伕，上卡查貨，十車裡總有一車要打點。'] },
      done: { rank: ['warlord', 0] },
      next: ['jun_line', 'jun_order'],
    },
    jun_line: {
      life: 'jun', sys: 'mil', pack: P,
      text: '獸潮時在營的人上牆，三波，醫官每波前替你包紮。',
      done: { fn: 'line3' },
    },
    jun_order: {
      life: 'jun', sys: 'mil', pack: P,
      text: '在營的人每三日當值，另有軍令可接。', go: { node: 'poxiao', bld: 'px_board' },
      done: { ev: 'route.jobDone', where: { f: ['dawn', 'warlord'] } },
    },

    // ---- 跑商 ----
    shang_run: {
      life: 'shang', sys: 'trade', pack: P,
      text: '灰窯的粗鹽、生鐵背到渡陰關能多賣；回程帶山藥、燻皮。', go: { node: 'duyin', bld: 'dy_market' },
      how: { talk: { npc: 'np_qian', i: 1 } },
      done: { fn: 'tradeRun' },
    },
    shang_star: {
      life: 'shang', sys: 'favor', pack: P,
      text: '常在天星的號子買賣，商會給折扣、多上貨。', go: { node: 'duyin', bld: 'dy_market' },
      need: { rep: ['star', 3] }, // 規格「成交 5 次」：成交就漲天星的人情，用 3 點近似
      how: { visit: { who: 'seat_dy_star', at: 'bld', line: '客人常來。敝號記得常來的人。' } },
      done: { fn: 'star10' },
    },
    shang_peddler: {
      life: 'shang', sys: 'peddler', pack: P,
      text: '驛站的行商每天換貨，野外有時也碰得到流浪商人。', go: { node: 'yizhan', bld: 'yz_peddler' },
      how: { see: { node: 'yizhan' }, rumor: ['驛站那個天星行商每天換一批貨，有些東西鎮上買不到。'] }, // 模擬：趕路經過驛站不算到，光靠看見永遠沒人聽說，補一句傳聞
      done: { ev: 'guide.buy', at: 'yz_peddler' }, // 規格的 peddler.buy 是野外的流浪商人；指向是驛站，就算在驛站行商買到
    },
    shang_salt: {
      life: 'shang', sys: 'black', pack: P, dark: true,
      text: '走鹽驢的路往關裡送貨，不過關稅。', go: { node: 'yanlupeng', bld: 'yanlupeng_0' },
      how: { see: { fn: 'yanlu' } }, // 黑攤的口信、酒肆打聽〈鹽驢〉：black.js unlockYanlu 直接 hear
      done: { ev: 'shop.trade', at: 'yanlupeng_0' }, // 規格寫 deed smuggle：走私只有被查到才算，沒有成功的事件；改成在鹽驢棚成交
    },

    // ---- 暗路 ----
    an_steal: {
      life: 'an', sys: 'black', pack: P, dark: true,
      text: '店裡趁掌櫃不注意能順東西；被看見就是盤查。',
      need: { day: 3 },
      how: { see: { btn: 'black-steal' } },
      done: { ev: 'black.steal', where: { ok: true } },
    },
    an_pick: {
      life: 'an', sys: 'black', pack: P, dark: true,
      text: '街上人多的時候扒錢袋，一天一次。',
      need: { day: 3 },
      how: { see: { btn: 'black-pick' } },
      done: { ev: 'black.steal', where: { ok: true, bid: null } },
    },
    an_stall: {
      life: 'an', sys: 'black', pack: P, dark: true,
      text: '岔口黑攤收來路不明的東西，不問。', go: { node: 'heitan', bld: 'heitan_0' },
      how: { see: { fn: 'stallKnown' }, rumor: ['岔口那個攤子，收的東西都沒有主人。'] },
      done: { deed: 'fence_sell', at: 'heitan' },
    },
    an_guishi: {
      life: 'an', sys: 'black', pack: P, dark: true,
      text: '天黑以後，渡陰關後巷，敲沒有招牌的門。', go: { node: 'houxiang', bld: 'houxiang_0' },
      how: { see: { fn: 'guishiKnown' } }, // 口信由 black.js checkUnlock 直接 hear
      done: { ev: 'shop.trade', at: 'houxiang_0' },
      next: ['an_wash'],
    },
    an_wash: {
      life: 'an', sys: 'black', pack: P, dark: true,
      text: '鬼市的牙郎能洗掉貨上的記號，幾天後才拿得回來。', go: { node: 'houxiang', bld: 'houxiang_0' },
      done: { deed: 'wash' },
    },
    an_ambush: {
      life: 'an', sys: 'black', pack: P, dark: true,
      text: '野外路段能埋伏過路的人，白天才有人走。',
      how: { see: { btn: 'black-ambush' }, rumor: ['官道那段最近常有人蹲在路邊等商隊。'] },
      done: { deed: 'rob' },
    },
    an_grave: {
      life: 'an', sys: 'grave', pack: P, dark: true,
      text: '窯外墳場的新墳有陪葬；帶鐵鏟，挑沒人的時候。', go: { node: 'guyao' },
      need: { day: 10 },
      how: { see: { btn: 'grave-yard' }, rumor: ['窯外墳場這個月添了兩座新墳，聽說陪葬是銅的。'] },
      done: { ev: 'grave.dig' },
      next: ['an_ferry', 'an_tomb'],
    },
    an_ferry: {
      life: 'an', sys: 'grave', pack: P, dark: true,
      text: '腐骨沼的渡口有人收墓裡的東西。', go: { node: 'fuzhao' },
      done: { ev: 'guide.sell', at: 'dukou_0' },
    },
    an_tomb: {
      life: 'an', sys: 'grave', pack: P, dark: true,
      text: '無名古塚裡有前人挖的盜洞。', go: { node: 'guzhong' },
      how: { see: { node: 'guzhong' } },
      done: { ev: 'grave.dig', where: { kind: 'tomb' } },
    },
  });
})();
