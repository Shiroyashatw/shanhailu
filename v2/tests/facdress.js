// V2-9C 勢力建築共用件：每家每一件都畫得出來（不是空白、不跟別家同一張）；每一處套用點至少有旗與門額（或立牌）；
// 擺了之後門前走得通、沒有把走得到的地方隔開；燈帶光色；起風旗換大擺的那張；標誌物撞上去有說明；facDressAdd 套得上新的一處
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    // 1. 圖：每家每件不空白、跟別家不同
    const blank = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n < 20; };
    const seen = {}; out.sets = FDS_ORDER.length;
    ok(FDS_ORDER.length >= 20, '勢力不到 20 家 ' + FDS_ORDER.length);
    for (const f of FDS_ORDER) {
      const id = FDS_ID[f], cv = { plaque: fdsPlaque(f), flag0: OBJSPR[id.flag].v[0][0], flag1: OBJSPR[id.flag].v[1][1], lamp: OBJSPR[id.lamp].v[0][0], mark0: OBJSPR[id.mark].v[0][0], mark1: OBJSPR[id.mark].v[1][0], post: OBJSPR[id.post].v[0][0] };
      for (const k in cv) { const c = cv[k]; if (!c || blank(c)) { fail.push(`${f} 的 ${k} 是空白`); continue; } const u = c.toDataURL(); if (seen[k + u]) fail.push(`${f} 的 ${k} 跟 ${seen[k + u]} 一樣`); seen[k + u] = f; }
      ok(cv.mark0.toDataURL() !== cv.mark1.toDataURL(), f + ' 的兩種標誌物一樣');
      ok(OBJSPR[id.flag].v[0][0].toDataURL() !== OBJSPR[id.flag].v[0][1].toDataURL(), f + ' 的旗不會擺');
      ok(ODEF[id.lamp].l > 0 && /^\d+,\d+,\d+$/.test(FDS_SET[f].light), f + ' 的燈不亮或沒有光色');
    }
    // 2. 每一處：旗、門額；門前走得通；沒有隔開
    const maps = [...new Set(FDS_SITES.map(s => s.map))]; out.sites = FDS_SITES.length; out.put = {};
    const walk = (k) => { const o = OB[k]; return GR[k] !== G.WATER && GR[k] !== G.DEEP && (!o || o === O.DOOR || !ODEF[o].b); };
    const reachN = (k0) => { const s = new Uint8Array(MW * MH), q = [k0]; s[k0] = 1; for (let h = 0; h < q.length; h++) { const c = q[h]; for (const [dx, dy] of DIRS) { const x = c % MW + dx, y = ((c / MW) | 0) + dy; if (!inb(x, y)) continue; const n = K(x, y); if (!s[n] && walk(n)) { s[n] = 1; q.push(n); } } } return q.length; };
    for (const m of maps) {
      const e = MAPS[m].entry || [P.x, P.y]; gotoMap(m, e[0], e[1]);
      const mine = []; for (let k = 0; k < MW * MH; k++) if (FDS_OF(OB[k])) mine.push([k, OB[k]]);
      for (const d of FDS_DONE[m] || []) {
        const s = d.site, [ox, oy] = FDS_DIR[d.face], front = K(s.door[0] + ox, s.door[1] + oy), tag = `${m} ${s.fac} ${s.door}`;
        out.put[tag] = Object.keys(d.put).join(',');
        ok(d.put.flag, tag + ' 沒有旗'); ok(d.plaque, tag + ' 沒有門額也沒有立牌');
        ok(walk(front), tag + ' 門前那格不通');
        const n1 = reachN(front); for (const [k] of mine) OB[k] = 0; const n0 = reachN(front); for (const [k, o] of mine) OB[k] = o;
        const nIn = mine.filter(([k]) => true).length;
        ok(n1 >= n0 - nIn, `${tag} 擺了之後走得到的少了 ${n0 - n1}（擺了 ${nIn} 件）`);
      }
      // 燈：每盞都有光色
      const lamps = mine.filter(([, o]) => FDS_OF(o)[1] === 'lamp');
      ok(lamps.every(([k]) => LIGHTS.some(L => K(L.x, L.y) === k && L.c)), m + ' 有燈沒加光');
      // 門額：門那格是門的都記進去了
      for (const d of FDS_DONE[m] || []) if (OB[K(d.site.door[0], d.site.door[1])] === O.DOOR) ok(FDS_PLQ_AT.get(m + ':' + K(d.site.door[0], d.site.door[1])) === d.site.fac, m + ' 門額沒記上');
    }
    // 3. 起風：旗換第二張（大擺）
    gotoMap('zhenbei', 48, 37); const fk = FDS_DONE.zhenbei[0].put.flag, fo = OB[K(fk[0], fk[1])];
    const w0 = SHL_TIME.windAt; SHL_TIME.windAt = () => ({ level: 0, dir: 'E' }); const calm = variantOf(fo, fk[0], fk[1], K(fk[0], fk[1]));
    SHL_TIME.windAt = () => ({ level: 3, dir: 'E' }); const windy = variantOf(fo, fk[0], fk[1], K(fk[0], fk[1])); SHL_TIME.windAt = w0;
    ok(calm === 0 && windy === 1, '起風旗沒換 ' + [calm, windy]);
    // 4. 標誌物撞上去：照種類說
    const mk = FDS_DONE.zhenbei.find(d => d.put.mark2), [mx, my] = mk.put.mark2;
    interactObj(mx, my); out.say = S.log[S.log.length - 1].t;
    ok(out.say && out.say.includes(FDS_MARK[mk.site.fac][2][1][0]), '撞標誌物沒說明 ' + out.say);
    // 5. 新登一處（第二波的用法）：換圖回來就擺上
    facDressAdd({ fac: 'crow', map: 'zhenbei', door: [91, 42], b: 'zb_b_yi' });
    gotoMap('zhennan', MAPS.zhennan.entry[0], MAPS.zhennan.entry[1]); gotoMap('zhenbei', 48, 37);
    const nd = FDS_DONE.zhenbei.find(d => d.site.fac === 'crow'); out.crow = nd && nd.put;
    ok(nd && nd.put.flag && nd.plaque && nd.face === 'n', '新登的一處沒擺上 ' + JSON.stringify(out.crow));
    let bad = 0; try { facDressAdd({ fac: 'nope', map: 'zhenbei', door: [1, 1] }); } catch (e) { bad = 1; } ok(bad, '沒有的勢力沒擋');
    FDS_SITES.pop();
    // 6. 單件：facDressPut
    const k = facDressPut('yinwu', 'lamp', 60, 60); ok(OB[k] === FDS_ID.yinwu.lamp && LIGHTS.some(L => L.x === 60 && L.y === 60 && L.c === FDS_SET.yinwu.light), 'facDressPut 的燈沒光'); OB[k] = 0;
    return { fail, out };
  });
  // 7. 畫面：鎮北破曉分營門前拍一張，看得到東西（不報錯）
  await p.evaluate(() => { closePanel(); P.x = 77; P.y = 48; });
  await p.waitForTimeout(300);
  console.log(JSON.stringify(r.out, null, 1));
  const fail = r.fail.concat(errs);
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exitCode = 1; } else console.log('OK facdress');
  await b.close();
})();
