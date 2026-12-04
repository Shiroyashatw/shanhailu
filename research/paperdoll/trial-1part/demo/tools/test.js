#!/usr/bin/env node
// Pixel tests for the paperdoll demo (headless Chromium via playwright).
// Usage: node tools/test.js [--githack <full sha>]
// Serves research/paperdoll/trial-1part/ on localhost so the reference PNGs in ../assets load same-origin.
// Reference values are computed here independently from frames/{body,top}_{D}.png; nothing is relaxed.
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");

const DEMO = path.resolve(__dirname, "..");
const ROOT = path.resolve(DEMO, "..");                // trial-1part/
const EV = path.join(DEMO, "evidence");
const sha = (process.argv.indexOf("--githack") > 0) ? process.argv[process.argv.indexOf("--githack") + 1] : null;
const out = [];
const log = s => { out.push(s); console.log(s); };
let failures = 0;
const check = (name, ok, detail) => { if (!ok) failures++; log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };

function serve() {
  const types = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".json": "application/json" };
  const srv = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(p)] || "application/octet-stream" });
    fs.createReadStream(p).pipe(res);
  });
  return new Promise(r => srv.listen(0, "127.0.0.1", () => r(srv)));
}

// Runs in the page: load reference PNGs (same-origin) and compute everything there.
async function pageSuite() {
  const pd = window.paperdoll, spec = pd.spec, DIRS = spec.directions;
  const W = spec.cell.w, H = spec.cell.h, PAL = spec.tint_formula.sample_palette, COLORS = Object.keys(PAL);
  const load = src => new Promise((ok, err) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => err(src); i.src = src; });
  async function rgba(src) {
    const im = await load(src), c = document.createElement("canvas");
    c.width = im.width; c.height = im.height;
    const x = c.getContext("2d"); x.drawImage(im, 0, 0);
    return { w: im.width, h: im.height, px: x.getImageData(0, 0, im.width, im.height).data };
  }
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  // Independent re-implementation of the spec formula (not the demo's tintPixel).
  const tint = (g, c) => g === 13 ? [13, 12, 10] : c.map(v => Math.min(255, Math.round(v * g / 127)));
  const ref = {};
  for (const d of DIRS) ref[d] = { body: await rgba(`../assets/frames/body_${d}.png`), top: await rgba(`../assets/frames/top_${d}.png`) };
  const sheetTop = await rgba("../assets/top_gray_4dir.png"), sheetBody = await rgba("../assets/body_4dir.png");
  const R = { a: [], b: [], sheet: [] };

  // frames/*.png must equal the sheet columns S=0 W=1 E=2 N=3.
  for (const [i, d] of DIRS.entries()) for (const [nm, sh] of [["body", sheetBody], ["top", sheetTop]]) {
    let diff = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 4; k++)
      if (sh.px[(y * sh.w + i * W + x) * 4 + k] !== ref[d][nm].px[(y * W + x) * 4 + k]) diff++;
    R.sheet.push({ d, nm, col: i, diff });
  }

  function expected(d, color, wear) {
    const { body, top } = ref[d], c = hex(PAL[color]), px = new Uint8ClampedArray(W * H * 4);
    for (let i = 0; i < W * H; i++) {
      if (wear && top.px[i * 4 + 3] === 255) { const t = tint(top.px[i * 4], c); px.set([...t, 255], i * 4); }
      else if (body.px[i * 4 + 3] === 255) px.set([body.px[i * 4], body.px[i * 4 + 1], body.px[i * 4 + 2], 255], i * 4);
    }
    return px;
  }
  const rows = px => { let t = H, b = -1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3]) { t = Math.min(t, y); b = Math.max(b, y); } return [t, b]; };

  const demoGrid = {};
  for (const d of DIRS) {
    // (a) body only: identical to body frame, top row 5, sole row 52.
    const nude = pd.composite(d, COLORS[0], false).px, eNude = expected(d, COLORS[0], false);
    let nd = 0; for (let i = 0; i < nude.length; i++) if (nude[i] !== eNude[i]) nd++;
    const [tr, sr] = rows(nude);
    for (const color of COLORS) {
      const got = pd.composite(d, color, true).px, exp = expected(d, color, true), top = ref[d].top.px;
      demoGrid[d + color] = Array.from(got);
      // (a) alignment: best shift of demo vs expected must be (0,0); top-opaque mask = composite pixels that are top-coloured.
      let best = null;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        let diff = 0;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const sx = x - dx, sy = y - dy, i = (y * W + x) * 4, j = (sy * W + sx) * 4, inb = sx >= 0 && sy >= 0 && sx < W && sy < H;
          for (let k = 0; k < 4; k++) if (got[i + k] !== (inb ? exp[j + k] : 0)) { diff++; break; }
        }
        if (!best || diff < best.diff) best = { dx, dy, diff };
      }
      let maskDiff = 0, topCount = 0;
      const tintSet = new Set([55, 90, 127, 168].map(g => tint(g, hex(PAL[color])).join()));
      for (let i = 0; i < W * H; i++) {
        const isTop = top[i * 4 + 3] === 255; if (isTop) topCount++;
        // a top-opaque pixel must show tint/outline colour at the same xy (tint colours never appear in body palette here)
        const gotC = [got[i * 4], got[i * 4 + 1], got[i * 4 + 2]].join();
        const want = isTop ? tint(top[i * 4], hex(PAL[color])).join() : null;
        if (isTop ? gotC !== want : (tintSet.has(gotC) && got[i * 4 + 3])) maskDiff++;
      }
      const [tr2, sr2] = rows(got);
      R.a.push({ d, color, bestShift: [best.dx, best.dy], diffAtBest: best.diff, maskDiff, topCount, nudeDiff: nd, nudeTop: tr, nudeSole: sr, top: tr2, sole: sr2 });
      // (b) tint per pixel on every top-opaque pixel; outline pixels must be #0d0c0a.
      let tintDiff = 0, outline = 0, outlineBad = 0, grays = {};
      for (let i = 0; i < W * H; i++) if (top[i * 4 + 3] === 255) {
        const g = top[i * 4]; grays[g] = (grays[g] || 0) + 1;
        const t = tint(g, hex(PAL[color]));
        if (got[i * 4] !== t[0] || got[i * 4 + 1] !== t[1] || got[i * 4 + 2] !== t[2] || got[i * 4 + 3] !== 255) tintDiff++;
        if (g === 13) { outline++; if (got[i * 4] !== 13 || got[i * 4 + 1] !== 12 || got[i * 4 + 2] !== 10) outlineBad++; }
      }
      R.b.push({ d, color, hex: PAL[color], tintDiff, outline, outlineBad, grays });
    }
  }
  // allowed palette for (c): body colours + tinted colours + outline
  const allowed = new Set();
  for (const d of DIRS) for (let i = 0; i < W * H; i++) if (ref[d].body.px[i * 4 + 3]) allowed.add([0, 1, 2].map(k => ref[d].body.px[i * 4 + k]).join());
  for (const color of COLORS) for (const g of [13, 55, 90, 127, 168]) allowed.add(tint(g, hex(PAL[color])).join());
  return { R, demoGrid, allowed: [...allowed], DIRS, COLORS, W, H };
}

// Build a 160x168 grid image (rows = colours, cols = dirs) and compare with a preview PNG in page.
async function compareAndOverlay(page, demoGrid, previewName, bg) {
  return page.evaluate(async ({ demoGrid, previewName, bg }) => {
    const spec = window.paperdoll.spec, DIRS = spec.directions, COLORS = Object.keys(spec.tint_formula.sample_palette);
    const W = spec.cell.w, H = spec.cell.h, GW = W * 4, GH = H * 3;
    const im = await new Promise((ok, err) => { const i = new Image(); i.onload = () => ok(i); i.onerror = err; i.src = "../assets/" + previewName; });
    const pc = document.createElement("canvas"); pc.width = GW; pc.height = GH;
    const px = pc.getContext("2d"); px.drawImage(im, 0, 0);
    const prev = px.getImageData(0, 0, GW, GH).data;
    const demo = new Uint8ClampedArray(GW * GH * 4);
    COLORS.forEach((c, r) => DIRS.forEach((d, col) => {
      const g = demoGrid[d + c];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const s = (y * W + x) * 4, t = ((r * H + y) * GW + col * W + x) * 4;
        if (g[s + 3]) demo.set(g.slice(s, s + 4), t); else if (bg) demo.set([...bg, 255], t);
      }
    }));
    const diffs = [];
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const i = (y * GW + x) * 4;
      if (prev[i] !== demo[i] || prev[i + 1] !== demo[i + 1] || prev[i + 2] !== demo[i + 2] || prev[i + 3] !== demo[i + 3])
        diffs.push({ x, y, cell: `${COLORS[Math.floor(y / H)]}/${DIRS[Math.floor(x / W)]}`, cx: x % W, cy: y % H,
          preview: Array.from(prev.slice(i, i + 4)), demo: Array.from(demo.slice(i, i + 4)) });
    }
    // overlay: [preview | demo | diff] at x4, cell grid lines; diff panel = preview dimmed, differing pixels in magenta.
    const S = 4, oc = document.createElement("canvas"); oc.width = GW * 3 * S + 2 * S * 2; oc.height = GH * S;
    const o = oc.getContext("2d"); o.imageSmoothingEnabled = false;
    o.fillStyle = "#808080"; o.fillRect(0, 0, oc.width, oc.height);
    const panel = (data, ox) => { const c = document.createElement("canvas"); c.width = GW; c.height = GH; c.getContext("2d").putImageData(new ImageData(data, GW, GH), 0, 0); o.drawImage(c, ox, 0, GW * S, GH * S); };
    const dim = new Uint8ClampedArray(prev.length);
    for (let i = 0; i < prev.length; i += 4) dim.set(prev[i + 3] ? [prev[i] >> 2, prev[i + 1] >> 2, prev[i + 2] >> 2, 255] : [24, 24, 24, 255], i);
    for (const d of diffs) dim.set([255, 0, 255, 255], (d.y * GW + d.x) * 4);
    const xs = [0, GW * S + 2 * S, 2 * (GW * S + 2 * S)];
    panel(prev, xs[0]); panel(demo, xs[1]); panel(dim, xs[2]);
    o.strokeStyle = "rgba(255,255,0,.5)"; o.lineWidth = 1;
    for (const ox of xs) { for (let c = 0; c <= 4; c++) { o.beginPath(); o.moveTo(ox + c * W * S + .5, 0); o.lineTo(ox + c * W * S + .5, GH * S); o.stroke(); }
      for (let r = 0; r <= 3; r++) { o.beginPath(); o.moveTo(ox, r * H * S + .5); o.lineTo(ox + GW * S, r * H * S + .5); o.stroke(); } }
    const gridC = document.createElement("canvas"); gridC.width = GW; gridC.height = GH; gridC.getContext("2d").putImageData(new ImageData(demo, GW, GH), 0, 0);
    return { diffs, overlay: oc.toDataURL("image/png"), grid: gridC.toDataURL("image/png") };
  }, { demoGrid, previewName, bg });
}

// Decode a PNG buffer to RGBA in-page (data URI never taints).
async function decodePng(page, buf) {
  return page.evaluate(async b64 => {
    const i = new Image(); await new Promise(r => { i.onload = r; i.src = "data:image/png;base64," + b64; });
    const c = document.createElement("canvas"); c.width = i.width; c.height = i.height;
    const x = c.getContext("2d"); x.drawImage(i, 0, 0);
    return { w: i.width, h: i.height, px: Array.from(x.getImageData(0, 0, i.width, i.height).data) };
  }, buf.toString("base64"));
}

// (c) the x8 stage screenshot: every 8x8 block uniform, equals composite (bg #3c4248 where transparent), no colour outside palettes.
async function checkStage(page, composite, allowed, scale, label) {
  const shot = await decodePng(page, await page.locator("#stage").screenshot());
  const W = 40, H = 56, bg = [60, 66, 72];
  let mismatch = 0, foreign = 0; const foreignSet = new Set();
  const okSet = new Set(allowed);
  for (let y = 0; y < shot.h; y++) for (let x = 0; x < shot.w; x++) {
    const i = (y * shot.w + x) * 4, s = (Math.floor(y / scale) * W + Math.floor(x / scale)) * 4;
    const want = composite[s + 3] ? composite.slice(s, s + 3) : bg;
    const got = shot.px.slice(i, i + 3);
    if (got[0] !== want[0] || got[1] !== want[1] || got[2] !== want[2]) mismatch++;
    const key = got.join();
    if (key !== bg.join() && !okSet.has(key)) { foreign++; foreignSet.add(key); }
  }
  const sizeOk = shot.w === W * scale && shot.h === H * scale;
  return { label, size: `${shot.w}x${shot.h}`, sizeOk, mismatch, foreign, foreignColours: [...foreignSet].slice(0, 10) };
}

(async () => {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 900, height: 560 }, deviceScaleFactor: 1 });
  const errors = []; page.on("pageerror", e => errors.push(String(e))); page.on("console", m => m.type() === "error" && errors.push(m.text()));
  await page.goto(`${base}/demo/index.html`);
  await page.waitForFunction(() => window.paperdoll);

  log(`Paperdoll trial-1part demo — pixel tests`);
  log(`spec: research/paperdoll/trial-1part/assets/layer-spec.json ${await page.evaluate(() => paperdoll.spec.version)} @ 190fac4529b6e3790af71d8d215d0b8863a93af4`);
  log(`runner: node ${process.version}, playwright chromium ${browser.version()} (headless), local http server, deviceScaleFactor 1`);
  log(`date: ${new Date().toISOString()}`);
  log("");
  const { R, demoGrid, allowed } = await page.evaluate(pageSuite);

  log("== sheet/frame consistency (frames/*_{D}.png == sheet column S=0 W=1 E=2 N=3) ==");
  for (const s of R.sheet) check(`${s.nm} ${s.d} col${s.col}`, s.diff === 0, `channel diffs ${s.diff}`);
  log("");
  log("== (a) alignment: same origin for all directions, anchor [20,52] ==");
  for (const a of R.a) check(`${a.color}/${a.d}`, a.bestShift[0] === 0 && a.bestShift[1] === 0 && a.diffAtBest === 0 && a.maskDiff === 0 && a.sole === 52 && a.top === 5 && a.nudeDiff === 0 && a.nudeSole === 52 && a.nudeTop === 5,
    `best shift (${a.bestShift}) px diff ${a.diffAtBest}; top-opaque pixels ${a.topCount}, mask mismatches ${a.maskDiff}; dressed rows ${a.top}..${a.sole}; body-only vs body frame diff ${a.nudeDiff}, rows ${a.nudeTop}..${a.nudeSole}`);
  log("");
  log("== (b) tint: out = min(255, round(C*g/127)) per channel, g!=13; g==13 -> #0d0c0a ==");
  for (const b of R.b) check(`${b.color} ${b.hex} / ${b.d}`, b.tintDiff === 0 && b.outlineBad === 0,
    `top pixels ${Object.values(b.grays).reduce((s, v) => s + v, 0)} (greys ${JSON.stringify(b.grays)}), formula mismatches ${b.tintDiff}, outline ${b.outline} px, outline != #0d0c0a: ${b.outlineBad}`);
  log("");

  // (c) + screenshots
  log("== (c) nearest-neighbour x8: stage screenshot vs composite, no in-between colours (background #3c4248 ignored) ==");
  const COLORS = ["brown", "spirit_blue", "vermilion"], DIRS = ["S", "W", "E", "N"];
  for (const color of COLORS) for (const d of DIRS) {
    await page.evaluate(s => paperdoll.set(s), { dir: d, color, wearTop: true, scale: 8 });
    const r = await checkStage(page, demoGrid[d + color], allowed, 8, `${color}/${d}`);
    check(`${r.label} ${r.size}`, r.sizeOk && r.mismatch === 0 && r.foreign === 0, `pixels != composite ${r.mismatch}, colours outside palettes ${r.foreign}${r.foreign ? " " + r.foreignColours.join(" | ") : ""}`);
    await page.locator("#stage").screenshot({ path: path.join(EV, `shot_${d}_${color}.png`) });
  }
  await page.evaluate(() => paperdoll.set({ dir: "S", color: "brown", wearTop: false, scale: 8 }));
  const nude = await page.evaluate(() => Array.from(paperdoll.composite("S", "brown", false).px));
  const rn = await checkStage(page, nude, allowed, 8, "no-top/S");
  check(`${rn.label} ${rn.size}`, rn.sizeOk && rn.mismatch === 0 && rn.foreign === 0, `pixels != composite ${rn.mismatch}, colours outside palettes ${rn.foreign}`);
  await page.locator("#stage").screenshot({ path: path.join(EV, `shot_S_no-top.png`) });
  await page.evaluate(() => paperdoll.set({ dir: "W", color: "spirit_blue", wearTop: true, scale: 8 }));
  await page.screenshot({ path: path.join(EV, "page_full.png"), fullPage: true });
  log("");

  // (d) comparison with the reference composites
  log("== (d) demo 3 colours x 4 dirs (160x168 grid, same cell grid) vs reference previews ==");
  const cmpA = await compareAndOverlay(page, demoGrid, "composite_preview_alpha.png", null);
  check("vs composite_preview_alpha.png (RGBA, all 160x168 px incl. transparent)", cmpA.diffs.length === 0, `differing pixels ${cmpA.diffs.length}`);
  const cmpP = await compareAndOverlay(page, demoGrid, "composite_preview.png", [60, 66, 72]);
  check("vs composite_preview.png (demo drawn over backdrop #3c4248, all 160x168 px)", cmpP.diffs.length === 0, `differing pixels ${cmpP.diffs.length}`);
  for (const [n, c] of [["alpha", cmpA], ["preview", cmpP]]) for (const d of c.diffs.slice(0, 50))
    log(`  diff[${n}] (${d.x},${d.y}) cell ${d.cell} (${d.cx},${d.cy}) preview rgba(${d.preview}) demo rgba(${d.demo})`);
  const save = (f, u) => fs.writeFileSync(path.join(EV, f), Buffer.from(u.split(",")[1], "base64"));
  save("overlay_vs_composite_preview_alpha.png", cmpA.overlay);
  save("overlay_vs_composite_preview.png", cmpP.overlay);
  save("demo_composite_alpha.png", cmpA.grid);
  save("demo_composite_on_backdrop.png", cmpP.grid);
  log("");
  check("no page errors (local)", errors.length === 0, errors.join(" | "));

  // githack preview
  if (sha) {
    log("");
    const url = `https://raw.githack.com/Shiroyashatw/shanhailu/${sha}/research/paperdoll/trial-1part/demo/index.html`;
    log(`== githack preview: ${url} ==`);
    const gp = await browser.newPage({ viewport: { width: 900, height: 560 }, deviceScaleFactor: 1 });
    const gerr = []; gp.on("pageerror", e => gerr.push(String(e)));
    const resp = await gp.goto(url, { waitUntil: "load", timeout: 60000 });
    log(`  first response: HTTP ${resp && resp.status()} ${resp && resp.headers()["content-type"]}, title "${await gp.title()}"`);
    let interstitial = false;
    for (let i = 0; i < 3 && !(await gp.evaluate(() => !!window.paperdoll)); i++) {
      const link = gp.getByText(/Open the page/i).first();
      if (await link.count()) { interstitial = true; log(`  interstitial detected ("${(await gp.locator("body").innerText()).slice(0, 80).replace(/\s+/g, " ")}"), clicking "Open the page"`);
        await Promise.all([gp.waitForLoadState("load").catch(() => {}), link.click()]); await gp.waitForTimeout(1500); }
      else await gp.waitForTimeout(2000);
    }
    log(`  interstitial seen: ${interstitial}; final url ${gp.url()}`);
    const ready = await gp.evaluate(() => !!window.paperdoll).catch(() => false);
    check("githack: demo loaded (window.paperdoll present)", ready);
    if (ready) {
      const g = await gp.evaluate(() => {
        const D = paperdoll.spec.directions, C = Object.keys(paperdoll.spec.tint_formula.sample_palette), r = {};
        for (const d of D) for (const c of C) r[d + c] = Array.from(paperdoll.composite(d, c, true).px);
        const st = document.getElementById("stage"); let ok = true, err = "";
        try { st.getContext("2d").getImageData(0, 0, 1, 1); } catch (e) { ok = false; err = String(e); }
        return { r, ok, err };
      });
      let diff = 0; for (const k of Object.keys(demoGrid)) for (let i = 0; i < demoGrid[k].length; i++) if (demoGrid[k][i] !== g.r[k][i]) diff++;
      check("githack: stage canvas getImageData works (not tainted)", g.ok, g.err);
      check("githack: 12 composites identical to local (verified) composites", diff === 0, `channel diffs ${diff}`);
      for (const [d, color] of [["S", "brown"], ["E", "vermilion"]]) {
        await gp.evaluate(s => paperdoll.set(s), { dir: d, color, wearTop: true, scale: 8 });
        const r = await checkStage(gp, demoGrid[d + color], allowed, 8, `githack ${color}/${d}`);
        check(`${r.label} ${r.size} stage screenshot`, r.sizeOk && r.mismatch === 0 && r.foreign === 0, `pixels != composite ${r.mismatch}, foreign colours ${r.foreign}`);
      }
      await gp.screenshot({ path: path.join(EV, "githack_page.png"), fullPage: true });
      check("githack: no page errors", gerr.length === 0, gerr.join(" | "));
    }
  }

  log("");
  log(`RESULT: ${failures === 0 ? "ALL PASS" : failures + " FAILED"}`);
  fs.writeFileSync(path.join(EV, "tests.txt"), out.join("\n") + "\n");
  await browser.close(); srv.close();
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
