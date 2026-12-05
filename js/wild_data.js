/* 《山海錄》野外地點的特產、分店的本地貨、風物冊（DEV-WILD-a；依據 docs/specs/SPEC-WILD.md v0.1 a 期、docs/specs/handoff/DEV-WILD-a.md）
 * 一個地點一張表：D.WILD.LOCS[地點]。之後開新地點只填這張表（規則在 js/wild.js）。
 *   stay   常駐特產（物品 id，給風物冊列名字）
 *   spawns 時令特產：CD.SPAWNS 的 id → 還沒發現時風物冊那一格的提示句
 *   skill  本事才看得到的點：prof 技藝（到 D.WILD.N.skillLv 才出現）、point 採集點（不進 D.WILDS[地點].points）、hint 沒發現時的提示句
 *   points 常駐的額外點（同樣不進 D.WILDS[地點].points：委託、山獵盟、季節、指引會直接讀那個陣列）
 *   shops  分店（建築 id）：local 本地貨、cap 每日收購上限（兩）。哪家店架上有賣的東西不算本地貨（js/wild.js localOf：免得買來轉賣）
 * 採集點的 pick 欄：撿東西的點（不是採藥），採到的是無主包袱，值是品級。
 *   flag   主打（DEV-WILD-b）：x、y 場景上的位置；prof 定級別的技藝；foes 三級的陣容 [敵人, hpMult]；win 動手贏了（× 級別）；fixed 【新】每一輪固定 1 份；
 *          soft 不打的拿法（chk 檢定 [技藝, 底, 係數, 下限, 上限]，沒有＝不用檢定；got × 級別）；caravan＝岔口的大商隊（買賣＋護送，見 N.flag.caravan）
 * 標「初值」的數字都是手算初值，未驗算。名稱都是暫名。
 * 本檔在 js/craft_fu.js 之後、js/craft.js 之前載入：新物品、行情、類別、條件採集點、藥性、味性併進 SHL_DATA／SHL_CRAFT_DATA。
 */
'use strict';

(function () {
  const D = window.SHL_DATA, C = window.SHL_CRAFT_DATA;

  // ================= 新物品 =================
  const ITEMS = {
    che_qian: { name: '車前草', g: '車', wt: 1, stack: 10, type: 'mat', dl: 5, desc: '長在車轍邊的草，春夏才有。野徑岔口獨有。' },
    shuang_ling: { name: '霜苓', g: '苓', wt: 1, stack: 10, type: 'mat', dl: 5, desc: '下過霜才挖得到的塊根。青霧藥林獨有。' },
    gu_rong: { name: '骨茸', g: '茸', wt: 1, stack: 10, type: 'mat', dl: 5, desc: '長在枯骨上的白茸，天冷才長。枯骨獸徑獨有。' },
    wu_yin: { name: '霧隱草', g: '隱', wt: 1, stack: 10, type: 'mat', dl: 30, grade: 'blue', desc: '長在霧帶裡，跟霧一個顏色。懂藥的人才認得出來。' },
    king_fang: { name: '獸王牙', g: '牙', ic: 'fx_claw', wt: 1, stack: 10, type: 'mat', desc: '帶群的異獸才長得出這樣的牙。一輪只得一顆。山獵盟的獵棚收。' }, // DEV-WILD-b
    wu_xin_zhi: { name: '霧心芝', g: '芝', ic: 'red_zhi', wt: 1, stack: 10, type: 'mat', grade: 'rare', desc: '霧心開的時候才採得到的芝。青霧藥林的藥農收。' }, // DEV-WILD-b
    road_pack: { name: '無主包袱', g: '袱', ic: 'parcel', wt: 1, stack: 5, type: 'goods', open: true, desc: '過路人掉的、丟的。點一下打開，裡面是什麼看運氣；不打開也能拿去岔口黑攤賣。' },
  };
  const PRICES = { // 初值：三樣時令草和薄荷、薑根同一級；霧隱草比麻沸花高一點；包袱約 4 兩；獸王牙＝內丹的一半；霧心芝比赤芝貴三成
    huiyao: { che_qian: 3, shuang_ling: 4, gu_rong: 4, wu_yin: 6, road_pack: 4, king_fang: 19, wu_xin_zhi: 16 },
    duyin: { che_qian: 3, shuang_ling: 4, gu_rong: 4, wu_yin: 7, road_pack: 4, king_fang: 27, wu_xin_zhi: 20 },
  };
  const ITEM_CLASS = { che_qian: 'herb', shuang_ling: 'herb', gu_rong: 'herb', wu_yin: 'herb', king_fang: 'beast', wu_xin_zhi: 'herb' };
  // 時令特產（照 js/craft_cook.js 的做法同時加 SPAWNS 與 SPAWN_POS，順序對得上；位置不跟既有的點、營火重疊）
  const SPAWNS = [
    { id: 'cs_cheqian', item: 'che_qian', at: ['chakou'], max: 2, when: { season: [0, 1] } },
    { id: 'cs_shuangling', item: 'shuang_ling', at: ['qingwu'], max: 2, when: { season: [3] } },
    { id: 'cs_gurong', item: 'gu_rong', at: ['kugu'], max: 2, when: { season: [3] } },
  ];
  const SPAWN_POS = { chakou: [[700, 150]], qingwu: [[110, 120]], kugu: [[120, 110]] };
  // 煉藥的藥性（不超過薄荷、薑根那一級：主性 2、副性 1）；霧隱草良品起
  // 霧心芝（DEV-WILD-b）：跟赤芝（補 3、生肌 2）同一級，副性換成靈（生肌當主性會一鍋回幾百血，太強）
  const YAO = { che_qian: [['zhixue', 2], ['liang', 1]], shuang_ling: [['anshen', 2], ['bu', 1]], gu_rong: [['nuan', 2], ['shengji', 1]], wu_yin: [['anshen', 2], ['ling', 1]], wu_xin_zhi: [['bu', 3], ['ling', 2]] };
  // 烹食的味性（三樣時令草下得了鍋；霧隱草不給）
  const PENG = { che_qian: [['liang', 1], ['xian', 1]], shuang_ling: [['bao', 2], ['bu', 1]], gu_rong: [['nuan', 1], ['bu', 1]] };

  // ================= 規則的數字（初值） =================
  const N = {
    local: 1.3, other: 0.9,           // 本地貨收價 ×1.3；同類但不是本地貨 ×0.9
    skillLv: 50,                      // 本事才看得到的點：技藝到 50
    bigLv: [25, 50, 75], bigP: [0.1, 0.2, 0.3], bigName: '大', // 追蹤到 25／50／75：追到「大的」機率（只對野獸）
    pick: { hours: 0.5, fat: 1 },     // 翻路邊、挖暗記：半小時
    // 主打（DEV-WILD-b，初值）：天數一律世界擲骰 [最少, 最多]
    flag: {
      first: [3, 4, 3],               // 開新局（舊存檔從當天起算）：第 k 個地點的第一次前兆在第 3 + 4k + (0～2) 天
      omen: [1, 2], on: [3, 5], cool: [10, 20],
      tierSkill: [25, 50], tierDay: [30, 90], // 技藝 <25／25–49／≥50；遊戲過了 <30／30–89／≥90 天；取高的
      softH: 1, softFat: 2,           // 不打的拿法：1 小時
      caravan: { mark: 1.2, buyMul: 1.5, buyN: 2, buyCap: [3, 5, 8], escortH: 3, escortSilver: [20, 40, 60],
        // 貨：[物品, 一級／二級／三級的件數]（0＝這一級不上架）。價錢＝店價（沒店賣的取灰窯行情 ×1.8，同流浪商人）× mark，不吃議價
        goods: [['stove_bronze', [1, 1, 2]], ['gu_page', [1, 2, 3]], ['snake_skin', [3, 4, 6]], ['beast_gall', [0, 2, 4]], ['blood_moss', [0, 0, 3]]] },
    },
    // 本地委託（DEV-WILD-c，初值）：每 every 天換一輪；每間 n 張（世界擲骰），自己人以上多一格；銀兩＝委託板同樣內容 × pay
    wq: { every: 3, n: [1, 2], days: 3, pay: 0.65, minPrice: 2, fav: 2, favFlag: 3, flagPay: 1.5, sellFav: 0.5,
      mult: { known: 1.35, kin: 1.4, grace: 1.45 },       // 本地貨收價跟著好感（上限 ×1.45）
      rival: { liepeng: 'xunshou', xunshou: 'liepeng' },  // 此消彼長（只算本地委託、本地事件、賣本地貨）
      find: { h: 1, fat: 2, chk: ['tanyou', 0.35, 0.008, 0.1, 0.9], pay: 12 },
      guardH: 4,                                          // 守：在那間店睡滿 4 小時，醒來來一波
      incense: 1 },                                       // 小祠熟面：每天討一炷香
    // 本地事件（DEV-WILD-c，初值）：first 開局（或舊存檔第一次換日）起算第一次；every 之後每次；dur 持續；bad 不管的後果；after 主打結束後幾天
    ev: { first: [6, 20], every: [15, 25], dur: 2, bad: 4, after: 2, searchH: 2, searchFat: 4,
      talk: ['shuo', 0.35, 0.008, 0.1, 0.9], search: ['tanyou', 0.35, 0.008, 0.1, 0.9], talkFee: 5, joinPay: 8, helpPay: 9, gift: [['antidote', 2]],
      fav: { win: 5, talk: 3, join: -8, found: 5, relic: 2, force: 3 }, gateFoes: ['bandit', 'bandit'], extortFoes: ['bandit', 'bandit'], badBuy: 0.9 },
  };
  // 無主包袱的內容（從現有便宜東西挑；[物品或 '$' 銀兩, 數量, 權重]）。凡品平均約 2.9 兩、良品約 6.1 兩，都低於拿去黑攤賣的價（約 5、8 兩）
  const PACK = {
    white: [['bread', 2, 3], ['tea', 2, 2], ['salt', 1, 2], ['tinder', 1, 2], ['wood', 2, 2], ['ration', 1, 2], ['$', 3, 2], ['$', 5, 1], ['dogtag', 1, 1]],
    blue: [['ration', 2, 3], ['salt', 2, 2], ['tinder', 2, 2], ['$', 8, 2], ['$', 12, 1], ['dogtag', 1, 2], ['antidote', 1, 2], ['pot_hp', 1, 2]],
  };

  const LOCS = {
    chakou: {
      stay: ['herb_zx', 'road_pack'],
      spawns: { cs_yecai: '路邊的人說，天暖的時候這裡長得出能吃的東西。', cs_ginger: '天一冷，路邊有人蹲著挖東西。', cs_snowwater: '下雪的日子，這裡什麼都是白的。', cs_cheqian: '車轍邊的草，暖起來才冒。' },
      skill: { prof: 'zong', point: { id: 'w_mark', kind: 'herb', pick: 'blue', max: 1, x: 560, y: 110, label: '暗記' }, hint: '追蹤的本事夠了，會在這裡看出別的東西。' },
      points: [{ id: 'w_road', kind: 'herb', pick: 'white', max: 1, x: 690, y: 320, label: '路邊' }],
      shops: { heitan_0: { local: ['road_pack', 'dogtag'], cap: 60, extra: ['pot_ft', 11, 2],
          wq: { st: ['collect', 'collect', 'find'], col: [['road_pack', 1], ['dogtag', 1]], colOnly: true, flag: 'snake_skin', gift: [['road_pack', 1, 'blue'], ['dogtag', 1], ['tinder', 2]] } },
        yj02_0: { local: [], cap: 0, wq: { st: ['find'], flag: 'gu_page', gift: [['incense', 2], ['fu_hushen', 1]] } } }, // 小祠：沒有店主，委託是有人託在祠裡的（熟面的好處另見 js/wild_shop.js 討香）
      flag: { name: '過路的大商隊', x: 470, y: 215, ic: 'fig_peddler', label: '商隊', prof: 'yi', caravan: true,
        omen: '路口多了新車轍，有探路的人在看地勢。', on: '一支大商隊在路口紮了營，車停成一圈，貨攤已經擺開。',
        hear: ['岔口那邊有人在探路，說是大商隊要過來紮營', '岔口紮了一支大商隊，什麼稀罕貨都有'], gone: '岔口的大商隊開拔了。',
        foes: [[['bandit'], 1], [['bandit', 'bandit'], 1], [['deserter', 'bandit', 'bandit'], 1]] },
      find: [250, 330],
      ev: { id: 'gate', shop: 'heitan_0', name: '斷路幫設卡', x: 140, y: 130, ic: 'bandit', label: '設卡',
        text: '斷路幫的人在路口橫了一根木頭，過路的都得掏錢。黑攤的攤主臉色很難看。',
        opts: { pay: ['繳錢', '照路障的價繳 {fee} 兩，過'], force: ['硬闖', '入戰・劫匪 ×2；贏了這次設卡就散'], help: ['幫他們收', '分 {n} 兩・算一件惡事（要被引薦過）'] },
        heard: '斷路幫在岔口設卡收錢', gone: '岔口的卡撤了。', bad: '斷路幫還在岔口收錢：走進岔口都得繳 {fee} 兩（或硬闖）', badTag: '岔口有卡' },
    },
    qingwu: {
      stay: ['herb_zx', 'leaf_qx', 'ore_fe', 'vine_du'],
      spawns: { cs_mush: '藥農說，下過雨的隔天，朽木上會冒東西。', cs_mint: '天暖的時候，林子裡有股涼味。', cs_yevine: '有些藤，白天認不出來。', cs_zhi: '大風過後倒下的古木，聽說長了寶貝。', cs_yecai: '天暖的時候，林子邊上有能吃的菜。', cs_shuangling: '下霜以後，土裡有東西可挖。' },
      skill: { prof: 'cai', point: { id: 'w_wuyin', kind: 'herb', item: 'wu_yin', max: 1, x: 720, y: 320, label: '霧隱草' }, hint: '採藥的本事夠了，會在霧裡認出別的草。' },
      shops: { yj15_0: { local: ['herb_zx', 'leaf_qx', 'vine_du', 'mush_stone', 'mint', 'ye_vine', 'red_zhi', 'ye_cai', 'shuang_ling', 'wu_yin', 'wu_xin_zhi'], cap: 60, extra: ['pot_zx', 24, 2],
        wq: { st: ['collect', 'collect', 'find'], col: [['leaf_qx', 3], ['vine_du', 2]], flag: 'wu_xin_zhi', gift: [['leaf_qx', 2, 'blue'], ['herb_zx', 2, 'blue'], ['mint', 2, 'blue']] } } },
      find: [330, 330],
      ev: { id: 'extort', shop: 'yj15_0', name: '有人勒索藥農', x: 760, y: 110, ic: 'bandit', label: '勒索',
        text: '兩個生面孔堵在藥農棚前，一個翻簍子，一個伸手要錢。',
        opts: { fight: ['趕走', '入戰・劫匪 ×2'], talk: ['調停', '說服檢定・成了付 {fee} 兩了事'], join: ['跟著分一份', '拿 {n} 兩・藥農好感 −8・算一件惡事'] },
        talkOk: '你幫著說了幾句，塞了 {fee} 兩，兩人罵罵咧咧地走了。', talkFail: '他們不買你的帳。', talkPoor: '銀兩不足。',
        joinDone: '你跟著翻了兩個簍子，分到 {n} 兩。藥農看你的眼神變了。',
        heard: '有人在青霧藥林勒索藥農', gone: '勒索藥農的人走了。', bad: '藥農被勒索過，這幾天不給好價（本地貨 ×{m}）', badTag: '不給好價' },
      flag: { name: '霧心靈藥', x: 400, y: 230, ic: 'p_herb', label: '霧心', prof: 'cai',
        omen: '霧心比平常濃，裡面有光。', on: '霧心散開了一角，裡面開了一片靈藥；霧裡有東西守著。',
        hear: ['藥林的霧心這幾天發亮，怕是要開靈藥', '藥林的霧心開了一片靈藥'], gone: '藥林霧心的靈藥謝了。',
        foes: [[['bug', 'bug'], 1], [['redboar'], 1], [['xiao', 'bug', 'bug'], 1]],
        win: [['red_zhi', 2]], fixed: [['wu_xin_zhi', 1]],
        soft: { label: '只採外圈', note: '採藥檢定・成則赤芝，沒有霧心芝；敗則入戰', chk: ['cai', 0.35, 0.008, 0.1, 0.9], got: [['red_zhi', 1]],
          ok: '你沒驚動裡面的東西，只採了外圈：', fail: '腳下的枯枝一響，霧裡的東西轉過頭來。' } },
    },
    kugu: {
      stay: ['leaf_qx', 'hide', 'meat'],
      spawns: { cs_mush: '下過雨的隔天，獸徑邊的朽木會冒東西。', cs_mafei: '夏天，獸徑邊開一種花。', cs_orchid: '紅霧退了以後，裂口附近會開花。', cs_yecai: '天暖的時候，路邊有能吃的菜。', cs_gurong: '天冷的時候，枯骨上會長東西。' },
      skill: { prof: 'zong', point: { id: 'w_trail', kind: 'track', enemy: 'boar', big: true, max: 1, x: 720, y: 150, label: '暗徑' }, hint: '追蹤的本事夠了，會看出大獸走的路。' },
      shops: { liepeng_0: { local: ['hide', 'hide_fine', 'meat', 'beast_core', 'king_fang'], cap: 120, extra: ['sinew', 7, 3],
          wq: { st: ['hunt', 'hunt', 'guard'], flag: 'king_fang', gift: [['trap', 1], ['hide_fine', 1]] } },
        xunshou_0: { local: [], cap: 60, extra: ['beast_gall', 16, 2], wq: { st: ['hunt', 'find'], flag: 'king_fang', gift: [['trap', 1], ['beast_blood', 2], ['sinew', 2]] } } }, // 馴獸棚：活獸照既有的黑價，不另列
      find: [620, 330],
      ev: { id: 'beast', shop: 'liepeng_0', name: '獸群夜襲獵棚', x: 450, y: 235, ic: 'wolf', label: '獸群',
        text: '天一黑，獸群就圍著獵棚轉，柵欄已經被撞歪了一角。獵頭帳的人在喊人幫忙。',
        opts: { fight: ['幫忙守', '入戰・{foes}；贏了分一份獵物'] }, foes: [[['wolf', 'wolf'], 1], [['wolf', 'wolf', 'boar'], 1], [['redboar', 'wolf', 'wolf'], 1]], loot: [['hide', 1], ['meat', 2]],
        heard: '枯骨獸徑的獸群天天夜裡圍著獵棚', gone: '圍著獵棚的獸群散了。', bad: '獵棚被獸群撞壞了，關門修柵欄', badTag: '關門' },
      flag: { name: '異獸現身', x: 300, y: 215, ic: 'p_track', label: '異獸', prof: 'zong', rumor: 'beast', // rumor：這個地點的「異獸」傳聞在主打出現時併成同一件事
        omen: '獸徑上有大爪痕，一頭狼被咬死在路中間。', on: '一頭帶群的異獸伏在獸徑盡頭，正低頭撕咬獵物。',
        hear: ['獸徑上有大爪痕，像是有頭帶群的要出來', '獸徑那頭帶群的異獸現身了'], gone: '獸徑上的異獸走了。',
        foes: [[['boar'], 1.3], [['redboar'], 1], [['redboar', 'wolf', 'wolf'], 1.3]],
        win: [['beast_core', 1], ['hide_fine', 1]], fixed: [['king_fang', 1]],
        soft: { label: '遠遠跟著', note: '追蹤檢定・成則撿牠吃剩的皮肉，沒有內丹與獸王牙；敗則被發現入戰', chk: ['zong', 0.35, 0.008, 0.1, 0.9], got: [['hide', 1], ['meat', 2]],
          ok: '你遠遠跟著，等牠走開，撿了牠吃剩的：', fail: '風向變了，牠聞到你，回過頭來。' } },
    },
    fuzhao: {
      stay: ['vine_du', 'bog_iron', 'leech_gland', 'ghost_mush', 'bone_relic'],
      spawns: {}, // Q7：腐骨沼四季都缺時令特產，這一版先留空（另開一輪定素材和配方）；鬼面蕈天天有，算常駐
      skill: { prof: 'kuang', point: { id: 'w_deep', kind: 'ore', item: 'bog_iron', max: 2, x: 120, y: 110, label: '鏽脈深段' }, hint: '挖礦的本事夠了，會摸到泥底下的另一段。' },
      shops: { fz06_0: { local: ['bog_iron', 'bone_relic'], cap: 120, extra: ['snake_skin', 12, 2],
          wq: { st: ['collect', 'find'], col: [['bog_iron', 2], ['vine_du', 3]], flag: 'bone_relic', gift: [['antidote', 1], ['antidote', 2], ['leech_gland', 1]] } },
        gucao_0: { local: ['vine_du', 'leech_gland', 'ghost_mush'], cap: 60, extra: ['blood_moss', 26, 2],
          wq: { st: ['collect'], col: [['ghost_mush', 2], ['leech_gland', 2], ['vine_du', 3]], flag: 'bone_relic', gift: [['ghost_mush', 1], ['vine_du', 2], ['leech_gland', 1]] } } },
      find: [540, 90],
      ev: { id: 'lost', shop: 'fz06_0', name: '水寨的人陷在沼裡', x: 560, y: 330, ic: 'bogcorpse', label: '失蹤',
        text: '水寨有個人昨天進沼裡探路，到現在沒回來。寨裡的人在岸邊喊他的名字。',
        opts: { search: ['去找', '{h} 小時・探幽檢定；找到人好感 +5、送解毒丸；只找到遺物好感 +2'] },
        found: '你在一片浮草下面找到他，半個身子陷在泥裡，還有氣。水寨的人塞給你：{got}。', relic: '你只找到他的斗笠和一隻鞋。帶回去，寨裡的人默默收下了。',
        heard: '水寨有人陷在腐骨沼裡沒回來', gone: '水寨不再找人了。', bad: '水寨少了一個人，這幾天不賣解毒的東西', badTag: '不賣解毒' },
      flag: { name: '退水露骨層', x: 420, y: 150, ic: 'p_ore', label: '骨層', prof: 'kuang',
        omen: '水位在降，岸邊露出一圈黑泥。', on: '沼水退了，沼底的骨層整片露出來；泥裡有東西在動。',
        hear: ['腐骨沼的水在退，岸邊露出黑泥了', '腐骨沼退水了，沼底的骨層整片露出來'], gone: '腐骨沼的水漲回來了，骨層又沉下去。',
        foes: [[['leech', 'leech'], 1], [['bogcorpse', 'leech'], 1], [['bogcorpse', 'bogcorpse', 'leech'], 1.3]],
        win: [['bone_relic', 1], ['bog_iron', 2]],
        soft: { label: '只撿岸邊的', note: '不用檢定・拿沼鐵，沒有神骨碎片', got: [['bog_iron', 2]], ok: '你沒往骨層裡走，只在岸邊撿了：' } },
    },
  };

  // 引薦才開的（建築 id → 旗標 S.known[...]、鎖著時看得到的那一行）
  const INTRO = {
    xunshou_0: { flag: 'xunshou', what: '收活獸' },
    gucao_0: { flag: 'gucao', what: '蠱母堂的價' },
    duanluwo_0: { flag: 'duanluwo', what: '入夥・差事' },
  };
  // 黑買主（js/dark.js 的登記表）哪幾筆要引薦
  const INTRO_BUYERS = { 'xunshou:live': 'xunshou', 'gucao:gu': 'gucao' };

  const STR = {
    tab: '風物', head: '去過的野外地點。看過的東西記下來了；沒看過的，只聽人提過一句。',
    stay: '常駐', spawn: '時令', skill: '要本事', shop: '分店收', unknown: '？',
    today: '今天這裡：{list}。',
    pickWhite: '你在路邊翻了翻，撿到一個沒人要的包袱。', pickBlue: '你照著暗記往下挖，挖出一個紮得很緊的包袱。',
    open: '你打開{name}：{got}。', nothing: '空的',
    capFull: '{name}擺擺手：「今天收夠了，明天再來。」',
    capLeft: '今天還收 {n} 兩', capNone: '今天收夠了',
    localNote: '本地貨 ×{m}：{list}',
    needIntro: '要有人引薦', introCheck: '{name}：「沒人引薦，不跟生人談這個。」',
    season: '當季：{list}', seasonTag: '季',
    when: { season: '{s}', phase: '{p}', wx: '{w}天', rain: '雨後隔天', after: '{k}過後 {d} 日內', always: '天天有' },
    // 主打（DEV-WILD-b）
    flag: {
      head: '主打', st: { cool: '沒消息', omen: '快來了', on: '出現中' }, seen: '看過 {n} 次', mark: '主打', tip: '{name}：{st}',
      today: '主打「{name}」{st}', look: '看', omenTag: '前兆',
      inn: '{npc}壓低聲音：「{what}，確有其事。」', shop: '{npc}提了一句：「{what}。」', rumorGone: '「{loc}的異獸」有了著落，沒人再提。',
      fight: '動手', fightNote: '入戰・{foes}', leave: '先不管', leaveNote: '這一輪還在', left: '你沒驚動它，退了開來。',
      title: '主打・{name}', gone: '已經不在了。', tier: '這一輪：{n}級',
      escort: '護送一程', escortNote: '{h} 小時・入戰（{foes}）・贏了 {s} 兩', escortDone: '這一輪已經護送過了',
      escortGo: '你跟著商隊走了一程。路上果然有人攔。', trade: '看貨、賣貨', tradeNote: '別處買不到的貨・高價收購單',
      cv: { name: '大商隊', title: '過路的商隊', hi: '「走南闖北的貨，過了這村沒這店。」', head: '貨（價錢已定，不講價）', buyHead: '高價收購（行情 ×{m}，每樣有上限）',
        buy: '向商隊買了{item} ×{n}，{cost} 兩。', sell: '商隊收了{item} ×{n}，給你 {got} 兩。', poor: '銀兩不足。', full: '行囊放不下。', cap: '這樣東西商隊收夠了。', none: '貨都賣完了。', noSell: '行囊裡沒有他們要收的東西。', left: '剩 {n}', capLeft: '還收 {n}' },
    },
  };

  // 本地委託、本地事件、好感門檻（DEV-WILD-c）
  STR.wq = {
    head: '本地委託・這一輪到第 {d} 日', none: '這一輪的委託都接走了。', shut: '{why}（還有 {n} 天）',
    take: '接：{title}', takeNote: '{pay} 兩＋{gift}・好感 +{fav}・{due}', give: '交：{title}', giveNote: '{pay} 兩＋{gift}・好感 +{fav}', notYet: '還沒辦好：{need}',
    due: '{d} 天內', dueFlag: '這一輪主打結束前', kin: '熟人', took: '接下本地委託：{title}（{who}）。', done: '交了本地委託「{title}」，得銀 {pay} 兩、{gift}。',
    t: { collect: '收{item} ×{n}', hunt: '在{loc}獵{foe} ×{n}', guard: '在{shop}守一夜', find: '到{loc}找{what}', flag: '帶回{item}' },
    what: { yj15_0: ['藥農丟的藥簍', '走散的藥童'], xunshou_0: ['跑掉的幼獸', '獸欄的鑰匙'], fz06_0: ['沉在沼裡的漁具', '漂走的竹筏'], heitan_0: ['被搶的貨', '攤主的錢袋'], yj02_0: ['託在祠裡要找的人', '託人帶回的家書', '供桌上丟的銅鈴'] },
    where: '{loc}', at: '回{shop}交付',
    findPt: '找', findTip: '委託：{title}', findOk: '你翻了一陣，找到了。', findNo: '找了一個小時，沒找到。', findDone: '委託「{title}」辦好了，回{shop}交付。',
    guardCome: '天快亮的時候，{loc}外面有東西撲過來！', guardDone: '守住了。委託「{title}」辦好了，回{shop}交付。',
    flagGone: '主打結束了，委託「{title}」作廢。',
    mark: '有單', markTip: '新的本地委託：{list}', journal: '{shop}：{call}{fresh}', fresh: '・有新單', incense: '討一炷香', incenseNote: '熟面：每天一炷', incenseGot: '祠婆從供桌下摸出一炷香給你。',
  };
  STR.ev = { title: '{loc}・{name}', leave: '先不管', leaveNote: '這件事會留著', left: '你沒插手。', gone: '這件事已經過去了。', pt: '{label}', tip: '本地事件：{name}',
    gate: '路口有卡', gateText: '斷路幫的人還在岔口收錢：「買路錢 {fee} 兩。」', gpay: '繳錢', gpayNote: '{fee} 兩・今天不再攔你', gforce: '硬闖', gforceNote: '入戰・劫匪 ×2', gback: '回頭', gbackNote: '不進岔口', poor: '銀兩不足。', paid: '繳了 {fee} 兩，橫木抬了起來。',
    win: '打退了。', needIntro: '沒人引薦，他們不讓你插手。', helpDone: '你幫著收了一陣，分到 {n} 兩。', payDone: '你繳了 {fee} 兩。守卡的人收了錢，沒再多看你一眼。', forceWin: '設卡的人被打散了。黑攤的攤主朝你點頭。',
    shop: '{npc}提了一句：「聽說{what}。」' };
  D.WILD = { N, PACK, LOCS, INTRO, INTRO_BUYERS, STR };

  // ---- 併進共用資料 ----
  Object.keys(ITEMS).forEach((k) => { if (!C.ITEMS[k]) C.ITEMS[k] = ITEMS[k]; if (!D.ITEMS[k]) D.ITEMS[k] = ITEMS[k]; });
  Object.keys(PRICES).forEach((t) => Object.keys(PRICES[t]).forEach((k) => { if (D.PRICES[t] && D.PRICES[t][k] === undefined) D.PRICES[t][k] = PRICES[t][k]; }));
  Object.keys(ITEM_CLASS).forEach((k) => { if (!D.ITEM_CLASS[k]) D.ITEM_CLASS[k] = ITEM_CLASS[k]; });
  SPAWNS.forEach((sp) => C.SPAWNS.push(sp));
  Object.keys(SPAWN_POS).forEach((id) => { C.SPAWN_POS[id] = (C.SPAWN_POS[id] || []).concat(SPAWN_POS[id]); });
  Object.assign(C.SKILLS.yao.mats, YAO);
  if (C.SKILLS.peng) Object.assign(C.SKILLS.peng.mats, PENG);
})();
