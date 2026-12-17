// V2-LD 看得出什麼能動：每張圖上所有能互動的物件（objHint 有回、或 ODEF 帶 use），逐種檢查 objHint 有字、
// 站到旁邊畫一幀時真的有提示（採集點閃星、其他描黃邊）；每張圖四季各畫一幀不報錯。失敗結束碼 1。
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    closePanel(); S.t = 14 * 1440 + 600; waitTurn(); closePanel();
    const fail = [], out = { maps: 0, types: new Set(), checked: 0 }, ok = (c, m) => { if (!c) fail.push(m); };
    // 撞上去只冒一句話的點綴（跟一般的牆、桌子一樣不算互動），以及要條件才出現的（探脈的岩面、炭盆的差事、骰坊自己的位子、藏著的刺叢口）
    const FLAVOR = new Set([O.GHUT, O.GLAMP, O.QQ_HUT, O.QQ_HUTW, O.DCART, O.DESCORT, O.FDM_FOOT].concat(Object.values(FDS_ID).map(d => d.mark)).filter(o => o !== undefined));   // 勢力的標誌物、大風車塔腳：撞上去只有一句描述
    const COND = new Set([O.CLIFF, O.JK_BRAZIER, O.STOOL, O.QQ_HBUSH].filter(o => o !== undefined).concat(Object.values(O).filter(o => o >= 1440 && o < 1480)));   // 悟處（skill_luck.js）故意三格內才有說明
    // 畫一幀，記下這一幀真的描了黃邊或閃星的格子
    const shown = () => {
      const got = new Set(), d0 = drawObj, e0 = edgeOf, s0 = drawSparks; let cur = -1;
      drawObj = function (o, x, y, k, fr) { cur = k; return d0.apply(this, arguments); };
      edgeOf = function (im) { got.add(cur); return e0(im); };
      drawSparks = function (now, dn) { for (const k of SPARKS) got.add(k); return s0(now, dn); };
      ANIM.clear(); try { draw(performance.now()); } finally { drawObj = d0; edgeOf = e0; drawSparks = s0; }
      return got;
    };
    const go = (id) => {
      if (S.over) { closePanel(); revive(); } S.arrest = null; P.wanted = 0; P.hp = maxHp(); if (!countItem('lantern')) addItem('lantern', 1);
      if (/^guyao/.test(id) && !/^guyao/.test(mapId())) { if (mapId() !== 'wild') gotoMap('wild', 84, 30); dunEnter(); }
      if (/^dynd/.test(id) && !/^dynd/.test(mapId())) { gotoMap('wild', 84, 30); const s = dynSpawn('relic', {}); if (s) dyEnter(s); }
      if (mapId() !== id) gotoMap(id, 5, 5);
      closePanel(); headClose(); S.t = 14 * 1440 + 600; SHL_TIME._force({});
    };
    const used = {};   // 有 use 的物件：哪一種在哪張圖上有沒有說明
    for (const id of Object.keys(MAPS)) {
      try { go(id); } catch (e) { fail.push(`${id} 進不去：${e.message}`); continue; }
      if (mapId() !== id) { fail.push(`${id} 進不去`); continue; }
      out.maps++;
      const per = {};
      for (let k = 0; k < MW * MH; k++) {
        const o = OB[k]; if (!o || o === O.WIDE || o === O.BSTALL_R || !ODEF[o] || o === O.DOOR || o === O.EXIT) continue;
        let h; try { h = objHint(k); } catch (e) { fail.push(`${id} ${ODEF[o].n}（${o}）objHint 出錯：${e.message}`); continue; }
        if (ODEF[o].use) (used[o] || (used[o] = { n: ODEF[o].n, hint: 0, at: id })).hint |= !!h;
        if (!h) continue;
        out.types.add(o);
        ok(h.act && h.how, `${id} ${ODEF[o].n}（${o}）objHint 沒有字`);
        if (h.off || h.how === '站上去按 F' || h.how === '走過去') continue;   // 現在沒事做、田裡的作物、走過才看得到的前兆：不描
        const L = per[o] || (per[o] = []); if (L.length < 2) L.push(k);
      }
      for (const o in per) for (const k of per[o]) {
        const x = k % MW, y = (k / MW) | 0, px = P.x, py = P.y;
        const n = DIRS.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, c]) => inb(a, c));
        const at = n.find(([a, c]) => passable(a, c) && !entAt(a, c)) || n[0]; P.x = at[0]; P.y = at[1];
        if (!outdoors()) dunSee();
        const h = objHint(k); if (!h || h.off) { P.x = px; P.y = py; continue; }   // 說明看人站哪（刺叢裡外），換了位置就不算
        out.checked++;
        // 沒有自己的圖、畫在旁邊大物件上的（窯口畫在大窯上）：兩格內有描邊就算
        const got = shown(), near = [...got].some(q => Math.abs(q % MW - x) <= 2 && Math.abs(((q / MW) | 0) - y) <= 2);
        ok(got.has(k) || (!OBJSPR[o] && near), `${id} ${ODEF[o].n}（${o}）@${x},${y} 站在旁邊沒有閃星也沒描邊（${hintLine(h)}）`);
        P.x = px; P.y = py;
      }
      // 四季各畫一幀
      for (let s = 0; s < 4; s++) {
        S.t = (s * 30 + 14) * 1440 + 720; SHL_TIME._force({}); WXT = -1;
        try { draw(performance.now()); } catch (e) { fail.push(`${id} 季節 ${s} 畫圖出錯：${e.message}`); }
      }
    }
    for (const o in used) if (!used[o].hint && !FLAVOR.has(+o) && !COND.has(+o)) fail.push(`${used[o].n}（${o}，${used[o].at}）撞上去有事，但 objHint 沒有說明`);
    // 地圖上一開始沒有、事件放下去的（前兆、藏著的東西、前線的墳、小地點的路標）：放一個在空地上看說明與描邊
    gotoMap('wild', 30, 60); closePanel(); S.t = 14 * 1440 + 600;
    while (!passable(P.x, P.y) || DIRS.some(([dx, dy]) => OB[K(P.x + dx, P.y + dy)])) P.x++;
    const k = K(P.x + 1, P.y);
    for (const o in ODEF) {
      if (!ODEF[o].hint || used[o] || out.types.has(+o)) continue;
      OB[k] = +o; OVAR[k] = 0; let h = null; try { h = ODEF[o].hint(k, P.x + 1, P.y); } catch (e) { /* 要該圖的資料才說得出，略過 */ }
      if (h && h.act && !h.off && h.how === '撞上去') { out.checked++; ok(OBJSPR[o] && shown().has(k), `${ODEF[o].n}（${o}）放在路邊站旁邊沒描邊`); }
    }
    OB[k] = 0;
    out.types = out.types.size;
    return { fail, out };
  });
  if (errs.length) r.fail.push(...errs.slice(0, 10));
  console.log(JSON.stringify(r.out));
  if (r.fail.length) { console.log('FAIL\n' + r.fail.join('\n')); await b.close(); process.exit(1); }
  console.log('PASS'); await b.close();
})();
