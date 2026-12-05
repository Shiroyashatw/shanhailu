/* 《山海錄》量測工具：立體場景（js/stage3d.js、js/ui_local3d.js）的 FPS 面板。只有網址帶 ?fps=1 才由 index.html 載入。
 * 不動規則、存檔、算圖設定；只包住兩個既有函式（都照原樣呼叫回去）：
 *   SHL_STAGE3D.draw —— 數一整幀的 draw call／三角形，量 draw() 佔的 CPU 時間；
 *   SHL_LOCAL.after  —— 認出「進了哪個立體場景」，進場就歸零、另記進場景耗時。
 * ・FPS：自己的 requestAnimationFrame 迴圈量相鄰兩幀的間隔（＝瀏覽器實際出畫面的節奏），只在立體場景掛著時記。
 *   注意：場景站著不動時本來就約每 100ms 才重畫一次（省電），走動、演出時才每幀重畫——所以另列「場景重畫 次/秒」。
 * ・draw call：一幀＝場景 1 個 pass（含陰影）＋後製最多 7 個 pass，renderer.info.autoReset 預設每個 pass 歸零。
 *   所以在整幀前後暫時把 autoReset 關掉、先 reset()、畫完讀總數、再把 autoReset 還原（只影響統計數字，不影響畫面）。
 * ・面板每 0.5 秒才更新一次 DOM。 */
'use strict';

(function () {
  const S3 = window.SHL_STAGE3D, L3 = window.SHL_LOCAL3D, LOC = window.SHL_LOCAL;
  const MAXN = 72000;   // shortcut: 最多記 72000 幀（60Hz 約 20 分鐘），滿了就停記並寫在面板上；要量更久再改成環狀緩衝

  const box = document.createElement('div');
  box.setAttribute('data-testid', 'fps-probe');
  box.style.cssText = 'position:fixed;right:6px;top:6px;z-index:99999;width:214px;padding:4px 6px;background:rgba(0,0,0,.85);color:#e8e2d0;font:11px/1.4 ui-monospace,Menlo,Consolas,monospace;border:1px solid #777;white-space:pre-wrap;word-break:break-all';
  box.innerHTML = '<div data-testid="fps-text"></div><div style="margin-top:4px"><button type="button" style="font:inherit;color:#000;background:#ddd;border:1px solid #888;padding:1px 4px;cursor:pointer" data-testid="fps-reset">重新開始量測</button> <button type="button" style="font:inherit;color:#000;background:#ddd;border:1px solid #888;padding:1px 4px;cursor:pointer" data-testid="fps-copy">複製結果</button> <span data-testid="fps-msg"></span></div>';
  document.body.appendChild(box);
  const $t = box.firstChild, $msg = box.querySelector('[data-testid=fps-msg]');

  let fr = [], last = 0, sum = 0, worst = 0, full = false;        // 幀間隔（ms）
  let draws = 0, drawMs = 0, drawMax = 0, calls = 0, tris = 0, callsMax = 0, trisMax = 0;
  let area = null, enterT = 0, enterMs = null, firstMs = null, gpu = null;
  let winT = 0, winN = 0, winD = 0, fpsNow = 0, dps = 0;           // 最近 0.5 秒
  function reset() { fr = []; last = 0; sum = 0; worst = 0; full = false; draws = 0; drawMs = 0; drawMax = 0; callsMax = 0; trisMax = 0; winT = 0; winN = 0; winD = 0; }

  if (S3 && L3 && LOC) {
    const draw0 = S3.draw;
    S3.draw = function () {
      const R = S3.renderer(); if (!R) return draw0.apply(this, arguments);
      const I = R.info, auto = I.autoReset, t = performance.now();
      I.autoReset = false; I.reset();
      try { return draw0.apply(this, arguments); } finally {
        I.autoReset = auto;
        const d = performance.now() - t; draws++; winD++; drawMs += d; if (d > drawMax) drawMax = d;
        calls = I.render.calls; tris = I.render.triangles; if (calls > callsMax) callsMax = calls; if (tris > trisMax) trisMax = tris;
      }
    };
    const after0 = LOC.after;
    LOC.after = function () {
      const t = performance.now(), r = after0.apply(this, arguments), W = L3.on() && L3._t.W(), a = W ? W.a : null;
      if (a !== area) { area = a; if (a) enterT = t; }   // 換了場景：下一幀出來時記進場景耗時並歸零（載入的卡頓不算）
      return r;
    };
  }

  function tick(now) {
    requestAnimationFrame(tick);
    // 進場那一幀不算：這一幀的時間戳可能比造景還早，接著量會把造景的幾秒算成「最慢一幀」
    if (enterT) { const t = performance.now(); enterMs = t - enterT; if (firstMs === null) firstMs = t; enterT = 0; reset(); return; }
    if (!area || document.hidden) { last = 0; return; }
    if (last && !full) { const d = now - last; fr.push(d); sum += d; if (d > worst) worst = d; winN++; if (fr.length >= MAXN) full = true; }
    last = now;
    if (!winT) winT = now;
    if (now - winT >= 500) { fpsNow = winN * 1000 / (now - winT); dps = winD * 1000 / (now - winT); winT = now; winN = 0; winD = 0; paint(); }
  }
  document.addEventListener('visibilitychange', () => { last = 0; winT = 0; winN = 0; winD = 0; });

  const f1 = (v) => (isFinite(v) ? v.toFixed(1) : '—');
  function text() {
    const R = S3 && S3.renderer(), n = fr.length, cv = R && R.domElement;
    if (R && gpu === null) { try { const gl = R.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = (ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) || ''; } catch (e) { gpu = ''; } }
    const s = fr.slice().sort((a, b) => b - a), k = Math.max(1, Math.ceil(n / 100)), low = n ? 1000 / (s.slice(0, k).reduce((q, v) => q + v, 0) / k) : NaN;
    const lv = S3 ? S3.level() : 0;
    return [
      '山海錄 FPS 量測（?fps=1）',
      '場景：' + (area || '不在立體場景（' + (S3 ? S3.status() + (S3.why() ? '：' + S3.why() : '') : '找不到模組') + '）'),
      '畫質降級：' + (area ? lv + (lv ? '（已自動降級）' : '（無）') : '—'),
      '目前 FPS：' + f1(fpsNow),
      '平均 FPS：' + f1(n ? 1000 * n / sum : NaN),
      '平均幀時間：' + f1(n ? sum / n : NaN) + ' ms',
      '最低 FPS：' + f1(n ? 1000 / worst : NaN),
      '1% low：' + f1(low),
      '最慢一幀：' + f1(n ? worst : NaN) + ' ms',
      'draw call（整幀合計）：' + calls + '（最多 ' + callsMax + '）',
      '三角形（整幀合計）：' + tris + '（最多 ' + trisMax + '）',
      '場景重畫：' + f1(dps) + ' 次/秒（共 ' + draws + ' 次）',
      'draw() CPU：平均 ' + f1(draws ? drawMs / draws : NaN) + '、最長 ' + f1(draws ? drawMax : NaN) + ' ms',
      '量測經過：' + f1(sum / 1000) + ' 秒（' + n + ' 幀' + (full ? '，已記滿' : '') + '）',
      '進場景耗時：' + (enterMs === null ? '—' : Math.round(enterMs) + ' ms'),
      '開頁到首次進場景：' + (firstMs === null ? '—' : Math.round(firstMs) + ' ms'),
      '顯卡：' + (gpu || '取不到'),
      '畫布：' + (cv ? cv.width + '×' + cv.height : '—') + '　視窗：' + window.innerWidth + '×' + window.innerHeight,
      'devicePixelRatio：' + window.devicePixelRatio,
      'UA：' + navigator.userAgent,
    ].join('\n');
  }
  function paint() { $t.textContent = text(); }

  function fallback(t) {   // 剪貼簿不能用：給一個已全選的文字框
    let ta = box.querySelector('textarea');
    if (!ta) { ta = document.createElement('textarea'); ta.readOnly = true; ta.setAttribute('data-testid', 'fps-fallback'); ta.style.cssText = 'display:block;width:100%;height:120px;margin-top:4px;font:inherit'; box.appendChild(ta); }
    ta.value = t; ta.focus(); ta.select(); $msg.textContent = '複製失敗，請在下面的框按 Ctrl+C';
  }
  box.addEventListener('click', (e) => {
    const id = e.target.getAttribute('data-testid');
    if (id === 'fps-reset') { reset(); fpsNow = 0; dps = 0; paint(); $msg.textContent = '已歸零'; }
    if (id === 'fps-copy') {
      const t = text() + '\n時間：' + new Date().toISOString() + '\n網址：' + location.href;
      try { navigator.clipboard.writeText(t).then(() => { $msg.textContent = '已複製'; }, () => fallback(t)); } catch (err) { fallback(t); }
    }
  });

  window.SHL_FPS = { text, reset };
  paint(); requestAnimationFrame(tick);
})();
