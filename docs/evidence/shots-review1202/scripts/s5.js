delete require.cache[require.resolve('./h.js')]; const H = require('./h.js');
const IDS = ['loc', 'clock', 'phase', 'hp', 'food', 'fat', 'silver', 'date'];
const install = (page) => page.evaluate((IDS) => {
  const R = window.__trip = { t0: null, fr: [], on: true, pre: null };
  const val = () => { const o = {}; IDS.forEach((k) => { const e = document.querySelector('[data-testid=' + k + ']'); o[k] = e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }); const bars = document.querySelectorAll('.pbar, .bar'); return o; };
  R.pre = val();
  document.addEventListener('click', (e) => { if (R.t0 === null && e.target.closest && e.target.closest('[data-testid=btn-travel]')) R.t0 = performance.now(); }, true);
  const f = () => { if (!R.on) return; if (R.t0 !== null) { const st = SHL_TRIP.state(), b = document.querySelector('.trip-bang'); R.fr.push({ t: Math.round(performance.now() - R.t0), play: SHL_TRIP.playing(), s: st ? Math.round(st.t * 1000) / 1000 : null, rest: st ? st.rest : null, bang: !!(b && b.classList.contains('on')), card: !!document.querySelector('[data-testid=event]'), scene: SHL.state.scene, v: val() }); } requestAnimationFrame(f); }; requestAnimationFrame(f);
}, IDS);
const collect = (page) => page.evaluate(() => { const R = window.__trip; R.on = false; return [R.fr, R.pre]; });
const analyse = (fr) => {
  const last = fr[fr.length - 1], first = fr[0], o = { frames: fr.length };
  const firstPlay = fr.find((f) => f.play), lastPlayIdx = fr.map((f) => f.play).lastIndexOf(true);
  o.firstFrameAfterClickMs = first.t; o.walkStartMs = firstPlay ? firstPlay.t : null;
  const stop1 = fr.findIndex((f, i) => i > 0 && fr[i - 1].play && !f.play); o.firstStopMs = stop1 >= 0 ? fr[stop1].t : null;
  o.totalMs = lastPlayIdx >= 0 && lastPlayIdx + 1 < fr.length ? fr[lastPlayIdx + 1].t : null;
  const bang = fr.find((f) => f.bang), card = fr.find((f) => f.card);
  o.bangMs = bang ? bang.t : null; o.eventCardMs = card ? card.t : null; o.bangToCardMs = bang && card ? card.t - bang.t : null; o.bangAtRouteFrac = bang ? bang.s : null;
  o.rightColumn = {}; Object.keys(last.v).forEach((k) => { const fin = last.v[k], chg = []; let prev = first.v[k]; fr.forEach((f) => { if (f.v[k] !== prev) { chg.push([f.t, f.v[k]]); prev = f.v[k]; } }); const jump = fr.find((f) => f.v[k] === fin); o.rightColumn[k] = { atClickFrame: first.v[k], final: fin, firstShowsFinalMs: jump.t, changes: chg.length, firstChanges: chg.slice(0, 3), lastChange: chg[chg.length - 1] || null }; });
  o.maxFrameGapMs = 0; fr.slice(1).forEach((f, i) => { if (f.t - fr[i].t > o.maxFrameGapMs) { o.maxFrameGapMs = f.t - fr[i].t; o.maxFrameGapAtMs = fr[i].t; o.maxFrameGapWhile = fr[i].play ? (f.play ? '趕路中' : '趕路結束、換成到達畫面的那一幀') : '演出結束後'; } });
  o.longFramesOver50ms = fr.slice(1).filter((f, i) => f.t - fr[i].t > 50).length;
  return o;
};
const zoomFit = async (page, id) => { for (let k = 0; k < 3; k++) { const inF = await page.evaluate((id) => { const e = document.querySelector('[data-testid=node-' + id + ']'), F = SHL_WMAP.mapEl().getBoundingClientRect(); if (!e) return false; const r = e.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; return cx > F.left + 20 && cx < F.right - 20 && cy > F.top + 50 && cy < F.bottom - 20; }, id); if (inF) break; await H.clickText(page, '.wbtn.wz', '－'); await page.mouse.move(1270, 715); await H.mapIdle(page); } };
async function trip(key, seed, wx, withEvent) {
  const V = await H.video(G, async (page, mark) => {
    const R = { key, seed, wx: wx || '（照種子，晴）' };
    await H.boot(page, G.base, seed);
    if (key === 'full') { await H.clickSel(page, '[data-testid=sys-menu]'); await page.waitForTimeout(400); R.menuTripMode = await page.evaluate(() => { const b = document.querySelector('[data-testid=trip-mode]'); return b ? b.textContent : null; }); await H.shot(page, 'S5_menu_trip_mode.png'); await page.keyboard.press('Escape'); await page.waitForTimeout(300); if (await page.evaluate(() => !!document.querySelector('[data-testid=trip-mode]'))) { await page.evaluate(() => { const c = document.querySelector('[data-testid^=overlay-] .x, .ovclose, [data-a=closeOverlay]'); if (c) c.click(); }); await page.waitForTimeout(300); } }
    R.tripMode = await page.evaluate(() => SHL_TRIP.mode());
    if (wx) await page.evaluate((wx) => { SHL_TIME._force({ wx }); SHL._k.emit(); }, wx);
    await H.clickSel(page, '[data-testid=btn-leave]'); await H.mapIdle(page); await zoomFit(page, 'chishi');
    await H.clickSel(page, '[data-testid=node-chishi]'); await page.mouse.move(1270, 715); await H.mapIdle(page); await page.waitForTimeout(600);
    R.weather = await page.evaluate(() => document.querySelector('[data-testid=weather]').textContent);
    R.departBar = await page.evaluate(() => document.querySelector('[data-testid=departbar]').innerText.replace(/\s+/g, ' '));
    await install(page); R.clipFrom = mark();
    await H.clickSel(page, '[data-testid=btn-travel]'); await page.mouse.move(1270, 715);
    const waitStop = async () => { for (let i = 0; i < 400; i++) { await page.waitForTimeout(50); if (!(await page.evaluate(() => SHL_TRIP.playing()))) break; } await page.waitForTimeout(700); };
    await waitStop();
    if (key === 'lost') { /* mid shot not needed */ }
    R.afterFirstStop = await page.evaluate(() => ({ scene: SHL.state.scene, loc: SHL.state.loc, event: SHL.state.event && { id: SHL.state.event.id, title: SHL.state.event.title }, opts: Array.from(document.querySelectorAll('[data-testid^=ev-]')).map((e) => e.dataset.testid + ':' + e.textContent.replace(/\s+/g, ' ').trim().slice(0, 40)) }));
    await H.shot(page, 'S5_trip_' + key + '_stop.png');
    if (withEvent && R.afterFirstStop.scene === 'event') {
      await page.waitForTimeout(800);
      const pick = R.afterFirstStop.opts.find((o) => /繞|避|不管|離開|走開|不理|算了/.test(o)) || R.afterFirstStop.opts[0]; R.eventChoice = pick;
      await H.clickSel(page, '[data-testid=' + pick.split(':')[0] + ']'); await page.mouse.move(1270, 715); await page.waitForTimeout(900);
      for (let k = 0; k < 4; k++) { const d = await page.evaluate(() => { const b = document.querySelector('[data-testid=btn-ev-done]'); return !!b; }); if (d) { await H.shot(page, 'S5_trip_event_result.png'); await H.clickSel(page, '[data-testid=btn-ev-done]'); await page.mouse.move(1270, 715); break; } await page.waitForTimeout(400); }
      await page.waitForTimeout(300); await waitStop();
      R.afterEvent = await page.evaluate(() => ({ scene: SHL.state.scene, loc: SHL.state.loc }));
      await H.shot(page, 'S5_trip_event_arrived.png');
    }
    R.clipTo = mark();
    const cc = await collect(page), fr = cc[0]; R.m = analyse(fr); Object.keys(R.m.rightColumn).forEach((k) => { R.m.rightColumn[k] = Object.assign({ beforeClick: cc[1][k] }, R.m.rightColumn[k]); }); R.log = await page.evaluate(() => SHL.state.log.slice(-4).map((l) => l.text));
    R.trip = await page.evaluate(() => { const T = SHL._k.HOOKS.lastTrip; return { from: T.from, to: T.to, hours: T.hours, t0: T.t0, t1: T.t1, segments: T.edges.length }; });
    R.samples = fr.filter((f, i) => i % 6 === 0 || f.bang !== (fr[i - 1] || {}).bang || f.card !== (fr[i - 1] || {}).card || f.play !== (fr[i - 1] || {}).play).map((f) => ({ t: f.t, play: f.play, s: f.s, bang: f.bang, card: f.card, clock: f.v.clock, food: f.v.food, loc: f.v.loc }));
    return R;
  });
  const R = V.ret; R.video = V.cut('S5_trip_' + key + '.mp4', R.clipFrom - 0.5, Math.min(R.clipTo + 0.3, R.clipFrom + 16));
  return R;
}
const out = { item: 'S5', note: '灰窯鎮→赤石廢礦（3 段，3 小時，過路費 3 兩）。選單「趕路演出」＝完整（預設值；S5_menu_trip_mode.png）。時間 0＝按下「前往」（btn-travel 的 click 事件），之後每個 rAF 取樣。totalMs＝按下到趕路演出結束（SHL_TRIP.playing() 變 false；有事件時是事件後走完剩下的路才算）；firstStopMs＝第一次停下（遇事／抵達）；bangMs／eventCardMs＝「！」（.trip-bang.on）／事件卡（[data-testid=event]）第一次出現；rightColumn.*.firstShowsFinalMs＝右欄那個數值第一次顯示成終點值的時刻（beforeClick＝按下前的值、atClickFrame＝按下後第一幀的值）。' };
await page.goto('about:blank');
out.full = await trip('full', 20261202, null, false);
out.event = await trip('event', 20261203, null, true);
out.lost = await trip('lost', 20261203, 'heavyfog', false);
H.json('S5.json', out);
return ['full', 'event', 'lost'].map((k) => { const r = out[k]; const c = r.m.rightColumn; return k + ' ' + JSON.stringify({ total: r.m.totalMs, bang: r.m.bangMs, card: r.m.eventCardMs, gap: [r.m.maxFrameGapMs, r.m.maxFrameGapAtMs, r.m.maxFrameGapWhile, r.m.longFramesOver50ms], food: [c.food.beforeClick, c.food.atClickFrame, c.food.final, c.food.firstShowsFinalMs], loc: [c.loc.beforeClick, c.loc.atClickFrame], silver: [c.silver.beforeClick, c.silver.atClickFrame], fat: [c.fat.beforeClick, c.fat.atClickFrame, c.fat.final], clock: [c.clock.beforeClick, c.clock.atClickFrame, c.clock.lastChange], video: r.video }); }).join('\n\n');
