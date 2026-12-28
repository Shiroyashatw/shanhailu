// V2-C4 每張地圖各進一次、真的按方向鍵各走 20 拍，不能有頁面錯誤；換圖換到一半丟錯要留在原來那張、照樣畫得出來。
// SEED=7 換亂數、ROUNDS=3 多跑幾輪（第二輪起打亂順序）
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.setDefaultTimeout(300000);
  await p.addInitScript((s0) => { window.NO_TUT = 1; window.ACT_FAST = true; let s = s0; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; Error.stackTraceLimit = 30; }, +process.env.SEED || 1);
  let cur = '開頁', n = 0; const fail = [];
  p.on('pageerror', e => { if (n++ < 5) fail.push(`${cur} 頁面錯誤：${e.stack || e.message}`); });
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);

  // 沒有地城狀態就直接換過去：丟錯，但人、門、鎮民都還在原來那張，下一幀畫得出來
  const half = await p.evaluate(() => {
    closePanel(); headClose(); const a = [mapId(), P.x, P.y, S.ents.length, Object.keys(DOORS).length]; let thrown = false; delete S.dun;
    try { gotoMap('guyao1', 5, 5); } catch (e) { thrown = true; }
    draw(performance.now()); return { thrown, a: a.join(), b: [mapId(), P.x, P.y, S.ents.length, Object.keys(DOORS).length].join(), cur: CUR_MAP };
  });
  if (!half.thrown || half.a !== half.b || half.cur !== 'wild') fail.push('換圖失敗沒有留在原來那張 ' + JSON.stringify(half));

  const ids = await p.evaluate(() => Object.keys(MAPS)); let moved = 0;
  for (let r = 0; r < (+process.env.ROUNDS || 1); r++) {
    if (r) ids.sort(() => Math.random() - .5);
    for (const id of ids) {
      cur = id;
      const er = await p.evaluate((id) => {
        try {
          if (S.over) { closePanel(); revive(); } S.arrest = null; P.wanted = 0; closePanel(); PANEL = null; headClose(); P.hp = maxHp(); P.sat = 80; P.fat = 0;
          if (/^guyao/.test(id) && !S.dun) { gotoMap('wild', GATE_X, TOWN[3] + 1); dunEnter(); }
          if (/^dynd/.test(id) && !dynX().dd) { gotoMap('guandao', 60, 40); dyEnter(dynSpawn('relic', {})); }
          const M = MAPS[id], e = (M.exits || [])[0], a = M.entry || (e ? [e.x, e.y] : [50, 40]); if (mapId() !== id) gotoMap(id, a[0], a[1]); unstick(); window.__at = K(P.x, P.y); return mapId() === id ? '' : '換到了 ' + mapId();
        } catch (e) { return e.stack; }
      }, id);
      if (er) fail.push(id + ' 進不去：' + er.slice(0, 400));
      for (let i = 0; i < 20; i++) await p.keyboard.press(['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'][((i / 5 | 0) + r) % 4]);
      moved += await p.evaluate(() => new Promise(f => requestAnimationFrame(() => f(+(__at !== K(P.x, P.y))))));
    }
  }
  if (moved < 30) fail.push('按了鍵幾乎都沒動 ' + moved);
  console.log(`${ids.length} 張地圖，${moved} 次走離進圖那格，頁面錯誤 ${n} 次`); await b.close();
  console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'maps51 ok'); process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
