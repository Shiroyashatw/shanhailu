/* 《山海錄》量測工具 ?fps=1（js/fps_probe.js）（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-fpsprobe.js [--shots]   --shots 另存 1280×720 截圖與 headless 數字到 docs/evidence/fps-probe/
 * 涵蓋：帶 ?fps=1 進灰窯鎮立體場景後面板出現、數字為正；複製文字含所有欄位；複製失敗時彈出可全選的文字框；重新開始量測會歸零；
 *   不帶參數時面板不存在、fps_probe.js 沒被載入、SHL_STAGE3D.draw 沒被包；console 0 error。 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');
const OUT = path.join(ROOT, 'docs/evidence/fps-probe');
const results = [];
const check = (name, ok, detail) => { results.push(ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail ? '  — ' + detail : '')); };
const num = (t, re) => { const m = re.exec(t); return m ? parseFloat(m[1]) : NaN; };

(async () => {
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errs = [], page = await ctx.newPage(), reqs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('request', (r) => reqs.push(r.url()));

  // ---- 不帶參數 ----
  await page.goto(base + '?seed=7&fresh=1&origin=drifter&art=3'); await page.waitForSelector('[data-testid=town]');
  await page.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 20000 });
  check('不帶 fps=1：面板不存在', await page.locator('[data-testid=fps-probe]').count() === 0);
  check('不帶 fps=1：fps_probe.js 沒被載入、沒有 SHL_FPS', !reqs.some((u) => /fps_probe/.test(u)) && await page.evaluate(() => window.SHL_FPS === undefined));
  const src0 = await page.evaluate(() => [String(window.SHL_STAGE3D.draw), String(window.SHL_LOCAL.after)]);

  // ---- 帶 ?fps=1 ----
  await page.goto(base + '?seed=7&fresh=1&origin=drifter&art=3&fps=1'); await page.waitForSelector('[data-testid=town]');
  check('帶 fps=1：面板一開始就在', await page.locator('[data-testid=fps-probe]').count() === 1);
  const src1 = await page.evaluate(() => [String(window.SHL_STAGE3D.draw), String(window.SHL_LOCAL.after)]);
  check('只有帶 fps=1 才包住 draw 與 after', src0[0] !== src1[0] && src0[1] !== src1[1]);
  await page.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 20000 });
  check('進了灰窯鎮立體場景', await page.evaluate(() => window.SHL_LOCAL3D.state().area) === 'huiyao');
  await page.waitForTimeout(4000);
  const t = await page.locator('[data-testid=fps-text]').innerText();
  const v = { fps: num(t, /目前 FPS：([\d.]+)/), avg: num(t, /平均 FPS：([\d.]+)/), ft: num(t, /平均幀時間：([\d.]+)/), min: num(t, /最低 FPS：([\d.]+)/), low: num(t, /1% low：([\d.]+)/), slow: num(t, /最慢一幀：([\d.]+)/),
    calls: num(t, /draw call（整幀合計）：(\d+)/), tris: num(t, /三角形（整幀合計）：(\d+)/), sec: num(t, /量測經過：([\d.]+)/), enter: num(t, /進場景耗時：(\d+)/), cw: num(t, /畫布：(\d+)×/), dpr: num(t, /devicePixelRatio：([\d.]+)/) };
  check('面板數字都是正數', Object.values(v).every((x) => x > 0), JSON.stringify(v));
  check('最低 ≤ 1% low ≤ 平均（同一批幀）', v.min <= v.low + 0.05 && v.low <= v.avg + 0.05);
  check('場景寫灰窯鎮（huiyao）、顯卡與 UA 有字', /場景：huiyao/.test(t) && /顯卡：\S+/.test(t) && /UA：Mozilla/.test(t));
  // draw call 是整幀各 pass 的總和：比 three.js 預設（只剩最後一個後製 pass＝1）多
  const lastPass = await page.evaluate(() => { window.SHL_LOCAL3D._t.draw(); return window.SHL_STAGE3D.renderer().info.render.calls; });
  check('draw call 是整幀累計（> 最後一個 pass 的數）', v.calls > 1 && v.calls >= lastPass, v.calls + ' vs ' + lastPass);
  check('量完後 renderer.info.autoReset 還是預設的 true', await page.evaluate(() => window.SHL_STAGE3D.renderer().info.autoReset === true));

  if (process.argv.includes('--shots')) {
    fs.mkdirSync(OUT, { recursive: true });
    await page.waitForTimeout(6000);
    await page.screenshot({ path: path.join(OUT, 'huiyao-fps-panel-1280x720.png') });
    fs.writeFileSync(path.join(OUT, 'headless-numbers.txt'), '※ 雲端 headless Chromium（軟體算圖 SwiftShader），只當對照，不代表真顯卡。站著不動約 10 秒。\n\n' + await page.evaluate(() => window.SHL_FPS.text()) + '\n');
  }

  // ---- 複製 ----
  await page.click('[data-testid=fps-copy]'); await page.waitForTimeout(300);
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  const fields = ['目前 FPS', '平均 FPS', '平均幀時間', '最低 FPS', '1% low', '最慢一幀', 'draw call', '三角形', '量測經過', '進場景耗時', '顯卡', '畫布', 'devicePixelRatio', 'UA', '場景', '畫質降級', '場景重畫'];
  const miss = fields.filter((f) => !clip.includes(f));
  check('複製結果：剪貼簿的文字含所有欄位', miss.length === 0 && await page.locator('[data-testid=fps-msg]').innerText() === '已複製', miss.join());
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')); });
  await page.click('[data-testid=fps-copy]'); await page.waitForTimeout(300);
  const fb = await page.evaluate(() => { const ta = document.querySelector('[data-testid=fps-fallback]'); return ta && { v: ta.value, sel: ta.selectionEnd - ta.selectionStart, focus: document.activeElement === ta }; });
  check('複製失敗：彈出已全選的文字框、內容含所有欄位', !!fb && fb.focus && fb.sel === fb.v.length && fields.every((f) => fb.v.includes(f)));

  // ---- 重新開始量測 ----
  await page.click('[data-testid=fps-reset]');
  const t2 = await page.locator('[data-testid=fps-text]').innerText();
  check('重新開始量測：歸零', num(t2, /量測經過：([\d.]+)/) < 0.3 && /共 0 次/.test(t2));
  await page.waitForTimeout(1500);
  check('歸零後繼續量', num(await page.locator('[data-testid=fps-text]').innerText(), /量測經過：([\d.]+)/) > 0.5);

  check('console 0 error', errs.length === 0, errs.join(' | ').slice(0, 400));
  await browser.close(); srv.close();
  const bad = results.filter((r) => !r).length;
  console.log('\n' + (results.length - bad) + '/' + results.length + ' 通過');
  process.exit(bad ? 1 : 0);
})();
