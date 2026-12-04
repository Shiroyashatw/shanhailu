// Paperdoll trial-1part demo: CPU-side per-pixel tint + hard-overwrite layer compositing.
// Spec: ../assets/layer-spec.json (trial-1part-1), embedded by assets.js.
(function () {
  const A = window.PAPERDOLL_ASSETS;
  const spec = A.spec;
  const CELL_W = spec.cell.w, CELL_H = spec.cell.h;       // 40 x 56
  const DIRS = spec.directions;                           // ["S","W","E","N"] = sheet columns 0..3
  const ANCHOR = spec.foot_point.cell_anchor;             // [20, 52], shared by all directions
  const OUTLINE_GREY = 13;
  const OUTLINE_RGB = spec.body.outline_rgb;              // [13,12,10] = #0d0c0a
  const GREY_BASE = spec.top.gray_base;                   // 127 = identity
  const PALETTE = spec.tint_formula.sample_palette;       // brown / spirit_blue / vermilion

  function decode(img) {
    const bin = atob(img.rgba), px = new Uint8ClampedArray(bin.length);
    for (let i = 0; i < bin.length; i++) px[i] = bin.charCodeAt(i);
    return { w: img.w, h: img.h, px };
  }
  const sheets = { "body_4dir.png": decode(A.images["body_4dir.png"]), "top_gray_4dir.png": decode(A.images["top_gray_4dir.png"]) };

  // Layers bottom -> top, straight from spec.layers_bottom_to_top.
  const LAYERS = spec.layers_bottom_to_top
    .map(l => ({ z: l.z, name: l.name, sheet: sheets[l.file], tint: l.tinted, anchor: ANCHOR }))
    .sort((a, b) => a.z - b.z);

  function hexToRgb(hex) {
    const n = parseInt(hex.replace("#", ""), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  // out = min(255, round(C * g / 127)) per channel, g != 13; g == 13 -> #0d0c0a.
  function tintPixel(g, rgb) {
    if (g === OUTLINE_GREY) return OUTLINE_RGB.slice();
    return rgb.map(c => Math.min(255, Math.round(c * g / GREY_BASE)));
  }

  // Returns ImageData-like {w,h,px} of one 40x56 cell. Every layer uses the same origin (no per-direction re-centring).
  function composite(dir, colorKey, wearTop) {
    const fi = DIRS.indexOf(dir);
    if (fi < 0) throw new Error("bad dir " + dir);
    const rgb = hexToRgb(PALETTE[colorKey]);
    const out = new Uint8ClampedArray(CELL_W * CELL_H * 4);
    for (const layer of LAYERS) {
      if (layer.tint && !wearTop) continue;
      const s = layer.sheet, sx0 = fi * CELL_W;
      for (let y = 0; y < CELL_H; y++) for (let x = 0; x < CELL_W; x++) {
        const si = (y * s.w + sx0 + x) * 4, di = (y * CELL_W + x) * 4;
        if (s.px[si + 3] === 0) continue;                 // alpha 0: layer does not cover
        const c = layer.tint ? tintPixel(s.px[si], rgb) : [s.px[si], s.px[si + 1], s.px[si + 2]];
        out[di] = c[0]; out[di + 1] = c[1]; out[di + 2] = c[2]; out[di + 3] = 255; // hard overwrite
      }
    }
    return { w: CELL_W, h: CELL_H, px: out };
  }

  // ---- UI ----
  const state = { dir: "S", color: "brown", wearTop: true, scale: 8 };
  const canvas = document.getElementById("stage");
  const ctx = canvas.getContext("2d");
  const cell = document.createElement("canvas");
  cell.width = CELL_W; cell.height = CELL_H;

  function render() {
    const c = composite(state.dir, state.color, state.wearTop);
    cell.getContext("2d").putImageData(new ImageData(c.px, c.w, c.h), 0, 0);
    canvas.width = CELL_W * state.scale; canvas.height = CELL_H * state.scale;
    canvas.style.width = canvas.width + "px"; canvas.style.height = canvas.height + "px";
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(cell, 0, 0, canvas.width, canvas.height);
    for (const b of document.querySelectorAll("[data-dir]")) b.setAttribute("aria-pressed", b.dataset.dir === state.dir);
    for (const b of document.querySelectorAll("[data-color]")) b.setAttribute("aria-pressed", b.dataset.color === state.color);
    document.getElementById("wear").checked = state.wearTop;
    document.getElementById("info").textContent =
      `dir=${state.dir} (frame ${DIRS.indexOf(state.dir)})  top=${state.wearTop ? state.color + " " + PALETTE[state.color] : "off"}  x${state.scale}`;
  }

  const colorBox = document.getElementById("colors");
  for (const key of Object.keys(PALETTE)) {
    const b = document.createElement("button");
    b.dataset.color = key; b.textContent = key + " " + PALETTE[key];
    b.style.setProperty("--sw", PALETTE[key]);
    colorBox.appendChild(b);
  }
  const dirBox = document.getElementById("dirs");
  for (const d of DIRS) {
    const b = document.createElement("button");
    b.dataset.dir = d; b.textContent = d;
    dirBox.appendChild(b);
  }
  document.addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.dir) state.dir = t.dataset.dir;
    if (t.dataset.color) state.color = t.dataset.color;
    render();
  });
  document.getElementById("wear").addEventListener("change", e => { state.wearTop = e.target.checked; render(); });
  document.addEventListener("keydown", e => {
    const k = { ArrowDown: "S", ArrowLeft: "W", ArrowRight: "E", ArrowUp: "N" }[e.key];
    if (k) { state.dir = k; render(); }
  });

  // Test hook.
  window.paperdoll = {
    spec, DIRS, LAYERS: LAYERS.map(({ z, name, tint, anchor }) => ({ z, name, tint, anchor })),
    composite, tintPixel, hexToRgb,
    set(s) { Object.assign(state, s); render(); },
    state: () => ({ ...state }),
  };
  render();
})();
