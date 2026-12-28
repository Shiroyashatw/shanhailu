// V2-C1 畫面收尾（第 51 批）：node v2/tests/see51.js
// 鎮民在樹後、牆後有淡影且比怪淡，孩子照舊；狀態列每個牌子都有圖示；八隻王的屍體、倒影、坐著的巫祝是 24 格新圖；懸賞令在意圖記號正上方；
// 同圖的怪 ≤ 6 組；下雨時簷邊有水花、有頂的物件底下沒有雨；每幀時間；WA_OFF 畫回原樣
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const assert = require('assert');
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async (off) => {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.setDefaultTimeout(300000);
    await p.addInitScript((off) => { window.ACT_FAST = true; window.NO_TUT = 1; window.STIR_OFF = true; window.EVT_OFF = true; window.CHAT_OFF = 1; if (off) window.WA_OFF = 1; }, off);
    p.on('pageerror', e => errs.push(e.message)); await p.goto('file://' + path.resolve(__dirname, '../index.html'));
    await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof waTags === 'function'); return p;
  };
  const p = await open(0), ev = (f, a) => p.evaluate(f, a);
  await ev(() => {
    closePanel(); save = () => {}; newGame(); closePanel(); S.t = 5 * 1440 + 660;
    window.T = {
      wx(w) { SHL_TIME._force({ wx: w }); WXT = -1; },
      go(m, x, y) { closePanel(); if (mapId() !== m) gotoMap(m, x, y); P.x = x; P.y = y; S.ents = []; if (S.pw) S.pw.list = []; FLOATS = []; hover = null; ANIM.clear(); closePanel(); refreshHUD(); },
      // 開關前後，那個人身上（12×14）顏色差多少
      diff(e, now, key) { const cap = (off) => { window[key] = off; draw(now); return vg.getImageData(Math.round(e.x * 16 - camx) + 2, Math.round(e.y * 16 - camy) - 2, 12, 14).data; }, a = cap(1), c = cap(0); let s = 0; for (let i = 0; i < a.length; i += 4) s += Math.abs(a[i] - c[i]) + Math.abs(a[i + 1] - c[i + 1]) + Math.abs(a[i + 2] - c[i + 2]); return s; },
      spot(f) { for (let y = 8; y < MH - 9; y++) for (let x = 16; x < MW - 16; x++) if (passable(x, y) && !OB[K(x, y)] && f(OB[K(x, y + 1)])) for (const [i, j] of [[-3, -2], [3, -2], [-3, 0], [3, 0]]) if (passable(x + i, y + j) && !OB[K(x + i, y + j)]) return [x, y, x + i, y + j]; return null; }
    }; T.wx('clear');
  });

  // 一、淡影：同一個位置、同一個人的樣子，鎮民比翻臉的（照怪的深淺）淡
  const g = await ev(() => {
    const out = {}, now = 1e6;
    for (const [n, m, f] of [['樹', 'qingqiu', (o) => (ODEF[o] || {}).n === '紅葉樹'], ['牆', 'wild', (o) => o === O.WALL_H || o === O.WALL_S]]) {
      T.go(m, 60, 40); const s = T.spot(f); T.go(m, s[2], s[3]);
      const put = (d) => { S.ents = []; const c = mkNpc(d); Object.assign(c, { x: s[0], y: s[1], st: 'n' }); S.ents.push(c); return c; }, D = Object.values(DEF);
      const c = put(D.find(d => d.race && !childIs({ k: 'npc', def: d.id || Object.keys(DEF).find(k => DEF[k] === d) }))), npc = T.diff(c, now, 'WA_OFF'); c.st = 'h'; const foe = T.diff(c, now, 'WA_OFF');
      c.st = 'n'; const sv = seeVis; seeVis = () => false; const hid = T.diff(c, now, 'WA_OFF'); seeVis = sv;
      const kid = put(D.find(d => d.job === 'kid')), k = childIs(kid) ? T.diff(kid, now, 'WA_OFF') : -1;
      S.ents = []; const e = Object.assign(mkMon('bandit', s[0], s[1], 'wa1'), { st: 'i' }); S.ents.push(e); const mon = T.diff(e, now, 'WA_OFF');
      out[n] = { npc, foe, hid, k, mon };
    }
    return out;
  });
  console.log('淡影', JSON.stringify(g));
  for (const n of ['樹', '牆']) { const r = g[n]; assert.ok(r.npc > 2000, n + '後的鎮民沒有淡影'); assert.ok(r.foe > r.npc * 1.2, n + '：鎮民沒有比怪淡'); assert.deepStrictEqual([r.hid, r.k, r.mon], [0, 0, 0], n + '：看不見的、孩子、怪不該變'); }

  // 二、狀態牌：程式裡每一個 class="tag" 的鍵都要有圖示，而且不是墊底的那顆星；真的掛上身也有
  const SRC = path.resolve(__dirname, '../js'), keys = new Set();
  for (const f of fs.readdirSync(SRC)) if (!/^(sack|renlu|evil_jy|see51)\.js$/.test(f)) for (const m of fs.readFileSync(path.join(SRC, f), 'utf8').matchAll(/<span class="tag[^>]*?\$\{tipAt\('([^']+)'( \+)?/g)) keys.add(m[1] + (m[2] ? (m[1].startsWith('light') ? 'lantern' : m[1] === 'xl_' ? 'mi' : m[1] === 'stage:' ? 'cold' : 'x') : ''));
  // 原本就自己帶圖的
  for (const k of ['bleed', 'poison', 'el:x', 'cultbrand', 'ycfu:x', 'wn']) keys.delete(k);
  assert.ok(keys.size > 40, '只找到 ' + keys.size);
  const tg = await ev((keys) => {
    const star = waImg('wa_bless'), bad = keys.filter(k => { const h = waTags(`<span class="tag"${tipAt(k)}>字</span>`); return !/<img/.test(h) || (h.includes(star) && !/bless/.test(k)); });
    T.go('wild', 60, 40); Object.assign(P, { stance: 1, shadow: 3, cold: 70, bleed: 3, poison: 4, shield: { v: 12, until: S.t + 99 }, defend: 1, corrupt: 8, wanted: 2, fdLime: S.t + 50, ypInk: S.t + 50, light: S.t + 200, xlD: { mi: S.t + 9, man: S.t + 9, brk: S.t + 9 } });
    P.lights = { lantern: { until: S.t + 100 }, torch: { until: S.t + 100 } }; S.cult = Object.assign({}, S.cult, { bless: S.t + 99 }); refreshHUD();
    const L = [...$('tags').querySelectorAll('.tag')], n = L.length, no = L.filter(t => t.querySelectorAll('img').length !== 1).map(t => t.textContent), txt = $('tags').textContent;
    window.WA_OFF = 1; refreshHUD(); const old = $('tags').querySelectorAll('img').length, same = $('tags').textContent === txt; window.WA_OFF = 0;
    // 圖示每一列都是八個字、用到的顏色都有
    const rows = Object.entries(EL_ICO_ROWS).filter(([, [r, c]]) => r.length !== 8 || r.some(x => x.length !== 8 || [...x].some(q => q !== '.' && !c[q]))).map(x => x[0]);
    for (const k of ['stance', 'shadow', 'cold', 'bleed', 'poison', 'shield', 'defend', 'corrupt', 'wanted', 'fdLime', 'ypInk', 'light', 'xlD', 'lights']) delete P[k]; P.wanted = 0; P.shadow = 0; P.cold = 0; P.bleed = 0; P.poison = 0; P.corrupt = 0; refreshHUD();
    return { bad, n, no, old, same, rows };
  }, [...keys]);
  console.log('狀態鍵', keys.size, '掛上身', tg.n);
  assert.deepStrictEqual([tg.bad, tg.no, tg.rows, tg.old, tg.same], [[], [], [], 2, true]); assert.ok(tg.n >= 18, '掛上身的只有 ' + tg.n);

  // 三、24 格的王：屍體、倒影、坐著的巫祝
  const kg = await ev(() => {
    const K8 = ['klx_luwu', 'klx_kaiming', 'klx_chiwang', 'dsx_wuming', 'hyn_lord', 'rooster', 'shaman', 'nsa_huodou'], v0 = vg, out = { corpse: [], refl: [], mark: {} }, cx = camx, cy = camy, X = P.x, Y = P.y; camx = camy = 0;
    // 記下這一筆畫了哪些圖
    const rec = (f) => { const [c, q] = mkc(80, 100), L = [], d = q.drawImage.bind(q); q.drawImage = (im, ...a) => { L.push(im); return d(im, ...a); }; vg = q; try { f(); } finally { vg = v0; } return [L, c]; };
    const at = [1.5, 3, 0], mon = (m) => Object.assign(mkMon(m, 1, 3, 9901), { st: 'i', aw: 1, fx: 1, _seed: 0 }), box = (c) => { const d = c.getContext('2d').getImageData(0, 0, 80, 100).data; let a = 99, z = 0; for (let y = 0; y < 100; y++) for (let x = 0; x < 80; x++) if (d[(y * 80 + x) * 4 + 3] > 200) { a = Math.min(a, y); z = Math.max(z, y); } return [a, z]; };
    P.x = 40; for (const m of K8) { const [L, c] = rec(() => drawCorpse(mon(m), at)), im = cbImg(foeLook(m), 'z0'); const [a, z] = box(c); if (!(im.width === 24 && L.includes(im) && z >= 60 && z <= 63 && z - a <= 24)) out.corpse.push([m, a, z]); }
    window.WA_OFF = 1; out.off = K8.some(m => rec(() => drawCorpse(mon(m), at))[0].some(i => i.width === 24)); window.WA_OFF = 0;
    const cm = CUR_MAP, k = K(1, 3), g0 = GR[k]; CUR_MAP = 'jiku1'; GR[k] = G.ASH; for (const m of K8) { WKL_STILL = 1; const L = rec(() => drawEnt(mon(m), at, 1000))[0].filter(i => i.width === 24 && i.height === 24); if (L.length !== 2) out.refl.push([m, L.length]); } CUR_MAP = cm; GR[k] = g0; WKL_STILL = 0;
    // 懸賞令：在頭的正中間、貼著意圖記號上緣；大小不跟著放大
    const R0 = R; for (const [n, m, o] of [['狼', 'wolf', {}], ['大狼', 'wolf', { wjBig: 1 }], ['塊頭大的狼', 'wolf', { yp: ['da'] }], ['王', 'klx_luwu', {}], ['屍王', 'corpse_king', {}]]) {
      const e = Object.assign(mon(m), o, { bt: 'x', hp: 1 }); P.x = 2; P.y = 3; let mk = null; R = (q, c, x, y, w, h) => { if (c === '#efe3bf' && w === 6 && h === 8) { const t = q.getTransform(); mk = [t.e + t.a * x, t.f + t.d * y, t.a]; } return R0(q, c, x, y, w, h); };
      const [, c] = rec(() => drawEnt(e, at, 1000)); R = R0; out.mark[n] = [...mk, WA_TOP === null, box(c)[0]];
    }
    camx = cx; camy = cy; P.x = X; P.y = Y; return out;
  });
  console.log('懸賞令', JSON.stringify(kg.mark));
  assert.deepStrictEqual([kg.corpse, kg.refl, kg.off], [[], [], false]);
  for (const [n, [x, , a]] of Object.entries(kg.mark)) assert.ok(x === 29 && a === 1, `${n}頭上的懸賞令歪了或被放大 ${x} ${a}`);
  assert.ok(kg.mark['狼'][1] > kg.mark['王'][1] && kg.mark['狼'][1] - kg.mark['王'][1] <= 9, '王頭上的懸賞令離頭太遠');

  // 四、同圖的怪（懸賞的 bt_ 是當局生出來的，照本尊畫、頭上有懸賞令，不算）；每個姿勢都畫得出來
  const dup = await ev(() => {
    const M = {}, bad = []; for (const m of Object.keys(FOE).filter(k => !k.startsWith('bt_'))) { const l = foeLook(m); let c; if (cbOf(l)) { c = cbImg(l, 's0'); if (/^wa_/.test(l.spr || '')) for (const q of ['s0', 's1', 'w0', 'w1', 'w2', 'w3', 'r0', 'r1', 'a0', 'z0']) { const d = cbImg(l, q).getContext('2d').getImageData(0, 0, 16, 16).data; for (let i = 0; i < d.length; i += 4) if (d[i] === 255 && !d[i + 1] && d[i + 2] === 255 && d[i + 3]) { bad.push(m + q); break; } } } else { const t = charTop(l, 2); let q; [c, q] = mkc(24, 28); q.drawImage(charSprite(l, 2), 4, 12); if (t) q.drawImage(t, 4, 12 - t.h); } const u = c.toDataURL(); (M[u] = M[u] || []).push(m); }
    return { G: Object.values(M).filter(x => x.length > 1).map(x => x.join('=')), bad };
  });
  console.log('同圖', dup.G.length, dup.G.join('／')); assert.ok(dup.G.length <= 6); assert.deepStrictEqual(dup.bad, [], '有查不到的顏色');
  // 彩繩野馬就是野馬，脖子上的五色繩由 race_fest.js 的 drawEnt 另外畫，不在底圖裡
  assert.ok(dup.G.every(x => /nsa_(fox|tz)ill/.test(x) || x === 'zq_yema=zq_wn_ma'), '除了狐影、塚主的分身（本來就要認不出來）還有同圖的');

  // 五、雨
  const rn = await ev(() => {
    const cap = (off, now) => { window.WA_OFF = off; draw(now); return vg.getImageData(0, 0, VW, VH).data; }, diff = (a, c, x, y, w, h) => { let n = 0; for (let j = Math.max(0, y); j < Math.min(VH, y + h); j++) for (let i = Math.max(0, x); i < Math.min(VW, x + w); i++) { const q = (j * VW + i) * 4; if (Math.abs(a[q] - c[q]) + Math.abs(a[q + 1] - c[q + 1]) + Math.abs(a[q + 2] - c[q + 2]) > 20) n++; } return n; };
    const out = {}; T.go('zhenxi', 60, 40); const B = BLD.find(q => bldOn(q)); T.go('zhenxi', B.x + (B.w >> 1), B.y + B.h + 2); T.wx('clear');
    const eave = () => { let n = 0, inn = 0; for (let i = 0; i < 6; i++) { const now = 1e6 + i * 130, a = cap(1, now), c = cap(0, now); n += diff(a, c, B.x * 16 - camx, (B.y + B.h) * 16 - camy, B.w * 16, 4); inn += diff(a, c, (B.x + 1) * 16 - camx, (B.y + 1) * 16 - camy, (B.w - 2) * 16, (B.h - 2) * 16 - 4); } return [n, inn]; };
    out.clear = eave(); T.wx('rain'); out.rain = eave(); T.wx('downpour'); out.down = eave();
    // 骨棚：拿掉雨絲（vdRain；打雷的閃光另外畫，留著）的畫面當底，比有沒有雨點落在棚裡
    for (const [n, m, o] of [['骨棚', 'nanhuang', O.NH_SHED]]) { T.go(m, 60, 40); const k = OB.indexOf(o), x = k % MW, y = (k / MW) | 0; T.go(m, x, y + 3); T.wx('downpour'); const s = OBJSPR[o], im = s.v[0][0], W = vdRain; const hit = (off) => { let t = 0; for (let i = 0; i < 8; i++) { const now = 2e6 + i * 370; vdRain = () => {}; const a = cap(off, now); vdRain = W; const c = cap(off, now); t += diff(a, c, x * 16 - camx + s.ox + 1, y * 16 - camy + s.oy + 2, im.width - 2, im.height - 3); } return t; }; out[n] = [hit(1), hit(0)]; }
    // 簷水：每一張有房子的圖，畫到房子格子上的只能是外牆那一格，不能進屋
    window.WA_OFF = 0; out.leak = 0; out.drip = 0; for (const [m, x, y] of [['zhenxi', 41, 23], ['zhenbei', 60, 23], ['xibei', 63, 7], ['miaoqun', 55, 9], ['kunlun', 72, 27], ['wild', 60, 40]]) {
      T.go(m, x, y); T.wx('downpour'); draw(3e6); const V = vdBin(), f = vg.fillRect; vg.fillRect = (a, c, w, h) => { out.drip++; for (const [q, z] of [[a, c], [a + w - 1, c + h - 1]]) { const k = K((q + camx) >> 4, (z + camy) >> 4); if (V[k] >= 0 && !wallish(OB[k])) out.leak++; } };
      try { for (let i = 0; i < 12; i++) waDrip(3e6 + i * 377, 0, 'downpour'); } finally { delete vg.fillRect; if (vg.fillRect !== f) vg.fillRect = f; }
    }
    window.WA_OFF = 0; T.wx('clear'); out.miss = [...WA_ROOF].filter(o => !OBJSPR[o]).length; out.roofs = WA_ROOF.size; return out;
  });
  console.log('雨', JSON.stringify(rn));
  assert.deepStrictEqual(rn.clear, [0, 0], '晴天也有水花'); assert.ok(rn.rain[0] > 10 && rn.down[0] > 100, '簷邊沒有水花'); assert.deepStrictEqual([rn.rain[1], rn.down[1], rn['骨棚'][1], rn.miss, rn.leak], [0, 0, 0, 0, 0]); assert.ok(rn.drip > 1000); assert.ok(rn['骨棚'][0] > 50);

  // 六、每幀時間：鎮南人最多的地方，開關交錯著量，取中位數。量主執行緒的 CPU 時間（cpulib.js），不受機器忙不忙影響；門檻照舊（一成＋0.2 毫秒）
  const n = await ev(() => {
    const D = Object.values(DEF).filter(d => d.race && d.job !== 'kid').slice(0, 24); T.go('zhennan', 60, 40); const F = []; for (let y = 8; y < MH - 9; y++) for (let x = 16; x < MW - 16; x++) if (passable(x, y) && !OB[K(x, y)] && vbCover([x, y])) F.push([x, y]);
    const n = F.map(q => F.filter(r => Math.abs(q[0] - r[0]) < 11 && Math.abs(q[1] - r[1]) < 6)).sort((a, b) => b.length - a.length)[0]; T.go('zhennan', n[0][0], n[0][1]); n.slice(1, 13).forEach((q, i) => { const c = mkNpc(D[i]); Object.assign(c, { x: q[0], y: q[1], st: 'n' }); S.ents.push(c); });
    const G = waGhost; let gh = 0; waGhost = () => gh++; draw(performance.now()); waGhost = G; T.now = performance.now(); return gh;
  });
  const cpu = await require('./cpulib')(p), run = (off) => cpu((off) => { window.WA_OFF = off; for (let i = 0; i < 20; i++) { T.now += 16; draw(T.now); ctx.getImageData(0, 0, 1, 1); } window.WA_OFF = 0; }, off);
  await run(0); await run(1); const c = await cpu.pair(() => run(0), () => run(1), 15), ms = { n, off: c.b / 20, d: c.d / 20 };
  console.log(`每幀 ${ms.off.toFixed(2)} 毫秒，開了多 ${ms.d.toFixed(2)}（${ms.n} 個人在牆後）`); assert.ok(ms.n >= 8 && ms.d < ms.off * .1 + .2, '每幀變慢 ' + JSON.stringify(ms));

  // 七、WA_OFF 載入前設：怪的樣子是原來的
  const q = await open(1); assert.deepStrictEqual(await q.evaluate(() => ['pit_wolf', 'wjbig_bug', 'nsb_turtle_t', 'hs_hunter'].map(m => foeLook(m).spr || foeLook(m).zz || foeLook(m).head)), ['wolf', 'bug', 'nsb_turtle', 'hood']);
  await b.close(); assert.deepStrictEqual(errs, [], '頁面錯誤 ' + errs.join(' | ')); console.log('see51 ok');
})().catch(e => { console.error(e); process.exit(1); });
