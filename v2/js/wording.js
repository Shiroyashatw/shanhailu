'use strict';
/* 第 37 批 7O：舊版資料（../js/，一個字都不改）裡的字，第二版載入時換成現在的叫法（用語表 docs/specs/batch37/glossary.md）。
 * 要在 defs.js 之前跑：之後各檔從 SHL_DATA 抄字串出去，抄走的就換不到了。只換值、不換鍵；只換整句裡的這幾段字，不動代號。 */
const WORDING = [
  [/銀兩不足/g, '銀兩不夠'], [/氣不足/g, '氣不夠'],
  [/行囊放不下/g, '背包放不下'], [/行囊裡沒有/g, '背包裡沒有'], [/帶在行囊裡/g, '帶在背包裡'], [/（行囊滿，落在地上）/g, '（背包滿了，落在地上）'],
  [/收回行囊/g, '收回背包'], [/（點行囊）/g, '（點背包）'], [/行囊封存/g, '背包封存'],
  [/一份油燒四個時辰/g, '一份油燒 4 小時'], [/轉了一個時辰/g, '轉了 1 小時'], [/花了半個時辰/g, '花了半小時'], [/練了兩個時辰/g, '練了 2 小時']
];
{
  const seen = new WeakSet();
  const fix = (s) => WORDING.reduce((t, [re, to]) => t.replace(re, to), s);
  const walk = (o) => {
    if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o);
    for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'string') { const t = fix(v); if (t !== v) o[k] = t; } else walk(v); }
  };
  for (const g of ['SHL_DATA', 'SHL_LORE', 'SHL_CRAFT_DATA', 'SHL_SICK_DATA', 'SHL_CASINO']) walk(window[g]);
}
