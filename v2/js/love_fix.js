'use strict';
/* V2-M5 情緣收尾（docs/specs/batch52/b52_M5.md，字首 lyz）：溪口村回得去（紀巖住那裡，原本教學一走就回不來）、說明頁補喜事與婚後。
 * 其餘的修補直接寫在 love_play.js、wed.js、wed_life.js。 */

/* ---------- 灰窯驛站 ⇄ 溪口村：驛丞的目的地多一格；回程找村裡的車把式 ---------- */
const LYZ = { FARE: 6, MIN: 120, HY: [86, 46] };
const lyzBack = () => mapId() === 'xikou' && !S.tut;
// 回程不管官司：村子只有這一條路，不載就困住了
function lyzWhy(back) { const w = P.wanted, h = hour(); if (back) P.wanted = 0; try { return coachWhy() || (h + LYZ.MIN / 60 > 21 ? '天黑前到不了' : '') || (P.gold < LYZ.FARE && !back ? '銀兩不夠' : ''); } finally { P.wanted = w; } }
function lyzCoach(back) {
  const why = lyzWhy(back); if (S.over || S.arrest || S.tut) return false; if (why) { log(why + '。', 'bad'); return false; }
  headClose(); closePanel(); if (!back && mountRiding()) mountArrive('hy');
  P.gold -= Math.min(P.gold, LYZ.FARE); coachScene(); P._away = 1; passTime(LYZ.MIN, { safe: 1, fat: 0 }); P._away = 0; if (S.over) return false;
  gotoMap(...(back ? ['wild', ...LYZ.HY] : ['xikou', ...XK_DROP])); unstick();
  log(`車輪轆轆，搖了約 2 小時，到了${back ? '灰窯驛站' : '溪口村'}。`, 'sys'); save(); UI.refresh(); return true;
}
{ const F0 = coachMenu; coachMenu = function (e) {
  F0.apply(this, arguments); if (coachHere(e) !== 'hy' || !PANEL || S.tut) return; const R0 = PANEL.render;
  PANEL.on.lyz_go = () => { lyzCoach(); };
  PANEL.render = function () { const r = R0.apply(this, arguments), w = lyzWhy(); r.body = r.body.replace(/<\/div>$/, `<button class="cg" type="button" data-act="lyz_go"${w ? ' disabled' : ''}><img src="${icoURL('n_town')}" alt=""><b>溪口村</b><span>${LYZ.FARE} 兩</span><span>約 2 小時</span><em>${w}</em></button></div>`); return r; };
  renderPanel();
}; }
HB.lyz_back = [HB.coach[0], '上車'];
WK_TALK.push((e) => (e.def === 'xk_driver' && lyzBack() ? [{ act: 'lyz_back', label: '上車（往灰窯鎮）', extra: lyzWhy(1) || `${LYZ.FARE} 兩・約 2 小時`, dis: !!lyzWhy(1) }] : []));
WK_ON.lyz_back = () => { lyzCoach(1); };

/* ---------- 對話環超過八顆會從後面收進「其他」（fix51_ui.js）：情緣、喜事的鈕排到交談後面，才不會剛聽說就找不到 ---------- */
const LYZ_TOP = ['lyp_go', 'lyp_tell', 'lyp_home', 'lyp_buy', 'hun_ask', 'hun_info', 'hun_go', 'hun_date', 'hun_pei', 'hun_take', 'hun_toast', 'hun_candy', 'lyz_back'];
{ const F0 = talkOpts; talkOpts = function (e, sub) {
  const o = F0.apply(this, arguments); if (sub || !Array.isArray(o)) return o;
  const top = o.filter(x => LYZ_TOP.includes(x.act)); if (!top.length) return o;
  const rest = o.filter(x => !top.includes(x)); return rest.slice(0, 1).concat(top, rest.slice(1));
}; }

/* ---------- 情緣場景、邀約二選一：畫面上只留它自己的選項（請教、收過路錢…別的檔加的鈕都不出現；選完照舊） ---------- */
{ const F0 = headRows; headRows = function () {
  const rows = F0.apply(this, arguments); if (HEAD.kind !== 'ent' || !HEAD.on || !HEAD.on.lyp_p0) return rows;
  const o = rows.flat().filter(x => /^lyp_p\d$/.test(x.act)); return o.length ? [o] : rows;
}; }

/* ---------- 說明頁：情緣那一頁接著寫喜事與婚後 ---------- */
{ const F0 = helpPages; helpPages = function () {
  const p = F0.apply(this, arguments), h = p.find(x => x && x[0] === '情緣'); if (!h) return p;
  h[1] += yrNow(kv([['提親', `八顆心、交往滿 ${HUN.DAYS} 天、有自己的家，帶一對玉佩去說。玉佩帶一塊玉和 ${HUN.FEE} 兩，找賈掌櫃、鎮東天星掌櫃或青丘玉匠訂，隔天取`],
    ['訂日子', '訂了親，去找對方那個地方的里正、村長或客棧掌櫃，選日子、擺酒席。錢先付，退親不退'],
    ['喜事當天', '早上八點後（狐民入夜後）去對方家門口接人，走到場子、行三次禮，再敬客人幾杯。沒去會改期一次，再沒去就算了'],
    ['成親以後', '同一張圖有你的宅子對方就搬來，沒有就住對方家。早上一起吃飯，晚上替你包紮，隨時能同行。每年那天在家找對方說話'],
    ['冷落、和離', `連 ${JIA.COLD} 天沒說話，情一天天掉；不到 ${JIA.LOW} 顆心滿 ${JIA.END} 天對方會提和離。你要提，按「家裡的事」`]])); return p;
}; }
