// 物品圖示（第 31 批 PE）：每一樣物品都拿得到圖示（不空白、不是通用包裹替代圖）；icons_fix.js 重畫的跟舊圖不一樣；藥草彼此不重複；地上掉落物的小圖跟著換
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    const fail = [], url = (c) => c.toDataURL();
    ITEMS.__fb = { n: '', ic: '__none' }; const fb = url(itemIcon16('__fb')); delete ITEMS.__fb; ICON16.delete('__fb');
    const parcel = url(itemIcon16('parcel')), U = {};
    for (const id in ITEMS) {
      const c = itemIcon16(id), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; U[id] = url(c);
      let on = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) on++;
      if (on < 8) fail.push(id + ' 圖示是空的');
      if (U[id] === fb || (U[id] === parcel && id !== 'parcel')) fail.push(id + ' ' + ITEMS[id].n + ' 用了通用替代圖');
    }
    // 藥草：舊版分類 herb 加上第二版的幾樣野生藥草，彼此不能同圖
    const herbs = Object.keys(ITEMS).filter(id => SHL_DATA.ITEM_CLASS[id] === 'herb' || ['che_qian', 'shuang_ling', 'gu_rong', 'wu_yin', 'snow_herb', 'mist_orchid', 'ghost_mush', 'mafei', 'mint', 'ginger', 'red_zhi', 'ye_vine'].includes(id)), seen = {};
    for (const id of herbs) { if (seen[U[id]]) fail.push(`藥草同圖：${id} 跟 ${seen[U[id]]}`); seen[U[id]] = id; }
    // 第 48 批（9K）重畫的：十二尊神像、三籠獸各是各的，不能同圖
    const k9 = Object.keys(YK_ICON), u9 = new Set(k9.map(id => U[id])); if (k9.length < 25 || u9.size !== k9.length) fail.push(`icons_cute4.js 有同圖的：${u9.size}／${k9.length}`);
    // 地上的 8×8 小圖從新圖縮（先記下，拿掉新圖後比）
    const fix = Object.keys(ICON_FIX), small = {}; for (const id of fix) small[id] = url(itemIcon(id));
    if (fix.length < 40) fail.push('重畫的太少：' + fix.length);
    for (const id of fix) if (!ITEMS[id]) fail.push('ICON_FIX 有不存在的物品 ' + id);
    for (const id of fix) delete ICON_FIX[id];
    for (const id of fix) { if (url(itemIcon16(id)) === U[id]) fail.push(id + ' 重畫後跟舊圖一樣'); ICONC.delete(id); if (url(itemIcon(id)) === small[id]) fail.push(id + ' 地上的小圖沒跟著換'); }
    return { fail, n: Object.keys(ITEMS).length, fix: fix.length, herbs: herbs.length };
  }).catch(e => ({ fail: ['evaluate ' + e.message] }));
  console.log(JSON.stringify({ n: r.n, fix: r.fix, herbs: r.herbs }));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'icons ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
