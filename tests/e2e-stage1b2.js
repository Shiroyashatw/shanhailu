/* 《山海錄》第 1 段 B2：44×36 灰窯鎮、石記鐵鋪室內與直接點貨買／偷（?art=3e）（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-stage1b2.js [--shots] [--measure]
 *   --shots    1280×720 截圖到 docs/evidence/stage1-b2/
 *   --measure  B1 5d4f86b 與本分支 HEAD 各走 20 秒（art=3e），寫 docs/evidence/stage1-b2/measure.txt
 * 涵蓋：佈局棟數與位置（13 棟、門向、夹邊）；draw call（整幀 ≤150、鐵鋪室內 ≤12）；視線表（TA sight_tests 70 格 F 誤差 0）、視線被擋；
 *   點擊優先序（人 → 貨品 → 架子／櫃檯 → 腳下格；真的用滑鼠點）；掀頂時點擊穿透（鐵鋪、淡到 0.32 的別棟）；買（左鍵）、買不起（差 N 文、不走不扣）、右鍵選單；
 *   偷（沒人看見／被看見：！、紅眼、日誌寫目擊者；300 ms 內放回只算起疑；過時罰）；B1 偏差修正（點鐵鋪走進去、不開面板）；&lay=b1 保留 B1；不帶 3e 不載入；console 0 error。 */
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const { execSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs/evidence/stage1-b2');
const B1 = '5d4f86b160cba2588066ed592d903a350d2369a8';   // 第 1 段 B1（PR #51）
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };

function serve(rev) {
  const cache = {};
  return new Promise((res) => {
    const srv = http.createServer((req, resp) => {
      let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/old.html';
      const rel = p.replace(/^\//, ''), f = path.join(ROOT, p);
      if (!f.startsWith(ROOT)) { resp.writeHead(404); return resp.end('404'); }
      try { if (!(rel in cache)) cache[rel] = rev ? execSync('git show ' + rev + ':' + rel.replace(/^old\.html$/, 'index.html'), { cwd: ROOT, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }) : fs.readFileSync(f); }
      catch (e) { resp.writeHead(404); return resp.end('404'); }
      resp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); resp.end(cache[rel]);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const Q = '?seed=7&fresh=1&origin=drifter';
const at = (page, hour) => page.evaluate((hour) => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; window.SHL_TIME._force({ wx: 'clear' }); S.loc = 'huiyao'; S.townTab = null; S.street = null; S.overlay = null; S.scene = 'town'; G._k.emit(); }, hour);
// 走進鐵鋪（站在門內第二格）並排好
const enter = (page) => page.evaluate(() => { const L = window.SHL_LOCAL3D, sh = L._e3.shell(); L._t.place(sh.inPt[0], sh.inPt[1], 0); L._e3.settle(); L._shop.sync(); return L._shop.state(); });
const stand = (page, c, r) => page.evaluate(([c, r]) => { const L = window.SHL_LOCAL3D; L._t.place(c - 21.5, r - 17.5, 0); L._e3.settle(); L._shop.sync(); }, [c, r]);
// 場景座標（畫布左上原點）→ 整頁座標
const toPage = (page, x, y) => page.evaluate(([x, y]) => { const r = document.querySelector('[data-testid=stage3d]').getBoundingClientRect(); return [r.left + x, r.top + y]; }, [x, y]);

(async () => {
  const srv = await serve(), srvB1 = await serve(B1);
  const url = (s) => 'http://127.0.0.1:' + s.address().port + '/old.html' + Q;
  const browser = await chromium.launch(), errs = [];
  const open = async (u, w) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe);
    const page = await ctx.newPage();
    if (w !== false) { page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e))); }
    await page.goto(u); await page.waitForSelector('[data-testid=town]');
    await page.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 });
    return page;
  };

  // ===== 0. 開關 =====
  {
    const p0 = await open(url(srv) + '&art=3&fx=0');
    check('不帶 3e：沒有載入 44×36 佈局與鐵鋪室內（沒有 _shop、佈局不是 44×36）', await p0.evaluate(() => !window.SHL_LOCAL3D._shop && !window.SHL_LOCAL3D._e3 && !window.SHL_STAGE3D_DATA.AREA.huiyao.lay44 && Object.keys(window.SHL_STAGE3D_DATA.AREA.huiyao.blds).length === 7));
    await p0.context().close();
    const pb = await open(url(srv) + '&art=3e&fx=0&lay=b1');
    check('&lay=b1：保留 B1 舊佈局（7 棟、沒有直接點貨）', await pb.evaluate(() => !window.SHL_LOCAL3D._shop && !!window.SHL_LOCAL3D._e3 && Object.keys(window.SHL_LOCAL3D._t.W().A.blds).length === 7));
    await pb.context().close();
  }

  // ===== 1. 佈局 =====
  const p = await open(url(srv) + '&art=3e&lay=44&fx=0'); await at(p, 14); await p.waitForTimeout(300);
  const ly = await p.evaluate(() => {
    const W = window.SHL_LOCAL3D._t.W(), LY = W.A.lay44, out = { n: Object.keys(W.A.blds).length, bad: [], east: 0 };
    LY.buildings.forEach((b) => {
      const B = W.A.blds[b.id], bx = W.boxes[b.id], o = B.roof[2] + 0.01; if (!B || !bx) { out.bad.push(b.id + ' 沒有'); return; }
      const [x0, z0] = b.world_min, [x1, z1] = b.world_max;
      if (!(bx[0] <= x0 + 1e-6 && bx[0] >= x0 - o && bx[3] >= x1 - 1e-6 && bx[3] <= x1 + o && bx[2] <= z0 + 1e-6 && bx[2] >= z0 - o && bx[5] >= z1 - 1e-6 && bx[5] <= z1 + o + 0.4)) out.bad.push(b.id + ' 外框 ' + bx.map((v) => v.toFixed(2)));
      if (b.facing === 'E') { out.east++; if (Math.abs(B.rot - Math.PI / 2) > 1e-9) out.bad.push(b.id + ' 沒轉'); }
    });
    out.box = W.A.camBox; out.clamp = LY.camera_clamp; out.ground = W.A.ground; out.levels = W.A.levels.filter((q) => !q.smith).length;
    return out;
  });
  check('佈局：13 棟（8 棟＋5 間民宅），外框落在佈局 JSON 的佔格上（含出簷）', ly.n === 13 && !ly.bad.length, ly.bad);
  check('佈局：門朝東 6 棟轉 90°', ly.east === 6, ly.east);
  check('佈局：鏡頭夹邊照 camera_clamp、地皮 60×52、台地 3＋石階 3', JSON.stringify(ly.box) === JSON.stringify([ly.clamp.target_world_x[0], ly.clamp.target_world_z[0], ly.clamp.target_world_x[1], ly.clamp.target_world_z[1]]) && ly.ground.w === 60 && ly.ground.d === 52 && ly.levels === 6, [ly.box, ly.ground, ly.levels]);

  // draw call
  const dcAt = (x, z) => p.evaluate(([x, z]) => {
    const L = window.SHL_LOCAL3D, W = L._t.W(), R = window.SHL_STAGE3D.renderer(); L._t.place(x, z, 0); L._e3.settle(); L._shop.sync();
    R.info.autoReset = false; R.info.reset(); L._t.draw(); const all = R.info.render.calls; R.info.autoReset = true; L._t.draw(); return all;
  }, [x, z]);
  const dcs = []; for (const q of [[2.5, 1.5], [-8.5, 4.5], [11.5, 8.5], [-1, 12], [-12.5, -1.5], [12.5, -1.0]]) dcs.push(await dcAt(q[0], q[1]));
  check('整幀 draw call ≤150（場景＋後製；鎮上 6 個點）', dcs.every((n) => n <= 150), dcs);
  await enter(p);
  const inn = await p.evaluate(() => {
    const L = window.SHL_LOCAL3D, W = L._t.W(), R = window.SHL_STAGE3D.renderer(), I = W.shell.inner, m = () => { R.info.autoReset = false; R.info.reset(); L._t.draw(); const n = R.info.render.calls; R.info.autoReset = true; return n; };
    const a = m(); I.visible = false; const b = m(); I.visible = true; L._t.draw(); let meshes = 0; I.traverse((o) => { if (o.isMesh) meshes++; }); return { a, b, meshes };
  });
  check('鐵鋪室內 ≤12 個 draw call（開關室內差幾個）', inn.a - inn.b <= 12 && inn.a <= 150, inn);

  // ===== 2. 視線 =====
  const sg = await p.evaluate(() => {
    const P = window.SHL_LOCAL3D._shop, IN = P.data, C = P.cfg.witness, bad = [];
    const W = { '掌櫃 面西（看店）': [C.keeper.cell, 'W', 'open'], '掌櫃 面南（接客）': [C.keeper.cell, 'S', 'open'], '學徒 面北（打鐵）': [C.apprentice.cell, 'N', 'open'],
      '窗外路人 c36 r24 面西': [C.window.cell, 'W', 'open', 'window'], '門外路人 c33 r27 面北／門開': [C.door.cell, 'N', 'open', 'door'], '門外路人 c33 r27 面北／門半開': [C.door.cell, 'N', 'half', 'door'], '門外路人 c33 r27 面北／門關': [C.door.cell, 'N', 'closed', 'door'] };
    let n = 0;
    IN.sight_tests.forEach((t) => Object.keys(t.results).forEach((k) => { const e = t.results[k], w = W[k]; n++; const r = P.sight({ cell: w[0], face: w[1], out: w[3] }, t.cell_grid, w[2]);
      if (r.r !== e.result || r.F !== e.F) bad.push([t.cell_grid, k, e.result, e.F, r.r, r.F]); }));
    const blk = P.sight({ cell: C.keeper.cell, face: 'W' }, [32, 22], 'open'), see = P.sight({ cell: C.keeper.cell, face: 'W' }, [32, 23], 'open'), half = P.sight({ cell: C.keeper.cell, face: 'W' }, [34, 23], 'open');
    return { n, bad, blk, see, half };
  });
  check('視線：TA sight_tests 10 格 × 7 種目擊者＝70 筆，結果與 F 完全一致', sg.n === 70 && !sg.bad.length, sg.bad.slice(0, 5));
  check('視線被擋：掌櫃看 (32,22) 被 M 架（2.00）全擋；看 (32,23) 看得到 F1.0；隔櫃檯（0.80）看 (34,23) 半擋 0.36', sg.blk.r === '全擋' && sg.blk.by.includes('M') && sg.see.F === 1 && sg.half.r === '半擋' && sg.half.F === 0.36 && sg.half.by.includes('C'), [sg.blk, sg.see, sg.half]);

  // ===== 3. 點擊優先序（真的用滑鼠） =====
  const pr = await p.evaluate(() => {
    const P = window.SHL_LOCAL3D._shop, g = P.goods(), f = P.figs(), k = f.find((q) => q.id === 'keeper'), cp = P.cellPt(33, 23), fr = document.querySelector('[data-testid="furn-C"]'), r0 = document.querySelector('[data-testid=stage3d]').getBoundingClientRect(), fb = fr.getBoundingClientRect();
    // 跟掌櫃的框重疊的貨（TA Q-U7）：重疊處人優先
    const ov = g.find((q) => q.shown && q.rect[0] < k.rect[0] + k.rect[2] && q.rect[0] + 32 > k.rect[0] && q.rect[1] < k.rect[1] + k.rect[3] && q.rect[1] + 32 > k.rect[1]);
    const W1 = g.find((q) => q.id === 'W1-a');
    return { keeper: [k.rect[0] + k.rect[2] / 2, k.rect[1] + k.rect[3] / 2], good: [W1.rect[0] + 16, W1.rect[1] + 16], furnC: [fb.left - r0.left + 4, fb.bottom - r0.top - 4], floor: cp, ov: ov && [Math.max(ov.rect[0], k.rect[0]) + 2, Math.max(ov.rect[1], k.rect[1]) + 2], sizes: g.filter((q) => q.shown).map((q) => [q.rect[2], q.rect[3]]),
      hits: { k: P.hit(k.rect[0] + k.rect[2] / 2, k.rect[1] + k.rect[3] / 2), g: P.hit(W1.rect[0] + 16, W1.rect[1] + 16), f: P.hit(fb.left - r0.left + 4, fb.bottom - r0.top - 4), fl: P.hit(cp[0], cp[1]) } };
  });
  check('點擊框：貨品 32×32（≥32）', pr.sizes.length > 0 && pr.sizes.every((s) => s[0] >= 32 && s[1] >= 32), pr.sizes);
  check('點擊優先序：人 → 貨品 → 架子／櫃檯 → 腳下格（最上面的框各是 shopnpc／good／furn／floor）', pr.hits.k === 'shopnpc-keeper' && pr.hits.g === 'good-W1-a' && /^furn-/.test(pr.hits.f) && pr.hits.fl === 'e3-floor', pr.hits);
  if (pr.ov) check('點擊優先序：人的框跟貨品重疊處，人優先', await p.evaluate(([x, y]) => window.SHL_LOCAL3D._shop.hit(x, y), pr.ov) === 'shopnpc-keeper');
  // 點腳下格＝走過去（fx=0 直接到）
  { const q = await toPage(p, pr.floor[0], pr.floor[1]); await p.mouse.click(q[0], q[1]); await p.waitForTimeout(100);
    const c = await p.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(); return [Math.floor(W.pc.position.x + 22), Math.floor(W.pc.position.z + 18)]; });
    check('點腳下格：走到那一格', c[0] === 33 && c[1] === 23, c); }

  // ===== 4. 掀頂：點擊穿透 =====
  const pt = await p.evaluate(() => {
    const L = window.SHL_LOCAL3D, W = L._t.W(), sm = document.querySelector('[data-testid="bld-hy_smith"]'), r = sm && sm.getBoundingClientRect(), r0 = document.querySelector('[data-testid=stage3d]').getBoundingClientRect();
    const e = r && document.elementFromPoint(r.left + r.width * 0.5, r.top + r.height * 0.75), q = e && e.closest('[data-testid]');
    return { k: L._e3.shell().k, pass: sm && getComputedStyle(sm).pointerEvents, top: q && q.getAttribute('data-testid'), faded: L._shop.state().faded, U: L._x.cur().W.shell.k.value };
  });
  check('掀頂（在屋裡）：屋頂透明度 0 → 鐵鋪的建築框點擊穿透，點到的是屋裡的框', pt.k === 1 && pt.pass === 'none' && /^(good|furn|shopnpc|e3-floor)/.test(pt.top || ''), pt);
  check('在鐵鋪裡：鏡頭側的民宅 H6 淡到 0.32（不掀頂）', pt.faded.includes('hy_house_h6'), pt.faded);
  const fo = await p.evaluate(() => {
    const L = window.SHL_LOCAL3D; L._t.place(-2, -7.6, 0); L._e3.settle(); L._shop.sync();   // 鎮衙北邊：鎮衙擋住主角
    const b = document.querySelector('[data-testid="bld-hy_board"]'), st = L._shop.state();
    return { faded: st.faded, pass: b && getComputedStyle(b).pointerEvents, open: st.open };
  });
  check('(b) 擋住主角的別棟淡到 0.32（≤2 棟），淡了的棟點擊穿透', fo.faded.includes('hy_board') && fo.faded.length <= 2 && fo.pass === 'none' && !fo.open, fo);

  // ===== 5. 買 =====
  await at(p, 14); await enter(p);
  const g0 = await p.evaluate(() => { const S = window.SHL.state; return { silver: S.silver, pack: S.pack.filter(Boolean).length, sfx: window.SHL_LOCAL3D._shop.sfx.length }; });
  { const r = await p.evaluate(() => window.SHL_LOCAL3D._shop.goods().find((q) => q.id === 'M3-a').rect), q = await toPage(p, r[0] + 16, r[1] + 16);
    await p.mouse.move(q[0], q[1]); await p.waitForTimeout(250);   // B2b：大圖只靠 hover、停 200 ms 才出現（D 案）
    const tag = await p.evaluate(() => { const t = document.querySelector('[data-testid=e3-tag]'), vis = (e) => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; return { show: vis(t), txt: t.textContent, hl: !!document.querySelector('.e3s-good.hl'), go: /先走過去/.test(t.textContent), tg: vis(document.querySelector('[data-testid=e3-target]')), px: getComputedStyle(t).fontSize }; });
    check('hover：金框、名牌（16 px）寫名稱與價格；離超過 1 格：「先走過去」＋目標格虛線', tag.show && tag.px === '16px' && tag.hl && /木盾/.test(tag.txt) && /18 兩/.test(tag.txt) && tag.go && tag.tg, tag);
    await p.mouse.click(q[0], q[1]); await p.waitForTimeout(150); }
  const g1 = await p.evaluate(() => { const S = window.SHL.state, P = window.SHL_LOCAL3D._shop; return { silver: S.silver, pack: S.pack.filter(Boolean).map((q) => (q.k === 'eq' ? q.eq.name : q.k)), sfx: P.sfx.map((q) => q.id), shown: P.goods().find((q) => q.id === 'M3-a').shown, log: S.log.slice(-1)[0].text, tab: S.townTab, panel: !!document.querySelector('[data-testid=shop]'), cell: (() => { const W = window.SHL_LOCAL3D._t.W(); return [Math.floor(W.pc.position.x + 22), Math.floor(W.pc.position.z + 18)]; })() }; });
  check('左鍵買：先走到可站格 (34,21)/(34,22)、扣 18 兩、木盾進行囊、架上空了、音效 buy_ok、日誌一行；不開 2D 面板', g0.silver - g1.silver === 18 && g1.pack.includes('木盾') && !g1.shown && g1.sfx.slice(-1)[0] === 'buy_ok' && /買下木盾/.test(g1.log) && g1.tab === null && !g1.panel && g1.cell[0] === 34 && (g1.cell[1] === 21 || g1.cell[1] === 22), g1);
  // 買不起
  await p.evaluate(() => { window.SHL.state.silver = 12; window.SHL._k.emit(); window.SHL_LOCAL3D._shop.sync(); });
  { const r = await p.evaluate(() => window.SHL_LOCAL3D._shop.goods().find((q) => q.id === 'W2').rect), q = await toPage(p, r[0] + r[2] / 2, r[1] + r[3] / 2),   /* B2b：長槍的框改成 TA 的平行四邊形（外接矩形＋clip-path），取框中心 */ c0 = await p.evaluate(() => window.SHL_LOCAL3D._t.W().pc.position.toArray());
    await p.mouse.move(q[0], q[1]); await p.waitForTimeout(250); await p.mouse.click(q[0], q[1]); await p.waitForTimeout(60);   // B2b：停 200 ms 大圖才出現
    const s = await p.evaluate((c0) => { const pr = document.querySelector('[data-testid=e3-price]'), W = window.SHL_LOCAL3D._t.W(); return { cls: pr.className, color: getComputedStyle(pr).color, txt: pr.textContent, silver: window.SHL.state.silver, moved: W.pc.position.toArray().join() !== c0.join(), shake: !!document.querySelector('.e3s .shake') }; }, c0);
    check('買不起：價格字改朱色、寫「差 28 文」；左鍵不走路、不扣錢，名牌搖一下', /short/.test(s.cls) && s.color === 'rgb(226, 85, 63)' && /差 28 文/.test(s.txt) && s.silver === 12 && !s.moved && s.shake, s);
    await p.mouse.click(q[0], q[1], { button: 'right' }); await p.waitForTimeout(60);
    const m = await p.evaluate(() => { const m = document.querySelector('[data-testid=e3-menu]'); if (!m) return null; const b = Array.from(m.querySelectorAll('button')); return { labels: b.map((x) => x.textContent), dis: b[0].disabled, why: b[0].title }; });
    check('右鍵：選單「買／偷／檢視」；買不起時「買」反灰、滑過寫原因', m && m.labels.length === 3 && /^買/.test(m.labels[0]) && /^偷（/.test(m.labels[1]) && m.labels[2] === '檢視' && m.dis && /差 28 文/.test(m.why), m);
    await p.keyboard.press('Escape'); }
  await p.evaluate(() => { window.SHL.state.silver = 200; window.SHL._k.emit(); window.SHL_LOCAL3D._shop.sync(); });

  // ===== 6. 偷 =====
  // 被看見（白天：掌櫃看得到 M 架東側；窗外路人在）
  await p.evaluate(() => { window.SHL_LOCAL3D._shop.cfg.steal.ok_rate = 1; });
  { const r = await p.evaluate(() => window.SHL_LOCAL3D._shop.goods().find((q) => q.id === 'M2-a').rect), q = await toPage(p, r[0] + 16, r[1] + 16);
    await p.mouse.click(q[0], q[1], { button: 'right' }); await p.waitForTimeout(60);
    const st = await p.evaluate(() => document.querySelector('[data-testid=e3-menu-steal]').textContent);
    check('偷的預先提示：「偷（會被掌櫃看見）」（依當下占格表）', st === '偷（會被掌櫃看見）', st);
    const s0 = await p.evaluate(() => window.SHL.state.silver);
    const sb = await p.$('[data-testid=e3-menu-steal]'), bb = await sb.boundingBox(); await p.mouse.click(bb.x + 10, bb.y + 6); await p.waitForTimeout(40);
    const v = await p.evaluate(() => { const e = document.querySelector('[data-testid=e3-eye]'), S = window.SHL.state; return { bang: document.querySelectorAll('[data-testid=e3-bang]').length, eye: e.dataset.state, eyeTxt: e.textContent, flash: document.querySelector('[data-testid=e3-flash]').classList.contains('on'), log: S.log.slice(-2).map((q) => q.text), sfx: window.SHL_LOCAL3D._shop.sfx.slice(-1)[0].id, put: !!document.querySelector('[data-testid=e3-putback]') }; });
    check('偷被看見：目擊者頭上「！」、紅暈、HUD 眼睛轉紅寫名字、日誌寫誰從哪裡看到、音效 steal_seen', v.bang >= 1 && v.eye === 'open' && /掌櫃/.test(v.eyeTxt) && v.flash && v.log.some((t) => /掌櫃（櫃後）.*看見你/.test(t)) && v.sfx === 'steal_seen' && v.put, v);
    await p.waitForTimeout(450);
    const f = await p.evaluate((s0) => ({ fine: s0 - window.SHL.state.silver, last: window.SHL_LOCAL3D._shop.state().last, has: window.SHL.state.pack.some((q) => q && q.k === 'eq' && q.eq.name === '短刃') }), s0);
    check('被看見：300 ms 沒放回＝東西沒拿到、罰 10 文（佔位）', f.fine === 10 && !f.has && f.last.fine === 10, f); }
  // 300 ms 內放回＝只算起疑
  { await stand(p, 34, 22);
    const r = await p.evaluate(() => { const P = window.SHL_LOCAL3D._shop, s0 = window.SHL.state.silver; P.steal('M2-a'); const ok = P.putBack(); return { ok, last: P.state().last, fine: s0 - window.SHL.state.silver }; });
    check('被看見後 300 ms 內放回：只算起疑、不罰', r.ok && r.last.suspect && r.fine === 0, r); await p.waitForTimeout(400); }
  // 沒人看見（夜裡：窗外沒人；(32,22) 被 M 架擋住掌櫃）
  await at(p, 22); await enter(p);
  { const pv = await p.evaluate(() => window.SHL_LOCAL3D._shop.preview('W1-a'));
    check('偷的預先提示：「偷（沒人看見）」，下手格選被看見最少的 (32,22)（爐旁，被 M 架擋住）', pv.text === '偷（沒人看見）' && pv.at.join() === '32,22', pv);
    const r = await p.evaluate(() => window.SHL_LOCAL3D._shop.goods().find((q) => q.id === 'W1-a').rect), q = await toPage(p, r[0] + 16, r[1] + 16);
    await p.mouse.click(q[0], q[1], { button: 'right' }); await p.waitForTimeout(60);
    const sb = await p.$('[data-testid=e3-menu-steal]'), bb = await sb.boundingBox(); await p.mouse.click(bb.x + 10, bb.y + 6); await p.waitForTimeout(150);
    const v = await p.evaluate(() => { const S = window.SHL.state, P = window.SHL_LOCAL3D._shop; return { has: S.pack.some((q) => q && q.k === 'eq' && q.eq.name === '皮甲'), shown: P.goods().find((q) => q.id === 'W1-a').shown, sfx: P.sfx.slice(-1)[0], eye: document.querySelector('[data-testid=e3-eye]').dataset.state, bang: document.querySelectorAll('[data-testid=e3-bang]').length, last: P.state().last }; });
    check('偷得手（沒人看見）：皮甲進行囊、架上留空位、音效 steal_ok（音量比 buy_ok 小）、不跳警示', v.has && !v.shown && v.sfx.id === 'steal_ok' && v.sfx.vol < 1 && v.eye === 'closed' && v.bang === 0 && v.last.ok, v); }

  // ===== 7. B1 偏差：點鐵鋪＝走進去、不開面板 =====
  await at(p, 14);
  { await p.evaluate(() => { window.SHL_LOCAL3D._t.place(11.5, 9.5, 0); window.SHL_LOCAL3D._e3.settle(); });
    const b = await p.$('[data-testid="bld-hy_smith"]'), bb = await b.boundingBox(); await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height * 0.4); await p.waitForTimeout(200);
    const v = await p.evaluate(() => ({ tab: window.SHL.state.townTab, inside: window.SHL_LOCAL3D._e3.shell().inside, open: window.SHL_LOCAL3D._shop.state().open }));
    check('點石記鐵鋪：走進屋裡、直接點貨（不開面板）', v.tab === null && v.inside && v.open, v);
    const b2 = await p.evaluate(() => { const e = document.querySelector('[data-testid="bld-hy_smith"]'); return getComputedStyle(e).pointerEvents; });
    check('在屋裡再點鐵鋪：建築框不接點擊（第二次點不再開面板）', b2 === 'none', b2); }
  await p.context().close();

  // ===== 8. 截圖 =====
  if (process.argv.includes('--shots')) {
    fs.mkdirSync(OUT, { recursive: true });
    const q = await open(url(srv) + '&art=3e&lay=44&fx=0', false), sv = (n) => q.screenshot({ path: path.join(OUT, n + '.png') });
    const spot = async (hour, x, z) => { await at(q, hour); await q.waitForTimeout(250); await q.evaluate(([x, z]) => { const L = window.SHL_LOCAL3D; L._t.place(x, z, 0); L._t.W().pcAt = { loc: 'huiyao', p: [x, z] }; L._e3.settle(); L._shop.sync(); }, [x, z]); await q.waitForTimeout(150); };   // pcAt：重畫時主角留在這裡
    // 全鎮：同一個場景（立牌照正式鏡頭的大小造好）只把正交鏡頭拉遠來拍總覽；拍完還原（正式鏡頭不縮放）
    const over = async (hour, name) => { await spot(hour, -1, 0); await q.evaluate(() => { const A = window.SHL_STAGE3D_DATA.AREA.huiyao; A._o = A.cam.ortho; A._b = A.camBox; A.cam.ortho = 22; A.camBox = null; window.SHL_LOCAL3D._t.place(-1, 0.5, 0); }); await sv(name); await q.evaluate(() => { const A = window.SHL_STAGE3D_DATA.AREA.huiyao; A.cam.ortho = A._o; A.camBox = A._b; window.SHL_LOCAL3D._t.place(2.5, 1.5, 0); }); };
    await over(10, 'town_day_overview');
    await over(22, 'town_night_overview');
    await spot(10, 2.5, 1.5); await sv('town_day_plaza');
    await spot(22, 2.5, 1.5); await sv('town_night_plaza');
    await spot(14, 11.5, 5.38); await q.evaluate(() => window.SHL_LOCAL3D._shop.hover('M2-a')); await sv('smith_interior_goods');
    await q.evaluate(() => { window.SHL.state.silver = 12; window.SHL._k.emit(); const P = window.SHL_LOCAL3D._shop; P.sync(); P.hover('W2'); }); await sv('cant_afford_short');
    await q.evaluate(() => { window.SHL.state.silver = 200; window.SHL._k.emit(); const P = window.SHL_LOCAL3D._shop; P.sync(); P.hover(null); P.menu('M2-a'); }); await sv('right_click_menu');
    await q.evaluate(() => { const P = window.SHL_LOCAL3D._shop; P.closeMenu(); P.cfg.steal.ok_rate = 1; P.cfg.steal.suspect_ms = 60000; P.steal('M2-a'); }); await q.waitForTimeout(60); await sv('steal_seen');
    await q.evaluate(() => { window.SHL_LOCAL3D._shop.putBack(); }); await q.waitForTimeout(100);
    await spot(22, 11.5, 5.38); await q.evaluate(() => { const P = window.SHL_LOCAL3D._shop; P.hover(null); P.cfg.steal.suspect_ms = 300; P.steal('W1-a'); }); await q.waitForTimeout(250); await sv('steal_success');
    await q.context().close();
  }

  // ===== 9. 量測：B1 與 HEAD 各走 20 秒 =====
  if (process.argv.includes('--measure')) {
    fs.mkdirSync(OUT, { recursive: true });
    let txt = '※ 量測環境：雲端 headless Chromium（' + (await browser.version()) + '）、軟體算圖 SwiftShader（無顯卡），畫布 796×520、視窗 1280×720、devicePixelRatio 1。只當參考，不代表真顯卡；真顯卡數字：未量到。\n' +
      '※ 每組：灰窯鎮白天，主角沿東西大街來回走 20 秒（walkPts，每趟 4 秒；鏡頭跟著、每幀重畫）；畫質固定最高（不自動降級）。draw call／三角形是整幀各 pass 加總（?fps=1 面板）。\n' +
      '※ B1 走它自己的東西大街（z＝−3.5、x −9..9）；HEAD 是 44×36 佈局的東西大街（z＝1.5、x −9..9）。另記鐵鋪室內站定時的 renderer.info（站定後第三幀；移動後陰影圖重算那一幀不算）。\n';
    const SETS = [['B1 5d4f86b（art=3e）', srvB1, -3.5], ['本分支 HEAD（art=3e）', srv, 1.5]];
    for (const [label, s, z] of SETS) {
      const m = await open(url(s) + '&art=3e&lay=44&fps=1', false);
      await at(m, 10); await m.waitForTimeout(1500);
      const t = await m.evaluate((z) => new Promise((res) => {
        const t0 = performance.now(); window.SHL_FPS.reset();
        const X = window.SHL_LOCAL3D._x, leg = (k) => { if ((performance.now() - t0) / 1000 >= 20) return res(window.SHL_FPS.text()); X.walkPts(k % 2 ? [[9, z], [-9, z]] : [[-9, z], [9, z]], 4, () => leg(k + 1)); };
        window.SHL_LOCAL3D._t.place(-9, z, 0); leg(0);
      }), z);
      const info = await m.evaluate(() => { const L = window.SHL_LOCAL3D, sh = L._e3.shell(); L._t.place(sh.inPt[0], sh.inPt[1], 0); L._e3.settle(); if (L._shop) L._shop.sync(); L._t.draw(); L._t.draw(); /* 先畫兩幀：移動後陰影圖重算那一幀不算 */ const R = window.SHL_STAGE3D.renderer(); R.info.autoReset = false; R.info.reset(); L._t.draw(); const o = { calls: R.info.render.calls, tris: R.info.render.triangles, geo: R.info.memory.geometries, tex: R.info.memory.textures, prog: R.info.programs.length }; R.info.autoReset = true; return o; });
      const gg = (re) => (re.exec(t) || [])[1];
      console.log('量測 ' + label + '：平均 ' + gg(/平均 FPS：([\d.]+)/) + '、最低 ' + gg(/最低 FPS：([\d.]+)/) + '、1% low ' + gg(/1% low：([\d.]+)/) + '、draw call ' + gg(/draw call（整幀合計）：(\d+)/) + '、三角形 ' + gg(/三角形（整幀合計）：(\d+)/) + '；鐵鋪室內一幀 ' + JSON.stringify(info));
      txt += '\n===== ' + label + '（&art=3e&fps=1） =====\n' + t + '\n鐵鋪室內站定一幀 renderer.info：draw call ' + info.calls + '、三角形 ' + info.tris + '、geometries ' + info.geo + '、textures ' + info.tex + '、programs ' + info.prog + '\n';
      await m.context().close();
    }
    fs.writeFileSync(path.join(OUT, 'measure.txt'), txt);
  }

  check('console 0 error', errs.length === 0, errs.slice(0, 3));
  await browser.close(); srv.close(); srvB1.close();
  const fail = results.filter((r) => !r).length;
  console.log('\n' + (results.length - fail) + '/' + results.length + ' 通過' + (fail ? '，' + fail + ' 個失敗' : ''));
  process.exit(fail ? 1 : 0);
})();
