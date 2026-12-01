delete require.cache[require.resolve('./h.js')]; const H = require('./h.js');
const goto = async (page, id, scene) => { await page.evaluate(([id, scene]) => { const g = SHL, S = g.state; SHL_TIME._force({ wx: 'clear' }); S.loc = id; S.scene = scene; S.townTab = null; S.street = null; S.overlay = null; S.event = null; g._k.emit(); }, [id, scene]); for (let i = 0; i < 60; i++) { if (await page.evaluate((id) => { const s = SHL_LOCAL3D.state(); return !!s && SHL_LOCAL3D.on() && s.here === id; }, id)) break; await page.waitForTimeout(100); } await page.waitForTimeout(1500); };
const install = (page) => page.evaluate(() => { const R = window.__sw = { t0: null, fr: [], on: true };
  document.addEventListener('pointerdown', () => { if (R.t0 === null) R.t0 = performance.now(); }, true);
  const f = () => { if (!R.on) return; if (R.t0 !== null) { const fd = document.querySelector('.lc3fade'), s = SHL_LOCAL3D.state(); R.fr.push({ t: Math.round(performance.now() - R.t0), op: fd ? Math.round(parseFloat(getComputedStyle(fd).opacity) * 100) / 100 : 0, area: s && s.area, here: s && s.here, walk: SHL_LOCAL3D.walking(), hold: !!(SHL_LOCAL3D.hold && SHL_LOCAL3D.hold()) }); } requestAnimationFrame(f); }; requestAnimationFrame(f); });
const collect = (page) => page.evaluate(() => { const R = window.__sw; R.on = false; return R.fr; });
const analyse = (fr, area0) => { const o = {}; const sw = fr.findIndex((f) => f.area !== area0); const bl = fr.filter((f) => f.op >= 0.98), dim = fr.filter((f) => f.op > 0.02);
  o.fadeStartMs = dim.length ? dim[0].t : null; o.fullBlackFromMs = bl.length ? bl[0].t : null; o.fullBlackToMs = bl.length ? bl[bl.length - 1].t : null;
  // black duration counts up to the next frame after last black frame
  const li = bl.length ? fr.indexOf(bl[bl.length - 1]) : -1; o.fullBlackMs = bl.length ? (fr[Math.min(fr.length - 1, li + 1)].t - bl[0].t) : 0; o.dimmedMs = dim.length ? fr[Math.min(fr.length - 1, fr.indexOf(dim[dim.length - 1]) + 1)].t - dim[0].t : 0;
  o.newSheetMountedMs = sw >= 0 ? fr[sw].t : null;
  const done = fr.findIndex((f, i) => sw >= 0 && i >= sw && f.op <= 0.01 && !f.hold); o.newSheetFullyVisibleMs = done >= 0 ? fr[done].t : null;
  const done2 = fr.findIndex((f, i) => done >= 0 && i >= done && !f.walk); o.pcStandsStillMs = done2 >= 0 ? fr[done2].t : null;
  o.maxFrameGapMs = 0; fr.slice(1).forEach((f, i) => { if (f.t - fr[i].t > o.maxFrameGapMs) { o.maxFrameGapMs = f.t - fr[i].t; o.maxFrameGapAtMs = fr[i].t; } }); o.longFramesOver50ms = fr.slice(1).filter((f, i) => f.t - fr[i].t > 50).length; o.frames = fr.length;
  o.opacityTrace = fr.filter((f, i) => i === 0 || f.op !== fr[i - 1].op || f.area !== fr[i - 1].area).map((f) => [f.t, f.op, f.area]).filter((q, i, a) => a.length < 40 || i % Math.ceil(a.length / 40) === 0);
  return o; };
const sw = async (page, exitId, label) => {
  const area0 = await page.evaluate(() => SHL_LOCAL3D.state().area), t0 = await page.evaluate(() => SHL.state.t);
  await install(page); const c = await H.clickSel(page, '[data-testid=' + exitId + ']'); await page.mouse.move(1270, 715);
  for (let i = 0; i < 200; i++) { await page.waitForTimeout(100); const q = await page.evaluate((a) => { const s = SHL_LOCAL3D.state(), fd = document.querySelector('.lc3fade'); return s && s.area !== a && !SHL_LOCAL3D.walking() && !SHL_LOCAL3D.hold() && (!fd || parseFloat(getComputedStyle(fd).opacity) < 0.01); }, area0); if (q) break; }
  await page.waitForTimeout(600); const m = analyse(await collect(page), area0); m.label = label; m.exit = exitId; m.clickAt = c.map(Math.round); m.gameMinutesSpent = (await page.evaluate(() => SHL.state.t)) - t0; m.after = await page.evaluate(() => { const s = SHL_LOCAL3D.state(); return { area: s.area, here: s.here, level: s.level }; }); return m;
};
const CASES = [['marsh', 'fuzhao', 'wild', 'exit-fz02', '腐骨沼甲（北岸與水寨）→乙（沼心與西岸）'], ['duyin', 'duyin', 'town', 'exit-houxiang', '渡陰關主街→後巷']];
async function run(page, mark, shots) {
  const R = {}, mk = mark || (() => 0);
  for (const [key, id, scene, ex, label] of CASES) {
    await H.boot(page, G.base); await goto(page, id, scene);
    const r = R[key] = { label, exits: await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid^=exit-]')).map((e) => e.dataset.testid + ':' + e.textContent.trim())) };
    if (shots) await H.shot(page, 'S6_' + key + '_a_before.png');
    r.clipFrom = mk(); r.first = await sw(page, ex, label + '（第 1 次，新那一張第一次建）');
    if (shots) await H.shot(page, 'S6_' + key + '_b_after.png');
    r.clipTo = mk();
    const back = await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid^=exit-]')).map((e) => e.dataset.testid)); r.backExits = back;
    if (back.length) { r.back = await sw(page, back[0], '走回來'); const again = await page.evaluate((ex) => !!document.querySelector('[data-testid=' + ex + ']'), ex); if (again) r.second = await sw(page, ex, label + '（第 2 次，兩張都建過）'); }
  }
  return R;
}
const out = { item: 'S6', note: '立體場景換張。時間 0＝在出口點擊框上按下滑鼠（pointerdown），之後每個 rAF 取樣：換張淡入淡出的幕（.lc3fade）的 computed opacity、SHL_LOCAL3D.state() 的 area、walking()、hold()。fullBlackMs＝幕 opacity ≥0.98 的持續時間（含建新那一張時主執行緒卡住的那一幀）；dimmedMs＝幕 opacity >0.02 的總時間；newSheetMountedMs＝state().area 換成新那一張；newSheetFullyVisibleMs＝新那一張掛上、幕退到 ≤0.01、演出放行（＝新畫面完整出現）；pcStandsStillMs＝主角走進來站定。measured＝不錄影時量的（主要數字）；recorded＝錄短片那一趟（較慢，對照）。', env: await H.env(page) };
out.measured = await run(page, null, true);
const V = await H.video(G, (p, mark) => run(p, mark, false)); out.recorded = V.ret; out.videos = {};
for (const k of Object.keys(V.ret)) out.videos[k] = V.cut('S6_' + k + '_switch.mp4', V.ret[k].clipFrom - 0.4, V.ret[k].clipTo + 0.2);
H.json('S6.json', out);
const row = (m) => m ? [m.label, 'vis=' + m.newSheetFullyVisibleMs, 'black=' + m.fullBlackMs, 'dim=' + m.dimmedMs, 'mount=' + m.newSheetMountedMs, 'still=' + m.pcStandsStillMs, 'gap=' + m.maxFrameGapMs + '@' + m.maxFrameGapAtMs, 'min=' + m.gameMinutesSpent, JSON.stringify(m.after)].join(' ') : '-';
return Object.keys(out.measured).map((k) => { const r = out.measured[k], v = out.recorded[k]; return [JSON.stringify(r.exits), row(r.first), row(r.back), row(r.second), 'REC ' + row(v.first), JSON.stringify(out.videos[k])].join('\n'); }).join('\n\n');
