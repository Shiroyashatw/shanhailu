// 每拍耗時：新行為檔全關 vs 全開，交替 5 輪取中位。用法：node perf.js <checkout>
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; window.LIVE_TEST = 1; window.WX_FORCE = { kind: 'clear', event: null };
    let s = 777; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + process.argv[2] + '/v2/index.html'); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const maps = [['wild', 83, 40], ['guandao'], ['zhenxi'], ['zhennan'], ['zhenbei'], ['zhendong'], ['qingqiu'], ['hanyuan'], ['yanzhou'], ['heishui'], ['xibei']], out = {};
  for (const [m, x, y] of maps) {
    out[m] = await p.evaluate(([m, x, y]) => {
      const SW = ['WN_OFF', 'WD_OFF', 'WE_OFF', 'WG_OFF', 'WF_OFF', 'WH_OFF', 'WK_OFF', 'WI_OFF'], set = (v) => { for (const k of SW) window[k] = v; };
      const step = () => { P.hp = maxHp(); P.sat = 80; P.fat = P.cold = 0; if (PANEL) closePanel(); headClose(); S.arrest = null; P.wanted = 0; passTime(2, { safe: 1 }); npcSync(); };
      if (mapId() !== 'wild') gotoMap('wild', GATE_X, TOWN[3] + 1); if (m !== 'wild') { const r = MAPS[m].town ? MAPS[m].town.rect : [40, 30, 60, 50]; let cx = (r[0] + r[2]) >> 1, cy = (r[1] + r[3]) >> 1; gotoMap(m, cx, cy); if (!passable(P.x, P.y, P)) { out: for (let d = 1; d < 12; d++) for (let i = -d; i <= d; i++) for (let j = -d; j <= d; j++) if (passable(cx + i, cy + j, P) && !entAt(cx + i, cy + j)) { P.x = cx + i; P.y = cy + j; break out; } } } else { P.x = x; P.y = y; }
      const T0 = Math.floor(S.t / 1440) * 1440 + 600, med = (a) => a.slice().sort((p, q) => p - q)[Math.floor(a.length / 2)], R = { off: [], on: [], max: 0, max0: 0, big: 0, big0: 0 };
      for (let r = 0; r < 5; r++) for (const v of [1, 0]) { set(v); S.t = T0; npcSync(); for (let i = 0; i < 20; i++) step(); let worst = 0; const t0 = performance.now(); for (let i = 0; i < 150; i++) { const a = performance.now(); step(); const d = performance.now() - a; if (d > worst) worst = d; if (d > 8) R[v ? 'big0' : 'big']++; } R[v ? 'off' : 'on'].push((performance.now() - t0) / 150); if (!v && worst > R.max) R.max = worst; if (v && worst > R.max0) R.max0 = worst; }
      set(0); const a = med(R.off), c = med(R.on); return { n: S.ents.filter(e => e.k === 'npc').length, off: +a.toFixed(2), on: +c.toFixed(2), pct: Math.round((c / a - 1) * 100), max: +R.max.toFixed(1), max_off: +R.max0.toFixed(1), over8: R.big, over8_off: R.big0 };
    }, [m, x, y]);
    console.log(m, JSON.stringify(out[m]));
  }
  console.log('errs', JSON.stringify(errs.slice(0, 3))); await b.close(); })();
