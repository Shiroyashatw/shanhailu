'use strict';
/* 第 33 批：各地勢力的聲望卡。各區的檔呼叫 facOpen(代號, {perks, how, col, emblem}) 登記；
   同一個勢力可以登不只一次（天工盟：射日宗與千機閣各登一次），門檻合起來照數字排。
   代號照 js/world.js SHL_WORLD.FACTIONS（朱雀 zhuque、玄武 xuanwu、青龍 qinglong、炎祝部 yanzhu、北海冰部 beihai、天工盟 tiangong、萬神教 wanshen、十二祀社 sisi…）。
   emblem：[16 列字串, {字元: 顏色}]，沒給就借「聲望」的圖示。打過交道（聲望 > 0）才會出現在勢力面板。 */
const FACX_EMB = {};
{ const r0 = SHL_ICONS.raw; SHL_ICONS.raw = (id) => { const e = FACX_EMB[id]; if (!e) return r0(id); const b = r0('f_dawn'); return Object.assign(b, { rows: e[0].slice(), size: 16, palette: Object.assign({}, b.palette, e[1]) }); }; }
function facOpen(id, o) {
  o = o || {};
  const W = ((window.SHL_WORLD || {}).FACTIONS || {})[id] || {};
  if (o.emblem) FACX_EMB['f_' + id] = o.emblem;
  FAC[id] = Object.assign({ name: W.name || id, ic: 'ui_rep', how: '' }, FAC[id], FACX_EMB['f_' + id] ? { ic: 'f_' + id } : null, o.name ? { name: o.name } : null);
  if (!FAC_IDS.includes(id)) FAC_IDS.push(id);
  FAC_COL[id] = o.col || FAC_COL[id] || '#c9c3b0';
  FAC_PERK[id] = (FAC_PERK[id] || []).concat(o.perks || []).sort((a, b) => a[0] - b[0]);
  FAC_HOW[id] = (FAC_HOW[id] || []).concat(o.how || []);
  FAC[id].how = FAC_HOW[id].map(h => h[1]).join('、');
  const raw = SHL_ICONS.raw(FAC[id].ic), [c, g] = mkc(raw.size, raw.size); PX(g, raw.rows, raw.palette, 0, 0); ICON16.set('fac_' + id, c);   // 飄字用的小徽記
}
