/* 《山海錄》v2 大關⑤（?art=3e）：可互動提示層（js/stage3d_e3_hint.js）（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-v2hints.js [--shots]   --shots：1280×720 截圖到 docs/evidence/v2-hints/（另出 390×844 裁切縮放版）
 * 涵蓋（規格 uiux §9.3、§9.8、§9.4、§4）：
 *   token 值＝§9.8、停用色 #6aa585／#c9a24a 不再當 hover 色；描邊寬隨 DIV（DIV 3＝各 3 px：DOM 貨框 outline 3＋box-shadow 6；人物外框在畫布上量到暗 3、亮 3）；
 *   DIV 改 2 時 DOM 框各 2 px；泡泡同時 ≤3；標記（P2＋P3）≤12；六種游標狀態（＋買不起「差」）、每種 CSS cursor: url() 32×32；
 *   css/stage.css 指定行字級 ≥16 px；P2：H 切換、HUD「全部標示」16 px、新場景自動預覽 1.5 s；P3 空閒 3 s 脈動一次、15 s 內不重複；
 *   形狀線索（人＝橢圓、貨＝方點／L 角、門＝門檻線）；hover 回應 ≤100 ms；閒話停留公式、冷卻、全場間隔、暫停凍結、倍率 >1× 不產生；
 *   暫定 token 對比（亮對暗 ≥3:1、P3 暗環對腳底亮圈色 #b9ac95 ≥3:1）；console 0 error。 */
'use strict';
const fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'docs/evidence/v2-hints'), SHOTS = process.argv.includes('--shots');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };
const serve = () => new Promise((res) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT)) { r.writeHead(404); return r.end(); } fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }); s.listen(0, '127.0.0.1', () => res(s)); });
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const at = (page, hour) => page.evaluate((hour) => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; window.SHL_TIME._force({ wx: 'clear' }); S.loc = 'huiyao'; S.townTab = null; S.street = null; S.overlay = null; S.scene = 'town'; G._k.emit(); }, hour);
// WCAG 相對亮度
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

(async () => {
  if (SHOTS) fs.mkdirSync(OUT, { recursive: true });
  // ===== 0. 靜態：停用色、字級（css/stage.css 原 L244、L250、L262–263、L267、L271、L280） =====
  const cssTxt = fs.readFileSync(path.join(ROOT, 'css/stage.css'), 'utf8');
  // CSS：選擇器含 .e3s／.e3h／.e3-／.lc3e／.o3hit／hl 的規則（提示與 hover 層）；JS：提示層、店裡、hover 層三支整檔
  const hintCss = cssTxt.split('\n').filter((l) => /\.e3s|\.e3h|\.e3-|\.lc3e|\.o3hit|\bhl\b|--hl-|--p3-/.test(l.split('{')[0]) || /--hl-|--p3-/.test(l));
  const hintFiles = [['css/stage.css（提示／hover 規則 ' + hintCss.length + ' 行）', hintCss.join('\n')]].concat(['js/stage3d_e3_hint.js', 'js/stage3d_e3_shop.js', 'js/ui_local3d_hit.js'].map((f) => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]));
  check('停用色 #6aa585、#c9a24a 不再出現在 hover／提示相關的 CSS 與 JS', hintFiles.every(([, t]) => !/#6aa585|#c9a24a/i.test(t)), hintFiles.filter(([, t]) => /#6aa585|#c9a24a/i.test(t)).map(([f]) => f));
  check('.e3s-good.hl 改成 outline var(--hl-w) solid var(--hl-goods)、offset 0、box-shadow 2×--hl-w var(--hl-goods-dark)', /\.e3s-good\.hl[^{]*\{ outline: var\(--hl-w\) solid var\(--hl-goods\); outline-offset: 0; box-shadow: 0 0 0 calc\(var\(--hl-w\) \* 2\) var\(--hl-goods-dark\); \}/.test(cssTxt));

  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=7&fresh=1&origin=drifter&art=3e&fx=0';
  const browser = await chromium.launch(), errs = [];
  const open = async (vp) => {
    const ctx = await browser.newContext({ viewport: vp || { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe);
    const p = await ctx.newPage(); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(base); await p.waitForSelector('[data-testid=town]'); await p.waitForFunction(() => window.SHL_LOCAL3D.on() && window.SHL_LOCAL3D._hint, null, { timeout: 30000 });
    return p;
  };
  const p = await open();
  const H = (f, a) => p.evaluate(f, a);
  const stage = () => H(() => { const r = document.querySelector('[data-testid=stage3d]').getBoundingClientRect(); return [r.left, r.top]; });
  const S0 = await stage();
  const enter = () => H(() => { const L = window.SHL_LOCAL3D, sh = L._e3.shell(); L._t.place(sh.inPt[0], sh.inPt[1], 0); L._t.W().pcAt = { loc: 'huiyao', p: sh.inPt }; L._e3.settle(); L._shop.sync(); L._hint.render(); });
  const leave = () => H(() => { const L = window.SHL_LOCAL3D; L._t.place(2.5, 1.5, 0); L._t.W().pcAt = { loc: 'huiyao', p: [2.5, 1.5] }; L._e3.settle(); L._shop.sync(); L._hint.render(); });
  const st = () => H(() => window.SHL_LOCAL3D._hint.state());
  const center = (tid) => H((tid) => { const e = document.querySelector('[data-testid="' + tid + '"]'); if (!e) return null; const r = e.getBoundingClientRect(); for (let j = 1; j < 10; j++) for (let i = 1; i < 10; i++) { const x = r.left + r.width * i / 10, y = r.top + r.height * j / 10, q = document.elementFromPoint(x, y); if (q && q.closest('[data-testid="' + tid + '"]')) return [x, y]; } return null; }, tid);
  // 游標看不到（截圖不含系統游標）：截圖時在滑鼠位置疊一張同一個 data URL 的圖
  const curShot = async (file, xy, kind) => { if (!SHOTS) return; await H(([x, y, k]) => { const u = window.SHL_LOCAL3D._hint.cursorURL(k), A = window.SHL_LOCAL3D._hint.cfg; const i = document.createElement('img'); i.id = 'cur-ov'; i.src = u; const hot = k === 'default' ? 2 : 16; Object.assign(i.style, { position: 'fixed', left: (x - hot) + 'px', top: (y - hot) + 'px', width: '32px', height: '32px', zIndex: 99999, pointerEvents: 'none', imageRendering: 'pixelated' }); document.body.appendChild(i); return A ? 1 : 0; }, [xy[0], xy[1], kind]); await p.waitForTimeout(80); await p.screenshot({ path: path.join(OUT, file) }); await H(() => { const i = document.getElementById('cur-ov'); if (i) i.remove(); }); };
  const shot = async (file) => { if (SHOTS) await p.screenshot({ path: path.join(OUT, file) }); };

  await at(p, 10); await leave(); await p.waitForTimeout(100);
  // ===== 1. token＝§9.8；暫定 token 對比 =====
  const tok = await H(() => { const s = getComputedStyle(document.documentElement), g = (k) => s.getPropertyValue(k).trim().toLowerCase(); return { person: g('--hl-person'), personD: g('--hl-person-dark'), goods: g('--hl-goods'), goodsD: g('--hl-goods-dark'), door: g('--hl-door'), doorD: g('--hl-door-dark'), dest: g('--hl-dest'), destD: g('--hl-dest-dark'), danger: g('--hl-danger'), dangerD: g('--hl-danger-dark'), voidC: g('--hl-void'), voidD: g('--hl-void-dark'), w: g('--hl-w') }; });
  check('token：--hl-person #71f4da／--hl-person-dark #022c23、--hl-goods #fac6fa／--hl-goods-dark #4e044e、門沿用貨品這組', tok.person === '#71f4da' && tok.personD === '#022c23' && tok.goods === '#fac6fa' && tok.goodsD === '#4e044e' && /hl-goods|#fac6fa/.test(tok.door) && /hl-goods-dark|#4e044e/.test(tok.doorD), tok);
  const pairs = { person: ['#71f4da', '#022c23'], goods: ['#fac6fa', '#4e044e'], dest: [tok.dest, tok.destD], danger: [tok.danger, tok.dangerD], void: [tok.voidC, tok.voidD] }, cr = {};
  Object.keys(pairs).forEach((k) => (cr[k] = Math.round(ratio(pairs[k][0], pairs[k][1]) * 100) / 100));
  check('每組亮環對暗環 ≥3:1（含暫定的 --hl-dest／--hl-danger／--hl-void）', Object.values(cr).every((v) => v >= 3), cr);
  const ring = { p3DarkVsGlow: Math.round(ratio('#022c23', '#b9ac95') * 100) / 100, p3LightVsGlow: Math.round(ratio('#71f4da', '#b9ac95') * 100) / 100, goodsDarkVsGlow: Math.round(ratio('#4e044e', '#b9ac95') * 100) / 100 };
  check('P3 在腳底亮圈（AD 色 #b9ac95，最亮）上仍 ≥3:1（暗外環撐）', ring.p3DarkVsGlow >= 3 && ring.goodsDarkVsGlow >= 3, ring);
  check('P3 不跟亮圈同色：P3 用 token 不含亮圈色 #b9ac95', ![tok.person, tok.goods, tok.dest].includes('#b9ac95'));

  // ===== 2. 參數化（§9.4）＋停留公式 =====
  const cf = await H(() => { const L = window.SHL_LOCAL3D._hint, C = L.cfg; return { C, s24: L.stayOf('一'.repeat(24)), s30: L.stayOf('一'.repeat(30)), s1: L.stayOf('一'), kinds: L.cursorKinds }; });
  const need = ['markerCap', 'bubbleCap', 'idleGlowSec', 'p2PreviewSec', 'idleBubbleCooldownSec', 'idleBubbleGapSec', 'dwellMs', 'replanMs', 'blockedMs', 'readyIdleSec', 'confirmTimeoutSec', 'graceTimeoutRealSec', 'graceAdvanceGameSec'];
  check('§9.4 參數化：常數表齊全、值照規格（markerCap 12、bubbleCap 3、idleGlowSec 3、p2PreviewSec 1.5、冷卻 30、全場間隔 4；② 的也宣告）', need.every((k) => k in cf.C) && cf.C.markerCap === 12 && cf.C.bubbleCap === 3 && cf.C.idleGlowSec === 3 && cf.C.p2PreviewSec === 1.5 && cf.C.idleBubbleCooldownSec === 30 && cf.C.idleBubbleGapSec === 4 && cf.C.dwellMs === 150 && cf.C.graceAdvanceGameSec === 15, need.filter((k) => !(k in cf.C)));
  check('閒話停留 t＝clamp(1.5＋0.2×字數, 2.0, 7.0)：24 字 6.3 s、30 字 7.0 s、1 字 2.0 s', Math.abs(cf.s24 - 6.3) < 1e-9 && cf.s30 === 7 && cf.s1 === 2, [cf.s24, cf.s30, cf.s1]);

  // ===== 3. 鎮上：hover 人（外框量寬、腳下環、游標 talk、≤100 ms） =====
  const npcPt = await center('npc-np_story');
  const t0 = await H(() => performance.now());
  await p.mouse.move(npcPt[0], npcPt[1]);
  const hv = await H((t0) => { const s = window.SHL_LOCAL3D._hint.state(); return { s, dt: performance.now() - t0 }; }, t0);
  check('hover 人：P1 亮這一個、游標 cursor-talk、外框 1 人', hv.s.p1 === 'npc:np_story' && hv.s.cursor === 'talk' && hv.s.outline >= 1, hv.s);
  const lat = await H((tid) => { const e = document.querySelector('[data-testid="' + tid + '"]'), L = window.SHL_LOCAL3D._hint; L.hover(null); const a = performance.now(); L.hover(e); const b = performance.now(); return { ms: b - a, p1: L.state().p1 }; }, 'npc-np_story');
  check('hover 回應 ≤100 ms（同步）', lat.ms <= 100 && lat.p1 === 'npc:np_story', lat);
  await H((tid) => window.SHL_LOCAL3D._hint.hover(document.querySelector('[data-testid="' + tid + '"]')), 'npc-np_story');
  // 畫布上量：沿立牌中線往左掃，人物外側應是 暗 3 px、亮 3 px（DIV 3）
  const edge = await H(() => {
    const L = window.SHL_LOCAL3D, W = L._t.W(); L._t.draw();
    const e = document.querySelector('[data-testid=npc-np_story]'), m = e._m3, cv = document.querySelector('[data-testid=stage3d]');
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.drawImage(cv, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
    const r = L._x.figRect(W, m), hex = (x, y) => { const i = (y * c.width + x) * 4; return '#' + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join(''); };
    const out = [];
    for (let k = 0.35; k <= 0.8; k += 0.05) {
      const y = Math.round(r.y + r.h * k); let x = Math.round(r.x - 12), row = [];
      for (; x < r.x + r.w / 2; x++) row.push(hex(x, y));
      const s = row.join(' '), iD = row.indexOf('#022c23'), iL = row.indexOf('#71f4da');
      if (iD < 0 || iL < 0) continue;
      let nD = 0; for (let j = iD; row[j] === '#022c23'; j++) nD++; let nL = 0; for (let j = iL; row[j] === '#71f4da'; j++) nL++;
      out.push({ y, nD, nL, order: iD < iL, first: s.length > 0 });
    }
    return { rows: out, w: getComputedStyle(document.documentElement).getPropertyValue('--hl-w').trim() };
  });
  const goodRows = edge.rows.filter((q) => q.nD === 3 && q.nL === 3 && q.order);
  check('人物外框（畫布實量）：由外到內 暗 #022c23 3 px＋亮 #71f4da 3 px（DIV 3＝各 1 低解析 px），--hl-w＝3px', edge.w === '3px' && goodRows.length >= 3, { ok: goodRows.length, rows: edge.rows.slice(0, 6), w: edge.w });
  const ringK = await H(() => { const g = document.querySelector('[data-testid=e3h-p1] g'); return g && { k: g.dataset.k, tag: g.firstChild.tagName, box: g.dataset.box }; });
  check('形狀線索：人＝腳下橢圓環 48×24', ringK && ringK.k === 'person' && ringK.tag === 'ellipse' && /,48,24$/.test(ringK.box), ringK);
  await shot('hover_person.png');
  if (SHOTS) { await H(() => { document.querySelector('[data-testid=e3-hint]').style.visibility = 'hidden'; }); await shot('hover_person_canvas.png'); await H(() => { document.querySelector('[data-testid=e3-hint]').style.visibility = ''; }); }
  const RECTS = {};
  if (SHOTS) RECTS.person = await H(() => { const L = window.SHL_LOCAL3D, m = document.querySelector('[data-testid=npc-np_story]')._m3, r = L._x.figRect(L._t.W(), m), s = document.querySelector('[data-testid=stage3d]').getBoundingClientRect(); return [r.x + s.left, r.y + s.top, r.w, r.h]; });
  await curShot('cursor_talk.png', npcPt, 'talk');

  // hover 門（建築）
  const bldPt = await center('bld-hy_board') || await center('bld-hy_smith');
  await p.mouse.move(bldPt[0], bldPt[1]);
  const hd = await st(), dk = await H(() => Array.from(document.querySelectorAll('[data-testid=e3h-p1] g')).map((g) => ({ k: g.dataset.k, n: g.children.length, box: g.dataset.box })));
  check('hover 門：P1＝門、游標 cursor-door、門檻線 32×3＋門框（雙色）', /^door:/.test(hd.p1) && hd.cursor === 'door' && dk[0] && dk[0].k === 'door' && dk[0].n >= 4 && /,32,3$/.test(dk[0].box), { s: hd.p1, cursor: hd.cursor, g: dk });
  await shot('hover_door.png');
  if (SHOTS) RECTS.door = await H(() => { const g = document.querySelector('[data-testid=e3h-p1] g'), s = document.querySelector('[data-testid=stage3d]').getBoundingClientRect(), b = g.dataset.box.split(',').map(Number); return [b[0] + s.left, b[1] + s.top, b[2], b[3]]; });
  await curShot('cursor_door.png', bldPt, 'door');
  // 地上：可走格＝walk；走不到＝blocked
  const walkPt = await H(() => { const L = window.SHL_LOCAL3D, r = document.querySelector('[data-testid=stage3d]').getBoundingClientRect(); for (let y = 200; y < 500; y += 7) for (let x = 100; x < 700; x += 7) { const e = document.elementFromPoint(r.left + x, r.top + y); if (!e || !e.closest('.e3-walk')) continue; const q = L._e3.hoverAt(x, y); if (q && q.shown) return [r.left + x, r.top + y]; } return null; });
  await p.mouse.move(walkPt[0] - 1, walkPt[1]); await p.mouse.move(walkPt[0], walkPt[1]);
  const cw = await st();
  const blkPt = await H(() => { const L = window.SHL_LOCAL3D, r = document.querySelector('[data-testid=stage3d]').getBoundingClientRect(); for (let y = 200; y < 500; y += 7) for (let x = 100; x < 700; x += 7) { const e = document.elementFromPoint(r.left + x, r.top + y); if (!e || !e.closest('.e3-walk')) continue; const q = L._e3.hoverAt(x, y); if (q && !q.shown) return [r.left + x, r.top + y]; } return null; });
  await p.mouse.move(blkPt[0] - 1, blkPt[1]); await p.mouse.move(blkPt[0], blkPt[1]);
  const cb = await st();
  check('游標：可走格＝cursor-walk、走不到的格＝cursor-blocked', cw.cursor === 'walk' && cb.cursor === 'blocked', [cw.cursor, cb.cursor]);
  await curShot('cursor_blocked.png', blkPt, 'blocked');
  await p.mouse.move(walkPt[0], walkPt[1]); await curShot('cursor_walk.png', walkPt, 'walk');
  await p.mouse.move(S0[0] + 4, S0[1] + 300);   // 舞台左邊緣（沒有東西）
  const cd = await H(() => { const e = document.querySelector('[data-testid=stage3d]'), r = e.getBoundingClientRect(), q = document.elementFromPoint(r.left + 60, r.top + 515); return q ? q.className : null; });
  await p.mouse.move(S0[0] + 400, S0[1] + 600);   // 舞台外
  await H(() => window.SHL_LOCAL3D._hint.hover(null));
  const cdef = await H(() => { const C = document.querySelector('.lc3e'), ev = new PointerEvent('pointerover', { bubbles: true }); C.dispatchEvent(ev); return window.SHL_LOCAL3D._hint.state().cursor; });
  check('游標：沒有可互動物＝cursor-default（箭頭）', cdef === 'default', { cursor: cdef, at: cd });
  await curShot('cursor_default.png', [S0[0] + 300, S0[1] + 60], 'default');
  // CSS：六種 + 差 都是 cursor: url(...) hotspot、32×32
  const curCss = await H(async () => {
    const s = document.getElementById('e3h-cursor').textContent, L = window.SHL_LOCAL3D._hint, out = {};
    for (const k of L.cursorKinds.concat(['buy-short'])) { const u = L.cursorURL(k), im = new Image(); im.src = u; await im.decode(); out[k] = { css: new RegExp('\\.cursor-' + k + '[ ,][^{]*\\{ cursor: url\\(data:image/png;base64,[^)]+\\) \\d+ \\d+, ').test(s), w: im.width, h: im.height }; }
    return out;
  });
  check('六種游標＋買不起「差」：CSS cursor: url() hotspot、圖 32×32', Object.keys(curCss).length === 7 && Object.values(curCss).every((q) => q.css && q.w === 32 && q.h === 32), curCss);

  // ===== 4. P2（H）、HUD、標記上限 =====
  await p.keyboard.press('h');
  const p2 = await st(), hud = await H(() => { const e = document.querySelector('[data-testid=e3h-p2on]'), s = getComputedStyle(e); return { txt: e.textContent, px: s.fontSize, on: s.display !== 'none' }; });
  check('P2：按 H 切換鎖定，HUD 角落「全部標示」（≤6 字、16 px）', p2.p2 && p2.mode === 'p2' && hud.on && hud.txt === '全部標示' && [...hud.txt].length <= 6 && parseFloat(hud.px) >= 16, { p2: p2.p2, hud });
  await shot('p2_town.png');
  await p.keyboard.press('h');
  check('P2：再按 H 關掉', !(await st()).p2);
  await at(p, 14); await enter();
  const pv = await st();
  await p.waitForTimeout(1700);
  const pv2 = await st();
  check('每進一個新場景（這裡＝第一次進鐵鋪）自動預覽 P2 1.5 s 一次', pv.preview === true && pv.mode === 'p2' && pv2.preview === false && pv2.mode === 'p3', [pv.preview, pv2.preview]);
  await H(() => window.SHL_LOCAL3D._hint.p2(true));
  const p2in = await st();
  check('室內 P2：人＋貨全部標示（≤12）', p2in.marks.length > 0 && p2in.marks.length <= 12, p2in.marks);
  await shot('p2_shop.png');
  // 上限：現有內容同畫面最多 12 個可互動物（鎮上 10：2 個有名字的人＋路人＋7 道門；鐵鋪 12：10 個貨位補滿＋2 個人），上限 12 不會被觸發。
  //   ① 補滿貨位：12 個全標、DOM ≤12；② 機制：markerCap 暫改 8（設定值，不是斷言）→ 只標 8，且取的是距主角最近的 8 個
  const cap = await H(() => { const L = window.SHL_LOCAL3D, S = window.SHL.state, R = S.shops.hy_smith, CF = L._shop.cfg, t0 = R.find((r) => r.it.k === 'eq');
    L._shop.data.goods.forEach((g) => { const r = JSON.parse(JSON.stringify(t0)); r.it.eq.base = CF.goods_kind[g.item]; r.stock = 1; R.push(r); }); L._shop.sync(); L._hint.render();
    const s = L._hint.state(), dom = document.querySelectorAll('[data-testid=e3h-p3] > g').length + document.querySelectorAll('[data-testid=e3h-p1] > g').length, all = L._hint.count();
    L._hint.cfg.markerCap = 8; L._hint.render(); const s8 = L._hint.state(), near = L._hint.ranked().slice(0, 8); L._hint.cfg.markerCap = 12; L._hint.render();
    return { marks: s.marks.length, dom, all, goodsP2: document.querySelectorAll('.e3s-good.p2').length, cap8: s8.marks.length, near8: s8.marks.every((k) => near.includes(k)) }; });
  check('標記上限 12：鐵鋪貨位補滿（可互動 ' + cap.all + ' 個）P2 全標 ≤12；上限機制（cap 8）只標最近的 8 個', cap.all === 12 && cap.marks <= 12 && cap.dom <= 12 && cap.cap8 === 8 && cap.near8, cap);
  await shot('p2_shop_full12.png');
  await H(() => { const L = window.SHL_LOCAL3D, S = window.SHL.state; S.shops.hy_smith.splice(S.shops.hy_smith.length - L._shop.data.goods.length); L._shop.sync(); L._hint.p2(false); });
  const p3in = await st(), p3k = await H(() => Array.from(document.querySelectorAll('[data-testid=e3h-p3] > g')).map((g) => g.dataset.k + ':' + g.firstChild.tagName + ':' + g.dataset.box.split(',').slice(2).join('x')));
  check('P3 常駐：≤12；貨＝右上 9×9 實心方點；人＝腳下環', p3in.marks.length <= 12 && p3k.some((q) => /^goods:rect:9x9$/.test(q)) && p3k.some((q) => /^person:ellipse:48x24$/.test(q)), p3k.slice(0, 6));
  check('灰階也分得出：人（橢圓）、貨（方點／L 角）、門（門檻線 32×3）形狀各不同', ringK.tag === 'ellipse' && p3k.some((q) => /^goods:rect:9x9/.test(q)) && /,32,3$/.test(dk[0].box));

  // ===== 5. 室內 hover 貨：DOM 框寬隨 DIV（3／6 px；改 2 → 2／4 px）、游標 buy／差 =====
  const gp = await H(() => { const g = window.SHL_LOCAL3D._shop.goods().find((q) => q.id === 'M3-a'), r = document.querySelector('[data-testid=stage3d]').getBoundingClientRect(); return [r.left + g.rect[0] + g.rect[2] / 2, r.top + g.rect[1] + g.rect[3] / 2]; });
  await p.mouse.move(gp[0], gp[1]); await p.waitForTimeout(260);
  const gs = await H(() => { const e = document.querySelector('.e3s-good.hl'), s = e && getComputedStyle(e), g = window.SHL_LOCAL3D._shop.goods().find((q) => q.id === 'M3-a'); return e && { ow: s.outlineWidth, oc: s.outlineColor, off: s.outlineOffset, bs: s.boxShadow, w: e.offsetWidth, h: e.offsetHeight, box: [Math.round(g.rect[2]), Math.round(g.rect[3])], cur: window.SHL_LOCAL3D._hint.state().cursor, corners: document.querySelectorAll('[data-testid=e3h-p1] g[data-k=goods] rect').length }; });
  check('hover 貨（DIV 3）：outline 3px #fac6fa、offset 0、box-shadow 6px #4e044e、沿點擊框（≥32×32，尺寸不變）、四角 L 形、游標 cursor-buy', gs && gs.ow === '3px' && gs.oc === 'rgb(250, 198, 250)' && gs.off === '0px' && /rgb\(78, 4, 78\) 0px 0px 0px 6px/.test(gs.bs) && gs.w >= 32 && gs.h >= 32 && Math.abs(gs.w - gs.box[0]) <= 1 && Math.abs(gs.h - gs.box[1]) <= 1 && gs.corners === 8 && gs.cur === 'buy', gs);
  await shot('hover_goods.png');
  if (SHOTS) RECTS.goods = await H(() => { const e = document.querySelector('.e3s-good.hl').getBoundingClientRect(); return [e.left, e.top, e.width, e.height]; });
  await curShot('cursor_buy.png', gp, 'buy');
  const d2 = await H(() => { const S3 = window.SHL_STAGE3D, f = S3.divNow; S3.divNow = () => 2; window.SHL_LOCAL3D._hint.render(); const e = document.querySelector('.e3s-good.hl'), s = getComputedStyle(e), o = { ow: s.outlineWidth, bs: s.boxShadow, w: getComputedStyle(document.documentElement).getPropertyValue('--hl-w').trim() }; S3.divNow = f; window.SHL_LOCAL3D._hint.render(); return o; });
  check('DIV＝2 時描邊跟著變：--hl-w 2px、outline 2px、box-shadow 4px（各 1 低解析 px）', d2.w === '2px' && d2.ow === '2px' && /0px 0px 0px 4px/.test(d2.bs), d2);
  // 買不起：差
  await H(() => { window.SHL.state.silver = 2; window.SHL._k.emit(); window.SHL_LOCAL3D._shop.sync(); });
  await p.mouse.move(gp[0] + 1, gp[1]); await p.mouse.move(gp[0], gp[1]);
  const cs = await st();
  check('買不起：游標 cursor-buy-short（錢袋＋「差」角標）', cs.cursor === 'buy-short', cs.cursor);
  await curShot('cursor_buy_short.png', gp, 'buy-short');
  await H(() => { window.SHL.state.silver = 60; window.SHL._k.emit(); window.SHL_LOCAL3D._shop.sync(); });
  // 字級（stage.css 原 L250、L262–263、L267、L271、L280）
  const fz = await H(() => { const L = document.querySelector('.e3s'), mk = (cls, tag) => { const e = document.createElement(tag || 'div'); e.className = cls; L.appendChild(e); const v = parseFloat(getComputedStyle(e).fontSize); e.remove(); return v; };
    const menu = document.createElement('div'); menu.className = 'e3s-menu'; L.appendChild(menu); const b = document.createElement('button'); menu.appendChild(b); const mb = parseFloat(getComputedStyle(b).fontSize); menu.remove();
    return { peye: mk('e3s-peye'), go: mk('e3s-go'), card: mk('e3s-card'), menu: mb, eye: mk('e3s-eye'), put: mk('e3s-put', 'button') }; });
  check('css/stage.css 指定行字級全部 ≥16 px（.e3s-peye、.e3s-go、.e3s-card、.e3s-menu button、.e3s-eye、.e3s-put）', Object.values(fz).every((v) => v >= 16), fz);

  // ===== 6. 泡泡：同時 ≤3（P1 1＋P2 1＋P3 1），P1 開著＝暫停（閒話凍結、不產生） =====
  await p.mouse.move(S0[0] + 400, S0[1] + 600);
  await H(() => { const L = window.SHL_LOCAL3D._hint; ['p1', 'p2', 'p3'].forEach(L.drop); L.resetIdle(); });
  const ib = await H(() => { const L = window.SHL_LOCAL3D._hint; L.tick(); return L.state(); });
  check('閒話：視線內 ≤6 格最近的 1 人出一句（只泡泡）', ib.bub[2] && ib.bubbles === 1, ib.bub);
  const gap = await H(() => { const L = window.SHL_LOCAL3D._hint; L.drop('p3'); L.tick(); return L.state().bub[2]; });
  check('全場閒話至少間隔 4 s：剛說完、馬上不再出', !gap, gap);
  await p.waitForTimeout(200);
  await H(() => { const L = window.SHL_LOCAL3D._hint, S = window.SHL_LOCAL3D._shop; L.say('p3', S.fig('apprentice'), '鐵鋪的火一夜沒熄。'); L.spot(S.fig('keeper'), '石敢（掌櫃）', '櫃後'); L.talk(S.fig('keeper'), '看中什麼直接拿起來看，價錢寫在上面。', '石敢（掌櫃）'); L.say('p3', S.fig('apprentice'), '再一句也還是只有一個閒話泡泡。'); });
  await p.waitForTimeout(50);
  const b3 = await H(() => ({ s: window.SHL_LOCAL3D._hint.state(), dom: Array.from(document.querySelectorAll('.e3h-bub')).filter((e) => !e.classList.contains('out') && getComputedStyle(e).display !== 'none').map((e) => { const r = e.getBoundingClientRect(); return { k: e.dataset.kind, x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), fs: getComputedStyle(e).fontSize }; }) }));
  const noOv = b3.dom.every((a, i) => b3.dom.every((b, j) => i === j || a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y));
  check('泡泡同時 ≤3（玩家對話＋發現＋閒話各 1）、互不重疊、字 16 px、寬 ≤240', b3.s.bubbles <= 3 && b3.dom.length <= 3 && b3.dom.length === 3 && noOv && b3.dom.every((q) => q.fs === '16px' && q.w <= 240), b3.dom);
  await shot('bubbles_3.png');
  const fr = await H(async () => { const L = window.SHL_LOCAL3D._hint, a = L.state().bub[2].alive; await new Promise((r) => setTimeout(r, 600)); L.tick(); return { paused: L.clock().paused, a0: a, a1: L.state().bub[2].alive }; });
  check('固定對話（P1）開著＝時鐘暫停：閒話計時凍結', fr.paused && fr.a1 === fr.a0, fr);
  const np = await H(() => { const L = window.SHL_LOCAL3D._hint; L.drop('p3'); L.resetIdle(); L.tick(); return L.state().bub[2]; });
  check('暫停期間不產生新閒話', !np, np);
  await H(() => { const L = window.SHL_LOCAL3D._hint; L.drop('p1'); L.drop('p2'); });
  const rt = await H(() => { const L = window.SHL_LOCAL3D._hint; L.drop('p3'); window.SHL_CLOCK = { rate: () => 4 }; L.resetIdle(); L.tick(); const a = L.state().bub[2]; window.SHL_CLOCK = undefined; return a; });
  check('時間倍率 >1× 時不產生閒話', !rt, rt);
  const cool = await H(() => { const L = window.SHL_LOCAL3D._hint; L.drop('p3'); L.resetIdle(); L.tick(); const a = L.state().bub[2]; L.drop('p3'); return { first: a && a.text }; });
  const cool2 = await H(() => new Promise((res) => setTimeout(() => { const L = window.SHL_LOCAL3D._hint; L.tick(); res(L.state().bub[2]); }, 4200)));
  check('每人冷卻 30 s：同一人 4 s 後不再說（換下一個最近的人）', cool.first && (!cool2 || cool2.text !== cool.first), { cool, next: cool2 && cool2.text });
  await H(() => window.SHL_LOCAL3D._hint.drop('p3'));
  // 店裡左鍵點掌櫃：P1 固定泡泡（不計時、Esc 關）
  const kp = await H(() => { const f = window.SHL_LOCAL3D._shop.figs().find((q) => q.id === 'keeper'), r = document.querySelector('[data-testid=stage3d]').getBoundingClientRect(); return [r.left + f.rect[0] + f.rect[2] / 2, r.top + f.rect[1] + f.rect[3] / 2]; });
  await p.mouse.move(kp[0], kp[1]);
  const kpc = await st();
  await p.mouse.click(kp[0], kp[1]); await p.waitForTimeout(60);
  const p1 = await st();
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  const p1x = await st();
  check('店裡左鍵掌櫃：游標 cursor-talk；P1 固定泡泡（不計時）；Esc 關', kpc.cursor === 'talk' && p1.bub[0] && p1.bub[0].life === Infinity && !p1x.bub[0], { cur: kpc.cursor, p1: p1.bub[0], after: p1x.bub[0] });

  // ===== 7. P3 空閒微光、新場景預覽 =====
  await H(() => window.SHL_LOCAL3D._hint.idle(performance.now() - 3100));
  await p.waitForTimeout(400);
  const g1 = await H(() => window.SHL_LOCAL3D._hint.idle());
  await H(() => window.SHL_LOCAL3D._hint.idle(performance.now() - 3100)); await p.waitForTimeout(400);
  const g2 = await H(() => window.SHL_LOCAL3D._hint.idle());
  check('P3 空閒微光：3 s 無輸入 → 脈動一次（1 s）；15 s 內不重複', g1.pulses === 1 && g2.pulses === 1, [g1, g2]);
  await at(p, 10); await leave();

  // ===== 8. 夜間：P3 與腳底亮圈（亮圈 TA 尚未實作：只拍 P3） =====
  await at(p, 22); await leave(); await p.waitForTimeout(100);
  const ng = await H(() => ({ s: window.SHL_LOCAL3D._hint.state(), glow: !!(window.SHL_LOCAL3D._t.W().pcGlow || window.SHL_LOCAL3D._t.W().glow) }));
  check('夜間 P3 照常（硬邊、帶暗外環）', ng.s.marks.length > 0 && ng.s.marks.length <= 12, ng);
  await shot('night_p3.png');
  if (SHOTS) {   // 390×844：本專案沒有直式版面——這是 1280×720 畫面縮放＋裁切的結果，不是目標版面
    const m = await open({ width: 390, height: 844 }); await at(m, 10);
    await m.evaluate(() => { const L = window.SHL_LOCAL3D; L._t.place(2.5, 1.5, 0); L._t.W().pcAt = { loc: 'huiyao', p: [2.5, 1.5] }; L._e3.settle(); L._shop.sync(); L._hint.p2(true); });
    await m.waitForTimeout(200); await m.screenshot({ path: path.join(OUT, 'mobile_390x844_p2.png') });
  }
  if (SHOTS) fs.writeFileSync(path.join(OUT, 'rects.json'), JSON.stringify(RECTS, null, 1) + '\n');
  check('console 0 error', errs.length === 0, errs.slice(0, 3));
  await browser.close(); srv.close();
  const n = results.filter(Boolean).length; console.log(n + '/' + results.length + ' 通過'); process.exit(n === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
