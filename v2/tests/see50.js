// V2-B2 被擋住看不見（第 50 批）：node v2/tests/see50.js
// 怪在樹後、牆後、礦口後有淡影、貼身打的更深；埋伏死掉的、看不見的、鎮民不補；玩家走進右欄的框底下框變淡、走出來恢復；
// 傷害數字與字框、血條不相疊；地城小地圖沒有前一張圖的字；流血中毒有圖示；每幀不慢超過 10%
const { chromium } = require('playwright');
const assert = require('assert');
(async () => {
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.setDefaultTimeout(300000);
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; window.STIR_OFF = true; window.EVT_OFF = true; window.CHAT_OFF = 1; window.WA_OFF = 1; });   // WA_OFF：鎮民的淡影是 see51.js 的，這裡只驗怪
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof vbGhosts === 'function');
  const ev = (f, a) => p.evaluate(f, a);
  await ev(() => {
    closePanel(); save = () => {}; newGame(); closePanel(); S.t = 5 * 1440 + 660; SHL_TIME._force({ wx: 'clear' }); WXT = -1;
    window.T = {
      go(m, x, y) { closePanel(); if (mapId() !== m) gotoMap(m, x, y); P.x = x; P.y = y; S.ents = []; if (S.pw) S.pw.list = []; FLOATS = []; hover = null; ANIM.clear(); closePanel(); refreshHUD(); },
      mon(x, y, o) { const e = mkMon('bandit', x, y, 'vb' + S.uid++); Object.assign(e, { st: 'i' }, o); S.ents.push(e); return e; },
      // 那個人身上（12×14）開關前後差幾個像素
      diff(e, now) { const cap = (off) => { window.VB_OFF = off; draw(now); return vg.getImageData(Math.round(e.x * 16 - camx) + 2, Math.round(e.y * 16 - camy) - 2, 12, 14).data; }, a = cap(1), c = cap(0); let n = 0, s = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.abs(a[i] - c[i]) + Math.abs(a[i + 1] - c[i + 1]) + Math.abs(a[i + 2] - c[i + 2]); if (d > 12) n++; s += d; } window.VB_OFF = 0; return [n, s]; },
      // 南邊那格是這種物件的可站格；玩家站在兩三格外的空地
      spot(f) { for (let y = 8; y < MH - 9; y++) for (let x = 16; x < MW - 16; x++) if (passable(x, y) && !OB[K(x, y)] && f(OB[K(x, y + 1)], x, y)) for (const [i, j] of [[-3, -2], [3, -2], [-3, 0], [3, 0], [0, -3], [-2, -3], [2, -3]]) if (passable(x + i, y + j) && !OB[K(x + i, y + j)] && los(x + i, y + j, x, y)) return [x, y, x + i, y + j]; return null; }
    };
  });
  const r1 = await ev(() => {
    const out = {}, now = 1e6;
    for (const [n, m, f] of [['樹', 'qingqiu', (o) => (ODEF[o] || {}).n === '紅葉樹'], ['牆', 'wild', (o) => o === O.WALL_H || o === O.WALL_S], ['礦口', 'wild', (o) => o === O.MINE]]) {
      T.go(m, 60, 40); const s = T.spot(f); if (!s) { out[n] = null; continue; }
      T.go(m, s[2], s[3]); const e = T.mon(s[0], s[1]), far = T.diff(e, now);
      P.x = s[0] + (passable(s[0] - 1, s[1]) ? -1 : 1); P.y = s[1]; e.aw = 1; const hot = T.diff(e, now);
      e.dead = 1; const dead = T.diff(e, now); e.dead = 0; e.aw = 0;
      const sv = seeVis; seeVis = () => false; const hid = T.diff(e, now); seeVis = sv; S.ents = [];
      const c = mkNpc(Object.values(DEF).find(d => d.race && !d.kid)); c.x = s[0]; c.y = s[1]; c.st = 'n'; S.ents.push(c); P.x = s[2]; P.y = s[3]; const npc = T.diff(c, now);
      out[n] = { far, hot, dead: dead[0], hid: hid[0], npc: npc[0] };
    }
    // 空地上的怪：一樣
    T.go('wild', 60, 40); const s = T.spot((o, x, y) => [-2, -1, 0, 1, 2].every(i => [-1, 0, 1, 2, 3, 4, 5, 6].every(j => !OB[K(x + i, y + j)]))); T.go('wild', s[2], s[3]); out.open = T.diff(T.mon(s[0], s[1]), now)[0];
    return out;
  });
  console.log(JSON.stringify(r1));
  for (const n of ['樹', '牆', '礦口']) {
    const r = r1[n]; assert.ok(r, n + '找不到地方站');
    assert.ok(r.far[0] >= 40, `${n}後的怪沒有淡影 ${r.far}`); assert.ok(r.hot[1] > r.far[1], `${n}後正在打的沒有比較深 ${r.hot} ${r.far}`);
    assert.deepStrictEqual([r.dead, r.hid, r.npc], [0, 0, 0], n + '：死的、看不見的、鎮民不該補');
  }
  assert.strictEqual(r1.open, 0, '空地上的怪不該變');

  // 右欄的框：人在「眼下」底下、在「委託」底下、在框外
  const hud = await ev(() => {
    T.go('guandao', MW - 2, 12); window.GUIDE_FORCE = 1; for (const q of S.quests.filter(q => q.status === 'open').slice(0, 3)) questTake(q); closePanel(); refreshHUD();
    const box = () => [gnowEl, $('qhud')].map(el => el.getBoundingClientRect()), b0 = JSON.stringify(box());
    // 走到畫面位置對得上那個框的一列
    const under = (i) => { for (let y = 0; y < 14; y++) { P.y = y; ANIM.clear(); draw(1e6); const [, sy, ts] = placeAt(P, 1e6), r = box()[i]; if (sy + ts / 2 > r.top && sy + ts / 2 < r.bottom) return [gnowEl.style.opacity, $('qhud').style.opacity][i]; } return 'none'; };
    const out = { gnow: under(0), qhud: under(1) };
    window.VB_OFF = 1; draw(1e6); out.off = $('qhud').style.opacity; window.VB_OFF = 0; draw(1e6); out.on = $('qhud').style.opacity;
    P.x -= 8; ANIM.clear(); draw(1e6); out.away = [gnowEl.style.opacity, $('qhud').style.opacity]; out.same = JSON.stringify(box()) === b0; return out;
  });
  assert.deepStrictEqual(hud, { gnow: '0.25', qhud: '0.25', off: '', on: '0.25', away: ['', ''], same: true });

  // 字框、血條、傷害數字：記下 drawFloats 畫在哪
  const fl = await ev(() => {
    T.go('wild', 60, 40); const s = T.spot((o, x, y) => [-3, -2, -1, 0, 1, 2, 3].every(i => [-3, -2, -1, 0, 1, 2].every(j => !OB[K(x + i, y + j)]))); T.go('wild', s[0], s[1]);
    const e = T.mon(s[0] + 1, s[1], { aw: 1 }); e.hp = 9; const t0 = performance.now(), fr = ctx.fillRect.bind(ctx), ft = ctx.fillText.bind(ctx); draw(t0);
    const run = (off) => {
      window.VB_OFF = off; FLOATS = []; UI.float(e.x, e.y, '-5', '#fff'); UI.emote(e, '識相的，留下買路錢。'); UI.float(P.x, P.y, '-3', '#fff'); for (const f of FLOATS) f.t0 = t0;
      let bad = 0, box = null, ord = [], bar = (e.y * 16 - 7 - camy) * zoom; const ys = [];
      ctx.fillRect = (x, y, w, h) => { box = [x, y, x + w, y + h]; ord.push('框'); }; ctx.fillText = (t, x, y) => { if (/^-/.test(t)) { ord.push('數'); ys.push(y); } };
      for (let k = 1; k < 9; k++) { ord = []; ys.length = 0; drawFloats(t0 + k * 100); if (ys.some(y => y > box[1] && y - 14 < box[3])) bad++; if (ord[0] !== '框' || box[3] > bar) bad++; }
      delete ctx.fillRect; delete ctx.fillText; return bad;
    };
    const r = { on: run(0), off: run(1) }; window.VB_OFF = 0; FLOATS = []; return r;
  });
  assert.strictEqual(fl.on, 0, '字框還是壓到數字或血條'); assert.ok(fl.off > 0, '開關沒有作用 ' + JSON.stringify(fl));

  // 說話的泡泡（act.js say）：數字飄在它上面、不在它裡面，泡泡不壓血條
  const sy = await ev(async () => {
    const e = S.ents.find(e => e.k === 'mon'); e.hp = 9; FLOATS = []; say(e, '「把身上的東西都留下！」', { ms: 9000 }); let now = performance.now(); draw(now); draw(now);
    UI.float(e.x, e.y, '-5', '#fff'); UI.float(e.x, e.y, '-7', '#fff'); const r = SAY_RECTS[0], ft = ctx.fillText.bind(ctx), ys = []; let gap = 99; ctx.fillText = (t, x, y) => { if (t === '-5') ys.push([x / dpr, y / dpr]); else if (t === '-7') gap = Math.min(gap, ys[ys.length - 1][1] - y / dpr); else ft(t, x, y); };
    now = performance.now(); for (let k = 0; k < 8; k++) drawFloats(now + k * 100); delete ctx.fillText; FLOATS = []; for (const s of SAYS.slice()) sayDrop(s);
    return { n: ys.length, gap: gap > 12, up: ys.every(q => q[1] <= r[1] && q[0] > r[0] && q[0] < r[0] + r[2]), bar: r[1] + r[3] <= (e.y * 16 - 8 - camy) * zoom / dpr };
  });
  assert.deepStrictEqual(sy, { n: 8, gap: true, up: true, bar: true });

  // 地城小地圖：先站在有店家字的灰窯原，再進去
  const lab = await ev(() => Object.keys(MAPS).filter(m => /^(bsxd|bsxz|dsxsd|dsxsf1|klxd|klxnest|yug)/.test(m)).map(m => {
    newGame(); closePanel(); gotoMap('wild', 60, 40); closePanel(); buildMini(); const n = () => MINILAB.getContext('2d').getImageData(0, 0, MINILAB.width, MINILAB.height).data.filter((v, i) => i % 4 === 3 && v).length, a = n();
    gotoMap(m, 20, 15); closePanel(); return [m, a > 0, n()];
  }));
  console.log(lab.length + ' 張地城小地圖');
  assert.strictEqual(lab.length, 22); assert.deepStrictEqual(lab.filter(x => !x[1] || x[2]), [], '小地圖還有前一張圖的字');

  // 流血、中毒的圖示
  const tg = await ev(() => { closePanel(); P.bleed = 3; P.poison = 4; refreshHUD(); const r = ['bleed', 'poison'].map(k => { const t = document.querySelector(`#tags [data-tip="${k}"]`); return [t.textContent, !!t.querySelector('img').src]; }); P.bleed = P.poison = 0; refreshHUD(); return r; });
  assert.deepStrictEqual(tg, [['流血 3', true], ['中毒 4', true]]);

  // 每幀時間：紅葉林裡 3 隻怪都在樹後（8 隻全在樹後約 +15%），開關交錯各量 15 段、每段 20 幀，取中位數。
  // 量主執行緒的 CPU 時間（cpulib.js），不量牆上時鐘：機器忙時同一景牆鐘 2.2 變 10 毫秒，CPU 時間一直是 2.6；門檻照舊（一成＋0.2 毫秒）
  const n = await ev(() => {
    T.go('qingqiu', 68, 11); let n = 0; for (let y = 5; y < 18 && n < 3; y++) for (let x = 58; x < 78 && n < 3; x++) if ((ODEF[OB[K(x, y + 1)]] || {}).n === '紅葉樹' && passable(x, y) && !OB[K(x, y)] && !entAt(x, y)) { T.mon(x, y); n++; x += 2; }
    T.now = performance.now(); return n;
  });
  const cpu = await require('./cpulib')(p), run = (off) => cpu((off) => { window.VB_OFF = off; for (let i = 0; i < 20; i++) { T.now += 16; draw(T.now); ctx.getImageData(0, 0, 1, 1); } window.VB_OFF = 0; }, off);
  await run(0); await run(1); const c = await cpu.pair(() => run(0), () => run(1), 15), ms = { n, off: c.b / 20, d: c.d / 20 };
  console.log(`每幀 ${ms.off.toFixed(2)} 毫秒，開了多 ${ms.d.toFixed(2)}（${ms.n} 隻怪在樹後）`);
  assert.ok(ms.n === 3 && ms.d < ms.off * .1 + .2, '每幀變慢 ' + JSON.stringify(ms));
  await b.close();
  assert.deepStrictEqual(errs, [], '頁面錯誤 ' + errs.join(' | '));
  console.log('see50 ok');
})().catch(e => { console.error(e); process.exit(1); });
