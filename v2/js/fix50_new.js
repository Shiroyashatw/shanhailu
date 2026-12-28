'use strict';
/* V2-B1 新手指路與提示的小修（第 50 批）：住店寫幾點醒、鐵鋪寫自己打要多少、提燈附油、肉與鶴嘴鎬的說明、倒下醒來的說明不折。
 * 存檔只用旗標 S.flags.vaLamp（第一盞提燈附過油）、S.flags.vaKnife（提過獵刀，skin.js）。 */

// 住一晚：寫幾點醒；醒來天還黑著、店都關著就多一句
function vaWake() {
  const t = S.t + sleepMins(), h = Math.floor(t / 60) % 24;
  return `・睡到 ${clockOf(t)}${h >= 20 || h < 6 ? '（半夜醒，店都關著；18:00 後住才睡到天亮）' : ''}`;
}

// 這家的鐵砧打得出、你也會打：「自己打：生鐵 ×2（約 10 兩）・工錢 3 兩」。粗鐵店裡沒賣，用生鐵算
function vaForge(sh, id) {
  if (!PLACE_ST.duan[sh]) return '';
  const R = craftRecipes('duan').find(r => craftOut('duan', r) === id && craftKnown('duan', r)); if (!R) return '';
  let cost = 0;
  const L = Object.entries(R.mats).map(([m, n]) => {
    const k = m === 'ore_fe' ? 'pig_iron' : m, ps = Object.values(SHOPS).flatMap(s => (s.stock || []).filter(x => x[0] === k).map(x => x[2]));
    if (ps.length) cost += Math.min(...ps) * n;
    return `${ITEMS[k].n} ×${n}`;
  });
  return `自己打：${L.join('、')}${cost ? `（約 ${cost} 兩）` : ''}・工錢 ${craftStation(craftNew('duan', sh)).fee || 0} 兩`;
}

// 第一盞提燈附一份油
{ const B0 = buy; buy = function (e, i) {
  const s = (S.shops[shopOf(e)] || [])[i], n0 = countItem('lantern'), r = B0.apply(this, arguments);
  if (s && s.id === 'lantern' && countItem('lantern') > n0 && !S.flags.vaLamp) {
    S.flags.vaLamp = 1; addItem(DLT.lantern.oil, 1);
    log(`店家順手附了一份${ITEMS[DLT.lantern.oil].n}，夠照 ${DLT.lantern.steps * DSTEP / 60} 小時。`, 'good'); UI.refresh();
  }
  return r;
}; }

/* ---------- 說明 ---------- */
ITEMS.lantern.desc = `要另買${ITEMS[DLT.lantern.oil].n}（天星分號有賣），一份燒 ${DLT.lantern.steps * DSTEP / 60} 小時。地城裡照亮三步內的路；亮著的燈也會讓怪物早一步發現你。`;
// 肉：寫灰窯鎮上誰收（照 buysMult），寫在最前面：說明區一行放不下會截尾
for (const id of ['meat', 'xsa_boar']) {
  const who = ['hy_market', 'hy_leather'].filter(s => buysMult(s, { id, n: 1 })).map(s => SHOPS[s].n).join('、');
  ITEMS[id].desc = `${who}收。` + (ITEMS[id].desc || SHL_DATA.ITEMS[id].desc);
}
// 鶴嘴鎬是兵器：挖礦只認礦鎬（gather.js gatherFat）
{ const F0 = itemFx; itemFx = function (it) { const r = F0.apply(this, arguments); return it.id === 'yq_hezui' ? r + ' · 挖礦不算礦鎬，省不了力' : r; }; }

// 剛醒來那一下訊息列長高，說明才放得下
document.head.insertAdjacentHTML('beforeend', '<style>#log.keep:not(.open) { max-height: 380px; }</style>');
// 倒下醒來：誰救的、扣多少、東西在哪這幾行不折（hud2.js LOG_KEEP）
{ const R0 = revive; revive = function () {
  const last = S.log[S.log.length - 1], r = R0.apply(this, arguments);
  for (const m of S.log.slice(S.log.lastIndexOf(last) + 1)) if (/醒來。|都還在。$|^你昏了|：.{1,4}傷。|^傷不會自己好/.test(m.t)) LOG_KEEP.add(m);
  LOG_KEEP.t = S.t;
  UI.log(); return r;
}; }
