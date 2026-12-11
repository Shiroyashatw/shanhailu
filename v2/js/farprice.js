/* 跨區行商（V2 世界拓展）：各圖 MAPS.<id>.spec 列的是本地特產——在產地的大區便宜，每隔一個大區更值錢（×0.8、×1.25、×1.6、×2）。
   只乘買賣價（trade.js 的 PRICE_MULTS／SELL_MULTS），物品本身的價值不動。沒寫 region 的圖（灰窯原、鎮西、瘴澤…）都算西山，四面的大區都跟它相鄰。 */
const FAR = { MULT: [0.8, 1.25, 1.6, 2], HOME: 0.8, NEAR: 1.25, FAR: 1.6, HUB: 'xishan',
  NAME: { xishan: '西山', beishan: '北山', nanshan: '南山', dongshan: '東山', kunlun: '崑崙丘', haine: '海內', haiwai: '海外' },
  ADJ: { xishan: ['beishan', 'nanshan', 'dongshan', 'kunlun', 'haine'], haine: ['haiwai'] } };   // 大區之間怎麼相鄰（陸路、水路都算一步）
const regionOf = (m) => (MAPS[m] && MAPS[m].region) || FAR.HUB;
function specHome(id) { for (const m in MAPS) if ((MAPS[m].spec || []).includes(id)) return regionOf(m); return null; }
// 兩個大區隔幾步（0 同一區；最多算到 3）
function farHops(a, b) {
  const nb = (r) => (FAR.ADJ[r] || []).concat(Object.keys(FAR.ADJ).filter(k => FAR.ADJ[k].includes(r)));
  let seen = new Set([a]), cur = [a];
  for (let d = 0; d < 3; d++) { if (cur.includes(b)) return d; cur = cur.flatMap(nb).filter(r => !seen.has(r) && seen.add(r)); }
  return 3;
}
function farMult(id) { const h = specHome(id); return h ? FAR.MULT[farHops(regionOf(mapId()), h)] : 1; }
PRICE_MULTS.push((e, id) => farMult(id));
SELL_MULTS.push((e, it) => farMult(it.id));
// 說明卡多一行：哪裡的特產、在這裡的行情
const _farTip = itemTipHTML;
itemTipHTML = function (it, extra) {
  const h = specHome(it.id), m = h && farMult(it.id);
  return _farTip(it, h ? `<small>${FAR.NAME[h] || h}特產・${m < 1 ? '這裡是產地，便宜' : `離產地${m > FAR.NEAR ? '很' : ''}遠，這裡值錢`}</small>` + (extra ? '\n' + extra : '') : extra);
};
