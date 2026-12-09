// V2-HD：音樂與音效。用法：node v2/tests/sound.js [截圖資料夾]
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
  // 只在第一次開頁清掉音量設定；記號放 window.name（重新整理時同步帶著）。之前放 sessionStorage，file:// 下偶爾重開時還沒寫到，又把剛存的音量清掉
  // 3. 打開（SND_TEST）：file:// 不抓包；?audio=1 硬抓，讀不到也安靜；sfx 不存在的名字不出錯；音量設定存讀
  for (const q of ['', '?audio=1']) {
    const { p, errs } = await open(q, () => { window.SND_TEST = true; if (window.name !== 'sndT') { window.name = 'sndT'; localStorage.removeItem('shl-audio'); } }, { deviceScaleFactor: 2 });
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
      await p.waitForTimeout(2500); await p.reload(); await p.waitForTimeout(400);   // localStorage 寫入要一點時間才落到瀏覽器那邊（file:// 下 0.5 秒偶爾不夠，約十五次一次讀回預設）
      const v2 = await p.evaluate(() => SND.state().vol);
      ok(v2.sfx === 0.62 && v2.music === 0.4 && v2.muted, '重開沒讀回音量 ' + JSON.stringify(v2));
      await p.evaluate(() => localStorage.setItem('shl-audio', '{壞掉'));  await p.reload(); await p.waitForTimeout(300);
      ok((await p.evaluate(() => SND.state().vol.sfx)) === 0.35, '存的內容壞了沒照預設');
      ok(!errs.length, '音量頁有錯 ' + errs);
    }
    await p.close();
  }
  console.log(JSON.stringify({ fail }));
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
