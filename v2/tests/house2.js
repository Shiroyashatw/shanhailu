// V2-9J 房子與地磚：換畫法不動地圖（跟擋掉 art_house2.js 的那一頁逐圖比）、地板鋪 8×8 看不出重複、牆角接得起來、窗光位置照舊、門三種樣子、時間
// 用法：node v2/tests/house2.js　　不存固定的雜湊：別人改地圖時這支不用跟著改
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), errs = []; let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const open = async (old) => {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.setDefaultTimeout(600000);
    // 固定亂數：兩頁的地圖才能比
    await p.addInitScript(() => { window.ACT_FAST = true; window.RS = 7; Math.random = () => ((RS = Math.imul(RS, 1103515245) + 12345 & 0x7fffffff) / 0x7fffffff); });
    if (old) await p.route(/art_house2\.js/, r => r.abort()); else p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + path.resolve(__dirname, '../index.html'), { waitUntil: 'commit' }); await p.waitForFunction(() => document.readyState === 'complete' && typeof S !== 'undefined' && S && P);
    return p;
  };
  // 每張圖：GR、OB、走不走得過、窗與門在哪、夜裡的燈
  const data = (old) => {
    const rg = renderGround;   // 只有六鎮與溪口村真的畫地（看畫地動不動資料），其他只比資料，省時間
    renderGround = function () { if (!old && (YJ_T[CUR_MAP] || CUR_MAP === 'xikou')) rg(); };
    closePanel(); const h = (a) => { let x = 7; for (const v of a) x = (Math.imul(x, 31) + v) | 0; return x; }, out = {};
    const go = [...Array(ODEF.length).keys()].map(o => ODEF[o] && ODEF[o].b ? 1 : 0);
    for (const m in MAPS) { if (/^(guyao|dynd)/.test(m)) continue;   // 要先開一輪地城才進得去
      const M = MAPS[m]; RS = 99; try { gotoMap(m, ...(M.start || M.enter || [56, 40])); } catch (e) { out[m] = 'ERR ' + e.message; continue; } closePanel();
      out[m] = [h(GR), h(OB), h(Array.from(OB, (o, k) => go[o] * 2 + (DOORS[k] ? 1 : 0))), JSON.stringify(BLD.map(q => [q.id, q.wins, q.doors.map(d => [d[0], d[1]])]))].join('|'); }
    renderGround = rg; GCACHE.clear(); return out;
  };
  const lamps = () => { gotoMap('wild', 80, 24); closePanel(); S.t = Math.floor(S.t / 1440) * 1440 + 1320; const X = xwLight; xwLight = function () { BLD.forEach((q, i) => { LIT[i] = 1; }); return X.apply(this, arguments); }; draw(performance.now()); xwLight = X; return JSON.stringify([XW.wins, BLD.flatMap(q => q.wins.map(w => w.join()))]); };
  // 進圖畫地（清掉快取）與一拍的時間，各取最短的一次
  const time = () => { const o = {}; for (const m of ['wild', 'zhennan']) { const M = MAPS[m]; gotoMap(m, ...(M.start || M.enter || [56, 40])); closePanel(); let g = 1e9, f = 1e9;
    for (let i = 0; i < 2; i++) { GCACHE.clear(); const t = performance.now(); renderGround(); cv.getContext('2d').getImageData(0, 0, 1, 1); g = Math.min(g, performance.now() - t); }
    for (let i = 0; i < 6; i++) { const t = performance.now(); for (let j = 0; j < 3; j++) draw(t); f = Math.min(f, (performance.now() - t) / 3); } o[m] = [Math.round(g), +f.toFixed(1)]; } return o; };
  const p0 = await open(true), p1 = await open(false), d0 = await p0.evaluate(data, true), d1 = await p1.evaluate(data, false);
  const bad = Object.keys(d0).filter(m => d0[m] !== d1[m]), err = Object.keys(d1).filter(m => /^ERR/.test(d1[m]));
  ok(Object.keys(d1).length > 20 && !bad.length && !err.length, `${Object.keys(d1).length} 張圖的 GR、OB、可走格、窗、門跟以前一樣 ${bad} ${err.map(m => d1[m].slice(0, 80))}`);
  const l0 = await p0.evaluate(lamps), l1 = await p1.evaluate(lamps); ok(l0 === l1 && JSON.parse(l1)[0] > 0, '夜裡落地的窗光一樣多、位置一樣');
  const r = await p1.evaluate(() => {
    const out = { fl: {}, corner: [], doors: {}, wins: {}, pal: [] };
    // 每種地板鋪 8×8 格：左右、上下相鄰的兩格不一樣的比例
    const all = {}; for (const t in YJ_T) { for (const n in YJ_T[t].fl) { const f = YJ_T[t].fl[n]; if (f[1]) all[f[0]] = f[1]; } for (const n in YJ_T[t].pave) all[YJ_T[t].pave[n][0]] = YJ_T[t].pave[n][1]; }
    for (const n in all) { const T = yjPat(n, all[n]), cell = (x, y) => { const a = []; for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) a.push(T.px[(y * 16 + j) * 128 + x * 16 + i]); return a.join(); }; let d = 0, c = 0;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const q = cell(x, y); if (x < 7) { c++; if (cell(x + 1, y) !== q) d++; } if (y < 7) { c++; if (cell(x, y + 1) !== q) d++; } } out.fl[n] = +(d / c).toFixed(2); }
    // 六鎮每種牆：一間 6×5 的屋子四個角與相鄰的牆頂接得起來＝牆頂那一圈沒有透明的洞
    for (const m in YJ_T) { const M = MAPS[m]; gotoMap(m, ...(M.start || M.enter || [56, 40])); const old = OB.slice(), bin = BIN.slice(); let hole = 0, n = 0;
      for (const w of [O.WALL_H, O.WALL_S, O.WALL_T]) { for (let y = 38; y < 46; y++) for (let x = 48; x < 58; x++) { OB[K(x, y)] = 0; BIN[K(x, y)] = -1; } for (let y = 40; y < 45; y++) for (let x = 50; x < 56; x++) if (y === 40 || y === 44 || x === 50 || x === 55) OB[K(x, y)] = w;
        const [c, g] = mkc(160, 144); for (let y = 40; y < 45; y++) for (let x = 50; x < 56; x++) if (OB[K(x, y)]) drawWall(g, w, (x - 48) * 16, (y - 38) * 16, x, y, isWallObj(OB[K(x, y + 1)]), 0);
        const d = g.getImageData(0, 0, 160, 144).data, A = (x, y) => d[(y * 160 + x) * 4 + 3]; n++;
        for (let x = 36; x < 124; x++) for (const y of [27, 91]) if (!A(x, y)) hole++; for (let y = 27; y < 104; y++) for (const x of [40, 120]) if (!A(x, y)) hole++; }
      OB.set(old); BIN.set(bin); out.corner.push(m + ':' + hole + '/' + n);
      const door = (o, l) => { const [c, g] = mkc(16, 28); yjDoor(g, 0, 12, o, 5, 5, O.WALL_H, l, null); return c.toDataURL(); }; out.doors[m] = new Set([door(false, false), door(true, false), door(false, true)]).size;
      const win = (w) => { const [c, g] = mkc(16, 28); drawWall(g, O.WIN_H, 0, 12, 5, 5, false, w); return c.toDataURL(); }; out.wins[m] = new Set([win(0), win(1), win(2)]).size; }
    return out;
  });
  ok(Object.values(r.fl).every(v => v > .9), '每種地板 8×8 看不出重複：' + JSON.stringify(r.fl));
  ok(r.corner.length === 6 && r.corner.every(c => /:0\/3$/.test(c)), '六鎮的牆角都接得起來：' + r.corner.join(' '));
  ok(Object.values(r.doors).every(v => v === 3), '六鎮的門：開、關、上鎖三種樣子'); ok(Object.values(r.wins).every(v => v === 3), '六鎮的窗：白天、亮燈、熄燈三種樣子');
  const t0 = await p0.evaluate(time), t1 = await p1.evaluate(time); console.log('     [進圖畫地 ms, 一拍 ms]　改前 ' + JSON.stringify(t0) + '　改後 ' + JSON.stringify(t1));
  const s = (t, i) => Object.values(t).reduce((a, v) => a + v[i], 0); ok(s(t1, 0) < s(t0, 0) * 2.5 + 1500 && s(t1, 1) < s(t0, 1) * 1.4 + 6, '進圖與一拍沒有明顯變慢');
  ok(!errs.length, '沒有錯誤 ' + errs.join('|'));
  await b.close(); process.exit(fails ? 1 : 0);
})();
