delete require.cache[require.resolve('./h.js')]; const H = require('./h.js');
const goto = async (page, id, scene, hour, wx) => { await page.evaluate(([id, scene, hour, wx]) => { const g = SHL, S = g.state; S.t = Math.floor(S.t / 1440) * 1440 + Math.round(hour * 60); SHL_TIME._force({ wx }); S.loc = id; S.scene = scene; S.townTab = null; S.street = null; S.overlay = null; S.event = null; g._k.emit(); }, [id, scene, hour, wx]); for (let i = 0; i < 80; i++) { if (await page.evaluate((id) => { const s = SHL_LOCAL3D.state(); return !!s && SHL_LOCAL3D.on() && s.here === id; }, id)) break; await page.waitForTimeout(100); } await page.waitForTimeout(2500); };
// per-rAF sampler: frame interval + accumulated three.js draw calls / triangles since last rAF (renderer.info.autoReset=false, reset by us)
const start = (page) => page.evaluate(() => { const R = SHL_STAGE3D.renderer(); R.info.autoReset = false; R.info.reset(); const M = window.__m = { on: true, fr: [], t0: performance.now() }; let last = performance.now(); const f = (t) => { if (!M.on) return; const i = R.info.render; M.fr.push([t - last, i.calls, i.triangles]); R.info.reset(); last = t; requestAnimationFrame(f); }; requestAnimationFrame((t) => { last = t; R.info.reset(); requestAnimationFrame(f); }); });
const stop = (page) => page.evaluate(() => { const R = SHL_STAGE3D.renderer(), M = window.__m; M.on = false; R.info.autoReset = true; const fr = M.fr.slice(1), d = fr.map((q) => q[0]), sum = d.reduce((a, b) => a + b, 0), mx = Math.max.apply(null, d), r1 = (v) => Math.round(v * 10) / 10;
  let wmin = 1e9, acc = 0, n = 0; d.forEach((x) => { acc += x; n++; if (acc >= 1000) { wmin = Math.min(wmin, n * 1000 / acc); acc = 0; n = 0; } });
  const drawn = fr.filter((q) => q[1] > 0), med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
  return { durationMs: Math.round(sum), rafFrames: fr.length, avgFps: r1(fr.length * 1000 / sum), minFps1sWindow: wmin === 1e9 ? null : r1(wmin), minFpsInstant: r1(1000 / mx), maxFrameMs: r1(mx), longFramesOver50ms: d.filter((x) => x > 50).length,
    sceneDraws: drawn.length, sceneDrawsPerSec: r1(drawn.length * 1000 / sum), 'renderer.info.render.calls(perDrawnFrame,median)': med(drawn.map((q) => q[1])), 'calls(max)': drawn.length ? Math.max.apply(null, drawn.map((q) => q[1])) : 0, 'renderer.info.render.triangles(perDrawnFrame,median)': med(drawn.map((q) => q[2])), 'triangles(max)': drawn.length ? Math.max.apply(null, drawn.map((q) => q[2])) : 0 }; });
const snap = (page) => page.evaluate(() => { const R = SHL_STAGE3D.renderer(), s = SHL_LOCAL3D.state(); const b = SHL_STAGE3D.bench(SHL_LOCAL3D._t.draw, 20); return { 'SHL_STAGE3D.level()': SHL_STAGE3D.level(), status: SHL_STAGE3D.status(), 'probe(ms, 開局第一個場景量的)': b.probe, 'bench(draw,20)': { avgMs: b.avg, maxMs: b.max, size: b.size }, 'renderer.info.memory.textures': R.info.memory.textures, 'renderer.info.memory.geometries': R.info.memory.geometries, programs: R.info.programs ? R.info.programs.length : null, area: s && s.area, here: s && s.here, mood: s && s.mood, clock: document.querySelector('[data-testid=clock]').textContent.trim() }; });
const CASES = [['huiyao_day', 'huiyao', 'town', 10, 'clear', '灰窯鎮・白天 10:00 晴'], ['huiyao_night', 'huiyao', 'town', 22, 'clear', '灰窯鎮・黑夜 22:00 晴'], ['fuzhao_rain', 'fuzhao', 'wild', 10, 'rain', '腐骨沼（甲・北岸與水寨）・白天 10:00 雨'], ['guyao', 'guyao', 'dungeon', 10, 'clear', '亂葬古窯（窯口外景）・白天 10:00 晴']];
async function run(page, fx, mark, shots) {
  const R = { fx }, mk = mark || (() => 0);
  await H.boot(page, G.base, 20261202, fx ? '' : '&fx=0'); R.env = await H.env(page);
  R.atBoot = await page.evaluate(() => ({ level: SHL_STAGE3D.level(), status: SHL_STAGE3D.status() }));
  for (const [key, id, scene, hour, wx, label] of CASES) {
    await goto(page, id, scene, hour, wx); const r = R[key] = { label };
    if (shots) await H.shot(page, 'S7_' + key + '.png');
    r.clipFrom = mk(); await start(page); await page.waitForTimeout(10000); r.idle = await stop(page);
    const tgt = await page.evaluate((id) => { const all = Array.from(document.querySelectorAll('[data-testid^=o3-spot-], [data-testid^=exit-]')).map((e) => e.dataset.testid).filter((t) => t !== 'o3-spot-' + id); return all.find((t) => /^o3-spot-/.test(t)) || all[0] || null; }, id);
    r.walkTarget = tgt;
    if (tgt) { r.walkTargetLabel = await page.evaluate((t) => document.querySelector('[data-testid=' + t + ']').textContent.trim().slice(0, 30), tgt); await start(page); const t0 = Date.now(); await H.clickSel(page, '[data-testid=' + tgt + ']'); await page.mouse.move(1270, 715); await page.waitForTimeout(250);
      for (let i = 0; i < 150; i++) { const b = await page.evaluate(() => { const fd = document.querySelector('.lc3fade'); return SHL_LOCAL3D.walking() || !!(SHL_LOCAL3D.hold && SHL_LOCAL3D.hold()) || (fd && parseFloat(getComputedStyle(fd).opacity) > 0.01); }); if (!b) break; await page.waitForTimeout(50); }
      await page.waitForTimeout(300); r.walk = await stop(page); r.walk.clickToStandMs = Date.now() - t0 - 300; }
    r.clipTo = mk(); r.snapshot = await snap(page);
  }
  return R;
}
const out = { item: 'S7', note: '地點立體場景 FPS。同一頁依序：灰窯鎮白天→灰窯鎮夜→腐骨沼雨→亂葬古窯（用 page.evaluate 直接設 S.loc／S.scene／S.t 與 SHL_TIME._force({wx})，不經趕路）。每一處先等 2.5 秒，閒置 10 秒（idle），再點場景裡一個小地點／出口讓主角走一段（walk）。avgFps／minFps＝頁內 rAF 間隔（上限是螢幕更新率 60）；sceneDrawsPerSec＝這段時間立體場景實際重畫的次數÷秒（場景閒置時不是每一幀都重畫）。renderer.info.render.calls／triangles＝每次重畫時 three.js 的累計（一次重畫＝場景＋後製數個 pass 的總和；量的時候把 renderer.info.autoReset 關掉、每個 rAF 自己歸零，量完改回）。snapshot：level、probe（開局在灰窯鎮自動量的那一次，ms／幀）、bench(draw,20)（此場景連畫 20 幀、每幀 readPixels 同步的平均 ms）、memory.textures／geometries（同一頁累計，走過的場景都還在）。fx_on＝預設、不錄影（主要數字）；fx_off＝?fx=0 對照（fx=0 不開動畫迴圈、走路不演）；recorded＝錄短片那一趟（對照）。', };
out.fx_on = await run(page, true, null, true);
out.fx_off = await run(page, false, null, false);
const V = await H.video(G, (p, mark) => run(p, true, mark, false)); out.recorded = V.ret; out.videos = {};
for (const c of CASES) { const r = V.ret[c[0]]; out.videos[c[0]] = V.cut('S7_' + c[0] + '.mp4', r.clipFrom - 0.3, Math.min(r.clipTo + 0.2, r.clipFrom + 16), 32); }
await page.goto('about:blank');
H.json('S7.json', out);
const row = (r) => CASES.map((c) => { const q = r[c[0]]; return c[0] + ' idle ' + q.idle.avgFps + '/' + q.idle.minFps1sWindow + ' draws/s ' + q.idle.sceneDrawsPerSec + ' calls ' + q.idle['renderer.info.render.calls(perDrawnFrame,median)'] + ' tri ' + q.idle['renderer.info.render.triangles(perDrawnFrame,median)'] + ' | walk[' + q.walkTarget + '] ' + (q.walk ? q.walk.avgFps + '/' + q.walk.minFpsInstant + ' ' + q.walk.clickToStandMs + 'ms long' + q.walk.longFramesOver50ms : '-') + ' | lvl ' + q.snapshot['SHL_STAGE3D.level()'] + ' probe ' + q.snapshot['probe(ms, 開局第一個場景量的)'] + ' bench ' + q.snapshot['bench(draw,20)'].avgMs + ' tex ' + q.snapshot['renderer.info.memory.textures']; }).join('\n');
return ['FX ON', row(out.fx_on), 'FX OFF', row(out.fx_off), 'REC', row(out.recorded), JSON.stringify(out.videos)].join('\n');
