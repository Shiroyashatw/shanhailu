/* 《山海錄》季節表（DEV-SEASON-1；依據 docs/specs/SPEC-SEASON.md 第 3–6 節）
 * D.SEASON 是唯一的季節資料來源；四格陣列一律是 [春, 夏, 秋, 冬]。讀表的函式在 js/season.js。
 * 分區覆寫：在 REGION 加一個分區鍵（gd／yj／yk／fz／sj），只寫跟 default 不同的格；開新分區只填表，不改程式。
 * 採集點自己的覆寫：D.SITES 的點 [種類, 物品, 上限, 每幾日, { s: [春, 夏, 秋, 冬] }]，取代類的加減（不是相加）。
 *
 * 只在某一季（或某幾季）才有的東西已經寫在各自的資料裡，這裡不搬，只列出來給填表的人看（SPEC-SEASON 4.2）：
 *   春：薄荷（春夏）、野菜（春夏秋）— craft_data.js、craft_cook.js 的 SPAWNS.when.season
 *   夏：麻沸花（只有夏）；颱風過後赤芝、雷雨季 — craft_data.js、data.js 的 WX.EVENTS
 *   秋：薑根（秋冬）；獸巢 ×2、遺跡 ×1.5 — craft_data.js、下面的 DYN
 *   冬：雪見草、雪水（下雪才有）— craft_data.js、craft_forge.js
 * 本檔在 js/data.js、js/dyn_data.js、js/sites_data.js 之後載入。營業時段、街上的人、季節貨架、節慶是 DEV-SEASON-2（下半段；節慶的規則在 js/season_fest.js）。 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D) return;
  D.SEASON = {
    BLEND_FROM: 26, // 價格：每季第 26–30 日取「本季與下季的平均」（跟寒意 S_eff 同一個過渡日）
    CLAMP: [0.75, 1.5], // 季節 × 事件（DYN、寒流過後）的乘積夾在這裡
    CAT: { // 市價的六類（第 5 節）；沒列到的貨倍率 1。list＝物品；cls＝ITEM_CLASS；sk＝自煉成品的技能
      food: { list: ['bread', 'ration', 'yam', 'meat', 'tea'], sk: ['peng'] },
      med: { cls: ['herb', 'potion'] },
      pelt: { list: ['hide', 'hide_fine', 'smoked', 'beast_hide', 'leather_t'] },
      fuel: { list: ['wood', 'tinder'] },
      iron: { cls: ['ore'] },
      salt: { list: ['salt'] },
    },
    REGION: {
      default: {
        // 藥春天不打折（規格 0.9 → 1）：3 兩的藥草打 0.9 折捨去成 2 兩（−33%），prep 存活率 55% → 4%（SPEC-SEASON 12 第 1 項），跟皮其他季不打折同一個理由
        PRICE: { food: [1, 1, 1, 1], /* 製作人 2026-11-30：糧先不吃季節（原 1.15/1/0.85/1.25 讓野外 prep 存活率 55% → 20%），等 DEV-SEASON-2 的棉襖一起重驗 */ med: [1, 1, 1, 1.1], pelt: [1, 1, 1, 1.2], fuel: [1, 1, 1, 1.5], iron: [1.1, 1, 1, 1], salt: [1, 0.9, 1.2, 1] },
        YIELD: { herb: [1, 0, 0, -1], ore: [0, 0, 0, 0], track: [0, 0, 1, 0] }, // 加在每點每日上限（原 game.js nodeState 寫死的三條）
        TRACK: { boar: [0, 0, 0, -1], leech: [0, 0, 0, -1] }, // 依敵人再加（跟 YIELD.track 相加）：冬天山豬躲起來、沼地結冰
        AMBUSH: { bug: [1, 1.5, 1, 0.5], leech: [1, 1, 1, 0.5] }, // 伏擊機率倍率，依伏擊的敵人
        TIDE_GAP: [1, 1.2, 0.7, 1.5], // 獸潮間隔倍率（乘在 worldTick 的 gm）
        COLD_OFFSET: 0, // 地點寒冷差異（SPEC-TIME 6.4）的分區預設；地點自己寫了 coldOffset 就用地點的（DEV-SEASON-2）
        DYN: { den: [1.0, 0.8, 2.0, 0.5], fair: [1.0, 1.0, 1.5, 0.5], relic: [1, 1, 1.5, 1] }, // 原 dyn_data.js 的 SEASON，數字不變
      },
      // 灰窯原第一批沒有覆寫（五小區都用 default）。例：zz: { YIELD: { herb: [0, 1, 0, -1] } }
    },
    // 寒流過後 3 日，柴、驅寒湯再 ×1.25（game.js aftermathInfo 的 pricier；跟季節相乘後一樣夾 CLAMP）
    COLD_AFTER: { days: 3, mult: 1.25, k: ['wood', 'soup_qh'] },
    FOOD_MULT: [1, 1, 1, 1.25], // 原 D.TIME.FOOD_MULT，搬來這裡

    // ================= DEV-SEASON-2：作息與節慶（第 7、8 節） =================
    // 7.1 店的營業時段 × 季：只改開門時刻（分鐘），關門不提早。黑市（B.black）、跨午夜或 24 小時的自訂時段不管
    HOURS: [{ season: [3], types: ['market', 'apoth', 'smith', 'leather'], open: 480 }, { season: [3], types: ['tea', 'drill'], open: 360 }],
    // 7.2 節慶休市：fest＝FEST 的 id；day: true＝祭日整天（否則照祭的起訖）；只關灰窯原（D.regionOf＝hy）有營業時間、不是黑市的建築
    CLOSED: [{ fest: 'rit_kiln', bid: ['hy_smith'], day: true }, { fest: 'fest_newyear', types: ['market', 'apoth', 'smith', 'leather', 'tea', 'board'] }],
    // 7.3 街上的人 × 時段 × 季：away＝不在街上的條件（phase、season 都寫時兩個都要符合）；沒列的職位全天都在
    STREET: {
      np_story: { away: [{ phase: ['dawn', 'night'] }] },                          // 說書人白天、黃昏開講
      np_miner: { away: [{ phase: ['day'], season: [0, 1, 2] }, { phase: ['night'] }] }, // 老礦工春夏秋白天下礦；冬閒整個白天都在
      np_wounded: { away: [{ phase: ['night'] }] },                                // 傷兵夜裡回帳
      np_recruit: { away: [{ phase: ['day', 'night'] }] },                          // 新兵白天在校場
    },
    STREET_ALL: { fest: 'fest_newyear', to: 1440 }, // 歲除夜（冬 30 日 17:00–24:00）守歲，全部在街上
    NPC_DEATH: { minAge: 60, mult: [1, 1, 1, 1.3] }, // 7.4 冬天 60 歲以上（職位與居民）死亡 ×1.3
    // 4.4 季節貨架：from／to＝[季, 日]；rows 照店的 stock 格式，n＝上架幾列（裝備一列一件）
    STOCK: [{ bid: ['hy_market', 'dy_market'], from: [2, 26], to: [3, 30], rows: [['cotton', 24]], n: 2 }],
    // 8.1 節慶（灰窯原一年 8 場）：已在 D.CAL_EVENTS 的同 id 只覆寫日期欄，新 id 整筆加入。where 是地點、建築或點位；size 給 SPEC-EVT 參考
    FEST: [
      { id: 'fest_12_spring', season: 0, dayOfSeason: 15, startMin: 480, durationH: 12 },
      { id: 'fest_12_summer', season: 1, dayOfSeason: 15, startMin: 480, durationH: 12 },
      { id: 'fest_12_autumn', season: 2, dayOfSeason: 15, startMin: 480, durationH: 12 },
      { id: 'fest_12_winter', season: 3, dayOfSeason: 15, startMin: 480, durationH: 12 },
      { id: 'rit_kiln', kind: 'ritual', season: 3, dayOfSeason: 5, startMin: 480, durationH: 12, name: '窯神祭', gods: null, hooks: ['dynEvent'] },
      { id: 'rit_shanshen', kind: 'ritual', season: 2, dayOfSeason: 8, startMin: 480, durationH: 12, name: '山神祭', gods: null, hooks: ['dynEvent'], where: ['yj02_0'], size: 'small' },
      { id: 'rit_guanqian', kind: 'ritual', season: 2, dayOfSeason: 22, startMin: 1020, durationH: 6, name: '關前祭', gods: null, hooks: ['dynEvent'], where: ['dy_tower'], size: 'small' },
      { id: 'fest_newyear', kind: 'festival', season: 3, dayOfSeason: 30, startMin: 1020, durationH: 31, name: '歲除', gods: null, hooks: ['dynEvent'], where: ['huiyao', 'duyin'], size: 'mid' },
    ],
    // 8.2 節慶內容（規則在 js/season_fest.js；不給神力）
    FEST_DO: {
      leftover: [['ye_cai', 2], ['tea', 2], ['ration', 1], ['soup_qh', 1]], // 十二神祭協助後的祭餘，依季
      incense: { before: 2, mult: 1.5 },                                    // 祭前 2 日到祭日線香 ×1.5
      fair: { bid: 'hy_shrine' },                                           // 祭日窯神廟前一攤祭市（遊方市集的貨池，擺 1 天）
      shanshen: { offer: [['meat', 1], ['incense', 1]], offerH: 0.5, gift: [['bread', 2]], tellH: 1, rep: 1 },
      guanqian: { perDay: 3, pay: 15, watchH: 4, rep: 1, corrupt: 1 },
      newyear: { feast: 5, food: 50, warm: 1, warmH: 12, alms: 1, almsMax: 2, P: 1, days: 3 },
    },
  };
  // 節慶字串（名稱暫名，待 LOC-FEST）
  D.SEASON_STR = {
    leftover: '祭社分了一份祭餘給你：{item} ×{n}。',
    fairNote: '祭日：廟前擺了一攤祭市。',
    nyWarn: '歲除那兩天店家都要休市，記得先備好糧和柴。',
    rit_shanshen: { notice: '今天是山神祭，岔口小祠的祠婆在收供品。', offer: ['上供', '生肉或線香 ×1・0.5 小時'], tell: ['報山', '說說最近見到的獸跡・1 小時'],
      offered: '你在山神前供了{item}。祠婆回了你兩塊乾餅。', told: '祠婆聽完，壓低聲音說：{rumor}', did: '今年已經做過了', none: '身上沒有生肉或線香' },
    rit_guanqian: { notice: '關前祭：守關老卒在關樓下收還遠征軍的軍牌，夜裡有人守關。', give: ['交還軍牌', '每枚撫恤 {pay} 兩・今天還能收 {left} 枚'], watch: ['守夜', '4 小時'],
      gave: '老卒把 {n} 枚軍牌收進木匣，數了 {silver} 兩撫恤給你。', watched: '你在關樓守了一夜。關外的東西整夜在叫。老卒臨走前說：{rumor}', did: '今年已經守過了', none: '身上沒有軍牌', full: '今天收滿了' },
    fest_newyear: { notice: '歲除：客棧裡擺著年夜飯，街上的人都還沒睡。', feast: ['年夜飯', '{cost} 兩・飽食 +{food}・暖身 {h} 小時'], watch: ['守歲', '待到 24:00・疲累不扣'],
      fed: '一桌熱菜下肚，身子從裡頭暖起來。', watched: '你在客棧守到子時。外頭放了幾聲爆竹。', alms: ['施捨', '{cost} 兩'], almsDone: '你給了 {who} 一點錢。', almsFull: '今晚已經施捨過了', did: '已經做過了', late: '過了子時，守歲已經過了' },
  };
  D.TIME.FOOD_MULT = D.SEASON.FOOD_MULT;
  if (D.DYN) D.DYN.SEASON = D.SEASON.REGION.default.DYN;
  // 4.4 棉襖（暫名）：沿用布衣圖示；plain＝店裡上架不擲詞綴（不吃 S.rng）；noLoot＝不進地城掉寶池。
  // 不列舉（enumerable: false）：Object.keys(D.BASES) 照舊，掉寶池、既有測試列的基底清單都不變；D.BASES.cotton 照常查得到
  Object.defineProperty(D.BASES, 'cotton', { value: { name: '棉襖', slot: 'chest', g: '襖', ic: 'c_robe', ac: 'light', wt: 3, armor: 3, warm: 1, val: 20, plain: true, noLoot: true }, enumerable: false, writable: true, configurable: true });
  // 8.3 節慶日期以本表為準：併進 D.CAL_EVENTS；十二神祭、窯神祭的日子回寫給 js/dyn.js（數字不變）
  D.SEASON.FEST.forEach((F) => { const E = D.CAL_EVENTS.find((x) => x.id === F.id); if (E) Object.assign(E, { dayOfSeason: F.dayOfSeason, startMin: F.startMin, durationH: F.durationH }); else D.CAL_EVENTS.push(Object.assign({ src: 'season' }, F)); }); // src：本表新加的（_debug.season(false) 時先收起來）
  if (D.DYN) { const f = (id) => D.SEASON.FEST.find((x) => x.id === id); D.DYN.FEST_DAY = f('fest_12_spring').dayOfSeason; D.DYN.KILN_RITE = { season: f('rit_kiln').season, day: f('rit_kiln').dayOfSeason }; }
})();
