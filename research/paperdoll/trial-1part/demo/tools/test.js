#!/usr/bin/env node
// Pixel tests for the paperdoll v2 demo (headless Chromium via playwright).
// Usage: node tools/test.js [--githack <full sha>]
// Serves research/paperdoll/trial-1part/ on localhost so the reference PNGs in ../assets-v2 load same-origin.
// Reference values are computed here independently from assets-v2/frames/*.png + layer-spec.json (fetched from
// the file, not the demo's embedded copy) and the spec formula; nothing is relaxed.
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");

const DEMO = path.resolve(__dirname, "..");
const ROOT = path.resolve(DEMO, "..");                // trial-1part/
const EV = path.join(DEMO, "evidence");
const SPEC_REF = "research/paperdoll/trial-1part/assets-v2/layer-spec.json trial-1part-v2 @ ce2f4fe345ce3b43f59577debd0ff7a0f3a37884";
const ai = process.argv.indexOf("--githack"), sha = ai > 0 ? process.argv[ai + 1] : null;
const out = [];
const log = s => { out.push(s); console.log(s); };
let failures = 0, passes = 0;
const check = (name, ok, detail) => { ok ? passes++ : failures++; log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };
const BG = [60, 66, 72];                              // #3c4248 stage / preview backdrop

function serve() {
  const types = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".json": "application/json", ".txt": "text/plain" };
  const srv = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(p)] || "application/octet-stream" });
    fs.createReadStream(p).pipe(res);
  });
  return new Promise(r => srv.listen(0, "127.0.0.1", () => r(srv)));
}

// All combos: 2 faces x 2 hairs x 4 hair colours x (top off + 3 top colours) x 4 dirs = 256.
function combos(spec) {
  const r = [];
  for (const face of ["A", "B"]) for (const hair of ["A", "B"]) for (const hairColor of Object.keys(spec.sample_tints.hair))
    for (const top of [null, ...Object.keys(spec.sample_tints.top)]) for (const dir of spec.directions)
      r.push({ dir, face, hair, hairColor, topColor: top || "brown", wearTop: !!top });
  return r;
}
const key = c => `${c.dir}/face${c.face}/hair${c.hair}/${c.hairColor}/${c.wearTop ? "top-" + c.topColor : "no-top"}`;

// ---- runs in the page ----
async function pageSuite(combosList) {
  const pd = window.paperdoll;
  const spec = await (await fetch("../assets-v2/layer-spec.json")).json();
  const DIRS = spec.directions, W = spec.cell.w, H = spec.cell.h;
  const load = src => new Promise((ok, err) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => err(src); i.src = src; });
  async function rgba(src) {
    const im = await load(src), c = document.createElement("canvas");
    c.width = im.width; c.height = im.height;
    const x = c.getContext("2d"); x.drawImage(im, 0, 0);
    return { w: im.width, h: im.height, px: x.getImageData(0, 0, im.width, im.height).data };
  }
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const tint = (g, c) => g === 13 ? [13, 12, 10] : c.map(v => Math.min(255, Math.round(v * g / 127)));   // independent re-implementation
  const NAMES = ["body", "faceA", "faceB", "hairA_front", "hairB_front", "hairA_back", "hairB_back", "top"];
  const fr = {}, sheet = {};
  for (const n of NAMES) { fr[n] = {}; for (const d of DIRS) fr[n][d] = await rgba(`../assets-v2/frames/${n}_${d}.png`); sheet[n] = await rgba(`../assets-v2/${n}_4dir.png`); }
  const src = (slot, c) => ({ body: "body", face: "face" + c.face, hair_front: `hair${c.hair}_front`, hair_back: `hair${c.hair}_back`, top: "top" })[slot];
  const tintOf = slot => ({ hair_front: "hair", hair_back: "hair", top: "top" })[slot] || null;
  const R = { specSame: JSON.stringify(spec) === JSON.stringify(pd.spec), sheet: [], mirrorSrc: [], combos: [], mirror: [], order: [] };

  // frames/*.png must equal the sheet columns S=0 W=1 E=2 N=3; and each source layer W = mirror(E).
  for (const n of NAMES) {
    let diff = 0;
    DIRS.forEach((d, i) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 4; k++)
      if (sheet[n].px[(y * sheet[n].w + i * W + x) * 4 + k] !== fr[n][d].px[(y * W + x) * 4 + k]) diff++; });
    let md = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const xe = 40 - x;
      for (let k = 0; k < 4; k++) if (fr[n].W.px[(y * W + x) * 4 + k] !== (xe < W ? fr[n].E.px[(y * W + xe) * 4 + k] : 0)) md++; }
    let opaque = 0; for (const d of DIRS) for (let i = 3; i < W * H * 4; i += 4) if (fr[n][d].px[i]) opaque++;
    R.sheet.push({ n, diff, opaque }); R.mirrorSrc.push({ n, diff: md });
  }

  function expected(c) {
    const px = new Uint8ClampedArray(W * H * 4), owner = new Array(W * H).fill(null), order = [];
    const col = { hair: hex(spec.sample_tints.hair[c.hairColor]), top: hex(spec.sample_tints.top[c.topColor]) };
    for (const slot of spec.z_order_bottom_to_top[c.dir]) {
      if (slot === "top" && !c.wearTop) continue;
      order.push(slot);
      const s = fr[src(slot, c)][c.dir].px, t = tintOf(slot);
      for (let i = 0; i < W * H; i++) if (s[i * 4 + 3] === 255) {
        px.set([...(t ? tint(s[i * 4], col[t]) : [s[i * 4], s[i * 4 + 1], s[i * 4 + 2]]), 255], i * 4); owner[i] = slot;
      }
    }
    return { px, owner, order };
  }
  const rows = px => { let t = H, b = -1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3]) { t = Math.min(t, y); b = Math.max(b, y); } return [t, b]; };
  const grid = {};
  const allowed = new Set([BG_KEY()]);
  function BG_KEY() { return "60,66,72"; }

  for (const c of combosList) {
    const got = pd.composite(c), exp = expected(c), k = `${c.dir}/face${c.face}/hair${c.hair}/${c.hairColor}/${c.wearTop ? "top-" + c.topColor : "no-top"}`;
    grid[k] = Array.from(got.px);
    for (let i = 0; i < W * H; i++) if (got.px[i * 4 + 3]) allowed.add([got.px[i * 4], got.px[i * 4 + 1], got.px[i * 4 + 2]].join());
    // (a) full composite vs independent expectation; best integer shift in [-3,3]^2 must be (0,0).
    let full = 0; for (let i = 0; i < got.px.length; i++) if (got.px[i] !== exp.px[i]) full++;
    let best = null;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      let diff = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const sx = x - dx, sy = y - dy, i = (y * W + x) * 4, j = (sy * W + sx) * 4, inb = sx >= 0 && sy >= 0 && sx < W && sy < H;
        for (let q = 0; q < 4; q++) if (got.px[i + q] !== (inb ? exp.px[j + q] : 0)) { diff++; break; }
      }
      if (!best || diff < best.diff) best = { dx, dy, diff };
    }
    // (a) each layer drawn alone: opaque positions identical to its source frame.
    let layerMask = 0, layerPx = 0;
    for (const slot of exp.order) {
      const one = pd.composite({ ...c, only: slot }).px, s = fr[src(slot, c)][c.dir].px;
      for (let i = 0; i < W * H; i++) { if ((one[i * 4 + 3] === 255) !== (s[i * 4 + 3] === 255)) layerMask++; if (one[i * 4 + 3] !== 0 && one[i * 4 + 3] !== 255) layerMask++; }
      if (!tintOf(slot)) for (let i = 0; i < W * H * 4; i++) if (s[i - i % 4 + 3] && one[i] !== s[i]) layerPx++;
    }
    // owner map: demo vs expected
    let ownerDiff = 0, alphaBad = 0;
    for (let i = 0; i < W * H; i++) { const o = got.owner[i] < 0 ? null : got.order[got.owner[i]]; if (o !== exp.owner[i]) ownerDiff++; const a = got.px[i * 4 + 3]; if (a !== 0 && a !== 255) alphaBad++; }
    // (b) tint on every visible pixel of tinted layers; untinted layers equal source.
    const col = { hair: hex(spec.sample_tints.hair[c.hairColor]), top: hex(spec.sample_tints.top[c.topColor]) };
    const t = { hair_front: [0, 0, 0, 0], hair_back: [0, 0, 0, 0], top: [0, 0, 0, 0], body: [0, 0], face: [0, 0] }; // [px, mismatch, outline, outlineBad]
    for (let i = 0; i < W * H; i++) {
      const slot = exp.owner[i]; if (!slot) continue;
      const s = fr[src(slot, c)][c.dir].px, g = [got.px[i * 4], got.px[i * 4 + 1], got.px[i * 4 + 2]];
      const want = tintOf(slot) ? tint(s[i * 4], col[tintOf(slot)]) : [s[i * 4], s[i * 4 + 1], s[i * 4 + 2]];
      t[slot][0]++; if (g.join() !== want.join()) t[slot][1]++;
      if (tintOf(slot) && s[i * 4] === 13) { t[slot][2]++; if (g.join() !== "13,12,10") t[slot][3]++; }
    }
    // (c) face drawn alone must be empty in N; demo paint order == spec z-order (top skipped when off).
    const faceOnly = pd.composite({ ...c, only: "face" }).px; let faceOpaque = 0; for (let i = 3; i < faceOnly.length; i += 4) if (faceOnly[i]) faceOpaque++;
    const faceVisible = exp.owner.filter(o => o === "face").length, demoFaceOwned = Array.from(got.owner).filter(o => o >= 0 && got.order[o] === "face").length;
    const [tr, sr] = rows(got.px), [btr, bsr] = rows(pd.composite({ ...c, only: "body" }).px);
    let ttr = null, tsr = null;   // top alone: first row with a fill (non-outline) pixel, last opaque row
    if (c.wearTop) { const tp = pd.composite({ ...c, only: "top" }).px; tsr = rows(tp)[1];
      for (let i = 0; i < W * H && ttr === null; i++) if (tp[i * 4 + 3] && [tp[i * 4], tp[i * 4 + 1], tp[i * 4 + 2]].join() !== "13,12,10") ttr = Math.floor(i / W); }
    R.combos.push({ k, dir: c.dir, wearTop: c.wearTop, topRows: [ttr, tsr], full, best, layerMask, layerPx, ownerDiff, alphaBad, t, faceOpaque, faceVisible, demoFaceOwned,
      order: got.order, expOrder: exp.order, top: tr, sole: sr, bodyTop: btr, bodySole: bsr });
  }
  // (d) W == mirror(E) for every non-direction combo, x_W = 40 - x_E.
  for (const c of combosList.filter(c => c.dir === "E")) {
    const e = pd.composite(c).px, w = pd.composite({ ...c, dir: "W" }).px;
    let d = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const xe = 40 - x;
      for (let q = 0; q < 4; q++) if (w[(y * W + x) * 4 + q] !== (xe < W ? e[(y * W + xe) * 4 + q] : 0)) d++; }
    R.mirror.push({ k: `face${c.face}/hair${c.hair}/${c.hairColor}/${c.wearTop ? "top-" + c.topColor : "no-top"}`, d });
  }
  return { R, grid, allowed: [...allowed], specZ: spec.z_order_bottom_to_top };
}

// Build the legend grid (320x224) from the demo's composites and compare with a reference PNG; make an overlay.
async function compareRef(page, cells, refName, opts) {
  return page.evaluate(async ({ cells, refName, opts }) => {
    const { scale, bg, panelScale } = opts, W = 40, H = 56, GW = 8 * W * scale, GH = 4 * H * scale;
    const im = await new Promise((ok, err) => { const i = new Image(); i.onload = () => ok(i); i.onerror = err; i.src = "../assets-v2/" + refName; });
    const pc = document.createElement("canvas"); pc.width = im.width; pc.height = im.height;
    const pctx = pc.getContext("2d"); pctx.drawImage(im, 0, 0);
    const prev = pctx.getImageData(0, 0, im.width, im.height).data;
    const demo = new Uint8ClampedArray(GW * GH * 4);
    for (const { col, row, px } of cells) for (let y = 0; y < H * scale; y++) for (let x = 0; x < W * scale; x++) {
      const s = (Math.floor(y / scale) * W + Math.floor(x / scale)) * 4, t = ((row * H * scale + y) * GW + col * W * scale + x) * 4;
      if (px[s + 3]) demo.set(px.slice(s, s + 4), t); else if (bg) demo.set([...bg, 255], t);
    }
    const sizeOk = im.width === GW && im.height === GH;
    const diffs = [];
    if (sizeOk) for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const i = (y * GW + x) * 4;
      if (prev[i] !== demo[i] || prev[i + 1] !== demo[i + 1] || prev[i + 2] !== demo[i + 2] || prev[i + 3] !== demo[i + 3])
        diffs.push({ x, y, col: Math.floor(x / (W * scale)), row: Math.floor(y / (H * scale)), preview: Array.from(prev.slice(i, i + 4)), demo: Array.from(demo.slice(i, i + 4)) });
    }
    // overlay: [reference | demo | diff] with the 40x56 cell grid; diff panel = reference dimmed, differing pixels magenta.
    const S = panelScale, gap = 8, oc = document.createElement("canvas"); oc.width = GW * 3 * S + 2 * gap; oc.height = GH * S;
    const o = oc.getContext("2d"); o.imageSmoothingEnabled = false;
    o.fillStyle = "#808080"; o.fillRect(0, 0, oc.width, oc.height);
    const panel = (data, ox) => { const c = document.createElement("canvas"); c.width = GW; c.height = GH; c.getContext("2d").putImageData(new ImageData(data, GW, GH), 0, 0); o.drawImage(c, ox, 0, GW * S, GH * S); };
    const dim = new Uint8ClampedArray(GW * GH * 4);
    for (let i = 0; i < dim.length; i += 4) dim.set(prev[i + 3] ? [prev[i] >> 2, prev[i + 1] >> 2, prev[i + 2] >> 2, 255] : [24, 24, 24, 255], i);
    for (const d of diffs) dim.set([255, 0, 255, 255], (d.y * GW + d.x) * 4);
    const xs = [0, GW * S + gap, 2 * (GW * S + gap)];
    if (sizeOk) { panel(new Uint8ClampedArray(prev), xs[0]); panel(demo, xs[1]); panel(dim, xs[2]); }
    o.strokeStyle = "rgba(255,255,0,.6)"; o.lineWidth = 1;
    for (const ox of xs) { for (let c = 0; c <= 8; c++) { o.beginPath(); o.moveTo(ox + c * W * scale * S + .5, 0); o.lineTo(ox + c * W * scale * S + .5, GH * S); o.stroke(); }
      for (let r = 0; r <= 4; r++) { o.beginPath(); o.moveTo(ox, r * H * scale * S + .5); o.lineTo(ox + GW * S, r * H * scale * S + .5); o.stroke(); } }
    const gc = document.createElement("canvas"); gc.width = GW; gc.height = GH; gc.getContext("2d").putImageData(new ImageData(demo, GW, GH), 0, 0);
    return { size: `${im.width}x${im.height}`, sizeOk, ndiff: diffs.length, diffs: diffs.slice(0, 50), overlay: oc.toDataURL("image/png"), grid: gc.toDataURL("image/png") };
  }, { cells, refName, opts });
}

async function decodePng(page, buf) {
  return page.evaluate(async b64 => {
    const i = new Image(); await new Promise(r => { i.onload = r; i.src = "data:image/png;base64," + b64; });
    const c = document.createElement("canvas"); c.width = i.width; c.height = i.height;
    const x = c.getContext("2d"); x.drawImage(i, 0, 0);
    return { w: i.width, h: i.height, px: Array.from(x.getImageData(0, 0, i.width, i.height).data) };
  }, buf.toString("base64"));
}

// (e) stage screenshot at integer scale: every pixel equals the composite's pixel (bg where transparent), no in-between colours.
async function checkStage(page, combo, composite, allowed, scale) {
  await page.evaluate(s => paperdoll.set(s), { ...combo, scale });
  const buf = await page.locator("#stage").screenshot();
  const shot = await decodePng(page, buf);
  const W = 40, okSet = new Set(allowed);
  let mismatch = 0, foreign = 0;
  for (let y = 0; y < shot.h; y++) for (let x = 0; x < shot.w; x++) {
    const i = (y * shot.w + x) * 4, s = (Math.floor(y / scale) * W + Math.floor(x / scale)) * 4;
    const want = composite[s + 3] ? composite.slice(s, s + 3) : BG, got = shot.px.slice(i, i + 3);
    if (got[0] !== want[0] || got[1] !== want[1] || got[2] !== want[2]) mismatch++;
    if (!okSet.has(got.join())) foreign++;
  }
  return { buf, size: `${shot.w}x${shot.h}`, sizeOk: shot.w === 40 * scale && shot.h === 56 * scale, mismatch, foreign };
}

async function openGithack(browser, url) {
  const gp = await browser.newPage({ viewport: { width: 1100, height: 620 }, deviceScaleFactor: 1 });
  const gerr = []; gp.on("pageerror", e => gerr.push(String(e)));
  const resp = await gp.goto(url, { waitUntil: "load", timeout: 60000 });
  log(`  first response: HTTP ${resp && resp.status()} ${resp && resp.headers()["content-type"]}, title "${await gp.title()}"`);
  let interstitial = false;
  for (let i = 0; i < 4 && !(await gp.evaluate(() => !!window.paperdoll).catch(() => false)); i++) {
    const link = gp.getByText(/Open the page/i).first();
    if (await link.count()) {
      interstitial = true;
      log(`  interstitial detected ("${(await gp.locator("body").innerText()).slice(0, 80).replace(/\s+/g, " ")}"), clicking "Open the page"`);
      await gp.screenshot({ path: path.join(EV, "githack_interstitial.png") });
      await Promise.all([gp.waitForLoadState("load").catch(() => {}), link.click()]);
      await gp.waitForTimeout(1500);
    } else await gp.waitForTimeout(2000);
  }
  log(`  interstitial seen: ${interstitial}; final url ${gp.url()}`);
  return { gp, gerr };
}

(async () => {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1100, height: 620 }, deviceScaleFactor: 1 });
  const errors = []; page.on("pageerror", e => errors.push(String(e))); page.on("console", m => m.type() === "error" && errors.push(m.text()));
  await page.goto(`${base}/demo/index.html`);
  await page.waitForFunction(() => window.paperdoll);
  const spec = await page.evaluate(() => paperdoll.spec);
  const ALL = combos(spec);

  log(`Paperdoll trial-1part v2 demo — pixel tests`);
  log(`spec: ${SPEC_REF} (embedded version "${spec.version}")`);
  log(`runner: node ${process.version}, playwright chromium ${browser.version()} (headless), local http server, deviceScaleFactor 1`);
  log(`date: ${new Date().toISOString()}`);
  log(`combos: ${ALL.length} = 2 faces x 2 hairs x 4 hair colours x (top off + 3 top colours) x 4 dirs`);
  log("");
  const { R, grid, allowed, specZ } = await page.evaluate(pageSuite, ALL);

  log("== spec / source sanity ==");
  check("embedded spec (assets.js) == ../assets-v2/layer-spec.json", R.specSame);
  for (const s of R.sheet) check(`frames/${s.n}_{S,W,E,N}.png == ${s.n}_4dir.png columns S=0 W=1 E=2 N=3`, s.diff === 0, `channel diffs ${s.diff}, opaque px (4 dirs) ${s.opaque}`);
  for (const s of R.mirrorSrc) check(`source ${s.n}: W frame == mirror(E frame), x_W = 40 - x_E`, s.diff === 0, `channel diffs ${s.diff}`);
  log("");

  const by = f => { const fails = R.combos.filter(c => !f(c)); return fails; };
  const summary = (label, f, detail) => {
    const fails = by(f);
    check(`${label} (${R.combos.length - fails.length}/${R.combos.length} combos)`, fails.length === 0, detail);
    for (const c of fails.slice(0, 20)) log(`    FAIL ${c.k}: ${JSON.stringify({ full: c.full, best: c.best, layerMask: c.layerMask, layerPx: c.layerPx, ownerDiff: c.ownerDiff, rows: [c.top, c.sole], body: [c.bodyTop, c.bodySole], order: c.order, faceOpaque: c.faceOpaque, t: c.t })}`);
  };
  const sum = f => R.combos.reduce((s, c) => s + f(c), 0);

  log("== (a) alignment: same origin for every direction, foot_point [20,52], no re-centring ==");
  summary("composite == independent reference (per-channel diff 0)", c => c.full === 0, `total channel diffs ${sum(c => c.full)}`);
  summary("best integer shift in [-3,3]^2 is (0,0) with 0 px diff", c => c.best.dx === 0 && c.best.dy === 0 && c.best.diff === 0, `non-zero shifts ${by(c => c.best.dx === 0 && c.best.dy === 0).length}`);
  summary("each layer drawn alone: opaque positions == source frame, untinted RGB == source", c => c.layerMask === 0 && c.layerPx === 0, `mask mismatches ${sum(c => c.layerMask)}, untinted rgb mismatches ${sum(c => c.layerPx)}`);
  summary("per-pixel owning layer == reference z-order owner", c => c.ownerDiff === 0, `owner mismatches ${sum(c => c.ownerDiff)}`);
  summary("alpha only 0/255", c => c.alphaBad === 0, `other alpha ${sum(c => c.alphaBad)}`);
  summary("sole (lowest opaque row) == 52; body alone spans rows 5..52", c => c.sole === 52 && c.bodySole === 52 && c.bodyTop === 5,
    `sole rows ${[...new Set(R.combos.map(c => c.sole))]}, body rows ${[...new Set(R.combos.map(c => c.bodyTop + ".." + c.bodySole))]}, composite top rows ${[...new Set(R.combos.map(c => c.top))].sort((a, b) => a - b)}`);
  { const cr = spec.coverage_rules_for_checks, dressed = R.combos.filter(c => c.wearTop);
    summary("top alone: first row with fill (non-outline) px == top_first_fill_row, last opaque row == hem_row[dir] (coverage_rules_for_checks)", c => !c.wearTop || (c.topRows[0] === cr.top_first_fill_row && c.topRows[1] === cr.hem_row[c.dir]),
      spec.directions.map(d => `${d}: rows ${[...new Set(dressed.filter(c => c.dir === d).map(c => c.topRows.join("..")))]} (spec ${cr.top_first_fill_row}..${cr.hem_row[d]})`).join(", ")); }
  for (const d of spec.directions) { const cs = R.combos.filter(c => c.dir === d);
    log(`  ${d}: sole rows {${[...new Set(cs.map(c => c.sole))]}}, composite top rows {${[...new Set(cs.map(c => c.top))].sort((a, b) => a - b)}} (hair may sit above the bald head)`); }
  log("");

  log("== (b) tint: out = min(255, round(C*g/127)) per channel, g!=13; g==13 -> #0d0c0a; body/face untinted ==");
  for (const slot of ["hair_back", "hair_front", "top"]) {
    const px = sum(c => c.t[slot][0]), mm = sum(c => c.t[slot][1]), ol = sum(c => c.t[slot][2]), ob = sum(c => c.t[slot][3]);
    summary(`${slot}: visible pixels match formula, outline #0d0c0a`, c => c.t[slot][1] === 0 && c.t[slot][3] === 0, `visible px ${px}, formula mismatches ${mm}, outline px ${ol}, outline != #0d0c0a ${ob}`);
  }
  for (const slot of ["body", "face"])
    summary(`${slot}: visible pixels == source RGB (not tinted)`, c => c.t[slot][1] === 0, `visible px ${sum(c => c.t[slot][0])}, mismatches ${sum(c => c.t[slot][1])}`);
  log("");

  log("== (c) N has no face; painted order == layer-spec z_order_bottom_to_top ==");
  const N = R.combos.filter(c => c.dir === "N"), nonN = R.combos.filter(c => c.dir !== "N");
  check(`N: face layer drawn alone has 0 opaque px; no pixel owned by face (${N.length} combos)`, N.every(c => c.faceOpaque === 0 && c.demoFaceOwned === 0),
    `face opaque px ${N.reduce((s, c) => s + c.faceOpaque, 0)}, face-owned px ${N.reduce((s, c) => s + c.demoFaceOwned, 0)}; N order excludes face: ${N.every(c => !c.order.includes("face"))}`);
  check(`S/W/E: face visible (${nonN.length} combos)`, nonN.every(c => c.demoFaceOwned > 0 && c.demoFaceOwned === c.faceVisible),
    `face-owned px per combo ${[...new Set(nonN.map(c => c.dir + ":" + c.demoFaceOwned))].join(" ")}`);
  for (const d of spec.directions) {
    const want = specZ[d], cs = R.combos.filter(c => c.dir === d);
    const ok = cs.every(c => JSON.stringify(c.order) === JSON.stringify(c.wearTop === false ? want.filter(s => s !== "top") : want) && JSON.stringify(c.order) === JSON.stringify(c.expOrder));
    check(`${d}: demo paint order == spec ${JSON.stringify(want)} (top skipped when off)`, ok, `orders seen ${[...new Set(cs.map(c => c.order.join("<")))].join(" | ")}`);
  }
  log("");

  log("== (d) W == mirror(E) about column 20 (x_W = 40 - x_E), full composite ==");
  const md = R.mirror.reduce((s, m) => s + m.d, 0);
  check(`W vs mirror(E), ${R.mirror.length} combos (2 faces x 2 hairs x 4 hair colours x 4 top states)`, md === 0, `channel diffs ${md}`);
  for (const m of R.mirror.filter(m => m.d)) log(`    ${m.k}: ${m.d}`);
  log("");

  // (e) + screenshots
  log("== (e) integer upscale, nearest neighbour: stage screenshot == composite, no in-between colours (bg #3c4248) ==");
  const COMBO = (dir, face, hair, hairColor, topColor) => ({ dir, face, hair, hairColor, topColor: topColor || "brown", wearTop: !!topColor });
  for (const s of [1, 2, 3, 4, 8]) {
    const c = COMBO("E", "B", "B", "frost_white", "vermilion"), r = await checkStage(page, c, grid[key(c)], allowed, s);
    check(`x${s} ${key(c)} ${r.size}`, r.sizeOk && r.mismatch === 0 && r.foreign === 0, `pixels != composite ${r.mismatch}, in-between/foreign colours ${r.foreign}`);
  }
  const reps = [COMBO("S", "A", "B", "ink_black", "brown"), COMBO("E", "B", "B", "frost_white", "vermilion"), COMBO("W", "A", "A", "chestnut", "spirit_blue"),
    COMBO("N", "A", "B", "spirit_blue", "brown"), COMBO("S", "B", "A", "chestnut", null), COMBO("W", "B", "B", "spirit_blue", null)];
  for (const c of reps) {
    const r = await checkStage(page, c, grid[key(c)], allowed, 8);
    check(`x8 representative ${key(c)} ${r.size}`, r.sizeOk && r.mismatch === 0 && r.foreign === 0, `pixels != composite ${r.mismatch}, in-between/foreign colours ${r.foreign}`);
    fs.writeFileSync(path.join(EV, `shot_${key(c).replace(/\//g, "_")}.png`), r.buf);
  }
  // contact sheet: 4 dirs x 2 faces x 2 hairs x 4 hair colours, top brown, x4 stage screenshots stitched (no resampling)
  const sheetCells = []; let sheetFail = 0, sheetMismatch = 0, sheetForeign = 0;
  const hairColors = Object.keys(spec.sample_tints.hair);
  for (const [r, hc] of hairColors.entries()) for (const [hi, hair] of ["A", "B"].entries()) for (const [fi, face] of ["A", "B"].entries()) for (const [di, dir] of spec.directions.entries()) {
    const c = COMBO(dir, face, hair, hc, "brown"), res = await checkStage(page, c, grid[key(c)], allowed, 4);
    if (!(res.sizeOk && res.mismatch === 0 && res.foreign === 0)) sheetFail++;
    sheetMismatch += res.mismatch; sheetForeign += res.foreign;
    sheetCells.push({ col: hi * 8 + fi * 4 + di, row: r, b64: res.buf.toString("base64") });
  }
  check(`x4 contact sheet: 64 stage screenshots (4 dirs x 2 faces x 2 hairs x 4 hair colours, top brown)`, sheetFail === 0, `failing shots ${sheetFail}, pixels != composite ${sheetMismatch}, in-between colours ${sheetForeign}`);
  const sheetPng = await page.evaluate(async ({ cells, hairColors }) => {
    const CW = 160, CH = 224, LX = 120, LY = 40, c = document.createElement("canvas"); c.width = LX + 16 * CW + 15 * 4; c.height = LY + 4 * CH + 3 * 4;
    const x = c.getContext("2d"); x.fillStyle = "#1f2326"; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = false;
    x.fillStyle = "#e8e4dc"; x.font = "14px monospace";
    for (let col = 0; col < 16; col++) x.fillText(`hair${col < 8 ? "A" : "B"} face${(col % 8) < 4 ? "A" : "B"} ${["S", "W", "E", "N"][col % 4]}`, LX + col * (CW + 4) + 4, 24);
    hairColors.forEach((h, r) => x.fillText(h, 4, LY + r * (CH + 4) + CH / 2));
    for (const cell of cells) { const i = new Image(); await new Promise(r => { i.onload = r; i.src = "data:image/png;base64," + cell.b64; }); x.drawImage(i, LX + cell.col * (CW + 4), LY + cell.row * (CH + 4)); }
    return c.toDataURL("image/png");
  }, { cells: sheetCells, hairColors });
  fs.writeFileSync(path.join(EV, "contact_sheet_4dir_2face_2hair_4haircolour_x4.png"), Buffer.from(sheetPng.split(",")[1], "base64"));
  await page.evaluate(s => paperdoll.set(s), { ...COMBO("W", "B", "B", "chestnut", "vermilion"), scale: 8 });
  await page.screenshot({ path: path.join(EV, "page_full.png"), fullPage: true });
  log("");

  // (f) legend grid vs reference previews
  log("== (f) demo laid out per combo_preview_legend.txt (4 rows x 8 cols of 40x56) vs reference previews ==");
  const legendTxt = fs.readFileSync(path.join(ROOT, "assets-v2", "combo_preview_legend.txt"), "utf8");
  const cells = [];
  for (const m of legendTxt.matchAll(/block (left|right) row (\d): hair (\w), face (\w), top (on|off), hair tint (\w+), top tint (\w+)/g)) {
    const [, blk, row, hair, face, top, hc, tc] = m;
    spec.directions.forEach((dir, i) => { const c = { dir, face, hair, hairColor: hc, topColor: tc, wearTop: top === "on" };
      cells.push({ col: (blk === "right" ? 4 : 0) + i, row: +row - 1, px: grid[key(c)], k: key(c) }); });
  }
  check("legend parsed: 8 rows (2 blocks x 4) -> 32 cells", cells.length === 32, `cells ${cells.length}`);
  for (const cl of cells.filter(c => c.col % 4 === 0)) log(`  row ${cl.row + 1} col ${cl.col + 1}..${cl.col + 4}: ${cl.k.replace(/^S\//, "")}`);
  const save = (f, u) => fs.writeFileSync(path.join(EV, f), Buffer.from(u.split(",")[1], "base64"));
  const refs = [
    ["combo_preview_alpha.png", { scale: 1, bg: null, panelScale: 4 }, "RGBA, all 320x224 px incl. transparent (alpha compared too)", "overlay_vs_combo_preview_alpha.png", "demo_combo_alpha.png"],
    ["combo_preview.png", { scale: 1, bg: BG, panelScale: 4 }, "demo drawn over backdrop #3c4248 (the preview's background), all 320x224 px", "overlay_vs_combo_preview.png", "demo_combo_on_backdrop.png"],
    ["combo_preview@8x.png", { scale: 8, bg: BG, panelScale: 1 }, "demo x8 nearest over #3c4248, all 2560x1792 px", "overlay_vs_combo_preview@8x.png", "demo_combo_on_backdrop@8x.png"],
  ];
  for (const [ref, opts, desc, ov, gridFile] of refs) {
    const r = await compareRef(page, cells.map(({ col, row, px }) => ({ col, row, px })), ref, opts);
    check(`vs ${ref} (${r.size}; ${desc})`, r.sizeOk && r.ndiff === 0, `differing pixels ${r.ndiff}`);
    for (const d of r.diffs) log(`    diff (${d.x},${d.y}) cell row ${d.row + 1} col ${d.col + 1} ref rgba(${d.preview}) demo rgba(${d.demo})`);
    save(ov, r.overlay); save(gridFile, r.grid);
  }
  log("");
  check("no page errors (local)", errors.length === 0, errors.join(" | "));

  // (g) githack preview at a fixed full sha
  if (sha) {
    log("");
    const url = `https://raw.githack.com/Shiroyashatw/shanhailu/${sha}/research/paperdoll/trial-1part/demo/index.html`;
    log(`== (g) githack preview: ${url} ==`);
    const { gp, gerr } = await openGithack(browser, url);
    const ready = await gp.evaluate(() => !!window.paperdoll).catch(() => false);
    check("githack: demo loaded (window.paperdoll present)", ready);
    if (ready) {
      const g = await gp.evaluate(list => {
        const r = {};
        for (const c of list) r[`${c.dir}/face${c.face}/hair${c.hair}/${c.hairColor}/${c.wearTop ? "top-" + c.topColor : "no-top"}`] = Array.from(paperdoll.composite(c).px);
        const st = document.getElementById("stage"); let ok = true, err = "";
        try { st.getContext("2d").getImageData(0, 0, 1, 1); } catch (e) { ok = false; err = String(e); }
        return { r, ok, err, version: paperdoll.spec.version };
      }, ALL);
      let diff = 0; for (const k of Object.keys(grid)) for (let i = 0; i < grid[k].length; i++) if (grid[k][i] !== g.r[k][i]) diff++;
      check(`githack: spec version ${g.version}`, g.version === "trial-1part-v2");
      check("githack: stage canvas getImageData works (not tainted)", g.ok, g.err);
      check(`githack: ${ALL.length} composites identical to local (verified) composites`, diff === 0, `channel diffs ${diff}`);
      for (const c of [COMBO("S", "A", "B", "ink_black", "brown"), COMBO("N", "B", "B", "spirit_blue", null), COMBO("W", "B", "A", "frost_white", "vermilion")]) {
        const r = await checkStage(gp, c, grid[key(c)], allowed, 8);
        check(`githack x8 ${key(c)} stage screenshot`, r.sizeOk && r.mismatch === 0 && r.foreign === 0, `pixels != composite ${r.mismatch}, in-between colours ${r.foreign}`);
      }
      await gp.evaluate(s => paperdoll.set(s), { ...COMBO("E", "B", "B", "frost_white", "vermilion"), scale: 8 });
      await gp.screenshot({ path: path.join(EV, "githack_page.png"), fullPage: true });
      check("githack: no page errors", gerr.length === 0, gerr.join(" | "));
    }
  }

  log("");
  log(`RESULT: ${failures === 0 ? "ALL PASS" : failures + " FAILED"} (${passes} pass, ${failures} fail)`);
  fs.writeFileSync(path.join(EV, "tests.txt"), out.join("\n") + "\n");
  await browser.close(); srv.close();
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
