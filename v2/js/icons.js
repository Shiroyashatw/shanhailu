'use strict';
/* 物品圖示 */
/* ---------- 物品圖示 8x8 ---------- */
const ICONS = {
  coin: [['........', '...oo...', '..oyyo..', '.oyYYyo.', '.oyYYyo.', '..oyyo..', '...oo...', '........'], { y: '#f6dc6a', Y: '#c9972e' }],
  bread: [['........', '..oooo..', '.obBBBo.', 'obBbBbBo', 'obbbbbbo', 'obbbbbbo', '.oooooo.', '........'], { b: '#d9a25a', B: '#f0c987' }],
  apple: [['....gg..', '...o....', '.orrrro.', 'orRrrrro', 'orrrrrro', 'orrrrrro', '.orrrro.', '..oooo..'], { r: '#d8433b', R: '#f08a7a', g: '#5fa04a' }],
  cheese: [['........', '......oo', '....ooyo', '..ooyyyo', 'ooyyyYyo', 'oyYyyyyo', 'oooooooo', '........'], { y: '#f2cc4d', Y: '#d1a02e' }],
  stew: [['..s..s..', '...s..s.', '........', 'oooooooo', 'ottTtTto', '.obbbbo.', '.obbbbo.', '..oooo..'], { s: '#e6e3ee', t: '#b5652f', T: '#e0a050', b: '#c9c2b0' }],
  fish: [['........', '........', 'o..oooo.', 'oooffffo', 'offfffeo', 'oooffffo', 'o..oooo.', '........'], { f: '#7fb4d6', e: '#2a2233' }],
  berry: [['...g....', '..g.g...', '.oo.oo..', 'oppoppo.', 'oppoppo.', '.oooppo.', '...oppo.', '....oo..'], { p: '#b03a6a', g: '#5fa04a' }],
  egg: [['........', '...oo...', '..owwo..', '.owwwwo.', '.owwwwo.', '.owwwwo.', '..oooo..', '........'], { w: '#f4ecd8' }],
  ale: [['........', '.wwww...', 'owwwwoo.', 'oaaaao.o', 'oaaaao.o', 'oaaaaoo.', 'oaaaao..', '.oooo...'], { w: '#f4f0e6', a: '#d99a2b' }],
  potion: [['..oooo..', '...ww...', '...oo...', '..owwo..', '.olllwo.', '.ollllo.', '.ollllo.', '..oooo..'], { w: '#e6f1f5', l: '#e2574c' }],
  dagger: [['........', '........', '.....mm.', '....mMm.', '..hmMm..', '...hm...', '..hh....', '.h......'], { m: '#dfe3ee', M: '#9ea3b5', h: '#8a5c34' }],
  sword: [['......mm', '.....mMm', '....mMm.', '...mMm..', 'h.mMm...', '.hmm....', '.hh.....', 'h..h....'], { m: '#c3c7d4', M: '#8e92a3', h: '#d9b45a' }],
  club: [['.....bb.', '....bbBb', '....bBbb', '...bbb..', '..bb....', '.bb.....', 'bb......', 'b.......'], { b: '#a36f44', B: '#c99562' }],
  halberd: [['....mm..', '...mmmm.', '....hmm.', '....h...', '...h....', '...h....', '..h.....', '..h.....'], { m: '#c3c7d4', h: '#8a5c34' }],
  armor: [['oo....oo', 'occoocco', 'occcccco', '.occcco.', '.ocCCco.', '.occcco.', '.occcco.', '..oooo..'], { c: '#a9744a', C: '#7d5231' }],
  pick: [['........', '......m.', '.....m.m', '....m...', '...m....', '..m.....', '.mm.....', 'mm......'], { m: '#c3c7d4' }],
  ring: [['...gg...', '..oyyo..', '.oy..yo.', '.y....y.', '.y....y.', '.oy..yo.', '..oyyo..', '........'], { y: '#dfe3ee', g: '#7fd0e8' }],
  necklace: [['.y....y.', '.y....y.', '.y....y.', '..y..y..', '..y..y..', '...yy...', '...gg...', '...gg...'], { y: '#f6dc6a', g: '#e2574c' }],
  gem: [['........', '..oooo..', '.ogGGgo.', 'ogGGgggo', '.ogggGo.', '..oggo..', '...oo...', '........'], { g: '#5fd0c0', G: '#c8fff4' }],
  candle: [['...f....', '...w....', '...w....', '..mmm...', '...m....', '...m....', '..mmm...', '.mmmmm..'], { f: '#f6b23c', w: '#f4f0e6', m: '#c3c7d4' }],
  book: [['........', '.oooooo.', '.obbbwo.', '.obybwo.', '.obbbwo.', '.obbbwo.', '.oooooo.', '........'], { b: '#6a3d8a', y: '#f6dc6a', w: '#f4f0e6' }],
  watch: [['...yy...', '..oyyo..', '.oywwyo.', '.ywwowy.', '.ywoowy.', '.oywwyo.', '..oyyo..', '........'], { y: '#f6dc6a', w: '#f4f0e6' }],
  crest: [['........', 'oooooooo', 'orryyrro', 'orryyrro', 'oyyyyyyo', '.oryyro.', '..oyyo..', '...oo...'], { r: '#6a3d8a', y: '#f6dc6a' }],
  herb: [['...g....', '..gGg.w.', '.gGg.gw.', '..g.gGg.', '...gGg..', '...g....', '...g....', '........'], { g: '#3f8a4a', G: '#7fc97a', w: '#f4f0e6' }],
  mushroom: [['........', '..oooo..', '.orwrro.', 'orrrrwro', 'oooooooo', '..owwo..', '..owwo..', '...oo...'], { r: '#d8433b', w: '#f4f0e6' }],
  jelly: [['........', '........', '..oooo..', '.ojJjjo.', 'ojJjjjjo', 'ojjjjjjo', '.oooooo.', '........'], { j: '#6fbf5a', J: '#b6ef9a' }],
  pelt: [['o......o', 'ooaaaaoo', '.oaaaao.', '.oaAAao.', '.oaAAao.', '.oaaaao.', 'ooaaaaoo', 'o......o'], { a: '#8e8c9a', A: '#b3b1bd' }],
  wheat: [['..y.y...', '.y.y.y..', '..y.y...', '.y.y.y..', '..ygy...', '...g....', '...g....', '...g....'], { y: '#e3b84a', g: '#8fa04a' }],
  flower: [['..ppp...', '.ppypp..', '..ppp...', '...g....', '..gg....', '...gg...', '...g....', '........'], { p: '#e9a0b8', y: '#f6dc6a', g: '#3f8a4a' }],
  bone: [['........', '.ww.....', '.www....', '..www...', '...www..', '....www.', '.....ww.', '........'], { w: '#f1ead8' }],
  parcel: [['........', '.oooooo.', 'obbrrbbo', 'obbrrbbo', 'orrrrrro', 'obbrrbbo', 'obbrrbbo', '.oooooo.'], { b: '#c99562', r: '#d8433b' }]
};
const ICONC = new Map();
function itemIcon(id) {
  if (ICONC.has(id)) return ICONC.get(id);
  const it = ITEMS[id], [rows, pal0] = ICONS[it.ic] || ICONS.parcel, pal = Object.assign({ o: OUT }, pal0);
  if (it.c) { if (it.ic === 'potion') pal.l = it.c; else if (it.ic === 'armor') { pal.c = it.c; pal.C = shade(it.c, .75); } else if (it.ic === 'sword') { pal.m = it.c; } }
  const [c, g] = mkc(8, 8); PX(g, rows, pal, 0, 0);
  ICONC.set(id, c); return c;
}
const ICONURL = new Map();
function itemIconURL(id) {
  if (!ICONURL.has(id)) { const [c, g] = mkc(24, 24); g.imageSmoothingEnabled = false; g.drawImage(itemIcon(id), 0, 0, 24, 24); ICONURL.set(id, c.toDataURL()); }
  return ICONURL.get(id);
}
function faceURL(look) {
  const key = 'f' + JSON.stringify(look);
  if (!ICONURL.has(key)) { const [c, g] = mkc(64, 64); g.imageSmoothingEnabled = false; g.drawImage(charSprite(look), 0, 0, 64, 64); ICONURL.set(key, c.toDataURL()); }
  return ICONURL.get(key);
}
