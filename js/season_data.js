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
 * 本檔在 js/data.js、js/dyn_data.js、js/sites_data.js 之後載入。營業時段、街上的人、季節貨架、節慶屬 DEV-SEASON-2，還沒進表。 */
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
        DYN: { den: [1.0, 0.8, 2.0, 0.5], fair: [1.0, 1.0, 1.5, 0.5], relic: [1, 1, 1.5, 1] }, // 原 dyn_data.js 的 SEASON，數字不變
      },
      // 灰窯原第一批沒有覆寫（五小區都用 default）。例：zz: { YIELD: { herb: [0, 1, 0, -1] } }
    },
    // 寒流過後 3 日，柴、驅寒湯再 ×1.25（game.js aftermathInfo 的 pricier；跟季節相乘後一樣夾 CLAMP）
    COLD_AFTER: { days: 3, mult: 1.25, k: ['wood', 'soup_qh'] },
    FOOD_MULT: [1, 1, 1, 1.25], // 原 D.TIME.FOOD_MULT，搬來這裡
  };
  D.TIME.FOOD_MULT = D.SEASON.FOOD_MULT;
  if (D.DYN) D.DYN.SEASON = D.SEASON.REGION.default.DYN;
})();
