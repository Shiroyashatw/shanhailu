/* 《山海錄》身分與階級（DEV-ROUTE；依據 docs/specs/SPEC-ROUTE.md v0.1、SPEC-FAC.md v0.1 第 1、2.1–2.3、3.1、3.1b 節）— 資料表
 * 常數 D.ROUTE、各身分 D.ROUTES、字串 D.ROUTE_STR。為了不和同時進行的其他工作包搶改 data.js，本檔在載入時掛到 window.SHL_DATA 上。
 * 數字全部是規格的「手算初值」，未驗算；規格沒給、必須取值的地方，該行留「取值：」註解，並列在回報。
 *
 * ── 加一個身分只要多一份 D.ROUTES[id]（必要時再登記一個專屬動作，見 js/route_kiln.js）──
 *   faction  對到 js/world.js 的勢力 id（不另建勢力資料；名字、立場從那裡讀）
 *   slot     'guild' 行會槽（可兼任）｜'main' 正式身分槽（外圍不佔，升正式那一刻佔用）
 *   ranks    [外圍, 正式, 核心] 的階名
 *   gates    [入門, 升正式, 升核心]；每關可有：
 *              trial  入門考驗（一張差事的格式：{ kind, item, n, ... }，交了就成外圍，不給銀兩聲望）
 *              rep    聲望門檻（S.rep[faction]）
 *              feat   指定功績 { id, label, give: {物品: 數量}, at: [入口], count: { key, n } }（give＝在入口交付；count＝功績計數）
 *              days   在會天數（自入會日起算）
 *              karma  允許的善惡段（js/law.js 的段名）；省略＝不看
 *   entries  入口：建築 id（hy_apoth）或街上 NPC id（np_miner）
 *   enemies  互斥的勢力 id（雙向檢查）
 *   leave    { anytime, cooldown（退後幾日內不能升別的正式身分）, rejoin: 'trial'｜'never' }
 *   expireRep 差事逾期扣的聲望（生計行會 0）
 *   perks    每階的好處（累加；同 key 的價錢好處取最高階那一條）：
 *              { kind:'sell', key, cls|items, at（建築 type 或 id）, mult }    收購價
 *              { kind:'buy', key, at, mult }                                  買價
 *              { kind:'service', svc, mult, text? }                           自家設施（服務名照 game.js innCost 的鍵；ruin＝藥鋪藥爐煉壞機率，DEV-HEAL）；text＝好處欄顯示的字
 *              { kind:'skill', id }                                           專屬動作（見 ROUTE.action 登記）
 *              { kind:'point', loc, pt, add }                                 某地某採集點上限 +add
 *              { kind:'access', point: {...} }                                新採集點（門路）
 *              { kind:'gatherFat', gkind, mult }                              採集疲累倍率
 *              { kind:'rockSafe' }                                            落石不傷
 *              { kind:'recipe', sk, ids: [圖譜id], out: [成品物品id] }       升到這一階時教的圖譜（js/route_heal.js 在 route.rank 時教；已會的不重複）；out＝訂製差事用這張方子做的聲望 +3
 *              { kind:'note', text, data }                                    只放資料、本包不實作（黑市、稀有藥材留貨…）
 *   jobs     差事模板：{ kind, item, n, min（最低階，0 外圍）, w（抽中權重）, at（限哪些入口）, off（暫不開） }
 *   buyers   買主表（3.9）：{ 物品或類別: [{ who, stance:'正'|'灰'|'黑', mult, tags:[後果標籤] }] }；暗路本包不實作
 *   mark     落款欄（3.9）：{ id, name, unmarkedMult }；本包不實作
 *   rules    行規欄（3.9）：[{ id, text, punish, deed }]；暗路本包不實作
 */
'use strict';

(function () {
  const D = window.SHL_DATA;

  // ================= 共用數字（SPEC-FAC 第 1 節；全部是初值） =================
  const ROUTE = {
    RANKS: 3,                       // 外圍、正式、核心
    REP_GATES: [0, 12, 36],         // 初值：外圍 0（過入門考驗）、正式 12、核心 36
    CORE_DAYS: 30,                  // 初值：正式 → 核心的在會天數
    JOBS_PER_ENTRY: 2,              // 初值：每個入口每日差事張數（00:00 刷新）
    JOB_DAYS: 3,                    // 初值：差事期限（接單日 + 3 日，與委託板收集單同算法：第 d+4 日 00:00 作廢）
    JOB_CAP: 2,                     // 初值：每個勢力同時進行的差事
    MAIN_COOLDOWN: 30,              // 初值：大勢力退後 30 日內不能升別的正式身分（SPEC-ROUTE 3.6）
    // 差事報酬（SPEC-FAC 第 1 節）
    PAY: {
      supply: { mult: 1.4, add: 4, rep: 1, repRare: 2, rareDl: 15 },   // round(當地收購價 × 數量 × 1.4) + 4；稀少材料 dl ≥ 15 聲望 +2
      order: { mult: 1.5, add: 4, rep: 2, repOwn: 3 },                 // round(成品收購價 × 數量 × 1.5) + 4；用該行會解鎖的配方做的 +3
      field: { silver: 20, rep: 2 },                                    // 外勤固定 20 兩、聲望 +2
      work: { silverPerH: 2, repPerH: 0.25 },                           // 取值：營生按小時（洪爐會幫工 4 小時銀 8、聲望 +1 → 每小時 2 兩、0.25）
    },
    // 窯幫「探脈」（SPEC-FAC 3.1b；全部初值，機率是取值）
    PROBE: {
      hours: 2,                     // 花 2 小時，疲累照挖礦
      cooldown: 5,                  // 同一地點 5 日內只能探一次
      life: 10, lifeCore: 20,       // 新礦脈存在 10 日；窯頭 20 日
      pVein: { a: 0.30, k: 0.005, hi: 0.80 },   // 取值：找到新礦脈 = clamp(0.30 + 0.005 × 挖礦熟練, 0.30, 0.80)
      pScrap: 0.35,                 // 取值：其餘機率裡先擲碎礦 0.35（上限是剩下的全部），其餘落空
      scrap: ['ore_fe', 1],         // 碎礦：粗鐵 ×1
      veinMax: 2,                   // 取值：新礦脈每日可挖 2 次（同現有銅脈）
      weight: { ore_xs: 1, _: 3 },  // 取值：新礦脈種類＝該地原有礦種抽，玄石權重 1、其他 3（玄石機率最低）
      rock: true,                   // 赤石廢礦（ambush.on==='ore' 且無敵人）探脈照現有落石：同機率、同傷害、挖礦 25 減半
      sellRep: 2,                   // 窯頭可以把礦脈位置賣給窯幫換聲望 +2
      xp: 7,                        // 取值：探脈給挖礦熟練，照挖一次礦（7，難度用該地最高礦種）
      // 新礦脈在荒野圖上的位置（避開現有採集點；每地最多同時這幾處）
      slots: {
        chishi: [[470, 105, '新脈'], [700, 120, '新脈'], [230, 300, '新脈']],
        qingwu: [[560, 230, '新脈'], [400, 150, '新脈']],
        fuzhao: [[240, 140, '新脈'], [580, 110, '新脈']],
      },
    },
    // 懸壺社「行醫」（SPEC-FAC 2.5；js/route_heal.js）。全部是初值；規格沒給的標「取值」
    HEAL: {
      slots: { hy_apoth: 2, dy_apoth: 1, px_medic: 3 },   // 初值：每個入口每日病患名額（00:00 補滿）
      max: 8,                                               // 取值：一個入口一天最多幾位（修正器疊起來的上限，免得版面放不下）
      hours: 0.5,                                           // 初值：下一份藥花 0.5 小時
      treatRank: 1, severeRank: 2,                          // 社徒以上才能下藥；藥師看得出重症
      feeMult: 1.5,                                         // 初值：診金＝該藥收購價 × 1.5（收購價照 game.js sellPrice 的基底：當地行情 × 品級倍率；無名藥七成；不含議價與行會加成）
      rep: 1, repBoth: 1, repSevere: 3,                     // 初值：對症 +1；兩個症狀都治好另加 +1；重症治好 +3（取代那一症的 +1）
      freeRep: 0.7,                                         // 取值：自由配的無名藥對症，聲望打七成（診金因為收購價本來就是七成，跟著打折）
      pTwo: 0.25,                                           // 取值：一位病患有兩個症狀的機率
      pSevere: 0.3,                                         // 取值：單一症狀、而且是病（五種之一）的病患是重症的機率（DEV-SICK：原本只有失血虛弱）
      tide: { mul: 2, after: 2, at: ['px_medic'] },         // 初值：獸潮期間與結束後 2 日，傷兵帳名額 ×2
      // 症狀的基本權重（取值；DEV-SICK 改表）與世界狀態的偏移（都經過 Time.mod 'heal.symptomW'）
      // DEV-SICK（SPEC-SICK 第 3 節）：病患改用玩家自己會得的五種病（風寒、腹疾、瘴病、創口化膿、熱症），保留外傷流血、中毒兩種戰鬥類症狀
      symW: { wound: 3, poison: 1, fenghan: 2, fuji: 2, zhang: 1, nong: 2, re: 1 },  // 取值：平常外傷、風寒、腹疾、化膿為主
      bias: [
        { when: 'tide', at: ['px_medic'], sym: 'wound', mul: 3 },   // 取值：獸潮期間與結束後 2 日，傷兵帳外傷 ×3
        { when: 'winter', sym: 'fenghan', mul: 6 },                   // 取值：冬季風寒 ×6（原「寒傷」改成風寒；冬天約四成是風寒，是最多的一種）
        { at: ['dy_apoth'], sym: 'poison', mul: 3 },                  // 取值：渡陰關藥攤（靠腐骨沼）中毒 ×3
        { at: ['dy_apoth'], sym: 'zhang', mul: 3 },                   // 取值：渡陰關藥攤瘴病 ×3（靠腐骨沼）
      ],
      // 天候事件帶來的病患（接 DEV-WX 的 wx.aftermath；經過 Time.mod 'heal.patientsAdd'）
      surge: {
        typhoon: { days: 2, at: ['hy_apoth', 'px_medic'], sym: ['wound', 'nong'] },  // 人數用事件的 patients（2–4），依序分到兩處；取值：持續 2 日（DEV-SICK：失血虛弱改成創口化膿）
        cold: { n: 2, days: 2, at: ['px_medic', 'hy_apoth'], sym: ['fenghan'] },    // 寒流過後（frostbite）；取值：2 位、持續 2 日（DEV-SICK：寒傷改成風寒）
      },
      // 藥師：藥鋪每日留一份稀有藥材（取值：照當日世界擲骰從這幾樣抽一樣；價錢＝當地行情 × 品級倍率 × 1.8（店裡買賣差）× 藥師八折）
      reserve: { pool: [['blood_moss', 'white'], ['red_zhi', 'rare'], ['snow_herb', 'rare'], ['mist_orchid', 'rare']], mark: 1.8, at: ['hy_apoth', 'dy_apoth'] },
      ruinAt: ['apoth'],                                    // 社徒在這種建築的藥爐煉，煉壞機率 × 好處的 mult（0.5）
      who: {
        hy_apoth: ['挑夫', '窯工', '老嫗', '貨郎', '牧童', '腳夫', '鐵匠學徒', '洗衣婦'],
        dy_apoth: ['沼民', '關卒', '商隊夥計', '採蘆人', '流民', '老兵'],
        px_medic: ['傷兵', '斥候', '輔兵', '火頭軍', '民夫', '傳令兵'],
      },
    },
  };
  // 症狀表（SPEC-FAC 2.5；DEV-SICK 改表，SPEC-SICK 第 3 節）：
  //   戰鬥類（外傷流血、中毒）照舊看藥的「主性」（main）；fx＝成品的實際效果也算對。
  //   sick＝病（js/sick_data.js 的五種病）：病名、對症的藥性與強度、重症都照玩家自己生病的同一套判斷（SHL_SICK.treat）。
  //   之後加蠱傷、屍毒，只要在這裡加一列
  ROUTE.SYMPTOMS = {
    wound: { name: '外傷流血', main: ['zhixue'], fx: { unbleed: 1 }, look: '傷口還在滲血' },
    poison: { name: '中毒', main: ['huadu'], fx: { cure: 1 }, look: '吐了兩回、手腳發黑' },
    fenghan: { sick: 'fenghan', name: '風寒', look: '鼻塞發燒、直打哆嗦' },
    fuji: { sick: 'fuji', name: '腹疾', look: '上吐下瀉、按著肚子' },
    zhang: { sick: 'zhang', name: '瘴病', look: '臉色發青、喘不上氣' },
    nong: { sick: 'nong', name: '創口化膿', look: '傷口紅腫流膿' },
    re: { sick: 're', name: '熱症', look: '渾身發燙、汗出不來' },
    yi: { sick: 'yi', name: '時疫', look: '高燒起疹、咳個不停' }, // DEV-EVT-b：只有時疫期間由 js/evt_plague.js 加進來（symW 沒有它＝平常抽不到）
  };
  // 重症（藥師才看得出）：只有「病」會有重症；對症的藥要強以上一份治好，中只降回輕症（照 SPEC-SICK 1.4）
  ROUTE.SEVERE = { name: '重症', look: '氣若游絲' };

  // ================= 身分資料（D.ROUTES） =================
  const ROUTES = {
    // ---------- 窯幫（SPEC-FAC 3.1、3.1b）----------
    yaobang: {
      faction: 'yaobang', slot: 'guild', short: '窯幫',
      ranks: ['窯工', '把頭', '窯頭'],
      gates: [
        { trial: { kind: 'supply', item: 'ore_fe', n: 6 } },
        { rep: 12, feat: { id: 'yb_xs', label: '在赤石廢礦挖到玄石 ×1 交回', give: { ore_xs: 1 }, count: { key: 'dig:chishi:ore_xs', n: 1 } } },
        { rep: 36, days: 30, feat: { id: 'yb_two', label: '帶回沼鐵 ×4 與赤銅 ×4（跑兩處礦）', give: { bog_iron: 4, ore_cu: 4 } } },
      ],
      // 窯礦坡的窯口是地圖新點，本包不開放新地點，先只有老礦工一個入口（SPEC-FAC 3.1）
      entries: ['np_miner'],
      enemies: [],
      leave: { anytime: true, rejoin: 'trial' },
      expireRep: 0,
      perks: [
        [{ kind: 'sell', key: 'ore', cls: ['ore'], at: ['smith'], mult: 1.10 }],
        [{ kind: 'sell', key: 'ore', cls: ['ore'], at: ['smith'], mult: 1.15 },
          { kind: 'skill', id: 'probe' },
          { kind: 'point', loc: 'chishi', pt: 'm1', add: 1 },                // 土法探礦：赤石廢礦鐵脈上限 +1
          { kind: 'access', point: { loc: 'chishi', id: 'yb_pit', kind: 'ore', item: 'ore_cu', max: 2, x: 250, y: 120, label: '私礦口' } }],
        [{ kind: 'sell', key: 'ore', cls: ['ore'], at: ['smith'], mult: 1.20 },
          { kind: 'gatherFat', gkind: 'ore', mult: 0.8 },
          { kind: 'rockSafe' },
          { kind: 'skill', id: 'probe_sell' },
          // 私礦的貨走窯幫賣、不經稅卡：接 SPEC-03，等黑市實作；本包只留資料
          { kind: 'note', text: '私礦的貨可以走窯幫賣，不經稅卡', data: { smuggle: true, pending: 'SPEC-03 黑市' } }],
      ],
      jobs: [
        // 取值：規格只寫「供料（粗鐵、赤銅、沼鐵、玄石）」沒給數量；照委託板收集單的量級取 4／2／2／1
        { kind: 'supply', item: 'ore_fe', n: 4, min: 0, w: 3 },
        { kind: 'supply', item: 'ore_cu', n: 2, min: 0, w: 2 },
        { kind: 'supply', item: 'bog_iron', n: 2, min: 0, w: 2 },
        { kind: 'supply', item: 'ore_xs', n: 1, min: 0, w: 1 },
      ],
      // 3.9 買主表、落款、行規：本包只留資料，暗路不實作
      buyers: {
        ore: [
          { who: 'honglu', stance: '正', mult: 1.0, tags: ['rep:honglu'] },
          { who: 'dy_smith', stance: '灰', mult: 1.0, tags: ['tax:warlord', 'treasury:duyin'] },
          { who: 'heishui', stance: '黑', mult: 1.3, tags: ['rep:heishui', 'evade_tax'] },
        ],
        ore_xs: [{ who: 'qianji', stance: '灰', mult: 1.2, tags: ['honglu_no_xs_jobs'] }],
      },
      mark: null,
      rules: [{ id: 'yb_tax', text: '私礦要不要報稅（第三層事件）', punish: null }],
    },

    // ---------- 懸壺社（SPEC-FAC 2.1–2.6；DEV-HEAL 做完整：訂製差事、升階教圖譜、其餘好處、行醫（js/route_heal.js）） ----------
    xuanhu: {
      faction: 'xuanhu', slot: 'guild', short: '懸壺社',
      ranks: ['採藥人', '社徒', '藥師'],
      gates: [
        { trial: { kind: 'supply', item: 'herb_zx', n: 6 } },
        // DEV-HEAL：「親手煉」改成訂製交件的份數，但每種藥只算到你自己煉過的份數為止（藥典的「做過的成品」）；
        // 店裡買來的金創藥水照樣能交差拿錢，只是不算功績。計數 key 'xh:brew'，由 js/route_heal.js 記（見回報）
        { rep: 12, feat: { id: 'xh_brew', label: '親手煉 10 份藥交給社裡（訂製差事交的算，要是自己煉過的）', count: { key: 'xh:brew', n: 10 } } },
        // 血苔的產地：腐骨沼沒有血苔採集點（只有枯骨獸徑紅霧潮過後、烈口的藏物），規格寫的「在腐骨沼採回」做不到；
        // 取最接近現況：只看帶回來交到傷兵帳，不檢查在哪採的（見回報）
        { rep: 36, days: 30, feat: { id: 'xh_front', label: '金創藥水 ×5 送到破曉營傷兵帳，並帶回血苔 ×3', give: { pot_hp: 5, blood_moss: 3 }, at: ['px_medic'] } },
      ],
      entries: ['hy_apoth', 'dy_apoth', 'px_medic'],
      enemies: [],
      leave: { anytime: true, rejoin: 'trial' },
      expireRep: 0,
      perks: [
        [{ kind: 'sell', key: 'med', cls: ['herb'], at: ['apoth'], mult: 1.10 },
          { kind: 'skill', id: 'heal_watch' }],                                // 行醫：只能在旁邊看症狀
        // 取值：「藥鋪收購 +15%」沒寫只限藥材，社徒起把成藥也算進去
        [{ kind: 'sell', key: 'med', cls: ['herb', 'potion'], at: ['apoth'], mult: 1.15 },
          { kind: 'buy', key: 'med', at: ['apoth'], mult: 0.9 },
          { kind: 'recipe', sk: 'yao', ids: ['r_zx', 'r_zhang'], out: ['pot_zx', 'pill_zhang'] },   // 升社徒時學會（已自己悟出的不重複）
          // 規格寫「藥鋪的藥爐煉藥不耗柴（等同營火）」，但設施藥爐本來就不用柴（DEV-CAMP）；改成保守、對玩家有意義的：
          // 在藥鋪的藥爐煉，煉壞機率減半（js/route_heal.js 掛 Time.mod 'craft.ruinMul'；見回報）
          { kind: 'service', svc: 'ruin', mult: 0.5, text: '在藥鋪的藥爐煉藥，煉壞機率減半' },
          { kind: 'skill', id: 'heal' }],                                       // 行醫：可以下藥
        [{ kind: 'sell', key: 'med', cls: ['herb', 'potion'], at: ['apoth'], mult: 1.20 },
          { kind: 'buy', key: 'med', at: ['apoth'], mult: 0.8 },
          { kind: 'recipe', sk: 'yao', ids: ['r_hc', 'r_qh'], out: ['dan_hc', 'soup_qh'] },        // 升藥師時學會
          { kind: 'service', svc: 'heal', mult: 0.5 },                         // 傷兵帳診療半價（game.js innCost 的 heal）
          { kind: 'skill', id: 'xh_reserve' },                                  // 藥鋪每日留一份稀有藥材給你買（js/route_heal.js）
          { kind: 'skill', id: 'heal_severe' }],                                // 行醫：看得出重症
      ],
      jobs: [
        { kind: 'supply', item: 'herb_zx', n: 4, min: 0, w: 3 },
        { kind: 'supply', item: 'leaf_qx', n: 3, min: 0, w: 3 },
        { kind: 'supply', item: 'vine_du', n: 2, min: 0, w: 2 },
        { kind: 'supply', item: 'leech_gland', n: 2, min: 0, w: 2 },
        { kind: 'supply', item: 'blood_moss', n: 2, min: 0, w: 1 },
        // 訂製（SPEC-FAC 2.2）：交煉藥引擎做的成品。只收有正式名字的藥——成品掛在圖譜的舊物品 id 上（金創藥水＝pot_hp…），
        // 自由配的無名藥掛在形態底物品（yao_tang…）上，所以數不到、交不了（SPEC-CRAFT 4.2、第 9 節）
        { kind: 'order', item: 'pot_hp', n: 3, min: 0, w: 2 },
        { kind: 'order', item: 'pot_ft', n: 3, min: 0, w: 2 },
        { kind: 'order', item: 'antidote', n: 2, min: 0, w: 2 },
        // 訂製（新方，社徒）與訂製（高階，藥師）；權重是取值（新方 1.5、高階 1，讓低階的人每天大多抽得到接得了的單）
        { kind: 'order', item: 'pot_zx', n: 3, min: 1, w: 1.5 },
        { kind: 'order', item: 'pill_zhang', n: 2, min: 1, w: 1.5 },
        { kind: 'order', item: 'dan_hc', n: 2, min: 2, w: 1 },
        { kind: 'order', item: 'soup_qh', n: 3, min: 2, w: 1 },
        // 外勤：把藥包送到另一個入口（三處互送）
        { kind: 'field', item: 'route_pack', n: 1, min: 1, w: 2 },
      ],
      buyers: {
        pot_hp: [{ who: 'px_medic', stance: '正', mult: 1.0, tags: ['garrison_heal'] }, { who: 'duanlu', stance: '黑', mult: 1.3, tags: ['karma:mid_evil', 'bandit_heal'] }],
        antidote: [{ who: 'duanlu', stance: '黑', mult: 1.3, tags: ['karma:mid_evil', 'bandit_heal'] }],
        vine_du: [{ who: 'gumu', stance: '黑', mult: 1.5, tags: ['karma:mid_evil', 'rep:gumu'] }],
        leech_gland: [{ who: 'gumu', stance: '黑', mult: 1.5, tags: ['karma:mid_evil', 'rep:gumu'] }],
      },
      mark: { id: 'yaoyin', name: '藥印', unmarkedMult: 0.8 },
      // 行規欄（SPEC-FAC 2.6 社規三條）：只放資料，暗路（暗方、暗買主、假藥）等黑市那一包才實作
      //   expel 除名；refuseDays＋refuseAt：三處入口 30 日內不賣你東西；law：善惡與通緝照 SPEC-02 計（deed 是 js/law_data.js 的行為 id，之後補）
      rules: [
        { id: 'xh_poison', text: '不得製毒害人', punish: { expel: true, refuseDays: 30, refuseAt: 'entries', law: true }, deed: null, pending: '黑市與暗路' },
        { id: 'xh_fake', text: '不得賣假藥', punish: { expel: true, refuseDays: 30, refuseAt: 'entries', law: true }, deed: null, pending: '黑市與暗路' },
        { id: 'xh_evil', text: '不得供藥給邪派', punish: { expel: true, refuseDays: 30, refuseAt: 'entries', law: true }, deed: null, pending: '黑市與暗路' },
      ],
    },
  };

  // 外勤差事用的藥包（任務物品，不能賣）；物品表由別的工作包在改，這裡只追加一筆，不動既有物品
  if (!D.ITEMS.route_pack) D.ITEMS.route_pack = { name: '藥包', g: '包', ic: 'parcel', wt: 1, stack: 1, type: 'quest', desc: '社裡要送到另一處的藥包。' };

  // ================= 字串 =================
  const ROUTE_STR = {
    none: '平民',
    rankTag: ['外圍', '正式', '核心'],
    slot: { guild: '行會', main: '正式身分' },
    guildLine: '行會',
    title: '身分',
    btn: '{name}',
    btnTip: '{name}：入會、差事、升階、退會',
    sec: { rank: '階級', jobs: '今日差事', mine: '手上的差事', perks: '好處', acts: '專屬', ident: '我的身分' },
    you: '你的身分：{rank}・聲望 {rep}・在會 {days} 日',
    youNone: '你還不是{name}的人。聲望 {rep}。',
    youOuter: '外圍',
    gate0: '入門考驗',
    gateN: '升{rank}',
    cond: { rep: '聲望 {have}/{need}', feat: '功績：{label}', days: '在會 {have}/{need} 日', karma: '善惡段：{list}', trial: '交{items}' },
    featDone: '已完成',
    featGive: '交付功績',
    featGiveNote: '交{items}',
    act: { join: '入會', rank: '提升階', leave: '退會', take: '接下', turnin: '交差', confirm: '確定', cancel: '取消', work: '做工' },
    confirm: {
      join: '交出{items}，成為{name}的{rank}（外圍）。{slot}',
      joinSlot: { guild: '行會可以兼任，不佔正式身分。', main: '外圍不佔正式身分槽。' },
      rank: '升為{name}的{rank}。{slot}',
      rankSlot: { guild: '', main: '這會佔用你唯一的正式身分。' },
      leave: '退出{name}。{cost}',
      leaveCost: { guild: '聲望保留，手上的差事作廢；再入要重做入門考驗。', main: '聲望保留，階級重來；{days} 日內不能升別的正式身分。' },
    },
    why: {
      notMember: '你還不是{name}的人。',
      notHere: '要到{name}的入口辦。',
      closed: '{name}打烊了。',
      trialLack: '入門考驗還差：{lack}。',
      member: '你已經是{name}的人了。',
      top: '已經是最高階。',
      rep: '聲望不足（{have}/{need}）。',
      feat: '功績還沒做：{label}。',
      featCount: '還沒做到（{have}/{need}）。',
      days: '在會天數不足（{have}/{need} 日）。',
      karma: '善惡段不符（要{list}）。',
      slot: '你已經是{other}的人，正式身分只能有一個。',
      cooldown: '退出{other}未滿 {days} 日，不能升別的正式身分（還要 {left} 日）。',
      enemy: '{other}與{name}勢不兩立。',
      never: '{name}不收回頭的人。',
      cap: '{name}的差事同時只能接 {n} 張。',
      rankLow: '要{rank}以上才能接。',
      lack: '還差：{lack}。',
      wrongEntry: '要送到{to}。',
      taken: '這張差事已經接了。',
      leaveHere: '大勢力要回入口辦退出。',
    },
    log: {
      join: '過了{name}的入門考驗，成為{rank}（外圍）。',
      rank: '升為{name}的{rank}。',
      leave: '退出{name}。聲望保留（{rep}）。',
      take: '接下{name}差事：{title}（第 {due} 日前）。',
      done: '交了{name}差事「{title}」，得銀 {silver} 兩、聲望 +{rep}。',
      expire: '{name}差事「{title}」逾期作廢。',
      expireRep: '{name}差事「{title}」逾期作廢，聲望 −{rep}。',
      feat: '{name}記下你的功績：{label}。',
      rep: '{name}聲望 {from} → {to}。',
      dropJobs: '手上的{name}差事作廢 {n} 張。',
    },
    kind: { supply: '供料', order: '訂製', field: '外勤', work: '營生' },
    jobTitle: { supply: '供{item} ×{n}', order: '訂製{item} ×{n}', field: '送{item}到{to}', work: '在{at}做工 {h} 小時' },
    jobPay: '{silver} 兩・聲望 +{rep}',
    jobDue: '剩 {left} 天',
    jobDueToday: '今日截止',
    jobLocked: '要{rank}',
    jobNone: '今天這裡沒有差事。',
    mineNone: '手上沒有{name}的差事。',
    perkLabel: {
      sell: '{at}收購{what} {pct}',
      buy: '{at}買價{pct}',
      service: '{svc}{pct}',
      point: '{loc}{pt}上限 +{add}',
      access: '門路：{loc}{label}',
      gatherFat: '{g}疲累 {pct}',
      rockSafe: '落石不傷',
      recipe: '配方：待煉藥引擎定案',
      note: '{text}（之後開放）',
    },
    perkAt: { smith: '鐵鋪', apoth: '藥鋪', market: '商號' },
    perkWhat: { ore: '礦料', herb: '藥材', potion: '成藥' },
    perkSvc: { heal: '傷兵帳診療', ruin: '藥鋪藥爐煉壞機率' },
    perkG: { ore: '挖礦', herb: '採藥' },
    skill: { probe: '探脈', probe_sell: '賣礦脈位置', heal_watch: '行醫：在旁邊看症狀', heal: '行醫：替病患下藥', heal_severe: '行醫：看得出重症', xh_reserve: '藥鋪每日留一份稀有藥材給你買' },
    // 行醫（js/route_heal.js）
    heal: {
      btn: '行醫', note: '今日病患 {n} 位', noteDone: '今日病患都看過了',
      title: '懸壺社・行醫・{at}',
      intro: '今日病患 {n} 位（每日 00:00 補滿）。點一位病患看症狀，從行囊選一份藥給他；一份藥 {h} 小時。',
      watch: '你是採藥人，只能在旁邊看症狀；升社徒才能下藥。',
      can: '對症看藥的主性。照方子做的名藥效果足；自由配的無名藥主性對了也算對症，但診金與聲望打七成。',
      world: { tide: '獸潮{when}，傷兵帳的人多了一倍，多是外傷。', winter: '入冬了，染風寒的人多。', dy: '這裡靠腐骨沼，中毒、得瘴病的人多。', typhoon: '颶風過後，送來 {n} 位被壓傷、砸傷的人。', cold: '寒流過後，送來 {n} 位凍出風寒的人。' },
      tideWhen: { on: '正在鬧', after: '剛過' },
      none: '今天這裡沒有病患。',
      st: { wait: '待診', half: '還差一味', cured: '治好了', fail: '沒起色（今天別再試）' },
      severeHide: '臉色灰敗，看不出病因（要藥師才看得出）',
      pick: '給{who}下藥：選一份藥', pickNone: '行囊裡沒有藥。', pickClose: '收起',
      medMain: '{main}為主', medMix: '雜，沒有主性', medFree: '無名', fee: '對症診金 {n} 兩',
      give: '給藥',
      why: { rank: '要社徒以上才能下藥。', closed: '{at}打烊了。', done: '這位今天看過了。', notMed: '這不是藥。', hidden: '你看不出這位的病因。', here: '要在{at}。' },
      log: {
        right: '{who}的{sym}對症了（{med}）。', half: '還有{sym}沒治。',
        cured: '治好了{who}：診金 {fee} 兩、懸壺社聲望 +{rep}。', curedFree: '（無名藥，診金與聲望打七成）',
        wrong: '{med}對{who}的{sym}沒有效，藥白費了；{who}今天不想再試。',
        weak: '{med}對症，可是藥力太弱，{who}的{sym}沒有起色；{who}今天不想再試。',   // DEV-SICK：對症但強度不夠
        lighter: '{med}對症，{who}的{sym}減輕了，還要再一份。',                     // DEV-SICK：重症給了中的對症藥
      },
    },
    reserve: { btn: '買留貨', note: '{item} {price} 兩', tip: '藥師的門路：藥鋪每日替你留一份稀有藥材。', bought: '今天的留貨已經買了。', here: '要在藥鋪。', full: '行囊放不下。', silver: '銀兩不足（要 {price} 兩）。', log: '買下藥鋪替你留的{item}，{price} 兩。' },
    teach: '{name}傳你方子：{list}。', teachSkip: '（{list}你自己悟出過了）',
    // 探脈
    probe: {
      btn: '探脈', note: '{h} 小時・疲 +{fat}',
      tip: '窯幫把頭的手藝：花 {h} 小時找新礦脈（同一處 {cd} 日內只能探一次）。',
      noOre: '這裡沒有礦脈可探。',
      cool: '這一帶 {left} 日內才探過，石頭還沒「醒」。',
      full: '這一帶的新礦脈已經夠多了。',
      vein: '探到一處新礦脈：{item}（{life} 日後枯竭）。',
      scrap: '只找到碎礦：{item} ×{n}。',
      miss: '敲了半天，沒有脈。',
      rock: '探脈時頂上落石，生命 −{d}。',
      rockSafe: '頂上落石，你早一步讓開了（窯頭）。',
      dry: '{loc}的{label}（{item}）枯竭了。',
      veinTag: '剩 {left} 日',
      sellBtn: '賣礦脈位置', sellNote: '聲望 +{rep}',
      sellNone: '你沒有探到、還沒枯竭的礦脈。',
      sold: '把{loc}的{item}礦脈位置報給窯幫，聲望 +{rep}。',
    },
    epitaph: { guild: '{name}{rank}', main: '{name}{rank}', origin: '平民出身' },
  };

  D.ROUTE = ROUTE;
  D.ROUTES = ROUTES;
  D.ROUTE_STR = ROUTE_STR;
})();
