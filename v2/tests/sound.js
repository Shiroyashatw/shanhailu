// V2-HD：音樂與音效（V2-7K 加：每個音效離線量、限流、回饋音、環境音、滑桿按鍵、背景停）。用法：node v2/tests/sound.js [截圖資料夾]
// 三種開法：?audio=0（整個關）、測試預設（ACT_FAST：不建 AudioContext）、SND_TEST 打開（file:// 讀不到包要安靜略過；?audio=1 硬抓也一樣）
const { chromium } = require('playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  async function open(q, init, o) {
    const p = await b.newPage(Object.assign({ viewport: { width: 1280, height: 800 } }, o));
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { window.ACT_FAST = true; window.addEventListener('unhandledrejection', (e) => { (window.__rej = window.__rej || []).push(String(e.reason)); }); });
    if (init) await p.addInitScript(init);
    await p.goto(URL + q); await p.waitForTimeout(500);
    return { p, errs };
  }
  // 1. ?audio=0：整個關掉，sfx 照叫不出錯
  { const { p, errs } = await open('?audio=0', () => { window.SND_TEST = true; });
    await p.mouse.click(640, 400); await p.keyboard.press('Escape');
    const s = await p.evaluate(() => { sfx('swing'); sfx('nope'); sfx(); return SND.state(); });
    ok(s.off && s.ctx === null && !Object.keys(s.packs).length, '?audio=0 還是建了東西 ' + JSON.stringify(s));
    ok(!errs.length, '?audio=0 有錯 ' + errs); await p.close(); }
  // 2. 測試預設（ACT_FAST）：不建 AudioContext、不抓包
  { const { p, errs } = await open('');
    await p.mouse.click(640, 400);
    const s = await p.evaluate(() => { closePanel(); sfx('hit'); return SND.state(); });
    ok(s.off && s.ctx === null, '測試預設建了 AudioContext'); ok(!errs.length, '測試預設有錯 ' + errs); await p.close(); }
  // 不用清音量設定：b.newPage() 每次是新的瀏覽器環境，localStorage 本來就是空的。之前在 addInitScript 裡清（靠 window.name／sessionStorage 記「第一次開」），
  // 那個記號重新整理時偶爾沒帶過去，就把剛存的音量清掉——「重開沒讀回音量」就是這樣來的
  // 3. 打開（SND_TEST）：file:// 不抓包；?audio=1 硬抓，讀不到也安靜；sfx 不存在的名字不出錯；音量設定存讀
  for (const q of ['', '?audio=1']) {
    const { p, errs } = await open(q, () => { window.SND_TEST = true; }, { deviceScaleFactor: 2 });
    await p.mouse.click(640, 400); await p.waitForTimeout(400);
    await p.evaluate(() => closePanel()); await p.waitForTimeout(1200);
    const s = await p.evaluate(() => { sfx('swing'); sfx('coin'); sfx('nope'); sfx(undefined); return Object.assign(SND.state(), { rej: window.__rej || [] }); });
    ok(!s.off && s.ctx && s.unlocked, q + ' 點了沒解鎖 ' + JSON.stringify(s));
    ok(s.track && /town|travel|title/.test(s.track), q + ' 沒選曲 ' + s.track);
    if (!q) ok(s.nopack && Object.values(s.packs).every(v => v === 'skip'), 'file:// 不該抓包 ' + JSON.stringify(s.packs));
    else ok(Object.values(s.packs).length && Object.values(s.packs).every(v => v === 'failed'), '?audio=1 讀不到該標 failed ' + JSON.stringify(s.packs));
    ok(!s.playing && !s.rej.length, q + ' 讀不到包卻在播或有未處理的 rejection ' + JSON.stringify(s.rej));
    ok(!errs.length, q + ' 有頁面錯誤 ' + errs);
    if (!q) {   // V2-LC：打雷有自己的合成音（遠雷 thunder、劈在身邊 bolt），雷陣雨閃一下就響
      const t = await p.evaluate(() => { window.WX_FORCE = { event: 'thunder', phase: 'strike', storm: true, kind: 'downpour', wind: 0, dir: 'W' }; P.x = 70; P.y = 50; sfx('bolt'); const b = SND.state().last; sfx('coin'); return { b, fx: SND.state().fx }; });
      const heard = await p.evaluate(() => {   // 找一個會閃的時間窗，直接畫那一格（wx.js wxBoltDraw）
        let w = 1; while (h2(w, 2, 750) >= .55) w++; WXR.bolt = -1; wxBoltDraw(w * 5200 + h2(w, 1, 750) * 3800 + 10, SHL_TIME.wxEventAt(S.t)); return SND.state().last === 'thunder';
      });
      await p.evaluate(() => { window.WX_FORCE = null; });
      ok(t.b === 'bolt' && t.fx.includes('thunder') && heard, '打雷沒有自己的音效 ' + JSON.stringify(t) + ' ' + heard);
    }
    if (!q) {   // 音量：說明面板的「聲音」頁，拖滑桿、靜音，存 localStorage，重開讀得回來
      await p.evaluate(() => { helpPanel(); const i = helpPages().findIndex(x => x[0] === '聲音'); PANEL.pg = i; renderPanel(); });
      ok(await p.locator('#panel input[data-snd="sfx"]').count() === 1, '聲音頁沒有滑桿');
      ok((await p.locator('#panel .snd').innerText()).includes('elerya'), '署名沒列');
      await p.locator('#panel input[data-snd="sfx"]').fill('62'); await p.locator('#panel input[data-snd="music"]').fill('40');
      await p.click('#panel button[data-snd="mute"]');
      if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/sound_page.png' });
      const v = await p.evaluate(() => JSON.parse(localStorage.getItem('shl-audio')));
      ok(v && v.sfx === 0.62 && v.music === 0.4 && v.muted === true && v.master === 1, '音量沒存 ' + JSON.stringify(v));
      await p.reload(); await p.waitForTimeout(400);
      const v2 = await p.evaluate(() => SND.state().vol);
      ok(v2.sfx === 0.62 && v2.music === 0.4 && v2.muted, '重開沒讀回音量 ' + JSON.stringify(v2));
      await p.evaluate(() => localStorage.setItem('shl-audio', '{壞掉'));  await p.reload(); await p.waitForTimeout(300);
      ok((await p.evaluate(() => SND.state().vol.sfx)) === 0.35, '存的內容壞了沒照預設');
      ok(!errs.length, '音量頁有錯 ' + errs);
    }
    if (!q) {   // V2-7K：焦點在滑桿上按方向鍵是調音量，不是換頁；環境音（下大雨、狂風）；分頁到背景整個停
      await p.evaluate(() => { closePanel(); helpPanel(); PANEL.pg = helpPages().findIndex(x => x[0] === '聲音'); renderPanel(); });
      for (let i = 0; i < 10 && !(await p.evaluate(() => SND.state().unlocked)); i++) { await p.click('#panel h2'); await p.waitForTimeout(300); }   // 上面重新整理過：點一下才解鎖出聲（點標題，不按到東西；機器慢時再點）
      const pg = await p.evaluate(() => PANEL.pg), m0 = await p.evaluate(() => SND.state().vol.master);
      await p.locator('#panel input[data-snd="master"]').focus(); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft');
      const k = await p.evaluate(() => ({ pg: PANEL && PANEL.pg, m: SND.state().vol.master }));
      ok(k.pg === pg && Math.abs(k.m - (m0 - 0.02)) < 1e-6, '滑桿上按 ← 沒調到音量或換了頁 ' + JSON.stringify([pg, m0, k]));
      await p.evaluate(() => { closePanel(); for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) if (passable(x, y) && BIN[K(x, y)] < 0 && !OB[K(x, y)]) { P.x = x; P.y = y; return; } });
      await p.evaluate(() => { window.WX_FORCE = { kind: 'downpour', wind: 3, dir: 'W' }; });
      const amb = () => p.evaluate(() => SND.state().amb);   // 每 250 毫秒看一次天候，機器慢的時候多等一下
      let a = null; for (let i = 0; i < 20 && !(a && a.rain > 0 && a.wind > 0); i++) { await p.waitForTimeout(250); a = await amb(); }
      await p.evaluate(() => { window.WX_FORCE = { kind: 'clear', wind: 0 }; });
      let a2 = a; for (let i = 0; i < 40 && a2 && a2.rain >= a.rain / 2; i++) { await p.waitForTimeout(250); a2 = await amb(); }
      ok(a && a.rain > 0 && a.wind > 0 && a2.rain < a.rain / 2, '大雨狂風沒有環境音，或天晴了沒收 ' + JSON.stringify([a, a2]) + JSON.stringify(await p.evaluate(() => { const s = SND.state(); return [s.unlocked, s.ctx]; })));
      await p.evaluate(() => { window.WX_FORCE = null; });
      const v = await p.evaluate(async () => {
        Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); await new Promise(r => setTimeout(r, 200)); const h = SND.state().ctx;
        Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); await new Promise(r => setTimeout(r, 200)); return [h, SND.state().ctx];
      });
      ok(v[0] === 'suspended' && v[1] === 'running', '切到背景沒停、回來沒接著放 ' + v);
    }
    await p.close();
  }
  // 4. V2-7K：每個音效離線算得出來（長度、峰值、響度在範圍內）；同一個音 80 毫秒內不重發；玩家做的事有回饋音
  { const { p, errs } = await open('');
    const m = await p.evaluate(async () => {
      const out = {};
      for (const n of SND.state().fx) {
        const a = (await SND.offline(n)).getChannelData(0), W = 2205; let pk = 0, end = 0, acc = 0, best = 0;
        for (let i = 0; i < a.length; i++) { const v = Math.abs(a[i]); if (v > pk) pk = v; if (v > 0.001) end = i; acc += a[i] * a[i]; if (i >= W) acc -= a[i - W] * a[i - W]; if (i >= W - 1) best = Math.max(best, acc / W); }
        out[n] = { len: (end + 1) / 44100, pk, db: 10 * Math.log10(best + 1e-12) };
      }
      for (const k of ['rain', 'wind']) { const a = (await SND.ambOffline(k)).getChannelData(0); let s = 0; for (const v of a) s += v * v; out['amb_' + k] = { db: 10 * Math.log10(s / a.length + 1e-12) }; }
      return out;
    });
    const LONG = ['thunder', 'bolt', 'die', 'dusk'];   // 少有的大事，可以長
    for (const [n, v] of Object.entries(m)) {
      if (n.startsWith('amb_')) { ok(v.db < -21 - 10, '環境音太響 ' + n + ' ' + v.db.toFixed(1)); continue; }
      ok(v.len > 0.02 && v.pk > 0.05 && v.pk < 1, n + ' 波形是空的或會破音 ' + JSON.stringify(v));
      ok(LONG.includes(n) || v.len <= 0.6, n + ' 常用的音太長 ' + v.len.toFixed(2));
      ok(Math.abs(v.db + 21) <= 6, n + ' 響度不在 −21 dB ±6 內：' + v.db.toFixed(1));
    }
    const t = await p.evaluate(async () => {
      const heard = (f) => { const n0 = SND.state().calls.length; f(); return SND.state().calls.slice(n0).filter(c => c[2]).map(c => c[0]); };
      const o = {};
      await new Promise(r => setTimeout(r, 100));
      o.burst = heard(() => { for (let i = 0; i < 5; i++) sfx('hurt'); });
      await new Promise(r => setTimeout(r, 100)); o.again = heard(() => sfx('hurt'));
      closePanel(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
      // 空地：撞牆、落空、打倒、穿不上、吃、學會、釣魚拉竿、小遊戲、倒下
      for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) { const o2 = OB[K(x + 1, y)]; if (!OB[K(x, y)] && passable(x, y) && !entAt(x, y) && !entAt(x + 1, y) && o2 && ODEF[o2].b && o2 !== O.DOOR && o2 !== O.COUNTER && !inTown(x, y)) { P.x = x; P.y = y; y = MH; break; } }
      await new Promise(r => setTimeout(r, 300)); o.bump = heard(() => tryMove(1, 0));
      o.miss = heard(() => UI.float(P.x + 1, P.y, '落空', '#fff'));
      const w = spawnFoe('wolf', P.x, P.y + 1); w.hp = 1; o.kill = heard(() => killEnt(w, P));
      P.inv = P.inv.filter(i => i.id !== 'saber'); o.noEquip = heard(() => equip('saber'));   // 背包裡沒有：穿不上
      P.sat = 20; addItem('ration', 1); o.eat = heard(() => useItem(P.inv.findIndex(i => i.id === 'ration')));
      delete P.sk.t_bash; P.prof.dun.lv = 15; o.learn = heard(() => learnSk('t_bash', 'teach'));
      o.fish = heard(() => fishTurn({ F: { id: Object.keys(FISH_KINDS).find(k => FISH_KINDS[k].big), sp: null, d: 1, t: 0, lim: 9, r: 0, rMax: 9, i: 0, end: '', act: 'rest', next: 'rest' } }, 'reel'));
      o.die = heard(() => playerDie('狼')); S.over = null; closePanel();
      return o;
    });
    ok(t.burst.length === 1 && t.again.length === 1, '同一個音 80 毫秒內連叫五次該只響一次，過了又能響 ' + JSON.stringify(t));
    ok(t.bump.includes('bump'), '撞牆沒聲音 ' + t.bump); ok(t.miss.includes('miss'), '落空沒聲音');
    ok(t.kill.includes('kill'), '打倒沒聲音'); ok(t.noEquip.includes('no'), '穿不上沒聲音'); ok(t.eat.includes('eat'), '吃東西沒聲音');
    ok(t.learn.includes('learn') && !t.learn.includes('up'), '學會本事該響 learn、不疊素質 +1 的 up ' + t.learn);
    ok(t.fish && t.fish.includes('good'), '拉上大魚沒聲音 ' + t.fish);
    ok(t.die.includes('die') && !t.die.includes('open'), '倒下該響 die、不響開面板 ' + t.die);
    ok(!errs.length, '音效測試有錯 ' + errs); await p.close(); }
  console.log(JSON.stringify({ fail }));
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
