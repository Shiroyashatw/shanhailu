/* 《山海錄》DEV-GUIDE-a 引導與門路的資料（規格 docs/specs/SPEC-GUIDE.md 第 4 節）
 * D.GUIDE.WAYS：一條門路一筆（格式見 4.1）。之後各包在自己的資料檔登記：Object.assign(D.GUIDE.WAYS, {...}) 或 SHL_GUIDE.add({...})（4.6）。
 *   本檔要在 data.js 之後、各系統資料檔之前載入，讓它們載入時就找得到 D.GUIDE（例：casino_data.js 的 D.CASINO_WAYS）。
 * 本包只放 5 條測試用條目（醫術線的前段、匠作線的前段、一條暗路）；第一批 56 條由 DEV-GUIDE-c 補。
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
    // 標「c」的事件或判斷由 DEV-GUIDE-c 補（craft.done、grave.dig、explore.find、tradeRun、tradeBig）；補上前這幾階不會達成
    MILE: {
      live_1: { name: '活過第一夜', on: { day: 2 } },
      live_2: { name: '第一次露宿', on: { ev: 'time.slice', fn: 'campRest' } },
      live_3: { name: '活過第一個冬天', on: { day: 121 } },
      live_5: { name: '活過三年', on: { day: 361 } },
      roam_1: { name: '交出第一張委託', on: { ev: 'quest.claimed' } },
      roam_2: { name: '找到地圖上沒畫的地方', on: { ev: 'explore.find', where: { what: 'node' } } }, // c
      roam_3: { name: '清掉一座地城', on: { fn: 'dunClear' } },
      roam_4: { name: '破曉軍團認得你了', on: { rep: ['dawn', 20] } },
      roam_5: { name: '守住一次獸潮', on: { deed: 'hold_tide' } }, // c：守城還沒有 law.deed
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

  // ---- 5 條測試用條目（內容照 5.1、5.2；DEV-GUIDE-c 可直接沿用或改寫） ----
  Object.assign(D.GUIDE.WAYS, {
    yi_cai: {
      life: 'yi', sys: 'gather', pack: 'DEV-GUIDE-a',
      text: '青霧藥林的止血草、清心葉，回春藥鋪收。', go: { node: 'qingwu', bld: 'hy_apoth' },
      how: { talk: { npc: 'np_baizhu', i: 0 }, see: { bld: 'hy_apoth' } },
      done: { ev: 'gather.done', where: { item: ['herb_zx', 'leaf_qx'] } },
    },
    yi_lu: {
      life: 'yi', sys: 'craft', pack: 'DEV-GUIDE-a',
      text: '藥鋪的藥爐借人用，兩株止血草熬一瓶金創藥水。', go: { node: 'huiyao', bld: 'hy_apoth' },
      need: { have: ['herb_zx', 2] },
      how: {
        visit: { who: 'seat_hy_apoth', at: 'bld', line: '草帶回來了？爐子空著，自己熬一瓶看看。火別太大。', line2: '爐子還空著。' },
        talk: { npc: 'np_baizhu', i: 2 },
      },
      done: { stat: ['crafts', 1] }, // shortcut: 還沒有 craft.done 事件（DEV-GUIDE-c 補），先看合成次數
    },
    yi_hei: {
      life: 'yi', sys: 'black', pack: 'DEV-GUIDE-a', dark: true,
      text: '岔口黑攤收金創藥水，比藥鋪多給三成，不問來路。', go: { node: 'heitan' },
      need: { did: ['yi_lu'], have: ['pot_hp', 3], day: 7 },
      how: {
        visit: { who: '一個攤主的夥計', at: 'road', line: '路邊一個人攔住你，眼睛看著你腰上的藥瓶：「這種的還有嗎？藥鋪給多少，岔口那邊多給三成。」', line2: '「岔口那邊還在收藥。話我帶到了。」' },
        rumor: ['岔口黑攤那個攤主，最近專收金創藥水，給的價藥鋪眼紅。'],
      },
      done: { deed: 'fence_sell' },
    },
    jiang_ore: {
      life: 'jiang', sys: 'gather', pack: 'DEV-GUIDE-a',
      text: '赤石廢礦挖粗鐵、赤銅；石記鐵鋪收得比商號高。', go: { node: 'chishi', bld: 'hy_smith' },
      how: { talk: { npc: 'np_shigan', i: 0 } },
      done: { ev: 'gather.done', where: { kind: 'ore' } },
    },
    jiang_kiln: {
      life: 'jiang', sys: 'route', pack: 'DEV-GUIDE-a',
      text: '老礦工那邊收人入窯幫，礦料差事不斷。', go: { node: 'huiyao' },
      need: { did: ['jiang_ore'], notIn: 'yaobang' },
      how: { visit: { who: 'seat_hy_miner', at: 'town', line: '手上的繭是新的。窯幫缺人，想跟就說一聲。', line2: '窯幫還缺人。' } },
      done: { rank: ['yaobang', 0] },
    },
  });
})();
