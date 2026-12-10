'use strict';
/* V2-Q 亂葬古窯的畫：外景（土坡、舊窯、大窯與窯口、木牌、墳堆、碎磚、灰土）、地城（窯磚地、灰燼地、窯磚牆、樓梯、匣缽堆、破陶罐、骨堆、封磚、殘燭）、
 * 窯屍與窯屍王、提燈圖示。畫法照 art.js（俯視、16×16、左上受光）；色調是燒黑的暗紅窯磚與灰。第二層（窯底）更暗、灰更厚。 */
Object.assign(G, { KBRICK: 11, ASH: 12, DROCK: 13 });
Object.assign(O, { DWALL: 95, DSTAIR_OUT: 96, DSTAIR_DN: 97, DSTAIR_UP: 98, SAGGAR: 99, JARS: 100, BONEPILE: 101, SEALB: 102, STUB: 103,
  OLDKILN: 104, BIGKILN: 105, KMOUTH: 106, SLOPE: 107, GRAVEPOST: 108, MOUND: 109, SHARDS: 110,
  // V2-T 地城內容（dun_room.js）：察覺了的陷阱三種、異樣（還看不出是哪件事）、窯的六件事件、舊火塘、粗鐵礦脈、骨粉堆
  TRAP_ROCK: 111, TRAP_SPIKE: 112, TRAP_TRIP: 113, DEVENT: 114, EV_BONES: 115, EV_PICKER: 116, EV_SEEP: 117, EV_OLDFIRE: 118, EV_WALL: 119, EV_PACK: 120,
  HEARTH: 121, VEIN_FE: 122, BONEDUST: 123 });
(function () {
  const d = (id, n, b, s, t) => { ODEF[id] = { n, b: !!b, s: !!s, l: 0, t: t || '' }; };
  d(O.DWALL, '窯磚牆', 1, 1, '燒黑的窯磚，摸上去還有一點溫。');
  d(O.DSTAIR_OUT, '入口樓梯', 0, 0); d(O.DSTAIR_DN, '下樓梯', 0, 0); d(O.DSTAIR_UP, '上樓梯', 0, 0);
  d(O.SAGGAR, '匣缽堆', 1, 0, '一摞燒裂的匣缽，裡頭塞著發黑的布。');
  d(O.JARS, '破陶罐', 1, 0, '幾只破陶罐。罐底結著一層黑垢，聞起來像骨灰。');
  d(O.BONEPILE, '骨堆', 0, 0, '堆在牆角的骨頭，有人的，也有狗的。');
  d(O.SEALB, '封磚', 1, 0, '從窯口拆下來的封磚，堆得歪歪斜斜。');
  d(O.STUB, '殘燭', 0, 0, '燒到底的殘燭，燭淚把它黏在磚上。不知道是誰點的。');
  d(O.OLDKILN, '舊窯', 1, 1, '窯口用磚封死了。磚縫裡透出一股溫溫的風。');
  d(O.BIGKILN, '大窯', 1, 1, '最大的一座窯。窯口的封磚倒了一地，裡頭黑得看不見底。');
  d(O.KMOUTH, '窯口', 0, 0);
  d(O.SLOPE, '土坡', 1, 1);
  d(O.GRAVEPOST, '木牌', 1, 0, '插在土裡的木牌，字都被雨水泡糊了，看得出幾個姓。');
  d(O.MOUND, '墳堆', 1, 0, '一座沒有碑的土墳，上面壓著幾塊碎磚。');
  d(O.SHARDS, '碎磚', 0, 0);
  d(O.TRAP_ROCK, '落石', 1, 0); d(O.TRAP_SPIKE, '屍毒刺', 1, 0); d(O.TRAP_TRIP, '絆索', 1, 0);
  d(O.DEVENT, '異樣', 1, 0);
  d(O.EV_BONES, '遺骸', 1, 0); d(O.EV_PICKER, '撿骨人', 1, 0); d(O.EV_SEEP, '滲水', 1, 0); d(O.EV_OLDFIRE, '舊營火', 1, 0); d(O.EV_WALL, '空心的牆', 1, 0); d(O.EV_PACK, '遺落的背包', 1, 0);
  d(O.HEARTH, '舊火塘', 1, 0); d(O.VEIN_FE, '粗鐵礦脈', 1, 0); d(O.BONEDUST, '骨粉堆', 1, 0);
})();
// 窯屍：燒焦、佝僂的屍身，眼裡兩點紅；窯屍王：頂著燒裂的匣缽當冠，胸口窯火未熄（同 art.js 的野獸色盤：o 外框、a 皮、A 暗、r 紅、y 黃、w 白）
Object.assign(BEAST, {
  corpse: [
    '................',
    '......oooo......',
    '.....oaaaao.....',
    '.....orAaro.....',
    '.....oaaaAo.....',
    '......oAAo......',
    '....ooAaaAoo....',
    '...oaoAayAoao...',
    '...oaoAaaAoao...',
    '...oa.oAAo.ao...',
    '...oo.oaAo.oo...',
    '......oA.Ao.....',
    '.....oao.oAo....',
    '.....oAo.oao....',
    '.....oao..oo....',
    '....ooo..ooo....'
  ],
  corpse_king: [
    '...o.oo.oo.o....',
    '...oyowowoyo....',
    '...owwwwwwwo....',
    '....oaaaaao.....',
    '....orAaAro.....',
    '....oaaaaAo.....',
    '..oooAAAAAooo...',
    '.oAaAaayyaAaAo..',
    '.oaaAaryyraAaao.',
    '.oaoAaayyaAAoao.',
    '.oaoAAaaaaAAoao.',
    '.ooooAAAAAAoooo.',
    '....oAAo.oAAo...',
    '....oaAo.oAao...',
    '....oaao.oaao...',
    '...oooo...oooo..'
  ]
});
Object.assign(FOE_SPR, { corpse: { spr: 'corpse', fur: '#6e5c52' }, corpse_king: { spr: 'corpse_king', fur: '#5e4a44' } });

const DUNC = {   // 古窯第一層 / 第二層 / 小地城的遺跡（青灰墓磚）/ 地窖（焦黑的木與土）的色盤
  brick: [['#6a574a', '#756152', '#5b4a3f', '#2a201b', '#86684f'], ['#574840', '#615046', '#4a3d35', '#1f1814', '#6e5240'],   // 地磚：灰褐，跟紅磚牆分得開
    ['#5c666d', '#67727a', '#4f585f', '#1b2025', '#77838b'], ['#3e2c20', '#4a3524', '#33251b', '#110b08', '#5c3e26']],   // 遺跡：青灰墓磚；地窖：燒過的木板
  ash: [['#57514e', '#635c58', '#4a4542', '#6f6762', '#7b3a26'], ['#4c4744', '#57514d', '#403c3a', '#625b57', '#6a3020'],
    ['#4b5155', '#555b5f', '#41464a', '#60666a', '#3f5a48'], ['#4a3b2e', '#554437', '#3d3126', '#5f4e3f', '#17110d']],   // 遺跡：積灰的墓道、碎屑帶點苔；地窖：泥土、炭渣
  wall: [{ top: '#24130f', top2: '#3a211b', face: '#6a3326', face2: '#552820', mort: '#221210', soot: '#1a0e0c' }, { top: '#1b0e0b', top2: '#2d1914', face: '#562a20', face2: '#46211a', mort: '#190c0a', soot: '#120908' },
    { top: '#12181d', top2: '#26313a', face: '#4b5862', face2: '#3d4851', mort: '#14191e', soot: '#0e1216' }, { top: '#110b09', top2: '#241812', face: '#3a2a1f', face2: '#2b1e16', mort: '#0c0806', soot: '#070404' }]
};
// 看地圖陣列現在是哪張（maps.js）：古窯兩層 0、1；小地城（dyn.js）遺跡 2、地窖 3
const dunDeep = () => CUR_MAP === 'guyao2' ? 1 : /^dynd/.test(CUR_MAP) && typeof dyDD === 'function' && dyDD() ? (dyDD().kind === 'relic' ? 2 : 3) : 0;

/* ---------- 地面（art.js drawGround 轉過來） ---------- */
function dunGround(g, t, px, py, tx, ty, nb) {
  const H = (i) => h2(tx, ty, 120 + i), L = dunDeep();
  if (t === G.DROCK) { R(g, '#0a0809', px, py, 16, 16); return; }
  if (t === G.ASH) {
    const wild = CUR_MAP === 'wild', c = wild ? ['#7c7268', '#877c71', '#6d645b', '#958a7e', '#8a4a32'] : DUNC.ash[L];
    // 外景：灰土跟旁邊的土、草不切成方塊，先鋪旁邊那種地，灰再照雜訊吃進去
    const side = wild ? [0, 1, 2, 3].filter(i => nb[i] === G.PATH || nb[i] === G.SAND || nb[i] === G.GRASS || nb[i] === G.DGRASS) : [];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      if (side.length) {
        let n = -1, dm = 99; for (const i of side) { const d = [y, 15 - x, 15 - y, x][i]; if (d < dm) { dm = d; n = nb[i]; } }
        if (dm < vnoise((px + x) / 3, (py + y) / 3, 135) * 6 - 1) { const c = n === G.GRASS || n === G.DGRASS ? grassRGB(px + x, py + y, n) : soilRGB(px + x, py + y, n); g.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; g.fillRect(px + x, py + y, 1, 1); continue; }
      }
      const m = vnoise((px + x) / 9, (py + y) / 9, 131) * .7 + h2(px + x, py + y, 132) * .3;
      g.fillStyle = m < .38 ? c[2] : m < .62 ? c[0] : m < .8 ? c[1] : c[3]; g.fillRect(px + x, py + y, 1, 1);
    }
    for (let q = 0; q < 3; q++) if (H(q) < .35) { const x = px + 1 + (H(q + 3) * 13 | 0), y = py + 1 + (H(q + 6) * 13 | 0); R(g, c[4], x, y, 2, 1); R(g, shade(c[4], .7), x, y + 1, 2, 1); }   // 碎磚屑
    if (H(9) < .25) R(g, wild ? '#e6dfcf' : '#a8a196', px + 3 + (H(10) * 9 | 0), py + 3 + (H(11) * 9 | 0), 2, 1);   // 骨渣
    return;
  }
  const c = DUNC.brick[L];
  if (L === 3) {   // 地窖：橫鋪的木板（每塊四格高、接縫錯開），燒焦的黑斑照雜訊、幾顆鐵釘
    R(g, c[3], px, py, 16, 16);
    for (let r = 0; r < 4; r++) { const v = h2(tx, ty * 4 + r, 136), col = v < .35 ? c[0] : v < .75 ? c[1] : c[2], cut = (h2(tx, ty * 4 + r, 137) * 12 | 0) + 2;
      R(g, col, px, py + r * 4, 16, 3); R(g, shade(col, 1.15), px, py + r * 4, 16, 1); R(g, c[3], px + cut, py + r * 4, 1, 3); if (v > .8) R(g, '#8a8a8a', px + cut + 2, py + r * 4 + 1, 1, 1); }
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (vnoise((px + x) / 6, (py + y) / 6, 138) > .62) { g.fillStyle = 'rgba(8,5,4,.6)'; g.fillRect(px + x, py + y, 1, 1); }
    if (H(12) < .2) R(g, c[4], px + 3 + (H(13) * 9 | 0), py + 3 + (H(14) * 9 | 0), 2, 1);   // 沒燒透的紅褐木
    return;
  }
  // 窯室地：8×8 的方地磚、深色磚縫，幾種深淺、偶有裂角；燻黑的斑塊照雜訊（遺跡的墓磚同畫法，換青灰色、不燻黑）
  R(g, c[3], px, py, 16, 16);
  for (let r = 0; r < 2; r++) for (let q = 0; q < 2; q++) {
    const v = h2(tx * 2 + q, ty * 2 + r, 133), col = v < .3 ? c[0] : v < .7 ? c[1] : v < .9 ? c[2] : c[4], x = px + q * 8, y = py + r * 8;
    R(g, col, x, y, 7, 7); R(g, shade(col, 1.12), x, y, 7, 1); R(g, shade(col, .85), x, y + 6, 7, 1);
    if (v > .93) R(g, c[3], x + 4, y + 2, 1, 3);   // 裂
  }
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (vnoise((px + x) / 11, (py + y) / 11, 134) > (L === 2 ? .74 : L ? .6 : .68)) { g.fillStyle = L === 2 ? 'rgba(40,70,60,.35)' : 'rgba(18,10,8,.45)'; g.fillRect(px + x, py + y, 1, 1); }   // 遺跡是潮斑，不是煙燻
  if (H(12) < .18) { const x = px + 2 + (H(13) * 10 | 0), y = py + 2 + (H(14) * 10 | 0); R(g, DUNC.ash[L][1], x, y, 3, 2); R(g, DUNC.ash[L][3], x + 1, y, 1, 1); }   // 散灰
}
// 窯磚牆（render.js drawObj 叫）：底下還是牆的只畫牆頂；底下是地的畫牆面。四周沒有地的（深處）不畫，留黑
function drawDunWall(g, sx, sy, tx, ty, k) {
  const floor = (kk) => kk >= 0 && kk < MW * MH && OB[kk] !== O.DWALL && GR[kk] !== G.DROCK;
  let near = false; for (const d of [-MW - 1, -MW, -MW + 1, -1, 1, MW - 1, MW, MW + 1]) if (floor(k + d)) { near = true; break; }
  if (!near) return;
  const p = DUNC.wall[dunDeep()], south = ty < MH - 1 && !floor(k + MW);
  const top = (h) => {
    R(g, p.top, sx, sy - 8, 16, h);
    if (floor(k - MW)) R(g, p.top2, sx, sy - 8, 16, 2);
    if (floor(k - 1)) R(g, p.top2, sx, sy - 8, 2, h);
    if (floor(k + 1)) R(g, '#120807', sx + 14, sy - 8, 2, h);
    if (h2(tx, ty, 140) > .6) R(g, p.top2, sx + 3 + (h2(tx, ty, 141) * 9 | 0), sy - 6 + (h2(tx, ty, 142) * (h - 6) | 0), 2, 1);
  };
  if (south) { top(24); return; }
  top(8);
  R(g, p.mort, sx, sy, 16, 16);
  if (dunDeep() === 3) {   // 地窖：直立的焦木板牆，縫裡透黑，下半截露出泥土
    for (let q = 0; q < 4; q++) { const v = h2(tx * 4 + q, ty, 146); R(g, v < .5 ? p.face : p.face2, sx + q * 4, sy, 3, 11); R(g, shade(p.face, 1.2), sx + q * 4, sy, 1, 11); if (v > .75) R(g, p.soot, sx + q * 4 + 1, sy + 2 + (v * 6 | 0), 2, 3); }
    R(g, DUNC.ash[3][2], sx, sy + 11, 16, 5); R(g, DUNC.ash[3][0], sx, sy + 11, 16, 1);
    R(g, p.soot, sx, sy, 16, 2); R(g, 'rgba(10,6,6,.4)', sx, sy + 15, 16, 1); return;
  }
  for (let r = 0; r < 4; r++) for (let q = -1; q < 2; q++) {
    const x0 = q * 8 + (r % 2 ? 4 : 0), a = Math.max(0, x0), b = Math.min(16, x0 + 7); if (b <= a) continue;
    const v = h2(tx * 2 + q, ty * 4 + r, 143); R(g, v < .5 ? p.face : p.face2, sx + a, sy + r * 4, b - a, 3);
    if (v > .85) R(g, shade(p.face, 1.25), sx + a, sy + r * 4, b - a, 1);
  }
  R(g, p.soot, sx, sy, 16, 3); R(g, 'rgba(20,10,8,.5)', sx, sy + 3, 16, 2);   // 牆頭被煙燻黑
  if (h2(tx, ty, 144) > .7) R(g, p.soot, sx + 2 + (h2(tx, ty, 145) * 10 | 0), sy + 5, 2, 8);   // 往下流的煙痕
  R(g, 'rgba(10,6,6,.4)', sx, sy + 15, 16, 1);
}

/* ---------- 物件 ---------- */
function buildDunSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.24)', x, y, w, 2); R(g, 'rgba(20,16,30,.2)', x + 1, y + 2, w - 2, 1); };
  const BR = ['#a8644f', '#8a4e3e', '#6a3a2e', '#3e2420'];   // 外景舊窯：風吹雨打過的磚，比鎮上的窯暗
  const dome = (g, w, h, top, seed, soot) => {
    for (let y = top; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (x + .5 - w / 2) / (w / 2 - .5), dy = (y + .5 - h) / (h - top), dd = dx * dx + dy * dy; if (dd > 1) continue;
      const row = y >> 2, joint = y % 4 === 3 || (x + (row % 2) * 3) % 6 === 0;
      let c = dx < -.35 ? BR[0] : dx > .45 ? BR[2] : BR[1];
      if (joint) c = BR[dx > .45 ? 3 : 2]; else if (h2(x >> 1, row, seed) > .82) c = shade(c, .84);
      if (dd > .86) c = BR[3]; if (y < top + 10 && Math.abs(dx) < .5 && !joint) c = shade(c, soot);
      if (h2(x, y, seed + 1) > .97) c = '#5a6a4a';   // 一點苔
      g.fillStyle = c; g.fillRect(x, y, 1, 1);
    }
  };
  // 封住的窯口：拱形裡砌淺色磚；v=1 封磚從裡面被推開，破了一個黑洞，磚掉在前面
  const mouth = (g, cx, bot, hw, ht, open) => {
    for (let y = bot - ht; y < bot; y++) { const w = y < bot - ht + 4 ? hw - (bot - ht + 4 - y) : hw; R(g, BR[3], cx - w - 1, y, 1, 1); R(g, BR[3], cx + w, y, 1, 1);
      for (let x = cx - w; x < cx + w; x++) { const j = (y - bot) % 3 === 0 || (x + ((y / 3) | 0) * 2) % 4 === 0; g.fillStyle = j ? '#5a4038' : h2(x, y, 150) > .5 ? '#b89a7e' : '#a88a70'; g.fillRect(x, y, 1, 1); } }
    if (open === 1) { for (let y = bot - ht + 2; y < bot - 3; y++) { const w = Math.max(1, Math.round((hw - 2) * Math.sin((y - bot + ht - 1) / (ht - 4) * Math.PI))); R(g, '#120c10', cx - w + 1, y, w * 2 - 1, 1); } }
    if (open === 2) for (let y = bot - ht + 1; y < bot; y++) { const w = y < bot - ht + 4 ? hw - 1 - (bot - ht + 4 - y) : hw - 1; R(g, '#0c080b', cx - w, y, w * 2, 1); }
  };
  const fallen = (g, x, y, n) => { for (let i = 0; i < n; i++) { const bx = x + (h2(i, x, 151) * 12 | 0), by = y + (h2(i, y, 152) * 4 | 0); R(g, OUT, bx, by, 4, 3); R(g, i % 2 ? '#b89a7e' : '#a88a70', bx, by, 3, 2); } };
  defObj(O.OLDKILN, 32, 38, 2, 1, (g, v) => {
    shadow(g, 1, 35, 30); dome(g, 32, 36, 6, 153 + v, .74);
    R(g, OUT, 13, 3, 6, 5); R(g, '#4a3a3a', 14, 4, 4, 4); R(g, '#1a1418', 14, 4, 4, 1);   // 塌了半截的煙囪
    mouth(g, 16, 36, 6, 13, v);
    if (v) fallen(g, 8, 32, 5);
  });
  OBJSPR[O.OLDKILN].ox = 0;
  defObj(O.BIGKILN, 48, 50, 1, 1, (g) => {
    shadow(g, 2, 47, 44); dome(g, 48, 48, 6, 160, .7);
    R(g, OUT, 20, 1, 8, 7); R(g, '#4a3a3a', 21, 2, 6, 6); R(g, '#1a1418', 21, 2, 6, 2);
    mouth(g, 24, 48, 8, 19, 2);
    R(g, 'rgba(255,170,90,.12)', 18, 42, 12, 6);   // 窯裡吹出來的溫風（一點暖色）
    fallen(g, 4, 43, 4); fallen(g, 32, 44, 4);
  });
  OBJSPR[O.BIGKILN].ox = 0;
  // 土坡：一道黃褐的土壁，頂上幾叢枯草
  defObj(O.SLOPE, 16, 26, 4, 1, (g, v) => {
    const C = ['#5a4636', '#6e5642', '#836a50', '#9a8062'];
    for (let x = 0; x < 16; x++) {
      const top = 1 + Math.round(vnoise(x / 5 + v * 7, 0, 155) * 6);
      for (let y = top; y < 26; y++) {
        const band = Math.floor((y + vnoise(x / 6 + v * 3, y / 8, 156) * 7) / 5), n = h2(x >> 1, (y >> 1) + v * 9, 157);
        let c = C[band % 2 ? 2 : 1]; if (y < top + 3) c = C[3]; else if (n > .9) c = C[3]; else if (n < .08) c = C[0];
        if (y === top) c = '#a89070'; if (y === 25) c = C[0];
        g.fillStyle = c; g.fillRect(x, y, 1, 1);
      }
      if (h2(x, v, 158) > .78) { R(g, '#8c7a5a', x, top - 2, 1, 2); }
    }
  });
  // 木牌：插在土裡的一塊窄木板，歪的
  defObj(O.GRAVEPOST, 16, 18, 3, 1, (g, v) => {
    shadow(g, 4, 15, 8); const lean = v - 1;
    for (let y = 2; y < 16; y++) { const x = 6 + Math.round(lean * (16 - y) / 7); R(g, OUT, x - 1, y, 6, 1); R(g, y < 4 ? '#9a7a56' : '#7d6044', x, y, 4, 1); if (y > 4 && y < 11 && y % 2) R(g, '#4a3a2c', x + 1, y, 2, 1); }
    R(g, '#5a4430', 5, 15, 6, 1);
  });
  // 墳堆：一坨土，上面壓碎磚；冬天積雪（下面 snowCap）
  defObj(O.MOUND, 16, 12, 2, 1, (g, v) => {
    shadow(g, 1, 9, 14); blob(g, 8, 6.5, 7 - v * .6, 4.2, 159 + v, ['#3e3026', '#5a4636', '#6e5642', '#836a50']);
    R(g, OUT, 5 + v * 2, 2, 4, 3); R(g, '#a8644f', 6 + v * 2, 3, 2, 1); R(g, '#8a4e3e', 6 + v * 2, 2, 3, 1);
  });
  defObj(O.SHARDS, 16, 16, 3, 1, (g, v) => {
    for (let i = 0; i < 4 + v; i++) { const x = 1 + (h2(i, v, 161) * 12 | 0), y = 4 + (h2(v, i, 162) * 10 | 0); R(g, '#3e2420', x, y + 1, 3, 1); R(g, i % 2 ? '#a8644f' : '#8a4e3e', x, y, 3, 1); }
  });
  // 樓梯：出口那一座頂上透一點天光；下樓梯是往下的黑洞
  const steps = (g, down, sky) => {
    R(g, OUT, 1, 1, 14, 15); R(g, '#0c080b', 2, 2, 12, 13);
    for (let i = 0; i < 5; i++) { const y = down ? 3 + i * 2 : 13 - i * 2, w = down ? 12 - i * 2 : 12, x = down ? 2 + i : 2, c = down ? shade('#7a5a4a', 1 - i * .16) : shade('#8a6a56', .55 + i * .12); R(g, c, x, y, w, 2); R(g, shade(c, 1.25), x, y, w, 1); }
    if (sky) { R(g, 'rgba(232,214,160,.55)', 3, 2, 10, 2); R(g, 'rgba(232,214,160,.25)', 3, 4, 10, 3); }
  };
  defObj(O.DSTAIR_OUT, 16, 16, 1, 1, (g) => steps(g, false, true));
  defObj(O.DSTAIR_UP, 16, 16, 1, 1, (g) => steps(g, false, false));
  defObj(O.DSTAIR_DN, 16, 16, 1, 1, (g) => steps(g, true, false));
  // 匣缽堆：一摞圓筒，裂口
  defObj(O.SAGGAR, 16, 20, 2, 1, (g, v) => {
    shadow(g, 2, 17, 12); const n = 3 + v;
    for (let i = 0; i < n; i++) { const y = 15 - i * 4, x = 3 + (i % 2); R(g, OUT, x - 1, y - 1, 11, 6); R(g, '#8c8274', x, y, 9, 4); R(g, '#a89c8a', x, y, 9, 1); R(g, '#6a6056', x + 7, y + 1, 2, 3); if ((i + v) % 2) R(g, '#3a3230', x + 3, y + 1, 1, 3); }
    R(g, '#2a2220', 5, 15 - (n - 1) * 4 - 1, 5, 1);
  });
  defObj(O.JARS, 16, 14, 2, 1, (g, v) => {
    shadow(g, 1, 11, 14);
    const jar = (x, h, broke) => { R(g, OUT, x, 12 - h, 7, h + 1); R(g, '#7a5a42', x + 1, 13 - h, 5, h - 1); R(g, '#9a7656', x + 1, 13 - h, 2, h - 1); R(g, '#4a3428', x + 2, 12 - h, 3, 1); if (broke) { R(g, '#0c080b', x + 3, 13 - h, 3, 3); R(g, OUT, x + 6, 10, 1, 1); } };
    jar(1 + v, 9, 0); jar(8 - v, 6, 1); R(g, '#7a5a42', 12, 12, 3, 1); R(g, '#9a7656', 13, 11, 2, 1);
  });
  defObj(O.BONEPILE, 16, 12, 2, 1, (g, v) => {
    const B = '#d6cfbf', S2 = '#a8a090';
    R(g, 'rgba(20,16,30,.25)', 2, 9, 12, 2);
    for (let i = 0; i < 6; i++) { const x = 2 + (h2(i, v, 163) * 9 | 0), y = 4 + (h2(v, i, 164) * 5 | 0); R(g, B, x, y, 4, 1); R(g, S2, x, y + 1, 4, 1); R(g, B, x - 1, y - 1, 1, 1); R(g, B, x + 4, y + 1, 1, 1); }
    R(g, OUT, 6 + v * 2, 2, 5, 5); R(g, B, 7 + v * 2, 3, 3, 3); R(g, OUT, 7 + v * 2, 4, 1, 1); R(g, OUT, 9 + v * 2, 4, 1, 1);   // 頭骨
  });
  defObj(O.SEALB, 16, 14, 2, 1, (g, v) => {
    shadow(g, 1, 11, 14);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - (r === 2 ? 1 : 0); i++) { const x = 1 + i * 5 + (r % 2) * 2 + v, y = 9 - r * 3; R(g, OUT, x, y, 5, 4); R(g, (i + r + v) % 2 ? '#a88a70' : '#b89a7e', x, y, 4, 3); R(g, '#7a5e4c', x, y + 2, 4, 1); }
  });
  defObj(O.STUB, 16, 8, 2, 1, (g, v) => {
    R(g, OUT, 4, 4, 8, 4); R(g, '#6a3a2e', 5, 5, 6, 2);
    R(g, '#d8cfb4', 7 + v, 1, 2, 4); R(g, '#efe6cf', 7 + v, 1, 1, 3); R(g, '#3a2a20', 7 + v, 0, 1, 1); R(g, '#d8cfb4', 6 + v * 3, 4, 2, 1);
  });
  /* ---------- V2-T：陷阱（察覺了才畫）、事件物件、舊火塘、採集點 ---------- */
  const chalk = (g) => { for (const [x, y] of [[0, 3], [13, 3], [0, 14], [13, 14]]) { R(g, '#d8d0b8', x, y, 3, 1); R(g, '#d8d0b8', x + (x ? 2 : 0), y + (y > 8 ? -2 : 0), 1, 3); } };   // 你用白灰在四角做的記號
  defObj(O.TRAP_ROCK, 16, 16, 1, 1, (g) => {
    chalk(g); R(g, 'rgba(20,16,30,.25)', 3, 12, 10, 2);
    for (const [x, y, w] of [[4, 8, 4], [8, 7, 4], [6, 5, 4], [3, 10, 3], [9, 10, 4]]) { R(g, OUT, x - 1, y - 1, w + 2, 4); R(g, '#8a6a56', x, y, w, 2); R(g, '#a88a70', x, y, w - 1, 1); R(g, '#5a4038', x, y + 2, w, 1); }
    R(g, '#c8381f', 7, 1, 2, 3); R(g, '#c8381f', 7, 5, 2, 1);   // 頂上一道裂縫往下掉灰
  });
  defObj(O.TRAP_SPIKE, 16, 16, 1, 1, (g) => {
    chalk(g); R(g, '#2a201b', 3, 11, 10, 2); R(g, 'rgba(90,120,60,.35)', 3, 12, 10, 2);
    for (let i = 0; i < 4; i++) { const x = 4 + i * 2 + (i > 1 ? 1 : 0), h = 4 + (i % 2) * 2; R(g, OUT, x - 1, 12 - h, 3, h); R(g, '#c8c0a8', x, 12 - h, 1, h - 1); R(g, '#6a7a4a', x, 11, 1, 1); }
  });
  defObj(O.TRAP_TRIP, 16, 16, 1, 1, (g) => {
    chalk(g);
    for (let x = 1; x < 15; x++) R(g, '#d8c48a', x, 9 + (x > 7 ? 0 : 0), 1, 1);
    R(g, '#3a2a20', 1, 8, 1, 3); R(g, '#3a2a20', 14, 8, 1, 3);   // 兩頭的木樁
    R(g, OUT, 10, 2, 5, 5); R(g, '#7a5a42', 11, 3, 3, 3); R(g, '#9a7656', 11, 3, 1, 2); R(g, '#d8c48a', 12, 7, 1, 2);   // 連著頭頂的破罐
  });
  // 異樣：一堆被翻動過的灰，露出一角東西，旁邊兩點微光（探幽不夠時看到的樣子）
  defObj(O.DEVENT, 16, 14, 1, 2, (g, v, f) => {
    shadow(g, 2, 11, 12); blob(g, 8, 9, 6, 3.6, 190, ['#4a4542', '#6d645b', '#8a8078', '#a89c90']);
    R(g, OUT, 9, 3, 5, 5); R(g, '#c9b48a', 10, 4, 3, 3); R(g, '#e8d8a8', 10, 4, 2, 1);   // 灰裡露出一角東西
    R(g, OUT, 3, 4, 3, 4); R(g, '#d6cfbf', 4, 4, 1, 3);
    for (const [x, y] of [[2, 1], [13, 0], [7, 2]]) R(g, (x + f) % 2 ? '#fff4c8' : '#a89878', x, y + ((x + f) % 2), 1, 1);   // 幾點微光
  });
  defObj(O.EV_BONES, 16, 12, 2, 1, (g, v) => {
    const B = '#d6cfbf', S2 = '#a8a090'; R(g, 'rgba(20,16,30,.25)', 1, 9, 14, 2);
    R(g, OUT, 1, 3, 5, 5); R(g, B, 2, 4, 3, 3); R(g, OUT, 2, 5, 1, 1); R(g, OUT, 4, 5, 1, 1);   // 頭骨
    for (let i = 0; i < 4; i++) { R(g, B, 6 + i * 2, 5, 1, 4); R(g, S2, 6 + i * 2, 8, 1, 1); }   // 肋骨
    R(g, '#6a5a48', 5, 4, 9, 1); R(g, '#4e4236', 6, 9, 8, 1);   // 爛布條
    R(g, B, 13, 8, 3, 1); R(g, B, 3, 9, 3, 1);
    if (!v) { R(g, OUT, 10, 6, 5, 4); R(g, '#9a7a4a', 11, 7, 3, 2); R(g, '#c9a45a', 12, 7, 1, 1); }   // 腰間鼓著的錢袋
  });
  defObj(O.EV_PICKER, 16, 16, 2, 2, (g, v, f) => {
    shadow(g, 3, 13, 10);
    R(g, OUT, 4, 3 + f, 8, 11 - f); R(g, '#6e5a44', 5, 4 + f, 6, 9 - f); R(g, '#86704e', 5, 4 + f, 3, 8 - f);   // 縮成一團的斗篷
    R(g, OUT, 5, 1 + f, 6, 5); R(g, '#d8b48a', 6, 2 + f, 4, 3); R(g, '#4a3a2c', 6, 1 + f, 4, 1); R(g, OUT, 7, 3 + f, 1, 1); R(g, OUT, 9, 3 + f, 1, 1);
    R(g, '#e8e0cc', 10, 11, 4, 2); R(g, '#c8381f', 11, 11, 2, 1);   // 腿上纏著帶血的破布
    R(g, '#8a7a5a', 2, 6, 1, 8);   // 撿骨的長夾
  });
  defObj(O.EV_SEEP, 16, 16, 2, 3, (g, v, f) => {
    R(g, OUT, 4, 0, 8, 9); R(g, '#6a3326', 5, 0, 6, 8); R(g, '#552820', 5, 3, 6, 1); R(g, '#552820', 5, 6, 6, 1);   // 一截殘磚柱
    R(g, '#3a5a5e', 7, 1, 2, 7); R(g, '#5a8a8e', 7, 1, 1, 6);   // 滲水的痕
    R(g, 'rgba(60,100,110,.7)', 3, 11, 10, 3); R(g, 'rgba(110,160,170,.7)', 4, 11, 5, 1);
    if (!v) R(g, '#9ac8d0', 8, 8 + f, 1, 1);
  });
  defObj(O.EV_OLDFIRE, 16, 12, 2, 2, (g, v, f) => {
    for (const [x, y] of [[2, 6], [5, 4], [10, 4], [13, 6], [11, 9], [4, 9], [7, 10]]) { R(g, OUT, x - 1, y - 1, 3, 3); R(g, '#3a3030', x - 1, y - 1, 2, 2); }
    R(g, '#6d645b', 4, 6, 8, 3); R(g, '#877c71', 5, 6, 4, 1); R(g, '#2a2022', 6, 7, 3, 1);
    if (!v) { R(g, f ? '#e8672e' : '#8a2a1a', 7, 7, 1, 1); R(g, f ? '#8a2a1a' : '#e8672e', 9, 8, 1, 1); }
  });
  defObj(O.EV_WALL, 16, 20, 2, 1, (g, v) => {
    shadow(g, 1, 17, 14);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) { const x = 1 + i * 5 - (r % 2) * 2, y = 3 + r * 4; if (x < 1) continue; R(g, OUT, x, y, 5, 4); R(g, (i + r) % 2 ? '#6a3326' : '#552820', x, y, 4, 3); }
    if (!v) { R(g, '#0c080b', 7, 6, 1, 7); R(g, '#0c080b', 8, 9, 1, 5); R(g, '#a8a196', 9, 16, 2, 1); }   // 一道黑縫，底下落著灰
    else { R(g, '#0c080b', 5, 5, 6, 11); }   // 敲開的洞
  });
  defObj(O.EV_PACK, 16, 12, 2, 1, (g) => {
    shadow(g, 2, 9, 12);
    R(g, OUT, 3, 2, 10, 8); R(g, '#8a6a42', 4, 3, 8, 6); R(g, '#a8844e', 4, 3, 8, 1); R(g, '#6a4e30', 4, 6, 8, 1);
    R(g, '#5a4430', 6, 0, 1, 3); R(g, '#5a4430', 12, 8, 3, 1);   // 斷掉的帶子
    R(g, '#d8d0b8', 9, 4, 2, 1);
  });
  // 舊火塘：窯磚圍成的方火塘，塘心燻黑
  defObj(O.HEARTH, 16, 14, 1, 1, (g) => {
    shadow(g, 1, 11, 14);
    R(g, OUT, 1, 2, 14, 10); R(g, '#86684f', 2, 3, 12, 8); R(g, '#a07a5a', 2, 3, 12, 1); R(g, '#5b4a3f', 2, 10, 12, 1);
    for (let x = 4; x < 14; x += 4) R(g, '#4a3a30', x, 3, 1, 8);
    R(g, '#1a1210', 4, 5, 8, 4); R(g, '#3a3030', 5, 6, 6, 2); R(g, '#6d645b', 6, 7, 3, 1); R(g, '#2a2022', 9, 6, 2, 1);
  });
  // 粗鐵礦脈：一塊突出的暗岩，帶鏽紅的鐵紋；挖空了只剩碎石
  defObj(O.VEIN_FE, 16, 16, 2, 1, (g, v) => {
    shadow(g, 1, 13, 14);
    if (v) { for (const [x, y] of [[3, 10], [7, 11], [10, 9], [5, 12]]) { R(g, OUT, x, y, 4, 3); R(g, '#5a5050', x, y, 3, 2); } return; }
    blob(g, 8, 9, 6.5, 5.5, 191, ['#2e2826', '#4a4040', '#5e5452', '#7a6e6a']);
    for (const [x, y, w] of [[4, 7, 4], [8, 10, 5], [6, 12, 3], [9, 6, 2]]) { R(g, '#9a4a2a', x, y, w, 1); R(g, '#c8743a', x, y, 1, 1); }
  });
  // 骨粉堆：灰白的一堆細粉，插著幾截碎骨
  defObj(O.BONEDUST, 16, 12, 2, 1, (g, v) => {
    shadow(g, 1, 9, 14);
    if (v) { R(g, '#a8a196', 3, 8, 10, 1); R(g, '#c8c0b0', 5, 7, 4, 1); return; }
    blob(g, 8, 7.5, 6, 3.6, 192, ['#8a8478', '#b0a898', '#cfc7b6', '#e6dfcf']);
    R(g, '#e6dfcf', 4, 2, 1, 4); R(g, '#a8a090', 4, 5, 1, 1); R(g, '#e6dfcf', 11, 3, 3, 1); R(g, '#a8a090', 12, 4, 1, 1);
  });
  if (SEASON === 3) for (const id of [O.OLDKILN, O.BIGKILN, O.SLOPE, O.GRAVEPOST, O.MOUND]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
