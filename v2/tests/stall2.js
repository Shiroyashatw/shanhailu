// V2-9I 攤位差異化：每鎮十六種攤型兩兩剪影差四分之一以上、相鄰不同型也不同布色（六鎮各 20 天）、攤主與後一排的臉沒被蓋到、
// 佔格不變、存貨三段與賣完、夜燈、雨雪、每拍時間；真鍵盤走到攤前買東西，攤上的貨跟著變少。用法：node v2/tests/stall2.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.STIR_OFF = true; window.NO_TUT = 1; window.CHAT_OFF = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'), { timeout: 120000 }); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {}; newGame(); closePanel(); S.tut = null; SEASON = 0;
    const px = (t, k, f = 0, o = {}) => { const [, q] = mkc(XAM_W, YI_H); yiPaint(q, t, k, f, o); return q.getImageData(0, 0, XAM_W, YI_H).data; }, solid = (d) => Array.from({ length: d.length / 4 }, (_, i) => d[i * 4 + 3] > 200);
    const diff = (a, c) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - c[i]) + Math.abs(a[i + 1] - c[i + 1]) + Math.abs(a[i + 2] - c[i + 2]) + Math.abs(a[i + 3] - c[i + 3]) > 30) n++; return n; };
    // 1. 剪影：兩張遮罩不同的像素 ÷ 兩張疊起來的像素
    let min = [9];
    for (let t = 0; t < 6; t++) { const M = XAM_TYPES.map(k => solid(px(t, k))); for (let i = 0; i < 16; i++) for (let j = 0; j < i; j++) { let x = 0, u = 0; M[i].forEach((a, n) => { if (a !== M[j][n]) x++; if (a || M[j][n]) u++; }); if (x / u < min[0]) min = [+(x / u).toFixed(3), x, XAM_TOWNS[t], XAM_TYPES[j], XAM_TYPES[i]]; ok(x / u >= .25, `${XAM_TOWNS[t]} ${XAM_TYPES[j]} 跟 ${XAM_TYPES[i]} 的剪影太像 ${(x / u).toFixed(3)}`); } }
    out.min = min;
    // 2. 攤主的臉（攤圖裡 x 4–12、y 22–28）：十六種小東西、四格、雨雪夜都不蓋
    const face = (t, k, f, o) => { const m = solid(px(t, k, f, o)); for (let y = 22; y <= 28; y++) for (let x = 4; x <= 12; x++) if (m[y * XAM_W + x]) return true; return false; };
    for (let t = 0; t < 6; t++) for (const k of XAM_TYPES.concat('my')) { for (let e = 0; e < 16; e++) ok(!face(t, k, 0, { e }), `${XAM_TOWNS[t]} ${k} 小東西 ${e} 蓋到臉`); for (let f = 1; f < 4; f++) ok(!face(t, k, f, { nt: 1, wet: 1 }), `${XAM_TOWNS[t]} ${k} 第 ${f} 格蓋到臉`); }
    SEASON = 3; for (const k of XAM_TYPES) { ok(!face(0, k, 0, {}), k + ' 的雪蓋到臉'); } const win = px(0, 'guo'); SEASON = 0; ok(diff(win, px(0, 'guo')) > 40, '冬天棚上沒雪');
    // 3. 存貨四段：每少一段圖就不一樣；空的比滿的少很多東西；夜裡有燈、下雨棚布變深、會動
    const c0 = px(0, 'guo');
    for (const k of XAM_TYPES) { const L = [0, 1, 2, 3].map(s => px(0, k, 0, { s })); for (let s = 1; s < 4; s++) ok(diff(L[s - 1], L[s]) >= 6, `${k} 存貨第 ${s} 段看不出來 ${diff(L[s - 1], L[s])}`); ok(diff(L[0], L[3]) >= 60, `${k} 賣完了還像有貨 ${diff(L[0], L[3])}`); ok(diff(L[0], px(0, k, 0, { nt: 1 })) >= 20, k + ' 夜裡沒燈'); }
    ok(diff(c0, px(0, 'guo', 0, { wet: 1 })) > 100, '雨天油紙傘沒變深');
    for (const k of ['bing', 'mian', 'kao']) ok([1, 2, 3].every(f => diff(px(0, k, f), px(0, k, f - 1)) > 4), k + ' 沒有熱氣或煙');
    // 4. 六鎮：佔格、相鄰不同型不同色、後一排的臉
    const set = (map, t, d, h, v) => { S.t = (d - 1) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); SHL_TIME.weatherHere = () => 'clear'; if (twOf(t)) twOf(t).P = v; npcSync(); S.xam.p[t] = { v, d: day() }; delete S.xam.lv[t]; npcSync(); };
    const fam = (o) => xamMine(o) || o === O.XV_MY; out.near = {};
    for (const t of XAM_TOWNS) {
      const map = Object.keys(MAPS).find(k => MAPS[k].town && MAPS[k].town.id === t && MAPS[k].town.market), M = MAPS[map].town.market; gotoMap(map, ...M.spots[0]);
      const at = new Set(M.slots.map(s => K(s[0], s[1]))), chk = (w) => { for (let k = 0; k < MW * MH; k++) if (fam(OB[k]) !== at.has(k)) ok(false, `${t} ${w} 攤子的格子不對 ${k % MW},${k / MW | 0}`);
        for (const [x, y] of M.slots) ok(OB[K(x + 1, y)] === O.WIDE && !passable(x, y) && !passable(x + 1, y) && !OB[K(x, y - 1)] && !OB[K(x, y + 1)] && !OB[K(x + 1, y + 1)], `${t} ${w} ${x},${y} 的五格不對`); };
      set(map, t, 12, 10, 78); chk('鼎盛'); for (const e of S.ents) if (e.xam && e.xam.i !== undefined && !e.xam.bye) ok(e.x === M.slots[e.xam.i][0] && e.y === M.slots[e.xam.i][1] - 1, t + ' 攤主站錯位子');
      set(map, t, 12, 20, 78); chk('夜裡'); set(map, t, 13, 10, 30); chk('蕭條');
      let n = 0, hue = 0; for (let d = 11; d <= 30; d++) { set(map, t, d, 10, 78); const pl = xamPlan(t, M); M.slots.forEach((a, i) => M.slots.forEach((c, j) => { if (j >= i || !pl[i] || !pl[j] || !xamNear(a, c)) return; n++; ok(pl[i].slice(0, -1) !== pl[j].slice(0, -1), `${t} 第 ${d} 天相鄰兩攤都是 ${pl[i]}`); if (YI_SLOT.get(K(a[0], a[1])).c === YI_SLOT.get(K(c[0], c[1])).c) hue++; })); }
      out.near[t] = [n, hue]; ok(hue <= n * .3, `${t} 相鄰的布色撞太多 ${hue}/${n}`);
      // 後一排：別的攤主不在攤圖蓋得到的地方（圖頂在攤面往上 38 px）
      for (const [x, y] of M.slots) for (const [a, c] of M.slots) if ((a === x || a === x + 1) && c - 1 < y - 1) ok(c - 1 <= y - 3, `${t} ${x},${y} 的攤蓋到 ${a},${c - 1} 攤主的臉`);
    }
    // 緊挨著攤子後面（y−2）站了人：攤頂變淡，臉看得到；人走了就變回來
    gotoMap('wild', ...MAPS.wild.town.market.spots[0]); set('wild', 'huiyao', 12, 10, 78); { const [x, y] = MAPS.wild.town.market.slots[0], k = K(x, y), v = () => { NOW++; return variantOf(OB[k], x, y, k); }, e0 = S.ents; S.ents = S.ents.filter(e => !(e.y === y - 2 && (e.x === x || e.x === x + 1))); P.x = x; P.y = y + 1; const a = v(); P.y = y - 2; const b2 = v(); S.ents = e0; ok(b2 === a + 16384, '後面有人攤頂沒變淡 ' + [a, b2]); }
    const top = (d) => { let n = 0; for (let i = 0; i < 14 * XAM_W; i++) n = Math.max(n, d[i * 4 + 3]); return n; }; for (const k of XAM_TYPES.concat('my')) ok(top(px(0, k, 0, { bh: 1 })) < 90, k + ' 後面有人時頂上還是實的');
    for (let t = 0; t < 6; t++) for (const [i, k] of [...XAM_TYPES.entries()]) { const c = yiTrim(t, 3, (OB[1] = O.XAM_S0, OVAR[1] = i, 1)), d = c.getContext('2d').getImageData(5, 26, 9, 7).data; ok(!d.some((v, n) => n % 4 === 3 && v > 200), k + ' 的棚飾蓋到臉'); }
    // 5. 每拍、每張圖
    gotoMap('wild', ...MAPS.wild.town.market.spots[0]); set('wild', 'huiyao', 12, 10, 78); const T = []; for (let i = 0; i < 40; i++) { const a = performance.now(); npcSync(); T.push(performance.now() - a); } T.sort((a, c) => a - c); out.sync = +T[20].toFixed(2); ok(T[4] < 8, '市集每拍太慢 ' + T[4]);
    const [x, y] = MAPS.wild.town.market.slots[0], a = performance.now(); for (let i = 0; i < 5000; i++) variantOf(OB[K(x, y)], x, y, K(x, y)); out.pick = +((performance.now() - a) / 5000).toFixed(4); ok(out.pick < .1, '挑圖太慢 ' + out.pick);
    // 燈泡、捐修、玩家的攤：每一種攤型都有地方掛
    for (const k of XAM_TYPES.concat('my')) ok(YI_AT[k] && YI_AT[k].rim && YI_AT[k].top && YI_AT[k].rope, k + ' 沒有掛燈的地方');
    // 走動的小販：背的、拿的、頭、身形合起來兩兩不同（孩子不算）
    const L = XAM_WALK.slice(0, XV_W0).filter(w => !w[1].kid).map(w => [w[1].back, w[1].hand, w[1].head, w[1].build].join()); ok(new Set(L).size === L.length, '逛街的人輪廓一樣'); ok(new Set([0, 1, 2, 3].map(i => xamHawkDef('huiyao', i).look.back)).size === 4, '行商背的一樣');
    // 真鍵盤那一段：站到第一攤右下
    set('wild', 'huiyao', 12, 10, 78); S.ents = S.ents.filter(e => e.xam && e.xam.i !== undefined); P.gold = 9999; P.inv = []; P.x = x + 1; P.y = y + 1; const sh = S.ents.find(e => e.xam.i === 0).def; return { out, fail, sh };
  });
  const st = () => p.evaluate((sh) => ({ x: P.x, gold: P.gold, e: PANEL && PANEL.e ? PANEL.e.def : '', n: S.shops[sh].reduce((a, q) => a + q.n, 0), s: yiStage(sh), v: (() => { const [x, y] = MAPS.wild.town.market.slots[0]; return variantOf(OB[K(x, y)], x, y, K(x, y)); })() }), r.sh);
  const until = async (k, f) => { for (let i = 0; i < 15; i++) { await p.keyboard.press(k); for (let j = 0; j < 5; j++) { await p.waitForTimeout(120); const s = await st(); if (f(s)) return s; } } return st(); }, ck = (c, m) => { if (!c) r.fail.push(m); };
  const s0 = await st(); await until('ArrowLeft', s => s.x !== s0.x); let s = await until('ArrowUp', q => q.e); ck(s.e === r.sh, '撞攤子沒開店 ' + JSON.stringify(s)); ck(s0.s === 0, '一早的攤不是滿的');
  await until('ArrowRight', () => true); for (let i = 0; i < 60 && s.s === 0; i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(120); const q = await st(); if (q.n === s.n && i % 3 === 2) await p.keyboard.press('ArrowDown'); s = q; }
  ck(s.n < s0.n && s.gold < s0.gold && s.s > 0 && s.v !== s0.v, '買了一堆攤上的貨沒變少 ' + JSON.stringify([s0, s])); r.out.buy = [s0.n, s.n, s.s];
  const e = await p.evaluate((sh) => { const L = S.shops[sh], o = []; for (const u of [.5, .1, 0]) { const n = yiFull(sh); L.forEach((q, i) => { q.n = i ? 0 : Math.round(n * u); }); o.push(yiStage(sh)); } return o; }, r.sh); ck(e.join() === '1,2,3', '三段存貨不對 ' + e);
  console.log(JSON.stringify(r, null, 1)); console.log('ERRS', JSON.stringify(errs)); await b.close();
  if (r.fail.length || errs.length) process.exit(1); console.log('stall2 ok');
})();
