// 第 39 批 9J 西山的勢：窯幫、白虎軍、屍傀門、蠱母堂、窮奇寨。
// 每家：據點有大件地標與門面（旗、徽紋）、差事牌在、四件以上差事、兩件以上事件；全區有兩家對上的事件；
// 定時的事到了時辰人會來、過了會走、訊息列只提一次；屍傀半夜轉頭；開窯那天灰窯多一批碗；擺了東西不截斷路。
// 用法：node v2/tests/fach_xishan.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
const shots = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    newGame(); closePanel();
    const calm = () => { P.hp = maxHp(); P.sat = 100; P.fat = 0; S.over = null; S.arrest = null; P.wanted = 0; closePanel(); headClose(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const at = (h, m) => { S.t = Math.floor(S.t / 1440) * 1440 + h * 60 + (m || 0); };
    const FS = ['yaobang', 'warlord', 'shikui', 'gumu', 'qiongqi'];
    // 1. 差事與事件的數量
    for (const f of FS) {
      ok(Object.values(FQ_T).filter(T => T.f === f).length >= 4, `${f} 差事不到四件`);
      ok(Object.values(FE).filter(D => D.f[0] === f && D.f.length === 1).length >= 2 || Object.values(FE).filter(D => D.f.includes(f)).length >= 2, `${f} 事件不到兩件`);
      ok(fqBoardsOf(f).some(B => B.x !== undefined), `${f} 據點沒有差事牌`);
    }
    ok(Object.values(FE).some(D => D.f.length === 2 && D.f.some(f => FS.includes(f))), '西山沒有兩家對上的事件');
    out.n = Object.fromEntries(FS.map(f => [f, [Object.values(FQ_T).filter(T => T.f === f).length, Object.values(FE).filter(D => D.f.includes(f)).length]]));
    // 2. 每張圖：地標、門面、差事牌擺上了；牌子旁邊走得到
    const LM = { wild: [O.XS_KILN], zhenxi: [O.XS_ARCH, O.XS_PIL], yangzhai: [O.XS_PUP, O.XS_FAN], zhangze: [O.XS_TOAD], guchao: [], qiongqi: [O.XS_BGATE, O.XS_TOTEM, O.XS_WINE, O.XS_SPIT] };
    const reachAll = (sx, sy) => { const seen = new Uint8Array(MW * MH), q = [K(sx, sy)]; seen[q[0]] = 1; let n = 0;
      while (q.length) { const k = q.pop(); n++; const x = k % MW, y = (k / MW) | 0; for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy, nk = K(nx, ny); if (inb(nx, ny) && !seen[nk] && passable(nx, ny)) { seen[nk] = 1; q.push(nk); } } } return seen; };
    out.maps = {};
    for (const m in LM) {
      calm(); gotoMap(m, 5, 5); calm(); festSync();
      const obs = Object.values(OB); for (const o of LM[m]) ok(obs.includes(o), `${m} 沒有 ${ODEF[o].n}`);
      const f = XJ_EMB[m][0]; ok(Object.keys(OB).some(k => { const x = FDS_OF(OB[k]); return x && x[0] === f && x[1] === 'flag'; }), `${m} 沒有${f}的旗`);
      const Bs = Object.values(FQ_B).filter(B => B.m === m && B.x !== undefined);
      const [, ex, ey] = XJ_EMB[m]; ok(passable(ex, ey), `${m} 門前徽紋那格站不上去`); const seen = reachAll(ex, ey);
      for (const B of Bs) {
        ok(OB[K(B.x, B.y)] === O.FQ_BOARD, `${B.id} 牌子沒擺上`);
        ok(DIRS.some(([dx, dy]) => seen[K(B.x + dx, B.y + dy)]), `${B.id} 從門前走不到牌子`);
      }
      out.maps[m] = { boards: Bs.length, reach: seen.reduce((a, v) => a + v, 0) }; ok(out.maps[m].reach >= 300, `${m} 門前被圍成死角（只走得到 ${out.maps[m].reach} 格）`);
    }
    // 3. 定時的事
    out.rt = {};
    for (const id in XJ_RT) {
      const R0 = XJ_RT[id]; calm(); gotoMap(R0.m, 5, 5); calm();
      let h = -1; while (S.t < 1440 * 10) { S.t += 10; if (R0.on()) { h = S.t; break; } }
      ok(h >= 0, `${id} 十天裡一次都沒到時辰`); if (h < 0) continue;
      festSync(); const n = S.ents.filter(e => e.def && e.def.startsWith(`xjr_${id}_`)).length;
      ok(n === R0.crew.length, `${id} 時辰到了人沒來（${n}/${R0.crew.length}）`);
      const l0 = S.log.length; for (let i = 0; i < 3; i++) { S.t++; mapTick({}); }
      const said = S.log.slice(l0).filter(l => (l.t || l.text || l) === R0.msg).length; ok(said === 1, `${id} 訊息列提了 ${said} 次`);
      while (R0.on()) S.t += 10; festSync();
      ok(!S.ents.some(e => e.def && e.def.startsWith(`xjr_${id}_`)), `${id} 時辰過了人沒走`);
      out.rt[id] = [Math.floor(h / 1440), (h % 1440) / 60, n];
    }
    // 屍傀半夜轉頭
    gotoMap('yangzhai', 5, 5); at(0, 10); const k = K(...XJ.pup[0]); ok(variantOf(OB[k], ...XJ.pup[0], k) === 1, '半夜屍傀沒轉頭'); at(3); ok(variantOf(OB[k], ...XJ.pup[0], k) === 0, '平時屍傀也轉頭');
    // 開窯：灰窯天星分號多一批碗，三天後收
    calm(); S.face = null; gotoMap('wild', 84, 20); calm();
    while (!xjKilnDay(day() + 1)) S.t += 1440;
    S.t = (Math.floor(S.t / 1440) + 1) * 1440 + 5 * 60; dawn();
    ok(SHOPS.hy_market.stock.some(r => r.fe && r[0] === 'xj_bowl'), '開窯那天灰窯沒多碗');
    // 4. 地標撞上去有說明
    gotoMap('zhenxi', 5, 5); ODEF[O.XS_ARCH].use(); ok(/點卯/.test(document.body.innerText), '虎坊撞上去沒說明'); closePanel();
    return { fail, out };
  });
  if (shots) {
    const fs = require('fs'); fs.mkdirSync(shots, { recursive: true });
    for (const [m, x, y, h] of [['wild', 50, 15, 6], ['zhenxi', 22, 25, 6], ['yangzhai', 22, 25, 0], ['guchao', 44, 26, 18], ['qiongqi', 27, 26, 21], ['zhangze', 20, 63, 22]]) {
      await p.evaluate(([m, x, y, h]) => { closePanel(); gotoMap(m, x, y); S.t = (Math.floor(S.t / 1440) + 3) * 1440 + h * 60 + 5; festSync(); closePanel(); }, [m, x, y, h]);
      await p.waitForTimeout(400); await p.screenshot({ path: path.join(shots, `xj_${m}.png`) });
    }
  }
  console.log(JSON.stringify(r.out));
  const fail = r.fail.concat(errs);
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exitCode = 1; } else console.log('OK fach_xishan');
  await b.close();
})();
