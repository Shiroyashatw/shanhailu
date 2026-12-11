// Paperdoll trial-1part v2 demo: CPU-side per-pixel tint + hard-overwrite layer compositing.
// Spec: ../assets-v2/layer-spec.json (trial-1part-v2), embedded by assets.js.
(function () {
  const A = window.PAPERDOLL_ASSETS;
  const spec = A.spec;
  const CELL_W = spec.cell.w, CELL_H = spec.cell.h;       // 40 x 56
  const DIRS = spec.directions;                           // ["S","W","E","N"] = sheet columns 0..3
  const ANCHOR = spec.anchor.foot_point;                  // [20, 52], shared by all directions
  const Z_ORDER = spec.z_order_bottom_to_top;             // per direction, bottom -> top (data-driven)
  const OUTLINE_GREY = 13, OUTLINE_RGB = [13, 12, 10];    // grey 13 -> #0d0c0a, never tinted
  const GREY_BASE = 127;                                  // multiply identity
  const HAIR = spec.sample_tints.hair, TOP = spec.sample_tints.top;

  function decode(img) {
    const bin = atob(img.rgba), px = new Uint8ClampedArray(bin.length);
    for (let i = 0; i < bin.length; i++) px[i] = bin.charCodeAt(i);
    return { w: img.w, h: img.h, px };
  }
  const sheets = {};
  for (const k of Object.keys(A.images)) sheets[k] = decode(A.images[k]);

  // Layer slots (names = spec.layers keys). `sheet(v)` picks the variant sheet; `tint` = which colour multiplies it.
  const LAYERS = {
    body:       { tint: null,  sheet: v => "body" },
    face:       { tint: null,  sheet: v => "face" + v.face },
    hair_back:  { tint: "hair", sheet: v => `hair${v.hair}_back` },
    hair_front: { tint: "hair", sheet: v => `hair${v.hair}_front` },
    top:        { tint: "top",  sheet: v => "top", optional: "wearTop" },
  };
  for (const k of Object.keys(LAYERS)) LAYERS[k].anchor = ANCHOR;
  for (const d of DIRS) for (const s of Z_ORDER[d]) if (!LAYERS[s]) throw new Error("unknown layer in z_order: " + s);

  function hexToRgb(hex) {
    const n = parseInt(hex.replace("#", ""), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  // out = min(255, round(C * g / 127)) per channel, g != 13; g == 13 -> #0d0c0a.
  function tintPixel(g, rgb) {
    if (g === OUTLINE_GREY) return OUTLINE_RGB.slice();
    return rgb.map(c => Math.min(255, Math.round(c * g / GREY_BASE)));
  }

  // opts: {dir, face:"A"|"B", hair:"A"|"B", hairColor, topColor, wearTop, only?}
  // Returns {w,h,px,order,owner}: order = slots actually painted (bottom->top), owner[i] = index into order of the
  // layer that owns pixel i (-1 = transparent). Every layer uses the same origin (no per-direction re-centring).
  function composite(o) {
    const fi = DIRS.indexOf(o.dir);
    if (fi < 0) throw new Error("bad dir " + o.dir);
    const colors = { hair: hexToRgb(HAIR[o.hairColor]), top: hexToRgb(TOP[o.topColor]) };
    const px = new Uint8ClampedArray(CELL_W * CELL_H * 4), owner = new Int8Array(CELL_W * CELL_H).fill(-1), order = [];
    for (const slot of Z_ORDER[o.dir]) {
      const L = LAYERS[slot];
      if (L.optional && !o[L.optional]) continue;
      if (o.only && o.only !== slot) continue;
      const s = sheets[L.sheet(o)], sx0 = fi * CELL_W, li = order.length;
      order.push(slot);
      for (let y = 0; y < CELL_H; y++) for (let x = 0; x < CELL_W; x++) {
        const si = (y * s.w + sx0 + x) * 4, di = (y * CELL_W + x) * 4;
        if (s.px[si + 3] === 0) continue;                 // alpha 0: layer does not cover
        const c = L.tint ? tintPixel(s.px[si], colors[L.tint]) : [s.px[si], s.px[si + 1], s.px[si + 2]];
        px[di] = c[0]; px[di + 1] = c[1]; px[di + 2] = c[2]; px[di + 3] = 255; // hard overwrite
        owner[di / 4] = li;
      }
    }
    return { w: CELL_W, h: CELL_H, px, order, owner };
  }

  // ---- UI ----
  const state = { dir: "S", face: "A", hair: "A", hairColor: "ink_black", topColor: "brown", wearTop: true, scale: 8 };
  const canvas = document.getElementById("stage");
  const ctx = canvas.getContext("2d");
  const cell = document.createElement("canvas");
  cell.width = CELL_W; cell.height = CELL_H;

  function render() {
    const c = composite(state);
    cell.getContext("2d").putImageData(new ImageData(c.px, c.w, c.h), 0, 0);
    canvas.width = CELL_W * state.scale; canvas.height = CELL_H * state.scale;
    canvas.style.width = canvas.width + "px"; canvas.style.height = canvas.height + "px";
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(cell, 0, 0, canvas.width, canvas.height);
    for (const b of document.querySelectorAll("button[data-k]")) b.setAttribute("aria-pressed", String(state[b.dataset.k]) === b.dataset.v);
    document.getElementById("wear").checked = state.wearTop;
    document.getElementById("info").textContent =
      `dir=${state.dir} (frame ${DIRS.indexOf(state.dir)})  face=${state.face}  hair=${state.hair} ${state.hairColor} ${HAIR[state.hairColor]}  ` +
      `top=${state.wearTop ? state.topColor + " " + TOP[state.topColor] : "off"}  x${state.scale}\norder: ${c.order.join(" < ")}`;
  }

  function buttons(boxId, key, values, swatch) {
    const box = document.getElementById(boxId);
    for (const v of values) {
      const b = document.createElement("button");
      b.dataset.k = key; b.dataset.v = v;
      b.textContent = swatch ? `${v} ${swatch[v]}` : v;
      if (swatch) { b.className = "sw"; b.style.setProperty("--sw", swatch[v]); }
      box.appendChild(b);
    }
  }
  buttons("dirs", "dir", DIRS);
  buttons("faces", "face", ["A", "B"]);
  buttons("hairs", "hair", ["A", "B"]);
  buttons("hairColors", "hairColor", Object.keys(HAIR), HAIR);
  buttons("topColors", "topColor", Object.keys(TOP), TOP);
  document.addEventListener("click", e => {
    const t = e.target.closest("button[data-k]"); if (!t) return;
    state[t.dataset.k] = t.dataset.v; render();
  });
  document.getElementById("wear").addEventListener("change", e => { state.wearTop = e.target.checked; render(); });
  document.addEventListener("keydown", e => {
    const k = { ArrowDown: "S", ArrowLeft: "W", ArrowRight: "E", ArrowUp: "N" }[e.key];
    if (k) { state.dir = k; render(); }
  });

  // Test hook.
  window.paperdoll = {
    spec, DIRS, Z_ORDER,
    LAYERS: Object.fromEntries(Object.entries(LAYERS).map(([k, l]) => [k, { tint: l.tint, anchor: l.anchor, optional: l.optional || null }])),
    composite, tintPixel, hexToRgb,
    set(s) { Object.assign(state, s); render(); },
    state: () => ({ ...state }),
  };
  render();
})();
