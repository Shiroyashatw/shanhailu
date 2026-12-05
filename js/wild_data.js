/* 《山海錄》野外地點的特產、分店的本地貨、風物冊（DEV-WILD-a；依據 docs/specs/SPEC-WILD.md v0.1 a 期、docs/specs/handoff/DEV-WILD-a.md）
 * 一個地點一張表：D.WILD.LOCS[地點]。之後開新地點只填這張表（規則在 js/wild.js）。
 *   stay   常駐特產（物品 id，給風物冊列名字）
 *   spawns 時令特產：CD.SPAWNS 的 id → 還沒發現時風物冊那一格的提示句
 *   skill  本事才看得到的點：prof 技藝（到 D.WILD.N.skillLv 才出現）、point 採集點（不進 D.WILDS[地點].points）、hint 沒發現時的提示句
 *   points 常駐的額外點（同樣不進 D.WILDS[地點].points：委託、山獵盟、季節、指引會直接讀那個陣列）
 *   shops  分店（建築 id）：local 本地貨、cap 每日收購上限（兩）。哪家店架上有賣的東西不算本地貨（js/wild.js localOf：免得買來轉賣）
 * 採集點的 pick 欄：撿東西的點（不是採藥），採到的是無主包袱，值是品級。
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
    road_pack: { name: '無主包袱', g: '袱', ic: 'parcel', wt: 1, stack: 5, type: 'goods', open: true, desc: '過路人掉的、丟的。點一下打開，裡面是什麼看運氣；不打開也能拿去岔口黑攤賣。' },
  };
  const PRICES = { // 初值：三樣時令草和薄荷、薑根同一級；霧隱草比麻沸花高一點；包袱約 4 兩
    huiyao: { che_qian: 3, shuang_ling: 4, gu_rong: 4, wu_yin: 6, road_pack: 4 },
    duyin: { che_qian: 3, shuang_ling: 4, gu_rong: 4, wu_yin: 7, road_pack: 4 },
  };
  const ITEM_CLASS = { che_qian: 'herb', shuang_ling: 'herb', gu_rong: 'herb', wu_yin: 'herb' };
  // 時令特產（照 js/craft_cook.js 的做法同時加 SPAWNS 與 SPAWN_POS，順序對得上；位置不跟既有的點、營火重疊）
  const SPAWNS = [
    { id: 'cs_cheqian', item: 'che_qian', at: ['chakou'], max: 2, when: { season: [0, 1] } },
    { id: 'cs_shuangling', item: 'shuang_ling', at: ['qingwu'], max: 2, when: { season: [3] } },
    { id: 'cs_gurong', item: 'gu_rong', at: ['kugu'], max: 2, when: { season: [3] } },
  ];
  const SPAWN_POS = { chakou: [[700, 150]], qingwu: [[110, 120]], kugu: [[120, 110]] };
  // 煉藥的藥性（不超過薄荷、薑根那一級：主性 2、副性 1）；霧隱草良品起
  const YAO = { che_qian: [['zhixue', 2], ['liang', 1]], shuang_ling: [['anshen', 2], ['bu', 1]], gu_rong: [['nuan', 2], ['shengji', 1]], wu_yin: [['anshen', 2], ['ling', 1]] };
  // 烹食的味性（三樣時令草下得了鍋；霧隱草不給）
  const PENG = { che_qian: [['liang', 1], ['xian', 1]], shuang_ling: [['bao', 2], ['bu', 1]], gu_rong: [['nuan', 1], ['bu', 1]] };

  // ================= 規則的數字（初值） =================
  const N = {
    local: 1.3, other: 0.9,           // 本地貨收價 ×1.3；同類但不是本地貨 ×0.9
    skillLv: 50,                      // 本事才看得到的點：技藝到 50
    bigLv: [25, 50, 75], bigP: [0.1, 0.2, 0.3], bigName: '大', // 追蹤到 25／50／75：追到「大的」機率（只對野獸）
    pick: { hours: 0.5, fat: 1 },     // 翻路邊、挖暗記：半小時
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
      shops: { heitan_0: { local: ['road_pack', 'dogtag'], cap: 60 } },
    },
    qingwu: {
      stay: ['herb_zx', 'leaf_qx', 'ore_fe', 'vine_du'],
      spawns: { cs_mush: '藥農說，下過雨的隔天，朽木上會冒東西。', cs_mint: '天暖的時候，林子裡有股涼味。', cs_yevine: '有些藤，白天認不出來。', cs_zhi: '大風過後倒下的古木，聽說長了寶貝。', cs_yecai: '天暖的時候，林子邊上有能吃的菜。', cs_shuangling: '下霜以後，土裡有東西可挖。' },
      skill: { prof: 'cai', point: { id: 'w_wuyin', kind: 'herb', item: 'wu_yin', max: 1, x: 720, y: 320, label: '霧隱草' }, hint: '採藥的本事夠了，會在霧裡認出別的草。' },
      shops: { yj15_0: { local: ['herb_zx', 'leaf_qx', 'vine_du', 'mush_stone', 'mint', 'ye_vine', 'red_zhi', 'ye_cai', 'shuang_ling', 'wu_yin'], cap: 60 } },
    },
    kugu: {
      stay: ['leaf_qx', 'hide', 'meat'],
      spawns: { cs_mush: '下過雨的隔天，獸徑邊的朽木會冒東西。', cs_mafei: '夏天，獸徑邊開一種花。', cs_orchid: '紅霧退了以後，裂口附近會開花。', cs_yecai: '天暖的時候，路邊有能吃的菜。', cs_gurong: '天冷的時候，枯骨上會長東西。' },
      skill: { prof: 'zong', point: { id: 'w_trail', kind: 'track', enemy: 'boar', big: true, max: 1, x: 720, y: 150, label: '暗徑' }, hint: '追蹤的本事夠了，會看出大獸走的路。' },
      shops: { liepeng_0: { local: ['hide', 'hide_fine', 'meat', 'beast_core'], cap: 120 }, xunshou_0: { local: [], cap: 60 } }, // 馴獸棚：活獸照既有的黑價，不另列
    },
    fuzhao: {
      stay: ['vine_du', 'bog_iron', 'leech_gland', 'ghost_mush', 'bone_relic'],
      spawns: {}, // Q7：腐骨沼四季都缺時令特產，這一版先留空（另開一輪定素材和配方）；鬼面蕈天天有，算常駐
      skill: { prof: 'kuang', point: { id: 'w_deep', kind: 'ore', item: 'bog_iron', max: 2, x: 120, y: 110, label: '鏽脈深段' }, hint: '挖礦的本事夠了，會摸到泥底下的另一段。' },
      shops: { fz06_0: { local: ['bog_iron', 'bone_relic'], cap: 120 }, gucao_0: { local: ['vine_du', 'leech_gland', 'ghost_mush'], cap: 60 } },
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
  };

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
