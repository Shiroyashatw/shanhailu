/* 跨區行商（V2 世界拓展）：各圖 MAPS.<id>.spec 列的是本地特產——在產地的大區便宜，出了大區值錢，再隔一個大區更值錢。
   只乘買賣價（trade.js 的 PRICE_MULTS／SELL_MULTS），物品本身的價值不動。沒寫 region 的圖（灰窯原、鎮西、瘴澤…）都算西山，四面的大區都跟它相鄰。 */
const FAR = { HOME: 0.8, NEAR: 1.25, FAR: 1.6, HUB: 'xishan', NAME: { xishan: '西山', beishan: '北山', nanshan: '南山', dongshan: '東山', kunlun: '崑崙丘', haine: '海內' } };
const regionOf = (m) => (MAPS[m] && MAPS[m].region) || FAR.HUB;
function specHome(id) { for (const m in MAPS) if ((MAPS[m].spec || []).includes(id)) return regionOf(m); return null; }
function farMult(id) {
  const h = specHome(id), here = regionOf(mapId());
  return !h ? 1 : here === h ? FAR.HOME : here === FAR.HUB || h === FAR.HUB ? FAR.NEAR : FAR.FAR;
}
PRICE_MULTS.push((e, id) => farMult(id));
SELL_MULTS.push((e, it) => farMult(it.id));
// 說明卡多一行：哪裡的特產、在這裡的行情
const _farTip = itemTipHTML;
itemTipHTML = function (it, extra) {
  const h = specHome(it.id), m = h && farMult(it.id);
  return _farTip(it, h ? `<small>${FAR.NAME[h] || h}特產・${m < 1 ? '這裡是產地，便宜' : `離產地${m > FAR.NEAR ? '很' : ''}遠，這裡值錢`}</small>` + (extra ? '\n' + extra : '') : extra);
};
