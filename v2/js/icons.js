'use strict';
/* 物品圖示 */
/* ---------- 第二版自有 8x8 小圖：自有物品用，招牌（art.js BSIGN）也用 ---------- */
const ICONS = {
  berry: [['...g....', '..g.g...', '.oo.oo..', 'oppoppo.', 'oppoppo.', '.oooppo.', '...oppo.', '....oo..'], { p: '#b03a6a', g: '#5fa04a' }],
  egg: [['........', '...oo...', '..owwo..', '.owwwwo.', '.owwwwo.', '.owwwwo.', '..oooo..', '........'], { w: '#f4ecd8' }],
  ale: [['........', '.wwww...', 'owwwwoo.', 'oaaaao.o', 'oaaaao.o', 'oaaaaoo.', 'oaaaao..', '.oooo...'], { w: '#f4f0e6', a: '#d99a2b' }],
  potion: [['..oooo..', '...ww...', '...oo...', '..owwo..', '.olllwo.', '.ollllo.', '.ollllo.', '..oooo..'], { w: '#e6f1f5', l: '#e2574c' }],
  sword: [['......mm', '.....mMm', '....mMm.', '...mMm..', 'h.mMm...', '.hmm....', '.hh.....', 'h..h....'], { m: '#c3c7d4', M: '#8e92a3', h: '#d9b45a' }],
  halberd: [['....mm..', '...mmmm.', '....hmm.', '....h...', '...h....', '...h....', '..h.....', '..h.....'], { m: '#c3c7d4', h: '#8a5c34' }],
  pick: [['........', '......m.', '.....m.m', '....m...', '...m....', '..m.....', '.mm.....', 'mm......'], { m: '#c3c7d4' }],
  crest: [['........', 'oooooooo', 'orryyrro', 'orryyrro', 'oyyyyyyo', '.oryyro.', '..oyyo..', '...oo...'], { r: '#6a3d8a', y: '#f6dc6a' }],
  herb: [['...g....', '..gGg.w.', '.gGg.gw.', '..g.gGg.', '...gGg..', '...g....', '...g....', '........'], { g: '#3f8a4a', G: '#7fc97a', w: '#f4f0e6' }],
  wheat: [['..y.y...', '.y.y.y..', '..y.y...', '.y.y.y..', '..ygy...', '...g....', '...g....', '...g....'], { y: '#e3b84a', g: '#8fa04a' }],
  hide: [['........', 'oo....oo', 'obbbbbbo', '.obBBbo.', '.obBBbo.', 'obbbbbbo', 'oo.oo.oo', '........'], { b: '#b98552', B: '#8a5c34' }],
  star: [['bbbbbbbb', 'bbbyybbb', 'bbbyybbb', 'byyyyyyb', 'bbyyyybb', 'bbyyyybb', 'byybbyyb', 'bbbbbbbb'], { b: '#2f4f8f', y: '#f6dc6a' }],
  flame: [['...r....', '..rr....', '..ror.r.', '.rooorr.', '.royyor.', '.royyor.', '..ryyr..', '...rr...'], { r: '#d8433b', o: '#f08a2e', y: '#f6dc6a' }],
  parcel: [['........', '.oooooo.', 'obbrrbbo', 'obbrrbbo', 'orrrrrro', 'obbrrbbo', 'obbrrbbo', '.oooooo.'], { b: '#c99562', r: '#d8433b' }]
};
const ICONC = new Map(), ICON16 = new Map();
// 原尺寸圖示：舊版 SHL_ICONS（16×16）優先，沒有的用本檔 8×8 小圖
function itemIcon16(id) {
  if (ICON16.has(id)) return ICON16.get(id);
  const it = ITEMS[id], raw = window.SHL_ICONS && SHL_ICONS.raw(it.ic);
  let c;
  if (raw) { let g; [c, g] = mkc(raw.size, raw.size); PX(g, raw.rows, raw.palette, 0, 0); }
  else {
    const [rows, pal0] = ICONS[it.ic] || ICONS.parcel, pal = Object.assign({ o: OUT }, pal0);
    if (it.c) { if (it.ic === 'potion') pal.l = it.c; else if (it.ic === 'armor') { pal.c = it.c; pal.C = shade(it.c, .75); } else if (it.ic === 'sword') { pal.m = it.c; } }
    let g; [c, g] = mkc(8, 8); PX(g, rows, pal, 0, 0);
  }
  ICON16.set(id, c); return c;
}
// 地圖上的 8×8 版：16×16 每 2×2 取最多的不透明色
function itemIcon(id) {
  if (ICONC.has(id)) return ICONC.get(id);
  const src = itemIcon16(id); let c = src;
  if (src.width > 8) {
    const n = src.width, d = src.getContext('2d').getImageData(0, 0, n, n).data, f = n / 8, g = (c = mkc(8, 8)[0]).getContext('2d');
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const cnt = {}; let best = null;
      for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) { const o = ((y * f + j) * n + x * f + i) * 4; if (d[o + 3] < 128) continue; const k = `rgb(${d[o]},${d[o + 1]},${d[o + 2]})`; cnt[k] = (cnt[k] || 0) + 1; if (!best || cnt[k] > cnt[best]) best = k; }
      if (best) { g.fillStyle = best; g.fillRect(x, y, 1, 1); }
    }
  }
  ICONC.set(id, c); return c;
}
const ICONURL = new Map();
function itemIconURL(id) {
  if (!ICONURL.has(id)) { const [c, g] = mkc(48, 48); g.imageSmoothingEnabled = false; g.drawImage(itemIcon16(id), 0, 0, 48, 48); ICONURL.set(id, c.toDataURL()); }
  return ICONURL.get(id);
}
function faceURL(look) {
  const key = 'f' + JSON.stringify(look);
  if (!ICONURL.has(key)) { const [c, g] = mkc(64, 64); g.imageSmoothingEnabled = false; g.drawImage(charSprite(look), 0, 0, 64, 64); ICONURL.set(key, c.toDataURL()); }
  return ICONURL.get(key);
}
