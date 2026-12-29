// V2-O2 節與介面的小補（js/fix52.js、see.js、folk_meet.js、stir3b.js）：
// 鎮東說書整場至少四個鎮民來聽；狀態列正在發生的事一定有一個看得到名字、不超過 560 像素；人擠的地方名牌不疊；
// 毛民交頭山多五天採集好處（別族沒有、過期就沒）；不再有「走散」的朝聖客、香客
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.setDefaultTimeout(600000);
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; window.STIR_OFF = true; window.EVT_OFF = true; window.CHAT_OFF = 1; window.LV_OFF1 = 1;
    let s = 4242; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  const bad = []; p.on('pageerror', e => bad.push(e.message)); p.on('console', m => { if (m.type() === 'error') bad.push(m.text().slice(0, 200)); });
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad.push(m); };
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  await p.evaluate(() => { LV_PAUSE = 1; save = () => {}; newGame(); closePanel(); S.seed = 12345;
    window.T = {
      free(ax, ay) { for (let r = 0; r < 40; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = ax + dx, y = ay + dy; if (Math.max(Math.abs(dx), Math.abs(dy)) === r && inb(x, y) && passable(x, y) && !entAt(x, y) && BIN[K(x, y)] < 0 && OB[K(x, y)] !== O.DOOR) { P.x = x; P.y = y; return; } } },
      go(m, t, x, y) { S.t = t; SHL_TIME._force({ wx: 'clear' }); if (m !== mapId()) gotoMap(m, x, y); T.free(x, y); closePanel(); headClose(); if (S.pw) S.pw.list = []; S.ents = S.ents.filter(e => e.k !== 'mon'); npcSync(); festSync(); },
      step(n) { for (let i = 0; i < n; i++) { P.hp = maxHp(); P.sat = 80; P.fat = 0; P.cold = 0; S.arrest = null; if (PANEL) closePanel(); if (HEAD) headClose(); passTime(2, { safe: 1 }); npcSync(); } }
    }; });

  const tale = await p.evaluate(() => { T.go('zhendong', 6 * 1440 + 960, 58, 37); T.step(31); const v = stirStart('xp_tale'), got = new Set(); stirSync();
    while (S.t < v.t0 + 240 && stOn('xp_tale')) { T.step(1); for (const e of S.ents) if (e._whW && e._whW.n < 0 && e.x === e._whW.x && e.y === e._whW.y) got.add(e.def); }
    const n = [...got]; if (stOn('xp_tale')) stirEnd(stOn('xp_tale'), 'neglect'); return n; });
  ok(tale.length >= 4, '鎮東說書來聽的人 ' + tale);
  // 沒有鎮的圖也照常走一步
  await p.evaluate(() => { T.go('qingqiu', 73 * 1440 + 1200, 69, 47); T.step(5); });

  const bar = await p.evaluate(() => { const o = { n: 0, none: [], wide: [], here: [] };
    for (const m of ['wild', 'zhangze', 'hanyuan', 'zhenxi']) { T.go(m, 240 * 1440 + 600, 56, 40);
      for (let d = 0; d < 120; d++) { S.t = (240 + d) * 1440 + 600; refreshHUD(); const I = document.getElementById('info'), ev = [...I.querySelectorAll('.seg.ev')].filter(s => !/^・?(明天|再 )/.test(s.textContent)); if (!ev.length) continue; o.n++;
        const vis = ev.filter(s => s.querySelector('.tx').offsetWidth > 20); if (!vis.length) o.none.push(m + d); if (I.offsetWidth > 560) o.wide.push(m + d);
        const h = ev.find(s => s.dataset.tip === 'fl:' + flHere()); if (h && !vis.includes(h)) o.here.push(m + d); } } return o; });
  ok(bar.n > 60 && !bar.none.length && !bar.wide.length && !bar.here.length, '狀態列一定有節名、不超寬 ' + JSON.stringify(bar));

  await p.evaluate(() => { T.go('guandao', 251 * 1440 + 360, 74, 14); T.step(30); T.free(74, 14); }); await p.waitForTimeout(800);
  const tag = await p.evaluate(() => { const R = [], D0 = ctx.drawImage; let over = 0; ctx.drawImage = function (c, x, y) { const r = [x, y, c.width, c.height]; if (R.some(o => x < o[0] + o[2] && o[0] < x + r[2] && y < o[1] + o[3] && o[1] < y + r[3])) over++; R.push(r); return D0.apply(this, arguments); }; seeTags(performance.now()); delete ctx.drawImage; return [R.length, over]; });
  ok(tag[0] >= 12 && tag[1] === 0, '祭旗那天的名牌 ' + tag);

  const kai = await p.evaluate(() => { const run = (race) => { delete S.wo; xiSet(race); const F = FLX.wo_kaif; T.go('fusang', (240 + flStart(F)) * 1440 + 700, 70, 50); T.step(2); const g0 = affixSum('gather'); woKd().got = 3; addItem('herb_zx', 3); ODEF[O.WO_PILE].use(); const o = HEAD && HEAD.opts.find(q => /全部/.test(q.label)); if (!o) return ['沒選項']; headClose(); o.fn();
      const r = [affixSum('gather') - g0, stirTags().includes('節福')]; S.t += 5 * 1440 + 1; r.push(affixSum('gather') - g0); return r; }; return [run('maomin'), run('human')]; });
  ok(JSON.stringify(kai) === '[[20,true,10],[10,false,10]]', '毛民交頭山多一成五天、別族沒有 ' + JSON.stringify(kai));

  const say = await p.evaluate(() => JSON.stringify([XQ_PIL, KLX_EVNPC, DEF.klx_lost0.role]));
  ok(!/走散/.test(say), '香客、朝聖客還有走散的說法');
  console.log(bad.length ? 'FAIL ' + JSON.stringify(bad) : 'fix52 ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
